/** Figures read from a progression, real or simulated. */
import { simulateProgression } from './bot';
import type { BotOptions, Progression, ProgressionStep, StepKind } from './types';

export interface Gap {
  from: number;
  to: number;
  before: string; // What comes at the end of the wait
}

export interface StepBucket {
  from: number;
  counts: Record<StepKind, number>;
  total: number;
}

/** Steps gained in each slice of time. The last slice may be cut short by the end of the run. */
export function getStepBuckets(run: Progression, sliceSeconds: number): StepBucket[] {
  const buckets: StepBucket[] = Array.from(
    { length: Math.max(1, Math.ceil(run.duration / sliceSeconds)) },
    (_, i) => ({
      from: i * sliceSeconds,
      counts: { purchase: 0, wave: 0, boss: 0, prestige: 0 },
      total: 0,
    }),
  );
  for (const step of run.steps) {
    const bucket = buckets[Math.min(buckets.length - 1, Math.floor(step.t / sliceSeconds))];
    bucket.counts[step.kind] += 1;
    bucket.total += 1;
  }
  return buckets;
}

/** Longest waits without any step, longest first. */
export function getLongestGaps(run: Progression, count: number): Gap[] {
  const gaps: Gap[] = [];
  let from = 0;
  for (const step of [...run.steps].sort((a, b) => a.t - b.t)) {
    if (step.t > from) gaps.push({ from, to: step.t, before: step.label });
    from = Math.max(from, step.t);
  }
  if (run.duration > from) gaps.push({ from, to: run.duration, before: 'fin du relevé' });
  return gaps.sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, count);
}

/** Time of each milestone, in active play or since the start with absences included. */
export function getMilestones(run: Progression, by: 't' | 'clock' = 't'): Map<string, number> {
  const times = new Map<string, number>();
  for (const step of run.steps) {
    const time = by === 't' ? step.t : (step.clock ?? step.t);
    if (step.milestone && !times.has(step.milestone)) times.set(step.milestone, time);
  }
  return times;
}

const MAX_LISTED_PRESTIGES = 5;
const MILESTONE_KINDS: readonly StepKind[] = ['wave', 'boss', 'prestige'];

/** Every milestone met by at least one run: waves, then bosses, then the first Prestiges. */
export function listMilestones(runs: readonly Progression[]): string[] {
  const rank = (step: ProgressionStep) =>
    MILESTONE_KINDS.indexOf(step.kind) * 1000 + Number(step.milestone?.match(/\d+/)?.[0] ?? 0);
  const ranks = new Map<string, number>();
  for (const run of runs) {
    for (const step of run.steps) if (step.milestone) ranks.set(step.milestone, rank(step));
  }
  const lastListed = MILESTONE_KINDS.indexOf('prestige') * 1000 + MAX_LISTED_PRESTIGES;
  return [...ranks]
    .filter(([, value]) => value <= lastListed)
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
}

/** Wheat harvested per minute, averaged over each slice. Empty when the run does not record it. */
export function getWheatRate(run: Progression, sliceSeconds: number): { t: number; value: number }[] {
  const points: { t: number; value: number }[] = [];
  let start = run.samples.find((s) => s.wheat !== null);
  for (const sample of run.samples) {
    if (!start || sample.wheat === null || sample.t - start.t < sliceSeconds) continue;
    const gained = sample.wheat - (start.wheat ?? 0);
    points.push({ t: (start.t + sample.t) / 2, value: (gained * 60) / (sample.t - start.t) });
    start = sample;
  }
  return points;
}

const PACES = [2, 2.5, 3, 3.5, 4, 4.5, 5, 6] as const;

/** Waves of the first cycle: past the first Prestige, choices weigh more than the thumb. */
function getFirstCycleWaves(run: Progression): Map<string, number> {
  const end = getMilestones(run).get('Prestige 1') ?? Infinity;
  return new Map([...getMilestones(run)].filter(([name, t]) => name.startsWith('Vague') && t < end));
}

/** Thumb pace whose simulation reaches the first waves closest to when the real run did. */
export function fitPace(run: Progression, base: BotOptions): number | null {
  const real = getFirstCycleWaves(run);
  if (real.size < 2) return null;
  let best: number | null = null;
  let bestError = Infinity;
  for (const strikesPerSecond of PACES) {
    // Time for the slowest paces to catch up
    const minutes = Math.min(180, (run.duration / 60) * 1.5);
    const simulated = getFirstCycleWaves(simulateProgression({ ...base, minutes, strikesPerSecond }));
    const shared = [...real].filter(([name]) => simulated.has(name));
    if (shared.length < 2) continue;
    const error =
      shared.reduce((sum, [name, t]) => sum + Math.abs(Math.log(simulated.get(name)! / t)), 0) /
      shared.length;
    if (error < bestError) [best, bestError] = [strikesPerSecond, error];
  }
  return best;
}

export function formatClock(seconds: number): string {
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours} h ${String(minutes).padStart(2, '0')}` : `${minutes}:${rest}`;
}
