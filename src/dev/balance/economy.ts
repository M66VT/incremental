/** Resources, purchases, Prestige cycles and absences, read from the checkpoints of a run. */
import { DAY } from './journey';
import type { MechanicId } from './mechanics';
import { POWER_ORDER, type LevelGain, type PowerId } from './power';
import type { Checkpoint, PrestigeCycle, Progression, ResourceId } from './types';
import { getLastBefore, getWait } from './walls';

export const RESOURCE_IDS: readonly ResourceId[] = [
  'wheat', 'apple', 'berry', 'gold', 'amber', 'pearls', 'flour', 'bread', 'compote', 'tart', 'turnover',
];

export interface Period {
  from: number; // Seconds since the start
  to: number;
}

function getEnds(run: Progression, { from, to }: Period): [Checkpoint | null, Checkpoint] | null {
  const checkpoints = run.checkpoints ?? [];
  if (checkpoints.length === 0) return null;
  const end = getLastBefore(checkpoints, to)!;
  const start = checkpoints.filter((c) => c.clock <= from).at(-1) ?? null;
  return start && start.clock >= end.clock ? null : [start, end];
}

export type FlowVerdict = 'ok' | 'surplus' | 'short' | 'unused';

export interface ResourceFlow {
  resource: ResourceId;
  perDay: number;
  /** Shares of what was earned, from 0 to 100. `null` when the run does not tell. */
  spentPct: number | null;
  lostPct: number | null;
  keptPct: number | null;
  /** Upgrades it holds back at the end of the period. */
  blocks: number;
  verdict: FlowVerdict;
}

const SURPLUS_PCT = 50;
const SHORT_SHARE = 0.4;

/** Where each resource goes over a period, and whether it runs over or runs short. */
export function getFlows(run: Progression, period: Period): ResourceFlow[] {
  const ends = getEnds(run, period);
  if (!ends) return [];
  const [start, end] = ends;
  const days = Math.max(1 / 24, (end.clock - (start?.clock ?? 0)) / DAY);
  const reachable = end.open.filter(({ needsLevel }) => !needsLevel);
  const blockers = start
    ? reachable.map(({ costs }) => getWait(costs, start, end).resource)
    : [];

  return RESOURCE_IDS.flatMap((resource) => {
    const change = (read: 'earned' | 'stock' | 'lost') => {
      const last = end[read]?.[resource];
      return last === undefined ? null : last - (start?.[read]?.[resource] ?? 0);
    };
    const earned = change('earned') ?? 0;
    if (earned <= 0) return [];
    const lost = change('lost');
    const kept = change('stock');
    const pct = (amount: number) => Math.max(0, Math.min(100, (amount / earned) * 100));
    const known = lost !== null && kept !== null;
    const spentPct = known ? pct(earned - lost - kept) : null;
    const blocks = blockers.filter((id) => id === resource).length;
    const wanted = end.open.some(({ costs }) => (costs[resource] ?? 0) > 0);
    let verdict: FlowVerdict = 'ok';
    if (blockers.length > 0 && blocks / blockers.length >= SHORT_SHARE) verdict = 'short';
    else if (spentPct !== null && spentPct < 100 - SURPLUS_PCT) verdict = wanted ? 'surplus' : 'unused';
    return [
      {
        resource,
        perDay: earned / days,
        spentPct,
        lostPct: known ? pct(lost) : null,
        keptPct: known ? pct(kept) : null,
        blocks,
        verdict,
      },
    ];
  });
}

export type ValueVerdict = 'ok' | 'obvious' | 'trap' | 'unknown' | 'locked';

export interface PurchaseValue {
  id: string;
  label: string;
  gain: LevelGain | null;
  resource: ResourceId;
  /** At best: all the income of the limiting resource. `null` when nothing comes in. */
  waitSeconds: number | null;
  /** Percent gained per hour of income. */
  perHour: number | null;
  verdict: ValueVerdict;
}

const OUTLIER = 6; // Times better or worse than the median purchase
const MIN_WAIT_SECONDS = 60; // Below a minute, a price hardly counts

/** What each purchase open at that time brings for its price, best first. */
export function getPurchaseValues(run: Progression, clock: number): PurchaseValue[] {
  const checkpoints = run.checkpoints ?? [];
  const at = getLastBefore(checkpoints, clock);
  if (!at) return [];
  const from = checkpoints.filter((c) => c.clock <= at.clock - DAY).at(-1) ?? checkpoints[0];
  if (from.clock >= at.clock) return [];

  const values = at.open.map(({ id, label, costs, gain, needsLevel }): PurchaseValue => {
    const { resource, seconds } = getWait(costs, from, at);
    const waitSeconds = Number.isFinite(seconds) ? seconds : null;
    const perHour =
      gain && waitSeconds !== null ? gain.pct / (Math.max(MIN_WAIT_SECONDS, waitSeconds) / 3600) : null;
    const verdict = needsLevel ? 'locked' : perHour === null ? 'unknown' : 'ok';
    return { id, label, gain, resource, waitSeconds, perHour, verdict };
  });
  const rated = values.filter(({ verdict }) => verdict === 'ok').sort((a, b) => b.perHour! - a.perHour!);
  const median = rated[Math.floor(rated.length / 2)]?.perHour ?? 0;
  // Too few purchases left to call one of them an outlier
  if (rated.length >= 4) {
    for (const value of rated) {
      if (value.perHour! > median * OUTLIER) value.verdict = 'obvious';
      else if (value.perHour! < median / OUTLIER) value.verdict = 'trap';
    }
  }
  return [...rated, ...values.filter((value) => !rated.includes(value))];
}

export interface PowerPoint {
  clock: number;
  /** Part of each mechanic in the total, from 0 to 100. */
  shares: Partial<Record<MechanicId, number>>;
  /** Product of every mechanic: how much stronger than at the start. */
  total: number;
}

/** Mechanics multiply each other, so their parts are compared on a logarithmic scale. */
export function getPowerHistory(run: Progression): Record<PowerId, PowerPoint[]> {
  const history: Record<PowerId, PowerPoint[]> = { damage: [], harvest: [], water: [] };
  for (const { clock, factors } of run.checkpoints ?? []) {
    if (!factors) continue;
    for (const power of POWER_ORDER) {
      const entries = Object.entries(factors[power]) as [MechanicId, number][];
      const sum = entries.reduce((acc, [, factor]) => acc + Math.log(factor), 0);
      const shares: PowerPoint['shares'] = {};
      for (const [id, factor] of entries) shares[id] = sum > 0 ? (Math.log(factor) / sum) * 100 : 0;
      history[power].push({ clock, shares, total: Math.exp(sum) });
    }
  }
  return history;
}

export interface CycleSummary {
  from: number; // First and last Prestige of the group
  to: number;
  minutes: number; // Averages
  bestMinutes: number | null;
  amber: number;
  amberPerMinute: number;
  /** Share of the best rate that the player got, from 0 to 100. */
  efficiency: number | null;
  wave: number;
}

/** Prestige cycles averaged in groups, so that a hundred of them stay readable. */
export function summarizeCycles(cycles: readonly PrestigeCycle[], groups = 10): CycleSummary[] {
  const size = Math.max(1, Math.ceil(cycles.length / groups));
  const summaries: CycleSummary[] = [];
  for (let i = 0; i < cycles.length; i += size) {
    const group = cycles.slice(i, i + size);
    const mean = (read: (cycle: PrestigeCycle) => number) =>
      group.reduce((sum, cycle) => sum + read(cycle), 0) / group.length;
    const rate = (cycle: PrestigeCycle) => cycle.amber / Math.max(1, cycle.seconds / 60);
    const rated = group.every(({ best }) => best && best.perMinute > 0);
    summaries.push({
      from: group[0].count,
      to: group[group.length - 1].count,
      minutes: mean(({ seconds }) => seconds / 60),
      bestMinutes: rated ? mean(({ best }) => best!.seconds / 60) : null,
      amber: mean(({ amber }) => amber),
      amberPerMinute: mean(rate),
      efficiency: rated ? mean((cycle) => Math.min(100, (rate(cycle) / cycle.best!.perMinute) * 100)) : null,
      wave: mean(({ wave }) => wave),
    });
  }
  return summaries;
}

export interface PresenceRow {
  resource: ResourceId;
  awayPct: number;
  perActiveMinute: number;
  perAwayMinute: number;
  /** How many minutes away one minute of play is worth. `null` when absences give nothing. */
  ratio: number | null;
}

/** What playing brings next to being away. */
export function getPresence(run: Progression, period: Period): PresenceRow[] {
  const ends = getEnds(run, period);
  if (!ends) return [];
  const [start, end] = ends;
  const activeMinutes = (end.t - (start?.t ?? 0)) / 60;
  const awayMinutes = (end.clock - (start?.clock ?? 0)) / 60 - activeMinutes;
  if (!end.away || activeMinutes <= 0 || awayMinutes <= 0) return [];
  return RESOURCE_IDS.flatMap((resource) => {
    const earned = end.earned[resource] - (start?.earned[resource] ?? 0);
    if (earned <= 0) return [];
    const away = end.away![resource] - (start?.away?.[resource] ?? 0);
    const perActiveMinute = (earned - away) / activeMinutes;
    const perAwayMinute = away / awayMinutes;
    return [
      {
        resource,
        awayPct: (away / earned) * 100,
        perActiveMinute,
        perAwayMinute,
        ratio: perAwayMinute > 0 ? perActiveMinute / perAwayMinute : null,
      },
    ];
  });
}
