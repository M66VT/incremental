import { describe, expect, it } from 'vitest';
import { BARN_UPGRADES, CROP_ORDER, PLOT_COUNT, PLOT_EXPANSION_ORDER } from './config';
import { deserializeState, serializeState } from './save';
import {
  buyBarnUpgrade,
  canBuyBarnUpgrade,
  createInitialState,
  getBarnPrice,
  getBarnUpgradeCost,
  getUnlockedPlotCount,
  hasAnyBarnAction,
  performPrestige,
} from './simulation';
import { openPlots, stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

/** Gives exactly what the next plot asks for. */
function fund(state: GameState): void {
  for (const { resource, amount } of getBarnPrice(state, 'barn_plot')) {
    if (resource === 'gold') state.gold = amount;
    else state.crops[resource] = amount;
  }
}

describe('Barn', () => {
  it('sells nothing before the Ram is beaten', () => {
    const state = createInitialState(() => 0.5);
    fund(state);
    expect(hasAnyBarnAction(state)).toBe(false);
    expect(buyBarnUpgrade(state, 'barn_plot')).toBe(false);
    expect(openPlots(state)).toHaveLength(1);
  });

  it('asks for every resource of the price, and takes exactly that', () => {
    const state = stateAfter('barn_ram');
    state.barnUpgrades.barn_plot = 12;
    fund(state);
    const price = getBarnPrice(state, 'barn_plot');
    expect(price.map(({ resource }) => resource)).toContain('gold');
    for (const { resource } of price) {
      const poor = structuredClone(state);
      if (resource === 'gold') poor.gold -= 1;
      else poor.crops[resource] -= 1;
      expect(canBuyBarnUpgrade(poor, 'barn_plot'), resource).toBe(false);
    }
    expect(buyBarnUpgrade(state, 'barn_plot')).toBe(true);
    expect(state.gold).toBe(0);
    for (const crop of CROP_ORDER) expect(state.crops[crop]).toBe(0);
  });

  it('opens plots one by one up to the whole field, for good', () => {
    const state = stateAfter('amber_dragon');
    expect(openPlots(state)).toHaveLength(1); // Bosses no longer give any
    for (let count = 2; count <= PLOT_COUNT; count++) {
      fund(state);
      const events: FieldEvent[] = [];
      expect(buyBarnUpgrade(state, 'barn_plot', events)).toBe(true);
      expect(events).toContainEqual({ kind: 'barn_upgrade', id: 'barn_plot', level: count - 1 });
      expect(events).toContainEqual({ kind: 'unlock_plots', indices: [PLOT_EXPANSION_ORDER[count - 1]] });
      expect(getUnlockedPlotCount(state)).toBe(count);
      expect(openPlots(state)).toEqual(PLOT_EXPANSION_ORDER.slice(0, count).sort((a, b) => a - b));
    }
    expect(getBarnUpgradeCost(state, 'barn_plot')).toBeNull();
    expect(canBuyBarnUpgrade(state, 'barn_plot')).toBe(false);
    expect(openPlots(deserializeState(serializeState(state))!)).toHaveLength(PLOT_COUNT);
    performPrestige(state);
    expect(openPlots(state)).toHaveLength(PLOT_COUNT);
  });

  it('always asks for Wheat, and for more of everything at each plot', () => {
    const { costs } = BARN_UPGRADES.barn_plot;
    expect(costs).toHaveLength(PLOT_COUNT - 1);
    costs.forEach((cost, i) => {
      expect(cost.crops.wheat).toBeGreaterThan(costs[i - 1]?.crops.wheat ?? 0);
      expect(cost.gold ?? 0).toBeGreaterThanOrEqual(costs[i - 1]?.gold ?? 0);
    });
  });
});
