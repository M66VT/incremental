/** Stats of what grows: giant crops, golden crops and the current wave. */
import {
  ACTIVE_ITEMS,
  CROPS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  GOLDEN_BASE_CHANCE,
  GOLDEN_PLOT_BASE_COUNT,
  GOLDEN_PLOT_CHANCE_MULTIPLIER,
  GOLDEN_PLOT_YIELD_MULTIPLIER,
  GOLDEN_XP_MULTIPLIER,
  MILL_UPGRADES,
  PLOT_COUNT,
  PRESTIGE_UPGRADES,
  UPGRADES,
  getWaveConfig,
  getWaveCrops,
  getWaveCropShare,
} from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import {
  areGoldenPlotsUnlocked,
  getExpectedHarvestYield,
  getGiantChance,
  getGiantChanceAtLevel,
  getGiantYieldMultiplierAtLevel,
  getGoldenChance,
  getGoldenPlotCapacity,
  getHarvestXp,
  isMillUpgradeUnlocked,
  getPrestigeGiantChanceAtLevel,
  getScytheDamage,
  getUnlockedPlotCount,
  getWaveQuota,
  isItemActive,
  isRushWave,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  getGoldenYieldMultiplierAtLevel,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getVisibleCrops, itemLine, lines, observed, times } from './helpers';
import type { StatEntry } from './types';

export function getGiantStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades, lifetime } = state;
  const prestigeOpen = isPrestigeUnlocked(state);
  return [
    {
      label: 'Chance de Culture Géante',
      value: formatPercent(getGiantChance(state)),
      help: 'Chance qu’une culture devienne géante au moment où elle mûrit.',
      boosted: isItemActive(state, 'giant_dew'),
      sources: lines(
        { label: 'Établi', value: formatPercent(getGiantChanceAtLevel(upgrades.giant_chance)) },
        prestigeOpen && {
          label: 'Prestige',
          value: formatPercent(getPrestigeGiantChanceAtLevel(prestigeUpgrades.prestige_giant)),
        },
        itemLine(
          state,
          'giant_dew',
          `+${formatPercent(ACTIVE_ITEMS.giant_dew.giantChanceBonus ?? 0)}`,
        ),
      ),
      max: formatPercent(
        getGiantChanceAtLevel(UPGRADES.giant_chance.maxLevel) +
          (prestigeOpen
            ? getPrestigeGiantChanceAtLevel(PRESTIGE_UPGRADES.prestige_giant.maxLevel)
            : 0),
      ),
    },
    {
      label: 'Géantes fauchées',
      value: observed(lifetime.giants, lifetime.harvests),
      help: `Part réelle de géantes sur ${formatNumber(lifetime.harvests)} récoltes comptées.`,
    },
    {
      label: 'Récolte d’une Géante',
      value: times(getGiantYieldMultiplierAtLevel(state.millUpgrades.mill_giant)),
      help: 'Par rapport à une culture normale.',
      sources: [
        { label: 'Base', value: times(GIANT_YIELD_MULTIPLIER) },
        ...(isMillUpgradeUnlocked(state, 'mill_giant')
          ? [
              {
                label: MILL_UPGRADES.mill_giant.name,
                value: `+${formatDecimal(
                  getGiantYieldMultiplierAtLevel(state.millUpgrades.mill_giant) -
                    GIANT_YIELD_MULTIPLIER,
                )}`,
              },
            ]
          : []),
        ...getVisibleCrops(state).map((crop) => ({
          label: `${CROPS[crop].shortName}, Vague ${state.currentWave}`,
          value: formatDecimal(getExpectedHarvestYield(state, crop, 1, { giant: true })),
        })),
      ],
      max: isMillUpgradeUnlocked(state, 'mill_giant')
        ? times(getGiantYieldMultiplierAtLevel(MILL_UPGRADES.mill_giant.maxLevel))
        : undefined,
    },
    {
      label: 'XP d’une Géante',
      value: times(GIANT_XP_MULTIPLIER),
      help: 'Par rapport à une culture normale.',
      sources: getVisibleCrops(state).map((crop) => ({
        label: `${CROPS[crop].shortName}, Vague ${state.currentWave}`,
        value: formatNumber(getHarvestXp(state, crop, true)),
      })),
    },
    {
      label: 'PV d’une Géante',
      value: times(GIANT_HP_MULTIPLIER),
      help: 'Elle demande plus de coups de Faux.',
    },
  ];
}

export function getGoldenStats(state: GameState): StatEntry[] {
  const { lifetime } = state;
  const prestigeOpen = isPrestigeUpgradeUnlocked(state, 'prestige_golden');
  const chance = getGoldenChance(state);
  const stats: StatEntry[] = [
    {
      label: 'Chance de culture dorée',
      value: formatPercent(chance),
      help: 'Chance qu’une culture devienne dorée au moment où elle mûrit. Elle peut être géante et dorée à la fois.',
      sources: lines(
        { label: 'Base', value: formatPercent(GOLDEN_BASE_CHANCE) },
        prestigeOpen && { label: 'Prestige', value: `+${formatPercent(chance - GOLDEN_BASE_CHANCE)}` },
      ),
      max: prestigeOpen
        ? formatPercent(
            getGoldenChance({
              ...state,
              prestigeUpgrades: {
                ...state.prestigeUpgrades,
                prestige_golden: PRESTIGE_UPGRADES.prestige_golden.maxLevel,
              },
            }),
          )
        : undefined,
    },
    {
      label: 'Dorées fauchées',
      value: observed(lifetime.goldens, lifetime.harvests),
      help: `Part réelle de dorées sur ${formatNumber(lifetime.harvests)} récoltes comptées.`,
    },
    {
      label: 'Récolte d’une dorée',
      value: times(getGoldenYieldMultiplierAtLevel(state.millUpgrades.mill_golden)),
      help: 'Par rapport à une culture normale.',
      max: isMillUpgradeUnlocked(state, 'mill_golden')
        ? times(getGoldenYieldMultiplierAtLevel(MILL_UPGRADES.mill_golden.maxLevel))
        : undefined,
      sources: getWaveCrops(state.currentWave).map((crop) => ({
        label: `${CROPS[crop].shortName}, Vague ${state.currentWave}`,
        value: formatDecimal(getExpectedHarvestYield(state, crop, 1, { golden: true })),
      })),
    },
    {
      label: 'XP d’une dorée',
      value: times(GOLDEN_XP_MULTIPLIER),
      help: 'Par rapport à une culture normale.',
    },
  ];
  if (areGoldenPlotsUnlocked(state)) {
    const morePlots = isPrestigeUpgradeUnlocked(state, 'prestige_golden_plot');
    stats.push(
      {
        label: 'Parcelles dorées',
        value: `${state.goldenPlots.length} / ${getGoldenPlotCapacity(state)}`,
        help: 'À placer dans le Plan du champ.',
        sources: lines(
          { label: 'Base', value: String(GOLDEN_PLOT_BASE_COUNT) },
          morePlots && {
            label: 'Prestige',
            value: `+${getGoldenPlotCapacity(state) - GOLDEN_PLOT_BASE_COUNT}`,
          },
        ),
        max: morePlots
          ? String(GOLDEN_PLOT_BASE_COUNT + PRESTIGE_UPGRADES.prestige_golden_plot.maxLevel)
          : undefined,
      },
      {
        label: 'Récolte d’une parcelle dorée',
        value: times(GOLDEN_PLOT_YIELD_MULTIPLIER),
        help: 'Pour chaque culture fauchée sur cette parcelle.',
        sources: [{ label: 'Chance de culture dorée', value: times(GOLDEN_PLOT_CHANCE_MULTIPLIER) }],
      },
    );
  }
  return stats;
}

export function getWaveStats(state: GameState): StatEntry[] {
  const wave = getWaveConfig(state.currentWave);
  const damage = getScytheDamage(state);
  const stats: StatEntry[] = [
    {
      label: 'Vague en cours',
      value: `${state.currentWave} / ${state.maxWaveUnlocked}`,
      help: `${wave.zoneName}. Le second nombre est la plus haute vague ouverte de ce cycle.`,
    },
    {
      label: 'Cases cultivées',
      value: `${getUnlockedPlotCount(state)} / ${PLOT_COUNT}`,
      help: 'Des Boss et le Prestige en ouvrent d’autres.',
    },
  ];
  const quota = getWaveQuota(state, state.currentWave);
  if (quota > 0) {
    stats.push({
      label: 'Récoltes pour finir la vague',
      value: formatNumber(quota),
      help: isRushWave(state, state.currentWave)
        ? 'Vague déjà dépassée : un seul passage sur le champ suffit.'
        : 'Elles ouvrent la vague suivante, si aucun Boss ne barre la route.',
    });
  }
  const hp = wave.baseHp;
  stats.push({
    label: 'PV d’une culture',
    value: formatNumber(hp),
    help: 'Résistance à la Faux sur cette vague.',
    sources: [
      { label: 'Coups pour faucher', value: formatNumber(Math.ceil(hp / damage)) },
      {
        label: 'Coups pour une Géante',
        value: formatNumber(Math.ceil((hp * GIANT_HP_MULTIPLIER) / damage)),
      },
    ],
  });
  for (const crop of getWaveCrops(state.currentWave)) {
    stats.push({
      label: `Apparition : ${CROPS[crop].shortName}`,
      value: formatPercent(getWaveCropShare(state.currentWave, crop)),
      help: 'Chance pour chaque case replantée sur cette vague.',
    });
  }
  return stats;
}
