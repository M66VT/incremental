import {
  BOSS_ORDER,
  MAX_WAVE_ZONE_1,
  PLOT_COUNT,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SAVE_VERSION,
  UPGRADE_ORDER,
  UPGRADES,
} from './config';
import { createInitialState, getUnlockedSet } from './simulation';
import type { BossId, CropId, GameState, UpgradeId } from './types';

export const SAVE_STORAGE_KEY = 'epi_ambre_v2_save';
const ACCEPTED_VERSIONS = new Set<number>([SAVE_VERSION, 206, 205, 204, 203, 202, 201, 200]);

function finiteOr(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

export function serializeState(state: GameState): string {
  const now = Date.now();
  state.lastSavedAt = now;
  return JSON.stringify({
    ...state,
    version: SAVE_VERSION,
    lastSavedAt: now,
  });
}

export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState> & {
      wheat?: number;
      totalWheat?: number;
    };
    if (!parsed || typeof parsed !== 'object' || !ACCEPTED_VERSIONS.has(parsed.version ?? -1)) {
      return null;
    }

    const fresh = createInitialState();
    const upgrades = { ...fresh.upgrades };
    const rawUpgrades = parsed.upgrades as Record<string, unknown> | undefined;
    const legacyMap: Partial<Record<UpgradeId, string>> = {
      scythe_damage: 'scythe',
      water_power: 'watering',
      growth_speed: 'soil',
      harvest_yield: 'soil',
    };
    for (const id of UPGRADE_ORDER) {
      const legacyKey = legacyMap[id];
      const rawVal = rawUpgrades?.[id] ?? (legacyKey ? rawUpgrades?.[legacyKey] : 0);
      const n = Math.floor(finiteOr(rawVal, 0));
      upgrades[id] = Math.max(0, Math.min(UPGRADES[id].maxLevel, n));
    }

    const prestigeUpgrades = { ...fresh.prestigeUpgrades };
    const rawPrestige = parsed.prestigeUpgrades as Record<string, unknown> | undefined;
    for (const id of PRESTIGE_UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawPrestige?.[id], 0));
      prestigeUpgrades[id] = Math.max(0, Math.min(PRESTIGE_UPGRADES[id].maxLevel, n));
    }

    const validBossSet = new Set<BossId>(BOSS_ORDER);
    const defeatedBosses: BossId[] = Array.isArray(parsed.defeatedBosses)
      ? Array.from(
          new Set(
            parsed.defeatedBosses.filter((b): b is BossId => validBossSet.has(b as BossId)),
          ),
        )
      : [];

    const maxWaveUnlocked = Math.max(
      1,
      Math.min(MAX_WAVE_ZONE_1, Math.floor(finiteOr(parsed.maxWaveUnlocked, 1))),
    );
    const currentWave = Math.max(
      1,
      Math.min(maxWaveUnlocked, Math.floor(finiteOr(parsed.currentWave, 1))),
    );

    const wheat = Math.max(
      0,
      Math.floor(finiteOr(parsed.crops?.wheat, finiteOr(parsed.wheat, 0))),
    );
    const apple = Math.max(0, Math.floor(finiteOr(parsed.crops?.apple, 0)));
    const totalWheat = Math.max(
      wheat,
      Math.floor(finiteOr(parsed.totalCrops?.wheat, finiteOr(parsed.totalWheat, wheat))),
    );
    const totalApple = Math.max(apple, Math.floor(finiteOr(parsed.totalCrops?.apple, apple)));

    const runWheat = Math.max(
      0,
      Math.floor(finiteOr(parsed.runCropsHarvested?.wheat, totalWheat)),
    );
    const runApple = Math.max(
      0,
      Math.floor(finiteOr(parsed.runCropsHarvested?.apple, totalApple)),
    );

    const amber = Math.max(0, Math.floor(finiteOr(parsed.amber, 0)));
    const totalAmber = Math.max(amber, Math.floor(finiteOr(parsed.totalAmber, amber)));
    const prestigeCount = Math.max(0, Math.floor(finiteOr(parsed.prestigeCount, 0)));
    const runLevel = Math.max(1, Math.floor(finiteOr(parsed.runLevel, 1)));
    const runXp = Math.max(0, Math.floor(finiteOr(parsed.runXp, 0)));

    const unlockedSet = getUnlockedSet(prestigeUpgrades.extra_plot);
    const plots =
      Array.isArray(parsed.plots) && parsed.plots.length === PLOT_COUNT
        ? parsed.plots.map((p, i) => {
            const crop: CropId = p?.crop === 'apple' ? 'apple' : 'wheat';
            return {
              ...fresh.plots[i],
              ...p,
              index: i,
              unlocked: unlockedSet.has(i),
              crop,
              wetness: Math.max(0, Math.min(1, finiteOr(p?.wetness, 0))),
              hp: Math.max(0, finiteOr(p?.hp, fresh.plots[i].maxHp)),
              maxHp: Math.max(1, finiteOr(p?.maxHp, fresh.plots[i].maxHp)),
              giant: Boolean(p?.giant),
              growth: Math.max(0, finiteOr(p?.growth, 0)),
              maxGrowth: Math.max(0.5, finiteOr(p?.maxGrowth, fresh.plots[i].maxGrowth)),
              stubbleTimer: Math.max(0, finiteOr(p?.stubbleTimer, 0)),
            };
          })
        : fresh.plots;

    return {
      ...fresh,
      currentWave,
      maxWaveUnlocked,
      waveProgress: Math.max(0, Math.floor(finiteOr(parsed.waveProgress, 0))),
      autoAdvanceWave: parsed.autoAdvanceWave ?? true,
      crops: { wheat, apple },
      runCropsHarvested: { wheat: runWheat, apple: runApple },
      totalCrops: { wheat: totalWheat, apple: totalApple },
      totalReaped: Math.max(0, Math.floor(finiteOr(parsed.totalReaped, 0))),
      bestCombo: Math.max(0, Math.floor(finiteOr(parsed.bestCombo, 0))),
      harvestCombo: 0,
      harvestComboTimer: 0,
      lastReapedTile: null,
      bloomCombo: 0,
      bloomComboTimer: 0,
      runLevel,
      runXp,
      amber,
      totalAmber,
      prestigeCount,
      defeatedBosses,
      upgrades,
      prestigeUpgrades,
      plots,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        reducedMotion: parsed.settings?.reducedMotion ?? false,
      },
      lastSavedAt: Math.max(0, finiteOr(parsed.lastSavedAt, Date.now())),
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
    return raw ? deserializeState(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalStorageSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
