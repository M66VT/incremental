/** Bench, Prestige and Shop upgrade tables. */
import type { BeeId, BeeUpgradeId, CropId, PrestigeUpgradeId, ShopUpgradeId, UpgradeCost, UpgradeId } from '../types';
import { CROP_ORDER } from './field';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  /** What the numbers of the row stand for. Left out when the name already says it. */
  effect?: string;
  minRunLevel: number; // Steps of 5: each new upgrade takes the next one. The bees slip in between
  requiresSatchel?: boolean; // Hidden until Butterflies exist (Copper Fox)
  requiresApples?: boolean; // Hidden until the first Apple is harvested
  requiresCrit?: boolean; // Hidden until the Mill unlocks Critical Hits
  requiresCombo?: boolean; // Hidden until the Boar opens the harvest Combo
  requiresWaterer?: boolean; // Hidden until the Waterer Bee joins the Hive (Golden Crow)
  requiresMarket?: boolean; // Hidden until the Market opens (Merchant Badger)
  maxLevel: number;
  costs: UpgradeCost[];
}

/**
 * Price of the first and last Scythe level of each crop after the Apple; every core upgrade follows
 * it. The first is within reach when the crop arrives, the last sets how long its Bench lasts.
 */
export const CROP_PRICES: Record<Exclude<CropId, 'wheat' | 'apple'>, { first: number; last: number }> = {
  berry: { first: 400, last: 1e9 },
  pumpkin: { first: 4e6, last: 5e10 },
  grape: { first: 2e9, last: 1.2e14 },
  mushroom: { first: 2e12, last: 2.6e16 },
  lotus: { first: 1e15, last: 6e18 },
};

/** Most Apple upgrades end on this price: a goal in itself, a week into the game. */
const APPLE_SUMMIT = 1e6;
const APPLE_PRICE_GROWTH = 1.3; // From one level to the next of a core upgrade

/** Prices rising by `ratio`, always by at least 1. */
function rising(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(Math.max(i > 0 ? out[i - 1] + 1 : 1, Math.round(base * Math.pow(ratio, i))));
  }
  return out;
}

function cropCosts(crop: CropId, count: number, base: number, ratio: number): UpgradeCost[] {
  return rising(count, base, ratio).map((amount) => ({ crop, amount }));
}

function dualCosts(
  crop: CropId,
  count: number,
  cropBase: number,
  cropRatio: number,
  goldBase: number,
  goldRatio: number,
): UpgradeCost[] {
  const gold = rising(count, goldBase, goldRatio);
  return cropCosts(crop, count, cropBase, cropRatio).map((cost, i) => ({ ...cost, gold: gold[i] }));
}

/** Core upgrades: many small steps, always dearer by the same factor. */
function appleSteps(count: number, first: number): UpgradeCost[] {
  return cropCosts('apple', count, first, APPLE_PRICE_GROWTH);
}

/** Other Apple upgrades: from their first price to the summit. */
function appleClimb(count: number, first: number): UpgradeCost[] {
  return cropCosts('apple', count, first, Math.pow(APPLE_SUMMIT / first, 1 / (count - 1)));
}

/** The core upgrades go on for the whole game: `perCrop` more levels with each crop after the Apple. */
function laterCrops(perCrop: number, share: number): UpgradeCost[] {
  return CROP_ORDER.flatMap((crop) => {
    if (crop === 'wheat' || crop === 'apple') return [];
    const { first, last } = CROP_PRICES[crop];
    return cropCosts(crop, perCrop, first * share, Math.pow(last / first, 1 / (perCrop - 1)));
  });
}

/** Eight cheap levels keep the start lively, then the price climbs fast. */
const SCYTHE_COSTS: UpgradeCost[] = [
  4, 6, 10, 22, 32, 45, 60, 90, 180, 380, 700, 1200, 1900, 2900, 4500,
].map((amount) => ({ crop: 'wheat', amount }));

export const WHEAT_LEVELS = 15; // Of each core upgrade, before the next crops take over

/** Apple levels of the core upgrades: `steps` is the strength they add up to, counted in levels of the other crops. */
export const APPLE_LEVELS = {
  scythe_damage: { levels: 40, steps: 15 },
  water_power: { levels: 25, steps: 5 },
  harvest_yield: { levels: 27, steps: 10 },
} as const;

/**
 * Bench upgrades, reset by each Prestige:
 * - 3 core upgrades that go on with every crop: Scythe, Watering, Harvest
 * - Wheat upgrades at Run Levels 10 and 15, Apple ones at Run Levels 20 to 45
 * - 2 dual-cost upgrades (Crop + Gold), once the Market is open
 * - Later Apple upgrades at Run Levels 50 and 55
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 130, // 1 -> 23 damage with Wheat, +8.7% per Apple level, then +25%; the thumb reaches further at 8 and 15
    costs: [...SCYTHE_COSTS, ...appleSteps(APPLE_LEVELS.scythe_damage.levels, 12), ...laterCrops(15, 1)],
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    effect: 'effet de l’arrosage',
    minRunLevel: 1,
    maxLevel: 65, // +14% / lvl, +2.8% per Apple level
    costs: [
      ...cropCosts('wheat', 15, 9, 1.27),
      ...appleSteps(APPLE_LEVELS.water_power.levels, 19),
      ...laterCrops(5, 1.6),
    ],
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 92, // +11% / lvl with Wheat, +2.9% multiplied per Apple level, then +8%
    costs: [
      ...cropCosts('wheat', 15, 18, 1.33),
      ...appleSteps(APPLE_LEVELS.harvest_yield.levels, 16),
      ...laterCrops(10, 1.3),
    ],
  },
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    effect: 'chance par culture',
    minRunLevel: 10,
    maxLevel: 15, // +0.7% / lvl -> +10.5% (works right from 1 plot!)
    costs: cropCosts('wheat', 15, 28, 1.5),
  },
  butterfly_chance: {
    id: 'butterfly_chance',
    name: 'Chance de Papillon',
    minRunLevel: 10,
    requiresSatchel: true,
    maxLevel: 10, // +0.05% / lvl -> +0.5% per harvested crop
    costs: cropCosts('wheat', 10, 70, 1.75),
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    effect: 'de l’eau aux cases voisines',
    minRunLevel: 15,
    maxLevel: 15, // +2% / lvl -> 30% (splashes orthogonal neighbor plots)
    costs: cropCosts('wheat', 15, 34, 1.5),
  },
  blade_temper: {
    id: 'blade_temper',
    name: 'Lame Dorée',
    effect: 'dégâts de Faux',
    minRunLevel: 30,
    requiresMarket: true,
    maxLevel: 60, // +8% / lvl -> +480%
    costs: dualCosts('berry', 60, 4000, 1.58, 600, 2.4),
  },
  orchard_harvest: {
    id: 'orchard_harvest',
    name: 'Récolte du Verger',
    effect: 'quantité récoltée',
    minRunLevel: 35,
    requiresMarket: true,
    maxLevel: 60, // +6% / lvl -> +360%
    costs: dualCosts('berry', 60, 6000, 1.58, 1000, 2.4),
  },
  apple_xp: {
    id: 'apple_xp',
    name: 'Gain d’XP',
    minRunLevel: 20,
    requiresApples: true,
    maxLevel: 20, // +5% / lvl -> +100% (multiplies the Prestige bonus)
    costs: appleClimb(20, 8),
  },
  apple_butterfly: {
    id: 'apple_butterfly',
    name: 'Verger aux Papillons',
    effect: 'chance de Papillon',
    minRunLevel: 25,
    requiresApples: true,
    requiresSatchel: true,
    maxLevel: 20, // +0.03% / lvl -> +0.6%
    costs: appleClimb(20, 15),
  },
  apple_crit: {
    id: 'apple_crit',
    name: 'Fil tranchant',
    effect: 'chance / dégâts critiques',
    minRunLevel: 30,
    requiresApples: true,
    requiresCrit: true,
    maxLevel: 10, // +1% crit chance and +5% crit damage / lvl -> +10% and +50%
    costs: appleClimb(10, 40),
  },
  relentless: {
    id: 'relentless',
    name: 'Acharnement',
    effect: 'dégâts max. sur la même cible',
    minRunLevel: 35,
    requiresApples: true,
    maxLevel: 15, // +1% damage per hit on the same target, up to +1% / lvl -> +15%
    costs: appleClimb(15, 50),
  },
  wide_cut: {
    id: 'wide_cut',
    name: 'Taille large',
    effect: 'de toucher une voisine',
    minRunLevel: 40,
    requiresApples: true,
    maxLevel: 10, // +1% / lvl -> 10% chance to also hit a neighbor
    costs: appleClimb(10, 120),
  },
  combo_window: {
    id: 'combo_window',
    name: 'Élan',
    effect: 'durée du Combo',
    minRunLevel: 45,
    requiresApples: true,
    requiresCombo: true,
    maxLevel: 10, // +5% / lvl -> +50% (2.4s -> 3.6s)
    costs: appleClimb(10, 100),
  },
  sale_gold: {
    id: 'sale_gold',
    name: 'Sens du commerce',
    effect: 'Or des ventes',
    minRunLevel: 50,
    requiresMarket: true,
    maxLevel: 10, // +5% / lvl -> +50% Gold on direct sales
    costs: appleClimb(10, 200),
  },
  damp_soil: {
    id: 'damp_soil',
    name: 'Terre humide',
    effect: 'durée de l’humidité',
    minRunLevel: 55,
    requiresWaterer: true,
    maxLevel: 10, // +10% / lvl -> soil stays damp twice as long (5.5s -> 11s)
    costs: appleClimb(10, 150),
  },
};

export const UPGRADE_ORDER: readonly UpgradeId[] = [
  'scythe_damage',
  'water_power',
  'harvest_yield',
  'giant_chance',
  'butterfly_chance',
  'water_splash',
  'blade_temper',
  'orchard_harvest',
  'apple_xp',
  'apple_butterfly',
  'apple_crit',
  'relentless',
  'wide_cut',
  'combo_window',
  'sale_gold',
  'damp_soil',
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
    maxLevel: 10, // +1% yield per step and +10% to its ceiling / lvl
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
  'prestige_bee',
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

/** Ten quick levels, then a long tail that lasts for the whole game. */
const SHOP_LONG_COSTS: number[] = [
  2, 3, 5, 8, 12, 18, 25, 35, 50, 70, 90, 115, 145, 180, 220, 265, 315, 370, 430, 500,
  ...rising(20, 560, 1.07),
];

/** Dew Shop: everything can be earned by playing, and nothing is lost on Prestige. */
export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopUpgradeConfig> = {
  shop_damage: {
    id: 'shop_damage',
    name: 'Dégâts de Faux',
    maxLevel: 40, // +20% / lvl -> +800%
    costs: SHOP_LONG_COSTS,
  },
  shop_water: {
    id: 'shop_water',
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +25% / lvl -> +250%
    costs: SHOP_LONG_COSTS.slice(0, 10),
  },
  shop_gold: {
    id: 'shop_gold',
    name: 'Prix de vente',
    maxLevel: 20, // +10% / lvl -> +200% Gold
    costs: SHOP_LONG_COSTS.slice(0, 20),
  },
  shop_capacity: {
    id: 'shop_capacity',
    name: 'Réserve de Rosée',
    maxLevel: 9, // 1 -> 10 charges stored
    costs: [3, 6, 12, 24, 45, 80, 130, 200, 300],
  },
};

export const SHOP_UPGRADE_ORDER: readonly ShopUpgradeId[] = [
  'shop_damage',
  'shop_water',
  'shop_gold',
  'shop_capacity',
];

export interface BeeUpgradeConfig {
  id: BeeUpgradeId;
  bee: BeeId;
  name: string;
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
    costs: rising(20, 20_000, 2.2),
  },
  bee_damage: {
    id: 'bee_damage',
    bee: 'reaper',
    name: 'Dégâts',
    maxLevel: 20, // +10% / lvl -> 50% to 250% of the Scythe damage
    currency: 'gold',
    costs: rising(20, 3000, 13),
  },
  bee_speed: {
    id: 'bee_speed',
    bee: 'reaper',
    name: 'Cadence',
    maxLevel: 15, // one hit every 1s to 0.5s
    currency: 'gold',
    costs: rising(15, 4000, 25),
  },
  waterer_power: {
    id: 'waterer_power',
    bee: 'waterer',
    name: 'Arrosage',
    maxLevel: 15, // +4% / lvl -> 20% to 80% of the player's watering
    currency: 'gold',
    costs: rising(15, 4000, 25),
  },
  waterer_speed: {
    id: 'waterer_speed',
    bee: 'waterer',
    name: 'Cadence d’arrosage',
    maxLevel: 15, // one watering every 5s to 0.8s
    currency: 'gold',
    costs: rising(15, 5000, 25),
  },
  gleaner_share: {
    id: 'gleaner_share',
    bee: 'gleaner',
    name: 'Glanage',
    maxLevel: 20, // +4.5% / lvl -> 10% to 100%
    currency: 'gold',
    costs: rising(20, 1e12, 7),
  },
  queen_power: {
    id: 'queen_power',
    bee: 'queen',
    name: 'Gelée royale',
    maxLevel: 20, // +15% / lvl -> every bee up to four times stronger
    currency: 'gold',
    costs: rising(20, 1e18, 5),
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
];
