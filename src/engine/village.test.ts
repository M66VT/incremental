import { describe, expect, it } from 'vitest';
import {
  CONVOY_SUPPLIES,
  GLINT_WAIT_SECONDS,
  ROAD_OBSTACLES,
  VILLAGE_BUILDINGS,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILD_SECONDS,
  VILLAGE_COPY_GROWTH,
  VILLAGE_FAMILIES,
  VILLAGE_FIRST_LOTS,
  VILLAGE_HAMMER_SECONDS,
  VILLAGE_LAND_COSTS,
  VILLAGE_LOT_COUNT,
  VILLAGE_MATERIAL_ORDER,
  VILLAGE_MATERIALS,
  VILLAGE_MAX_LEVEL,
  VILLAGE_NEIGHBOUR_PCT,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  clearLot,
  countLikedNeighbours,
  enlargeBuilding,
  foundBuilding,
  getAmberBonusPct,
  getBeePowerMultiplier,
  getConvoyForce,
  getConvoySupplies,
  getFoundingPrice,
  getGlintStrikes,
  getHarvestBonusPct,
  getLootMultiplier,
  getLotPrice,
  getObstacleMaterial,
  getPearlLoadMultiplier,
  getScytheDamage,
  getVillageBonusPct,
  getVillageEffectPct,
  getVillageNeighbours,
  getVillageProgress,
  getWaterSurge,
  getWorksSpeed,
  hammerSite,
  hasAnyVillageAction,
  hasDelivery,
  isGlintVisible,
  isLotReachable,
  moveBuilding,
  performPrestige,
  simulateOfflineProgress,
  stepVillage,
  tapGlint,
  unloadDelivery,
} from './simulation';
import { sharpenScythe, stateAfter } from './testStates';
import type { FieldEvent, GameState, VillageBuildingId } from './types';

const [FIRST, SECOND, THIRD] = VILLAGE_FIRST_LOTS; // 6 and 7 side by side, 11 under 6
const village = () => stateAfter('silk_spider');
const rich = () => {
  const state = village();
  for (const id of VILLAGE_MATERIAL_ORDER) state.village.materials[id] = state.village.totalMaterials[id] = 1e9;
  return state;
};
const put = (state: GameState, lot: number, building: VillageBuildingId, level: number) =>
  Object.assign(state.village.lots[lot], { open: true, building, level });

describe('Building the Village', () => {
  it('waits for the eleventh Boss', () => {
    const state = stateAfter('ember_salamander');
    expect(foundBuilding(state, FIRST, 'house')).toBe(false);
    stepVillage(state, 1000);
    expect(state.village.road.supplies).toBe(CONVOY_SUPPLIES);
    expect(hasAnyVillageAction(state)).toBe(false);
  });

  it('pays a first house with the starting wood, and nothing from the fields', () => {
    const state = village();
    const before = { gold: state.gold, crops: { ...state.crops } };
    expect(hasAnyVillageAction(state)).toBe(true);
    expect(foundBuilding(state, FIRST, 'house')).toBe(true);
    expect(state.village.lots[FIRST]).toMatchObject({ building: 'house', level: 0 });
    expect({ gold: state.gold, crops: state.crops }).toEqual(before);
    expect(foundBuilding(state, SECOND, 'house')).toBe(false); // One building site at a time
  });

  it('finishes the works with time, and faster under the hammer', () => {
    const state = rich();
    const events: FieldEvent[] = [];
    foundBuilding(state, FIRST, 'house');
    hammerSite(state, events);
    expect(state.village.site?.left).toBe(VILLAGE_BUILD_SECONDS[0] - VILLAGE_HAMMER_SECONDS);
    stepVillage(state, VILLAGE_BUILD_SECONDS[0], events);
    expect(state.village.site).toBeNull();
    expect(state.village.lots[FIRST].level).toBe(1);
    expect(events).toContainEqual({ kind: 'village_build', id: 'house', level: 1, lot: FIRST });
    expect(hammerSite(state)).toBe(false);
  });

  it('goes faster with a workshop', () => {
    const state = rich();
    put(state, FIRST, 'workshop', 5); // Twice as fast
    foundBuilding(state, THIRD + 1, 'house');
    stepVillage(state, VILLAGE_BUILD_SECONDS[0] / 2);
    expect(state.village.site).toBeNull();
  });

  it('asks more for each copy, whichever comes first', () => {
    const state = rich();
    const [base] = VILLAGE_BUILDINGS.house.costs;
    put(state, FIRST, 'house', 2);
    expect(getFoundingPrice(state, 'house').wood).toBe(Math.round(base.wood! * VILLAGE_COPY_GROWTH));
    put(state, SECOND, 'house', 1);
    expect(getLotPrice(state, SECOND)?.wood).toBe(
      Math.round(VILLAGE_BUILDINGS.house.costs[1].wood! * VILLAGE_COPY_GROWTH),
    );
  });

  it('stops at the last level and the last copy', () => {
    const state = rich();
    state.village.road.bestStage = 100;
    put(state, FIRST, 'forge', VILLAGE_MAX_LEVEL);
    expect(getLotPrice(state, FIRST)).toBeNull();
    expect(enlargeBuilding(state, FIRST)).toBe(false);
    expect(foundBuilding(state, SECOND, 'forge')).toBe(false);
  });

  it('opens new buildings along the Road', () => {
    const state = rich();
    expect(foundBuilding(state, FIRST, 'hall')).toBe(false);
    state.village.road.bestStage = VILLAGE_BUILDINGS.hall.fromStage;
    expect(foundBuilding(state, FIRST, 'hall')).toBe(true);
  });

  it('clears land step by step, from the lots already open', () => {
    const state = rich();
    const far = VILLAGE_LOT_COUNT - 1;
    expect(isLotReachable(state, far)).toBe(false);
    expect(clearLot(state, far)).toBe(false);
    for (let i = 0; i < VILLAGE_LAND_COSTS.length; i++) {
      const lot = state.village.lots.findIndex((_, index) => isLotReachable(state, index));
      expect(clearLot(state, lot)).toBe(true);
    }
    expect(state.village.lots.every(({ open }) => open)).toBe(true);
  });

  it('has room for every building', () => {
    const copies = VILLAGE_BUILDING_ORDER.reduce((sum, id) => sum + VILLAGE_BUILDINGS[id].maxCopies, 0);
    expect(copies).toBeLessThanOrEqual(VILLAGE_LOT_COUNT);
  });

  it('only ever raises prices and bonuses', () => {
    for (const { id, costs } of Object.values(VILLAGE_BUILDINGS)) {
      costs.slice(1).forEach((price, i) => expect(price.wood, id).toBeGreaterThan(costs[i].wood!));
      for (let level = 1; level <= VILLAGE_MAX_LEVEL; level++) {
        expect(getVillageBonusPct(id, level)).toBeGreaterThan(getVillageBonusPct(id, level - 1));
      }
    }
  });
});

describe('Neighbours', () => {
  it('touch by a side, without going round the edge', () => {
    expect(getVillageNeighbours(0).sort((a, b) => a - b)).toEqual([1, 5]);
    expect(getVillageNeighbours(5).sort((a, b) => a - b)).toEqual([0, 6, 10]);
  });

  it('make a building that likes them stronger', () => {
    const state = village();
    put(state, FIRST, 'house', 2);
    const alone = getVillageEffectPct(state, 'house');
    put(state, SECOND, 'workshop', 0); // Still being founded
    expect(getVillageEffectPct(state, 'house')).toBe(alone);
    put(state, SECOND, 'workshop', 1);
    expect(countLikedNeighbours(state, FIRST, 'house')).toBe(1);
    expect(getVillageEffectPct(state, 'house')).toBeCloseTo(alone * (1 + VILLAGE_NEIGHBOUR_PCT / 100));
  });

  it('follow a building that moves, free of charge, with its works', () => {
    const state = rich();
    put(state, FIRST, 'house', 2);
    enlargeBuilding(state, FIRST);
    const paid = { ...state.village.materials };
    expect(moveBuilding(state, FIRST, SECOND)).toBe(true);
    expect(state.village.lots[FIRST].building).toBeNull();
    expect(state.village.lots[SECOND]).toMatchObject({ building: 'house', level: 2, open: true });
    expect(state.village.site?.lot).toBe(SECOND);
    expect(state.village.materials).toEqual(paid);
    expect(moveBuilding(state, SECOND, 0)).toBe(false); // Wild land
  });
});

describe('The two families', () => {
  const farm = (state: GameState) => ({
    forge: getScytheDamage(state),
    well: getWaterSurge(state),
    hall: 100 + getHarvestBonusPct(state),
    garden: getPearlLoadMultiplier(state),
    apiary: getBeePowerMultiplier(state),
    shrine: 100 + getAmberBonusPct(state),
  });
  const own = (state: GameState) => ({
    house: getConvoyForce(state),
    stable: getConvoySupplies(state),
    workshop: getWorksSpeed(state),
    store: getLootMultiplier(state),
    tower: getGlintStrikes(state),
  });
  const ids = [...VILLAGE_FAMILIES.village, ...VILLAGE_FAMILIES.farm];

  it('share every building out', () => {
    expect([...ids].sort()).toEqual([...VILLAGE_BUILDING_ORDER].sort());
    expect(Object.keys(farm(village())).sort()).toEqual([...VILLAGE_FAMILIES.farm].sort());
    expect(Object.keys(own(village())).sort()).toEqual([...VILLAGE_FAMILIES.village].sort());
  });

  it.each(ids)('%s helps one thing, in its own family only', (id) => {
    const state = village();
    sharpenScythe(state);
    const before = { ...farm(state), ...own(state) };
    put(state, FIRST, id, VILLAGE_MAX_LEVEL);
    const after = { ...farm(state), ...own(state) };
    for (const other of ids) {
      if (other === id) expect(after[other] / before[other], other).toBeGreaterThanOrEqual(1.5);
      else expect(after[other], other).toBe(before[other]);
    }
  });

  it('count how far they have been built', () => {
    const state = village();
    expect(getVillageProgress(state, 'farm')).toBe(0);
    for (const [lot, id] of VILLAGE_FAMILIES.farm.entries()) put(state, lot, id, VILLAGE_MAX_LEVEL);
    expect(getVillageProgress(state, 'farm')).toBe(1);
    expect(getVillageProgress(state, 'village')).toBe(0);
  });

  it('both offer a first building the starting wood can pay', () => {
    const state = village();
    for (const id of ['house', 'forge'] as const) expect(foundBuilding(structuredClone(state), FIRST, id)).toBe(true);
  });
});

describe('The Road', () => {
  it('breaks obstacles, comes home without supplies and waits to be unloaded', () => {
    const state = village();
    for (let t = 0; t < CONVOY_SUPPLIES; t++) stepVillage(state, 1);
    expect(state.village.road).toMatchObject({ stage: 1, obstacle: 0, supplies: CONVOY_SUPPLIES });
    expect(hasDelivery(state)).toBe(true);
    const brought = state.village.delivery.wood;
    const had = state.village.materials.wood;
    expect(unloadDelivery(state)).toBe(true);
    expect(state.village.materials.wood).toBe(had + brought);
    expect(unloadDelivery(state)).toBe(false);
  });

  it('goes the same way in one step or second by second', () => {
    const [once, often] = [village(), village()];
    stepVillage(once, 900);
    for (let t = 0; t < 900; t++) stepVillage(often, 1);
    expect(once.village.delivery).toEqual(often.village.delivery);
    expect(once.village.road.stage).toBe(often.village.road.stage);
  });

  it('strikes hard on a glint, for no supplies, once per glint', () => {
    const state = village();
    expect(tapGlint(state)).toBe(false);
    stepVillage(state, GLINT_WAIT_SECONDS);
    expect(isGlintVisible(state)).toBe(true);
    const { supplies, obstacle } = state.village.road;
    expect(tapGlint(state)).toBe(true);
    expect(state.village.road.supplies).toBe(supplies);
    expect(state.village.road.obstacle).toBe(obstacle + 1);
    expect(tapGlint(state)).toBe(false);
  });

  it('finds each material from its own stage on', () => {
    for (const { id, fromStage } of Object.values(VILLAGE_MATERIALS)) {
      const found = (stage: number) =>
        Array.from({ length: ROAD_OBSTACLES }, (_, obstacle) => getObstacleMaterial(stage, obstacle)).includes(id);
      expect(found(fromStage)).toBe(true);
      if (fromStage > 1) expect(found(fromStage - 1)).toBe(false);
    }
  });

  it('is helped by houses and by the stable', () => {
    const state = village();
    put(state, FIRST, 'house', 4);
    put(state, THIRD + 1, 'stable', 2);
    expect(getConvoyForce(state)).toBe(1 + getVillageBonusPct('house', 4) / 100);
    expect(getConvoySupplies(state)).toBe(CONVOY_SUPPLIES * (1 + getVillageBonusPct('stable', 2) / 100));
  });
});

describe('Keeping the Village', () => {
  it('survives a Prestige', () => {
    const state = village();
    put(state, FIRST, 'house', 4);
    state.totalCrops.wheat = 1e9;
    performPrestige(state);
    expect(state.village.lots[FIRST]).toMatchObject({ building: 'house', level: 4 });
  });

  it('goes on while the player is away', () => {
    const state = rich();
    foundBuilding(state, FIRST, 'house');
    const summary = simulateOfflineProgress(state, 3600, () => 0.5);
    expect(summary?.worksDone).toBe(true);
    expect(summary?.materialsGained.wood).toBe(state.village.delivery.wood);
    expect(state.village.delivery.wood).toBeGreaterThan(0);
  });

  it('comes back from a save as it was', () => {
    const state = rich();
    put(state, FIRST, 'house', 4);
    put(state, SECOND, 'store', 3);
    enlargeBuilding(state, FIRST);
    stepVillage(state, 100);
    expect(deserializeState(serializeState(state))?.village).toEqual({
      ...state.village,
      road: { ...state.village.road, glint: GLINT_WAIT_SECONDS, strikeTimer: 0 },
    });
  });

  it('opens bare land in a save from before it, and repairs a broken one', () => {
    const raw = JSON.parse(serializeState(village()));
    delete raw.village;
    expect(deserializeState(JSON.stringify(raw))?.village).toEqual(village().village);
    raw.village = {
      lots: [{ open: false, building: 'house', level: 9 }, ...Array(19).fill({ open: true, building: 'forge', level: 99 })],
      materials: { wood: -5, clay: 'x' },
      site: { lot: 99, left: NaN, total: 1 },
      road: { stage: -3, hp: 1e99, obstacle: 500 },
    };
    const fixed = deserializeState(JSON.stringify(raw))!.village;
    expect(fixed.lots.filter(({ building }) => building === 'forge')).toHaveLength(1);
    expect(fixed.lots[0]).toEqual({ open: false, building: null, level: 0 });
    expect(Math.max(...fixed.lots.map(({ level }) => level))).toBe(VILLAGE_MAX_LEVEL);
    expect(fixed.materials).toEqual({ wood: 0, clay: 0, iron: 0 });
    expect(fixed.site).toBeNull();
    expect(fixed.road).toMatchObject({ stage: 1, obstacle: ROAD_OBSTACLES - 1 });
  });
});
