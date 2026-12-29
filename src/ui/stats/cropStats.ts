/** Stats of what grows: giant crops and the current wave. */
import {
  ACTIVE_ITEMS,
  CROPS,
  GIANT_HP_MULTIPLIER,
  GIANT_XP_MULTIPLIER,
  GIANT_YIELD_MULTIPLIER,
  MILL_UPGRADES,
  PLOT_COUNT,
  PRESTIGE_UPGRADES,
  UPGRADES,
  getWaveConfig,
  getWaveCropShare,
} from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import {
  getExpectedHarvestYield,
  getGiantChance,
  getGiantChanceAtLevel,
  getGiantYieldMultiplierAtLevel,
  getHarvestXp,
  isMillUpgradeUnlocked,
  getPrestigeGiantChanceAtLevel,
  getScytheDamage,
  getUnlockedPlotCount,
  isItemActive,
  isPrestigeUnlocked,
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
          value: formatDecimal(getExpectedHarvestYield(state, crop, 1, true)),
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
      help: 'Les cases en plus s’achètent au Prestige.',
    },
  ];
  if (wave.quota > 0) {
    stats.push({
      label: 'Récoltes pour finir la vague',
      value: formatNumber(wave.quota),
      help: 'Elles ouvrent la vague suivante.',
    });
  }
  for (const crop of getVisibleCrops(state)) {
    const hp = Math.round(wave.baseHp * CROPS[crop].hpMultiplier);
    const chance = getWaveCropShare(state.currentWave, crop);
    if (chance <= 0) continue;
    const name = CROPS[crop].shortName;
    stats.push(
      {
        label: `Apparition : ${name}`,
        value: formatPercent(chance),
        help: 'Chance pour chaque case replantée sur cette vague.',
      },
      {
        label: `PV : ${name}`,
        value: formatNumber(hp),
        help: 'Résistance à la Faux sur cette vague.',
        sources: [
          { label: 'Coups pour faucher', value: formatNumber(Math.ceil(hp / damage)) },
          {
            label: 'Coups pour une Géante',
            value: formatNumber(Math.ceil((hp * GIANT_HP_MULTIPLIER) / damage)),
          },
        ],
      },
    );
  }
  return stats;
}
