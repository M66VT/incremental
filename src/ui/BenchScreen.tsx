import { Lock } from 'lucide-react';
import { getUpgradeIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { UPGRADE_ORDER, UPGRADES } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getBaseHarvestYieldAtLevel,
  getBenchBulkQuote,
  getCritChanceAtLevel,
  getGrowthSpeedBonusPct,
  getScytheDamageAtLevel,
  getWaterPowerBonusPct,
  getWaterSplashRatioAtLevel,
  isBenchUpgradeUnlocked,
} from '../engine/simulation';
import type { BuyMode, GameState, UpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';

interface BenchScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: UpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onBuyUpgrade: (id: UpgradeId, mode: BuyMode) => void;
}

function formatStatDecimal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function getUpgradeTransition(
  id: UpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  switch (id) {
    case 'scythe_damage':
      return {
        cur: formatStatDecimal(getScytheDamageAtLevel(lvl)),
        next: targetLvl === null ? null : formatStatDecimal(getScytheDamageAtLevel(targetLvl)),
      };
    case 'water_power':
      return {
        cur: `+${getWaterPowerBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getWaterPowerBonusPct(targetLvl)}%`,
      };
    case 'growth_speed':
      return {
        cur: `+${getGrowthSpeedBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getGrowthSpeedBonusPct(targetLvl)}%`,
      };
    case 'harvest_yield':
      return {
        cur: `+${Math.round((getBaseHarvestYieldAtLevel(lvl) - 1) * 100)}%`,
        next:
          targetLvl === null
            ? null
            : `+${Math.round((getBaseHarvestYieldAtLevel(targetLvl) - 1) * 100)}%`,
      };
    case 'crit_chance': {
      const curPct = Number((getCritChanceAtLevel(lvl) * 100).toFixed(1));
      const nextPct =
        targetLvl === null ? null : Number((getCritChanceAtLevel(targetLvl) * 100).toFixed(1));
      return {
        cur: `${formatStatDecimal(curPct)}%`,
        next: nextPct === null ? null : `${formatStatDecimal(nextPct)}%`,
      };
    }
    case 'water_splash':
      return {
        cur: `${Math.round(getWaterSplashRatioAtLevel(lvl) * 100)}%`,
        next:
          targetLvl === null ? null : `${Math.round(getWaterSplashRatioAtLevel(targetLvl) * 100)}%`,
      };
  }
}

export function BenchScreen({
  state,
  buyMode,
  poppedId,
  onChangeBuyMode,
  onBuyUpgrade,
}: BenchScreenProps) {
  const hold = useHoldRepeat();
  const nextMilestone = UPGRADE_ORDER.map((id) => UPGRADES[id].minRunLevel).find(
    (lvl) => lvl > state.runLevel,
  );

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      {/* Top Utility Row: Next Level Milestone + Bulk Buy Mode (x1 / x5 / Max) */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="text-[11px] font-extrabold text-[#e6d0ff] truncate">
          {nextMilestone !== undefined ? (
            <>
              Niv. {state.runLevel} ·{' '}
              <span className="text-[#c99cff]">Palier Niv. {nextMilestone}</span>
            </>
          ) : (
            <span className="text-[#a8f582]">Tous les paliers débloqués</span>
          )}
        </div>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      {UPGRADE_ORDER.map((id) => {
        const cfg = UPGRADES[id];
        const unlocked = isBenchUpgradeUnlocked(state, id);
        const lvl = state.upgrades[id];
        const quote = getBenchBulkQuote(state, id, buyMode);
        const maxed = quote.maxed;
        const affordable = quote.canAfford;
        const targetLvl = maxed ? null : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
        const stat = getUpgradeTransition(id, lvl, targetLvl);
        const have = state.crops[quote.crop];

        return (
          <div key={id} className="relative pt-3.5">
            {unlocked && !maxed && (
              <div className="absolute right-2.5 top-0 z-10 px-2 py-0.5 rounded-t-md bg-[#16110d] border-x-2 border-t-2 border-[#755a44] text-[10px] font-black tabular-nums text-[#f5ead8] leading-none">
                {lvl}/{cfg.maxLevel}
              </div>
            )}

            <div
              className={`rounded-lg border-2 p-1.5 flex items-center gap-2 transition ${
                poppedId === id ? 'animate-buy-pop' : ''
              } ${
                !unlocked
                  ? 'bg-[#362a22]/85 border-[#594638] opacity-80'
                  : maxed
                    ? 'bg-[#5c4838]/92 border-[#8c7058]'
                    : affordable
                      ? 'bg-[#6e523a]/95 border-[#d9a452] shadow-md'
                      : 'bg-[#544032]/92 border-[#755a44]'
              }`}
            >
              <div className="w-10 h-10 shrink-0 flex items-center justify-center">
                <img
                  src={getUpgradeIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className={`w-9 h-9 pixelated drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] ${
                    unlocked ? '' : 'grayscale opacity-50'
                  }`}
                />
              </div>

              <div className="flex-1 min-w-0 min-h-[48px] bg-[#14100d]/95 border border-black/70 rounded-md px-2 py-1.5 flex flex-col items-center justify-center gap-1 text-center">
                {unlocked ? (
                  <>
                    <div className="text-[12px] font-extrabold text-[#faf2e4] leading-tight">
                      <span>{cfg.name}</span>
                      <span className="text-[#998c7d] mx-1.5">-</span>
                      <span className="tabular-nums text-[#f0e4ce]">{stat.cur}</span>
                      {stat.next && (
                        <>
                          <span className="text-[#f5c24c] mx-1">&gt;</span>
                          <span className="tabular-nums text-[#a8f582]">{stat.next}</span>
                        </>
                      )}
                    </div>

                    {!maxed && (
                      <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold tabular-nums leading-none">
                        <img
                          src={getSpriteDataUrl(quote.crop)}
                          alt=""
                          aria-hidden="true"
                          className="w-4 h-4 pixelated shrink-0"
                        />
                        <span className={affordable ? 'text-[#f2eadb]' : 'text-[#d48b84]'}>
                          {formatNumber(have)}/{formatNumber(quote.totalCost)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-[12px] font-extrabold text-[#b8a998] leading-tight">
                      {cfg.name}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-black text-[#c99cff]">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Débloqué au Niv. {cfg.minRunLevel}</span>
                    </div>
                  </>
                )}
              </div>

              {!unlocked ? (
                <div className="w-[72px] min-h-[48px] shrink-0 rounded-md border-2 border-[#3d2f4a] bg-[#2a1f36] text-[#d5b8ff] text-[11px] font-black flex flex-col items-center justify-center gap-0.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Niv. {cfg.minRunLevel}</span>
                </div>
              ) : maxed ? (
                <div className="w-[72px] min-h-[48px] shrink-0 rounded-md border-2 border-b-[4px] border-[#164a28] bg-gradient-to-b from-[#34c769] to-[#1e9e4c] text-white text-xs font-black flex items-center justify-center shadow-xs">
                  Max
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!affordable}
                  onPointerDown={() => {
                    if (!affordable) return;
                    hold.start(() => onBuyUpgrade(id, buyMode));
                  }}
                  onPointerUp={hold.stop}
                  onPointerLeave={hold.stop}
                  onPointerCancel={hold.stop}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (affordable) onBuyUpgrade(id, buyMode);
                    }
                  }}
                  aria-label={`Acheter ${cfg.name}`}
                  className={`w-[72px] min-h-[48px] shrink-0 rounded-md border-2 border-b-[4px] text-xs font-black flex flex-col items-center justify-center leading-tight transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                    affordable
                      ? 'bg-gradient-to-b from-[#66bd44] to-[#428527] border-[#1c3d0e] text-white hover:brightness-110 shadow-xs'
                      : 'bg-gradient-to-b from-[#b8372e] to-[#8f241d] border-[#4a0f0b] text-[#f5d0cc] opacity-85 cursor-not-allowed'
                  }`}
                >
                  <span>Acheter</span>
                  {quote.count > 1 && (
                    <span className="text-[10px] text-[#e5ffd6] tabular-nums">
                      +{quote.count}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
