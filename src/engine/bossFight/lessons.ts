/** Slow motion of a fight: which mechanic to show, when, and at what speed. Counts in real seconds. */
import {
  BOSS_LESSON_ORDER,
  BOSS_LESSONS,
  LESSON_MIN_SECONDS,
  LESSON_PRAISE_SECONDS,
  LESSON_READ,
  LESSON_REST_SECONDS,
  PHASE_BEAT,
} from '../config/bossLessons';
import type { BossLessonId } from '../types';
import type { BossFight, BossFightEvent, DangerZone } from './types';

const NOTICE_SECONDS = 0.15; // Of fight time, for the thing to be drawn before all slows down
const SPEED_EASE = 9;

export interface LessonDirector {
  lesson: BossLessonId | null;
  age: number;
  rest: number;
  beatLeft: number;
  speed: number;
  /** The gesture of the lesson under way has succeeded. */
  achieved: boolean;
  /** Real seconds left to congratulate the player. */
  praiseLeft: number;
}

export function createLessonDirector(): LessonDirector {
  return { lesson: null, age: 0, rest: 0, beatLeft: 0, speed: 1, achieved: false, praiseLeft: 0 };
}

export function getZoneLesson(zone: DangerZone): 'zone' | 'ring' | 'sides' {
  if (zone.shape.kind === 'ring') return 'ring';
  return zone.shape.kind === 'band' && zone.shape.half >= 0.5 ? 'sides' : 'zone';
}

/** Is this mechanic on screen now? What just happened to the player is only known from the events. */
function isShowing(id: BossLessonId, fight: BossFight, events: readonly BossFightEvent[]): boolean {
  const { weak, roam } = fight.phases[fight.phaseIndex];
  const open = fight.dazedLeft <= 0 && fight.weakPoints.some((p) => p.age >= NOTICE_SECONDS);
  switch (id) {
    case 'stun':
      return events.some((e) => e.kind === 'stun');
    case 'heal':
      return events.some((e) => e.kind === 'morsel_eaten' && e.healed > 0);
    case 'rupture':
      return events.some((e) => e.kind === 'rupture');
    case 'zone':
    case 'ring':
    case 'sides':
      return fight.zones.some((z) => !z.struck && getZoneLesson(z) === id);
    case 'morsel':
      return fight.morsels.some((m) => m.age >= NOTICE_SECONDS);
    case 'guard':
      return fight.guard !== null;
    case 'disguise':
      return open && weak.disguiseAfter !== undefined && fight.weakPoints.every((p) => !p.disguised);
    case 'decoy':
      return open && weak.disguiseAfter === undefined && fight.weakPoints.some((p) => p.fake);
    case 'order':
      return open && weak.ordered === true;
    case 'orbit':
      return open && weak.motion?.kind === 'orbit';
    case 'hop':
      return open && roam?.kind === 'hop' && fight.hopTarget !== 0;
    case 'sway':
      return open && roam?.kind === 'sway';
    case 'weak':
      return open;
  }
}

/** The player has done it, or it is no longer there to be shown. */
function isOver(id: BossLessonId, fight: BossFight): boolean {
  switch (id) {
    case 'stun':
      return fight.stunLeft <= 0;
    case 'heal':
      return false;
    case 'rupture':
      return fight.dazedLeft <= 0;
    case 'zone':
    case 'ring':
    case 'sides':
      return !fight.zones.some((z) => getZoneLesson(z) === id);
    case 'morsel':
      return fight.morsels.length === 0;
    case 'guard':
      return fight.guard === null;
    default:
      return fight.weakPoints.length === 0;
  }
}

/** What shows that the player did the gesture. Leaving a zone in time is judged once it has fallen. */
const PROOF: Partial<Record<BossLessonId, BossFightEvent['kind']>> = {
  weak: 'weak_break',
  decoy: 'weak_break',
  disguise: 'weak_break',
  order: 'series_done',
  morsel: 'morsel_caught',
  guard: 'guard_break',
  zone: 'zone_blow',
  ring: 'zone_blow',
  sides: 'zone_blow',
};
const FAILURES: readonly BossFightEvent['kind'][] = ['stun', 'decoy_break', 'morsel_eaten'];

/** A lesson about what has just happened cannot wait: the moment would be gone. */
const isConsequence = (id: BossLessonId) => id === 'stun' || id === 'heal' || id === 'rupture';

/** A hint gives way to a real lesson. */
const isFree = ({ lesson }: LessonDirector) => !lesson || BOSS_LESSONS[lesson].hint === true;

/**
 * Follows the fight and returns the lesson that starts now, if any. `known` holds those already
 * given; `events` is what happened since the last call; `dt` is real time.
 */
export function stepLessons(
  director: LessonDirector,
  fight: BossFight,
  events: readonly BossFightEvent[],
  known: readonly BossLessonId[],
  dt: number,
): BossLessonId | null {
  let started: BossLessonId | null = null;
  if (fight.status !== 'fighting') {
    director.lesson = null;
    director.beatLeft = 0;
    director.praiseLeft = 0;
  } else {
    director.age += dt;
    director.rest = Math.max(0, director.rest - dt);
    director.beatLeft = Math.max(0, director.beatLeft - dt);
    director.praiseLeft = Math.max(0, director.praiseLeft - dt);
    if (events.some((e) => e.kind === 'phase')) director.beatLeft = PHASE_BEAT.seconds;

    const { lesson, age } = director;
    if (lesson) {
      if (events.some((e) => e.kind === PROOF[lesson])) director.achieved = true;
      if (events.some((e) => FAILURES.includes(e.kind))) director.achieved = false;
      const done = age >= LESSON_MIN_SECONDS && isOver(lesson, fight);
      if (done || age >= BOSS_LESSONS[lesson].seconds) {
        director.lesson = null;
        director.rest = LESSON_REST_SECONDS;
        if (director.achieved) director.praiseLeft = LESSON_PRAISE_SECONDS;
      }
    }
    const next = BOSS_LESSON_ORDER.find(
      (id) =>
        !known.includes(id) &&
        (isConsequence(id) || (isFree(director) && director.rest <= 0 && director.beatLeft <= 0)) &&
        isShowing(id, fight, events),
    );
    if (next) {
      director.lesson = next;
      director.age = 0;
      director.achieved = false;
      director.praiseLeft = 0;
      started = next;
    }
  }
  const lesson = director.lesson && BOSS_LESSONS[director.lesson];
  const target = lesson
    ? !lesson.hint && director.age < LESSON_READ.seconds
      ? LESSON_READ.speed
      : lesson.speed
    : director.beatLeft > 0
      ? PHASE_BEAT.speed
      : 1;
  director.speed += (target - director.speed) * Math.min(1, dt * SPEED_EASE);
  return started;
}
