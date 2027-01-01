/** Stats of the Satchel: butterflies and the items they bring. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BEE_UPGRADES,
  BUTTERFLY_BASE_CHANCE,
  BUTTERFLY_BASE_STOCK,
  BUTTERFLY_DURATION_SECONDS,
  BUTTERFLY_PEARL_CHANCE,
  BUTTERFLY_SWARM_CHANCE,
  BUTTERFLY_SWARM_SIZE,
  GOLDEN_BUTTERFLY_CHANCE,
  GOLDEN_BUTTERFLY_LOOT,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  UPGRADES,
  VILLAGE_BUILDINGS,
} from '../../engine/config';
import { formatDecimal, formatDuration, formatNumber, formatPercent } from '../../engine/format';
import {
  areGoldenButterfliesUnlocked,
  isSatchelUnlocked,
  areSwarmsUnlocked,
  getBenchButterflyChanceAtLevel,
  getButterflyChance,
  getButterflyMaxPearls,
  getButterflyStockCapacity,
  getGleanerLureChanceAtLevel,
  getNacreChanceAtLevel,
  getNectarChanceAtLevel,
  getPearlLoadMultiplier,
  getPearlButterflyChance,
  getItemDurationSeconds,
  getPrestigeButterflyChanceAtLevel,
  getVillageLevel,
  getWaitingButterflyCount,
  isBeeUpgradeOpen,
  isHiveUnlocked,
  isMillUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { observed, times } from './helpers';
import type { StatEntry } from './types';

export function getButterflyStats(state: GameState): StatEntry[] {
  const { butterfliesSeen, butterfliesCaught, itemsUsed } = state.lifetime;
  const prestigeOpen = isPrestigeUpgradeUnlocked(state, 'prestige_butterfly');
  const benchChance = getBenchButterflyChanceAtLevel(state.upgrades.butterfly_chance);
  return [
    {
      label: 'Chance de Papillon',
      value: formatPercent(getButterflyChance(state)),
      help: 'Pour chaque culture fauchée, Abeille comprise. Un seul groupe passe à la fois, en plus de ceux qui t’attendent : attrape-le pour gagner un objet.',
      sources: [
        { label: 'Base', value: formatPercent(BUTTERFLY_BASE_CHANCE) },
        {
          label: 'Établi',
          value: `+${formatPercent(benchChance)}`,
        },
        ...(prestigeOpen
          ? [
              {
                label: 'Prestige',
                value: `+${formatPercent(
                  getPrestigeButterflyChanceAtLevel(state.prestigeUpgrades.prestige_butterfly),
                )}`,
              },
            ]
          : []),
        {
          label: 'En moyenne',
          value: `1 toutes les ${formatNumber(Math.round(1 / getButterflyChance(state)))} cultures`,
        },
      ],
      max: formatPercent(
        BUTTERFLY_BASE_CHANCE +
          getBenchButterflyChanceAtLevel(UPGRADES.butterfly_chance.maxLevel) +
          (prestigeOpen
            ? getPrestigeButterflyChanceAtLevel(PRESTIGE_UPGRADES.prestige_butterfly.maxLevel)
            : 0),
      ),
    },
    {
      label: 'Chance de chaque objet',
      value: formatPercent(1 / ACTIVE_ITEM_ORDER.length),
      help: 'L’objet porté est tiré au hasard, à chances égales.',
      sources: ACTIVE_ITEM_ORDER.map((id) => ({
        label: ACTIVE_ITEMS[id].name,
        value: `${formatDecimal(getItemDurationSeconds(state, id))} s d’effet`,
      })),
    },
    {
      label: 'Temps pour l’attraper',
      value: `${BUTTERFLY_DURATION_SECONDS} s`,
      help: 'Durée de vol au plus. Il peut quitter le champ un peu avant.',
    },
    ...(isHiveUnlocked(state)
      ? [
          {
            label: 'Papillons gardés hors ligne',
            value: `${getWaitingButterflyCount(state)} / ${getButterflyStockCapacity(state)}`,
            help: 'Libérés par les récoltes de l’Abeille en ton absence. Ils restent sur le champ jusqu’à ce que tu les attrapes.',
            sources: [
              { label: 'Base', value: String(BUTTERFLY_BASE_STOCK) },
              ...(isMillUnlocked(state)
                ? [{ label: 'Moulin', value: `+${state.millUpgrades.mill_butterfly}` }]
                : []),
            ],
            max: isMillUnlocked(state)
              ? String(BUTTERFLY_BASE_STOCK + MILL_UPGRADES.mill_butterfly.maxLevel)
              : undefined,
          },
        ]
      : []),
    ...(isSatchelUnlocked(state)
      ? [
          {
            label: 'Papillon porteur de Perles',
            value: formatPercent(getPearlButterflyChance(state)),
            help: 'Chance, pour chaque culture fauchée, qu’il en sorte un Papillon avec des Perles de Rosée.',
            sources: [
              { label: 'Base', value: formatPercent(BUTTERFLY_PEARL_CHANCE) },
              ...(isMillUpgradeUnlocked(state, 'mill_nectar')
                ? [
                    {
                      label: MILL_UPGRADES.mill_nectar.name,
                      value: `+${formatPercent(getNectarChanceAtLevel(state.millUpgrades.mill_nectar))}`,
                    },
                  ]
                : []),
              ...(isPrestigeUpgradeUnlocked(state, 'prestige_nacre')
                ? [
                    {
                      label: PRESTIGE_UPGRADES.prestige_nacre.name,
                      value: `+${formatPercent(getNacreChanceAtLevel(state.prestigeUpgrades.prestige_nacre))}`,
                    },
                  ]
                : []),
              ...(isBeeUpgradeOpen(state, 'gleaner_lure')
                ? [
                    {
                      label: `${BEE_UPGRADES.gleaner_lure.name} (Abeilles)`,
                      value: `+${formatPercent(getGleanerLureChanceAtLevel(state.beeUpgrades.gleaner_lure))}`,
                    },
                  ]
                : []),
              ...(getVillageLevel(state, 'garden') > 0
                ? [{ label: VILLAGE_BUILDINGS.garden.name, value: `${times(getPearlLoadMultiplier(state))} Perles` }]
                : []),
              {
                label: 'Perles portées',
                value: getButterflyMaxPearls(state) > 1 ? `1 à ${getButterflyMaxPearls(state)}` : '1',
              },
            ],
          },
        ]
      : []),
    ...(areSwarmsUnlocked(state)
      ? [
          {
            label: 'Essaim de Papillons',
            value: formatPercent(BUTTERFLY_SWARM_CHANCE),
            help: 'Chance que plusieurs Papillons passent ensemble.',
            sources: [{ label: 'Papillons par essaim', value: String(BUTTERFLY_SWARM_SIZE) }],
          },
        ]
      : []),
    ...(areGoldenButterfliesUnlocked(state)
      ? [
          {
            label: 'Papillon Doré',
            value: formatPercent(GOLDEN_BUTTERFLY_CHANCE),
            help: 'Chance que le Papillon soit doré : son butin est bien plus gros, Perles comprises.',
            sources: [{ label: 'Butin', value: times(GOLDEN_BUTTERFLY_LOOT) }],
          },
        ]
      : []),
    {
      label: 'Papillons vus',
      value: formatNumber(butterfliesSeen),
      help: 'Depuis que le jeu les compte.',
    },
    {
      label: 'Papillons attrapés',
      value: observed(butterfliesCaught, butterfliesSeen),
      help: 'Part des Papillons vus que tu as attrapés.',
    },
    {
      label: 'Objets utilisés',
      value: formatNumber(itemsUsed),
      help: 'Depuis que le jeu les compte.',
    },
    {
      label: 'Durée cumulable',
      value: formatDuration(ITEM_MAX_STACKED_DURATION_SECONDS),
      help: 'Réutiliser un objet prolonge son effet jusqu’à cette limite.',
    },
  ];
}
