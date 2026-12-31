import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../engine/format';
import { PressController } from '../hooks/pressController';
import { Lock } from './icons';

export interface UpgradePrice {
  iconUrl: string;
  amount: number;
  /** Shown as a dark shape: the player has not met this resource yet. */
  unknown?: boolean;
}

/** Part of the level gauge with its own colour. Parts follow each other and add up to 1. */
export interface GaugePart {
  color: string;
  share: number;
}

/** Longer prices use smaller digits, to stay inside the button. */
const LONG_PRICE = 7;

interface UpgradeRowProps {
  name: string;
  iconUrl: string;
  level: number;
  maxLevel: number;
  /** What the two numbers stand for, when the name does not say it. */
  effect?: string;
  curStat: string;
  nextStat: string | null;
  /** One entry per resource it takes. */
  costs: readonly UpgradePrice[];
  buyCount: number;
  affordable: boolean;
  /** 0..1: how much of the price the player already owns. */
  costProgress: number;
  maxed: boolean;
  /** Colours along the level gauge. The place colour alone when left out. */
  gauge?: readonly GaugePart[];
  lockedLevel?: number;
  /** Changes with each purchase of this row (0 when idle) to replay its animation. */
  popSeq: number;
  /** Returns false when the purchase is refused. */
  onBuy: () => boolean;
}

/** Hard-edged gradient, one band per part. */
function toGradient(parts: readonly GaugePart[]): string {
  let from = 0;
  const stops = parts.map(({ color, share }) => {
    const to = from + share * 100;
    const stop = `${color} ${from}% ${to}%`;
    from = to;
    return stop;
  });
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

/** One upgrade: icon, level gauge, stat change and Buy button. Shared by every upgrade screen. */
export function UpgradeRow({
  name,
  iconUrl,
  level,
  maxLevel,
  effect,
  curStat,
  nextStat,
  costs,
  buyCount,
  affordable,
  costProgress,
  maxed,
  gauge,
  lockedLevel,
  popSeq,
  onBuy,
}: UpgradeRowProps) {
  const pressRef = useRef<PressController | null>(null);
  pressRef.current ??= new PressController();
  const press = pressRef.current;
  useEffect(() => () => press.cancel(), [press]);

  const [refusals, setRefusals] = useState(0);
  const buyRef = useRef(onBuy);
  buyRef.current = onBuy;
  const buy = () => {
    const bought = buyRef.current();
    if (!bought) setRefusals((n) => n + 1);
    return bought;
  };

  if (lockedLevel !== undefined) {
    return (
      <div className="ui-row-locked px-2.5 py-1.5 flex items-center gap-2.5">
        <img src={iconUrl} alt="" className="w-6 h-6 pixelated shrink-0 grayscale opacity-60" />
        <span className="flex-1 min-w-0 truncate text-[11.5px] font-black">{name}</span>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-black tabular-nums">
          <Lock className="w-3 h-3" />
          Niv.{lockedLevel}
        </span>
      </div>
    );
  }

  const mixed = costs.length > 1;
  const masteryPct = maxLevel > 0 ? Math.min(100, Math.round((level / maxLevel) * 100)) : 100;
  const gaugeColor = gauge ? toGradient(gauge) : 'var(--place-accent)';

  return (
    <div className={`ui-card relative px-2.5 py-2 ${affordable && !maxed ? 'is-afford' : ''}`}>
      {popSeq > 0 && (
        <span
          key={popSeq}
          aria-hidden="true"
          className="animate-buy-flash pointer-events-none absolute inset-0 rounded-[inherit]"
        />
      )}
      <div className="flex items-center gap-2.5">
        <img
          key={`icon-${popSeq}`}
          src={iconUrl}
          alt=""
          aria-hidden="true"
          className={`w-7 h-7 pixelated shrink-0 ${popSeq > 0 ? 'animate-stat-jump' : ''}`}
        />

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between gap-1 text-[11.5px] font-black leading-[1.3]">
            <span className="truncate text-[var(--ui-text-main)]">{name}</span>
            <span className="shrink-0 text-[10px] tabular-nums text-[var(--ui-text-sub)]">
              {level}/{maxLevel}
            </span>
          </div>

          <div className="text-[11px] font-extrabold tabular-nums leading-tight">
            <span
              key={popSeq}
              className={`inline-block origin-left text-[var(--ui-text-main)] ${
                popSeq > 0 ? 'animate-stat-jump' : ''
              }`}
            >
              {curStat}
            </span>
            {nextStat && (
              <>
                <span className="text-[var(--ui-text-muted)] mx-1">&gt;</span>
                <span className="text-[var(--ui-text-gain)]">{nextStat}</span>
              </>
            )}
            {effect && (
              <span className="ml-1 text-[10px] font-bold text-[var(--ui-text-sub)]">{effect}</span>
            )}
          </div>

          <div className="relative h-[4px] w-full rounded-[2px] bg-[#24160d]/15 overflow-hidden">
            {gauge && (
              <div className="absolute inset-0 opacity-35" style={{ background: gaugeColor }} />
            )}
            <div
              className="absolute inset-0 transition-all duration-200"
              style={{ background: gaugeColor, clipPath: `inset(0 ${100 - masteryPct}% 0 0)` }}
            />
          </div>
        </div>

        {maxed ? (
          <div className="ui-btn-max w-[78px] h-10 shrink-0 text-xs flex items-center justify-center">
            Max
          </div>
        ) : (
          <button
            type="button"
            aria-disabled={!affordable}
            onPointerDown={(e) => press.down(e.clientX, e.clientY, buy)}
            onPointerMove={(e) => press.move(e.clientX, e.clientY)}
            onPointerUp={() => press.up()}
            onPointerLeave={() => press.cancel()}
            onPointerCancel={() => press.cancel()}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              // Pointer taps are handled above; detail 0 means keyboard or screen reader.
              if (e.detail === 0) buy();
            }}
            aria-label={`Acheter ${name}`}
            className={`ui-btn relative overflow-hidden w-[82px] ${
              mixed ? 'min-h-[44px] py-1' : 'h-10'
            } shrink-0 px-0.5 text-[10.5px] flex flex-col items-center justify-center leading-tight ${
              affordable ? 'ui-btn-buy' : 'ui-btn-muted'
            } ${
              refusals === 0 ? '' : refusals % 2 === 1 ? 'animate-refuse' : 'animate-refuse-again'
            }`}
          >
            {!affordable && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-[#24160d]/15"
                style={{ width: `${Math.floor(Math.max(0, Math.min(1, costProgress)) * 100)}%` }}
              />
            )}
            {costs.map(({ iconUrl: costIcon, amount, unknown }) => {
              const text = formatNumber(amount);
              const long = text.length > LONG_PRICE;
              return (
                <span
                  key={costIcon}
                  className={`relative inline-flex items-center tabular-nums whitespace-nowrap ${
                    long ? 'gap-0.5 text-[9px]' : 'gap-1'
                  }`}
                >
                  <img
                    src={costIcon}
                    alt=""
                    aria-hidden="true"
                    className={`${mixed || long ? 'w-3 h-3' : 'w-3.5 h-3.5'} pixelated ${
                      unknown ? 'brightness-0 opacity-60' : ''
                    }`}
                  />
                  <span>{text}</span>
                </span>
              );
            })}
            {buyCount > 1 && <span className="relative text-[9px] opacity-90">+{buyCount}</span>}
          </button>
        )}
      </div>
    </div>
  );
}
