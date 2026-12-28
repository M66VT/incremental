/** Tuning constants shared by the whole simulation. */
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

export const BOSS_HOLD_STRIKE_MS = 165; // Delay between strikes while the thumb is held down
export const BOSS_FAST_STRIKES_PER_SECOND = 10; // Pace of a fast, sustained swipe
export const STUBBLE_DURATION_SECONDS = 0.5;
export const HARVEST_COMBO_WINDOW_SECONDS = 2.4;
export const BLOOM_COMBO_WINDOW_SECONDS = 1.8;
export const REPLANT_GROWTH_FRACTION = 0.04; // Fresh sprouts after a replant or a manual wave change
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!
