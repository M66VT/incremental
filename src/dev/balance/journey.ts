/** Long-run reading of a progression: what is new, how far each mechanic is, how they take over. */
import { MECHANICS, getMaxLevel, type Mechanic } from './mechanics';
import type { Progression, ProgressionStep } from './types';

export const DAY = 86_400;

/**
 * `major`: boss, new wave, first Prestige, first or last level of an upgrade.
 * `minor`: any other level never reached before.
 * `repeat`: what a Prestige makes the player do again.
 */
export type Novelty = 'major' | 'minor' | 'repeat';

export function classifySteps(run: Progression): { step: ProgressionStep; novelty: Novelty }[] {
  const seen = new Set<string>();
  return run.steps.map((step) => {
    const again = seen.has(step.label) || (step.kind === 'prestige' && step.label !== 'Prestige 1');
    seen.add(step.label);
    if (again) return { step, novelty: 'repeat' };
    if (step.kind !== 'purchase') return { step, novelty: 'major' };
    const { upgrade } = step;
    const isEdge = upgrade && (upgrade.level === 1 || upgrade.level === getMaxLevel(upgrade.id));
    return { step, novelty: isEdge ? 'major' : 'minor' };
  });
}

/** Seconds since the start, absences included when the run knows them. */
export function getClock(step: ProgressionStep): number {
  return step.clock ?? step.t;
}

export interface NoveltyDay {
  day: number; // From 1
  counts: Record<Novelty, number>;
}

/** Empty for runs without a clock, such as real games. */
export function getNoveltyPerDay(run: Progression): NoveltyDay[] {
  if (run.clock === undefined) return [];
  const days: NoveltyDay[] = Array.from({ length: Math.ceil(run.clock / DAY) }, (_, i) => ({
    day: i + 1,
    counts: { major: 0, minor: 0, repeat: 0 },
  }));
  for (const { step, novelty } of classifySteps(run)) {
    days[Math.min(days.length - 1, Math.floor(getClock(step) / DAY))].counts[novelty] += 1;
  }
  return days;
}

export interface Drought {
  fromT: number;
  toT: number;
  fromClock: number;
  toClock: number;
  before: string; // What ends it
}

/** Waits without anything new, longest active time first. Repeats do not end a wait. */
export function getDroughts(run: Progression, accepted: readonly Novelty[], count: number): Drought[] {
  const droughts: Drought[] = [];
  let fromT = 0;
  let fromClock = 0;
  const close = (toT: number, toClock: number, before: string) => {
    if (toT > fromT) droughts.push({ fromT, toT, fromClock, toClock, before });
    fromT = toT;
    fromClock = toClock;
  };
  for (const { step, novelty } of classifySteps(run)) {
    if (accepted.includes(novelty)) close(step.t, getClock(step), step.label);
  }
  close(run.duration, run.clock ?? run.duration, 'fin du relevé');
  return droughts.sort((a, b) => b.toT - b.fromT - (a.toT - a.fromT)).slice(0, count);
}

export interface Mastery {
  mechanic: Mechanic;
  /** `null` while the mechanic is still locked. */
  opened: { t: number; clock: number } | null;
  /** Share of all its levels reached at least once, at each change. */
  points: { t: number; clock: number; pct: number }[];
  pct: number;
}

/** How far each mechanic is, from 0 to 100 %, on the best level ever reached of each upgrade. */
export function getMastery(run: Progression): Mastery[] {
  return MECHANICS.map((mechanic) => {
    const opening = mechanic.opensWith
      ? run.steps.find((step) => step.milestone === mechanic.opensWith)
      : undefined;
    const opened =
      mechanic.opensWith === null
        ? { t: 0, clock: 0 }
        : opening
          ? { t: opening.t, clock: getClock(opening) }
          : null;
    const ids: ReadonlySet<string> = new Set(mechanic.upgrades);
    const total = mechanic.upgrades.reduce((sum, id) => sum + getMaxLevel(id), 0);
    const best = new Map<string, number>();
    const points: Mastery['points'] = opened ? [{ ...opened, pct: 0 }] : [];
    let levels = 0;
    for (const step of run.steps) {
      if (!step.upgrade || !ids.has(step.upgrade.id)) continue;
      const { id, level } = step.upgrade;
      const gained = level - (best.get(id) ?? 0);
      if (gained <= 0) continue;
      best.set(id, level);
      levels += gained;
      points.push({ t: step.t, clock: getClock(step), pct: (levels / total) * 100 });
    }
    return { mechanic, opened, points, pct: points.at(-1)?.pct ?? 0 };
  });
}

function getPctAt({ points }: Mastery, clock: number): number {
  let pct = 0;
  for (const point of points) {
    if (point.clock > clock) break;
    pct = point.pct;
  }
  return pct;
}

export interface Relay {
  mastery: Mastery;
  /** Seconds from opening to half and to full mastery, `null` when not reached. */
  toHalf: number | null;
  toFull: number | null;
  /** Next mechanic to open, and how far this one was by then. */
  next: { mechanic: Mechanic; pct: number } | null;
}

/** Mechanics in the order they opened. The ones kept apart never count as the next one. */
export function getRelays(run: Progression): Relay[] {
  const opened = getMastery(run)
    .filter((mastery) => mastery.opened !== null)
    .sort((a, b) => a.opened!.clock - b.opened!.clock);
  return opened.map((mastery, index) => {
    const start = mastery.opened!.clock;
    const reach = (pct: number) => {
      const point = mastery.points.find((p) => p.pct >= pct - 1e-9);
      return point ? point.clock - start : null;
    };
    const next = mastery.mechanic.apart
      ? undefined
      : opened.slice(index + 1).find(({ mechanic }) => !mechanic.apart);
    return {
      mastery,
      toHalf: reach(50),
      toFull: reach(100),
      next: next ? { mechanic: next.mechanic, pct: getPctAt(mastery, next.opened!.clock) } : null,
    };
  });
}
