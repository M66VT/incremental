/** Rebuilds real games from the run logs of `.dev-logs/`. */
import { BOSS_ORDER } from '../../engine/config';
import type { BossId } from '../../engine/types';
import type { RunLogEntry } from '../runLogger';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import type { Progression, ProgressionStep } from './types';

export interface RunLogFile {
  file: string;
  text: string;
}

const MIN_GAME_SECONDS = 60;

function parseLines(text: string): RunLogEntry[] {
  const entries: RunLogEntry[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line) as RunLogEntry);
    } catch {
      // A line cut short by a crash is skipped
    }
  }
  return entries;
}

function isFreshGame({ snap }: RunLogEntry): boolean {
  return snap.p === 0 && snap.maxW === 1 && snap.lvl === 1 && snap.dmg === 1;
}

/** A reload or a new tab goes on with the same Scythe, water and Prestige count. */
function continues(previous: RunLogEntry, next: RunLogEntry): boolean {
  const a = previous.snap;
  const b = next.snap;
  return a.p === b.p && a.dmg === b.dmg && a.water === b.water && b.maxW >= a.maxW && b.lvl >= a.lvl;
}

function splitGames(files: readonly RunLogFile[]): RunLogEntry[][] {
  const games: RunLogEntry[][] = [];
  const parsed = files
    .map(({ text }) => parseLines(text))
    .filter((entries) => entries.length > 0)
    .sort((a, b) => a[0].ts.localeCompare(b[0].ts));

  for (const entries of parsed) {
    let current: RunLogEntry[] | null = null;
    for (const entry of entries) {
      const restarted = entry.type === 'save_reset';
      if (!current || restarted) {
        const resumed: RunLogEntry[] | undefined =
          restarted || isFreshGame(entry)
            ? undefined
            : games.find((game) => continues(game[game.length - 1], entry));
        current = resumed ?? [];
        if (!resumed) games.push(current);
      }
      current.push(entry);
    }
  }
  return games;
}

function toStep(entry: RunLogEntry): Omit<ProgressionStep, 't'> | null {
  const data = entry.data ?? {};
  switch (entry.type) {
    case 'wave_unlock':
      return waveStep(Number(data.wave));
    case 'boss_victory': {
      const id = BOSS_ORDER.find((boss: BossId) => boss === data.bossId);
      return id ? bossStep(id) : null;
    }
    case 'prestige':
      return prestigeStep(Number(data.prestigeCount));
    default:
      return purchaseStep(entry.type, String(data.id), Number(data.level));
  }
}

function toProgression(entries: readonly RunLogEntry[]): Progression {
  const steps: ProgressionStep[] = [];
  const samples: Progression['samples'] = [];
  const seenWaves = new Set<string>();
  let t = 0;
  let previousSim: number | null = null;

  for (const entry of entries) {
    // `simSec` restarts with the page and counts absences, which are not active play
    const away = entry.type === 'offline_summary' ? Number(entry.data?.simulatedSeconds ?? 0) : 0;
    const base: number = previousSim !== null && entry.simSec >= previousSim ? previousSim : 0;
    // The very first line may belong to a page already open for a while
    if (previousSim !== null) t += Math.max(0, entry.simSec - base - away);
    previousSim = entry.simSec;

    const step = toStep(entry);
    if (step && !(step.kind === 'wave' && seenWaves.has(step.label))) {
      seenWaves.add(step.label);
      steps.push({ t: Math.round(t), ...step });
    }
    samples.push({
      t: Math.round(t),
      damage: entry.snap.dmg,
      wave: entry.snap.maxW,
      wheat: entry.snap.totalWheat ?? null,
      bossPct: entry.snap.bossPct ?? null,
    });
  }

  const started = new Date(entries[0].ts);
  const when = started.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    name: `Partie du ${when}`,
    duration: Math.round(t),
    steps,
    samples,
    hasPurchases: entries.some((entry) => entry.type === 'upgrade'),
  };
}

/** Games longer than a minute that were logged from their very start, latest first. */
export function readGames(files: readonly RunLogFile[]): Progression[] {
  return splitGames(files)
    .filter((entries) => entries[0].type === 'save_reset' || isFreshGame(entries[0]))
    .map(toProgression)
    .filter((game) => game.duration >= MIN_GAME_SECONDS)
    .reverse();
}
