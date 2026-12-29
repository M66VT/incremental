/** Levels the player has never reached and could work toward, with their price. */
import {
  BEE_UPGRADES,
  CROPS,
  MILL_GOOD_ORDER,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  UPGRADE_ORDER,
  UPGRADES,
  getWaveConfig,
  getWaveCropShare,
  getWaveCrops,
} from '../../engine/config';
import {
  areBeeUpgradesUnlocked,
  getExpectedCritFactor,
  getScytheDamage,
  isBenchUpgradeRevealed,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { copyAtBest, getLevelGain, getPowerFactors } from './power';
import type { Checkpoint, OpenPurchase, ResourceId } from './types';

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
    const { crop, amount, gold } = costs[level];
    const missing = state.runLevel < minRunLevel ? minRunLevel : undefined;
    add('Établi', UPGRADES[id], level, { [crop]: amount, ...(gold ? { gold } : {}) }, missing);
  }
  for (const id of PRESTIGE_UPGRADE_ORDER.filter(allows)) {
    const level = state.prestigeUpgrades[id];
    const { costs, maxLevel } = PRESTIGE_UPGRADES[id];
    if (level < maxLevel && isPrestigeUpgradeUnlocked(state, id)) {
      add('Prestige', PRESTIGE_UPGRADES[id], level, { amber: costs[level] });
    }
  }
  if (isShopUnlocked(state)) {
    for (const id of SHOP_UPGRADE_ORDER.filter(allows)) {
      const level = state.shopUpgrades[id];
      const { costs, maxLevel } = SHOP_UPGRADES[id];
      if (level < maxLevel) add('Boutique', SHOP_UPGRADES[id], level, { pearls: costs[level] });
    }
  }
  if (areBeeUpgradesUnlocked(state)) {
    for (const config of Object.values(BEE_UPGRADES)) {
      const { id, bee, costs, maxLevel } = config;
      const level = state.beeUpgrades[id];
      if (level < maxLevel && state.bees[bee].unlocked && allows(id)) {
        add('Ruche', config, level, { gold: costs[level] });
      }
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
  return open;
}

export type Amounts = Record<ResourceId, number>;

export function getEarned(state: GameState): Amounts {
  return {
    ...state.totalCrops,
    ...state.totalMillGoods,
    gold: state.totalGold,
    amber: state.totalAmber,
    pearls: state.totalPearls,
  };
}

export function getStock(state: GameState): Amounts {
  const { crops, millGoods, gold, amber, pearls } = state;
  return { ...crops, ...millGoods, gold, amber, pearls };
}

export function mapAmounts(amounts: Amounts, map: (amount: number, id: ResourceId) => number): Amounts {
  const result = { ...amounts };
  for (const id of Object.keys(result) as ResourceId[]) result[id] = map(result[id], id);
  return result;
}

export const NO_AMOUNTS: Amounts = {
  wheat: 0,
  apple: 0,
  berry: 0,
  gold: 0,
  amber: 0,
  pearls: 0,
  flour: 0,
  bread: 0,
  compote: 0,
  tart: 0,
  turnover: 0,
};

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
  const mainCrop = getWaveCrops(wave).reduce((a, b) =>
    getWaveCropShare(wave, b) > getWaveCropShare(wave, a) ? b : a,
  );
  const hp = getWaveConfig(wave).baseHp * CROPS[mainCrop].hpMultiplier;
  return {
    t: Math.round(time.t),
    clock: Math.round(time.clock),
    earned: getEarned(state),
    stock: getStock(state),
    lost: { ...ledger.lost },
    away: { ...ledger.away },
    factors: getPowerFactors(state, best),
    open: listOpenPurchases(state, best, allows),
    hitsPerCrop: Math.ceil(hp / (getScytheDamage(state) * getExpectedCritFactor(state))),
  };
}
