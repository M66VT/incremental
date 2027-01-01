import { describe, expect, it } from 'vitest';
import {
  BEES,
  BEE_BASE_DAMAGE_PCT,
  BEE_VIGOR_STEP_PCT,
  BEE_ORDER,
  BEE_UPGRADES,
  BEE_UPGRADE_ORDER,
  CROPS,
  CROP_ORDER,
  MILL_UPGRADES,
  PRESTIGE_BEE_STEP_PCT,
  QUEEN_POWER_STEP_PCT,
} from './config';
import {
  buyBeeUpgradeBulk,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeBulkQuote,
  getBeeCritChanceAtLevel,
  getBeeDamage,
  getBeeDamagePctAtLevel,
  getBeeDps,
  getBeePowerMultiplier,
  getCritChance,
  getDampSoilBonusPct,
  getExpectedHarvestYield,
  getGleanedCrops,
  getGiantChance,
  getGleanerLureChanceAtLevel,
  getGleanerShareAtLevel,
  getMarketSellValue,
  getNextBeeUpgradeWave,
  getPearlButterflyChance,
  getScytheDamage,
  getSwarmSpeedPct,
  getWatererPowerPctAtLevel,
  getWatererSurge,
  getWaterSurge,
  getWetnessDecayPerSecond,
  goToWave,
  hasAnyHiveAction,
  isBeeActive,
  isBeeUpgradeOpen,
  isHiveUnlocked,
  maybeSpawnButterfly,
  pickBeeTarget,
  recordBossVictory,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
  toggleBeeDeployed,
} from './simulation';
import { pickWatererTarget } from './simulation/tick';
import { beatBosses, openBarnPlots, openPlots, ripen, sharpenScythe, stateAfter } from './testStates';
import type { CropId, FieldEvent, GameState } from './types';

const noLuck = () => 0.99;

function rest(state: GameState, ...bees: (keyof GameState['bees'])[]): GameState {
  for (const id of bees) state.bees[id].deployed = false;
  return state;
}

/** Only fresh, dry sprouts. */
function sprout(state: GameState): GameState {
  for (const plot of state.plots) Object.assign(plot, { stage: 'growing', growth: 0, wetness: 0 });
  return state;
}

describe('Hive', () => {
  it.each(BEE_ORDER)('welcomes the %s with its Boss, ready to work', (id) => {
    const { boss } = BEES[id];
    const state = stateAfter(boss);
    expect(isHiveUnlocked(state)).toBe(true);
    expect(isBeeActive(state, id)).toBe(true);
    expect(toggleBeeDeployed(state, id)).toBe(false);
    expect(isBeeActive(state, id)).toBe(false);
    expect(toggleBeeDeployed(state, id)).toBe(true);
    state.bees[id].unlocked = false;
    expect(toggleBeeDeployed(state, id)).toBe(false);
  });

  it('sells Vigour for Apples from the Toad on, for good', () => {
    const state = stateAfter('bramble_hedgehog');
    state.crops.apple = BEE_UPGRADES.bee_vigor.costs[0];
    expect(buyBeeUpgradeBulk(state, 'bee_vigor', '1')).toBe(0);
    recordBossVictory(state, 'pond_toad');
    expect(hasAnyHiveAction(state)).toBe(true);
    expect(buyBeeUpgradeBulk(state, 'bee_vigor', 'max')).toBe(1);
    expect(state.crops.apple).toBe(0);
    expect(getBeePowerMultiplier(state)).toBeCloseTo(1 + BEE_VIGOR_STEP_PCT / 100, 6);
  });

  it('sells the other upgrades for Gold, once the Market is open and the bee is there', () => {
    const state = stateAfter('pond_toad');
    state.gold = 1e30;
    expect(hasAnyHiveAction(state)).toBe(false);
    expect(buyBeeUpgradeBulk(state, 'bee_damage', 'max')).toBe(0);
    beatBosses(state, 'merchant_badger');
    expect(hasAnyHiveAction(state)).toBe(true);
    expect(buyBeeUpgradeBulk(state, 'queen_power', '1')).toBe(0);

    const { costs, maxLevel } = BEE_UPGRADES.bee_speed;
    state.gold = costs[0] + costs[1] + 1;
    expect(getBeeBulkQuote(state, 'bee_speed', '5').canAfford).toBe(false);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', '5')).toBe(0);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', 'max')).toBe(2);
    expect(state.gold).toBe(1);
    state.gold = 1e30;
    expect(buyBeeUpgradeBulk(state, 'bee_speed', 'max')).toBe(maxLevel - 2);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', '1')).toBe(0);
  });

  it('never works so fast that the simulation loops for ever', () => {
    for (const [id, bee] of [['bee_speed', 'reaper'], ['waterer_speed', 'waterer']] as const) {
      const { maxLevel } = BEE_UPGRADES[id];
      for (let level = 1; level <= maxLevel; level++) {
        expect(getBeeActionIntervalAtLevel(level, bee)).toBeLessThan(getBeeActionIntervalAtLevel(level - 1, bee));
      }
      expect(getBeeActionIntervalAtLevel(maxLevel, bee)).toBeGreaterThanOrEqual(0.25);
    }
  });
});

describe('Reaper Bee', () => {
  it('cuts ripe crops for a share of the Scythe, and never waters', () => {
    const state = sprout(stateAfter('amber_marmot'));
    sharpenScythe(state);
    expect(getBeeDamage(state) / getScytheDamage(state)).toBeCloseTo(BEE_BASE_DAMAGE_PCT / 100, 1);
    expect(getBeeDps(state)).toBeGreaterThan(0);
    const interval = getBeeActionInterval(state)!;
    const events: FieldEvent[] = [];
    stepSimulation(state, interval, events, noLuck);
    expect(pickBeeTarget(state)).toBeNull();
    expect(events.some((e) => e.kind === 'bee_act' || e.kind === 'water')).toBe(false);

    const [index] = openPlots(state);
    ripen(state, index);
    expect(pickBeeTarget(state)).toBe(index);
    const wheat = state.crops.wheat;
    stepSimulation(state, interval, events, noLuck);
    expect(events).toContainEqual(expect.objectContaining({ kind: 'reap', source: 'bee', tileIndex: index }));
    expect(state.crops.wheat).toBeGreaterThan(wheat);
    expect(getBeeDamagePctAtLevel(1)).toBeGreaterThan(BEE_BASE_DAMAGE_PCT);
  });

  it('rests on demand', () => {
    const state = rest(stateAfter('amber_marmot'), 'reaper');
    expect(getBeeActionInterval(state)).toBeNull();
    expect(getBeeDps(state)).toBe(0);
  });

  it('sells a night on Apples for more than one on early Wheat once upgraded', () => {
    const nightGold = (wave: number, crop: CropId) => {
      const state = stateAfter('merchant_badger');
      for (const id of BEE_UPGRADE_ORDER) state.beeUpgrades[id] = BEE_UPGRADES[id].maxLevel;
      sharpenScythe(state);
      state.maxWaveUnlocked = CROPS.apple.startWave + 2;
      goToWave(state, wave);
      state.autoAdvanceWave = false;
      const report = simulateOfflineProgress(state, 3600, () => 0.5)!;
      return getMarketSellValue(state, crop, report.cropsGained[crop]);
    };
    expect(nightGold(CROPS.apple.startWave + 1, 'apple')).toBeGreaterThan(nightGold(7, 'wheat'));
  });
});

describe('Waterer Bee', () => {
  it('waters the driest sprout, always less than the player', () => {
    const state = sprout(rest(stateAfter('golden_crow'), 'reaper'));
    const [driest, ...others] = openPlots(state);
    for (const i of others) state.plots[i].wetness = 0.9;
    expect(pickWatererTarget(state)).toBe(driest);
    expect(getWatererSurge(state) / getWaterSurge(state)).toBeCloseTo(getWatererPowerPctAtLevel(0) / 100, 6);
    expect(getWatererPowerPctAtLevel(BEE_UPGRADES.waterer_power.maxLevel)).toBeLessThan(100);

    const events: FieldEvent[] = [];
    stepSimulation(state, getBeeActionInterval(state, 'waterer')!, events, noLuck);
    expect(events.filter((e) => e.kind === 'bee_act')).toEqual([
      expect.objectContaining({ mode: 'water' }),
    ]);
    expect(events.some((e) => e.kind === 'hit')).toBe(false);
  });

  it('speeds up the field while the player is away too', () => {
    const harvest = (waterer: boolean) => {
      const state = sprout(stateAfter('golden_crow'));
      sharpenScythe(state);
      state.autoAdvanceWave = false;
      state.bees.waterer.deployed = waterer;
      return simulateOfflineProgress(state, 3600, noLuck)!.reapedCount;
    };
    expect(harvest(true)).toBeGreaterThan(harvest(false));
  });

  it('has a Mill upgrade that keeps the soil damp longer', () => {
    const state = stateAfter('golden_crow');
    const base = getWetnessDecayPerSecond(state);
    const { maxLevel } = MILL_UPGRADES.mill_damp_soil;
    state.millUpgrades.mill_damp_soil = maxLevel;
    expect(base / getWetnessDecayPerSecond(state)).toBeCloseTo(1 + getDampSoilBonusPct(maxLevel) / 100, 6);
  });
});

describe('Later upgrades of the bees', () => {
  const LATER = BEE_UPGRADE_ORDER.filter((id) => BEE_UPGRADES[id].minWave !== undefined);
  const veteran = (level = 0) => {
    const state = stateAfter('amber_dragon');
    for (const id of LATER) state.beeUpgrades[id] = level;
    return state;
  };

  it('open one after the other with the highest wave ever reached', () => {
    const state = stateAfter('hornet_queen');
    state.gold = 1e30;
    state.pearlOpened = [...LATER];
    for (const id of LATER) {
      const wave = BEE_UPGRADES[id].minWave!;
      state.bestWave = wave - 1;
      expect(isBeeUpgradeOpen(state, id), id).toBe(false);
      expect(buyBeeUpgradeBulk(state, id, '1')).toBe(0);
      expect(getNextBeeUpgradeWave(state)).toBe(wave);
      state.bestWave = wave;
      expect(buyBeeUpgradeBulk(state, id, '1'), id).toBe(1);
    }
    expect(getNextBeeUpgradeWave(state)).toBeNull();
  });

  it('give the Reaper critical hits of her own', () => {
    const state = veteran();
    expect(getCritChance(state, 'bee')).toBe(getCritChance(state));
    const dps = getBeeDps(state);
    state.beeUpgrades.bee_crit = 10;
    expect(getCritChance(state, 'bee')).toBeCloseTo(getCritChance(state) + getBeeCritChanceAtLevel(10), 6);
    expect(getBeeDps(state)).toBeGreaterThan(dps);
  });

  it('let the Waterer reach a second plot and help giants where she has been', () => {
    const water = (drop: number) => {
      const state = openBarnPlots(rest(veteran(), 'reaper'), 3);
      state.beeUpgrades.waterer_drop = drop;
      for (const plot of state.plots) if (plot.unlocked) Object.assign(plot, { stage: 'growing', growth: 0, maxGrowth: 1e9 });
      stepSimulation(state, getBeeActionInterval(state, 'waterer')!, [], () => 0.05);
      return state;
    };
    expect(water(0).plots.filter((p) => p.beeWatered)).toHaveLength(1);
    const state = water(1);
    expect(state.plots.filter((p) => p.beeWatered)).toHaveLength(2);
    state.beeUpgrades.waterer_dew = 10;
    expect(getGiantChance(state, true)).toBeGreaterThan(getGiantChance(state));
  });

  it('let the Gleaner bring twice as much, and Pearls with the harvests of the bees', () => {
    const gleaned = (level: number) => {
      const state = veteran();
      state.beeUpgrades.gleaner_double = level;
      const [index] = openPlots(state);
      ripen(state, index);
      state.plots[index].crop = 'apple';
      strikePlot(state, index, 1, 0, [], () => 0.01);
      return state.crops.wheat;
    };
    expect(gleaned(1)).toBeCloseTo(2 * gleaned(0), 6);

    const draws = (source: 'player' | 'bee') => {
      const state = veteran();
      state.butterflies = [];
      state.beeUpgrades.gleaner_lure = 10;
      const roll = getPearlButterflyChance(state) + getGleanerLureChanceAtLevel(10) / 2;
      const rolls = [0.99, roll];
      const lure = source === 'bee' ? getGleanerLureChanceAtLevel(10) : 0;
      return maybeSpawnButterfly(state, [], () => rolls.shift() ?? 0.99, lure);
    };
    expect(draws('bee')).toBe(true);
    expect(draws('player')).toBe(false);
  });

  it('hurry every bee while the Queen works', () => {
    const pace = (state: ReturnType<typeof stateAfter>) =>
      (['reaper', 'waterer'] as const).map((id) => getBeeActionInterval(state, id)!);
    const slow = pace(veteran());
    const fast = pace(veteran(10));
    slow.forEach((seconds, i) => expect(seconds / fast[i]).toBeCloseTo(1 + getSwarmSpeedPct(10) / 100, 1));
    expect(pace(rest(veteran(10), 'queen'))).toEqual(slow);
  });
});

describe('Zeal of the bees', () => {
  it('lets the Reaper and the Waterer act twice at once', () => {
    const count = (zeal: number, kind: 'hit' | 'water') => {
      const state = stateAfter('iron_mole');
      state.prestigeUpgrades.prestige_zeal = zeal;
      state.upgrades.water_splash = 0;
      const growing = kind === 'water';
      for (const plot of state.plots.filter(({ unlocked }) => unlocked)) {
        Object.assign(plot, growing ? { stage: 'growing', growth: 0, maxGrowth: 1e9 } : { stage: 'mature', hp: 1e30, maxHp: 1e30 });
      }
      Object.assign(state.bees[growing ? 'reaper' : 'waterer'], { deployed: false });
      const events: FieldEvent[] = [];
      for (let i = 0; i < 100; i++) stepSimulation(state, 0.1, events, () => 0.01);
      return events.filter((event) => event.kind === kind).length;
    };
    for (const kind of ['hit', 'water'] as const) {
      expect(count(1, kind)).toBe(2 * count(0, kind));
      expect(count(0, kind)).toBeGreaterThan(0);
    }
  });
});

describe('Gleaner Bee', () => {
  it('brings a share of the best harvest of every older crop, on each reap', () => {
    const state = stateAfter('hourglass_owl');
    state.maxWaveUnlocked = 40;
    goToWave(state, 40);
    const crop: CropId = 'pumpkin';
    const gleaned = getGleanedCrops(state, crop);
    const older = CROP_ORDER.slice(0, CROP_ORDER.indexOf(crop));
    expect(gleaned.map((g) => g.crop)).toEqual(older);
    gleaned.forEach((g, i) => {
      const lastWave = CROPS[CROP_ORDER[i + 1]].startWave - 1;
      const best = getExpectedHarvestYield(state, g.crop, 1, {}, lastWave);
      expect(g.amount).toBeCloseTo(best * getGleanerShareAtLevel(0), 6);
    });
    expect(getGleanedCrops(state, 'wheat')).toEqual([]);

    const [index] = openPlots(state);
    ripen(state, index);
    state.plots[index].crop = crop;
    const before = { ...state.crops };
    strikePlot(state, index, 1, 0, [], noLuck);
    for (const g of gleaned) {
      expect(state.crops[g.crop] - before[g.crop]).toBeCloseTo(g.amount, 6);
      expect(state.totalCrops[g.crop]).toBeCloseTo(state.crops[g.crop], 6);
    }
  });

  it('does nothing while it rests, and more with each level', () => {
    const state = stateAfter('hourglass_owl');
    const [first] = getGleanedCrops(state, 'apple');
    state.beeUpgrades.gleaner_share = BEE_UPGRADES.gleaner_share.maxLevel;
    expect(getGleanedCrops(state, 'apple')[0].amount).toBeGreaterThan(first.amount);
    rest(state, 'gleaner');
    expect(getGleanedCrops(state, 'apple')).toEqual([]);
  });
});

describe('Queen Bee', () => {
  it('strengthens the Reaper and the Waterer, on top of Prestige', () => {
    const state = stateAfter('hornet_queen');
    sharpenScythe(state);
    const level = 5;
    state.beeUpgrades.queen_power = level;
    const read = () => [getBeeDamage(state), getWatererSurge(state)];
    const gleaned = getGleanedCrops(state, 'apple')[0].amount;
    rest(state, 'queen');
    expect(getBeePowerMultiplier(state)).toBe(1);
    const alone = read();
    state.bees.queen.deployed = true;
    const queen = 1 + ((level + 1) * QUEEN_POWER_STEP_PCT) / 100; // Helps from level 0
    read().forEach((value, i) => expect(value / alone[i]).toBeCloseTo(queen, 2));
    expect(getGleanedCrops(state, 'apple')[0].amount).toBe(gleaned); // Harvests only add up
    state.prestigeUpgrades.prestige_bee = 3;
    expect(getBeePowerMultiplier(state)).toBeCloseTo(queen * (1 + (3 * PRESTIGE_BEE_STEP_PCT) / 100), 6);
  });

  it('is not there before her Boss', () => {
    const state = stateAfter('mist_wolf');
    expect(isBeeActive(state, 'queen')).toBe(false);
    expect(recordBossVictory(state, 'hornet_queen')).toBe(true);
    expect(isBeeActive(state, 'queen')).toBe(true);
  });
});
