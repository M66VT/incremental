import { getTalentIconUrl, getTalentPointIconUrl } from '../../canvas/menuIcons';
import { TREE_H, TREE_W, drawTalentBranch, getTalentCenter, type TreeLink } from '../../canvas/talentTree';
import { TALENT_BRANCHES, TALENT_ORDER, TALENT_ROWS, TALENT_ROW_POINTS, TALENTS } from '../../engine/config';
import {
  canLearnTalent,
  getBranchPoints,
  getNextTalentRow,
  getTalentCost,
  isTalentOpen,
} from '../../engine/simulation';
import type { GameState, TalentBranchId, TalentId } from '../../engine/types';
import { useCanvasLoop } from '../hooks/useCanvasLoop';
import { Lock } from '../shared/icons';
import { getPopSeq, type Popped } from '../hooks/usePopped';

interface TalentGridProps {
  state: GameState;
  branch: TalentBranchId;
  selectedId: TalentId | undefined;
  popped: Popped<TalentId> | null;
  onSelect: (id: TalentId) => void;
}

function getNodeLook(state: GameState, id: TalentId): string {
  if (!isTalentOpen(state, id)) return 'is-locked';
  if (getTalentCost(state, id) === null) return 'is-maxed';
  return canLearnTalent(state, id) ? 'is-ready' : '';
}

/** One branch: its scene, its talents and the arrows between them. */
export function TalentGrid({ state, branch, selectedId, popped, onSelect }: TalentGridProps) {
  const ids = TALENT_ORDER.filter((id) => TALENTS[id].branch === branch);
  const links = ids.flatMap((id): TreeLink[] => {
    const { requires } = TALENTS[id];
    return requires ? [{ from: TALENTS[requires], to: TALENTS[id], open: isTalentOpen(state, id) }] : [];
  });
  const closedRow = getNextTalentRow(state, branch);
  const canvasRef = useCanvasLoop(
    (ctx, clock) => drawTalentBranch(ctx, branch, links, clock),
    state.settings.reducedMotion,
  );

  return (
    <div role="group" aria-label={TALENT_BRANCHES[branch].name} className="talent-frame relative">
      <canvas ref={canvasRef} width={TREE_W} height={TREE_H} aria-hidden="true" className="block w-full pixelated" />
      {closedRow !== null && (
        <div className="talent-closed" style={{ top: `${(closedRow / TALENT_ROWS) * 100}%` }}>
          <span>
            <Lock className="w-2.5 h-2.5" />
            {getBranchPoints(state, branch)}/{TALENT_ROW_POINTS[closedRow]}
            <img src={getTalentPointIconUrl()} alt="Trèfles dépensés dans la branche" className="w-3 h-3 pixelated" />
          </span>
        </div>
      )}
      {ids.map((id) => {
        const { name, maxLevel, row, col } = TALENTS[id];
        const { x, y } = getTalentCenter(row, col);
        const popSeq = getPopSeq(popped, id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-pressed={id === selectedId}
            aria-label={`${name}, niveau ${state.talents[id]} sur ${maxLevel}`}
            className={`talent-node ${getNodeLook(state, id)}`}
            style={{ left: `${(x / TREE_W) * 100}%`, top: `${(y / TREE_H) * 100}%` }}
          >
            <img
              key={popSeq}
              src={getTalentIconUrl(id)}
              alt=""
              className={`w-9 h-9 pixelated ${popSeq > 0 ? 'animate-stat-jump' : ''}`}
            />
            <span className="talent-rank">
              {state.talents[id]}/{maxLevel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
