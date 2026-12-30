import { useEffect, useRef, useState } from 'react';
import { getMenuIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  GOLDEN_PLOT_CHANCE_MULTIPLIER,
  GOLDEN_PLOT_YIELD_MULTIPLIER,
  GRID_SIZE,
  getWaveCrops,
} from '../engine/config';
import {
  SCREEN_UNLOCK_BOSS,
  areGoldenPlotsUnlocked,
  getGoldenPlotCapacity,
} from '../engine/simulation';
import type { BossId, GameState } from '../engine/types';
import { LockedScreen } from './shared/LockedScreen';
import { PlaceScene } from './shared/PlaceScene';
import { Sparkles, Sprout } from './shared/icons';

const REFUSAL_MS = 260;

interface PlanScreenProps {
  state: GameState;
  /** Returns false when no golden plot is left. */
  onTogglePlot: (tileIndex: number) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

/** The field seen from above: a tap gilds a plot, another one gives it back. */
export function PlanScreen({ state, onTogglePlot, onGoToBoss }: PlanScreenProps) {
  const [refused, setRefused] = useState(false);
  const timerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  if (!areGoldenPlotsUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Plan du champ"
        iconUrl={getMenuIconUrl('plan')}
        boss={SCREEN_UNLOCK_BOSS.plan}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const capacity = getGoldenPlotCapacity(state);
  const left = Math.max(0, capacity - state.goldenPlots.length);
  const crops = getWaveCrops(state.currentWave);
  const cropIcon = getSpriteDataUrl(crops[crops.length - 1]);

  const toggle = (index: number) => {
    if (onTogglePlot(index)) return;
    setRefused(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setRefused(false), REFUSAL_MS);
  };

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      <PlaceScene
        place="plan"
        activity={state.goldenPlots.length}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="ui-card p-3 flex items-center justify-between gap-3">
        <div
          role="status"
          aria-label={`${left} parcelles dorées à placer sur ${capacity}`}
          className={`flex flex-wrap gap-1 ${refused ? 'animate-refuse' : ''}`}
        >
          {Array.from({ length: capacity }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`ui-gold-token w-6 h-6 ${i < left ? '' : 'is-placed'}`}
            />
          ))}
        </div>
        <div className="shrink-0 flex items-center gap-2.5 text-xs font-black tabular-nums">
          <span title="Récolte d’une parcelle dorée" className="inline-flex items-center gap-1">
            <Sprout aria-label="Récolte" className="w-4 h-4 text-[#1f6118]" />×
            {GOLDEN_PLOT_YIELD_MULTIPLIER}
          </span>
          <span title="Chance de culture dorée" className="inline-flex items-center gap-1">
            <Sparkles aria-label="Chance de culture dorée" className="w-4 h-4 text-[#b06f12]" />×
            {GOLDEN_PLOT_CHANCE_MULTIPLIER}
          </span>
        </div>
      </div>

      <div
        className="ui-plan mx-auto max-w-[340px] p-2.5 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
      >
        {state.plots.map(({ index, unlocked }) => {
          if (!unlocked) {
            return <span key={index} aria-hidden="true" className="ui-plan-wild aspect-square" />;
          }
          const golden = state.goldenPlots.includes(index);
          return (
            <button
              key={index}
              type="button"
              aria-pressed={golden}
              aria-label={`Case ${index + 1}${golden ? ', dorée' : ''}`}
              onClick={() => toggle(index)}
              className={`ui-plan-plot aspect-square flex items-center justify-center ${
                golden ? 'is-golden' : ''
              }`}
            >
              <img
                src={cropIcon}
                alt=""
                aria-hidden="true"
                className={`w-3/5 h-3/5 pixelated ${golden ? '' : 'opacity-55'}`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
