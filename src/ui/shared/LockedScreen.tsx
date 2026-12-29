import { getBossIconUrl } from '../../canvas/menuIcons';
import { BOSSES } from '../../engine/config';
import { getActiveBossId } from '../../engine/simulation';
import type { BossId, GameState } from '../../engine/types';
import { Lock, Swords } from './icons';

interface LockedScreenProps {
  state: GameState;
  title: string;
  iconUrl: string;
  boss: BossId; // Opens the screen once beaten
  onGoToBoss: (bossId: BossId) => void;
}

/** Shown instead of a menu screen while its Boss still stands. Leads to the next Boss to beat. */
export function LockedScreen({ state, title, iconUrl, boss, onGoToBoss }: LockedScreenProps) {
  const { order, shortName } = BOSSES[boss];
  return (
    <div className="pt-1 pb-4">
      <div className="ui-card p-4 text-center space-y-3">
        <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
          <img src={iconUrl} alt="" aria-hidden="true" className="w-9 h-9 pixelated opacity-80" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-black text-[var(--ui-text-main)]">{title}</h3>
          <div className="inline-flex items-center gap-1 text-xs font-black text-[#9c5a08]">
            <Lock className="w-3.5 h-3.5" aria-label="Verrouillé" />
            <img src={getBossIconUrl(boss)} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
            <span>
              Boss #{order} · {shortName}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onGoToBoss(getActiveBossId(state))}
          className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
        >
          <Swords className="w-4 h-4" />
          <span>Affronter</span>
        </button>
      </div>
    </div>
  );
}
