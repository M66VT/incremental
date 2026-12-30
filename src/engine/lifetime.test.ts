import { describe, expect, it } from 'vitest';
import {
  activateItem,
  catchButterfly,
  createInitialState,
  maybeSpawnButterfly,
  simulateOfflineProgress,
  stepSimulation,
  strikePlot,
} from './simulation';
import { stateAfter } from './testStates';

describe('Lifetime counters', () => {
  it('count strikes, harvests, giants and golden crops', () => {
    const state = createInitialState();
    Object.assign(state.plots[12], { stage: 'mature', giant: true, golden: true, hp: 1e6 });
    strikePlot(state, 12);
    state.plots[12].hp = 0.1;
    strikePlot(state, 12);
    expect(state.lifetime).toMatchObject({ strikes: 2, harvests: 1, giants: 1, goldens: 1, crits: 0 });
    expect(state.totalReaped).toBe(1);
  });

  it('count critical hits', () => {
    const state = stateAfter('granary_rat_king');
    state.millUpgrades.mill_crit = 1;
    Object.assign(state.plots[12], { stage: 'mature', hp: 1e6 });
    strikePlot(state, 12, 1, 0, [], () => 0);
    strikePlot(state, 12, 1, 0, [], () => 0.99);
    expect(state.lifetime).toMatchObject({ strikes: 2, crits: 1 });
  });

  it('count butterflies, items and time', () => {
    const state = stateAfter('copper_fox');
    expect(maybeSpawnButterfly(state, [], () => 0)).toBe(true);
    catchButterfly(state, state.butterflies[0]);
    activateItem(state, 'wide_scythe');
    stepSimulation(state, 2, [], () => 0.99);
    simulateOfflineProgress(state, 90, () => 0.99);
    expect(state.lifetime).toMatchObject({
      butterfliesSeen: 2,
      butterfliesCaught: 1,
      itemsUsed: 1,
      activeSeconds: 2,
      offlineSeconds: 90,
    });
  });
});
