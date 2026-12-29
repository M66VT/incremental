/** Crops, waves and plot expansion. */
import type { CropId } from '../types';
import { PLOT_COUNT } from './constants';

export interface CropConfig {
  id: CropId;
  name: string;
  shortName: string;
  startWave: number; // First main wave of this crop's tier (yield=1 here, 0.5 on earlier transition waves)
  sellPrice: number; // Gold earned per unit sold at the Market
  hpMultiplier: number; // Relative toughness compared to wave base HP
  xpMultiplier: number; // Bonus XP for tougher crops
  amberWeight: number; // Worth of one unit in the harvest volume that gives Amber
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
    hpMultiplier: 1,
    xpMultiplier: 1,
    amberWeight: 1,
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
    sellPrice: 4, // From Wave 12 on, a plot of Apples sells for more than one of Wave 10 Wheat
    hpMultiplier: 3,
    xpMultiplier: 2.5,
    amberWeight: 5,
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
    sellPrice: 16,
    hpMultiplier: 6,
    xpMultiplier: 5,
    amberWeight: 25,
    growthSeconds: 20,
    particleColors: ['#c89bff', '#8a4fd6', '#5aa864'],
    orbColor: '#9b62e8',
    textColor: '#ead9ff',
    glowColor: 'rgba(150, 92, 230, 0.45)',
  },
};

export const CROP_ORDER: readonly CropId[] = ['wheat', 'apple', 'berry'];

export interface WaveConfig {
  wave: number;
  zoneName: string;
  baseHp: number; // Before the crop's own HP multiplier
  quota: number; // Harvests on this wave to unlock the next wave (0 on final gate)
  mix: Partial<Record<CropId, number>>; // Chance of each crop, adding up to 1
  isGate: boolean;
}

/**
 * Each zone lasts 10 waves and ends by mixing in the crop of the next one.
 * Zone 1 (Val Doré -> Porte du Verger) calibrated for 1 base damage start:
 * - Wave 1 = 3 HP (3 hits at Lv.0), climbing ~2.15x per wave so Waves 2-3 already require
 *   Bench upgrades and Waves 7-10 create a true wall for Prestige!
 * - Base harvest yield scales per wave within each crop's tier:
 *   Wheat: V.1 = 1, V.2 = 2, ..., V.9 = 9, V.10 = 10.
 *   Apple: V.8-9 transition = 0.5, then resets cleanly to 1 at V.10 (Porte du Verger)!
 * Zone 2 (Grand Verger -> Porte des Ronces) is the first real wall: HP climbs 1.9x per wave.
 */
export const WAVES: readonly WaveConfig[] = [
  { wave: 1, zoneName: 'Val Doré', baseHp: 3, quota: 12, mix: { wheat: 1 }, isGate: false },
  { wave: 2, zoneName: 'Val Doré', baseHp: 7, quota: 20, mix: { wheat: 1 }, isGate: false },
  { wave: 3, zoneName: 'Val Doré', baseHp: 15, quota: 32, mix: { wheat: 1 }, isGate: false },
  { wave: 4, zoneName: 'Val Doré', baseHp: 32, quota: 45, mix: { wheat: 1 }, isGate: false },
  { wave: 5, zoneName: 'Val Doré', baseHp: 68, quota: 55, mix: { wheat: 1 }, isGate: false },
  { wave: 6, zoneName: 'Val Doré', baseHp: 145, quota: 70, mix: { wheat: 1 }, isGate: false },
  { wave: 7, zoneName: 'Val Doré', baseHp: 300, quota: 85, mix: { wheat: 1 }, isGate: false },
  { wave: 8, zoneName: 'Lisière du Verger', baseHp: 580, quota: 95, mix: { wheat: 0.85, apple: 0.15 }, isGate: false },
  { wave: 9, zoneName: 'Lisière du Verger', baseHp: 1150, quota: 110, mix: { wheat: 0.65, apple: 0.35 }, isGate: false },
  { wave: 10, zoneName: 'Porte du Verger', baseHp: 2200, quota: 125, mix: { wheat: 0.4, apple: 0.6 }, isGate: false },
  { wave: 11, zoneName: 'Grand Verger', baseHp: 4_200, quota: 140, mix: { apple: 1 }, isGate: false },
  { wave: 12, zoneName: 'Grand Verger', baseHp: 7_900, quota: 155, mix: { apple: 1 }, isGate: false },
  { wave: 13, zoneName: 'Grand Verger', baseHp: 15_000, quota: 170, mix: { apple: 1 }, isGate: false },
  { wave: 14, zoneName: 'Grand Verger', baseHp: 28_700, quota: 185, mix: { apple: 1 }, isGate: false },
  { wave: 15, zoneName: 'Grand Verger', baseHp: 54_500, quota: 200, mix: { apple: 1 }, isGate: false },
  { wave: 16, zoneName: 'Grand Verger', baseHp: 103_500, quota: 215, mix: { apple: 1 }, isGate: false },
  { wave: 17, zoneName: 'Grand Verger', baseHp: 196_500, quota: 230, mix: { apple: 1 }, isGate: false },
  { wave: 18, zoneName: 'Lisière des Ronces', baseHp: 373_500, quota: 245, mix: { apple: 0.85, berry: 0.15 }, isGate: false },
  { wave: 19, zoneName: 'Lisière des Ronces', baseHp: 710_000, quota: 260, mix: { apple: 0.65, berry: 0.35 }, isGate: false },
  { wave: 20, zoneName: 'Porte des Ronces', baseHp: 1_350_000, quota: 0, mix: { apple: 0.4, berry: 0.6 }, isGate: true },
];

export const MAX_WAVE = WAVES.length;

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
