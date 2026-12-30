/** What happened on the field between two full entries of the run log: too frequent to log one by one. */
import type { ActionSource, CropId, FieldEvent, MillGoodId } from '../engine/types';

export interface FieldActivity {
  reaps: Partial<Record<ActionSource, number>>;
  /** Of the crop reaped only: what the Gleaner adds shows in the totals. */
  crops: Partial<Record<ActionSource, Partial<Record<CropId, number>>>>;
  goods: Partial<Record<MillGoodId, number>>;
  waters: number; // By the player
  giants: number;
  goldens: number;
  frenzies: number;
  bestCombo: number;
  pearls: number;
  butterfliesSeen: number;
}

const none = (): FieldActivity => ({
  reaps: {},
  crops: {},
  goods: {},
  waters: 0,
  giants: 0,
  goldens: 0,
  frenzies: 0,
  bestCombo: 0,
  pearls: 0,
  butterfliesSeen: 0,
});

let current = none();
let touched = false;

function add<K extends string>(counts: Partial<Record<K, number>>, key: K, amount: number): void {
  counts[key] = (counts[key] ?? 0) + amount;
}

export function countActivity(event: FieldEvent): void {
  switch (event.kind) {
    case 'reap': {
      const source = event.source ?? 'player';
      add(current.reaps, source, 1);
      add((current.crops[source] ??= {}), event.crop, event.amount);
      if (event.giant) current.giants += 1;
      if (event.golden) current.goldens += 1;
      if (source === 'player') current.bestCombo = Math.max(current.bestCombo, event.combo);
      break;
    }
    case 'water':
      if (event.source === 'bee' || event.splash) return;
      current.waters += 1;
      break;
    case 'mill_craft':
      add(current.goods, event.good, event.amount);
      break;
    case 'frenzy_start':
      current.frenzies += 1;
      break;
    case 'pearl_claim':
      current.pearls += event.amount;
      break;
    case 'butterfly_spawn':
      current.butterfliesSeen += 1;
      break;
    default:
      return;
  }
  touched = true;
}

/** The activity since the last call, or null when nothing happened. */
export function takeActivity(): FieldActivity | null {
  if (!touched) return null;
  const taken = current;
  current = none();
  touched = false;
  return taken;
}
