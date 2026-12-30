/** Sprites of the bosses met around the pond of stars. */
import { PixelPainter } from '../pixelPainter';
import { bossEye, bothSides, limb, poly, sweatDrop, type BossPose, type Point } from './sharedSprites';

const BOLT: readonly Point[] = [[0, 0], [3, 0], [1, 4], [4, 4], [-2, 11], [0, 6], [-3, 6]];

export function drawStormHeronPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(48, 48);
  const flare = pose === 'panic' ? -3 : pose === 'nibble' ? 2 : 0;

  // Far wing
  poly(p, [[24, 23], [33, 14 + flare], [45, 12 + flare], [41, 18 + flare], [43, 22 + flare], [37, 24], [36, 28], [28, 29]], '#24365c');
  poly(p, [[27, 23], [34, 16 + flare], [41, 14 + flare], [37, 19 + flare], [38, 22 + flare], [31, 26]], '#3d5a8f');

  // Long legs, one of them bent
  limb(p, [[21, 32], [21, 38], [20, 43]], 1.1, 0.9, '#e0912a');
  limb(p, [[25, 32], [29, 37], [26, 40]], 1.1, 0.9, '#b86a18');
  p.rect(16, 43, 9, 1, '#e0912a');
  p.px(18, 42, '#ffd27a');
  p.line(26, 40, 29, 41, '#b86a18');
  p.px(21, 38, '#ffd27a');

  // Tail and slate body
  poly(p, [[14, 27], [3, 34], [6, 35], [4, 38], [18, 32]], '#24365c');
  p.line(6, 34, 15, 29, '#6f93cc');
  p.ellipse(21, 27.5, 9.4, 6.4, '#24365c');
  p.ellipse(21.4, 26.6, 8.2, 5.4, '#4a6ba6');

  // S-shaped neck in white plumes
  const dip = pose === 'nibble' ? 5 : 0;
  const neck: Point[] = [[26, 27], [31, 22], [28, 16 + dip / 2], [27, 10 + dip], [31, 7 + dip]];
  limb(p, neck, 4.4, 2.8, '#8aa2c9');
  limb(p, neck.map(([x, y]) => [x + 0.4, y - 0.4]), 3.4, 2, '#eef5ff');
  for (const [x, y] of [[29, 20], [30, 24], [27, 14 + dip / 2]]) p.rect(x, y, 1, 2, '#4a6ba6');
  poly(p, [[25, 26], [33, 24], [31, 30], [29, 34], [27, 31], [25, 33]], '#eef5ff');
  p.line(28, 27, 28, 32, '#a9c1e6');

  // Head, black crest streaming back, dagger beak
  const hx = 32;
  const hy = 7 + dip;
  const crest = pose === 'panic' ? -4 : 0;
  poly(p, [[hx - 1, hy - 4], [hx - 14, hy - 3 + crest], [hx - 9, hy - 1 + crest / 2], [hx - 15, hy + 2 + crest / 2], [hx - 2, hy]], '#1b2444');
  p.line(hx - 12, hy - 2 + crest, hx - 3, hy - 2, '#5f7bd0');
  p.ellipse(hx, hy, 4.4, 3.6, '#eef5ff');
  poly(p, [[hx - 3, hy - 3], [hx + 3, hy - 3], [hx + 5, hy - 1], [hx - 3, hy - 1]], '#1b2444');
  const gape = pose === 'panic' ? 2 : 0;
  poly(p, [[hx + 3, hy - 1], [47, hy + 1 - gape], [hx + 3, hy + 1]], '#ffc23d');
  poly(p, [[hx + 3, hy + 2], [46, hy + 2 + gape], [hx + 3, hy + 3]], '#d9861c');
  p.line(hx + 4, hy, 43, hy + 1 - gape, '#ffeaa3');
  if (pose === 'normal') p.rect(hx - 4, hy, 7, 2, '#1b2444');
  bossEye(p, hx, pose === 'nibble' ? hy - 1 : hy, pose, { iris: '#ffe03d', glint: '#ffffff', lid: '#1b2444', size: 2, inward: 1 });

  // Near wing raised, storm cloud feathers with a bolt inside
  const tipY = 4 + flare;
  poly(p, [[24, 28], [20, 17], [13, 8 + flare], [4, tipY], [6, 10 + flare], [2, 11 + flare], [5, 17 + flare], [2, 19 + flare], [7, 24], [6, 27], [14, 30]], '#24365c');
  poly(p, [[22, 27], [18, 17], [12, 10 + flare], [7, 7 + flare], [8, 12 + flare], [6, 13 + flare], [8, 18 + flare], [7, 20 + flare], [11, 25], [15, 28]], '#4a6ba6');
  poly(p, [[21, 25], [17, 17], [11, 10 + flare], [13, 18], [16, 24]], '#8fb4e8');
  for (const [x0, y0, x1, y1] of [[8, 12, 14, 19], [8, 18, 14, 23], [10, 24, 16, 26]]) {
    p.line(x0, y0 + flare, x1, y1, '#24365c');
  }
  const bolt = BOLT.map(([x, y]): Point => [x + 13, y + 14]);
  poly(p, bolt, '#ffe03d');
  p.line(13, 15, 12, 19, '#ffffff');

  // Sparks around the feathers
  for (const [x, y] of [[43, 33], [44, 32], [43, 31], [44, 30], [10, 39], [9, 40], [10, 41]]) p.px(x, y, '#ffe03d');
  if (pose === 'panic') sweatDrop(p, 40, 12);

  p.outline('#0f1730');
  return p;
}

export function drawFrostBearPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(48, 48);
  const panic = pose === 'panic';

  // Ice spikes breaking out of the back
  bothSides(24, (x) => {
    for (const [root, top, tip, h] of [[6, 17, 9, 3], [11, 18, 17, 5], [15, 23, 22, 14]]) {
      poly(p, [[x(root - 3), top + 4], [x(tip), h], [x(root + 3), top + 5]], '#4fa9dc');
      poly(p, [[x(root - 2), top + 3], [x(tip), h + 1], [x(root), top + 4]], '#c9f4ff');
    }
  });

  // Mountain of a body
  p.ellipse(24, 31, 17, 13, '#6f94b8');
  p.ellipse(23.4, 30, 15.6, 11.8, '#b5d2e8');
  p.ellipse(24, 32, 10.4, 10, '#e2f1fa');
  p.ellipse(23.4, 30.4, 8, 7.4, '#ffffff');
  for (const [x, y] of [[18, 34], [22, 37], [27, 36], [30, 32], [21, 30]]) p.line(x, y, x + 1, y + 2, '#b5d2e8');

  // Hind feet with their pads
  bothSides(24, (x) => {
    p.ellipse(x(10), 40.4, 6, 3.6, '#6f94b8');
    p.ellipse(x(10), 39.8, 5, 2.8, '#d4e8f5');
    p.ellipse(x(10), 40.6, 2.4, 1.4, '#56708f');
    for (const toe of [6.6, 10, 13.4]) p.px(x(toe), 38.4, '#56708f');
  });

  // Heavy forepaws: resting, or thrown up in fear
  const pawY = panic ? 22 : pose === 'nibble' ? 28 : 32;
  bothSides(24, (x) => {
    const paw = pose === 'nibble' ? 7 : panic ? 17 : 15;
    limb(p, [[x(13), 23], [x(17), 27], [x(paw), pawY]], 5.4, 4.6, '#6f94b8');
    limb(p, [[x(13), 22], [x(16.6), 26], [x(paw), pawY - 0.6]], 4.4, 3.6, '#d4e8f5');
    for (const claw of [-3.4, 0, 3.4]) {
      p.rect(Math.round(x(paw + claw)), pawY + 2, 2, 3, '#ffffff');
      p.rect(Math.round(x(paw + claw)), pawY + 5, 1, 2, '#7fd9ff');
    }
  });

  // Broad head in a frozen mane
  const headY = pose === 'nibble' ? 17 : 15.5;
  bothSides(24, (x) => {
    p.ellipse(x(8.6), headY - 6.4, 3.4, 3.4, '#6f94b8');
    p.ellipse(x(8.6), headY - 6, 2, 2, '#8fb0e0');
    poly(p, [[x(6), headY - 2], [x(13), headY + 1], [x(11), headY + 4], [x(12), headY + 8], [x(5), headY + 9]], '#b5d2e8');
  });
  p.ellipse(24, headY, 10.6, 8.6, '#6f94b8');
  p.ellipse(23.7, headY - 0.6, 9.6, 7.6, '#d4e8f5');
  p.ellipse(22.5, headY - 4, 6, 3, '#ffffff');

  // Muzzle and jaws
  p.ellipse(24, headY + 4.4, 5.6, 4.4, '#9dbdd8');
  p.ellipse(24, headY + 3.8, 4.8, 3.6, '#ffffff');
  p.rect(22, headY + 1, 5, 2, '#24344f');
  p.rect(23, headY + 3, 3, 1, '#24344f');
  p.px(22, headY + 1, '#8fb0e0');
  if (pose === 'nibble') {
    p.line(21, headY + 6, 27, headY + 6, '#24344f');
  } else {
    p.ellipse(24, headY + 6.6, 4, panic ? 2.4 : 2, '#4a1a34');
    p.rect(23, Math.round(headY + 8), 3, 1, '#e8708f');
    p.rect(21, Math.round(headY + 5), 1, 3, '#ffffff');
    p.rect(27, Math.round(headY + 5), 1, 3, '#ffffff');
  }

  // Frozen beard
  p.ellipse(24, headY + 9.6, 6, 1.4, '#ffffff');
  for (const [x, h] of [[19, 3], [22, 5], [25, 6], [28, 4]]) {
    p.rect(x, headY + 10, 2, h - 1, '#c9f4ff');
    p.rect(x, headY + 10, 1, h, '#4fb8ec');
  }

  // Icy stare
  bothSides(24, (_, side) => {
    if (panic) p.ellipse(side < 0 ? 18 : 29, headY + 0.4, 4.4, 4.2, '#9dbdd8');
    bossEye(p, side < 0 ? 17 : 28, Math.round(headY - 1), pose, {
      iris: '#38c8ff',
      glint: '#ffffff',
      lid: '#2c4668',
      size: 3,
      inward: side < 0 ? 1 : -1,
    });
  });

  // Crown of ice shards
  for (const [x, h] of [[18, 4], [21, 6], [24, 9], [27, 6], [30, 4]]) {
    const base = Math.round(headY - 6);
    poly(p, [[x - 1, base], [x + 1, base], [x, base - h]], '#7fd9ff');
    p.line(x, base, x, base - h + 1, '#e3fbff');
  }
  if (panic) sweatDrop(p, 36, 8);

  p.outline('#1a2a44');
  return p;
}
