/** Levels the player has never reached and could work toward, with their price. */
import {
  BARN_UPGRADE_ORDER,
  BARN_UPGRADES,
  BEE_UPGRADES,
  MARKET_UPGRADE_ORDER,
  MARKET_UPGRADES,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  TALENT_ORDER,
  TALENTS,
  UPGRADE_ORDER,
  UPGRADES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
  getWaveConfig,
} from '../../engine/config';
import {
  canFound,
  getExpectedCritFactor,
  getScytheDamage,
  getTalentCost,
  getVillageLevel,
  isBarnUnlocked,
  isBeeUpgradeOpen,
  isBenchUpgradeRevealed,
  isMarketUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUpgradeUnlocked,
  isTalentOpen,
  isVillageUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { copyAtBest, getLevelGain, getPowerFactors } from './power';
import { RESOURCE_IDS, type Checkpoint, type OpenPurchase, type ResourceId } from './types';

/** `best`: highest level ever reached of each upgrade, since the Bench starts over. */
export function listOpenPurchases(
  state: GameState,
  best: ReadonlyMap<string, number>,
  allows: (id: string) => boolean,
): OpenPurchase[] {
  const open: OpenPurchase[] = [];
  const trial = copyAtBest(state, best);
  const add = (
    place: string,
    { id, name }: { id: string; name: string },
    level: number,
    costs: OpenPurchase['costs'],
    needsLevel?: number,
  ) =>
    open.push({
      id,
      label: `${place} : ${name} ${level + 1}`,
      costs,
      gain: getLevelGain(trial, id, level),
      ...(needsLevel ? { needsLevel } : {}),
    });

  for (const id of UPGRADE_ORDER.filter(allows)) {
    const level = best.get(id) ?? 0;
    const { costs, maxLevel, minRunLevel } = UPGRADES[id];
    if (level >= maxLevel || !isBenchUpgradeRevealed(state, id)) continue;
    const { crop, amount } = costs[level];
    const missing = state.runLevel < minRunLevel ? minRunLevel : undefined;
    add('Établi', UPGRADES[id], level, { [crop]: amount }, missing);
  }
  for (const id of PRESTIGE_UPGRADE_ORDER.filter(allows)) {
    const level = state.prestigeUpgrades[id];
    const { costs, maxLevel } = PRESTIGE_UPGRADES[id];
    if (level < maxLevel && isPrestigeUpgradeUnlocked(state, id)) {
      add('Prestige', PRESTIGE_UPGRADES[id], level, { amber: costs[level] });
    }
  }
  for (const id of SHOP_UPGRADE_ORDER.filter(allows)) {
    const level = state.shopUpgrades[id];
    const { costs, maxLevel } = SHOP_UPGRADES[id];
    if (level < maxLevel && isShopUpgradeUnlocked(state, id)) {
      add('Boutique', SHOP_UPGRADES[id], level, { pearls: costs[level] });
    }
  }
  for (const id of TALENT_ORDER.filter(allows)) {
    const level = state.talents[id];
    const cost = getTalentCost(state, id);
    if (cost !== null && isTalentOpen(state, id)) add('Talents', TALENTS[id], level, { talentPoints: cost });
  }
  for (const config of Object.values(BEE_UPGRADES)) {
    const { id, currency, costs, maxLevel } = config;
    const level = state.beeUpgrades[id];
    if (level < maxLevel && isBeeUpgradeOpen(state, id) && allows(id)) add('Ruche', config, level, { [currency]: costs[level] });
  }
  if (isMarketUnlocked(state)) {
    for (const id of MARKET_UPGRADE_ORDER.filter(allows)) {
      const level = state.marketUpgrades[id];
      const { costs, maxLevel } = MARKET_UPGRADES[id];
      if (level < maxLevel) add('Marché', MARKET_UPGRADES[id], level, { gold: costs[level] });
    }
  }
  for (const id of MILL_UPGRADE_ORDER.filter(allows)) {
    const level = state.millUpgrades[id];
    const { costs, maxLevel } = MILL_UPGRADES[id];
    if (level >= maxLevel || !isMillUpgradeUnlocked(state, id)) continue;
    const price: OpenPurchase['costs'] = {};
    for (const good of MILL_GOOD_ORDER) {
      const amount = costs[good]?.[level] ?? 0;
      if (amount > 0) price[good] = amount;
    }
    add('Moulin', MILL_UPGRADES[id], level, price);
  }
  if (isVillageUnlocked(state)) {
    for (const id of VILLAGE_BUILDING_ORDER.filter(allows)) {
      const { costs } = VILLAGE_BUILDINGS[id];
      // The copy furthest behind comes first; a missing one counts as level 0
      const levels = state.village.lots.filter(({ building }) => building === id).map(({ level }) => level);
      const level = canFound(state, id) ? 0 : Math.min(...levels);
      const price = costs[level];
      if (levels.length === 0 && !canFound(state, id)) continue;
      if (price) add('Village', VILLAGE_BUILDINGS[id], getVillageLevel(state, id), price);
    }
  }
  if (isBarnUnlocked(state)) {
    for (const id of BARN_UPGRADE_ORDER.filter(allows)) {
      const level = state.barnUpgrades[id];
      const cost = BARN_UPGRADES[id].costs[level];
      if (cost) add('Grange', BARN_UPGRADES[id], level, { ...cost.crops, ...(cost.gold ? { gold: cost.gold } : {}) });
    }
  }
  return open;
}

export type Amounts = Record<ResourceId, number>;

export function getEarned(state: GameState): Amounts {
  return {
    ...state.totalCrops,
    ...state.totalMillGoods,
    ...state.village.totalMaterials,
    gold: state.totalGold,
    amber: state.totalAmber,
    pearls: state.totalPearls,
    talentPoints: state.totalTalentPoints,
  };
}

export function getStock(state: GameState): Amounts {
  const { crops, millGoods, gold, amber, pearls, talentPoints } = state;
  return { ...crops, ...millGoods, ...state.village.materials, gold, amber, pearls, talentPoints };
}

export function mapAmounts(amounts: Amounts, map: (amount: number, id: ResourceId) => number): Amounts {
  const result = { ...amounts };
  for (const id of RESOURCE_IDS) result[id] = map(result[id], id);
  return result;
}

export const NO_AMOUNTS: Amounts = Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Amounts;

/** Running totals that the game itself does not keep. */
export interface Ledger {
  lost: Amounts;
  away: Amounts;
}

export function makeCheckpoint(
  state: GameState,
  time: { t: number; clock: number },
  best: ReadonlyMap<string, number>,
  allows: (id: string) => boolean,
  ledger: Ledger,
): Checkpoint {
  const wave = state.maxWaveUnlocked;
  return {
    t: Math.round(time.t),
    clock: Math.round(time.clock),
    earned: getEarned(state),
    stock: getStock(state),
    lost: { ...ledger.lost },
    away: { ...ledger.away },
    factors: getPowerFactors(state, best),
    open: listOpenPurchases(state, best, allows),
    hitsPerCrop: Math.ceil(getWaveConfig(wave).baseHp / (getScytheDamage(state) * getExpectedCritFactor(state))),
  };
}
