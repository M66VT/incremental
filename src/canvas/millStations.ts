/** Animated Mill stations, each drawn around its own center. */
import type { MillGoodId } from '../engine/types';
import { drawLightningPan, drawStarTeapot } from './millLastStations';
import { drawHauntedPot, drawJamBasin, drawMoonStill } from './millLateStations';

export const MILL_STAGE_HEIGHT = 82;
const FLOOR_Y = MILL_STAGE_HEIGHT - 14;
const CENTER_Y = 48;

export interface MillStationFrame {
  id: MillGoodId;
  running: boolean;
  progress: number; // 0..1
}

export interface MillStageFrame {
  stations: readonly MillStationFrame[];
  speed: number;
  clock: number;
  angle: number; // Millstone rotation
}

function drawMillstone(
  ctx: CanvasRenderingContext2D,
  mx: number,
  running: boolean,
  { clock, angle, speed }: MillStageFrame,
): void {
  const my = CENTER_Y;
  // Wooden grain hopper above millstone
  ctx.fillStyle = '#7d4a22';
  ctx.beginPath();
  ctx.moveTo(mx - 16, 8);
  ctx.lineTo(mx + 16, 8);
  ctx.lineTo(mx + 7, 22);
  ctx.lineTo(mx - 7, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#291408';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Golden wheat pile inside hopper
  ctx.fillStyle = '#f2be42';
  ctx.fillRect(mx - 12, 9, 24, 4);
  ctx.fillStyle = '#ffe894';
  ctx.fillRect(mx - 8, 9, 14, 2);

  // Falling wheat grains into millstone when grinding
  if (running) {
    for (let i = 0; i < 4; i++) {
      const phase = ((clock * 2.6 * speed + i * 0.25) % 1);
      const gy = Math.round(22 + phase * 12);
      const gx = mx + ((i % 2 === 0 ? -2 : 2) * (i < 2 ? 1 : 0));
      ctx.fillStyle = i % 2 === 0 ? '#ffe478' : '#e6a52e';
      ctx.fillRect(gx, gy, 2, 3);
    }
  }

  // Stone base pedestal
  ctx.fillStyle = '#5c534a';
  ctx.fillRect(mx - 24, my + 10, 48, 10);
  ctx.fillStyle = '#756b60';
  ctx.fillRect(mx - 22, my + 10, 44, 3);

  // Rotating carved millstone
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(angle);
  // Outer stone wheel
  ctx.fillStyle = '#9e9487';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b241d';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Inner bevel
  ctx.fillStyle = '#bfb5a6';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  // Carved stone grooves (4 spokes + diagonal notches)
  ctx.fillStyle = '#756b5e';
  ctx.fillRect(-13, -1.5, 26, 3);
  ctx.fillRect(-1.5, -13, 3, 26);
  // Hub iron bolt
  ctx.fillStyle = '#42362d';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = running ? '#ffe478' : '#8a7f73';
  ctx.fillRect(-1.5, -1.5, 3, 3);
  ctx.restore();

  // Flour chute + burlap sack on the right of the millstone
  ctx.fillStyle = '#8c5627';
  ctx.fillRect(mx + 14, my + 4, 16, 4);
  // Sack
  ctx.fillStyle = '#d9b578';
  ctx.fillRect(mx + 26, my + 6, 14, 14);
  ctx.fillStyle = '#f5dfb0';
  ctx.fillRect(mx + 28, my + 8, 10, 10);
  // Flour dust puffs bursting into sack when active
  if (running) {
    for (let i = 0; i < 5; i++) {
      const ph = ((clock * 2.2 * speed + i * 0.2) % 1);
      const fx = Math.round(mx + 24 + ph * 10);
      const fy = Math.round(my + 6 - Math.sin(ph * Math.PI) * 7 + (i % 2) * 2);
      ctx.fillStyle = i % 2 === 0 ? '#fff9e6' : '#f7e4b2';
      ctx.fillRect(fx, fy, 2, 2);
    }
  }
}

const BAKED = {
  bread: { crust: '#d98424', top: '#f7c552' },
  tart: { crust: '#c4762a', top: '#d9402b' },
  turnover: { crust: '#e09a3a', top: '#ffd98a' },
} as const;

function drawOven(
  ctx: CanvasRenderingContext2D,
  ox: number,
  running: boolean,
  progress: number,
  clock: number,
  baked: { crust: string; top: string },
): void {
  const oy = CENTER_Y;
  // Chimney stack
  ctx.fillStyle = '#695f56';
  ctx.fillRect(ox - 7, 4, 14, 16);
  ctx.fillStyle = '#85796e';
  ctx.fillRect(ox - 5, 4, 10, 14);

  // Rising chimney steam/smoke wisps when baking
  if (running) {
    for (let i = 0; i < 3; i++) {
      const ph = ((clock * 1.4 + i * 0.33) % 1);
      const sy = Math.round(6 - ph * 6);
      const sx = Math.round(ox - 2 + Math.sin(clock * 3 + i) * 3);
      ctx.fillStyle = 'rgba(255, 245, 220, 0.65)';
      ctx.fillRect(sx, Math.max(0, sy), 3, 2);
    }
  }

  // Stone oven dome
  ctx.fillStyle = '#756a60';
  ctx.beginPath();
  ctx.arc(ox, oy + 2, 24, Math.PI, 0);
  ctx.lineTo(ox + 24, oy + 20);
  ctx.lineTo(ox - 24, oy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#29211b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brick highlights on dome
  ctx.fillStyle = '#918579';
  ctx.fillRect(ox - 18, oy - 6, 8, 4);
  ctx.fillRect(ox + 6, oy - 8, 9, 4);
  ctx.fillRect(ox - 8, oy - 14, 10, 4);

  // Oven hearth opening
  ctx.fillStyle = running ? '#4a1808' : '#241712';
  ctx.beginPath();
  ctx.arc(ox, oy + 12, 11, Math.PI, 0);
  ctx.lineTo(ox + 11, oy + 19);
  ctx.lineTo(ox - 11, oy + 19);
  ctx.closePath();
  ctx.fill();

  // Animated fire glow & rising loaf or tart inside oven
  if (running) {
    const flicker = Math.sin(clock * 14) * 0.15 + 0.85;
    ctx.fillStyle = `rgba(255, 130, 30, ${0.42 * flicker})`;
    ctx.beginPath();
    ctx.arc(ox, oy + 13, 13, Math.PI, 0);
    ctx.fill();

    // Embers along bottom
    for (let i = -8; i <= 8; i += 4) {
      const hot = Math.sin(clock * 10 + i) > 0;
      ctx.fillStyle = hot ? '#ffe066' : '#f25c19';
      ctx.fillRect(ox + i, oy + 16, 3, 2);
    }

    // Loaf or tart puffing up with progress!
    const rise = Math.round(progress * 3);
    ctx.fillStyle = baked.crust;
    ctx.fillRect(ox - 7, oy + 11 - rise, 14, 5 + rise);
    ctx.fillStyle = baked.top;
    ctx.fillRect(ox - 5, oy + 10 - rise, 10, 3);
  } else {
    // Resting cold loaf silhouette / dim hearth
    ctx.fillStyle = '#523b2c';
    ctx.fillRect(ox - 5, oy + 13, 10, 4);
  }
}

/** Copper cauldron over a fire, filling up with red compote. */
function drawCauldron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  running: boolean,
  progress: number,
  clock: number,
): void {
  const cy = CENTER_Y;
  // Hanging chain
  ctx.fillStyle = '#1f1712';
  ctx.fillRect(cx - 1, 0, 2, cy - 16);
  ctx.fillRect(cx - 17, cy - 17, 34, 2);
  ctx.fillRect(cx - 18, cy - 17, 2, 10);
  ctx.fillRect(cx + 16, cy - 17, 2, 10);

  // Logs and flames
  ctx.fillStyle = '#5a3318';
  ctx.fillRect(cx - 14, cy + 16, 28, 4);
  if (running) {
    for (let i = -10; i <= 10; i += 5) {
      const h = 4 + Math.round((Math.sin(clock * 11 + i) + 1) * 2);
      ctx.fillStyle = '#f25c19';
      ctx.fillRect(cx + i - 2, cy + 17 - h, 4, h);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(cx + i - 1, cy + 18 - Math.ceil(h / 2), 2, Math.ceil(h / 2));
    }
  }

  // Copper bowl
  ctx.fillStyle = '#b5612c';
  ctx.beginPath();
  ctx.arc(cx, cy - 6, 18, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f1509';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#de8a4a';
  ctx.fillRect(cx - 12, cy - 2, 3, 7);
  ctx.fillStyle = '#8a4218';
  ctx.fillRect(cx - 20, cy - 9, 40, 4);

  // Compote surface, bubbling while it cooks
  const rise = running ? Math.round(progress * 3) : 0;
  ctx.fillStyle = running ? '#d9402b' : '#5e2318';
  ctx.fillRect(cx - 16, cy - 10 - rise, 32, 2 + rise);
  if (running) {
    for (let i = 0; i < 4; i++) {
      const ph = (clock * 1.6 + i * 0.25) % 1;
      ctx.fillStyle = i % 2 === 0 ? '#ff8a5c' : '#ffd0a0';
      ctx.fillRect(cx - 12 + i * 7, Math.round(cy - 11 - rise - ph * 9), 2, 2);
    }
  }
}

function drawStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  { id, running, progress }: MillStationFrame,
  frame: MillStageFrame,
): void {
  switch (id) {
    case 'flour':
      drawMillstone(ctx, x - 8, running, frame); // The sack sits on its right
      break;
    case 'compote':
      drawCauldron(ctx, x, running, progress, frame.clock);
      break;
    case 'jam':
      drawJamBasin(ctx, x, running, progress, frame.clock);
      break;
    case 'soup':
      drawHauntedPot(ctx, x, running, progress, frame.clock);
      break;
    case 'syrup':
      drawMoonStill(ctx, x, running, progress, frame.clock);
      break;
    case 'stew':
      drawLightningPan(ctx, x, running, progress, frame.clock);
      break;
    case 'tea':
      drawStarTeapot(ctx, x, running, progress, frame.clock);
      break;
    case 'bread':
    case 'tart':
    case 'turnover':
      drawOven(ctx, x, running, progress, frame.clock, BAKED[id]);
      break;
  }
}

/** Mill interior with one column per station. */
export function drawMillStage(
  ctx: CanvasRenderingContext2D,
  width: number,
  frame: MillStageFrame,
): void {
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(0, 0, width, MILL_STAGE_HEIGHT);
  ctx.fillStyle = '#362114';
  for (let y = 0; y < MILL_STAGE_HEIGHT; y += 14) ctx.fillRect(0, y, width, 12);
  ctx.fillStyle = '#4f463e';
  ctx.fillRect(0, FLOOR_Y, width, 14);
  ctx.fillStyle = '#63594f';
  ctx.fillRect(0, FLOOR_Y, width, 2);

  const column = width / frame.stations.length;
  frame.stations.forEach((station, i) => {
    const left = Math.round(i * column);
    if (i > 0) {
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(left - 1, 0, 2, FLOOR_Y);
    }
    drawStation(ctx, Math.round(left + column / 2), station, frame);
    ctx.fillStyle = station.running ? '#42b850' : '#6e5846';
    ctx.fillRect(left + 6, 6, 5, 5);
  });
}
