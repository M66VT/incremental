// 32x32 Neo-Pixel Art farm landmark sprites (Windmill & Mother Tree).

import { INK, PixelPainter } from '../pixelPainter';

export function bakeWindmill(active: boolean): HTMLCanvasElement {
  const p = new PixelPainter(32, 32);
  // Tapered warm stone tower
  for (let y = 11; y <= 28; y++) {
    const t = (y - 11) / 17;
    const halfW = Math.round(5.5 + t * 4.5);
    const x0 = 16 - halfW;
    const w = halfW * 2;
    p.rect(x0, y, w, 1, '#e6d8be');
    // Left sunlit edge, right warm shadow
    p.rect(x0, y, 2, 1, '#f5ecda');
    p.rect(x0 + w - 3, y, 3, 1, '#c4b193');
    // Subtle stone courses
    if (y % 4 === 0) {
      p.rect(x0 + 2, y, w - 5, 1, '#d4c3a5');
    }
  }
  // Stone plinth at base
  p.rect(6, 27, 20, 3, '#a8967c');
  p.rect(7, 27, 18, 1, '#c4b399');
  // Conical terracotta roof with hammered-copper finial & warm shingles
  p.px(15, 2, '#f2c144');
  p.px(16, 2, '#d4822a');
  for (let y = 3; y <= 11; y++) {
    const halfW = Math.round(1 + ((y - 3) / 8) * 7.2);
    p.rect(16 - halfW, y, halfW * 2, 1, '#b8482c');
    p.rect(16 - halfW, y, Math.max(1, Math.floor(halfW * 0.6)), 1, '#de6840');
    p.rect(16 + Math.floor(halfW * 0.4), y, Math.ceil(halfW * 0.6), 1, '#8c331e');
  }
  // Copper-trimmed timber eaves
  p.rect(8, 11, 16, 2, '#693c1e');
  p.rect(9, 11, 14, 1, '#c97c38');
  // Arched wooden doorway + tiny warm amber doorway lantern
  p.rect(13, 21, 6, 7, '#6b3e1f');
  p.ellipse(16, 21.5, 3.0, 2.2, '#6b3e1f');
  p.rect(14, 21, 4, 7, '#8f5830');
  p.px(17, 24, '#f2c144'); // brass doorknob
  p.rect(10, 22, 2, 2, '#ffd866'); // warm doorway lantern
  p.px(10, 22, '#fff9d6');
  // Warm upper window (glows brightly when mill is actively grinding!)
  p.rect(14, 15, 4, 4, '#543219');
  p.rect(15, 16, 2, 2, active ? '#ffe875' : '#42362d');
  if (active) {
    p.px(15, 16, '#ffffff');
  }
  p.outline(INK);
  return p.canvas;
}

export type TreeKind = 'terroir' | 'golden' | 'storm' | 'celestial';

export function bakeMotherTree(mode: TreeKind): HTMLCanvasElement {
  const p = new PixelPainter(32, 32);
  // Gnarled root & sturdy trunk
  p.ellipse(16, 28, 7.5, 2.4, '#5c361c');
  p.rect(13, 18, 6, 10, '#6e4223');
  p.rect(14, 18, 2, 10, '#965e36');
  p.rect(17, 19, 2, 9, '#543018');
  // Branch fork
  p.line(14, 20, 10, 16, '#6e4223');
  p.line(18, 20, 22, 16, '#543018');

  const palettes = {
    terroir: {
      deep: '#2f6128',
      mid: '#4d8f3a',
      bright: '#74bd4b',
      hi: '#a6e36b',
      orn1: '#c4312d',
      orn2: '#ff7063',
    },
    golden: {
      deep: '#a65c14',
      mid: '#d98a24',
      bright: '#f5be42',
      hi: '#fff099',
      orn1: '#cc4a2b',
      orn2: '#ffe9a6',
    },
    storm: {
      deep: '#12403f',
      mid: '#1f6660',
      bright: '#359486',
      hi: '#84dcc4',
      orn1: '#d9b02a',
      orn2: '#fff6a0',
    },
    celestial: {
      deep: '#3f286e',
      mid: '#6742a3',
      bright: '#956bd4',
      hi: '#d0b3ff',
      orn1: '#3cb5e8',
      orn2: '#d9fcff',
    },
  }[mode];

  // Rich cloud-like pixel canopy
  p.ellipse(16, 13.5, 11.5, 8.8, palettes.deep);
  p.ellipse(10.5, 14.0, 6.8, 6.2, palettes.mid);
  p.ellipse(21.5, 14.2, 6.8, 6.0, palettes.deep);
  p.ellipse(20.5, 13.0, 5.8, 5.2, palettes.mid);
  p.ellipse(15.5, 10.2, 9.2, 6.6, palettes.mid);
  p.ellipse(13.0, 8.8, 6.6, 4.6, palettes.bright);
  p.ellipse(18.5, 10.5, 5.4, 3.8, palettes.bright);
  p.ellipse(11.8, 7.2, 4.2, 2.5, palettes.hi);
  p.ellipse(16.5, 6.6, 3.4, 2.0, palettes.hi);

  // Fruits / Golden blossoms / Starlight lanterns
  const spots: [number, number][] = [
    [9, 13],
    [14, 10],
    [20, 12],
    [17, 16],
    [11, 17],
    [22, 16],
  ];
  for (const [ox, oy] of spots) {
    p.ellipse(ox, oy, 1.5, 1.5, palettes.orn1);
    p.px(ox - 0.5, oy - 0.5, palettes.orn2);
  }
  p.outline(mode === 'celestial' ? '#1c1530' : mode === 'storm' ? '#0e2430' : INK);
  return p.canvas;
}
