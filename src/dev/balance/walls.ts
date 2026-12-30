/** Why nothing new comes for a while: which resource holds back the levels still to buy. */
import { CROPS, CROP_ORDER, MILL_GOODS, MILL_GOOD_ORDER } from '../../engine/config';
import { DAY, getDroughts, type Drought } from './journey';
import type { Checkpoint, Progression, ResourceId } from './types';

const NAMES = new Map<ResourceId, string>([
  ...CROP_ORDER.map((id): [ResourceId, string] => [id, CROPS[id].shortName]),
  ...MILL_GOOD_ORDER.map((id): [ResourceId, string] => [id, MILL_GOODS[id].shortName]),
  ['gold', 'Or'],
  ['amber', 'Ambre'],
  ['pearls', 'Perles'],
]);
export const getResourceName = (id: ResourceId): string => NAMES.get(id) ?? id;

export interface Blocker {
  resource: ResourceId | 'level';
  count: number; // Upgrades held back by it
  nearest: string;
  /** At best: income all spent on it. `null` when nothing comes in, or for a cycle level. */
  waitSeconds: number | null;
}

export interface Wall {
  drought: Drought;
  hitsPerCrop: number | null;
  blockers: Blocker[];
}

export function getWait(costs: Partial<Record<ResourceId, number>>, from: Checkpoint, to: Checkpoint) {
  const elapsed = Math.max(1, to.clock - from.clock);
  let resource: ResourceId = 'wheat';
  let seconds = -1;
  for (const [key, amount] of Object.entries(costs)) {
    const id = key as ResourceId;
    const rate = (to.earned[id] - from.earned[id]) / elapsed;
    const wait = rate > 0 ? amount / rate : Infinity;
    if (wait > seconds) [resource, seconds] = [id, wait];
  }
  return { resource, seconds };
}

export function getLastBefore(checkpoints: readonly Checkpoint[], clock: number): Checkpoint | undefined {
  return checkpoints.filter((c) => c.clock <= clock).at(-1) ?? checkpoints[0];
}

function diagnose(run: Progression, drought: Drought): Wall {
  const checkpoints = run.checkpoints ?? [];
  const at = getLastBefore(checkpoints, drought.toClock);
  if (!at) return { drought, hitsPerCrop: null, blockers: [] };
  // Income over the wait, and over a full day at least so that a night always counts
  const start = Math.min(drought.fromClock, at.clock - DAY);
  const from = getLastBefore(checkpoints, start) ?? at;
  const blockers = new Map<Blocker['resource'], Blocker>();
  for (const { label, costs, needsLevel } of at.open) {
    const wait = getWait(costs, from, at);
    const resource = needsLevel ? 'level' : wait.resource;
    const waitSeconds = needsLevel || wait.seconds === Infinity ? null : wait.seconds;
    const known = blockers.get(resource);
    if (!known) blockers.set(resource, { resource, count: 1, nearest: label, waitSeconds });
    else {
      known.count += 1;
      if ((waitSeconds ?? Infinity) < (known.waitSeconds ?? Infinity)) {
        known.nearest = label;
        known.waitSeconds = waitSeconds;
      }
    }
  }
  return {
    drought,
    hitsPerCrop: at.hitsPerCrop,
    blockers: [...blockers.values()].sort((a, b) => b.count - a.count),
  };
}

/** Longest waits without any level, wave or boss never reached before. */
export function getWalls(run: Progression, count: number): Wall[] {
  return getDroughts(run, ['major', 'minor'], count).map((drought) => diagnose(run, drought));
}
