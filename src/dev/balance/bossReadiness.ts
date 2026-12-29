import {
  getActiveBossId,
  getBossRequiredDps,
  getEstimatedBossDps,
  isBossDefeated,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';

/** Share of the next boss's required damage reached with the thumb held down. */
export function getBossReadinessPct(state: GameState): number | null {
  const id = getActiveBossId(state);
  if (isBossDefeated(state, id)) return null;
  return Math.round((getEstimatedBossDps(state) / getBossRequiredDps(id)) * 100);
}
