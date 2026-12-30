import { useEffect, useRef, useState, type ReactNode } from 'react';
import baselineFile from './baseline.json';
import { LUCK_VERDICTS, formatFactor, formatIndicator } from './labels';
import {
  MILESTONES,
  checkBaseline,
  searchFactor,
  testLuck,
  testSensitivity,
  type Baseline,
  type LuckVerdict,
  type Simulate,
} from './lab';
import { listMainShifts } from './labReport';
import { createPool } from './pool';
import { ShiftTable, TweakPicker } from './SandboxPanel';
import { getBossMilestone } from './steps';
import { PROFILES, PROFILE_ORDER } from './targets';
import { describeTweak, getTweak, type TweakFactors } from './tweaks';
import type { BotOptions } from './types';

const LUCK_GAMES = 10;
const SEEDS = 3;
const MAX_LAB_DAYS = 14; // Experiments play dozens of games
const LUCK_COLORS: Record<LuckVerdict, string> = {
  stable: '#7fd069',
  variable: '#f2b33d',
  stuck: '#ff9a86',
  never: '#b9aa93',
};
const BASELINE: Baseline = baselineFile;

interface LabPanelProps {
  options: BotOptions;
  onApply: (tweaks: TweakFactors) => void;
}

/** Experiments that play many games at once. They need a player profile. */
export function LabPanel({ options, onApply }: LabPanelProps) {
  const [picked, setPicked] = useState('boss:bramble_hedgehog');
  const [change, setChange] = useState('20');
  const [milestone, setMilestone] = useState(getBossMilestone('bramble_hedgehog'));
  const [day, setDay] = useState('3');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReactNode>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelRef.current?.(), []);

  const perDay = options.sessionMinutes * options.sessionsPerDay;
  const short: BotOptions = { ...options, minutes: Math.min(options.minutes, MAX_LAB_DAYS * perDay) };
  const days = Math.round(short.minutes / perDay);
  const percent = Number(change);
  const goalDays = Number(day);

  const start = (work: (simulate: Simulate) => Promise<ReactNode>) => {
    const pool = createPool((done, total) => setStatus(`${done} partie${done > 1 ? 's' : ''} sur ${total}`));
    cancelRef.current = pool.cancel;
    setResult(null);
    setError(null);
    setStatus('Démarrage…');
    work(pool.simulate)
      .then(setResult)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Le test a échoué.'))
      .finally(() => {
        pool.cancel();
        cancelRef.current = null;
        setStatus(null);
      });
  };
  const stop = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStatus(null);
  };

  const luck = () =>
    start(async (simulate) => {
      const rows = await testLuck(simulate, short, LUCK_GAMES);
      return (
        <>
          <h3>{`Hasard : ${LUCK_GAMES} parties de ${days} jours`}</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Chanceux</th>
                  <th>Typique</th>
                  <th>Malchanceux</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ id, unit, spread, verdict }) => (
                  <tr key={id}>
                    <th scope="row">{id}</th>
                    <td>{formatIndicator(spread.low, unit)}</td>
                    <td>{formatIndicator(spread.median, unit)}</td>
                    <td>{formatIndicator(spread.high, unit)}</td>
                    <td style={{ color: LUCK_COLORS[verdict] }}>
                      {verdict === 'stuck' ? `${spread.missed} sur ${LUCK_GAMES} bloqués` : LUCK_VERDICTS[verdict]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    });

  const sensitivity = () =>
    start(async (simulate) => {
      const rows = await testSensitivity(simulate, short, percent, SEEDS);
      return (
        <>
          <h3>{`Sensibilité : chaque valeur à ${percent > 0 ? '+' : ''}${percent} %, sur ${days} jours`}</h3>
          <div className="scroll">
            <table className="targets">
              <tbody>
                {rows.map(({ tweak, shifts, weight }) => (
                  <tr key={tweak}>
                    <th scope="row">
                      {getTweak(tweak).label}
                      <small>{listMainShifts(shifts) || 'Aucun effet net'}</small>
                    </th>
                    <td>{weight === 0 ? '-' : weight.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    });

  const search = () =>
    start(async (simulate) => {
      const { tries, best, found } = await searchFactor(
        simulate,
        options,
        { tweak: picked, milestone, days: goalDays },
        SEEDS,
      );
      return (
        <>
          <h3>{`${getTweak(picked).label}, pour ${milestone} au jour ${goalDays}`}</h3>
          {best ? (
            <p>
              {`${found ? 'Trouvé' : 'Pas de valeur juste, la plus proche'} : ${formatFactor(best.factor)}, soit le jour ${formatIndicator(best.days, '')}. ${describeTweak(picked, best.factor, 20)} `}
              <button type="button" onClick={() => onApply({ ...options.tweaks, [picked]: best.factor })}>
                Essayer dans le bac à sable
              </button>
            </p>
          ) : (
            <p>{`${milestone} n’est atteint avec aucun facteur essayé.`}</p>
          )}
          <p className="hint">
            {tries.map(({ factor, days: d }) => `${formatFactor(factor)} : ${formatIndicator(d, 'j')}`).join(' · ')}
          </p>
        </>
      );
    });

  const check = () =>
    start(async (simulate) => {
      const rows = await checkBaseline(simulate, BASELINE);
      const moved = rows.filter(({ real }) => real).length;
      return (
        <>
          <h3>{moved === 0 ? 'Rythme inchangé' : `${moved} écart${moved > 1 ? 's' : ''} avec la référence`}</h3>
          {PROFILE_ORDER.map((id) => (
            <div key={id}>
              <h3>{PROFILES[id].name}</h3>
              <ShiftTable shifts={rows.filter(({ profile }) => profile === id)} names={['Référence', 'Maintenant']} />
            </div>
          ))}
        </>
      );
    });

  const busy = status !== null;
  return (
    <section className="panel">
      <h2>Tests en série</h2>
      <p className="hint">
        {`Des dizaines de parties de ${days} jours, avec le joueur choisi en haut : compte quelques minutes.`}
      </p>
      <div className="tools">
        <div className="controls">
          <button type="button" disabled={busy} onClick={luck}>
            {`Hasard : ${LUCK_GAMES} parties`}
          </button>
          <button type="button" disabled={busy} onClick={check}>
            Régression : comparer à la référence
          </button>
        </div>
        <div className="controls">
          <label>
            Changement testé, en %
            <input type="number" min={-90} max={400} step={10} value={change} onChange={(e) => setChange(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={busy || !Number.isFinite(percent) || percent === 0 || percent <= -100}
            onClick={sensitivity}
          >
            Sensibilité : quelles valeurs comptent
          </button>
        </div>
        <div className="controls">
          <TweakPicker label="Valeur à chercher" value={picked} onChange={setPicked} />
          <label>
            Étape visée
            <select value={milestone} onChange={(e) => setMilestone(e.target.value)}>
              {MILESTONES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Au jour
            <input type="number" min={0.5} max={270} step={0.5} value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <button type="button" disabled={busy || !(goalDays > 0)} onClick={search}>
            Recherche : trouver la valeur
          </button>
        </div>
      </div>
      <p role="status" className="hint">
        {status}
        {busy && (
          <button type="button" onClick={stop}>
            Arrêter
          </button>
        )}
      </p>
      {error && <p className="error">{error}</p>}
      {result}
    </section>
  );
}
