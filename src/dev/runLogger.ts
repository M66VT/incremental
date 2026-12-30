import { ACTIVE_ITEM_ORDER, BEE_ORDER, CROP_ORDER, MILL_GOOD_ORDER, SAVE_VERSION } from '../engine/config';
import { getScytheDamage, getUnlockedPlotCount, getWaterSurge } from '../engine/simulation';
import type { BeeId, BossId, CropId, FieldEvent, GameState, MillGoodId, OfflineSummary } from '../engine/types';
import { getBossReadinessPct } from './balance/bossReadiness';

const SESSION_KEY = 'epi_ambre_dev_log_session';
const SNAPSHOT_INTERVAL_MS = 60_000;
const MAX_BUFFER_LINES = 250;
/** Beyond this pause, the player is looking elsewhere. */
const PRESENCE_MS = 10_000;
/** Entries that carry the whole progression, so that the balance page can rebuild it. */
const FULL_TYPES: ReadonlySet<string> = new Set([
  'session_start',
  'save_reset',
  'snapshot',
  'offline_summary',
  'boss_victory',
  'prestige',
]);

/** Everything needed to tell what the player owns, earned and can still buy. */
export interface RunLogProgress {
  /** Every upgrade above zero, by id. */
  levels: Record<string, number>;
  bosses: BossId[];
  bees: BeeId[];
  mill: MillGoodId[]; // Stations running
  goods: Partial<Record<MillGoodId, number>>;
  // Missing from logs older than the hundred waves
  crops?: Record<CropId, number>;
  stars?: Partial<Record<BossId, number>>;
  bestWave?: number;
  totals: {
    // Older logs know fewer crops and goods
    crops: Partial<Record<CropId, number>>;
    goods: Partial<Record<MillGoodId, number>>;
    gold: number;
    amber: number;
    pearls: number;
  };
}

export interface RunLogSnapshot {
  w: number;
  maxW: number;
  lvl: number;
  p: number;
  plots: number;
  dmg: number;
  water: number;
  wheat: number;
  apple?: number; // Only in logs older than the hundred waves
  berry?: number;
  gold: number;
  amber: number;
  pearls: number;
  stock: Record<string, number>;
  activeItems: string[];
  scale: number;
  // Missing from logs older than the balance page
  totalWheat?: number;
  bossPct?: number | null;
  full?: RunLogProgress;
}

export interface RunLogEntry {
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

function buildProgress(state: GameState): RunLogProgress {
  const levels: Record<string, number> = {};
  const { upgrades, prestigeUpgrades, shopUpgrades, beeUpgrades, millUpgrades, barnUpgrades } = state;
  for (const table of [upgrades, prestigeUpgrades, shopUpgrades, beeUpgrades, millUpgrades, barnUpgrades]) {
    for (const [id, level] of Object.entries(table)) if (level > 0) levels[id] = level;
  }
  return {
    levels,
    bosses: [...state.defeatedBosses],
    bees: BEE_ORDER.filter((id) => state.bees[id].unlocked),
    mill: MILL_GOOD_ORDER.filter((id) => state.millActive[id]),
    goods: { ...state.millGoods },
    crops: { ...state.crops },
    stars: { ...state.bossStars },
    bestWave: state.bestWave,
    totals: {
      crops: { ...state.totalCrops },
      goods: { ...state.totalMillGoods },
      gold: state.totalGold,
      amber: state.totalAmber,
      pearls: state.totalPearls,
    },
  };
}

function buildSnapshot(state: GameState, timeScale = 1): RunLogSnapshot {
  const stock: Record<string, number> = {};
  const activeItems: string[] = [];
  for (const id of ACTIVE_ITEM_ORDER) {
    if (state.itemStock[id] > 0) stock[id] = state.itemStock[id];
    if (state.itemActiveTimers[id] > 0) activeItems.push(`${id}:${Math.ceil(state.itemActiveTimers[id])}s`);
  }
  return {
    w: state.currentWave,
    maxW: state.maxWaveUnlocked,
    lvl: state.runLevel,
    p: state.prestigeCount,
    plots: getUnlockedPlotCount(state),
    dmg: getScytheDamage(state),
    water: Number(getWaterSurge(state).toFixed(2)),
    wheat: Math.floor(state.crops.wheat),
    gold: Math.floor(state.gold),
    amber: Math.floor(state.amber),
    pearls: Math.floor(state.pearls),
    stock,
    activeItems,
    scale: timeScale,
    totalWheat: Math.floor(state.totalCrops.wheat),
    bossPct: getBossReadinessPct(state),
  };
}

function emit(
  type: string,
  state: GameState,
  data?: Record<string, unknown>,
  timeScale = 1,
): void {
  if (!import.meta.env.DEV) return;

  const now = Date.now();
  const entry: RunLogEntry = {
    v: SAVE_VERSION,
    ts: new Date(now).toISOString(),
    tSec: Math.round((now - sessionStartedAt) / 1000),
    runSec: Math.round((now - runStartedAt) / 1000),
    simSec: Math.round(sessionSimSec),
    runSimSec: Math.round(runSimSec),
    actSec: Math.round(activeSec),
    type,
    ...(data ? { data } : {}),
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

  const id = getOrInitSessionId();
  void fetch('/__dev/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: id, entry }),
  }).catch(() => {
    // Silent failure if dev server is unreachable
  });
}

/** `dev_start` opens a test game, which the balance tools never take for a real one. */
export function startNewLogSession(
  state: GameState,
  timeScale = 1,
  type: 'session_start' | 'dev_start' = 'session_start',
): string {
  sessionId = makeSessionId();
  sessionStartedAt = Date.now();
  runStartedAt = sessionStartedAt;
  sessionSimSec = 0;
  runSimSec = 0;
  activeSec = 0;
  lastSnapshotAt = sessionStartedAt;
  eventCount = 0;
  recentLines.length = 0;
  try {
    sessionStorage.setItem(SESSION_KEY, sessionId);
  } catch {
    // Ignore
  }
  emit(type, state, { reason: 'manual_new_session' }, timeScale);
  return `${sessionId}.jsonl`;
}

export function logSessionStart(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  getOrInitSessionId();
  lastSnapshotAt = Date.now();
  emit('session_start', state, { bosses: [...state.defeatedBosses] }, timeScale);
}

export function logSaveReset(state: GameState, timeScale = 1): void {
  if (!import.meta.env.DEV) return;
  runStartedAt = Date.now();
  runSimSec = 0;
  emit('save_reset', state, undefined, timeScale);
}

export function logBossOutcome(
  bossId: BossId,
  victory: boolean,
  remainingHp: number,
  elapsedSec: number,
  state: GameState,
  timeScale = 1,
): void {
  if (!import.meta.env.DEV) return;
  emit(
    victory ? 'boss_victory' : 'boss_flee',
    state,
    {
      bossId,
      remainingHp: Math.max(0, Math.round(remainingHp)),
      elapsedSec: Number(elapsedSec.toFixed(1)),
    },
    timeScale,
  );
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
    switch (ev.kind) {
      case 'wave_unlock':
        emit('wave_unlock', state, { wave: ev.wave }, timeScale);
        break;
      case 'level_up':
        if (ev.level % 5 === 0) {
          emit('level_up', state, { level: ev.level }, timeScale);
        }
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
