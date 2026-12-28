/** Hive bees: stats, XP and deployment. */
import {
  ACTIVE_ITEMS,
  BEE_BASE_DAMAGE_PCT,
  BEE_BASE_INTERVAL_SECONDS,
  BEE_DAMAGE_STEP_PCT,
  BEE_INTERVAL_STEP_SECONDS,
  BEE_MAX_LEVEL,
  BEE_MIN_INTERVAL_SECONDS,
} from '../config';
import type { BeeId, FieldEvent, GameState } from '../types';
import { isItemActive } from './items';
import { isHiveUnlocked } from './unlocks';

export function getBeeXpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(18 * Math.pow(1.28, safe - 1));
}

export function getBeeDamagePctAtLevel(level: number): number {
  const safe = Math.max(1, Math.min(BEE_MAX_LEVEL, Math.floor(level)));
  return BEE_BASE_DAMAGE_PCT + (safe - 1) * BEE_DAMAGE_STEP_PCT;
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
