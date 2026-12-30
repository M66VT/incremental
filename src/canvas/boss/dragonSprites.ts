/** Sprite of the Amber Dragon, the last boss. */
import { PixelPainter } from '../pixelPainter';
import { bossEye, limb, poly, sweatDrop, type BossPose, type Point } from './sharedSprites';

const SHADE = '#7a2408';
const SCALE = '#c4530f';
const LIGHT = '#f08a1f';
const GOLD = '#ffc53d';
const PALE = '#fff0a8';
const HORN = '#f3e3c0';

/** Batlike wing: arm bone, then a glowing amber skin stretched between three fingers. */
function drawWing(
  p: PixelPainter,
  shoulder: Point,
  wrist: Point,
  fingers: readonly Point[],
  skin: readonly [string, string],
): void {
  const edge: Point[] = [];
  fingers.forEach((tip, i) => {
    edge.push(tip);
    const next = fingers[i + 1] ?? shoulder;
    // The skin sags between two fingers
    edge.push([(tip[0] + next[0]) / 2 + (wrist[0] - (tip[0] + next[0]) / 2) * 0.24, (tip[1] + next[1]) / 2 + (wrist[1] - (tip[1] + next[1]) / 2) * 0.24]);
  });
  poly(p, [shoulder, wrist, ...edge], skin[0]);
  const inner = edge.map(([x, y]): Point => [x + (wrist[0] - x) * 0.3, y + (wrist[1] - y) * 0.3]);
  poly(p, [[(shoulder[0] + wrist[0]) / 2, (shoulder[1] + wrist[1]) / 2], wrist, ...inner], skin[1]);
  for (const [x, y] of fingers) {
    limb(p, [wrist, [x, y]], 1.1, 0.7, SHADE);
    p.line(wrist[0], wrist[1], x, y, SCALE);
    p.px(x, y, HORN);
  }
  limb(p, [shoulder, wrist], 2.4, 1.5, SHADE);
  limb(p, [[shoulder[0], shoulder[1] - 1], [wrist[0], wrist[1] - 0.4]], 1.4, 0.8, LIGHT);
  poly(p, [[wrist[0] - 1, wrist[1]], [wrist[0] + 1, wrist[1]], [wrist[0], wrist[1] - 5]], HORN);
}

/** Cut amber crystal standing on (x, y), leaning by `lean`. */
function crystal(p: PixelPainter, x: number, y: number, h: number, lean: number): void {
  poly(p, [[x - 2, y], [x - 1 + lean, y - h + 2], [x + lean, y - h], [x + 2, y]], '#e8861a');
  p.line(x - 1, y, x - 1 + lean, y - h + 2, PALE);
}

export function drawAmberDragonPainter(pose: BossPose): PixelPainter {
  const p = new PixelPainter(56, 56);
  const panic = pose === 'panic';
  const beat = panic ? -3 : pose === 'nibble' ? 3 : 0;

  drawWing(p, [34, 28], [41, 15 + beat / 2], [[54, 18 + beat], [54, 31 + beat], [46, 38]], ['#6b260a', '#8f3a0e']);
  drawWing(p, [20, 27], [13, 8 + beat], [[2, 4 + beat], [1, 19 + beat], [6, 32]], ['#d9761a', '#ffb52e']);

  // Tail sweeping round the feet, ending in a crystal
  const tail: Point[] = [[22, 43], [11, 47], [4, 43], [5, 36]];
  limb(p, tail, 5, 1.7, SHADE);
  limb(p, tail.map(([x, y]) => [x, y - 1]), 3.8, 1, SCALE);
  for (const [x, y] of [[15, 41], [9, 42], [4, 39]]) crystal(p, x, y, 5, -1);
  poly(p, [[5, 37], [1, 33], [5, 26], [9, 33]], '#e8861a');
  poly(p, [[5, 35], [3, 33], [5, 28], [6, 33]], PALE);

  // Haunch, body and shoulders
  p.ellipse(19, 41, 8.4, 7.4, SHADE);
  p.ellipse(18.6, 40, 7.2, 6.2, SCALE);
  p.ellipse(17, 37.6, 4.4, 3, LIGHT);
  p.ellipse(28, 37, 11.4, 11, SHADE);
  p.ellipse(27.6, 36, 10.2, 10, SCALE);

  // Curved neck rising to the head
  const dip = pose === 'nibble' ? 3 : 0;
  const neck: Point[] = [[27, 34], [23, 25], [25, 17 + dip], [32, 13 + dip]];
  limb(p, neck, 7.4, 4, SHADE);
  limb(p, neck.map(([x, y]) => [x + 0.2, y - 0.6]), 6.2, 3, SCALE);
  limb(p, [[20, 28], [20.6, 22], [23.6, 15 + dip]], 1.6, 1.1, LIGHT);

  // Golden plates from throat to belly
  const plates: Point[] = [[31, 18 + dip], [28, 23], [29.6, 29], [32, 36], [31, 43]];
  limb(p, plates, 2.2, 6, '#c9781a');
  limb(p, plates.map(([x, y]) => [x + 0.5, y]), 1.4, 5, GOLD);
  for (const [x, y, w] of [[27, 21, 4], [26, 25, 5], [27, 41, 10], [28, 45, 8]]) p.rect(x, y, w, 1, '#c9781a');

  // The heart of the Vale beating in the chest
  p.ellipse(31.5, 33.5, 5, 5.4, '#a83f08');
  p.ellipse(31.5, 33.5, 4, 4.4, panic ? '#ffffff' : '#ff9a1f');
  poly(p, [[31, 30], [34, 33], [32, 37], [29, 33]], PALE);
  p.px(31, 32, '#ffffff');

  // Dorsal crystals down the nape
  for (const [x, y, h] of [[21, 14, 6], [17, 21, 7], [17, 28, 7]]) crystal(p, x, y + (y < 20 ? dip : 0), h, -3);

  // Strong forelegs and hind foot, ivory talons
  for (const [x0, x1, main] of [[37, 40, SCALE], [23, 21, LIGHT]] as const) {
    limb(p, [[x0, 36], [x1, 42], [x1, 47]], 3.8, 2.8, SHADE);
    limb(p, [[x0 - 0.4, 35.6], [x1 - 0.4, 41.6], [x1 - 0.4, 46]], 2.7, 1.8, main);
    p.ellipse(x1, 48, 4.2, 1.7, SCALE);
    for (const toe of [-3, 0, 3]) p.rect(x1 + toe, 48, 1, 2, HORN);
  }
  p.ellipse(12.6, 48, 4.4, 1.7, SHADE);
  for (const toe of [-3, 0, 3]) p.rect(12 + toe, 48, 1, 2, HORN);

  drawHead(p, 34, 12 + dip, pose);

  if (panic) sweatDrop(p, 47, 5);
  p.outline('#2e0c05');
  // Amber motes drifting from the wings
  for (const [x, y] of [[9, 1], [25, 2], [51, 37], [47, 41], [53, 44], [2, 51]]) p.px(x, y, GOLD);
  return p;
}

function drawHead(p: PixelPainter, x: number, y: number, pose: BossPose): void {
  // Swept horns: the living crown
  for (const [dx, dy, tx, ty] of [[-1, -3, -11, -8], [2, -4, -5, -12]]) {
    const horn: Point[] = [[x + dx, y + dy], [x + (dx + tx) / 2 - 1, y + (dy + ty) / 2 + 1], [x + tx, y + ty]];
    limb(p, horn, 1.9, 0.7, '#b98e58');
    limb(p, horn.map(([hx, hy]) => [hx, hy - 0.5]), 1, 0.7, HORN);
  }

  // Lower jaw, open on a glow of embers
  const jaw = pose === 'nibble' ? 0 : pose === 'panic' ? 4 : 3;
  poly(p, [[x - 2, y + 2], [x + 4, y + 4 + jaw / 2], [x + 14, y + 4 + jaw], [x + 12, y + 6 + jaw], [x + 2, y + 7], [x - 3, y + 6]], SHADE);
  poly(p, [[x, y + 4], [x + 4, y + 5 + jaw / 2], [x + 11, y + 5 + jaw], [x + 2, y + 6]], GOLD);
  if (jaw > 0) {
    poly(p, [[x + 2, y + 3], [x + 14, y + 3], [x + 12, y + 3 + jaw], [x + 5, y + 3 + jaw / 2]], '#5a0f0a');
    poly(p, [[x + 4, y + 4], [x + 11, y + 4], [x + 10, y + 3 + jaw], [x + 6, y + 4]], '#ff7a1f');
    p.rect(x + 11, y + 2 + jaw, 1, 2, '#ffffff');
    p.rect(x + 8, y + 2 + jaw, 1, 2, '#ffffff');
  }

  // Dark rim that parts the head from the far wing
  p.ellipse(x, y, 7, 6.4, '#2e0c05');
  poly(p, [[x, y - 6], [x + 8, y - 5], [x + 17, y - 2], [x + 18, y + 3], [x + 2, y + 4]], '#2e0c05');

  // Skull, heavy brow, long snout with a nose horn
  p.ellipse(x, y, 6, 5.4, SHADE);
  poly(p, [[x, y - 5], [x + 7, y - 4], [x + 16, y - 1], [x + 17, y + 3], [x + 2, y + 5]], SHADE);
  p.ellipse(x, y - 0.8, 5, 4.4, SCALE);
  poly(p, [[x, y - 4], [x + 7, y - 3], [x + 15, y - 0], [x + 15, y + 2], [x + 2, y + 3]], SCALE);
  poly(p, [[x - 1, y - 4], [x + 6, y - 3], [x + 14, y], [x + 6, y - 1]], LIGHT);
  p.line(x + 1, y - 4, x + 6, y - 3, GOLD);
  poly(p, [[x + 13, y - 1], [x + 16, y], [x + 15, y - 5]], HORN);
  p.px(x + 15, y + 1, '#2e0c05');
  p.line(x + 3, y + 3, x + 16, y + 3, '#5a0f0a');
  for (const tooth of [6, 9, 12, 15]) p.rect(x + tooth, y + 3, 1, tooth === 15 ? 3 : 2, '#ffffff');

  // Cheek frill
  poly(p, [[x - 2, y + 1], [x - 9, y + 1], [x - 5, y + 3], [x - 8, y + 7], [x - 1, y + 5]], LIGHT);
  p.line(x - 7, y + 2, x - 2, y + 2, GOLD);
  p.line(x - 6, y + 6, x - 1, y + 4, SHADE);

  bossEye(p, x + 3, y - 1, pose, { iris: '#fff27a', glint: '#ffffff', lid: '#3d0f06', size: 3, inward: 1 });
}
