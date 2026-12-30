/** Sprites of the Zone 2 bosses. */
import { PixelPainter } from '../pixelPainter';
import type { BossPose } from './sharedSprites';

export function drawBrambleHedgehogPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32, 32);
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

export function drawPondToadPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32, 32);
  const puff = pose === 'panic' ? 1.2 : 0;

  // Squat body, then pale throat that swells
  p.ellipse(16, 21.5, 11.5, 7, '#2f6b52');
  p.ellipse(16, 20.4, 10.4, 6, '#4a9670');
  p.ellipse(13.5, 17.8, 6, 2.6, '#6fc08d');
  p.ellipse(16, 23, 7.6, 4.6 + puff, '#bfe0b0');
  p.ellipse(16, 22.2, 6, 3.4 + puff, '#e3f3cd');

  // Folded hind legs and webbed feet
  p.ellipse(5.5, 23.5, 3.6, 3.8, '#2f6b52');
  p.ellipse(26.5, 23.5, 3.6, 3.8, '#2f6b52');
  p.ellipse(5.8, 22.6, 2.4, 2.4, '#4a9670');
  p.ellipse(26.2, 22.6, 2.4, 2.4, '#4a9670');
  p.rect(2, 27, 7, 1, '#6fc08d');
  p.rect(23, 27, 7, 1, '#6fc08d');
  p.ellipse(11, 27, 2.6, 1.2, '#4a9670');
  p.ellipse(21, 27, 2.6, 1.2, '#4a9670');

  // Wide head with bulging golden eyes
  const eyeY = pose === 'panic' ? 9 : 10.4;
  p.ellipse(16, 15, 8.8, 4.6, '#4a9670');
  p.ellipse(16, 14.2, 7.6, 3.2, '#6fc08d');
  for (const x of [9.5, 22.5]) {
    p.ellipse(x, eyeY, 3.4, 3.4, '#2f6b52');
    p.ellipse(x, eyeY, 2.5, 2.5, pose === 'panic' ? '#ffffff' : '#ffd35a');
    if (pose === 'nibble') {
      p.rect(Math.round(x - 2), Math.round(eyeY), 5, 1, '#17352a');
    } else {
      p.rect(Math.round(x - 1), Math.round(eyeY), 3, 1, '#17352a');
      p.px(x - 1, eyeY - 1, '#ffffff');
    }
  }

  // Broad mouth, open while it eats
  if (pose === 'nibble') {
    p.ellipse(16, 17.8, 4.6, 1.8, '#7a2436');
    p.rect(15, 18, 3, 2, '#f07f92');
  } else {
    p.line(10, 17, 13, 18, '#1f4a39');
    p.line(13, 18, 19, 18, '#1f4a39');
    p.line(19, 18, 22, 17, '#1f4a39');
  }

  // Dew beads on the skin and a lily flower as a hat
  for (const [x, y] of [[8, 18], [24, 19], [20, 13], [12, 20]]) {
    p.rect(x, y, 2, 2, '#7ce8ff');
    p.px(x, y, '#ffffff');
  }
  p.ellipse(16, 9.6, 4, 1.4, '#8fd15c');
  p.ellipse(16, 7.8, 2.4, 2, '#f7a8d0');
  p.ellipse(16, 7.2, 1.2, 1.2, '#fff0f8');
  if (pose === 'panic') {
    p.rect(4, 10, 2, 3, '#63dcff');
    p.px(4, 10, '#e3fbff');
  }

  p.outline('#12291f');
  return p;
}

export function drawMerchantBadgerPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(32, 32);

  // Bulging peddler's pack with a rolled blanket on top
  p.ellipse(8.5, 18, 6, 7, '#6e4320');
  p.ellipse(8.2, 17.4, 4.8, 5.8, '#97602f');
  p.rect(3, 9, 11, 3, '#b03a2e');
  p.rect(3, 9, 11, 1, '#e06a50');
  p.rect(5, 9, 1, 3, '#f5ebd6');
  p.rect(10, 9, 1, 3, '#f5ebd6');
  p.rect(6, 17, 4, 4, '#6e4320');
  p.px(8, 18, '#ffd859');

  // Stout grey body in a green waistcoat
  p.ellipse(18, 21.5, 7.8, 6.6, '#55565f');
  p.ellipse(17.8, 20.6, 6.6, 5.4, '#7b7d88');
  p.ellipse(18.5, 22, 5, 4.8, '#2f6b45');
  p.ellipse(18.5, 21, 4, 3.6, '#46935f');
  p.rect(18, 18, 2, 7, '#e8e2d0');
  p.px(18, 20, '#ffd859');
  p.px(18, 23, '#ffd859');

  // White head with two dark bands
  const headY = pose === 'nibble' ? 13 : 12;
  p.ellipse(13.4, headY - 4, 2, 2, '#3a3b42');
  p.ellipse(23.6, headY - 4, 2, 2, '#3a3b42');
  p.px(13, headY - 4, '#f5ebd6');
  p.px(24, headY - 4, '#f5ebd6');
  p.ellipse(18.5, headY, 6.4, 5, '#d8d6cf');
  p.ellipse(18.5, headY - 0.6, 5.4, 4, '#f7f4ea');
  p.ellipse(15, headY - 0.4, 1.7, 4, '#33343b');
  p.ellipse(22, headY - 0.4, 1.7, 4, '#33343b');
  p.ellipse(18.5, headY + 2.6, 2.8, 1.8, '#f7f4ea');
  p.rect(17, Math.round(headY + 2), 3, 2, '#1f1a1f');
  p.px(17, Math.round(headY + 2), '#7b7d88');

  const eyeY = Math.round(headY - 1);
  for (const x of [14, 21]) {
    if (pose === 'panic') {
      p.rect(x, eyeY - 1, 3, 3, '#ffffff');
      p.px(x + 1, eyeY, '#1f1a1f');
    } else if (pose === 'nibble') {
      p.rect(x, eyeY, 2, 1, '#ffd859');
    } else {
      p.rect(x, eyeY, 2, 2, '#ffd859');
      p.px(x, eyeY, '#ffffff');
    }
  }
  if (pose === 'panic') {
    p.rect(26, eyeY - 1, 2, 3, '#63dcff');
    p.px(26, eyeY - 1, '#e3fbff');
  }

  // Coin held up, bitten to check it
  const coinY = pose === 'nibble' ? 16.5 : pose === 'panic' ? 24 : 19;
  const coinX = pose === 'nibble' ? 21.5 : 26.5;
  p.ellipse(coinX - 1.4, coinY + 2, 1.9, 1.6, '#55565f');
  p.ellipse(coinX, coinY, 2.6, 2.6, '#c77f12');
  p.ellipse(coinX - 0.2, coinY - 0.2, 1.8, 1.8, '#ffe066');
  p.px(coinX - 1, coinY - 1, '#ffffff');

  p.ellipse(14, 27.4, 2.8, 1.4, '#33343b');
  p.ellipse(22, 27.4, 2.8, 1.4, '#33343b');
  p.outline('#1b181f');
  return p;
}
