/**
 * Balance report in the terminal, from the real engine and the logs of `.dev-logs/`.
 *
 *   npm run balance                          first hour with the current balance
 *   npm run balance -- --game                adds the latest real game, at its own pace
 *   npm run balance -- --ref "Avant refonte" adds a saved reference
 *   npm run balance -- --save "Avant X"      saves the simulation as a reference
 *   Options: --minutes 60 --pace 3.5 --boss hold|aim --session 30 --sessions-per-day 3 --seed 5
 *
 * Long run, against the targets of `src/dev/balance/targets.ts`:
 *   npm run balance -- --profile average     casual, average, optimized or all (30 days)
 *   npm run balance -- --profile average --days 180          the whole game, in a minute or two
 *   npm run balance -- --economy             resources, prices, power, Prestige and absences
 *   npm run balance -- --levers              what each mechanic brings, by taking it away
 *
 * Tuning, without touching the code:
 *   npm run balance -- --tweaks              values that can be changed
 *   npm run balance -- --tweak boss:pond_toad=1.5            before and after (can be repeated)
 *   npm run balance -- --sensitivity [--change 20]           which values matter
 *   npm run balance -- --find boss:pond_toad --goal "Boss 8=5"   value that puts Boss 8 on day 5
 *   npm run balance -- --luck 10             the same player with other dice
 *   Options: --days 180 --without shop --seeds 3 --profile, and the ones above
 *
 * Regression, against `src/dev/balance/baseline.json`:
 *   npm run balance:check                    exit code 1 when the pace moved
 *   npm run balance:check -- --accept        the current pace becomes the baseline
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const LOG_DIR = resolve('.dev-logs');
const REF_DIR = resolve('src/dev/balance/references');
const BASELINE_FILE = resolve('src/dev/balance/baseline.json');
const CACHE_DIR = resolve('node_modules/.cache');
const MAX_WORKERS = 8;
const DEFAULT_DAYS = 30;
const LAB_DAYS = 14; // Experiments play dozens of games

/** One file for the whole simulator. Returns its path. */
async function bundle(outDir) {
  const { build } = await import('vite');
  await build({
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    build: {
      ssr: 'src/dev/balance/cli.ts',
      outDir,
      emptyOutDir: false,
      rollupOptions: { output: { entryFileNames: 'cli.mjs' } },
    },
  });
  return join(outDir, 'cli.mjs');
}

/** Threads playing one game at a time each. Results keep the order of the jobs. */
function createPool(file) {
  const size = Math.min(MAX_WORKERS, Math.max(1, availableParallelism() - 2));
  const idle = [];
  const all = [];
  const queue = [];
  const next = () => {
    if (queue.length === 0) return;
    let worker = idle.pop();
    if (!worker) {
      if (all.length >= size) return;
      worker = new Worker(fileURLToPath(import.meta.url), { workerData: { file } });
      worker.setMaxListeners(0);
      all.push(worker);
    }
    const { job, done, fail } = queue.shift();
    worker.once('error', fail);
    worker.once('message', ({ run, error }) => {
      worker.off('error', fail);
      idle.push(worker);
      if (error) fail(new Error(error));
      else done(run);
      next();
    });
    worker.postMessage(job);
  };
  const simulate = async (jobs) => {
    const progress = process.stderr.isTTY && jobs.length > 1;
    let count = 0;
    const runs = jobs.map(
      (job) =>
        new Promise((done, fail) => {
          queue.push({ job, done, fail });
          next();
        }).then((run) => {
          count += 1;
          if (progress) process.stderr.write(`\r${count}/${jobs.length} parties `);
          return run;
        }),
    );
    const results = await Promise.all(runs);
    if (progress) process.stderr.write('\r\x1b[K');
    return results;
  };
  return { simulate, close: () => Promise.all(all.map((worker) => worker.terminate())) };
}

function readArgs() {
  const text = { type: 'string' };
  const flag = { type: 'boolean' };
  return parseArgs({
    options: {
      minutes: text,
      pace: text,
      boss: text,
      session: text,
      'sessions-per-day': text,
      patience: text,
      profile: text,
      days: text,
      without: text,
      seed: text,
      seeds: text,
      ref: { type: 'string', multiple: true },
      save: text,
      tweak: { type: 'string', multiple: true },
      change: text,
      find: text,
      goal: text,
      luck: text,
      game: flag,
      levers: flag,
      economy: flag,
      tweaks: flag,
      sensitivity: flag,
      check: flag,
      accept: flag,
    },
  }).values;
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

function makeReaders(values, lib) {
  const readNumber = (name, fallback) => {
    if (values[name] === undefined) return fallback;
    const value = Number(values[name]);
    if (!Number.isFinite(value) || value < 0) throw new Error(`--${name} attend un nombre positif`);
    return value;
  };
  const readCount = (name, fallback) => Math.max(1, Math.floor(readNumber(name, fallback)));
  const readPair = (name, text) => {
    const at = text.lastIndexOf('=');
    const value = Number(text.slice(at + 1).replace(',', '.'));
    if (at < 1 || !Number.isFinite(value) || value <= 0) throw new Error(`--${name} attend nom=nombre`);
    return [text.slice(0, at), value];
  };
  if (values.boss && !['hold', 'aim'].includes(values.boss)) throw new Error('--boss attend hold ou aim');
  if (values.without !== undefined && !lib.isMechanicId(values.without)) {
    throw new Error(`--without attend : ${lib.MECHANICS.map(({ id }) => id).join(', ')}`);
  }
  const tweaks = Object.fromEntries((values.tweak ?? []).map((text) => readPair('tweak', text)));
  Object.keys(tweaks).forEach(lib.getTweak);

  /** What the command line asks for, on top of a profile or of the default player. */
  const readBot = (base, days) => {
    const options = {
      ...lib.DEFAULT_BOT,
      ...base,
      strikesPerSecond: readNumber('pace', base.strikesPerSecond),
      bossStyle: values.boss ?? base.bossStyle,
      sessionMinutes: readNumber('session', base.sessionMinutes),
      sessionsPerDay: Math.floor(readNumber('sessions-per-day', base.sessionsPerDay)),
      prestigePatience: readNumber('patience', base.prestigePatience),
      seed: readNumber('seed', lib.DEFAULT_BOT.seed),
      without: values.without ?? null,
      tweaks,
    };
    if (days === null) return { ...options, minutes: readNumber('minutes', base.minutes) };
    if (options.sessionMinutes <= 0 || options.sessionsPerDay < 1) {
      throw new Error('Un profil demande --session et --sessions-per-day supérieurs à 0');
    }
    const minutes = days * options.sessionMinutes * options.sessionsPerDay;
    return { ...options, minutes, until: lib.LAST_MILESTONE };
  };
  return { readNumber, readCount, readPair, readBot, tweaks };
}

function reportFirstHours(values, lib, { readBot }) {
  const options = readBot(lib.DEFAULT_BOT, null);
  const runs = [];
  if (values.game) {
    // Games of older versions follow other rules
    const game = lib.readGames(readTexts(LOG_DIR, '.jsonl')).find(({ outdated }) => !outdated);
    if (!game) throw new Error('Aucune partie complète de cette version dans .dev-logs/');
    if (values.pace === undefined) {
      options.strikesPerSecond = lib.fitPace(game, options) ?? options.strikesPerSecond;
    }
    if (values.minutes === undefined) options.minutes = Math.max(options.minutes, Math.ceil(game.duration / 60));
    runs.push(game);
  }
  const simulation = lib.simulateProgression(options, values.save ?? 'Simulation');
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
  console.log(lib.formatReport(runs));
  if (values.game) {
    console.log(`\n${lib.formatFidelity(lib.compareToReal(runs[0], simulation))}`);
    if (runs[0].handsOn !== undefined) {
      console.log(`Pouce au travail : ${Math.round((100 * runs[0].handsOn) / runs[0].duration)} % du temps.`);
    }
    const economy = lib.formatEconomy(runs[0]);
    if (economy) console.log(`\n${runs[0].name.toUpperCase()}\n\n${economy}`);
  }

  if (values.save) {
    const slug = values.save
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    mkdirSync(REF_DIR, { recursive: true });
    // Checkpoints only serve to explain walls and income, and weigh more than all the rest
    const { checkpoints: _, ...saved } = simulation;
    writeFileSync(join(REF_DIR, `${slug}.json`), `${JSON.stringify(saved)}\n`);
    console.log(`\nRéférence enregistrée : src/dev/balance/references/${slug}.json`);
  }
}

/** A month, or the whole game, with the profiles of `targets.ts`. */
async function reportLongRun(values, lib, simulate, { readNumber, readCount, readPair, readBot, tweaks }) {
  const wanted = values.profile ?? 'average';
  if (wanted !== 'all' && !lib.PROFILE_ORDER.includes(wanted)) {
    throw new Error(`--profile attend : ${lib.PROFILE_ORDER.join(', ')} ou all`);
  }
  const isLab = values.luck || values.sensitivity || values.find;
  const days = readNumber('days', isLab ? LAB_DAYS : DEFAULT_DAYS);
  const seeds = readCount('seeds', 3);
  const profiles = wanted === 'all' ? lib.PROFILE_ORDER : [wanted];
  if (values.levers && wanted === 'all') throw new Error('--levers attend un seul profil');

  for (const id of profiles) {
    const { name, hint, scale, options: base } = lib.PROFILES[id];
    const options = readBot(base, days);
    const title = `PROFIL ${name.toUpperCase()} (${hint})`;
    if (values.find) {
      if (!values.goal) throw new Error('--find demande --goal "Boss 8=5"');
      const [milestone, goalDays] = readPair('goal', values.goal);
      const goal = { tweak: values.find, milestone, days: goalDays };
      console.log(`${title}\n\n${lib.formatSearch(await lib.searchFactor(simulate, options, goal, seeds), goal)}\n`);
      continue;
    }
    console.log(`${'='.repeat(60)}\n${title}, ${days} jours\n`);
    if (values.luck) {
      const games = readCount('luck', 10);
      console.log(`${lib.formatLuck(await lib.testLuck(simulate, options, games), games)}\n`);
    } else if (values.sensitivity) {
      const percent = values.change === undefined ? 20 : Number(values.change);
      if (!Number.isFinite(percent) || percent === 0 || percent <= -100) {
        throw new Error('--change attend un pourcentage, par exemple 20 ou -20');
      }
      const rows = await lib.testSensitivity(simulate, options, percent, seeds);
      console.log(`${lib.formatSensitivity(rows, percent)}\n`);
    } else if (values.levers) {
      const ids = lib.MECHANICS.map((mechanic) => mechanic.id);
      const [full, ...runs] = await simulate([null, ...ids].map((without) => ({ ...options, without })));
      console.log(`${lib.formatLevers(full, runs.map((run, i) => ({ without: ids[i], run })))}\n`);
    } else if (Object.keys(tweaks).length > 0) {
      const jobs = [{}, tweaks].flatMap((set) =>
        Array.from({ length: seeds }, (_, i) => ({ ...options, tweaks: set, seed: options.seed + i })),
      );
      const runs = await simulate(jobs);
      const [before, after] = [runs.slice(0, seeds), runs.slice(seeds)].map(lib.summarize);
      console.log(`${lib.formatSandbox(tweaks, lib.compareSummaries(before, after))}\n`);
    } else {
      const [run] = await simulate([options]);
      console.log(`${values.economy ? lib.formatEconomy(run) : lib.formatJourney(run, scale)}\n`);
    }
  }
}

async function checkRegression(values, lib, simulate) {
  if (values.accept) {
    const baseline = await lib.makeBaseline(simulate, lib.BASELINE_DAYS, lib.BASELINE_SEEDS);
    writeFileSync(BASELINE_FILE, `${JSON.stringify(baseline, null, 1)}\n`);
    console.log('Rythme actuel enregistré : src/dev/balance/baseline.json');
    return;
  }
  const rows = await lib.checkBaseline(simulate, JSON.parse(readFileSync(BASELINE_FILE, 'utf8')));
  console.log(lib.formatDrift(rows));
  if (rows.some(({ real }) => real)) {
    console.log('Si c’est voulu : npm run balance:check -- --accept');
    process.exitCode = 1;
  }
}

async function main() {
  const values = readArgs();
  mkdirSync(CACHE_DIR, { recursive: true });
  const dir = mkdtempSync(join(CACHE_DIR, 'balance-'));
  let pool = null;
  try {
    const file = await bundle(dir);
    const lib = await import(pathToFileURL(file).href);
    pool = createPool(file);
    const readers = makeReaders(values, lib);
    const isLong = ['profile', 'levers', 'days', 'economy', 'tweak', 'sensitivity', 'find', 'luck'];
    if (values.tweaks) console.log(lib.formatTweakList());
    else if (values.check) await checkRegression(values, lib, pool.simulate);
    else if (isLong.some((name) => values[name])) await reportLongRun(values, lib, pool.simulate, readers);
    else reportFirstHours(values, lib, readers);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await pool?.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (isMainThread) await main();
else {
  const { simulateProgression } = await import(pathToFileURL(workerData.file).href);
  parentPort.on('message', (options) => {
    try {
      parentPort.postMessage({ run: simulateProgression(options) });
    } catch (error) {
      parentPort.postMessage({ error: String(error?.message ?? error) });
    }
  });
}
