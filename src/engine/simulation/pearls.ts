/** Dew Pearls and the Dew Shop. */
import {
  BARREL_FILL_SECONDS,
  BARREL_MAX_PEARLS,
  BASE_PEARL_CHARGES,
  PEARL_AMOUNT_PER_CHARGE,
  PEARL_INTERVAL_SECONDS,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
} from '../config';
import type { BuyMode, FieldEvent, GameState, ShopUpgradeId } from '../types';
import { isShopUnlocked } from './unlocks';

export function isShopUpgradeUnlocked(state: GameState, _id: ShopUpgradeId): boolean {
  return isShopUnlocked(state);
}

export function getMaxPearlChargesAtLevel(level: number): number {
  return BASE_PEARL_CHARGES + Math.max(0, Math.floor(level));
}

export function getMaxPearlCharges(state: GameState): number {
  return getMaxPearlChargesAtLevel(state.shopUpgrades.shop_capacity);
}

export function advancePearlTimer(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
): number {
  if (dt <= 0 || !isShopUnlocked(state)) return 0;
  const maxCharges = getMaxPearlCharges(state);
  if (state.pearlCharges >= maxCharges) {
    state.pearlTimer = 0;
    return 0;
  }

  state.pearlTimer += dt;
  let generated = 0;
  while (state.pearlTimer >= PEARL_INTERVAL_SECONDS && state.pearlCharges < maxCharges) {
    state.pearlTimer -= PEARL_INTERVAL_SECONDS;
    state.pearlCharges += 1;
    generated += 1;
  }
  if (state.pearlCharges >= maxCharges) {
    state.pearlTimer = 0;
  }
  if (generated > 0) {
    events.push({ kind: 'pearl_ready', charges: state.pearlCharges });
  }
  return generated;
}

export function getPearlSecondsUntilNext(state: GameState): number {
  if (!isShopUnlocked(state)) return PEARL_INTERVAL_SECONDS;
  if (state.pearlCharges >= getMaxPearlCharges(state)) return 0;
  return Math.max(0, Math.ceil(PEARL_INTERVAL_SECONDS - state.pearlTimer));
}

export function getPearlProgressFraction(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  if (state.pearlCharges >= getMaxPearlCharges(state)) return 1;
  return Math.max(0, Math.min(1, state.pearlTimer / PEARL_INTERVAL_SECONDS));
}

export function getPearlTubeFillFraction(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  const maxCharges = getMaxPearlCharges(state);
  if (state.pearlCharges >= maxCharges) return 1;
  const partial = Math.max(0, Math.min(1, state.pearlTimer / PEARL_INTERVAL_SECONDS));
  return Math.max(0, Math.min(1, (state.pearlCharges + partial) / maxCharges));
}

export function getClaimablePearls(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  return Math.max(0, state.pearlCharges) * PEARL_AMOUNT_PER_CHARGE;
}

export function claimPearls(state: GameState, events: FieldEvent[] = []): number {
  if (!isShopUnlocked(state)) return 0;
  const amount = getClaimablePearls(state);
  if (amount <= 0) return 0;
  state.pearlCharges = 0;
  state.pearls += amount;
  state.totalPearls += amount;
  events.push({ kind: 'pearl_claim', amount });
  return amount;
}

const BARREL_SECONDS_PER_PEARL = BARREL_FILL_SECONDS / BARREL_MAX_PEARLS;

export function advanceBarrel(state: GameState, dt: number): void {
  if (dt <= 0 || !isShopUnlocked(state)) return;
  state.barrelTimer = Math.min(BARREL_FILL_SECONDS, state.barrelTimer + dt);
}

export function getBarrelPearls(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  // The tiny margin absorbs the rounding of many small steps
  return Math.floor(state.barrelTimer / BARREL_SECONDS_PER_PEARL + 1e-6);
}

export function getBarrelFillFraction(state: GameState): number {
  return isShopUnlocked(state) ? state.barrelTimer / BARREL_FILL_SECONDS : 0;
}

export function isBarrelFull(state: GameState): boolean {
  return getBarrelPearls(state) >= BARREL_MAX_PEARLS;
}

/** Can be emptied at any time: the Pearl being formed is kept. */
export function claimBarrel(state: GameState, events: FieldEvent[] = []): number {
  const amount = getBarrelPearls(state);
  if (amount <= 0) return 0;
  state.barrelTimer = Math.max(0, state.barrelTimer - amount * BARREL_SECONDS_PER_PEARL);
  state.pearls += amount;
  state.totalPearls += amount;
  events.push({ kind: 'barrel_claim', amount });
  return amount;
}

export function getShopUpgradeCost(state: GameState, id: ShopUpgradeId): number | null {
  const cfg = SHOP_UPGRADES[id];
  const lvl = state.shopUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyShopUpgrade(state: GameState, id: ShopUpgradeId): boolean {
  if (!isShopUpgradeUnlocked(state, id)) return false;
  const cost = getShopUpgradeCost(state, id);
  return cost !== null && state.pearls >= cost;
}

export function buyShopUpgrade(
  state: GameState,
  id: ShopUpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!isShopUpgradeUnlocked(state, id)) return false;
  const cost = getShopUpgradeCost(state, id);
  if (cost === null || state.pearls < cost) return false;
  state.pearls -= cost;
  state.shopUpgrades[id] += 1;
  events.push({ kind: 'shop_upgrade', id, level: state.shopUpgrades[id] });
  return true;
}

export interface BulkShopQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getShopBulkQuote(
  state: GameState,
  id: ShopUpgradeId,
  mode: BuyMode,
): BulkShopQuote {
  const cfg = SHOP_UPGRADES[id];
  const lvl = state.shopUpgrades[id];
  const remaining = cfg.maxLevel - lvl;
  if (remaining <= 0) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isShopUpgradeUnlocked(state, id);
  const available = state.pearls;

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

export function buyShopUpgradeBulk(
  state: GameState,
  id: ShopUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getShopBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyShopUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

export function hasAnyShopAction(state: GameState): boolean {
  if (!isShopUnlocked(state)) return false;
  return (
    getClaimablePearls(state) > 0 ||
    SHOP_UPGRADE_ORDER.some((id) => canBuyShopUpgrade(state, id))
  );
}
