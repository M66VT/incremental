/** Player and bee actions on plots: watering, blooming, striking and reaping. */
import {
  FRENZY_COMBO_CHARGE,
  BLOOM_COMBO_WINDOW_SECONDS,
  GIANT_HP_MULTIPLIER,
  GRID_SIZE,
  STUBBLE_DURATION_SECONDS,
  UPGRADE_ORDER,
  UPGRADES,
} from '../config';
import type { ActionSource, FieldEvent, GameState, PlotState } from '../types';
import { getGleanerDoubleChanceAtLevel, getGleanerLureChanceAtLevel, isBeeActive } from './bees';
import { isBenchUpgradeRevealed } from './bench';
import {
  getComboAfterLoss,
  getComboWindowSeconds,
  getFieldDamageMultiplier,
  getFrenzySeconds,
  getFrenzyTarget,
  getMaxCombo,
  isFrenzyActive,
} from './combo';
import { maybeSpawnButterfly } from './items';
import { populateWavePlots } from './state';
import {
  getWaterSurge,
  getWatererSurge,
  getWaterSplashRatio,
  getGiantChance,
  getBeeSweepChanceAtLevel,
  getBloomSplashFraction,
  getExpectedHarvestYield,
  getGleanedCrops,
  getGoldenChance,
  getXpForNextLevel,
  getHarvestXp,
  getWideCutChanceAtLevel,
  rollScytheStrike,
} from './stats';
import { getBlockingBoss, getWaveQuota, isHarvestComboUnlocked, isRushWave } from './unlocks';

export function getOrthogonalNeighbors(index: number): number[] {
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  const out: number[] = [];
  if (col > 0) out.push(index - 1);
  if (col < GRID_SIZE - 1) out.push(index + 1);
  if (row > 0) out.push(index - GRID_SIZE);
  if (row < GRID_SIZE - 1) out.push(index + GRID_SIZE);
  return out;
}

export function advanceGrowth(
  state: GameState,
  plot: PlotState,
  amount: number,
  fromPlayerWater: boolean,
  events: FieldEvent[],
  rng: () => number,
  splashDepth = 0,
): void {
  if (!plot.unlocked || plot.stage !== 'growing') return;
  plot.growth = Math.min(plot.maxGrowth, plot.growth + amount);

  if (plot.growth >= plot.maxGrowth) {
    plot.stage = 'mature';
    plot.growth = plot.maxGrowth;

    const giantChance = getGiantChance(state, plot.beeWatered);
    const isGiant = giantChance > 0 && rng() < giantChance;
    plot.giant = isGiant;
    if (isGiant) {
      plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
      plot.hp = plot.maxHp;
    }
    const goldenChance = getGoldenChance(state, plot.index);
    plot.golden = goldenChance > 0 && rng() < goldenChance;

    state.bloomCombo += 1;
    state.bloomComboTimer = BLOOM_COMBO_WINDOW_SECONDS;

    const splashedNeighbors: number[] = [];
    const splashFrac = getBloomSplashFraction(state);
    if (splashFrac > 0 && (fromPlayerWater || plot.wetness > 0.25) && splashDepth < 2) {
      for (const nIdx of getOrthogonalNeighbors(plot.index)) {
        const neighbor = state.plots[nIdx];
        if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
        neighbor.wetness = Math.min(1, neighbor.wetness + 0.65);
        splashedNeighbors.push(nIdx);
        advanceGrowth(
          state,
          neighbor,
          neighbor.maxGrowth * splashFrac,
          false,
          events,
          rng,
          splashDepth + 1,
        );
      }
    }

    events.push({
      kind: 'bloom',
      tileIndex: plot.index,
      crop: plot.crop,
      giant: isGiant,
      golden: plot.golden,
      combo: state.bloomCombo,
      splashedNeighbors,
    });
  }
}

export function waterPlot(
  state: GameState,
  tileIndex: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'growing') return false;

  plot.wetness = 1;
  if (source === 'bee') plot.beeWatered = true;
  events.push({
    kind: 'water',
    tileIndex,
    splash: false,
    combo: state.bloomCombo,
    source,
  });

  const surge = source === 'bee' ? getWatererSurge(state) : getWaterSurge(state);
  advanceGrowth(state, plot, surge, true, events, rng, 0);

  const splashRatio = getWaterSplashRatio(state);
  if (splashRatio > 0) {
    const splashPower = surge * splashRatio;
    for (const nIdx of getOrthogonalNeighbors(tileIndex)) {
      const neighbor = state.plots[nIdx];
      if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
      neighbor.wetness = Math.min(1, neighbor.wetness + 0.5);
      events.push({
        kind: 'water',
        tileIndex: nIdx,
        splash: true,
        combo: state.bloomCombo,
        source,
      });
      advanceGrowth(state, neighbor, splashPower, false, events, rng, 1);
    }
  }

  return true;
}

function grantRunXp(state: GameState, amount: number, events: FieldEvent[]): void {
  if (amount <= 0) return;
  state.runXp += amount;
  let need = getXpForNextLevel(state.runLevel);
  while (state.runXp >= need) {
    state.runXp -= need;
    state.runLevel += 1;
    const opensUpgrade = UPGRADE_ORDER.some(
      (id) => UPGRADES[id].minRunLevel === state.runLevel && isBenchUpgradeRevealed(state, id),
    );
    events.push({ kind: 'level_up', level: state.runLevel, opensUpgrade });
    need = getXpForNextLevel(state.runLevel);
  }
}

/**
 * Every reap by hand brings the Harvest Frenzy closer, twice as fast while a combo runs. It does not
 * charge while it lasts.
 */
function chargeFrenzy(state: GameState, events: FieldEvent[]): void {
  if (isFrenzyActive(state)) return;
  state.frenzyCharge += state.harvestCombo >= 2 ? FRENZY_COMBO_CHARGE : 1;
  if (state.frenzyCharge < getFrenzyTarget(state)) return;
  state.frenzyCharge = 0;
  state.frenzyTimer = getFrenzySeconds(state);
  state.lifetime.frenzies += 1;
  events.push({ kind: 'frenzy_start', seconds: state.frenzyTimer });
}

/** Counts one harvest toward the next wave, which opens unless a Boss holds the way. */
function advanceWave(state: GameState, events: FieldEvent[], rng: () => number): void {
  const quota = getWaveQuota(state, state.maxWaveUnlocked);
  if (quota <= 0) return;
  state.waveProgress = Math.min(quota, state.waveProgress + 1);
  openWaveIfReady(state, events, rng);
}

/** Opens the next wave once the quota is met and no Boss holds the way: after a harvest or a Boss victory. */
export function openWaveIfReady(state: GameState, events: FieldEvent[], rng: () => number): void {
  const quota = getWaveQuota(state, state.maxWaveUnlocked);
  if (quota <= 0 || state.waveProgress < quota || getBlockingBoss(state)) return;

  state.waveProgress = 0;
  state.maxWaveUnlocked += 1;
  state.bestWave = Math.max(state.bestWave, state.maxWaveUnlocked);
  events.push({ kind: 'wave_unlock', wave: state.maxWaveUnlocked });
  if (!state.autoAdvanceWave) return;
  state.currentWave = state.maxWaveUnlocked;
  // Waves crossed before come up ripe: after a Prestige, the player runs through them
  const rush = isRushWave(state, state.currentWave);
  state.plots = populateWavePlots(state, state.currentWave, rng, () => (rush ? 1 : 0.2 + rng() * 0.55));
}

/** Ripe neighbor closest to falling, or null. */
function pickRipeNeighbor(state: GameState, tileIndex: number): number | null {
  let best: PlotState | null = null;
  for (const index of getOrthogonalNeighbors(tileIndex)) {
    const plot = state.plots[index];
    if (!plot || !plot.unlocked || plot.stage !== 'mature') continue;
    if (!best || plot.hp < best.hp) best = plot;
  }
  return best ? best.index : null;
}

/** Scythe hit on a ripe plot, which may also reach one neighbor (Bench for the player, Mill for the Bee). */
export function strikePlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  if (!strikeOnePlot(state, tileIndex, dx, dy, events, rng, source)) return false;
  const sweepChance =
    source === 'bee'
      ? getBeeSweepChanceAtLevel(state.millUpgrades.mill_bee)
      : getWideCutChanceAtLevel(state.millUpgrades.mill_wide_cut);
  if (sweepChance > 0 && rng() < sweepChance) {
    const neighbor = pickRipeNeighbor(state, tileIndex);
    if (neighbor !== null) strikeOnePlot(state, neighbor, dx, dy, events, rng, source);
  }
  return true;
}

/** Butterflies with Pearls that the Gleaner draws to the harvests of the bees. */
function getGleanerLure(state: GameState): number {
  return isBeeActive(state, 'gleaner') ? getGleanerLureChanceAtLevel(state.beeUpgrades.gleaner_lure) : 0;
}

function strikeOnePlot(
  state: GameState,
  tileIndex: number,
  dx: number,
  dy: number,
  events: FieldEvent[],
  rng: () => number,
  source: ActionSource,
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'mature') return false;

  const mag = Math.hypot(dx, dy);
  const ndx = mag > 0.001 ? dx / mag : 1;
  const ndy = mag > 0.001 ? dy / mag : 0;

  const roll = rollScytheStrike(state, rng, source, plot.playerHits);
  const { crit } = roll;
  const damage = roll.damage * getFieldDamageMultiplier(state);
  if (source === 'player') plot.playerHits += 1;

  state.lifetime.strikes += 1;
  if (crit) state.lifetime.crits += 1;

  plot.hp = Math.max(0, Number((plot.hp - damage).toFixed(2)));
  const hpRatio = plot.maxHp > 0 ? plot.hp / plot.maxHp : 0;

  events.push({
    kind: 'hit',
    tileIndex,
    crop: plot.crop,
    giant: plot.giant,
    damage,
    crit,
    dx: ndx,
    dy: ndy,
    hpRatio,
    combo: Math.max(1, state.harvestCombo),
    source,
  });

  if (plot.hp <= 0) {
    let activeComboForYield = 1;
    if (source === 'player') {
      if (isHarvestComboUnlocked(state)) {
        if (
          state.lastReapedTile !== null &&
          state.lastReapedTile !== tileIndex &&
          state.harvestComboTimer > 0
        ) {
          state.harvestCombo = Math.min(getMaxCombo(state), state.harvestCombo + 1);
        } else {
          state.harvestCombo = Math.max(1, getComboAfterLoss(state));
        }
        state.lastReapedTile = tileIndex;
        state.harvestComboTimer = getComboWindowSeconds(state);
        if (state.harvestCombo > state.bestCombo) {
          state.bestCombo = state.harvestCombo;
        }
        activeComboForYield = state.harvestCombo;
        chargeFrenzy(state, events);
      } else {
        state.harvestCombo = 0;
        state.harvestComboTimer = 0;
        state.lastReapedTile = null;
      }
    } else if (state.harvestComboTimer > 0) {
      // A bee never raises the Combo, but shares the one under way and its Frenzy: working beside the player costs nothing
      activeComboForYield = Math.max(1, state.harvestCombo);
      chargeFrenzy(state, events);
    }

    const wasGiant = plot.giant;
    const wasGolden = plot.golden;
    const rawAmount = getExpectedHarvestYield(state, plot.crop, activeComboForYield, {
      giant: wasGiant,
      golden: wasGolden,
      goldenPlot: state.goldenPlots.includes(tileIndex),
    });
    const whole = Math.floor(rawAmount);
    const frac = rawAmount - whole;
    const amount = Math.max(1, whole + (frac > 0 && rng() < frac ? 1 : 0));

    state.crops[plot.crop] += amount;
    state.totalCrops[plot.crop] += amount;
    state.totalReaped += 1;
    state.lifetime.harvests += 1;
    if (wasGiant) state.lifetime.giants += 1;
    if (wasGolden) state.lifetime.goldens += 1;
    const gleanedCrops = getGleanedCrops(state, plot.crop);
    const twice = gleanedCrops.length > 0 ? getGleanerDoubleChanceAtLevel(state.beeUpgrades.gleaner_double) : 0;
    const times = twice > 0 && rng() < twice ? 2 : 1;
    for (const gleaned of gleanedCrops) {
      state.crops[gleaned.crop] += gleaned.amount * times;
      state.totalCrops[gleaned.crop] += gleaned.amount * times;
    }

    const xpGained = getHarvestXp(state, plot.crop, wasGiant, wasGolden);
    grantRunXp(state, xpGained, events);

    plot.stage = 'stubble';
    plot.giant = false;
    plot.golden = false;
    plot.stubbleTimer = STUBBLE_DURATION_SECONDS;

    events.push({
      kind: 'reap',
      tileIndex,
      crop: plot.crop,
      giant: wasGiant,
      golden: wasGolden,
      amount,
      xpGained,
      crit,
      dx: ndx,
      dy: ndy,
      combo: source === 'player' ? state.harvestCombo : 1,
      source,
    });
    maybeSpawnButterfly(state, events, rng, source === 'bee' ? getGleanerLure(state) : 0);

    if (state.currentWave === state.maxWaveUnlocked) advanceWave(state, events, rng);
  }

  return true;
}

export function interactPlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked) return false;
  if (plot.stage === 'growing') {
    return waterPlot(state, tileIndex, events, rng, source);
  }
  if (plot.stage === 'mature') {
    return strikePlot(state, tileIndex, dx, dy, events, rng, source);
  }
  return false;
}
