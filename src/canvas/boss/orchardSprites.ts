/** Sprites of the Zone 2 bosses. */
import { PixelPainter } from '../pixelPainter';

export type BossPose = 'normal' | 'nibble' | 'panic';

export function drawBrambleHedgehogPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32);
  const lift = pose === 'panic' ? 2 : 0; // Quills stand up in fear

  // Fan of dark bramble quills around the back
  const quills: [number, number, number, number][] = [
    [7, 24, 2, 23],
    [7, 21, 1, 18],
    [8, 17, 3, 12],
    [10, 14, 7, 7],
    [13, 12, 12, 4],
    [17, 12, 18, 4],
    [20, 13, 23, 7],
  ];
  for (const [x0, y0, x1, y1] of quills) {
    p.line(x0, y0, x1, y1 - lift, '#4a2f38');
    p.line(x0 + 1, y0, x1 + 1, y1 - lift, '#7d5560');
    p.px(x1, y1 - lift, '#f0dcc0');
  }

  // Round body: dark coat, then warm sandy belly
  p.ellipse(14, 19.5, 9.5, 8.2, '#4a2f38');
  p.ellipse(13.4, 18.4, 8.2, 6.8, '#6b4550');
  for (const [x, y] of [[8, 15], [12, 13], [9, 20], [13, 17], [16, 14]]) {
    p.line(x, y, x - 2, y - 2, '#9c7078');
  }
  p.ellipse(18.5, 22, 6, 5, '#d9b083');
  p.ellipse(18.8, 21.4, 4.8, 3.8, '#f0d2a6');

  // Berries and a leaf caught in the quills
  for (const [x, y] of [[6, 13], [15, 8], [4, 20]]) {
    p.ellipse(x, y - lift, 1.7, 1.7, '#6a35a8');
    p.px(x - 1, y - 1 - lift, '#d9b8ff');
  }
  p.ellipse(10.5, 9.5 - lift, 2, 1.2, '#5aa83e');

  // Face with a pointed snout
  const headY = pose === 'nibble' ? 17.4 : 16.4;
  p.ellipse(21, headY, 5.4, 4.6, '#c99c6e');
  p.ellipse(21.2, headY - 0.4, 4.4, 3.6, '#edcb9d');
  p.ellipse(26, headY + 1.4, 2.8, 1.8, '#edcb9d');
  p.rect(28, Math.round(headY), 2, 2, '#2b161a');
  p.px(28, Math.round(headY), '#8f6a70');
  p.ellipse(17.5, headY - 4, 1.8, 1.8, '#a87650');
  p.px(17, Math.round(headY - 4), '#f2b8a0');

  const eyeY = Math.round(headY - 1);
  if (pose === 'panic') {
    p.rect(20, eyeY - 1, 3, 3, '#ffffff');
    p.rect(21, eyeY, 2, 2, '#1f0d10');
    p.rect(17, eyeY - 1, 2, 3, '#63dcff');
    p.px(17, eyeY - 1, '#e3fbff');
  } else if (pose === 'nibble') {
    p.rect(20, eyeY + 1, 3, 1, '#2b161a');
  } else {
    p.rect(20, eyeY - 1, 3, 1, '#4a2f38');
    p.rect(21, eyeY, 2, 2, '#1f0d10');
    p.px(21, eyeY, '#ffffff');
  }

  // Stolen apple held against the belly
  const appleY = pose === 'nibble' ? 21.5 : 23.5;
  p.ellipse(24.5, appleY, 2.8, 2.6, '#b5241f');
  p.ellipse(24.1, appleY - 0.4, 1.9, 1.7, '#f25c4b');
  p.px(23, Math.round(appleY - 1), '#ffe4b8');
  p.px(25, Math.round(appleY - 3), '#6dc742');
  p.ellipse(21.4, appleY + 0.6, 1.8, 1.4, '#a87650');

  p.ellipse(11.5, 27.3, 2.8, 1.5, '#a87650');
  p.ellipse(19.5, 27.3, 2.8, 1.5, '#a87650');
  p.outline('#241319');
  return p;
}
