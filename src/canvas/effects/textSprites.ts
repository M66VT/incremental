/** Letters of the floating texts, drawn once then reused: strokes and blurs are too slow for every frame. */
import type { FloatingText } from './pools';

interface TextSprite {
  canvas: HTMLCanvasElement;
  textWidth: number; // Letters only
  width: number; // With the room left for the stroke and glow
  height: number;
}

interface TextStyle {
  weight: number;
  size: number;
  stroke: string;
  strokeWidth: number;
}

const FAMILY = '"SF Pro Rounded", "Nunito", ui-rounded, system-ui, sans-serif';
const STYLES: Record<FloatingText['kind'], TextStyle> = {
  gain: { weight: 800, size: 14, stroke: 'rgba(48, 25, 10, 0.9)', strokeWidth: 3.6 },
  callout: { weight: 800, size: 12, stroke: 'rgba(42, 22, 8, 0.88)', strokeWidth: 3.2 },
  crit: { weight: 900, size: 18, stroke: 'rgba(62, 6, 6, 0.94)', strokeWidth: 4.4 },
  damage: { weight: 700, size: 11, stroke: 'rgba(46, 14, 10, 0.78)', strokeWidth: 2.6 },
};
const RESOLUTION = 3; // Sharp on dense screens, even for the largest callouts
const PAD = 11;
const MAX_SPRITES = 64;

const sprites = new Map<string, TextSprite>();

function bakeText({ kind, text, color, glowColor }: FloatingText): TextSprite {
  const { weight, size, stroke, strokeWidth } = STYLES[kind];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = `${weight} ${size}px ${FAMILY}`;
  ctx.font = font;
  const textWidth = ctx.measureText(text).width;
  const width = Math.ceil(textWidth) + PAD * 2;
  const height = size + PAD * 2;
  canvas.width = width * RESOLUTION;
  canvas.height = height * RESOLUTION;

  ctx.scale(RESOLUTION, RESOLUTION);
  ctx.translate(width / 2, height / 2);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = glowColor ?? 'rgba(26, 12, 4, 0.35)';
  ctx.shadowBlur = (glowColor ? 8 : 4) * RESOLUTION;
  ctx.shadowOffsetY = RESOLUTION;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = 'transparent';
  if (kind === 'crit') {
    ctx.fillStyle = '#ff2929';
    ctx.fillText(text, 0, 0.6);
    ctx.fillStyle = '#ff7b54';
    ctx.fillText(text, 0, -0.8);
  } else {
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
  }
  return { canvas, textWidth, width, height };
}

export function getTextSprite(item: FloatingText): TextSprite {
  const key = `${item.kind}|${item.color}|${item.glowColor ?? ''}|${item.text}`;
  const hit = sprites.get(key);
  if (hit) {
    // Back to the end of the queue: the oldest unused one leaves first
    sprites.delete(key);
    sprites.set(key, hit);
    return hit;
  }
  const sprite = bakeText(item);
  sprites.set(key, sprite);
  if (sprites.size > MAX_SPRITES) {
    const oldest = sprites.keys().next();
    if (!oldest.done) sprites.delete(oldest.value);
  }
  return sprite;
}
