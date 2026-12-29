import { getGoldIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { CROP_ORDER, CROPS } from '../engine/config';
import { formatDecimal, formatNumber } from '../engine/format';
import {
  SCREEN_UNLOCK_BOSS,
  getCropSellPrice,
  getMarketSellValue,
  getTotalMarketSellValue,
  isCropRevealed,
  isMarketUnlocked,
} from '../engine/simulation';
import type { BossId, CropId, GameState } from '../engine/types';
import { LockedScreen } from './shared/LockedScreen';
import { Coins } from './shared/icons';

interface MarketScreenProps {
  state: GameState;
  onSellCrop: (crop: CropId, quantity: number) => void;
  onSellAll: () => void;
  onGoToBoss: (bossId: BossId) => void;
}

export function MarketScreen({
  state,
  onSellCrop,
  onSellAll,
  onGoToBoss,
}: MarketScreenProps) {
  const goldIcon = getGoldIconUrl();

  if (!isMarketUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Marché"
        iconUrl={getMenuIconUrl('market')}
        boss={SCREEN_UNLOCK_BOSS.market}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const totalSellValue = getTotalMarketSellValue(state);
  const visibleCrops = CROP_ORDER.filter((crop) => isCropRevealed(state, crop));

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <button
        type="button"
        disabled={totalSellValue <= 0}
        onClick={onSellAll}
        className={`ui-btn w-full min-h-[40px] text-xs flex items-center justify-center gap-1.5 ${
          totalSellValue > 0 ? 'ui-btn-amber' : 'ui-btn-muted'
        }`}
      >
        <Coins className="w-4 h-4" />
        <span className="tabular-nums">
          {totalSellValue > 0 ? `Tout vendre (+${formatNumber(totalSellValue)})` : 'Tout vendre'}
        </span>
      </button>

      <div className="space-y-2">
        {visibleCrops.map((crop) => {
          const cfg = CROPS[crop];
          const stock = state.crops[crop];
          const unitPrice = getCropSellPrice(state, crop);
          const q25 = Math.max(1, Math.floor(stock * 0.25));
          const q50 = Math.max(1, Math.floor(stock * 0.5));
          const hasStock = stock > 0;

          return (
            <div key={crop} className={`ui-card p-2.5 space-y-2 ${hasStock ? 'is-afford' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="ui-well w-9 h-9 shrink-0 flex items-center justify-center">
                    <img
                      src={getSpriteDataUrl(crop)}
                      alt=""
                      aria-hidden="true"
                      className="w-6 h-6 pixelated"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[var(--ui-text-main)] truncate">
                      {cfg.name}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[var(--ui-text-sub)] tabular-nums">
                      <span>1 = {formatDecimal(unitPrice)}</span>
                      <img
                        src={goldIcon}
                        alt=""
                        aria-hidden="true"
                        className="w-3 h-3 pixelated"
                      />
                    </div>
                  </div>
                </div>

                <div className="text-right tabular-nums shrink-0">
                  <div className="text-xs font-black text-[var(--ui-text-main)]">
                    {formatNumber(stock)}
                  </div>
                  <div className="text-[10px] font-bold text-[#8a5209]">
                    = {formatNumber(getMarketSellValue(state, crop, stock))} Or
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={!hasStock}
                  onClick={() => onSellCrop(crop, q25)}
                  className={`ui-btn h-9 px-1.5 text-[10.5px] flex flex-col items-center justify-center leading-tight ${
                    hasStock ? 'ui-btn-wood' : 'ui-btn-muted'
                  }`}
                >
                  <span>25 %</span>
                  {hasStock && (
                    <span className="text-[9px] text-[#ffe680] tabular-nums">
                      +{formatNumber(getMarketSellValue(state, crop, q25))}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!hasStock}
                  onClick={() => onSellCrop(crop, q50)}
                  className={`ui-btn h-9 px-1.5 text-[10.5px] flex flex-col items-center justify-center leading-tight ${
                    hasStock ? 'ui-btn-wood' : 'ui-btn-muted'
                  }`}
                >
                  <span>50 %</span>
                  {hasStock && (
                    <span className="text-[9px] text-[#ffe680] tabular-nums">
                      +{formatNumber(getMarketSellValue(state, crop, q50))}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!hasStock}
                  onClick={() => onSellCrop(crop, stock)}
                  className={`ui-btn h-9 px-1.5 text-[10.5px] flex flex-col items-center justify-center leading-tight ${
                    hasStock ? 'ui-btn-amber' : 'ui-btn-muted'
                  }`}
                >
                  <span>Tout</span>
                  {hasStock && (
                    <span className="text-[9px] tabular-nums">
                      +{formatNumber(getMarketSellValue(state, crop, stock))}
                    </span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
