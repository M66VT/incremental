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
    maxHp: 650, // Scythe level 6 is enough with the thumb held down
    regenPerSecond: 8,
    durationSeconds: 25,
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
    maxHp: 2250,
    regenPerSecond: 24.5,
    durationSeconds: 30,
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
    maxHp: 5000,
    regenPerSecond: 52,
    durationSeconds: 30,
    requiresBoss: 'orchard_boar',
    unlocksLabel: 'Débloque la Besace & les Papillons (+3 objets)',
    victorySummary:
      'La Besace est débloquée (+2 Lames Élargies & 1 Sablier Solaire) et les Papillons peuvent surgir des cultures que tu fauches !',
    fleeMessage: 'Le Renard de Cuivre a filé dans les fourrés !',
  },
  golden_crow: {
    id: 'golden_crow',
    order: 4,
    name: 'Le Corbeau Doré',
    shortName: 'Corbeau',
    subtitle: 'Pilleur des Moissons',
    maxHp: 8100,
    regenPerSecond: 81,
    durationSeconds: 30,
    requiresBoss: 'copper_fox',
    unlocksLabel: 'Débloque la Ruche (Abeille Faucheuse)',
    victorySummary:
      'La Ruche est ouverte — ton Abeille Faucheuse récolte seule, même en ton absence !',
    fleeMessage: 'Le Corbeau Doré s’est envolé dans les nuages !',
  },
  granary_rat_king: {
    id: 'granary_rat_king',
    order: 5,
    name: 'Le Rat-Roi du Grenier',
    shortName: 'Rat-Roi',
    subtitle: 'Pilleur des Sacs de Farine',
    maxHp: 12100,
    regenPerSecond: 116,
    durationSeconds: 30,
    requiresBoss: 'golden_crow',
    unlocksLabel: 'Débloque le Moulin (Farine, Pain & Coup Critique)',
    victorySummary:
      'Le Moulin est ouvert — démarre la Meule pour moudre ton Blé en Farine et débloquer les Coups Critiques !',
    fleeMessage: 'Le Rat-Roi a détalé dans les combles du grenier !',
  },
  bramble_hedgehog: {
    id: 'bramble_hedgehog',
    order: 6,
    name: 'Le Hérisson des Ronces',
    shortName: 'Hérisson',
    subtitle: 'Rempart du Grand Verger',
    maxHp: 16700,
    regenPerSecond: 162,
    durationSeconds: 30,
    requiresBoss: 'granary_rat_king',
    unlocksLabel: 'Débloque le Palier 2 du Prestige',
    victorySummary:
      'Le Palier 2 du Prestige est ouvert — plus de cases, une Faux plus large, et davantage de Papillons !',
    fleeMessage: 'Le Hérisson des Ronces s’est roulé en boule jusqu’aux fourrés !',
  },
  pond_toad: {
    id: 'pond_toad',
    order: 7,
    name: 'Le Crapaud de Rosée',
    shortName: 'Crapaud',
    subtitle: 'Gardien des Eaux du Verger',
    maxHp: 22100,
    regenPerSecond: 214,
    durationSeconds: 30,
    requiresBoss: 'bramble_hedgehog',
    unlocksLabel: 'Débloque l’Abeille Arroseuse',
    victorySummary:
      'L’Abeille Arroseuse rejoint la Ruche — elle arrose le champ toute seule, même en ton absence !',
    fleeMessage: 'Le Crapaud de Rosée a plongé au fond de la mare !',
  },
  merchant_badger: {
    id: 'merchant_badger',
    order: 8,
    name: 'Le Blaireau Colporteur',
    shortName: 'Blaireau',
    subtitle: 'Racketteur du Marché',
    maxHp: 29000,
    regenPerSecond: 283,
    durationSeconds: 30,
    requiresBoss: 'pond_toad',
    unlocksLabel: 'Débloque le Marché',
    victorySummary:
      'Le Marché est ouvert — vends tes récoltes contre de l’Or et améliore tes Abeilles à la Ruche !',
    fleeMessage: 'Le Blaireau Colporteur a remballé son étal !',
  },
};

export const BOSS_ORDER: readonly BossId[] = [
  'amber_marmot',
  'orchard_boar',
  'copper_fox',
  'golden_crow',
  'granary_rat_king',
  'bramble_hedgehog',
  'pond_toad',
  'merchant_badger',
];
