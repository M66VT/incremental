/** The Village: its land, its buildings, and the Road its convoy travels to feed the works. */
import type { VillageBuildingId, VillageFamily, VillageMaterialId } from '../types';

export const VILLAGE_COLS = 5;
export const VILLAGE_ROWS = 4;
export const VILLAGE_LOT_COUNT = VILLAGE_COLS * VILLAGE_ROWS;
/** Lots already cleared when the Village opens: the player clears the others, in the order they like. */
export const VILLAGE_FIRST_LOTS: readonly number[] = [6, 7, 11, 12];
/** Enough for a first house, before the convoy comes back. */
export const VILLAGE_FIRST_WOOD = 60;

export interface VillageMaterialConfig {
  id: VillageMaterialId;
  name: string;
  /** First stage of the Road where it is found. */
  fromStage: number;
}

export const VILLAGE_MATERIALS: Record<VillageMaterialId, VillageMaterialConfig> = {
  wood: { id: 'wood', name: 'Bois', fromStage: 1 },
  clay: { id: 'clay', name: 'Argile', fromStage: 5 },
  iron: { id: 'iron', name: 'Fer', fromStage: 11 },
};
export const VILLAGE_MATERIAL_ORDER: readonly VillageMaterialId[] = ['wood', 'clay', 'iron'];

/** The Village pays for itself: nothing from the fields, only what its convoy brings. */
export type VillagePrice = Partial<Record<VillageMaterialId, number>>;

/** Two figures are enough to read a price at a glance. */
function toRound(value: number): number {
  const unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(value)) - 1));
  return Math.round(value / unit) * unit;
}

/** From the first value to the last one. Below 1, `bend` makes it climb fast, then more and more slowly. */
const climb = (count: number, first: number, last: number, bend = 1) =>
  Array.from({ length: count }, (_, i) => toRound(first * Math.pow(last / first, Math.pow(i / (count - 1), bend))));

export const VILLAGE_MAX_LEVEL = 10;
const CLAY_FROM_LEVEL = 3;
const IRON_FROM_LEVEL = 6;
/** Clay and iron asked for each piece of wood: about what the convoy brings. */
const CLAY_SHARE = 0.6;
const IRON_SHARE = 0.3;
const PRICE_BEND = 0.65;

/** Price of every level, from the wood of the first one to the wood of the last one. */
function buildCosts(first: number, last: number): VillagePrice[] {
  return climb(VILLAGE_MAX_LEVEL, first, last, PRICE_BEND).map((wood, i) => ({
    wood,
    ...(i + 1 >= CLAY_FROM_LEVEL ? { clay: toRound(wood * CLAY_SHARE) } : {}),
    ...(i + 1 >= IRON_FROM_LEVEL ? { iron: toRound(wood * IRON_SHARE) } : {}),
  }));
}
/** Each other copy already at a level makes that level this much dearer for the next copy. */
export const VILLAGE_COPY_GROWTH = 1.5;

/** Seconds of work for each level: a minute for the first one, half a day for the last. */
export const VILLAGE_BUILD_SECONDS: readonly number[] = climb(VILLAGE_MAX_LEVEL, 60, 43_200);
/** Work done by each tap on the building site. */
export const VILLAGE_HAMMER_SECONDS = 2;

export interface VillageBuildingConfig {
  id: VillageBuildingId;
  name: string;
  family: VillageFamily;
  /** What its bonus improves. */
  effect: string;
  maxCopies: number;
  /** Best stage the convoy must have reached before it can be built. */
  fromStage: number;
  /** Bonus in percent: this much per level, or levels multiplying one another. */
  bonus: { step: number } | { growth: number };
  /** Buildings it wants right next to it. */
  likes: readonly VillageBuildingId[];
  costs: readonly VillagePrice[];
}

/** Some kinds make the Village itself grow, the others the fields: none ever does both. */
export const VILLAGE_BUILDINGS: Record<VillageBuildingId, VillageBuildingConfig> = {
  house: {
    id: 'house',
    name: 'Maison',
    family: 'village',
    effect: 'force du convoi',
    maxCopies: 6,
    fromStage: 1,
    bonus: { step: 25 },
    likes: ['hall', 'workshop'],
    costs: buildCosts(40, 130_000),
  },
  stable: {
    id: 'stable',
    name: 'Relais',
    family: 'village',
    effect: 'Vivres du convoi',
    maxCopies: 1,
    fromStage: 2,
    bonus: { step: 15 },
    likes: ['store'],
    costs: buildCosts(60, 400_000),
  },
  workshop: {
    id: 'workshop',
    name: 'Atelier',
    family: 'village',
    effect: 'vitesse des chantiers',
    maxCopies: 1,
    fromStage: 4,
    bonus: { step: 20 },
    likes: ['store', 'forge'],
    costs: buildCosts(400, 400_000),
  },
  store: {
    id: 'store',
    name: 'Dépôt',
    family: 'village',
    effect: 'matériaux rapportés',
    maxCopies: 2,
    fromStage: 6,
    bonus: { step: 10 },
    likes: ['stable', 'workshop'],
    costs: buildCosts(800, 350_000),
  },
  tower: {
    id: 'tower',
    name: 'Tour de guet',
    family: 'village',
    effect: 'force des éclats',
    maxCopies: 1,
    fromStage: 10,
    bonus: { step: 20 },
    likes: ['forge', 'stable'],
    costs: buildCosts(6_000, 600_000),
  },
  forge: {
    id: 'forge',
    name: 'Forge',
    family: 'farm',
    effect: 'dégâts de Faux',
    maxCopies: 1,
    fromStage: 1,
    bonus: { growth: 1.5 }, // -> x57
    likes: ['workshop', 'tower'],
    costs: buildCosts(50, 450_000),
  },
  well: {
    id: 'well',
    name: 'Puits',
    family: 'farm',
    effect: 'effet de l’arrosage',
    maxCopies: 1,
    fromStage: 3,
    bonus: { step: 30 }, // -> x4
    likes: ['house', 'apiary'],
    costs: buildCosts(150, 450_000),
  },
  hall: {
    id: 'hall',
    name: 'Halle',
    family: 'farm',
    effect: 'quantité récoltée',
    maxCopies: 1,
    fromStage: 8,
    bonus: { step: 20 }, // -> +200%, added to the other harvest bonuses
    likes: ['house', 'store'],
    costs: buildCosts(1_200, 500_000),
  },
  garden: {
    id: 'garden',
    name: 'Jardin à Papillons',
    family: 'farm',
    effect: 'Perles par Papillon',
    maxCopies: 1,
    fromStage: 11,
    bonus: { step: 10 }, // -> x2
    likes: ['well', 'apiary'],
    costs: buildCosts(3_000, 500_000),
  },
  apiary: {
    id: 'apiary',
    name: 'Miellerie',
    family: 'farm',
    effect: 'force des Abeilles',
    maxCopies: 1,
    fromStage: 12,
    bonus: { step: 30 }, // -> x4
    likes: ['well', 'hall'],
    costs: buildCosts(5_000, 550_000),
  },
  shrine: {
    id: 'shrine',
    name: 'Chapelle',
    family: 'farm',
    effect: 'Ambre des Prestiges',
    maxCopies: 1,
    fromStage: 15,
    bonus: { step: 20 }, // -> x3
    likes: ['tower', 'hall'],
    costs: buildCosts(12_000, 600_000),
  },
};
export const VILLAGE_BUILDING_ORDER: readonly VillageBuildingId[] = [
  'house',
  'stable',
  'workshop',
  'store',
  'tower',
  'forge',
  'well',
  'hall',
  'garden',
  'apiary',
  'shrine',
];
export const VILLAGE_FAMILIES: Record<VillageFamily, readonly VillageBuildingId[]> = {
  village: VILLAGE_BUILDING_ORDER.filter((id) => VILLAGE_BUILDINGS[id].family === 'village'),
  farm: VILLAGE_BUILDING_ORDER.filter((id) => VILLAGE_BUILDINGS[id].family === 'farm'),
};

/** Share of its own bonus that a building gains for each neighbour it likes. */
export const VILLAGE_NEIGHBOUR_PCT = 10;

/** Price of each lot cleared, whichever it is. */
export const VILLAGE_LAND_COSTS: readonly VillagePrice[] = climb(
  VILLAGE_LOT_COUNT - VILLAGE_FIRST_LOTS.length,
  60,
  300_000,
  PRICE_BEND,
).map((wood) => ({ wood }));

export const ROAD_OBSTACLES = 12; // Per stage, the last one bigger
export const ROAD_BIG_HP = 3;
export const ROAD_BIG_LOOT = 4;
export const ROAD_BASE_HP = 10;
export const ROAD_HP_GROWTH = 1.14;
/** One more unit per obstacle every so many stages after a material first shows up. */
export const ROAD_LOOT_STAGES = 6;
export const CONVOY_SUPPLIES = 300; // One is eaten by each strike, one strike a second
export const GLINT_WAIT_SECONDS = 10;
export const GLINT_SECONDS = 5;
export const GLINT_STRIKES = 15; // Free of supplies
