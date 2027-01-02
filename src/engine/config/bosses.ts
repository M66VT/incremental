/** Bosses and what they unlock. */
import type { BossId } from '../types';
import { getWaveConfig } from './field';
import { MILL_GOODS } from './mill';

export interface BossConfig {
  id: BossId;
  order: number;
  wave: number; // Holds the way out of this wave until beaten once
  name: string;
  shortName: string;
  subtitle: string;
  unlocksLabel: string;
  victorySummary: string;
  fleeMessage: string;
}

export const BOSSES: Record<BossId, BossConfig> = {
  amber_marmot: {
    id: 'amber_marmot',
    order: 1,
    wave: 3,
    name: 'La Marmotte d’Ambre',
    shortName: 'Marmotte',
    subtitle: 'Gardienne du Val Doré',
    unlocksLabel: 'Débloque l’Abeille Faucheuse, le hors ligne et la Boutique',
    victorySummary: 'Une Abeille Faucheuse récolte seule, même en ton absence. Et la Boutique est ouverte !',
    fleeMessage: 'La Marmotte s’est enfuie !',
  },
  barn_ram: {
    id: 'barn_ram',
    order: 2,
    wave: 4,
    name: 'Le Bélier du Portail',
    shortName: 'Bélier',
    subtitle: 'Gardien de la Grange',
    unlocksLabel: 'Débloque la Grange',
    victorySummary: 'La Grange est ouverte : achète de nouvelles cases avec ta récolte. Elles restent pour toujours.',
    fleeMessage: 'Le Bélier a refermé le portail !',
  },
  orchard_boar: {
    id: 'orchard_boar',
    order: 3,
    wave: 5,
    name: 'Le Sanglier-Braise',
    shortName: 'Sanglier',
    subtitle: 'Gardien du Verger',
    unlocksLabel: 'Débloque le Combo et la Frénésie',
    victorySummary: 'Fauche des cases différentes à la suite : le Combo monte, puis la Frénésie éclate.',
    fleeMessage: 'Le Sanglier-Braise a chargé hors de la clairière !',
  },
  copper_fox: {
    id: 'copper_fox',
    order: 4,
    wave: 8,
    name: 'Le Renard de Cuivre',
    shortName: 'Renard',
    subtitle: 'Voleur d’Outils',
    unlocksLabel: 'Débloque la Besace, les Papillons et les Talents',
    victorySummary: 'La Besace est à toi (2 Lames, 1 Sablier). Un premier Papillon t’attend sur le champ, et ta fiole cache parfois des morceaux de trèfle de talent !',
    fleeMessage: 'Le Renard de Cuivre a filé dans les fourrés !',
  },
  golden_crow: {
    id: 'golden_crow',
    order: 5,
    wave: 11,
    name: 'Le Corbeau Doré',
    shortName: 'Corbeau',
    subtitle: 'Pilleur des Moissons',
    unlocksLabel: 'Débloque l’Abeille Arroseuse',
    victorySummary: 'L’Abeille Arroseuse rejoint la Ruche : elle arrose toute seule, même en ton absence.',
    fleeMessage: 'Le Corbeau Doré s’est envolé dans les nuages !',
  },
  granary_rat_king: {
    id: 'granary_rat_king',
    order: 6,
    wave: 14,
    name: 'Le Rat-Roi du Grenier',
    shortName: 'Rat-Roi',
    subtitle: 'Pilleur des Sacs de Farine',
    unlocksLabel: 'Débloque le Moulin',
    victorySummary: `Le Moulin est ouvert : voici ${MILL_GOODS.flour.pearls} Perles de Rosée pour lancer la Meule !`,
    fleeMessage: 'Le Rat-Roi a détalé dans les combles du grenier !',
  },
  bramble_hedgehog: {
    id: 'bramble_hedgehog',
    order: 7,
    wave: 18,
    name: 'Le Hérisson des Ronces',
    shortName: 'Hérisson',
    subtitle: 'Rempart du Grand Verger',
    unlocksLabel: 'Débloque le Prestige',
    victorySummary: 'Le Sanctuaire d’Ambre est ouvert : recommence le chemin, bien plus fort et bien plus vite.',
    fleeMessage: 'Le Hérisson des Ronces s’est roulé en boule jusqu’aux fourrés !',
  },
  pond_toad: {
    id: 'pond_toad',
    order: 8,
    wave: 22,
    name: 'Le Crapaud de Rosée',
    shortName: 'Crapaud',
    subtitle: 'Gardien des Eaux du Verger',
    unlocksLabel: 'Débloque les améliorations des Abeilles',
    victorySummary: 'La Ruche s’améliore : tes Pommes rendent toutes les Abeilles plus fortes, pour toujours.',
    fleeMessage: 'Le Crapaud de Rosée a plongé au fond de la mare !',
  },
  merchant_badger: {
    id: 'merchant_badger',
    order: 9,
    wave: 26,
    name: 'Le Blaireau Colporteur',
    shortName: 'Blaireau',
    subtitle: 'Racketteur du Marché',
    unlocksLabel: 'Débloque le Marché',
    victorySummary: 'Le Marché est ouvert : vends tes récoltes, et améliore tes Abeilles avec l’Or.',
    fleeMessage: 'Le Blaireau Colporteur a remballé son étal !',
  },
  ember_salamander: {
    id: 'ember_salamander',
    order: 10,
    wave: 30,
    name: 'La Salamandre des Braises',
    shortName: 'Salamandre',
    subtitle: 'Gardienne du Foyer',
    unlocksLabel: 'Débloque le Palier 2 du Prestige',
    victorySummary: 'Le Palier 2 est ouvert : une Faux qui porte plus loin, et des outils qui se souviennent.',
    fleeMessage: 'La Salamandre a glissé sous les braises !',
  },
  silk_spider: {
    id: 'silk_spider',
    order: 11,
    wave: 35,
    name: 'L’Araignée de Soie',
    shortName: 'Araignée',
    subtitle: 'Geôlière des Papillons',
    unlocksLabel: 'Débloque le Village',
    victorySummary: 'Des familles cherchent une terre : bâtis leur Village ! Et les Papillons portent jusqu’à trois Perles.',
    fleeMessage: 'L’Araignée s’est hissée hors de vue !',
  },
  hourglass_owl: {
    id: 'hourglass_owl',
    order: 12,
    wave: 40,
    name: 'La Chouette du Temps',
    shortName: 'Chouette',
    subtitle: 'Mémoire des Moissons',
    unlocksLabel: 'Débloque l’Abeille Glaneuse',
    victorySummary: 'L’Abeille Glaneuse remonte le temps : chaque récolte rapporte aussi les cultures d’avant.',
    fleeMessage: 'La Chouette s’est effacée dans la nuit !',
  },
  gilded_stag: {
    id: 'gilded_stag',
    order: 13,
    wave: 45,
    name: 'Le Cerf Doré',
    shortName: 'Cerf',
    subtitle: 'Seigneur des Clairières',
    unlocksLabel: 'Débloque les cultures dorées',
    victorySummary: 'Des cultures dorées peuvent pousser : elles rapportent dix fois plus !',
    fleeMessage: 'Le Cerf Doré a bondi hors de la clairière !',
  },
  stone_tortoise: {
    id: 'stone_tortoise',
    order: 14,
    wave: 50,
    name: 'La Tortue de Pierre',
    shortName: 'Tortue',
    subtitle: 'Doyenne des Coteaux',
    unlocksLabel: 'Débloque le Palier 3 du Prestige',
    victorySummary: 'Le Palier 3 est ouvert : plus de cultures dorées, et des Frénésies plus longues.',
    fleeMessage: 'La Tortue est rentrée dans sa carapace !',
  },
  mist_wolf: {
    id: 'mist_wolf',
    order: 15,
    wave: 55,
    name: 'Le Loup des Brumes',
    shortName: 'Loup',
    subtitle: 'Ombre des Vignes',
    unlocksLabel: 'Débloque les essaims de Papillons',
    victorySummary: 'Les Papillons peuvent maintenant arriver par quatre !',
    fleeMessage: 'Le Loup s’est dissous dans la brume !',
  },
  hornet_queen: {
    id: 'hornet_queen',
    order: 16,
    wave: 60,
    name: 'La Reine Frelon',
    shortName: 'Frelon',
    subtitle: 'Tyran des Ruches',
    unlocksLabel: 'Débloque la Reine des Abeilles',
    victorySummary: 'Ta Reine est de retour : elle rend toutes les Abeilles plus fortes.',
    fleeMessage: 'La Reine Frelon a regagné son nid !',
  },
  iron_mole: {
    id: 'iron_mole',
    order: 17,
    wave: 66,
    name: 'La Taupe de Fer',
    shortName: 'Taupe',
    subtitle: 'Fouisseuse d’Orage',
    unlocksLabel: 'Débloque le Palier 4 du Prestige',
    victorySummary: 'Le Palier 4 est ouvert : des Abeilles permanentes plus fortes, et plus d’Ambre.',
    fleeMessage: 'La Taupe a creusé une sortie !',
  },
  cursed_scarecrow: {
    id: 'cursed_scarecrow',
    order: 18,
    wave: 72,
    name: 'L’Épouvantail Maudit',
    shortName: 'Épouvantail',
    subtitle: 'Maître des Sillons',
    unlocksLabel: 'Débloque les parcelles dorées',
    victorySummary: 'Choisis tes parcelles dorées dans le Plan du champ : elles rapportent trois fois plus.',
    fleeMessage: 'L’Épouvantail s’est effondré en paille !',
  },
  storm_heron: {
    id: 'storm_heron',
    order: 19,
    wave: 80,
    name: 'Le Héron d’Orage',
    shortName: 'Héron',
    subtitle: 'Veilleur de l’Étang',
    unlocksLabel: 'Débloque les Papillons Dorés',
    victorySummary: 'Des Papillons Dorés passent parfois : leur butin est cinq fois plus gros !',
    fleeMessage: 'Le Héron s’est envolé avec l’orage !',
  },
  frost_bear: {
    id: 'frost_bear',
    order: 20,
    wave: 90,
    name: 'L’Ours de Givre',
    shortName: 'Ours',
    subtitle: 'Dernier Rempart',
    unlocksLabel: 'Débloque le Palier 5 du Prestige',
    victorySummary: 'Le Palier 5 est ouvert : des parcelles dorées en plus.',
    fleeMessage: 'L’Ours est retourné à son long sommeil !',
  },
  amber_dragon: {
    id: 'amber_dragon',
    order: 21,
    wave: 100,
    name: 'Le Dragon d’Ambre',
    shortName: 'Dragon',
    subtitle: 'Cœur du Val',
    unlocksLabel: 'La Couronne d’Ambre',
    victorySummary: 'La Couronne d’Ambre est à toi : dégâts et récoltes doublés, pour toujours. Le Val est sauvé !',
    fleeMessage: 'Le Dragon s’est rendormi dans l’ambre !',
  },
};

export const BOSS_ORDER: readonly BossId[] = [
  'amber_marmot',
  'barn_ram',
  'orchard_boar',
  'copper_fox',
  'golden_crow',
  'granary_rat_king',
  'bramble_hedgehog',
  'pond_toad',
  'merchant_badger',
  'ember_salamander',
  'silk_spider',
  'hourglass_owl',
  'gilded_stag',
  'stone_tortoise',
  'mist_wolf',
  'hornet_queen',
  'iron_mole',
  'cursed_scarecrow',
  'storm_heron',
  'frost_bear',
  'amber_dragon',
];

/** The Bosses that teach the fight are shorter than the others. */
const LESSON_FIGHT_SECONDS = 60;
const FULL_FIGHT_SECONDS = 90;
const LAST_LESSON_BOSS_ORDER = 6;
/** What weak points and stuns add to a held thumb, for a decent player. */
export const BOSS_SKILL_FACTOR = 2;
/** Margin a thumb held still needs: it cannot dodge what the Boss throws. */
export const BOSS_READY_MARGIN = 1.25;
export const MAX_BOSS_STARS = 3;
export const BOSS_REGEN_SHARE = 0.12; // Of its full HP, over a whole fight

/**
 * HP of a boss compared with one crop of its wave: the lever that sets when it falls. It is
 * the only gate: a Boss can be faced at once, so the first ones ask for more than their wave gives,
 * and send the player to the Bench and the Barn.
 */
export const BOSS_TOUGHNESS: Record<BossId, number> = {
  amber_marmot: 168,
  barn_ram: 180,
  orchard_boar: 176,
  copper_fox: 140,
  golden_crow: 88,
  granary_rat_king: 60,
  bramble_hedgehog: 12,
  pond_toad: 54,
  merchant_badger: 10.8,
  ember_salamander: 8.6,
  silk_spider: 7.2,
  hourglass_owl: 9.6,
  gilded_stag: 7,
  stone_tortoise: 7,
  mist_wolf: 6,
  hornet_queen: 3,
  iron_mole: 1.6,
  cursed_scarecrow: 0.8,
  storm_heron: 0.5,
  frost_bear: 0.045,
  amber_dragon: 0.016,
};

export function getBossFightSeconds(bossId: BossId): number {
  return BOSSES[bossId].order <= LAST_LESSON_BOSS_ORDER ? LESSON_FIGHT_SECONDS : FULL_FIGHT_SECONDS;
}

export function getBossMaxHp(bossId: BossId): number {
  return Math.round(getWaveConfig(BOSSES[bossId].wave).baseHp * BOSS_TOUGHNESS[bossId]);
}

export function getBossRegenPerSecond(bossId: BossId): number {
  return (getBossMaxHp(bossId) * BOSS_REGEN_SHARE) / getBossFightSeconds(bossId);
}

/** Boss that holds the way out of this wave, if any. */
export function getWaveBoss(wave: number): BossId | null {
  return BOSS_ORDER.find((id) => BOSSES[id].wave === wave) ?? null;
}
