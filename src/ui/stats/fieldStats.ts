/** Stats of what the player does: scythe, water and harvest. */
import {
  ACTIVE_ITEMS,
  BASE_WATER_SURGE_SECONDS,
  BOSS_FAST_STRIKES_PER_SECOND,
  CROPS,
  HARVEST_COMBO_MAX_BONUS,
  HARVEST_COMBO_WINDOW_SECONDS,
  MILL_UPGRADES,
  PRESTIGE_UPGRADES,
  RELENTLESS_HIT_BONUS,
  UPGRADES,
} from '../../engine/config';
import { formatDecimal, formatNumber, formatPercent } from '../../engine/format';
import {
  getAppleCritChanceAtLevel,
  getAppleCritDamageAtLevel,
  getAppleXpBonusPct,
  getBaseHarvestYield,
  getBaseHarvestYieldAtLevel,
  getBladeTemperBonusPct,
  getBloomSplashFraction,
  getComboStepBonusPctAtLevel,
  getComboWindowBonusPct,
  getComboWindowSeconds,
  getCritChance,
  getCritChanceAtLevel,
  getCritMultiplier,
  getCritMultiplierAtLevel,
  getDampSoilBonusPct,
  getEstimatedBossDps,
  getExpectedCritFactor,
  getExpectedHarvestYield,
  getGrowthSpeedMultiplier,
  getHarvestXp,
  getMillGrowthBonusPct,
  getOrchardHarvestBonusPct,
  getPrestigeDamageBonusPct,
  getPrestigeSplashRatioAtLevel,
  getPrestigeSweepBonusPct,
  getPrestigeWaterBonusPct,
  getPrestigeXpBonusPct,
  getRelentlessMaxBonusAtLevel,
  getScytheDamage,
  getScytheDamageAtLevel,
  getScytheSweepRadiusPx,
  getShopDamageBonusPct,
  getShopWaterBonusPct,
  getWaterPowerBonusPct,
  getWaterSplashRatio,
  getWaterSplashRatioAtLevel,
  getWaterSurge,
  getWetGrowthMultiplier,
  getWetnessDecayPerSecond,
  getWideCutChanceAtLevel,
  getXpMultiplier,
  isBeeActive,
  isBenchUpgradeRevealed,
  isHarvestComboUnlocked,
  isItemActive,
  isMillUnlocked,
  isMillUpgradeUnlocked,
  isPrestigeTierUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { bonus, getVisibleCrops, itemLine, lines, observed, times } from './helpers';
import type { StatEntry } from './types';

export function getScytheStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades, shopUpgrades, millUpgrades, lifetime } = state;
  const damage = getScytheDamage(state);
  const bladePct = getBladeTemperBonusPct(upgrades.blade_temper);
  const wide = isItemActive(state, 'wide_scythe');
  const stats: StatEntry[] = [
    {
      label: 'Dégâts de Faux',
      value: formatDecimal(damage),
      help: 'PV retirés à chaque coup, sur le champ et contre les Boss.',
      boosted: wide,
      sources: lines(
        { label: 'Établi', value: formatDecimal(getScytheDamageAtLevel(upgrades.scythe_damage)) },
        bladePct > 0 && { label: UPGRADES.blade_temper.name, value: bonus(bladePct) },
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeDamageBonusPct(prestigeUpgrades.prestige_damage)),
        },
        isShopUnlocked(state) && {
          label: 'Boutique',
          value: bonus(getShopDamageBonusPct(shopUpgrades.shop_damage)),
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
  if (isBenchUpgradeRevealed(state, 'wide_cut')) {
    stats.push({
      label: UPGRADES.wide_cut.name,
      value: formatPercent(getWideCutChanceAtLevel(upgrades.wide_cut)),
      help: 'Chance qu’un de tes coups touche aussi une culture mûre voisine.',
      max: formatPercent(getWideCutChanceAtLevel(UPGRADES.wide_cut.maxLevel)),
    });
  }
  if (isMillUnlocked(state)) {
    const critBench = isBenchUpgradeRevealed(state, 'apple_crit');
    const critBenchMax = critBench ? UPGRADES.apple_crit.maxLevel : 0;
    stats.push(
      {
        label: 'Chance de Coup Critique',
        value: formatPercent(getCritChance(state)),
        help: 'Chance qu’un coup de Faux, ou de l’Abeille, soit critique.',
        sources: lines(
          { label: 'Moulin', value: formatPercent(getCritChanceAtLevel(millUpgrades.mill_crit)) },
          critBench && {
            label: 'Établi',
            value: formatPercent(getAppleCritChanceAtLevel(upgrades.apple_crit)),
          },
          { label: 'Critiques sur le champ', value: observed(lifetime.crits, lifetime.strikes) },
        ),
        max: formatPercent(
          getCritChanceAtLevel(MILL_UPGRADES.mill_crit.maxLevel) +
            getAppleCritChanceAtLevel(critBenchMax),
        ),
      },
      {
        label: 'Puissance Critique',
        value: times(getCritMultiplier(state)),
        help: 'Multiplie les dégâts d’un coup critique.',
        sources: lines(
          { label: 'Base', value: times(getCritMultiplierAtLevel(0)) },
          {
            label: 'Moulin',
            value: `+${formatDecimal(
              getCritMultiplierAtLevel(millUpgrades.mill_crit_dmg) - getCritMultiplierAtLevel(0),
            )}`,
          },
          critBench && {
            label: 'Établi',
            value: `+${formatDecimal(getAppleCritDamageAtLevel(upgrades.apple_crit))}`,
          },
        ),
        max: times(
          getCritMultiplierAtLevel(MILL_UPGRADES.mill_crit_dmg.maxLevel) +
            getAppleCritDamageAtLevel(critBenchMax),
        ),
      },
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
      label: 'DPS Boss, gestes rapides',
      value: formatDecimal(getEstimatedBossDps(state, BOSS_FAST_STRIKES_PER_SECOND)),
      help: `Dégâts par seconde à ${BOSS_FAST_STRIKES_PER_SECOND} coups par seconde.`,
      boosted: wide,
    },
  );
  return stats;
}

export function getWaterStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades, shopUpgrades } = state;
  const speed = getGrowthSpeedMultiplier(state);
  const sunny = isItemActive(state, 'sun_hourglass');
  const nectarHelps = isItemActive(state, 'royal_nectar') && !isBeeActive(state);
  const splashPrestige = getPrestigeSplashRatioAtLevel(prestigeUpgrades.prestige_splash);
  const stats: StatEntry[] = [
    {
      label: 'Puissance d’arrosage',
      value: `${formatDecimal(getWaterSurge(state))} s`,
      help: 'Temps de pousse gagné à chaque arrosage.',
      boosted: sunny || nectarHelps,
      sources: lines(
        { label: 'Base', value: `${formatDecimal(BASE_WATER_SURGE_SECONDS)} s` },
        { label: 'Établi', value: bonus(getWaterPowerBonusPct(upgrades.water_power)) },
        isPrestigeUnlocked(state) && {
          label: 'Prestige',
          value: bonus(getPrestigeWaterBonusPct(prestigeUpgrades.prestige_water)),
        },
        isShopUnlocked(state) && {
          label: 'Boutique',
          value: bonus(getShopWaterBonusPct(shopUpgrades.shop_water)),
        },
        itemLine(state, 'sun_hourglass', times(speed)),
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
            getWetGrowthMultiplier({ ...state, upgrades: { ...upgrades, water_power: 0 } }),
          ),
        },
        {
          label: 'Établi',
          value: `+${formatDecimal(
            getWetGrowthMultiplier(state) -
              getWetGrowthMultiplier({ ...state, upgrades: { ...upgrades, water_power: 0 } }),
          )}`,
        },
        ...(isBenchUpgradeRevealed(state, 'damp_soil')
          ? [
              {
                label: `${UPGRADES.damp_soil.name}, durée (max +${getDampSoilBonusPct(UPGRADES.damp_soil.maxLevel)} %)`,
                value: `+${getDampSoilBonusPct(upgrades.damp_soil)} %`,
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
      boosted: sunny,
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

export function getHarvestStats(state: GameState): StatEntry[] {
  const { upgrades, prestigeUpgrades } = state;
  const orchardPct = getOrchardHarvestBonusPct(upgrades.orchard_harvest);
  const stats: StatEntry[] = [
    {
      label: 'Quantité récoltée',
      value: times(getBaseHarvestYield(state)),
      help: 'Multiplie tout ce que tu récoltes. Les décimales donnent une chance d’obtenir +1.',
      sources: lines(
        { label: 'Établi', value: times(getBaseHarvestYieldAtLevel(upgrades.harvest_yield)) },
        orchardPct > 0 && { label: UPGRADES.orchard_harvest.name, value: bonus(orchardPct) },
      ),
      max:
        orchardPct > 0
          ? undefined
          : times(getBaseHarvestYieldAtLevel(UPGRADES.harvest_yield.maxLevel)),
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
        value: `+${formatDecimal(getComboStepBonusPctAtLevel(prestigeUpgrades.prestige_combo))} %`,
        help: 'Récolte en plus pour chaque case différente fauchée à la suite.',
        sources: [
          { label: 'Bonus total au plus', value: `+${formatPercent(HARVEST_COMBO_MAX_BONUS)}` },
          { label: 'Meilleur Combo', value: `×${formatNumber(state.bestCombo)}` },
        ],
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
    );
  }
  return stats;
}
