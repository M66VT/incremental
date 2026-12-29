import { useMemo, useState } from 'react';
import { LineChart } from './charts';
import {
  getFlows,
  getPowerHistory,
  getPresence,
  getPurchaseValues,
  summarizeCycles,
  type FlowVerdict,
  type ValueVerdict,
} from './economy';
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
import { MECHANIC_COLORS } from './mechanicColors';
import { MECHANICS } from './mechanics';
import { POWER_ORDER, type PowerId } from './power';
import { formatNumberFr } from './targets';
import type { Progression } from './types';
import { RESOURCE_NAMES } from './walls';

const FLOW_COLORS: Record<FlowVerdict, string> = {
  ok: '#7fd069',
  surplus: '#f2b33d',
  short: '#ff9a86',
  unused: '#b9aa93',
};
const VALUE_COLORS: Record<ValueVerdict, string> = {
  ok: '#7fd069',
  obvious: '#f2b33d',
  trap: '#ff9a86',
  unknown: '#b9aa93',
  locked: '#b9aa93',
};

/** Where resources go, what purchases are worth, and what makes the player strong. */
export function EconomyPanels({ run }: { run: Progression }) {
  const clock = run.clock ?? run.duration;
  const periods = useMemo(() => listPeriods(clock), [clock]);
  const [periodName, setPeriodName] = useState('');
  const [power, setPower] = useState<PowerId>('damage');
  const period = periods.find(({ name }) => name === periodName) ?? periods[periods.length - 1];

  const { flows, values, presence } = useMemo(
    () => ({
      flows: getFlows(run, period),
      values: getPurchaseValues(run, period.to),
      presence: getPresence(run, period),
    }),
    [run, period],
  );
  const history = useMemo(() => getPowerHistory(run), [run]);
  const cycles = useMemo(() => summarizeCycles(run.cycles ?? []), [run]);
  const inDays = clock > 86_400;

  return (
    <>
      <section className="panel controls">
        <label>
          Période analysée
          <select value={period.name} onChange={(e) => setPeriodName(e.target.value)}>
            {periods.map(({ name }) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Origine de la puissance
          <select
            value={power}
            onChange={(e) => setPower(POWER_ORDER.find((id) => id === e.target.value) ?? 'damage')}
          >
            {POWER_ORDER.map((id) => (
              <option key={id} value={id}>
                {POWER_NAMES[id]}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="columns">
        <section className="panel">
          <h2>Ressources</h2>
          <p className="hint">
            Où part ce qui est gagné. « Bloque » : améliorations qui attendent surtout cette ressource.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Par jour</th>
                  <th>Dépensé</th>
                  <th>Perdu au Prestige</th>
                  <th>Gardé</th>
                  <th>Bloque</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {flows.map((f) => (
                  <tr key={f.resource}>
                    <th scope="row">{RESOURCE_NAMES[f.resource]}</th>
                    <td>{formatAmount(f.perDay)}</td>
                    <td>{formatPct(f.spentPct)}</td>
                    <td>{formatPct(f.lostPct)}</td>
                    <td>{formatPct(f.keptPct)}</td>
                    <td>{f.blocks}</td>
                    <td style={{ color: FLOW_COLORS[f.verdict] }}>{FLOW_VERDICTS[f.verdict]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Actif ou hors ligne</h2>
          <p className="hint">Ce que rapporte une minute de présence, face à une minute d’absence.</p>
          {presence.length === 0 ? (
            <p className="empty">Aucune absence sur cette période.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th />
                    <th>Part hors ligne</th>
                    <th>Par min active</th>
                    <th>Par min d’absence</th>
                    <th>Rapport</th>
                  </tr>
                </thead>
                <tbody>
                  {presence.map((p) => (
                    <tr key={p.resource}>
                      <th scope="row">{RESOURCE_NAMES[p.resource]}</th>
                      <td>{formatPct(p.awayPct)}</td>
                      <td>{formatAmount(p.perActiveMinute)}</td>
                      <td>{formatAmount(p.perAwayMinute)}</td>
                      <td>{p.ratio === null ? 'actif seul' : `×${formatNumberFr(p.ratio)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Rentabilité des achats</h2>
        <p className="hint">
          À la fin de la période, ce que rapporte chaque achat pour une heure de revenu. Évidence : six fois
          mieux que l’achat médian. Piège : six fois moins bien.
        </p>
        {values.length === 0 ? (
          <p className="empty">Pas encore assez de relevés, ou plus rien à acheter.</p>
        ) : (
          <div className="scroll tall">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Gain</th>
                  <th>Attente</th>
                  <th>Gain par heure</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {values.map((v) => (
                  <tr key={v.id}>
                    <th scope="row">{v.label}</th>
                    <td>{formatGain(v.gain)}</td>
                    <td>{`${formatWait(v.waitSeconds)} (${RESOURCE_NAMES[v.resource]})`}</td>
                    <td>{v.perHour === null ? '-' : `${formatNumberFr(v.perHour)} %`}</td>
                    <td style={{ color: VALUE_COLORS[v.verdict] }}>{VALUE_VERDICTS[v.verdict]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <LineChart
        title={`Origine de la puissance : ${POWER_NAMES[power]}`}
        hint="Part de chaque mécanique dans le total. Une mécanique qui reste près de 0 % ne sert pas de levier."
        series={MECHANICS.flatMap(({ id, name }) => {
          const points = history[power].map((p) => ({ t: p.clock, value: p.shares[id] ?? 0 }));
          return points.some(({ value }) => value > 0) ? [{ name, color: MECHANIC_COLORS[id], points }] : [];
        })}
        duration={clock}
        inDays={inDays}
        maxValue={100}
        unit=" %"
      />

      <section className="panel">
        <h2>Prestige</h2>
        <p className="hint">
          « Meilleur moment » : quand l’Ambre par minute était au plus haut. Efficacité : part de ce maximum
          vraiment obtenue.
        </p>
        {cycles.length === 0 ? (
          <p className="empty">Aucun Prestige.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Durée</th>
                  <th>Meilleur moment</th>
                  <th>Ambre</th>
                  <th>Ambre/min</th>
                  <th>Efficacité</th>
                  <th>Vague</th>
                </tr>
              </thead>
              <tbody>
                {cycles.map((c) => (
                  <tr key={c.from}>
                    <th scope="row">{c.from === c.to ? `n° ${c.from}` : `n° ${c.from} à ${c.to}`}</th>
                    <td>{`${Math.round(c.minutes)} min`}</td>
                    <td>{c.bestMinutes === null ? '-' : `${Math.round(c.bestMinutes)} min`}</td>
                    <td>{formatAmount(c.amber)}</td>
                    <td>{formatNumberFr(c.amberPerMinute)}</td>
                    <td>{formatPct(c.efficiency)}</td>
                    <td>{formatNumberFr(c.wave)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
