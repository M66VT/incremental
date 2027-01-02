/** What the simulated player buys, crafts, sells and uses. */
import {
  ACTIVE_ITEM_ORDER,
  BARN_UPGRADE_ORDER,
  BEE_UPGRADE_ORDER,
  BOSS_SKILL_FACTOR,
  CROP_ORDER,
  MARKET_UPGRADE_ORDER,
  MILL_GOODS,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  PLOT_EXPANSION_ORDER,
  PRESTIGE_UPGRADE_ORDER,
  SHOP_UPGRADE_ORDER,
  TALENT_ORDER,
  UPGRADES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
  UPGRADE_ORDER,
} from '../../engine/config';
import {
  activateItem,
  buyAllUpgrades,
  buyBarnUpgrade,
  buyBeeUpgradeBulk,
  buyMarketUpgradeBulk,
  buyMillUpgrade,
  buyPrestigeUpgrade,
  buyShopUpgrade,
  canActivateItem,
  canBuyMillUpgrade,
  canFound,
  canPayVillage,
  canPrestige,
  catchButterfly,
  canLearnTalent,
  claimPearls,
  getTalentCost,
  learnTalent,
  clearLot,
  countLikedNeighbours,
  enlargeBuilding,
  foundBuilding,
  getActiveBossId,
  getBarnPrice,
  getBeeBulkQuote,
  getBossOutlook,
  getBossRequiredDps,
  getEstimatedBossDps,
  getGlowMultipliers,
  getGoldenPlotCapacity,
  getItemStock,
  getLandPrice,
  getLotPlan,
  getLotPrice,
  getMarketBulkQuote,
  getMillSpeedMultiplier,
  getMillVatSizeAtLevel,
  getOfflineMaxSeconds,
  getPearlLockPrice,
  getPendingAmber,
  getPrestigeUpgradeCost,
  getRevealedMillGoods,
  getShopUpgradeCost,
  getShownPearlLocks,
  getUpgradeCost,
  getFoundingPrice,
  getVillageNeighbours,
  isBarnUnlocked,
  isBenchUpgradeUnlocked,
  isBossDefeated,
  isBossUnlocked,
  isItemActive,
  isLotReachable,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUnlocked,
  isShopUpgradeUnlocked,
  isVillageUnlocked,
  openMillStation,
  openWithPearls,
  sellAllCrops,
  sellCrop,
  toggleGoldenPlot,
  tapGlint,
  unloadDelivery,
} from '../../engine/simulation';
import { FAST_WIN_SHARE } from '../../engine/config/bossFightRules';
import type { VillagePrice } from '../../engine/config';
import type { BossId, CropId, FieldEvent, GameState, PrestigeUpgradeId, UpgradeId, VillageBuildingId } from '../../engine/types';
import type { BotOptions } from './types';

type Rng = () => number;
/** False for the upgrades that this player leaves aside. */
export type Allows = (id: string) => boolean;

const BENCH_MILL_DELAY_SECONDS = 300; // Wheat goes to the Bench first at the start of a cycle

/** Catches every Butterfly, then uses items at once. One wide blade is kept for the next boss. */
export function useSatchel(state: GameState, events: FieldEvent[]): void {
  for (const butterfly of [...state.butterflies]) catchButterfly(state, butterfly, events);
  for (const id of ACTIVE_ITEM_ORDER) {
    const kept = id === 'wide_scythe' && !isBossDefeated(state, getActiveBossId(state)) ? 1 : 0;
    if (getItemStock(state, id) > kept && !isItemActive(state, id)) activateItem(state, id, events);
  }
}

/** While a plot is within sight, Bench levels dearer than this share of its price wait. */
const SAVING_FROM = 0.25;
const SIDE_PURCHASE_SHARE = 0.15;

/** Whether this Bench level would eat too much of what is being put aside for the next plot. */
function eatsPlotSavings(state: GameState, id: UpgradeId): boolean {
  const cost = getUpgradeCost(state, id);
  if (!cost || !isBarnUnlocked(state)) return false;
  const price = getBarnPrice(state, 'barn_plot');
  if (price.length === 0 || price.some(({ amount, have }) => have < amount * SAVING_FROM)) return false;
  return price.some(({ resource, amount }) => resource === cost.crop && cost.amount > amount * SIDE_PURCHASE_SHARE);
}

export function shopAtBarn(state: GameState, events: FieldEvent[], rng: Rng, allows: Allows): void {
  for (const id of BARN_UPGRADE_ORDER) while (allows(id) && buyBarnUpgrade(state, id, events, rng));
}

/** The « Tout acheter » button of the Bench, without the upgrades that this player leaves aside. */
export function shopAtBench(state: GameState, events: FieldEvent[], allows: Allows): void {
  const levels = UPGRADE_ORDER.filter((id) => !allows(id) || eatsPlotSavings(state, id)).map((id) => [id, state.upgrades[id]] as const);
  // At their last level, nothing is left to buy
  for (const [id] of levels) state.upgrades[id] = UPGRADES[id].maxLevel;
  buyAllUpgrades(state, events);
  for (const [id, level] of levels) state.upgrades[id] = level;
}

/** Whether this Gold would eat too much of what is being put aside for the next plot. */
function eatsGoldSavings(state: GameState, gold: number): boolean {
  if (!isBarnUnlocked(state)) return false;
  const price = getBarnPrice(state, 'barn_plot');
  if (price.length === 0 || price.some(({ amount, have }) => have < amount * SAVING_FROM)) return false;
  return price.some(({ resource, amount }) => resource === 'gold' && gold > amount * SIDE_PURCHASE_SHARE);
}

export function shopAtMarket(state: GameState, events: FieldEvent[], allows: Allows): void {
  for (const id of MARKET_UPGRADE_ORDER) {
    while (allows(id)) {
      const { totalCost, canAfford } = getMarketBulkQuote(state, id, '1');
      if (!canAfford || eatsGoldSavings(state, totalCost)) break;
      buyMarketUpgradeBulk(state, id, '1', events);
    }
  }
}

/** Bee upgrades last for good: the cheapest one goes first. */
export function shopAtHive(state: GameState, events: FieldEvent[], allows: Allows): void {
  for (;;) {
    let next: (typeof BEE_UPGRADE_ORDER)[number] | null = null;
    let lowest = Infinity;
    for (const id of BEE_UPGRADE_ORDER) {
      const { totalCost, canAfford } = getBeeBulkQuote(state, id, '1');
      if (canAfford && totalCost < lowest && allows(id)) [next, lowest] = [id, totalCost];
    }
    if (!next || buyBeeUpgradeBulk(state, next, '1', events) === 0) return;
  }
}

/** What the Mill can use up during the longest absence. */
function getMillReserve(state: GameState, crop: CropId): number {
  if (!isMillUnlocked(state)) return 0;
  const seconds = getOfflineMaxSeconds(state) * getMillSpeedMultiplier(state);
  return MILL_GOOD_ORDER.reduce((sum, id) => {
    const { inputs, craftSeconds } = MILL_GOODS[id];
    const input = inputs.find((i) => i.kind === 'crop' && i.id === crop);
    return input ? sum + (input.amount * getMillVatSizeAtLevel(state.millUpgrades.mill_vat) * seconds) / craftSeconds : sum;
  }, 0);
}

/** Sells the crops that no Bench upgrade asks for any more, beyond what the Mill needs. */
export function sellSpareCrops(state: GameState, events: FieldEvent[], allows: Allows): void {
  if (!isMarketUnlocked(state)) return;
  const wanted = new Set<CropId>();
  for (const id of UPGRADE_ORDER) {
    const cost = allows(id) && isBenchUpgradeUnlocked(state, id) ? getUpgradeCost(state, id) : null;
    if (cost) wanted.add(cost.crop);
  }
  const savings = new Map(getBarnPrice(state, 'barn_plot').map(({ resource, amount }) => [resource, amount]));
  for (const crop of CROP_ORDER) {
    const spare = wanted.has(crop) ? 0 : state.crops[crop] - getMillReserve(state, crop) - (savings.get(crop) ?? 0);
    if (spare >= 1) sellCrop(state, crop, spare, events);
  }
}

/** The cheapest level within reach first. */
export function learnTalents(state: GameState, events: FieldEvent[], allows: Allows): void {
  for (;;) {
    const [next] = TALENT_ORDER.filter((id) => allows(id) && canLearnTalent(state, id)).sort(
      (a, b) => (getTalentCost(state, a) ?? 0) - (getTalentCost(state, b) ?? 0),
    );
    if (!next || !learnTalent(state, next, events)) return;
  }
}

export function shopWithPearls(state: GameState, events: FieldEvent[], rng: Rng, allows: Allows): void {
  if (!isShopUnlocked(state)) return;
  claimPearls(state, events, rng);
  // A new station of the Mill goes before any level of the Shop
  if (isMillUnlocked(state)) {
    const closed = getRevealedMillGoods(state).filter((id) => !state.millStations[id]);
    for (const id of closed) openMillStation(state, id, events);
    if (closed.some((id) => !state.millStations[id])) return;
  }
  // Then the cheapest of what Pearls open and of the levels of the Shop, saving up for it
  const offers = [
    ...getShownPearlLocks(state)
      .filter((id) => allows(id.replace(/_(brick|stone)$/, '')))
      .map((id) => ({ price: getPearlLockPrice(state, id) ?? Infinity, buy: () => openWithPearls(state, id, events) })),
    ...SHOP_UPGRADE_ORDER.filter((id) => allows(id) && isShopUpgradeUnlocked(state, id)).map((id) => ({
      price: getShopUpgradeCost(state, id) ?? Infinity,
      buy: () => buyShopUpgrade(state, id, events),
    })),
  ].sort((a, b) => a.price - b.price);
  offers[0]?.buy();
}

/** Every station runs. The ones fed by other goods leave half of them for the upgrades. */
export function runMill(state: GameState, cycleSeconds: number, events: FieldEvent[], allows: Allows): void {
  if (!isMillUnlocked(state)) return;
  for (const id of MILL_GOOD_ORDER) {
    state.millActive[id] = state.millStations[id] && MILL_GOODS[id].inputs.every((input) =>
      input.kind === 'crop'
        ? input.id !== 'wheat' || cycleSeconds > BENCH_MILL_DELAY_SECONDS
        : state.millGoods[input.id] > state.millGoods[id],
    );
  }
  for (const id of MILL_UPGRADE_ORDER) {
    while (allows(id) && canBuyMillUpgrade(state, id)) buyMillUpgrade(state, id, events);
  }
}

/** The most central plots first. They are all worth the same once the field is mown entirely. */
export function gildPlots(state: GameState): void {
  const capacity = getGoldenPlotCapacity(state);
  for (const index of PLOT_EXPANSION_ORDER) {
    if (state.goldenPlots.length >= capacity) return;
    if (!state.goldenPlots.includes(index)) toggleGoldenPlot(state, index);
  }
}

/** The free lot where this building and its neighbours get along best, or -1. */
function pickLot(state: GameState, id: VillageBuildingId): number {
  let best = -1;
  let highest = -1;
  state.village.lots.forEach(({ open, building }, lot) => {
    if (!open || building) return;
    const liking = getVillageNeighbours(lot).filter((near) => {
      const other = state.village.lots[near].building;
      return other && VILLAGE_BUILDINGS[other].likes.includes(id);
    }).length;
    const score = countLikedNeighbours(state, lot, id) + liking;
    if (score > highest) [best, highest] = [lot, score];
  });
  return best;
}

/** Taps a glint of the Road on the way, keeps the builders busy with the cheapest works, and clears land when a building lacks room. */
export function buildVillage(state: GameState, events: FieldEvent[], allows: Allows): void {
  if (!isVillageUnlocked(state)) return;
  unloadDelivery(state);
  tapGlint(state);
  if (state.village.site) return;
  const { lots } = state.village;
  const works: { wood: number; start: () => void }[] = [];
  const consider = (price: VillagePrice | null, start: () => void) => {
    if (price && canPayVillage(state, price)) {
      works.push({ wood: price.wood ?? 0, start });
    }
  };
  lots.forEach(({ building }, lot) => {
    if (building && allows(building) && !getLotPlan(state, lot)) consider(getLotPrice(state, lot), () => enlargeBuilding(state, lot));
  });
  const missing = VILLAGE_BUILDING_ORDER.filter((id) => allows(id) && canFound(state, id));
  const roomy = lots.some(({ open, building }) => open && !building);
  for (const id of roomy ? missing : []) {
    consider(getFoundingPrice(state, id), () => foundBuilding(state, pickLot(state, id), id));
  }
  if (missing.length > 0 && !roomy) {
    const wild = lots.findIndex((_, lot) => isLotReachable(state, lot));
    consider(getLandPrice(state), () => clearLot(state, wild, events));
  }
  works.sort((a, b) => a.wood - b.wood)[0]?.start();
}

/** Crops are lost at the Prestige, Gold is not. */
export function cashIn(state: GameState, events: FieldEvent[], allows: Allows): void {
  sellAllCrops(state, events);
  shopAtMarket(state, events, allows);
  shopAtHive(state, events, allows);
}

/** The cheapest upgrade that the Amber pays for. */
function pickPrestigeUpgrade(state: GameState, allows: Allows): PrestigeUpgradeId | null {
  let best: PrestigeUpgradeId | null = null;
  let lowest = state.amber;
  for (const id of PRESTIGE_UPGRADE_ORDER) {
    const cost = allows(id) && isPrestigeUpgradeUnlocked(state, id) ? getPrestigeUpgradeCost(state, id) : null;
    if (cost !== null && cost <= lowest && (best === null || cost < lowest)) [best, lowest] = [id, cost];
  }
  return best;
}

export function spendAmber(state: GameState, events: FieldEvent[], allows: Allows): void {
  for (;;) {
    const next = pickPrestigeUpgrade(state, allows);
    if (!next || !buyPrestigeUpgrade(state, next, events)) return;
  }
}

/** Growth of the Glow worth a Prestige: the longer the player is stuck, the less it takes. */
const GLOW_GROWTHS = [
  { stalledSeconds: 5400, growth: 1.02 },
  { stalledSeconds: 2700, growth: 1.15 },
  { stalledSeconds: 0, growth: 1.6 },
] as const;
const STUCK_SECONDS = 2700; // Then any upgrade it pays for is a good reason too

/** Whether the Amber of a Prestige would buy something. */
function paysForUpgrade(state: GameState, allows: Allows): boolean {
  return pickPrestigeUpgrade({ ...state, amber: state.amber + getPendingAmber(state) }, allows) !== null;
}

/** By how much a Prestige would multiply the damage given by Amber's Glow. */
function getGlowGrowth(state: GameState): number {
  const after = getGlowMultipliers(state.totalAmber + getPendingAmber(state)).damage;
  return after / getGlowMultipliers(state.totalAmber).damage;
}

export function isPrestigeWorthIt(
  state: GameState,
  stalledSeconds: number,
  patienceSeconds: number,
  allows: Allows,
): boolean {
  if (stalledSeconds < patienceSeconds || !canPrestige(state)) return false;
  const wanted = GLOW_GROWTHS.find((step) => stalledSeconds >= step.stalledSeconds)?.growth ?? Infinity;
  return getGlowGrowth(state) >= wanted || (stalledSeconds >= STUCK_SECONDS && paysForUpgrade(state, allows));
}

function canWin(state: GameState, boss: BossId, style: BotOptions['bossStyle']): boolean {
  const outlook = getBossOutlook(state, boss);
  return outlook === 'ready' || (outlook === 'tight' && style === 'aim');
}

/** How the player would win the next boss right now: as is, with a Wide Scythe, or not at all. */
export function planBossFight(state: GameState, style: BotOptions['bossStyle']): 'ready' | 'blade' | null {
  const id = getActiveBossId(state);
  if (isBossDefeated(state, id) || !isBossUnlocked(state, id)) return null;
  if (canWin(state, id, style)) return 'ready';
  if (isItemActive(state, 'wide_scythe') || !canActivateItem(state, 'wide_scythe')) return null;
  // The field waits during a fight, so one blade lasts until its end
  const armed: GameState = { ...state, itemActiveTimers: { ...state.itemActiveTimers, wide_scythe: 1 } };
  return canWin(armed, id, style) ? 'blade' : null;
}

/** Strength over what the boss requires, for one, two and three stars. The third is a guess: it takes a fight without a blow. */
const STAR_MARGINS = [1, 1 / (1 - FAST_WIN_SHARE), 2.5] as const;

/** Stars this player would get now: an estimate, since the arena alone decides. */
export function getStarsInReach(state: GameState, boss: BossId, style: BotOptions['bossStyle']): number {
  const skill = style === 'aim' ? BOSS_SKILL_FACTOR : 1;
  const margin = (getEstimatedBossDps(state) * skill) / getBossRequiredDps(boss);
  return STAR_MARGINS.filter((needed) => margin >= needed).length;
}
