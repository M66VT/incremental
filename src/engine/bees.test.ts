import { describe, expect, it, vi } from 'vitest';
import { BEE_UPGRADE_ORDER, BEE_UPGRADES, BOSS_ORDER } from './config';
import { deserializeState, serializeState } from './save';
import {
  buyBeeUpgradeBulk,
  createInitialState,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeBulkQuote,
  getBeeDamagePctAtLevel,
  hasAnyHiveAction,
  performPrestige,
} from './simulation';
import * as unlocks from './simulation/unlocks';
import type { GameState } from './types';

// The Market opens in Zone 2: these tests open it by hand
let marketOpen = true;
vi.mock('./simulation/unlocks', async (load) => ({
  ...(await load<typeof unlocks>()),
  isMarketUnlocked: () => marketOpen,
}));

function hiveState(gold: number): GameState {
  const state = createInitialState(() => 0.5);
  state.defeatedBosses = [...BOSS_ORDER];
  state.bees.reaper = { unlocked: true, deployed: true };
  state.gold = gold;
  return state;
}

describe('Reaper Bee upgrades', () => {
  it('go from 50% to 202% of the Scythe and from 2.4s to 0.5s', () => {
    const { bee_damage: damage, bee_speed: speed } = BEE_UPGRADES;
    expect(getBeeDamagePctAtLevel(0)).toBe(50);
    expect(getBeeDamagePctAtLevel(damage.maxLevel)).toBe(202);
    expect(getBeeActionIntervalAtLevel(0)).toBe(2.4);
    expect(getBeeActionIntervalAtLevel(speed.maxLevel)).toBe(0.5);
    for (const id of BEE_UPGRADE_ORDER) {
      expect(BEE_UPGRADES[id].costs).toHaveLength(BEE_UPGRADES[id].maxLevel);
    }
  });

  it('stay closed until the Market opens', () => {
    const state = hiveState(1_000_000);
    marketOpen = false;
    expect(hasAnyHiveAction(state)).toBe(false);
    expect(buyBeeUpgradeBulk(state, 'bee_damage', 'max')).toBe(0);
    marketOpen = true;
    expect(hasAnyHiveAction(state)).toBe(true);
  });

  it('take Gold for one, five or as many levels as possible', () => {
    const { costs, maxLevel } = BEE_UPGRADES.bee_speed;
    const state = hiveState(costs[0] + costs[1] + 1);
    expect(getBeeBulkQuote(state, 'bee_speed', '5').canAfford).toBe(false);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', '5')).toBe(0);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', 'max')).toBe(2);
    expect(state.gold).toBe(1);
    expect(getBeeActionInterval(state)).toBe(2.2);
    state.gold = 1_000_000;
    expect(buyBeeUpgradeBulk(state, 'bee_speed', 'max')).toBe(maxLevel - 2);
    expect(buyBeeUpgradeBulk(state, 'bee_speed', '1')).toBe(0);
  });

  it('survive Prestige and saves, unlike Gold', () => {
    const state = hiveState(BEE_UPGRADES.bee_damage.costs[0] + 50);
    expect(buyBeeUpgradeBulk(state, 'bee_damage', '1')).toBe(1);
    state.maxWaveUnlocked = 6;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.gold).toBe(0);
    expect(state.beeUpgrades.bee_damage).toBe(1);

    const raw = JSON.parse(serializeState(state));
    raw.beeUpgrades = { bee_damage: 99 };
    expect(deserializeState(JSON.stringify(raw))?.beeUpgrades).toEqual({
      bee_damage: BEE_UPGRADES.bee_damage.maxLevel,
      bee_speed: 0,
    });
  });
});
