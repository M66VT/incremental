/** Text version of the long-run panels, for the terminal (`npm run balance -- --profile …`). */
import { getMastery, getNoveltyPerDay, getRelays } from './journey';
import { MECHANICS, type MechanicId } from './mechanics';
import { formatClock, getMilestones } from './metrics';
import { table } from './report';
import { checkTargets, formatDays, formatNumberFr, type Verdict } from './targets';
import type { Progression } from './types';
import { RESOURCE_NAMES, getWalls, type Blocker } from './walls';

const WALLS_SHOWN = 5;
const VERDICTS: Record<Verdict, string> = {
  ok: 'OK',
  early: 'TROP TÔT',
  late: 'TROP TARD',
  unknown: '?',
};

export function formatBlocker({ resource, count, nearest, waitSeconds }: Blocker): string {
  const name = resource === 'level' ? 'Niveau de cycle' : RESOURCE_NAMES[resource];
  const wait =
    waitSeconds !== null
      ? `, au mieux ${waitSeconds < 3600 ? formatClock(waitSeconds) : formatDays(waitSeconds)}`
      : resource === 'level'
        ? ''
        : ', aucun revenu';
  return `${name} (${count} en attente ; ${nearest}${wait})`;
}

export function formatJourney(run: Progression, scale: number): string {
  const results = checkTargets(run, scale);
  const targets = [...new Set(results.map((r) => r.group))].map((group) => {
    const rows = results
      .filter((r) => r.group === group)
      .map((r) => [VERDICTS[r.verdict], r.label, r.actual, `cible ${r.target}`]);
    return `${group}\n${table(rows)}`;
  });

  const mechanics = getRelays(run).map(({ mastery, toHalf, toFull }) => [
    mastery.mechanic.name + (mastery.mechanic.apart ? ' (à part)' : ''),
    formatDays(mastery.opened!.clock),
    toHalf === null ? '-' : `+${formatDays(toHalf)}`,
    toFull === null ? '-' : `+${formatDays(toFull)}`,
    `${Math.floor(mastery.pct)} %`,
  ]);
  const locked = getMastery(run).filter((m) => !m.opened).map((m) => m.mechanic.name);

  const days = getNoveltyPerDay(run).map(({ day, counts }) => [
    `Jour ${day}`,
    String(counts.major),
    String(counts.minor),
    String(counts.repeat),
  ]);

  const walls = getWalls(run, WALLS_SHOWN).map(({ drought, blockers, hitsPerCrop }) => {
    const active = formatClock(drought.toT - drought.fromT);
    const lines = [
      `  ${active} de jeu (${formatDays(drought.toClock - drought.fromClock)}), dès le jour ${formatNumberFr(drought.fromClock / 86_400)}, puis ${drought.before}`,
      ...(hitsPerCrop === null ? [] : [`    ${hitsPerCrop} coups par culture sur la plus haute vague`]),
      ...blockers.map((blocker) => `    ${formatBlocker(blocker)}`),
      ...(blockers.length === 0 ? ['    Plus rien à acheter'] : []),
    ];
    return lines.join('\n');
  });

  return [
    `OBJECTIFS\n${targets.join('\n')}`,
    `MÉCANIQUES\n${table([['', 'ouverture', '50 %', '100 %', 'à la fin'], ...mechanics])}` +
      (locked.length > 0 ? `\nJamais ouvertes : ${locked.join(', ')}` : ''),
    `SATISFACTION PAR JOUR\n${table([['', 'temps forts', 'nouveautés', 'rachats'], ...days])}`,
    `MURS (rien de nouveau)\n${walls.join('\n')}`,
  ].join('\n\n');
}

const LEVER_MILESTONES = ['Boss 6', 'Boss 8', 'Vague 10', 'Vague 12', 'Vague 14', 'Vague 16', 'Vague 18', 'Vague 20'];

/** How much later the same player gets there when a mechanic is never improved. */
export function formatLevers(
  base: Progression,
  runs: readonly { without: MechanicId; run: Progression }[],
): string {
  const clocks = (run: Progression) => {
    const times = getMilestones(run, 'clock');
    return LEVER_MILESTONES.map((name) => times.get(name));
  };
  const reference = clocks(base);
  const rows = runs.map(({ without, run }) => [
    `Sans ${MECHANICS.find(({ id }) => id === without)!.name}`,
    ...clocks(run).map((clock, i) => {
      const expected = reference[i];
      if (expected === undefined) return clock === undefined ? '-' : 'atteint';
      if (clock === undefined) return 'jamais';
      const days = (clock - expected) / 86_400;
      return `${days >= 0 ? '+' : ''}${formatNumberFr(days)} j`;
    }),
  ]);
  return `LEVIERS (retard quand on ne l’améliore jamais)\n${table([
    ['', ...LEVER_MILESTONES],
    ['Partie complète', ...reference.map((clock) => (clock === undefined ? '-' : formatDays(clock)))],
    ...rows,
  ])}`;
}
