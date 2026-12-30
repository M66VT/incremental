/** Saves made by the simulated player around each boss, to try a moment of the game without playing up to it. */
import { serializeState } from '../../engine/save';
import type { BossId } from '../../engine/types';
import { simulateProgression } from './bot';
import { getBossMilestone } from './steps';
import { PROFILES, type ProfileId } from './targets';
import { DEFAULT_BOT } from './types';

const MAX_DAYS = 270; // Half as long again as the game should last

export interface StartRequest {
  profile: ProfileId;
  boss: BossId;
  moment: 'before' | 'after';
}

export interface StartingPoint {
  boss: BossId;
  moment: StartRequest['moment'];
  save: string;
  t: number; // Seconds of active play
  clock: number; // Absences included
}

interface PlayListener {
  /** Every boss met on the way, the wanted one included: the next requests may need them. */
  onPoint: (point: StartingPoint) => void;
  onProgress?: (progress: { clock: number; wave: number }) => void;
}

/** Plays up to a boss. It never comes up when this player does not beat it. */
export function playToBoss({ profile, boss }: Omit<StartRequest, 'moment'>, { onPoint, onProgress }: PlayListener): void {
  const { options } = PROFILES[profile];
  simulateProgression(
    {
      ...DEFAULT_BOT,
      ...options,
      minutes: MAX_DAYS * options.sessionMinutes * options.sessionsPerDay,
      until: getBossMilestone(boss),
    },
    undefined,
    {
      onBoss: (moment, id, state, at) => onPoint({ boss: id, moment, save: serializeState(state), ...at }),
      onSession: (state, { clock }) => onProgress?.({ clock, wave: state.bestWave }),
    },
  );
}
