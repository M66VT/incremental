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

interface WheatOrb {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
  color: string;
  size: number;
}

type FloatingTextKind = 'damage' | 'crit' | 'harvest' | 'callout';

export interface FloatingText {
  kind: FloatingTextKind;
  crop?: CropId;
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
export const MAX_ORBS = 44;
export const MAX_TEXTS = 40;
export const MAX_TRAIL = 20;

export interface EffectPools {
  springs: PlotSpring[];
  particles: Particle[];
  rings: Ring[];
  slashes: SlashArc[];
  splashes: SplashArc[];
  orbs: WheatOrb[];
  texts: FloatingText[];
  trail: TrailNode[];
  shakeMag: number;
  hitstop: number;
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
    orbs: [],
    texts: [],
    trail: [],
    shakeMag: 0,
    hitstop: 0,
  };
}

export function pushCapped<T>(arr: T[], item: T, cap: number): void {
  arr.push(item);
  if (arr.length > cap) arr.shift();
}

export function pushFloatingText(fx: EffectPools, item: FloatingText): void {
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
