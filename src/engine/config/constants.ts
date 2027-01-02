/** Tuning constants shared by the whole simulation. */
export const SAVE_VERSION = 304;
// Butterfly chance per harvested crop: 0.3% at first, about 5% at the very end, mostly from Prestige.
export const BUTTERFLY_BASE_CHANCE = 0.003;
export const BUTTERFLY_BENCH_STEP = 0.00045; // Per Bench level
export const BUTTERFLY_PRESTIGE_STEP = 0.002;
/** Scythe damage at each Bench level of the first crop: small frequent steps, then bigger ones. */
export const SCYTHE_DAMAGE_BY_LEVEL: readonly number[] = [
  1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 23,
];
export const SCYTHE_DAMAGE_GROWTH = 1.3; // Multiplied by each level bought with the next crops
/** Thumb reach in tiles, from the highest Scythe level to the lowest. */
export const SCYTHE_REACH_STEPS: readonly { minLevel: number; reach: number }[] = [
  { minLevel: 15, reach: 0.64 },
  { minLevel: 8, reach: 0.54 },
  { minLevel: 0, reach: 0.44 },
];
export const WATER_POWER_STEP_PCT = 14;
export const WET_GROWTH_BASE = 1.55; // Growth speed on freshly watered soil
export const WET_GROWTH_STEP = 0.095; // Added by each Water Power level
/**
 * Harvest bonuses add up, they never multiply one another: crops stay around a million at most
 * until wave 100. Damage is free to explode, harvests are not.
 */
export const BENCH_YIELD_STEP_PCT = 11; // Per level paid in Wheat
export const BENCH_LATER_YIELD_STEP_PCT = 2; // Per level paid in the next crops
export const MILL_BASKET_STEP_PCT = 5;
export const MARKET_BASKET_STEP_PCT = 3;
export const PRESTIGE_YIELD_STEP_PCT = 2;
export const GLOW_YIELD_STEP_PCT = 5; // Each time the Amber ever earned doubles
export const GIANT_BENCH_STEP = 0.007;
export const SPLASH_BENCH_STEP = 0.02;
export const PRESTIGE_SWEEP_STEP_PCT = 5;
export const APPLE_XP_STEP_PCT = 5;
export const RELENTLESS_HIT_BONUS = 0.01; // Damage added by each hit already landed on the same target
/** Critical hits: the Bench opens them, the Mill takes over for good. */
export const CRIT_BASE_MULTIPLIER = 2;
export const BENCH_CRIT_CHANCE_STEP = 0.02;
export const BENCH_CRIT_POWER_STEP = 0.15;
export const MILL_CRIT_CHANCE_STEP = 0.015;
export const MILL_CRIT_POWER_STEP = 0.1;
export const WIDE_CUT_STEP = 0.01;
export const COMBO_WINDOW_STEP_PCT = 10;
export const BUTTERFLY_BASE_STOCK = 1; // Butterflies kept while away, until the player catches them
export const BUTTERFLY_DURATION_SECONDS = 12;
export const BEE_BASE_INTERVAL_SECONDS = 1;
export const BEE_INTERVAL_STEP_SECONDS = 0.0334;
export const BEE_BASE_DAMAGE_PCT = 50; // Of the Scythe damage
export const BEE_DAMAGE_STEP_PCT = 10;
export const BEE_VIGOR_STEP_PCT = 5; // Strength of every bee, per level paid in Apples
export const WATERER_BASE_INTERVAL_SECONDS = 5;
export const WATERER_INTERVAL_STEP_SECONDS = 0.28;
export const WATERER_BASE_POWER_PCT = 20; // Of the player's watering: the thumb always stays better
export const WATERER_POWER_STEP_PCT = 4;
export const SALE_GOLD_STEP_PCT = 5; // More Gold per sale, per level
export const ITEM_MAX_STACKED_DURATION_SECONDS = 600; // Cap stacked duration at 10 minutes
export const PEARL_INTERVAL_SECONDS = 120; // 1 Perle de Rosée every 2 minutes
export const BASE_PEARL_CHARGES = 1; // 1 charge by default; expandable up to x5 via Shop!
export const PEARL_AMOUNT_PER_CHARGE = 1;
export const WELL_PEARL_CHARGES = 1; // More Pearls kept in the vial, per level of the Well
export const OFFLINE_REPORT_MIN_SECONDS = 60; // Shorter absences count too, but without the recap
export const OFFLINE_MAX_SECONDS = 4 * 3600; // Per absence, before the Mill extends it
export const MILL_OFFLINE_STEP_SECONDS = 1800;
export const MILL_SAVING_STEP = 10; // Less Wheat per Flour, per level
export const MILL_GROWTH_STEP_PCT = 5;
export const MILL_GIANT_YIELD_STEP = 0.25;
export const MILL_ITEM_DURATION_STEP_PCT = 2.5;
export const MILL_DOUBLE_STEP = 0.02;
export const MILL_AMBER_STEP_PCT = 2;
export const MILL_BLADE_GROWTH = 1.2; // Damage multiplied by each level
export const MARKET_BLADE_GROWTH = 1.35;
export const MILL_BEE_SWEEP_STEP = 0.025;
export const MILL_LUNCH_STEP_PCT = 4; // Supplies of the convoy
export const MILL_WAX_STEP_PCT = 10; // Damage of the Reaper Bee
export const MILL_THUNDER_STEP = 0.03; // Chance that a critical hit counts double
export const MILL_FEAST_SECONDS = 0.4; // Longer Frenzy
export const MILL_INFUSION_STEP_PCT = 10; // Faster ripening of the Amber
export const MILL_GOLDEN_STEP = 0.5; // Added to the yield of a golden crop
export const WHEAT_YIELD_WAVE_STEP = 0.5; // More units with each wave, for as long as the crop lasts
export const CROP_YIELD_WAVE_STEP = 0.1;
export const TRANSITION_CROP_WAVE_YIELD = 0.5; // Teaser yield on transition waves before a crop's startWave
export const GRID_SIZE = 5;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const GIANT_HP_MULTIPLIER = 3;
export const GIANT_YIELD_MULTIPLIER = 5;
export const GIANT_XP_MULTIPLIER = 4;

export const BOSS_HOLD_STRIKE_MS = 165; // Delay between strikes while the thumb is held down
export const STUBBLE_DURATION_SECONDS = 0.5;
export const BASE_WATER_SURGE_SECONDS = 0.58; // Growth gained per watering gesture before bonuses
/**
 * At first a combo covers about one field: it ends before the crops have grown back. Longer combos,
 * from the Bench and Prestige, carry on from one field to the next, up to
 * this many steps: +20% before Prestige and Talents.
 */
export const HARVEST_COMBO_MAX = 10;
export const HARVEST_COMBO_BASE_STEP_PCT = 2; // Yield added by each step of the combo
export const HARVEST_COMBO_LEVEL_STEP_PCT = 0.4; // More per step, per Prestige level
export const HARVEST_COMBO_WINDOW_SECONDS = 2.4;
export const COMBO_TIME_LEVEL_SECONDS = 0.15; // Longer combo, per level of Prestige
export const SECOND_WIND_STEP = 0.05; // Share of a lost combo that stays, per level
export const BLOOM_COMBO_WINDOW_SECONDS = 1.8;
export const REPLANT_GROWTH_FRACTION = 0.04; // Fresh sprouts after a replant or a manual wave change
export const DAMP_SOIL_STEP_PCT = 10; // Longer damp soil per level
export const WETNESS_DECAY_PER_SECOND = 0.18; // ~5.5s damp soil lasts the full regrowth cycle!

// Harvest Frenzy: reaping by hand fills a gauge, then everything speeds up for a while
export const FRENZY_BASE_CHARGE = 24;
export const FRENZY_COMBO_CHARGE = 2; // Charge of a reap that carries on a combo, 1 otherwise
export const FRENZY_CHARGE_PER_PLOT = 10; // A bigger field fills the gauge faster, so it asks for more
export const FRENZY_BASE_SECONDS = 8;
export const FRENZY_LEVEL_SECONDS = 0.6;
export const FRENZY_DAMAGE_MULTIPLIER = 3;
export const FRENZY_DAMAGE_LEVEL_STEP = 0.2; // More damage, per level of Prestige
export const FRENZY_GROWTH_MULTIPLIER = 4;
export const FRENZY_YIELD_MULTIPLIER = 2;
export const FRENZY_BEATEN_WAVE_SHARE = 0.5; // Part of these bonuses left on a wave below the highest one

// Amber's Glow: all the Amber ever earned strengthens every cycle that follows
export const GLOW_AMBER_UNIT = 12;
export const GLOW_DAMAGE_EXPONENT = 0.8;
export const AMBER_BASE = 26; // Earned at `AMBER_BASE_WAVE`
export const AMBER_BASE_WAVE = 18;
export const AMBER_WAVE_GROWTH = 1.42;
export const AMBER_RIPEN_SECONDS = 86_400; // For the Amber of waves already paid once to come back in full

/** Waves this far below the record fall in a single clearing of the field. */
export const RUSH_MARGIN = 2;
export const MEMORY_LEVELS = 3; // Bench levels kept through a Prestige, per level of the upgrade, row after row
export const LONG_MEMORY_LEVELS = 3; // The same again, for the upgrade that follows

export const GOLDEN_BASE_CHANCE = 0.01;
export const GOLDEN_LEVEL_CHANCE = 0.003;
export const GOLDEN_YIELD_MULTIPLIER = 10;
export const GOLDEN_XP_MULTIPLIER = 5;
export const GOLDEN_PLOT_BASE_COUNT = 3;
export const GOLDEN_PLOT_YIELD_MULTIPLIER = 3;
export const GOLDEN_PLOT_CHANCE_MULTIPLIER = 3;

export const BUTTERFLY_PEARL_CHANCE = 0.001; // Per harvested crop, on top of the plain Butterflies
export const BUTTERFLY_PEARL_MILL_STEP = 0.0001; // More per level of the Mill
export const BUTTERFLY_PEARL_PRESTIGE_STEP = 0.00015; // More per level of Prestige
export const BUTTERFLY_PEARL_MAX = 3;
export const BUTTERFLY_SWARM_CHANCE = 0.12;
export const BUTTERFLY_SWARM_SIZE = 4;
export const GOLDEN_BUTTERFLY_CHANCE = 0.1;
export const GOLDEN_BUTTERFLY_LOOT = 5;

export const GLEANER_BASE_SHARE = 0.1; // Of the best harvest of each older crop, on every reap
export const GLEANER_SHARE_STEP = 0.045;
export const QUEEN_POWER_STEP_PCT = 15; // Strength of every bee, per level
export const WATERER_DROP_STEP = 0.06; // Chance to water a second plot
export const GLEANER_DOUBLE_STEP = 0.05; // Chance to glean twice
export const BEE_CRIT_STEP = 0.03; // Critical hits of the Reaper Bee, on top of the player's
export const WATERER_DEW_STEP = 0.01; // Chance of a giant on the plots watered by the bee
export const GLEANER_LURE_STEP = 0.00015; // Chance of a Butterfly with Pearls on the harvests of a bee
export const QUEEN_SWARM_STEP_PCT = 4; // Pace of every bee

export const STAR_BONUS_PCT = 3; // Damage and harvest, per boss star
export const CROWN_MULTIPLIER = 2; // Damage and harvest, once the last boss is beaten

export const PRESTIGE_DAMAGE_GROWTH = 1.15;
export const PRESTIGE_BEE_STEP_PCT = 20;
export const PRESTIGE_SPRING_STEP_PCT = 10; // Multiplies the other watering bonuses
export const PRESTIGE_ZEAL_STEP = 0.03; // Chance that a bee acts twice
export const PRESTIGE_AMBER_STEP_PCT = 5;
