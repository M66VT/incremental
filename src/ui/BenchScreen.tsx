import { getGoldIconUrl, getUpgradeIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  BUTTERFLY_BASE_CHANCE,
  CROP_ORDER,
  CROPS,
  UPGRADE_ORDER,
  UPGRADES,
} from '../engine/config';
import { formatDecimal } from '../engine/format';
import {
  getAppleButterflyChanceAtLevel,
  getBenchBeeBonusPct,
  getAppleCritChanceAtLevel,
  getAppleCritDamageAtLevel,
  getAppleXpBonusPct,
  getBaseHarvestYieldAtLevel,
  getBenchBulkQuote,
  getBenchButterflyChanceAtLevel,
  getBladeTemperBonusPct,
  getComboWindowBonusPct,
  getDampSoilBonusPct,
  getGiantChanceAtLevel,
  getOrchardHarvestBonusPct,
  getRelentlessMaxBonusAtLevel,
  getSaleGoldBonusPct,
  getScytheDamageAtLevel,
  getWaterPowerBonusPct,
  getWaterSplashRatioAtLevel,
  getWideCutChanceAtLevel,
  hasAnyUpgradeAffordable,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  isCropRevealed,
} from '../engine/simulation';
import type { BuyMode, GameState, UpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import type { Popped } from './hooks/usePopped';
import { PlaceScene } from './shared/PlaceScene';
import { UpgradeRow, type GaugePart } from './shared/UpgradeRow';
import { ChevronsUp, Lock } from './shared/icons';

/** Buying one by one is fine until this many upgrades are open. */
const BUY_ALL_MIN_UPGRADES = 3;
const UNKNOWN_CROP_COLOR = '#8b7355';

interface BenchScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<readonly UpgradeId[]> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onBuyUpgrade: (id: UpgradeId, mode: BuyMode) => boolean;
  onBuyAll: () => void;
}

function formatBenchStat(id: UpgradeId, level: number): string {
  const pct = (fraction: number) => `${formatDecimal(fraction * 100)}%`;
  switch (id) {
    case 'scythe_damage':
      return formatDecimal(getScytheDamageAtLevel(level));
    case 'water_power':
      return `+${formatDecimal(getWaterPowerBonusPct(level))}%`;
    case 'harvest_yield':
      return `×${formatDecimal(getBaseHarvestYieldAtLevel(level))}`;
    case 'giant_chance':
      return pct(getGiantChanceAtLevel(level));
    case 'butterfly_chance':
      return pct(BUTTERFLY_BASE_CHANCE + getBenchButterflyChanceAtLevel(level));
    case 'water_splash':
      return pct(getWaterSplashRatioAtLevel(level));
    case 'blade_temper':
      return `+${getBladeTemperBonusPct(level)}%`;
    case 'orchard_harvest':
      return `+${getOrchardHarvestBonusPct(level)}%`;
    case 'apple_xp':
      return `+${getAppleXpBonusPct(level)}%`;
    case 'apple_bee':
      return `+${getBenchBeeBonusPct(level)}%`;
    case 'apple_butterfly':
      return `+${pct(getAppleButterflyChanceAtLevel(level))}`;
    case 'apple_crit':
      return `+${pct(getAppleCritChanceAtLevel(level))} / +${pct(getAppleCritDamageAtLevel(level))}`;
    case 'relentless':
      return `+${pct(getRelentlessMaxBonusAtLevel(level))}`;
    case 'wide_cut':
      return pct(getWideCutChanceAtLevel(level));
    case 'combo_window':
      return `+${getComboWindowBonusPct(level)}%`;
    case 'sale_gold':
      return `+${getSaleGoldBonusPct(level)}%`;
    case 'damp_soil':
      return `+${getDampSoilBonusPct(level)}%`;
  }
}

/** Shows along the gauge which crop pays for which levels. Crops not met yet stay plain. */
function getCropGauge(state: GameState, id: UpgradeId): GaugePart[] | undefined {
  const { costs } = UPGRADES[id];
  const parts = CROP_ORDER.flatMap((crop) => {
    const levels = costs.filter((cost) => cost.crop === crop).length;
    if (levels === 0) return [];
    const color = isCropRevealed(state, crop) ? CROPS[crop].orbColor : UNKNOWN_CROP_COLOR;
    return [{ color, share: levels / costs.length }];
  });
  return parts.length > 1 ? parts : undefined;
}

export function BenchScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onBuyUpgrade,
  onBuyAll,
}: BenchScreenProps) {
  const goldIcon = getGoldIconUrl();
  const visibleIds = UPGRADE_ORDER.filter((id) => isBenchUpgradeRevealed(state, id));
  const openCount = visibleIds.filter((id) => isBenchUpgradeUnlocked(state, id)).length;
  const canBuyAny = hasAnyUpgradeAffordable(state);
  const nextLevels = visibleIds
    .map((id) => UPGRADES[id].minRunLevel)
    .filter((level) => level > state.runLevel);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="bench"
        activity={0}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="ui-toolbar flex items-center gap-2">
        <div className="flex-1 min-w-0 inline-flex items-center gap-2 text-[11px] font-extrabold tabular-nums">
          Niv.{state.runLevel}
          {nextLevels.length > 0 && (
            <span className="inline-flex items-center gap-0.5 opacity-80">
              <Lock className="w-3 h-3" aria-label="Prochaine amélioration au niveau" />
              {Math.min(...nextLevels)}
            </span>
          )}
        </div>
        {openCount >= BUY_ALL_MIN_UPGRADES && (
          <button
            type="button"
            disabled={!canBuyAny}
            onClick={onBuyAll}
            className={`ui-btn h-9 px-2.5 shrink-0 inline-flex items-center gap-1 text-[11px] ${
              canBuyAny ? 'ui-btn-buy' : 'ui-btn-muted'
            }`}
          >
            <ChevronsUp className="w-3.5 h-3.5" />
            <span>Tout acheter</span>
          </button>
        )}
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      <div className="space-y-2">
        {visibleIds.map((id) => {
          const cfg = UPGRADES[id];
          const level = state.upgrades[id];
          const quote = getBenchBulkQuote(state, id, buyMode);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getUpgradeIconUrl(id)}
              level={level}
              maxLevel={cfg.maxLevel}
              effect={cfg.effect}
              curStat={formatBenchStat(id, level)}
              nextStat={quote.maxed ? null : formatBenchStat(id, level + quote.count)}
              costs={[
                {
                  iconUrl: getSpriteDataUrl(quote.crop),
                  amount: quote.totalCost,
                  unknown: !isCropRevealed(state, quote.crop),
                },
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
              gauge={getCropGauge(state, id)}
              lockedLevel={isBenchUpgradeUnlocked(state, id) ? undefined : cfg.minRunLevel}
              popSeq={popped?.value.includes(id) ? popped.seq : 0}
              onBuy={() => onBuyUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
