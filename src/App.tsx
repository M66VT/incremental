import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Lock } from 'lucide-react';
import { haptics } from './audio/haptics';
import { sfx } from './audio/sfx';
import {
  getAmberIconUrl,
  getDockFarmIconUrl,
  getDockMenuIconUrl,
  getMenuIconUrl,
} from './canvas/menuIcons';
import { getSpriteDataUrl } from './canvas/sprites';
import { formatNumber } from './engine/format';
import { clearLocalStorageSave, loadFromLocalStorage, saveToLocalStorage } from './engine/save';
import {
  applyOfflineNaturalGrowth,
  buyPrestigeUpgradeBulk,
  buyUpgradeBulk,
  createInitialState,
  getComboYieldMultiplier,
  getXpForNextLevel,
  goToWave,
  hasAnyPrestigeAction,
  hasAnyUpgradeAffordable,
  isPrestigeUnlocked,
  performPrestige,
  recordBossVictory,
  toggleAutoAdvanceWave,
} from './engine/simulation';
import type {
  BossId,
  BuyMode,
  FieldEvent,
  GameState,
  MenuIconId,
  MenuScreenId,
  PrestigeUpgradeId,
  UpgradeId,
} from './engine/types';
import { BenchScreen } from './ui/BenchScreen';
import { BossOverlay } from './ui/BossOverlay';
import { DevRefModal } from './ui/DevRefModal';
import { FieldCanvas } from './ui/FieldCanvas';
import { MenuOverlay } from './ui/MenuOverlay';
import { PrestigeScreen } from './ui/PrestigeScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { WaveRail } from './ui/WaveRail';
import { usePreventMobileZoom } from './ui/hooks/usePreventMobileZoom';

function loadInitialGameState(): GameState {
  const loaded = loadFromLocalStorage();
  if (!loaded) return createInitialState();
  const elapsedSec = Math.max(0, (Date.now() - loaded.lastSavedAt) / 1000);
  if (elapsedSec >= 2) {
    applyOfflineNaturalGrowth(loaded, elapsedSec);
  }
  loaded.lastSavedAt = Date.now();
  return loaded;
}

export function App() {
  const stateRef = useRef<GameState>(loadInitialGameState());
  const pendingEventsRef = useRef<FieldEvent[]>([]);
  const [, setTick] = useState(0);
  const [hudPulse, setHudPulse] = useState(false);
  const [xpPulse, setXpPulse] = useState<'none' | 'gain' | 'level'>('none');
  const [buyMode, setBuyMode] = useState<BuyMode>('1');
  const [poppedUpgrade, setPoppedUpgrade] = useState<UpgradeId | null>(null);
  const [poppedPrestige, setPoppedPrestige] = useState<PrestigeUpgradeId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuScreen, setMenuScreen] = useState<MenuScreenId>('hub');
  const [bossOpen, setBossOpen] = useState(false);
  const [devModalOpen, setDevModalOpen] = useState(false);

  const pulseTimerRef = useRef<number | null>(null);
  const xpPulseTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const prestigePopTimerRef = useRef<number | null>(null);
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
    const id = window.setInterval(() => {
      saveToLocalStorage(stateRef.current);
    }, 3000);
    const onHide = () => saveToLocalStorage(stateRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        saveToLocalStorage(stateRef.current);
      } else if (hiddenAtRef.current !== null) {
        const elapsedSec = Math.max(0, (Date.now() - hiddenAtRef.current) / 1000);
        hiddenAtRef.current = null;
        if (elapsedSec >= 2) {
          applyOfflineNaturalGrowth(stateRef.current, elapsedSec);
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

  const openBossArena = () => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen(true);
  };

  const toggleBossArena = () => {
    haptics.tap(!stateRef.current.settings.reducedMotion);
    setMenuOpen(false);
    setMenuScreen('hub');
    setBossOpen((prev) => !prev);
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

  const handleReset = () => {
    clearLocalStorageSave();
    stateRef.current = createInitialState();
    pendingEventsRef.current.length = 0;
    setBossOpen(false);
    closeMenu();
    syncUi();
  };

  const state = stateRef.current;
  const comboMult = getComboYieldMultiplier(state.harvestCombo);
  const prestigeOpen = isPrestigeUnlocked(state);
  const showApple =
    state.totalCrops.apple > 0 || state.crops.apple > 0 || state.maxWaveUnlocked >= 8;
  const showAmber = prestigeOpen || state.amber > 0 || state.totalAmber > 0;
  const xpNeed = getXpForNextLevel(state.runLevel);
  const xpPct = Math.min(100, Math.round((state.runXp / Math.max(1, xpNeed)) * 100));

  const benchBadge = hasAnyUpgradeAffordable(state);
  const prestigeBadge = hasAnyPrestigeAction(state);
  const badges: Partial<Record<MenuIconId, boolean>> = {
    bench: benchBadge,
    prestige: prestigeBadge,
  };
  const badgeCount = Object.values(badges).filter(Boolean).length;

  const benchActive = menuOpen && menuScreen === 'bench';
  const prestigeActive = menuOpen && menuScreen === 'prestige';
  const overlayActive = menuOpen || bossOpen;

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#17110e]">
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        {/* === FULL-SKY FARM VIEWPORT + D1 OPEN-SKY FLOATING HUD + D3 RIGHT SIGNPOST === */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FieldCanvas
            stateRef={stateRef}
            pendingEventsRef={pendingEventsRef}
            onHudPulse={triggerHudPulse}
            onXpPulse={triggerXpPulse}
            onSyncUi={syncUi}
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
                    title="Envoyer une image de référence"
                    className="pointer-events-auto px-1.5 py-0.5 rounded bg-[#3d2557]/90 border border-[#b48cff]/70 text-[#f0e0ff] text-[9px] font-black active:scale-95 transition shrink-0"
                  >
                    DEV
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

          <WaveRail
            state={state}
            bossActive={bossOpen}
            onOpenBoss={toggleBossArena}
            onStepWave={handleWaveStep}
            onToggleAuto={handleToggleAutoWave}
          />

          <BossOverlay
            open={bossOpen}
            stateRef={stateRef}
            onClose={() => {
              haptics.tap(!state.settings.reducedMotion);
              setBossOpen(false);
            }}
            onBossDefeated={handleBossDefeated}
            onOpenPrestige={() => {
              setBossOpen(false);
              openMenuAt('prestige');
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
                    onGoToBoss={openBossArena}
                  />
                );
              }
              return (
                <SettingsScreen
                  state={state}
                  onToggleSound={handleToggleSound}
                  onToggleReducedMotion={handleToggleReducedMotion}
                  onResetSave={handleReset}
                />
              );
            }}
          />
        </div>

        {/* === D3 ASYMMETRIC RIGHT-THUMB BOTTOM DOCK (Établi · Prestige · Compact Menu Square) === */}
        <footer className="ui-bar-bottom relative z-40 px-2.5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (benchActive ? closeMenu() : openMenuAt('bench'))}
              className={`ui-btn relative flex-[1.2] h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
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
              onClick={() => (prestigeActive ? closeMenu() : openMenuAt('prestige'))}
              className={`ui-btn relative flex-1 h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
                prestigeActive ? 'ui-btn-amber' : 'ui-btn-wood'
              }`}
            >
              <span className="relative shrink-0">
                <img
                  src={getMenuIconUrl('prestige')}
                  alt=""
                  aria-hidden="true"
                  className={`w-5 h-5 pixelated ${prestigeOpen ? '' : 'opacity-65'}`}
                />
                {!prestigeOpen && (
                  <Lock className="w-2.5 h-2.5 text-[#ffd466] absolute -bottom-0.5 -right-1" />
                )}
              </span>
              <span>Prestige</span>
              {prestigeBadge && !prestigeActive && (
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
              className={`ui-btn relative w-[64px] h-[42px] shrink-0 flex flex-col items-center justify-center leading-none ${
                overlayActive ? 'ui-btn-buy' : 'ui-btn-amber'
              }`}
            >
              <img
                src={overlayActive ? getDockFarmIconUrl() : getDockMenuIconUrl()}
                alt=""
                aria-hidden="true"
                className="w-[18px] h-[18px] pixelated"
              />
              <span className="text-[9px] mt-0.5">{overlayActive ? 'Ferme' : 'Menu'}</span>
              {!overlayActive && badgeCount > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5bd446] border border-[#211007] text-[9px] font-black text-[#12260a] flex items-center justify-center">
                  {badgeCount}
                </span>
              )}
            </button>
          </div>
        </footer>

        {import.meta.env.DEV && (
          <DevRefModal open={devModalOpen} onClose={() => setDevModalOpen(false)} />
        )}
      </div>
    </div>
  );
}
