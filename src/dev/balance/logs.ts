/** Rebuilds real games from the run logs of `.dev-logs/`. */
import { BEE_ORDER, BOSS_ORDER, CROP_ORDER, MILL_GOOD_ORDER, SAVE_VERSION } from '../../engine/config';
import { createInitialState } from '../../engine/simulation';
import type { BossId, CropId, GameState } from '../../engine/types';
import type { RunLogProgress, RunLogSnapshot } from '../logSnapshot';
import type { RunLogEntry } from '../runLogger';
import { setLevels } from './power';
import { getEarned, getStock, makeCheckpoint, mapAmounts, NO_AMOUNTS, type Ledger } from './purchases';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import type { Checkpoint, PrestigeCycle, Progression, ProgressionStep } from './types';

export interface RunLogFile {
  file: string;
  text: string;
}

const MIN_GAME_SECONDS = 60;
const RESTARTS: ReadonlySet<string> = new Set(['save_reset', 'save_import', 'dev_start']);
const CHECKPOINT_SECONDS = 600;
const MIN_AWAY_SECONDS = 120; // Shorter pauses of the page are not absences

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

/** Same game by its name. Without one, a reload or a new tab goes on with the same Scythe, water and Prestige count. */
function continues(previous: RunLogEntry, next: RunLogEntry): boolean {
  if (previous.game && next.game) return previous.v === next.v && previous.game === next.game;
  const a = previous.snap;
  const b = next.snap;
  return previous.v === next.v && a.p === b.p && a.dmg === b.dmg && a.water === b.water && b.maxW >= a.maxW && b.lvl >= a.lvl;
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
      const restarted = RESTARTS.has(entry.type);
      if (!current || restarted) {
        const resumed: RunLogEntry[] | undefined =
          restarted || (!entry.game && isFreshGame(entry))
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

/** The state as far as prices, power and income need it. */
function rebuildState(snap: RunLogSnapshot, full: RunLogProgress): GameState {
  const state = createInitialState(() => 0.5);
  state.runLevel = snap.lvl;
  state.maxWaveUnlocked = snap.maxW;
  state.prestigeCount = snap.p;
  state.plots.forEach((plot, i) => {
    plot.unlocked = i < snap.plots;
  });
  setLevels(state, Object.entries(full.levels));
  state.bestWave = full.bestWave ?? snap.maxW;
  state.defeatedBosses = BOSS_ORDER.filter((id) => full.bosses.includes(id));
  state.bossStars = { ...full.stars };
  for (const id of BEE_ORDER) state.bees[id].unlocked = full.bees.includes(id);
  // Old logs know fewer crops and goods, and kept the stocks elsewhere
  const old: Partial<Record<CropId, number>> = { wheat: snap.wheat, apple: snap.apple, berry: snap.berry };
  for (const id of CROP_ORDER) {
    state.crops[id] = full.crops?.[id] ?? old[id] ?? 0;
    state.totalCrops[id] = full.totals.crops[id] ?? 0;
  }
  for (const id of MILL_GOOD_ORDER) {
    state.millGoods[id] = full.goods[id] ?? 0;
    state.totalMillGoods[id] = full.totals.goods[id] ?? 0;
  }
  Object.assign(state, { gold: snap.gold, amber: snap.amber, pearls: snap.pearls });
  state.totalGold = full.totals.gold;
  state.totalAmber = full.totals.amber;
  state.totalPearls = full.totals.pearls;
  state.totalTalentPoints = full.totals.talentPoints ?? 0;
  return state;
}

/**
 * Checkpoints like the ones of a simulation. What a Prestige wiped and what came during an absence
 * are read between two entries, so they are right to the minute.
 */
function makeTracker() {
  const checkpoints: Checkpoint[] = [];
  const best = new Map<string, number>();
  const ledger: Ledger = { lost: { ...NO_AMOUNTS }, away: { ...NO_AMOUNTS } };
  let previous: { state: GameState; t: number; clock: number } | null = null;

  const save = () => {
    if (previous) checkpoints.push(makeCheckpoint(previous.state, previous, best, () => true, ledger));
  };
  return {
    checkpoints,
    reach(id: string, level: number) {
      best.set(id, Math.max(best.get(id) ?? 0, level));
    },
    follow({ type, snap }: RunLogEntry, t: number, clock: number) {
      if (!snap.full) return;
      const state = rebuildState(snap, snap.full);
      for (const [id, level] of Object.entries(snap.full.levels)) this.reach(id, level);
      if (previous) {
        const [before, after] = [previous.state, state];
        if (type === 'prestige') {
          const [had, has] = [getStock(before), getStock(after)];
          ledger.lost = mapAmounts(ledger.lost, (n, id) => n + Math.max(0, had[id] - has[id]));
        }
        if (type === 'offline_summary' || clock - previous.clock - (t - previous.t) > MIN_AWAY_SECONDS) {
          const [had, has] = [getEarned(before), getEarned(after)];
          ledger.away = mapAmounts(ledger.away, (n, id) => n + has[id] - had[id]);
        }
      }
      previous = { state, t, clock };
      const last = checkpoints.at(-1);
      if (!last || t - last.t >= CHECKPOINT_SECONDS || clock - last.clock >= 6 * CHECKPOINT_SECONDS) save();
    },
    finish() {
      if (previous && previous.clock > (checkpoints.at(-1)?.clock ?? -1)) save();
    },
  };
}

function toProgression(entries: readonly RunLogEntry[]): Progression {
  const steps: ProgressionStep[] = [];
  const samples: Progression['samples'] = [];
  const seenWaves = new Set<string>();
  const cycles: PrestigeCycle[] = [];
  const tracker = makeTracker();
  // With sped-up time, the calendar says nothing: only active play counts
  const calendar = entries.every(({ snap }) => (snap.scale ?? 1) <= 1);
  const startedAt = Date.parse(entries[0].ts);
  let t = 0;
  let handsOn: number | null = null;
  let previousAct = 0;
  let cycleStart = 0;
  let cycleWave = 1;
  let clock = 0;
  let previousSim: number | null = null;

  for (const entry of entries) {
    // `simSec` restarts with the page and counts absences, which are not active play
    const away = entry.type === 'offline_summary' ? Number(entry.data?.simulatedSeconds ?? 0) : 0;
    const base: number = previousSim !== null && entry.simSec >= previousSim ? previousSim : 0;
    // The very first line may belong to a page already open for a while
    if (previousSim !== null) t += Math.max(0, entry.simSec - base - away);
    previousSim = entry.simSec;
    clock = calendar ? Math.max(t, (Date.parse(entry.ts) - startedAt) / 1000) : t;
    if (entry.actSec !== undefined) {
      // Restarts with the page too
      if (handsOn !== null) handsOn += entry.actSec - (entry.actSec >= previousAct ? previousAct : 0);
      else handsOn = 0;
      previousAct = entry.actSec;
    }

    const step = toStep(entry);
    if (step && !(step.kind === 'wave' && seenWaves.has(step.label))) {
      seenWaves.add(step.label);
      steps.push({ t: Math.round(t), clock: Math.round(clock), ...step });
      if (step.upgrade) tracker.reach(step.upgrade.id, step.upgrade.level);
    }
    tracker.follow(entry, t, clock);
    if (entry.type === 'prestige') {
      cycles.push({
        count: Number(entry.data?.prestigeCount),
        t: Math.round(t),
        clock: Math.round(clock),
        seconds: Math.round(t - cycleStart),
        amber: Number(entry.data?.amberEarned),
        wave: cycleWave,
      });
      cycleStart = t;
      cycleWave = 1;
    } else cycleWave = Math.max(cycleWave, entry.snap.maxW);
    samples.push({
      t: Math.round(t),
      damage: entry.snap.dmg,
      wave: entry.snap.maxW,
      wheat: entry.snap.totalWheat ?? null,
      bossPct: entry.snap.bossPct ?? null,
    });
  }

  tracker.finish();

  const outdated = entries.some(({ v }) => v !== SAVE_VERSION);
  const helped = entries.some(({ type }) => type === 'dev_action');
  const imported = entries[0].type === 'save_import';
  const started = new Date(entries[0].ts);
  const when = started.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    name: `Partie ${imported ? 'importée le' : 'du'} ${when}${outdated ? ' (ancienne version)' : ''}${helped ? ' (outils DEV)' : ''}`,
    ...(outdated ? { outdated } : {}),
    duration: Math.round(t),
    steps,
    samples,
    hasPurchases: entries.some((entry) => entry.type === 'upgrade'),
    cycles,
    ...(calendar ? { clock: Math.round(clock) } : {}),
    ...(tracker.checkpoints.length > 0 ? { checkpoints: tracker.checkpoints } : {}),
    ...(handsOn !== null ? { handsOn } : {}),
  };
}

/** Games longer than a minute, logged from their very start or from the import of their save, latest first. */
export function readGames(files: readonly RunLogFile[]): Progression[] {
  return splitGames(files)
    .filter(([first]) => first.type !== 'dev_start' && (RESTARTS.has(first.type) || isFreshGame(first)))
    .map(toProgression)
    .filter((game) => game.duration >= MIN_GAME_SECONDS)
    .reverse();
}
