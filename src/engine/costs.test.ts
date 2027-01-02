import { describe, expect, it } from 'vitest';
import {
  BARN_UPGRADES,
  BEE_UPGRADES,
  BEE_UPGRADE_ORDER,
  CROP_ORDER,
  MARKET_UPGRADE_ORDER,
  MARKET_UPGRADES,
  MILL_GOOD_ORDER,
  MILL_UPGRADES,
  MILL_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  SHOP_UPGRADES,
  SHOP_UPGRADE_ORDER,
  TALENT_ORDER,
  TALENTS,
  UPGRADES,
  UPGRADE_ORDER,
} from './config';

function expectRising(costs: readonly number[]): void {
  for (const [i, cost] of costs.entries()) {
    expect(Number.isInteger(cost), `level ${i + 1}: ${cost}`).toBe(true);
    expect(cost).toBeGreaterThan(i > 0 ? costs[i - 1] : 0);
  }
}

describe('Price tables', () => {
  it('list every upgrade once', () => {
    for (const [order, table] of [
      [UPGRADE_ORDER, UPGRADES],
      [PRESTIGE_UPGRADE_ORDER, PRESTIGE_UPGRADES],
      [SHOP_UPGRADE_ORDER, SHOP_UPGRADES],
      [BEE_UPGRADE_ORDER, BEE_UPGRADES],
      [MILL_UPGRADE_ORDER, MILL_UPGRADES],
      [MARKET_UPGRADE_ORDER, MARKET_UPGRADES],
      [TALENT_ORDER, TALENTS],
    ] as const) {
      expect([...order].sort()).toEqual(Object.keys(table).sort());
    }
  });

  it.each([
    ...PRESTIGE_UPGRADE_ORDER.map((id) => PRESTIGE_UPGRADES[id]),
    ...SHOP_UPGRADE_ORDER.map((id) => SHOP_UPGRADES[id]),
    ...BEE_UPGRADE_ORDER.map((id) => BEE_UPGRADES[id]),
    ...MARKET_UPGRADE_ORDER.map((id) => MARKET_UPGRADES[id]),
    ...TALENT_ORDER.map((id) => TALENTS[id]),
  ].map((cfg) => [cfg.id, cfg] as const))('price every level of %s, higher and higher', (_id, cfg) => {
    expect(cfg.costs).toHaveLength(cfg.maxLevel);
    expectRising(cfg.costs);
  });

  it.each(UPGRADE_ORDER)('price every level of %s, crop after crop', (id) => {
    const { costs, maxLevel } = UPGRADES[id];
    expect(costs).toHaveLength(maxLevel);
    const crops = costs.map((cost) => CROP_ORDER.indexOf(cost.crop));
    expect(crops).toEqual([...crops].sort((a, b) => a - b));
    for (const crop of CROP_ORDER) {
      const own = costs.filter((cost) => cost.crop === crop);
      expectRising(own.map((cost) => cost.amount));
    }
  });

  it('never ask for more than a million of a crop', () => {
    const bench = UPGRADE_ORDER.flatMap((id) => UPGRADES[id].costs.map(({ amount }) => amount));
    const barn = BARN_UPGRADES.barn_plot.costs.flatMap(({ crops }) => Object.values(crops));
    expect(Math.max(...bench, ...barn, ...BEE_UPGRADES.bee_vigor.costs)).toBeLessThanOrEqual(1e6);
  });

  it.each(MILL_UPGRADE_ORDER)('price every level of %s in Mill goods', (id) => {
    const { costs, maxLevel } = MILL_UPGRADES[id];
    const lists = MILL_GOOD_ORDER.map((good) => costs[good] ?? []).filter((list) => list.length > 0);
    expect(lists.length).toBeGreaterThan(0);
    for (const list of lists) {
      expect(list).toHaveLength(maxLevel);
      expect(list.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    }
    for (let level = 0; level < maxLevel; level++) {
      expect(lists.some((list) => list[level] > 0), `level ${level + 1} is free`).toBe(true);
    }
  });
});
