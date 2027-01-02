/** Plot factories, initial state and wave navigation. */
import {
  ACTIVE_ITEM_ORDER,
  BARN_UPGRADE_ORDER,
  MARKET_UPGRADE_ORDER,
  BEE_UPGRADE_ORDER,
  CROP_ORDER,
  CROPS,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  PLOT_COUNT,
  PRESTIGE_UPGRADE_ORDER,
  REPLANT_GROWTH_FRACTION,
  SAVE_VERSION,
  SHOP_UPGRADE_ORDER,
  TALENT_ORDER,
  UPGRADE_ORDER,
  getWaveConfig,
  getWaveCrops,
  getWaveCropShare,
} from '../config';
import type { CropId, FieldEvent, GameState, MillGoodId, PlotState } from '../types';
import { getUnlockedSet, getUnlockedPlotCount } from './unlocks';
import { createVillage } from './village';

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
  const maxHp = Math.max(1, wCfg.baseHp);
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
    beeWatered: false,
    hp: maxHp,
    maxHp,
    giant: false,
    golden: false,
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

/** Every id at zero. */
export function emptyCounts<T extends string>(ids: readonly T[]): Record<T, number> {
  return Object.fromEntries(ids.map((id) => [id, 0])) as Record<T, number>;
}

export function createInitialState(rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    currentWave: 1,
    maxWaveUnlocked: 1,
    bestWave: 1,
    harvestedDepth: 0,
    ripenSeconds: 0,
    waveProgress: 0,
    autoAdvanceWave: true,
    crops: emptyCounts(CROP_ORDER),
    totalCrops: emptyCounts(CROP_ORDER),
    gold: 0,
    totalGold: 0,
    totalReaped: 0,
    bestCombo: 0,
    harvestCombo: 0,
    harvestComboTimer: 0,
    lastReapedTile: null,
    frenzyCharge: 0,
    frenzyTimer: 0,
    bloomCombo: 0,
    bloomComboTimer: 0,
    runLevel: 1,
    runXp: 0,
    amber: 0,
    totalAmber: 0,
    prestigeCount: 0,
    pearls: 0,
    totalPearls: 0,
    cloverPieces: 0,
    talentPoints: 0,
    totalTalentPoints: 0,
    talents: emptyCounts(TALENT_ORDER),
    pearlCharges: 0,
    pearlTimer: 0,
    beeTimer: 0,
    beeTargetTile: null,
    watererTimer: 0,
    watererTargetTile: null,
    bees: {
      reaper: { unlocked: false, deployed: false },
      waterer: { unlocked: false, deployed: false },
      gleaner: { unlocked: false, deployed: false },
      queen: { unlocked: false, deployed: false },
    },
    beeUpgrades: emptyCounts(BEE_UPGRADE_ORDER),
    butterflies: [],
    itemStock: emptyCounts(ACTIVE_ITEM_ORDER),
    itemActiveTimers: emptyCounts(ACTIVE_ITEM_ORDER),
    millGoods: emptyCounts(MILL_GOOD_ORDER),
    totalMillGoods: emptyCounts(MILL_GOOD_ORDER),
    millStations: Object.fromEntries(MILL_GOOD_ORDER.map((id) => [id, false])) as Record<MillGoodId, boolean>,
    pearlOpened: [],
    millActive: Object.fromEntries(MILL_GOOD_ORDER.map((id) => [id, false])) as Record<MillGoodId, boolean>,
    millProgress: emptyCounts(MILL_GOOD_ORDER),
    defeatedBosses: [],
    bossLessons: [],
    bossStars: {},
    goldenPlots: [],
    upgrades: emptyCounts(UPGRADE_ORDER),
    prestigeUpgrades: emptyCounts(PRESTIGE_UPGRADE_ORDER),
    shopUpgrades: emptyCounts(SHOP_UPGRADE_ORDER),
    millUpgrades: emptyCounts(MILL_UPGRADE_ORDER),
    barnUpgrades: emptyCounts(BARN_UPGRADE_ORDER),
    marketUpgrades: emptyCounts(MARKET_UPGRADE_ORDER),
    village: createVillage(),
    plots: [],
    lifetime: {
      harvests: 0,
      giants: 0,
      strikes: 0,
      crits: 0,
      butterfliesSeen: 0,
      butterfliesCaught: 0,
      goldens: 0,
      frenzies: 0,
      ruptures: 0,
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

/** Plants the plots that the Barn has just opened. */
export function openNewPlots(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): void {
  const open = getUnlockedSet(getUnlockedPlotCount(state) - 1);
  const indices: number[] = [];
  for (const plot of state.plots) {
    if (plot.unlocked || !open.has(plot.index)) continue;
    const crop = rollWaveCrop(state.currentWave, rng);
    Object.assign(plot, createPlotForWave(plot.index, true, state.currentWave, crop, 0.7));
    indices.push(plot.index);
  }
  if (indices.length > 0) events.push({ kind: 'unlock_plots', indices });
}
