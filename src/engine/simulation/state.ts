/** Plot factories, initial state and wave navigation. */
import { CROPS, PLOT_COUNT, REPLANT_GROWTH_FRACTION, SAVE_VERSION, getWaveConfig, getWaveCrops, getWaveCropShare } from '../config';
import type { CropId, GameState, PlotState } from '../types';
import { getUnlockedSet, getUnlockedPlotCount } from './unlocks';

export function rollWaveCrop(wave: number, rng: () => number): CropId {
  const crops = getWaveCrops(wave);
  if (crops.length === 1) return crops[0];
  let roll = rng();
  for (const crop of crops.slice(1).reverse()) {
    const share = getWaveCropShare(wave, crop);
    if (roll < share) return crop;
    roll -= share;
  }
  return crops[0];
}

export function createPlotForWave(
  index: number,
  unlocked: boolean,
  wave: number,
  crop: CropId,
  initialGrowthFrac: number,
): PlotState {
  const wCfg = getWaveConfig(wave);
  const cCfg = CROPS[crop];
  const maxHp = Math.max(1, Math.round(wCfg.baseHp * cCfg.hpMultiplier));
  const maxGrowth = cCfg.growthSeconds;
  const growth = unlocked ? Math.min(maxGrowth, maxGrowth * initialGrowthFrac) : 0;
  const isMature = unlocked && growth >= maxGrowth;

  return {
    index,
    unlocked,
    crop,
    stage: isMature ? 'mature' : 'growing',
    growth,
    maxGrowth,
    wetness: 0,
    hp: maxHp,
    maxHp,
    giant: false,
    playerHits: 0,
    stubbleTimer: 0,
  };
}

export function populateWavePlots(
  state: GameState,
  wave: number,
  rng: () => number,
  rollGrowthFraction: () => number,
): PlotState[] {
  const unlockedCount = getUnlockedPlotCount(state);
  const unlockedSet = getUnlockedSet(unlockedCount - 1);
  const crops = getWaveCrops(wave);
  const bestCrop = crops[crops.length - 1];

  // A mixed wave always starts with at least one of its most advanced crop
  const unlockedList = Array.from(unlockedSet);
  const guaranteedIdx =
    crops.length > 1 ? unlockedList[Math.floor(rng() * unlockedList.length)] : -1;

  const plots: PlotState[] = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    const unlocked = unlockedSet.has(i);
    const crop: CropId =
      !unlocked
        ? 'wheat'
        : i === guaranteedIdx
          ? bestCrop
          : rollWaveCrop(wave, rng);
    const frac = unlocked ? rollGrowthFraction() : 0;
    plots.push(createPlotForWave(i, unlocked, wave, crop, frac));
  }
  return plots;
}

export function createInitialState(rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    currentWave: 1,
    maxWaveUnlocked: 1,
    waveProgress: 0,
    autoAdvanceWave: true,
    crops: { wheat: 0, apple: 0, berry: 0 },
    runCropsHarvested: { wheat: 0, apple: 0, berry: 0 },
    totalCrops: { wheat: 0, apple: 0, berry: 0 },
    gold: 0,
    totalGold: 0,
    totalReaped: 0,
    bestCombo: 0,
    harvestCombo: 0,
    harvestComboTimer: 0,
    lastReapedTile: null,
    bloomCombo: 0,
    bloomComboTimer: 0,
    runLevel: 1,
    runXp: 0,
    amber: 0,
    totalAmber: 0,
    prestigeCount: 0,
    pearls: 0,
    totalPearls: 0,
    pearlCharges: 0,
    pearlTimer: 0,
    beeTimer: 0,
    beeTargetTile: null,
    watererTimer: 0,
    watererTargetTile: null,
    bees: {
      reaper: { unlocked: false, deployed: false },
      waterer: { unlocked: false, deployed: false },
    },
    beeUpgrades: { bee_damage: 0, bee_speed: 0, waterer_power: 0, waterer_speed: 0 },
    butterflies: [],
    itemStock: {
      wide_scythe: 0,
      sun_hourglass: 0,
      giant_dew: 0,
      royal_nectar: 0,
    },
    itemActiveTimers: {
      wide_scythe: 0,
      sun_hourglass: 0,
      giant_dew: 0,
      royal_nectar: 0,
    },
    marketContracts: [],
    contractsCompletedRun: 0,
    contractsCompletedTotal: 0,
    nextContractId: 1,
    millGoods: { flour: 0, bread: 0, compote: 0, tart: 0 },
    totalMillGoods: { flour: 0, bread: 0, compote: 0, tart: 0 },
    millActive: { flour: false, bread: false, compote: false, tart: false },
    millProgress: { flour: 0, bread: 0, compote: 0, tart: 0 },
    defeatedBosses: [],
    upgrades: {
      scythe_damage: 0,
      water_power: 0,
      harvest_yield: 0,
      giant_chance: 0,
      butterfly_chance: 0,
      water_splash: 0,
      blade_temper: 0,
      orchard_harvest: 0,
      apple_xp: 0,
      apple_butterfly: 0,
      apple_crit: 0,
      relentless: 0,
      wide_cut: 0,
      combo_window: 0,
      damp_soil: 0,
      sale_gold: 0,
    },
    prestigeUpgrades: {
      extra_plot: 0,
      prestige_combo: 0,
      prestige_damage: 0,
      prestige_water: 0,
      prestige_xp: 0,
      prestige_giant: 0,
      prestige_butterfly: 0,
      prestige_splash: 0,
      extra_plot_2: 0,
      prestige_sweep: 0,
    },
    shopUpgrades: {
      shop_damage: 0,
      shop_water: 0,
      shop_capacity: 0,
    },
    millUpgrades: {
      mill_crit: 0,
      mill_crit_dmg: 0,
      mill_speed: 0,
      mill_butterfly: 0,
      mill_saving: 0,
      mill_growth: 0,
      mill_bee: 0,
      mill_giant: 0,
      mill_offline: 0,
      mill_items: 0,
      mill_double: 0,
      mill_amber: 0,
    },
    plots: [],
    lifetime: {
      harvests: 0,
      giants: 0,
      strikes: 0,
      crits: 0,
      butterfliesSeen: 0,
      butterfliesCaught: 0,
      itemsUsed: 0,
      activeSeconds: 0,
      offlineSeconds: 0,
    },
    settings: {
      soundEnabled: true,
      reducedMotion: false,
      hapticsEnabled: true,
    },
    lastSavedAt: Date.now(),
  };

  state.plots = populateWavePlots(state, 1, rng, () => 1);
  return state;
}

export function goToWave(
  state: GameState,
  targetWave: number,
  rng: () => number = Math.random,
): boolean {
  const clamped = Math.max(1, Math.min(state.maxWaveUnlocked, Math.floor(targetWave)));
  if (clamped === state.currentWave) return false;

  if (clamped < state.currentWave) {
    state.autoAdvanceWave = false;
  } else if (clamped === state.maxWaveUnlocked) {
    state.autoAdvanceWave = true;
  }

  state.currentWave = clamped;
  // Replant from scratch: hopping between waves must not be faster than clearing the field
  state.plots = populateWavePlots(state, clamped, rng, () => REPLANT_GROWTH_FRACTION);
  return true;
}

export function toggleAutoAdvanceWave(state: GameState): void {
  state.autoAdvanceWave = !state.autoAdvanceWave;
}
