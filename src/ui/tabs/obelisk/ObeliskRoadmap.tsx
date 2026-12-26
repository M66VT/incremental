import { CheckCircle2, Flame, Lock } from 'lucide-react';
import { OBELISK_TIERS } from '../../../engine/config';
import { formatDecimal, formatNumber } from '../../../engine/format';
import { SectionDivider } from '../../shared/SectionDivider';

interface ObeliskRoadmapProps {
  obeliskLevel: number;
}

export function ObeliskRoadmap({ obeliskLevel }: ObeliskRoadmapProps) {
  return (
    <section className="space-y-1.5">
      <SectionDivider
        className=""
        lineClassName="bg-white/15"
        labelClassName="text-[10px] font-black uppercase tracking-wider text-[#d4cde0]"
      >
        Paliers Technologiques (1–10)
      </SectionDivider>

      <div className="space-y-1">
        {OBELISK_TIERS.map((tier) => {
          const defeated = obeliskLevel >= tier.level;
          const isNext = obeliskLevel + 1 === tier.level;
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
  );
}
