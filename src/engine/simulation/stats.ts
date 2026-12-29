/** Read-only formulas: scythe, water, giant, yield, XP, combo and crit. */
import {
  ACTIVE_ITEMS,
  APPLE_CRIT_CHANCE_STEP,
  APPLE_CRIT_DAMAGE_STEP,
  APPLE_XP_STEP_PCT,
  BASE_WATER_SURGE_SECONDS,
  BOSS_HOLD_STRIKE_MS,
  COMBO_WINDOW_STEP_PCT,
  CROPS,
  DAMP_SOIL_STEP_PCT,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  HARVEST_COMBO_MAX_BONUS,
  HARVEST_COMBO_WINDOW_SECONDS,
  MILL_BEE_SWEEP_STEP,
  MILL_GIANT_YIELD_STEP,
  MILL_GROWTH_STEP_PCT,
  PRESTIGE_SWEEP_STEP_PCT,
  RELENTLESS_HIT_BONUS,
  TRANSITION_CROP_WAVE_YIELD,
  WETNESS_DECAY_PER_SECOND,
  WIDE_CUT_STEP,
  getWaveConfig,
  getWaveCrops,
  getWaveCropShare,
} from '../config';
import type { ActionSource, CropId, GameState } from '../types';
import {
  getBeeActionInterval,
  getBeeDamagePctAtLevel,
  getWatererPowerPctAtLevel,
  isBeeActive,
} from './bees';
import { isItemActive } from './items';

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

export function getPrestigeSweepBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * PRESTIGE_SWEEP_STEP_PCT;
}

export function getScytheSweepRadiusPx(state: GameState, tileSize: number): number {
  const lvl = state.upgrades.scythe_damage;
  const factor = lvl >= 30 ? 0.64 : lvl >= 15 ? 0.54 : 0.44;
  const itemMult = isItemActive(state, 'wide_scythe')
    ? (ACTIVE_ITEMS.wide_scythe.radiusMultiplier ?? 1)
    : 1;
  const prestigeMult = 1 + getPrestigeSweepBonusPct(state.prestigeUpgrades.prestige_sweep) / 100;
  return tileSize * factor * prestigeMult * itemMult;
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

export function getMillGrowthBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_GROWTH_STEP_PCT;
}

/** Speeds up natural growth and watering alike. */
export function getGrowthSpeedMultiplier(state: GameState): number {
  const itemMult = isItemActive(state, 'sun_hourglass')
    ? (ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1)
    : 1;
  return itemMult * (1 + getMillGrowthBonusPct(state.millUpgrades.mill_growth) / 100);
}

export function getWaterSurge(state: GameState): number {
  const benchMult = 1 + getWaterPowerBonusPct(state.upgrades.water_power) / 100;
  const prestigeMult = 1 + getPrestigeWaterBonusPct(state.prestigeUpgrades.prestige_water) / 100;
  const shopMult = 1 + getShopWaterBonusPct(state.shopUpgrades.shop_water) / 100;
  const nectarFallbackMult =
    isItemActive(state, 'royal_nectar') && !isBeeActive(state)
      ? (ACTIVE_ITEMS.royal_nectar.waterFallbackMultiplier ?? 1)
      : 1;
  return (
    BASE_WATER_SURGE_SECONDS *
    benchMult *
    prestigeMult *
    shopMult *
    getGrowthSpeedMultiplier(state) *
    nectarFallbackMult
  );
}

/** Growth given by one gesture of the Waterer Bee. */
export function getWatererSurge(state: GameState): number {
  return (getWaterSurge(state) * getWatererPowerPctAtLevel(state.beeUpgrades.waterer_power)) / 100;
}

export function getDampSoilBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * DAMP_SOIL_STEP_PCT;
}

/** Wetness lost each second: a fully watered soil goes from 1 to 0. */
export function getWetnessDecayPerSecond(state: GameState): number {
  return WETNESS_DECAY_PER_SECOND / (1 + getDampSoilBonusPct(state.upgrades.damp_soil) / 100);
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
 * - Berry (startWave = 20): same pattern, 0.5 on V.18-19 then 1 at V.20
 */
export function getCropWaveBaseYield(crop: CropId, wave: number): number {
  const safeWave = Math.max(1, Math.floor(wave));
  const startWave = CROPS[crop].startWave;
  if (safeWave < startWave) {
    return TRANSITION_CROP_WAVE_YIELD;
  }
  return safeWave - startWave + 1;
}

export function getGiantYieldMultiplierAtLevel(level: number): number {
  return GIANT_YIELD_MULTIPLIER + Math.max(0, Math.floor(level)) * MILL_GIANT_YIELD_STEP;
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
  const giantMult = giant ? getGiantYieldMultiplierAtLevel(state.millUpgrades.mill_giant) : 1;
  return Number((waveBase * benchMult * comboMult * giantMult).toFixed(4));
}

export function getBeeDamage(state: GameState): number {
  const mult = getBeeDamagePctAtLevel(state.beeUpgrades.bee_damage) / 100;
  const raw = getScytheDamage(state) * mult;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

/** Sustained damage of the Reaper Bee, or 0 while it rests. */
export function getBeeDps(state: GameState): number {
  const interval = getBeeActionInterval(state);
  if (interval === null) return 0;
  return Number(((getBeeDamage(state) * getExpectedCritFactor(state)) / interval).toFixed(1));
}

export function getPrestigeXpBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * 10;
}

export function getAppleXpBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * APPLE_XP_STEP_PCT;
}

export function getXpMultiplier(state: GameState): number {
  const prestigeMult = 1 + getPrestigeXpBonusPct(state.prestigeUpgrades.prestige_xp) / 100;
  return prestigeMult * (1 + getAppleXpBonusPct(state.upgrades.apple_xp) / 100);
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

export function getComboYieldMultiplier(combo: number, comboLevel = 0): number {
  const stepPct = getComboStepBonusPctAtLevel(comboLevel);
  if (stepPct <= 0 || combo <= 1) return 1;
  return Number((1 + Math.min(HARVEST_COMBO_MAX_BONUS, (combo - 1) * (stepPct / 100))).toFixed(4));
}

export function getComboWindowBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * COMBO_WINDOW_STEP_PCT;
}

/** Seconds left to reap another plot before the combo resets. */
export function getComboWindowSeconds(state: GameState): number {
  const mult = isItemActive(state, 'royal_nectar')
    ? (ACTIVE_ITEMS.royal_nectar.comboWindowMultiplier ?? 1)
    : 1;
  const benchMult = 1 + getComboWindowBonusPct(state.upgrades.combo_window) / 100;
  return HARVEST_COMBO_WINDOW_SECONDS * benchMult * mult;
}

export function isCurrentWaveTough(state: GameState): boolean {
  const w = getWaveConfig(state.currentWave);
  const mainCrop = getWaveCrops(w.wave).reduce((best, crop) =>
    getWaveCropShare(w.wave, crop) > getWaveCropShare(w.wave, best) ? crop : best,
  );
  const effectiveHp = w.baseHp * CROPS[mainCrop].hpMultiplier;
  return Math.ceil(effectiveHp / getScytheDamage(state)) >= 8;
}

export function getCritChanceAtLevel(level: number): number {
  // 0% -> 25% across 10 levels (+2.5% per level)
  return Number(Math.min(0.25, Math.max(0, Math.floor(level)) * 0.025).toFixed(4));
}

/** Added by the Bench, on top of the Mill. */
export function getAppleCritChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * APPLE_CRIT_CHANCE_STEP).toFixed(4));
}

/** Added by the Bench to the critical multiplier. */
export function getAppleCritDamageAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * APPLE_CRIT_DAMAGE_STEP).toFixed(4));
}

export function getCritChance(state: GameState): number {
  return Number(
    (
      getCritChanceAtLevel(state.millUpgrades.mill_crit) +
      getAppleCritChanceAtLevel(state.upgrades.apple_crit)
    ).toFixed(4),
  );
}

export function getCritMultiplierAtLevel(level: number): number {
  // x2.0 -> x3.5 across 10 levels (+15% per level)
  return Number((2 + Math.max(0, Math.floor(level)) * 0.15).toFixed(2));
}

export function getCritMultiplier(state: GameState): number {
  return Number(
    (
      getCritMultiplierAtLevel(state.millUpgrades.mill_crit_dmg) +
      getAppleCritDamageAtLevel(state.upgrades.apple_crit)
    ).toFixed(4),
  );
}

/** Highest damage bonus that hits on the same target can build up. */
export function getRelentlessMaxBonusAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * RELENTLESS_HIT_BONUS).toFixed(4));
}

/** Damage bonus after `priorHits` hits of the player on the same target. */
export function getRelentlessBonus(state: GameState, priorHits: number): number {
  return Math.min(
    getRelentlessMaxBonusAtLevel(state.upgrades.relentless),
    Math.max(0, priorHits) * RELENTLESS_HIT_BONUS,
  );
}

/** Chance that a player hit also strikes a ripe neighbor. */
export function getWideCutChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * WIDE_CUT_STEP).toFixed(4));
}

/** Chance that a hit of the Reaper Bee also strikes a ripe neighbor. */
export function getBeeSweepChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * MILL_BEE_SWEEP_STEP).toFixed(4));
}

/** Average damage multiplier once critical hits are counted. */
export function getExpectedCritFactor(state: GameState): number {
  return 1 + getCritChance(state) * (getCritMultiplier(state) - 1);
}

/**
 * Estimates average sustained DPS while holding/swiping in the Boss Arena
 * Counts the full Relentless bonus: a fight lasts far longer than the few hits needed to build it up
 * (used by the Boss pre-fight readiness indicator so UI never hardcodes formulas).
 */
export function getEstimatedBossDps(
  state: GameState,
  strikesPerSecond = 1000 / BOSS_HOLD_STRIKE_MS,
): number {
  const relentlessMult = 1 + getRelentlessMaxBonusAtLevel(state.upgrades.relentless);
  return Number(
    (
      getScytheDamage(state) *
      getExpectedCritFactor(state) *
      relentlessMult *
      strikesPerSecond
    ).toFixed(1),
  );
}

/**
 * Shared single-source-of-truth scythe hit roll used by BOTH the Field and the Boss Arena!
 */
export function rollScytheStrike(
  state: GameState,
  rng: () => number = Math.random,
  source: ActionSource = 'player',
  priorHits = 0,
): { damage: number; crit: boolean } {
  const baseDmg =
    source === 'bee'
      ? getBeeDamage(state)
      : getScytheDamage(state) * (1 + getRelentlessBonus(state, priorHits));
  const critChance = getCritChance(state);
  const crit = critChance > 0 && rng() < critChance;
  const rawDmg = crit ? baseDmg * getCritMultiplier(state) : baseDmg;
  const damage = rawDmg < 10 ? Number(rawDmg.toFixed(1)) : Math.round(rawDmg);
  return { damage, crit };
}
