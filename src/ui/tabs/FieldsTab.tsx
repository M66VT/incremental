import { useState } from 'react';
import { haptics } from '../../audio/haptics';
import { getBenchUpgradeIconUrl } from '../../canvas/menuIcons';
import { BENCH_ORDER, BENCH_UPGRADES, OBELISK_TIERS } from '../../engine/config';
import { formatDecimal } from '../../engine/format';
import {
  canAffordCosts,
  getBenchBulkPreview,
  isBenchUpgradeVisible,
  type BenchBuyMode,
} from '../../engine/simulation';
import type { BenchUpgradeId, GameState } from '../../engine/types';
import { CostItemList } from '../shared/CostItemList';
import { StickyActionBar } from '../shared/StickyActionBar';
import {
  LockedTeaserStrip,
  MaxedUpgradeStrip,
  UpgradeStrip,
} from '../shared/UpgradeStrip';
import { useBuyPop } from '../shared/useBuyPop';

interface FieldsTabProps {
  state: GameState;
  onBuyBench: (id: BenchUpgradeId, mode: BenchBuyMode) => void;
  onBuyAllBench: () => number;
  onToggleAutoBench: () => void;
}

const BUY_MODES: { id: BenchBuyMode; label: string }[] = [
  { id: 1, label: '×1' },
  { id: 5, label: '×5' },
  { id: 'max', label: 'Max' },
];

function getBenchStatTransition(
  id: BenchUpgradeId,
  level: number,
  targetLevel: number,
  maxLevel: number,
): {
  cur: string;
  next: string | null;
  tag: string;
} {
  const isMax = level >= maxLevel || targetLevel <= level;
  switch (id) {
    case 'scythe':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: `Faux ×${formatDecimal(1 + level * 0.02)}`,
      };
    case 'watering':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Pousse & eau',
      };
    case 'harvest_yield':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Récolte',
      };
    case 'basket':
      return {
        cur: `${level * 2}%`,
        next: isMax ? null : `${targetLevel * 2}%`,
        tag: 'Double ×2',
      };
    case 'mill_stone':
      return {
        cur: `+${level * 2}%`,
        next: isMax ? null : `+${targetLevel * 2}%`,
        tag: 'Moulin',
      };
    case 'sharp_edge':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Critique',
      };
    case 'giant_compost':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Grosses ×3',
      };
    case 'golden_manure':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${targetLevel}%`,
        tag: 'Dorées ×4',
      };
    case 'harvest_rhythm':
      return {
        cur: `+${level * 8}%`,
        next: isMax ? null : `+${targetLevel * 8}%`,
        tag: 'Élan',
      };
    case 'chain_edge':
      return {
        cur: `${8 + level * 2}%`,
        next: isMax ? null : `${8 + targetLevel * 2}%`,
        tag: 'Chaîne',
      };
    case 'astral_edge':
      return {
        cur: `${10 + level * 2}%`,
        next: isMax ? null : `${10 + targetLevel * 2}%`,
        tag: 'Astral ×5',
      };
  }
}

export function FieldsTab({
  state,
  onBuyBench,
  onBuyAllBench,
  onToggleAutoBench,
}: FieldsTabProps) {
  const [buyMode, setBuyMode] = useState<BenchBuyMode>(1);
  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced, 220);

  const triggerBuy = (id: BenchUpgradeId) => {
    onBuyBench(id, buyMode);
    haptics.tap(!reduced);
    triggerPop(id);
  };

  const visibleIds = BENCH_ORDER.filter((id) => isBenchUpgradeVisible(state, id));
  const lockedIds = BENCH_ORDER.filter((id) => !isBenchUpgradeVisible(state, id));
  const activeIds = visibleIds.filter(
    (id) => (currentRun.benchLevels[id] ?? 0) < BENCH_UPGRADES[id].maxLevel,
  );
  const maxedIds = visibleIds.filter(
    (id) => (currentRun.benchLevels[id] ?? 0) >= BENCH_UPGRADES[id].maxLevel,
  );

  const anyAffordable = activeIds.some((id) => {
    const lvl = currentRun.benchLevels[id] ?? 0;
    return canAffordCosts(currentRun, BENCH_UPGRADES[id].costs[lvl]);
  });

  const hasAutoBench = allRun.workshopLevels.auto_bench > 0;

  const handleBuyAll = () => {
    const count = onBuyAllBench();
    if (count > 0) {
      haptics.special(!reduced);
    }
  };

  return (
    <div className="min-h-full flex flex-col justify-between gap-2 pb-1">
      <div className="space-y-1.5">
        {/* Obelisk-style header divider + compact x1 / x5 / Max selector */}
        <div className="flex items-center justify-between gap-2 px-0.5 py-0.5">
          <span className="text-[11px] font-black tracking-wide text-[#d4f2b8] tabular-nums">
            Établi • Niv.{allRun.playerLevel} ({visibleIds.length}/{BENCH_ORDER.length})
          </span>
          <div className="inline-flex items-center gap-0.5 bg-[#120e0b]/90 border border-[#4a6934] rounded-md p-0.5">
            {BUY_MODES.map((m) => {
              const active = buyMode === m.id;
              return (
                <button
                  key={String(m.id)}
                  type="button"
                  onClick={() => setBuyMode(m.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-black transition ${
                    active
                      ? 'bg-[#63b03f] text-white shadow-xs'
                      : 'text-[#b6c9a8] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active slim single-line seasonal upgrade strips */}
        {activeIds.map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const level = Math.max(0, Math.min(cfg.maxLevel, currentRun.benchLevels[id] ?? 0));
          const preview = getBenchBulkPreview(state, id, buyMode);
          const stat = getBenchStatTransition(id, level, preview.targetLevel, cfg.maxLevel);
          const btnLabel =
            buyMode === 1
              ? 'Acheter'
              : buyMode === 'max' && !preview.affordable
                ? 'Max'
                : `+${preview.steps}`;

          return (
            <UpgradeStrip
              key={id}
              tone="emerald"
              name={cfg.name}
              cur={stat.cur}
              next={stat.next}
              level={level}
              maxLevel={cfg.maxLevel}
              tag={stat.tag}
              affordable={preview.affordable}
              popped={poppedId === id}
              buttonLabel={btnLabel}
              wrapCosts
              iconSlot={
                <img
                  src={getBenchUpgradeIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 pixelated"
                />
              }
              costSlot={
                <CostItemList
                  costs={preview.totalCosts}
                  run={currentRun}
                  tone="emerald"
                  wrap
                  shortCropLabels
                />
              }
              onBuy={() => triggerBuy(id)}
            />
          );
        })}

        {/* Maxed upgrades as ultra-slim compact bars */}
        {maxedIds.map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const stat = getBenchStatTransition(id, cfg.maxLevel, cfg.maxLevel, cfg.maxLevel);
          return (
            <MaxedUpgradeStrip
              key={id}
              tone="emerald"
              name={cfg.name}
              cur={stat.cur}
              iconSlot={
                <img
                  src={getBenchUpgradeIconUrl(id)}
                  alt=""
                  aria-hidden="true"
                  className="w-6 h-6 pixelated shrink-0"
                />
              }
            />
          );
        })}

        {/* Next 3 locked upgrades (Obelisk-style clean level teaser bars) */}
        {lockedIds.slice(0, 3).map((id) => {
          const cfg = BENCH_UPGRADES[id];
          const reqParts: string[] = [];
          if (cfg.minObelisk && allRun.obeliskLevel < cfg.minObelisk) {
            const bossName = OBELISK_TIERS[cfg.minObelisk - 1]?.name ?? `Boss #${cfg.minObelisk}`;
            reqParts.push(`Boss #${cfg.minObelisk} (${bossName})`);
          }
          if (cfg.minLevel && allRun.playerLevel < cfg.minLevel) {
            reqParts.push(`Niv. ${cfg.minLevel}`);
          }
          if (
            cfg.minWave &&
            Math.max(currentRun.maxWaveUnlocked, allRun.highestWaveEver) < cfg.minWave
          ) {
            reqParts.push(`Vague ${cfg.minWave}`);
          }
          const unlockLabel =
            reqParts.length > 0
              ? `Débloqué : ${reqParts.join(' • ')}`
              : `Débloqué Niv. ${cfg.minLevel ?? 1}`;
          return <LockedTeaserStrip key={id} tone="emerald" label={unlockLabel} />;
        })}
      </div>

      {/* Bottom floating controls: Auto-Établi toggle (when unlocked) + Buy All */}
      {(activeIds.length > 0 || hasAutoBench) && (
        <StickyActionBar
          showAuto={hasAutoBench}
          autoEnabled={allRun.autoBenchEnabled}
          onToggleAuto={onToggleAutoBench}
          showAction={activeIds.length > 0}
          actionLabel="Tout acheter"
          actionDisabled={!anyAffordable}
          actionTone="crimson"
          onAction={handleBuyAll}
        />
      )}
    </div>
  );
}
