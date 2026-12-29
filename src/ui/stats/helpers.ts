/** Small builders shared by the stat tabs. */
import { ACTIVE_ITEMS, CROP_ORDER } from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import { isCropRevealed, isItemActive } from '../../engine/simulation';
import type { ActiveItemId, CropId, GameState } from '../../engine/types';
import type { StatLine } from './types';

export const times = (mult: number) => `×${formatDecimal(mult)}`;
export const bonus = (pct: number) => times(1 + pct / 100);

/** Keeps the lines whose condition holds. */
export function lines(...items: (StatLine | false)[]): StatLine[] {
  return items.filter((item): item is StatLine => item !== false);
}

export function itemLine(state: GameState, id: ActiveItemId, value: string): StatLine | false {
  return isItemActive(state, id) && { label: ACTIVE_ITEMS[id].name, value };
}

/** « 12 (3,1 %) », or only the count while there is nothing to compare it with. */
export function observed(count: number, outOf: number): string {
  return outOf > 0
    ? `${formatNumber(count)} (${formatPercent(count / outOf)})`
    : formatNumber(count);
}

export function getVisibleCrops(state: GameState): CropId[] {
  return CROP_ORDER.filter((crop) => isCropRevealed(state, crop));
}
