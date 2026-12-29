import { describe, expect, it } from 'vitest';
import { CROPS, MAX_WAVE, WAVES, getWaveConfig, getWaveCrops, getWaveCropShare } from './config';
import { deserializeState, serializeState } from './save';
import {
  createInitialState,
  getCropWaveBaseYield,
  getPendingAmber,
  goToWave,
  isCropRevealed,
  strikePlot,
} from './simulation';
import { rollWaveCrop } from './simulation/state';
import type { GameState } from './types';

function atWave(wave: number): GameState {
  const state = createInitialState(() => 0.5);
  state.prestigeUpgrades.extra_plot = 4;
  state.maxWaveUnlocked = wave;
  state.currentWave = 1;
  goToWave(state, wave, () => 0.99);
  return state;
}

/** Reaps one ripe plot of the current wave. */
function reapOne(state: GameState): void {
  const plot = state.plots.find((p) => p.unlocked)!;
  Object.assign(plot, { stage: 'mature', hp: 0.1 });
  strikePlot(state, plot.index, 1, 0, [], () => 0.99);
}

describe('Waves 11 to 20', () => {
  it('get tougher at every wave and only the last one closes the road', () => {
    expect(MAX_WAVE).toBe(20);
    for (const [i, cfg] of WAVES.entries()) {
      expect(cfg.wave).toBe(i + 1);
      const total = Object.values(cfg.mix).reduce((sum, share) => sum + share, 0);
      expect(total).toBeCloseTo(1, 6);
      if (i > 0) expect(cfg.baseHp).toBeGreaterThan(WAVES[i - 1].baseHp);
      expect(cfg.quota > 0).toBe(cfg.wave < MAX_WAVE);
    }
  });

  it('grow Apples alone from 11 to 17, then mix in Berries', () => {
    for (let wave = 11; wave <= 17; wave++) expect(getWaveCrops(wave)).toEqual(['apple']);
    for (let wave = 18; wave <= 20; wave++) expect(getWaveCrops(wave)).toEqual(['apple', 'berry']);
    expect(rollWaveCrop(18, () => 0)).toBe('berry');
    expect(rollWaveCrop(18, () => getWaveCropShare(18, 'berry'))).toBe('apple');
    // At least one Berry is planted, whatever the rolls
    const berry = atWave(18).plots.find((p) => p.unlocked && p.crop === 'berry');
    expect(berry?.maxHp).toBe(getWaveConfig(18).baseHp * CROPS.berry.hpMultiplier);
    expect(getCropWaveBaseYield('berry', 19)).toBe(0.5);
    expect(getCropWaveBaseYield('berry', 20)).toBe(1);
  });

  it('open one after the other from Wave 10 up to Wave 20', () => {
    const state = atWave(10);
    state.waveProgress = getWaveConfig(10).quota - 1;
    reapOne(state);
    expect(state.maxWaveUnlocked).toBe(11);
    expect(state.currentWave).toBe(11);

    const last = atWave(MAX_WAVE);
    reapOne(last);
    expect(last.maxWaveUnlocked).toBe(MAX_WAVE);
    expect(last.waveProgress).toBe(0);
  });

  it('count Berries in Amber and keep them hidden until they are reached', () => {
    const state = atWave(17);
    expect(isCropRevealed(state, 'berry')).toBe(false);
    const before = getPendingAmber(state);
    state.runCropsHarvested.berry = 1000;
    expect(getPendingAmber(state)).toBeGreaterThan(before);
    expect(isCropRevealed(atWave(18), 'berry')).toBe(true);
  });

  it('keep Berries in the save', () => {
    const state = atWave(20);
    state.crops.berry = 12;
    state.totalCrops.berry = 30;
    state.runCropsHarvested.berry = 20;
    const loaded = deserializeState(serializeState(state));
    expect(loaded?.maxWaveUnlocked).toBe(20);
    expect(loaded?.crops.berry).toBe(12);
    expect(loaded?.totalCrops.berry).toBe(30);
    expect(loaded?.runCropsHarvested.berry).toBe(20);
    expect(loaded?.plots.map((p) => p.crop)).toEqual(state.plots.map((p) => p.crop));
  });
});
