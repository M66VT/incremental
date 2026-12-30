/**
 * Rules shared by every Boss fight, and the shape of what each Boss does. Distances
 * are in boss widths, measured from the middle of the arena (x to the right, y down); durations in
 * seconds.
 */
export const WEAK_POINT_MULTIPLIER = 3;
export const WEAK_POINT_RADIUS = 0.17;
export const ORDERED_SERIES_GAUGE = 3; // Added to the Rupture gauge when a whole series is broken
export const DECOY_MULTIPLIER = 0.5;
export const DECOY_GAUGE_LOSS = 3;
export const ZONE_TELEGRAPH_SECONDS = 0.9;
export const ZONE_ACTIVE_SECONDS = 0.22;
export const STUN_SECONDS = 1.2;
export const STUN_IMMUNITY_SECONDS = 0.8; // After a stun, no zone can chain another one
export const GUARD_LEAK = 0.25; // Damage that goes through a raised guard
export const GUARD_WEAK_POINT_HITS = 3; // What one hit on a weak point is worth against a guard
export const EXPOSED_SECONDS = 2;
export const EXPOSED_MULTIPLIER = 1.5;
export const RUPTURE_SECONDS = 4;
export const MORSEL_RADIUS = 0.2;
export const MORSEL_FLIGHT_SECONDS = 2.4;
export const MORSEL_GAUGE = 2;
/** Share of the timer still left that earns the second star. */
export const FAST_WIN_SHARE = 1 / 3;

export type BossRegion = 'orchard' | 'garden' | 'vineyard' | 'storm' | 'pond';
export type Spot = readonly [x: number, y: number];

export interface WeakPattern {
  /** Real weak points opened together; the next batch comes once they are all broken. */
  count: number;
  hits: number;
  gap: number;
  life: number;
  spots: readonly Spot[];
  radius?: number;
  motion?: { kind: 'orbit' | 'sway'; speed: number };
  /** Must be hit one after the other. */
  ordered?: boolean;
  decoys?: number;
  /** Decoys look real after this delay, once they have all changed places. */
  disguiseAfter?: number;
}

export type ZoneShape =
  | { kind: 'circle'; radius: number }
  | { kind: 'band'; half: number; direction: 'row' | 'column' | 'diagonal' }
  /** Everything is dangerous except the inside of the ring. */
  | { kind: 'ring'; radius: number };

export interface ZonePattern {
  shape: ZoneShape;
  every: number;
  /** `sides`: the left or the right half. `mix`: the thumb, then anywhere, in turn. */
  aim: 'thumb' | 'random' | 'mix' | 'body' | 'sides';
  count?: number;
  stagger?: number; // Delay between the zones of a volley
  telegraph?: number;
}

export interface BossPhaseConfig {
  /** Share of HP under which the phase starts. */
  below: number;
  weak: WeakPattern;
  zones?: readonly ZonePattern[];
  guard?: { hits: number; every: number };
  morsels?: { every: number; count: number; heal: number }; // `heal`: share of max HP
  /** The whole boss moves, and its weak points with it. */
  roam?: { kind: 'sway' | 'hop'; range: number; every: number };
}

export interface BossFightConfig {
  region: BossRegion;
  /** Drawn bigger than the others, with its weak points and zones. */
  size?: number;
  rupture: { hits: number; multiplier: number };
  phases: readonly [BossPhaseConfig, ...BossPhaseConfig[]];
}
