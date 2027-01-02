import { CROP_ORDER, SAVE_VERSION } from '../engine/config';
import { getAmberRipeness, getGlowChange } from '../engine/simulation';
import type { FieldEvent, GameState, OfflineSummary } from '../engine/types';
import { countActivity, takeActivity, type FieldActivity } from './activity';
import { getGameId, returnToOwnGameId, startGameId, startTestGameId } from './gameId';
import { buildProgress, buildSnapshot, type RunLogSnapshot } from './logSnapshot';
import { adoptLogQueue, keepLogQueue, makeId, queueLogEntry, sendLogQueue } from './logQueue';

const SESSION_KEY = 'epi_ambre_dev_log_session';
const SNAPSHOT_INTERVAL_MS = 60_000;
const MAX_BUFFER_LINES = 250;
/** Beyond this pause, the player is looking elsewhere. */
const PRESENCE_MS = 10_000;
/** Entries that carry the whole progression, so that the balance page can rebuild it. */
const FULL_TYPES: ReadonlySet<string> = new Set([
  'session_start',
  'save_reset',
  'save_import',
  'snapshot',
  'page_hidden',
  'prestige_start',
  'offline_summary',
  'boss_victory',
  'prestige',
]);

export interface RunLogEntry {
  /** Unique: an entry sent twice is written once. */
  uid?: string;
  /** Game it belongs to, whatever the page or the file. */
  game?: string;
  /** Entries lost before this one, when the browser could not keep them all. */
  forgotten?: number;
  /** Commit of the code that was running, written by the server. */
  rev?: string;
  /** Save version of the game that wrote it. Missing from older logs. */
  v?: number;
  ts: string;
  tSec: number;
  runSec: number;
  simSec: number;
  runSimSec: number;
  /** Part of `simSec` with the player at work. Missing from older logs. */
  actSec?: number;
  type: string;
  data?: Record<string, unknown>;
  /** Since the previous full entry. */
  activity?: FieldActivity;
  snap: RunLogSnapshot;
}

let sessionId = '';
let sessionStartedAt = Date.now();
let runStartedAt = Date.now();
let sessionSimSec = 0;
let runSimSec = 0;
let activeSec = 0;
let lastTouchAt = 0;
let lastSnapshotAt = 0;
let eventCount = 0;
let lastWave: number | null = null;
let screen = 'field';
let screenSince = Date.now();
const recentLines: string[] = [];

export function advanceRunLogSimTime(simDt: number): void {
  if (!import.meta.env.DEV || simDt <= 0 || !Number.isFinite(simDt)) return;
  sessionSimSec += simDt;
  runSimSec += simDt;
  if (Date.now() - lastTouchAt < PRESENCE_MS) activeSec += simDt;
}

/** Called while the thumb is down and at each action, to tell playing from leaving the page open. */
export function markPlayerActive(): void {
  if (import.meta.env.DEV) lastTouchAt = Date.now();
}

function makeSessionId(): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `run-${stamp}`;
}

function getOrInitSessionId(): string {
  if (sessionId) return sessionId;
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      sessionId = saved;
      return sessionId;
    }
  } catch {
    // Ignore storage errors
  }
  sessionId = makeSessionId();
  try {
    sessionStorage.setItem(SESSION_KEY, sessionId);
  } catch {
    // Ignore
  }
  return sessionId;
}

function emit(
  type: string,
  state: GameState,
  data?: Record<string, unknown>,
  timeScale = 1,
): void {
  if (!import.meta.env.DEV) return;

  const now = Date.now();
  const activity = FULL_TYPES.has(type) ? takeActivity() : null;
  const entry: RunLogEntry = {
    uid: makeId(),
    game: getGameId(),
    v: SAVE_VERSION,
    ts: new Date(now).toISOString(),
    tSec: Math.round((now - sessionStartedAt) / 1000),
    runSec: Math.round((now - runStartedAt) / 1000),
    simSec: Math.round(sessionSimSec),
    runSimSec: Math.round(runSimSec),
    actSec: Math.round(activeSec),
    type,
    ...(data ? { data } : {}),
    ...(activity ? { activity } : {}),
    snap: {
      ...buildSnapshot(state, timeScale),
      ...(FULL_TYPES.has(type) ? { full: buildProgress(state) } : {}),
    },
  };

  const line = JSON.stringify(entry);
  recentLines.push(line);
  if (recentLines.length > MAX_BUFFER_LINES) {
    recentLines.splice(0, recentLines.length - MAX_BUFFER_LINES);
  }
  eventCount += 1;

  queueLogEntry(getOrInitSessionId(), entry);
}

/** Why a new file begins. A test game is never taken for a real one by the balance tools. */
export type NewLogReason = 'manual' | 'test_game' | 'own_game' | 'import';
const NEW_LOG_TYPES = {
  manual: 'session_start',
  test_game: 'dev_start',
  own_game: 'session_start',
  import: 'save_import',
} as const satisfies Record<NewLogReason, string>;

export function startNewLogSession(state: GameState, timeScale = 1, reason: NewLogReason = 'manual'): string {
  if (import.meta.env.DEV) {
    if (reason === 'test_game') startTestGameId();
    else if (reason === 'own_game') returnToOwnGameId();
    else if (reason === 'import') startGameId();
    if (reason !== 'manual') takeActivity(); // Belongs to the game just left
  }
  sessionId = makeSessionId();
  sessionStartedAt = Date.now();
  runStartedAt = sessionStartedAt;
  sessionSimSec = 0;
  runSimSec = 0;
  activeSec = 0;
  lastSnapshotAt = sessionStartedAt;
  eventCount = 0;
  lastWave = null;
  recentLines.length = 0;
  try {
    sessionStorage.setItem(SESSION_KEY, sessionId);
  } catch {
    // Ignore
  }
  emit(NEW_LOG_TYPES[reason], state, { reason, device: describeDevice() }, timeScale);
  return `${sessionId}.jsonl`;
}

function describeDevice(): Record<string, unknown> {
  return { width: window.innerWidth, height: window.innerHeight, touch: navigator.maxTouchPoints > 0 };
}

export function logSessionStart(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  adoptLogQueue();
  getOrInitSessionId();
  lastSnapshotAt = Date.now();
  emit('session_start', state, { bosses: [...state.defeatedBosses], device: describeDevice() }, timeScale);
}

export function logSaveReset(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  startGameId();
  takeActivity();
  lastWave = null;
  runStartedAt = Date.now();
  runSimSec = 0;
  emit('save_reset', state, undefined, timeScale);
}

/** Written by `fightLog.ts`, which sums the fight up. */
export function logFight(
  type: 'boss_victory' | 'boss_flee' | 'boss_quit',
  data: Record<string, unknown>,
  state: GameState,
  timeScale: number,
): void {
  emit(type, state, data, timeScale);
}

/** Just before a Prestige: exactly what it is about to wipe. */
export function logPrestigeStart(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  const { amber, gain } = getGlowChange(state);
  const data = { amber, glowGain: Number(gain.toFixed(3)), ripeness: Number(getAmberRipeness(state).toFixed(3)) };
  emit('prestige_start', state, data, timeScale);
}

/** The page goes to the background, maybe for good: nothing may wait any longer. */
export function logPageHidden(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  emit('page_hidden', state, undefined, timeScale);
  keepLogQueue();
  void sendLogQueue();
}

/** A menu screen, the arena or the field comes to the front. */
export function logScreen(next: string, state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV || next === screen) return;
  const now = Date.now();
  emit('screen', state, { from: screen, to: next, seconds: Math.round((now - screenSince) / 1000) }, timeScale);
  screen = next;
  screenSince = now;
}

/** Help from the DEV panel, which a real game does not get. */
export function logDevAction(action: string, state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  emit('dev_action', state, { action }, timeScale);
}

export function logOfflineSummary(
  summary: OfflineSummary,
  state: GameState,
  timeScale = 1,
): void {
  if (!import.meta.env.DEV) return;
  // Not through `advanceRunLogSimTime`: an absence is never presence
  sessionSimSec += summary.simulatedSeconds;
  runSimSec += summary.simulatedSeconds;
  emit(
    'offline_summary',
    state,
    {
      elapsedSeconds: summary.elapsedSeconds,
      simulatedSeconds: summary.simulatedSeconds,
      beeActive: summary.beeActive,
      crops: Object.fromEntries(CROP_ORDER.map((id) => [id, Math.floor(summary.cropsGained[id])])),
      levelsGained: summary.levelsGained,
      wavesUnlocked: summary.wavesUnlocked,
      pearlsStacked: summary.pearlsStacked,
    },
    timeScale,
  );
}

export function logNote(note: string, state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  const trimmed = note.trim();
  if (!trimmed) return;
  emit('note', state, { text: trimmed }, timeScale);
}

export function logFieldEvents(
  events: readonly FieldEvent[],
  state: GameState,
  timeScale = 1,
): void {
  if (!import.meta.env.DEV || events.length === 0) return;

  for (const ev of events) {
    countActivity(ev);
    switch (ev.kind) {
      case 'wave_unlock':
        emit('wave_unlock', state, { wave: ev.wave }, timeScale);
        break;
      case 'level_up':
        if (ev.level % 5 === 0) {
          emit('level_up', state, { level: ev.level }, timeScale);
        }
        break;
      case 'frenzy_start':
        emit('frenzy_start', state, { seconds: ev.seconds }, timeScale);
        break;
      case 'boss_defeat':
        emit('boss_defeat', state, { bossId: ev.bossId }, timeScale);
        break;
      case 'prestige':
        emit(
          'prestige',
          state,
          { amberEarned: ev.amberEarned, prestigeCount: ev.prestigeCount },
          timeScale,
        );
        runStartedAt = Date.now();
        runSimSec = 0;
        break;
      case 'sell':
        emit(
          'sell',
          state,
          { crop: ev.crop, sold: ev.sold, goldEarned: ev.goldEarned },
          timeScale,
        );
        break;
      case 'item_activate':
        emit(
          'item_activate',
          state,
          { id: ev.id, duration: ev.duration, totalRemaining: ev.totalRemaining },
          timeScale,
        );
        break;
      case 'upgrade':
        emit('upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'shop_upgrade':
        emit('shop_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'prestige_upgrade':
        emit('prestige_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'barn_upgrade':
        emit('barn_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'talent_upgrade':
        emit('talent_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'clover_found':
        emit('clover_found', state, { pieces: ev.pieces, clovers: ev.clovers }, timeScale);
        break;
      case 'mill_station':
      case 'pearl_open':
        emit(ev.kind, state, { id: ev.id }, timeScale);
        break;
      case 'market_upgrade':
        emit('market_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'village_build':
        emit('village_build', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'mill_upgrade':
        emit('mill_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'bee_upgrade':
        emit('bee_upgrade', state, { id: ev.id, level: ev.level }, timeScale);
        break;
      case 'butterfly_catch':
        emit(
          'butterfly_catch',
          state,
          { rewardItem: ev.rewardItem, amount: ev.amount, pearls: ev.pearls, golden: ev.golden },
          timeScale,
        );
        break;
      case 'boss_stars':
        emit('boss_stars', state, { bossId: ev.bossId, stars: ev.stars }, timeScale);
        break;
      default:
        break;
    }
  }
}

export function maybeLogPeriodicSnapshot(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  // Moves of the player: opening the next wave is logged on its own
  const wave = state.currentWave;
  if (lastWave !== null && wave !== lastWave && !(state.autoAdvanceWave && wave === state.maxWaveUnlocked)) {
    emit('wave_travel', state, { from: lastWave, to: wave }, timeScale);
  }
  lastWave = wave;
  const now = Date.now();
  if (now - lastSnapshotAt >= SNAPSHOT_INTERVAL_MS) {
    lastSnapshotAt = now;
    emit('snapshot', state, undefined, timeScale);
  }
}

export function getRunLogInfo(): {
  filename: string;
  eventCount: number;
  recentLines: readonly string[];
} {
  return {
    filename: `${getOrInitSessionId()}.jsonl`,
    eventCount,
    recentLines,
  };
}

export function getRunLogText(): string {
  return recentLines.join('\n');
}
