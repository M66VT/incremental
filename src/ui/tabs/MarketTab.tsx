import { useState } from 'react';
import {
  Award,
  Check,
  ClipboardCheck,
  Coins,
  Gem,
  RefreshCw,
  Sprout,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { haptics } from '../../audio/haptics';
import {
  CONTRACT_UPGRADE_ORDER,
  CONTRACT_UPGRADES,
  CROP_ORDER,
  CROPS,
  GOOD_ORDER,
  GOODS,
} from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import {
  canFulfillMarketContract,
  getContractRunBonuses,
  getEffectiveSellPrice,
  getResourceAmount,
  hasAnyContractUpgradeAffordable,
  isFairCompleted,
} from '../../engine/simulation';
import type {
  ContractUpgradeId,
  CropId,
  GameState,
  GoodId,
  ResourceId,
} from '../../engine/types';
import { InfoTip } from '../InfoTip';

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

function getResourceMeta(id: ResourceId): { name: string; color: string } {
  if (id in CROPS) {
    const c = CROPS[id as CropId];
    return { name: c.name, color: c.color };
  }
  const g = GOODS[id as GoodId];
  return { name: g.name, color: g.color };
}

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
  const [sellMode, setSellMode] = useState<'crops' | 'goods'>('crops');
  const [poppedId, setPoppedId] = useState<string | null>(null);

  const { currentRun, allRun } = state;
  const { market } = currentRun;
  const reduced = state.settings.reducedMotion;

  const bonuses = getContractRunBonuses(state);
  const readyCount = market.contracts.filter((c) => canFulfillMarketContract(state, c.id)).length;
  const upgradesBadge = hasAnyContractUpgradeAffordable(state);
  const canReroll = market.rerollCooldown <= 0;
  const hasAutoDeliver = currentRun.contractUpgradeLevels.auto_deliver > 0;

  const visibleCrops = CROP_ORDER.filter(
    (id) =>
      id === 'wheat' ||
      currentRun.crops[id] > 0 ||
      currentRun.maxWaveUnlocked >= CROPS[id].unlockWave,
  );
  const visibleGoods = GOOD_ORDER.filter(
    (id) => currentRun.goods[id] > 0 || isFairCompleted(allRun, GOODS[id].requiresFair),
  );

  const boostedCropMeta = CROPS[market.boostedCrop];
  const boostedGoodMeta = GOODS[market.boostedGood];

  const triggerPop = (id: string) => {
    if (reduced) return;
    setPoppedId(id);
    window.setTimeout(() => setPoppedId((cur) => (cur === id ? null : cur)), 280);
  };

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

  const activeUpgrades = CONTRACT_UPGRADE_ORDER.filter(
    (id) => currentRun.contractUpgradeLevels[id] < CONTRACT_UPGRADES[id].maxLevel,
  );
  const maxedUpgrades = CONTRACT_UPGRADE_ORDER.filter(
    (id) => currentRun.contractUpgradeLevels[id] >= CONTRACT_UPGRADES[id].maxLevel,
  );

  return (
    <div className="min-h-full flex flex-col justify-between gap-2 pb-1">
      <div className="space-y-2">
        {/* 3-Tab Switcher: Contrats | Bonus | Vente */}
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setSubTab('contracts')}
            className={`relative min-h-[34px] rounded-lg border-2 text-[11px] font-black flex items-center justify-center gap-1 transition active:scale-[0.98] ${
              subTab === 'contracts'
                ? 'bg-gradient-to-b from-[#d15236] to-[#9c321b] border-[#ffae99] text-white shadow-sm'
                : 'bg-[#2e1a15]/90 border-[#5c3228] text-[#e0beb6]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Contrats</span>
            {readyCount > 0 && subTab !== 'contracts' && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('upgrades')}
            className={`relative min-h-[34px] rounded-lg border-2 text-[11px] font-black flex items-center justify-center gap-1 transition active:scale-[0.98] ${
              subTab === 'upgrades'
                ? 'bg-gradient-to-b from-[#d15236] to-[#9c321b] border-[#ffae99] text-white shadow-sm'
                : 'bg-[#2e1a15]/90 border-[#5c3228] text-[#e0beb6]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span className="tabular-nums">{formatNumber(currentRun.contractPoints)} Pts</span>
            {upgradesBadge && subTab !== 'upgrades' && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#5bd446] border border-[#1a0f08]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('sell')}
            className={`min-h-[34px] rounded-lg border-2 text-[11px] font-black flex items-center justify-center gap-1 transition active:scale-[0.98] ${
              subTab === 'sell'
                ? 'bg-gradient-to-b from-[#d15236] to-[#9c321b] border-[#ffae99] text-white shadow-sm'
                : 'bg-[#2e1a15]/90 border-[#5c3228] text-[#e0beb6]'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Vente</span>
          </button>
        </div>

        {/* TAB 1: OBELISK CONTRACTS */}
        {subTab === 'contracts' && (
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

                    {/* Razor-thin progress bar */}
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          ready
                            ? 'bg-[#76d44c]'
                            : isGolden
                              ? 'bg-[#ffd447]'
                              : 'bg-[#e07a3e]'
                        }`}
                        style={{ width: `${Math.round(pct * 100)}%` }}
                      />
                    </div>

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
                    onClick={() => handleDeliver(contract.id)}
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
        )}

        {/* TAB 2: SEASONAL CONTRACT UPGRADES (Pts — reset on Ascension) */}
        {subTab === 'upgrades' && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 px-1 py-0.5">
              <div className="h-[2px] flex-1 bg-[#e07458]/50 rounded-full" />
              <span className="text-[11px] font-black text-[#ffd2c7] tabular-nums">
                Bonus Contrats (Saison) • {formatNumber(currentRun.contractPoints)} Pts
              </span>
              <div className="h-[2px] flex-1 bg-[#e07458]/50 rounded-full" />
            </div>

            {activeUpgrades.map((id) => {
              const cfg = CONTRACT_UPGRADES[id];
              const level = currentRun.contractUpgradeLevels[id];
              const cost = cfg.pointCosts[level];
              const affordable = currentRun.contractPoints >= cost;
              const stat = getContractUpgradeTransition(id, level, cfg.maxLevel);

              return (
                <div
                  key={id}
                  className={`rounded-lg border-2 p-1 flex items-center gap-1.5 transition ${
                    poppedId === id ? 'animate-buy-pop' : ''
                  } ${
                    affordable
                      ? 'bg-[#823221]/95 border-[#ff9b82] shadow-sm'
                      : 'bg-[#4f231a]/92 border-[#260e09]'
                  }`}
                >
                  <div className="flex-1 min-w-0 bg-[#140c0a]/92 border border-black/60 rounded px-2 py-1 space-y-1">
                    <div className="flex items-center justify-between gap-1.5 leading-none">
                      <div className="text-[11px] font-extrabold text-[#fff4eb] truncate">
                        <span>{cfg.name}</span>
                        <span className="text-[#a3837a] mx-1">-</span>
                        <span className="tabular-nums text-[#e3c8c1]">{stat.cur}</span>
                        {stat.next && (
                          <>
                            <span className="text-[#ff9b82] mx-1">&gt;</span>
                            <span className="tabular-nums text-[#ffd2c7]">{stat.next}</span>
                          </>
                        )}
                      </div>
                      <span className="shrink-0 text-[9px] font-bold tabular-nums text-[#a88a82]">
                        {level}/{cfg.maxLevel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                      <span
                        className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                          affordable ? 'text-[#ffd8cc]' : 'text-[#c98b84]'
                        }`}
                      >
                        <Award className="w-3 h-3 text-[#ff9b82] shrink-0" />
                        {formatNumber(currentRun.contractPoints)}/{formatNumber(cost)} Pts
                      </span>
                      <span className="text-[9px] font-semibold text-[#c4a79f] truncate">
                        {stat.tag}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => handleBuyUpgrade(id)}
                    className={`w-[64px] h-[42px] shrink-0 rounded-md border-2 border-b-[3px] text-[11px] font-black transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                      affordable
                        ? 'bg-gradient-to-b from-[#e06546] to-[#b03c20] border-[#4d1508] text-white hover:brightness-110'
                        : 'bg-[#4f2723] border-[#26110e] text-[#b38984] cursor-not-allowed'
                    }`}
                  >
                    Acheter
                  </button>
                </div>
              );
            })}

            {maxedUpgrades.map((id) => {
              const cfg = CONTRACT_UPGRADES[id];
              const stat = getContractUpgradeTransition(id, cfg.maxLevel, cfg.maxLevel);
              return (
                <div
                  key={id}
                  className="rounded-lg border-2 border-[#3b1c15] bg-[#361812]/80 px-1.5 py-1 opacity-85"
                >
                  <div className="bg-[#140c0a]/80 rounded px-2 py-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#f0cfc7] truncate">
                      {cfg.name} - {stat.cur}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#8bd45b] shrink-0">
                      <Check className="w-3 h-3" />
                      MAX
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: DIRECT SELL (Slim single-line strips + boosted market rates) */}
        {subTab === 'sell' && (
          <div className="space-y-1.5">
            {/* Compact Boosted Rates Banner */}
            <div className="bg-[#422314]/95 border-2 border-[#d98c24] rounded-lg px-2 py-1.5 flex items-center justify-between gap-2 text-[10px] font-bold text-[#ffeacc]">
              <div className="flex items-center gap-2 min-w-0 truncate">
                <TrendingUp className="w-3.5 h-3.5 text-[#ffd24d] shrink-0" />
                <span className="truncate">
                  {boostedCropMeta.name.split(' ')[0]}{' '}
                  <strong className="text-[#ffe066]">×{market.boostedCropMult.toFixed(1)}</strong>
                  {' • '}
                  {boostedGoodMeta.name.split(' ')[0]}{' '}
                  <strong className="text-[#ffe066]">×{market.boostedGoodMult.toFixed(1)}</strong>
                </span>
              </div>
              <span className="shrink-0 tabular-nums bg-black/35 px-1.5 py-0.5 rounded text-[#f2cfa0]">
                {formatDuration(market.refreshTimer)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setSellMode('crops')}
                className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
                  sellMode === 'crops'
                    ? 'bg-[#b84c2b] border-[#ffae99] text-white'
                    : 'bg-[#2b1812]/90 border-[#573226] text-[#d4b6ad]'
                }`}
              >
                Cultures
              </button>
              <button
                type="button"
                onClick={() => setSellMode('goods')}
                className={`min-h-[28px] rounded-md border text-[10px] font-extrabold transition ${
                  sellMode === 'goods'
                    ? 'bg-[#b84c2b] border-[#ffae99] text-white'
                    : 'bg-[#2b1812]/90 border-[#573226] text-[#d4b6ad]'
                }`}
              >
                Produits Moulin
              </button>
            </div>

            {(sellMode === 'crops' ? visibleCrops : visibleGoods).map((id) => {
              const meta = getResourceMeta(id);
              const count = getResourceAmount(currentRun, id);
              const pricing = getEffectiveSellPrice(state, id);
              return (
                <div
                  key={id}
                  className={`rounded-lg border-2 p-1 flex items-center gap-1.5 ${
                    pricing.isBoosted
                      ? 'bg-[#6e4614]/95 border-[#ffd24d]'
                      : 'bg-[#47251b]/92 border-[#24100b]'
                  }`}
                >
                  <div className="flex-1 min-w-0 bg-[#140c0a]/92 border border-black/60 rounded px-2 py-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5 leading-none">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#fff4eb] truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="truncate">{meta.name}</span>
                        {pricing.isBoosted && (
                          <span className="text-[9px] font-black bg-[#ffd24d] text-[#2b1703] px-1 rounded">
                            ×{pricing.multiplier.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[11px] font-black tabular-nums text-[#ffe6b3]">
                        {formatNumber(count)}
                      </span>
                    </div>

                    <div className="text-[10px] font-bold text-[#b89a8f] tabular-nums leading-none">
                      {formatNumber(pricing.price)} or/u • total {formatNumber(count * pricing.price)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onSellResource(id, 0.5)}
                      className="h-[38px] px-2 rounded-md border-2 border-b-[3px] border-[#6b460c] bg-[#f4c84b] text-[#2b1a0c] text-[10px] font-black disabled:opacity-35 active:scale-95 transition"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onSellResource(id, 1)}
                      className="h-[38px] px-2.5 rounded-md border-2 border-b-[3px] border-[#593308] bg-[#e09f3e] text-[#2b1a0c] text-[10px] font-black disabled:opacity-35 active:scale-95 transition"
                    >
                      Tout
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom sticky controls on Contrats tab: Auto-Deliver + Tout livrer */}
      {subTab === 'contracts' && (
        <div className="sticky bottom-0 pt-1 flex items-center justify-between gap-2 pointer-events-none">
          {hasAutoDeliver ? (
            <button
              type="button"
              onClick={onToggleAutoContract}
              className={`pointer-events-auto h-9 px-3 rounded-lg border-2 border-b-[4px] text-[11px] font-black inline-flex items-center gap-1.5 shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
                currentRun.autoContractEnabled
                  ? 'bg-gradient-to-b from-[#5eb53d] to-[#3f8225] border-[#1c3d10] text-white'
                  : 'bg-[#362b23]/95 border-[#1a1410] text-[#b8a99a]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Auto : {currentRun.autoContractEnabled ? 'ON' : 'OFF'}</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            disabled={readyCount === 0}
            onClick={handleDeliverAll}
            className={`pointer-events-auto h-9 px-3.5 rounded-lg border-2 border-b-[4px] text-xs font-black tracking-tight shadow-lg transition active:translate-y-0.5 active:border-b-2 active:scale-95 ${
              readyCount > 0
                ? 'bg-gradient-to-b from-[#66b842] to-[#458529] border-[#1f3d11] text-white hover:brightness-110'
                : 'bg-[#3d2621]/90 border-[#1f120f] text-[#99827b] cursor-not-allowed'
            }`}
          >
            Tout livrer{readyCount > 0 ? ` (${readyCount})` : ''}
          </button>
        </div>
      )}
    </div>
  );
}
