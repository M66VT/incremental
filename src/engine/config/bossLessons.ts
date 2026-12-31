/** What the fight teaches in slow motion, once per game, when a mechanic shows up for the first time. */
import type { BossLessonId } from '../types';

export interface BossLessonConfig {
  /** Speed of the fight meanwhile. */
  speed: number;
  /** Longest it lasts, in real seconds. It ends sooner once the player has done it. */
  seconds: number;
  /** Only a few words: a known mechanic that moves needs neither slow motion nor camera. */
  hint?: true;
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
  weak: { speed: 0.25, seconds: 6.5 },
  rupture: { speed: 0.35, seconds: 4 },
  sway: { speed: 1, seconds: 2.5, hint: true },
  zone: { speed: 0.3, seconds: 6 },
  ring: { speed: 0.3, seconds: 6 },
  sides: { speed: 0.3, seconds: 6 },
  stun: { speed: 0.5, seconds: 3.6 },
  decoy: { speed: 0.3, seconds: 5 },
  disguise: { speed: 0.35, seconds: 6.5 },
  morsel: { speed: 0.35, seconds: 6.5 },
  heal: { speed: 0.3, seconds: 3.4 },
  guard: { speed: 0.4, seconds: 5 },
  hop: { speed: 1, seconds: 2.5, hint: true },
  orbit: { speed: 1, seconds: 2.5, hint: true },
  order: { speed: 0.3, seconds: 5.5 },
};

/** Shortest time a lesson stays on screen, so that it can be read. */
export const LESSON_MIN_SECONDS = 2.4;
/** It starts almost frozen: time to read before doing. */
export const LESSON_READ = { speed: 0.05, seconds: 1.2 } as const;
/** How long the player is congratulated for doing it. */
export const LESSON_PRAISE_SECONDS = 1.1;
/** Normal pace between two lessons, in real seconds. */
export const LESSON_REST_SECONDS = 1.2;
/** Slow beat when a Boss changes its ways, at every fight. */
export const PHASE_BEAT = { speed: 0.3, seconds: 0.8 } as const;
