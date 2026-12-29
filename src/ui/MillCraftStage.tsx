import { useEffect, useRef } from 'react';
import { drawMillStage, MILL_STAGE_HEIGHT, type MillStationFrame } from '../canvas/millStations';

const COLUMN_WIDTH = 90;
const MIN_WIDTH = 240;
const MAX_WIDTH = 360; // Beyond that the stage would look squeezed on a phone

interface MillCraftStageProps {
  stations: readonly MillStationFrame[];
  speedMultiplier: number;
  reducedMotion: boolean;
}

/** Animated Mill interior: one working station per known recipe. */
export function MillCraftStage({ stations, speedMultiplier, reducedMotion }: MillCraftStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ stations, speedMultiplier });
  propsRef.current = { stations, speedMultiplier };
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, stations.length * COLUMN_WIDTH));
  // Without animation, redraw only when a station starts or stops
  const stillKey = reducedMotion ? stations.map((s) => Number(s.running)).join('') : '';

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let rafId = 0;
    let angle = 0;
    let clock = 0;
    let lastTs = performance.now();

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const { stations: current, speedMultiplier: speed } = propsRef.current;
      if (!reducedMotion) {
        clock += dt;
        if (current.some((s) => s.id === 'flour' && s.running)) angle += dt * 2.1 * speed;
      }
      drawMillStage(ctx, width, { stations: current, speed, clock, angle });
      if (!reducedMotion) rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, stillKey, width]);

  return (
    <div className="relative rounded-xl overflow-hidden border-2 border-[#3b2210] bg-[#24160d] shadow-inner">
      <canvas
        ref={canvasRef}
        width={width}
        height={MILL_STAGE_HEIGHT}
        className="w-full h-[88px] block pixelated"
        aria-label="Animation des postes du Moulin"
      />
    </div>
  );
}
