import { describe, expect, it } from 'vitest';
import { RELENTLESS_HIT_BONUS, UPGRADES, UPGRADE_ORDER } from './config';
import {
  buyUpgrade,
  getAppleXpBonusPct,
  getButterflyChance,
  getCritChance,
  getCritMultiplier,
  getEstimatedBossDps,
  getRelentlessMaxBonusAtLevel,
  getXpMultiplier,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  rollScytheStrike,
  strikePlot,
} from './simulation';
import { cropCounts, ripenAll, stateAfter } from './testStates';
import type { FieldEvent, GameState } from './types';

const APPLE_IDS = UPGRADE_ORDER.filter((id) => UPGRADES[id].requiresApples);
const noCrit = () => 0.99;

function orchardState(): GameState {
  const state = stateAfter('amber_dragon');
  state.totalCrops.apple = 1;
  state.millUpgrades.mill_crit = 1;
  return state;
}

describe('Bench upgrades paid in Apples', () => {
  it('open at their level, once Apples and what they build on are known', () => {
    const state = orchardState();
    expect(APPLE_IDS.length).toBeGreaterThan(0);
    for (const id of APPLE_IDS) {
      state.runLevel = UPGRADES[id].minRunLevel - 1;
      expect(isBenchUpgradeUnlocked(state, id)).toBe(false);
      state.runLevel += 1;
      expect(isBenchUpgradeUnlocked(state, id)).toBe(true);
    }
    state.millUpgrades.mill_crit = 0;
    expect(isBenchUpgradeRevealed(state, 'apple_crit')).toBe(false);
    state.defeatedBosses = ['amber_marmot'];
    expect(isBenchUpgradeRevealed(state, 'combo_window')).toBe(false);
    state.totalCrops.apple = 0;
    expect(APPLE_IDS.some((id) => isBenchUpgradeRevealed(state, id))).toBe(false);
  });

  it('cost Apples only', () => {
    const state = orchardState();
    state.runLevel = UPGRADES.apple_xp.minRunLevel;
    state.crops = cropCounts({ wheat: 5, apple: UPGRADES.apple_xp.costs[0].amount });
    expect(buyUpgrade(state, 'apple_xp')).toBe(true);
    expect(state.crops).toEqual(cropCounts({ wheat: 5 }));
  });

  it('add to the other sources of the same bonus', () => {
    const state = orchardState();
    const read = () => [getXpMultiplier(state), getButterflyChance(state), getCritChance(state), getCritMultiplier(state)];
    const before = read();
    for (const id of APPLE_IDS) state.upgrades[id] = UPGRADES[id].maxLevel;
    read().forEach((value, i) => expect(value).toBeGreaterThan(before[i]));
    expect(getXpMultiplier(state)).toBeCloseTo(1 + getAppleXpBonusPct(UPGRADES.apple_xp.maxLevel) / 100, 6);
    expect(getCritChance(state)).toBeLessThanOrEqual(1);
  });

  it('Relentless grows with each hit on the same target up to its level, for the player only', () => {
    const state = orchardState();
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    const dps = getEstimatedBossDps(state);
    const base = rollScytheStrike(state, noCrit).damage;
    const level = UPGRADES.relentless.maxLevel;
    state.upgrades.relentless = level;
    const ratio = (hits: number) => rollScytheStrike(state, noCrit, 'player', hits).damage / base;
    const max = 1 + getRelentlessMaxBonusAtLevel(level);
    expect(ratio(0)).toBe(1);
    expect(ratio(level - 1)).toBeCloseTo(1 + (level - 1) * RELENTLESS_HIT_BONUS, 3);
    expect(ratio(500)).toBeCloseTo(max, 3);
    expect(getEstimatedBossDps(state) / dps).toBeCloseTo(max, 3);
    expect(rollScytheStrike(state, noCrit, 'bee', 500)).toEqual(rollScytheStrike(state, noCrit, 'bee', 0));

    ripenAll(state, 1e30);
    strikePlot(state, 12, 1, 0, [], noCrit);
    strikePlot(state, 12, 1, 0, [], noCrit);
    strikePlot(state, 12, 1, 0, [], noCrit, 'bee');
    expect(state.plots[12].playerHits).toBe(2);
  });

  it('Wide Cut also hits one ripe neighbor, without chaining and never for the Bee', () => {
    const state = orchardState();
    ripenAll(state, 1e30);
    const hits = (roll: number, source: 'player' | 'bee' = 'player') => {
      const events: FieldEvent[] = [];
      strikePlot(state, 12, 1, 0, events, () => roll, source);
      return events.filter((e) => e.kind === 'hit').length;
    };
    expect(hits(0)).toBe(1);
    state.upgrades.wide_cut = UPGRADES.wide_cut.maxLevel;
    expect(hits(0)).toBe(2);
    expect(hits(0.99)).toBe(1);
    expect(hits(0, 'bee')).toBe(1);
  });
});
