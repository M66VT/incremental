/** Experiments that play many games: chance, sensitivity, search for a value, drift since a baseline. */
import { BOSS_ORDER } from '../../engine/config';
import { DAY, classifySteps, getClock, getDroughts } from './journey';
import { getMilestones } from './metrics';
import { MILESTONE_WINDOWS, PROFILE_ORDER, PROFILES, type ProfileId } from './targets';
import { LAST_MILESTONE, getBossMilestone } from './steps';
import { SENSITIVITY_TWEAKS, getTweak } from './tweaks';
import { DEFAULT_BOT, type BotOptions, type Progression } from './types';

/** Plays games in the order given, on as many cores as the caller has. */
export type Simulate = (jobs: readonly BotOptions[]) => Promise<Progression[]>;

export interface Indicator {
  id: string;
  unit: 'j' | '';
  read: (run: Progression) => number | null;
}

/** Every Boss, then the waves with a target. */
export const MILESTONES: readonly string[] = [
  ...BOSS_ORDER.map(getBossMilestone),
  ...MILESTONE_WINDOWS.map(({ milestone }) => milestone),
];

/** What a change of balance is judged on. Times are in days, absences included. */
export const INDICATORS: readonly Indicator[] = [
  ...MILESTONES.map((milestone) => ({
    id: milestone,
    unit: 'j' as const,
    read: (run: Progression) => {
      const clock = getMilestones(run, 'clock').get(milestone);
      return clock === undefined ? null : clock / DAY;
    },
  })),
  {
    id: 'Plus long vide',
    unit: 'j',
    read: (run) =>
      Math.max(0, ...getDroughts(run, ['major', 'minor'], Infinity).map((d) => d.toClock - d.fromClock)) / DAY,
  },
  {
    id: 'Nouveautés',
    unit: '',
    read: (run) => classifySteps(run).filter(({ novelty }) => novelty !== 'repeat').length,
  },
  {
    id: 'Nouveautés, 2e moitié',
    unit: '',
    read: (run) => {
      const half = (run.clock ?? run.duration) / 2;
      return classifySteps(run).filter(({ step, novelty }) => novelty !== 'repeat' && getClock(step) > half).length;
    },
  },
];

/** One figure over several games. `null`: not reached by that game. */
export interface Spread {
  median: number | null;
  low: number | null;
  high: number | null;
  missed: number; // Games that never got there
}

export function getSpread(values: readonly (number | null)[]): Spread {
  const sorted = values.map((v) => v ?? Infinity).sort((a, b) => a - b);
  const pick = (index: number) => (Number.isFinite(sorted[index]) ? sorted[index] : null);
  return {
    median: pick(Math.floor((sorted.length - 1) / 2)),
    low: pick(0),
    high: pick(sorted.length - 1),
    missed: values.filter((v) => v === null).length,
  };
}

export type Summary = Record<string, Spread>;

export function summarize(runs: readonly Progression[]): Summary {
  return Object.fromEntries(INDICATORS.map(({ id, read }) => [id, getSpread(runs.map(read))]));
}

const withSeeds = (options: BotOptions, count: number): BotOptions[] =>
  Array.from({ length: count }, (_, i) => ({ ...options, seed: options.seed + i }));

/* ---- Chance ---- */

export type LuckVerdict = 'stable' | 'variable' | 'stuck' | 'never';

export interface LuckRow {
  id: string;
  unit: Indicator['unit'];
  spread: Spread;
  verdict: LuckVerdict;
}

const STABLE_SPREAD = 0.3; // Gap between the luckiest and the unluckiest, compared with the median
const STABLE_DAYS = 0.5; // Below this gap, nobody notices

/** The same player, with other dice: does bad luck lock anyone out? */
export async function testLuck(simulate: Simulate, options: BotOptions, games: number): Promise<LuckRow[]> {
  const summary = summarize(await simulate(withSeeds(options, games)));
  return INDICATORS.map(({ id, unit }) => {
    const spread = summary[id];
    const { median, low, high, missed } = spread;
    let verdict: LuckVerdict = 'stable';
    if (missed === games) verdict = 'never';
    else if (missed > 0) verdict = 'stuck';
    else if (high! - low! > Math.max(unit === 'j' ? STABLE_DAYS : 0, median! * STABLE_SPREAD)) verdict = 'variable';
    return { id, unit, spread, verdict };
  });
}

/* ---- Before and after, sensitivity ---- */

export interface Shift {
  id: string;
  unit: Indicator['unit'];
  before: number | null;
  after: number | null;
  /** `null` when one of the two never gets there. */
  delta: number | null;
  /** More than chance alone explains. */
  real: boolean;
}

export function compareSummaries(before: Summary, after: Summary): Shift[] {
  // What neither side reaches says nothing
  return INDICATORS.filter(({ id }) => {
    const [a, b] = [before[id], after[id]];
    return a && b && (a.median !== null || b.median !== null);
  }).map(({ id, unit }) => {
    const [a, b] = [before[id], after[id]];
    if (a.median === null || b.median === null) {
      return { id, unit, before: a.median, after: b.median, delta: null, real: a.median !== b.median };
    }
    const delta = b.median - a.median;
    const chance = (a.high ?? a.median) - (a.low ?? a.median);
    const least = unit === 'j' ? 0.1 : 3;
    return { id, unit, before: a.median, after: b.median, delta, real: Math.abs(delta) > Math.max(least, chance) };
  });
}

export interface SensitivityRow {
  tweak: string;
  shifts: Shift[];
  /** Sum of the relative changes that chance does not explain: 0 for a value without effect. */
  weight: number;
}

const LOST_MILESTONE_WEIGHT = 1;

/** Changes each value in turn by `percent`, the ones that matter most first. */
export async function testSensitivity(
  simulate: Simulate,
  options: BotOptions,
  percent: number,
  seeds: number,
): Promise<SensitivityRow[]> {
  const factor = 1 + percent / 100;
  const jobs = [
    ...withSeeds(options, seeds),
    ...SENSITIVITY_TWEAKS.flatMap((id) =>
      withSeeds({ ...options, tweaks: { ...options.tweaks, [id]: (options.tweaks[id] ?? 1) * factor } }, seeds),
    ),
  ];
  const runs = await simulate(jobs);
  const before = summarize(runs.slice(0, seeds));
  return SENSITIVITY_TWEAKS.map((tweak, i) => {
    const shifts = compareSummaries(before, summarize(runs.slice((i + 1) * seeds, (i + 2) * seeds)));
    const weight = shifts
      .filter(({ real }) => real)
      .reduce(
        (sum, { delta, before: from }) =>
          sum + (delta === null || !from ? LOST_MILESTONE_WEIGHT : Math.abs(delta) / from),
        0,
      );
    return { tweak, shifts, weight };
  }).sort((a, b) => b.weight - a.weight);
}

/* ---- Search ---- */

export interface SearchTry {
  factor: number;
  days: number | null; // `null`: not reached in time
}

export interface SearchResult {
  tries: SearchTry[]; // By factor
  best: SearchTry | null;
  /** Close enough to the goal. */
  found: boolean;
}

const SEARCH_RANGE = [0.25, 4] as const;
const SEARCH_WIDTH = 7; // Factors tried at once
const SEARCH_ROUNDS = 3;
const SEARCH_TOLERANCE = 0.1;
const SEARCH_LIMIT = 2; // Games stop at this many times the goal

/** Finds by how much to multiply a value so that a milestone falls on the wanted day. */
export async function searchFactor(
  simulate: Simulate,
  options: BotOptions,
  goal: { tweak: string; milestone: string; days: number },
  seeds: number,
): Promise<SearchResult> {
  getTweak(goal.tweak);
  if (options.sessionMinutes <= 0) throw new Error('La recherche demande un profil de joueur, avec des absences');
  const perDay = options.sessionMinutes * options.sessionsPerDay;
  const base: BotOptions = {
    ...options,
    minutes: Math.max(1, Math.ceil(goal.days * SEARCH_LIMIT)) * perDay,
    until: goal.milestone,
  };
  const tries = new Map<number, number | null>();
  const miss = (days: number | null) => Math.abs(Math.log((days ?? goal.days * SEARCH_LIMIT * 2) / goal.days));
  const rank = () =>
    [...tries].map(([factor, days]) => ({ factor, days })).sort((a, b) => miss(a.days) - miss(b.days));

  let [low, high]: [number, number] = [...SEARCH_RANGE];
  for (let round = 0; round < SEARCH_ROUNDS; round++) {
    const factors = Array.from({ length: SEARCH_WIDTH }, (_, i) =>
      Number((low * (high / low) ** (i / (SEARCH_WIDTH - 1))).toFixed(2)),
    ).filter((factor, i, all) => !tries.has(factor) && all.indexOf(factor) === i);
    if (factors.length === 0) break;
    const runs = await simulate(
      factors.flatMap((factor) => withSeeds({ ...base, tweaks: { ...base.tweaks, [goal.tweak]: factor } }, seeds)),
    );
    factors.forEach((factor, i) => {
      const days = runs.slice(i * seeds, (i + 1) * seeds).map((run) => {
        const clock = getMilestones(run, 'clock').get(goal.milestone);
        return clock === undefined ? null : clock / DAY;
      });
      tries.set(factor, getSpread(days).median);
    });
    // Look closer around the best one, between its neighbours
    const byFactor = [...tries.keys()].sort((a, b) => a - b);
    const at = byFactor.indexOf(rank()[0].factor);
    low = byFactor[Math.max(0, at - 1)];
    high = byFactor[Math.min(byFactor.length - 1, at + 1)];
  }
  const best = rank()[0];
  return {
    tries: [...tries].map(([factor, days]) => ({ factor, days })).sort((a, b) => a.factor - b.factor),
    best: best.days === null ? null : best,
    found: best.days !== null && Math.abs(best.days / goal.days - 1) <= SEARCH_TOLERANCE,
  };
}

/* ---- Drift ---- */

/** Pace of a balance that was judged good, kept in `baseline.json`. */
export interface Baseline {
  days: number;
  seeds: number;
  profiles: Record<ProfileId, Summary>;
}

export interface DriftRow extends Shift {
  profile: ProfileId;
}

export const BASELINE_DAYS = 30;
export const BASELINE_SEEDS = 3;

export function getProfileBot(id: ProfileId, days: number): BotOptions {
  const { options } = PROFILES[id];
  const minutes = days * options.sessionMinutes * options.sessionsPerDay;
  return { ...DEFAULT_BOT, ...options, minutes, until: LAST_MILESTONE };
}

export async function makeBaseline(simulate: Simulate, days: number, seeds: number): Promise<Baseline> {
  const runs = await simulate(PROFILE_ORDER.flatMap((id) => withSeeds(getProfileBot(id, days), seeds)));
  const summaries = PROFILE_ORDER.map((_, i) => summarize(runs.slice(i * seeds, (i + 1) * seeds)));
  const [casual, average, optimized, logs] = summaries;
  return { days, seeds, profiles: { casual, average, optimized, logs } };
}

/** Same games as the baseline, with the balance of today. */
export async function checkBaseline(simulate: Simulate, baseline: Baseline): Promise<DriftRow[]> {
  const today = await makeBaseline(simulate, baseline.days, baseline.seeds);
  return PROFILE_ORDER.flatMap((profile) =>
    compareSummaries(baseline.profiles[profile], today.profiles[profile]).map((row) => ({ ...row, profile })),
  );
}

/* ---- Real games ---- */

export interface FidelityRow {
  milestone: string;
  real: number; // Seconds of active play
  simulated: number;
}

export interface Fidelity {
  rows: FidelityRow[];
  /** Typical simulated time over the real one: 1 when both play alike. `null` without shared milestones. */
  ratio: number | null;
}

/** Does the simulated player get there when the real one did? */
export function compareToReal(real: Progression, simulated: Progression): Fidelity {
  const times = getMilestones(simulated);
  const rows = [...getMilestones(real)].flatMap(([milestone, t]) => {
    const other = times.get(milestone);
    return other === undefined || t <= 0 ? [] : [{ milestone, real: t, simulated: other }];
  });
  const ratios = rows.map(({ real: a, simulated: b }) => b / a).sort((a, b) => a - b);
  return { rows, ratio: ratios.length > 0 ? ratios[Math.floor((ratios.length - 1) / 2)] : null };
}
