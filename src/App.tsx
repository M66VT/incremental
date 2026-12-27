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
        {/* Minimal, Crystal-Clear Top HUD: Pixel Resources + Single Run-XP Bar */}
        <header className="wood-bar-top text-[#fdf6e7] px-2.5 pt-[calc(0.4rem+env(safe-area-inset-top))] pb-1.5 border-b-2 border-[#211007] space-y-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => openMenuAt('bench')}
                className={`game-hud-counter flex items-center gap-1.5 rounded-lg px-2 py-0.5 active:scale-95 transition ${
                  hudPulse ? 'animate-hud-bump border-[#ffe575]' : ''
                }`}
                title="Blé — Ouvrir l’Établi"
              >
                <img
                  src={getSpriteDataUrl('wheat')}
                  alt=""
                  aria-hidden="true"
                  className="w-4 h-4 pixelated shrink-0"
                />
                <span className="text-xs font-black tabular-nums text-[#fff6d6]">
                  {formatNumber(state.crops.wheat)}
                </span>
              </button>

              {showApple && (
                <button
                  type="button"
                  onClick={() => openMenuAt('bench')}
                  className="game-hud-counter flex items-center gap-1.5 rounded-lg px-2 py-0.5 border-[#9e3f35] active:scale-95 transition"
                  title="Pommes-Braise"
                >
                  <img
                    src={getSpriteDataUrl('apple')}
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 pixelated shrink-0"
                  />
                  <span className="text-xs font-black tabular-nums text-[#ffe0d9]">
                    {formatNumber(state.crops.apple)}
                  </span>
                </button>
              )}

              {showAmber && (
                <button
                  type="button"
                  onClick={() => openMenuAt('prestige')}
                  className="game-hud-counter flex items-center gap-1.5 rounded-lg px-2 py-0.5 border-[#c78022] active:scale-95 transition"
                  title="Ambre — Ouvrir le Prestige"
                >
                  <img
                    src={getAmberIconUrl()}
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 pixelated shrink-0"
                  />
                  <span className="text-xs font-black tabular-nums text-[#ffe9a8]">
                    {formatNumber(state.amber)}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {state.harvestCombo >= 2 && (
                <div className="flex items-center gap-0.5 bg-[#662610] border border-[#ff9d47] rounded-md px-1.5 py-0.5 text-[10px] font-black text-[#ffe4b5] tabular-nums">
                  <Flame className="w-3 h-3 text-[#ffae42] shrink-0" aria-hidden="true" />
                  <span>×{state.harvestCombo}</span>
                  <span className="text-[9px] text-[#ffd466]">
                    +{Math.round((comboMult - 1) * 100)}%
                  </span>
                </div>
              )}

              {import.meta.env.DEV && (
                <button
                  type="button"
                  onClick={() => setDevModalOpen(true)}
                  title="Envoyer une image de référence"
                  className="px-1.5 py-0.5 rounded bg-[#3d2557] border border-[#b48cff]/70 text-[#f0e0ff] text-[9px] font-black active:scale-95 transition"
                >
                  DEV
                </button>
              )}
            </div>
          </div>

          {/* Single Clean Run Level & XP Bar (pulses subtly in violet on every harvest!) */}
          <button
            type="button"
            onClick={() => openMenuAt('bench')}
            className="w-full flex items-center gap-2 active:opacity-85"
            title={`Niveau ${state.runLevel} — ${state.runXp}/${xpNeed} XP`}
          >
            <span
              className={`shrink-0 text-[10px] font-black tabular-nums transition-colors ${
                xpPulse === 'level' ? 'text-[#ffe680]' : 'text-[#e6ccff]'
              }`}
            >
              Niv. {state.runLevel}
            </span>
            <div
              className={`flex-1 h-[7px] bg-[#170c06] rounded-full overflow-hidden border transition-colors ${
                xpPulse === 'level'
                  ? 'border-[#ffe066] animate-xp-level'
                  : xpPulse === 'gain'
                    ? 'border-[#c98fff] animate-xp-gain'
                    : 'border-[#5c3e7a]'
              }`}
            >
              <div
                className="h-full bg-gradient-to-r from-[#8f4cf2] via-[#b87aff] to-[#ebd4ff] transition-all duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="shrink-0 text-[9px] font-extrabold tabular-nums text-[#ccb5e6]">
              {state.runXp}/{xpNeed} XP
            </span>
          </button>
        </header>

        {/* Full-screen breathable Farm + Compact Top-Right Boss & Wave Totem + On-Screen Boss Arena + Menu */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <FieldCanvas
            stateRef={stateRef}
            pendingEventsRef={pendingEventsRef}
            onHudPulse={triggerHudPulse}
            onXpPulse={triggerXpPulse}
            onSyncUi={syncUi}
          />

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

        {/* Carved Neo-Pixel Wood & Brass Bottom Dock: Établi | Menu/Ferme | Prestige */}
        <footer className="relative z-40 wood-bar-bottom border-t-2 border-[#1f0f06] px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0">
          <div className="grid grid-cols-3 gap-2">
            {/* Left: Établi */}
            <button
              type="button"
              onClick={() => (benchActive ? closeMenu() : openMenuAt('bench'))}
              className={`relative h-[46px] rounded-lg px-2 flex items-center justify-center gap-1.5 text-xs font-black tracking-tight transition ${
                benchActive ? 'game-dock-btn-active text-white' : 'game-dock-btn text-[#f7ebd4]'
              }`}
            >
              <img
                src={getMenuIconUrl('bench')}
                alt=""
                aria-hidden="true"
                className="w-6 h-6 pixelated shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]"
              />
              <span>Établi</span>
              {benchBadge && !benchActive && (
                <span
                  className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e] ${
                    state.settings.reducedMotion ? '' : 'animate-badge-ring'
                  }`}
                />
              )}
            </button>

            {/* Center: Menu / Ferme */}
            <button
              type="button"
              onClick={() => {
                if (bossOpen) {
                  setBossOpen(false);
                } else if (menuOpen) {
                  closeMenu();
                } else {
                  openMenuAt('hub');
                }
              }}
              aria-expanded={menuOpen}
              aria-label={overlayActive ? 'Revenir à la ferme' : 'Ouvrir le Menu'}
              className={`relative h-[46px] rounded-lg px-2 flex items-center justify-center gap-1.5 text-xs font-black tracking-tight transition ${
                overlayActive
                  ? 'game-dock-btn-active text-white'
                  : 'game-dock-btn-gold text-[#291304]'
              }`}
            >
              <img
                src={overlayActive ? getDockFarmIconUrl() : getDockMenuIconUrl()}
                alt=""
                aria-hidden="true"
                className="w-6 h-6 pixelated shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
              />
              <span>{overlayActive ? 'Ferme' : 'Menu'}</span>
              {!overlayActive && badgeCount > 0 && (
                <span
                  aria-label={`${badgeCount} actions disponibles`}
                  className={`absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5bd446] border-2 border-[#211007] text-[9px] font-black text-[#12260a] flex items-center justify-center tabular-nums ${
                    state.settings.reducedMotion ? '' : 'animate-badge-ring'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>

            {/* Right: Prestige */}
            <button
              type="button"
              onClick={() => (prestigeActive ? closeMenu() : openMenuAt('prestige'))}
              className={`relative h-[46px] rounded-lg px-2 flex items-center justify-center gap-1.5 text-xs font-black tracking-tight transition ${
                prestigeActive
                  ? 'game-dock-btn-amber text-[#fff7e0]'
                  : 'game-dock-btn text-[#f7ebd4]'
              }`}
            >
              <span className="relative shrink-0">
                <img
                  src={getMenuIconUrl('prestige')}
                  alt=""
                  aria-hidden="true"
                  className={`w-6 h-6 pixelated drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)] ${
                    prestigeOpen ? '' : 'opacity-65 saturate-50'
                  }`}
                />
                {!prestigeOpen && (
                  <Lock className="w-3 h-3 text-[#ffd466] absolute -bottom-0.5 -right-1 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]" />
                )}
              </span>
              <span>Prestige</span>
              {prestigeBadge && !prestigeActive && (
                <span
                  className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e] ${
                    state.settings.reducedMotion ? '' : 'animate-badge-ring'
                  }`}
                />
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
