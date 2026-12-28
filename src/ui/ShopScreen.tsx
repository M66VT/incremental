import { Lock, Swords } from 'lucide-react';
import { getPearlIconUrl, getShopUpgradeIconUrl } from '../canvas/menuIcons';
import { SHOP_UPGRADE_ORDER, SHOP_UPGRADES } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getMaxPearlChargesAtLevel,
  getShopBulkQuote,
  getShopDamageBonusPct,
  getShopWaterBonusPct,
  isShopUnlocked,
  isShopUpgradeUnlocked,
} from '../engine/simulation';
import type { BuyMode, GameState, ShopUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';
import { UpgradeRow } from './shared/UpgradeRow';

interface ShopScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: ShopUpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onBuyShopUpgrade: (id: ShopUpgradeId, mode: BuyMode) => void;
  onGoToBoss: () => void;
}

function getShopTransition(
  id: ShopUpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  switch (id) {
    case 'shop_damage':
      return {
        cur: `+${getShopDamageBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getShopDamageBonusPct(targetLvl)}%`,
      };
    case 'shop_water':
      return {
        cur: `+${getShopWaterBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getShopWaterBonusPct(targetLvl)}%`,
      };
    case 'shop_capacity':
      return {
        cur: `×${getMaxPearlChargesAtLevel(lvl)}`,
        next: targetLvl === null ? null : `×${getMaxPearlChargesAtLevel(targetLvl)}`,
      };
  }
}

export function ShopScreen({
  state,
  buyMode,
  poppedId,
  onChangeBuyMode,
  onBuyShopUpgrade,
  onGoToBoss,
}: ShopScreenProps) {
  const hold = useHoldRepeat();
  const pearlIcon = getPearlIconUrl();
  const unlocked = isShopUnlocked(state);

  if (!unlocked) {
    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={pearlIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Boutique</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#c97412]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #1 · Marmotte d’Ambre</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToBoss}
            className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <div className="ui-card px-2.5 py-1.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#0f6885] tabular-nums">
          <img src={pearlIcon} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
          <span>{formatNumber(state.pearls)}</span>
          <span className="text-[10px] font-bold text-[var(--ui-text-sub)]">Perles</span>
        </div>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      <div className="space-y-2">
        {SHOP_UPGRADE_ORDER.filter((id) => isShopUpgradeUnlocked(state, id)).map((id) => {
          const cfg = SHOP_UPGRADES[id];
          const lvl = state.shopUpgrades[id];
          const quote = getShopBulkQuote(state, id, buyMode);
          const targetLvl = quote.maxed
            ? null
            : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
          const stat = getShopTransition(id, lvl, targetLvl);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getShopUpgradeIconUrl(id)}
              costIconUrl={pearlIcon}
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={stat.cur}
              nextStat={stat.next}
              cost={quote.totalCost}
              buyCount={quote.count}
              affordable={quote.canAfford}
              maxed={quote.maxed}
              popped={poppedId === id}
              variant="shop"
              onHoldStart={() => hold.start(() => onBuyShopUpgrade(id, buyMode))}
              onHoldStop={hold.stop}
              onKeyboardBuy={() => onBuyShopUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
