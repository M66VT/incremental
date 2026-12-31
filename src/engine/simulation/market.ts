/** Crop selling, and the upgrades it pays for. */
import { CROP_ORDER, CROPS, MARKET_UPGRADE_ORDER, MARKET_UPGRADES, SALE_GOLD_STEP_PCT } from '../config';
import type { BuyMode, CropId, FieldEvent, GameState, MarketUpgradeId } from '../types';
import { isMarketUnlocked } from './unlocks';

export function getSaleGoldBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * SALE_GOLD_STEP_PCT;
}

export function getShopGoldBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 10;
}

/** What the Market and the Shop add to every sale. */
export function getSaleMultiplierAtLevels(marketLevel: number, shopLevel: number): number {
  return (1 + getSaleGoldBonusPct(marketLevel) / 100) * (1 + getShopGoldBonusPct(shopLevel) / 100);
}

/** Gold for one unit sold, bonuses included. */
export function getCropSellPrice(state: GameState, crop: CropId): number {
  const multiplier = getSaleMultiplierAtLevels(state.marketUpgrades.market_sale, state.shopUpgrades.shop_gold);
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

export interface BulkMarketQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getMarketBulkQuote(state: GameState, id: MarketUpgradeId, mode: BuyMode): BulkMarketQuote {
  const { costs, maxLevel } = MARKET_UPGRADES[id];
  const level = state.marketUpgrades[id];
  const remaining = maxLevel - level;
  if (remaining <= 0) return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  const costOf = (count: number) => costs.slice(level, level + count).reduce((sum, cost) => sum + cost, 0);
  let count = Math.min(remaining, mode === '5' ? 5 : 1);
  if (mode === 'max') {
    while (count < remaining && costOf(count + 1) <= state.gold) count += 1;
  }
  const totalCost = costOf(count);
  return { count, totalCost, canAfford: isMarketUnlocked(state) && state.gold >= totalCost, maxed: false };
}

/** Buys one level, five or as many as possible. Returns how many levels were bought. */
export function buyMarketUpgradeBulk(
  state: GameState,
  id: MarketUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getMarketBulkQuote(state, id, mode);
  if (!quote.canAfford) return 0;
  state.gold -= quote.totalCost;
  state.marketUpgrades[id] += quote.count;
  events.push({ kind: 'market_upgrade', id, level: state.marketUpgrades[id] });
  return quote.count;
}

export function hasAnyMarketAction(state: GameState): boolean {
  return MARKET_UPGRADE_ORDER.some((id) => getMarketBulkQuote(state, id, '1').canAfford);
}
