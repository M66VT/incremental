import { describe, expect, it } from 'vitest';
import { createBossFight, createLessonDirector, stepBossFight, stepLessons } from './bossFight';
import { createRng, createThumb, DECENT } from './bossFight/testPlayers';
import { BOSS_LESSON_ORDER, BOSS_LESSONS, BOSS_ORDER } from './config';
import { createInitialState, getEstimatedBossDps } from './simulation';
import type { BossId, BossLessonId } from './types';

const FRAME = 1 / 60;

/** Plays a fight as the arena does, and notes each lesson with its real length. */
function play(bossId: BossId, known: BossLessonId[]) {
  const state = createInitialState();
  const fight = createBossFight(bossId);
  fight.maxHp = getEstimatedBossDps(state) * 2 * fight.duration * 0.8;
  fight.hp = fight.maxHp;
  fight.regenPerSecond = 0;
  const director = createLessonDirector();
  const thumb = createThumb(DECENT, createRng(3));
  const rng = createRng(4);
  const given: BossLessonId[] = [];
  let real = 0;
  let longest = 0;
  while (fight.status === 'fighting' && real < 300) {
    const dt = FRAME * director.speed;
    const events = stepBossFight(fight, state, thumb(fight, dt), dt, rng);
    const started = stepLessons(director, fight, events, known, FRAME);
    if (started) {
      known.push(started);
      given.push(started);
    }
    if (director.lesson) longest = Math.max(longest, director.age);
    real += FRAME;
  }
  return { given, real, fight, longest };
}

describe('Slow-motion lessons', () => {
  it('teaches each mechanic once, with the boss that brings it', () => {
    const known: BossLessonId[] = [];
    const lessons = Object.fromEntries(BOSS_ORDER.map((id) => [id, play(id, known).given]));
    expect(lessons.amber_marmot).toEqual(['weak', 'rupture']);
    expect(lessons.barn_ram).toContain('sway');
    expect(lessons.orchard_boar).toContain('zone');
    expect(lessons.copper_fox).toContain('decoy');
    expect(lessons.golden_crow).toContain('morsel');
    expect(lessons.granary_rat_king).toContain('guard');
    expect(lessons.bramble_hedgehog).toContain('ring');
    expect(lessons.pond_toad).toContain('hop');
    expect(lessons.merchant_badger).toContain('disguise');
    expect(lessons.ember_salamander).toContain('orbit');
    expect(lessons.silk_spider).toContain('order');
    expect(lessons.frost_bear).toContain('sides');
    expect(new Set(known).size).toBe(known.length);
    expect(play('orchard_boar', [...BOSS_LESSON_ORDER]).given).toEqual([]);
  });

  it('gives time to read without lasting', () => {
    const { longest, real, fight } = play('orchard_boar', []);
    expect(longest).toBeLessThanOrEqual(Math.max(...Object.values(BOSS_LESSONS).map((l) => l.seconds)) + FRAME);
    // The countdown slows down too: a lesson costs nothing
    expect(real).toBeGreaterThan(fight.duration - fight.timeLeft);
  });

  it('shows at once what has just happened to the player, then returns to normal speed', () => {
    const director = createLessonDirector();
    const fight = createBossFight('orchard_boar');
    fight.stunLeft = 0.5;
    expect(stepLessons(director, fight, [{ kind: 'stun', x: 0, y: 0 }], [], FRAME)).toBe('stun');
    for (let i = 0; i < 60; i++) stepLessons(director, fight, [], ['stun'], FRAME);
    expect(director.speed).toBeCloseTo(BOSS_LESSONS.stun.speed, 1);
    fight.stunLeft = 0;
    for (let i = 0; i < 180; i++) stepLessons(director, fight, [], ['stun'], FRAME);
    expect(director.lesson).toBeNull();
    expect(director.speed).toBeCloseTo(1, 2);
  });
});
