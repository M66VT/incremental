import { TreeDeciduous } from 'lucide-react';
import { formatNumber } from '../../../engine/format';
import {
  getAstralCritChance,
  getChainScytheChance,
  getCritChance,
  getGiantChance,
  getGoldenChance,
  getOfflineConfig,
  getScythePower,
} from '../../../engine/simulation';
import type { GameState } from '../../../engine/types';

interface MotherTreeStatsCardProps {
  state: GameState;
}

export function MotherTreeStatsCard({ state }: MotherTreeStatsCardProps) {
  const { allRun } = state;
  const offlineCfg = getOfflineConfig(allRun);
  const goldenPct = Math.round(getGoldenChance(state) * 100);
  const giantPct = Math.round(getGiantChance(state) * 100);
  const critPct = Math.round(getCritChance(state) * 100);
  const astralPct = Math.round(getAstralCritChance(state) * 100);
  const chainPct = Math.round(getChainScytheChance(state) * 100);
  const scythePower = getScythePower(state);

  const treeStageLabel =
    allRun.year >= 3 || allRun.sanctuary100Cleared
      ? 'Arbre-Lanterne céleste (Acte III)'
      : allRun.year >= 2
        ? 'Arbre d’automne doré (Acte II)'
        : 'Pommier du terroir (Acte I)';

  return (
    <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-3 space-y-1.5">
      <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3a2618]">
        <TreeDeciduous className="w-4 h-4 text-[#5c9442]" />
        <span>Arbre-Mère • {treeStageLabel}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
        <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
          <div className="text-[10px] font-bold text-[#7d6245]">Puissance Faux / Crit</div>
          <div className="font-black text-[#3a2618] tabular-nums">
            {formatNumber(scythePower)} • {critPct}%
          </div>
        </div>
        <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
          <div className="text-[10px] font-bold text-[#7d6245]">Grosses ×3 / Dorées ×4</div>
          <div className="font-black text-[#3a2618] tabular-nums">
            {giantPct}% / {goldenPct}%
          </div>
        </div>
        <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
          <div className="text-[10px] font-bold text-[#7d6245]">Chaîne / Astral ×5</div>
          <div className="font-black text-[#3a2618] tabular-nums">
            {chainPct}% / {astralPct}%
          </div>
        </div>
        <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
          <div className="text-[10px] font-bold text-[#7d6245]">Rendement hors-ligne</div>
          <div className="font-black text-[#3a2618] tabular-nums">
            {Math.round(offlineCfg.efficiency * 100)} % ({offlineCfg.maxSeconds / 3600}h)
          </div>
        </div>
      </div>
    </section>
  );
}
