import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Timer,
  X,
} from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { sfx } from '../../audio/sfx';
import { OBELISK_ATTACK_COOLDOWN, OBELISK_TIERS } from '../../engine/config';
import { formatDecimal, formatNumber } from '../../engine/format';
import {
  getNextObeliskTier,
  getObeliskBeeDps,
  getObeliskBonuses,
  getObeliskEstimatedTotalDamage,
  getScythePower,
  isObeliskChallengeReady,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import type { MenuScreenId } from '../MenuOverlay';

interface ObeliskScreenProps {
  state: GameState;
  onStartFight: () => void;
  onAttack: () => { dealt: number; crit: boolean; astral: boolean; defeated: boolean } | null;
  onCancelFight: () => void;
  onJumpToScreen: (screen: MenuScreenId) => void;
}

interface FloatingHit {
  id: number;
  x: number;
  y: number;
  text: string;
  crit: boolean;
  astral: boolean;
}

const UNLOCK_TARGET_SCREEN: Partial<Record<number, { screen: MenuScreenId; label: string }>> = {
  1: { screen: 'mill', label: 'Ouvrir le Moulin' },
  2: { screen: 'market', label: 'Ouvrir le Marché' },
  3: { screen: 'amber', label: 'Boutique d’Ambre' },
  4: { screen: 'fairs', label: 'Voir les Foires' },
  5: { screen: 'prestige', label: 'Ascension & Almanach' },
  7: { screen: 'herbarium', label: 'Ouvrir l’Herbier' },
};

export function ObeliskScreen({
  state,
  onStartFight,
  onAttack,
  onCancelFight,
  onJumpToScreen,
}: ObeliskScreenProps) {
  const [hits, setHits] = useState<FloatingHit[]>([]);
  const [isHitPulse, setIsHitPulse] = useState(false);
  const holdingRef = useRef(false);
  const hitIdRef = useRef(1);
  const hitPulseTimerRef = useRef<number | null>(null);
  const floatingTimersRef = useRef<Set<number>>(new Set());
  const onAttackRef = useRef(onAttack);
  onAttackRef.current = onAttack;

  const { allRun, currentRun } = state;
  const reduced = state.settings.reducedMotion;
  const sound = state.settings.soundEnabled;
  const fight = currentRun.obeliskFight;
  const isFighting = fight !== null && fight.lastResult === 'none';

  const nextBoss = getNextObeliskTier(allRun);
  const activeTierCfg = isFighting ? OBELISK_TIERS[fight.tier - 1] : nextBoss;
  const bonuses = getObeliskBonuses(allRun);
  const scythePower = getScythePower(state);
  const beeDps = getObeliskBeeDps(state);
  const estDamage = getObeliskEstimatedTotalDamage(state);
  const readyToWin = isObeliskChallengeReady(state);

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
    if (!isFighting) {
      holdingRef.current = false;
      return;
    }
    const id = window.setInterval(() => {
      if (holdingRef.current) {
        performHitRef.current();
      }
    }, 75);
    return () => window.clearInterval(id);
  }, [isFighting]);

  const hpPct =
    isFighting && fight.maxHp > 0 ? Math.max(0, Math.min(100, (fight.hp / fight.maxHp) * 100)) : 100;
  const timePct =
    isFighting && fight.timeLimit > 0
      ? Math.max(0, Math.min(100, (fight.timeRemaining / fight.timeLimit) * 100))
      : 100;

  const defeatedTierBanner =
    fight && fight.lastResult === 'victory' ? OBELISK_TIERS[fight.tier - 1] : null;
  const unlockedTarget = defeatedTierBanner
    ? UNLOCK_TARGET_SCREEN[defeatedTierBanner.level]
    : undefined;

  return (
    <div className="space-y-2.5 pb-3">
      {/* Global Obelisk Progress & Active Permanent Bonuses */}
      <div className="bg-[#1b1921]/95 border-2 border-[#6e647d] rounded-xl px-2.5 py-2 text-[#f2eef7] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#ffe066]">
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              Obélisques : {allRun.obeliskLevel} / {OBELISK_TIERS.length}
            </span>
          </div>
          <span className="text-[10px] font-black tabular-nums bg-white/10 border border-white/15 rounded-md px-2 py-0.5 text-[#d7ccff]">
            Faux ×{formatDecimal(bonuses.powerMultiplier)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-bold">
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Dégâts / coup</span>
            <span className="text-[#ffe066] font-black tabular-nums">
              {formatDecimal(scythePower)}
            </span>
          </div>
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Bonus Récolte</span>
            <span className="text-[#a8f08f] font-black tabular-nums">
              +{Math.round(bonuses.yieldBonus * 100)}%
            </span>
          </div>
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Bonus Pousse</span>
            <span className="text-[#8ef0ff] font-black tabular-nums">
              +{Math.round(bonuses.growthBonus * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Victory / Defeat Result Banner */}
      {defeatedTierBanner && (
        <section className="bg-gradient-to-r from-[#264a1f] to-[#1d3b32] border-2 border-[#7be362] rounded-xl p-2.5 text-[#ecffe6] space-y-2 shadow-md">
          <div className="flex items-start gap-2">
            <Crown className="w-5 h-5 text-[#ffe066] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-[#ffe066]">
                ★ Boss #{defeatedTierBanner.level} vaincu : {defeatedTierBanner.name} !
              </div>
              <div className="text-[11px] font-bold text-[#d4f7c8] mt-0.5">
                {defeatedTierBanner.unlockDetails}
              </div>
            </div>
          </div>
          {unlockedTarget && (
            <button
              type="button"
              onClick={() => onJumpToScreen(unlockedTarget.screen)}
              className="w-full min-h-[36px] rounded-lg border-2 border-[#1f3d11] bg-gradient-to-b from-[#66bd44] to-[#428527] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
            >
              <span>{unlockedTarget.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </section>
      )}

      {fight && fight.lastResult === 'defeat' && (
        <section className="bg-[#3d1c19]/95 border-2 border-[#d95b4e] rounded-xl px-2.5 py-2 text-[#ffe5e2] flex items-center justify-between gap-2">
          <div className="text-[11px] font-bold leading-snug">
            Temps écoulé ! Il restait{' '}
            <strong className="text-[#ffd24d] tabular-nums">
              {Math.max(1, Math.round((fight.hp / fight.maxHp) * 100))}% PV
            </strong>
            . Renforce ta Faux à l’Établi et retente !
          </div>
          <button
            type="button"
            onClick={() => onJumpToScreen('bench')}
            className="shrink-0 h-7 px-2 rounded-md bg-[#66b842] text-white text-[10px] font-black active:scale-95 transition"
          >
            Établi
          </button>
        </section>
      )}

      {/* Main Boss Arena Card */}
      {activeTierCfg ? (
        <section
          style={{ borderColor: activeTierCfg.accentColor }}
          className="bg-[#18151c]/95 border-2 rounded-2xl p-3 text-[#f7f2e8] space-y-2.5 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#b8b0c7]">
                Boss #{activeTierCfg.level} • {activeTierCfg.subtitle}
              </div>
              <h3 className="text-base font-black leading-tight text-[#fff6dc]">
                {activeTierCfg.name}
              </h3>
            </div>
            <span
              style={{ borderColor: activeTierCfg.accentColor, color: activeTierCfg.accentColor }}
              className="shrink-0 text-[10px] font-black bg-black/40 border rounded-lg px-2 py-0.5"
            >
              Débloque : {activeTierCfg.unlockShort}
            </span>
          </div>

          {isFighting ? (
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
                <div className="h-2 bg-black/50 rounded-full overflow-hidden border border-white/15">
                  <div
                    className={`h-full transition-all duration-100 ${
                      fight.timeRemaining <= 5 ? 'bg-[#e84a3c]' : 'bg-[#4cc3e8]'
                    }`}
                    style={{ width: `${timePct}%` }}
                  />
                </div>
              </div>

              {/* Boss HP Bar */}
              <div className="h-4 bg-[#261214] rounded-full overflow-hidden border-2 border-[#5c2529] relative">
                <div
                  className="h-full bg-gradient-to-r from-[#c9382e] via-[#e86a35] to-[#f4b836] transition-all duration-75"
                  style={{ width: `${hpPct}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] tabular-nums">
                  {Math.ceil(hpPct)}%
                </span>
              </div>

              {/* Interactive Pixel-Art Obelisk Monolith Hitbox */}
              <div
                role="button"
                tabIndex={0}
                aria-label={`Attaquer ${activeTierCfg.name}`}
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
                  style={{ backgroundColor: `${activeTierCfg.accentColor}26` }}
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
                    fill={activeTierCfg.stoneTint}
                    stroke="#1c1917"
                    strokeWidth="2.5"
                  />
                  {/* Light / Shadow facets */}
                  <rect x="20" y="18" width="6" height="40" fill="rgba(255,255,255,0.16)" />
                  <rect x="39" y="18" width="6" height="40" fill="rgba(0,0,0,0.22)" />
                  {/* Glowing Core Rune */}
                  <rect x="29" y="22" width="6" height="24" fill={activeTierCfg.accentColor} />
                  <rect x="25" y="30" width="14" height="6" fill={activeTierCfg.accentColor} />
                  <rect x="30" y="24" width="4" height="10" fill="#ffffff" opacity="0.7" />
                  {/* Progressive damage cracks! */}
                  {hpPct < 75 && (
                    <path
                      d="M20 26 L26 32 L23 38"
                      stroke="#140f0c"
                      strokeWidth="2"
                      fill="none"
                    />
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
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold text-[#ded6eb] leading-snug">
                {activeTierCfg.unlockDetails}
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-black/35 border border-white/10 rounded-xl p-2">
                <div>
                  <span className="text-[9px] uppercase font-bold text-[#a39bb3] block">
                    PV du Boss
                  </span>
                  <strong className="text-[#ff9c8a] tabular-nums">
                    {formatNumber(activeTierCfg.hp)} PV
                  </strong>
                  <span className="text-[10px] text-[#b8b0c7] ml-1">
                    ({activeTierCfg.timeLimitSeconds}s)
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-[#a39bb3] block">
                    Puissance estimée
                  </span>
                  <strong
                    className={`tabular-nums ${
                      readyToWin ? 'text-[#8ff578]' : 'text-[#ffd24d]'
                    }`}
                  >
                    ~{formatNumber(estDamage)} dmg
                  </strong>
                  <span className="text-[10px] text-[#b8b0c7] ml-1">
                    ({Math.round(1 / OBELISK_ATTACK_COOLDOWN)}/s)
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] font-extrabold px-1">
                <span className="text-[#c7bfd4]">
                  Récompense :{' '}
                  <strong className="text-[#ffe066]">
                    Faux ×{formatDecimal(activeTierCfg.powerMultiplier)}
                  </strong>{' '}
                  • Récolte +{Math.round(activeTierCfg.yieldBonus * 100)}%
                </span>
                {readyToWin && (
                  <span className="inline-flex items-center gap-0.5 text-[#8ff578]">
                    <Sparkles className="w-3 h-3" />
                    Prêt !
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  sfx.uiClick(sound);
                  onStartFight();
                }}
                className={`w-full min-h-[44px] rounded-xl border-2 border-b-4 text-sm font-black inline-flex items-center justify-center gap-2 transition active:translate-y-0.5 active:border-b-2 active:scale-[0.98] ${
                  readyToWin
                    ? 'bg-gradient-to-b from-[#66bd44] to-[#418225] border-[#1d3d10] text-white shadow-md'
                    : 'bg-gradient-to-b from-[#d96b36] to-[#a8421b] border-[#4d1a08] text-[#fff6eb]'
                }`}
              >
                <Swords className="w-4 h-4" />
                <span>Défier {activeTierCfg.name}</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-gradient-to-r from-[#2c4a26] to-[#3f2c66] border-2 border-[#ffe066] rounded-2xl p-3.5 text-center text-[#fff8e0] space-y-1">
          <Crown className="w-7 h-7 text-[#ffe066] mx-auto" />
          <div className="text-sm font-black">Tous les Obélisques vaincus !</div>
          <div className="text-[11px] font-semibold opacity-90">
            Palier Tech X accompli — Faux ×1 100 &amp; Graines d’Ascension ×2 à vie.
          </div>
        </section>
      )}

      {/* Tech Tier Roadmap (Boss #1 -> #10) */}
      <section className="space-y-1.5">
        <div className="flex items-center gap-2 px-1">
          <div className="h-[2px] flex-1 bg-white/15 rounded-full" />
          <span className="text-[10px] font-black uppercase tracking-wider text-[#d4cde0]">
            Paliers Technologiques (1–10)
          </span>
          <div className="h-[2px] flex-1 bg-white/15 rounded-full" />
        </div>

        <div className="space-y-1">
          {OBELISK_TIERS.map((tier) => {
            const defeated = allRun.obeliskLevel >= tier.level;
            const isNext = allRun.obeliskLevel + 1 === tier.level;
            return (
              <div
                key={tier.level}
                className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
                  defeated
                    ? 'bg-[#21361e]/90 border-[#5ea646]/70 text-[#d8f7cb]'
                    : isNext
                      ? 'bg-[#2c2438]/95 border-[#ffe066] text-[#fff6dc]'
                      : 'bg-[#17141c]/80 border-white/10 text-[#9b92ab]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {defeated ? (
                    <CheckCircle2 className="w-4 h-4 text-[#7be362] shrink-0" />
                  ) : isNext ? (
                    <Flame className="w-4 h-4 text-[#ffd24d] shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 opacity-70 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-black truncate">
                      #{tier.level} {tier.name}
                    </div>
                    <div className="text-[10px] opacity-85 truncate">{tier.unlockShort}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-[10px] font-black text-[#ffe066]">
                    ×{formatDecimal(tier.powerMultiplier)}
                  </div>
                  <div className="text-[9px] opacity-75">{formatNumber(tier.hp)} PV</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
