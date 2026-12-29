import { PixelPainter } from './pixelPainter';
import { bakeApple, bakeBerry, bakeBud, bakeSeed, bakeSprout, bakeWheat } from './sprites/crops';
import { bakeMotherTree, bakeWindmill } from './sprites/landmarks';

export type SpriteId =
  | 'seed'
  | 'sprout'
  | 'bud_wheat'
  | 'bud_apple'
  | 'bud_berry'
  | 'wheat'
  | 'apple'
  | 'berry'
  | 'stubble'
  | 'windmill'
  | 'windmill_active'
  | 'tree_terroir'
  | 'bee'
  | 'bee_waterer';

function bakeStubble(): HTMLCanvasElement {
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
    p.px(x, y, '#fff2b0');
    p.px(x + 1, y + 1, '#f2c144');
  }
  p.rect(4, 20, 3, 1, '#e8b648');
  p.rect(18, 20, 3, 1, '#e8b648');
  p.outline('#382010');
  return p.canvas;
}

interface BeeCoat {
  shade: string;
  main: string;
  light: string;
  stripes: string;
  outline: string;
}

const REAPER_COAT: BeeCoat = {
  shade: '#e8a825',
  main: '#ffd859',
  light: '#fff4b8',
  stripes: '#3b2414',
  outline: '#2a170f',
};
const WATERER_COAT: BeeCoat = {
  shade: '#2590c4',
  main: '#4cc4f2',
  light: '#c9f4ff',
  stripes: '#1b4766',
  outline: '#12293b',
};

function bakeBee(coat: BeeCoat): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  // Translucent fluttering wings
  p.ellipse(9.5, 8.5, 3.2, 2.4, '#d9f2ff');
  p.ellipse(9.2, 8.0, 2.0, 1.4, '#ffffff');
  p.ellipse(14.5, 8.5, 3.2, 2.4, '#c7e8fa');
  p.ellipse(14.2, 8.0, 2.0, 1.4, '#ffffff');
  // Plump fuzzy bee body
  p.ellipse(12, 13.5, 5.8, 4.2, coat.shade);
  p.ellipse(11.8, 12.6, 5.0, 3.0, coat.main);
  p.ellipse(11.0, 11.4, 3.2, 1.4, coat.light);
  // Dark brown stripes
  p.rect(9, 10, 2, 7, coat.stripes);
  p.rect(13, 10, 2, 7, coat.stripes);
  // Cute face & eyes (faces left)
  p.px(7, 13, '#24140a');
  p.px(7, 12, '#ffffff');
  // Tiny stinger
  p.rect(18, 13, 2, 1, coat.stripes);
  p.outline(coat.outline);
  return p.canvas;
}

const SPRITE_BAKERS: Record<SpriteId, () => HTMLCanvasElement> = {
  seed: bakeSeed,
  sprout: bakeSprout,
  bud_wheat: () => bakeBud('#c9801c', '#f2c144', '#fff2b0'),
  bud_apple: () => bakeBud('#b02b2b', '#eb5349', '#ffc2b8'),
  bud_berry: () => bakeBud('#4c2278', '#9252d9', '#d9f6ff'),
  wheat: bakeWheat,
  apple: bakeApple,
  berry: bakeBerry,
  stubble: bakeStubble,
  windmill: () => bakeWindmill(false),
  windmill_active: () => bakeWindmill(true),
  tree_terroir: () => bakeMotherTree('terroir'),
  bee: () => bakeBee(REAPER_COAT),
  bee_waterer: () => bakeBee(WATERER_COAT),
};

const cache = new Map<SpriteId, HTMLCanvasElement>();
const flashCache = new Map<SpriteId, HTMLCanvasElement>();
const dataUrlCache = new Map<SpriteId, string>();

export function getSprite(id: SpriteId): HTMLCanvasElement {
  const hit = cache.get(id);
  if (hit) return hit;
  const built = SPRITE_BAKERS[id]();
  cache.set(id, built);
  return built;
}

export function getSpriteDataUrl(id: SpriteId): string {
  if (typeof document === 'undefined') return '';
  const hit = dataUrlCache.get(id);
  if (hit !== undefined) return hit;
  const url = getSprite(id).toDataURL();
  dataUrlCache.set(id, url);
  return url;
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
