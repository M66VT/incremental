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
  jam: {
    id: 'jam',
    name: 'Confiture de Rosée',
    shortName: 'Confiture',
    stationName: 'Bassine de Cuivre',
    inputs: [{ kind: 'crop', id: 'berry', amount: 4 }],
    craftSeconds: 30,
  },
  soup: {
    id: 'soup',
    name: 'Soupe Lanterne',
    shortName: 'Soupe',
    stationName: 'Marmite Hantée',
    inputs: [{ kind: 'crop', id: 'pumpkin', amount: 4 }],
    craftSeconds: 60,
  },
  syrup: {
    id: 'syrup',
    name: 'Sirop de Lune',
    shortName: 'Sirop',
    stationName: 'Alambic Lunaire',
    inputs: [{ kind: 'crop', id: 'grape', amount: 4 }],
    craftSeconds: 120,
  },
};

export const MILL_GOOD_ORDER: readonly MillGoodId[] = [
  'flour',
  'bread',
  'compote',
  'tart',
  'turnover',
  'jam',
  'soup',
  'syrup',
];

export interface MillUpgradeConfig {
  id: MillUpgradeId;
  name: string;
  /** What the numbers of the row stand for. */
  effect: string;
  maxLevel: number;
  /** Price of each level, for every good it takes. 0 when a level does without that good. */
  costs: Partial<Record<MillGoodId, readonly number[]>>;
  requiresCrit?: boolean;
}

function rising(count: number, base: number, ratio: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.round(base * Math.pow(ratio, i)));
}

/** Prices that only start after some levels. */
function from(level: number, amounts: readonly number[]): number[] {
  return [...new Array<number>(level).fill(0), ...amounts];
}

/**
 * Permanent Mill upgrades. Crafting takes time and nothing else speeds it up much, so these prices
 * are days of work: the Mill is the slow thread that runs under every cycle.
 */
export const MILL_UPGRADES: Record<MillUpgradeId, MillUpgradeConfig> = {
  mill_crit: {
    id: 'mill_crit',
    name: 'Coup Critique',
    effect: 'chance de critique',
    maxLevel: 10, // 0% -> 25%
    costs: {
      flour: rising(10, 6, 2.1),
      compote: from(5, rising(5, 60, 2)),
      jam: from(8, [200, 600]),
    },
  },
  mill_crit_dmg: {
    id: 'mill_crit_dmg',
    name: 'Puissance Critique',
    effect: 'dégâts critiques',
    maxLevel: 30, // x2.0 -> x6.5
    costs: {
      bread: rising(30, 3, 1.4),
      jam: from(10, rising(20, 20, 1.3)),
      syrup: from(20, rising(10, 100, 1.35)),
    },
    requiresCrit: true,
  },
  mill_speed: {
    id: 'mill_speed',
    name: 'Vitesse de Meule',
    effect: 'vitesse du Moulin',
    maxLevel: 10, // x1 -> x3
    costs: {
      flour: rising(10, 10, 2.2),
      turnover: from(5, rising(5, 40, 2.2)),
      soup: from(8, [300, 800]),
    },
  },
  mill_butterfly: {
    id: 'mill_butterfly',
    name: 'Abri à Papillons',
    effect: 'Papillons gardés hors ligne',
    maxLevel: 4, // 1 -> 5 kept
    costs: {
      bread: [20, 200, 900, 2500],
      turnover: from(2, [300, 0]),
      soup: from(3, [600]),
    },
  },
  mill_saving: {
    id: 'mill_saving',
    name: 'Meule économe',
    effect: 'par Farine',
    maxLevel: 8, // 36 -> 20 Wheat per Flour
    costs: {
      flour: rising(8, 15, 2),
    },
  },
  mill_growth: {
    id: 'mill_growth',
    name: 'Terreau riche',
    effect: 'vitesse de pousse',
    maxLevel: 15, // +5% growth speed / lvl -> +75%
    costs: {
      compote: rising(15, 6, 1.75),
      soup: from(10, rising(5, 100, 1.6)),
    },
  },
  mill_bee: {
    id: 'mill_bee',
    name: 'Long dard',
    effect: 'chance que l’Abeille touche une voisine',
    maxLevel: 10, // 25% chance that the Bee also hits a neighbor
    costs: {
      compote: rising(10, 10, 2),
      jam: from(6, rising(4, 100, 1.9)),
    },
  },
  mill_giant: {
    id: 'mill_giant',
    name: 'Géantes généreuses',
    effect: 'récolte des Géantes',
    maxLevel: 20, // Giant yield x5 -> x10
    costs: {
      tart: rising(20, 3, 1.5),
      soup: from(10, rising(10, 60, 1.45)),
    },
  },
  mill_offline: {
    id: 'mill_offline',
    name: 'Provisions',
    effect: 'hors ligne au maximum',
    maxLevel: 8, // 4h -> 8h
    costs: {
      bread: rising(8, 20, 2),
      compote: rising(8, 20, 2),
    },
  },
  mill_items: {
    id: 'mill_items',
    name: 'Conserves',
    effect: 'durée des objets',
    maxLevel: 20, // +50% item duration
    costs: {
      bread: rising(20, 6, 1.5),
      jam: from(8, rising(12, 30, 1.4)),
      syrup: from(14, rising(6, 100, 1.4)),
    },
  },
  mill_double: {
    id: 'mill_double',
    name: 'Double fournée',
    effect: 'de doubler la fournée',
    maxLevel: 10, // 20% chance to craft two
    costs: {
      flour: rising(10, 30, 2),
      turnover: from(5, rising(5, 60, 2)),
    },
  },
  mill_amber: {
    id: 'mill_amber',
    name: 'Banquet',
    effect: 'Ambre au Prestige',
    maxLevel: 20, // +40% Amber
    costs: {
      tart: rising(20, 4, 1.5),
      turnover: rising(20, 5, 1.5),
      syrup: from(10, rising(10, 60, 1.45)),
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
