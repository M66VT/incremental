/** Tuning constants shared by the whole simulation. */
export const SAVE_VERSION = 216;
// Butterfly chance per harvested crop: 0.5% at first, 3% with the Wheat Bench, 5% with the
// Apple one, 7% with Prestige Palier 2 too.
export const BUTTERFLY_BASE_CHANCE = 0.005;
export const BUTTERFLY_BENCH_STEP = 0.001; // Per level, for both the Wheat and the Apple upgrades
export const BUTTERFLY_PRESTIGE_STEP = 0.002;
export const APPLE_XP_STEP_PCT = 5;
export const APPLE_CRIT_CHANCE_STEP = 0.01;
export const APPLE_CRIT_DAMAGE_STEP = 0.05;
export const RELENTLESS_HIT_BONUS = 0.01; // Damage added by each hit already landed on the same target
export const WIDE_CUT_STEP = 0.01;
export const COMBO_WINDOW_STEP_PCT = 5;
export const BUTTERFLY_BASE_STOCK = 1; // Butterflies kept while away, until the player catches them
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
export const OFFLINE_REPORT_MIN_SECONDS = 60; // Shorter absences count too, but without the recap
export const OFFLINE_MAX_SECONDS = 8 * 3600; // Per absence, before the Mill extends it
export const MILL_OFFLINE_STEP_SECONDS = 1800;
export const MILL_GROWTH_STEP_PCT = 5;
export const MILL_GIANT_YIELD_STEP = 0.25;
export const MILL_ITEM_DURATION_STEP_PCT = 2.5;
export const MILL_DOUBLE_STEP = 0.02;
export const MILL_AMBER_STEP_PCT = 2;
export const MILL_BEE_SWEEP_STEP = 0.025;
export const TRANSITION_CROP_WAVE_YIELD = 0.5; // Teaser yield on transition waves before a crop's startWave
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const MAX_WAVE_ZONE_1 = 10;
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
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!
