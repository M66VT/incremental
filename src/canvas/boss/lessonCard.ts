/** Tutorial card of a boss lesson: the thing itself, its name, and what to do about it. */
import type { BossFight, DangerZone, WeakPoint } from '../../engine/bossFight';
import { BOSS_LESSONS, LESSON_PRAISE_SECONDS } from '../../engine/config';
import { STUN_SECONDS, WEAK_POINT_MULTIPLIER } from '../../engine/config/bossFights';
import { formatDecimal } from '../../engine/format';
import type { BossLessonId } from '../../engine/types';
import { drawDizzyStars, drawGuard, drawMorsels, drawWeakPoint, drawZones, type PointLook } from './mechanics';

const FONT = '"SF Pro Rounded", "Nunito", system-ui, sans-serif';
const TOP = 88; // Under the bars
const HEIGHT = 92;
const HINT_HEIGHT = 40;
const ICON = 68;

/** One colour per kind of answer: strike, flee, protect yourself, beware. */
const TONES = { strike: '#ffd23e', danger: '#ff6a4d', safe: '#7df08c', trick: '#d694ff', shield: '#8fd6ff' } as const;

interface LessonText {
  tone: keyof typeof TONES;
  title: string;
  how: (fight: BossFight) => string;
}

const TEXTS: Record<BossLessonId, LessonText> = {
  weak: { tone: 'strike', title: 'Point faible', how: () => `Frappe le point doré : dégâts ×${WEAK_POINT_MULTIPLIER}` },
  rupture: { tone: 'strike', title: 'Rupture !', how: () => 'Le Boss est sonné : frappe sans t’arrêter' },
  zone: { tone: 'danger', title: 'Danger !', how: () => 'Sors vite de la zone rouge' },
  ring: { tone: 'safe', title: 'À l’abri !', how: () => 'Reste dans le cercle vert' },
  sides: { tone: 'danger', title: 'Change de côté !', how: () => 'Tout le côté rouge va être frappé' },
  stun: { tone: 'danger', title: 'Touché !', how: () => `Ton pouce est bloqué ${formatDecimal(STUN_SECONDS, 1)} s` },
  decoy: { tone: 'trick', title: 'Leurre', how: () => 'Évite le violet, frappe le doré' },
  disguise: { tone: 'trick', title: 'Déguisement', how: () => 'Suis des yeux le vrai point' },
  morsel: { tone: 'safe', title: 'Cœurs verts', how: () => 'Attrape-les avant que le Boss les mange' },
  heal: { tone: 'danger', title: 'Il se soigne !', how: () => 'Un cœur t’a échappé' },
  guard: { tone: 'shield', title: 'Garde', how: () => 'Frappe le bouclier pour le briser' },
  order: {
    tone: 'strike',
    title: 'Dans l’ordre',
    how: ({ weakPoints }) => `Frappe ${weakPoints.length > 3 ? '1, 2, 3, puis 4' : '1, 2, puis 3'}`,
  },
  sway: { tone: 'strike', title: 'Il se balance : suis le point', how: () => '' },
  hop: { tone: 'strike', title: 'Il saute : suis-le', how: () => '' },
  orbit: { tone: 'strike', title: 'Le point tourne : suis-le', how: () => '' },
};

const POINT: WeakPoint = {
  id: 0,
  x: 0,
  y: 0,
  home: { x: 0, y: 0 },
  origin: { x: 0, y: 0 },
  radius: 0.3,
  hits: 5,
  maxHits: 5,
  age: 1,
  life: 9,
  order: 0,
  fake: false,
  disguised: false,
};
const ZONE: DangerZone = {
  id: 0,
  x: 0,
  y: 0,
  angle: 0,
  shape: { kind: 'band', half: 0.24, direction: 'row' },
  age: 0.6,
  telegraph: 1,
  struck: false,
};

/** Drawn by the arena itself: the card shows exactly what is on screen. */
function drawIcon(ctx: CanvasRenderingContext2D, lesson: BossLessonId, age: number): void {
  const middle = ICON / 2;
  const layout = { cx: middle, cy: middle, unit: 80 };
  const area = { width: ICON, height: ICON };
  const point = (look: PointLook, x = 0, unit = 62, label: number | null = null) =>
    drawWeakPoint(ctx, { ...POINT, x: x / unit }, look, label, { ...layout, unit }, age, false);
  switch (lesson) {
    case 'zone':
      return drawZones(ctx, [ZONE], layout, area);
    case 'sides':
      return drawZones(ctx, [{ ...ZONE, x: -0.5, angle: Math.PI / 2, shape: { kind: 'band', half: 0.5, direction: 'column' } }], layout, area);
    case 'ring':
      return drawZones(ctx, [{ ...ZONE, shape: { kind: 'ring', radius: 0.26 } }], layout, area);
    case 'rupture':
    case 'stun':
      return drawDizzyStars(ctx, middle, middle, 20, age, lesson === 'stun' ? '#ff9b7d' : '#ffe14d');
    case 'morsel':
    case 'heal':
      return drawMorsels(ctx, [{ id: 0, x: 0, y: 0, origin: { x: 0, y: 0 }, age: 1 }], layout, age);
    case 'guard':
      return drawGuard(ctx, { hits: 6, maxHits: 8 }, middle, middle, 40, age);
    case 'decoy':
    case 'disguise':
      point('decoy', 17, 34);
      return point('open', -17, 34);
    case 'order':
      point('waiting', 17, 34, 2);
      return point('open', -16, 34, 1);
    default:
      return point('open');
  }
}

/** Springs open, a little too wide, then settles. */
function getPop(age: number, reduced: boolean): number {
  const t = reduced ? 1 : Math.min(1, age / 0.28);
  return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
}

/** Dark panel with a coloured frame, centred on the origin. */
function drawPanel(ctx: CanvasRenderingContext2D, w: number, h: number, color: string): void {
  const [x, y] = [-w / 2, -h / 2];
  ctx.fillStyle = 'rgba(10, 4, 14, 0.55)';
  ctx.fillRect(x + 4, y + 7, w, h);
  ctx.fillStyle = '#14080c';
  ctx.fillRect(x - 3, y, w + 6, h);
  ctx.fillRect(x, y - 3, w, h + 6);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#2a1420';
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
}

/** Shrinks the text until it fits. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, room: number, size: number): void {
  let fitted = size;
  do ctx.font = `900 ${fitted}px ${FONT}`;
  while (ctx.measureText(text).width > room && --fitted > 11);
  ctx.fillText(text, x, y);
}

/** On two lines when one is not enough. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, room: number): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(longer).width <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

export interface LessonCard {
  id: BossLessonId;
  age: number;
  strength: number;
  fight: BossFight;
  width: number;
  reduced: boolean;
}

export function drawLessonCard(ctx: CanvasRenderingContext2D, card: LessonCard): void {
  const { id, age, fight, width, reduced } = card;
  const { tone, title, how } = TEXTS[id];
  const color = TONES[tone];
  const hint = BOSS_LESSONS[id].hint === true;
  const h = hint ? HINT_HEIGHT : HEIGHT;
  const w = Math.min(width - 24, hint ? 290 : 356);
  const pop = getPop(age, reduced);

  ctx.save();
  ctx.globalAlpha = card.strength;
  ctx.translate(width / 2, TOP + h / 2);
  ctx.scale(pop, pop);
  drawPanel(ctx, w, h, color);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (hint) {
    ctx.textAlign = 'center';
    fitText(ctx, title, 0, 1, w - 24, 17);
    ctx.restore();
    return;
  }

  // The thing to recognise, in its own window
  const iconX = -w / 2 + 12;
  ctx.fillStyle = '#4d6b34';
  ctx.fillRect(iconX, -ICON / 2, ICON, ICON);
  ctx.save();
  ctx.beginPath();
  ctx.rect(iconX, -ICON / 2, ICON, ICON);
  ctx.clip();
  ctx.translate(iconX, -ICON / 2);
  drawIcon(ctx, id, reduced ? 0 : age);
  ctx.restore();
  ctx.strokeStyle = '#14080c';
  ctx.lineWidth = 3;
  ctx.strokeRect(iconX, -ICON / 2, ICON, ICON);

  const textX = iconX + ICON + 13;
  const room = w / 2 - 12 - textX;
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  fitText(ctx, title, textX, -21, room, 25);
  ctx.fillStyle = '#fff6e0';
  ctx.font = `800 16px ${FONT}`;
  const lines = wrapText(ctx, how(fight), room);
  lines.forEach((line, i) => ctx.fillText(line, textX, (lines.length > 1 ? 7 : 14) + i * 19));
  ctx.restore();
}

export function drawPraiseCard(ctx: CanvasRenderingContext2D, width: number, left: number, reduced: boolean): void {
  const age = LESSON_PRAISE_SECONDS - left;
  const pop = getPop(age, reduced);
  ctx.save();
  ctx.globalAlpha = Math.min(1, left / 0.2);
  ctx.translate(width / 2, TOP + 27);
  ctx.scale(pop, pop);
  drawPanel(ctx, 216, 54, TONES.safe);
  // Tick in pixels
  ctx.fillStyle = TONES.safe;
  for (const [i, y] of [2, 6, 10, 6, 2, -2, -6].entries()) ctx.fillRect(-88 + i * 4, y - 5, 4, 8);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 23px ${FONT}`;
  ctx.fillText('Bien joué !', -46, 1);
  ctx.restore();
}
