import { useEffect, useRef } from 'react';
import { getBossIconUrl } from '../../canvas/menuIcons';
import { BOSSES } from '../../engine/config';
import { isBossDefeated, isBossUnlocked } from '../../engine/simulation';
import type { BossId, GameState } from '../../engine/types';
import { Lock } from '../shared/icons';
import { BossStars } from './BossStars';

interface BossTabsProps {
  bossIds: readonly BossId[];
  selectedId: BossId;
  state: GameState;
  onSelect: (bossId: BossId) => void;
}

/** Boss picker shown once several bosses are available. Only the selected boss shows its name. */
export function BossTabs({ bossIds, selectedId, state, onSelect }: BossTabsProps) {
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  // The strip scrolls once there are more bosses than the screen can hold
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [selectedId]);

  return (
    <div className="bg-[#2b180d] border-b border-[#4a2b18] px-2 py-1 flex items-center gap-1 shrink-0 overflow-x-auto [scrollbar-width:none]">
      {bossIds.map((id) => {
        const { name, shortName } = BOSSES[id];
        const active = id === selectedId;
        const unlocked = isBossUnlocked(state, id);
        return (
          <button
            key={id}
            ref={active ? selectedRef : undefined}
            type="button"
            onClick={() => {
              if (!active) onSelect(id);
            }}
            aria-label={name}
            aria-pressed={active}
            className={`ui-btn shrink-0 h-10 min-w-10 px-1.5 text-[10px] flex flex-col items-center justify-center gap-0.5 ${
              active ? 'ui-btn-amber' : 'ui-btn-wood opacity-85'
            }`}
          >
            <span className="flex items-center gap-1">
              <img
                src={getBossIconUrl(id)}
                alt=""
                aria-hidden="true"
                className={`w-5 h-5 pixelated shrink-0 ${unlocked ? '' : 'grayscale opacity-60'}`}
              />
              {active && <span>{shortName}</span>}
              {!unlocked && <Lock className="w-2.5 h-2.5 text-[#ffd466]" />}
            </span>
            {isBossDefeated(state, id) && (
              <BossStars stars={state.bossStars[id] ?? 1} className="w-2 h-2" />
            )}
          </button>
        );
      })}
    </div>
  );
}
