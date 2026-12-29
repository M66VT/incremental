import { describe, expect, it } from 'vitest';
import { BARREL_FILL_SECONDS, BARREL_MAX_PEARLS } from './config';
import { deserializeState, serializeState } from './save';
import {
  claimBarrel,
  createInitialState,
  getBarrelPearls,
  isBarrelFull,
  simulateOfflineProgress,
  stepSimulation,
} from './simulation';

const PER_PEARL = BARREL_FILL_SECONDS / BARREL_MAX_PEARLS;

function openShop() {
  const state = createInitialState();
  state.defeatedBosses.push('amber_marmot');
  return state;
}

describe('Dew Barrel', () => {
  it('stays empty until the Dew Shop is unlocked', () => {
    const state = createInitialState();
    stepSimulation(state, PER_PEARL * 2);
    expect(state.barrelTimer).toBe(0);
    expect(claimBarrel(state)).toBe(0);
  });

  it('fills with small live steps, then stops once full', () => {
    const state = openShop();
    for (let i = 0; i < PER_PEARL * 10; i++) stepSimulation(state, 0.1);
    expect(getBarrelPearls(state)).toBe(1);
    stepSimulation(state, BARREL_FILL_SECONDS * 2);
    expect(isBarrelFull(state)).toBe(true);
    expect(getBarrelPearls(state)).toBe(BARREL_MAX_PEARLS);
  });

  it('keeps the Pearl being formed when emptied early', () => {
    const state = openShop();
    stepSimulation(state, PER_PEARL * 2.5);
    const events: Parameters<typeof claimBarrel>[1] = [];
    expect(claimBarrel(state, events)).toBe(2);
    expect(state.pearls).toBe(2);
    expect(state.totalPearls).toBe(2);
    expect(state.barrelTimer).toBe(PER_PEARL * 0.5);
    expect(events).toEqual([{ kind: 'barrel_claim', amount: 2 }]);
    expect(claimBarrel(state)).toBe(0);
  });

  it('fills while away and is reported, up to a full barrel', () => {
    const state = openShop();
    expect(simulateOfflineProgress(state, PER_PEARL * 3)?.barrelPearlsAfter).toBe(3);
    expect(simulateOfflineProgress(state, BARREL_FILL_SECONDS * 2)?.barrelPearlsAfter).toBe(
      BARREL_MAX_PEARLS,
    );
  });

  it('is saved, clamped, and starts empty in older saves', () => {
    const state = openShop();
    state.barrelTimer = 500;
    const raw = serializeState(state);
    expect(deserializeState(raw)?.barrelTimer).toBe(500);
    const { barrelTimer: _old, ...older } = JSON.parse(raw);
    expect(deserializeState(JSON.stringify(older))?.barrelTimer).toBe(0);
    const tampered = JSON.stringify({ ...older, barrelTimer: 1e12 });
    expect(deserializeState(tampered)?.barrelTimer).toBe(BARREL_FILL_SECONDS);
  });
});
