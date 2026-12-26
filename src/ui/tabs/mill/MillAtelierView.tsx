import { useState } from 'react';
import { getWorkshopUpgradeIconUrl } from '../../../canvas/menuIcons';
import {
  FAIRS,
  GOODS,
  PLOT_SIZE_TIERS,
  WORKSHOP_ORDER,
  WORKSHOP_UPGRADES,
} from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import {
  canAffordCosts,
  isFairCompleted,
  isWorkshopUpgradeVisible,
} from '../../../engine/simulation';
import type {
  GameState,
  GoodId,
  WorkshopCategory,
  WorkshopUpgradeId,
} from '../../../engine/types';
import { CostItemList } from '../../shared/CostItemList';
import { ZONE_TIER_LABELS } from '../../shared/resourceMeta';
import {
  LockedTeaserStrip,
  MaxedUpgradeStrip,
  UpgradeStrip,
} from '../../shared/UpgradeStrip';

type AtelierFilter = 'all' | WorkshopCategory;

const ATELIER_FILTERS: { id: AtelierFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'structure', label: 'Domaine' },
  { id: 'power', label: 'Puissance' },
  { id: 'qol', label: 'Auto' },
];

function getWorkshopStatTransition(
  id: WorkshopUpgradeId,
  level: number,
  maxLevel: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = level >= maxLevel;
  switch (id) {
    case 'plot_size':
      return {
        cur: `${PLOT_SIZE_TIERS[level]} cases`,
        next: isMax ? null : `${PLOT_SIZE_TIERS[level + 1]}`,
        tag: 'Taille du champ',
      };
    case 'apiary_hives':
      return {
        cur: `${level} abeille${level > 1 ? 's' : ''}`,
        next: isMax ? null : `${level + 1}`,
        tag: 'Récolte & eau auto',
      };
    case 'mill_silos':
      return {
        cur: `${10 + level * 6} max`,
        next: isMax ? null : `${10 + (level + 1) * 6}`,
        tag: 'File & vitesse Moulin',
      };
    case 'cross_scythe':
      return {
        cur: ZONE_TIER_LABELS[Math.min(3, level)],
        next: isMax ? null : ZONE_TIER_LABELS[Math.min(3, level + 1)],
        tag: 'Fauche de zone',
      };
    case 'area_watering':
      return {
        cur: ZONE_TIER_LABELS[Math.min(3, level)],
        next: isMax ? null : ZONE_TIER_LABELS[Math.min(3, level + 1)],
        tag: 'Arrosage de zone',
      };
    case 'miller_craft':
      return {
        cur: `${(level * 1.5).toFixed(1)}%`,
        next: isMax ? null : `${((level + 1) * 1.5).toFixed(1)}%`,
        tag: 'Double fournée',
      };
    case 'market_scale':
      return {
        cur: `+${level * 4}%`,
        next: isMax ? null : `+${(level + 1) * 4}%`,
        tag: 'Prix ventes & contrats',
      };
    case 'special_resonance':
      return {
        cur: `×${(3 + level * 0.12).toFixed(2)}`,
        next: isMax ? null : `×${(3 + (level + 1) * 0.12).toFixed(2)}`,
        tag: 'Gain Grosses & Dorées',
      };
    case 'giant_fertilizer':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${level + 1}%`,
        tag: 'Grosses ×3 (permanent)',
      };
    case 'golden_pollen':
      return {
        cur: `+${level}%`,
        next: isMax ? null : `+${level + 1}%`,
        tag: 'Dorées ×4 (permanent)',
      };
    case 'amber_sap':
      return {
        cur: `+${(level * 0.15).toFixed(2)}%`,
        next: isMax ? null : `+${((level + 1) * 0.15).toFixed(2)}%`,
        tag: 'Drop Ambre récolte',
      };
    case 'auto_mill_loop':
      return {
        cur: level > 0 ? 'Actif' : 'Inactif',
        next: isMax ? null : 'Actif',
        tag: 'Relance auto meules',
      };
    case 'auto_sprinkler':
      return {
        cur: level === 0 ? 'Inactif' : `${Math.max(8, 35 - (level - 1) * 3)}s`,
        next: isMax ? null : `${Math.max(8, 35 - level * 3)}s`,
        tag: '1 plant mûr auto',
      };
    case 'auto_bench':
      return {
        cur: level > 0 ? 'Actif' : 'Inactif',
        next: isMax ? null : 'Actif',
        tag: 'Achats auto Établi',
      };
    case 'merchant_bell':
      return {
        cur: `-${Math.round((1 - Math.pow(0.92, level)) * 100)}%`,
        next: isMax ? null : `-${Math.round((1 - Math.pow(0.92, level + 1)) * 100)}%`,
        tag: 'Délai marché',
      };
    case 'butterfly_wings':
      return {
        cur: `+${level * 5}%`,
        next: isMax ? null : `+${(level + 1) * 5}%`,
        tag: 'Papillons & Ambre ✦',
      };
  }
}

interface MillAtelierViewProps {
  state: GameState;
  unlockedGoods: GoodId[];
  poppedId: string | null;
  onBuyWorkshop: (id: WorkshopUpgradeId) => void;
}

export function MillAtelierView({
  state,
  unlockedGoods,
  poppedId,
  onBuyWorkshop,
}: MillAtelierViewProps) {
  const [filter, setFilter] = useState<AtelierFilter>('all');
  const { currentRun, allRun } = state;

  const visibleWorkshop = WORKSHOP_ORDER.filter(
    (id) =>
      isWorkshopUpgradeVisible(state, id) &&
      (filter === 'all' || WORKSHOP_UPGRADES[id].category === filter),
  );
  const lockedWorkshop = WORKSHOP_ORDER.filter(
    (id) =>
      !isWorkshopUpgradeVisible(state, id) &&
      (filter === 'all' || WORKSHOP_UPGRADES[id].category === filter),
  );
  const activeWorkshop = visibleWorkshop.filter(
    (id) => allRun.workshopLevels[id] < WORKSHOP_UPGRADES[id].maxLevel,
  );
  const maxedWorkshop = visibleWorkshop.filter(
    (id) => allRun.workshopLevels[id] >= WORKSHOP_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-1.5">
      {/* Compact stock bar of crafted Mill goods */}
      <div className="flex flex-wrap items-center gap-1 bg-[#17100a]/85 border border-[#5c4028]/70 rounded-lg px-2 py-1">
        {unlockedGoods.map((goodId) => {
          const g = GOODS[goodId];
          return (
            <span
              key={goodId}
              className="inline-flex items-center gap-1 bg-[#2b1e13] border border-[#4f3824] rounded px-1.5 py-0.5 text-[10px] font-bold text-[#f7e7cc] tabular-nums"
            >
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: g.color }}
              />
              <span>{g.name.split(' ')[0]}</span>
              <strong className="text-[#ffd88a]">{formatNumber(currentRun.goods[goodId])}</strong>
            </span>
          );
        })}
      </div>

      {/* Filter pills */}
      <div className="grid grid-cols-4 gap-1">
        {ATELIER_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
                active
                  ? 'bg-[#b86d1c] border-[#ffd275] text-white'
                  : 'bg-[#291c12]/90 border-[#523924] text-[#cfb691]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Slim single-line permanent Workshop strips */}
      {activeWorkshop.map((id) => {
        const cfg = WORKSHOP_UPGRADES[id];
        const level = allRun.workshopLevels[id];
        const costs = cfg.costs[level];
        const affordable = canAffordCosts(currentRun, costs);
        const stat = getWorkshopStatTransition(id, level, cfg.maxLevel);

        return (
          <UpgradeStrip
            key={id}
            tone="amber"
            name={cfg.name}
            cur={stat.cur}
            next={stat.next}
            level={level}
            maxLevel={cfg.maxLevel}
            tag={stat.tag}
            affordable={affordable}
            popped={poppedId === id}
            iconSlot={
              <img
                src={getWorkshopUpgradeIconUrl(id)}
                alt=""
                aria-hidden="true"
                className="w-7 h-7 pixelated"
              />
            }
            costSlot={<CostItemList costs={costs} run={currentRun} tone="amber" />}
            onBuy={() => onBuyWorkshop(id)}
          />
        );
      })}

      {maxedWorkshop.map((id) => {
        const cfg = WORKSHOP_UPGRADES[id];
        const stat = getWorkshopStatTransition(id, cfg.maxLevel, cfg.maxLevel);
        return (
          <MaxedUpgradeStrip
            key={id}
            tone="amber"
            name={cfg.name}
            cur={stat.cur}
            iconSlot={
              <img
                src={getWorkshopUpgradeIconUrl(id)}
                alt=""
                aria-hidden="true"
                className="w-6 h-6 pixelated shrink-0"
              />
            }
          />
        );
      })}

      {lockedWorkshop.slice(0, 3).map((id) => {
        const cfg = WORKSHOP_UPGRADES[id];
        const reqParts: string[] = [];
        if (cfg.minLevel && allRun.playerLevel < cfg.minLevel) {
          reqParts.push(`Niv. ${cfg.minLevel}`);
        }
        if (cfg.requiresFair && !isFairCompleted(allRun, cfg.requiresFair)) {
          reqParts.push(FAIRS[cfg.requiresFair].name);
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
        return <LockedTeaserStrip key={id} tone="amber" label={unlockLabel} />;
      })}
    </div>
  );
}
