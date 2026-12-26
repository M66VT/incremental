import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ChevronsUp,
  Crosshair,
  FastForward,
  Flame,
  Gift,
} from 'lucide-react';
import { CROPS, FIELDS, MAX_WAVE, SEASONS, getWaveStats } from '../engine/config';
import {
  getCurrentSeason,
  getEffectiveClickZoneLevel,
  getEffectiveWaveQuota,
  getMaxClickZoneLevel,
  getMomentumDamageMultiplier,
  isWaveMechanicUnlocked,
  isWaveWallForPlayer,
} from '../engine/simulation';
import type { GameState } from '../engine/types';

const ZONE_LABELS = ['1 case', 'Croix', '3×3', '4×4'] as const;

interface WaveRailProps {
  state: GameState;
  onGoToWave: (wave: number) => void;
  onToggleAutoAdvance: () => void;
  onClaimWindGift: () => void;
  onOpenMilestones: () => void;
  onCycleClickZone: () => void;
}

export function WaveRail({
  state,
  onGoToWave,
  onToggleAutoAdvance,
  onClaimWindGift,
  onOpenMilestones,
  onCycleClickZone,
}: WaveRailProps) {
  const { currentRun, allRun } = state;
  const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
  const stats = getWaveStats(currentRun.currentWave, eternalSap);
  const field = FIELDS[stats.fieldId];
  const crop = CROPS[stats.cropId];
  const season = SEASONS[getCurrentSeason(currentRun)];
  const isWallHard = isWaveWallForPlayer(state);

  const canUp = currentRun.currentWave < currentRun.maxWaveUnlocked;
  const canDown = currentRun.currentWave > 1;
  const showJumpMax = currentRun.maxWaveUnlocked - currentRun.currentWave >= 2;

  const atFrontier =
    currentRun.currentWave === currentRun.maxWaveUnlocked &&
    currentRun.maxWaveUnlocked < MAX_WAVE;
  const effectiveQuota = getEffectiveWaveQuota(state, currentRun.maxWaveUnlocked);
  const unlockPct = atFrontier
    ? Math.min(1, currentRun.waveUnlockProgress / effectiveQuota)
    : 1;

  const giftCharges = allRun.windGift.charges;
  const momentumUnlocked = isWaveMechanicUnlocked(state, 'harvest_momentum');
  const momentumPct = Math.round(currentRun.momentum);
  const momentumMult = getMomentumDamageMultiplier(state);
  const maxZoneLvl = getMaxClickZoneLevel(state);
  const activeZoneLvl = Math.max(
    getEffectiveClickZoneLevel(state, 'harvest'),
    getEffectiveClickZoneLevel(state, 'water'),
  );

  return (
    <>
      {/* Wind Gift floating top-left when Amber Tech Tier (Boss #3) is unlocked & ready */}
      {allRun.obeliskLevel >= 3 && giftCharges > 0 && (
        <button
          type="button"
          onClick={onClaimWindGift}
          aria-label={`Ouvrir Don du Vent (${giftCharges} prêt)`}
          className={`absolute left-2.5 top-2.5 z-20 min-h-[42px] px-2.5 rounded-2xl border-2 border-b-4 border-[#6e3f0e] bg-gradient-to-b from-[#ffdf75] to-[#e09f3e] text-[#2b1a0c] shadow-lg flex items-center gap-1.5 active:translate-y-0.5 active:border-b-2 transition ${
            state.settings.reducedMotion ? '' : 'animate-gentle-bob'
          }`}
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span className="text-xs font-black tabular-nums">×{giftCharges}</span>
        </button>
      )}

      {/* Vertical right-edge Wave controls positioned naturally in thumb zone */}
      <aside
        aria-label="Contrôle des vagues"
        className="absolute right-2 top-[55%] -translate-y-1/2 z-20 flex flex-col items-center gap-1.5"
      >
        {showJumpMax && (
          <button
            type="button"
            onClick={() => onGoToWave(currentRun.maxWaveUnlocked)}
            aria-label={`Aller directement à la vague ${currentRun.maxWaveUnlocked}`}
            title={`Sauter à V.${currentRun.maxWaveUnlocked}`}
            className="w-11 h-8 rounded-xl border-2 border-[#7a4b12] bg-[#ffe066] text-[#2b1a0c] shadow-md flex items-center justify-center gap-0.5 text-[10px] font-black active:scale-95 transition"
          >
            <ChevronsUp className="w-3.5 h-3.5" />
            <span>Max</span>
          </button>
        )}

        <button
          type="button"
          disabled={!canUp}
          onClick={() => onGoToWave(currentRun.currentWave + 1)}
          aria-label="Vague supérieure"
          className="relative w-11 h-11 rounded-xl border-2 border-[#3a2618] bg-[#fcf5e6]/95 text-[#3a2618] shadow-md flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
        >
          <ChevronUp className="w-6 h-6" />
          {canUp && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#f4c84b] border border-[#3a2618]" />
          )}
        </button>

        {/* Tappable wave counter opens the 1-100 Roadmap & Terroir quick-jump */}
        <button
          type="button"
          onClick={onOpenMilestones}
          title="Ouvrir la frise des Paliers (1–100) et les Terroirs"
          className={`w-11 rounded-xl border-2 px-1 py-1.5 text-center shadow-md tabular-nums active:scale-95 transition ${
            stats.isSanctuary
              ? 'bg-[#2a4a6e] border-[#7ef0ff] text-[#e6fbff]'
              : stats.isAbundant
                ? 'bg-[#ffe066] border-[#7a4b12] text-[#3a2618]'
                : isWallHard
                  ? 'bg-[#fae0dc] border-[#9e2b25] text-[#8a211b]'
                  : 'bg-[#5c422c]/95 border-[#3a2618] text-[#fdf6e7]'
          }`}
        >
          <div className="text-[9px] font-extrabold uppercase leading-none opacity-80">Vague</div>
          <div className="text-sm font-black leading-tight">{currentRun.currentWave}</div>
          <div className="text-[9px] font-bold leading-none opacity-80">
            /{currentRun.maxWaveUnlocked}
          </div>
          {stats.isSanctuary ? (
            <div className="text-[9px] font-black leading-none mt-0.5 text-[#9cf5ff]">★×5</div>
          ) : (
            stats.isAbundant && (
              <div className="text-[9px] font-black leading-none mt-0.5">★×2</div>
            )
          )}
          {atFrontier && (
            <div
              className="mt-1 h-1.5 w-full bg-black/25 rounded-full overflow-hidden"
              title={`${currentRun.waveUnlockProgress}/${effectiveQuota} récoltes pour Vague ${currentRun.maxWaveUnlocked + 1}`}
            >
              <div
                className="h-full bg-[#7be362] transition-all"
                style={{ width: `${Math.round(unlockPct * 100)}%` }}
              />
            </div>
          )}
        </button>

        <button
          type="button"
          disabled={!canDown}
          onClick={() => onGoToWave(currentRun.currentWave - 1)}
          aria-label="Vague inférieure"
          className="w-11 h-11 rounded-xl border-2 border-[#3a2618] bg-[#fcf5e6]/95 text-[#3a2618] shadow-md flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={onToggleAutoAdvance}
          aria-label={
            currentRun.autoAdvanceWave
              ? 'Avance automatique activée'
              : 'Mode farm sur place activé'
          }
          title={currentRun.autoAdvanceWave ? 'Avance auto : ON' : 'Farm sur place'}
          className={`w-11 h-9 rounded-xl border-2 shadow-md flex flex-col items-center justify-center text-[9px] font-black transition active:scale-95 ${
            currentRun.autoAdvanceWave
              ? 'bg-[#5c9442] border-[#2f541d] text-white'
              : 'bg-[#e6d5b5]/95 border-[#7d5b3e] text-[#5c422c]'
          }`}
        >
          <FastForward className="w-3.5 h-3.5" />
          <span className="leading-none">{currentRun.autoAdvanceWave ? 'Auto' : 'Fixe'}</span>
        </button>
      </aside>

      {/* Compact floating Click Zone / Momentum / Terrain pills at bottom-left (zero overlap!) */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-16 z-10 flex flex-col items-start gap-1">
        {maxZoneLvl > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCycleClickZone();
            }}
            title="Changer la zone de clic (touche Z)"
            className="pointer-events-auto h-7 px-2.5 rounded-xl bg-[#3a2618]/92 hover:bg-[#4d3320] border border-[#d9a441] text-[#fff4d6] text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md active:scale-95 transition"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#ffd24d]" />
            <span>Zone : {ZONE_LABELS[activeZoneLvl]}</span>
          </button>
        )}

        {momentumUnlocked && momentumPct > 0 && (
          <div className="flex items-center gap-1.5 bg-[#4a210f]/90 border border-[#f59c42] rounded-full px-2.5 py-0.5 text-[10px] font-black text-[#ffe4b8] shadow-sm">
            <Flame className="w-3 h-3 text-[#ff9f38] shrink-0" />
            <span>Élan ×{momentumMult.toFixed(2)}</span>
            <div className="w-14 h-1.5 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f59c42] to-[#ffe066]"
                style={{ width: `${momentumPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="bg-[#3a2618]/85 text-[#fdf6e7] text-[11px] font-extrabold px-2.5 py-1 rounded-full backdrop-blur-[1px]">
            {field.name} • {crop.name} ({season.name})
          </span>
          {atFrontier && (
            <span className="bg-[#3a2618]/80 text-[#c8f5b8] text-[10px] font-extrabold px-2 py-1 rounded-full tabular-nums">
              Palier +{currentRun.waveUnlockProgress}/{effectiveQuota}
            </span>
          )}
          {isWallHard && (
            <span className="inline-flex items-center gap-1 bg-[#9e2b25]/90 text-white text-[10px] font-black px-2 py-1 rounded-full">
              <AlertTriangle className="w-3 h-3" />
              Palier dur ({stats.hp.toLocaleString('fr-FR')} PV)
            </span>
          )}
        </div>
      </div>
    </>
  );
}
