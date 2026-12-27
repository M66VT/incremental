import { Lock } from 'lucide-react';
import { formatNumber } from '../../engine/format';

interface UpgradeRowProps {
  name: string;
  iconUrl: string;
  costIconUrl: string;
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
  variant: 'bench' | 'prestige';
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
  iconUrl,
  costIconUrl,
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
  const buyTone = variant === 'prestige' ? 'ui-btn-amber' : 'ui-btn-buy';
  const masteryPct = maxLevel > 0 ? Math.min(100, Math.round((level / maxLevel) * 100)) : 100;

  return (
    <div
      className={`ui-card p-2 transition ${popped ? 'animate-buy-pop' : ''} ${
        !unlocked ? 'opacity-75' : affordable && !maxed ? 'is-afford' : ''
      }`}
    >
      <div className="flex items-center gap-2">
        <div className="ui-well w-9 h-9 shrink-0 flex items-center justify-center">
          <img
            src={iconUrl}
            alt=""
            aria-hidden="true"
            className={`w-6 h-6 pixelated ${unlocked ? '' : 'grayscale opacity-50'}`}
          />
        </div>

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black leading-none">
            <span className="truncate text-[#fbf1de]">{name}</span>
            {unlocked && (
              <span className="shrink-0 text-[10px] tabular-nums text-[#d6c09e]">
                {level}/{maxLevel}
              </span>
            )}
          </div>

          {unlocked ? (
            <div className="text-[11px] font-extrabold tabular-nums leading-tight">
              <span className="text-[#e8d9be]">{curStat}</span>
              {nextStat && (
                <>
                  <span className="text-[#f5c24c] mx-1">&gt;</span>
                  <span className="text-[#9cf279]">{nextStat}</span>
                </>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 text-[10px] font-black text-[#cfa6ff]">
              <Lock className="w-3 h-3" />
              <span>Débloqué au Niv. {lockedLevel}</span>
            </div>
          )}

          {unlocked && (
            <div className="h-[5px] w-full rounded-full bg-black/45 overflow-hidden border border-white/10">
              <div
                className={`h-full transition-all duration-200 ${
                  variant === 'prestige'
                    ? 'bg-gradient-to-r from-[#d9871c] to-[#ffe066]'
                    : 'bg-gradient-to-r from-[#4f9e31] to-[#9cf279]'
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
            className={`ui-btn w-[78px] h-10 shrink-0 px-1.5 text-[11px] flex flex-col items-center justify-center leading-tight ${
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
            {buyCount > 1 && <span className="text-[9px] opacity-90">+{buyCount}</span>}
          </button>
        )}
      </div>
    </div>
  );
}
