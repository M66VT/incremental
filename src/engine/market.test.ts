import { describe, expect, it } from 'vitest';
import { CROPS, CROP_ORDER, MARKET_UPGRADES, SALE_GOLD_STEP_PCT, SHOP_UPGRADES } from './config';
import {
  createInitialState,
  getMarketSellValue,
  getShopGoldBonusPct,
  getTotalMarketSellValue,
  getBaseHarvestYield,
  getMarketBulkQuote,
  getScytheDamage,
  buyMarketUpgradeBulk,
  hasAnyMarketAction,
  isMarketUnlocked,
  sellAllCrops,
  sellCrop,
} from './simulation';
import { cropCounts, sharpenScythe, stateAfter } from './testStates';

describe('Market', () => {
  it('opens with the Merchant Badger', () => {
    const state = createInitialState(() => 0.5);
    state.crops.wheat = 100;
    expect(isMarketUnlocked(state)).toBe(false);
    expect(sellCrop(state, 'wheat', 100)).toBe(0);
    expect(sellAllCrops(state)).toBe(0);

    const open = stateAfter('merchant_badger');
    expect(isMarketUnlocked(open)).toBe(true);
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

  it('pays more with Sens du commerce and the Shop, multiplied', () => {
    const state = stateAfter('merchant_badger');
    const base = getMarketSellValue(state, 'apple', 100);
    state.marketUpgrades.market_sale = MARKET_UPGRADES.market_sale.maxLevel;
    const bench = 1 + (MARKET_UPGRADES.market_sale.maxLevel * SALE_GOLD_STEP_PCT) / 100;
    expect(getMarketSellValue(state, 'apple', 100)).toBe(Math.floor(base * bench + 1e-6));
    state.shopUpgrades.shop_gold = SHOP_UPGRADES.shop_gold.maxLevel;
    const shop = 1 + getShopGoldBonusPct(SHOP_UPGRADES.shop_gold.maxLevel) / 100;
    expect(getMarketSellValue(state, 'apple', 100) / base).toBeCloseTo(bench * shop, 4);
  });

  it('sells permanent upgrades for Gold, once open', () => {
    const closed = createInitialState();
    closed.gold = 1e30;
    expect(buyMarketUpgradeBulk(closed, 'market_blade', '1')).toBe(0);

    const state = stateAfter('merchant_badger');
    sharpenScythe(state);
    const { costs, maxLevel } = MARKET_UPGRADES.market_blade;
    expect(hasAnyMarketAction(state)).toBe(false);
    const [damage, harvest] = [getScytheDamage(state), getBaseHarvestYield(state)];
    state.gold = costs[0] + costs[1];
    expect(getMarketBulkQuote(state, 'market_blade', '5').canAfford).toBe(false);
    expect(buyMarketUpgradeBulk(state, 'market_blade', 'max')).toBe(2);
    expect(state.gold).toBe(0);
    expect(getScytheDamage(state)).toBeGreaterThan(damage);
    state.gold = 1e40;
    expect(buyMarketUpgradeBulk(state, 'market_blade', 'max')).toBe(maxLevel - 2);
    expect(getMarketBulkQuote(state, 'market_blade', '1').maxed).toBe(true);
    expect(buyMarketUpgradeBulk(state, 'market_basket', '1')).toBe(1);
    expect(getBaseHarvestYield(state)).toBeGreaterThan(harvest);
  });
});

describe('Harvest bonuses', () => {
  it('add up instead of multiplying one another', () => {
    const state = createInitialState(() => 0.5);
    const gainOf = (change: () => void) => {
      const before = getBaseHarvestYield(state);
      change();
      return getBaseHarvestYield(state) - before;
    };
    state.marketUpgrades.market_basket = 0;
    const alone = gainOf(() => (state.marketUpgrades.market_basket = 10));
    state.marketUpgrades.market_basket = 0;
    Object.assign(state.prestigeUpgrades, { prestige_yield: 100 });
    state.upgrades.harvest_yield = 55;
    state.totalAmber = 1e9;
    expect(gainOf(() => (state.marketUpgrades.market_basket = 10))).toBeCloseTo(alone, 6);
  });
});
