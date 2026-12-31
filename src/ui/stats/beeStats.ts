/** Stats of the Hive, one group per bee. */
import {
  BEES,
  BEE_UPGRADES,
  CROPS,
  MILL_UPGRADES,
  PRESTIGE_BEE_STEP_PCT,
  PRESTIGE_UPGRADES,
  UPGRADES,
  getWaveCrops,
} from '../../engine/config';
import { formatDecimal, formatPercent } from '../../engine/format';
import {
  areBeeUpgradesUnlocked,
  getBeeActionInterval,
  getBeeActionIntervalAtLevel,
  getBeeDamage,
  getBeeDamagePctAtLevel,
  getBeeDps,
  getBeePowerMultiplier,
  getBenchBeeBonusPct,
  getBeeSweepChanceAtLevel,
  getGleanedCrops,
  getGleanerShareAtLevel,
  getQueenPowerPctAtLevel,
  getWatererPowerPctAtLevel,
  getWatererSurge,
  isBeeActive,
  isBenchUpgradeRevealed,
  isItemActive,
  isMillUpgradeUnlocked,
  isPrestigeUpgradeUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { lines, times } from './helpers';
import type { StatEntry } from './types';

export function getBeeStats(state: GameState): StatEntry[] {
  const { bee_damage: damageLevel, bee_speed: speedLevel } = state.beeUpgrades;
  const interval = getBeeActionInterval(state);
  const upgradable = areBeeUpgradesUnlocked(state);
  const prestigeOpen = isPrestigeUpgradeUnlocked(state, 'prestige_bee');
  const benchOpen = isBenchUpgradeRevealed(state, 'apple_bee');
  const queenHere = state.bees.queen.unlocked;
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
    ...(state.bees.gleaner.unlocked ? getGleanerStats(state) : []),
    ...(queenHere || prestigeOpen || benchOpen
      ? [
          {
            label: 'Force des Abeilles',
            value: times(getBeePowerMultiplier(state)),
            help: 'Multiplie les dégâts de la Faucheuse, l’arrosage de l’Arroseuse et le butin de la Glaneuse.',
            sources: lines(
              benchOpen && {
                label: `Établi : ${UPGRADES.apple_bee.name}`,
                value: `+${getBenchBeeBonusPct(state.upgrades.apple_bee)} %`,
              },
              queenHere && {
                label: isBeeActive(state, 'queen') ? BEES.queen.name : `${BEES.queen.name} (au repos)`,
                value: `+${getQueenPowerPctAtLevel(state.beeUpgrades.queen_power)} %`,
              },
              prestigeOpen && {
                label: 'Prestige',
                value: `+${state.prestigeUpgrades.prestige_bee * PRESTIGE_BEE_STEP_PCT} %`,
              },
            ),
            max: times(
              getBeePowerMultiplier({
                ...state,
                upgrades: { ...state.upgrades, apple_bee: benchOpen ? UPGRADES.apple_bee.maxLevel : 0 },
                beeUpgrades: { ...state.beeUpgrades, queen_power: BEE_UPGRADES.queen_power.maxLevel },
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
  ];
}
