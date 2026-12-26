import { useEffect, useRef } from 'react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import { FarmRenderer } from '../canvas/FarmRenderer';
import { WAVE_MILESTONE_BY_ID } from '../engine/config';
import {
  getDewYieldBonus,
  getMomentumDamageMultiplier,
  isAbundantWave,
  isWaveMechanicUnlocked,
} from '../engine/simulation';
import type { GameState, VisualEvent } from '../engine/types';

interface FarmCanvasProps {
  stateRef: React.MutableRefObject<GameState>;
  pendingEventsRef: React.MutableRefObject<VisualEvent[]>;
  onInteractTile: (tileIndex: number) => void;
  onCatchButterfly: () => void;
  onTapWindmill: () => void;
  onTapMotherTree: () => void;
  onMilestoneUnlocked?: (label: string) => void;
}

export function FarmCanvas({
  stateRef,
  pendingEventsRef,
  onInteractTile,
  onCatchButterfly,
  onTapWindmill,
  onTapMotherTree,
  onMilestoneUnlocked,
}: FarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FarmRenderer | null>(null);
  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const activePointerRef = useRef<{ x: number; y: number } | null>(null);
  const lastTileRef = useRef<number | null>(null);
  const lastTileTimeRef = useRef<number>(0);

  // Keep latest callbacks in a ref so the RAF loop NEVER tears down on every 100ms state sync!
  const callbacksRef = useRef({
    onInteractTile,
    onMilestoneUnlocked,
  });
  callbacksRef.current = {
    onInteractTile,
    onMilestoneUnlocked,
  };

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
      const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      const rect = canvas.getBoundingClientRect();

      if (cssW >= 20 && cssH >= 20) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(cssW * dpr));
        const targetH = Math.max(1, Math.round(cssH * dpr));

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const renderer = rendererRef.current!;

        // Mobile Hold-to-Harvest / Hold-to-Water: keep acting smoothly while thumb is held down!
        if (draggingRef.current && activePointerRef.current) {
          const now = performance.now();
          if (now - lastTileTimeRef.current >= 135) {
            const lx = activePointerRef.current.x - rect.left;
            const ly = activePointerRef.current.y - rect.top;
            const heldTile = renderer.hitTestTile(lx, ly);
            if (heldTile !== null) {
              lastTileRef.current = heldTile;
              lastTileTimeRef.current = now;
              callbacksRef.current.onInteractTile(heldTile);
            }
          }
        }

        if (pendingEventsRef.current.length > 0) {
          const sound = stateRef.current.settings.soundEnabled;
          const vib = !stateRef.current.settings.reducedMotion;
          // Cap SFX per frame so 3x3 / 4x4 AoE clicks play crisp single sounds instead of stacking 16x!
          let playedWater = false;
          let playedHit = false;
          let playedHarvest = false;
          for (const ev of pendingEventsRef.current) {
            if (ev.kind === 'water') {
              if (!playedWater) {
                sfx.water(sound);
                playedWater = true;
              }
            } else if (ev.kind === 'hit') {
              if (!playedHit || ev.crit || ev.astral) {
                sfx.hit(sound, ev.crit, ev.astral);
                playedHit = true;
              }
              if (ev.crit || ev.astral) haptics.crit(vib);
            } else if (ev.kind === 'harvest') {
              if (!playedHarvest || ev.golden || ev.giant) {
                sfx.harvest(sound, ev.golden || ev.giant);
                playedHarvest = true;
              }
              if (ev.golden || ev.giant) haptics.special(vib);
              else haptics.tap(vib);
            } else if (
              ev.kind === 'wave_unlock' ||
              ev.kind === 'fair_complete' ||
              ev.kind === 'card_tier_up' ||
              ev.kind === 'level_up'
            ) {
              sfx.milestone(sound);
              haptics.milestone(vib);
              if (ev.kind === 'wave_unlock' && ev.milestoneId && callbacksRef.current.onMilestoneUnlocked) {
                const m = WAVE_MILESTONE_BY_ID[ev.milestoneId];
                callbacksRef.current.onMilestoneUnlocked(`Nouvelle mécanique V.${m.wave} : ${m.name} !`);
              } else if (ev.kind === 'level_up' && callbacksRef.current.onMilestoneUnlocked) {
                callbacksRef.current.onMilestoneUnlocked(`★ Niveau ${ev.level} atteint !`);
              }
            } else if (ev.kind === 'butterfly_catch' || ev.kind === 'amber_drop') {
              sfx.butterfly(sound);
              haptics.special(vib);
            }
          }
          renderer.pushEvents(pendingEventsRef.current, stateRef.current.settings.reducedMotion);
          pendingEventsRef.current.length = 0;
        }

        // Unconditionally reset the transform matrix every single frame to guarantee 0 zoom/scale drift!
        const scaleX = canvas.width / cssW;
        const scaleY = canvas.height / cssH;
        ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        try {
          renderer.render(ctx, cssW, cssH, stateRef.current, dt);
        } finally {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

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

    if (isMove) {
      renderer.addTrailPoint(lx, ly, stateRef.current.settings.reducedMotion);
    }

    if (renderer.hitTestButterfly(lx, ly)) {
      onCatchButterfly();
      return;
    }

    if (!isMove && renderer.hitTestWindmill(lx, ly)) {
      onTapWindmill();
      return;
    }

    if (!isMove && renderer.hitTestMotherTree(lx, ly)) {
      onTapMotherTree();
      return;
    }

    const tileIndex = renderer.hitTestTile(lx, ly);
    if (tileIndex === null) return;

    const now = performance.now();
    if (isMove && tileIndex === lastTileRef.current && now - lastTileTimeRef.current < 135) {
      return;
    }
    lastTileRef.current = tileIndex;
    lastTileTimeRef.current = now;
    onInteractTile(tileIndex);
  };

  const resetPointer = (pointerId?: number) => {
    if (pointerId !== undefined && activePointerIdRef.current !== pointerId) return;
    draggingRef.current = false;
    activePointerIdRef.current = null;
    activePointerRef.current = null;
    lastTileRef.current = null;
  };

  const eternalSap = isWaveMechanicUnlocked(stateRef.current, 'eternal_sap');
  const abundant = isAbundantWave(stateRef.current.currentRun, eternalSap);
  const isSanctuary = stateRef.current.currentRun.currentWave === 100;
  const momentumPct = Math.round((getMomentumDamageMultiplier(stateRef.current) - 1) * 100);
  const dewCharges = stateRef.current.currentRun.dewCharges;
  const dewBonusPct = Math.round(getDewYieldBonus(stateRef.current.allRun) * 100);

  return (
    <div className="relative flex-1 w-full select-none overflow-hidden touch-none">
      <canvas
        ref={canvasRef}
        aria-label="Parcelle de la ferme 4 par 4 : touchez, maintenez ou glissez pour arroser et récolter"
        className="w-full h-full block pixelated touch-none cursor-pointer"
        onDoubleClick={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          // Ignore secondary fingers so multi-touch never corrupts pointer capture or triggers zoom
          if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
            return;
          }
          activePointerIdRef.current = e.pointerId;
          draggingRef.current = true;
          activePointerRef.current = { x: e.clientX, y: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic/non-capturable pointer events
          }
          handlePointer(e.clientX, e.clientY, false);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || activePointerIdRef.current !== e.pointerId) return;
          activePointerRef.current = { x: e.clientX, y: e.clientY };
          handlePointer(e.clientX, e.clientY, true);
        }}
        onPointerUp={(e) => resetPointer(e.pointerId)}
        onPointerCancel={(e) => resetPointer(e.pointerId)}
      />

      {/* Active wave & proc buff strip (readable at a glance!) */}
      <div className="pointer-events-none absolute top-2 left-2 right-14 flex flex-wrap items-center gap-1">
        {isSanctuary ? (
          <div className="bg-[#1c3554]/95 border border-[#7ef0ff] text-[#e6fbff] text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-md whitespace-nowrap">
            ★ SANCTUAIRE V.100 (×5)
          </div>
        ) : (
          abundant && (
            <div className="bg-[#5c390c]/95 border border-[#ffe066] text-[#fff2b2] text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-md whitespace-nowrap">
              ★ VAGUE ABONDANTE (×2)
            </div>
          )
        )}
        {momentumPct > 0 && (
          <div className="bg-[#6b2612]/92 border border-[#ff9d5c] text-[#ffe8cc] text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap tabular-nums">
            ⚡ Élan +{momentumPct}%
          </div>
        )}
        {dewCharges > 0 && (
          <div className="bg-[#17465e]/92 border border-[#70dcff] text-[#d8f6ff] text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap tabular-nums">
            💧 Rosée ×{dewCharges} (+{dewBonusPct}%)
          </div>
        )}
      </div>
    </div>
  );
}
