/** Bench, Prestige and Shop upgrade tables. */
import type { BeeId, BeeUpgradeId, CropId, PrestigeUpgradeId, ShopUpgradeId, UpgradeCost, UpgradeId } from '../types';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  /** What the numbers of the row stand for. Left out when the name already says it. */
  effect?: string;
  minRunLevel: number;
  requiresSatchel?: boolean; // Hidden until Butterflies exist (Copper Fox)
  requiresApples?: boolean; // Hidden until the first Apple is harvested
  requiresCombo?: boolean; // Hidden until the Boar opens the harvest Combo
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

/** Eight cheap levels keep the start lively, then the price climbs fast. */
const SCYTHE_COSTS: UpgradeCost[] = [
  4, 6, 10, 22, 32, 45, 60, 90, 180, 380, 700, 1200, 1900, 2900, 4500,
].map((amount) => ({ crop: 'wheat', amount }));

export const WHEAT_LEVELS = 15; // Of each core upgrade, before the next crops take over

/**
 * Bench upgrades, reset by each Prestige. Damage, watering and harvest pass from one place to the
 * next as crops follow each other: the crops missing from a list below are those during which the
 * Mill or the Market sells that strength instead. The other upgrades spread over several crops.
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 66, // 1 -> 23 damage with Wheat, then +25%; the thumb reaches further at 8 and 15
    costs: [
      ...SCYTHE_COSTS,
      ...appleClimb(15, 12, 20_000),
      ...series('berry', 12), // Apple to Berry: Mill
      ...series('grape', 12), // Pumpkin: Market
      ...series('lotus', 12), // Mushroom: Mill
    ],
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    effect: 'effet de l’arrosage',
    minRunLevel: 1,
    maxLevel: 36, // +14% / lvl
    costs: [
      ...cropCosts('wheat', 15, 9, 1.27),
      ...appleClimb(5, 25, 6000),
      ...series('berry', 8, 1.6), // Apple to Berry: Mill
      ...series('grape', 8, 1.6),
    ],
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 55, // +11% / lvl with Wheat, then +2%
    costs: [
      ...cropCosts('wheat', 15, 18, 1.33),
      ...appleClimb(10, 16, 10_000),
      ...series('pumpkin', 10, 1.3), // Berry: Market
      ...series('mushroom', 10, 1.3), // Grape: Mill
      ...series('lotus', 10, 1.3),
    ],
  },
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
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    effect: 'de l’eau aux cases voisines',
    minRunLevel: 15,
    maxLevel: 15, // +2% / lvl -> 30% (splashes orthogonal neighbor plots)
    costs: [...cropCosts('wheat', 9, 34, 1.6), ...appleClimb(3, 5000), ...series('berry', 3, 2)],
  },
  apple_xp: {
    id: 'apple_xp',
    name: 'Gain d’XP',
    minRunLevel: 20,
    requiresApples: true,
    maxLevel: 20, // +5% / lvl -> +100% (multiplies the Prestige bonus)
    costs: [...appleClimb(10, 20), ...series('berry', 5, 2), ...series('pumpkin', 5, 2)],
  },
  relentless: {
    id: 'relentless',
    name: 'Acharnement',
    effect: 'dégâts max. sur la même cible',
    minRunLevel: 25,
    requiresApples: true,
    maxLevel: 15, // +1% damage per hit on the same target, up to +1% / lvl -> +15%
    costs: [...appleClimb(5, 300), ...series('berry', 5, 2), ...series('grape', 5, 2)],
  },
  combo_window: {
    id: 'combo_window',
    name: 'Élan',
    effect: 'durée du Combo',
    minRunLevel: 30,
    requiresApples: true,
    requiresCombo: true,
    maxLevel: 10, // +5% / lvl -> +50% (2.4s -> 3.6s)
    costs: [...appleClimb(4, 1000), ...series('berry', 3, 2), ...series('pumpkin', 3, 2)],
  },
};

export const UPGRADE_ORDER: readonly UpgradeId[] = [
  'scythe_damage',
  'water_power',
  'harvest_yield',
  'giant_chance',
  'butterfly_chance',
  'water_splash',
  'apple_xp',
  'relentless',
  'combo_window',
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
