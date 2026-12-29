/** Where the simulated player goes, and what the thumb does there. */
import { CROPS, getWaveConfig, getWaveCropShare, getWaveCrops } from '../../engine/config';
import {
  getBeeDps,
  getCropWaveBaseYield,
  getExpectedCritFactor,
  getScytheDamage,
  getScytheSweepRadiusPx,
  getUnlockedPlotCount,
  goToWave,
  simulateOfflineProgress,
  strikePlot,
  waterPlot,
} from '../../engine/simulation';
import type { CropId, FieldEvent, GameState, PlotState } from '../../engine/types';

type Rng = () => number;

const NIGHT_TRIAL_SECONDS = 900;
const WAVES_TRIED = 7;
const LAST_WHEAT_WAVE = 10;
const FIRST_APPLE_WAVE = 8;
const PUSH_MAX_SECONDS = 2700; // Longer than this for one wave: better farm a lower one first
const WATERED_GROWTH = 3; // Rough speed-up of the regrowth once watered

/** Plots under the thumb, on average. */
function getPlotsPerGesture(state: GameState): number {
  const reach = getScytheSweepRadiusPx(state, 1); // In tiles
  return Math.max(1, Math.min(getUnlockedPlotCount(state), Math.PI * reach * reach));
}

/** One gesture: works the plot closest to being done, and those the Scythe reaches around it. */
export function touchField(state: GameState, events: FieldEvent[], rng: Rng): void {
  const touched = getPlotsPerGesture(state);
  let count = Math.floor(touched);
  if (rng() < touched - count) count += 1;

  const ripe: PlotState[] = [];
  const sprouts: PlotState[] = [];
  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    if (plot.stage === 'mature') ripe.push(plot);
    else if (plot.stage === 'growing') sprouts.push(plot);
  }
  ripe.sort((a, b) => a.hp - b.hp);
  sprouts.sort((a, b) => a.growth - b.growth);
  for (const plot of [...ripe, ...sprouts].slice(0, count)) {
    if (plot.stage === 'mature') strikePlot(state, plot.index, 1, 0, events, rng);
    else waterPlot(state, plot.index, events, rng);
  }
}

/** Average HP of a crop on this wave. */
function getWaveHp(wave: number): number {
  return getWaveCrops(wave).reduce(
    (sum, crop) => sum + getWaveConfig(wave).baseHp * CROPS[crop].hpMultiplier * getWaveCropShare(wave, crop),
    0,
  );
}

function getSecondsToNextWave(state: GameState, dps: number): number {
  const { quota } = getWaveConfig(state.maxWaveUnlocked);
  if (quota <= 0 || dps <= 0) return Infinity;
  return ((quota - state.waveProgress) * getWaveHp(state.maxWaveUnlocked)) / dps;
}

/** Units of this crop per second, mowing time and regrowth included. */
function estimateIncome(state: GameState, wave: number, crop: CropId, dps: number): number {
  const regrowth = CROPS[crop].growthSeconds / WATERED_GROWTH / getUnlockedPlotCount(state);
  const yieldPerCrop = getWaveCropShare(wave, crop) * getCropWaveBaseYield(crop, wave);
  return yieldPerCrop / (getWaveHp(wave) / dps + regrowth);
}

/** Pushes the highest wave while it moves, otherwise farms Apples where they come the fastest. */
export function pickActiveWave(state: GameState, strikesPerSecond: number, wantsApples: boolean): number {
  const highest = state.maxWaveUnlocked;
  const damage = getScytheDamage(state) * getExpectedCritFactor(state);
  const dps = damage * strikesPerSecond * getPlotsPerGesture(state) + getBeeDps(state);
  if (highest <= FIRST_APPLE_WAVE || !wantsApples) return highest;
  if (getSecondsToNextWave(state, dps) <= PUSH_MAX_SECONDS) return highest;
  let best = highest;
  let bestIncome = 0;
  for (let wave = FIRST_APPLE_WAVE; wave <= highest; wave++) {
    const income = estimateIncome(state, wave, 'apple', dps);
    if (income > bestIncome) [best, bestIncome] = [wave, income];
  }
  return best;
}

/**
 * Leaves the Bee on the highest wave when it can finish it, otherwise on Wheat and on Apples in
 * turn, on the wave that pays the most.
 */
export function pickAwayWave(state: GameState, absence: number, seconds: number): number {
  const highest = state.maxWaveUnlocked;
  if (getSecondsToNextWave(state, getBeeDps(state)) <= seconds) return highest;
  const onWheat = absence % 2 === 0 || highest < FIRST_APPLE_WAVE;
  const crop = onWheat ? 'wheat' : 'apple';
  const last = onWheat ? Math.min(LAST_WHEAT_WAVE, highest) : highest;
  let best = highest;
  let bestGain = 0;
  for (let wave = Math.max(1, last - WAVES_TRIED + 1); wave <= last; wave++) {
    const trial = structuredClone(state);
    goToWave(trial, wave, () => 0.5);
    trial.autoAdvanceWave = false;
    const gain = simulateOfflineProgress(trial, NIGHT_TRIAL_SECONDS, () => 0.5)?.cropsGained[crop] ?? 0;
    if (gain > bestGain) [best, bestGain] = [wave, gain];
  }
  return best;
}
