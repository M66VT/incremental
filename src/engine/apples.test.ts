import { describe, expect, it } from 'vitest';
import { BOSS_ORDER, UPGRADES, UPGRADE_ORDER } from './config';
import {
  buyUpgrade,
  createInitialState,
  getButterflyChance,
  getComboWindowSeconds,
  getCritChance,
  getCritMultiplier,
  getEstimatedBossDps,
  getXpMultiplier,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  performPrestige,
  rollScytheStrike,
  strikePlot,
} from './simulation';
import type { GameState } from './types';

const APPLE_IDS = UPGRADE_ORDER.filter((id) => UPGRADES[id].requiresApples);

function orchardState(): GameState {
  const state = createInitialState(() => 0.5);
  state.defeatedBosses = [...BOSS_ORDER];
  state.totalCrops.apple = 1;
  state.millUpgrades.mill_crit = 1;
  state.prestigeUpgrades.extra_plot = 4;
  state.prestigeUpgrades.prestige_combo = 1;
  return state;
}

/** Ripe crops too tough to fall, on the center plot and the one to its right. */
function ripen(state: GameState, ...indices: number[]): void {
  for (const i of indices) {
    Object.assign(state.plots[i], { unlocked: true, stage: 'mature', hp: 1e6, maxHp: 1e6 });
  }
}

describe('Bench upgrades paid in Apples', () => {
  it('open every 5 levels from 20 to 45, once Apples are known', () => {
    const state = orchardState();
    expect(APPLE_IDS.map((id) => UPGRADES[id].minRunLevel)).toEqual([20, 25, 30, 35, 40, 45]);
    for (const id of APPLE_IDS) {
      state.runLevel = UPGRADES[id].minRunLevel - 1;
      expect(isBenchUpgradeUnlocked(state, id)).toBe(false);
      state.runLevel += 1;
      expect(isBenchUpgradeUnlocked(state, id)).toBe(true);
    }
    state.millUpgrades.mill_crit = 0;
    expect(isBenchUpgradeRevealed(state, 'apple_crit')).toBe(false);
    state.prestigeUpgrades.prestige_combo = 0;
    expect(isBenchUpgradeRevealed(state, 'combo_window')).toBe(false);
    state.totalCrops.apple = 0;
    expect(APPLE_IDS.some((id) => isBenchUpgradeRevealed(state, id))).toBe(false);
  });

  it('cost Apples only and are lost on Prestige', () => {
    const state = orchardState();
    state.runLevel = 20;
    state.crops = { wheat: 5, apple: UPGRADES.apple_xp.costs[0].amount, berry: 0 };
    expect(buyUpgrade(state, 'apple_xp')).toBe(true);
    expect(state.crops).toEqual({ wheat: 5, apple: 0, berry: 0 });
    state.maxWaveUnlocked = 8;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.upgrades.apple_xp).toBe(0);
  });

  it('reach their announced maximum on top of the other sources', () => {
    const state = orchardState();
    state.millUpgrades.mill_crit = 10;
    state.millUpgrades.mill_crit_dmg = 10;
    state.prestigeUpgrades.prestige_xp = 10;
    state.upgrades.butterfly_chance = UPGRADES.butterfly_chance.maxLevel;
    for (const id of APPLE_IDS) state.upgrades[id] = UPGRADES[id].maxLevel;
    expect(getXpMultiplier(state)).toBeCloseTo(4);
    expect(getButterflyChance(state)).toBe(0.05);
    expect(getCritChance(state)).toBe(0.35);
    expect(getCritMultiplier(state)).toBe(4);
    expect(getComboWindowSeconds(state)).toBeCloseTo(3.6);
  });

  it('Relentless adds 1% per hit on the same target up to its level, for the player only', () => {
    const state = orchardState();
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    state.shopUpgrades.shop_damage = 10;
    const dpsBefore = getEstimatedBossDps(state);
    const noCrit = () => 0.99;
    const base = rollScytheStrike(state, noCrit).damage;
    state.upgrades.relentless = 15;
    expect(rollScytheStrike(state, noCrit, 'player', 0).damage).toBe(base);
    expect(rollScytheStrike(state, noCrit, 'player', 10).damage).toBeCloseTo(base * 1.1, -1);
    expect(rollScytheStrike(state, noCrit, 'player', 500).damage).toBe(Math.round(base * 1.15));
    expect(rollScytheStrike(state, noCrit, 'bee', 500)).toEqual(rollScytheStrike(state, noCrit, 'bee', 0));
    expect(getEstimatedBossDps(state) / dpsBefore).toBeCloseTo(1.15, 2);

    ripen(state, 12);
    strikePlot(state, 12, 1, 0, [], noCrit);
    strikePlot(state, 12, 1, 0, [], noCrit);
    strikePlot(state, 12, 1, 0, [], noCrit, 'bee');
    expect(state.plots[12].playerHits).toBe(2);
  });

  it('Wide Cut also hits one ripe neighbor, without chaining and never for the Bee', () => {
    const state = orchardState();
    ripen(state, 12, 13, 14);
    const hitTiles = (rng: () => number, source: 'player' | 'bee' = 'player') => {
      const events: Parameters<typeof strikePlot>[4] = [];
      strikePlot(state, 12, 1, 0, events, rng, source);
      return events.flatMap((e) => (e.kind === 'hit' ? [e.tileIndex] : []));
    };
    expect(hitTiles(() => 0)).toEqual([12]);
    state.upgrades.wide_cut = 10;
    expect(hitTiles(() => 0.05)).toEqual([12, 13]);
    expect(hitTiles(() => 0.5)).toEqual([12]);
    expect(hitTiles(() => 0.05, 'bee')).toEqual([12]);
  });
});
