/** Harvest Combo and Frenzy: how high, how long and how strong. */
import {
  ACTIVE_ITEMS,
  COMBO_TIME_LEVEL_SECONDS,
  COMBO_WINDOW_STEP_PCT,
  FRENZY_BASE_CHARGE,
  FRENZY_BASE_SECONDS,
  FRENZY_BEATEN_WAVE_SHARE,
  FRENZY_CHARGE_PER_PLOT,
  FRENZY_DAMAGE_LEVEL_STEP,
  FRENZY_DAMAGE_MULTIPLIER,
  FRENZY_LEVEL_SECONDS,
  HARVEST_COMBO_BASE_STEP_PCT,
  HARVEST_COMBO_LEVEL_STEP_PCT,
  HARVEST_COMBO_MAX,
  HARVEST_COMBO_WINDOW_SECONDS,
  MILL_FEAST_SECONDS,
  SECOND_WIND_STEP,
} from '../config';
import type { GameState } from '../types';
import { isItemActive } from './items';
import { getTalentBonus } from './talents';
import { getUnlockedPlotCount } from './unlocks';

export function getComboStepBonusPctAtLevel(level: number): number {
  return Number((HARVEST_COMBO_BASE_STEP_PCT + Math.max(0, Math.floor(level)) * HARVEST_COMBO_LEVEL_STEP_PCT).toFixed(2));
}

/** Yield that each step of the combo adds, Prestige and Talents included. */
export function getComboStepPct(state: GameState): number {
  return getComboStepBonusPctAtLevel(state.prestigeUpgrades.prestige_combo) + getTalentBonus(state, 'comboStepPct');
}

/** Highest combo within reach. */
export function getMaxCombo(state: GameState): number {
  return HARVEST_COMBO_MAX + state.prestigeUpgrades.prestige_combo_cap;
}

/** A lone reap is no combo yet. Then every reap of the chain counts, the first one included. */
export function getComboYieldMultiplier(combo: number, stepPct: number): number {
  if (combo <= 1) return 1;
  return Number((1 + (combo * stepPct) / 100).toFixed(4));
}

export function getComboWindowBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * COMBO_WINDOW_STEP_PCT;
}

/** Seconds that Prestige adds to the combo, before the other bonuses. */
export function getTenaciousSeconds(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * COMBO_TIME_LEVEL_SECONDS).toFixed(2));
}

/** Seconds left to reap another plot before the combo resets. */
export function getComboWindowSeconds(state: GameState): number {
  const mult = isItemActive(state, 'royal_nectar')
    ? (ACTIVE_ITEMS.royal_nectar.comboWindowMultiplier ?? 1)
    : 1;
  const benchMult = 1 + getComboWindowBonusPct(state.upgrades.combo_window) / 100;
  return (HARVEST_COMBO_WINDOW_SECONDS + getTenaciousSeconds(state.prestigeUpgrades.prestige_combo_time)) * benchMult * mult;
}

/** Share of its steps that a lost combo keeps. */
export function getSecondWindShareAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * SECOND_WIND_STEP).toFixed(4));
}

/** What is left of the combo once it is lost: 0 when too little remains to go on. */
export function getComboAfterLoss(state: GameState): number {
  const kept = Math.floor(state.harvestCombo * getSecondWindShareAtLevel(state.prestigeUpgrades.prestige_second_wind));
  return kept >= 2 ? kept : 0;
}

export function isFrenzyActive(state: GameState): boolean {
  return state.frenzyTimer > 0;
}

/** Charge that starts a Frenzy. A bigger field fills it faster, so it asks for more. */
export function getFrenzyTarget(state: GameState): number {
  return FRENZY_BASE_CHARGE + FRENZY_CHARGE_PER_PLOT * getUnlockedPlotCount(state);
}

export function getMillFeastSeconds(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * MILL_FEAST_SECONDS).toFixed(2));
}

export function getFrenzySeconds(state: GameState): number {
  return (
    FRENZY_BASE_SECONDS +
    state.prestigeUpgrades.prestige_frenzy * FRENZY_LEVEL_SECONDS +
    getMillFeastSeconds(state.millUpgrades.mill_feast)
  );
}

/** Weaker on the waves below the highest one: a Frenzy pays most where the player moves forward. */
export function getFrenzyMultiplier(state: GameState, full: number): number {
  if (!isFrenzyActive(state)) return 1;
  return state.currentWave < state.maxWaveUnlocked ? 1 + (full - 1) * FRENZY_BEATEN_WAVE_SHARE : full;
}

/** Damage of the field during a Frenzy. */
export function getFrenzyDamageAtLevel(level: number): number {
  return Number((FRENZY_DAMAGE_MULTIPLIER + Math.max(0, Math.floor(level)) * FRENZY_DAMAGE_LEVEL_STEP).toFixed(2));
}

/** Damage on the field only: a Frenzy never follows the player into a Boss fight. */
export function getFieldDamageMultiplier(state: GameState): number {
  return getFrenzyMultiplier(state, getFrenzyDamageAtLevel(state.prestigeUpgrades.prestige_ardor));
}
