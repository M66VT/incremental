/** One Boss fight, step by step. Pure: the thumb and the dice come in, events come out. */
import { BOSS_HOLD_STRIKE_MS, getBossFightSeconds, getBossMaxHp, getBossRegenPerSecond } from '../config';
import {
  BOSS_FIGHTS,
  DECOY_GAUGE_LOSS,
  DECOY_MULTIPLIER,
  EXPOSED_MULTIPLIER,
  EXPOSED_SECONDS,
  FAST_WIN_SHARE,
  GUARD_LEAK,
  GUARD_WEAK_POINT_HITS,
  MORSEL_FLIGHT_SECONDS,
  MORSEL_GAUGE,
  MORSEL_RADIUS,
  ORDERED_SERIES_GAUGE,
  RUPTURE_SECONDS,
  STUN_IMMUNITY_SECONDS,
  STUN_SECONDS,
  WEAK_POINT_MULTIPLIER,
} from '../config/bossFights';
import type { BossPhaseConfig } from '../config/bossFights';
import { rollScytheStrike } from '../simulation/stats';
import type { BossId, GameState } from '../types';
import type { BossFight, BossFightEvent, FightInput, Morsel, Point, StrikeKind } from './types';
import { closeBatch, getWeakPointAt, stepWeakPoints } from './weakPoints';
import { createZoneTimers, stepZones } from './zones';

const FIRST_WEAK_POINT_SECONDS = 0.6;
const HOP_SPEED = 2.6; // Boss widths per second
const MOUTH: Point = { x: 0, y: -0.26 };
const ARENA_EDGE = 1;

function getPhase(fight: BossFight): BossPhaseConfig {
  return fight.phases[fight.phaseIndex];
}

/** Clears the arena and starts every countdown of the phase again. */
function restartPhase(fight: BossFight): void {
  const { zones, morsels, guard, roam } = getPhase(fight);
  fight.phaseAge = 0;
  fight.hopTarget = 0;
  fight.hopWait = roam?.every ?? 0;
  fight.weakPoints = [];
  fight.weakWait = FIRST_WEAK_POINT_SECONDS;
  fight.zones = [];
  fight.zoneTimers = createZoneTimers(zones);
  fight.morsels = [];
  fight.morselWait = (morsels?.every ?? 0) * 0.5;
  fight.guard = null;
  fight.guardWait = (guard?.every ?? 0) * 0.5;
}

export function createBossFight(bossId: BossId): BossFight {
  const maxHp = getBossMaxHp(bossId);
  const config = BOSS_FIGHTS[bossId];
  const duration = getBossFightSeconds(bossId);
  const fight: BossFight = {
    bossId,
    status: 'fighting',
    hp: maxHp,
    maxHp,
    regenPerSecond: getBossRegenPerSecond(bossId),
    duration,
    timeLeft: duration,
    phaseIndex: 0,
    phaseAge: 0,
    phases: config.phases,
    body: { x: 0, y: 0 },
    hopTarget: 0,
    hopWait: 0,
    weakPoints: [],
    weakWait: 0,
    zones: [],
    zoneTimers: [],
    morsels: [],
    morselWait: 0,
    guard: null,
    guardWait: 0,
    exposedLeft: 0,
    gauge: 0,
    gaugeMax: config.rupture.hits,
    dazedLeft: 0,
    stunLeft: 0,
    immuneLeft: 0,
    strikeWait: 0,
    strikes: 0,
    zoneHits: 0,
    ruptures: 0,
    nextId: 1,
  };
  restartPhase(fight);
  return fight;
}

/** 1: won. 2: with a third of the time left. 3: and without a single blow taken. */
export function getFightStars(fight: BossFight): number {
  if (fight.status !== 'victory') return 0;
  if (fight.timeLeft < fight.duration * FAST_WIN_SHARE) return 1;
  return fight.zoneHits > 0 ? 2 : 3;
}

function stepBody(fight: BossFight, dt: number, rng: () => number): void {
  const { roam } = getPhase(fight);
  let target = 0;
  if (roam?.kind === 'sway') {
    target = Math.sin((fight.phaseAge / roam.every) * Math.PI * 2) * roam.range;
  } else if (roam?.kind === 'hop') {
    fight.hopWait -= dt;
    if (fight.hopWait <= 0) {
      const places = [-roam.range, 0, roam.range].filter((x) => x !== fight.hopTarget);
      fight.hopTarget = places[Math.floor(rng() * places.length)];
      fight.hopWait += roam.every;
    }
    target = fight.hopTarget;
  }
  const move = HOP_SPEED * dt;
  fight.body.x += Math.max(-move, Math.min(move, target - fight.body.x));
}

function stepMorsels(
  fight: BossFight,
  input: FightInput,
  dt: number,
  rng: () => number,
  events: BossFightEvent[],
): void {
  const { morsels: pattern } = getPhase(fight);
  if (!pattern) return;
  fight.morselWait -= dt;
  if (fight.morselWait <= 0) {
    fight.morselWait += pattern.every;
    for (let i = 0; i < pattern.count; i++) {
      const side = (i + (rng() < 0.5 ? 0 : 1)) % 2 === 0 ? -1 : 1;
      const origin = { x: side * ARENA_EDGE, y: rng() * 0.9 - 0.5 };
      // They leave one after the other, so that one thumb can catch them all
      fight.morsels.push({ id: fight.nextId++, ...origin, origin, age: -i * 0.45 });
    }
  }
  const mouth = { x: fight.body.x + MOUTH.x, y: fight.body.y + MOUTH.y };
  const canCatch = input.holding && fight.stunLeft <= 0;
  const left: Morsel[] = [];
  for (const morsel of fight.morsels) {
    morsel.age += dt;
    const t = Math.max(0, morsel.age / MORSEL_FLIGHT_SECONDS);
    morsel.x = morsel.origin.x + (mouth.x - morsel.origin.x) * t;
    morsel.y = morsel.origin.y + (mouth.y - morsel.origin.y) * t - Math.sin(t * Math.PI) * 0.12;
    const at = { x: morsel.x, y: morsel.y };
    if (t >= 1) {
      const healed = Math.min(fight.maxHp - fight.hp, fight.maxHp * pattern.heal);
      fight.hp += healed;
      events.push({ kind: 'morsel_eaten', healed, ...at });
    } else if (t > 0 && canCatch && Math.hypot(at.x - input.x, at.y - input.y) <= MORSEL_RADIUS) {
      fight.gauge = Math.min(fight.gaugeMax, fight.gauge + MORSEL_GAUGE);
      events.push({ kind: 'morsel_caught', ...at });
    } else {
      left.push(morsel);
    }
  }
  fight.morsels = left;
}

function stepGuard(fight: BossFight, dt: number, events: BossFightEvent[]): void {
  const { guard: pattern } = getPhase(fight);
  if (!pattern || fight.guard || fight.exposedLeft > 0) return;
  fight.guardWait -= dt;
  if (fight.guardWait > 0) return;
  fight.guard = { hits: pattern.hits, maxHits: pattern.hits };
  fight.guardWait = pattern.every;
  events.push({ kind: 'guard_up' });
}

/** What the thumb touches: returns the kind of hit and its damage multiplier. */
function resolveContact(
  fight: BossFight,
  at: Point,
  events: BossFightEvent[],
): { on: StrikeKind; multiplier: number } {
  if (fight.dazedLeft > 0) {
    return { on: 'rupture', multiplier: BOSS_FIGHTS[fight.bossId].rupture.multiplier };
  }
  const { weak } = getPhase(fight);
  const point = getWeakPointAt(fight, at);
  const where = point && { x: point.x, y: point.y };
  let on: StrikeKind = 'body';
  let multiplier = 1;
  if (point && where && point.fake) {
    on = 'decoy';
    multiplier = DECOY_MULTIPLIER;
    fight.gauge = Math.max(0, fight.gauge - DECOY_GAUGE_LOSS);
    fight.weakPoints = fight.weakPoints.filter((p) => p !== point);
    events.push({ kind: 'decoy_break', ...where });
  } else if (point && where) {
    on = 'weak';
    multiplier = WEAK_POINT_MULTIPLIER;
    point.hits -= 1;
    fight.gauge += 1;
    if (point.hits <= 0) {
      fight.weakPoints = fight.weakPoints.filter((p) => p !== point);
      events.push({ kind: 'weak_break', ...where });
      if (fight.weakPoints.every((p) => p.fake)) {
        closeBatch(fight, weak);
        if (weak.ordered) {
          fight.gauge += ORDERED_SERIES_GAUGE;
          events.push({ kind: 'series_done', ...where });
        }
      }
    }
  }

  if (fight.guard) {
    fight.guard.hits -= on === 'weak' ? GUARD_WEAK_POINT_HITS : 1;
    multiplier *= GUARD_LEAK;
    if (fight.guard.hits <= 0) {
      fight.guard = null;
      fight.exposedLeft = EXPOSED_SECONDS;
      events.push({ kind: 'guard_break' });
    }
    if (on === 'body') on = 'guard';
  } else if (fight.exposedLeft > 0) {
    multiplier *= EXPOSED_MULTIPLIER;
  }
  return { on, multiplier };
}

function strike(
  fight: BossFight,
  state: GameState,
  input: FightInput,
  rng: () => number,
  events: BossFightEvent[],
): void {
  const { damage, crit } = rollScytheStrike(state, rng, 'player', fight.strikes);
  fight.strikes += 1;
  const { on, multiplier } = resolveContact(fight, input, events);
  const dealt = damage * multiplier;
  fight.hp = Math.max(0, fight.hp - dealt);
  events.push({ kind: 'strike', damage: dealt, crit, on, x: input.x, y: input.y });
}

function startRupture(fight: BossFight, state: GameState, events: BossFightEvent[]): void {
  fight.gauge = 0;
  fight.dazedLeft = RUPTURE_SECONDS;
  fight.exposedLeft = 0;
  fight.ruptures += 1;
  state.lifetime.ruptures += 1;
  fight.guard = null;
  fight.weakPoints = [];
  fight.zones = [];
  for (const timer of fight.zoneTimers) timer.volleyLeft = 0;
  fight.morsels = [];
  events.push({ kind: 'rupture' });
}

/** Everything the boss does, unless it is dazed. */
function stepBoss(
  fight: BossFight,
  input: FightInput,
  dt: number,
  rng: () => number,
  events: BossFightEvent[],
): void {
  if (fight.dazedLeft > 0) {
    fight.dazedLeft = Math.max(0, fight.dazedLeft - dt);
    if (fight.dazedLeft === 0) {
      // The other countdowns resume where they stopped: Ruptures delay the attacks, never cancel them
      fight.weakWait = FIRST_WEAK_POINT_SECONDS;
      events.push({ kind: 'rupture_end' });
    }
    return;
  }
  fight.phaseAge += dt;
  const phase = getPhase(fight);
  stepBody(fight, dt, rng);
  stepWeakPoints(fight, phase.weak, dt, rng);
  stepMorsels(fight, input, dt, rng, events);
  stepGuard(fight, dt, events);
  const hit = stepZones(fight, phase.zones ?? [], input, dt, rng, events);
  if (hit && input.holding && fight.immuneLeft <= 0) {
    fight.zoneHits += 1;
    fight.stunLeft = STUN_SECONDS;
    fight.immuneLeft = STUN_SECONDS + STUN_IMMUNITY_SECONDS;
    events.push({ kind: 'stun', x: input.x, y: input.y });
  }
}

export function stepBossFight(
  fight: BossFight,
  state: GameState,
  input: FightInput,
  dt: number,
  rng: () => number = Math.random,
): BossFightEvent[] {
  const events: BossFightEvent[] = [];
  if (fight.status !== 'fighting' || dt <= 0) return events;

  fight.timeLeft = Math.max(0, fight.timeLeft - dt);
  fight.hp = Math.min(fight.maxHp, fight.hp + fight.regenPerSecond * dt);
  fight.stunLeft = Math.max(0, fight.stunLeft - dt);
  fight.immuneLeft = Math.max(0, fight.immuneLeft - dt);
  fight.exposedLeft = Math.max(0, fight.exposedLeft - dt);
  stepBoss(fight, input, dt, rng, events);

  // The leftover of a step counts for the next strike: the pace never depends on the frame rate
  fight.strikeWait -= dt;
  if (!input.holding || fight.stunLeft > 0) fight.strikeWait = Math.max(0, fight.strikeWait);
  while (input.holding && fight.stunLeft <= 0 && fight.strikeWait <= 0 && fight.hp > 0) {
    fight.strikeWait += BOSS_HOLD_STRIKE_MS / 1000;
    strike(fight, state, input, rng, events);
  }

  if (fight.hp <= 0) {
    fight.status = 'victory';
    events.push({ kind: 'victory' });
    return events;
  }
  if (fight.timeLeft <= 0) {
    fight.status = 'defeat';
    events.push({ kind: 'defeat' });
    return events;
  }

  const next = fight.phases[fight.phaseIndex + 1];
  if (next && fight.hp <= fight.maxHp * next.below && fight.dazedLeft <= 0) {
    fight.phaseIndex += 1;
    restartPhase(fight);
    events.push({ kind: 'phase', index: fight.phaseIndex });
  }
  if (fight.dazedLeft <= 0 && fight.gauge >= fight.gaugeMax) startRupture(fight, state, events);
  return events;
}
