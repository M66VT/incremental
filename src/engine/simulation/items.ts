/** Satchel consumables and the field Butterfly that rewards them. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_SPAWN_CHANCE_ON_WAVE_CLEAR,
  ITEM_MAX_STACKED_DURATION_SECONDS,
} from '../config';
import type { ActiveItemId, FieldEvent, GameState } from '../types';
import { isSatchelUnlocked } from './unlocks';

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

export function isItemActive(state: GameState, id: ActiveItemId): boolean {
  return (state.itemActiveTimers[id] ?? 0) > 0;
}

export function getItemStock(state: GameState, id: ActiveItemId): number {
  return Math.max(0, Math.floor(state.itemStock[id] ?? 0));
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
