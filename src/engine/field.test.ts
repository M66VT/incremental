import { describe, expect, it } from 'vitest';
import {
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  PRESTIGE_UPGRADES,
  STUBBLE_DURATION_SECONDS,
  UPGRADES,
  UPGRADE_ORDER,
  getWaveConfig,
} from './config';
import {
  createInitialState,
  getGiantChance,
  getGiantChanceAtLevel,
  getHarvestXp,
  getMarketSellValue,
  getOrthogonalNeighbors,
  getPrestigeGiantChanceAtLevel,
  getScytheDamage,
  getScytheDamageAtLevel,
  getUnlockedPlotCount,
  getWaterSplashRatio,
  getWaterSurge,
  getXpForNextLevel,
  interactPlot,
  isBenchUpgradeRevealed,
  isMarketUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
  stepSimulation,
  strikePlot,
  waterPlot,
} from './simulation';
import { openBarnPlots, openPlots, ripen, stateAfter } from './testStates';
import type { FieldEvent } from './types';

const noLuck = () => 0.99;

describe('First minutes', () => {
  it('start with one ripe plot, one damage and nothing open', () => {
    const state = createInitialState(() => 0.5);
    expect(state).toMatchObject({ currentWave: 1, maxWaveUnlocked: 1, bestWave: 1, runLevel: 1, runXp: 0 });
    expect(openPlots(state)).toEqual([12]);
    expect(getUnlockedPlotCount(state)).toBe(1);
    expect(getScytheDamage(state)).toBe(getScytheDamageAtLevel(0));
    expect(getWaterSplashRatio(state)).toBe(0);
    expect(getGiantChance(state)).toBe(0);
    for (const open of [isPrestigeUnlocked, isShopUnlocked, isMarketUnlocked]) expect(open(state)).toBe(false);
    expect(getMarketSellValue(state, 'wheat', 0)).toBe(0);

    const events: FieldEvent[] = [];
    expect(strikePlot(state, 12, 1, 0, events, () => 0)).toBe(true);
    expect(events[0]).toMatchObject({ kind: 'hit', crit: false, damage: getScytheDamage(state) });
  });

  it('give XP and levels from the very first harvests', () => {
    const state = createInitialState(() => 0.5);
    const events: FieldEvent[] = [];
    let earned = 0;
    for (let i = 0; i < 40; i++) {
      ripen(state, 12);
      earned += getHarvestXp(state, state.plots[12].crop);
      interactPlot(state, 12, 1, 0, events, noLuck);
    }
    expect(state.runLevel).toBeGreaterThan(1);
    const levels = events.flatMap((e) => (e.kind === 'level_up' ? [e.level] : []));
    expect(levels).toEqual(Array.from({ length: state.runLevel - 1 }, (_, i) => i + 2));
    // Only the levels that open something at the Bench are announced as such
    const minLevels = UPGRADE_ORDER.filter((id) => isBenchUpgradeRevealed(state, id)).map((id) => UPGRADES[id].minRunLevel);
    for (const e of events) if (e.kind === 'level_up') expect(e.opensUpgrade).toBe(minLevels.includes(e.level));
    let spent = state.runXp;
    for (let level = 1; level < state.runLevel; level++) spent += getXpForNextLevel(level);
    expect(spent).toBe(earned);
  });
});

describe('Watering', () => {
  it('grows the plot, and its neighbors once the splash is bought', () => {
    const state = openBarnPlots(stateAfter('orchard_boar'), 3);
    const [first] = openPlots(state);
    const second = getOrthogonalNeighbors(first).find((i) => state.plots[i].unlocked)!;
    for (const i of [first, second]) {
      Object.assign(state.plots[i], { stage: 'growing', growth: 0, maxGrowth: 1000, wetness: 0 });
    }
    const surge = getWaterSurge(state);
    expect(waterPlot(state, first, [], noLuck)).toBe(true);
    expect(state.plots[first].growth).toBeCloseTo(surge, 6);
    expect(state.plots[first].wetness).toBe(1);
    expect(state.plots[second].growth).toBe(0);

    state.upgrades.water_splash = 5;
    const events: FieldEvent[] = [];
    waterPlot(state, first, events, noLuck);
    expect(state.plots[second].growth).toBeCloseTo(surge * getWaterSplashRatio(state), 6);
    expect(events).toContainEqual(expect.objectContaining({ kind: 'water', tileIndex: second, splash: true }));
  });

  it('does nothing on ripe or locked plots', () => {
    const state = createInitialState();
    expect(waterPlot(state, 12)).toBe(false);
    expect(waterPlot(state, 0)).toBe(false);
    expect(interactPlot(state, 0)).toBe(false);
    expect(interactPlot(state, -1)).toBe(false);
  });
});

describe('Clearing the field', () => {
  it('replants only once every open plot is cut', () => {
    const state = openBarnPlots(stateAfter('orchard_boar'), 3);
    state.bestWave = 1; // No rush: the field stays the same
    const open = openPlots(state);
    expect(open.length).toBeGreaterThan(1);
    const stages = () => open.map((i) => state.plots[i].stage);
    for (const index of open) {
      stepSimulation(state, STUBBLE_DURATION_SECONDS * 5, [], noLuck);
      ripen(state, index);
      strikePlot(state, index, 1, 0, [], noLuck);
      expect(state.plots[index].stage).toBe('stubble');
    }
    expect(stages().every((s) => s === 'stubble')).toBe(true);
    const events: FieldEvent[] = [];
    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.1, events, noLuck);
    expect(stages().every((s) => s === 'growing')).toBe(true);
    expect(events.filter((e) => e.kind === 'replant')).toHaveLength(open.length);
  });
});

describe('Giant crops', () => {
  it('add up the Bench and Prestige chances', () => {
    const state = createInitialState();
    const bench = UPGRADES.giant_chance.maxLevel;
    const prestige = PRESTIGE_UPGRADES.prestige_giant.maxLevel;
    state.upgrades.giant_chance = bench;
    state.prestigeUpgrades.prestige_giant = prestige;
    const total = getGiantChanceAtLevel(bench) + getPrestigeGiantChanceAtLevel(prestige);
    expect(getGiantChance(state)).toBeCloseTo(total, 6);
    expect(total).toBeLessThan(0.6);
  });

  it('are tougher and richer, and count as one harvest', () => {
    const state = createInitialState(() => 0.5);
    state.upgrades.giant_chance = UPGRADES.giant_chance.maxLevel;
    const plot = state.plots[12];
    Object.assign(plot, { stage: 'growing', growth: plot.maxGrowth - 0.1 });
    stepSimulation(state, 0.5, [], () => 0);
    expect(plot).toMatchObject({ stage: 'mature', giant: true });
    expect(plot.maxHp).toBe(getWaveConfig(1).baseHp * GIANT_HP_MULTIPLIER);

    plot.hp = 0.1;
    const events: FieldEvent[] = [];
    const xpGained = getHarvestXp(state, 'wheat') * GIANT_XP_MULTIPLIER;
    strikePlot(state, 12, 1, 0, events, noLuck);
    expect(events).toContainEqual(
      expect.objectContaining({ kind: 'reap', giant: true, amount: GIANT_YIELD_MULTIPLIER, xpGained }),
    );
    expect(state.waveProgress).toBe(1);
    expect(plot.giant).toBe(false);
  });
});
