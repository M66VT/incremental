/** Pictures of a slow-motion lesson: where to look, the gesture to make, and a few words. */
import { getNextInOrder, getZoneLesson, isInZone, type BossFight, type DangerZone, type Point } from '../../engine/bossFight';
import { STUN_SECONDS, WEAK_POINT_MULTIPLIER } from '../../engine/config/bossFights';
import { formatDecimal } from '../../engine/format';
import type { BossLessonId } from '../../engine/types';
import { ARENA_TARGET_PX } from '../aim';
import type { HeldTool } from '../heldTool';
import { toScreen, type ArenaLayout } from './layout';

const TAU = Math.PI * 2;
const FONT = '"SF Pro Rounded", "Nunito", system-ui, sans-serif';
const HAND_LOOP_SECONDS = 1.1;

const CAPTIONS: Record<BossLessonId, (fight: BossFight) => string> = {
  weak: () => `Point doré : dégâts ×${WEAK_POINT_MULTIPLIER}`,
  rupture: () => 'Rupture ! Frappe sans t’arrêter',
  sway: () => 'Il se balance : suis le point',
  zone: () => 'Zone rouge : écarte-toi !',
  ring: () => 'Reste dans le cercle vert',
  sides: () => 'Change de côté !',
  stun: () => `Touché : pouce bloqué ${formatDecimal(STUN_SECONDS, 1)} s`,
  decoy: () => 'Violet : un leurre, évite-le',
  disguise: () => 'Suis le vrai point des yeux',
  morsel: () => 'Attrape les cœurs verts',
  heal: () => 'Cœur avalé : le Boss se soigne',
  guard: () => 'Garde : frappe pour la briser',
  hop: () => 'Il saute : suis-le',
  orbit: () => 'Le point tourne : suis-le',
  order: ({ weakPoints }) => `Dans l’ordre : ${weakPoints.length > 3 ? '1, 2, 3, 4' : '1, 2, 3'}`,
};

export interface LessonView {
  focus: Point; // In boss widths, like all that follows
  zoom: number;
  /** Lit circle; the rest darkens. 0: everything stays lit. */
  spot: number;
  /** Gesture shown by the hand. The same place twice: strike there. */
  hand?: { from: Point; to: Point };
}

const ESCAPES: readonly Point[] = [0, 0.3, 0.45, 0.6, 0.75].flatMap((far) =>
  Array.from({ length: far === 0 ? 1 : 12 }, (_, i) => ({
    x: Math.cos((i * TAU) / 12) * far,
    y: Math.sin((i * TAU) / 12) * far,
  })),
);

/** Closest place out of every zone about to fall. */
export function getEscape(zones: readonly DangerZone[], from: Point): Point {
  const falling = zones.filter((z) => !z.struck);
  const safe = ESCAPES.filter((p) => falling.every((z) => !isInZone(z, p)));
  const distance = (p: Point) => Math.hypot(p.x - from.x, p.y - from.y);
  return safe.reduce((best, p) => (distance(p) < distance(best) ? p : best), safe[0] ?? from);
}

export function getLessonView(lesson: BossLessonId, fight: BossFight, thumb: Point): LessonView {
  const { body } = fight;
  const strikeAt = (at: Point) => ({ from: at, to: at });
  switch (lesson) {
    case 'zone':
    case 'ring':
    case 'sides': {
      const zone = fight.zones.find((z) => !z.struck && getZoneLesson(z) === lesson);
      if (!zone) return { focus: body, zoom: 1.1, spot: 0 };
      // From the middle of the danger, or from the thumb when it is already in it
      const outside = { x: body.x + 0.65, y: body.y };
      const from = isInZone(zone, thumb) ? thumb : lesson === 'ring' ? outside : { x: zone.x, y: zone.y };
      return { focus: body, zoom: 1.12, spot: 0, hand: { from, to: getEscape(fight.zones, from) } };
    }
    case 'stun':
      return { focus: thumb, zoom: 1.45, spot: 0.42 };
    case 'heal':
      return { focus: { x: body.x, y: body.y - 0.2 }, zoom: 1.35, spot: 0.7 };
    case 'rupture':
      return { focus: body, zoom: 1.25, spot: 0.85, hand: strikeAt(body) };
    case 'guard':
      return { focus: body, zoom: 1.2, spot: 0.8, hand: strikeAt(body) };
    case 'morsel': {
      const morsel = fight.morsels.find((m) => m.age > 0);
      if (!morsel) return { focus: body, zoom: 1.1, spot: 0 };
      return { focus: morsel, zoom: 1.2, spot: 0.36, hand: strikeAt(morsel) };
    }
    case 'disguise':
      return { focus: body, zoom: 1.3, spot: 0.75 };
    default: {
      const target = getNextInOrder(fight) ?? fight.weakPoints.find((p) => !p.fake);
      if (!target) return { focus: body, zoom: 1.15, spot: 0.8 };
      const closeUp = lesson === 'weak';
      return {
        focus: closeUp ? target : body,
        zoom: closeUp ? 1.5 : 1.3,
        spot: closeUp ? 0.4 : 0.8,
        hand: strikeAt(target),
      };
    }
  }
}

/** Night around what must be looked at. Drawn inside the camera. */
export function drawSpotlight(
  ctx: CanvasRenderingContext2D,
  view: LessonView,
  layout: ArenaLayout,
  size: { width: number; height: number },
  strength: number,
): void {
  if (view.spot <= 0) return;
  const { x, y } = toScreen(layout, view.focus);
  const r = view.spot * layout.unit;
  const night = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.35);
  night.addColorStop(0, 'rgba(14, 6, 20, 0)');
  night.addColorStop(1, `rgba(14, 6, 20, ${0.68 * strength})`);
  ctx.fillStyle = night;
  ctx.fillRect(-20, -20, size.width + 40, size.height + 40);
}

/** Pixels of a pointing hand; its fingertip is the top left of the drawing. */
const HAND = [
  '.##.......',
  '#oo#......',
  '#oo#......',
  '#oo###....',
  '#oo#oo##..',
  '#oo#oo#o#.',
  '#oooooooo#',
  '#oooooooo#',
  '.#ooooooo#',
  '..#ooooo#.',
  '..#######.',
];
const HAND_PIXEL = 4;

/** The hand strikes in place, or slides from danger to safety. Drawn inside the camera. */
export function drawLessonHand(
  ctx: CanvasRenderingContext2D,
  view: LessonView,
  layout: ArenaLayout,
  age: number,
  reduced: boolean,
  lift: number, // How far above the thumb the blade strikes, 0 with a mouse
  tool: HeldTool,
): void {
  if (!view.hand) return;
  const from = toScreen(layout, view.hand.from);
  const to = toScreen(layout, view.hand.to);
  const slides = Math.hypot(to.x - from.x, to.y - from.y) > 4;
  const t = reduced ? 1 : (age % HAND_LOOP_SECONDS) / HAND_LOOP_SECONDS;
  const move = slides ? Math.min(1, t / 0.65) : 1;
  const ease = move * move * (3 - 2 * move);
  const tap = slides || reduced ? 0 : Math.abs(Math.sin(age * 9)) * 12;
  const x = from.x + (to.x - from.x) * ease;
  const y = from.y + (to.y - from.y) * ease;

  ctx.save();
  if (slides) {
    ctx.strokeStyle = '#9dff9a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([2, 11]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(to.x, to.y, 17, 0, TAU);
    ctx.stroke();
  }
  // On a touch screen the thumb stays below, and the blade does the pointing
  if (lift > 0) tool.draw(ctx, { x, y }, 'scythe', ARENA_TARGET_PX, tap / 12);
  ctx.translate(Math.round(x - HAND_PIXEL * 2 + tap * 0.5), Math.round(y + lift + tap));
  HAND.forEach((row, j) => {
    [...row].forEach((pixel, i) => {
      if (pixel === '.') return;
      ctx.fillStyle = pixel === '#' ? '#2a1408' : '#fff3dc';
      ctx.fillRect(i * HAND_PIXEL, j * HAND_PIXEL, HAND_PIXEL, HAND_PIXEL);
    });
  });
  ctx.restore();
}

/** One short line under the bars, outside the camera. */
export function drawLessonCaption(
  ctx: CanvasRenderingContext2D,
  lesson: BossLessonId,
  fight: BossFight,
  width: number,
  strength: number,
): void {
  const text = CAPTIONS[lesson](fight);
  const h = 38;
  const y = 88;
  ctx.save();
  ctx.globalAlpha = strength;
  let size = 17;
  ctx.font = `900 ${size}px ${FONT}`;
  while (size > 12 && ctx.measureText(text).width > width - 56) {
    size -= 1;
    ctx.font = `900 ${size}px ${FONT}`;
  }
  const w = Math.min(width - 20, ctx.measureText(text).width + 32);
  const x = Math.round((width - w) / 2);
  ctx.fillStyle = '#261208';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#ffe79e';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff8dc';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#4a2208';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, y + h / 2 + 2);
  ctx.restore();
}
