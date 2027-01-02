/** Stats of what each reap brings: harvest, XP, Combo and Frenzy. */
import {
  ACTIVE_ITEMS,
  CROPS,
  CROWN_MULTIPLIER,
  FRENZY_BASE_SECONDS,
  FRENZY_BEATEN_WAVE_SHARE,
  FRENZY_GROWTH_MULTIPLIER,
  FRENZY_YIELD_MULTIPLIER,
  HARVEST_COMBO_WINDOW_SECONDS,
  PRESTIGE_UPGRADES,
  MARKET_UPGRADES,
  MILL_UPGRADES,
  VILLAGE_BUILDINGS,
  TALENTS,
} from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import {
  getAppleXpBonusPct,
  getBaseHarvestYield,
  getBenchYieldBonusPct,
  getComboStepBonusPctAtLevel,
  getComboStepPct,
  getComboWindowBonusPct,
  getComboWindowSeconds,
  getComboYieldMultiplier,
  getExpectedHarvestYield,
  getFrenzyDamageAtLevel,
  getFrenzySeconds,
  getFrenzyTarget,
  getGlowMultipliers,
  getHarvestXp,
  getMaxCombo,
  getMarketBasketBonusPct,
  getMillBasketBonusPct,
  getPrestigeXpBonusPct,
  getSecondWindShareAtLevel,
  getStarBonusPct,
  getTalentBonus,
  getTalentValueAtLevel,
  getTenaciousSeconds,
  hasAmberCrown,
  getPrestigeYieldBonusPct,
  getXpMultiplier,
  isBenchUpgradeRevealed,
  isFrenzyActive,
  isHarvestComboUnlocked,
  isItemActive,
  isMarketUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  getVillageEffectPct,
  getVillageLevel,
  getMillFeastSeconds,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { bonus, getVisibleCrops, itemLine, lines, times } from './helpers';
import type { StatEntry } from './types';

export function getHarvestStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades } = state;
  const extra = (pct: number) => `+${formatDecimal(pct)} %`;
  const stats: StatEntry[] = [
    {
      label: 'Quantité récoltée',
      value: times(getBaseHarvestYield(state)),
      help: 'Multiplie tout ce que tu récoltes. Ses bonus s’additionnent. Les décimales donnent une chance d’obtenir +1.',
      sources: lines(
        { label: 'Établi', value: extra(getBenchYieldBonusPct(state)) },
        isMillUpgradeUnlocked(state, 'mill_basket') && {
          label: MILL_UPGRADES.mill_basket.name,
          value: extra(getMillBasketBonusPct(state.millUpgrades.mill_basket)),
        },
        isMarketUnlocked(state) && {
          label: MARKET_UPGRADES.market_basket.name,
          value: extra(getMarketBasketBonusPct(state.marketUpgrades.market_basket)),
        },
        getVillageLevel(state, 'hall') > 0 && {
          label: VILLAGE_BUILDINGS.hall.name,
          value: extra(getVillageEffectPct(state, 'hall')),
        },
        getTalentBonus(state, 'harvestPct') > 0 && { label: 'Talents', value: extra(getTalentBonus(state, 'harvestPct')) },
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: extra(getPrestigeYieldBonusPct(prestigeUpgrades.prestige_yield)),
        },
        isPrestigeUnlocked(state) && {
          label: 'Aura d’Ambre',
          value: extra((getGlowMultipliers(state.totalAmber).harvest - 1) * 100),
        },
        getStarBonusPct(state) > 0 && { label: 'Étoiles de Boss', value: extra(getStarBonusPct(state)) },
        hasAmberCrown(state) && { label: 'Couronne d’Ambre', value: times(CROWN_MULTIPLIER) },
      ),
    },
  ];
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
        value: `+${formatDecimal(getComboStepPct(state))} %`,
        help: 'Récolte en plus pour chaque case différente fauchée à la suite.',
        sources: [
          { label: 'Combo au plus', value: `×${getMaxCombo(state)}` },
          {
            label: 'Bonus total au plus',
            value: `+${formatPercent(getComboYieldMultiplier(getMaxCombo(state), getComboStepPct(state)) - 1)}`,
          },
          { label: 'Meilleur Combo', value: `×${formatNumber(state.bestCombo)}` },
        ],
        max: isPrestigeUnlocked(state)
          ? `+${formatDecimal(getComboStepBonusPctAtLevel(PRESTIGE_UPGRADES.prestige_combo.maxLevel) + getTalentValueAtLevel('talent_combo', TALENTS.talent_combo.maxLevel))} %`
          : undefined,
      },
      {
        label: 'Durée du Combo',
        value: `${formatDecimal(getComboWindowSeconds(state))} s`,
        help: 'Temps pour faucher une autre case avant que le Combo retombe.',
        boosted: isItemActive(state, 'royal_nectar'),
        sources: lines(
          { label: 'Base', value: `${formatDecimal(HARVEST_COMBO_WINDOW_SECONDS)} s` },
          isPrestigeUpgradeUnlocked(state, 'prestige_combo_time') && {
            label: PRESTIGE_UPGRADES.prestige_combo_time.name,
            value: `+${formatDecimal(getTenaciousSeconds(prestigeUpgrades.prestige_combo_time))} s`,
          },
          isBenchUpgradeRevealed(state, 'combo_window') && {
            label: 'Établi',
            value: bonus(getComboWindowBonusPct(upgrades.combo_window)),
          },
          itemLine(
            state,
            'royal_nectar',
            times(ACTIVE_ITEMS.royal_nectar.comboWindowMultiplier ?? 1),
          ),
          isPrestigeUpgradeUnlocked(state, 'prestige_second_wind') && {
            label: 'Gardé quand il retombe',
            value: formatPercent(getSecondWindShareAtLevel(prestigeUpgrades.prestige_second_wind)),
          },
        ),
      },
      ...getFrenzyStats(state),
    );
  }
  return stats;
}

function getFrenzyStats(state: GameState): StatEntry[] {
  const longer = isPrestigeUpgradeUnlocked(state, 'prestige_frenzy');
  const feastOpen = isMillUpgradeUnlocked(state, 'mill_feast');
  const feast = getMillFeastSeconds(state.millUpgrades.mill_feast);
  const seconds = getFrenzySeconds(state);
  return [
    {
      label: 'Durée de la Frénésie',
      value: `${formatDecimal(seconds)} s`,
      help: 'Pendant ce temps, tout le champ s’emballe. Sans effet contre les Boss.',
      boosted: isFrenzyActive(state),
      sources: lines(
        { label: 'Base', value: `${formatDecimal(FRENZY_BASE_SECONDS)} s` },
        longer && { label: 'Prestige', value: `+${formatDecimal(seconds - feast - FRENZY_BASE_SECONDS)} s` },
        feastOpen && { label: MILL_UPGRADES.mill_feast.name, value: `+${formatDecimal(feast)} s` },
        { label: 'Dégâts', value: times(getFrenzyDamageAtLevel(state.prestigeUpgrades.prestige_ardor)) },
        { label: 'Pousse', value: times(FRENZY_GROWTH_MULTIPLIER) },
        { label: 'Récolte', value: times(FRENZY_YIELD_MULTIPLIER) },
        { label: 'Vagues déjà battues', value: `${formatPercent(FRENZY_BEATEN_WAVE_SHARE)} du bonus` },
      ),
      max: longer || feastOpen
        ? `${formatDecimal(
            getFrenzySeconds({
              ...state,
              prestigeUpgrades: {
                ...state.prestigeUpgrades,
                prestige_frenzy: longer ? PRESTIGE_UPGRADES.prestige_frenzy.maxLevel : 0,
              },
              millUpgrades: {
                ...state.millUpgrades,
                mill_feast: feastOpen ? MILL_UPGRADES.mill_feast.maxLevel : 0,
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
