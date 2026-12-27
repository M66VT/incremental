export type CropId = 'wheat' | 'apple';
export type PlotStage = 'growing' | 'mature' | 'stubble';

export type UpgradeId =
  | 'scythe_damage'
  | 'water_power'
  | 'growth_speed'
  | 'harvest_yield'
  | 'crit_chance'
  | 'water_splash'
  | 'giant_chance';

export type PrestigeUpgradeId =
  | 'prestige_damage'
  | 'prestige_water'
  | 'extra_plot'
  | 'prestige_xp'
  | 'prestige_giant'
  | 'prestige_crit'
  | 'prestige_splash';

export type BossId = 'amber_marmot';

export type BuyMode = '1' | '5' | 'max';

export type MenuScreenId = 'hub' | 'bench' | 'prestige' | 'settings';
export type MenuIconId = Exclude<MenuScreenId, 'hub'>;

export interface CropCost {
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
  stubbleTimer: number; // brief freshly-cut stubble phase before auto-replant
}

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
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
  defeatedBosses: BossId[];
  upgrades: Record<UpgradeId, number>;
  prestigeUpgrades: Record<PrestigeUpgradeId, number>;
  plots: PlotState[];
  settings: GameSettings;
  lastSavedAt: number;
}

export type FieldEvent =
  | { kind: 'water'; tileIndex: number; splash: boolean; combo: number }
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
    }
  | { kind: 'replant'; tileIndex: number }
  | { kind: 'wave_unlock'; wave: number }
  | { kind: 'level_up'; level: number }
  | { kind: 'unlock_plots'; indices: number[] }
  | { kind: 'upgrade'; id: UpgradeId; level: number }
  | { kind: 'prestige_upgrade'; id: PrestigeUpgradeId; level: number }
  | { kind: 'prestige'; amberEarned: number; prestigeCount: number }
  | { kind: 'boss_defeat'; bossId: BossId };
