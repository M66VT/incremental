import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Droplets,
  Flame,
  Grid3x3,
  RotateCcw,
  Sprout,
  Swords,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react';
import { haptics } from './audio/haptics';
import { UPGRADE_ORDER, UPGRADES } from './engine/config';
import { formatNumber } from './engine/format';
import { clearLocalStorageSave, loadFromLocalStorage, saveToLocalStorage } from './engine/save';
import {
  buyUpgrade,
  canBuyUpgrade,
  createInitialState,
  getBaseHarvestYield,
  getComboYieldMultiplier,
  getScytheDamage,
  getUpgradeCost,
  getWetGrowthMultiplier,
} from './engine/simulation';
import type { FieldEvent, GameState, UpgradeId } from './engine/types';
import { FieldCanvas } from './ui/FieldCanvas';
import { usePreventMobileZoom } from './ui/hooks/usePreventMobileZoom';

const UPGRADE_META: Record<
  UpgradeId,
  {
    icon: typeof Swords;
    accent: string;
    activeBg: string;
    border: string;
    getStat: (s: GameState) => string;
  }
> = {
  scythe: {
    icon: Swords,
    accent: 'text-[#ffd466]',
    activeBg: 'from-[#d97b29] to-[#a65214]',
    border: 'border-[#542405]',
    getStat: (s) => `${getScytheDamage(s)} dmg`,
  },
  watering: {
    icon: Droplets,
    accent: 'text-[#7be6ff]',
    activeBg: 'from-[#348fb8] to-[#1e6385]',
    border: 'border-[#0e364a]',
    getStat: (s) => `×${getWetGrowthMultiplier(s).toFixed(1)} eau`,
  },
  soil: {
    icon: Sprout,
    accent: 'text-[#9cf578]',
    activeBg: 'from-[#5aa33c] to-[#3c7824]',
    border: 'border-[#1d3d10]',
    getStat: (s) => `${getBaseHarvestYield(s).toFixed(1)}/épi`,
  },
  field: {
    icon: Grid3x3,
    accent: 'text-[#ffe082]',
    activeBg: 'from-[#b87b35] to-[#87521a]',
    border: 'border-[#422307]',
    getStat: (s) => {
      const n = s.upgrades.field;
      return n === 0 ? '3×3' : n === 1 ? '4×4' : '5×5';
    },
  },
};

export function App() {
  const stateRef = useRef<GameState>(loadFromLocalStorage() ?? createInitialState());
  const pendingEventsRef = useRef<FieldEvent[]>([]);
  const [, setTick] = useState(0);
  const [hudPulse, setHudPulse] = useState(false);
  const [poppedUpgrade, setPoppedUpgrade] = useState<UpgradeId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const pulseTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);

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

  // Periodic autosave + cleanup
  useEffect(() => {
    const id = window.setInterval(() => {
      saveToLocalStorage(stateRef.current);
    }, 3000);
    const onHide = () => saveToLocalStorage(stateRef.current);
    window.addEventListener('pagehide', onHide);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('pagehide', onHide);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleBuy = (id: UpgradeId) => {
    const state = stateRef.current;
    if (!buyUpgrade(state, id, pendingEventsRef.current)) return;
    saveToLocalStorage(state);
    haptics.special(!state.settings.reducedMotion);
    setPoppedUpgrade(id);
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => setPoppedUpgrade(null), 280);
    syncUi();
  };

  const handleToggleSound = () => {
    stateRef.current.settings.soundEnabled = !stateRef.current.settings.soundEnabled;
    saveToLocalStorage(stateRef.current);
    syncUi();
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    clearLocalStorageSave();
    stateRef.current = createInitialState();
    pendingEventsRef.current.length = 0;
    syncUi();
  };

  const state = stateRef.current;
  const comboMult = getComboYieldMultiplier(state.harvestCombo);

  return (
    <div className="h-dvh w-full flex items-center justify-center bg-[#17110e]">
      <div className="relative w-full sm:max-w-[430px] h-dvh flex flex-col bg-[#efe2c8] shadow-[0_0_48px_rgba(0,0,0,0.65)] sm:border-x-2 border-[#4a2d1b] overflow-hidden">
        {/* Ultra-clean 1-line Top HUD */}
        <header className="wood-bar-top text-[#fdf6e7] px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 border-b-2 border-[#26140a] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`flex items-center gap-1.5 bg-[#2e1c10] border-2 border-[#d99b38] rounded-xl px-2.5 py-1 shadow-sm ${
                hudPulse ? 'animate-hud-bump border-[#ffe575]' : ''
              }`}
            >
              <Wheat className="w-4 h-4 text-[#ffd24d] shrink-0" aria-hidden="true" />
              <span className="text-sm font-black tabular-nums text-[#fff6d6]">
                {formatNumber(state.wheat)}
              </span>
            </div>

            {state.harvestCombo >= 2 && (
              <div className="flex items-center gap-1 bg-[#662610] border border-[#ff9d47] rounded-xl px-2 py-1 text-[11px] font-black text-[#ffe4b5] tabular-nums shadow-sm">
                <Flame className="w-3.5 h-3.5 text-[#ffae42] shrink-0" aria-hidden="true" />
                <span>×{state.harvestCombo}</span>
                <span className="text-[10px] text-[#ffd466]">
                  +{Math.round((comboMult - 1) * 100)}%
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={state.settings.soundEnabled ? 'Couper le son' : 'Activer le son'}
              className="w-9 h-9 rounded-xl bg-[#432e1e] border border-[#7d5b3e] flex items-center justify-center text-[#f5e7cf] active:scale-95 transition"
            >
              {state.settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#ffd24d]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#b89f82]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Réinitialiser la partie"
              className={`h-9 px-2 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-black active:scale-95 transition ${
                confirmReset
                  ? 'bg-[#a62d24] border-[#ff998f] text-white'
                  : 'bg-[#432e1e] border-[#7d5b3e] text-[#d9c0a0]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {confirmReset && <span>Sûr ?</span>}
            </button>
          </div>
        </header>

        {/* Full-screen breathable Neo-Pixel Farm Field */}
        <FieldCanvas
          stateRef={stateRef}
          pendingEventsRef={pendingEventsRef}
          onHudPulse={triggerHudPulse}
          onSyncUi={syncUi}
        />

        {/* 1-Thumb Tactile Bottom Dock: 4 direct, zero-menu core upgrades */}
        <footer className="wood-bar-bottom border-t-2 border-[#26140a] px-2 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] shrink-0">
          <div className="grid grid-cols-4 gap-1.5">
            {UPGRADE_ORDER.map((id) => {
              const cfg = UPGRADES[id];
              const meta = UPGRADE_META[id];
              const Icon = meta.icon;
              const lvl = state.upgrades[id];
              const cost = getUpgradeCost(state, id);
              const affordable = canBuyUpgrade(state, id);
              const maxed = cost === null;

              return (
                <button
                  key={id}
                  type="button"
                  disabled={!affordable}
                  onClick={() => handleBuy(id)}
                  className={`relative rounded-xl border-2 border-b-4 px-1.5 py-1.5 flex flex-col items-center justify-between gap-0.5 transition active:translate-y-0.5 active:border-b-2 active:scale-[0.97] ${
                    poppedUpgrade === id ? 'animate-buy-pop' : ''
                  } ${
                    maxed
                      ? 'bg-[#2c3b22] border-[#1a2613] text-[#bfe8a2] cursor-default'
                      : affordable
                        ? `bg-gradient-to-b ${meta.activeBg} ${meta.border} text-white shadow-sm ${state.settings.reducedMotion ? '' : 'btn-shimmer'}`
                        : 'bg-[#362317] border-[#21130b] text-[#b3997d] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-1 leading-none">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${affordable ? 'text-white' : meta.accent}`} />
                    <span className="text-[10px] font-black truncate">{cfg.name}</span>
                  </div>
                  <div className="text-[9px] font-bold opacity-90 leading-none tabular-nums">
                    {meta.getStat(state)}
                  </div>
                  <div
                    className={`mt-0.5 w-full rounded-md py-0.5 text-[10px] font-black leading-none tabular-nums text-center ${
                      maxed
                        ? 'bg-black/25 text-[#9cf578]'
                        : affordable
                          ? 'bg-black/25 text-[#fff6cc]'
                          : 'bg-black/30 text-[#9c7e65]'
                    }`}
                  >
                    {maxed ? 'MAX' : `${formatNumber(cost)} 🌾`}
                  </div>
                  <span className="text-[8px] font-bold opacity-75 leading-none tabular-nums">
                    Niv.{lvl}/{cfg.maxLevel}
                  </span>
                </button>
              );
            })}
          </div>
        </footer>
      </div>
    </div>
  );
}
