import { describe, expect, it } from 'vitest';
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BASE_PEARL_CHARGES,
  BEE_MAX_LEVEL,
  BOSS_ORDER,
  BOSSES,
  CROPS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  MAX_WAVE_ZONE_1,
  MILL_GOODS,
  MILL_UPGRADES,
  OFFLINE_MAX_SECONDS,
  OFFLINE_REPORT_MIN_SECONDS,
  PEARL_INTERVAL_SECONDS,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  REPLANT_GROWTH_FRACTION,
  SATCHEL_STARTER_PACK,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  STUBBLE_DURATION_SECONDS,
  UPGRADE_ORDER,
  UPGRADES,
  getWaveConfig,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  activateItem,
  buyMillUpgrade,
  buyMillUpgradeBulk,
  buyPrestigeUpgrade,
  buyPrestigeUpgradeBulk,
  buyShopUpgrade,
  buyShopUpgradeBulk,
  buyUpgrade,
  buyUpgradeBulk,
  canActivateItem,
  canBuyShopUpgrade,
  canBuyUpgrade,
  canPrestige,
  catchButterfly,
  claimPearls,
  createInitialState,
  getActiveBossId,
  getBaseHarvestYield,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeDamage,
  getBeeDamagePctAtLevel,
  getBeeXpForNextLevel,
  getBenchBulkQuote,
  getClaimablePearls,
  getComboStepBonusPctAtLevel,
  getComboYieldMultiplier,
  getCritChance,
  getCritMultiplier,
  getCropWaveBaseYield,
  getEstimatedBossDps,
  getExpectedHarvestYield,
  getGiantChance,
  getGiantChanceAtLevel,
  getItemStock,
  getMaxPearlCharges,
  getMillSpeedMultiplier,
  getPearlProgressFraction,
  getPearlSecondsUntilNext,
  getPearlTubeFillFraction,
  getPendingAmber,
  getPendingAmberBreakdown,
  getPrestigeBulkQuote,
  getPrestigeGiantChanceAtLevel,
  getPrestigeSplashRatioAtLevel,
  getScytheDamage,
  getScytheDamageAtLevel,
  getScytheSweepRadiusPx,
  getShopBulkQuote,
  getShopDamageBonusPct,
  getShopWaterBonusPct,
  getUnlockedPlotCount,
  getWaterSplashRatio,
  getWaterSplashRatioAtLevel,
  getWaterSurge,
  getXpForNextLevel,
  getXpMultiplier,
  goToWave,
  grantBeeXp,
  hasAnySatchelAction,
  hasAnyShopAction,
  hasAnyUpgradeAffordable,
  interactPlot,
  isBeeActive,
  isBenchUpgradeUnlocked,
  isBossDefeated,
  isBossUnlocked,
  isHarvestComboUnlocked,
  isHiveUnlocked,
  isItemActive,
  isMarketUnlocked,
  isMillUnlocked,
  isMillUpgradeUnlocked,
  isOfflineModeUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  isSatchelUnlocked,
  isShopUnlocked,
  maybeSpawnButterfly,
  performPrestige,
  pickBeeTarget,
  recordBossVictory,
  rollScytheStrike,
  sellAllCrops,
  sellCrop,
  simulateOfflineProgress,
  stepMillCrafting,
  stepSimulation,
  strikePlot,
  toggleAutoAdvanceWave,
  toggleBeeDeployed,
  toggleMillRecipe,
  waterPlot,
} from './simulation';
import type { FieldEvent } from './types';

describe('V2 Brique #1-#3 — 1-dmg start, XP Level Gates, Boss #1 & Prestige Palier 1', () => {
  it('starts on Wave 1, Run Level 1, 1 center plot, 1 dmg, 0% splash, with Bench level gates at 1 / 1 / 5 / 10 / 15', () => {
    const state = createInitialState(() => 0.5);
    expect(state.currentWave).toBe(1);
    expect(state.maxWaveUnlocked).toBe(1);
    expect(state.runLevel).toBe(1);
    expect(state.runXp).toBe(0);
    expect(getScytheDamage(state)).toBe(1);
    expect(getWaterSplashRatio(state)).toBe(0);
    expect(isPrestigeUnlocked(state)).toBe(false);
    expect(isShopUnlocked(state)).toBe(false);
    expect(isMarketUnlocked(state)).toBe(false);

    // Bench level gates in clean increments of 5 (1, 1, 5, 10, 15 + post-Market 20, 25)
    expect(isBenchUpgradeUnlocked(state, 'scythe_damage')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'water_power')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'harvest_yield')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'blade_temper')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'orchard_harvest')).toBe(false);

    state.crops.wheat = 500;
    expect(canBuyUpgrade(state, 'harvest_yield')).toBe(false);
    expect(buyUpgrade(state, 'harvest_yield')).toBe(false);

    const ev: FieldEvent[] = [];
    expect(strikePlot(state, 12, 1, 0, ev, () => 0.0001)).toBe(true);
    const hit = ev.find((e) => e.kind === 'hit');
    expect(hit && hit.kind === 'hit' && hit.crit).toBe(false);
    expect(hit && hit.kind === 'hit' && hit.damage).toBe(1);
  });

  it('earns Run XP & pending Amber right from Wave 1 and unlocks Bench rows at Lv.5, Lv.10 and Lv.15', () => {
    const state = createInitialState(() => 0.5);
    const events: FieldEvent[] = [];

    // Reap repeatedly on Wave 1-2 -> XP climbs and pending Amber begins accumulating BEFORE Boss #1!
    for (let i = 0; i < 45; i++) {
      const plot = state.plots[12];
      plot.stage = 'mature';
      plot.hp = 1;
      interactPlot(state, 12, 1, 0, events, () => 0.99);
    }

    expect(state.runLevel).toBeGreaterThanOrEqual(5);
    expect(isBenchUpgradeUnlocked(state, 'harvest_yield')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(false);
    expect(getPendingAmber(state)).toBeGreaterThanOrEqual(1);
    expect(events.some((e) => e.kind === 'level_up' && e.level === 5)).toBe(true);
    expect(canPrestige(state)).toBe(false);
    expect(isShopUnlocked(state)).toBe(false);

    // Check 10 & 15 gates explicitly (Giant at Lv.10, Water Splash at Lv.15)
    state.runLevel = 10;
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(false);

    state.runLevel = 15;
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(true);
  });

  it('unlocks Shop on Boss #1 and unlocks Prestige (Palier 1) on Boss #2 (Le Sanglier-Braise)', () => {
    const state = createInitialState(() => 0.5);
    expect(BOSS_ORDER).toEqual([
      'amber_marmot',
      'orchard_boar',
      'copper_fox',
      'golden_crow',
      'granary_rat_king',
    ]);
    expect(BOSSES.amber_marmot.maxHp).toBe(340);
    expect(BOSSES.amber_marmot.regenPerSecond).toBeGreaterThan(0);
    expect(BOSSES.orchard_boar.maxHp).toBe(740);
    expect(BOSSES.orchard_boar.regenPerSecond).toBe(8);
    expect(BOSSES.copper_fox.maxHp).toBe(1450);
    expect(BOSSES.copper_fox.regenPerSecond).toBe(15);
    expect(BOSSES.golden_crow.maxHp).toBe(2500);
    expect(BOSSES.golden_crow.regenPerSecond).toBe(25);
    expect(getActiveBossId(state)).toBe('amber_marmot');
    expect(isBossUnlocked(state, 'amber_marmot')).toBe(true);
    expect(isBossUnlocked(state, 'orchard_boar')).toBe(false);
    expect(isBossUnlocked(state, 'copper_fox')).toBe(false);
    expect(isBossUnlocked(state, 'golden_crow')).toBe(false);
    // Cannot skip Boss #1 directly to Boss #2, Boss #3, or Boss #4!
    expect(recordBossVictory(state, 'orchard_boar')).toBe(false);
    expect(recordBossVictory(state, 'copper_fox')).toBe(false);
    expect(recordBossVictory(state, 'golden_crow')).toBe(false);

    // Simulate a solid Wave 5 run
    state.maxWaveUnlocked = 5;
    state.currentWave = 5;
    state.runLevel = 15;
    state.runXp = 5;
    state.crops.wheat = 600;
    state.runCropsHarvested.wheat = 600;
    expect(buyUpgrade(state, 'scythe_damage')).toBe(true);
    expect(buyUpgrade(state, 'giant_chance')).toBe(true);

    const pendingBefore = getPendingAmber(state);
    expect(pendingBefore).toBeGreaterThanOrEqual(5);

    // Defeat Boss #1 (La Marmotte d'Ambre) -> unlocks Shop, grants 1 Pearl, unlocks Boss #2; Prestige still sealed!
    const boss1Ev: FieldEvent[] = [];
    expect(recordBossVictory(state, 'amber_marmot', boss1Ev)).toBe(true);
    expect(isShopUnlocked(state)).toBe(true);
    expect(state.pearlCharges).toBe(1);
    expect(isBossUnlocked(state, 'orchard_boar')).toBe(true);
    expect(getActiveBossId(state)).toBe('orchard_boar');
    expect(isPrestigeUnlocked(state)).toBe(false);
    expect(canPrestige(state)).toBe(false);
    expect(performPrestige(state)).toBe(0);
    expect(buyPrestigeUpgrade(state, 'extra_plot')).toBe(false);
    expect(boss1Ev.some((e) => e.kind === 'boss_defeat' && e.bossId === 'amber_marmot')).toBe(true);

    // Buy a Shop upgrade so we can verify Shop survives Prestige!
    state.pearls = 3;
    expect(buyShopUpgrade(state, 'shop_damage')).toBe(true);

    // Defeat Boss #2 (Le Sanglier-Braise) -> unlocks Prestige Palier 1!
    const boss2Ev: FieldEvent[] = [];
    expect(recordBossVictory(state, 'orchard_boar', boss2Ev)).toBe(true);
    expect(isBossDefeated(state, 'orchard_boar')).toBe(true);
    expect(isPrestigeUnlocked(state)).toBe(true);
    expect(canPrestige(state)).toBe(true);
    expect(boss2Ev.some((e) => e.kind === 'boss_defeat' && e.bossId === 'orchard_boar')).toBe(true);

    // Perform Prestige -> awards pending Amber, resets run, preserves Shop/Bee/Bosses!
    const prestigeEv: FieldEvent[] = [];
    const earned = performPrestige(state, prestigeEv);
    expect(earned).toBe(pendingBefore);
    expect(state.amber).toBe(earned);
    expect(state.prestigeCount).toBe(1);
    expect(state.currentWave).toBe(1);
    expect(state.maxWaveUnlocked).toBe(1);
    expect(state.runLevel).toBe(1);
    expect(state.crops.wheat).toBe(0);
    expect(state.upgrades.scythe_damage).toBe(0);
    expect(state.shopUpgrades.shop_damage).toBe(1);
    expect(isBossDefeated(state, 'amber_marmot')).toBe(true);
    expect(isBossDefeated(state, 'orchard_boar')).toBe(true);
    expect(prestigeEv.some((e) => e.kind === 'prestige' && e.amberEarned === earned)).toBe(true);

    // Spend Amber on Prestige Tier 1 upgrades: Combo stays locked until extra_plot >= 1!
    state.amber = 200;
    expect(isPrestigeUpgradeUnlocked(state, 'prestige_combo')).toBe(false);
    expect(buyPrestigeUpgrade(state, 'prestige_combo')).toBe(false);

    const waterBefore = getWaterSurge(state);
    expect(buyPrestigeUpgrade(state, 'extra_plot')).toBe(true);
    expect(isPrestigeUpgradeUnlocked(state, 'prestige_combo')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_combo')).toBe(true);
    expect(isHarvestComboUnlocked(state)).toBe(true);
    expect(getComboStepBonusPctAtLevel(state.prestigeUpgrades.prestige_combo)).toBe(2);
    expect(buyPrestigeUpgrade(state, 'prestige_damage')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_water')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_xp')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_giant')).toBe(true);
    expect(getUnlockedPlotCount(state)).toBe(2);
    expect(state.plots.filter((p) => p.unlocked).length).toBe(2);
    expect(getScytheDamage(state)).toBeGreaterThan(1);
    expect(getWaterSurge(state)).toBeGreaterThan(waterBefore);
    expect(getXpMultiplier(state)).toBeCloseTo(1.1, 4);
    expect(getGiantChance(state)).toBeCloseTo(0.02, 4);

    // Save round-trip preserves both defeated bosses & Prestige upgrades
    const reloaded = deserializeState(serializeState(state));
    expect(reloaded?.defeatedBosses).toEqual(['amber_marmot', 'orchard_boar']);
    expect(reloaded && isPrestigeUnlocked(reloaded)).toBe(true);
    expect(reloaded?.prestigeUpgrades.extra_plot).toBe(1);
  });

  it('keeps rhythmic watering unrestricted, combines Bench + Prestige splash, and scales multi-plot combo', () => {
    const state = createInitialState(() => 0.5);
    state.prestigeUpgrades.extra_plot = 1;
    state.plots[13].unlocked = true; // 2 plots: 12 & 13

    const center = state.plots[12];
    const right = state.plots[13];
    center.stage = 'growing';
    center.growth = 0;
    right.stage = 'growing';
    right.growth = 0;

    // At 0% splash, neighbor gets 0 growth
    expect(waterPlot(state, 12, [], () => 0.5)).toBe(true);
    expect(right.growth).toBe(0);

    // Unlock Bench splash at Lv.15 -> 5% neighbor splash activates
    state.runLevel = 15;
    state.crops.wheat = 5_000;
    for (let i = 0; i < 5; i++) expect(buyUpgrade(state, 'water_splash')).toBe(true);
    expect(getWaterSplashRatio(state)).toBeCloseTo(0.05, 4);

    const events: FieldEvent[] = [];
    expect(waterPlot(state, 12, events, () => 0.5)).toBe(true);
    expect(waterPlot(state, 12, events, () => 0.5)).toBe(true);
    expect(center.stage).toBe('growing');
    expect(right.growth).toBeGreaterThan(0.04);
    expect(events.some((e) => e.kind === 'water' && e.tileIndex === 13 && e.splash)).toBe(true);

    // Multi-plot Harvest Combo stays strictly OFF (0) until prestige_combo is unlocked!
    center.stage = 'mature';
    center.hp = 1;
    right.stage = 'mature';
    right.hp = 1;
    strikePlot(state, 12, 1, 0, [], () => 0.99);
    strikePlot(state, 13, 1, 0, [], () => 0.99);
    expect(state.harvestCombo).toBe(0);
    expect(getComboYieldMultiplier(2, 0)).toBe(1);

    // Once prestige_combo is unlocked, player-only strikes chain combo across different plots!
    state.prestigeUpgrades.prestige_combo = 5; // +10% per combo step
    expect(getComboYieldMultiplier(2, 5)).toBeCloseTo(1.1, 4);
    expect(getComboYieldMultiplier(20, 5)).toBeCloseTo(2.0, 4); // capped at +100%

    center.stage = 'mature';
    center.hp = 1;
    right.stage = 'mature';
    right.hp = 1;
    strikePlot(state, 12, 1, 0, [], () => 0.99, 'player');
    expect(state.harvestCombo).toBe(1);
    center.stage = 'mature';
    center.hp = 1;
    strikePlot(state, 12, 1, 0, [], () => 0.99, 'player');
    expect(state.harvestCombo).toBe(1);
    // Bee reaping a neighbor does NOT advance or reset the player's active combo!
    strikePlot(state, 13, 1, 0, [], () => 0.99, 'bee');
    expect(state.harvestCombo).toBe(1);
    right.stage = 'mature';
    right.hp = 1;
    strikePlot(state, 13, 1, 0, [], () => 0.99, 'player');
    expect(state.harvestCombo).toBe(2);
  });

  it('unlocks Waves 2-10, scales Wheat yield 1->10 per wave, and transitions Apple at 0.5 on V.8-9 then 1 at V.10', () => {
    const state = createInitialState(() => 0.5);
    state.prestigeUpgrades.extra_plot = 2;
    state.plots[13].unlocked = true;
    state.plots[7].unlocked = true;

    const quota1 = getWaveConfig(1).quota;
    expect(getWaveConfig(1).baseHp).toBe(3);
    expect(getWaveConfig(10).baseHp).toBe(2200);
    expect(getCropWaveBaseYield('wheat', 1)).toBe(1);
    expect(getCropWaveBaseYield('wheat', 2)).toBe(2);
    expect(getCropWaveBaseYield('wheat', 9)).toBe(9);
    expect(getCropWaveBaseYield('wheat', 10)).toBe(10);
    expect(getCropWaveBaseYield('apple', 8)).toBe(0.5);
    expect(getCropWaveBaseYield('apple', 9)).toBe(0.5);
    expect(getCropWaveBaseYield('apple', 10)).toBe(1);
    expect(getCropWaveBaseYield('apple', 11)).toBe(2);

    const events: FieldEvent[] = [];
    for (let i = 0; i < quota1; i++) {
      const plot = state.plots[12];
      plot.stage = 'mature';
      plot.hp = 1;
      interactPlot(state, 12, 1, 0, events, () => 0.99);
    }

    expect(state.maxWaveUnlocked).toBe(2);
    expect(state.currentWave).toBe(2);
    expect(getBaseHarvestYield(state)).toBe(1);
    expect(getExpectedHarvestYield(state, 'wheat')).toBe(2);

    // Reaping wheat on Wave 2 yields 2 wheat!
    const w2Plot = state.plots[12];
    w2Plot.crop = 'wheat';
    w2Plot.stage = 'mature';
    w2Plot.hp = 1;
    w2Plot.giant = false;
    const wheatBeforeW2 = state.crops.wheat;
    expect(strikePlot(state, 12, 1, 0, [], () => 0.99)).toBe(true);
    expect(state.crops.wheat - wheatBeforeW2).toBe(2);

    expect(goToWave(state, 1, () => 0.5)).toBe(true);
    // Manual wave changes replant from scratch (no growth skipped by hopping between waves)
    for (const plot of state.plots.filter((p) => p.unlocked)) {
      expect(plot.stage).toBe('growing');
      expect(plot.growth / plot.maxGrowth).toBeCloseTo(REPLANT_GROWTH_FRACTION, 4);
    }
    expect(state.autoAdvanceWave).toBe(false);
    toggleAutoAdvanceWave(state);
    expect(state.autoAdvanceWave).toBe(true);

    state.maxWaveUnlocked = 10;
    state.upgrades.harvest_yield = 25; // x2.0 harvest_yield multiplier
    goToWave(state, 8, () => 0.5);
    const unlocked = state.plots.filter((p) => p.unlocked);
    const applePlot = unlocked.find((p) => p.crop === 'apple');
    const wheatPlot = unlocked.find((p) => p.crop === 'wheat');
    expect(applePlot).toBeDefined();
    expect(wheatPlot).toBeDefined();
    expect(applePlot!.maxHp).toBe(wheatPlot!.maxHp * CROPS.apple.hpMultiplier);

    // On V.8 (transition 0.5) with x2 harvest_yield -> 0.5 * 2 = 1 Apple; V.10 (1.0) -> 2 Apples!
    expect(getExpectedHarvestYield(state, 'apple')).toBe(1);
    applePlot!.stage = 'mature';
    applePlot!.hp = 1;
    applePlot!.giant = false;
    const ev: FieldEvent[] = [];
    expect(strikePlot(state, applePlot!.index, 1, 0, ev, () => 0.99)).toBe(true);
    expect(state.crops.apple).toBe(1);

    goToWave(state, 10, () => 0.5);
    expect(getExpectedHarvestYield(state, 'apple')).toBe(2);
    const v10Apple = state.plots.find((p) => p.unlocked && p.crop === 'apple')!;
    v10Apple.stage = 'mature';
    v10Apple.hp = 1;
    v10Apple.giant = false;
    const appleBeforeV10 = state.crops.apple;
    expect(strikePlot(state, v10Apple.index, 1, 0, [], () => 0.99)).toBe(true);
    expect(state.crops.apple - appleBeforeV10).toBe(2);

    // Stays cleared until all unlocked plots on the field are reaped
    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.05, [], () => 0.5);
    expect(v10Apple.stage).toBe('stubble');
    for (const p of state.plots) {
      if (p.unlocked && p.stage !== 'stubble') {
        p.stage = 'mature';
        p.hp = 1;
        strikePlot(state, p.index, 1, 0, [], () => 0.99);
      }
    }
    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.05, [], () => 0.5);
    expect(v10Apple.stage).toBe('growing');
  });

  it('enforces all Bench/Prestige caps, shared rollScytheStrike formula, and save round-trip & migration', () => {
    expect(UPGRADE_ORDER.length).toBe(14);
    expect(PRESTIGE_UPGRADE_ORDER.length).toBe(8);
    expect(UPGRADES.scythe_damage.maxLevel).toBeGreaterThanOrEqual(50);
    for (const id of UPGRADE_ORDER) {
      expect(UPGRADES[id].maxLevel).toBeGreaterThanOrEqual(10);
      expect(UPGRADES[id].maxLevel).toBeLessThanOrEqual(50);
    }
    expect(PRESTIGE_UPGRADE_ORDER[0]).toBe('extra_plot');
    expect(PRESTIGE_UPGRADES.extra_plot.maxLevel).toBe(4);
    for (const id of PRESTIGE_UPGRADE_ORDER) {
      if (id !== 'extra_plot') {
        expect(PRESTIGE_UPGRADES[id].maxLevel).toBe(10);
      }
    }
    expect(getScytheDamageAtLevel(0)).toBe(1);
    expect(getWaterSplashRatioAtLevel(30)).toBeCloseTo(0.3, 4);
    expect(getPrestigeSplashRatioAtLevel(10)).toBeCloseTo(0.2, 4);
    expect(getGiantChanceAtLevel(40)).toBeCloseTo(0.1, 4);
    expect(getPrestigeGiantChanceAtLevel(10)).toBeCloseTo(0.2, 4);
    expect(getXpForNextLevel(1)).toBeGreaterThan(0);

    const state = createInitialState(() => 0.5);
    state.runLevel = 15;
    state.crops.wheat = 5_000_000;
    expect(hasAnyUpgradeAffordable(state)).toBe(true);

    const water0 = getWaterSurge(state);
    expect(buyUpgrade(state, 'water_power')).toBe(true);
    expect(getWaterSurge(state)).toBeGreaterThan(water0);

    recordBossVictory(state, 'amber_marmot');
    state.prestigeUpgrades.extra_plot = 1;

    const strikeRoll = rollScytheStrike(state, () => 0.0001);
    expect(strikeRoll.crit).toBe(false);
    expect(strikeRoll.damage).toBe(getScytheDamage(state));

    const reloaded = deserializeState(serializeState(state));
    expect(reloaded).not.toBeNull();
    expect(reloaded!.runLevel).toBe(15);
    expect(reloaded!.defeatedBosses).toEqual(['amber_marmot']);
    expect(reloaded!.prestigeUpgrades.extra_plot).toBe(1);
    expect(reloaded!.plots.filter((p) => p.unlocked).length).toBe(2);

    const legacyV205 = JSON.stringify({
      version: 205,
      currentWave: 3,
      maxWaveUnlocked: 4,
      crops: { wheat: 80, apple: 0 },
      totalCrops: { wheat: 250, apple: 0 },
      upgrades: { scythe_damage: 4, water_power: 2 },
      plots: state.plots,
      settings: { soundEnabled: true, reducedMotion: false },
    });
    const migrated = deserializeState(legacyV205);
    expect(migrated).not.toBeNull();
    expect(migrated!.runLevel).toBe(1);
    expect(migrated!.crops.wheat).toBe(80);
    expect(migrated!.upgrades.scythe_damage).toBe(4);
    expect(migrated!.defeatedBosses).toEqual([]);
  });

  it('supports x1/x5/Max bulk purchases, Amber breakdown, estimated Boss DPS, and light offline natural growth', () => {
    const state = createInitialState(() => 0.5);
    state.crops.wheat = 100;

    // Bench x5 and Max bulk quotes & purchases
    const q5 = getBenchBulkQuote(state, 'scythe_damage', '5');
    expect(q5.count).toBe(5);
    expect(q5.canAfford).toBe(true);
    expect(buyUpgradeBulk(state, 'scythe_damage', '5')).toBe(5);
    expect(state.upgrades.scythe_damage).toBe(5);

    state.crops.wheat = 1_000_000;
    const qMax = getBenchBulkQuote(state, 'scythe_damage', 'max');
    expect(qMax.count).toBeGreaterThan(10);
    expect(buyUpgradeBulk(state, 'scythe_damage', 'max')).toBe(qMax.count);

    // Amber breakdown works while Prestige remains sealed until Boss #2
    state.maxWaveUnlocked = 4;
    state.runCropsHarvested.wheat = 250;
    const bd = getPendingAmberBreakdown(state);
    expect(bd.total).toBe(getPendingAmber(state));
    expect(bd.wavePart).toBeGreaterThan(0);
    expect(bd.volumePart).toBeGreaterThan(0);
    expect(bd.nextWaveGain).not.toBeNull();

    state.amber = 500;
    const pqLocked = getPrestigeBulkQuote(state, 'prestige_damage', '5');
    expect(pqLocked.count).toBe(5);
    expect(pqLocked.canAfford).toBe(false); // Prestige sealed until Boss #2 is defeated
    expect(buyPrestigeUpgradeBulk(state, 'prestige_damage', '5')).toBe(0);

    // After defeating Boss #1 & Boss #2, Prestige bulk purchase works!
    recordBossVictory(state, 'amber_marmot');
    recordBossVictory(state, 'orchard_boar');
    const pqUnlocked = getPrestigeBulkQuote(state, 'prestige_damage', '5');
    expect(pqUnlocked.canAfford).toBe(true);
    expect(buyPrestigeUpgradeBulk(state, 'prestige_damage', '5')).toBe(5);
    expect(state.prestigeUpgrades.prestige_damage).toBe(5);

    // Estimated Boss DPS rises with damage & crit
    const dpsBefore = getEstimatedBossDps(state);
    expect(dpsBefore).toBeGreaterThan(10);

    // Offline natural growth finishes stubble & grows crops to maturity without auto-reaping!
    const center = state.plots[12];
    center.stage = 'stubble';
    center.stubbleTimer = 0.5;
    const wheatBefore = state.crops.wheat;
    const report = simulateOfflineProgress(state, 60, () => 0.5);
    expect(report?.plotsBloomed).toBe(1);
    expect(center.stage).toBe('mature');
    expect(state.crops.wheat).toBe(wheatBefore); // strictly NO auto-harvest!
  });

  it('unlocks Giant Crops (10% Bench @ Lv.10 + 20% Prestige = 30% max) with 3x HP, 5x yield, 4x XP and +1 wave progress', () => {
    const state = createInitialState(() => 0.5);
    expect(getGiantChance(state)).toBe(0);
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);

    state.runLevel = 9;
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);
    state.runLevel = 10;
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(true);

    // Max both Bench (10%) and Prestige (20% @ Lv.10) -> exact 30% combined cap!
    state.upgrades.giant_chance = 40;
    state.prestigeUpgrades.prestige_giant = 10;
    expect(getGiantChance(state)).toBeCloseTo(0.3, 4);

    // Bloom center plot with deterministic RNG < 0.30 -> becomes Giant (3x HP)!
    const plot = state.plots[12];
    plot.stage = 'growing';
    plot.growth = plot.maxGrowth - 0.1;
    plot.maxHp = getWaveConfig(1).baseHp;
    plot.hp = plot.maxHp;
    plot.giant = false;

    const bloomEv: FieldEvent[] = [];
    stepSimulation(state, 0.5, bloomEv, () => 0.05);
    expect(plot.stage).toBe('mature');
    expect(plot.giant).toBe(true);
    expect(plot.maxHp).toBe(getWaveConfig(1).baseHp * GIANT_HP_MULTIPLIER);
    expect(bloomEv.some((e) => e.kind === 'bloom' && e.giant)).toBe(true);

    // Save round-trip preserves giant flag
    const reloaded = deserializeState(serializeState(state));
    expect(reloaded?.plots[12].giant).toBe(true);

    // Reap Giant crop -> 5x yield, 4x XP, and strictly +1 wave progress!
    const waveProgBefore = state.waveProgress;
    plot.hp = 1;
    const reapEv: FieldEvent[] = [];
    expect(strikePlot(state, 12, 1, 0, reapEv, () => 0.99)).toBe(true);
    const reap = reapEv.find((e) => e.kind === 'reap');
    expect(reap && reap.kind === 'reap' && reap.giant).toBe(true);
    expect(reap && reap.kind === 'reap' && reap.amount).toBe(GIANT_YIELD_MULTIPLIER);
    expect(reap && reap.kind === 'reap' && reap.xpGained).toBe(2 * GIANT_XP_MULTIPLIER);
    expect(state.waveProgress).toBe(waveProgBefore + 1);
    expect(plot.giant).toBe(false);
  });

  it('locks Shop behind Boss #1, generates Perles every 2 min (base stock 1 -> x5 via upgrade), and preserves all Shop bonuses across Prestige & saves', () => {
    const state = createInitialState(() => 0.5);
    expect(SHOP_UPGRADE_ORDER).toEqual([
      'shop_damage',
      'shop_water',
      'shop_capacity',
    ]);
    expect(SHOP_UPGRADES.shop_damage.maxLevel).toBe(10);
    expect(SHOP_UPGRADES.shop_water.maxLevel).toBe(10);
    expect(SHOP_UPGRADES.shop_capacity.maxLevel).toBe(4);
    expect(getMaxPearlCharges(state)).toBe(BASE_PEARL_CHARGES); // 1 by default!
    expect(isShopUnlocked(state)).toBe(false);

    // Before defeating Boss #1: timer stays idle and Shop actions are locked
    stepSimulation(state, 120, [], () => 0.5);
    expect(state.pearlCharges).toBe(0);
    expect(claimPearls(state)).toBe(0);
    expect(hasAnyShopAction(state)).toBe(false);

    // Defeating La Marmotte d'Ambre unlocks the Shop & grants 1 ready Pearl immediately!
    expect(recordBossVictory(state, 'amber_marmot')).toBe(true);
    expect(isShopUnlocked(state)).toBe(true);
    expect(state.pearlCharges).toBe(1);
    expect(getClaimablePearls(state)).toBe(1);
    expect(hasAnyShopAction(state)).toBe(true);

    // Claiming that first Pearl resets charges & restarts the 2-min countdown
    const claimEv: FieldEvent[] = [];
    expect(claimPearls(state, claimEv)).toBe(1);
    expect(state.pearlCharges).toBe(0);
    expect(state.pearls).toBe(1);
    expect(state.totalPearls).toBe(1);
    expect(getPearlSecondsUntilNext(state)).toBe(PEARL_INTERVAL_SECONDS);
    expect(claimEv.some((e) => e.kind === 'pearl_claim' && e.amount === 1)).toBe(true);

    // 1 minute elapsed -> halfway, no charge yet
    stepSimulation(state, 60, [], () => 0.5);
    expect(state.pearlCharges).toBe(0);
    expect(getPearlSecondsUntilNext(state)).toBe(60);
    expect(getPearlProgressFraction(state)).toBeCloseTo(0.5, 4);
    expect(getPearlTubeFillFraction(state)).toBeCloseTo(0.5, 4);

    // Another 60s -> 1 charge ready (capped at base capacity = 1!)
    const readyEv: FieldEvent[] = [];
    stepSimulation(state, 60, readyEv, () => 0.5);
    expect(state.pearlCharges).toBe(1);
    expect(readyEv.some((e) => e.kind === 'pearl_ready' && e.charges === 1)).toBe(true);
    simulateOfflineProgress(state, 3600, () => 0.5);
    expect(state.pearlCharges).toBe(1); // strictly capped at 1 before upgrading capacity!

    // Claim 2nd Pearl -> 2 Pearls total -> buy Lv.1 shop_damage (+20% permanent!)
    expect(claimPearls(state)).toBe(1);
    expect(state.pearls).toBe(2);
    expect(canBuyShopUpgrade(state, 'shop_damage')).toBe(true);
    expect(getScytheDamage(state)).toBe(1);
    expect(buyShopUpgrade(state, 'shop_damage')).toBe(true);
    expect(getShopDamageBonusPct(state.shopUpgrades.shop_damage)).toBe(20);
    expect(getScytheDamage(state)).toBe(1.2);
    expect(state.pearls).toBe(0);

    // Upgrade shop_capacity to max (4 levels -> stock x5!) and verify tube fill + offline cap at 5!
    state.pearls = 1000;
    expect(buyShopUpgradeBulk(state, 'shop_capacity', 'max')).toBe(4);
    expect(getMaxPearlCharges(state)).toBe(5);
    stepSimulation(state, 180, [], () => 0.5); // 1 charge + 60s toward 2nd -> 1.5 / 5 = 0.3
    expect(state.pearlCharges).toBe(1);
    expect(getPearlTubeFillFraction(state)).toBeCloseTo(0.3, 4);
    simulateOfflineProgress(state, 3600, () => 0.5);
    expect(state.pearlCharges).toBe(5);
    expect(getPearlSecondsUntilNext(state)).toBe(0);
    expect(getPearlProgressFraction(state)).toBe(1);
    expect(getPearlTubeFillFraction(state)).toBe(1);
    expect(claimPearls(state)).toBe(5);

    // Bulk buy & max cap (10 levels) for shop_damage and shop_water
    const quoteMaxDmg = getShopBulkQuote(state, 'shop_damage', 'max');
    expect(quoteMaxDmg.count).toBe(9);
    expect(buyShopUpgradeBulk(state, 'shop_damage', 'max')).toBe(9);
    expect(state.shopUpgrades.shop_damage).toBe(10);
    expect(getShopDamageBonusPct(10)).toBe(200); // x3 damage!
    expect(getScytheDamage(state)).toBe(3);

    // Multiplicative stacking with Bench & Prestige
    state.upgrades.scythe_damage = 10; // bench = 4.5
    state.prestigeUpgrades.prestige_damage = 10; // +200% -> x3
    // 4.5 * 3 * 3 = 40.5 -> 41
    expect(getScytheDamage(state)).toBe(41);

    const waterBefore = getWaterSurge(state);
    expect(buyShopUpgradeBulk(state, 'shop_water', 'max')).toBe(10);
    expect(getShopWaterBonusPct(10)).toBe(250); // x3.5 water power!
    expect(getWaterSurge(state)).toBeCloseTo(waterBefore * 3.5, 4);

    // Save round-trip & backward compatibility with v207 saves lacking pearl/shop fields
    state.pearlCharges = 3;
    state.pearlTimer = 45;
    const pearlsBeforeSave = state.pearls;
    const reloaded = deserializeState(serializeState(state));
    expect(reloaded?.pearls).toBe(pearlsBeforeSave);
    expect(reloaded?.pearlCharges).toBe(3);
    expect(reloaded?.pearlTimer).toBe(45);
    expect(reloaded?.shopUpgrades.shop_damage).toBe(10);
    expect(reloaded?.shopUpgrades.shop_water).toBe(10);
    expect(reloaded?.shopUpgrades.shop_capacity).toBe(4);

    const legacyV207 = JSON.stringify({
      version: 207,
      currentWave: 3,
      maxWaveUnlocked: 3,
      crops: { wheat: 80, apple: 0 },
      amber: 10,
      upgrades: { scythe_damage: 5 },
      prestigeUpgrades: { extra_plot: 1 },
    });
    const migrated = deserializeState(legacyV207);
    expect(migrated).not.toBeNull();
    expect(migrated?.pearls).toBe(0);
    expect(migrated?.pearlCharges).toBe(0);
    expect(migrated?.shopUpgrades).toEqual({
      shop_damage: 0,
      shop_water: 0,
      shop_capacity: 0,
    });
  });

  it('unlocks the Hive on Boss #4 (Le Corbeau Doré) with Reaper Bee auto-XP leveling (50%->202% dmg, 2.4s->0.5s) preserved across Prestige', () => {
    const state = createInitialState(() => 0.5);
    expect(isHiveUnlocked(state)).toBe(false);
    expect(isBeeActive(state)).toBe(false);
    expect(getBeeActionInterval(state)).toBeNull();
    expect(getBeeActionIntervalAtLevel(1)).toBe(2.4);
    expect(getBeeActionIntervalAtLevel(BEE_MAX_LEVEL)).toBe(0.5);
    expect(getBeeDamagePctAtLevel(1)).toBe(50);
    expect(getBeeDamagePctAtLevel(BEE_MAX_LEVEL)).toBe(202);

    // Unlock Boss #1..#4 -> Boss #4 opens the Hive with Reaper Bee deployed at Lv.1!
    recordBossVictory(state, 'amber_marmot');
    recordBossVictory(state, 'orchard_boar');
    recordBossVictory(state, 'copper_fox');
    expect(recordBossVictory(state, 'golden_crow')).toBe(true);
    expect(isHiveUnlocked(state)).toBe(true);
    expect(isBeeActive(state)).toBe(true);
    expect(state.bees.reaper.level).toBe(1);
    expect(getBeeActionInterval(state)).toBe(2.4);
    expect(getBeeDamage(state)).toBe(0.5); // 50% of 1.0 scythe damage

    // With only a growing plot, Reaper Bee does NOT water (waits for mature crops!)
    const center = state.plots[12];
    center.stage = 'growing';
    center.growth = 0;
    center.wetness = 0;
    const waitEv: FieldEvent[] = [];
    stepSimulation(state, 2.45, waitEv, () => 0.5);
    expect(center.wetness).toBe(0);
    expect(state.bees.reaper.xp).toBe(0);
    expect(waitEv.some((e) => e.kind === 'water' && e.source === 'bee')).toBe(false);
    expect(pickBeeTarget(state)).toBeNull();

    // With a mature plot, Bee strikes using getBeeDamage(state) (0.5 dmg at Lv.1)
    state.prestigeUpgrades.extra_plot = 1;
    state.plots[13].unlocked = true;
    state.plots[13].stage = 'growing';
    state.plots[13].growth = 2;
    center.stage = 'mature';
    center.hp = 1;
    center.giant = false;
    expect(pickBeeTarget(state)).toBe(12);

    const hitEv: FieldEvent[] = [];
    stepSimulation(state, 2.45, hitEv, () => 0.99);
    const beeHit = hitEv.find((e) => e.kind === 'hit' && e.source === 'bee');
    expect(beeHit && beeHit.kind === 'hit' && beeHit.damage).toBe(0.5);
    expect(center.hp).toBe(0.5);

    // Next Bee strike finishes the mature plot cleanly!
    const wheatBefore = state.crops.wheat;
    const reapEv: FieldEvent[] = [];
    stepSimulation(state, 2.45, reapEv, () => 0.99);
    expect(state.crops.wheat).toBe(wheatBefore + 1);
    expect(reapEv.some((e) => e.kind === 'bee_act' && e.mode === 'scythe')).toBe(true);
    expect(reapEv.some((e) => e.kind === 'reap' && e.source === 'bee')).toBe(true);

    // Automatic XP levels up Reaper Bee and scales damage & speed permanently!
    const lvlEv: FieldEvent[] = [];
    const need1 = getBeeXpForNextLevel(1);
    expect(grantBeeXp(state, 'reaper', need1, lvlEv)).toBeGreaterThanOrEqual(1);
    expect(state.bees.reaper.level).toBe(2);
    expect(lvlEv.some((e) => e.kind === 'bee_level_up' && e.level === 2)).toBe(true);

    // Can toggle Bee deployment
    expect(toggleBeeDeployed(state, 'reaper')).toBe(false);
    expect(isBeeActive(state)).toBe(false);
    expect(toggleBeeDeployed(state, 'reaper')).toBe(true);
    expect(isBeeActive(state)).toBe(true);

    // Save round-trip & Prestige preserve Reaper Bee level and XP!
    const reloaded = deserializeState(serializeState(state));
    expect(reloaded?.bees.reaper.level).toBe(2);
    expect(reloaded && isBeeActive(reloaded)).toBe(true);

    state.maxWaveUnlocked = 6;
    state.runCropsHarvested.wheat = 500;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.bees.reaper.level).toBe(2);
    expect(isBeeActive(state)).toBe(true);
  });

  it('unlocks Satchel on Boss #3 (Le Renard de Cuivre) with Wide Scythe range+damage buff, and Market on Boss #4 (Le Corbeau Doré)', () => {
    const state = createInitialState(() => 0.5);
    state.runLevel = 25;
    state.crops.wheat = 1000;
    state.crops.apple = 50;

    // Locked before Boss #3 & Boss #4
    expect(isSatchelUnlocked(state)).toBe(false);
    expect(canActivateItem(state, 'wide_scythe')).toBe(false);
    expect(isMarketUnlocked(state)).toBe(false);
    expect(sellCrop(state, 'wheat', 100)).toBe(0);
    expect(sellAllCrops(state)).toBe(0);
    expect(isBenchUpgradeUnlocked(state, 'blade_temper')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'orchard_harvest')).toBe(false);

    // Beat Boss #1 -> Boss #2 -> Boss #3 (Le Renard de Cuivre) -> unlocks Satchel + starter pack!
    expect(recordBossVictory(state, 'amber_marmot')).toBe(true);
    expect(recordBossVictory(state, 'orchard_boar')).toBe(true);
    expect(isBossUnlocked(state, 'copper_fox')).toBe(true);
    expect(isBossUnlocked(state, 'golden_crow')).toBe(false);
    expect(getActiveBossId(state)).toBe('copper_fox');
    expect(recordBossVictory(state, 'copper_fox')).toBe(true);
    expect(isSatchelUnlocked(state)).toBe(true);
    expect(getItemStock(state, 'wide_scythe')).toBe(SATCHEL_STARTER_PACK.wide_scythe);
    expect(getItemStock(state, 'sun_hourglass')).toBe(SATCHEL_STARTER_PACK.sun_hourglass);
    expect(canActivateItem(state, 'wide_scythe')).toBe(true);
    expect(hasAnySatchelAction(state)).toBe(true);

    // Activate Wide Scythe -> x2.2 sweep radius and x1.5 scythe damage for 15s, AND stacks duration on 2nd use!
    const baseRadius = getScytheSweepRadiusPx(state, 50);
    const baseDamage = getScytheDamage(state);
    const actEv: FieldEvent[] = [];
    expect(activateItem(state, 'wide_scythe', actEv)).toBe(true);
    expect(isItemActive(state, 'wide_scythe')).toBe(true);
    expect(getItemStock(state, 'wide_scythe')).toBe(1);
    expect(canActivateItem(state, 'wide_scythe')).toBe(true); // stackable while active!
    expect(getScytheSweepRadiusPx(state, 50)).toBeCloseTo(
      baseRadius * (ACTIVE_ITEMS.wide_scythe.radiusMultiplier ?? 1),
      4,
    );
    expect(getScytheDamage(state)).toBeCloseTo(
      baseDamage * (ACTIVE_ITEMS.wide_scythe.damageMultiplier ?? 1),
      4,
    );
    expect(actEv.some((e) => e.kind === 'item_activate' && e.id === 'wide_scythe')).toBe(true);

    // Stacking a 2nd Wide Scythe adds +15s (total 30s) and depletes stock to 0
    expect(activateItem(state, 'wide_scythe', actEv)).toBe(true);
    expect(state.itemActiveTimers.wide_scythe).toBe(ACTIVE_ITEMS.wide_scythe.durationSeconds * 2);
    expect(getItemStock(state, 'wide_scythe')).toBe(0);
    expect(canActivateItem(state, 'wide_scythe')).toBe(false);

    // After 30s duration ends, buff expires cleanly and does NOT auto-recharge!
    stepSimulation(state, ACTIVE_ITEMS.wide_scythe.durationSeconds * 2 + 0.5, [], () => 0.5);
    expect(isItemActive(state, 'wide_scythe')).toBe(false);
    expect(getScytheSweepRadiusPx(state, 50)).toBeCloseTo(baseRadius, 4);
    simulateOfflineProgress(state, 120, () => 0.5);
    expect(getItemStock(state, 'wide_scythe')).toBe(0);

    // Verify the other 3 Tier 1 consumable items (Sablier Solaire, Rosée d'Abondance, Nectar Royal)
    const baseWater = getWaterSurge(state);
    expect(activateItem(state, 'sun_hourglass')).toBe(true);
    expect(getWaterSurge(state)).toBeCloseTo(
      baseWater * (ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1),
      4,
    );
    stepSimulation(state, ACTIVE_ITEMS.sun_hourglass.durationSeconds + 0.5, [], () => 0.5);

    state.itemStock.giant_dew = 1;
    const baseGiant = getGiantChance(state);
    expect(activateItem(state, 'giant_dew')).toBe(true);
    expect(getGiantChance(state)).toBeCloseTo(
      baseGiant + (ACTIVE_ITEMS.giant_dew.giantChanceBonus ?? 0),
      4,
    );

    state.itemStock.royal_nectar = 1;
    const waterBeforeNectar = getWaterSurge(state);
    expect(activateItem(state, 'royal_nectar')).toBe(true);
    // Without Bee unlocked, Royal Nectar applies its water fallback multiplier
    expect(getWaterSurge(state)).toBeCloseTo(
      waterBeforeNectar * (ACTIVE_ITEMS.royal_nectar.waterFallbackMultiplier ?? 1),
      4,
    );
    // With Bee unlocked via Boss #4 (Hive), Royal Nectar halves the Bee action interval (x2 speed)
    expect(isBossUnlocked(state, 'golden_crow')).toBe(true);
    expect(getActiveBossId(state)).toBe('golden_crow');
    expect(recordBossVictory(state, 'golden_crow', [], () => 0.25)).toBe(true);
    expect(isHiveUnlocked(state)).toBe(true);
    expect(isMarketUnlocked(state)).toBe(false); // deferred to Zone 2
    const beeFastInterval = getBeeActionInterval(state);
    expect(beeFastInterval).toBeCloseTo(getBeeActionIntervalAtLevel(1) / 2, 2);

    // Normal Butterfly spawns on harvest (with rng < chance) and catching it grants +1 Tier 1 item!
    const bEv: FieldEvent[] = [];
    expect(maybeSpawnButterfly(state, bEv, () => 0.001)).toBe(true);
    expect(state.butterflies).toHaveLength(1);
    const rewardId = state.butterflies[0].rewardItem;
    const stockBeforeButterfly = getItemStock(state, rewardId);
    const caught = catchButterfly(state, state.butterflies[0], bEv);
    expect(caught).toBe(rewardId);
    expect(state.butterflies).toHaveLength(0);
    expect(getItemStock(state, rewardId)).toBe(stockBeforeButterfly + 1);
    expect(bEv.some((e) => e.kind === 'butterfly_catch' && e.rewardItem === rewardId)).toBe(true);

    // Save round-trip preserves itemStock & Hive unlock
    const reloaded = deserializeState(serializeState(state));
    for (const id of ACTIVE_ITEM_ORDER) {
      expect(reloaded?.itemStock[id]).toBe(state.itemStock[id]);
    }
    expect(reloaded && isHiveUnlocked(reloaded)).toBe(true);

    // Prestige keeps itemStock & Hive permanently unlocked!
    const stockBeforePrestige = { ...state.itemStock };
    state.maxWaveUnlocked = 6;
    state.runCropsHarvested.wheat = 500;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.itemStock).toEqual(stockBeforePrestige);
    expect(isHiveUnlocked(state)).toBe(true);
  });

  it('unlocks Offline Mode with Dew (Boss #1), shows a recap only after 60s, stacks Dew Pearls up to vial capacity, and simulates Bee + long sessions cleanly', () => {
    const state = createInitialState(() => 0.5);
    state.plots[12].stage = 'growing';
    state.plots[12].growth = 0;

    // 1. Locked before Boss #1 (access to Dew Vial)
    expect(isOfflineModeUnlocked(state)).toBe(false);
    expect(simulateOfflineProgress(state, 3600, () => 0.5)).toBeNull();
    expect(state.plots[12].growth).toBe(0);
    expect(state.pearlCharges).toBe(0);

    // 2. Defeat Boss #1 -> unlocks Dew Vial & Offline Mode!
    expect(recordBossVictory(state, 'amber_marmot')).toBe(true);
    expect(isOfflineModeUnlocked(state)).toBe(true);
    expect(claimPearls(state)).toBe(1); // reset vial to 0/1

    // Below 1 minute (59s): time counts, but no recap is shown
    expect(OFFLINE_REPORT_MIN_SECONDS).toBe(60);
    expect(simulateOfflineProgress(state, 59, () => 0.5)).toBeNull();
    expect(state.pearlTimer).toBe(59);
    expect(state.plots[12].stage).toBe('mature');
    state.plots[12].stage = 'growing';
    state.plots[12].growth = 0;

    // At exactly 60s with 70s already on pearlTimer -> crosses 120s and stacks +1 Pearl (with 10s left if cap > 1, or 0 if capped at 1)
    state.pearlTimer = 70;
    const oneMinReport = simulateOfflineProgress(state, 60, () => 0.5);
    expect(oneMinReport).not.toBeNull();
    expect(oneMinReport?.elapsedSeconds).toBe(60);
    expect(oneMinReport?.simulatedSeconds).toBe(60);
    expect(oneMinReport?.wasCapped).toBe(false);
    expect(oneMinReport?.pearlsStacked).toBe(1);
    expect(oneMinReport?.pearlChargesAfter).toBe(1);
    expect(oneMinReport?.maxPearlCharges).toBe(1);
    expect(oneMinReport?.beeActive).toBe(false);
    expect(oneMinReport?.plotsBloomed).toBe(1);
    expect(oneMinReport?.cropsGained.wheat).toBe(0);
    expect(state.plots[12].stage).toBe('mature');

    // 3. Upgrade Dew Vial capacity to max (5 charges) -> verify partial & full offline Pearl stacking!
    state.pearls = 500;
    expect(claimPearls(state)).toBe(1);
    expect(buyShopUpgradeBulk(state, 'shop_capacity', 'max')).toBe(4);
    expect(getMaxPearlCharges(state)).toBe(5);
    state.pearlCharges = 0;
    state.pearlTimer = 0;

    // 7 minutes offline (420s) = 3 Pearls stacked + 60s toward the 4th!
    const stackReport = simulateOfflineProgress(state, 420, () => 0.5);
    expect(stackReport?.pearlsStacked).toBe(3);
    expect(stackReport?.pearlChargesAfter).toBe(3);
    expect(stackReport?.maxPearlCharges).toBe(5);
    expect(state.pearlCharges).toBe(3);
    expect(state.pearlTimer).toBe(60);

    // Another 10 minutes offline -> caps strictly at 5/5!
    const capVialReport = simulateOfflineProgress(state, 600, () => 0.5);
    expect(capVialReport?.pearlsStacked).toBe(2);
    expect(capVialReport?.pearlChargesAfter).toBe(5);
    expect(state.pearlCharges).toBe(5);
    expect(state.pearlTimer).toBe(0);

    // 4. With Hive Bee unlocked (Boss #4): 5 minutes offline harvests crops, earns XP + Bee XP, unlocks waves & stacks Pearls!
    expect(claimPearls(state)).toBe(5);
    expect(recordBossVictory(state, 'orchard_boar')).toBe(true);
    expect(recordBossVictory(state, 'copper_fox')).toBe(true);
    expect(recordBossVictory(state, 'golden_crow')).toBe(true);
    state.bees.reaper.level = 5;
    expect(buyShopUpgradeBulk(state, 'shop_damage', '5')).toBe(5);
    const wheatBeforeBee = state.crops.wheat;
    const amberBeforeBee = getPendingAmber(state);
    const beeReport = simulateOfflineProgress(state, 300, () => 0.5);
    expect(beeReport).not.toBeNull();
    expect(beeReport?.beeActive).toBe(true);
    expect(beeReport?.reapedCount).toBeGreaterThan(5);
    expect(beeReport?.cropsGained.wheat).toBeGreaterThan(0);
    expect(state.crops.wheat).toBe(wheatBeforeBee + (beeReport?.cropsGained.wheat ?? 0));
    expect(state.runCropsHarvested.wheat).toBeGreaterThan(0);
    expect(beeReport?.xpGained).toBeGreaterThan(0);
    expect(beeReport?.pearlsStacked).toBe(2); // 300s / 120s = 2 pearls + 60s
    expect(getPendingAmber(state)).toBeGreaterThanOrEqual(amberBeforeBee);

    // 5. Long offline session (> 8h cap) + active item decay (no auto-recharge) + manual wave mode check
    state.itemStock.wide_scythe = 0;
    state.itemActiveTimers.wide_scythe = 10;
    state.pearlCharges = 0;
    state.pearlTimer = 0;
    state.autoAdvanceWave = true;

    const longReport = simulateOfflineProgress(state, OFFLINE_MAX_SECONDS + 7200, () => 0.5);
    expect(longReport).not.toBeNull();
    expect(longReport?.wasCapped).toBe(true);
    expect(longReport?.simulatedSeconds).toBe(OFFLINE_MAX_SECONDS);
    expect(longReport?.pearlsStacked).toBe(5);
    expect(longReport?.pearlChargesAfter).toBe(5);
    expect(getItemStock(state, 'wide_scythe')).toBe(0);
    expect(isItemActive(state, 'wide_scythe')).toBe(false);
    expect(longReport?.reapedCount).toBeGreaterThan(50);
    expect(state.maxWaveUnlocked).toBeLessThanOrEqual(MAX_WAVE_ZONE_1);

    // Manual wave mode stays on currentWave during long offline
    state.autoAdvanceWave = false;
    state.currentWave = 1;
    const manualReport = simulateOfflineProgress(state, 3600, () => 0.5);
    expect(manualReport).not.toBeNull();
    expect(state.currentWave).toBe(1);
    expect(manualReport?.cropsGained.wheat).toBeGreaterThan(0);
  });

  it('unlocks Mill on Boss #5 (Le Rat-Roi), crafts Flour (Wheat->Flour) & Bread (3 Flour->Bread), unlocks Crit up to 25% + Crit Multiplier, and keeps Mill upgrades across Prestige', () => {
    const state = createInitialState(() => 0.5);
    expect(isMillUnlocked(state)).toBe(false);
    expect(getCritChance(state)).toBe(0);
    expect(getCritMultiplier(state)).toBe(2);

    // Unlock Boss #1..#5 in sequence
    expect(recordBossVictory(state, 'amber_marmot')).toBe(true);
    expect(recordBossVictory(state, 'orchard_boar')).toBe(true);
    expect(recordBossVictory(state, 'copper_fox')).toBe(true);
    expect(recordBossVictory(state, 'golden_crow')).toBe(true);
    expect(isBossUnlocked(state, 'granary_rat_king')).toBe(true);
    expect(getActiveBossId(state)).toBe('granary_rat_king');
    expect(recordBossVictory(state, 'granary_rat_king')).toBe(true);
    expect(isMillUnlocked(state)).toBe(true);
    expect(state.millActive).toEqual({ flour: false, bread: false }); // The player starts it
    expect(toggleMillRecipe(state, 'flour')).toBe(true);

    // Mill 200 wheat -> 10 Flour (at 6s per flour -> 60s)
    state.crops.wheat = 200;
    const craftEv: FieldEvent[] = [];
    const crafted1 = stepMillCrafting(state, MILL_GOODS.flour.craftSeconds * 10, craftEv);
    expect(crafted1.flour).toBe(10);
    expect(state.millGoods.flour).toBe(10);
    expect(state.crops.wheat).toBe(0);
    expect(craftEv.some((e) => e.kind === 'mill_craft' && e.good === 'flour')).toBe(true);

    // Buy mill_crit Lv.1 (100% Flour) -> 2.5% crit chance, unlocks mill_crit_dmg (100% Bread)!
    expect(isMillUpgradeUnlocked(state, 'mill_crit_dmg')).toBe(false);
    expect(buyMillUpgrade(state, 'mill_crit')).toBe(true);
    expect(getCritChance(state)).toBeCloseTo(0.025, 4);
    expect(isMillUpgradeUnlocked(state, 'mill_crit_dmg')).toBe(true);

    // Enable Bread baking (3 Flour -> 1 Bread) and craft 2 loaves
    expect(toggleMillRecipe(state, 'bread')).toBe(true);
    const crafted2 = stepMillCrafting(state, MILL_GOODS.bread.craftSeconds * 2);
    expect(crafted2.bread).toBe(2);
    expect(state.millGoods.bread).toBe(2);
    expect(state.millGoods.flour).toBe(2); // 10 - 2 (crit cost) - 6 (2 breads) = 2

    // Buy mill_crit_dmg Lv.1 (1 Bread) -> x2.15 crit multiplier
    expect(buyMillUpgrade(state, 'mill_crit_dmg')).toBe(true);
    expect(getCritMultiplier(state)).toBe(2.15);

    // Max out mill_crit -> strictly 25% crit chance! Verify rollScytheStrike applies crit!
    state.millGoods.flour = 5000;
    state.millGoods.bread = 5000;
    expect(buyMillUpgradeBulk(state, 'mill_crit', 'max')).toBe(MILL_UPGRADES.mill_crit.maxLevel - 1);
    expect(getCritChance(state)).toBe(0.25);
    const critHit = rollScytheStrike(state, () => 0.1); // 0.1 < 0.25 -> CRIT!
    const normHit = rollScytheStrike(state, () => 0.5); // 0.5 >= 0.25 -> normal
    expect(critHit.crit).toBe(true);
    expect(normHit.crit).toBe(false);
    expect(critHit.damage).toBeCloseTo(normHit.damage * 2.15, 1);

    // Speed upgrade speeds up crafting
    expect(buyMillUpgrade(state, 'mill_speed')).toBe(true);
    expect(getMillSpeedMultiplier(state)).toBe(1.2);

    // Save round-trip preserves Mill goods & upgrades
    const reloaded = deserializeState(serializeState(state));
    expect(reloaded?.millUpgrades.mill_crit).toBe(10);
    expect(reloaded?.millUpgrades.mill_crit_dmg).toBe(1);
    expect(reloaded?.millGoods.flour).toBe(state.millGoods.flour);

    // Prestige resets Flour & Bread to 0, while KEEPING permanent millUpgrades!
    state.maxWaveUnlocked = 8;
    state.runCropsHarvested.wheat = 1000;
    expect(performPrestige(state)).toBeGreaterThan(0);
    expect(state.millGoods.flour).toBe(0);
    expect(state.millGoods.bread).toBe(0);
    expect(state.millUpgrades.mill_crit).toBe(10);
    expect(state.millUpgrades.mill_crit_dmg).toBe(1);
    expect(state.millUpgrades.mill_speed).toBe(1);
    expect(getCritChance(state)).toBe(0.25);

    // Prestige pauses the Mill: Wheat stays available for the Bench until the player restarts it
    expect(state.millActive).toEqual({ flour: false, bread: false });
    state.crops.wheat = 100;
    stepMillCrafting(state, 60);
    expect(state.crops.wheat).toBe(100);
    expect(deserializeState(serializeState(state))?.millActive.flour).toBe(false);
    expect(toggleMillRecipe(state, 'flour')).toBe(true);
    expect(stepMillCrafting(state, MILL_GOODS.flour.craftSeconds).flour).toBe(1);
  });

  it('requires clearing all unlocked plots before replanting the field (no single-tile camping)', () => {
    const state = createInitialState(() => 0.5);
    // Unlock 2 extra plots -> 3 unlocked plots (indices 12, 13, 7)
    state.prestigeUpgrades.extra_plot = 2;
    state.plots[12].unlocked = true;
    state.plots[13].unlocked = true;
    state.plots[7].unlocked = true;
    for (const idx of [12, 13, 7]) {
      state.plots[idx].stage = 'mature';
      state.plots[idx].hp = 1;
      state.plots[idx].maxHp = 1;
    }

    // Reap plot 12 -> becomes stubble and stays cleared even after 5 seconds!
    expect(strikePlot(state, 12, 1, 0, [], () => 0.5)).toBe(true);
    expect(state.plots[12].stage).toBe('stubble');
    stepSimulation(state, 5, [], () => 0.5);
    expect(state.plots[12].stage).toBe('stubble');

    // Reap plot 13 -> both 12 and 13 stay cleared while plot 7 is still standing!
    expect(strikePlot(state, 13, 1, 0, [], () => 0.5)).toBe(true);
    stepSimulation(state, 5, [], () => 0.5);
    expect(state.plots[12].stage).toBe('stubble');
    expect(state.plots[13].stage).toBe('stubble');

    // Reap final plot 7 -> after STUBBLE_DURATION_SECONDS, ALL 3 plots replant together!
    expect(strikePlot(state, 7, 1, 0, [], () => 0.5)).toBe(true);
    const replantEv: FieldEvent[] = [];
    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.1, replantEv, () => 0.5);
    expect(state.plots[12].stage).toBe('growing');
    expect(state.plots[13].stage).toBe('growing');
    expect(state.plots[7].stage).toBe('growing');
    expect(replantEv.filter((e) => e.kind === 'replant')).toHaveLength(3);
  });
});
