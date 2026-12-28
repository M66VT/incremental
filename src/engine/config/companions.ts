/** Bees and Satchel items. */
import type { ActiveItemId, BeeId } from '../types';

export interface BeeConfig {
  id: BeeId;
  name: string;
  role: string;
  description: string;
  unlockHint?: string;
}

export const BEES: Record<BeeId, BeeConfig> = {
  reaper: {
    id: 'reaper',
    name: 'Abeille Faucheuse',
    role: 'Fauchage automatique',
    description:
      'Fauche automatiquement les cultures mûres (même hors ligne) et gagne de l’XP permanente à chaque coup pour augmenter ses dégâts et sa vitesse.',
  },
  waterer: {
    id: 'waterer',
    name: 'Abeille Arroseuse',
    role: 'Arrosage dédié',
    description:
      'Spécialisée dans l’arrosage continu et la propagation d’éclaboussures sur plusieurs cases.',
    unlockHint: 'Post Vague 10 (Moulin / Cidre)',
  },
};

export const BEE_ORDER: readonly BeeId[] = ['reaper', 'waterer'];

export interface ActiveItemConfig {
  id: ActiveItemId;
  tier: 1;
  name: string;
  shortName: string;
  durationSeconds: number;
  radiusMultiplier?: number; // Multiplies thumb sweep/hit radius while active
  damageMultiplier?: number; // Bonus damage multiplier while active (helps on Field & Bosses!)
  growthMultiplier?: number; // Multiplies natural growth & watering surge while active
  giantChanceBonus?: number; // Flat additive Giant crop chance bonus while active
  beeSpeedMultiplier?: number; // Multiplies Bee action speed while active
  comboWindowMultiplier?: number; // Multiplies harvest combo window while active
  waterFallbackMultiplier?: number; // Watering surge bonus if Bee is not unlocked yet
  description: string;
}

export const ACTIVE_ITEMS: Record<ActiveItemId, ActiveItemConfig> = {
  wide_scythe: {
    id: 'wide_scythe',
    tier: 1,
    name: 'Lame Élargie',
    shortName: 'Portée+',
    durationSeconds: 15,
    radiusMultiplier: 2.2,
    damageMultiplier: 1.5,
    description: 'Portée du pouce ×2,2 et dégâts de faux +50 % (champ & boss si actif).',
  },
  sun_hourglass: {
    id: 'sun_hourglass',
    tier: 1,
    name: 'Sablier Solaire',
    shortName: 'Pousse ×3',
    durationSeconds: 20,
    growthMultiplier: 3,
    description: 'Triple la vitesse de pousse naturelle et l’effet de l’arrosage.',
  },
  giant_dew: {
    id: 'giant_dew',
    tier: 1,
    name: 'Rosée d’Abondance',
    shortName: 'Géante+',
    durationSeconds: 25,
    giantChanceBonus: 0.25,
    description: '+25 % de chance de Culture Géante (×5 récolte, ×4 XP).',
  },
  royal_nectar: {
    id: 'royal_nectar',
    tier: 1,
    name: 'Nectar Royal',
    shortName: 'Abeille ×2',
    durationSeconds: 30,
    beeSpeedMultiplier: 2,
    comboWindowMultiplier: 2.5,
    waterFallbackMultiplier: 1.5,
    description:
      'Double la vitesse de l’Abeille et prolonge le Combo (×2,5). (+50 % arrosage sans Abeille.)',
  },
};

export const ACTIVE_ITEM_ORDER: readonly ActiveItemId[] = [
  'wide_scythe',
  'sun_hourglass',
  'giant_dew',
  'royal_nectar',
];

export const SATCHEL_STARTER_PACK: Readonly<Partial<Record<ActiveItemId, number>>> = {
  wide_scythe: 2,
  sun_hourglass: 1,
};
