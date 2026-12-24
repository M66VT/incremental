import { describe, expect, it } from 'vitest';
import { FAIRS, GOODS, MAX_WAVE, getWaveStats } from './config';
import {
  buyBenchUpgrade,
  createInitialState,
  getCurrentSeason,
  getMillQueueCap,
  goToWave,
  interactTile,
  isAbundantWave,
  simulateOffline,
} from './simulation';

describe('Mill Harvest multi-day balancing & wave floors', () => {
  it('prevents rushing from Wave 1 to Wave 11 in 10 clicks (requires ~300 total harvests across Waves 1-10)', () => {
    let totalToReachWall11 = 0;
    for (let w = 1; w <= 10; w++) {
      totalToReachWall11 += getWaveStats(w).harvestsToUnlockNext;
    }
    expect(totalToReachWall11).toBeGreaterThanOrEqual(250);
    expect(totalToReachWall11).toBeLessThanOrEqual(420);

    // Wave 10 is Abundant x2, Wave 11 switches to Summer (Apples)
    const state = createInitialState(0);
    state.currentRun.maxWaveUnlocked = 11;
    goToWave(state, 10);
    expect(isAbundantWave(state.currentRun)).toBe(true);
    expect(getCurrentSeason(state.currentRun)).toBe('spring');

    const tile10 = state.currentRun.tiles.find((t) => !t.locked)!;
    tile10.stage = 'mature';
    tile10.hp = 1;
    const ev = interactTile(state, tile10.index, [], () => 0.99);
    const harvestEv = ev.find((e) => e.kind === 'harvest');
    expect(harvestEv && harvestEv.kind === 'harvest' && harvestEv.abundant).toBe(true);

    goToWave(state, 11);
    expect(getCurrentSeason(state.currentRun)).toBe('summer');
    expect(state.currentRun.maxWaveUnlocked).toBeLessThanOrEqual(MAX_WAVE);
  });

  it('keeps Day-1 2h offline bee gain healthy on Wheat waves', () => {
    const state = createInitialState(0);
    state.currentRun.coins = 500;
    buyBenchUpgrade(state, 'plot_size'); // 2 tiles
    buyBenchUpgrade(state, 'plot_size'); // 4 tiles
    buyBenchUpgrade(state, 'scythe'); // power 2
    buyBenchUpgrade(state, 'season_bees'); // 1 bee

    const report = simulateOffline(state, 2 * 3600);
    const wheatGained = report.cropsGained.wheat ?? 0;

    expect(wheatGained).toBeGreaterThanOrEqual(140);
    expect(wheatGained).toBeLessThanOrEqual(360);
  });

  it('paces mill queues & Fairs across genuine multi-hour / multi-day progression', () => {
    const state = createInitialState(0);
    const baseFlourQueueMinutes = (getMillQueueCap(state.currentRun) * GOODS.flour.craftSeconds) / 60;
    expect(baseFlourQueueMinutes).toBe(15);

    const fair1Minutes = (FAIRS.fair_wheat.requirements[0].amount * GOODS.flour.craftSeconds) / 60;
    expect(fair1Minutes).toBeGreaterThanOrEqual(30);
    expect(fair1Minutes).toBeLessThanOrEqual(60);

    const fair3Minutes =
      (24 * GOODS.bread.craftSeconds +
        24 * GOODS.bread.inputAmount * GOODS.flour.craftSeconds +
        35 * GOODS.cider.craftSeconds +
        18 * GOODS.jam.craftSeconds) /
      60;
    expect(fair3Minutes).toBeGreaterThanOrEqual(360);
  });
});
