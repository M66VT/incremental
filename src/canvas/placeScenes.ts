/** Small animated pixel-art scenes shown at the top of the menu screens. */
export const SCENE_W = 240;
export const SCENE_H = 56;

export type ScenePlace = 'bench' | 'shop' | 'hive' | 'prestige' | 'barn' | 'plan';

export interface SceneFrame {
  /** Seconds since the scene opened. */
  clock: number;
  /** How busy the place is: bees at work, Amber or Pearls waiting, plots opened or gilded. */
  activity: number;
}

type Ctx = CanvasRenderingContext2D;
type SceneDrawer = (ctx: Ctx, frame: SceneFrame) => void;

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Filled ellipse made of whole-pixel rows, to stay on the pixel grid. */
function blob(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.01)));
    if (half > 0) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1);
  }
}

/** Soft light made of stacked translucent blobs. */
function glow(ctx: Ctx, cx: number, cy: number, r: number, rgb: string, strength: number): void {
  for (let i = 3; i >= 1; i--) {
    blob(ctx, cx, cy, Math.round((r * i) / 3), Math.round((r * i) / 3), `rgba(${rgb}, ${strength})`);
  }
}

function drawBench(ctx: Ctx, { clock }: SceneFrame): void {
  for (let y = 0; y < 42; y += 10) {
    rect(ctx, 0, y, SCENE_W, 9, (y / 10) % 2 === 0 ? '#6b4426' : '#654023');
    rect(ctx, 0, y + 9, SCENE_W, 1, '#4b2e18');
  }
  rect(ctx, 0, 46, SCENE_W, 10, '#3b2413');

  // Window on the field, with light falling across the room
  rect(ctx, 14, 6, 38, 28, '#3b2413');
  rect(ctx, 16, 8, 34, 24, '#8fcbe0');
  rect(ctx, 16, 22, 34, 10, '#7fae48');
  for (let x = 18; x < 50; x += 5) {
    const sway = Math.round(Math.sin(clock * 1.6 + x));
    rect(ctx, x + sway, 18, 2, 5, '#f0c040');
    rect(ctx, x, 22, 1, 6, '#b98a2a');
  }
  rect(ctx, 32, 8, 2, 24, '#3b2413');
  ctx.fillStyle = 'rgba(255, 226, 150, 0.12)';
  ctx.beginPath();
  ctx.moveTo(52, 8);
  ctx.lineTo(120, 46);
  ctx.lineTo(64, 46);
  ctx.closePath();
  ctx.fill();

  // Tools hung on the wall
  rect(ctx, 176, 8, 50, 2, '#3b2413');
  rect(ctx, 183, 10, 2, 22, '#b87a42');
  rect(ctx, 185, 11, 12, 3, '#d5e2ea');
  rect(ctx, 194, 14, 4, 3, '#a9bcc8');
  rect(ctx, 208, 10, 2, 16, '#b87a42');
  rect(ctx, 204, 24, 10, 6, '#8c9aa3');
  rect(ctx, 204, 24, 10, 2, '#c3d0d8');

  // Workbench
  rect(ctx, 78, 34, 90, 5, '#c08648');
  rect(ctx, 78, 34, 90, 1, '#e6b272');
  rect(ctx, 78, 39, 90, 2, '#7c4e26');
  rect(ctx, 84, 41, 5, 10, '#8f5a2c');
  rect(ctx, 157, 41, 5, 10, '#8f5a2c');

  // Turning whetstone with the blade resting on it
  blob(ctx, 122, 27, 9, 9, '#6f767b');
  blob(ctx, 122, 27, 7, 7, '#a3abb0');
  const a = clock * 5;
  rect(ctx, 121 + Math.cos(a) * 4, 26 + Math.sin(a) * 4, 2, 2, '#6f767b');
  rect(ctx, 121 - Math.cos(a) * 4, 26 - Math.sin(a) * 4, 2, 2, '#6f767b');
  rect(ctx, 121, 26, 2, 2, '#3f454a');
  rect(ctx, 96, 16, 28, 2, '#eef7fc');
  rect(ctx, 92, 18, 26, 2, '#a9bcc8');
  for (let i = 0; i < 6; i++) {
    const t = (clock * 1.9 + i / 6) % 1;
    const x = 126 + t * (14 + (i % 3) * 7);
    const y = 18 - Math.sin(t * Math.PI) * (5 + (i % 2) * 4) + t * 12;
    if (t < 0.85) rect(ctx, x, y, t < 0.4 ? 2 : 1, 1, t < 0.4 ? '#fff3b0' : '#ff9a2e');
  }
}

function drawShop(ctx: Ctx, { clock, activity }: SceneFrame): void {
  rect(ctx, 0, 0, SCENE_W, SCENE_H, '#123f56');
  rect(ctx, 0, 30, SCENE_W, 26, '#0f3448');
  for (let i = 0; i < 18; i++) {
    const on = Math.sin(clock * 1.5 + i * 2.1) > -0.2;
    rect(ctx, (i * 53) % SCENE_W, 14 + ((i * 17) % 22), 1, 1, on ? '#bdf3ff' : '#2f6f8a');
  }

  // Stall: posts, shelf, counter and striped canopy
  rect(ctx, 44, 10, 4, 40, '#5e3a1e');
  rect(ctx, 192, 10, 4, 40, '#5e3a1e');
  rect(ctx, 48, 14, 144, 28, '#0b2a3b');
  rect(ctx, 38, 41, 164, 5, '#c08648');
  rect(ctx, 38, 41, 164, 1, '#e6b272');
  rect(ctx, 42, 46, 156, 10, '#7c4e26');
  for (let x = 36; x < 204; x += 12) {
    const color = ((x - 36) / 12) % 2 === 0 ? '#2fb4d8' : '#eafcff';
    rect(ctx, x, 3, 12, 10, color);
    rect(ctx, x + 2, 13, 8, 2, color);
  }
  rect(ctx, 36, 2, 168, 2, '#0b2a3b');

  // Dew bottles, brighter while Pearls are waiting
  for (let i = 0; i < 7; i++) {
    const x = 58 + i * 20;
    const level = 6 + ((i * 5) % 7);
    rect(ctx, x + 3, 22, 4, 4, '#c69450');
    rect(ctx, x, 26, 10, 15, '#2a6d88');
    rect(ctx, x + 1, 40 - level, 8, level, i % 3 === 1 ? '#8ef0ff' : '#35c1e6');
    rect(ctx, x + 2, 28, 1, 9, '#d9fbff');
    const bubble = (clock * 0.7 + i * 0.31) % 1;
    rect(ctx, x + 5, 39 - bubble * level, 1, 1, '#ffffff');
  }
  if (activity > 0) glow(ctx, 120, 32, 26, '120, 236, 255', 0.07 + 0.03 * Math.sin(clock * 3));
}

function drawHive(ctx: Ctx, { clock, activity }: SceneFrame): void {
  rect(ctx, 0, 0, SCENE_W, SCENE_H, '#f0b440');
  for (let row = 0; row < 6; row++) {
    for (let col = -1; col < 16; col++) {
      const x = col * 16 + (row % 2) * 8;
      const y = row * 9 - 3;
      rect(ctx, x + 3, y, 10, 1, '#dc9a2b');
      rect(ctx, x + 1, y + 1, 2, 7, '#dc9a2b');
      if ((row * 5 + col * 3) % 7 === 0) rect(ctx, x + 4, y + 2, 9, 6, '#e6a432');
    }
  }
  // Straw skeps
  for (const [x, s] of [
    [70, 1],
    [170, 0],
  ] as const) {
    blob(ctx, x, 34, 17 + s, 16, '#8a5414');
    blob(ctx, x, 33, 15 + s, 14, '#d18a26');
    for (let y = 24; y < 46; y += 5) rect(ctx, x - 14, y, 28, 1, '#a5671a');
    blob(ctx, x, 41, 4, 4, '#3b2208');
  }

  rect(ctx, 0, 47, SCENE_W, 9, '#7a9a34');
  rect(ctx, 0, 47, SCENE_W, 2, '#9dbd48');
  for (let i = 0; i < 14; i++) {
    const x = 6 + i * 17;
    rect(ctx, x + 1, 44, 1, 6, '#557522');
    rect(ctx, x, 42, 3, 3, ['#f7f1ff', '#ff8f6b', '#c79bff'][i % 3]);
  }

  // Resting bees stay home: only deployed ones fly
  const bees = Math.min(6, activity * 3);
  for (let i = 0; i < bees; i++) {
    const t = clock * (0.7 + i * 0.09) + i * 2.1;
    const x = 120 + Math.sin(t) * (54 + i * 7);
    const y = 20 + Math.sin(t * 2.3) * 10;
    const flap = Math.sin(clock * 40 + i) > 0 ? 1 : 0;
    rect(ctx, x + 1, y - 2 - flap, 3, 2, '#fffbe8');
    rect(ctx, x, y, 6, 4, '#ffd23e');
    rect(ctx, x + 2, y, 1, 4, '#2b1a08');
    rect(ctx, x + 4, y, 1, 4, '#2b1a08');
  }
}

function drawPrestige(ctx: Ctx, { clock, activity }: SceneFrame): void {
  rect(ctx, 0, 0, SCENE_W, SCENE_H, '#2c1420');
  for (let i = 0; i < 12; i++) {
    const h = 8 + ((i * 7) % 14);
    rect(ctx, i * 21, 0, 13, h, '#3d1d29');
    rect(ctx, i * 21 + 3, h, 6, 4, '#3d1d29');
  }
  rect(ctx, 0, 46, SCENE_W, 10, '#4a2430');
  rect(ctx, 0, 46, SCENE_W, 1, '#6b3541');

  const ready = activity > 0;
  const pulse = 0.5 + 0.5 * Math.sin(clock * 2);
  glow(ctx, 120, 26, ready ? 40 : 24, '255, 160, 40', (ready ? 0.1 : 0.05) + 0.04 * pulse);

  // Side crystals
  for (const [x, h] of [
    [28, 16],
    [44, 10],
    [186, 11],
    [204, 18],
    [220, 9],
  ] as const) {
    rect(ctx, x, 47 - h, 6, h, '#a8520c');
    rect(ctx, x + 1, 45 - h, 3, h, '#e08a1c');
    rect(ctx, x + 1, 46 - h, 1, h - 3, '#ffd676');
  }

  // Altar with the great amber floating above it
  rect(ctx, 98, 42, 44, 5, '#8d7a76');
  rect(ctx, 98, 42, 44, 1, '#b8a49d');
  rect(ctx, 104, 47, 32, 9, '#6d5b5a');
  const y = 23 + Math.round(Math.sin(clock * 1.4) * 2);
  blob(ctx, 120, y, 11, 15, '#6b2c05');
  blob(ctx, 120, y, 9, 13, '#d67413');
  blob(ctx, 119, y - 1, 7, 10, '#f5a623');
  blob(ctx, 117, y - 3, 3, 5, '#ffe88a');
  rect(ctx, 115, y - 6, 2, 2, '#ffffff');

  // Motes rise faster when Amber is waiting
  const motes = ready ? 16 : 6;
  for (let i = 0; i < motes; i++) {
    const t = (clock * (ready ? 0.45 : 0.2) + i * 0.137) % 1;
    const x = 120 + Math.sin(i * 2.4 + t * 3) * (18 + (i % 5) * 13);
    ctx.globalAlpha = 1 - t;
    rect(ctx, x, 48 - t * 44, 2, 2, i % 3 === 0 ? '#fff0b0' : '#ffab2e');
    ctx.globalAlpha = 1;
  }
}

function drawBarn(ctx: Ctx, { clock, activity }: SceneFrame): void {
  // Evening sky, hills, then the yard
  rect(ctx, 0, 0, SCENE_W, 20, '#f0b06a');
  rect(ctx, 0, 0, SCENE_W, 9, '#e08a58');
  blob(ctx, 40, 34, 60, 16, '#8fa04a');
  blob(ctx, 205, 36, 60, 18, '#7f9340');
  rect(ctx, 0, 40, SCENE_W, 16, '#8c6234');
  rect(ctx, 0, 40, SCENE_W, 2, '#6f8f36');

  // Red barn with its open doors
  for (let i = 0; i < 8; i++) rect(ctx, 88 - i, 8 + i, 64 + i * 2, 1, '#5b4a48');
  for (let i = 0; i < 6; i++) rect(ctx, 100 - i * 2, 2 + i, 40 + i * 4, 1, '#75625f');
  rect(ctx, 84, 16, 72, 32, '#a8341f');
  for (let x = 88; x < 156; x += 8) rect(ctx, x, 16, 1, 32, '#8a2817');
  rect(ctx, 104, 24, 32, 24, '#fff0d2');
  rect(ctx, 106, 26, 28, 22, '#3b1a10');
  glow(ctx, 120, 32, 9, '255, 205, 110', 0.16);
  rect(ctx, 114, 11, 12, 5, '#3b1a10');
  rect(ctx, 114, 14, 12, 2, '#ffd35a');

  // Lantern swaying over the door
  const sway = Math.round(Math.sin(clock * 1.8) * 1.5);
  rect(ctx, 119 + sway, 26, 2, 3, '#5b4a48');
  rect(ctx, 118 + sway, 29, 4, 4, '#ffe27a');

  // One sack of grain more for every plot opened
  for (let i = 0; i < Math.min(25, activity); i++) {
    const right = i % 2 === 1;
    const rank = Math.floor(i / 2);
    const row = Math.floor(rank / 6);
    const x = right ? 162 + (rank % 6) * 11 + row * 5 : 68 - (rank % 6) * 11 - row * 5;
    const y = 43 - row * 8;
    rect(ctx, x, y, 9, 9, '#b98a4e');
    rect(ctx, x + 1, y, 6, 7, '#dcb273');
    rect(ctx, x + 2, y - 1, 5, 1, '#f7dc92');
    rect(ctx, x + 3, y + 3, 3, 2, '#a8662a');
  }
}

/** Tiles of the map that turn to gold, in the order they are chosen. */
const GILDED_TILES: readonly (readonly [number, number])[] = [
  [3, 1],
  [5, 2],
  [2, 2],
  [6, 0],
  [1, 0],
  [4, 0],
  [7, 1],
  [0, 1],
  [4, 2],
];

function drawPlan(ctx: Ctx, { clock, activity }: SceneFrame): void {
  // Table of the surveyor
  for (let y = 0; y < SCENE_H; y += 10) {
    rect(ctx, 0, y, SCENE_W, 9, (y / 10) % 2 === 0 ? '#4a5423' : '#434c1f');
    rect(ctx, 0, y + 9, SCENE_W, 1, '#30371a');
  }

  // Parchment with curled ends
  rect(ctx, 34, 5, 172, 48, '#2a2f14');
  rect(ctx, 34, 3, 172, 47, '#e8d3a0');
  rect(ctx, 34, 3, 172, 1, '#fff2cc');
  rect(ctx, 34, 48, 172, 2, '#bd9d62');
  for (const x of [28, 204]) {
    rect(ctx, x, 1, 8, 52, '#a98850');
    rect(ctx, x + 1, 1, 4, 52, '#f2e0b4');
    rect(ctx, x + 1, 1, 6, 1, '#fff2cc');
  }

  // River and trees around the field
  for (let y = 4; y < 48; y++) rect(ctx, 188 + Math.sin(y * 0.24) * 4, y, 6, 1, '#7fc0d6');
  for (const [x, y] of [
    [44, 11],
    [50, 20],
    [43, 30],
    [51, 40],
    [178, 12],
    [176, 40],
  ] as const) {
    blob(ctx, x, y, 4, 3, '#6b8f3a');
    blob(ctx, x - 1, y - 1, 2, 1, '#9dbd48');
    rect(ctx, x, y + 3, 1, 2, '#7a5230');
  }

  // Plots seen from above, gilded one after the other
  rect(ctx, 60, 6, 108, 41, '#7f9e40');
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      const x = 63 + col * 13;
      const y = 8 + row * 13;
      const rank = GILDED_TILES.findIndex(([c, r]) => c === col && r === row);
      const gilded = rank >= 0 && rank < activity;
      rect(ctx, x, y, 11, 11, gilded ? '#b8741a' : '#6e4021');
      rect(ctx, x + 1, y + 1, 9, 9, gilded ? '#f2b83a' : '#8c5832');
      for (const line of [3, 6]) rect(ctx, x + 2, y + line, 7, 1, gilded ? '#fff0a8' : '#5e3418');
      if (gilded && Math.floor(clock * 2.2 + rank * 1.7) % 4 === 0) {
        rect(ctx, x + 5, y + 2, 1, 7, '#ffffff');
        rect(ctx, x + 2, y + 5, 7, 1, '#ffffff');
      }
    }
  }

  // Cloud shadow drifting over the map
  const cloudX = ((clock * 9) % 150) + 44;
  ctx.globalAlpha = 0.14;
  blob(ctx, cloudX, 26, 15, 6, '#2a2f14');
  blob(ctx, cloudX + 8, 22, 9, 5, '#2a2f14');
  ctx.globalAlpha = 1;

  // Compass, its needle hesitating around north
  blob(ctx, 15, 27, 11, 11, '#7a4a12');
  blob(ctx, 15, 27, 9, 9, '#e0a93c');
  blob(ctx, 15, 27, 7, 7, '#fff6dc');
  const lean = Math.sin(clock * 1.3) * 0.3 + Math.sin(clock * 3.1) * 0.12;
  for (let i = 1; i <= 6; i++) {
    rect(ctx, 14.5 + Math.sin(lean) * i, 26.5 - Math.cos(lean) * i, 1, 1, '#c9302c');
    rect(ctx, 14.5 - Math.sin(lean) * i, 26.5 + Math.cos(lean) * i, 1, 1, '#4a5a78');
  }
  rect(ctx, 14, 26, 2, 2, '#3b2413');

  // Pencil and pot of gold paint
  for (let i = 0; i < 20; i++) rect(ctx, 217 + i * 0.5, 34 - i, 3, 1, i < 3 ? '#3b2413' : i > 17 ? '#d9777c' : '#e0a93c');
  rect(ctx, 217, 39, 16, 13, '#6d5b5a');
  rect(ctx, 218, 40, 14, 11, '#a99a92');
  rect(ctx, 215, 37, 20, 4, '#6d5b5a');
  rect(ctx, 217, 37, 16, 3, '#ffcf3d');
  rect(ctx, 219, 37, 8, 1, '#fff3b0');
  rect(ctx, 228, 40, 3, 6, '#ffcf3d'); // Drip
}

export const PLACE_SCENES: Record<ScenePlace, SceneDrawer> = {
  bench: drawBench,
  shop: drawShop,
  hive: drawHive,
  prestige: drawPrestige,
  barn: drawBarn,
  plan: drawPlan,
};
