import { Award } from 'lucide-react';
import { CONTRACT_UPGRADE_ORDER, CONTRACT_UPGRADES } from '../../../engine/config';
import { formatNumber } from '../../../engine/format';
import type { ContractUpgradeId, GameState } from '../../../engine/types';
import { SectionDivider } from '../../shared/SectionDivider';
import { MaxedUpgradeStrip, UpgradeStrip } from '../../shared/UpgradeStrip';

function getContractUpgradeTransition(
  id: ContractUpgradeId,
  lvl: number,
  max: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = lvl >= max;
  switch (id) {
    case 'contract_slots':
      return {
        cur: `${3 + lvl} contrats`,
        next: isMax ? null : `${4 + lvl}`,
        tag: 'Contrats actifs',
      };
    case 'ascension_seal':
      return {
        cur: `+${(1 + lvl * 0.25).toFixed(2)}%`,
        next: isMax ? null : `+${(1 + (lvl + 1) * 0.25).toFixed(2)}%`,
        tag: 'Graines par contrat',
      };
    case 'gold_bounty':
      return {
        cur: `+${lvl * 8}%`,
        next: isMax ? null : `+${(lvl + 1) * 8}%`,
        tag: 'Or par contrat',
      };
    case 'golden_contracts':
      return {
        cur: `${(2 + lvl * 1.5).toFixed(1)}%`,
        next: isMax ? null : `${(2 + (lvl + 1) * 1.5).toFixed(1)}%`,
        tag: 'Contrat Doré ×3 + ✦',
      };
    case 'negotiation':
      return {
        cur: `-${lvl * 3}%`,
        next: isMax ? null : `-${(lvl + 1) * 3}%`,
        tag: 'Quantité demandée',
      };
    case 'auto_deliver':
      return {
        cur: lvl > 0 ? 'Actif' : 'Inactif',
        next: isMax ? null : 'Actif',
        tag: 'Livraison auto',
      };
  }
}

interface MarketUpgradesViewProps {
  state: GameState;
  poppedId: string | null;
  onBuyUpgrade: (id: ContractUpgradeId) => void;
}

export function MarketUpgradesView({
  state,
  poppedId,
  onBuyUpgrade,
}: MarketUpgradesViewProps) {
  const { currentRun } = state;

  const activeUpgrades = CONTRACT_UPGRADE_ORDER.filter(
    (id) => currentRun.contractUpgradeLevels[id] < CONTRACT_UPGRADES[id].maxLevel,
  );
  const maxedUpgrades = CONTRACT_UPGRADE_ORDER.filter(
    (id) => currentRun.contractUpgradeLevels[id] >= CONTRACT_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-1.5">
      <SectionDivider
        lineClassName="bg-[#e07458]/50"
        labelClassName="text-[11px] font-black text-[#ffd2c7] tabular-nums"
      >
        Bonus Contrats (Saison) • {formatNumber(currentRun.contractPoints)} Pts
      </SectionDivider>

      {activeUpgrades.map((id) => {
        const cfg = CONTRACT_UPGRADES[id];
        const level = currentRun.contractUpgradeLevels[id];
        const cost = cfg.pointCosts[level];
        const affordable = currentRun.contractPoints >= cost;
        const stat = getContractUpgradeTransition(id, level, cfg.maxLevel);

        return (
          <UpgradeStrip
            key={id}
            tone="crimson"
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
                  affordable ? 'text-[#ffd8cc]' : 'text-[#c98b84]'
                }`}
              >
                <Award className="w-3 h-3 text-[#ff9b82] shrink-0" />
                {formatNumber(currentRun.contractPoints)}/{formatNumber(cost)} Pts
              </span>
            }
            onBuy={() => onBuyUpgrade(id)}
          />
        );
      })}

      {maxedUpgrades.map((id) => {
        const cfg = CONTRACT_UPGRADES[id];
        const stat = getContractUpgradeTransition(id, cfg.maxLevel, cfg.maxLevel);
        return (
          <MaxedUpgradeStrip key={id} tone="crimson" name={cfg.name} cur={stat.cur} />
        );
      })}
    </div>
  );
}
