import { BOSS_ORDER, BOSSES, getBossFightSeconds, MAX_BOSS_STARS } from '../../engine/config';
import { FAST_WIN_SHARE } from '../../engine/config/bossFights';
import { formatDecimal } from '../../engine/format';
import {
  getBossOutlook,
  getBossRequiredDps,
  getEstimatedBossDps,
  isBossDefeated,
  isBossUnlocked,
} from '../../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../../engine/types';
import { Lock, Swords } from '../shared/icons';
import { BossDefeatPanel, BossVictoryPanel } from './BossResultPanels';
import { FinalePanel } from './FinalePanel';
import { BossStars } from './BossStars';
import { BOSS_TIPS, OUTLOOK_STYLES, type FightPhase, type FightResult } from './fight';

interface BossActionStripProps {
  bossId: BossId;
  phase: FightPhase;
  result: FightResult | null;
  state: GameState;
  onStart: () => void;
  onStop: () => void;
  onClose: () => void;
  onSelectBoss: (bossId: BossId) => void;
  onOpenScreen: (screen: MenuIconId) => void;
}

/** Bottom of the arena: start, stop, retry or claim the reward depending on the fight phase. */
export function BossActionStrip({
  bossId,
  phase,
  result,
  state,
  onStart,
  onStop,
  onClose,
  onSelectBoss,
  onOpenScreen,
}: BossActionStripProps) {
  const panel = { bossId, onStart, onClose, onOpenScreen };
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
      {phase === 'idle' && (
        <>
          <BossBrief bossId={bossId} state={state} />
          {isBossUnlocked(state, bossId) ? (
            <button
              type="button"
              onClick={onStart}
              className="pointer-events-auto ui-btn ui-btn-danger w-full max-w-[260px] min-h-[48px] text-sm flex items-center justify-center gap-2"
            >
              <Swords className="w-4 h-4" />
              <span>{isBossDefeated(state, bossId) ? 'Revanche' : 'Lancer le défi !'}</span>
            </button>
          ) : (
            <LockedButton bossId={bossId} state={state} onSelectBoss={onSelectBoss} onClose={onClose} />
          )}
        </>
      )}

      {phase === 'fighting' && (
        <button
          type="button"
          onClick={onStop}
          className="pointer-events-auto self-end ui-btn ui-btn-wood px-3.5 min-h-[36px] text-[11px]"
        >
          Arrêter
        </button>
      )}

      {phase === 'defeat' && result && <BossDefeatPanel {...panel} result={result} state={state} />}
      {phase === 'victory' && result && (
        bossId === 'amber_dragon' && result.firstWin
          ? <FinalePanel state={state} onClose={onClose} />
          : <BossVictoryPanel {...panel} result={result} />
      )}
    </div>
  );
}

/** Before the fight: what is at stake, how this boss fights and the odds. */
function BossBrief({ bossId, state }: { bossId: BossId; state: GameState }) {
  const outlook = OUTLOOK_STYLES[getBossOutlook(state, bossId)];
  const stars = state.bossStars[bossId] ?? 0;
  const secondsAhead = Math.round(getBossFightSeconds(bossId) * FAST_WIN_SHARE);
  return (
    <div className="ui-card px-3 py-2 max-w-[310px] text-center text-balance space-y-1">
      {isBossDefeated(state, bossId) ? (
        <div className="flex flex-col items-center gap-0.5">
          <BossStars stars={stars} className="w-4 h-4" />
          {stars < MAX_BOSS_STARS && (
            <div className="text-[10px] font-extrabold text-[var(--ui-text-sub)]">
              {stars < MAX_BOSS_STARS - 1
                ? `Gagne avec ${secondsAhead} s d’avance`
                : `${secondsAhead} s d’avance, sans être touché`}
            </div>
          )}
        </div>
      ) : (
        <div className="text-[11px] font-black">{BOSSES[bossId].unlocksLabel}</div>
      )}
      <div className="text-[11px] font-bold text-[var(--ui-text-sub)]">{BOSS_TIPS[bossId]}</div>
      <div className="text-[10px] font-extrabold tabular-nums">
        <span className={outlook.text}>
          DPS ~{formatDecimal(getEstimatedBossDps(state), 1)}
        </span>
        <span className="text-[var(--ui-text-sub)]">
          {' '}
          / {formatDecimal(getBossRequiredDps(bossId), 1)}
        </span>
        <span className={outlook.text}> · {outlook.label}</span>
      </div>
    </div>
  );
}

interface LockedButtonProps {
  bossId: BossId;
  state: GameState;
  onSelectBoss: (bossId: BossId) => void;
  onClose: () => void;
}

/** Leads to the previous boss, or back to the field when only the wave is missing. */
function LockedButton({ bossId, state, onSelectBoss, onClose }: LockedButtonProps) {
  const { order, wave } = BOSSES[bossId];
  const previous = BOSS_ORDER[order - 2];
  const blockedBy = previous && !isBossDefeated(state, previous) ? previous : null;
  return (
    <button
      type="button"
      onClick={() => (blockedBy ? onSelectBoss(blockedBy) : onClose())}
      className="pointer-events-auto ui-btn ui-btn-muted w-full max-w-[270px] min-h-[46px] text-xs flex items-center justify-center gap-1.5"
    >
      <Lock className="w-3.5 h-3.5" />
      <span>{blockedBy ? `Vaincs d’abord ${BOSSES[blockedBy].name}` : `Atteins la vague ${wave}`}</span>
    </button>
  );
}
