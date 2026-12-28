import { Lock } from 'lucide-react';
import { getDewVialIconUrl, getMenuIconUrl, getPearlIconUrl } from '../canvas/menuIcons';
import { formatCountdown, formatNumber } from '../engine/format';
import {
  getClaimablePearls,
  getMaxPearlCharges,
  getPearlSecondsUntilNext,
  getPearlTubeFillFraction,
  isShopUnlocked,
} from '../engine/simulation';
import type { GameState } from '../engine/types';

interface DewVialButtonProps {
  state: GameState;
  shopActive: boolean;
  overlayActive: boolean;
  onClaimPearls: () => void;
  onToggleShop: () => void;
}

/**
 * Pixel-art vertical brass-and-glass Dew Vial in the bottom-right dock slot:
 * - On the farm (!overlayActive): crisp PixelPainter 3D liquid cylinder rises above the dock
 *   with perched Pearl gem and flush timer / +N harvest plaque.
 * - While a menu/boss overlay is open: stays flush at 42px (clean Boutique / +N harvest button)
 *   so nothing ever overlaps the menu content.
 */
export function DewVialButton({
  state,
  shopActive,
  overlayActive,
  onClaimPearls,
  onToggleShop,
}: DewVialButtonProps) {
  const unlocked = isShopUnlocked(state);
  const claimable = getClaimablePearls(state);
  const maxCharges = getMaxPearlCharges(state);
  const secondsLeft = getPearlSecondsUntilNext(state);
  const fillFraction = getPearlTubeFillFraction(state);
  const ready = unlocked && claimable > 0;
  const reduced = state.settings.reducedMotion;

  const handleClick = () => {
    if (!unlocked) {
      onToggleShop();
    } else if (ready) {
      onClaimPearls();
    } else {
      onToggleShop();
    }
  };

  // Flush square button when any menu or boss overlay is open (clean bottom bar like Obelisk Miner!)
  if (overlayActive) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          !unlocked
            ? 'Boutique de Rosée verrouillée'
            : ready
              ? `Récolter ${claimable} Perle${claimable > 1 ? 's' : ''}`
              : 'Ouvrir la Boutique'
        }
        className={`ui-btn relative w-[58px] h-[42px] shrink-0 flex flex-col items-center justify-center leading-none ${
          !unlocked
            ? 'ui-btn-wood'
            : ready || shopActive
              ? 'ui-btn-pearl'
              : 'ui-btn-wood'
        }`}
      >
        <span className="relative">
          <img
            src={ready ? getPearlIconUrl() : getMenuIconUrl('shop')}
            alt=""
            aria-hidden="true"
            className={`w-[20px] h-[20px] pixelated ${unlocked ? '' : 'opacity-60 grayscale'}`}
          />
          {!unlocked && (
            <Lock className="w-2.5 h-2.5 text-[#ffd466] absolute -bottom-0.5 -right-1" />
          )}
        </span>
        <span className="text-[9px] font-black tabular-nums mt-0.5">
          {!unlocked
            ? 'Boss'
            : ready
              ? `+${formatNumber(claimable)}`
              : formatCountdown(secondsLeft)}
        </span>
      </button>
    );
  }

  const vialUrl = getDewVialIconUrl(fillFraction, ready, unlocked, maxCharges);

  return (
    <div className="relative w-[58px] h-[42px] shrink-0">
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          !unlocked
            ? 'Boutique de Rosée verrouillée'
            : ready
              ? `Récolter ${claimable} Perle${claimable > 1 ? 's' : ''} de Rosée`
              : `Prochaine Perle de Rosée dans ${formatCountdown(secondsLeft)}`
        }
        title={
          !unlocked
            ? 'Vaincs La Marmotte d’Ambre pour débloquer la Rosée'
            : ready
              ? `Récolter +${claimable} Perle${claimable > 1 ? 's' : ''} (${state.pearlCharges}/${maxCharges})`
              : `Réserve ${state.pearlCharges}/${maxCharges} · Prochaine dans ${formatCountdown(secondsLeft)}`
        }
        className="group absolute bottom-0 inset-x-0 flex flex-col items-center focus:outline-none active:translate-y-[1.5px] transition-transform"
      >
        {/* Crisp 24x44 PixelPainter 3D Brass & Glass Dew Vial (scaled 1.5x -> 36x66px) */}
        <span className="relative z-10 -mb-[3px] flex items-center justify-center">
          {ready && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-1 rounded-full bg-[#4ce8ff]/35 blur-[6px] ${
                reduced ? '' : 'animate-pulse'
              }`}
            />
          )}
          <img
            src={vialUrl}
            alt=""
            aria-hidden="true"
            className={`relative w-[36px] h-[66px] pixelated drop-shadow-[0_3px_4px_rgba(0,0,0,0.65)] transition-transform ${
              ready ? 'scale-[1.04]' : 'group-hover:scale-[1.03]'
            }`}
          />
          {!unlocked && (
            <span className="absolute top-3.5 right-0 w-4 h-4 rounded-full bg-[#24160e] border border-[#d99b38] flex items-center justify-center text-[#ffd466] shadow-sm">
              <Lock className="w-2.5 h-2.5" />
            </span>
          )}
        </span>

        {/* Crisp Dock-Flush Counter / Harvest Plaque */}
        <span
          className={`relative z-20 min-w-[54px] h-[20px] px-1.5 rounded-[6px] border-2 border-b-[3px] flex items-center justify-center tabular-nums leading-none shadow-md ${
            !unlocked
              ? 'bg-gradient-to-b from-[#543723] to-[#362012] border-[#211007] text-[#c9b296]'
              : ready
                ? `bg-gradient-to-b from-[#7ef0ff] via-[#2cc0eb] to-[#178bb8] border-[#0a3042] text-[#041d29] ${
                    reduced ? '' : 'animate-badge-ring'
                  }`
                : 'bg-gradient-to-b from-[#2b1a0e] to-[#1a0f08] border-[#9e6b35] text-[#aef6ff]'
          }`}
        >
          {!unlocked ? (
            <span className="text-[9px] font-black tracking-tight">Boss 1</span>
          ) : ready ? (
            <span className="text-[11px] font-black">+{formatNumber(claimable)}</span>
          ) : (
            <span className="text-[10px] font-black">{formatCountdown(secondsLeft)}</span>
          )}
        </span>
      </button>
    </div>
  );
}
