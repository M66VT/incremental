import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Lock, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { haptics } from '../audio/haptics';
import { sfx } from '../audio/sfx';
import { BossArenaRenderer } from '../canvas/BossRenderer';
import { advanceRunLogSimTime, logBossOutcome } from '../dev/runLogger';
import { getBossIconUrl } from '../canvas/menuIcons';
import { BOSS_ORDER, BOSSES } from '../engine/config';
import {
  getEstimatedBossDps,
  getScytheDamage,
  isBossDefeated,
  isBossUnlocked,
  rollScytheStrike,
} from '../engine/simulation';
import type { BossId, GameState } from '../engine/types';

interface BossOverlayProps {
  open: boolean;
  bossId: BossId;
  stateRef: MutableRefObject<GameState>;
  timeScaleRef?: MutableRefObject<number>;
  onSelectBoss: (bossId: BossId) => void;
  onClose: () => void;
  onBossDefeated: (bossId: BossId) => void;
  onOpenShop: () => void;
  onOpenPrestige: () => void;
  onOpenHive: () => void;
  onOpenMill: () => void;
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
  bossId,
  stateRef,
  timeScaleRef,
  onSelectBoss,
  onClose,
  onBossDefeated,
  onOpenShop,
  onOpenPrestige,
  onOpenHive,
  onOpenMill,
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
  const lastStrikeAtRef = useRef(-HOLD_STRIKE_MS);
  const simTimeMsRef = useRef(0);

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
    haptics.special(!state.settings.reducedMotion);
    hpRef.current = boss.maxHp;
    timeRef.current = boss.durationSeconds;
    phaseRef.current = 'fighting';
    simTimeMsRef.current = 0;
    lastStrikeAtRef.current = -HOLD_STRIKE_MS;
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
              HOLD_STRIKE_MS,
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
  const bossUnlocked = isBossUnlocked(state, boss.id);
  const alreadyDefeated = isBossDefeated(state, boss.id);
  const visibleBossTabs = BOSS_ORDER.filter((id) => isBossUnlocked(state, id) || id === boss.id);
  const showBossTabs = visibleBossTabs.length > 1;
  const playerDmg = getScytheDamage(state);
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
            Faux {formatStat(playerDmg)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Retourner au champ"
            className="ui-btn ui-btn-wood w-8 h-8 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Boss Selector Strip once multiple bosses are available */}
      {showBossTabs && phase !== 'fighting' && (
        <div className="bg-[#2b180d] border-b border-[#4a2b18] px-2 py-1 flex items-center gap-1 shrink-0">
          {visibleBossTabs.map((id) => {
            const cfg = BOSSES[id];
            const active = id === boss.id;
            const unlocked = isBossUnlocked(state, id);
            const beaten = isBossDefeated(state, id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (active) return;
                  haptics.tap(!state.settings.reducedMotion);
                  onSelectBoss(id);
                }}
                className={`ui-btn flex-1 h-7 px-2 text-[10px] flex items-center justify-center gap-1 ${
                  active ? 'ui-btn-amber' : 'ui-btn-wood opacity-85'
                }`}
              >
                <img
                  src={getBossIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className={`w-4 h-4 pixelated shrink-0 ${unlocked ? '' : 'grayscale opacity-60'}`}
                />
                <span className="truncate">
                  #{cfg.order} {cfg.shortName}
                </span>
                {beaten ? (
                  <Trophy className="w-2.5 h-2.5 text-[#8ef59b] shrink-0" />
                ) : !unlocked ? (
                  <Lock className="w-2.5 h-2.5 text-[#ffd466] shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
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

        {/* Game-native Bottom Action Strip floated directly on the Meadow Clearing */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
          {phase === 'idle' && (
            <>
              <div className="ui-card px-3 py-1.5 text-[11px] font-black text-center space-y-0.5">
                <div>{boss.unlocksLabel}</div>
                <div className="text-[10px] font-extrabold tabular-nums">
                  <span className={dpsColor}>DPS ~{formatStat(estDps)}/s</span>
                  <span className="text-[var(--ui-text-muted)] mx-1.5">vs</span>
                  <span className="text-[var(--ui-text-gain)]">
                    Régén. +{formatStat(boss.regenPerSecond)}/s
                  </span>
                </div>
              </div>
              {bossUnlocked ? (
                <button
                  type="button"
                  onClick={startFight}
                  className="pointer-events-auto ui-btn ui-btn-danger w-full max-w-[260px] min-h-[48px] text-sm flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" />
                  <span>
                    {alreadyDefeated ? `Réaffronter ${boss.shortName}` : 'Lancer le défi !'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectBoss(boss.requiresBoss ?? 'amber_marmot')}
                  className="pointer-events-auto ui-btn ui-btn-muted w-full max-w-[270px] min-h-[46px] text-xs flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Vaincs d’abord {BOSSES[boss.requiresBoss ?? 'amber_marmot'].name}</span>
                </button>
              )}
            </>
          )}

          {phase === 'fighting' && (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="ui-card px-2.5 py-1 text-[10px] font-black">
                Tape, glisse ou maintiens !
              </div>
              <button
                type="button"
                onClick={resetArena}
                className="pointer-events-auto ui-btn ui-btn-wood px-3.5 min-h-[36px] text-[11px]"
              >
                Arrêter
              </button>
            </div>
          )}

          {phase === 'defeat' && (
            <div className="pointer-events-auto ui-card w-full max-w-[290px] p-3 text-center space-y-2">
              <div className="text-sm font-black text-[var(--ui-text-short)]">
                {boss.fleeMessage}
              </div>
              <div className="text-[11px] font-bold text-[var(--ui-text-sub)]">
                Renforce ta faux à l’Établi ou la Boutique et reviens quand tu veux.
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="ui-btn ui-btn-wood flex-1 min-h-[42px] text-xs"
                >
                  Champ
                </button>
                <button
                  type="button"
                  onClick={startFight}
                  className="ui-btn ui-btn-danger flex-1 min-h-[42px] text-xs flex items-center justify-center gap-1"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Retenter</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'victory' && (
            <div className="pointer-events-auto ui-card is-afford w-full max-w-[300px] p-3.5 text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-base font-black text-[var(--ui-text-main)]">
                <Sparkles className="w-5 h-5 text-[#e69d1e]" />
                <span>{boss.shortName} vaincu !</span>
              </div>
              <div className="text-xs font-bold text-[var(--ui-text-gain)]">
                {boss.victorySummary}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="ui-btn ui-btn-wood px-3 min-h-[44px] text-xs"
                >
                  Champ
                </button>
                {boss.id === 'granary_rat_king' ? (
                  <button
                    type="button"
                    onClick={onOpenMill}
                    className="ui-btn ui-btn-amber flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ouvrir le Moulin</span>
                  </button>
                ) : boss.id === 'golden_crow' ? (
                  <button
                    type="button"
                    onClick={onOpenHive}
                    className="ui-btn ui-btn-amber flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ouvrir la Ruche</span>
                  </button>
                ) : boss.id === 'copper_fox' ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="ui-btn ui-btn-buy flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Tester les objets</span>
                  </button>
                ) : boss.id === 'orchard_boar' ? (
                  <button
                    type="button"
                    onClick={onOpenPrestige}
                    className="ui-btn ui-btn-amber flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ouvrir le Prestige</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="ui-btn ui-btn-pearl flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ouvrir la Boutique</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
