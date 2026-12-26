import { describe, expect, it } from 'vitest';
import { formatDecimal, formatDuration, formatNumber } from './format';
import { deserializeState, serializeState } from './save';
import {
  buyWorkshopUpgrade,
  buyYearUpgrade,
  createInitialState,
  getNextCalendarSeason,
  setPreferredNextSeason,
  simulateOffline,
  toggleMillAutoLoop,
  triggerNewYearPrestige,
  willAscensionTriggerNewYear,
} from './simulation';

describe('formatNumber & formatDuration', () => {
  it('formats small, large, very large and edge-case numbers cleanly', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(1_250)).toBe('1.25k');
    expect(formatNumber(42_500)).toBe('42.5k');
    expect(formatNumber(750_000)).toBe('750k');
    expect(formatNumber(3_450_000)).toBe('3.45M');
    expect(formatNumber(9_100_000_000)).toBe('9.10B');
    expect(formatNumber(1_500_000_000_000)).toBe('1.50T');
    expect(formatNumber(2_500_000_000_000_000)).toBe('2.50Qa');
    expect(formatNumber(7_200_000_000_000_000_000)).toBe('7.20Qi');
    expect(formatNumber(1e33)).toBe('1.00e33');
    expect(formatNumber(-1200)).toBe('-1.20k');
    expect(formatNumber(Number.NaN)).toBe('0');
  });

  it('formats decimal values cleanly across small and large ranges', () => {
    expect(formatDecimal(0)).toBe('0.00');
    expect(formatDecimal(0.5)).toBe('0.50');
    expect(formatDecimal(3.25)).toBe('3.25');
    expect(formatDecimal(12.4)).toBe('12.4');
    expect(formatDecimal(99.9)).toBe('99.9');
    expect(formatDecimal(125.7)).toBe('126');
    expect(formatDecimal(2500)).toBe('2.50k');
    expect(formatDecimal(Number.NaN)).toBe('0');
  });

  it('formats durations cleanly across seconds, minutes and hours', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(5400)).toBe('1h 30m');
  });
});

describe('Save migration & integrity (v4 -> v11)', () => {
  it('rejects corrupt JSON, wrong versions and missing structures safely', () => {
    expect(deserializeState('not-json')).toBeNull();
    expect(deserializeState('{}')).toBeNull();
    expect(deserializeState(JSON.stringify({ version: 2, currentRun: {}, allRun: {} }))).toBeNull();
  });

  it('migrates v4 and v9 saves with inferred season progress and onboarding state', () => {
    const base = createInitialState(1000);
    const v9Raw = JSON.stringify({
      version: 9,
      lastSavedAt: 2000,
      weatherClockSeconds: 50,
      currentRun: {
        ...base.currentRun,
        maxWaveUnlocked: 12,
      },
      allRun: {
        ...base.allRun,
        obeliskLevel: undefined,
        totalAscensions: 4,
        calendarSeason: 'winter',
        seasonsCompletedThisYear: undefined,
        yearRings: undefined,
      },
      settings: {
        reducedMotion: true,
        soundEnabled: false,
        menuLayout: 'cards',
        menuTheme: 'oak',
      },
    });

    const migrated = deserializeState(v9Raw);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(11);
    expect(migrated!.allRun.calendarSeason).toBe('winter');
    expect(migrated!.allRun.seasonsCompletedThisYear).toBe(3);
    expect(migrated!.allRun.yearRings).toBe(1);
    expect(migrated!.allRun.obeliskLevel).toBe(5);
    expect(migrated!.settings.reducedMotion).toBe(true);
    expect(migrated!.settings.soundEnabled).toBe(false);
    expect(migrated!.settings.menuTheme).toBe('oak');
    expect(migrated!.settings.onboardingDismissed).toBe(true);

    const roundTrip = deserializeState(serializeState(migrated!));
    expect(roundTrip?.allRun.seasonsCompletedThisYear).toBe(3);
  });
});

describe('Calendar Mastery anti-exploit & Offline bee-to-mill pipeline', () => {
  it('prevents infinite Winter-to-Winter New Year farming with Calendar Mastery', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 5;
    // Complete 1 full cycle to reach Year 2 Spring with Calendar Mastery
    for (let i = 0; i < 5; i++) {
      state.currentRun.maxWaveUnlocked = 15;
      triggerNewYearPrestige(state);
    }
    expect(state.allRun.year).toBe(2);
    expect(state.allRun.calendarSeason).toBe('spring');
    expect(state.allRun.seasonsCompletedThisYear).toBe(0);

    state.allRun.yearRings = 10;
    expect(buyYearUpgrade(state, 'calendar_mastery')).toBe(true);
    expect(setPreferredNextSeason(state, 'winter')).toBe(true);

    // Jump into Winter early (season 2/4 of Year 2)
    state.currentRun.maxWaveUnlocked = 15;
    const earlyWinter = triggerNewYearPrestige(state);
    expect(earlyWinter.nextSeason).toBe('winter');
    expect(earlyWinter.newYear).toBe(false);
    expect(state.allRun.seasonsCompletedThisYear).toBe(1);

    // While in Winter, cannot chain directly back into Winter and cannot trigger New Year before 4 seasons
    expect(getNextCalendarSeason(state.allRun)).toBe('spring');
    expect(willAscensionTriggerNewYear(state.allRun)).toBe(false);

    state.currentRun.maxWaveUnlocked = 15;
    const afterEarlyWinter = triggerNewYearPrestige(state);
    expect(afterEarlyWinter.newYear).toBe(false);
    expect(afterEarlyWinter.nextSeason).toBe('spring');
    expect(state.allRun.year).toBe(2);
    expect(state.allRun.seasonsCompletedThisYear).toBe(2);
  });

  it('feeds freshly bee-harvested crops into autoLoop mill slots during offline simulation', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 1;
    state.allRun.playerLevel = 12;
    state.currentRun.crops.wheat = 50;
    state.currentRun.goods.flour = 30;
    state.currentRun.goods.bread = 20;
    state.allRun.completedFairs.push('fair_wheat');
    buyWorkshopUpgrade(state, 'plot_size'); // 2 tiles
    buyWorkshopUpgrade(state, 'plot_size'); // 4 tiles
    buyWorkshopUpgrade(state, 'apiary_hives'); // 1 bee
    buyWorkshopUpgrade(state, 'auto_mill_loop'); // permanent auto-loop

    // Start offline with ZERO wheat on hand, but slot 0 set to flour + autoLoop!
    state.currentRun.crops.wheat = 0;
    state.currentRun.millSlots[0].recipeId = 'flour';
    state.currentRun.millSlots[0].queued = 0;
    expect(toggleMillAutoLoop(state, 0)).toBe(true);

    const report = simulateOffline(state, 2 * 3600);
    // Bees harvested wheat AND the autoLoop mill turned it into flour while offline!
    expect(report.goodsCrafted.flour ?? 0).toBeGreaterThan(0);
  });

  it('applies Auto-Sprinkler growth assistance in offline bee harvest simulation', () => {
    const base = createInitialState(0);
    base.allRun.obeliskLevel = 1;
    base.allRun.playerLevel = 12;
    base.currentRun.crops.wheat = 50;
    base.currentRun.goods.flour = 40;
    base.currentRun.goods.cider = 40;
    base.allRun.completedFairs.push('fair_wheat');
    buyWorkshopUpgrade(base, 'plot_size');
    buyWorkshopUpgrade(base, 'apiary_hives');
    buyWorkshopUpgrade(base, 'apiary_hives');
    buyWorkshopUpgrade(base, 'apiary_hives');

    const withSprinkler = deserializeState(serializeState(base))!;
    buyWorkshopUpgrade(withSprinkler, 'auto_sprinkler');
    buyWorkshopUpgrade(withSprinkler, 'auto_sprinkler');

    const repBase = simulateOffline(base, 2 * 3600);
    const repSprinkler = simulateOffline(withSprinkler, 2 * 3600);
    expect(repSprinkler.cropsGained.wheat ?? 0).toBeGreaterThanOrEqual(
      repBase.cropsGained.wheat ?? 0,
    );
  });

  it('never produces negative offline amber when giant + golden chances exceed 100%', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 6;
    state.allRun.highestWaveEver = 50;
    state.allRun.playerLevel = 30;
    state.currentRun.crops.wheat = 50_000;
    state.currentRun.goods.flour = 50_000;
    state.currentRun.goods.bread = 50_000;
    state.currentRun.goods.cider = 50_000;
    state.allRun.completedFairs.push('fair_wheat', 'fair_autumn');
    for (let i = 0; i < 4; i++) {
      buyWorkshopUpgrade(state, 'plot_size');
      buyWorkshopUpgrade(state, 'apiary_hives');
    }
    state.allRun.workshopLevels.special_resonance = 6;
    state.allRun.amberShopLevels.crystallization = 5;
    state.allRun.amberShopLevels.golden_dew = 10;
    state.currentRun.benchLevels.giant_compost = 40;
    state.currentRun.benchLevels.golden_manure = 40;
    state.currentRun.maxWaveUnlocked = 40;
    state.currentRun.currentWave = 20;

    const report = simulateOffline(state, 2 * 3600);
    expect(report.amberGained).toBeGreaterThan(0);
  });
});
