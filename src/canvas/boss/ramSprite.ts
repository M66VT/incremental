/** The Ram that guards the gate of the Barn. */
import { PixelPainter } from '../pixelPainter';
import type { BossPose } from './sharedSprites';

export function drawBarnRamPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32, 32);
  const headY = pose === 'nibble' ? 16.5 : pose === 'panic' ? 13 : 14.5;

  // Sturdy legs, then a big cloud of wool
  for (const x of [8, 12, 18, 22]) {
    p.rect(x, 24, 3, 5, '#4a3a3a');
    p.rect(x, 28, 3, 1, '#241613');
  }
  p.ellipse(14, 19, 10.5, 7.4, '#b8a585');
  for (const [x, y] of [[6, 17], [9, 13], [14, 12], [5, 21], [10, 24], [16, 25], [21, 23]]) {
    p.ellipse(x, y, 3.2, 3, '#dccdb0');
  }
  p.ellipse(13, 17.8, 8.8, 5.6, '#f3e6cc');
  for (const [x, y] of [[7, 16], [11, 14], [10, 19], [15, 17], [6, 20], [14, 22]]) {
    p.ellipse(x, y, 1.6, 1.3, '#fffaf0');
    p.px(x + 1, y + 1, '#cdbb99');
  }

  // Long dark face
  p.ellipse(22, headY + 2, 4.4, 6, '#4a3a3a');
  p.ellipse(22, headY + 1.2, 3.4, 4.8, '#6b5656');
  p.ellipse(22.4, headY + 5.4, 2.4, 1.8, '#8a6d69');
  p.px(21, Math.round(headY + 6), '#241613');
  p.px(23, Math.round(headY + 6), '#241613');
  p.ellipse(22, headY - 4, 4, 2.4, '#f3e6cc');
  p.ellipse(21.5, headY - 4.6, 2.6, 1.4, '#fffaf0');

  // Two curled amber horns
  for (const x of [16.5, 27.2]) {
    p.ellipse(x, headY, 3.6, 4.4, '#7d5522');
    p.ellipse(x, headY - 0.4, 2.8, 3.5, '#d09a45');
    p.ellipse(x + (x < 22 ? 0.8 : -0.8), headY + 0.6, 1.3, 1.6, '#5a3a14');
    p.px(Math.round(x - 1), Math.round(headY - 3), '#ffe6a8');
    p.px(Math.round(x), Math.round(headY - 3), '#ffe6a8');
  }

  const eyeY = Math.round(headY);
  if (pose === 'panic') {
    p.rect(19, eyeY - 1, 2, 3, '#ffffff');
    p.rect(23, eyeY - 1, 2, 3, '#ffffff');
    p.px(20, eyeY, '#1f0d06');
    p.px(23, eyeY, '#1f0d06');
    p.rect(12, 8, 2, 3, '#63dcff');
  } else if (pose === 'nibble') {
    p.rect(19, eyeY, 2, 1, '#1f0d06');
    p.rect(23, eyeY, 2, 1, '#1f0d06');
  } else {
    p.rect(19, eyeY, 2, 2, '#ffd35a');
    p.rect(23, eyeY, 2, 2, '#ffd35a');
    p.px(20, eyeY + 1, '#1f0d06');
    p.px(23, eyeY + 1, '#1f0d06');
  }

  // Golden bell of the gate keeper
  p.rect(18, Math.round(headY + 7), 7, 1, '#a8341f');
  p.ellipse(21.5, headY + 9, 1.8, 1.8, '#e0a93c');
  p.px(21, Math.round(headY + 8), '#fff3b0');
  p.outline('#21140f');
  return p;
}
