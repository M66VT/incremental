/** Mill goods and upgrades. */
import type { CropId, MillGoodId, MillUpgradeId } from '../types';

export interface MillGoodConfig {
  id: MillGoodId;
  name: string;
  shortName: string;
  stationName: string;
  inputKind: 'crop' | 'mill_good';
  inputId: CropId | MillGoodId;
  inputAmount: number;
  craftSeconds: number;
  description: string;
}

export const MILL_GOODS: Record<MillGoodId, MillGoodConfig> = {
  flour: {
    id: 'flour',
    name: 'Farine Dorée',
    shortName: 'Farine',
    stationName: 'Meule à Grain',
    inputKind: 'crop',
    inputId: 'wheat',
    inputAmount: 20,
    craftSeconds: 6,
    description: 'Moud 20 Blés sous la meule de pierre en 1 sac de Farine Dorée.',
  },
  bread: {
    id: 'bread',
    name: 'Pain Doré',
    shortName: 'Pain',
    stationName: 'Four du Moulin',
    inputKind: 'mill_good',
    inputId: 'flour',
    inputAmount: 3,
    craftSeconds: 10,
    description: 'Cuit 3 Farines Dorées au four pour obtenir 1 Pain Doré.',
  },
};

export const MILL_GOOD_ORDER: readonly MillGoodId[] = ['flour', 'bread'];

export interface MillUpgradeConfig {
  id: MillUpgradeId;
  name: string;
  costGood: MillGoodId;
  maxLevel: number;
  costs: number[];
  requiresCrit?: boolean;
}

/**
 * Permanent Mill upgrades (preserved across Prestige, crafted goods reset!):
 * - mill_crit: 100% Flour -> unlocks Critical Hits up to 25% (+2.5% / lvl, base x2 damage)
 * - mill_crit_dmg: 100% Bread (3 Flour -> 1 Bread) -> boosts Crit Multiplier x2.0 -> x3.5 (+15% / lvl)
 * - mill_speed: 100% Flour -> speeds up Mill crafting x1.0 -> x2.6 (+20% / lvl)
 * - mill_butterfly: 100% Bread -> one more Butterfly kept while away per level
 */
export const MILL_UPGRADES: Record<MillUpgradeId, MillUpgradeConfig> = {
  mill_crit: {
    id: 'mill_crit',
    name: 'Coup Critique',
    costGood: 'flour',
    maxLevel: 10, // 0% -> 25% (+2.5% / lvl)
    costs: [2, 4, 7, 11, 16, 23, 32, 44, 60, 80],
  },
  mill_crit_dmg: {
    id: 'mill_crit_dmg',
    name: 'Puissance Critique',
    costGood: 'bread',
    maxLevel: 10, // x2.0 -> x3.5 (+15% / lvl)
    costs: [1, 2, 4, 6, 9, 13, 18, 25, 34, 46],
    requiresCrit: true,
  },
  mill_speed: {
    id: 'mill_speed',
    name: 'Vitesse de Meule',
    costGood: 'flour',
    maxLevel: 8, // x1.0 -> x2.6 (+20% / lvl)
    costs: [3, 6, 11, 18, 28, 42, 62, 90],
  },
  mill_butterfly: {
    id: 'mill_butterfly',
    name: 'Abri à Papillons',
    costGood: 'bread',
    maxLevel: 4, // 1 -> 5 kept (+1 / lvl)
    costs: [10, 20, 40, 75],
  },
};

export const MILL_UPGRADE_ORDER: readonly MillUpgradeId[] = [
  'mill_crit',
  'mill_crit_dmg',
  'mill_speed',
  'mill_butterfly',
];
