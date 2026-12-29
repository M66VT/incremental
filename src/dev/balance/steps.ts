/** Turns game events and logged entries into progression steps, with one single wording. */
import {
  BEE_UPGRADES,
  BOSSES,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  UPGRADES,
} from '../../engine/config';
import type { BossId } from '../../engine/types';
import type { ProgressionStep, StepKind } from './types';

type StepBody = Omit<ProgressionStep, 't'>;

const PURCHASES: Record<string, { place: string; upgrades: Record<string, { name: string }> }> = {
  upgrade: { place: 'Établi', upgrades: UPGRADES },
  shop_upgrade: { place: 'Boutique', upgrades: SHOP_UPGRADES },
  prestige_upgrade: { place: 'Prestige', upgrades: PRESTIGE_UPGRADES },
  mill_upgrade: { place: 'Moulin', upgrades: MILL_UPGRADES },
  bee_upgrade: { place: 'Ruche', upgrades: BEE_UPGRADES },
};

export const STEP_LABELS: Record<StepKind, string> = {
  purchase: 'Achats',
  wave: 'Vagues',
  boss: 'Boss',
  prestige: 'Prestiges',
};

export function bossStep(id: BossId): StepBody {
  const { order, shortName } = BOSSES[id];
  return { kind: 'boss', label: `Boss ${order} (${shortName})`, milestone: `Boss ${order}` };
}

export function waveStep(wave: number): StepBody {
  return { kind: 'wave', label: `Vague ${wave}`, milestone: `Vague ${wave}` };
}

export function prestigeStep(count: number): StepBody {
  return { kind: 'prestige', label: `Prestige ${count}`, milestone: `Prestige ${count}` };
}

/** `null` when the event is not a purchase. */
export function purchaseStep(type: string, id: string, level: number): StepBody | null {
  const source = PURCHASES[type];
  if (!source) return null;
  const name = source.upgrades[id]?.name ?? id;
  return {
    kind: 'purchase',
    label: `${source.place} : ${name} ${level}`,
    upgrade: { id, level },
  };
}
