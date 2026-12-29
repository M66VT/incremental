/** Every mechanic of the game, the upgrades that finish it, and what opens it. */
import {
  BEE_UPGRADES,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  UPGRADES,
} from '../../engine/config';
import type {
  BeeUpgradeId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeId,
} from '../../engine/types';

export type AnyUpgradeId = UpgradeId | PrestigeUpgradeId | ShopUpgradeId | BeeUpgradeId | MillUpgradeId;

export type MechanicId =
  | 'bench'
  | 'shop'
  | 'prestige1'
  | 'butterflies'
  | 'reaper'
  | 'mill'
  | 'orchard'
  | 'prestige2'
  | 'waterer'
  | 'market';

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
    name: 'Établi (Blé)',
    opensWith: null,
    upgrades: ['scythe_damage', 'water_power', 'harvest_yield', 'giant_chance', 'water_splash'],
  },
  {
    id: 'shop',
    name: 'Boutique',
    opensWith: 'Boss 1',
    apart: true,
    upgrades: ['shop_damage', 'shop_water', 'shop_capacity'],
  },
  {
    id: 'prestige1',
    name: 'Prestige, Palier 1',
    opensWith: 'Boss 2',
    upgrades: [
      'extra_plot',
      'prestige_combo',
      'prestige_damage',
      'prestige_water',
      'prestige_xp',
      'prestige_giant',
    ],
  },
  {
    id: 'butterflies',
    name: 'Papillons',
    opensWith: 'Boss 3',
    upgrades: [
      'butterfly_chance',
      'apple_butterfly',
      'prestige_butterfly',
      'mill_butterfly',
      'mill_items',
    ],
  },
  {
    id: 'reaper',
    name: 'Abeille Faucheuse',
    opensWith: 'Boss 4',
    upgrades: ['bee_damage', 'bee_speed', 'mill_bee'],
  },
  {
    id: 'mill',
    name: 'Moulin',
    opensWith: 'Boss 5',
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
    id: 'orchard',
    name: 'Établi (Pommes)',
    opensWith: 'Vague 8',
    upgrades: ['apple_xp', 'apple_crit', 'relentless', 'wide_cut', 'combo_window'],
  },
  {
    id: 'prestige2',
    name: 'Prestige, Palier 2',
    opensWith: 'Boss 6',
    upgrades: ['extra_plot_2', 'prestige_sweep', 'prestige_splash'],
  },
  {
    id: 'waterer',
    name: 'Abeille Arroseuse',
    opensWith: 'Boss 7',
    upgrades: ['waterer_power', 'waterer_speed', 'damp_soil'],
  },
  {
    id: 'market',
    name: 'Marché (Établi en Or)',
    opensWith: 'Boss 8',
    upgrades: ['blade_temper', 'orchard_harvest', 'sale_gold'],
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
