import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from './audio/sfx';
import { ALMANAC_ORDER, ALMANAC_UPGRADES, BENCH_ORDER, BENCH_UPGRADES } from './engine/config';
import {
  buyAlmanacUpgrade,
  buyBenchUpgrade,
  canAffordCosts,
  canCompleteFair,
  canMillAnythingIdle,
  catchGoldenButterfly,
  claimMarketOrder,
  claimWindGift,
  completeFair,
  createInitialState,
  getAncestralSeedPreview,
  getNextFair,
  goToWave,
  interactTile,
  queueMillBatch,
  sellResource,
  setMillSlotRecipe,
  simulateOffline,
  stepSimulation,
  toggleAutoAdvanceWave,
  toggleMillAutoLoop,
  triggerNewYearPrestige,
  useActiveTool,
} from './engine/simulation';
import {
  clearLocalStorageSave,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './engine/save';
import type {
  AlmanacUpgradeId,
  BenchUpgradeId,
  CropId,
  FairId,
  GameState,
  GoodId,
  OfflineReport,
  ToolId,
  VisualEvent,
} from './engine/types';
import { BottomDock } from './ui/BottomDock';
import { FarmCanvas } from './ui/FarmCanvas';
import { MenuOverlay, type MenuScreenId } from './ui/MenuOverlay';
import { OfflineModal } from './ui/OfflineModal';
import { TopHud } from './ui/TopHud';
import { WaveRail } from './ui/WaveRail';
import { AlmanacScreen } from './ui/tabs/AlmanacScreen';
import { FairsScreen } from './ui/tabs/FairsScreen';
import { FieldsTab } from './ui/tabs/FieldsTab';
import { HerbariumScreen } from './ui/tabs/HerbariumScreen';
import { HeritageTab } from './ui/tabs/HeritageTab';
import { MarketTab } from './ui/tabs/MarketTab';
import { MillTab } from './ui/tabs/MillTab';
import { SettingsScreen } from './ui/tabs/SettingsScreen';

export function App() {
  const stateRef = useRef<GameState | null>(null);
  const pendingEventsRef = useRef<VisualEvent[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [, setRenderTick] = useState(0);

  if (!stateRef.current) {
    const loaded = loadFromLocalStorage();
    if (loaded) {
      const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
      if (elapsedSec >= 60) {
        const report = simulateOffline(loaded, elapsedSec);
        loaded.lastSavedAt = Date.now();
        setTimeout(() => setOfflineReport(report), 0);
      }
      stateRef.current = loaded;
    } else {
      stateRef.current = createInitialState();
    }
  }

  const forceUiSync = useCallback(() => {
    setRenderTick((n) => (n + 1) % 1_000_000);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Fixed-rate simulation loop (10 ticks/sec) + periodic autosave every 5s
  useEffect(() => {
    let lastTick = performance.now();
    let saveAccum = 0;

    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - lastTick) / 1000);
      lastTick = now;

      const state = stateRef.current!;
      stepSimulation(state, dt, pendingEventsRef.current);
      saveAccum += dt;
      if (saveAccum >= 5) {
        saveAccum = 0;
        saveToLocalStorage(state);
      }
      forceUiSync();
    }, 100);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveToLocalStorage(stateRef.current!);
      }
    };
    const handleUnload = () => saveToLocalStorage(stateRef.current!);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [forceUiSync]);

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

  const state = stateRef.current;

  // Smart badges for each square tile in the Hub & central Menu button
  const hasBenchAffordable = BENCH_ORDER.some((id) => {
    const lvl = state.currentRun.benchLevels[id];
    const cfg = BENCH_UPGRADES[id];
    return lvl < cfg.maxLevel && canAffordCosts(state.currentRun, cfg.costs[lvl]);
  });
  const hasMillIdleReady = canMillAnythingIdle(state);
  const hasOrderReady = state.currentRun.orders.some((o) => o.progress >= o.goal);
  const nextFairId = getNextFair(state.allRun);
  const hasFairReady = nextFairId !== null && canCompleteFair(state, nextFairId);
  const hasAlmanacAffordable = ALMANAC_ORDER.some((id) => {
    const lvl = state.allRun.almanacLevels[id];
    const cfg = ALMANAC_UPGRADES[id];
    return lvl < cfg.maxLevel && state.allRun.ancestralSeeds >= cfg.seedCosts[lvl];
  });
  const hasPrestigeReady = getAncestralSeedPreview(state) > 0;

  const badges: Partial<Record<MenuScreenId, boolean>> = {
    bench: hasBenchAffordable,
    mill: hasMillIdleReady,
    market: hasOrderReady,
    fairs: hasFairReady,
    almanac: hasAlmanacAffordable,
    prestige: hasPrestigeReady,
  };
  const hasAnyBadge = Object.values(badges).some(Boolean);

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#2a211b]">
      <div className="relative w-full max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-2xl border-x-2 border-[#3a2618] overflow-hidden">
        <TopHud
          state={state}
          onOpenSettings={() => openMenuAt('settings')}
          onJumpToFair={() => openMenuAt('fairs')}
        />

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
            onTapWindmill={() => openMenuAt('mill')}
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
          />

          {toast && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-25 bg-[#3a2618]/95 border border-[#f4c84b] text-[#fff6d6] text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap">
              {toast}
            </div>
          )}
        </div>

        {/* 2-Level Icon-Square Menu Overlay */}
        <MenuOverlay
          open={menuOpen}
          screen={menuScreen}
          onNavigate={(next) => {
            sfx.uiClick(state.settings.soundEnabled);
            setMenuScreen(next);
          }}
          onClose={closeMenu}
          badges={badges}
          renderScreen={(screen) => {
            if (screen === 'bench') {
              return (
                <FieldsTab
                  state={state}
                  onGoToWave={(wave) => {
                    mutate((s) => void goToWave(s, wave));
                    closeMenu();
                  }}
                  onSellCrop={(cropId: CropId, frac: number) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void sellResource(s, cropId, frac));
                  }}
                  onBuyBench={(id: BenchUpgradeId) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void buyBenchUpgrade(s, id, pendingEventsRef.current));
                  }}
                />
              );
            }
            if (screen === 'mill') {
              return (
                <MillTab
                  state={state}
                  onSelectRecipe={(slotId: number, recipeId: GoodId) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void setMillSlotRecipe(s, slotId, recipeId));
                  }}
                  onQueueBatch={(slotId: number, batches: number) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void queueMillBatch(s, slotId, batches));
                  }}
                  onToggleAutoLoop={(slotId: number) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void toggleMillAutoLoop(s, slotId));
                  }}
                />
              );
            }
            if (screen === 'market') {
              return (
                <MarketTab
                  state={state}
                  onSellCrop={(cropId: CropId, frac: number) => {
                    sfx.uiClick(state.settings.soundEnabled);
                    mutate((s) => void sellResource(s, cropId, frac));
                  }}
                  onClaimOrder={(orderId: string) => {
                    sfx.milestone(state.settings.soundEnabled);
                    mutate((s) => void claimMarketOrder(s, orderId));
                  }}
                />
              );
            }
            if (screen === 'fairs') {
              return (
                <FairsScreen
                  state={state}
                  onCompleteFair={(fairId: FairId) =>
                    mutate((s) => void completeFair(s, fairId, pendingEventsRef.current))
                  }
                />
              );
            }
            if (screen === 'almanac') {
              return (
                <AlmanacScreen
                  state={state}
                  onBuyAlmanac={(id: AlmanacUpgradeId) => {
                    sfx.milestone(state.settings.soundEnabled);
                    mutate((s) => {
                      buyAlmanacUpgrade(s, id);
                      saveToLocalStorage(s);
                    });
                  }}
                />
              );
            }
            if (screen === 'herbarium') {
              return <HerbariumScreen state={state} />;
            }
            if (screen === 'prestige') {
              return (
                <HeritageTab
                  state={state}
                  onTriggerPrestige={() => {
                    sfx.milestone(state.settings.soundEnabled);
                    mutate((s) => {
                      triggerNewYearPrestige(s);
                      saveToLocalStorage(s);
                    });
                  }}
                  onOpenAlmanac={() => setMenuScreen('almanac')}
                />
              );
            }
            return (
              <SettingsScreen
                state={state}
                onToggleReducedMotion={() =>
                  mutate((s) => {
                    s.settings.reducedMotion = !s.settings.reducedMotion;
                    saveToLocalStorage(s);
                  })
                }
                onToggleSound={() =>
                  mutate((s) => {
                    s.settings.soundEnabled = !s.settings.soundEnabled;
                    if (s.settings.soundEnabled) sfx.uiClick(true);
                    saveToLocalStorage(s);
                  })
                }
                onTimeWarp={(seconds) => {
                  const report = simulateOffline(stateRef.current!, seconds);
                  saveToLocalStorage(stateRef.current!);
                  closeMenu();
                  setOfflineReport(report);
                  forceUiSync();
                }}
                onResetSave={() => {
                  clearLocalStorageSave();
                  stateRef.current = createInitialState();
                  closeMenu();
                  forceUiSync();
                }}
              />
            );
          }}
        />

        {/* Bottom Dock: Active Tools + Central Hero Menu Button */}
        <BottomDock
          state={state}
          menuOpen={menuOpen}
          hasMenuBadge={hasAnyBadge}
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
        <OfflineModal report={offlineReport} onClose={() => setOfflineReport(null)} />
      )}
    </div>
  );
}
export default App;
