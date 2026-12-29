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
    growthSeconds: 15.5,
    particleColors: ['#ff8a73', '#e04235', '#78c24e'],
    orbColor: '#f25c4b',
    textColor: '#ffd4c7',
    glowColor: 'rgba(240, 82, 62, 0.45)',
  },
};

export const CROP_ORDER: readonly CropId[] = ['wheat', 'apple'];

export interface WaveConfig {
  wave: number;
  zoneName: string;
  baseHp: number; // HP for wheat; apples use baseHp * 3
  quota: number; // Harvests on this wave to unlock the next wave (0 on final gate)
  appleChance: number; // 0 on V.1-7, progressive transition on V.8-10!
  isGate: boolean;
}

/**
 * Zone 1 (Val Doré -> Lisière du Verger) calibrated for 1 base damage start:
 * - Wave 1 = 3 HP (3 hits at Lv.0), climbing ~2.15x per wave so Waves 2-3 already require
 *   Bench upgrades and Waves 7-10 create a true wall for Prestige!
 * - Base harvest yield scales per wave within each crop's tier:
 *   Wheat: V.1 = 1, V.2 = 2, ..., V.9 = 9, V.10 = 10.
 *   Apple: V.8-9 transition = 0.5, then resets cleanly to 1 at V.10 (Porte du Verger)!
 */
export const ZONE_1_WAVES: readonly WaveConfig[] = [
  { wave: 1, zoneName: 'Val Doré', baseHp: 3, quota: 12, appleChance: 0, isGate: false },
  { wave: 2, zoneName: 'Val Doré', baseHp: 7, quota: 20, appleChance: 0, isGate: false },
  { wave: 3, zoneName: 'Val Doré', baseHp: 15, quota: 32, appleChance: 0, isGate: false },
  { wave: 4, zoneName: 'Val Doré', baseHp: 32, quota: 45, appleChance: 0, isGate: false },
  { wave: 5, zoneName: 'Val Doré', baseHp: 68, quota: 55, appleChance: 0, isGate: false },
  { wave: 6, zoneName: 'Val Doré', baseHp: 145, quota: 70, appleChance: 0, isGate: false },
  { wave: 7, zoneName: 'Val Doré', baseHp: 300, quota: 85, appleChance: 0, isGate: false },
  { wave: 8, zoneName: 'Lisière du Verger', baseHp: 580, quota: 95, appleChance: 0.15, isGate: false },
  { wave: 9, zoneName: 'Lisière du Verger', baseHp: 1150, quota: 110, appleChance: 0.35, isGate: false },
  { wave: 10, zoneName: 'Porte du Verger', baseHp: 2200, quota: 0, appleChance: 0.6, isGate: true },
];

export function getWaveConfig(wave: number): WaveConfig {
  const idx = Math.max(0, Math.min(ZONE_1_WAVES.length - 1, Math.floor(wave) - 1));
  return ZONE_1_WAVES[idx];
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
