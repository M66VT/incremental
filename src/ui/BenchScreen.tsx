import { getGoldIconUrl, getUpgradeIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { BUTTERFLY_BASE_CHANCE, UPGRADE_ORDER, UPGRADES } from '../engine/config';
import { formatDecimal } from '../engine/format';
import {
  getAppleCritChanceAtLevel,
  getAppleCritDamageAtLevel,
  getAppleXpBonusPct,
  getBaseHarvestYieldAtLevel,
  getBenchBulkQuote,
  getAppleButterflyChanceAtLevel,
  getBenchButterflyChanceAtLevel,
  getBladeTemperBonusPct,
  getComboWindowBonusPct,
  getDampSoilBonusPct,
  getSaleGoldBonusPct,
  getGiantChanceAtLevel,
  getOrchardHarvestBonusPct,
  getRelentlessMaxBonusAtLevel,
  getScytheDamageAtLevel,
  getWaterPowerBonusPct,
  getWaterSplashRatioAtLevel,
  getWideCutChanceAtLevel,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
} from '../engine/simulation';
import type { BuyMode, GameState, UpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { PlaceScene } from './shared/PlaceScene';
import { UpgradeRow } from './shared/UpgradeRow';

interface BenchScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<UpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onBuyUpgrade: (id: UpgradeId, mode: BuyMode) => boolean;
}

function formatStatDecimal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function getUpgradeTransition(
  id: UpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  const transition = (format: (level: number) => string) => ({
    cur: format(lvl),
    next: targetLvl === null ? null : format(targetLvl),
  });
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
    case 'butterfly_chance': {
      const pct = (level: number) =>
        `${formatDecimal((BUTTERFLY_BASE_CHANCE + getBenchButterflyChanceAtLevel(level)) * 100)}%`;
      return { cur: pct(lvl), next: targetLvl === null ? null : pct(targetLvl) };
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
    case 'apple_xp':
      return transition((level) => `+${getAppleXpBonusPct(level)}%`);
    case 'apple_butterfly':
      return transition((level) => `+${formatDecimal(getAppleButterflyChanceAtLevel(level) * 100)}%`);
    case 'apple_crit':
      return transition(
        (level) =>
          `+${formatDecimal(getAppleCritChanceAtLevel(level) * 100)}% / +${formatDecimal(getAppleCritDamageAtLevel(level) * 100)}%`,
      );
    case 'relentless':
      return transition((level) => `+${formatDecimal(getRelentlessMaxBonusAtLevel(level) * 100)}%`);
    case 'wide_cut':
      return transition((level) => `${formatDecimal(getWideCutChanceAtLevel(level) * 100)}%`);
    case 'combo_window':
      return transition((level) => `+${getComboWindowBonusPct(level)}%`);
    case 'sale_gold':
      return transition((level) => `+${getSaleGoldBonusPct(level)}%`);
    case 'damp_soil':
      return transition((level) => `+${getDampSoilBonusPct(level)}%`);
  }
}

export function BenchScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onBuyUpgrade,
}: BenchScreenProps) {
  const goldIcon = getGoldIconUrl();
  const visibleIds = UPGRADE_ORDER.filter((id) => isBenchUpgradeRevealed(state, id));
  const nextMilestone = visibleIds
    .map((id) => UPGRADES[id].minRunLevel)
    .find((lvl) => lvl > state.runLevel);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="bench"
        activity={0}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="ui-toolbar flex items-center justify-between gap-2">
        <div className="text-[11px] font-extrabold truncate tabular-nums">
          Niv.{state.runLevel}
          {nextMilestone !== undefined && (
            <span className="opacity-80"> · Palier Niv.{nextMilestone}</span>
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
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={stat.cur}
              nextStat={stat.next}
              costs={[
                { iconUrl: getSpriteDataUrl(quote.crop), amount: quote.totalCost },
                ...(quote.totalGoldCost > 0
                  ? [{ iconUrl: goldIcon, amount: quote.totalGoldCost }]
                  : []),
              ]}
              buyCount={quote.count}
              affordable={quote.canAfford}
              costProgress={Math.min(
                state.crops[quote.crop] / Math.max(1, quote.totalCost),
                quote.totalGoldCost > 0 ? state.gold / quote.totalGoldCost : 1,
              )}
              maxed={quote.maxed}
              lockedLevel={unlocked ? undefined : cfg.minRunLevel}
              popSeq={getPopSeq(popped, id)}
              onBuy={() => onBuyUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
