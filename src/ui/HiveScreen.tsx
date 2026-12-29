import { useState } from 'react';
import {
  getBeeIconUrl,
  getBossIconUrl,
  getBeeUpgradeIconUrl,
  getGoldIconUrl,
  getMenuIconUrl,
} from '../canvas/menuIcons';
import { BEE_ORDER, BEE_UPGRADE_ORDER, BEE_UPGRADES, BEES, BOSSES } from '../engine/config';
import { formatDecimal } from '../engine/format';
import {
  areBeeUpgradesUnlocked,
  getActiveBossId,
  getBeeActionIntervalAtLevel,
  getBeeBulkQuote,
  getBeeDamagePctAtLevel,
  getWatererPowerPctAtLevel,
  isBossUnlocked,
  isHiveUnlocked,
} from '../engine/simulation';
import type { BeeId, BeeUpgradeId, BossId, BuyMode, GameState } from '../engine/types';
import { BuyModeToggle } from './BuyModeToggle';
import { getPopSeq, type Popped } from './hooks/usePopped';
import { PlaceScene } from './shared/PlaceScene';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { UpgradeRow } from './shared/UpgradeRow';
import { ChevronsUp, Coins, Droplet, Lock, Swords, Timer } from './shared/icons';

interface HiveScreenProps {
  state: GameState;
  buyMode: BuyMode;
  popped: Popped<BeeUpgradeId> | null;
  onChangeBuyMode: (mode: BuyMode) => void;
  onToggleBee: (id: BeeId) => void;
  onBuyBeeUpgrade: (id: BeeUpgradeId, mode: BuyMode) => boolean;
  onGoToBoss: (bossId: BossId) => void;
}

const HIVE_TABS = [
  { id: 'upgrades', label: 'Améliorations', Icon: Coins },
  { id: 'xp', label: 'XP', Icon: ChevronsUp },
] as const;

type HiveTabId = (typeof HIVE_TABS)[number]['id'];

function formatBeeStat(id: BeeUpgradeId, level: number): string {
  switch (id) {
    case 'bee_damage':
      return `${getBeeDamagePctAtLevel(level)}%`;
    case 'waterer_power':
      return `${getWatererPowerPctAtLevel(level)}%`;
    case 'bee_speed':
    case 'waterer_speed':
      return `${formatDecimal(getBeeActionIntervalAtLevel(level, BEE_UPGRADES[id].bee))} s`;
  }
}

/** The two figures on each bee card. */
const BEE_CARD_STATS: Record<
  BeeId,
  { power: BeeUpgradeId; speed: BeeUpgradeId; Icon: typeof Swords; label: string }
> = {
  reaper: { power: 'bee_damage', speed: 'bee_speed', Icon: Swords, label: 'Dégâts' },
  waterer: { power: 'waterer_power', speed: 'waterer_speed', Icon: Droplet, label: 'Arrosage' },
};

function LockedPlaque({ label }: { label: string }) {
  return (
    <div className="ui-row-locked px-3 py-2 text-[11px] font-black flex items-center gap-1.5">
      <Lock className="w-3.5 h-3.5" aria-label="Verrouillé" />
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
  onGoToBoss,
}: HiveScreenProps) {
  const [tab, setTab] = useState<HiveTabId>('upgrades');
  const unlocked = isHiveUnlocked(state);
  const hiveIcon = getMenuIconUrl('hive');

  if (!unlocked) {
    const crowUnlocked = isBossUnlocked(state, 'golden_crow');
    const nextBoss = crowUnlocked ? 'golden_crow' : getActiveBossId(state);

    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={hiveIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Ruche</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#9c5a08]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #4 · Corbeau Doré</span>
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

  const upgradesOpen = areBeeUpgradesUnlocked(state);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="hive"
        activity={BEE_ORDER.filter((id) => state.bees[id].deployed).length}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="space-y-2">
        {BEE_ORDER.map((id) => {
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

          const card = BEE_CARD_STATS[id];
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
                    <span className="text-[#8a5209]">
                      <card.Icon aria-label={card.label} className="inline w-2.5 h-2.5 mr-0.5" />
                      {formatBeeStat(card.power, state.beeUpgrades[card.power])}
                    </span>
                    <span className="text-[#0f6885]">
                      <Timer aria-label="Cadence" className="inline w-2.5 h-2.5 mr-0.5" />
                      {formatBeeStat(card.speed, state.beeUpgrades[card.speed])}
                    </span>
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
      {tab === 'upgrades' && !upgradesOpen && <LockedPlaque label="Marché · Zone 2" />}
      {tab === 'upgrades' && upgradesOpen && (
        <>
          <div className="ui-toolbar flex items-center justify-end">
            <BuyModeToggle mode={buyMode} onChange={onChangeBuyMode} />
          </div>
          <div className="space-y-2">
            {BEE_UPGRADE_ORDER.filter((id) => state.bees[BEE_UPGRADES[id].bee].unlocked).map((id) => {
              const cfg = BEE_UPGRADES[id];
              const level = state.beeUpgrades[id];
              const quote = getBeeBulkQuote(state, id, buyMode);
              return (
                <UpgradeRow
                  key={id}
                  name={cfg.name}
                  iconUrl={getBeeUpgradeIconUrl(id)}
                  level={level}
                  maxLevel={cfg.maxLevel}
                  curStat={formatBeeStat(id, level)}
                  nextStat={quote.maxed ? null : formatBeeStat(id, level + quote.count)}
                  costs={[{ iconUrl: getGoldIconUrl(), amount: quote.totalCost }]}
                  buyCount={quote.count}
                  affordable={quote.canAfford}
                  costProgress={state.gold / Math.max(1, quote.totalCost)}
                  maxed={quote.maxed}
                  popSeq={getPopSeq(popped, id)}
                  onBuy={() => onBuyBeeUpgrade(id, buyMode)}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
