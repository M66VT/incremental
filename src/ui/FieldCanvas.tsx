import { useEffect, useRef, type MutableRefObject } from 'react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import { FieldRenderer } from '../canvas/FieldRenderer';
import { interactPlot, stepSimulation } from '../engine/simulation';
import type { FieldEvent, GameState } from '../engine/types';

interface FieldCanvasProps {
  stateRef: MutableRefObject<GameState>;
  pendingEventsRef: MutableRefObject<FieldEvent[]>;
  onHudPulse: () => void;
  onXpPulse: (leveledUp: boolean) => void;
  onSyncUi: () => void;
}

const HIT_COOLDOWN_MS = 195;
const WATER_COOLDOWN_MS = 145;

export function FieldCanvas({
  stateRef,
  pendingEventsRef,
  onHudPulse,
  onXpPulse,
  onSyncUi,
}: FieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FieldRenderer | null>(null);

  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastSwipePosRef = useRef<{ x: number; y: number } | null>(null);
  const swipeVelRef = useRef<{ dx: number; dy: number }>({ dx: 1, dy: 0 });
  const tileCooldownRef = useRef<Map<number, number>>(new Map());
  const uiSyncAccRef = useRef(0);

  const callbacksRef = useRef({ onHudPulse, onXpPulse, onSyncUi });
  callbacksRef.current = { onHudPulse, onXpPulse, onSyncUi };

  if (!rendererRef.current) {
    rendererRef.current = new FieldRenderer();
  }

  const flushEvents = (
    events: FieldEvent[],
    renderer: FieldRenderer,
    pointerLocal: { x: number; y: number } | null = null,
  ) => {
    if (events.length === 0) return;
    const state = stateRef.current;
    const sound = state.settings.soundEnabled;
    const vib = !state.settings.reducedMotion;

    let sawReap = false;
    let sawLevelUp = false;

    for (const ev of events) {
      if (ev.kind === 'water') {
        sfx.water(sound, ev.combo, ev.splash);
        if (!ev.splash) haptics.tap(vib);
      } else if (ev.kind === 'bloom') {
        sfx.bloom(sound, ev.combo, ev.crop === 'apple' || ev.giant);
        if (ev.crop === 'apple' || ev.giant) haptics.special(vib);
      } else if (ev.kind === 'hit') {
        sfx.hit(sound, ev.crit, ev.combo);
        if (ev.crit) haptics.crit(vib);
        else haptics.tap(vib);
      } else if (ev.kind === 'reap') {
        sawReap = true;
        sfx.reap(sound, ev.combo, ev.crop === 'apple' || ev.giant);
        if (ev.giant) haptics.milestone(vib);
        else if (ev.crop === 'apple') haptics.special(vib);
      } else if (ev.kind === 'wave_unlock' || ev.kind === 'unlock_plots') {
        sfx.expand(sound);
        haptics.milestone(vib);
      } else if (ev.kind === 'level_up') {
        sawLevelUp = true;
        sfx.levelUp(sound);
        if (ev.level % 5 === 0) haptics.milestone(vib);
      } else if (ev.kind === 'upgrade') {
        sfx.upgrade(sound);
      }
    }

    if (sawLevelUp) callbacksRef.current.onXpPulse(true);
    else if (sawReap) callbacksRef.current.onXpPulse(false);

    renderer.pushEvents(events, state.settings.reducedMotion, pointerLocal);
    events.length = 0;
  };

  const applyThumbAt = (
    localX: number,
    localY: number,
    dx: number,
    dy: number,
    isMove: boolean,
  ) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const state = stateRef.current;
    const now = performance.now();

    const touched = isMove
      ? renderer.hitTestTiles(localX, localY, state)
      : (() => {
          const primary = renderer.hitTestPrimaryTile(localX, localY);
          if (primary !== null && state.plots[primary]?.unlocked) return [primary];
          return renderer.hitTestTiles(localX, localY, state);
        })();

    let actedMode: 'water' | 'scythe' | null = null;
    let acted = false;

    for (const idx of touched) {
      const plot = state.plots[idx];
      if (!plot || !plot.unlocked) continue;
      if (plot.stage === 'stubble') continue;

      const cd = plot.stage === 'mature' ? HIT_COOLDOWN_MS : WATER_COOLDOWN_MS;
      const prevAt = tileCooldownRef.current.get(idx) ?? 0;
      if (now - prevAt < cd) continue;

      const mode: 'water' | 'scythe' = plot.stage === 'mature' ? 'scythe' : 'water';
      if (interactPlot(state, idx, dx, dy, pendingEventsRef.current)) {
        tileCooldownRef.current.set(idx, now);
        acted = true;
        actedMode = actedMode === 'scythe' ? 'scythe' : mode;
      }
    }

    if (isMove) {
      const primary = renderer.hitTestPrimaryTile(localX, localY);
      const primaryPlot = primary !== null ? state.plots[primary] : undefined;
      const trailMode: 'water' | 'scythe' =
        actedMode ??
        (primaryPlot?.unlocked && primaryPlot.stage === 'growing' ? 'water' : 'scythe');
      renderer.addTrailPoint(
        localX,
        localY,
        trailMode,
        state.harvestCombo >= 3,
        state.settings.reducedMotion,
      );
    }

    if (acted) {
      flushEvents(pendingEventsRef.current, renderer, { x: localX, y: localY });
      callbacksRef.current.onSyncUi();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderer.setOnOrbArrive(() => {
      callbacksRef.current.onHudPulse();
    });

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const state = stateRef.current;
      stepSimulation(state, dt, pendingEventsRef.current);

      // Hold-to-water / hold-to-reap smoothly while thumb rests on a plot
      if (draggingRef.current && pointerPosRef.current) {
        const rect = canvas.getBoundingClientRect();
        const lx = pointerPosRef.current.x - rect.left;
        const ly = pointerPosRef.current.y - rect.top;
        applyThumbAt(lx, ly, swipeVelRef.current.dx, swipeVelRef.current.dy, false);
      }

      if (pendingEventsRef.current.length > 0) {
        flushEvents(pendingEventsRef.current, renderer);
      }

      uiSyncAccRef.current += dt;
      if (uiSyncAccRef.current >= 0.14) {
        uiSyncAccRef.current = 0;
        callbacksRef.current.onSyncUi();
      }

      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      if (cssW >= 20 && cssH >= 20) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.max(1, Math.round(cssW * dpr));
        const th = Math.max(1, Math.round(cssH * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.setTransform(canvas.width / cssW, 0, 0, canvas.height / cssH, 0, 0);
        try {
          renderer.render(ctx, cssW, cssH, state, dt);
        } finally {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef, pendingEventsRef]);

  const handleSwipeMove = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    const prev = lastSwipePosRef.current;
    if (prev) {
      const dx = lx - prev.x;
      const dy = ly - prev.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        swipeVelRef.current = { dx: dx / dist, dy: dy / dist };
      }
      // Interpolate along fast thumb swipes so ZERO tiles are skipped!
      const steps = Math.max(1, Math.min(8, Math.ceil(dist / 16)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        applyThumbAt(
          prev.x + dx * t,
          prev.y + dy * t,
          swipeVelRef.current.dx,
          swipeVelRef.current.dy,
          true,
        );
      }
    } else {
      applyThumbAt(lx, ly, swipeVelRef.current.dx, swipeVelRef.current.dy, true);
    }
    lastSwipePosRef.current = { x: lx, y: ly };
  };

  const resetPointer = (id?: number) => {
    if (id !== undefined && pointerIdRef.current !== id) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    pointerPosRef.current = null;
    lastSwipePosRef.current = null;
  };

  const showHint = stateRef.current.totalReaped < 4;

  return (
    <div className="relative flex-1 w-full select-none overflow-hidden touch-none">
      <canvas
        ref={canvasRef}
        aria-label="Champ d’Épis d’Ambre : glissez ou maintenez le pouce pour arroser et faucher"
        className="w-full h-full block pixelated touch-none cursor-pointer"
        onDoubleClick={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) return;
          pointerIdRef.current = e.pointerId;
          draggingRef.current = true;
          pointerPosRef.current = { x: e.clientX, y: e.clientY };
          const rect = e.currentTarget.getBoundingClientRect();
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          lastSwipePosRef.current = { x: lx, y: ly };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic events
          }
          applyThumbAt(lx, ly, swipeVelRef.current.dx, swipeVelRef.current.dy, false);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || pointerIdRef.current !== e.pointerId) return;
          pointerPosRef.current = { x: e.clientX, y: e.clientY };
          handleSwipeMove(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => resetPointer(e.pointerId)}
        onPointerCancel={(e) => resetPointer(e.pointerId)}
      />

      {showHint && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#2e1a0e]/90 border border-[#e8a848]/70 text-[#fff4d6] text-[11px] font-extrabold px-3 py-1 rounded-full shadow-md whitespace-nowrap">
          Glisse ou maintiens le pouce : arroser &amp; faucher
        </div>
      )}
    </div>
  );
}
