export type CropId = 'wheat' | 'apple' | 'berry' | 'pumpkin' | 'lavender' | 'starflower';
export type GoodId =
  | 'flour'
  | 'bread'
  | 'cider'
  | 'jam'
  | 'pie'
  | 'elixir'
  | 'starlight_nectar';
export type ResourceId = CropId | GoodId;
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'amber' | 'twilight' | 'starlight';
export type CalendarSeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type CompanionId = 'bee_queen' | 'sheepdog' | 'mill_fox' | 'night_owl';

export type MenuScreenId =
  | 'hub'
  | 'bench'
  | 'mill'
  | 'market'
  | 'milestones'
  | 'fairs'
  | 'almanac'
  | 'herbarium'
  | 'prestige'
  | 'amber'
  | 'seasons'
  | 'obelisk'
  | 'settings';

export type MenuIconId = Exclude<MenuScreenId, 'hub'>;

export type YearUpgradeId =
  | 'spring_bloom'
  | 'summer_solstice'
  | 'autumn_cellar'
  | 'winter_hearth'
  | 'eternal_rings'
  | 'solstice_vault'
  | 'radiant_seasons'
  | 'calendar_mastery';

/** Single resource or currency cost entry for Bench and Mill Atelier upgrades. */
export type CostItem =
  | { kind: 'coins'; amount: number }
  | { kind: 'crop'; id: CropId; amount: number }
  | { kind: 'good'; id: GoodId; amount: number };

export type FieldId =
  | 'meadow'
  | 'orchard'
  | 'apiary'
  | 'pumpkin_patch'
  | 'lavender_hills'
  | 'star_garden';
export type ToolId = 'rain_shower' | 'scythe_sweep' | 'amber_shake';
export type WeatherId = 'sunny' | 'drizzle' | 'golden_breeze';

export type AmberUpgradeId =
  | 'sap_flow'
  | 'sap_vessel'
  | 'crystallization'
  | 'butterfly_nectar'
  | 'amber_shake_unlock'
  | 'auto_wind_gift'
  | 'golden_scythe_blessing'
  | 'golden_dew'
  | 'wave_surge';

export type WaveMechanicId =
  | 'abundant_crit'
  | 'giant_crops'
  | 'golden_crops'
  | 'harvest_momentum'
  | 'chain_scythe'
  | 'solar_dew'
  | 'overharvest_mill'
  | 'astral_crit'
  | 'eternal_sap'
  | 'sanctuary_100';

export type BenchUpgradeId =
  | 'scythe'
  | 'watering'
  | 'harvest_yield'
  | 'basket'
  | 'mill_stone'
  | 'sharp_edge'
  | 'giant_compost'
  | 'golden_manure'
  | 'harvest_rhythm'
  | 'chain_edge'
  | 'astral_edge';

export interface ObeliskFightState {
  tier: number; // 1..10
  hp: number;
  maxHp: number;
  timeRemaining: number;
  timeLimit: number;
  attackCooldown: number; // manual swing cooldown (0.25s = 4 hits/s)
  beeTickTimer: number;
  damageDealt: number;
  hitsLanded: number;
  lastResult: 'none' | 'victory' | 'defeat';
}

export type WorkshopCategory = 'structure' | 'power' | 'qol';

export type ContractUpgradeId =
  | 'contract_slots'
  | 'ascension_seal'
  | 'gold_bounty'
  | 'golden_contracts'
  | 'negotiation'
  | 'auto_deliver';

export type WorkshopUpgradeId =
  | 'plot_size'
  | 'apiary_hives'
  | 'mill_silos'
  | 'cross_scythe'
  | 'area_watering'
  | 'miller_craft'
  | 'market_scale'
  | 'special_resonance'
  | 'giant_fertilizer'
  | 'golden_pollen'
  | 'amber_sap'
  | 'auto_mill_loop'
  | 'auto_sprinkler'
  | 'auto_bench'
  | 'merchant_bell'
  | 'butterfly_wings';

export type ClickZoneMode = 'single' | 'cross' | 'square' | 'all';

export type AlmanacCategory = 'speed' | 'power' | 'economy';
export type AlmanacTier = 1 | 2 | 3;

export type AlmanacUpgradeId =
  | 'ancestral_steel'
  | 'living_spring'
  | 'critical_scythe'
  | 'soil_memory'
  | 'golden_seeds'
  | 'abundant_soil'
  | 'spring_momentum'
  | 'offline_efficiency'
  | 'extra_mill_slot'
  | 'tool_reservoir'
  | 'wave_momentum'
  | 'wave_skip'
  | 'starting_wave'
  | 'wall_breaker'
  | 'season_might'
  | 'swift_sprout';

export type FairId =
  | 'fair_wheat'
  | 'fair_autumn'
  | 'fair_grand_harvest'
  | 'fair_twilight'
  | 'fair_celestial';

export type TileStage = 'growing' | 'mature' | 'harvested';

export interface TileState {
  index: number;
  locked: boolean;
  cropId: CropId;
  stage: TileStage;
  growth: number;
  maxGrowth: number;
  hp: number;
  maxHp: number;
  golden: boolean;
  giant: boolean;
}

export interface HelperState {
  id: string;
  kind: 'bee';
  x: number; // grid coords 0.5..3.5
  y: number; // grid coords 0.5..3.5
  targetIndex: number | null;
  actionCooldown: number;
}

export interface ToolState {
  charges: number;
  maxCharges: number;
  rechargeProgress: number; // seconds elapsed toward next charge
}

export interface MillSlotState {
  id: number;
  recipeId: GoodId | null;
  queued: number; // remaining batches in queue
  progress: number; // seconds elapsed on current batch
  autoLoop: boolean;
}

export interface MarketContract {
  id: string;
  resourceId: ResourceId;
  amount: number;
  rewardCoins: number;
  rewardXp: number;
  rewardPoints: number; // Seasonal Contract Points (reset on Ascension)
  rewardSeeds: number; // Rare bonus Ancestral Seeds on royal contracts
  rewardAmber: number; // Bonus Solar Amber on Golden contracts
  rarity: 'common' | 'choice' | 'royal';
  golden?: boolean; // Obelisk-style Golden Contract (x3 rewards + Amber)
}

export interface MarketState {
  boostedCrop: CropId;
  boostedCropMult: number; // e.g. 1.6 .. 2.4
  boostedGood: GoodId;
  boostedGoodMult: number; // e.g. 1.5 .. 2.2
  refreshTimer: number; // seconds remaining before automatic market rate rotation
  rerollCooldown: number; // seconds remaining before manual contract refresh
  contracts: MarketContract[];
  contractsCompletedThisRun: number;
}

export interface CompanionProgress {
  level: number;
  xp: number;
}

export interface WindGiftState {
  charges: number;
  maxCharges: number;
  rechargeProgress: number; // seconds toward next gift
}

export interface WindGiftReward {
  coins: number;
  dewCharges: number;
  amber: number;
  rainCharge: boolean;
  ancestralSeed: boolean;
  label: string;
}

/**
 * Per-season run state reset on Ascension (except crafted goods, active mill slots,
 * and existing contract scaling, which persist into the next season).
 */
export interface CurrentRunState {
  currentWave: number; // 1..100
  maxWaveUnlocked: number;
  waveUnlockProgress: number; // harvests done on maxWaveUnlocked toward unlocking next wave
  autoAdvanceWave: boolean;
  totalWavesClearedThisRun: number;
  coins: number;
  crops: Record<CropId, number>;
  goods: Record<GoodId, number>;
  tiles: TileState[];
  helpers: HelperState[];
  benchLevels: Record<BenchUpgradeId, number>;
  millSlots: MillSlotState[];
  market: MarketState;
  contractPoints: number; // Seasonal Contract Points (reset on Ascension)
  contractUpgradeLevels: Record<ContractUpgradeId, number>; // Seasonal Contract Upgrades (reset on Ascension)
  autoContractEnabled: boolean; // Toggle for seasonal Auto-Deliver upgrade
  seasonLevel: number;
  seasonXp: number;
  dewCharges: number; // Resting Dew bonus harvests on return
  totalHarvestsThisRun: number;
  momentum: number; // 0..100 active Harvest Momentum gauge (unlocked at Wave 35)
  momentumDecayTimer: number; // seconds since last active harvest
  sprinklerTimer: number; // seconds accumulated toward next permanent Auto-Sprinkler bloom
  autoBenchTimer: number; // seconds accumulated toward next Auto-Bench buy pass
  autoContractTimer: number; // seconds accumulated toward next Auto-Deliver pass
  obeliskFight: ObeliskFightState | null;
}

/**
 * Permanent cross-Ascension progression state: farmer level, Obelisk tech tiers,
 * 4-season calendar, meta currencies, Mill Atelier, Almanac, Amber Shop, and lifetime stats.
 */
export interface AllRunState {
  playerLevel: number; // Global Obelisk-style Farmer Level (persists across Ascensions)
  playerXp: number;
  obeliskLevel: number; // Defeated Obelisk Bosses (0..10), unlocks Tech Tiers permanently
  year: number;
  calendarSeason: CalendarSeasonId; // Active 4-Season cycle (activates from Ascension 1)
  seasonsCompletedThisYear: number; // 0..3 seasons finished in current year (New Year requires 4 seasons)
  isRadiantSeason: boolean; // Rare Radiant Season (positive seasonal bonuses x1.5)
  preferredNextSeason: CalendarSeasonId | null; // Optional next season lock (via Calendar Mastery)
  yearRings: number; // Currency earned on every New Year (finishing Winter) for Year Upgrades
  totalLifetimeYearRings: number;
  ascensionRank: number; // Obelisk-style permanent Ascension Rank (0..10)
  totalAscensions: number;
  ancestralSeeds: number;
  solarAmber: number; // Premium-style time currency (Obelisk Gems equivalent)
  totalLifetimeAmber: number;
  highestWaveEver: number;
  sanctuary100Cleared: boolean;
  completedFairs: FairId[];
  workshopLevels: Record<WorkshopUpgradeId, number>; // Permanent Mill Atelier upgrades
  yearUpgradeLevels: Record<YearUpgradeId, number>; // Permanent Year Upgrades bought with Year Rings
  autoBenchEnabled: boolean; // Toggle for permanent Auto-Établi QoL upgrade
  almanacLevels: Record<AlmanacUpgradeId, number>;
  amberShopLevels: Record<AmberUpgradeId, number>;
  tools: Record<ToolId, ToolState>;
  windGift: WindGiftState;
  companions: Record<CompanionId, CompanionProgress>;
  lifetimeHarvestsByCrop: Record<CropId, number>;
  lifetimeCraftedByGood: Record<GoodId, number>;
  totalLifetimeHarvests: number;
  totalLifetimeCrits: number;
  totalLifetimeGiants: number;
  totalLifetimeGoldens: number;
  totalButterfliesCaught: number;
  totalContractsFulfilled: number;
}

export type MenuThemeId = 'parchment' | 'oak' | 'starlight';

export interface SettingsState {
  reducedMotion: boolean;
  soundEnabled: boolean;
  menuTheme: MenuThemeId;
  clickZoneMode: ClickZoneMode;
  onboardingDismissed: boolean;
}

export interface OfflineReport {
  elapsedSeconds: number;
  cropsGained: Partial<Record<CropId, number>>;
  goodsCrafted: Partial<Record<GoodId, number>>;
  dewGranted: number;
  chargesRestored: number;
  windGiftsRestored: number;
  amberGained: number;
}

/** Transient UI/canvas feedback events emitted by simulation actions and ticks. */
export type VisualEvent =
  | { kind: 'water'; tileIndex: number; amount: number; tag?: string }
  | { kind: 'mature'; tileIndex: number }
  | { kind: 'unlock_tile'; tileIndex: number }
  | { kind: 'level_up'; level: number }
  | { kind: 'hit'; tileIndex: number; damage: number; crit: boolean; astral?: boolean }
  | { kind: 'chain_arc'; fromTile: number; toTile: number }
  | { kind: 'solar_dew' }
  | { kind: 'amber_drop'; tileIndex?: number; amount: number }
  | {
      kind: 'harvest';
      tileIndex: number;
      cropId: CropId;
      amount: number;
      golden: boolean;
      giant: boolean;
      abundant: boolean;
      doubled: boolean;
      bonusGoodId?: GoodId;
    }
  | {
      kind: 'wave_clear';
      cropId: CropId;
      bonusAmount: number;
      unlockedNewWave: number | null;
      nextIsAbundant: boolean;
      sanctuaryCleared?: boolean;
    }
  | { kind: 'wave_unlock'; wave: number; skipped?: boolean; milestoneId?: WaveMechanicId }
  | { kind: 'butterfly_catch'; coins: number; cropId: CropId; cropAmount: number; amber: number }
  | { kind: 'card_tier_up'; resourceId: ResourceId; tier: number }
  | { kind: 'tool'; toolId: ToolId }
  | { kind: 'fair_complete'; fairId: FairId }
  | { kind: 'obelisk_defeated'; level: number; name: string; unlockShort: string };

/** Root serializable snapshot of the entire Mill Harvest game state. */
export interface GameState {
  version: number;
  lastSavedAt: number;
  weatherClockSeconds: number;
  currentRun: CurrentRunState;
  allRun: AllRunState;
  settings: SettingsState;
}
