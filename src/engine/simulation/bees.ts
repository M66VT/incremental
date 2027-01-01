/** Hive bees: stats, upgrades and deployment. */
import {
  ACTIVE_ITEMS,
  BEE_BASE_DAMAGE_PCT,
  BEE_BASE_INTERVAL_SECONDS,
  BEE_CRIT_STEP,
  BEE_DAMAGE_STEP_PCT,
  BEE_INTERVAL_STEP_SECONDS,
  BEE_UPGRADE_ORDER,
  BEE_UPGRADES,
  BEE_VIGOR_STEP_PCT,
  GLEANER_BASE_SHARE,
  GLEANER_DOUBLE_STEP,
  GLEANER_LURE_STEP,
  GLEANER_SHARE_STEP,
  PRESTIGE_BEE_STEP_PCT,
  PRESTIGE_ZEAL_STEP,
  QUEEN_POWER_STEP_PCT,
  QUEEN_SWARM_STEP_PCT,
  WATERER_BASE_INTERVAL_SECONDS,
  WATERER_BASE_POWER_PCT,
  WATERER_DEW_STEP,
  WATERER_DROP_STEP,
  WATERER_INTERVAL_STEP_SECONDS,
  WATERER_POWER_STEP_PCT,
} from '../config';
import type { BeeId, BeeUpgradeId, BuyMode, FieldEvent, GameState } from '../types';
import { isItemActive } from './items';
import {
  HIVE_UPGRADES_BOSS,
  canPayPearlLock,
  getPearlLockPrice,
  isBossDefeated,
  isHiveUnlocked,
  isMarketUnlocked,
} from './unlocks';
import { getVillageEffectPct } from './village';

export function getBeeDamagePctAtLevel(level: number): number {
  return BEE_BASE_DAMAGE_PCT + Math.max(0, Math.floor(level)) * BEE_DAMAGE_STEP_PCT;
}

/** Share of the player's watering that the Waterer Bee gives. */
export function getWatererPowerPctAtLevel(level: number): number {
  return WATERER_BASE_POWER_PCT + Math.max(0, Math.floor(level)) * WATERER_POWER_STEP_PCT;
}

export function getBeeActionIntervalAtLevel(level: number, beeId: WorkingBeeId = 'reaper'): number {
  const [base, step] =
    beeId !== 'waterer'
      ? [BEE_BASE_INTERVAL_SECONDS, BEE_INTERVAL_STEP_SECONDS]
      : [WATERER_BASE_INTERVAL_SECONDS, WATERER_INTERVAL_STEP_SECONDS];
  return Number((base - Math.max(0, Math.floor(level)) * step).toFixed(2));
}

/** The two bees that work on the plots, each at its own pace. */
export type WorkingBeeId = Extract<BeeId, 'reaper' | 'waterer'>;

/** Seconds between two actions of a bee, or `null` while it is locked or resting. */
export function getBeeActionInterval(state: GameState, beeId: WorkingBeeId = 'reaper'): number | null {
  const bee = state.bees[beeId];
  if (!isHiveUnlocked(state) || !bee.unlocked || !bee.deployed) return null;
  const { bee_speed, waterer_speed, queen_swarm } = state.beeUpgrades;
  const swarm = isBeeActive(state, 'queen') ? 1 + getSwarmSpeedPct(queen_swarm) / 100 : 1;
  const base = getBeeActionIntervalAtLevel(beeId === 'reaper' ? bee_speed : waterer_speed, beeId) / swarm;
  if (isItemActive(state, 'royal_nectar')) {
    const mult = ACTIVE_ITEMS.royal_nectar.beeSpeedMultiplier ?? 1;
    return Number(Math.max(0.25, base / mult).toFixed(2));
  }
  return Number(base.toFixed(3));
}

export function isBeeActive(state: GameState, beeId: BeeId = 'reaper'): boolean {
  const { unlocked, deployed } = state.bees[beeId];
  return isHiveUnlocked(state) && unlocked && deployed;
}

/** Added by the Hive upgrade paid in Apples. */
export function getBeeVigorBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * BEE_VIGOR_STEP_PCT;
}

/** Strength given to every bee by the Queen, Vigour, the Village and Prestige. */
export function getBeePowerMultiplier(state: GameState): number {
  const queen = isBeeActive(state, 'queen') ? 1 + getQueenPowerPctAtLevel(state.beeUpgrades.queen_power) / 100 : 1;
  const vigor = 1 + getBeeVigorBonusPct(state.beeUpgrades.bee_vigor) / 100;
  const village = 1 + getVillageEffectPct(state, 'apiary') / 100;
  return queen * vigor * village * (1 + (state.prestigeUpgrades.prestige_bee * PRESTIGE_BEE_STEP_PCT) / 100);
}

/** How much faster the Queen makes every bee. */
export function getSwarmSpeedPct(level: number): number {
  return Math.max(0, Math.floor(level)) * QUEEN_SWARM_STEP_PCT;
}

function chanceAtLevel(level: number, step: number): number {
  return Number((Math.max(0, Math.floor(level)) * step).toFixed(5));
}

/** Chance that the Waterer waters a second plot. */
export function getWatererDropChanceAtLevel(level: number): number {
  return chanceAtLevel(level, WATERER_DROP_STEP);
}

/** Added to the chance of a giant on the plots that the Waterer has watered. */
export function getWatererDewChanceAtLevel(level: number): number {
  return chanceAtLevel(level, WATERER_DEW_STEP);
}

/** Chance that the Gleaner brings her share twice. */
export function getGleanerDoubleChanceAtLevel(level: number): number {
  return chanceAtLevel(level, GLEANER_DOUBLE_STEP);
}

/** Critical chance of the Reaper, on top of the player's. */
export function getBeeCritChanceAtLevel(level: number): number {
  return chanceAtLevel(level, BEE_CRIT_STEP);
}

/** Added to the chance of a Butterfly with Pearls when a bee harvests. */
export function getGleanerLureChanceAtLevel(level: number): number {
  return chanceAtLevel(level, GLEANER_LURE_STEP);
}

/** Chance that the Reaper or the Waterer acts twice at once. */
export function getBeeZealChance(state: GameState): number {
  return Number((state.prestigeUpgrades.prestige_zeal * PRESTIGE_ZEAL_STEP).toFixed(4));
}

/** The Queen helps as soon as she arrives, then more with each level. */
export function getQueenPowerPctAtLevel(level: number): number {
  return (Math.max(0, Math.floor(level)) + 1) * QUEEN_POWER_STEP_PCT;
}

/** Share of the best harvest of each older crop that every reap also brings. */
export function getGleanerShareAtLevel(level: number): number {
  return Number((GLEANER_BASE_SHARE + Math.max(0, Math.floor(level)) * GLEANER_SHARE_STEP).toFixed(4));
}

export function areBeeUpgradesUnlocked(state: GameState): boolean {
  return isHiveUnlocked(state) && isBossDefeated(state, HIVE_UPGRADES_BOSS);
}

/** Whether the Hive shows this upgrade. Gold only comes from the Market. Pearls may still have to open it. */
export function isBeeUpgradeOpen(state: GameState, id: BeeUpgradeId): boolean {
  const { bee, currency, minWave = 1 } = BEE_UPGRADES[id];
  if (state.bestWave < minWave) return false;
  return areBeeUpgradesUnlocked(state) && state.bees[bee].unlocked && (currency !== 'gold' || isMarketUnlocked(state));
}

/** Wave that brings the next upgrade of a bee already there, or `null` once they are all known. */
export function getNextBeeUpgradeWave(state: GameState): number | null {
  const waves = BEE_UPGRADE_ORDER.flatMap((id) => {
    const { bee, minWave = 1 } = BEE_UPGRADES[id];
    return state.bees[bee].unlocked && minWave > state.bestWave ? [minWave] : [];
  });
  return waves.length > 0 ? Math.min(...waves) : null;
}

/** What the player owns of the currency of this upgrade. */
export function getBeeUpgradeFunds(state: GameState, id: BeeUpgradeId): number {
  return BEE_UPGRADES[id].currency === 'gold' ? state.gold : state.crops.apple;
}

export interface BulkBeeQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getBeeBulkQuote(state: GameState, id: BeeUpgradeId, mode: BuyMode): BulkBeeQuote {
  const { costs, maxLevel } = BEE_UPGRADES[id];
  const level = state.beeUpgrades[id];
  const remaining = maxLevel - level;
  if (remaining <= 0) return { count: 0, totalCost: 0, canAfford: false, maxed: true };

  const funds = getBeeUpgradeFunds(state, id);
  const costOf = (count: number) =>
    costs.slice(level, level + count).reduce((sum, cost) => sum + cost, 0);
  let count = Math.min(remaining, mode === '5' ? 5 : 1);
  if (mode === 'max') {
    while (count < remaining && costOf(count + 1) <= funds) count += 1;
  }
  const totalCost = costOf(count);
  return {
    count,
    totalCost,
    canAfford: isBeeUpgradeOpen(state, id) && getPearlLockPrice(state, id) === null && funds >= totalCost,
    maxed: false,
  };
}

/** Buys one level, five or as many as possible. Returns how many levels were bought. */
export function buyBeeUpgradeBulk(
  state: GameState,
  id: BeeUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getBeeBulkQuote(state, id, mode);
  if (!quote.canAfford) return 0;
  if (BEE_UPGRADES[id].currency === 'gold') state.gold -= quote.totalCost;
  else state.crops.apple -= quote.totalCost;
  state.beeUpgrades[id] += quote.count;
  events.push({ kind: 'bee_upgrade', id, level: state.beeUpgrades[id] });
  return quote.count;
}

export function hasAnyHiveAction(state: GameState): boolean {
  return BEE_UPGRADE_ORDER.some(
    (id) => getBeeBulkQuote(state, id, '1').canAfford || (isBeeUpgradeOpen(state, id) && canPayPearlLock(state, id)),
  );
}

export function toggleBeeDeployed(state: GameState, beeId: BeeId): boolean {
  if (!isHiveUnlocked(state) || !state.bees[beeId].unlocked) return false;
  state.bees[beeId].deployed = !state.bees[beeId].deployed;
  return state.bees[beeId].deployed;
}
