/** Offline progress, stepping the same functions as live play. */
import {
  CROP_ORDER,
  MILL_GOOD_ORDER,
  MILL_OFFLINE_STEP_SECONDS,
  OFFLINE_MAX_SECONDS,
  OFFLINE_REPORT_MIN_SECONDS,
  VILLAGE_MATERIAL_ORDER,
} from '../config';
import type { CropId, FieldEvent, GameState, MillGoodId, OfflineSummary } from '../types';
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
import { noMaterials, stepVillage } from './village';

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

export function getOfflineMaxSecondsAtLevel(level: number): number {
  return OFFLINE_MAX_SECONDS + Math.max(0, Math.floor(level)) * MILL_OFFLINE_STEP_SECONDS;
}

/** Longest absence that counts: 8h, up to 12h with the Mill. */
export function getOfflineMaxSeconds(state: GameState): number {
  return getOfflineMaxSecondsAtLevel(state.millUpgrades.mill_offline);
}

/**
 * Catches up on the time spent away, capped at `getOfflineMaxSeconds`:
 * - Unlocked with the Dew Vial / Shop (Boss #1).
 * - Returns the recap to show, or `null` when there is none: mode locked, or absence shorter than
 *   OFFLINE_REPORT_MIN_SECONDS (which still counts).
 * - Steps every second exactly (12h takes about a second with a full field): never extrapolate from a sample,
 *   since Mill consumption, Bee level-ups and expiring items make sampled rates wrong.
 */
export function simulateOfflineProgress(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineSummary | null {
  if (!isOfflineModeUnlocked(state)) return null;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 1) return null;

  const maxSeconds = getOfflineMaxSeconds(state);
  const rawElapsed = Math.floor(elapsedSeconds);
  const simulatedSeconds = Math.min(maxSeconds, rawElapsed);
  const showsReport = rawElapsed >= OFFLINE_REPORT_MIN_SECONDS;
  const wasCapped = rawElapsed > maxSeconds;

  state.lifetime.offlineSeconds += simulatedSeconds;
  state.ripenSeconds += rawElapsed; // Amber ripens through the whole absence

  const startCrops = { ...state.crops };
  const startHarvested = { ...state.totalCrops };
  const startGoods = { ...state.millGoods };
  const startDelivery = { ...state.village.delivery };
  const hadWorks = state.village.site !== null;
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
    stepVillage(state, 1, scratch);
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

  const cropsGained = {} as Record<CropId, number>;
  const cropsMilled = {} as Record<CropId, number>;
  for (const id of CROP_ORDER) {
    cropsGained[id] = state.totalCrops[id] - startHarvested[id];
    const had = startCrops[id] + cropsGained[id];
    const milled = had - state.crops[id];
    // Large fractional amounts leave rounding noise, which must not pass for milled crops
    cropsMilled[id] = milled > had * 1e-9 ? milled : 0;
  }
  const materialsGained = noMaterials();
  for (const id of VILLAGE_MATERIAL_ORDER) {
    materialsGained[id] = state.village.delivery[id] - startDelivery[id];
  }
  const millGoodsCrafted = {} as Record<MillGoodId, number>;
  for (const id of MILL_GOOD_ORDER) {
    millGoodsCrafted[id] = Math.max(0, state.millGoods[id] - startGoods[id]);
  }

  return {
    elapsedSeconds: rawElapsed,
    simulatedSeconds,
    wasCapped,
    cropsGained,
    cropsMilled,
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
    millGoodsCrafted,
    plotsBloomed,
    butterfliesWaiting,
    materialsGained,
    worksDone: hadWorks && !state.village.site,
    beeActive,
  };
}
