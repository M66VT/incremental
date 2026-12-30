import type { BossPhaseConfig, ZoneShape } from '../config/bossFights';
import type { BossId } from '../types';

export interface Point {
  x: number;
  y: number;
}

/** The thumb. A tap shorter than one step must still be passed once as `holding`. */
export interface FightInput extends Point {
  holding: boolean;
}

export interface WeakPoint extends Point {
  id: number;
  order: number; // Rank inside an ordered series
  fake: boolean;
  /** Decoys that can no longer be told apart, and the real points among them. */
  disguised: boolean;
  radius: number;
  hits: number;
  maxHits: number;
  age: number;
  life: number;
  /** Place on the body, without the movement. */
  home: Point;
  /** Where it comes from while places are being swapped. */
  origin: Point;
}

export interface DangerZone extends Point {
  id: number;
  shape: ZoneShape;
  angle: number; // Direction of a band, in radians
  age: number;
  telegraph: number;
  struck: boolean; // The blow has landed: only its flash is left
}

export interface Morsel extends Point {
  id: number;
  origin: Point;
  age: number;
}

export interface Guard {
  hits: number;
  maxHits: number;
}

/** Countdown of one zone pattern of the current phase. */
export interface ZoneTimer {
  wait: number;
  volleyLeft: number;
  volleys: number;
}

export interface BossFight {
  bossId: BossId;
  status: 'fighting' | 'victory' | 'defeat';
  hp: number;
  maxHp: number;
  regenPerSecond: number;
  duration: number;
  timeLeft: number;
  phaseIndex: number;
  phaseAge: number;
  phases: readonly BossPhaseConfig[];
  body: Point;
  hopTarget: number;
  hopWait: number;
  weakPoints: WeakPoint[];
  weakWait: number;
  zones: DangerZone[];
  zoneTimers: ZoneTimer[];
  morsels: Morsel[];
  morselWait: number;
  guard: Guard | null;
  guardWait: number;
  exposedLeft: number;
  gauge: number;
  gaugeMax: number;
  dazedLeft: number;
  stunLeft: number;
  immuneLeft: number;
  strikeWait: number;
  strikes: number;
  zoneHits: number;
  ruptures: number;
  nextId: number;
}

export type StrikeKind = 'body' | 'weak' | 'decoy' | 'guard' | 'rupture';

export type BossFightEvent =
  | ({ kind: 'strike'; damage: number; crit: boolean; on: StrikeKind } & Point)
  | ({ kind: 'weak_break' } & Point)
  | ({ kind: 'series_done' } & Point)
  | ({ kind: 'decoy_break' } & Point)
  | { kind: 'zone_warn'; zone: DangerZone }
  | { kind: 'zone_blow'; zone: DangerZone }
  | ({ kind: 'stun' } & Point)
  | { kind: 'guard_up' }
  | { kind: 'guard_break' }
  | ({ kind: 'morsel_caught' } & Point)
  | ({ kind: 'morsel_eaten'; healed: number } & Point)
  | { kind: 'rupture' }
  | { kind: 'rupture_end' }
  | { kind: 'phase'; index: number }
  | { kind: 'victory' }
  | { kind: 'defeat' };
