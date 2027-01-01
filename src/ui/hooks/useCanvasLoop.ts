import { useEffect, useRef, type RefObject } from 'react';

/** Pixel-art animations look right, and spare the battery, at a low frame rate. */
const FRAME_MS = 50;
const STILL_FRAME_MS = 400;

/**
 * Draws a canvas again and again with the latest values of the screen. `clock` counts the seconds
 * since it opened; with reduced motion it stays at 0 and the canvas only follows the game.
 */
export function useCanvasLoop(
  draw: (ctx: CanvasRenderingContext2D, clock: number) => void,
  reducedMotion: boolean,
): RefObject<HTMLCanvasElement | null> {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const start = performance.now();
    let lastDraw = -Infinity;
    let rafId = 0;
    const frame = (now: number) => {
      if (now - lastDraw >= (reducedMotion ? STILL_FRAME_MS : FRAME_MS)) {
        lastDraw = now;
        drawRef.current(ctx, reducedMotion ? 0 : Math.max(0, now - start) / 1000);
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  return canvasRef;
}
