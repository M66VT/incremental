/** Stats of the systems around the field: Satchel, Hive, Dew, Prestige, Mill and records. */
import {
  ACTIVE_ITEM_ORDER,
  ACTIVE_ITEMS,
  BEE_UPGRADES,
  BOSS_ORDER,
  BOSSES,
  BUTTERFLY_BASE_CHANCE,
  BUTTERFLY_BASE_STOCK,
  BUTTERFLY_DURATION_SECONDS,
  CROPS,
  ITEM_MAX_STACKED_DURATION_SECONDS,
  MILL_GOODS,
  MILL_UPGRADES,
  OFFLINE_REPORT_MIN_SECONDS,
  PEARL_AMOUNT_PER_CHARGE,
  PEARL_INTERVAL_SECONDS,
  BARREL_FILL_SECONDS,
  BARREL_MAX_PEARLS,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  UPGRADES,
} from '../../engine/config';
import { formatDecimal, formatDuration, formatNumber, formatPercent } from '../../engine/format';
import {
  getActiveBossId,
  areBeeUpgradesUnlocked,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeDamage,
  getBeeDamagePctAtLevel,
  getBeeDps,
  getAppleButterflyChanceAtLevel,
  getBenchButterflyChanceAtLevel,
  getBossRequiredDps,
  getButterflyChance,
  getButterflyStockCapacity,
  getEstimatedBossDps,
  getBarrelPearls,
  getMaxPearlCharges,
  getMaxPearlChargesAtLevel,
  getMillRecipeDurationSeconds,
  getMillSpeedMultiplier,
  getMillSpeedMultiplierAtLevel,
  getBeeSweepChanceAtLevel,
  getItemDurationSeconds,
  getMillAmberBonusPct,
  getMillDoubleChanceAtLevel,
  getOfflineMaxSeconds,
  getPendingAmberBreakdown,
  getRevealedMillGoods,
  getWheatPerFlourAtLevel,
  isMillUpgradeUnlocked,
  getPrestigeButterflyChanceAtLevel,
  getWaitingButterflyCount,
  getWatererPowerPctAtLevel,
  getWatererSurge,
  isBossDefeated,
  isBenchUpgradeRevealed,
  isHiveUnlocked,
  isItemActive,
  isMarketUnlocked,
  getSaleGoldBonusPct,
  isMillUnlocked,
  isOfflineModeUnlocked,
  isPrestigeUpgradeUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getVisibleCrops, observed } from './helpers';
import type { StatEntry } from './types';

export function getButterflyStats(state: GameState): StatEntry[] {
  const { butterfliesSeen, butterfliesCaught, itemsUsed } = state.lifetime;
  const prestigeOpen = isPrestigeUpgradeUnlocked(state, 'prestige_butterfly');
  const orchardOpen = isBenchUpgradeRevealed(state, 'apple_butterfly');
  const benchChance =
    getBenchButterflyChanceAtLevel(state.upgrades.butterfly_chance) +
    getAppleButterflyChanceAtLevel(state.upgrades.apple_butterfly);
  return [
    {
      label: 'Chance de Papillon',
      value: formatPercent(getButterflyChance(state)),
      help: 'Pour chaque culture fauchée, Abeille comprise. Un seul passe à la fois, en plus de ceux qui t’attendent : attrape-le pour gagner un objet.',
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
          (orchardOpen ? getAppleButterflyChanceAtLevel(UPGRADES.apple_butterfly.maxLevel) : 0) +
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

export function getBeeStats(state: GameState): StatEntry[] {
  const { bee_damage: damageLevel, bee_speed: speedLevel } = state.beeUpgrades;
  const interval = getBeeActionInterval(state);
  const upgradable = areBeeUpgradesUnlocked(state);
  return [
    {
      label: 'Dégâts de la Faucheuse',
      value: formatDecimal(getBeeDamage(state)),
      help: 'Une part de tes Dégâts de Faux.',
      boosted: isItemActive(state, 'wide_scythe'),
      sources: [{ label: 'Part de la Faux', value: `${getBeeDamagePctAtLevel(damageLevel)} %` }],
      max: upgradable
        ? `${getBeeDamagePctAtLevel(BEE_UPGRADES.bee_damage.maxLevel)} % de la Faux`
        : undefined,
    },
    {
      label: 'Cadence de la Faucheuse',
      value: interval === null ? 'Au repos' : `${formatDecimal(interval)} s`,
      help: 'Temps entre deux coups.',
      boosted: interval !== null && isItemActive(state, 'royal_nectar'),
      sources: [
        { label: 'Hors objets', value: `${formatDecimal(getBeeActionIntervalAtLevel(speedLevel))} s` },
      ],
      max: upgradable
        ? `${formatDecimal(getBeeActionIntervalAtLevel(BEE_UPGRADES.bee_speed.maxLevel))} s`
        : undefined,
    },
    {
      label: 'DPS de la Faucheuse',
      value: formatDecimal(getBeeDps(state)),
      help: 'Dégâts par seconde sur le champ, critiques compris.',
    },
    ...(isMillUpgradeUnlocked(state, 'mill_bee')
      ? [
          {
            label: 'Coup sur une voisine',
            value: formatPercent(getBeeSweepChanceAtLevel(state.millUpgrades.mill_bee)),
            help: 'Chance que l’Abeille touche aussi une culture mûre voisine. Non comptée dans le DPS.',
            sources: [{ label: MILL_UPGRADES.mill_bee.name, value: 'Moulin' }],
            max: formatPercent(getBeeSweepChanceAtLevel(MILL_UPGRADES.mill_bee.maxLevel)),
          },
        ]
      : []),
    ...(state.bees.waterer.unlocked ? getWatererStats(state) : []),
  ];
}

function getWatererStats(state: GameState): StatEntry[] {
  const { waterer_power: powerLevel, waterer_speed: speedLevel } = state.beeUpgrades;
  const interval = getBeeActionInterval(state, 'waterer');
  const upgradable = areBeeUpgradesUnlocked(state);
  return [
    {
      label: 'Arrosage de l’Arroseuse',
      value: `${formatDecimal(getWatererSurge(state))} s`,
      help: 'Pousse gagnée à chaque arrosage de l’Abeille Arroseuse. Elle mouille aussi le sol et profite de l’Éclaboussure.',
      sources: [{ label: 'Part de ton arrosage', value: `${getWatererPowerPctAtLevel(powerLevel)} %` }],
      max: upgradable
        ? `${getWatererPowerPctAtLevel(BEE_UPGRADES.waterer_power.maxLevel)} % de ton arrosage`
        : undefined,
    },
    {
      label: 'Cadence de l’Arroseuse',
      value: interval === null ? 'Au repos' : `${formatDecimal(interval)} s`,
      help: 'Temps entre deux arrosages.',
      boosted: interval !== null && isItemActive(state, 'royal_nectar'),
      sources: [
        {
          label: 'Hors objets',
          value: `${formatDecimal(getBeeActionIntervalAtLevel(speedLevel, 'waterer'))} s`,
        },
      ],
      max: upgradable
        ? `${formatDecimal(getBeeActionIntervalAtLevel(BEE_UPGRADES.waterer_speed.maxLevel, 'waterer'))} s`
        : undefined,
    },
  ];
}

export function getDewStats(state: GameState): StatEntry[] {
  const charges = getMaxPearlCharges(state);
  return [
    {
      label: 'Une Perle toutes les',
      value: formatDuration(PEARL_INTERVAL_SECONDS),
      help: 'La fiole se remplit seule, même hors ligne.',
      sources: [
        {
          label: 'Au plus par heure',
          value: formatDecimal((3600 / PEARL_INTERVAL_SECONDS) * PEARL_AMOUNT_PER_CHARGE),
        },
      ],
    },
    {
      label: 'Réserve de la fiole',
      value: formatNumber(charges),
      help: 'Une fois pleine, elle s’arrête jusqu’à la récolte.',
      sources: [
        { label: 'Base', value: formatNumber(getMaxPearlChargesAtLevel(0)) },
        { label: 'Boutique', value: `+${charges - getMaxPearlChargesAtLevel(0)}` },
        { label: 'Pleine en', value: formatDuration(charges * PEARL_INTERVAL_SECONDS) },
      ],
      max: formatNumber(getMaxPearlChargesAtLevel(SHOP_UPGRADES.shop_capacity.maxLevel)),
    },
    {
      label: 'Tonneau de Rosée',
      value: `${getBarrelPearls(state)}/${BARREL_MAX_PEARLS}`,
      help: 'Sur le champ, près du chemin. Il se remplit lentement, même hors ligne.',
      sources: [
        { label: 'Plein en', value: formatDuration(BARREL_FILL_SECONDS) },
        { label: 'Une Perle toutes les', value: formatDuration(BARREL_FILL_SECONDS / BARREL_MAX_PEARLS) },
      ],
    },
    {
      label: 'Perles récoltées',
      value: formatNumber(state.totalPearls),
      help: 'Depuis le début de la partie.',
    },
  ];
}

export function getPrestigeStats(state: GameState): StatEntry[] {
  const pending = getPendingAmberBreakdown(state);
  return [
    {
      label: 'Ambre en attente',
      value: `+${formatNumber(pending.total)}`,
      help: 'Ce que rapporterait un Prestige maintenant.',
      sources: [
        { label: `Vague ${state.maxWaveUnlocked} atteinte`, value: `+${formatDecimal(pending.wavePart)}` },
        { label: 'Récoltes du cycle', value: `+${formatDecimal(pending.volumePart)}` },
        ...(isMillUpgradeUnlocked(state, 'mill_amber')
          ? [
              {
                label: `${MILL_UPGRADES.mill_amber.name} (max +${getMillAmberBonusPct(MILL_UPGRADES.mill_amber.maxLevel)} %)`,
                value: `+${pending.banquetPct} %`,
              },
            ]
          : []),
        ...(pending.nextWaveGain !== null
          ? [
              {
                label: `Avec la Vague ${state.maxWaveUnlocked + 1}`,
                value: `+${formatNumber(pending.total + pending.nextWaveGain)}`,
              },
            ]
          : []),
      ],
    },
    {
      label: 'Prestiges',
      value: formatNumber(state.prestigeCount),
      help: 'Nombre de fois où tu as recommencé un cycle.',
    },
    {
      label: 'Ambre gagné',
      value: formatNumber(state.totalAmber),
      help: 'Depuis le début de la partie.',
    },
  ];
}

export function getMillStats(state: GameState): StatEntry[] {
  const speed = getMillSpeedMultiplier(state);
  return [
    {
      label: 'Vitesse du Moulin',
      value: `×${formatDecimal(speed)}`,
      help: 'Accélère tous les postes.',
      sources: [{ label: MILL_UPGRADES.mill_speed.name, value: `×${formatDecimal(speed)}` }],
      max: `×${formatDecimal(getMillSpeedMultiplierAtLevel(MILL_UPGRADES.mill_speed.maxLevel))}`,
    },
    {
      label: 'Blé par Farine',
      value: formatNumber(getWheatPerFlourAtLevel(state.millUpgrades.mill_saving)),
      help: 'Blé utilisé pour chaque Farine.',
      sources: [{ label: MILL_UPGRADES.mill_saving.name, value: `−${getWheatPerFlourAtLevel(0) - getWheatPerFlourAtLevel(state.millUpgrades.mill_saving)}` }],
      max: formatNumber(getWheatPerFlourAtLevel(MILL_UPGRADES.mill_saving.maxLevel)),
    },
    ...(isMillUpgradeUnlocked(state, 'mill_double')
      ? [
          {
            label: 'Production doublée',
            value: formatPercent(getMillDoubleChanceAtLevel(state.millUpgrades.mill_double)),
            help: 'Chance de fabriquer deux produits au lieu d’un, tous postes compris.',
            sources: [{ label: MILL_UPGRADES.mill_double.name, value: 'Moulin' }],
            max: formatPercent(getMillDoubleChanceAtLevel(MILL_UPGRADES.mill_double.maxLevel)),
          },
        ]
      : []),
    ...getRevealedMillGoods(state).flatMap((id): StatEntry[] => {
      const { shortName } = MILL_GOODS[id];
      const seconds = getMillRecipeDurationSeconds(state, id);
      return [
        {
          label: `${shortName} par minute`,
          value: formatDecimal(60 / seconds),
          help: 'Poste en marche, hors production doublée.',
          sources: [{ label: 'Temps par unité', value: `${formatDecimal(seconds)} s` }],
        },
        {
          label: `Total : ${shortName}`,
          value: formatNumber(state.totalMillGoods[id]),
          help: 'Depuis le début de la partie.',
        },
      ];
    }),
  ];
}

export function getRecordStats(state: GameState): StatEntry[] {
  const { activeSeconds, offlineSeconds } = state.lifetime;
  const stats: StatEntry[] = [
    {
      label: 'Temps de jeu',
      value: formatDuration(Math.floor(activeSeconds)),
      help: 'Jeu ouvert à l’écran, depuis que le jeu le compte.',
    },
  ];
  if (isOfflineModeUnlocked(state)) {
    stats.push({
      label: 'Temps hors ligne',
      value: formatDuration(offlineSeconds),
      help: 'Absences pendant lesquelles la ferme a travaillé.',
      sources: [
        { label: 'Bilan à partir de', value: formatDuration(OFFLINE_REPORT_MIN_SECONDS) },
        { label: 'Au plus par absence', value: formatDuration(getOfflineMaxSeconds(state)) },
      ],
    });
  }
  stats.push({
    label: 'Boss vaincus',
    value: `${state.defeatedBosses.length} / ${BOSS_ORDER.length}`,
    help: 'Chaque Boss ouvre un nouveau lieu ou un nouveau système.',
  });
  const bossId = getActiveBossId(state);
  if (!isBossDefeated(state, bossId)) {
    stats.push({
      label: 'DPS pour le prochain Boss',
      value: formatDecimal(getBossRequiredDps(bossId)),
      help: `${BOSSES[bossId].name} : dégâts par seconde nécessaires pour gagner.`,
      sources: [
        { label: 'Ton DPS, pouce maintenu', value: formatDecimal(getEstimatedBossDps(state)) },
      ],
    });
  }
  stats.push(
    {
      label: 'Plants récoltés',
      value: formatNumber(state.totalReaped),
      help: 'Depuis le début de la partie, Abeille comprise.',
    },
    ...(isMarketUnlocked(state)
      ? [
          {
            label: 'Bonus de vente',
            value: `+${getSaleGoldBonusPct(state.upgrades.sale_gold)} %`,
            help: 'Or gagné en plus à chaque vente au Marché.',
            sources: [{ label: UPGRADES.sale_gold.name, value: 'Établi' }],
            max: `+${getSaleGoldBonusPct(UPGRADES.sale_gold.maxLevel)} %`,
          },
        ]
      : []),
    ...getVisibleCrops(state).map((crop) => ({
      label: `Récolte totale : ${CROPS[crop].shortName}`,
      value: formatNumber(state.totalCrops[crop]),
      help: 'Depuis le début de la partie.',
      sources: [{ label: 'Ce cycle', value: formatNumber(state.runCropsHarvested[crop]) }],
    })),
  );
  if (isMillUnlocked(state) || state.lifetime.strikes > 0) {
    stats.push({
      label: 'Coups de Faux',
      value: formatNumber(state.lifetime.strikes),
      help: 'Sur le champ, Abeille comprise, depuis que le jeu les compte.',
    });
  }
  return stats;
}
