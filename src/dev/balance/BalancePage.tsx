import { useState } from 'react';
import { BarChart, LineChart, type ChartSeries } from './charts';
import { EconomyPanels } from './EconomyPanels';
import { JourneyPanels } from './JourneyPanels';
import { compareToReal } from './lab';
import { LabPanel } from './LabPanel';
import { SandboxPanel } from './SandboxPanel';
import {
  formatClock,
  getLongestGaps,
  getMilestones,
  getStepBuckets,
  getWheatRate,
  listMilestones,
} from './metrics';
import { PROFILE_ORDER, PROFILES, type ProfileId } from './targets';
import { DEFAULT_BOT, type Progression, type ProgressionSample } from './types';
import { REFERENCES, useGames, useSimulation } from './useBalanceData';

const COLORS = { game: '#f2b33d', simulation: '#46b8a6', before: '#8f8371', reference: '#b593f5' } as const;
const GAPS_SHOWN = 5;
const PROFILE_DAYS = [7, 14, 30, 65, 100, 140, 180] as const;
const DEFAULT_DAYS = 14;

interface ColoredRun {
  run: Progression;
  color: string;
}

/** Real game, simulation of the current balance and saved reference, side by side. */
export function BalancePage() {
  const { games, error: logError, reload } = useGames();
  const { options, run: simulation, before, busy, error, update, fitTo } = useSimulation(DEFAULT_BOT);
  // By name: the list is read again regularly
  const [gameName, setGameName] = useState<string | null>(null);
  const [referenceName, setReferenceName] = useState(REFERENCES[0]?.name ?? '');

  const [analysed, setAnalysed] = useState<'simulation' | 'game'>('simulation');
  const [profileId, setProfileId] = useState<ProfileId | null>(null);
  const profile = profileId ? PROFILES[profileId] : null;
  const dailyMinutes = options.sessionMinutes * options.sessionsPerDay;

  const chooseProfile = (id: ProfileId | null) => {
    setProfileId(id);
    if (!id) return update({ ...DEFAULT_BOT, tweaks: options.tweaks });
    const next = PROFILES[id].options;
    const days = profile ? options.minutes / dailyMinutes : DEFAULT_DAYS;
    update({ ...next, minutes: days * next.sessionMinutes * next.sessionsPerDay });
  };

  const game = gameName === '' ? undefined : (games.find((g) => g.name === gameName) ?? games.find((g) => !g.outdated));
  const reference = REFERENCES.find((r) => r.name === referenceName);

  const runs: ColoredRun[] = [];
  if (game) runs.push({ run: game, color: COLORS.game });
  if (simulation) runs.push({ run: simulation, color: COLORS.simulation });
  if (before) runs.push({ run: before, color: COLORS.before });
  if (reference) runs.push({ run: reference, color: COLORS.reference });

  const analysedRun = analysed === 'game' && game?.checkpoints ? game : simulation;
  const fidelity = game && simulation ? compareToReal(game, simulation) : null;

  const duration = Math.max(600, game?.duration ?? 0, options.minutes * 60);
  const slice = duration > 72_000 ? 14_400 : duration > 7200 ? 1800 : 300;
  const lines = (read: (sample: ProgressionSample) => number | null): ChartSeries[] =>
    runs.map(({ run, color }) => ({
      name: run.name,
      color,
      points: run.samples.flatMap((sample) => {
        const value = read(sample);
        return value === null ? [] : [{ t: sample.t, value }];
      }),
    }));

  return (
    <main>
      <header>
        <h1>Courbe de progression</h1>
        <a href="/">Retour au jeu</a>
      </header>

      <section className="panel controls">
        <label>
          Partie réelle
          <select value={game?.name ?? ''} onChange={(e) => setGameName(e.target.value)}>
            <option value="">Aucune</option>
            {games.map((g) => (
              <option key={g.name} value={g.name}>
                {`${g.name} (${formatClock(g.duration)})`}
              </option>
            ))}
          </select>
        </label>
        <label>
          Référence
          <select value={referenceName} onChange={(e) => setReferenceName(e.target.value)}>
            <option value="">Aucune</option>
            {REFERENCES.map(({ name }) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Joueur simulé
          <select
            value={profileId ?? ''}
            onChange={(e) => chooseProfile(PROFILE_ORDER.find((id) => id === e.target.value) ?? null)}
          >
            <option value="">Réglage libre (premières heures)</option>
            {PROFILE_ORDER.map((id) => (
              <option key={id} value={id}>{`${PROFILES[id].name} (${PROFILES[id].hint})`}</option>
            ))}
          </select>
        </label>
        <label>
          Durée simulée
          <select value={options.minutes} onChange={(e) => update({ minutes: Number(e.target.value) })}>
            {profile
              ? PROFILE_DAYS.map((days) => (
                  <option key={days} value={days * dailyMinutes}>{`${days} jours`}</option>
                ))
              : [30, 60, 120, 300, 600].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes < 120 ? `${minutes} min` : `${minutes / 60} h`}
                  </option>
                ))}
          </select>
        </label>
        <label>
          Rythme du pouce
          <span className="range">
            <input
              type="range"
              min={1}
              max={8}
              step={0.5}
              value={options.strikesPerSecond}
              onChange={(e) => update({ strikesPerSecond: Number(e.target.value) })}
            />
            {`${options.strikesPerSecond.toLocaleString('fr-FR')} coups/s`}
          </span>
        </label>
        <label>
          Face aux Boss
          <select
            value={options.bossStyle}
            onChange={(e) => update({ bossStyle: e.target.value === 'aim' ? 'aim' : 'hold' })}
          >
            <option value="hold">Pouce maintenu</option>
            <option value="aim">Points faibles visés</option>
          </select>
        </label>
        {!profile && (
          <label>
            Absences
            <select
              value={options.sessionMinutes}
              onChange={(e) => update({ sessionMinutes: Number(e.target.value) })}
            >
              <option value={0}>Aucune</option>
              {[15, 30, 60].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {`${options.sessionsPerDay} sessions de ${minutes} min par jour`}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="actions">
          <button type="button" disabled={!game || busy || profile !== null} onClick={() => game && fitTo(game)}>
            Caler sur ma partie
          </button>
          <button type="button" onClick={reload}>
            Relire les journaux
          </button>
          <span role="status">{busy ? 'Simulation en cours…' : ''}</span>
        </div>
        {(error ?? logError) && <p className="error">{error ?? logError}</p>}
      </section>

      <SandboxPanel
        tweaks={options.tweaks}
        run={simulation}
        before={before}
        busy={busy}
        onApply={(tweaks) => update({ tweaks })}
      />
      {profile && <LabPanel options={options} onApply={(tweaks) => update({ tweaks })} />}

      {game && (
        <section className="panel controls">
          <label>
            Partie analysée ci-dessous
            <select
              value={analysedRun === game ? 'game' : 'simulation'}
              onChange={(e) => setAnalysed(e.target.value === 'game' ? 'game' : 'simulation')}
            >
              <option value="simulation">Simulation</option>
              <option value="game" disabled={!game.checkpoints}>
                {game.checkpoints ? game.name : `${game.name} (journal trop ancien)`}
              </option>
            </select>
          </label>
          <p className="hint">
            {[
              fidelity?.ratio != null
                ? `Pour les mêmes étapes, le robot met ${Math.round(fidelity.ratio * 100)} % de ton temps.`
                : 'Aucune étape commune avec le robot.',
              ...(game.handsOn !== undefined
                ? [`Pouce au travail : ${Math.round((100 * game.handsOn) / game.duration)} % de ta partie.`]
                : []),
            ].join(' ')}
          </p>
        </section>
      )}
      {analysedRun?.clock !== undefined && analysedRun.clock > 86_400 && (
        <JourneyPanels run={analysedRun} scale={profile?.scale ?? 1} />
      )}
      {analysedRun?.checkpoints && analysedRun.checkpoints.length > 1 && <EconomyPanels run={analysedRun} />}

      <ul className="legend">
        {runs.map(({ run, color }) => (
          <li key={run.name}>
            <i style={{ background: color }} />
            {run.name}
            {run.pace !== undefined && ` (${run.pace.toLocaleString('fr-FR')} coups/s)`}
          </li>
        ))}
      </ul>

      <BarChart
        title="Rythme"
        hint="Achats, vagues, Boss et Prestiges obtenus par tranche. Une barre basse est un creux."
        sliceSeconds={slice}
        series={runs.map(({ run, color }) => ({
          name: run.name,
          color,
          values: getStepBuckets(run, slice)
            .slice(0, Math.ceil(duration / slice))
            .map((b) => b.total),
        }))}
      />
      {game && !game.hasPurchases && game.handsOn === undefined && (
        <p className="note">
          Cette partie date d’avant l’enregistrement des achats d’Établi : ses barres sont trop basses.
        </p>
      )}

      <div className="columns">
        <Milestones runs={runs} />
        <Gaps runs={runs} />
      </div>

      <LineChart
        title="Prochain Boss"
        hint="Part des dégâts demandés que tu atteins, pouce maintenu."
        series={lines((s) => s.bossPct)}
        duration={duration}
        stepped
        maxValue={150}
        unit=" %"
        threshold={{ value: 100, label: 'Au-dessus du trait à 100 %, le Boss est battable.' }}
      />
      <LineChart
        title="Blé par minute"
        hint="Un plateau annonce un mur : il faut un nouveau système, pas un niveau de plus."
        series={runs.map(({ run, color }) => ({
          name: run.name,
          color,
          points: getWheatRate(run, slice / 2),
        }))}
        duration={duration}
      />
      <LineChart
        title="Dégâts de Faux"
        hint="Chute à chaque Prestige, puis remontée."
        series={lines((s) => s.damage)}
        duration={duration}
        stepped
      />
      <LineChart
        title="Vague atteinte"
        hint="Plus haute vague du cycle en cours."
        series={lines((s) => s.wave)}
        duration={duration}
        stepped
      />
    </main>
  );
}

function Milestones({ runs }: { runs: readonly ColoredRun[] }) {
  const times = runs.map(({ run }) => getMilestones(run));
  return (
    <section className="panel">
      <h2>Étapes</h2>
      <p className="hint">Temps de jeu actif, sans les absences.</p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th />
              {runs.map(({ run, color }) => (
                <th key={run.name} style={{ color }}>
                  {run.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {listMilestones(runs.map(({ run }) => run)).map((name) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {times.map((map, i) => {
                  const t = map.get(name);
                  return <td key={runs[i].run.name}>{t === undefined ? '–' : formatClock(t)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Gaps({ runs }: { runs: readonly ColoredRun[] }) {
  return (
    <section className="panel">
      <h2>Plus longs temps morts</h2>
      <p className="hint">Durée sans achat ni étape, et ce qui y met fin.</p>
      {runs.map(({ run, color }) => (
        <div key={run.name} className="gaps">
          <h3 style={{ color }}>{run.name}</h3>
          <ol>
            {getLongestGaps(run, GAPS_SHOWN).map((gap) => (
              <li key={gap.from}>
                <b>{formatClock(gap.to - gap.from)}</b>
                {` dès ${formatClock(gap.from)}, puis ${gap.before}`}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
