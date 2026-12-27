import { describe, expect, it } from 'vitest';
import { STUBBLE_DURATION_SECONDS } from './config';
import { deserializeState, serializeState } from './save';
import {
  buyUpgrade,
  createInitialState,
  getScytheDamage,
  interactPlot,
  stepSimulation,
  strikePlot,
  waterPlot,
} from './simulation';
import type { FieldEvent } from './types';

describe('V2 Brique #1 — Tactile watering, blooming, hitting & reaping engine', () => {
  it('starts with a centered 3x3 field (9 unlocked plots) including ready-to-reap and growing plots', () => {
    const state = createInitialState(() => 0.5);
    const unlocked = state.plots.filter((p) => p.unlocked);
    expect(unlocked.length).toBe(9);
    expect(unlocked.some((p) => p.stage === 'mature')).toBe(true);
    expect(unlocked.some((p) => p.stage === 'growing')).toBe(true);
  });

  it('waters soil to wet state, accelerates growth, and triggers domino Bloom Splash onto neighbors', () => {
    const state = createInitialState(() => 0.5);
    const center = state.plots[12];
    const right = state.plots[13];
    center.stage = 'growing';
    center.growth = center.maxGrowth - 0.2;
    right.stage = 'growing';
    right.growth = right.maxGrowth * 0.5;
    right.wetness = 0;

    const events: FieldEvent[] = [];
    expect(waterPlot(state, 12, events, () => 0.5)).toBe(true);

    expect(center.stage).toBe('mature');
    expect(right.wetness).toBeGreaterThan(0.5);
    expect(right.growth).toBeGreaterThan(right.maxGrowth * 0.65);
    const bloomEv = events.find((e) => e.kind === 'bloom' && e.tileIndex === 12);
    expect(bloomEv && bloomEv.kind === 'bloom' && bloomEv.splashedNeighbors.includes(13)).toBe(true);
  });

  it('deals directional scythe damage, triggers crits, reaps into stubble, builds combo, and auto-replants', () => {
    const state = createInitialState(() => 0.5);
    const plot = state.plots[6];
    plot.stage = 'mature';
    plot.variant = 'normal';
    plot.hp = 30;
    plot.maxHp = 30;

    const events: FieldEvent[] = [];
    // Critical hit deals 2.2x damage (22 dmg at lvl 0)
    expect(strikePlot(state, 6, 1, 0, events, () => 0.01)).toBe(true);
    expect(plot.hp).toBe(8);
    expect(events.some((e) => e.kind === 'hit' && e.crit)).toBe(true);

    // Second hit reaps the plot into freshly cut stubble & awards wheat + combo
    expect(interactPlot(state, 6, 1, 0.2, events, () => 0.99)).toBe(true);
    expect(plot.stage).toBe('stubble');
    expect(state.wheat).toBeGreaterThanOrEqual(1);
    expect(state.harvestCombo).toBe(1);
    expect(events.some((e) => e.kind === 'reap' && e.tileIndex === 6)).toBe(true);

    // Stepping past stubble duration automatically replants a fresh sprout
    const replantEv: FieldEvent[] = [];
    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.05, replantEv, () => 0.5);
    expect(plot.stage).toBe('growing');
    expect(replantEv.some((e) => e.kind === 'replant' && e.tileIndex === 6)).toBe(true);
  });

  it('buys upgrades, expands field from 3x3 to 4x4 to 5x5, and round-trips v2 saves safely', () => {
    const state = createInitialState(() => 0.5);
    state.wheat = 500;

    const dmgBefore = getScytheDamage(state);
    expect(buyUpgrade(state, 'scythe')).toBe(true);
    expect(getScytheDamage(state)).toBeGreaterThan(dmgBefore);

    const events: FieldEvent[] = [];
    expect(buyUpgrade(state, 'field', events, () => 0.5)).toBe(true);
    expect(state.plots.filter((p) => p.unlocked).length).toBe(16);
    expect(events.some((e) => e.kind === 'unlock_plots' && e.indices.length === 7)).toBe(true);

    expect(buyUpgrade(state, 'field', events, () => 0.5)).toBe(true);
    expect(state.plots.filter((p) => p.unlocked).length).toBe(25);

    const reloaded = deserializeState(serializeState(state));
    expect(reloaded).not.toBeNull();
    expect(reloaded!.upgrades.scythe).toBe(1);
    expect(reloaded!.upgrades.field).toBe(2);
    expect(reloaded!.plots.filter((p) => p.unlocked).length).toBe(25);
  });
});
