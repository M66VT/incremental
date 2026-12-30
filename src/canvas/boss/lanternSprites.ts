/** Sprites of the bosses met along the lantern path and the haunted garden. */
import { PixelPainter } from '../pixelPainter';
import { bossEye, bothSides, flame, limb, poly, sweatDrop, type BossPose, type Point } from './sharedSprites';

const EMBER = ['#d93a16', '#ff8f1f', '#ffe27a'] as const;

export function drawEmberSalamanderPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const heat = pose === 'panic' ? 3 : 0;

  // Tail curling up behind, burning at its tip
  const tail: Point[] = [[15, 30], [7, 31], [4, 25], [7, 18]];
  limb(p, tail, 4.4, 1.6, '#7d1c16');
  limb(p, tail.map(([x, y]) => [x, y - 1]), 3.2, 0.9, '#cf3f1f');
  flame(p, 7.5, 19, 11 + heat, EMBER);

  // Row of flames along the spine
  flame(p, 13.5, 24, 9 + heat, EMBER);
  flame(p, 18.5, 21, 11 + heat, EMBER);

  // Hind leg, long body and raised chest
  p.ellipse(11.5, 32, 4, 3, '#7d1c16');
  p.ellipse(17.5, 28.5, 9.5, 6, '#7d1c16');
  p.ellipse(17, 27.4, 8.5, 5, '#cf3f1f');
  limb(p, [[20, 28], [27, 21]], 6.4, 6, '#7d1c16');
  limb(p, [[19.5, 27], [26, 20]], 5.4, 5, '#cf3f1f');
  limb(p, [[23, 31], [28.5, 24]], 3.6, 3.8, '#f7a83a');
  limb(p, [[23.5, 30], [28.8, 24]], 2.2, 2.4, '#ffd777');
  for (const [x, y] of [[22, 31], [24, 28], [26, 25]]) p.line(x, y, x + 5, y + 1, '#e58a27');

  // Black coal patches with an ember inside
  for (const [x, y, r] of [[11.5, 27, 2.2], [16.5, 25.5, 2], [20.5, 23, 1.8], [16, 30.5, 1.8]]) {
    p.ellipse(x, y, r, r * 0.85, '#38121a');
    p.px(x, y, '#ffb52e');
    p.px(x - 1, y, '#ff7a1f');
  }

  // Four-toed feet
  for (const [x, y] of [[10, 34], [19, 34], [29, 34]]) {
    limb(p, [[x + 1, y - 4], [x, y]], 2.2, 1.8, '#a82c1a');
    p.rect(x - 3, y, 7, 2, '#cf3f1f');
    for (const toe of [-3, -1, 1, 3]) p.px(x + toe, y + 1, '#ffc24d');
  }

  // Wide flat head with bulging eyes
  const headY = pose === 'nibble' ? 17 : 15.5;
  p.ellipse(27, headY, 10, 6.6, '#7d1c16');
  p.ellipse(26.6, headY - 0.9, 9, 5.6, '#cf3f1f');
  p.ellipse(25.5, headY - 3, 6, 2.4, '#f0692e');
  p.ellipse(28, headY + 3.6, 7.6, 2.8, '#f7a83a');
  p.ellipse(28, headY + 3.8, 6.4, 1.9, '#ffd777');
  p.ellipse(20.5, headY - 4.4, 3.4, 3.2, '#cf3f1f');
  p.ellipse(32.5, headY - 4.4, 3.4, 3.2, '#cf3f1f');
  const eyeY = Math.round(headY - 5);
  bossEye(p, 19, eyeY, pose, { iris: '#ffd83d', glint: '#fffbd1', lid: '#4a0f12', size: 3, inward: 1 });
  bossEye(p, 32, eyeY, pose, { iris: '#ffd83d', glint: '#fffbd1', lid: '#4a0f12', size: 3, inward: -1 });
  p.px(26, headY - 0.5, '#4a0f12');
  p.px(29, headY - 0.5, '#4a0f12');

  // Mouth: grin, gulping an ember, or gaping
  const mouthY = Math.round(headY + 2);
  if (pose === 'normal') {
    p.line(20, mouthY - 1, 23, mouthY, '#4a0f12');
    p.rect(23, mouthY, 10, 1, '#4a0f12');
    p.line(33, mouthY, 36, mouthY - 1, '#4a0f12');
    p.px(23, mouthY + 1, '#ffffff');
    p.px(32, mouthY + 1, '#ffffff');
  } else {
    p.ellipse(28, mouthY + 1, 4.6, 2.4, '#4a0f12');
    p.ellipse(28, mouthY + 2, 3, 1.2, pose === 'nibble' ? '#ffb52e' : '#e8604f');
  }
  if (pose === 'panic') sweatDrop(p, 14, 12);

  p.outline('#26090c');
  return p;
}

export function drawSilkSpiderPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const fright = pose === 'panic' ? 3 : 0;

  // Thread she hangs from
  p.rect(20, 0, 2, 5, '#f4ecff');

  // Eight arched legs with pale silky joints
  bothSides(20.5, (x) => {
    const legs: Point[][] = [
      [[6, 21], [12.5, 6 - fright], [18.5, 25 - fright * 2]],
      [[6, 23], [15, 15 - fright], [17.5, 34]],
      [[6, 26], [11, 22], [11.5, 35]],
    ];
    for (const [hip, knee, foot] of legs) {
      const path: Point[] = [[x(hip[0]), hip[1]], [x(knee[0]), knee[1]], [x(foot[0]), foot[1]]];
      limb(p, path, 1.2, 0.7, '#8a5cb8');
      p.ellipse(x(knee[0]), knee[1], 1.1, 1.1, '#f3dcff');
      p.px(x(foot[0]), foot[1], '#f3dcff');
    }
  });

  // Round silky abdomen with golden chevrons
  p.ellipse(20.5, 12, 8.6, 8.4, '#6f4a94');
  p.ellipse(20, 11.2, 7.4, 7.2, '#a57bd0');
  p.ellipse(18, 8, 4, 3, '#d9bff5');
  for (const [y, w] of [[7, 2], [10, 4], [13, 5]]) {
    bothSides(20.5, (x) => {
      p.line(x(0.5), y, x(w), y + 2, '#ffd763');
      p.line(x(0.5), y + 1, x(w), y + 3, '#e0569b');
    });
  }

  // Fluffy head with a silk collar
  const headY = pose === 'nibble' ? 26 : 25;
  p.ellipse(20.5, 20.5, 7.6, 2.6, '#f4ecff');
  p.ellipse(20.5, headY, 8, 6.6, '#4b2a66');
  p.ellipse(20.5, headY - 0.8, 7, 5.4, '#7748a0');
  p.ellipse(19, headY - 3.4, 3.6, 1.6, '#a57bd0');

  // Two great eyes, four small ones
  bothSides(20.5, (x, side) => {
    const left = Math.round(side < 0 ? x(5) : x(2));
    bossEye(p, left, headY - 2, pose, {
      iris: '#ff5f9e',
      glint: '#ffffff',
      lid: '#2b1440',
      size: 3,
      inward: side < 0 ? 1 : -1,
    });
    p.px(x(6.5), headY - 3, '#ffc2dd');
    p.px(x(1.5), headY - 5, '#ffc2dd');
  });

  // Fangs around a dark mouth, front paws holding a wrapped butterfly
  p.rect(18, Math.round(headY + 3), 6, 2, '#2b1440');
  p.rect(18, Math.round(headY + 4), 1, 3, '#fff3d9');
  p.rect(23, Math.round(headY + 4), 1, 3, '#fff3d9');
  const preyY = pose === 'nibble' ? 33 : 35;
  bothSides(20.5, (x) => {
    p.ellipse(x(3), preyY - 1, 2.2, 2, '#5cd9ff');
    p.px(x(3), preyY - 2, '#e0fbff');
  });
  p.ellipse(20.5, preyY, 2, 2.8, '#ffffff');
  p.line(19, preyY - 1, 22, preyY + 1, '#b7a4cf');
  bothSides(20.5, (x) => limb(p, [[x(5), headY + 4], [x(7), headY + 7], [x(5), preyY]], 1.1, 0.7, '#8a5cb8'));
  if (pose === 'panic') sweatDrop(p, 29, 19);

  p.outline('#1d0d2b');
  return p;
}

export function drawHourglassOwlPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const panic = pose === 'panic';

  // Wings: folded along the body, or thrown open
  bothSides(20, (x) => {
    if (panic) {
      poly(p, [[x(8), 19], [x(18), 8], [x(19), 17], [x(17), 23], [x(13), 28], [x(8), 29]], '#26345f');
      poly(p, [[x(8), 19], [x(17), 10], [x(17), 16], [x(9), 25]], '#4a6299');
      for (const [ox, y] of [[17, 18], [15, 22], [12, 26]]) p.line(x(ox - 5), y - 3, x(ox), y, '#8fa9db');
    } else {
      p.ellipse(x(10), 25, 4.6, 9, '#26345f');
      p.ellipse(x(10), 23.6, 3.4, 7.2, '#3d5389');
      for (const y of [21, 25, 29]) p.line(x(12), y, x(8), y + 2, '#8fa9db');
    }
  });

  // Tail and plump body
  poly(p, [[14, 31], [26, 31], [24, 37], [16, 37]], '#26345f');
  p.ellipse(20, 24.5, 10, 10, '#2f4274');
  p.ellipse(20, 24.5, 8.4, 8.8, '#dfe0ee');
  for (const [x, y] of [[13, 24], [13, 28], [27, 24], [27, 28]]) p.rect(x, y, 1, 2, '#93a0c9');

  // Hourglass held in the chest feathers, its sand running
  p.rect(14, 19, 13, 2, '#b8741a');
  p.rect(14, 19, 13, 1, '#ffd763');
  p.rect(14, 32, 13, 2, '#b8741a');
  p.rect(14, 32, 13, 1, '#ffd763');
  poly(p, [[16, 21], [24, 21], [21, 26], [19, 26]], '#a5e6f7');
  poly(p, [[19, 27], [21, 27], [24, 31], [16, 31]], '#a5e6f7');
  const sandTop = panic ? 24 : 23;
  poly(p, [[42 - sandTop - 1, sandTop], [sandTop - 1, sandTop], [20, 26]], '#f5a623');
  p.rect(20, 25, 1, 6, '#ffd763');
  poly(p, [[20, panic ? 28 : 29], [23, 31], [17, 31]], '#f5a623');
  p.px(17, 22, '#ffffff');
  p.px(18, 29, '#ffffff');

  // Broad head with swept ear tufts
  const headY = pose === 'nibble' ? 13 : 12;
  const tuft = panic ? -2 : 0;
  bothSides(20, (x) => {
    poly(p, [[x(3), headY - 6], [x(12), headY - 11 + tuft], [x(10), headY - 1]], '#26345f');
    poly(p, [[x(5), headY - 5], [x(11), headY - 9 + tuft], [x(9), headY - 3]], '#5f7bb8');
  });
  p.ellipse(20, headY, 11, 7.6, '#2f4274');
  p.ellipse(20, headY - 1, 9.6, 6, '#4a6299');
  for (const [x, y] of [[20, -6], [18, -4], [22, -4]]) p.px(x, headY + y, '#ffe9a8');

  // Eyes like two clock faces
  bothSides(20, (x) => {
    p.ellipse(x(5.2), headY + 1, 5.2, 5, '#f7efd8');
    if (pose === 'nibble') {
      p.line(x(8), headY + 1, x(6), headY + 2, '#1b2444');
      p.line(x(6), headY + 2, x(3), headY + 1, '#1b2444');
      return;
    }
    p.ellipse(x(5.2), headY + 1, 3.8, 3.7, '#b8741a');
    p.ellipse(x(5.2), headY + 1, 3, 2.9, panic ? '#ffffff' : '#ffc93d');
    p.rect(Math.round(x(5)), headY - 1, 1, 3, '#1b2444');
    p.rect(Math.round(x(5)), headY + 1, 2, 1, '#1b2444');
    p.px(x(6), headY - 1, '#fff7d0');
  });
  if (pose === 'normal') {
    bothSides(20, (x) => p.line(x(10), headY - 5, x(1.5), headY - 1, '#1b2444'));
  }
  poly(p, [[18, headY + 3], [22, headY + 3], [20, headY + 7]], '#e8921f');
  p.px(19, headY + 3, '#ffe08a');
  if (panic) sweatDrop(p, 32, 5);

  // Talons
  bothSides(20, (x) => {
    for (const toe of [3, 5, 7]) p.rect(Math.round(x(toe)), 34, 1, 3, '#f0a32a');
  });
  p.outline('#10162c');
  return p;
}
