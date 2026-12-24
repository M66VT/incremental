import { CheckCircle2, Coins, Lock, MapPin } from 'lucide-react';
import {
  BENCH_ORDER,
  BENCH_UPGRADES,
  CROPS,
  FIELD_ORDER,
  FIELDS,
  GOODS,
  PLOT_SIZE_TIERS,
  getWaveStats,
} from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { canAffordCosts } from '../../engine/simulation';
import type { BenchUpgradeId, CostItem, CropId, GameState, GoodId } from '../../engine/types';

interface FieldsTabProps {
  state: GameState;
  onGoToWave: (wave: number) => void;
  onSellCrop: (cropId: CropId, fraction: number) => void;
  onBuyBench: (id: BenchUpgradeId) => void;
}

function formatCostLabel(c: CostItem): string {
  if (c.kind === 'coins') return `${formatNumber(c.amount)} or`;
  if (c.kind === 'crop' && c.id) return `${formatNumber(c.amount)} ${CROPS[c.id as CropId].name}`;
  if (c.kind === 'good' && c.id) return `${formatNumber(c.amount)} ${GOODS[c.id as GoodId].name}`;
  return String(c.amount);
}

export function FieldsTab({
  state,
  onGoToWave,
  onSellCrop,
  onBuyBench,
}: FieldsTabProps) {
  const { currentRun, allRun } = state;
  const activeStats = getWaveStats(currentRun.currentWave);
  const activeCrop = CROPS[activeStats.cropId];
  const activeCropCount = currentRun.crops[activeCrop.id];

  const activeUpgrades = BENCH_ORDER.filter(
    (id) => currentRun.benchLevels[id] < BENCH_UPGRADES[id].maxLevel,
  );
  const completedUpgrades = BENCH_ORDER.filter(
    (id) => currentRun.benchLevels[id] >= BENCH_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-3 pb-3">
      {/* 1. Quick Zone Jump (unlocked naturally by reaching Wave 11 / Wave 21) */}
      <section aria-label="Zones de vagues">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034] mb-1.5">
          Accès rapide aux terroirs
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FIELD_ORDER.map((fieldId) => {
            const f = FIELDS[fieldId];
            const unlocked = currentRun.maxWaveUnlocked >= f.minWave;
            const selected = activeStats.fieldId === fieldId;
            const jumpTarget = Math.min(currentRun.maxWaveUnlocked, f.maxWave);
            return (
              <button
                key={fieldId}
                type="button"
                disabled={!unlocked}
                onClick={() => onGoToWave(jumpTarget)}
                className={`min-h-[44px] rounded-xl border-2 px-2 py-1.5 text-left transition ${
                  selected
                    ? 'bg-[#6c9a4b] border-[#3d5e27] text-white shadow-sm'
                    : unlocked
                      ? 'bg-[#fcf5e6] border-[#c9b088] text-[#3a2618] hover:bg-[#fffaf0]'
                      : 'bg-[#e6d7bd] border-[#cbb794] text-[#856e53] cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-extrabold truncate">
                  {unlocked ? (
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" />
                  )}
                  <span className="truncate">{f.name}</span>
                </div>
                <div className="text-[10px] opacity-85 truncate">
                  {unlocked ? `Vagues ${f.minWave}–${f.maxWave}` : `Palier ${f.minWave}`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Quick Sell bar (Vendre vs Transformer au Moulin) */}
      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[#3a2618] truncate">
            {activeCrop.name} : <span className="tabular-nums">{formatNumber(activeCropCount)}</span>
          </div>
          <div className="text-[11px] text-[#6e5034]">
            Vendre ({activeCrop.sellPrice} or/u) ou garder pour le Moulin
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={activeCropCount <= 0}
            onClick={() => onSellCrop(activeCrop.id, 0.5)}
            className="min-h-[38px] px-2.5 rounded-lg border-2 border-[#a87725] bg-[#f4c84b] text-[#3a2618] text-xs font-extrabold disabled:opacity-40 active:scale-95 transition"
          >
            50%
          </button>
          <button
            type="button"
            disabled={activeCropCount <= 0}
            onClick={() => onSellCrop(activeCrop.id, 1)}
            className="min-h-[38px] px-2.5 rounded-lg border-2 border-[#8c5918] bg-[#e09f3e] text-[#2b1a0c] text-xs font-extrabold flex items-center gap-1 disabled:opacity-40 active:scale-95 transition"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Tout</span>
          </button>
        </div>
      </section>

      {/* 3. Season Bench (Capped Current Run upgrades) */}
      <section aria-label="Établi de saison">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
            Établi de saison (Année {allRun.year})
          </span>
          <span className="text-[11px] font-bold text-[#7d6245] tabular-nums">
            {completedUpgrades.length}/{BENCH_ORDER.length} maxés
          </span>
        </div>

        <div className="space-y-2">
          {activeUpgrades.map((id) => {
            const cfg = BENCH_UPGRADES[id];
            const level = currentRun.benchLevels[id];
            const costs = cfg.costs[level];
            const affordable = canAffordCosts(currentRun, costs);

            return (
              <div
                key={id}
                className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-[#3a2618] truncate">
                      {cfg.name}
                    </span>
                    <span className="text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md bg-[#e8d7b7] text-[#5c422c]">
                      {level}/{cfg.maxLevel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6e5034] leading-snug mt-0.5">
                    {id === 'plot_size'
                      ? `Agrandit ta parcelle : ${PLOT_SIZE_TIERS[level]} → ${PLOT_SIZE_TIERS[level + 1]} cases cultivables`
                      : cfg.description}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {costs.map((c, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-bold tabular-nums bg-[#efe2c8] border border-[#d6c09a] text-[#4e3621] rounded px-1.5 py-0.5"
                      >
                        {formatCostLabel(c)}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyBench(id)}
                  className={`shrink-0 min-h-[44px] min-w-[78px] px-3 rounded-xl border-2 text-xs font-extrabold transition active:scale-95 ${
                    affordable
                      ? 'bg-[#5c9442] border-[#396127] text-white hover:bg-[#69a64d] shadow-sm'
                      : 'bg-[#e3d4b8] border-[#c4b08e] text-[#8c7558] cursor-not-allowed'
                  }`}
                >
                  Améliorer
                </button>
              </div>
            );
          })}
        </div>

        {/* Completed upgrades neatly collapsed */}
        {completedUpgrades.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {completedUpgrades.map((id) => (
              <span
                key={id}
                className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#dfebd4] border border-[#8fb870] text-[#355c22] rounded-lg px-2 py-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {BENCH_UPGRADES[id].name} MAX
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
