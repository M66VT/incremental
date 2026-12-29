/** Satchel consumables and the field Butterfly that rewards them. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BUTTERFLY_APPLE_STEP,
  BUTTERFLY_BASE_CHANCE,
  BUTTERFLY_BASE_STOCK,
  BUTTERFLY_BENCH_STEP,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_PRESTIGE_STEP,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MILL_ITEM_DURATION_STEP_PCT,
} from '../config';
import type { ActiveItemId, ButterflyState, FieldEvent, GameState } from '../types';
import { isSatchelUnlocked } from './unlocks';

// Area where waiting Butterflies fly, in fractions of the field view
const WAITING_MIN_X = 0.15;
const WAITING_MAX_X = 0.85;
const WAITING_MIN_Y = 0.24;
const WAITING_MAX_Y = 0.68;
const WAITING_SPEED = 0.05;

/** Added by the Wheat upgrade of the Bench (reset on Prestige). */
export function getBenchButterflyChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_BENCH_STEP).toFixed(4));
}

/** Added by the Apple upgrade of the Bench (reset on Prestige). */
export function getAppleButterflyChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_APPLE_STEP).toFixed(4));
}

/** Added by Prestige, for good. */
export function getPrestigeButterflyChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_PRESTIGE_STEP).toFixed(4));
}

/** Chance that a harvested crop releases a Butterfly. */
export function getButterflyChance(state: GameState): number {
  return Number(
    (
      BUTTERFLY_BASE_CHANCE +
      getBenchButterflyChanceAtLevel(state.upgrades.butterfly_chance) +
      getAppleButterflyChanceAtLevel(state.upgrades.apple_butterfly) +
      getPrestigeButterflyChanceAtLevel(state.prestigeUpgrades.prestige_butterfly)
    ).toFixed(4),
  );
}

/** Butterflies that can wait for the player: the base one, then the Mill. */
export function getButterflyStockCapacity(state: GameState): number {
  return BUTTERFLY_BASE_STOCK + state.millUpgrades.mill_butterfly;
}

export function getWaitingButterflyCount(state: GameState): number {
  return state.butterflies.filter((b) => b.waiting).length;
}

/** Makes the passing Butterfly wait for the player, or lets it go when there is no room. */
export function keepPassingButterfly(state: GameState): void {
  const passing = state.butterflies.find((b) => !b.waiting);
  if (!passing) return;
  if (getWaitingButterflyCount(state) >= getButterflyStockCapacity(state)) {
    state.butterflies = state.butterflies.filter((b) => b.waiting);
    return;
  }
  passing.waiting = true;
  passing.vx = Math.sign(passing.vx) * WAITING_SPEED;
}

/** Spreads the waiting Butterflies across the field, so that each one can be seen and tapped. */
export function spreadWaitingButterflies(state: GameState): void {
  const waiting = state.butterflies.filter((b) => b.waiting);
  waiting.forEach((b, i) => {
    b.x = WAITING_MIN_X + ((WAITING_MAX_X - WAITING_MIN_X) * (i + 0.5)) / waiting.length;
  });
}

/** Rolled on every harvest. Only one passes by at a time, besides those waiting. */
export function maybeSpawnButterfly(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): boolean {
  if (!isSatchelUnlocked(state) || state.butterflies.some((b) => !b.waiting)) return false;
  if (rng() >= getButterflyChance(state)) return false;

  const fromLeft = rng() < 0.5;
  const rewardItem =
    ACTIVE_ITEM_ORDER[Math.floor(rng() * ACTIVE_ITEM_ORDER.length)] ?? ACTIVE_ITEM_ORDER[0];
  state.butterflies.push({
    x: fromLeft ? 0.06 : 0.94,
    y: 0.24 + rng() * 0.44,
    vx: (fromLeft ? 1 : -1) * (0.065 + rng() * 0.025),
    vy: (rng() - 0.5) * 0.03,
    timeLeft: BUTTERFLY_DURATION_SECONDS,
    rewardItem,
    waiting: false,
  });
  state.lifetime.butterfliesSeen += 1;
  events.push({ kind: 'butterfly_spawn', rewardItem });
  return true;
}

function stepWaitingButterfly(b: ButterflyState, dt: number): void {
  // Turns back at the edges instead of leaving
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < WAITING_MIN_X) b.vx = Math.abs(b.vx);
  else if (b.x > WAITING_MAX_X) b.vx = -Math.abs(b.vx);
  if (b.y < WAITING_MIN_Y) b.vy = Math.abs(b.vy);
  else if (b.y > WAITING_MAX_Y) b.vy = -Math.abs(b.vy);
}

export function stepButterflies(state: GameState, dt: number): void {
  if (dt <= 0 || state.butterflies.length === 0) return;
  for (const b of state.butterflies) {
    if (b.waiting) {
      stepWaitingButterfly(b, dt);
      continue;
    }
    b.timeLeft -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt + Math.sin(b.timeLeft * 4.5) * 0.015 * dt;
    b.y = Math.max(0.18, Math.min(0.76, b.y));
  }
  state.butterflies = state.butterflies.filter(
    (b) => b.waiting || (b.timeLeft > 0 && b.x >= -0.08 && b.x <= 1.08),
  );
}

export function catchButterfly(
  state: GameState,
  butterfly: ButterflyState,
  events: FieldEvent[] = [],
): ActiveItemId | null {
  const index = state.butterflies.indexOf(butterfly);
  if (index < 0) return null;
  const { rewardItem, x, y } = butterfly;
  state.butterflies.splice(index, 1);
  state.itemStock[rewardItem] = getItemStock(state, rewardItem) + 1;
  state.lifetime.butterfliesCaught += 1;
  events.push({ kind: 'butterfly_catch', rewardItem, x, y });
  return rewardItem;
}

export function isItemActive(state: GameState, id: ActiveItemId): boolean {
  return (state.itemActiveTimers[id] ?? 0) > 0;
}

export function getItemStock(state: GameState, id: ActiveItemId): number {
  return Math.max(0, Math.floor(state.itemStock[id] ?? 0));
}

export function getMillItemDurationBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_ITEM_DURATION_STEP_PCT;
}

/** Effect time given by one use. */
export function getItemDurationSeconds(state: GameState, id: ActiveItemId): number {
  const mult = 1 + getMillItemDurationBonusPct(state.millUpgrades.mill_items) / 100;
  return Number((ACTIVE_ITEMS[id].durationSeconds * mult).toFixed(2));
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
  const duration = getItemDurationSeconds(state, id);
  state.itemStock[id] = Math.max(0, getItemStock(state, id) - 1);
  const nextRemaining = Math.min(
    ITEM_MAX_STACKED_DURATION_SECONDS,
    (state.itemActiveTimers[id] ?? 0) + duration,
  );
  state.itemActiveTimers[id] = nextRemaining;
  state.lifetime.itemsUsed += 1;
  events.push({
    kind: 'item_activate',
    id,
    duration,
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
