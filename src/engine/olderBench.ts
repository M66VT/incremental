/**
 * Bench of saves written before version 302. Upgrades that moved to another place are taken back,
 * and what they cost is given back.
 */
import type { CropId, UpgradeId } from './types';

export const OLDER_BENCH_VERSION = 301;

interface RetiredUpgrade {
  crop: CropId;
  maxLevel: number;
  first: number;
  growth: number;
}

/** Growth of a price that reaches a million Apples at the last level. */
const toMillion = (first: number, levels: number) => Math.pow(1e6 / first, 1 / (levels - 1));

const RETIRED: Record<string, RetiredUpgrade> = {
  apple_bee: { crop: 'apple', maxLevel: 10, first: 12, growth: toMillion(12, 10) },
};

function sumPrices({ maxLevel, first, growth }: RetiredUpgrade, level: number): number {
  let sum = 0;
  for (let i = 0; i < Math.min(level, maxLevel); i++) sum += Math.round(first * Math.pow(growth, i));
  return sum;
}

/** Levels to keep, and the crops to give back. */
export function convertOlderBench(
  raw: Record<string, unknown>,
  levels: Record<UpgradeId, number>,
): { levels: Record<UpgradeId, number>; refund: Partial<Record<CropId, number>> } {
  const refund: Partial<Record<CropId, number>> = {};
  for (const [id, retired] of Object.entries(RETIRED)) {
    const level = Math.floor(Number(raw[id]) || 0);
    if (level > 0) refund[retired.crop] = (refund[retired.crop] ?? 0) + sumPrices(retired, level);
  }
  return { levels: { ...levels }, refund };
}
