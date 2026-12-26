import { Crown, Lock } from 'lucide-react';
import { COMPANION_ORDER, COMPANIONS } from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import { getCompanionXpRequired, isCompanionUnlocked } from '../../../engine/simulation';
import type { AllRunState } from '../../../engine/types';
import { ProgressBar } from '../../shared/ProgressBar';

interface CompanionsSectionProps {
  allRun: AllRunState;
}

export function CompanionsSection({ allRun }: CompanionsSectionProps) {
  return (
    <section className="space-y-2">
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
        Compagnons permanents
      </div>
      {COMPANION_ORDER.map((id) => {
        const cfg = COMPANIONS[id];
        const compUnlocked = isCompanionUnlocked(allRun, id);
        const comp = allRun.companions[id];
        const req = getCompanionXpRequired(comp.level);
        const pct = Math.min(1, comp.xp / req);

        if (!compUnlocked) {
          return (
            <div
              key={id}
              className="bg-[#e6d7bd] border-2 border-[#cbb794] rounded-xl p-2.5 flex items-center gap-2 text-xs text-[#7a6349]"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <div>
                <span className="font-extrabold">{cfg.name}</span> — {cfg.unlockHint}
              </div>
            </div>
          );
        }

        return (
          <div
            key={id}
            className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-1"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3a2618]">
                <Crown className="w-4 h-4 text-[#d99626]" />
                <span>{cfg.name}</span>
              </div>
              <span className="text-xs font-black text-[#5c9442] tabular-nums">
                Niv. {comp.level}
              </span>
            </div>
            <div className="text-[11px] font-bold text-[#4e341e]">{cfg.bonusPerLevelLabel}</div>
            <ProgressBar
              percent={Math.round(pct * 100)}
              trackClassName="h-1.5 bg-[#e5d4b3] rounded-full overflow-hidden"
              fillClassName="h-full bg-[#d99626] transition-all"
            />
            <div className="text-[10px] text-[#7d6245] tabular-nums">
              XP : {formatNumber(comp.xp)} / {formatNumber(req)}
            </div>
          </div>
        );
      })}
    </section>
  );
}
