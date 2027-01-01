import { useRef } from 'react';
import { LAND_H, LAND_W, drawVillageLand, getLotAt } from '../../canvas/village/land';
import type { GameState } from '../../engine/types';
import { useCanvasLoop } from '../hooks/useCanvasLoop';

const HAMMER_MS = 180;

interface LandMapProps {
  state: GameState;
  selected: number | null;
  moving: number | null;
  onTapLot: (lot: number) => void;
  onHammer: () => boolean;
}

/** The land of the player: each tap picks a lot, or hammers on the building site. */
export function LandMap({ state, selected, moving, onTapLot, onHammer }: LandMapProps) {
  const hammeredAt = useRef(-Infinity);
  const canvasRef = useCanvasLoop((ctx, clock) => {
    const hammer = Math.max(0, 1 - (performance.now() - hammeredAt.current) / HAMMER_MS);
    drawVillageLand(ctx, { state, clock, selected, moving, hammer });
  }, state.settings.reducedMotion);

  return (
    <canvas
      ref={canvasRef}
      width={LAND_W}
      height={LAND_H}
      role="img"
      aria-label="Terrain du Village"
      className="ui-scene block w-full pixelated cursor-pointer"
      style={{ touchAction: 'pan-y' }}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const lot = getLotAt(
          ((e.clientX - rect.left) / rect.width) * LAND_W,
          ((e.clientY - rect.top) / rect.height) * LAND_H,
        );
        if (lot === null) return;
        if (moving === null && state.village.site?.lot === lot && onHammer()) {
          hammeredAt.current = performance.now();
        }
        onTapLot(lot);
      }}
    />
  );
}
