import type {
  ActiveItemId,
  BeeId,
  BossId,
  CropId,
  MillGoodId,
  MillUpgradeId,
  PrestigeUpgradeId,
  ShopUpgradeId,
  UpgradeCost,
  UpgradeId,
} from './types';

export const SAVE_VERSION = 216;
export const BUTTERFLY_SPAWN_CHANCE_ON_WAVE_CLEAR = 0.45; // 45% chance per wave clear once Satchel is unlocked
export const BUTTERFLY_DURATION_SECONDS = 12;
export const BEE_MAX_LEVEL = 20;
export const BEE_BASE_INTERVAL_SECONDS = 2.4;
export const BEE_INTERVAL_STEP_SECONDS = 0.1;
export const BEE_MIN_INTERVAL_SECONDS = 0.5;
export const BEE_BASE_DAMAGE_PCT = 50; // Lv.1 = 50% of Scythe damage -> Lv.20 = 202%
export const BEE_DAMAGE_STEP_PCT = 8;
export const MARKET_CONTRACT_SLOTS = 2;
export const MARKET_CONTRACT_GOLD_RATIO = 0.5;
export const ITEM_MAX_STACKED_DURATION_SECONDS = 600; // Cap stacked duration at 10 minutes
export const PEARL_INTERVAL_SECONDS = 120; // 1 Perle de Rosée every 2 minutes
export const BASE_PEARL_CHARGES = 1; // 1 charge by default; expandable up to x5 via Shop!
export const PEARL_AMOUNT_PER_CHARGE = 1;
export const OFFLINE_MIN_SECONDS = 60; // Offline mode starts calculating after 1 minute away
export const OFFLINE_MAX_SECONDS = 8 * 3600; // Capped at 8 hours per offline session
export const TRANSITION_CROP_WAVE_YIELD = 0.5; // Teaser yield on transition waves before a crop's startWave
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const MAX_WAVE_ZONE_1 = 10;
export const GIANT_HP_MULTIPLIER = 3;
export const GIANT_YIELD_MULTIPLIER = 5;
export const GIANT_XP_MULTIPLIER = 4;

export const STUBBLE_DURATION_SECONDS = 0.5;
export const HARVEST_COMBO_WINDOW_SECONDS = 2.4;
export const BLOOM_COMBO_WINDOW_SECONDS = 1.8;
export const REPLANT_GROWTH_FRACTION = 0.04; // Fresh sprouts after a replant or a manual wave change
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!

export interface CropConfig {
  id: CropId;
  name: string;
  shortName: string;
  startWave: number; // First main wave of this crop's tier (yield=1 here, 0.5 on earlier transition waves)
  sellPrice: number; // Gold earned per unit sold at the Market
  hpMultiplier: number; // Relative toughness compared to wave base HP
  xpMultiplier: number; // Bonus XP for tougher crops
  growthSeconds: number;
  particleColors: readonly [string, string, string];
  orbColor: string;
  textColor: string;
  glowColor: string;
}

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Épi de Soleil',
    shortName: 'Blé',
    startWave: 1,
    sellPrice: 1,
    hpMultiplier: 1,
    xpMultiplier: 1,
    growthSeconds: 11.5, // Longer base regrowth so Water Power really shines!
    particleColors: ['#fff5c2', '#f0b849', '#d9962b'],
    orbColor: '#f5be49',
    textColor: '#fff6c9',
    glowColor: 'rgba(255, 200, 72, 0.38)',
  },
  apple: {
    id: 'apple',
    name: 'Pomme-Braise',
    shortName: 'Pomme',
    startWave: 10,
    sellPrice: 8,
    hpMultiplier: 3,
    xpMultiplier: 2.5,
    growthSeconds: 15.5,
    particleColors: ['#ff8a73', '#e04235', '#78c24e'],
    orbColor: '#f25c4b',
    textColor: '#ffd4c7',
    glowColor: 'rgba(240, 82, 62, 0.45)',
  },
};

export const CROP_ORDER: readonly CropId[] = ['wheat', 'apple'];

export interface WaveConfig {
  wave: number;
  zoneName: string;
  baseHp: number; // HP for wheat; apples use baseHp * 3
  quota: number; // Harvests on this wave to unlock the next wave (0 on final gate)
  appleChance: number; // 0 on V.1-7, progressive transition on V.8-10!
  isGate: boolean;
}

/**
 * Zone 1 (Val Doré -> Lisière du Verger) calibrated for 1 base damage start:
 * - Wave 1 = 3 HP (3 hits at Lv.0), climbing ~2.15x per wave so Waves 2-3 already require
 *   Bench upgrades and Waves 7-10 create a true wall for Prestige!
 * - Base harvest yield scales per wave within each crop's tier:
 *   Wheat: V.1 = 1, V.2 = 2, ..., V.9 = 9, V.10 = 10.
 *   Apple: V.8-9 transition = 0.5, then resets cleanly to 1 at V.10 (Porte du Verger)!
 */
export const ZONE_1_WAVES: readonly WaveConfig[] = [
  { wave: 1, zoneName: 'Val Doré', baseHp: 3, quota: 12, appleChance: 0, isGate: false },
  { wave: 2, zoneName: 'Val Doré', baseHp: 7, quota: 20, appleChance: 0, isGate: false },
  { wave: 3, zoneName: 'Val Doré', baseHp: 15, quota: 32, appleChance: 0, isGate: false },
  { wave: 4, zoneName: 'Val Doré', baseHp: 32, quota: 45, appleChance: 0, isGate: false },
  { wave: 5, zoneName: 'Val Doré', baseHp: 68, quota: 55, appleChance: 0, isGate: false },
  { wave: 6, zoneName: 'Val Doré', baseHp: 145, quota: 70, appleChance: 0, isGate: false },
  { wave: 7, zoneName: 'Val Doré', baseHp: 300, quota: 85, appleChance: 0, isGate: false },
  { wave: 8, zoneName: 'Lisière du Verger', baseHp: 580, quota: 95, appleChance: 0.15, isGate: false },
  { wave: 9, zoneName: 'Lisière du Verger', baseHp: 1150, quota: 110, appleChance: 0.35, isGate: false },
  { wave: 10, zoneName: 'Porte du Verger', baseHp: 2200, quota: 0, appleChance: 0.6, isGate: true },
];

export function getWaveConfig(wave: number): WaveConfig {
  const idx = Math.max(0, Math.min(ZONE_1_WAVES.length - 1, Math.floor(wave) - 1));
  return ZONE_1_WAVES[idx];
}

// Organic spiral expansion 1 plot at a time from the center plot (index 12) out to full 5x5 (25 plots):
export const PLOT_EXPANSION_ORDER: readonly number[] = [
  12, // 1: center
  13, // 2
  7, // 3
  11, // 4
  17, // 5 (cross +)
  8, // 6
  6, // 7
  16, // 8
  18, // 9 (clean 3x3!)
  14, // 10
  2, // 11
  10, // 12
  22, // 13
  3, // 14
  1, // 15
  21, // 16
  23, // 17
  9, // 18
  5, // 19
  15, // 20
  19, // 21
  4, // 22
  0, // 23
  20, // 24
  24, // 25 (full 5x5!)
];

export const FIELD_TIER_COUNTS: readonly number[] = Array.from(
  { length: PLOT_COUNT },
  (_, i) => i + 1,
);

export const FIELD_TIERS: readonly number[][] = FIELD_TIER_COUNTS.map((count) =>
  PLOT_EXPANSION_ORDER.slice(0, count),
);

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  minRunLevel: number; // Unlocked progressively in clean steps of 5 (1, 5, 10, 15, 20, 25)
  requiresMarket?: boolean; // Post-Market Bench upgrades require Boss #3 (Market) + Crop & Gold
  maxLevel: number;
  costs: UpgradeCost[];
}

function wheatCosts(count: number, base: number, ratio: number): UpgradeCost[] {
  const out: UpgradeCost[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1].amount : 0;
    out.push({ crop: 'wheat', amount: Math.max(prev + 1, raw) });
  }
  return out;
}

function dualCosts(
  crop: CropId,
  count: number,
  cropBase: number,
  cropRatio: number,
  goldBase: number,
  goldRatio: number,
): UpgradeCost[] {
  const out: UpgradeCost[] = [];
  for (let i = 0; i < count; i++) {
    const rawCrop = Math.round(cropBase * Math.pow(cropRatio, i));
    const prevCrop = i > 0 ? out[i - 1].amount : 0;
    const rawGold = Math.round(goldBase * Math.pow(goldRatio, i));
    const prevGold = i > 0 ? (out[i - 1].gold ?? 0) : 0;
    out.push({
      crop,
      amount: Math.max(prevCrop + 1, rawCrop),
      gold: Math.max(prevGold + 1, rawGold),
    });
  }
  return out;
}

/**
 * Bench upgrades:
 * - 5 core Wheat upgrades unlocked at Run Levels 1, 1, 5, 10, 15
 * - 2 post-Market dual-cost upgrades (Crop + Gold) unlocked after Boss #3 (Marché) at Niv. 20 & 25
 */
export const UPGRADES: Record<UpgradeId, UpgradeConfig> = {
  scythe_damage: {
    id: 'scythe_damage',
    name: 'Dégâts de Faux',
    minRunLevel: 1,
    maxLevel: 50,
    costs: wheatCosts(50, 6, 1.22),
  },
  water_power: {
    id: 'water_power',
    name: 'Puissance d’arrosage',
    minRunLevel: 1,
    maxLevel: 40,
    costs: wheatCosts(40, 7, 1.23),
  },
  harvest_yield: {
    id: 'harvest_yield',
    name: 'Quantité récoltée',
    minRunLevel: 5,
    maxLevel: 40,
    costs: wheatCosts(40, 16, 1.25),
  },
  giant_chance: {
    id: 'giant_chance',
    name: 'Culture Géante',
    minRunLevel: 10,
    maxLevel: 40, // 0% -> 10% max (+0.25% per level; works right from 1 plot!)
    costs: wheatCosts(40, 26, 1.25),
  },
  water_splash: {
    id: 'water_splash',
    name: 'Éclaboussure d’eau',
    minRunLevel: 15,
    maxLevel: 30, // 0% -> 30% max (+1% per level; splashes orthogonal neighbor plots)
    costs: wheatCosts(30, 38, 1.26),
  },
  blade_temper: {
    id: 'blade_temper',
    name: 'Lame Dorée',
    minRunLevel: 15,
    requiresMarket: true,
    maxLevel: 25, // +8% multiplicative Scythe damage per level -> +200% (x3!)
    costs: dualCosts('wheat', 25, 180, 1.28, 120, 1.32),
  },
  orchard_harvest: {
    id: 'orchard_harvest',
    name: 'Récolte du Verger',
    minRunLevel: 20,
    requiresMarket: true,
    maxLevel: 25, // +6% multiplicative harvest yield per level -> +150% (x2.5!)
    costs: dualCosts('apple', 25, 12, 1.26, 200, 1.32),
  },
};

export const UPGRADE_ORDER: readonly UpgradeId[] = [
  'scythe_damage',
  'water_power',
  'harvest_yield',
  'giant_chance',
  'water_splash',
  'blade_temper',
  'orchard_harvest',
];

export interface PrestigeUpgradeConfig {
  id: PrestigeUpgradeId;
  tier: 1 | 2;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Amber (permanent Prestige currency)
}

function amberCosts(count: number, base: number, ratio: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = Math.round(base * Math.pow(ratio, i));
    const prev = i > 0 ? out[i - 1] : 0;
    out.push(Math.max(prev + 1, raw));
  }
  return out;
}

/**
 * Prestige — Palier 1 (Fondations, Waves 1-10):
 * Led by field expansion (1 -> 5 plots, 4 levels), followed by 4 focused 10-level upgrades
 * (Dégâts de Faux, Puissance d'arrosage, Gain d'XP, Culture Géante).
 * Palier 2 (Critique & Éclaboussure, 10 levels each) unlocks in a later chapter!
 */
export const PRESTIGE_UPGRADES: Record<PrestigeUpgradeId, PrestigeUpgradeConfig> = {
  extra_plot: {
    id: 'extra_plot',
    tier: 1,
    name: 'Case supplémentaire',
    maxLevel: 4, // 1 -> 5 plots (organic cross +)
    costs: [4, 12, 32, 85],
  },
  prestige_combo: {
    id: 'prestige_combo',
    tier: 1,
    name: 'Combo de Récolte',
    maxLevel: 10, // Unlocks active multi-plot harvest combo: +2% / lvl per combo step (max +100% total)
    costs: amberCosts(10, 4, 1.52),
  },
  prestige_damage: {
    id: 'prestige_damage',
    tier: 1,
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200%
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_water: {
    id: 'prestige_water',
    tier: 1,
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +15% / lvl -> +150%
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_xp: {
    id: 'prestige_xp',
    tier: 1,
    name: 'Gain d’XP',
    maxLevel: 10, // +10% / lvl -> +100% (synergizes directly with Run Level reset!)
    costs: amberCosts(10, 2, 1.52),
  },
  prestige_giant: {
    id: 'prestige_giant',
    tier: 1,
    name: 'Culture Géante',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 10% -> 30% max!)
    costs: amberCosts(10, 4, 1.52),
  },
  prestige_splash: {
    id: 'prestige_splash',
    tier: 2,
    name: 'Éclaboussure d’eau',
    maxLevel: 10, // +2% / lvl -> +20% permanent (combines with Bench 30% -> 50%)
    costs: amberCosts(10, 10, 1.52),
  },
};

export const PRESTIGE_UPGRADE_ORDER: readonly PrestigeUpgradeId[] = [
  'extra_plot',
  'prestige_combo',
  'prestige_damage',
  'prestige_water',
  'prestige_xp',
  'prestige_giant',
  'prestige_splash',
];

export const PRESTIGE_TIER_1_ORDER: readonly PrestigeUpgradeId[] = PRESTIGE_UPGRADE_ORDER.filter(
  (id) => PRESTIGE_UPGRADES[id].tier === 1,
);

export interface ShopUpgradeConfig {
  id: ShopUpgradeId;
  name: string;
  maxLevel: number;
  costs: number[]; // Costs in Perles de Rosée (permanent F2P / pay-to-fast currency)
}

/**
 * Boutique de Rosée (Obelisk-Miner-style permanent Gem Shop):
 * 100% farmable F2P (1 Perle every 2 min), never reset on Prestige,
 * with strong multiplicative boosts that smoothly cover early/mid damage walls.
 */
export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopUpgradeConfig> = {
  shop_damage: {
    id: 'shop_damage',
    name: 'Dégâts de Faux',
    maxLevel: 10, // +20% / lvl -> +200% (x3 multiplicative permanent!)
    costs: [2, 3, 5, 8, 12, 18, 25, 35, 50, 70],
  },
  shop_water: {
    id: 'shop_water',
    name: 'Puissance d’arrosage',
    maxLevel: 10, // +25% / lvl -> +250% (x3.5 multiplicative permanent!)
    costs: [2, 3, 5, 8, 12, 18, 25, 35, 50, 70],
  },
  shop_capacity: {
    id: 'shop_capacity',
    name: 'Réserve de Rosée',
    maxLevel: 4, // 1 -> 5 charges stored (stock x5!)
    costs: [3, 6, 12, 24],
  },
};

export const SHOP_UPGRADE_ORDER: readonly ShopUpgradeId[] = [
  'shop_damage',
  'shop_water',
  'shop_capacity',
];

export interface BeeConfig {
  id: BeeId;
  name: string;
  role: string;
  description: string;
  unlockHint?: string;
}

export const BEES: Record<BeeId, BeeConfig> = {
  reaper: {
    id: 'reaper',
    name: 'Abeille Faucheuse',
    role: 'Fauchage automatique',
    description:
      'Fauche automatiquement les cultures mûres (même hors ligne) et gagne de l’XP permanente à chaque coup pour augmenter ses dégâts et sa vitesse.',
  },
  waterer: {
    id: 'waterer',
    name: 'Abeille Arroseuse',
    role: 'Arrosage dédié',
    description:
      'Spécialisée dans l’arrosage continu et la propagation d’éclaboussures sur plusieurs cases.',
    unlockHint: 'Post Vague 10 (Moulin / Cidre)',
  },
};

export const BEE_ORDER: readonly BeeId[] = ['reaper', 'waterer'];

export interface ActiveItemConfig {
  id: ActiveItemId;
  tier: 1;
  name: string;
  shortName: string;
  durationSeconds: number;
  radiusMultiplier?: number; // Multiplies thumb sweep/hit radius while active
  damageMultiplier?: number; // Bonus damage multiplier while active (helps on Field & Bosses!)
  growthMultiplier?: number; // Multiplies natural growth & watering surge while active
  giantChanceBonus?: number; // Flat additive Giant crop chance bonus while active
  beeSpeedMultiplier?: number; // Multiplies Bee action speed while active
  comboWindowMultiplier?: number; // Multiplies harvest combo window while active
  waterFallbackMultiplier?: number; // Watering surge bonus if Bee is not unlocked yet
  description: string;
}

export const ACTIVE_ITEMS: Record<ActiveItemId, ActiveItemConfig> = {
  wide_scythe: {
    id: 'wide_scythe',
    tier: 1,
    name: 'Lame Élargie',
    shortName: 'Portée+',
    durationSeconds: 15,
    radiusMultiplier: 2.2,
    damageMultiplier: 1.5,
    description: 'Portée du pouce ×2,2 et dégâts de faux +50 % (champ & boss si actif).',
  },
  sun_hourglass: {
    id: 'sun_hourglass',
    tier: 1,
    name: 'Sablier Solaire',
    shortName: 'Pousse ×3',
    durationSeconds: 20,
    growthMultiplier: 3,
    description: 'Triple la vitesse de pousse naturelle et l’effet de l’arrosage.',
  },
  giant_dew: {
    id: 'giant_dew',
    tier: 1,
    name: 'Rosée d’Abondance',
    shortName: 'Géante+',
    durationSeconds: 25,
    giantChanceBonus: 0.25,
    description: '+25 % de chance de Culture Géante (×5 récolte, ×4 XP).',
  },
  royal_nectar: {
    id: 'royal_nectar',
    tier: 1,
    name: 'Nectar Royal',
    shortName: 'Abeille ×2',
    durationSeconds: 30,
    beeSpeedMultiplier: 2,
    comboWindowMultiplier: 2.5,
    waterFallbackMultiplier: 1.5,
    description:
      'Double la vitesse de l’Abeille et prolonge le Combo (×2,5). (+50 % arrosage sans Abeille.)',
  },
};

export const ACTIVE_ITEM_ORDER: readonly ActiveItemId[] = [
  'wide_scythe',
  'sun_hourglass',
  'giant_dew',
  'royal_nectar',
];

export const SATCHEL_STARTER_PACK: Readonly<Partial<Record<ActiveItemId, number>>> = {
  wide_scythe: 2,
  sun_hourglass: 1,
};

export interface MillGoodConfig {
  id: MillGoodId;
  name: string;
  shortName: string;
  stationName: string;
  inputKind: 'crop' | 'mill_good';
  inputId: CropId | MillGoodId;
  inputAmount: number;
  craftSeconds: number;
  description: string;
}

export const MILL_GOODS: Record<MillGoodId, MillGoodConfig> = {
  flour: {
    id: 'flour',
    name: 'Farine Dorée',
    shortName: 'Farine',
    stationName: 'Meule à Grain',
    inputKind: 'crop',
    inputId: 'wheat',
    inputAmount: 20,
    craftSeconds: 6,
    description: 'Moud 20 Blés sous la meule de pierre en 1 sac de Farine Dorée.',
  },
  bread: {
    id: 'bread',
    name: 'Pain Doré',
    shortName: 'Pain',
    stationName: 'Four du Moulin',
    inputKind: 'mill_good',
    inputId: 'flour',
    inputAmount: 3,
    craftSeconds: 10,
    description: 'Cuit 3 Farines Dorées au four pour obtenir 1 Pain Doré.',
  },
};

export const MILL_GOOD_ORDER: readonly MillGoodId[] = ['flour', 'bread'];

export interface MillUpgradeConfig {
  id: MillUpgradeId;
  name: string;
  costGood: MillGoodId;
  maxLevel: number;
  costs: number[];
  requiresCrit?: boolean;
}

/**
 * Permanent Mill upgrades (preserved across Prestige, crafted goods reset!):
 * - mill_crit: 100% Flour -> unlocks Critical Hits up to 25% (+2.5% / lvl, base x2 damage)
 * - mill_crit_dmg: 100% Bread (3 Flour -> 1 Bread) -> boosts Crit Multiplier x2.0 -> x3.5 (+15% / lvl)
 * - mill_speed: 100% Flour -> speeds up Mill crafting x1.0 -> x2.6 (+20% / lvl)
 */
export const MILL_UPGRADES: Record<MillUpgradeId, MillUpgradeConfig> = {
  mill_crit: {
    id: 'mill_crit',
    name: 'Coup Critique',
    costGood: 'flour',
    maxLevel: 10, // 0% -> 25% (+2.5% / lvl)
    costs: [2, 4, 7, 11, 16, 23, 32, 44, 60, 80],
  },
  mill_crit_dmg: {
    id: 'mill_crit_dmg',
    name: 'Puissance Critique',
    costGood: 'bread',
    maxLevel: 10, // x2.0 -> x3.5 (+15% / lvl)
    costs: [1, 2, 4, 6, 9, 13, 18, 25, 34, 46],
    requiresCrit: true,
  },
  mill_speed: {
    id: 'mill_speed',
    name: 'Vitesse de Meule',
    costGood: 'flour',
    maxLevel: 8, // x1.0 -> x2.6 (+20% / lvl)
    costs: [3, 6, 11, 18, 28, 42, 62, 90],
  },
};

export const MILL_UPGRADE_ORDER: readonly MillUpgradeId[] = [
  'mill_crit',
  'mill_crit_dmg',
  'mill_speed',
];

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
