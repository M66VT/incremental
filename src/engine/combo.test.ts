import { describe, expect, it } from 'vitest';
import {
  FRENZY_BEATEN_WAVE_SHARE,
  FRENZY_COMBO_CHARGE,
  COMBO_TIME_LEVEL_SECONDS,
  COMBO_WINDOW_STEP_PCT,
  FRENZY_DAMAGE_LEVEL_STEP,
  FRENZY_DAMAGE_MULTIPLIER,
  FRENZY_GROWTH_MULTIPLIER,
  FRENZY_LEVEL_SECONDS,
  FRENZY_YIELD_MULTIPLIER,
  HARVEST_COMBO_BASE_STEP_PCT,
  HARVEST_COMBO_MAX,
  HARVEST_COMBO_WINDOW_SECONDS,
  PRESTIGE_UPGRADES,
  TALENTS,
  UPGRADES,
} from './config';
import {
  createInitialState,
  getComboStepPct,
  getComboWindowSeconds,
  getComboYieldMultiplier,
  getFieldDamageMultiplier,
  getMaxCombo,
  getEstimatedBossDps,
  getExpectedHarvestYield,
  getFrenzyMultiplier,
  getFrenzySeconds,
  getFrenzyTarget,
  getGrowthSpeedMultiplier,
  isFrenzyActive,
  isHarvestComboUnlocked,
  stepSimulation,
  strikePlot,
} from './simulation';
import { openBarnPlots, openPlots, ripen, stateAfter } from './testStates';
import type { ActionSource, FieldEvent, GameState } from './types';

function reap(state: GameState, index: number, events: FieldEvent[] = [], source: ActionSource = 'player'): void {
  ripen(state, index);
  strikePlot(state, index, 1, 0, events, () => 0.99, source);
}

/** Reaps two plots in turn. The wave is an old one, so that the field is never replaced. */
function comboState(): { state: GameState; a: number; b: number } {
  const state = openBarnPlots(stateAfter('orchard_boar'), 2);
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

  it('adds yield at each step, more with Prestige and Talents', () => {
    const { state } = comboState();
    expect(getComboStepPct(state)).toBe(HARVEST_COMBO_BASE_STEP_PCT);
    expect(getComboYieldMultiplier(1, 2)).toBe(1);
    expect(getComboYieldMultiplier(6, 2)).toBeCloseTo(1.12, 4);
    state.talents.talent_combo = TALENTS.talent_combo.maxLevel;
    expect(getComboStepPct(state)).toBe(2 * HARVEST_COMBO_BASE_STEP_PCT);
    const before = getComboStepPct(state);
    state.prestigeUpgrades.prestige_combo = PRESTIGE_UPGRADES.prestige_combo.maxLevel;
    expect(getComboStepPct(state)).toBeGreaterThan(before);
  });

  it('goes on past the number of plots, up to its ceiling', () => {
    const { state, a, b } = comboState();
    for (let i = 0; i < 6; i++) reap(state, i % 2 ? b : a);
    expect(state.harvestCombo).toBe(6);
    expect(getMaxCombo(state)).toBe(HARVEST_COMBO_MAX);
    for (let i = 0; i < HARVEST_COMBO_MAX; i++) reap(state, i % 2 ? b : a);
    expect(state.harvestCombo).toBe(HARVEST_COMBO_MAX);
    reap(state, state.lastReapedTile!); // A full combo still breaks on the same plot
    expect(state.harvestCombo).toBe(1);
  });

  it('lasts longer with the Bench', () => {
    const { state } = comboState();
    const { maxLevel } = UPGRADES.combo_window;
    state.upgrades.combo_window = maxLevel;
    const bonus = 1 + (maxLevel * COMBO_WINDOW_STEP_PCT) / 100;
    expect(getComboWindowSeconds(state)).toBeCloseTo(HARVEST_COMBO_WINDOW_SECONDS * bonus, 6);
  });
});

describe('Combo and Frenzy of Prestige tier 3', () => {
  const farm = () => {
    const { a, b } = comboState();
    return { state: openBarnPlots(stateAfter('stone_tortoise'), 2), a, b };
  };

  it('gives more time, and more steps', () => {
    const { state } = farm();
    const [seconds, cap] = [getComboWindowSeconds(state), getMaxCombo(state)];
    state.prestigeUpgrades.prestige_combo_time = PRESTIGE_UPGRADES.prestige_combo_time.maxLevel;
    state.prestigeUpgrades.prestige_combo_cap = PRESTIGE_UPGRADES.prestige_combo_cap.maxLevel;
    expect(getComboWindowSeconds(state)).toBeCloseTo(
      seconds + PRESTIGE_UPGRADES.prestige_combo_time.maxLevel * COMBO_TIME_LEVEL_SECONDS,
      6,
    );
    expect(getMaxCombo(state)).toBe(cap + PRESTIGE_UPGRADES.prestige_combo_cap.maxLevel);
  });

  it('keeps a part of a lost combo, which still ends by itself', () => {
    const { state, a, b } = farm();
    state.prestigeUpgrades.prestige_second_wind = PRESTIGE_UPGRADES.prestige_second_wind.maxLevel;
    state.prestigeUpgrades.prestige_combo_cap = PRESTIGE_UPGRADES.prestige_combo_cap.maxLevel;
    for (let i = 0; i < 12; i++) reap(state, i % 2 ? b : a);
    expect(state.harvestCombo).toBe(12);
    stepSimulation(state, getComboWindowSeconds(state) + 0.01, [], () => 0.99);
    expect(state.harvestCombo).toBe(6);
    reap(state, a); // Goes on from there
    expect(state.harvestCombo).toBe(7);
    reap(state, a); // The same plot costs half of it
    expect(state.harvestCombo).toBe(3);
    for (let i = 0; i < 5; i++) stepSimulation(state, getComboWindowSeconds(state) + 0.01, [], () => 0.99);
    expect(state).toMatchObject({ harvestCombo: 0, harvestComboTimer: 0, lastReapedTile: null });
  });

  it('makes the Frenzy strike harder', () => {
    const { state } = farm();
    Object.assign(state, { frenzyTimer: 1, currentWave: state.maxWaveUnlocked });
    expect(getFieldDamageMultiplier(state)).toBe(FRENZY_DAMAGE_MULTIPLIER);
    state.prestigeUpgrades.prestige_ardor = PRESTIGE_UPGRADES.prestige_ardor.maxLevel;
    expect(getFieldDamageMultiplier(state)).toBeCloseTo(
      FRENZY_DAMAGE_MULTIPLIER + PRESTIGE_UPGRADES.prestige_ardor.maxLevel * FRENZY_DAMAGE_LEVEL_STEP,
      6,
    );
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

  it('pays the bees too, without rising or lasting longer thanks to them', () => {
    const reap = (combo: number) => {
      const state = stateAfter('golden_crow');
      Object.assign(state, { harvestCombo: combo, harvestComboTimer: combo > 0 ? 1 : 0, currentWave: 10, maxWaveUnlocked: 10 });
      state.goldenPlots = [];
      Object.assign(state.plots[12], { unlocked: true, stage: 'mature', crop: 'wheat', giant: false, golden: false, hp: 0.1, maxHp: 10 });
      strikePlot(state, 12, 1, 0, [], () => 0.999, 'bee');
      return state;
    };
    const alone = reap(0);
    const together = reap(20);
    expect(together.totalCrops.wheat).toBeGreaterThan(alone.totalCrops.wheat);
    expect(together).toMatchObject({ harvestCombo: 20, harvestComboTimer: 1 });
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
    state.currentWave = state.maxWaveUnlocked;
    const calm = read();
    state.frenzyTimer = 1;
    const frenzy = read();
    expect(frenzy.damage / calm.damage).toBeCloseTo(FRENZY_DAMAGE_MULTIPLIER, 6);
    expect(frenzy.growth / calm.growth).toBeCloseTo(FRENZY_GROWTH_MULTIPLIER, 6);
    expect(frenzy.harvest / calm.harvest).toBeCloseTo(FRENZY_YIELD_MULTIPLIER, 6);
    expect(frenzy.boss).toBe(calm.boss);
  });

  it('is weaker on the waves already beaten', () => {
    const { state } = comboState();
    Object.assign(state, { currentWave: 8, maxWaveUnlocked: 9 });
    expect(getFrenzyMultiplier(state, 3)).toBe(1);
    state.frenzyTimer = 1;
    expect(getFrenzyMultiplier(state, 3)).toBeCloseTo(1 + 2 * FRENZY_BEATEN_WAVE_SHARE, 6);
    state.currentWave = 9;
    expect(getFrenzyMultiplier(state, 3)).toBe(3);
  });

  it('lasts longer with Prestige and asks for more on a bigger field', () => {
    const { state } = comboState();
    const seconds = getFrenzySeconds(state);
    state.prestigeUpgrades.prestige_frenzy = 5;
    expect(getFrenzySeconds(state)).toBeCloseTo(seconds + 5 * FRENZY_LEVEL_SECONDS, 6);
    const target = getFrenzyTarget(state);
    openBarnPlots(state, 10);
    expect(getFrenzyTarget(state)).toBeGreaterThan(target);
  });
});
