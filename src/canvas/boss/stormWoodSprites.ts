/** Sprites of the bosses met in the storm woods. */
import { PixelPainter } from '../pixelPainter';
import { bossEye, bothSides, flame, limb, poly, sweatDrop, type BossPose, type Point } from './sharedSprites';

export function drawIronMolePainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(48, 48);
  const lift = pose === 'panic' ? 4 : 0;

  // Barrel body in dark velvet
  p.ellipse(24, 30, 15.5, 13.5, '#2f2a44');
  p.ellipse(23.4, 28.6, 14, 12, '#4b4468');
  p.ellipse(19, 23, 8, 6, '#6a6190');
  p.ellipse(24, 35, 9, 7.5, '#8d84a8');
  p.ellipse(24, 34, 7.4, 6, '#b3abc9');

  // Miner's harness with a glowing buckle
  poly(p, [[11, 27], [14, 25], [26, 38], [23, 40]], '#6e3f1d');
  poly(p, [[37, 27], [34, 25], [22, 38], [25, 40]], '#6e3f1d');
  p.line(12, 27, 24, 39, '#b87a42');
  p.ellipse(24, 38, 2.8, 2.8, '#c77f12');
  p.ellipse(24, 38, 1.6, 1.6, '#7dfff0');

  // Feet
  bothSides(24, (x) => {
    p.ellipse(x(8), 42, 4.6, 2, '#e08c9c');
    for (const toe of [5, 8, 11]) p.px(x(toe), 43, '#fff0e0');
  });

  // Head: velvet cheeks and a pink star nose
  const headY = pose === 'nibble' ? 21 : 19.5;
  p.ellipse(24, headY, 11, 8.6, '#2f2a44');
  p.ellipse(24, headY - 0.6, 10, 7.4, '#5b5380');
  p.ellipse(24, headY + 5, 6, 4, '#8d84a8');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    limb(p, [[24, headY + 4], [24 + Math.cos(a) * 4.6, headY + 4 + Math.sin(a) * 3.8]], 1.2, 0.8, '#ff8fa8');
  }
  p.ellipse(24, headY + 4, 2.4, 2, '#ffc2ce');
  p.px(23, headY + 4, '#7a2a40');
  p.px(25, headY + 4, '#7a2a40');
  if (pose !== 'normal') {
    p.ellipse(24, headY + 9.4, 3, 1.4, '#3a1024');
  }
  p.rect(22, Math.round(headY + 8.6), 2, 2, '#ffffff');
  p.rect(25, Math.round(headY + 8.6), 2, 2, '#ffffff');

  // Riveted iron helmet with a drill on top
  poly(p, [[12, headY - 2], [13, headY - 8], [18, headY - 12], [30, headY - 12], [35, headY - 8], [36, headY - 2]], '#5d6b7c');
  poly(p, [[14, headY - 4], [15, headY - 8], [19, headY - 11], [28, headY - 11], [31, headY - 8], [32, headY - 4]], '#94a5b5');
  poly(p, [[16, headY - 6], [17, headY - 9], [20, headY - 11], [22, headY - 11], [20, headY - 6]], '#dbe6ee');
  p.rect(11, headY - 3, 27, 3, '#46525f');
  p.rect(11, headY - 3, 27, 1, '#a9b9c7');
  for (const x of [13, 18, 30, 35]) p.px(x, headY - 2, '#e8f1f7');
  poly(p, [[20, headY - 12], [28, headY - 12], [24, 1]], '#c9862a');
  poly(p, [[21, headY - 12], [24, headY - 12], [24, 2]], '#ffd27a');
  const drillH = headY - 13;
  for (let i = 0; i < 3; i++) {
    const y = headY - 13 - (i * drillH) / 3.4;
    p.line(21 + i, y, 27 - i, y - 2, '#7a4710');
  }

  // Storm lamp on the brow
  p.ellipse(24, headY - 5, 3.2, 3, '#46525f');
  p.ellipse(24, headY - 5, 2.2, 2.1, '#7dfff0');
  p.px(23, headY - 6, '#ffffff');

  // Small fierce eyes
  bothSides(24, (_, side) => {
    bossEye(p, side < 0 ? 16 : 30, Math.round(headY + 1), pose, {
      iris: '#7dfff0',
      glint: '#ffffff',
      lid: '#1c182c',
      size: 3,
      inward: side < 0 ? 1 : -1,
    });
  });

  // Giant iron claws
  bothSides(24, (x) => {
    limb(p, [[x(12), 26], [x(17), 30 - lift]], 4.2, 4, '#2f2a44');
    limb(p, [[x(12), 25], [x(17), 29 - lift]], 3, 2.8, '#5b5380');
    p.ellipse(x(17.4), 31 - lift, 5, 4.2, '#46525f');
    p.ellipse(x(17), 30 - lift, 4, 3, '#94a5b5');
    p.px(x(18), 29 - lift, '#e8f1f7');
    for (const [root, tip] of [[13.5, 11], [17.5, 17], [21, 22]]) {
      const top = 33 - lift;
      poly(p, [[x(root - 1), top], [x(root + 1), top], [x(tip), top + 9]], '#a7b8c6');
      p.line(x(root), top, x(tip), top + 7, '#f4fafd');
    }
  });

  // Sparks along the drill
  for (const [x, y] of [[17, 3], [18, 2], [31, 5], [32, 4], [32, 3]]) p.px(x, y, '#7dfff0');
  if (pose === 'panic') sweatDrop(p, 40, 14);

  p.outline('#15111f');
  return p;
}

export function drawCursedScarecrowPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(48, 48);
  const droop = pose === 'panic' ? -4 : 0;
  const armY = 27;

  // Stake planted in the furrow
  p.rect(23, 34, 3, 10, '#5c3a1c');
  p.rect(23, 34, 1, 10, '#93622f');
  p.ellipse(24.5, 43.6, 7, 1.8, '#5a3318');
  p.ellipse(24, 43, 5, 1, '#8a5428');

  // Sickle raised in the left hand
  const gripY = armY + droop;
  p.line(5, gripY + 9, 5, gripY - 7, '#93622f');
  p.line(6, gripY + 9, 6, gripY - 7, '#5c3a1c');
  const blade: Point[] = [[6, gripY - 7], [2, gripY - 13], [6, gripY - 19], [13, gripY - 20]];
  limb(p, blade, 1.7, 0.7, '#7e93a6');
  limb(p, blade.map(([x, y]) => [x + 0.6, y + 0.4]), 0.9, 0.7, '#e6f3fa');

  // Ragged sleeves on a crossbar, straw for hands
  bothSides(24.5, (x) => {
    for (const [dx, dy] of [[20, -4], [22, -2], [22, 1], [21, 4], [18, 5]]) {
      p.line(x(16), gripY, x(dx), gripY + dy, '#d9a63c');
      p.px(x(dx), gripY + dy, '#fff0a8');
    }
    poly(p, [[x(5), armY - 3], [x(16), gripY - 3], [x(17), gripY + 3], [x(14), gripY + 7], [x(12), gripY + 4], [x(9), gripY + 7], [x(5), armY + 6]], '#43264f');
    poly(p, [[x(5), armY - 2], [x(15), gripY - 2], [x(15), gripY + 1], [x(5), armY + 2]], '#6e4180');
    p.rect(Math.round(Math.min(x(12), x(9))), gripY + 1, 3, 3, '#b0713a');
  });

  // Torn coat over a straw belly
  poly(p, [[16, 24], [33, 24], [35, 34], [37, 41], [32, 38], [30, 42], [26, 37], [22, 42], [19, 38], [13, 41], [14, 33]], '#43264f');
  poly(p, [[17, 25], [27, 25], [27, 35], [22, 39], [19, 35], [15, 38], [16, 32]], '#6e4180');
  poly(p, [[21, 25], [28, 25], [27, 35], [24, 38], [22, 35]], '#d9a63c');
  for (const [x, y] of [[23, 27], [25, 29], [23, 35], [25, 35]]) p.line(x, y, x + 1, y + 2, '#fff0a8');
  p.rect(16, 32, 18, 2, '#a86c39');
  p.rect(24, 31, 3, 4, '#ffd763');
  p.rect(17, 28, 3, 3, '#4f7f86');
  p.px(18, 29, '#a6dfe4');

  // Red scarf
  p.ellipse(24.5, 24.4, 8, 2.4, '#9c2a2a');
  p.ellipse(24, 23.8, 7, 1.4, '#dc5140');
  poly(p, [[29, 24], [34, 26], [32, 32], [29, 30]], '#9c2a2a');
  p.line(30, 25, 32, 30, '#dc5140');

  // Burlap head, cursed light behind the holes
  const headY = pose === 'nibble' ? 17.5 : 16.5;
  p.ellipse(24.5, headY, 8.6, 7.6, '#a87a3e');
  p.ellipse(24, headY - 0.6, 7.6, 6.6, '#dbb06a');
  p.ellipse(21.5, headY - 1, 3.6, 3.6, '#efd196');
  p.line(31, headY - 2, 30, headY + 4, '#8a5f2c');
  const glow = pose === 'panic' ? '#e9ffd0' : '#a4ff4a';
  bothSides(24.5, (x) => {
    if (pose === 'nibble') {
      p.rect(Math.round(Math.min(x(6), x(2))), headY + 0.4, 5, 2, '#2a1530');
      p.rect(Math.round(Math.min(x(5), x(3))), headY + 1, 3, 1, glow);
      return;
    }
    const brow = pose === 'panic' ? headY - 5 : headY - 1;
    poly(p, [[x(2.5), brow], [x(6.5), headY - 3], [x(6.5), headY + 1], [x(3.5), headY + 1]], '#2a1530');
    p.rect(Math.round(Math.min(x(5.5), x(4.5))), headY - 1, 2, 2, glow);
    p.px(x(5), headY - 1, '#ffffff');
  });
  p.rect(24, headY + 1.5, 2, 1, '#2a1530');

  // Stitched grin
  const mouth: Point[] = [[18, headY + 3], [21, headY + 4.6], [24, headY + 5], [28, headY + 4.6], [31, headY + 3]];
  if (pose === 'panic') {
    p.ellipse(24.5, headY + 5, 4, 1.7, '#2a1530');
    p.rect(22, headY + 5, 5, 1, glow);
  } else {
    mouth.slice(1).forEach(([x, y], i) => p.line(mouth[i][0], mouth[i][1], x, y, '#2a1530'));
    for (const [x, y] of [[20, 4], [23, 5], [26, 5], [29, 4]]) {
      p.line(x, headY + y - 1, x, headY + y + 1, '#2a1530');
    }
  }

  // Tall crooked hat, with a crow's feather
  const hat = headY - (pose === 'panic' ? 8 : 6);
  poly(p, [[17, hat], [20, hat - 6], [26, hat - 9], [33, hat - 9], [39, hat - 5], [33, hat - 6], [30, hat - 4], [32, hat]], '#4a2c14');
  poly(p, [[19, hat - 1], [21, hat - 5], [26, hat - 8], [32, hat - 8], [28, hat - 5], [26, hat - 1]], '#7a4c22');
  p.rect(17, hat - 2, 16, 2, '#9c2a2a');
  p.ellipse(24.5, hat + 0.6, 13.5, 2.1, '#4a2c14');
  p.ellipse(23.5, hat, 11.5, 1.2, '#95622e');
  p.line(18, hat - 2, 13, hat - 7, '#2f2f54');
  p.line(19, hat - 2, 14, hat - 7, '#6b6fae');
  if (pose === 'panic') sweatDrop(p, 36, 15);

  p.outline('#1e0f16');
  // Will-o'-the-wisps circling the stake
  flame(p, 9, 41, 6, ['#4f9a2a', '#a4ff4a', '#f1ffd8']);
  flame(p, 40, 39, 5, ['#4f9a2a', '#a4ff4a', '#f1ffd8']);
  return p;
}
