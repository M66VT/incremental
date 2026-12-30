import { describe, expect, it } from 'vitest';
import {
  FRENZY_COMBO_CHARGE,
  COMBO_WINDOW_STEP_PCT,
  FRENZY_DAMAGE_MULTIPLIER,
  FRENZY_GROWTH_MULTIPLIER,
  FRENZY_LEVEL_SECONDS,
  FRENZY_YIELD_MULTIPLIER,
  HARVEST_COMBO_WINDOW_SECONDS,
  PRESTIGE_UPGRADES,
  UPGRADES,
} from './config';
import {
  createInitialState,
  getComboMaxBonusAtLevel,
  getComboStepBonusPctAtLevel,
  getComboWindowSeconds,
  getComboYieldMultiplier,
  getEstimatedBossDps,
  getExpectedHarvestYield,
  getFrenzySeconds,
  getFrenzyTarget,
  getGrowthSpeedMultiplier,
  isFrenzyActive,
  isHarvestComboUnlocked,
  stepSimulation,
  strikePlot,
} from './simulation';
import { openPlots, ripen, stateAfter } from './testStates';
import type { ActionSource, FieldEvent, GameState } from './types';

function reap(state: GameState, index: number, events: FieldEvent[] = [], source: ActionSource = 'player'): void {
  ripen(state, index);
  strikePlot(state, index, 1, 0, events, () => 0.99, source);
}

/** Reaps two plots in turn. The wave is an old one, so that the field is never replaced. */
function comboState(): { state: GameState; a: number; b: number } {
  const state = stateAfter('orchard_boar');
  state.maxWaveUnlocked = 2;
  const [a, b] = openPlots(state);
  return { state, a, b };
}

describe('Harvest Combo', () => {
  it('opens with the Boar', () => {
    const state = createInitialState(() => 0.5);
    reap(state, 12);
    expect(isHarvestComboUnlocked(state)).toBe(false);
    expect(state).toMatchObject({ harvestCombo: 0, frenzyCharge: 0 });
    expect(isHarvestComboUnlocked(stateAfter('orchard_boar'))).toBe(true);
  });

  it('rises only when the player reaps another plot in time', () => {
    const { state, a, b } = comboState();
    reap(state, a);
    expect(state.harvestCombo).toBe(1);
    reap(state, b, [], 'bee'); // Neither helps nor breaks it
    expect(state.harvestCombo).toBe(1);
    reap(state, b);
    expect(state.harvestCombo).toBe(2);
    reap(state, a);
    expect(state).toMatchObject({ harvestCombo: 3, bestCombo: 3 });
    reap(state, a); // Same plot twice
    expect(state.harvestCombo).toBe(1);
    reap(state, b);
    stepSimulation(state, getComboWindowSeconds(state) + 0.01, [], () => 0.99);
    expect(state).toMatchObject({ harvestCombo: 0, lastReapedTile: null, bestCombo: 3 });
  });

  it('adds yield at each step up to a ceiling, both raised by Prestige', () => {
    for (const level of [0, PRESTIGE_UPGRADES.prestige_combo.maxLevel]) {
      expect(getComboYieldMultiplier(1, level)).toBe(1);
      expect(getComboYieldMultiplier(2, level)).toBeCloseTo(1 + getComboStepBonusPctAtLevel(level) / 100, 4);
      expect(getComboYieldMultiplier(1e6, level)).toBeCloseTo(1 + getComboMaxBonusAtLevel(level), 4);
    }
    const max = PRESTIGE_UPGRADES.prestige_combo.maxLevel;
    expect(getComboStepBonusPctAtLevel(max)).toBeGreaterThan(getComboStepBonusPctAtLevel(0));
    expect(getComboMaxBonusAtLevel(max)).toBeGreaterThan(getComboMaxBonusAtLevel(0));
  });

  it('lasts longer with the Bench', () => {
    const { state } = comboState();
    const { maxLevel } = UPGRADES.combo_window;
    state.upgrades.combo_window = maxLevel;
    const bonus = 1 + (maxLevel * COMBO_WINDOW_STEP_PCT) / 100;
    expect(getComboWindowSeconds(state)).toBeCloseTo(HARVEST_COMBO_WINDOW_SECONDS * bonus, 6);
  });
});

describe('Harvest Frenzy', () => {
  /** Alternates two plots until the Frenzy starts, and returns the number of reaps. */
  function chargeUp(state: GameState, a: number, b: number, events: FieldEvent[] = []): number {
    let reaps = 0;
    while (!isFrenzyActive(state) && reaps < 1000) {
      reap(state, reaps % 2 ? b : a, events);
      reaps += 1;
    }
    return reaps;
  }

  it('starts after enough chained reaps of the player, then stops charging', () => {
    const { state, a, b } = comboState();
    const events: FieldEvent[] = [];
    const target = getFrenzyTarget(state);
    expect(chargeUp(state, a, b, events)).toBe(1 + Math.ceil((target - 1) / FRENZY_COMBO_CHARGE)); // The first reap starts the chain
    const seconds = getFrenzySeconds(state);
    expect(events).toContainEqual({ kind: 'frenzy_start', seconds });
    expect(state).toMatchObject({ frenzyCharge: 0, frenzyTimer: seconds });
    expect(state.lifetime.frenzies).toBe(1);

    reap(state, a);
    reap(state, b);
    expect(state.frenzyCharge).toBe(0);
    stepSimulation(state, seconds - 0.1, [], () => 0.99);
    expect(isFrenzyActive(state)).toBe(true);
    stepSimulation(state, 0.2, [], () => 0.99);
    expect(state.frenzyTimer).toBe(0);
    reap(state, a);
    reap(state, b);
    expect(state.frenzyCharge).toBeGreaterThan(0);
  });

  it('charges more slowly without a combo, and never with the bees', () => {
    const { state, a, b } = comboState();
    reap(state, a, [], 'bee');
    reap(state, b, [], 'bee');
    expect(state.frenzyCharge).toBe(0);
    for (let i = 0; i < 5; i++) reap(state, a);
    expect(state.frenzyCharge).toBe(5);
  });

  it('boosts field damage, growth and harvest, but not Boss fights', () => {
    const { state, a } = comboState();
    const read = () => {
      const events: FieldEvent[] = [];
      Object.assign(state.plots[a], { stage: 'mature', hp: 1e9, maxHp: 1e9, playerHits: 0 });
      strikePlot(state, a, 1, 0, events, () => 0.99);
      const [hit] = events;
      return {
        damage: hit.kind === 'hit' ? hit.damage : 0,
        growth: getGrowthSpeedMultiplier(state),
        harvest: getExpectedHarvestYield(state, 'wheat'),
        boss: getEstimatedBossDps(state),
      };
    };
    const calm = read();
    state.frenzyTimer = 1;
    const frenzy = read();
    expect(frenzy.damage / calm.damage).toBeCloseTo(FRENZY_DAMAGE_MULTIPLIER, 6);
    expect(frenzy.growth / calm.growth).toBeCloseTo(FRENZY_GROWTH_MULTIPLIER, 6);
    expect(frenzy.harvest / calm.harvest).toBeCloseTo(FRENZY_YIELD_MULTIPLIER, 6);
    expect(frenzy.boss).toBe(calm.boss);
  });

  it('lasts longer with Prestige and asks for more on a bigger field', () => {
    const { state } = comboState();
    const seconds = getFrenzySeconds(state);
    state.prestigeUpgrades.prestige_frenzy = 5;
    expect(getFrenzySeconds(state)).toBeCloseTo(seconds + 5 * FRENZY_LEVEL_SECONDS, 6);
    const target = getFrenzyTarget(state);
    state.prestigeUpgrades.extra_plot = PRESTIGE_UPGRADES.extra_plot.maxLevel;
    expect(getFrenzyTarget(state)).toBeGreaterThan(target);
  });
});
