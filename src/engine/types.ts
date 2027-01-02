export type CropId = 'wheat' | 'apple' | 'berry' | 'pumpkin' | 'grape' | 'mushroom' | 'lotus';
export type MillGoodId =
  | 'flour'
  | 'bread'
  | 'compote'
  | 'tart'
  | 'turnover'
  | 'jam'
  | 'soup'
  | 'syrup'
  | 'stew'
  | 'tea';
export type PlotStage = 'growing' | 'mature' | 'stubble';

export type UpgradeId =
  | 'scythe_damage'
  | 'scythe_apple'
  | 'scythe_berry'
  | 'scythe_grape'
  | 'scythe_lotus'
  | 'water_power'
  | 'water_apple'
  | 'water_berry'
  | 'water_grape'
  | 'harvest_yield'
  | 'harvest_pumpkin'
  | 'harvest_mushroom'
  | 'harvest_lotus'
  | 'giant_chance'
  | 'butterfly_chance'
  | 'water_splash'
  | 'apple_xp'
  | 'crit_chance'
  | 'crit_power'
  | 'relentless'
  | 'combo_window';

export type PrestigeUpgradeId =
  | 'prestige_yield'
  | 'prestige_memory'
  | 'prestige_golden'
  | 'prestige_frenzy'
  | 'prestige_ardor'
  | 'prestige_combo_time'
  | 'prestige_combo_cap'
  | 'prestige_second_wind'
  | 'prestige_nacre'
  | 'prestige_spring'
  | 'prestige_long_memory'
  | 'prestige_zeal'
  | 'prestige_bee'
  | 'prestige_amber'
  | 'prestige_golden_plot'
  | 'prestige_combo'
  | 'prestige_damage'
  | 'prestige_water'
  | 'prestige_xp'
  | 'prestige_giant'
  | 'prestige_butterfly'
  | 'prestige_splash'
  | 'prestige_sweep';

export type ShopUpgradeId = 'shop_damage' | 'shop_water' | 'shop_gold' | 'shop_capacity' | 'shop_talent';

/** Branches of the Talent tree. */
export type TalentBranchId = 'harvest' | 'nature' | 'fortune';

/** Talents, paid in Talent points. */
export type TalentId = 'talent_blade' | 'talent_harvest' | 'talent_combo';

/** Market upgrades, paid in Gold. */
export type MarketUpgradeId = 'market_blade' | 'market_basket' | 'market_sale';

/** Barn upgrades, paid in crops and Gold. */
export type BarnUpgradeId = 'barn_plot';

export type BeeId = 'reaper' | 'waterer' | 'gleaner' | 'queen';

/** Hive upgrades of every bee, paid in Apples or Gold. */
export type BeeUpgradeId =
  | 'bee_vigor'
  | 'bee_damage'
  | 'bee_speed'
  | 'waterer_power'
  | 'waterer_speed'
  | 'gleaner_share'
  | 'queen_power'
  | 'waterer_drop'
  | 'gleaner_double'
  | 'bee_crit'
  | 'waterer_dew'
  | 'gleaner_lure'
  | 'queen_swarm';

export interface BeeState {
  unlocked: boolean;
  deployed: boolean;
}

export interface ButterflyState {
  x: number; // normalized 0..1 across viewport width
  y: number; // normalized 0..1 across viewport height
  vx: number; // normalized units per second
  vy: number;
  timeLeft: number;
  rewardItem: ActiveItemId;
  pearls: number; // Dew Pearls carried, once the Silk Spider is beaten
  golden: boolean; // Gives five times as much
  /** Kept while the player was away: flies around until caught. */
  waiting: boolean;
}

export type MillUpgradeId =
  | 'mill_blade'
  | 'mill_basket'
  | 'mill_wide_cut'
  | 'mill_damp_soil'
  | 'mill_crit'
  | 'mill_crit_dmg'
  | 'mill_speed'
  | 'mill_butterfly'
  | 'mill_saving'
  | 'mill_growth'
  | 'mill_bee'
  | 'mill_giant'
  | 'mill_offline'
  | 'mill_vat'
  | 'mill_items'
  | 'mill_double'
  | 'mill_amber'
  | 'mill_lunch'
  | 'mill_wax'
  | 'mill_thunder'
  | 'mill_feast'
  | 'mill_infusion'
  | 'mill_golden'
  | 'mill_nectar'
  | 'mill_clover';

export type BossId =
  | 'amber_marmot'
  | 'barn_ram'
  | 'orchard_boar'
  | 'copper_fox'
  | 'golden_crow'
  | 'granary_rat_king'
  | 'bramble_hedgehog'
  | 'pond_toad'
  | 'merchant_badger'
  | 'ember_salamander'
  | 'silk_spider'
  | 'hourglass_owl'
  | 'gilded_stag'
  | 'stone_tortoise'
  | 'mist_wolf'
  | 'hornet_queen'
  | 'iron_mole'
  | 'cursed_scarecrow'
  | 'storm_heron'
  | 'frost_bear'
  | 'amber_dragon';

/** A fight mechanic shown once in slow motion. */
export type BossLessonId =
  | 'weak'
  | 'rupture'
  | 'sway'
  | 'zone'
  | 'ring'
  | 'sides'
  | 'stun'
  | 'decoy'
  | 'disguise'
  | 'morsel'
  | 'heal'
  | 'guard'
  | 'hop'
  | 'orbit'
  | 'order';

export type ActiveItemId = 'wide_scythe' | 'sun_hourglass' | 'giant_dew' | 'royal_nectar';

export type BuyMode = '1' | '5' | 'max';

export type MenuScreenId =
  | 'hub'
  | 'bench'
  | 'prestige'
  | 'shop'
  | 'talents'
  | 'hive'
  | 'market'
  | 'mill'
  | 'barn'
  | 'village'
  | 'plan'
  | 'stats'
  | 'settings';
export type MenuIconId = Exclude<MenuScreenId, 'hub'>;

export interface UpgradeCost {
  crop: CropId;
  amount: number;
}

export interface PlotState {
  index: number;
  unlocked: boolean;
  crop: CropId;
  stage: PlotStage;
  growth: number;
  maxGrowth: number;
  wetness: number; // 0..1 rich damp soil that accelerates growth visibly
  hp: number;
  maxHp: number;
  giant: boolean; // True when bloomed as a towering Giant crop (3x HP, 5x yield, 4x XP)
  golden: boolean; // Rolled when ripe, like giants: a rare crop worth ten times more
  beeWatered: boolean; // Watered by the Waterer Bee since it was planted
  playerHits: number; // Scythe hits taken from the player since it was planted
  stubbleTimer: number; // brief freshly-cut stubble phase before auto-replant
}

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  hapticsEnabled: boolean;
}

/** How the player's damage compares with what a boss requires. */
export type BossOutlook = 'ready' | 'tight' | 'outmatched';

export interface OfflineSummary {
  elapsedSeconds: number;
  simulatedSeconds: number;
  wasCapped: boolean;
  /** Harvested while away, before the Mill used any of it. */
  cropsGained: Record<CropId, number>;
  cropsMilled: Record<CropId, number>;
  reapedCount: number;
  xpGained: number;
  levelsGained: number;
  startLevel: number;
  endLevel: number;
  startWave: number;
  endWave: number;
  wavesUnlocked: number;
  pearlsStacked: number;
  pearlChargesAfter: number;
  maxPearlCharges: number;
  millGoodsCrafted: Record<MillGoodId, number>;
  plotsBloomed: number;
  butterfliesWaiting: number;
  materialsGained: Record<VillageMaterialId, number>;
  worksDone: boolean; // The Village building site was finished
  beeActive: boolean;
}

/** Counters kept forever. Rates read from them compare the announced odds with reality. */
export interface LifetimeCounters {
  /** Harvests since these counters exist (`totalReaped` is older). */
  harvests: number;
  giants: number;
  strikes: number;
  crits: number;
  butterfliesSeen: number;
  butterfliesCaught: number;
  goldens: number;
  frenzies: number;
  ruptures: number; // Bosses stunned by breaking their guard
  itemsUsed: number;
  activeSeconds: number;
  offlineSeconds: number;
}

export type VillageMaterialId = 'wood' | 'clay' | 'iron';
export type VillageBuildingId = 'house' | 'stable' | 'workshop' | 'store' | 'tower' | 'forge' | 'well' | 'hall' | 'garden' | 'apiary' | 'shrine';
export type VillagePlan = 'brick' | 'stone';
/** What Pearls open for good: a Hive or Mill upgrade, or the plans of a building. */
export type PearlLockId = BeeUpgradeId | MillUpgradeId | `${VillageBuildingId}_${VillagePlan}`;
/** What a building makes grow: the Village itself, or the fields. */
export type VillageFamily = 'village' | 'farm';

export interface VillageLot {
  open: boolean; // Cleared by the player
  building: VillageBuildingId | null;
  level: number; // 0 while it is being founded
}

export interface VillageRoad {
  stage: number;
  obstacle: number;
  hp: number; // Left on the current obstacle
  supplies: number;
  load: Record<VillageMaterialId, number>;
  bestStage: number;
  strikeTimer: number;
  glint: number; // Seconds before the next glint, then below 0 while it can be tapped
}

/** Kept on Prestige. */
export interface VillageState {
  lots: VillageLot[];
  site: { lot: number; left: number; total: number } | null; // Works going on, in seconds
  materials: Record<VillageMaterialId, number>;
  totalMaterials: Record<VillageMaterialId, number>;
  delivery: Record<VillageMaterialId, number>; // Brought back, waiting to be unloaded
  road: VillageRoad;
}

export interface GameState {
  version: number;
  currentWave: number;
  maxWaveUnlocked: number;
  bestWave: number; // Highest wave ever reached, across every cycle
  harvestedDepth: number; // Deepest point a Prestige has already paid for (12.5 = halfway through wave 12)
  ripenSeconds: number; // Real time since the last Prestige, absences included
  waveProgress: number; // harvests done on maxWaveUnlocked toward unlocking next wave
  autoAdvanceWave: boolean;
  crops: Record<CropId, number>;
  totalCrops: Record<CropId, number>;
  gold: number; // run currency earned by selling crops at the Market; kept on Prestige
  totalGold: number;
  totalReaped: number;
  bestCombo: number;
  harvestCombo: number;
  harvestComboTimer: number;
  lastReapedTile: number | null;
  frenzyCharge: number; // Player reaps toward the next Harvest Frenzy
  frenzyTimer: number; // Seconds of Frenzy left
  bloomCombo: number;
  bloomComboTimer: number;
  runLevel: number; // resets to 1 on Prestige; unlocks Bench upgrades every 5 levels
  runXp: number;
  amber: number; // permanent Prestige currency
  totalAmber: number;
  prestigeCount: number;
  pearls: number; // permanent premium/freebie currency (Perles de Rosée)
  totalPearls: number;
  cloverPieces: number; // found along with Pearls, fewer than a whole clover
  talentPoints: number; // whole Talent clovers, spent in the Talent tree
  totalTalentPoints: number;
  talents: Record<TalentId, number>; // permanent across Prestige
  pearlCharges: number; // ready-to-claim periodic pearls (capped)
  pearlTimer: number; // seconds elapsed toward the next pearl charge
  beeTimer: number; // seconds elapsed toward the next Reaper Bee action
  beeTargetTile: number | null; // current plot targeted by the Reaper Bee
  watererTimer: number;
  watererTargetTile: number | null;
  bees: Record<BeeId, BeeState>;
  beeUpgrades: Record<BeeUpgradeId, number>; // Permanent across Prestige
  butterflies: ButterflyState[]; // On the field: at most one passing by, plus those waiting
  itemStock: Record<ActiveItemId, number>; // consumable stock per Satchel item (persists across Prestige!)
  itemActiveTimers: Record<ActiveItemId, number>; // remaining active buff duration in seconds (stacks!)
  millGoods: Record<MillGoodId, number>; // crafted at the Mill, kept on Prestige
  totalMillGoods: Record<MillGoodId, number>; // lifetime crafted goods
  millStations: Record<MillGoodId, boolean>; // opened for good with Pearls
  pearlOpened: PearlLockId[]; // Upgrades and plans opened for good with Pearls
  millActive: Record<MillGoodId, boolean>; // whether each Mill station is running
  millProgress: Record<MillGoodId, number>; // seconds elapsed toward the next crafted good
  defeatedBosses: BossId[];
  bossLessons: BossLessonId[]; // Fight mechanics already shown in slow motion
  bossStars: Partial<Record<BossId, number>>; // Best rank reached against each boss, 1 to 3
  goldenPlots: number[]; // Plots the player chose to gild
  upgrades: Record<UpgradeId, number>;
  prestigeUpgrades: Record<PrestigeUpgradeId, number>;
  shopUpgrades: Record<ShopUpgradeId, number>;
  millUpgrades: Record<MillUpgradeId, number>; // permanent across Prestige!
  barnUpgrades: Record<BarnUpgradeId, number>; // permanent across Prestige
  marketUpgrades: Record<MarketUpgradeId, number>; // permanent across Prestige
  village: VillageState;
  plots: PlotState[];
  lifetime: LifetimeCounters;
  settings: GameSettings;
  lastSavedAt: number;
}

export type ActionSource = 'player' | 'bee';

export type FieldEvent =
  | { kind: 'water'; tileIndex: number; splash: boolean; combo: number; source?: ActionSource }
  | {
      kind: 'bloom';
      tileIndex: number;
      crop: CropId;
      giant: boolean;
      golden: boolean;
      combo: number;
      splashedNeighbors: number[];
    }
  | {
      kind: 'hit';
      tileIndex: number;
      crop: CropId;
      giant: boolean;
      damage: number;
      crit: boolean;
      dx: number;
      dy: number;
      hpRatio: number;
      combo: number;
      source?: ActionSource;
    }
  | {
      kind: 'reap';
      tileIndex: number;
      crop: CropId;
      giant: boolean;
      golden: boolean;
      amount: number;
      xpGained: number;
      crit: boolean;
      dx: number;
      dy: number;
      combo: number;
      source?: ActionSource;
    }
  | { kind: 'bee_act'; tileIndex: number; mode: 'water' | 'scythe' }
  | { kind: 'bee_upgrade'; id: BeeUpgradeId; level: number }
  | { kind: 'butterfly_spawn'; rewardItem: ActiveItemId }
  | { kind: 'butterfly_catch'; rewardItem: ActiveItemId; amount: number; pearls: number; golden: boolean; x: number; y: number }
  | { kind: 'frenzy_start'; seconds: number }
  | { kind: 'replant'; tileIndex: number }
  | { kind: 'wave_unlock'; wave: number }
  | { kind: 'level_up'; level: number; opensUpgrade: boolean }
  | { kind: 'unlock_plots'; indices: number[] }
  | { kind: 'upgrade'; id: UpgradeId; level: number }
  | { kind: 'prestige_upgrade'; id: PrestigeUpgradeId; level: number }
  | { kind: 'shop_upgrade'; id: ShopUpgradeId; level: number }
  | { kind: 'mill_upgrade'; id: MillUpgradeId; level: number }
  | { kind: 'mill_station'; id: MillGoodId }
  | { kind: 'pearl_open'; id: PearlLockId }
  | { kind: 'market_upgrade'; id: MarketUpgradeId; level: number }
  | { kind: 'barn_upgrade'; id: BarnUpgradeId; level: number }
  | { kind: 'mill_craft'; good: MillGoodId; amount: number }
  | { kind: 'pearl_ready'; charges: number }
  | { kind: 'pearl_claim'; amount: number }
  | { kind: 'clover_found'; pieces: number; clovers: number } // `clovers`: those completed by these pieces
  | { kind: 'talent_upgrade'; id: TalentId; level: number }
  | { kind: 'item_activate'; id: ActiveItemId; duration: number; totalRemaining: number }
  | { kind: 'sell'; crop: CropId; sold: number; goldEarned: number }
  | { kind: 'prestige'; amberEarned: number; prestigeCount: number }
  | { kind: 'village_land'; lot: number }
  | { kind: 'village_build'; id: VillageBuildingId; level: number; lot: number } // Levels of all its copies
  | { kind: 'boss_defeat'; bossId: BossId }
  | { kind: 'boss_stars'; bossId: BossId; stars: number };
