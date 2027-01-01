import { describe, expect, it } from 'vitest';
import {
  BUTTERFLY_BASE_CHANCE,
  BUTTERFLY_BASE_STOCK,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_PEARL_CHANCE,
  BUTTERFLY_PEARL_MAX,
  BUTTERFLY_SWARM_CHANCE,
  BUTTERFLY_SWARM_SIZE,
  GOLDEN_BUTTERFLY_CHANCE,
  GOLDEN_BUTTERFLY_LOOT,
  MAX_WAVE,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  UPGRADES,
  VILLAGE_FIRST_LOTS,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  catchButterfly,
  createInitialState,
  getBenchButterflyChanceAtLevel,
  getButterflyChance,
  getButterflyMaxPearls,
  getNectarChanceAtLevel,
  getPearlButterflyChance,
  getPearlLoadMultiplier,
  getButterflyStockCapacity,
  getPrestigeButterflyChanceAtLevel,
  getWaitingButterflyCount,
  maybeSpawnButterfly,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
} from './simulation';
import { createRng, openPlots, ripen, sharpenScythe, stateAfter } from './testStates';
import type { BossId, FieldEvent, GameState } from './types';

/** After this Boss, with the gift of the Fox already caught. */
function meadow(boss: BossId): GameState {
  const state = stateAfter(boss);
  state.butterflies = [];
  state.lifetime.butterfliesSeen = 0;
  return state;
}

function busyHive(): GameState {
  const state = meadow('golden_crow');
  state.beeUpgrades = { ...state.beeUpgrades, bee_damage: 9, bee_speed: 9 };
  sharpenScythe(state);
  return state;
}

describe('Butterflies', () => {
  it('begin with a guaranteed one that waits after the Fox', () => {
    const state = stateAfter('copper_fox');
    expect(state.butterflies).toHaveLength(1);
    expect(state.lifetime.butterfliesSeen).toBe(1);
    for (let i = 0; i < BUTTERFLY_DURATION_SECONDS * 20; i++) stepSimulation(state, 0.1, [], () => 0.99);
    expect(state.butterflies).toHaveLength(1);
    const loaded = deserializeState(serializeState(state))!;
    const [gift] = loaded.butterflies;
    const stock = loaded.itemStock[gift.rewardItem];
    expect(catchButterfly(loaded, gift)).toBe(gift.rewardItem);
    expect(loaded.itemStock[gift.rewardItem]).toBe(stock + 1);
    expect(catchButterfly(loaded, gift)).toBeNull();
  });

  it('come from harvests, more often with each upgrade', () => {
    expect(maybeSpawnButterfly(createInitialState(), [], () => 0)).toBe(false);
    const state = meadow('copper_fox');
    expect(getButterflyChance(state)).toBeCloseTo(BUTTERFLY_BASE_CHANCE, 6);
    state.upgrades.butterfly_chance = UPGRADES.butterfly_chance.maxLevel;
    state.prestigeUpgrades.prestige_butterfly = PRESTIGE_UPGRADES.prestige_butterfly.maxLevel;
    const chance =
      BUTTERFLY_BASE_CHANCE +
      getBenchButterflyChanceAtLevel(state.upgrades.butterfly_chance) +
      getPrestigeButterflyChanceAtLevel(state.prestigeUpgrades.prestige_butterfly);
    expect(getButterflyChance(state)).toBeCloseTo(chance, 6);
    expect(maybeSpawnButterfly(state, [], () => chance)).toBe(false);
    expect(maybeSpawnButterfly(state, [], () => chance - 0.001)).toBe(true);
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(false); // One group at a time
    for (let i = 0; i < BUTTERFLY_DURATION_SECONDS * 10 + 1; i++) stepSimulation(state, 0.1, [], () => 0.99);
    expect(state.butterflies).toHaveLength(0);
  });

  it('come on the last wave too', () => {
    const state = meadow('copper_fox');
    state.currentWave = state.maxWaveUnlocked = MAX_WAVE;
    const [index] = openPlots(state);
    ripen(state, index);
    strikePlot(state, index, 1, 0, [], () => 0);
    expect(state.butterflies).toHaveLength(1);
  });

  it('sometimes carry Pearls, fly in swarms after the Wolf, turn golden after the Heron', () => {
    const plain = meadow('ember_salamander');
    maybeSpawnButterfly(plain, [], () => 0);
    expect(plain.butterflies).toEqual([expect.objectContaining({ pearls: 0, golden: false })]);

    // Misses the plain Butterfly, then draws the best at every roll
    const pearls = (boss: BossId) => {
      const state = meadow(boss);
      const rolls = [0.99, 0, 0, 0, 0.99];
      maybeSpawnButterfly(state, [], () => rolls.shift() ?? 0.99);
      return state.butterflies[0].pearls;
    };
    expect(pearls('copper_fox')).toBe(1);
    expect(getPearlButterflyChance(meadow('copper_fox'))).toBe(BUTTERFLY_PEARL_CHANCE);
    const nectar = meadow('silk_spider');
    nectar.millUpgrades.mill_nectar = 1;
    expect(getPearlButterflyChance(nectar)).toBeCloseTo(BUTTERFLY_PEARL_CHANCE + getNectarChanceAtLevel(1), 6);
    expect(getButterflyMaxPearls(meadow('silk_spider'))).toBe(BUTTERFLY_PEARL_MAX);

    const swarm = meadow('mist_wolf');
    maybeSpawnButterfly(swarm, [], () => 0);
    expect(swarm.butterflies).toHaveLength(BUTTERFLY_SWARM_SIZE);
    expect(swarm.lifetime.butterfliesSeen).toBe(BUTTERFLY_SWARM_SIZE);

    const golden = meadow('storm_heron');
    maybeSpawnButterfly(golden, [], () => 0);
    expect(golden.butterflies.every((b) => b.golden)).toBe(true);
  });

  it('carry more Pearls with the garden of the Village, a fraction being a chance of one more', () => {
    const state = meadow('silk_spider');
    Object.assign(state.village.lots[VILLAGE_FIRST_LOTS[0]], { open: true, building: 'garden', level: 5 });
    expect(getPearlLoadMultiplier(state)).toBe(1.5);
    const load = (...rolls: number[]) => {
      state.butterflies = [];
      maybeSpawnButterfly(state, [], () => rolls.shift() ?? 0.99);
      return state.butterflies[0].pearls;
    };
    expect(load(0.99, 0, 0, 0, 0, 0.49)).toBe(2);
    expect(load(0.99, 0, 0, 0, 0, 0.51)).toBe(1);
    expect(getButterflyMaxPearls(state)).toBe(Math.ceil(BUTTERFLY_PEARL_MAX * 1.5));
  });

  it('give five times as much when golden, Pearls included', () => {
    const state = meadow('storm_heron');
    maybeSpawnButterfly(state, [], () => 0);
    const [first] = state.butterflies;
    first.pearls = 2;
    const stock = state.itemStock[first.rewardItem];
    const { pearls } = state;
    const events: FieldEvent[] = [];
    catchButterfly(state, first, events);
    const gained = first.pearls * GOLDEN_BUTTERFLY_LOOT;
    expect(gained).toBeGreaterThan(0);
    expect(state.itemStock[first.rewardItem]).toBe(stock + GOLDEN_BUTTERFLY_LOOT);
    expect(state.pearls).toBe(pearls + gained);
    expect(state.totalPearls).toBe(state.pearls);
    expect(events[0]).toMatchObject({ kind: 'butterfly_catch', amount: GOLDEN_BUTTERFLY_LOOT, pearls: gained, golden: true });
    expect(state.butterflies).toHaveLength(BUTTERFLY_SWARM_SIZE - 1);
  });

  it('follow the announced odds', () => {
    const state = meadow('storm_heron');
    const rng = createRng(11);
    const groups = 1500;
    let seen = 0;
    let swarms = 0;
    let golden = 0;
    let loaded = 0;
    for (let i = 0; i < groups; i++) {
      state.butterflies = [];
      while (!maybeSpawnButterfly(state, [], rng));
      seen += state.butterflies.length;
      if (state.butterflies.length > 1) swarms += 1;
      golden += state.butterflies.filter((b) => b.golden).length;
      loaded += state.butterflies.filter((b) => b.pearls > 0).length;
      expect(state.butterflies.every((b) => b.pearls <= BUTTERFLY_PEARL_MAX)).toBe(true);
    }
    expect(swarms / groups).toBeCloseTo(BUTTERFLY_SWARM_CHANCE, 0);
    expect(golden / seen).toBeCloseTo(GOLDEN_BUTTERFLY_CHANCE, 1);
    const pearlShare = getPearlButterflyChance(state) / (getButterflyChance(state) + getPearlButterflyChance(state));
    expect(loaded / groups).toBeCloseTo(pearlShare, 1);
  });
});

describe('Butterflies while away', () => {
  it('wait up to the capacity of the shelter, and only those are counted', () => {
    const state = busyHive();
    simulateOfflineProgress(state, 3600, () => 0);
    expect(getWaitingButterflyCount(state)).toBe(BUTTERFLY_BASE_STOCK);

    state.millUpgrades.mill_butterfly = MILL_UPGRADES.mill_butterfly.maxLevel;
    const capacity = getButterflyStockCapacity(state);
    expect(capacity).toBeGreaterThan(BUTTERFLY_BASE_STOCK);
    const summary = simulateOfflineProgress(state, 3600, () => 0);
    expect(summary!.butterfliesWaiting).toBe(capacity);
    expect(state.lifetime.butterfliesSeen).toBe(capacity);
    // Far enough apart to be tapped one by one
    expect(new Set(state.butterflies.map((b) => b.x.toFixed(2))).size).toBe(capacity);

    const back = deserializeState(serializeState(state))!;
    for (let i = 0; i < 1200; i++) stepSimulation(back, 0.1, [], () => 0.9);
    expect(back.butterflies).toHaveLength(capacity);
    for (const b of back.butterflies) {
      expect(b.x).toBeGreaterThan(0.1);
      expect(b.x).toBeLessThan(0.9);
    }
    // They do not stop another one from passing by
    expect(maybeSpawnButterfly(back, [], () => 0)).toBe(true);
  });

  it('keep only as many of a passing swarm as there is room for', () => {
    const state = meadow('storm_heron');
    for (const bee of Object.values(state.bees)) bee.deployed = false;
    maybeSpawnButterfly(state, [], () => 0);
    expect(deserializeState(serializeState(state))!.butterflies).toEqual([
      expect.objectContaining({ waiting: true, golden: true }),
    ]);
    simulateOfflineProgress(state, 3600, () => 0.99);
    expect(state.butterflies).toHaveLength(BUTTERFLY_BASE_STOCK);
  });
});
