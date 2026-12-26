import type { CropId, FieldId, SeasonId, WaveMechanicId } from '../types';
import { ABUNDANT_WAVES, MAX_WAVE } from './constants';

export interface WaveMilestoneConfig {
  id: WaveMechanicId;
  wave: number;
  name: string;
  shortLabel: string;
  description: string;
  accentColor: string;
}

// Non-linear exponential-spacing mechanic milestones (8, 15, 24, 35, 48, 62, 75, 88, 96, 100)
export const WAVE_MILESTONES: WaveMilestoneConfig[] = [
  {
    id: 'abundant_crit',
    wave: 8,
    name: 'Critiques & Ascension',
    shortLabel: 'Crit ×2,5 & Ascension',
    description: 'Ascension • Vagues paliers ×2 • 4% Crit (×2,5)',
    accentColor: '#e09f3e',
  },
  {
    id: 'giant_crops',
    wave: 15,
    name: 'Grosses Récoltes ×3',
    shortLabel: 'Grosses ×3',
    description: '3% Grosses (2× PV, ×3 récolte) • Compost & Terreau',
    accentColor: '#5c9442',
  },
  {
    id: 'golden_crops',
    wave: 24,
    name: 'Parcelles Dorées ×4',
    shortLabel: 'Dorées ×4',
    description: '2% Dorées (×4 récolte + or bonus) • Pollen d’Or',
    accentColor: '#d49b2a',
  },
  {
    id: 'harvest_momentum',
    wave: 35,
    name: 'Élan de Moisson',
    shortLabel: 'Élan ×1,8',
    description: 'Combo actif : jusqu’à +80% Faux & +40% pousse',
    accentColor: '#d96b43',
  },
  {
    id: 'chain_scythe',
    wave: 48,
    name: 'Fauche en Chaîne',
    shortLabel: 'Chaîne',
    description: '8% onde sur 2 voisins (75% dmg) • Lame',
    accentColor: '#459c8c',
  },
  {
    id: 'solar_dew',
    wave: 62,
    name: 'Rosée Solaire',
    shortLabel: 'Pré-pousse 25%',
    description: 'Nouvelles parcelles à 25% de pousse',
    accentColor: '#367a99',
  },
  {
    id: 'overharvest_mill',
    wave: 75,
    name: 'Sur-Récolte & Herbier',
    shortLabel: 'Moulin + Herbier',
    description: '15% produit Moulin sur ★ • Débloque Herbier',
    accentColor: '#9c4c7d',
  },
  {
    id: 'astral_crit',
    wave: 88,
    name: 'Résonance Astrale',
    shortLabel: 'Astral ×5',
    description: '10% des Crits → ×5 dmg & +1 progrès vague',
    accentColor: '#7e4da6',
  },
  {
    id: 'eternal_sap',
    wave: 96,
    name: 'Sève Éternelle',
    shortLabel: 'Abeilles Crit',
    description: 'Vagues paires ×2 dès V.96 • Abeilles 100% + Crit',
    accentColor: '#4a5fa6',
  },
  {
    id: 'sanctuary_100',
    wave: 100,
    name: 'Sanctuaire V.100',
    shortLabel: 'Sanctuaire ×5',
    description: 'Récolte ×5 • Trophée ×2 Graines à vie',
    accentColor: '#c9881e',
  },
];

export const WAVE_MILESTONE_BY_ID: Record<WaveMechanicId, WaveMilestoneConfig> =
  WAVE_MILESTONES.reduce(
    (acc, m) => {
      acc[m.id] = m;
      return acc;
    },
    {} as Record<WaveMechanicId, WaveMilestoneConfig>,
  );

export function getMilestoneAtWave(wave: number): WaveMilestoneConfig | undefined {
  return WAVE_MILESTONES.find((m) => m.wave === wave);
}

export interface FieldConfig {
  id: FieldId;
  name: string;
  cropId: CropId;
  seasonId: SeasonId;
  minWave: number;
  maxWave: number;
}

// Exponential-calibrated non-linear wave bands: 1-12 Wheat, 13-26 Apples, 27-44 Berries, 45-64 Pumpkins, 65-84 Lavender, 85-100 Starflower
export const FIELDS: Record<FieldId, FieldConfig> = {
  meadow: {
    id: 'meadow',
    name: 'Val Doré',
    cropId: 'wheat',
    seasonId: 'spring',
    minWave: 1,
    maxWave: 12,
  },
  orchard: {
    id: 'orchard',
    name: 'Verger de Braise',
    cropId: 'apple',
    seasonId: 'summer',
    minWave: 13,
    maxWave: 26,
  },
  apiary: {
    id: 'apiary',
    name: 'Sous-Bois de Rosée',
    cropId: 'berry',
    seasonId: 'autumn',
    minWave: 27,
    maxWave: 44,
  },
  pumpkin_patch: {
    id: 'pumpkin_patch',
    name: 'Terres aux Lanternes',
    cropId: 'pumpkin',
    seasonId: 'amber',
    minWave: 45,
    maxWave: 64,
  },
  lavender_hills: {
    id: 'lavender_hills',
    name: 'Coteaux de Brume',
    cropId: 'lavender',
    seasonId: 'twilight',
    minWave: 65,
    maxWave: 84,
  },
  star_garden: {
    id: 'star_garden',
    name: 'Jardin des Constellations',
    cropId: 'starflower',
    seasonId: 'starlight',
    minWave: 85,
    maxWave: 100,
  },
};

export const FIELD_ORDER: FieldId[] = [
  'meadow',
  'orchard',
  'apiary',
  'pumpkin_patch',
  'lavender_hills',
  'star_garden',
];

export interface WaveStats {
  wave: number;
  fieldId: FieldId;
  cropId: CropId;
  seasonId: SeasonId;
  hp: number;
  growthSeconds: number;
  baseYield: number;
  harvestsToUnlockNext: number;
  isWall: boolean;
  isAbundant: boolean;
  isSanctuary: boolean;
}

interface BiomeWaveCurve {
  fieldId: FieldId;
  cropId: CropId;
  seasonId: SeasonId;
  minWave: number;
  maxWave: number;
  hpBase: number;
  hpRate: number;
  growthBase: number;
  growthStep: number;
  yieldBase: number;
  yieldDivisor: number;
  quotaBase: number;
  quotaRate: number;
  wallAtStart: boolean;
}

const BIOME_WAVE_CURVES: readonly BiomeWaveCurve[] = [
  {
    fieldId: 'meadow',
    cropId: 'wheat',
    seasonId: 'spring',
    minWave: 1,
    maxWave: 12,
    hpBase: 3,
    hpRate: 1.15,
    growthBase: 14,
    growthStep: 1.25,
    yieldBase: 1,
    yieldDivisor: 5,
    quotaBase: 6,
    quotaRate: 1.22,
    wallAtStart: false,
  },
  {
    fieldId: 'orchard',
    cropId: 'apple',
    seasonId: 'summer',
    minWave: 13,
    maxWave: 26,
    hpBase: 28,
    hpRate: 1.115,
    growthBase: 40,
    growthStep: 2.7,
    yieldBase: 1,
    yieldDivisor: 4,
    quotaBase: 24,
    quotaRate: 1.135,
    wallAtStart: true,
  },
  {
    fieldId: 'apiary',
    cropId: 'berry',
    seasonId: 'autumn',
    minWave: 27,
    maxWave: 44,
    hpBase: 180,
    hpRate: 1.109,
    growthBase: 82,
    growthStep: 3.8,
    yieldBase: 2,
    yieldDivisor: 5,
    quotaBase: 48,
    quotaRate: 1.105,
    wallAtStart: true,
  },
  {
    fieldId: 'pumpkin_patch',
    cropId: 'pumpkin',
    seasonId: 'amber',
    minWave: 45,
    maxWave: 64,
    hpBase: 1600,
    hpRate: 1.111,
    growthBase: 152,
    growthStep: 4.0,
    yieldBase: 3,
    yieldDivisor: 5,
    quotaBase: 92,
    quotaRate: 1.088,
    wallAtStart: true,
  },
  {
    fieldId: 'lavender_hills',
    cropId: 'lavender',
    seasonId: 'twilight',
    minWave: 65,
    maxWave: 84,
    hpBase: 18_000,
    hpRate: 1.116,
    growthBase: 232,
    growthStep: 4.7,
    yieldBase: 4,
    yieldDivisor: 5,
    quotaBase: 160,
    quotaRate: 1.078,
    wallAtStart: true,
  },
  {
    fieldId: 'star_garden',
    cropId: 'starflower',
    seasonId: 'starlight',
    minWave: 85,
    maxWave: 100,
    hpBase: 210_000,
    hpRate: 1.132,
    growthBase: 330,
    growthStep: 7.2,
    yieldBase: 5,
    yieldDivisor: 4,
    quotaBase: 250,
    quotaRate: 1.095,
    wallAtStart: true,
  },
];

/**
 * Exponentially-calibrated Wave 1..100 curve (non-linear milestones 8, 15, 24, 35, 48, 62, 75, 88, 96, 100):
 * Each biome steps up ~8×-12× in HP with exponential intra-biome scaling, making Seasons, Year Rings,
 * Mill Atelier & Ascension upgrades genuinely rewarding to conquer every wall!
 * - Waves 1..12   (Blé)            : 3 -> 14 HP (Ascension & Crits at V.8!)
 * - Waves 13..26  (Pommes)         : Wall at 13 (28 -> 115 HP, Giant ×3 at V.15, Golden ×4 at V.24)
 * - Waves 27..44  (Baies)          : Wall at 27 (180 -> 1,044 HP, Momentum at V.35)
 * - Waves 45..64  (Citrouilles)    : Wall at 45 (1,600 -> 11,830 HP, Chain at V.48, Solar Dew at V.62)
 * - Waves 65..84  (Lavande)        : Wall at 65 (18,000 -> 144,600 HP, Overharvest & Herbarium at V.75)
 * - Waves 85..100 (Fleurs d'Étoile): Wall at 85 (210,000 -> 1,150,000 HP, Wave 100 Sanctuary = 1,500,000 HP!)
 */
export function getWaveStats(wave: number, eternalSapUnlocked = false): WaveStats {
  const clamped = Math.max(1, Math.min(MAX_WAVE, Math.floor(wave)));
  const isSanctuary = clamped === MAX_WAVE;
  const isAbundant =
    ABUNDANT_WAVES.has(clamped) ||
    (eternalSapUnlocked && clamped >= 96 && clamped % 2 === 0);

  const curve =
    BIOME_WAVE_CURVES.find((c) => clamped <= c.maxWave) ??
    BIOME_WAVE_CURVES[BIOME_WAVE_CURVES.length - 1];
  const step = clamped - curve.minWave;

  return {
    wave: clamped,
    fieldId: curve.fieldId,
    cropId: curve.cropId,
    seasonId: curve.seasonId,
    hp: isSanctuary ? 1_500_000 : Math.round(curve.hpBase * Math.pow(curve.hpRate, step)),
    growthSeconds: Math.round(curve.growthBase + step * curve.growthStep),
    baseYield: isSanctuary ? 14 : curve.yieldBase + Math.floor(step / curve.yieldDivisor),
    harvestsToUnlockNext: Math.round(curve.quotaBase * Math.pow(curve.quotaRate, step)),
    isWall: (curve.wallAtStart && clamped === curve.minWave) || isSanctuary,
    isAbundant,
    isSanctuary,
  };
}
