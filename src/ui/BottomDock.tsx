import { getDockFarmIconUrl, getDockMenuIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import type { GameState } from '../engine/types';
import { DewVialButton } from './DewVialButton';

interface BottomDockProps {
  state: GameState;
  benchActive: boolean;
  shopActive: boolean;
  overlayActive: boolean;
  benchBadge: boolean;
  badgeCount: number;
  onToggleBench: () => void;
  onToggleMenu: () => void;
  onToggleShop: () => void;
  onClaimPearls: () => boolean;
}

/** Bottom dock: Bench, Menu (or back to the farm) and the Dew vial. */
export function BottomDock({
  state,
  benchActive,
  shopActive,
  overlayActive,
  benchBadge,
  badgeCount,
  onToggleBench,
  onToggleMenu,
  onToggleShop,
  onClaimPearls,
}: BottomDockProps) {
  return (
    <footer className="ui-bar-bottom relative z-40 overflow-visible px-2.5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleBench}
          className={`ui-btn relative flex-[1.15] h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
            benchActive ? 'ui-btn-active' : 'ui-btn-wood'
          }`}
        >
          <img
            src={getMenuIconUrl('bench')}
            alt=""
            aria-hidden="true"
            className="w-5 h-5 pixelated shrink-0"
          />
          <span>Établi</span>
          {benchBadge && !benchActive && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e]" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMenu}
          aria-label={overlayActive ? 'Revenir à la ferme' : 'Ouvrir le Menu'}
          className={`ui-btn relative flex-1 h-[42px] px-2.5 flex items-center justify-center gap-1.5 text-xs ${
            overlayActive ? 'ui-btn-wood' : 'ui-btn-amber'
          }`}
        >
          <img
            src={overlayActive ? getDockFarmIconUrl() : getDockMenuIconUrl()}
            alt=""
            aria-hidden="true"
            className="w-5 h-5 pixelated shrink-0"
          />
          <span>{overlayActive ? 'Ferme' : 'Menu'}</span>
          {!overlayActive && badgeCount > 0 && (
            <span className="absolute -top-1.5 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5bd446] border border-[#211007] text-[9px] font-black text-[#12260a] flex items-center justify-center">
              {badgeCount}
            </span>
          )}
        </button>

        <DewVialButton
          state={state}
          shopActive={shopActive}
          overlayActive={overlayActive}
          onClaimPearls={onClaimPearls}
          onToggleShop={onToggleShop}
        />
      </div>
    </footer>
  );
}
