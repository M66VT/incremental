import { CheckCircle2, Coins, Lock, ScrollText, Swords } from 'lucide-react';
import { getActiveItemIconUrl, getGoldIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { ACTIVE_ITEMS, CROP_ORDER, CROPS } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  canFulfillMarketContract,
  getActiveBossId,
  getCropSellPrice,
  getItemStock,
  getMarketSellValue,
  getTotalMarketSellValue,
  isBossUnlocked,
  isMarketUnlocked,
} from '../engine/simulation';
import type { BossId, CropId, GameState } from '../engine/types';

interface MarketScreenProps {
  state: GameState;
  onFulfillContract: (contractId: number) => void;
  onSellCrop: (crop: CropId, quantity: number) => void;
  onSellAll: () => void;
  onGoToBoss: (bossId: BossId) => void;
}

export function MarketScreen({
  state,
  onFulfillContract,
  onSellCrop,
  onSellAll,
  onGoToBoss,
}: MarketScreenProps) {
  const goldIcon = getGoldIconUrl();
  const unlocked = isMarketUnlocked(state);

  if (!unlocked) {
    const crowUnlocked = isBossUnlocked(state, 'golden_crow');
    const nextBoss = crowUnlocked ? 'golden_crow' : getActiveBossId(state);
    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={goldIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Marché</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#9c5a08]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #4 · Corbeau Doré</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToBoss(nextBoss)}
            className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter</span>
          </button>
        </div>
      </div>
    );
  }

  const totalSellValue = getTotalMarketSellValue(state);
  const visibleCrops = CROP_ORDER.filter(
    (crop) =>
      crop === 'wheat' ||
      state.crops[crop] > 0 ||
      state.totalCrops[crop] > 0 ||
      state.maxWaveUnlocked >= 8,
  );

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      {/* Gold Reserve Summary Bar */}
      <div className="ui-card px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="ui-well w-9 h-9 flex items-center justify-center shrink-0">
            <img src={goldIcon} alt="" aria-hidden="true" className="w-6 h-6 pixelated" />
          </div>
          <div>
            <div className="text-[9.5px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
              Bourse d’Or
            </div>
            <div className="text-base font-black tabular-nums text-[#8a5209] leading-none mt-0.5">
              {formatNumber(state.gold)}
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[9.5px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
            Contrats remplis
          </div>
          <div className="text-xs font-black tabular-nums text-[var(--ui-text-main)] leading-none mt-0.5">
            {formatNumber(state.contractsCompletedTotal)}
          </div>
        </div>
      </div>

      {/* Village Contracts (2 active slots: 50% Gold value + 1 Tier 1 Item) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--ui-text-main)]">
            <ScrollText className="w-3.5 h-3.5 text-[#8a5209]" />
            <span>Contrats</span>
          </div>
          <span className="text-[10px] font-bold text-[var(--ui-text-sub)]">
            50 % Or + 1 objet
          </span>
        </div>

        <div className="space-y-2">
          {state.marketContracts.map((contract) => {
            const cropCfg = CROPS[contract.crop];
            const itemCfg = ACTIVE_ITEMS[contract.rewardItem];
            const have = Math.floor(state.crops[contract.crop]);
            const canFulfill = canFulfillMarketContract(state, contract.id);
            const pct = Math.min(100, Math.round((have / Math.max(1, contract.quantity)) * 100));
            const currentItemStock = getItemStock(state, contract.rewardItem);

            return (
              <div
                key={contract.id}
                className={`ui-card p-2.5 space-y-2 ${canFulfill ? 'is-afford' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  {/* Requirement */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="ui-well w-9 h-9 shrink-0 flex items-center justify-center">
                      <img
                        src={getSpriteDataUrl(contract.crop)}
                        alt=""
                        aria-hidden="true"
                        className="w-6 h-6 pixelated"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">
                        Livrer {cropCfg.shortName}
                      </div>
                      <div className="text-xs font-black tabular-nums text-[var(--ui-text-main)]">
                        <span className={canFulfill ? 'text-[var(--ui-text-gain)]' : ''}>
                          {formatNumber(Math.min(have, contract.quantity))}
                        </span>
                        <span className="text-[var(--ui-text-sub)]">
                          /{formatNumber(contract.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Reward Preview: +1 Item + 50% Gold */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] font-black text-[#5c2c9e] leading-tight">
                        +1 {itemCfg.name}
                      </div>
                      <div className="inline-flex items-center justify-end gap-1 text-[10px] font-extrabold text-[#8a5209] tabular-nums">
                        <span>+{formatNumber(contract.goldReward)}</span>
                        <img
                          src={goldIcon}
                          alt=""
                          aria-hidden="true"
                          className="w-3 h-3 pixelated"
                        />
                        <span className="text-[9px] text-[var(--ui-text-sub)]">
                          (×{currentItemStock})
                        </span>
                      </div>
                    </div>
                    <div className="ui-well w-9 h-9 shrink-0 flex items-center justify-center">
                      <img
                        src={getActiveItemIconUrl(contract.rewardItem)}
                        alt=""
                        aria-hidden="true"
                        className="w-6 h-6 pixelated"
                      />
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-[4px] w-full rounded-[2px] bg-[#24160d]/15 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      canFulfill ? 'bg-[#3c8525]' : 'bg-[#c97a12]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <button
                  type="button"
                  disabled={!canFulfill}
                  onClick={() => onFulfillContract(contract.id)}
                  className={`ui-btn w-full min-h-[38px] text-xs flex items-center justify-center gap-1.5 ${
                    canFulfill ? 'ui-btn-buy' : 'ui-btn-muted'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="tabular-nums">
                    {canFulfill
                      ? 'Livrer'
                      : `${formatNumber(have)}/${formatNumber(contract.quantity)}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct Sale (100% Gold value) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--ui-text-main)]">
            <Coins className="w-3.5 h-3.5 text-[#8a5209]" />
            <span>Vente directe</span>
          </div>
          <span className="text-[10px] font-bold text-[var(--ui-text-sub)]">100 % Or</span>
        </div>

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
            const unitPrice = getCropSellPrice(crop);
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
                        <span>1 = {formatNumber(unitPrice)}</span>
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
                      = {formatNumber(getMarketSellValue(crop, stock))} Or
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
                        +{formatNumber(getMarketSellValue(crop, q25))}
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
                        +{formatNumber(getMarketSellValue(crop, q50))}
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
                        +{formatNumber(getMarketSellValue(crop, stock))}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
