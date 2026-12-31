/** Read-only formulas: scythe, water, giant, yield, XP, combo and crit. */
import {
  APPLE_LEVELS,
  CROP_YIELD_WAVE_STEP,
  FRENZY_BEATEN_WAVE_SHARE,
  WHEAT_YIELD_WAVE_STEP,
  ACTIVE_ITEMS,
  APPLE_CRIT_CHANCE_STEP,
  APPLE_CRIT_DAMAGE_STEP,
  APPLE_XP_STEP_PCT,
  BENCH_YIELD_GROWTH,
  BOSS_ORDER,
  CROP_ORDER,
  CROWN_MULTIPLIER,
  FRENZY_BASE_CHARGE,
  FRENZY_BASE_SECONDS,
  FRENZY_CHARGE_PER_PLOT,
  FRENZY_DAMAGE_MULTIPLIER,
  FRENZY_GROWTH_MULTIPLIER,
  FRENZY_LEVEL_SECONDS,
  FRENZY_YIELD_MULTIPLIER,
  GLOW_AMBER_UNIT,
  GLOW_DAMAGE_EXPONENT,
  GLOW_YIELD_EXPONENT,
  GOLDEN_BASE_CHANCE,
  GOLDEN_LEVEL_CHANCE,
  GOLDEN_PLOT_BASE_COUNT,
  GOLDEN_PLOT_CHANCE_MULTIPLIER,
  GOLDEN_PLOT_YIELD_MULTIPLIER,
  GOLDEN_XP_MULTIPLIER,
  GOLDEN_YIELD_MULTIPLIER,
  HARVEST_COMBO_BASE_STEP_PCT,
  HARVEST_COMBO_LEVEL_MAX_STEP,
  HARVEST_COMBO_LEVEL_STEP_PCT,
  PRESTIGE_DAMAGE_GROWTH,
  PRESTIGE_YIELD_GROWTH,
  SCYTHE_DAMAGE_GROWTH,
  STAR_BONUS_PCT,
  WHEAT_LEVELS,
  YIELD_WAVE_GROWTH,
  BASE_WATER_SURGE_SECONDS,
  BOSS_HOLD_STRIKE_MS,
  COMBO_WINDOW_STEP_PCT,
  CROPS,
  DAMP_SOIL_STEP_PCT,
  GIANT_BENCH_STEP,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  HARVEST_COMBO_MAX_BONUS,
  HARVEST_COMBO_WINDOW_SECONDS,
  HARVEST_YIELD_STEP,
  MILL_BEE_SWEEP_STEP,
  MILL_GIANT_YIELD_STEP,
  MILL_GROWTH_STEP_PCT,
  PRESTIGE_SWEEP_STEP_PCT,
  RELENTLESS_HIT_BONUS,
  SCYTHE_DAMAGE_BY_LEVEL,
  SCYTHE_REACH_STEPS,
  SPLASH_BENCH_STEP,
  TRANSITION_CROP_WAVE_YIELD,
  WATER_POWER_STEP_PCT,
  WETNESS_DECAY_PER_SECOND,
  WET_GROWTH_BASE,
  WET_GROWTH_STEP,
  WIDE_CUT_STEP,
  getWaveConfig,
} from '../config';
import type { ActionSource, CropId, GameState } from '../types';
import {
  getBeeActionInterval,
  getBeeDamagePctAtLevel,
  getBeePowerMultiplier,
  getGleanerShareAtLevel,
  getWatererPowerPctAtLevel,
  isBeeActive,
} from './bees';
import { isItemActive } from './items';
import {
  areGoldenCropsUnlocked,
  areGoldenPlotsUnlocked,
  getUnlockedPlotCount,
  hasAmberCrown,
} from './unlocks';

/** Strength of a core upgrade past its Wheat levels. Apple levels are small steps: several make up one of the others. */
function getLaterSteps(id: keyof typeof APPLE_LEVELS, level: number): number {
  const { levels, steps } = APPLE_LEVELS[id];
  const later = Math.max(0, Math.floor(level) - WHEAT_LEVELS);
  return later <= levels ? (later * steps) / levels : later - levels + steps;
}

export function getScytheDamageAtLevel(level: number): number {
  const wheat = Math.max(0, Math.min(WHEAT_LEVELS, Math.floor(level)));
  return SCYTHE_DAMAGE_BY_LEVEL[wheat] * Math.pow(SCYTHE_DAMAGE_GROWTH, getLaterSteps('scythe_damage', level));
}

/** Bonus of an upgrade whose levels multiply each other, in percent. */
function growthPct(growth: number, level: number): number {
  return Math.round((Math.pow(growth, Math.max(0, Math.floor(level))) - 1) * 10_000) / 100;
}

export function getPrestigeDamageBonusPct(level: number): number {
  return growthPct(PRESTIGE_DAMAGE_GROWTH, level);
}

export function getPrestigeYieldBonusPct(level: number): number {
  return growthPct(PRESTIGE_YIELD_GROWTH, level);
}

/** Strength given by all the Amber ever earned. */
export function getGlowMultipliers(totalAmber: number): { damage: number; harvest: number } {
  const base = 1 + Math.max(0, totalAmber) / GLOW_AMBER_UNIT;
  return { damage: Math.pow(base, GLOW_DAMAGE_EXPONENT), harvest: Math.pow(base, GLOW_YIELD_EXPONENT) };
}

export function getBossStarCount(state: GameState): number {
  // Read on every hit and every reap, so without building any list
  let sum = 0;
  for (const id of BOSS_ORDER) sum += state.bossStars[id] ?? 0;
  return sum;
}

/** Permanent strength won from Bosses: stars, then the Amber Crown. Applies to damage and harvest. */
export function getTrophyMultiplier(state: GameState): number {
  const stars = 1 + (getBossStarCount(state) * STAR_BONUS_PCT) / 100;
  return stars * (hasAmberCrown(state) ? CROWN_MULTIPLIER : 1);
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
  const permanent = getGlowMultipliers(state.totalAmber).damage * getTrophyMultiplier(state);
  const raw = bench * temperMult * prestigeMult * shopMult * permanent * itemMult;
  return raw < 10 ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getPrestigeSweepBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * PRESTIGE_SWEEP_STEP_PCT;
}

export function getScytheSweepRadiusPx(state: GameState, tileSize: number): number {
  const lvl = state.upgrades.scythe_damage;
  const factor = SCYTHE_REACH_STEPS.find((step) => lvl >= step.minLevel)?.reach ?? 0;
  const itemMult = isItemActive(state, 'wide_scythe')
    ? (ACTIVE_ITEMS.wide_scythe.radiusMultiplier ?? 1)
    : 1;
  const prestigeMult = 1 + getPrestigeSweepBonusPct(state.prestigeUpgrades.prestige_sweep) / 100;
  return tileSize * factor * prestigeMult * itemMult;
}

function getWaterSteps(level: number): number {
  return Math.max(0, Math.min(WHEAT_LEVELS, Math.floor(level))) + getLaterSteps('water_power', level);
}

export function getWaterPowerBonusPct(level: number): number {
  return Number((getWaterSteps(level) * WATER_POWER_STEP_PCT).toFixed(2));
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

export function isFrenzyActive(state: GameState): boolean {
  return state.frenzyTimer > 0;
}

/** Charge that starts a Frenzy. A bigger field fills it faster, so it asks for more. */
export function getFrenzyTarget(state: GameState): number {
  return FRENZY_BASE_CHARGE + FRENZY_CHARGE_PER_PLOT * getUnlockedPlotCount(state);
}

export function getFrenzySeconds(state: GameState): number {
  return FRENZY_BASE_SECONDS + state.prestigeUpgrades.prestige_frenzy * FRENZY_LEVEL_SECONDS;
}

/** Weaker on the waves below the highest one: a Frenzy pays most where the player moves forward. */
export function getFrenzyMultiplier(state: GameState, full: number): number {
  if (!isFrenzyActive(state)) return 1;
  return state.currentWave < state.maxWaveUnlocked ? 1 + (full - 1) * FRENZY_BEATEN_WAVE_SHARE : full;
}

/** Damage on the field only: a Frenzy never follows the player into a Boss fight. */
export function getFieldDamageMultiplier(state: GameState): number {
  return getFrenzyMultiplier(state, FRENZY_DAMAGE_MULTIPLIER);
}

/** Speeds up natural growth and watering alike. */
export function getGrowthSpeedMultiplier(state: GameState): number {
  const itemMult = isItemActive(state, 'sun_hourglass')
    ? (ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1)
    : 1;
  const frenzyMult = getFrenzyMultiplier(state, FRENZY_GROWTH_MULTIPLIER);
  return itemMult * frenzyMult * (1 + getMillGrowthBonusPct(state.millUpgrades.mill_growth) / 100);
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
  const share = getWatererPowerPctAtLevel(state.beeUpgrades.waterer_power) / 100;
  return getWaterSurge(state) * share * getBeePowerMultiplier(state);
}

export function getDampSoilBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * DAMP_SOIL_STEP_PCT;
}

/** Wetness lost each second: a fully watered soil goes from 1 to 0. */
export function getWetnessDecayPerSecond(state: GameState): number {
  return WETNESS_DECAY_PER_SECOND / (1 + getDampSoilBonusPct(state.upgrades.damp_soil) / 100);
}

export function getWetGrowthMultiplier(state: GameState): number {
  return WET_GROWTH_BASE + getWaterSteps(state.upgrades.water_power) * WET_GROWTH_STEP;
}

export function getWaterSplashRatioAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * SPLASH_BENCH_STEP).toFixed(4));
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
  return Number((Math.max(0, Math.floor(level)) * GIANT_BENCH_STEP).toFixed(4));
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
  const lvl = Math.max(0, Math.floor(level));
  const first = 1 + Math.min(lvl, WHEAT_LEVELS) * HARVEST_YIELD_STEP;
  return Math.round(first * Math.pow(BENCH_YIELD_GROWTH, getLaterSteps('harvest_yield', lvl)) * 10_000) / 10_000;
}

export function getBaseHarvestYield(state: GameState): number {
  const orchardMult = 1 + getOrchardHarvestBonusPct(state.upgrades.orchard_harvest) / 100;
  return Number((getBaseHarvestYieldAtLevel(state.upgrades.harvest_yield) * orchardMult).toFixed(4));
}

/** Harvest bonuses that outlive a Prestige. */
export function getPermanentYieldMultiplier(state: GameState): number {
  return (
    (1 + getPrestigeYieldBonusPct(state.prestigeUpgrades.prestige_yield) / 100) *
    getGlowMultipliers(state.totalAmber).harvest *
    getTrophyMultiplier(state)
  );
}

/**
 * Units of one crop on a wave: 0.5 while it is only announced, then 1 and a little more with each of
 * ten waves, then a steady growth. Each crop starts again from 1.
 */
export function getCropWaveBaseYield(crop: CropId, wave: number): number {
  const safeWave = Math.max(1, Math.floor(wave));
  const startWave = CROPS[crop].startWave;
  if (safeWave < startWave) {
    return TRANSITION_CROP_WAVE_YIELD;
  }
  const age = safeWave - startWave + 1;
  const step = crop === 'wheat' ? WHEAT_YIELD_WAVE_STEP : CROP_YIELD_WAVE_STEP;
  return (1 + (Math.min(age, 10) - 1) * step) * Math.pow(YIELD_WAVE_GROWTH, Math.max(0, age - 10));
}

export function getGiantYieldMultiplierAtLevel(level: number): number {
  return GIANT_YIELD_MULTIPLIER + Math.max(0, Math.floor(level)) * MILL_GIANT_YIELD_STEP;
}

export interface HarvestLuck {
  giant?: boolean;
  golden?: boolean;
  goldenPlot?: boolean;
}

/** What multiplies every crop alike: Bench, permanent bonuses and Frenzy. */
function getHarvestMultiplier(state: GameState): number {
  return (
    getBaseHarvestYield(state) *
    getPermanentYieldMultiplier(state) *
    getFrenzyMultiplier(state, FRENZY_YIELD_MULTIPLIER)
  );
}

export function getExpectedHarvestYield(
  state: GameState,
  crop: CropId,
  combo = 1,
  { giant = false, golden = false, goldenPlot = false }: HarvestLuck = {},
  wave = state.currentWave,
): number {
  return (
    getCropWaveBaseYield(crop, wave) *
    getHarvestMultiplier(state) *
    getComboYieldMultiplier(combo, state.prestigeUpgrades.prestige_combo) *
    (giant ? getGiantYieldMultiplierAtLevel(state.millUpgrades.mill_giant) : 1) *
    (golden ? GOLDEN_YIELD_MULTIPLIER : 1) *
    (goldenPlot ? GOLDEN_PLOT_YIELD_MULTIPLIER : 1)
  );
}

/** Chance that a ripe crop turns golden. */
export function getGoldenChance(state: GameState, tileIndex?: number): number {
  if (!areGoldenCropsUnlocked(state)) return 0;
  const base = GOLDEN_BASE_CHANCE + state.prestigeUpgrades.prestige_golden * GOLDEN_LEVEL_CHANCE;
  const onGoldenPlot = tileIndex !== undefined && state.goldenPlots.includes(tileIndex);
  return Number((base * (onGoldenPlot ? GOLDEN_PLOT_CHANCE_MULTIPLIER : 1)).toFixed(4));
}

export function getGoldenPlotCapacity(state: GameState): number {
  if (!areGoldenPlotsUnlocked(state)) return 0;
  return GOLDEN_PLOT_BASE_COUNT + state.prestigeUpgrades.prestige_golden_plot;
}

/** Gilds a plot or gives it back. Returns false when no golden plot is left. */
export function toggleGoldenPlot(state: GameState, tileIndex: number): boolean {
  if (!state.plots[tileIndex]?.unlocked) return false;
  if (state.goldenPlots.includes(tileIndex)) {
    state.goldenPlots = state.goldenPlots.filter((index) => index !== tileIndex);
    return true;
  }
  if (state.goldenPlots.length >= getGoldenPlotCapacity(state)) return false;
  state.goldenPlots.push(tileIndex);
  return true;
}

/** Older crops brought by the Gleaner Bee with one reap of `crop`. */
export function getGleanedCrops(state: GameState, crop: CropId): { crop: CropId; amount: number }[] {
  if (!isBeeActive(state, 'gleaner')) return [];
  const share =
    getGleanerShareAtLevel(state.beeUpgrades.gleaner_share) *
    getBeePowerMultiplier(state) *
    getHarvestMultiplier(state);
  return CROP_ORDER.slice(0, CROP_ORDER.indexOf(crop)).map((older, i) => {
    const lastWave = CROPS[CROP_ORDER[i + 1]].startWave - 1;
    return { crop: older, amount: getCropWaveBaseYield(older, lastWave) * share };
  });
}

export function getBeeDamage(state: GameState): number {
  const mult = getBeeDamagePctAtLevel(state.beeUpgrades.bee_damage) / 100;
  const raw = getScytheDamage(state) * mult * getBeePowerMultiplier(state);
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

export function getHarvestXp(state: GameState, crop: CropId, giant = false, golden = false): number {
  const giantMult = (giant ? GIANT_XP_MULTIPLIER : 1) * (golden ? GOLDEN_XP_MULTIPLIER : 1);
  const raw =
    getWaveBaseXp(state.currentWave) *
    CROPS[crop].xpMultiplier *
    giantMult *
    getXpMultiplier(state);
  return Math.max(1, Math.round(raw));
}

export function getComboStepBonusPctAtLevel(level: number): number {
  return HARVEST_COMBO_BASE_STEP_PCT + Math.max(0, Math.floor(level)) * HARVEST_COMBO_LEVEL_STEP_PCT;
}

export function getComboMaxBonusAtLevel(level: number): number {
  return Number((HARVEST_COMBO_MAX_BONUS + Math.max(0, Math.floor(level)) * HARVEST_COMBO_LEVEL_MAX_STEP).toFixed(4));
}

/** The combo only counts once the Boar has opened it: `combo` then goes above 1. */
export function getComboYieldMultiplier(combo: number, comboLevel = 0): number {
  if (combo <= 1) return 1;
  const bonus = (combo - 1) * (getComboStepBonusPctAtLevel(comboLevel) / 100);
  return Number((1 + Math.min(getComboMaxBonusAtLevel(comboLevel), bonus)).toFixed(4));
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
  return Math.ceil(w.baseHp / getScytheDamage(state)) >= 8;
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
  // x2.0, +15% per level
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
