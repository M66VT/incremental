/** Saves made by the simulated player around a boss, to try a moment of the game without playing up to it. */
import { serializeState } from '../../engine/save';
import type { BossId } from '../../engine/types';
import { simulateProgression } from './bot';
import { bossStep } from './steps';
import { PROFILES, type ProfileId } from './targets';
import { DEFAULT_BOT } from './types';

const MAX_DAYS = 60;

export interface StartRequest {
  profile: ProfileId;
  boss: BossId;
  moment: 'before' | 'after';
}

export interface StartingPoint {
  save: string;
  t: number; // Seconds of active play
  clock: number; // Absences included
}

/** `null` when this player never beats the boss. */
export function makeStartingPoint({ profile, boss, moment }: StartRequest): StartingPoint | null {
  const { options } = PROFILES[profile];
  let start: StartingPoint | null = null;
  simulateProgression(
    {
      ...DEFAULT_BOT,
      ...options,
      minutes: MAX_DAYS * options.sessionMinutes * options.sessionsPerDay,
      until: bossStep(boss).milestone,
    },
    undefined,
    (when, id, state, at) => {
      if (when === moment && id === boss) start = { save: serializeState(state), ...at };
    },
  );
  return start;
}
