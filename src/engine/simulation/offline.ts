/** Offline progress, stepping the same functions as live play. */
import {
  GIANT_HP_MULTIPLIER,
  OFFLINE_MAX_SECONDS,
  OFFLINE_MIN_SECONDS,
  REPLANT_GROWTH_FRACTION,
  WETNESS_DECAY_PER_SECOND,
} from '../config';
import type { FieldEvent, GameState, OfflineSummary } from '../types';
import { isBeeActive } from './bees';
import {
  advanceActiveItems,
  getWaitingButterflyCount,
  keepPassingButterfly,
  spreadWaitingButterflies,
} from './items';
import { stepMillCrafting } from './mill';
import { getMaxPearlCharges, advancePearlTimer } from './pearls';
import { rollWaveCrop, createPlotForWave } from './state';
import { getGiantChance, getXpForNextLevel } from './stats';
import { stepPlotsAndBee } from './tick';
import { isOfflineModeUnlocked } from './unlocks';

function applyNaturalPlotGrowth(
  state: GameState,
  durationSeconds: number,
  rng: () => number,
): number {
  let newlyBloomed = 0;
  const allUnlockedCleared = state.plots.every((p) => !p.unlocked || p.stage === 'stubble');

  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    let remaining = durationSeconds;

    if (plot.stage === 'stubble') {
      if (!allUnlockedCleared) continue;
      if (remaining >= plot.stubbleTimer) {
        remaining -= plot.stubbleTimer;
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, REPLANT_GROWTH_FRACTION);
        Object.assign(plot, fresh);
      } else {
        plot.stubbleTimer -= remaining;
        remaining = 0;
      }
    }

    if (plot.wetness > 0) {
      plot.wetness = Math.max(0, plot.wetness - durationSeconds * WETNESS_DECAY_PER_SECOND);
    }

    if (plot.stage === 'growing' && remaining > 0) {
      plot.growth = Math.min(plot.maxGrowth, plot.growth + remaining);
      if (plot.growth >= plot.maxGrowth) {
        plot.stage = 'mature';
        plot.growth = plot.maxGrowth;
        const giantChance = getGiantChance(state);
        const isGiant = giantChance > 0 && rng() < giantChance;
        plot.giant = isGiant;
        if (isGiant) {
          plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
          plot.hp = plot.maxHp;
        }
        newlyBloomed += 1;
      }
    }
  }

  return newlyBloomed;
}

function computeXpDelta(
  startLevel: number,
  startXp: number,
  endLevel: number,
  endXp: number,
): number {
  let total = endXp - startXp;
  for (let lvl = startLevel; lvl < endLevel; lvl++) {
    total += getXpForNextLevel(lvl);
  }
  return Math.max(0, Math.round(total));
}

/**
 * Full Offline Mode simulation:
 * - Unlocks as soon as the player unlocks the Dew Vial / Shop (Boss #1).
 * - Triggers once disconnected for at least OFFLINE_MIN_SECONDS (60s), capped at OFFLINE_MAX_SECONDS (8h).
 * - Stacks Dew Pearls up to getMaxPearlCharges(state), decays Satchel active items,
 *   matures plots naturally, and runs the Bee companion (reaping, XP, waves) if unlocked.
 * - Steps every second exactly (8h stays well under a second): never extrapolate from a sample,
 *   since Mill consumption and Bee level-ups make sampled rates wrong.
 */
export function simulateOfflineProgress(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineSummary | null {
  if (!isOfflineModeUnlocked(state)) return null;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < OFFLINE_MIN_SECONDS) return null;

  const rawElapsed = Math.floor(elapsedSeconds);
  const simulatedSeconds = Math.min(OFFLINE_MAX_SECONDS, rawElapsed);
  const wasCapped = rawElapsed > OFFLINE_MAX_SECONDS;

  state.lifetime.offlineSeconds += simulatedSeconds;

  const startWheat = state.crops.wheat;
  const startHarvested = { ...state.totalCrops };
  const startFlour = state.millGoods.flour;
  const startBread = state.millGoods.bread;
  const startReaped = state.totalReaped;
  const startLevel = state.runLevel;
  const startXp = state.runXp;
  const startWave = state.maxWaveUnlocked;
  const maxPearlCharges = getMaxPearlCharges(state);

  // Active-only combos naturally expire after 1+ min away
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;

  // Stack Dew Pearls up to the Dew Vial capacity and decay active item timers
  const pearlsStacked = advancePearlTimer(state, simulatedSeconds);
  advanceActiveItems(state, simulatedSeconds, [], true);

  const beeActive = isBeeActive(state);
  // The one flying when the player left waits for them too
  keepPassingButterfly(state);
  const butterfliesSeen = state.lifetime.butterfliesSeen;
  const startButterflies = getWaitingButterflyCount(state);
  let plotsBloomed = 0;

  if (!beeActive) {
    plotsBloomed = applyNaturalPlotGrowth(state, simulatedSeconds, rng);
    stepMillCrafting(state, simulatedSeconds);
  } else {
    const scratch: FieldEvent[] = [];
    for (let t = 0; t < simulatedSeconds; t++) {
      scratch.length = 0;
      stepPlotsAndBee(state, 1, scratch, rng);
      keepPassingButterfly(state);
    }
  }

  spreadWaitingButterflies(state);
  const butterfliesWaiting = getWaitingButterflyCount(state);
  // Only the kept ones can be caught: the others must not lower the catch rate
  state.lifetime.butterfliesSeen = butterfliesSeen + butterfliesWaiting - startButterflies;

  const wheatHarvested = state.totalCrops.wheat - startHarvested.wheat;

  return {
    elapsedSeconds: rawElapsed,
    simulatedSeconds,
    wasCapped,
    cropsGained: {
      wheat: wheatHarvested,
      apple: state.totalCrops.apple - startHarvested.apple,
    },
    wheatMilled: Math.max(0, startWheat + wheatHarvested - state.crops.wheat),
    reapedCount: Math.max(0, state.totalReaped - startReaped),
    xpGained: computeXpDelta(startLevel, startXp, state.runLevel, state.runXp),
    levelsGained: Math.max(0, state.runLevel - startLevel),
    startLevel,
    endLevel: state.runLevel,
    startWave,
    endWave: state.maxWaveUnlocked,
    wavesUnlocked: Math.max(0, state.maxWaveUnlocked - startWave),
    pearlsStacked,
    pearlChargesAfter: state.pearlCharges,
    maxPearlCharges,
    millGoodsCrafted: {
      flour: Math.max(0, state.millGoods.flour - startFlour),
      bread: Math.max(0, state.millGoods.bread - startBread),
    },
    plotsBloomed,
    butterfliesWaiting,
    beeActive,
  };
}
