import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { bossSfx } from '../audio/bossSfx';
import { haptics } from '../audio/haptics';
import { ARENA_TARGET_PX, getAimLift } from '../canvas/aim';
import { BossArenaRenderer } from '../canvas/BossRenderer';
import { countFightEvent, countFightTime, endFightLog, startFightLog } from '../dev/fightLog';
import { advanceRunLogSimTime, markPlayerActive } from '../dev/runLogger';
import {
  createBossFight,
  createLessonDirector,
  getFightStars,
  stepBossFight,
  stepLessons,
  type BossFight,
  type BossFightEvent,
} from '../engine/bossFight';
import { BOSS_ORDER, BOSSES } from '../engine/config';
import { formatDecimal } from '../engine/format';
import { getScytheDamage, isBossDefeated, isBossUnlocked } from '../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../engine/types';
import { BossActionStrip } from './boss/BossActionStrip';
import { BossTabs } from './boss/BossTabs';
import type { FightPhase, FightResult } from './boss/fight';
import { Close } from './shared/icons';

interface BossOverlayProps {
  open: boolean;
  /** A window covers the arena: the fight waits. */
  paused: boolean;
  bossId: BossId;
  stateRef: MutableRefObject<GameState>;
  timeScaleRef?: MutableRefObject<number>;
  onSelectBoss: (bossId: BossId) => void;
  onClose: () => void;
  onBossDefeated: (bossId: BossId, stars: number) => void;
  onOpenScreen: (screen: MenuIconId) => void;
}

const MAX_STEP_SECONDS = 0.05;
const MAX_STEPS_PER_FRAME = 30;

/** The blade strikes above the thumb, which would otherwise hide the weak points. */
const ARENA_LIFT = getAimLift(ARENA_TARGET_PX);

function buzz(event: BossFightEvent, enabled: boolean): void {
  switch (event.kind) {
    case 'strike':
      return event.crit || event.on === 'weak' ? haptics.crit(enabled) : haptics.strike(enabled);
    case 'stun':
    case 'rupture':
    case 'guard_break':
    case 'phase':
      return haptics.special(enabled);
    case 'victory':
      return haptics.milestone(enabled);
  }
}

/**
 * Boss arena over the game view, while the farm keeps growing underneath. The rules live in
 * `engine/bossFight`; this component feeds it the thumb and passes its events on.
 */
export function BossOverlay({
  open,
  paused,
  bossId,
  stateRef,
  timeScaleRef,
  onSelectBoss,
  onClose,
  onBossDefeated,
  onOpenScreen,
}: BossOverlayProps) {
  const boss = BOSSES[bossId];
  const [phase, setPhase] = useState<FightPhase>('idle');
  const [result, setResult] = useState<FightResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BossArenaRenderer | null>(null);
  if (!rendererRef.current) rendererRef.current = new BossArenaRenderer();
  const fightRef = useRef<BossFight | null>(null);
  if (fightRef.current?.bossId !== bossId) fightRef.current = createBossFight(bossId);

  const lessonsRef = useRef(createLessonDirector());

  const phaseRef = useRef<FightPhase>('idle');
  const pointerIdRef = useRef<number | null>(null);
  /** Where the blade strikes: above the thumb on a touch screen. */
  const thumbRef = useRef({ x: 0, y: 0 });
  const liftRef = useRef(navigator.maxTouchPoints > 0 ? ARENA_LIFT : 0);
  /** Kept until the next strike, so that the quickest tap still lands. */
  const tappedRef = useRef(false);
  const swipeRef = useRef({ dx: 1, dy: -0.25 });

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const callbacksRef = useRef({ onBossDefeated });
  callbacksRef.current = { onBossDefeated };

  const releaseThumb = useCallback(() => {
    pointerIdRef.current = null;
    tappedRef.current = false;
  }, []);

  const enterPhase = useCallback(
    (next: 'idle' | 'fighting') => {
      endFightLog(stateRef.current, timeScaleRef?.current ?? 1); // Left before its end
      fightRef.current = createBossFight(bossId);
      lessonsRef.current = createLessonDirector();
      if (next === 'fighting') startFightLog(fightRef.current);
      rendererRef.current?.reset();
      releaseThumb();
      phaseRef.current = next;
      setPhase(next);
      setResult(null);
    },
    [bossId, releaseThumb, stateRef, timeScaleRef],
  );
  const resetArena = useCallback(() => enterPhase('idle'), [enterPhase]);

  useEffect(() => {
    if (open) resetArena();
    else {
      endFightLog(stateRef.current, timeScaleRef?.current ?? 1);
      releaseThumb();
    }
  }, [open, resetArena, releaseThumb, stateRef, timeScaleRef]);

  const startFight = useCallback(() => {
    const state = stateRef.current;
    if (!isBossUnlocked(state, bossId)) return;
    haptics.special(state.settings.hapticsEnabled);
    bossSfx.start(state.settings.soundEnabled);
    enterPhase('fighting');
  }, [bossId, enterPhase, stateRef]);

  /** Records the outcome, then hands over to the result panels. */
  const finishFight = useCallback(
    (fight: BossFight, timeScale: number) => {
      const state = stateRef.current;
      const victory = fight.status === 'victory';
      const stars = getFightStars(fight);
      endFightLog(state, timeScale);
      setResult({
        stars,
        previousStars: state.bossStars[bossId] ?? 0,
        firstWin: !isBossDefeated(state, bossId),
        hpLeft: fight.hp / fight.maxHp,
        zoneHits: fight.zoneHits,
      });
      if (victory) callbacksRef.current.onBossDefeated(bossId, stars);
      releaseThumb();
      phaseRef.current = victory ? 'victory' : 'defeat';
      setPhase(phaseRef.current);
    },
    [bossId, stateRef, releaseThumb],
  );

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !renderer || !ctx) return;

    /** `dt` is fight time, already slowed; the lessons themselves count in real time. */
    const stepFight = (fight: BossFight, dt: number, timeScale: number) => {
      const state = stateRef.current;
      const { soundEnabled, hapticsEnabled, reducedMotion } = state.settings;
      const happened: BossFightEvent[] = [];
      const steps = Math.max(1, Math.min(MAX_STEPS_PER_FRAME, Math.ceil(dt / MAX_STEP_SECONDS)));
      for (let s = 0; s < steps && fight.status === 'fighting'; s++) {
        const holding = pointerIdRef.current !== null || tappedRef.current;
        countFightTime(holding, dt / steps);
        const input = { ...renderer.locate(thumbRef.current), holding };
        for (const event of stepBossFight(fight, state, input, dt / steps)) {
          happened.push(event);
          countFightEvent(event);
          if (event.kind === 'strike') tappedRef.current = false;
          bossSfx.play(soundEnabled, event);
          buzz(event, hapticsEnabled);
          renderer.handleEvent(event, fight, swipeRef.current, reducedMotion);
        }
        if (fight.stunLeft > 0) tappedRef.current = false;
      }
      if (fight.status !== 'fighting') finishFight(fight, timeScale);
      return happened;
    };

    let rafId = 0;
    let lastTs = performance.now();
    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(MAX_STEP_SECONDS, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const fight = fightRef.current;
      if (!fight) return;
      const { reducedMotion } = stateRef.current.settings;
      const timeScale = timeScaleRef ? Math.max(1, timeScaleRef.current) : 1;

      if (phaseRef.current === 'fighting' && !pausedRef.current) {
        if (pointerIdRef.current !== null) markPlayerActive();
        advanceRunLogSimTime(dt * timeScale);
        const lessons = lessonsRef.current;
        const happened = renderer.frozen ? [] : stepFight(fight, dt * timeScale * lessons.speed, timeScale);
        const { bossLessons } = stateRef.current;
        const praised = lessons.praiseLeft > 0;
        const started = stepLessons(lessons, fight, happened, bossLessons, dt);
        const { soundEnabled } = stateRef.current.settings;
        if (started) {
          bossLessons.push(started);
          bossSfx.lesson(soundEnabled);
        }
        if (!praised && lessons.praiseLeft > 0) bossSfx.praise(soundEnabled);
      }

      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      if (cssW < 20 || cssH < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(targetW / cssW, 0, 0, targetH / cssH, 0, 0);
      renderer.render(
        ctx,
        cssW,
        cssH,
        {
          bossId,
          fight,
          phase: phaseRef.current,
          reducedMotion,
          lesson: lessonsRef.current.lesson,
          praiseLeft: lessonsRef.current.praiseLeft,
          thumb: thumbRef.current,
          lift: liftRef.current,
          holding: pointerIdRef.current !== null,
          speed: phaseRef.current === 'fighting' ? lessonsRef.current.speed : 1,
        },
        dt * Math.min(timeScale, 4),
      );
      if (phaseRef.current === 'fighting') {
        const { x, y } = thumbRef.current;
        renderer.drawStun(ctx, x, y, fight.stunLeft, reducedMotion);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, bossId, stateRef, timeScaleRef, finishFight]);

  if (!open) return null;

  const state = stateRef.current;
  const visibleBossTabs = BOSS_ORDER.filter((id) => isBossUnlocked(state, id) || id === boss.id);

  const getLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top - liftRef.current };
  };

  return (
    <section
      role="region"
      aria-label={`Combat de Boss : ${boss.name}`}
      className={`absolute inset-0 z-[25] flex flex-col bg-[#24150c] overflow-hidden ${
        state.settings.reducedMotion ? '' : 'animate-page-enter'
      }`}
    >
      {/* Header */}
      <div className="ui-bar-top px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-1.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-[#8a2319] border border-[#ff9d7a]/60 text-[9px] font-black uppercase text-[#fff1eb] shrink-0">
            Boss #{boss.order}
          </span>
          <span className="text-xs font-black text-[#fff3d4] truncate">{boss.name}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="ui-counter px-1.5 py-0.5 text-[10px] font-black tabular-nums">
            Faux {formatDecimal(getScytheDamage(state), 1)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Retourner au champ"
            className="ui-btn ui-btn-wood w-8 h-8 flex items-center justify-center"
          >
            <Close className="w-4 h-4" />
          </button>
        </div>
      </div>

      {visibleBossTabs.length > 1 && phase !== 'fighting' && (
        <BossTabs
          bossIds={visibleBossTabs}
          selectedId={boss.id}
          state={state}
          onSelect={(id) => {
            haptics.tap(state.settings.hapticsEnabled);
            onSelectBoss(id);
          }}
        />
      )}

      {/* Arena */}
      <div className="relative flex-1 w-full select-none overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          aria-label={`Arène de ${boss.name} : tape, glisse ou maintiens le pouce pour faucher`}
          className="w-full h-full block pixelated touch-none cursor-pointer"
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (phaseRef.current !== 'fighting' || pointerIdRef.current !== null) return;
            pointerIdRef.current = e.pointerId;
            tappedRef.current = true;
            liftRef.current = e.pointerType === 'mouse' ? 0 : ARENA_LIFT;
            thumbRef.current = getLocal(e);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore synthetic events
            }
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            const pos = getLocal(e);
            const dx = pos.x - thumbRef.current.x;
            const dy = pos.y - thumbRef.current.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 3) {
              swipeRef.current = { dx: dx / dist, dy: dy / dist };
              rendererRef.current?.addTrailPoint(pos.x, pos.y, state.settings.reducedMotion);
            }
            thumbRef.current = pos;
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current === e.pointerId) pointerIdRef.current = null;
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current === e.pointerId) releaseThumb();
          }}
        />

        <BossActionStrip
          bossId={boss.id}
          phase={phase}
          result={result}
          state={state}
          onStart={startFight}
          onStop={resetArena}
          onClose={onClose}
          onSelectBoss={onSelectBoss}
          onOpenScreen={onOpenScreen}
        />
      </div>
    </section>
  );
}
