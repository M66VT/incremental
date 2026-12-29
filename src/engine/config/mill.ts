/** Mill goods and upgrades. */
import type { CropId, MillGoodId, MillUpgradeId } from '../types';

export type MillInput =
  | { kind: 'crop'; id: CropId; amount: number }
  | { kind: 'mill_good'; id: MillGoodId; amount: number };

export interface MillGoodConfig {
  id: MillGoodId;
  name: string;
  shortName: string;
  stationName: string;
  inputs: readonly MillInput[]; // All of them are used up by each batch
  craftSeconds: number;
}

export const MILL_GOODS: Record<MillGoodId, MillGoodConfig> = {
  flour: {
    id: 'flour',
    name: 'Farine Dorée',
    shortName: 'Farine',
    stationName: 'Meule à Grain',
    inputs: [{ kind: 'crop', id: 'wheat', amount: 36 }],
    craftSeconds: 6,
  },
  bread: {
    id: 'bread',
    name: 'Pain Doré',
    shortName: 'Pain',
    stationName: 'Four du Moulin',
    inputs: [{ kind: 'mill_good', id: 'flour', amount: 3 }],
    craftSeconds: 10,
  },
  compote: {
    id: 'compote',
    name: 'Compote de Braise',
    shortName: 'Compote',
    stationName: 'Chaudron',
    inputs: [{ kind: 'crop', id: 'apple', amount: 4 }],
    craftSeconds: 8,
  },
  tart: {
    id: 'tart',
    name: 'Tarte de Braise',
    shortName: 'Tarte',
    stationName: 'Four à Tartes',
    inputs: [{ kind: 'mill_good', id: 'compote', amount: 3 }],
    craftSeconds: 12,
  },
  // Crosses Wheat and Apples: a night on a single wave never brings both in quantity
  turnover: {
    id: 'turnover',
    name: 'Chausson de Braise',
    shortName: 'Chausson',
    stationName: 'Four à Chaussons',
    inputs: [
      { kind: 'mill_good', id: 'bread', amount: 1 },
      { kind: 'mill_good', id: 'compote', amount: 1 },
    ],
    craftSeconds: 14,
  },
};

export const MILL_GOOD_ORDER: readonly MillGoodId[] = [
  'flour',
  'bread',
  'compote',
  'tart',
  'turnover',
];

export interface MillUpgradeConfig {
  id: MillUpgradeId;
  name: string;
  maxLevel: number;
  /** Price of each level, for every good it takes. 0 when a level does without that good. */
  costs: Partial<Record<MillGoodId, readonly number[]>>;
  requiresCrit?: boolean;
}

/**
 * Permanent Mill upgrades (preserved across Prestige, while crafted goods are lost).
 * The ones that start on Wheat goods alone end on Compote, then Turnovers: the Bee farms one crop
 * per night, so no single wave can finish them, and Wheat stays worth coming back to.
 */
export const MILL_UPGRADES: Record<MillUpgradeId, MillUpgradeConfig> = {
  mill_crit: {
    id: 'mill_crit',
    name: 'Coup Critique',
    maxLevel: 10, // 0% -> 25% (+2.5% / lvl)
    costs: {
      flour: [2, 4, 6, 11, 19, 33, 50, 70, 100, 140],
      compote: [0, 0, 0, 0, 0, 0, 10, 20, 0, 0],
      turnover: [0, 0, 0, 0, 0, 0, 0, 0, 60, 120],
    },
  },
  mill_crit_dmg: {
    id: 'mill_crit_dmg',
    name: 'Puissance Critique',
    maxLevel: 10, // x2.0 -> x3.5 (+15% / lvl)
    costs: {
      bread: [1, 2, 3, 6, 12, 22, 32, 45, 60, 80],
      compote: [0, 0, 0, 0, 0, 0, 15, 25, 0, 0],
      turnover: [0, 0, 0, 0, 0, 0, 0, 0, 80, 160],
    },
    requiresCrit: true,
  },
  mill_speed: {
    id: 'mill_speed',
    name: 'Vitesse de Meule',
    maxLevel: 8, // x1.0 -> x2.6 (+20% / lvl)
    costs: {
      flour: [3, 6, 12, 24, 48, 80, 120, 170],
      compote: [0, 0, 0, 0, 8, 15, 0, 0],
      turnover: [0, 0, 0, 0, 0, 0, 60, 120],
    },
  },
  mill_butterfly: {
    id: 'mill_butterfly',
    name: 'Abri à Papillons',
    maxLevel: 4, // 1 -> 5 kept (+1 / lvl)
    costs: {
      bread: [10, 30, 60, 100],
      compote: [0, 0, 25, 0],
      turnover: [0, 0, 0, 160],
    },
  },
  mill_saving: {
    id: 'mill_saving',
    name: 'Meule économe',
    maxLevel: 8, // 36 -> 20 Wheat per Flour (-2 / lvl)
    costs: {
      flour: [5, 10, 20, 40, 80, 130, 190, 260],
      compote: [0, 0, 0, 0, 10, 20, 0, 0],
      turnover: [0, 0, 0, 0, 0, 0, 80, 160],
    },
  },
  mill_growth: {
    id: 'mill_growth',
    name: 'Terreau riche',
    maxLevel: 10, // +5% growth speed / lvl -> +50%
    costs: { compote: [2, 4, 7, 11, 16, 23, 32, 44, 60, 80] },
  },
  mill_bee: {
    id: 'mill_bee',
    name: 'Long dard',
    maxLevel: 10, // +2.5% / lvl -> 25% chance that the Bee also hits a neighbor
    costs: { compote: [3, 6, 10, 15, 22, 31, 43, 58, 76, 98] },
  },
  mill_giant: {
    id: 'mill_giant',
    name: 'Géantes généreuses',
    maxLevel: 10, // Giant yield x5 -> x7.5 (+0.25 / lvl)
    costs: { tart: [1, 2, 4, 6, 9, 13, 18, 25, 34, 46] },
  },
  mill_offline: {
    id: 'mill_offline',
    name: 'Provisions',
    maxLevel: 8, // 8h -> 12h (+30 min / lvl)
    costs: {
      bread: [5, 8, 13, 20, 30, 44, 62, 88],
      compote: [5, 8, 13, 20, 30, 44, 62, 88],
    },
  },
  mill_items: {
    id: 'mill_items',
    name: 'Conserves',
    maxLevel: 10, // +2.5% item duration / lvl -> +25%
    costs: {
      bread: [2, 3, 5, 8, 11, 15, 20, 27, 36, 48],
      tart: [1, 2, 3, 5, 7, 10, 14, 19, 26, 35],
    },
  },
  mill_double: {
    id: 'mill_double',
    name: 'Double fournée',
    maxLevel: 10, // +2% / lvl -> 20% chance to craft two
    costs: {
      flour: [10, 16, 25, 38, 55, 78, 108, 148, 200, 270],
      compote: [3, 5, 8, 12, 17, 24, 33, 45, 60, 80],
    },
  },
  mill_amber: {
    id: 'mill_amber',
    name: 'Banquet',
    maxLevel: 10, // +2% Amber / lvl -> +20%
    costs: {
      flour: [20, 30, 45, 65, 90, 125, 170, 230, 310, 420],
      compote: [5, 8, 12, 18, 26, 36, 50, 68, 92, 125],
      tart: [2, 3, 5, 8, 12, 17, 24, 33, 45, 60],
    },
  },
};

export const MILL_UPGRADE_ORDER: readonly MillUpgradeId[] = [
  'mill_crit',
  'mill_crit_dmg',
  'mill_speed',
  'mill_saving',
  'mill_butterfly',
  'mill_growth',
  'mill_bee',
  'mill_giant',
  'mill_offline',
  'mill_items',
  'mill_double',
  'mill_amber',
];
