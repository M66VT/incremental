/** Shared by the arena loop and its panels. */
export type FightPhase = 'idle' | 'fighting' | 'victory' | 'defeat';

/** Delay between strikes while the thumb is held down. */
export const HOLD_STRIKE_MS = 165;

export function formatStat(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}
