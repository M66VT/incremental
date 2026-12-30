/** Name of the game being played, so that its logs are joined across pages and never mixed with another game. */
import { makeId } from './logQueue';

const KEY = 'epi_ambre_dev_game_id';
const OWN_KEY = 'epi_ambre_dev_own_game_id'; // Of the game set aside by a test game

function write(key: string, id: string): string {
  try {
    localStorage.setItem(key, id);
  } catch {
    // The logs then rely on their contents alone
  }
  return id;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

let current: string | null = null;

export function getGameId(): string {
  current ??= read(KEY) ?? write(KEY, makeId());
  return current;
}

export function startGameId(): void {
  current = write(KEY, makeId());
}

/** A test game begins: the player's own game keeps its name for later. */
export function startTestGameId(): void {
  if (read(OWN_KEY) === null) write(OWN_KEY, getGameId());
  startGameId();
}

export function returnToOwnGameId(): void {
  current = write(KEY, read(OWN_KEY) ?? makeId());
  try {
    localStorage.removeItem(OWN_KEY);
  } catch {
    // Ignore
  }
}
