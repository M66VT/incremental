/** Every mechanic of the game, the upgrades that finish it, and what opens it. */
import {
  BARN_UPGRADES,
  BEE_UPGRADES,
  BENCH_FAMILIES,
  MARKET_UPGRADES,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  TALENT_ORDER,
  TALENTS,
  UPGRADES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
} from '../../engine/config';
import type {
  BarnUpgradeId,
  MarketUpgradeId,
  BeeUpgradeId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  TalentId,
  UpgradeId,
  VillageBuildingId,
} from '../../engine/types';
import { getBossMilestone } from './steps';

export type AnyUpgradeId = UpgradeId | PrestigeUpgradeId | ShopUpgradeId | BeeUpgradeId | MillUpgradeId | BarnUpgradeId | MarketUpgradeId | TalentId | VillageBuildingId;

export type MechanicId =
  | 'bench'
  | 'shop'
  | 'barn'
  | 'combo'
  | 'butterflies'
  | 'talents'
  | 'reaper'
  | 'mill'
  | 'prestige1'
  | 'waterer'
  | 'market'
  | 'village'
  | 'prestige2'
  | 'gleaner'
  | 'golden'
  | 'queen'
  | 'prestige4';

export interface Mechanic {
  id: MechanicId;
  name: string;
  /** Milestone that opens it, or `null` when it is there from the start. */
  opensWith: string | null;
  /** Will sell for real money: kept out of the relay between mechanics. */
  apart?: boolean;
  upgrades: readonly AnyUpgradeId[];
}

/** Each upgrade belongs to exactly one mechanic. */
export const MECHANICS: readonly Mechanic[] = [
  {
    id: 'bench',
    name: 'Établi',
    opensWith: null,
    upgrades: [...Object.values(BENCH_FAMILIES).flat(), 'giant_chance', 'water_splash', 'apple_xp', 'crit_chance', 'crit_power', 'relentless'],
  },
  {
    id: 'shop',
    name: 'Boutique',
    opensWith: getBossMilestone('amber_marmot'),
    apart: true,
    upgrades: ['shop_damage', 'shop_water', 'shop_gold', 'shop_capacity', 'shop_talent'],
  },
  {
    id: 'barn',
    name: 'Grange',
    opensWith: getBossMilestone('barn_ram'),
    upgrades: ['barn_plot'],
  },
  {
    id: 'combo',
    name: 'Combo et Frénésie',
    opensWith: getBossMilestone('orchard_boar'),
    upgrades: [
      'prestige_combo',
      'combo_window',
      'prestige_frenzy',
      'prestige_ardor',
      'prestige_combo_time',
      'prestige_combo_cap',
      'prestige_second_wind',
    ],
  },
  {
    id: 'butterflies',
    name: 'Papillons',
    opensWith: getBossMilestone('copper_fox'),
    upgrades: ['butterfly_chance', 'prestige_butterfly', 'mill_butterfly', 'mill_items', 'mill_nectar', 'prestige_nacre'],
  },
  {
    id: 'talents',
    name: 'Talents',
    opensWith: getBossMilestone('copper_fox'),
    upgrades: TALENT_ORDER,
  },
  {
    id: 'reaper',
    name: 'Abeille Faucheuse',
    opensWith: getBossMilestone('amber_marmot'),
    upgrades: ['bee_vigor', 'bee_damage', 'bee_speed', 'mill_bee', 'bee_crit'],
  },
  {
    id: 'mill',
    name: 'Moulin',
    opensWith: getBossMilestone('granary_rat_king'),
    upgrades: [
      'mill_blade',
      'mill_basket',
      'mill_wide_cut',
      'mill_damp_soil',
      'mill_crit',
      'mill_crit_dmg',
      'mill_speed',
      'mill_saving',
      'mill_growth',
      'mill_giant',
      'mill_offline',
      'mill_clover',
      'mill_vat',
      'mill_double',
      'mill_amber',
      'mill_lunch',
      'mill_wax',
      'mill_thunder',
      'mill_feast',
      'mill_infusion',
      'mill_golden',
    ],
  },
  {
    id: 'prestige1',
    name: 'Prestige, Palier 1',
    opensWith: getBossMilestone('bramble_hedgehog'),
    upgrades: [
      'prestige_damage',
      'prestige_yield',
      'prestige_water',
      'prestige_xp',
      'prestige_giant',
    ],
  },
  {
    id: 'waterer',
    name: 'Abeille Arroseuse',
    opensWith: getBossMilestone('golden_crow'),
    upgrades: ['waterer_power', 'waterer_speed', 'waterer_drop', 'waterer_dew'],
  },
  {
    id: 'market',
    name: 'Marché',
    opensWith: getBossMilestone('merchant_badger'),
    upgrades: ['market_basket', 'market_blade', 'market_sale'],
  },
  {
    id: 'village',
    name: 'Village',
    opensWith: getBossMilestone('silk_spider'),
    upgrades: VILLAGE_BUILDING_ORDER,
  },
  {
    id: 'prestige2',
    name: 'Prestige, Palier 2',
    opensWith: getBossMilestone('ember_salamander'),
    upgrades: ['prestige_memory', 'prestige_sweep', 'prestige_splash'],
  },
  {
    id: 'gleaner',
    name: 'Abeille Glaneuse',
    opensWith: getBossMilestone('hourglass_owl'),
    upgrades: ['gleaner_share', 'gleaner_double', 'gleaner_lure'],
  },
  {
    id: 'golden',
    name: 'Cultures et parcelles dorées',
    opensWith: getBossMilestone('gilded_stag'),
    upgrades: ['prestige_golden', 'prestige_golden_plot'],
  },
  {
    id: 'queen',
    name: 'Reine des Abeilles',
    opensWith: getBossMilestone('hornet_queen'),
    upgrades: ['queen_power', 'queen_swarm'],
  },
  {
    id: 'prestige4',
    name: 'Prestige, Palier 4',
    opensWith: getBossMilestone('iron_mole'),
    upgrades: ['prestige_bee', 'prestige_zeal', 'prestige_spring', 'prestige_long_memory', 'prestige_amber'],
  },
];

/** Levels of a building count all its copies together. */
const VILLAGE_LEVELS = Object.values(VILLAGE_BUILDINGS).map(({ id, maxCopies, costs }): [string, number] => [
  id,
  maxCopies * costs.length,
]);

const MAX_LEVELS = new Map<string, number>([
  ...VILLAGE_LEVELS,
  ...[UPGRADES, PRESTIGE_UPGRADES, SHOP_UPGRADES, BEE_UPGRADES, MILL_UPGRADES, BARN_UPGRADES, MARKET_UPGRADES, TALENTS].flatMap((table) =>
    Object.values(table).map(({ id, maxLevel }): [string, number] => [id, maxLevel]),
  ),
]);

/** 0 for an upgrade that no longer exists, as an old log may name one. */
export function getMaxLevel(id: string): number {
  return MAX_LEVELS.get(id) ?? 0;
}

export const ALL_UPGRADE_IDS: readonly string[] = [...MAX_LEVELS.keys()];

export function isMechanicId(value: string): value is MechanicId {
  return MECHANICS.some(({ id }) => id === value);
}

export function getMechanic(id: MechanicId): Mechanic {
  return MECHANICS.find((mechanic) => mechanic.id === id)!;
}
