import type { ReactNode } from 'react';
import { getWaveCrops } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getComboYieldMultiplier,
  getXpForNextLevel,
  isFrenzyActive,
} from '../engine/simulation';
import type { GameState, MenuScreenId } from '../engine/types';
import type { XpPulse } from './hooks/useHudPulses';
import { isPrestigeWorthwhile } from './prestige/outlook';
import { WALLET } from './wallet';
import { Flame } from './shared/icons';

/** Above this, the numbers would push the Combo off the screen: the gauge speaks in percent. */
const XP_TEXT_LIMIT = 100_000;

interface ResourcePillProps {
  icon: string;
  amount: number;
  title: string;
  tone?: string;
  pulsing?: boolean;
  /** Something worth doing waits behind this pill. */
  calling?: boolean;
  onClick: () => void;
}

function ResourcePill({
  icon,
  amount,
  title,
  tone = '',
  pulsing = false,
  calling = false,
  onClick,
}: ResourcePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`ui-float-pill rounded-full px-1.5 py-0.5 flex items-center gap-0.5 active:scale-95 transition ${
        pulsing ? 'animate-hud-bump' : ''
      } ${calling ? 'animate-amber-call !border-[#ffd257]' : ''}`}
      title={title}
    >
      <img src={icon} alt="" aria-hidden="true" className="w-3.5 h-3.5 pixelated shrink-0" />
      <span className={`text-[11px] font-black tabular-nums ${tone}`}>{formatNumber(amount)}</span>
    </button>
  );
}

/** Current Combo and its bonus. Lit while the Frenzy lasts, with the seconds left. */
function ComboPill({ state }: { state: GameState }) {
  const frenzy = isFrenzyActive(state);
  const combo = state.harvestCombo;
  if (!frenzy && combo < 2) return null;
  const comboPct = Math.round(
    (getComboYieldMultiplier(combo, state.prestigeUpgrades.prestige_combo) - 1) * 100,
  );
  return (
    <div
      className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-black tabular-nums ${
        frenzy
          ? 'ui-frenzy border-[#fff2a6] text-[#fff9d9]'
          : 'bg-[#662610]/92 border-[#ff9d47] text-[#ffe4b5]'
      }`}
    >
      <Flame className={`w-2.5 h-2.5 shrink-0 ${frenzy ? 'text-[#fff2a6]' : 'text-[#ffae42]'}`} />
      {frenzy && <span aria-label="Frénésie">{Math.ceil(state.frenzyTimer)} s</span>}
      {combo >= 2 && (
        <>
          <span>×{combo}</span>
          <span className={`text-[8.5px] ${frenzy ? '' : 'text-[#ffd466]'}`}>+{comboPct}%</span>
        </>
      )}
    </div>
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
  const xpNeed = getXpForNextLevel(state.runLevel);
  const xpPct = Math.min(100, Math.round((state.runXp / Math.max(1, xpNeed)) * 100));
  const xpText = xpNeed < XP_TEXT_LIMIT ? `${state.runXp}/${xpNeed}` : `${xpPct} %`;

  return (
    <div className="pointer-events-none absolute inset-x-2 top-[calc(0.45rem+env(safe-area-inset-top))] z-20 space-y-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 min-w-0">
          {/* Only what grows here, so the row fits small screens: menus show the rest. Millions wrap. */}
          {getWaveCrops(state.currentWave).map((crop) => (
            <ResourcePill
              key={crop}
              icon={WALLET[crop].icon()}
              amount={state.crops[crop]}
              title={`${WALLET[crop].label} — Ouvrir l’Établi`}
              pulsing={hudPulse}
              onClick={() => onOpenScreen('bench')}
            />
          ))}
          {WALLET.gold.visible(state) && (
            <ResourcePill
              icon={WALLET.gold.icon()}
              amount={state.gold}
              title="Or — Ouvrir le Marché"
              tone="text-[#ffe680]"
              onClick={() => onOpenScreen('market')}
            />
          )}
          {WALLET.amber.visible(state) && (
            <ResourcePill
              icon={WALLET.amber.icon()}
              amount={state.amber}
              title="Ambre — Ouvrir le Prestige"
              calling={isPrestigeWorthwhile(state)}
              tone="text-[#ffe9a8]"
              onClick={() => onOpenScreen('prestige')}
            />
          )}
          {WALLET.pearls.visible(state) && (
            <ResourcePill
              icon={WALLET.pearls.icon()}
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
          title={`Niveau ${state.runLevel} — ${formatNumber(state.runXp)}/${formatNumber(xpNeed)} XP`}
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
            {xpText}
          </span>
        </button>
        <ComboPill state={state} />
      </div>
    </div>
  );
}
