/** Shared shapes of the balance tools: a real run and a simulated one read the same way. */

export type StepKind = 'purchase' | 'wave' | 'boss' | 'prestige';

/** Something the player gets: a purchase, a wave, a boss or a Prestige. */
export interface ProgressionStep {
  t: number; // Seconds of active play since the start of the game
  kind: StepKind;
  label: string;
  /** Same key in every run, so that two runs can be compared. Purchases have none. */
  milestone?: string;
}

export interface ProgressionSample {
  t: number;
  damage: number;
  wave: number; // Highest wave of the current cycle
  wheat: number | null; // Wheat harvested since the start, `null` in logs older than this tool
  bossPct: number | null; // Share of the next boss's required damage reached with the thumb held down
}

export interface Progression {
  name: string;
  duration: number; // Seconds of active play
  steps: ProgressionStep[];
  samples: ProgressionSample[];
  /** False for logs recorded before Bench purchases were logged. */
  hasPurchases: boolean;
  pace?: number; // Strikes per second, for simulations only
}

export interface BotOptions {
  minutes: number; // Active play time
  strikesPerSecond: number; // Thumb pace on the field
  /** `hold`: thumb held down. `swipe`: fast swipe. */
  bossStyle: 'hold' | 'swipe';
  /** Active minutes between two 8 h absences, or 0 for one single sitting. */
  sessionMinutes: number;
  seed: number;
}

export const DEFAULT_BOT: BotOptions = {
  minutes: 60,
  strikesPerSecond: 3.5,
  bossStyle: 'hold',
  sessionMinutes: 0,
  seed: 5,
};
