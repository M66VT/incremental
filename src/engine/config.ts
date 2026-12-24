import type {
  AlmanacUpgradeId,
  BenchUpgradeId,
  CompanionId,
  CostItem,
  CropId,
  FairId,
  FieldId,
  GoodId,
  ResourceId,
  SeasonId,
  ToolId,
  WeatherId,
} from './types';

export const SAVE_VERSION = 4;
export const GRID_SIZE = 4;
export const TILE_COUNT = GRID_SIZE * GRID_SIZE;
export const WEATHER_DURATION_SECONDS = 2 * 60 * 60; // 2h per weather phase
export const MAX_WAVE = 30; // 1-10 Blé, 11-20 Verger (Wall 11), 21-30 Baies (Wall 21)
export const ABUNDANT_WAVE_INTERVAL = 10; // Wave 10, 20, 30 are Abundant milestone waves (x2!)
export const WIND_GIFT_RECHARGE_SECONDS = 10 * 60; // 10 min per Wind Gift (Obelisk Freebie style)
export const WIND_GIFT_MAX_CHARGES = 3;

export const SEASONS: Record<SeasonId, { id: SeasonId; name: string; meadowTint: string }> = {
  spring: { id: 'spring', name: 'Printemps', meadowTint: '#75a653' },
  summer: { id: 'summer', name: 'Été', meadowTint: '#7fa84a' },
  autumn: { id: 'autumn', name: 'Automne', meadowTint: '#9c8c46' },
};
export const SEASON_CYCLE: SeasonId[] = ['spring', 'summer', 'autumn'];

// Organic centered expansion on the 4x4 grid: 1 -> 2x1 -> 2x2 -> 3x2 -> 3x3 -> 4x3 -> 4x4
export const PLOT_UNLOCK_ORDER: number[] = [
  5, 6, 9, 10, 4, 8, 1, 2, 0, 7, 11, 3, 12, 13, 14, 15,
];
export const PLOT_SIZE_TIERS: number[] = [1, 2, 4, 6, 9, 12, 16];

// Mastery Card (Herbier) thresholds & permanent bonuses per tier (Bronze, Silver, Gold, Astral)
export const CROP_CARD_THRESHOLDS = [40, 200, 900, 3500] as const;
export const GOOD_CARD_THRESHOLDS = [12, 60, 240, 900] as const;
export const CARD_TIER_NAMES = ['Non découverte', 'Bronze', 'Argent', 'Or', 'Astrale'] as const;
export const CARD_YIELD_BONUSES = [0, 0.15, 0.35, 0.65, 1.1] as const;
export const CARD_DAMAGE_BONUSES = [0, 0.15, 0.35, 0.6, 1.0] as const;

export interface CropConfig {
  id: CropId;
  name: string;
  sellPrice: number;
  baseGrowthSeconds: number;
  baseHp: number;
  baseYield: number;
  color: string;
}

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Blé doré',
    sellPrice: 2,
    baseGrowthSeconds: 18,
    baseHp: 3,
    baseYield: 1,
    color: '#e8b14a',
  },
  apple: {
    id: 'apple',
    name: 'Pommes',
    sellPrice: 6,
    baseGrowthSeconds: 34,
    baseHp: 6,
    baseYield: 1,
    color: '#d9534f',
  },
  berry: {
    id: 'berry',
    name: 'Baies des bois',
    sellPrice: 16,
    baseGrowthSeconds: 54,
    baseHp: 10,
    baseYield: 1,
    color: '#7e57a6',
  },
};

export interface GoodConfig {
  id: GoodId;
  name: string;
  inputId: ResourceId;
  inputAmount: number;
  craftSeconds: number;
  sellPrice: number;
  requiresFair?: FairId;
  color: string;
}

export const GOODS: Record<GoodId, GoodConfig> = {
  flour: {
    id: 'flour',
    name: 'Farine',
    inputId: 'wheat',
    inputAmount: 10,
    craftSeconds: 90,
    sellPrice: 30,
    color: '#f2e4c9',
  },
  bread: {
    id: 'bread',
    name: 'Pain doré',
    inputId: 'flour',
    inputAmount: 4,
    craftSeconds: 240,
    sellPrice: 175,
    requiresFair: 'fair_wheat',
    color: '#d48d44',
  },
  cider: {
    id: 'cider',
    name: 'Cidre doux',
    inputId: 'apple',
    inputAmount: 8,
    craftSeconds: 180,
    sellPrice: 88,
    requiresFair: 'fair_wheat',
    color: '#d97b38',
  },
  jam: {
    id: 'jam',
    name: 'Confiture',
    inputId: 'berry',
    inputAmount: 8,
    craftSeconds: 300,
    sellPrice: 230,
    requiresFair: 'fair_autumn',
    color: '#9c4c7d',
  },
};

export interface FieldConfig {
  id: FieldId;
  name: string;
  subtitle: string;
  cropId: CropId;
  minWave: number;
  maxWave: number;
}

export const FIELDS: Record<FieldId, FieldConfig> = {
  meadow: {
    id: 'meadow',
    name: 'Champ de blé',
    subtitle: 'Vagues 1 – 10 • Blé doré',
    cropId: 'wheat',
    minWave: 1,
    maxWave: 10,
  },
  orchard: {
    id: 'orchard',
    name: 'Le Verger',
    subtitle: 'Vagues 11 – 20 • Pommes (Palier 11)',
    cropId: 'apple',
    minWave: 11,
    maxWave: 20,
  },
  apiary: {
    id: 'apiary',
    name: 'Clairière aux Baies',
    subtitle: 'Vagues 21 – 30 • Baies (Palier 21)',
    cropId: 'berry',
    minWave: 21,
    maxWave: 30,
  },
};

export const FIELD_ORDER: FieldId[] = ['meadow', 'orchard', 'apiary'];

export interface WaveStats {
  wave: number;
  fieldId: FieldId;
  cropId: CropId;
  hp: number;
  growthSeconds: number;
  baseYield: number;
  harvestsToUnlockNext: number;
  isWall: boolean;
  isAbundant: boolean;
}

/**
 * Progressive floor difficulty à la Idle Obelisk Miner:
 * - Each wave requires harvesting a clear quota of plants on your highest wave to unlock wave + 1,
 *   so expanding your plot (1 -> 2 -> 4 -> 6 -> 9 -> 16) meaningfully accelerates climbing!
 * - Waves 1..10  (Blé)    : 3..8 HP, 14..24s growth, 6..60 harvests to advance
 * - Waves 11..20 (Pommes) : Wall at 11 (22 HP, 50s growth) -> ramps to 38 HP
 * - Waves 21..30 (Baies)  : Hard Wall at 21 (68 HP, 100s growth) -> ramps to 116 HP
 */
export function getWaveStats(wave: number): WaveStats {
  const clamped = Math.max(1, Math.min(MAX_WAVE, Math.floor(wave)));
  const isAbundant = clamped % ABUNDANT_WAVE_INTERVAL === 0;

  if (clamped <= 10) {
    const step = clamped - 1; // 0..9
    const quotas = [6, 10, 14, 18, 24, 30, 38, 46, 56, 70];
    return {
      wave: clamped,
      fieldId: 'meadow',
      cropId: 'wheat',
      hp: Math.round(3 + step * 0.55), // 3 -> 8 HP
      growthSeconds: Math.round(14 + step * 1.1), // 14s -> 24s
      baseYield: 1 + Math.floor(step / 4), // 1 -> 3 wheat/tile
      harvestsToUnlockNext: quotas[step],
      isWall: false,
      isAbundant,
    };
  }

  if (clamped <= 20) {
    const step = clamped - 11; // 0..9
    return {
      wave: clamped,
      fieldId: 'orchard',
      cropId: 'apple',
      hp: Math.round(22 + step * 1.8), // Wall at 11: 22 HP -> 38 HP
      growthSeconds: Math.round(50 + step * 3.0), // 50s -> 77s
      baseYield: 1 + Math.floor(step / 3), // 1 -> 4 apples/tile
      harvestsToUnlockNext: Math.round(28 + step * 10),
      isWall: clamped === 11,
      isAbundant,
    };
  }

  const step = clamped - 21; // 0..9
  return {
    wave: clamped,
    fieldId: 'apiary',
    cropId: 'berry',
    hp: Math.round(68 + step * 5.2), // Hard Wall at 21: 68 HP -> 115 HP
    growthSeconds: Math.round(100 + step * 5.5), // 100s -> 150s
    baseYield: 1 + Math.floor(step / 3), // 1 -> 4 berries/tile
    harvestsToUnlockNext: Math.round(36 + step * 14),
    isWall: clamped === 21,
    isAbundant,
  };
}

export interface BenchUpgradeConfig {
  id: BenchUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: CostItem[][];
}

export const BENCH_UPGRADES: Record<BenchUpgradeId, BenchUpgradeConfig> = {
  plot_size: {
    id: 'plot_size',
    name: 'Défricher le champ',
    description: 'Agrandit la parcelle cultivable (1 → 2 → 4 → 6 → 9 → 12 → 16 cases)',
    maxLevel: 6,
    costs: [
      [{ kind: 'coins', amount: 10 }],
      [{ kind: 'coins', amount: 45 }],
      [{ kind: 'coins', amount: 140 }],
      [{ kind: 'coins', amount: 360 }, { kind: 'good', id: 'flour', amount: 5 }],
      [{ kind: 'coins', amount: 950 }, { kind: 'good', id: 'flour', amount: 12 }],
      [{ kind: 'coins', amount: 2400 }, { kind: 'good', id: 'cider', amount: 10 }],
    ],
  },
  scythe: {
    id: 'scythe',
    name: 'Faux affûtée',
    description: '+1 puissance de base (niv. 5 : coupe en croix sur 5 cases)',
    maxLevel: 5,
    costs: [
      [{ kind: 'coins', amount: 24 }],
      [{ kind: 'coins', amount: 95 }],
      [{ kind: 'coins', amount: 280 }, { kind: 'good', id: 'flour', amount: 4 }],
      [{ kind: 'coins', amount: 800 }, { kind: 'good', id: 'flour', amount: 12 }],
      [{ kind: 'coins', amount: 2200 }, { kind: 'good', id: 'bread', amount: 6 }],
    ],
  },
  watering: {
    id: 'watering',
    name: 'Terre fertile',
    description: '+25 % arrosage manuel & +18 % pousse naturelle',
    maxLevel: 5,
    costs: [
      [{ kind: 'coins', amount: 20 }],
      [{ kind: 'coins', amount: 80 }],
      [{ kind: 'coins', amount: 240 }, { kind: 'crop', id: 'wheat', amount: 80 }],
      [{ kind: 'coins', amount: 680 }, { kind: 'good', id: 'flour', amount: 10 }],
      [{ kind: 'coins', amount: 1800 }, { kind: 'good', id: 'cider', amount: 8 }],
    ],
  },
  mill_stone: {
    id: 'mill_stone',
    name: 'Meule du Moulin',
    description: '+25 % vitesse de transformation au Moulin',
    maxLevel: 5,
    costs: [
      [{ kind: 'coins', amount: 55 }],
      [{ kind: 'coins', amount: 180 }, { kind: 'good', id: 'flour', amount: 3 }],
      [{ kind: 'coins', amount: 480 }, { kind: 'good', id: 'flour', amount: 8 }],
      [{ kind: 'coins', amount: 1200 }, { kind: 'good', id: 'bread', amount: 4 }],
      [{ kind: 'coins', amount: 2800 }, { kind: 'good', id: 'cider', amount: 10 }],
    ],
  },
  basket: {
    id: 'basket',
    name: 'Panier plein',
    description: '+12 % chance de double récolte par niveau',
    maxLevel: 5,
    costs: [
      [{ kind: 'coins', amount: 60 }],
      [{ kind: 'coins', amount: 200 }],
      [{ kind: 'coins', amount: 520 }, { kind: 'good', id: 'flour', amount: 6 }],
      [{ kind: 'coins', amount: 1350 }, { kind: 'good', id: 'cider', amount: 5 }],
      [{ kind: 'coins', amount: 3200 }, { kind: 'good', id: 'jam', amount: 5 }],
    ],
  },
  season_bees: {
    id: 'season_bees',
    name: 'Abeilles de saison',
    description: '+1 abeille qui arrose et récolte la parcelle',
    maxLevel: 3,
    costs: [
      [{ kind: 'coins', amount: 65 }],
      [{ kind: 'coins', amount: 380 }, { kind: 'good', id: 'flour', amount: 6 }],
      [{ kind: 'coins', amount: 1600 }, { kind: 'good', id: 'cider', amount: 8 }],
    ],
  },
  mill_sacks: {
    id: 'mill_sacks',
    name: 'Sacs renforcés',
    description: '+12 fournées max par file du Moulin',
    maxLevel: 3,
    costs: [
      [{ kind: 'coins', amount: 95 }],
      [{ kind: 'coins', amount: 420 }, { kind: 'good', id: 'flour', amount: 6 }],
      [{ kind: 'coins', amount: 1300 }, { kind: 'good', id: 'bread', amount: 5 }],
    ],
  },
};

export const BENCH_ORDER: BenchUpgradeId[] = [
  'plot_size',
  'scythe',
  'watering',
  'season_bees',
  'mill_stone',
  'basket',
  'mill_sacks',
];

export interface FairConfig {
  id: FairId;
  order: number;
  name: string;
  subtitle: string;
  requirements: { goodId: GoodId; amount: number }[];
  rewardSummary: string;
  permanentYieldBonus: number;
  permanentPowerBonus: number;
}

export const FAIRS: Record<FairId, FairConfig> = {
  fair_wheat: {
    id: 'fair_wheat',
    order: 1,
    name: 'Foire du Blé',
    subtitle: 'Palier 1 • Permanent',
    requirements: [{ goodId: 'flour', amount: 25 }],
    rewardSummary: 'Débloque Parcelles Dorées (×3), Chien Berger, Pain/Cidre & +20 % Faux/Récolte',
    permanentYieldBonus: 0.2,
    permanentPowerBonus: 0.2,
  },
  fair_autumn: {
    id: 'fair_autumn',
    order: 2,
    name: 'Foire d’Automne',
    subtitle: 'Palier 2 • Permanent',
    requirements: [
      { goodId: 'flour', amount: 45 },
      { goodId: 'cider', amount: 25 },
    ],
    rewardSummary: 'Débloque Renard du Moulin, Moisson éclair, Confiture & +25 % Faux/Récolte',
    permanentYieldBonus: 0.25,
    permanentPowerBonus: 0.25,
  },
  fair_grand_harvest: {
    id: 'fair_grand_harvest',
    order: 3,
    name: 'Grande Foire des Moissons',
    subtitle: 'Palier 3 • Permanent',
    requirements: [
      { goodId: 'bread', amount: 24 },
      { goodId: 'cider', amount: 35 },
      { goodId: 'jam', amount: 18 },
    ],
    rewardSummary: 'Débloque la Nouvelle Année (Prestige), Arbre-Mère doré & +35 % Faux/Récolte',
    permanentYieldBonus: 0.35,
    permanentPowerBonus: 0.35,
  },
};

export const FAIR_ORDER: FairId[] = ['fair_wheat', 'fair_autumn', 'fair_grand_harvest'];

export interface CompanionConfig {
  id: CompanionId;
  name: string;
  unlockHint: string;
  requiresFair?: FairId;
  bonusPerLevelLabel: string;
}

export const COMPANIONS: Record<CompanionId, CompanionConfig> = {
  bee_queen: {
    id: 'bee_queen',
    name: 'Abeille Reine',
    unlockHint: 'Active dès le début',
    bonusPerLevelLabel: '+8 % récolte & cadence des abeilles / niv.',
  },
  sheepdog: {
    id: 'sheepdog',
    name: 'Chien Berger',
    unlockHint: 'Débloqué à la Foire du Blé',
    requiresFair: 'fair_wheat',
    bonusPerLevelLabel: '+2 % Critique & +6 % bonus Rosée / niv.',
  },
  mill_fox: {
    id: 'mill_fox',
    name: 'Renard du Moulin',
    unlockHint: 'Débloqué à la Foire d’Automne',
    requiresFair: 'fair_autumn',
    bonusPerLevelLabel: '+8 % vitesse Moulin & +4 % double fournée / niv.',
  },
};

export const COMPANION_ORDER: CompanionId[] = ['bee_queen', 'sheepdog', 'mill_fox'];

export interface ToolConfig {
  id: ToolId;
  name: string;
  description: string;
  baseRechargeSeconds: number;
  baseMaxCharges: number;
  requiresFair?: FairId;
}

export const TOOLS: Record<ToolId, ToolConfig> = {
  rain_shower: {
    id: 'rain_shower',
    name: 'Averse',
    description: 'Arrose toute la parcelle d’un coup',
    baseRechargeSeconds: 180,
    baseMaxCharges: 3,
  },
  scythe_sweep: {
    id: 'scythe_sweep',
    name: 'Moisson éclair',
    description: 'Fauche tous les plants mûrs de la grille',
    baseRechargeSeconds: 240,
    baseMaxCharges: 3,
    requiresFair: 'fair_autumn',
  },
};

export interface AlmanacUpgradeConfig {
  id: AlmanacUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  seedCosts: number[];
}

export const ALMANAC_UPGRADES: Record<AlmanacUpgradeId, AlmanacUpgradeConfig> = {
  ancestral_cadastre: {
    id: 'ancestral_cadastre',
    name: 'Cadastre ancestral',
    description: 'Démarre chaque année avec un champ déjà défriché (2 → 4 → 6 → 9 cases)',
    maxLevel: 4,
    seedCosts: [3, 8, 18, 36],
  },
  ancestral_steel: {
    id: 'ancestral_steel',
    name: 'Acier ancestral',
    description: '+35 % puissance de Faux permanente (indispensable pour les Paliers 11 & 21)',
    maxLevel: 5,
    seedCosts: [3, 7, 15, 28, 52],
  },
  living_spring: {
    id: 'living_spring',
    name: 'Source vive',
    description: '+25 % arrosage & pousse naturelle permanente sur toutes les runs',
    maxLevel: 5,
    seedCosts: [3, 7, 14, 26, 48],
  },
  critical_scythe: {
    id: 'critical_scythe',
    name: 'Fauche critique',
    description: '+6 % de chance de Coup Critique (×2,5 dégâts) par niveau',
    maxLevel: 4,
    seedCosts: [4, 10, 22, 42],
  },
  soil_memory: {
    id: 'soil_memory',
    name: 'Mémoire du sol',
    description: '+30 % récolte globale permanente dès le départ',
    maxLevel: 5,
    seedCosts: [3, 6, 12, 24, 45],
  },
  golden_seeds: {
    id: 'golden_seeds',
    name: 'Semences d’or',
    description: '+3 % de chance de Parcelle Dorée (×3 récolte) par niveau',
    maxLevel: 5,
    seedCosts: [4, 9, 18, 34, 60],
  },
  abundant_soil: {
    id: 'abundant_soil',
    name: 'Terre d’abondance',
    description: '+2 % de chance de Grosse Culture (×3 récolte, 2× PV) par niveau',
    maxLevel: 5,
    seedCosts: [5, 11, 22, 40, 70],
  },
  spring_momentum: {
    id: 'spring_momentum',
    name: 'Élan du printemps',
    description: 'Démarre chaque année avec +1 niveau gratuit en Faux et Terre fertile',
    maxLevel: 3,
    seedCosts: [5, 14, 32],
  },
  offline_efficiency: {
    id: 'offline_efficiency',
    name: 'Repos productif',
    description: 'Rendement hors-ligne +15 % et durée max augmentée',
    maxLevel: 4,
    seedCosts: [4, 9, 18, 36],
  },
  extra_mill_slot: {
    id: 'extra_mill_slot',
    name: 'Atelier agrandi',
    description: '+1 emplacement permanent au Moulin (jusqu’à 3)',
    maxLevel: 2,
    seedCosts: [8, 25],
  },
  tool_reservoir: {
    id: 'tool_reservoir',
    name: 'Réservoir d’Outils',
    description: '+1 charge max hors-ligne & +15 % recharge d’Outils',
    maxLevel: 4,
    seedCosts: [4, 10, 22, 42],
  },
  auto_mill_loop: {
    id: 'auto_mill_loop',
    name: 'Meunier autonome',
    description: 'Débloque la boucle automatique des recettes au Moulin',
    maxLevel: 1,
    seedCosts: [16],
  },
};

export const ALMANAC_ORDER: AlmanacUpgradeId[] = [
  'ancestral_cadastre',
  'ancestral_steel',
  'living_spring',
  'critical_scythe',
  'soil_memory',
  'golden_seeds',
  'abundant_soil',
  'offline_efficiency',
  'tool_reservoir',
  'spring_momentum',
  'extra_mill_slot',
  'auto_mill_loop',
];

export const WEATHERS: Record<
  WeatherId,
  { id: WeatherId; name: string; bonusLabel: string; growthMult: number; millMult: number; goldenBonus: number }
> = {
  sunny: {
    id: 'sunny',
    name: 'Soleil doux',
    bonusLabel: 'Pousse +15 %',
    growthMult: 1.15,
    millMult: 1,
    goldenBonus: 0,
  },
  drizzle: {
    id: 'drizzle',
    name: 'Petite bruine',
    bonusLabel: 'Moulin +15 %',
    growthMult: 1,
    millMult: 1.15,
    goldenBonus: 0,
  },
  golden_breeze: {
    id: 'golden_breeze',
    name: 'Brise dorée',
    bonusLabel: 'Dorées +6 %',
    growthMult: 1,
    millMult: 1,
    goldenBonus: 0.06,
  },
};

export const WEATHER_CYCLE: WeatherId[] = ['sunny', 'drizzle', 'golden_breeze'];
