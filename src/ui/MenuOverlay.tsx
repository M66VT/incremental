import { ArrowLeft, Lock, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { getMenuIconUrl } from '../canvas/menuIcons';
import {
  isHiveUnlocked,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../engine/simulation';
import type { GameState, MenuIconId, MenuScreenId } from '../engine/types';

interface MenuTileConfig {
  id: MenuIconId;
  label: string;
  section: 'permanent' | 'run' | 'misc';
  lockHint?: string;
}

const MENU_TILES: readonly MenuTileConfig[] = [
  { id: 'shop', label: 'Boutique', section: 'permanent', lockHint: 'Boss 1' },
  { id: 'prestige', label: 'Prestige', section: 'permanent', lockHint: 'Boss 2' },
  { id: 'hive', label: 'Ruche', section: 'permanent', lockHint: 'Boss 4' },
  { id: 'market', label: 'Marché', section: 'permanent', lockHint: 'Zone 2' },
  { id: 'mill', label: 'Moulin', section: 'permanent', lockHint: 'Boss 5' },
  { id: 'bench', label: 'Établi', section: 'run' },
  { id: 'stats', label: 'Stats', section: 'misc' },
  { id: 'settings', label: 'Options', section: 'misc' },
];

const MENU_SECTIONS: readonly { id: MenuTileConfig['section']; label: string }[] = [
  { id: 'permanent', label: 'Permanent' },
  { id: 'run', label: 'Cycle en cours' },
  { id: 'misc', label: 'Carnet' },
];

const TILE_BY_ID: Record<MenuIconId, MenuTileConfig> = {
  shop: MENU_TILES[0],
  prestige: MENU_TILES[1],
  hive: MENU_TILES[2],
  market: MENU_TILES[3],
  mill: MENU_TILES[4],
  bench: MENU_TILES[5],
  stats: MENU_TILES[6],
  settings: MENU_TILES[7],
};

interface MenuOverlayProps {
  open: boolean;
  screen: MenuScreenId;
  state: GameState;
  badges: Partial<Record<MenuIconId, boolean>>;
  onNavigate: (screen: MenuScreenId) => void;
  onClose: () => void;
  renderScreen: (screen: MenuIconId) => ReactNode;
}

/**
 * Unified "Carnet de Ferme" Parchment & Ink overlay:
 * - Single warm paper material & crisp ink rules across Hub and all sub-screens.
 * - Eliminates rainbow headers and nested dark-box clutter.
 */
export function MenuOverlay({
  open,
  screen,
  state,
  badges,
  onNavigate,
  onClose,
  renderScreen,
}: MenuOverlayProps) {
  if (!open) return null;
  const reduced = state.settings.reducedMotion;
  const prestigeOpen = isPrestigeUnlocked(state);
  const shopOpen = isShopUnlocked(state);
  const hiveOpen = isHiveUnlocked(state);
  const marketOpen = isMarketUnlocked(state);
  const millOpen = isMillUnlocked(state);

  if (screen === 'hub') {
    return (
      <section
        role="dialog"
        aria-label="Carnet de la ferme"
        className={`ui-ledger-sheet absolute inset-0 z-30 flex flex-col ${
          reduced ? '' : 'animate-page-enter'
        }`}
      >
        <header className="ui-ledger-header px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-widest text-[#24160d] truncate">
              ✦ Carnet de Ferme
            </div>
            <div className="text-[10px] font-bold text-[#664c33] tabular-nums">
              Vague {state.currentWave} · Niv.{state.runLevel}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="w-8 h-8 rounded-[3px] bg-[var(--ui-card-bg)] border-2 border-[#24160d] shadow-[0_2px_0_#24160d] flex items-center justify-center text-[#24160d] active:translate-y-[1px] active:shadow-none transition"
          >
            <X className="w-4 h-4 stroke-[2.8]" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto mobile-scroll px-3.5 py-4 space-y-5">
          {MENU_SECTIONS.map((sec) => {
            const tiles = MENU_TILES.filter(
              (t) => t.section === sec.id && (t.id !== 'market' || marketOpen),
            );
            return (
              <div key={sec.id} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-widest text-[#664c33]">
                    {sec.label}
                  </span>
                  <span className="flex-1 h-[1.5px] bg-[#24160d]/20" />
                </div>

                <div className="grid grid-cols-4 gap-x-2.5 gap-y-3.5">
                  {tiles.map((tile, idx) => {
                    const hasBadge = Boolean(badges[tile.id]);
                    const locked =
                      (tile.id === 'prestige' && !prestigeOpen) ||
                      (tile.id === 'shop' && !shopOpen) ||
                      (tile.id === 'hive' && !hiveOpen) ||
                      (tile.id === 'market' && !marketOpen) ||
                      (tile.id === 'mill' && !millOpen);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => onNavigate(tile.id)}
                        style={reduced ? undefined : { animationDelay: `${idx * 22}ms` }}
                        className={`group flex flex-col items-center gap-1.5 focus:outline-none ${
                          reduced ? '' : 'animate-tile-pop'
                        }`}
                      >
                        <span
                          className={`relative w-[56px] h-[56px] rounded-[3px] border-2 border-[#24160d] shadow-[0_3px_0_#24160d] flex items-center justify-center transition-all duration-75 group-active:translate-y-[2px] group-active:shadow-[0_1px_0_#24160d] ${
                            locked
                              ? 'bg-[#c2ab84] opacity-75'
                              : hasBadge
                                ? 'bg-[var(--ui-card-bg-afford)]'
                                : 'bg-[var(--ui-card-bg)]'
                          }`}
                        >
                          <img
                            src={getMenuIconUrl(tile.id)}
                            alt=""
                            aria-hidden="true"
                            className={`w-8 h-8 pixelated ${locked ? 'grayscale opacity-65' : ''}`}
                          />
                          {locked && (
                            <span className="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-[2px] bg-[#24160d] text-[#f2e5cb] flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          )}
                          {hasBadge && (
                            <span
                              aria-label="Action disponible"
                              className={`absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#3f8f24] border-2 border-[#24160d] ${
                                reduced ? '' : 'animate-badge-ring'
                              }`}
                            />
                          )}
                        </span>
                        {locked && tile.lockHint ? (
                          <span className="px-1.5 py-0.5 rounded-[2px] bg-[#24160d] text-[9px] font-black leading-none text-[#f2e5cb]">
                            {tile.lockHint}
                          </span>
                        ) : (
                          <span className="text-[11px] font-black tracking-tight leading-none text-[#24160d]">
                            {tile.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  const activeTile = TILE_BY_ID[screen];

  return (
    <section
      key={screen}
      role="dialog"
      aria-label={activeTile.label}
      className={`ui-ledger-sheet absolute inset-0 z-30 flex flex-col ${
        reduced ? '' : 'animate-subpage-enter'
      }`}
    >
      <header className="ui-ledger-header px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          aria-label="Retour au Menu"
          className="h-8 px-2.5 rounded-[3px] bg-[var(--ui-card-bg)] border-2 border-[#24160d] shadow-[0_2px_0_#24160d] flex items-center gap-1 text-[11px] font-black text-[#24160d] active:translate-y-[1px] active:shadow-none transition"
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[2.8]" />
          <span>Carnet</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
          <img
            src={getMenuIconUrl(screen)}
            alt=""
            aria-hidden="true"
            className="w-5 h-5 pixelated shrink-0"
          />
          <h2 className="text-xs font-black uppercase tracking-wider text-[#24160d] truncate">
            {activeTile.label}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Revenir à la ferme"
          className="w-8 h-8 rounded-[3px] bg-[var(--ui-card-bg)] border-2 border-[#24160d] shadow-[0_2px_0_#24160d] flex items-center justify-center text-[#24160d] active:translate-y-[1px] active:shadow-none transition"
        >
          <X className="w-4 h-4 stroke-[2.8]" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto mobile-scroll px-3 pt-2.5 pb-4">
        {renderScreen(screen)}
      </div>
    </section>
  );
}
