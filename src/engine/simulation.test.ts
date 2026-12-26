import { describe, expect, it } from 'vitest';
import { BENCH_UPGRADES, MAX_WAVE, OBELISK_TIERS, getWaveStats } from './config';
import {
  addPlayerXp,
  attackObelisk,
  buyAlmanacUpgrade,
  buyAllAffordableBenchUpgrades,
  buyAmberUpgrade,
  buyBenchUpgrade,
  buyBenchUpgradeBulk,
  buyContractUpgrade,
  buyWorkshopUpgrade,
  buyYearUpgrade,
  canAffordCosts,
  canAscend,
  cancelMillSlotQueue,
  catchGoldenButterfly,
  claimWindGift,
  completeFair,
  createInitialState,
  cycleClickZoneMode,
  fulfillAllReadyContracts,
  fulfillMarketContract,
  getActiveCalendarSeason,
  getAmberDropChance,
  getAncestralSeedPreview,
  getBenchBulkPreview,
  getChainScytheChance,
  getContractRunBonuses,
  getCritChance,
  getEffectiveClickZoneLevel,
  getEffectiveSellPrice,
  getGiantChance,
  getGoldenChance,
  getGrowthSpeedMultiplier,
  getMillSpeedMultiplier,
  getMomentumDamageMultiplier,
  getResourceCardProgress,
  getScythePower,
  getStartingWave,
  getUnlockedTileCount,
  getWaveSkipChance,
  getWindGiftRechargeSeconds,
  getZoneTargetIndices,
  goToWave,
  hasCrossScythe,
  interactTile,
  isAlmanacUpgradeVisible,
  isAmberShakeUnlocked,
  isBenchUpgradeVisible,
  isCalendarUnlocked,
  isCompanionUnlocked,
  isHerbariumUnlocked,
  isMenuUnlockMet,
  isToolUnlocked,
  isWaveMechanicUnlocked,
  isWaveWallForPlayer,
  isWorkshopUpgradeVisible,
  queueMillBatch,
  rerollMarketOffers,
  sellResource,
  setPreferredNextSeason,
  simulateOffline,
  startObeliskFight,
  stepSimulation,
  triggerNewYearPrestige,
  useActiveTool,
} from './simulation';
import { deserializeState, serializeState } from './save';

describe('Mill Harvest simulation engine (Waves 1-100, Dynamic Market & Obelisk Ascension)', () => {
  it('starts strictly with Établi + Obélisque Boss, linear 50-level +2% upgrades, and unlocks Tech Tiers by defeating Obelisk Bosses', () => {
    const state = createInitialState(0);
    expect(state.currentRun.currentWave).toBe(1);
    expect(state.currentRun.maxWaveUnlocked).toBe(1);
    expect(state.allRun.playerLevel).toBe(1);
    expect(state.allRun.obeliskLevel).toBe(0);
    expect(getUnlockedTileCount(state.allRun)).toBe(1);
    expect(state.currentRun.tiles.filter((t) => !t.locked).length).toBe(1);

    // At start (Boss 0): ONLY bench, obelisk & settings are unlocked!
    expect(isMenuUnlockMet(state, 'bench')).toBe(true);
    expect(isMenuUnlockMet(state, 'obelisk')).toBe(true);
    expect(isMenuUnlockMet(state, 'settings')).toBe(true);
    expect(isMenuUnlockMet(state, 'mill')).toBe(false);
    expect(isMenuUnlockMet(state, 'market')).toBe(false);
    expect(isMenuUnlockMet(state, 'milestones')).toBe(false);
    expect(isMenuUnlockMet(state, 'amber')).toBe(false);
    expect(isMenuUnlockMet(state, 'fairs')).toBe(false);
    expect(isMenuUnlockMet(state, 'prestige')).toBe(false);
    expect(isMenuUnlockMet(state, 'almanac')).toBe(false);
    expect(isToolUnlocked(state.allRun, 'rain_shower')).toBe(false);

    // Linear 50-level Bench upgrades (+2%/lvl = +100% at 50/50), paid gently in Wheat!
    expect(BENCH_UPGRADES.scythe.maxLevel).toBe(50);
    expect(BENCH_UPGRADES.watering.maxLevel).toBe(50);
    expect(BENCH_UPGRADES.harvest_yield.maxLevel).toBe(50);
    expect(BENCH_UPGRADES.basket.maxLevel).toBe(50);
    expect(BENCH_UPGRADES.scythe.costs[0][0]).toEqual({ kind: 'crop', id: 'wheat', amount: 2 });
    expect(BENCH_UPGRADES.scythe.costs[9][0].amount).toBeLessThan(35);

    expect(getScythePower(state)).toBeCloseTo(1.0, 2);
    state.currentRun.crops.wheat = 50;
    expect(buyBenchUpgrade(state, 'scythe')).toBe(true);
    expect(getScythePower(state)).toBeCloseTo(1.02, 2);
    state.currentRun.benchLevels.scythe = 50;
    expect(getScythePower(state)).toBeCloseTo(2.0, 2);

    // Leveling global XP unlocks Basket on Bench, while Moulin stays gated behind Boss #1!
    const lvlEvents: ReturnType<typeof interactTile> = [];
    addPlayerXp(state.allRun, 50, lvlEvents);
    expect(state.allRun.playerLevel).toBeGreaterThanOrEqual(3);
    expect(lvlEvents.some((e) => e.kind === 'level_up')).toBe(true);
    expect(isBenchUpgradeVisible(state, 'basket')).toBe(true);
    expect(isWorkshopUpgradeVisible(state, 'plot_size')).toBe(true);
    expect(isWorkshopUpgradeVisible(state, 'apiary_hives')).toBe(true);
    expect(isMenuUnlockMet(state, 'mill')).toBe(false);

    // Challenge & defeat Boss #1 (Menhir du Sillon): unlocks Moulin + Averse + x1.25 Scythe power!
    const fight = startObeliskFight(state);
    expect(fight).not.toBeNull();
    expect(fight!.tier).toBe(1);
    expect(fight!.maxHp).toBe(OBELISK_TIERS[0].hp);

    const bossEvents: ReturnType<typeof interactTile> = [];
    for (let i = 0; i < 70 && state.allRun.obeliskLevel < 1; i++) {
      attackObelisk(state, bossEvents, () => 0.99);
      stepSimulation(state, 0.26, bossEvents, () => 0.99);
    }
    expect(state.allRun.obeliskLevel).toBe(1);
    expect(bossEvents.some((e) => e.kind === 'obelisk_defeated')).toBe(true);
    expect(isMenuUnlockMet(state, 'mill')).toBe(true);
    expect(isToolUnlocked(state.allRun, 'rain_shower')).toBe(true);
    expect(isBenchUpgradeVisible(state, 'mill_stone')).toBe(true);
    expect(getScythePower(state)).toBeCloseTo(2.5, 2); // 2.00 * 1.25!
    expect(isMenuUnlockMet(state, 'market')).toBe(false);

    // Defeating Boss #2 unlocks Market & Milestones, Boss #3 unlocks Amber, Boss #4 Fairs, Boss #5 Ascension
    state.allRun.obeliskLevel = 2;
    expect(isMenuUnlockMet(state, 'market')).toBe(true);
    expect(isMenuUnlockMet(state, 'milestones')).toBe(true);
    expect(isMenuUnlockMet(state, 'amber')).toBe(false);
    state.allRun.obeliskLevel = 3;
    expect(isMenuUnlockMet(state, 'amber')).toBe(true);
    state.allRun.obeliskLevel = 4;
    expect(isMenuUnlockMet(state, 'fairs')).toBe(true);
    state.allRun.obeliskLevel = 5;
    expect(isMenuUnlockMet(state, 'prestige')).toBe(true);
    expect(isMenuUnlockMet(state, 'almanac')).toBe(true);

    expect(getCritChance(state)).toBe(0);
    expect(getGiantChance(state)).toBe(0);
    expect(getGoldenChance(state)).toBe(0);
    expect(getChainScytheChance(state)).toBe(0);
    expect(canAscend(state)).toBe(false);
    expect(isBenchUpgradeVisible(state, 'giant_compost')).toBe(false);
    expect(isBenchUpgradeVisible(state, 'chain_edge')).toBe(false);

    const lockedTile = state.currentRun.tiles.find((t) => t.locked)!;
    expect(interactTile(state, lockedTile.index).length).toBe(0);
  });

  it('triggers Obelisk fight defeat cleanly when timer expires before HP reaches 0', () => {
    const state = createInitialState(0);
    const fight = startObeliskFight(state);
    expect(fight).not.toBeNull();
    stepSimulation(state, fight!.timeLimit + 1);
    expect(state.currentRun.obeliskFight?.lastResult).toBe('defeat');
    expect(state.allRun.obeliskLevel).toBe(0);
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

    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 1;
    const events = interactTile(state, tile.index, [], () => 0.99);

    expect(state.currentRun.maxWaveUnlocked).toBe(2);
    expect(state.currentRun.currentWave).toBe(2);
    expect(state.allRun.highestWaveEver).toBe(2);
    expect(events.some((e) => e.kind === 'wave_unlock')).toBe(true);

    expect(goToWave(state, 1)).toBe(true);
    expect(state.currentRun.autoAdvanceWave).toBe(false);
  });

  it('unlocks mechanics on non-linear milestones: V8 Crit, V15 Giant x3, V24 Golden x4, V35 Momentum, V48 Chain', () => {
    const state = createInitialState(0);
    state.allRun.playerLevel = 25;
    state.allRun.obeliskLevel = 5;

    // Wave 8: Crits & Ascension unlock
    state.currentRun.maxWaveUnlocked = 8;
    state.allRun.highestWaveEver = 8;
    expect(isWaveMechanicUnlocked(state, 'abundant_crit')).toBe(true);
    expect(canAscend(state)).toBe(true);
    expect(getCritChance(state)).toBeCloseTo(0.04, 4);
    expect(getGiantChance(state)).toBe(0);

    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 10;
    const hitEvents = interactTile(state, tile.index, [], () => 0.01);
    const hitEv = hitEvents.find((e) => e.kind === 'hit');
    expect(hitEv && hitEv.kind === 'hit' && hitEv.crit).toBe(true);
    expect(state.allRun.totalLifetimeCrits).toBe(1);

    // Wave 15: Giant Crops (x3) + Humus des Géants unlock!
    state.currentRun.maxWaveUnlocked = 15;
    state.allRun.highestWaveEver = 15;
    expect(isWaveMechanicUnlocked(state, 'giant_crops')).toBe(true);
    expect(getGiantChance(state)).toBeCloseTo(0.03, 4);
    expect(isBenchUpgradeVisible(state, 'giant_compost')).toBe(true);
    expect(getGoldenChance(state)).toBe(0);

    // Wave 24: Golden Plots (x4) unlock + multi-source +1% stacking across 4 pillars!
    state.currentRun.maxWaveUnlocked = 24;
    state.allRun.highestWaveEver = 24;
    expect(isWaveMechanicUnlocked(state, 'golden_crops')).toBe(true);
    expect(getGoldenChance(state)).toBeCloseTo(0.02, 4);
    state.currentRun.benchLevels.golden_manure = 1; // +1%
    state.allRun.workshopLevels.golden_pollen = 1; // +1%
    state.allRun.almanacLevels.golden_seeds = 1; // +1%
    state.allRun.amberShopLevels.golden_dew = 1; // +1%
    expect(getGoldenChance(state)).toBeCloseTo(0.06, 4);

    // Wave 35: Harvest Momentum builds up on hits and decays after idle
    state.currentRun.maxWaveUnlocked = 35;
    state.allRun.highestWaveEver = 35;
    expect(getMomentumDamageMultiplier(state)).toBe(1);
    const tile35 = state.currentRun.tiles.find((t) => !t.locked)!;
    tile35.stage = 'mature';
    tile35.hp = 50;
    interactTile(state, tile35.index, [], () => 0.99);
    expect(state.currentRun.momentum).toBeGreaterThan(0);
    expect(getMomentumDamageMultiplier(state)).toBeGreaterThan(1);
    stepSimulation(state, 10);
    expect(state.currentRun.momentum).toBeLessThan(6);

    // Wave 48: Chain Scythe arcs to neighbor mature tiles!
    state.currentRun.maxWaveUnlocked = 48;
    state.allRun.highestWaveEver = 48;
    expect(getChainScytheChance(state)).toBeCloseTo(0.08, 4);
    expect(isBenchUpgradeVisible(state, 'chain_edge')).toBe(true);
    state.currentRun.crops.wheat = 500;
    state.currentRun.goods.flour = 20;
    buyWorkshopUpgrade(state, 'plot_size'); // 2 tiles
    buyWorkshopUpgrade(state, 'plot_size'); // 4 tiles
    const unlocked = state.currentRun.tiles.filter((t) => !t.locked);
    for (const t of unlocked) {
      t.stage = 'mature';
      t.hp = 100;
    }
    const chainEvents = interactTile(state, unlocked[0].index, [], () => 0.05);
    expect(chainEvents.some((e) => e.kind === 'chain_arc')).toBe(true);
  });

  it('supports Obelisk-style Ascension Ranks, Tier 1 Almanac & keeps Tier 2/3 locked for now', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 5;
    state.currentRun.maxWaveUnlocked = 15;
    state.allRun.highestWaveEver = 15;
    state.currentRun.seasonLevel = 6;

    // Ascending at Wave 15 grants Seeds AND advances Ascension Rank directly to Rank 2!
    const preview = getAncestralSeedPreview(state);
    expect(preview).toBeGreaterThanOrEqual(10);

    const res = triggerNewYearPrestige(state);
    expect(res.seedsGained).toBe(preview);
    expect(res.rankUp).toBe(true);
    expect(res.newRank).toBe(2);
    expect(state.allRun.totalAscensions).toBe(1);
    expect(state.allRun.ascensionRank).toBe(2);
    // Rank 2 (+1%) + Printemps (+3%) Wave Skip!
    expect(getWaveSkipChance(state)).toBeCloseTo(0.04, 4);

    // Only Tier 1 Almanac upgrades (Damage, Yield, Growth, Crit, Offline, Extra Mill) are available for now!
    expect(isAlmanacUpgradeVisible(state, 'ancestral_steel')).toBe(true);
    expect(isAlmanacUpgradeVisible(state, 'soil_memory')).toBe(true);
    expect(isAlmanacUpgradeVisible(state, 'living_spring')).toBe(true);
    expect(isAlmanacUpgradeVisible(state, 'wall_breaker')).toBe(false); // Tier 2 locked
    expect(isAlmanacUpgradeVisible(state, 'wave_skip')).toBe(false); // Tier 3 locked
    expect(isAlmanacUpgradeVisible(state, 'starting_wave')).toBe(false); // Tier 3 locked

    state.allRun.highestWaveEver = 40;
    state.allRun.ancestralSeeds = 200;
    expect(buyAlmanacUpgrade(state, 'ancestral_steel')).toBe(true);
    expect(buyAlmanacUpgrade(state, 'soil_memory')).toBe(true);
    expect(buyAlmanacUpgrade(state, 'wall_breaker')).toBe(false);
    expect(buyAlmanacUpgrade(state, 'wave_skip')).toBe(false);
    expect(buyAlmanacUpgrade(state, 'starting_wave')).toBe(false);
    expect(getStartingWave(state.allRun)).toBe(1);

    // Triggering Wave Skip (from Rank 2 + Spring = 4%) still leaps +2 waves cleanly!
    state.currentRun.currentWave = 1;
    state.currentRun.maxWaveUnlocked = 1;
    state.currentRun.waveUnlockProgress = getWaveStats(1).harvestsToUnlockNext - 1;
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 1;
    const ev = interactTile(state, tile.index, [], () => 0.01); // 0.01 < waveSkipChance (0.04)
    const unlockEv = ev.find((e) => e.kind === 'wave_unlock');
    expect(unlockEv && unlockEv.kind === 'wave_unlock' && unlockEv.skipped).toBe(true);
    expect(state.currentRun.maxWaveUnlocked).toBe(3);
  });

  it('powers Obelisk-style Contracts with Contract Points, stacking Ascension bonuses, Golden Contracts & reset on Ascension', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 5;
    state.currentRun.maxWaveUnlocked = 12;
    state.allRun.highestWaveEver = 12;
    expect(state.currentRun.market.contracts.length).toBe(3);

    const boostedPrice = getEffectiveSellPrice(state, state.currentRun.market.boostedCrop);
    expect(boostedPrice.isBoosted).toBe(true);
    expect(boostedPrice.price).toBeGreaterThan(boostedPrice.basePrice);

    const seedsBefore = getAncestralSeedPreview(state);
    state.currentRun.crops.wheat = 5000;
    state.currentRun.goods.flour = 500;
    const c0 = state.currentRun.market.contracts[0];
    const coinsBefore = state.currentRun.coins;
    const completed = fulfillMarketContract(state, c0.id);
    expect(completed).not.toBeNull();
    expect(state.currentRun.coins).toBe(coinsBefore + c0.rewardCoins);
    expect(state.currentRun.contractPoints).toBeGreaterThanOrEqual(1);
    expect(getContractRunBonuses(state).completed).toBe(1);
    expect(getContractRunBonuses(state).seedBonus).toBeCloseTo(0.01, 4);

    // Claim All ready contracts stacks Ascension Seed preview!
    const batch = fulfillAllReadyContracts(state, () => 0.99);
    expect(batch.count).toBeGreaterThanOrEqual(2);
    expect(getAncestralSeedPreview(state)).toBeGreaterThan(seedsBefore);

    // Seasonal Contract Upgrade: extra slot expands from 3 -> 4 contracts immediately!
    state.currentRun.contractPoints = 30;
    expect(buyContractUpgrade(state, 'contract_slots')).toBe(true);
    expect(state.currentRun.market.contracts.length).toBe(4);

    // Reroll enforces cooldown & can spawn Golden Contracts (rng = 0.01 < golden chance)
    expect(rerollMarketOffers(state, false, () => 0.01)).toBe(true);
    expect(state.currentRun.market.contracts.some((c) => c.golden && c.rewardAmber > 0)).toBe(true);
    expect(rerollMarketOffers(state)).toBe(false);
    stepSimulation(state, 31);
    expect(rerollMarketOffers(state)).toBe(true);

    // Ascension resets seasonal Contract Points & Upgrades, but PRESERVES active contracts & their scaled quantities!
    const amountsBeforeAscend = state.currentRun.market.contracts.slice(0, 3).map((c) => c.amount);
    triggerNewYearPrestige(state);
    expect(state.currentRun.contractPoints).toBe(0);
    expect(state.currentRun.contractUpgradeLevels.contract_slots).toBe(0);
    expect(state.currentRun.market.contractsCompletedThisRun).toBe(0);
    expect(state.currentRun.market.contracts.length).toBe(3);
    expect(state.currentRun.market.contracts.map((c) => c.amount)).toEqual(amountsBeforeAscend);
  });

  it('unlocks late-game V62 Solar Dew, V75 Overharvest Mill, V88 Astral Crit, V96 Eternal Sap and V100 Sanctuary', () => {
    const state = createInitialState(0);
    state.currentRun.maxWaveUnlocked = MAX_WAVE;
    state.allRun.highestWaveEver = MAX_WAVE;

    goToWave(state, 100);
    const activeTile = state.currentRun.tiles.find((t) => !t.locked)!;
    expect(activeTile.growth / activeTile.maxGrowth).toBeGreaterThanOrEqual(0.24);

    activeTile.stage = 'mature';
    activeTile.hp = 1000;
    const astralEvents = interactTile(state, activeTile.index, [], () => 0.01);
    const hitEv = astralEvents.find((e) => e.kind === 'hit');
    expect(hitEv && hitEv.kind === 'hit' && hitEv.astral).toBe(true);

    activeTile.golden = true;
    activeTile.hp = 1;
    const harvestEvents = interactTile(state, activeTile.index, [], () => 0.05);
    const hEv = harvestEvents.find((e) => e.kind === 'harvest');
    expect(hEv && hEv.kind === 'harvest' && hEv.bonusGoodId).toBeDefined();
    expect(state.allRun.sanctuary100Cleared).toBe(true);
  });

  it('creates Walls at Wave 13 (Apples) that become conquerable via Fairs, Cards & Ascension', () => {
    const state = createInitialState(0);
    state.currentRun.maxWaveUnlocked = 13;
    state.allRun.highestWaveEver = 13;

    goToWave(state, 13);
    expect(isWaveWallForPlayer(state)).toBe(true);
    expect(getScythePower(state, 'apple')).toBe(1);

    state.allRun.obeliskLevel = 5;
    state.allRun.completedFairs.push('fair_wheat', 'fair_autumn');
    state.allRun.almanacLevels.ancestral_steel = 8;
    state.allRun.lifetimeHarvestsByCrop.apple = 50; // Bronze card
    state.currentRun.benchLevels.scythe = 25;

    expect(getScythePower(state, 'apple')).toBeGreaterThanOrEqual(20);
    expect(isWaveWallForPlayer(state)).toBe(false);
  });

  it('levels Mastery Cards (Herbier) and unlocks Companions across Fairs', () => {
    const state = createInitialState(0);
    state.allRun.lifetimeHarvestsByCrop.wheat = 40;
    expect(getResourceCardProgress(state.allRun, 'wheat').tier).toBe(1);

    expect(isCompanionUnlocked(state.allRun, 'bee_queen')).toBe(true);
    expect(isCompanionUnlocked(state.allRun, 'sheepdog')).toBe(false);
    expect(isCompanionUnlocked(state.allRun, 'night_owl')).toBe(false);

    state.currentRun.goods.flour = 25;
    completeFair(state, 'fair_wheat');
    expect(isCompanionUnlocked(state.allRun, 'sheepdog')).toBe(true);

    state.currentRun.goods.jam = 30;
    state.currentRun.goods.pie = 24;
    completeFair(state, 'fair_twilight');
    expect(isCompanionUnlocked(state.allRun, 'night_owl')).toBe(true);
  });

  it('claims Wind Gifts, catches Butterflies, expands plots, sells & mills cleanly', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 3;
    state.allRun.windGift.charges = 1;
    const reward = claimWindGift(state, () => 0.5);
    expect(reward).not.toBeNull();
    expect(state.currentRun.dewCharges).toBeGreaterThan(0);

    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'growing';
    tile.growth = 0;
    const bRes = catchGoldenButterfly(state);
    expect(tile.stage).toBe('mature');
    expect(bRes.coins).toBeGreaterThan(0);

    state.allRun.playerLevel = 10;
    state.currentRun.coins = 500;
    state.currentRun.crops.wheat = 200;
    expect(buyWorkshopUpgrade(state, 'plot_size')).toBe(true);
    expect(getUnlockedTileCount(state.allRun)).toBe(2);

    // Buy All purchases multiple affordable temporary bench levels in cheapest-first order
    const bought = buyAllAffordableBenchUpgrades(state);
    expect(bought.length).toBeGreaterThanOrEqual(4);
    expect(state.currentRun.benchLevels.scythe).toBeGreaterThanOrEqual(1);
    expect(state.currentRun.benchLevels.watering).toBeGreaterThanOrEqual(1);

    state.currentRun.crops.wheat = 50;
    const earned = sellResource(state, 'wheat', 0.5);
    expect(earned).toBeGreaterThanOrEqual(50);

    const added = queueMillBatch(state, 0, 2);
    expect(added).toBe(2);
    stepSimulation(state, 240);
    expect(state.currentRun.goods.flour).toBe(2);

    // Cancelling a queued batch refunds the raw inputs cleanly
    state.currentRun.crops.wheat = 24;
    expect(queueMillBatch(state, 0, 2)).toBe(2);
    expect(state.currentRun.crops.wheat).toBe(0);
    expect(cancelMillSlotQueue(state, 0)).toBe(2);
    expect(state.currentRun.crops.wheat).toBe(24);
    expect(state.currentRun.millSlots[0].queued).toBe(0);

    tile.growth = 0;
    tile.stage = 'growing';
    expect(useActiveTool(state, 'rain_shower')).toBe(true);
    expect(tile.growth).toBeGreaterThan(0);
  });

  it('simulates offline progress including mill, bees, tools, Wind Gifts and Resting Dew', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 3;
    state.allRun.playerLevel = 10;
    state.currentRun.crops.wheat = 100;
    state.currentRun.goods.flour = 20;
    buyWorkshopUpgrade(state, 'plot_size');
    buyWorkshopUpgrade(state, 'plot_size');
    buyWorkshopUpgrade(state, 'apiary_hives');
    state.currentRun.crops.wheat = 36;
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

  it('keeps Mill Atelier upgrades permanent across Ascensions while resetting temporary Bench upgrades', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 5;
    state.allRun.playerLevel = 15;
    state.currentRun.maxWaveUnlocked = 15;
    state.allRun.highestWaveEver = 15;
    state.currentRun.coins = 1000;
    state.currentRun.crops.wheat = 300;
    state.currentRun.goods.flour = 40;
    state.currentRun.goods.bread = 15;
    state.allRun.completedFairs.push('fair_wheat');

    // Buy temporary Bench + permanent Mill Atelier upgrades
    expect(buyBenchUpgrade(state, 'scythe')).toBe(true);
    expect(buyBenchUpgrade(state, 'sharp_edge')).toBe(true);
    expect(buyWorkshopUpgrade(state, 'plot_size')).toBe(true); // 2 tiles
    expect(buyWorkshopUpgrade(state, 'plot_size')).toBe(true); // 4 tiles
    expect(buyWorkshopUpgrade(state, 'apiary_hives')).toBe(true); // 1 bee
    expect(buyWorkshopUpgrade(state, 'cross_scythe')).toBe(true); // permanent cross scythe
    expect(hasCrossScythe(state)).toBe(true);

    // Queue Mill batches and keep crafted goods on hand before ascending
    state.currentRun.crops.wheat = 60;
    expect(queueMillBatch(state, 0, 3)).toBe(3);
    stepSimulation(state, 45);
    const flourBeforeAscend = state.currentRun.goods.flour;
    const progressBeforeAscend = state.currentRun.millSlots[0].progress;
    expect(progressBeforeAscend).toBeGreaterThan(0);

    // Ascend to a new Year!
    const res = triggerNewYearPrestige(state);
    expect(res.seedsGained).toBeGreaterThan(0);

    // Temporary Bench & raw crops reset cleanly
    expect(state.currentRun.benchLevels.scythe).toBe(0);
    expect(state.currentRun.benchLevels.sharp_edge).toBe(0);
    expect(state.currentRun.crops.wheat).toBe(0);

    // Permanent Mill Atelier, milled goods & active mill queues persist across Ascension!
    expect(state.allRun.workshopLevels.plot_size).toBe(2);
    expect(getUnlockedTileCount(state.allRun)).toBe(4);
    expect(state.currentRun.tiles.filter((t) => !t.locked).length).toBe(4);
    expect(state.allRun.workshopLevels.apiary_hives).toBe(1);
    expect(state.currentRun.helpers.length).toBe(1);
    expect(hasCrossScythe(state)).toBe(true);
    expect(state.currentRun.goods.flour).toBe(flourBeforeAscend);
    expect(state.currentRun.millSlots[0].queued).toBe(3);
    expect(state.currentRun.millSlots[0].progress).toBeCloseTo(progressBeforeAscend, 4);
  });

  it('gates Solar Amber Crystallization (V.13/Fair 1), Amber Shop, Amber Shake & Herbarium (V.75+)', () => {
    const state = createInitialState(0);
    // At Wave 1 / Boss 0: Herbarium, Fairs, Amber & Ascension hidden, Crystallization 0%
    expect(isHerbariumUnlocked(state)).toBe(false);
    expect(isMenuUnlockMet(state, 'herbarium')).toBe(false);
    expect(isMenuUnlockMet(state, 'fairs')).toBe(false);
    expect(isMenuUnlockMet(state, 'amber')).toBe(false);
    expect(isMenuUnlockMet(state, 'prestige')).toBe(false);
    expect(getAmberDropChance(state, true)).toBe(0);

    // Defeating Boss #3 unlocks Amber Tech Tier + Wind Gifts!
    state.allRun.obeliskLevel = 3;
    state.allRun.windGift.charges = 1;
    const gift = claimWindGift(state, () => 0.5);
    expect(gift?.amber).toBe(1);
    expect(state.allRun.solarAmber).toBe(1);
    expect(isMenuUnlockMet(state, 'amber')).toBe(true);

    // Completing Fair 1 grants +5 Solar Amber and unlocks Crystallization drops!
    state.currentRun.goods.flour = 25;
    expect(completeFair(state, 'fair_wheat')).toBe(true);
    expect(state.allRun.solarAmber).toBe(6);
    expect(getAmberDropChance(state, true)).toBeGreaterThan(0);

    // Buy Alambic Solaire -> reduces Wind Gift recharge timer!
    const baseTimer = getWindGiftRechargeSeconds(state.allRun);
    expect(buyAmberUpgrade(state, 'sap_flow')).toBe(true);
    expect(getWindGiftRechargeSeconds(state.allRun)).toBeLessThan(baseTimer);

    // Unlock Secousse d'Ambre & fire it to crystallize Solar Amber!
    state.allRun.solarAmber = 50;
    expect(buyAmberUpgrade(state, 'amber_shake_unlock')).toBe(true);
    expect(isAmberShakeUnlocked(state.allRun)).toBe(true);
    expect(state.allRun.tools.amber_shake.charges).toBe(1);
    const amberBefore = state.allRun.solarAmber;
    expect(useActiveTool(state, 'amber_shake')).toBe(true);
    expect(state.allRun.solarAmber).toBeGreaterThan(amberBefore);

    // Herbarium unlocks strictly at Wave 75+
    state.currentRun.maxWaveUnlocked = 74;
    state.allRun.highestWaveEver = 74;
    expect(isHerbariumUnlocked(state)).toBe(false);
    state.currentRun.maxWaveUnlocked = 75;
    state.allRun.highestWaveEver = 75;
    expect(isHerbariumUnlocked(state)).toBe(true);
    expect(isMenuUnlockMet(state, 'herbarium')).toBe(true);
  });

  it('cycles 4 rich Calendar Seasons across Ascensions and grants Year Rings + Year Upgrades at New Year Solstice', () => {
    const state = createInitialState(0);
    state.allRun.obeliskLevel = 5;
    // Before 1st Ascension, calendar is inactive (clean early game)
    expect(isCalendarUnlocked(state.allRun)).toBe(false);
    expect(getActiveCalendarSeason(state.allRun)).toBeNull();
    expect(isMenuUnlockMet(state, 'seasons')).toBe(false);

    const baseGrowth = getGrowthSpeedMultiplier(state);

    // Ascension 1 -> Spring (growth +15%, calendar unlocks!)
    state.currentRun.maxWaveUnlocked = 10;
    const asc1 = triggerNewYearPrestige(state);
    expect(asc1.nextSeason).toBe('spring');
    expect(asc1.newYear).toBe(false);
    expect(isCalendarUnlocked(state.allRun)).toBe(true);
    expect(getActiveCalendarSeason(state.allRun)).toBe('spring');
    expect(getGrowthSpeedMultiplier(state)).toBeGreaterThan(baseGrowth * 1.14);

    // Ascension 2 -> Summer (special chances x1.25!)
    state.currentRun.maxWaveUnlocked = 15;
    const asc2 = triggerNewYearPrestige(state);
    expect(asc2.nextSeason).toBe('summer');
    expect(getActiveCalendarSeason(state.allRun)).toBe('summer');

    // Ascension 3 -> Autumn (Mill speed +18%!)
    const millBefore = getMillSpeedMultiplier(state);
    state.currentRun.maxWaveUnlocked = 15;
    const asc3 = triggerNewYearPrestige(state);
    expect(asc3.nextSeason).toBe('autumn');
    expect(getMillSpeedMultiplier(state)).toBeGreaterThan(millBefore * 1.15);

    // Ascension 4 -> Winter (harder HP, ×1.5 Amber Crystallization, +20% Ascension Seeds!)
    state.currentRun.maxWaveUnlocked = 15;
    const asc4 = triggerNewYearPrestige(state);
    expect(asc4.nextSeason).toBe('winter');
    expect(asc4.newYear).toBe(false);
    expect(state.allRun.year).toBe(1);

    // Ascension 5 (finishing Winter!) -> New Year An 2 + Year Rings ◎ + Solstice Amber ✦!
    state.currentRun.maxWaveUnlocked = 40;
    const amberBefore = state.allRun.solarAmber;
    const asc5 = triggerNewYearPrestige(state);
    expect(asc5.newYear).toBe(true);
    expect(asc5.nextSeason).toBe('spring');
    expect(state.allRun.year).toBe(2);
    expect(asc5.ringsGained).toBe(2); // 1 + floor(40/35)
    expect(state.allRun.yearRings).toBe(2);
    expect(state.allRun.solarAmber).toBeGreaterThan(amberBefore);

    // Buy permanent Year Upgrade & Calendar Mastery!
    const powerBefore = getScythePower(state);
    expect(buyYearUpgrade(state, 'eternal_rings')).toBe(true);
    expect(getScythePower(state)).toBeGreaterThan(powerBefore);

    state.allRun.yearRings = 10;
    expect(buyYearUpgrade(state, 'calendar_mastery')).toBe(true);
    expect(setPreferredNextSeason(state, 'autumn')).toBe(true);
    state.currentRun.maxWaveUnlocked = 15;
    const ascCustom = triggerNewYearPrestige(state);
    expect(ascCustom.nextSeason).toBe('autumn');
  });

  it('supports progressive 3-tier AoE clicking (Cross 5 -> Square 3x3 -> Full 4x4) for harvesting & watering with mode toggle', () => {
    const state = createInitialState(0);
    state.allRun.playerLevel = 15;
    state.allRun.completedFairs.push('fair_wheat');
    state.allRun.workshopLevels.plot_size = 6; // All 16 tiles unlocked
    state.currentRun.tiles.forEach((t) => {
      t.locked = false;
      t.stage = 'growing';
      t.growth = 0;
      t.maxGrowth = 100;
    });

    // Verify target geometry around tile 5 (row 1, col 1)
    expect(getZoneTargetIndices(5, 0).length).toBe(1);
    expect(getZoneTargetIndices(5, 1).length).toBe(5);
    expect(getZoneTargetIndices(5, 2).length).toBe(9);
    expect(getZoneTargetIndices(5, 3).length).toBe(16);

    // Unlock Level 1 & Level 2 Area Watering (Cross -> 3x3 Square)
    state.currentRun.goods.cider = 10;
    state.currentRun.goods.jam = 10;
    expect(buyWorkshopUpgrade(state, 'area_watering')).toBe(true);
    expect(buyWorkshopUpgrade(state, 'area_watering')).toBe(true);
    expect(getEffectiveClickZoneLevel(state, 'water')).toBe(2);

    const waterEvents = interactTile(state, 5, [], () => 0.99);
    expect(waterEvents.filter((e) => e.kind === 'water').length).toBe(9);

    // Unlock Level 3 Faux en Arc (Full 4x4 harvest in one click!)
    state.currentRun.goods.bread = 10;
    state.currentRun.goods.jam = 10;
    state.currentRun.goods.elixir = 10;
    expect(buyWorkshopUpgrade(state, 'cross_scythe')).toBe(true);
    expect(buyWorkshopUpgrade(state, 'cross_scythe')).toBe(true);
    expect(buyWorkshopUpgrade(state, 'cross_scythe')).toBe(true);
    state.currentRun.tiles.forEach((t) => {
      t.stage = 'mature';
      t.hp = 100;
    });
    const hitEvents = interactTile(state, 5, [], () => 0.99);
    expect(hitEvents.filter((e) => e.kind === 'hit').length).toBe(16);

    // Cycle click zone mode down to 'single' (1 tile)
    expect(cycleClickZoneMode(state)).toBe('single');
    expect(getEffectiveClickZoneLevel(state, 'harvest')).toBe(0);
    const singleHit = interactTile(state, 5, [], () => 0.99);
    expect(singleHit.filter((e) => e.kind === 'hit').length).toBe(1);
  });

  it('round-trips save v11 serialization and seamlessly migrates v7 saves into permanent Mill Atelier, Contracts, Obelisk & Seasons', () => {
    const state = createInitialState(12345);
    state.currentRun.coins = 777;
    state.allRun.obeliskLevel = 4;
    state.allRun.year = 3;
    state.allRun.yearRings = 5;
    state.allRun.calendarSeason = 'autumn';
    state.allRun.ascensionRank = 4;
    state.allRun.solarAmber = 25;
    state.currentRun.contractPoints = 42;
    state.allRun.workshopLevels.plot_size = 3;
    const raw = serializeState(state);
    const restored = deserializeState(raw);
    expect(restored?.version).toBe(11);
    expect(restored?.allRun.obeliskLevel).toBe(4);
    expect(restored?.currentRun.coins).toBe(777);
    expect(restored?.allRun.ascensionRank).toBe(4);
    expect(restored?.allRun.solarAmber).toBe(25);
    expect(restored?.allRun.yearRings).toBe(5);
    expect(restored?.allRun.calendarSeason).toBe('autumn');
    expect(restored?.currentRun.contractPoints).toBe(42);
    expect(restored?.allRun.workshopLevels.plot_size).toBe(3);

    const legacyV7 = JSON.stringify({
      version: 7,
      lastSavedAt: 999,
      weatherClockSeconds: 10,
      currentRun: {
        ...state.currentRun,
        contractPoints: undefined,
        contractUpgradeLevels: undefined,
        maxWaveUnlocked: 22,
        benchLevels: {
          plot_size: 4,
          scythe: 5,
          watering: 2,
          season_bees: 2,
          mill_sacks: 3,
          mill_stone: 1,
          basket: 1,
          giant_compost: 0,
          chain_edge: 0,
        },
      },
      allRun: {
        ...state.allRun,
        workshopLevels: undefined,
        yearUpgradeLevels: undefined,
        yearRings: undefined,
        calendarSeason: undefined,
        totalAscensions: 4,
        almanacLevels: {
          ...state.allRun.almanacLevels,
          auto_mill_loop: 1,
        },
      },
      settings: state.settings,
    });
    const migrated = deserializeState(legacyV7);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(11);
    expect(migrated?.allRun.workshopLevels.plot_size).toBe(4);
    expect(migrated?.allRun.workshopLevels.apiary_hives).toBe(2);
    expect(migrated?.allRun.workshopLevels.mill_silos).toBe(3);
    expect(migrated?.allRun.workshopLevels.auto_mill_loop).toBe(1);
    expect(migrated?.allRun.workshopLevels.cross_scythe).toBe(1);
    expect(migrated?.allRun.yearRings).toBe(1); // 4 ascensions = 1 retro Year Ring!
    expect(migrated?.currentRun.contractPoints).toBe(0);
    expect(migrated?.currentRun.contractUpgradeLevels.contract_slots).toBe(0);
  });

  it('applies fractional yield from Main Fertile at level 1, handles x1/x5/Max bulk bench buys & clamps corrupt saves', () => {
    const state = createInitialState(0);
    // Guard against undefined costs
    expect(canAffordCosts(state.currentRun, undefined)).toBe(false);

    // Level 1 Main Fertile (+2% yield) grants +1 extra crop when rng < 0.02 (instead of rounding to 1 forever!)
    state.currentRun.crops.wheat = 10;
    expect(buyBenchUpgrade(state, 'harvest_yield')).toBe(true);
    const tile = state.currentRun.tiles.find((t) => !t.locked)!;
    tile.stage = 'mature';
    tile.hp = 1;
    const evProc = interactTile(state, tile.index, [], () => 0.01);
    const hProc = evProc.find((e) => e.kind === 'harvest');
    expect(hProc && hProc.kind === 'harvest' && hProc.amount).toBe(2);

    // Bulk x5 & Max purchase previews match actual spend and levels bought
    state.currentRun.crops.wheat = 500;
    const prev5 = getBenchBulkPreview(state, 'scythe', 5);
    expect(prev5.steps).toBe(5);
    expect(prev5.affordable).toBe(true);
    const wheatBefore = state.currentRun.crops.wheat;
    expect(buyBenchUpgradeBulk(state, 'scythe', 5)).toBe(5);
    expect(state.currentRun.benchLevels.scythe).toBe(5);
    expect(state.currentRun.crops.wheat).toBe(wheatBefore - prev5.totalCosts[0].amount);

    const prevMax = getBenchBulkPreview(state, 'watering', 'max');
    expect(prevMax.steps).toBeGreaterThan(5);
    expect(buyBenchUpgradeBulk(state, 'watering', 'max')).toBe(prevMax.steps);
    expect(state.currentRun.benchLevels.watering).toBe(prevMax.steps);

    // Corrupt out-of-range benchLevels clamp safely on deserialize
    const corrupt = JSON.parse(serializeState(state));
    corrupt.currentRun.benchLevels.scythe = 999;
    corrupt.currentRun.benchLevels.watering = -10;
    const cleaned = deserializeState(JSON.stringify(corrupt));
    expect(cleaned?.currentRun.benchLevels.scythe).toBe(50);
    expect(cleaned?.currentRun.benchLevels.watering).toBe(0);
  });
});
