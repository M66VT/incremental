/** Barn: permanent upgrades paid in crops and Gold. Kept through a Prestige. */
import { BARN_UPGRADE_ORDER, BARN_UPGRADES, CROP_ORDER } from '../config';
import type { BarnCost } from '../config';
import type { BarnUpgradeId, CropId, FieldEvent, GameState } from '../types';
import { openNewPlots } from './state';
import { isBarnUnlocked } from './unlocks';

export type BarnResource = CropId | 'gold';

export function getBarnUpgradeCost(state: GameState, id: BarnUpgradeId): BarnCost | null {
  return BARN_UPGRADES[id].costs[state.barnUpgrades[id]] ?? null;
}

/** What the next level takes, resource by resource, next to what the player owns. */
export function getBarnPrice(
  state: GameState,
  id: BarnUpgradeId,
): { resource: BarnResource; amount: number; have: number }[] {
  const cost = getBarnUpgradeCost(state, id);
  if (!cost) return [];
  const price: { resource: BarnResource; amount: number; have: number }[] = CROP_ORDER.flatMap((crop) => {
    const amount = cost.crops[crop] ?? 0;
    return amount > 0 ? [{ resource: crop, amount, have: state.crops[crop] }] : [];
  }).reverse(); // The crop of the moment first
  if (cost.gold) price.push({ resource: 'gold', amount: cost.gold, have: state.gold });
  return price;
}

export function canBuyBarnUpgrade(state: GameState, id: BarnUpgradeId): boolean {
  if (!isBarnUnlocked(state) || getBarnUpgradeCost(state, id) === null) return false;
  return getBarnPrice(state, id).every(({ amount, have }) => have >= amount);
}

export function buyBarnUpgrade(
  state: GameState,
  id: BarnUpgradeId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!canBuyBarnUpgrade(state, id)) return false;
  for (const { resource, amount } of getBarnPrice(state, id)) {
    if (resource === 'gold') state.gold -= amount;
    else state.crops[resource] -= amount;
  }
  state.barnUpgrades[id] += 1;
  events.push({ kind: 'barn_upgrade', id, level: state.barnUpgrades[id] });
  if (id === 'barn_plot') openNewPlots(state, events, rng);
  return true;
}

export function hasAnyBarnAction(state: GameState): boolean {
  return BARN_UPGRADE_ORDER.some((id) => canBuyBarnUpgrade(state, id));
}
