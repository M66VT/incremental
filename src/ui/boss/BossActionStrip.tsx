import { BOSSES } from '../../engine/config';
import {
  getBossOutlook,
  getBossRequiredDps,
  getEstimatedBossDps,
  isBossDefeated,
  isBossUnlocked,
} from '../../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../../engine/types';
import { OUTLOOK_STYLES, formatStat, type FightPhase } from './fight';
import { Lock, Sparkles, Swords } from '../shared/icons';

/** What the victory button offers: the screen the boss unlocked, or the field when `screen` is null. */
const VICTORY_REWARDS: Record<BossId, { screen: MenuIconId | null; label: string; tone: string }> = {
  amber_marmot: { screen: 'shop', label: 'Ouvrir la Boutique', tone: 'ui-btn-pearl' },
  orchard_boar: { screen: 'prestige', label: 'Ouvrir le Prestige', tone: 'ui-btn-amber' },
  copper_fox: { screen: null, label: 'Tester les objets', tone: 'ui-btn-buy' },
  golden_crow: { screen: 'hive', label: 'Ouvrir la Ruche', tone: 'ui-btn-amber' },
  granary_rat_king: { screen: 'mill', label: 'Ouvrir le Moulin', tone: 'ui-btn-amber' },
  bramble_hedgehog: { screen: 'prestige', label: 'Voir le Palier 2', tone: 'ui-btn-amber' },
  pond_toad: { screen: 'hive', label: 'Voir la Ruche', tone: 'ui-btn-amber' },
  merchant_badger: { screen: 'market', label: 'Ouvrir le Marché', tone: 'ui-btn-amber' },
};

interface BossActionStripProps {
  bossId: BossId;
  phase: FightPhase;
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
  state,
  onStart,
  onStop,
  onClose,
  onSelectBoss,
  onOpenScreen,
}: BossActionStripProps) {
  const boss = BOSSES[bossId];
  const reward = VICTORY_REWARDS[bossId];
  const bossUnlocked = isBossUnlocked(state, bossId);
  const alreadyDefeated = isBossDefeated(state, bossId);
  const outlook = OUTLOOK_STYLES[getBossOutlook(state, bossId)];

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
      {phase === 'idle' && (
        <>
          <div className="ui-card px-3 py-1.5 text-[11px] font-black text-center space-y-0.5">
            <div>{boss.unlocksLabel}</div>
            <div className="text-[10px] font-extrabold tabular-nums">
              <span className={outlook.text}>DPS ~{formatStat(getEstimatedBossDps(state))}</span>
              <span className="text-[var(--ui-text-sub)]">
                {' '}
                / {formatStat(getBossRequiredDps(bossId))}
              </span>
            </div>
          </div>
          {bossUnlocked ? (
            <button
              type="button"
              onClick={onStart}
              className="pointer-events-auto ui-btn ui-btn-danger w-full max-w-[260px] min-h-[48px] text-sm flex items-center justify-center gap-2"
            >
              <Swords className="w-4 h-4" />
              <span>
                {alreadyDefeated ? `Réaffronter ${boss.shortName}` : 'Lancer le défi !'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectBoss(boss.requiresBoss ?? 'amber_marmot')}
              className="pointer-events-auto ui-btn ui-btn-muted w-full max-w-[270px] min-h-[46px] text-xs flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Vaincs d’abord {BOSSES[boss.requiresBoss ?? 'amber_marmot'].name}</span>
            </button>
          )}
        </>
      )}

      {phase === 'fighting' && (
        <div className="flex items-center justify-between w-full gap-2">
          <div className="ui-card px-2.5 py-1 text-[10px] font-black">
            Tape, glisse ou maintiens !
          </div>
          <button
            type="button"
            onClick={onStop}
            className="pointer-events-auto ui-btn ui-btn-wood px-3.5 min-h-[36px] text-[11px]"
          >
            Arrêter
          </button>
        </div>
      )}

      {phase === 'defeat' && (
        <div className="pointer-events-auto ui-card w-full max-w-[290px] p-3 text-center space-y-2">
          <div className="text-sm font-black text-[var(--ui-text-short)]">
            {boss.fleeMessage}
          </div>
          <div className="text-[11px] font-bold text-[var(--ui-text-sub)]">
            Renforce ta faux à l’Établi ou la Boutique et reviens quand tu veux.
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onClose}
              className="ui-btn ui-btn-wood flex-1 min-h-[42px] text-xs"
            >
              Champ
            </button>
            <button
              type="button"
              onClick={onStart}
              className="ui-btn ui-btn-danger flex-1 min-h-[42px] text-xs flex items-center justify-center gap-1"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Retenter</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'victory' && (
        <div className="pointer-events-auto ui-card is-afford w-full max-w-[300px] p-3.5 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-base font-black text-[var(--ui-text-main)]">
            <Sparkles className="w-5 h-5 text-[#e69d1e]" />
            <span>{boss.shortName} vaincu !</span>
          </div>
          <div className="text-xs font-bold text-[var(--ui-text-gain)]">
            {boss.victorySummary}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="ui-btn ui-btn-wood px-3 min-h-[44px] text-xs"
            >
              Champ
            </button>
            <button
              type="button"
              onClick={() => (reward.screen ? onOpenScreen(reward.screen) : onClose())}
              className={`ui-btn ${reward.tone} flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{reward.label}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
