// High-craft Neo-Pixel Art sprite baker (24x24 crops/helpers & 32x32 landmarks).
// Every sprite is rendered onto an exact integer pixel grid and cached as an offscreen canvas.

export type SpriteId =
  | 'seed'
  | 'sprout'
  | 'bud_wheat'
  | 'bud_apple'
  | 'bud_berry'
  | 'bud_pumpkin'
  | 'bud_lavender'
  | 'bud_starflower'
  | 'wheat'
  | 'apple'
  | 'berry'
  | 'pumpkin'
  | 'lavender'
  | 'starflower'
  | 'bee'
  | 'butterfly'
  | 'sheepdog'
  | 'mill_fox'
  | 'night_owl'
  | 'windmill'
  | 'windmill_active'
  | 'tree_terroir'
  | 'tree_golden'
  | 'tree_celestial';

const spriteCache = new Map<SpriteId, HTMLCanvasElement>();

class PixelPainter {
  private ctx: CanvasRenderingContext2D;
  public readonly w: number;
  public readonly h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
  }

  public get canvas(): HTMLCanvasElement {
    return this.ctx.canvas;
  }

  public px(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(ix, iy, 1, 1);
  }

  public rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  public ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    this.ctx.fillStyle = color;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) {
          this.px(x, y, color);
        }
      }
    }
  }

  public line(x0: number, y0: number, x1: number, y1: number, color: string): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.px(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  /** Adds a crisp 1px pixel-art outline around all non-transparent pixels. */
  public outline(color: string): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const isSolid = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      return d[(y * this.w + x) * 4 + 3] > 20;
    };
    const toDraw: [number, number][] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (isSolid(x, y)) continue;
        if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
          toDraw.push([x, y]);
        }
      }
    }
    this.ctx.fillStyle = color;
    for (const [x, y] of toDraw) {
      this.ctx.fillRect(x, y, 1, 1);
    }
  }

  public stampGrid(grid: string[], palette: Record<string, string>, ox = 0, oy = 0): void {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const col = palette[row[x]];
        if (col) this.px(ox + x, oy + y, col);
      }
    }
  }
}

const INK = '#2a170f';

function bakeSeed(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Warm tilled soil mound
  p.ellipse(12, 18.5, 6.5, 2.8, '#663c20');
  p.ellipse(12, 17.8, 5.2, 2.0, '#855330');
  p.rect(9, 17, 2, 1, '#a16b40');
  p.rect(14, 18, 2, 1, '#543018');
  // Plump golden-tan seeds & tiny tip
  p.ellipse(9.5, 16, 1.4, 1.1, '#d9a452');
  p.px(9, 15, '#fff0b8');
  p.ellipse(14.5, 16, 1.4, 1.1, '#d9a452');
  p.px(14, 15, '#fff0b8');
  // Tiny fresh shoot peeking out
  p.rect(11, 13, 2, 3, '#5da142');
  p.px(11, 12, '#a8e06c');
  p.px(12, 12, '#7ec452');
  p.outline(INK);
  return p.canvas;
}

function bakeSprout(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Soil base
  p.ellipse(12, 19, 6.2, 2.4, '#663c20');
  p.ellipse(12, 18.3, 4.8, 1.6, '#855330');
  // Stem
  p.rect(11, 11, 2, 7, '#4c8738');
  p.rect(11, 11, 1, 6, '#79bd50');
  // Left leaf
  p.ellipse(7.8, 10.2, 3.2, 2.0, '#5ea142');
  p.ellipse(7.3, 9.5, 2.0, 1.1, '#9be065');
  p.px(6, 9, '#c6f593');
  // Right leaf
  p.ellipse(16.2, 10.5, 3.2, 2.0, '#4f8c39');
  p.ellipse(15.6, 9.8, 2.0, 1.1, '#84cc56');
  p.px(15, 9, '#b3eb7f');
  // Center tender bud
  p.rect(11, 9, 2, 2, '#9be065');
  p.outline(INK);
  return p.canvas;
}

function bakeBud(accentDark: string, accentBright: string, accentHighlight: string): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Soil base
  p.ellipse(12, 19.5, 6.2, 2.2, '#663c20');
  p.ellipse(12, 18.8, 4.8, 1.4, '#855330');
  // Lush leafy base
  p.ellipse(12, 14.5, 5.5, 3.8, '#417832');
  p.ellipse(9.5, 13.5, 3.6, 2.6, '#62a644');
  p.ellipse(14.5, 13.8, 3.4, 2.5, '#55963c');
  p.ellipse(12, 12.2, 4.0, 2.6, '#7ec752');
  p.px(9, 12, '#b0ed7e');
  p.px(13, 11, '#b0ed7e');
  // Emerging crop-tinted buds (teases the mature crop!)
  const buds: [number, number][] = [
    [9, 9],
    [12, 7.5],
    [15, 9.5],
  ];
  for (const [bx, by] of buds) {
    p.ellipse(bx, by, 2.1, 2.2, accentDark);
    p.ellipse(bx - 0.3, by - 0.4, 1.3, 1.3, accentBright);
    p.px(bx - 1, by - 1, accentHighlight);
  }
  p.outline(INK);
  return p.canvas;
}

function bakeWheat(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Leafy stems tied in a radiant Épi de Soleil sheaf
  const stalks = [
    { bx: 9, tx: 6, ty: 7 },
    { bx: 11, tx: 9, ty: 4 },
    { bx: 13, tx: 14, ty: 4 },
    { bx: 15, tx: 18, ty: 7 },
    { bx: 12, tx: 12, ty: 4 },
  ];
  for (const s of stalks) {
    p.line(s.bx, 20, s.tx, s.ty + 5, '#598734');
    p.line(s.bx + 1, 20, s.tx + 1, s.ty + 5, '#89ba4a');
  }
  // Radiant molten-amber & sun-gold ears
  for (const s of stalks) {
    for (let k = 0; k < 5; k++) {
      const kx = s.tx + (s.bx - s.tx) * (k * 0.14);
      const ky = s.ty + k * 1.8;
      p.ellipse(kx, ky, 1.9, 1.5, '#c46e14');
      p.ellipse(kx - 0.3, ky - 0.3, 1.3, 1.0, '#f7c948');
      p.px(kx - 1, ky - 1, '#fff6bd');
    }
    // Luminous sun-amber awns at tips
    p.px(s.tx, s.ty - 2, '#ffe478');
  }
  // Tiny radiant amber crystal glint at the crown of the central ear
  p.px(12, 2, '#fff9d6');
  p.px(12, 5, '#ffffff');
  // Base grass blades & signature copper-crimson harvest ribbon
  p.rect(8, 17, 8, 2, '#9e3824');
  p.rect(9, 17, 6, 1, '#e06743');
  p.px(11, 17, '#ffd866'); // tiny brass clasp
  p.ellipse(7.5, 19, 2.5, 1.3, '#528734');
  p.ellipse(16.5, 19, 2.5, 1.3, '#45752b');
  p.outline(INK);
  return p.canvas;
}

function bakeApple(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Sturdy Pomme-Braise orchard trunk
  p.rect(10, 14, 4, 7, '#66381c');
  p.rect(11, 14, 2, 7, '#8f552e');
  p.rect(11, 15, 1, 5, '#b06f40');
  p.ellipse(12, 20.5, 4.2, 1.4, '#542d15');
  // Warm sunlit multi-layered canopy
  p.ellipse(12, 10.5, 8.2, 6.8, '#326328');
  p.ellipse(9.5, 9.5, 5.8, 5.2, '#4f8f38');
  p.ellipse(14.5, 10.2, 5.4, 4.8, '#427d30');
  p.ellipse(11.5, 7.8, 5.6, 3.8, '#74ba48');
  p.ellipse(9.5, 6.5, 3.2, 2.0, '#a6e36b');
  // Glowing ember-red Pommes-Braise with warm golden-ember blush
  const apples: [number, number][] = [
    [8, 10.5],
    [13.5, 7.5],
    [15.5, 12],
    [11, 13],
  ];
  for (const [ax, ay] of apples) {
    p.ellipse(ax, ay, 2.3, 2.1, '#9c1f24');
    p.ellipse(ax - 0.3, ay - 0.3, 1.7, 1.5, '#eb4636');
    p.px(ax, ay, '#ff8e47'); // ember core
    p.px(ax - 1, ay - 1, '#ffe4a8'); // warm specular glint
  }
  p.outline(INK);
  return p.canvas;
}

function bakeBerry(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Lush Mûre de Rosée deep-emerald forest bush
  p.ellipse(12, 14.2, 8.8, 6.4, '#245234');
  p.ellipse(8.5, 12.5, 5.6, 5.0, '#387544');
  p.ellipse(15.5, 12.8, 5.4, 4.8, '#2e663d');
  p.ellipse(12, 10.5, 6.5, 4.6, '#4f9650');
  p.ellipse(10.5, 8.5, 3.8, 2.4, '#7ac76b');
  // Clusters of jewel violet-indigo berries with morning dewdrop sparkles
  const berries: [number, number][] = [
    [7.5, 12.5],
    [9.8, 14.5],
    [12.5, 10.2],
    [15.5, 11.8],
    [14.2, 15.2],
    [10.2, 9.2],
  ];
  for (const [bx, by] of berries) {
    p.ellipse(bx, by, 2.0, 2.0, '#4c2278');
    p.ellipse(bx - 0.3, by - 0.3, 1.4, 1.4, '#9252d9');
    p.px(bx - 1, by - 1, '#d9f6ff'); // morning dewdrop gleam
  }
  // Tiny pearlescent dewdrop on leaf tip
  p.px(6, 10, '#baf2ff');
  p.px(17, 9, '#e6fbff');
  p.outline(INK);
  return p.canvas;
}

function bakePumpkin(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Broad trailing vine leaves at base
  p.ellipse(6.5, 18.5, 4.2, 2.4, '#386b2b');
  p.ellipse(6.0, 18.0, 2.8, 1.4, '#64a640');
  p.ellipse(17.5, 18.5, 4.0, 2.2, '#2f5e24');
  p.ellipse(17.2, 18.0, 2.6, 1.3, '#528f36');
  // Sculpted copper-amber Courge-Lanterne with warm glowing lantern heart
  p.ellipse(8.0, 14.0, 4.2, 5.6, '#a63e10');
  p.ellipse(16.0, 14.0, 4.2, 5.6, '#a63e10');
  p.ellipse(8.2, 13.4, 3.2, 4.8, '#de681c');
  p.ellipse(15.6, 13.4, 3.2, 4.8, '#d45c17');
  p.ellipse(12.0, 14.0, 4.4, 6.0, '#bd4c13');
  p.ellipse(12.0, 13.3, 3.5, 5.2, '#f08229');
  p.ellipse(11.4, 11.4, 2.0, 3.0, '#ffb052');
  // Luminous golden lantern star-emblem glowing from within!
  p.rect(11, 13, 2, 3, '#ffe46b');
  p.rect(10, 14, 4, 1, '#ffe46b');
  p.px(11, 14, '#fffbe0');
  p.px(12, 14, '#fffbe0');
  // Curled woody stem with tiny tendril
  p.rect(11, 6, 2, 3, '#4c7a32');
  p.rect(12, 5, 3, 2, '#6ca343');
  p.px(15, 6, '#8ac754');
  p.outline(INK);
  return p.canvas;
}

function bakeLavender(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Silvery-sage misty foliage tuft (Lavande de Brume)
  p.ellipse(12, 18.5, 6.5, 3.2, '#3d6659');
  p.ellipse(11.5, 17.5, 5.2, 2.4, '#5d9180');
  p.ellipse(10.5, 16.5, 3.0, 1.4, '#8ec2ae');
  // 5 slender lavender stalks with luminous amethyst spikes
  const spikes = [
    { bx: 8, tx: 6, ty: 8 },
    { bx: 10, tx: 9, ty: 5 },
    { bx: 12, tx: 12, ty: 4 },
    { bx: 14, tx: 15, ty: 5 },
    { bx: 16, tx: 18, ty: 8 },
  ];
  for (const s of spikes) {
    p.line(s.bx, 18, s.tx, s.ty + 6, '#487866');
    for (let k = 0; k < 5; k++) {
      const kx = s.tx + (s.bx - s.tx) * (k * 0.1);
      const ky = s.ty + k * 1.8;
      p.ellipse(kx, ky, 1.7, 1.4, '#5c3399');
      p.ellipse(kx - 0.3, ky - 0.3, 1.2, 1.0, '#a372eb');
      p.px(kx - 1, ky - 1, '#f0e0ff');
    }
  }
  // Delicate silver-mist motes floating beside the spikes
  p.px(5, 6, '#e6f5ff');
  p.px(19, 6, '#f2e6ff');
  p.outline(INK);
  return p.canvas;
}

function bakeStarflower(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Deep midnight-teal fern leaves (Lys Astral)
  p.ellipse(12, 18.2, 6.8, 3.2, '#224757');
  p.ellipse(11.5, 17.4, 5.4, 2.3, '#346e7d');
  p.ellipse(10.5, 16.6, 3.2, 1.3, '#5eb0b8');
  // Stem
  p.rect(11, 12, 2, 6, '#346e7d');
  // Luminous 5-petal celestial blossom with twilight-cyan shimmer
  const petals: [number, number][] = [
    [12, 5.2],
    [17.4, 9.2],
    [15.2, 14.2],
    [8.8, 14.2],
    [6.6, 9.2],
  ];
  for (const [px, py] of petals) {
    p.ellipse(px, py, 2.9, 2.6, '#3a6ec4');
    p.ellipse(px, py - 0.3, 2.1, 1.8, '#6be0ff');
    p.px(px - 0.5, py - 1, '#ebfdff');
  }
  // Radiant molten-amber starlight heart (connects back to L'Épi d'Ambre!)
  p.ellipse(12, 10.2, 3.3, 3.0, '#d98a1c');
  p.ellipse(12, 10.0, 2.3, 2.0, '#ffe066');
  p.rect(11, 9, 2, 2, '#ffffff');
  // Starlight sparkles
  p.px(5, 5, '#ccf7ff');
  p.px(19, 5, '#fff4b8');
  p.px(12, 2, '#ffffff');
  p.outline('#181f36');
  return p.canvas;
}

function bakeBee(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Translucent fluttering wings
  p.ellipse(9.5, 8.5, 3.2, 2.4, '#d9f2ff');
  p.ellipse(9.2, 8.0, 2.0, 1.4, '#ffffff');
  p.ellipse(14.5, 8.5, 3.2, 2.4, '#c7e8fa');
  p.ellipse(14.2, 8.0, 2.0, 1.4, '#ffffff');
  // Plump fuzzy bee body
  p.ellipse(12, 13.5, 5.8, 4.2, '#e8a825');
  p.ellipse(11.8, 12.6, 5.0, 3.0, '#ffd859');
  p.ellipse(11.0, 11.4, 3.2, 1.4, '#fff4b8');
  // Dark brown stripes
  p.rect(9, 10, 2, 7, '#3b2414');
  p.rect(13, 10, 2, 7, '#3b2414');
  // Cute face & eyes
  p.px(7, 13, '#24140a');
  p.px(7, 12, '#ffffff');
  // Tiny stinger
  p.rect(18, 13, 2, 1, '#3b2414');
  p.outline(INK);
  return p.canvas;
}

function bakeButterfly(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Upper golden wings
  p.ellipse(7.0, 9.0, 4.6, 4.2, '#d97a1c');
  p.ellipse(7.2, 8.6, 3.5, 3.1, '#ffd047');
  p.ellipse(6.8, 8.0, 1.8, 1.6, '#fff7cc');
  p.ellipse(17.0, 9.0, 4.6, 4.2, '#d97a1c');
  p.ellipse(16.8, 8.6, 3.5, 3.1, '#ffd047');
  p.ellipse(17.2, 8.0, 1.8, 1.6, '#fff7cc');
  // Lower wings
  p.ellipse(8.2, 15.0, 3.4, 3.0, '#c76418');
  p.ellipse(8.2, 14.6, 2.3, 2.0, '#f5ba3b');
  p.ellipse(15.8, 15.0, 3.4, 3.0, '#c76418');
  p.ellipse(15.8, 14.6, 2.3, 2.0, '#f5ba3b');
  // Body & antennae
  p.rect(11, 7, 2, 10, '#4a2a14');
  p.line(11, 7, 9, 4, '#4a2a14');
  p.line(12, 7, 14, 4, '#4a2a14');
  p.outline(INK);
  return p.canvas;
}

function bakeSheepdog(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Fluffy white-and-brown farm sheepdog sitting alertly
  p.ellipse(12, 16, 5.2, 4.2, '#e8dfd1');
  p.ellipse(11.5, 15.2, 4.2, 3.2, '#fbf7f0');
  // Head & floppy warm brown ears
  p.ellipse(12, 9.5, 4.2, 3.6, '#fbf7f0');
  p.ellipse(7.8, 9.8, 1.8, 2.8, '#8a5532');
  p.ellipse(16.2, 9.8, 1.8, 2.8, '#8a5532');
  // Cute red bandanna!
  p.rect(9, 13, 6, 2, '#d14338');
  p.rect(10, 15, 4, 1, '#a82c24');
  // Eyes & nose
  p.px(10, 9, '#2b180d');
  p.px(14, 9, '#2b180d');
  p.rect(11, 10, 2, 1, '#3b2416');
  // Paws & wagging tail
  p.ellipse(9.5, 19.5, 1.6, 1.2, '#d6cbb8');
  p.ellipse(14.5, 19.5, 1.6, 1.2, '#d6cbb8');
  p.ellipse(17.5, 15.5, 2.0, 1.5, '#8a5532');
  p.outline(INK);
  return p.canvas;
}

function bakeMillFox(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Cozy sitting orange-russet fox with fluffy white-tipped tail
  p.ellipse(16.8, 16.5, 4.2, 2.8, '#d96b27');
  p.ellipse(18.5, 16.0, 2.2, 1.8, '#fff7e8');
  p.ellipse(11.5, 16.2, 4.4, 4.0, '#d96b27');
  p.ellipse(11.2, 16.8, 2.6, 2.8, '#fff5e0');
  // Pointed fox head & ears
  p.ellipse(11.5, 10.2, 4.2, 3.4, '#e87a2e');
  p.rect(8, 6, 2, 3, '#c7571a');
  p.px(8, 6, '#3a2214');
  p.rect(13, 6, 2, 3, '#c7571a');
  p.px(14, 6, '#3a2214');
  // White cheeks & cute nose
  p.rect(8, 11, 2, 2, '#fff5e0');
  p.rect(13, 11, 2, 2, '#fff5e0');
  p.px(10, 10, '#24140b');
  p.px(13, 10, '#24140b');
  p.px(11, 12, '#24140b');
  p.outline(INK);
  return p.canvas;
}

function bakeNightOwl(): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Wise violet-indigo celestial owl with golden eyes
  p.ellipse(12, 14.5, 5.2, 5.6, '#56437d');
  p.ellipse(12, 15.8, 3.4, 3.8, '#c8bddb');
  p.rect(10, 15, 1, 1, '#6f5c96');
  p.rect(13, 15, 1, 1, '#6f5c96');
  p.rect(11, 17, 2, 1, '#6f5c96');
  // Ear tufts & facial disc
  p.rect(7, 6, 2, 3, '#423263');
  p.rect(15, 6, 2, 3, '#423263');
  p.ellipse(10, 10.2, 2.2, 2.1, '#ebe4f5');
  p.ellipse(14, 10.2, 2.2, 2.1, '#ebe4f5');
  // Glowing golden eyes + beak
  p.px(10, 10, '#f5c23b');
  p.px(14, 10, '#f5c23b');
  p.px(12, 11, '#e8982c');
  p.px(12, 12, '#c4751b');
  // Tiny talons
  p.rect(9, 20, 2, 1, '#d99626');
  p.rect(13, 20, 2, 1, '#d99626');
  p.outline('#1c162b');
  return p.canvas;
}

function bakeWindmill(active: boolean): HTMLCanvasElement {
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

function bakeMotherTree(mode: 'terroir' | 'golden' | 'celestial'): HTMLCanvasElement {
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
  p.outline(mode === 'celestial' ? '#1c1530' : INK);
  return p.canvas;
}

export function getSpriteCanvas(id: SpriteId): HTMLCanvasElement {
  const existing = spriteCache.get(id);
  if (existing) return existing;

  let canvas: HTMLCanvasElement;
  switch (id) {
    case 'seed':
      canvas = bakeSeed();
      break;
    case 'sprout':
      canvas = bakeSprout();
      break;
    case 'bud_wheat':
      canvas = bakeBud('#c9801c', '#f2c144', '#fff2b0');
      break;
    case 'bud_apple':
      canvas = bakeBud('#b02b2b', '#eb5349', '#ffc2b8');
      break;
    case 'bud_berry':
      canvas = bakeBud('#592c80', '#9a5bd4', '#e6ccff');
      break;
    case 'bud_pumpkin':
      canvas = bakeBud('#c25016', '#f28b30', '#ffd796');
      break;
    case 'bud_lavender':
      canvas = bakeBud('#623a9c', '#a375e3', '#eadbff');
      break;
    case 'bud_starflower':
      canvas = bakeBud('#2e90c9', '#66d9ff', '#ffffff');
      break;
    case 'wheat':
      canvas = bakeWheat();
      break;
    case 'apple':
      canvas = bakeApple();
      break;
    case 'berry':
      canvas = bakeBerry();
      break;
    case 'pumpkin':
      canvas = bakePumpkin();
      break;
    case 'lavender':
      canvas = bakeLavender();
      break;
    case 'starflower':
      canvas = bakeStarflower();
      break;
    case 'bee':
      canvas = bakeBee();
      break;
    case 'butterfly':
      canvas = bakeButterfly();
      break;
    case 'sheepdog':
      canvas = bakeSheepdog();
      break;
    case 'mill_fox':
      canvas = bakeMillFox();
      break;
    case 'night_owl':
      canvas = bakeNightOwl();
      break;
    case 'windmill':
      canvas = bakeWindmill(false);
      break;
    case 'windmill_active':
      canvas = bakeWindmill(true);
      break;
    case 'tree_terroir':
      canvas = bakeMotherTree('terroir');
      break;
    case 'tree_golden':
      canvas = bakeMotherTree('golden');
      break;
    case 'tree_celestial':
      canvas = bakeMotherTree('celestial');
      break;
  }

  spriteCache.set(id, canvas);
  return canvas;
}
