import { getBossIconUrl } from '../canvas/menuIcons';
import { BOSS_ORDER, BOSSES, CROPS, getWaveConfig, getWaveCrops } from '../engine/config';
import {
  getActiveBossId,
  getBlockingBoss,
  getBossOutlook,
  getCropWaveBaseYield,
  getWaveQuota,
  isBossDefeated,
  isCurrentWaveTough,
  isRushWave,
} from '../engine/simulation';
import { formatDecimal, formatNumber } from '../engine/format';
import type { GameState } from '../engine/types';
import { OUTLOOK_STYLES } from './boss/fight';
import { Check, ChevronDown, ChevronUp, ChevronsUp, Repeat, Swords } from './shared/icons';

interface WaveRailProps {
  state: GameState;
  bossActive: boolean;
  onOpenBoss: () => void;
  onStepWave: (delta: number) => void;
  onToggleAuto: () => void;
}

/**
 * Controls around the field:
 * - Top right: Boss medallion, always there
 * - Middle of the right edge: wave signpost, lit while the player rushes through known waves
 * - Bottom: the Boss gate, once the wave is done and only its Boss holds the way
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
  const quota = getWaveQuota(state, state.currentWave);
  const atFrontier = state.currentWave === state.maxWaveUnlocked && quota > 0;
  const pct = atFrontier ? Math.min(100, Math.round((state.waveProgress / quota) * 100)) : 100;
  const rushing = atFrontier && isRushWave(state, state.currentWave);
  // The Boss can be faced as soon as its wave is reached; the gate shows once nothing else is left
  const gateBossId = getBlockingBoss(state);
  const atGate = gateBossId !== null && state.waveProgress >= getWaveQuota(state, state.maxWaveUnlocked);

  const activeBossId = getActiveBossId(state);
  const activeBoss = BOSSES[activeBossId];
  const allBossesDefeated = BOSS_ORDER.every((id) => isBossDefeated(state, id));
  const outlook = getBossOutlook(state, activeBossId);
  const yieldSummary = getWaveCrops(state.currentWave)
    .map(
      (crop) =>
        `${CROPS[crop].shortName} ×${formatDecimal(getCropWaveBaseYield(crop, state.currentWave))}`,
    )
    .join(' · ');

  return (
    <>
      {/* Top-Right Compact Boss Medallion (tracks the next undefeated Boss) */}
      <button
        type="button"
        onClick={onOpenBoss}
        aria-label={`Affronter le Boss #${activeBoss.order} : ${activeBoss.name} (${OUTLOOK_STYLES[outlook].label})`}
        title={`Boss #${activeBoss.order} — ${activeBoss.name}`}
        className={`ui-btn absolute right-1.5 top-[58px] z-20 w-9 h-9 flex items-center justify-center ${
          bossActive || allBossesDefeated ? 'ui-btn-wood' : OUTLOOK_STYLES[outlook].button
        }`}
      >
        <img
          src={getBossIconUrl(activeBossId)}
          alt=""
          aria-hidden="true"
          className="w-5 h-5 pixelated drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]"
        />

        {outlook === 'ready' && !allBossesDefeated && !bossActive && (
          <span
            aria-label="Boss prêt"
            className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a330c] ${
              state.settings.reducedMotion ? '' : 'animate-badge-ring'
            }`}
          />
        )}

        {allBossesDefeated && !bossActive && (
          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#2ea84f] border border-[#12381c] flex items-center justify-center text-white">
            <Check className="w-2.5 h-2.5" />
          </span>
        )}
      </button>

      {/* Vertically Centered Carved Wooden Signpost Wave Totem */}
      <aside
        aria-label="Navigation des vagues"
        className={`absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-[40px] rounded-[5px] border-2 bg-[#362012]/96 shadow-lg overflow-hidden flex flex-col divide-y divide-[#1e0f07] ${
          rushing ? 'border-[#ffe066]' : 'border-[#211007]'
        }`}
      >
        <button
          type="button"
          disabled={!canUp}
          onClick={() => onStepWave(1)}
          aria-label="Vague supérieure"
          className={`relative h-[28px] w-full flex items-center justify-center disabled:opacity-30 active:brightness-90 transition ${
            canUp
              ? 'bg-gradient-to-b from-[#ffe073] to-[#d48b20] text-[#291304]'
              : 'bg-[#5c3c24] text-[#f2dec0]'
          }`}
        >
          <ChevronUp className="w-4 h-4" />
          {canUp && (
            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#5bd446]" />
          )}
        </button>

        <div
          title={
            tough
              ? `Vague ${state.currentWave}/${state.maxWaveUnlocked} — Coriace (${formatNumber(waveCfg.baseHp)} PV · ${yieldSummary})`
              : `Vague ${state.currentWave}/${state.maxWaveUnlocked} (${formatNumber(waveCfg.baseHp)} PV · ${yieldSummary})`
          }
          className={`w-full py-1.5 text-center tabular-nums ${
            rushing
              ? 'ui-rush text-[#fff9d9]'
              : tough
                ? 'bg-gradient-to-b from-[#b02b1f] to-[#781911] text-[#ffe5e0]'
                : 'bg-[#21120a] text-[#fff4d8]'
          }`}
        >
          <div className="text-[11px] font-black leading-none">V.{state.currentWave}</div>
          {atFrontier ? (
            <div className="mt-1 space-y-0.5 px-0.5">
              <div
                className={`font-black leading-none text-[#c6ffb2] tabular-nums ${
                  quota >= 100 ? 'text-[7px] tracking-tighter' : 'text-[8px]'
                }`}
              >
                {state.waveProgress}/{quota}
              </div>
              <div className="h-[3px] bg-black/45 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    gateBossId ? 'bg-[#f5b13a]' : 'bg-[#7be362]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-[7.5px] font-bold opacity-75 mt-0.5">
              /{state.maxWaveUnlocked}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!canDown}
          onClick={() => onStepWave(-1)}
          aria-label="Vague inférieure"
          className="h-[28px] w-full bg-[#5c3c24] text-[#f2dec0] flex items-center justify-center disabled:opacity-30 active:brightness-90 transition"
        >
          <ChevronDown className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleAuto}
          role="switch"
          aria-checked={state.autoAdvanceWave}
          aria-label="Passer automatiquement à la vague suivante"
          title={state.autoAdvanceWave ? 'Avance automatique' : 'Rester sur cette vague'}
          className="h-[24px] w-full grid grid-cols-2 bg-[#21120a] active:brightness-90 transition"
        >
          <span
            className={`flex items-center justify-center ${
              state.autoAdvanceWave ? 'text-[#8a7158]' : 'bg-[#d48b20] text-[#291304]'
            }`}
          >
            <Repeat className="w-3 h-3" />
          </span>
          <span
            className={`flex items-center justify-center ${
              state.autoAdvanceWave ? 'bg-[#46822d] text-[#ecffe3]' : 'text-[#8a7158]'
            }`}
          >
            <ChevronsUp className="w-3.5 h-3.5" />
          </span>
        </button>
      </aside>

      {atGate && !bossActive && (
        <button
          type="button"
          onClick={onOpenBoss}
          aria-label={`${BOSSES[gateBossId].name} barre la route (${OUTLOOK_STYLES[outlook].label}) : affronter`}
          className={`ui-btn ui-boss-gate absolute bottom-3 left-1/2 -translate-x-1/2 z-20 h-[52px] pl-2 pr-3.5 flex items-center gap-2.5 ${
            OUTLOOK_STYLES[outlook].button
          }`}
        >
          <img
            src={getBossIconUrl(gateBossId)}
            alt=""
            aria-hidden="true"
            className="w-9 h-9 pixelated"
          />
          <span className="font-title text-[22px] leading-none whitespace-nowrap">
            {BOSSES[gateBossId].shortName}
          </span>
          <Swords className="w-5 h-5" />
        </button>
      )}
    </>
  );
}
