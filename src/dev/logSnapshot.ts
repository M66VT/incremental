/** The part of the game state that each entry of the run log carries. */
import { ACTIVE_ITEM_ORDER, BEE_ORDER, CROP_ORDER, MILL_GOOD_ORDER, VILLAGE_BUILDING_ORDER } from '../engine/config';
import { getScytheDamage, getUnlockedPlotCount, getVillageLevel, getWaterSurge } from '../engine/simulation';
import type { BeeId, BossId, CropId, GameState, LifetimeCounters, MillGoodId } from '../engine/types';
import { getBossReadinessPct } from './balance/bossReadiness';

/** Everything needed to tell what the player owns, earned and can still buy. */
export interface RunLogProgress {
  /** Every upgrade above zero, by id. */
  levels: Record<string, number>;
  bosses: BossId[];
  bees: BeeId[];
  mill: MillGoodId[]; // Stations running
  goods: Partial<Record<MillGoodId, number>>;
  // Missing from logs older than the hundred waves
  crops?: Record<CropId, number>;
  stars?: Partial<Record<BossId, number>>;
  bestWave?: number;
  // Missing from logs older than the full telemetry
  lifetime?: LifetimeCounters;
  bestCombo?: number;
  goldenPlots?: number[];
  totals: {
    // Older logs know fewer crops and goods
    crops: Partial<Record<CropId, number>>;
    goods: Partial<Record<MillGoodId, number>>;
    gold: number;
    amber: number;
    pearls: number;
    talentPoints?: number; // Missing from logs older than the Talents
  };
}

export interface RunLogSnapshot {
  w: number;
  maxW: number;
  lvl: number;
  p: number;
  plots: number;
  dmg: number;
  water: number;
  wheat: number;
  apple?: number; // Only in logs older than the hundred waves
  berry?: number;
  gold: number;
  amber: number;
  pearls: number;
  stock: Record<string, number>;
  activeItems: string[];
  scale: number;
  // Missing from logs older than the balance page
  totalWheat?: number;
  bossPct?: number | null;
  /** Crops in stock above zero, on every entry: shows what a purchase left. */
  crops?: Partial<Record<CropId, number>>;
  full?: RunLogProgress;
}

export function buildProgress(state: GameState): RunLogProgress {
  const levels: Record<string, number> = {};
  const { upgrades, prestigeUpgrades, shopUpgrades, beeUpgrades, millUpgrades, barnUpgrades, marketUpgrades, talents } = state;
  for (const table of [upgrades, prestigeUpgrades, shopUpgrades, beeUpgrades, millUpgrades, barnUpgrades, marketUpgrades, talents]) {
    for (const [id, level] of Object.entries(table)) if (level > 0) levels[id] = level;
  }
  for (const id of VILLAGE_BUILDING_ORDER) {
    const level = getVillageLevel(state, id);
    if (level > 0) levels[id] = level;
  }
  return {
    levels,
    bosses: [...state.defeatedBosses],
    bees: BEE_ORDER.filter((id) => state.bees[id].unlocked),
    mill: MILL_GOOD_ORDER.filter((id) => state.millActive[id]),
    goods: { ...state.millGoods },
    crops: { ...state.crops },
    stars: { ...state.bossStars },
    bestWave: state.bestWave,
    lifetime: { ...state.lifetime },
    bestCombo: state.bestCombo,
    goldenPlots: [...state.goldenPlots],
    totals: {
      crops: { ...state.totalCrops },
      goods: { ...state.totalMillGoods },
      gold: state.totalGold,
      amber: state.totalAmber,
      pearls: state.totalPearls,
      talentPoints: state.totalTalentPoints,
    },
  };
}

export function buildSnapshot(state: GameState, timeScale = 1): RunLogSnapshot {
  const stock: Record<string, number> = {};
  const activeItems: string[] = [];
  for (const id of ACTIVE_ITEM_ORDER) {
    if (state.itemStock[id] > 0) stock[id] = state.itemStock[id];
    if (state.itemActiveTimers[id] > 0) activeItems.push(`${id}:${Math.ceil(state.itemActiveTimers[id])}s`);
  }
  return {
    w: state.currentWave,
    maxW: state.maxWaveUnlocked,
    lvl: state.runLevel,
    p: state.prestigeCount,
    plots: getUnlockedPlotCount(state),
    dmg: getScytheDamage(state),
    water: Number(getWaterSurge(state).toFixed(2)),
    wheat: Math.floor(state.crops.wheat),
    gold: Math.floor(state.gold),
    amber: Math.floor(state.amber),
    pearls: Math.floor(state.pearls),
    stock,
    activeItems,
    scale: timeScale,
    totalWheat: Math.floor(state.totalCrops.wheat),
    bossPct: getBossReadinessPct(state),
    crops: Object.fromEntries(
      CROP_ORDER.filter((id) => state.crops[id] >= 1).map((id) => [id, Math.floor(state.crops[id])]),
    ),
  };
}
