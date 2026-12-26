import type {
  AlmanacCategory,
  AlmanacTier,
  AlmanacUpgradeId,
  AmberUpgradeId,
  BenchUpgradeId,
  CalendarSeasonId,
  CompanionId,
  ContractUpgradeId,
  CostItem,
  CropId,
  FairId,
  FieldId,
  GoodId,
  ResourceId,
  SeasonId,
  ToolId,
  WaveMechanicId,
  WeatherId,
  WorkshopCategory,
  WorkshopUpgradeId,
  YearUpgradeId,
} from './types';

export const SAVE_VERSION = 11;
export const GRID_SIZE = 4;
export const TILE_COUNT = GRID_SIZE * GRID_SIZE;
export const OBELISK_ATTACK_COOLDOWN = 0.25; // Max 4 manual swings/sec against Obelisk Bosses
export const WEATHER_DURATION_SECONDS = 2 * 60 * 60; // 2h per weather phase
export const MAX_WAVE = 100;
export const ABUNDANT_WAVES = new Set<number>([8, 15, 24, 35, 48, 62, 75, 88, 96, 100]);
export const WIND_GIFT_RECHARGE_SECONDS = 15 * 60; // 15 min base per Solar Amber / Wind Gift (reducible!)
export const WIND_GIFT_MAX_CHARGES = 3;
export const MARKET_REFRESH_SECONDS = 5 * 60; // Market prices rotate every 5 min
export const CONTRACT_REROLL_COOLDOWN_SECONDS = 30;
export const ASCENSION_UNLOCK_WAVE = 8; // Non-linear early Ascension unlock at Wave 8!
export const MAX_ACTIVE_ALMANAC_TIER: AlmanacTier = 1; // Only Tier 1 Ascension upgrades are active for now!
export const CRYSTALLIZATION_UNLOCK_WAVE = 13; // Parallel Solar Amber drops on harvests start at V.13 (Orchard / Fair 1)
export const HERBARIUM_UNLOCK_WAVE = 75; // Cards / Herbarium endgame unlocks at Wave 75+!

export const SEASONS: Record<SeasonId, { id: SeasonId; name: string; meadowTint: string }> = {
  spring: { id: 'spring', name: 'Printemps', meadowTint: '#75a653' },
  summer: { id: 'summer', name: 'Été', meadowTint: '#7fa84a' },
  autumn: { id: 'autumn', name: 'Automne', meadowTint: '#9c8c46' },
  amber: { id: 'amber', name: 'Ambre', meadowTint: '#9b7b42' },
  twilight: { id: 'twilight', name: 'Crépuscule', meadowTint: '#65697a' },
  starlight: { id: 'starlight', name: 'Nuit étoilée', meadowTint: '#3e4c63' },
};

// Organic centered expansion on the 4x4 grid: 1 -> 2x1 -> 2x2 -> 3x2 -> 3x3 -> 4x3 -> 4x4
export const PLOT_UNLOCK_ORDER: number[] = [
  5, 6, 9, 10, 4, 8, 1, 2, 0, 7, 11, 3, 12, 13, 14, 15,
];
export const PLOT_SIZE_TIERS: number[] = [1, 2, 4, 6, 9, 12, 16];

// Starting wave tiers unlocked via "Sillons Éternels" Almanac upgrade (10 smooth steps!)
export const STARTING_WAVE_TIERS: number[] = [1, 3, 6, 10, 14, 19, 25, 32, 40, 50, 62];

// Linear 50-step base scythe progression: +2% per level (50 levels = +100%, 1.00 -> 2.00!)
export const SCYTHE_BASE_POWERS: number[] = Array.from({ length: 51 }, (_, i) =>
  Number((1 + i * 0.02).toFixed(2)),
);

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

// Clean deterministic cost curve generators
function genLinearCropCosts(
  count: number,
  cropId: CropId,
  base: number,
  linearStep: number,
  quadStep: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base + i * linearStep + i * i * quadStep);
    const prev = i > 0 ? out[i - 1][0].amount : 0;
    const amount = Math.max(prev + 1, raw);
    out.push([{ kind: 'crop', id: cropId, amount }]);
  }
  return out;
}

function genExpInts(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

function genBenchCosts(
  count: number,
  baseCoins: number,
  coinRatio: number,
  cropStartLevel: number,
  crops: CropId[],
  baseCropAmt: number,
  cropRatio: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  for (let i = 0; i < count; i++) {
    const coins = Math.max(1, Math.round(baseCoins * Math.pow(coinRatio, i)));
    const items: CostItem[] = [{ kind: 'coins', amount: coins }];
    if (i >= cropStartLevel && crops.length > 0) {
      const span = Math.max(1, count - cropStartLevel);
      const cropIdx = Math.min(
        crops.length - 1,
        Math.floor(((i - cropStartLevel) / span) * crops.length),
      );
      const localStep = (i - cropStartLevel) % Math.max(1, Math.ceil(span / crops.length));
      const amount = Math.max(5, Math.round(baseCropAmt * Math.pow(cropRatio, localStep)));
      items.push({ kind: 'crop', id: crops[cropIdx], amount });
    }
    out.push(items);
  }
  return out;
}

function genWorkshopGoodsCosts(
  count: number,
  goods: GoodId[],
  baseAmt: number,
  ratio: number,
): CostItem[][] {
  const out: CostItem[][] = [];
  const perTier = Math.max(1, Math.ceil(count / goods.length));
  for (let i = 0; i < count; i++) {
    const gIdx = Math.min(goods.length - 1, Math.floor(i / perTier));
    const step = i % perTier;
    const amount = Math.max(1, Math.round(baseAmt * Math.pow(ratio, step)));
    out.push([{ kind: 'good', id: goods[gIdx], amount }]);
  }
  return out;
}

// Mastery Card (Herbier) thresholds & permanent bonuses per tier (Bronze, Silver, Gold, Astral)
export const CROP_CARD_THRESHOLDS = [40, 250, 1200, 6000] as const;
export const GOOD_CARD_THRESHOLDS = [12, 60, 240, 900] as const;
export const CARD_TIER_NAMES = ['Non découverte', 'Bronze', 'Argent', 'Or', 'Astrale'] as const;
export const CARD_YIELD_BONUSES = [0, 0.1, 0.25, 0.5, 0.9] as const;
export const CARD_DAMAGE_BONUSES = [0, 0.1, 0.25, 0.5, 0.9] as const;

export interface AscensionRankConfig {
  rank: number;
  title: string;
  requiredWave: number;
  powerBonus: number; // +25%..+30% per rank
  yieldBonus: number;
  speedBonus: number; // growth & mill speed
  seedBonus: number;
  bonusWaveSkip: number; // passive wave-skip bonus!
}

/**
 * Obelisk-style permanent Ascension Ranks (Rang 1 -> Rang 10):
 * Each rank requires reaching a higher wave before ascending, granting permanent multiplicative power,
 * speed and wave-skipping momentum to push further and faster on every run!
 */
export const CALENDAR_SEASON_ORDER: CalendarSeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export interface CalendarSeasonConfig {
  id: CalendarSeasonId;
  name: string;
  shortName: string;
  title: string;
  accentColor: string;
  bgTint: string;
  unlockAscension: number;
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
    unlockAscension: 1,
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
    unlockAscension: 2,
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
    unlockAscension: 3,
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
    unlockAscension: 4,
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

export interface WaveMilestoneConfig {
  id: WaveMechanicId;
  wave: number;
  name: string;
  shortLabel: string;
  description: string;
  accentColor: string;
}

// Non-linear exponential-spacing mechanic milestones (8, 15, 24, 35, 48, 62, 75, 88, 96, 100)
export const WAVE_MILESTONES: WaveMilestoneConfig[] = [
  {
    id: 'abundant_crit',
    wave: 8,
    name: 'Critiques & Ascension',
    shortLabel: 'Crit ×2,5 & Ascension',
    description: 'Ascension • Vagues paliers ×2 • 4% Crit (×2,5)',
    accentColor: '#e09f3e',
  },
  {
    id: 'giant_crops',
    wave: 15,
    name: 'Grosses Récoltes ×3',
    shortLabel: 'Grosses ×3',
    description: '3% Grosses (2× PV, ×3 récolte) • Compost & Terreau',
    accentColor: '#5c9442',
  },
  {
    id: 'golden_crops',
    wave: 24,
    name: 'Parcelles Dorées ×4',
    shortLabel: 'Dorées ×4',
    description: '2% Dorées (×4 récolte + or bonus) • Pollen d’Or',
    accentColor: '#d49b2a',
  },
  {
    id: 'harvest_momentum',
    wave: 35,
    name: 'Élan de Moisson',
    shortLabel: 'Élan ×1,8',
    description: 'Combo actif : jusqu’à +80% Faux & +40% pousse',
    accentColor: '#d96b43',
  },
  {
    id: 'chain_scythe',
    wave: 48,
    name: 'Fauche en Chaîne',
    shortLabel: 'Chaîne',
    description: '8% onde sur 2 voisins (75% dmg) • Lame',
    accentColor: '#459c8c',
  },
  {
    id: 'solar_dew',
    wave: 62,
    name: 'Rosée Solaire',
    shortLabel: 'Pré-pousse 25%',
    description: 'Nouvelles parcelles à 25% de pousse',
    accentColor: '#367a99',
  },
  {
    id: 'overharvest_mill',
    wave: 75,
    name: 'Sur-Récolte & Herbier',
    shortLabel: 'Moulin + Herbier',
    description: '15% produit Moulin sur ★ • Débloque Herbier',
    accentColor: '#9c4c7d',
  },
  {
    id: 'astral_crit',
    wave: 88,
    name: 'Résonance Astrale',
    shortLabel: 'Astral ×5',
    description: '10% des Crits → ×5 dmg & +1 progrès vague',
    accentColor: '#7e4da6',
  },
  {
    id: 'eternal_sap',
    wave: 96,
    name: 'Sève Éternelle',
    shortLabel: 'Abeilles Crit',
    description: 'Vagues paires ×2 dès V.96 • Abeilles 100% + Crit',
    accentColor: '#4a5fa6',
  },
  {
    id: 'sanctuary_100',
    wave: 100,
    name: 'Sanctuaire V.100',
    shortLabel: 'Sanctuaire ×5',
    description: 'Récolte ×5 • Trophée ×2 Graines à vie',
    accentColor: '#c9881e',
  },
];

export const WAVE_MILESTONE_BY_ID: Record<WaveMechanicId, WaveMilestoneConfig> =
  WAVE_MILESTONES.reduce(
    (acc, m) => {
      acc[m.id] = m;
      return acc;
    },
    {} as Record<WaveMechanicId, WaveMilestoneConfig>,
  );

export function getMilestoneAtWave(wave: number): WaveMilestoneConfig | undefined {
  return WAVE_MILESTONES.find((m) => m.wave === wave);
}

export interface CropConfig {
  id: CropId;
  name: string;
  sellPrice: number;
  baseGrowthSeconds: number;
  baseHp: number;
  baseYield: number;
  color: string;
  associatedGood: GoodId;
  unlockWave: number;
}

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Épi de Soleil',
    sellPrice: 2,
    baseGrowthSeconds: 18,
    baseHp: 3,
    baseYield: 1,
    color: '#f0b849',
    associatedGood: 'flour',
    unlockWave: 1,
  },
  apple: {
    id: 'apple',
    name: 'Pomme-Braise',
    sellPrice: 7,
    baseGrowthSeconds: 34,
    baseHp: 28,
    baseYield: 1,
    color: '#e05344',
    associatedGood: 'cider',
    unlockWave: 13,
  },
  berry: {
    id: 'berry',
    name: 'Mûre de Rosée',
    sellPrice: 22,
    baseGrowthSeconds: 60,
    baseHp: 180,
    baseYield: 2,
    color: '#865bb8',
    associatedGood: 'jam',
    unlockWave: 27,
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Courge-Lanterne',
    sellPrice: 65,
    baseGrowthSeconds: 120,
    baseHp: 1600,
    baseYield: 2,
    color: '#eb802d',
    associatedGood: 'pie',
    unlockWave: 45,
  },
  lavender: {
    id: 'lavender',
    name: 'Lavande de Brume',
    sellPrice: 190,
    baseGrowthSeconds: 190,
    baseHp: 18000,
    baseYield: 3,
    color: '#a378d9',
    associatedGood: 'elixir',
    unlockWave: 65,
  },
  starflower: {
    id: 'starflower',
    name: 'Lys Astral',
    sellPrice: 580,
    baseGrowthSeconds: 280,
    baseHp: 240000,
    baseYield: 4,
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

export interface FieldConfig {
  id: FieldId;
  name: string;
  subtitle: string;
  cropId: CropId;
  seasonId: SeasonId;
  minWave: number;
  maxWave: number;
}

// Exponential-calibrated non-linear wave bands: 1-12 Wheat, 13-26 Apples, 27-44 Berries, 45-64 Pumpkins, 65-84 Lavender, 85-100 Starflower
export const FIELDS: Record<FieldId, FieldConfig> = {
  meadow: {
    id: 'meadow',
    name: 'Val Doré',
    subtitle: 'Vagues 1 – 12 • Épi de Soleil',
    cropId: 'wheat',
    seasonId: 'spring',
    minWave: 1,
    maxWave: 12,
  },
  orchard: {
    id: 'orchard',
    name: 'Verger de Braise',
    subtitle: 'Vagues 13 – 26 • Pomme-Braise',
    cropId: 'apple',
    seasonId: 'summer',
    minWave: 13,
    maxWave: 26,
  },
  apiary: {
    id: 'apiary',
    name: 'Sous-Bois de Rosée',
    subtitle: 'Vagues 27 – 44 • Mûre de Rosée',
    cropId: 'berry',
    seasonId: 'autumn',
    minWave: 27,
    maxWave: 44,
  },
  pumpkin_patch: {
    id: 'pumpkin_patch',
    name: 'Terres aux Lanternes',
    subtitle: 'Vagues 45 – 64 • Courge-Lanterne',
    cropId: 'pumpkin',
    seasonId: 'amber',
    minWave: 45,
    maxWave: 64,
  },
  lavender_hills: {
    id: 'lavender_hills',
    name: 'Coteaux de Brume',
    subtitle: 'Vagues 65 – 84 • Lavande de Brume',
    cropId: 'lavender',
    seasonId: 'twilight',
    minWave: 65,
    maxWave: 84,
  },
  star_garden: {
    id: 'star_garden',
    name: 'Jardin des Constellations',
    subtitle: 'Vagues 85 – 100 • Lys Astral',
    cropId: 'starflower',
    seasonId: 'starlight',
    minWave: 85,
    maxWave: 100,
  },
};

export const FIELD_ORDER: FieldId[] = [
  'meadow',
  'orchard',
  'apiary',
  'pumpkin_patch',
  'lavender_hills',
  'star_garden',
];

export interface WaveStats {
  wave: number;
  fieldId: FieldId;
  cropId: CropId;
  seasonId: SeasonId;
  hp: number;
  growthSeconds: number;
  baseYield: number;
  harvestsToUnlockNext: number;
  isWall: boolean;
  isAbundant: boolean;
  isSanctuary: boolean;
}

/**
 * Exponentially-calibrated Wave 1..100 curve (non-linear milestones 8, 15, 24, 35, 48, 62, 75, 88, 96, 100):
 * Each biome steps up ~8×-12× in HP with exponential intra-biome scaling, making Seasons, Year Rings,
 * Mill Atelier & Ascension upgrades genuinely rewarding to conquer every wall!
 * - Waves 1..12   (Blé)            : 3 -> 14 HP (Ascension & Crits at V.8!)
 * - Waves 13..26  (Pommes)         : Wall at 13 (28 -> 115 HP, Giant ×3 at V.15, Golden ×4 at V.24)
 * - Waves 27..44  (Baies)          : Wall at 27 (180 -> 1,050 HP, Momentum at V.35)
 * - Waves 45..64  (Citrouilles)    : Wall at 45 (1,600 -> 11,800 HP, Chain at V.48, Solar Dew at V.62)
 * - Waves 65..84  (Lavande)        : Wall at 65 (18,000 -> 145,000 HP, Overharvest & Herbarium at V.75)
 * - Waves 85..100 (Fleurs d'Étoile): Wall at 85 (240,000 -> 1,550,000 HP, Wave 100 Sanctuary = 2,200,000 HP!)
 */
export function getWaveStats(wave: number, eternalSapUnlocked = false): WaveStats {
  const clamped = Math.max(1, Math.min(MAX_WAVE, Math.floor(wave)));
  const isSanctuary = clamped === MAX_WAVE;
  const isAbundant =
    ABUNDANT_WAVES.has(clamped) ||
    (eternalSapUnlocked && clamped >= 96 && clamped % 2 === 0);

  if (clamped <= 12) {
    const step = clamped - 1; // 0..11
    return {
      wave: clamped,
      fieldId: 'meadow',
      cropId: 'wheat',
      seasonId: 'spring',
      hp: Math.round(3 * Math.pow(1.15, step)), // 3 -> 14 HP (exponential!)
      growthSeconds: Math.round(14 + step * 1.25), // 14s -> 28s
      baseYield: 1 + Math.floor(step / 5), // 1 -> 3
      harvestsToUnlockNext: Math.round(6 * Math.pow(1.22, step)), // 6 -> 53
      isWall: false,
      isAbundant,
      isSanctuary,
    };
  }

  if (clamped <= 26) {
    const step = clamped - 13; // 0..13
    return {
      wave: clamped,
      fieldId: 'orchard',
      cropId: 'apple',
      seasonId: 'summer',
      hp: Math.round(28 * Math.pow(1.115, step)), // Wall at 13: 28 -> 115 HP
      growthSeconds: Math.round(40 + step * 2.7), // 40s -> 75s
      baseYield: 1 + Math.floor(step / 4), // 1 -> 4
      harvestsToUnlockNext: Math.round(24 * Math.pow(1.135, step)), // 24 -> 124
      isWall: clamped === 13,
      isAbundant,
      isSanctuary,
    };
  }

  if (clamped <= 44) {
    const step = clamped - 27; // 0..17
    return {
      wave: clamped,
      fieldId: 'apiary',
      cropId: 'berry',
      seasonId: 'autumn',
      hp: Math.round(180 * Math.pow(1.109, step)), // Wall at 27: 180 -> 1,044 HP
      growthSeconds: Math.round(82 + step * 3.8), // 82s -> 147s
      baseYield: 2 + Math.floor(step / 5), // 2 -> 5
      harvestsToUnlockNext: Math.round(48 * Math.pow(1.105, step)), // 48 -> 262
      isWall: clamped === 27,
      isAbundant,
      isSanctuary,
    };
  }

  if (clamped <= 64) {
    const step = clamped - 45; // 0..19
    return {
      wave: clamped,
      fieldId: 'pumpkin_patch',
      cropId: 'pumpkin',
      seasonId: 'amber',
      hp: Math.round(1600 * Math.pow(1.111, step)), // Wall at 45: 1,600 -> 11,830 HP
      growthSeconds: Math.round(152 + step * 4.0), // 152s -> 228s
      baseYield: 3 + Math.floor(step / 5), // 3 -> 6
      harvestsToUnlockNext: Math.round(92 * Math.pow(1.088, step)), // 92 -> 457
      isWall: clamped === 45,
      isAbundant,
      isSanctuary,
    };
  }

  if (clamped <= 84) {
    const step = clamped - 65; // 0..19
    return {
      wave: clamped,
      fieldId: 'lavender_hills',
      cropId: 'lavender',
      seasonId: 'twilight',
      hp: Math.round(18_000 * Math.pow(1.116, step)), // Wall at 65: 18,000 -> 144,600 HP
      growthSeconds: Math.round(232 + step * 4.7), // 232s -> 321s
      baseYield: 4 + Math.floor(step / 5), // 4 -> 7
      harvestsToUnlockNext: Math.round(160 * Math.pow(1.078, step)), // 160 -> 666
      isWall: clamped === 65,
      isAbundant,
      isSanctuary,
    };
  }

  const step = clamped - 85; // 0..15
  const hp = isSanctuary ? 1_500_000 : Math.round(210_000 * Math.pow(1.132, step)); // 210k -> 1.15M, V100 = 1.5M!
  return {
    wave: clamped,
    fieldId: 'star_garden',
    cropId: 'starflower',
    seasonId: 'starlight',
    hp,
    growthSeconds: Math.round(330 + step * 7.2), // 330s -> 438s
    baseYield: isSanctuary ? 14 : 5 + Math.floor(step / 4), // 5 -> 8, V100 = 14
    harvestsToUnlockNext: Math.round(250 * Math.pow(1.095, step)), // 250 -> 975
    isWall: clamped === 85 || isSanctuary,
    isAbundant,
    isSanctuary,
  };
}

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

// Permanent Mill Atelier (Workshop) upgrades — Obelisk-paced deep levels in Crafted Mill Goods, KEPT FOREVER!
export interface WorkshopUpgradeConfig {
  id: WorkshopUpgradeId;
  name: string;
  description: string;
  category: WorkshopCategory;
  maxLevel: number;
  minLevel?: number;
  minWave?: number;
  requiresFair?: FairId;
  costs: CostItem[][];
}

export const WORKSHOP_UPGRADES: Record<WorkshopUpgradeId, WorkshopUpgradeConfig> = {
  plot_size: {
    id: 'plot_size',
    name: 'Bornage du Val',
    description: 'Cases permanentes (1 → 16)',
    category: 'structure',
    maxLevel: 6,
    minLevel: 1,
    costs: [
      [{ kind: 'crop', id: 'wheat', amount: 20 }],
      [{ kind: 'good', id: 'flour', amount: 2 }],
      [{ kind: 'good', id: 'flour', amount: 5 }],
      [{ kind: 'good', id: 'flour', amount: 10 }, { kind: 'good', id: 'bread', amount: 3 }],
      [{ kind: 'good', id: 'cider', amount: 8 }],
      [{ kind: 'good', id: 'jam', amount: 10 }],
    ],
  },
  apiary_hives: {
    id: 'apiary_hives',
    name: 'Rucher d’Ambre',
    description: '+1 abeille permanente & +4% cadence',
    category: 'structure',
    maxLevel: 6,
    minLevel: 3,
    costs: [
      [{ kind: 'good', id: 'flour', amount: 3 }],
      [{ kind: 'good', id: 'flour', amount: 8 }, { kind: 'good', id: 'bread', amount: 2 }],
      [{ kind: 'good', id: 'cider', amount: 8 }],
      [{ kind: 'good', id: 'jam', amount: 10 }],
      [{ kind: 'good', id: 'pie', amount: 10 }],
      [{ kind: 'good', id: 'elixir', amount: 10 }],
    ],
  },
  mill_silos: {
    id: 'mill_silos',
    name: 'Grenier de Pierre',
    description: '+6 fournées max & +5% vitesse Moulin',
    category: 'structure',
    maxLevel: 15,
    minLevel: 5,
    costs: genWorkshopGoodsCosts(15, ['flour', 'bread', 'cider', 'jam', 'pie', 'elixir'], 3, 1.55),
  },
  cross_scythe: {
    id: 'cross_scythe',
    name: 'Faux en Arc',
    description: 'Fauche en zone par clic (Croix → 3×3 → 4×4)',
    category: 'power',
    maxLevel: 3,
    minLevel: 8,
    requiresFair: 'fair_wheat',
    costs: [
      [{ kind: 'good', id: 'bread', amount: 5 }],
      [{ kind: 'good', id: 'jam', amount: 8 }],
      [{ kind: 'good', id: 'elixir', amount: 10 }],
    ],
  },
  area_watering: {
    id: 'area_watering',
    name: 'Ondée Large',
    description: 'Arrose en zone par clic (Croix → 3×3 → 4×4)',
    category: 'power',
    maxLevel: 3,
    minLevel: 8,
    requiresFair: 'fair_wheat',
    costs: [
      [{ kind: 'good', id: 'cider', amount: 4 }],
      [{ kind: 'good', id: 'jam', amount: 7 }],
      [{ kind: 'good', id: 'pie', amount: 10 }],
    ],
  },
  miller_craft: {
    id: 'miller_craft',
    name: 'Tour de Main',
    description: '+1,5% double fournée Moulin',
    category: 'power',
    maxLevel: 20,
    minLevel: 6,
    costs: genWorkshopGoodsCosts(
      20,
      ['flour', 'bread', 'cider', 'jam', 'pie', 'elixir', 'starlight_nectar'],
      3,
      1.55,
    ),
  },
  market_scale: {
    id: 'market_scale',
    name: 'Balance de Cuivre',
    description: '+4% prix ventes & contrats',
    category: 'power',
    maxLevel: 20,
    minLevel: 7,
    costs: genWorkshopGoodsCosts(
      20,
      ['flour', 'bread', 'cider', 'jam', 'pie', 'elixir', 'starlight_nectar'],
      4,
      1.55,
    ),
  },
  special_resonance: {
    id: 'special_resonance',
    name: 'Grâce des Moissons',
    description: 'Grosses +×0,12 & Dorées +×0,15',
    category: 'power',
    maxLevel: 15,
    minLevel: 13,
    minWave: 15,
    costs: genWorkshopGoodsCosts(15, ['cider', 'jam', 'pie', 'elixir', 'starlight_nectar'], 5, 1.55),
  },
  giant_fertilizer: {
    id: 'giant_fertilizer',
    name: 'Mousse Ancienne',
    description: '+1% Grosses récoltes ×3 (permanent)',
    category: 'power',
    maxLevel: 10,
    minLevel: 13,
    minWave: 15,
    costs: genWorkshopGoodsCosts(10, ['cider', 'jam', 'pie', 'elixir', 'starlight_nectar'], 4, 1.6),
  },
  golden_pollen: {
    id: 'golden_pollen',
    name: 'Pollen Solaire',
    description: '+1% Parcelles dorées ×4 (permanent)',
    category: 'power',
    maxLevel: 10,
    minLevel: 15,
    minWave: 24,
    costs: genWorkshopGoodsCosts(10, ['jam', 'pie', 'elixir', 'starlight_nectar'], 5, 1.55),
  },
  amber_sap: {
    id: 'amber_sap',
    name: 'Larmes d’Ambre',
    description: '+0,15% / +0,4%★ drop Ambre récolte',
    category: 'power',
    maxLevel: 15,
    minLevel: 12,
    minWave: 13,
    costs: genWorkshopGoodsCosts(15, ['cider', 'jam', 'pie', 'elixir', 'starlight_nectar'], 4, 1.55),
  },
  auto_mill_loop: {
    id: 'auto_mill_loop',
    name: 'Roue Perpétuelle',
    description: 'Boucle auto des meules',
    category: 'qol',
    maxLevel: 1,
    minLevel: 9,
    requiresFair: 'fair_wheat',
    costs: [[{ kind: 'good', id: 'bread', amount: 4 }]],
  },
  auto_sprinkler: {
    id: 'auto_sprinkler',
    name: 'Fontaine du Clos',
    description: '1 plant mûr auto + +5% eau abeilles',
    category: 'qol',
    maxLevel: 10,
    minLevel: 10,
    requiresFair: 'fair_wheat',
    costs: genWorkshopGoodsCosts(10, ['bread', 'cider', 'jam', 'pie', 'elixir'], 3, 1.6),
  },
  auto_bench: {
    id: 'auto_bench',
    name: 'Apprenti Forgeron',
    description: 'Achète l’Établi automatiquement',
    category: 'qol',
    maxLevel: 1,
    minLevel: 16,
    requiresFair: 'fair_autumn',
    costs: [[{ kind: 'good', id: 'jam', amount: 8 }, { kind: 'good', id: 'bread', amount: 8 }]],
  },
  merchant_bell: {
    id: 'merchant_bell',
    name: 'Cloche des Halles',
    description: '-8% délai cours & reroll',
    category: 'qol',
    maxLevel: 10,
    minLevel: 11,
    requiresFair: 'fair_wheat',
    costs: genWorkshopGoodsCosts(10, ['cider', 'jam', 'pie', 'elixir', 'starlight_nectar'], 3, 1.6),
  },
  butterfly_wings: {
    id: 'butterfly_wings',
    name: 'Poudre d’Ailes',
    description: '+6% Papillons & +5% Ambre',
    category: 'qol',
    maxLevel: 10,
    minLevel: 11,
    requiresFair: 'fair_wheat',
    costs: genWorkshopGoodsCosts(10, ['cider', 'jam', 'pie', 'elixir', 'starlight_nectar'], 3, 1.6),
  },
};

export const WORKSHOP_ORDER: WorkshopUpgradeId[] = [
  'plot_size',
  'apiary_hives',
  'mill_silos',
  'cross_scythe',
  'area_watering',
  'miller_craft',
  'market_scale',
  'special_resonance',
  'giant_fertilizer',
  'golden_pollen',
  'amber_sap',
  'auto_mill_loop',
  'auto_sprinkler',
  'auto_bench',
  'merchant_bell',
  'butterfly_wings',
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

export interface FairConfig {
  id: FairId;
  order: number;
  name: string;
  subtitle: string;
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
    subtitle: 'Palier 1',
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
    subtitle: 'Palier 2',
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
    subtitle: 'Palier 3',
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
    subtitle: 'Palier 4',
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
    subtitle: 'Palier 5',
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

export const WEATHERS: Record<
  WeatherId,
  { id: WeatherId; name: string; bonusLabel: string; growthMult: number; millMult: number; goldenBonus: number }
> = {
  sunny: {
    id: 'sunny',
    name: 'Soleil doux',
    bonusLabel: 'Pousse +10 %',
    growthMult: 1.1,
    millMult: 1,
    goldenBonus: 0,
  },
  drizzle: {
    id: 'drizzle',
    name: 'Petite bruine',
    bonusLabel: 'Moulin +10 %',
    growthMult: 1,
    millMult: 1.1,
    goldenBonus: 0,
  },
  golden_breeze: {
    id: 'golden_breeze',
    name: 'Brise dorée',
    bonusLabel: 'Dorées +3 %',
    growthMult: 1,
    millMult: 1,
    goldenBonus: 0.03,
  },
};

export const WEATHER_CYCLE: WeatherId[] = ['sunny', 'drizzle', 'golden_breeze'];
