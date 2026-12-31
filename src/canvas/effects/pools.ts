/** Capped pools behind the field effects, plus the per-plot springs. */
import { PLOT_COUNT } from '../../engine/config';
import type { CropId } from '../../engine/types';
import type { Particle, Ring } from '../vfx';

export interface PlotSpring {
  scaleX: number;
  scaleY: number;
  velX: number;
  velY: number;
  tilt: number;
  tiltVel: number;
  flash: number; // 0..1 white/gold impact flash
  delayedHpRatio: number; // smoothly trails behind actual hp ratio
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  crit: boolean;
  golden: boolean;
  life: number;
  maxLife: number;
}

interface SplashArc {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
}

/** Top of a crop that has just been cut: it tumbles away from its stem. */
interface CutCrop {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  life: number;
  maxLife: number;
}

/** Harvested crop flying to its counter at the top of the screen. */
interface CropOrb {
  crop: CropId;
  golden: boolean;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
  size: number;
}

/** `gain` shows an icon before its text. */
type FloatingTextKind = 'damage' | 'crit' | 'gain' | 'callout';

export interface FloatingText {
  kind: FloatingTextKind;
  icon?: HTMLCanvasElement | HTMLImageElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number; // smooth exponential deceleration (no jerky bounce)
  text: string;
  color: string;
  glowColor?: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface TrailNode {
  x: number;
  y: number;
  mode: 'water' | 'scythe';
  hot: boolean;
  life: number;
  maxLife: number;
}

export const MAX_PARTICLES = 260;
export const MAX_RINGS = 32;
export const MAX_SLASHES = 28;
export const MAX_SPLASHES = 24;
export const MAX_CUTS = 25;
export const MAX_ORBS = 36;
const MAX_TEXTS = 26;
export const MAX_TRAIL = 20;
/** Beyond this many texts on screen, plain damage numbers are left out. */
const CROWDED_TEXTS = 12;
/** Least time between two impact freezes, so that a fast sweep stays fluid. */
const HITSTOP_REST_SECONDS = 0.3;

export interface EffectPools {
  springs: PlotSpring[];
  particles: Particle[];
  rings: Ring[];
  slashes: SlashArc[];
  splashes: SplashArc[];
  cuts: CutCrop[];
  orbs: CropOrb[];
  texts: FloatingText[];
  trail: TrailNode[];
  shakeMag: number;
  hitstop: number;
  hitstopRest: number;
  onOrbArrive?: () => void;
}

export function createEffectPools(): EffectPools {
  return {
    springs: Array.from({ length: PLOT_COUNT }, () => ({
      scaleX: 1,
      scaleY: 1,
      velX: 0,
      velY: 0,
      tilt: 0,
      tiltVel: 0,
      flash: 0,
      delayedHpRatio: 1,
    })),
    particles: [],
    rings: [],
    slashes: [],
    splashes: [],
    cuts: [],
    orbs: [],
    texts: [],
    trail: [],
    shakeMag: 0,
    hitstop: 0,
    hitstopRest: 0,
  };
}

export function pushCapped<T>(arr: T[], item: T, cap: number): void {
  arr.push(item);
  if (arr.length > cap) arr.shift();
}

/** Impact freeze and camera shake. Neither adds up over a sweep: the strongest one wins. */
export function addImpact(fx: EffectPools, shake: number, hitstop = 0): void {
  fx.shakeMag = Math.max(fx.shakeMag, shake);
  if (hitstop > 0 && fx.hitstopRest <= 0) {
    fx.hitstop = hitstop;
    fx.hitstopRest = HITSTOP_REST_SECONDS;
  }
}

/** From 0 to 1 as the combo grows: size, speed and brightness of the harvest follow it. */
export function getComboHeat(combo: number): number {
  return Math.min(1, Math.max(0, combo - 1) / 24);
}

export function pushFloatingText(fx: EffectPools, item: FloatingText): void {
  if (item.kind === 'damage' && fx.texts.length >= CROWDED_TEXTS) return;
  // Anti-overlap fan-out: nudge away from any nearby active text so numbers never stack!
  let { x, y } = item;
  for (let pass = 0; pass < 4; pass++) {
    const clash = fx.texts.find(
      (other) => Math.abs(other.x - x) < 34 && Math.abs(other.y - y) < 18,
    );
    if (!clash) break;
    y -= 17;
    x += pass % 2 === 0 ? 12 : -14;
  }
  item.x = x;
  item.y = y;
  pushCapped(fx.texts, item, MAX_TEXTS);
}
