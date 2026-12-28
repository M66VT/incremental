import { getGoldIconUrl, getUpgradeIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { UPGRADE_ORDER, UPGRADES } from '../engine/config';
import {
  getBaseHarvestYieldAtLevel,
  getBenchBulkQuote,
  getBladeTemperBonusPct,
  getGiantChanceAtLevel,
  getOrchardHarvestBonusPct,
  getScytheDamageAtLevel,
  getWaterPowerBonusPct,
  getWaterSplashRatioAtLevel,
  isBenchUpgradeUnlocked,
  isMarketUnlocked,
} from '../engine/simulation';
import type { BuyMode, GameState, UpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';
import { UpgradeRow } from './shared/UpgradeRow';

interface BenchScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: UpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onBuyUpgrade: (id: UpgradeId, mode: BuyMode) => void;
}

function formatStatDecimal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function getUpgradeTransition(
  id: UpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  switch (id) {
    case 'scythe_damage':
      return {
        cur: formatStatDecimal(getScytheDamageAtLevel(lvl)),
        next: targetLvl === null ? null : formatStatDecimal(getScytheDamageAtLevel(targetLvl)),
      };
    case 'water_power':
      return {
        cur: `+${getWaterPowerBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getWaterPowerBonusPct(targetLvl)}%`,
      };
    case 'harvest_yield':
      return {
        cur: `+${Math.round((getBaseHarvestYieldAtLevel(lvl) - 1) * 100)}%`,
        next:
          targetLvl === null
            ? null
            : `+${Math.round((getBaseHarvestYieldAtLevel(targetLvl) - 1) * 100)}%`,
      };
    case 'giant_chance': {
      const curPct = Number((getGiantChanceAtLevel(lvl) * 100).toFixed(2));
      const nextPct =
        targetLvl === null ? null : Number((getGiantChanceAtLevel(targetLvl) * 100).toFixed(2));
      return {
        cur: `${formatStatDecimal(curPct)}%`,
        next: nextPct === null ? null : `${formatStatDecimal(nextPct)}%`,
      };
    }
    case 'water_splash':
      return {
        cur: `${Math.round(getWaterSplashRatioAtLevel(lvl) * 100)}%`,
        next:
          targetLvl === null ? null : `${Math.round(getWaterSplashRatioAtLevel(targetLvl) * 100)}%`,
      };
    case 'blade_temper':
      return {
        cur: `+${getBladeTemperBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getBladeTemperBonusPct(targetLvl)}%`,
      };
    case 'orchard_harvest':
      return {
        cur: `+${getOrchardHarvestBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getOrchardHarvestBonusPct(targetLvl)}%`,
      };
  }
}

export function BenchScreen({
  state,
  buyMode,
  poppedId,
  onChangeBuyMode,
  onBuyUpgrade,
}: BenchScreenProps) {
  const hold = useHoldRepeat();
  const marketOpen = isMarketUnlocked(state);
  const goldIcon = getGoldIconUrl();
  const visibleIds = UPGRADE_ORDER.filter((id) => !UPGRADES[id].requiresMarket || marketOpen);
  const nextMilestone = visibleIds
    .map((id) => UPGRADES[id].minRunLevel)
    .find((lvl) => lvl > state.runLevel);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <div className="ui-card px-2.5 py-1.5 flex items-center justify-between gap-2">
        <div className="text-[11px] font-extrabold text-[var(--ui-text-main)] truncate tabular-nums">
          Niv.{state.runLevel}
          {nextMilestone !== undefined && (
            <span className="text-[#6332a8]"> · Palier Niv.{nextMilestone}</span>
          )}
        </div>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      <div className="space-y-2">
        {visibleIds.map((id) => {
          const cfg = UPGRADES[id];
          const unlocked = isBenchUpgradeUnlocked(state, id);
          const lvl = state.upgrades[id];
          const quote = getBenchBulkQuote(state, id, buyMode);
          const targetLvl = quote.maxed
            ? null
            : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
          const stat = getUpgradeTransition(id, lvl, targetLvl);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getUpgradeIconUrl(id)}
              costIconUrl={getSpriteDataUrl(quote.crop)}
              secondaryCost={quote.totalGoldCost}
              secondaryCostIconUrl={quote.totalGoldCost > 0 ? goldIcon : undefined}
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={stat.cur}
              nextStat={stat.next}
              cost={quote.totalCost}
              buyCount={quote.count}
              affordable={quote.canAfford}
              maxed={quote.maxed}
              lockedLevel={unlocked ? undefined : cfg.minRunLevel}
              popped={poppedId === id}
              variant="bench"
              onHoldStart={() => hold.start(() => onBuyUpgrade(id, buyMode))}
              onHoldStop={hold.stop}
              onKeyboardBuy={() => onBuyUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
