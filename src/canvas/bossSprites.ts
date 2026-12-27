import type { BossId } from '../engine/types';
import { PixelPainter } from './pixelPainter';

export type BossPose = 'normal' | 'nibble' | 'panic';

function drawAmberMarmotPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);

  // Soft ground shadow under paws
  p.ellipse(16, 28.5, 9.5, 2.2, '#4a2c16');

  // Plump bushy tail sticking out on the left (puffs up in panic!)
  const tailY = pose === 'panic' ? 20.5 : 22.5;
  p.ellipse(7.5, tailY, 4.2, 3.2, '#7d4a22');
  p.ellipse(7, tailY - 0.7, 2.6, 1.8, '#a66833');

  // Chubby body (warm chestnut-amber fur)
  p.ellipse(16.5, 21, 7.6, 6.8, '#8f5527');
  p.ellipse(16, 20.5, 6.5, 5.8, '#b57135');
  // Soft cream-gold belly
  p.ellipse(16.5, 22.5, 4.5, 4.2, '#e8c48b');
  p.ellipse(16.5, 21.8, 3.2, 2.8, '#f7dfb0');

  // Round ears (perk higher when panicking!)
  const earY = pose === 'panic' ? 7.6 : 8.5;
  p.ellipse(11, earY, 2.5, 2.4, '#8f5527');
  p.ellipse(11, earY, 1.3, 1.2, '#e09b6c');
  p.ellipse(22, earY, 2.5, 2.4, '#8f5527');
  p.ellipse(22, earY, 1.3, 1.2, '#e09b6c');

  // Big expressive head
  p.ellipse(16.5, 12.2, 6.8, 5.6, '#9c5d2b');
  p.ellipse(16.3, 11.4, 5.8, 4.6, '#c77f3e');
  // Fluffy cheeks (puff slightly wider when nibbling!)
  const cheekR = pose === 'nibble' ? 2.9 : 2.6;
  p.ellipse(12.2, 13.8, cheekR, 2.2, '#e8c084');
  p.ellipse(20.8, 13.8, cheekR, 2.2, '#e8c084');

  // Forehead glowing amber crest
  p.ellipse(16.5, 8.8, 1.8, 2.2, '#f5a623');
  p.px(16, 8, '#fff5b8');

  // Eyes & eyebrows by expression!
  if (pose === 'panic') {
    // Wide panicked eyes with white sclera + raised eyebrows + sweat drop!
    p.rect(10, 9, 3, 1, '#4f2810');
    p.rect(20, 9, 3, 1, '#4f2810');
    p.rect(11, 10, 3, 3, '#ffffff');
    p.rect(19, 10, 3, 3, '#ffffff');
    p.rect(12, 11, 2, 2, '#1f1008');
    p.rect(19, 11, 2, 2, '#1f1008');
    // Glossy panic sweat drop on temple
    p.rect(9, 10, 2, 3, '#63dcff');
    p.px(9, 10, '#e3fbff');
  } else if (pose === 'nibble') {
    // Happy squinted nibbling eyes!
    p.rect(11, 11, 3, 1, '#291307');
    p.rect(19, 11, 3, 1, '#291307');
    p.px(11, 12, '#4f2810');
    p.px(21, 12, '#4f2810');
  } else {
    // Determined eyebrows & glossy dark eyes
    p.rect(11, 10, 3, 1, '#4f2810');
    p.rect(19, 10, 3, 1, '#4f2810');
    p.rect(12, 11, 2, 2, '#1f1008');
    p.px(12, 11, '#ffffff');
    p.rect(19, 11, 2, 2, '#1f1008');
    p.px(19, 11, '#ffffff');
  }

  // Cute dark button nose + iconic buck teeth (chomp lower when nibbling / open mouth in panic!)
  p.rect(15, 13, 3, 2, '#401f12');
  p.px(16, 13, '#75412b');
  if (pose === 'panic') {
    p.rect(15, 15, 3, 2, '#591d19');
    p.px(15, 15, '#ffffff');
    p.px(17, 15, '#ffffff');
  } else if (pose === 'nibble') {
    p.rect(15, 15, 1, 1, '#ffffff');
    p.rect(17, 15, 1, 1, '#ffffff');
    p.px(16, 15, '#6e3d1d');
  } else {
    p.rect(15, 15, 1, 2, '#ffffff');
    p.rect(17, 15, 1, 2, '#ffffff');
    p.px(16, 15, '#6e3d1d');
  }

  // Glowing Amber Wheat Stalk clutched in paws (leans toward mouth when nibbling!)
  const stalkTopX = pose === 'nibble' ? 23 : 26;
  const stalkTopY = pose === 'nibble' ? 11 : 9;
  p.line(22, 23, stalkTopX, stalkTopY, '#d98a1e');
  p.ellipse(stalkTopX + 0.5, stalkTopY - 0.5, 2.4, 4.2, '#ffbf36');
  p.ellipse(stalkTopX + 0.2, stalkTopY - 1.2, 1.3, 2.8, '#fff3a6');
  p.px(stalkTopX, stalkTopY - 4, '#ffffff');

  // Little front paws hugging the belly & wheat stalk
  p.ellipse(13, pose === 'panic' ? 18.5 : 20.5, 2.1, 1.6, '#804920');
  p.ellipse(21.5, pose === 'nibble' ? 18 : 19.5, 2.2, 1.7, '#804920');

  // Sturdy hind feet
  p.ellipse(12.5, 27.2, 2.8, 1.7, '#6b3b19');
  p.ellipse(20.5, 27.2, 2.8, 1.7, '#6b3b19');

  p.outline('#291307');
  return p;
}

const canvasCache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

export function getBossSpriteCanvas(
  bossId: BossId,
  flash = false,
  pose: BossPose = 'normal',
): HTMLCanvasElement {
  const key = `${bossId}:${pose}:${flash ? 'flash' : 'norm'}`;
  const hit = canvasCache.get(key);
  if (hit) return hit;

  const p = drawAmberMarmotPainter(pose);
  if (flash) {
    const out = document.createElement('canvas');
    out.width = p.canvas.width;
    out.height = p.canvas.height;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = false;
    octx.drawImage(p.canvas, 0, 0);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#fff9e6';
    octx.fillRect(0, 0, out.width, out.height);
    canvasCache.set(key, out);
    return out;
  }

  canvasCache.set(key, p.canvas);
  return p.canvas;
}

export function getBossSpriteUrl(bossId: BossId, flash = false): string {
  if (typeof document === 'undefined') return '';
  const key = `${bossId}:normal:${flash ? 'flash' : 'norm'}`;
  const hit = urlCache.get(key);
  if (hit !== undefined) return hit;
  const url = getBossSpriteCanvas(bossId, flash, 'normal').toDataURL();
  urlCache.set(key, url);
  return url;
}
