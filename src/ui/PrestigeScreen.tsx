import { useState } from 'react';
import { HelpCircle, Lock, RotateCcw, Sparkles, Swords } from 'lucide-react';
import { getAmberIconUrl, getPrestigeUpgradeIconUrl } from '../canvas/menuIcons';
import { PRESTIGE_UPGRADE_ORDER, PRESTIGE_UPGRADES } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  canPrestige,
  getPendingAmberBreakdown,
  getPrestigeBulkQuote,
  getPrestigeCritChanceAtLevel,
  getPrestigeDamageBonusPct,
  getPrestigeSplashRatioAtLevel,
  getPrestigeXpBonusPct,
  isPrestigeUnlocked,
} from '../engine/simulation';
import type { BuyMode, GameState, PrestigeUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';

interface PrestigeScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: PrestigeUpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onPerformPrestige: () => void;
  onBuyPrestigeUpgrade: (id: PrestigeUpgradeId, mode: BuyMode) => void;
  onGoToBoss: () => void;
}

function formatStatDecimal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function getPrestigeTransition(
  id: PrestigeUpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  switch (id) {
    case 'extra_plot':
      return {
        cur: `${1 + lvl}`,
        next: targetLvl === null ? null : `${1 + targetLvl}`,
      };
    case 'prestige_damage':
      return {
        cur: `+${getPrestigeDamageBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getPrestigeDamageBonusPct(targetLvl)}%`,
      };
    case 'prestige_crit': {
      const curPct = Number((getPrestigeCritChanceAtLevel(lvl) * 100).toFixed(1));
      const nextPct =
        targetLvl === null
          ? null
          : Number((getPrestigeCritChanceAtLevel(targetLvl) * 100).toFixed(1));
      return {
        cur: `+${formatStatDecimal(curPct)}%`,
        next: nextPct === null ? null : `+${formatStatDecimal(nextPct)}%`,
      };
    }
    case 'prestige_splash':
      return {
        cur: `+${Math.round(getPrestigeSplashRatioAtLevel(lvl) * 100)}%`,
        next:
          targetLvl === null
            ? null
            : `+${Math.round(getPrestigeSplashRatioAtLevel(targetLvl) * 100)}%`,
      };
    case 'prestige_xp':
      return {
        cur: `+${getPrestigeXpBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getPrestigeXpBonusPct(targetLvl)}%`,
      };
  }
}

export function PrestigeScreen({
  state,
  buyMode,
  poppedId,
  onChangeBuyMode,
  onPerformPrestige,
  onBuyPrestigeUpgrade,
  onGoToBoss,
}: PrestigeScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const hold = useHoldRepeat();

  const unlocked = isPrestigeUnlocked(state);
  const breakdown = getPendingAmberBreakdown(state);
  const pendingAmber = breakdown.total;
  const readyToPrestige = canPrestige(state);
  const amberIcon = getAmberIconUrl();

  if (!unlocked) {
    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="rounded-xl border-2 border-[#7a4f26] bg-gradient-to-b from-[#332014]/95 to-[#1f130c]/95 p-4 text-center space-y-3 shadow-lg">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#4a2b14] border-2 border-[#d99234] flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#ffd369]" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-[#fff2d4]">Prestige verrouillé</h3>
            <p className="text-xs font-bold text-[#d4bc98] leading-relaxed">
              Vaincs <span className="text-[#ffd369]">La Marmotte d’Ambre</span> (bouton Boss en
              haut à droite) pour débloquer le Prestige et le Palier 1.
            </p>
          </div>

          <div className="rounded-lg bg-[#140e0a]/90 border border-[#8f5c28]/70 px-3 py-2 flex items-center justify-center gap-2 text-xs font-black text-[#ffe6a3]">
            <img src={amberIcon} alt="" aria-hidden="true" className="w-5 h-5 pixelated" />
            <span>
              Déjà cumulée depuis la Vague 1 : +{formatNumber(pendingAmber)} Ambre
            </span>
          </div>

          <button
            type="button"
            onClick={onGoToBoss}
            className="w-full min-h-[46px] rounded-lg border-2 border-b-4 border-[#4a120d] bg-gradient-to-b from-[#e04c38] to-[#ab281a] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:translate-y-0.5 active:border-b-2 transition"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter la Marmotte d’Ambre</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      {/* Prestige Trigger & Amber Wallet */}
      <div className="rounded-xl border-2 border-[#c9842a] bg-gradient-to-b from-[#4a2c12]/95 to-[#2b180a]/95 p-3 space-y-2.5 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img src={amberIcon} alt="" aria-hidden="true" className="w-7 h-7 pixelated" />
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#f2c46d]">
                Ambre disponible
              </div>
              <div className="text-lg font-black tabular-nums text-[#fff4d1] leading-none">
                {formatNumber(state.amber)}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center justify-end gap-1 text-[10px] font-black uppercase tracking-wider text-[#e0b879]">
              <span>En attente (V.{state.maxWaveUnlocked})</span>
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                aria-expanded={showHelp}
                aria-label="Comment calculer le gain d’Ambre"
                className="text-[#ffd466] hover:text-white active:scale-90 transition"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-base font-black tabular-nums text-[#a8f582] leading-none mt-0.5">
              +{formatNumber(pendingAmber)}
            </div>
          </div>
        </div>

        {/* Optional Amber Formula & Breakdown Tooltip (zero extra gauges!) */}
        {showHelp && (
          <div className="rounded-lg bg-[#1a1008]/95 border border-[#b87b33]/75 px-2.5 py-2 text-[11px] font-bold text-[#ead7ba] space-y-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#ffd466]">
              Comment augmente l’Ambre ?
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>• Vague max atteinte (V.{state.maxWaveUnlocked})</span>
              <span className="text-[#ffe8a3]">+{formatStatDecimal(breakdown.wavePart)}</span>
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>• Récoltes de la run (Blé + Pommes ×5)</span>
              <span className="text-[#ffe8a3]">+{formatStatDecimal(breakdown.volumePart)}</span>
            </div>
            {breakdown.nextWaveGain !== null && (
              <div className="pt-0.5 text-[10px] text-[#a8f582]">
                Atteindre la Vague {state.maxWaveUnlocked + 1} rapportera +
                {formatNumber(breakdown.nextWaveGain)} Ambre supplémentaire.
              </div>
            )}
          </div>
        )}

        {!confirming ? (
          <button
            type="button"
            disabled={!readyToPrestige}
            onClick={() => setConfirming(true)}
            className={`w-full min-h-[44px] rounded-lg border-2 border-b-4 text-xs font-black flex items-center justify-center gap-1.5 transition active:translate-y-0.5 active:border-b-2 ${
              readyToPrestige
                ? 'bg-gradient-to-b from-[#ffce4d] to-[#d67a15] border-[#4d2405] text-[#291304] hover:brightness-110 shadow-sm'
                : 'bg-[#473324] border-[#261910] text-[#b09a82] cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {readyToPrestige
                ? `Prestigier (+${formatNumber(pendingAmber)} Ambre)`
                : 'Récolte encore pour gagner +1 Ambre'}
            </span>
          </button>
        ) : (
          <div className="rounded-lg bg-[#1c1008]/95 border border-[#e09b34] p-2.5 space-y-2">
            <div className="text-[11px] font-bold text-[#f7e2be] leading-snug text-center">
              Gagner{' '}
              <span className="text-[#a8f582] font-black">
                +{formatNumber(pendingAmber)} Ambre
              </span>{' '}
              ?
              <br />
              <span className="text-[#d9a89a]">
                Reset : Blé, Pommes, Établi, Niveau de Run, Vague.
              </span>
              <br />
              <span className="text-[#a8f582]">
                Conservé : Ambre, Cases du champ, Prestige &amp; Boss.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="flex-1 min-h-[38px] rounded-md border-2 border-[#3b2718] bg-[#4f3726] text-xs font-black text-[#ebd8bf]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onPerformPrestige();
                }}
                className="flex-1 min-h-[38px] rounded-md border-2 border-b-4 border-[#4d2405] bg-gradient-to-b from-[#ffce4d] to-[#d67a15] text-xs font-black text-[#291304] flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Confirmer</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Palier 1 Header + Bulk Buy Mode */}
      <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5">
        <span className="text-[11px] font-black uppercase tracking-wider text-[#ffd466]">
          ✦ Palier 1 · {state.prestigeCount} prest.
        </span>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      {/* 5 Clean Obelisk-Style Prestige Upgrade Rows */}
      <div className="space-y-3">
        {PRESTIGE_UPGRADE_ORDER.map((id) => {
          const cfg = PRESTIGE_UPGRADES[id];
          const lvl = state.prestigeUpgrades[id];
          const quote = getPrestigeBulkQuote(state, id, buyMode);
          const maxed = quote.maxed;
          const affordable = quote.canAfford;
          const targetLvl = maxed ? null : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
          const stat = getPrestigeTransition(id, lvl, targetLvl);

          return (
            <div key={id} className="relative pt-3.5">
              {!maxed && (
                <div className="absolute right-2.5 top-0 z-10 px-2 py-0.5 rounded-t-md bg-[#1a1109] border-x-2 border-t-2 border-[#9c6930] text-[10px] font-black tabular-nums text-[#ffe9bd] leading-none">
                  {lvl}/{cfg.maxLevel}
                </div>
              )}

              <div
                className={`rounded-lg border-2 p-1.5 flex items-center gap-2 transition ${
                  poppedId === id ? 'animate-buy-pop' : ''
                } ${
                  maxed
                    ? 'bg-[#5c452d]/92 border-[#8f6c44]'
                    : affordable
                      ? 'bg-[#6e4b26]/95 border-[#f2b346] shadow-md'
                      : 'bg-[#4f3822]/92 border-[#7d5832]'
                }`}
              >
                <div className="w-10 h-10 shrink-0 flex items-center justify-center">
                  <img
                    src={getPrestigeUpgradeIconUrl(id)}
                    alt=""
                    aria-hidden="true"
                    className="w-9 h-9 pixelated drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
                  />
                </div>

                <div className="flex-1 min-w-0 min-h-[48px] bg-[#140f0a]/95 border border-black/70 rounded-md px-2 py-1.5 flex flex-col items-center justify-center gap-1 text-center">
                  <div className="text-[12px] font-extrabold text-[#faf2e4] leading-tight">
                    <span>{cfg.name}</span>
                    <span className="text-[#998c7d] mx-1.5">-</span>
                    <span className="tabular-nums text-[#f0e4ce]">{stat.cur}</span>
                    {stat.next && (
                      <>
                        <span className="text-[#f5c24c] mx-1">&gt;</span>
                        <span className="tabular-nums text-[#a8f582]">{stat.next}</span>
                      </>
                    )}
                  </div>

                  {!maxed && (
                    <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold tabular-nums leading-none">
                      <img
                        src={amberIcon}
                        alt=""
                        aria-hidden="true"
                        className="w-4 h-4 pixelated shrink-0"
                      />
                      <span className={affordable ? 'text-[#ffecc2]' : 'text-[#d48b84]'}>
                        {formatNumber(state.amber)}/{formatNumber(quote.totalCost)}
                      </span>
                    </div>
                  )}
                </div>

                {maxed ? (
                  <div className="w-[72px] min-h-[48px] shrink-0 rounded-md border-2 border-b-[4px] border-[#164a28] bg-gradient-to-b from-[#34c769] to-[#1e9e4c] text-white text-xs font-black flex items-center justify-center shadow-xs">
                    Max
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!affordable}
                    onPointerDown={() => {
                      if (!affordable) return;
                      hold.start(() => onBuyPrestigeUpgrade(id, buyMode));
                    }}
                    onPointerUp={hold.stop}
                    onPointerLeave={hold.stop}
                    onPointerCancel={hold.stop}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (affordable) onBuyPrestigeUpgrade(id, buyMode);
                      }
                    }}
                    aria-label={`Acheter ${cfg.name}`}
                    className={`w-[72px] min-h-[48px] shrink-0 rounded-md border-2 border-b-[4px] text-xs font-black flex flex-col items-center justify-center leading-tight transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                      affordable
                        ? 'bg-gradient-to-b from-[#f0a830] to-[#c47314] border-[#4a2606] text-[#241104] hover:brightness-110 shadow-xs'
                        : 'bg-gradient-to-b from-[#b8372e] to-[#8f241d] border-[#4a0f0b] text-[#f5d0cc] opacity-85 cursor-not-allowed'
                    }`}
                  >
                    <span>Acheter</span>
                    {quote.count > 1 && (
                      <span className="text-[10px] text-[#3d1c04] tabular-nums">
                        +{quote.count}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
