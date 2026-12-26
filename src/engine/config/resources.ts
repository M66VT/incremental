import type { CompanionId, CropId, FairId, GoodId, ResourceId, ToolId } from '../types';

export interface CropConfig {
  id: CropId;
  name: string;
  sellPrice: number;
  color: string;
  associatedGood: GoodId;
  unlockWave: number;
}

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Épi de Soleil',
    sellPrice: 2,
    color: '#f0b849',
    associatedGood: 'flour',
    unlockWave: 1,
  },
  apple: {
    id: 'apple',
    name: 'Pomme-Braise',
    sellPrice: 7,
    color: '#e05344',
    associatedGood: 'cider',
    unlockWave: 13,
  },
  berry: {
    id: 'berry',
    name: 'Mûre de Rosée',
    sellPrice: 22,
    color: '#865bb8',
    associatedGood: 'jam',
    unlockWave: 27,
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Courge-Lanterne',
    sellPrice: 65,
    color: '#eb802d',
    associatedGood: 'pie',
    unlockWave: 45,
  },
  lavender: {
    id: 'lavender',
    name: 'Lavande de Brume',
    sellPrice: 190,
    color: '#a378d9',
    associatedGood: 'elixir',
    unlockWave: 65,
  },
  starflower: {
    id: 'starflower',
    name: 'Lys Astral',
    sellPrice: 580,
    color: '#5ad2f7',
    associatedGood: 'starlight_nectar',
    unlockWave: 85,
  },
};

export const CROP_ORDER: CropId[] = [
  'wheat',
  'apple',
  'berry',
  'pumpkin',
  'lavender',
  'starflower',
];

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
    name: 'Farine d’Or',
    inputId: 'wheat',
    inputAmount: 12,
    craftSeconds: 120,
    sellPrice: 36,
    color: '#f5e7c9',
  },
  bread: {
    id: 'bread',
    name: 'Miche Dorée',
    inputId: 'flour',
    inputAmount: 5,
    craftSeconds: 300,
    sellPrice: 230,
    requiresFair: 'fair_wheat',
    color: '#d98f43',
  },
  cider: {
    id: 'cider',
    name: 'Cidre de Braise',
    inputId: 'apple',
    inputAmount: 10,
    craftSeconds: 240,
    sellPrice: 120,
    requiresFair: 'fair_wheat',
    color: '#de7833',
  },
  jam: {
    id: 'jam',
    name: 'Confiture d’Aube',
    inputId: 'berry',
    inputAmount: 10,
    craftSeconds: 360,
    sellPrice: 350,
    requiresFair: 'fair_autumn',
    color: '#a34c82',
  },
  pie: {
    id: 'pie',
    name: 'Tarte Lanterne',
    inputId: 'pumpkin',
    inputAmount: 10,
    craftSeconds: 510,
    sellPrice: 980,
    requiresFair: 'fair_grand_harvest',
    color: '#e06e24',
  },
  elixir: {
    id: 'elixir',
    name: 'Élixir de Brume',
    inputId: 'lavender',
    inputAmount: 10,
    craftSeconds: 660,
    sellPrice: 2800,
    requiresFair: 'fair_twilight',
    color: '#8254c2',
  },
  starlight_nectar: {
    id: 'starlight_nectar',
    name: 'Nectar d’Étoile',
    inputId: 'starflower',
    inputAmount: 10,
    craftSeconds: 900,
    sellPrice: 8500,
    requiresFair: 'fair_twilight',
    color: '#42b6e6',
  },
};

export const GOOD_ORDER: GoodId[] = [
  'flour',
  'bread',
  'cider',
  'jam',
  'pie',
  'elixir',
  'starlight_nectar',
];

export interface FairConfig {
  id: FairId;
  order: number;
  name: string;
  requirements: { goodId: GoodId; amount: number }[];
  rewardSummary: string;
  permanentYieldBonus: number;
  permanentPowerBonus: number;
  amberReward: number;
}

export const FAIRS: Record<FairId, FairConfig> = {
  fair_wheat: {
    id: 'fair_wheat',
    order: 1,
    name: 'Fête des Gerbes',
    requirements: [{ goodId: 'flour', amount: 25 }],
    rewardSummary: 'Braise • Cristallisation • Miche & Cidre • +5 Ambre • +20%',
    permanentYieldBonus: 0.2,
    permanentPowerBonus: 0.2,
    amberReward: 5,
  },
  fair_autumn: {
    id: 'fair_autumn',
    order: 2,
    name: 'Foire aux Pressoirs',
    requirements: [
      { goodId: 'flour', amount: 45 },
      { goodId: 'cider', amount: 25 },
    ],
    rewardSummary: 'Roux • Moisson éclair • Confiture • +12 Ambre • +25%',
    permanentYieldBonus: 0.25,
    permanentPowerBonus: 0.25,
    amberReward: 12,
  },
  fair_grand_harvest: {
    id: 'fair_grand_harvest',
    order: 3,
    name: 'Foire des Lanternes',
    requirements: [
      { goodId: 'bread', amount: 24 },
      { goodId: 'cider', amount: 35 },
      { goodId: 'jam', amount: 18 },
    ],
    rewardSummary: 'Tarte Lanterne • Arbre doré • +25 Ambre • +35% • +30% Graines',
    permanentYieldBonus: 0.35,
    permanentPowerBonus: 0.35,
    amberReward: 25,
  },
  fair_twilight: {
    id: 'fair_twilight',
    order: 4,
    name: 'Veillée des Brumes',
    requirements: [
      { goodId: 'jam', amount: 30 },
      { goodId: 'pie', amount: 24 },
    ],
    rewardSummary: 'Lune • Élixir & Nectar • +45 Ambre • +50%',
    permanentYieldBonus: 0.5,
    permanentPowerBonus: 0.5,
    amberReward: 45,
  },
  fair_celestial: {
    id: 'fair_celestial',
    order: 5,
    name: 'Nuit des Constellations',
    requirements: [
      { goodId: 'pie', amount: 35 },
      { goodId: 'elixir', amount: 25 },
      { goodId: 'starlight_nectar', amount: 15 },
    ],
    rewardSummary: 'Couronne • +80 Ambre • +70% • +40% Moulin • +35% Graines',
    permanentYieldBonus: 0.7,
    permanentPowerBonus: 0.7,
    amberReward: 80,
  },
};

export const FAIR_ORDER: FairId[] = [
  'fair_wheat',
  'fair_autumn',
  'fair_grand_harvest',
  'fair_twilight',
  'fair_celestial',
];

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
    name: 'Mellina, Reine Dorée',
    unlockHint: 'Active dès le début',
    bonusPerLevelLabel: '+4 % récolte & cadence des abeilles / niv.',
  },
  sheepdog: {
    id: 'sheepdog',
    name: 'Braise, Chien Berger',
    unlockHint: 'Débloqué à la Fête des Gerbes',
    requiresFair: 'fair_wheat',
    bonusPerLevelLabel: '+1 % Critique & +4 % bonus Rosée / niv.',
  },
  mill_fox: {
    id: 'mill_fox',
    name: 'Roux, Renard Meunier',
    unlockHint: 'Débloqué à la Foire aux Pressoirs',
    requiresFair: 'fair_autumn',
    bonusPerLevelLabel: '+4 % vitesse Moulin & +1,5 % double fournée / niv.',
  },
  night_owl: {
    id: 'night_owl',
    name: 'Lune, Hibou Veilleur',
    unlockHint: 'Débloqué à la Veillée des Brumes',
    requiresFair: 'fair_twilight',
    bonusPerLevelLabel: '+1 % Grosses/Dorées & +4 % rendement hors-ligne / niv.',
  },
};

export const COMPANION_ORDER: CompanionId[] = [
  'bee_queen',
  'sheepdog',
  'mill_fox',
  'night_owl',
];

export interface ToolConfig {
  id: ToolId;
  name: string;
  description: string;
  baseRechargeSeconds: number;
  baseMaxCharges: number;
  requiresFair?: FairId;
  requiresObelisk?: number;
}

export const TOOLS: Record<ToolId, ToolConfig> = {
  rain_shower: {
    id: 'rain_shower',
    name: 'Averse',
    description: 'Arrose toute la parcelle d’un coup',
    baseRechargeSeconds: 180,
    baseMaxCharges: 3,
    requiresObelisk: 1,
  },
  scythe_sweep: {
    id: 'scythe_sweep',
    name: 'Moisson éclair',
    description: 'Fauche tous les plants mûrs de la grille',
    baseRechargeSeconds: 240,
    baseMaxCharges: 3,
    requiresFair: 'fair_autumn',
  },
  amber_shake: {
    id: 'amber_shake',
    name: 'Secousse d’Ambre',
    description: 'Secoue l’Arbre-Mère pour cristalliser de l’Ambre Solaire sur la parcelle',
    baseRechargeSeconds: 12 * 60,
    baseMaxCharges: 2,
  },
};
