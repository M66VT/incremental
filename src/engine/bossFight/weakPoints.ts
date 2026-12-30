/** Weak points: batches, movement, disguise and order. */
import { WEAK_POINT_RADIUS } from '../config/bossFights';
import type { WeakPattern } from '../config/bossFights';
import type { BossFight, Point, WeakPoint } from './types';

const SWAP_SECONDS = 0.45;
export const SWAY_WIDTH = 0.12;
const AIM_ASSIST = 0.05; // A thumb is wider than a dot

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function openBatch(fight: BossFight, pattern: WeakPattern, rng: () => number): void {
  const total = Math.min(pattern.spots.length, pattern.count + (pattern.decoys ?? 0));
  shuffle(pattern.spots, rng)
    .slice(0, total)
    .forEach(([x, y], i) => {
      fight.weakPoints.push({
        id: fight.nextId++,
        order: i,
        fake: i >= pattern.count,
        disguised: false,
        x: fight.body.x + x,
        y: fight.body.y + y,
        radius: pattern.radius ?? WEAK_POINT_RADIUS,
        hits: pattern.hits,
        maxHits: pattern.hits,
        age: 0,
        life: pattern.life,
        home: { x, y },
        origin: { x, y },
      });
    });
}

/** Every point takes the place of the next one, and nothing tells them apart any more. */
function swapPlaces(points: WeakPoint[]): void {
  const homes = points.map((p) => p.home);
  points.forEach((point, i) => {
    point.origin = point.home;
    point.home = homes[(i + 1) % homes.length];
    point.disguised = true;
  });
}

function place(point: WeakPoint, body: Point, pattern: WeakPattern): void {
  const since = pattern.disguiseAfter === undefined ? SWAP_SECONDS : point.age - pattern.disguiseAfter;
  const t = Math.max(0, Math.min(1, since / SWAP_SECONDS));
  const ease = t * t * (3 - 2 * t);
  let x = point.origin.x + (point.home.x - point.origin.x) * ease;
  let y = point.origin.y + (point.home.y - point.origin.y) * ease;
  const motion = pattern.motion;
  if (motion?.kind === 'orbit') {
    const angle = motion.speed * point.age;
    [x, y] = [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
  } else if (motion?.kind === 'sway') {
    x += Math.sin(point.age * motion.speed + point.order * 2) * SWAY_WIDTH;
  }
  point.x = body.x + x;
  point.y = body.y + y;
}

export function stepWeakPoints(
  fight: BossFight,
  pattern: WeakPattern,
  dt: number,
  rng: () => number,
): void {
  if (fight.weakPoints.length === 0) {
    fight.weakWait -= dt;
    if (fight.weakWait <= 0) openBatch(fight, pattern, rng);
    return;
  }
  const { disguiseAfter } = pattern;
  let swapping = false;
  for (const point of fight.weakPoints) {
    const before = point.age;
    point.age += dt;
    if (disguiseAfter !== undefined && before < disguiseAfter && point.age >= disguiseAfter) {
      swapping = true;
    }
  }
  if (swapping) swapPlaces(fight.weakPoints);
  for (const point of fight.weakPoints) place(point, fight.body, pattern);
  if (fight.weakPoints[0].age >= fight.weakPoints[0].life) closeBatch(fight, pattern);
}

export function closeBatch(fight: BossFight, pattern: WeakPattern): void {
  fight.weakPoints = [];
  fight.weakWait = pattern.gap;
}

/** Next point of an ordered series, or `null` when any of them can be hit. */
export function getNextInOrder(fight: BossFight): WeakPoint | null {
  if (!fight.phases[fight.phaseIndex].weak.ordered) return null;
  return fight.weakPoints.reduce<WeakPoint | null>(
    (first, point) => (!first || point.order < first.order ? point : first),
    null,
  );
}

/** Weak point or decoy under the thumb, the closest first. */
export function getWeakPointAt(fight: BossFight, at: Point): WeakPoint | null {
  const next = getNextInOrder(fight);
  let best: WeakPoint | null = null;
  let bestDistance = Infinity;
  for (const point of next ? [next] : fight.weakPoints) {
    const distance = Math.hypot(point.x - at.x, point.y - at.y);
    if (distance <= point.radius + AIM_ASSIST && distance < bestDistance) {
      best = point;
      bestDistance = distance;
    }
  }
  return best;
}
