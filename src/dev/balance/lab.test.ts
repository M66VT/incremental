import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, BOSS_TOUGHNESS, BOSSES, CROPS, UPGRADES, WAVES, getBossMaxHp } from '../../engine/config';
import { createInitialState, recordBossVictory } from '../../engine/simulation';
import { simulateProgression } from './bot';
import { getFlows, getPowerHistory, getPresence, getPurchaseValues, summarizeCycles } from './economy';
import { formatEconomy } from './economyReport';
import {
  checkBaseline,
  compareSummaries,
  compareToReal,
  getSpread,
  makeBaseline,
  searchFactor,
  summarize,
  testLuck,
  type Simulate,
} from './lab';
import { ALL_UPGRADE_IDS, MECHANICS } from './mechanics';
import { copyAtBest, getLevelGain, getPowerFactors } from './power';
import { TWEAKS, describeTweak, withTweaks } from './tweaks';
import { DEFAULT_BOT, type BotOptions, type Progression } from './types';
import { PROFILE_ORDER } from './targets';

// Frail bosses, so that this game opens enough whatever the balance
const frail = Object.fromEntries(BOSS_ORDER.map((id) => [`boss:${id}`, 0.05]));
const run = simulateProgression({ ...DEFAULT_BOT, minutes: 400, sessionMinutes: 30, tweaks: frail });
const whole = { from: 0, to: run.clock! };

/** A game whose Boss 6 falls after `days`. */
function fakeRun(days: number | null): Progression {
  const duration = 20 * 86_400;
  const steps: Progression['steps'] =
    days === null ? [] : [{ t: days * 3600, clock: days * 86_400, kind: 'boss', label: 'Boss 6', milestone: 'Boss 6' }];
  return { name: 'x', duration, clock: duration, steps, samples: [], hasPurchases: true };
}
const fakeSimulate =
  (days: (options: BotOptions) => number | null): Simulate =>
  async (jobs) =>
    jobs.map((job) => fakeRun(days(job)));

describe('power', () => {
  it('gives each upgrade the metric it improves', () => {
    const state = copyAtBest(createInitialState(), new Map());
    const gain = getLevelGain(state, 'scythe_damage', 0)!;
    expect(gain.metric).toBe('damage');
    expect(gain.pct).toBeGreaterThan(0);
    expect(getLevelGain(state, 'mill_amber', 0)?.metric).toBe('amber');
    expect(state.upgrades.scythe_damage).toBe(0); // Left as it was
  });

  it('sees what every upgrade brings, once everything is open', () => {
    const state = createInitialState();
    state.bestWave = WAVES.length;
    for (const boss of Object.values(BOSSES)) recordBossVictory(state, boss.id);
    for (const id of ALL_UPGRADE_IDS) {
      const trial = copyAtBest(state, new Map([['scythe_damage', 40], ['mill_crit', 1], ['giant_chance', 5], ['barn_plot', 20]]));
      expect(getLevelGain(trial, id, 1), id).not.toBeNull();
    }
  });

  it('splits power between mechanics, counting the Bench at its best', () => {
    const factors = getPowerFactors(createInitialState(), new Map([['scythe_damage', 1]]));
    expect(Object.keys(factors.damage)).toEqual(['bench']);
    expect(factors.damage.bench).toBeGreaterThan(1);
    const glowing = { ...createInitialState(), totalAmber: 1e6 };
    expect(getPowerFactors(glowing, new Map()).damage.glow).toBeGreaterThan(1);
    const last = getPowerHistory(run).damage.at(-1)!;
    expect(Object.values(last.shares).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    expect(last.total).toBeGreaterThan(1);
  });
});

describe('economy', () => {
  it('accounts for everything earned', () => {
    const flows = getFlows(run, whole);
    expect(flows.map(({ resource }) => resource)).toContain('wheat');
    for (const { spentPct, lostPct, keptPct } of flows) {
      expect(spentPct! + lostPct! + keptPct!).toBeGreaterThan(99);
      expect(spentPct! + lostPct! + keptPct!).toBeLessThan(101);
    }
  });

  it('ranks purchases by what they bring for their price', () => {
    const rated = getPurchaseValues(run, run.clock!).filter(({ perHour }) => perHour !== null);
    expect(rated.length).toBeGreaterThan(0);
    const open = rated.filter(({ verdict }) => verdict !== 'locked').map(({ perHour }) => perHour!);
    expect(open).toEqual([...open].sort((a, b) => b - a));
  });

  it('follows Prestiges and absences', () => {
    expect(run.cycles!.length).toBe(run.steps.filter(({ kind }) => kind === 'prestige').length);
    const cycle = { t: 0, clock: 0, wave: 20, best: { seconds: 300, perMinute: 4 } };
    const cycles = [1, 2, 3].map((count) => ({ ...cycle, count, seconds: 600, amber: count * 10 }));
    expect(summarizeCycles(cycles, 1)).toMatchObject([{ from: 1, to: 3, minutes: 10, amber: 20, amberPerMinute: 2 }]);
    const wheat = getPresence(run, whole).find(({ resource }) => resource === 'wheat')!;
    expect(wheat.awayPct).toBeGreaterThan(0);
    expect(wheat.awayPct).toBeLessThan(100);
    expect(formatEconomy(run)).toContain('ACTIF OU HORS LIGNE');
  });
});

describe('tweaks', () => {
  it('cover every upgrade, and always put the config back', () => {
    for (const { upgrades } of MECHANICS) {
      for (const id of upgrades) expect(TWEAKS.find((t) => t.id === `price:${id}`)?.slots.length).toBeGreaterThan(0);
    }
    const before = JSON.stringify([BOSS_TOUGHNESS, WAVES, CROPS, UPGRADES]);
    const hp = getBossMaxHp('amber_marmot');
    withTweaks({ 'boss:amber_marmot': 2 }, () => expect(getBossMaxHp('amber_marmot')).toBe(hp * 2));
    const all = Object.fromEntries(TWEAKS.map(({ id }) => [id, 1.37]));
    expect(() =>
      withTweaks(all, () => {
        throw new Error('stop');
      }),
    ).toThrow('stop');
    expect(JSON.stringify([BOSS_TOUGHNESS, WAVES, CROPS, UPGRADES])).toBe(before);
    expect(() => withTweaks({ nope: 2 }, () => 0)).toThrow('Réglage inconnu');
    expect(describeTweak('boss:amber_marmot', 2)).toContain('→');
  });
});

describe('lab', () => {
  it('sums games up, counting the ones that never got there', () => {
    expect(getSpread([3, null, 1])).toEqual({ median: 3, low: 1, high: null, missed: 1 });
    expect(getSpread([null, null])).toEqual({ median: null, low: null, high: null, missed: 2 });
  });

  it('tells a real change from chance', () => {
    const before = summarize([fakeRun(2), fakeRun(3), fakeRun(4)]);
    const boss = (days: number | null) =>
      compareSummaries(before, summarize([fakeRun(days)])).find(({ id }) => id === 'Boss 6')!;
    expect(boss(4).real).toBe(false);
    expect(boss(6)).toMatchObject({ delta: 3, real: true });
    expect(boss(null)).toMatchObject({ delta: null, real: true });
  });

  it('spots players locked out by bad luck', async () => {
    const rows = await testLuck(fakeSimulate(({ seed }) => (seed % 2 ? 3 : null)), DEFAULT_BOT, 4);
    expect(rows.find(({ id }) => id === 'Boss 6')).toMatchObject({ verdict: 'stuck', spread: { missed: 2 } });
  });

  it('finds the factor that puts a milestone on the wanted day', async () => {
    const options = { ...DEFAULT_BOT, sessionMinutes: 30 };
    const simulate = fakeSimulate(({ tweaks }) => 2 * tweaks['boss:bramble_hedgehog']);
    const goal = { tweak: 'boss:bramble_hedgehog', milestone: 'Boss 6', days: 3 };
    const { best, found } = await searchFactor(simulate, options, goal, 1);
    expect(found).toBe(true);
    expect(best!.factor).toBeCloseTo(1.5, 1);
    const never = await searchFactor(fakeSimulate(() => null), options, goal, 1);
    expect(never).toMatchObject({ best: null, found: false });
  });

  it('raises an alert only when the pace moves', async () => {
    const baseline = await makeBaseline(fakeSimulate(() => 3), 14, 2);
    const moved = async (days: number) =>
      (await checkBaseline(fakeSimulate(() => days), baseline)).filter(({ real, id }) => real && id === 'Boss 6').length;
    expect(await moved(3)).toBe(0);
    expect(await moved(5)).toBe(PROFILE_ORDER.length);
  });

  it('compares the simulated player with a real one, and stops early when asked', () => {
    expect(compareToReal(run, run).ratio).toBe(1);
    const cut = simulateProgression({ ...DEFAULT_BOT, until: 'Vague 3' });
    expect(cut.steps.at(-1)?.label).toBe('Vague 3');
    expect(cut.duration).toBeLessThan(600);
  });
});
