export interface ObeliskTierConfig {
  level: number;
  name: string;
  subtitle: string;
  hp: number;
  timeLimitSeconds: number;
  unlockShort: string;
  unlockDetails: string;
  powerMultiplier: number; // Cumulative multiplicative Faux power tier!
  yieldBonus: number; // Cumulative permanent harvest yield bonus
  growthBonus: number; // Cumulative permanent growth speed bonus
  waveSkipBonus?: number;
  amberMult?: number;
  seedMult?: number;
  accentColor: string;
  stoneTint: string;
}

/**
 * Obelisk-style Boss Tiers (Boss #1 -> #10):
 * Players begin with ONLY the Établi & Boss #1. Defeating each Obelisk Boss unlocks a major
 * Tech Tier permanently across Ascensions and steps up the power tier smoothly!
 */
export const OBELISK_TIERS: ObeliskTierConfig[] = [
  {
    level: 1,
    name: 'Menhir du Sillon',
    subtitle: 'Palier Tech I',
    hp: 115,
    timeLimitSeconds: 25,
    unlockShort: 'Moulin & Averse',
    unlockDetails: 'Débloque le Moulin, l’Atelier permanent (cases & abeilles) et l’outil Averse.',
    powerMultiplier: 1.25,
    yieldBonus: 0.1,
    growthBonus: 0.15,
    accentColor: '#7be362',
    stoneTint: '#7a7d72',
  },
  {
    level: 2,
    name: 'Gardien des Halles',
    subtitle: 'Palier Tech II',
    hp: 260,
    timeLimitSeconds: 25,
    unlockShort: 'Marché & Paliers',
    unlockDetails: 'Débloque le Marché (Pièces d’or, Contrats) et la frise des Paliers 1–100.',
    powerMultiplier: 1.6,
    yieldBonus: 0.2,
    growthBonus: 0.25,
    accentColor: '#e87d4b',
    stoneTint: '#8a7363',
  },
  {
    level: 3,
    name: 'Stèle d’Ambre',
    subtitle: 'Palier Tech III',
    hp: 580,
    timeLimitSeconds: 30,
    unlockShort: 'Ambre & Dons du Vent',
    unlockDetails: 'Débloque l’Ambre Solaire ✦, les Dons du Vent, Papillons dorés et la Boutique d’Ambre.',
    powerMultiplier: 2.2,
    yieldBonus: 0.35,
    growthBonus: 0.35,
    accentColor: '#f5b433',
    stoneTint: '#8f6f42',
  },
  {
    level: 4,
    name: 'Totem des Gerbes',
    subtitle: 'Palier Tech IV',
    hp: 1400,
    timeLimitSeconds: 30,
    unlockShort: 'Foires du Village',
    unlockDetails: 'Débloque les Foires permanentes, recettes avancées et Compagnons.',
    powerMultiplier: 3.4,
    yieldBonus: 0.5,
    growthBonus: 0.45,
    accentColor: '#f5c447',
    stoneTint: '#8c7a4a',
  },
  {
    level: 5,
    name: 'Obélisque d’Ascension',
    subtitle: 'Palier Tech V',
    hp: 3800,
    timeLimitSeconds: 30,
    unlockShort: 'Ascension & Almanach',
    unlockDetails: 'Débloque l’Ascension, l’Almanach ancestral et le Cycle des 4 Saisons.',
    powerMultiplier: 6.0,
    yieldBonus: 0.7,
    growthBonus: 0.55,
    accentColor: '#9c78f5',
    stoneTint: '#59527a',
  },
  {
    level: 6,
    name: 'Colosse du Verger',
    subtitle: 'Palier Tech VI',
    hp: 12_500,
    timeLimitSeconds: 35,
    unlockShort: 'Puissance du Verger',
    unlockDetails: 'Décuple la Faux (×14) et renforce la poussée vers les Baies & Citrouilles.',
    powerMultiplier: 14.0,
    yieldBonus: 1.0,
    growthBonus: 0.7,
    accentColor: '#e05b4c',
    stoneTint: '#7a4d45',
  },
  {
    level: 7,
    name: 'Monolithe des Brumes',
    subtitle: 'Palier Tech VII',
    hp: 45_000,
    timeLimitSeconds: 35,
    unlockShort: 'Herbier (Cartes)',
    unlockDetails: 'Débloque l’Herbier et ses Cartes de Maîtrise permanentes.',
    powerMultiplier: 38.0,
    yieldBonus: 1.35,
    growthBonus: 0.85,
    accentColor: '#4bc4a8',
    stoneTint: '#3e6661',
  },
  {
    level: 8,
    name: 'Gardien des Lanternes',
    subtitle: 'Palier Tech VIII',
    hp: 180_000,
    timeLimitSeconds: 35,
    unlockShort: 'Saut +8 % & Puissance',
    unlockDetails: '+8 % chance de Saut de vague permanent et palier Faux ×115.',
    powerMultiplier: 115,
    yieldBonus: 1.8,
    growthBonus: 1.0,
    waveSkipBonus: 0.08,
    accentColor: '#ff9a3d',
    stoneTint: '#6e492e',
  },
  {
    level: 9,
    name: 'Obélisque Astral',
    subtitle: 'Palier Tech IX',
    hp: 800_000,
    timeLimitSeconds: 40,
    unlockShort: 'Ambre ×1,5 & Faux ×360',
    unlockDetails: 'Cristallisation d’Ambre ×1,5 et puissance de Faux ×360.',
    powerMultiplier: 360,
    yieldBonus: 2.4,
    growthBonus: 1.2,
    waveSkipBonus: 0.08,
    amberMult: 1.5,
    accentColor: '#6ad8ff',
    stoneTint: '#334d6e',
  },
  {
    level: 10,
    name: 'Titan du Sanctuaire',
    subtitle: 'Palier Tech X',
    hp: 4_200_000,
    timeLimitSeconds: 45,
    unlockShort: 'Couronne du Val (×2 Graines)',
    unlockDetails: 'Palier ultime : ×2 Graines d’Ascension à vie et Faux ×1 100 !',
    powerMultiplier: 1100,
    yieldBonus: 3.2,
    growthBonus: 1.5,
    waveSkipBonus: 0.12,
    amberMult: 1.5,
    seedMult: 2.0,
    accentColor: '#ffe066',
    stoneTint: '#4d3b66',
  },
];
