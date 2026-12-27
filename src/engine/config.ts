import type { UpgradeId } from './types';

export const SAVE_VERSION = 200;
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;

export const STUBBLE_DURATION_SECONDS = 0.55;
export const HARVEST_COMBO_WINDOW_SECONDS = 2.1;
export const BLOOM_COMBO_WINDOW_SECONDS = 1.6;
export const WETNESS_DECAY_PER_SECOND = 0.22; // ~4.5s damp glistening soil

export const BASE_PLOT_GROWTH_SECONDS = 6.5;
export const BASE_PLOT_HP = 30;

// Centered organic expansion on a 5x5 courtyard:
// Tier 0: 3x3 center (9 active plots immediately for instant 1-thumb sweeping!)
// Tier 1: 4x4 (16 active plots)
// Tier 2: 5x5 (25 active plots)
export const FIELD_TIERS: readonly number[][] = [
  // Center 3x3 (rows 1..3, cols 1..3)
  [6, 7, 8, 11, 12, 13, 16, 17, 18],
  // Expand to 4x4 (rows 0..3, cols 0..3)
  [0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18],
  // Full 5x5 (all 25 plots)
  Array.from({ length: PLOT_COUNT }, (_, i) => i),
];

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  shortTag: string;
  maxLevel: number;
  costs: number[];
}

function expCosts(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe: {
    id: 'scythe',
    name: 'Tranchant',
    shortTag: 'Dégâts & Crit',
    maxLevel: 15,
    costs: expCosts(15, 8, 1.55),
  },
  watering: {
    id: 'watering',
    name: 'Arrosoir',
    shortTag: 'Eau & Rosée',
    maxLevel: 15,
    costs: expCosts(15, 8, 1.52),
  },
  soil: {
    id: 'soil',
    name: 'Terreau',
    shortTag: 'Pousse & Dorés',
    maxLevel: 15,
    costs: expCosts(15, 10, 1.58),
  },
  field: {
    id: 'field',
    name: 'Bornage',
    shortTag: 'Champ 3×3 → 5×5',
    maxLevel: 2,
    costs: [45, 220],
  },
};

export const UPGRADE_ORDER: readonly UpgradeId[] = ['scythe', 'watering', 'soil', 'field'];
