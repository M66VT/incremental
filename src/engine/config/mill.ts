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
  // The last two use up goods as well: old crops still count at the end of the journey
  stew: {
    id: 'stew',
    name: 'Poêlée de Foudre',
    shortName: 'Poêlée',
    stationName: 'Poêle à Éclairs',
    inputs: [
      { kind: 'crop', id: 'mushroom', amount: 1000 },
      { kind: 'mill_good', id: 'bread', amount: 2 },
    ],
    craftSeconds: 14_400,
    pearls: 600,
  },
  tea: {
    id: 'tea',
    name: 'Thé d’Étoile',
    shortName: 'Thé',
    stationName: 'Théière Étoilée',
    inputs: [
      { kind: 'crop', id: 'lotus', amount: 1000 },
      { kind: 'mill_good', id: 'jam', amount: 1 },
    ],
    craftSeconds: 14_400,
    pearls: 700,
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
  'stew',
  'tea',
];

export interface MillUpgradeConfig {
  id: MillUpgradeId;
  name: string;
  /** What the numbers of the row stand for. */
  effect: string;
  maxLevel: number;
  minWave: number; // Hidden until the player has reached this wave, in any cycle
  /** Price of each level, for every good it takes. 0 when a level does without that good. */
  costs: Partial<Record<MillGoodId, readonly number[]>>;
  requiresCrit?: boolean; // Hidden until the first level of Critical Hits
}

/** Amounts of one good: none before level `start`, then an even climb up to the last level. */
function climb(levels: number, [start, first, last]: readonly [number, number, number]): number[] {
  const steps = Math.max(1, levels - start - 1);
  return Array.from({ length: levels }, (_, level) =>
    level < start ? 0 : Math.round(first * Math.pow(last / first, (level - start) / steps)),
  );
}

type Climbs = Partial<Record<MillGoodId, readonly [start: number, first: number, last: number]>>;

function priced(config: Omit<MillUpgradeConfig, 'costs'>, climbs: Climbs): MillUpgradeConfig {
  const costs: MillUpgradeConfig['costs'] = {};
  for (const good of MILL_GOOD_ORDER) {
    const path = climbs[good];
    if (path) costs[good] = climb(config.maxLevel, path);
  }
  return { ...config, costs };
}

/**
 * Permanent Mill upgrades. Each crop opens its own, one after the other, paid with its good and two older ones at most, so
 * the Mill always has something new to sell until the last crop, and no good ever becomes useless.
 */
export const MILL_UPGRADES: Record<MillUpgradeId, MillUpgradeConfig> = {
  // Opened by the Mill itself, with Wheat
  mill_crit: priced(
    { id: 'mill_crit', name: 'Coup Critique', effect: 'chance de critique', maxLevel: 14, minWave: 1 }, // +1.5% / lvl -> +21%, on top of the Bench
    { flour: [0, 6, 12000], compote: [5, 60, 6000], soup: [10, 300, 3000] },
  ),
  mill_crit_dmg: priced(
    { id: 'mill_crit_dmg', name: 'Puissance Critique', effect: 'dégâts critiques', maxLevel: 34, minWave: 16, requiresCrit: true }, // +0.1 / lvl -> x5.4, on top of the Bench
    { bread: [0, 3, 6000], jam: [10, 15, 4000], stew: [22, 60, 900] },
  ),
  mill_vat: priced(
    { id: 'mill_vat', name: 'Grande Cuve', effect: 'par fournée, ingrédients compris', maxLevel: 20, minWave: 1 }, // One more per batch each time: 1 -> 21
    { flour: [0, 6, 12000], compote: [2, 15, 8000], syrup: [14, 100, 1500] },
  ),
  mill_saving: priced(
    { id: 'mill_saving', name: 'Meule économe', effect: 'par Farine', maxLevel: 8, minWave: 17 }, // 200 -> 120 Wheat per Flour
    { flour: [0, 15, 8000], jam: [5, 200, 1500] },
  ),
  // With Apples
  mill_blade: priced(
    { id: 'mill_blade', name: 'Pierre à aiguiser', effect: 'dégâts de Faux', maxLevel: 20, minWave: 15 }, // x1.2 / lvl -> x38
    { tart: [0, 4, 9000], syrup: [10, 300, 2000], stew: [15, 200, 1200] },
  ),
  mill_speed: priced(
    { id: 'mill_speed', name: 'Vitesse de Meule', effect: 'vitesse du Moulin', maxLevel: 10, minWave: 16 }, // x1 -> x3
    { flour: [0, 10, 9000], turnover: [5, 40, 2500], soup: [7, 100, 900] },
  ),
  mill_damp_soil: priced(
    { id: 'mill_damp_soil', name: 'Terre humide', effect: 'durée de l’humidité', maxLevel: 10, minWave: 19 }, // Soil stays damp twice as long (5.5s -> 11s)
    { compote: [0, 8, 8000], jam: [5, 60, 2500], syrup: [8, 300, 800] },
  ),
  mill_growth: priced(
    { id: 'mill_growth', name: 'Terreau riche', effect: 'vitesse de pousse', maxLevel: 15, minWave: 18 }, // +5% / lvl -> +75%
    { compote: [0, 6, 9000], soup: [9, 60, 1500], stew: [13, 200, 500] },
  ),
  // With Berries
  mill_wide_cut: priced(
    { id: 'mill_wide_cut', name: 'Taille large', effect: 'de toucher une voisine', maxLevel: 10, minWave: 20 }, // +1% / lvl -> 10% chance to also hit a neighbor
    { jam: [0, 10, 3000], turnover: [0, 5, 3000], syrup: [6, 150, 1200] },
  ),
  mill_giant: priced(
    { id: 'mill_giant', name: 'Géantes généreuses', effect: 'récolte des Géantes', maxLevel: 20, minWave: 22 }, // Giant yield x5 -> x10
    { jam: [0, 4, 3000], tart: [0, 3, 7000], stew: [13, 60, 1000] },
  ),
  mill_items: priced(
    { id: 'mill_items', name: 'Conserves', effect: 'durée des objets', maxLevel: 20, minWave: 24 }, // +50% item duration
    { jam: [0, 5, 3000], bread: [0, 6, 6000], tea: [14, 40, 700] },
  ),
  mill_offline: priced(
    { id: 'mill_offline', name: 'Provisions', effect: 'hors ligne au maximum', maxLevel: 8, minWave: 26 }, // 4h -> 8h
    { jam: [0, 15, 1500], bread: [0, 20, 5000], soup: [5, 200, 900] },
  ),
  mill_clover: priced(
    { id: 'mill_clover', name: 'Tisane de trèfle', effect: 'chance de morceau de trèfle', maxLevel: 10, minWave: 29 }, // +6% / lvl -> x1.6
    { jam: [0, 15, 3000], turnover: [0, 20, 3000] },
  ),
  // With Pumpkins
  mill_basket: priced(
    { id: 'mill_basket', name: 'Paniers tressés', effect: 'quantité récoltée', maxLevel: 10, minWave: 32 }, // +5% / lvl -> +50%
    { soup: [0, 100, 3000], compote: [0, 300, 8000], syrup: [4, 60, 1500] },
  ),
  mill_nectar: priced(
    { id: 'mill_nectar', name: 'Nectar sucré', effect: 'Papillons à Perles par culture', maxLevel: 20, minWave: 33 }, // +0.01% / lvl -> +0.2%
    { soup: [0, 15, 2500], jam: [0, 30, 6000], stew: [12, 60, 900] },
  ),
  mill_bee: priced(
    { id: 'mill_bee', name: 'Long dard', effect: 'chance que l’Abeille touche une voisine', maxLevel: 10, minWave: 34 }, // 25% chance that the Bee also hits a neighbor
    { soup: [0, 30, 2000], turnover: [0, 60, 3000], stew: [7, 200, 700] },
  ),
  mill_butterfly: priced(
    { id: 'mill_butterfly', name: 'Abri à Papillons', effect: 'Papillons gardés hors ligne', maxLevel: 4, minWave: 36 }, // 1 -> 5 kept
    { soup: [0, 30, 800], bread: [0, 100, 4000] },
  ),
  mill_double: priced(
    { id: 'mill_double', name: 'Double fournée', effect: 'de doubler la fournée', maxLevel: 10, minWave: 38 }, // 20% chance to craft two
    { soup: [0, 30, 2000], flour: [0, 500, 10000], syrup: [6, 150, 900] },
  ),
  // With Grapes
  mill_amber: priced(
    { id: 'mill_amber', name: 'Banquet', effect: 'Ambre au Prestige', maxLevel: 20, minWave: 46 }, // +40% Amber
    { syrup: [0, 10, 1500], tart: [0, 30, 12000], tea: [14, 50, 800] },
  ),
  mill_lunch: priced(
    { id: 'mill_lunch', name: 'Panier-repas', effect: 'Vivres du convoi', maxLevel: 15, minWave: 48 }, // +60% supplies
    { syrup: [0, 15, 1500], bread: [0, 150, 14000], stew: [9, 50, 800] },
  ),
  mill_wax: priced(
    { id: 'mill_wax', name: 'Cire dorée', effect: 'dégâts de la Faucheuse', maxLevel: 15, minWave: 51 }, // +150% damage
    { syrup: [0, 15, 1500], jam: [0, 60, 10000], tea: [10, 50, 700] },
  ),
  // With Mushrooms
  mill_thunder: priced(
    { id: 'mill_thunder', name: 'Coup de Foudre', effect: 'qu’un critique compte double', maxLevel: 10, minWave: 62 }, // 30% of critical hits
    { stew: [0, 40, 1500], syrup: [0, 100, 2000], bread: [0, 1000, 20000] },
  ),
  mill_feast: priced(
    { id: 'mill_feast', name: 'Festin', effect: 'durée de la Frénésie', maxLevel: 10, minWave: 65 }, // +4 s
    { stew: [0, 40, 1500], soup: [0, 150, 3000], tart: [0, 800, 15000] },
  ),
  // With Lotus
  mill_infusion: priced(
    { id: 'mill_infusion', name: 'Infusion d’Ambre', effect: 'vitesse de mûrissement de l’Ambre', maxLevel: 10, minWave: 80 }, // Twice as fast
    { tea: [0, 40, 1500], stew: [0, 80, 1500], turnover: [0, 1000, 12000] },
  ),
  mill_golden: priced(
    { id: 'mill_golden', name: 'Récolte dorée', effect: 'récolte des cultures dorées', maxLevel: 10, minWave: 83 }, // x10 -> x15
    { tea: [0, 40, 1500], syrup: [0, 150, 2000], flour: [0, 3000, 30000] },
  ),
};

export const MILL_UPGRADE_ORDER: readonly MillUpgradeId[] = [
  // Opened by the Mill itself, with Wheat
  'mill_crit',
  'mill_crit_dmg',
  'mill_vat',
  'mill_saving',
  // With Apples
  'mill_blade',
  'mill_speed',
  'mill_damp_soil',
  'mill_growth',
  // With Berries
  'mill_wide_cut',
  'mill_giant',
  'mill_items',
  'mill_offline',
  'mill_clover',
  // With Pumpkins
  'mill_basket',
  'mill_nectar',
  'mill_bee',
  'mill_butterfly',
  'mill_double',
  // With Grapes
  'mill_amber',
  'mill_lunch',
  'mill_wax',
  // With Mushrooms
  'mill_thunder',
  'mill_feast',
  // With Lotus
  'mill_infusion',
  'mill_golden',
];
