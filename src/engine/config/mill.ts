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
  pearls: number; // Opens the station, for good
}

export const MILL_GOODS: Record<MillGoodId, MillGoodConfig> = {
  flour: {
    id: 'flour',
    name: 'Farine Dorée',
    shortName: 'Farine',
    stationName: 'Meule à Grain',
    inputs: [{ kind: 'crop', id: 'wheat', amount: 200 }],
    craftSeconds: 600,
    pearls: 50,
  },
  bread: {
    id: 'bread',
    name: 'Pain Doré',
    shortName: 'Pain',
    stationName: 'Four du Moulin',
    inputs: [{ kind: 'mill_good', id: 'flour', amount: 3 }],
    craftSeconds: 1200,
    pearls: 60,
  },
  compote: {
    id: 'compote',
    name: 'Compote de Braise',
    shortName: 'Compote',
    stationName: 'Chaudron',
    inputs: [{ kind: 'crop', id: 'apple', amount: 200 }],
    craftSeconds: 600,
    pearls: 50,
  },
  tart: {
    id: 'tart',
    name: 'Tarte de Braise',
    shortName: 'Tarte',
    stationName: 'Four à Tartes',
    inputs: [{ kind: 'mill_good', id: 'compote', amount: 3 }],
    craftSeconds: 1800,
    pearls: 80,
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
    craftSeconds: 3600,
    pearls: 100,
  },
  jam: {
    id: 'jam',
    name: 'Confiture de Rosée',
    shortName: 'Confiture',
    stationName: 'Bassine de Cuivre',
    inputs: [{ kind: 'crop', id: 'berry', amount: 300 }],
    craftSeconds: 3600,
    pearls: 150,
  },
  soup: {
    id: 'soup',
    name: 'Soupe Lanterne',
    shortName: 'Soupe',
    stationName: 'Marmite Hantée',
    inputs: [{ kind: 'crop', id: 'pumpkin', amount: 600 }],
    craftSeconds: 7200,
    pearls: 300,
  },
  syrup: {
    id: 'syrup',
    name: 'Sirop de Lune',
    shortName: 'Sirop',
    stationName: 'Alambic Lunaire',
    inputs: [{ kind: 'crop', id: 'grape', amount: 1000 }],
    craftSeconds: 14_400,
    pearls: 500,
  },
};

/** Harvests are shared with the Bench and the Barn: a batch takes no more than this part of them. */
export const MILL_CROP_SHARE = 0.25;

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
  requiresCrit?: boolean; // Hidden until the first level of Critical Hits
}

/** From the first price to the last one, by an even ratio. */
function climb(count: number, first: number, last: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.round(first * Math.pow(last / first, i / (count - 1))));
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
  mill_blade: {
    id: 'mill_blade',
    name: 'Pierre à aiguiser',
    effect: 'dégâts de Faux',
    maxLevel: 20, // x1.2 / lvl -> x38: ten levels from Apple to Berry, ten more with the Mushroom
    costs: {
      tart: [...climb(10, 4, 400), ...climb(10, 3000, 8000)],
      syrup: from(10, climb(10, 500, 1500)),
    },
  },
  mill_basket: {
    id: 'mill_basket',
    name: 'Paniers tressés',
    effect: 'quantité récoltée',
    maxLevel: 10, // +5% / lvl -> +50%
    costs: {
      soup: climb(10, 300, 2500),
      syrup: climb(10, 20, 800),
    },
  },
  mill_damp_soil: {
    id: 'mill_damp_soil',
    name: 'Terre humide',
    effect: 'durée de l’humidité',
    maxLevel: 10, // +10% / lvl -> soil stays damp twice as long (5.5s -> 11s)
    costs: {
      compote: climb(10, 8, 2000),
      jam: from(6, climb(4, 60, 600)),
    },
  },
  mill_wide_cut: {
    id: 'mill_wide_cut',
    name: 'Taille large',
    effect: 'de toucher une voisine',
    maxLevel: 10, // +1% / lvl -> 10% chance to also hit a neighbor
    costs: {
      turnover: climb(10, 5, 1200),
      jam: from(4, climb(6, 30, 800)),
    },
  },
  mill_crit: {
    id: 'mill_crit',
    name: 'Coup Critique',
    effect: 'chance de critique',
    maxLevel: 14, // 0% -> 35%
    costs: {
      flour: climb(14, 6, 5000),
      compote: from(5, climb(9, 60, 3000)),
      jam: from(8, climb(6, 100, 3000)),
      soup: from(10, climb(4, 300, 1800)),
    },
  },
  mill_crit_dmg: {
    id: 'mill_crit_dmg',
    name: 'Puissance Critique',
    effect: 'dégâts critiques',
    maxLevel: 34, // x2.0 -> x7.1
    costs: {
      bread: climb(34, 3, 1500),
      jam: from(10, climb(24, 15, 1500)),
      syrup: from(20, climb(14, 10, 900)),
    },
    requiresCrit: true,
  },
  mill_speed: {
    id: 'mill_speed',
    name: 'Vitesse de Meule',
    effect: 'vitesse du Moulin',
    maxLevel: 10, // x1 -> x3
    costs: {
      flour: climb(10, 10, 3000),
      turnover: from(5, climb(5, 40, 800)),
      soup: from(8, [20, 60]),
    },
  },
  mill_butterfly: {
    id: 'mill_butterfly',
    name: 'Abri à Papillons',
    effect: 'Papillons gardés hors ligne',
    maxLevel: 4, // 1 -> 5 kept
    costs: {
      bread: [20, 150, 700, 2500],
      turnover: from(2, [300, 0]),
      soup: from(3, [40]),
    },
  },
  mill_saving: {
    id: 'mill_saving',
    name: 'Meule économe',
    effect: 'par Farine',
    maxLevel: 8, // 200 -> 120 Wheat per Flour
    costs: {
      flour: climb(8, 15, 2500),
    },
  },
  mill_growth: {
    id: 'mill_growth',
    name: 'Terreau riche',
    effect: 'vitesse de pousse',
    maxLevel: 15, // +5% growth speed / lvl -> +75%
    costs: {
      compote: climb(15, 6, 2000),
      soup: from(10, climb(5, 20, 150)),
    },
  },
  mill_bee: {
    id: 'mill_bee',
    name: 'Long dard',
    effect: 'chance que l’Abeille touche une voisine',
    maxLevel: 10, // 25% chance that the Bee also hits a neighbor
    costs: {
      compote: climb(10, 10, 2000),
      jam: from(6, climb(4, 80, 700)),
    },
  },
  mill_giant: {
    id: 'mill_giant',
    name: 'Géantes généreuses',
    effect: 'récolte des Géantes',
    maxLevel: 20, // Giant yield x5 -> x10
    costs: {
      tart: climb(20, 3, 2500),
      soup: from(10, climb(10, 20, 1200)),
    },
  },
  mill_vat: {
    id: 'mill_vat',
    name: 'Grande Cuve',
    effect: 'par fournée, ingrédients compris',
    maxLevel: 20, // One more per batch each time: 1 -> 21
    costs: {
      flour: climb(20, 6, 4000),
      compote: from(2, climb(18, 15, 3000)),
    },
  },
  mill_offline: {
    id: 'mill_offline',
    name: 'Provisions',
    effect: 'hors ligne au maximum',
    maxLevel: 8, // 4h -> 8h
    costs: {
      bread: climb(8, 20, 1500),
      compote: climb(8, 20, 1500),
    },
  },
  mill_items: {
    id: 'mill_items',
    name: 'Conserves',
    effect: 'durée des objets',
    maxLevel: 20, // +50% item duration
    costs: {
      bread: climb(20, 6, 1200),
      jam: from(8, climb(12, 20, 1200)),
      syrup: from(14, climb(6, 30, 300)),
    },
  },
  mill_double: {
    id: 'mill_double',
    name: 'Double fournée',
    effect: 'de doubler la fournée',
    maxLevel: 10, // 20% chance to craft two
    costs: {
      flour: climb(10, 30, 3000),
      turnover: from(5, climb(5, 60, 800)),
    },
  },
  mill_amber: {
    id: 'mill_amber',
    name: 'Banquet',
    effect: 'Ambre au Prestige',
    maxLevel: 20, // +40% Amber
    costs: {
      tart: climb(20, 4, 3000),
      turnover: climb(20, 5, 2500),
      syrup: from(10, climb(10, 20, 900)),
    },
  },
};

export const MILL_UPGRADE_ORDER: readonly MillUpgradeId[] = [
  'mill_blade',
  'mill_basket',
  'mill_crit',
  'mill_crit_dmg',
  'mill_wide_cut',
  'mill_damp_soil',
  'mill_speed',
  'mill_vat',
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
