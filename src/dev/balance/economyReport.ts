/** Text version of the economy panels: income, prices, power, Prestige and absences. */
import { getFlows, getPowerHistory, getPresence, getPurchaseValues, summarizeCycles } from './economy';
import {
  FLOW_VERDICTS,
  POWER_NAMES,
  VALUE_VERDICTS,
  formatAmount,
  formatGain,
  formatPct,
  formatWait,
  listPeriods,
} from './labels';
import { MECHANICS } from './mechanics';
import { POWER_ORDER } from './power';
import { table } from './report';
import { formatNumberFr } from './targets';
import type { Progression } from './types';
import { RESOURCE_NAMES } from './walls';

const VALUES_SHOWN = 4; // Best and worst

export function formatEconomy(run: Progression): string {
  const periods = listPeriods(run.clock ?? run.duration);
  const parts: string[] = [];

  for (const period of periods) {
    const flows = getFlows(run, period).map((f) => [
      RESOURCE_NAMES[f.resource],
      `${formatAmount(f.perDay)}/j`,
      formatPct(f.spentPct),
      formatPct(f.lostPct),
      formatPct(f.keptPct),
      String(f.blocks),
      FLOW_VERDICTS[f.verdict],
    ]);
    if (flows.length === 0) continue;
    parts.push(
      `RESSOURCES, ${period.name}\n${table([
        ['', 'gagné', 'dépensé', 'perdu au Prestige', 'gardé', 'bloque', ''],
        ...flows,
      ])}`,
    );
  }

  const spans = periods.length > 1 ? periods.slice(0, -1) : periods;
  for (const { name, to } of spans) {
    const values = getPurchaseValues(run, to);
    const rated = values.filter(({ perHour }) => perHour !== null);
    if (rated.length === 0) continue;
    const shown = rated.length > VALUES_SHOWN * 2 ? [...rated.slice(0, VALUES_SHOWN), ...rated.slice(-VALUES_SHOWN)] : rated;
    parts.push(
      `RENTABILITÉ DES ACHATS, fin de : ${name}\n${table([
        ['', 'gain', 'attente', 'gain par heure', ''],
        ...shown.map((v) => [
          v.label,
          formatGain(v.gain),
          `${formatWait(v.waitSeconds)} (${RESOURCE_NAMES[v.resource]})`,
          `${formatNumberFr(v.perHour!)} %`,
          VALUE_VERDICTS[v.verdict],
        ]),
      ])}`,
    );
  }

  const history = getPowerHistory(run);
  for (const power of POWER_ORDER) {
    const points = spans.flatMap(({ to }) => history[power].filter(({ clock }) => clock <= to).at(-1) ?? []);
    if (points.length === 0) continue;
    const rows = MECHANICS.filter(({ id }) => points.some(({ shares }) => shares[id])).map(({ id, name }) => [
      name,
      ...points.map(({ shares }) => formatPct(shares[id] ?? 0)),
    ]);
    parts.push(
      `ORIGINE DE LA PUISSANCE : ${POWER_NAMES[power]}\n${table([
        ['', ...spans.slice(0, points.length).map(({ name }) => name)],
        ...rows,
        ['Total', ...points.map(({ total }) => `×${formatNumberFr(total)}`)],
      ])}`,
    );
  }

  const cycles = summarizeCycles(run.cycles ?? []).map((c) => [
    c.from === c.to ? `Prestige ${c.from}` : `Prestiges ${c.from} à ${c.to}`,
    `${Math.round(c.minutes)} min`,
    c.bestMinutes === null ? '-' : `${Math.round(c.bestMinutes)} min`,
    formatAmount(c.amber),
    formatNumberFr(c.amberPerMinute),
    formatPct(c.efficiency),
    formatNumberFr(c.wave),
  ]);
  if (cycles.length > 0) {
    parts.push(
      `PRESTIGE (moyennes)\n${table([
        ['', 'durée', 'meilleur moment', 'Ambre', 'Ambre/min', 'efficacité', 'vague'],
        ...cycles,
      ])}`,
    );
  }

  for (const period of periods.slice(-1)) {
    const presence = getPresence(run, period).map((p) => [
      RESOURCE_NAMES[p.resource],
      formatPct(p.awayPct),
      formatAmount(p.perActiveMinute),
      formatAmount(p.perAwayMinute),
      p.ratio === null ? 'rien hors ligne' : `×${formatNumberFr(p.ratio)}`,
    ]);
    if (presence.length === 0) continue;
    parts.push(
      `ACTIF OU HORS LIGNE\n${table([
        ['', 'part hors ligne', 'par min active', 'par min d’absence', 'une minute active vaut'],
        ...presence,
      ])}`,
    );
  }
  return parts.join('\n\n');
}
