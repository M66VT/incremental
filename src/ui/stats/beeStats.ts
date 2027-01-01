/** Stats of the Hive, one group per bee. */
import {
  BEES,
  BEE_UPGRADES,
  CROPS,
  MILL_UPGRADES,
  PRESTIGE_BEE_STEP_PCT,
  PRESTIGE_UPGRADES,
  VILLAGE_BUILDINGS,
  getWaveCrops,
} from '../../engine/config';
import { formatDecimal, formatPercent } from '../../engine/format';
import {
  areBeeUpgradesUnlocked,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeCritChanceAtLevel,
  getBeeDamage,
  getBeeDamagePctAtLevel,
  getBeeDps,
  getBeePowerMultiplier,
  getBeeVigorBonusPct,
  getBeeSweepChanceAtLevel,
  getBeeZealChance,
  getGleanedCrops,
  getGleanerDoubleChanceAtLevel,
  getGleanerLureChanceAtLevel,
  getGleanerShareAtLevel,
  getQueenPowerPctAtLevel,
  getSwarmSpeedPct,
  getVillageEffectPct,
  getVillageLevel,
  getWatererDewChanceAtLevel,
  getWatererDropChanceAtLevel,
  getWatererPowerPctAtLevel,
  getWatererSurge,
  isBeeActive,
  isBeeUpgradeOpen,
  isItemActive,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
  getMillWaxBonusPct,
} from '../../engine/simulation';
import type { BeeUpgradeId, GameState } from '../../engine/types';
import { bonus, getVillageRoom, lines, times } from './helpers';
import type { StatEntry } from './types';

export function getBeeStats(state: GameState): StatEntry[] {
  const { bee_damage: damageLevel, bee_speed: speedLevel } = state.beeUpgrades;
  const interval = getBeeActionInterval(state);
  const upgradable = areBeeUpgradesUnlocked(state);
  const prestigeOpen = isPrestigeUpgradeUnlocked(state, 'prestige_bee');
  const waxOpen = isMillUpgradeUnlocked(state, 'mill_wax');
  const queenHere = state.bees.queen.unlocked;
  return [
    {
      label: 'Dégâts de la Faucheuse',
      value: formatDecimal(getBeeDamage(state)),
      help: 'Une part de tes Dégâts de Faux.',
      boosted: isItemActive(state, 'wide_scythe'),
      sources: lines(
        { label: 'Part de la Faux', value: `${getBeeDamagePctAtLevel(damageLevel)} %` },
        waxOpen && {
          label: MILL_UPGRADES.mill_wax.name,
          value: bonus(getMillWaxBonusPct(state.millUpgrades.mill_wax)),
        },
      ),
      max: upgradable
        ? `${Math.round(
            getBeeDamagePctAtLevel(BEE_UPGRADES.bee_damage.maxLevel) *
              (waxOpen ? 1 + getMillWaxBonusPct(MILL_UPGRADES.mill_wax.maxLevel) / 100 : 1),
          )} % de la Faux`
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
    ...chanceStat(state, 'bee_crit', getBeeCritChanceAtLevel, 'Critiques de la Faucheuse, en plus des tiens.'),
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
    ...(state.bees.gleaner.unlocked ? getGleanerStats(state) : []),
    ...(isPrestigeUpgradeUnlocked(state, 'prestige_zeal')
      ? [
          {
            label: PRESTIGE_UPGRADES.prestige_zeal.name,
            value: formatPercent(getBeeZealChance(state)),
            help: 'Chance que la Faucheuse ou l’Arroseuse agisse deux fois de suite. Non comptée dans le DPS.',
            max: formatPercent(
              getBeeZealChance({
                ...state,
                prestigeUpgrades: { ...state.prestigeUpgrades, prestige_zeal: PRESTIGE_UPGRADES.prestige_zeal.maxLevel },
              }),
            ),
          },
        ]
      : []),
    ...(isBeeUpgradeOpen(state, 'queen_swarm')
      ? [
          {
            label: BEE_UPGRADES.queen_swarm.name,
            value: `+${getSwarmSpeedPct(state.beeUpgrades.queen_swarm)} %`,
            help: 'Cadence de toutes les Abeilles, tant que la Reine est au travail.',
            max: `+${getSwarmSpeedPct(BEE_UPGRADES.queen_swarm.maxLevel)} %`,
          },
        ]
      : []),
    ...(queenHere || prestigeOpen || upgradable
      ? [
          {
            label: 'Force des Abeilles',
            value: times(getBeePowerMultiplier(state)),
            help: 'Multiplie les dégâts de la Faucheuse et l’arrosage de l’Arroseuse.',
            sources: lines(
              upgradable && {
                label: BEE_UPGRADES.bee_vigor.name,
                value: `+${getBeeVigorBonusPct(state.beeUpgrades.bee_vigor)} %`,
              },
              queenHere && {
                label: isBeeActive(state, 'queen') ? BEES.queen.name : `${BEES.queen.name} (au repos)`,
                value: `+${getQueenPowerPctAtLevel(state.beeUpgrades.queen_power)} %`,
              },
              getVillageLevel(state, 'apiary') > 0 && {
                label: VILLAGE_BUILDINGS.apiary.name,
                value: `+${formatDecimal(getVillageEffectPct(state, 'apiary'))} %`,
              },
              prestigeOpen && {
                label: 'Prestige',
                value: `+${state.prestigeUpgrades.prestige_bee * PRESTIGE_BEE_STEP_PCT} %`,
              },
            ),
            max: times(
              getVillageRoom(state, 'apiary') * getBeePowerMultiplier({
                ...state,
                beeUpgrades: {
                  ...state.beeUpgrades,
                  bee_vigor: BEE_UPGRADES.bee_vigor.maxLevel,
                  queen_power: BEE_UPGRADES.queen_power.maxLevel,
                },
                prestigeUpgrades: {
                  ...state.prestigeUpgrades,
                  prestige_bee: prestigeOpen ? PRESTIGE_UPGRADES.prestige_bee.maxLevel : 0,
                },
              }),
            ),
          },
        ]
      : []),
  ];
}

/** A chance given by one Hive upgrade, once it is open. */
function chanceStat(state: GameState, id: BeeUpgradeId, atLevel: (level: number) => number, help: string): StatEntry[] {
  if (!isBeeUpgradeOpen(state, id)) return [];
  const { name, maxLevel } = BEE_UPGRADES[id];
  return [{ label: name, value: formatPercent(atLevel(state.beeUpgrades[id])), help, max: formatPercent(atLevel(maxLevel)) }];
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
    ...chanceStat(state, 'waterer_drop', getWatererDropChanceAtLevel, 'Chance qu’elle arrose aussi une deuxième case.'),
    ...chanceStat(state, 'waterer_dew', getWatererDewChanceAtLevel, 'Chance de Géante en plus, sur les cases qu’elle a arrosées.'),
  ];
}

function getGleanerStats(state: GameState): StatEntry[] {
  const crops = getWaveCrops(state.currentWave);
  const crop = crops[crops.length - 1];
  return [
    {
      label: 'Part de la Glaneuse',
      value: formatPercent(getGleanerShareAtLevel(state.beeUpgrades.gleaner_share)),
      help: 'À chaque récolte, elle rapporte aussi les cultures d’avant : cette part de leur meilleure récolte.',
      sources: getGleanedCrops(state, crop).map((gleaned) => ({
        label: `${CROPS[gleaned.crop].shortName}, avec chaque ${CROPS[crop].shortName}`,
        value: `+${formatDecimal(gleaned.amount)}`,
      })),
      max: areBeeUpgradesUnlocked(state)
        ? formatPercent(getGleanerShareAtLevel(BEE_UPGRADES.gleaner_share.maxLevel))
        : undefined,
    },
    ...chanceStat(state, 'gleaner_double', getGleanerDoubleChanceAtLevel, 'Chance qu’elle rapporte sa part deux fois.'),
    ...chanceStat(state, 'gleaner_lure', getGleanerLureChanceAtLevel, 'Chance de Papillon à Perles en plus, sur les récoltes des Abeilles.'),
  ];
}
