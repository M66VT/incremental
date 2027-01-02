/** What makes the player strong: the part of each mechanic, and what one more level brings. */
import {
  ACTIVE_ITEM_ORDER,
  FRENZY_YIELD_MULTIPLIER,
  GOLDEN_PLOT_YIELD_MULTIPLIER,
  PLOT_EXPANSION_ORDER,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_MAX_LEVEL,
} from '../../engine/config';
import {
  getAmberBonusPct,
  getAmberRipenSeconds,
  getBaseHarvestYield,
  getBeeActionInterval,
  getBeeDps,
  getBeeSweepChanceAtLevel,
  getBeeZealChance,
  getButterflyChance,
  getButterflyStockCapacity,
  getComboWindowSeconds,
  getConvoyForce,
  getConvoySupplies,
  getGlintStrikes,
  getLootMultiplier,
  getWorksSpeed,
  getComboStepPct,
  getComboYieldMultiplier,
  getCropSellPrice,
  getEstimatedBossDps,
  getFrenzyDamageAtLevel,
  getFrenzySeconds,
  getFrenzyTarget,
  getGiantChance,
  getGiantYieldMultiplierAtLevel,
  getGleanerDoubleChanceAtLevel,
  getGleanerLureChanceAtLevel,
  getGleanerShareAtLevel,
  getGoldenChance,
  getGoldenPlotCapacity,
  getGoldenYieldMultiplierAtLevel,
  getItemDurationSeconds,
  getMaxCombo,
  getMaxPearlCharges,
  getTalentChance,
  getMillDoubleChanceAtLevel,
  getMillSpeedMultiplier,
  getMillVatSizeAtLevel,
  getOfflineMaxSeconds,
  getPearlButterflyChance,
  getPearlLoadMultiplier,
  getRememberedLevels,
  getScytheSweepRadiusPx,
  getSecondWindShareAtLevel,
  getUnlockedPlotCount,
  getWaterSplashRatio,
  getWaterSurge,
  getWatererDropChanceAtLevel,
  getWatererSurge,
  getWetnessDecayPerSecond,
  getWheatPerFlourAtLevel,
  getWideCutChanceAtLevel,
  getXpMultiplier,
  isBeeActive,
  isHarvestComboUnlocked,
} from '../../engine/simulation';
import type { GameState, VillageBuildingId } from '../../engine/types';
import { MECHANICS, type MechanicId } from './mechanics';

export type PowerId = 'damage' | 'harvest' | 'water';
export const POWER_ORDER: readonly PowerId[] = ['damage', 'harvest', 'water'];

export type MetricId =
  | PowerId
  | 'plots'
  | 'reach'
  | 'frenzy'
  | 'combo'
  | 'reaper'
  | 'waterer'
  | 'gleaner'
  | 'xp'
  | 'amber'
  | 'memory'
  | 'butterfly'
  | 'pearlButterfly'
  | 'shelter'
  | 'items'
  | 'damp'
  | 'gold'
  | 'pearls'
  | 'talentChance'
  | 'absence'
  | 'convoy'
  | 'glint'
  | 'loot'
  | 'works'
  | 'mill';

export const METRIC_NAMES: Record<MetricId, string> = {
  damage: 'Dégâts',
  harvest: 'Récolte',
  water: 'Arrosage',
  plots: 'Cases',
  reach: 'Portée',
  frenzy: 'Frénésie',
  combo: 'Durée du Combo',
  reaper: 'Abeille Faucheuse',
  waterer: 'Abeille Arroseuse',
  gleaner: 'Abeille Glaneuse',
  xp: 'XP',
  amber: 'Ambre',
  memory: 'Niveaux gardés',
  butterfly: 'Papillons',
  pearlButterfly: 'Papillons à Perles',
  shelter: 'Abri à Papillons',
  items: 'Durée des objets',
  damp: 'Terre humide',
  gold: 'Or',
  pearls: 'Réserve de Perles',
  talentChance: 'Chance de trèfle',
  absence: 'Absence comptée',
  convoy: 'Convoi',
  glint: 'Éclats de la Route',
  loot: 'Matériaux rapportés',
  works: 'Chantiers',
  mill: 'Moulin',
};

/** Part of the highest combo that the player holds on average. */
const TYPICAL_COMBO_SHARE = 0.7;

/** Average yield of a reap next to a plain crop: giants, golden crops and golden plots together. */
function getLuckFactor(s: GameState): number {
  const giant = 1 + getGiantChance(s, isBeeActive(s, 'waterer')) * (getGiantYieldMultiplierAtLevel(s.millUpgrades.mill_giant) - 1);
  const golden = (tile?: number) => 1 + getGoldenChance(s, tile) * (getGoldenYieldMultiplierAtLevel(s.millUpgrades.mill_golden) - 1);
  const gilded = Math.min(1, getGoldenPlotCapacity(s) / getUnlockedPlotCount(s));
  // `copyAtBest` gilds the central plot
  const onPlot = golden(PLOT_EXPANSION_ORDER[0]) * GOLDEN_PLOT_YIELD_MULTIPLIER;
  return giant * ((1 - gilded) * golden() + gilded * onPlot);
}

const METRICS: Record<MetricId, (state: GameState) => number> = {
  damage: (s) => getEstimatedBossDps(s),
  harvest: (s) =>
    getBaseHarvestYield(s) *
    getLuckFactor(s) *
    getComboYieldMultiplier(isHarvestComboUnlocked(s) ? getMaxCombo(s) * TYPICAL_COMBO_SHARE : 1, getComboStepPct(s)),
  water: (s) => getWaterSurge(s) * (1 + getWaterSplashRatio(s)),
  plots: getUnlockedPlotCount,
  reach: (s) => getScytheSweepRadiusPx(s, 1) ** 2 * (1 + getWideCutChanceAtLevel(s.millUpgrades.mill_wide_cut)),
  // Bonus that Frenzies bring for each reap that charges them: longer harvests, at the pace of the damage
  frenzy: (s) =>
    isHarvestComboUnlocked(s) ? (getFrenzySeconds(s) * (FRENZY_YIELD_MULTIPLIER - 1) * getFrenzyDamageAtLevel(s.prestigeUpgrades.prestige_ardor)) / getFrenzyTarget(s) : 0,
  combo: (s) => getComboWindowSeconds(s) * (1 + getSecondWindShareAtLevel(s.prestigeUpgrades.prestige_second_wind)),
  reaper: (s) => getBeeDps(s) * (1 + getBeeSweepChanceAtLevel(s.millUpgrades.mill_bee)) * (1 + getBeeZealChance(s)),
  waterer: (s) => (getWatererSurge(s) * (1 + getBeeZealChance(s)) * (1 + getWatererDropChanceAtLevel(s.beeUpgrades.waterer_drop))) / (getBeeActionInterval(s, 'waterer') ?? Infinity),
  gleaner: (s) =>
    isBeeActive(s, 'gleaner')
      ? getGleanerShareAtLevel(s.beeUpgrades.gleaner_share) * (1 + getGleanerDoubleChanceAtLevel(s.beeUpgrades.gleaner_double))
      : 0,
  xp: getXpMultiplier,
  amber: (s) => (1 + getAmberBonusPct(s) / 100) / getAmberRipenSeconds(s),
  memory: (s) => 1 + getRememberedLevels(s),
  butterfly: getButterflyChance,
  pearlButterfly: (s) => (getPearlButterflyChance(s) + getGleanerLureChanceAtLevel(s.beeUpgrades.gleaner_lure)) * getPearlLoadMultiplier(s),
  shelter: getButterflyStockCapacity,
  items: (s) => getItemDurationSeconds(s, ACTIVE_ITEM_ORDER[0]),
  damp: (s) => 1 / getWetnessDecayPerSecond(s),
  gold: (s) => getCropSellPrice(s, 'apple'),
  pearls: getMaxPearlCharges,
  talentChance: getTalentChance,
  absence: getOfflineMaxSeconds,
  convoy: (s) => getConvoyForce(s) * getConvoySupplies(s),
  glint: getGlintStrikes,
  loot: getLootMultiplier,
  works: getWorksSpeed,
  mill: (s) =>
    (getMillSpeedMultiplier(s) * getMillVatSizeAtLevel(s.millUpgrades.mill_vat) * (1 + getMillDoubleChanceAtLevel(s.millUpgrades.mill_double))) /
    getWheatPerFlourAtLevel(s.millUpgrades.mill_saving),
};
const METRIC_IDS = Object.keys(METRICS) as MetricId[];

const TABLES = [
  'upgrades',
  'prestigeUpgrades',
  'shopUpgrades',
  'beeUpgrades',
  'millUpgrades',
  'barnUpgrades',
  'marketUpgrades',
  'talents',
] as const;

/** Spreads these levels over the copies of a building, founding on free lots those that are missing. */
function setVillageLevel(state: GameState, id: VillageBuildingId, total: number): void {
  let left = total;
  const { lots } = state.village;
  for (const lot of [...lots.filter(({ building }) => building === id), ...lots.filter(({ building }) => !building)]) {
    if (left <= 0 && lot.building !== id) return;
    lot.level = Math.min(VILLAGE_MAX_LEVEL, left);
    lot.building = lot.level > 0 ? id : null;
    left -= lot.level;
  }
}

function setLevel(state: GameState, id: string, level: number): void {
  const building = VILLAGE_BUILDING_ORDER.find((kind) => kind === id);
  if (building) setVillageLevel(state, building, level);
  for (const table of TABLES) {
    const levels: Record<string, number> = state[table];
    if (id in levels) levels[id] = level;
  }
}

/** Ids that no longer exist, as in old logs, are left out. */
export function setLevels(state: GameState, levels: Iterable<readonly [string, number]>): void {
  for (const [id, level] of levels) setLevel(state, id, level);
}

/** Copy to try levels on: nothing temporary running, and the Bench at its best, whenever the last Prestige was. */
export function copyAtBest(state: GameState, best: ReadonlyMap<string, number>): GameState {
  const copy: GameState = {
    ...state,
    itemActiveTimers: { wide_scythe: 0, sun_hourglass: 0, giant_dew: 0, royal_nectar: 0 },
    frenzyTimer: 0,
    goldenPlots: [PLOT_EXPANSION_ORDER[0]],
    upgrades: { ...state.upgrades },
    prestigeUpgrades: { ...state.prestigeUpgrades },
    shopUpgrades: { ...state.shopUpgrades },
    beeUpgrades: { ...state.beeUpgrades },
    millUpgrades: { ...state.millUpgrades },
    barnUpgrades: { ...state.barnUpgrades },
    marketUpgrades: { ...state.marketUpgrades },
    talents: { ...state.talents },
    village: { ...state.village, lots: state.village.lots.map((lot) => ({ ...lot })) },
  };
  setLevels(copy, best);
  return copy;
}

/** Mechanics, then what makes the player stronger without any upgrade to buy. */
export type PowerSourceId = MechanicId | 'glow' | 'trophies';

interface PowerSource {
  id: PowerSourceId;
  name: string;
  /** Takes away from the state all that this source gave. */
  remove: (state: GameState) => void;
}

export const POWER_SOURCES: readonly PowerSource[] = [
  ...MECHANICS.map(({ id, name, upgrades }) => ({
    id,
    name,
    remove: (state: GameState) => {
      for (const upgrade of upgrades) setLevel(state, upgrade, 0);
    },
  })),
  {
    id: 'glow',
    name: 'Aura d’Ambre',
    remove: (state) => {
      state.totalAmber = 0;
    },
  },
  {
    id: 'trophies',
    name: 'Étoiles et Couronne',
    remove: (state) => {
      state.bossStars = {};
      state.defeatedBosses = state.defeatedBosses.filter((id) => id !== 'amber_dragon');
    },
  },
];

export type PowerFactors = Record<PowerId, Partial<Record<PowerSourceId, number>>>;

/** By how much each source multiplies each kind of power, compared with never improving it. */
export function getPowerFactors(state: GameState, best: ReadonlyMap<string, number>): PowerFactors {
  const factors: PowerFactors = { damage: {}, harvest: {}, water: {} };
  const full = copyAtBest(state, best);
  for (const { id, remove } of POWER_SOURCES) {
    const without = copyAtBest(state, best);
    remove(without);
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
