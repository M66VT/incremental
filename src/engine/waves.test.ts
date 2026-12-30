import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  BOSS_ORDER,
  CROP_ORDER,
  CROPS,
  MAX_WAVE,
  REPLANT_GROWTH_FRACTION,
  RUSH_MARGIN,
  TRANSITION_CROP_WAVE_YIELD,
  WAVES,
  getWaveBoss,
  getWaveConfig,
  getWaveCropShare,
  getWaveCrops,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  createInitialState,
  getBlockingBoss,
  getCropWaveBaseYield,
  getUnlockedPlotCount,
  getWaveQuota,
  goToWave,
  isCropRevealed,
  isRushWave,
  recordBossVictory,
  strikePlot,
  toggleAutoAdvanceWave,
} from './simulation';
import { rollWaveCrop } from './simulation/state';
import { openPlots, ripen, stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

const LATER_CROPS = CROP_ORDER.slice(1);

/** Every Boss before this wave is beaten, not the one that stands on it. */
function atWave(wave: number): GameState {
  const before = BOSS_ORDER.filter((id) => BOSSES[id].wave < wave);
  const state = stateAfter(before[before.length - 1]);
  state.maxWaveUnlocked = wave;
  state.bestWave = wave;
  goToWave(state, wave, () => 0.99);
  return state;
}

function reapOne(state: GameState, events: FieldEvent[] = []): void {
  const [index] = openPlots(state);
  ripen(state, index);
  strikePlot(state, index, 1, 0, events, () => 0.99);
}

describe('Wave table', () => {
  it('has a hundred waves, tougher and tougher, and only the last one asks for nothing', () => {
    expect(MAX_WAVE).toBe(100);
    expect(WAVES).toHaveLength(MAX_WAVE);
    for (const [i, cfg] of WAVES.entries()) {
      expect(cfg.wave).toBe(i + 1);
      const total = Object.values(cfg.mix).reduce((sum, share) => sum + share, 0);
      expect(total).toBeCloseTo(1, 6);
      expect(Number.isFinite(cfg.baseHp)).toBe(true);
      if (i > 0) expect(cfg.baseHp).toBeGreaterThan(WAVES[i - 1].baseHp);
      expect(cfg.quota > 0).toBe(cfg.wave < MAX_WAVE);
      expect(Number.isInteger(cfg.quota)).toBe(true);
      expect(cfg.zoneName).not.toBe('');
    }
  });

  it.each(LATER_CROPS)('announces %s two waves ahead, then makes it the main crop', (crop) => {
    const { startWave } = CROPS[crop];
    const previous = CROP_ORDER[CROP_ORDER.indexOf(crop) - 1];
    expect(getWaveCropShare(startWave - 3, crop)).toBe(0);
    let share = 0;
    for (let wave = startWave - 2; wave <= startWave + 1; wave++) {
      expect(getWaveCrops(wave)).toEqual([previous, crop]);
      expect(getWaveCropShare(wave, crop)).toBeGreaterThan(share);
      share = getWaveCropShare(wave, crop);
    }
    expect(getWaveCropShare(startWave - 1, crop)).toBeLessThan(0.5);
    expect(getWaveCropShare(startWave, crop)).toBeGreaterThan(0.5);
    expect(getWaveCrops(startWave + 2)).toEqual([crop]);
  });

  it('gives each crop a yield that starts from 1 and never drops', () => {
    for (const crop of CROP_ORDER) {
      const { startWave } = CROPS[crop];
      expect(getCropWaveBaseYield(crop, startWave)).toBe(1);
      if (startWave > 1) expect(getCropWaveBaseYield(crop, startWave - 1)).toBe(TRANSITION_CROP_WAVE_YIELD);
      for (let wave = startWave + 1; wave <= MAX_WAVE; wave++) {
        expect(getCropWaveBaseYield(crop, wave)).toBeGreaterThan(getCropWaveBaseYield(crop, wave - 1));
      }
    }
  });

  it('rolls crops by their share and always plants the newest one', () => {
    const wave = CROPS.berry.startWave - 2;
    expect(rollWaveCrop(wave, () => 0)).toBe('berry');
    expect(rollWaveCrop(wave, () => getWaveCropShare(wave, 'berry'))).toBe('apple');
    const state = atWave(wave); // Dice that never give a Berry
    expect(state.plots.some((p) => p.unlocked && p.crop === 'berry')).toBe(true);
  });
});

describe('Wave progress', () => {
  it('opens the next wave once the quota is met', () => {
    const state = atWave(1);
    const { quota } = getWaveConfig(1);
    for (let i = 0; i < quota - 1; i++) reapOne(state);
    expect(state).toMatchObject({ maxWaveUnlocked: 1, waveProgress: quota - 1 });
    const events: FieldEvent[] = [];
    reapOne(state, events);
    expect(state).toMatchObject({ currentWave: 2, maxWaveUnlocked: 2, bestWave: 2, waveProgress: 0 });
    expect(events).toContainEqual({ kind: 'wave_unlock', wave: 2 });
  });

  it('stays on the chosen wave when the player went back, without progress', () => {
    const state = atWave(5);
    expect(goToWave(state, 2, () => 0.5)).toBe(true);
    expect(state.autoAdvanceWave).toBe(false);
    for (const plot of state.plots.filter((p) => p.unlocked)) {
      expect(plot.stage).toBe('growing');
      expect(plot.growth / plot.maxGrowth).toBeCloseTo(REPLANT_GROWTH_FRACTION, 6);
    }
    reapOne(state);
    expect(state.waveProgress).toBe(0);
    expect(goToWave(state, 99, () => 0.5)).toBe(true);
    expect(state.currentWave).toBe(5);
    expect(state.autoAdvanceWave).toBe(true);
    toggleAutoAdvanceWave(state);
    expect(state.autoAdvanceWave).toBe(false);
  });

  it('never goes past the last wave', () => {
    const state = atWave(MAX_WAVE);
    for (let i = 0; i < 5; i++) reapOne(state);
    expect(state).toMatchObject({ maxWaveUnlocked: MAX_WAVE, currentWave: MAX_WAVE, waveProgress: 0 });
  });

  it.each(BOSS_ORDER.filter((id) => BOSSES[id].wave < MAX_WAVE))('is held by %s until beaten', (boss) => {
    const { wave } = BOSSES[boss];
    const state = atWave(wave);
    const quota = getWaveQuota(state, wave);
    expect(getBlockingBoss(state)).toBe(boss);
    for (let i = 0; i < quota + 5; i++) reapOne(state);
    expect(state).toMatchObject({ maxWaveUnlocked: wave, currentWave: wave, waveProgress: quota });

    expect(recordBossVictory(state, boss)).toBe(true);
    expect(getBlockingBoss(state)).toBe(getWaveBoss(wave + 1)); // The first Bosses stand one wave apart
    expect(state).toMatchObject({ maxWaveUnlocked: wave + 1, currentWave: wave + 1, waveProgress: 0 });
  });

  it('still asks for the quota when the Boss falls first', () => {
    const { wave } = BOSSES.amber_marmot;
    const state = atWave(wave);
    recordBossVictory(state, 'amber_marmot');
    reapOne(state);
    expect(state).toMatchObject({ maxWaveUnlocked: wave, waveProgress: 1 });
  });
});

describe('Rush through known waves', () => {
  it('covers the waves far enough below the record, for one clearing of the field', () => {
    const state = atWave(40);
    const lastRush = 40 - RUSH_MARGIN;
    expect(isRushWave(state, lastRush)).toBe(true);
    expect(isRushWave(state, lastRush + 1)).toBe(false);
    expect(getWaveQuota(state, lastRush)).toBe(getUnlockedPlotCount(state));
    expect(getWaveQuota(state, lastRush + 1)).toBe(getWaveConfig(lastRush + 1).quota);
    // A new game never rushes
    expect(isRushWave(createInitialState(), 1)).toBe(false);
  });

  it('brings each known wave up ripe, then grows normally', () => {
    const state = atWave(8);
    state.maxWaveUnlocked = 1;
    goToWave(state, 1);
    state.autoAdvanceWave = true;
    for (let wave = 1; wave < 8 - RUSH_MARGIN; wave++) {
      expect(state.currentWave).toBe(wave);
      for (const index of openPlots(state)) {
        ripen(state, index);
        strikePlot(state, index, 1, 0, [], () => 0.5);
      }
      const ripe = state.plots.filter((p) => p.unlocked).every((p) => p.stage === 'mature');
      expect(ripe).toBe(true);
    }
    for (const index of openPlots(state)) {
      ripen(state, index);
      strikePlot(state, index, 1, 0, [], () => 0.5);
    }
    expect(state.currentWave).toBe(8 - RUSH_MARGIN + 1);
    expect(state.plots.some((p) => p.unlocked && p.stage === 'mature')).toBe(false);
    expect(state.bestWave).toBe(8);
  });
});

describe('Later crops', () => {
  it('stay hidden until a wave grows them', () => {
    expect(isCropRevealed(atWave(CROPS.lotus.startWave - 3), 'lotus')).toBe(false);
    expect(isCropRevealed(atWave(CROPS.lotus.startWave - 2), 'lotus')).toBe(true);
  });

  it.each(CROP_ORDER)('are kept by the save: %s', (crop) => {
    const state = atWave(CROPS[crop].startWave);
    state.crops[crop] = 12;
    state.totalCrops[crop] = 30;
    const loaded = deserializeState(serializeState(state))!;
    expect(loaded.maxWaveUnlocked).toBe(state.maxWaveUnlocked);
    expect(loaded.crops[crop]).toBe(12);
    expect(loaded.totalCrops[crop]).toBe(30);
    expect(loaded.plots).toEqual(state.plots);
  });
});
