/**
 * Balance report in the terminal, from the real engine and the logs of `.dev-logs/`.
 *
 *   npm run balance                          simulation of the current balance
 *   npm run balance -- --game                adds the latest real game, at its own pace
 *   npm run balance -- --ref "Avant refonte" adds a saved reference
 *   npm run balance -- --save "Avant X"      saves the simulation as a reference
 *   Options: --minutes 60 --pace 3.5 --boss hold|swipe --session 30 --seed 5
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';

const LOG_DIR = resolve('.dev-logs');
const REF_DIR = resolve('src/dev/balance/references');

const { values } = parseArgs({
  options: {
    minutes: { type: 'string' },
    pace: { type: 'string' },
    boss: { type: 'string' },
    session: { type: 'string' },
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

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const load = (file) => server.ssrLoadModule(`/src/dev/balance/${file}.ts`);
  const { DEFAULT_BOT } = await load('types');
  const { simulateProgression } = await load('bot');
  const { readGames } = await load('logs');
  const { fitPace } = await load('metrics');
  const { formatReport } = await load('report');

  if (values.boss && !['hold', 'swipe'].includes(values.boss)) {
    throw new Error('--boss attend hold ou swipe');
  }
  const options = {
    minutes: readNumber('minutes', DEFAULT_BOT.minutes),
    strikesPerSecond: readNumber('pace', DEFAULT_BOT.strikesPerSecond),
    bossStyle: values.boss ?? DEFAULT_BOT.bossStyle,
    sessionMinutes: readNumber('session', DEFAULT_BOT.sessionMinutes),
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
    writeFileSync(join(REF_DIR, `${slug}.json`), `${JSON.stringify(simulation)}\n`);
    console.log(`\nRéférence enregistrée : src/dev/balance/references/${slug}.json`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await server.close();
}
