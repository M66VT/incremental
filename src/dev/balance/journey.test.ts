import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../engine/simulation';
import { getSessionStart, simulateProgression } from './bot';
import { spendApples } from './botChoices';
import { DAY, classifySteps, getDroughts, getMastery, getNoveltyPerDay, getRelays } from './journey';
import { formatJourney, formatLevers } from './journeyReport';
import { ALL_UPGRADE_IDS, MECHANICS, getMechanic } from './mechanics';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import { PROFILES, checkTargets } from './targets';
import { DEFAULT_BOT, type Checkpoint, type Progression, type ProgressionStep } from './types';
import { getWalls } from './walls';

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
    at(3, scythe(15)),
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
    const bench = getMastery(run).find(({ mechanic }) => mechanic.id === 'bench')!;
    expect(bench.points.map(({ pct }) => Math.round(pct))).toEqual([0, 8, 20]);
    const [relay] = getRelays(run);
    // The Shop opens first but is kept apart
    expect(relay.next?.mechanic.id).toBe('prestige1');
    expect(relay.next?.pct).toBeCloseTo(8);
    expect(relay.toFull).toBeNull();
  });
});

describe('targets', () => {
  it('judge a milestone too early, on time, too late, or not at all when the run is too short', () => {
    const verdict = (run: Progression, scale = 1) =>
      checkTargets(run, scale).find(({ label }) => label === 'Boss 8')!.verdict;
    const boss = (day: number) => makeRun(30, [at(day, bossStep('merchant_badger'))]);
    expect(verdict(boss(1))).toBe('early');
    expect(verdict(boss(8))).toBe('ok');
    expect(verdict(boss(20))).toBe('late');
    expect(verdict(boss(11), 1.5)).toBe('ok');
    expect(verdict(makeRun(30, []))).toBe('late');
    expect(verdict(makeRun(3, []))).toBe('unknown');
  });
});

describe('walls', () => {
  it('name the resource that takes the longest to come', () => {
    const earned = {
      wheat: 0, apple: 0, berry: 0, gold: 0, amber: 0, pearls: 0,
      flour: 0, bread: 0, compote: 0, tart: 0, turnover: 0,
    };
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

  it('sells Apples to pay the Gold of an upgrade', () => {
    const state = createInitialState(() => 0.5);
    state.defeatedBosses.push('golden_crow', 'merchant_badger');
    state.bees.reaper = { unlocked: true, deployed: true };
    state.crops.apple = 3;
    spendApples(state, [], () => true);
    expect(state.beeUpgrades.bee_damage).toBe(1);
    expect(state.crops.apple).toBe(0);
  });

  it('plays a profile, and can leave a mechanic aside', () => {
    const options = { ...DEFAULT_BOT, ...PROFILES.average.options, minutes: 180 };
    const run = simulateProgression(options);
    const without = simulateProgression({ ...options, without: 'shop' });
    expect(run.clock).toBeGreaterThan(DAY);
    const shop = new Set<string>(getMechanic('shop').upgrades);
    const buysShop = (p: Progression) => p.steps.some((s) => s.upgrade && shop.has(s.upgrade.id));
    expect(buysShop(run)).toBe(true);
    expect(buysShop(without)).toBe(false);
    expect(formatJourney(run, 1)).toContain('MÉCANIQUES');
    expect(formatLevers(run, [{ without: 'shop', run: without }])).toContain('Sans Boutique');
  });
});
