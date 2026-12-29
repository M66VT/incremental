/** Text version of the experiments of `lab.ts`. */
import { LUCK_VERDICTS, formatFactor, formatIndicator, formatShift } from './labels';
import type { DriftRow, Fidelity, LuckRow, SearchResult, SensitivityRow, Shift } from './lab';
import { formatClock } from './metrics';
import { table } from './report';
import { PROFILES, PROFILE_ORDER } from './targets';
import { describeTweak, getTweak, TWEAKS, type TweakFactors } from './tweaks';

const SHIFTS_SHOWN = 3;

export function formatLuck(rows: readonly LuckRow[], games: number): string {
  return `HASARD (${games} parties identiques, sauf les tirages)\n${table([
    ['', 'chanceux', 'typique', 'malchanceux', 'non atteint', ''],
    ...rows.map(({ id, unit, spread, verdict }) => [
      id,
      formatIndicator(spread.low, unit),
      formatIndicator(spread.median, unit),
      formatIndicator(spread.high, unit),
      spread.missed > 0 ? `${spread.missed}/${games}` : '',
      LUCK_VERDICTS[verdict],
    ]),
  ])}`;
}

const shiftRows = (shifts: readonly Shift[]) =>
  shifts.map((shift) => [
    shift.id,
    formatIndicator(shift.before, shift.unit),
    formatIndicator(shift.after, shift.unit),
    formatShift(shift),
  ]);

export function formatSandbox(tweaks: TweakFactors, shifts: readonly Shift[]): string {
  const list = Object.entries(tweaks).map(
    ([id, factor]) => `  ${getTweak(id).label}, ${formatFactor(factor)} : ${describeTweak(id, factor)}`,
  );
  return `BAC À SABLE\n${list.join('\n')}\n\n${table([['', 'avant', 'après', 'écart'], ...shiftRows(shifts)])}`;
}

export function formatSensitivity(rows: readonly SensitivityRow[], percent: number): string {
  return `SENSIBILITÉ (chaque valeur à ${percent > 0 ? '+' : ''}${percent} %, la plus influente en premier)\n${table([
    ['', 'poids', 'effets les plus nets'],
    ...rows.map(({ tweak, shifts, weight }) => [
      getTweak(tweak).label,
      weight === 0 ? '-' : weight.toFixed(1).replace('.', ','),
      listMainShifts(shifts) || 'aucun effet net',
    ]),
  ])}`;
}

export function listMainShifts(shifts: readonly Shift[]): string {
  const size = ({ delta, before }: Shift) => (delta === null || !before ? Infinity : Math.abs(delta) / before);
  return shifts
    .filter(({ real }) => real)
    .sort((a, b) => size(b) - size(a))
    .slice(0, SHIFTS_SHOWN)
    .map((shift) => `${shift.id} ${formatShift(shift)}`)
    .join(', ');
}

export function formatSearch(
  { tries, best, found }: SearchResult,
  goal: { tweak: string; milestone: string; days: number },
): string {
  const lines = tries.map(({ factor, days }) => [formatFactor(factor), formatIndicator(days, 'j')]);
  const answer = !best
    ? `${goal.milestone} n’est atteint avec aucun facteur essayé.`
    : `${found ? 'Trouvé' : 'Pas de valeur juste, la plus proche'} : ${formatFactor(best.factor)} → ${goal.milestone} au jour ${best.days!.toFixed(1).replace('.', ',')}\n${describeTweak(goal.tweak, best.factor, 20)}`;
  return `RECHERCHE : ${getTweak(goal.tweak).label}, pour ${goal.milestone} au jour ${goal.days}\n${table([['facteur', 'jour'], ...lines])}\n\n${answer}`;
}

export function formatDrift(rows: readonly DriftRow[]): string {
  const moved = rows.filter(({ real }) => real).length;
  const parts = PROFILE_ORDER.map(
    (id) =>
      `${PROFILES[id].name}\n${table([['', 'référence', 'maintenant', 'écart'], ...shiftRows(rows.filter((r) => r.profile === id))])}`,
  );
  return `RÉGRESSION\n${parts.join('\n\n')}\n\n${moved === 0 ? 'Rythme inchangé.' : `${moved} écart${moved > 1 ? 's' : ''} avec la référence.`}`;
}

export function formatFidelity({ rows, ratio }: Fidelity): string {
  if (ratio === null) return 'ROBOT OU HUMAIN\nAucune étape commune.';
  return `ROBOT OU HUMAIN (temps de jeu actif)\n${table([
    ['', 'toi', 'robot'],
    ...rows.map((r) => [r.milestone, formatClock(r.real), formatClock(r.simulated)]),
  ])}\nLe robot met ${formatFactor(ratio)} de ton temps.`;
}

export function formatTweakList(): string {
  return [...new Set(TWEAKS.map(({ group }) => group))]
    .map(
      (group) =>
        `${group}\n${table(TWEAKS.filter((t) => t.group === group).map((t) => [`  ${t.id}`, t.label]))}`,
    )
    .join('\n\n');
}
