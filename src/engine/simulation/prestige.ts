/** Pending Amber, Prestige upgrades and the Prestige reset. */
import {
  AMBER_BASE,
  AMBER_BASE_WAVE,
  AMBER_RIPEN_SECONDS,
  AMBER_WAVE_GROWTH,
  BENCH_FAMILIES,
  CROP_ORDER,
  LONG_MEMORY_LEVELS,
  MAX_WAVE,
  MEMORY_LEVELS,
  PRESTIGE_AMBER_STEP_PCT,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  UPGRADE_ORDER,
} from '../config';
import type { BuyMode, FieldEvent, GameState, PrestigeUpgradeId, UpgradeId } from '../types';
import { getMillAmberBonusPct, getMillInfusionBonusPct } from './mill';
import { emptyCounts, populateWavePlots } from './state';
import { getGlowMultipliers } from './stats';
import { getWaveQuota, isPrestigeUnlocked, isPrestigeUpgradeUnlocked } from './unlocks';
import { getVillageEffectPct } from './village';

export interface PendingAmberBreakdown {
  total: number;
  newPart: number; // Waves never paid before, in full at once
  knownPart: number; // Waves already paid, as far as they have ripened
  ripeness: number; // 0 to 1
  bonusPct: number; // Mill, Village and Prestige bonus
  nextWaveGain: number | null;
}

/** Amber for reaching a wave: it grows by the same factor each time, so going further always pays. */
function getWaveAmber(wave: number): number {
  return AMBER_BASE * Math.pow(AMBER_WAVE_GROWTH, wave - AMBER_BASE_WAVE);
}

export function getAmberBonusPct(state: GameState): number {
  const pure = state.prestigeUpgrades.prestige_amber * PRESTIGE_AMBER_STEP_PCT;
  const banquet = getMillAmberBonusPct(state.millUpgrades.mill_amber);
  const village = getVillageEffectPct(state, 'shrine');
  return Number(((1 + pure / 100) * (1 + banquet / 100) * (1 + village / 100) * 100 - 100).toFixed(2));
}

/** How deep this cycle has gone: the current wave counts in proportion to its quota. */
function getCycleDepth(state: GameState): number {
  const quota = getWaveQuota(state, state.maxWaveUnlocked);
  return state.maxWaveUnlocked + (quota > 0 ? Math.min(1, state.waveProgress / quota) : 0);
}

/** Time for the Amber of waves already paid to come back in full: a day, less with the Mill. */
export function getAmberRipenSeconds(state: GameState): number {
  return AMBER_RIPEN_SECONDS / (1 + getMillInfusionBonusPct(state.millUpgrades.mill_infusion) / 100);
}

/** Share of the Amber that the waves already paid give again. */
export function getAmberRipeness(state: GameState): number {
  return state.harvestedDepth > 0 ? Math.min(1, state.ripenSeconds / getAmberRipenSeconds(state)) : 1;
}

/**
 * Single source of truth of the Prestige screen. New waves pay at once; those already paid ripen
 * again, so that one good Prestige a day beats many small ones.
 */
export function getPendingAmberBreakdown(state: GameState): PendingAmberBreakdown {
  const depth = getCycleDepth(state);
  const known = state.harvestedDepth > 0 ? getWaveAmber(Math.min(depth, state.harvestedDepth)) : 0;
  const ripeness = getAmberRipeness(state);
  const bonusPct = getAmberBonusPct(state);
  const toAmber = (raw: number) => Math.floor(raw * (1 + bonusPct / 100));
  const newPart = getWaveAmber(depth) - known;
  const knownPart = known * ripeness;
  const total = toAmber(newPart + knownPart);
  const wave = state.maxWaveUnlocked;
  const nextKnown = state.harvestedDepth > 0 ? getWaveAmber(Math.min(wave + 1, state.harvestedDepth)) : 0;
  const next = toAmber(getWaveAmber(wave + 1) - nextKnown * (1 - ripeness));
  return {
    total,
    newPart: Math.floor(newPart),
    knownPart: Math.floor(knownPart),
    ripeness,
    bonusPct,
    nextWaveGain: wave < MAX_WAVE ? Math.max(0, next - total) : null,
  };
}

/** Amber a Prestige would give now. Claimable once the Hedgehog has opened the Sanctuary. */
export function getPendingAmber(state: GameState): number {
  return getPendingAmberBreakdown(state).total;
}

export function canPrestige(state: GameState): boolean {
  return isPrestigeUnlocked(state) && getPendingAmber(state) >= 1;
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
): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  if (cost === null || state.amber < cost) return false;

  state.amber -= cost;
  state.prestigeUpgrades[id] += 1;
  events.push({ kind: 'prestige_upgrade', id, level: state.prestigeUpgrades[id] });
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
): number {
  const quote = getPrestigeBulkQuote(state, id, mode);
  if (!quote.canAfford || quote.count <= 0) return 0;

  let bought = 0;
  for (let i = 0; i < quote.count; i++) {
    if (!buyPrestigeUpgrade(state, id, events)) break;
    bought += 1;
  }
  return bought;
}

/** Levels of every Bench upgrade that a Prestige leaves in place, all its rows together. */
export function getRememberedLevels(state: GameState): number {
  const { prestige_memory, prestige_long_memory } = state.prestigeUpgrades;
  return prestige_memory * MEMORY_LEVELS + prestige_long_memory * LONG_MEMORY_LEVELS;
}

function keepRememberedLevels(state: GameState): void {
  const memory = getRememberedLevels(state);
  const families: readonly (readonly UpgradeId[])[] = Object.values(BENCH_FAMILIES);
  for (const id of UPGRADE_ORDER) {
    if (!families.some((rows) => rows.includes(id))) state.upgrades[id] = Math.min(state.upgrades[id], memory);
  }
  for (const rows of families) {
    let left = memory;
    for (const id of rows) {
      state.upgrades[id] = Math.min(state.upgrades[id], left);
      left -= state.upgrades[id];
    }
  }
}

/**
 * Executes a Prestige reset:
 * - Awards pending Amber, which also feeds Amber's Glow
 * - Resets the wave, Run Level and XP, crops, and the Bench down to the levels the tools remember
 * - Keeps everything else: Bosses, plots, bees, Mill with its goods and stations, Gold, Pearls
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
  state.harvestedDepth = Math.max(state.harvestedDepth, getCycleDepth(state));
  state.ripenSeconds = 0;

  state.currentWave = 1;
  state.maxWaveUnlocked = 1;
  state.waveProgress = 0;
  state.autoAdvanceWave = true;
  state.crops = emptyCounts(CROP_ORDER);
  state.runLevel = 1;
  state.runXp = 0;
  state.harvestCombo = 0;
  state.harvestComboTimer = 0;
  state.lastReapedTile = null;
  state.bloomCombo = 0;
  state.bloomComboTimer = 0;
  state.beeTimer = 0;
  state.beeTargetTile = null;
  state.watererTimer = 0;
  state.watererTargetTile = null;
  state.butterflies = state.butterflies.filter((b) => b.waiting);
  state.frenzyCharge = 0;
  state.frenzyTimer = 0;

  keepRememberedLevels(state);

  state.plots = populateWavePlots(state, 1, rng, () => 1);
  events.push({ kind: 'prestige', amberEarned: earned, prestigeCount: state.prestigeCount });
  return earned;
}

/** Advice only: the glow has to about double before a Prestige is called well worth it. */
const WORTHWHILE_GLOW_GAIN = 1.6;
/** Once the Amber is ripe, this much is enough: waiting longer brings nothing more. */
const RIPE_GLOW_GAIN = 1.08;

export interface GlowChange {
  amber: number;
  before: { damage: number; harvest: number };
  after: { damage: number; harvest: number };
  /** Damage after over damage before. */
  gain: number;
}

/** What a Prestige would do to Amber's Glow now. */
export function getGlowChange(state: GameState): GlowChange {
  const amber = getPendingAmber(state);
  const before = getGlowMultipliers(state.totalAmber);
  const after = getGlowMultipliers(state.totalAmber + amber);
  return { amber, before, after, gain: after.damage / before.damage };
}

/** From 0 to 1, how much a Prestige is worth it now: a big jump of the Glow, or ripe Amber. */
export function getPrestigeCall(state: GameState): number {
  const { gain } = getGlowChange(state);
  const jump = (gain - 1) / (WORTHWHILE_GLOW_GAIN - 1);
  const ripe = gain >= RIPE_GLOW_GAIN ? getAmberRipeness(state) : 0;
  return Math.max(0, Math.min(1, Math.max(jump, state.harvestedDepth > 0 ? ripe : 0)));
}

export function isPrestigeWorthwhile(state: GameState): boolean {
  return canPrestige(state) && getPrestigeCall(state) >= 1;
}

/** Amber to spend, or a Prestige worth doing: lights the badges. A small gain stays quiet. */
export function hasAnyPrestigeAction(state: GameState): boolean {
  return (
    isPrestigeWorthwhile(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}
