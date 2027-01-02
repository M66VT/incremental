/** Talent tree: pieces of clover found along with Pearls, and what whole clovers buy for good. */
import {
  CLOVER_PIECES,
  GARDEN_TALENT_SHARE,
  MILL_CLOVER_STEP_PCT,
  TALENT_CHANCE_BY_SHOP_LEVEL,
  TALENT_CHANCE_MAX,
  TALENT_ORDER,
  TALENT_ROW_POINTS,
  TALENTS,
} from '../config';
import type { TalentStat } from '../config';
import type { FieldEvent, GameState, TalentBranchId, TalentId } from '../types';
import { areTalentsUnlocked } from './unlocks';
import { getVillageEffectPct } from './village';

/** Part of the chance sold by the Shop. */
export function getShopTalentChanceAtLevel(level: number): number {
  const last = TALENT_CHANCE_BY_SHOP_LEVEL.length - 1;
  return TALENT_CHANCE_BY_SHOP_LEVEL[Math.max(0, Math.min(last, Math.floor(level)))];
}

export function getMillCloverBonusPct(level: number): number {
  return Math.max(0, Math.floor(level)) * MILL_CLOVER_STEP_PCT;
}

export function getGardenTalentBonusPct(gardenPct: number): number {
  return gardenPct * GARDEN_TALENT_SHARE;
}

/** Chance that emptying the vial also gives pieces of clover. */
export function getTalentChance(state: GameState): number {
  if (!areTalentsUnlocked(state)) return 0;
  const chance =
    getShopTalentChanceAtLevel(state.shopUpgrades.shop_talent) *
    (1 + getMillCloverBonusPct(state.millUpgrades.mill_clover) / 100) *
    (1 + getGardenTalentBonusPct(getVillageEffectPct(state, 'garden')) / 100);
  return Number(Math.min(TALENT_CHANCE_MAX, chance).toFixed(6));
}

/** Rolled once each time the player empties the vial. A success gives as many pieces as the vial held Pearls. */
export function rollCloverPieces(
  state: GameState,
  pearls: number,
  events: FieldEvent[] = [],
  rng: () => number = Math.random,
): number {
  const chance = getTalentChance(state);
  if (pearls <= 0 || rng() >= chance) return 0;
  const pieces = state.cloverPieces + pearls;
  const clovers = Math.floor(pieces / CLOVER_PIECES);
  state.cloverPieces = pieces % CLOVER_PIECES;
  state.talentPoints += clovers;
  state.totalTalentPoints += clovers;
  events.push({ kind: 'clover_found', pieces: pearls, clovers });
  return pearls;
}

/** What one talent gives at this level. */
export function getTalentValueAtLevel(id: TalentId, level: number): number {
  return Number((Math.max(0, Math.floor(level)) * TALENTS[id].step).toFixed(2));
}

/** What every talent improving this stat gives together. */
export function getTalentBonus(state: GameState, stat: TalentStat): number {
  let sum = 0;
  for (const id of TALENT_ORDER) if (TALENTS[id].stat === stat) sum += getTalentValueAtLevel(id, state.talents[id]);
  return sum;
}

/** Points already spent in a branch. */
export function getBranchPoints(state: GameState, branch: TalentBranchId): number {
  let sum = 0;
  for (const id of TALENT_ORDER) {
    if (TALENTS[id].branch !== branch) continue;
    for (const cost of TALENTS[id].costs.slice(0, state.talents[id])) sum += cost;
  }
  return sum;
}

/** First row of a branch still closed with talents waiting in it or below, null when there is none. */
export function getNextTalentRow(state: GameState, branch: TalentBranchId): number | null {
  const points = getBranchPoints(state, branch);
  const row = TALENT_ROW_POINTS.findIndex((needed) => needed > points);
  const waiting = TALENT_ORDER.some((id) => TALENTS[id].branch === branch && TALENTS[id].row >= row);
  return row >= 0 && waiting ? row : null;
}

/** Whether enough was spent in its branch, and the talent it grows from has been learnt. */
export function isTalentOpen(state: GameState, id: TalentId): boolean {
  const { branch, row, requires } = TALENTS[id];
  return (
    areTalentsUnlocked(state) &&
    getBranchPoints(state, branch) >= TALENT_ROW_POINTS[row] &&
    (!requires || state.talents[requires] > 0)
  );
}

export function getTalentCost(state: GameState, id: TalentId): number | null {
  return TALENTS[id].costs[state.talents[id]] ?? null;
}

export function canLearnTalent(state: GameState, id: TalentId): boolean {
  const cost = getTalentCost(state, id);
  return cost !== null && isTalentOpen(state, id) && state.talentPoints >= cost;
}

export function learnTalent(state: GameState, id: TalentId, events: FieldEvent[] = []): boolean {
  const cost = getTalentCost(state, id);
  if (cost === null || !canLearnTalent(state, id)) return false;
  state.talentPoints -= cost;
  state.talents[id] += 1;
  events.push({ kind: 'talent_upgrade', id, level: state.talents[id] });
  return true;
}

export function hasAnyTalentAction(state: GameState): boolean {
  return TALENT_ORDER.some((id) => canLearnTalent(state, id));
}
