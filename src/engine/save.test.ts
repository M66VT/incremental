import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SAVE_STORAGE_KEY,
  deserializeState,
  loadBackupSave,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeState,
} from './save';
import { createInitialState } from './simulation';

describe('Save safety', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['corrupted', '{"version":216,"cro'],
    ['from a newer version', JSON.stringify({ ...createInitialState(), version: 9999 })],
  ])('keeps a backup of a save that is %s', (_label, raw) => {
    localStorage.setItem(SAVE_STORAGE_KEY, raw);
    expect(loadFromLocalStorage()).toBeNull();

    // The fresh game auto-saves over the main slot: the backup must survive
    saveToLocalStorage(createInitialState());
    expect(loadFromLocalStorage()).not.toBeNull();
    expect(loadBackupSave()).toBe(raw);
  });

  it('creates no backup for a readable save', () => {
    saveToLocalStorage(createInitialState());
    expect(loadFromLocalStorage()).not.toBeNull();
    expect(loadBackupSave()).toBeNull();
  });

  it.each([true, false])('derives vibration from reduced motion (%s) in older saves', (reduced) => {
    const parsed = JSON.parse(serializeState(createInitialState()));
    parsed.settings = { soundEnabled: true, reducedMotion: reduced };
    expect(deserializeState(JSON.stringify(parsed))?.settings.hapticsEnabled).toBe(!reduced);
  });

  it('repairs an unknown plot stage that would block the field forever', () => {
    const parsed = JSON.parse(serializeState(createInitialState()));
    parsed.plots[12].stage = 'unknown';
    expect(deserializeState(JSON.stringify(parsed))?.plots[12].stage).toBe('growing');
  });

  it('keeps lifetime counters and starts them at zero in older saves', () => {
    const state = createInitialState();
    state.lifetime.giants = 7;
    const parsed = JSON.parse(serializeState(state));
    expect(deserializeState(JSON.stringify(parsed))?.lifetime.giants).toBe(7);
    parsed.lifetime.giants = 'oops';
    expect(deserializeState(JSON.stringify(parsed))?.lifetime.giants).toBe(0);
    delete parsed.lifetime;
    expect(deserializeState(JSON.stringify(parsed))?.lifetime).toEqual(
      createInitialState().lifetime,
    );
  });
});
