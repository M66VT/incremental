import { useEffect, useRef } from 'react';
import { PLACE_SCENES, SCENE_H, SCENE_W, type ScenePlace } from '../../canvas/placeScenes';

/** Pixel-art animations look right, and spare the battery, at a low frame rate. */
const FRAME_MS = 70;

interface PlaceSceneProps {
  place: ScenePlace;
  activity: number;
  reducedMotion: boolean;
}

/** Animated banner giving each menu screen its own place. Still image with reduced motion. */
export function PlaceScene({ place, activity, reducedMotion }: PlaceSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activityRef = useRef(activity);
  activityRef.current = activity;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const start = performance.now();
    let lastDraw = -Infinity;
    let rafId = 0;
    const frame = (now: number) => {
      if (now - lastDraw >= FRAME_MS) {
        lastDraw = now;
        PLACE_SCENES[place](ctx, {
          clock: reducedMotion ? 0 : Math.max(0, now - start) / 1000,
          activity: activityRef.current,
        });
      }
      if (!reducedMotion) rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [place, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={SCENE_W}
      height={SCENE_H}
      aria-hidden="true"
      className="ui-scene block w-full pixelated"
    />
  );
}
