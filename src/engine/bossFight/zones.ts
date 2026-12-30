/** Danger zones: announced, then struck once. */
import { ZONE_ACTIVE_SECONDS, ZONE_TELEGRAPH_SECONDS } from '../config/bossFights';
import type { ZonePattern, ZoneShape } from '../config/bossFights';
import type { BossFight, BossFightEvent, DangerZone, Point, ZoneTimer } from './types';

const FIRST_ZONE_SHARE = 0.4; // Of the usual delay, when a phase starts
const REACH = { x: 0.5, y: 0.4 }; // Where random zones may fall around the boss

export function createZoneTimers(patterns: readonly ZonePattern[] = []): ZoneTimer[] {
  return patterns.map((pattern, i) => ({
    wait: pattern.every * (FIRST_ZONE_SHARE + i * 0.4),
    volleyLeft: 0,
    volleys: 0,
  }));
}

export function isInZone(zone: DangerZone, at: Point): boolean {
  const dx = at.x - zone.x;
  const dy = at.y - zone.y;
  switch (zone.shape.kind) {
    case 'circle':
      return Math.hypot(dx, dy) <= zone.shape.radius;
    case 'ring':
      return Math.hypot(dx, dy) > zone.shape.radius;
    case 'band':
      return Math.abs(dy * Math.cos(zone.angle) - dx * Math.sin(zone.angle)) <= zone.shape.half;
  }
}

function getAngle(shape: ZoneShape, rng: () => number): number {
  if (shape.kind !== 'band' || shape.direction === 'row') return 0;
  if (shape.direction === 'column') return Math.PI / 2;
  return (rng() < 0.5 ? 1 : -1) * Math.PI * (0.18 + rng() * 0.14);
}

function getAim(
  aim: ZonePattern['aim'],
  volleys: number,
  body: Point,
  thumb: Point,
  rng: () => number,
): Point {
  if (aim === 'body') return { ...body };
  if (aim === 'sides') return { x: rng() < 0.5 ? -0.5 : 0.5, y: 0 };
  if (aim === 'thumb' || (aim === 'mix' && volleys % 2 === 0)) return { x: thumb.x, y: thumb.y };
  return { x: body.x + (rng() * 2 - 1) * REACH.x, y: body.y + (rng() * 2 - 1) * REACH.y };
}

function openZone(
  fight: BossFight,
  pattern: ZonePattern,
  timer: ZoneTimer,
  thumb: Point,
  rng: () => number,
  events: BossFightEvent[],
): void {
  const inVolley = (pattern.count ?? 1) - timer.volleyLeft;
  // A volley aims at the thumb first, then around it
  const aim = getAim(pattern.aim, timer.volleys + inVolley, fight.body, thumb, rng);
  const last = fight.zones[fight.zones.length - 1];
  // The second half to fall is always the one that looked safe
  if (pattern.aim === 'sides' && inVolley > 0 && last) aim.x = -last.x;
  const zone: DangerZone = {
    id: fight.nextId++,
    ...aim,
    shape: pattern.shape,
    angle: getAngle(pattern.shape, rng),
    age: 0,
    telegraph: pattern.telegraph ?? ZONE_TELEGRAPH_SECONDS,
    struck: false,
  };
  fight.zones.push(zone);
  events.push({ kind: 'zone_warn', zone });
}

/** Ages the zones and returns whether one of them has just struck the thumb. */
export function stepZones(
  fight: BossFight,
  patterns: readonly ZonePattern[],
  thumb: Point,
  dt: number,
  rng: () => number,
  events: BossFightEvent[],
): boolean {
  patterns.forEach((pattern, i) => {
    const timer = fight.zoneTimers[i];
    timer.wait -= dt;
    while (timer.wait <= 0) {
      if (timer.volleyLeft === 0) timer.volleyLeft = pattern.count ?? 1;
      openZone(fight, pattern, timer, thumb, rng, events);
      timer.volleyLeft -= 1;
      if (timer.volleyLeft === 0) timer.volleys += 1;
      timer.wait += timer.volleyLeft > 0 ? (pattern.stagger ?? 0) : pattern.every;
    }
  });

  let struckThumb = false;
  for (const zone of fight.zones) {
    zone.age += dt;
    if (zone.struck || zone.age < zone.telegraph) continue;
    zone.struck = true;
    events.push({ kind: 'zone_blow', zone });
    if (isInZone(zone, thumb)) struckThumb = true;
  }
  fight.zones = fight.zones.filter((z) => z.age < z.telegraph + ZONE_ACTIVE_SECONDS);
  return struckThumb;
}
