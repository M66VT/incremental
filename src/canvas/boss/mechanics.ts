/** What the player must read during a fight: weak points, danger zones, morsels and guard. */
import {
  getNextInOrder,
  type BossFight,
  type DangerZone,
  type Guard,
  type Morsel,
  type WeakPoint,
} from '../../engine/bossFight';
import { ZONE_ACTIVE_SECONDS } from '../../engine/config/bossFights';
import { toScreen, type ArenaLayout } from './layout';

const TAU = Math.PI * 2;
const FONT = '"SF Pro Rounded", "Nunito", system-ui, sans-serif';

/** Outline of a zone, `grow` going from 0 to 1 while its warning fills up. */
function traceZone(
  ctx: CanvasRenderingContext2D,
  zone: DangerZone,
  layout: ArenaLayout,
  size: { width: number; height: number },
  grow: number,
): void {
  const { x, y } = toScreen(layout, zone);
  const reach = size.width + size.height;
  ctx.beginPath();
  if (zone.shape.kind === 'circle') {
    ctx.arc(x, y, zone.shape.radius * layout.unit * grow, 0, TAU);
  } else if (zone.shape.kind === 'ring') {
    const inner = zone.shape.radius * layout.unit;
    ctx.rect(-20, -20, size.width + 40, size.height + 40);
    const r = inner + (1 - grow) * layout.unit;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU, true);
  } else {
    const half = zone.shape.half * layout.unit * grow;
    const [cos, sin] = [Math.cos(zone.angle), Math.sin(zone.angle)];
    const corner = (along: number, across: number): [number, number] => [
      x + cos * along - sin * across,
      y + sin * along + cos * across,
    ];
    ctx.moveTo(...corner(-reach, -half));
    ctx.lineTo(...corner(reach, -half));
    ctx.lineTo(...corner(reach, half));
    ctx.lineTo(...corner(-reach, half));
    ctx.closePath();
  }
}

export function drawZones(
  ctx: CanvasRenderingContext2D,
  zones: readonly DangerZone[],
  layout: ArenaLayout,
  size: { width: number; height: number },
): void {
  for (const zone of zones) {
    ctx.save();
    if (zone.struck) {
      const fade = Math.max(0, 1 - (zone.age - zone.telegraph) / ZONE_ACTIVE_SECONDS);
      traceZone(ctx, zone, layout, size, 1);
      ctx.fillStyle = `rgba(255, 246, 214, ${0.85 * fade})`;
      ctx.fill('evenodd');
      ctx.strokeStyle = `rgba(255, 120, 60, ${fade})`;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const t = Math.min(1, zone.age / zone.telegraph);
    traceZone(ctx, zone, layout, size, 1);
    ctx.fillStyle = 'rgba(214, 32, 24, 0.26)';
    ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(60, 6, 6, 0.75)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = t > 0.65 ? '#ffe3d6' : '#ff5a3c';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    // The filling shows how long is left before the blow
    traceZone(ctx, zone, layout, size, t);
    ctx.fillStyle = `rgba(255, 58, 30, ${0.2 + t * 0.22})`;
    ctx.fill('evenodd');
    if (zone.shape.kind === 'ring') {
      const { x, y } = toScreen(layout, zone);
      ctx.strokeStyle = '#9dff9a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, zone.shape.radius * layout.unit - 4, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export type PointLook = 'open' | 'waiting' | 'decoy';

const LOOKS: Record<PointLook, { rim: string; fill: string; core: string; ring: string }> = {
  open: { rim: '#7a3d00', fill: '#ffc42e', core: '#fffbe0', ring: '#fff3a8' },
  waiting: { rim: '#2c3350', fill: '#7f8bb5', core: '#c9d2f0', ring: 'rgba(200, 212, 245, 0.35)' },
  decoy: { rim: '#2c0f3a', fill: '#7b3fa0', core: '#3a1650', ring: 'rgba(190, 120, 230, 0.55)' },
};

export function drawWeakPoint(
  ctx: CanvasRenderingContext2D,
  point: WeakPoint,
  look: PointLook,
  label: number | null,
  layout: ArenaLayout,
  elapsed: number,
  reduced: boolean,
): void {
  const { x, y } = toScreen(layout, point);
  const colors = LOOKS[look];
  const appear = Math.min(1, point.age / 0.16);
  const r = point.radius * layout.unit * 0.74 * (0.5 + appear * 0.5);
  const pulse = reduced || look !== 'open' ? 0.4 : (elapsed * 1.7) % 1;
  // Blinks when about to close
  const closing = point.life - point.age < 1 && Math.floor(point.age * 10) % 2 === 0;

  ctx.save();
  ctx.globalAlpha = appear * (closing ? 0.5 : 1);
  // Wide ring: stays visible around the thumb
  ctx.strokeStyle = colors.ring;
  ctx.lineWidth = look === 'open' ? 4 : 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r * (1.95 - pulse * 0.62), 0, TAU);
  ctx.stroke();

  ctx.fillStyle = colors.rim;
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = colors.fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.25, y - r * 0.45, r * 0.45, r * 0.25, -0.4, 0, TAU);
  ctx.fill();

  if (look === 'decoy') {
    ctx.strokeStyle = colors.core;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const k = r * 0.4;
    ctx.beginPath();
    ctx.moveTo(x - k, y - k);
    ctx.lineTo(x + k, y + k);
    ctx.moveTo(x + k, y - k);
    ctx.lineTo(x - k, y + k);
    ctx.stroke();
  } else if (label !== null) {
    ctx.font = `900 ${Math.round(r * 1.25)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.rim;
    ctx.strokeText(String(label), x, y + 1);
    ctx.fillStyle = colors.core;
    ctx.fillText(String(label), x, y + 1);
  } else {
    // Four-pointed gleam
    ctx.fillStyle = colors.core;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 - Math.PI / 2;
      const d = i % 2 === 0 ? r * 0.72 : r * 0.22;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.fill();
  }

  // Hits left, as segments around the point
  if (look === 'open' && !point.disguised) {
    ctx.lineWidth = 4;
    ctx.lineCap = 'butt';
    for (let i = 0; i < point.maxHits; i++) {
      const from = -Math.PI / 2 + (i * TAU) / point.maxHits + 0.1;
      ctx.strokeStyle = i < point.hits ? '#ff7a1f' : 'rgba(40, 14, 4, 0.55)';
      ctx.beginPath();
      ctx.arc(x, y, r + 7, from, from + TAU / point.maxHits - 0.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawWeakPoints(
  ctx: CanvasRenderingContext2D,
  fight: BossFight,
  layout: ArenaLayout,
  elapsed: number,
  reduced: boolean,
): void {
  const next = getNextInOrder(fight);
  for (const point of fight.weakPoints) {
    const look: PointLook =
      point.fake && !point.disguised ? 'decoy' : next && next !== point ? 'waiting' : 'open';
    drawWeakPoint(ctx, point, look, next ? point.order + 1 : null, layout, elapsed, reduced);
  }
}

/** Healing morsels, circled in green: to be caught before the mouth. */
export function drawMorsels(
  ctx: CanvasRenderingContext2D,
  morsels: readonly Morsel[],
  layout: ArenaLayout,
  elapsed: number,
): void {
  for (const morsel of morsels) {
    if (morsel.age < 0) continue;
    const { x, y } = toScreen(layout, morsel);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(90, 240, 120, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#8dff9e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.rotate(Math.sin(elapsed * 6 + morsel.id) * 0.25);
    // Plump heart in pixels
    ctx.fillStyle = '#0f4a22';
    ctx.fillRect(-13, -10, 26, 14);
    ctx.fillRect(-9, 4, 18, 5);
    ctx.fillRect(-5, 9, 10, 4);
    ctx.fillStyle = '#43d466';
    ctx.fillRect(-10, -8, 8, 10);
    ctx.fillRect(2, -8, 8, 10);
    ctx.fillRect(-10, -4, 20, 7);
    ctx.fillRect(-6, 3, 12, 4);
    ctx.fillRect(-2, 7, 4, 3);
    ctx.fillStyle = '#e2ffe4';
    ctx.fillRect(-8, -6, 4, 3);
    ctx.restore();
  }
}

/** Shield around the boss; its segments go out as the guard breaks. */
export function drawGuard(
  ctx: CanvasRenderingContext2D,
  guard: Guard,
  x: number,
  y: number,
  unit: number,
  elapsed: number,
): void {
  const r = unit * 0.6;
  ctx.save();
  const shell = ctx.createRadialGradient(x, y, r * 0.5, x, y, r);
  shell.addColorStop(0, 'rgba(150, 220, 255, 0.05)');
  shell.addColorStop(1, 'rgba(150, 220, 255, 0.4)');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  const step = TAU / guard.maxHits;
  const turn = elapsed * 0.35;
  for (let i = 0; i < guard.maxHits; i++) {
    const from = turn + i * step + 0.03;
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#14304a';
    ctx.beginPath();
    ctx.arc(x, y, r, from, from + step - 0.06);
    ctx.stroke();
    if (i >= guard.hits) continue;
    ctx.lineWidth = 7;
    ctx.strokeStyle = i % 2 ? '#8fd6ff' : '#c9eeff';
    ctx.stroke();
  }
  ctx.restore();
}

/** Stars turning above a dazed boss, or around a stunned thumb. */
export function drawDizzyStars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elapsed: number,
  color: string,
): void {
  for (let i = 0; i < 5; i++) {
    const a = elapsed * 4 + (i * TAU) / 5;
    const sx = Math.round(x + Math.cos(a) * radius);
    const sy = Math.round(y + Math.sin(a) * radius * 0.32);
    const s = Math.sin(a) > 0 ? 5 : 3.5;
    ctx.fillStyle = '#2a1408';
    ctx.fillRect(sx - s - 2, sy - 3, s * 2 + 4, 6);
    ctx.fillRect(sx - 3, sy - s - 2, 6, s * 2 + 4);
    ctx.fillStyle = color;
    ctx.fillRect(sx - s, sy - 1.5, s * 2, 3);
    ctx.fillRect(sx - 1.5, sy - s, 3, s * 2);
  }
}
