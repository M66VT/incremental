/** Real-time simulation step. */
import { REPLANT_GROWTH_FRACTION, WETNESS_DECAY_PER_SECOND } from '../config';
import type { FieldEvent, GameState, PlotState } from '../types';
import { getBeeActionInterval, grantBeeXp } from './bees';
import { advanceGrowth, strikePlot } from './field';
import { advanceActiveItems, stepButterflies } from './items';
import { stepMillCrafting } from './mill';
import { advancePearlTimer } from './pearls';
import { rollWaveCrop, createPlotForWave } from './state';
import { getGrowthSpeedMultiplier, getWetGrowthMultiplier } from './stats';

/**
 * Picks the smartest unlocked mature plot for the Reaper Bee (scythe-only; never waters):
 * 1. Stick to the current target if it is still a mature crop (finishes reaping cleanly).
 * 2. Otherwise pick the mature crop with the lowest remaining HP.
 * 3. Returns null when no mature crops are ready (waits for natural growth or watering).
 */
export function pickBeeTarget(state: GameState): number | null {
  if (state.beeTargetTile !== null) {
    const cur = state.plots[state.beeTargetTile];
    if (cur && cur.unlocked && cur.stage === 'mature' && cur.hp > 0) {
      return cur.index;
    }
  }

  let bestMature: PlotState | null = null;

  for (const plot of state.plots) {
    if (!plot.unlocked || plot.stage !== 'mature') continue;
    if (
      !bestMature ||
      plot.hp < bestMature.hp ||
      (plot.hp === bestMature.hp && plot.index < bestMature.index)
    ) {
      bestMature = plot;
    }
  }

  return bestMature ? bestMature.index : null;
}

function stepBeeCompanion(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const interval = getBeeActionInterval(state);
  if (interval === null) {
    state.beeTargetTile = null;
    state.beeTimer = 0;
    return;
  }

  state.beeTargetTile = pickBeeTarget(state);
  state.beeTimer += dt;

  let guard = 0;
  while (state.beeTimer >= interval && guard < 8) {
    guard += 1;
    const target = pickBeeTarget(state);
    state.beeTargetTile = target;
    if (target === null) {
      state.beeTimer = interval * 0.85;
      break;
    }
    const plot = state.plots[target];
    if (!plot || plot.stage !== 'mature') {
      state.beeTimer = interval * 0.85;
      break;
    }
    state.beeTimer -= interval;
    events.push({ kind: 'bee_act', tileIndex: target, mode: 'scythe' });
    strikePlot(state, target, 1, -0.35, events, rng, 'bee');
    grantBeeXp(state, 'reaper', 1, events);
    state.beeTargetTile = pickBeeTarget(state);
  }
}

export function stepPlotsAndBee(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const wetMult = getWetGrowthMultiplier(state);
  const growthSpeed = getGrowthSpeedMultiplier(state);
  const allUnlockedCleared = state.plots.every((p) => !p.unlocked || p.stage === 'stubble');

  if (allUnlockedCleared) {
    let minTimer = Infinity;
    for (const plot of state.plots) {
      if (!plot.unlocked) continue;
      if (plot.wetness > 0) {
        plot.wetness = Math.max(0, plot.wetness - dt * WETNESS_DECAY_PER_SECOND);
      }
      plot.stubbleTimer = Math.max(0, plot.stubbleTimer - dt);
      if (plot.stubbleTimer < minTimer) minTimer = plot.stubbleTimer;
    }

    if (minTimer <= 0) {
      for (const plot of state.plots) {
        if (!plot.unlocked) continue;
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, REPLANT_GROWTH_FRACTION);
        fresh.wetness = plot.wetness * 0.6;
        Object.assign(plot, fresh);
        events.push({ kind: 'replant', tileIndex: plot.index });
      }
    }
  } else {
    for (const plot of state.plots) {
      if (!plot.unlocked) continue;

      if (plot.wetness > 0) {
        plot.wetness = Math.max(0, plot.wetness - dt * WETNESS_DECAY_PER_SECOND);
      }

      if (plot.stage === 'stubble') {
        // Stay cleared until every unlocked plot on the field has been harvested!
        continue;
      }

      if (plot.stage === 'growing') {
        const wetFactor = 1 + plot.wetness * (wetMult - 1);
        advanceGrowth(state, plot, dt * wetFactor * growthSpeed, false, events, rng, 0);
      }
    }
  }

  stepBeeCompanion(state, dt, events, rng);
  stepMillCrafting(state, dt, events, rng);
}

export function stepComboTimers(state: GameState, dt: number): void {
  if (state.harvestComboTimer > 0) {
    state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
    if (state.harvestComboTimer <= 0) {
      state.harvestCombo = 0;
      state.lastReapedTile = null;
    }
  }
  if (state.bloomComboTimer > 0) {
    state.bloomComboTimer = Math.max(0, state.bloomComboTimer - dt);
    if (state.bloomComboTimer <= 0) state.bloomCombo = 0;
  }
}

export function stepSimulation(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): FieldEvent[] {
  if (dt <= 0) return events;
  state.lifetime.activeSeconds += dt;

  advancePearlTimer(state, dt, events);
  advanceActiveItems(state, dt, events, true);

  stepComboTimers(state, dt);
  stepPlotsAndBee(state, dt, events, rng);
  stepButterflies(state, dt);

  return events;
}
