import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import { BossArenaRenderer } from '../canvas/BossRenderer';
import { advanceRunLogSimTime, logBossOutcome, markPlayerActive } from '../dev/runLogger';
import { BOSS_HOLD_STRIKE_MS, BOSS_ORDER, BOSSES } from '../engine/config';
import {
  getScytheDamage,
  isBossDefeated,
  isBossUnlocked,
  rollScytheStrike,
} from '../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../engine/types';
import { BossActionStrip } from './boss/BossActionStrip';
import { BossTabs } from './boss/BossTabs';
import { formatStat, type FightPhase } from './boss/fight';
import { Close, Trophy } from './shared/icons';

interface BossOverlayProps {
  open: boolean;
  bossId: BossId;
  stateRef: MutableRefObject<GameState>;
  timeScaleRef?: MutableRefObject<number>;
  onSelectBoss: (bossId: BossId) => void;
  onClose: () => void;
  onBossDefeated: (bossId: BossId) => void;
  onOpenScreen: (screen: MenuIconId) => void;
}

const MIN_TAP_MS = 70;

/**
 * On-screen Canvas 2D Neo-Pixel Art Boss Arena:
 * Renders right on the game viewport (while the farm keeps growing smoothly underneath!),
 * featuring full spring physics, directional scythe slashes, bursting sparks, delayed-damage HP bar,
 * and wood-and-brass game-native controls.
 */
export function BossOverlay({
  open,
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BossArenaRenderer | null>(null);
  if (!rendererRef.current) rendererRef.current = new BossArenaRenderer();

  const phaseRef = useRef<FightPhase>('idle');
  const hpRef = useRef(boss.maxHp);
  const timeRef = useRef(boss.durationSeconds);
  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const pointerLocalRef = useRef<{ x: number; y: number }>({ x: 180, y: 180 });
  const lastSwipePosRef = useRef<{ x: number; y: number } | null>(null);
  const swipeDirRef = useRef<{ dx: number; dy: number }>({ dx: 1, dy: -0.25 });
  const lastStrikeAtRef = useRef(-BOSS_HOLD_STRIKE_MS);
  const simTimeMsRef = useRef(0);
  const hitsRef = useRef(0);

  const callbacksRef = useRef({ onBossDefeated });
  callbacksRef.current = { onBossDefeated };

  const resetArena = useCallback(() => {
    phaseRef.current = 'idle';
    hpRef.current = boss.maxHp;
    timeRef.current = boss.durationSeconds;
    draggingRef.current = false;
    pointerIdRef.current = null;
    lastSwipePosRef.current = null;
    rendererRef.current?.reset(1);
    setPhase('idle');
  }, [boss.maxHp, boss.durationSeconds]);

  useEffect(() => {
    if (open) {
      resetArena();
    } else {
      draggingRef.current = false;
      pointerIdRef.current = null;
    }
  }, [open, resetArena]);

  const startFight = useCallback(() => {
    const state = stateRef.current;
    if (!isBossUnlocked(state, boss.id)) return;
    haptics.special(state.settings.hapticsEnabled);
    hpRef.current = boss.maxHp;
    timeRef.current = boss.durationSeconds;
    phaseRef.current = 'fighting';
    simTimeMsRef.current = 0;
    hitsRef.current = 0;
    lastStrikeAtRef.current = -BOSS_HOLD_STRIKE_MS;
    rendererRef.current?.reset(1);
    setPhase('fighting');
  }, [boss.id, boss.maxHp, boss.durationSeconds, stateRef]);

  const applyHit = useCallback(
    (localX: number, localY: number, dx: number, dy: number, cooldownMs: number) => {
      if (phaseRef.current !== 'fighting') return;
      const now = simTimeMsRef.current;
      if (now - lastStrikeAtRef.current < cooldownMs) return;
      lastStrikeAtRef.current = now;

      const state = stateRef.current;
      const { damage, crit } = rollScytheStrike(state, Math.random, 'player', hitsRef.current);
      hitsRef.current += 1;
      const nextHp = Math.max(0, Number((hpRef.current - damage).toFixed(2)));
      hpRef.current = nextHp;

      sfx.hit(state.settings.soundEnabled, crit, 3);
      if (crit) haptics.crit(state.settings.hapticsEnabled);
      else haptics.tap(state.settings.hapticsEnabled);

      rendererRef.current?.triggerHit(
        { x: localX, y: localY, dx, dy, damage, crit },
        state.settings.reducedMotion,
      );

      if (nextHp <= 0) {
        phaseRef.current = 'victory';
        draggingRef.current = false;
        setPhase('victory');
        rendererRef.current?.triggerVictoryBurst(state.settings.reducedMotion);
        sfx.bossVictory(state.settings.soundEnabled);
        haptics.milestone(state.settings.hapticsEnabled);
        const scale = timeScaleRef ? Math.max(1, timeScaleRef.current) : 1;
        logBossOutcome(boss.id, true, 0, boss.durationSeconds - timeRef.current, state, scale);
        callbacksRef.current.onBossDefeated(boss.id);
      }
    },
    [boss.id, stateRef, timeScaleRef],
  );

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const state = stateRef.current;
      const timeScale = timeScaleRef ? Math.max(1, timeScaleRef.current) : 1;
      const simDt = dt * timeScale;

      if (phaseRef.current === 'fighting') {
        if (draggingRef.current) markPlayerActive();
        advanceRunLogSimTime(simDt);
        const subSteps = Math.max(1, Math.min(30, Math.ceil(simDt / 0.05)));
        const stepDt = simDt / subSteps;
        for (let s = 0; s < subSteps; s++) {
          if (phaseRef.current !== 'fighting') break;
          simTimeMsRef.current += stepDt * 1000;
          const nextTime = Math.max(0, timeRef.current - stepDt);
          timeRef.current = nextTime;

          if (hpRef.current > 0 && hpRef.current < boss.maxHp) {
            hpRef.current = Math.min(boss.maxHp, hpRef.current + boss.regenPerSecond * stepDt);
          }

          if (draggingRef.current) {
            applyHit(
              pointerLocalRef.current.x,
              pointerLocalRef.current.y,
              swipeDirRef.current.dx,
              swipeDirRef.current.dy,
              BOSS_HOLD_STRIKE_MS,
            );
          }

          if (phaseRef.current === 'fighting' && nextTime <= 0 && hpRef.current > 0) {
            phaseRef.current = 'defeat';
            draggingRef.current = false;
            setPhase('defeat');
            sfx.bossDefeat(state.settings.soundEnabled);
            logBossOutcome(
              boss.id,
              false,
              hpRef.current,
              boss.durationSeconds,
              state,
              timeScale,
            );
          }
        }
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
          renderer.render(
            ctx,
            cssW,
            cssH,
            {
              bossId: boss.id,
              hp: hpRef.current,
              maxHp: boss.maxHp,
              regenPerSecond: boss.regenPerSecond,
              timeLeft: timeRef.current,
              durationSeconds: boss.durationSeconds,
              phase: phaseRef.current,
              reducedMotion: state.settings.reducedMotion,
            },
            dt * Math.min(timeScale, 4),
          );
        } finally {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, boss, stateRef, timeScaleRef, applyHit]);

  if (!open) return null;

  const state = stateRef.current;
  const alreadyDefeated = isBossDefeated(state, boss.id);
  const visibleBossTabs = BOSS_ORDER.filter((id) => isBossUnlocked(state, id) || id === boss.id);

  const getLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  return (
    <section
      role="region"
      aria-label={`Combat de Boss : ${boss.name}`}
      className={`absolute inset-0 z-[25] flex flex-col bg-[#24150c] overflow-hidden ${
        state.settings.reducedMotion ? '' : 'animate-page-enter'
      }`}
    >
      {/* Single Sleek Carved Wood Boss Header (uses active theme bar, no heavy double-box) */}
      <div className="ui-bar-top px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-1.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-[#8a2319] border border-[#ff9d7a]/60 text-[9px] font-black uppercase text-[#fff1eb] shrink-0">
            Boss #{boss.order}
          </span>
          <span className="text-xs font-black text-[#fff3d4] truncate">{boss.name}</span>
          {alreadyDefeated && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#236132] border border-[#7cf08f]/60 text-[9px] font-black text-[#e0ffe5] shrink-0">
              <Trophy className="w-2.5 h-2.5" />
              OK
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="ui-counter px-1.5 py-0.5 text-[10px] font-black tabular-nums">
            Faux {formatStat(getScytheDamage(state))}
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

      {/* Full Sunlit Neo-Pixel Canvas Arena */}
      <div className="relative flex-1 w-full select-none overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          aria-label={`Arène de ${boss.name} : tape, glisse ou maintiens le pouce pour faucher`}
          className="w-full h-full block pixelated touch-none cursor-pointer"
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (phaseRef.current !== 'fighting') return;
            if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) return;
            pointerIdRef.current = e.pointerId;
            draggingRef.current = true;
            const pos = getLocal(e);
            pointerLocalRef.current = pos;
            lastSwipePosRef.current = pos;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore synthetic events
            }
            applyHit(pos.x, pos.y, swipeDirRef.current.dx, swipeDirRef.current.dy, MIN_TAP_MS);
          }}
          onPointerMove={(e) => {
            if (phaseRef.current !== 'fighting' || !draggingRef.current) return;
            const pos = getLocal(e);
            pointerLocalRef.current = pos;
            const prev = lastSwipePosRef.current;
            if (prev) {
              const dx = pos.x - prev.x;
              const dy = pos.y - prev.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 3) {
                swipeDirRef.current = { dx: dx / dist, dy: dy / dist };
                rendererRef.current?.addTrailPoint(pos.x, pos.y, state.settings.reducedMotion);
              }
              if (dist > 14) {
                applyHit(pos.x, pos.y, swipeDirRef.current.dx, swipeDirRef.current.dy, MIN_TAP_MS);
              }
            }
            lastSwipePosRef.current = pos;
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              draggingRef.current = false;
              pointerIdRef.current = null;
              lastSwipePosRef.current = null;
            }
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
            pointerIdRef.current = null;
            lastSwipePosRef.current = null;
          }}
        />

        <BossActionStrip
          bossId={boss.id}
          phase={phase}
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
