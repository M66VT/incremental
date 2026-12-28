import { useState } from 'react';
import { Lock, RotateCcw, Sparkles, Swords } from 'lucide-react';
import { getAmberIconUrl, getPrestigeUpgradeIconUrl } from '../canvas/menuIcons';
import { PRESTIGE_TIER_1_ORDER, PRESTIGE_UPGRADES } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  canPrestige,
  getComboStepBonusPctAtLevel,
  getPendingAmberBreakdown,
  getPrestigeBulkQuote,
  getPrestigeDamageBonusPct,
  getPrestigeGiantChanceAtLevel,
  getPrestigeSplashRatioAtLevel,
  getPrestigeWaterBonusPct,
  getPrestigeXpBonusPct,
  isBossUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
  isPrestigeUpgradeUnlocked,
} from '../engine/simulation';
import type { BossId, BuyMode, GameState, PrestigeUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';
import { InfoToggle } from './shared/InfoToggle';
import { UpgradeRow } from './shared/UpgradeRow';

interface PrestigeScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: PrestigeUpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onPerformPrestige: () => void;
  onBuyPrestigeUpgrade: (id: PrestigeUpgradeId, mode: BuyMode) => void;
  onGoToBoss: (bossId: BossId) => void;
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
    case 'prestige_combo': {
      const curPct = getComboStepBonusPctAtLevel(lvl);
      const nextPct = targetLvl === null ? null : getComboStepBonusPctAtLevel(targetLvl);
      return {
        cur: curPct <= 0 ? 'Inactif' : `+${curPct}%/combo`,
        next: nextPct === null ? null : `+${nextPct}%/combo`,
      };
    }
    case 'prestige_damage':
      return {
        cur: `+${getPrestigeDamageBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getPrestigeDamageBonusPct(targetLvl)}%`,
      };
    case 'prestige_water':
      return {
        cur: `+${getPrestigeWaterBonusPct(lvl)}%`,
        next: targetLvl === null ? null : `+${getPrestigeWaterBonusPct(targetLvl)}%`,
      };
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
    case 'prestige_giant': {
      const curPct = Number((getPrestigeGiantChanceAtLevel(lvl) * 100).toFixed(1));
      const nextPct =
        targetLvl === null
          ? null
          : Number((getPrestigeGiantChanceAtLevel(targetLvl) * 100).toFixed(1));
      return {
        cur: `+${formatStatDecimal(curPct)}%`,
        next: nextPct === null ? null : `+${formatStatDecimal(nextPct)}%`,
      };
    }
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
  const boarUnlocked = isBossUnlocked(state, 'orchard_boar');
  const breakdown = getPendingAmberBreakdown(state);
  const pendingAmber = breakdown.total;
  const millOpen = isMillUnlocked(state);
  const readyToPrestige = canPrestige(state);
  const amberIcon = getAmberIconUrl();

  if (!unlocked) {
    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={amberIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Prestige</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#e69d1e]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #2 · Sanglier-Braise</span>
            </div>
          </div>

          <div className="ui-well px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-black text-[var(--ui-text-main)] tabular-nums">
            <img src={amberIcon} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
            <span>+{formatNumber(pendingAmber)}</span>
          </div>

          <button
            type="button"
            onClick={() => onGoToBoss(boarUnlocked ? 'orchard_boar' : 'amber_marmot')}
            className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-0.5 pb-4">
      {/* Amber Sanctuary Altar Card */}
      <div className="ui-card is-afford p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="ui-well w-10 h-10 flex items-center justify-center shrink-0">
              <img src={amberIcon} alt="" aria-hidden="true" className="w-7 h-7 pixelated" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
                Ambre en réserve
              </div>
              <div className="text-lg font-black tabular-nums text-[var(--ui-text-main)] leading-none mt-0.5">
                {formatNumber(state.amber)}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center justify-end gap-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--ui-text-sub)]">
              <span>En attente</span>
              <InfoToggle
                open={showHelp}
                onToggle={() => setShowHelp((v) => !v)}
                label="Calcul du gain d’Ambre"
              />
            </div>
            <div className="text-base font-black tabular-nums text-[var(--ui-text-gain)] leading-none mt-0.5">
              +{formatNumber(pendingAmber)}
            </div>
          </div>
        </div>

        {/* Optional Amber Formula & Breakdown Tooltip */}
        {showHelp && (
          <div className="ui-well px-2.5 py-2 text-[11px] font-bold text-[var(--ui-text-main)] space-y-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#d68c1c]">
              Calcul du gain d’Ambre
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>• Vague max atteinte (V.{state.maxWaveUnlocked})</span>
              <span className="font-black">+{formatStatDecimal(breakdown.wavePart)}</span>
            </div>
            <div className="flex items-center justify-between tabular-nums">
              <span>• Récoltes du cycle (Blé + Pommes ×5)</span>
              <span className="font-black">+{formatStatDecimal(breakdown.volumePart)}</span>
            </div>
            {breakdown.nextWaveGain !== null && (
              <div className="pt-0.5 text-[10px] font-extrabold text-[var(--ui-text-gain)]">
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
            className={`ui-btn w-full min-h-[46px] text-xs flex items-center justify-center gap-1.5 ${
              readyToPrestige ? 'ui-btn-amber' : 'ui-btn-muted'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {readyToPrestige ? `Prestige (+${formatNumber(pendingAmber)})` : '+0 Ambre'}
            </span>
          </button>
        ) : (
          <div className="ui-well p-2.5 space-y-2">
            <div className="text-[11px] font-bold text-[var(--ui-text-main)] leading-snug text-center">
              Gagner{' '}
              <span className="text-[var(--ui-text-gain)] font-black">
                +{formatNumber(pendingAmber)} Ambre
              </span>{' '}
              ?
              <br />
              <span className="text-[var(--ui-text-short)]">
                Remis à zéro : Blé, Pommes, Or, Établi, Niveau, Vague
                {millOpen ? ', Farine, Pain (Moulin à l’arrêt)' : ''}.
              </span>
              <br />
              <span className="text-[var(--ui-text-gain)]">
                Conservé : Ambre, Perles, Cases, Prestige, Boutique, Besace, Ruche, améliorations du
                Moulin &amp; Boss.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="ui-btn ui-btn-wood flex-1 min-h-[40px] text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onPerformPrestige();
                }}
                className="ui-btn ui-btn-amber flex-1 min-h-[40px] text-xs flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Confirmer</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Palier 1 Header + Bulk Buy Mode */}
      <div className="ui-card px-2.5 py-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-[var(--ui-text-main)]">
          ✦ Palier 1 · {state.prestigeCount} Prestige{state.prestigeCount > 1 ? 's' : ''}
        </span>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      {/* Tier 1 Upgrades (Combo unlocks automatically right after unlocking a 2nd plot!) */}
      <div className="space-y-2">
        {PRESTIGE_TIER_1_ORDER.filter((id) => isPrestigeUpgradeUnlocked(state, id)).map((id) => {
          const cfg = PRESTIGE_UPGRADES[id];
          const lvl = state.prestigeUpgrades[id];
          const quote = getPrestigeBulkQuote(state, id, buyMode);
          const targetLvl = quote.maxed
            ? null
            : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
          const stat = getPrestigeTransition(id, lvl, targetLvl);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getPrestigeUpgradeIconUrl(id)}
              costIconUrl={amberIcon}
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={stat.cur}
              nextStat={stat.next}
              cost={quote.totalCost}
              buyCount={quote.count}
              affordable={quote.canAfford}
              maxed={quote.maxed}
              popped={poppedId === id}
              variant="prestige"
              onHoldStart={() => hold.start(() => onBuyPrestigeUpgrade(id, buyMode))}
              onHoldStop={hold.stop}
              onKeyboardBuy={() => onBuyPrestigeUpgrade(id, buyMode)}
            />
          );
        })}
      </div>

      {/* Palier 2 Locked Plaque */}
      <div className="ui-card px-3 py-2 text-[11px] font-bold text-[var(--ui-text-sub)] flex items-center justify-between gap-2 opacity-85">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#d68c1c]" />
          <span>Palier 2 — Éclaboussure</span>
        </span>
        <span className="text-[10px] font-black uppercase text-[#d68c1c]">Verrouillé</span>
      </div>
    </div>
  );
}
