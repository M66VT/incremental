/**
 * Absences of the simulated player. The engine steps every second of an absence; over six months
 * that is most of the work. Here it plays the start for real, then the same pace goes on as long as
 * nothing can change it. Only the Mill, whose stocks run out, and the Village are
 * still stepped to the end.
 */
import { CROP_ORDER } from '../../engine/config';
import {
  advancePearlTimer,
  getBlockingBoss,
  getOfflineMaxSeconds,
  getXpForNextLevel,
  isOfflineModeUnlocked,
  simulateOfflineProgress,
  stepMillCrafting,
  stepVillage,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';

const CHUNK_SECONDS = 1200;
const MIN_HARVESTS = 150; // Fewer say too little about the pace
const MILL_STEP_SECONDS = 60;
const PACED_COUNTERS = ['harvests', 'giants', 'strikes', 'crits', 'goldens'] as const;

type Rng = () => number;

/** Pace measured over the part of the absence already played. */
interface Pace {
  seconds: number;
  xp: number;
  before: Pick<GameState, 'totalCrops' | 'totalReaped' | 'lifetime' | 'runLevel' | 'runXp'>;
}

const copyCounters = ({ totalCrops, totalReaped, lifetime, runLevel, runXp }: GameState): Pace['before'] => ({
  totalCrops: { ...totalCrops },
  totalReaped,
  lifetime: { ...lifetime },
  runLevel,
  runXp,
});

export function spendAbsence(state: GameState, seconds: number, rng: Rng): void {
  if (!isOfflineModeUnlocked(state)) return;
  let left = Math.min(Math.floor(seconds), getOfflineMaxSeconds(state));
  const before = copyCounters(state);
  let played = 0;
  while (left > 0) {
    const chunk = Math.min(left, CHUNK_SECONDS);
    simulateOfflineProgress(state, chunk, rng);
    left -= chunk;
    played += chunk;
    const mayAdvance = state.currentWave === state.maxWaveUnlocked && !getBlockingBoss(state);
    if (mayAdvance || state.totalReaped - before.totalReaped < MIN_HARVESTS) continue;
    let xp = state.runXp - before.runXp;
    for (let level = before.runLevel; level < state.runLevel; level++) xp += getXpForNextLevel(level);
    carryOn(state, left, { seconds: played, xp, before }, rng);
    return;
  }
}

/** The rest of the absence, at the pace of its start. */
function carryOn(state: GameState, seconds: number, { seconds: played, xp, before }: Pace, rng: Rng): void {
  if (seconds <= 0) return;
  const ratio = seconds / played;
  const perSecond = CROP_ORDER.map((id) => (state.totalCrops[id] - before.totalCrops[id]) / played);
  for (let left = seconds; left > 0; left -= MILL_STEP_SECONDS) {
    const dt = Math.min(left, MILL_STEP_SECONDS);
    CROP_ORDER.forEach((id, i) => {
      state.crops[id] += perSecond[i] * dt;
      state.totalCrops[id] += perSecond[i] * dt;
    });
    stepMillCrafting(state, dt, [], rng);
    stepVillage(state, dt);
  }
  state.totalReaped += Math.round((state.totalReaped - before.totalReaped) * ratio);
  for (const id of PACED_COUNTERS) {
    state.lifetime[id] += Math.round((state.lifetime[id] - before.lifetime[id]) * ratio);
  }
  state.lifetime.offlineSeconds += seconds;
  advancePearlTimer(state, seconds);
  state.runXp += xp * ratio;
  while (state.runXp >= getXpForNextLevel(state.runLevel)) {
    state.runXp -= getXpForNextLevel(state.runLevel);
    state.runLevel += 1;
  }
}
