import type { AlmanacCategory, AlmanacTier, AlmanacUpgradeId, AmberUpgradeId } from '../types';
import { genExpInts } from './costCurves';

export interface AmberUpgradeConfig {
  id: AmberUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  amberCosts: number[];
}

export const AMBER_UPGRADES: Record<AmberUpgradeId, AmberUpgradeConfig> = {
  sap_flow: {
    id: 'sap_flow',
    name: 'Alambic Solaire',
    description: '-5% délai Don • +1✦ niv. 4, 8, 12',
    maxLevel: 12,
    amberCosts: genExpInts(12, 3, 1.45),
  },
  sap_vessel: {
    id: 'sap_vessel',
    name: 'Amphore de Résine',
    description: '+1 charge Don hors-ligne',
    maxLevel: 8,
    amberCosts: genExpInts(8, 4, 1.55),
  },
  crystallization: {
    id: 'crystallization',
    name: 'Écaille d’Ambre',
    description: '+0,15% / +0,5%★ drop Ambre récolte',
    maxLevel: 15,
    amberCosts: genExpInts(15, 4, 1.4),
  },
  amber_shake_unlock: {
    id: 'amber_shake_unlock',
    name: 'Frisson de l’Arbre',
    description: 'Outil Arbre-Mère + gain & recharge',
    maxLevel: 10,
    amberCosts: genExpInts(10, 6, 1.48),
  },
  butterfly_nectar: {
    id: 'butterfly_nectar',
    name: 'Miel des Ailes',
    description: '+6% chance Ambre sur Papillons',
    maxLevel: 10,
    amberCosts: genExpInts(10, 4, 1.45),
  },
  auto_wind_gift: {
    id: 'auto_wind_gift',
    name: 'Luciole du Vent',
    description: 'Auto-collecte des Dons du Vent',
    maxLevel: 1,
    amberCosts: [30],
  },
  golden_scythe_blessing: {
    id: 'golden_scythe_blessing',
    name: 'Tranchant d’Ambre',
    description: '+6% Faux & +5% récolte par niveau',
    maxLevel: 15,
    amberCosts: genExpInts(15, 4, 1.4),
  },
  golden_dew: {
    id: 'golden_dew',
    name: 'Rosée d’Or',
    description: '+1% Dorées ×4 & +1% Grosses ×3',
    maxLevel: 10,
    amberCosts: genExpInts(10, 5, 1.45),
  },
  wave_surge: {
    id: 'wave_surge',
    name: 'Souffle d’Ambre',
    description: '+1,5% Saut vague & +4% Graines',
    maxLevel: 12,
    amberCosts: genExpInts(12, 6, 1.42),
  },
};

export const AMBER_ORDER: AmberUpgradeId[] = [
  'sap_flow',
  'crystallization',
  'amber_shake_unlock',
  'sap_vessel',
  'butterfly_nectar',
  'golden_scythe_blessing',
  'golden_dew',
  'wave_surge',
  'auto_wind_gift',
];

export interface AlmanacUpgradeConfig {
  id: AlmanacUpgradeId;
  name: string;
  description: string;
  tier: AlmanacTier;
  category: AlmanacCategory;
  maxLevel: number;
  minWave?: number;
  seedCosts: number[];
}

export const ALMANAC_UPGRADES: Record<AlmanacUpgradeId, AlmanacUpgradeConfig> = {
  // --- Palier 1 : Fondations (Disponible dès la 1ère Ascension !) ---
  ancestral_steel: {
    id: 'ancestral_steel',
    name: 'Acier de Lune',
    description: '+10% dégâts de la faux par niveau',
    tier: 1,
    category: 'power',
    maxLevel: 25,
    seedCosts: genExpInts(25, 2, 1.32),
  },
  living_spring: {
    id: 'living_spring',
    name: 'Source de l’Aube',
    description: '+8% eau & vitesse pousse par niveau',
    tier: 1,
    category: 'power',
    maxLevel: 20,
    seedCosts: genExpInts(20, 2, 1.35),
  },
  soil_memory: {
    id: 'soil_memory',
    name: 'Mémoire des Racines',
    description: '+10% quantité récoltée par niveau',
    tier: 1,
    category: 'economy',
    maxLevel: 25,
    seedCosts: genExpInts(25, 2, 1.32),
  },
  critical_scythe: {
    id: 'critical_scythe',
    name: 'Œil du Faucheur',
    description: '+1% Critique par niveau',
    tier: 1,
    category: 'power',
    maxLevel: 15,
    seedCosts: genExpInts(15, 3, 1.4),
  },
  offline_efficiency: {
    id: 'offline_efficiency',
    name: 'Veille du Moulin',
    description: '+6% hors-ligne & +2h durée max',
    tier: 1,
    category: 'economy',
    maxLevel: 10,
    seedCosts: genExpInts(10, 3, 1.48),
  },
  extra_mill_slot: {
    id: 'extra_mill_slot',
    name: 'Meules Jumelles',
    description: '+1 meule permanente',
    tier: 1,
    category: 'economy',
    maxLevel: 3,
    seedCosts: [8, 28, 85],
  },
  // --- Palier 2 : Maîtrise (Verrouillé pour l'instant) ---
  wall_breaker: {
    id: 'wall_breaker',
    name: 'Brise-Rocher',
    description: '+10% dégâts Murs & Grosses',
    tier: 2,
    category: 'power',
    maxLevel: 15,
    minWave: 15,
    seedCosts: genExpInts(15, 3, 1.4),
  },
  abundant_soil: {
    id: 'abundant_soil',
    name: 'Sève des Géants',
    description: '+1% Grosses récoltes ×3 par niveau',
    tier: 2,
    category: 'economy',
    maxLevel: 15,
    minWave: 15,
    seedCosts: genExpInts(15, 3, 1.4),
  },
  tool_reservoir: {
    id: 'tool_reservoir',
    name: 'Outre d’Orage',
    description: '+6% recharge & +1 charge / 2 niv.',
    tier: 2,
    category: 'economy',
    maxLevel: 10,
    minWave: 15,
    seedCosts: genExpInts(10, 3, 1.48),
  },
  golden_seeds: {
    id: 'golden_seeds',
    name: 'Épis d’Or Pur',
    description: '+1% Parcelles dorées ×4 par niveau',
    tier: 2,
    category: 'economy',
    maxLevel: 15,
    minWave: 24,
    seedCosts: genExpInts(15, 3, 1.4),
  },
  // --- Palier 3 : Célérité & Vagues (Verrouillé pour l'instant) ---
  spring_momentum: {
    id: 'spring_momentum',
    name: 'Premier Sillon',
    description: '+1 Faux & Terre au départ',
    tier: 3,
    category: 'speed',
    maxLevel: 10,
    minWave: 24,
    seedCosts: genExpInts(10, 4, 1.52),
  },
  wave_momentum: {
    id: 'wave_momentum',
    name: 'Raccourci du Val',
    description: '-3% récoltes par vague',
    tier: 3,
    category: 'speed',
    maxLevel: 15,
    minWave: 24,
    seedCosts: genExpInts(15, 3, 1.4),
  },
  wave_skip: {
    id: 'wave_skip',
    name: 'Pas de Sept Lieues',
    description: '+2% Saut +2 vagues par niveau',
    tier: 3,
    category: 'speed',
    maxLevel: 15,
    minWave: 35,
    seedCosts: genExpInts(15, 4, 1.42),
  },
  starting_wave: {
    id: 'starting_wave',
    name: 'Bornes Anciennes',
    description: 'Départ Vague 3 → Vague 62',
    tier: 3,
    category: 'speed',
    maxLevel: 10,
    minWave: 35,
    seedCosts: genExpInts(10, 5, 1.55),
  },
  season_might: {
    id: 'season_might',
    name: 'Force des Saisons',
    description: '+1% Faux par niveau de Saison',
    tier: 3,
    category: 'power',
    maxLevel: 15,
    minWave: 35,
    seedCosts: genExpInts(15, 4, 1.42),
  },
  swift_sprout: {
    id: 'swift_sprout',
    name: 'Souffle d’Aube',
    description: '+3% pré-pousse par niveau',
    tier: 3,
    category: 'speed',
    maxLevel: 15,
    minWave: 48,
    seedCosts: genExpInts(15, 4, 1.4),
  },
};

export const ALMANAC_ORDER: AlmanacUpgradeId[] = [
  'ancestral_steel',
  'living_spring',
  'soil_memory',
  'critical_scythe',
  'offline_efficiency',
  'extra_mill_slot',
  'wall_breaker',
  'abundant_soil',
  'tool_reservoir',
  'golden_seeds',
  'spring_momentum',
  'wave_momentum',
  'wave_skip',
  'starting_wave',
  'season_might',
  'swift_sprout',
];
