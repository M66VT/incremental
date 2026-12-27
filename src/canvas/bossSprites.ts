import type { BossId } from '../engine/types';
import { PixelPainter } from './pixelPainter';

export type BossPose = 'normal' | 'nibble' | 'panic';

/**
 * Hand-crafted 48x48 Neo-Pixel Art sprite for "La Marmotte d'Ambre":
 * - Rich layered chestnut-amber fur tufts, soft dithered cream belly, whiskers & faceted forehead gem
 * - Plush bushy tail, sturdy claws, and a radiant hoarded Amber Wheat sheaf
 * - Ground shadow intentionally omitted so BossRenderer keeps the shadow anchored on the soil!
 */
function drawAmberMarmotPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(48);

  // 1. Bushy Layered Tail (fluffs upward when panicking!)
  const tailY = pose === 'panic' ? 30 : 33;
  p.ellipse(10.5, tailY, 6.2, 4.6, '#6e3d19');
  p.ellipse(10, tailY - 0.8, 4.8, 3.3, '#9c5c29');
  p.ellipse(9.5, tailY - 1.6, 2.8, 1.8, '#c7803e');
  p.px(6, tailY - 2, '#d99852');
  p.px(8, tailY + 2, '#542c11');

  // 2. Plump Body with Layered Fur Rim Shading
  p.ellipse(24.5, 31.5, 11.4, 10.2, '#75421b');
  p.ellipse(24, 30.8, 10.2, 9.0, '#9e5d28');
  p.ellipse(23.5, 29.8, 8.6, 7.4, '#bd7535');
  // Subtle fur tuft accents along flanks
  p.rect(14, 28, 2, 2, '#7d471d');
  p.rect(13, 32, 2, 2, '#6e3d19');
  p.rect(34, 29, 2, 2, '#824b20');
  p.rect(33, 33, 2, 2, '#6e3d19');

  // Soft Cream-Gold Belly with warm rim & fur notches
  p.ellipse(24.5, 33.2, 6.8, 6.6, '#d9ad73');
  p.ellipse(24.5, 32.5, 5.5, 5.4, '#f0d09c');
  p.ellipse(24.2, 31.2, 3.6, 3.4, '#fae6be');
  p.px(21, 35, '#d9ad73');
  p.px(27, 35, '#d9ad73');
  p.px(24, 37, '#c7975c');

  // 3. Round Expressive Ears (perk higher on panic!)
  const earY = pose === 'panic' ? 11.2 : 12.6;
  p.ellipse(16, earY, 3.8, 3.6, '#75421b');
  p.ellipse(16, earY, 2.8, 2.6, '#a6622b');
  p.ellipse(16.2, earY + 0.3, 1.6, 1.5, '#e6a073');
  p.px(15, earY - 1, '#c77f3e');

  p.ellipse(33, earY, 3.8, 3.6, '#75421b');
  p.ellipse(33, earY, 2.8, 2.6, '#a6622b');
  p.ellipse(32.8, earY + 0.3, 1.6, 1.5, '#e6a073');
  p.px(33, earY - 1, '#c77f3e');

  // 4. Sculpted Head + Crown Fur Tuft + Fluffy Cheeks
  p.ellipse(24.5, 18.2, 10.4, 8.4, '#7d471e');
  p.ellipse(24.2, 17.5, 9.2, 7.3, '#ad682e');
  p.ellipse(23.8, 16.4, 7.6, 5.6, '#cc833f');
  // Cute fluffy crown hair tufts
  p.rect(22, 9, 2, 2, '#ad682e');
  p.rect(25, 8, 2, 3, '#cc833f');
  p.rect(27, 9, 2, 2, '#ad682e');

  // Plump cream cheeks (puff outward when nibbling!)
  const cheekR = pose === 'nibble' ? 4.4 : 3.9;
  p.ellipse(18.2, 20.8, cheekR, 3.2, '#e3ba7f');
  p.ellipse(18, 20.3, cheekR - 1.1, 2.2, '#f7dfb0');
  p.ellipse(30.8, 20.8, cheekR, 3.2, '#e3ba7f');
  p.ellipse(31, 20.3, cheekR - 1.1, 2.2, '#f7dfb0');

  // Cute pixel whiskers!
  p.line(12, 20, 15, 20, '#4f2910');
  p.line(12, 22, 15, 21, '#4f2910');
  p.line(34, 20, 37, 20, '#4f2910');
  p.line(34, 21, 37, 22, '#4f2910');

  // 5. Glowing Faceted Amber Forehead Crystal Crest
  p.ellipse(24.5, 12.8, 2.4, 3.1, '#a84f08');
  p.ellipse(24.5, 12.6, 1.8, 2.4, '#f5a623');
  p.rect(24, 11, 1, 2, '#fff5b8');
  p.px(24, 10, '#ffffff');

  // 6. Expressive Eyes & Brows by Pose
  if (pose === 'panic') {
    // High worried brows + wide white eyes + glossy blue sweat drop!
    p.line(16, 13, 20, 12, '#4a240c');
    p.line(29, 12, 33, 13, '#4a240c');
    p.ellipse(18.5, 16.5, 2.5, 2.6, '#ffffff');
    p.ellipse(30.5, 16.5, 2.5, 2.6, '#ffffff');
    p.rect(18, 16, 2, 2, '#1a0c05');
    p.rect(29, 16, 2, 2, '#1a0c05');
    p.px(18, 16, '#ffffff');
    p.px(29, 16, '#ffffff');
    // Temple sweat droplet
    p.rect(13, 14, 2, 4, '#5cd6ff');
    p.px(13, 14, '#e6fbff');
    p.px(14, 17, '#2998c9');
  } else if (pose === 'nibble') {
    // Happy curved squinting eyes while munching wheat!
    p.rect(16, 16, 4, 1, '#331708');
    p.px(15, 17, '#4f2710');
    p.px(20, 17, '#4f2710');
    p.rect(29, 16, 4, 1, '#331708');
    p.px(28, 17, '#4f2710');
    p.px(33, 17, '#4f2710');
    // Rosy happy blush
    p.rect(15, 19, 2, 1, '#e88b76');
    p.rect(32, 19, 2, 1, '#e88b76');
  } else {
    // Mischievous determined brows + large glossy eyes
    p.line(15, 14, 20, 15, '#4a240c');
    p.line(29, 15, 34, 14, '#4a240c');
    p.ellipse(18.5, 17, 2.2, 2.3, '#1f1008');
    p.ellipse(30.5, 17, 2.2, 2.3, '#1f1008');
    p.px(17, 16, '#ffffff');
    p.px(19, 18, '#a68265');
    p.px(29, 16, '#ffffff');
    p.px(31, 18, '#a68265');
  }

  // 7. Snout, Glossy Button Nose & Iconic Buck Teeth
  p.ellipse(24.5, 19.6, 2.3, 1.5, '#3b1c0e');
  p.px(24, 19, '#7a452d');
  if (pose === 'panic') {
    p.rect(22, 21, 5, 3, '#5c1c18');
    p.rect(23, 21, 1, 2, '#ffffff');
    p.rect(25, 21, 1, 2, '#ffffff');
  } else if (pose === 'nibble') {
    p.rect(23, 21, 1, 2, '#ffffff');
    p.rect(25, 21, 1, 2, '#ffffff');
    p.px(24, 21, '#633417');
    // Tiny golden wheat crumbs falling while nibbling!
    p.px(21, 24, '#ffd454');
    p.px(27, 25, '#ffe899');
  } else {
    p.rect(23, 21, 1, 3, '#ffffff');
    p.rect(25, 21, 1, 3, '#ffffff');
    p.px(23, 23, '#e3d5bd');
    p.px(25, 23, '#e3d5bd');
    p.px(24, 21, '#633417');
  }

  // 8. Radiant Hoarded Amber Wheat Sheaf clutched in right paw!
  const topX = pose === 'nibble' ? 34 : 39;
  const topY = pose === 'nibble' ? 16 : 13;
  p.line(32, 34, topX, topY, '#bd7215');
  p.line(33, 34, topX + 1, topY, '#e39924');
  // Sculpted golden grain ear
  p.ellipse(topX + 0.5, topY - 0.5, 3.4, 5.8, '#d98216');
  p.ellipse(topX + 0.3, topY - 1.0, 2.6, 4.8, '#ffbe33');
  p.ellipse(topX - 0.2, topY - 1.8, 1.4, 3.0, '#fff4ad');
  p.px(topX, topY - 6, '#ffffff');
  // Delicate wheat awns (bristles)
  p.line(topX - 1, topY - 5, topX - 3, topY - 8, '#ffe680');
  p.line(topX + 1, topY - 5, topX + 3, topY - 8, '#ffe680');
  // Small green leaf wrapping stalk
  p.ellipse(35.5, 25.5, 3.2, 1.5, '#5ca834');
  p.px(36, 25, '#9ef06b');

  // 9. Paws & Little Claws
  const leftPawY = pose === 'panic' ? 27.5 : 30.5;
  const rightPawY = pose === 'nibble' ? 27 : 29.5;
  p.ellipse(19, leftPawY, 3.1, 2.3, '#7d471d');
  p.ellipse(19, leftPawY - 0.5, 2.2, 1.4, '#a6632d');
  p.px(17, leftPawY + 1, '#e6d3b3');
  p.px(19, leftPawY + 1, '#e6d3b3');

  p.ellipse(32, rightPawY, 3.2, 2.4, '#7d471d');
  p.ellipse(32, rightPawY - 0.5, 2.2, 1.5, '#a6632d');
  p.px(31, rightPawY + 1, '#e6d3b3');
  p.px(33, rightPawY + 1, '#e6d3b3');

  // 10. Sturdy Hind Feet with 3 tiny pixel toes
  p.ellipse(18.5, 41, 4.2, 2.4, '#663716');
  p.ellipse(18.5, 40.4, 3.2, 1.6, '#8f5224');
  p.px(15, 41, '#e3cfa8');
  p.px(17, 42, '#e3cfa8');
  p.px(19, 42, '#e3cfa8');

  p.ellipse(30.5, 41, 4.2, 2.4, '#663716');
  p.ellipse(30.5, 40.4, 3.2, 1.6, '#8f5224');
  p.px(29, 42, '#e3cfa8');
  p.px(31, 42, '#e3cfa8');
  p.px(33, 41, '#e3cfa8');

  p.outline('#261106');
  return p;
}

const canvasCache = new Map<string, HTMLCanvasElement>();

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
