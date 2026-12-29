import { describe, expect, it, vi } from 'vitest';
import { BEE_UPGRADE_ORDER, BEE_UPGRADES, BOSS_ORDER } from './config';
import { deserializeState, serializeState } from './save';
import {
  buyBeeUpgradeBulk,
  getWaterSurge,
  getWatererPowerPctAtLevel,
  getWatererSurge,
  getWetnessDecayPerSecond,
  recordBossVictory,
  simulateOfflineProgress,
  stepSimulation,
  createInitialState,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeBulkQuote,
  getBeeDamagePctAtLevel,
  hasAnyHiveAction,
  performPrestige,
} from './simulation';
import { pickWatererTarget } from './simulation/tick';
import * as unlocks from './simulation/unlocks';
import type { FieldEvent, GameState } from './types';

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
      waterer_power: 0,
      waterer_speed: 0,
    });
  });
});

describe('Waterer Bee', () => {
  /** Five plots of fresh sprouts, both bees resting. */
  function sproutState(): GameState {
    const state = hiveState(0);
    state.prestigeUpgrades.extra_plot = 4;
    state.bees.reaper.deployed = false;
    state.plots.forEach((p) => {
      p.unlocked = [7, 11, 12, 13, 17].includes(p.index);
      Object.assign(p, { stage: 'growing', growth: 0, wetness: 0 });
    });
    return state;
  }

  it('joins the Hive with the Dew Toad and starts working', () => {
    const state = createInitialState(() => 0.5);
    state.defeatedBosses = BOSS_ORDER.slice(0, BOSS_ORDER.indexOf('pond_toad'));
    expect(state.bees.waterer.unlocked).toBe(false);
    recordBossVictory(state, 'pond_toad');
    expect(state.bees.waterer).toEqual({ unlocked: true, deployed: true });
  });

  it('waters the driest sprout, always less than the player', () => {
    const state = sproutState();
    state.bees.waterer = { unlocked: true, deployed: true };
    for (const plot of state.plots) plot.wetness = plot.index === 13 ? 0.2 : 0.9;
    expect(pickWatererTarget(state)).toBe(13);

    expect(getWatererSurge(state)).toBeCloseTo(getWaterSurge(state) * 0.4, 6);
    expect(getWatererPowerPctAtLevel(BEE_UPGRADES.waterer_power.maxLevel)).toBeLessThan(100);

    const events: FieldEvent[] = [];
    stepSimulation(state, getBeeActionInterval(state, 'waterer')!, events, () => 0.99);
    const acts = events.filter((e) => e.kind === 'bee_act');
    expect(acts).toHaveLength(1);
    expect(acts[0]).toMatchObject({ mode: 'water' });
    // The Reaper Bee rests: nothing is cut
    expect(events.some((e) => e.kind === 'hit')).toBe(false);
  });

  it('speeds up the field while the player is away too', () => {
    const harvest = (waterer: boolean) => {
      const state = sproutState();
      state.upgrades.scythe_damage = 50;
      state.bees.reaper.deployed = true;
      state.bees.waterer = { unlocked: waterer, deployed: waterer };
      return simulateOfflineProgress(state, 3600, () => 0.99)!.reapedCount;
    };
    expect(harvest(true)).toBeGreaterThan(harvest(false));
  });

  it('sells its upgrades only once it has joined', () => {
    const state = hiveState(1_000_000);
    expect(buyBeeUpgradeBulk(state, 'waterer_speed', '1')).toBe(0);
    state.bees.waterer.unlocked = true;
    expect(buyBeeUpgradeBulk(state, 'waterer_speed', 'max')).toBe(19);
    state.bees.waterer.deployed = true;
    expect(getBeeActionInterval(state, 'waterer')).toBe(1.1);
  });

  it('comes with a Bench upgrade that keeps the soil damp twice as long', () => {
    const state = hiveState(0);
    const base = getWetnessDecayPerSecond(state);
    state.upgrades.damp_soil = 10;
    expect(getWetnessDecayPerSecond(state)).toBeCloseTo(base / 2, 6);
  });
});
