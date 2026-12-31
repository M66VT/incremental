/** Stats of what each reap brings: harvest, XP, Combo and Frenzy. */
import {
  ACTIVE_ITEMS,
  CROPS,
  FRENZY_BASE_SECONDS,
  FRENZY_BEATEN_WAVE_SHARE,
  FRENZY_DAMAGE_MULTIPLIER,
  FRENZY_GROWTH_MULTIPLIER,
  FRENZY_YIELD_MULTIPLIER,
  HARVEST_COMBO_WINDOW_SECONDS,
  PRESTIGE_UPGRADES,
  MARKET_UPGRADES,
  MILL_UPGRADES,
} from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import {
  getAppleXpBonusPct,
  getBaseHarvestYield,
  getBaseHarvestYieldAtLevel,
  getComboMaxBonusAtLevel,
  getComboStepBonusPctAtLevel,
  getComboWindowBonusPct,
  getComboWindowSeconds,
  getExpectedHarvestYield,
  getFrenzySeconds,
  getFrenzyTarget,
  getGlowMultipliers,
  getHarvestXp,
  getMarketBasketMultiplierAtLevel,
  getMillBasketMultiplierAtLevel,
  getPermanentYieldMultiplier,
  getPrestigeXpBonusPct,
  getPrestigeYieldBonusPct,
  getTrophyMultiplier,
  getXpMultiplier,
  isBenchUpgradeRevealed,
  isFrenzyActive,
  isHarvestComboUnlocked,
  isItemActive,
  isMarketUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { bonus, getVisibleCrops, itemLine, lines, times } from './helpers';
import type { StatEntry } from './types';

export function getHarvestStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades } = state;
  const permanent = getPermanentYieldMultiplier(state);
  const stats: StatEntry[] = [
    {
      label: 'Quantité récoltée',
      value: times(getBaseHarvestYield(state)),
      help: 'Multiplie tout ce que tu récoltes. Les décimales donnent une chance d’obtenir +1.',
      sources: lines(
        { label: 'Établi', value: times(getBaseHarvestYieldAtLevel(upgrades.harvest_yield)) },
        isMillUpgradeUnlocked(state, 'mill_basket') && {
          label: MILL_UPGRADES.mill_basket.name,
          value: times(getMillBasketMultiplierAtLevel(state.millUpgrades.mill_basket)),
        },
        isMarketUnlocked(state) && {
          label: MARKET_UPGRADES.market_basket.name,
          value: times(getMarketBasketMultiplierAtLevel(state.marketUpgrades.market_basket)),
        },
      ),
    },
  ];
  if (isPrestigeUnlocked(state) || permanent > 1) {
    stats.push({
      label: 'Récolte permanente',
      value: times(permanent),
      help: 'S’ajoute à la quantité récoltée, et reste après un Prestige.',
      sources: lines(
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeYieldBonusPct(prestigeUpgrades.prestige_yield)),
        },
        isPrestigeUnlocked(state) && {
          label: 'Aura d’Ambre',
          value: times(getGlowMultipliers(state.totalAmber).harvest),
        },
        getTrophyMultiplier(state) > 1 && {
          label: 'Trophées de Boss',
          value: times(getTrophyMultiplier(state)),
        },
      ),
    });
  }
  for (const crop of getVisibleCrops(state)) {
    const name = CROPS[crop].shortName;
    stats.push(
      {
        label: `${name} par récolte`,
        value: formatDecimal(Math.max(1, getExpectedHarvestYield(state, crop))),
        help: `Moyenne pour une culture normale, sans combo, à la Vague ${state.currentWave}.`,
      },
      {
        label: `XP par récolte : ${name}`,
        value: formatNumber(getHarvestXp(state, crop)),
        help: `Pour une culture normale à la Vague ${state.currentWave}.`,
      },
    );
  }
  const xpBench = isBenchUpgradeRevealed(state, 'apple_xp');
  if (isPrestigeUnlocked(state) || xpBench) {
    stats.push({
      label: 'Gain d’XP',
      value: times(getXpMultiplier(state)),
      help: 'Multiplie l’XP de chaque récolte.',
      sources: lines(
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeXpBonusPct(prestigeUpgrades.prestige_xp)),
        },
        xpBench && { label: 'Établi', value: bonus(getAppleXpBonusPct(upgrades.apple_xp)) },
      ),
    });
  }
  if (isHarvestComboUnlocked(state)) {
    stats.push(
      {
        label: 'Bonus de Combo',
        value: `+${formatDecimal(getComboStepBonusPctAtLevel(prestigeUpgrades.prestige_combo))} %`,
        help: 'Récolte en plus pour chaque case différente fauchée à la suite.',
        sources: [
          { label: 'Bonus total au plus', value: `+${formatPercent(getComboMaxBonusAtLevel(prestigeUpgrades.prestige_combo))}` },
          { label: 'Meilleur Combo', value: `×${formatNumber(state.bestCombo)}` },
        ],
        max: isPrestigeUnlocked(state)
          ? `+${formatDecimal(getComboStepBonusPctAtLevel(PRESTIGE_UPGRADES.prestige_combo.maxLevel))} %`
          : undefined,
      },
      {
        label: 'Durée du Combo',
        value: `${formatDecimal(getComboWindowSeconds(state))} s`,
        help: 'Temps pour faucher une autre case avant que le Combo retombe.',
        boosted: isItemActive(state, 'royal_nectar'),
        sources: lines(
          { label: 'Base', value: `${formatDecimal(HARVEST_COMBO_WINDOW_SECONDS)} s` },
          isBenchUpgradeRevealed(state, 'combo_window') && {
            label: 'Établi',
            value: bonus(getComboWindowBonusPct(upgrades.combo_window)),
          },
          itemLine(
            state,
            'royal_nectar',
            times(ACTIVE_ITEMS.royal_nectar.comboWindowMultiplier ?? 1),
          ),
        ),
      },
      ...getFrenzyStats(state),
    );
  }
  return stats;
}

function getFrenzyStats(state: GameState): StatEntry[] {
  const longer = isPrestigeUpgradeUnlocked(state, 'prestige_frenzy');
  const seconds = getFrenzySeconds(state);
  return [
    {
      label: 'Durée de la Frénésie',
      value: `${formatDecimal(seconds)} s`,
      help: 'Pendant ce temps, tout le champ s’emballe. Sans effet contre les Boss.',
      boosted: isFrenzyActive(state),
      sources: lines(
        { label: 'Base', value: `${formatDecimal(FRENZY_BASE_SECONDS)} s` },
        longer && { label: 'Prestige', value: `+${formatDecimal(seconds - FRENZY_BASE_SECONDS)} s` },
        { label: 'Dégâts', value: times(FRENZY_DAMAGE_MULTIPLIER) },
        { label: 'Pousse', value: times(FRENZY_GROWTH_MULTIPLIER) },
        { label: 'Récolte', value: times(FRENZY_YIELD_MULTIPLIER) },
        { label: 'Vagues déjà battues', value: `${formatPercent(FRENZY_BEATEN_WAVE_SHARE)} du bonus` },
      ),
      max: longer
        ? `${formatDecimal(
            getFrenzySeconds({
              ...state,
              prestigeUpgrades: {
                ...state.prestigeUpgrades,
                prestige_frenzy: PRESTIGE_UPGRADES.prestige_frenzy.maxLevel,
              },
            }),
          )} s`
        : undefined,
    },
    {
      label: 'Charge de la Frénésie',
      value: `${formatNumber(state.frenzyCharge)} / ${formatNumber(getFrenzyTarget(state))}`,
      help: 'Cultures fauchées à la main, comptées double pendant un Combo. Un champ plus grand en demande plus.',
    },
    {
      label: 'Frénésies',
      value: formatNumber(state.lifetime.frenzies),
      help: 'Depuis le début de la partie.',
    },
  ];
}
