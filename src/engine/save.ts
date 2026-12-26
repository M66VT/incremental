/**
 * Save persistence, JSON import/export, schema migrations (v4 → v11),
 * and defensive sanitization/clamping of all upgrade levels and player settings.
 */
import {
  ALMANAC_UPGRADES,
  AMBER_UPGRADES,
  BENCH_UPGRADES,
  CALENDAR_SEASON_ORDER,
  CONTRACT_UPGRADES,
  SAVE_VERSION,
  WORKSHOP_UPGRADES,
  YEAR_UPGRADES,
} from './config';
import { createInitialMarketState, createInitialState } from './simulation';
import type {
  AllRunState,
  CalendarSeasonId,
  GameState,
  SettingsState,
  WorkshopUpgradeId,
} from './types';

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

const ACCEPTED_SAVE_VERSIONS = new Set<number>([SAVE_VERSION, 10, 9, 8, 7, 6, 5, 4]);

function finiteOr(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

function sanitizeUpgradeLevels<K extends string>(
  rawMap: Record<string, unknown> | undefined,
  defaults: Record<K, number>,
  configs: Record<K, { maxLevel: number }>,
): Record<K, number> {
  const out = { ...defaults };
  for (const id of Object.keys(defaults) as K[]) {
    const rawVal = rawMap?.[id];
    const n =
      typeof rawVal === 'number' && Number.isFinite(rawVal) ? Math.floor(rawVal) : defaults[id];
    out[id] = Math.max(0, Math.min(configs[id].maxLevel, n));
  }
  return out;
}

function migrateLegacyWorkshop(
  parsed: Partial<GameState>,
  fresh: GameState,
): Record<WorkshopUpgradeId, number> {
  const legacyBench = (parsed.currentRun?.benchLevels ?? {}) as Record<string, unknown>;
  const legacyAlmanac = (parsed.allRun?.almanacLevels ?? {}) as Record<string, unknown>;
  const mergedWorkshop = sanitizeUpgradeLevels(
    parsed.allRun?.workshopLevels as Record<string, unknown> | undefined,
    fresh.allRun.workshopLevels,
    WORKSHOP_UPGRADES,
  );

  // Migrate legacy v4..v7 bench/almanac upgrades into permanent Mill Atelier (workshopLevels)
  if ((parsed.version ?? 0) < 8) {
    mergedWorkshop.plot_size = Math.max(
      mergedWorkshop.plot_size,
      finiteOr(legacyBench.plot_size, 0),
      finiteOr(legacyAlmanac.ancestral_cadastre, 0),
    );
    mergedWorkshop.apiary_hives = Math.max(
      mergedWorkshop.apiary_hives,
      finiteOr(legacyBench.season_bees, 0),
    );
    mergedWorkshop.mill_silos = Math.max(
      mergedWorkshop.mill_silos,
      finiteOr(legacyBench.mill_sacks, 0),
    );
    mergedWorkshop.auto_mill_loop = Math.max(
      mergedWorkshop.auto_mill_loop,
      finiteOr(legacyAlmanac.auto_mill_loop, 0),
    );
    if (finiteOr(legacyBench.scythe, 0) >= 5) {
      mergedWorkshop.cross_scythe = Math.max(mergedWorkshop.cross_scythe, 1);
    }
    return sanitizeUpgradeLevels(
      mergedWorkshop as Record<string, unknown>,
      fresh.allRun.workshopLevels,
      WORKSHOP_UPGRADES,
    );
  }

  return mergedWorkshop;
}

function inferPlayerProgression(
  parsed: Partial<GameState>,
  maxWave: number,
  mergedWorkshop: Record<WorkshopUpgradeId, number>,
): {
  calendarSeason: CalendarSeasonId;
  seasonsCompletedThisYear: number;
  yearRings: number;
  totalLifetimeYearRings: number;
  playerLevel: number;
  playerXp: number;
  obeliskLevel: number;
} {
  const allRun = parsed.allRun!;
  const currentRun = parsed.currentRun!;
  const prevAscensions = Math.max(0, Math.floor(finiteOr(allRun.totalAscensions, 0)));

  const calendarSeason: CalendarSeasonId =
    allRun.calendarSeason && CALENDAR_SEASON_ORDER.includes(allRun.calendarSeason)
      ? allRun.calendarSeason
      : prevAscensions > 0
        ? CALENDAR_SEASON_ORDER[(prevAscensions - 1) % CALENDAR_SEASON_ORDER.length]
        : 'spring';
  const inferredSeasonIndex =
    prevAscensions > 0 ? Math.max(0, CALENDAR_SEASON_ORDER.indexOf(calendarSeason)) : 0;
  const seasonsCompletedThisYear =
    typeof allRun.seasonsCompletedThisYear === 'number' &&
    Number.isFinite(allRun.seasonsCompletedThisYear)
      ? Math.max(0, Math.min(3, Math.floor(allRun.seasonsCompletedThisYear)))
      : inferredSeasonIndex;

  const retroYearsCompleted =
    (parsed.version ?? 0) < 10 ? Math.max(0, Math.floor(prevAscensions / 4)) : 0;
  const yearRings =
    typeof allRun.yearRings === 'number' && Number.isFinite(allRun.yearRings)
      ? Math.max(0, Math.floor(allRun.yearRings))
      : retroYearsCompleted;
  const totalLifetimeYearRings =
    typeof allRun.totalLifetimeYearRings === 'number' &&
    Number.isFinite(allRun.totalLifetimeYearRings)
      ? Math.max(0, Math.floor(allRun.totalLifetimeYearRings))
      : yearRings;

  // Retroactively grant an appropriate global Player Level for pre-XP saves
  const inferredPlayerLevel = Math.max(
    1,
    Math.floor(finiteOr(currentRun.seasonLevel, 1)),
    Math.floor(maxWave * 0.75) + 1,
    Math.floor(finiteOr(allRun.totalLifetimeHarvests, 0) / 18) + 1,
    prevAscensions * 4 + 1,
  );
  const playerLevel =
    typeof allRun.playerLevel === 'number' &&
    Number.isFinite(allRun.playerLevel) &&
    allRun.playerLevel >= 1
      ? Math.floor(allRun.playerLevel)
      : inferredPlayerLevel;
  const playerXp =
    typeof allRun.playerXp === 'number' && Number.isFinite(allRun.playerXp) && allRun.playerXp >= 0
      ? allRun.playerXp
      : 0;

  // Infer Obelisk Boss Tier for pre-v11 saves so returning players keep their unlocked systems
  let inferredObeliskLevel = 0;
  if (maxWave >= 75 || (allRun.completedFairs?.length ?? 0) >= 4) {
    inferredObeliskLevel = 7;
  } else if (prevAscensions > 0 || finiteOr(allRun.ancestralSeeds, 0) > 0 || maxWave >= 8) {
    inferredObeliskLevel = 5;
  } else if ((allRun.completedFairs?.length ?? 0) >= 1) {
    inferredObeliskLevel = 4;
  } else if (finiteOr(allRun.totalLifetimeAmber, 0) > 0) {
    inferredObeliskLevel = 3;
  } else if (finiteOr(allRun.totalContractsFulfilled, 0) > 0 || maxWave >= 3) {
    inferredObeliskLevel = 2;
  } else if (
    finiteOr(allRun.lifetimeCraftedByGood?.flour, 0) > 0 ||
    mergedWorkshop.plot_size > 0
  ) {
    inferredObeliskLevel = 1;
  }
  const obeliskLevel =
    typeof allRun.obeliskLevel === 'number' && Number.isFinite(allRun.obeliskLevel)
      ? Math.max(0, Math.min(10, Math.floor(allRun.obeliskLevel)))
      : inferredObeliskLevel;

  return {
    calendarSeason,
    seasonsCompletedThisYear,
    yearRings,
    totalLifetimeYearRings,
    playerLevel,
    playerXp,
    obeliskLevel,
  };
}

function sanitizeSettings(
  parsedSettings: Partial<SettingsState> | undefined,
  freshSettings: SettingsState,
  maxWave: number,
  totalLifetimeHarvests: number,
): SettingsState {
  return {
    reducedMotion: parsedSettings?.reducedMotion ?? freshSettings.reducedMotion,
    soundEnabled: parsedSettings?.soundEnabled ?? freshSettings.soundEnabled,
    menuTheme: parsedSettings?.menuTheme ?? freshSettings.menuTheme,
    clickZoneMode: parsedSettings?.clickZoneMode ?? freshSettings.clickZoneMode,
    onboardingDismissed:
      parsedSettings?.onboardingDismissed ?? (maxWave > 1 || totalLifetimeHarvests >= 6),
  };
}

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
    if (typeof parsed.version !== 'number' || !ACCEPTED_SAVE_VERSIONS.has(parsed.version)) {
      return null;
    }
    if (!parsed.currentRun || !parsed.allRun) return null;

    const fresh = createInitialState(parsed.lastSavedAt ?? Date.now());
    const maxWave = Math.max(
      1,
      Math.floor(finiteOr(parsed.currentRun.maxWaveUnlocked, 1)),
      Math.floor(finiteOr(parsed.allRun.highestWaveEver, 1)),
    );

    const mergedWorkshop = migrateLegacyWorkshop(parsed, fresh);
    const progression = inferPlayerProgression(parsed, maxWave, mergedWorkshop);

    const mergedAllRun: AllRunState = {
      ...fresh.allRun,
      ...parsed.allRun,
      ...progression,
      highestWaveEver: maxWave,
      workshopLevels: mergedWorkshop,
      yearUpgradeLevels: sanitizeUpgradeLevels(
        parsed.allRun.yearUpgradeLevels as Record<string, unknown> | undefined,
        fresh.allRun.yearUpgradeLevels,
        YEAR_UPGRADES,
      ),
      almanacLevels: sanitizeUpgradeLevels(
        parsed.allRun.almanacLevels as Record<string, unknown> | undefined,
        fresh.allRun.almanacLevels,
        ALMANAC_UPGRADES,
      ),
      amberShopLevels: sanitizeUpgradeLevels(
        parsed.allRun.amberShopLevels as Record<string, unknown> | undefined,
        fresh.allRun.amberShopLevels,
        AMBER_UPGRADES,
      ),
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
        : createInitialMarketState(mergedAllRun, maxWave);

    const mergedBench = sanitizeUpgradeLevels(
      parsed.currentRun.benchLevels as Record<string, unknown> | undefined,
      fresh.currentRun.benchLevels,
      BENCH_UPGRADES,
    );

    const legacyAllRun = parsed.allRun as unknown as Record<string, unknown>;
    const legacyContractPoints =
      typeof parsed.currentRun.contractPoints === 'number' &&
      Number.isFinite(parsed.currentRun.contractPoints)
        ? Math.max(0, Math.floor(parsed.currentRun.contractPoints))
        : typeof legacyAllRun.contractPoints === 'number' &&
            Number.isFinite(legacyAllRun.contractPoints)
          ? Math.max(0, Math.floor(legacyAllRun.contractPoints))
          : 0;
    const rawContractLevels =
      (parsed.currentRun.contractUpgradeLevels as Record<string, unknown> | undefined) ??
      (legacyAllRun.contractUpgradeLevels as Record<string, unknown> | undefined);
    const mergedContractLevels = sanitizeUpgradeLevels(
      rawContractLevels,
      fresh.currentRun.contractUpgradeLevels,
      CONTRACT_UPGRADES,
    );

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
        contractUpgradeLevels: mergedContractLevels,
        autoContractEnabled: parsed.currentRun.autoContractEnabled ?? true,
        obeliskFight: null,
      },
      allRun: mergedAllRun,
      settings: sanitizeSettings(
        parsed.settings,
        fresh.settings,
        maxWave,
        finiteOr(parsed.allRun.totalLifetimeHarvests, 0),
      ),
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
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) return deserializeState(raw);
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
