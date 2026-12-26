import { ArrowUpCircle } from 'lucide-react';
import { ASCENSION_RANKS } from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import {
  getAscensionRankBonuses,
  getEffectiveHighestWave,
  getEligibleAscensionRank,
  getNextAscensionRankConfig,
} from '../../../engine/simulation';
import type { GameState } from '../../../engine/types';
import { ProgressBar } from '../../shared/ProgressBar';

interface AscensionRankCardProps {
  state: GameState;
}

export function AscensionRankCard({ state }: AscensionRankCardProps) {
  const { allRun } = state;
  const rankBonuses = getAscensionRankBonuses(allRun);
  const nextRank = getNextAscensionRankConfig(allRun);
  const eligibleRank = getEligibleAscensionRank(state);
  const willRankUp = eligibleRank > allRun.ascensionRank;
  const highestWave = getEffectiveHighestWave(state);
  const currentRankTitle =
    allRun.ascensionRank > 0
      ? ASCENSION_RANKS[allRun.ascensionRank - 1]?.title ?? `Rang ${allRun.ascensionRank}`
      : 'Moissonneur du Val';

  return (
    <section className="bg-gradient-to-br from-[#352966] via-[#2b2254] to-[#1e173d] border-2 border-[#7b6bd4] rounded-2xl p-3.5 text-[#f4f2ff] space-y-2.5 shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#b8c4ff]">
            <ArrowUpCircle className="w-3.5 h-3.5 text-[#ffe066]" />
            <span>
              Rang d’Ascension {allRun.ascensionRank} / {ASCENSION_RANKS.length}
            </span>
          </div>
          <div className="text-base font-black leading-tight mt-0.5 text-[#fff7d6]">
            {currentRankTitle}
          </div>
        </div>
        <span className="text-xs font-black tabular-nums bg-white/15 border border-[#b78bd4] text-[#f5e6ff] rounded-xl px-2.5 py-1">
          {formatNumber(allRun.ancestralSeeds)} Graines
        </span>
      </div>

      {/* Active permanent rank multipliers */}
      <div className="grid grid-cols-4 gap-1.5 text-center">
        <div className="bg-black/25 rounded-lg py-1 px-1">
          <div className="text-[9px] text-[#c7c2eb] font-bold">Faux</div>
          <div className="text-xs font-black text-[#ffe066] tabular-nums">
            +{Math.round(rankBonuses.powerBonus * 100)}%
          </div>
        </div>
        <div className="bg-black/25 rounded-lg py-1 px-1">
          <div className="text-[9px] text-[#c7c2eb] font-bold">Récolte</div>
          <div className="text-xs font-black text-[#a8f08f] tabular-nums">
            +{Math.round(rankBonuses.yieldBonus * 100)}%
          </div>
        </div>
        <div className="bg-black/25 rounded-lg py-1 px-1">
          <div className="text-[9px] text-[#c7c2eb] font-bold">Vitesse</div>
          <div className="text-xs font-black text-[#8ef0ff] tabular-nums">
            +{Math.round(rankBonuses.speedBonus * 100)}%
          </div>
        </div>
        <div className="bg-black/25 rounded-lg py-1 px-1">
          <div className="text-[9px] text-[#c7c2eb] font-bold">Saut +2</div>
          <div className="text-xs font-black text-[#e0b8ff] tabular-nums">
            +{Math.round(rankBonuses.bonusWaveSkip * 100)}%
          </div>
        </div>
      </div>

      {/* Next Rank objective */}
      {nextRank && (
        <div className="bg-black/25 border border-white/15 rounded-xl p-2 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className={willRankUp ? 'text-[#8ff578]' : 'text-[#d8d4f7]'}>
              {willRankUp
                ? `★ Rang ${eligibleRank} prêt (+Faux, Récolte & Vitesse)`
                : `Rang ${nextRank.rank} : atteindre la Vague ${nextRank.requiredWave}`}
            </span>
            <span className="tabular-nums text-[#ffe066]">
              {highestWave}/{nextRank.requiredWave}
            </span>
          </div>
          <ProgressBar
            percent={Math.round((highestWave / nextRank.requiredWave) * 100)}
            trackClassName="h-1.5 bg-black/40 rounded-full overflow-hidden"
            fillClassName={`h-full transition-all ${willRankUp ? 'bg-[#6ee354]' : 'bg-[#9478e8]'}`}
          />
        </div>
      )}
    </section>
  );
}
