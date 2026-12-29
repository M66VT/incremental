import { describe, expect, it } from 'vitest';
import { ACTIVE_ITEMS, BOSS_ORDER, MILL_GOODS, MILL_UPGRADE_ORDER, MILL_UPGRADES } from './config';
import { deserializeState, serializeState } from './save';
import {
  activateItem,
  buyMillUpgrade,
  buyMillUpgradeBulk,
  createInitialState,
  getExpectedHarvestYield,
  getGrowthSpeedMultiplier,
  getMillBulkQuote,
  getPendingAmber,
  getRevealedMillGoods,
  getWheatPerFlourAtLevel,
  isMillUpgradeUnlocked,
  simulateOfflineProgress,
  stepMillCrafting,
  strikePlot,
  toggleMillRecipe,
} from './simulation';
import type { GameState } from './types';

function millState(): GameState {
  const state = createInitialState(() => 0.5);
  state.defeatedBosses = [...BOSS_ORDER];
  state.totalCrops.apple = 1;
  return state;
}

describe('Mill: Apple recipes and mixed prices', () => {
  it('hides Compote, Tart, Turnover and what they pay for until the first Apple', () => {
    const state = millState();
    state.totalCrops.apple = 0;
    expect(getRevealedMillGoods(state)).toEqual(['flour', 'bread']);
    // Asks for Turnovers later on, but its first levels only take Flour
    expect(isMillUpgradeUnlocked(state, 'mill_saving')).toBe(true);
    expect(isMillUpgradeUnlocked(state, 'mill_amber')).toBe(false);
    state.totalCrops.apple = 1;
    expect(getRevealedMillGoods(state)).toEqual(['flour', 'bread', 'compote', 'tart', 'turnover']);
    expect(isMillUpgradeUnlocked(state, 'mill_amber')).toBe(true);
  });

  it('prices every level of every upgrade', () => {
    for (const id of MILL_UPGRADE_ORDER) {
      const { costs, maxLevel } = MILL_UPGRADES[id];
      const lists = Object.values(costs);
      expect(lists.length).toBeGreaterThan(0);
      for (const list of lists) expect(list).toHaveLength(maxLevel);
    }
  });

  it('cooks Apples into Compote, then Compote into Tarts', () => {
    const state = millState();
    toggleMillRecipe(state, 'compote');
    state.crops.apple = 25;
    expect(stepMillCrafting(state, MILL_GOODS.compote.craftSeconds * 6).compote).toBe(6);
    expect(state.crops.apple).toBe(1);
    toggleMillRecipe(state, 'tart');
    expect(stepMillCrafting(state, MILL_GOODS.tart.craftSeconds * 2).tart).toBe(2);
    expect(state.millGoods.compote).toBe(0);
  });

  it('needs every good of a mixed price and takes them all', () => {
    const state = millState();
    state.millGoods.flour = 1000;
    state.millGoods.compote = 1000;
    expect(buyMillUpgrade(state, 'mill_amber')).toBe(false);
    expect(state.millGoods.flour).toBe(1000);
    state.millGoods.tart = 5; // Levels 1 and 2 cost 2 + 3
    const quote = getMillBulkQuote(state, 'mill_amber', 'max');
    expect(quote.count).toBe(2);
    expect(buyMillUpgradeBulk(state, 'mill_amber', 'max')).toBe(2);
    expect(state.millGoods).toMatchObject({ flour: 950, compote: 987, tart: 0 });
  });

  it('applies each upgrade to its formula', () => {
    const state = millState();
    state.maxWaveUnlocked = 10;
    state.runCropsHarvested.wheat = 5000;
    const amber = getPendingAmber(state);
    const giant = getExpectedHarvestYield(state, 'wheat', 1, true);
    for (const id of MILL_UPGRADE_ORDER) state.millUpgrades[id] = MILL_UPGRADES[id].maxLevel;

    expect(getGrowthSpeedMultiplier(state)).toBeCloseTo(1.5);
    expect(getExpectedHarvestYield(state, 'wheat', 1, true)).toBeCloseTo(giant * 1.5, 1);
    expect(getPendingAmber(state)).toBeGreaterThanOrEqual(Math.floor(amber * 1.2));

    state.itemStock.sun_hourglass = 1;
    expect(activateItem(state, 'sun_hourglass')).toBe(true);
    expect(state.itemActiveTimers.sun_hourglass).toBeCloseTo(
      ACTIVE_ITEMS.sun_hourglass.durationSeconds * 1.25,
    );

    // 12 Wheat per Flour, two at a time when the roll is under 20%
    toggleMillRecipe(state, 'flour');
    state.crops.wheat = 20;
    expect(stepMillCrafting(state, 10, [], () => 0.1).flour).toBe(2);
    state.crops.wheat = 20;
    expect(stepMillCrafting(state, 10, [], () => 0.2).flour).toBe(1);
  });

  it('counts up to 12h away with full Provisions', () => {
    const state = millState();
    const away = 20 * 3600;
    expect(simulateOfflineProgress(structuredClone(state), away)?.simulatedSeconds).toBe(8 * 3600);
    state.millUpgrades.mill_offline = MILL_UPGRADES.mill_offline.maxLevel;
    expect(simulateOfflineProgress(state, away)?.simulatedSeconds).toBe(12 * 3600);
  });

  it('lets the Bee hit one ripe neighbor, without chaining', () => {
    const state = millState();
    for (const plot of state.plots) {
      Object.assign(plot, { unlocked: true, stage: 'mature', hp: 1000, maxHp: 1000 });
    }
    const hitCount = () => state.plots.filter((p) => p.hp < p.maxHp).length;
    strikePlot(state, 12, 1, 0, [], () => 0, 'bee');
    expect(hitCount()).toBe(1);
    state.millUpgrades.mill_bee = MILL_UPGRADES.mill_bee.maxLevel;
    strikePlot(state, 12, 1, 0, [], () => 0, 'bee');
    expect(hitCount()).toBe(2);
  });

  it('loads an older save without the new goods and upgrades', () => {
    const raw = JSON.parse(serializeState(millState()));
    raw.millGoods = { flour: 7, bread: 2 };
    raw.millActive = { flour: true, bread: false };
    raw.millUpgrades = { mill_crit: 3 };
    const loaded = deserializeState(JSON.stringify(raw));
    expect(loaded?.millGoods).toEqual({ flour: 7, bread: 2, compote: 0, tart: 0, turnover: 0 });
    expect(loaded?.millActive.compote).toBe(false);
    expect(loaded?.millUpgrades).toMatchObject({ mill_crit: 3, mill_amber: 0 });
  });

  it('bakes Turnovers from Bread and Compote together', () => {
    const state = millState();
    toggleMillRecipe(state, 'turnover');
    state.millGoods.bread = 5;
    expect(stepMillCrafting(state, 60).turnover).toBe(0); // Compote is missing
    state.millGoods.compote = 3;
    expect(stepMillCrafting(state, 60).turnover).toBe(3);
    expect(state.millGoods).toMatchObject({ bread: 2, compote: 0, turnover: 3 });
  });

  it('ends every upgrade that starts on Wheat goods with goods from two crops', () => {
    expect(getWheatPerFlourAtLevel(0)).toBe(36);
    expect(getWheatPerFlourAtLevel(MILL_UPGRADES.mill_saving.maxLevel)).toBe(20);
    const crossed = MILL_UPGRADE_ORDER.filter((id) => MILL_UPGRADES[id].costs.turnover);
    expect(crossed).toEqual([
      'mill_crit',
      'mill_crit_dmg',
      'mill_speed',
      'mill_saving',
      'mill_butterfly',
    ]);
    for (const id of crossed) {
      const state = millState();
      if (id === 'mill_crit_dmg') state.millUpgrades.mill_crit = 1;
      state.millGoods.flour = 1e6;
      state.millGoods.bread = 1e6;
      const { maxLevel } = MILL_UPGRADES[id];
      buyMillUpgradeBulk(state, id, 'max');
      expect(state.millUpgrades[id]).toBeGreaterThanOrEqual(maxLevel / 2);
      expect(state.millUpgrades[id]).toBeLessThan(maxLevel - 1);
      state.millGoods.compote = 1e6;
      buyMillUpgradeBulk(state, id, 'max');
      expect(state.millUpgrades[id]).toBeLessThan(maxLevel);
      state.millGoods.turnover = 1e6;
      buyMillUpgradeBulk(state, id, 'max');
      expect(state.millUpgrades[id]).toBe(maxLevel);
    }
  });
});
