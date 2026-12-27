import { PixelPainter } from './pixelPainter';
import { bakeBud, bakeSeed, bakeSprout, bakeWheat } from './sprites/crops';
import { bakeMotherTree, bakeWindmill } from './sprites/landmarks';

export type SpriteId =
  | 'seed'
  | 'sprout'
  | 'bud_wheat'
  | 'wheat'
  | 'wheat_golden'
  | 'stubble'
  | 'windmill'
  | 'windmill_active'
  | 'tree_terroir';

function bakeStubble(): HTMLCanvasElement {
  // Freshly sliced golden wheat stalks resting on rich earth
  const p = new PixelPainter(24);
  const stalks: [number, number, number][] = [
    [6, 17, 4],
    [9, 15, 6],
    [12, 16, 5],
    [15, 15, 6],
    [17, 17, 4],
  ];
  for (const [x, y, h] of stalks) {
    p.rect(x, y, 2, h, '#c98e2b');
    p.px(x, y, '#fff2b0'); // fresh diagonal cut highlight
    p.px(x + 1, y + 1, '#f2c144');
  }
  // Tiny fallen straw bits around the cut base
  p.rect(4, 20, 3, 1, '#e8b648');
  p.rect(18, 20, 3, 1, '#e8b648');
  p.outline('#382010');
  return p.canvas;
}

function bakeGoldenWheat(): HTMLCanvasElement {
  // Radiant sunlit amber-gold wheat sheaf with bright specular glint
  const p = new PixelPainter(24);
  // Warm golden stems
  p.line(12, 21, 9, 12, '#c98216');
  p.line(12, 21, 12, 10, '#e39e1e');
  p.line(12, 21, 15, 12, '#c98216');
  // Lush golden grain heads
  p.ellipse(8.5, 10, 2.3, 4.2, '#f5b82e');
  p.ellipse(8.2, 9.5, 1.3, 3.0, '#fff2a6');
  p.ellipse(15.5, 10, 2.3, 4.2, '#f5b82e');
  p.ellipse(15.2, 9.5, 1.3, 3.0, '#fff2a6');
  p.ellipse(12, 8.2, 2.8, 5.0, '#ffd447');
  p.ellipse(11.6, 7.6, 1.6, 3.6, '#fffbe0');
  // Bright solar sparkles
  p.px(6, 5, '#ffffff');
  p.px(17, 5, '#fff5b8');
  p.px(12, 2, '#ffffff');
  p.outline('#522b06');
  return p.canvas;
}

const SPRITE_BAKERS: Record<SpriteId, () => HTMLCanvasElement> = {
  seed: bakeSeed,
  sprout: bakeSprout,
  bud_wheat: () => bakeBud('#c9801c', '#f2c144', '#fff2b0'),
  wheat: bakeWheat,
  wheat_golden: bakeGoldenWheat,
  stubble: bakeStubble,
  windmill: () => bakeWindmill(false),
  windmill_active: () => bakeWindmill(true),
  tree_terroir: () => bakeMotherTree('terroir'),
};

const cache = new Map<SpriteId, HTMLCanvasElement>();
const flashCache = new Map<SpriteId, HTMLCanvasElement>();

export function getSprite(id: SpriteId): HTMLCanvasElement {
  const hit = cache.get(id);
  if (hit) return hit;
  const built = SPRITE_BAKERS[id]();
  cache.set(id, built);
  return built;
}

/**
 * Pure warm-white silhouette of a sprite for pixel-perfect hit/bloom flash
 * without bleeding onto the terrain behind it.
 */
export function getFlashSprite(id: SpriteId): HTMLCanvasElement {
  const hit = flashCache.get(id);
  if (hit) return hit;
  const src = getSprite(id);
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fffbe6';
  ctx.fillRect(0, 0, c.width, c.height);
  flashCache.set(id, c);
  return c;
}
