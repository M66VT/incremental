import { describe, expect, it } from 'vitest';
import {
  AMBER_RIPEN_SECONDS,
  AMBER_BASE,
  AMBER_BASE_WAVE,
  AMBER_WAVE_GROWTH,
  BOSS_ORDER,
  GLOW_AMBER_UNIT,
  MAX_WAVE,
  MEMORY_LEVELS,
  PLOT_COUNT,
  PLOT_EXPANSION_ORDER,
  PLOT_UPGRADES,
  PRESTIGE_AMBER_STEP_PCT,
  PRESTIGE_SWEEP_STEP_PCT,
  PRESTIGE_TIERS,
  PRESTIGE_UPGRADES,
  PRESTIGE_UPGRADE_ORDER,
  UPGRADES,
  UPGRADE_ORDER,
  getPrestigeTierUpgrades,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  PRESTIGE_TIER_BOSS,
  buyPrestigeUpgrade,
  buyPrestigeUpgradeBulk,
  canPrestige,
  getExpectedHarvestYield,
  getGiantChance,
  getGlowMultipliers,
  getPendingAmber,
  getPendingAmberBreakdown,
  getPrestigeBulkQuote,
  getRememberedLevels,
  getScytheDamage,
  getScytheSweepRadiusPx,
  getUnlockedPlotCount,
  getWaterSurge,
  getWaveQuota,
  getXpMultiplier,
  hasAnyPrestigeAction,
  isPrestigeWorthwhile,
  isPrestigeTierUnlocked,
  isPrestigeUpgradeUnlocked,
  isRushWave,
  performPrestige,
  recordBossVictory,
  getAmberRipeness,
  simulateOfflineProgress,
} from './simulation';
import { cropCounts, openPlots, stateAfter } from './testStates';
import type { FieldEvent } from './types';

describe('Amber', () => {
  it('grows by the same factor at each wave', () => {
    const state = stateAfter('bramble_hedgehog');
    state.maxWaveUnlocked = AMBER_BASE_WAVE;
    expect(getPendingAmber(state)).toBe(AMBER_BASE);
    for (let wave = AMBER_BASE_WAVE; wave < MAX_WAVE; wave++) {
      state.maxWaveUnlocked = wave;
      const { total, nextWaveGain } = getPendingAmberBreakdown(state);
      expect(nextWaveGain).toBeGreaterThan(0);
      state.maxWaveUnlocked = wave + 1;
      expect(getPendingAmber(state)).toBe(total + nextWaveGain!);
    }
    expect(getPendingAmberBreakdown(state).nextWaveGain).toBeNull();
    const growth = Math.pow(AMBER_WAVE_GROWTH, MAX_WAVE - AMBER_BASE_WAVE);
    expect(getPendingAmber(state) / (AMBER_BASE * growth)).toBeCloseTo(1, 6);
  });

  it('counts the current wave in proportion to its quota', () => {
    const state = stateAfter('bramble_hedgehog');
    state.maxWaveUnlocked = state.bestWave = AMBER_BASE_WAVE + 20;
    let previous = getPendingAmber(state);
    const quota = getWaveQuota(state, state.maxWaveUnlocked);
    for (const share of [0.5, 1]) {
      state.waveProgress = Math.floor(quota * share);
      expect(getPendingAmber(state)).toBeGreaterThan(previous);
      previous = getPendingAmber(state);
    }
    state.waveProgress = quota * 10; // Never worth more than the next wave
    expect(getPendingAmber(state)).toBe(previous);
  });

  it('ripens: waves already paid give their Amber back over a day, new ones pay at once', () => {
    const state = stateAfter('pond_toad');
    state.maxWaveUnlocked = state.bestWave = 22;
    const full = getPendingAmber(state);
    expect(performPrestige(state)).toBe(full);

    state.maxWaveUnlocked = 22;
    expect(getPendingAmber(state)).toBe(0);
    simulateOfflineProgress(state, AMBER_RIPEN_SECONDS / 2, () => 0.99); // The whole absence counts
    state.maxWaveUnlocked = 22;
    state.waveProgress = 0;
    expect(getAmberRipeness(state)).toBeCloseTo(0.5, 3);
    expect(getPendingAmber(state) / full).toBeCloseTo(0.5, 1);
    state.ripenSeconds = AMBER_RIPEN_SECONDS * 3;
    expect(getPendingAmber(state)).toBe(full);

    state.ripenSeconds = 0;
    state.maxWaveUnlocked = 24;
    const { total, newPart, knownPart } = getPendingAmberBreakdown(state);
    expect(knownPart).toBe(0);
    expect(total).toBe(newPart);
    expect(total).toBeGreaterThan(full);
  });

  it('never pays less in all for coming back more often', () => {
    const earn = (visits: number) => {
      const state = stateAfter('pond_toad');
      state.maxWaveUnlocked = state.bestWave = 22;
      performPrestige(state);
      const before = state.totalAmber;
      for (let i = 0; i < visits; i++) {
        state.maxWaveUnlocked = 22;
        state.ripenSeconds = AMBER_RIPEN_SECONDS / visits;
        performPrestige(state);
      }
      return state.totalAmber - before;
    };
    expect(earn(4) / earn(1)).toBeCloseTo(1, 1);
  });

  it('gains from the Prestige and Mill bonuses', () => {
    const state = stateAfter('iron_mole');
    state.maxWaveUnlocked = 66;
    const base = getPendingAmber(state);
    state.prestigeUpgrades.prestige_amber = 10;
    expect(getPendingAmber(state) / base).toBeCloseTo(1 + (10 * PRESTIGE_AMBER_STEP_PCT) / 100, 4);
  });

  it('glows: all Amber ever earned strengthens damage and harvest, spent or not', () => {
    expect(getGlowMultipliers(0)).toEqual({ damage: 1, harvest: 1 });
    let last = getGlowMultipliers(0);
    for (let amber = GLOW_AMBER_UNIT; amber < 1e18; amber *= 10) {
      const glow = getGlowMultipliers(amber);
      expect(glow.damage).toBeGreaterThan(last.damage);
      expect(glow.harvest).toBeGreaterThan(last.harvest);
      last = glow;
    }
    const state = stateAfter('bramble_hedgehog');
    state.upgrades.scythe_damage = 30;
    const damage = getScytheDamage(state);
    const harvest = getExpectedHarvestYield(state, 'wheat');
    state.totalAmber = 5000; // None left in hand
    const glow = getGlowMultipliers(5000);
    expect(getScytheDamage(state) / damage / glow.damage).toBeCloseTo(1, 2);
    expect(getExpectedHarvestYield(state, 'wheat') / harvest).toBeCloseTo(glow.harvest, 6);
  });
});

describe('Prestige reset', () => {
  it('opens with the Hedgehog and needs at least one Amber', () => {
    const before = stateAfter(BOSS_ORDER[BOSS_ORDER.indexOf('bramble_hedgehog') - 1]);
    before.maxWaveUnlocked = AMBER_BASE_WAVE;
    expect(canPrestige(before)).toBe(false);
    expect(performPrestige(before)).toBe(0);
    before.bestWave = AMBER_BASE_WAVE;
    recordBossVictory(before, 'bramble_hedgehog');
    expect(canPrestige(before)).toBe(true);
    before.maxWaveUnlocked = 1;
    expect(canPrestige(before)).toBe(false);
  });

  it('restarts the run and keeps everything permanent', () => {
    const state = stateAfter('frost_bear');
    state.maxWaveUnlocked = state.bestWave = 90;
    state.currentWave = 90;
    state.runLevel = 80;
    state.runXp = 9;
    state.waveProgress = 4;
    state.autoAdvanceWave = false;
    state.crops = cropCounts({ wheat: 5, lotus: 6 });
    state.totalCrops = cropCounts({ wheat: 50, lotus: 60 });
    state.upgrades.scythe_damage = 20;
    state.harvestCombo = 12;
    state.harvestComboTimer = 1;
    state.frenzyCharge = 9;
    state.frenzyTimer = 3;
    state.gold = 777;
    state.pearls = 11;
    state.goldenPlots = [12, 13];
    state.bossStars = { amber_marmot: 3 };
    state.millGoods.flour = 40;
    state.millActive.flour = true;
    state.millUpgrades.mill_crit = 2;
    state.shopUpgrades.shop_yield = 3;
    state.beeUpgrades.queen_power = 1;
    state.itemStock.giant_dew = 7;
    state.prestigeUpgrades.prestige_damage = 4;
    const before = structuredClone(state);
    const plots = openPlots(state);
    const pending = getPendingAmber(state);

    const events: FieldEvent[] = [];
    expect(performPrestige(state, events)).toBe(pending);
    expect(events).toContainEqual({ kind: 'prestige', amberEarned: pending, prestigeCount: 1 });
    expect(state).toMatchObject({
      amber: pending,
      totalAmber: pending,
      prestigeCount: 1,
      currentWave: 1,
      maxWaveUnlocked: 1,
      waveProgress: 0,
      autoAdvanceWave: true,
      runLevel: 1,
      runXp: 0,
      crops: cropCounts({}),
      harvestCombo: 0,
      harvestComboTimer: 0,
      frenzyCharge: 0,
      frenzyTimer: 0,
    });
    for (const id of UPGRADE_ORDER) expect(state.upgrades[id]).toBe(0);
    for (const key of [
      'bestWave', 'totalCrops', 'gold', 'pearls', 'goldenPlots', 'bossStars', 'defeatedBosses',
      'millGoods', 'millActive', 'millUpgrades', 'shopUpgrades', 'bees', 'beeUpgrades', 'itemStock',
      'prestigeUpgrades', 'lifetime',
    ] as const) {
      expect(state[key], key).toEqual(before[key]);
    }
    expect(openPlots(state)).toEqual(plots);
    expect(state.plots.filter((p) => p.unlocked).every((p) => p.stage === 'mature')).toBe(true);
    expect(isRushWave(state, 1)).toBe(true);
  });

  it('leaves the Bench levels that the tools remember, never more than were bought', () => {
    const state = stateAfter('ember_salamander');
    state.maxWaveUnlocked = 30;
    state.prestigeUpgrades.prestige_memory = 2;
    const kept = 2 * MEMORY_LEVELS;
    expect(getRememberedLevels(state)).toBe(kept);
    state.upgrades.scythe_damage = kept + 20;
    state.upgrades.water_power = kept - 1;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.upgrades).toMatchObject({ scythe_damage: kept, water_power: kept - 1, giant_chance: 0 });
  });
});

describe('Prestige tiers', () => {
  it.each(PRESTIGE_TIERS)('tier %i opens with its Boss', (tier) => {
    const boss = PRESTIGE_TIER_BOSS[tier];
    const state = stateAfter(BOSS_ORDER[BOSS_ORDER.indexOf(boss) - 1]);
    state.amber = 1e18;
    for (const id of PLOT_UPGRADES.slice(0, tier - 1)) {
      state.prestigeUpgrades[id] = PRESTIGE_UPGRADES[id].maxLevel;
    }
    const ids = getPrestigeTierUpgrades(tier);
    expect(ids.length).toBeGreaterThan(0);
    expect(isPrestigeTierUnlocked(state, tier)).toBe(false);
    for (const id of ids) expect(buyPrestigeUpgrade(state, id)).toBe(false);
    state.bestWave = MAX_WAVE;
    recordBossVictory(state, boss);
    expect(isPrestigeTierUnlocked(state, tier)).toBe(true);
    for (const id of ids) expect(buyPrestigeUpgrade(state, id), id).toBe(true);
  });

  it('adds plots one by one up to the whole field, those won from Bosses included', () => {
    const state = stateAfter('frost_bear');
    let count = getUnlockedPlotCount(state);
    expect(count).toBeGreaterThan(1);
    expect(openPlots(state)).toHaveLength(count);
    state.amber = 1e18;
    PLOT_UPGRADES.forEach((id, tier) => {
      const next = PLOT_UPGRADES[tier + 1];
      for (let level = 0; level < PRESTIGE_UPGRADES[id].maxLevel; level++) {
        if (next) expect(isPrestigeUpgradeUnlocked(state, next)).toBe(false);
        const events: FieldEvent[] = [];
        expect(buyPrestigeUpgrade(state, id, events)).toBe(true);
        count += 1;
        expect(events).toContainEqual({ kind: 'unlock_plots', indices: [PLOT_EXPANSION_ORDER[count - 1]] });
        const expected = PLOT_EXPANSION_ORDER.slice(0, count).sort((a, b) => a - b);
        expect(openPlots(state)).toEqual(expected);
      }
    });
    expect(count).toBe(PLOT_COUNT);
    expect(openPlots(deserializeState(serializeState(state))!)).toHaveLength(PLOT_COUNT);
    state.maxWaveUnlocked = 90;
    performPrestige(state);
    expect(openPlots(state)).toHaveLength(PLOT_COUNT);
  });

  it('strengthens what each upgrade announces', () => {
    const state = stateAfter('frost_bear');
    state.upgrades.scythe_damage = UPGRADES.scythe_damage.maxLevel;
    const measure = {
      prestige_damage: () => getScytheDamage(state),
      prestige_yield: () => getExpectedHarvestYield(state, 'wheat'),
      prestige_water: () => getWaterSurge(state),
      prestige_xp: () => getXpMultiplier(state),
      prestige_giant: () => getGiantChance(state),
      prestige_sweep: () => getScytheSweepRadiusPx(state, 50),
      prestige_amber: () => getPendingAmberBreakdown(state).bonusPct,
    } as const;
    for (const id of PRESTIGE_UPGRADE_ORDER) {
      const read = (measure as Partial<Record<typeof id, () => number>>)[id];
      if (!read) continue;
      for (let level = 1; level <= PRESTIGE_UPGRADES[id].maxLevel; level++) {
        const before = read();
        state.prestigeUpgrades[id] = level;
        expect(read(), `${id} ${level}`).toBeGreaterThan(before);
      }
    }
    const { maxLevel } = PRESTIGE_UPGRADES.prestige_sweep;
    const full = getScytheSweepRadiusPx(state, 50);
    state.prestigeUpgrades.prestige_sweep = 0;
    expect(full / getScytheSweepRadiusPx(state, 50)).toBeCloseTo(1 + (maxLevel * PRESTIGE_SWEEP_STEP_PCT) / 100, 6);
  });

  it('calls the player only for Amber to spend or for a glow worth it', () => {
    const state = stateAfter('bramble_hedgehog');
    state.maxWaveUnlocked = state.bestWave;
    state.totalAmber = 1e12;
    expect(canPrestige(state)).toBe(true);
    expect(isPrestigeWorthwhile(state)).toBe(false);
    expect(hasAnyPrestigeAction(state)).toBe(false);
    state.totalAmber = 0;
    expect(isPrestigeWorthwhile(state)).toBe(true);
    expect(hasAnyPrestigeAction(state)).toBe(true);
  });

  it('sells one level, five, or as many as possible', () => {
    const { costs, maxLevel } = PRESTIGE_UPGRADES.prestige_damage;
    const five = costs.slice(0, 5).reduce((sum, c) => sum + c, 0);
    const state = stateAfter('bramble_hedgehog');
    state.amber = five - 1;
    expect(getPrestigeBulkQuote(state, 'prestige_damage', '5')).toMatchObject({ count: 5, totalCost: five, canAfford: false });
    expect(buyPrestigeUpgradeBulk(state, 'prestige_damage', '5')).toBe(0);
    expect(hasAnyPrestigeAction(state)).toBe(true);
    expect(buyPrestigeUpgradeBulk(state, 'prestige_damage', 'max')).toBe(4);
    expect(state.amber).toBe(costs[4] - 1);
    state.amber = 1e30;
    expect(buyPrestigeUpgradeBulk(state, 'prestige_damage', 'max')).toBe(maxLevel - 4);
    expect(getPrestigeBulkQuote(state, 'prestige_damage', 'max').maxed).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_damage')).toBe(false);
  });
});
