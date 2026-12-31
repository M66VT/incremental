import { describe, expect, it } from 'vitest';
import { getAimLift, getAimPoint } from './aim';

const TILE = 58;
/** A single plot centered on (200, 300). */
const onPlot = (x: number, y: number) => Math.hypot(x - 200, y - 300) <= TILE * 0.6;

describe('Tool above the thumb', () => {
  it('acts above the thumb on a touch screen, clear of the crop', () => {
    const thumb = { x: 200, y: 300 + getAimLift(TILE) };
    const aim = getAimPoint(thumb, TILE, true, onPlot);
    expect(aim).toEqual({ x: 200, y: 300, direct: false });
    expect(getAimLift(TILE)).toBeGreaterThan(TILE / 2 + 30);
  });

  it('still works when the thumb presses the only crop', () => {
    expect(getAimPoint({ x: 200, y: 300 }, TILE, true, onPlot)).toEqual({ x: 200, y: 300, direct: true });
  });

  it('stays lifted away from every plot, and follows a mouse exactly', () => {
    expect(getAimPoint({ x: 20, y: 600 }, TILE, true, onPlot).direct).toBe(false);
    expect(getAimPoint({ x: 200, y: 400 }, TILE, false, onPlot)).toEqual({ x: 200, y: 400, direct: true });
  });
});
