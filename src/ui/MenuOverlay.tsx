import { ArrowLeft, Lock, Palette, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { getMenuIconUrl } from '../canvas/menuIcons';
import { isMenuUnlockMet } from '../engine/simulation';
import type { GameState, MenuScreenId, MenuThemeId } from '../engine/types';
import {
  DARK_SCRIM_SCREENS,
  HUB_SECTIONS,
  HUB_THEMES,
  MENU_TILES,
  THEME_CYCLE,
  TILE_BY_ID,
  type HubSectionId,
  type MenuTileStyle,
} from './menuConfig';

export type { MenuScreenId };

interface MenuOverlayProps {
  open: boolean;
  screen: MenuScreenId;
  state: GameState;
  onNavigate: (screen: MenuScreenId) => void;
  onClose: () => void;
  onChangeTheme: (theme: MenuThemeId) => void;
  badges: Partial<Record<MenuScreenId, boolean>>;
  renderScreen: (screen: Exclude<MenuScreenId, 'hub'>) => ReactNode;
}

interface IndexedHubSection {
  id: HubSectionId;
  label: string;
  tiles: { tile: MenuTileStyle; delayMs: number }[];
}

export function MenuOverlay({
  open,
  screen,
  state,
  onNavigate,
  onClose,
  onChangeTheme,
  badges,
  renderScreen,
}: MenuOverlayProps) {
  if (!open) return null;

  const themeId = state.settings.menuTheme ?? 'parchment';
  const theme = HUB_THEMES[themeId];
  const reduced = state.settings.reducedMotion;

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(themeId);
    onChangeTheme(THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]);
  };

  if (screen === 'hub') {
    const nextLockedTile = MENU_TILES.find((t) => !isMenuUnlockMet(state, t.id));
    const visibleSections: IndexedHubSection[] = [];
    let staggerIdx = 0;
    for (const sec of HUB_SECTIONS) {
      const matching = MENU_TILES.filter(
        (t) => t.section === sec.id && isMenuUnlockMet(state, t.id),
      );
      if (matching.length === 0) continue;
      visibleSections.push({
        id: sec.id,
        label: sec.label,
        tiles: matching.map((tile) => ({ tile, delayMs: staggerIdx++ * 18 })),
      });
    }

    return (
      <section
        role="dialog"
        aria-label="Menu de la ferme"
        className={`absolute inset-0 z-30 flex flex-col ${theme.scrimBg} transition-colors duration-200 ${
          reduced ? '' : 'animate-page-enter'
        }`}
      >
        <div className="flex-1 overflow-y-auto mobile-scroll px-3 pt-2.5 pb-4 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {/* Compact top utility row inside Hub */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f7c954] drop-shadow-xs">
                ✦ L’Épi d’Ambre • Niv.{state.allRun.playerLevel} • V.{state.currentRun.currentWave}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={cycleTheme}
                  aria-label={`Changer le thème (${theme.name})`}
                  className="h-7 px-2 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 flex items-center gap-1.5 text-[10px] font-extrabold text-[#fff4d6] active:scale-95 transition"
                >
                  <Palette className="w-3 h-3" />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/70"
                    style={{ backgroundColor: theme.swatch }}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer le menu"
                  className="w-7 h-7 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 flex items-center justify-center text-[#fdf6e7] active:scale-95 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Obelisk-style ribbon sections + compact 4-column frameless icons */}
            {visibleSections.map((sec) => (
              <div key={sec.id} className="space-y-2.5">
                <div
                  className={`inline-flex items-center min-w-[140px] px-2.5 py-0.5 rounded-r-md border-l-2 border-y border-r text-[11px] font-black tracking-wide shadow-xs -ml-3 pl-4 ${theme.ribbonBg}`}
                >
                  {sec.label}
                </div>

                <div className="grid grid-cols-4 gap-x-2.5 gap-y-3">
                  {sec.tiles.map(({ tile, delayMs }) => {
                    const hasBadge = Boolean(badges[tile.id]);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => onNavigate(tile.id)}
                        style={reduced ? undefined : { animationDelay: `${delayMs}ms` }}
                        className={`group flex flex-col items-center gap-1 focus:outline-none ${
                          reduced ? '' : 'animate-tile-pop'
                        }`}
                      >
                        <span
                          style={tile.patternStyle}
                          className={`relative w-[62px] h-[62px] rounded-[15px] border-2 border-b-[5px] ${tile.borderColor} bg-gradient-to-b ${tile.cardBg} shadow-md flex items-center justify-center transition-all duration-100 group-active:translate-y-[3px] group-active:border-b-2 group-active:scale-95`}
                        >
                          <span className="pointer-events-none absolute top-1 left-2 right-2 h-1.5 rounded-full bg-white/22" />
                          <img
                            src={getMenuIconUrl(tile.id)}
                            alt=""
                            aria-hidden="true"
                            className="w-10 h-10 pixelated drop-shadow-[0_2px_2px_rgba(0,0,0,0.4)] transition-transform duration-150 group-active:scale-90"
                          />
                          {hasBadge && (
                            <span
                              aria-label="Action disponible"
                              className={`absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-[#5bd446] border-2 border-[#1a0f08] shadow-sm ${
                                reduced ? '' : 'animate-badge-ring'
                              }`}
                            />
                          )}
                        </span>

                        <span
                          className={`text-[11px] font-black tracking-tight leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${theme.labelColor}`}
                        >
                          {tile.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {nextLockedTile && (
            <div
              className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-center gap-1.5 text-[10px] font-bold ${theme.hintBg}`}
            >
              <Lock className="w-3 h-3 shrink-0 opacity-80" />
              <span>
                Prochain accès : <strong>{nextLockedTile.label}</strong> ({nextLockedTile.unlockHint})
              </span>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Level 2: Dedicated Screen directly over the live farm (TopHud & BottomDock stay visible!)
  const activeTile = TILE_BY_ID[screen];
  const isDarkScrim = DARK_SCRIM_SCREENS.has(screen);

  return (
    <section
      key={screen}
      role="dialog"
      aria-label={activeTile.label}
      className={`absolute inset-0 z-30 flex flex-col ${
        isDarkScrim ? theme.scrimBg : 'bg-[#efe2c8]/95 backdrop-blur-[2px]'
      } ${reduced ? '' : 'animate-subpage-enter'}`}
    >
      <header
        style={activeTile.patternStyle}
        className={`bg-gradient-to-r ${activeTile.headerBg} text-[#fdf6e7] border-b-2 border-[#26160c] px-2 py-1.5 flex items-center justify-between gap-2 shrink-0 shadow-sm`}
      >
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          aria-label="Retour au Menu"
          className="h-8 px-2 rounded-lg bg-black/25 hover:bg-black/35 border border-white/20 flex items-center gap-1 text-[11px] font-extrabold active:scale-95 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Menu</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
          <img
            src={getMenuIconUrl(screen)}
            alt=""
            aria-hidden="true"
            className="w-6 h-6 pixelated shrink-0 drop-shadow-sm"
          />
          <h2 className="text-xs font-black truncate leading-tight">{activeTile.label}</h2>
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

      <div className="flex-1 overflow-y-auto mobile-scroll px-2.5 pt-2 pb-4">
        {renderScreen(screen)}
      </div>
    </section>
  );
}
