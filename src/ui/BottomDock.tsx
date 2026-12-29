import { getDockFarmIconUrl, getDockMenuIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import type { ActiveItemId, GameState } from '../engine/types';
import { ActiveItemRail } from './ActiveItemRail';
import { DewVialButton } from './DewVialButton';

interface DockTileProps {
  label: string;
  iconUrl: string;
  active: boolean;
  /** `true` shows a plain dot, a number shows how many places have something to do. */
  badge: boolean | number;
  onClick: () => void;
}

/** Square button that never moves nor changes meaning. A second tap closes its screen. */
function DockTile({ label, iconUrl, active, badge, onClick }: DockTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`ui-btn relative w-[46px] h-[42px] shrink-0 flex flex-col items-center justify-center leading-none ${
        active ? 'ui-btn-active' : 'ui-btn-wood'
      }`}
    >
      <img src={iconUrl} alt="" aria-hidden="true" className="w-[22px] h-[22px] pixelated" />
      <span className="text-[9px] font-black mt-0.5">{label}</span>
      {!active && badge === true && (
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1d380e]" />
      )}
      {!active && typeof badge === 'number' && badge > 0 && (
        <span className="absolute -top-1.5 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5bd446] border border-[#211007] text-[9px] font-black text-[#12260a] flex items-center justify-center">
          {badge}
        </span>
      )}
    </button>
  );
}

interface BottomDockProps {
  state: GameState;
  benchActive: boolean;
  hubActive: boolean;
  shopActive: boolean;
  overlayActive: boolean;
  benchBadge: boolean;
  menuBadgeCount: number;
  onToggleBench: () => void;
  onToggleMenu: () => void;
  onToggleShop: () => void;
  onBackToField: () => void;
  onClaimPearls: () => boolean;
  onActivateItem: (id: ActiveItemId) => void;
}

/** One row: Bench and Menu, then the items (or the way back to the field), then the Dew vial. */
export function BottomDock({
  state,
  benchActive,
  hubActive,
  shopActive,
  overlayActive,
  benchBadge,
  menuBadgeCount,
  onToggleBench,
  onToggleMenu,
  onToggleShop,
  onBackToField,
  onClaimPearls,
  onActivateItem,
}: BottomDockProps) {
  return (
    <footer className="ui-bar-bottom relative z-40 overflow-visible px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shrink-0">
      <div className="flex items-center gap-1.5">
        <DockTile
          label="Établi"
          iconUrl={getMenuIconUrl('bench')}
          active={benchActive}
          badge={benchBadge}
          onClick={onToggleBench}
        />
        <DockTile
          label="Menu"
          iconUrl={getDockMenuIconUrl()}
          active={hubActive}
          badge={menuBadgeCount}
          onClick={onToggleMenu}
        />

        <div className="flex-1 min-w-0 flex justify-center">
          {overlayActive ? (
            <button
              type="button"
              onClick={onBackToField}
              aria-label="Revenir au champ"
              className="ui-btn ui-btn-amber w-full h-[42px] flex items-center justify-center gap-1.5 text-xs"
            >
              <img
                src={getDockFarmIconUrl()}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 pixelated shrink-0"
              />
              <span>Champ</span>
            </button>
          ) : (
            <ActiveItemRail state={state} onActivateItem={onActivateItem} />
          )}
        </div>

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
