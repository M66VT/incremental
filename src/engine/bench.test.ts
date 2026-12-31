import { describe, expect, it } from 'vitest';
import { CROP_ORDER, UPGRADES, UPGRADE_ORDER, WHEAT_LEVELS } from './config';
import {
  buyAllUpgrades,
  buyUpgrade,
  buyUpgradeBulk,
  canBuyUpgrade,
  createInitialState,
  getBaseHarvestYieldAtLevel,
  getBenchBulkQuote,
  getScytheDamage,
  getScytheDamageAtLevel,
  getScytheSweepRadiusPx,
  getUpgradeCost,
  getWaterPowerBonusPct,
  hasAnyUpgradeAffordable,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
} from './simulation';
import { cropCounts, stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

const sum = (levels: readonly { amount: number }[]) => levels.reduce((total, c) => total + c.amount, 0);

/** Every crop known and every level gate open. */
function richState(amount: number): GameState {
  const state = stateAfter('amber_dragon');
  state.runLevel = 1000;
  for (const crop of Object.keys(state.crops) as (keyof typeof state.crops)[]) {
    state.crops[crop] = amount;
    state.totalCrops[crop] = amount;
  }
  return state;
}

describe('Bench', () => {
  it('opens its upgrades with the Run Level', () => {
    const state = createInitialState();
    state.crops.wheat = 1e6;
    for (const id of ['scythe_damage', 'water_power', 'harvest_yield', 'giant_chance', 'water_splash'] as const) {
      const { minRunLevel } = UPGRADES[id];
      state.runLevel = minRunLevel - 1;
      expect(isBenchUpgradeRevealed(state, id)).toBe(true);
      expect(isBenchUpgradeUnlocked(state, id)).toBe(false);
      expect(buyUpgrade(state, id)).toBe(false);
      expect(buyUpgradeBulk(state, id, 'max')).toBe(0);
      state.runLevel = minRunLevel;
      expect(canBuyUpgrade(state, id)).toBe(true);
    }
  });

  it('makes each core level stronger than the one before, on every crop', () => {
    for (let level = 1; level <= UPGRADES.scythe_damage.maxLevel; level++) {
      expect(getScytheDamageAtLevel(level)).toBeGreaterThan(getScytheDamageAtLevel(level - 1));
    }
    for (let level = 1; level <= UPGRADES.harvest_yield.maxLevel; level++) {
      expect(getBaseHarvestYieldAtLevel(level)).toBeGreaterThan(getBaseHarvestYieldAtLevel(level - 1));
    }
    expect(getWaterPowerBonusPct(2)).toBeGreaterThan(getWaterPowerBonusPct(1));
    const state = createInitialState();
    const reach = getScytheSweepRadiusPx(state, 50);
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    expect(getScytheSweepRadiusPx(state, 50)).toBeGreaterThan(reach);
  });

  it('sells one level, five or as many as possible', () => {
    const { costs } = UPGRADES.scythe_damage;
    const state = createInitialState();
    state.crops.wheat = sum(costs.slice(0, 5)) - 1;
    expect(getBenchBulkQuote(state, 'scythe_damage', '5')).toMatchObject({ count: 5, canAfford: false });
    expect(buyUpgradeBulk(state, 'scythe_damage', '5')).toBe(0);
    expect(buyUpgradeBulk(state, 'scythe_damage', 'max')).toBe(4);
    state.crops.wheat += 1;
    expect(buyUpgradeBulk(state, 'scythe_damage', '1')).toBe(1);
    expect(state.crops.wheat).toBe(0);
    expect(hasAnyUpgradeAffordable(state)).toBe(false);
  });

  it('crosses from one crop to the next in a single "max" purchase', () => {
    const { costs } = UPGRADES.scythe_damage;
    const state = createInitialState();
    state.totalCrops.apple = 1;
    state.crops = cropCounts({
      wheat: sum(costs.slice(0, WHEAT_LEVELS)) + 3,
      apple: sum(costs.slice(WHEAT_LEVELS, WHEAT_LEVELS + 2)) + 1,
    });
    const quote = getBenchBulkQuote(state, 'scythe_damage', 'max');
    expect(quote).toMatchObject({ crop: 'wheat', count: WHEAT_LEVELS, canAfford: true });
    expect(buyUpgradeBulk(state, 'scythe_damage', 'max')).toBe(WHEAT_LEVELS + 2);
    expect(state.crops).toEqual(cropCounts({ wheat: 3, apple: 1 }));
    expect(getUpgradeCost(state, 'scythe_damage')?.crop).toBe('apple');
  });

  it('stops "x5" at the crop change instead of mixing two prices', () => {
    const { costs } = UPGRADES.scythe_damage;
    const state = richState(1e9);
    state.upgrades.scythe_damage = WHEAT_LEVELS - 2;
    const quote = getBenchBulkQuote(state, 'scythe_damage', '5');
    expect(quote).toMatchObject({
      crop: 'wheat',
      count: 2,
      totalCost: sum(costs.slice(WHEAT_LEVELS - 2, WHEAT_LEVELS)),
    });
    expect(buyUpgradeBulk(state, 'scythe_damage', '5')).toBe(2);
    expect(getBenchBulkQuote(state, 'scythe_damage', '5')).toMatchObject({ crop: 'apple', count: 5 });
  });
});

describe('Buy everything', () => {
  it('spends until nothing is affordable, and never into debt', () => {
    const state = richState(5000);
    const events: FieldEvent[] = [];
    const bought = buyAllUpgrades(state, events);
    expect(bought).toBeGreaterThan(20);
    expect(events).toHaveLength(bought);
    expect(UPGRADE_ORDER.reduce((n, id) => n + state.upgrades[id], 0)).toBe(bought);
    expect(hasAnyUpgradeAffordable(state)).toBe(false);
    for (const left of [...Object.values(state.crops), state.gold]) expect(left).toBeGreaterThanOrEqual(0);
    expect(buyAllUpgrades(state)).toBe(0);
  });

  it('takes the relatively cheapest level first', () => {
    const state = createInitialState();
    const cheapest = (['scythe_damage', 'water_power'] as const).reduce((a, b) =>
      UPGRADES[a].costs[0].amount <= UPGRADES[b].costs[0].amount ? a : b,
    );
    state.crops.wheat = UPGRADES[cheapest].costs[0].amount;
    expect(buyAllUpgrades(state)).toBe(1);
    expect(state.upgrades[cheapest]).toBe(1);
  });

  it('ends on a full Bench, even with more crops than a float can count one by one', () => {
    const state = richState(1e30);
    const total = UPGRADE_ORDER.reduce((n, id) => n + UPGRADES[id].maxLevel, 0);
    expect(buyAllUpgrades(state)).toBe(total);
    for (const id of UPGRADE_ORDER) {
      expect(state.upgrades[id]).toBe(UPGRADES[id].maxLevel);
      expect(getBenchBulkQuote(state, id, 'max').maxed).toBe(true);
      expect(buyUpgradeBulk(state, id, 'max')).toBe(0);
    }
    expect(Number.isFinite(getScytheDamage(state))).toBe(true);
  });

  it('leaves closed upgrades alone', () => {
    const state = createInitialState();
    state.crops = cropCounts({ wheat: 1e9, apple: 1e9, berry: 1e9 });
    state.gold = 1e12;
    buyAllUpgrades(state);
    for (const id of UPGRADE_ORDER) {
      if (!isBenchUpgradeUnlocked(state, id)) expect(state.upgrades[id]).toBe(0);
    }
  });

  it('never drops from one crop to the next', () => {
    for (const [id, read] of [
      ['scythe_damage', getScytheDamageAtLevel],
      ['water_power', getWaterPowerBonusPct],
      ['harvest_yield', getBaseHarvestYieldAtLevel],
    ] as const) {
      for (let level = 1; level <= UPGRADES[id].maxLevel; level++) expect(read(level)).toBeGreaterThan(read(level - 1));
    }
  });

  it('hands damage over to the Mill or the Market, and always keeps something to sell itself', () => {
    const paidWith = (id: (typeof UPGRADE_ORDER)[number]) => new Set(UPGRADES[id].costs.map(({ crop }) => crop));
    expect(paidWith('scythe_damage').has('pumpkin')).toBe(false);
    expect(paidWith('scythe_damage').has('mushroom')).toBe(false);
    for (const crop of CROP_ORDER) expect(UPGRADE_ORDER.some((id) => paidWith(id).has(crop)), crop).toBe(true);
  });
});
