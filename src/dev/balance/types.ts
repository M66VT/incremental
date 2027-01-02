/** Shared shapes of the balance tools: a real run and a simulated one read the same way. */
import { CROP_ORDER, MILL_GOOD_ORDER, VILLAGE_MATERIAL_ORDER } from '../../engine/config';
import type { CropId, MillGoodId, VillageMaterialId } from '../../engine/types';
import type { MechanicId } from './mechanics';
import type { LevelGain, PowerFactors } from './power';
import type { TweakFactors } from './tweaks';

export type StepKind = 'purchase' | 'wave' | 'boss' | 'prestige';

/** Something the player gets: a purchase, a wave, a boss or a Prestige. */
export interface ProgressionStep {
  t: number; // Seconds of active play since the start of the game
  /** Seconds since the start, absences included. */
  clock?: number;
  kind: StepKind;
  label: string;
  /** Same key in every run, so that two runs can be compared. Purchases have none. */
  milestone?: string;
  /** Missing from references saved before this field existed. */
  upgrade?: { id: string; level: number };
}

export interface ProgressionSample {
  t: number;
  damage: number;
  wave: number; // Highest wave of the current cycle
  wheat: number | null; // Wheat harvested since the start, `null` in logs older than this tool
  bossPct: number | null; // Share of the next boss's required damage reached with the thumb held down
}

export type ResourceId = CropId | MillGoodId | VillageMaterialId | 'gold' | 'amber' | 'pearls' | 'talentPoints';
export const RESOURCE_IDS: readonly ResourceId[] = [
  ...CROP_ORDER,
  'gold',
  'amber',
  'pearls',
  'talentPoints',
  ...MILL_GOOD_ORDER,
  ...VILLAGE_MATERIAL_ORDER,
];

/** A level never reached so far, and what it costs. */
export interface OpenPurchase {
  id: string;
  label: string;
  costs: Partial<Record<ResourceId, number>>;
  /** Cycle level still missing before the Bench sells it. */
  needsLevel?: number;
  /** `null` when no metric of `power.ts` sees it. */
  gain: LevelGain | null;
}

/** What the player has earned and can still buy, noted between two sessions. */
export interface Checkpoint {
  t: number;
  clock: number;
  earned: Record<ResourceId, number>; // Since the start of the game
  /** Missing below for real games, whose logs do not tell them apart. */
  stock?: Record<ResourceId, number>;
  lost?: Record<ResourceId, number>; // Wiped by Prestiges since the start
  away?: Record<ResourceId, number>; // Part of `earned` that came during absences
  factors?: PowerFactors;
  open: OpenPurchase[];
  hitsPerCrop: number | null; // Player hits to reap a crop of the highest wave
}

/** From one Prestige to the next. */
export interface PrestigeCycle {
  count: number;
  t: number; // End of the cycle
  clock: number;
  seconds: number; // Active play
  amber: number;
  wave: number;
  /** Active seconds after which Amber per minute was at its highest, and that rate. Simulations only. */
  best?: { seconds: number; perMinute: number };
}

export interface Progression {
  name: string;
  duration: number; // Seconds of active play
  steps: ProgressionStep[];
  samples: ProgressionSample[];
  /** False for logs recorded before Bench purchases were logged. */
  hasPurchases: boolean;
  pace?: number; // Strikes per second, for simulations only
  /** Seconds from start to end, absences included. Missing from games played with sped-up time. */
  clock?: number;
  checkpoints?: Checkpoint[]; // Left out of saved references
  cycles?: PrestigeCycle[];
  /** Seconds with the thumb at work, for real games that log it. */
  handsOn?: number;
  /** Real game logged with the rules of another version: its pace says nothing about this one. */
  outdated?: boolean;
}

export interface BotOptions {
  minutes: number; // Active play time
  strikesPerSecond: number; // Thumb pace on the field
  /** `hold`: thumb held down, no more. `aim`: goes for the weak points, so tight fights are won too. */
  bossStyle: 'hold' | 'aim';
  /** Length of a session, or 0 for one single sitting without any absence. */
  sessionMinutes: number;
  /** Sessions spread over the day, the last one followed by a night of 8 h. */
  sessionsPerDay: number;
  /** Active minutes without a new wave before the player thinks of a Prestige. */
  prestigePatience: number;
  /** Mechanic whose upgrades are never bought, to measure what it brings. */
  without: MechanicId | null;
  /** Config values multiplied for this run, by id of `tweaks.ts`. */
  tweaks: TweakFactors;
  /** Stops the game as soon as this milestone is reached. */
  until?: string;
  seed: number;
}

export const DEFAULT_BOT: BotOptions = {
  minutes: 60,
  strikesPerSecond: 3.5,
  bossStyle: 'aim',
  sessionMinutes: 0,
  sessionsPerDay: 3,
  prestigePatience: 4,
  without: null,
  tweaks: {},
  seed: 5,
};
