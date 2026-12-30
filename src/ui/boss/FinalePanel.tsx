import { getAmberIconUrl, getMenuIconUrl } from '../../canvas/menuIcons';
import { BOSS_ORDER, CROWN_MULTIPLIER, MAX_BOSS_STARS } from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import { getBossStarCount } from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { Crown } from '../shared/icons';

/** Once, when the Dragon falls: the whole journey in a few numbers. */
export function FinalePanel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const { lifetime } = state;
  const journey = [
    { label: 'Temps de jeu', value: formatDuration(lifetime.activeSeconds) },
    { label: 'Récoltes', value: formatNumber(state.totalReaped) },
    { label: 'Papillons attrapés', value: formatNumber(lifetime.butterfliesCaught) },
    { label: 'Frénésies', value: formatNumber(lifetime.frenzies) },
    { label: 'Prestiges', value: formatNumber(state.prestigeCount) },
    { label: 'Étoiles', value: `${getBossStarCount(state)}/${BOSS_ORDER.length * MAX_BOSS_STARS}` },
  ];
  return (
    <div className="pointer-events-auto ui-card ui-altar is-calling w-full max-w-[320px] p-4 text-center space-y-3">
      <div className="flex items-center justify-center gap-3">
        <img src={getAmberIconUrl()} alt="" aria-hidden="true" className="w-9 h-9 pixelated animate-amber-beat" />
        <Crown aria-hidden="true" className="w-14 h-14 text-[#c97a12]" />
        <img src={getMenuIconUrl('bench')} alt="" aria-hidden="true" className="w-9 h-9 pixelated" />
      </div>
      <div className="font-title text-[34px] leading-none text-[#8a4a08]">Couronne d’Ambre</div>
      <p className="text-xs font-bold text-balance">
        Le Dragon s’incline. Du premier épi de Blé à la vague 100, cette ferme est ton œuvre.
      </p>
      <div className="text-[13px] font-black text-[var(--ui-text-gain)]">
        Dégâts et récolte ×{CROWN_MULTIPLIER}, pour toujours
      </div>
      <dl className="ui-well grid grid-cols-2 gap-x-3 gap-y-2 px-3 py-2.5">
        {journey.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-[10px] font-extrabold text-[var(--ui-text-sub)]">{label}</dt>
            <dd className="font-title text-[20px] leading-none tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onClose}
        className="ui-btn ui-btn-amber w-full min-h-[46px] text-[13px] flex items-center justify-center gap-2"
      >
        <Crown aria-hidden="true" className="w-4 h-4" />
        <span>Porter la Couronne</span>
      </button>
    </div>
  );
}
