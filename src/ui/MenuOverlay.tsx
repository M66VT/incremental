import {
  ArrowLeft,
  Award,
  BookOpen,
  Cog,
  Hammer,
  Layers,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type MenuScreenId =
  | 'hub'
  | 'bench'
  | 'mill'
  | 'market'
  | 'fairs'
  | 'almanac'
  | 'herbarium'
  | 'prestige'
  | 'settings';

interface MenuOverlayProps {
  open: boolean;
  screen: MenuScreenId;
  onNavigate: (screen: MenuScreenId) => void;
  onClose: () => void;
  badges: Partial<Record<MenuScreenId, boolean>>;
  renderScreen: (screen: Exclude<MenuScreenId, 'hub'>) => ReactNode;
}

interface MenuSquareDef {
  id: Exclude<MenuScreenId, 'hub'>;
  ariaLabel: string;
  icon: typeof Hammer;
  tileClasses: string;
}

const CURRENT_RUN_SQUARES: MenuSquareDef[] = [
  {
    id: 'bench',
    ariaLabel: 'Établi de Saison (Current Run)',
    icon: Hammer,
    tileClasses:
      'bg-gradient-to-b from-[#6ea64d] to-[#528236] border-[#2f4f1d] text-white hover:brightness-105',
  },
  {
    id: 'mill',
    ariaLabel: 'Moulin (Current Run)',
    icon: Cog,
    tileClasses:
      'bg-gradient-to-b from-[#e69d42] to-[#c47822] border-[#6e3f0e] text-white hover:brightness-105',
  },
  {
    id: 'market',
    ariaLabel: 'Marché et Commandes (Current Run)',
    icon: Store,
    tileClasses:
      'bg-gradient-to-b from-[#d97538] to-[#b55521] border-[#662c0d] text-white hover:brightness-105',
  },
];

const ALL_RUN_SQUARES: MenuSquareDef[] = [
  {
    id: 'fairs',
    ariaLabel: 'Foires du Village (All Run)',
    icon: Award,
    tileClasses:
      'bg-gradient-to-b from-[#f0be46] to-[#cc921d] border-[#6e4b08] text-[#2b1a0c] hover:brightness-105',
  },
  {
    id: 'almanac',
    ariaLabel: 'Almanach Ancestral (All Run)',
    icon: BookOpen,
    tileClasses:
      'bg-gradient-to-b from-[#9461bd] to-[#6e3e94] border-[#3d1e57] text-white hover:brightness-105',
  },
  {
    id: 'herbarium',
    ariaLabel: 'Herbier et Cartes de Maîtrise (All Run)',
    icon: Layers,
    tileClasses:
      'bg-gradient-to-b from-[#459c8c] to-[#2c7568] border-[#17423b] text-white hover:brightness-105',
  },
  {
    id: 'prestige',
    ariaLabel: 'Nouvelle Année et Compagnons (All Run)',
    icon: Sparkles,
    tileClasses:
      'bg-gradient-to-b from-[#6959b3] to-[#4a3c8c] border-[#281e54] text-white hover:brightness-105',
  },
];

const OPTION_SQUARES: MenuSquareDef[] = [
  {
    id: 'settings',
    ariaLabel: 'Options et Accessibilité',
    icon: SlidersHorizontal,
    tileClasses:
      'bg-gradient-to-b from-[#75573d] to-[#573e29] border-[#2e1e12] text-[#fdf6e7] hover:brightness-110',
  },
];

const SCREEN_TITLES: Record<Exclude<MenuScreenId, 'hub'>, { title: string; group: string }> = {
  bench: { title: 'Établi de Saison', group: 'Saison en cours' },
  mill: { title: 'Atelier du Moulin', group: 'Saison en cours' },
  market: { title: 'Marché & Commandes', group: 'Saison en cours' },
  fairs: { title: 'Foires du Village', group: 'All Run • Permanent' },
  almanac: { title: 'Almanach Ancestral', group: 'All Run • Permanent' },
  herbarium: { title: 'Herbier & Cartes', group: 'All Run • Permanent' },
  prestige: { title: 'Nouvelle Année', group: 'All Run • Permanent' },
  settings: { title: 'Options & Accès', group: 'Options' },
};

export function MenuOverlay({
  open,
  screen,
  onNavigate,
  onClose,
  badges,
  renderScreen,
}: MenuOverlayProps) {
  if (!open) return null;

  const renderRow = (label: string, items: MenuSquareDef[]) => (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-widest text-[#7d6245]">
          {label}
        </span>
        <div className="flex-1 h-[2px] rounded-full bg-[#d9c49e]" />
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          const hasBadge = Boolean(badges[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.ariaLabel}
              title={item.ariaLabel}
              onClick={() => onNavigate(item.id)}
              className={`relative aspect-square w-full max-w-[74px] mx-auto rounded-2xl border-2 border-b-[5px] shadow-md flex items-center justify-center transition-all duration-100 active:translate-y-[3px] active:border-b-2 active:shadow-sm ${item.tileClasses}`}
            >
              {/* Subtle top specular gloss for tactile mobile game feel */}
              <span className="pointer-events-none absolute top-1.5 left-2 right-2 h-2 rounded-full bg-white/20" />
              <Icon className="w-7 h-7 drop-shadow-sm" strokeWidth={2.3} aria-hidden="true" />
              {hasBadge && (
                <span
                  aria-label="Action disponible"
                  className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-[#5bd446] border-2 border-[#2b1a0c] shadow-sm"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  // Clicking anywhere outside the menu window ALWAYS returns directly to the farm game
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Revenir à la ferme"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 cursor-default"
      />

      {screen === 'hub' ? (
        /* Level 1: Compact Icon-Only Tactile Square Hub */
        <section
          role="dialog"
          aria-label="Menu principal"
          className="relative z-10 mx-3 mb-20 bg-[#f5ead4] border-[3px] border-[#5c422c] rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="bg-[#e3d1ae] border-b-2 border-[#c9b088] px-4 py-2 flex items-center justify-between">
            <div className="w-8 h-1 rounded-full bg-[#b0966b]" />
            <span className="text-[11px] font-black uppercase tracking-widest text-[#5c422c]">
              Menu
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Revenir à la ferme"
              className="w-7 h-7 rounded-lg bg-[#fcf5e6] border border-[#cbb187] flex items-center justify-center text-[#3a2618] active:scale-95 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4">
            {renderRow('Current Run', CURRENT_RUN_SQUARES)}
            {renderRow('All Run', ALL_RUN_SQUARES)}
            {renderRow('Options', OPTION_SQUARES)}
          </div>
        </section>
      ) : (
        /* Level 2: Dedicated Screen — X / Back returns to the Hub; clicking outside returns to the game */
        <section
          role="dialog"
          aria-label={SCREEN_TITLES[screen].title}
          className="relative z-10 h-[78%] mx-1.5 bg-[#efe2c8] border-t-[3px] border-x-[3px] border-[#5c422c] rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
        >
          <header className="bg-[#5c422c] text-[#fdf6e7] border-b-2 border-[#3a2618] px-2.5 py-2 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('hub')}
              aria-label="Retour au menu central"
              className="w-10 h-10 rounded-xl bg-[#432e1e] border border-[#7d5b3e] flex items-center justify-center active:scale-95 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="text-center min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8c98e] leading-none">
                {SCREEN_TITLES[screen].group}
              </div>
              <h2 className="text-sm font-black truncate leading-tight mt-0.5">
                {SCREEN_TITLES[screen].title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('hub')}
              aria-label="Quitter vers le menu central"
              className="w-10 h-10 rounded-xl bg-[#432e1e] border border-[#7d5b3e] flex items-center justify-center active:scale-95 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-24">{renderScreen(screen)}</div>
        </section>
      )}
    </div>
  );
}
