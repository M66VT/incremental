// Dedicated 24x24 Neo-Pixel Art menu emblems for Mill Harvest.
// Each button in the full-page Obelisk-style Menu Hub has its own unique, high-personality icon.

import type { BenchUpgradeId, WorkshopUpgradeId } from '../engine/types';
import type { MenuScreenId } from '../ui/MenuOverlay';

export type MenuIconId = Exclude<MenuScreenId, 'hub'>;

const iconDataUrlCache = new Map<MenuIconId, string>();
const benchIconCache = new Map<BenchUpgradeId, string>();
const workshopIconCache = new Map<WorkshopUpgradeId, string>();

class IconPainter {
  private ctx: CanvasRenderingContext2D;
  private readonly w = 24;
  private readonly h = 24;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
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
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) this.px(x, y, color);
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

  public outline(color = '#2b190e'): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && d[(y * this.w + x) * 4 + 3] > 20;
    const pts: [number, number][] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          pts.push([x, y]);
        }
      }
    }
    this.ctx.fillStyle = color;
    for (const [x, y] of pts) this.ctx.fillRect(x, y, 1, 1);
  }

  public toDataUrl(): string {
    return this.ctx.canvas.toDataURL('image/png');
  }
}

function drawBenchIcon(): string {
  // Golden Scythe crossed over a wooden workbench anvil
  const p = new IconPainter();
  // Sturdy timber bench top & legs
  p.rect(4, 15, 16, 3, '#a86c39');
  p.rect(5, 15, 14, 1, '#d99c5e');
  p.rect(5, 18, 3, 4, '#734521');
  p.rect(16, 18, 3, 4, '#734521');
  // Curved gleaming scythe blade
  p.line(7, 13, 16, 4, '#8f582b');
  p.line(8, 13, 17, 4, '#b87a42');
  p.ellipse(11.5, 5.5, 5.8, 2.2, '#b9cad6');
  p.ellipse(11.2, 5.0, 4.5, 1.4, '#eef7fc');
  p.rect(6, 6, 3, 2, '#99b0bf');
  // Sparkle on honed edge
  p.px(6, 4, '#fff29c');
  p.px(19, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

function drawMillIcon(): string {
  // Cozy stone windmill tower + golden grain sails
  const p = new IconPainter();
  // Stone tower
  p.rect(8, 11, 8, 10, '#e8dac0');
  p.rect(8, 11, 2, 10, '#faf2e1');
  p.rect(14, 11, 2, 10, '#c2b092');
  // Terracotta roof
  p.rect(7, 9, 10, 3, '#c74f32');
  p.rect(9, 7, 6, 2, '#e36b46');
  p.rect(11, 6, 2, 1, '#f0875d');
  // Arched warm door
  p.rect(10, 16, 4, 5, '#7a4722');
  p.rect(11, 16, 2, 5, '#9e6234');
  // Diagonal rotating sails
  p.line(4, 4, 20, 18, '#6e401e');
  p.line(20, 4, 4, 18, '#6e401e');
  p.rect(5, 4, 3, 4, '#fff3d4');
  p.rect(16, 4, 3, 4, '#fff3d4');
  p.rect(5, 14, 3, 4, '#f2dfba');
  p.rect(16, 14, 3, 4, '#f2dfba');
  // Brass hub
  p.rect(11, 10, 2, 2, '#ffd047');
  p.outline();
  return p.toDataUrl();
}

function drawMarketIcon(): string {
  // Village market stall with red & cream striped awning + gold coins
  const p = new IconPainter();
  // Wooden counter & posts
  p.rect(4, 14, 16, 7, '#a86a38');
  p.rect(5, 15, 14, 2, '#d49459');
  p.rect(5, 10, 2, 5, '#7d4a23');
  p.rect(17, 10, 2, 5, '#7d4a23');
  // Striped awning (red & cream!)
  for (let x = 3; x < 21; x += 3) {
    const isRed = ((x - 3) / 3) % 2 === 0;
    p.rect(x, 5, 3, 5, isRed ? '#d6453a' : '#fff5de');
    p.rect(x, 9, 3, 2, isRed ? '#a82c24' : '#e6d3b3');
  }
  // Stacked shiny gold coins on counter
  p.ellipse(9, 13.5, 2.2, 1.5, '#d98f1c');
  p.ellipse(9, 12.6, 2.0, 1.2, '#ffd859');
  p.ellipse(14.5, 13.5, 2.4, 1.6, '#d98f1c');
  p.ellipse(14.5, 12.3, 2.1, 1.3, '#ffd859');
  p.px(14, 11, '#fff8cc');
  p.outline();
  return p.toDataUrl();
}

function drawMilestonesIcon(): string {
  // Golden compass & ascending mountain milestone flag (1 -> 100)
  const p = new IconPainter();
  // Compass brass ring
  p.ellipse(12, 12, 8.2, 8.2, '#b8761c');
  p.ellipse(12, 12, 6.8, 6.8, '#f5c74c');
  p.ellipse(12, 12, 5.4, 5.4, '#245873');
  p.ellipse(12, 12, 4.4, 4.4, '#367fa3');
  // Cardinal points
  p.px(12, 6, '#fff6cc');
  p.px(12, 18, '#b8e8ff');
  p.px(6, 12, '#b8e8ff');
  p.px(18, 12, '#b8e8ff');
  // Compass needle (crimson north / ivory south)
  p.line(12, 12, 15, 8, '#f25041');
  p.line(12, 11, 15, 8, '#ff8e7a');
  p.line(12, 12, 9, 16, '#f5ebd6');
  p.rect(11, 11, 2, 2, '#ffe475');
  // Top compass loop
  p.rect(10, 2, 4, 2, '#f5c74c');
  p.outline();
  return p.toDataUrl();
}

function drawFairsIcon(): string {
  // Royal golden harvest trophy with crimson village fair ribbon
  const p = new IconPainter();
  // Ribbon tails behind cup
  p.rect(5, 16, 4, 5, '#c7342c');
  p.rect(15, 16, 4, 5, '#c7342c');
  p.rect(6, 16, 2, 4, '#eb574b');
  p.rect(16, 16, 2, 4, '#eb574b');
  // Trophy handles
  p.ellipse(6.5, 9.5, 2.5, 3.0, '#d98f1c');
  p.ellipse(6.5, 9.5, 1.3, 1.7, '#2b190e');
  p.ellipse(17.5, 9.5, 2.5, 3.0, '#d98f1c');
  p.ellipse(17.5, 9.5, 1.3, 1.7, '#2b190e');
  // Golden chalice cup
  p.rect(7, 5, 10, 7, '#e6a324');
  p.rect(8, 5, 8, 6, '#ffd859');
  p.rect(8, 5, 3, 5, '#fff5bf');
  p.ellipse(12, 12, 4.2, 2.2, '#d98f1c');
  // Stem & wooden pedestal
  p.rect(10, 14, 4, 3, '#d98f1c');
  p.rect(7, 17, 10, 4, '#6e3f1c');
  p.rect(8, 18, 8, 2, '#9c5e2e');
  p.rect(10, 18, 4, 1, '#ffd859');
  p.outline();
  return p.toDataUrl();
}

function drawAlmanacIcon(): string {
  // Amethyst ancestral grimoire bound in gold with glowing sprout emblem
  const p = new IconPainter();
  // Book spine & pages
  p.rect(5, 4, 14, 16, '#5c2d85');
  p.rect(6, 4, 12, 15, '#8648b8');
  p.rect(6, 5, 2, 14, '#472169'); // spine
  // Cream parchment page edge at bottom
  p.rect(7, 18, 12, 3, '#f7ebd2');
  p.rect(8, 19, 11, 1, '#decba4');
  // Brass corner clasps
  p.rect(16, 4, 3, 3, '#f5c74c');
  p.rect(16, 15, 3, 3, '#f5c74c');
  p.rect(5, 4, 3, 2, '#f5c74c');
  // Glowing golden seed emblem on cover
  p.ellipse(12.5, 11.5, 3.0, 3.5, '#e8a825');
  p.ellipse(12.5, 11.2, 2.0, 2.4, '#fff29c');
  p.px(12, 8, '#9be065');
  p.px(13, 7, '#c7ff8c');
  p.outline('#211033');
  return p.toDataUrl();
}

function drawHerbariumIcon(): string {
  // Fanned botanical mastery cards with emerald leaf & gold border
  const p = new IconPainter();
  // Back card (tilted left, silver-parchment)
  p.rect(4, 5, 10, 14, '#d9e3eb');
  p.rect(5, 6, 8, 12, '#f5f9fc');
  // Front hero card (warm cream + gold frame)
  p.rect(9, 4, 11, 16, '#d99824');
  p.rect(10, 5, 9, 14, '#fcf3dc');
  // Pressed emerald leaf & star inside card
  p.ellipse(14.5, 11.5, 3.2, 4.2, '#3d874b');
  p.ellipse(14.0, 10.8, 2.1, 3.0, '#6bc76b');
  p.line(14, 15, 14, 9, '#2b6135');
  p.px(13, 9, '#b5f59d');
  // Tiny card tier gem at top-right
  p.rect(16, 6, 2, 2, '#5cc9f0');
  p.outline();
  return p.toDataUrl();
}

function drawPrestigeIcon(): string {
  // Celestial Mother Tree & sparkling New Year starlight
  const p = new IconPainter();
  // Trunk
  p.rect(10, 14, 4, 7, '#6e401e');
  p.rect(11, 14, 2, 7, '#965c32');
  // Radiant golden-starlight canopy
  p.ellipse(12, 10.5, 7.2, 5.8, '#4e3c94');
  p.ellipse(11.5, 9.5, 5.8, 4.5, '#7e62cf');
  p.ellipse(11, 8.2, 3.8, 2.8, '#b599ff');
  // Floating starlight orbs
  p.rect(8, 9, 2, 2, '#ffe875');
  p.rect(14, 7, 2, 2, '#8ef5ff');
  p.rect(15, 12, 2, 2, '#ffe875');
  // Shining star above canopy
  p.rect(11, 2, 2, 4, '#fff6b8');
  p.rect(10, 3, 4, 2, '#fff6b8');
  p.outline('#1c1438');
  return p.toDataUrl();
}

function drawAmberIcon(): string {
  // Glowing golden-honey Solar Amber crystal droplet with sunlit sparkle
  const p = new IconPainter();
  // Faceted amber drop silhouette
  p.ellipse(12, 14.5, 6.2, 6.4, '#b8530b');
  p.ellipse(12, 11.0, 4.4, 5.2, '#d46e12');
  p.ellipse(12, 7.5, 2.4, 3.6, '#eb8c1c');
  p.rect(11, 3, 2, 3, '#ffbe42');
  // Bright warm inner glow & specular facets
  p.ellipse(11.4, 14.0, 4.4, 4.5, '#f5a623');
  p.ellipse(10.8, 12.2, 2.8, 3.2, '#ffd659');
  p.rect(9, 10, 2, 3, '#fff5bf');
  p.px(10, 8, '#ffffff');
  // Tiny floating solar sparkles
  p.px(5, 7, '#fff2b2');
  p.px(19, 8, '#ffe066');
  p.px(18, 18, '#fff2b2');
  p.outline('#3d1c05');
  return p.toDataUrl();
}

function drawSeasonsIcon(): string {
  // 4-Season Medallion Wheel: Spring green, Summer gold, Autumn rust, Winter cyan!
  const p = new IconPainter();
  // Brass outer ring
  p.ellipse(12, 12, 8.6, 8.6, '#b8761c');
  p.ellipse(12, 12, 7.2, 7.2, '#f5c74c');
  // 4 seasonal quadrants inside the wheel
  for (let y = 6; y <= 18; y++) {
    for (let x = 6; x <= 18; x++) {
      const dx = x - 12;
      const dy = y - 12;
      if (dx * dx + dy * dy > 36) continue;
      if (dx < 0 && dy < 0) p.px(x, y, '#6bc953'); // Spring
      else if (dx >= 0 && dy < 0) p.px(x, y, '#ffd24d'); // Summer
      else if (dx >= 0 && dy >= 0) p.px(x, y, '#e07232'); // Autumn
      else p.px(x, y, '#6ad8f5'); // Winter
    }
  }
  // Tiny seasonal highlights
  p.px(9, 9, '#ffd1e3'); // pink petal
  p.px(15, 9, '#fff7cc'); // sun glint
  p.px(15, 15, '#ffbe66'); // leaf
  p.px(9, 15, '#ffffff'); // snowflake
  // Center golden cross & hub
  p.rect(11, 5, 2, 14, '#5e3914');
  p.rect(5, 11, 14, 2, '#5e3914');
  p.ellipse(12, 12, 2.3, 2.3, '#ffe475');
  p.outline();
  return p.toDataUrl();
}

function drawSettingsIcon(): string {
  // Warm brass mechanical gear with wood core
  const p = new IconPainter();
  // Gear teeth
  p.rect(10, 3, 4, 18, '#c98a2c');
  p.rect(3, 10, 18, 4, '#c98a2c');
  p.rect(5, 5, 14, 14, '#d99c3b');
  p.ellipse(12, 12, 6.8, 6.8, '#f0be59');
  p.ellipse(11.5, 11.2, 5.4, 5.4, '#ffe28a');
  // Inner hub
  p.ellipse(12, 12, 3.2, 3.2, '#694326');
  p.ellipse(12, 12, 1.8, 1.8, '#3b2414');
  p.outline();
  return p.toDataUrl();
}

function drawObeliskIcon(): string {
  const p = new IconPainter();
  // Carved ancient runic harvest monolith with glowing amber crystal rune
  p.rect(9, 4, 6, 3, '#a6a89e');
  p.rect(10, 3, 4, 2, '#d4d6cb');
  p.rect(8, 7, 8, 12, '#7d8076');
  p.rect(9, 7, 3, 12, '#a8aba0');
  p.rect(13, 7, 3, 12, '#585b53');
  p.rect(6, 18, 12, 3, '#52544d');
  p.rect(7, 18, 10, 1, '#85887d');
  // Glowing golden/cyan core rune
  p.rect(11, 9, 2, 6, '#ffe066');
  p.px(11, 10, '#fff9d6');
  p.px(10, 11, '#f5a623');
  p.px(13, 11, '#f5a623');
  p.outline('#1c1c1a');
  return p.toDataUrl();
}

function drawHarvestYieldIcon(): string {
  const p = new IconPainter();
  // Golden wheat bundle with radiant plus glint
  p.line(7, 19, 12, 6, '#c78a22');
  p.line(12, 19, 12, 5, '#e8ad35');
  p.line(17, 19, 12, 6, '#c78a22');
  p.ellipse(12, 7.5, 4.2, 2.8, '#ffd447');
  p.ellipse(12, 11, 3.6, 2.2, '#f0b835');
  p.rect(9, 14, 6, 2, '#9c4c24'); // red-brown tie
  p.rect(17, 4, 2, 5, '#8ff578');
  p.rect(16, 5, 4, 2, '#8ff578');
  p.outline();
  return p.toDataUrl();
}

export function getMenuIconUrl(id: MenuIconId): string {
  const cached = iconDataUrlCache.get(id);
  if (cached) return cached;

  let url = '';
  if (typeof document !== 'undefined') {
    switch (id) {
      case 'bench':
        url = drawBenchIcon();
        break;
      case 'obelisk':
        url = drawObeliskIcon();
        break;
      case 'mill':
        url = drawMillIcon();
        break;
      case 'market':
        url = drawMarketIcon();
        break;
      case 'milestones':
        url = drawMilestonesIcon();
        break;
      case 'fairs':
        url = drawFairsIcon();
        break;
      case 'almanac':
        url = drawAlmanacIcon();
        break;
      case 'herbarium':
        url = drawHerbariumIcon();
        break;
      case 'prestige':
        url = drawPrestigeIcon();
        break;
      case 'amber':
        url = drawAmberIcon();
        break;
      case 'seasons':
        url = drawSeasonsIcon();
        break;
      case 'settings':
        url = drawSettingsIcon();
        break;
    }
    iconDataUrlCache.set(id, url);
  }
  return url;
}

// Dedicated 24x24 pixel-art icons for each Établi (Bench) upgrade row
function drawPlotSizeIcon(): string {
  const p = new IconPainter();
  // Tilled fertile 2x2 grid tiles + bright green "+" expansion arrow
  p.rect(3, 5, 7, 6, '#9c6334');
  p.rect(4, 6, 5, 4, '#c28248');
  p.rect(12, 5, 7, 6, '#9c6334');
  p.rect(13, 6, 5, 4, '#c28248');
  p.rect(3, 13, 7, 6, '#9c6334');
  p.rect(4, 14, 5, 4, '#c28248');
  // Sprout on top-left tile
  p.rect(6, 7, 1, 2, '#5db846');
  p.px(5, 6, '#8ee06c');
  p.px(7, 6, '#8ee06c');
  // Green plus badge at bottom-right
  p.rect(15, 13, 3, 7, '#64cf48');
  p.rect(13, 15, 7, 3, '#64cf48');
  p.rect(16, 14, 1, 5, '#c7ff9e');
  p.outline();
  return p.toDataUrl();
}

function drawScytheUpgradeIcon(): string {
  const p = new IconPainter();
  // Gleaming forged scythe + upward power spark
  p.line(5, 19, 16, 6, '#8f582b');
  p.line(6, 19, 17, 6, '#c4864b');
  p.ellipse(10.5, 7.2, 6.2, 2.6, '#9eb5c4');
  p.ellipse(10.2, 6.6, 4.8, 1.5, '#f0f8ff');
  // Upward golden glint arrow
  p.rect(16, 13, 2, 6, '#ffd24d');
  p.rect(15, 14, 4, 2, '#ffe88a');
  p.px(16, 12, '#fff9d6');
  p.outline();
  return p.toDataUrl();
}

function drawWateringIcon(): string {
  const p = new IconPainter();
  // Sky-blue watering can & sparkling droplet
  p.rect(8, 10, 9, 8, '#3b8eb5');
  p.rect(9, 11, 7, 3, '#6ac2e6');
  p.rect(16, 11, 3, 6, '#2a6b8c');
  p.rect(10, 7, 5, 3, '#2a6b8c');
  p.line(8, 14, 4, 10, '#3b8eb5');
  p.rect(3, 9, 2, 2, '#6ac2e6');
  // Water drops
  p.rect(4, 14, 2, 3, '#8ae6ff');
  p.px(4, 13, '#d9f8ff');
  p.outline('#122a38');
  return p.toDataUrl();
}

function drawBeeUpgradeIcon(): string {
  const p = new IconPainter();
  // Cute striped honeybee
  p.ellipse(11, 8, 3.2, 2.2, '#e3f6ff');
  p.ellipse(15, 8, 2.8, 2.0, '#c2e9ff');
  p.ellipse(12, 13.5, 6.2, 4.5, '#f5c236');
  p.rect(9, 10, 2, 7, '#332011');
  p.rect(13, 10, 2, 7, '#332011');
  p.px(7, 13, '#1f130a');
  p.px(18, 13, '#332011');
  p.outline();
  return p.toDataUrl();
}

function drawMillStoneIcon(): string {
  const p = new IconPainter();
  // Carved millstone wheel with golden speed glint
  p.ellipse(12, 12, 7.5, 7.5, '#a89f91');
  p.ellipse(11.5, 11.5, 6.2, 6.2, '#cfc6b8');
  p.ellipse(12, 12, 2.4, 2.4, '#5e442c');
  p.line(12, 5, 12, 19, '#8c8376');
  p.line(5, 12, 19, 12, '#8c8376');
  // Speed spark
  p.rect(17, 4, 3, 2, '#ffe066');
  p.rect(18, 3, 2, 4, '#fff6b8');
  p.outline();
  return p.toDataUrl();
}

function drawBasketIcon(): string {
  const p = new IconPainter();
  // Woven harvest basket overflowing with golden wheat & x2 sparkle
  p.ellipse(12, 8, 5, 3, '#8c5627');
  p.ellipse(12, 8, 3.5, 2, '#2b190e');
  p.rect(5, 11, 14, 8, '#c98842');
  p.rect(6, 12, 12, 2, '#e8ad64');
  p.rect(6, 15, 12, 2, '#a86c2f');
  // Golden produce peeking out
  p.ellipse(9, 10, 2.4, 2.0, '#ffd447');
  p.ellipse(14.5, 10, 2.5, 2.1, '#e85d4a');
  p.px(15, 9, '#ffb3a8');
  p.outline();
  return p.toDataUrl();
}

function drawMillSacksIcon(): string {
  const p = new IconPainter();
  // Plump tied flour sack
  p.rect(9, 4, 6, 3, '#d9c49e');
  p.rect(8, 7, 8, 2, '#a3652e'); // rope tie
  p.ellipse(12, 14.5, 6.2, 5.8, '#efe2c6');
  p.ellipse(11, 13.8, 4.4, 4.4, '#fff7e6');
  // Wheat sheaf emblem
  p.rect(11, 12, 2, 5, '#d99c36');
  p.px(10, 13, '#f5c74c');
  p.px(13, 14, '#f5c74c');
  p.outline();
  return p.toDataUrl();
}

function drawGiantCompostIcon(): string {
  const p = new IconPainter();
  // Rich glowing green compost mound + huge emerald sprout (x3!)
  p.ellipse(12, 17, 7.5, 3.8, '#5c3b1e');
  p.ellipse(12, 16.2, 5.8, 2.6, '#7a5029');
  // Giant glowing sprout
  p.rect(11, 7, 2, 9, '#3d8f38');
  p.ellipse(8.5, 9.5, 3.5, 2.2, '#62c94f');
  p.ellipse(15.5, 9.0, 3.5, 2.2, '#62c94f');
  p.ellipse(12, 6, 2.8, 2.4, '#a2f578');
  p.px(5, 6, '#ffe875');
  p.px(19, 6, '#ffe875');
  p.outline();
  return p.toDataUrl();
}

function drawChainEdgeIcon(): string {
  const p = new IconPainter();
  // Electric turquoise chain lightning arc across scythe blade
  p.ellipse(12, 12, 7.2, 7.2, '#1d5e58');
  p.ellipse(12, 12, 5.6, 5.6, '#2d8c80');
  // Jagged lightning arc
  p.line(6, 15, 11, 10, '#8ff7ff');
  p.line(11, 10, 12, 14, '#d9fdff');
  p.line(12, 14, 18, 7, '#8ff7ff');
  p.rect(17, 6, 2, 2, '#ffffff');
  p.rect(5, 15, 2, 2, '#ffffff');
  p.outline('#0c2926');
  return p.toDataUrl();
}

function drawSharpEdgeIcon(): string {
  const p = new IconPainter();
  // Whetting stone + bright crimson-gold critical spark
  p.rect(4, 15, 16, 5, '#7a756d');
  p.rect(5, 15, 14, 2, '#aba49a');
  p.line(7, 13, 17, 5, '#e8f2f7');
  p.line(8, 14, 18, 6, '#9cb0bd');
  p.rect(11, 4, 2, 6, '#ffe066');
  p.rect(9, 6, 6, 2, '#ffe066');
  p.px(11, 6, '#ffffff');
  p.outline();
  return p.toDataUrl();
}

function drawGoldenManureIcon(): string {
  const p = new IconPainter();
  // Golden shimmering sprout + sparkling gold dust (x4!)
  p.ellipse(12, 17, 7.2, 3.6, '#7a5216');
  p.ellipse(12, 16.2, 5.5, 2.5, '#b88225');
  p.rect(11, 7, 2, 9, '#d99b1e');
  p.ellipse(8.5, 9.5, 3.2, 2.0, '#ffd447');
  p.ellipse(15.5, 9.0, 3.2, 2.0, '#ffd447');
  p.ellipse(12, 6, 2.6, 2.2, '#fff5b8');
  p.px(5, 5, '#ffffff');
  p.px(18, 6, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

function drawHarvestRhythmIcon(): string {
  const p = new IconPainter();
  // Blazing harvest combo flame / speed chevrons
  p.ellipse(12, 14, 6.2, 6.4, '#c74322');
  p.ellipse(12, 12.5, 4.6, 5.2, '#eb7231');
  p.ellipse(12, 11.2, 2.8, 3.6, '#ffd24d');
  p.rect(11, 5, 2, 4, '#fff2a6');
  p.px(6, 7, '#ff9c59');
  p.px(18, 8, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

function drawAstralEdgeIcon(): string {
  const p = new IconPainter();
  // Radiant cyan-violet astral 4-point star
  p.ellipse(12, 12, 7.2, 7.2, '#2d2463');
  p.ellipse(12, 12, 5.4, 5.4, '#4c3e9c');
  p.rect(11, 3, 2, 18, '#8ff7ff');
  p.rect(3, 11, 18, 2, '#8ff7ff');
  p.ellipse(12, 12, 3.2, 3.2, '#d9faff');
  p.rect(11, 11, 2, 2, '#ffffff');
  p.outline('#140f33');
  return p.toDataUrl();
}

function drawCrossScytheIcon(): string {
  const p = new IconPainter();
  // 5-tile cross pattern with golden center blade
  p.rect(9, 3, 6, 18, '#d99c3b');
  p.rect(3, 9, 18, 6, '#d99c3b');
  p.rect(10, 4, 4, 16, '#ffe066');
  p.rect(4, 10, 16, 4, '#ffe066');
  p.rect(10, 10, 4, 4, '#ffffff');
  p.outline();
  return p.toDataUrl();
}

function drawMillerCraftIcon(): string {
  const p = new IconPainter();
  // Twin golden wheat loaves (x2 craft!)
  p.ellipse(9, 13, 5.2, 4.2, '#b86a22');
  p.ellipse(8.8, 12.2, 4.0, 3.0, '#eb9d42');
  p.ellipse(15, 15, 5.2, 4.2, '#b86a22');
  p.ellipse(14.8, 14.2, 4.0, 3.0, '#f5b85b');
  p.rect(16, 5, 3, 2, '#ffe066');
  p.rect(17, 4, 2, 4, '#fff6b8');
  p.outline();
  return p.toDataUrl();
}

function drawMarketScaleIcon(): string {
  const p = new IconPainter();
  // Brass merchant balance scale
  p.rect(11, 5, 2, 14, '#c78a28');
  p.rect(7, 18, 10, 3, '#8f5a16');
  p.rect(4, 7, 16, 2, '#f5c74c');
  p.line(5, 9, 4, 13, '#d9a438');
  p.line(7, 9, 8, 13, '#d9a438');
  p.rect(3, 13, 6, 2, '#ffe066');
  p.line(17, 9, 16, 13, '#d9a438');
  p.line(19, 9, 20, 13, '#d9a438');
  p.rect(15, 13, 6, 2, '#ffe066');
  p.outline();
  return p.toDataUrl();
}

function drawAutoLoopIcon(): string {
  const p = new IconPainter();
  // Crisp emerald infinity/cycle arrows
  p.ellipse(12, 12, 7.2, 7.2, '#3d8739');
  p.ellipse(12, 12, 4.2, 4.2, '#1a2414');
  p.rect(14, 4, 5, 4, '#7be067');
  p.rect(5, 16, 5, 4, '#7be067');
  p.outline();
  return p.toDataUrl();
}

function drawSprinklerIcon(): string {
  const p = new IconPainter();
  // Golden-blue misty raincloud over sprout
  p.ellipse(12, 8, 6.2, 3.6, '#7ecdf0');
  p.ellipse(11.5, 7.2, 4.5, 2.5, '#c7f2ff');
  p.rect(7, 13, 2, 3, '#5cc2eb');
  p.rect(11, 14, 2, 3, '#5cc2eb');
  p.rect(15, 13, 2, 3, '#5cc2eb');
  p.rect(10, 18, 4, 3, '#64cf48');
  p.outline('#122a38');
  return p.toDataUrl();
}

function drawAutoBenchIcon(): string {
  const p = new IconPainter();
  // Gear + hammer workbench automation emblem
  p.rect(4, 14, 16, 5, '#b8763b');
  p.rect(5, 14, 14, 2, '#e8ad64');
  p.ellipse(12, 9, 5.2, 5.2, '#f0be59');
  p.ellipse(12, 9, 2.2, 2.2, '#4a3019');
  p.px(12, 3, '#ffe28a');
  p.px(18, 9, '#ffe28a');
  p.px(6, 9, '#ffe28a');
  p.outline();
  return p.toDataUrl();
}

function drawMerchantBellIcon(): string {
  const p = new IconPainter();
  // Shining golden village market bell
  p.rect(11, 4, 2, 3, '#a66b14');
  p.ellipse(12, 12, 5.5, 5.8, '#e6a324');
  p.ellipse(11.4, 11.2, 3.8, 4.4, '#ffd859');
  p.rect(5, 16, 14, 3, '#d48b1c');
  p.ellipse(12, 19.5, 2.2, 1.8, '#fff2b2');
  p.outline();
  return p.toDataUrl();
}

function drawButterflyWingsIcon(): string {
  const p = new IconPainter();
  // Radiant golden butterfly wings
  p.ellipse(7.5, 10, 4.2, 4.6, '#ffd24d');
  p.ellipse(16.5, 10, 4.2, 4.6, '#ffd24d');
  p.ellipse(8.2, 15.5, 3.0, 3.2, '#f5a623');
  p.ellipse(15.8, 15.5, 3.0, 3.2, '#f5a623');
  p.px(7, 9, '#fff7cc');
  p.px(17, 9, '#fff7cc');
  p.rect(11, 7, 2, 11, '#4f2b11');
  p.outline();
  return p.toDataUrl();
}

export function getBenchUpgradeIconUrl(id: BenchUpgradeId): string {
  const cached = benchIconCache.get(id);
  if (cached) return cached;

  let url = '';
  if (typeof document !== 'undefined') {
    switch (id) {
      case 'scythe':
        url = drawScytheUpgradeIcon();
        break;
      case 'watering':
        url = drawWateringIcon();
        break;
      case 'harvest_yield':
        url = drawHarvestYieldIcon();
        break;
      case 'basket':
        url = drawBasketIcon();
        break;
      case 'mill_stone':
        url = drawMillStoneIcon();
        break;
      case 'sharp_edge':
        url = drawSharpEdgeIcon();
        break;
      case 'giant_compost':
        url = drawGiantCompostIcon();
        break;
      case 'golden_manure':
        url = drawGoldenManureIcon();
        break;
      case 'harvest_rhythm':
        url = drawHarvestRhythmIcon();
        break;
      case 'chain_edge':
        url = drawChainEdgeIcon();
        break;
      case 'astral_edge':
        url = drawAstralEdgeIcon();
        break;
    }
    benchIconCache.set(id, url);
  }
  return url;
}

export function getWorkshopUpgradeIconUrl(id: WorkshopUpgradeId): string {
  const cached = workshopIconCache.get(id);
  if (cached) return cached;

  let url = '';
  if (typeof document !== 'undefined') {
    switch (id) {
      case 'plot_size':
        url = drawPlotSizeIcon();
        break;
      case 'apiary_hives':
        url = drawBeeUpgradeIcon();
        break;
      case 'mill_silos':
        url = drawMillSacksIcon();
        break;
      case 'cross_scythe':
        url = drawCrossScytheIcon();
        break;
      case 'area_watering':
        url = drawWateringIcon();
        break;
      case 'miller_craft':
        url = drawMillerCraftIcon();
        break;
      case 'market_scale':
        url = drawMarketScaleIcon();
        break;
      case 'special_resonance':
        url = drawGoldenManureIcon();
        break;
      case 'giant_fertilizer':
        url = drawGiantCompostIcon();
        break;
      case 'golden_pollen':
        url = drawGoldenManureIcon();
        break;
      case 'amber_sap':
        url = drawAmberIcon();
        break;
      case 'auto_mill_loop':
        url = drawAutoLoopIcon();
        break;
      case 'auto_sprinkler':
        url = drawSprinklerIcon();
        break;
      case 'auto_bench':
        url = drawAutoBenchIcon();
        break;
      case 'merchant_bell':
        url = drawMerchantBellIcon();
        break;
      case 'butterfly_wings':
        url = drawButterflyWingsIcon();
        break;
    }
    workshopIconCache.set(id, url);
  }
  return url;
}
