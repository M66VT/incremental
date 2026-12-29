import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, OFFLINE_MAX_SECONDS } from './config';
import {
  createInitialState,
  maybeSpawnButterfly,
  simulateOfflineProgress,
  stepSimulation,
} from './simulation';
import type { GameState } from './types';

/** Deterministic LCG so the offline run and its reference consume identical rolls. */
function createRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBeeAndMillState(rng: () => number, wheat: number, flourActive: boolean): GameState {
  const state = createInitialState(rng);
  state.defeatedBosses = [...BOSS_ORDER];
  state.bees.reaper = { unlocked: true, deployed: true };
  state.beeUpgrades = { ...state.beeUpgrades, bee_damage: 9, bee_speed: 9 };
  state.upgrades.scythe_damage = 6;
  state.maxWaveUnlocked = 6;
  state.currentWave = 6;
  state.autoAdvanceWave = false;
  state.millUpgrades.mill_speed = 8;
  state.millActive = { flour: flourActive, bread: flourActive, compote: flourActive, tart: flourActive, turnover: false };
  state.crops.wheat = wheat;
  return state;
}

describe('Long offline sessions with Bee + Mill', () => {
  for (const flourActive of [false, true]) {
    for (const wheat of [0, 20_000, 100_000]) {
      it(`matches live play over 8h (wheat=${wheat}, mill=${flourActive})`, () => {
        const offlineRng = createRng(7);
        const offline = createBeeAndMillState(offlineRng, wheat, flourActive);
        const summary = simulateOfflineProgress(offline, OFFLINE_MAX_SECONDS, offlineRng);

        expect(summary).not.toBeNull();
        if (!summary) return;
        expect(offline.crops.wheat).toBe(wheat + summary.cropsGained.wheat - summary.cropsMilled.wheat);
        expect(summary.cropsMilled.wheat > 0).toBe(flourActive);

        const liveRng = createRng(7);
        const live = createBeeAndMillState(liveRng, wheat, flourActive);
        for (let t = 0; t < OFFLINE_MAX_SECONDS; t++) stepSimulation(live, 1, [], liveRng);

        expect(offline.crops.wheat).toBeGreaterThanOrEqual(0);
        expect(offline.crops).toEqual(live.crops);
        expect(offline.runCropsHarvested).toEqual(live.runCropsHarvested);
        expect(offline.totalCrops).toEqual(live.totalCrops);
        expect(offline.millGoods).toEqual(live.millGoods);
        expect(offline.bees).toEqual(live.bees);
        expect(offline.runLevel).toBe(live.runLevel);
        expect(summary?.reapedCount).toBe(live.totalReaped);
      });
    }
  }
});

describe('Active items while away', () => {
  function reapedWhileAway(itemSeconds: number, awaySeconds: number) {
    const rng = createRng(7);
    const state = createBeeAndMillState(rng, 0, false);
    state.itemActiveTimers.sun_hourglass = itemSeconds;
    state.itemActiveTimers.wide_scythe = itemSeconds;
    simulateOfflineProgress(state, awaySeconds, rng);
    return { state, reaped: state.totalReaped };
  }

  it('work until they run out, even when that happens before the player is back', () => {
    const without = reapedWhileAway(0, 3600);
    const short = reapedWhileAway(300, 3600);
    const long = reapedWhileAway(600, 3600);
    expect(short.reaped).toBeGreaterThan(without.reaped);
    expect(long.reaped).toBeGreaterThan(short.reaped);
    expect(short.state.itemActiveTimers.sun_hourglass).toBe(0);
    expect(reapedWhileAway(600, 120).state.itemActiveTimers.sun_hourglass).toBe(480);
  });

  it('speed up growth without the Bee too', () => {
    const grow = (itemSeconds: number) => {
      const state = createInitialState(() => 0.5);
      state.defeatedBosses = ['amber_marmot'];
      state.plots[12].stage = 'growing';
      state.plots[12].growth = 0;
      state.itemActiveTimers.sun_hourglass = itemSeconds;
      simulateOfflineProgress(state, 3, () => 0.5);
      return state.plots[12].growth;
    };
    expect(grow(0)).toBeCloseTo(3);
    expect(grow(2)).toBeCloseTo(7); // 2s at x3, then 1s at normal speed
  });
});

describe('Absences under a minute', () => {
  it('count without a recap, and leave the passing Butterfly in flight', () => {
    const rng = createRng(7);
    const state = createBeeAndMillState(rng, 0, false);
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(true);
    const before = { ...state.butterflies[0] };
    expect(simulateOfflineProgress(state, 45, rng)).toBeNull();
    expect(state.totalReaped).toBeGreaterThan(0);
    expect(state.pearlTimer).toBe(45);
    expect(state.lifetime.offlineSeconds).toBe(45);
    expect(state.butterflies).toEqual([before]);
  });
});
