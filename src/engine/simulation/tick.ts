/** Real-time simulation step. */
import { REPLANT_GROWTH_FRACTION } from '../config';
import type { FieldEvent, GameState, PlotState } from '../types';
import { getBeeActionInterval, getBeeZealChance, getWatererDropChanceAtLevel } from './bees';
import { getComboAfterLoss, getComboWindowSeconds } from './combo';
import { advanceGrowth, strikePlot, waterPlot } from './field';
import { advanceActiveItems, stepButterflies } from './items';
import { stepMillCrafting } from './mill';
import { advancePearlTimer } from './pearls';
import { rollWaveCrop, createPlotForWave } from './state';
import { getGrowthSpeedMultiplier, getWetGrowthMultiplier, getWetnessDecayPerSecond } from './stats';
import { stepVillage } from './village';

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

/** Zeal of the bees: a second action at once, for free. */
function actsTwice(state: GameState, rng: () => number): boolean {
  const chance = getBeeZealChance(state);
  return chance > 0 && rng() < chance;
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
    if (actsTwice(state, rng)) {
      const again = pickBeeTarget(state);
      if (again !== null) strikePlot(state, again, 1, -0.35, events, rng, 'bee');
    }
    state.beeTargetTile = pickBeeTarget(state);
  }
}

/** Driest growing plot, then the one with the most growth left. Null when nothing is growing. */
export function pickWatererTarget(state: GameState): number | null {
  let best: PlotState | null = null;
  for (const plot of state.plots) {
    if (!plot.unlocked || plot.stage !== 'growing') continue;
    const missing = plot.maxGrowth - plot.growth;
    if (
      !best ||
      plot.wetness < best.wetness ||
      (plot.wetness === best.wetness && missing > best.maxGrowth - best.growth)
    ) {
      best = plot;
    }
  }
  return best ? best.index : null;
}

/** One gesture of the Waterer. A big drop also falls on the next plot in need. */
function waterAsBee(state: GameState, target: number, events: FieldEvent[], rng: () => number): void {
  waterPlot(state, target, events, rng, 'bee');
  const chance = getWatererDropChanceAtLevel(state.beeUpgrades.waterer_drop);
  if (chance <= 0 || rng() >= chance) return;
  const next = pickWatererTarget(state);
  if (next !== null) waterPlot(state, next, events, rng, 'bee');
}

function stepWatererBee(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const interval = getBeeActionInterval(state, 'waterer');
  if (interval === null) {
    state.watererTargetTile = null;
    state.watererTimer = 0;
    return;
  }

  state.watererTimer += dt;
  while (state.watererTimer >= interval) {
    const target = pickWatererTarget(state);
    if (target === null) {
      state.watererTimer = interval; // Ready for the next sprout
      break;
    }
    state.watererTimer -= interval;
    events.push({ kind: 'bee_act', tileIndex: target, mode: 'water' });
    waterAsBee(state, target, events, rng);
    if (actsTwice(state, rng)) {
      const again = pickWatererTarget(state);
      if (again !== null) waterAsBee(state, again, events, rng);
    }
  }
  state.watererTargetTile = pickWatererTarget(state);
}

export function stepPlotsAndBee(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const wetMult = getWetGrowthMultiplier(state);
  const growthSpeed = getGrowthSpeedMultiplier(state);
  const wetnessLost = dt * getWetnessDecayPerSecond(state);
  const allUnlockedCleared = state.plots.every((p) => !p.unlocked || p.stage === 'stubble');

  if (allUnlockedCleared) {
    let minTimer = Infinity;
    for (const plot of state.plots) {
      if (!plot.unlocked) continue;
      if (plot.wetness > 0) {
        plot.wetness = Math.max(0, plot.wetness - wetnessLost);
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
        plot.wetness = Math.max(0, plot.wetness - wetnessLost);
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

  stepWatererBee(state, dt, events, rng);
  stepBeeCompanion(state, dt, events, rng);
  stepMillCrafting(state, dt, events, rng);
}

export function stepComboTimers(state: GameState, dt: number): void {
  state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
  if (state.harvestComboTimer > 0) {
    state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
    if (state.harvestComboTimer <= 0) {
      // A part of the chain may hold on, for another while
      state.harvestCombo = getComboAfterLoss(state);
      if (state.harvestCombo > 0) state.harvestComboTimer = getComboWindowSeconds(state);
      else state.lastReapedTile = null;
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
  state.ripenSeconds += dt;

  advancePearlTimer(state, dt, events);
  advanceActiveItems(state, dt);

  stepComboTimers(state, dt);
  stepPlotsAndBee(state, dt, events, rng);
  stepButterflies(state, dt);
  stepVillage(state, dt, events);

  return events;
}
