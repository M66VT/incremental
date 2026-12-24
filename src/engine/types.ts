export type CropId = 'wheat' | 'apple' | 'berry';
export type GoodId = 'flour' | 'bread' | 'cider' | 'jam';
export type ResourceId = CropId | GoodId;
export type SeasonId = 'spring' | 'summer' | 'autumn';
export type CompanionId = 'bee_queen' | 'sheepdog' | 'mill_fox';

export interface CostItem {
  kind: 'coins' | 'crop' | 'good';
  id?: ResourceId;
  amount: number;
}

export type FieldId = 'meadow' | 'orchard' | 'apiary';
export type ToolId = 'rain_shower' | 'scythe_sweep';
export type WeatherId = 'sunny' | 'drizzle' | 'golden_breeze';

export type BenchUpgradeId =
  | 'plot_size'
  | 'scythe'
  | 'watering'
  | 'mill_stone'
  | 'basket'
  | 'season_bees'
  | 'mill_sacks';

export type AlmanacUpgradeId =
  | 'ancestral_cadastre'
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
  | 'auto_mill_loop';

export type FairId = 'fair_wheat' | 'fair_autumn' | 'fair_grand_harvest';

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
  kind: 'bee' | 'sprinkler';
  x: number; // grid coords 0..4
  y: number; // grid coords 0..4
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

export type OrderKind = 'harvest' | 'craft' | 'clear_waves' | 'use_tool';

export interface MarketOrder {
  id: string;
  kind: OrderKind;
  targetResource?: ResourceId;
  title: string;
  goal: number;
  progress: number;
  rewardXp: number;
  rewardCoins: number;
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
  rainCharge: boolean;
  ancestralSeed: boolean;
  label: string;
}

export interface CurrentRunState {
  currentWave: number; // 1..30 (1-10 wheat, 11-20 apple wall, 21-30 berry wall)
  maxWaveUnlocked: number;
  waveUnlockProgress: number; // harvests done on maxWaveUnlocked toward unlocking maxWaveUnlocked + 1
  autoAdvanceWave: boolean;
  totalWavesClearedThisRun: number;
  coins: number;
  crops: Record<CropId, number>;
  goods: Record<GoodId, number>;
  tiles: TileState[];
  helpers: HelperState[];
  benchLevels: Record<BenchUpgradeId, number>;
  millSlots: MillSlotState[];
  orders: MarketOrder[];
  ordersCompletedThisRun: number;
  seasonLevel: number;
  seasonXp: number;
  dewCharges: number; // Resting Dew bonus harvests on return
  totalHarvestsThisRun: number;
}

export interface AllRunState {
  year: number;
  ancestralSeeds: number;
  completedFairs: FairId[];
  almanacLevels: Record<AlmanacUpgradeId, number>;
  tools: Record<ToolId, ToolState>;
  windGift: WindGiftState;
  companions: Record<CompanionId, CompanionProgress>;
  lifetimeHarvestsByCrop: Record<CropId, number>;
  lifetimeCraftedByGood: Record<GoodId, number>;
  totalLifetimeHarvests: number;
  totalLifetimeCrits: number;
  totalButterfliesCaught: number;
}

export interface SettingsState {
  reducedMotion: boolean;
  soundEnabled: boolean;
}

export interface OfflineReport {
  elapsedSeconds: number;
  effectiveSeconds: number;
  cropsGained: Partial<Record<CropId, number>>;
  goodsCrafted: Partial<Record<GoodId, number>>;
  dewGranted: number;
  chargesRestored: number;
  windGiftsRestored: number;
}

export type VisualEvent =
  | { kind: 'water'; tileIndex: number; amount: number }
  | { kind: 'mature'; tileIndex: number }
  | { kind: 'unlock_tile'; tileIndex: number }
  | { kind: 'hit'; tileIndex: number; damage: number; crit: boolean }
  | {
      kind: 'harvest';
      tileIndex: number;
      cropId: CropId;
      amount: number;
      golden: boolean;
      giant: boolean;
      abundant: boolean;
      doubled: boolean;
    }
  | {
      kind: 'wave_clear';
      cropId: CropId;
      bonusAmount: number;
      unlockedNewWave: number | null;
      nextIsAbundant: boolean;
    }
  | { kind: 'wave_unlock'; wave: number }
  | { kind: 'butterfly_catch'; coins: number; cropId: CropId; cropAmount: number }
  | { kind: 'card_tier_up'; resourceId: ResourceId; tier: number }
  | { kind: 'tool'; toolId: ToolId }
  | { kind: 'fair_complete'; fairId: FairId };

export interface GameState {
  version: number;
  lastSavedAt: number;
  weatherClockSeconds: number;
  currentRun: CurrentRunState;
  allRun: AllRunState;
  settings: SettingsState;
}
