import { useState } from 'react';
import { Award, ClipboardCheck, Coins } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { formatNumber } from '../../engine/format';
import {
  canFulfillMarketContract,
  hasAnyContractUpgradeAffordable,
} from '../../engine/simulation';
import type { ContractUpgradeId, GameState, ResourceId } from '../../engine/types';
import { StickyActionBar } from '../shared/StickyActionBar';
import { SubTabBar } from '../shared/SubTabBar';
import { useBuyPop } from '../shared/useBuyPop';
import { MarketContractsView } from './market/MarketContractsView';
import { MarketSellView } from './market/MarketSellView';
import { MarketUpgradesView } from './market/MarketUpgradesView';

interface MarketTabProps {
  state: GameState;
  onSellResource: (id: ResourceId, fraction: number) => void;
  onFulfillContract: (contractId: string) => void;
  onFulfillAllContracts: () => number;
  onRerollContracts: () => void;
  onBuyContractUpgrade: (id: ContractUpgradeId) => void;
  onToggleAutoContract: () => void;
}

type MarketSubTab = 'contracts' | 'upgrades' | 'sell';

export function MarketTab({
  state,
  onSellResource,
  onFulfillContract,
  onFulfillAllContracts,
  onRerollContracts,
  onBuyContractUpgrade,
  onToggleAutoContract,
}: MarketTabProps) {
  const [subTab, setSubTab] = useState<MarketSubTab>('contracts');
  const { currentRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced);

  const readyCount = currentRun.market.contracts.filter((c) =>
    canFulfillMarketContract(state, c.id),
  ).length;
  const upgradesBadge = hasAnyContractUpgradeAffordable(state);
  const hasAutoDeliver = currentRun.contractUpgradeLevels.auto_deliver > 0;

  const handleDeliver = (id: string) => {
    onFulfillContract(id);
    haptics.special(!reduced);
    triggerPop(id);
  };

  const handleDeliverAll = () => {
    const n = onFulfillAllContracts();
    if (n > 0) haptics.milestone(!reduced);
  };

  const handleBuyUpgrade = (id: ContractUpgradeId) => {
    onBuyContractUpgrade(id);
    haptics.special(!reduced);
    triggerPop(id);
  };

  return (
    <div className="min-h-full flex flex-col justify-between gap-2 pb-1">
      <div className="space-y-2">
        <SubTabBar
          tone="crimson"
          activeId={subTab}
          onChange={setSubTab}
          tabs={[
            {
              id: 'contracts',
              label: 'Contrats',
              icon: <ClipboardCheck className="w-3.5 h-3.5" />,
              hasBadge: readyCount > 0,
            },
            {
              id: 'upgrades',
              label: <span className="tabular-nums">{formatNumber(currentRun.contractPoints)} Pts</span>,
              icon: <Award className="w-3.5 h-3.5" />,
              hasBadge: upgradesBadge,
            },
            {
              id: 'sell',
              label: 'Vente',
              icon: <Coins className="w-3.5 h-3.5" />,
            },
          ]}
        />

        {subTab === 'contracts' && (
          <MarketContractsView
            state={state}
            poppedId={poppedId}
            onDeliver={handleDeliver}
            onRerollContracts={onRerollContracts}
          />
        )}

        {subTab === 'upgrades' && (
          <MarketUpgradesView
            state={state}
            poppedId={poppedId}
            onBuyUpgrade={handleBuyUpgrade}
          />
        )}

        {subTab === 'sell' && (
          <MarketSellView state={state} onSellResource={onSellResource} />
        )}
      </div>

      {subTab === 'contracts' && (
        <StickyActionBar
          showAuto={hasAutoDeliver}
          autoEnabled={currentRun.autoContractEnabled}
          onToggleAuto={onToggleAutoContract}
          actionLabel={`Tout livrer${readyCount > 0 ? ` (${readyCount})` : ''}`}
          actionDisabled={readyCount === 0}
          actionTone="emerald"
          onAction={handleDeliverAll}
        />
      )}
    </div>
  );
}
