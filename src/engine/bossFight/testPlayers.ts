/** Simulated thumbs used to measure what skill brings to a Boss fight. Tests only. */
import { BOSS_FIGHT_SECONDS } from '../config';
import { MORSEL_FLIGHT_SECONDS } from '../config/bossFights';
import { createInitialState, getEstimatedBossDps } from '../simulation';
import type { BossId } from '../types';
import { createBossFight, stepBossFight } from './fight';
import type { BossFight, FightInput, Point, WeakPoint } from './types';
import { getNextInOrder } from './weakPoints';
import { isInZone } from './zones';

export interface PlayerSkill {
  reaction: number; // Seconds before anything new is noticed
  speed: number; // Boss widths per second
  jitter: number; // Aiming error, in boss widths
  dodge: number; // Chance to step out of a zone
  miss: number; // Chance to overlook a weak point, a morsel, or to believe a decoy
}

export const DECENT: PlayerSkill = { reaction: 0.42, speed: 2.2, jitter: 0.06, dodge: 0.75, miss: 0.15 };
export const EXCELLENT: PlayerSkill = { reaction: 0.2, speed: 5, jitter: 0.02, dodge: 1, miss: 0 };

export type Thumb = (fight: BossFight, dt: number) => FightInput;

/** Holds one place on the boss and never moves. */
export function createIdleThumb(rng: () => number): Thumb {
  const input = { x: (rng() - 0.5) * 0.4, y: (rng() - 0.5) * 0.4, holding: true };
  return () => input;
}

const SAFE_PLACES: readonly Point[] = [-0.7, -0.45, -0.2, 0, 0.2, 0.45, 0.7].flatMap((x) =>
  [-0.5, -0.25, 0, 0.25, 0.5].map((y) => ({ x, y })),
);

export function createThumb(skill: PlayerSkill, rng: () => number): Thumb {
  const at: Point = { x: 0, y: 0 };
  /** What the player made of each thing on screen, decided once. */
  const luck = new Map<number, number>();
  const roll = (id: number): number => {
    const known = luck.get(id);
    if (known !== undefined) return known;
    const value = rng();
    luck.set(id, value);
    return value;
  };
  const distance = (p: Point) => Math.hypot(p.x - at.x, p.y - at.y);
  const closest = <T extends Point>(points: readonly T[]): T | null =>
    points.reduce<T | null>((best, p) => (!best || distance(p) < distance(best) ? p : best), null);

  return (fight, dt) => {
    const feared = fight.zones.filter(
      (z) => !z.struck && z.age > skill.reaction && roll(z.id) < skill.dodge,
    );
    const isSafe = (p: Point) => feared.every((z) => !isInZone(z, p));
    const next = getNextInOrder(fight);
    const wanted = (p: WeakPoint) =>
      p.age > skill.reaction && (p.fake ? roll(p.id) < skill.miss : roll(p.id) >= skill.miss);
    const weak = closest((next ? [next] : fight.weakPoints).filter((p) => wanted(p) && isSafe(p)));
    const morsel = fight.morsels.find(
      (m) => m.age > MORSEL_FLIGHT_SECONDS * 0.45 && roll(m.id) >= skill.miss && isSafe(m),
    );

    let target: Point = morsel ?? weak ?? at;
    if (!isSafe(target)) target = closest(SAFE_PLACES.filter(isSafe)) ?? at;
    const d = distance(target);
    const move = Math.min(d, skill.speed * dt);
    if (d > skill.jitter) {
      at.x += ((target.x - at.x) / d) * move;
      at.y += ((target.y - at.y) / d) * move;
    }
    // A thumb that cannot get out in time is lifted
    const caught = feared.some((z) => isInZone(z, at) && z.telegraph - z.age < 0.06);
    return { ...at, holding: !caught };
  };
}

/** Seeded dice (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 1 / 60;

/**
 * Damage of a simulated player, compared with the DPS announced before the fight. Average over `runs` fights. The boss gets the HP that `expected` times the base DPS removes in one
 * fight, so that every phase is played. HP given back by morsels counts against the player.
 */
export function measureFactor(
  bossId: BossId,
  createPlayer: (rng: () => number) => Thumb,
  expected: number,
  runs = 40,
): number {
  let total = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const state = createInitialState();
    state.upgrades.scythe_damage = 20;
    const base = getEstimatedBossDps(state);
    const fight = createBossFight(bossId);
    fight.maxHp = base * BOSS_FIGHT_SECONDS * expected;
    fight.hp = fight.maxHp;
    fight.regenPerSecond = 0;
    const thumb = createPlayer(createRng(seed * 7919));
    const rng = createRng(seed);
    let net = 0;
    while (fight.status === 'fighting') {
      for (const event of stepBossFight(fight, state, thumb(fight, STEP), STEP, rng)) {
        if (event.kind === 'strike') net += event.damage;
        if (event.kind === 'morsel_eaten') net -= event.healed;
      }
    }
    total += net / (base * (BOSS_FIGHT_SECONDS - fight.timeLeft));
  }
  return total / runs;
}
