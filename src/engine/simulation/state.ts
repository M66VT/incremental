import {
  ALMANAC_ORDER,
  AMBER_ORDER,
  BENCH_ORDER,
  CROP_ORDER,
  GOOD_ORDER,
  SAVE_VERSION,
  TILE_COUNT,
  TOOLS,
  WIND_GIFT_MAX_CHARGES,
  WORKSHOP_ORDER,
  YEAR_UPGRADE_ORDER,
  getWaveStats,
  type WaveStats,
} from '../config';
import type {
  AllRunState,
  CurrentRunState,
  GameState,
  HelperState,
  MillSlotState,
  TileState,
} from '../types';
import { createEmptyContractUpgradeLevels, createInitialMarketState } from './market';
import {
  getMillSlotCount,
  getSeasonModifiers,
  getStartingWave,
  getUnlockedTileCount,
  getUnlockedTileSet,
} from './modifiers';
import { zeroRecord } from './resources';

export function createWaveTile(params: {
  index: number;
  locked: boolean;
  stats: WaveStats;
  golden: boolean;
  giant: boolean;
  initialGrowthFrac: number;
  hpMult: number;
}): TileState {
  const { index, locked, stats, golden, giant, initialGrowthFrac, hpMult } = params;
  const maxHp = Math.max(1, Math.round((giant ? stats.hp * 2 : stats.hp) * hpMult));
  return {
    index,
    locked,
    cropId: stats.cropId,
    stage: 'growing',
    growth: locked ? 0 : stats.growthSeconds * initialGrowthFrac,
    maxGrowth: stats.growthSeconds,
    hp: maxHp,
    maxHp,
    golden,
    giant,
  };
}

export function createWaveTiles(
  wave: number,
  unlockedCount: number,
  goldenChance: number,
  giantChance: number,
  options?: { initialGrowthBonus?: number; eternalSap?: boolean; hpMult?: number },
  rng: () => number = Math.random,
): TileState[] {
  const stats = getWaveStats(wave, Boolean(options?.eternalSap));
  const unlockedSet = getUnlockedTileSet(unlockedCount);
  const tiles: TileState[] = [];
  let guaranteedGoldenLeft = stats.isSanctuary ? 2 : stats.isAbundant && goldenChance > 0 ? 1 : 0;
  let guaranteedGiantLeft = stats.isSanctuary ? 2 : 0;
  const bonusFrac = Math.min(0.85, Math.max(0, options?.initialGrowthBonus ?? 0));
  const hpMult = options?.hpMult ?? 1;

  for (let i = 0; i < TILE_COUNT; i++) {
    const locked = !unlockedSet.has(i);
    let golden = !locked && goldenChance > 0 && rng() < goldenChance;
    if (!locked && guaranteedGoldenLeft > 0 && !golden) {
      golden = true;
      guaranteedGoldenLeft -= 1;
    }
    let giant = !locked && giantChance > 0 && rng() < giantChance;
    if (!locked && guaranteedGiantLeft > 0 && !giant) {
      giant = true;
      guaranteedGiantLeft -= 1;
    }
    const baseInitialFrac = Math.min(0.92, bonusFrac + rng() * (bonusFrac > 0 ? 0.08 : 0.2));
    tiles.push(
      createWaveTile({
        index: i,
        locked,
        stats,
        golden,
        giant,
        initialGrowthFrac: baseInitialFrac,
        hpMult,
      }),
    );
  }
  return tiles;
}

export function createInitialHelpers(beeCount: number): HelperState[] {
  const helpers: HelperState[] = [];
  for (let i = 0; i < beeCount; i++) {
    helpers.push({
      id: `bee-${i + 1}`,
      kind: 'bee',
      x: 0.5 + (i % 4),
      y: 0.5 + Math.floor(i / 4),
      targetIndex: null,
      actionCooldown: 0.6 + i * 0.35,
    });
  }
  return helpers;
}

export function createCurrentRunState(allRun: AllRunState): CurrentRunState {
  const springBonus = allRun.almanacLevels.spring_momentum;
  const unlockedCount = getUnlockedTileCount(allRun);
  const startWave = getStartingWave(allRun);

  const goldenUnlocked = allRun.highestWaveEver >= 24 || allRun.almanacLevels.golden_seeds > 0;
  const giantUnlocked =
    allRun.highestWaveEver >= 15 || allRun.year >= 2 || allRun.almanacLevels.abundant_soil > 0;
  const seasonMods = getSeasonModifiers(allRun);

  const initialGoldenChance = goldenUnlocked
    ? Math.min(
        0.75,
        ((allRun.highestWaveEver >= 24 ? 0.02 : 0) +
          allRun.workshopLevels.golden_pollen * 0.01 +
          allRun.almanacLevels.golden_seeds * 0.01 +
          allRun.amberShopLevels.golden_dew * 0.01) *
          seasonMods.specialChanceMult,
      )
    : 0;
  const initialGiantChance = giantUnlocked
    ? Math.min(
        0.75,
        ((allRun.highestWaveEver >= 15 ? 0.03 : allRun.year >= 2 ? 0.02 : 0) +
          allRun.workshopLevels.giant_fertilizer * 0.01 +
          allRun.almanacLevels.abundant_soil * 0.01 +
          allRun.amberShopLevels.golden_dew * 0.01) *
          seasonMods.specialChanceMult,
      )
    : 0;
  const initialGrowthBonus = Math.min(
    0.8,
    (allRun.highestWaveEver >= 62 ? 0.25 : 0) + allRun.almanacLevels.swift_sprout * 0.03,
  );

  const slotCount = getMillSlotCount(allRun);
  const millSlots: MillSlotState[] = [];
  for (let i = 0; i < slotCount; i++) {
    millSlots.push({
      id: i,
      recipeId: i === 0 ? 'flour' : null,
      queued: 0,
      progress: 0,
      autoLoop: false,
    });
  }

  const benchLevels = zeroRecord(BENCH_ORDER);
  benchLevels.scythe = Math.min(50, springBonus);
  benchLevels.watering = Math.min(50, springBonus);

  return {
    currentWave: startWave,
    maxWaveUnlocked: startWave,
    waveUnlockProgress: 0,
    autoAdvanceWave: true,
    totalWavesClearedThisRun: 0,
    coins: 0,
    crops: zeroRecord(CROP_ORDER),
    goods: zeroRecord(GOOD_ORDER),
    tiles: createWaveTiles(startWave, unlockedCount, initialGoldenChance, initialGiantChance, {
      initialGrowthBonus,
      eternalSap: allRun.highestWaveEver >= 96,
      hpMult: seasonMods.hpMult,
    }),
    helpers: createInitialHelpers(allRun.workshopLevels.apiary_hives),
    benchLevels,
    millSlots,
    market: createInitialMarketState(allRun, startWave),
    contractPoints: 0,
    contractUpgradeLevels: createEmptyContractUpgradeLevels(),
    autoContractEnabled: true,
    seasonLevel: 1,
    seasonXp: 0,
    dewCharges: 0,
    totalHarvestsThisRun: 0,
    momentum: 0,
    momentumDecayTimer: 0,
    sprinklerTimer: 0,
    autoBenchTimer: 0,
    autoContractTimer: 0,
    obeliskFight: null,
  };
}

export function createInitialState(now: number = Date.now()): GameState {
  const allRun: AllRunState = {
    playerLevel: 1,
    playerXp: 0,
    obeliskLevel: 0,
    year: 1,
    calendarSeason: 'spring',
    seasonsCompletedThisYear: 0,
    isRadiantSeason: false,
    preferredNextSeason: null,
    yearRings: 0,
    totalLifetimeYearRings: 0,
    ascensionRank: 0,
    totalAscensions: 0,
    ancestralSeeds: 0,
    solarAmber: 0,
    totalLifetimeAmber: 0,
    highestWaveEver: 1,
    sanctuary100Cleared: false,
    completedFairs: [],
    workshopLevels: zeroRecord(WORKSHOP_ORDER),
    yearUpgradeLevels: zeroRecord(YEAR_UPGRADE_ORDER),
    autoBenchEnabled: true,
    almanacLevels: zeroRecord(ALMANAC_ORDER),
    amberShopLevels: zeroRecord(AMBER_ORDER),
    tools: {
      rain_shower: {
        charges: 2,
        maxCharges: TOOLS.rain_shower.baseMaxCharges,
        rechargeProgress: 0,
      },
      scythe_sweep: {
        charges: 1,
        maxCharges: TOOLS.scythe_sweep.baseMaxCharges,
        rechargeProgress: 0,
      },
      amber_shake: {
        charges: 0,
        maxCharges: TOOLS.amber_shake.baseMaxCharges,
        rechargeProgress: 0,
      },
    },
    windGift: {
      charges: 0,
      maxCharges: WIND_GIFT_MAX_CHARGES,
      rechargeProgress: 0,
    },
    companions: {
      bee_queen: { level: 1, xp: 0 },
      sheepdog: { level: 1, xp: 0 },
      mill_fox: { level: 1, xp: 0 },
      night_owl: { level: 1, xp: 0 },
    },
    lifetimeHarvestsByCrop: zeroRecord(CROP_ORDER),
    lifetimeCraftedByGood: zeroRecord(GOOD_ORDER),
    totalLifetimeHarvests: 0,
    totalLifetimeCrits: 0,
    totalLifetimeGiants: 0,
    totalLifetimeGoldens: 0,
    totalButterfliesCaught: 0,
    totalContractsFulfilled: 0,
  };

  return {
    version: SAVE_VERSION,
    lastSavedAt: now,
    weatherClockSeconds: 0,
    currentRun: createCurrentRunState(allRun),
    allRun,
    settings: {
      reducedMotion: false,
      soundEnabled: true,
      menuTheme: 'parchment',
      clickZoneMode: 'all',
      onboardingDismissed: false,
    },
  };
}
