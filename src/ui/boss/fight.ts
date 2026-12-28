import type { BossOutlook } from '../../engine/types';

/** Shared by the arena loop and its panels. */
export type FightPhase = 'idle' | 'fighting' | 'victory' | 'defeat';

/** Colour code for the odds: green within reach, amber tight, red out of reach. */
export const OUTLOOK_STYLES: Record<BossOutlook, { button: string; text: string; label: string }> = {
  ready: { button: 'ui-btn-buy', text: 'text-[var(--ui-text-gain)]', label: 'à ta portée' },
  tight: { button: 'ui-btn-amber', text: 'text-[#8a5209]', label: 'serré' },
  outmatched: { button: 'ui-btn-danger', text: 'text-[var(--ui-text-short)]', label: 'trop fort' },
};

export function formatStat(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}
