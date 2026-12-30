// 24x24 Neo-Pixel Art sprites of the last three crops: Moon Grape, Thunder Mushroom, Star Lotus.

import { PixelPainter } from '../pixelPainter';

const NIGHT_INK = '#1a1430';

/** Heavy bunch of moon-blue grapes hanging from a leafy vine. */
export function bakeGrape(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Vine stake & twisted shoot
  p.rect(11, 2, 2, 19, '#5e3a22');
  p.rect(11, 2, 1, 19, '#8a5a34');
  p.ellipse(12, 20.8, 4, 1.2, '#4a2c18');
  // Grapes, back rows first so that each one keeps its rim
  const rows: { y: number; xs: number[] }[] = [
    { y: 18.6, xs: [12] },
    { y: 15.9, xs: [9.8, 14.2] },
    { y: 13.1, xs: [7.4, 12, 16.6] },
    { y: 10.2, xs: [5.6, 9.8, 14.2, 18.4] },
  ];
  for (const { y, xs } of rows) {
    for (const x of xs) {
      p.ellipse(x, y, 2.5, 2.4, '#25357f');
      p.ellipse(x - 0.2, y - 0.3, 1.8, 1.7, '#4f6fe0');
      p.ellipse(x - 0.5, y - 0.7, 1.0, 0.9, '#8fadff');
      p.px(x - 1, y - 1, '#f2f6ff');
    }
  }
  // Silvery-green vine leaves over the shoulders of the bunch
  p.ellipse(7, 6, 4.6, 2.8, '#2c6248');
  p.ellipse(17, 6, 4.6, 2.8, '#2c6248');
  p.ellipse(6.6, 5.4, 3.4, 1.8, '#4d9566');
  p.ellipse(16.8, 5.4, 3.4, 1.8, '#438759');
  p.ellipse(12, 4, 3.6, 2.2, '#5fae72');
  p.rect(5, 5, 4, 1, '#93dba0');
  p.rect(15, 5, 3, 1, '#7ccb8d');
  p.rect(11, 3, 3, 1, '#a9ebb0');
  // Tendril curl
  p.px(20, 8, '#5fae72');
  p.px(21, 9, '#5fae72');
  p.outline(NIGHT_INK);
  return p.canvas;
}

function paintMushroom(p: PixelPainter, cx: number, capY: number, rx: number, ry: number, foot: number): void {
  // Stem with a soft shaded side
  const half = Math.max(1, Math.round(rx * 0.3));
  p.rect(cx - half, capY, half * 2 + 1, foot - capY, '#cdbf9c');
  p.rect(cx - half, capY, half + 1, foot - capY, '#f7f0da');
  // Glowing gills, then a dome cut flat at the rim
  p.ellipse(cx, capY + 0.8, rx - 1, 1.4, '#c4fff2');
  for (let y = -Math.ceil(ry); y <= 0; y++) {
    const halfW = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
    p.rect(cx - halfW, capY + y, halfW * 2 + 1, 1, '#11796f');
    if (halfW > 1) p.rect(cx - halfW + 1, capY + y, halfW * 2 - 2, 1, '#27b3a2');
    if (halfW > 3 && y < -1) p.rect(cx - halfW + 2, capY + y, halfW, 1, '#52e0cd');
  }
}

/** Teal thunder mushroom: a lightning bolt runs across its cap. */
export function bakeMushroom(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  p.ellipse(12, 20.6, 8, 1.6, '#2b4a3c');
  p.ellipse(11, 20.2, 6, 1.0, '#47745a');
  paintMushroom(p, 19, 15, 3, 2.6, 20);
  paintMushroom(p, 11, 12, 9, 8.4, 20);
  p.rect(5, 6, 4, 1, '#b6fff2');
  p.rect(4, 7, 2, 2, '#b6fff2');
  // Lightning bolt
  p.line(14, 4, 11, 7, '#fff27a');
  p.line(15, 4, 12, 7, '#ffd23e');
  p.rect(11, 8, 5, 1, '#fff27a');
  p.line(15, 9, 12, 12, '#fff27a');
  p.line(14, 9, 11, 12, '#ffd23e');
  p.px(14, 4, '#ffffff');
  // Pale spots
  p.rect(6, 10, 2, 2, '#d6fff8');
  p.rect(17, 9, 2, 2, '#d6fff8');
  p.outline('#0e2430');
  // Static sparks, left without an outline
  p.px(2, 5, '#fff27a');
  p.px(3, 4, '#fff27a');
  p.px(21, 5, '#b6fff2');
  p.px(22, 6, '#fff27a');
  return p.canvas;
}

export function bakeMushroomBud(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  p.ellipse(12, 19.5, 6.6, 2.2, '#663c20');
  p.ellipse(12, 18.8, 5.2, 1.4, '#855330');
  p.ellipse(7, 18, 2.4, 1.2, '#47745a');
  p.ellipse(17, 18, 2.4, 1.2, '#47745a');
  paintMushroom(p, 16, 14, 3, 3, 18);
  paintMushroom(p, 10, 12, 5, 4.6, 18);
  p.px(8, 9, '#b6fff2');
  p.px(11, 9, '#fff27a');
  p.px(10, 10, '#fff27a');
  p.outline('#0e2430');
  return p.canvas;
}

/** Pointed petal growing from (x, y) toward its tip, widest in the middle. */
function paintPetal(
  p: PixelPainter,
  [x, y]: [number, number],
  [tx, ty]: [number, number],
  width: number,
  [dark, main, light]: readonly [string, string, string],
): void {
  const steps = 14;
  const layers: [string, number, number][] = [
    [dark, width, 0],
    [main, width * 0.68, 0.1],
    [light, width * 0.3, 0.35],
  ];
  for (const [color, w, from] of layers) {
    for (let i = Math.round(from * steps); i <= steps * (color === dark ? 1 : 0.9); i++) {
      const t = i / steps;
      const r = Math.max(0.5, w * Math.sin(Math.PI * (0.18 + t * 0.78)));
      p.ellipse(x + (tx - x) * t, y + (ty - y) * t, r, r * 0.9, color);
    }
  }
}

const PETAL_BACK = ['#a83a86', '#e069b4', '#ff9bd6'] as const;
const PETAL_FRONT = ['#c94d9c', '#ff96d2', '#ffe0f4'] as const;

/** Rose lotus open on its pad, with a star of gold for a heart. */
export function bakeLotus(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Lily pad with its notch
  p.ellipse(12, 19, 9.6, 2.8, '#1f5a50');
  p.ellipse(11.6, 18.5, 8.4, 2.0, '#3a8a6c');
  p.ellipse(9, 18, 4, 1.0, '#66bd8b');
  // Back petals, then sides, then front
  paintPetal(p, [12, 14], [12, 2.5], 3, PETAL_BACK);
  paintPetal(p, [11, 14.5], [5.8, 4.8], 2.8, PETAL_BACK);
  paintPetal(p, [13, 14.5], [18.2, 4.8], 2.8, PETAL_BACK);
  paintPetal(p, [10.5, 16], [1.8, 10], 2.8, PETAL_FRONT);
  paintPetal(p, [13.5, 16], [22.2, 10], 2.8, PETAL_FRONT);
  paintPetal(p, [11, 17], [7.4, 9.8], 2.5, PETAL_FRONT);
  paintPetal(p, [13, 17], [16.6, 9.8], 2.5, PETAL_FRONT);
  // Star heart
  p.rect(11, 9, 2, 7, '#f0a92c');
  p.rect(9, 12, 6, 2, '#f0a92c');
  p.rect(11, 10, 2, 5, '#ffe37a');
  p.rect(10, 12, 4, 2, '#ffe37a');
  p.rect(11, 12, 2, 2, '#ffffff');
  p.outline('#331433');
  return p.canvas;
}

export function bakeLotusBud(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  p.ellipse(12, 19.5, 7.4, 2.4, '#1f5a50');
  p.ellipse(11.6, 19, 6.2, 1.6, '#3a8a6c');
  p.rect(9, 18, 4, 1, '#66bd8b');
  p.rect(11, 14, 2, 5, '#3f8a5c');
  paintPetal(p, [12, 15], [12, 5], 3.8, PETAL_BACK);
  paintPetal(p, [10.8, 15.5], [9.4, 8], 2, PETAL_FRONT);
  paintPetal(p, [13.2, 15.5], [14.6, 8], 2, PETAL_FRONT);
  p.ellipse(12, 15.8, 2.8, 1.3, '#4f9c68');
  p.outline('#331433');
  return p.canvas;
}
