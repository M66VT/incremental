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
import type { Checkpoint, OpenPurchase } from './types';

/** `best`: highest level ever reached of each upgrade, since the Bench starts over. */
export function listOpenPurchases(
  state: GameState,
  best: ReadonlyMap<string, number>,
  allows: (id: string) => boolean,
): OpenPurchase[] {
  const open: OpenPurchase[] = [];
  const add = (name: string, level: number, costs: OpenPurchase['costs'], needsLevel?: number) =>
    open.push({ label: `${name} ${level + 1}`, costs, ...(needsLevel ? { needsLevel } : {}) });

  for (const id of UPGRADE_ORDER.filter(allows)) {
    const level = best.get(id) ?? 0;
    const { costs, maxLevel, minRunLevel, name } = UPGRADES[id];
    if (level >= maxLevel || !isBenchUpgradeRevealed(state, id)) continue;
    const { crop, amount, gold } = costs[level];
    const missing = state.runLevel < minRunLevel ? minRunLevel : undefined;
    add(name, level, { [crop]: amount, ...(gold ? { gold } : {}) }, missing);
  }
  for (const id of PRESTIGE_UPGRADE_ORDER.filter(allows)) {
    const level = state.prestigeUpgrades[id];
    const { costs, maxLevel, name } = PRESTIGE_UPGRADES[id];
    if (level < maxLevel && isPrestigeUpgradeUnlocked(state, id)) add(name, level, { amber: costs[level] });
  }
  if (isShopUnlocked(state)) {
    for (const id of SHOP_UPGRADE_ORDER.filter(allows)) {
      const level = state.shopUpgrades[id];
      const { costs, maxLevel, name } = SHOP_UPGRADES[id];
      if (level < maxLevel) add(name, level, { pearls: costs[level] });
    }
  }
  if (areBeeUpgradesUnlocked(state)) {
    for (const { id, bee, costs, maxLevel, name } of Object.values(BEE_UPGRADES)) {
      const level = state.beeUpgrades[id];
      if (level < maxLevel && state.bees[bee].unlocked && allows(id)) add(name, level, { gold: costs[level] });
    }
  }
  for (const id of MILL_UPGRADE_ORDER.filter(allows)) {
    const level = state.millUpgrades[id];
    const { costs, maxLevel, name } = MILL_UPGRADES[id];
    if (level >= maxLevel || !isMillUpgradeUnlocked(state, id)) continue;
    const price: OpenPurchase['costs'] = {};
    for (const good of MILL_GOOD_ORDER) {
      const amount = costs[good]?.[level] ?? 0;
      if (amount > 0) price[good] = amount;
    }
    add(name, level, price);
  }
  return open;
}

export function makeCheckpoint(
  state: GameState,
  t: number,
  clock: number,
  best: ReadonlyMap<string, number>,
  allows: (id: string) => boolean,
): Checkpoint {
  const wave = state.maxWaveUnlocked;
  const mainCrop = getWaveCrops(wave).reduce((a, b) =>
    getWaveCropShare(wave, b) > getWaveCropShare(wave, a) ? b : a,
  );
  const hp = getWaveConfig(wave).baseHp * CROPS[mainCrop].hpMultiplier;
  return {
    t: Math.round(t),
    clock: Math.round(clock),
    earned: {
      ...state.totalCrops,
      ...state.totalMillGoods,
      gold: state.totalGold,
      amber: state.totalAmber,
      pearls: state.totalPearls,
    },
    open: listOpenPurchases(state, best, allows),
    hitsPerCrop: Math.ceil(hp / (getScytheDamage(state) * getExpectedCritFactor(state))),
  };
}
