import { describe, expect, it } from 'vitest';
import {
  BOSS_HOLD_STRIKE_MS,
  BOSS_ORDER,
  BOSS_SKILL_FACTOR,
  BOSSES,
  getBossFightSeconds,
  getBossMaxHp,
} from './config';
import {
  BOSS_FIGHTS,
  DECOY_MULTIPLIER,
  EXPOSED_MULTIPLIER,
  GUARD_LEAK,
  RUPTURE_SECONDS,
  STUN_SECONDS,
  WEAK_POINT_MULTIPLIER,
  WEAK_POINT_RADIUS,
} from './config/bossFights';
import {
  createBossFight,
  getFightStars,
  isInZone,
  stepBossFight,
  type BossFight,
  type BossFightEvent,
  type DangerZone,
  type FightInput,
  type WeakPoint,
} from './bossFight';
import {
  createIdleThumb,
  createRng,
  createThumb,
  DECENT,
  EXCELLENT,
  measureFactor,
} from './bossFight/testPlayers';
import { SWAY_WIDTH } from './bossFight/weakPoints';
import { createInitialState, getScytheDamage } from './simulation';
import type { BossId } from './types';

const LIFTED: FightInput = { x: 0, y: 0, holding: false };
const PRESSED: FightInput = { x: 0, y: 0, holding: true };

function run(fight: BossFight, input: FightInput, seconds: number, dt = 1 / 60): BossFightEvent[] {
  const state = createInitialState();
  const rng = createRng(1);
  const events: BossFightEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    events.push(...stepBossFight(fight, state, input, dt, rng));
  }
  return events;
}

/** A boss that does nothing by itself and cannot be killed by accident. */
function createQuietFight(bossId: BossId = 'amber_marmot'): BossFight {
  const fight = createBossFight(bossId);
  fight.maxHp = 1e6;
  fight.hp = 1e6;
  fight.regenPerSecond = 0;
  fight.weakWait = 1e6;
  fight.guardWait = 1e6;
  fight.morselWait = 1e6;
  for (const timer of fight.zoneTimers) timer.wait = 1e6;
  return fight;
}

/** Second phase, where the lesson bosses use their new idea, just as quiet. */
function createQuietSecondPhase(bossId: BossId): BossFight {
  const fight = createQuietFight(bossId);
  fight.hp = fight.maxHp * fight.phases[1].below * 0.95;
  run(fight, LIFTED, 0.01, 0.01);
  expect(fight.phaseIndex).toBe(1);
  fight.weakWait = 1e6;
  fight.guardWait = 1e6;
  fight.morselWait = 1e6;
  for (const timer of fight.zoneTimers) timer.wait = 1e6;
  return fight;
}

function addWeakPoint(fight: BossFight, extra: Partial<WeakPoint> = {}): WeakPoint {
  const point: WeakPoint = {
    id: fight.nextId++,
    order: 0,
    fake: false,
    disguised: false,
    x: 0,
    y: 0,
    radius: 0.17,
    hits: 3,
    maxHits: 3,
    age: 0,
    life: 10,
    home: { x: 0, y: 0 },
    origin: { x: 0, y: 0 },
    ...extra,
  };
  fight.weakPoints.push(point);
  return point;
}

function addZone(fight: BossFight, extra: Partial<DangerZone> = {}): void {
  fight.zones.push({
    id: fight.nextId++,
    x: 0,
    y: 0,
    shape: { kind: 'circle', radius: 0.3 },
    angle: 0,
    age: 0,
    telegraph: 0.9,
    struck: false,
    ...extra,
  });
}

function strikeOnce(fight: BossFight): Extract<BossFightEvent, { kind: 'strike' }> {
  fight.strikeWait = 0;
  const strike = stepBossFight(fight, createInitialState(), PRESSED, 0.001, () => 0.5).find(
    (e) => e.kind === 'strike',
  );
  if (strike?.kind !== 'strike') throw new Error('No strike landed');
  return strike;
}

describe('Boss fight content', () => {
  it('describes a playable fight for every boss, with phases in descending order', () => {
    for (const id of BOSS_ORDER) {
      const { phases, rupture } = BOSS_FIGHTS[id];
      expect(phases[0].below, id).toBe(1);
      phases.forEach((phase, i) => {
        if (i > 0) expect(phase.below, id).toBeLessThan(phases[i - 1].below);
        expect(phase.weak.count + (phase.weak.decoys ?? 0), id).toBeLessThanOrEqual(phase.weak.spots.length);
        for (const zone of phase.zones ?? []) expect(zone.telegraph ?? 0.9, id).toBeGreaterThanOrEqual(0.9);
      });
      expect(rupture.multiplier, id).toBeGreaterThanOrEqual(2);
    }
    expect(BOSS_FIGHTS.amber_dragon.phases).toHaveLength(3);
  });

  it('keeps every weak point on a phone screen', () => {
    // The arena is a little over two standard boss widths wide
    const halfScreen = 1.04;
    for (const id of BOSS_ORDER) {
      const { size = 1, phases } = BOSS_FIGHTS[id];
      for (const { weak, roam } of phases) {
        const farthest = Math.max(...weak.spots.map(([x]) => Math.abs(x)));
        const reach = farthest + (roam?.range ?? 0) + (weak.motion?.kind === 'sway' ? SWAY_WIDTH : 0);
        expect((reach + (weak.radius ?? WEAK_POINT_RADIUS) * 0.75) * size, id).toBeLessThan(halfScreen);
      }
    }
  });

  it('teaches weak points alone with the first boss', () => {
    const { phases } = BOSS_FIGHTS.amber_marmot;
    for (const phase of phases) expect(Object.keys(phase).sort()).toEqual(['below', 'weak']);
  });

  it('opens the other lesson bosses with weak points alone, before the new idea', () => {
    for (const id of BOSS_ORDER.slice(1, 6)) {
      const [first, second] = BOSS_FIGHTS[id].phases;
      expect(Object.keys(first).sort(), id).toEqual(['below', 'weak']);
      expect(first.weak.decoys, id).toBeUndefined();
      expect(second.below, id).toBeGreaterThanOrEqual(0.5);
    }
  });
});

describe('Strikes', () => {
  it('keeps the same pace at any frame rate', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.05]) {
      const strikes = run(createQuietFight(), PRESSED, 10, dt).filter((e) => e.kind === 'strike').length;
      expect(Math.abs(strikes - 10_000 / BOSS_HOLD_STRIKE_MS)).toBeLessThanOrEqual(1.5);
    }
  });

  it('does nothing while the thumb is lifted', () => {
    const fight = createQuietFight();
    expect(run(fight, LIFTED, 2)).toEqual([]);
    expect(fight.hp).toBe(fight.maxHp);
  });

  it('multiplies the damage on weak points and fills the gauge', () => {
    const base = getScytheDamage(createInitialState());
    const fight = createQuietFight();
    expect(strikeOnce(fight)).toMatchObject({ on: 'body', damage: base });
    addWeakPoint(fight);
    expect(strikeOnce(fight)).toMatchObject({ on: 'weak', damage: base * WEAK_POINT_MULTIPLIER });
    expect(fight.gauge).toBe(1);
  });

  it('punishes decoys', () => {
    const fight = createQuietFight('copper_fox');
    fight.gauge = 5;
    addWeakPoint(fight, { fake: true });
    expect(strikeOnce(fight)).toMatchObject({
      on: 'decoy',
      damage: getScytheDamage(createInitialState()) * DECOY_MULTIPLIER,
    });
    expect(fight.gauge).toBeLessThan(5);
    expect(fight.weakPoints).toHaveLength(0);
  });

  it('only opens the next point of an ordered series', () => {
    const fight = createQuietFight('silk_spider');
    addWeakPoint(fight, { order: 0, x: 0.6, home: { x: 0.6, y: 0 }, origin: { x: 0.6, y: 0 } });
    addWeakPoint(fight, { order: 1 });
    expect(strikeOnce(fight).on).toBe('body');
    fight.weakPoints.shift();
    expect(strikeOnce(fight).on).toBe('weak');
  });

  it('breaks a guard faster on weak points, then leaves the boss exposed', () => {
    const base = getScytheDamage(createInitialState());
    const fight = createQuietFight('granary_rat_king');
    fight.guard = { hits: 5, maxHits: 5 };
    expect(strikeOnce(fight)).toMatchObject({ on: 'guard', damage: base * GUARD_LEAK });
    expect(fight.guard?.hits).toBe(4);
    addWeakPoint(fight);
    strikeOnce(fight);
    strikeOnce(fight);
    expect(fight.guard).toBeNull();
    fight.weakPoints = [];
    expect(strikeOnce(fight).damage).toBeCloseTo(base * EXPOSED_MULTIPLIER);
  });
});

describe('Danger zones', () => {
  it('stuns the thumb that stays inside, after the warning', () => {
    const fight = createQuietFight('orchard_boar');
    addZone(fight);
    expect(run(fight, PRESSED, 0.85).some((e) => e.kind === 'stun')).toBe(false);
    expect(run(fight, PRESSED, 0.1).some((e) => e.kind === 'stun')).toBe(true);
    expect(run(fight, PRESSED, STUN_SECONDS - 0.1).some((e) => e.kind === 'strike')).toBe(false);
    expect(run(fight, PRESSED, 0.3).some((e) => e.kind === 'strike')).toBe(true);
    expect(fight.zoneHits).toBe(1);
  });

  it('spares a thumb that slid away or was lifted', () => {
    for (const input of [{ x: 0.5, y: 0, holding: true }, LIFTED]) {
      const fight = createQuietFight('orchard_boar');
      addZone(fight);
      run(fight, input, 1.5);
      expect(fight.zoneHits).toBe(0);
      expect(fight.zones).toHaveLength(0);
    }
  });

  it('knows the inside of every shape', () => {
    const zone = (shape: DangerZone['shape'], angle = 0): DangerZone => ({
      id: 1, x: 0, y: 0, shape, angle, age: 0, telegraph: 1, struck: false,
    });
    const row = zone({ kind: 'band', half: 0.2, direction: 'row' });
    expect(isInZone(row, { x: 0.9, y: 0.1 })).toBe(true);
    expect(isInZone(row, { x: 0, y: 0.3 })).toBe(false);
    const column = zone({ kind: 'band', half: 0.2, direction: 'column' }, Math.PI / 2);
    expect(isInZone(column, { x: 0.1, y: 0.9 })).toBe(true);
    expect(isInZone(column, { x: 0.3, y: 0 })).toBe(false);
    const ring = zone({ kind: 'ring', radius: 0.3 });
    expect(isInZone(ring, { x: 0.1, y: 0 })).toBe(false);
    expect(isInZone(ring, { x: 0.5, y: 0 })).toBe(true);
  });
});

describe('Morsels, Rupture and phases', () => {
  it('heals the boss unless the thumb catches the morsel', () => {
    const morsel = () => ({ id: 1, x: -1, y: 0, origin: { x: -1, y: 0 }, age: 0 });
    const missed = createQuietSecondPhase('golden_crow');
    const before = missed.hp;
    missed.morsels = [morsel()];
    expect(run(missed, LIFTED, 3).some((e) => e.kind === 'morsel_eaten')).toBe(true);
    expect(missed.hp).toBeGreaterThan(before);

    const caught = createQuietSecondPhase('golden_crow');
    caught.morsels = [morsel()];
    const events = run(caught, { x: -0.8, y: -0.1, holding: true }, 3);
    expect(events.some((e) => e.kind === 'morsel_caught')).toBe(true);
    expect(events.some((e) => e.kind === 'morsel_eaten')).toBe(false);
  });

  it('dazes the boss once the gauge is full and counts the Rupture', () => {
    const state = createInitialState();
    const fight = createQuietFight();
    fight.gauge = fight.gaugeMax - 1;
    addWeakPoint(fight);
    addZone(fight, { x: 5 });
    const events = stepBossFight(fight, state, PRESSED, 0.01, () => 0.5);
    expect(events.map((e) => e.kind)).toContain('rupture');
    expect(state.lifetime.ruptures).toBe(1);
    expect(fight.zones).toHaveLength(0);
    expect(strikeOnce(fight)).toMatchObject({
      on: 'rupture',
      damage: getScytheDamage(state) * BOSS_FIGHTS.amber_marmot.rupture.multiplier,
    });
  });

  it('delays the attacks of a dazed boss without cancelling them', () => {
    const fight = createQuietSecondPhase('orchard_boar');
    fight.zoneTimers[0].wait = 1;
    fight.gauge = fight.gaugeMax;
    run(fight, LIFTED, RUPTURE_SECONDS + 0.5);
    expect(fight.dazedLeft).toBe(0);
    expect(fight.zones).toHaveLength(0);
    run(fight, LIFTED, 0.7);
    expect(fight.zones).toHaveLength(1);
  });

  it('goes through every phase and never comes back to the previous one', () => {
    const fight = createQuietFight('amber_dragon');
    fight.hp = fight.maxHp * 0.6;
    expect(run(fight, LIFTED, 0.1)).toContainEqual({ kind: 'phase', index: 1 });
    fight.hp = fight.maxHp * 0.9;
    run(fight, LIFTED, 0.1);
    expect(fight.phaseIndex).toBe(1);
    fight.hp = fight.maxHp * 0.3;
    expect(run(fight, LIFTED, 0.1)).toContainEqual({ kind: 'phase', index: 2 });
  });
});

describe('End of a fight', () => {
  it('is lost when the timer runs out', () => {
    const fight = createBossFight('amber_marmot');
    expect(run(fight, LIFTED, fight.duration + 0.1).at(-1)).toEqual({ kind: 'defeat' });
    expect(getFightStars(fight)).toBe(0);
    expect(run(fight, PRESSED, 1)).toEqual([]);
  });

  it('gives one to three stars', () => {
    const win = (timeLeft: number, zoneHits: number) => {
      const fight = createBossFight('orchard_boar');
      Object.assign(fight, { hp: 0.1, timeLeft, zoneHits });
      strikeOnce(fight);
      expect(fight.status).toBe('victory');
      return getFightStars(fight);
    };
    expect(win(getBossFightSeconds('orchard_boar') * 0.2, 0)).toBe(1);
    expect(win(getBossFightSeconds('orchard_boar') * 0.5, 1)).toBe(2);
    expect(win(getBossFightSeconds('orchard_boar') * 0.5, 0)).toBe(3);
  });

  it('starts from the HP of the config and plays the same with the same dice', () => {
    const play = () => {
      const fight = createBossFight('copper_fox');
      expect(fight.maxHp).toBe(getBossMaxHp('copper_fox'));
      run(fight, PRESSED, 12);
      return fight;
    };
    expect(play()).toEqual(play());
  });
});

describe('What skill brings', () => {
  it.each(BOSS_ORDER.map((id) => [BOSSES[id].order, id] as const))('boss %i, %s', (_order, id) => {
    const idle = measureFactor(id, createIdleThumb, 1, 24);
    const decent = measureFactor(id, (rng) => createThumb(DECENT, rng), BOSS_SKILL_FACTOR, 24);
    const excellent = measureFactor(id, (rng) => createThumb(EXCELLENT, rng), 3, 24);
    expect(idle).toBeGreaterThan(0.8);
    expect(idle).toBeLessThan(1.3);
    expect(decent).toBeGreaterThan(BOSS_SKILL_FACTOR * 0.88);
    expect(decent).toBeLessThan(BOSS_SKILL_FACTOR * 1.2);
    expect(excellent).toBeGreaterThan(decent * 1.1);
    expect(excellent).toBeLessThan(3.1);
  });
});
