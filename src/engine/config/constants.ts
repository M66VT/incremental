import type { AlmanacTier, SeasonId, ToolId, WeatherId } from '../types';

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
export const DEW_BASE_YIELD_BONUS = 0.5; // Base +50% harvest yield per Rest Dew charge

export const TOOL_ORDER = ['rain_shower', 'scythe_sweep', 'amber_shake'] as const satisfies readonly ToolId[];

export const SEASONS: Record<SeasonId, { name: string }> = {
  spring: { name: 'Printemps' },
  summer: { name: 'Été' },
  autumn: { name: 'Automne' },
  amber: { name: 'Ambre' },
  twilight: { name: 'Crépuscule' },
  starlight: { name: 'Nuit étoilée' },
};

// Organic centered expansion on the 4x4 grid: 1 -> 2x1 -> 2x2 -> 3x2 -> 3x3 -> 4x3 -> 4x4
export const PLOT_UNLOCK_ORDER: number[] = [
  5, 6, 9, 10, 4, 8, 1, 2, 0, 7, 11, 3, 12, 13, 14, 15,
];
export const PLOT_SIZE_TIERS: number[] = [1, 2, 4, 6, 9, 12, 16];

// Starting wave tiers unlocked via "Bornes Anciennes" Almanac upgrade (10 smooth steps!)
export const STARTING_WAVE_TIERS: number[] = [1, 3, 6, 10, 14, 19, 25, 32, 40, 50, 62];

// Linear 50-step base scythe progression: +2% per level (50 levels = +100%, 1.00 -> 2.00!)
export const SCYTHE_BASE_POWERS: number[] = Array.from({ length: 51 }, (_, i) =>
  Number((1 + i * 0.02).toFixed(2)),
);

// Mastery Card (Herbier) thresholds & permanent bonuses per tier (Bronze, Silver, Gold, Astral)
export const CROP_CARD_THRESHOLDS = [40, 250, 1200, 6000] as const;
export const GOOD_CARD_THRESHOLDS = [12, 60, 240, 900] as const;
export const CARD_TIER_NAMES = ['Non découverte', 'Bronze', 'Argent', 'Or', 'Astrale'] as const;
export const CARD_YIELD_BONUSES = [0, 0.1, 0.25, 0.5, 0.9] as const;
export const CARD_DAMAGE_BONUSES = [0, 0.1, 0.25, 0.5, 0.9] as const;
export const CARD_MILL_SPEED_BONUSES = [0, 0.08, 0.16, 0.28, 0.45] as const;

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
