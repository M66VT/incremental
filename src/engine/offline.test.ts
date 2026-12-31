import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  CROPS,
  MILL_GOOD_ORDER,
  OFFLINE_MAX_SECONDS,
  OFFLINE_REPORT_MIN_SECONDS,
  PRESTIGE_UPGRADES,
  UPGRADES,
} from './config';
import {
  createInitialState,
  getWaveQuota,
  goToWave,
  maybeSpawnButterfly,
  simulateOfflineProgress,
  stepSimulation,
} from './simulation';
import { createRng, openPlots, stateAfter } from './testStates';
import type { GameState } from './types';

/** Four bees, golden plots and a running Mill, on a field they can clear. */
function workshop(rng: () => number, wheat: number, milling: boolean): GameState {
  const state = stateAfter('cursed_scarecrow');
  // Butterflies pass by or wait depending on whether the player is there, which shifts the dice
  state.defeatedBosses = state.defeatedBosses.filter((id) => id !== 'copper_fox');
  state.butterflies = [];
  state.beeUpgrades = { ...state.beeUpgrades, bee_damage: 9, bee_speed: 9, waterer_speed: 5, gleaner_share: 3 };
  state.upgrades.scythe_damage = 20;
  state.upgrades.giant_chance = 10;
  state.prestigeUpgrades.prestige_golden = PRESTIGE_UPGRADES.prestige_golden.maxLevel;
  state.goldenPlots = openPlots(state).slice(0, 2);
  state.maxWaveUnlocked = CROPS.apple.startWave;
  state.waveProgress = 0;
  goToWave(state, CROPS.apple.startWave, rng);
  state.autoAdvanceWave = false;
  state.millUpgrades.mill_speed = 8;
  for (const id of MILL_GOOD_ORDER) state.millActive[id] = milling;
  state.crops.wheat = wheat;
  return state;
}

describe('Offline = live', () => {
  for (const milling of [false, true]) {
    for (const wheat of [0, 100_000]) {
      it(`gives the same 8 hours (wheat=${wheat}, mill=${milling})`, () => {
        const offlineRng = createRng(7);
        const offline = workshop(offlineRng, wheat, milling);
        const owned = { ...offline.crops };
        const summary = simulateOfflineProgress(offline, OFFLINE_MAX_SECONDS, offlineRng)!;

        const liveRng = createRng(7);
        const live = workshop(liveRng, wheat, milling);
        const reaped = live.totalReaped;
        for (let t = 0; t < OFFLINE_MAX_SECONDS; t++) stepSimulation(live, 1, [], liveRng);

        for (const key of [
          'crops', 'totalCrops', 'millGoods', 'runLevel', 'runXp', 'maxWaveUnlocked', 'waveProgress',
          'plots', 'totalReaped', 'pearlCharges', 'frenzyCharge', 'harvestCombo',
        ] as const) {
          expect(offline[key], key).toEqual(live[key]);
        }
        expect(offline.lifetime.goldens).toBe(live.lifetime.goldens);
        expect(live.lifetime.goldens).toBeGreaterThan(0);
        expect(summary.reapedCount).toBe(live.totalReaped - reaped);
        expect(summary.cropsMilled.wheat > 0).toBe(milling);
        // The Gleaner brought Wheat even when only Apples were ripe
        expect(summary.cropsGained.wheat).toBeGreaterThan(0);
        const wheatLeft = owned.wheat + summary.cropsGained.wheat - summary.cropsMilled.wheat;
        expect(offline.crops.wheat / wheatLeft).toBeCloseTo(1, 6);
      });
    }
  }

  it('leaves the combo and the Frenzy to the player', () => {
    const state = workshop(createRng(3), 0, false);
    state.frenzyCharge = 5;
    state.harvestCombo = 9;
    state.harvestComboTimer = 1;
    state.frenzyTimer = 4;
    simulateOfflineProgress(state, 3600, createRng(3));
    expect(state.totalReaped).toBeGreaterThan(0);
    expect(state).toMatchObject({ frenzyCharge: 5, harvestCombo: 0, frenzyTimer: 0 });
    expect(state.lifetime.frenzies).toBe(0);
  });

  it('stops in front of a Boss, with the quota filled', () => {
    const { wave } = BOSSES.pond_toad;
    const state = stateAfter('bramble_hedgehog');
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    state.maxWaveUnlocked = state.bestWave = wave;
    goToWave(state, wave);
    const report = simulateOfflineProgress(state, OFFLINE_MAX_SECONDS, createRng(5))!;
    expect(report).toMatchObject({ endWave: wave, wavesUnlocked: 0 });
    expect(state.waveProgress).toBe(getWaveQuota(state, wave));
  });
});

describe('Offline mode', () => {
  it('opens with the Marmot', () => {
    const state = createInitialState(() => 0.5);
    const before = structuredClone(state);
    expect(simulateOfflineProgress(state, 3600, () => 0.5)).toBeNull();
    expect(state).toEqual(before);
    expect(simulateOfflineProgress(stateAfter('amber_marmot'), 3600)).not.toBeNull();
  });

  it('grows crops without cutting them while the Bee rests', () => {
    const state = stateAfter('amber_marmot');
    state.bees.reaper.deployed = false;
    Object.assign(state.plots[12], { stage: 'growing', growth: 0 });
    const report = simulateOfflineProgress(state, 3600, () => 0.5)!;
    expect(report).toMatchObject({ plotsBloomed: 1, reapedCount: 0, beeActive: false, xpGained: 0 });
    expect(state.plots[12].stage).toBe('mature');
  });

  it('counts at most the longest absence, and refuses absurd ones', () => {
    const state = stateAfter('amber_marmot');
    expect(simulateOfflineProgress(state, OFFLINE_MAX_SECONDS * 3)).toMatchObject({
      simulatedSeconds: OFFLINE_MAX_SECONDS,
      wasCapped: true,
    });
    for (const elapsed of [NaN, Infinity, -10, 0]) expect(simulateOfflineProgress(state, elapsed)).toBeNull();
  });

  it('counts short absences without a recap, and leaves the passing Butterfly in flight', () => {
    const state = stateAfter('golden_crow');
    state.butterflies = [];
    state.pearlCharges = 0;
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(true);
    const before = structuredClone(state.butterflies);
    const seconds = OFFLINE_REPORT_MIN_SECONDS - 1;
    expect(simulateOfflineProgress(state, seconds, () => 0.99)).toBeNull();
    expect(state.pearlTimer).toBe(seconds);
    expect(state.lifetime.offlineSeconds).toBe(seconds);
    expect(state.butterflies).toEqual(before);
    expect(simulateOfflineProgress(state, OFFLINE_REPORT_MIN_SECONDS, () => 0.99)).not.toBeNull();
  });
});

describe('Active items while away', () => {
  it('work until they run out, even when that happens before the player is back', () => {
    const reapedWhileAway = (itemSeconds: number, awaySeconds: number) => {
      const rng = createRng(7);
      const state = workshop(rng, 0, false);
      state.itemActiveTimers.sun_hourglass = itemSeconds;
      state.itemActiveTimers.wide_scythe = itemSeconds;
      simulateOfflineProgress(state, awaySeconds, rng);
      return { left: state.itemActiveTimers.sun_hourglass, reaped: state.totalReaped };
    };
    const none = reapedWhileAway(0, 3600);
    const short = reapedWhileAway(300, 3600);
    const long = reapedWhileAway(600, 3600);
    expect(short.reaped).toBeGreaterThan(none.reaped);
    expect(long.reaped).toBeGreaterThan(short.reaped);
    expect(short.left).toBe(0);
    expect(reapedWhileAway(600, 120).left).toBe(480);
  });
});
