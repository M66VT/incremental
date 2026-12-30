/** Crops, waves and plot expansion. */
import type { CropId } from '../types';
import { PLOT_COUNT } from './constants';

export interface CropConfig {
  id: CropId;
  name: string;
  shortName: string;
  startWave: number; // First main wave of this crop (yield 1 here, 0.5 on the waves that announce it)
  sellPrice: number; // Gold earned per unit sold at the Market
  xpMultiplier: number; // Bonus XP for tougher crops
  growthSeconds: number;
  particleColors: readonly [string, string, string];
  orbColor: string;
  textColor: string;
  glowColor: string;
}

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Épi de Soleil',
    shortName: 'Blé',
    startWave: 1,
    sellPrice: 1,
    xpMultiplier: 1,
    growthSeconds: 11.5, // Longer base regrowth so Water Power really shines!
    particleColors: ['#fff5c2', '#f0b849', '#d9962b'],
    orbColor: '#f5be49',
    textColor: '#fff6c9',
    glowColor: 'rgba(255, 200, 72, 0.38)',
  },
  apple: {
    id: 'apple',
    name: 'Pomme-Braise',
    shortName: 'Pomme',
    startWave: 10,
    sellPrice: 100, // High enough that a night of Bees on Apples outsells one on early Wheat
    xpMultiplier: 1.6,
    growthSeconds: 15.5,
    particleColors: ['#ff8a73', '#e04235', '#78c24e'],
    orbColor: '#f25c4b',
    textColor: '#ffd4c7',
    glowColor: 'rgba(240, 82, 62, 0.45)',
  },
  berry: {
    id: 'berry',
    name: 'Baie de Rosée',
    shortName: 'Baie',
    startWave: 20,
    sellPrice: 400,
    xpMultiplier: 1.6,
    growthSeconds: 20,
    particleColors: ['#c89bff', '#8a4fd6', '#5aa864'],
    orbColor: '#9b62e8',
    textColor: '#ead9ff',
    glowColor: 'rgba(150, 92, 230, 0.45)',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Citrouille-Lanterne',
    shortName: 'Citrouille',
    startWave: 32,
    sellPrice: 1500,
    xpMultiplier: 1.6,
    growthSeconds: 24,
    particleColors: ['#ffc46b', '#f08a24', '#5b8a3a'],
    orbColor: '#f59a35',
    textColor: '#ffe3bd',
    glowColor: 'rgba(245, 150, 50, 0.45)',
  },
  grape: {
    id: 'grape',
    name: 'Raisin de Lune',
    shortName: 'Raisin',
    startWave: 46,
    sellPrice: 5000,
    xpMultiplier: 1.6,
    growthSeconds: 28,
    particleColors: ['#a9c1ff', '#4f6fd8', '#6fae72'],
    orbColor: '#6d8cf0',
    textColor: '#dfe7ff',
    glowColor: 'rgba(100, 135, 240, 0.45)',
  },
  mushroom: {
    id: 'mushroom',
    name: 'Champi-Foudre',
    shortName: 'Champi',
    startWave: 62,
    sellPrice: 16_000,
    xpMultiplier: 1.6,
    growthSeconds: 32,
    particleColors: ['#b6fff2', '#2fc4b2', '#f7f0da'],
    orbColor: '#3fd6c2',
    textColor: '#d6fff8',
    glowColor: 'rgba(60, 215, 195, 0.45)',
  },
  lotus: {
    id: 'lotus',
    name: 'Lotus d’Étoile',
    shortName: 'Lotus',
    startWave: 80,
    sellPrice: 50_000,
    xpMultiplier: 1.6,
    growthSeconds: 36,
    particleColors: ['#fff0fb', '#ff8fd0', '#ffd977'],
    orbColor: '#ff9bd6',
    textColor: '#ffe6f6',
    glowColor: 'rgba(255, 150, 215, 0.45)',
  },
};

export const CROP_ORDER: readonly CropId[] = ['wheat', 'apple', 'berry', 'pumpkin', 'grape', 'mushroom', 'lotus'];

export interface WaveConfig {
  wave: number;
  zoneName: string;
  baseHp: number;
  quota: number; // Harvests on this wave to unlock the next one (0 on the last wave)
  mix: Partial<Record<CropId, number>>; // Chance of each crop, adding up to 1
}

export const MAX_WAVE = 100;

const ZONES: readonly { from: number; name: string }[] = [
  { from: 1, name: 'Val Doré' },
  { from: 8, name: 'Lisière du Verger' },
  { from: 10, name: 'Grand Verger' },
  { from: 18, name: 'Lisière des Ronces' },
  { from: 20, name: 'Ronces de Rosée' },
  { from: 30, name: 'Sentier des Lanternes' },
  { from: 32, name: 'Potager Hanté' },
  { from: 44, name: 'Coteau du Soir' },
  { from: 46, name: 'Vignes de Lune' },
  { from: 60, name: 'Orée des Spores' },
  { from: 62, name: 'Sous-bois d’Orage' },
  { from: 78, name: 'Rive des Reflets' },
  { from: 80, name: 'Étang des Étoiles' },
];

/**
 * HP of a crop at some waves, mostly those held by a Boss. In between, HP is multiplied by the same
 * factor from one wave to the next. The main lever of the long run: fitted with the simulated player.
 */
export const HP_CURVE: readonly { wave: number; hp: number }[] = [
  { wave: 1, hp: 3 },
  { wave: 3, hp: 14 },
  { wave: 5, hp: 45 },
  { wave: 8, hp: 250 },
  { wave: 11, hp: 700 },
  { wave: 14, hp: 5000 },
  { wave: 18, hp: 5.5e4 },
  { wave: 22, hp: 8e6 },
  { wave: 26, hp: 5e8 },
  { wave: 30, hp: 2.6e10 },
  { wave: 35, hp: 2e12 },
  { wave: 40, hp: 9e13 },
  { wave: 45, hp: 2.1e15 },
  { wave: 50, hp: 1e17 },
  { wave: 55, hp: 3.5e18 },
  { wave: 60, hp: 3.8e19 },
  { wave: 66, hp: 5.5e21 },
  { wave: 72, hp: 1.7e23 },
  { wave: 80, hp: 7.5e25 },
  { wave: 90, hp: 9.5e27 },
  { wave: 100, hp: 2.4e29 },
];

function getWaveHp(wave: number): number {
  const next = HP_CURVE.findIndex((point) => point.wave >= wave);
  const to = HP_CURVE[next];
  const from = HP_CURVE[Math.max(0, next - 1)];
  if (to.wave === wave) return to.hp;
  const progress = (wave - from.wave) / (to.wave - from.wave);
  return from.hp * Math.pow(to.hp / from.hp, progress);
}

const FIRST_QUOTAS: readonly number[] = [8, 12, 18, 22, 26, 28, 32, 40, 50, 60];
const MAX_QUOTA = 250;
/** Share of the next crop on the two waves that announce it, then on its own first two. */
const TRANSITION_SHARES: readonly number[] = [0.15, 0.35, 0.6, 0.8];

function getWaveMix(wave: number): Partial<Record<CropId, number>> {
  let main: CropId = 'wheat';
  for (let i = 1; i < CROP_ORDER.length; i++) {
    const crop = CROP_ORDER[i];
    const step = wave - (CROPS[crop].startWave - 2);
    if (step < 0) break;
    const share = TRANSITION_SHARES[step];
    if (share !== undefined) return { [CROP_ORDER[i - 1]]: 1 - share, [crop]: share };
    main = crop;
  }
  return { [main]: 1 };
}

function buildWaves(): WaveConfig[] {
  const waves: WaveConfig[] = [];
  for (let wave = 1; wave <= MAX_WAVE; wave++) {
    const quota = FIRST_QUOTAS[wave - 1] ?? Math.min(MAX_QUOTA, 70 + (wave - 10) * 12);
    waves.push({
      wave,
      zoneName: [...ZONES].reverse().find(({ from }) => wave >= from)?.name ?? ZONES[0].name,
      baseHp: Math.round(getWaveHp(wave)),
      quota: wave === MAX_WAVE ? 0 : quota,
      mix: getWaveMix(wave),
    });
  }
  return waves;
}

/**
 * A hundred waves, one crop after the other. Each crop is announced two waves ahead, and a Boss
 * holds the way at the waves given in `bosses.ts`.
 */
export const WAVES: readonly WaveConfig[] = buildWaves();

export function getWaveConfig(wave: number): WaveConfig {
  const idx = Math.max(0, Math.min(WAVES.length - 1, Math.floor(wave) - 1));
  return WAVES[idx];
}

/** Chance that a plot grows this crop on this wave, from 0 to 1. */
export function getWaveCropShare(wave: number, crop: CropId): number {
  return getWaveConfig(wave).mix[crop] ?? 0;
}

/** Crops of a wave, from the most basic to the most advanced. */
export function getWaveCrops(wave: number): CropId[] {
  return CROP_ORDER.filter((crop) => getWaveCropShare(wave, crop) > 0);
}

// Organic spiral expansion 1 plot at a time from the center plot (index 12) out to full 5x5 (25 plots):
export const PLOT_EXPANSION_ORDER: readonly number[] = [
  12, // 1: center
  13, // 2
  7, // 3
  11, // 4
  17, // 5 (cross +)
  8, // 6
  6, // 7
  16, // 8
  18, // 9 (clean 3x3!)
  14, // 10
  2, // 11
  10, // 12
  22, // 13
  3, // 14
  1, // 15
  21, // 16
  23, // 17
  9, // 18
  5, // 19
  15, // 20
  19, // 21
  4, // 22
  0, // 23
  20, // 24
  24, // 25 (full 5x5!)
];

export const FIELD_TIER_COUNTS: readonly number[] = Array.from(
  { length: PLOT_COUNT },
  (_, i) => i + 1,
);

export const FIELD_TIERS: readonly number[][] = FIELD_TIER_COUNTS.map((count) =>
  PLOT_EXPANSION_ORDER.slice(0, count),
);
