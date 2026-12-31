/**
 * Bench prices of saves written before version 301. Later levels were fewer and much cheaper: they
 * are taken back, and what they cost is given back.
 */
import { UPGRADES, UPGRADE_ORDER, WHEAT_LEVELS } from './config';
import type { CropId, UpgradeId } from './types';

export const OLDER_BENCH_VERSION = 300;

/** A fruit of today is worth this many of the older ones, from the Berry on. */
const FRUIT_WORTH = 5;

const CORE_PRICES: readonly { crop: CropId; first: number; last: number }[] = [
  { crop: 'apple', first: 12, last: 3000 },
  { crop: 'berry', first: 2000, last: 5e9 },
  { crop: 'pumpkin', first: 2e7, last: 2.5e11 },
  { crop: 'grape', first: 1e10, last: 6e14 },
  { crop: 'mushroom', first: 1e13, last: 1.3e17 },
  { crop: 'lotus', first: 5e15, last: 3e19 },
];
/** Levels paid with each crop, and their price compared with the Scythe. */
const CORE: Partial<Record<UpgradeId, { perCrop: number; share: number }>> = {
  scythe_damage: { perCrop: 15, share: 1 },
  water_power: { perCrop: 5, share: 1.6 },
  harvest_yield: { perCrop: 10, share: 1.3 },
};
const APPLE_ONLY: Partial<Record<UpgradeId, { first: number; growth: number }>> = {
  apple_xp: { first: 8, growth: 1.75 },
  apple_bee: { first: 12, growth: 2.4 },
  apple_butterfly: { first: 15, growth: 1.8 },
  apple_crit: { first: 40, growth: 2.4 },
  relentless: { first: 50, growth: 2 },
  wide_cut: { first: 120, growth: 2.6 },
  combo_window: { first: 100, growth: 3 },
  sale_gold: { first: 200, growth: 4 },
  damp_soil: { first: 150, growth: 4 },
};

function sumPrices(count: number, first: number, growth: number): number {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += Math.round(first * Math.pow(growth, i));
  return sum;
}

/** Levels to keep, and the crops to give back. */
export function takeBackOlderLevels(levels: Record<UpgradeId, number>): {
  levels: Record<UpgradeId, number>;
  refund: Partial<Record<CropId, number>>;
} {
  const kept = { ...levels };
  const refund: Partial<Record<CropId, number>> = {};
  const giveBack = (crop: CropId, amount: number) => {
    if (amount > 0) refund[crop] = (refund[crop] ?? 0) + Math.floor(crop === 'apple' ? amount : amount / FRUIT_WORTH);
  };
  for (const id of UPGRADE_ORDER) {
    const core = CORE[id];
    const apple = APPLE_ONLY[id];
    if (core) {
      kept[id] = Math.min(levels[id], WHEAT_LEVELS);
      CORE_PRICES.forEach(({ crop, first, last }, i) => {
        const count = Math.min(core.perCrop, levels[id] - WHEAT_LEVELS - i * core.perCrop);
        giveBack(crop, sumPrices(count, first * core.share, Math.pow(last / first, 1 / (core.perCrop - 1))));
      });
    } else if (apple) {
      kept[id] = 0;
      giveBack('apple', sumPrices(Math.min(levels[id], UPGRADES[id].maxLevel), apple.first, apple.growth));
    }
  }
  return { levels: kept, refund };
}
