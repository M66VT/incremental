import { describe, expect, it } from 'vitest';
import { BOSSES, UPGRADES } from '../../engine/config';
import { createInitialState, getBossOutlook, getGoldenPlotCapacity, simulateOfflineProgress } from '../../engine/simulation';
import { getSessionStart, simulateProgression } from './bot';
import { spendAbsence } from './botAbsence';
import { gildPlots, planBossFight, sellSpareCrops, shopAtBench, shopWithPearls } from './botChoices';
import { DAY, classifySteps, getDroughts, getMastery, getNoveltyPerDay, getRelays } from './journey';
import { formatJourney, formatLevers } from './journeyReport';
import { ALL_UPGRADE_IDS, MECHANICS, getMaxLevel, getMechanic } from './mechanics';
import { NO_AMOUNTS } from './purchases';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import { MILESTONE_WINDOWS, PROFILES, checkTargets } from './targets';
import { DEFAULT_BOT, type Checkpoint, type Progression, type ProgressionStep } from './types';
import { getWalls } from './walls';

const SLOW_TEST_MS = 20_000; // Several days of play

function at(day: number, step: Omit<ProgressionStep, 't'>): ProgressionStep {
  return { t: day * 3600, clock: day * DAY, ...step };
}

function makeRun(days: number, steps: ProgressionStep[], checkpoints?: Checkpoint[]): Progression {
  return {
    name: 'x',
    duration: days * 3600,
    clock: days * DAY,
    steps,
    samples: [],
    hasPurchases: true,
    checkpoints,
  };
}

const scythe = (level: number) => purchaseStep('upgrade', 'scythe_damage', level)!;

describe('mechanics', () => {
  it('own each upgrade exactly once', () => {
    const owned = MECHANICS.flatMap(({ upgrades }) => upgrades);
    expect([...owned].sort()).toEqual([...ALL_UPGRADE_IDS].sort());
  });
});

describe('novelty', () => {
  const run = makeRun(4, [
    at(0.1, scythe(1)),
    at(0.2, scythe(2)),
    at(0.5, prestigeStep(1)),
    at(1.1, scythe(1)),
    at(1.2, scythe(2)),
    at(1.5, prestigeStep(2)),
    at(3, scythe(UPGRADES.scythe_damage.maxLevel)),
  ]);

  it('leaves out what a Prestige makes the player do again', () => {
    expect(classifySteps(run).map(({ novelty }) => novelty)).toEqual([
      'major',
      'minor',
      'major',
      'repeat',
      'repeat',
      'repeat',
      'major',
    ]);
    expect(getNoveltyPerDay(run).map(({ counts }) => counts.repeat)).toEqual([0, 3, 0, 0]);
    const [longest] = getDroughts(run, ['major', 'minor'], 1);
    expect([longest.fromClock / DAY, longest.toClock / DAY]).toEqual([0.5, 3]);
  });
});

describe('mastery', () => {
  it('keeps the best level across cycles and tells how far a mechanic was at the next one', () => {
    const run = makeRun(10, [
      at(0.1, scythe(6)),
      at(1, bossStep('amber_marmot')),
      at(2, bossStep('orchard_boar')),
      at(3, scythe(1)),
      at(4, scythe(15)),
    ]);
    const total = getMechanic('bench').upgrades.reduce((sum, id) => sum + getMaxLevel(id), 0);
    const bench = getMastery(run).find(({ mechanic }) => mechanic.id === 'bench')!;
    expect(bench.points.map(({ pct }) => pct)).toEqual([0, (6 / total) * 100, (15 / total) * 100]);
    const [relay] = getRelays(run);
    // The Shop opens first but is kept apart
    expect(relay.next?.mechanic.id).toBe('combo');
    expect(relay.next?.pct).toBeCloseTo((6 / total) * 100);
    expect(relay.toFull).toBeNull();
  });
});

describe('targets', () => {
  it('judge a milestone too early, on time, too late, or not at all when the run is too short', () => {
    const { milestone, from, to } = MILESTONE_WINDOWS.find((w) => w.from > 1)!;
    const wave = waveStep(Number(milestone.match(/\d+/)![0]));
    const verdict = (run: Progression, scale = 1) =>
      checkTargets(run, scale).find(({ label }) => label === milestone)!.verdict;
    const long = to * 2;
    const reach = (day: number) => makeRun(long, [at(day, wave)]);
    expect(verdict(reach(from / 2))).toBe('early');
    expect(verdict(reach((from + to) / 2))).toBe('ok');
    expect(verdict(reach(to * 1.2))).toBe('late');
    expect(verdict(reach(to * 1.2), 1.5)).toBe('ok');
    expect(verdict(makeRun(long, []))).toBe('late');
    expect(verdict(makeRun(from / 2, []))).toBe('unknown');
  });
});

describe('walls', () => {
  it('name the resource that takes the longest to come', () => {
    const earned = NO_AMOUNTS;
    const open = [
      { id: 'a', gain: null, label: 'a', costs: { wheat: 100, gold: 100 } },
      { id: 'b', gain: null, label: 'b', costs: { gold: 50 } },
      { id: 'c', gain: null, label: 'c', costs: { apple: 1 }, needsLevel: 20 },
    ];
    const run = makeRun(6, [at(1, waveStep(2)), at(5, waveStep(3))], [
      { t: 0, clock: 0, earned, open, hitsPerCrop: 5 },
      { t: 4 * 3600, clock: 4 * DAY, earned: { ...earned, wheat: 4000, gold: 40 }, open, hitsPerCrop: 9 },
    ]);
    const [wall] = getWalls(run, 1);
    expect(wall.hitsPerCrop).toBe(9);
    expect(wall.blockers).toEqual([
      { resource: 'gold', count: 2, nearest: 'b', waitSeconds: 5 * DAY },
      { resource: 'level', count: 1, nearest: 'c', waitSeconds: null },
    ]);
  });
});

describe('simulated player over days', () => {
  it('spreads sessions over the day and keeps a night of 8 h', () => {
    const hours = [0, 1, 2, 3].map((i) => getSessionStart(i, 60, 3) / 3600);
    expect(hours).toEqual([0, 7.5, 15, 24]);
    expect(getSessionStart(2, 30, 1)).toBe(2 * DAY);
  });

  it('sells what the Bench has no use for, and keeps the rest', () => {
    const state = createInitialState(() => 0.5);
    state.defeatedBosses.push('merchant_badger');
    state.crops.lotus = 10; // No open upgrade asks for it yet
    state.crops.wheat = 10;
    sellSpareCrops(state, [], () => true);
    expect(state.crops).toMatchObject({ lotus: 0, wheat: 10 });
    expect(state.gold).toBeGreaterThan(0);
  });

  it('buys the whole Bench but what it leaves aside', () => {
    const state = createInitialState(() => 0.5);
    state.crops.wheat = 1e9;
    shopAtBench(state, [], (id) => id !== 'water_power');
    expect(state.upgrades.scythe_damage).toBeGreaterThan(0);
    expect(state.upgrades.water_power).toBe(0);
    expect(state.upgrades.scythe_damage).toBeLessThanOrEqual(UPGRADES.scythe_damage.maxLevel);
  });

  it('fights a boss once its wave is reached, as soon as its skill allows', () => {
    const state = createInitialState(() => 0.5);
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    expect(planBossFight(state, 'hold')).toBeNull();
    state.bestWave = BOSSES.amber_marmot.wave;
    expect(planBossFight(state, 'hold')).toBe('ready');
    const level = Array.from({ length: UPGRADES.scythe_damage.maxLevel }, (_, i) => i).find((i) => {
      state.upgrades.scythe_damage = i;
      return getBossOutlook(state, 'amber_marmot') === 'tight';
    });
    expect(level).toBeDefined();
    expect(planBossFight(state, 'aim')).toBe('ready');
    expect(planBossFight(state, 'hold')).toBeNull();
  });

  it('spends its Pearls whatever is still locked in the Shop', () => {
    const state = createInitialState(() => 0.5);
    state.defeatedBosses.push('amber_marmot');
    state.pearls = 1000;
    for (let i = 0; i < 5; i++) shopWithPearls(state, [], () => true);
    expect(Object.values(state.shopUpgrades).reduce((a, b) => a + b, 0)).toBe(5);
  });

  it('gilds as many plots as it can', () => {
    const state = createInitialState(() => 0.5);
    state.defeatedBosses.push('orchard_boar', 'golden_crow', 'cursed_scarecrow');
    for (const plot of state.plots) plot.unlocked = true;
    gildPlots(state);
    expect(new Set(state.goldenPlots).size).toBe(getGoldenPlotCapacity(state));
  });

  it('spends a long absence at about the pace of the engine', () => {
    const build = () => {
      const state = createInitialState(() => 0.5);
      state.defeatedBosses.push('amber_marmot', 'orchard_boar', 'copper_fox', 'golden_crow', 'granary_rat_king');
      state.bees.reaper = { unlocked: true, deployed: true };
      state.upgrades.scythe_damage = 20;
      state.maxWaveUnlocked = 6;
      state.bestWave = 6;
      state.millActive.flour = true;
      return state;
    };
    const makeRng = () => {
      let n = 7;
      return () => (n = (n * 16807) % 2147483647) / 2147483647;
    };
    const [exact, quick] = [build(), build()];
    simulateOfflineProgress(exact, 6 * 3600, makeRng());
    spendAbsence(quick, 6 * 3600, makeRng());
    expect(quick.totalReaped / exact.totalReaped).toBeCloseTo(1, 1);
    expect(quick.totalCrops.wheat / exact.totalCrops.wheat).toBeCloseTo(1, 1);
    expect(quick.totalMillGoods.flour / exact.totalMillGoods.flour).toBeCloseTo(1, 1);
    expect(quick.runLevel).toBeCloseTo(exact.runLevel, -1);
    expect(quick.lifetime.offlineSeconds).toBe(exact.lifetime.offlineSeconds);
  });

  it('plays a profile, and can leave a mechanic aside', () => {
    const options = { ...DEFAULT_BOT, ...PROFILES.average.options, minutes: 160 };
    const run = simulateProgression(options);
    const without = simulateProgression({ ...options, without: 'shop' });
    expect(run.clock).toBeGreaterThan(DAY);
    const shop = new Set<string>(getMechanic('shop').upgrades);
    const buysShop = (p: Progression) => p.steps.some((s) => s.upgrade && shop.has(s.upgrade.id));
    expect(buysShop(run)).toBe(true);
    expect(buysShop(without)).toBe(false);
    expect(formatJourney(run, 1)).toContain('MÉCANIQUES');
    expect(formatLevers(run, [{ without: 'shop', run: without }])).toContain('Sans Boutique');
  }, SLOW_TEST_MS);
});
