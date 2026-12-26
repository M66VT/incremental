// Shared types for the modular farm canvas renderer.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FarmLayout {
  width: number;
  height: number;
  horizonH: number;
  rightRailReserve: number;
  leftMargin: number;
  gridX: number;
  gridY: number;
  gridTotal: number;
  tileSize: number;
  tileGap: number;
  stride: number;
  pathCx: number;
  fenceRect: Rect;
  millRect: Rect;
  treeRect: Rect;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  pillBg?: string;
}

export interface SpellBanner {
  label: string;
  color: string;
  bg: string;
  border: string;
  life: number;
  maxLife: number;
}

export interface ChainArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  jitterX: number;
  jitterY: number;
  life: number;
  maxLife: number;
}

export interface SlashFx {
  x: number;
  y: number;
  radius: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RingFx {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FlyingOrb {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  color: string;
  size: number;
  t: number;
  duration: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface AmbientLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface TileFeedback {
  bounce: number; // 0..1
  flash: number; // 0..1
  wetness: number; // 0..1 darkens freshly watered soil
  spawnPop: number; // 0..1 cascade pop-in when a new wave spawns
}

export interface BiomeVisualTheme {
  skyTop: string;
  skyBottom: string;
  mountain: string;
  hillFar: string;
  hillNear: string;
  mistColor: string;
  sunColor: string;
  sunGlow: string;
  lanternGlow: string;
  meadowA: string;
  meadowB: string;
  grassBlade: string;
  pathMain: string;
  pathEdge: string;
  flowerColors: [string, string, string];
  fallowDark: string;
  fallowMid: string;
  fallowTuft: string;
}

export interface ButterflyState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  baseY: number;
  phase: number;
  cooldown: number;
}
