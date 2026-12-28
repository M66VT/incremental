import { useState } from 'react';
import { ArrowRight, Flame, Lock, Sparkles, Swords } from 'lucide-react';
import {
  getMenuIconUrl,
  getMillGoodIconUrl,
  getMillUpgradeIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  CROPS,
  MILL_GOOD_ORDER,
  MILL_GOODS,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
} from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getActiveBossId,
  getCritChance,
  getCritChanceAtLevel,
  getCritMultiplier,
  getCritMultiplierAtLevel,
  getMillBulkQuote,
  getMillRecipeDurationSeconds,
  getMillSpeedMultiplier,
  getMillSpeedMultiplierAtLevel,
  hasMillRecipeInput,
  isBossUnlocked,
  isMillUnlocked,
  isMillUpgradeUnlocked,
} from '../engine/simulation';
import type { BossId, BuyMode, CropId, GameState, MillGoodId, MillUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { useHoldRepeat } from './hooks/useHoldRepeat';
import { MillCraftStage } from './MillCraftStage';
import { InfoToggle } from './shared/InfoToggle';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { UpgradeRow } from './shared/UpgradeRow';

interface MillScreenProps {
  state: GameState;
  buyMode: BuyMode;
  poppedId: MillUpgradeId | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onToggleRecipe: (id: MillGoodId) => void;
  onBuyMillUpgrade: (id: MillUpgradeId, mode: BuyMode) => void;
  onGoToBoss: (bossId: BossId) => void;
}

function formatDecimalFr(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function getMillTransition(
  id: MillUpgradeId,
  lvl: number,
  targetLvl: number | null,
): { cur: string; next: string | null } {
  switch (id) {
    case 'mill_crit': {
      const curPct = Number((getCritChanceAtLevel(lvl) * 100).toFixed(1));
      const nextPct =
        targetLvl === null ? null : Number((getCritChanceAtLevel(targetLvl) * 100).toFixed(1));
      return {
        cur: `${formatDecimalFr(curPct)}%`,
        next: nextPct === null ? null : `${formatDecimalFr(nextPct)}%`,
      };
    }
    case 'mill_crit_dmg':
      return {
        cur: `×${formatDecimalFr(getCritMultiplierAtLevel(lvl))}`,
        next: targetLvl === null ? null : `×${formatDecimalFr(getCritMultiplierAtLevel(targetLvl))}`,
      };
    case 'mill_speed':
      return {
        cur: `×${formatDecimalFr(getMillSpeedMultiplierAtLevel(lvl))}`,
        next:
          targetLvl === null ? null : `×${formatDecimalFr(getMillSpeedMultiplierAtLevel(targetLvl))}`,
      };
  }
}

export function MillScreen({
  state,
  buyMode,
  poppedId,
  onChangeBuyMode,
  onToggleRecipe,
  onBuyMillUpgrade,
  onGoToBoss,
}: MillScreenProps) {
  const [showInfo, setShowInfo] = useState(false);
  const hold = useHoldRepeat();
  const millIcon = getMenuIconUrl('mill');
  const unlocked = isMillUnlocked(state);

  if (!unlocked) {
    const ratUnlocked = isBossUnlocked(state, 'granary_rat_king');
    const nextBoss = ratUnlocked ? 'granary_rat_king' : getActiveBossId(state);

    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={millIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Moulin</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#9c5a08]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #5 · Rat-Roi</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToBoss(nextBoss)}
            className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter</span>
          </button>
        </div>
      </div>
    );
  }

  const speedMult = getMillSpeedMultiplier(state);
  const flourCycle = getMillRecipeDurationSeconds(state, 'flour');
  const breadCycle = getMillRecipeDurationSeconds(state, 'bread');
  const flourRunning = state.millActive.flour && hasMillRecipeInput(state, 'flour');
  const breadRunning = state.millActive.bread && hasMillRecipeInput(state, 'bread');
  const flourProg = flourRunning ? Math.min(1, state.millProgress.flour / Math.max(0.1, flourCycle)) : 0;
  const breadProg = breadRunning ? Math.min(1, state.millProgress.bread / Math.max(0.1, breadCycle)) : 0;
  const critPct = Number((getCritChance(state) * 100).toFixed(1));
  const critMult = getCritMultiplier(state);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      {/* Animated Pixel-Art Crafting Diorama */}
      <MillCraftStage
        flourActive={state.millActive.flour}
        flourRunning={flourRunning}
        flourProgress={flourProg}
        breadActive={state.millActive.bread}
        breadRunning={breadRunning}
        breadProgress={breadProg}
        speedMultiplier={speedMult}
        reducedMotion={state.settings.reducedMotion}
      />

      {/* Compact Stock & Crit Readout */}
      <div className="ui-card px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          {MILL_GOOD_ORDER.map((id) => (
            <div key={id} className="inline-flex items-center gap-1.5 tabular-nums">
              <img
                src={getMillGoodIconUrl(id)}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 pixelated"
              />
              <div>
                <div className="text-[9px] font-bold text-[var(--ui-text-sub)] leading-none">
                  {MILL_GOODS[id].shortName}
                </div>
                <div className="text-xs font-black text-[var(--ui-text-main)] leading-tight">
                  {formatNumber(state.millGoods[id])}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] bg-[#e6d5b3] border border-[#8a6838] text-[10px] font-black text-[#8a3a08] tabular-nums">
          <Flame className="w-3.5 h-3.5 text-[#c74f12] shrink-0" />
          <span>
            Crit {formatDecimalFr(critPct)}% · ×{formatDecimalFr(critMult)}
          </span>
        </div>
      </div>

      {!state.millActive.flour && !state.millActive.bread && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-main)] leading-snug">
          Le Moulin est à l’arrêt : ton Blé reste disponible pour l’Établi. Démarre la Meule quand tu
          veux le moudre.
        </div>
      )}

      {/* Crafting Stations (Flour & Bread) */}
      <div className="grid grid-cols-2 gap-2">
        {MILL_GOOD_ORDER.map((id) => {
          const cfg = MILL_GOODS[id];
          const active = state.millActive[id];
          const hasInput = hasMillRecipeInput(state, id);
          const running = active && hasInput;
          const cycleSec = getMillRecipeDurationSeconds(state, id);
          const progress = running ? Math.min(1, state.millProgress[id] / Math.max(0.1, cycleSec)) : 0;
          const inputHave =
            cfg.inputKind === 'crop'
              ? Math.floor(state.crops[cfg.inputId as CropId])
              : Math.floor(state.millGoods[cfg.inputId as MillGoodId]);
          const inputIcon =
            cfg.inputKind === 'crop'
              ? getSpriteDataUrl(cfg.inputId as CropId)
              : getMillGoodIconUrl(cfg.inputId as MillGoodId);

          const inputName =
            cfg.inputKind === 'crop'
              ? CROPS[cfg.inputId as CropId].shortName
              : MILL_GOODS[cfg.inputId as MillGoodId].shortName;

          return (
            <div key={id} className={`ui-card p-2 space-y-1.5 ${running ? 'is-afford' : ''}`}>
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-black text-[var(--ui-text-main)] truncate">
                  {cfg.stationName}
                </span>
                <span className="text-[9.5px] font-extrabold text-[#8a5209] tabular-nums shrink-0">
                  {formatDecimalFr(cycleSec)} s
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 py-0.5 text-[10.5px] font-black tabular-nums">
                <span className="inline-flex items-center gap-0.5 text-[var(--ui-text-main)]">
                  <img src={inputIcon} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
                  <span>{cfg.inputAmount}</span>
                </span>
                <ArrowRight className="w-3 h-3 text-[var(--ui-text-sub)]" />
                <span className="inline-flex items-center gap-0.5 text-[#8a5209]">
                  <img
                    src={getMillGoodIconUrl(id)}
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 pixelated"
                  />
                  <span>1</span>
                </span>
              </div>

              <div className="h-[4px] w-full rounded-[2px] bg-[#24160d]/15 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    running ? 'bg-[#c97a12]' : 'bg-[#24160d]/20'
                  }`}
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>

              <RunStatusLabel
                status={running ? 'running' : active ? 'waiting' : 'stopped'}
                label={
                  running
                    ? 'En marche'
                    : active
                      ? `Attend : ${formatNumber(inputHave)}/${cfg.inputAmount} ${inputName}`
                      : 'À l’arrêt'
                }
              />

              <RunToggleButton
                active={active}
                startLabel="Démarrer"
                stopLabel="Arrêter"
                target={cfg.stationName}
                className="w-full h-9 text-[11px]"
                onToggle={() => onToggleRecipe(id)}
              />
            </div>
          );
        })}
      </div>

      {/* Permanent Mill Upgrades Header */}
      <div className="ui-card px-2.5 py-1.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[10.5px] font-black text-[var(--ui-text-main)]">
          <Sparkles className="w-3.5 h-3.5 text-[#9c5a08] shrink-0" />
          <span>Upgrades</span>
          <InfoToggle
            open={showInfo}
            onToggle={() => setShowInfo((v) => !v)}
            label="Règles du Moulin"
          />
        </div>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      {showInfo && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
          Au Prestige, Farine &amp; Pain repartent à 0 et le Moulin s’arrête : redémarre-le quand
          tu veux. Les upgrades du Moulin sont permanentes.
        </div>
      )}

      {/* Permanent Mill Upgrades List */}
      <div className="space-y-2">
        {MILL_UPGRADE_ORDER.filter((id) => isMillUpgradeUnlocked(state, id)).map((id) => {
          const cfg = MILL_UPGRADES[id];
          const lvl = state.millUpgrades[id];
          const quote = getMillBulkQuote(state, id, buyMode);
          const targetLvl = quote.maxed
            ? null
            : Math.min(cfg.maxLevel, lvl + Math.max(1, quote.count));
          const stat = getMillTransition(id, lvl, targetLvl);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getMillUpgradeIconUrl(id)}
              costIconUrl={getMillGoodIconUrl(cfg.costGood)}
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
              onHoldStart={() => hold.start(() => onBuyMillUpgrade(id, buyMode))}
              onHoldStop={hold.stop}
              onKeyboardBuy={() => onBuyMillUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
