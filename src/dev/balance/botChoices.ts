/** What the simulated player buys, crafts, sells and uses. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BEE_UPGRADE_ORDER,
  BEE_UPGRADES,
  BOSS_FAST_STRIKES_PER_SECOND,
  CROP_ORDER,
  MILL_UPGRADE_ORDER,
  PRESTIGE_UPGRADE_ORDER,
  SHOP_UPGRADE_ORDER,
  UPGRADE_ORDER,
} from '../../engine/config';
import {
  activateItem,
  areBeeUpgradesUnlocked,
  buyBeeUpgradeBulk,
  buyMillUpgrade,
  buyPrestigeUpgrade,
  buyShopUpgrade,
  buyUpgrade,
  canActivateItem,
  canBuyMillUpgrade,
  canBuyUpgrade,
  canPrestige,
  catchButterfly,
  claimPearls,
  getActiveBossId,
  getBeeBulkQuote,
  getBossRequiredDps,
  getCropSellPrice,
  getEstimatedBossDps,
  getItemStock,
  getPendingAmber,
  getPrestigeUpgradeCost,
  getShopUpgradeCost,
  getUpgradeCost,
  isBenchUpgradeUnlocked,
  isBossDefeated,
  isItemActive,
  isMillUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUnlocked,
  sellCrop,
} from '../../engine/simulation';
import type { FieldEvent, GameState } from '../../engine/types';
import type { BotOptions } from './types';

type Rng = () => number;
/** False for the upgrades that this player leaves aside. */
export type Allows = (id: string) => boolean;

const BENCH_MILL_DELAY_SECONDS = 300; // Wheat goes to the Bench first at the start of a cycle
const BENCH_MILL_STALL_SECONDS = 120; // Then to the Mill once waves stop coming
const PERMANENT_WEIGHT = 0.5; // A level kept for good is worth twice its price

/** Catches every Butterfly, then uses items at once. One wide blade is kept for the next boss. */
export function useSatchel(state: GameState, events: FieldEvent[]): void {
  for (const butterfly of [...state.butterflies]) catchButterfly(state, butterfly, events);
  for (const id of ACTIVE_ITEM_ORDER) {
    const kept = id === 'wide_scythe' && !isBossDefeated(state, getActiveBossId(state)) ? 1 : 0;
    if (getItemStock(state, id) > kept && !isItemActive(state, id)) activateItem(state, id, events);
  }
}

/** Wheat upgrades: Scythe as soon as possible, the rest only while it stays cheap next to it. */
export function shopAtBench(state: GameState, events: FieldEvent[], allows: Allows): void {
  const order = UPGRADE_ORDER.filter(allows);
  for (;;) {
    const scythe = getUpgradeCost(state, 'scythe_damage')?.amount ?? Infinity;
    const id = order.find((candidate) => {
      const cost = getUpgradeCost(state, candidate);
      if (cost?.crop !== 'wheat' || cost.gold || !canBuyUpgrade(state, candidate)) return false;
      return candidate === 'scythe_damage' || cost.amount <= scythe / 2;
    });
    if (!id || !buyUpgrade(state, id, events)) return;
  }
}

interface AppleOption {
  apples: number;
  gold: number;
  /** Price in Apples, the Gold part counted at its selling price. */
  worth: number;
  buy: () => boolean;
}

/** Everything Apples can pay for, at the Bench or at the Hive once sold. */
function listAppleOptions(state: GameState, events: FieldEvent[], allows: Allows): AppleOption[] {
  const price = getCropSellPrice(state, 'apple');
  const options: AppleOption[] = [];
  for (const id of UPGRADE_ORDER) {
    const cost = getUpgradeCost(state, id);
    if (!cost || !allows(id) || !isBenchUpgradeUnlocked(state, id)) continue;
    const gold = cost.gold ?? 0;
    if (cost.crop === 'wheat' && (gold === 0 || state.crops.wheat < cost.amount)) continue;
    const apples = cost.crop === 'apple' ? cost.amount : 0;
    options.push({ apples, gold, worth: apples + gold / price, buy: () => buyUpgrade(state, id, events) });
  }
  for (const id of BEE_UPGRADE_ORDER) {
    const { totalCost, maxed } = getBeeBulkQuote(state, id, '1');
    if (maxed || !allows(id) || !areBeeUpgradesUnlocked(state) || !state.bees[BEE_UPGRADES[id].bee].unlocked) {
      continue;
    }
    options.push({
      apples: 0,
      gold: totalCost,
      worth: (totalCost / price) * PERMANENT_WEIGHT,
      buy: () => buyBeeUpgradeBulk(state, id, '1', events) > 0,
    });
  }
  return options.sort((a, b) => a.worth - b.worth);
}

export function wantsApples(state: GameState, allows: Allows): boolean {
  return listAppleOptions(state, [], allows).length > 0;
}

/** Saves for the cheapest option, and sells just enough Apples to pay its Gold. */
export function spendApples(state: GameState, events: FieldEvent[], allows: Allows): void {
  sellCrop(state, 'berry', state.crops.berry); // No other use so far
  for (;;) {
    const [next] = listAppleOptions(state, events, allows);
    if (!next) return;
    const toSell = Math.ceil(Math.max(0, next.gold - state.gold) / getCropSellPrice(state, 'apple'));
    if (state.crops.apple < next.apples + toSell) return;
    sellCrop(state, 'apple', toSell);
    if (!next.buy()) return;
  }
}

export function shopWithPearls(state: GameState, events: FieldEvent[], allows: Allows): void {
  if (!isShopUnlocked(state)) return;
  claimPearls(state, events);
  const price = (id: (typeof SHOP_UPGRADE_ORDER)[number]) => getShopUpgradeCost(state, id) ?? Infinity;
  const [cheapest] = SHOP_UPGRADE_ORDER.filter(allows).sort((a, b) => price(a) - price(b));
  if (cheapest) buyShopUpgrade(state, cheapest, events);
}

export function runMill(
  state: GameState,
  cycleSeconds: number,
  stallSeconds: number,
  events: FieldEvent[],
  allows: Allows,
): void {
  if (!isMillUnlocked(state)) return;
  const { millGoods, millActive } = state;
  millActive.flour =
    cycleSeconds > BENCH_MILL_DELAY_SECONDS && stallSeconds > BENCH_MILL_STALL_SECONDS;
  millActive.compote = state.crops.apple > 0;
  // Second-step goods only take what is left once enough of the first ones is in stock
  millActive.bread = millGoods.flour > millGoods.bread;
  millActive.tart = millGoods.compote > millGoods.tart * 2;
  millActive.turnover = millGoods.compote > millGoods.turnover;
  for (const id of MILL_UPGRADE_ORDER.filter(allows)) {
    while (canBuyMillUpgrade(state, id)) buyMillUpgrade(state, id, events);
  }
}

/** Crops and Gold are lost at the Prestige: turns them into Bee upgrades first. */
export function cashIn(state: GameState, events: FieldEvent[], allows: Allows): void {
  for (const crop of CROP_ORDER) sellCrop(state, crop, state.crops[crop]);
  for (const id of BEE_UPGRADE_ORDER.filter(allows)) buyBeeUpgradeBulk(state, id, 'max', events);
}

/** Next Prestige upgrade wanted. Plots first: they weigh less than their price. */
function pickPrestigeUpgrade(state: GameState, allows: Allows) {
  const weight = (id: (typeof PRESTIGE_UPGRADE_ORDER)[number]) =>
    (getPrestigeUpgradeCost(state, id) ?? Infinity) * (id.startsWith('extra_plot') ? 0.4 : 1);
  return PRESTIGE_UPGRADE_ORDER.filter(
    (id) =>
      allows(id) && isPrestigeUpgradeUnlocked(state, id) && getPrestigeUpgradeCost(state, id) !== null,
  ).sort((a, b) => weight(a) - weight(b))[0];
}

export function spendAmber(state: GameState, events: FieldEvent[], rng: Rng, allows: Allows): void {
  for (;;) {
    const next = pickPrestigeUpgrade(state, allows);
    if (!next || !buyPrestigeUpgrade(state, next, events, rng)) return;
  }
}

const WORTHWHILE_SHARE = 0.25;

/** A Prestige is worth it when it pays for the next upgrade wanted, or for a good part of it. */
export function isPrestigeWorthIt(state: GameState, allows: Allows): boolean {
  if (!canPrestige(state)) return false;
  const next = pickPrestigeUpgrade(state, allows);
  const cost = next ? getPrestigeUpgradeCost(state, next) : null;
  if (cost === null) return false;
  const pending = getPendingAmber(state);
  return state.amber + pending >= cost || pending >= cost * WORTHWHILE_SHARE;
}

/** How the player would win the next boss right now: as is, with a Wide Scythe, or not at all. */
export function planBossFight(state: GameState, style: BotOptions['bossStyle']): 'ready' | 'blade' | null {
  const id = getActiveBossId(state);
  if (isBossDefeated(state, id)) return null;
  const dps = getEstimatedBossDps(state, style === 'swipe' ? BOSS_FAST_STRIKES_PER_SECOND : undefined);
  const required = getBossRequiredDps(id);
  if (dps >= required) return 'ready';
  const boost = ACTIVE_ITEMS.wide_scythe.damageMultiplier ?? 1;
  // The field waits during a fight, so one blade lasts until its end
  const helps = !isItemActive(state, 'wide_scythe') && dps * boost >= required;
  return helps && canActivateItem(state, 'wide_scythe') ? 'blade' : null;
}
