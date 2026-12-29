/** Shared shapes of the balance tools: a real run and a simulated one read the same way. */
import type { MechanicId } from './mechanics';

export type StepKind = 'purchase' | 'wave' | 'boss' | 'prestige';

/** Something the player gets: a purchase, a wave, a boss or a Prestige. */
export interface ProgressionStep {
  t: number; // Seconds of active play since the start of the game
  /** Seconds since the start, absences included. Simulations only. */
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

export type ResourceId =
  | 'wheat'
  | 'apple'
  | 'berry'
  | 'gold'
  | 'amber'
  | 'pearls'
  | 'flour'
  | 'bread'
  | 'compote'
  | 'tart'
  | 'turnover';

/** A level never reached so far, and what it costs. */
export interface OpenPurchase {
  label: string;
  costs: Partial<Record<ResourceId, number>>;
  /** Cycle level still missing before the Bench sells it. */
  needsLevel?: number;
}

/** What the player has earned and can still buy, noted between two sessions. */
export interface Checkpoint {
  t: number;
  clock: number;
  earned: Record<ResourceId, number>; // Since the start of the game
  open: OpenPurchase[];
  hitsPerCrop: number; // Player hits to reap the main crop of the highest wave
}

export interface Progression {
  name: string;
  duration: number; // Seconds of active play
  steps: ProgressionStep[];
  samples: ProgressionSample[];
  /** False for logs recorded before Bench purchases were logged. */
  hasPurchases: boolean;
  pace?: number; // Strikes per second, for simulations only
  clock?: number; // Seconds from start to end, absences included. Simulations only
  checkpoints?: Checkpoint[]; // Simulations only, left out of saved references
}

export interface BotOptions {
  minutes: number; // Active play time
  strikesPerSecond: number; // Thumb pace on the field
  /** `hold`: thumb held down. `swipe`: fast swipe. */
  bossStyle: 'hold' | 'swipe';
  /** Length of a session, or 0 for one single sitting without any absence. */
  sessionMinutes: number;
  /** Sessions spread over the day, the last one followed by a night of 8 h. */
  sessionsPerDay: number;
  /** Active minutes without a new wave before the player goes for a Prestige. */
  prestigePatience: number;
  /** Mechanic whose upgrades are never bought, to measure what it brings. */
  without: MechanicId | null;
  seed: number;
}

export const DEFAULT_BOT: BotOptions = {
  minutes: 60,
  strikesPerSecond: 3.5,
  bossStyle: 'hold',
  sessionMinutes: 0,
  sessionsPerDay: 3,
  prestigePatience: 4,
  without: null,
  seed: 5,
};
