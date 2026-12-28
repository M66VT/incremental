/** Mill crafting and permanent Mill upgrades. */
import { MILL_GOOD_ORDER, MILL_GOODS, MILL_UPGRADE_ORDER, MILL_UPGRADES } from '../config';
import type { BuyMode, CropId, FieldEvent, GameState, MillGoodId, MillUpgradeId } from '../types';
import { isMillUnlocked } from './unlocks';

export function getMillSpeedMultiplierAtLevel(level: number): number {
  // x1.0 -> x2.6 across 8 levels (+20% per level)
  return Number((1 + Math.max(0, Math.floor(level)) * 0.2).toFixed(2));
}

export function getMillSpeedMultiplier(state: GameState): number {
  return getMillSpeedMultiplierAtLevel(state.millUpgrades.mill_speed);
}

export function getMillRecipeDurationSeconds(state: GameState, id: MillGoodId): number {
  return Number((MILL_GOODS[id].craftSeconds / getMillSpeedMultiplier(state)).toFixed(2));
}

export function hasMillRecipeInput(state: GameState, id: MillGoodId): boolean {
  const cfg = MILL_GOODS[id];
  if (cfg.inputKind === 'crop') {
    return Math.floor(state.crops[cfg.inputId as CropId]) >= cfg.inputAmount;
  }
  return Math.floor(state.millGoods[cfg.inputId as MillGoodId]) >= cfg.inputAmount;
}

export function toggleMillRecipe(state: GameState, id: MillGoodId): boolean {
  if (!isMillUnlocked(state)) return false;
  state.millActive[id] = !state.millActive[id];
  if (!state.millActive[id]) {
    state.millProgress[id] = 0;
  }
  return state.millActive[id];
}

export function stepMillCrafting(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
): Record<MillGoodId, number> {
  const crafted: Record<MillGoodId, number> = { flour: 0, bread: 0 };
  if (dt <= 0 || !isMillUnlocked(state)) return crafted;

  const speed = getMillSpeedMultiplier(state);

  for (const id of MILL_GOOD_ORDER) {
    if (!state.millActive[id]) {
      state.millProgress[id] = 0;
      continue;
    }

    const cfg = MILL_GOODS[id];
    const cycleSec = cfg.craftSeconds / speed;
    if (!hasMillRecipeInput(state, id)) {
      state.millProgress[id] = 0;
      continue;
    }

    state.millProgress[id] += dt;
    let produced = 0;
    while (state.millProgress[id] >= cycleSec && hasMillRecipeInput(state, id)) {
      state.millProgress[id] -= cycleSec;
      if (cfg.inputKind === 'crop') {
        state.crops[cfg.inputId as CropId] -= cfg.inputAmount;
      } else {
        state.millGoods[cfg.inputId as MillGoodId] -= cfg.inputAmount;
      }
      state.millGoods[id] += 1;
      state.totalMillGoods[id] += 1;
      produced += 1;
    }

    if (!hasMillRecipeInput(state, id)) {
      state.millProgress[id] = 0;
    }

    if (produced > 0) {
      crafted[id] += produced;
      events.push({ kind: 'mill_craft', good: id, amount: produced });
    }
  }

  return crafted;
}

export function isMillUpgradeUnlocked(state: GameState, id: MillUpgradeId): boolean {
  if (!isMillUnlocked(state)) return false;
  const cfg = MILL_UPGRADES[id];
  if (cfg.requiresCrit && state.millUpgrades.mill_crit < 1) return false;
  return true;
}

export function getMillUpgradeCost(state: GameState, id: MillUpgradeId): number | null {
  const cfg = MILL_UPGRADES[id];
  const lvl = state.millUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl];
}

export function canBuyMillUpgrade(state: GameState, id: MillUpgradeId): boolean {
  if (!isMillUpgradeUnlocked(state, id)) return false;
  const cost = getMillUpgradeCost(state, id);
  if (cost === null) return false;
  return state.millGoods[MILL_UPGRADES[id].costGood] >= cost;
}

export function buyMillUpgrade(
  state: GameState,
  id: MillUpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!canBuyMillUpgrade(state, id)) return false;
  const cfg = MILL_UPGRADES[id];
  const cost = getMillUpgradeCost(state, id);
  if (cost === null) return false;
  state.millGoods[cfg.costGood] -= cost;
  state.millUpgrades[id] += 1;
  events.push({ kind: 'mill_upgrade', id, level: state.millUpgrades[id] });
  return true;
}

export function getMillBulkQuote(
  state: GameState,
  id: MillUpgradeId,
  mode: BuyMode,
): { count: number; totalCost: number; canAfford: boolean; maxed: boolean } {
  const cfg = MILL_UPGRADES[id];
  const lvl = state.millUpgrades[id];
  if (lvl >= cfg.maxLevel) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }
  const available = state.millGoods[cfg.costGood];
  if (!isMillUpgradeUnlocked(state, id)) {
    return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
  }
  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const next = cfg.costs[lvl + count];
      if (totalCost + next > available) break;
      totalCost += next;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: true, maxed: false };
  }
  const want = mode === '5' ? 5 : 1;
  const maxRem = cfg.maxLevel - lvl;
  const count = Math.min(want, maxRem);
  let totalCost = 0;
  for (let i = 0; i < count; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return { count, totalCost, canAfford: available >= totalCost, maxed: false };
}

export function buyMillUpgradeBulk(
  state: GameState,
  id: MillUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getMillBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.maxed) return 0;
  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (buyMillUpgrade(state, id, events)) bought += 1;
    else break;
  }
  return bought;
}

export function hasAnyMillAction(state: GameState): boolean {
  if (!isMillUnlocked(state)) return false;
  return MILL_UPGRADE_ORDER.some((id) => canBuyMillUpgrade(state, id));
}
