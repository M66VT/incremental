import { ClipboardList, Coins } from 'lucide-react';
import { CROPS } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import { getSeasonXpRequired } from '../../engine/simulation';
import type { CropId, GameState } from '../../engine/types';

interface MarketTabProps {
  state: GameState;
  onSellCrop: (cropId: CropId, fraction: number) => void;
  onClaimOrder: (orderId: string) => void;
}

const CROP_ORDER: CropId[] = ['wheat', 'apple', 'berry'];

export function MarketTab({
  state,
  onSellCrop,
  onClaimOrder,
}: MarketTabProps) {
  const { currentRun } = state;
  const xpReq = getSeasonXpRequired(currentRun.seasonLevel);
  const xpPct = Math.min(1, currentRun.seasonXp / xpReq);

  const visibleCrops = CROP_ORDER.filter(
    (id) =>
      id === 'wheat' ||
      currentRun.crops[id] > 0 ||
      (id === 'apple' && currentRun.maxWaveUnlocked >= 11) ||
      (id === 'berry' && currentRun.maxWaveUnlocked >= 21),
  );

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Sell Harvests for Coins */}
      <section aria-label="Vendre des récoltes" className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Vendre tes récoltes
        </div>
        {visibleCrops.map((cropId) => {
          const crop = CROPS[cropId];
          const count = currentRun.crops[cropId];
          return (
            <div
              key={cropId}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3a2618]">
                  <span
                    className="w-3 h-3 rounded-sm border border-[#3a2618] shrink-0"
                    style={{ backgroundColor: crop.color }}
                  />
                  <span className="truncate">{crop.name}</span>
                  <span className="text-xs font-black tabular-nums text-[#5c422c]">
                    ({formatNumber(count)})
                  </span>
                </div>
                <div className="text-[11px] text-[#6e5034]">
                  {crop.sellPrice} or l’unité • total : {formatNumber(count * crop.sellPrice)} or
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={count <= 0}
                  onClick={() => onSellCrop(cropId, 0.5)}
                  className="min-h-[40px] px-2.5 rounded-xl border-2 border-[#a87725] bg-[#f4c84b] text-[#3a2618] text-xs font-extrabold disabled:opacity-40 active:scale-95 transition"
                >
                  50%
                </button>
                <button
                  type="button"
                  disabled={count <= 0}
                  onClick={() => onSellCrop(cropId, 1)}
                  className="min-h-[40px] px-2.5 rounded-xl border-2 border-[#8c5918] bg-[#e09f3e] text-[#2b1a0c] text-xs font-extrabold flex items-center gap-1 disabled:opacity-40 active:scale-95 transition"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Tout</span>
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* 2. Season Level & Market Orders */}
      <section aria-label="Commandes de saison" className="space-y-2">
        <div className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#3a2618]">
            <span>Niveau de Saison {currentRun.seasonLevel}</span>
            <span className="text-[#5c9442] tabular-nums">
              +{(currentRun.seasonLevel - 1) * 5} % récolte
            </span>
          </div>
          <div className="h-2 bg-[#e5d4b3] rounded-full overflow-hidden border border-[#bfa57a] mt-1">
            <div
              className="h-full bg-[#6c9a4b] transition-all"
              style={{ width: `${Math.round(xpPct * 100)}%` }}
            />
          </div>
          <div className="text-[10px] text-[#7d6245] mt-1 tabular-nums">
            XP Saison : {formatNumber(currentRun.seasonXp)} / {formatNumber(xpReq)} (booste aussi tes Graines Ancestrales)
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Commandes de la saison</span>
        </div>

        {currentRun.orders.map((order) => {
          const done = order.progress >= order.goal;
          const pct = Math.min(1, order.progress / order.goal);

          return (
            <div
              key={order.id}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-[#3a2618]">{order.title}</div>
                <div className="h-2 bg-[#e5d4b3] rounded-full overflow-hidden border border-[#bfa57a] mt-1">
                  <div
                    className={`h-full transition-all ${done ? 'bg-[#5c9442]' : 'bg-[#d98a36]'}`}
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold text-[#6e5034] mt-1 tabular-nums">
                  <span>
                    {formatNumber(order.progress)} / {formatNumber(order.goal)}
                  </span>
                  <span>
                    +{order.rewardXp} XP • +{formatNumber(order.rewardCoins)} or
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!done}
                onClick={() => onClaimOrder(order.id)}
                className={`shrink-0 min-h-[42px] px-3 rounded-xl border-2 text-xs font-extrabold transition active:scale-95 ${
                  done
                    ? 'bg-[#5c9442] border-[#396127] text-white shadow-sm'
                    : 'bg-[#e3d4b8] border-[#c4b08e] text-[#8c7558] cursor-not-allowed'
                }`}
              >
                Réclamer
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
