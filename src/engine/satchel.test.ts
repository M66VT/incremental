import { describe, expect, it } from 'vitest';
import {
  ACTIVE_ITEMS,
  ACTIVE_ITEM_ORDER,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  SATCHEL_STARTER_PACK,
} from './config';
import {
  activateItem,
  canActivateItem,
  createInitialState,
  getBeeActionInterval,
  getComboWindowSeconds,
  getGiantChance,
  getItemDurationSeconds,
  getItemStock,
  getScytheDamage,
  getScytheSweepRadiusPx,
  getWaterSurge,
  hasAnySatchelAction,
  isItemActive,
  isSatchelUnlocked,
  stepSimulation,
} from './simulation';
import { stateAfter } from './testStates';
import type { FieldEvent } from './types';

describe('Satchel', () => {
  it('opens with the Fox and its starter pack', () => {
    const closed = createInitialState();
    closed.itemStock.wide_scythe = 1;
    expect(canActivateItem(closed, 'wide_scythe')).toBe(false);
    const state = stateAfter('copper_fox');
    expect(isSatchelUnlocked(state)).toBe(true);
    expect(hasAnySatchelAction(state)).toBe(true);
    for (const id of ACTIVE_ITEM_ORDER) expect(getItemStock(state, id)).toBe(SATCHEL_STARTER_PACK[id] ?? 0);
  });

  it('uses one item for its duration, and stacks the next ones up to a limit', () => {
    const state = stateAfter('copper_fox');
    state.itemStock.wide_scythe = 1000;
    const duration = getItemDurationSeconds(state, 'wide_scythe');
    const events: FieldEvent[] = [];
    expect(activateItem(state, 'wide_scythe', events)).toBe(true);
    expect(activateItem(state, 'wide_scythe', events)).toBe(true);
    expect(events[1]).toMatchObject({ kind: 'item_activate', duration, totalRemaining: duration * 2 });
    expect(getItemStock(state, 'wide_scythe')).toBe(998);
    stepSimulation(state, duration * 2 + 0.1, [], () => 0.99);
    expect(isItemActive(state, 'wide_scythe')).toBe(false);
    expect(getItemStock(state, 'wide_scythe')).toBe(998); // Never recharges
    for (let i = 0; i < 100; i++) activateItem(state, 'wide_scythe');
    expect(state.itemActiveTimers.wide_scythe).toBe(ITEM_MAX_STACKED_DURATION_SECONDS);
    state.itemStock.wide_scythe = 0;
    expect(activateItem(state, 'wide_scythe')).toBe(false);
  });

  it('applies the effect that each item announces', () => {
    const state = stateAfter('copper_fox');
    state.upgrades.scythe_damage = 30;
    const { wide_scythe, sun_hourglass, giant_dew, royal_nectar } = ACTIVE_ITEMS;
    const reads = {
      radius: () => getScytheSweepRadiusPx(state, 50),
      damage: () => getScytheDamage(state),
      water: () => getWaterSurge(state),
      window: () => getComboWindowSeconds(state),
    };
    const ratio = (id: (typeof ACTIVE_ITEM_ORDER)[number], read: () => number) => {
      state.itemActiveTimers[id] = 0;
      const before = read();
      state.itemActiveTimers[id] = 1;
      const after = read();
      state.itemActiveTimers[id] = 0;
      return after / before;
    };
    expect(ratio('wide_scythe', reads.radius)).toBeCloseTo(wide_scythe.radiusMultiplier!, 6);
    expect(ratio('wide_scythe', reads.damage)).toBeCloseTo(wide_scythe.damageMultiplier!, 1);
    expect(ratio('sun_hourglass', reads.water)).toBeCloseTo(sun_hourglass.growthMultiplier!, 6);
    expect(ratio('royal_nectar', reads.window)).toBeCloseTo(royal_nectar.comboWindowMultiplier!, 6);
    expect(ratio('royal_nectar', reads.water)).toBeCloseTo(royal_nectar.waterFallbackMultiplier!, 6);
    const giant = getGiantChance(state);
    state.itemActiveTimers.giant_dew = 1;
    expect(getGiantChance(state)).toBeCloseTo(giant + giant_dew.giantChanceBonus!, 6);

    // With the Bee at work, the Nectar speeds it up instead of the watering
    const hive = stateAfter('golden_crow');
    const interval = getBeeActionInterval(hive)!;
    const water = getWaterSurge(hive);
    hive.itemActiveTimers.royal_nectar = 1;
    expect(interval / getBeeActionInterval(hive)!).toBeCloseTo(royal_nectar.beeSpeedMultiplier!, 1);
    expect(getWaterSurge(hive)).toBe(water);
  });
});
