import { useState } from 'react';
import {
  getBeeIconUrl,
  getBossIconUrl,
  getBeeUpgradeIconUrl,
  getGoldIconUrl,
  getMenuIconUrl,
} from '../canvas/menuIcons';
import { BEE_ORDER, BEE_UPGRADE_ORDER, BEE_UPGRADES, BEES, BOSSES } from '../engine/config';
import { getSpriteDataUrl } from '../canvas/sprites';
import { formatDecimal, formatPercent } from '../engine/format';
import {
  HIVE_UPGRADES_BOSS,
  SCREEN_UNLOCK_BOSS,
  areBeeUpgradesUnlocked,
  getBeeActionIntervalAtLevel,
  getBeeBulkQuote,
  getBeeCritChanceAtLevel,
  getBeeDamagePctAtLevel,
  getBeeUpgradeFunds,
  getBeeVigorBonusPct,
  getGleanerDoubleChanceAtLevel,
  getGleanerLureChanceAtLevel,
  getGleanerShareAtLevel,
  getNextBeeUpgradeWave,
  getPearlLockPrice,
  getQueenPowerPctAtLevel,
  getSwarmSpeedPct,
  getWatererDewChanceAtLevel,
  getWatererDropChanceAtLevel,
  getWatererPowerPctAtLevel,
  isBeeUpgradeOpen,
  isHiveUnlocked,
  isMarketUnlocked,
} from '../engine/simulation';
import type { BeeId, BeeUpgradeId, BossId, BuyMode, GameState, PearlLockId } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { FinishedUpgrades } from './shared/FinishedUpgrades';
import { LockedScreen } from './shared/LockedScreen';
import { PlaceScene } from './shared/PlaceScene';
import { PearlLockRow } from './shared/PearlLockRow';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { UpgradeRow } from './shared/UpgradeRow';
import {
  ChevronsUp,
  Coins,
  Crown,
  Droplet,
  Lock,
  Sprout,
  Swords,
  Timer,
  type PixelIcon,
} from './shared/icons';

interface HiveScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<BeeUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onToggleBee: (id: BeeId) => void;
  onBuyBeeUpgrade: (id: BeeUpgradeId, mode: BuyMode) => boolean;
  onOpenWithPearls: (id: PearlLockId) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

const HIVE_TABS = [
  { id: 'upgrades', label: 'Améliorations', Icon: Coins },
  { id: 'xp', label: 'XP', Icon: ChevronsUp },
] as const;

type HiveTabId = (typeof HIVE_TABS)[number]['id'];

function formatBeeStat(id: BeeUpgradeId, level: number): string {
  switch (id) {
    case 'bee_vigor':
      return `+${getBeeVigorBonusPct(level)} %`;
    case 'bee_damage':
      return `${getBeeDamagePctAtLevel(level)} %`;
    case 'bee_speed':
      return `${formatDecimal(getBeeActionIntervalAtLevel(level, 'reaper'))} s`;
    case 'waterer_power':
      return `${getWatererPowerPctAtLevel(level)} %`;
    case 'waterer_speed':
      return `${formatDecimal(getBeeActionIntervalAtLevel(level, 'waterer'))} s`;
    case 'gleaner_share':
      return `${formatDecimal(getGleanerShareAtLevel(level) * 100)} %`;
    case 'queen_power':
      return `+${getQueenPowerPctAtLevel(level)} %`;
    case 'waterer_drop':
      return formatPercent(getWatererDropChanceAtLevel(level));
    case 'gleaner_double':
      return formatPercent(getGleanerDoubleChanceAtLevel(level));
    case 'bee_crit':
      return `+${formatPercent(getBeeCritChanceAtLevel(level))}`;
    case 'waterer_dew':
      return `+${formatPercent(getWatererDewChanceAtLevel(level))}`;
    case 'gleaner_lure':
      return `+${formatPercent(getGleanerLureChanceAtLevel(level))}`;
    case 'queen_swarm':
      return `+${getSwarmSpeedPct(level)} %`;
  }
}

interface BeeCardStat {
  id: BeeUpgradeId;
  Icon: PixelIcon;
  label: string;
  tone: string;
}

const POWER_TONE = 'text-[#8a5209]';
const SPEED_TONE = 'text-[#0f6885]';

/** The figures on each bee card. */
const BEE_CARD_STATS: Record<BeeId, readonly BeeCardStat[]> = {
  reaper: [
    { id: 'bee_damage', Icon: Swords, label: 'Dégâts', tone: POWER_TONE },
    { id: 'bee_speed', Icon: Timer, label: 'Cadence', tone: SPEED_TONE },
  ],
  waterer: [
    { id: 'waterer_power', Icon: Droplet, label: 'Arrosage', tone: POWER_TONE },
    { id: 'waterer_speed', Icon: Timer, label: 'Cadence', tone: SPEED_TONE },
  ],
  gleaner: [
    { id: 'gleaner_share', Icon: Sprout, label: 'Part des cultures d’avant', tone: POWER_TONE },
  ],
  queen: [{ id: 'queen_power', Icon: Crown, label: 'Force de toutes les Abeilles', tone: POWER_TONE }],
};

function LockedPlaque({ label, iconUrl }: { label: string; iconUrl?: string }) {
  return (
    <div className="ui-row-locked px-3 py-2 text-[11px] font-black flex items-center gap-1.5">
      <Lock className="w-3.5 h-3.5" aria-label="Verrouillé" />
      {iconUrl && <img src={iconUrl} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />}
      <span>{label}</span>
    </div>
  );
}

export function HiveScreen({
  state,
  buyMode,
  popped,
  onChangeBuyMode,
  onToggleBee,
  onBuyBeeUpgrade,
  onOpenWithPearls,
  onGoToBoss,
}: HiveScreenProps) {
  const [tab, setTab] = useState<HiveTabId>('upgrades');

  if (!isHiveUnlocked(state)) {
    return (
      <LockedScreen
        state={state}
        title="Ruche"
        iconUrl={getMenuIconUrl('hive')}
        boss={SCREEN_UNLOCK_BOSS.hive}
        onGoToBoss={onGoToBoss}
      />
    );
  }

  const upgradesOpen = areBeeUpgradesUnlocked(state);
  const upgrades = BEE_UPGRADE_ORDER.filter((id) => isBeeUpgradeOpen(state, id));
  const isFinished = (id: BeeUpgradeId) => state.beeUpgrades[id] >= BEE_UPGRADES[id].maxLevel;
  const nextWave = isMarketUnlocked(state) ? getNextBeeUpgradeWave(state) : null;
  // Only the next bee to come is announced
  const nextBee = BEE_ORDER.find((id) => !state.bees[id].unlocked);
  const shownBees = BEE_ORDER.filter((id) => state.bees[id].unlocked || id === nextBee);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="hive"
        activity={BEE_ORDER.filter((id) => state.bees[id].deployed).length}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="space-y-2">
        {shownBees.map((id) => {
          const cfg = BEES[id];
          const bee = state.bees[id];

          if (!bee.unlocked) {
            return (
              <div key={id} className="ui-card p-2.5 opacity-75">
                <div className="flex items-center gap-2.5">
                  <div className="ui-well w-10 h-10 shrink-0 flex items-center justify-center">
                    <img
                      src={getBeeIconUrl(id)}
                      alt=""
                      aria-hidden="true"
                      className="w-7 h-7 pixelated opacity-55 grayscale-[45%]"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[var(--ui-text-main)] truncate">
                      {cfg.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-[#24160d] text-[9.5px] font-black text-[#f2e5cb] shrink-0">
                      <Lock className="w-2.5 h-2.5" aria-label="Verrouillée" />
                      <img
                        src={getBossIconUrl(cfg.boss)}
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 pixelated"
                      />
                      <span>{BOSSES[cfg.boss].shortName}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={id} className={`ui-card p-2.5 space-y-2 ${bee.deployed ? 'is-afford' : ''}`}>
              <div className="flex items-center gap-2.5">
                <div className="ui-well w-10 h-10 shrink-0 flex items-center justify-center">
                  <img
                    src={getBeeIconUrl(id)}
                    alt=""
                    aria-hidden="true"
                    className="w-7 h-7 pixelated"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs font-black text-[var(--ui-text-main)] truncate">
                    {cfg.name}
                  </div>
                  <div className="flex items-center gap-x-2.5 text-[10.5px] font-black tabular-nums whitespace-nowrap">
                    {BEE_CARD_STATS[id].map((stat) => (
                      <span key={stat.id} className={stat.tone}>
                        <stat.Icon aria-label={stat.label} className="inline w-2.5 h-2.5 mr-0.5" />
                        {formatBeeStat(stat.id, state.beeUpgrades[stat.id])}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="w-[82px] shrink-0 flex flex-col items-center gap-1">
                  <RunStatusLabel
                    status={bee.deployed ? 'running' : 'stopped'}
                    label={bee.deployed ? 'Au travail' : 'Au repos'}
                  />
                  <RunToggleButton
                    active={bee.deployed}
                    startLabel="Envoyer"
                    stopLabel="Rappeler"
                    target={cfg.name}
                    className="w-full h-9 text-[10.5px]"
                    onToggle={() => onToggleBee(id)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div role="tablist" aria-label="Progression des Abeilles" className="grid grid-cols-2 gap-1.5">
        {HIVE_TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={id === tab}
            onClick={() => setTab(id)}
            className={`h-10 rounded-[6px] flex items-center justify-center gap-1.5 text-[11px] font-black ${
              id === tab ? 'bg-[#f3dfb4] text-[#2a170a]' : 'bg-black/25 text-[var(--place-ink)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
            {(id === 'xp' || !upgradesOpen) && <Lock className="w-3 h-3" aria-label="Verrouillé" />}
          </button>
        ))}
      </div>

      {tab === 'xp' && <LockedPlaque label="Bientôt" />}
      {tab === 'upgrades' && !upgradesOpen && (
        <LockedPlaque
          label={BOSSES[HIVE_UPGRADES_BOSS].shortName}
          iconUrl={getBossIconUrl(HIVE_UPGRADES_BOSS)}
        />
      )}
      {tab === 'upgrades' && upgradesOpen && (
        <>
          <div className="ui-toolbar flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold tabular-nums opacity-80">
              {nextWave !== null && (
                <>
                  <Lock className="w-3 h-3" aria-label="Prochaine amélioration" />
                  Vague {nextWave}
                </>
              )}
            </span>
            <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
          </div>
          <div className="space-y-2">
            {upgrades.filter((id) => !isFinished(id)).map((id) => {
              const cfg = BEE_UPGRADES[id];
              const level = state.beeUpgrades[id];
              if (getPearlLockPrice(state, id) !== null) {
                return (
                  <PearlLockRow
                    key={id}
                    state={state}
                    id={id}
                    name={cfg.name}
                    effect={cfg.effect}
                    iconUrl={getBeeUpgradeIconUrl(id)}
                    onOpen={onOpenWithPearls}
                  />
                );
              }
              const quote = getBeeBulkQuote(state, id, buyMode);
              return (
                <UpgradeRow
                  key={id}
                  name={cfg.name}
                  iconUrl={getBeeUpgradeIconUrl(id)}
                  level={level}
                  maxLevel={cfg.maxLevel}
                  effect={cfg.effect}
                  curStat={formatBeeStat(id, level)}
                  nextStat={quote.maxed ? null : formatBeeStat(id, level + quote.count)}
                  costs={[
                    {
                      iconUrl: cfg.currency === 'gold' ? getGoldIconUrl() : getSpriteDataUrl('apple'),
                      amount: quote.totalCost,
                    },
                  ]}
                  buyCount={quote.count}
                  affordable={quote.canAfford}
                  costProgress={getBeeUpgradeFunds(state, id) / Math.max(1, quote.totalCost)}
                  maxed={quote.maxed}
                  popSeq={getPopSeq(popped, id)}
                  onBuy={() => onBuyBeeUpgrade(id, buyMode)}
                />
              );
            })}
          </div>
          <FinishedUpgrades
            items={upgrades.filter(isFinished).map((id) => ({
              id,
              name: BEE_UPGRADES[id].name,
              iconUrl: getBeeUpgradeIconUrl(id),
              stat: formatBeeStat(id, BEE_UPGRADES[id].maxLevel),
            }))}
          />
          {!isMarketUnlocked(state) && (
            <LockedPlaque
              label={`Marché · ${BOSSES[SCREEN_UNLOCK_BOSS.market].shortName}`}
              iconUrl={getBossIconUrl(SCREEN_UNLOCK_BOSS.market)}
            />
          )}
        </>
      )}
    </div>
  );
}
