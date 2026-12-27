import { ArrowLeft, Lock, X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { getMenuIconUrl } from '../canvas/menuIcons';
import { isPrestigeUnlocked } from '../engine/simulation';
import type { GameState, MenuIconId, MenuScreenId } from '../engine/types';

interface MenuTileConfig {
  id: MenuIconId;
  label: string;
  cardBg: string;
  borderColor: string;
  headerBg: string;
  patternStyle: CSSProperties;
}

const MENU_TILES: readonly MenuTileConfig[] = [
  {
    id: 'bench',
    label: 'Établi',
    cardBg: 'from-[#6ea84c] via-[#548a36] to-[#3d6b24]',
    borderColor: 'border-[#1d380e]',
    headerBg: 'from-[#4d7d31] to-[#385e22]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 14px)',
    },
  },
  {
    id: 'prestige',
    label: 'Prestige',
    cardBg: 'from-[#e09826] via-[#bd7013] to-[#8c4b09]',
    borderColor: 'border-[#3d1d04]',
    headerBg: 'from-[#a66011] to-[#784108]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,245,190,0.1) 0 5px, transparent 5px 12px)',
    },
  },
  {
    id: 'settings',
    label: 'Options',
    cardBg: 'from-[#7d5e43] via-[#614731] to-[#473322]',
    borderColor: 'border-[#21150b]',
    headerBg: 'from-[#5c422c] to-[#402d1d]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,235,205,0.07) 0 2px, transparent 2px 8px)',
    },
  },
];

const TILE_BY_ID: Record<MenuIconId, MenuTileConfig> = {
  bench: MENU_TILES[0],
  prestige: MENU_TILES[1],
  settings: MENU_TILES[2],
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

  if (screen === 'hub') {
    return (
      <section
        role="dialog"
        aria-label="Menu de la ferme"
        className={`absolute inset-0 z-30 flex flex-col bg-[#1c130d]/85 backdrop-blur-[2px] ${
          reduced ? '' : 'animate-page-enter'
        }`}
      >
        <div className="flex-1 overflow-y-auto mobile-scroll px-3.5 pt-[calc(0.65rem+env(safe-area-inset-top))] pb-4 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#f7c954]">
              ✦ L’Épi d’Ambre • Vague {state.currentWave} · Niv. {state.runLevel}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le menu"
              className="w-8 h-8 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 flex items-center justify-center text-[#fdf6e7] active:scale-95 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center min-w-[132px] px-2.5 py-0.5 rounded-r-md border-l-2 border-y border-r bg-[#6b4226]/90 border-[#c9843e]/75 text-[#fff4dc] text-[11px] font-black tracking-wide shadow-xs -ml-3.5 pl-4">
              Ferme du Val
            </div>

            <div className="grid grid-cols-4 gap-x-3 gap-y-4">
              {MENU_TILES.map((tile, idx) => {
                const hasBadge = Boolean(badges[tile.id]);
                const locked = tile.id === 'prestige' && !prestigeOpen;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => onNavigate(tile.id)}
                    style={reduced ? undefined : { animationDelay: `${idx * 25}ms` }}
                    className={`group flex flex-col items-center gap-1.5 focus:outline-none ${
                      reduced ? '' : 'animate-tile-pop'
                    }`}
                  >
                    <span
                      style={tile.patternStyle}
                      className={`relative w-[56px] h-[56px] rounded-[13px] border-2 border-b-[4px] ${tile.borderColor} bg-gradient-to-b ${tile.cardBg} shadow-md flex items-center justify-center transition-all duration-100 group-active:translate-y-[2px] group-active:border-b-2 group-active:scale-95 ${
                        locked ? 'brightness-75 saturate-75' : ''
                      }`}
                    >
                      <span className="pointer-events-none absolute top-1 left-2 right-2 h-1 rounded-full bg-white/20" />
                      <img
                        src={getMenuIconUrl(tile.id)}
                        alt=""
                        aria-hidden="true"
                        className="w-7 h-7 pixelated drop-shadow-[0_2px_2px_rgba(0,0,0,0.4)]"
                      />
                      {locked && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#24160e] border border-[#d99b38] flex items-center justify-center text-[#ffd466]">
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}
                      {hasBadge && (
                        <span
                          aria-label="Action disponible"
                          className={`absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#5bd446] border-2 border-[#1a0f08] shadow-sm ${
                            reduced ? '' : 'animate-badge-ring'
                          }`}
                        />
                      )}
                    </span>
                    <span className="text-[11px] font-black tracking-tight leading-none text-[#faf1e1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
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
      className={`absolute inset-0 z-30 flex flex-col bg-[#16100b]/84 backdrop-blur-[1.5px] ${
        reduced ? '' : 'animate-subpage-enter'
      }`}
    >
      <header
        style={activeTile.patternStyle}
        className={`bg-gradient-to-r ${activeTile.headerBg} text-[#fdf6e7] border-b-2 border-[#26160c] px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 shrink-0 shadow-sm`}
      >
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          aria-label="Retour au Menu"
          className="h-8 px-2.5 rounded-lg bg-black/25 hover:bg-black/35 border border-white/20 flex items-center gap-1 text-[11px] font-extrabold active:scale-95 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Menu</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
          <img
            src={getMenuIconUrl(screen)}
            alt=""
            aria-hidden="true"
            className="w-5 h-5 pixelated shrink-0"
          />
          <h2 className="text-xs font-black truncate">{activeTile.label}</h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Revenir à la ferme"
          className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/35 border border-white/20 flex items-center justify-center active:scale-95 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto mobile-scroll px-3 pt-2.5 pb-4">
        {renderScreen(screen)}
      </div>
    </section>
  );
}
