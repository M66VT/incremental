/**
 * What saves of older versions get back, and what they may keep. From version 301, Bench upgrades
 * that moved to another place are refunded, and the core ones keep their strength on fewer levels.
 * The Shop levels that are no longer sold are refunded too. Until version 303, the core upgrades were
 * a single row each, whatever the crop.
 */
import { BENCH_FAMILIES, BENCH_FAMILY_ORDER, SHOP_UPGRADES, UPGRADES, type BenchFamilyId } from './config';
import type { CropId, UpgradeId } from './types';

export const OLDER_BENCH_VERSION = 301;
/** Harvests still multiplied one another, and stocks had no bound. */
export const OLDER_HARVEST_VERSION = 302;
/** Each core upgrade of the Bench was a single row. */
export const SINGLE_ROW_VERSION = 303;

/** What a save from before harvests were brought down keeps at most: prices were divided too. */
export const OLDER_STOCK_CAPS = { crops: 1e6, gold: 1e6, goods: 2000 } as const;

interface Price {
  first: number;
  growth: number;
}

/** Growth of a price that reaches a million Apples at the last level. */
const toMillion = (first: number, levels: number): Price => ({ first, growth: Math.pow(1e6 / first, 1 / (levels - 1)) });

const RETIRED: Record<string, { crop: CropId; maxLevel: number; price: Price; gold?: Price }> = {
  apple_bee: { crop: 'apple', maxLevel: 10, price: toMillion(12, 10) },
  apple_butterfly: { crop: 'apple', maxLevel: 20, price: toMillion(15, 20) },
  apple_crit: { crop: 'apple', maxLevel: 10, price: toMillion(40, 10) },
  wide_cut: { crop: 'apple', maxLevel: 10, price: toMillion(120, 10) },
  damp_soil: { crop: 'apple', maxLevel: 10, price: toMillion(150, 10) },
  sale_gold: { crop: 'apple', maxLevel: 10, price: toMillion(200, 10) },
  blade_temper: { crop: 'berry', maxLevel: 60, price: { first: 4000, growth: 1.58 }, gold: { first: 600, growth: 2.4 } },
  orchard_harvest: { crop: 'berry', maxLevel: 60, price: { first: 6000, growth: 1.58 }, gold: { first: 1000, growth: 2.4 } },
};

/** Apple levels of the core upgrades, and the later levels they were worth. */
const CORE_APPLES = {
  scythe_damage: { levels: 40, steps: 15 },
  water_power: { levels: 25, steps: 5 },
  harvest_yield: { levels: 27, steps: 10 },
} as const;

function sumPrices(count: number, { first, growth }: Price): number {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += Math.round(first * Math.pow(growth, i));
  return sum;
}

const WHEAT_LEVELS = 15;

/** Level in the single row of version 303, at least as strong as this one of version 301. */
function convertCoreLevel(id: BenchFamilyId, level: number): number {
  const later = level - WHEAT_LEVELS;
  if (later <= 0) return level;
  const { levels, steps } = CORE_APPLES[id];
  return WHEAT_LEVELS + (later <= levels ? Math.ceil((later * steps) / levels) : later - levels + steps);
}

/** Levels that each crop sold in the single row of version 303. */
const SINGLE_ROW_LEVELS: Record<BenchFamilyId, readonly number[]> = {
  scythe_damage: [WHEAT_LEVELS, 15, 12, 12, 12],
  water_power: [WHEAT_LEVELS, 5, 8, 8],
  harvest_yield: [WHEAT_LEVELS, 10, 10, 10, 10],
};

/** Shares a single row out between the rows of today, each crop finished to the same extent. */
export function splitCoreRows(levels: Record<UpgradeId, number>, readTotal: (id: BenchFamilyId) => number): void {
  for (const family of BENCH_FAMILY_ORDER) {
    let left = readTotal(family);
    BENCH_FAMILIES[family].forEach((id, i) => {
      const older = SINGLE_ROW_LEVELS[family][i];
      const taken = Math.min(left, older);
      levels[id] = Math.ceil((taken * UPGRADES[id].maxLevel) / older);
      left -= taken;
    });
  }
}

export interface BenchConversion {
  levels: Record<UpgradeId, number>;
  crops: Partial<Record<CropId, number>>;
  gold: number;
}

/** Levels to keep, and what to give back. */
export function convertOlderBench(raw: Record<string, unknown>, clamped: Record<UpgradeId, number>): BenchConversion {
  const read = (id: string) => Math.max(0, Math.floor(Number(raw[id]) || 0));
  const result: BenchConversion = { levels: { ...clamped }, crops: {}, gold: 0 };
  splitCoreRows(result.levels, (id) => convertCoreLevel(id, read(id)));
  for (const [id, { crop, maxLevel, price, gold }] of Object.entries(RETIRED)) {
    const count = Math.min(maxLevel, read(id));
    if (count === 0) continue;
    result.crops[crop] = (result.crops[crop] ?? 0) + sumPrices(count, price);
    if (gold) result.gold += sumPrices(count, gold);
  }
  return result;
}

/** Pearl prices from when the Shop sold up to forty levels. */
const OLDER_SHOP_COSTS: readonly number[] = [
  2, 3, 5, 8, 12, 18, 25, 35, 50, 70, 90, 115, 145, 180, 220, 265, 315, 370, 430, 500,
  ...Array.from({ length: 20 }, (_, i) => Math.round(560 * Math.pow(1.07, i))),
];

/** Pearls to give back for the levels above what the Shop still sells. */
export function refundOlderShop(raw: Record<string, unknown>): number {
  const stillSold: Record<string, number> = {
    shop_damage: SHOP_UPGRADES.shop_damage.maxLevel,
    shop_gold: SHOP_UPGRADES.shop_gold.maxLevel,
    shop_yield: 0,
  };
  return Object.entries(stillSold).reduce((sum, [id, max]) => {
    const level = Math.floor(Number(raw[id]) || 0);
    return sum + OLDER_SHOP_COSTS.slice(max, Math.max(max, level)).reduce((total, cost) => total + cost, 0);
  }, 0);
}
