import { Fragment, useState } from 'react';
import {
  getMenuIconUrl,
  getMillGoodIconUrl,
  getMillUpgradeIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import {
  CROPS,
  MILL_GOODS,
  MILL_UPGRADE_ORDER,
  MILL_UPGRADES,
} from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getActiveBossId,
  getBeeSweepChanceAtLevel,
  getCritChanceAtLevel,
  getCritMultiplierAtLevel,
  getGiantYieldMultiplierAtLevel,
  getMillAmberBonusPct,
  getMillBulkQuote,
  getMillDoubleChanceAtLevel,
  getMillGrowthBonusPct,
  getMillItemDurationBonusPct,
  getMillRecipeDurationSeconds,
  getMillRecipeInputs,
  getMillSpeedMultiplier,
  getMillSpeedMultiplierAtLevel,
  getOfflineMaxSecondsAtLevel,
  getRevealedMillGoods,
  getWheatPerFlourAtLevel,
  hasMillRecipeInput,
  isBossUnlocked,
  isMillUnlocked,
  isMillUpgradeUnlocked,
} from '../engine/simulation';
import type { BossId, BuyMode, GameState, MillGoodId, MillUpgradeId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { MillCraftStage } from './MillCraftStage';
import { InfoToggle } from './shared/InfoToggle';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { UpgradeRow } from './shared/UpgradeRow';
import { ArrowRight, Lock, Swords } from './shared/icons';

interface MillScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<MillUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onToggleRecipe: (id: MillGoodId) => void;
  onBuyMillUpgrade: (id: MillUpgradeId, mode: BuyMode) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

function formatDecimalFr(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function formatMillStat(id: MillUpgradeId, level: number): string {
  const pct = (value: number) => `${formatDecimalFr(Number(value.toFixed(1)))}%`;
  switch (id) {
    case 'mill_crit':
      return pct(getCritChanceAtLevel(level) * 100);
    case 'mill_crit_dmg':
      return `×${formatDecimalFr(getCritMultiplierAtLevel(level))}`;
    case 'mill_butterfly':
      return `+${level}`;
    case 'mill_speed':
      return `×${formatDecimalFr(getMillSpeedMultiplierAtLevel(level))}`;
    case 'mill_saving':
      return `${getWheatPerFlourAtLevel(level)} ${CROPS.wheat.shortName}`;
    case 'mill_growth':
      return `+${pct(getMillGrowthBonusPct(level))}`;
    case 'mill_bee':
      return pct(getBeeSweepChanceAtLevel(level) * 100);
    case 'mill_giant':
      return `×${formatDecimalFr(getGiantYieldMultiplierAtLevel(level))}`;
    case 'mill_offline':
      return `${formatDecimalFr(getOfflineMaxSecondsAtLevel(level) / 3600)} h`;
    case 'mill_items':
      return `+${pct(getMillItemDurationBonusPct(level))}`;
    case 'mill_double':
      return pct(getMillDoubleChanceAtLevel(level) * 100);
    case 'mill_amber':
      return `+${pct(getMillAmberBonusPct(level))}`;
  }
}

export function MillScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onToggleRecipe,
  onBuyMillUpgrade,
  onGoToBoss,
}: MillScreenProps) {
  const [showInfo, setShowInfo] = useState(false);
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
  const goods = getRevealedMillGoods(state);
  const stations = goods.map((id) => {
    const running = state.millActive[id] && hasMillRecipeInput(state, id);
    const progress = running
      ? Math.min(1, state.millProgress[id] / Math.max(0.1, getMillRecipeDurationSeconds(state, id)))
      : 0;
    return { id, running, progress };
  });

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      {/* Animated Pixel-Art Crafting Diorama */}
      <MillCraftStage
        stations={stations}
        speedMultiplier={speedMult}
        reducedMotion={state.settings.reducedMotion}
      />

      {goods.every((id) => !state.millActive[id]) && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-main)] leading-snug">
          Le Moulin est à l’arrêt : tes récoltes restent disponibles pour l’Établi. Démarre un poste
          quand tu veux.
        </div>
      )}

      {/* Crafting stations */}
      <div className="grid grid-cols-2 gap-2">
        {stations.map(({ id, running, progress }) => {
          const cfg = MILL_GOODS[id];
          const active = state.millActive[id];
          const cycleSec = getMillRecipeDurationSeconds(state, id);
          const inputs = getMillRecipeInputs(state, id).map((input) => ({
            ...input,
            iconUrl:
              input.kind === 'crop' ? getSpriteDataUrl(input.id) : getMillGoodIconUrl(input.id),
            name: (input.kind === 'crop' ? CROPS[input.id] : MILL_GOODS[input.id]).shortName,
          }));
          const missing = inputs.find((input) => input.have < input.amount);

          return (
            <div
              key={id}
              className={`ui-card p-2 space-y-1.5 last:odd:col-span-2 ${running ? 'is-afford' : ''}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-black text-[var(--ui-text-main)] truncate">
                  {cfg.stationName}
                </span>
                <span className="text-[9.5px] font-extrabold text-[#8a5209] tabular-nums shrink-0">
                  {formatDecimalFr(cycleSec)} s
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 py-0.5 text-[10.5px] font-black tabular-nums">
                {inputs.map((input, i) => (
                  <Fragment key={input.id}>
                    {i > 0 && <span className="text-[var(--ui-text-sub)]">+</span>}
                    <span className="inline-flex items-center gap-0.5 text-[var(--ui-text-main)]">
                      <img
                        src={input.iconUrl}
                        alt={input.name}
                        className="w-4 h-4 pixelated"
                      />
                      <span>{input.amount}</span>
                    </span>
                  </Fragment>
                ))}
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
                    : active && missing
                      ? `Attend : ${formatNumber(missing.have)}/${missing.amount} ${missing.name}`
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
      <div className="ui-toolbar flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-title text-[17px]">
          <span>Améliorations</span>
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
          Au Prestige, les produits repartent à 0 et le Moulin s’arrête : redémarre-le quand
          tu veux. Les améliorations du Moulin sont permanentes.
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

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getMillUpgradeIconUrl(id)}
              level={lvl}
              maxLevel={cfg.maxLevel}
              curStat={formatMillStat(id, lvl)}
              nextStat={targetLvl === null ? null : formatMillStat(id, targetLvl)}
              costs={quote.price.map(({ good, amount }) => ({
                iconUrl: getMillGoodIconUrl(good),
                amount,
              }))}
              buyCount={quote.count}
              affordable={quote.canAfford}
              costProgress={Math.min(
                ...quote.price.map(({ good, amount }) => state.millGoods[good] / Math.max(1, amount)),
              )}
              maxed={quote.maxed}
              popSeq={getPopSeq(popped, id)}
              onBuy={() => onBuyMillUpgrade(id, buyMode)}
            />
          );
        })}
      </div>
    </div>
  );
}
