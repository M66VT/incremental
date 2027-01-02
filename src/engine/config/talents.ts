/**
 * Talent tree: permanent, paid in Talent clovers. The dew vial hides pieces of them: one point is one whole clover.
 * To add a talent: its id in `types.ts`, an entry here with its place in a branch, its icon in `menuIcons.ts`. A talent that improves
 * something new also needs its `TalentStat` here, read with `getTalentBonus` where the formula lives.
 */
import type { TalentBranchId, TalentId } from '../types';

/** Each branch is a grid of its own, read from top to bottom. */
/** Points to spend in a branch before each of its rows opens. */
export const TALENT_ROW_POINTS: readonly number[] = [0, 5, 15, 30, 60, 100, 150];
export const TALENT_ROWS = TALENT_ROW_POINTS.length;
export const TALENT_COLS = 4;

export const TALENT_BRANCHES: Record<TalentBranchId, { name: string }> = {
  harvest: { name: 'Moisson' }, // Scythe, criticals, Combo
  nature: { name: 'Nature' }, // Watering, growth, Bees
  fortune: { name: 'Fortune' }, // Pearls, Butterflies, sales
};
export const TALENT_BRANCH_ORDER: readonly TalentBranchId[] = ['harvest', 'nature', 'fortune'];

/** What a talent can improve. Talents that share a stat add up. */
export type TalentStat = 'scytheBasePct' | 'harvestPct' | 'comboStepPct';

export interface TalentConfig {
  id: TalentId;
  name: string;
  branch: TalentBranchId;
  /** Place in the grid of its branch, from 0. */
  row: number;
  col: number;
  /** What the numbers of the row stand for. */
  effect: string;
  stat: TalentStat;
  /** Added to the stat by each level. */
  step: number;
  maxLevel: number;
  /** Points asked for each level. */
  costs: readonly number[];
  /** Talent higher in the same branch: closed until that one has a level. Left out for a root. */
  requires?: TalentId;
}

export const TALENTS: Record<TalentId, TalentConfig> = {
  talent_blade: {
    id: 'talent_blade',
    name: 'Lame affûtée',
    branch: 'harvest',
    row: 0,
    col: 1,
    effect: 'dégâts de base',
    stat: 'scytheBasePct',
    step: 10, // -> +50%
    maxLevel: 5,
    costs: [1, 3, 10, 30, 100],
  },
  talent_harvest: {
    id: 'talent_harvest',
    name: 'Récolte abondante',
    branch: 'harvest',
    row: 1,
    col: 1,
    effect: 'quantité récoltée',
    stat: 'harvestPct', // Adds up with the other harvest bonuses
    step: 5, // -> +25%
    maxLevel: 5,
    costs: [2, 5, 15, 40, 120],
    requires: 'talent_blade',
  },
  talent_combo: {
    id: 'talent_combo',
    name: 'Cadence',
    branch: 'harvest',
    row: 1,
    col: 2,
    effect: 'de récolte par combo',
    stat: 'comboStepPct',
    step: 0.4, // 2% -> 4%
    maxLevel: 5,
    costs: [2, 5, 15, 40, 120],
    requires: 'talent_blade',
  },
};

/** Parents before the talents that grow from them. */
export const TALENT_ORDER: readonly TalentId[] = ['talent_blade', 'talent_harvest', 'talent_combo'];

/** Pieces that make a whole clover, worth one point. */
export const CLOVER_PIECES = 5;

/** Chance that emptying the vial also gives pieces of clover, at each level of the Shop. */
export const TALENT_CHANCE_BY_SHOP_LEVEL: readonly number[] = [
  0.04, 0.0425, 0.045, 0.0475, 0.05, 0.0525, 0.055, 0.0575, 0.06,
];
export const TALENT_CHANCE_MAX = 0.12;
export const MILL_CLOVER_STEP_PCT = 6; // Multiplies that chance, per level of the Mill
/** Share of the bonus of the Butterfly Garden that multiplies it too. */
export const GARDEN_TALENT_SHARE = 0.25;
