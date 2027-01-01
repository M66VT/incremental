import { useState } from 'react';
import { getAmberIconUrl, getBossIconUrl, getMenuIconUrl, getPrestigeUpgradeIconUrl } from '../canvas/menuIcons';
import { BOSSES, PRESTIGE_TIERS, PRESTIGE_UPGRADES, getPrestigeTierUpgrades } from '../engine/config';
import type { PrestigeTier } from '../engine/config';
import { formatDecimal } from '../engine/format';
import {
  PRESTIGE_TIER_BOSS,
  SCREEN_UNLOCK_BOSS,
  canBuyPrestigeUpgrade,
  getAmberBonusPct,
  getBeePowerMultiplier,
  getBeeZealChance,
  getComboStepBonusPctAtLevel,
  getComboWindowSeconds,
  getFrenzyDamageAtLevel,
  getFrenzySeconds,
  getGoldenChance,
  getGoldenPlotCapacity,
  getMaxCombo,
  getPearlButterflyChance,
  getPrestigeBulkQuote,
  getPrestigeButterflyChanceAtLevel,
  getPrestigeDamageBonusPct,
  getPrestigeGiantChanceAtLevel,
  getPrestigeSplashRatioAtLevel,
  getPrestigeSweepBonusPct,
  getPrestigeWaterBonusPct,
  getPrestigeXpBonusPct,
  getPrestigeYieldBonusPct,
  getRememberedLevels,
  getSecondWindShareAtLevel,
  getSpringBonusPct,
  isPrestigeTierUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  isPrestigeWorthwhile,
} from '../engine/simulation';
import type { BossId, BuyMode, GameState, PrestigeUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { PrestigeAltar } from './prestige/PrestigeAltar';
import { LockedScreen } from './shared/LockedScreen';
import { PlaceScene } from './shared/PlaceScene';
import { UpgradeRow } from './shared/UpgradeRow';
import { Lock } from './shared/icons';
import { bonus, times } from './stats/helpers';

interface PrestigeScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<PrestigeUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onPerformPrestige: () => void;
  onBuyPrestigeUpgrade: (id: PrestigeUpgradeId, mode: BuyMode) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

function formatPrestigeStat(state: GameState, id: PrestigeUpgradeId, level: number): string {
  const pct = (fraction: number) => `${formatDecimal(fraction * 100)}%`;
  // Effects that add up with others are read from the whole farm at that level
  const farm: GameState = { ...state, prestigeUpgrades: { ...state.prestigeUpgrades, [id]: level } };
  switch (id) {
    case 'prestige_damage':
      return bonus(getPrestigeDamageBonusPct(level));
    case 'prestige_yield':
      return `+${getPrestigeYieldBonusPct(level)}%`;
    case 'prestige_water':
      return `+${getPrestigeWaterBonusPct(level)}%`;
    case 'prestige_xp':
      return `+${getPrestigeXpBonusPct(level)}%`;
    case 'prestige_giant':
      return `+${pct(getPrestigeGiantChanceAtLevel(level))}`;
    case 'prestige_combo':
      return `+${getComboStepBonusPctAtLevel(level)}%/combo`;
    case 'prestige_memory':
    case 'prestige_long_memory':
      return `${getRememberedLevels(farm)} niv. gardés`;
    case 'prestige_sweep':
      return `+${getPrestigeSweepBonusPct(level)}%`;
    case 'prestige_splash':
      return `+${pct(getPrestigeSplashRatioAtLevel(level))}`;
    case 'prestige_butterfly':
      return `+${pct(getPrestigeButterflyChanceAtLevel(level))}`;
    case 'prestige_golden':
      return pct(getGoldenChance(farm));
    case 'prestige_frenzy':
      return `${formatDecimal(getFrenzySeconds(farm))} s`;
    case 'prestige_ardor':
      return `${times(getFrenzyDamageAtLevel(level))} dégâts`;
    case 'prestige_combo_time':
      return `${formatDecimal(getComboWindowSeconds(farm))} s`;
    case 'prestige_combo_cap':
      return `×${getMaxCombo(farm)} au plus`;
    case 'prestige_second_wind':
      return `${pct(getSecondWindShareAtLevel(level))} gardés`;
    case 'prestige_nacre':
      return pct(getPearlButterflyChance(farm));
    case 'prestige_zeal':
      return pct(getBeeZealChance(farm));
    case 'prestige_spring':
      return bonus(getSpringBonusPct(level));
    case 'prestige_bee':
      return times(getBeePowerMultiplier(farm));
    case 'prestige_amber':
      return `+${formatDecimal(getAmberBonusPct(farm))}%`;
    case 'prestige_golden_plot':
      return `${getGoldenPlotCapacity(farm)}`;
  }
}

export function PrestigeScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onPerformPrestige,
  onBuyPrestigeUpgrade,
  onGoToBoss,
}: PrestigeScreenProps) {
  const openTiers = PRESTIGE_TIERS.filter((tier) => isPrestigeTierUnlocked(state, tier));
  const [chosenTier, setChosenTier] = useState<PrestigeTier | null>(null);
  const tier = chosenTier ?? openTiers[openTiers.length - 1];

  if (!isPrestigeUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Prestige"
        iconUrl={getMenuIconUrl('prestige')}
        boss={SCREEN_UNLOCK_BOSS.prestige}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  // Later tiers stay secret until their turn
  const nextTier = PRESTIGE_TIERS.find((t) => !isPrestigeTierUnlocked(state, t));
  const amberIcon = getAmberIconUrl();

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      <PlaceScene
        place="prestige"
        activity={isPrestigeWorthwhile(state) ? 1 : 0}
        reducedMotion={state.settings.reducedMotion}
      />

      <PrestigeAltar state={state} onPerformPrestige={onPerformPrestige} />

      <div className="ui-toolbar flex items-center justify-between gap-2">
        <span className="font-title text-[17px]">
          {state.prestigeCount} Prestige{state.prestigeCount > 1 ? 's' : ''}
        </span>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      <div className="flex gap-1.5">
        <div role="tablist" aria-label="Paliers de Prestige" className="flex-1 flex gap-1.5">
          {openTiers.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tier}
              aria-label={`Palier ${t}`}
              onClick={() => setChosenTier(t)}
              className={`relative flex-1 h-10 rounded-[6px] font-title text-[20px] leading-none ${
                t === tier ? 'bg-[#f3dfb4] text-[#2a170a]' : 'bg-black/25 text-[var(--place-ink)]'
              }`}
            >
              {t}
              {getPrestigeTierUpgrades(t).some((id) => canBuyPrestigeUpgrade(state, id)) && (
                <span
                  role="img"
                  aria-label="Amélioration à acheter"
                  className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#5bd446] border border-[#17300c]"
                />
              )}
            </button>
          ))}
        </div>
        {nextTier !== undefined && (
          <div
            role="img"
            aria-label={`Palier ${nextTier}, à débloquer : vaincre ${BOSSES[PRESTIGE_TIER_BOSS[nextTier]].name}`}
            className="ui-row-locked h-10 px-2.5 shrink-0 flex items-center gap-1.5 font-title text-[20px] leading-none opacity-80"
          >
            <Lock className="w-3.5 h-3.5" />
            {nextTier}
            <img
              src={getBossIconUrl(PRESTIGE_TIER_BOSS[nextTier])}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 pixelated"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        {getPrestigeTierUpgrades(tier)
          .filter((id) => isPrestigeUpgradeUnlocked(state, id))
          .map((id) => {
            const cfg = PRESTIGE_UPGRADES[id];
            const level = state.prestigeUpgrades[id];
            const quote = getPrestigeBulkQuote(state, id, buyMode);
            return (
              <UpgradeRow
                key={id}
                name={cfg.name}
                iconUrl={getPrestigeUpgradeIconUrl(id)}
                level={level}
                maxLevel={cfg.maxLevel}
                curStat={formatPrestigeStat(state, id, level)}
                nextStat={quote.maxed ? null : formatPrestigeStat(state, id, level + quote.count)}
                costs={[{ iconUrl: amberIcon, amount: quote.totalCost }]}
                buyCount={quote.count}
                affordable={quote.canAfford}
                costProgress={state.amber / Math.max(1, quote.totalCost)}
                maxed={quote.maxed}
                popSeq={getPopSeq(popped, id)}
                onBuy={() => onBuyPrestigeUpgrade(id, buyMode)}
              />
            );
          })}
      </div>
    </div>
  );
}
