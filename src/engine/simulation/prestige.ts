/** Pending Amber, Prestige upgrades and the Prestige reset. */
import {
  AMBER_BASE,
  AMBER_BASE_WAVE,
  AMBER_WAVE_GROWTH,
  CROP_ORDER,
  MAX_WAVE,
  MEMORY_LEVELS,
  PRESTIGE_AMBER_STEP_PCT,
  PRESTIGE_UPGRADE_ORDER,
  PRESTIGE_UPGRADES,
  UPGRADE_ORDER,
} from '../config';
import type { BuyMode, FieldEvent, GameState, PrestigeUpgradeId } from '../types';
import { getMillAmberBonusPct } from './mill';
import { emptyCounts, openNewPlots, populateWavePlots } from './state';
import { getWaveQuota, isPrestigeUnlocked, isPrestigeUpgradeUnlocked } from './unlocks';

export interface PendingAmberBreakdown {
  total: number;
  wavePart: number;
  bonusPct: number; // Mill and Prestige bonus
  nextWaveGain: number | null;
}

/** Amber for reaching a wave: it grows by the same factor each time, so going further always pays. */
function getWaveAmber(wave: number): number {
  return AMBER_BASE * Math.pow(AMBER_WAVE_GROWTH, wave - AMBER_BASE_WAVE);
}

export function getAmberBonusPct(state: GameState): number {
  const pure = state.prestigeUpgrades.prestige_amber * PRESTIGE_AMBER_STEP_PCT;
  const banquet = getMillAmberBonusPct(state.millUpgrades.mill_amber);
  return Number(((1 + pure / 100) * (1 + banquet / 100) * 100 - 100).toFixed(2));
}

/** Single source of truth of the Prestige screen. The current wave counts in proportion to its quota. */
export function getPendingAmberBreakdown(state: GameState): PendingAmberBreakdown {
  const wave = state.maxWaveUnlocked;
  const quota = getWaveQuota(state, wave);
  const wavePart = getWaveAmber(wave + (quota > 0 ? Math.min(1, state.waveProgress / quota) : 0));
  const bonusPct = getAmberBonusPct(state);
  const toAmber = (raw: number) => Math.floor(raw * (1 + bonusPct / 100));
  const total = toAmber(wavePart);
  return {
    total,
    wavePart: Math.floor(wavePart),
    bonusPct,
    nextWaveGain: wave < MAX_WAVE ? Math.max(0, toAmber(getWaveAmber(wave + 1)) - total) : null,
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
  rng: () => number = Math.random,
): boolean {
  if (!isPrestigeUpgradeUnlocked(state, id)) return false;
  const cost = getPrestigeUpgradeCost(state, id);
  if (cost === null || state.amber < cost) return false;

  state.amber -= cost;
  state.prestigeUpgrades[id] += 1;
  events.push({ kind: 'prestige_upgrade', id, level: state.prestigeUpgrades[id] });

  openNewPlots(state, events, rng);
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

/** Levels of every Bench upgrade that a Prestige leaves in place. */
export function getRememberedLevels(state: GameState): number {
  return state.prestigeUpgrades.prestige_memory * MEMORY_LEVELS;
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

  const kept = getRememberedLevels(state);
  for (const id of UPGRADE_ORDER) state.upgrades[id] = Math.min(state.upgrades[id], kept);

  state.plots = populateWavePlots(state, 1, rng, () => 1);
  events.push({ kind: 'prestige', amberEarned: earned, prestigeCount: state.prestigeCount });
  return earned;
}

export function hasAnyPrestigeAction(state: GameState): boolean {
  if (!isPrestigeUnlocked(state)) return false;
  return (
    canPrestige(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}
