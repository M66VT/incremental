/** Satchel consumables and the field Butterfly that rewards them. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BUTTERFLY_BASE_CHANCE,
  BUTTERFLY_BASE_STOCK,
  BUTTERFLY_BENCH_STEP,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_PEARL_CHANCE,
  BUTTERFLY_PEARL_MAX,
  BUTTERFLY_PEARL_MILL_STEP,
  BUTTERFLY_PEARL_PRESTIGE_STEP,
  BUTTERFLY_PRESTIGE_STEP,
  BUTTERFLY_SWARM_CHANCE,
  BUTTERFLY_SWARM_SIZE,
  GOLDEN_BUTTERFLY_CHANCE,
  GOLDEN_BUTTERFLY_LOOT,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MILL_ITEM_DURATION_STEP_PCT,
} from '../config';
import type { ActiveItemId, ButterflyState, FieldEvent, GameState } from '../types';
import {
  areGoldenButterfliesUnlocked,
  areBigPearlLoadsUnlocked,
  areSwarmsUnlocked,
  isSatchelUnlocked,
} from './unlocks';
import { getVillageEffectPct } from './village';

// Area where waiting Butterflies fly, in fractions of the field view
const WAITING_MIN_X = 0.15;
const WAITING_MAX_X = 0.85;
const WAITING_MIN_Y = 0.24;
const WAITING_MAX_Y = 0.68;
const WAITING_SPEED = 0.05;

/** Added by the Bench (reset on Prestige). */
export function getBenchButterflyChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_BENCH_STEP).toFixed(5));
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
      getPrestigeButterflyChanceAtLevel(state.prestigeUpgrades.prestige_butterfly)
    ).toFixed(5),
  );
}

/** Butterflies that can wait for the player: the base one, then the Mill. */
export function getButterflyStockCapacity(state: GameState): number {
  return BUTTERFLY_BASE_STOCK + state.millUpgrades.mill_butterfly;
}

export function getWaitingButterflyCount(state: GameState): number {
  return state.butterflies.filter((b) => b.waiting).length;
}

/** Makes the passing Butterflies wait for the player, and lets go those without room. */
export function keepPassingButterfly(state: GameState): void {
  let room = getButterflyStockCapacity(state) - getWaitingButterflyCount(state);
  for (const passing of state.butterflies) {
    if (passing.waiting || room <= 0) continue;
    passing.waiting = true;
    passing.vx = Math.sign(passing.vx) * WAITING_SPEED;
    room -= 1;
  }
  state.butterflies = state.butterflies.filter((b) => b.waiting);
}

/** Spreads the waiting Butterflies across the field, so that each one can be seen and tapped. */
export function spreadWaitingButterflies(state: GameState): void {
  const waiting = state.butterflies.filter((b) => b.waiting);
  waiting.forEach((b, i) => {
    b.x = WAITING_MIN_X + ((WAITING_MAX_X - WAITING_MIN_X) * (i + 0.5)) / waiting.length;
  });
}

/** Chance of a Butterfly with Pearls added by Prestige. */
export function getNacreChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_PEARL_PRESTIGE_STEP).toFixed(5));
}

/** The same from the Mill. */
export function getNectarChanceAtLevel(level: number): number {
  return Number((Math.max(0, Math.floor(level)) * BUTTERFLY_PEARL_MILL_STEP).toFixed(5));
}

/** Chance that a harvested crop releases a Butterfly loaded with Pearls. */
export function getPearlButterflyChance(state: GameState): number {
  if (!isSatchelUnlocked(state)) return 0;
  const nectar = getNectarChanceAtLevel(state.millUpgrades.mill_nectar);
  const nacre = getNacreChanceAtLevel(state.prestigeUpgrades.prestige_nacre);
  return Number((BUTTERFLY_PEARL_CHANCE + nectar + nacre).toFixed(5));
}

/** How many more Pearls each Butterfly carries thanks to the Village. */
export function getPearlLoadMultiplier(state: GameState): number {
  return 1 + getVillageEffectPct(state, 'garden') / 100;
}

/** Heaviest load of a Butterfly, before the golden ones. */
export function getButterflyMaxPearls(state: GameState): number {
  return Math.ceil((areBigPearlLoadsUnlocked(state) ? BUTTERFLY_PEARL_MAX : 1) * getPearlLoadMultiplier(state));
}

/** A fraction of a Pearl gives a chance of one more. */
function rollPearls(state: GameState, rng: () => number): number {
  const most = areBigPearlLoadsUnlocked(state) ? BUTTERFLY_PEARL_MAX : 1;
  const load = (1 + Math.floor(rng() * most)) * getPearlLoadMultiplier(state);
  const whole = Math.floor(load + 1e-9);
  return load - whole > 1e-9 && rng() < load - whole ? whole + 1 : whole;
}

/** What a Butterfly carries, decided when it appears. */
function rollButterflyLoot(
  state: GameState,
  rng: () => number,
  withPearls: boolean,
): Pick<ButterflyState, 'rewardItem' | 'pearls' | 'golden'> {
  const rewardItem =
    ACTIVE_ITEM_ORDER[Math.floor(rng() * ACTIVE_ITEM_ORDER.length)] ?? ACTIVE_ITEM_ORDER[0];
  const pearls = withPearls ? rollPearls(state, rng) : 0;
  const golden = areGoldenButterfliesUnlocked(state) && rng() < GOLDEN_BUTTERFLY_CHANCE;
  return { rewardItem, pearls, golden };
}

/** Rolled on every harvest. Only one group passes by at a time, besides those waiting. `pearlLure` adds to the chance of Pearls. */
export function maybeSpawnButterfly(
  state: GameState,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
  pearlLure = 0,
): boolean {
  if (!isSatchelUnlocked(state) || state.butterflies.some((b) => !b.waiting)) return false;
  const withPearls = rng() >= getButterflyChance(state);
  if (withPearls && rng() >= getPearlButterflyChance(state) + pearlLure) return false;

  const count = !withPearls && areSwarmsUnlocked(state) && rng() < BUTTERFLY_SWARM_CHANCE ? BUTTERFLY_SWARM_SIZE : 1;
  const fromLeft = rng() < 0.5;
  for (let i = 0; i < count; i++) {
    const loot = rollButterflyLoot(state, rng, withPearls);
    state.butterflies.push({
      ...loot,
      x: fromLeft ? 0.06 + i * 0.05 : 0.94 - i * 0.05,
      y: 0.24 + rng() * 0.44,
      vx: (fromLeft ? 1 : -1) * (0.065 + rng() * 0.025),
      vy: (rng() - 0.5) * 0.03,
      timeLeft: BUTTERFLY_DURATION_SECONDS,
      waiting: false,
    });
    state.lifetime.butterfliesSeen += 1;
    events.push({ kind: 'butterfly_spawn', rewardItem: loot.rewardItem });
  }
  return true;
}

/** A Butterfly that stays until it is caught, whatever the shelter. */
export function addWaitingButterfly(state: GameState): void {
  state.butterflies.push({
    x: 0.5,
    y: 0.4,
    vx: WAITING_SPEED,
    vy: 0.01,
    timeLeft: BUTTERFLY_DURATION_SECONDS,
    rewardItem: ACTIVE_ITEM_ORDER[0],
    pearls: 0,
    golden: false,
    waiting: true,
  });
  state.lifetime.butterfliesSeen += 1;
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
  const { rewardItem, golden, x, y } = butterfly;
  const amount = golden ? GOLDEN_BUTTERFLY_LOOT : 1;
  const pearls = butterfly.pearls * amount;
  state.butterflies.splice(index, 1);
  state.itemStock[rewardItem] = getItemStock(state, rewardItem) + amount;
  state.pearls += pearls;
  state.totalPearls += pearls;
  state.lifetime.butterfliesCaught += 1;
  events.push({ kind: 'butterfly_catch', rewardItem, amount, pearls, golden, x, y });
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

export function advanceActiveItems(state: GameState, dt: number): void {
  for (const id of ACTIVE_ITEM_ORDER) {
    if (state.itemActiveTimers[id] > 0) {
      state.itemActiveTimers[id] = Math.max(0, state.itemActiveTimers[id] - dt);
    }
  }
}
