import { useMemo } from 'react';
import { BarChart, LineChart } from './charts';
import { getMastery, getNoveltyPerDay } from './journey';
import { formatBlocker } from './journeyReport';
import type { MechanicId } from './mechanics';
import { formatClock } from './metrics';
import { checkTargets, formatDays, formatNumberFr, type Verdict } from './targets';
import type { Progression } from './types';
import { getWalls } from './walls';

const WALLS_SHOWN = 5;
const DAY_SECONDS = 86_400;

const MECHANIC_COLORS: Record<MechanicId, string> = {
  bench: '#f2b33d',
  shop: '#8f8371',
  prestige1: '#ff8a5c',
  butterflies: '#f49ac1',
  reaper: '#ffe27a',
  mill: '#d9b48a',
  orchard: '#e5533d',
  prestige2: '#b593f5',
  waterer: '#5db7f0',
  market: '#7fd069',
};

const VERDICTS: Record<Verdict, { text: string; color: string }> = {
  ok: { text: 'OK', color: '#7fd069' },
  early: { text: 'Trop tôt', color: '#f2b33d' },
  late: { text: 'Trop tard', color: '#ff9a86' },
  unknown: { text: 'À voir', color: '#b9aa93' },
};

/** Long-run view of a simulation: targets, mechanics, novelty and walls. */
export function JourneyPanels({ run, scale }: { run: Progression; scale: number }) {
  const { targets, mastery, days, walls } = useMemo(
    () => ({
      targets: checkTargets(run, scale),
      mastery: getMastery(run),
      days: getNoveltyPerDay(run),
      walls: getWalls(run, WALLS_SHOWN),
    }),
    [run, scale],
  );
  const clock = run.clock ?? run.duration;

  return (
    <>
      <LineChart
        title="Maîtrise des mécaniques"
        hint="Part des niveaux déjà atteints. Idéal : des courbes longues qui se chevauchent. La Boutique (gris) est à part."
        series={mastery
          .filter(({ opened }) => opened !== null)
          .map(({ mechanic, points, pct }) => ({
            name: mechanic.name,
            color: MECHANIC_COLORS[mechanic.id],
            points: [...points, { clock, pct }].map((p) => ({ t: p.clock, value: p.pct })),
          }))}
        duration={clock}
        stepped
        inDays
        maxValue={100}
        unit=" %"
      />
      <ul className="legend">
        {mastery.map(({ mechanic, opened }) => (
          <li key={mechanic.id}>
            <i style={{ background: MECHANIC_COLORS[mechanic.id] }} />
            {mechanic.name}
            {opened === null && ' (jamais ouverte)'}
          </li>
        ))}
      </ul>

      <BarChart
        title="Satisfaction par jour"
        hint="Temps forts : Boss, vague, premier ou dernier niveau. Nouveautés : niveau jamais atteint. Les rachats après Prestige ne comptent pas."
        sliceSeconds={DAY_SECONDS}
        inDays
        series={[
          { name: 'Temps forts', color: '#f2b33d', values: days.map((d) => d.counts.major) },
          { name: 'Nouveautés', color: '#46b8a6', values: days.map((d) => d.counts.minor) },
        ]}
      />
      <ul className="legend">
        <li>
          <i style={{ background: '#f2b33d' }} />
          Temps forts
        </li>
        <li>
          <i style={{ background: '#46b8a6' }} />
          Nouveautés
        </li>
      </ul>

      <div className="columns">
        <section className="panel">
          <h2>Objectifs</h2>
          <p className="hint">Cibles modifiables dans src/dev/balance/targets.ts.</p>
          <div className="scroll">
            <table className="targets">
              <tbody>
                {targets.map(({ group, label, target, actual, verdict }) => (
                  <tr key={`${group} ${label}`}>
                    <th scope="row">
                      {label}
                      <small>{group}</small>
                    </th>
                    <td>
                      {actual}
                      <small>{target}</small>
                    </td>
                    <td style={{ color: VERDICTS[verdict].color }}>{VERDICTS[verdict].text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel gaps">
          <h2>Murs</h2>
          <p className="hint">Plus longues attentes sans nouveauté, et ce qui bloquait.</p>
          {walls.map(({ drought, blockers, hitsPerCrop }) => (
            <div key={drought.fromT}>
              <h3>
                {`${formatClock(drought.toT - drought.fromT)} de jeu (${formatDays(drought.toClock - drought.fromClock)})`}
              </h3>
              <ul>
                <li>{`Dès le jour ${formatNumberFr(drought.fromClock / DAY_SECONDS)}, puis ${drought.before}`}</li>
                {hitsPerCrop !== null && <li>{`${hitsPerCrop} coups par culture sur la plus haute vague`}</li>}
                {blockers.map((blocker) => (
                  <li key={blocker.resource}>{formatBlocker(blocker)}</li>
                ))}
                {blockers.length === 0 && <li>Plus rien à acheter</li>}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
