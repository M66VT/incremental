import { describe, expect, it } from 'vitest';
import {
  BASE_PEARL_CHARGES,
  PEARL_AMOUNT_PER_CHARGE,
  PEARL_INTERVAL_SECONDS,
  SHOP_UPGRADES,
  SHOP_UPGRADE_ORDER,
} from './config';
import {
  buyShopUpgrade,
  buyShopUpgradeBulk,
  canBuyShopUpgrade,
  claimPearls,
  createInitialState,
  getClaimablePearls,
  getCropSellPrice,
  getExpectedHarvestYield,
  getMaxPearlCharges,
  getMaxPearlChargesAtLevel,
  getPearlProgressFraction,
  getPearlSecondsUntilNext,
  getPearlTubeFillFraction,
  getScytheDamage,
  getShopBulkQuote,
  getShopDamageBonusPct,
  getShopGoldBonusPct,
  getShopWaterBonusPct,
  getShopYieldBonusPct,
  getWaterSurge,
  hasAnyShopAction,
  isShopUnlocked,
  simulateOfflineProgress,
  stepSimulation,
} from './simulation';
import { stateAfter } from './testStates';
import type { FieldEvent } from './types';

const half = () => 0.5;

describe('Dew Pearls', () => {
  it('start with the Marmot, which gives the first one', () => {
    const closed = createInitialState(half);
    stepSimulation(closed, PEARL_INTERVAL_SECONDS, [], half);
    expect(isShopUnlocked(closed)).toBe(false);
    expect(closed.pearlCharges).toBe(0);
    expect(claimPearls(closed)).toBe(0);
    expect(hasAnyShopAction(closed)).toBe(false);

    const state = stateAfter('amber_marmot');
    expect(state.pearlCharges).toBe(1);
    expect(getClaimablePearls(state)).toBe(PEARL_AMOUNT_PER_CHARGE);
    expect(hasAnyShopAction(state)).toBe(true);
    const events: FieldEvent[] = [];
    expect(claimPearls(state, events)).toBe(PEARL_AMOUNT_PER_CHARGE);
    expect(events).toEqual([{ kind: 'pearl_claim', amount: PEARL_AMOUNT_PER_CHARGE }]);
    expect(state).toMatchObject({ pearls: PEARL_AMOUNT_PER_CHARGE, totalPearls: PEARL_AMOUNT_PER_CHARGE });
  });

  it('fill the vial at a steady pace, up to its capacity, at home or away', () => {
    const state = stateAfter('amber_marmot');
    claimPearls(state);
    expect(getMaxPearlCharges(state)).toBe(BASE_PEARL_CHARGES);
    expect(getPearlSecondsUntilNext(state)).toBe(PEARL_INTERVAL_SECONDS);
    stepSimulation(state, PEARL_INTERVAL_SECONDS / 2, [], half);
    expect(state.pearlCharges).toBe(0);
    expect(getPearlProgressFraction(state)).toBeCloseTo(0.5, 6);
    expect(getPearlTubeFillFraction(state)).toBeCloseTo(0.5 / BASE_PEARL_CHARGES, 6);
    stepSimulation(state, PEARL_INTERVAL_SECONDS / 2, [], half);
    expect(state.pearlCharges).toBe(1);

    state.shopUpgrades.shop_capacity = SHOP_UPGRADES.shop_capacity.maxLevel;
    const capacity = getMaxPearlChargesAtLevel(SHOP_UPGRADES.shop_capacity.maxLevel);
    expect(capacity).toBeGreaterThan(BASE_PEARL_CHARGES);
    const report = simulateOfflineProgress(state, PEARL_INTERVAL_SECONDS * (capacity + 3), half);
    expect(report).toMatchObject({ pearlsStacked: capacity - 1, pearlChargesAfter: capacity, maxPearlCharges: capacity });
    expect(getPearlSecondsUntilNext(state)).toBe(0);
    expect(getPearlTubeFillFraction(state)).toBe(1);
    expect(claimPearls(state)).toBe(capacity * PEARL_AMOUNT_PER_CHARGE);
  });
});

describe('Dew Shop', () => {
  it('multiplies damage, harvest, watering and prices', () => {
    const state = stateAfter('merchant_badger');
    state.upgrades.scythe_damage = 40;
    const read = () => [
      getScytheDamage(state),
      getExpectedHarvestYield(state, 'wheat'),
      getWaterSurge(state),
      getCropSellPrice(state, 'apple'),
    ];
    const before = read();
    const bonuses = (['shop_damage', 'shop_yield', 'shop_water', 'shop_gold'] as const).map((id, i) => {
      state.shopUpgrades[id] = SHOP_UPGRADES[id].maxLevel;
      const pct = [getShopDamageBonusPct, getShopYieldBonusPct, getShopWaterBonusPct, getShopGoldBonusPct][i];
      return 1 + pct(SHOP_UPGRADES[id].maxLevel) / 100;
    });
    read().forEach((value, i) => expect(value / before[i]).toBeCloseTo(bonuses[i], 2));
  });

  it('sells one level, five or as many as possible, once open', () => {
    const { costs, maxLevel } = SHOP_UPGRADES.shop_damage;
    const closed = createInitialState();
    closed.pearls = 1e6;
    for (const id of SHOP_UPGRADE_ORDER) expect(canBuyShopUpgrade(closed, id)).toBe(false);

    const state = stateAfter('amber_marmot');
    state.pearls = costs[0] + costs[1] + 1;
    expect(getShopBulkQuote(state, 'shop_damage', '5')).toMatchObject({ count: 5, canAfford: false });
    expect(buyShopUpgradeBulk(state, 'shop_damage', '5')).toBe(0);
    expect(buyShopUpgradeBulk(state, 'shop_damage', 'max')).toBe(2);
    expect(state.pearls).toBe(1);
    state.pearls = 1e6;
    expect(buyShopUpgradeBulk(state, 'shop_damage', 'max')).toBe(maxLevel - 2);
    expect(buyShopUpgrade(state, 'shop_damage')).toBe(false);
    expect(getShopBulkQuote(state, 'shop_damage', '1').maxed).toBe(true);
  });
});
