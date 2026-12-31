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
 * bought: minutes for the first ones, hours for the last ones. Wheat is asked for until the end,
 * and no crop is ever asked for beyond a million.
 */
const PLOT_COSTS: BarnCost[] = [
  // Plots 2 to 5: Wheat alone
  { crops: { wheat: 40 } },
  { crops: { wheat: 250 } },
  { crops: { wheat: 1500 } },
  { crops: { wheat: 5000 } },
  // Plots 6 to 9: Apples
  { crops: { apple: 5000, wheat: 8000 } },
  { crops: { apple: 9000, wheat: 18_000 } },
  { crops: { apple: 20_000, wheat: 50_000 } },
  { crops: { apple: 60_000, wheat: 150_000 } },
  // Plots 10 to 13: Dew Berries, then Gold
  { crops: { berry: 15_000, apple: 65_000, wheat: 160_000 } },
  { crops: { berry: 30_000, apple: 80_000, wheat: 200_000 } },
  { crops: { berry: 60_000, apple: 110_000, wheat: 260_000 }, gold: 1e6 },
  { crops: { berry: 120_000, apple: 160_000, wheat: 340_000 }, gold: 4e6 },
  // Plots 14 to 17: Lantern Pumpkins, then Moon Grapes
  { crops: { pumpkin: 100_000, berry: 200_000, wheat: 450_000 }, gold: 1e7 },
  { crops: { pumpkin: 200_000, berry: 300_000, wheat: 500_000 }, gold: 2e7 },
  { crops: { grape: 150_000, pumpkin: 300_000, wheat: 525_000 }, gold: 5e7 },
  { crops: { grape: 300_000, pumpkin: 350_000, wheat: 550_000 }, gold: 1e8 },
  // Plots 18 to 21: Thunder Mushrooms
  { crops: { mushroom: 150_000, grape: 400_000, wheat: 600_000 }, gold: 2e8 },
  { crops: { mushroom: 250_000, grape: 450_000, wheat: 650_000 }, gold: 3e8 },
  { crops: { mushroom: 350_000, grape: 500_000, wheat: 700_000 }, gold: 4e8 },
  { crops: { mushroom: 500_000, grape: 600_000, wheat: 800_000 }, gold: 5e8 },
  // Plots 22 to 25: Star Lotus
  { crops: { lotus: 200_000, mushroom: 600_000, wheat: 850_000 }, gold: 7e8 },
  { crops: { lotus: 350_000, mushroom: 700_000, wheat: 900_000 }, gold: 1e9 },
  { crops: { lotus: 600_000, mushroom: 800_000, wheat: 950_000 }, gold: 1.5e9 },
  { crops: { lotus: 1e6, mushroom: 1e6, wheat: 1e6 }, gold: 2e9 },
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
