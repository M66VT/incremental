/**
 * Simulated player: runs the real engine with a plain, repeatable way of playing.
 * It is a yardstick to compare two balances, not a forecast to the minute.
 */
import { BOSS_ORDER, VILLAGE_BUILDING_ORDER, getBossFightSeconds } from '../../engine/config';
import {
  activateItem,
  createInitialState,
  getActiveBossId,
  getPendingAmber,
  getScytheDamage,
  getVillageLevel,
  goToWave,
  isBossDefeated,
  isPrestigeUnlocked,
  performPrestige,
  recordBossStars,
  recordBossVictory,
  stepSimulation,
} from '../../engine/simulation';
import type { BossId, FieldEvent, GameState } from '../../engine/types';
import { spendAbsence } from './botAbsence';
import {
  buildVillage,
  cashIn,
  getStarsInReach,
  gildPlots,
  isPrestigeWorthIt,
  planBossFight,
  runMill,
  sellSpareCrops,
  shopAtBarn,
  shopAtBench,
  shopAtHive,
  shopAtMarket,
  learnTalents,
  shopWithPearls,
  spendAmber,
  useSatchel,
} from './botChoices';
import { pickActiveWave, pickAwayWave, touchField, type WaveChoice } from './botField';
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
const MAX_TICK_SECONDS = 0.4;
const CHOICE_SECONDS = 5; // Between two looks at the menus
const MIN_SAMPLE_SECONDS = 10;
const MAX_SAMPLES = 2000;
const CHECKPOINT_SECONDS = 1800; // Without absences, which make one each
const WAVE_CHOICE_SECONDS = 120;
const NIGHT_SECONDS = 8 * 3600;
const PRESTIGE_MIN_CYCLE_SECONDS = 480;
const RETURN_GRACE_SECONDS = 240;
const STAR_SESSIONS = 5; // Sessions between two rounds of beaten bosses
const STAR_FIGHTS = 5; // At most, in one round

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

type Moment = { t: number; clock: number };

/** Follows a game while it is played. Must not change the state. */
export interface Watcher {
  /** Right before the first victory over each boss, and right after. */
  onBoss?: (moment: 'before' | 'after', boss: BossId, state: GameState, at: Moment) => void;
  /** At the start of each session. */
  onSession?: (state: GameState, at: Moment) => void;
}

export function simulateProgression(
  options: BotOptions,
  name = 'Simulation',
  watcher: Watcher = {},
): Progression {
  return withTweaks(options.tweaks, () => play(options, name, watcher));
}

function play(options: BotOptions, name: string, watcher: Watcher): Progression {
  const rng = makeRng(options.seed);
  const state = createInitialState(rng);
  const steps: ProgressionStep[] = [];
  const samples: ProgressionSample[] = [];
  const checkpoints: Checkpoint[] = [];
  const cycles: PrestigeCycle[] = [];
  const events: FieldEvent[] = []; // Emptied at each tick
  const ledger: Ledger = { lost: { ...NO_AMOUNTS }, away: { ...NO_AMOUNTS } };
  let bestRate = { seconds: 0, perMinute: 0 };
  const best = new Map<string, number>(); // Highest level ever reached of each upgrade
  const skipped = new Set<string>(options.without ? getMechanic(options.without).upgrades : []);
  const allows = (id: string) => !skipped.has(id);
  const duration = options.minutes * 60;
  // One gesture per step: finer steps would only cost time
  const tick = Math.min(MAX_TICK_SECONDS, 1 / options.strikesPerSecond);
  let strikes = 0;
  const sampleEvery = Math.max(MIN_SAMPLE_SECONDS, duration / MAX_SAMPLES);
  const sessionSeconds = options.sessionMinutes > 0 ? options.sessionMinutes * 60 : Infinity;
  const patience = options.prestigePatience * 60;
  const reached = new Set<string>();
  let t = 0;
  let away = 0;
  let cycleStart = 0;
  let lastWaveAt = 0;
  let prestigeAfter = 0;
  let nextChoice = CHOICE_SECONDS;
  let nextWaveChoice = WAVE_CHOICE_SECONDS;
  let sessions = 1;
  let sessionStart = 0;
  let done = false;
  const now = (): Moment => ({ t, clock: t + away });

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
  const record = () => {
    for (const event of events) {
      if (event.kind === 'wave_unlock') {
        lastWaveAt = t;
        add(waveStep(event.wave));
      } else if ('id' in event && 'level' in event) {
        const step = purchaseStep(event.kind, event.id, event.level);
        if (step) add(step);
      }
    }
    events.length = 0;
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
  const checkpoint = () => checkpoints.push(makeCheckpoint(state, now(), best, allows, ledger));

  const goTo = ({ wave, advance }: WaveChoice) => {
    goToWave(state, wave, rng);
    state.autoAdvanceWave = advance;
  };
  const chooseWave = () => {
    goTo(pickActiveWave(state, options.strikesPerSecond, t - lastWaveAt));
    nextWaveChoice = t + WAVE_CHOICE_SECONDS;
  };

  const fightBoss = () => {
    const plan = planBossFight(state, options.bossStyle);
    if (!plan) return;
    const id = getActiveBossId(state);
    watcher.onBoss?.('before', id, state, now());
    if (plan === 'blade') activateItem(state, 'wide_scythe', events);
    t += getBossFightSeconds(id); // The field waits during the fight
    if (!recordBossVictory(state, id, events, rng)) return;
    recordBossStars(state, id, Math.max(1, getStarsInReach(state, id, options.bossStyle)), events);
    add(bossStep(id));
    watcher.onBoss?.('after', id, state, now());
    spendAmber(state, events, allows); // A tier may have opened
    chooseWave();
  };

  /** Goes back to beaten bosses for the stars left behind. */
  const collectStars = () => {
    let fights = 0;
    for (const id of BOSS_ORDER) {
      if (fights >= STAR_FIGHTS || !isBossDefeated(state, id)) return;
      if (!recordBossStars(state, id, getStarsInReach(state, id, options.bossStyle), events)) continue;
      t += getBossFightSeconds(id);
      fights += 1;
    }
  };

  /** Amber per minute if the player stopped the cycle now. */
  const watchAmber = () => {
    const seconds = t - cycleStart;
    if (seconds < 60 || !isPrestigeUnlocked(state)) return;
    const perMinute = (getPendingAmber(state) * 60) / seconds;
    if (perMinute > bestRate.perMinute) bestRate = { seconds, perMinute };
  };

  const prestige = () => {
    if (t < prestigeAfter || t - cycleStart < PRESTIGE_MIN_CYCLE_SECONDS) return;
    if (!isPrestigeWorthIt(state, t - lastWaveAt, patience, allows)) return;
    cashIn(state, events, allows);
    const wave = state.maxWaveUnlocked;
    // Gold, goods, Amber and Pearls outlive the Prestige: only what drops was lost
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
    spendAmber(state, events, allows);
    chooseWave();
  };

  const leave = () => {
    checkpoint();
    const next = getSessionStart(sessions, options.sessionMinutes, options.sessionsPerDay);
    const absence = Math.max(0, next - (t + away));
    const highest = state.maxWaveUnlocked;
    goTo(pickAwayWave(state, sessions, absence));
    const before = getEarned(state);
    const built = new Map(VILLAGE_BUILDING_ORDER.map((id) => [id, getVillageLevel(state, id)]));
    spendAbsence(state, absence, rng);
    const after = getEarned(state);
    ledger.away = mapAmounts(ledger.away, (n, id) => n + after[id] - before[id]);
    away += absence;
    for (let wave = highest + 1; wave <= state.maxWaveUnlocked; wave++) {
      lastWaveAt = t;
      add(waveStep(wave));
    }
    for (const [id, before] of built) {
      const level = getVillageLevel(state, id);
      const step = level > before ? purchaseStep('village_build', id, level) : null;
      if (step) add(step);
    }
    chooseWave();
    if (sessions % STAR_SESSIONS === 0) collectStars();
    sessions += 1;
    sessionStart = t;
    // Time to put the harvest of the absence to use before giving up on this cycle
    prestigeAfter = t + RETURN_GRACE_SECONDS;
    watcher.onSession?.(state, now());
  };

  sample();
  checkpoint();
  while (t < duration && !done) {
    t += tick;
    stepSimulation(state, tick, events, rng);
    strikes += tick * options.strikesPerSecond;
    for (; strikes >= 0.999; strikes -= 1) touchField(state, events, rng);

    if (t >= nextChoice) {
      nextChoice = t + CHOICE_SECONDS;
      useSatchel(state, events);
      runMill(state, t - cycleStart, events, allows);
      sellSpareCrops(state, events, allows);
      shopAtBarn(state, events, rng, allows);
      shopAtMarket(state, events, allows);
      shopAtHive(state, events, allows);
      shopAtBench(state, events, allows);
      shopWithPearls(state, events, rng, allows);
      learnTalents(state, events, allows);
      gildPlots(state);
      buildVillage(state, events, allows);
      fightBoss();
      watchAmber();
      prestige();
      if (t >= nextWaveChoice) chooseWave();
      if (t - sessionStart >= sessionSeconds) {
        record();
        leave();
      }
      if (t - samples[samples.length - 1].t >= sampleEvery) sample();
      if (sessionSeconds === Infinity && t - (checkpoints.at(-1)?.t ?? 0) >= CHECKPOINT_SECONDS) checkpoint();
    }
    record();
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
