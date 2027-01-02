/** Stats of the tools in hand: scythe and water. */
import {
  ACTIVE_ITEMS,
  BASE_WATER_SURGE_SECONDS,
  BENCH_FAMILIES,
  BOSS_SKILL_FACTOR,
  CROPS,
  FRENZY_GROWTH_MULTIPLIER,
  MARKET_UPGRADES,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  RELENTLESS_HIT_BONUS,
  UPGRADES,
  VILLAGE_BUILDINGS,
} from '../../engine/config';
import { formatDecimal, formatPercent } from '../../engine/format';
import {
  getBloomSplashFraction,
  getBenchCritChanceAtLevel,
  getBenchCritPowerAtLevel,
  getCritChance,
  getCritChanceAtLevel,
  getCritMultiplier,
  getCritMultiplierAtLevel,
  getDampSoilBonusPct,
  getEstimatedBossDps,
  getExpectedCritFactor,
  getGlowMultipliers,
  getGrowthSpeedMultiplier,
  getMarketBladeMultiplierAtLevel,
  getMillBladeMultiplierAtLevel,
  getMillGrowthBonusPct,
  getPrestigeDamageBonusPct,
  getPrestigeSplashRatioAtLevel,
  getPrestigeSweepBonusPct,
  getPrestigeWaterBonusPct,
  getRelentlessMaxBonusAtLevel,
  getScytheDamage,
  getBenchDamage,
  getScytheSweepRadiusPx,
  getShopDamageBonusPct,
  getShopWaterBonusPct,
  getSpringBonusPct,
  getTrophyMultiplier,
  getBenchWaterBonusPct,
  getWaterSplashRatio,
  getWaterSplashRatioAtLevel,
  getWaterSurge,
  getWetGrowthMultiplier,
  getWetnessDecayPerSecond,
  getWideCutChanceAtLevel,
  isBeeActive,
  isBenchUpgradeRevealed,
  isBenchUpgradeUnlocked,
  getFrenzyMultiplier,
  isFrenzyActive,
  isItemActive,
  isMarketUnlocked,
  isMillUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeTierUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
  isShopUnlocked,
  getVillageEffectPct,
  getVillageLevel,
  getThunderChanceAtLevel,
  areTalentsUnlocked,
  getTalentBonus,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { bonus, getVisibleCrops, itemLine, lines, observed, times } from './helpers';
import type { StatEntry } from './types';

const NO_WATER = Object.fromEntries(BENCH_FAMILIES.water_power.map((id) => [id, 0]));

export function getScytheStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades, shopUpgrades, millUpgrades, lifetime } = state;
  const damage = getScytheDamage(state);
  const wide = isItemActive(state, 'wide_scythe');
  const stats: StatEntry[] = [
    {
      label: 'Dégâts de Faux',
      value: formatDecimal(damage),
      help: 'PV retirés à chaque coup, sur le champ et contre les Boss.',
      boosted: wide,
      sources: lines(
        { label: 'Établi', value: formatDecimal(getBenchDamage(state)) },
        areTalentsUnlocked(state) && { label: 'Talents', value: bonus(getTalentBonus(state, 'scytheBasePct')) },
        isMillUnlocked(state) && {
          label: MILL_UPGRADES.mill_blade.name,
          value: times(getMillBladeMultiplierAtLevel(millUpgrades.mill_blade)),
        },
        isMarketUnlocked(state) && {
          label: MARKET_UPGRADES.market_blade.name,
          value: times(getMarketBladeMultiplierAtLevel(state.marketUpgrades.market_blade)),
        },
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeDamageBonusPct(prestigeUpgrades.prestige_damage)),
        },
        isShopUnlocked(state) && {
          label: 'Boutique',
          value: bonus(getShopDamageBonusPct(shopUpgrades.shop_damage)),
        },
        isPrestigeUnlocked(state) && {
          label: 'Aura d’Ambre',
          value: times(getGlowMultipliers(state.totalAmber).damage),
        },
        getVillageLevel(state, 'forge') > 0 && {
          label: VILLAGE_BUILDINGS.forge.name,
          value: bonus(getVillageEffectPct(state, 'forge')),
        },
        getTrophyMultiplier(state) > 1 && {
          label: 'Trophées de Boss',
          value: times(getTrophyMultiplier(state)),
        },
        itemLine(state, 'wide_scythe', times(ACTIVE_ITEMS.wide_scythe.damageMultiplier ?? 1)),
      ),
    },
    {
      label: 'Portée du pouce',
      value: `${formatDecimal(getScytheSweepRadiusPx(state, 1))} case`,
      help: 'Rayon touché autour du doigt. La Faux de l’Établi l’agrandit à certains niveaux.',
      boosted: wide,
      sources: lines(
        isPrestigeTierUnlocked(state, 2) && {
          label: `Prestige (max ${bonus(getPrestigeSweepBonusPct(PRESTIGE_UPGRADES.prestige_sweep.maxLevel))})`,
          value: bonus(getPrestigeSweepBonusPct(prestigeUpgrades.prestige_sweep)),
        },
        itemLine(state, 'wide_scythe', times(ACTIVE_ITEMS.wide_scythe.radiusMultiplier ?? 1)),
      ),
    },
  ];
  if (isBenchUpgradeRevealed(state, 'relentless')) {
    stats.push({
      label: UPGRADES.relentless.name,
      value: `+${formatPercent(getRelentlessMaxBonusAtLevel(upgrades.relentless))}`,
      help: `Chaque coup sur la même cible ajoute ${formatPercent(RELENTLESS_HIT_BONUS)} de dégâts, jusqu’à ce total. Vaut aussi contre les Boss, pas pour l’Abeille.`,
      max: `+${formatPercent(getRelentlessMaxBonusAtLevel(UPGRADES.relentless.maxLevel))}`,
    });
  }
  if (isMillUpgradeUnlocked(state, 'mill_wide_cut')) {
    stats.push({
      label: MILL_UPGRADES.mill_wide_cut.name,
      value: formatPercent(getWideCutChanceAtLevel(millUpgrades.mill_wide_cut)),
      help: 'Chance qu’un de tes coups touche aussi une culture mûre voisine.',
      max: formatPercent(getWideCutChanceAtLevel(MILL_UPGRADES.mill_wide_cut.maxLevel)),
    });
  }
  if (isMillUnlocked(state) || isBenchUpgradeUnlocked(state, 'crit_chance')) {
    stats.push(
      {
        label: 'Chance de Coup Critique',
        value: formatPercent(getCritChance(state)),
        help: 'Chance qu’un coup de Faux, ou de l’Abeille, soit critique.',
        sources: lines(
          { label: 'Établi', value: formatPercent(getBenchCritChanceAtLevel(upgrades.crit_chance)) },
          isMillUnlocked(state) && {
            label: 'Moulin',
            value: formatPercent(getCritChanceAtLevel(millUpgrades.mill_crit)),
          },
          { label: 'Critiques sur le champ', value: observed(lifetime.crits, lifetime.strikes) },
        ),
        max: formatPercent(
          getBenchCritChanceAtLevel(UPGRADES.crit_chance.maxLevel) +
            getCritChanceAtLevel(MILL_UPGRADES.mill_crit.maxLevel),
        ),
      },
      {
        label: 'Puissance Critique',
        value: times(getCritMultiplier(state)),
        help: 'Multiplie les dégâts d’un coup critique.',
        sources: lines(
          { label: 'Base', value: times(getCritMultiplierAtLevel(0)) },
          { label: 'Établi', value: `+${formatDecimal(getBenchCritPowerAtLevel(upgrades.crit_power))}` },
          isMillUnlocked(state) && {
            label: 'Moulin',
            value: `+${formatDecimal(
              getCritMultiplierAtLevel(millUpgrades.mill_crit_dmg) - getCritMultiplierAtLevel(0),
            )}`,
          },
        ),
        max: times(
          getCritMultiplierAtLevel(MILL_UPGRADES.mill_crit_dmg.maxLevel) +
            getBenchCritPowerAtLevel(UPGRADES.crit_power.maxLevel),
        ),
      },
      ...(isMillUpgradeUnlocked(state, 'mill_thunder')
        ? [
            {
              label: MILL_UPGRADES.mill_thunder.name,
              value: formatPercent(getThunderChanceAtLevel(millUpgrades.mill_thunder)),
              help: 'Chance qu’un coup critique compte double.',
              max: formatPercent(getThunderChanceAtLevel(MILL_UPGRADES.mill_thunder.maxLevel)),
            },
          ]
        : []),
      {
        label: 'Dégâts moyens par coup',
        value: formatDecimal(damage * getExpectedCritFactor(state)),
        help: 'Moyenne en comptant les coups critiques.',
      },
    );
  }
  stats.push(
    {
      label: 'DPS Boss, pouce maintenu',
      value: formatDecimal(getEstimatedBossDps(state)),
      help: 'Dégâts par seconde en gardant le doigt posé, critiques et Acharnement compris.',
      boosted: wide,
    },
    {
      label: 'DPS Boss, en visant bien',
      value: formatDecimal(getEstimatedBossDps(state) * BOSS_SKILL_FACTOR),
      help: 'Dégâts par seconde en touchant les points faibles.',
      boosted: wide,
    },
  );
  return stats;
}

export function getWaterStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades, shopUpgrades } = state;
  const speed = getGrowthSpeedMultiplier(state);
  const dryBench = { ...state, upgrades: { ...upgrades, ...NO_WATER } };
  const sunny = isItemActive(state, 'sun_hourglass');
  const nectarHelps = isItemActive(state, 'royal_nectar') && !isBeeActive(state);
  const splashPrestige = getPrestigeSplashRatioAtLevel(prestigeUpgrades.prestige_splash);
  const stats: StatEntry[] = [
    {
      label: 'Puissance d’arrosage',
      value: `${formatDecimal(getWaterSurge(state))} s`,
      help: 'Temps de pousse gagné à chaque arrosage.',
      boosted: sunny || nectarHelps || isFrenzyActive(state),
      sources: lines(
        { label: 'Base', value: `${formatDecimal(BASE_WATER_SURGE_SECONDS)} s` },
        { label: 'Établi', value: bonus(getBenchWaterBonusPct(state)) },
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeWaterBonusPct(prestigeUpgrades.prestige_water)),
        },
        isPrestigeUpgradeUnlocked(state, 'prestige_spring') && {
          label: PRESTIGE_UPGRADES.prestige_spring.name,
          value: bonus(getSpringBonusPct(prestigeUpgrades.prestige_spring)),
        },
        isShopUnlocked(state) && {
          label: 'Boutique',
          value: bonus(getShopWaterBonusPct(shopUpgrades.shop_water)),
        },
        getVillageLevel(state, 'well') > 0 && {
          label: VILLAGE_BUILDINGS.well.name,
          value: bonus(getVillageEffectPct(state, 'well')),
        },
        isMillUpgradeUnlocked(state, 'mill_growth') && {
          label: MILL_UPGRADES.mill_growth.name,
          value: bonus(getMillGrowthBonusPct(state.millUpgrades.mill_growth)),
        },
        itemLine(state, 'sun_hourglass', times(ACTIVE_ITEMS.sun_hourglass.growthMultiplier ?? 1)),
        isFrenzyActive(state) && { label: 'Frénésie', value: times(getFrenzyMultiplier(state, FRENZY_GROWTH_MULTIPLIER)) },
        nectarHelps && {
          label: ACTIVE_ITEMS.royal_nectar.name,
          value: times(ACTIVE_ITEMS.royal_nectar.waterFallbackMultiplier ?? 1),
        },
      ),
    },
    {
      label: 'Pousse sur sol humide',
      value: times(getWetGrowthMultiplier(state)),
      help: `Vitesse de pousse juste après l’arrosage. L’effet baisse, puis disparaît en ${formatDecimal(
        1 / getWetnessDecayPerSecond(state),
        1,
      )} s.`,
      sources: [
        {
          label: 'Base',
          value: times(
            getWetGrowthMultiplier(dryBench),
          ),
        },
        {
          label: 'Établi',
          value: `+${formatDecimal(
            getWetGrowthMultiplier(state) -
              getWetGrowthMultiplier(dryBench),
          )}`,
        },
        ...(isMillUpgradeUnlocked(state, 'mill_damp_soil')
          ? [
              {
                label: `${MILL_UPGRADES.mill_damp_soil.name}, durée (max +${getDampSoilBonusPct(MILL_UPGRADES.mill_damp_soil.maxLevel)} %)`,
                value: `+${getDampSoilBonusPct(state.millUpgrades.mill_damp_soil)} %`,
              },
            ]
          : []),
      ],
    },
    {
      label: 'Éclaboussure',
      value: formatPercent(getWaterSplashRatio(state)),
      help: 'Part de l’arrosage qui profite aussi aux cases voisines.',
      sources: lines(
        { label: 'Établi', value: formatPercent(getWaterSplashRatioAtLevel(upgrades.water_splash)) },
        splashPrestige > 0 && { label: 'Prestige', value: formatPercent(splashPrestige) },
      ),
      max: formatPercent(
        getWaterSplashRatioAtLevel(UPGRADES.water_splash.maxLevel) +
          (isPrestigeTierUnlocked(state, 2)
            ? getPrestigeSplashRatioAtLevel(PRESTIGE_UPGRADES.prestige_splash.maxLevel)
            : 0),
      ),
    },
    {
      label: 'Éclosion en chaîne',
      value: formatPercent(getBloomSplashFraction(state)),
      help: 'Pousse donnée aux voisines quand une culture arrosée mûrit. Dépend de l’Éclaboussure.',
    },
  ];
  for (const crop of getVisibleCrops(state)) {
    stats.push({
      label: `Pousse : ${CROPS[crop].shortName}`,
      value: `${formatDecimal(CROPS[crop].growthSeconds / speed)} s`,
      help: 'Temps pour mûrir sans arrosage.',
      boosted: sunny || isFrenzyActive(state),
      sources: lines(
        { label: 'Base', value: `${formatDecimal(CROPS[crop].growthSeconds)} s` },
        isMillUpgradeUnlocked(state, 'mill_growth') && {
          label: `${MILL_UPGRADES.mill_growth.name} : vitesse`,
          value: `${bonus(getMillGrowthBonusPct(state.millUpgrades.mill_growth))} (max ${bonus(
            getMillGrowthBonusPct(MILL_UPGRADES.mill_growth.maxLevel),
          )})`,
        },
      ),
    });
  }
  return stats;
}
