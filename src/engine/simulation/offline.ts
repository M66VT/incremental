import { CROP_ORDER, getWaveStats } from '../config';
import type { CropId, GameState, GoodId, OfflineReport } from '../types';
import { tickMarket } from './market';
import { tickMill } from './mill';
import {
  getAmberDropChance,
  getAutoSprinklerInterval,
  getGiantMultiplier,
  getGoldenMultiplier,
  getSeasonModifiers,
  getUnlockedTileCount,
  isWaveMechanicUnlocked,
} from './modifiers';
import {
  addCompanionXp,
  addPlayerXp,
  addSeasonXp,
  addSolarAmber,
  recordLifetimeResource,
} from './resources';
import {
  getBeeActionInterval,
  getDoubleHarvestChance,
  getGiantChance,
  getGoldenChance,
  getGrowthSpeedMultiplier,
  getOfflineConfig,
  getScythePower,
  getYieldMultiplier,
} from './stats';
import { claimWindGift, tickTools, tickWindGift } from './tools';
import { advanceWaveUnlockProgress, growTile } from './waves';

export function simulateOffline(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineReport {
  const { efficiency, maxSeconds } = getOfflineConfig(state.allRun);
  const clamped = Math.max(0, Math.min(elapsedSeconds, maxSeconds));
  const effectiveSeconds = clamped * efficiency;

  const cropsBefore = { ...state.currentRun.crops };
  const amberBefore = state.allRun.solarAmber;
  const goodsCrafted: Partial<Record<GoodId, number>> = {};

  state.weatherClockSeconds += clamped;
  tickMarket(state, clamped, rng);
  const chargesRestored = tickTools(state, clamped);
  const windGiftsRestored = tickWindGift(state, clamped);

  if (state.allRun.amberShopLevels.auto_wind_gift > 0) {
    while (state.allRun.windGift.charges > 0) {
      claimWindGift(state, rng);
    }
  }

  const helperCount = state.currentRun.helpers.length;
  const unlockedCount = getUnlockedTileCount(state.allRun);
  if (effectiveSeconds > 0) {
    const growthSpeed = getGrowthSpeedMultiplier(state);
    const sprinklerInterval = getAutoSprinklerInterval(state.allRun);
    const regrowChance = getSeasonModifiers(state.allRun).regrowChance;

    for (const tile of state.currentRun.tiles) {
      growTile(tile, effectiveSeconds * growthSpeed);
    }

    if (helperCount > 0) {
      const eternalSap = isWaveMechanicUnlocked(state, 'eternal_sap');
      const waveStats = getWaveStats(state.currentRun.currentWave, eternalSap);
      const beePower = Math.max(
        1,
        Math.ceil(getScythePower(state, waveStats.cropId) * (eternalSap ? 1.0 : 0.75)),
      );
      const hitsPerCrop = Math.ceil(waveStats.hp / beePower);
      const beeInterval = getBeeActionInterval(state.allRun);
      const beeWorkPerCrop = hitsPerCrop * beeInterval + 2.4;
      const effectiveGrowthSeconds = waveStats.growthSeconds * (1 - regrowChance * 0.5);
      const naturalGrowthRate = (growthSpeed * unlockedCount) / Math.max(0.5, effectiveGrowthSeconds);
      const sprinklerRate = sprinklerInterval !== null ? 1 / sprinklerInterval : 0;
      const growthFloor = 1 / Math.max(0.001, naturalGrowthRate + sprinklerRate);
      const secondsPerCrop = Math.max(growthFloor, beeWorkPerCrop / helperCount);
      const totalCropsHarvested = Math.floor(effectiveSeconds / secondsPerCrop);

      if (totalCropsHarvested > 0) {
        const sanctuaryMult = waveStats.isSanctuary ? 5 : waveStats.isAbundant ? 2 : 1;
        const goldenChance = getGoldenChance(state);
        const giantChance = getGiantChance(state);
        const avgMult =
          getYieldMultiplier(state, false, waveStats.cropId) *
          sanctuaryMult *
          (1 + getDoubleHarvestChance(state)) *
          (1 + goldenChance * (getGoldenMultiplier(state.allRun) - 1)) *
          (1 + giantChance * (getGiantMultiplier(state.allRun) - 1));
        const gained = Math.max(1, Math.round(totalCropsHarvested * waveStats.baseYield * avgMult));
        state.currentRun.crops[waveStats.cropId] += gained;
        state.currentRun.totalHarvestsThisRun += totalCropsHarvested;
        state.allRun.totalLifetimeHarvests += totalCropsHarvested;
        recordLifetimeResource(state.allRun, waveStats.cropId, gained);
        addSeasonXp(state.currentRun, totalCropsHarvested);
        addPlayerXp(state.allRun, totalCropsHarvested);
        addCompanionXp(state.allRun, 'bee_queen', Math.floor(totalCropsHarvested * 0.35));
        advanceWaveUnlockProgress(state, totalCropsHarvested, undefined, rng);

        const waves = Math.floor(totalCropsHarvested / unlockedCount);
        if (waves > 0) {
          state.currentRun.totalWavesClearedThisRun += waves;
        }

        // Offline Solar Amber Crystallization from bee harvests!
        const specialChance = Math.min(1, giantChance + goldenChance - giantChance * goldenChance);
        const avgAmberChance =
          getAmberDropChance(state, false) * (1 - specialChance) +
          getAmberDropChance(state, true) * specialChance;
        const offlineAmber = Math.floor(totalCropsHarvested * Math.max(0, avgAmberChance));
        if (offlineAmber > 0) {
          addSolarAmber(state.allRun, offlineAmber);
        }
      }
    }
  }

  // Run Mill AFTER bee harvests so autoLoop slots can process freshly harvested crops!
  tickMill(state, effectiveSeconds, goodsCrafted, undefined, rng);

  const dewGranted =
    clamped >= 300 ? Math.min(80, Math.max(6, Math.floor((clamped / 3600) * 14))) : 0;
  state.currentRun.dewCharges = Math.min(100, state.currentRun.dewCharges + dewGranted);

  const cropsGained: Partial<Record<CropId, number>> = {};
  for (const id of CROP_ORDER) {
    const diff = state.currentRun.crops[id] - cropsBefore[id];
    if (diff > 0) cropsGained[id] = diff;
  }

  return {
    elapsedSeconds: clamped,
    cropsGained,
    goodsCrafted,
    dewGranted,
    chargesRestored,
    windGiftsRestored,
    amberGained: Math.max(0, state.allRun.solarAmber - amberBefore),
  };
}
