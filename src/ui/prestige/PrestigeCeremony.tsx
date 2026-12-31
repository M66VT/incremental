import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../engine/format';
import type { GlowChange } from '../../engine/simulation';
import { ArrowRight, Sprout, Swords, type PixelIcon } from '../shared/icons';
import { BURST_AT, CEREMONY_H, CEREMONY_SECONDS, CEREMONY_W, drawCeremony } from './ceremonyScene';
import { formatGlowDamage, formatGlowHarvest } from './glow';

const COUNT_SECONDS = 0.9;
/** Frame shown when motion is reduced: the crystal, complete. */
const STILL_AT = BURST_AT + 0.6;

interface PrestigeCeremonyProps {
  change: GlowChange;
  reducedMotion: boolean;
  /** Must be stable: called once, at the end or on a tap. */
  onDone: () => void;
}

interface GlowCountProps {
  Icon: PixelIcon;
  label: string;
  from: number;
  to: number;
  progress: number;
  format: (multiplier: number) => string;
}

function GlowCount({ Icon, label, from, to, progress, format }: GlowCountProps) {
  return (
    <span className="flex items-center justify-center gap-2 tabular-nums">
      <Icon aria-label={label} className="w-5 h-5 text-[#ffd257]" />
      <span className="text-[15px] font-black text-[#e8c9a0]">{format(from)}</span>
      <ArrowRight className="w-3.5 h-3.5 text-[#e8c9a0]" />
      <span className="font-title text-[30px] leading-none text-[#fff6c9]">
        {format(from + (to - from) * progress)}
      </span>
    </span>
  );
}

/** Short scene after a Prestige. A tap skips it; with reduced motion it is a still card. */
export function PrestigeCeremony({ change, reducedMotion, onDone }: PrestigeCeremonyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clock, setClock] = useState(reducedMotion ? STILL_AT : 0);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if (reducedMotion) {
      drawCeremony(ctx, STILL_AT);
      return;
    }
    let start: number | null = null;
    let rafId = 0;
    const frame = (now: number) => {
      start ??= now;
      const seconds = (now - start) / 1000;
      if (seconds >= CEREMONY_SECONDS) {
        onDone();
        return;
      }
      drawCeremony(ctx, seconds);
      setClock(seconds);
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, onDone]);

  const revealed = clock >= BURST_AT;
  const progress = reducedMotion ? 1 : Math.max(0, Math.min(1, (clock - BURST_AT - 0.25) / COUNT_SECONDS));
  const fade = reducedMotion ? 1 : Math.min(1, (CEREMONY_SECONDS - clock) / 0.35);

  return (
    <button
      type="button"
      onClick={onDone}
      aria-label={`Prestige : +${formatNumber(change.amber)} Ambre. Toucher pour continuer`}
      className="absolute inset-0 z-50 block w-full overflow-hidden"
      style={{ opacity: fade }}
    >
      <canvas
        ref={canvasRef}
        width={CEREMONY_W}
        height={CEREMONY_H}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pixelated"
      />
      {revealed && (
        <span className="absolute inset-x-4 top-[56%] block space-y-3 text-center">
          <span className="animate-stat-jump block font-title text-[46px] leading-none text-[#ffd257] tabular-nums [text-shadow:0_3px_0_#2b0f16]">
            +{formatNumber(change.amber)}
          </span>
          <span className="block font-title text-[20px] leading-none text-[#fbeed2]">Aura d’Ambre</span>
          <GlowCount Icon={Swords} label="Dégâts" from={change.before.damage} to={change.after.damage} format={formatGlowDamage} progress={progress} />
          <GlowCount Icon={Sprout} label="Récolte" from={change.before.harvest} to={change.after.harvest} format={formatGlowHarvest} progress={progress} />
        </span>
      )}
    </button>
  );
}
