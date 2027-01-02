import { useState } from 'react';
import {
  getCloverPieceIconUrl,
  getMenuIconUrl,
  getTalentBranchIconUrl,
  getTalentIconUrl,
  getTalentPointIconUrl,
} from '../canvas/menuIcons';
import { CLOVER_PIECES, TALENT_BRANCHES, TALENT_BRANCH_ORDER, TALENT_ORDER, TALENT_ROW_POINTS, TALENTS } from '../engine/config';
import type { TalentStat } from '../engine/config';
import { formatDecimal, formatPercent } from '../engine/format';
import {
  SCREEN_UNLOCK_BOSS,
  areTalentsUnlocked,
  canLearnTalent,
  getBranchPoints,
  getTalentChance,
  getTalentCost,
  getTalentValueAtLevel,
  isTalentOpen,
} from '../engine/simulation';
import type { BossId, GameState, TalentBranchId, TalentId } from '../engine/types';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { LockedScreen } from './shared/LockedScreen';
import { UpgradeRow } from './shared/UpgradeRow';
import { Lock } from './shared/icons';
import { TalentGrid } from './talents/TalentGrid';

interface TalentsScreenProps {
  state: GameState;
  popped: Popped<TalentId> | null;
  onLearnTalent: (id: TalentId) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

function formatTalentStat(stat: TalentStat, value: number): string {
  switch (stat) {
    case 'scytheBasePct':
    case 'harvestPct':
    case 'comboStepPct':
      return `+${formatDecimal(value)}%`;
  }
}

/** The selected talent: what it gives, and the button to learn it. */
function TalentDetail({ id, state, popped, onLearnTalent }: Omit<TalentsScreenProps, 'onGoToBoss'> & { id: TalentId }) {
  const { name, effect, stat, maxLevel, branch, row, requires } = TALENTS[id];
  const level = state.talents[id];
  const cost = getTalentCost(state, id);
  const format = (at: number) => formatTalentStat(stat, getTalentValueAtLevel(id, at));
  if (!isTalentOpen(state, id)) {
    const points = getBranchPoints(state, branch);
    const needed = TALENT_ROW_POINTS[row];
    return (
      <div className="ui-card px-2.5 py-2 flex items-center gap-2.5">
        <img src={getTalentIconUrl(id)} alt="" className="w-7 h-7 pixelated shrink-0 grayscale opacity-60" />
        <div className="flex-1 min-w-0 leading-tight">
          <div className="truncate text-[11.5px] font-black">{name}</div>
          <div className="text-[11px] font-extrabold text-[var(--ui-text-sub)]">
            {format(1)} {effect}
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-0.5 text-[10.5px] font-black tabular-nums">
          {points < needed && (
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              {points}/{needed}
              <img src={getTalentPointIconUrl()} alt="Trèfles dépensés dans la branche" className="w-3.5 h-3.5 pixelated" />
            </span>
          )}
          {requires && state.talents[requires] === 0 && (
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              {TALENTS[requires].name}
            </span>
          )}
        </div>
      </div>
    );
  }
  return (
    <UpgradeRow
      name={name}
      iconUrl={getTalentIconUrl(id)}
      level={level}
      maxLevel={maxLevel}
      effect={effect}
      curStat={format(level)}
      nextStat={cost === null ? null : format(level + 1)}
      costs={cost === null ? [] : [{ iconUrl: getTalentPointIconUrl(), amount: cost }]}
      buyCount={1}
      affordable={canLearnTalent(state, id)}
      costProgress={cost === null ? 1 : state.talentPoints / cost}
      maxed={cost === null}
      popSeq={getPopSeq(popped, id)}
      onBuy={() => onLearnTalent(id)}
    />
  );
}

/** Permanent tree, paid in clovers whose pieces are found along with Pearls. */
export function TalentsScreen({ state, popped, onLearnTalent, onGoToBoss }: TalentsScreenProps) {
  const [branch, setBranch] = useState<TalentBranchId>(TALENT_BRANCH_ORDER[0]);
  const [picked, setPicked] = useState<TalentId | null>(null);
  if (!areTalentsUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Talents"
        iconUrl={getMenuIconUrl('talents')}
        boss={SCREEN_UNLOCK_BOSS.talents}
        onGoToBoss={onGoToBoss}
      />
    );
  }
  const selectedId =
    picked && TALENTS[picked].branch === branch ? picked : TALENT_ORDER.find((id) => TALENTS[id].branch === branch);
  return (
    <div className="space-y-2 pb-1">
      <div className="ui-toolbar flex items-center justify-between gap-2 text-[11px] font-black tabular-nums">
        <span
          role="img"
          aria-label={`${state.cloverPieces} morceaux de trèfle sur ${CLOVER_PIECES}`}
          className="inline-flex items-center gap-0.5"
        >
          {Array.from({ length: CLOVER_PIECES }, (_, i) => (
            <img
              key={i}
              src={getCloverPieceIconUrl()}
              alt=""
              className={`w-5 h-5 pixelated ${i < state.cloverPieces ? '' : 'grayscale opacity-40'}`}
            />
          ))}
        </span>
        <span>{formatPercent(getTalentChance(state))} par fiole récoltée</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {TALENT_BRANCH_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === branch}
            onClick={() => setBranch(id)}
            className={`ui-btn relative h-10 px-1 flex items-center justify-center gap-1 text-[11px] ${
              id === branch ? 'ui-btn-active' : 'ui-btn-wood'
            }`}
          >
            <img src={getTalentBranchIconUrl(id)} alt="" className="w-5 h-5 pixelated shrink-0" />
            <span>{TALENT_BRANCHES[id].name}</span>
            <span className="tabular-nums opacity-75">{getBranchPoints(state, id)}</span>
            {id !== branch && TALENT_ORDER.some((t) => TALENTS[t].branch === id && canLearnTalent(state, t)) && (
              <span aria-hidden="true" className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e]" />
            )}
          </button>
        ))}
      </div>

      <TalentGrid state={state} branch={branch} selectedId={selectedId} popped={popped} onSelect={setPicked} />

      <div className="sticky bottom-0">
        {selectedId ? (
          <TalentDetail key={selectedId} id={selectedId} state={state} popped={popped} onLearnTalent={onLearnTalent} />
        ) : (
          <p className="ui-row-locked px-2.5 py-2 text-center text-[11px] font-black">Bientôt</p>
        )}
      </div>
    </div>
  );
}
