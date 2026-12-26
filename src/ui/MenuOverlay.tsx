import { ArrowLeft, Lock, Palette, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { getMenuIconUrl, type MenuIconId } from '../canvas/menuIcons';
import { HERBARIUM_UNLOCK_WAVE } from '../engine/config';
import { isMenuUnlockMet } from '../engine/simulation';
import type { GameState, MenuThemeId } from '../engine/types';

export type MenuScreenId =
  | 'hub'
  | 'bench'
  | 'obelisk'
  | 'mill'
  | 'market'
  | 'milestones'
  | 'amber'
  | 'fairs'
  | 'seasons'
  | 'almanac'
  | 'herbarium'
  | 'prestige'
  | 'settings';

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

type HubSectionId = 'season' | 'permanent' | 'misc';

interface MenuTileStyle {
  id: MenuIconId;
  label: string;
  section: HubSectionId;
  unlockHint?: string;
  cardBg: string;
  borderColor: string;
  headerBg: string;
  patternStyle: React.CSSProperties;
}

const MENU_TILES: MenuTileStyle[] = [
  {
    id: 'bench',
    label: 'Établi',
    section: 'season',
    cardBg: 'from-[#6ea84c] via-[#548a36] to-[#3d6b24]',
    borderColor: 'border-[#1d380e]',
    headerBg: 'from-[#4d7d31] to-[#385e22]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 14px)',
    },
  },
  {
    id: 'obelisk',
    label: 'Obélisque',
    section: 'permanent',
    cardBg: 'from-[#757a8c] via-[#565a6b] to-[#393c4a]',
    borderColor: 'border-[#1c1d26]',
    headerBg: 'from-[#525669] to-[#363947]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(255,224,102,0.12) 0 5px, transparent 5px 13px)',
    },
  },
  {
    id: 'mill',
    label: 'Moulin',
    section: 'permanent',
    unlockHint: 'Boss #1 — Menhir du Sillon',
    cardBg: 'from-[#eb9f3e] via-[#cc7b23] to-[#a35c12]',
    borderColor: 'border-[#542b06]',
    headerBg: 'from-[#ba6d1c] to-[#8f5010]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(255,244,210,0.18) 1.5px, transparent 1.5px)',
      backgroundSize: '11px 11px',
    },
  },
  {
    id: 'market',
    label: 'Marché',
    section: 'season',
    unlockHint: 'Boss #2 — Gardien des Halles',
    cardBg: 'from-[#de5f43] via-[#ba442b] to-[#912e1a]',
    borderColor: 'border-[#4a1409]',
    headerBg: 'from-[#ad3c24] to-[#822916]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(90deg, rgba(255,245,222,0.11) 0 9px, transparent 9px 18px)',
    },
  },
  {
    id: 'milestones',
    label: 'Paliers',
    section: 'season',
    unlockHint: 'Boss #2 — Gardien des Halles',
    cardBg: 'from-[#3e92b5] via-[#2b708f] to-[#1c506b]',
    borderColor: 'border-[#0c2938]',
    headerBg: 'from-[#286885] to-[#1b4b63]',
    patternStyle: {
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'amber',
    label: 'Ambre',
    section: 'permanent',
    unlockHint: 'Boss #3 — Stèle d’Ambre',
    cardBg: 'from-[#f5b433] via-[#d98014] to-[#a65208]',
    borderColor: 'border-[#522403]',
    headerBg: 'from-[#c76e0e] to-[#8c4405]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(60deg, rgba(255,245,196,0.15) 0 5px, transparent 5px 13px)',
    },
  },
  {
    id: 'fairs',
    label: 'Foires',
    section: 'permanent',
    unlockHint: 'Boss #4 — Totem des Gerbes',
    cardBg: 'from-[#f5c447] via-[#d99d21] to-[#b3780e]',
    borderColor: 'border-[#543604]',
    headerBg: 'from-[#c78c16] to-[#99680b]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(255,252,224,0.18) 0 5px, transparent 5px 12px)',
    },
  },
  {
    id: 'prestige',
    label: 'Ascension',
    section: 'permanent',
    unlockHint: 'Boss #5 — Obélisque d’Ascension',
    cardBg: 'from-[#625ac2] via-[#453d9c] to-[#2c2570]',
    borderColor: 'border-[#15103b]',
    headerBg: 'from-[#3e378c] to-[#2a2366]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(186,242,255,0.24) 1.5px, transparent 1.5px)',
      backgroundSize: '14px 14px',
    },
  },
  {
    id: 'seasons',
    label: 'Saisons',
    section: 'permanent',
    unlockHint: '1ère Ascension',
    cardBg: 'from-[#42a896] via-[#2b7d70] to-[#1b544b]',
    borderColor: 'border-[#0c2b26]',
    headerBg: 'from-[#2d7d70] to-[#1b544b]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 14px)',
    },
  },
  {
    id: 'almanac',
    label: 'Almanach',
    section: 'permanent',
    unlockHint: 'Boss #5 — Obélisque d’Ascension',
    cardBg: 'from-[#935ec7] via-[#703fa1] to-[#51277a]',
    borderColor: 'border-[#260e3d]',
    headerBg: 'from-[#693a96] to-[#4b2570]',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(240,220,255,0.18) 1.5px, transparent 1.5px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'herbarium',
    label: 'Herbier',
    section: 'permanent',
    unlockHint: `Boss #7 ou Vague ${HERBARIUM_UNLOCK_WAVE}`,
    cardBg: 'from-[#3fa891] via-[#2b8270] to-[#1c5e50]',
    borderColor: 'border-[#0b2b24]',
    headerBg: 'from-[#287867] to-[#1a574a]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0 4px, transparent 4px 11px)',
    },
  },
  {
    id: 'settings',
    label: 'Options',
    section: 'misc',
    cardBg: 'from-[#7d5e43] via-[#614731] to-[#473322]',
    borderColor: 'border-[#21150b]',
    headerBg: 'from-[#5c422c] to-[#402d1d]',
    patternStyle: {
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,235,205,0.07) 0 2px, transparent 2px 8px)',
    },
  },
];

const TILE_BY_ID: Record<MenuIconId, MenuTileStyle> = MENU_TILES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MenuIconId, MenuTileStyle>,
);

const HUB_SECTIONS: { id: HubSectionId; label: string }[] = [
  { id: 'season', label: 'Cette Saison' },
  { id: 'permanent', label: 'Permanent' },
  { id: 'misc', label: 'Autres' },
];

// Translucent Obelisk-style dark scrims so the live farm stays subtly visible behind!
const HUB_THEMES: Record<
  MenuThemeId,
  {
    name: string;
    swatch: string;
    scrimBg: string;
    ribbonBg: string;
    labelColor: string;
    hintBg: string;
  }
> = {
  parchment: {
    name: 'Ambre',
    swatch: '#d98a36',
    scrimBg: 'bg-[#1c130d]/84 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#6b4226]/90 border-[#c9843e]/75 text-[#fff4dc]',
    labelColor: 'text-[#faf1e1]',
    hintBg: 'bg-[#291a10]/88 border-[#7a4f2d] text-[#ebcfa4]',
  },
  oak: {
    name: 'Chêne',
    swatch: '#4a3220',
    scrimBg: 'bg-[#140e0a]/85 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#573d2c]/85 border-[#7a5842]/60 text-[#f7ebda]',
    labelColor: 'text-[#f5e7cf]',
    hintBg: 'bg-[#241912]/85 border-[#5c4432] text-[#dbc29e]',
  },
  starlight: {
    name: 'Étoilé',
    swatch: '#273859',
    scrimBg: 'bg-[#0e1526]/86 backdrop-blur-[1.5px]',
    ribbonBg: 'bg-[#2c3f63]/85 border-[#4c699c]/60 text-[#e6f2ff]',
    labelColor: 'text-[#e3f1ff]',
    hintBg: 'bg-[#19243b]/85 border-[#3d537d] text-[#bfd9f5]',
  },
};

const THEME_CYCLE: MenuThemeId[] = ['parchment', 'oak', 'starlight'];

// Upgrade screens rendered with sleek dark-inset slim rows over the live translucent farm
const DARK_SCRIM_SCREENS = new Set<MenuIconId>([
  'bench',
  'obelisk',
  'mill',
  'market',
  'seasons',
  'almanac',
  'amber',
]);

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
    let staggerIdx = 0;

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
            {HUB_SECTIONS.map((sec) => {
              const tiles = MENU_TILES.filter(
                (t) => t.section === sec.id && isMenuUnlockMet(state, t.id),
              );
              if (tiles.length === 0) return null;
              return (
                <div key={sec.id} className="space-y-2.5">
                  <div
                    className={`inline-flex items-center min-w-[140px] px-2.5 py-0.5 rounded-r-md border-l-2 border-y border-r text-[11px] font-black tracking-wide shadow-xs -ml-3 pl-4 ${theme.ribbonBg}`}
                  >
                    {sec.label}
                  </div>

                  <div className="grid grid-cols-4 gap-x-2.5 gap-y-3">
                    {tiles.map((tile) => {
                      const hasBadge = Boolean(badges[tile.id]);
                      const delayMs = staggerIdx * 18;
                      staggerIdx += 1;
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
              );
            })}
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
