/** Stats of the Village: what its buildings bring to its own growth. */
import {
  CONVOY_SUPPLIES,
  GLINT_STRIKES,
  VILLAGE_BUILDING_ORDER,
  VILLAGE_BUILDINGS,
  VILLAGE_LOT_COUNT,
  VILLAGE_MAX_LEVEL,
  MILL_UPGRADES,
} from '../../engine/config';
import { formatDecimal, formatDuration, formatNumber } from '../../engine/format';
import {
  getConvoyForce,
  getConvoySupplies,
  getGlintStrikes,
  getLootMultiplier,
  getVillageEffectPct,
  getVillageLevel,
  getWorksSpeed,
  getMillLunchBonusPct,
  isMillUpgradeUnlocked,
} from '../../engine/simulation';
import type { GameState, VillageBuildingId } from '../../engine/types';
import { bonus, times } from './helpers';
import type { StatEntry } from './types';

export function getVillageStats(state: GameState): StatEntry[] {
  const from = (id: VillageBuildingId) => ({
    label: VILLAGE_BUILDINGS[id].name,
    value: bonus(getVillageEffectPct(state, id)),
  });
  const levels = VILLAGE_BUILDING_ORDER.reduce((sum, id) => sum + getVillageLevel(state, id), 0);
  const allLevels = VILLAGE_BUILDING_ORDER.reduce((sum, id) => sum + VILLAGE_BUILDINGS[id].maxCopies, 0) * VILLAGE_MAX_LEVEL;
  const openLots = state.village.lots.filter(({ open }) => open).length;
  return [
    {
      label: 'Niveaux bâtis',
      value: formatNumber(levels),
      help: 'Tous les bâtiments du Village réunis.',
      sources: [{ label: 'Terrains défrichés', value: `${openLots} / ${VILLAGE_LOT_COUNT}` }],
      max: formatNumber(allLevels),
    },
    {
      label: 'Force du convoi',
      value: formatDecimal(getConvoyForce(state)),
      help: 'PV retirés aux obstacles de la Route, chaque seconde.',
      sources: [{ label: 'Base', value: '1' }, from('house')],
    },
    {
      label: 'Vivres',
      value: formatDuration(getConvoySupplies(state)),
      help: 'Durée d’un voyage. Ensuite, le convoi rentre et repart de l’Étape 1.',
      sources: [
        { label: 'Base', value: formatDuration(CONVOY_SUPPLIES) },
        from('stable'),
        ...(isMillUpgradeUnlocked(state, 'mill_lunch')
          ? [{ label: MILL_UPGRADES.mill_lunch.name, value: bonus(getMillLunchBonusPct(state.millUpgrades.mill_lunch)) }]
          : []),
      ],
    },
    {
      label: 'Matériaux rapportés',
      value: times(getLootMultiplier(state)),
      help: 'Ce que donne chaque obstacle brisé.',
      sources: [from('store')],
    },
    {
      label: 'Éclat de la Route',
      value: `${formatDecimal(getGlintStrikes(state))} coups`,
      help: 'Touche l’éclat quand il brille : ces coups ne coûtent pas de Vivres.',
      sources: [{ label: 'Base', value: `${GLINT_STRIKES} coups` }, from('tower')],
    },
    {
      label: 'Vitesse des chantiers',
      value: times(getWorksSpeed(state)),
      help: 'Vaut aussi pour chaque coup que tu donnes sur le chantier.',
      sources: [from('workshop')],
    },
  ];
}
