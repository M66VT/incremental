/** Text version of the balance page, for the terminal (`npm run balance`). */
import {
  formatClock,
  getLongestGaps,
  getMilestones,
  getStepBuckets,
  getWheatRate,
  listMilestones,
} from './metrics';
import type { Progression } from './types';

const SLICE_SECONDS = 300;

export function table(rows: readonly (readonly string[])[]): string {
  const widths = rows[0].map((_, col) => Math.max(...rows.map((row) => (row[col] ?? '').length)));
  return rows
    .map((row) => row.map((cell, col) => cell.padEnd(widths[col])).join('  ').trimEnd())
    .join('\n');
}

export function formatReport(runs: readonly Progression[]): string {
  const names = runs.map((run) => (run.pace ? `${run.name} (${run.pace} coups/s)` : run.name));
  const times = runs.map((run) => getMilestones(run));
  const milestones = listMilestones(runs).map((name) => [
    name,
    ...times.map((map) => (map.has(name) ? formatClock(map.get(name)!) : '-')),
  ]);

  const buckets = runs.map((run) => getStepBuckets(run, SLICE_SECONDS));
  const slices = Array.from({ length: Math.max(...buckets.map((b) => b.length)) }, (_, i) => [
    `${i * 5}-${i * 5 + 5} min`,
    ...buckets.map((list) => (list[i] ? String(list[i].total) : '-')),
  ]);
  const rates = runs.map((run) => getWheatRate(run, SLICE_SECONDS));
  const income = Array.from({ length: Math.max(0, ...rates.map((r) => r.length)) }, (_, i) => [
    `${i * 5}-${i * 5 + 5} min`,
    ...rates.map((points) => (points[i] ? String(Math.round(points[i].value)) : '-')),
  ]);

  const gaps = runs.map((run) => {
    const lines = getLongestGaps(run, 5).map(
      (gap) =>
        `  ${formatClock(gap.to - gap.from)}  de ${formatClock(gap.from)} à ${formatClock(gap.to)}, puis ${gap.before}`,
    );
    const warning = run.hasPurchases || run.handsOn !== undefined ? '' : ' (achats d’Établi absents de ce journal)';
    return `${run.name}${warning}\n${lines.join('\n')}`;
  });

  return [
    `ÉTAPES\n${table([['', ...names], ...milestones])}`,
    `ACHATS ET ÉTAPES PAR TRANCHE\n${table([['', ...names], ...slices])}`,
    `BLÉ PAR MINUTE\n${table([['', ...names], ...income])}`,
    `PLUS LONGS TEMPS MORTS\n${gaps.join('\n')}`,
  ].join('\n\n');
}
