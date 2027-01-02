import { useState, type ReactNode } from 'react';
import { getBossIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import { BOSSES } from '../engine/config';
import { getScreenLockBoss } from '../engine/simulation';
import type { GameState, MenuIconId, MenuScreenId } from '../engine/types';
import type { Popped } from './hooks/usePopped';
import { WalletPills } from './shared/WalletPills';
import type { Spending } from './wallet';
import { ArrowLeft } from './shared/icons';

const SCREEN_LABELS: Record<MenuIconId, string> = {
  bench: 'Établi',
  prestige: 'Prestige',
  shop: 'Boutique',
  talents: 'Talents',
  hive: 'Ruche',
  mill: 'Moulin',
  market: 'Marché',
  barn: 'Grange',
  village: 'Village',
  plan: 'Plan',
  stats: 'Stats',
  settings: 'Options',
};

/**
 * Hub content, split by what Prestige does to the upgrades of each place: reset or kept.
 * A new screen only needs an entry here: the grid wraps and scrolls.
 */
const HUB_SECTIONS: readonly { label: string; screens: readonly MenuIconId[] }[] = [
  { label: 'Ce cycle', screens: ['bench'] },
  { label: 'Permanent', screens: ['barn', 'prestige', 'shop', 'talents', 'hive', 'mill', 'market', 'plan', 'village'] },
  { label: 'Le carnet', screens: ['stats', 'settings'] },
];

interface HubTileProps {
  id: MenuIconId;
  state: GameState;
  hasBadge: boolean;
  onOpen: () => void;
}

function HubTile({ id, state, hasBadge, onOpen }: HubTileProps) {
  const label = SCREEN_LABELS[id];
  const lockBoss = getScreenLockBoss(state, id);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={lockBoss ? `${label}, à débloquer : vaincre ${BOSSES[lockBoss].name}` : undefined}
      className="group flex flex-col items-center gap-1.5"
    >
      <span
        data-place={id}
        className={`ui-tile relative w-[56px] h-[56px] flex items-center justify-center ${
          lockBoss ? 'is-locked' : ''
        }`}
      >
        <img
          src={getMenuIconUrl(id)}
          alt=""
          aria-hidden="true"
          className={`w-8 h-8 pixelated ${lockBoss ? 'grayscale opacity-40' : ''}`}
        />
        {lockBoss && (
          <img
            src={getBossIconUrl(lockBoss)}
            alt=""
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 w-5 h-5 pixelated"
          />
        )}
        {hasBadge && (
          <span
            role="img"
            aria-label="Action disponible"
            className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#5bd446] border-2 border-[#17300c]"
          />
        )}
      </span>
      <span
        className={`text-[11px] font-black leading-none text-[var(--place-ink)] ${
          lockBoss ? 'opacity-70' : ''
        }`}
      >
        {label}
      </span>
    </button>
  );
}

interface MenuOverlayProps {
  open: boolean;
  screen: MenuScreenId;
  state: GameState;
  badges: Partial<Record<MenuIconId, boolean>>;
  spent: Popped<Spending> | null;
  onNavigate: (screen: MenuScreenId) => void;
  renderScreen: (screen: MenuIconId) => ReactNode;
}

/**
 * Farm menu: a hub of places, then one screen per place. `data-place` selects the material
 * (wood, honey, stone, dew, amber…) of each screen and tile, see `index.css`.
 */
export function MenuOverlay({
  open,
  screen,
  state,
  badges,
  spent,
  onNavigate,
  renderScreen,
}: MenuOverlayProps) {
  // Remember where the player comes from, so going back slides the other way.
  const shown = open ? screen : null;
  const [trail, setTrail] = useState<{ shown: MenuScreenId | null; from: MenuScreenId | null }>({
    shown,
    from: null,
  });
  if (trail.shown !== shown) setTrail({ shown, from: trail.shown });

  if (!open) return null;
  const from = trail.shown === shown ? trail.from : trail.shown;
  const enter =
    from === null
      ? 'animate-page-enter'
      : screen === 'hub'
        ? 'animate-subpage-back'
        : 'animate-subpage-enter';
  const title =
    screen === 'hub' ? 'La ferme' : screen === 'plan' ? 'Plan du champ' : SCREEN_LABELS[screen];

  return (
    <section
      key={screen}
      role="dialog"
      aria-label={screen === 'hub' ? 'Menu de la ferme' : title}
      data-place={screen}
      className={`ui-place absolute inset-0 z-30 flex flex-col ${enter}`}
    >
      <header className="ui-place-header px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-2 flex flex-wrap items-center gap-x-2 gap-y-1 shrink-0">
        {screen !== 'hub' && (
          <>
            <button
              type="button"
              onClick={() => onNavigate('hub')}
              aria-label="Retour au menu"
              className="ui-btn ui-btn-wood w-10 h-9 shrink-0 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <img
              src={getMenuIconUrl(screen)}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 pixelated shrink-0"
            />
          </>
        )}
        {/* Natural width: the resources go below the title rather than cut it */}
        <h2 className="flex-auto min-w-0 h-9 flex items-center font-title text-[22px]">
          <span className="truncate">{title}</span>
        </h2>
        <WalletPills screen={screen} state={state} spent={spent} />
      </header>

      <div className="flex-1 overflow-y-auto mobile-scroll px-3 pt-3 pb-4">
        {screen === 'hub' ? (
          <div className="space-y-5">
            {HUB_SECTIONS.map((section) => (
              <div key={section.label} className="space-y-2">
                <h3 className="font-title text-[17px] text-[var(--place-ink)] opacity-80">
                  {section.label}
                </h3>
                <div className="grid grid-cols-4 gap-x-2.5 gap-y-3.5">
                  {section.screens.map((id) => (
                    <HubTile
                      key={id}
                      id={id}
                      state={state}
                      hasBadge={Boolean(badges[id])}
                      onOpen={() => onNavigate(id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          renderScreen(screen)
        )}
      </div>
    </section>
  );
}
