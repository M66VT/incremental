import { describe, expect, it } from 'vitest';
import { CROP_ORDER, SAVE_VERSION } from '../../engine/config';
import { simulateProgression } from './bot';
import { readGames } from './logs';
import { fitPace, getLongestGaps, getMilestones, getStepBuckets, getWheatRate } from './metrics';
import { DEFAULT_BOT, type Progression } from './types';

const run = simulateProgression({ ...DEFAULT_BOT, minutes: 20 });

function line(type: string, simSec: number, snap: object, data?: object, minute = 0): string {
  const base = { w: 1, maxW: 1, lvl: 1, p: 0, plots: 1, dmg: 1, water: 0.58, wheat: 0 };
  const ts = `2026-12-29T10:${String(minute).padStart(2, '0')}:00.000Z`;
  return JSON.stringify({ v: SAVE_VERSION, ts, simSec, type, data, snap: { ...base, ...snap } });
}

describe('simulated player', () => {
  it('plays the same game twice, and faster with a faster thumb', () => {
    expect(simulateProgression({ ...DEFAULT_BOT, minutes: 20 })).toEqual(run);
    const fast = simulateProgression({ ...DEFAULT_BOT, minutes: 20, strikesPerSecond: 6 });
    expect(getMilestones(fast).get('Vague 4')).toBeLessThan(getMilestones(run).get('Vague 4')!);
  });

  it('beats Bosses, and sleeps when asked to', () => {
    expect(getMilestones(run).has('Boss 1')).toBe(true);
    const rested = simulateProgression({ ...DEFAULT_BOT, minutes: 300, sessionMinutes: 30 });
    expect(rested.duration).toBeLessThan(301 * 60);
    expect(rested.clock).toBeGreaterThan(rested.duration * 2);
    const { away } = rested.checkpoints!.at(-1)!;
    expect(CROP_ORDER.some((crop) => away![crop] > 0)).toBe(true);
  }, 20_000);
});

describe('metrics', () => {
  it('count every step once and find the longest wait', () => {
    const total = getStepBuckets(run, 300).reduce((sum, bucket) => sum + bucket.total, 0);
    expect(total).toBe(run.steps.length);

    const sparse: Progression = {
      name: 'x',
      duration: 100,
      samples: [],
      hasPurchases: true,
      steps: [
        { t: 10, kind: 'purchase', label: 'a' },
        { t: 70, kind: 'wave', label: 'b' },
      ],
    };
    expect(getLongestGaps(sparse, 2)).toEqual([
      { from: 10, to: 70, before: 'b' },
      { from: 70, to: 100, before: 'fin du relevé' },
    ]);
  });

  it('fit the pace of a run back to the one that made it', () => {
    expect(fitPace(run, DEFAULT_BOT)).toBe(DEFAULT_BOT.strikesPerSecond);
    expect(getWheatRate(run, 300).length).toBeGreaterThan(1);
  });
});

describe('run logs', () => {
  it('rebuild a game across a page reload, without the time spent away', () => {
    const [game, ...others] = readGames([
      {
        file: 'a.jsonl',
        text: [
          line('save_reset', 300, {}),
          line('wave_unlock', 350, { maxW: 2, dmg: 2 }, { wave: 2 }, 1),
          // The page reloads: its clock starts again from zero
          line('session_start', 0, { maxW: 2, dmg: 2 }, undefined, 2),
          line('offline_summary', 28_800, { maxW: 2, dmg: 2 }, { simulatedSeconds: 28_800 }, 3),
          line('upgrade', 28_840, { maxW: 2, dmg: 3 }, { id: 'scythe_damage', level: 4 }, 4),
          'line cut sho',
        ].join('\n'),
      },
    ]);
    expect(others).toHaveLength(0);
    expect(game.duration).toBe(90);
    expect(game.hasPurchases).toBe(true);
    expect(game.steps.map(({ t, label }) => [t, label])).toEqual([
      [50, 'Vague 2'],
      [90, 'Établi : Dégâts de Faux 4'],
    ]);
  });

  it('separate two games and leave out the ones joined midway', () => {
    const game = (type: string, minute: number, snap = {}) =>
      [line(type, 0, snap, undefined, minute), line('snapshot', 90, snap, undefined, minute + 1)].join('\n');
    expect(readGames([{ file: 'a', text: `${game('save_reset', 0)}\n${game('save_reset', 5)}` }])).toHaveLength(2);
    expect(readGames([{ file: 'b', text: game('session_start', 0, { maxW: 9, dmg: 40 }) }])).toEqual([]);
  });

  it('of older versions are read, set apart, and never joined with a game of today', () => {
    const old = [line('save_reset', 0, {}), line('snapshot', 90, {}, undefined, 1)].map((text) => {
      const { v: _, ...entry } = JSON.parse(text);
      return JSON.stringify(entry);
    });
    const today = [line('session_start', 0, {}, undefined, 2), line('snapshot', 90, {}, undefined, 3)];
    const games = readGames([
      { file: 'a', text: old.join('\n') },
      { file: 'b', text: today.join('\n') },
    ]);
    expect(games.map(({ outdated }) => outdated ?? false)).toEqual([false, true]);
  });

  it('starts a game of its own when a save is imported, and flags the help of the DEV panel', () => {
    const own = [line('save_reset', 0, {}), line('snapshot', 120, {}, undefined, 2)];
    const imported = [
      line('save_import', 0, { maxW: 17, dmg: 1454 }, undefined, 3),
      line('snapshot', 300, { maxW: 18, dmg: 1500 }, undefined, 8),
      line('dev_action', 310, { maxW: 18, dmg: 1500 }, { action: 'x' }, 9),
    ];
    const games = readGames([{ file: 'a', text: [...own, ...imported].join('\n') }]);
    expect(games.map(({ duration }) => duration)).toEqual([310, 120]);
    expect(games[0].name).toMatch(/importée.*outils DEV/);
    expect(games[1].name).not.toMatch(/importée|DEV/);
  });

  it('are joined by their name, even when two games look the same', () => {
    const named = (game: string, type: string, simSec: number, minute: number) =>
      JSON.stringify({ ...(JSON.parse(line(type, simSec, {}, undefined, minute)) as object), game });
    const games = readGames([
      { file: 'a', text: [named('one', 'session_start', 0, 0), named('one', 'snapshot', 100, 2)].join('\n') },
      { file: 'b', text: [named('two', 'session_start', 0, 3), named('two', 'snapshot', 200, 6)].join('\n') },
      { file: 'c', text: [named('one', 'session_start', 0, 7), named('one', 'snapshot', 50, 8)].join('\n') },
    ]);
    expect(games.map(({ duration }) => duration).sort()).toEqual([150, 200]);
  });

  it('rebuild income, Prestige losses, absences and presence from the full entries', () => {
    const zero = { flour: 0, bread: 0, compote: 0, tart: 0, turnover: 0 };
    const full = (wheat: number, levels = {}) => ({
      levels,
      bosses: ['amber_marmot', 'orchard_boar'],
      bees: [],
      mill: [],
      goods: zero,
      totals: { crops: { wheat, apple: 0, berry: 0 }, goods: zero, gold: 0, amber: 0, pearls: 0 },
    });
    const at = (type: string, sec: number, clock: number, act: number, snap: object, data?: object) =>
      JSON.stringify({
        ...JSON.parse(line(type, sec, { apple: 0, berry: 0, gold: 0, amber: 0, pearls: 0, scale: 1, ...snap }, data)),
        actSec: act,
        ts: new Date(Date.UTC(2026, 11, 30) + clock * 1000).toISOString(),
      });
    const [game] = readGames([
      {
        file: 'a',
        text: [
          at('save_reset', 0, 0, 0, { full: full(0) }),
          at('snapshot', 600, 600, 300, { wheat: 50, full: full(100, { scythe_damage: 2 }) }),
          at('prestige', 1200, 1200, 600, { p: 1, wheat: 0, full: full(150) }, { prestigeCount: 1, amberEarned: 5 }),
          at('offline_summary', 8400, 8400, 600, { p: 1, wheat: 300, full: full(450) }, { simulatedSeconds: 7200 }),
        ].join('\n'),
      },
    ]);
    expect(game).toMatchObject({ duration: 1200, clock: 8400, handsOn: 600 });
    expect(game.cycles).toMatchObject([{ count: 1, amber: 5, seconds: 1200 }]);
    const last = game.checkpoints!.at(-1)!;
    expect([last.earned.wheat, last.lost!.wheat, last.away!.wheat]).toEqual([450, 50, 300]);
    expect(last.factors!.damage.bench).toBeGreaterThan(1); // Best level, even after the Prestige
    expect(last.open.length).toBeGreaterThan(0);
  });
});
