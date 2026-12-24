import { useEffect, useRef } from 'react';
import { sfx } from '../audio/sfx';
import { FarmRenderer } from '../canvas/FarmRenderer';
import { isAbundantWave } from '../engine/simulation';
import type { GameState, VisualEvent } from '../engine/types';

interface FarmCanvasProps {
  stateRef: React.MutableRefObject<GameState>;
  pendingEventsRef: React.MutableRefObject<VisualEvent[]>;
  onInteractTile: (tileIndex: number) => void;
  onCatchButterfly: () => void;
  onTapWindmill: () => void;
}

export function FarmCanvas({
  stateRef,
  pendingEventsRef,
  onInteractTile,
  onCatchButterfly,
  onTapWindmill,
}: FarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FarmRenderer | null>(null);
  const draggingRef = useRef(false);
  const lastTileRef = useRef<number | null>(null);
  const lastTileTimeRef = useRef<number>(0);

  if (!rendererRef.current) {
    rendererRef.current = new FarmRenderer();
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const renderer = rendererRef.current!;
      if (pendingEventsRef.current.length > 0) {
        const sound = stateRef.current.settings.soundEnabled;
        for (const ev of pendingEventsRef.current) {
          if (ev.kind === 'water') sfx.water(sound);
          else if (ev.kind === 'hit') sfx.hit(sound, ev.crit);
          else if (ev.kind === 'harvest') sfx.harvest(sound, ev.golden || ev.giant);
          else if (ev.kind === 'wave_unlock' || ev.kind === 'fair_complete' || ev.kind === 'card_tier_up')
            sfx.milestone(sound);
          else if (ev.kind === 'butterfly_catch') sfx.butterfly(sound);
        }
        renderer.pushEvents(pendingEventsRef.current, stateRef.current.settings.reducedMotion);
        pendingEventsRef.current.length = 0;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      renderer.render(ctx, rect.width, rect.height, stateRef.current, dt);
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef, pendingEventsRef]);

  const handlePointer = (clientX: number, clientY: number, isMove: boolean) => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const rect = canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    // Prioritize catching the Golden Butterfly!
    if (renderer.hitTestButterfly(lx, ly)) {
      onCatchButterfly();
      return;
    }

    // Direct tap on the Windmill opens the Mill screen
    if (!isMove && renderer.hitTestWindmill(lx, ly)) {
      onTapWindmill();
      return;
    }

    const tileIndex = renderer.hitTestTile(lx, ly);
    if (tileIndex === null) return;

    const now = performance.now();
    if (isMove && tileIndex === lastTileRef.current && now - lastTileTimeRef.current < 160) {
      return;
    }
    lastTileRef.current = tileIndex;
    lastTileTimeRef.current = now;
    onInteractTile(tileIndex);
  };

  const abundant = isAbundantWave(stateRef.current.currentRun);

  return (
    <div className="relative flex-1 w-full select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Parcelle de la ferme 4 par 4 : touchez ou glissez pour arroser et récolter"
        className="w-full h-full block pixelated touch-none cursor-pointer"
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointer(e.clientX, e.clientY, false);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          handlePointer(e.clientX, e.clientY, true);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
          lastTileRef.current = null;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
          lastTileRef.current = null;
        }}
      />

      {abundant && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 bg-[#5c390c]/95 border border-[#ffe066] text-[#fff2b2] text-xs font-black px-3 py-1 rounded-full shadow-md whitespace-nowrap">
          ★ VAGUE ABONDANTE (×2) ★
        </div>
      )}
    </div>
  );
}
