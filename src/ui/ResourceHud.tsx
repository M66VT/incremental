import type { ReactNode } from 'react';
import { Flame } from 'lucide-react';
import { getAmberIconUrl, getGoldIconUrl, getPearlIconUrl } from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { formatNumber } from '../engine/format';
import {
  getComboYieldMultiplier,
  getXpForNextLevel,
  isMarketUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../engine/simulation';
import type { GameState, MenuScreenId } from '../engine/types';
import type { XpPulse } from './hooks/useHudPulses';

interface ResourcePillProps {
  icon: string;
  amount: number;
  title: string;
  tone?: string;
  pulsing?: boolean;
  onClick: () => void;
}

function ResourcePill({
  icon,
  amount,
  title,
  tone = '',
  pulsing = false,
  onClick,
}: ResourcePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`ui-float-pill rounded-full px-2 py-0.5 flex items-center gap-1 active:scale-95 transition ${
        pulsing ? 'animate-hud-bump' : ''
      }`}
      title={title}
    >
      <img src={icon} alt="" aria-hidden="true" className="w-3.5 h-3.5 pixelated shrink-0" />
      <span className={`text-[11px] font-black tabular-nums ${tone}`}>{formatNumber(amount)}</span>
    </button>
  );
}

interface ResourceHudProps {
  state: GameState;
  hudPulse: boolean;
  xpPulse: XpPulse;
  onOpenScreen: (screen: MenuScreenId) => void;
  /** Extra control on the right (dev tools button). */
  trailing?: ReactNode;
}

/** Floating resource pills and XP gauge above the field. */
export function ResourceHud({
  state,
  hudPulse,
  xpPulse,
  onOpenScreen,
  trailing,
}: ResourceHudProps) {
  const comboMult = getComboYieldMultiplier(
    state.harvestCombo,
    state.prestigeUpgrades.prestige_combo,
  );
  const showApple =
    state.totalCrops.apple > 0 || state.crops.apple > 0 || state.maxWaveUnlocked >= 8;
  const showGold = isMarketUnlocked(state) || state.gold > 0 || state.totalGold > 0;
  const showAmber = isPrestigeUnlocked(state) || state.amber > 0 || state.totalAmber > 0;
  const showPearls = isShopUnlocked(state) || state.pearls > 0 || state.totalPearls > 0;
  const xpNeed = getXpForNextLevel(state.runLevel);
  const xpPct = Math.min(100, Math.round((state.runXp / Math.max(1, xpNeed)) * 100));

  return (
    <div className="pointer-events-none absolute inset-x-2 top-[calc(0.45rem+env(safe-area-inset-top))] z-20 space-y-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1 min-w-0">
          <ResourcePill
            icon={getSpriteDataUrl('wheat')}
            amount={state.crops.wheat}
            title="Blé — Ouvrir l’Établi"
            pulsing={hudPulse}
            onClick={() => onOpenScreen('bench')}
          />
          {showApple && (
            <ResourcePill
              icon={getSpriteDataUrl('apple')}
              amount={state.crops.apple}
              title="Pommes-Braise"
              onClick={() => onOpenScreen('bench')}
            />
          )}
          {showGold && (
            <ResourcePill
              icon={getGoldIconUrl()}
              amount={state.gold}
              title="Or — Ouvrir le Marché"
              tone="text-[#ffe680]"
              onClick={() => onOpenScreen('market')}
            />
          )}
          {showAmber && (
            <ResourcePill
              icon={getAmberIconUrl()}
              amount={state.amber}
              title="Ambre — Ouvrir le Prestige"
              tone="text-[#ffe9a8]"
              onClick={() => onOpenScreen('prestige')}
            />
          )}
          {showPearls && (
            <ResourcePill
              icon={getPearlIconUrl()}
              amount={state.pearls}
              title="Perles de Rosée — Ouvrir la Boutique"
              tone="text-[#aef6ff]"
              onClick={() => onOpenScreen('shop')}
            />
          )}
        </div>

        {trailing}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onOpenScreen('bench')}
          title={`Niveau ${state.runLevel} — ${state.runXp}/${xpNeed} XP`}
          className="pointer-events-auto ui-float-pill rounded-full px-2.5 py-0.5 inline-flex items-center gap-1.5"
        >
          <span
            className={`text-[9.5px] font-black tabular-nums ${
              xpPulse === 'level' ? 'text-[#ffe680]' : 'text-[#e8d2ff]'
            }`}
          >
            Niv.{state.runLevel}
          </span>
          <div
            className={`w-20 h-[5px] bg-black/50 rounded-full overflow-hidden border ${
              xpPulse === 'level'
                ? 'border-[#ffe066] animate-xp-level'
                : xpPulse === 'gain'
                  ? 'border-[#c98fff] animate-xp-gain'
                  : 'border-white/25'
            }`}
          >
            <div
              className="h-full bg-gradient-to-r from-[#8f4cf2] to-[#ebd4ff] transition-all duration-200"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <span className="text-[8.5px] font-bold tabular-nums text-[#ded0eb]">
            {state.runXp}/{xpNeed}
          </span>
        </button>
        {state.harvestCombo >= 2 && (
          <div className="flex items-center gap-0.5 bg-[#662610]/92 border border-[#ff9d47] rounded-full px-1.5 py-0.5 text-[9.5px] font-black text-[#ffe4b5] tabular-nums">
            <Flame className="w-2.5 h-2.5 text-[#ffae42] shrink-0" aria-hidden="true" />
            <span>×{state.harvestCombo}</span>
            <span className="text-[8.5px] text-[#ffd466]">
              +{Math.round((comboMult - 1) * 100)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
