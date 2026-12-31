import { describe, expect, it } from 'vitest';
import {
  CROP_ORDER,
  MILL_AMBER_STEP_PCT,
  MILL_CROP_SHARE,
  MILL_GOODS,
  MILL_GOOD_ORDER,
  MILL_GROWTH_STEP_PCT,
  MILL_ITEM_DURATION_STEP_PCT,
  MILL_OFFLINE_STEP_SECONDS,
  MILL_UPGRADES,
  MILL_UPGRADE_ORDER,
  OFFLINE_MAX_SECONDS,
} from './config';
import {
  buyMillUpgrade,
  buyMillUpgradeBulk,
  createInitialState,
  getCritChance,
  getCritChanceAtLevel,
  getCritMultiplier,
  getExpectedHarvestYield,
  getGiantYieldMultiplierAtLevel,
  getGrowthSpeedMultiplier,
  getItemDurationSeconds,
  getMillBasketMultiplierAtLevel,
  getMillBatchSize,
  getMillBulkQuote,
  getMillDoubleChanceAtLevel,
  getMillRecipeDurationSeconds,
  getMillRecipeInputs,
  getMillSpeedMultiplier,
  getMillVatSizeAtLevel,
  getPendingAmberBreakdown,
  getRevealedMillGoods,
  getWheatPerFlourAtLevel,
  hasAnyMillAction,
  isMillUnlocked,
  isMillUpgradeUnlocked,
  openMillStation,
  rollScytheStrike,
  simulateOfflineProgress,
  stepMillCrafting,
  strikePlot,
  toggleMillRecipe,
} from './simulation';
import { ripenAll, stateAfter } from './testStates';
import type { FieldEvent, GameState, MillGoodId } from './types';

const noLuck = () => 0.99;

/** Mill open, every crop known. */
function millState(): GameState {
  const state = stateAfter('amber_dragon');
  for (const crop of CROP_ORDER) state.totalCrops[crop] = 1;
  for (const id of MILL_GOOD_ORDER) state.millStations[id] = true;
  return state;
}

/** Gives exactly what this many batches need. */
function supply(state: GameState, id: MillGoodId, batches: number): void {
  for (const input of MILL_GOODS[id].inputs) {
    if (input.kind === 'crop') state.crops[input.id] = input.amount * batches;
    else state.millGoods[input.id] = input.amount * batches;
  }
}

describe('Mill crafting', () => {
  it('opens with the Rat King and waits for the player to start it', () => {
    const closed = createInitialState();
    expect(isMillUnlocked(closed)).toBe(false);
    expect(toggleMillRecipe(closed, 'flour')).toBe(false);
    const state = stateAfter('granary_rat_king');
    expect(isMillUnlocked(state)).toBe(true);
    supply(state, 'flour', 1);
    expect(stepMillCrafting(state, 1000).flour).toBe(0);
    expect(toggleMillRecipe(state, 'flour')).toBe(false); // Not opened yet
    // The Rat King gives what the first station costs
    expect(state.pearls).toBe(MILL_GOODS.flour.pearls);
    expect(openMillStation(state, 'flour')).toBe(true);
    expect(state).toMatchObject({ pearls: 0, millActive: { flour: true } });
    expect(openMillStation(state, 'flour')).toBe(false);
    state.totalCrops.apple = 1;
    expect(openMillStation(state, 'compote')).toBe(false);
    expect(stepMillCrafting(state, 1000, [], noLuck).flour).toBe(1);
  });

  it.each(MILL_GOOD_ORDER)('turns its inputs into %s, and stops when one is missing', (id) => {
    const state = millState();
    supply(state, id, 3);
    toggleMillRecipe(state, id);
    const events: FieldEvent[] = [];
    const seconds = getMillRecipeDurationSeconds(state, id);
    expect(seconds).toBe(MILL_GOODS[id].craftSeconds);
    expect(stepMillCrafting(state, seconds * 2, events, noLuck)[id]).toBe(2);
    expect(stepMillCrafting(state, seconds * 50, events, noLuck)[id]).toBe(1);
    expect(state.totalMillGoods[id]).toBe(3);
    expect(events).toContainEqual({ kind: 'mill_craft', good: id, amount: 2 });
    for (const input of MILL_GOODS[id].inputs) {
      expect(input.kind === 'crop' ? state.crops[input.id] : state.millGoods[input.id]).toBe(0);
    }
    supply(state, id, 1);
    const [first] = MILL_GOODS[id].inputs;
    if (first.kind === 'crop') state.crops[first.id] -= 1;
    else state.millGoods[first.id] -= 1;
    expect(stepMillCrafting(state, seconds * 50, [], noLuck)[id]).toBe(0);
  });

  it('hides each recipe, and what it pays for, until its crop is known', () => {
    const state = millState();
    expect(getRevealedMillGoods(state)).toEqual(MILL_GOOD_ORDER);
    for (const crop of CROP_ORDER) state.totalCrops[crop] = 0;
    const wheatOnly = getRevealedMillGoods(state);
    expect(wheatOnly).toContain('flour');
    expect(wheatOnly).not.toContain('compote');
    expect(wheatOnly).not.toContain('turnover');
    expect(isMillUpgradeUnlocked(state, 'mill_speed')).toBe(true);
    expect(isMillUpgradeUnlocked(state, 'mill_growth')).toBe(false);
    state.totalCrops.apple = 1;
    expect(getRevealedMillGoods(state)).toContain('turnover');
    expect(isMillUpgradeUnlocked(state, 'mill_growth')).toBe(true);
  });
});

describe('Mill upgrades', () => {
  it('need every good of a mixed price and take them all', () => {
    const state = millState();
    const { costs } = MILL_UPGRADES.mill_amber;
    const [tart, turnover] = [costs.tart!, costs.turnover!];
    state.millGoods.tart = 1e6;
    expect(buyMillUpgrade(state, 'mill_amber')).toBe(false);
    expect(state.millGoods.tart).toBe(1e6);
    state.millGoods.turnover = turnover[0] + turnover[1];
    expect(getMillBulkQuote(state, 'mill_amber', 'max').count).toBe(2);
    expect(hasAnyMillAction(state)).toBe(true);
    expect(buyMillUpgradeBulk(state, 'mill_amber', 'max')).toBe(2);
    expect(state.millGoods).toMatchObject({ turnover: 0, tart: 1e6 - tart[0] - tart[1] });
  });

  it.each(MILL_UPGRADE_ORDER)('can take %s to its last level', (id) => {
    const state = millState();
    if (id !== 'mill_crit') state.millUpgrades.mill_crit = 1;
    for (const good of MILL_GOOD_ORDER) state.millGoods[good] = 1e12;
    expect(buyMillUpgradeBulk(state, id, 'max')).toBe(MILL_UPGRADES[id].maxLevel);
    expect(getMillBulkQuote(state, id, '1').maxed).toBe(true);
    expect(buyMillUpgrade(state, id)).toBe(false);
  });

  it('open critical hits, then their strength', () => {
    const state = millState();
    expect(getCritChance(state)).toBe(0);
    expect(isMillUpgradeUnlocked(state, 'mill_crit_dmg')).toBe(false);
    state.millUpgrades.mill_crit = 1;
    expect(isMillUpgradeUnlocked(state, 'mill_crit_dmg')).toBe(true);
    expect(getCritChance(state)).toBeCloseTo(getCritChanceAtLevel(1), 6);
    state.upgrades.scythe_damage = 40;
    state.millUpgrades.mill_crit_dmg = MILL_UPGRADES.mill_crit_dmg.maxLevel;
    const crit = rollScytheStrike(state, () => 0);
    const normal = rollScytheStrike(state, noLuck);
    expect([crit.crit, normal.crit]).toEqual([true, false]);
    expect(crit.damage / normal.damage).toBeCloseTo(getCritMultiplier(state), 2);
  });

  it('apply to their formulas', () => {
    const state = millState();
    state.maxWaveUnlocked = 50;
    const giant = getExpectedHarvestYield(state, 'wheat', 1, { giant: true });
    const duration = getItemDurationSeconds(state, 'sun_hourglass');
    for (const id of MILL_UPGRADE_ORDER) state.millUpgrades[id] = MILL_UPGRADES[id].maxLevel;
    const { mill_basket, mill_growth, mill_giant, mill_amber, mill_items, mill_double, mill_saving } = MILL_UPGRADES;
    expect(getGrowthSpeedMultiplier(state)).toBeCloseTo(1 + (mill_growth.maxLevel * MILL_GROWTH_STEP_PCT) / 100, 6);
    expect(getExpectedHarvestYield(state, 'wheat', 1, { giant: true }) / giant).toBeCloseTo(
      (getMillBasketMultiplierAtLevel(mill_basket.maxLevel) * getGiantYieldMultiplierAtLevel(mill_giant.maxLevel)) /
        getGiantYieldMultiplierAtLevel(0),
      3,
    );
    expect(getPendingAmberBreakdown(state).bonusPct).toBeCloseTo(mill_amber.maxLevel * MILL_AMBER_STEP_PCT, 6);
    expect(getItemDurationSeconds(state, 'sun_hourglass') / duration).toBeCloseTo(
      1 + (mill_items.maxLevel * MILL_ITEM_DURATION_STEP_PCT) / 100,
      4,
    );
    expect(getMillSpeedMultiplier(state)).toBeGreaterThan(1);

    // Less Wheat per Flour, and sometimes two at once
    const wheat = getWheatPerFlourAtLevel(mill_saving.maxLevel);
    expect(wheat).toBeGreaterThan(0);
    expect(wheat).toBeLessThan(getWheatPerFlourAtLevel(0));
    const chance = getMillDoubleChanceAtLevel(mill_double.maxLevel);
    toggleMillRecipe(state, 'flour');
    state.millUpgrades.mill_vat = 0;
    const batch = getMillRecipeDurationSeconds(state, 'flour');
    state.crops.wheat = wheat;
    expect(stepMillCrafting(state, batch, [], () => chance - 0.01).flour).toBe(2);
    state.crops.wheat = wheat;
    expect(stepMillCrafting(state, batch, [], () => chance).flour).toBe(1);
  });

  it('make bigger batches, without ever emptying the harvests', () => {
    const state = millState();
    toggleMillRecipe(state, 'flour');
    state.millUpgrades.mill_vat = 3;
    const [{ amount }] = MILL_GOODS.flour.inputs;
    const seconds = getMillRecipeDurationSeconds(state, 'flour');
    const craft = (wheat: number) => {
      state.crops.wheat = wheat;
      expect(getMillRecipeInputs(state, 'flour')[0].amount).toBe(getMillBatchSize(state, 'flour') * amount);
      return { made: stepMillCrafting(state, seconds, [], noLuck).flour, left: state.crops.wheat };
    };
    expect(getMillVatSizeAtLevel(3)).toBe(8);
    expect(craft(100 * amount)).toEqual({ made: 8, left: 92 * amount });
    // Never more than its share, one unit aside
    expect(craft(12 * amount)).toEqual({ made: 12 * MILL_CROP_SHARE, left: 9 * amount });
    expect(craft(amount)).toEqual({ made: 1, left: 0 });
    // Goods have no other use: a batch may take them all
    toggleMillRecipe(state, 'tart');
    state.millGoods.compote = 6;
    expect(getMillBatchSize(state, 'tart')).toBe(2);
  });

  it('extend the longest absence', () => {
    const state = millState();
    const away = 48 * 3600;
    expect(simulateOfflineProgress(structuredClone(state), away)?.simulatedSeconds).toBe(OFFLINE_MAX_SECONDS);
    const { maxLevel } = MILL_UPGRADES.mill_offline;
    state.millUpgrades.mill_offline = maxLevel;
    expect(simulateOfflineProgress(state, away)).toMatchObject({
      simulatedSeconds: OFFLINE_MAX_SECONDS + maxLevel * MILL_OFFLINE_STEP_SECONDS,
      wasCapped: true,
    });
  });

  it('let the Bee hit one ripe neighbor, without chaining', () => {
    const state = millState();
    ripenAll(state, 1e30);
    const hits = () => {
      const events: FieldEvent[] = [];
      strikePlot(state, 12, 1, 0, events, () => 0, 'bee');
      return events.filter((e) => e.kind === 'hit').length;
    };
    expect(hits()).toBe(1);
    state.millUpgrades.mill_bee = MILL_UPGRADES.mill_bee.maxLevel;
    expect(hits()).toBe(2);
  });
});
