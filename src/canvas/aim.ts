/** Where the tool acts: above the thumb on a touch screen, so that the hand never hides the crop. */
export interface AimPoint {
  x: number;
  y: number;
  /** The tool stays under the thumb: the player pressed the crop itself and nothing lies above. */
  direct: boolean;
}

/** The mark of a Boss is smaller than a crop: this size gives it the same clearance. */
export const ARENA_TARGET_PX = 58;
/** From the point of contact to the tip of a thumb, in CSS pixels. */
const THUMB_TIP_PX = 32;
/** Extra reach, in tiles, that clears the lower half of the crop. */
const CLEAR_TILES = 0.6;

export function getAimLift(tileSize: number): number {
  return THUMB_TIP_PX + tileSize * CLEAR_TILES;
}

/**
 * Lifts the tool above the thumb. Pressing a crop directly still works: when the lifted tool
 * reaches no plot but the thumb does, the tool comes back under it.
 */
export function getAimPoint(
  thumb: { x: number; y: number },
  tileSize: number,
  touch: boolean,
  reachesPlot: (x: number, y: number) => boolean,
): AimPoint {
  if (!touch) return { ...thumb, direct: true };
  const y = thumb.y - getAimLift(tileSize);
  const direct = !reachesPlot(thumb.x, y) && reachesPlot(thumb.x, thumb.y);
  return { x: thumb.x, y: direct ? thumb.y : y, direct };
}
