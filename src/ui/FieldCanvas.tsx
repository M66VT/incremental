import { useEffect, useRef, type MutableRefObject } from 'react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import {
  advanceRunLogSimTime,
  logFieldEvents,
  markPlayerActive,
  maybeLogPeriodicSnapshot,
} from '../dev/runLogger';
import { FieldRenderer } from '../canvas/FieldRenderer';
import type { LandmarkTarget } from '../canvas/field/landmarks';
import {
  catchButterfly,
  interactPlot,
  isItemActive,
  stepSimulation,
} from '../engine/simulation';
import type { FieldEvent, GameState, MenuIconId } from '../engine/types';

interface FieldCanvasProps {
  stateRef: MutableRefObject<GameState>;
  pendingEventsRef: MutableRefObject<FieldEvent[]>;
  timeScaleRef?: MutableRefObject<number>;
  /** True while an opaque screen hides the field: the simulation runs on but drawing is skipped. */
  covered: boolean;
  onHudPulse: () => void;
  onXpPulse: (leveledUp: boolean) => void;
  onSyncUi: () => void;
  onOpenScreen: (screen: MenuIconId) => void;
  /** Tap on the Boss waiting at the gate. */
  onOpenBoss: () => void;
}

const HIT_COOLDOWN_MS = 195;
const WATER_COOLDOWN_MS = 145;
/** Pressing a crop this long shows how to keep it in view. */
const HIDDEN_CROP_HINT_SECONDS = 0.5;
/** Many crops may land on their counter at once: it bumps at most this often. */
const HUD_PULSE_REST_MS = 120;

export function FieldCanvas({
  stateRef,
  pendingEventsRef,
  timeScaleRef,
  covered,
  onHudPulse,
  onXpPulse,
  onSyncUi,
  onOpenScreen,
  onOpenBoss,
}: FieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FieldRenderer | null>(null);

  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const touchRef = useRef(false);
  /** Seconds spent pressing a crop directly, where the thumb hides it. */
  const hiddenCropRef = useRef(0);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastSwipePosRef = useRef<{ x: number; y: number } | null>(null);
  const landmarkTapRef = useRef<{ screen: LandmarkTarget; x: number; y: number } | null>(null);
  const swipeVelRef = useRef<{ dx: number; dy: number }>({ dx: 1, dy: 0 });
  const tileCooldownRef = useRef<Map<number, number>>(new Map());
  const simTimeMsRef = useRef(0);
  const uiSyncAccRef = useRef(0);

  const coveredRef = useRef(covered);
  coveredRef.current = covered;

  const callbacksRef = useRef({ onHudPulse, onXpPulse, onSyncUi, onOpenScreen, onOpenBoss });
  callbacksRef.current = { onHudPulse, onXpPulse, onSyncUi, onOpenScreen, onOpenBoss };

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
    const vib = state.settings.hapticsEnabled;
    const timeScale = timeScaleRef ? Math.max(1, timeScaleRef.current) : 1;

    logFieldEvents(events, state, timeScale);

    let sawReap = false;
    let sawLevelUp = false;

    for (const ev of events) {
      if (ev.kind === 'water') {
        sfx.water(sound, ev.combo, ev.splash || ev.source === 'bee');
        if (!ev.splash && ev.source !== 'bee') haptics.water(vib);
      } else if (ev.kind === 'bloom') {
        sfx.bloom(sound, ev.combo, ev.giant);
        if (ev.golden) sfx.goldenBloom(sound);
        if (ev.giant || ev.golden) haptics.special(vib);
      } else if (ev.kind === 'hit') {
        if (ev.source !== 'bee') sfx.hit(sound, ev.crit, ev.combo); // It cuts every second: only its harvests sound
        if (ev.source !== 'bee') {
          if (ev.crit) haptics.crit(vib);
          else haptics.strike(vib);
        }
      } else if (ev.kind === 'reap') {
        sawReap = true;
        sfx.reap(sound, ev.combo, ev.giant, ev.crop);
        if (ev.golden) sfx.goldenReap(sound);
        if (ev.source !== 'bee') {
          if (ev.golden) haptics.golden(vib);
          else if (ev.giant) haptics.milestone(vib);
          else haptics.reap(vib);
        }
      } else if (ev.kind === 'frenzy_start') {
        sfx.frenzy(sound);
        haptics.frenzy(vib);
      } else if (ev.kind === 'butterfly_spawn') {
        sfx.flutter(sound);
      } else if (ev.kind === 'wave_unlock' || ev.kind === 'unlock_plots') {
        sfx.expand(sound);
        haptics.milestone(vib);
      } else if (ev.kind === 'level_up') {
        sawLevelUp = true;
        sfx.levelUp(sound);
        if (ev.opensUpgrade) haptics.milestone(vib);
      } else if (ev.kind === 'pearl_ready') {
        sfx.pearlReady(sound);
      } else if (ev.kind === 'clover_found') {
        if (ev.clovers > 0) sfx.levelUp(sound);
        else sfx.pearlReady(sound);
        haptics.milestone(vib);
      } else if (ev.kind === 'butterfly_catch') {
        sfx.pearlClaim(sound);
        if (ev.golden) sfx.goldenReap(sound);
        haptics.milestone(vib);
      }
    }

    if (sawLevelUp) callbacksRef.current.onXpPulse(true);
    else if (sawReap) callbacksRef.current.onXpPulse(false);

    if (!coveredRef.current) {
      renderer.pushEvents(events, state.settings.reducedMotion, pointerLocal);
    }
    events.length = 0;
  };

  const applyThumbAt = (
    thumbX: number,
    thumbY: number,
    dx: number,
    dy: number,
    isMove: boolean,
  ) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const state = stateRef.current;
    const now = simTimeMsRef.current;

    // Priority tap: catch a field butterfly
    const aim = renderer.getAim(thumbX, thumbY, touchRef.current, state);
    const { x: localX, y: localY } = aim;
    const butterfly =
      renderer.hitTestButterfly(thumbX, thumbY, state) ??
      renderer.hitTestButterfly(localX, localY, state);
    if (butterfly) {
      catchButterfly(state, butterfly, pendingEventsRef.current);
      flushEvents(pendingEventsRef.current, renderer, { x: localX, y: localY });
      callbacksRef.current.onSyncUi();
      return;
    }

    const wideActive = isItemActive(state, 'wide_scythe');
    const touched =
      isMove || wideActive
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
      const prevAt = tileCooldownRef.current.get(idx) ?? -cd;
      if (now - prevAt < cd) continue;

      const mode: 'water' | 'scythe' = plot.stage === 'mature' ? 'scythe' : 'water';
      if (interactPlot(state, idx, dx, dy, pendingEventsRef.current)) {
        tileCooldownRef.current.set(idx, now);
        acted = true;
        actedMode = actedMode === 'scythe' ? 'scythe' : mode;
      }
    }

    if (isMove && !(touchRef.current && aim.direct)) {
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

    let lastPulseAt = 0;
    renderer.setOnOrbArrive(() => {
      const now = performance.now();
      if (now - lastPulseAt < HUD_PULSE_REST_MS) return;
      lastPulseAt = now;
      callbacksRef.current.onHudPulse();
    });

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const state = stateRef.current;
      const timeScale = timeScaleRef ? Math.max(1, timeScaleRef.current) : 1;
      // Sub-step virtual clock + simulation + hold-to-act together so x3/x10/x25
      // truly accelerates growth, stubble, watering, reaping, Bee, and Pearls uniformly!
      const totalSimDt = dt * timeScale;
      if (draggingRef.current) markPlayerActive();
      advanceRunLogSimTime(totalSimDt);
      const subSteps = Math.max(1, Math.min(30, Math.ceil(totalSimDt / 0.05)));
      const stepDt = totalSimDt / subSteps;
      const rect = draggingRef.current && pointerPosRef.current ? canvas.getBoundingClientRect() : null;
      const holdX = rect && pointerPosRef.current ? pointerPosRef.current.x - rect.left : 0;
      const holdY = rect && pointerPosRef.current ? pointerPosRef.current.y - rect.top : 0;

      for (let s = 0; s < subSteps; s++) {
        simTimeMsRef.current += stepDt * 1000;
        stepSimulation(state, stepDt, pendingEventsRef.current);
        if (rect) {
          applyThumbAt(holdX, holdY, swipeVelRef.current.dx, swipeVelRef.current.dy, false);
        }
      }

      if (pendingEventsRef.current.length > 0) {
        flushEvents(pendingEventsRef.current, renderer);
      }
      maybeLogPeriodicSnapshot(state, timeScale);

      uiSyncAccRef.current += dt;
      if (uiSyncAccRef.current >= 0.14) {
        uiSyncAccRef.current = 0;
        callbacksRef.current.onSyncUi();
      }

      const aim = rect ? renderer.getAim(holdX, holdY, touchRef.current, state) : null;
      hiddenCropRef.current = touchRef.current && aim?.direct ? hiddenCropRef.current + dt : 0;

      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      if (!coveredRef.current && cssW >= 20 && cssH >= 20) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.max(1, Math.round(cssW * dpr));
        const th = Math.max(1, Math.round(cssH * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.setTransform(canvas.width / cssW, 0, 0, canvas.height / cssH, 0, 0);
        try {
          renderer.render(
            ctx,
            cssW,
            cssH,
            state,
            dt * Math.min(timeScale, 4),
            aim,
          );
        } finally {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [stateRef, pendingEventsRef, timeScaleRef]);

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
    landmarkTapRef.current = null;
  };

  const pressesCrop = hiddenCropRef.current > HIDDEN_CROP_HINT_SECONDS;
  const showHint = pressesCrop || stateRef.current.totalReaped < 4;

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
          touchRef.current = e.pointerType !== 'mouse';
          draggingRef.current = true;
          pointerPosRef.current = { x: e.clientX, y: e.clientY };
          const rect = e.currentTarget.getBoundingClientRect();
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          lastSwipePosRef.current = { x: lx, y: ly };
          const renderer = rendererRef.current;
          // A Butterfly in front of a landmark is caught, without opening the landmark
          const lm =
            renderer &&
            renderer.hitTestPrimaryTile(lx, ly) === null &&
            renderer.hitTestButterfly(lx, ly, stateRef.current) === null
              ? renderer.hitTestLandmark(lx, ly, stateRef.current)
              : null;
          landmarkTapRef.current = lm ? { screen: lm, x: lx, y: ly } : null;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic events
          }
          if (!lm) {
            applyThumbAt(lx, ly, swipeVelRef.current.dx, swipeVelRef.current.dy, false);
          }
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || pointerIdRef.current !== e.pointerId) return;
          pointerPosRef.current = { x: e.clientX, y: e.clientY };
          if (landmarkTapRef.current) {
            const rect = e.currentTarget.getBoundingClientRect();
            const dist = Math.hypot(
              e.clientX - rect.left - landmarkTapRef.current.x,
              e.clientY - rect.top - landmarkTapRef.current.y,
            );
            if (dist > 12) landmarkTapRef.current = null;
          }
          handleSwipeMove(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          const tap = landmarkTapRef.current;
          resetPointer(e.pointerId);
          if (!tap) return;
          if (tap.screen === 'boss') callbacksRef.current.onOpenBoss();
          else callbacksRef.current.onOpenScreen(tap.screen);
        }}
        onPointerCancel={(e) => resetPointer(e.pointerId)}
      />

      {showHint && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 bg-[#2e1a0e]/90 border border-[#e8a848]/70 text-[#fff4d6] text-[11px] font-extrabold px-3 py-1 rounded-full shadow-md whitespace-nowrap">
          {pressesCrop
            ? 'Pose le pouce sous la culture : l’outil passe au-dessus'
            : navigator.maxTouchPoints > 0
              ? 'Pose le pouce sous la culture et maintiens'
              : 'Glisse ou maintiens le clic : arroser & faucher'}
        </div>
      )}
    </div>
  );
}
