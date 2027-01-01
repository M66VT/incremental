import { getMenuIconUrl } from '../../canvas/menuIcons';
import { BOSSES, STAR_BONUS_PCT } from '../../engine/config';
import { formatPercent } from '../../engine/format';
import { getScreenLockBoss } from '../../engine/simulation';
import type { BossId, GameState, MenuIconId } from '../../engine/types';
import { Sparkles, Swords } from '../shared/icons';
import { BossStars } from './BossStars';
import type { FightResult } from './fight';

interface VictoryReward {
  screen: MenuIconId | null; // `null`: the reward waits on the field
  label: string;
  tone: 'ui-btn-pearl' | 'ui-btn-amber' | 'ui-btn-buy';
}

const TO_FIELD = { screen: null, tone: 'ui-btn-buy' } as const;

/** What the victory button offers: where to enjoy what the boss has just unlocked. */
const VICTORY_REWARDS: Record<BossId, VictoryReward> = {
  amber_marmot: { screen: 'hive', label: 'Ouvrir la Ruche', tone: 'ui-btn-amber' },
  barn_ram: { screen: 'barn', label: 'Ouvrir la Grange', tone: 'ui-btn-amber' },
  orchard_boar: { ...TO_FIELD, label: 'Tenter un Combo' },
  copper_fox: { ...TO_FIELD, label: 'Tester la Besace' },
  golden_crow: { screen: 'hive', label: 'Voir l’Arroseuse', tone: 'ui-btn-amber' },
  granary_rat_king: { screen: 'mill', label: 'Ouvrir le Moulin', tone: 'ui-btn-amber' },
  bramble_hedgehog: { screen: 'prestige', label: 'Ouvrir le Prestige', tone: 'ui-btn-amber' },
  pond_toad: { screen: 'hive', label: 'Améliorer la Ruche', tone: 'ui-btn-amber' },
  merchant_badger: { screen: 'market', label: 'Ouvrir le Marché', tone: 'ui-btn-amber' },
  ember_salamander: { screen: 'prestige', label: 'Voir le Palier 2', tone: 'ui-btn-amber' },
  silk_spider: { screen: 'village', label: 'Bâtir le Village', tone: 'ui-btn-amber' },
  hourglass_owl: { screen: 'hive', label: 'Voir la Glaneuse', tone: 'ui-btn-amber' },
  gilded_stag: { ...TO_FIELD, label: 'Chercher l’or' },
  stone_tortoise: { screen: 'prestige', label: 'Voir le Palier 3', tone: 'ui-btn-amber' },
  mist_wolf: { ...TO_FIELD, label: 'Guetter un essaim' },
  hornet_queen: { screen: 'hive', label: 'Voir la Reine', tone: 'ui-btn-amber' },
  iron_mole: { screen: 'prestige', label: 'Voir le Palier 4', tone: 'ui-btn-amber' },
  cursed_scarecrow: { screen: 'plan', label: 'Ouvrir le Plan', tone: 'ui-btn-amber' },
  storm_heron: { ...TO_FIELD, label: 'Guetter l’or ailé' },
  frost_bear: { screen: 'prestige', label: 'Voir le Palier 5', tone: 'ui-btn-amber' },
  amber_dragon: { ...TO_FIELD, label: 'Porter la Couronne' },
};

/** Places that strengthen the scythe, in the order they usually help. */
const DAMAGE_SCREENS = [
  { screen: 'bench', label: 'Établi' },
  { screen: 'shop', label: 'Boutique' },
  { screen: 'mill', label: 'Moulin' },
  { screen: 'village', label: 'Village' },
  { screen: 'prestige', label: 'Prestige' },
] as const satisfies readonly { screen: MenuIconId; label: string }[];

interface PanelProps {
  bossId: BossId;
  result: FightResult;
  onStart: () => void;
  onClose: () => void;
  onOpenScreen: (screen: MenuIconId) => void;
}

export function BossVictoryPanel({ bossId, result, onStart, onClose, onOpenScreen }: PanelProps) {
  const { unlocksLabel, victorySummary } = BOSSES[bossId];
  const reward = VICTORY_REWARDS[bossId];
  const { stars, previousStars, firstWin } = result;
  const gained = Math.max(0, stars - previousStars);
  return (
    <div className="pointer-events-auto ui-card is-afford w-full max-w-[310px] p-3.5 text-center text-balance space-y-2.5">
      <div className="text-base font-black text-[var(--ui-text-main)]">Victoire !</div>
      <BossStars stars={stars} className="w-8 h-8" />
      {gained > 0 && (
        <div className="text-[11px] font-black text-[var(--ui-text-gain)]">
          +{gained * STAR_BONUS_PCT} % de dégâts et de récolte
        </div>
      )}
      {firstWin && (
        <div className="space-y-1">
          <div className="text-[11px] font-black text-[#9c5a08]">{unlocksLabel}</div>
          <div className="text-xs font-bold text-[var(--ui-text-main)]">{victorySummary}</div>
        </div>
      )}
      <div className="flex items-center gap-2">
        <button type="button" onClick={onClose} className="ui-btn ui-btn-wood px-3 min-h-[44px] text-xs">
          Champ
        </button>
        {firstWin ? (
          <button
            type="button"
            onClick={() => (reward.screen ? onOpenScreen(reward.screen) : onClose())}
            className={`ui-btn ${reward.tone} flex-1 min-h-[44px] text-xs flex items-center justify-center gap-1.5`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{reward.label}</span>
          </button>
        ) : (
          <RetryButton label="Revanche" onStart={onStart} />
        )}
      </div>
    </div>
  );
}

/** Says how close it was, and where to get stronger. */
export function BossDefeatPanel({
  bossId,
  result,
  state,
  onStart,
  onClose,
  onOpenScreen,
}: PanelProps & { state: GameState }) {
  const { hpLeft, zoneHits } = result;
  const screens = DAMAGE_SCREENS.filter(({ screen }) => getScreenLockBoss(state, screen) === null);
  return (
    <div className="pointer-events-auto ui-card w-full max-w-[310px] p-3 text-center text-balance space-y-2.5">
      <div className="text-sm font-black text-[var(--ui-text-short)]">{BOSSES[bossId].fleeMessage}</div>
      <div className="space-y-1">
        <div className="ui-well h-3 overflow-hidden">
          <div className="h-full bg-[#e03628]" style={{ width: `${hpLeft * 100}%` }} />
        </div>
        <div className="text-[11px] font-black tabular-nums">
          Il lui restait {formatPercent(hpLeft, hpLeft < 0.1 ? 1 : 0)} de sa vie
          {zoneHits > 0 && ` · étourdi ${zoneHits} fois`}
        </div>
      </div>
      <div className="flex items-start justify-center gap-3">
        {screens.map(({ screen, label }) => (
          <button
            key={screen}
            type="button"
            onClick={() => onOpenScreen(screen)}
            className="flex flex-col items-center gap-0.5 text-[10px] font-black"
          >
            <span data-place={screen} className="ui-tile w-11 h-11 flex items-center justify-center">
              <img src={getMenuIconUrl(screen)} alt="" aria-hidden="true" className="w-7 h-7 pixelated" />
            </span>
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onClose} className="ui-btn ui-btn-wood flex-1 min-h-[42px] text-xs">
          Champ
        </button>
        <RetryButton label="Retenter" onStart={onStart} />
      </div>
    </div>
  );
}

function RetryButton({ label, onStart }: { label: string; onStart: () => void }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className="ui-btn ui-btn-danger flex-1 min-h-[42px] text-xs flex items-center justify-center gap-1"
    >
      <Swords className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}
