import { Gem, Sparkles, Zap } from 'lucide-react';
import { haptics } from '../../audio/haptics';
import { AMBER_ORDER, AMBER_UPGRADES, CRYSTALLIZATION_UNLOCK_WAVE } from '../../engine/config';
import { formatDuration, formatNumber } from '../../engine/format';
import {
  getAmberDropChance,
  getToolRechargeSeconds,
  getWindGiftAmberReward,
  getWindGiftMaxCharges,
  getWindGiftRechargeSeconds,
  isAmberShakeUnlocked,
  isCrystallizationUnlocked,
} from '../../engine/simulation';
import type { AmberUpgradeId, GameState } from '../../engine/types';
import { InfoTip } from '../InfoTip';
import { MaxedUpgradeStrip, UpgradeStrip } from '../shared/UpgradeStrip';
import { useBuyPop } from '../shared/useBuyPop';

interface AmberShopScreenProps {
  state: GameState;
  onBuyAmberUpgrade: (id: AmberUpgradeId) => void;
  onUseAmberShake: () => void;
}

function getAmberTransition(
  id: AmberUpgradeId,
  lvl: number,
  max: number,
): { cur: string; next: string | null; tag: string } {
  const isMax = lvl >= max;
  switch (id) {
    case 'sap_flow':
      return {
        cur: `-${Math.round((1 - Math.pow(0.95, lvl)) * 100)}%`,
        next: isMax ? null : `-${Math.round((1 - Math.pow(0.95, lvl + 1)) * 100)}%`,
        tag: 'Délai Don du Vent',
      };
    case 'sap_vessel':
      return { cur: `${3 + lvl} max`, next: isMax ? null : `${4 + lvl}`, tag: 'Stock Dons du Vent' };
    case 'crystallization':
      return {
        cur: `+${(lvl * 0.15).toFixed(2)}%`,
        next: isMax ? null : `+${((lvl + 1) * 0.15).toFixed(2)}%`,
        tag: 'Drop Ambre récolte',
      };
    case 'amber_shake_unlock':
      return {
        cur: lvl === 0 ? 'Verrouillé' : `Niv. ${lvl}`,
        next: isMax ? null : `Niv. ${lvl + 1}`,
        tag: 'Secousse Arbre-Mère',
      };
    case 'butterfly_nectar':
      return {
        cur: `${Math.min(100, 25 + lvl * 6)}%`,
        next: isMax ? null : `${Math.min(100, 25 + (lvl + 1) * 6)}%`,
        tag: 'Ambre sur Papillons',
      };
    case 'auto_wind_gift':
      return { cur: lvl > 0 ? 'Actif' : 'Inactif', next: isMax ? null : 'Actif', tag: 'Collecte auto Dons' };
    case 'golden_scythe_blessing':
      return {
        cur: `+${lvl * 6}% / +${lvl * 5}%`,
        next: isMax ? null : `+${(lvl + 1) * 6}% / +${(lvl + 1) * 5}%`,
        tag: 'Faux / Récolte',
      };
    case 'golden_dew':
      return { cur: `+${lvl}%`, next: isMax ? null : `+${lvl + 1}%`, tag: 'Dorées ×4 & Grosses ×3' };
    case 'wave_surge':
      return {
        cur: `+${(lvl * 1.5).toFixed(1)}%`,
        next: isMax ? null : `+${((lvl + 1) * 1.5).toFixed(1)}%`,
        tag: 'Saut vague & Graines',
      };
  }
}

export function AmberShopScreen({
  state,
  onBuyAmberUpgrade,
  onUseAmberShake,
}: AmberShopScreenProps) {
  const { allRun } = state;
  const reduced = state.settings.reducedMotion;
  const { poppedId, triggerPop } = useBuyPop(reduced);

  const triggerBuy = (id: AmberUpgradeId) => {
    onBuyAmberUpgrade(id);
    haptics.special(!reduced);
    triggerPop(id);
  };

  const giftTimer = getWindGiftRechargeSeconds(allRun);
  const giftMax = getWindGiftMaxCharges(allRun);
  const giftAmber = getWindGiftAmberReward(allRun);
  const crystUnlocked = isCrystallizationUnlocked(state);
  const crystNormalPct = (getAmberDropChance(state, false) * 100).toFixed(1);
  const crystSpecialPct = (getAmberDropChance(state, true) * 100).toFixed(1);
  const shakeUnlocked = isAmberShakeUnlocked(allRun);
  const shakeTool = allRun.tools.amber_shake;
  const shakeRecharge = getToolRechargeSeconds('amber_shake', allRun);

  const activeIds = AMBER_ORDER.filter(
    (id) => allRun.amberShopLevels[id] < AMBER_UPGRADES[id].maxLevel,
  );
  const maxedIds = AMBER_ORDER.filter(
    (id) => allRun.amberShopLevels[id] >= AMBER_UPGRADES[id].maxLevel,
  );

  return (
    <div className="space-y-1.5 pb-2">
      {/* Compact Amber Status Strip */}
      <section className="bg-[#4a2408]/95 border-2 border-[#d98c24] rounded-xl px-2.5 py-2 text-[#fff7e2] space-y-1.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black tabular-nums">
            <Gem className="w-4 h-4 text-[#ffd24d]" />
            <span>{formatNumber(allRun.solarAmber)} ✦</span>
            <span className="text-[10px] font-bold text-[#f2c885]">
              • Don +{giftAmber}✦/{formatDuration(giftTimer)} ({giftMax})
            </span>
          </div>
          <InfoTip
            tone="dark"
            title="Ambre Solaire ✦"
            tips={[
              'Monnaie permanente gagnée via Dons du Vent, Papillons dorés et Foires.',
              'Dès V.15 / Foire 1 : la Cristallisation en fait tomber sur tes récoltes.',
              'La Secousse ✦ se déclenche aussi en tapant l’Arbre-Mère sur la ferme.',
            ]}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#ffe6a8]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#ffd24d]" />
            Cristallisation :{' '}
            {crystUnlocked
              ? `${crystNormalPct}% • ${crystSpecialPct}%★`
              : `V.${CRYSTALLIZATION_UNLOCK_WAVE} / Foire 1`}
          </span>

          {shakeUnlocked && (
            <button
              type="button"
              disabled={shakeTool.charges <= 0}
              onClick={onUseAmberShake}
              className={`h-7 px-2.5 rounded-md border text-[10px] font-black inline-flex items-center gap-1 transition active:scale-95 ${
                shakeTool.charges > 0
                  ? 'bg-gradient-to-b from-[#f5b82e] to-[#d98416] border-[#fff0b3] text-[#2b1404]'
                  : 'bg-black/35 border-white/15 text-[#c7a87d] cursor-not-allowed'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>
                {shakeTool.charges > 0
                  ? `Secousse (${shakeTool.charges}/${shakeTool.maxCharges})`
                  : formatDuration(Math.max(0, shakeRecharge - shakeTool.rechargeProgress))}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Slim single-line Amber upgrades */}
      {activeIds.map((id) => {
        const cfg = AMBER_UPGRADES[id];
        const level = allRun.amberShopLevels[id];
        const cost = cfg.amberCosts[level];
        const affordable = allRun.solarAmber >= cost;
        const stat = getAmberTransition(id, level, cfg.maxLevel);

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
            costSlot={
              <span
                className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                  affordable ? 'text-[#ffe699]' : 'text-[#c98b84]'
                }`}
              >
                <Gem className="w-3 h-3 text-[#ffc947] shrink-0" />
                {formatNumber(allRun.solarAmber)}/{formatNumber(cost)} ✦
              </span>
            }
            onBuy={() => triggerBuy(id)}
          />
        );
      })}

      {maxedIds.map((id) => {
        const cfg = AMBER_UPGRADES[id];
        const stat = getAmberTransition(id, cfg.maxLevel, cfg.maxLevel);
        return (
          <MaxedUpgradeStrip key={id} tone="amber" name={cfg.name} cur={stat.cur} />
        );
      })}
    </div>
  );
}
