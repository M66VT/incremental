export type PlotStage = 'growing' | 'mature' | 'stubble';
export type PlotVariant = 'normal' | 'golden' | 'giant';
export type UpgradeId = 'scythe' | 'watering' | 'soil' | 'field';

export interface PlotState {
  index: number;
  unlocked: boolean;
  stage: PlotStage;
  growth: number;
  maxGrowth: number;
  wetness: number; // 0..1 rich damp soil that accelerates growth visibly
  hp: number;
  maxHp: number;
  variant: PlotVariant;
  stubbleTimer: number; // brief freshly-cut stubble phase before auto-replant
}

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
}

export interface GameState {
  version: number;
  wheat: number;
  totalWheat: number;
  totalReaped: number;
  bestCombo: number;
  harvestCombo: number;
  harvestComboTimer: number;
  bloomCombo: number;
  bloomComboTimer: number;
  upgrades: Record<UpgradeId, number>;
  plots: PlotState[];
  settings: GameSettings;
}

export type FieldEvent =
  | { kind: 'water'; tileIndex: number; splash: boolean; combo: number }
  | {
      kind: 'bloom';
      tileIndex: number;
      variant: PlotVariant;
      combo: number;
      splashedNeighbors: number[];
    }
  | {
      kind: 'hit';
      tileIndex: number;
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
      amount: number;
      variant: PlotVariant;
      crit: boolean;
      dx: number;
      dy: number;
      combo: number;
    }
  | { kind: 'replant'; tileIndex: number }
  | { kind: 'unlock_plots'; indices: number[] }
  | { kind: 'upgrade'; id: UpgradeId; level: number };
