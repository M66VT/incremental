import { Layers } from 'lucide-react';
import {
  CARD_DAMAGE_BONUSES,
  CARD_MILL_SPEED_BONUSES,
  CARD_TIER_NAMES,
  CARD_YIELD_BONUSES,
  CROP_ORDER,
  CROPS,
  GOOD_ORDER,
  GOODS,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { getResourceCardProgress } from '../../engine/simulation';
import type { GameState } from '../../engine/types';

interface HerbariumScreenProps {
  state: GameState;
}

const TIER_STYLES = [
  'bg-[#e8dcc4] border-[#c4b08e] text-[#7a6349]', // 0: Locked
  'bg-[#f5e4d2] border-[#b87333] text-[#6e3f16]', // 1: Bronze
  'bg-[#eef2f5] border-[#8b9aa8] text-[#3a4957]', // 2: Silver
  'bg-[#fff4cc] border-[#d49b2a] text-[#5c3c08]', // 3: Gold
  'bg-[#f1e5ff] border-[#8c52cc] text-[#451d73]', // 4: Astral
] as const;

export function HerbariumScreen({ state }: HerbariumScreenProps) {
  const { allRun } = state;

  const unlockedCount = [...CROP_ORDER, ...GOOD_ORDER].filter(
    (id) => getResourceCardProgress(allRun, id).tier > 0,
  ).length;

  return (
    <div className="space-y-4 pb-4">
      <div className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#3a2618]">
          <Layers className="w-4 h-4 text-[#7e4da6]" />
          <span>Herbier — Cartes de Maîtrise (Permanent)</span>
        </div>
        <span className="text-xs font-black tabular-nums text-[#5c422c]">
          {unlockedCount} / {CROP_ORDER.length + GOOD_ORDER.length}
        </span>
      </div>

      {/* Crop Cards (6 crops from Wheat to Starflower) */}
      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Cultures (Récolte &amp; Dégâts de Faux)
        </div>
        <div className="space-y-2">
          {CROP_ORDER.map((id) => {
            const crop = CROPS[id];
            const { count, tier, nextThreshold } = getResourceCardProgress(allRun, id);
            const pct = nextThreshold ? Math.min(1, count / nextThreshold) : 1;
            const yieldPct = Math.round(CARD_YIELD_BONUSES[tier] * 100);
            const dmgPct = Math.round(CARD_DAMAGE_BONUSES[tier] * 100);

            return (
              <div
                key={id}
                className={`border-2 rounded-xl p-2.5 space-y-1.5 ${TIER_STYLES[tier]}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-[#3a2618] shrink-0"
                      style={{ backgroundColor: crop.color }}
                    />
                    <span className="text-sm font-black">{crop.name}</span>
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-black/10">
                    {CARD_TIER_NAMES[tier]}
                  </span>
                </div>

                <div className="text-[11px] font-bold">
                  {tier > 0
                    ? `+${yieldPct}% réc. • +${dmgPct}% Faux`
                    : `${formatNumber(count)} / ${nextThreshold} → Bronze`}
                </div>

                <div className="h-2 bg-black/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-current opacity-70 transition-all"
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] font-bold tabular-nums opacity-85">
                  {formatNumber(count)}
                  {nextThreshold ? ` / ${formatNumber(nextThreshold)}` : ' MAX'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mill Good Cards (7 processed goods) */}
      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Produits du Moulin (Vitesse de recette)
        </div>
        <div className="grid grid-cols-2 gap-2">
          {GOOD_ORDER.map((id) => {
            const good = GOODS[id];
            const { count, tier, nextThreshold } = getResourceCardProgress(allRun, id);
            const pct = nextThreshold ? Math.min(1, count / nextThreshold) : 1;
            const speedPct = Math.round(CARD_MILL_SPEED_BONUSES[tier] * 100);

            return (
              <div
                key={id}
                className={`border-2 rounded-xl p-2.5 space-y-1 ${TIER_STYLES[tier]}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black truncate">{good.name}</span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-black/10 shrink-0">
                    {CARD_TIER_NAMES[tier]}
                  </span>
                </div>
                <div className="text-[10px] font-bold leading-tight">
                  {tier > 0 ? `+${speedPct} % vitesse` : `Moudre ${nextThreshold}`}
                </div>
                <div className="h-1.5 bg-black/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-current opacity-70"
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] font-bold tabular-nums opacity-80">
                  {formatNumber(count)}
                  {nextThreshold ? `/${formatNumber(nextThreshold)}` : ' MAX'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
