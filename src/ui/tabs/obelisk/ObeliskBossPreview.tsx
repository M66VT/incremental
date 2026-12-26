import { Sparkles, Swords } from 'lucide-react';
import { sfx } from '../../../audio/sfx';
import { OBELISK_ATTACK_COOLDOWN, type ObeliskTierConfig } from '../../../engine/config';
import { formatDecimal, formatNumber } from '../../../engine/format';

interface ObeliskBossPreviewProps {
  tierCfg: ObeliskTierConfig;
  estDamage: number;
  readyToWin: boolean;
  sound: boolean;
  onStartFight: () => void;
}

export function ObeliskBossPreview({
  tierCfg,
  estDamage,
  readyToWin,
  sound,
  onStartFight,
}: ObeliskBossPreviewProps) {
  return (
    <div className="space-y-2.5">
      <p className="text-[11px] font-semibold text-[#ded6eb] leading-snug">
        {tierCfg.unlockDetails}
      </p>

      <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-black/35 border border-white/10 rounded-xl p-2">
        <div>
          <span className="text-[9px] uppercase font-bold text-[#a39bb3] block">PV du Boss</span>
          <strong className="text-[#ff9c8a] tabular-nums">{formatNumber(tierCfg.hp)} PV</strong>
          <span className="text-[10px] text-[#b8b0c7] ml-1">({tierCfg.timeLimitSeconds}s)</span>
        </div>
        <div>
          <span className="text-[9px] uppercase font-bold text-[#a39bb3] block">
            Puissance estimée
          </span>
          <strong className={`tabular-nums ${readyToWin ? 'text-[#8ff578]' : 'text-[#ffd24d]'}`}>
            ~{formatNumber(estDamage)} dmg
          </strong>
          <span className="text-[10px] text-[#b8b0c7] ml-1">
            ({Math.round(1 / OBELISK_ATTACK_COOLDOWN)}/s)
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] font-extrabold px-1">
        <span className="text-[#c7bfd4]">
          Récompense :{' '}
          <strong className="text-[#ffe066]">
            Faux ×{formatDecimal(tierCfg.powerMultiplier)}
          </strong>{' '}
          • Récolte +{Math.round(tierCfg.yieldBonus * 100)}%
        </span>
        {readyToWin && (
          <span className="inline-flex items-center gap-0.5 text-[#8ff578]">
            <Sparkles className="w-3 h-3" />
            Prêt !
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          sfx.uiClick(sound);
          onStartFight();
        }}
        className={`w-full min-h-[44px] rounded-xl border-2 border-b-4 text-sm font-black inline-flex items-center justify-center gap-2 transition active:translate-y-0.5 active:border-b-2 active:scale-[0.98] ${
          readyToWin
            ? 'bg-gradient-to-b from-[#66bd44] to-[#418225] border-[#1d3d10] text-white shadow-md'
            : 'bg-gradient-to-b from-[#d96b36] to-[#a8421b] border-[#4d1a08] text-[#fff6eb]'
        }`}
      >
        <Swords className="w-4 h-4" />
        <span>Défier {tierCfg.name}</span>
      </button>
    </div>
  );
}
