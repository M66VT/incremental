import { describe, expect, it } from 'vitest';
import {
  GOLDEN_BASE_CHANCE,
  GOLDEN_PLOT_BASE_COUNT,
  GOLDEN_PLOT_CHANCE_MULTIPLIER,
  GOLDEN_PLOT_YIELD_MULTIPLIER,
  GOLDEN_XP_MULTIPLIER,
  GOLDEN_YIELD_MULTIPLIER,
  PRESTIGE_UPGRADES,
} from './config';
import {
  createInitialState,
  getExpectedHarvestYield,
  getGoldenChance,
  getGoldenPlotCapacity,
  getHarvestXp,
  stepSimulation,
  strikePlot,
  toggleGoldenPlot,
} from './simulation';
import { openPlots, ripen, stateAfter } from './testStates';
import type { FieldEvent } from './types';

describe('Golden crops', () => {
  it('appear with the Stag, more often with Prestige', () => {
    expect(getGoldenChance(createInitialState())).toBe(0);
    const state = stateAfter('gilded_stag');
    expect(getGoldenChance(state)).toBeCloseTo(GOLDEN_BASE_CHANCE, 6);
    state.prestigeUpgrades.prestige_golden = PRESTIGE_UPGRADES.prestige_golden.maxLevel;
    expect(getGoldenChance(state)).toBeGreaterThan(GOLDEN_BASE_CHANCE);
    expect(getGoldenChance(state) * GOLDEN_PLOT_CHANCE_MULTIPLIER).toBeLessThan(1);
  });

  it('are rolled when ripe, worth more and counted', () => {
    const state = stateAfter('gilded_stag');
    const [index] = openPlots(state);
    const plot = state.plots[index];
    Object.assign(plot, { stage: 'growing', growth: plot.maxGrowth - 0.01, golden: false });
    const bloom: FieldEvent[] = [];
    stepSimulation(state, 0.05, bloom, () => 0);
    expect(plot.golden).toBe(true);
    expect(bloom).toContainEqual(expect.objectContaining({ kind: 'bloom', tileIndex: index, golden: true }));

    const amount = getExpectedHarvestYield(state, plot.crop, 1, { golden: true });
    expect(amount / getExpectedHarvestYield(state, plot.crop)).toBeCloseTo(GOLDEN_YIELD_MULTIPLIER, 6);
    const xpGained = getHarvestXp(state, plot.crop) * GOLDEN_XP_MULTIPLIER;
    ripen(state, index);
    plot.golden = true;
    const events: FieldEvent[] = [];
    strikePlot(state, index, 1, 0, events, () => 0.999);
    expect(events).toContainEqual(
      expect.objectContaining({ kind: 'reap', golden: true, amount: Math.floor(amount + 1e-9), xpGained }),
    );
    expect(plot.golden).toBe(false);
    expect(state.lifetime.goldens).toBe(1);
  });
});

describe('Golden plots', () => {
  it('open with the Scarecrow, up to a capacity raised by Prestige', () => {
    const closed = stateAfter('iron_mole');
    expect(getGoldenPlotCapacity(closed)).toBe(0);
    expect(toggleGoldenPlot(closed, openPlots(closed)[0])).toBe(false);

    const state = stateAfter('cursed_scarecrow');
    state.prestigeUpgrades.extra_plot = PRESTIGE_UPGRADES.extra_plot.maxLevel;
    for (const plot of state.plots.slice(0, 20)) plot.unlocked = true;
    expect(getGoldenPlotCapacity(state)).toBe(GOLDEN_PLOT_BASE_COUNT);
    for (let i = 0; i < GOLDEN_PLOT_BASE_COUNT; i++) expect(toggleGoldenPlot(state, i)).toBe(true);
    expect(toggleGoldenPlot(state, GOLDEN_PLOT_BASE_COUNT)).toBe(false);
    expect(toggleGoldenPlot(state, 24)).toBe(false); // Still locked
    expect(toggleGoldenPlot(state, 0)).toBe(true); // Gives one back
    expect(toggleGoldenPlot(state, GOLDEN_PLOT_BASE_COUNT)).toBe(true);
    expect(state.goldenPlots).toHaveLength(GOLDEN_PLOT_BASE_COUNT);
    state.prestigeUpgrades.prestige_golden_plot = 1;
    expect(toggleGoldenPlot(state, 0)).toBe(true);
  });

  it('yield more and turn golden more often, on their own tile only', () => {
    const state = stateAfter('cursed_scarecrow');
    const [gilded, plain] = openPlots(state);
    toggleGoldenPlot(state, gilded);
    expect(getGoldenChance(state, gilded) / getGoldenChance(state, plain)).toBeCloseTo(GOLDEN_PLOT_CHANCE_MULTIPLIER, 4);
    state.upgrades.harvest_yield = 60;
    const reap = (index: number) => {
      ripen(state, index);
      state.plots[index].crop = 'wheat';
      const before = state.crops.wheat;
      strikePlot(state, index, 1, 0, [], () => 0.999, 'bee');
      return state.crops.wheat - before;
    };
    const expected = getExpectedHarvestYield(state, 'wheat', 1, { goldenPlot: true });
    expect(expected / getExpectedHarvestYield(state, 'wheat')).toBeCloseTo(GOLDEN_PLOT_YIELD_MULTIPLIER, 6);
    expect(reap(gilded)).toBe(Math.floor(expected));
    expect(reap(plain)).toBe(Math.floor(getExpectedHarvestYield(state, 'wheat')));
  });
});
