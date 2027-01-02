/** Turns game events and logged entries into progression steps, with one single wording. */
import {
  BARN_UPGRADES,
  BEE_UPGRADES,
  BOSSES,
  BOSS_ORDER,
  MARKET_UPGRADES,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  TALENTS,
  UPGRADES,
  VILLAGE_BUILDINGS,
} from '../../engine/config';
import type { BossId } from '../../engine/types';
import type { ProgressionStep } from './types';

type StepBody = Omit<ProgressionStep, 't'>;

const PURCHASES: Record<string, { place: string; upgrades: Record<string, { name: string }> }> = {
  upgrade: { place: 'Établi', upgrades: UPGRADES },
  shop_upgrade: { place: 'Boutique', upgrades: SHOP_UPGRADES },
  prestige_upgrade: { place: 'Prestige', upgrades: PRESTIGE_UPGRADES },
  talent_upgrade: { place: 'Talents', upgrades: TALENTS },
  mill_upgrade: { place: 'Moulin', upgrades: MILL_UPGRADES },
  barn_upgrade: { place: 'Grange', upgrades: BARN_UPGRADES },
  market_upgrade: { place: 'Marché', upgrades: MARKET_UPGRADES },
  village_build: { place: 'Village', upgrades: VILLAGE_BUILDINGS },
  bee_upgrade: { place: 'Ruche', upgrades: BEE_UPGRADES },
};

export const getBossMilestone = (id: BossId): string => `Boss ${BOSSES[id].order}`;

/** Past it, nothing new happens. */
export const LAST_MILESTONE = getBossMilestone(BOSS_ORDER[BOSS_ORDER.length - 1]);

export function bossStep(id: BossId): StepBody {
  const milestone = getBossMilestone(id);
  return { kind: 'boss', label: `${milestone} (${BOSSES[id].shortName})`, milestone };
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
