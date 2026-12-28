/** Bench, Prestige and Shop upgrade tables. */
import type { CropId, PrestigeUpgradeId, ShopUpgradeId, UpgradeCost, UpgradeId } from '../types';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  minRunLevel: number; // Unlocked progressively in clean steps of 5 (1, 5, 10, 15, 20, 25)
  requiresSatchel?: boolean; // Hidden until Butterflies exist (Copper Fox)
  requiresMarket?: boolean; // Post-Market Bench upgrades require Boss #3 (Market) + Crop & Gold
  maxLevel: number;
  costs: UpgradeCost[];
}

function wheatCosts(count: number, base: number, ratio: number): UpgradeCost[] {
  const out: UpgradeCost[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1].amount : 0;
    out.push({ crop: 'wheat', amount: Math.max(prev + 1, raw) });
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

/**
 * Bench upgrades:
 * - 5 core Wheat upgrades unlocked at Run Levels 1, 1, 5, 10, 15
 * - Butterfly chance at Run Level 10, once the Satchel is open
 * - 2 post-Market dual-cost upgrades (Crop + Gold) unlocked after Boss #3 (Marché) at Niv. 20 & 25
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 50,
    costs: wheatCosts(50, 6, 1.22),
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    minRunLevel: 1,
    maxLevel: 40,
    costs: wheatCosts(40, 7, 1.23),
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 40,
    costs: wheatCosts(40, 16, 1.25),
  },
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    minRunLevel: 10,
    maxLevel: 40, // 0% -> 10% max (+0.25% per level; works right from 1 plot!)
    costs: wheatCosts(40, 26, 1.25),
  },
  butterfly_chance: {
    id: 'butterfly_chance',
    name: 'Chance de Papillon',
    minRunLevel: 10,
    requiresSatchel: true,
    maxLevel: 25, // 0.5% -> 3% per harvested crop (+0.1% per level)
    costs: wheatCosts(25, 45, 1.3),
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    minRunLevel: 15,
    maxLevel: 30, // 0% -> 30% max (+1% per level; splashes orthogonal neighbor plots)
    costs: wheatCosts(30, 38, 1.26),
  },
  blade_temper: {
    id: 'blade_temper',
    name: 'Lame Dorée',
    minRunLevel: 15,
    requiresMarket: true,
    maxLevel: 25, // +8% multiplicative Scythe damage per level -> +200% (x3!)
    costs: dualCosts('wheat', 25, 180, 1.28, 120, 1.32),
  },
  orchard_harvest: {
    id: 'orchard_harvest',
    name: 'Récolte du Verger',
    minRunLevel: 20,
    requiresMarket: true,
    maxLevel: 25, // +6% multiplicative harvest yield per level -> +150% (x2.5!)
    costs: dualCosts('apple', 25, 12, 1.26, 200, 1.32),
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
];

export interface PrestigeUpgradeConfig {
  id: PrestigeUpgradeId;
  tier: 1 | 2;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Amber (permanent Prestige currency)
}

function amberCosts(count: number, base: number, ratio: number): number[] {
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
 * Palier 2 (Critique & Éclaboussure, 10 levels each) unlocks in a later chapter!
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
    costs: amberCosts(10, 4, 1.52),
  },
  prestige_damage: {
    id: 'prestige_damage',
    tier: 1,
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200%
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_water: {
    id: 'prestige_water',
    tier: 1,
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +15% / lvl -> +150%
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_xp: {
    id: 'prestige_xp',
    tier: 1,
    name: 'Gain d’XP',
    maxLevel: 10, // +10% / lvl -> +100% (synergizes directly with Run Level reset!)
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_giant: {
    id: 'prestige_giant',
    tier: 1,
    name: 'Culture Géante',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 10% -> 30% max!)
    costs: amberCosts(10, 4, 1.52),
  },
  prestige_splash: {
    id: 'prestige_splash',
    tier: 2,
    name: 'Éclaboussure d’eau',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 30% -> 50%)
    costs: amberCosts(10, 10, 1.52),
  },
  prestige_butterfly: {
    id: 'prestige_butterfly',
    tier: 2,
    name: 'Chance de Papillon',
    maxLevel: 10, // +0.2% / lvl -> +2% permanent (combines with Bench 3% -> 5%)
    costs: amberCosts(10, 10, 1.52),
  },
};

export const PRESTIGE_UPGRADE_ORDER: readonly PrestigeUpgradeId[] = [
  'extra_plot',
  'prestige_combo',
  'prestige_damage',
  'prestige_water',
  'prestige_xp',
  'prestige_giant',
  'prestige_splash',
  'prestige_butterfly',
];

export const PRESTIGE_TIER_1_ORDER: readonly PrestigeUpgradeId[] = PRESTIGE_UPGRADE_ORDER.filter(
  (id) => PRESTIGE_UPGRADES[id].tier === 1,
);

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
