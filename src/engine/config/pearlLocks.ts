/** What Dew Pearls open once and for all. The levels behind are paid with the currency of their own screen. */
import type { PearlLockId, VillageBuildingId, VillagePlan } from '../types';

/** First level of a building that each plan allows. Its look changes at the same time. */
export const VILLAGE_PLAN_LEVELS: Record<VillagePlan, number> = { brick: 4, stone: 7 };

/** Cheap at first, then dearer and dearer: the reserve should run low again and again until the last wave. */
export const PEARL_LOCKS: Partial<Record<PearlLockId, number>> = {
  // Mill, from the Grape on
  mill_amber: 250,
  mill_lunch: 300,
  mill_wax: 600,
  mill_thunder: 1500,
  mill_feast: 1900,
  mill_infusion: 5000,
  mill_golden: 8000,
  // Hive, from wave 45 on
  waterer_drop: 250,
  gleaner_double: 400,
  bee_crit: 900,
  waterer_dew: 1600,
  gleaner_lure: 2200,
  queen_swarm: 3000,
  // Village: the plans that take every copy of a building further
  ...plans('house', 40, 400),
  ...plans('stable', 40, 250),
  ...plans('workshop', 60, 300),
  ...plans('store', 80, 350),
  ...plans('tower', 120, 900),
  ...plans('forge', 50, 500),
  ...plans('well', 60, 400),
  ...plans('hall', 100, 450),
  ...plans('garden', 120, 900),
  ...plans('apiary', 140, 1000),
  ...plans('shrine', 160, 1500),
};

function plans(id: VillageBuildingId, brick: number, stone: number): Partial<Record<PearlLockId, number>> {
  return { [`${id}_brick`]: brick, [`${id}_stone`]: stone };
}

export const PEARL_LOCK_ORDER = Object.keys(PEARL_LOCKS) as PearlLockId[];
