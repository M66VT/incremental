import { describe, expect, it } from 'vitest';
import { MAX_WAVE, MILL_UPGRADES, PRESTIGE_UPGRADES, UPGRADES } from './config';
import { deserializeState, serializeState } from './save';
import {
  catchButterfly,
  createInitialState,
  getButterflyChance,
  getButterflyStockCapacity,
  getWaitingButterflyCount,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
  maybeSpawnButterfly,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
} from './simulation';

function hiveState() {
  const state = createInitialState();
  state.defeatedBosses = ['amber_marmot', 'orchard_boar', 'copper_fox', 'golden_crow'];
  state.bees.reaper = { unlocked: true, deployed: true };
  state.beeUpgrades = { ...state.beeUpgrades, bee_damage: 9, bee_speed: 9 };
  state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
  return state;
}

describe('Lifetime counters', () => {
  it('counts strikes, harvests and giants', () => {
    const state = createInitialState();
    const plot = state.plots.find((p) => p.unlocked)!;
    Object.assign(plot, { stage: 'mature', giant: true, hp: 1 });
    expect(strikePlot(state, plot.index)).toBe(true);
    expect(state.lifetime).toMatchObject({ strikes: 1, harvests: 1, giants: 1, crits: 0 });
  });

  it('counts butterflies seen and caught', () => {
    const state = hiveState();
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(true);
    expect(state.lifetime).toMatchObject({ butterfliesSeen: 1, butterfliesCaught: 0 });
    catchButterfly(state, state.butterflies[0]);
    expect(state.lifetime.butterfliesCaught).toBe(1);
  });

  it('keeps butterflies up to the capacity while away and counts only those', () => {
    const state = hiveState();
    simulateOfflineProgress(state, 3600, () => 0.001);
    expect(getWaitingButterflyCount(state)).toBe(1);
    expect(state.lifetime.harvests).toBe(state.totalReaped);
    expect(state.lifetime.offlineSeconds).toBe(3600);

    state.millUpgrades.mill_butterfly = MILL_UPGRADES.mill_butterfly.maxLevel;
    expect(getButterflyStockCapacity(state)).toBe(5);
    const summary = simulateOfflineProgress(state, 3600, () => 0.001);
    expect(summary!.butterfliesWaiting).toBe(5);
    expect(state.lifetime.butterfliesSeen).toBe(5);
    // All on the field at once, far enough apart to be tapped one by one
    expect(new Set(state.butterflies.map((b) => b.x.toFixed(2))).size).toBe(5);
  });

  it('leaves waiting butterflies on the field, across a reload, until caught', () => {
    const away = hiveState();
    away.millUpgrades.mill_butterfly = 2;
    simulateOfflineProgress(away, 3600, () => 0.001);
    const state = deserializeState(serializeState(away))!;
    for (let i = 0; i < 1200; i++) stepSimulation(state, 0.1, [], () => 0.9);
    expect(state.butterflies).toHaveLength(3);
    for (const b of state.butterflies) {
      expect(b.x).toBeGreaterThan(0.1);
      expect(b.x).toBeLessThan(0.9);
    }

    // They do not stop another one from passing by
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(true);
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(false);

    const second = state.butterflies[1];
    const before = state.itemStock[second.rewardItem];
    expect(catchButterfly(state, second)).toBe(second.rewardItem);
    expect(state.itemStock[second.rewardItem]).toBe(before + 1);
    expect(catchButterfly(state, second)).toBeNull();
    expect(getWaitingButterflyCount(state)).toBe(2);
  });

  it('keeps the butterfly that was passing by when the player left', () => {
    const state = hiveState();
    state.bees.reaper.deployed = false;
    maybeSpawnButterfly(state, [], () => 0);
    expect(deserializeState(serializeState(state))!.butterflies[0].waiting).toBe(true);
    simulateOfflineProgress(state, 3600, () => 0.9);
    expect(getWaitingButterflyCount(state)).toBe(1);
    expect(state.lifetime.butterfliesSeen).toBe(1);
  });

  it('raises the butterfly chance from 0.5% to 3% (Bench) then 5% (Prestige)', () => {
    const state = createInitialState();
    state.runLevel = 10;
    expect(isBenchUpgradeRevealed(state, 'butterfly_chance')).toBe(false);
    expect(getButterflyChance(state)).toBe(0.005);
    state.defeatedBosses = ['amber_marmot', 'orchard_boar', 'copper_fox'];
    expect(isBenchUpgradeUnlocked(state, 'butterfly_chance')).toBe(true);
    state.upgrades.butterfly_chance = UPGRADES.butterfly_chance.maxLevel;
    expect(getButterflyChance(state)).toBe(0.03);
    // Announced with Palier 2, which is still closed
    expect(isPrestigeUpgradeUnlocked(state, 'prestige_butterfly')).toBe(false);
    state.prestigeUpgrades.prestige_butterfly = PRESTIGE_UPGRADES.prestige_butterfly.maxLevel;
    expect(getButterflyChance(state)).toBe(0.05);
  });

  it('releases a butterfly from a harvested crop, on the last wave too', () => {
    const state = hiveState();
    state.currentWave = MAX_WAVE;
    state.maxWaveUnlocked = MAX_WAVE;
    const plot = state.plots.find((p) => p.unlocked)!;
    Object.assign(plot, { stage: 'mature', hp: 1 });
    strikePlot(state, plot.index, 1, 0, [], () => 0.004);
    expect(state.butterflies).toHaveLength(1);
  });
});
