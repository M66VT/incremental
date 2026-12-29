/** Bench upgrade purchases (reset on Prestige). */
import { UPGRADE_ORDER, UPGRADES } from '../config';
import type { BuyMode, CropId, FieldEvent, GameState, UpgradeCost, UpgradeId } from '../types';
import { isHarvestComboUnlocked, isMarketUnlocked, isSatchelUnlocked } from './unlocks';

/** Whether the Bench shows this upgrade at all, even if its level gate is still closed. */
export function isBenchUpgradeRevealed(state: GameState, id: UpgradeId): boolean {
  const cfg = UPGRADES[id];
  if (cfg.requiresWaterer && !state.bees.waterer.unlocked) return false;
  if (cfg.requiresMarket && !isMarketUnlocked(state)) return false;
  if (cfg.requiresApples && state.totalCrops.apple <= 0) return false;
  if (cfg.requiresCrit && state.millUpgrades.mill_crit < 1) return false;
  if (cfg.requiresCombo && !isHarvestComboUnlocked(state)) return false;
  if (cfg.requiresSatchel && !isSatchelUnlocked(state)) return false;
  return true;
}

export function isBenchUpgradeUnlocked(state: GameState, id: UpgradeId): boolean {
  return isBenchUpgradeRevealed(state, id) && state.runLevel >= UPGRADES[id].minRunLevel;
}

export function getUpgradeCost(state: GameState, id: UpgradeId): UpgradeCost | null {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyUpgrade(state: GameState, id: UpgradeId): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  if (cost === null) return false;
  const goldNeed = cost.gold ?? 0;
  return state.crops[cost.crop] >= cost.amount && state.gold >= goldNeed;
}

export function buyUpgrade(
  state: GameState,
  id: UpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  if (cost === null) return false;
  const goldNeed = cost.gold ?? 0;
  if (state.crops[cost.crop] < cost.amount || state.gold < goldNeed) return false;

  state.crops[cost.crop] -= cost.amount;
  state.gold -= goldNeed;
  state.upgrades[id] += 1;
  events.push({ kind: 'upgrade', id, level: state.upgrades[id] });
  return true;
}

export interface BulkBenchQuote {
  crop: CropId;
  count: number; // levels to buy (>= 1 unless maxed)
  totalCost: number;
  totalGoldCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getBenchBulkQuote(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
): BulkBenchQuote {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  const remaining = cfg.maxLevel - lvl;
  const baseCrop: CropId = cfg.costs[0]?.crop ?? 'wheat';
  if (remaining <= 0) {
    return {
      crop: baseCrop,
      count: 0,
      totalCost: 0,
      totalGoldCost: 0,
      canAfford: false,
      maxed: true,
    };
  }

  const unlocked = isBenchUpgradeUnlocked(state, id);
  const availableCrop = state.crops[baseCrop];
  const availableGold = state.gold;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    let totalGoldCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const next = cfg.costs[lvl + count];
      const nextGold = next.gold ?? 0;
      if (totalCost + next.amount > availableCrop || totalGoldCost + nextGold > availableGold) {
        break;
      }
      totalCost += next.amount;
      totalGoldCost += nextGold;
      count += 1;
    }
    if (count === 0) {
      return {
        crop: baseCrop,
        count: 1,
        totalCost: cfg.costs[lvl].amount,
        totalGoldCost: cfg.costs[lvl].gold ?? 0,
        canAfford: false,
        maxed: false,
      };
    }
    return { crop: baseCrop, count, totalCost, totalGoldCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  let totalGoldCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i].amount;
    totalGoldCost += cfg.costs[lvl + i].gold ?? 0;
  }
  return {
    crop: baseCrop,
    count: targetCount,
    totalCost,
    totalGoldCost,
    canAfford: unlocked && availableCrop >= totalCost && availableGold >= totalGoldCost,
    maxed: false,
  };
}

export function buyUpgradeBulk(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getBenchBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

export function hasAnyUpgradeAffordable(state: GameState): boolean {
  return UPGRADE_ORDER.some((id) => canBuyUpgrade(state, id));
}
