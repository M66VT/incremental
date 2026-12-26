import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { CROP_ORDER, CROPS, GOOD_ORDER, GOODS } from '../../../engine/config';
import { formatDuration, formatNumber } from '../../../engine/format';
import {
  getEffectiveSellPrice,
  getResourceAmount,
  isFairCompleted,
} from '../../../engine/simulation';
import type { GameState, ResourceId } from '../../../engine/types';
import { getResourceMeta } from '../../shared/resourceMeta';

interface MarketSellViewProps {
  state: GameState;
  onSellResource: (id: ResourceId, fraction: number) => void;
}

export function MarketSellView({ state, onSellResource }: MarketSellViewProps) {
  const [sellMode, setSellMode] = useState<'crops' | 'goods'>('crops');
  const { currentRun, allRun } = state;
  const { market } = currentRun;

  const visibleCrops = CROP_ORDER.filter(
    (id) =>
      id === 'wheat' ||
      currentRun.crops[id] > 0 ||
      currentRun.maxWaveUnlocked >= CROPS[id].unlockWave,
  );
  const visibleGoods = GOOD_ORDER.filter(
    (id) => currentRun.goods[id] > 0 || isFairCompleted(allRun, GOODS[id].requiresFair),
  );

  const boostedCropMeta = CROPS[market.boostedCrop];
  const boostedGoodMeta = GOODS[market.boostedGood];

  return (
    <div className="space-y-1.5">
      {/* Compact Boosted Rates Banner */}
      <div className="bg-[#422314]/95 border-2 border-[#d98c24] rounded-lg px-2 py-1.5 flex items-center justify-between gap-2 text-[10px] font-bold text-[#ffeacc]">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <TrendingUp className="w-3.5 h-3.5 text-[#ffd24d] shrink-0" />
          <span className="truncate">
            {boostedCropMeta.name.split(' ')[0]}{' '}
            <strong className="text-[#ffe066]">×{market.boostedCropMult.toFixed(1)}</strong>
            {' • '}
            {boostedGoodMeta.name.split(' ')[0]}{' '}
            <strong className="text-[#ffe066]">×{market.boostedGoodMult.toFixed(1)}</strong>
          </span>
        </div>
        <span className="shrink-0 tabular-nums bg-black/35 px-1.5 py-0.5 rounded text-[#f2cfa0]">
          {formatDuration(market.refreshTimer)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setSellMode('crops')}
          className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
            sellMode === 'crops'
              ? 'bg-[#b84c2b] border-[#ffae99] text-white'
              : 'bg-[#2b1812]/90 border-[#573226] text-[#d4b6ad]'
          }`}
        >
          Cultures
        </button>
        <button
          type="button"
          onClick={() => setSellMode('goods')}
          className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
            sellMode === 'goods'
              ? 'bg-[#b84c2b] border-[#ffae99] text-white'
              : 'bg-[#2b1812]/90 border-[#573226] text-[#d4b6ad]'
          }`}
        >
          Produits Moulin
        </button>
      </div>

      {(sellMode === 'crops' ? visibleCrops : visibleGoods).map((id) => {
        const meta = getResourceMeta(id);
        const count = getResourceAmount(currentRun, id);
        const pricing = getEffectiveSellPrice(state, id);
        return (
          <div
            key={id}
            className={`rounded-lg border-2 p-1 flex items-center gap-1.5 ${
              pricing.isBoosted
                ? 'bg-[#6e4614]/95 border-[#ffd24d]'
                : 'bg-[#47251b]/92 border-[#24100b]'
            }`}
          >
            <div className="flex-1 min-w-0 bg-[#140c0a]/92 border border-black/60 rounded px-2 py-1 space-y-0.5">
              <div className="flex items-center justify-between gap-1.5 leading-none">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#fff4eb] truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="truncate">{meta.name}</span>
                  {pricing.isBoosted && (
                    <span className="text-[9px] font-black bg-[#ffd24d] text-[#2b1703] px-1 rounded">
                      ×{pricing.multiplier.toFixed(1)}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-[11px] font-black tabular-nums text-[#ffe6b3]">
                  {formatNumber(count)}
                </span>
              </div>

              <div className="text-[10px] font-bold text-[#b89a8f] tabular-nums leading-none">
                {formatNumber(pricing.price)} or/u • total {formatNumber(count * pricing.price)}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={count <= 0}
                onClick={() => onSellResource(id, 0.5)}
                className="h-[38px] px-2 rounded-md border-2 border-b-[3px] border-[#6b460c] bg-[#f4c84b] text-[#2b1a0c] text-[10px] font-black disabled:opacity-35 active:scale-95 transition"
              >
                50%
              </button>
              <button
                type="button"
                disabled={count <= 0}
                onClick={() => onSellResource(id, 1)}
                className="h-[38px] px-2.5 rounded-md border-2 border-b-[3px] border-[#593308] bg-[#e09f3e] text-[#2b1a0c] text-[10px] font-black disabled:opacity-35 active:scale-95 transition"
              >
                Tout
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
