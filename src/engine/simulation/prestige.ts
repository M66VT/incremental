/** Pending Amber, Prestige upgrades and the Prestige reset. */
import {
  CROP_ORDER,
  CROPS,
  MAX_WAVE,
  MILL_GOOD_ORDER,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  UPGRADE_ORDER,
} from '../config';
import type { BuyMode, FieldEvent, GameState, PrestigeUpgradeId } from '../types';
import { ensureMarketContracts } from './market';
import { getMillAmberBonusPct, stopMillStations } from './mill';
import { rollWaveCrop, createPlotForWave, populateWavePlots } from './state';
import {
  getExtraPlotCount,
  getUnlockedSet,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  isMarketUnlocked,
} from './unlocks';

export interface PendingAmberBreakdown {
  total: number;
  wavePart: number;
  volumePart: number;
  banquetPct: number; // Mill bonus on the sum of both parts
  nextWaveGain: number | null;
}

/**
 * Detailed breakdown for the Prestige help tooltip (single source of truth!).
 */
export function getPendingAmberBreakdown(state: GameState): PendingAmberBreakdown {
  const runVolume = CROP_ORDER.reduce(
    (sum, crop) => sum + state.runCropsHarvested[crop] * CROPS[crop].amberWeight,
    0,
  );
  const volumePart = runVolume > 0 ? Math.pow(runVolume, 0.38) * 0.25 : 0;
  const wavePart =
    state.maxWaveUnlocked >= 2 ? Math.pow(state.maxWaveUnlocked - 1, 2.1) * 0.35 : 0;
  const banquetPct = getMillAmberBonusPct(state.millUpgrades.mill_amber);
  const toAmber = (raw: number) => Math.max(0, Math.floor(raw * (1 + banquetPct / 100)));
  const total = toAmber(wavePart + volumePart);

  let nextWaveGain: number | null = null;
  if (state.maxWaveUnlocked < MAX_WAVE) {
    const nextWavePart = Math.pow(state.maxWaveUnlocked, 2.1) * 0.35;
    nextWaveGain = Math.max(0, toAmber(nextWavePart + volumePart) - total);
  }

  return {
    total,
    wavePart: Number(wavePart.toFixed(1)),
    volumePart: Number(volumePart.toFixed(1)),
    banquetPct,
    nextWaveGain,
  };
}

/**
 * Pending Amber accumulates right from Wave 1 (combining highest wave pushed + run harvest volume),
 * and becomes claimable once Boss #2 (Le Sanglier-Braise) opens Prestige.
 */
export function getPendingAmber(state: GameState): number {
  return getPendingAmberBreakdown(state).total;
}

export function canPrestige(state: GameState): boolean {
  return isPrestigeUnlocked(state) && getPendingAmber(state) >= 1;
}

export function getPrestigeUpgradeCost(state: GameState, id: PrestigeUpgradeId): number | null {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyPrestigeUpgrade(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  return cost !== null && state.amber >= cost;
}

export function buyPrestigeUpgrade(
  state: GameState,
  id: PrestigeUpgradeId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  if (cost === null || state.amber < cost) return false;

  state.amber -= cost;
  state.prestigeUpgrades[id] += 1;
  events.push({ kind: 'prestige_upgrade', id, level: state.prestigeUpgrades[id] });

  if (id === 'extra_plot' || id === 'extra_plot_2') {
    const nextSet = getUnlockedSet(getExtraPlotCount(state.prestigeUpgrades));
    const newlyUnlocked: number[] = [];
    for (const plot of state.plots) {
      if (!plot.unlocked && nextSet.has(plot.index)) {
        const crop = rollWaveCrop(state.currentWave, rng);
        Object.assign(plot, createPlotForWave(plot.index, true, state.currentWave, crop, 0.7));
        newlyUnlocked.push(plot.index);
      }
    }
    if (newlyUnlocked.length > 0) {
      events.push({ kind: 'unlock_plots', indices: newlyUnlocked });
    }
  }

  return true;
}

export interface BulkPrestigeQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getPrestigeBulkQuote(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
): BulkPrestigeQuote {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  const remaining = cfg.maxLevel - lvl;
  if (remaining <= 0) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isPrestigeUpgradeUnlocked(state, id);
  const available = state.amber;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const nextCost = cfg.costs[lvl + count];
      if (totalCost + nextCost > available) break;
      totalCost += nextCost;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return {
    count: targetCount,
    totalCost,
    canAfford: unlocked && available >= totalCost,
    maxed: false,
  };
}

export function buyPrestigeUpgradeBulk(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  const quote = getPrestigeBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyPrestigeUpgrade(state, id, events, rng)) break;
    bought += 1;
  }
  return bought;
}

/**
 * Executes a Prestige reset:
 * - Awards pending Amber (already accumulating since Wave 1)
 * - Resets Run Level & XP to 1, Bench upgrades to 0, Crops & Mill goods to 0, Wave to 1
 * - Stops every Mill station
 * - Keeps Amber, Prestige upgrades (including permanent field plots!), and defeated Bosses
 */
export function performPrestige(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  if (!canPrestige(state)) return 0;
  const earned = getPendingAmber(state);
  if (earned <= 0) return 0;

  state.amber += earned;
  state.totalAmber += earned;
  state.prestigeCount += 1;

  state.currentWave = 1;
  state.maxWaveUnlocked = 1;
  state.waveProgress = 0;
  state.autoAdvanceWave = true;
  state.crops = { wheat: 0, apple: 0, berry: 0 };
  state.runCropsHarvested = { wheat: 0, apple: 0, berry: 0 };
  state.gold = 0;
  state.runLevel = 1;
  state.runXp = 0;
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;
  state.beeTimer = 0;
  state.beeTargetTile = null;
  state.watererTimer = 0;
  state.watererTargetTile = null;
  state.butterflies = state.butterflies.filter((b) => b.waiting);
  state.contractsCompletedRun = 0;
  // Reset crafted Mill goods & progress on Prestige, while keeping permanent millUpgrades!
  // Stations stay paused so Wheat goes to the Bench first, until the player restarts them.
  stopMillStations(state);
  for (const id of MILL_GOOD_ORDER) state.millGoods[id] = 0;

  for (const id of UPGRADE_ORDER) {
    state.upgrades[id] = 0;
  }

  if (isMarketUnlocked(state)) {
    state.marketContracts = [];
    ensureMarketContracts(state, rng);
  }

  state.plots = populateWavePlots(state, 1, rng, () => 1);
  events.push({ kind: 'prestige', amberEarned: earned, prestigeCount: state.prestigeCount });
  return earned;
}

export function hasAnyPrestigeAction(state: GameState): boolean {
  if (!isPrestigeUnlocked(state)) return false;
  return (
    canPrestige(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}
