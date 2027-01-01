/** Where the simulated player goes, and what the thumb does there. */
import {
  BENCH_FAMILIES,
  CROPS,
  CROP_ORDER,
  MILL_GOODS,
  MILL_GOOD_ORDER,
  getWaveConfig,
  getWaveCropShare,
  getWaveCrops,
} from '../../engine/config';
import {
  getBarnPrice,
  getBeeActionInterval,
  getBeeDps,
  getBlockingBoss,
  getCropWaveBaseYield,
  getExpectedCritFactor,
  getScytheDamage,
  getScytheSweepRadiusPx,
  getUnlockedPlotCount,
  getUpgradeCost,
  getWaveQuota,
  isBarnUnlocked,
  isBeeActive,
  isBenchUpgradeUnlocked,
  isMillUnlocked,
  strikePlot,
  waterPlot,
} from '../../engine/simulation';
import type { CropId, FieldEvent, GameState, PlotState } from '../../engine/types';

type Rng = () => number;

const PUSH_MAX_SECONDS = 600; // Longer than this for one wave: farms first, for as long as pushing would take
const WATERED_GROWTH = 3; // Rough speed-up of the regrowth once watered by hand
const WATERER_GROWTH = 1.5; // The same with the Waterer Bee alone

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

  const picked = new Set<PlotState>();
  for (; count > 0; count--) {
    let best: PlotState | null = null;
    for (const plot of state.plots) {
      if (!plot.unlocked || plot.stage === 'stubble' || picked.has(plot)) continue;
      if (!best || isMoreUrgent(plot, best)) best = plot;
    }
    if (!best) break;
    picked.add(best);
  }
  for (const plot of picked) {
    // An earlier hit may have opened the next wave, and replanted the field
    if (state.plots[plot.index] !== plot) break;
    if (plot.stage === 'mature') strikePlot(state, plot.index, 1, 0, events, rng);
    else if (plot.stage === 'growing') waterPlot(state, plot.index, events, rng);
  }
}

/** Ripe crops first, from the weakest, then the sprouts that are the furthest behind. */
function isMoreUrgent(a: PlotState, b: PlotState): boolean {
  if (a.stage !== b.stage) return a.stage === 'mature';
  return a.stage === 'mature' ? a.hp < b.hp : a.growth < b.growth;
}

/** How fast a field is worked, by the player with the bees or by the bees alone. */
interface Workforce {
  dps: number;
  hitsPerSecond: number;
  growthSpeed: number;
}

function getPlayerForce(state: GameState, strikesPerSecond: number): Workforce {
  const hitsPerSecond = strikesPerSecond * getPlotsPerGesture(state);
  const damage = getScytheDamage(state) * getExpectedCritFactor(state);
  return { dps: damage * hitsPerSecond + getBeeDps(state), hitsPerSecond, growthSpeed: WATERED_GROWTH };
}

function getBeeForce(state: GameState): Workforce {
  const interval = getBeeActionInterval(state);
  return {
    dps: getBeeDps(state),
    hitsPerSecond: interval === null ? 0 : 1 / interval,
    growthSpeed: isBeeActive(state, 'waterer') ? WATERER_GROWTH : 1,
  };
}

/** Mowing time and regrowth of one crop of this wave. */
function getSecondsPerHarvest(state: GameState, wave: number, force: Workforce): number {
  if (force.dps <= 0) return Infinity;
  const crops = getWaveCrops(wave);
  const growth = crops.reduce((sum, id) => sum + CROPS[id].growthSeconds * getWaveCropShare(wave, id), 0);
  const mowing = Math.max(getWaveConfig(wave).baseHp / force.dps, 1 / force.hitsPerSecond);
  return mowing + growth / force.growthSpeed / getUnlockedPlotCount(state);
}

function getSecondsToNextWave(state: GameState, force: Workforce): number {
  const wave = state.maxWaveUnlocked;
  const quota = getWaveQuota(state, wave);
  if (quota <= 0 || getBlockingBoss(state)) return Infinity;
  return (quota - state.waveProgress) * getSecondsPerHarvest(state, wave, force);
}

/** Wave open so far that brings this crop the fastest. The highest one when none grows it. */
function pickFarmWave(state: GameState, crop: CropId, force: Workforce): number {
  let best = state.maxWaveUnlocked;
  let bestIncome = 0;
  for (let wave = 1; wave <= state.maxWaveUnlocked; wave++) {
    const share = getWaveCropShare(wave, crop);
    if (share <= 0) continue;
    const income = (share * getCropWaveBaseYield(crop, wave)) / getSecondsPerHarvest(state, wave, force);
    if (income > bestIncome) [best, bestIncome] = [wave, income];
  }
  return best;
}

/** What the next Scythe level open asks for, or the most advanced crop when it cannot be grown yet. */
function getWantedCrop(state: GameState): CropId {
  const open = CROP_ORDER.filter((crop) => {
    for (let wave = 1; wave <= state.maxWaveUnlocked; wave++) if (getWaveCropShare(wave, crop) > 0) return true;
    return false;
  });
  // An older crop is all that the next plot still misses: a short trip back is worth it
  if (isBarnUnlocked(state)) {
    const missing = getBarnPrice(state, 'barn_plot').filter(({ amount, have }) => have < amount);
    const [only] = missing;
    if (missing.length === 1 && only.resource !== 'gold' && open.includes(only.resource)) return only.resource;
  }
  const rows = BENCH_FAMILIES.scythe_damage.filter((id) => isBenchUpgradeUnlocked(state, id));
  const next = rows.flatMap((id) => getUpgradeCost(state, id)?.crop ?? [])[0];
  return next && open.includes(next) ? next : open[open.length - 1];
}

/** Crop that keeps the fewest batches of the Mill going. */
function getScarcestMillCrop(state: GameState): CropId | null {
  let scarcest: CropId | null = null;
  let fewest = Infinity;
  for (const id of MILL_GOOD_ORDER) {
    for (const input of MILL_GOODS[id].inputs) {
      if (input.kind !== 'crop' || state.totalCrops[input.id] <= 0) continue;
      const batches = state.crops[input.id] / input.amount;
      if (batches < fewest) [scarcest, fewest] = [input.id, batches];
    }
  }
  return scarcest;
}

export interface WaveChoice {
  wave: number;
  advance: boolean; // Goes on by itself when a wave opens
}

/** Pushes the highest wave while it moves, otherwise farms what the Scythe needs. */
export function pickActiveWave(state: GameState, strikesPerSecond: number, stalledSeconds: number): WaveChoice {
  const force = getPlayerForce(state, strikesPerSecond);
  const highest = state.maxWaveUnlocked;
  const pushes = getSecondsToNextWave(state, force) <= Math.max(PUSH_MAX_SECONDS, stalledSeconds);
  const wave = pushes ? highest : pickFarmWave(state, getWantedCrop(state), force);
  return { wave, advance: wave === highest };
}

/**
 * Leaves the bees on the highest wave when they can finish it, otherwise farming: for the Scythe
 * and for the Mill in turn.
 */
export function pickAwayWave(state: GameState, absence: number, seconds: number): WaveChoice {
  const force = getBeeForce(state);
  const toNext = getSecondsToNextWave(state, force);
  // Bees that finish the wave with time to spare may go on to the next ones
  if (toNext <= seconds) return { wave: state.maxWaveUnlocked, advance: toNext <= seconds / 4 };
  const forMill = absence % 2 === 1 && isMillUnlocked(state) ? getScarcestMillCrop(state) : null;
  return { wave: pickFarmWave(state, forMill ?? getWantedCrop(state), force), advance: false };
}
