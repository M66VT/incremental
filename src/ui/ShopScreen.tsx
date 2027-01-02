import { getMenuIconUrl, getPearlIconUrl, getShopUpgradeIconUrl } from '../canvas/menuIcons';
import { SHOP_UPGRADE_ORDER, SHOP_UPGRADES } from '../engine/config';
import { formatCountdown, formatNumber, formatPercent } from '../engine/format';
import {
  SCREEN_UNLOCK_BOSS,
  getClaimablePearls,
  getMaxPearlChargesAtLevel,
  getPearlSecondsUntilNext,
  getShopBulkQuote,
  getShopDamageBonusPct,
  getShopGoldBonusPct,
  getShopTalentChanceAtLevel,
  getShopWaterBonusPct,
  isShopUnlocked,
  isShopUpgradeUnlocked,
} from '../engine/simulation';
import type { BossId, BuyMode, GameState, ShopUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { LockedScreen } from './shared/LockedScreen';
import { PlaceScene } from './shared/PlaceScene';
import { UpgradeRow } from './shared/UpgradeRow';
import { Timer } from './shared/icons';

interface ShopScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<ShopUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onClaimPearls: () => void;
  onBuyShopUpgrade: (id: ShopUpgradeId, mode: BuyMode) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

function formatShopStat(id: ShopUpgradeId, level: number): string {
  switch (id) {
    case 'shop_damage':
      return `+${getShopDamageBonusPct(level)}%`;
    case 'shop_water':
      return `+${getShopWaterBonusPct(level)}%`;
    case 'shop_gold':
      return `+${getShopGoldBonusPct(level)}%`;
    case 'shop_capacity':
      return `×${getMaxPearlChargesAtLevel(level)}`;
    case 'shop_talent':
      return formatPercent(getShopTalentChanceAtLevel(level));
  }
}

export function ShopScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onClaimPearls,
  onBuyShopUpgrade,
  onGoToBoss,
}: ShopScreenProps) {
  const pearlIcon = getPearlIconUrl();
  const claimable = getClaimablePearls(state);

  if (!isShopUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Boutique"
        iconUrl={getMenuIconUrl('shop')}
        boss={SCREEN_UNLOCK_BOSS.shop}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="shop"
        activity={state.pearlCharges}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="ui-toolbar flex items-center justify-between gap-2">
        {claimable > 0 ? (
          <button
            type="button"
            onClick={onClaimPearls}
            className="ui-btn ui-btn-pearl h-9 px-3 inline-flex items-center gap-1.5 text-[11px]"
          >
            <img src={pearlIcon} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
            <span>Récolter +{formatNumber(claimable)}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black tabular-nums">
            <Timer className="w-3.5 h-3.5" aria-label="Prochaine Perle" />
            {formatCountdown(getPearlSecondsUntilNext(state))}
          </span>
        )}
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      <div className="space-y-2">
        {SHOP_UPGRADE_ORDER.filter((id) => isShopUpgradeUnlocked(state, id)).map((id) => {
          const cfg = SHOP_UPGRADES[id];
          const lvl = state.shopUpgrades[id];
          const quote = getShopBulkQuote(state, id, buyMode);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getShopUpgradeIconUrl(id)}
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={formatShopStat(id, lvl)}
              nextStat={quote.maxed ? null : formatShopStat(id, lvl + quote.count)}
              costs={[{ iconUrl: pearlIcon, amount: quote.totalCost }]}
              buyCount={quote.count}
              affordable={quote.canAfford}
              costProgress={state.pearls / Math.max(1, quote.totalCost)}
              maxed={quote.maxed}
              popSeq={getPopSeq(popped, id)}
              onBuy={() => onBuyShopUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
