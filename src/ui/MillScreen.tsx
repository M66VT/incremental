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
import { formatDecimal, formatDuration, formatNumber, formatPercent } from '../engine/format';
import {
  SCREEN_UNLOCK_BOSS,
  canOpenMillStation,
  getBeeSweepChanceAtLevel,
  getCritChanceAtLevel,
  getDampSoilBonusPct,
  getMillBasketBonusPct,
  getMillBladeMultiplierAtLevel,
  getWideCutChanceAtLevel,
  getCritMultiplierAtLevel,
  getGiantYieldMultiplierAtLevel,
  getGoldenYieldMultiplierAtLevel,
  getMillAmberBonusPct,
  getMillBatchSize,
  getMillBulkQuote,
  getMillCloverBonusPct,
  getMillDoubleChanceAtLevel,
  getMillFeastSeconds,
  getMillGrowthBonusPct,
  getMillInfusionBonusPct,
  getMillItemDurationBonusPct,
  getMillLunchBonusPct,
  getMillRecipeDurationSeconds,
  getMillRecipeInputs,
  getMillSpeedMultiplier,
  getMillSpeedMultiplierAtLevel,
  getMillVatSizeAtLevel,
  getMillWaxBonusPct,
  getOfflineMaxSecondsAtLevel,
  getNectarChanceAtLevel,
  getNextMillUpgradeWave,
  getPearlLockPrice,
  getRevealedMillGoods,
  getThunderChanceAtLevel,
  getWheatPerFlourAtLevel,
  hasMillRecipeInput,
  isMillUnlocked,
  isMillUpgradeUnlocked,
} from '../engine/simulation';
import type { BossId, BuyMode, GameState, MillGoodId, MillUpgradeId, PearlLockId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { MillCraftStage } from './MillCraftStage';
import { FinishedUpgrades } from './shared/FinishedUpgrades';
import { InfoToggle } from './shared/InfoToggle';
import { LockedScreen } from './shared/LockedScreen';
import { PearlLockRow, PearlOpenButton } from './shared/PearlLockRow';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { UpgradeRow } from './shared/UpgradeRow';
import { ArrowRight, Lock } from './shared/icons';

const MAX_STAGE_STATIONS = 4;

interface MillScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<MillUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onToggleRecipe: (id: MillGoodId) => void;
  onOpenStation: (id: MillGoodId) => boolean;
  onBuyMillUpgrade: (id: MillUpgradeId, mode: BuyMode) => boolean;
  onOpenWithPearls: (id: PearlLockId) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

function formatMillStat(id: MillUpgradeId, level: number): string {
  const pct = (value: number) => `${formatDecimal(value, 1)}%`;
  switch (id) {
    case 'mill_blade':
      return `×${formatDecimal(getMillBladeMultiplierAtLevel(level))}`;
    case 'mill_basket':
      return `+${pct(getMillBasketBonusPct(level))}`;
    case 'mill_wide_cut':
      return pct(getWideCutChanceAtLevel(level) * 100);
    case 'mill_damp_soil':
      return `+${pct(getDampSoilBonusPct(level))}`;
    case 'mill_crit':
      return pct(getCritChanceAtLevel(level) * 100);
    case 'mill_crit_dmg':
      return `×${formatDecimal(getCritMultiplierAtLevel(level))}`;
    case 'mill_butterfly':
      return `+${level}`;
    case 'mill_nectar':
      return `+${formatPercent(getNectarChanceAtLevel(level))}`;
    case 'mill_speed':
      return `×${formatDecimal(getMillSpeedMultiplierAtLevel(level))}`;
    case 'mill_saving':
      return `${getWheatPerFlourAtLevel(level)} ${CROPS.wheat.shortName}`;
    case 'mill_growth':
      return `+${pct(getMillGrowthBonusPct(level))}`;
    case 'mill_bee':
      return pct(getBeeSweepChanceAtLevel(level) * 100);
    case 'mill_giant':
      return `×${formatDecimal(getGiantYieldMultiplierAtLevel(level))}`;
    case 'mill_offline':
      return `${formatDecimal(getOfflineMaxSecondsAtLevel(level) / 3600)} h`;
    case 'mill_clover':
      return `×${formatDecimal(1 + getMillCloverBonusPct(level) / 100, 2)}`;
    case 'mill_vat':
      return `×${formatNumber(getMillVatSizeAtLevel(level))}`;
    case 'mill_items':
      return `+${pct(getMillItemDurationBonusPct(level))}`;
    case 'mill_double':
      return pct(getMillDoubleChanceAtLevel(level) * 100);
    case 'mill_amber':
      return `+${pct(getMillAmberBonusPct(level))}`;
    case 'mill_lunch':
      return `+${pct(getMillLunchBonusPct(level))}`;
    case 'mill_wax':
      return `+${pct(getMillWaxBonusPct(level))}`;
    case 'mill_thunder':
      return pct(getThunderChanceAtLevel(level) * 100);
    case 'mill_feast':
      return `+${formatDecimal(getMillFeastSeconds(level))} s`;
    case 'mill_infusion':
      return `+${pct(getMillInfusionBonusPct(level))}`;
    case 'mill_golden':
      return `×${formatDecimal(getGoldenYieldMultiplierAtLevel(level))}`;
  }
}

/** The stage has room for a few stations: those at work first, then the newest recipes. */
function getStageStations<T extends { running: boolean }>(stations: readonly T[]): T[] {
  const chosen = [...stations.filter((s) => s.running), ...stations.filter((s) => !s.running).reverse()];
  const shown = new Set(chosen.slice(0, MAX_STAGE_STATIONS));
  return stations.filter((station) => shown.has(station));
}

export function MillScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onToggleRecipe,
  onOpenStation,
  onBuyMillUpgrade,
  onOpenWithPearls,
  onGoToBoss,
}: MillScreenProps) {
  const [showInfo, setShowInfo] = useState(false);

  if (!isMillUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Moulin"
        iconUrl={getMenuIconUrl('mill')}
        boss={SCREEN_UNLOCK_BOSS.mill}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const upgrades = MILL_UPGRADE_ORDER.filter((id) => isMillUpgradeUnlocked(state, id));
  const isFinished = (id: MillUpgradeId) => state.millUpgrades[id] >= MILL_UPGRADES[id].maxLevel;
  const nextWave = getNextMillUpgradeWave(state);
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
      {stations.some(({ id }) => state.millStations[id]) && (
        <MillCraftStage
          stations={getStageStations(stations.filter(({ id }) => state.millStations[id]))}
          speedMultiplier={speedMult}
          reducedMotion={state.settings.reducedMotion}
        />
      )}

      {goods.some((id) => state.millStations[id]) && goods.every((id) => !state.millActive[id]) && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-main)] leading-snug">
          Le Moulin est à l’arrêt : tes récoltes restent disponibles pour l’Établi. Démarre un poste
          quand tu veux.
        </div>
      )}

      {/* Crafting stations */}
      <div className="grid grid-cols-2 items-start gap-2">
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

          if (!state.millStations[id]) {
            return (
              <div key={id} className="ui-card p-2 space-y-1.5 last:odd:col-span-2">
                <div className="flex items-center gap-1.5">
                  <img src={getMillGoodIconUrl(id)} alt="" aria-hidden="true" className="w-5 h-5 pixelated" />
                  <span className="text-[10.5px] font-black text-[var(--ui-text-main)] truncate">
                    {cfg.stationName}
                  </span>
                </div>
                <PearlOpenButton
                  target={cfg.stationName}
                  price={cfg.pearls}
                  affordable={canOpenMillStation(state, id)}
                  className="w-full h-9"
                  onOpen={() => onOpenStation(id)}
                />
              </div>
            );
          }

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
                  {formatDuration(cycleSec)}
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
                      <span>{formatNumber(input.amount)}</span>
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
                  <span>{formatNumber(getMillBatchSize(state, id))}</span>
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
                      ? `Attend : ${formatNumber(missing.have)}/${formatNumber(missing.amount)} ${missing.name}`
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
          {nextWave !== null && (
            <span className="inline-flex items-center gap-0.5 font-sans text-[11px] font-extrabold tabular-nums opacity-80">
              <Lock className="w-3 h-3" aria-label="Prochaine amélioration" />
              Vague {nextWave}
            </span>
          )}
        </div>
        <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
      </div>

      {showInfo && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
          Le Moulin garde tout au Prestige : produits, postes en marche et améliorations. Ses postes
          prennent au plus un quart de tes récoltes à chaque fournée : arrête-les pour tout garder.
        </div>
      )}

      {/* Permanent Mill Upgrades List */}
      <div className="space-y-2">
        {upgrades.filter((id) => !isFinished(id)).map((id) => {
          const cfg = MILL_UPGRADES[id];
          const lvl = state.millUpgrades[id];
          if (getPearlLockPrice(state, id) !== null) {
            return (
              <PearlLockRow
                key={id}
                state={state}
                id={id}
                name={cfg.name}
                effect={cfg.effect}
                iconUrl={getMillUpgradeIconUrl(id)}
                onOpen={onOpenWithPearls}
              />
            );
          }
          const quote = getMillBulkQuote(state, id, buyMode);

          return (
            <UpgradeRow
              key={id}
              name={cfg.name}
              iconUrl={getMillUpgradeIconUrl(id)}
              level={lvl}
              maxLevel={cfg.maxLevel}
              effect={cfg.effect}
              curStat={formatMillStat(id, lvl)}
              nextStat={quote.maxed ? null : formatMillStat(id, lvl + quote.count)}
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
      <FinishedUpgrades
        items={upgrades.filter(isFinished).map((id) => ({
          id,
          name: MILL_UPGRADES[id].name,
          iconUrl: getMillUpgradeIconUrl(id),
          stat: formatMillStat(id, MILL_UPGRADES[id].maxLevel),
        }))}
      />
    </div>
  );
}
