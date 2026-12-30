import { useState } from 'react';
import {
  getBeeIconUrl,
  getBossIconUrl,
  getButterflyIconUrl,
  getMenuIconUrl,
  getPearlIconUrl,
  getPrestigeUpgradeIconUrl,
  getUpgradeIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import type { GameState } from '../engine/types';
import { ChevronDown, ChevronUp, ChevronsUp, Trophy } from './shared/icons';
import { getStatTab, getStatTabs } from './stats/statTabs';
import type { StatEntry, StatTabId } from './stats/types';

const TAB_ICONS: Partial<Record<StatTabId, () => string>> = {
  scythe: () => getUpgradeIconUrl('scythe_damage'),
  water: () => getUpgradeIconUrl('water_power'),
  harvest: () => getSpriteDataUrl('wheat'),
  giant: () => getUpgradeIconUrl('giant_chance'),
  golden: () => getPrestigeUpgradeIconUrl('prestige_golden'),
  butterfly: getButterflyIconUrl,
  bee: () => getBeeIconUrl('reaper'),
  dew: getPearlIconUrl,
  prestige: () => getMenuIconUrl('prestige'),
  mill: () => getMenuIconUrl('mill'),
  market: () => getMenuIconUrl('market'),
  boss: () => getBossIconUrl(),
};

function TabIcon({ id }: { id: StatTabId }) {
  const url = TAB_ICONS[id]?.();
  if (url) return <img src={url} alt="" aria-hidden="true" className="w-6 h-6 pixelated" />;
  const Icon = id === 'wave' ? ChevronsUp : Trophy;
  return <Icon className="w-5 h-5" />;
}

function StatRow({
  stat,
  open,
  onToggle,
}: {
  stat: StatEntry;
  open: boolean;
  onToggle: () => void;
}) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div className="border-b border-[#24160d]/15 last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="w-full min-h-[34px] flex items-center gap-2 text-left"
      >
        <span className="flex-1 min-w-0 text-[11px] font-extrabold leading-tight">
          {stat.label}
        </span>
        <span
          className={`shrink-0 text-xs font-black tabular-nums ${
            stat.boosted ? 'text-[#a14a00]' : ''
          }`}
        >
          {stat.value}
        </span>
        <Chevron className="w-3 h-3 shrink-0 text-[var(--ui-text-muted)]" />
      </button>
      {open && (
        <div className="pb-2 space-y-1.5 text-[10.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
          <p>{stat.help}</p>
          {(stat.sources || stat.max) && (
            <dl className="ui-well px-2 py-1 tabular-nums">
              {stat.sources?.map((line) => (
                <div key={line.label} className="flex justify-between gap-2 py-0.5">
                  <dt>{line.label}</dt>
                  <dd className="font-black text-[var(--ui-text-main)]">{line.value}</dd>
                </div>
              ))}
              {stat.max && (
                <div className="flex justify-between gap-2 py-0.5">
                  <dt>Maximum hors objets</dt>
                  <dd className="font-black text-[var(--ui-text-main)]">{stat.max}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      )}
    </div>
  );
}

/** Every number of the farm, one tab per system. A tap on a stat explains where it comes from. */
export function StatsScreen({ state }: { state: GameState }) {
  const [tabId, setTabId] = useState<StatTabId>('scythe');
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const tab = getStatTab(state, tabId);

  return (
    <div className="space-y-2.5 pb-4">
      <div role="tablist" aria-label="Systèmes" className="grid grid-cols-7 gap-1.5">
        {getStatTabs(state).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={id === tab.id}
            aria-label={label}
            onClick={() => {
              setTabId(id);
              setOpenLabel(null);
            }}
            className={`h-10 rounded-[6px] flex items-center justify-center ${
              id === tab.id
                ? 'bg-[#f3dfb4] text-[#2a170a]'
                : 'bg-black/25 text-[var(--place-ink)]'
            }`}
          >
            <TabIcon id={id} />
          </button>
        ))}
      </div>

      <h3 className="font-title text-[17px] text-[var(--place-ink)]">{tab.label}</h3>

      <div className="ui-card px-3 py-1">
        {tab.stats.map((stat) => (
          <StatRow
            key={stat.label}
            stat={stat}
            open={stat.label === openLabel}
            onToggle={() => setOpenLabel(stat.label === openLabel ? null : stat.label)}
          />
        ))}
      </div>
    </div>
  );
}
