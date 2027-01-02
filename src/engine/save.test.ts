import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BEE_UPGRADES,
  BEE_UPGRADE_ORDER,
  BUTTERFLY_PEARL_MAX,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MAX_BOSS_STARS,
  MAX_WAVE,
  MILL_GOOD_ORDER,
  MILL_UPGRADES,
  MILL_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  SAVE_VERSION,
  SHOP_UPGRADES,
  SHOP_UPGRADE_ORDER,
  UPGRADES,
  UPGRADE_ORDER,
} from './config';
import { OLDER_BENCH_VERSION, OLDER_HARVEST_VERSION, SINGLE_ROW_VERSION, OLDER_STOCK_CAPS } from './olderSaves';
import {
  SAVE_STORAGE_KEY,
  deserializeState,
  loadBackupSave,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeState,
} from './save';
import {
  createInitialState,
  getFrenzyTarget,
  getGoldenPlotCapacity,
  getMaxPearlCharges,
  getWaveQuota,
  stepSimulation,
} from './simulation';
import { brokenNumbers, openPlots, stateAfter } from './testStates';
import type { GameState } from './types';

/** Late game with something in every field. */
function lateGame(): GameState {
  const state = stateAfter('amber_dragon');
  Object.assign(state, {
    currentWave: 63, maxWaveUnlocked: 64, bestWave: 100, waveProgress: 7, autoAdvanceWave: false,
    gold: 1e22, totalGold: 2e22, totalReaped: 123_456, bestCombo: 250, frenzyCharge: 11,
    runLevel: 120, runXp: 5, amber: 1e13, totalAmber: 3e14, prestigeCount: 42,
    pearls: 12, totalPearls: 900, pearlCharges: 1, pearlTimer: 0,
  });
  for (const id of UPGRADE_ORDER) state.upgrades[id] = UPGRADES[id].maxLevel;
  for (const id of PRESTIGE_UPGRADE_ORDER) state.prestigeUpgrades[id] = 1;
  for (const id of SHOP_UPGRADE_ORDER) state.shopUpgrades[id] = 2;
  for (const id of BEE_UPGRADE_ORDER) state.beeUpgrades[id] = 3;
  for (const id of MILL_UPGRADE_ORDER) state.millUpgrades[id] = 1;
  state.barnUpgrades.barn_plot = 20;
  for (const id of MILL_GOOD_ORDER) {
    state.millGoods[id] = 5;
    state.totalMillGoods[id] = 50;
    state.millActive[id] = true;
    state.millProgress[id] = 1.5;
  }
  state.crops.lotus = 1.25e25;
  state.totalCrops.lotus = 2.5e25;
  state.itemStock.giant_dew = 8;
  state.itemActiveTimers.giant_dew = 33.5;
  state.bees.queen.deployed = false;
  state.bossStars = { amber_marmot: 3, amber_dragon: 1 };
  state.bossLessons = ['zone', 'weak']; // In the order of the config
  state.lifetime.frenzies = 77;
  state.lifetime.ruptures = 5;
  state.settings.reducedMotion = true;
  // Plots and golden plots as the game itself would leave them
  const synced = deserializeState(serializeState(state))!;
  synced.goldenPlots = openPlots(synced).slice(0, 3);
  Object.assign(synced.plots[12], { stage: 'mature', golden: true, giant: true, playerHits: 4 });
  return synced;
}

/** Loads the late game after changing its raw JSON. */
function loadWith(change: (raw: Record<string, any>) => void): GameState {
  const raw = JSON.parse(serializeState(lateGame()));
  change(raw);
  return deserializeState(JSON.stringify(raw))!;
}

describe('Save round trip', () => {
  it('gives the same game back, new or late', () => {
    for (const state of [createInitialState(), lateGame()]) {
      const raw = serializeState(state); // Also dates the state itself
      expect(deserializeState(raw)).toEqual(state);
    }
  });

  it('ends what only lasts while playing', () => {
    const loaded = loadWith((raw) => {
      raw.frenzyTimer = 5;
      raw.harvestCombo = 40;
      raw.harvestComboTimer = 2;
      raw.lastReapedTile = 3;
    });
    expect(loaded).toMatchObject({ frenzyTimer: 0, harvestCombo: 0, harvestComboTimer: 0, lastReapedTile: null });
  });
});

describe('Save clamping', () => {
  it('brings every level back within its limits', () => {
    for (const [value, atMax] of [[1e9, true], [-5, false], ['oops', false], [null, false]] as const) {
      const loaded = loadWith((raw) => {
        for (const key of ['upgrades', 'prestigeUpgrades', 'shopUpgrades', 'beeUpgrades', 'millUpgrades']) {
          for (const id of Object.keys(raw[key])) raw[key][id] = value;
        }
      });
      for (const id of UPGRADE_ORDER) expect(loaded.upgrades[id]).toBe(atMax ? UPGRADES[id].maxLevel : 0);
      for (const id of PRESTIGE_UPGRADE_ORDER) expect(loaded.prestigeUpgrades[id]).toBe(atMax ? PRESTIGE_UPGRADES[id].maxLevel : 0);
      for (const id of SHOP_UPGRADE_ORDER) expect(loaded.shopUpgrades[id]).toBe(atMax ? SHOP_UPGRADES[id].maxLevel : 0);
      for (const id of BEE_UPGRADE_ORDER) expect(loaded.beeUpgrades[id]).toBe(atMax ? BEE_UPGRADES[id].maxLevel : 0);
      for (const id of MILL_UPGRADE_ORDER) expect(loaded.millUpgrades[id]).toBe(atMax ? MILL_UPGRADES[id].maxLevel : 0);
    }
  });

  it('gives back the crops of the Bench upgrades that moved elsewhere, once', () => {
    const before = stateAfter('granary_rat_king');
    Object.assign(before, { maxWaveUnlocked: 15, bestWave: 15, runLevel: 38 });
    before.crops.apple = 100;
    before.upgrades.scythe_damage = 12;
    const older = { ...JSON.parse(serializeState(before)), version: OLDER_BENCH_VERSION };
    delete older.marketUpgrades;
    delete older.millStations;
    Object.assign(older.upgrades, { scythe_damage: 30, apple_bee: 2, blade_temper: 1 });
    older.shopUpgrades.shop_damage = 12;
    older.totalMillGoods.flour = 3;
    older.pearls = 5;
    const loaded = deserializeState(JSON.stringify(older))!;
    expect(loaded.crops.apple).toBe(100 + 12 + 42); // The price of its first two levels
    expect(loaded.crops.berry).toBe(4000);
    expect(loaded.gold).toBe(600);
    expect(loaded.upgrades).toMatchObject({ scythe_damage: 15, scythe_apple: 4, scythe_berry: 0 }); // Fifteen of the forty Apple levels
    expect(loaded.upgrades).not.toHaveProperty('apple_bee');
    expect(loaded.shopUpgrades.shop_damage).toBe(SHOP_UPGRADES.shop_damage.maxLevel);
    expect(loaded.pearls).toBe(5 + 90 + 115);
    expect(loaded.millStations).toMatchObject({ flour: true, compote: false });
    expect(loaded).toMatchObject({ maxWaveUnlocked: 15, runLevel: 38, defeatedBosses: before.defeatedBosses });
    expect(loaded.version).toBe(SAVE_VERSION);
    expect(deserializeState(serializeState(loaded))!.crops.apple).toBe(loaded.crops.apple);
  });

  it('shares the single Bench rows of version 303 out between the crops', () => {
    const older = { ...JSON.parse(serializeState(stateAfter('silk_spider'))), version: SINGLE_ROW_VERSION };
    older.upgrades = { scythe_damage: 15 + 15 + 6, water_power: 9, harvest_yield: 55, relentless: 4 };
    older.crops.wheat = 5e6;
    const loaded = deserializeState(JSON.stringify(older))!;
    expect(loaded.upgrades).toMatchObject({
      scythe_damage: 15,
      scythe_apple: 10,
      scythe_berry: 5,
      scythe_grape: 0,
      water_power: 9,
      water_apple: 0,
      harvest_lotus: 10,
      relentless: 4,
    });
    expect(loaded.crops.wheat).toBe(5e6);
    expect(loaded.version).toBe(SAVE_VERSION);
  });

  it('brings the huge stocks of the older economy down to its new scale', () => {
    const older = { ...JSON.parse(serializeState(lateGame())), version: OLDER_HARVEST_VERSION };
    Object.assign(older.crops, { wheat: 5e20, apple: 120 });
    older.millGoods.flour = 1e9;
    const loaded = deserializeState(JSON.stringify(older))!;
    expect(loaded.crops).toMatchObject({ wheat: OLDER_STOCK_CAPS.crops, apple: 120 });
    expect(loaded.gold).toBe(OLDER_STOCK_CAPS.gold);
    expect(loaded.millGoods.flour).toBe(OLDER_STOCK_CAPS.goods);
    expect(loaded.millUpgrades).toEqual(lateGame().millUpgrades);
    // Only once: the same game may then grow past these bounds
    loaded.crops.wheat = 3e6;
    expect(deserializeState(serializeState(loaded))!.crops.wheat).toBe(3e6);
  });

  it('brings the bees that now come with a Boss already beaten', () => {
    const loaded = loadWith((raw) => {
      raw.defeatedBosses = ['amber_marmot'];
      for (const id of Object.keys(raw.bees)) raw.bees[id] = { unlocked: false, deployed: false };
    });
    expect(loaded.bees.reaper).toEqual({ unlocked: true, deployed: true });
    expect(loaded.bees.waterer.unlocked).toBe(false);
  });

  it('gives back the Apples of the harvest row that became a talent, once', () => {
    const raw = JSON.parse(serializeState(createInitialState()));
    raw.upgrades.harvest_apple = 3;
    raw.crops.apple = 100;
    const loaded = deserializeState(JSON.stringify(raw))!;
    expect(loaded.crops.apple).toBe(100 + 16 + 33 + 67);
    expect(deserializeState(serializeState(loaded))!.crops.apple).toBe(loaded.crops.apple);
  });

  it('gives back the Pearls of the harvest upgrade the Shop no longer sells, once', () => {
    const raw = JSON.parse(serializeState({ ...createInitialState(), pearls: 5 }));
    raw.shopUpgrades.shop_yield = 2;
    const loaded = deserializeState(JSON.stringify(raw))!;
    const [first, second] = SHOP_UPGRADES.shop_damage.costs;
    expect(loaded.pearls).toBe(5 + first + second);
    expect(loaded.shopUpgrades).not.toHaveProperty('shop_yield');
    expect(deserializeState(serializeState(loaded))!.pearls).toBe(loaded.pearls);
  });

  it('keeps waves in order: current, open, record', () => {
    const high = loadWith((raw) => Object.assign(raw, { currentWave: 1e9, maxWaveUnlocked: 1e9, bestWave: 1e9 }));
    expect(high).toMatchObject({ currentWave: MAX_WAVE, maxWaveUnlocked: MAX_WAVE, bestWave: MAX_WAVE });
    const low = loadWith((raw) => Object.assign(raw, { currentWave: 30, maxWaveUnlocked: 20, bestWave: 2 }));
    expect(low).toMatchObject({ currentWave: 20, maxWaveUnlocked: 20, bestWave: 20 });
    expect(loadWith((raw) => delete raw.bestWave).bestWave).toBe(64);
  });

  it('keeps wave progress and Frenzy charge within what they ask for', () => {
    const loaded = loadWith((raw) => Object.assign(raw, { waveProgress: 1e9, frenzyCharge: 1e9 }));
    expect(loaded.waveProgress).toBeLessThanOrEqual(getWaveQuota(loaded, loaded.maxWaveUnlocked));
    expect(loaded.frenzyCharge).toBeLessThanOrEqual(getFrenzyTarget(loaded));
  });

  it('turns the plots of older saves into Barn plots, and never sends the player back to the Ram', () => {
    const loaded = loadWith((raw) => {
      delete raw.barnUpgrades;
      raw.defeatedBosses = ['amber_marmot', 'orchard_boar', 'copper_fox', 'golden_crow'];
      raw.prestigeUpgrades = { extra_plot: 4, extra_plot_2: 1 };
    });
    expect(loaded.barnUpgrades.barn_plot).toBe(2 + 2 + 5);
    expect(openPlots(loaded)).toHaveLength(10);
    expect(loaded.defeatedBosses).toEqual(['amber_marmot', 'barn_ram', 'orchard_boar', 'copper_fox', 'golden_crow']);

    const young = loadWith((raw) => {
      delete raw.barnUpgrades;
      raw.prestigeUpgrades = {};
      raw.defeatedBosses = ['amber_marmot'];
      raw.bestWave = 4;
    });
    expect(young.defeatedBosses).toEqual(['amber_marmot']);
    expect(young.barnUpgrades.barn_plot).toBe(0);
  });

  it('keeps Barn levels whole and within their maximum', () => {
    for (const [value, level] of [[99, 24], [-3, 0], [2.7, 2], ['x', 0]] as const) {
      expect(loadWith((raw) => (raw.barnUpgrades = { barn_plot: value })).barnUpgrades.barn_plot).toBe(level);
    }
  });

  it('keeps known fight lessons only, and accepts a save from before them', () => {
    const lessons = (value: unknown) => loadWith((raw) => { raw.bossLessons = value as never; }).bossLessons;
    expect(lessons(['weak', 'weak', 'nothing'])).toEqual(['weak']);
    expect(lessons(undefined)).toEqual([]);
    expect(lessons('weak')).toEqual([]);
  });

  it('drops unknown Bosses, and stars of Bosses still standing', () => {
    const loaded = loadWith((raw) => {
      raw.defeatedBosses = ['amber_marmot', 'amber_marmot', 'nobody', 'orchard_boar'];
      raw.bossStars = { amber_marmot: 99, orchard_boar: -1, copper_fox: 3, nobody: 2 };
    });
    expect(loaded.defeatedBosses).toEqual(['amber_marmot', 'orchard_boar']);
    expect(loaded.bossStars).toEqual({ amber_marmot: MAX_BOSS_STARS });
  });

  it('keeps golden plots open, unique and within the capacity', () => {
    const loaded = loadWith((raw) => {
      raw.goldenPlots = [12, 12, -1, 99, 'x', null, 13, 7, 11, 17, 8, 6, 16, 18];
    });
    const capacity = getGoldenPlotCapacity(loaded);
    expect(loaded.goldenPlots).toEqual([12, 13, 7, 11, 17, 8, 6, 16, 18].slice(0, capacity));
    expect(loadWith((raw) => (raw.defeatedBosses = ['amber_marmot'])).goldenPlots).toEqual([]);
    expect(loadWith((raw) => (raw.goldenPlots = 'x')).goldenPlots).toEqual([]);
  });

  it('repairs Butterflies, vial and item timers', () => {
    const loaded = loadWith((raw) => {
      raw.butterflies = [
        { rewardItem: 'nothing' },
        null,
        { rewardItem: 'giant_dew', x: 9, y: 'a', pearls: 1e9, golden: 1 },
        { rewardItem: 'giant_dew', pearls: -4 },
      ];
      raw.pearlCharges = 1e9;
      raw.itemActiveTimers.giant_dew = 1e9;
    });
    expect(loaded.butterflies).toEqual([
      expect.objectContaining({ x: 1, y: 0.5, pearls: BUTTERFLY_PEARL_MAX, golden: true, waiting: true }),
      expect.objectContaining({ pearls: 0, golden: false }),
    ]);
    expect(loaded.pearlCharges).toBe(getMaxPearlCharges(loaded));
    expect(loaded.itemActiveTimers.giant_dew).toBe(ITEM_MAX_STACKED_DURATION_SECONDS);
  });

  it('repairs an unknown plot stage that would block the field forever', () => {
    expect(loadWith((raw) => (raw.plots[12].stage = 'unknown')).plots[12].stage).toBe('growing');
    expect(loadWith((raw) => (raw.plots = [])).plots).toHaveLength(25);
  });

  it('loads a playable game whatever single field is broken', () => {
    const keys = Object.keys(createInitialState()).filter((key) => !['version', 'autoAdvanceWave'].includes(key));
    for (const key of keys) {
      for (const junk of [undefined, null, -1, 'oops', [], {}, [null], { a: 1 }]) {
        const loaded = loadWith((raw) => (raw[key] = junk));
        expect(loaded, `${key}=${JSON.stringify(junk)}`).not.toBeNull();
        for (let i = 0; i < 5; i++) stepSimulation(loaded, 1);
        expect(brokenNumbers(loaded), `${key}=${JSON.stringify(junk)}`).toEqual([]);
      }
    }
  });
});

describe('Save slots', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['corrupted', `{"version":${SAVE_VERSION},"cro`],
    ['from a newer version', JSON.stringify({ ...createInitialState(), version: SAVE_VERSION + 1 })],
    ['from before the redesign', JSON.stringify({ ...createInitialState(), version: 217 })],
    ['without a version', JSON.stringify({ ...createInitialState(), version: undefined })],
  ])('keeps a backup of a save that is %s', (_label, raw) => {
    localStorage.setItem(SAVE_STORAGE_KEY, raw);
    expect(loadFromLocalStorage()).toBeNull();

    // The fresh game auto-saves over the main slot: the backup must survive
    saveToLocalStorage(createInitialState());
    expect(loadFromLocalStorage()).not.toBeNull();
    expect(loadBackupSave()).toBe(raw);
  });

  it('creates no backup for a readable save', () => {
    saveToLocalStorage(createInitialState());
    expect(loadFromLocalStorage()).not.toBeNull();
    expect(loadBackupSave()).toBeNull();
  });
});
