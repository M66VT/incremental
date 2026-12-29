/** Bench, Prestige and Shop upgrade tables. */
import type { BeeId, BeeUpgradeId, CropId, PrestigeUpgradeId, ShopUpgradeId, UpgradeCost, UpgradeId } from '../types';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  minRunLevel: number; // Clean steps of 5: each new upgrade takes the next one
  requiresSatchel?: boolean; // Hidden until Butterflies exist (Copper Fox)
  requiresApples?: boolean; // Hidden until the first Apple is harvested
  requiresCrit?: boolean; // Hidden until the Mill unlocks Critical Hits
  requiresCombo?: boolean; // Hidden until Prestige unlocks the harvest Combo
  requiresWaterer?: boolean; // Hidden until the Waterer Bee joins the Hive (Dew Toad)
  requiresMarket?: boolean; // Hidden until the Market opens (Merchant Badger)
  maxLevel: number;
  costs: UpgradeCost[];
}

function cropCosts(crop: CropId, count: number, base: number, ratio: number): UpgradeCost[] {
  const out: UpgradeCost[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1].amount : 0;
    out.push({ crop, amount: Math.max(prev + 1, raw) });
  }
  return out;
}

function dualCosts(
  crop: CropId,
  count: number,
  cropBase: number,
  cropRatio: number,
  goldBase: number,
  goldRatio: number,
): UpgradeCost[] {
  const out: UpgradeCost[] = [];
  for (let i = 0; i < count; i++) {
    const rawCrop = Math.round(cropBase * Math.pow(cropRatio, i));
    const prevCrop = i > 0 ? out[i - 1].amount : 0;
    const rawGold = Math.round(goldBase * Math.pow(goldRatio, i));
    const prevGold = i > 0 ? (out[i - 1].gold ?? 0) : 0;
    out.push({
      crop,
      amount: Math.max(prevCrop + 1, rawCrop),
      gold: Math.max(prevGold + 1, rawGold),
    });
  }
  return out;
}

/** Eight cheap levels keep the start lively, then the price climbs fast. */
const SCYTHE_COSTS: readonly number[] = [
  4, 6, 10, 22, 32, 45, 60, 90, 180, 380, 700, 1200, 1900, 2900, 4500,
];

/**
 * Bench upgrades:
 * - 5 core Wheat upgrades of 15 levels, small and frequent at first, unlocked at Run Levels 1, 1, 5, 10, 15
 * - Butterfly chance at Run Level 10, once the Satchel is open
 * - 6 Apple upgrades at Run Levels 20 to 45, to push through the wall at the end of a run
 * - 2 dual-cost upgrades (Crop + Gold) at Run Levels 15 and 20, once the Market is open
 * - Later Apple upgrades at Run Levels 50 and 55
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 15, // 1 -> 23 damage; the thumb reaches further at levels 8 and 15
    costs: SCYTHE_COSTS.map((amount) => ({ crop: 'wheat', amount })),
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    minRunLevel: 1,
    maxLevel: 15, // +14% / lvl -> +210%
    costs: cropCosts('wheat', 15, 9, 1.27),
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 15, // +11% / lvl -> +165%
    costs: cropCosts('wheat', 15, 18, 1.33),
  },
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    minRunLevel: 10,
    maxLevel: 15, // +0.7% / lvl -> +10.5% (works right from 1 plot!)
    costs: cropCosts('wheat', 15, 28, 1.4),
  },
  butterfly_chance: {
    id: 'butterfly_chance',
    name: 'Chance de Papillon',
    minRunLevel: 10,
    requiresSatchel: true,
    maxLevel: 10, // 0.5% -> 3% per harvested crop (+0.25% / lvl)
    costs: cropCosts('wheat', 10, 70, 1.6),
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    minRunLevel: 15,
    maxLevel: 15, // +2% / lvl -> 30% (splashes orthogonal neighbor plots)
    costs: cropCosts('wheat', 15, 34, 1.4),
  },
  blade_temper: {
    id: 'blade_temper',
    name: 'Lame Dorée',
    minRunLevel: 15,
    requiresMarket: true,
    maxLevel: 25, // +8% multiplicative Scythe damage per level -> +200% (x3!)
    costs: dualCosts('wheat', 25, 180, 1.28, 600, 1.32),
  },
  orchard_harvest: {
    id: 'orchard_harvest',
    name: 'Récolte du Verger',
    minRunLevel: 20,
    requiresMarket: true,
    maxLevel: 25, // +6% multiplicative harvest yield per level -> +150% (x2.5!)
    costs: dualCosts('apple', 25, 12, 1.26, 1000, 1.32),
  },
  apple_xp: {
    id: 'apple_xp',
    name: 'Gain d’XP',
    minRunLevel: 20,
    requiresApples: true,
    maxLevel: 20, // +5% / lvl -> +100% (multiplies the Prestige bonus)
    costs: cropCosts('apple', 20, 8, 1.25),
  },
  apple_butterfly: {
    id: 'apple_butterfly',
    name: 'Verger aux Papillons',
    minRunLevel: 25,
    requiresApples: true,
    requiresSatchel: true,
    maxLevel: 20, // +0.1% / lvl -> +2%
    costs: cropCosts('apple', 20, 15, 1.25),
  },
  apple_crit: {
    id: 'apple_crit',
    name: 'Fil tranchant',
    minRunLevel: 30,
    requiresApples: true,
    requiresCrit: true,
    maxLevel: 10, // +1% crit chance and +5% crit damage / lvl -> +10% and +50%
    costs: cropCosts('apple', 10, 40, 1.4),
  },
  relentless: {
    id: 'relentless',
    name: 'Acharnement',
    minRunLevel: 35,
    requiresApples: true,
    maxLevel: 15, // +1% damage per hit on the same target, up to +1% / lvl -> +15%
    costs: cropCosts('apple', 15, 50, 1.3),
  },
  wide_cut: {
    id: 'wide_cut',
    name: 'Taille large',
    minRunLevel: 40,
    requiresApples: true,
    maxLevel: 10, // +1% / lvl -> 10% chance to also hit a neighbor
    costs: cropCosts('apple', 10, 120, 1.45),
  },
  combo_window: {
    id: 'combo_window',
    name: 'Élan',
    minRunLevel: 45,
    requiresApples: true,
    requiresCombo: true,
    maxLevel: 10, // +5% / lvl -> +50% (2.4s -> 3.6s)
    costs: cropCosts('apple', 10, 100, 1.4),
  },
  sale_gold: {
    id: 'sale_gold',
    name: 'Sens du commerce',
    minRunLevel: 50,
    requiresMarket: true,
    maxLevel: 10, // +5% / lvl -> +50% Gold on direct sales
    costs: cropCosts('apple', 10, 200, 1.4),
  },
  damp_soil: {
    id: 'damp_soil',
    name: 'Terre humide',
    minRunLevel: 55,
    requiresWaterer: true,
    maxLevel: 10, // +10% / lvl -> soil stays damp twice as long (5.5s -> 11s)
    costs: cropCosts('apple', 10, 150, 1.45),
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

export interface PrestigeUpgradeConfig {
  id: PrestigeUpgradeId;
  tier: 1 | 2;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Amber (permanent Prestige currency)
}

/** Geometric price curve, always rising by at least 1. */
function priceCurve(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

/**
 * Prestige — Palier 1 (Fondations, Waves 1-10):
 * Led by field expansion (1 -> 5 plots, 4 levels), followed by 4 focused 10-level upgrades
 * (Dégâts de Faux, Puissance d'arrosage, Gain d'XP, Culture Géante).
 * Palier 2 (Zone 2, after Boss #6): field up to 3x3, scythe reach, splash and butterflies.
 */
export const PRESTIGE_UPGRADES: Record<PrestigeUpgradeId, PrestigeUpgradeConfig> = {
  extra_plot: {
    id: 'extra_plot',
    tier: 1,
    name: 'Case supplémentaire',
    maxLevel: 4, // 1 -> 5 plots (organic cross +)
    costs: [4, 12, 32, 85],
  },
  prestige_combo: {
    id: 'prestige_combo',
    tier: 1,
    name: 'Combo de Récolte',
    maxLevel: 10, // Unlocks active multi-plot harvest combo: +2% / lvl per combo step (max +100% total)
    costs: priceCurve(10, 4, 1.52),
  },
  prestige_damage: {
    id: 'prestige_damage',
    tier: 1,
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200%
    costs: priceCurve(10, 2, 1.52),
  },
  prestige_water: {
    id: 'prestige_water',
    tier: 1,
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +15% / lvl -> +150%
    costs: priceCurve(10, 2, 1.52),
  },
  prestige_xp: {
    id: 'prestige_xp',
    tier: 1,
    name: 'Gain d’XP',
    maxLevel: 10, // +10% / lvl -> +100% (synergizes directly with Run Level reset!)
    costs: priceCurve(10, 2, 1.52),
  },
  prestige_giant: {
    id: 'prestige_giant',
    tier: 1,
    name: 'Culture Géante',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 10% -> 30% max!)
    costs: priceCurve(10, 4, 1.52),
  },
  extra_plot_2: {
    id: 'extra_plot_2',
    tier: 2,
    name: 'Case supplémentaire',
    maxLevel: 4, // 5 -> 9 plots (clean 3x3), once Palier 1 has given its own plots
    costs: [150, 300, 600, 1200],
  },
  prestige_sweep: {
    id: 'prestige_sweep',
    tier: 2,
    name: 'Portée de la Faux',
    maxLevel: 10, // +5% / lvl -> +50% thumb reach (on top of the Bench steps)
    costs: priceCurve(10, 10, 1.52),
  },
  prestige_splash: {
    id: 'prestige_splash',
    tier: 2,
    name: 'Éclaboussure d’eau',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 30% -> 50%)
    costs: priceCurve(10, 10, 1.52),
  },
  prestige_butterfly: {
    id: 'prestige_butterfly',
    tier: 2,
    name: 'Chance de Papillon',
    maxLevel: 10, // +0.2% / lvl -> +2% permanent (combines with Bench 3% -> 5%)
    costs: priceCurve(10, 10, 1.52),
  },
};

export const PRESTIGE_UPGRADE_ORDER: readonly PrestigeUpgradeId[] = [
  'extra_plot',
  'prestige_combo',
  'prestige_damage',
  'prestige_water',
  'prestige_xp',
  'prestige_giant',
  'extra_plot_2',
  'prestige_sweep',
  'prestige_splash',
  'prestige_butterfly',
];

export type PrestigeTier = PrestigeUpgradeConfig['tier'];
export const PRESTIGE_TIERS: readonly PrestigeTier[] = [1, 2];

export function getPrestigeTierUpgrades(tier: PrestigeTier): PrestigeUpgradeId[] {
  return PRESTIGE_UPGRADE_ORDER.filter((id) => PRESTIGE_UPGRADES[id].tier === tier);
}

export interface ShopUpgradeConfig {
  id: ShopUpgradeId;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Perles de Rosée (permanent F2P / pay-to-fast currency)
}

/**
 * Boutique de Rosée (Obelisk-Miner-style permanent Gem Shop):
 * 100% farmable F2P (1 Perle every 2 min), never reset on Prestige,
 * with strong multiplicative boosts that smoothly cover early/mid damage walls.
 */
export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopUpgradeConfig> = {
  shop_damage: {
    id: 'shop_damage',
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200% (x3 multiplicative permanent!)
    costs: [2, 3, 5, 8, 12, 18, 25, 35, 50, 70],
  },
  shop_water: {
    id: 'shop_water',
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +25% / lvl -> +250% (x3.5 multiplicative permanent!)
    costs: [2, 3, 5, 8, 12, 18, 25, 35, 50, 70],
  },
  shop_capacity: {
    id: 'shop_capacity',
    name: 'Réserve de Rosée',
    maxLevel: 4, // 1 -> 5 charges stored (stock x5!)
    costs: [3, 6, 12, 24],
  },
};

export const SHOP_UPGRADE_ORDER: readonly ShopUpgradeId[] = [
  'shop_damage',
  'shop_water',
  'shop_capacity',
];

export interface BeeUpgradeConfig {
  id: BeeUpgradeId;
  bee: BeeId;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Gold
}

/** Bee upgrades: permanent, sold at the Hive once the Market makes Gold available. */
export const BEE_UPGRADES: Record<BeeUpgradeId, BeeUpgradeConfig> = {
  bee_damage: {
    id: 'bee_damage',
    bee: 'reaper',
    name: 'Dégâts',
    maxLevel: 10, // +18% / lvl -> 20% to 200% of the Scythe damage
    costs: priceCurve(10, 300, 1.55),
  },
  bee_speed: {
    id: 'bee_speed',
    bee: 'reaper',
    name: 'Cadence',
    maxLevel: 10, // -0.35s / lvl -> one hit every 4s to 0.5s
    costs: priceCurve(10, 400, 1.55),
  },
  waterer_power: {
    id: 'waterer_power',
    bee: 'waterer',
    name: 'Arrosage',
    maxLevel: 10, // +6% / lvl -> 20% to 80% of the player's watering
    costs: priceCurve(10, 400, 1.55),
  },
  waterer_speed: {
    id: 'waterer_speed',
    bee: 'waterer',
    name: 'Cadence d’arrosage',
    maxLevel: 10, // -0.4s / lvl -> one watering every 5s to 1s
    costs: priceCurve(10, 500, 1.55),
  },
};

export const BEE_UPGRADE_ORDER: readonly BeeUpgradeId[] = [
  'bee_damage',
  'bee_speed',
  'waterer_power',
  'waterer_speed',
];
