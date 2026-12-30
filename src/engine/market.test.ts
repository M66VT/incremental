import { describe, expect, it } from 'vitest';
import { CROPS, CROP_ORDER, SALE_GOLD_STEP_PCT, SHOP_UPGRADES, UPGRADES } from './config';
import {
  createInitialState,
  getMarketSellValue,
  getShopGoldBonusPct,
  getTotalMarketSellValue,
  isBenchUpgradeRevealed,
  isMarketUnlocked,
  sellAllCrops,
  sellCrop,
} from './simulation';
import { cropCounts, stateAfter } from './testStates';

describe('Market', () => {
  it('opens with the Merchant Badger', () => {
    const state = createInitialState(() => 0.5);
    state.crops.wheat = 100;
    expect(isMarketUnlocked(state)).toBe(false);
    expect(sellCrop(state, 'wheat', 100)).toBe(0);
    expect(sellAllCrops(state)).toBe(0);

    const open = stateAfter('merchant_badger');
    expect(isMarketUnlocked(open)).toBe(true);
    for (const id of ['blade_temper', 'orchard_harvest', 'sale_gold'] as const) {
      expect(isBenchUpgradeRevealed(state, id)).toBe(false);
      expect(isBenchUpgradeRevealed(open, id)).toBe(true);
    }
  });

  it('buys every crop at its own price, newer ones for more', () => {
    const state = stateAfter('merchant_badger');
    for (const crop of CROP_ORDER) state.crops[crop] = 10.5; // The Gleaner brings fractions
    const expected = CROP_ORDER.reduce((sum, crop) => sum + 10 * CROPS[crop].sellPrice, 0);
    expect(getTotalMarketSellValue(state)).toBe(expected);
    expect(sellAllCrops(state)).toBe(expected);
    expect(state).toMatchObject({ gold: expected, totalGold: expected });
    for (const crop of CROP_ORDER) expect(state.crops[crop]).toBeCloseTo(0.5, 6);
    const prices = CROP_ORDER.map((crop) => CROPS[crop].sellPrice);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('sells no more than what is owned', () => {
    const state = stateAfter('merchant_badger');
    state.crops = cropCounts({ wheat: 3 });
    expect(sellCrop(state, 'wheat', 1e9)).toBe(3 * CROPS.wheat.sellPrice);
    expect(sellCrop(state, 'wheat', 1)).toBe(0);
    expect(sellCrop(state, 'apple', -5)).toBe(0);
  });

  it('pays more with the Bench and the Shop, multiplied', () => {
    const state = stateAfter('merchant_badger');
    const base = getMarketSellValue(state, 'apple', 100);
    state.upgrades.sale_gold = UPGRADES.sale_gold.maxLevel;
    const bench = 1 + (UPGRADES.sale_gold.maxLevel * SALE_GOLD_STEP_PCT) / 100;
    expect(getMarketSellValue(state, 'apple', 100)).toBe(Math.floor(base * bench + 1e-6));
    state.shopUpgrades.shop_gold = SHOP_UPGRADES.shop_gold.maxLevel;
    const shop = 1 + getShopGoldBonusPct(SHOP_UPGRADES.shop_gold.maxLevel) / 100;
    expect(getMarketSellValue(state, 'apple', 100) / base).toBeCloseTo(bench * shop, 4);
  });
});
