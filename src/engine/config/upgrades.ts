/** Bench, Prestige and Shop upgrade tables. */
import type { BeeId, BeeUpgradeId, CropId, PrestigeUpgradeId, ShopUpgradeId, UpgradeCost, UpgradeId } from '../types';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  /** What the numbers of the row stand for. Left out when the name already says it. */
  effect?: string;
  minRunLevel: number;
  requiresSatchel?: boolean; // Hidden until Butterflies exist (Copper Fox)
  requiresCrop?: CropId; // Hidden until the first one is harvested
  requiresCombo?: boolean; // Hidden until the Boar opens the harvest Combo
  requiresCrit?: boolean; // Hidden until hits can be critical
  maxLevel: number;
  costs: UpgradeCost[];
}

type LaterCrop = Exclude<CropId, 'wheat' | 'apple'>;

/**
 * Price of the first and last level that each crop after the Apple pays for. The first is within
 * reach when the crop arrives, the last sets how long its Bench lasts.
 */
export const CROP_PRICES: Record<LaterCrop, { first: number; last: number }> = {
  berry: { first: 150, last: 25_000 },
  pumpkin: { first: 200, last: 35_000 },
  grape: { first: 250, last: 50_000 },
  mushroom: { first: 300, last: 70_000 },
  lotus: { first: 400, last: 100_000 },
};

/** Apple prices of the secondary upgrades end here: a goal in itself, a week into the game. */
const APPLE_SUMMIT = 30_000;

/** Prices rising by `ratio`, always by at least 1. */
function rising(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(Math.max(i > 0 ? out[i - 1] + 1 : 1, Math.round(base * Math.pow(ratio, i))));
  }
  return out;
}

/** From the first price to the last one, by an even ratio. */
function climb(count: number, first: number, last: number): number[] {
  return rising(count, first, Math.pow(last / first, 1 / (count - 1)));
}

function cropCosts(crop: CropId, count: number, base: number, ratio: number): UpgradeCost[] {
  return rising(count, base, ratio).map((amount) => ({ crop, amount }));
}

/** From the first price to the last one. */
function appleClimb(count: number, first: number, last = APPLE_SUMMIT): UpgradeCost[] {
  return climb(count, first, last).map((amount) => ({ crop: 'apple', amount }));
}

/** One series paid with a later crop, over the whole time this crop lasts. */
function series(crop: LaterCrop, count: number, share = 1): UpgradeCost[] {
  const { first, last } = CROP_PRICES[crop];
  return cropCosts(crop, count, first * share, Math.pow(last / first, 1 / (count - 1)));
}

/** A core upgrade taken over by a later crop. */
function laterRow(
  id: UpgradeId,
  name: string,
  crop: LaterCrop | 'apple',
  minRunLevel: number,
  costs: UpgradeCost[],
  effect?: string,
): UpgradeConfig {
  return { id, name, effect, minRunLevel, requiresCrop: crop, maxLevel: costs.length, costs };
}

/** Eight cheap levels keep the start lively, then the price climbs fast. */
const SCYTHE_COSTS: UpgradeCost[] = [
  4, 6, 10, 22, 32, 45, 60, 90, 180, 380, 700, 1200, 1900, 2900, 4500,
].map((amount) => ({ crop: 'wheat', amount }));

/**
 * Bench upgrades, reset by each Prestige. Damage, watering and harvest pass from one place to the
 * next as crops follow each other: the crops missing from a family below are those during which the
 * Mill or the Market sells that strength instead. Each crop has its own row, opened by a Run Level.
 * The other upgrades spread over several crops.
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 15, // 1 -> 23 damage; the thumb reaches further at 8 and 15
    costs: SCYTHE_COSTS,
  },
  // The next rows multiply the first one: x1.3 / lvl. Apple to Berry: Mill. Pumpkin: Market. Mushroom: Mill
  scythe_apple: laterRow('scythe_apple', 'Dégâts de Faux II', 'apple', 30, appleClimb(10, 150, 20_000)),
  scythe_berry: laterRow('scythe_berry', 'Dégâts de Faux III', 'berry', 50, series('berry', 10)),
  scythe_grape: laterRow('scythe_grape', 'Dégâts de Faux IV', 'grape', 85, series('grape', 10)),
  scythe_lotus: laterRow('scythe_lotus', 'Dégâts de Faux V', 'lotus', 130, series('lotus', 10)),
  water_power: {
    id: 'water_power',
    name: 'Arrosage',
    effect: 'effet de l’arrosage',
    minRunLevel: 1,
    maxLevel: 15, // +14% / lvl, in every row
    costs: cropCosts('wheat', 15, 9, 1.27),
  },
  water_apple: laterRow('water_apple', 'Arrosage II', 'apple', 35, appleClimb(5, 25, 6000), 'effet de l’arrosage'),
  water_berry: laterRow('water_berry', 'Arrosage III', 'berry', 48, series('berry', 8, 1.6), 'effet de l’arrosage'),
  water_grape: laterRow('water_grape', 'Arrosage IV', 'grape', 80, series('grape', 8, 1.6), 'effet de l’arrosage'),
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 15, // +11% / lvl, then +2% in the next rows
    costs: cropCosts('wheat', 15, 18, 1.33),
  },
  // Apple: Talents. Berry: Market. Grape: Mill
  harvest_pumpkin: laterRow('harvest_pumpkin', 'Quantité récoltée II', 'pumpkin', 65, series('pumpkin', 10, 1.3)),
  harvest_mushroom: laterRow('harvest_mushroom', 'Quantité récoltée III', 'mushroom', 105, series('mushroom', 10, 1.3)),
  harvest_lotus: laterRow('harvest_lotus', 'Quantité récoltée IV', 'lotus', 125, series('lotus', 10, 1.3)),
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    effect: 'chance par culture',
    minRunLevel: 10,
    maxLevel: 15, // +0.7% / lvl -> +10.5% (works right from 1 plot!)
    costs: [...cropCosts('wheat', 9, 28, 1.6), ...appleClimb(6, 500)],
  },
  butterfly_chance: {
    id: 'butterfly_chance',
    name: 'Chance de Papillon',
    minRunLevel: 10,
    requiresSatchel: true,
    maxLevel: 24, // +0.045% / lvl -> +1.1% per harvested crop
    costs: [
      ...cropCosts('wheat', 8, 70, 1.9),
      ...appleClimb(8, 60),
      ...series('berry', 4, 2),
      ...series('pumpkin', 4, 2),
    ],
  },
  combo_window: {
    id: 'combo_window',
    name: 'Élan',
    effect: 'durée du Combo',
    minRunLevel: 15,
    requiresCombo: true,
    maxLevel: 15, // +10% / lvl -> +150% (2.4s -> 6s): a Combo outlives the 3 to 4s it takes the field to grow back
    costs: [...cropCosts('wheat', 9, 34, 1.6), ...appleClimb(3, 5000), ...series('berry', 3, 2)],
  },
  apple_xp: {
    id: 'apple_xp',
    name: 'Gain d’XP',
    minRunLevel: 20,
    requiresCrop: 'apple',
    maxLevel: 20, // +5% / lvl -> +100% (multiplies the Prestige bonus)
    costs: [...appleClimb(10, 20), ...series('berry', 5, 2), ...series('pumpkin', 5, 2)],
  },
  crit_chance: {
    id: 'crit_chance',
    name: 'Coup Critique',
    effect: 'chance de critique',
    minRunLevel: 22,
    maxLevel: 10, // +2% / lvl -> +20%. Wheat: still worth harvesting once the first Scythe row is finished
    costs: climb(10, 120, 3000).map((amount) => ({ crop: 'wheat', amount })),
  },
  crit_power: {
    id: 'crit_power',
    name: 'Puissance Critique',
    effect: 'dégâts critiques',
    minRunLevel: 28,
    requiresCrop: 'apple',
    requiresCrit: true,
    maxLevel: 10, // +0.15 / lvl -> +1.5
    costs: [...appleClimb(5, 200, 3000), ...series('berry', 5, 2)],
  },
  relentless: {
    id: 'relentless',
    name: 'Acharnement',
    effect: 'dégâts max. sur la même cible',
    minRunLevel: 25,
    requiresCrop: 'apple',
    maxLevel: 15, // +1% damage per hit on the same target, up to +1% / lvl -> +15%
    costs: [...appleClimb(5, 300), ...series('berry', 5, 2), ...series('grape', 5, 2)],
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    effect: 'de l’eau aux cases voisines',
    minRunLevel: 30,
    requiresCrop: 'apple',
    maxLevel: 15, // +2% / lvl -> 30% (splashes orthogonal neighbor plots)
    costs: [...appleClimb(12, 60), ...series('berry', 3, 2)],
  },
};

/** Rows of the same upgrade, one per crop, from the first to the last. */
export const BENCH_FAMILIES = {
  scythe_damage: ['scythe_damage', 'scythe_apple', 'scythe_berry', 'scythe_grape', 'scythe_lotus'],
  water_power: ['water_power', 'water_apple', 'water_berry', 'water_grape'],
  harvest_yield: ['harvest_yield', 'harvest_pumpkin', 'harvest_mushroom', 'harvest_lotus'],
} as const satisfies Partial<Record<UpgradeId, readonly UpgradeId[]>>;
export type BenchFamilyId = keyof typeof BENCH_FAMILIES;
export const BENCH_FAMILY_ORDER = Object.keys(BENCH_FAMILIES) as BenchFamilyId[];

export const UPGRADE_ORDER: readonly UpgradeId[] = [
  ...BENCH_FAMILIES.scythe_damage,
  ...BENCH_FAMILIES.water_power,
  ...BENCH_FAMILIES.harvest_yield,
  'giant_chance',
  'butterfly_chance',
  'combo_window',
  'crit_chance',
  'crit_power',
  'apple_xp',
  'relentless',
  'water_splash',
];

export type PrestigeTier = 1 | 2 | 3 | 4 | 5;

export interface PrestigeUpgradeConfig {
  id: PrestigeUpgradeId;
  tier: PrestigeTier;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Amber (permanent Prestige currency)
}

/** Permanent upgrades. Each tier opens with a Boss. */
export const PRESTIGE_UPGRADES: Record<PrestigeUpgradeId, PrestigeUpgradeConfig> = {
  prestige_damage: {
    id: 'prestige_damage',
    tier: 1,
    name: 'Dégâts de Faux',
    maxLevel: 100, // x1.15 / lvl
    costs: rising(100, 5, 1.55),
  },
  prestige_yield: {
    id: 'prestige_yield',
    tier: 1,
    name: 'Récolte',
    maxLevel: 100, // x1.12 / lvl
    costs: rising(100, 5, 1.55),
  },
  prestige_water: {
    id: 'prestige_water',
    tier: 1,
    name: 'Puissance d’arrosage',
    maxLevel: 15, // +15% / lvl -> +225%
    costs: rising(15, 4, 1.6),
  },
  prestige_xp: {
    id: 'prestige_xp',
    tier: 1,
    name: 'Gain d’XP',
    maxLevel: 20, // +10% / lvl -> +200%
    costs: rising(20, 4, 1.7),
  },
  prestige_giant: {
    id: 'prestige_giant',
    tier: 1,
    name: 'Culture Géante',
    maxLevel: 10, // +2% / lvl -> +20%
    costs: rising(10, 8, 1.7),
  },
  prestige_combo: {
    id: 'prestige_combo',
    tier: 1,
    name: 'Combo de Récolte',
    maxLevel: 10, // +0.4% yield per step / lvl -> 2% to 6%
    costs: rising(10, 6, 1.7),
  },
  prestige_memory: {
    id: 'prestige_memory',
    tier: 2,
    name: 'Mémoire des outils',
    maxLevel: 10, // 3 Bench levels kept through a Prestige / lvl
    costs: rising(10, 1500, 2.6),
  },
  prestige_sweep: {
    id: 'prestige_sweep',
    tier: 2,
    name: 'Portée de la Faux',
    maxLevel: 10, // +5% / lvl -> +50% thumb reach
    costs: rising(10, 900, 2.2),
  },
  prestige_splash: {
    id: 'prestige_splash',
    tier: 2,
    name: 'Éclaboussure d’eau',
    maxLevel: 10, // +2% / lvl -> +20%
    costs: rising(10, 900, 2),
  },
  prestige_butterfly: {
    id: 'prestige_butterfly',
    tier: 2,
    name: 'Chance de Papillon',
    maxLevel: 20, // +0.2% / lvl -> +4%
    costs: rising(20, 1200, 2),
  },
  prestige_golden: {
    id: 'prestige_golden',
    tier: 3,
    name: 'Cultures dorées',
    maxLevel: 20, // +0.3% / lvl -> +6%
    costs: rising(20, 2e6, 1.9),
  },
  prestige_frenzy: {
    id: 'prestige_frenzy',
    tier: 3,
    name: 'Longue Frénésie',
    maxLevel: 10, // +0.6s / lvl -> +6s
    costs: rising(10, 2e6, 2.6),
  },
  prestige_combo_time: {
    id: 'prestige_combo_time',
    tier: 3,
    name: 'Combo tenace',
    maxLevel: 10, // +0.15s / lvl -> 2.4s to 3.9s
    costs: rising(10, 2.5e6, 3),
  },
  prestige_combo_cap: {
    id: 'prestige_combo_cap',
    tier: 3,
    name: 'Grand Combo',
    maxLevel: 15, // one more step / lvl -> 10 to 25
    costs: rising(15, 3e6, 2.4),
  },
  prestige_second_wind: {
    id: 'prestige_second_wind',
    tier: 3,
    name: 'Second souffle',
    maxLevel: 10, // a lost combo keeps 5% / lvl -> half of it
    costs: rising(10, 4e6, 3.2),
  },
  prestige_ardor: {
    id: 'prestige_ardor',
    tier: 3,
    name: 'Frénésie ardente',
    maxLevel: 10, // +0.2 / lvl -> x3 to x5 damage
    costs: rising(10, 4e6, 3.8),
  },
  prestige_nacre: {
    id: 'prestige_nacre',
    tier: 3,
    name: 'Ailes de nacre',
    maxLevel: 10, // +0.015% / lvl -> +0.15% chance of a Butterfly with Pearls
    costs: rising(10, 5e6, 3.8),
  },
  prestige_bee: {
    id: 'prestige_bee',
    tier: 4,
    name: 'Force des Abeilles',
    maxLevel: 20, // +20% / lvl -> +400%
    costs: rising(20, 5e8, 2),
  },
  prestige_amber: {
    id: 'prestige_amber',
    tier: 4,
    name: 'Ambre pur',
    maxLevel: 20, // +5% / lvl -> +100% Amber
    costs: rising(20, 8e8, 2),
  },
  prestige_spring: {
    id: 'prestige_spring',
    tier: 4,
    name: 'Source profonde',
    maxLevel: 20, // +10% / lvl -> watering x3
    costs: rising(20, 6e8, 2),
  },
  prestige_long_memory: {
    id: 'prestige_long_memory',
    tier: 4,
    name: 'Mémoire longue',
    maxLevel: 10, // 3 more Bench levels kept / lvl
    costs: rising(10, 1e9, 3),
  },
  prestige_zeal: {
    id: 'prestige_zeal',
    tier: 4,
    name: 'Zèle des Abeilles',
    maxLevel: 10, // +3% / lvl -> 30% chance to act twice
    costs: rising(10, 2e9, 3.2),
  },
  prestige_golden_plot: {
    id: 'prestige_golden_plot',
    tier: 5,
    name: 'Parcelle dorée',
    maxLevel: 6, // 3 -> 9 golden plots
    costs: rising(6, 4e12, 3),
  },
};

export const PRESTIGE_UPGRADE_ORDER: readonly PrestigeUpgradeId[] = [
  'prestige_damage',
  'prestige_yield',
  'prestige_water',
  'prestige_xp',
  'prestige_giant',
  'prestige_combo',
  'prestige_memory',
  'prestige_sweep',
  'prestige_splash',
  'prestige_butterfly',
  'prestige_golden',
  'prestige_frenzy',
  'prestige_ardor',
  'prestige_combo_time',
  'prestige_combo_cap',
  'prestige_second_wind',
  'prestige_nacre',
  'prestige_bee',
  'prestige_zeal',
  'prestige_spring',
  'prestige_long_memory',
  'prestige_amber',
  'prestige_golden_plot',
];

export const PRESTIGE_TIERS: readonly PrestigeTier[] = [1, 2, 3, 4, 5];

export function getPrestigeTierUpgrades(tier: PrestigeTier): PrestigeUpgradeId[] {
  return PRESTIGE_UPGRADE_ORDER.filter((id) => PRESTIGE_UPGRADES[id].tier === tier);
}

export interface ShopUpgradeConfig {
  id: ShopUpgradeId;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Perles de Rosée (permanent F2P / pay-to-fast currency)
}

/** Ten levels and no more: a boost on the side, not a steady source of strength. */
const SHOP_COSTS: number[] = [2, 3, 5, 8, 12, 18, 25, 35, 50, 70];

/** Dew Shop: everything can be earned by playing, and nothing is lost on Prestige. */
export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopUpgradeConfig> = {
  shop_damage: {
    id: 'shop_damage',
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200%
    costs: SHOP_COSTS,
  },
  shop_water: {
    id: 'shop_water',
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +25% / lvl -> +250%
    costs: SHOP_COSTS,
  },
  shop_gold: {
    id: 'shop_gold',
    name: 'Prix de vente',
    maxLevel: 10, // +10% / lvl -> +100% Gold
    costs: SHOP_COSTS,
  },
  shop_capacity: {
    id: 'shop_capacity',
    name: 'Réserve de Rosée',
    maxLevel: 9, // 1 -> 10 charges stored
    costs: [3, 6, 12, 24, 45, 80, 130, 200, 300],
  },
  shop_talent: {
    id: 'shop_talent',
    name: 'Chance de trèfle',
    maxLevel: 8, // 1% -> 5% per emptied vial, before the Mill and the Village
    costs: [20, 60, 150, 350, 700, 1200, 2000, 3000],
  },
};

export const SHOP_UPGRADE_ORDER: readonly ShopUpgradeId[] = [
  'shop_damage',
  'shop_water',
  'shop_gold',
  'shop_capacity',
  'shop_talent',
];

export interface BeeUpgradeConfig {
  id: BeeUpgradeId;
  bee: BeeId;
  name: string;
  /** What the numbers of the row stand for. Left out when the name already says it. */
  effect?: string;
  minWave?: number; // Hidden until the player has reached this wave, in any cycle
  maxLevel: number;
  currency: 'apple' | 'gold';
  costs: number[];
}

/** Bee upgrades: permanent, sold at the Hive. Apples first, then Gold once the Market is open. */
export const BEE_UPGRADES: Record<BeeUpgradeId, BeeUpgradeConfig> = {
  bee_vigor: {
    id: 'bee_vigor',
    bee: 'reaper',
    name: 'Vigueur des Abeilles',
    maxLevel: 20, // +5% / lvl -> every bee twice as strong
    currency: 'apple',
    costs: climb(20, 1000, 300_000),
  },
  bee_damage: {
    id: 'bee_damage',
    bee: 'reaper',
    name: 'Dégâts',
    maxLevel: 20, // +10% / lvl -> 50% to 250% of the Scythe damage
    currency: 'gold',
    costs: climb(20, 5000, 5e8),
  },
  bee_speed: {
    id: 'bee_speed',
    bee: 'reaper',
    name: 'Cadence',
    maxLevel: 15, // one hit every 1s to 0.5s
    currency: 'gold',
    costs: climb(15, 10_000, 3e8),
  },
  waterer_power: {
    id: 'waterer_power',
    bee: 'waterer',
    name: 'Arrosage',
    maxLevel: 15, // +4% / lvl -> 20% to 80% of the player's watering
    currency: 'gold',
    costs: climb(15, 10_000, 3e8),
  },
  waterer_speed: {
    id: 'waterer_speed',
    bee: 'waterer',
    name: 'Cadence d’arrosage',
    maxLevel: 15, // one watering every 5s to 0.8s
    currency: 'gold',
    costs: climb(15, 12_000, 3e8),
  },
  gleaner_share: {
    id: 'gleaner_share',
    bee: 'gleaner',
    name: 'Glanage',
    maxLevel: 20, // +4.5% / lvl -> 10% to 100%
    currency: 'gold',
    costs: climb(20, 500_000, 8e8),
  },
  queen_power: {
    id: 'queen_power',
    bee: 'queen',
    name: 'Gelée royale',
    maxLevel: 20, // +15% / lvl -> every bee up to four times stronger
    currency: 'gold',
    costs: climb(20, 1e7, 1.2e9),
  },
  // From here on, one every five waves: each bee learns something of its own
  waterer_drop: {
    id: 'waterer_drop',
    bee: 'waterer',
    name: 'Grosse goutte',
    effect: 'd’arroser une deuxième case',
    minWave: 45,
    maxLevel: 10, // +6% / lvl -> 60% chance to water a second plot
    currency: 'gold',
    costs: climb(10, 5e6, 3e8),
  },
  gleaner_double: {
    id: 'gleaner_double',
    bee: 'gleaner',
    name: 'Double glanage',
    effect: 'de glaner deux fois',
    minWave: 50,
    maxLevel: 10, // +5% / lvl -> 50%
    currency: 'gold',
    costs: climb(10, 1e7, 4.5e8),
  },
  bee_crit: {
    id: 'bee_crit',
    bee: 'reaper',
    name: 'Dard critique',
    effect: 'critiques de la Faucheuse',
    minWave: 55,
    maxLevel: 10, // +3% / lvl -> +30% critical chance
    currency: 'gold',
    costs: climb(10, 2e7, 6e8),
  },
  waterer_dew: {
    id: 'waterer_dew',
    bee: 'waterer',
    name: 'Rosée fertile',
    effect: 'Géantes là où elle arrose',
    minWave: 60,
    maxLevel: 10, // +1% / lvl -> +10%
    currency: 'gold',
    costs: climb(10, 4e7, 8e8),
  },
  gleaner_lure: {
    id: 'gleaner_lure',
    bee: 'gleaner',
    name: 'Attire-Papillons',
    effect: 'Papillons à Perles, récoltes des Abeilles',
    minWave: 65,
    maxLevel: 10, // +0.015% / lvl -> +0.15%
    currency: 'gold',
    costs: climb(10, 7e7, 1e9),
  },
  queen_swarm: {
    id: 'queen_swarm',
    bee: 'queen',
    name: 'Essaim royal',
    effect: 'cadence de toutes les Abeilles',
    minWave: 70,
    maxLevel: 10, // +4% / lvl -> 40% faster
    currency: 'gold',
    costs: climb(10, 1e8, 1.4e9),
  },
};

export const BEE_UPGRADE_ORDER: readonly BeeUpgradeId[] = [
  'bee_vigor',
  'bee_damage',
  'bee_speed',
  'waterer_power',
  'waterer_speed',
  'gleaner_share',
  'queen_power',
  'waterer_drop',
  'gleaner_double',
  'bee_crit',
  'waterer_dew',
  'gleaner_lure',
  'queen_swarm',
];
