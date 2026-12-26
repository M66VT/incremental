import { CircleDot } from 'lucide-react';
import { YEAR_UPGRADE_ORDER, YEAR_UPGRADES } from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import type { GameState, YearUpgradeId } from '../../../engine/types';
import { SectionDivider } from '../../shared/SectionDivider';
import { MaxedUpgradeStrip, UpgradeStrip } from '../../shared/UpgradeStrip';

function getYearUpgradeTransition(
  id: YearUpgradeId,
  lvl: number,
  max: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = lvl >= max;
  switch (id) {
    case 'eternal_rings':
      return {
        cur: `+${lvl * 6}%`,
        next: isMax ? null : `+${(lvl + 1) * 6}%`,
        tag: 'Faux & récolte à vie',
      };
    case 'solstice_vault':
      return {
        cur: `+${lvl * 2} ✦`,
        next: isMax ? null : `+${(lvl + 1) * 2} ✦`,
        tag: 'Ambre & Graines Nouvel An',
      };
    case 'spring_bloom':
      return {
        cur: `+${lvl * 4}%`,
        next: isMax ? null : `+${(lvl + 1) * 4}%`,
        tag: 'Bonus du Printemps',
      };
    case 'summer_solstice':
      return {
        cur: `+${lvl * 5}%`,
        next: isMax ? null : `+${(lvl + 1) * 5}%`,
        tag: 'Bonus de l’Été',
      };
    case 'autumn_cellar':
      return {
        cur: `+${lvl * 5}%`,
        next: isMax ? null : `+${(lvl + 1) * 5}%`,
        tag: 'Bonus de l’Automne',
      };
    case 'winter_hearth':
      return {
        cur: `+${lvl * 5}%`,
        next: isMax ? null : `+${(lvl + 1) * 5}%`,
        tag: 'Abri & gains Hiver',
      };
    case 'radiant_seasons':
      return {
        cur: `+${lvl * 5}%`,
        next: isMax ? null : `+${(lvl + 1) * 5}%`,
        tag: 'Saison Radieuse ×1,5',
      };
    case 'calendar_mastery':
      return {
        cur: lvl > 0 ? 'Libre' : 'Auto',
        next: isMax ? null : 'Libre',
        tag: 'Choisir la saison',
      };
  }
}

interface YearUpgradesViewProps {
  state: GameState;
  poppedId: string | null;
  onBuyYearUpgrade: (id: YearUpgradeId) => void;
}

export function YearUpgradesView({
  state,
  poppedId,
  onBuyYearUpgrade,
}: YearUpgradesViewProps) {
  const { allRun } = state;

  const activeUpgrades = YEAR_UPGRADE_ORDER.filter(
    (id) => allRun.yearUpgradeLevels[id] < YEAR_UPGRADES[id].maxLevel,
  );
  const maxedUpgrades = YEAR_UPGRADE_ORDER.filter(
    (id) => allRun.yearUpgradeLevels[id] >= YEAR_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-1.5">
      <SectionDivider
        lineClassName="bg-[#66c2b0]/50"
        labelClassName="inline-flex items-center gap-1 text-[11px] font-black text-[#c7fff2] tabular-nums"
      >
        <CircleDot className="w-3.5 h-3.5 text-[#ffd86b]" />
        {formatNumber(allRun.yearRings)} Anneaux d’Année ◎
      </SectionDivider>

      {activeUpgrades.map((id) => {
        const cfg = YEAR_UPGRADES[id];
        const level = allRun.yearUpgradeLevels[id];
        const cost = cfg.ringCosts[level];
        const affordable = allRun.yearRings >= cost;
        const stat = getYearUpgradeTransition(id, level, cfg.maxLevel);

        return (
          <UpgradeStrip
            key={id}
            tone="teal"
            name={cfg.name}
            cur={stat.cur}
            next={stat.next}
            level={level}
            maxLevel={cfg.maxLevel}
            tag={stat.tag}
            affordable={affordable}
            popped={poppedId === id}
            costSlot={
              <span
                className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                  affordable ? 'text-[#ffe68a]' : 'text-[#c98b84]'
                }`}
              >
                <CircleDot className="w-3 h-3 text-[#ffd86b] shrink-0" />
                {formatNumber(allRun.yearRings)}/{formatNumber(cost)} ◎
              </span>
            }
            onBuy={() => onBuyYearUpgrade(id)}
          />
        );
      })}

      {maxedUpgrades.map((id) => {
        const cfg = YEAR_UPGRADES[id];
        const stat = getYearUpgradeTransition(id, cfg.maxLevel, cfg.maxLevel);
        return (
          <MaxedUpgradeStrip key={id} tone="teal" name={cfg.name} cur={stat.cur} />
        );
      })}
    </div>
  );
}
