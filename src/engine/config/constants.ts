/** Tuning constants shared by the whole simulation. */
export const SAVE_VERSION = 217;
// Butterfly chance per harvested crop: 0.5% at first, 3% with the Wheat Bench, 5% with the
// Apple one, 7% with Prestige Palier 2 too.
export const BUTTERFLY_BASE_CHANCE = 0.005;
export const BUTTERFLY_BENCH_STEP = 0.0025; // Per level of the Wheat upgrade
export const BUTTERFLY_APPLE_STEP = 0.001; // Per level of the Apple upgrade
export const BUTTERFLY_PRESTIGE_STEP = 0.002;
// Scythe damage at each Bench level: small frequent steps at first, then bigger ones
export const SCYTHE_DAMAGE_BY_LEVEL: readonly number[] = [
  1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 23,
];
/** Thumb reach in tiles, from the highest Scythe level to the lowest. */
export const SCYTHE_REACH_STEPS: readonly { minLevel: number; reach: number }[] = [
  { minLevel: 15, reach: 0.64 },
  { minLevel: 8, reach: 0.54 },
  { minLevel: 0, reach: 0.44 },
];
export const WATER_POWER_STEP_PCT = 14;
export const WET_GROWTH_BASE = 1.55; // Growth speed on freshly watered soil
export const WET_GROWTH_STEP = 0.095; // Added by each Water Power level
export const HARVEST_YIELD_STEP = 0.11;
export const GIANT_BENCH_STEP = 0.007;
export const SPLASH_BENCH_STEP = 0.02;
export const PRESTIGE_SWEEP_STEP_PCT = 5;
export const APPLE_XP_STEP_PCT = 5;
export const APPLE_CRIT_CHANCE_STEP = 0.01;
export const APPLE_CRIT_DAMAGE_STEP = 0.05;
export const RELENTLESS_HIT_BONUS = 0.01; // Damage added by each hit already landed on the same target
export const WIDE_CUT_STEP = 0.01;
export const COMBO_WINDOW_STEP_PCT = 5;
export const BUTTERFLY_BASE_STOCK = 1; // Butterflies kept while away, until the player catches them
export const BUTTERFLY_DURATION_SECONDS = 12;
export const BEE_BASE_INTERVAL_SECONDS = 4;
export const BEE_INTERVAL_STEP_SECONDS = 0.35;
export const BEE_BASE_DAMAGE_PCT = 20; // Of the Scythe damage
export const BEE_DAMAGE_STEP_PCT = 18;
export const WATERER_BASE_INTERVAL_SECONDS = 5;
export const WATERER_INTERVAL_STEP_SECONDS = 0.4;
export const WATERER_BASE_POWER_PCT = 20; // Of the player's watering: the thumb always stays better
export const WATERER_POWER_STEP_PCT = 6;
export const SALE_GOLD_STEP_PCT = 5; // More Gold per sale, per level
export const ITEM_MAX_STACKED_DURATION_SECONDS = 600; // Cap stacked duration at 10 minutes
export const PEARL_INTERVAL_SECONDS = 120; // 1 Perle de Rosée every 2 minutes
export const BASE_PEARL_CHARGES = 1; // 1 charge by default; expandable up to x5 via Shop!
export const PEARL_AMOUNT_PER_CHARGE = 1;
/** Dew Barrel: slow second source beside the vial, a reason to come back after a few hours. */
export const BARREL_FILL_SECONDS = 4 * 3600;
export const BARREL_MAX_PEARLS = 8;
export const OFFLINE_REPORT_MIN_SECONDS = 60; // Shorter absences count too, but without the recap
export const OFFLINE_MAX_SECONDS = 8 * 3600; // Per absence, before the Mill extends it
export const MILL_OFFLINE_STEP_SECONDS = 1800;
export const MILL_SAVING_STEP = 2; // Less Wheat per Flour, per level
export const MILL_GROWTH_STEP_PCT = 5;
export const MILL_GIANT_YIELD_STEP = 0.25;
export const MILL_ITEM_DURATION_STEP_PCT = 2.5;
export const MILL_DOUBLE_STEP = 0.02;
export const MILL_AMBER_STEP_PCT = 2;
export const MILL_BEE_SWEEP_STEP = 0.025;
export const TRANSITION_CROP_WAVE_YIELD = 0.5; // Teaser yield on transition waves before a crop's startWave
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const GIANT_HP_MULTIPLIER = 3;
export const GIANT_YIELD_MULTIPLIER = 5;
export const GIANT_XP_MULTIPLIER = 4;

export const BOSS_HOLD_STRIKE_MS = 165; // Delay between strikes while the thumb is held down
export const BOSS_FAST_STRIKES_PER_SECOND = 10; // Pace of a fast, sustained swipe
export const STUBBLE_DURATION_SECONDS = 0.5;
export const BASE_WATER_SURGE_SECONDS = 0.58; // Growth gained per watering gesture before bonuses
export const HARVEST_COMBO_MAX_BONUS = 1; // The combo adds at most +100% yield
export const HARVEST_COMBO_WINDOW_SECONDS = 2.4;
export const BLOOM_COMBO_WINDOW_SECONDS = 1.8;
export const REPLANT_GROWTH_FRACTION = 0.04; // Fresh sprouts after a replant or a manual wave change
export const DAMP_SOIL_STEP_PCT = 10; // Longer damp soil per level
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!
