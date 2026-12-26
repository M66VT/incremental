import { useEffect, useRef, useState } from 'react';
import { Timer, X } from 'lucide-react';
import { haptics } from '../../../audio/haptics';
import { sfx } from '../../../audio/sfx';
import type { ObeliskTierConfig } from '../../../engine/config';
import { formatDecimal, formatNumber } from '../../../engine/format';
import type { ObeliskFightState } from '../../../engine/types';
import { ProgressBar } from '../../shared/ProgressBar';

interface FloatingHit {
  id: number;
  x: number;
  y: number;
  text: string;
  crit: boolean;
  astral: boolean;
}

interface ObeliskFightArenaProps {
  tierCfg: ObeliskTierConfig;
  fight: ObeliskFightState;
  beeDps: number;
  reduced: boolean;
  sound: boolean;
  onAttack: () => { dealt: number; crit: boolean; astral: boolean; defeated: boolean } | null;
  onCancelFight: () => void;
}

export function ObeliskFightArena({
  tierCfg,
  fight,
  beeDps,
  reduced,
  sound,
  onAttack,
  onCancelFight,
}: ObeliskFightArenaProps) {
  const [hits, setHits] = useState<FloatingHit[]>([]);
  const [isHitPulse, setIsHitPulse] = useState(false);
  const holdingRef = useRef(false);
  const hitIdRef = useRef(1);
  const hitPulseTimerRef = useRef<number | null>(null);
  const floatingTimersRef = useRef<Set<number>>(new Set());
  const onAttackRef = useRef(onAttack);
  onAttackRef.current = onAttack;

  const performHit = (clientX?: number, clientY?: number, targetEl?: HTMLElement | null) => {
    const res = onAttackRef.current();
    if (!res) return;

    sfx.hit(sound, res.crit, res.astral);
    if (res.defeated) {
      sfx.milestone(sound);
      haptics.milestone(!reduced);
    } else if (res.crit || res.astral) {
      haptics.crit(!reduced);
    } else {
      haptics.tap(!reduced);
    }

    if (!reduced) {
      setIsHitPulse(true);
      if (hitPulseTimerRef.current !== null) window.clearTimeout(hitPulseTimerRef.current);
      hitPulseTimerRef.current = window.setTimeout(() => {
        setIsHitPulse(false);
        hitPulseTimerRef.current = null;
      }, 70);
      let rx = 50 + (Math.random() - 0.5) * 32;
      let ry = 42 + (Math.random() - 0.5) * 24;
      if (clientX !== undefined && clientY !== undefined && targetEl) {
        const rect = targetEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          rx = Math.max(15, Math.min(85, ((clientX - rect.left) / rect.width) * 100));
          ry = Math.max(15, Math.min(75, ((clientY - rect.top) / rect.height) * 100));
        }
      }
      const id = hitIdRef.current++;
      const prefix = res.astral ? '★ ' : res.crit ? 'CRIT ' : '';
      const hitObj: FloatingHit = {
        id,
        x: rx,
        y: ry,
        text: `${prefix}-${formatDecimal(res.dealt)}`,
        crit: res.crit,
        astral: res.astral,
      };
      setHits((prev) => [...prev.slice(-7), hitObj]);
      const timerId = window.setTimeout(() => {
        floatingTimersRef.current.delete(timerId);
        setHits((prev) => prev.filter((h) => h.id !== id));
      }, 650);
      floatingTimersRef.current.add(timerId);
    }
  };

  const performHitRef = useRef(performHit);
  performHitRef.current = performHit;

  // Clean up all pending animation timers on unmount
  useEffect(() => {
    const timers = floatingTimersRef.current;
    return () => {
      if (hitPulseTimerRef.current !== null) window.clearTimeout(hitPulseTimerRef.current);
      for (const timerId of timers) window.clearTimeout(timerId);
      timers.clear();
    };
  }, []);

  // Hold-to-attack loop while finger/mouse is held down on the monolith
  useEffect(() => {
    const id = window.setInterval(() => {
      if (holdingRef.current) {
        performHitRef.current();
      }
    }, 75);
    return () => {
      holdingRef.current = false;
      window.clearInterval(id);
    };
  }, []);

  const hpPct =
    fight.maxHp > 0 ? Math.max(0, Math.min(100, (fight.hp / fight.maxHp) * 100)) : 100;
  const timePct =
    fight.timeLimit > 0
      ? Math.max(0, Math.min(100, (fight.timeRemaining / fight.timeLimit) * 100))
      : 100;

  return (
    <div className="space-y-2">
      {/* Countdown Timer Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-black tabular-nums">
          <span
            className={`inline-flex items-center gap-1 ${
              fight.timeRemaining <= 5 ? 'text-[#ff786b]' : 'text-[#8ef0ff]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {fight.timeRemaining.toFixed(1)}s
          </span>
          <span className="text-[#ffe066]">
            PV {formatDecimal(fight.hp)} / {formatNumber(fight.maxHp)}
          </span>
        </div>
        <ProgressBar
          percent={timePct}
          trackClassName="h-2 bg-black/50 rounded-full overflow-hidden border border-white/15"
          fillClassName={`h-full transition-all duration-100 ${
            fight.timeRemaining <= 5 ? 'bg-[#e84a3c]' : 'bg-[#4cc3e8]'
          }`}
        />
      </div>

      {/* Boss HP Bar */}
      <ProgressBar
        percent={hpPct}
        trackClassName="h-4 bg-[#261214] rounded-full overflow-hidden border-2 border-[#5c2529]"
        fillClassName="h-full bg-gradient-to-r from-[#c9382e] via-[#e86a35] to-[#f4b836] transition-all duration-75"
        label={
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] tabular-nums">
            {Math.ceil(hpPct)}%
          </span>
        }
      />

      {/* Interactive Pixel-Art Obelisk Monolith Hitbox */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Attaquer ${tierCfg.name}`}
        onPointerDown={(e) => {
          e.preventDefault();
          holdingRef.current = true;
          performHit(e.clientX, e.clientY, e.currentTarget);
        }}
        onPointerUp={() => {
          holdingRef.current = false;
        }}
        onPointerLeave={() => {
          holdingRef.current = false;
        }}
        onPointerCancel={() => {
          holdingRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            performHit();
          }
        }}
        className="relative h-44 rounded-xl bg-gradient-to-b from-[#231f2e] via-[#2d2536] to-[#1c1a16] border-2 border-white/15 select-none touch-none cursor-pointer flex flex-col items-center justify-center overflow-hidden active:brightness-110"
      >
        {/* Radial aura behind monolith */}
        <div
          style={{ backgroundColor: `${tierCfg.accentColor}26` }}
          className="pointer-events-none absolute w-32 h-32 rounded-full blur-xl"
        />

        {/* Pixel-Art Monolith SVG */}
        <svg
          viewBox="0 0 64 80"
          className={`w-28 h-32 pixelated drop-shadow-[0_8px_12px_rgba(0,0,0,0.65)] transition-transform duration-75 ${
            !reduced && isHitPulse ? 'scale-[0.95]' : 'scale-100'
          }`}
          shapeRendering="crispEdges"
        >
          {/* Stone Pedestal */}
          <rect x="10" y="64" width="44" height="10" fill="#2e2b29" />
          <rect x="14" y="60" width="36" height="6" fill="#474440" />
          {/* Obelisk Body */}
          <polygon
            points="22,8 42,8 48,20 46,60 18,60 16,20"
            fill={tierCfg.stoneTint}
            stroke="#1c1917"
            strokeWidth="2.5"
          />
          {/* Light / Shadow facets */}
          <rect x="20" y="18" width="6" height="40" fill="rgba(255,255,255,0.16)" />
          <rect x="39" y="18" width="6" height="40" fill="rgba(0,0,0,0.22)" />
          {/* Glowing Core Rune */}
          <rect x="29" y="22" width="6" height="24" fill={tierCfg.accentColor} />
          <rect x="25" y="30" width="14" height="6" fill={tierCfg.accentColor} />
          <rect x="30" y="24" width="4" height="10" fill="#ffffff" opacity="0.7" />
          {/* Progressive damage cracks! */}
          {hpPct < 75 && (
            <path d="M20 26 L26 32 L23 38" stroke="#140f0c" strokeWidth="2" fill="none" />
          )}
          {hpPct < 45 && (
            <path
              d="M44 28 L37 36 L42 45 L35 52"
              stroke="#140f0c"
              strokeWidth="2.2"
              fill="none"
            />
          )}
          {hpPct < 20 && (
            <path
              d="M24 14 L32 24 L27 42 L34 57"
              stroke="#ffe066"
              strokeWidth="2"
              fill="none"
            />
          )}
        </svg>

        <span className="pointer-events-none text-[10px] font-black uppercase tracking-widest text-[#e6dec8]/90 mt-1">
          Touche ou maintiens pour frapper !
        </span>

        {/* Floating damage numbers */}
        {hits.map((h) => (
          <span
            key={h.id}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] tabular-nums animate-toast-pop ${
              h.astral
                ? 'text-sm text-[#8ef0ff]'
                : h.crit
                  ? 'text-sm text-[#ffe066]'
                  : 'text-xs text-white'
            }`}
          >
            {h.text}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-[10px] text-[#c7bfd4]">
        <span className="tabular-nums">
          Coups : <strong>{fight.hitsLanded}</strong>
          {beeDps > 0 && ` • Abeilles +${formatDecimal(beeDps)}/s`}
        </span>
        <button
          type="button"
          onClick={onCancelFight}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[#e6dce8] font-bold active:scale-95 transition"
        >
          <X className="w-3 h-3" />
          <span>Abandonner</span>
        </button>
      </div>
    </div>
  );
}
