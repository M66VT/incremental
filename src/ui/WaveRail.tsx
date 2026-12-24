import { AlertTriangle, ChevronDown, ChevronUp, FastForward, Gift } from 'lucide-react';
import { CROPS, FIELDS, MAX_WAVE, SEASONS, getWaveStats } from '../engine/config';
import { getCurrentSeason, isWaveWallForPlayer } from '../engine/simulation';
import type { GameState } from '../engine/types';

interface WaveRailProps {
  state: GameState;
  onGoToWave: (wave: number) => void;
  onToggleAutoAdvance: () => void;
  onClaimWindGift: () => void;
}

export function WaveRail({
  state,
  onGoToWave,
  onToggleAutoAdvance,
  onClaimWindGift,
}: WaveRailProps) {
  const { currentRun, allRun } = state;
  const stats = getWaveStats(currentRun.currentWave);
  const field = FIELDS[stats.fieldId];
  const crop = CROPS[stats.cropId];
  const season = SEASONS[getCurrentSeason(currentRun)];
  const isWallHard = isWaveWallForPlayer(state);

  const canUp = currentRun.currentWave < currentRun.maxWaveUnlocked;
  const canDown = currentRun.currentWave > 1;
  const atFrontier =
    currentRun.currentWave === currentRun.maxWaveUnlocked &&
    currentRun.maxWaveUnlocked < MAX_WAVE;
  const unlockPct = atFrontier
    ? Math.min(1, currentRun.waveUnlockProgress / stats.harvestsToUnlockNext)
    : 1;

  const giftCharges = allRun.windGift.charges;

  return (
    <>
      {/* Wind Gift (Obelisk Freebie equivalent) floating top-left when ready */}
      {giftCharges > 0 && (
        <button
          type="button"
          onClick={onClaimWindGift}
          aria-label={`Ouvrir Don du Vent (${giftCharges} prêt)`}
          className="absolute left-2.5 top-2.5 z-20 min-h-[42px] px-2.5 rounded-2xl border-2 border-b-4 border-[#6e3f0e] bg-gradient-to-b from-[#ffdf75] to-[#e09f3e] text-[#2b1a0c] shadow-lg flex items-center gap-1.5 active:translate-y-0.5 active:border-b-2 transition"
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span className="text-xs font-black tabular-nums">×{giftCharges}</span>
        </button>
      )}

      {/* Vertical right-edge Wave controls (Obelisk Miner floor selector style) */}
      <aside
        aria-label="Contrôle des vagues"
        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5"
      >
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

        <div
          className={`w-11 rounded-xl border-2 px-1 py-1.5 text-center shadow-md tabular-nums ${
            stats.isAbundant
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
          {stats.isAbundant && (
            <div className="text-[9px] font-black leading-none mt-0.5">★×2</div>
          )}
          {atFrontier && (
            <div
              className="mt-1 h-1.5 w-full bg-black/25 rounded-full overflow-hidden"
              title={`${currentRun.waveUnlockProgress}/${stats.harvestsToUnlockNext} récoltes pour Vague ${currentRun.maxWaveUnlocked + 1}`}
            >
              <div
                className="h-full bg-[#7be362] transition-all"
                style={{ width: `${Math.round(unlockPct * 100)}%` }}
              />
            </div>
          )}
        </div>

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

      {/* Compact floating terrain / Wall pill at bottom-left of the farm */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-16 z-10 flex items-center gap-1.5 flex-wrap">
        <span className="bg-[#3a2618]/80 text-[#fdf6e7] text-[11px] font-extrabold px-2.5 py-1 rounded-full backdrop-blur-[1px]">
          {field.name} • {crop.name} ({season.name})
        </span>
        {atFrontier && (
          <span className="bg-[#3a2618]/75 text-[#c8f5b8] text-[10px] font-extrabold px-2 py-1 rounded-full tabular-nums">
            Palier +{currentRun.waveUnlockProgress}/{stats.harvestsToUnlockNext}
          </span>
        )}
        {isWallHard && (
          <span className="inline-flex items-center gap-1 bg-[#9e2b25]/90 text-white text-[10px] font-black px-2 py-1 rounded-full">
            <AlertTriangle className="w-3 h-3" />
            Palier dur ({stats.hp} PV)
          </span>
        )}
      </div>
    </>
  );
}
