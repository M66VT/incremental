/** Bosses and what they unlock. */
import type { BossId } from '../types';

export interface BossConfig {
  id: BossId;
  order: number;
  name: string;
  shortName: string;
  subtitle: string;
  maxHp: number;
  regenPerSecond: number;
  durationSeconds: number;
  recommendedWave: number;
  requiresBoss?: BossId;
  unlocksLabel: string;
  victorySummary: string;
  fleeMessage: string;
}

export const BOSSES: Record<BossId, BossConfig> = {
  amber_marmot: {
    id: 'amber_marmot',
    order: 1,
    name: 'La Marmotte d’Ambre',
    shortName: 'Marmotte',
    subtitle: 'Gardienne du Val Doré',
    maxHp: 340,
    regenPerSecond: 4.5,
    durationSeconds: 25,
    recommendedWave: 4,
    unlocksLabel: 'Débloque la Boutique de Rosée & le Mode Hors Ligne',
    victorySummary:
      'La Boutique et le Mode Hors Ligne sont débloqués — ta première Perle de Rosée t’attend !',
    fleeMessage: 'La Marmotte s’est enfuie !',
  },
  orchard_boar: {
    id: 'orchard_boar',
    order: 2,
    name: 'Le Sanglier-Braise',
    shortName: 'Sanglier',
    subtitle: 'Gardien du Verger',
    maxHp: 740,
    regenPerSecond: 8,
    durationSeconds: 30,
    recommendedWave: 6,
    requiresBoss: 'amber_marmot',
    unlocksLabel: 'Débloque le Prestige (Sanctuaire d’Ambre)',
    victorySummary: 'Le Sanctuaire d’Ambre est ouvert — tu peux récolter ton Ambre et lancer un Prestige !',
    fleeMessage: 'Le Sanglier-Braise a chargé hors de la clairière !',
  },
  copper_fox: {
    id: 'copper_fox',
    order: 3,
    name: 'Le Renard de Cuivre',
    shortName: 'Renard',
    subtitle: 'Voleur d’Outils',
    maxHp: 1450,
    regenPerSecond: 15,
    durationSeconds: 30,
    recommendedWave: 7,
    requiresBoss: 'orchard_boar',
    unlocksLabel: 'Débloque la Besace & les Papillons (+3 objets)',
    victorySummary:
      'La Besace est débloquée (+2 Lames Élargies & 1 Sablier Solaire) et les Papillons peuvent apparaître à chaque vague terminée !',
    fleeMessage: 'Le Renard de Cuivre a filé dans les fourrés !',
  },
  golden_crow: {
    id: 'golden_crow',
    order: 4,
    name: 'Le Corbeau Doré',
    shortName: 'Corbeau',
    subtitle: 'Pilleur des Moissons',
    maxHp: 2500,
    regenPerSecond: 25,
    durationSeconds: 30,
    recommendedWave: 8,
    requiresBoss: 'copper_fox',
    unlocksLabel: 'Débloque la Ruche (Abeille Faucheuse à XP automatique)',
    victorySummary:
      'La Ruche est ouverte — ton Abeille Faucheuse survole le champ et monte automatiquement en niveau !',
    fleeMessage: 'Le Corbeau Doré s’est envolé dans les nuages !',
  },
  granary_rat_king: {
    id: 'granary_rat_king',
    order: 5,
    name: 'Le Rat-Roi du Grenier',
    shortName: 'Rat-Roi',
    subtitle: 'Pilleur des Sacs de Farine',
    maxHp: 4600,
    regenPerSecond: 44,
    durationSeconds: 30,
    recommendedWave: 9,
    requiresBoss: 'golden_crow',
    unlocksLabel: 'Débloque le Moulin (Farine, Pain & Coup Critique)',
    victorySummary:
      'Le Moulin est ouvert — démarre la Meule pour moudre ton Blé en Farine et débloquer les Coups Critiques !',
    fleeMessage: 'Le Rat-Roi a détalé dans les combles du grenier !',
  },
};

export const BOSS_ORDER: readonly BossId[] = [
  'amber_marmot',
  'orchard_boar',
  'copper_fox',
  'golden_crow',
  'granary_rat_king',
];
