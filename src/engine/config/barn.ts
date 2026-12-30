/** Barn upgrades: big permanent goals paid in crops, then in crops and Gold. */
import type { BarnUpgradeId, CropId } from '../types';

export interface BarnCost {
  crops: Partial<Record<CropId, number>>;
  gold?: number;
}

export interface BarnUpgradeConfig {
  id: BarnUpgradeId;
  name: string;
  maxLevel: number;
  costs: BarnCost[];
}

/**
 * Plots 2 to 25. Each price is worth a stretch of harvest at the wave where the plot should be
 * bought: minutes for the first ones, hours for the last ones. Wheat is asked for until the end.
 */
const PLOT_COSTS: BarnCost[] = [
  // Plots 2 to 5: Wheat alone
  { crops: { wheat: 40 } },
  { crops: { wheat: 250 } },
  { crops: { wheat: 1500 } },
  { crops: { wheat: 5000 } },
  // Plots 6 to 9: Apples
  { crops: { apple: 40_000, wheat: 10_000 } },
  { crops: { apple: 150_000, wheat: 30_000 } },
  { crops: { apple: 1e6, wheat: 300_000 } },
  { crops: { apple: 8e6, wheat: 1.5e7 } },
  // Plots 10 to 13: Dew Berries, then Gold
  { crops: { berry: 1e7, apple: 5e7, wheat: 5e7 } },
  { crops: { berry: 1e8, apple: 1.5e8, wheat: 2e8 } },
  { crops: { berry: 1e9, apple: 5e8, wheat: 5e8 }, gold: 1e11 },
  { crops: { berry: 5e9, apple: 2e9, wheat: 1e9 }, gold: 1e12 },
  // Plots 14 to 17: Lantern Pumpkins, then Moon Grapes
  { crops: { pumpkin: 5e10, berry: 1e10, wheat: 3e9 }, gold: 1e14 },
  { crops: { pumpkin: 1e12, berry: 2e11, wheat: 1e10 }, gold: 1e16 },
  { crops: { grape: 5e13, pumpkin: 1e13, wheat: 1e12 }, gold: 1e18 },
  { crops: { grape: 1e15, pumpkin: 2e14, wheat: 5e13 }, gold: 1e19 },
  // Plots 18 to 21: Thunder Mushrooms
  { crops: { mushroom: 3e16, grape: 3e17, wheat: 3e16 }, gold: 3e21 },
  { crops: { mushroom: 5e17, grape: 2e18, wheat: 5e17 }, gold: 5e22 },
  { crops: { mushroom: 5e18, grape: 1.5e19, wheat: 3e18 }, gold: 5e23 },
  { crops: { mushroom: 1e20, grape: 2e20, wheat: 3e19 }, gold: 1e25 },
  // Plots 22 to 25: Star Lotus
  { crops: { lotus: 3e21, mushroom: 3e21, wheat: 1e21 }, gold: 3e27 },
  { crops: { lotus: 3e22, mushroom: 2e22, wheat: 1e22 }, gold: 3e28 },
  { crops: { lotus: 2e23, mushroom: 1e23, wheat: 5e22 }, gold: 2e29 },
  { crops: { lotus: 1e24, mushroom: 5e23, wheat: 3e23 }, gold: 1e30 },
];

export const BARN_UPGRADES: Record<BarnUpgradeId, BarnUpgradeConfig> = {
  barn_plot: {
    id: 'barn_plot',
    name: 'Case supplémentaire',
    maxLevel: PLOT_COSTS.length, // 1 -> 25 plots, the whole field
    costs: PLOT_COSTS,
  },
};

export const BARN_UPGRADE_ORDER: readonly BarnUpgradeId[] = ['barn_plot'];
