import type { CalendarSeasonId, YearUpgradeId } from '../types';
import { genExpInts } from './costCurves';

export interface AscensionRankConfig {
  rank: number;
  title: string;
  requiredWave: number;
  powerBonus: number; // +10%..+26% per rank
  yieldBonus: number;
  speedBonus: number; // growth & mill speed
  seedBonus: number;
  bonusWaveSkip: number; // passive wave-skip bonus
}

/**
 * Permanent Ascension Ranks (1..10) unlocked upon ascending at or past each milestone wave.
 * Bonuses stack cumulatively across all unlocked ranks.
 */
export const ASCENSION_RANKS: AscensionRankConfig[] = [
  { rank: 1, title: 'Semeur Éveillé', requiredWave: 8, powerBonus: 0.1, yieldBonus: 0.08, speedBonus: 0.04, seedBonus: 0.06, bonusWaveSkip: 0 },
  { rank: 2, title: 'Faucheur du Verger', requiredWave: 15, powerBonus: 0.1, yieldBonus: 0.08, speedBonus: 0.04, seedBonus: 0.06, bonusWaveSkip: 0.01 },
  { rank: 3, title: 'Gardien des Sillons', requiredWave: 24, powerBonus: 0.12, yieldBonus: 0.1, speedBonus: 0.05, seedBonus: 0.08, bonusWaveSkip: 0.01 },
  { rank: 4, title: 'Maître des Baies', requiredWave: 35, powerBonus: 0.12, yieldBonus: 0.1, speedBonus: 0.05, seedBonus: 0.08, bonusWaveSkip: 0.01 },
  { rank: 5, title: 'Seigneur d’Ambre', requiredWave: 48, powerBonus: 0.14, yieldBonus: 0.12, speedBonus: 0.06, seedBonus: 0.1, bonusWaveSkip: 0.01 },
  { rank: 6, title: 'Alchimiste du Moulin', requiredWave: 62, powerBonus: 0.16, yieldBonus: 0.14, speedBonus: 0.06, seedBonus: 0.1, bonusWaveSkip: 0.01 },
  { rank: 7, title: 'Veilleur de Brume', requiredWave: 75, powerBonus: 0.18, yieldBonus: 0.15, speedBonus: 0.07, seedBonus: 0.12, bonusWaveSkip: 0.02 },
  { rank: 8, title: 'Tisseur d’Étoiles', requiredWave: 88, powerBonus: 0.2, yieldBonus: 0.16, speedBonus: 0.08, seedBonus: 0.14, bonusWaveSkip: 0.02 },
  { rank: 9, title: 'Héraut Céleste', requiredWave: 96, powerBonus: 0.22, yieldBonus: 0.18, speedBonus: 0.08, seedBonus: 0.16, bonusWaveSkip: 0.02 },
  { rank: 10, title: 'Légende des 100 Vagues', requiredWave: 100, powerBonus: 0.26, yieldBonus: 0.22, speedBonus: 0.1, seedBonus: 0.2, bonusWaveSkip: 0.04 },
];

export const CALENDAR_SEASON_ORDER: CalendarSeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export interface CalendarSeasonConfig {
  id: CalendarSeasonId;
  name: string;
  shortName: string;
  title: string;
  accentColor: string;
  bgTint: string;
  bullets: string[];
}

export const CALENDAR_SEASONS: Record<CalendarSeasonId, CalendarSeasonConfig> = {
  spring: {
    id: 'spring',
    name: 'Printemps',
    shortName: 'Print.',
    title: 'Floraison',
    accentColor: '#78d45b',
    bgTint: '#26451e',
    bullets: [
      'Pousse +15 % • Arrosage +12 %',
      '10 % repousse immédiate à 50 % après récolte',
      'Averse recharge +15 % plus vite',
      '+3 % Saut de vague (+2 vagues)',
    ],
  },
  summer: {
    id: 'summer',
    name: 'Été',
    shortName: 'Été',
    title: 'Canicule & Pollinisation',
    accentColor: '#ffd24d',
    bgTint: '#593b0c',
    bullets: [
      'Papillons 1,4× plus fréquents (+10 % Ambre ✦)',
      'Chance Grosses & Dorées ×1,25',
      'Critique : fait mûrir +12 % une case voisine',
      'Abeilles +10 % plus rapides',
    ],
  },
  autumn: {
    id: 'autumn',
    name: 'Automne',
    shortName: 'Aut.',
    title: 'Grandes Vendanges',
    accentColor: '#e87d35',
    bgTint: '#52250e',
    bullets: [
      'Moulin +18 % vitesse • +5 % double fournée',
      'Contrats +15 % Or & +1 Pt bonus (Prime/Royal)',
      'Rotation des cours boostés -15 % délai',
      'Rendement de toutes les récoltes +8 %',
    ],
  },
  winter: {
    id: 'winter',
    name: 'Hiver',
    shortName: 'Hiver',
    title: 'Givre & Solstice',
    accentColor: '#7ee6ff',
    bgTint: '#16364d',
    bullets: [
      'Épreuve : Pousse -10 % • Plants +15 % PV',
      'Cristallisation d’Ambre ✦ ×1,5 • +3 % Crit (×1,1 dmg)',
      'Ascension : +20 % Graines + Anneaux d’Année ◎',
      'Déclenche la Nouvelle Année & le Coffre du Solstice',
    ],
  },
};

export interface YearUpgradeConfig {
  id: YearUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  ringCosts: number[];
}

export const YEAR_UPGRADES: Record<YearUpgradeId, YearUpgradeConfig> = {
  eternal_rings: {
    id: 'eternal_rings',
    name: 'Cernes de l’Arbre',
    description: '+6% Faux & +6% Récolte (toutes saisons)',
    maxLevel: 15,
    ringCosts: genExpInts(15, 1, 1.38),
  },
  solstice_vault: {
    id: 'solstice_vault',
    name: 'Trésor du Solstice',
    description: '+2 Ambre Nouvel An • +5% Graines',
    maxLevel: 12,
    ringCosts: genExpInts(12, 1, 1.42),
  },
  spring_bloom: {
    id: 'spring_bloom',
    name: 'Sève d’Avril',
    description: '+4% pousse/bourgeons & +1% Saut (Printemps)',
    maxLevel: 12,
    ringCosts: genExpInts(12, 1, 1.38),
  },
  summer_solstice: {
    id: 'summer_solstice',
    name: 'Feu de Juillet',
    description: '+5% Grosses/Dorées & abeilles (Été)',
    maxLevel: 12,
    ringCosts: genExpInts(12, 1, 1.38),
  },
  autumn_cellar: {
    id: 'autumn_cellar',
    name: 'Vendange d’Octobre',
    description: '+5% Moulin/Contrats & +1,5% ×2 fournée (Automne)',
    maxLevel: 12,
    ringCosts: genExpInts(12, 1, 1.38),
  },
  winter_hearth: {
    id: 'winter_hearth',
    name: 'Âtre de Janvier',
    description: 'Adoucit Givre • +5% Graines & +8% Ambre (Hiver)',
    maxLevel: 10,
    ringCosts: genExpInts(10, 1, 1.42),
  },
  radiant_seasons: {
    id: 'radiant_seasons',
    name: 'Ciels Radieux',
    description: '+5% chance Saison Radieuse ★ (effets ×1,5)',
    maxLevel: 10,
    ringCosts: genExpInts(10, 2, 1.4),
  },
  calendar_mastery: {
    id: 'calendar_mastery',
    name: 'Cadran Solaire',
    description: 'Choisis librement ta prochaine Saison',
    maxLevel: 1,
    ringCosts: [6],
  },
};

export const YEAR_UPGRADE_ORDER: YearUpgradeId[] = [
  'eternal_rings',
  'solstice_vault',
  'spring_bloom',
  'summer_solstice',
  'autumn_cellar',
  'winter_hearth',
  'radiant_seasons',
  'calendar_mastery',
];
