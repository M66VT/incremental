/** Every mechanic of the game, the upgrades that finish it, and what opens it. */
import {
  BEE_UPGRADES,
  CROPS,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  UPGRADES,
  WAVES,
} from '../../engine/config';
import type {
  BeeUpgradeId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeId,
} from '../../engine/types';
import { getBossMilestone } from './steps';

export type AnyUpgradeId = UpgradeId | PrestigeUpgradeId | ShopUpgradeId | BeeUpgradeId | MillUpgradeId;

export type MechanicId =
  | 'bench'
  | 'shop'
  | 'combo'
  | 'butterflies'
  | 'orchard'
  | 'reaper'
  | 'mill'
  | 'prestige1'
  | 'waterer'
  | 'market'
  | 'prestige2'
  | 'gleaner'
  | 'golden'
  | 'prestige3'
  | 'queen'
  | 'prestige4'
  | 'prestige5';

export interface Mechanic {
  id: MechanicId;
  name: string;
  /** Milestone that opens it, or `null` when it is there from the start. */
  opensWith: string | null;
  /** Will sell for real money: kept out of the relay between mechanics. */
  apart?: boolean;
  upgrades: readonly AnyUpgradeId[];
}

const FIRST_APPLE_WAVE = WAVES.find(({ mix }) => mix.apple)?.wave ?? CROPS.apple.startWave;

/** Each upgrade belongs to exactly one mechanic. */
export const MECHANICS: readonly Mechanic[] = [
  {
    id: 'bench',
    name: 'Établi',
    opensWith: null,
    upgrades: ['scythe_damage', 'water_power', 'harvest_yield', 'giant_chance', 'water_splash'],
  },
  {
    id: 'shop',
    name: 'Boutique',
    opensWith: getBossMilestone('amber_marmot'),
    apart: true,
    upgrades: ['shop_damage', 'shop_yield', 'shop_water', 'shop_gold', 'shop_capacity'],
  },
  {
    id: 'combo',
    name: 'Combo et Frénésie',
    opensWith: getBossMilestone('orchard_boar'),
    upgrades: ['prestige_combo', 'combo_window', 'prestige_frenzy'],
  },
  {
    id: 'butterflies',
    name: 'Papillons',
    opensWith: getBossMilestone('copper_fox'),
    upgrades: ['butterfly_chance', 'apple_butterfly', 'prestige_butterfly', 'mill_butterfly', 'mill_items'],
  },
  {
    id: 'orchard',
    name: 'Établi (Pommes)',
    opensWith: `Vague ${FIRST_APPLE_WAVE}`,
    upgrades: ['apple_xp', 'apple_crit', 'relentless', 'wide_cut'],
  },
  {
    id: 'reaper',
    name: 'Abeille Faucheuse',
    opensWith: getBossMilestone('golden_crow'),
    upgrades: ['bee_damage', 'bee_speed', 'mill_bee'],
  },
  {
    id: 'mill',
    name: 'Moulin',
    opensWith: getBossMilestone('granary_rat_king'),
    upgrades: [
      'mill_crit',
      'mill_crit_dmg',
      'mill_speed',
      'mill_saving',
      'mill_growth',
      'mill_giant',
      'mill_offline',
      'mill_double',
      'mill_amber',
    ],
  },
  {
    id: 'prestige1',
    name: 'Prestige, Palier 1',
    opensWith: getBossMilestone('bramble_hedgehog'),
    upgrades: [
      'extra_plot',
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
    opensWith: getBossMilestone('pond_toad'),
    upgrades: ['waterer_power', 'waterer_speed', 'damp_soil'],
  },
  {
    id: 'market',
    name: 'Marché (Établi en Or)',
    opensWith: getBossMilestone('merchant_badger'),
    upgrades: ['blade_temper', 'orchard_harvest', 'sale_gold'],
  },
  {
    id: 'prestige2',
    name: 'Prestige, Palier 2',
    opensWith: getBossMilestone('ember_salamander'),
    upgrades: ['extra_plot_2', 'prestige_memory', 'prestige_sweep', 'prestige_splash'],
  },
  {
    id: 'gleaner',
    name: 'Abeille Glaneuse',
    opensWith: getBossMilestone('hourglass_owl'),
    upgrades: ['gleaner_share'],
  },
  {
    id: 'golden',
    name: 'Cultures et parcelles dorées',
    opensWith: getBossMilestone('gilded_stag'),
    upgrades: ['prestige_golden', 'prestige_golden_plot'],
  },
  {
    id: 'prestige3',
    name: 'Prestige, Palier 3',
    opensWith: getBossMilestone('stone_tortoise'),
    upgrades: ['extra_plot_3'],
  },
  {
    id: 'queen',
    name: 'Reine des Abeilles',
    opensWith: getBossMilestone('hornet_queen'),
    upgrades: ['queen_power'],
  },
  {
    id: 'prestige4',
    name: 'Prestige, Palier 4',
    opensWith: getBossMilestone('iron_mole'),
    upgrades: ['extra_plot_4', 'prestige_bee', 'prestige_amber'],
  },
  {
    id: 'prestige5',
    name: 'Prestige, Palier 5',
    opensWith: getBossMilestone('frost_bear'),
    upgrades: ['extra_plot_5'],
  },
];

const MAX_LEVELS = new Map<string, number>(
  [UPGRADES, PRESTIGE_UPGRADES, SHOP_UPGRADES, BEE_UPGRADES, MILL_UPGRADES].flatMap((table) =>
    Object.values(table).map(({ id, maxLevel }): [string, number] => [id, maxLevel]),
  ),
);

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
