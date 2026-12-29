import { describe, expect, it } from 'vitest';
import { PRESTIGE_UPGRADES } from './config';
import { deserializeState, serializeState } from './save';
import {
  buyPrestigeUpgrade,
  createInitialState,
  getScytheSweepRadiusPx,
  getUnlockedPlotCount,
  isPrestigeUpgradeUnlocked,
  performPrestige,
  recordBossVictory,
} from './simulation';
import type { GameState } from './types';

function beforeHedgehog(): GameState {
  const state = createInitialState(() => 0.5);
  state.defeatedBosses = [
    'amber_marmot',
    'orchard_boar',
    'copper_fox',
    'golden_crow',
    'granary_rat_king',
  ];
  state.amber = 1_000_000;
  return state;
}

describe('Prestige Palier 2', () => {
  it('opens with the Bramble Hedgehog', () => {
    const state = beforeHedgehog();
    expect(isPrestigeUpgradeUnlocked(state, 'prestige_sweep')).toBe(false);
    expect(buyPrestigeUpgrade(state, 'prestige_sweep')).toBe(false);
    expect(recordBossVictory(state, 'bramble_hedgehog')).toBe(true);
    for (const id of ['prestige_sweep', 'prestige_splash', 'prestige_butterfly'] as const) {
      expect(buyPrestigeUpgrade(state, id)).toBe(true);
    }
  });

  it('adds plots 6 to 9 once Palier 1 has given its own, and keeps them', () => {
    const state = beforeHedgehog();
    recordBossVictory(state, 'bramble_hedgehog');
    state.prestigeUpgrades.extra_plot = PRESTIGE_UPGRADES.extra_plot.maxLevel - 1;
    expect(buyPrestigeUpgrade(state, 'extra_plot_2')).toBe(false);
    expect(buyPrestigeUpgrade(state, 'extra_plot')).toBe(true);
    for (let i = 0; i < PRESTIGE_UPGRADES.extra_plot_2.maxLevel; i++) {
      expect(buyPrestigeUpgrade(state, 'extra_plot_2')).toBe(true);
    }
    const square = [6, 7, 8, 11, 12, 13, 16, 17, 18];
    const open = (s: GameState) => s.plots.filter((p) => p.unlocked).map((p) => p.index);
    expect(getUnlockedPlotCount(state)).toBe(9);
    expect(open(state)).toEqual(square);
    expect(open(deserializeState(serializeState(state))!)).toEqual(square);
    state.maxWaveUnlocked = 10;
    performPrestige(state);
    expect(open(state)).toEqual(square);
  });

  it('widens the scythe up to 50%', () => {
    const state = beforeHedgehog();
    const base = getScytheSweepRadiusPx(state, 50);
    state.prestigeUpgrades.prestige_sweep = PRESTIGE_UPGRADES.prestige_sweep.maxLevel;
    expect(getScytheSweepRadiusPx(state, 50)).toBeCloseTo(base * 1.5, 4);
  });
});
