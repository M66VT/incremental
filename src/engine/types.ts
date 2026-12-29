export type CropId = 'wheat' | 'apple' | 'berry';
export type MillGoodId = 'flour' | 'bread' | 'compote' | 'tart';
export type PlotStage = 'growing' | 'mature' | 'stubble';

export type UpgradeId =
  | 'scythe_damage'
  | 'water_power'
  | 'harvest_yield'
  | 'giant_chance'
  | 'butterfly_chance'
  | 'water_splash'
  | 'blade_temper'
  | 'orchard_harvest'
  | 'apple_xp'
  | 'apple_butterfly'
  | 'apple_crit'
  | 'relentless'
  | 'wide_cut'
  | 'combo_window'
  | 'damp_soil'
  | 'sale_gold';

export type PrestigeUpgradeId =
  | 'extra_plot'
  | 'prestige_combo'
  | 'prestige_damage'
  | 'prestige_water'
  | 'prestige_xp'
  | 'prestige_giant'
  | 'prestige_butterfly'
  | 'prestige_splash'
  | 'extra_plot_2'
  | 'prestige_sweep';

export type ShopUpgradeId = 'shop_damage' | 'shop_water' | 'shop_capacity';

export type BeeId = 'reaper' | 'waterer';

/** Hive upgrades of both bees, paid in Gold. */
export type BeeUpgradeId = 'bee_damage' | 'bee_speed' | 'waterer_power' | 'waterer_speed';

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
  /** Kept while the player was away: flies around until caught. */
  waiting: boolean;
}

export type MillUpgradeId =
  | 'mill_crit'
  | 'mill_crit_dmg'
  | 'mill_speed'
  | 'mill_butterfly'
  | 'mill_saving'
  | 'mill_growth'
  | 'mill_bee'
  | 'mill_giant'
  | 'mill_offline'
  | 'mill_items'
  | 'mill_double'
  | 'mill_amber';

export type BossId =
  | 'amber_marmot'
  | 'orchard_boar'
  | 'copper_fox'
  | 'golden_crow'
  | 'granary_rat_king'
  | 'bramble_hedgehog'
  | 'pond_toad'
  | 'merchant_badger';

export type ActiveItemId = 'wide_scythe' | 'sun_hourglass' | 'giant_dew' | 'royal_nectar';

export interface MarketContract {
  id: number;
  crop: CropId;
  quantity: number;
  rewardItem: ActiveItemId;
  goldReward: number; // 50% of crop sell value
}

export type BuyMode = '1' | '5' | 'max';

export type MenuScreenId =
  | 'hub'
  | 'bench'
  | 'prestige'
  | 'shop'
  | 'hive'
  | 'market'
  | 'mill'
  | 'stats'
  | 'settings';
export type MenuIconId = Exclude<MenuScreenId, 'hub'>;

export interface UpgradeCost {
  crop: CropId;
  amount: number;
  gold?: number; // Optional Gold cost for post-Market dual-cost Bench upgrades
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
  itemsUsed: number;
  activeSeconds: number;
  offlineSeconds: number;
}

export interface GameState {
  version: number;
  currentWave: number; // 1..10 (Zone 1: Val Doré -> Lisière du Verger)
  maxWaveUnlocked: number;
  waveProgress: number; // harvests done on maxWaveUnlocked toward unlocking next wave
  autoAdvanceWave: boolean;
  crops: Record<CropId, number>;
  runCropsHarvested: Record<CropId, number>; // resets on Prestige; feeds pending Amber from Wave 1
  totalCrops: Record<CropId, number>;
  gold: number; // run currency earned by selling crops at the Market; resets on Prestige
  totalGold: number;
  totalReaped: number;
  bestCombo: number;
  harvestCombo: number;
  harvestComboTimer: number;
  lastReapedTile: number | null;
  bloomCombo: number;
  bloomComboTimer: number;
  runLevel: number; // resets to 1 on Prestige; unlocks Bench upgrades every 5 levels
  runXp: number;
  amber: number; // permanent Prestige currency
  totalAmber: number;
  prestigeCount: number;
  pearls: number; // permanent premium/freebie currency (Perles de Rosée)
  totalPearls: number;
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
  marketContracts: MarketContract[]; // 2 active village contracts (50% Gold value + 1 Tier 1 item)
  contractsCompletedRun: number; // resets on Prestige; scales run contract quantities
  contractsCompletedTotal: number;
  nextContractId: number;
  millGoods: Record<MillGoodId, number>; // resets on Prestige; crafted at the Mill
  totalMillGoods: Record<MillGoodId, number>; // lifetime crafted goods
  millActive: Record<MillGoodId, boolean>; // whether each Mill station is running
  millProgress: Record<MillGoodId, number>; // seconds elapsed toward the next crafted good
  defeatedBosses: BossId[];
  upgrades: Record<UpgradeId, number>;
  prestigeUpgrades: Record<PrestigeUpgradeId, number>;
  shopUpgrades: Record<ShopUpgradeId, number>;
  millUpgrades: Record<MillUpgradeId, number>; // permanent across Prestige!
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
  | { kind: 'butterfly_catch'; rewardItem: ActiveItemId; x: number; y: number }
  | { kind: 'replant'; tileIndex: number }
  | { kind: 'wave_unlock'; wave: number }
  | { kind: 'level_up'; level: number }
  | { kind: 'unlock_plots'; indices: number[] }
  | { kind: 'upgrade'; id: UpgradeId; level: number }
  | { kind: 'prestige_upgrade'; id: PrestigeUpgradeId; level: number }
  | { kind: 'shop_upgrade'; id: ShopUpgradeId; level: number }
  | { kind: 'mill_upgrade'; id: MillUpgradeId; level: number }
  | { kind: 'mill_craft'; good: MillGoodId; amount: number }
  | { kind: 'pearl_ready'; charges: number }
  | { kind: 'pearl_claim'; amount: number }
  | { kind: 'item_activate'; id: ActiveItemId; duration: number; totalRemaining: number }
  | { kind: 'sell'; crop: CropId; sold: number; goldEarned: number }
  | {
      kind: 'contract_fulfill';
      contractId: number;
      crop: CropId;
      quantity: number;
      goldEarned: number;
      rewardItem: ActiveItemId;
    }
  | { kind: 'prestige'; amberEarned: number; prestigeCount: number }
  | { kind: 'boss_defeat'; bossId: BossId };
