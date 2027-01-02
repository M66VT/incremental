import { describe, expect, it } from 'vitest';
import {
  BENCH_CRIT_CHANCE_STEP,
  BENCH_FAMILIES,
  BENCH_FAMILY_ORDER,
  CROP_ORDER,
  MILL_CRIT_CHANCE_STEP,
  MILL_CRIT_POWER_STEP,
  UPGRADES,
  UPGRADE_ORDER,
} from './config';
import {
  buyAllUpgrades,
  buyUpgrade,
  buyUpgradeBulk,
  canBuyUpgrade,
  createInitialState,
  getBenchDamage,
  getBenchWaterBonusPct,
  getBenchYieldBonusPct,
  getBenchBulkQuote,
  getCritChance,
  getCritMultiplier,
  getEstimatedBossDps,
  getScytheDamage,
  getScytheSweepRadiusPx,
  getUpgradeCost,
  getVisibleBenchUpgrades,
  getWaterPowerBonusPct,
  hasAnyUpgradeAffordable,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  isMillUnlocked,
} from './simulation';
import { cropCounts, stateAfter } from './testStates';
import type { FieldEvent, GameState, UpgradeId } from './types';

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

const CORE_BONUSES = { scythe_damage: getBenchDamage, water_power: getBenchWaterBonusPct, harvest_yield: getBenchYieldBonusPct };
/** Paid in Wheat first, then in Apples. */
const TWO_CROPS = 'giant_chance';
const WHEAT_LEVELS = UPGRADES[TWO_CROPS].costs.filter(({ crop }) => crop === 'wheat').length;

describe('Bench', () => {
  it('opens its upgrades with the Run Level', () => {
    const state = createInitialState();
    state.crops.wheat = 1e6;
    for (const id of ['scythe_damage', 'water_power', 'harvest_yield', 'giant_chance'] as const) {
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
    for (const family of BENCH_FAMILY_ORDER) {
      const state = createInitialState();
      for (const id of BENCH_FAMILIES[family]) {
        for (let level = 1; level <= UPGRADES[id].maxLevel; level++) {
          const before = CORE_BONUSES[family](state);
          state.upgrades[id] = level;
          expect(CORE_BONUSES[family](state), `${id} ${level}`).toBeGreaterThan(before);
        }
      }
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
    const { costs } = UPGRADES[TWO_CROPS];
    const state = createInitialState();
    state.runLevel = UPGRADES[TWO_CROPS].minRunLevel;
    state.totalCrops.apple = 1;
    state.crops = cropCounts({
      wheat: sum(costs.slice(0, WHEAT_LEVELS)) + 3,
      apple: sum(costs.slice(WHEAT_LEVELS, WHEAT_LEVELS + 2)) + 1,
    });
    const quote = getBenchBulkQuote(state, TWO_CROPS, 'max');
    expect(quote).toMatchObject({ crop: 'wheat', count: WHEAT_LEVELS, canAfford: true });
    expect(buyUpgradeBulk(state, TWO_CROPS, 'max')).toBe(WHEAT_LEVELS + 2);
    expect(state.crops).toEqual(cropCounts({ wheat: 3, apple: 1 }));
    expect(getUpgradeCost(state, TWO_CROPS)?.crop).toBe('apple');
  });

  it('stops "x5" at the crop change instead of mixing two prices', () => {
    const { costs } = UPGRADES[TWO_CROPS];
    const state = richState(1e9);
    state.upgrades[TWO_CROPS] = WHEAT_LEVELS - 2;
    const quote = getBenchBulkQuote(state, TWO_CROPS, '5');
    expect(quote).toMatchObject({
      crop: 'wheat',
      count: 2,
      totalCost: sum(costs.slice(WHEAT_LEVELS - 2, WHEAT_LEVELS)),
    });
    expect(buyUpgradeBulk(state, TWO_CROPS, '5')).toBe(2);
    expect(getBenchBulkQuote(state, TWO_CROPS, '5')).toMatchObject({ crop: 'apple', count: 5 });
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

  it('gives each crop its own short row of the core upgrades, opened by a higher level', () => {
    const state = richState(1e9);
    for (const family of BENCH_FAMILY_ORDER) {
      const rows = BENCH_FAMILIES[family].map((id) => UPGRADES[id]);
      rows.forEach(({ costs, maxLevel, minRunLevel, requiresCrop }, i) => {
        expect(new Set(costs.map(({ crop }) => crop)).size).toBe(1);
        expect(maxLevel).toBeLessThanOrEqual(i === 0 ? 15 : 10);
        if (i === 0) return;
        expect(minRunLevel).toBeGreaterThan(rows[i - 1].minRunLevel);
        expect(requiresCrop).toBe(costs[0].crop);
      });
    }
    state.runLevel = UPGRADES.scythe_apple.minRunLevel - 1;
    expect(buyUpgrade(state, 'scythe_apple')).toBe(false);
    state.runLevel += 1;
    expect(buyUpgrade(state, 'scythe_apple')).toBe(true); // Whatever the level of the first row
    state.totalCrops.apple = 0;
    expect(isBenchUpgradeRevealed(state, 'scythe_apple')).toBe(false);
  });

  it('hands damage over to the Mill or the Market, and always keeps something to sell itself', () => {
    const paidWith = (...ids: readonly UpgradeId[]) => new Set(ids.flatMap((id) => UPGRADES[id].costs.map(({ crop }) => crop)));
    const scythe = paidWith(...BENCH_FAMILIES.scythe_damage);
    expect(scythe.has('pumpkin')).toBe(false);
    expect(scythe.has('mushroom')).toBe(false);
    for (const crop of CROP_ORDER) expect(UPGRADE_ORDER.some((id) => paidWith(id).has(crop)), crop).toBe(true);
  });
});

describe('Bench list', () => {
  it('shows what is open and only the next row to come', () => {
    const state = createInitialState();
    expect(getVisibleBenchUpgrades(state)).toEqual(['scythe_damage', 'water_power', 'harvest_yield']);
    for (const crop of CROP_ORDER) state.totalCrops[crop] = 1;
    for (let level = 1; level <= 140; level++) {
      state.runLevel = level;
      const visible = getVisibleBenchUpgrades(state);
      const closed = visible.filter((id) => !isBenchUpgradeUnlocked(state, id));
      expect(closed.length).toBeLessThanOrEqual(1);
      expect(visible.length - closed.length).toBe(UPGRADE_ORDER.filter((id) => isBenchUpgradeUnlocked(state, id)).length);
    }
  });
});

describe('Critical hits of the Bench', () => {
  it('open before the Mill, the chance first and then the strength', () => {
    const state = stateAfter('golden_crow');
    state.totalCrops.apple = 1;
    state.runLevel = UPGRADES.crit_power.minRunLevel;
    expect(isMillUnlocked(state)).toBe(false);
    expect(getCritChance(state)).toBe(0);
    expect(isBenchUpgradeUnlocked(state, 'crit_chance')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'crit_power')).toBe(false);
    state.upgrades.crit_chance = 1;
    expect(getCritChance(state)).toBeCloseTo(BENCH_CRIT_CHANCE_STEP, 6);
    expect(isBenchUpgradeUnlocked(state, 'crit_power')).toBe(true);
  });

  it('add up with those of the Mill, and count in the damage announced against a Boss', () => {
    const state = stateAfter('granary_rat_king');
    const plain = getEstimatedBossDps(state);
    state.upgrades.crit_chance = UPGRADES.crit_chance.maxLevel;
    state.upgrades.crit_power = UPGRADES.crit_power.maxLevel;
    const [chance, power] = [getCritChance(state), getCritMultiplier(state)];
    expect(getEstimatedBossDps(state) / plain).toBeCloseTo(1 + chance * (power - 1), 1);
    state.millUpgrades.mill_crit = 2;
    state.millUpgrades.mill_crit_dmg = 3;
    expect(getCritChance(state)).toBeCloseTo(chance + 2 * MILL_CRIT_CHANCE_STEP, 6);
    expect(getCritMultiplier(state)).toBeCloseTo(power + 3 * MILL_CRIT_POWER_STEP, 6);
  });
});
