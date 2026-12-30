/** What the fight teaches in slow motion, once per game, when a mechanic shows up for the first time. */
import type { BossLessonId } from '../types';

export interface BossLessonConfig {
  /** Speed of the fight meanwhile. */
  speed: number;
  /** Longest it lasts, in real seconds. It ends sooner once the player has done it. */
  seconds: number;
}

/** When two could start together, the first of the list wins. */
export const BOSS_LESSON_ORDER: readonly BossLessonId[] = [
  'stun',
  'heal',
  'rupture',
  'ring',
  'sides',
  'zone',
  'morsel',
  'guard',
  'disguise',
  'decoy',
  'order',
  'orbit',
  'hop',
  'sway',
  'weak',
];

export const BOSS_LESSONS: Record<BossLessonId, BossLessonConfig> = {
  weak: { speed: 0.25, seconds: 4 },
  rupture: { speed: 0.35, seconds: 3 },
  sway: { speed: 0.4, seconds: 3.2 },
  zone: { speed: 0.3, seconds: 4.5 },
  ring: { speed: 0.3, seconds: 4.5 },
  sides: { speed: 0.3, seconds: 4.5 },
  stun: { speed: 0.5, seconds: 2.6 },
  decoy: { speed: 0.3, seconds: 3.6 },
  disguise: { speed: 0.35, seconds: 5 },
  morsel: { speed: 0.35, seconds: 5 },
  heal: { speed: 0.3, seconds: 2.4 },
  guard: { speed: 0.4, seconds: 3.6 },
  hop: { speed: 0.35, seconds: 3 },
  orbit: { speed: 0.4, seconds: 3.4 },
  order: { speed: 0.3, seconds: 4 },
};

/** Shortest time a lesson stays on screen, so that it can be read. */
export const LESSON_MIN_SECONDS = 1.6;
/** Normal pace between two lessons, in real seconds. */
export const LESSON_REST_SECONDS = 1.2;
/** Slow beat when a Boss changes its ways, at every fight. */
export const PHASE_BEAT = { speed: 0.3, seconds: 0.8 } as const;
