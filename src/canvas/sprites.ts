/** Crop, landmark and bee sprites, each drawn once then kept. */
import type { BeeId, CropId } from '../engine/types';
import { bakeBee } from './sprites/bees';
import {
  bakeApple,
  bakeBerry,
  bakeBud,
  bakePumpkin,
  bakeSeed,
  bakeSprout,
  bakeStubble,
  bakeWheat,
} from './sprites/crops';
import { bakeMotherTree, bakeWindmill, type TreeKind } from './sprites/landmarks';
import { bakeGrape, bakeLotus, bakeLotusBud, bakeMushroom, bakeMushroomBud } from './sprites/lateCrops';
import { gildSprite, tintSprite } from './sprites/recolor';

export type SpriteId =
  | CropId
  | `bud_${CropId}`
  | 'seed'
  | 'sprout'
  | 'stubble'
  | 'windmill'
  | 'windmill_active'
  | `tree_${TreeKind}`
  | `bee_${BeeId}`;

const SPRITE_BAKERS: Record<SpriteId, () => HTMLCanvasElement> = {
  seed: bakeSeed,
  sprout: bakeSprout,
  bud_wheat: () => bakeBud('#c9801c', '#f2c144', '#fff2b0'),
  bud_apple: () => bakeBud('#b02b2b', '#eb5349', '#ffc2b8'),
  bud_berry: () => bakeBud('#4c2278', '#9252d9', '#d9f6ff'),
  bud_pumpkin: () => bakeBud('#a63e10', '#f08229', '#ffe46b'),
  bud_grape: () => bakeBud('#25357f', '#5d7eec', '#f2f6ff'),
  bud_mushroom: bakeMushroomBud,
  bud_lotus: bakeLotusBud,
  wheat: bakeWheat,
  apple: bakeApple,
  berry: bakeBerry,
  pumpkin: bakePumpkin,
  grape: bakeGrape,
  mushroom: bakeMushroom,
  lotus: bakeLotus,
  stubble: bakeStubble,
  windmill: () => bakeWindmill(false),
  windmill_active: () => bakeWindmill(true),
  tree_terroir: () => bakeMotherTree('terroir'),
  tree_golden: () => bakeMotherTree('golden'),
  tree_storm: () => bakeMotherTree('storm'),
  tree_celestial: () => bakeMotherTree('celestial'),
  bee_reaper: () => bakeBee('reaper'),
  bee_waterer: () => bakeBee('waterer'),
  bee_gleaner: () => bakeBee('gleaner'),
  bee_queen: () => bakeBee('queen'),
};

const dataUrlCache = new Map<SpriteId, string>();

function cachedSprites(bake: (id: SpriteId) => HTMLCanvasElement): (id: SpriteId) => HTMLCanvasElement {
  const cache = new Map<SpriteId, HTMLCanvasElement>();
  return (id) => {
    const hit = cache.get(id);
    if (hit) return hit;
    const built = bake(id);
    cache.set(id, built);
    return built;
  };
}

export const getSprite = cachedSprites((id) => SPRITE_BAKERS[id]());

/** Warm-white silhouette of a sprite, for a hit or bloom flash that does not bleed on the ground. */
export const getFlashSprite = cachedSprites((id) => tintSprite(getSprite(id), '#fffbe6', 1));

/** Golden version of a crop, larger than the plain one by `GOLDEN_PAD` pixels on each side. */
export const getGoldenSprite = cachedSprites((id) => gildSprite(getSprite(id)));

export function getSpriteDataUrl(id: SpriteId): string {
  if (typeof document === 'undefined') return '';
  const hit = dataUrlCache.get(id);
  if (hit !== undefined) return hit;
  const url = getSprite(id).toDataURL();
  dataUrlCache.set(id, url);
  return url;
}
