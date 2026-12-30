/** Text version of the long-run panels, for the terminal (`npm run balance -- --profile …`). */
import { getClock, getMastery, getNoveltyPerDay, getRelays, type Novelty } from './journey';
import { formatAmount } from './labels';
import { MECHANICS, type MechanicId } from './mechanics';
import { formatClock, getMilestones } from './metrics';
import { table } from './report';
import { MILESTONE_WINDOWS, checkTargets, formatDays, formatNumberFr, type Verdict } from './targets';
import type { Progression } from './types';
import { getResourceName, getWalls, type Blocker } from './walls';

const WALLS_SHOWN = 5;
const MAX_NOVELTY_ROWS = 30;
const WAVES_BETWEEN_ROWS = 10;
const VERDICTS: Record<Verdict, string> = {
  ok: 'OK',
  early: 'TROP TÔT',
  late: 'TROP TARD',
  unknown: '?',
};

export function formatBlocker({ resource, count, nearest, waitSeconds }: Blocker): string {
  const name = resource === 'level' ? 'Niveau de cycle' : getResourceName(resource);
  const wait =
    waitSeconds !== null
      ? `, au mieux ${waitSeconds < 3600 ? formatClock(waitSeconds) : formatDays(waitSeconds)}`
      : resource === 'level'
        ? ''
        : ', aucun revenu';
  return `${name} (${count} en attente ; ${nearest}${wait})`;
}

/** When each Boss and every tenth wave came, and how strong the player was. */
function formatPath(run: Progression): string {
  let prestiges = 0;
  let sample = 0;
  const rows: string[][] = [];
  for (const step of run.steps) {
    if (step.kind === 'prestige') prestiges += 1;
    const isTenth = step.kind === 'wave' && Number(step.milestone?.match(/\d+/)?.[0]) % WAVES_BETWEEN_ROWS === 0;
    if (step.kind !== 'boss' && !isTenth) continue;
    while (sample < run.samples.length - 1 && run.samples[sample + 1].t <= step.t) sample += 1;
    const { damage } = run.samples[sample];
    rows.push([step.label, formatDays(getClock(step)), formatClock(step.t), String(prestiges), formatAmount(damage)]);
  }
  return table([['', 'jour', 'temps actif', 'Prestiges', 'dégâts'], ...rows]);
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

  const novelty = getNoveltyPerDay(run);
  const size = Math.ceil(novelty.length / MAX_NOVELTY_ROWS);
  const days = Array.from({ length: Math.ceil(novelty.length / size) }, (_, i) => {
    const group = novelty.slice(i * size, (i + 1) * size);
    const sum = (kind: Novelty) => String(group.reduce((total, { counts }) => total + counts[kind], 0));
    const [first, last] = [group[0].day, group[group.length - 1].day];
    return [first === last ? `Jour ${first}` : `Jours ${first} à ${last}`, sum('major'), sum('minor'), sum('repeat')];
  });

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
    `PARCOURS\n${formatPath(run)}`,
    `MÉCANIQUES\n${table([['', 'ouverture', '50 %', '100 %', 'à la fin'], ...mechanics])}` +
      (locked.length > 0 ? `\nJamais ouvertes : ${locked.join(', ')}` : ''),
    `SATISFACTION\n${table([['', 'temps forts', 'nouveautés', 'rachats'], ...days])}`,
    `MURS (rien de nouveau)\n${walls.join('\n')}`,
  ].join('\n\n');
}

const LEVER_BOSSES = [6, 9, 13, 16, 19].map((order) => `Boss ${order}`);
const LEVER_MILESTONES = [...LEVER_BOSSES, ...MILESTONE_WINDOWS.map(({ milestone }) => milestone)];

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
