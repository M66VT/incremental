/** What makes the player strong: the part of each mechanic, and what one more level brings. */
import {
  getBaseHarvestYield,
  getBeeActionInterval,
  getBeeDps,
  getBeeSweepChanceAtLevel,
  getButterflyChance,
  getComboYieldMultiplier,
  getCropSellPrice,
  getEstimatedBossDps,
  getGiantChance,
  getGiantYieldMultiplierAtLevel,
  getMillAmberBonusPct,
  getMillDoubleChanceAtLevel,
  getMillSpeedMultiplier,
  getScytheSweepRadiusPx,
  getUnlockedPlotCount,
  getWaterSplashRatio,
  getWaterSurge,
  getWatererSurge,
  getWheatPerFlourAtLevel,
  getWideCutChanceAtLevel,
  getXpMultiplier,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { MECHANICS, type MechanicId } from './mechanics';

export type PowerId = 'damage' | 'harvest' | 'water';
export const POWER_ORDER: readonly PowerId[] = ['damage', 'harvest', 'water'];

export type MetricId =
  | PowerId
  | 'plots'
  | 'reach'
  | 'reaper'
  | 'waterer'
  | 'xp'
  | 'amber'
  | 'butterfly'
  | 'gold'
  | 'mill';

export const METRIC_NAMES: Record<MetricId, string> = {
  damage: 'Dégâts',
  harvest: 'Récolte',
  water: 'Arrosage',
  plots: 'Cases',
  reach: 'Portée',
  reaper: 'Abeille Faucheuse',
  waterer: 'Abeille Arroseuse',
  xp: 'XP',
  amber: 'Ambre',
  butterfly: 'Papillons',
  gold: 'Or',
  mill: 'Moulin',
};

const TYPICAL_COMBO = 5;

const METRICS: Record<MetricId, (state: GameState) => number> = {
  damage: (s) => getEstimatedBossDps(s),
  harvest: (s) =>
    getBaseHarvestYield(s) *
    (1 + getGiantChance(s) * (getGiantYieldMultiplierAtLevel(s.millUpgrades.mill_giant) - 1)) *
    getComboYieldMultiplier(TYPICAL_COMBO, s.prestigeUpgrades.prestige_combo),
  water: (s) => getWaterSurge(s) * (1 + getWaterSplashRatio(s)),
  plots: getUnlockedPlotCount,
  reach: (s) => getScytheSweepRadiusPx(s, 1) ** 2 * (1 + getWideCutChanceAtLevel(s.upgrades.wide_cut)),
  reaper: (s) => getBeeDps(s) * (1 + getBeeSweepChanceAtLevel(s.millUpgrades.mill_bee)),
  waterer: (s) => getWatererSurge(s) / (getBeeActionInterval(s, 'waterer') ?? Infinity),
  xp: getXpMultiplier,
  amber: (s) => 1 + getMillAmberBonusPct(s.millUpgrades.mill_amber) / 100,
  butterfly: getButterflyChance,
  gold: (s) => getCropSellPrice(s, 'apple'),
  mill: (s) =>
    (getMillSpeedMultiplier(s) * (1 + getMillDoubleChanceAtLevel(s.millUpgrades.mill_double))) /
    getWheatPerFlourAtLevel(s.millUpgrades.mill_saving),
};
const METRIC_IDS = Object.keys(METRICS) as MetricId[];

const TABLES = [
  'upgrades',
  'prestigeUpgrades',
  'shopUpgrades',
  'beeUpgrades',
  'millUpgrades',
] as const;

function setLevel(state: GameState, id: string, level: number): void {
  for (const table of TABLES) {
    const levels: Record<string, number> = state[table];
    if (id in levels) levels[id] = level;
  }
}

export function setLevels(state: GameState, levels: Iterable<readonly [string, number]>): void {
  for (const [id, level] of levels) setLevel(state, id, level);
}

/** Copy to try levels on: no item running, and the Bench at its best, whenever the last Prestige was. */
export function copyAtBest(state: GameState, best: ReadonlyMap<string, number>): GameState {
  const copy: GameState = {
    ...state,
    itemActiveTimers: { wide_scythe: 0, sun_hourglass: 0, giant_dew: 0, royal_nectar: 0 },
    upgrades: { ...state.upgrades },
    prestigeUpgrades: { ...state.prestigeUpgrades },
    shopUpgrades: { ...state.shopUpgrades },
    beeUpgrades: { ...state.beeUpgrades },
    millUpgrades: { ...state.millUpgrades },
  };
  setLevels(copy, best);
  return copy;
}

export type PowerFactors = Record<PowerId, Partial<Record<MechanicId, number>>>;

/** By how much each mechanic multiplies each kind of power, compared with never improving it. */
export function getPowerFactors(state: GameState, best: ReadonlyMap<string, number>): PowerFactors {
  const factors: PowerFactors = { damage: {}, harvest: {}, water: {} };
  const full = copyAtBest(state, best);
  for (const { id, upgrades } of MECHANICS) {
    const without = copyAtBest(state, best);
    for (const upgrade of upgrades) setLevel(without, upgrade, 0);
    for (const power of POWER_ORDER) {
      const factor = METRICS[power](full) / METRICS[power](without);
      if (factor > 1.001) factors[power][id] = Number(factor.toFixed(3));
    }
  }
  return factors;
}

export interface LevelGain {
  metric: MetricId;
  pct: number;
}

/** What the next level improves the most, or `null` when none of the metrics sees it. */
export function getLevelGain(state: GameState, id: string, level: number): LevelGain | null {
  setLevel(state, id, level);
  const before = METRIC_IDS.map((metric) => METRICS[metric](state));
  setLevel(state, id, level + 1);
  let gain: LevelGain | null = null;
  METRIC_IDS.forEach((metric, i) => {
    const pct = before[i] > 0 ? (METRICS[metric](state) / before[i] - 1) * 100 : 0;
    if (pct > 0.01 && pct > (gain?.pct ?? 0)) gain = { metric, pct: Number(pct.toFixed(2)) };
  });
  setLevel(state, id, level);
  return gain;
}
