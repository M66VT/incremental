/** Stats of the places around the field: Dew, Prestige, Market and Mill. */
import {
  CLOVER_PIECES,
  CROPS,
  MILL_GOODS,
  MARKET_UPGRADES,
  MILL_UPGRADES,
  PEARL_AMOUNT_PER_CHARGE,
  PEARL_INTERVAL_SECONDS,
  PRESTIGE_AMBER_STEP_PCT,
  PRESTIGE_UPGRADES,
  SHOP_UPGRADES,
  TALENT_CHANCE_MAX,
  VILLAGE_BUILDINGS,
  VILLAGE_MAX_LEVEL,
} from '../../engine/config';
import { formatDecimal, formatDuration, formatNumber, formatPercent } from '../../engine/format';
import {
  areTalentsUnlocked,
  getGardenTalentBonusPct,
  getMillCloverBonusPct,
  getShopTalentChanceAtLevel,
  getTalentChance,
  getVillageLevel,
  getWellPearlCharges,
  isVillageUnlocked,
  getAmberBonusPct,
  getCropSellPrice,
  getGlowMultipliers,
  getMaxPearlCharges,
  getMaxPearlChargesAtLevel,
  getMillAmberBonusPct,
  getMillDoubleChanceAtLevel,
  getMillRecipeDurationSeconds,
  getMillVatSizeAtLevel,
  getMillSpeedMultiplier,
  getMillSpeedMultiplierAtLevel,
  getPendingAmberBreakdown,
  getRememberedLevels,
  getRevealedMillGoods,
  getSaleGoldBonusPct,
  getVillageEffectPct,
  getSaleMultiplierAtLevels,
  getShopGoldBonusPct,
  getWheatPerFlourAtLevel,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
  getAmberRipenSeconds,
  getMillInfusionBonusPct,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { bonus, getVillageRoom, getVisibleCrops, lines, times } from './helpers';
import type { StatEntry } from './types';

/** Amber bonus with these levels, once the Village has done all it can. */
function getBestAmberPct(state: GameState, full: GameState): number {
  return (1 + getAmberBonusPct(full) / 100) * getVillageRoom(state, 'shrine') * 100 - 100;
}

export function getDewStats(state: GameState): StatEntry[] {
  const charges = getMaxPearlCharges(state);
  const shop = state.shopUpgrades;
  const well = getVillageLevel(state, 'well');
  const garden = getVillageEffectPct(state, 'garden');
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
        { label: 'Boutique', value: `+${getMaxPearlChargesAtLevel(shop.shop_capacity) - getMaxPearlChargesAtLevel(0)}` },
        ...(well > 0 ? [{ label: VILLAGE_BUILDINGS.well.name, value: `+${getWellPearlCharges(well)}` }] : []),
        { label: 'Pleine en', value: formatDuration(charges * PEARL_INTERVAL_SECONDS) },
      ],
      max: formatNumber(
        getMaxPearlChargesAtLevel(SHOP_UPGRADES.shop_capacity.maxLevel) +
          (isVillageUnlocked(state) ? getWellPearlCharges(VILLAGE_MAX_LEVEL) : 0),
      ),
    },
    {
      label: 'Perles récoltées',
      value: formatNumber(state.totalPearls),
      help: 'Depuis le début de la partie.',
    },
    ...(areTalentsUnlocked(state)
      ? [
          {
            label: 'Chance de morceau de trèfle',
            value: formatPercent(getTalentChance(state)),
            help: `Tirée à chaque fois que tu vides la fiole. Une réussite donne autant de morceaux que la fiole contenait de Perles. ${CLOVER_PIECES} morceaux forment un Trèfle de talent.`,
            sources: lines(
              { label: 'Boutique', value: formatPercent(getShopTalentChanceAtLevel(shop.shop_talent)) },
              isMillUpgradeUnlocked(state, 'mill_clover') && {
                label: `${MILL_UPGRADES.mill_clover.name} (Moulin)`,
                value: bonus(getMillCloverBonusPct(state.millUpgrades.mill_clover)),
              },
              garden > 0 && {
                label: VILLAGE_BUILDINGS.garden.name,
                value: bonus(getGardenTalentBonusPct(garden)),
              },
            ),
            max: formatPercent(TALENT_CHANCE_MAX),
          },
          {
            label: 'Trèfles de talent complétés',
            value: formatNumber(state.totalTalentPoints),
            help: 'Depuis le début de la partie, même dépensés.',
            sources: [{ label: 'Morceaux du prochain', value: `${state.cloverPieces}/${CLOVER_PIECES}` }],
          },
        ]
      : []),
  ];
}

export function getPrestigeStats(state: GameState): StatEntry[] {
  const pending = getPendingAmberBreakdown(state);
  const glow = getGlowMultipliers(state.totalAmber);
  const next = getGlowMultipliers(state.totalAmber + pending.total);
  const infusionOpen = isMillUpgradeUnlocked(state, 'mill_infusion');
  const banquetOpen = isMillUpgradeUnlocked(state, 'mill_amber');
  const shrine = getVillageEffectPct(state, 'shrine');
  const pureOpen = isPrestigeUpgradeUnlocked(state, 'prestige_amber');
  return [
    {
      label: 'Aura d’Ambre : dégâts',
      value: times(glow.damage),
      help: 'Donnée par tout l’Ambre gagné depuis le début, même dépensé.',
      sources: [{ label: 'Après un Prestige maintenant', value: times(next.damage) }],
    },
    {
      label: 'Aura d’Ambre : récolte',
      value: times(glow.harvest),
      help: 'Donnée par tout l’Ambre gagné depuis le début, même dépensé.',
      sources: [{ label: 'Après un Prestige maintenant', value: times(next.harvest) }],
    },
    {
      label: 'Ambre en attente',
      value: `+${formatNumber(pending.total)}`,
      help: 'Ce que rapporterait un Prestige maintenant.',
      sources: lines(
        { label: 'Nouvelles vagues', value: `+${formatNumber(pending.newPart)}` },
        state.harvestedDepth > 0 && {
          label: `Vagues déjà récompensées (mûres à ${Math.floor(pending.ripeness * 100)} %)`,
          value: `+${formatNumber(pending.knownPart)}`,
        },
        pending.bonusPct > 0 && { label: 'Bonus d’Ambre', value: `+${formatDecimal(pending.bonusPct)} %` },
        pending.nextWaveGain !== null && {
          label: `Avec la Vague ${state.maxWaveUnlocked + 1}`,
          value: `+${formatNumber(pending.total + pending.nextWaveGain)}`,
        },
      ),
    },
    {
      label: 'Mûrissement de l’Ambre',
      value: formatDuration(getAmberRipenSeconds(state)),
      help: 'Temps pour que les vagues déjà récompensées redonnent tout leur Ambre, même absent.',
      sources: lines(
        infusionOpen && {
          label: `${MILL_UPGRADES.mill_infusion.name} (Moulin)`,
          value: bonus(getMillInfusionBonusPct(state.millUpgrades.mill_infusion)),
        },
      ),
    },
    ...(banquetOpen || pureOpen || shrine > 0
      ? [
          {
            label: 'Bonus d’Ambre',
            value: `+${formatDecimal(getAmberBonusPct(state))} %`,
            help: 'Ambre en plus à chaque Prestige. Ces bonus se multiplient.',
            sources: lines(
              banquetOpen && {
                label: `${MILL_UPGRADES.mill_amber.name} (Moulin)`,
                value: bonus(getMillAmberBonusPct(state.millUpgrades.mill_amber)),
              },
              shrine > 0 && { label: `${VILLAGE_BUILDINGS.shrine.name} (Village)`, value: bonus(shrine) },
              pureOpen && {
                label: `${PRESTIGE_UPGRADES.prestige_amber.name} (Prestige)`,
                value: bonus(state.prestigeUpgrades.prestige_amber * PRESTIGE_AMBER_STEP_PCT),
              },
            ),
            max: `+${formatDecimal(
              getBestAmberPct(state, {
                ...state,
                millUpgrades: {
                  ...state.millUpgrades,
                  mill_amber: banquetOpen ? MILL_UPGRADES.mill_amber.maxLevel : 0,
                },
                prestigeUpgrades: {
                  ...state.prestigeUpgrades,
                  prestige_amber: pureOpen ? PRESTIGE_UPGRADES.prestige_amber.maxLevel : 0,
                },
              }),
            )} %`,
          },
        ]
      : []),
    ...(isPrestigeUpgradeUnlocked(state, 'prestige_memory')
      ? [
          {
            label: PRESTIGE_UPGRADES.prestige_memory.name,
            value: `${getRememberedLevels(state)} niv.`,
            help: 'Niveaux de chaque amélioration de l’Établi gardés après un Prestige, toutes ses cultures réunies.',
            max: `${getRememberedLevels({
              ...state,
              prestigeUpgrades: {
                ...state.prestigeUpgrades,
                prestige_memory: PRESTIGE_UPGRADES.prestige_memory.maxLevel,
                prestige_long_memory: isPrestigeUpgradeUnlocked(state, 'prestige_long_memory')
                  ? PRESTIGE_UPGRADES.prestige_long_memory.maxLevel
                  : 0,
              },
            })} niv.`,
          },
        ]
      : []),
    {
      label: 'Prestiges',
      value: formatNumber(state.prestigeCount),
      help: 'Nombre de fois où tu as recommencé un cycle.',
    },
    {
      label: 'Ambre gagné',
      value: formatNumber(state.totalAmber),
      help: 'Depuis le début de la partie. Il nourrit l’Aura.',
    },
  ];
}

export function getMarketStats(state: GameState): StatEntry[] {
  const { market_sale: marketLevel } = state.marketUpgrades;
  const { shop_gold: shopLevel } = state.shopUpgrades;
  return [
    {
      label: 'Bonus de vente',
      value: times(getSaleMultiplierAtLevels(marketLevel, shopLevel)),
      help: 'Multiplie l’Or de chaque vente.',
      sources: [
        { label: MARKET_UPGRADES.market_sale.name, value: bonus(getSaleGoldBonusPct(marketLevel)) },
        { label: 'Boutique', value: bonus(getShopGoldBonusPct(shopLevel)) },
      ],
      max: times(
        getSaleMultiplierAtLevels(MARKET_UPGRADES.market_sale.maxLevel, SHOP_UPGRADES.shop_gold.maxLevel),
      ),
    },
    ...getVisibleCrops(state).map((crop) => ({
      label: `Prix : ${CROPS[crop].shortName}`,
      value: `${formatDecimal(getCropSellPrice(state, crop))} Or`,
      help: 'Or gagné pour une unité vendue.',
      sources: [{ label: 'Base', value: `${formatDecimal(CROPS[crop].sellPrice)} Or` }],
    })),
    {
      label: 'Or gagné',
      value: formatNumber(state.totalGold),
      help: 'Depuis le début de la partie. L’Or reste après un Prestige.',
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
            help: 'Chance qu’une fournée donne deux fois plus, tous postes compris.',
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
          label: `${shortName} par heure`,
          value: formatDecimal((3600 / seconds) * getMillVatSizeAtLevel(state.millUpgrades.mill_vat)),
          help: 'Poste en marche, fournées pleines, hors production doublée.',
          sources: [{ label: 'Temps par fournée', value: formatDuration(seconds) }],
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
