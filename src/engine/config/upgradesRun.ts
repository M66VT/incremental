import type { BenchUpgradeId, ContractUpgradeId, CostItem } from '../types';
import { genBenchCosts, genExpInts, genLinearCropCosts } from './costCurves';

export interface BenchUpgradeConfig {
  id: BenchUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  minLevel?: number;
  minWave?: number;
  minObelisk?: number;
  costs: CostItem[][];
}

// Temporary Season Bench upgrades:
// Early core upgrades are ultra-linear (50 levels = +100%, +2%/level, paid gently in Wheat!)
// Advanced upgrades unlock later via Obelisk Tech Tiers, Farmer Level and Waves.
export const BENCH_UPGRADES: Record<BenchUpgradeId, BenchUpgradeConfig> = {
  scythe: {
    id: 'scythe',
    name: 'Faux de Cuivre',
    description: '+2% dégâts de faux par niveau (50 niv. = +100%)',
    maxLevel: 50,
    minLevel: 1,
    costs: genLinearCropCosts(50, 'wheat', 2, 1.15, 0.12),
  },
  watering: {
    id: 'watering',
    name: 'Sillon Vivant',
    description: '+2% pousse & arrosage par niveau (50 niv. = +100%)',
    maxLevel: 50,
    minLevel: 1,
    costs: genLinearCropCosts(50, 'wheat', 2, 1.1, 0.11),
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Main Fertile',
    description: '+2% quantité récoltée par niveau (50 niv. = +100%)',
    maxLevel: 50,
    minLevel: 1,
    costs: genLinearCropCosts(50, 'wheat', 3, 1.35, 0.14),
  },
  basket: {
    id: 'basket',
    name: 'Hotte d’Osier',
    description: '+2% double récolte par niveau (50 niv. = 100%)',
    maxLevel: 50,
    minLevel: 2,
    costs: genLinearCropCosts(50, 'wheat', 4, 1.6, 0.16),
  },
  mill_stone: {
    id: 'mill_stone',
    name: 'Ailes Tendues',
    description: '+2% vitesse Moulin par niveau (50 niv. = +100%)',
    maxLevel: 50,
    minLevel: 3,
    minObelisk: 1,
    costs: genLinearCropCosts(50, 'wheat', 6, 1.8, 0.18),
  },
  sharp_edge: {
    id: 'sharp_edge',
    name: 'Fil d’Éclair',
    description: '+1% Critique par niveau',
    maxLevel: 20,
    minLevel: 6,
    minWave: 8,
    minObelisk: 2,
    costs: genBenchCosts(
      20,
      120,
      1.52,
      0,
      ['wheat', 'apple', 'berry', 'pumpkin', 'lavender', 'starflower'],
      30,
      1.55,
    ),
  },
  giant_compost: {
    id: 'giant_compost',
    name: 'Humus des Géants',
    description: '+1% Grosses récoltes ×3 par niveau',
    maxLevel: 15,
    minLevel: 9,
    minWave: 15,
    minObelisk: 2,
    costs: genBenchCosts(
      15,
      420,
      1.6,
      0,
      ['apple', 'berry', 'pumpkin', 'lavender', 'starflower'],
      45,
      1.6,
    ),
  },
  golden_manure: {
    id: 'golden_manure',
    name: 'Cendre d’Or',
    description: '+1% Parcelles dorées ×4 par niveau',
    maxLevel: 15,
    minLevel: 12,
    minWave: 24,
    minObelisk: 3,
    costs: genBenchCosts(
      15,
      1400,
      1.62,
      0,
      ['berry', 'pumpkin', 'lavender', 'starflower'],
      55,
      1.62,
    ),
  },
  harvest_rhythm: {
    id: 'harvest_rhythm',
    name: 'Cadence du Vent',
    description: '+8% gain Élan & +0,5s durée',
    maxLevel: 15,
    minLevel: 15,
    minWave: 35,
    minObelisk: 4,
    costs: genBenchCosts(
      15,
      4500,
      1.6,
      0,
      ['berry', 'pumpkin', 'lavender', 'starflower'],
      70,
      1.65,
    ),
  },
  chain_edge: {
    id: 'chain_edge',
    name: 'Chant de Lame',
    description: '+2% Fauche en chaîne par niveau',
    maxLevel: 15,
    minLevel: 18,
    minWave: 48,
    minObelisk: 5,
    costs: genBenchCosts(
      15,
      15_000,
      1.6,
      0,
      ['pumpkin', 'lavender', 'starflower'],
      85,
      1.65,
    ),
  },
  astral_edge: {
    id: 'astral_edge',
    name: 'Éclat d’Étoile',
    description: '+2% Super-Crit Astral ×5',
    maxLevel: 12,
    minLevel: 24,
    minWave: 88,
    minObelisk: 7,
    costs: genBenchCosts(12, 200_000, 1.62, 0, ['lavender', 'starflower'], 130, 1.62),
  },
};

export const BENCH_ORDER: BenchUpgradeId[] = [
  'scythe',
  'watering',
  'harvest_yield',
  'basket',
  'mill_stone',
  'sharp_edge',
  'giant_compost',
  'golden_manure',
  'harvest_rhythm',
  'chain_edge',
  'astral_edge',
];

// Seasonal Obelisk-style Contract Upgrades — bought with Contract Points (Pts), RESET on every Ascension!
export interface ContractUpgradeConfig {
  id: ContractUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  pointCosts: number[];
}

export const CONTRACT_UPGRADES: Record<ContractUpgradeId, ContractUpgradeConfig> = {
  contract_slots: {
    id: 'contract_slots',
    name: 'Étal Agrandi',
    description: '+1 contrat simultané (3 → 5)',
    maxLevel: 2,
    pointCosts: [5, 18],
  },
  ascension_seal: {
    id: 'ascension_seal',
    name: 'Sceau de Guilde',
    description: '+0,25% Graines par contrat livré',
    maxLevel: 10,
    pointCosts: genExpInts(10, 2, 1.48),
  },
  gold_bounty: {
    id: 'gold_bounty',
    name: 'Bourse des Halles',
    description: '+8% Or par contrat',
    maxLevel: 15,
    pointCosts: genExpInts(15, 2, 1.4),
  },
  golden_contracts: {
    id: 'golden_contracts',
    name: 'Commandes Royales',
    description: '+1,5% contrat Doré (×3 + Ambre)',
    maxLevel: 12,
    pointCosts: genExpInts(12, 3, 1.42),
  },
  negotiation: {
    id: 'negotiation',
    name: 'Troc Habile',
    description: '-3% quantité demandée',
    maxLevel: 12,
    pointCosts: genExpInts(12, 3, 1.42),
  },
  auto_deliver: {
    id: 'auto_deliver',
    name: 'Messager du Val',
    description: 'Livre automatiquement dès que prêt',
    maxLevel: 1,
    pointCosts: [14],
  },
};

export const CONTRACT_UPGRADE_ORDER: ContractUpgradeId[] = [
  'contract_slots',
  'ascension_seal',
  'gold_bounty',
  'golden_contracts',
  'negotiation',
  'auto_deliver',
];
