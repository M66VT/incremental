import { Lock } from 'lucide-react';
import { formatNumber } from '../../engine/format';

interface UpgradeRowProps {
  name: string;
  subtitle?: string;
  iconUrl: string;
  costIconUrl: string;
  secondaryCost?: number;
  secondaryCostIconUrl?: string;
  level: number;
  maxLevel: number;
  curStat: string;
  nextStat: string | null;
  cost: number;
  buyCount: number;
  affordable: boolean;
  maxed: boolean;
  lockedLevel?: number;
  popped: boolean;
  variant: 'bench' | 'prestige' | 'shop';
  onHoldStart: () => void;
  onHoldStop: () => void;
  onKeyboardBuy: () => void;
}

/**
 * D3 Sculpted Workbench Strip with integrated horizontal mastery bar (`lvl/max`)
 * and compact crisp 24px pixel icon — shared by Bench & Prestige!
 */
export function UpgradeRow({
  name,
  subtitle,
  iconUrl,
  costIconUrl,
  secondaryCost = 0,
  secondaryCostIconUrl,
  level,
  maxLevel,
  curStat,
  nextStat,
  cost,
  buyCount,
  affordable,
  maxed,
  lockedLevel,
  popped,
  variant,
  onHoldStart,
  onHoldStop,
  onKeyboardBuy,
}: UpgradeRowProps) {
  const unlocked = lockedLevel === undefined;
  const hasSecondaryCost = secondaryCost > 0 && Boolean(secondaryCostIconUrl);
  const buyTone =
    variant === 'prestige'
      ? 'ui-btn-amber'
      : variant === 'shop'
        ? 'ui-btn-pearl'
        : 'ui-btn-buy';
  const masteryPct = maxLevel > 0 ? Math.min(100, Math.round((level / maxLevel) * 100)) : 100;

  return (
    <div
      className={`ui-card px-2.5 py-2 transition ${popped ? 'animate-buy-pop' : ''} ${
        !unlocked ? 'opacity-65' : affordable && !maxed ? 'is-afford' : ''
      }`}
    >
      <div className="flex items-center gap-2.5">
        <img
          src={iconUrl}
          alt=""
          aria-hidden="true"
          className={`w-7 h-7 pixelated shrink-0 ${unlocked ? '' : 'grayscale opacity-50'}`}
        />

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between gap-1 text-[11.5px] font-black leading-[1.3]">
            <span className="truncate text-[var(--ui-text-main)]">{name}</span>
            {unlocked && (
              <span className="shrink-0 text-[10px] tabular-nums text-[var(--ui-text-sub)]">
                {level}/{maxLevel}
              </span>
            )}
          </div>

          {unlocked && subtitle && (
            <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)] leading-tight truncate">
              {subtitle}
            </div>
          )}

          {unlocked ? (
            <div className="text-[11px] font-extrabold tabular-nums leading-tight">
              <span className="text-[var(--ui-text-main)]">{curStat}</span>
              {nextStat && (
                <>
                  <span className="text-[#9e6514] mx-1">&gt;</span>
                  <span className="text-[var(--ui-text-gain)]">{nextStat}</span>
                </>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 text-[10px] font-black text-[#6332a8]">
              <Lock className="w-3 h-3" />
              <span>Niv.{lockedLevel}</span>
            </div>
          )}

          {unlocked && (
            <div className="h-[4px] w-full rounded-[2px] bg-[#24160d]/15 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  variant === 'prestige'
                    ? 'bg-[#c97a12]'
                    : variant === 'shop'
                      ? 'bg-[#1c89ad]'
                      : 'bg-[#3c8525]'
                }`}
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          )}
        </div>

        {!unlocked ? (
          <div className="ui-btn ui-btn-muted w-[78px] h-10 shrink-0 text-[10px] flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            <span>Niv.{lockedLevel}</span>
          </div>
        ) : maxed ? (
          <div className="ui-btn-max w-[78px] h-10 shrink-0 text-xs flex items-center justify-center">
            Max
          </div>
        ) : (
          <button
            type="button"
            disabled={!affordable}
            onPointerDown={() => {
              if (!affordable) return;
              onHoldStart();
            }}
            onPointerUp={onHoldStop}
            onPointerLeave={onHoldStop}
            onPointerCancel={onHoldStop}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (affordable) onKeyboardBuy();
              }
            }}
            aria-label={`Acheter ${name}`}
            className={`ui-btn w-[82px] ${hasSecondaryCost ? 'min-h-[44px] py-1' : 'h-10'} shrink-0 px-1.5 text-[10.5px] flex flex-col items-center justify-center leading-tight ${
              affordable ? buyTone : 'ui-btn-muted'
            }`}
          >
            <span className="inline-flex items-center gap-1 tabular-nums">
              <img
                src={costIconUrl}
                alt=""
                aria-hidden="true"
                className="w-3.5 h-3.5 pixelated"
              />
              <span>{formatNumber(cost)}</span>
            </span>
            {hasSecondaryCost && (
              <span className="inline-flex items-center gap-1 tabular-nums text-[#ffe680]">
                <img
                  src={secondaryCostIconUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-3 h-3 pixelated"
                />
                <span>{formatNumber(secondaryCost)}</span>
              </span>
            )}
            {buyCount > 1 && <span className="text-[9px] opacity-90">+{buyCount}</span>}
          </button>
        )}
      </div>
    </div>
  );
}
