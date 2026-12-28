import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { haptics } from './audio/haptics';
import { logOfflineSummary, logSaveReset, logSessionStart } from './dev/runLogger';
import { sfx } from './audio/sfx';
import {
  getAmberIconUrl,
  getDockFarmIconUrl,
  getDockMenuIconUrl,
  getGoldIconUrl,
  getMenuIconUrl,
  getPearlIconUrl,
} from './canvas/menuIcons';
import { getSpriteDataUrl } from './canvas/sprites';
import { formatNumber } from './engine/format';
import {
  clearLocalStorageSave,
  deserializeState,
  loadFromLocalStorage,
  saveToLocalStorage,
} from './engine/save';
import {
  activateItem,
  buyMillUpgradeBulk,
  buyPrestigeUpgradeBulk,
  buyShopUpgradeBulk,
  buyUpgradeBulk,
  claimPearls,
  createInitialState,
  fulfillMarketContract,
  getActiveBossId,
  getComboYieldMultiplier,
  getXpForNextLevel,
  goToWave,
  hasAnyMarketAction,
  hasAnyMillAction,
  hasAnyPrestigeAction,
  hasAnyShopAction,
  hasAnyUpgradeAffordable,
  isMarketUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
  performPrestige,
  recordBossVictory,
  sellAllCrops,
  sellCrop,
  simulateOfflineProgress,
  toggleAutoAdvanceWave,
  toggleBeeDeployed,
  toggleMillRecipe,
} from './engine/simulation';
import type {
  ActiveItemId,
  BeeId,
  BossId,
  BuyMode,
  CropId,
  FieldEvent,
  GameState,
  MenuIconId,
  MenuScreenId,
  MillGoodId,
  MillUpgradeId,
  OfflineSummary,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeId,
} from './engine/types';
import { ActiveItemRail } from './ui/ActiveItemRail';
import { BenchScreen } from './ui/BenchScreen';
import { BossOverlay } from './ui/BossOverlay';
import { DevRefModal } from './ui/DevRefModal';
import { DewVialButton } from './ui/DewVialButton';
import { FieldCanvas } from './ui/FieldCanvas';
import { HiveScreen } from './ui/HiveScreen';
import { MarketScreen } from './ui/MarketScreen';
import { MenuOverlay } from './ui/MenuOverlay';
import { MillScreen } from './ui/MillScreen';
import { OfflineModal } from './ui/OfflineModal';
import { PrestigeScreen } from './ui/PrestigeScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { ShopScreen } from './ui/ShopScreen';
import { StatsScreen } from './ui/StatsScreen';
import { WaveRail } from './ui/WaveRail';
import { usePreventMobileZoom } from './ui/hooks/usePreventMobileZoom';

interface BootPayload {
  state: GameState;
  offlineSummary: OfflineSummary | null;
}

function bootGameState(): BootPayload {
  const loaded = loadFromLocalStorage();
  if (!loaded) {
    return { state: createInitialState(), offlineSummary: null };
  }
  const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
  const offlineSummary = simulateOfflineProgress(loaded, elapsedSec);
  loaded.lastSavedAt = Date.now();
  if (offlineSummary) {
    saveToLocalStorage(loaded);
  }
  return { state: loaded, offlineSummary };
}

export function App() {
  const bootRef = useRef<BootPayload | null>(null);
  if (bootRef.current === null) {
    bootRef.current = bootGameState();
  }
  const stateRef = useRef<GameState>(bootRef.current.state);
  const pendingEventsRef = useRef<FieldEvent[]>([]);
  const [, setTick] = useState(0);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(
    () => bootRef.current?.offlineSummary ?? null,
  );
  const [hudPulse, setHudPulse] = useState(false);
  const [xpPulse, setXpPulse] = useState<'none' | 'gain' | 'level'>('none');
  const [buyMode, setBuyMode] = useState<BuyMode>('1');
  const [poppedUpgrade, setPoppedUpgrade] = useState<UpgradeId | null>(null);
  const [poppedPrestige, setPoppedPrestige] = useState<PrestigeUpgradeId | null>(null);
  const [poppedShop, setPoppedShop] = useState<ShopUpgradeId | null>(null);
  const [poppedMill, setPoppedMill] = useState<MillUpgradeId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [bossOpen, setBossOpen] = useState(false);
  const [selectedBossId, setSelectedBossId] = useState<BossId>('amber_marmot');
  const [devModalOpen, setDevModalOpen] = useState(false);
  const [devTimeScale, setDevTimeScale] = useState(1);
  const devTimeScaleRef = useRef(1);

  const pulseTimerRef = useRef<number | null>(null);
  const xpPulseTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const prestigePopTimerRef = useRef<number | null>(null);
  const shopPopTimerRef = useRef<number | null>(null);
  const millPopTimerRef = useRef<number | null>(null);
  const hiddenAtRef = useRef<number | null>(null);

  usePreventMobileZoom();

  const syncUi = useCallback(() => {
    setTick((n) => (n + 1) % 1_000_000);
  }, []);

  const triggerHudPulse = useCallback(() => {
    if (stateRef.current.settings.reducedMotion) return;
    setHudPulse(false);
    requestAnimationFrame(() => setHudPulse(true));
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setHudPulse(false), 240);
  }, []);

  const triggerXpPulse = useCallback((leveledUp: boolean) => {
    if (stateRef.current.settings.reducedMotion) return;
    setXpPulse('none');
    requestAnimationFrame(() => setXpPulse(leveledUp ? 'level' : 'gain'));
    if (xpPulseTimerRef.current !== null) window.clearTimeout(xpPulseTimerRef.current);
    xpPulseTimerRef.current = window.setTimeout(
      () => setXpPulse('none'),
      leveledUp ? 480 : 280,
    );
  }, []);

  useEffect(() => {
    logSessionStart(stateRef.current, devTimeScaleRef.current);
    if (bootRef.current?.offlineSummary) {
      logOfflineSummary(bootRef.current.offlineSummary, stateRef.current, devTimeScaleRef.current);
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      saveToLocalStorage(stateRef.current);
    }, 3000);
    const onHide = () => saveToLocalStorage(stateRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        saveToLocalStorage(stateRef.current);
      } else if (document.visibilityState === 'visible') {
        const since = hiddenAtRef.current ?? stateRef.current.lastSavedAt;
        hiddenAtRef.current = null;
        const elapsedSec = Math.max(0, (Date.now() - since) / 1000);
        const report = simulateOfflineProgress(stateRef.current, elapsedSec);
        if (report) {
          saveToLocalStorage(stateRef.current);
          setOfflineSummary(report);
          syncUi();
        }
      }
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (xpPulseTimerRef.current !== null) window.clearTimeout(xpPulseTimerRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
      if (prestigePopTimerRef.current !== null) window.clearTimeout(prestigePopTimerRef.current);
      if (shopPopTimerRef.current !== null) window.clearTimeout(shopPopTimerRef.current);
      if (millPopTimerRef.current !== null) window.clearTimeout(millPopTimerRef.current);
    };
  }, [syncUi]);

  const openMenuAt = (screen: MenuScreenId) => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setBossOpen(false);
    setMenuScreen(screen);
    setMenuOpen(true);
  };

  const closeMenu = () => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setMenuOpen(false);
    setMenuScreen('hub');
  };

  const openBossArena = (targetBoss?: BossId) => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setSelectedBossId(targetBoss ?? getActiveBossId(stateRef.current));
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen(true);
  };

  const toggleBossArena = () => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen((prev) => {
      if (!prev) setSelectedBossId(getActiveBossId(stateRef.current));
      return !prev;
    });
  };

  const handleBuy = (id: UpgradeId, mode: BuyMode) => {
    const state = stateRef.current;
    if (buyUpgradeBulk(state, id, mode, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    sfx.upgrade(state.settings.soundEnabled);
    haptics.special(!state.settings.reducedMotion);
    setPoppedUpgrade(id);
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => setPoppedUpgrade(null), 280);
    syncUi();
  };

  const handleBuyPrestige = (id: PrestigeUpgradeId, mode: BuyMode) => {
    const state = stateRef.current;
    if (buyPrestigeUpgradeBulk(state, id, mode, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    if (id === 'extra_plot') {
      sfx.expand(state.settings.soundEnabled);
      haptics.milestone(!state.settings.reducedMotion);
    } else {
      sfx.upgrade(state.settings.soundEnabled);
      haptics.special(!state.settings.reducedMotion);
    }
    setPoppedPrestige(id);
    if (prestigePopTimerRef.current !== null) window.clearTimeout(prestigePopTimerRef.current);
    prestigePopTimerRef.current = window.setTimeout(() => setPoppedPrestige(null), 280);
    syncUi();
  };

  const handlePerformPrestige = () => {
    const state = stateRef.current;
    const earned = performPrestige(state, pendingEventsRef.current);
    if (earned <= 0) return;
    saveToLocalStorage(state);
    sfx.bossVictory(state.settings.soundEnabled);
    haptics.milestone(!state.settings.reducedMotion);
    syncUi();
  };

  const handleClaimPearls = () => {
    const state = stateRef.current;
    const claimed = claimPearls(state, pendingEventsRef.current);
    if (claimed <= 0) return;
    saveToLocalStorage(state);
    sfx.pearlClaim(state.settings.soundEnabled);
    haptics.milestone(!state.settings.reducedMotion);
    syncUi();
  };

  const handleBuyShop = (id: ShopUpgradeId, mode: BuyMode) => {
    const state = stateRef.current;
    if (buyShopUpgradeBulk(state, id, mode, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    sfx.upgrade(state.settings.soundEnabled);
    haptics.special(!state.settings.reducedMotion);
    setPoppedShop(id);
    if (shopPopTimerRef.current !== null) window.clearTimeout(shopPopTimerRef.current);
    shopPopTimerRef.current = window.setTimeout(() => setPoppedShop(null), 280);
    syncUi();
  };

  const handleSellCrop = (crop: CropId, quantity: number) => {
    const state = stateRef.current;
    if (sellCrop(state, crop, quantity, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    sfx.upgrade(state.settings.soundEnabled);
    haptics.tap(!state.settings.reducedMotion);
    syncUi();
  };

  const handleSellAllCrops = () => {
    const state = stateRef.current;
    if (sellAllCrops(state, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    sfx.pearlClaim(state.settings.soundEnabled);
    haptics.special(!state.settings.reducedMotion);
    syncUi();
  };

  const handleFulfillContract = (contractId: number) => {
    const state = stateRef.current;
    if (!fulfillMarketContract(state, contractId, pendingEventsRef.current)) return;
    saveToLocalStorage(state);
    sfx.pearlClaim(state.settings.soundEnabled);
    haptics.milestone(!state.settings.reducedMotion);
    syncUi();
  };

  const handleActivateItem = (id: ActiveItemId) => {
    const state = stateRef.current;
    if (!activateItem(state, id, pendingEventsRef.current)) return;
    saveToLocalStorage(state);
    sfx.expand(state.settings.soundEnabled);
    haptics.milestone(!state.settings.reducedMotion);
    syncUi();
  };

  const handleToggleMillRecipe = (id: MillGoodId) => {
    const state = stateRef.current;
    toggleMillRecipe(state, id);
    saveToLocalStorage(state);
    haptics.tap(!state.settings.reducedMotion);
    syncUi();
  };

  const handleToggleBee = (id: BeeId) => {
    const state = stateRef.current;
    toggleBeeDeployed(state, id);
    saveToLocalStorage(state);
    haptics.tap(!state.settings.reducedMotion);
    syncUi();
  };

  const handleBuyMill = (id: MillUpgradeId, mode: BuyMode) => {
    const state = stateRef.current;
    if (buyMillUpgradeBulk(state, id, mode, pendingEventsRef.current) <= 0) return;
    saveToLocalStorage(state);
    sfx.upgrade(state.settings.soundEnabled);
    haptics.special(!state.settings.reducedMotion);
    setPoppedMill(id);
    if (millPopTimerRef.current !== null) window.clearTimeout(millPopTimerRef.current);
    millPopTimerRef.current = window.setTimeout(() => setPoppedMill(null), 280);
    syncUi();
  };

  const handleBossDefeated = useCallback(
    (bossId: BossId) => {
      const state = stateRef.current;
      recordBossVictory(state, bossId, pendingEventsRef.current);
      saveToLocalStorage(state);
      syncUi();
    },
    [syncUi],
  );

  const handleWaveStep = (delta: number) => {
    const state = stateRef.current;
    if (goToWave(state, state.currentWave + delta)) {
      haptics.tap(!state.settings.reducedMotion);
      saveToLocalStorage(state);
      syncUi();
    }
  };

  const handleToggleAutoWave = () => {
    const state = stateRef.current;
    toggleAutoAdvanceWave(state);
    haptics.tap(!state.settings.reducedMotion);
    saveToLocalStorage(state);
    syncUi();
  };

  const handleToggleSound = () => {
    stateRef.current.settings.soundEnabled = !stateRef.current.settings.soundEnabled;
    saveToLocalStorage(stateRef.current);
    syncUi();
  };

  const handleToggleReducedMotion = () => {
    stateRef.current.settings.reducedMotion = !stateRef.current.settings.reducedMotion;
    saveToLocalStorage(stateRef.current);
    syncUi();
  };

  const handleChangeDevTimeScale = (scale: number) => {
    devTimeScaleRef.current = scale;
    setDevTimeScale(scale);
  };

  const handleSimulateOfflineDev = (seconds: number): boolean => {
    const report = simulateOfflineProgress(stateRef.current, seconds);
    if (!report) return false;
    logOfflineSummary(report, stateRef.current, devTimeScaleRef.current);
    saveToLocalStorage(stateRef.current);
    setDevModalOpen(false);
    setOfflineSummary(report);
    syncUi();
    return true;
  };

  const handleCloseOfflineModal = () => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setOfflineSummary(null);
  };

  const handleClaimOfflinePearlsAndClose = () => {
    handleClaimPearls();
    setOfflineSummary(null);
  };

  const handleImportSave = (raw: string): boolean => {
    const imported = deserializeState(raw);
    if (!imported) return false;
    stateRef.current = imported;
    pendingEventsRef.current.length = 0;
    saveToLocalStorage(imported);
    setOfflineSummary(null);
    syncUi();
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
  const comboMult = getComboYieldMultiplier(
    state.harvestCombo,
    state.prestigeUpgrades.prestige_combo,
  );
  const prestigeOpen = isPrestigeUnlocked(state);
  const shopOpen = isShopUnlocked(state);
  const marketOpen = isMarketUnlocked(state);
  const showApple =
    state.totalCrops.apple > 0 || state.crops.apple > 0 || state.maxWaveUnlocked >= 8;
  const showGold = marketOpen || state.gold > 0 || state.totalGold > 0;
  const showAmber = prestigeOpen || state.amber > 0 || state.totalAmber > 0;
  const showPearls = shopOpen || state.pearls > 0 || state.totalPearls > 0;
  const xpNeed = getXpForNextLevel(state.runLevel);
  const xpPct = Math.min(100, Math.round((state.runXp / Math.max(1, xpNeed)) * 100));
  const pearlIcon = getPearlIconUrl();
  const goldIcon = getGoldIconUrl();

  const benchBadge = hasAnyUpgradeAffordable(state);
  const prestigeBadge = hasAnyPrestigeAction(state);
  const shopBadge = hasAnyShopAction(state);
  const marketBadge = hasAnyMarketAction(state);
  const millBadge = hasAnyMillAction(state);
  const badges: Partial<Record<MenuIconId, boolean>> = {
    bench: benchBadge,
    prestige: prestigeBadge,
    shop: shopBadge,
    market: marketBadge,
    mill: millBadge,
  };
  const badgeCount = Object.values(badges).filter(Boolean).length;

  const benchActive = menuOpen && menuScreen === 'bench';
  const shopActive = menuOpen && menuScreen === 'shop';
  const overlayActive = menuOpen || bossOpen;

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#17110e]">
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        {/* === FULL-SKY FARM VIEWPORT + D1 OPEN-SKY FLOATING HUD + D3 RIGHT SIGNPOST === */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FieldCanvas
            stateRef={stateRef}
            pendingEventsRef={pendingEventsRef}
            timeScaleRef={import.meta.env.DEV ? devTimeScaleRef : undefined}
            onHudPulse={triggerHudPulse}
            onXpPulse={triggerXpPulse}
            onSyncUi={syncUi}
            onOpenScreen={openMenuAt}
          />

          {/* D1 Open-Sky Floating Resource Pills & XP Gauge (zero opaque header bar!) */}
          {!bossOpen && (
            <div className="pointer-events-none absolute inset-x-2 top-[calc(0.45rem+env(safe-area-inset-top))] z-20 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="pointer-events-auto flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => openMenuAt('bench')}
                    className={`ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition ${
                      hudPulse ? 'animate-hud-bump' : ''
                    }`}
                    title="Blé — Ouvrir l’Établi"
                  >
                    <img
                      src={getSpriteDataUrl('wheat')}
                      alt=""
                      aria-hidden="true"
                      className="w-3.5 h-3.5 pixelated shrink-0"
                    />
                    <span className="text-[11px] font-black tabular-nums">
                      {formatNumber(state.crops.wheat)}
                    </span>
                  </button>

                  {showApple && (
                    <button
                      type="button"
                      onClick={() => openMenuAt('bench')}
                      className="ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition"
                      title="Pommes-Braise"
                    >
                      <img
                        src={getSpriteDataUrl('apple')}
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 pixelated shrink-0"
                      />
                      <span className="text-[11px] font-black tabular-nums">
                        {formatNumber(state.crops.apple)}
                      </span>
                    </button>
                  )}

                  {showGold && (
                    <button
                      type="button"
                      onClick={() => openMenuAt('market')}
                      className="ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition"
                      title="Or — Ouvrir le Marché"
                    >
                      <img
                        src={goldIcon}
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 pixelated shrink-0"
                      />
                      <span className="text-[11px] font-black tabular-nums text-[#ffe680]">
                        {formatNumber(state.gold)}
                      </span>
                    </button>
                  )}

                  {showAmber && (
                    <button
                      type="button"
                      onClick={() => openMenuAt('prestige')}
                      className="ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition"
                      title="Ambre — Ouvrir le Prestige"
                    >
                      <img
                        src={getAmberIconUrl()}
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 pixelated shrink-0"
                      />
                      <span className="text-[11px] font-black tabular-nums text-[#ffe9a8]">
                        {formatNumber(state.amber)}
                      </span>
                    </button>
                  )}

                  {showPearls && (
                    <button
                      type="button"
                      onClick={() => openMenuAt('shop')}
                      className="ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition"
                      title="Perles de Rosée — Ouvrir la Boutique"
                    >
                      <img
                        src={pearlIcon}
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 pixelated shrink-0"
                      />
                      <span className="text-[11px] font-black tabular-nums text-[#aef6ff]">
                        {formatNumber(state.pearls)}
                      </span>
                    </button>
                  )}

                  {state.harvestCombo >= 2 && (
                    <div className="flex items-center gap-0.5 bg-[#662610]/92 border border-[#ff9d47] rounded-full px-1.5 py-0.5 text-[9.5px] font-black text-[#ffe4b5] tabular-nums">
                      <Flame className="w-2.5 h-2.5 text-[#ffae42] shrink-0" aria-hidden="true" />
                      <span>×{state.harvestCombo}</span>
                      <span className="text-[8.5px] text-[#ffd466]">
                        +{Math.round((comboMult - 1) * 100)}%
                      </span>
                    </div>
                  )}
                </div>

                {import.meta.env.DEV && (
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
                )}
              </div>

              <button
                type="button"
                onClick={() => openMenuAt('bench')}
                title={`Niveau ${state.runLevel} — ${state.runXp}/${xpNeed} XP`}
                className="pointer-events-auto ui-float-pill rounded-full px-2.5 py-0.5 inline-flex items-center gap-1.5"
              >
                <span
                  className={`text-[9.5px] font-black tabular-nums ${
                    xpPulse === 'level' ? 'text-[#ffe680]' : 'text-[#e8d2ff]'
                  }`}
                >
                  Niv.{state.runLevel}
                </span>
                <div
                  className={`w-20 h-[5px] bg-black/50 rounded-full overflow-hidden border ${
                    xpPulse === 'level'
                      ? 'border-[#ffe066] animate-xp-level'
                      : xpPulse === 'gain'
                        ? 'border-[#c98fff] animate-xp-gain'
                        : 'border-white/25'
                  }`}
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#8f4cf2] to-[#ebd4ff] transition-all duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="text-[8.5px] font-bold tabular-nums text-[#ded0eb]">
                  {state.runXp}/{xpNeed}
                </span>
              </button>
            </div>
          )}

          {!bossOpen && !menuOpen && (
            <ActiveItemRail state={state} onActivateItem={handleActivateItem} />
          )}

          <WaveRail
            state={state}
            bossActive={bossOpen}
            onOpenBoss={toggleBossArena}
            onStepWave={handleWaveStep}
            onToggleAuto={handleToggleAutoWave}
          />

          <BossOverlay
            open={bossOpen}
            bossId={selectedBossId}
            stateRef={stateRef}
            timeScaleRef={import.meta.env.DEV ? devTimeScaleRef : undefined}
            onSelectBoss={setSelectedBossId}
            onClose={() => {
              haptics.tap(!state.settings.reducedMotion);
              setBossOpen(false);
            }}
            onBossDefeated={handleBossDefeated}
            onOpenShop={() => {
              setBossOpen(false);
              openMenuAt('shop');
            }}
            onOpenPrestige={() => {
              setBossOpen(false);
              openMenuAt('prestige');
            }}
            onOpenHive={() => {
              setBossOpen(false);
              openMenuAt('hive');
            }}
            onOpenMill={() => {
              setBossOpen(false);
              openMenuAt('mill');
            }}
          />

          <MenuOverlay
            open={menuOpen}
            screen={menuScreen}
            state={state}
            badges={badges}
            onNavigate={(next) => {
              haptics.tap(!state.settings.reducedMotion);
              setMenuScreen(next);
            }}
            onClose={closeMenu}
            renderScreen={(screen) => {
              if (screen === 'bench') {
                return (
                  <BenchScreen
                    state={state}
                    buyMode={buyMode}
                    poppedId={poppedUpgrade}
                    onChangeBuyMode={setBuyMode}
                    onBuyUpgrade={handleBuy}
                  />
                );
              }
              if (screen === 'prestige') {
                return (
                  <PrestigeScreen
                    state={state}
                    buyMode={buyMode}
                    poppedId={poppedPrestige}
                    onChangeBuyMode={setBuyMode}
                    onPerformPrestige={handlePerformPrestige}
                    onBuyPrestigeUpgrade={handleBuyPrestige}
                    onGoToBoss={(bossId) => openBossArena(bossId)}
                  />
                );
              }
              if (screen === 'shop') {
                return (
                  <ShopScreen
                    state={state}
                    buyMode={buyMode}
                    poppedId={poppedShop}
                    onChangeBuyMode={setBuyMode}
                    onBuyShopUpgrade={handleBuyShop}
                    onGoToBoss={() => openBossArena('amber_marmot')}
                  />
                );
              }
              if (screen === 'hive') {
                return (
                  <HiveScreen
                    state={state}
                    onToggleBee={handleToggleBee}
                    onGoToBoss={(bossId) => openBossArena(bossId)}
                  />
                );
              }
              if (screen === 'market') {
                return (
                  <MarketScreen
                    state={state}
                    onFulfillContract={handleFulfillContract}
                    onSellCrop={handleSellCrop}
                    onSellAll={handleSellAllCrops}
                    onGoToBoss={(bossId) => openBossArena(bossId)}
                  />
                );
              }
              if (screen === 'mill') {
                return (
                  <MillScreen
                    state={state}
                    buyMode={buyMode}
                    poppedId={poppedMill}
                    onChangeBuyMode={setBuyMode}
                    onToggleRecipe={handleToggleMillRecipe}
                    onBuyMillUpgrade={handleBuyMill}
                    onGoToBoss={(bossId) => openBossArena(bossId)}
                  />
                );
              }
              if (screen === 'stats') {
                return <StatsScreen state={state} />;
              }
              return (
                <SettingsScreen
                  state={state}
                  onToggleSound={handleToggleSound}
                  onToggleReducedMotion={handleToggleReducedMotion}
                  onImportSave={handleImportSave}
                  onResetSave={handleReset}
                />
              );
            }}
          />
        </div>

        {/* === D3 BOTTOM DOCK (Établi · Menu · Vertical Glass Dew Vial) === */}
        <footer className="ui-bar-bottom relative z-40 overflow-visible px-2.5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (benchActive ? closeMenu() : openMenuAt('bench'))}
              className={`ui-btn relative flex-[1.15] h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
                benchActive ? 'ui-btn-buy' : 'ui-btn-wood'
              }`}
            >
              <img
                src={getMenuIconUrl('bench')}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 pixelated shrink-0"
              />
              <span>Établi</span>
              {benchBadge && !benchActive && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (bossOpen) setBossOpen(false);
                else if (menuOpen) closeMenu();
                else openMenuAt('hub');
              }}
              aria-label={overlayActive ? 'Revenir à la ferme' : 'Ouvrir le Menu'}
              className={`ui-btn relative flex-1 h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
                overlayActive ? 'ui-btn-buy' : 'ui-btn-amber'
              }`}
            >
              <img
                src={overlayActive ? getDockFarmIconUrl() : getDockMenuIconUrl()}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 pixelated shrink-0"
              />
              <span>{overlayActive ? 'Ferme' : 'Menu'}</span>
              {!overlayActive && badgeCount > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5bd446] border border-[#211007] text-[9px] font-black text-[#12260a] flex items-center justify-center">
                  {badgeCount}
                </span>
              )}
            </button>

            <DewVialButton
              state={state}
              shopActive={shopActive}
              overlayActive={overlayActive}
              onClaimPearls={handleClaimPearls}
              onToggleShop={() => (shopActive ? closeMenu() : openMenuAt('shop'))}
            />
          </div>
        </footer>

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
            onClose={() => setDevModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
