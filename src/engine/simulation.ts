import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BASE_PEARL_CHARGES,
  BEE_BASE_DAMAGE_PCT,
  BEE_BASE_INTERVAL_SECONDS,
  BEE_DAMAGE_STEP_PCT,
  BEE_INTERVAL_STEP_SECONDS,
  BEE_MAX_LEVEL,
  BEE_MIN_INTERVAL_SECONDS,
  BLOOM_COMBO_WINDOW_SECONDS,
  BOSS_ORDER,
  BOSSES,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_SPAWN_CHANCE_ON_WAVE_CLEAR,
  CROP_ORDER,
  CROPS,
  FIELD_TIERS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  GRID_SIZE,
  HARVEST_COMBO_WINDOW_SECONDS,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MARKET_CONTRACT_GOLD_RATIO,
  MARKET_CONTRACT_SLOTS,
  MAX_WAVE_ZONE_1,
  MILL_GOOD_ORDER,
  MILL_GOODS,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
  OFFLINE_MAX_SECONDS,
  OFFLINE_MIN_SECONDS,
  PEARL_AMOUNT_PER_CHARGE,
  PEARL_INTERVAL_SECONDS,
  PLOT_COUNT,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  SATCHEL_STARTER_PACK,
  SAVE_VERSION,
  SHOP_UPGRADE_ORDER,
  SHOP_UPGRADES,
  STUBBLE_DURATION_SECONDS,
  TRANSITION_CROP_WAVE_YIELD,
  UPGRADE_ORDER,
  UPGRADES,
  WETNESS_DECAY_PER_SECOND,
  getWaveConfig,
} from './config';
import type {
  ActionSource,
  ActiveItemId,
  BeeId,
  BossId,
  BuyMode,
  CropId,
  FieldEvent,
  GameState,
  MarketContract,
  MillGoodId,
  MillUpgradeId,
  OfflineSummary,
  PlotState,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeCost,
  UpgradeId,
} from './types';

export function getUnlockedSet(extraPlotCount: number): Set<number> {
  const clamped = Math.max(0, Math.min(FIELD_TIERS.length - 1, Math.floor(extraPlotCount)));
  return new Set(FIELD_TIERS[clamped]);
}

export function getUnlockedPlotCount(state: GameState): number {
  return Math.max(1, Math.min(PLOT_COUNT, 1 + state.prestigeUpgrades.extra_plot));
}

export function getScytheDamageAtLevel(level: number): number {
  const safe = Math.max(0, Math.floor(level));
  // Starts at exactly 1.0 dmg, climbing smoothly across 50 levels (1.0 -> 48.5)
  const raw = 1 + safe * 0.2 + safe * safe * 0.015;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getPrestigeDamageBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 20;
}

export function getShopDamageBonusPct(level: number): number {
  // Permanent multiplier: +20% / lvl up to +200% (x3)
  return Math.max(0, Math.floor(level)) * 20;
}

export function getBladeTemperBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 8;
}

export function getOrchardHarvestBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 6;
}

export function getScytheDamage(state: GameState): number {
  const bench = getScytheDamageAtLevel(state.upgrades.scythe_damage);
  const temperMult = 1 + getBladeTemperBonusPct(state.upgrades.blade_temper) / 100;
  const prestigeMult = 1 + getPrestigeDamageBonusPct(state.prestigeUpgrades.prestige_damage) / 100;
  const shopMult = 1 + getShopDamageBonusPct(state.shopUpgrades.shop_damage) / 100;
  const itemMult = isItemActive(state, 'wide_scythe')
    ? (ACTIVE_ITEMS.wide_scythe.damageMultiplier ?? 1)
    : 1;
  const raw = bench * temperMult * prestigeMult * shopMult * itemMult;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getScytheSweepRadiusPx(state: GameState, tileSize: number): number {
  const lvl = state.upgrades.scythe_damage;
  const factor = lvl >= 30 ? 0.64 : lvl >= 15 ? 0.54 : 0.44;
  const itemMult = isItemActive(state, 'wide_scythe')
    ? (ACTIVE_ITEMS.wide_scythe.radiusMultiplier ?? 1)
    : 1;
  return tileSize * factor * itemMult;
}

export function getWaterPowerBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 5;
}

export function getPrestigeWaterBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 15;
}

export function getShopWaterBonusPct(level: number): number {
  // Strong permanent multiplier: +25% / lvl up to +250% (x3.5)
  return Math.max(0, Math.floor(level)) * 25;
}

export function getWaterSurge(state: GameState): number {
  const benchMult = 1 + getWaterPowerBonusPct(state.upgrades.water_power) / 100;
  const prestigeMult = 1 + getPrestigeWaterBonusPct(state.prestigeUpgrades.prestige_water) / 100;
  const shopMult = 1 + getShopWaterBonusPct(state.shopUpgrades.shop_water) / 100;
  const hourglassMult = isItemActive(state, 'sun_hourglass')
    ? (ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1)
    : 1;
  const nectarFallbackMult =
    isItemActive(state, 'royal_nectar') && !isBeeActive(state)
      ? (ACTIVE_ITEMS.royal_nectar.waterFallbackMultiplier ?? 1)
      : 1;
  return 0.58 * benchMult * prestigeMult * shopMult * hourglassMult * nectarFallbackMult;
}

export function getWetGrowthMultiplier(state: GameState): number {
  return 1.55 + state.upgrades.water_power * 0.035;
}

export function getWaterSplashRatioAtLevel(level: number): number {
  // Bench unlocks neighbor splash 0% -> 30% (+1% / level)
  return Math.min(0.3, Math.max(0, Math.floor(level)) * 0.01);
}

export function getPrestigeSplashRatioAtLevel(level: number): number {
  // Prestige Palier 2 completes splash +2% / level up to +20% permanent (10 levels -> 50% total!)
  return Math.min(0.2, Math.max(0, Math.floor(level)) * 0.02);
}

export function getWaterSplashRatio(state: GameState): number {
  return Number(
    (
      getWaterSplashRatioAtLevel(state.upgrades.water_splash) +
      getPrestigeSplashRatioAtLevel(state.prestigeUpgrades.prestige_splash)
    ).toFixed(4),
  );
}

export function getGiantChanceAtLevel(level: number): number {
  // Bench unlocks Giant crops at Lv.15: +0.25% / level up to 10% max (40 levels)
  return Math.min(0.1, Math.max(0, Math.floor(level)) * 0.0025);
}

export function getPrestigeGiantChanceAtLevel(level: number): number {
  // Prestige Tier 1 adds +2% / level up to +20% permanent (10 levels -> 30% combined max!)
  return Math.min(0.2, Math.max(0, Math.floor(level)) * 0.02);
}

export function getGiantChance(state: GameState): number {
  const itemBonus = isItemActive(state, 'giant_dew')
    ? (ACTIVE_ITEMS.giant_dew.giantChanceBonus ?? 0)
    : 0;
  return Number(
    Math.min(
      1,
      getGiantChanceAtLevel(state.upgrades.giant_chance) +
        getPrestigeGiantChanceAtLevel(state.prestigeUpgrades.prestige_giant) +
        itemBonus,
    ).toFixed(4),
  );
}

export function getBloomSplashFraction(state: GameState): number {
  const totalSplash = getWaterSplashRatio(state);
  if (totalSplash <= 0) return 0;
  return Math.min(0.35, 0.05 + totalSplash * 0.65);
}

export function getBaseHarvestYieldAtLevel(level: number): number {
  // Steady yield scaling: +4% per level across 40 levels (1.00 -> 2.60)
  return Number((1 + Math.max(0, Math.floor(level)) * 0.04).toFixed(2));
}

export function getBaseHarvestYield(state: GameState): number {
  const orchardMult = 1 + getOrchardHarvestBonusPct(state.upgrades.orchard_harvest) / 100;
  return Number((getBaseHarvestYieldAtLevel(state.upgrades.harvest_yield) * orchardMult).toFixed(4));
}

/**
 * Per-wave base yield within each crop's tier:
 * - Wheat (startWave = 1): V.1 = 1, V.2 = 2, ..., V.9 = 9, V.10 = 10
 * - Apple (startWave = 10): V.8-9 transition = 0.5, then resets cleanly to 1 at V.10 (2 at V.11, etc.)
 */
export function getCropWaveBaseYield(crop: CropId, wave: number): number {
  const safeWave = Math.max(1, Math.floor(wave));
  const startWave = CROPS[crop].startWave;
  if (safeWave < startWave) {
    return TRANSITION_CROP_WAVE_YIELD;
  }
  return safeWave - startWave + 1;
}

export function getExpectedHarvestYield(
  state: GameState,
  crop: CropId,
  combo = 1,
  giant = false,
): number {
  const waveBase = getCropWaveBaseYield(crop, state.currentWave);
  const benchMult = getBaseHarvestYield(state);
  const comboMult = getComboYieldMultiplier(combo, state.prestigeUpgrades.prestige_combo);
  const giantMult = giant ? GIANT_YIELD_MULTIPLIER : 1;
  return Number((waveBase * benchMult * comboMult * giantMult).toFixed(4));
}

export function isHiveUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'golden_crow');
}

export function getBeeXpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(18 * Math.pow(1.28, safe - 1));
}

export function getBeeDamagePctAtLevel(level: number): number {
  const safe = Math.max(1, Math.min(BEE_MAX_LEVEL, Math.floor(level)));
  return BEE_BASE_DAMAGE_PCT + (safe - 1) * BEE_DAMAGE_STEP_PCT;
}

export function getBeeDamage(state: GameState): number {
  const mult = getBeeDamagePctAtLevel(state.bees.reaper.level) / 100;
  const raw = getScytheDamage(state) * mult;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getBeeActionIntervalAtLevel(level: number): number {
  const safe = Math.max(1, Math.min(BEE_MAX_LEVEL, Math.floor(level)));
  const raw = Math.max(
    BEE_MIN_INTERVAL_SECONDS,
    BEE_BASE_INTERVAL_SECONDS - (safe - 1) * BEE_INTERVAL_STEP_SECONDS,
  );
  return Number(raw.toFixed(2));
}

export function getBeeActionInterval(state: GameState): number | null {
  if (!isHiveUnlocked(state) || !state.bees.reaper.unlocked || !state.bees.reaper.deployed) {
    return null;
  }
  const base = getBeeActionIntervalAtLevel(state.bees.reaper.level);
  if (isItemActive(state, 'royal_nectar')) {
    const mult = ACTIVE_ITEMS.royal_nectar.beeSpeedMultiplier ?? 1;
    return Number(Math.max(0.25, base / mult).toFixed(2));
  }
  return base;
}

export function isBeeActive(state: GameState): boolean {
  return getBeeActionInterval(state) !== null;
}

export function grantBeeXp(
  state: GameState,
  beeId: BeeId,
  amount: number,
  events: FieldEvent[] = [],
): number {
  const bee = state.bees[beeId];
  if (!bee.unlocked || amount <= 0 || bee.level >= BEE_MAX_LEVEL) return 0;
  bee.xp += Math.floor(amount);
  let gained = 0;
  while (bee.level < BEE_MAX_LEVEL) {
    const need = getBeeXpForNextLevel(bee.level);
    if (bee.xp < need) break;
    bee.xp -= need;
    bee.level += 1;
    gained += 1;
    events.push({ kind: 'bee_level_up', beeId, level: bee.level });
  }
  if (bee.level >= BEE_MAX_LEVEL) {
    bee.xp = 0;
  }
  return gained;
}

export function toggleBeeDeployed(state: GameState, beeId: BeeId): boolean {
  if (!isHiveUnlocked(state) || !state.bees[beeId].unlocked) return false;
  state.bees[beeId].deployed = !state.bees[beeId].deployed;
  return state.bees[beeId].deployed;
}

export function isShopUpgradeUnlocked(state: GameState, _id: ShopUpgradeId): boolean {
  return isShopUnlocked(state);
}

export function maybeSpawnButterfly(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isSatchelUnlocked(state) || state.butterfly?.active) return false;
  if (rng() >= BUTTERFLY_SPAWN_CHANCE_ON_WAVE_CLEAR) return false;

  const fromLeft = rng() < 0.5;
  const rewardItem =
    ACTIVE_ITEM_ORDER[Math.floor(rng() * ACTIVE_ITEM_ORDER.length)] ?? ACTIVE_ITEM_ORDER[0];
  state.butterfly = {
    active: true,
    x: fromLeft ? 0.06 : 0.94,
    y: 0.24 + rng() * 0.44,
    vx: (fromLeft ? 1 : -1) * (0.065 + rng() * 0.025),
    vy: (rng() - 0.5) * 0.03,
    timeLeft: BUTTERFLY_DURATION_SECONDS,
    rewardItem,
  };
  events.push({ kind: 'butterfly_spawn', rewardItem });
  return true;
}

export function stepButterfly(state: GameState, dt: number): void {
  const b = state.butterfly;
  if (!b || !b.active || dt <= 0) return;
  b.timeLeft -= dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt + Math.sin(b.timeLeft * 4.5) * 0.015 * dt;
  b.y = Math.max(0.18, Math.min(0.76, b.y));
  if (b.timeLeft <= 0 || b.x < -0.08 || b.x > 1.08) {
    state.butterfly = null;
  }
}

export function catchButterfly(
  state: GameState,
  events: FieldEvent[] = [],
): ActiveItemId | null {
  const b = state.butterfly;
  if (!b || !b.active) return null;
  const reward = b.rewardItem;
  const x = b.x;
  const y = b.y;
  state.butterfly = null;
  state.itemStock[reward] = getItemStock(state, reward) + 1;
  events.push({ kind: 'butterfly_catch', rewardItem: reward, x, y });
  return reward;
}

export function getPrestigeXpBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 10;
}

export function getXpMultiplier(state: GameState): number {
  return 1 + getPrestigeXpBonusPct(state.prestigeUpgrades.prestige_xp) / 100;
}

export function getXpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(12 * Math.pow(1.26, safe - 1));
}

export function getWaveBaseXp(wave: number): number {
  const safe = Math.max(1, Math.floor(wave));
  return Math.round(2 * Math.pow(1.38, safe - 1));
}

export function getHarvestXp(state: GameState, crop: CropId, giant = false): number {
  const giantMult = giant ? GIANT_XP_MULTIPLIER : 1;
  const raw =
    getWaveBaseXp(state.currentWave) *
    CROPS[crop].xpMultiplier *
    giantMult *
    getXpMultiplier(state);
  return Math.max(1, Math.round(raw));
}

export function getComboStepBonusPctAtLevel(level: number): number {
  return Math.max(0, Math.floor(level)) * 2;
}

export function isHarvestComboUnlocked(state: GameState): boolean {
  return state.prestigeUpgrades.prestige_combo >= 1;
}

export function getComboYieldMultiplier(combo: number, comboLevel = 0): number {
  const stepPct = getComboStepBonusPctAtLevel(comboLevel);
  if (stepPct <= 0 || combo <= 1) return 1;
  return Number((1 + Math.min(1.0, (combo - 1) * (stepPct / 100))).toFixed(4));
}

export function isCurrentWaveTough(state: GameState): boolean {
  const w = getWaveConfig(state.currentWave);
  const effectiveHp = w.appleChance >= 0.5 ? w.baseHp * CROPS.apple.hpMultiplier : w.baseHp;
  return Math.ceil(effectiveHp / getScytheDamage(state)) >= 8;
}

export function isBossDefeated(state: GameState, bossId: BossId): boolean {
  return state.defeatedBosses.includes(bossId);
}

export function isBossUnlocked(state: GameState, bossId: BossId): boolean {
  const req = BOSSES[bossId].requiresBoss;
  return !req || isBossDefeated(state, req);
}

/**
 * Returns the next undefeated unlocked Boss (or the final Boss once all are beaten).
 */
export function getActiveBossId(state: GameState): BossId {
  for (const id of BOSS_ORDER) {
    if (!isBossDefeated(state, id) && isBossUnlocked(state, id)) {
      return id;
    }
  }
  return BOSS_ORDER[BOSS_ORDER.length - 1];
}

export function isPrestigeUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'orchard_boar');
}

export function isPrestigeTierUnlocked(state: GameState, tier: 1 | 2): boolean {
  if (tier === 1) return isPrestigeUnlocked(state);
  return false; // Palier 2 unlocks in a later chapter!
}

export function isPrestigeUpgradeUnlocked(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeTierUnlocked(state, PRESTIGE_UPGRADES[id].tier)) return false;
  if (id === 'prestige_combo') {
    return state.prestigeUpgrades.extra_plot >= 1;
  }
  return true;
}

export function isShopUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'amber_marmot');
}

export function isOfflineModeUnlocked(state: GameState): boolean {
  return isShopUnlocked(state);
}

export function isSatchelUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'copper_fox');
}

export function isItemActive(state: GameState, id: ActiveItemId): boolean {
  return (state.itemActiveTimers[id] ?? 0) > 0;
}

export function getItemStock(state: GameState, id: ActiveItemId): number {
  return Math.max(0, Math.floor(state.itemStock[id] ?? 0));
}

export function getTotalItemStock(state: GameState): number {
  return ACTIVE_ITEM_ORDER.reduce((sum, id) => sum + getItemStock(state, id), 0);
}

export function canActivateItem(state: GameState, id: ActiveItemId): boolean {
  if (!isSatchelUnlocked(state)) return false;
  return getItemStock(state, id) >= 1;
}

export function activateItem(
  state: GameState,
  id: ActiveItemId,
  events: FieldEvent[] = [],
): boolean {
  if (!canActivateItem(state, id)) return false;
  const cfg = ACTIVE_ITEMS[id];
  state.itemStock[id] = Math.max(0, getItemStock(state, id) - 1);
  const nextRemaining = Math.min(
    ITEM_MAX_STACKED_DURATION_SECONDS,
    (state.itemActiveTimers[id] ?? 0) + cfg.durationSeconds,
  );
  state.itemActiveTimers[id] = nextRemaining;
  events.push({
    kind: 'item_activate',
    id,
    duration: cfg.durationSeconds,
    totalRemaining: nextRemaining,
  });
  return true;
}

export function advanceActiveItems(
  state: GameState,
  dt: number,
  _events: FieldEvent[] = [],
  includeActiveDecay = true,
): void {
  if (dt <= 0 || !includeActiveDecay) return;

  for (const id of ACTIVE_ITEM_ORDER) {
    if (state.itemActiveTimers[id] > 0) {
      state.itemActiveTimers[id] = Math.max(0, state.itemActiveTimers[id] - dt);
    }
  }
}

export function hasAnySatchelAction(state: GameState): boolean {
  return isSatchelUnlocked(state) && ACTIVE_ITEM_ORDER.some((id) => canActivateItem(state, id));
}

export function isMarketUnlocked(_state: GameState): boolean {
  // Deferred to Zone 2 (post-Wave 10); Boss #4 now unlocks the Hive!
  return false;
}

export function isMillUnlocked(state: GameState): boolean {
  return isBossDefeated(state, 'granary_rat_king');
}

export function getCritChanceAtLevel(level: number): number {
  // 0% -> 25% across 10 levels (+2.5% per level)
  return Number(Math.min(0.25, Math.max(0, Math.floor(level)) * 0.025).toFixed(4));
}

export function getCritChance(state: GameState): number {
  return getCritChanceAtLevel(state.millUpgrades.mill_crit);
}

export function getCritMultiplierAtLevel(level: number): number {
  // x2.0 -> x3.5 across 10 levels (+15% per level)
  return Number((2 + Math.max(0, Math.floor(level)) * 0.15).toFixed(2));
}

export function getCritMultiplier(state: GameState): number {
  return getCritMultiplierAtLevel(state.millUpgrades.mill_crit_dmg);
}

export function getMillSpeedMultiplierAtLevel(level: number): number {
  // x1.0 -> x2.6 across 8 levels (+20% per level)
  return Number((1 + Math.max(0, Math.floor(level)) * 0.2).toFixed(2));
}

export function getMillSpeedMultiplier(state: GameState): number {
  return getMillSpeedMultiplierAtLevel(state.millUpgrades.mill_speed);
}

export function getMillRecipeDurationSeconds(state: GameState, id: MillGoodId): number {
  return Number((MILL_GOODS[id].craftSeconds / getMillSpeedMultiplier(state)).toFixed(2));
}

export function hasMillRecipeInput(state: GameState, id: MillGoodId): boolean {
  const cfg = MILL_GOODS[id];
  if (cfg.inputKind === 'crop') {
    return Math.floor(state.crops[cfg.inputId as CropId]) >= cfg.inputAmount;
  }
  return Math.floor(state.millGoods[cfg.inputId as MillGoodId]) >= cfg.inputAmount;
}

export function toggleMillRecipe(state: GameState, id: MillGoodId): boolean {
  if (!isMillUnlocked(state)) return false;
  state.millActive[id] = !state.millActive[id];
  if (!state.millActive[id]) {
    state.millProgress[id] = 0;
  }
  return state.millActive[id];
}

export function stepMillCrafting(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
): Record<MillGoodId, number> {
  const crafted: Record<MillGoodId, number> = { flour: 0, bread: 0 };
  if (dt <= 0 || !isMillUnlocked(state)) return crafted;

  const speed = getMillSpeedMultiplier(state);

  for (const id of MILL_GOOD_ORDER) {
    if (!state.millActive[id]) {
      state.millProgress[id] = 0;
      continue;
    }

    const cfg = MILL_GOODS[id];
    const cycleSec = cfg.craftSeconds / speed;
    if (!hasMillRecipeInput(state, id)) {
      state.millProgress[id] = 0;
      continue;
    }

    state.millProgress[id] += dt;
    let produced = 0;
    while (state.millProgress[id] >= cycleSec && hasMillRecipeInput(state, id)) {
      state.millProgress[id] -= cycleSec;
      if (cfg.inputKind === 'crop') {
        state.crops[cfg.inputId as CropId] -= cfg.inputAmount;
      } else {
        state.millGoods[cfg.inputId as MillGoodId] -= cfg.inputAmount;
      }
      state.millGoods[id] += 1;
      state.totalMillGoods[id] += 1;
      produced += 1;
    }

    if (!hasMillRecipeInput(state, id)) {
      state.millProgress[id] = 0;
    }

    if (produced > 0) {
      crafted[id] += produced;
      events.push({ kind: 'mill_craft', good: id, amount: produced });
    }
  }

  return crafted;
}

export function isMillUpgradeUnlocked(state: GameState, id: MillUpgradeId): boolean {
  if (!isMillUnlocked(state)) return false;
  const cfg = MILL_UPGRADES[id];
  if (cfg.requiresCrit && state.millUpgrades.mill_crit < 1) return false;
  return true;
}

export function getMillUpgradeCost(state: GameState, id: MillUpgradeId): number | null {
  const cfg = MILL_UPGRADES[id];
  const lvl = state.millUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl];
}

export function canBuyMillUpgrade(state: GameState, id: MillUpgradeId): boolean {
  if (!isMillUpgradeUnlocked(state, id)) return false;
  const cost = getMillUpgradeCost(state, id);
  if (cost === null) return false;
  return state.millGoods[MILL_UPGRADES[id].costGood] >= cost;
}

export function buyMillUpgrade(
  state: GameState,
  id: MillUpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!canBuyMillUpgrade(state, id)) return false;
  const cfg = MILL_UPGRADES[id];
  const cost = getMillUpgradeCost(state, id);
  if (cost === null) return false;
  state.millGoods[cfg.costGood] -= cost;
  state.millUpgrades[id] += 1;
  events.push({ kind: 'mill_upgrade', id, level: state.millUpgrades[id] });
  return true;
}

export function getMillBulkQuote(
  state: GameState,
  id: MillUpgradeId,
  mode: BuyMode,
): { count: number; totalCost: number; canAfford: boolean; maxed: boolean } {
  const cfg = MILL_UPGRADES[id];
  const lvl = state.millUpgrades[id];
  if (lvl >= cfg.maxLevel) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }
  const available = state.millGoods[cfg.costGood];
  if (!isMillUpgradeUnlocked(state, id)) {
    return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
  }
  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const next = cfg.costs[lvl + count];
      if (totalCost + next > available) break;
      totalCost += next;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: true, maxed: false };
  }
  const want = mode === '5' ? 5 : 1;
  const maxRem = cfg.maxLevel - lvl;
  const count = Math.min(want, maxRem);
  let totalCost = 0;
  for (let i = 0; i < count; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return { count, totalCost, canAfford: available >= totalCost, maxed: false };
}

export function buyMillUpgradeBulk(
  state: GameState,
  id: MillUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getMillBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.maxed) return 0;
  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (buyMillUpgrade(state, id, events)) bought += 1;
    else break;
  }
  return bought;
}

export function hasAnyMillAction(state: GameState): boolean {
  if (!isMillUnlocked(state)) return false;
  return MILL_UPGRADE_ORDER.some((id) => canBuyMillUpgrade(state, id));
}

export function getCropSellPrice(crop: CropId): number {
  return CROPS[crop].sellPrice;
}

export function getMarketSellValue(crop: CropId, quantity: number): number {
  const qty = Math.max(0, Math.floor(quantity));
  return qty * getCropSellPrice(crop);
}

export function getTotalMarketSellValue(state: GameState): number {
  let total = 0;
  for (const crop of CROP_ORDER) {
    total += getMarketSellValue(crop, state.crops[crop]);
  }
  return total;
}

function generateMarketContract(
  state: GameState,
  slotIndex: number,
  excludeItem: ActiveItemId | null,
  rng: () => number,
): MarketContract {
  const applesAvailable =
    state.maxWaveUnlocked >= 8 || state.crops.apple > 0 || state.totalCrops.apple > 0;
  const crop: CropId = slotIndex === 1 && applesAvailable ? 'apple' : 'wheat';
  const wave = Math.max(1, state.maxWaveUnlocked);
  const runScale = Math.pow(1.22, state.contractsCompletedRun);

  const quantity =
    crop === 'apple'
      ? Math.max(4, Math.round((4 + Math.max(0, wave - 7) * 3) * runScale))
      : Math.max(40, Math.round((45 + wave * 18) * runScale));

  const pool = excludeItem
    ? ACTIVE_ITEM_ORDER.filter((id) => id !== excludeItem)
    : ACTIVE_ITEM_ORDER;
  const rewardItem = pool[Math.floor(rng() * pool.length)] ?? ACTIVE_ITEM_ORDER[0];
  const goldReward = Math.max(
    1,
    Math.round(getMarketSellValue(crop, quantity) * MARKET_CONTRACT_GOLD_RATIO),
  );

  const id = state.nextContractId;
  state.nextContractId += 1;

  return {
    id,
    crop,
    quantity,
    rewardItem,
    goldReward,
  };
}

export function ensureMarketContracts(
  state: GameState,
  rng: () => number = Math.random,
): void {
  if (state.marketContracts.length > MARKET_CONTRACT_SLOTS) {
    state.marketContracts = state.marketContracts.slice(0, MARKET_CONTRACT_SLOTS);
  }
  while (state.marketContracts.length < MARKET_CONTRACT_SLOTS) {
    const slot = state.marketContracts.length;
    const otherItem = state.marketContracts[0]?.rewardItem ?? null;
    state.marketContracts.push(generateMarketContract(state, slot, otherItem, rng));
  }
}

export function canFulfillMarketContract(state: GameState, contractId: number): boolean {
  if (!isMarketUnlocked(state)) return false;
  const contract = state.marketContracts.find((c) => c.id === contractId);
  if (!contract) return false;
  return Math.floor(state.crops[contract.crop]) >= contract.quantity;
}

export function fulfillMarketContract(
  state: GameState,
  contractId: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): MarketContract | null {
  if (!isMarketUnlocked(state)) return null;
  const idx = state.marketContracts.findIndex((c) => c.id === contractId);
  if (idx < 0) return null;
  const contract = state.marketContracts[idx];
  if (Math.floor(state.crops[contract.crop]) < contract.quantity) return null;

  state.crops[contract.crop] -= contract.quantity;
  state.gold += contract.goldReward;
  state.totalGold += contract.goldReward;
  state.itemStock[contract.rewardItem] = getItemStock(state, contract.rewardItem) + 1;
  state.contractsCompletedRun += 1;
  state.contractsCompletedTotal += 1;

  events.push({
    kind: 'contract_fulfill',
    contractId: contract.id,
    crop: contract.crop,
    quantity: contract.quantity,
    goldEarned: contract.goldReward,
    rewardItem: contract.rewardItem,
  });

  const otherSlot = idx === 0 ? 1 : 0;
  const otherItem = state.marketContracts[otherSlot]?.rewardItem ?? null;
  state.marketContracts[idx] = generateMarketContract(state, idx, otherItem, rng);
  return contract;
}

export function sellCrop(
  state: GameState,
  crop: CropId,
  quantity: number,
  events: FieldEvent[] = [],
): number {
  if (!isMarketUnlocked(state)) return 0;
  const available = Math.max(0, Math.floor(state.crops[crop]));
  const sold = Math.min(available, Math.max(0, Math.floor(quantity)));
  if (sold <= 0) return 0;

  const goldEarned = getMarketSellValue(crop, sold);
  state.crops[crop] -= sold;
  state.gold += goldEarned;
  state.totalGold += goldEarned;
  events.push({ kind: 'sell', crop, sold, goldEarned });
  return goldEarned;
}

export function sellAllCrops(state: GameState, events: FieldEvent[] = []): number {
  if (!isMarketUnlocked(state)) return 0;
  let earned = 0;
  for (const crop of CROP_ORDER) {
    earned += sellCrop(state, crop, state.crops[crop], events);
  }
  return earned;
}

export function hasAnyMarketAction(state: GameState): boolean {
  if (!isMarketUnlocked(state)) return false;
  if (state.marketContracts.some((c) => canFulfillMarketContract(state, c.id))) return true;
  return getTotalMarketSellValue(state) > 0;
}

export function getMaxPearlChargesAtLevel(level: number): number {
  return BASE_PEARL_CHARGES + Math.max(0, Math.floor(level));
}

export function getMaxPearlCharges(state: GameState): number {
  return getMaxPearlChargesAtLevel(state.shopUpgrades.shop_capacity);
}

export interface PendingAmberBreakdown {
  total: number;
  wavePart: number;
  volumePart: number;
  nextWaveGain: number | null;
}

/**
 * Detailed breakdown for the Prestige help tooltip (single source of truth!).
 */
export function getPendingAmberBreakdown(state: GameState): PendingAmberBreakdown {
  const runVolume = state.runCropsHarvested.wheat + state.runCropsHarvested.apple * 5;
  const volumePart = runVolume > 0 ? Math.pow(runVolume, 0.38) * 0.25 : 0;
  const wavePart =
    state.maxWaveUnlocked >= 2 ? Math.pow(state.maxWaveUnlocked - 1, 2.1) * 0.35 : 0;
  const total = Math.max(0, Math.floor(wavePart + volumePart));

  let nextWaveGain: number | null = null;
  if (state.maxWaveUnlocked < MAX_WAVE_ZONE_1) {
    const nextWavePart = Math.pow(state.maxWaveUnlocked, 2.1) * 0.35;
    nextWaveGain = Math.max(0, Math.floor(nextWavePart + volumePart) - total);
  }

  return {
    total,
    wavePart: Number(wavePart.toFixed(1)),
    volumePart: Number(volumePart.toFixed(1)),
    nextWaveGain,
  };
}

/**
 * Pending Amber accumulates right from Wave 1 (combining highest wave pushed + run harvest volume),
 * and becomes claimable as soon as Boss #1 (La Marmotte d'Ambre) is defeated!
 */
export function getPendingAmber(state: GameState): number {
  return getPendingAmberBreakdown(state).total;
}

/**
 * Estimates average sustained DPS while holding/swiping in the Boss Arena
 * (used by the Boss pre-fight readiness indicator so UI never hardcodes formulas).
 */
export function getEstimatedBossDps(state: GameState, strikesPerSecond = 6): number {
  const critChance = getCritChance(state);
  const critMult = getCritMultiplier(state);
  const expectedCritFactor = 1 + critChance * (critMult - 1);
  return Number((getScytheDamage(state) * expectedCritFactor * strikesPerSecond).toFixed(1));
}

export function canPrestige(state: GameState): boolean {
  return isPrestigeUnlocked(state) && getPendingAmber(state) >= 1;
}

/**
 * Shared single-source-of-truth scythe hit roll used by BOTH the Field and the Boss Arena!
 */
export function rollScytheStrike(
  state: GameState,
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): { damage: number; crit: boolean } {
  const baseDmg = source === 'bee' ? getBeeDamage(state) : getScytheDamage(state);
  const critChance = getCritChance(state);
  const crit = critChance > 0 && rng() < critChance;
  const rawDmg = crit ? baseDmg * getCritMultiplier(state) : baseDmg;
  const damage = rawDmg < 10 ? Number(rawDmg.toFixed(1)) : Math.round(rawDmg);
  return { damage, crit };
}

export function getOrthogonalNeighbors(index: number): number[] {
  const col = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE);
  const out: number[] = [];
  if (col > 0) out.push(index - 1);
  if (col < GRID_SIZE - 1) out.push(index + 1);
  if (row > 0) out.push(index - GRID_SIZE);
  if (row < GRID_SIZE - 1) out.push(index + GRID_SIZE);
  return out;
}

function rollWaveCrop(wave: number, rng: () => number): CropId {
  const cfg = getWaveConfig(wave);
  if (cfg.appleChance > 0 && rng() < cfg.appleChance) {
    return 'apple';
  }
  return 'wheat';
}

function createPlotForWave(
  index: number,
  unlocked: boolean,
  wave: number,
  crop: CropId,
  initialGrowthFrac: number,
): PlotState {
  const wCfg = getWaveConfig(wave);
  const cCfg = CROPS[crop];
  const maxHp = Math.max(1, Math.round(wCfg.baseHp * cCfg.hpMultiplier));
  const maxGrowth = cCfg.growthSeconds;
  const growth = unlocked ? Math.min(maxGrowth, maxGrowth * initialGrowthFrac) : 0;
  const isMature = unlocked && growth >= maxGrowth;

  return {
    index,
    unlocked,
    crop,
    stage: isMature ? 'mature' : 'growing',
    growth,
    maxGrowth,
    wetness: 0,
    hp: maxHp,
    maxHp,
    giant: false,
    stubbleTimer: 0,
  };
}

function populateWavePlots(
  state: GameState,
  wave: number,
  rng: () => number,
  starterMix = false,
): PlotState[] {
  const unlockedCount = getUnlockedPlotCount(state);
  const unlockedSet = getUnlockedSet(unlockedCount - 1);
  const wCfg = getWaveConfig(wave);

  const unlockedList = Array.from(unlockedSet);
  const guaranteedAppleIdx =
    wCfg.appleChance > 0 ? unlockedList[Math.floor(rng() * unlockedList.length)] : -1;

  const plots: PlotState[] = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    const unlocked = unlockedSet.has(i);
    const crop: CropId =
      !unlocked
        ? 'wheat'
        : i === guaranteedAppleIdx
          ? 'apple'
          : rollWaveCrop(wave, rng);
    const frac = !unlocked
      ? 0
      : starterMix
        ? 1
        : 0.2 + rng() * 0.55;
    plots.push(createPlotForWave(i, unlocked, wave, crop, frac));
  }
  return plots;
}

export function createInitialState(rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: SAVE_VERSION,
    currentWave: 1,
    maxWaveUnlocked: 1,
    waveProgress: 0,
    autoAdvanceWave: true,
    crops: { wheat: 0, apple: 0 },
    runCropsHarvested: { wheat: 0, apple: 0 },
    totalCrops: { wheat: 0, apple: 0 },
    gold: 0,
    totalGold: 0,
    totalReaped: 0,
    bestCombo: 0,
    harvestCombo: 0,
    harvestComboTimer: 0,
    lastReapedTile: null,
    bloomCombo: 0,
    bloomComboTimer: 0,
    runLevel: 1,
    runXp: 0,
    amber: 0,
    totalAmber: 0,
    prestigeCount: 0,
    pearls: 0,
    totalPearls: 0,
    pearlCharges: 0,
    pearlTimer: 0,
    beeTimer: 0,
    beeTargetTile: null,
    bees: {
      reaper: { unlocked: false, level: 1, xp: 0, deployed: false },
      waterer: { unlocked: false, level: 1, xp: 0, deployed: false },
    },
    butterfly: null,
    itemStock: {
      wide_scythe: 0,
      sun_hourglass: 0,
      giant_dew: 0,
      royal_nectar: 0,
    },
    itemActiveTimers: {
      wide_scythe: 0,
      sun_hourglass: 0,
      giant_dew: 0,
      royal_nectar: 0,
    },
    marketContracts: [],
    contractsCompletedRun: 0,
    contractsCompletedTotal: 0,
    nextContractId: 1,
    millGoods: { flour: 0, bread: 0 },
    totalMillGoods: { flour: 0, bread: 0 },
    millActive: { flour: true, bread: false },
    millProgress: { flour: 0, bread: 0 },
    defeatedBosses: [],
    upgrades: {
      scythe_damage: 0,
      water_power: 0,
      harvest_yield: 0,
      giant_chance: 0,
      water_splash: 0,
      blade_temper: 0,
      orchard_harvest: 0,
    },
    prestigeUpgrades: {
      extra_plot: 0,
      prestige_combo: 0,
      prestige_damage: 0,
      prestige_water: 0,
      prestige_xp: 0,
      prestige_giant: 0,
      prestige_splash: 0,
    },
    shopUpgrades: {
      shop_damage: 0,
      shop_water: 0,
      shop_capacity: 0,
    },
    millUpgrades: {
      mill_crit: 0,
      mill_crit_dmg: 0,
      mill_speed: 0,
    },
    plots: [],
    settings: {
      soundEnabled: true,
      reducedMotion: false,
    },
    lastSavedAt: Date.now(),
  };

  state.plots = populateWavePlots(state, 1, rng, true);
  return state;
}

export function goToWave(
  state: GameState,
  targetWave: number,
  rng: () => number = Math.random,
): boolean {
  const clamped = Math.max(1, Math.min(state.maxWaveUnlocked, Math.floor(targetWave)));
  if (clamped === state.currentWave) return false;

  if (clamped < state.currentWave) {
    state.autoAdvanceWave = false;
  } else if (clamped === state.maxWaveUnlocked) {
    state.autoAdvanceWave = true;
  }

  state.currentWave = clamped;
  state.plots = populateWavePlots(state, clamped, rng, false);
  return true;
}

export function toggleAutoAdvanceWave(state: GameState): void {
  state.autoAdvanceWave = !state.autoAdvanceWave;
}

function advanceGrowth(
  state: GameState,
  plot: PlotState,
  amount: number,
  fromPlayerWater: boolean,
  events: FieldEvent[],
  rng: () => number,
  splashDepth = 0,
): void {
  if (!plot.unlocked || plot.stage !== 'growing') return;
  plot.growth = Math.min(plot.maxGrowth, plot.growth + amount);

  if (plot.growth >= plot.maxGrowth) {
    plot.stage = 'mature';
    plot.growth = plot.maxGrowth;

    const giantChance = getGiantChance(state);
    const isGiant = giantChance > 0 && rng() < giantChance;
    plot.giant = isGiant;
    if (isGiant) {
      plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
      plot.hp = plot.maxHp;
    }

    state.bloomCombo += 1;
    state.bloomComboTimer = BLOOM_COMBO_WINDOW_SECONDS;

    const splashedNeighbors: number[] = [];
    const splashFrac = getBloomSplashFraction(state);
    if (splashFrac > 0 && (fromPlayerWater || plot.wetness > 0.25) && splashDepth < 2) {
      for (const nIdx of getOrthogonalNeighbors(plot.index)) {
        const neighbor = state.plots[nIdx];
        if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
        neighbor.wetness = Math.min(1, neighbor.wetness + 0.65);
        splashedNeighbors.push(nIdx);
        advanceGrowth(
          state,
          neighbor,
          neighbor.maxGrowth * splashFrac,
          false,
          events,
          rng,
          splashDepth + 1,
        );
      }
    }

    events.push({
      kind: 'bloom',
      tileIndex: plot.index,
      crop: plot.crop,
      giant: isGiant,
      combo: state.bloomCombo,
      splashedNeighbors,
    });
  }
}

export function waterPlot(
  state: GameState,
  tileIndex: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'growing') return false;

  plot.wetness = 1;
  events.push({
    kind: 'water',
    tileIndex,
    splash: false,
    combo: state.bloomCombo,
    source,
  });

  const surge = getWaterSurge(state);
  advanceGrowth(state, plot, surge, true, events, rng, 0);

  const splashRatio = getWaterSplashRatio(state);
  if (splashRatio > 0) {
    const splashPower = surge * splashRatio;
    for (const nIdx of getOrthogonalNeighbors(tileIndex)) {
      const neighbor = state.plots[nIdx];
      if (!neighbor || !neighbor.unlocked || neighbor.stage !== 'growing') continue;
      neighbor.wetness = Math.min(1, neighbor.wetness + 0.5);
      events.push({
        kind: 'water',
        tileIndex: nIdx,
        splash: true,
        combo: state.bloomCombo,
        source,
      });
      advanceGrowth(state, neighbor, splashPower, false, events, rng, 1);
    }
  }

  return true;
}

function grantRunXp(state: GameState, amount: number, events: FieldEvent[]): void {
  if (amount <= 0) return;
  state.runXp += amount;
  let need = getXpForNextLevel(state.runLevel);
  while (state.runXp >= need) {
    state.runXp -= need;
    state.runLevel += 1;
    events.push({ kind: 'level_up', level: state.runLevel });
    need = getXpForNextLevel(state.runLevel);
  }
}

export function strikePlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked || plot.stage !== 'mature') return false;

  const mag = Math.hypot(dx, dy);
  const ndx = mag > 0.001 ? dx / mag : 1;
  const ndy = mag > 0.001 ? dy / mag : 0;

  const { damage, crit } = rollScytheStrike(state, rng, source);

  plot.hp = Math.max(0, Number((plot.hp - damage).toFixed(2)));
  const hpRatio = plot.maxHp > 0 ? plot.hp / plot.maxHp : 0;

  events.push({
    kind: 'hit',
    tileIndex,
    crop: plot.crop,
    giant: plot.giant,
    damage,
    crit,
    dx: ndx,
    dy: ndy,
    hpRatio,
    combo: Math.max(1, state.harvestCombo),
    source,
  });

  if (plot.hp <= 0) {
    let activeComboForYield = 1;
    if (source === 'player') {
      if (isHarvestComboUnlocked(state)) {
        if (
          state.lastReapedTile !== null &&
          state.lastReapedTile !== tileIndex &&
          state.harvestComboTimer > 0
        ) {
          state.harvestCombo += 1;
        } else {
          state.harvestCombo = 1;
        }
        state.lastReapedTile = tileIndex;
        const comboWindowMult = isItemActive(state, 'royal_nectar')
          ? (ACTIVE_ITEMS.royal_nectar.comboWindowMultiplier ?? 1)
          : 1;
        state.harvestComboTimer = HARVEST_COMBO_WINDOW_SECONDS * comboWindowMult;
        if (state.harvestCombo > state.bestCombo) {
          state.bestCombo = state.harvestCombo;
        }
        activeComboForYield = state.harvestCombo;
      } else {
        state.harvestCombo = 0;
        state.harvestComboTimer = 0;
        state.lastReapedTile = null;
      }
    }

    const wasGiant = plot.giant;
    const rawAmount = getExpectedHarvestYield(state, plot.crop, activeComboForYield, wasGiant);
    const whole = Math.floor(rawAmount);
    const frac = rawAmount - whole;
    const amount = Math.max(1, whole + (frac > 0 && rng() < frac ? 1 : 0));

    state.crops[plot.crop] += amount;
    state.runCropsHarvested[plot.crop] += amount;
    state.totalCrops[plot.crop] += amount;
    state.totalReaped += 1;

    const xpGained = getHarvestXp(state, plot.crop, wasGiant);
    grantRunXp(state, xpGained, events);

    plot.stage = 'stubble';
    plot.giant = false;
    plot.stubbleTimer = STUBBLE_DURATION_SECONDS;

    events.push({
      kind: 'reap',
      tileIndex,
      crop: plot.crop,
      giant: wasGiant,
      amount,
      xpGained,
      crit,
      dx: ndx,
      dy: ndy,
      combo: source === 'player' ? state.harvestCombo : 1,
      source,
    });

    if (
      state.currentWave === state.maxWaveUnlocked &&
      state.maxWaveUnlocked < MAX_WAVE_ZONE_1
    ) {
      const wCfg = getWaveConfig(state.maxWaveUnlocked);
      state.waveProgress += 1;
      if (wCfg.quota > 0 && state.waveProgress >= wCfg.quota) {
        state.waveProgress = 0;
        state.maxWaveUnlocked = Math.min(MAX_WAVE_ZONE_1, state.maxWaveUnlocked + 1);
        events.push({ kind: 'wave_unlock', wave: state.maxWaveUnlocked });
        maybeSpawnButterfly(state, events, rng);

        if (state.autoAdvanceWave) {
          state.currentWave = state.maxWaveUnlocked;
          state.plots = populateWavePlots(state, state.currentWave, rng, false);
        }
      }
    }
  }

  return true;
}

export function interactPlot(
  state: GameState,
  tileIndex: number,
  dx = 1,
  dy = 0,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  source: ActionSource = 'player',
): boolean {
  const plot = state.plots[tileIndex];
  if (!plot || !plot.unlocked) return false;
  if (plot.stage === 'growing') {
    return waterPlot(state, tileIndex, events, rng, source);
  }
  if (plot.stage === 'mature') {
    return strikePlot(state, tileIndex, dx, dy, events, rng, source);
  }
  return false;
}

/**
 * Picks the smartest unlocked mature plot for the Reaper Bee (scythe-only; never waters):
 * 1. Stick to the current target if it is still a mature crop (finishes reaping cleanly).
 * 2. Otherwise pick the mature crop with the lowest remaining HP.
 * 3. Returns null when no mature crops are ready (waits for natural growth or watering).
 */
export function pickBeeTarget(state: GameState): number | null {
  if (state.beeTargetTile !== null) {
    const cur = state.plots[state.beeTargetTile];
    if (cur && cur.unlocked && cur.stage === 'mature' && cur.hp > 0) {
      return cur.index;
    }
  }

  let bestMature: PlotState | null = null;

  for (const plot of state.plots) {
    if (!plot.unlocked || plot.stage !== 'mature') continue;
    if (
      !bestMature ||
      plot.hp < bestMature.hp ||
      (plot.hp === bestMature.hp && plot.index < bestMature.index)
    ) {
      bestMature = plot;
    }
  }

  return bestMature ? bestMature.index : null;
}

function stepBeeCompanion(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const interval = getBeeActionInterval(state);
  if (interval === null) {
    state.beeTargetTile = null;
    state.beeTimer = 0;
    return;
  }

  state.beeTargetTile = pickBeeTarget(state);
  state.beeTimer += dt;

  let guard = 0;
  while (state.beeTimer >= interval && guard < 8) {
    guard += 1;
    const target = pickBeeTarget(state);
    state.beeTargetTile = target;
    if (target === null) {
      state.beeTimer = interval * 0.85;
      break;
    }
    const plot = state.plots[target];
    if (!plot || plot.stage !== 'mature') {
      state.beeTimer = interval * 0.85;
      break;
    }
    state.beeTimer -= interval;
    events.push({ kind: 'bee_act', tileIndex: target, mode: 'scythe' });
    strikePlot(state, target, 1, -0.35, events, rng, 'bee');
    grantBeeXp(state, 'reaper', 1, events);
    state.beeTargetTile = pickBeeTarget(state);
  }
}

export function advancePearlTimer(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
): number {
  if (dt <= 0 || !isShopUnlocked(state)) return 0;
  const maxCharges = getMaxPearlCharges(state);
  if (state.pearlCharges >= maxCharges) {
    state.pearlTimer = 0;
    return 0;
  }

  state.pearlTimer += dt;
  let generated = 0;
  while (state.pearlTimer >= PEARL_INTERVAL_SECONDS && state.pearlCharges < maxCharges) {
    state.pearlTimer -= PEARL_INTERVAL_SECONDS;
    state.pearlCharges += 1;
    generated += 1;
  }
  if (state.pearlCharges >= maxCharges) {
    state.pearlTimer = 0;
  }
  if (generated > 0) {
    events.push({ kind: 'pearl_ready', charges: state.pearlCharges });
  }
  return generated;
}

export function getPearlSecondsUntilNext(state: GameState): number {
  if (!isShopUnlocked(state)) return PEARL_INTERVAL_SECONDS;
  if (state.pearlCharges >= getMaxPearlCharges(state)) return 0;
  return Math.max(0, Math.ceil(PEARL_INTERVAL_SECONDS - state.pearlTimer));
}

export function getPearlProgressFraction(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  if (state.pearlCharges >= getMaxPearlCharges(state)) return 1;
  return Math.max(0, Math.min(1, state.pearlTimer / PEARL_INTERVAL_SECONDS));
}

export function getPearlTubeFillFraction(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  const maxCharges = getMaxPearlCharges(state);
  if (state.pearlCharges >= maxCharges) return 1;
  const partial = Math.max(0, Math.min(1, state.pearlTimer / PEARL_INTERVAL_SECONDS));
  return Math.max(0, Math.min(1, (state.pearlCharges + partial) / maxCharges));
}

export function getClaimablePearls(state: GameState): number {
  if (!isShopUnlocked(state)) return 0;
  return Math.max(0, state.pearlCharges) * PEARL_AMOUNT_PER_CHARGE;
}

export function claimPearls(state: GameState, events: FieldEvent[] = []): number {
  if (!isShopUnlocked(state)) return 0;
  const amount = getClaimablePearls(state);
  if (amount <= 0) return 0;
  state.pearlCharges = 0;
  state.pearls += amount;
  state.totalPearls += amount;
  events.push({ kind: 'pearl_claim', amount });
  return amount;
}

function stepPlotsAndBee(
  state: GameState,
  dt: number,
  events: FieldEvent[],
  rng: () => number,
): void {
  const wetMult = getWetGrowthMultiplier(state);
  const allUnlockedCleared = state.plots.every((p) => !p.unlocked || p.stage === 'stubble');

  if (allUnlockedCleared) {
    let minTimer = Infinity;
    for (const plot of state.plots) {
      if (!plot.unlocked) continue;
      if (plot.wetness > 0) {
        plot.wetness = Math.max(0, plot.wetness - dt * WETNESS_DECAY_PER_SECOND);
      }
      plot.stubbleTimer = Math.max(0, plot.stubbleTimer - dt);
      if (plot.stubbleTimer < minTimer) minTimer = plot.stubbleTimer;
    }

    if (minTimer <= 0) {
      for (const plot of state.plots) {
        if (!plot.unlocked) continue;
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, 0.04);
        fresh.wetness = plot.wetness * 0.6;
        Object.assign(plot, fresh);
        events.push({ kind: 'replant', tileIndex: plot.index });
      }
    }
  } else {
    for (const plot of state.plots) {
      if (!plot.unlocked) continue;

      if (plot.wetness > 0) {
        plot.wetness = Math.max(0, plot.wetness - dt * WETNESS_DECAY_PER_SECOND);
      }

      if (plot.stage === 'stubble') {
        // Stay cleared until every unlocked plot on the field has been harvested!
        continue;
      }

      if (plot.stage === 'growing') {
        const wetFactor = 1 + plot.wetness * (wetMult - 1);
        const hourglassMult = isItemActive(state, 'sun_hourglass')
          ? (ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1)
          : 1;
        advanceGrowth(state, plot, dt * wetFactor * hourglassMult, false, events, rng, 0);
      }
    }
  }

  stepBeeCompanion(state, dt, events, rng);
  stepMillCrafting(state, dt, events);
  stepButterfly(state, dt);
}

export function stepSimulation(
  state: GameState,
  dt: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): FieldEvent[] {
  if (dt <= 0) return events;

  advancePearlTimer(state, dt, events);
  advanceActiveItems(state, dt, events, true);

  if (state.harvestComboTimer > 0) {
    state.harvestComboTimer = Math.max(0, state.harvestComboTimer - dt);
    if (state.harvestComboTimer <= 0) {
      state.harvestCombo = 0;
      state.lastReapedTile = null;
    }
  }
  if (state.bloomComboTimer > 0) {
    state.bloomComboTimer = Math.max(0, state.bloomComboTimer - dt);
    if (state.bloomComboTimer <= 0) state.bloomCombo = 0;
  }

  stepPlotsAndBee(state, dt, events, rng);

  return events;
}

export function isBenchUpgradeUnlocked(state: GameState, id: UpgradeId): boolean {
  const cfg = UPGRADES[id];
  if (cfg.requiresMarket && !isMarketUnlocked(state)) return false;
  return state.runLevel >= cfg.minRunLevel;
}

export function getUpgradeCost(state: GameState, id: UpgradeId): UpgradeCost | null {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyUpgrade(state: GameState, id: UpgradeId): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  if (cost === null) return false;
  const goldNeed = cost.gold ?? 0;
  return state.crops[cost.crop] >= cost.amount && state.gold >= goldNeed;
}

export function buyUpgrade(
  state: GameState,
  id: UpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!isBenchUpgradeUnlocked(state, id)) return false;
  const cost = getUpgradeCost(state, id);
  if (cost === null) return false;
  const goldNeed = cost.gold ?? 0;
  if (state.crops[cost.crop] < cost.amount || state.gold < goldNeed) return false;

  state.crops[cost.crop] -= cost.amount;
  state.gold -= goldNeed;
  state.upgrades[id] += 1;
  events.push({ kind: 'upgrade', id, level: state.upgrades[id] });
  return true;
}

export interface BulkBenchQuote {
  crop: CropId;
  count: number; // levels to buy (>= 1 unless maxed)
  totalCost: number;
  totalGoldCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getBenchBulkQuote(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
): BulkBenchQuote {
  const cfg = UPGRADES[id];
  const lvl = state.upgrades[id];
  const remaining = cfg.maxLevel - lvl;
  const baseCrop: CropId = cfg.costs[0]?.crop ?? 'wheat';
  if (remaining <= 0) {
    return {
      crop: baseCrop,
      count: 0,
      totalCost: 0,
      totalGoldCost: 0,
      canAfford: false,
      maxed: true,
    };
  }

  const unlocked = isBenchUpgradeUnlocked(state, id);
  const availableCrop = state.crops[baseCrop];
  const availableGold = state.gold;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    let totalGoldCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const next = cfg.costs[lvl + count];
      const nextGold = next.gold ?? 0;
      if (totalCost + next.amount > availableCrop || totalGoldCost + nextGold > availableGold) {
        break;
      }
      totalCost += next.amount;
      totalGoldCost += nextGold;
      count += 1;
    }
    if (count === 0) {
      return {
        crop: baseCrop,
        count: 1,
        totalCost: cfg.costs[lvl].amount,
        totalGoldCost: cfg.costs[lvl].gold ?? 0,
        canAfford: false,
        maxed: false,
      };
    }
    return { crop: baseCrop, count, totalCost, totalGoldCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  let totalGoldCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i].amount;
    totalGoldCost += cfg.costs[lvl + i].gold ?? 0;
  }
  return {
    crop: baseCrop,
    count: targetCount,
    totalCost,
    totalGoldCost,
    canAfford: unlocked && availableCrop >= totalCost && availableGold >= totalGoldCost,
    maxed: false,
  };
}

export function buyUpgradeBulk(
  state: GameState,
  id: UpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getBenchBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

export function getPrestigeUpgradeCost(state: GameState, id: PrestigeUpgradeId): number | null {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyPrestigeUpgrade(state: GameState, id: PrestigeUpgradeId): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  return cost !== null && state.amber >= cost;
}

export function buyPrestigeUpgrade(
  state: GameState,
  id: PrestigeUpgradeId,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  if (cost === null || state.amber < cost) return false;

  state.amber -= cost;
  state.prestigeUpgrades[id] += 1;
  events.push({ kind: 'prestige_upgrade', id, level: state.prestigeUpgrades[id] });

  if (id === 'extra_plot') {
    const nextSet = getUnlockedSet(state.prestigeUpgrades.extra_plot);
    const newlyUnlocked: number[] = [];
    for (const plot of state.plots) {
      if (!plot.unlocked && nextSet.has(plot.index)) {
        const crop = rollWaveCrop(state.currentWave, rng);
        Object.assign(plot, createPlotForWave(plot.index, true, state.currentWave, crop, 0.7));
        newlyUnlocked.push(plot.index);
      }
    }
    if (newlyUnlocked.length > 0) {
      events.push({ kind: 'unlock_plots', indices: newlyUnlocked });
    }
  }

  return true;
}

export interface BulkPrestigeQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getPrestigeBulkQuote(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
): BulkPrestigeQuote {
  const cfg = PRESTIGE_UPGRADES[id];
  const lvl = state.prestigeUpgrades[id];
  const remaining = cfg.maxLevel - lvl;
  if (remaining <= 0) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isPrestigeUpgradeUnlocked(state, id);
  const available = state.amber;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const nextCost = cfg.costs[lvl + count];
      if (totalCost + nextCost > available) break;
      totalCost += nextCost;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return {
    count: targetCount,
    totalCost,
    canAfford: unlocked && available >= totalCost,
    maxed: false,
  };
}

export function buyPrestigeUpgradeBulk(
  state: GameState,
  id: PrestigeUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  const quote = getPrestigeBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyPrestigeUpgrade(state, id, events, rng)) break;
    bought += 1;
  }
  return bought;
}

function applyNaturalPlotGrowth(
  state: GameState,
  durationSeconds: number,
  rng: () => number,
): number {
  let newlyBloomed = 0;
  const allUnlockedCleared = state.plots.every((p) => !p.unlocked || p.stage === 'stubble');

  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    let remaining = durationSeconds;

    if (plot.stage === 'stubble') {
      if (!allUnlockedCleared) continue;
      if (remaining >= plot.stubbleTimer) {
        remaining -= plot.stubbleTimer;
        const nextCrop = rollWaveCrop(state.currentWave, rng);
        const fresh = createPlotForWave(plot.index, true, state.currentWave, nextCrop, 0.04);
        Object.assign(plot, fresh);
      } else {
        plot.stubbleTimer -= remaining;
        remaining = 0;
      }
    }

    if (plot.wetness > 0) {
      plot.wetness = Math.max(0, plot.wetness - durationSeconds * WETNESS_DECAY_PER_SECOND);
    }

    if (plot.stage === 'growing' && remaining > 0) {
      plot.growth = Math.min(plot.maxGrowth, plot.growth + remaining);
      if (plot.growth >= plot.maxGrowth) {
        plot.stage = 'mature';
        plot.growth = plot.maxGrowth;
        const giantChance = getGiantChance(state);
        const isGiant = giantChance > 0 && rng() < giantChance;
        plot.giant = isGiant;
        if (isGiant) {
          plot.maxHp = Math.max(1, Math.round(plot.maxHp * GIANT_HP_MULTIPLIER));
          plot.hp = plot.maxHp;
        }
        newlyBloomed += 1;
      }
    }
  }

  return newlyBloomed;
}

/**
 * Light offline natural growth upon returning to the game (no auto-harvesting):
 * Finishes stubble replants and grows crops naturally up to maturity so your field
 * greets you freshly bloomed and ready to reap!
 */
export function applyOfflineNaturalGrowth(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): number {
  const clamped = Math.max(0, Math.min(3600, elapsedSeconds));
  if (clamped < 1) return 0;

  advancePearlTimer(state, clamped);
  advanceActiveItems(state, clamped, [], true);

  return applyNaturalPlotGrowth(state, clamped, rng);
}

function computeXpDelta(
  startLevel: number,
  startXp: number,
  endLevel: number,
  endXp: number,
): number {
  let total = endXp - startXp;
  for (let lvl = startLevel; lvl < endLevel; lvl++) {
    total += getXpForNextLevel(lvl);
  }
  return Math.max(0, Math.round(total));
}

const OFFLINE_EXACT_BUDGET_SECONDS = 1800; // 30 min exact 1s simulation
const OFFLINE_SAMPLE_WINDOW_SECONDS = 120; // 2 min wave sample for long absences

/**
 * Full Offline Mode simulation:
 * - Unlocks as soon as the player unlocks the Dew Vial / Shop (Boss #1).
 * - Triggers once disconnected for at least OFFLINE_MIN_SECONDS (60s), capped at OFFLINE_MAX_SECONDS (8h).
 * - Stacks Dew Pearls up to getMaxPearlCharges(state), recharges Satchel active items,
 *   matures plots naturally, and runs the Bee companion (watering, reaping, XP, waves) if unlocked.
 */
export function simulateOfflineProgress(
  state: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random,
): OfflineSummary | null {
  if (!isOfflineModeUnlocked(state)) return null;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < OFFLINE_MIN_SECONDS) return null;

  const rawElapsed = Math.floor(elapsedSeconds);
  const simulatedSeconds = Math.min(OFFLINE_MAX_SECONDS, rawElapsed);
  const wasCapped = rawElapsed > OFFLINE_MAX_SECONDS;

  const startWheat = state.crops.wheat;
  const startApple = state.crops.apple;
  const startFlour = state.millGoods.flour;
  const startBread = state.millGoods.bread;
  const startReaped = state.totalReaped;
  const startLevel = state.runLevel;
  const startXp = state.runXp;
  const startWave = state.maxWaveUnlocked;
  const maxPearlCharges = getMaxPearlCharges(state);

  // Active-only combos naturally expire after 1+ min away
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;

  // Stack Dew Pearls up to the Dew Vial capacity and decay active item timers
  const pearlsStacked = advancePearlTimer(state, simulatedSeconds);
  advanceActiveItems(state, simulatedSeconds, [], true);

  const beeActive = isBeeActive(state);
  let plotsBloomed = 0;

  if (!beeActive) {
    plotsBloomed = applyNaturalPlotGrowth(state, simulatedSeconds, rng);
    stepMillCrafting(state, simulatedSeconds);
  } else {
    const scratch: FieldEvent[] = [];
    const exactSec = Math.min(simulatedSeconds, OFFLINE_EXACT_BUDGET_SECONDS);
    for (let t = 0; t < exactSec; t++) {
      scratch.length = 0;
      stepPlotsAndBee(state, 1, scratch, rng);
    }

    let remaining = simulatedSeconds - exactSec;
    let guard = 0;
    while (remaining > 0 && guard < 30) {
      guard += 1;
      const sampleSec = Math.min(remaining, OFFLINE_SAMPLE_WINDOW_SECONDS);
      const waveBefore = state.currentWave;
      const maxWaveBefore = state.maxWaveUnlocked;
      const reapedBefore = state.totalReaped;
      const wheatBefore = state.crops.wheat;
      const appleBefore = state.crops.apple;
      const lvlBefore = state.runLevel;
      const xpBefore = state.runXp;

      for (let t = 0; t < sampleSec; t++) {
        scratch.length = 0;
        stepPlotsAndBee(state, 1, scratch, rng);
      }
      remaining -= sampleSec;
      if (remaining <= 0) break;

      if (state.currentWave !== waveBefore || state.maxWaveUnlocked !== maxWaveBefore) {
        continue;
      }

      const sampleReaped = state.totalReaped - reapedBefore;
      const sampleWheat = state.crops.wheat - wheatBefore;
      const sampleApple = state.crops.apple - appleBefore;
      const sampleXp = computeXpDelta(lvlBefore, xpBefore, state.runLevel, state.runXp);

      let reapsPerSec: number;
      let wheatPerReap: number;
      let applePerReap: number;
      let xpPerReap: number;

      if (sampleReaped > 0) {
        reapsPerSec = sampleReaped / sampleSec;
        wheatPerReap = sampleWheat / sampleReaped;
        applePerReap = sampleApple / sampleReaped;
        xpPerReap = sampleXp / sampleReaped;
      } else {
        const wCfg = getWaveConfig(state.currentWave);
        const appleFrac = wCfg.appleChance;
        const wheatFrac = 1 - appleFrac;
        const giantChance = getGiantChance(state);
        const giantHpFactor = 1 + giantChance * (GIANT_HP_MULTIPLIER - 1);
        const avgHp =
          wCfg.baseHp * (wheatFrac + appleFrac * CROPS.apple.hpMultiplier) * giantHpFactor;
        const avgGrowth =
          wheatFrac * CROPS.wheat.growthSeconds + appleFrac * CROPS.apple.growthSeconds;
        const beeDmg = Math.max(0.1, getBeeDamage(state));
        const beeInt = getBeeActionInterval(state) ?? BEE_BASE_INTERVAL_SECONDS;
        const hitsNeeded = Math.ceil(avgHp / beeDmg);
        const cycleSec = Math.max(
          avgGrowth / Math.max(1, getUnlockedPlotCount(state)),
          hitsNeeded * beeInt + STUBBLE_DURATION_SECONDS,
        );
        reapsPerSec = 1 / Math.max(1, cycleSec);
        const giantYieldFactor = 1 + giantChance * (GIANT_YIELD_MULTIPLIER - 1);
        wheatPerReap =
          wheatFrac * getExpectedHarvestYield(state, 'wheat', 1, false) * giantYieldFactor;
        applePerReap =
          appleFrac * getExpectedHarvestYield(state, 'apple', 1, false) * giantYieldFactor;
        const giantXpFactor = 1 + giantChance * (GIANT_XP_MULTIPLIER - 1);
        xpPerReap =
          (wheatFrac * getHarvestXp(state, 'wheat', false) +
            appleFrac * getHarvestXp(state, 'apple', false)) *
          giantXpFactor;
      }

      const canAdvance =
        state.currentWave === state.maxWaveUnlocked &&
        state.maxWaveUnlocked < MAX_WAVE_ZONE_1 &&
        state.autoAdvanceWave;

      let reapsToApply = 0;
      let willUnlockNextWave = false;

      if (canAdvance) {
        const wCfg = getWaveConfig(state.maxWaveUnlocked);
        const reapsNeeded = Math.max(1, wCfg.quota - state.waveProgress);
        const secsNeeded = reapsNeeded / Math.max(1e-6, reapsPerSec);
        if (secsNeeded <= remaining) {
          reapsToApply = reapsNeeded;
          remaining -= secsNeeded;
          willUnlockNextWave = true;
        } else {
          reapsToApply = Math.floor(remaining * reapsPerSec);
          remaining = 0;
        }
      } else {
        reapsToApply = Math.floor(remaining * reapsPerSec);
        remaining = 0;
      }

      if (reapsToApply > 0) {
        const addWheat = Math.round(reapsToApply * wheatPerReap);
        const addApple = Math.round(reapsToApply * applePerReap);
        const addXp = Math.round(reapsToApply * xpPerReap);

        state.crops.wheat += addWheat;
        state.runCropsHarvested.wheat += addWheat;
        state.totalCrops.wheat += addWheat;

        state.crops.apple += addApple;
        state.runCropsHarvested.apple += addApple;
        state.totalCrops.apple += addApple;

        state.totalReaped += reapsToApply;
        scratch.length = 0;
        grantRunXp(state, addXp, scratch);
        if (reapsPerSec > 0) {
          const batchSec = reapsToApply / reapsPerSec;
          stepMillCrafting(state, batchSec);
          const beeInt = getBeeActionInterval(state);
          if (beeInt && beeInt > 0) {
            grantBeeXp(state, 'reaper', Math.floor(batchSec / beeInt));
          }
        }

        if (willUnlockNextWave) {
          state.waveProgress = 0;
          state.maxWaveUnlocked = Math.min(MAX_WAVE_ZONE_1, state.maxWaveUnlocked + 1);
          state.currentWave = state.maxWaveUnlocked;
          state.plots = populateWavePlots(state, state.currentWave, rng, false);
        } else if (
          state.currentWave === state.maxWaveUnlocked &&
          state.maxWaveUnlocked < MAX_WAVE_ZONE_1
        ) {
          const wCfg = getWaveConfig(state.maxWaveUnlocked);
          state.waveProgress += reapsToApply;
          if (wCfg.quota > 0 && state.waveProgress >= wCfg.quota) {
            state.waveProgress = 0;
            state.maxWaveUnlocked = Math.min(MAX_WAVE_ZONE_1, state.maxWaveUnlocked + 1);
            if (state.autoAdvanceWave) {
              state.currentWave = state.maxWaveUnlocked;
              state.plots = populateWavePlots(state, state.currentWave, rng, false);
            }
          }
        }
      }
    }
  }

  return {
    elapsedSeconds: rawElapsed,
    simulatedSeconds,
    wasCapped,
    cropsGained: {
      wheat: Math.max(0, state.crops.wheat - startWheat),
      apple: Math.max(0, state.crops.apple - startApple),
    },
    reapedCount: Math.max(0, state.totalReaped - startReaped),
    xpGained: computeXpDelta(startLevel, startXp, state.runLevel, state.runXp),
    levelsGained: Math.max(0, state.runLevel - startLevel),
    startLevel,
    endLevel: state.runLevel,
    startWave,
    endWave: state.maxWaveUnlocked,
    wavesUnlocked: Math.max(0, state.maxWaveUnlocked - startWave),
    pearlsStacked,
    pearlChargesAfter: state.pearlCharges,
    maxPearlCharges,
    millGoodsCrafted: {
      flour: Math.max(0, state.millGoods.flour - startFlour),
      bread: Math.max(0, state.millGoods.bread - startBread),
    },
    plotsBloomed,
    beeActive,
  };
}

export function recordBossVictory(
  state: GameState,
  bossId: BossId,
  events: FieldEvent[] = [],
  _rng: () => number = Math.random,
): boolean {
  if (!isBossUnlocked(state, bossId)) return false;
  if (state.defeatedBosses.includes(bossId)) return false;
  state.defeatedBosses.push(bossId);
  if (bossId === 'amber_marmot') {
    // Unlock the Dew Chalice with 1 Pearl ready to harvest right away!
    state.pearlCharges = Math.max(1, state.pearlCharges);
    state.pearlTimer = 0;
  } else if (bossId === 'copper_fox') {
    // Unlock the Satchel with the starter pack recovered from the Copper Fox!
    for (const id of ACTIVE_ITEM_ORDER) {
      const bonus = SATCHEL_STARTER_PACK[id] ?? 0;
      if (bonus > 0) {
        state.itemStock[id] = getItemStock(state, id) + bonus;
      }
    }
  } else if (bossId === 'golden_crow') {
    // Unlock the Hive with the Reaper Bee automatically deployed!
    state.bees.reaper.unlocked = true;
    state.bees.reaper.deployed = true;
  } else if (bossId === 'granary_rat_king') {
    // Unlock the Mill with Flour stone active so milling starts right away!
    state.millActive.flour = true;
  }
  events.push({ kind: 'boss_defeat', bossId });
  return true;
}

/**
 * Executes a Prestige reset:
 * - Awards pending Amber (already accumulating since Wave 1)
 * - Resets Run Level & XP to 1, Bench upgrades to 0, Crops to 0, Wave to 1
 * - Keeps Amber, Prestige upgrades (including permanent field plots!), and defeated Bosses
 */
export function performPrestige(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  if (!canPrestige(state)) return 0;
  const earned = getPendingAmber(state);
  if (earned <= 0) return 0;

  state.amber += earned;
  state.totalAmber += earned;
  state.prestigeCount += 1;

  state.currentWave = 1;
  state.maxWaveUnlocked = 1;
  state.waveProgress = 0;
  state.autoAdvanceWave = true;
  state.crops = { wheat: 0, apple: 0 };
  state.runCropsHarvested = { wheat: 0, apple: 0 };
  state.gold = 0;
  state.runLevel = 1;
  state.runXp = 0;
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;
  state.beeTimer = 0;
  state.beeTargetTile = null;
  state.butterfly = null;
  state.contractsCompletedRun = 0;
  // Reset crafted Mill goods & progress on Prestige, while keeping permanent millUpgrades!
  state.millGoods = { flour: 0, bread: 0 };
  state.millProgress = { flour: 0, bread: 0 };

  for (const id of UPGRADE_ORDER) {
    state.upgrades[id] = 0;
  }

  if (isMarketUnlocked(state)) {
    state.marketContracts = [];
    ensureMarketContracts(state, rng);
  }

  state.plots = populateWavePlots(state, 1, rng, true);
  events.push({ kind: 'prestige', amberEarned: earned, prestigeCount: state.prestigeCount });
  return earned;
}

export function hasAnyUpgradeAffordable(state: GameState): boolean {
  return UPGRADE_ORDER.some((id) => canBuyUpgrade(state, id));
}

export function hasAnyPrestigeAction(state: GameState): boolean {
  if (!isPrestigeUnlocked(state)) return false;
  return (
    canPrestige(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}

export function getShopUpgradeCost(state: GameState, id: ShopUpgradeId): number | null {
  const cfg = SHOP_UPGRADES[id];
  const lvl = state.shopUpgrades[id];
  if (lvl >= cfg.maxLevel) return null;
  return cfg.costs[lvl] ?? null;
}

export function canBuyShopUpgrade(state: GameState, id: ShopUpgradeId): boolean {
  if (!isShopUpgradeUnlocked(state, id)) return false;
  const cost = getShopUpgradeCost(state, id);
  return cost !== null && state.pearls >= cost;
}

export function buyShopUpgrade(
  state: GameState,
  id: ShopUpgradeId,
  events: FieldEvent[] = [],
): boolean {
  if (!isShopUpgradeUnlocked(state, id)) return false;
  const cost = getShopUpgradeCost(state, id);
  if (cost === null || state.pearls < cost) return false;
  state.pearls -= cost;
  state.shopUpgrades[id] += 1;
  events.push({ kind: 'shop_upgrade', id, level: state.shopUpgrades[id] });
  return true;
}

export interface BulkShopQuote {
  count: number;
  totalCost: number;
  canAfford: boolean;
  maxed: boolean;
}

export function getShopBulkQuote(
  state: GameState,
  id: ShopUpgradeId,
  mode: BuyMode,
): BulkShopQuote {
  const cfg = SHOP_UPGRADES[id];
  const lvl = state.shopUpgrades[id];
  const remaining = cfg.maxLevel - lvl;
  if (remaining <= 0) {
    return { count: 0, totalCost: 0, canAfford: false, maxed: true };
  }

  const unlocked = isShopUpgradeUnlocked(state, id);
  const available = state.pearls;

  if (mode === 'max') {
    let count = 0;
    let totalCost = 0;
    while (lvl + count < cfg.maxLevel) {
      const nextCost = cfg.costs[lvl + count];
      if (totalCost + nextCost > available) break;
      totalCost += nextCost;
      count += 1;
    }
    if (count === 0) {
      return { count: 1, totalCost: cfg.costs[lvl], canAfford: false, maxed: false };
    }
    return { count, totalCost, canAfford: unlocked, maxed: false };
  }

  const targetCount = Math.min(remaining, mode === '5' ? 5 : 1);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += cfg.costs[lvl + i];
  }
  return {
    count: targetCount,
    totalCost,
    canAfford: unlocked && available >= totalCost,
    maxed: false,
  };
}

export function buyShopUpgradeBulk(
  state: GameState,
  id: ShopUpgradeId,
  mode: BuyMode,
  events: FieldEvent[] = [],
): number {
  const quote = getShopBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyShopUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

export function hasAnyShopAction(state: GameState): boolean {
  if (!isShopUnlocked(state)) return false;
  return (
    getClaimablePearls(state) > 0 ||
    SHOP_UPGRADE_ORDER.some((id) => canBuyShopUpgrade(state, id))
  );
}

export function isBossChallengeRecommended(state: GameState): boolean {
  const active = getActiveBossId(state);
  if (isBossDefeated(state, active)) return false;
  const cfg = BOSSES[active];
  if (active === 'amber_marmot') {
    return state.maxWaveUnlocked >= cfg.recommendedWave || state.runLevel >= 5;
  }
  const dpsNeeded = cfg.maxHp / cfg.durationSeconds + cfg.regenPerSecond;
  return (
    state.maxWaveUnlocked >= cfg.recommendedWave ||
    getEstimatedBossDps(state) >= dpsNeeded * 0.85
  );
}

export function getUpgradeIds(): readonly UpgradeId[] {
  return UPGRADE_ORDER;
}
