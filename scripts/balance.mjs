/**
 * Balance report in the terminal, from the real engine and the logs of `.dev-logs/`.
 *
 *   npm run balance                          simulation of the current balance
 *   npm run balance -- --game                adds the latest real game, at its own pace
 *   npm run balance -- --ref "Avant refonte" adds a saved reference
 *   npm run balance -- --save "Avant X"      saves the simulation as a reference
 *   Options: --minutes 60 --pace 3.5 --boss hold|swipe --session 30 --sessions-per-day 3 --seed 5
 *
 * Long run, against the targets of `src/dev/balance/targets.ts`:
 *   npm run balance -- --profile average     casual, average, optimized or all
 *   npm run balance -- --levers              what each mechanic brings, by taking it away
 *   Options: --days 30 --without shop, and the ones above
 */
import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { createServer } from 'vite';

const LOG_DIR = resolve('.dev-logs');
const REF_DIR = resolve('src/dev/balance/references');
const MAX_PROCESSES = 4;
const DEFAULT_DAYS = 30;

const { values } = parseArgs({
  options: {
    minutes: { type: 'string' },
    pace: { type: 'string' },
    boss: { type: 'string' },
    session: { type: 'string' },
    'sessions-per-day': { type: 'string' },
    patience: { type: 'string' },
    profile: { type: 'string' },
    days: { type: 'string' },
    without: { type: 'string' },
    levers: { type: 'boolean' },
    emit: { type: 'string' }, // Used by this script to simulate in other processes
    seed: { type: 'string' },
    game: { type: 'boolean' },
    ref: { type: 'string', multiple: true },
    save: { type: 'string' },
  },
});

function readNumber(name, fallback) {
  if (values[name] === undefined) return fallback;
  const value = Number(values[name]);
  if (!Number.isFinite(value) || value < 0) throw new Error(`--${name} attend un nombre positif`);
  return value;
}

function readTexts(dir, extension) {
  try {
    return readdirSync(dir)
      .filter((file) => file.endsWith(extension))
      .map((file) => ({ file, text: readFileSync(join(dir, file), 'utf8') }));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

/** Runs each simulation in its own process, a few at a time. Results keep the order of the jobs. */
async function simulateAll(jobs) {
  const results = new Array(jobs.length);
  const queue = jobs.map((job, index) => ({ job, index }));
  const run = promisify(execFile);
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const args = [fileURLToPath(import.meta.url), '--emit', JSON.stringify(next.job)];
      const { stdout } = await run(process.execPath, args, { maxBuffer: 256 * 1024 * 1024 });
      results[next.index] = JSON.parse(stdout);
    }
  };
  const workers = Math.min(MAX_PROCESSES, Math.max(1, availableParallelism() - 1), jobs.length);
  await Promise.all(Array.from({ length: workers }, work));
  return results;
}

function checkBossStyle() {
  if (values.boss && !['hold', 'swipe'].includes(values.boss)) {
    throw new Error('--boss attend hold ou swipe');
  }
}

function readMechanic({ MECHANICS, isMechanicId }) {
  if (values.without === undefined) return null;
  if (isMechanicId(values.without)) return values.without;
  throw new Error(`--without attend : ${MECHANICS.map(({ id }) => id).join(', ')}`);
}

async function reportFirstHours(load) {
  const { DEFAULT_BOT } = await load('types');
  const { simulateProgression } = await load('bot');
  const { readGames } = await load('logs');
  const { fitPace } = await load('metrics');
  const { formatReport } = await load('report');

  checkBossStyle();
  const options = {
    ...DEFAULT_BOT,
    minutes: readNumber('minutes', DEFAULT_BOT.minutes),
    strikesPerSecond: readNumber('pace', DEFAULT_BOT.strikesPerSecond),
    bossStyle: values.boss ?? DEFAULT_BOT.bossStyle,
    sessionMinutes: readNumber('session', DEFAULT_BOT.sessionMinutes),
    sessionsPerDay: readNumber('sessions-per-day', DEFAULT_BOT.sessionsPerDay),
    prestigePatience: readNumber('patience', DEFAULT_BOT.prestigePatience),
    without: readMechanic(await load('mechanics')),
    seed: readNumber('seed', DEFAULT_BOT.seed),
  };

  const runs = [];
  if (values.game) {
    const [game] = readGames(readTexts(LOG_DIR, '.jsonl'));
    if (!game) throw new Error('Aucune partie complète dans .dev-logs/');
    if (values.pace === undefined) options.strikesPerSecond = fitPace(game, options) ?? options.strikesPerSecond;
    runs.push(game);
  }
  const simulation = simulateProgression(options, values.save ?? 'Simulation');
  runs.push(simulation);

  const references = readTexts(REF_DIR, '.json').map(({ text }) => JSON.parse(text));
  for (const name of values.ref ?? []) {
    const reference = references.find((run) => run.name === name);
    if (!reference) {
      const known = references.map((run) => run.name).join(', ') || 'aucune';
      throw new Error(`Référence inconnue : ${name} (enregistrées : ${known})`);
    }
    runs.push(reference);
  }

  console.log(`${options.strikesPerSecond} coups/s, Boss ${options.bossStyle}, ${options.minutes} min\n`);
  console.log(formatReport(runs));

  if (values.save) {
    const slug = values.save
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    mkdirSync(REF_DIR, { recursive: true });
    // Checkpoints only serve to explain walls, and weigh more than all the rest
    const { checkpoints: _, ...saved } = simulation;
    writeFileSync(join(REF_DIR, `${slug}.json`), `${JSON.stringify(saved)}\n`);
    console.log(`\nRéférence enregistrée : src/dev/balance/references/${slug}.json`);
  }
}

/** One month or so with the profiles of `targets.ts`, or without each mechanic in turn. */
async function reportLongRun(load) {
  const { DEFAULT_BOT } = await load('types');
  const { PROFILES, PROFILE_ORDER } = await load('targets');
  const mechanics = await load('mechanics');
  const { formatJourney, formatLevers } = await load('journeyReport');
  checkBossStyle();

  const wanted = values.profile ?? 'average';
  if (wanted !== 'all' && !PROFILE_ORDER.includes(wanted)) {
    throw new Error(`--profile attend : ${PROFILE_ORDER.join(', ')} ou all`);
  }
  if (values.levers && wanted === 'all') throw new Error('--levers attend un seul profil');
  const days = readNumber('days', DEFAULT_DAYS);
  const makeJob = (id, without) => {
    const base = PROFILES[id].options;
    const sessionMinutes = readNumber('session', base.sessionMinutes);
    const sessionsPerDay = readNumber('sessions-per-day', base.sessionsPerDay);
    if (sessionMinutes <= 0 || sessionsPerDay < 1) {
      throw new Error('Un profil demande --session et --sessions-per-day supérieurs à 0');
    }
    return {
      name: PROFILES[id].name,
      options: {
        ...DEFAULT_BOT,
        ...base,
        minutes: days * sessionMinutes * Math.floor(sessionsPerDay),
        sessionMinutes,
        sessionsPerDay,
        strikesPerSecond: readNumber('pace', base.strikesPerSecond),
        bossStyle: values.boss ?? base.bossStyle,
        prestigePatience: readNumber('patience', base.prestigePatience),
        seed: readNumber('seed', DEFAULT_BOT.seed),
        without,
      },
    };
  };

  if (values.levers) {
    const ids = mechanics.MECHANICS.map(({ id }) => id);
    const [base, ...runs] = await simulateAll([null, ...ids].map((id) => makeJob(wanted, id)));
    console.log(`Profil ${PROFILES[wanted].name}, ${days} jours\n`);
    console.log(formatLevers(base, runs.map((run, i) => ({ without: ids[i], run }))));
    return;
  }
  const profiles = wanted === 'all' ? PROFILE_ORDER : [wanted];
  const without = readMechanic(mechanics);
  const runs = await simulateAll(profiles.map((id) => makeJob(id, without)));
  profiles.forEach((id, i) => {
    const { name, hint, scale } = PROFILES[id];
    console.log(`${'='.repeat(60)}\nPROFIL ${name.toUpperCase()} (${hint}), ${days} jours\n`);
    console.log(`${formatJourney(runs[i], scale)}\n`);
  });
}

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const load = (file) => server.ssrLoadModule(`/src/dev/balance/${file}.ts`);
  if (values.emit) {
    const { simulateProgression } = await load('bot');
    const { options, name } = JSON.parse(values.emit);
    process.stdout.write(JSON.stringify(simulateProgression(options, name)));
  } else if (values.profile || values.levers || values.days) {
    await reportLongRun(load);
  } else {
    await reportFirstHours(load);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await server.close();
}
