import { BENCH_UPGRADES, CALENDAR_SEASON_ORDER, SAVE_VERSION } from './config';
import { createInitialMarketState, createInitialState } from './simulation';
import type { GameState } from './types';

export const SAVE_STORAGE_KEY = 'mill_harvest_save_v11';
const LEGACY_KEYS = [
  'mill_harvest_save_v10',
  'mill_harvest_save_v9',
  'mill_harvest_save_v8',
  'mill_harvest_save_v7',
  'mill_harvest_save_v6',
  'mill_harvest_save_v5',
  'mill_harvest_save_v4',
] as const;

export function serializeState(state: GameState): string {
  return JSON.stringify({
    ...state,
    version: SAVE_VERSION,
    lastSavedAt: Date.now(),
    currentRun: {
      ...state.currentRun,
      obeliskFight: null,
    },
  });
}

export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return null;
    // Accept v11 and seamlessly migrate v4..v10 saves
    if (
      parsed.version !== SAVE_VERSION &&
      parsed.version !== 10 &&
      parsed.version !== 9 &&
      parsed.version !== 8 &&
      parsed.version !== 7 &&
      parsed.version !== 6 &&
      parsed.version !== 5 &&
      parsed.version !== 4
    ) {
      return null;
    }
    if (!parsed.currentRun || !parsed.allRun) return null;

    const fresh = createInitialState(parsed.lastSavedAt ?? Date.now());
    const maxWave = Math.max(
      1,
      parsed.currentRun.maxWaveUnlocked ?? 1,
      parsed.allRun.highestWaveEver ?? 1,
    );

    // Migrate legacy v4..v7 bench/almanac upgrades into permanent Mill Atelier (workshopLevels)
    const legacyBench = (parsed.currentRun.benchLevels ?? {}) as Record<string, number>;
    const legacyAlmanac = (parsed.allRun.almanacLevels ?? {}) as Record<string, number>;
    const parsedWorkshop = parsed.allRun.workshopLevels ?? {};
    const mergedWorkshop = {
      ...fresh.allRun.workshopLevels,
      ...parsedWorkshop,
    };
    if ((parsed.version ?? 0) < 8) {
      mergedWorkshop.plot_size = Math.max(
        mergedWorkshop.plot_size,
        legacyBench.plot_size ?? 0,
        legacyAlmanac.ancestral_cadastre ?? 0,
      );
      mergedWorkshop.apiary_hives = Math.max(
        mergedWorkshop.apiary_hives,
        legacyBench.season_bees ?? 0,
      );
      mergedWorkshop.mill_silos = Math.max(
        mergedWorkshop.mill_silos,
        legacyBench.mill_sacks ?? 0,
      );
      mergedWorkshop.auto_mill_loop = Math.max(
        mergedWorkshop.auto_mill_loop,
        legacyAlmanac.auto_mill_loop ?? 0,
      );
      if ((legacyBench.scythe ?? 0) >= 5) {
        mergedWorkshop.cross_scythe = Math.max(mergedWorkshop.cross_scythe, 1);
      }
    }

    const prevAscensions = parsed.allRun.totalAscensions ?? 0;
    const migratedCalendarSeason =
      parsed.allRun.calendarSeason ??
      (prevAscensions > 0
        ? CALENDAR_SEASON_ORDER[(prevAscensions - 1) % CALENDAR_SEASON_ORDER.length]
        : 'spring');
    const inferredSeasonIndex =
      prevAscensions > 0 ? Math.max(0, CALENDAR_SEASON_ORDER.indexOf(migratedCalendarSeason)) : 0;
    const migratedSeasonsCompleted =
      typeof parsed.allRun.seasonsCompletedThisYear === 'number'
        ? Math.max(0, Math.min(3, Math.floor(parsed.allRun.seasonsCompletedThisYear)))
        : inferredSeasonIndex;
    const retroYearsCompleted =
      (parsed.version ?? 0) < 10 ? Math.max(0, Math.floor(prevAscensions / 4)) : 0;
    const mergedYearRings =
      typeof parsed.allRun.yearRings === 'number' ? parsed.allRun.yearRings : retroYearsCompleted;

    // Retroactively grant an appropriate global Player Level for pre-XP saves
    const inferredPlayerLevel = Math.max(
      1,
      parsed.currentRun.seasonLevel ?? 1,
      Math.floor(maxWave * 0.75) + 1,
      Math.floor((parsed.allRun.totalLifetimeHarvests ?? 0) / 18) + 1,
      (parsed.allRun.totalAscensions ?? 0) * 4 + 1,
    );
    const mergedPlayerLevel =
      typeof parsed.allRun.playerLevel === 'number' && parsed.allRun.playerLevel >= 1
        ? Math.floor(parsed.allRun.playerLevel)
        : inferredPlayerLevel;
    const mergedPlayerXp =
      typeof parsed.allRun.playerXp === 'number' && parsed.allRun.playerXp >= 0
        ? parsed.allRun.playerXp
        : 0;

    // Infer Obelisk Boss Tier for pre-v11 saves so returning players keep their unlocked systems
    let inferredObeliskLevel = 0;
    if (maxWave >= 75 || (parsed.allRun.completedFairs?.length ?? 0) >= 4) {
      inferredObeliskLevel = 7;
    } else if (prevAscensions > 0 || (parsed.allRun.ancestralSeeds ?? 0) > 0 || maxWave >= 8) {
      inferredObeliskLevel = 5;
    } else if ((parsed.allRun.completedFairs?.length ?? 0) >= 1) {
      inferredObeliskLevel = 4;
    } else if ((parsed.allRun.totalLifetimeAmber ?? 0) > 0) {
      inferredObeliskLevel = 3;
    } else if ((parsed.allRun.totalContractsFulfilled ?? 0) > 0 || maxWave >= 3) {
      inferredObeliskLevel = 2;
    } else if (
      (parsed.allRun.lifetimeCraftedByGood?.flour ?? 0) > 0 ||
      mergedWorkshop.plot_size > 0
    ) {
      inferredObeliskLevel = 1;
    }
    const mergedObeliskLevel =
      typeof parsed.allRun.obeliskLevel === 'number'
        ? Math.max(0, Math.min(10, Math.floor(parsed.allRun.obeliskLevel)))
        : inferredObeliskLevel;

    const mergedAllRun = {
      ...fresh.allRun,
      ...parsed.allRun,
      playerLevel: mergedPlayerLevel,
      playerXp: mergedPlayerXp,
      obeliskLevel: mergedObeliskLevel,
      calendarSeason: migratedCalendarSeason,
      seasonsCompletedThisYear: migratedSeasonsCompleted,
      yearRings: mergedYearRings,
      totalLifetimeYearRings:
        typeof parsed.allRun.totalLifetimeYearRings === 'number'
          ? parsed.allRun.totalLifetimeYearRings
          : mergedYearRings,
      highestWaveEver: maxWave,
      workshopLevels: mergedWorkshop,
      yearUpgradeLevels: {
        ...fresh.allRun.yearUpgradeLevels,
        ...parsed.allRun.yearUpgradeLevels,
      },
      almanacLevels: { ...fresh.allRun.almanacLevels, ...parsed.allRun.almanacLevels },
      amberShopLevels: { ...fresh.allRun.amberShopLevels, ...parsed.allRun.amberShopLevels },
      tools: { ...fresh.allRun.tools, ...parsed.allRun.tools },
      windGift: { ...fresh.allRun.windGift, ...parsed.allRun.windGift },
      companions: { ...fresh.allRun.companions, ...parsed.allRun.companions },
      lifetimeHarvestsByCrop: {
        ...fresh.allRun.lifetimeHarvestsByCrop,
        ...parsed.allRun.lifetimeHarvestsByCrop,
      },
      lifetimeCraftedByGood: {
        ...fresh.allRun.lifetimeCraftedByGood,
        ...parsed.allRun.lifetimeCraftedByGood,
      },
    };

    const parsedMarket = parsed.currentRun.market;
    const market =
      parsedMarket && Array.isArray(parsedMarket.contracts) && parsedMarket.contracts.length > 0
        ? {
            ...fresh.currentRun.market,
            ...parsedMarket,
            contracts: parsedMarket.contracts.map((c) => ({
              ...c,
              rewardPoints:
                c.rewardPoints ?? (c.rarity === 'royal' ? 3 : c.rarity === 'choice' ? 2 : 1),
              rewardAmber: c.rewardAmber ?? 0,
            })),
          }
        : createInitialMarketState(mergedAllRun, maxWave, parsed.currentRun.seasonLevel ?? 1);

    const clampBench = (id: keyof typeof BENCH_UPGRADES, raw: unknown, fallback: number): number => {
      const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : fallback;
      return Math.max(0, Math.min(BENCH_UPGRADES[id].maxLevel, n));
    };
    const mergedBench = {
      ...fresh.currentRun.benchLevels,
      scythe: clampBench('scythe', legacyBench.scythe, fresh.currentRun.benchLevels.scythe),
      watering: clampBench('watering', legacyBench.watering, fresh.currentRun.benchLevels.watering),
      harvest_yield: clampBench(
        'harvest_yield',
        legacyBench.harvest_yield,
        fresh.currentRun.benchLevels.harvest_yield,
      ),
      basket: clampBench('basket', legacyBench.basket, fresh.currentRun.benchLevels.basket),
      mill_stone: clampBench(
        'mill_stone',
        legacyBench.mill_stone,
        fresh.currentRun.benchLevels.mill_stone,
      ),
      sharp_edge: clampBench(
        'sharp_edge',
        legacyBench.sharp_edge,
        fresh.currentRun.benchLevels.sharp_edge,
      ),
      giant_compost: clampBench(
        'giant_compost',
        legacyBench.giant_compost,
        fresh.currentRun.benchLevels.giant_compost,
      ),
      golden_manure: clampBench(
        'golden_manure',
        legacyBench.golden_manure,
        fresh.currentRun.benchLevels.golden_manure,
      ),
      harvest_rhythm: clampBench(
        'harvest_rhythm',
        legacyBench.harvest_rhythm,
        fresh.currentRun.benchLevels.harvest_rhythm,
      ),
      chain_edge: clampBench(
        'chain_edge',
        legacyBench.chain_edge,
        fresh.currentRun.benchLevels.chain_edge,
      ),
      astral_edge: clampBench(
        'astral_edge',
        legacyBench.astral_edge,
        fresh.currentRun.benchLevels.astral_edge,
      ),
    };

    const legacyAllRun = parsed.allRun as unknown as Record<string, unknown>;
    const legacyContractPoints =
      typeof parsed.currentRun.contractPoints === 'number'
        ? parsed.currentRun.contractPoints
        : typeof legacyAllRun.contractPoints === 'number'
          ? legacyAllRun.contractPoints
          : 0;
    const legacyContractLevels =
      parsed.currentRun.contractUpgradeLevels ??
      (legacyAllRun.contractUpgradeLevels as Record<string, number> | undefined) ??
      {};

    return {
      ...fresh,
      ...parsed,
      version: SAVE_VERSION,
      currentRun: {
        ...fresh.currentRun,
        ...parsed.currentRun,
        crops: { ...fresh.currentRun.crops, ...parsed.currentRun.crops },
        goods: { ...fresh.currentRun.goods, ...parsed.currentRun.goods },
        benchLevels: mergedBench,
        market,
        contractPoints: legacyContractPoints,
        contractUpgradeLevels: {
          ...fresh.currentRun.contractUpgradeLevels,
          ...legacyContractLevels,
        },
        autoContractEnabled: parsed.currentRun.autoContractEnabled ?? true,
        obeliskFight: null,
      },
      allRun: mergedAllRun,
      settings: {
        reducedMotion: parsed.settings?.reducedMotion ?? fresh.settings.reducedMotion,
        soundEnabled: parsed.settings?.soundEnabled ?? fresh.settings.soundEnabled,
        menuTheme: parsed.settings?.menuTheme ?? fresh.settings.menuTheme,
        clickZoneMode: parsed.settings?.clickZoneMode ?? fresh.settings.clickZoneMode,
        onboardingDismissed:
          parsed.settings?.onboardingDismissed ??
          (maxWave > 1 || (parsed.allRun.totalLifetimeHarvests ?? 0) >= 6),
      },
    };
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeState(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadFromLocalStorage(): GameState | null {
  try {
    const rawV8 = localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV8) return deserializeState(rawV8);
    for (const key of LEGACY_KEYS) {
      const rawLegacy = localStorage.getItem(key);
      if (rawLegacy) {
        const migrated = deserializeState(rawLegacy);
        if (migrated) {
          saveToLocalStorage(migrated);
          return migrated;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalStorageSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}
