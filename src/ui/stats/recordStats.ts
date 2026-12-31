/** Stats of the Bosses and of the whole game. */
import {
  BOSS_ORDER,
  BOSSES,
  CROPS,
  CROWN_MULTIPLIER,
  MAX_BOSS_STARS,
  OFFLINE_REPORT_MIN_SECONDS,
  STAR_BONUS_PCT,
} from '../../engine/config';
import { formatDecimal, formatDuration, formatNumber } from '../../engine/format';
import {
  getActiveBossId,
  getBossRequiredDps,
  getBossStarCount,
  getEstimatedBossDps,
  getOfflineMaxSeconds,
  getTrophyMultiplier,
  hasAmberCrown,
  isBossDefeated,
  isOfflineModeUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { getVisibleCrops, lines, times } from './helpers';
import type { StatEntry } from './types';

export function getBossStats(state: GameState): StatEntry[] {
  const bossId = getActiveBossId(state);
  const stars = getBossStarCount(state);
  const starTotal = BOSS_ORDER.length * MAX_BOSS_STARS;
  const stats: StatEntry[] = [
    {
      label: 'Boss vaincus',
      value: `${state.defeatedBosses.length} / ${BOSS_ORDER.length}`,
      help: 'Chaque Boss ouvre un nouveau lieu ou un nouveau système.',
    },
  ];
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
  if (state.defeatedBosses.length > 0) {
    stats.push(
      {
        label: 'Étoiles de Boss',
        value: `${stars} / ${starTotal}`,
        help: `Jusqu’à ${MAX_BOSS_STARS} par Boss. Un Boss vaincu peut être affronté encore pour en gagner plus.`,
      },
      {
        label: 'Trophées : dégâts',
        value: times(getTrophyMultiplier(state)),
        help: 'Force permanente gagnée contre les Boss. Les étoiles et la Couronne augmentent aussi la récolte.',
        sources: lines(
          { label: `Étoiles (+${STAR_BONUS_PCT} % chacune)`, value: `+${stars * STAR_BONUS_PCT} %` },
          hasAmberCrown(state) && { label: 'Couronne d’Ambre', value: times(CROWN_MULTIPLIER) },
        ),
        max: hasAmberCrown(state)
          ? times((1 + (starTotal * STAR_BONUS_PCT) / 100) * CROWN_MULTIPLIER)
          : times(1 + (starTotal * STAR_BONUS_PCT) / 100),
      },
      {
        label: 'Gardes brisées',
        value: formatNumber(state.lifetime.ruptures),
        help: 'Nombre de fois où tu as étourdi un Boss en brisant sa garde.',
      },
    );
  }
  return stats;
}

export function getRecordStats(state: GameState): StatEntry[] {
  const { activeSeconds, offlineSeconds, strikes } = state.lifetime;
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
  stats.push(
    {
      label: 'Record de vague',
      value: formatNumber(state.bestWave),
      help: 'La plus haute vague ouverte, tous cycles confondus.',
    },
    {
      label: 'Plants récoltés',
      value: formatNumber(state.totalReaped),
      help: 'Depuis le début de la partie, Abeille comprise.',
    },
    {
      label: 'Coups de Faux',
      value: formatNumber(strikes),
      help: 'Sur le champ, Abeille comprise, depuis que le jeu les compte.',
    },
    ...getVisibleCrops(state).map((crop) => ({
      label: `Récolte totale : ${CROPS[crop].shortName}`,
      value: formatNumber(state.totalCrops[crop]),
      help: 'Depuis le début de la partie.',
    })),
  );
  return stats;
}
