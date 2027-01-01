/**
 * What the balance aims for. Edit this file to move a target: the report and the page follow.
 * Windows are in days for the average player; the other profiles scale them.
 */
import { DAY, getClock, getDroughts, getRelays } from './journey';
import type { BotOptions, Progression } from './types';

export type ProfileId = 'casual' | 'average' | 'optimized' | 'logs';

export interface Profile {
  id: ProfileId;
  name: string;
  hint: string;
  options: Pick<
    BotOptions,
    'strikesPerSecond' | 'bossStyle' | 'sessionMinutes' | 'sessionsPerDay' | 'prestigePatience'
  >;
  /** Time allowed compared with the average player. */
  scale: number;
}

export const PROFILES: Record<ProfileId, Profile> = {
  casual: {
    id: 'casual',
    name: 'Casual',
    hint: '1 h par jour',
    options: { strikesPerSecond: 2.5, bossStyle: 'hold', sessionMinutes: 15, sessionsPerDay: 4, prestigePatience: 10 },
    scale: 1.5,
  },
  average: {
    id: 'average',
    name: 'Moyen',
    hint: '2 h 30 par jour',
    options: { strikesPerSecond: 3.5, bossStyle: 'aim', sessionMinutes: 30, sessionsPerDay: 5, prestigePatience: 10 },
    scale: 1,
  },
  optimized: {
    id: 'optimized',
    name: 'Optimisé',
    hint: '5 h par jour',
    options: { strikesPerSecond: 5, bossStyle: 'aim', sessionMinutes: 30, sessionsPerDay: 10, prestigePatience: 4 },
    scale: 0.7,
  },
  // Fitted on the real games of `.dev-logs/` from 2026-12-28 to 31: waves 1 to 15 only, the rest is a guess
  logs: {
    id: 'logs',
    name: 'Journaux',
    hint: '2 h par jour, en 12 sessions',
    options: { strikesPerSecond: 4, bossStyle: 'aim', sessionMinutes: 10, sessionsPerDay: 12, prestigePatience: 4 },
    scale: 1,
  },
};
export const PROFILE_ORDER: readonly ProfileId[] = ['casual', 'average', 'optimized', 'logs'];

/** About six months from wave 1 to the Dragon, quick at first, then slower and slower. */
export const MILESTONE_WINDOWS: readonly { milestone: string; from: number; to: number }[] = [
  { milestone: 'Vague 20', from: 0, to: 5 },
  { milestone: 'Vague 40', from: 20, to: 45 },
  { milestone: 'Vague 60', from: 60, to: 90 },
  { milestone: 'Vague 80', from: 105, to: 145 },
  { milestone: 'Vague 100', from: 145, to: 190 },
];

/** A mechanic finished sooner than this after it opens did not have time to matter. */
export const MIN_DAYS_TO_FULL = 7;
/** Share of a mechanic done when the next one opens: started, but far from over. */
export const RELAY_WINDOW = { from: 20, to: 90 } as const;
/** Longest wait accepted, in days, for any profile. */
export const MAX_DAYS_WITHOUT = { novelty: 1, major: 3 } as const;

export type Verdict = 'ok' | 'early' | 'late' | 'unknown';

export interface TargetResult {
  group: 'Étapes' | 'Durée des mécaniques' | 'Relais' | 'Rythme';
  label: string;
  target: string;
  actual: string;
  verdict: Verdict;
}

export const formatNumberFr = (value: number) =>
  value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
export const formatDays = (seconds: number) => `${formatNumberFr(seconds / DAY)} j`;

export function checkTargets(run: Progression, scale: number): TargetResult[] {
  const end = run.clock ?? run.duration;
  const results: TargetResult[] = [];

  for (const { milestone, from, to } of MILESTONE_WINDOWS) {
    const step = run.steps.find((s) => s.milestone === milestone);
    const [min, max] = [from * scale, to * scale];
    const days = step ? getClock(step) / DAY : null;
    let verdict: Verdict = 'ok';
    if (days === null) verdict = end / DAY >= max ? 'late' : 'unknown';
    else if (days < min) verdict = 'early';
    else if (days > max) verdict = 'late';
    results.push({
      group: 'Étapes',
      label: milestone,
      target: `${formatNumberFr(min)} à ${formatNumberFr(max)} j`,
      actual: days === null ? 'pas atteint' : `${formatNumberFr(days)} j`,
      verdict,
    });
  }

  const relays = getRelays(run).filter(({ mastery }) => !mastery.mechanic.apart);
  const minFull = MIN_DAYS_TO_FULL * scale;
  for (const { mastery, toFull } of relays) {
    const age = (end - mastery.opened!.clock) / DAY;
    results.push({
      group: 'Durée des mécaniques',
      label: mastery.mechanic.name,
      target: `au moins ${formatNumberFr(minFull)} j`,
      actual: toFull === null ? `${Math.floor(mastery.pct)} % à la fin` : formatDays(toFull),
      verdict:
        toFull !== null ? (toFull / DAY < minFull ? 'early' : 'ok') : age >= minFull ? 'ok' : 'unknown',
    });
  }
  for (const { mastery, next } of relays) {
    if (!next) continue;
    results.push({
      group: 'Relais',
      label: `${mastery.mechanic.name} → ${next.mechanic.name}`,
      target: `${RELAY_WINDOW.from} à ${RELAY_WINDOW.to} %`,
      actual: `${Math.round(next.pct)} %`,
      // Too little done: the next one came too soon
      verdict: next.pct < RELAY_WINDOW.from ? 'early' : next.pct > RELAY_WINDOW.to ? 'late' : 'ok',
    });
  }

  const waits = [
    { label: 'Sans nouveauté', max: MAX_DAYS_WITHOUT.novelty, accepted: ['major', 'minor'] },
    { label: 'Sans temps fort', max: MAX_DAYS_WITHOUT.major, accepted: ['major'] },
  ] as const;
  for (const { label, max, accepted } of waits) {
    const longest = Math.max(
      0,
      ...getDroughts(run, accepted, Infinity).map((d) => d.toClock - d.fromClock),
    );
    results.push({
      group: 'Rythme',
      label,
      target: `au plus ${formatNumberFr(max)} j`,
      actual: formatDays(longest),
      verdict: longest / DAY > max ? 'late' : 'ok',
    });
  }
  return results;
}
