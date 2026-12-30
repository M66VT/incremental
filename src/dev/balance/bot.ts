/**
 * Simulated player: runs the real engine with a plain, repeatable way of playing.
 * It is a yardstick to compare two balances, not a forecast to the minute.
 */
import { BOSSES } from '../../engine/config';
import {
  activateItem,
  createInitialState,
  getActiveBossId,
  getPendingAmber,
  getScytheDamage,
  isPrestigeUnlocked,
  goToWave,
  performPrestige,
  recordBossVictory,
  simulateOfflineProgress,
  stepSimulation,
} from '../../engine/simulation';
import type { BossId, FieldEvent, GameState } from '../../engine/types';
import {
  cashIn,
  isPrestigeWorthIt,
  planBossFight,
  runMill,
  shopAtBench,
  shopWithPearls,
  spendAmber,
  spendApples,
  useSatchel,
  wantsApples,
} from './botChoices';
import { pickActiveWave, pickAwayWave, touchField } from './botField';
import { getBossReadinessPct } from './bossReadiness';
import { getMechanic } from './mechanics';
import {
  getEarned,
  getStock,
  makeCheckpoint,
  mapAmounts,
  NO_AMOUNTS,
  type Ledger,
} from './purchases';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import { withTweaks } from './tweaks';
import type {
  BotOptions,
  Checkpoint,
  PrestigeCycle,
  Progression,
  ProgressionSample,
  ProgressionStep,
} from './types';

const DAY_SECONDS = 86_400;
const TICK_SECONDS = 0.1;
const MIN_SAMPLE_SECONDS = 10;
const MAX_SAMPLES = 2000;
const CHECKPOINT_SECONDS = 1800; // Without absences, which make one each
const WAVE_CHOICE_SECONDS = 300;
const NIGHT_SECONDS = 8 * 3600;
const PRESTIGE_MIN_CYCLE_SECONDS = 480;
const RETURN_GRACE_SECONDS = 240;

function makeRng(seed: number): () => number {
  let value = Math.max(1, Math.floor(seed)) % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Time at which each session starts: spread over the day, with a night after the last one. */
export function getSessionStart(index: number, sessionMinutes: number, sessionsPerDay: number): number {
  const perDay = Math.max(1, Math.floor(sessionsPerDay));
  const day = Math.floor(index / perDay);
  const played = sessionMinutes * 60;
  const awake = Math.max(perDay * played, DAY_SECONDS - NIGHT_SECONDS);
  const between = perDay > 1 ? (awake - played) / (perDay - 1) : 0;
  return day * DAY_SECONDS + (index % perDay) * between;
}

/** Told of each boss right before its fight and right after its defeat. Must not change the state. */
export type BossWatcher = (
  moment: 'before' | 'after',
  boss: BossId,
  state: GameState,
  at: { t: number; clock: number },
) => void;

export function simulateProgression(
  options: BotOptions,
  name = 'Simulation',
  onBoss?: BossWatcher,
): Progression {
  return withTweaks(options.tweaks, () => play(options, name, onBoss));
}

function play(options: BotOptions, name: string, onBoss?: BossWatcher): Progression {
  const rng = makeRng(options.seed);
  const state = createInitialState(rng);
  const steps: ProgressionStep[] = [];
  const samples: ProgressionSample[] = [];
  const checkpoints: Checkpoint[] = [];
  const cycles: PrestigeCycle[] = [];
  const ledger: Ledger = { lost: { ...NO_AMOUNTS }, away: { ...NO_AMOUNTS } };
  let bestRate = { seconds: 0, perMinute: 0 };
  const best = new Map<string, number>(); // Highest level ever reached of each upgrade
  const skipped = new Set<string>(options.without ? getMechanic(options.without).upgrades : []);
  const allows = (id: string) => !skipped.has(id);
  const duration = options.minutes * 60;
  const sampleEvery = Math.max(MIN_SAMPLE_SECONDS, duration / MAX_SAMPLES);
  const sessionSeconds = options.sessionMinutes > 0 ? options.sessionMinutes * 60 : Infinity;
  const reached = new Set<string>();
  let t = 0;
  let away = 0;
  let strikes = 0;
  let cycleStart = 0;
  let lastWaveAt = 0;
  let nextSecond = 1;
  let nextWaveChoice = WAVE_CHOICE_SECONDS;
  let sessions = 1;
  let sessionStart = 0;
  let done = false;

  const add = (step: Omit<ProgressionStep, 't'>) => {
    // Waves climbed again after a Prestige are not news
    if (step.kind === 'wave' && reached.has(step.label)) return;
    reached.add(step.label);
    if (step.milestone && step.milestone === options.until) done = true;
    if (step.upgrade) {
      best.set(step.upgrade.id, Math.max(best.get(step.upgrade.id) ?? 0, step.upgrade.level));
    }
    steps.push({ t: Math.round(t), clock: Math.round(t + away), ...step });
  };
  const record = (events: FieldEvent[]) => {
    for (const event of events) {
      if (event.kind === 'wave_unlock') {
        lastWaveAt = t;
        add(waveStep(event.wave));
      } else if ('id' in event && 'level' in event) {
        const step = purchaseStep(event.kind, event.id, event.level);
        if (step) add(step);
      }
    }
  };
  const sample = () => {
    samples.push({
      t: Math.round(t),
      damage: getScytheDamage(state),
      wave: state.maxWaveUnlocked,
      wheat: Math.floor(state.totalCrops.wheat),
      bossPct: getBossReadinessPct(state),
    });
  };
  const checkpoint = () => checkpoints.push(makeCheckpoint(state, { t, clock: t + away }, best, allows, ledger));

  const fightBoss = (events: FieldEvent[]) => {
    const plan = planBossFight(state, options.bossStyle);
    if (!plan) return;
    const id = getActiveBossId(state);
    onBoss?.('before', id, state, { t, clock: t + away });
    if (plan === 'blade') activateItem(state, 'wide_scythe', events);
    t += BOSSES[id].durationSeconds; // The field waits during the fight
    if (recordBossVictory(state, id, events)) add(bossStep(id));
    onBoss?.('after', id, state, { t, clock: t + away });
  };

  /** Amber per minute if the player stopped the cycle now. */
  const watchAmber = () => {
    const seconds = t - cycleStart;
    if (seconds < 60 || !isPrestigeUnlocked(state)) return;
    const perMinute = (getPendingAmber(state) * 60) / seconds;
    if (perMinute > bestRate.perMinute) bestRate = { seconds, perMinute };
  };

  const prestige = (events: FieldEvent[]) => {
    if (t - lastWaveAt < options.prestigePatience * 60 || t - cycleStart < PRESTIGE_MIN_CYCLE_SECONDS) return;
    if (!isPrestigeWorthIt(state, allows)) return;
    cashIn(state, events, allows);
    const wave = state.maxWaveUnlocked;
    // Amber and Pearls outlive the Prestige: only what drops was lost
    const before = getStock(state);
    const amber = performPrestige(state, events, rng);
    const after = getStock(state);
    ledger.lost = mapAmounts(ledger.lost, (n, id) => n + Math.max(0, before[id] - after[id]));
    cycles.push({
      count: state.prestigeCount,
      t: Math.round(t),
      clock: Math.round(t + away),
      seconds: Math.round(t - cycleStart),
      amber,
      wave,
      best: bestRate,
    });
    bestRate = { seconds: 0, perMinute: 0 };
    add(prestigeStep(state.prestigeCount));
    cycleStart = t;
    lastWaveAt = t;
    spendAmber(state, events, rng, allows);
  };

  const chooseWave = () => {
    const wave = pickActiveWave(state, options.strikesPerSecond, wantsApples(state, allows));
    goToWave(state, wave, rng);
    state.autoAdvanceWave = wave === state.maxWaveUnlocked;
    nextWaveChoice = t + WAVE_CHOICE_SECONDS;
  };

  const leave = () => {
    checkpoint();
    const next = getSessionStart(sessions, options.sessionMinutes, options.sessionsPerDay);
    const absence = Math.max(0, next - (t + away));
    const highest = state.maxWaveUnlocked;
    goToWave(state, pickAwayWave(state, sessions, absence), rng);
    state.autoAdvanceWave = false;
    // Everything turns while nobody shops
    state.millActive.flour = state.defeatedBosses.includes('granary_rat_king');
    const before = getEarned(state);
    simulateOfflineProgress(state, absence, rng);
    const after = getEarned(state);
    ledger.away = mapAmounts(ledger.away, (n, id) => n + after[id] - before[id]);
    away += absence;
    if (state.maxWaveUnlocked > highest) {
      lastWaveAt = t;
      add(waveStep(state.maxWaveUnlocked));
    }
    chooseWave();
    sessions += 1;
    sessionStart = t;
    // Time to put the harvest of the absence to use before giving up on this cycle
    lastWaveAt = Math.max(lastWaveAt, t + RETURN_GRACE_SECONDS - options.prestigePatience * 60);
  };

  sample();
  checkpoint();
  while (t < duration && !done) {
    t += TICK_SECONDS;
    const events: FieldEvent[] = [];
    stepSimulation(state, TICK_SECONDS, events, rng);
    strikes += TICK_SECONDS * options.strikesPerSecond;
    for (; strikes >= 1; strikes -= 1) touchField(state, events, rng);

    if (t >= nextSecond) {
      nextSecond = Math.floor(t) + 1;
      useSatchel(state, events);
      shopAtBench(state, events, allows);
      shopWithPearls(state, events, allows);
      runMill(state, t - cycleStart, t - lastWaveAt, events, allows);
      spendApples(state, events, allows);
      fightBoss(events);
      watchAmber();
      prestige(events);
      if (t >= nextWaveChoice) chooseWave();
      if (t - sessionStart >= sessionSeconds) leave();
      if (t - samples[samples.length - 1].t >= sampleEvery) sample();
      if (sessionSeconds === Infinity && t - (checkpoints.at(-1)?.t ?? 0) >= CHECKPOINT_SECONDS) checkpoint();
    }
    record(events);
  }
  checkpoint();
  return {
    name,
    duration: Math.round(t),
    clock: Math.round(t + away),
    steps,
    samples,
    checkpoints,
    cycles,
    hasPurchases: true,
    pace: options.strikesPerSecond,
  };
}
