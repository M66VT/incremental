import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  CROPS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  STUBBLE_DURATION_SECONDS,
  UPGRADE_ORDER,
  UPGRADES,
  getWaveConfig,
} from './config';
import { deserializeState, serializeState } from './save';
import {
  applyOfflineNaturalGrowth,
  buyPrestigeUpgrade,
  buyPrestigeUpgradeBulk,
  buyUpgrade,
  buyUpgradeBulk,
  canBuyUpgrade,
  canPrestige,
  createInitialState,
  getBaseHarvestYield,
  getBenchBulkQuote,
  getCritChance,
  getCritChanceAtLevel,
  getEstimatedBossDps,
  getGiantChance,
  getGiantChanceAtLevel,
  getNaturalGrowthSpeed,
  getPendingAmber,
  getPendingAmberBreakdown,
  getPrestigeBulkQuote,
  getPrestigeCritChanceAtLevel,
  getPrestigeGiantChanceAtLevel,
  getPrestigeSplashRatioAtLevel,
  getScytheDamage,
  getScytheDamageAtLevel,
  getUnlockedPlotCount,
  getWaterSplashRatio,
  getWaterSplashRatioAtLevel,
  getWaterSurge,
  getXpForNextLevel,
  getXpMultiplier,
  goToWave,
  hasAnyUpgradeAffordable,
  interactPlot,
  isBenchUpgradeUnlocked,
  isPrestigeUnlocked,
  performPrestige,
  recordBossVictory,
  rollScytheStrike,
  stepSimulation,
  strikePlot,
  toggleAutoAdvanceWave,
  waterPlot,
} from './simulation';
import type { FieldEvent } from './types';

describe('V2 Brique #1-#3 — 1-dmg start, XP Level Gates, Boss #1 & Prestige Palier 1', () => {
  it('starts on Wave 1, Run Level 1, 1 center plot, 1 dmg, 0% crit, 0% splash, with Bench level gates at 1 / 5 / 10', () => {
    const state = createInitialState(() => 0.5);
    expect(state.currentWave).toBe(1);
    expect(state.maxWaveUnlocked).toBe(1);
    expect(state.runLevel).toBe(1);
    expect(state.runXp).toBe(0);
    expect(getScytheDamage(state)).toBe(1);
    expect(getCritChance(state)).toBe(0);
    expect(getWaterSplashRatio(state)).toBe(0);
    expect(isPrestigeUnlocked(state)).toBe(false);

    // Bench level gates in clean increments of 5
    expect(isBenchUpgradeUnlocked(state, 'scythe_damage')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'water_power')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'growth_speed')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'harvest_yield')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'crit_chance')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(false);

    state.crops.wheat = 500;
    expect(canBuyUpgrade(state, 'growth_speed')).toBe(false);
    expect(buyUpgrade(state, 'growth_speed')).toBe(false);

    // Zero crits possible at crit_chance Lv.0 even on ultra-low RNG roll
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
    expect(isBenchUpgradeUnlocked(state, 'growth_speed')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'harvest_yield')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'crit_chance')).toBe(false);
    expect(getPendingAmber(state)).toBeGreaterThanOrEqual(1);
    expect(events.some((e) => e.kind === 'level_up' && e.level === 5)).toBe(true);
    // Still cannot prestige until Boss #1 is defeated!
    expect(canPrestige(state)).toBe(false);

    // Check 10 & 15 gates explicitly
    state.runLevel = 10;
    expect(isBenchUpgradeUnlocked(state, 'harvest_yield')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'crit_chance')).toBe(false);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(false);

    state.runLevel = 15;
    expect(isBenchUpgradeUnlocked(state, 'crit_chance')).toBe(true);
    expect(isBenchUpgradeUnlocked(state, 'water_splash')).toBe(true);
  });

  it('unlocks Prestige upon defeating Boss #1, resets Run Level & Bench on Prestige, and expands 1 -> 5 plots permanently', () => {
    const state = createInitialState(() => 0.5);
    expect(BOSSES.amber_marmot.maxHp).toBe(220);
    expect(BOSSES.amber_marmot.regenPerSecond).toBeGreaterThan(0);

    // Simulate a solid Wave 5 run (Lv.15 unlocks all Bench rows including crit)
    state.maxWaveUnlocked = 5;
    state.currentWave = 5;
    state.runLevel = 15;
    state.runXp = 5;
    state.crops.wheat = 600;
    state.runCropsHarvested.wheat = 600;
    expect(buyUpgrade(state, 'scythe_damage')).toBe(true);
    expect(buyUpgrade(state, 'crit_chance')).toBe(true);

    const pendingBefore = getPendingAmber(state);
    expect(pendingBefore).toBeGreaterThanOrEqual(5);

    // Defeat La Marmotte d'Ambre
    const bossEv: FieldEvent[] = [];
    expect(recordBossVictory(state, 'amber_marmot', bossEv)).toBe(true);
    expect(isPrestigeUnlocked(state)).toBe(true);
    expect(canPrestige(state)).toBe(true);
    expect(bossEv.some((e) => e.kind === 'boss_defeat' && e.bossId === 'amber_marmot')).toBe(true);

    // Execute Prestige -> full Run Level / Bench / Wave reset, Amber granted!
    const prestigeEv: FieldEvent[] = [];
    const earned = performPrestige(state, prestigeEv, () => 0.5);
    expect(earned).toBe(pendingBefore);
    expect(state.amber).toBe(pendingBefore);
    expect(state.prestigeCount).toBe(1);
    expect(state.runLevel).toBe(1);
    expect(state.runXp).toBe(0);
    expect(state.currentWave).toBe(1);
    expect(state.maxWaveUnlocked).toBe(1);
    expect(state.crops.wheat).toBe(0);
    expect(state.upgrades.scythe_damage).toBe(0);
    expect(state.upgrades.crit_chance).toBe(0);
    expect(isBenchUpgradeUnlocked(state, 'growth_speed')).toBe(false);

    // Buy Case supplémentaire (cost 5) -> 2 plots permanently!
    const plotEv: FieldEvent[] = [];
    expect(buyPrestigeUpgrade(state, 'extra_plot', plotEv, () => 0.5)).toBe(true);
    expect(getUnlockedPlotCount(state)).toBe(2);
    expect(state.plots.filter((p) => p.unlocked).length).toBe(2);
    expect(plotEv.some((e) => e.kind === 'unlock_plots')).toBe(true);

    // Buy remaining 3 plots (1 -> 5 max in Palier 1) and verify Prestige survives next reset
    state.amber = 10_000;
    expect(buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5)).toBe(true);
    expect(buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5)).toBe(true);
    expect(buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5)).toBe(true);
    expect(buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5)).toBe(false); // capped at 5 in Palier 1
    expect(getUnlockedPlotCount(state)).toBe(5);

    // Buy Prestige Tier 1 upgrades (Damage, Water, XP, Giant) — Tier 2 (Crit/Splash) stays locked!
    const waterBefore = getWaterSurge(state);
    expect(buyPrestigeUpgrade(state, 'prestige_damage')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_water')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_xp')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_giant')).toBe(true);
    expect(buyPrestigeUpgrade(state, 'prestige_crit')).toBe(false);
    expect(buyPrestigeUpgrade(state, 'prestige_splash')).toBe(false);

    expect(getScytheDamage(state)).toBeGreaterThan(1);
    expect(getWaterSurge(state)).toBeGreaterThan(waterBefore);
    expect(getXpMultiplier(state)).toBeCloseTo(1.05, 4);
    expect(getGiantChance(state)).toBeCloseTo(0.005, 4);

    // Another Prestige preserves all 5 plots & Prestige upgrades!
    state.maxWaveUnlocked = 4;
    state.runCropsHarvested.wheat = 200;
    expect(performPrestige(state, [], () => 0.5)).toBeGreaterThan(0);
    expect(state.plots.filter((p) => p.unlocked).length).toBe(5);
    expect(state.prestigeUpgrades.extra_plot).toBe(4);
    expect(state.runLevel).toBe(1);
  });

  it('keeps rhythmic watering unrestricted, combines Bench + Prestige splash, and scales multi-plot combo', () => {
    const state = createInitialState(() => 0.5);
    recordBossVictory(state, 'amber_marmot');
    state.amber = 100;
    buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5); // 2 plots: 12 & 13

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

    // Multi-plot Harvest Combo climbs ONLY when chaining different plots
    center.stage = 'mature';
    center.hp = 1;
    right.stage = 'mature';
    right.hp = 1;
    strikePlot(state, 12, 1, 0, [], () => 0.99);
    expect(state.harvestCombo).toBe(1);
    center.stage = 'mature';
    center.hp = 1;
    strikePlot(state, 12, 1, 0, [], () => 0.99);
    expect(state.harvestCombo).toBe(1);
    strikePlot(state, 13, 1, 0, [], () => 0.99);
    expect(state.harvestCombo).toBe(2);
  });

  it('unlocks Waves 2-10, introduces 3x HP Pomme-Braise on V.8-10, and keeps base yield constant', () => {
    const state = createInitialState(() => 0.5);
    recordBossVictory(state, 'amber_marmot');
    state.amber = 500;
    buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5);
    buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5);

    const quota1 = getWaveConfig(1).quota;
    const yieldWave1 = getBaseHarvestYield(state);
    expect(getWaveConfig(1).baseHp).toBe(3);
    expect(getWaveConfig(10).baseHp).toBe(2800);

    const events: FieldEvent[] = [];
    for (let i = 0; i < quota1; i++) {
      const plot = state.plots[12];
      plot.stage = 'mature';
      plot.hp = 1;
      interactPlot(state, 12, 1, 0, events, () => 0.99);
    }

    expect(state.maxWaveUnlocked).toBe(2);
    expect(state.currentWave).toBe(2);
    expect(getBaseHarvestYield(state)).toBe(yieldWave1);

    expect(goToWave(state, 1, () => 0.5)).toBe(true);
    expect(state.autoAdvanceWave).toBe(false);
    toggleAutoAdvanceWave(state);
    expect(state.autoAdvanceWave).toBe(true);

    state.maxWaveUnlocked = 10;
    goToWave(state, 8, () => 0.5);
    const unlocked = state.plots.filter((p) => p.unlocked);
    const applePlot = unlocked.find((p) => p.crop === 'apple');
    const wheatPlot = unlocked.find((p) => p.crop === 'wheat');
    expect(applePlot).toBeDefined();
    expect(wheatPlot).toBeDefined();
    expect(applePlot!.maxHp).toBe(wheatPlot!.maxHp * CROPS.apple.hpMultiplier);

    applePlot!.stage = 'mature';
    applePlot!.hp = 1;
    const ev: FieldEvent[] = [];
    expect(strikePlot(state, applePlot!.index, 1, 0, ev, () => 0.99)).toBe(true);
    expect(state.crops.apple).toBeGreaterThanOrEqual(1);

    stepSimulation(state, STUBBLE_DURATION_SECONDS + 0.05, [], () => 0.5);
    expect(applePlot!.stage).toBe('growing');
  });

  it('enforces all Bench/Prestige caps, shared rollScytheStrike formula, and v207 save round-trip & migration', () => {
    expect(UPGRADE_ORDER.length).toBe(7);
    expect(PRESTIGE_UPGRADE_ORDER.length).toBe(7);
    expect(UPGRADES.scythe_damage.maxLevel).toBeGreaterThanOrEqual(50);
    for (const id of UPGRADE_ORDER) {
      expect(UPGRADES[id].maxLevel).toBeGreaterThanOrEqual(30);
      expect(UPGRADES[id].maxLevel).toBeLessThanOrEqual(50);
    }
    expect(PRESTIGE_UPGRADES.extra_plot.maxLevel).toBe(4);
    expect(getScytheDamageAtLevel(0)).toBe(1);
    expect(getCritChanceAtLevel(40)).toBeCloseTo(0.2, 4);
    expect(getPrestigeCritChanceAtLevel(30)).toBeCloseTo(0.15, 4);
    expect(getWaterSplashRatioAtLevel(30)).toBeCloseTo(0.3, 4);
    expect(getPrestigeSplashRatioAtLevel(20)).toBeCloseTo(0.2, 4);
    expect(getGiantChanceAtLevel(40)).toBeCloseTo(0.1, 4);
    expect(getPrestigeGiantChanceAtLevel(40)).toBeCloseTo(0.2, 4);
    expect(getXpForNextLevel(1)).toBeGreaterThan(0);

    const state = createInitialState(() => 0.5);
    state.runLevel = 15;
    state.crops.wheat = 5_000_000;
    expect(hasAnyUpgradeAffordable(state)).toBe(true);

    const water0 = getWaterSurge(state);
    const speed0 = getNaturalGrowthSpeed(state);
    expect(buyUpgrade(state, 'water_power')).toBe(true);
    expect(getWaterSurge(state)).toBeGreaterThan(water0);
    expect(buyUpgrade(state, 'growth_speed')).toBe(true);
    expect(getNaturalGrowthSpeed(state)).toBeGreaterThan(speed0);

    recordBossVictory(state, 'amber_marmot');
    state.amber = 200;
    buyPrestigeUpgrade(state, 'extra_plot', [], () => 0.5);
    expect(buyUpgrade(state, 'crit_chance')).toBe(true);

    const critRoll = rollScytheStrike(state, () => 0.0001);
    expect(critRoll.crit).toBe(true);
    expect(critRoll.damage).toBeGreaterThan(getScytheDamage(state));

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

    // Prestige bulk purchases & Amber breakdown
    recordBossVictory(state, 'amber_marmot');
    state.maxWaveUnlocked = 4;
    state.runCropsHarvested.wheat = 250;
    const bd = getPendingAmberBreakdown(state);
    expect(bd.total).toBe(getPendingAmber(state));
    expect(bd.wavePart).toBeGreaterThan(0);
    expect(bd.volumePart).toBeGreaterThan(0);
    expect(bd.nextWaveGain).not.toBeNull();

    state.amber = 500;
    const pq5 = getPrestigeBulkQuote(state, 'prestige_damage', '5');
    expect(pq5.count).toBe(5);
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
    const bloomed = applyOfflineNaturalGrowth(state, 30, () => 0.5);
    expect(bloomed).toBe(1);
    expect(center.stage).toBe('mature');
    expect(state.crops.wheat).toBe(wheatBefore); // strictly NO auto-harvest!
  });

  it('unlocks Giant Crops (10% Bench @ Lv.20 + 20% Prestige = 30% max) with 3x HP, 5x yield, 4x XP and +1 wave progress', () => {
    const state = createInitialState(() => 0.5);
    expect(getGiantChance(state)).toBe(0);
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);

    state.runLevel = 19;
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(false);
    state.runLevel = 20;
    expect(isBenchUpgradeUnlocked(state, 'giant_chance')).toBe(true);

    // Max both Bench (10%) and Prestige (20%) -> exact 30% combined cap!
    state.upgrades.giant_chance = 40;
    state.prestigeUpgrades.prestige_giant = 40;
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
});
