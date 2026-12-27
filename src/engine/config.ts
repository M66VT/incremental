import type { BossId, CropCost, CropId, PrestigeUpgradeId, UpgradeId } from './types';

export const SAVE_VERSION = 207;
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const MAX_WAVE_ZONE_1 = 10;
export const CRIT_DAMAGE_MULTIPLIER = 2.2;
export const GIANT_HP_MULTIPLIER = 3;
export const GIANT_YIELD_MULTIPLIER = 5;
export const GIANT_XP_MULTIPLIER = 4;

export const STUBBLE_DURATION_SECONDS = 0.5;
export const HARVEST_COMBO_WINDOW_SECONDS = 2.4;
export const BLOOM_COMBO_WINDOW_SECONDS = 1.8;
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!

export interface CropConfig {
  id: CropId;
  name: string;
  shortName: string;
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
    hpMultiplier: 1,
    xpMultiplier: 1,
    growthSeconds: 11.5, // Longer base regrowth so Water Power & Growth Speed upgrades really shine!
    particleColors: ['#fff5c2', '#f0b849', '#d9962b'],
    orbColor: '#f5be49',
    textColor: '#fff6c9',
    glowColor: 'rgba(255, 200, 72, 0.38)',
  },
  apple: {
    id: 'apple',
    name: 'Pomme-Braise',
    shortName: 'Pomme',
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
 * - Base harvest yield stays CONSTANT across waves so early waves remain useful for farming.
 */
export const ZONE_1_WAVES: readonly WaveConfig[] = [
  { wave: 1, zoneName: 'Val Doré', baseHp: 3, quota: 12, appleChance: 0, isGate: false },
  { wave: 2, zoneName: 'Val Doré', baseHp: 7, quota: 20, appleChance: 0, isGate: false },
  { wave: 3, zoneName: 'Val Doré', baseHp: 15, quota: 30, appleChance: 0, isGate: false },
  { wave: 4, zoneName: 'Val Doré', baseHp: 32, quota: 42, appleChance: 0, isGate: false },
  { wave: 5, zoneName: 'Val Doré', baseHp: 68, quota: 56, appleChance: 0, isGate: false },
  { wave: 6, zoneName: 'Val Doré', baseHp: 145, quota: 72, appleChance: 0, isGate: false },
  { wave: 7, zoneName: 'Val Doré', baseHp: 310, quota: 90, appleChance: 0, isGate: false },
  { wave: 8, zoneName: 'Lisière du Verger', baseHp: 650, quota: 110, appleChance: 0.15, isGate: false },
  { wave: 9, zoneName: 'Lisière du Verger', baseHp: 1350, quota: 135, appleChance: 0.35, isGate: false },
  { wave: 10, zoneName: 'Porte du Verger', baseHp: 2800, quota: 0, appleChance: 0.6, isGate: true },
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

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  minRunLevel: number; // Unlocked progressively in increments of 5 (1, 5, 10...)
  maxLevel: number;
  costs: CropCost[];
}

function wheatCosts(count: number, base: number, ratio: number): CropCost[] {
  const out: CropCost[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1].amount : 0;
    out.push({ crop: 'wheat', amount: Math.max(prev + 1, raw) });
  }
  return out;
}

/**
 * 6 pure Zone-1 Bench upgrades (30-50 levels each, 100% Wheat, 1 clear stat per row).
 * Unlocked progressively by Run Level in clean steps of 5 (Niv. 1 -> Niv. 5 -> Niv. 10).
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 50,
    costs: wheatCosts(50, 8, 1.24),
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    minRunLevel: 1,
    maxLevel: 40,
    costs: wheatCosts(40, 10, 1.25),
  },
  growth_speed: {
    id: 'growth_speed',
    name: 'Vitesse de pousse',
    minRunLevel: 5,
    maxLevel: 40,
    costs: wheatCosts(40, 14, 1.25),
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 10,
    maxLevel: 40,
    costs: wheatCosts(40, 22, 1.26),
  },
  crit_chance: {
    id: 'crit_chance',
    name: 'Chance Critique',
    minRunLevel: 15,
    maxLevel: 40, // 0% -> 20% max (+0.5% per level; Crits disabled at Lv.0!)
    costs: wheatCosts(40, 30, 1.25),
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    minRunLevel: 15,
    maxLevel: 30, // 0% -> 30% max (+1% per level)
    costs: wheatCosts(30, 35, 1.26),
  },
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    minRunLevel: 20,
    maxLevel: 40, // 0% -> 10% max (+0.25% per level)
    costs: wheatCosts(40, 50, 1.25),
  },
};

export const UPGRADE_ORDER: readonly UpgradeId[] = [
  'scythe_damage',
  'water_power',
  'growth_speed',
  'harvest_yield',
  'crit_chance',
  'water_splash',
  'giant_chance',
];

export interface PrestigeUpgradeConfig {
  id: PrestigeUpgradeId;
  tier: 1 | 2;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Amber (permanent Prestige currency)
}

function amberCosts(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

/**
 * Prestige — Palier 1 (Fondations, Waves 1-10):
 * Led by the 2 core early investments (Dégâts de Faux & Puissance d'arrosage),
 * followed by field expansion (1 -> 5), XP boost, and Giant Crops (+20%).
 * Palier 2 (Critique & Éclaboussure) unlocks in a later chapter!
 */
export const PRESTIGE_UPGRADES: Record<PrestigeUpgradeId, PrestigeUpgradeConfig> = {
  prestige_damage: {
    id: 'prestige_damage',
    tier: 1,
    name: 'Dégâts de Faux',
    maxLevel: 40, // +5% / lvl -> +200%
    costs: amberCosts(40, 2, 1.24),
  },
  prestige_water: {
    id: 'prestige_water',
    tier: 1,
    name: 'Puissance d’arrosage',
    maxLevel: 40, // +5% / lvl -> +200%
    costs: amberCosts(40, 2, 1.24),
  },
  extra_plot: {
    id: 'extra_plot',
    tier: 1,
    name: 'Case supplémentaire',
    maxLevel: 4, // 1 -> 5 plots (organic cross +)
    costs: [5, 18, 55, 160],
  },
  prestige_xp: {
    id: 'prestige_xp',
    tier: 1,
    name: 'Gain d’XP',
    maxLevel: 25, // +5% / lvl -> +125% (synergizes directly with Run Level reset!)
    costs: amberCosts(25, 2, 1.26),
  },
  prestige_giant: {
    id: 'prestige_giant',
    tier: 1,
    name: 'Culture Géante',
    maxLevel: 40, // +0.5% / lvl -> +20% permanent (combines with Bench 10% -> 30% max!)
    costs: amberCosts(40, 4, 1.25),
  },
  prestige_crit: {
    id: 'prestige_crit',
    tier: 2,
    name: 'Chance Critique',
    maxLevel: 30, // +0.5% / lvl -> +15% permanent (combines with Bench 20% -> 35%)
    costs: amberCosts(30, 8, 1.25),
  },
  prestige_splash: {
    id: 'prestige_splash',
    tier: 2,
    name: 'Éclaboussure d’eau',
    maxLevel: 20, // +1% / lvl -> +20% permanent (combines with Bench 30% -> 50%)
    costs: amberCosts(20, 10, 1.28),
  },
};

export const PRESTIGE_UPGRADE_ORDER: readonly PrestigeUpgradeId[] = [
  'prestige_damage',
  'prestige_water',
  'extra_plot',
  'prestige_xp',
  'prestige_giant',
  'prestige_crit',
  'prestige_splash',
];

export const PRESTIGE_TIER_1_ORDER: readonly PrestigeUpgradeId[] = PRESTIGE_UPGRADE_ORDER.filter(
  (id) => PRESTIGE_UPGRADES[id].tier === 1,
);

export interface BossConfig {
  id: BossId;
  name: string;
  subtitle: string;
  maxHp: number;
  regenPerSecond: number;
  durationSeconds: number;
  recommendedWave: number;
  unlocksLabel: string;
}

export const BOSSES: Record<BossId, BossConfig> = {
  amber_marmot: {
    id: 'amber_marmot',
    name: 'La Marmotte d’Ambre',
    subtitle: 'Gardienne du Val Doré',
    maxHp: 220,
    regenPerSecond: 3.5,
    durationSeconds: 22,
    recommendedWave: 4,
    unlocksLabel: 'Débloque le Prestige',
  },
};

export const BOSS_ORDER: readonly BossId[] = ['amber_marmot'];
