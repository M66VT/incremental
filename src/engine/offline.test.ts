import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, OFFLINE_MAX_SECONDS } from './config';
import { createInitialState, simulateOfflineProgress, stepSimulation } from './simulation';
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
  state.bees.reaper = { unlocked: true, level: 10, xp: 0, deployed: true };
  state.upgrades.scythe_damage = 20;
  state.maxWaveUnlocked = 6;
  state.currentWave = 6;
  state.autoAdvanceWave = false;
  state.millUpgrades.mill_speed = 8;
  state.millActive = { flour: flourActive, bread: flourActive };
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
        expect(offline.crops.wheat).toBe(wheat + summary.cropsGained.wheat - summary.wheatMilled);
        expect(summary.wheatMilled > 0).toBe(flourActive);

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
