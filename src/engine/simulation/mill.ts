/** Mill crafting and permanent Mill upgrades. */
import {
  MILL_AMBER_STEP_PCT,
  MILL_CROP_SHARE,
  MILL_DOUBLE_STEP,
  MILL_GOOD_ORDER,
  MILL_GOODS,
  MILL_INFUSION_STEP_PCT,
  MILL_SAVING_STEP,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
} from '../config';
import type { MillInput } from '../config';
import type { BuyMode, FieldEvent, GameState, MillGoodId, MillUpgradeId } from '../types';
import { canPayPearlLock, getPearlLockPrice, isMillUnlocked } from './unlocks';

export function getMillSpeedMultiplierAtLevel(level: number): number {
  // +20% per level
  return Number((1 + Math.max(0, Math.floor(level)) * 0.2).toFixed(2));
}

export function getMillSpeedMultiplier(state: GameState): number {
  return getMillSpeedMultiplierAtLevel(state.millUpgrades.mill_speed);
}

/** Chance that a batch gives twice as many goods. */
export function getMillDoubleChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * MILL_DOUBLE_STEP).toFixed(4));
}

export function getMillAmberBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_AMBER_STEP_PCT;
}

/** How much faster the Amber of waves already paid comes back. */
export function getMillInfusionBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_INFUSION_STEP_PCT;
}

export function getMillRecipeDurationSeconds(state: GameState, id: MillGoodId): number {
  return Number((MILL_GOODS[id].craftSeconds / getMillSpeedMultiplier(state)).toFixed(2));
}

/** Wheat needed for one Flour. */
export function getWheatPerFlourAtLevel(level: number): number {
  return MILL_GOODS.flour.inputs[0].amount - Math.max(0, Math.floor(level)) * MILL_SAVING_STEP;
}

export type MillRecipeInput = MillInput & {
  have: number; // Whole units the player owns
};

function getInputAmount(state: GameState, id: MillGoodId, input: MillInput): number {
  return id === 'flour' ? getWheatPerFlourAtLevel(state.millUpgrades.mill_saving) : input.amount;
}

function getInputStock(state: GameState, input: MillInput): number {
  return Math.floor(input.kind === 'crop' ? state.crops[input.id] : state.millGoods[input.id]);
}

/** Goods made by a full batch. */
export function getMillVatSizeAtLevel(level: number): number {
  return 1 + Math.max(0, Math.floor(level));
}

/** Goods the next batch makes: a full one when stocks allow it, fewer otherwise, but never none. */
export function getMillBatchSize(state: GameState, id: MillGoodId): number {
  let size = getMillVatSizeAtLevel(state.millUpgrades.mill_vat);
  for (const input of MILL_GOODS[id].inputs) {
    const share = input.kind === 'crop' ? MILL_CROP_SHARE : 1;
    size = Math.min(size, Math.floor((getInputStock(state, input) * share) / getInputAmount(state, id, input)));
  }
  return Math.max(1, size);
}

/** What the next batch of this recipe uses up, next to what the player owns. */
export function getMillRecipeInputs(state: GameState, id: MillGoodId): MillRecipeInput[] {
  const size = getMillBatchSize(state, id);
  return MILL_GOODS[id].inputs.map((input) => ({
    ...input,
    amount: getInputAmount(state, id, input) * size,
    have: getInputStock(state, input),
  }));
}

/** Checked for every station at each step, so without building any list. */
export function hasMillRecipeInput(state: GameState, id: MillGoodId): boolean {
  return MILL_GOODS[id].inputs.every(
    (input) => getInputStock(state, input) >= getInputAmount(state, id, input),
  );
}

/** A recipe stays hidden until its crop is harvested and the station that feeds it is open. */
export function isMillGoodRevealed(state: GameState, id: MillGoodId): boolean {
  if (state.millStations[id]) return true;
  return MILL_GOODS[id].inputs.every((input) =>
    input.kind === 'crop'
      ? input.id === 'wheat' || state.totalCrops[input.id] > 0
      : state.millStations[input.id],
  );
}

export function getRevealedMillGoods(state: GameState): MillGoodId[] {
  return MILL_GOOD_ORDER.filter((id) => isMillGoodRevealed(state, id));
}

export function canOpenMillStation(state: GameState, id: MillGoodId): boolean {
  if (!isMillUnlocked(state) || state.millStations[id] || !isMillGoodRevealed(state, id)) return false;
  return state.pearls >= MILL_GOODS[id].pearls;
}

/** Opens a station for good. It starts at once: that is what the player has just paid for. */
export function openMillStation(state: GameState, id: MillGoodId, events: FieldEvent[] = []): boolean {
  if (!canOpenMillStation(state, id)) return false;
  state.pearls -= MILL_GOODS[id].pearls;
  state.millStations[id] = true;
  state.millActive[id] = true;
  events.push({ kind: 'mill_station', id });
  return true;
}

export function toggleMillRecipe(state: GameState, id: MillGoodId): boolean {
  if (!isMillUnlocked(state) || !state.millStations[id]) return false;
  state.millActive[id] = !state.millActive[id];
  if (!state.millActive[id]) {
    state.millProgress[id] = 0;
  }
  return state.millActive[id];
}

const NOTHING_CRAFTED = Object.fromEntries(MILL_GOOD_ORDER.map((id) => [id, 0])) as Record<MillGoodId, number>;

export function stepMillCrafting(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): Record<MillGoodId, number> {
  const crafted = { ...NOTHING_CRAFTED };
  if (dt <= 0 || !isMillUnlocked(state)) return crafted;

  const speed = getMillSpeedMultiplier(state);
  const doubleChance = getMillDoubleChanceAtLevel(state.millUpgrades.mill_double);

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
      const size = getMillBatchSize(state, id);
      for (const input of cfg.inputs) {
        const amount = getInputAmount(state, id, input) * size;
        if (input.kind === 'crop') state.crops[input.id] -= amount;
        else state.millGoods[input.id] -= amount;
      }
      const amount = doubleChance > 0 && rng() < doubleChance ? 2 * size : size;
      state.millGoods[id] += amount;
      state.totalMillGoods[id] += amount;
      produced += amount;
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

export interface MillPrice {
  good: MillGoodId;
  amount: number;
}

/** Total price of `count` levels starting after `level`, one entry per good. */
function getMillPrice(id: MillUpgradeId, level: number, count: number): MillPrice[] {
  const { costs } = MILL_UPGRADES[id];
  return MILL_GOOD_ORDER.flatMap((good) => {
    const perLevel = costs[good];
    if (!perLevel) return [];
    const amount = perLevel.slice(level, level + count).reduce((sum, n) => sum + n, 0);
    return amount > 0 ? [{ good, amount }] : [];
  });
}

function canPay(state: GameState, price: MillPrice[]): boolean {
  return price.every(({ good, amount }) => state.millGoods[good] >= amount);
}

/** Whether the Mill shows this upgrade. Pearls may still have to open it. */
export function isMillUpgradeUnlocked(state: GameState, id: MillUpgradeId): boolean {
  if (!isMillUnlocked(state)) return false;
  const cfg = MILL_UPGRADES[id];
  if (state.bestWave < cfg.minWave) return false;
  if (cfg.requiresCrit && state.millUpgrades.mill_crit < 1) return false;
  if (state.millUpgrades[id] > 0) return true; // Never hides what is already bought
  return getMillPrice(id, 0, 1).every(({ good }) => isMillGoodRevealed(state, good));
}

/** Wave that brings the next upgrade, or `null` once they are all known. */
export function getNextMillUpgradeWave(state: GameState): number | null {
  const waves = MILL_UPGRADE_ORDER.map((id) => MILL_UPGRADES[id].minWave).filter((wave) => wave > state.bestWave);
  return waves.length > 0 ? Math.min(...waves) : null;
}

export function canBuyMillUpgrade(state: GameState, id: MillUpgradeId): boolean {
  const level = state.millUpgrades[id];
  if (!isMillUpgradeUnlocked(state, id) || level >= MILL_UPGRADES[id].maxLevel) return false;
  if (getPearlLockPrice(state, id) !== null) return false;
  return canPay(state, getMillPrice(id, level, 1));
}

export function buyMillUpgrade(
  state: GameState,
  id: MillUpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!canBuyMillUpgrade(state, id)) return false;
  for (const { good, amount } of getMillPrice(id, state.millUpgrades[id], 1)) {
    state.millGoods[good] -= amount;
  }
  state.millUpgrades[id] += 1;
  events.push({ kind: 'mill_upgrade', id, level: state.millUpgrades[id] });
  return true;
}

export interface BulkMillQuote {
  count: number;
  price: MillPrice[];
  canAfford: boolean;
  maxed: boolean;
}

export function getMillBulkQuote(
  state: GameState,
  id: MillUpgradeId,
  mode: BuyMode,
): BulkMillQuote {
  const level = state.millUpgrades[id];
  const remaining = MILL_UPGRADES[id].maxLevel - level;
  if (remaining <= 0) return { count: 0, price: [], canAfford: false, maxed: true };

  let count = Math.min(remaining, mode === '5' ? 5 : 1);
  if (mode === 'max') {
    while (count < remaining && canPay(state, getMillPrice(id, level, count + 1))) count += 1;
  }
  const price = getMillPrice(id, level, count);
  return {
    count,
    price,
    canAfford: isMillUpgradeUnlocked(state, id) && getPearlLockPrice(state, id) === null && canPay(state, price),
    maxed: false,
  };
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
  return (
    MILL_GOOD_ORDER.some((id) => canOpenMillStation(state, id)) ||
    MILL_UPGRADE_ORDER.some(
      (id) => canBuyMillUpgrade(state, id) || (isMillUpgradeUnlocked(state, id) && canPayPearlLock(state, id)),
    )
  );
}
