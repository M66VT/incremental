// High-craft Neo-Pixel Art sprite registry & offscreen canvas cache.

import {
  bakeApple,
  bakeBerry,
  bakeBud,
  bakeLavender,
  bakePumpkin,
  bakeSeed,
  bakeSprout,
  bakeStarflower,
  bakeWheat,
} from './sprites/crops';
import {
  bakeBee,
  bakeButterfly,
  bakeMillFox,
  bakeNightOwl,
  bakeSheepdog,
} from './sprites/creatures';
import { bakeMotherTree, bakeWindmill } from './sprites/landmarks';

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

const SPRITE_BAKERS: Record<SpriteId, () => HTMLCanvasElement> = {
  seed: bakeSeed,
  sprout: bakeSprout,
  bud_wheat: () => bakeBud('#c9801c', '#f2c144', '#fff2b0'),
  bud_apple: () => bakeBud('#b02b2b', '#eb5349', '#ffc2b8'),
  bud_berry: () => bakeBud('#592c80', '#9a5bd4', '#e6ccff'),
  bud_pumpkin: () => bakeBud('#c25016', '#f28b30', '#ffd796'),
  bud_lavender: () => bakeBud('#623a9c', '#a375e3', '#eadbff'),
  bud_starflower: () => bakeBud('#2e90c9', '#66d9ff', '#ffffff'),
  wheat: bakeWheat,
  apple: bakeApple,
  berry: bakeBerry,
  pumpkin: bakePumpkin,
  lavender: bakeLavender,
  starflower: bakeStarflower,
  bee: bakeBee,
  butterfly: bakeButterfly,
  sheepdog: bakeSheepdog,
  mill_fox: bakeMillFox,
  night_owl: bakeNightOwl,
  windmill: () => bakeWindmill(false),
  windmill_active: () => bakeWindmill(true),
  tree_terroir: () => bakeMotherTree('terroir'),
  tree_golden: () => bakeMotherTree('golden'),
  tree_celestial: () => bakeMotherTree('celestial'),
};

const spriteCache = new Map<SpriteId, HTMLCanvasElement>();

export function getSpriteCanvas(id: SpriteId): HTMLCanvasElement {
  const existing = spriteCache.get(id);
  if (existing) return existing;

  const canvas = SPRITE_BAKERS[id]();
  spriteCache.set(id, canvas);
  return canvas;
}
