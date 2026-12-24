import { describe, expect, it } from 'vitest';
import { getWaveStats } from './config';
import {
  buyAlmanacUpgrade,
  buyBenchUpgrade,
  catchGoldenButterfly,
  claimMarketOrder,
  claimWindGift,
  completeFair,
  createInitialState,
  getAncestralSeedPreview,
  getGiantChance,
  getGoldenChance,
  getResourceCardProgress,
  getScythePower,
  getUnlockedTileCount,
  goToWave,
  interactTile,
  isCompanionUnlocked,
  isWaveWallForPlayer,
  queueMillBatch,
  sellResource,
  simulateOffline,
  stepSimulation,
  triggerNewYearPrestige,
  useActiveTool,
} from './simulation';
import { deserializeState, serializeState } from './save';

describe('Mill Harvest simulation engine', () => {
  it('starts small with 1 active plot on Wave 1, 0% golden and 0% giant crops', () => {
    const state = createInitialState(0);
    expect(state.currentRun.currentWave).toBe(1);
    expect(state.currentRun.maxWaveUnlocked).toBe(1);
    expect(getUnlockedTileCount(state.currentRun)).toBe(1);
    expect(state.currentRun.tiles.filter((t) => !t.locked).length).toBe(1);
    expect(getGoldenChance(state)).toBe(0);
    expect(getGiantChance(state)).toBe(0);

    const lockedTile = state.currentRun.tiles.find((t) => t.locked)!;
    expect(interactTile(state, lockedTile.index).length).toBe(0);
  });

  it('requires harvesting the Wave 1 quota (6 plants) before unlocking Wave 2', () => {
    const state = createInitialState(0);
    const quota = getWaveStats(1).harvestsToUnlockNext;
    expect(quota).toBe(6);

    for (let i = 0; i < quota - 1; i++) {
      const tile = state.currentRun.tiles.find((t) => !t.locked)!;
      tile.stage = 'mature';
      tile.hp = 1;
      interactTile(state, tile.index, [], () => 0.99);
    }
    expect(state.currentRun.maxWaveUnlocked).toBe(1);
    expect(state.currentRun.waveUnlockProgress).toBe(quota - 1);

    // 6th harvest unlocks Wave 2 and auto-advances on wave clear!
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 1;
    const events = interactTile(state, tile.index, [], () => 0.99);

    expect(state.currentRun.maxWaveUnlocked).toBe(2);
    expect(state.currentRun.currentWave).toBe(2);
    expect(events.some((e) => e.kind === 'wave_unlock')).toBe(true);

    // Stepping back to Wave 1 pauses auto-advance cleanly
    expect(goToWave(state, 1)).toBe(true);
    expect(state.currentRun.autoAdvanceWave).toBe(false);
  });

  it('creates Walls at Wave 11 & 21 that become conquerable via Fairs, Cards & Ancestral Steel', () => {
    const state = createInitialState(0);
    state.currentRun.maxWaveUnlocked = 21;

    goToWave(state, 11);
    expect(isWaveWallForPlayer(state)).toBe(true);
    const basePower = getScythePower(state, 'apple');
    expect(basePower).toBe(1);

    // Unlock Fairs + Ancestral Steel + Bronze Apple Card + Scythe 4
    state.allRun.completedFairs.push('fair_wheat', 'fair_autumn');
    state.allRun.almanacLevels.ancestral_steel = 3;
    state.allRun.lifetimeHarvestsByCrop.apple = 50; // Bronze card
    state.currentRun.benchLevels.scythe = 4;

    const boostedPower = getScythePower(state, 'apple');
    expect(boostedPower).toBeGreaterThanOrEqual(12);
    expect(isWaveWallForPlayer(state)).toBe(false);
  });

  it('triggers Critical Hits, levels Mastery Cards (Herbier) and unlocks Companions', () => {
    const state = createInitialState(0);
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 10;

    // rng() = 0.01 < base crit chance (0.04) -> guaranteed CRIT!
    const events = interactTile(state, tile.index, [], () => 0.01);
    const hitEv = events.find((e) => e.kind === 'hit');
    expect(hitEv && hitEv.kind === 'hit' && hitEv.crit).toBe(true);
    expect(state.allRun.totalLifetimeCrits).toBe(1);

    // Reaching 40 lifetime wheat unlocks Bronze Wheat Card
    state.allRun.lifetimeHarvestsByCrop.wheat = 40;
    expect(getResourceCardProgress(state.allRun, 'wheat').tier).toBe(1);

    // Sheepdog unlocks at Fair 1, Mill Fox at Fair 2
    expect(isCompanionUnlocked(state.allRun, 'bee_queen')).toBe(true);
    expect(isCompanionUnlocked(state.allRun, 'sheepdog')).toBe(false);
    state.currentRun.goods.flour = 25;
    completeFair(state, 'fair_wheat');
    expect(isCompanionUnlocked(state.allRun, 'sheepdog')).toBe(true);
  });

  it('claims Wind Gifts (Freebies) and catches Golden Butterflies on the farm', () => {
    const state = createInitialState(0);
    const coinsBefore = state.currentRun.coins;
    const reward = claimWindGift(state, () => 0.5);
    expect(reward).not.toBeNull();
    expect(state.currentRun.coins).toBeGreaterThan(coinsBefore);
    expect(state.currentRun.dewCharges).toBeGreaterThan(0);
    expect(state.allRun.windGift.charges).toBe(0);

    // Catching butterfly matures growing tile & grants coins/crops
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'growing';
    tile.growth = 0;
    const bRes = catchGoldenButterfly(state);
    expect(tile.stage).toBe('mature');
    expect(bRes.coins).toBeGreaterThan(0);
    expect(state.allRun.totalButterfliesCaught).toBe(1);
  });

  it('expands plot from 1 -> 2 -> 4 tiles live on the grid', () => {
    const state = createInitialState(0);
    state.currentRun.coins = 500;

    const ev1: ReturnType<typeof interactTile> = [];
    expect(buyBenchUpgrade(state, 'plot_size', ev1)).toBe(true);
    expect(getUnlockedTileCount(state.currentRun)).toBe(2);
    expect(ev1.filter((e) => e.kind === 'unlock_tile').length).toBe(1);

    const ev2: ReturnType<typeof interactTile> = [];
    expect(buyBenchUpgrade(state, 'plot_size', ev2)).toBe(true);
    expect(getUnlockedTileCount(state.currentRun)).toBe(4);
    expect(ev2.filter((e) => e.kind === 'unlock_tile').length).toBe(2);
  });

  it('sells crops for coins and crafts wheat into flour at the mill', () => {
    const state = createInitialState(0);
    state.currentRun.crops.wheat = 50;

    const earned = sellResource(state, 'wheat', 0.5);
    expect(earned).toBe(50);
    expect(state.currentRun.crops.wheat).toBe(25);
    expect(state.currentRun.coins).toBe(50);

    const added = queueMillBatch(state, 0, 2);
    expect(added).toBe(2);
    expect(state.currentRun.crops.wheat).toBe(5);

    stepSimulation(state, 180);
    expect(state.currentRun.goods.flour).toBe(2);
  });

  it('unlocks Golden crops at Fair 1 and Giant crops (+1% base) at Prestige 1 + Almanac cadastre', () => {
    const state = createInitialState(0);
    state.currentRun.goods.flour = 25;
    expect(getGoldenChance(state)).toBe(0);

    expect(completeFair(state, 'fair_wheat')).toBe(true);
    expect(getGoldenChance(state)).toBeGreaterThan(0);
    expect(getGiantChance(state)).toBe(0);

    state.allRun.completedFairs.push('fair_autumn', 'fair_grand_harvest');
    state.currentRun.seasonLevel = 10;
    const preview = getAncestralSeedPreview(state);
    expect(preview).toBeGreaterThan(0);

    const gained = triggerNewYearPrestige(state);
    expect(gained).toBe(preview);
    expect(state.allRun.year).toBe(2);
    expect(state.currentRun.currentWave).toBe(1);
    expect(getUnlockedTileCount(state.currentRun)).toBe(1);
    expect(getGiantChance(state)).toBeCloseTo(0.01, 5);

    expect(buyAlmanacUpgrade(state, 'ancestral_cadastre')).toBe(true);
    expect(buyAlmanacUpgrade(state, 'abundant_soil')).toBe(true);
    expect(getGiantChance(state)).toBeCloseTo(0.03, 5);

    state.currentRun.seasonLevel = 10;
    triggerNewYearPrestige(state);
    expect(getUnlockedTileCount(state.currentRun)).toBe(2);
  });

  it('simulates offline progress including mill, bees, tools, Wind Gifts and Resting Dew', () => {
    const state = createInitialState(0);
    state.currentRun.coins = 200;
    buyBenchUpgrade(state, 'plot_size');
    buyBenchUpgrade(state, 'season_bees');
    state.currentRun.crops.wheat = 30;
    queueMillBatch(state, 0, 3);
    state.allRun.tools.rain_shower.charges = 0;
    state.allRun.windGift.charges = 0;

    const report = simulateOffline(state, 2 * 3600);
    expect(report.chargesRestored).toBe(3);
    expect(report.windGiftsRestored).toBe(3);
    expect(report.dewGranted).toBeGreaterThan(0);
    expect(report.goodsCrafted.flour).toBe(3);
    expect(report.cropsGained.wheat ?? 0).toBeGreaterThan(0);
  });

  it('uses active Rain Shower tool and claims completed market orders', () => {
    const state = createInitialState(0);
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.growth = 0;
    tile.stage = 'growing';

    expect(useActiveTool(state, 'rain_shower')).toBe(true);
    expect(state.allRun.tools.rain_shower.charges).toBe(1);
    expect(tile.growth).toBeGreaterThan(0);

    const order = state.currentRun.orders[0];
    order.progress = order.goal;
    expect(claimMarketOrder(state, order.id)).toBe(true);
    expect(state.currentRun.ordersCompletedThisRun).toBe(1);
  });

  it('round-trips save v4 serialization cleanly', () => {
    const state = createInitialState(12345);
    state.currentRun.coins = 777;
    state.allRun.year = 3;
    state.allRun.lifetimeHarvestsByCrop.wheat = 250;
    const raw = serializeState(state);
    const restored = deserializeState(raw);
    expect(restored?.currentRun.coins).toBe(777);
    expect(restored?.allRun.year).toBe(3);
    expect(restored?.allRun.lifetimeHarvestsByCrop.wheat).toBe(250);
  });
});
