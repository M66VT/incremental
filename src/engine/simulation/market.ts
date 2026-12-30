/** Crop selling. */
import { CROP_ORDER, CROPS, SALE_GOLD_STEP_PCT } from '../config';
import type { CropId, FieldEvent, GameState } from '../types';
import { isMarketUnlocked } from './unlocks';

export function getSaleGoldBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * SALE_GOLD_STEP_PCT;
}

export function getShopGoldBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 10;
}

/** What the Bench and the Shop add to every sale. */
export function getSaleMultiplierAtLevels(benchLevel: number, shopLevel: number): number {
  return (1 + getSaleGoldBonusPct(benchLevel) / 100) * (1 + getShopGoldBonusPct(shopLevel) / 100);
}

/** Gold for one unit sold, bonuses included. */
export function getCropSellPrice(state: GameState, crop: CropId): number {
  const multiplier = getSaleMultiplierAtLevels(state.upgrades.sale_gold, state.shopUpgrades.shop_gold);
  return CROPS[crop].sellPrice * multiplier;
}

export function getMarketSellValue(state: GameState, crop: CropId, quantity: number): number {
  const qty = Math.max(0, Math.floor(quantity));
  // The tiny margin keeps float rounding from eating one Gold
  return Math.floor(qty * getCropSellPrice(state, crop) + 1e-6);
}

export function getTotalMarketSellValue(state: GameState): number {
  let total = 0;
  for (const crop of CROP_ORDER) {
    total += getMarketSellValue(state, crop, state.crops[crop]);
  }
  return total;
}

export function sellCrop(
  state: GameState,
  crop: CropId,
  quantity: number,
  events: FieldEvent[] = [],
): number {
  if (!isMarketUnlocked(state)) return 0;
  const available = Math.max(0, Math.floor(state.crops[crop]));
  const sold = Math.min(available, Math.max(0, Math.floor(quantity)));
  if (sold <= 0) return 0;

  const goldEarned = getMarketSellValue(state, crop, sold);
  state.crops[crop] -= sold;
  state.gold += goldEarned;
  state.totalGold += goldEarned;
  events.push({ kind: 'sell', crop, sold, goldEarned });
  return goldEarned;
}

export function sellAllCrops(state: GameState, events: FieldEvent[] = []): number {
  if (!isMarketUnlocked(state)) return 0;
  let earned = 0;
  for (const crop of CROP_ORDER) {
    earned += sellCrop(state, crop, state.crops[crop], events);
  }
  return earned;
}
