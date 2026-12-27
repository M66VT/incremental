import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Sparkles, Swords, Trophy, X } from 'lucide-react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import { BossArenaRenderer } from '../canvas/BossRenderer';
import { BOSSES } from '../engine/config';
import {
  getCritChance,
  getEstimatedBossDps,
  getScytheDamage,
  isBossDefeated,
  rollScytheStrike,
} from '../engine/simulation';
import type { BossId, GameState } from '../engine/types';

interface BossOverlayProps {
  open: boolean;
  stateRef: MutableRefObject<GameState>;
  onClose: () => void;
  onBossDefeated: (bossId: BossId) => void;
  onOpenPrestige: () => void;
}

type FightPhase = 'idle' | 'fighting' | 'victory' | 'defeat';

const HOLD_STRIKE_MS = 165;
const MIN_TAP_MS = 70;

function formatStat(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

/**
 * On-screen Canvas 2D Neo-Pixel Art Boss Arena:
 * Renders right on the game viewport (while the farm keeps growing smoothly underneath!),
 * featuring full spring physics, directional scythe slashes, bursting sparks, delayed-damage HP bar,
 * and wood-and-brass game-native controls.
 */
export function BossOverlay({
  open,
  stateRef,
  onClose,
  onBossDefeated,
  onOpenPrestige,
}: BossOverlayProps) {
  const boss = BOSSES.amber_marmot;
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
  const lastStrikeAtRef = useRef(0);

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
    haptics.special(!state.settings.reducedMotion);
    hpRef.current = boss.maxHp;
    timeRef.current = boss.durationSeconds;
    phaseRef.current = 'fighting';
    lastStrikeAtRef.current = 0;
    rendererRef.current?.reset(1);
    setPhase('fighting');
  }, [boss.maxHp, boss.durationSeconds, stateRef]);

  const applyHit = useCallback(
    (localX: number, localY: number, dx: number, dy: number, cooldownMs: number) => {
      if (phaseRef.current !== 'fighting') return;
      const now = performance.now();
      if (now - lastStrikeAtRef.current < cooldownMs) return;
      lastStrikeAtRef.current = now;

      const state = stateRef.current;
      const { damage, crit } = rollScytheStrike(state);
      const nextHp = Math.max(0, Number((hpRef.current - damage).toFixed(2)));
      hpRef.current = nextHp;

      sfx.hit(state.settings.soundEnabled, crit, 3);
      if (crit) haptics.crit(!state.settings.reducedMotion);
      else haptics.tap(!state.settings.reducedMotion);

      rendererRef.current?.triggerHit(
        localX,
        localY,
        dx,
        dy,
        damage,
        crit,
        state.settings.reducedMotion,
      );

      if (nextHp <= 0) {
        phaseRef.current = 'victory';
        draggingRef.current = false;
        setPhase('victory');
        rendererRef.current?.triggerVictoryBurst(state.settings.reducedMotion);
        sfx.bossVictory(state.settings.soundEnabled);
        haptics.milestone(!state.settings.reducedMotion);
        callbacksRef.current.onBossDefeated(boss.id);
      }
    },
    [boss.id, stateRef],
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

      if (phaseRef.current === 'fighting') {
        const nextTime = Math.max(0, timeRef.current - dt);
        timeRef.current = nextTime;

        if (hpRef.current > 0 && hpRef.current < boss.maxHp) {
          hpRef.current = Math.min(boss.maxHp, hpRef.current + boss.regenPerSecond * dt);
        }

        if (draggingRef.current) {
          applyHit(
            pointerLocalRef.current.x,
            pointerLocalRef.current.y,
            swipeDirRef.current.dx,
            swipeDirRef.current.dy,
            HOLD_STRIKE_MS,
          );
        }

        if (nextTime <= 0 && hpRef.current > 0) {
          phaseRef.current = 'defeat';
          draggingRef.current = false;
          setPhase('defeat');
          sfx.bossDefeat(state.settings.soundEnabled);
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
            dt,
          );
        } finally {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, boss, stateRef, applyHit]);

  if (!open) return null;

  const state = stateRef.current;
  const alreadyDefeated = isBossDefeated(state, boss.id);
  const playerDmg = getScytheDamage(state);
  const playerCritPct = Number((getCritChance(state) * 100).toFixed(1));
  const estDps = getEstimatedBossDps(state, 1000 / HOLD_STRIKE_MS);
  const netDps = estDps - boss.regenPerSecond;
  const dpsNeeded = boss.maxHp / boss.durationSeconds + boss.regenPerSecond;
  const dpsColor =
    estDps >= dpsNeeded
      ? 'text-[#8ef59b]'
      : netDps > 0
        ? 'text-[#ffd866]'
        : 'text-[#ff9c8a]';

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
      {/* Carved Pixel-Wood Top Banner (native to the Farm world) */}
      <div className="wood-bar-top px-2.5 py-1.5 border-b-2 border-[#26140a] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-[#8a2319] border border-[#ff9d7a]/60 text-[9px] font-black uppercase text-[#fff1eb] shrink-0">
            Boss #1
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
          <span className="text-[10px] font-black text-[#ffe18c] bg-black/35 border border-[#a87432]/60 rounded-md px-1.5 py-0.5 tabular-nums">
            Faux {formatStat(playerDmg)} · {formatStat(playerCritPct)}%
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Retourner au champ"
            className="w-7 h-7 rounded-lg bg-[#5c3621] border-2 border-b-[3px] border-[#261309] flex items-center justify-center text-[#fff2d6] active:translate-y-0.5 active:border-b-2 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full Sunlit Neo-Pixel Canvas Arena */}
      <div className="relative flex-1 w-full select-none overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          aria-label="Clairière de la Marmotte d’Ambre : tape, glisse ou maintiens le pouce pour faucher"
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

        {/* Game-native Bottom Action Strip floated directly on the Meadow Clearing */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
          {phase === 'idle' && (
            <>
              <div className="px-3 py-1.5 rounded-lg bg-[#2b180c]/90 border-2 border-[#b87b33] text-[11px] font-black text-[#fff0c4] shadow-md text-center space-y-0.5">
                <div>{boss.unlocksLabel}</div>
                <div className="text-[10px] font-extrabold tabular-nums">
                  <span className={dpsColor}>DPS ~{formatStat(estDps)}/s</span>
                  <span className="text-[#a89075] mx-1.5">vs</span>
                  <span className="text-[#8ef59b]">Régén. +{formatStat(boss.regenPerSecond)}/s</span>
                </div>
              </div>
              <button
                type="button"
                onClick={startFight}
                className="pointer-events-auto w-full max-w-[260px] min-h-[48px] rounded-xl border-2 border-b-[5px] border-[#420f09] bg-gradient-to-b from-[#e85540] via-[#cc3322] to-[#9c1f14] text-[#fff6eb] text-sm font-black flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(0,0,0,0.45)] hover:brightness-110 active:translate-y-0.5 active:border-b-2 transition"
              >
                <Swords className="w-4 h-4" />
                <span>{alreadyDefeated ? 'Réaffronter la Marmotte' : 'Lancer le défi !'}</span>
              </button>
            </>
          )}

          {phase === 'fighting' && (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="px-2.5 py-1 rounded-lg bg-[#261409]/85 border border-[#e8a848]/70 text-[10px] font-black text-[#fff3cf] shadow-sm">
                Tape, glisse ou maintiens !
              </div>
              <button
                type="button"
                onClick={resetArena}
                className="pointer-events-auto px-3 py-1.5 rounded-lg border-2 border-b-[3px] border-[#261309] bg-[#5c3621]/95 text-[11px] font-black text-[#f7e2c6] shadow-md active:translate-y-0.5 active:border-b-2 transition"
              >
                Arrêter
              </button>
            </div>
          )}

          {phase === 'defeat' && (
            <div className="pointer-events-auto w-full max-w-[290px] rounded-xl border-2 border-[#a8382b] bg-[#29130d]/92 p-3 text-center space-y-2 shadow-xl">
              <div className="text-sm font-black text-[#ffd4cc]">
                La Marmotte s’est enfuie !
              </div>
              <div className="text-[11px] font-bold text-[#e0c4b8]">
                Renforce ta faux à l’Établi et reviens quand tu veux.
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 min-h-[40px] rounded-lg border-2 border-b-[4px] border-[#24140a] bg-[#593c28] text-xs font-black text-[#f5e4cc] active:translate-y-0.5 active:border-b-2"
                >
                  Champ
                </button>
                <button
                  type="button"
                  onClick={startFight}
                  className="flex-1 min-h-[40px] rounded-lg border-2 border-b-[4px] border-[#420f09] bg-gradient-to-b from-[#e85540] to-[#a82417] text-xs font-black text-white flex items-center justify-center gap-1 active:translate-y-0.5 active:border-b-2"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Retenter</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'victory' && (
            <div className="pointer-events-auto w-full max-w-[300px] rounded-xl border-2 border-[#f2bc49] bg-[#291809]/94 p-3.5 text-center space-y-2.5 shadow-xl">
              <div className="inline-flex items-center gap-1.5 text-base font-black text-[#fff0a8]">
                <Sparkles className="w-5 h-5 text-[#ffd447]" />
                <span>Marmotte vaincue !</span>
              </div>
              <div className="text-xs font-bold text-[#d8f5c4]">
                Le Prestige est débloqué — ton Ambre accumulée t’attend !
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 min-h-[44px] rounded-lg border-2 border-b-[4px] border-[#24140a] bg-[#593c28] text-xs font-black text-[#f5e4cc] active:translate-y-0.5 active:border-b-2"
                >
                  Champ
                </button>
                <button
                  type="button"
                  onClick={onOpenPrestige}
                  className="flex-1 min-h-[44px] rounded-lg border-2 border-b-[4px] border-[#4d2405] bg-gradient-to-b from-[#ffe066] via-[#f0a829] to-[#c76c10] text-xs font-black text-[#291304] flex items-center justify-center gap-1.5 shadow-md active:translate-y-0.5 active:border-b-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Ouvrir le Prestige</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
