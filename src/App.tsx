import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from './audio/sfx';
import {
  catchGoldenButterfly,
  claimWindGift,
  createInitialState,
  cycleClickZoneMode,
  getDewYieldBonus,
  goToWave,
  interactTile,
  isAmberShakeUnlocked,
  isMenuUnlockMet,
  simulateOffline,
  toggleAutoAdvanceWave,
  useActiveTool,
} from './engine/simulation';
import { loadFromLocalStorage, saveToLocalStorage } from './engine/save';
import type { GameState, OfflineReport, ToolId, VisualEvent } from './engine/types';
import { BottomDock } from './ui/BottomDock';
import { FarmCanvas } from './ui/FarmCanvas';
import { useGameKeyboardShortcuts } from './ui/hooks/useGameKeyboardShortcuts';
import { usePreventMobileZoom } from './ui/hooks/usePreventMobileZoom';
import { useSimulationLoop } from './ui/hooks/useSimulationLoop';
import { useToast } from './ui/hooks/useToast';
import { computeMenuBadges } from './ui/menuBadges';
import { MenuOverlay, type MenuScreenId } from './ui/MenuOverlay';
import { MenuScreenRouter } from './ui/MenuScreenRouter';
import { OfflineModal } from './ui/OfflineModal';
import { OnboardingGuide } from './ui/OnboardingGuide';
import { TopHud } from './ui/TopHud';
import { WaveRail } from './ui/WaveRail';

export function App() {
  const stateRef = useRef<GameState | null>(null);
  const pendingEventsRef = useRef<VisualEvent[]>([]);
  const pendingOfflineRef = useRef<OfflineReport | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [, setRenderTick] = useState(0);
  const { toast, showToast } = useToast();

  if (!stateRef.current) {
    const loaded = loadFromLocalStorage();
    if (loaded) {
      const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
      if (elapsedSec >= 60) {
        const report = simulateOffline(loaded, elapsedSec);
        loaded.lastSavedAt = Date.now();
        pendingOfflineRef.current = report;
      }
      stateRef.current = loaded;
    } else {
      stateRef.current = createInitialState();
    }
  }

  useEffect(() => {
    if (pendingOfflineRef.current) {
      setOfflineReport(pendingOfflineRef.current);
      pendingOfflineRef.current = null;
    }
  }, []);

  const forceUiSync = useCallback(() => {
    setRenderTick((n) => (n + 1) % 1_000_000);
  }, []);

  const mutate = useCallback(
    (fn: (s: GameState) => void) => {
      const state = stateRef.current!;
      fn(state);
      forceUiSync();
    },
    [forceUiSync],
  );

  const openMenuAt = useCallback((screen: MenuScreenId) => {
    sfx.uiClick(stateRef.current!.settings.soundEnabled);
    setMenuScreen(screen);
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setMenuScreen('hub');
  }, []);

  const dismissOfflineReport = useCallback(() => {
    setOfflineReport(null);
  }, []);

  usePreventMobileZoom();

  useGameKeyboardShortcuts({
    stateRef,
    pendingEventsRef,
    menuOpen,
    menuScreen,
    offlineReportOpen: offlineReport !== null,
    setMenuScreen,
    openMenuAt,
    closeMenu,
    dismissOfflineReport,
    forceUiSync,
  });

  useSimulationLoop({
    stateRef,
    pendingEventsRef,
    forceUiSync,
    showToast,
  });

  const state = stateRef.current;
  const { badges, badgeCount: menuBadgeCount } = computeMenuBadges(state);

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#17110e]">
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        <TopHud state={state} onNavigate={openMenuAt} />

        {!menuOpen && (
          <OnboardingGuide
            state={state}
            onJumpTo={openMenuAt}
            onDismiss={() =>
              mutate((s) => {
                s.settings.onboardingDismissed = true;
                saveToLocalStorage(s);
              })
            }
          />
        )}

        {/* Full-screen breathable Farm + Right-edge vertical Wave controls + Wind Gift */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FarmCanvas
            stateRef={stateRef as React.MutableRefObject<GameState>}
            pendingEventsRef={pendingEventsRef}
            onInteractTile={(tileIndex) => {
              interactTile(stateRef.current!, tileIndex, pendingEventsRef.current);
              forceUiSync();
            }}
            onCatchButterfly={() =>
              mutate((s) => {
                catchGoldenButterfly(s, pendingEventsRef.current);
              })
            }
            onTapWindmill={() => {
              if (isMenuUnlockMet(stateRef.current!, 'mill')) {
                openMenuAt('mill');
              } else {
                showToast('Bats le Boss #1 (Menhir du Sillon) pour débloquer le Moulin !');
              }
            }}
            onTapMotherTree={() => {
              const s = stateRef.current!;
              if (isAmberShakeUnlocked(s.allRun) && s.allRun.tools.amber_shake.charges > 0) {
                useActiveTool(s, 'amber_shake', pendingEventsRef.current);
                forceUiSync();
              } else if (isMenuUnlockMet(s, 'amber')) {
                openMenuAt('amber');
              } else {
                showToast('Bats le Boss #3 (Stèle d’Ambre) pour éveiller l’Arbre-Mère !');
              }
            }}
            onMilestoneUnlocked={showToast}
          />

          <WaveRail
            state={state}
            onGoToWave={(wave) => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => void goToWave(s, wave));
            }}
            onToggleAutoAdvance={() => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => toggleAutoAdvanceWave(s));
            }}
            onClaimWindGift={() => {
              const reward = claimWindGift(stateRef.current!);
              if (reward) {
                sfx.milestone(stateRef.current!.settings.soundEnabled);
                showToast(`Don du Vent : ${reward.label}`);
                forceUiSync();
              }
            }}
            onOpenMilestones={() =>
              openMenuAt(isMenuUnlockMet(stateRef.current!, 'milestones') ? 'milestones' : 'obelisk')
            }
            onCycleClickZone={() => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => {
                cycleClickZoneMode(s);
                saveToLocalStorage(s);
              });
            }}
          />

          {toast && (
            <div className="animate-toast-pop pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 max-w-[92%] text-center bg-[#3a2618]/95 border border-[#f4c84b] text-[#fff6d6] text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg">
              {toast}
            </div>
          )}

          {/* Translucent Obelisk-Style Menu Overlay (TopHud & BottomDock stay visible!) */}
          <MenuOverlay
            open={menuOpen}
            screen={menuScreen}
            state={state}
            onNavigate={(next) => {
              sfx.uiClick(state.settings.soundEnabled);
              setMenuScreen(next);
            }}
            onClose={closeMenu}
            onChangeTheme={(theme) => {
              sfx.uiClick(state.settings.soundEnabled);
              mutate((s) => {
                s.settings.menuTheme = theme;
                saveToLocalStorage(s);
              });
            }}
            badges={badges}
            renderScreen={(screen) => (
              <MenuScreenRouter
                screen={screen}
                state={state}
                stateRef={stateRef}
                pendingEventsRef={pendingEventsRef}
                mutate={mutate}
                forceUiSync={forceUiSync}
                showToast={showToast}
                onNavigate={setMenuScreen}
                onCloseMenu={closeMenu}
                onShowOfflineReport={setOfflineReport}
              />
            )}
          />
        </div>

        {/* Bottom Dock: Active Tools + Central Hero Menu Button */}
        <BottomDock
          state={state}
          menuOpen={menuOpen}
          menuBadgeCount={menuBadgeCount}
          onToggleMenu={() => {
            if (menuOpen) {
              closeMenu();
            } else {
              openMenuAt('hub');
            }
          }}
          onUseTool={(toolId: ToolId) => {
            sfx.uiClick(state.settings.soundEnabled);
            mutate((s) => {
              useActiveTool(s, toolId, pendingEventsRef.current);
            });
          }}
        />
      </div>

      {offlineReport && (
        <OfflineModal
          report={offlineReport}
          dewBonusPct={Math.round(getDewYieldBonus(state.allRun) * 100)}
          onClose={dismissOfflineReport}
        />
      )}
    </div>
  );
}
