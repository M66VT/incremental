/** Hive bees: stats, Gold upgrades and deployment. */
import {
  ACTIVE_ITEMS,
  BEE_BASE_DAMAGE_PCT,
  BEE_BASE_INTERVAL_SECONDS,
  BEE_DAMAGE_STEP_PCT,
  BEE_INTERVAL_STEP_SECONDS,
  BEE_UPGRADE_ORDER,
  BEE_UPGRADES,
} from '../config';
import type { BeeId, BeeUpgradeId, BuyMode, FieldEvent, GameState } from '../types';
import { isItemActive } from './items';
import { isHiveUnlocked, isMarketUnlocked } from './unlocks';

export function getBeeDamagePctAtLevel(level: number): number {
  return BEE_BASE_DAMAGE_PCT + Math.max(0, Math.floor(level)) * BEE_DAMAGE_STEP_PCT;
}

export function getBeeActionIntervalAtLevel(level: number): number {
  const raw = BEE_BASE_INTERVAL_SECONDS - Math.max(0, Math.floor(level)) * BEE_INTERVAL_STEP_SECONDS;
  return Number(raw.toFixed(2));
}

export function getBeeActionInterval(state: GameState): number | null {
  if (!isHiveUnlocked(state) || !state.bees.reaper.unlocked || !state.bees.reaper.deployed) {
    return null;
  }
  const base = getBeeActionIntervalAtLevel(state.beeUpgrades.bee_speed);
  if (isItemActive(state, 'royal_nectar')) {
    const mult = ACTIVE_ITEMS.royal_nectar.beeSpeedMultiplier ?? 1;
    return Number(Math.max(0.25, base / mult).toFixed(2));
  }
  return base;
}

export function isBeeActive(state: GameState): boolean {
  return getBeeActionInterval(state) !== null;
}

/** Bee upgrades cost Gold, which only the Market gives. */
export function areBeeUpgradesUnlocked(state: GameState): boolean {
  return isHiveUnlocked(state) && isMarketUnlocked(state);
}

export interface BulkBeeQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getBeeBulkQuote(state: GameState, id: BeeUpgradeId, mode: BuyMode): BulkBeeQuote {
  const { costs, maxLevel } = BEE_UPGRADES[id];
  const level = state.beeUpgrades[id];
  const remaining = maxLevel - level;
  if (remaining <= 0) return { count: 0, totalCost: 0, canAfford: false, maxed: true };

  const costOf = (count: number) =>
    costs.slice(level, level + count).reduce((sum, cost) => sum + cost, 0);
  let count = Math.min(remaining, mode === '5' ? 5 : 1);
  if (mode === 'max') {
    while (count < remaining && costOf(count + 1) <= state.gold) count += 1;
  }
  const totalCost = costOf(count);
  return {
    count,
    totalCost,
    canAfford: areBeeUpgradesUnlocked(state) && state.gold >= totalCost,
    maxed: false,
  };
}

/** Buys one level, five or as many as possible. Returns how many levels were bought. */
export function buyBeeUpgradeBulk(
  state: GameState,
  id: BeeUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getBeeBulkQuote(state, id, mode);
  if (!quote.canAfford) return 0;
  state.gold -= quote.totalCost;
  state.beeUpgrades[id] += quote.count;
  events.push({ kind: 'bee_upgrade', id, level: state.beeUpgrades[id] });
  return quote.count;
}

export function hasAnyHiveAction(state: GameState): boolean {
  return BEE_UPGRADE_ORDER.some((id) => getBeeBulkQuote(state, id, '1').canAfford);
}

export function toggleBeeDeployed(state: GameState, beeId: BeeId): boolean {
  if (!isHiveUnlocked(state) || !state.bees[beeId].unlocked) return false;
  state.bees[beeId].deployed = !state.bees[beeId].deployed;
  return state.bees[beeId].deployed;
}
