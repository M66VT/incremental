/** Offline progress, stepping the same functions as live play. */
import { OFFLINE_MAX_SECONDS, OFFLINE_REPORT_MIN_SECONDS } from '../config';
import type { FieldEvent, GameState, OfflineSummary } from '../types';
import { isBeeActive } from './bees';
import {
  advanceActiveItems,
  getWaitingButterflyCount,
  keepPassingButterfly,
  spreadWaitingButterflies,
} from './items';
import { advancePearlTimer, getMaxPearlCharges } from './pearls';
import { getXpForNextLevel } from './stats';
import { stepComboTimers, stepPlotsAndBee } from './tick';
import { isOfflineModeUnlocked } from './unlocks';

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
 * Catches up on the time spent away, capped at OFFLINE_MAX_SECONDS (8h):
 * - Unlocked with the Dew Vial / Shop (Boss #1).
 * - Returns the recap to show, or `null` when there is none: mode locked, or absence shorter than
 *   OFFLINE_REPORT_MIN_SECONDS (which still counts).
 * - Steps every second exactly (8h stays well under a second): never extrapolate from a sample,
 *   since Mill consumption, Bee level-ups and expiring items make sampled rates wrong.
 */
export function simulateOfflineProgress(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineSummary | null {
  if (!isOfflineModeUnlocked(state)) return null;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 1) return null;

  const rawElapsed = Math.floor(elapsedSeconds);
  const simulatedSeconds = Math.min(OFFLINE_MAX_SECONDS, rawElapsed);
  const showsReport = rawElapsed >= OFFLINE_REPORT_MIN_SECONDS;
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

  stepComboTimers(state, simulatedSeconds);
  const pearlsStacked = advancePearlTimer(state, simulatedSeconds);

  const beeActive = isBeeActive(state);
  const butterfliesSeen = state.lifetime.butterfliesSeen;
  // The one flying when the player left waits for them too. After a short absence it just flies on.
  if (showsReport) keepPassingButterfly(state);
  const keptAtStart = getWaitingButterflyCount(state);
  let plotsBloomed = 0;

  const scratch: FieldEvent[] = [];
  for (let t = 0; t < simulatedSeconds; t++) {
    scratch.length = 0;
    stepPlotsAndBee(state, 1, scratch, rng);
    // Items run out second by second, so each one works until its end
    advanceActiveItems(state, 1);
    if (showsReport) keepPassingButterfly(state);
    for (const event of scratch) if (event.kind === 'bloom') plotsBloomed += 1;
  }

  if (!showsReport) return null;

  spreadWaitingButterflies(state);
  const butterfliesWaiting = getWaitingButterflyCount(state);
  // Only the kept ones can be caught: the others must not lower the catch rate
  state.lifetime.butterfliesSeen = butterfliesSeen + butterfliesWaiting - keptAtStart;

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
