import { Check, ChevronDown, ChevronUp, FastForward, Pause } from 'lucide-react';
import { getBossIconUrl } from '../canvas/menuIcons';
import { MAX_WAVE_ZONE_1, getWaveConfig } from '../engine/config';
import {
  isBossChallengeRecommended,
  isBossDefeated,
  isCurrentWaveTough,
} from '../engine/simulation';
import type { GameState } from '../engine/types';

interface WaveRailProps {
  state: GameState;
  bossActive: boolean;
  onOpenBoss: () => void;
  onStepWave: (delta: number) => void;
  onToggleAuto: () => void;
}

/**
 * Ultra-compact right-edge Neo-Pixel game totem:
 * - Top-right: Small carved Boss medallion (always available on the game screen)
 * - Right below: Sleek unified 26px vertical Wave totem whose center color naturally signals
 *   normal (walnut), tough/Coriace (ember-crimson), or Gate V.10 (amber-gold)
 */
export function WaveRail({
  state,
  bossActive,
  onOpenBoss,
  onStepWave,
  onToggleAuto,
}: WaveRailProps) {
  const waveCfg = getWaveConfig(state.currentWave);
  const canUp = state.currentWave < state.maxWaveUnlocked;
  const canDown = state.currentWave > 1;
  const tough = isCurrentWaveTough(state);
  const atFrontier =
    state.currentWave === state.maxWaveUnlocked && state.maxWaveUnlocked < MAX_WAVE_ZONE_1;
  const pct =
    atFrontier && waveCfg.quota > 0
      ? Math.min(100, Math.round((state.waveProgress / waveCfg.quota) * 100))
      : 100;

  const marmotDefeated = isBossDefeated(state, 'amber_marmot');
  const bossRecommended = isBossChallengeRecommended(state);

  return (
    <aside
      aria-label="Boss et vagues"
      className="absolute right-1.5 top-2 z-20 flex flex-col items-center gap-1.5"
    >
      {/* Small Top-Right Boss Medallion */}
      <button
        type="button"
        onClick={onOpenBoss}
        aria-label="Affronter le Boss : La Marmotte d’Ambre"
        title="Boss — La Marmotte d’Ambre"
        className={`relative w-[30px] h-[30px] rounded-md border-2 border-b-[3px] shadow-md flex items-center justify-center transition active:translate-y-0.5 active:border-b-2 ${
          bossActive
            ? 'bg-gradient-to-b from-[#ffe066] to-[#d97b16] border-[#421d04]'
            : marmotDefeated
              ? 'bg-gradient-to-b from-[#664930] to-[#422c1b] border-[#211108]'
              : 'bg-gradient-to-b from-[#d14736] to-[#8c1f14] border-[#360905]'
        }`}
      >
        <img
          src={getBossIconUrl()}
          alt=""
          aria-hidden="true"
          className="w-5 h-5 pixelated drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]"
        />

        {bossRecommended && !bossActive && (
          <span
            aria-label="Boss prêt"
            className={`absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#5bd446] border border-[#1a330c] ${
              state.settings.reducedMotion ? '' : 'animate-badge-ring'
            }`}
          />
        )}

        {marmotDefeated && !bossActive && (
          <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-[#2ea84f] border border-[#12381c] flex items-center justify-center text-white">
            <Check className="w-2 h-2 stroke-[3.2]" />
          </span>
        )}
      </button>

      {/* Unified Slim Carved-Wood Wave Totem (26px wide) */}
      <div className="w-[26px] rounded-md border-2 border-[#211108] bg-[#2e1a0e]/95 shadow-md overflow-hidden flex flex-col divide-y divide-[#1f1007]">
        {/* Up Wave */}
        <button
          type="button"
          disabled={!canUp}
          onClick={() => onStepWave(1)}
          aria-label="Vague supérieure"
          className={`relative h-[22px] w-full flex items-center justify-center transition disabled:opacity-30 active:brightness-90 ${
            canUp
              ? 'bg-gradient-to-b from-[#ffe073] to-[#d48b20] text-[#291304]'
              : 'bg-[#543722] text-[#e6d1b3]'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5 stroke-[3]" />
          {canUp && (
            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#5bd446]" />
          )}
        </button>

        {/* Center Wave Indicator — color encodes Normal / Coriace (crimson) / Porte V.10 (gold) */}
        <div
          title={
            tough
              ? `Vague ${state.currentWave}/${state.maxWaveUnlocked} — Coriace (${waveCfg.baseHp} PV)`
              : `Vague ${state.currentWave}/${state.maxWaveUnlocked} (${waveCfg.baseHp} PV)`
          }
          className={`w-full py-1 px-0.5 text-center tabular-nums transition-colors ${
            waveCfg.isGate
              ? 'bg-gradient-to-b from-[#9c6010] to-[#6e3e08] text-[#fff4bd]'
              : tough
                ? 'bg-gradient-to-b from-[#a8291e] to-[#731811] text-[#ffe5e0]'
                : 'bg-gradient-to-b from-[#3d2515] to-[#29170c] text-[#faf0dc]'
          }`}
        >
          <div className="text-[11px] font-black leading-none">{state.currentWave}</div>
          {atFrontier ? (
            <div className="mt-1 mx-0.5 h-[3px] bg-black/45 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#7be362] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          ) : (
            <div className="text-[7px] font-bold leading-none opacity-65 mt-0.5">
              /{state.maxWaveUnlocked}
            </div>
          )}
        </div>

        {/* Down Wave */}
        <button
          type="button"
          disabled={!canDown}
          onClick={() => onStepWave(-1)}
          aria-label="Vague inférieure"
          className="h-[22px] w-full bg-[#543722] text-[#e6d1b3] flex items-center justify-center transition disabled:opacity-30 active:brightness-90"
        >
          <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />
        </button>

        {/* Compact Auto/Fixe Toggle */}
        <button
          type="button"
          onClick={onToggleAuto}
          aria-label={state.autoAdvanceWave ? 'Avance auto activée' : 'Mode farm fixe'}
          title={state.autoAdvanceWave ? 'Avance auto : ON' : 'Vague fixe'}
          className={`h-[20px] w-full flex items-center justify-center transition active:brightness-90 ${
            state.autoAdvanceWave
              ? 'bg-[#46822d] text-[#ecffe3]'
              : 'bg-[#3d291a] text-[#bfa78a]'
          }`}
        >
          {state.autoAdvanceWave ? (
            <FastForward className="w-3 h-3 stroke-[2.6]" />
          ) : (
            <Pause className="w-2.5 h-2.5 stroke-[2.8]" />
          )}
        </button>
      </div>
    </aside>
  );
}
