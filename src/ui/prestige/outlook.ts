import { PRESTIGE_UPGRADE_ORDER } from '../../engine/config';
import { canBuyPrestigeUpgrade, canPrestige, getGlowMultipliers, getPendingAmber } from '../../engine/simulation';
import type { GameState } from '../../engine/types';

/** Advice only: the glow has to about double before the screen calls a Prestige well worth it. */
export const WORTHWHILE_GAIN = 2;

export interface GlowChange {
  amber: number;
  before: { damage: number; harvest: number };
  after: { damage: number; harvest: number };
  /** Damage after over damage before. */
  gain: number;
}

/** What a Prestige would do to Amber's Glow now. */
export function getGlowChange(state: GameState): GlowChange {
  const amber = getPendingAmber(state);
  const before = getGlowMultipliers(state.totalAmber);
  const after = getGlowMultipliers(state.totalAmber + amber);
  return { amber, before, after, gain: after.damage / before.damage };
}

export function isPrestigeWorthwhile(state: GameState): boolean {
  return canPrestige(state) && getGlowChange(state).gain >= WORTHWHILE_GAIN;
}

/** Lights the Prestige badge: Amber to spend, or a Prestige worth doing. A small gain stays quiet. */
export function hasPrestigeCall(state: GameState): boolean {
  return (
    isPrestigeWorthwhile(state) ||
    PRESTIGE_UPGRADE_ORDER.some((id) => canBuyPrestigeUpgrade(state, id))
  );
}
