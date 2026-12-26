import {
  ALMANAC_UPGRADES,
  AMBER_UPGRADES,
  BENCH_ORDER,
  BENCH_UPGRADES,
  TOOL_ORDER,
  WORKSHOP_UPGRADES,
  YEAR_UPGRADES,
  getWaveStats,
} from '../config';
import type {
  AlmanacUpgradeId,
  AmberUpgradeId,
  BenchUpgradeId,
  CalendarSeasonId,
  CostItem,
  CurrentRunState,
  GameState,
  VisualEvent,
  WorkshopUpgradeId,
  YearUpgradeId,
} from '../types';
import {
  getInitialGrowthBonus,
  getSeasonModifiers,
  getUnlockedTileCount,
  getUnlockedTileSet,
  getWindGiftMaxCharges,
  isAlmanacUpgradeVisible,
  isBenchUpgradeVisible,
  isWaveMechanicUnlocked,
  isWorkshopUpgradeVisible,
} from './modifiers';
import { canAffordCosts, getResourceAmount, spendCosts, sumCostItems } from './resources';
import { createInitialHelpers, createWaveTile } from './state';
import { getGiantChance, getGoldenChance, getToolMaxCharges } from './stats';

export type BenchBuyMode = 1 | 5 | 'max';

export function getBenchBulkPreview(
  state: GameState,
  id: BenchUpgradeId,
  mode: BenchBuyMode,
): {
  steps: number;
  targetLevel: number;
  totalCosts: CostItem[];
  affordable: boolean;
} {
  const cfg = BENCH_UPGRADES[id];
  const level = Math.max(0, Math.min(cfg.maxLevel, Math.floor(state.currentRun.benchLevels[id] ?? 0)));
  const remaining = cfg.maxLevel - level;
  if (remaining <= 0 || !isBenchUpgradeVisible(state, id)) {
    return { steps: 0, targetLevel: level, totalCosts: [], affordable: false };
  }

  if (mode === 'max') {
    const accumulated: CostItem[][] = [];
    let steps = 0;
    for (let i = 0; i < remaining; i++) {
      const nextCost = cfg.costs[level + i];
      if (!nextCost) break;
      const candidate = sumCostItems([...accumulated, nextCost]);
      if (!canAffordCosts(state.currentRun, candidate)) break;
      accumulated.push(nextCost);
      steps += 1;
    }
    if (steps === 0) {
      const single = cfg.costs[level] ?? [];
      return {
        steps: 1,
        targetLevel: level + 1,
        totalCosts: single,
        affordable: false,
      };
    }
    return {
      steps,
      targetLevel: level + steps,
      totalCosts: sumCostItems(accumulated),
      affordable: true,
    };
  }

  const desired = Math.min(mode, remaining);
  const slices: CostItem[][] = [];
  for (let i = 0; i < desired; i++) {
    const c = cfg.costs[level + i];
    if (!c) break;
    slices.push(c);
  }
  const totalCosts = sumCostItems(slices);
  const actualSteps = slices.length;
  return {
    steps: actualSteps,
    targetLevel: level + actualSteps,
    totalCosts,
    affordable: actualSteps > 0 && canAffordCosts(state.currentRun, totalCosts),
  };
}

export function buyBenchUpgrade(state: GameState, id: BenchUpgradeId): boolean {
  const cfg = BENCH_UPGRADES[id];
  if (!isBenchUpgradeVisible(state, id)) return false;
  const level = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
  if (level >= cfg.maxLevel) return false;
  const costs = cfg.costs[level];
  if (!canAffordCosts(state.currentRun, costs)) return false;

  spendCosts(state.currentRun, costs);
  state.currentRun.benchLevels[id] = level + 1;
  return true;
}

export function buyBenchUpgradeBulk(
  state: GameState,
  id: BenchUpgradeId,
  mode: BenchBuyMode,
): number {
  const preview = getBenchBulkPreview(state, id, mode);
  if (!preview.affordable || preview.steps <= 0) return 0;
  let bought = 0;
  for (let i = 0; i < preview.steps; i++) {
    if (!buyBenchUpgrade(state, id)) break;
    bought += 1;
  }
  return bought;
}

function getBenchUpgradeCostRatio(run: CurrentRunState, costs: CostItem[]): number {
  let worstRatio = 0;
  for (const c of costs) {
    const have = c.kind === 'coins' ? run.coins : getResourceAmount(run, c.id);
    const ratio = have > 0 ? c.amount / have : Infinity;
    if (ratio > worstRatio) worstRatio = ratio;
  }
  return worstRatio;
}

export function buyAllAffordableBenchUpgrades(state: GameState): BenchUpgradeId[] {
  const bought: BenchUpgradeId[] = [];
  // Iteratively buy the affordable upgrade consuming the smallest fraction of current stock
  let guard = 0;
  while (guard < 250) {
    guard += 1;
    let bestId: BenchUpgradeId | null = null;
    let bestRatio = Infinity;
    let bestAmount = Infinity;
    for (const id of BENCH_ORDER) {
      if (!isBenchUpgradeVisible(state, id)) continue;
      const cfg = BENCH_UPGRADES[id];
      const level = Math.max(0, Math.floor(state.currentRun.benchLevels[id] ?? 0));
      if (level >= cfg.maxLevel) continue;
      const costs = cfg.costs[level];
      if (!canAffordCosts(state.currentRun, costs)) continue;
      const ratio = getBenchUpgradeCostRatio(state.currentRun, costs);
      const primaryAmount = costs[0]?.amount ?? 0;
      if (ratio < bestRatio - 1e-9 || (Math.abs(ratio - bestRatio) <= 1e-9 && primaryAmount < bestAmount)) {
        bestRatio = ratio;
        bestAmount = primaryAmount;
        bestId = id;
      }
    }
    if (!bestId) break;
    if (!buyBenchUpgrade(state, bestId)) break;
    bought.push(bestId);
  }
  return bought;
}

export function buyWorkshopUpgrade(
  state: GameState,
  id: WorkshopUpgradeId,
  events: VisualEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  const cfg = WORKSHOP_UPGRADES[id];
  if (!isWorkshopUpgradeVisible(state, id)) return false;
  const level = state.allRun.workshopLevels[id];
  if (level >= cfg.maxLevel) return false;
  const costs = cfg.costs[level];
  if (!canAffordCosts(state.currentRun, costs)) return false;

  spendCosts(state.currentRun, costs);
  state.allRun.workshopLevels[id] = level + 1;

  if (id === 'plot_size') {
    const unlockedSet = getUnlockedTileSet(getUnlockedTileCount(state.allRun));
    const waveStats = getWaveStats(
      state.currentRun.currentWave,
      isWaveMechanicUnlocked(state, 'eternal_sap'),
    );
    const goldenChance = getGoldenChance(state);
    const giantChance = getGiantChance(state);
    const growthBonus = getInitialGrowthBonus(state);
    const hpMult = getSeasonModifiers(state.allRun).hpMult;
    for (const tile of state.currentRun.tiles) {
      if (tile.locked && unlockedSet.has(tile.index)) {
        const golden = goldenChance > 0 && rng() < goldenChance;
        const giant = giantChance > 0 && rng() < giantChance;
        Object.assign(
          tile,
          createWaveTile({
            index: tile.index,
            locked: false,
            stats: waveStats,
            golden,
            giant,
            initialGrowthFrac: growthBonus,
            hpMult,
          }),
        );
        events.push({ kind: 'unlock_tile', tileIndex: tile.index });
      }
    }
  } else if (id === 'apiary_hives') {
    state.currentRun.helpers = createInitialHelpers(state.allRun.workshopLevels.apiary_hives);
  } else if (id === 'cross_scythe' || id === 'area_watering') {
    // Automatically bump active click zone mode up to the newly unlocked radius!
    state.settings.clickZoneMode = 'all';
  } else if (id === 'auto_bench') {
    state.allRun.autoBenchEnabled = true;
  }
  return true;
}

export function toggleAutoBench(state: GameState): boolean {
  if (state.allRun.workshopLevels.auto_bench <= 0) return false;
  state.allRun.autoBenchEnabled = !state.allRun.autoBenchEnabled;
  return state.allRun.autoBenchEnabled;
}

export function buyYearUpgrade(state: GameState, id: YearUpgradeId): boolean {
  const cfg = YEAR_UPGRADES[id];
  const level = state.allRun.yearUpgradeLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.ringCosts[level];
  if (state.allRun.yearRings < cost) return false;

  state.allRun.yearRings -= cost;
  state.allRun.yearUpgradeLevels[id] = level + 1;
  return true;
}

export function setPreferredNextSeason(
  state: GameState,
  season: CalendarSeasonId | null,
): boolean {
  if (state.allRun.yearUpgradeLevels.calendar_mastery <= 0) return false;
  state.allRun.preferredNextSeason = season;
  return true;
}

export function buyAlmanacUpgrade(state: GameState, id: AlmanacUpgradeId): boolean {
  if (!isAlmanacUpgradeVisible(state, id)) return false;
  const cfg = ALMANAC_UPGRADES[id];
  const level = state.allRun.almanacLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.seedCosts[level];
  if (state.allRun.ancestralSeeds < cost) return false;

  state.allRun.ancestralSeeds -= cost;
  state.allRun.almanacLevels[id] = level + 1;

  if (id === 'extra_mill_slot') {
    const newId = state.currentRun.millSlots.length;
    state.currentRun.millSlots.push({
      id: newId,
      recipeId: null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  } else if (id === 'tool_reservoir') {
    for (const toolId of TOOL_ORDER) {
      state.allRun.tools[toolId].maxCharges = getToolMaxCharges(toolId, state.allRun);
    }
  }
  return true;
}

export function buyAmberUpgrade(state: GameState, id: AmberUpgradeId): boolean {
  const cfg = AMBER_UPGRADES[id];
  const level = state.allRun.amberShopLevels[id];
  if (level >= cfg.maxLevel) return false;
  const cost = cfg.amberCosts[level];
  if (state.allRun.solarAmber < cost) return false;

  state.allRun.solarAmber -= cost;
  state.allRun.amberShopLevels[id] = level + 1;

  if (id === 'sap_vessel') {
    state.allRun.windGift.maxCharges = getWindGiftMaxCharges(state.allRun);
  } else if (id === 'amber_shake_unlock') {
    const tool = state.allRun.tools.amber_shake;
    tool.maxCharges = getToolMaxCharges('amber_shake', state.allRun);
    if (level === 0) {
      tool.charges = Math.max(1, tool.charges);
    }
  }
  return true;
}
