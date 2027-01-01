import { describe, expect, it } from 'vitest';
import {
  BEE_UPGRADES,
  CROP_ORDER,
  MILL_GOOD_ORDER,
  MILL_UPGRADES,
  PEARL_LOCKS,
  PEARL_LOCK_ORDER,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_FIRST_LOTS,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_PLAN_LEVELS,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  buyBeeUpgradeBulk,
  buyMillUpgradeBulk,
  enlargeBuilding,
  getLotPlan,
  getMillBulkQuote,
  getPearlLockPrice,
  getShownPearlLocks,
  hasAnyHiveAction,
  openWithPearls,
} from './simulation';
import { stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

const [LOT] = VILLAGE_FIRST_LOTS;

function rich(): GameState {
  const state = stateAfter('amber_dragon');
  state.pearls = 1e6;
  state.gold = 1e30;
  for (const id of MILL_GOOD_ORDER) {
    state.millGoods[id] = 1e12;
    state.millStations[id] = true;
  }
  for (const id of CROP_ORDER) state.totalCrops[id] = 1;
  for (const id of VILLAGE_MATERIAL_ORDER) state.village.materials[id] = 1e12;
  return state;
}

const build = (state: GameState, level: number) =>
  Object.assign(state.village.lots[LOT], { open: true, building: 'house', level });

describe('What Pearls open', () => {
  it('is paid once, then its levels are sold as usual', () => {
    const state = rich();
    const events: FieldEvent[] = [];
    expect(buyBeeUpgradeBulk(state, 'bee_crit', '1')).toBe(0);
    expect(getMillBulkQuote(state, 'mill_golden', '1').canAfford).toBe(false);
    expect(openWithPearls(state, 'bee_crit', events)).toBe(true);
    expect(openWithPearls(state, 'mill_golden', events)).toBe(true);
    expect(events).toContainEqual({ kind: 'pearl_open', id: 'bee_crit' });
    expect(state.pearls).toBe(1e6 - PEARL_LOCKS.bee_crit! - PEARL_LOCKS.mill_golden!);
    expect(openWithPearls(state, 'bee_crit')).toBe(false);
    expect(buyBeeUpgradeBulk(state, 'bee_crit', 'max')).toBe(BEE_UPGRADES.bee_crit.maxLevel);
    expect(buyMillUpgradeBulk(state, 'mill_golden', 'max')).toBe(MILL_UPGRADES.mill_golden.maxLevel);
  });

  it('takes nothing when the Pearls are short, or before its wave', () => {
    const state = rich();
    state.pearls = PEARL_LOCKS.waterer_drop! - 1;
    expect(openWithPearls(state, 'waterer_drop')).toBe(false);
    expect(state.pearls).toBe(PEARL_LOCKS.waterer_drop! - 1);
    state.gold = 0;
    state.crops.apple = 0;
    expect(hasAnyHiveAction(state)).toBe(false);
    state.pearls += 1;
    expect(hasAnyHiveAction(state)).toBe(true);
    state.bestWave = BEE_UPGRADES.waterer_drop.minWave! - 1;
    expect(getShownPearlLocks(state)).not.toContain('waterer_drop');
    expect(openWithPearls(state, 'waterer_drop')).toBe(false);
  });

  it('holds a building back at bricks, then at stone, every copy at once', () => {
    const state = rich();
    for (const plan of ['brick', 'stone'] as const) {
      build(state, VILLAGE_PLAN_LEVELS[plan] - 2);
      expect(getLotPlan(state, LOT)).toBeNull();
      build(state, VILLAGE_PLAN_LEVELS[plan] - 1);
      expect(getLotPlan(state, LOT)).toBe(`house_${plan}`);
      expect(enlargeBuilding(state, LOT)).toBe(false);
      expect(getShownPearlLocks(state)).toContain(`house_${plan}`);
      expect(openWithPearls(state, `house_${plan}`)).toBe(true);
      expect(enlargeBuilding(state, LOT)).toBe(true);
      state.village.site = null;
    }
  });

  it('has a price for both plans of every building, stone the dearer', () => {
    for (const id of VILLAGE_BUILDING_ORDER) {
      expect(PEARL_LOCKS[`${id}_stone`], id).toBeGreaterThan(PEARL_LOCKS[`${id}_brick`]!);
    }
  });

  it('stays open in the save, as does everything bought before Pearls were asked', () => {
    const state = rich();
    openWithPearls(state, 'gleaner_double');
    expect(deserializeState(serializeState(state))!.pearlOpened).toEqual(['gleaner_double']);

    state.beeUpgrades.bee_crit = 1;
    state.millUpgrades.mill_wax = 2;
    build(state, VILLAGE_PLAN_LEVELS.stone);
    const older = { ...JSON.parse(serializeState(state)), pearlOpened: ['nothing', 4] };
    const loaded = deserializeState(JSON.stringify(older))!;
    expect([...loaded.pearlOpened].sort()).toEqual(['bee_crit', 'house_brick', 'house_stone', 'mill_wax']);
    expect(getPearlLockPrice(loaded, 'waterer_drop')).toBe(PEARL_LOCKS.waterer_drop);
    expect(new Set(PEARL_LOCK_ORDER).size).toBe(PEARL_LOCK_ORDER.length);
  });
});
