import { SAVE_VERSION } from './config';
import { createInitialState } from './simulation';
import type { GameState } from './types';

export const SAVE_STORAGE_KEY = 'mill_harvest_save_v4';

export function serializeState(state: GameState): string {
  return JSON.stringify({ ...state, lastSavedAt: Date.now() });
}

export function deserializeState(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== SAVE_VERSION) return null;
    if (!parsed.currentRun || !parsed.allRun) return null;

    const fresh = createInitialState(parsed.lastSavedAt ?? Date.now());
    return {
      ...fresh,
      ...parsed,
      currentRun: {
        ...fresh.currentRun,
        ...parsed.currentRun,
        crops: { ...fresh.currentRun.crops, ...parsed.currentRun.crops },
        goods: { ...fresh.currentRun.goods, ...parsed.currentRun.goods },
        benchLevels: { ...fresh.currentRun.benchLevels, ...parsed.currentRun.benchLevels },
      },
      allRun: {
        ...fresh.allRun,
        ...parsed.allRun,
        almanacLevels: { ...fresh.allRun.almanacLevels, ...parsed.allRun.almanacLevels },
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
      },
      settings: {
        ...fresh.settings,
        ...parsed.settings,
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
    if (!raw) return null;
    return deserializeState(raw);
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
