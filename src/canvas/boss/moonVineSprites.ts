/** Sprites of the bosses met on the evening slopes and among the moon vines. */
import { PixelPainter } from '../pixelPainter';
import { bossEye, bothSides, limb, poly, sweatDrop, type BossPose, type Point } from './sharedSprites';

export function drawGildedStagPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const headX = 25;
  const headY = pose === 'nibble' ? 18 : 16;

  // Far legs, then slender near legs with cream socks
  for (const [x, dark] of [[11, true], [24, true], [6, false], [20, false]] as const) {
    limb(p, [[x + 1, 24], [x + 1, 28], [x, 33]], dark ? 1.6 : 2.4, 1, dark ? '#8a4d12' : '#c47a1c');
    p.rect(x - 1, 30, 2, 4, dark ? '#c9ae7c' : '#fff0c9');
    p.rect(x - 1, 34, 3, 2, '#5c3018');
  }

  // Tail and golden body dappled with light
  p.ellipse(4, 18, 2, 3, '#fff0c9');
  p.ellipse(13.6, 22, 10.2, 5.2, '#a8620f');
  p.ellipse(13.2, 21, 9.2, 4.2, '#e0982a');
  p.ellipse(11.6, 19, 6.4, 1.8, '#ffc954');
  for (const [x, y] of [[6, 20], [9, 18], [10, 22], [13, 19], [15, 23]]) p.rect(x, y, 2, 1, '#fff3c4');

  // Proud neck and cream ruff
  limb(p, [[20, 22], [headX, headY + 1]], 5.4, 4, '#a8620f');
  limb(p, [[20, 21], [headX, headY]], 4.4, 3.2, '#e0982a');
  poly(p, [[21, 20], [29, 19], [28, 23], [25, 29], [22, 25]], '#e8cf9a');
  poly(p, [[22, 20], [28, 19], [26, 24], [25, 27]], '#fff6df');

  // Branching antlers, tipped with light
  bothSides(headX, (x) => {
    const beam: Point[] = [[x(2), headY - 5], [x(6), headY - 8], [x(10), headY - 10], [x(11), headY - 15]];
    const tines: Point[][] = [
      [[x(4), headY - 7], [x(4), headY - 12]],
      [[x(7), headY - 9], [x(7), headY - 15]],
      [[x(9), headY - 9], [x(14), headY - 11]],
    ];
    limb(p, beam, 1.4, 0.8, '#b8741a');
    for (const tine of tines) limb(p, tine, 1, 0.8, '#b8741a');
    for (const path of [beam, ...tines]) {
      path.slice(1).forEach(([px, py], i) => p.line(path[i][0], path[i][1], px, py, '#ffe27a'));
      const [tx, ty] = path[path.length - 1];
      p.px(tx, ty, '#ffffff');
    }
  });

  // Head: leaf ears, long pale muzzle, amber star on the brow
  const ear = pose === 'panic' ? -2 : 0;
  bothSides(headX, (x) => {
    poly(p, [[x(3), headY - 3], [x(9), headY - 4 + ear], [x(8), headY - 1 + ear], [x(4), headY]], '#c47a1c');
    p.line(x(4), headY - 2, x(8), headY - 3 + ear, '#ffd9a8');
  });
  p.ellipse(headX, headY - 0.5, 4.8, 4.8, '#c47a1c');
  p.ellipse(headX, headY - 1, 4, 4, '#f0ad3a');
  p.ellipse(headX, headY + 4, 3, 3.4, '#e8cf9a');
  p.ellipse(headX, headY + 3.6, 2.3, 2.8, '#fff6df');
  p.rect(headX - 1, headY + 5, 3, 2, '#3a1a10');
  p.px(headX - 1, headY + 5, '#a07060');
  p.ellipse(headX, headY - 3, 1.2, 1.6, '#fff9d6');
  bothSides(headX, (x, side) => {
    bossEye(p, side < 0 ? headX - 4 : headX + 3, headY - 1, pose, {
      iris: '#2f1a10',
      glint: '#ffffff',
      lid: '#7a4210',
      size: 2,
      inward: side < 0 ? 1 : -1,
    });
    if (pose === 'nibble') p.line(x(2), headY + 7, x(5), headY + 6, '#7fc04a');
  });
  if (pose === 'panic') {
    p.rect(headX - 1, headY + 7, 3, 1, '#a83a3a');
    sweatDrop(p, 13, 13);
  }

  p.outline('#331705');
  return p;
}

export function drawStoneTortoisePainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const tuck = pose === 'panic' ? 3 : 0; // Pulls its head in

  // Neck and tail under the shell
  limb(p, [[22, 28], [32 - tuck, 24]], 4.4, 3.8, '#5a5b45');
  poly(p, [[5, 29], [0, 33], [6, 32]], '#7f8062');

  // Pillar legs with stone nails, the far ones in the shade
  for (const x of [11, 20]) p.rect(x, 28, 4, 6, '#4a4b38');
  for (const x of [4, 24]) {
    p.rect(x, 28, 6, 7, '#7f8062');
    p.rect(x, 28, 2, 6, '#a3a47f');
    p.rect(x, 34, 6, 2, '#5a5b45');
    p.rect(x + 1, 34, 1, 2, '#f2ecd2');
    p.rect(x + 4, 34, 1, 2, '#f2ecd2');
  }

  // Domed shell of rock slabs
  poly(p, [[2, 28], [3, 19], [7, 12], [13, 8], [20, 8], [26, 12], [30, 19], [31, 28]], '#4d5160');
  poly(p, [[4, 26], [5, 18], [9, 12], [14, 9], [19, 9], [25, 13], [28, 19], [29, 26]], '#737988');
  poly(p, [[12, 12], [19, 11], [22, 16], [18, 21], [11, 20], [9, 16]], '#9aa0ad');
  poly(p, [[12, 12], [18, 12], [19, 14], [11, 16]], '#c2c7cf');
  poly(p, [[7, 17], [9, 20], [7, 25], [4, 25], [5, 19]], '#8b919f');
  poly(p, [[11, 22], [18, 23], [18, 26], [9, 26]], '#8b919f');
  poly(p, [[24, 16], [27, 20], [28, 25], [21, 25], [20, 22]], '#8b919f');
  p.line(24, 16, 27, 20, '#b4bac4');
  p.line(11, 22, 17, 23, '#b4bac4');

  // Amber glowing through the cracks
  const crack = pose === 'panic' ? '#ffe27a' : '#f5a623';
  p.line(9, 16, 11, 20, crack);
  p.line(11, 21, 18, 22, crack);
  p.line(18, 22, 23, 16, crack);
  p.line(23, 16, 20, 11, crack);
  p.px(18, 22, '#fff6c2');
  p.px(11, 21, '#fff6c2');
  p.rect(2, 27, 30, 2, '#3b3e4a');
  p.rect(3, 27, 28, 1, '#aeb3bd');

  // Moss, flowers and a young tree rooted on top
  p.ellipse(8.5, 12.5, 4.4, 2, '#4f8a35');
  p.ellipse(24, 12.5, 4, 1.8, '#4f8a35');
  p.ellipse(15.5, 8.5, 6.6, 2, '#6cb045');
  p.rect(5, 14, 1, 4, '#4f8a35');
  p.rect(27, 14, 1, 3, '#4f8a35');
  p.px(8, 11, '#ffb0d8');
  p.px(24, 11, '#ffe27a');
  limb(p, [[14, 8], [16, 6], [19, 4]], 1.1, 0.8, '#7a4a26');
  p.line(15, 6, 12, 4, '#7a4a26');
  p.ellipse(11, 3.4, 3.4, 1.8, '#4f9a3c');
  p.ellipse(19.6, 2.8, 4.4, 2, '#4f9a3c');
  p.ellipse(10.4, 2.8, 2, 1, '#93d863');
  p.ellipse(18.6, 2, 2.8, 1, '#93d863');

  // Old wrinkled head with a mossy beard
  const headX = 33 - tuck;
  const headY = pose === 'nibble' ? 22.5 : 21;
  p.ellipse(headX, headY, 6.6, 6.2, '#1d1f1c');
  p.ellipse(headX, headY, 5.6, 5.2, '#76775a');
  p.ellipse(headX - 0.3, headY - 0.7, 4.8, 4.3, '#a9aa82');
  p.ellipse(headX - 1, headY - 2.8, 3, 1.5, '#d0d1a6');
  poly(p, [[headX + 2, headY], [headX + 6, headY + 1], [headX + 5, headY + 3], [headX + 1, headY + 3]], '#b5a878');
  poly(p, [[headX - 2, headY + 4], [headX + 4, headY + 4], [headX + 2, headY + 10], [headX, headY + 8]], '#4f8a35');
  p.line(headX - 1, headY + 5, headX + 1, headY + 8, '#93d863');
  p.line(headX + 2, headY + 5, headX + 2, headY + 7, '#93d863');
  if (pose === 'nibble') p.ellipse(headX + 4, headY + 3, 2, 1, '#93d863');
  else p.line(headX - 1, headY + 3, headX + 5, headY + 2, '#2f3024');
  bossEye(p, headX, Math.round(headY - 1), pose, {
    iris: '#ffb52e',
    glint: '#fff6c2',
    lid: '#2f3024',
    size: 2,
    inward: 1,
  });
  if (pose === 'panic') sweatDrop(p, 34, 14);

  p.outline('#1d1f1c');
  return p;
}

export function drawMistWolfPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const bristle = pose === 'panic' ? 2 : 0;

  // Smoky tail rising on the left
  const tail: Point[] = [[12, 31], [4, 28], [4, 19], [8, 13 - bristle]];
  limb(p, tail, 4.6, 1.4, '#53618f');
  limb(p, tail.map(([x, y]) => [x + 0.6, y - 0.8]), 3, 0.8, '#8ea3cf');
  p.ellipse(8, 12 - bristle, 1.6, 2, '#e4efff');

  // Haunches and shaggy chest
  p.ellipse(14.5, 28, 8, 7, '#3d4870');
  p.ellipse(14, 27, 6.8, 5.8, '#5f70a1');
  poly(p, [[14, 18], [31, 18], [34, 27], [29, 36], [17, 36], [12, 27]], '#3d4870');
  poly(p, [[16, 19], [30, 19], [31, 26], [27, 34], [19, 34], [15, 27]], '#6f82b5');
  poly(p, [[17, 21], [29, 21], [28, 27], [25, 29], [23, 34], [21, 29], [18, 27]], '#c3d3f0');
  poly(p, [[19, 22], [27, 22], [25, 27], [23, 31], [21, 27]], '#f2f7ff');

  // Front legs
  bothSides(23, (x) => {
    limb(p, [[x(6), 27], [x(6), 34]], 2.6, 2, '#5f70a1');
    p.ellipse(x(6), 34.6, 2.8, 1.5, '#c3d3f0');
  });

  // Head: tall ears, ragged cheeks, narrow muzzle
  const headY = pose === 'nibble' ? 16 : 14.5;
  bothSides(23, (x) => {
    poly(p, [[x(3), headY - 5], [x(8), headY - 13 - bristle / 2], [x(10), headY - 2]], '#3d4870');
    poly(p, [[x(5), headY - 5], [x(8), headY - 10 - bristle / 2], [x(8), headY - 4]], '#d79ac4');
    poly(p, [[x(5), headY - 3], [x(12), headY + 1], [x(10), headY + 3], [x(12), headY + 6], [x(4), headY + 8]], '#3d4870');
    poly(p, [[x(5), headY - 1], [x(10), headY + 1], [x(8), headY + 3], [x(10), headY + 5], [x(4), headY + 6]], '#a9bce2');
  });
  p.ellipse(23, headY, 8, 6.4, '#5f70a1');
  p.ellipse(23, headY - 1, 6.8, 5, '#8ea3cf');
  poly(p, [[22, headY - 7], [24, headY - 7], [25, headY], [21, headY]], '#4a5785');
  p.ellipse(23, headY + 5, 4, 4, '#c3d3f0');
  p.ellipse(23, headY + 4.4, 3.2, 3.2, '#f2f7ff');
  p.rect(22, Math.round(headY + 3), 3, 2, '#1a1f38');
  p.px(22, Math.round(headY + 3), '#7f8fc0');
  bothSides(23, (_, side) => {
    bossEye(p, side < 0 ? 17 : 27, Math.round(headY - 1), pose, {
      iris: '#7dfff0',
      glint: '#ffffff',
      lid: '#232b4a',
      size: 3,
      inward: side < 0 ? 1 : -1,
    });
  });
  const jawY = Math.round(headY + 7);
  if (pose === 'nibble') {
    p.rect(21, jawY, 5, 1, '#1a1f38');
  } else {
    p.rect(20, jawY - 1, 7, 3, '#1a1f38');
    p.rect(22, jawY + 1, 3, 1, '#e8708f');
    p.rect(20, jawY - 1, 1, 2, '#ffffff');
    p.rect(26, jawY - 1, 1, 2, '#ffffff');
  }
  if (pose === 'panic') sweatDrop(p, 34, 9);

  p.outline('#141830');

  // Mist rolling over the paws, left without an outline
  for (const [x, y, rx] of [[5, 36, 5], [14, 37, 7], [25, 37.4, 8], [35, 36, 4.6]]) {
    p.ellipse(x, y, rx, 1.8, '#a9bce2');
    p.ellipse(x - 1, y - 0.6, rx * 0.7, 1, '#e4efff');
  }
  for (const [x, y] of [[35, 24], [36, 23], [37, 23], [2, 15], [3, 14]]) p.px(x, y, '#c3d3f0');
  return p;
}

export function drawHornetQueenPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(40, 40);
  const beat = pose === 'panic' ? -3 : pose === 'nibble' ? 1 : 0;

  // Two pairs of veined wings
  bothSides(20, (x) => {
    poly(p, [[x(4), 19], [x(12), 6 + beat], [x(18), 5 + beat], [x(19), 11 + beat], [x(14), 18]], '#e8a05c');
    poly(p, [[x(5), 18], [x(12), 8 + beat], [x(17), 7 + beat], [x(17), 11 + beat], [x(13), 16]], '#ffe3b0');
    poly(p, [[x(4), 21], [x(15), 20], [x(17), 24], [x(12), 28]], '#e8a05c');
    poly(p, [[x(6), 22], [x(14), 21], [x(15), 24], [x(12), 26]], '#ffe3b0');
    p.line(x(5), 18, x(17), 8 + beat, '#d9803c');
    p.line(x(9), 15, x(16), 12 + beat, '#d9803c');
    p.line(x(6), 22, x(15), 24, '#d9803c');
  });

  // Striped abdomen down to the sting
  poly(p, [[13, 23], [27, 23], [28, 28], [25, 33], [20, 37], [15, 33], [12, 28]], '#d9731a');
  poly(p, [[14, 23], [25, 23], [25, 28], [22, 33], [19, 35], [15, 31], [13, 27]], '#ffb52e');
  p.rect(16, 24, 3, 8, '#ffe08a');
  p.rect(12, 25, 17, 2, '#35131a');
  p.rect(13, 29, 15, 2, '#35131a');
  p.rect(16, 33, 9, 1, '#35131a');
  p.rect(20, 36, 1, 4, '#ffe9c9');

  // Hooked legs
  bothSides(20, (x) => {
    limb(p, [[x(5), 20], [x(10), 22], [x(9), 28]], 1, 0.7, '#5a1f22');
    limb(p, [[x(5), 22], [x(8), 25], [x(7), 33]], 1, 0.7, '#5a1f22');
  });

  // Dark thorax in a royal fur collar
  p.ellipse(20, 21, 6.4, 3.4, '#5a1f22');
  p.ellipse(20, 19.6, 8, 2.4, '#d9bd96');
  p.ellipse(20, 19, 7.4, 1.8, '#fff6e3');

  // Heart-shaped head, antennae and crown
  const headY = pose === 'nibble' ? 12 : 11;
  bothSides(20, (x) => {
    limb(p, [[x(4), headY - 4], [x(8), headY - 9], [x(12), headY - 8 + beat]], 0.9, 0.7, '#35131a');
  });
  p.ellipse(20, headY, 8, 6, '#c4501a');
  p.ellipse(20, headY - 0.8, 7, 4.8, '#f5852a');
  p.ellipse(18, headY - 3, 3.4, 1.4, '#ffb866');
  poly(p, [[16, headY + 3], [24, headY + 3], [20, headY + 8]], '#f5852a');
  bothSides(20, (x, side) => {
    if (pose === 'normal') {
      poly(p, [[x(2), headY + 1], [x(7), headY - 3], [x(8), headY], [x(5), headY + 3]], '#8f1430');
      poly(p, [[x(3), headY + 1], [x(6), headY - 2], [x(7), headY], [x(5), headY + 2]], '#ff3d5e');
      p.px(x(5), headY - 0.5, '#ffd0d8');
      p.line(x(1), headY, x(8), headY - 4, '#35131a');
    } else {
      bossEye(p, side < 0 ? 14 : 24, Math.round(headY - 1), pose, {
        iris: '#ff3d5e',
        glint: '#ffd0d8',
        lid: '#35131a',
        size: 3,
        inward: side < 0 ? 1 : -1,
      });
    }
    // Hooked mandibles, closed while she feeds
    const bite = pose === 'nibble' ? 1 : 2;
    limb(p, [[x(4), headY + 4], [x(4), headY + 6], [x(bite), headY + 8]], 1, 0.7, '#35131a');
  });
  const crownY = Math.round(headY - 9);
  p.rect(16, crownY + 3, 9, 2, '#d98f18');
  for (const x of [16, 20, 24]) p.rect(x, crownY + (x === 20 ? 0 : 1), 1, 3, '#ffe27a');
  p.rect(16, crownY + 3, 9, 1, '#ffe27a');
  p.px(20, crownY + 4, '#ff3d5e');
  if (pose === 'panic') sweatDrop(p, 30, 13);

  p.outline('#260b10');
  return p;
}
