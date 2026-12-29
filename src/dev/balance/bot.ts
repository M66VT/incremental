/**
 * Simulated player: runs the real engine with a plain, repeatable way of playing.
 * It is a yardstick to compare two balances, not a forecast to the minute.
 */
import {
  BEE_UPGRADE_ORDER,
  BOSS_FAST_STRIKES_PER_SECOND,
  BOSSES,
  CROP_ORDER,
  MILL_UPGRADE_ORDER,
  PRESTIGE_UPGRADE_ORDER,
  SHOP_UPGRADE_ORDER,
  UPGRADE_ORDER,
} from '../../engine/config';
import {
  buyBeeUpgradeBulk,
  buyMillUpgrade,
  buyPrestigeUpgrade,
  buyShopUpgrade,
  buyUpgrade,
  canBuyMillUpgrade,
  canBuyUpgrade,
  canPrestige,
  claimPearls,
  createInitialState,
  getActiveBossId,
  getBeeBulkQuote,
  getBossRequiredDps,
  getEstimatedBossDps,
  getPrestigeUpgradeCost,
  getScytheDamage,
  getShopUpgradeCost,
  getUpgradeCost,
  goToWave,
  isBossDefeated,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUnlocked,
  performPrestige,
  recordBossVictory,
  sellCrop,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
  waterPlot,
} from '../../engine/simulation';
import type { FieldEvent, GameState, PlotState } from '../../engine/types';
import { getBossReadinessPct } from './bossReadiness';
import { bossStep, prestigeStep, purchaseStep, waveStep } from './steps';
import type { BotOptions, Progression, ProgressionSample, ProgressionStep } from './types';

const TICK_SECONDS = 0.1;
const SAMPLE_SECONDS = 10;
const NIGHT_SECONDS = 8 * 3600;
const PRESTIGE_STALL_SECONDS = 240; // Prestige once no new wave came for this long
const PRESTIGE_MIN_CYCLE_SECONDS = 480;
const BENCH_MILL_DELAY_SECONDS = 300; // Wheat goes to the Bench first at the start of a cycle

function makeRng(seed: number): () => number {
  let value = Math.max(1, Math.floor(seed)) % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function touchField(state: GameState, events: FieldEvent[], rng: () => number): void {
  let ripe: PlotState | null = null;
  let sprout: PlotState | null = null;
  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    if (plot.stage === 'mature' && (!ripe || plot.hp < ripe.hp)) ripe = plot;
    if (plot.stage === 'growing' && (!sprout || plot.growth < sprout.growth)) sprout = plot;
  }
  if (ripe) strikePlot(state, ripe.index, 1, 0, events, rng);
  else if (sprout) waterPlot(state, sprout.index, events, rng);
}

/** Scythe as soon as possible, the rest only while it stays cheap next to it. */
function shopAtBench(state: GameState, events: FieldEvent[]): void {
  for (;;) {
    const scythe = getUpgradeCost(state, 'scythe_damage')?.amount ?? Infinity;
    const id = UPGRADE_ORDER.find((candidate) => {
      if (!canBuyUpgrade(state, candidate)) return false;
      const cost = getUpgradeCost(state, candidate);
      return candidate === 'scythe_damage' || cost?.crop !== 'wheat' || cost.amount <= scythe / 2;
    });
    if (!id || !buyUpgrade(state, id, events)) return;
  }
}

function shopWithPearls(state: GameState, events: FieldEvent[]): void {
  if (!isShopUnlocked(state)) return;
  claimPearls(state, events);
  const price = (id: (typeof SHOP_UPGRADE_ORDER)[number]) => getShopUpgradeCost(state, id) ?? Infinity;
  const [cheapest] = [...SHOP_UPGRADE_ORDER].sort((a, b) => price(a) - price(b));
  buyShopUpgrade(state, cheapest, events);
}

function runMill(state: GameState, cycleSeconds: number, events: FieldEvent[]): void {
  if (!isMillUnlocked(state)) return;
  const { millGoods, millActive } = state;
  millActive.flour = cycleSeconds > BENCH_MILL_DELAY_SECONDS;
  millActive.compote = state.crops.apple > 0;
  // Second-step goods only take what is left once enough of the first ones is in stock
  millActive.bread = millGoods.flour > millGoods.bread;
  millActive.tart = millGoods.compote > millGoods.tart * 2;
  millActive.turnover = millGoods.compote > millGoods.turnover;
  for (const id of MILL_UPGRADE_ORDER) {
    while (canBuyMillUpgrade(state, id)) buyMillUpgrade(state, id, events);
  }
}

function spendGold(state: GameState, events: FieldEvent[]): void {
  if (!isMarketUnlocked(state)) return;
  for (const crop of CROP_ORDER) sellCrop(state, crop, Math.floor(state.crops[crop] / 2));
  for (;;) {
    const [next] = BEE_UPGRADE_ORDER.map((id) => ({ id, quote: getBeeBulkQuote(state, id, '1') }))
      .filter(({ quote }) => quote.canAfford)
      .sort((a, b) => a.quote.totalCost - b.quote.totalCost);
    if (!next || buyBeeUpgradeBulk(state, next.id, '1', events) <= 0) return;
  }
}

/** Plots first: they weigh less than their price. */
function spendAmber(state: GameState, events: FieldEvent[], rng: () => number): void {
  const weight = (id: (typeof PRESTIGE_UPGRADE_ORDER)[number]) =>
    (getPrestigeUpgradeCost(state, id) ?? Infinity) * (id.startsWith('extra_plot') ? 0.4 : 1);
  for (;;) {
    const [next] = PRESTIGE_UPGRADE_ORDER.filter((id) => isPrestigeUpgradeUnlocked(state, id)).sort(
      (a, b) => weight(a) - weight(b),
    );
    if (!next || !buyPrestigeUpgrade(state, next, events, rng)) return;
  }
}

/** Leaves the Bee on Wheat and on the latest crop in turn, on the wave that pays the most. */
function pickNightWave(state: GameState, night: number): number {
  const crop = night % 2 === 0 || state.maxWaveUnlocked < 8 ? 'wheat' : 'apple';
  let best = state.maxWaveUnlocked;
  let bestGain = -1;
  for (let wave = Math.max(1, state.maxWaveUnlocked - 6); wave <= state.maxWaveUnlocked; wave++) {
    const trial = structuredClone(state);
    goToWave(trial, wave, () => 0.5);
    trial.autoAdvanceWave = false;
    const gain = simulateOfflineProgress(trial, 900, () => 0.5)?.cropsGained[crop] ?? 0;
    if (gain > bestGain) [best, bestGain] = [wave, gain];
  }
  return best;
}

export function simulateProgression(options: BotOptions, name = 'Simulation'): Progression {
  const rng = makeRng(options.seed);
  const state = createInitialState(rng);
  const steps: ProgressionStep[] = [];
  const samples: ProgressionSample[] = [];
  const duration = options.minutes * 60;
  const reached = new Set<string>();
  let t = 0;
  let strikes = 0;
  let cycleStart = 0;
  let lastWaveAt = 0;
  let nextSecond = 1;
  let nextNight = options.sessionMinutes > 0 ? options.sessionMinutes * 60 : Infinity;
  let nights = 0;

  const add = (step: Omit<ProgressionStep, 't'>) => {
    // Waves climbed again after a Prestige are not news
    if (step.kind === 'wave' && reached.has(step.label)) return;
    reached.add(step.label);
    steps.push({ t: Math.round(t), ...step });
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

  const fightBoss = (events: FieldEvent[]) => {
    const id = getActiveBossId(state);
    if (isBossDefeated(state, id)) return;
    const pace = options.bossStyle === 'swipe' ? BOSS_FAST_STRIKES_PER_SECOND : undefined;
    if (getEstimatedBossDps(state, pace) < getBossRequiredDps(id)) return;
    t += BOSSES[id].durationSeconds; // The field waits during the fight
    if (recordBossVictory(state, id, events)) add(bossStep(id));
  };

  const prestige = (events: FieldEvent[]) => {
    const stalled = t - lastWaveAt > PRESTIGE_STALL_SECONDS;
    if (!canPrestige(state) || !stalled || t - cycleStart < PRESTIGE_MIN_CYCLE_SECONDS) return;
    spendGold(state, events);
    performPrestige(state, events, rng);
    add(prestigeStep(state.prestigeCount));
    cycleStart = t;
    lastWaveAt = t;
    spendAmber(state, events, rng);
  };

  const sleep = (events: FieldEvent[]) => {
    spendGold(state, events);
    const wave = state.currentWave;
    goToWave(state, pickNightWave(state, nights), rng);
    state.autoAdvanceWave = false;
    simulateOfflineProgress(state, NIGHT_SECONDS, rng);
    goToWave(state, Math.max(wave, state.maxWaveUnlocked), rng);
    state.autoAdvanceWave = true;
    nights += 1;
    lastWaveAt = t;
  };

  sample();
  while (t < duration) {
    t += TICK_SECONDS;
    const events: FieldEvent[] = [];
    stepSimulation(state, TICK_SECONDS, events, rng);
    strikes += TICK_SECONDS * options.strikesPerSecond;
    for (; strikes >= 1; strikes -= 1) touchField(state, events, rng);

    if (t >= nextSecond) {
      nextSecond = Math.floor(t) + 1;
      shopAtBench(state, events);
      shopWithPearls(state, events);
      runMill(state, t - cycleStart, events);
      fightBoss(events);
      prestige(events);
      if (t >= nextNight) {
        sleep(events);
        nextNight += options.sessionMinutes * 60;
      }
      if (t - samples[samples.length - 1].t >= SAMPLE_SECONDS) sample();
    }
    record(events);
  }
  return {
    name,
    duration: Math.round(t),
    steps,
    samples,
    hasPurchases: true,
    pace: options.strikesPerSecond,
  };
}
