import { getBossIconUrl } from '../../canvas/menuIcons';
import { BOSSES } from '../../engine/config';
import { isBossDefeated, isBossUnlocked } from '../../engine/simulation';
import type { BossId, GameState } from '../../engine/types';
import { Lock, Trophy } from '../shared/icons';

interface BossTabsProps {
  bossIds: readonly BossId[];
  selectedId: BossId;
  state: GameState;
  onSelect: (bossId: BossId) => void;
}

/** Boss picker shown once several bosses are available. Only the selected boss shows its name. */
export function BossTabs({ bossIds, selectedId, state, onSelect }: BossTabsProps) {
  return (
    <div className="bg-[#2b180d] border-b border-[#4a2b18] px-2 py-1 flex items-center gap-1 shrink-0">
      {bossIds.map((id) => {
        const cfg = BOSSES[id];
        const active = id === selectedId;
        const unlocked = isBossUnlocked(state, id);
        const beaten = isBossDefeated(state, id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (!active) onSelect(id);
            }}
            aria-label={cfg.name}
            aria-pressed={active}
            className={`ui-btn min-w-0 h-7 px-2 text-[10px] flex items-center justify-center gap-1 ${
              active ? 'ui-btn-amber flex-[2.4]' : 'ui-btn-wood opacity-85 flex-1'
            }`}
          >
            <img
              src={getBossIconUrl(id)}
              alt=""
              aria-hidden="true"
              className={`w-4 h-4 pixelated shrink-0 ${unlocked ? '' : 'grayscale opacity-60'}`}
            />
            {active && (
              <span className="truncate">
                #{cfg.order} {cfg.shortName}
              </span>
            )}
            {beaten && !active ? (
              <Trophy className="w-2.5 h-2.5 text-[#8ef59b] shrink-0" />
            ) : !unlocked ? (
              <Lock className="w-2.5 h-2.5 text-[#ffd466] shrink-0" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
