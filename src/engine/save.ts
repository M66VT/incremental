import { PLOT_COUNT, SAVE_VERSION, UPGRADE_ORDER, UPGRADES } from './config';
import { createInitialState } from './simulation';
import type { GameState, UpgradeId } from './types';

export const SAVE_STORAGE_KEY = 'epi_ambre_v2_save';

function finiteOr(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

export function serializeState(state: GameState): string {
  return JSON.stringify({
    ...state,
    version: SAVE_VERSION,
  });
}

export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_VERSION) {
      return null;
    }

    const fresh = createInitialState();
    const upgrades = { ...fresh.upgrades };
    const rawUpgrades = parsed.upgrades as Record<string, unknown> | undefined;
    for (const id of UPGRADE_ORDER) {
      const n = Math.floor(finiteOr(rawUpgrades?.[id], 0));
      upgrades[id as UpgradeId] = Math.max(0, Math.min(UPGRADES[id].maxLevel, n));
    }

    const plots =
      Array.isArray(parsed.plots) && parsed.plots.length === PLOT_COUNT
        ? parsed.plots.map((p, i) => ({
            ...fresh.plots[i],
            ...p,
            index: i,
            wetness: Math.max(0, Math.min(1, finiteOr(p?.wetness, 0))),
            hp: Math.max(0, finiteOr(p?.hp, fresh.plots[i].maxHp)),
            maxHp: Math.max(1, finiteOr(p?.maxHp, fresh.plots[i].maxHp)),
            growth: Math.max(0, finiteOr(p?.growth, 0)),
            maxGrowth: Math.max(0.5, finiteOr(p?.maxGrowth, fresh.plots[i].maxGrowth)),
            stubbleTimer: Math.max(0, finiteOr(p?.stubbleTimer, 0)),
          }))
        : fresh.plots;

    return {
      ...fresh,
      wheat: Math.max(0, Math.floor(finiteOr(parsed.wheat, 0))),
      totalWheat: Math.max(0, Math.floor(finiteOr(parsed.totalWheat, 0))),
      totalReaped: Math.max(0, Math.floor(finiteOr(parsed.totalReaped, 0))),
      bestCombo: Math.max(0, Math.floor(finiteOr(parsed.bestCombo, 0))),
      harvestCombo: 0,
      harvestComboTimer: 0,
      bloomCombo: 0,
      bloomComboTimer: 0,
      upgrades,
      plots,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        reducedMotion: parsed.settings?.reducedMotion ?? false,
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
