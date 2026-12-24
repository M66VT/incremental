import { BookOpen } from 'lucide-react';
import { ALMANAC_ORDER, ALMANAC_UPGRADES } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import type { AlmanacUpgradeId, GameState } from '../../engine/types';

interface AlmanacScreenProps {
  state: GameState;
  onBuyAlmanac: (id: AlmanacUpgradeId) => void;
}

export function AlmanacScreen({ state, onBuyAlmanac }: AlmanacScreenProps) {
  const { allRun } = state;

  return (
    <div className="space-y-3 pb-4">
      <div className="bg-[#f3e6fa] border-2 border-[#9e74b8] rounded-xl px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#472959]">
          <BookOpen className="w-4 h-4 text-[#7e4da6]" />
          <span>Graines Ancestrales disponibles</span>
        </div>
        <span className="text-sm font-black tabular-nums text-[#472959]">
          {formatNumber(allRun.ancestralSeeds)}
        </span>
      </div>

      <div className="space-y-2">
        {ALMANAC_ORDER.map((id) => {
          const cfg = ALMANAC_UPGRADES[id];
          const level = allRun.almanacLevels[id];
          const isMax = level >= cfg.maxLevel;
          const cost = isMax ? 0 : cfg.seedCosts[level];
          const affordable = !isMax && allRun.ancestralSeeds >= cost;

          return (
            <div
              key={id}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold text-[#3a2618]">{cfg.name}</span>
                  <span className="text-[11px] font-extrabold tabular-nums bg-[#efe2c8] text-[#5c422c] rounded px-1.5 py-0.5">
                    {level}/{cfg.maxLevel}
                  </span>
                </div>
                <p className="text-[11px] text-[#6e5034] mt-0.5 leading-snug">{cfg.description}</p>
              </div>

              {isMax ? (
                <span className="shrink-0 text-[11px] font-black text-[#355c22] bg-[#dfebd4] border border-[#8fb870] rounded-lg px-2.5 py-1.5">
                  MAX
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyAlmanac(id)}
                  className={`shrink-0 min-h-[44px] min-w-[74px] px-2.5 rounded-xl border-2 text-xs font-extrabold tabular-nums transition active:scale-95 ${
                    affordable
                      ? 'bg-[#7e4da6] border-[#4d2866] text-white shadow-sm'
                      : 'bg-[#e3d4b8] border-[#c4b08e] text-[#8c7558] cursor-not-allowed'
                  }`}
                >
                  {cost} Gr.
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
