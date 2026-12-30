/** The player's own game, set aside while a test game from the DEV panel takes the main save slot. */
import { serializeState } from '../engine/save';
import type { GameState } from '../engine/types';

const OWN_GAME_KEY = 'epi_ambre_dev_own_game';

/** False when the browser refuses to store it: the test game must then not start. */
export function stashOwnGame(state: GameState): boolean {
  try {
    localStorage.setItem(OWN_GAME_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function readOwnGame(): string | null {
  try {
    return localStorage.getItem(OWN_GAME_KEY);
  } catch {
    return null;
  }
}

export function hasOwnGame(): boolean {
  return readOwnGame() !== null;
}

export function dropOwnGame(): void {
  try {
    localStorage.removeItem(OWN_GAME_KEY);
  } catch {
    // Ignore
  }
}
