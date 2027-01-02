import { useCallback, useEffect, useRef, useState } from 'react';
import { hasOwnGame, readOwnGame, dropOwnGame, stashOwnGame } from './dev/ownGame';
import {
  logDevAction,
  logOfflineSummary,
  logPageHidden,
  logPrestigeStart,
  logSaveReset,
  logScreen,
  logSessionStart,
  startNewLogSession,
} from './dev/runLogger';
import {
  SAVE_STORAGE_KEY,
  clearLocalStorageSave,
  deserializeState,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './engine/save';
import {
  canPrestige,
  createInitialState,
  getActiveBossId,
  getGlowChange,
  getGoldenPlotCapacity,
  getUnlockedPlotCount,
  hasAnyBarnAction,
  hasAnyTalentAction,
  hasAnyHiveAction,
  hasAnyMarketAction,
  hasAnyMillAction,
  hasAnyPrestigeAction,
  hasAnyShopAction,
  hasAnyUpgradeAffordable,
  hasAnyVillageAction,
  recordBossStars,
  recordBossVictory,
  simulateOfflineProgress,
  type GlowChange,
} from './engine/simulation';
import type {
  BossId,
  BuyMode,
  FieldEvent,
  GameState,
  MenuIconId,
  MenuScreenId,
  OfflineSummary,
} from './engine/types';
import { BossOverlay } from './ui/BossOverlay';
import { BottomDock } from './ui/BottomDock';
import { DevRefModal } from './ui/DevRefModal';
import { FieldCanvas } from './ui/FieldCanvas';
import { MenuOverlay } from './ui/MenuOverlay';
import { MenuScreens } from './ui/MenuScreens';
import { NewStartModal } from './ui/NewStartModal';
import { OfflineModal } from './ui/OfflineModal';
import { ResourceHud } from './ui/ResourceHud';
import { WaveRail } from './ui/WaveRail';
import { PrestigeCeremony } from './ui/prestige/PrestigeCeremony';
import { useAutoSave } from './ui/hooks/useAutoSave';
import { useGameActions } from './ui/hooks/useGameActions';
import { useHudPulses } from './ui/hooks/useHudPulses';
import { usePreventMobileZoom } from './ui/hooks/usePreventMobileZoom';

interface BootPayload {
  state: GameState;
  offlineSummary: OfflineSummary | null;
}

function hasStoredSave(): boolean {
  try {
    return localStorage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** `replaced`: a save was there but this version cannot read it, so it now sits in the backup slot. */
function bootGameState(): BootPayload & { replaced: boolean } {
  const stored = hasStoredSave();
  const loaded = loadFromLocalStorage();
  if (loaded) return { ...resumeGame(loaded), replaced: false };
  return { state: createInitialState(), offlineSummary: null, replaced: stored };
}

/** Catches up on the time since the save was written. */
function resumeGame(loaded: GameState): BootPayload {
  const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
  const offlineSummary = simulateOfflineProgress(loaded, elapsedSec);
  loaded.lastSavedAt = Date.now();
  if (offlineSummary) {
    saveToLocalStorage(loaded);
  }
  return { state: loaded, offlineSummary };
}

export function App() {
  const bootRef = useRef<ReturnType<typeof bootGameState> | null>(null);
  if (bootRef.current === null) {
    bootRef.current = bootGameState();
  }
  const stateRef = useRef<GameState>(bootRef.current.state);
  const pendingEventsRef = useRef<FieldEvent[]>([]);
  const [, setTick] = useState(0);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(
    () => bootRef.current?.offlineSummary ?? null,
  );
  const [newStart, setNewStart] = useState(() => bootRef.current?.replaced ?? false);
  const [ceremony, setCeremony] = useState<GlowChange | null>(null);
  const [buyMode, setBuyMode] = useState<BuyMode>('1');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [bossOpen, setBossOpen] = useState(false);
  const [selectedBossId, setSelectedBossId] = useState<BossId>('amber_marmot');
  const [devModalOpen, setDevModalOpen] = useState(false);
  const [devTimeScale, setDevTimeScale] = useState(1);
  const devTimeScaleRef = useRef(1);

  usePreventMobileZoom();

  const syncUi = useCallback(() => {
    setTick((n) => (n + 1) % 1_000_000);
  }, []);

  const { hudPulse, xpPulse, triggerHudPulse, triggerXpPulse } = useHudPulses(stateRef);
  const actions = useGameActions(stateRef, pendingEventsRef, syncUi);

  const showOfflineReport = useCallback(
    (report: OfflineSummary) => {
      logOfflineSummary(report, stateRef.current, devTimeScaleRef.current);
      setOfflineSummary(report);
      syncUi();
    },
    [syncUi],
  );
  useAutoSave(stateRef, showOfflineReport);

  useEffect(() => {
    logSessionStart(stateRef.current, devTimeScaleRef.current);
    if (bootRef.current?.offlineSummary) {
      logOfflineSummary(bootRef.current.offlineSummary, stateRef.current, devTimeScaleRef.current);
    }
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') logPageHidden(stateRef.current, devTimeScaleRef.current);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const place = bossOpen ? 'boss' : menuOpen ? menuScreen : 'field';
  useEffect(() => logScreen(place, stateRef.current, devTimeScaleRef.current), [place]);

  const openMenuAt = (screen: MenuScreenId) => {
    actions.navTap();
    setBossOpen(false);
    setMenuScreen(screen);
    setMenuOpen(true);
  };

  const closeMenu = () => {
    actions.navTap();
    setMenuOpen(false);
    setMenuScreen('hub');
  };

  /** The menu steps aside: the ceremony ends on the new field. */
  const handlePrestige = () => {
    const change = getGlowChange(stateRef.current);
    if (canPrestige(stateRef.current)) logPrestigeStart(stateRef.current, devTimeScaleRef.current);
    if (!actions.prestige()) return;
    setCeremony(change);
    setMenuOpen(false);
    setMenuScreen('hub');
  };

  const closeCeremony = useCallback(() => setCeremony(null), []);

  const openBossArena = (bossId: BossId) => {
    actions.navTap();
    setSelectedBossId(bossId);
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen(true);
  };

  const toggleBossArena = () => {
    actions.navTap();
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen((prev) => {
      if (!prev) setSelectedBossId(getActiveBossId(stateRef.current));
      return !prev;
    });
  };

  const handleBossDefeated = useCallback(
    (bossId: BossId, stars: number) => {
      const state = stateRef.current;
      recordBossVictory(state, bossId, pendingEventsRef.current);
      recordBossStars(state, bossId, stars, pendingEventsRef.current);
      saveToLocalStorage(state);
      syncUi();
    },
    [syncUi],
  );

  const handleChangeDevTimeScale = (scale: number) => {
    devTimeScaleRef.current = scale;
    setDevTimeScale(scale);
  };

  const handleSimulateOfflineDev = (seconds: number): boolean => {
    const report = simulateOfflineProgress(stateRef.current, seconds);
    if (!report) return false;
    logDevAction(`Absence simulée : ${seconds} s`, stateRef.current, devTimeScaleRef.current);
    logOfflineSummary(report, stateRef.current, devTimeScaleRef.current);
    saveToLocalStorage(stateRef.current);
    setDevModalOpen(false);
    setOfflineSummary(report);
    syncUi();
    return true;
  };

  const handleCloseOfflineModal = () => {
    actions.navTap();
    setOfflineSummary(null);
  };

  const handleClaimOfflinePearlsAndClose = () => {
    actions.claimPearls();
    setOfflineSummary(null);
  };

  const handleImportSave = (raw: string): boolean => {
    const imported = deserializeState(raw);
    if (!imported) return false;
    stateRef.current = imported;
    pendingEventsRef.current.length = 0;
    saveToLocalStorage(imported);
    startNewLogSession(imported, devTimeScaleRef.current, 'import');
    setOfflineSummary(null);
    syncUi();
    return true;
  };

  const openDevGame = ({ state: next, offlineSummary: report }: BootPayload) => {
    handleChangeDevTimeScale(1);
    stateRef.current = next;
    pendingEventsRef.current.length = 0;
    saveToLocalStorage(next);
    setOfflineSummary(report);
    setBossOpen(false);
    setMenuOpen(false);
    setMenuScreen('hub');
    setDevModalOpen(false);
    syncUi();
  };

  /** The player's own game is set aside first, and only once: a test game never replaces it. */
  const handleLoadDevStart = (raw: string): boolean => {
    const start = deserializeState(raw);
    if (!start || (!hasOwnGame() && !stashOwnGame(stateRef.current))) return false;
    start.settings = { ...stateRef.current.settings };
    openDevGame({ state: start, offlineSummary: null });
    startNewLogSession(start, 1, 'test_game');
    return true;
  };

  const handleReturnToOwnGame = (): boolean => {
    const own = deserializeState(readOwnGame() ?? '');
    if (!own) return false;
    const resumed = resumeGame(own);
    openDevGame(resumed);
    dropOwnGame();
    startNewLogSession(own, 1, 'own_game');
    if (resumed.offlineSummary) logOfflineSummary(resumed.offlineSummary, own);
    return true;
  };

  const handleReset = () => {
    clearLocalStorageSave();
    stateRef.current = createInitialState();
    pendingEventsRef.current.length = 0;
    logSaveReset(stateRef.current, devTimeScaleRef.current);
    setOfflineSummary(null);
    setBossOpen(false);
    closeMenu();
    syncUi();
  };

  const state = stateRef.current;
  const benchBadge = hasAnyUpgradeAffordable(state);
  const prestigeBadge = hasAnyPrestigeAction(state);
  const shopBadge = hasAnyShopAction(state);
  const hiveBadge = hasAnyHiveAction(state);
  const millBadge = hasAnyMillAction(state);
  const planBadge =
    state.goldenPlots.length < Math.min(getGoldenPlotCapacity(state), getUnlockedPlotCount(state));
  const badges: Partial<Record<MenuIconId, boolean>> = {
    bench: benchBadge,
    prestige: prestigeBadge,
    shop: shopBadge,
    hive: hiveBadge,
    mill: millBadge,
    market: hasAnyMarketAction(state),
    barn: hasAnyBarnAction(state),
    talents: hasAnyTalentAction(state),
    plan: planBadge,
    village: hasAnyVillageAction(state),
  };
  // The Bench has its own dock button and dot
  const menuBadgeCount = Object.entries(badges).filter(([id, on]) => on && id !== 'bench').length;

  const benchActive = menuOpen && menuScreen === 'bench';
  const shopActive = menuOpen && menuScreen === 'shop';
  const hubActive = menuOpen && menuScreen === 'hub';
  const overlayActive = menuOpen || bossOpen;

  return (
    <div
      className={`h-dvh w-full flex items-center justify-center bg-[#17110e] ${
        state.settings.reducedMotion ? 'reduce-motion' : ''
      }`}
    >
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        {/* === FULL-SKY FARM VIEWPORT + D1 OPEN-SKY FLOATING HUD + D3 RIGHT SIGNPOST === */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FieldCanvas
            stateRef={stateRef}
            pendingEventsRef={pendingEventsRef}
            timeScaleRef={import.meta.env.DEV ? devTimeScaleRef : undefined}
            covered={overlayActive}
            onHudPulse={triggerHudPulse}
            onXpPulse={triggerXpPulse}
            onSyncUi={syncUi}
            onOpenScreen={openMenuAt}
            onOpenBoss={toggleBossArena}
          />

          {!bossOpen && (
            <ResourceHud
              state={state}
              hudPulse={hudPulse}
              xpPulse={xpPulse}
              onOpenScreen={openMenuAt}
              trailing={
                import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={() => setDevModalOpen(true)}
                    title="Outils Dev (accélération, ressources, captures)"
                    className={`pointer-events-auto px-1.5 py-0.5 rounded border text-[9px] font-black active:scale-95 transition shrink-0 ${
                      devTimeScale > 1
                        ? 'bg-[#6c3bb8]/95 border-[#ffe066] text-[#fff6cc]'
                        : 'bg-[#3d2557]/90 border-[#b48cff]/70 text-[#f0e0ff]'
                    }`}
                  >
                    {devTimeScale > 1 ? `DEV ×${devTimeScale}` : 'DEV'}
                  </button>
                )
              }
            />
          )}

          <WaveRail
            state={state}
            bossActive={bossOpen}
            onOpenBoss={toggleBossArena}
            onStepWave={actions.stepWave}
            onToggleAuto={actions.toggleAutoWave}
          />

          <BossOverlay
            open={bossOpen}
            paused={offlineSummary !== null || devModalOpen}
            bossId={selectedBossId}
            stateRef={stateRef}
            timeScaleRef={import.meta.env.DEV ? devTimeScaleRef : undefined}
            onSelectBoss={setSelectedBossId}
            onClose={() => {
              actions.navTap();
              setBossOpen(false);
            }}
            onBossDefeated={handleBossDefeated}
            onOpenScreen={openMenuAt}
          />

          <MenuOverlay
            open={menuOpen}
            screen={menuScreen}
            state={state}
            badges={badges}
            spent={actions.spent}
            onNavigate={(next) => {
              actions.navTap();
              setMenuScreen(next);
            }}
            renderScreen={(screen) => (
              <MenuScreens
                screen={screen}
                state={state}
                actions={actions}
                buyMode={buyMode}
                onChangeBuyMode={setBuyMode}
                onPerformPrestige={handlePrestige}
                onGoToBoss={openBossArena}
                onImportSave={handleImportSave}
                onResetSave={handleReset}
              />
            )}
          />
        </div>

        {/* === BOTTOM DOCK (Bench · Menu · items or way back · Dew Vial) === */}
        <BottomDock
          state={state}
          benchActive={benchActive}
          hubActive={hubActive}
          shopActive={shopActive}
          overlayActive={overlayActive}
          benchBadge={benchBadge}
          menuBadgeCount={menuBadgeCount}
          onToggleBench={() => (benchActive ? closeMenu() : openMenuAt('bench'))}
          onToggleMenu={() => (hubActive ? closeMenu() : openMenuAt('hub'))}
          onBackToField={() => {
            closeMenu();
            setBossOpen(false);
          }}
          onToggleShop={() => (shopActive ? closeMenu() : openMenuAt('shop'))}
          onClaimPearls={actions.claimPearls}
          onActivateItem={actions.activateItem}
        />

        {ceremony && (
          <PrestigeCeremony
            change={ceremony}
            reducedMotion={state.settings.reducedMotion}
            onDone={closeCeremony}
          />
        )}

        {newStart && <NewStartModal onClose={() => setNewStart(false)} />}

        <OfflineModal
          summary={offlineSummary}
          reducedMotion={state.settings.reducedMotion}
          onClaimPearlsAndClose={handleClaimOfflinePearlsAndClose}
          onClose={handleCloseOfflineModal}
        />

        {import.meta.env.DEV && (
          <DevRefModal
            open={devModalOpen}
            stateRef={stateRef}
            timeScale={devTimeScale}
            onChangeTimeScale={handleChangeDevTimeScale}
            onSimulateOffline={handleSimulateOfflineDev}
            onSyncUi={syncUi}
            onResetSave={handleReset}
            onLoadStart={handleLoadDevStart}
            onReturnToOwnGame={handleReturnToOwnGame}
            onClose={() => setDevModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
