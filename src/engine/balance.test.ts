import { describe, expect, it } from 'vitest';
import { FAIRS, FIELDS, GOODS, MAX_WAVE, getWaveStats } from './config';
import {
  buyBenchUpgrade,
  buyWorkshopUpgrade,
  createInitialState,
  getCurrentSeason,
  getMillQueueCap,
  getScythePower,
  goToWave,
  interactTile,
  isAbundantWave,
  simulateOffline,
} from './simulation';

describe('Mill Harvest non-linear biomes, Ascension & Wave 1-100 balancing', () => {
  it('uses exponentially-calibrated wave bands: 1-12 Wheat, 13-26 Apples, 27-44 Berries, 45-64 Pumpkins, 65-84 Lavender, 85-100 Starflower', () => {
    expect(FIELDS.meadow.minWave).toBe(1);
    expect(FIELDS.meadow.maxWave).toBe(12);
    expect(FIELDS.orchard.minWave).toBe(13);
    expect(FIELDS.orchard.maxWave).toBe(26);
    expect(FIELDS.apiary.minWave).toBe(27);
    expect(FIELDS.apiary.maxWave).toBe(44);
    expect(FIELDS.pumpkin_patch.minWave).toBe(45);
    expect(FIELDS.pumpkin_patch.maxWave).toBe(64);
    expect(FIELDS.lavender_hills.minWave).toBe(65);
    expect(FIELDS.lavender_hills.maxWave).toBe(84);
    expect(FIELDS.star_garden.minWave).toBe(85);
    expect(FIELDS.star_garden.maxWave).toBe(100);

    expect(getWaveStats(12).cropId).toBe('wheat');
    expect(getWaveStats(13).cropId).toBe('apple');
    expect(getWaveStats(13).isWall).toBe(true);
    expect(getWaveStats(26).cropId).toBe('apple');
    expect(getWaveStats(27).cropId).toBe('berry');
    expect(getWaveStats(45).cropId).toBe('pumpkin');
    expect(getWaveStats(65).cropId).toBe('lavender');
    expect(getWaveStats(85).cropId).toBe('starflower');

    const state = createInitialState(0);
    state.currentRun.maxWaveUnlocked = 13;
    state.allRun.highestWaveEver = 13;
    goToWave(state, 8);
    expect(isAbundantWave(state.currentRun)).toBe(true);
    expect(getCurrentSeason(state.currentRun)).toBe('spring');

    const tile8 = state.currentRun.tiles.find((t) => !t.locked)!;
    tile8.stage = 'mature';
    tile8.hp = 1;
    const ev = interactTile(state, tile8.index, [], () => 0.99);
    const harvestEv = ev.find((e) => e.kind === 'harvest');
    expect(harvestEv && harvestEv.kind === 'harvest' && harvestEv.abundant).toBe(true);

    goToWave(state, 13);
    expect(getCurrentSeason(state.currentRun)).toBe('summer');
    expect(state.currentRun.maxWaveUnlocked).toBeLessThanOrEqual(MAX_WAVE);
  });

  it('accentuates an exponential HP curve across Waves 13 -> 100 and keeps Wave 100 conquerable at endgame', () => {
    const w12 = getWaveStats(12);
    const w13 = getWaveStats(13);
    const w27 = getWaveStats(27);
    const w45 = getWaveStats(45);
    const w65 = getWaveStats(65);
    const w85 = getWaveStats(85);
    const w100 = getWaveStats(100, true);

    expect(w13.hp).toBeGreaterThan(w12.hp * 1.8);
    expect(w27.hp).toBeGreaterThan(w13.hp * 5);
    expect(w45.hp).toBeGreaterThan(w27.hp * 7);
    expect(w65.hp).toBeGreaterThan(w45.hp * 9);
    expect(w85.hp).toBeGreaterThan(w65.hp * 10);
    expect(w100.hp).toBe(1_500_000);
    expect(w100.isSanctuary).toBe(true);
    expect(w100.isAbundant).toBe(true);

    const endgame = createInitialState(0);
    endgame.allRun.obeliskLevel = 10;
    endgame.currentRun.maxWaveUnlocked = 100;
    endgame.allRun.highestWaveEver = 100;
    endgame.allRun.ascensionRank = 9;
    endgame.allRun.year = 5;
    endgame.allRun.yearUpgradeLevels.eternal_rings = 12;
    endgame.allRun.amberShopLevels.golden_scythe_blessing = 12;
    endgame.currentRun.benchLevels.scythe = 50;
    endgame.currentRun.momentum = 100;
    endgame.allRun.completedFairs.push(
      'fair_wheat',
      'fair_autumn',
      'fair_grand_harvest',
      'fair_twilight',
      'fair_celestial',
    );
    endgame.allRun.almanacLevels.ancestral_steel = 25;
    endgame.allRun.lifetimeHarvestsByCrop.starflower = 6000;

    const power = getScythePower(endgame, 'starflower');
    const hitsNeeded = Math.ceil(w100.hp / power);
    expect(hitsNeeded).toBeGreaterThanOrEqual(2);
    expect(hitsNeeded).toBeLessThanOrEqual(10);
  });

  it('keeps Day-1 2h offline bee gain healthy on Wheat waves', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 1;
    state.allRun.playerLevel = 5;
    state.currentRun.crops.wheat = 100;
    state.currentRun.goods.flour = 20;
    buyWorkshopUpgrade(state, 'plot_size'); // 2 tiles
    buyWorkshopUpgrade(state, 'plot_size'); // 4 tiles
    buyBenchUpgrade(state, 'scythe'); // +2% linear
    buyWorkshopUpgrade(state, 'apiary_hives'); // 1 permanent bee

    const report = simulateOffline(state, 2 * 3600);
    const wheatGained = report.cropsGained.wheat ?? 0;

    expect(wheatGained).toBeGreaterThanOrEqual(100);
    expect(wheatGained).toBeLessThanOrEqual(380);
  });

  it('paces mill queues & Fairs across genuine multi-hour / multi-day progression', () => {
    const state = createInitialState(0);
    const baseFlourQueueMinutes = (getMillQueueCap(state.allRun) * GOODS.flour.craftSeconds) / 60;
    expect(baseFlourQueueMinutes).toBe(20);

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
