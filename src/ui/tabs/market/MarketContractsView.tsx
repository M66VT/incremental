import { Coins, Gem, RefreshCw, Sprout, Star } from 'lucide-react';
import { formatDuration, formatNumber } from '../../../engine/format';
import { getContractRunBonuses, getResourceAmount } from '../../../engine/simulation';
import type { GameState } from '../../../engine/types';
import { InfoTip } from '../../InfoTip';
import { ProgressBar } from '../../shared/ProgressBar';
import { getResourceMeta } from '../../shared/resourceMeta';

interface MarketContractsViewProps {
  state: GameState;
  poppedId: string | null;
  onDeliver: (contractId: string) => void;
  onRerollContracts: () => void;
}

export function MarketContractsView({
  state,
  poppedId,
  onDeliver,
  onRerollContracts,
}: MarketContractsViewProps) {
  const { currentRun } = state;
  const { market } = currentRun;
  const bonuses = getContractRunBonuses(state);
  const canReroll = market.rerollCooldown <= 0;

  return (
    <div className="space-y-1.5">
      {/* Compact Seasonal Contract Multiplier Strip */}
      <div className="bg-[#3d1c14]/95 border-2 border-[#a84832] rounded-lg px-2 py-1.5 flex items-center justify-between gap-2 text-[#fff2e6]">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-black tabular-nums leading-tight">
            <span className="text-[#ffd266]">{bonuses.completed} livrés</span>
            <span className="text-[#b89286]">•</span>
            <span className="text-[#d7a8ff]">
              +{Math.round(bonuses.seedBonus * 100)}% Graines
            </span>
            <span className="text-[#9be874]">
              +{Math.round(bonuses.yieldBonus * 100)}% Récolte
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!canReroll}
            onClick={onRerollContracts}
            className="h-7 px-2 rounded-md border border-[#c77560] bg-black/35 hover:bg-black/50 text-[#ffe6db] text-[10px] font-extrabold inline-flex items-center gap-1 disabled:opacity-45 active:scale-95 transition"
          >
            <RefreshCw className="w-3 h-3" />
            <span className="tabular-nums">
              {canReroll ? 'Changer' : formatDuration(market.rerollCooldown)}
            </span>
          </button>
          <InfoTip
            tone="dark"
            title="Contrats du Marché"
            tips={[
              'Chaque contrat livré cumule +Graines d’Ascension & +1,5 % Récolte pour la saison et donne XP + Pts Contrats.',
              'Les quantités demandées suivent ta progression globale et les contrats en cours ne se réinitialisent pas à l’Ascension.',
              'Les Pts et bonus saisonniers de contrats repartent à 0 à chaque Ascension.',
            ]}
          />
        </div>
      </div>

      {/* Slim single-line horizontal Contract strips */}
      {market.contracts.map((contract) => {
        const meta = getResourceMeta(contract.resourceId);
        const have = getResourceAmount(currentRun, contract.resourceId);
        const ready = have >= contract.amount;
        const pct = Math.min(1, have / contract.amount);
        const isGolden = Boolean(contract.golden);

        return (
          <div
            key={contract.id}
            className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
              poppedId === contract.id ? 'animate-buy-pop' : ''
            } ${
              isGolden
                ? 'bg-[#7d5211]/95 border-[#ffd447] shadow-sm'
                : ready
                  ? 'bg-[#466e2d]/95 border-[#8bd45b] shadow-sm'
                  : 'bg-[#54261c]/92 border-[#260f0a]'
            }`}
          >
            {/* Left color badge / Golden Star */}
            <div className="w-9 h-9 shrink-0 rounded-md bg-[#170e0b]/85 border border-black/50 flex flex-col items-center justify-center gap-0.5">
              <span
                className="w-4 h-4 rounded-[3px] border border-white/30"
                style={{ backgroundColor: meta.color }}
              />
              {isGolden && <Star className="w-2.5 h-2.5 text-[#ffd447] fill-[#ffd447]" />}
            </div>

            {/* Center dark inset strip */}
            <div className="flex-1 min-w-0 bg-[#140c0a]/92 border border-black/60 rounded px-2 py-1 space-y-1">
              <div className="flex items-center justify-between gap-1.5 leading-none">
                <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#fff4eb] truncate">
                  {isGolden && (
                    <span className="text-[9px] font-black bg-[#ffd447] text-[#2b1703] px-1 rounded">
                      ×3
                    </span>
                  )}
                  <span className="truncate">{meta.name}</span>
                </div>
                <span
                  className={`shrink-0 text-[10px] font-black tabular-nums ${
                    ready ? 'text-[#9ef075]' : 'text-[#cf9d93]'
                  }`}
                >
                  {formatNumber(have)}/{formatNumber(contract.amount)}
                </span>
              </div>

              <ProgressBar
                percent={Math.round(pct * 100)}
                trackClassName="h-1 bg-white/10 rounded-full overflow-hidden"
                fillClassName={`h-full transition-all ${
                  ready
                    ? 'bg-[#76d44c]'
                    : isGolden
                      ? 'bg-[#ffd447]'
                      : 'bg-[#e07a3e]'
                }`}
              />

              {/* Inline rewards */}
              <div className="flex items-center gap-2 text-[10px] font-bold tabular-nums leading-none overflow-hidden">
                <span className="inline-flex items-center gap-0.5 text-[#ffe07d]">
                  <Coins className="w-2.5 h-2.5 shrink-0" />+{formatNumber(contract.rewardCoins)}
                </span>
                <span className="text-[#ffad99]">+{contract.rewardPoints} Pts</span>
                {contract.rewardSeeds > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#d7a8ff]">
                    <Sprout className="w-2.5 h-2.5 shrink-0" />+{contract.rewardSeeds}
                  </span>
                )}
                {contract.rewardAmber > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#ffd24d]">
                    <Gem className="w-2.5 h-2.5 shrink-0" />+{contract.rewardAmber}✦
                  </span>
                )}
              </div>
            </div>

            {/* Right compact Deliver button */}
            <button
              type="button"
              disabled={!ready}
              onClick={() => onDeliver(contract.id)}
              className={`w-[64px] h-[44px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                ready
                  ? 'bg-gradient-to-b from-[#66b842] to-[#458529] border-[#1f3d11] text-white hover:brightness-110 shadow-xs'
                  : 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed'
              }`}
            >
              Livrer
            </button>
          </div>
        );
      })}
    </div>
  );
}
