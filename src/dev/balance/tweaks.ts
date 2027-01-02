/** Tuning values that a simulation can multiply without touching the code. */
import {
  BARN_UPGRADES,
  BEE_UPGRADES,
  BOSSES,
  BOSS_ORDER,
  BOSS_TOUGHNESS,
  MAX_WAVE,
  CROPS,
  CROP_ORDER,
  MARKET_UPGRADES,
  MILL_GOODS,
  MILL_GOOD_ORDER,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  SCYTHE_DAMAGE_BY_LEVEL,
  SHOP_UPGRADES,
  TALENTS,
  UPGRADES,
  VILLAGE_BUILDINGS,
  VILLAGE_MATERIAL_ORDER,
  WAVES,
} from '../../engine/config';
import { MECHANICS } from './mechanics';

/** One number of the config, read and written in place. */
interface Slot {
  get: () => number;
  set: (value: number) => void;
  whole: boolean;
}

export interface Tweak {
  id: string;
  group: string;
  label: string;
  slots: readonly Slot[];
}

function slot<K extends string | number>(owner: object, key: K, whole = true): Slot {
  // The config is read-only for the game: only this file writes to it, and always puts it back
  const target = owner as Record<K, number>;
  return {
    get: () => target[key],
    set: (value) => {
      target[key] = value;
    },
    whole,
  };
}

const slotsOf = (list: readonly number[]) => list.flatMap((n, i) => (n > 0 ? [slot(list, i)] : []));

const PRICES = new Map<string, { name: string; slots: Slot[] }>();
for (const { id, name, costs } of Object.values(UPGRADES)) {
  PRICES.set(id, { name, slots: costs.map((cost) => slot(cost, 'amount')) });
}
for (const table of [PRESTIGE_UPGRADES, SHOP_UPGRADES, BEE_UPGRADES, MARKET_UPGRADES, TALENTS]) {
  for (const { id, name, costs } of Object.values(table)) PRICES.set(id, { name, slots: slotsOf(costs) });
}
for (const { id, name, costs } of Object.values(MILL_UPGRADES)) {
  PRICES.set(id, { name, slots: Object.values(costs).flatMap(slotsOf) });
}

for (const { id, name, costs } of Object.values(BARN_UPGRADES)) {
  const slots = costs.flatMap((cost) => [
    ...CROP_ORDER.flatMap((crop) => (cost.crops[crop] ? [slot(cost.crops, crop)] : [])),
    ...(cost.gold ? [slot(cost, 'gold')] : []),
  ]);
  PRICES.set(id, { name, slots });
}

for (const { id, name, costs } of Object.values(VILLAGE_BUILDINGS)) {
  const slots = costs.flatMap((cost) =>
    VILLAGE_MATERIAL_ORDER.flatMap((kind) => (cost[kind] ? [slot(cost, kind)] : [])),
  );
  PRICES.set(id, { name, slots });
}

const zoneSlots = (from: number, to: number, key: 'baseHp' | 'quota') =>
  WAVES.filter(({ wave }) => wave >= from && wave <= to).flatMap((wave) => (wave[key] > 0 ? [slot(wave, key)] : []));

const ZONE_SIZE = 10;
const ZONES = Array.from({ length: Math.ceil(MAX_WAVE / ZONE_SIZE) }, (_, i) => ({
  from: i * ZONE_SIZE + 1,
  to: Math.min(MAX_WAVE, (i + 1) * ZONE_SIZE),
}));

export const TWEAKS: readonly Tweak[] = [
  ...BOSS_ORDER.map((id) => ({
    id: `boss:${id}`,
    group: 'Boss',
    label: `Boss ${BOSSES[id].order}, résistance`,
    slots: [slot(BOSS_TOUGHNESS, id, false)],
  })),
  ...ZONES.flatMap(({ from, to }) => [
    {
      id: `waves:${from}`,
      group: 'Vagues',
      label: `PV des vagues ${from} à ${to}`,
      slots: zoneSlots(from, to, 'baseHp'),
    },
    {
      id: `waves-from:${from}`,
      group: 'Vagues',
      label: `PV à partir de la vague ${from}`,
      slots: zoneSlots(from, MAX_WAVE, 'baseHp'),
    },
    {
      id: `quota:${from}`,
      group: 'Vagues',
      label: `Quotas des vagues ${from} à ${to}`,
      slots: zoneSlots(from, to, 'quota'),
    },
  ]),
  ...MECHANICS.map(({ id, name, upgrades }) => ({
    id: `prices:${id}`,
    group: 'Prix par mécanique',
    label: `Prix : ${name}`,
    slots: upgrades.flatMap((upgrade) => PRICES.get(upgrade)?.slots ?? []),
  })),
  {
    id: 'scythe',
    group: 'Valeurs',
    label: 'Dégâts de Faux de l’Établi',
    slots: SCYTHE_DAMAGE_BY_LEVEL.map((_, i) => slot(SCYTHE_DAMAGE_BY_LEVEL, i, false)),
  },
  ...CROP_ORDER.flatMap((id) => [
    {
      id: `sell:${id}`,
      group: 'Valeurs',
      label: `Prix de vente : ${CROPS[id].shortName}`,
      slots: [slot(CROPS[id], 'sellPrice', false)],
    },
    {
      id: `growth:${id}`,
      group: 'Valeurs',
      label: `Temps de pousse : ${CROPS[id].shortName}`,
      slots: [slot(CROPS[id], 'growthSeconds', false)],
    },
  ]),
  ...MILL_GOOD_ORDER.map((id) => ({
    id: `craft:${id}`,
    group: 'Valeurs',
    label: `Temps de fabrication : ${MILL_GOODS[id].shortName}`,
    slots: [slot(MILL_GOODS[id], 'craftSeconds', false)],
  })),
  ...MECHANICS.flatMap(({ name: place, upgrades }) =>
    upgrades.map((id) => ({
      id: `price:${id}`,
      group: 'Prix par amélioration',
      label: `${place} : ${PRICES.get(id)?.name ?? id}`,
      slots: PRICES.get(id)?.slots ?? [],
    })),
  ),
];

/** Tried in turn by the sensitivity test. */
export const SENSITIVITY_TWEAKS: readonly string[] = TWEAKS.filter(
  ({ id }) => /^(boss|waves|quota|prices):/.test(id) || id === 'scythe' || id === 'sell:apple',
).map(({ id }) => id);

export type TweakFactors = Readonly<Record<string, number>>;

export function getTweak(id: string): Tweak {
  const tweak = TWEAKS.find((t) => t.id === id);
  if (!tweak) throw new Error(`Réglage inconnu : ${id}`);
  return tweak;
}

function scale({ whole }: Slot, value: number, factor: number): number {
  const next = value * factor;
  return whole ? Math.max(1, Math.round(next)) : Number(next.toFixed(3));
}

/** Runs `task` with the values multiplied, then puts the config back whatever happens. */
export function withTweaks<T>(factors: TweakFactors, task: () => T): T {
  const saved: { slot: Slot; value: number }[] = [];
  try {
    for (const [id, factor] of Object.entries(factors)) {
      if (!Number.isFinite(factor) || factor <= 0) throw new Error(`Facteur invalide pour ${id}`);
      for (const target of getTweak(id).slots) {
        const value = target.get();
        saved.push({ slot: target, value });
        target.set(scale(target, value, factor));
      }
    }
    return task();
  } finally {
    for (const { slot: target, value } of saved.reverse()) target.set(value);
  }
}

/** Values to copy into the config: before and after, the first ones only for long lists. */
export function describeTweak(id: string, factor: number, shown = 4): string {
  const { slots } = getTweak(id);
  const list = (values: number[]) =>
    values.map((n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })).join(' · ') +
    (slots.length > shown ? ' …' : '');
  const first = slots.slice(0, shown);
  return `${list(first.map((s) => s.get()))} → ${list(first.map((s) => scale(s, s.get(), factor)))}`;
}
