/** French wording shared by the page and the terminal. */
import { formatNumber } from '../../engine/format';
import type { FlowVerdict, Period, ValueVerdict } from './economy';
import { DAY } from './journey';
import type { LuckVerdict, Shift } from './lab';
import { METRIC_NAMES, type LevelGain, type PowerId } from './power';
import { formatClock } from './metrics';
import { formatDays, formatNumberFr } from './targets';

export const FLOW_VERDICTS: Record<FlowVerdict, string> = {
  ok: 'OK',
  surplus: 'Déborde',
  short: 'Manque',
  unused: 'Sans usage',
};

export const VALUE_VERDICTS: Record<ValueVerdict, string> = {
  ok: '',
  obvious: 'Évidence',
  trap: 'Piège',
  unknown: 'Non chiffré',
  locked: 'Niveau requis',
};

export const LUCK_VERDICTS: Record<LuckVerdict, string> = {
  stable: 'Stable',
  variable: 'Variable',
  stuck: 'Certains bloqués',
  never: 'Jamais atteint',
};

export const POWER_NAMES: Record<PowerId, string> = {
  damage: 'Dégâts',
  harvest: 'Récolte',
  water: 'Arrosage',
};

export const formatPct = (value: number | null) => (value === null ? '-' : `${Math.round(value)} %`);
export const formatAmount = (value: number) =>
  value >= 1e6
    ? formatNumber(value)
    : value.toLocaleString('fr-FR', { maximumFractionDigits: value < 10 ? 2 : 0 });
export const formatGain = (gain: LevelGain | null) =>
  gain ? `${METRIC_NAMES[gain.metric]} +${formatNumberFr(gain.pct)} %` : '-';
export const formatWait = (seconds: number | null) =>
  seconds === null ? 'aucun revenu' : seconds < DAY ? formatClock(seconds) : formatDays(seconds);

export const formatIndicator = (value: number | null, unit: Shift['unit']) =>
  value === null ? 'jamais' : `${formatNumberFr(value)}${unit ? ` ${unit}` : ''}`;

export function formatShift({ delta, before, after, unit, real }: Shift): string {
  if (delta === null) return before === after ? '-' : after === null ? 'n’arrive plus' : 'arrive enfin';
  if (!real) return '=';
  return `${delta > 0 ? '+' : ''}${formatNumberFr(delta)}${unit ? ` ${unit}` : ''}`;
}

export const formatFactor = (factor: number) => `${Math.round(factor * 100)} %`;

const BOUNDS = [1, 3, 7, 14, 30, 45, 65, 100, 140, 180, 240, 365];

/** Stretches of a run that behave alike: the first day, the first days, then week by week. */
export function listPeriods(clock: number): (Period & { name: string })[] {
  const periods: (Period & { name: string })[] = [];
  let from = 0;
  for (const bound of BOUNDS) {
    if (from * DAY >= clock) break;
    const to = Math.min(bound * DAY, clock);
    // A few last hours are not worth a period of their own
    if (periods.length > 0 && to - from * DAY < DAY / 4) break;
    periods.push({ from: from * DAY, to, name: from === 0 ? 'Jour 1' : `Jours ${from + 1} à ${Math.ceil(to / DAY)}` });
    from = bound;
  }
  if (periods.length > 1) periods.push({ from: 0, to: clock, name: 'Toute la partie' });
  return periods;
}
