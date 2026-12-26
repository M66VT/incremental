import { ArrowRight, Crown, Shield } from 'lucide-react';
import { OBELISK_TIERS } from '../../engine/config';
import { formatDecimal } from '../../engine/format';
import {
  getNextObeliskTier,
  getObeliskBeeDps,
  getObeliskBonuses,
  getObeliskEstimatedTotalDamage,
  getScythePower,
  isObeliskChallengeReady,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import type { MenuScreenId } from '../MenuOverlay';
import { ObeliskBossPreview } from './obelisk/ObeliskBossPreview';
import { ObeliskFightArena } from './obelisk/ObeliskFightArena';
import { ObeliskRoadmap } from './obelisk/ObeliskRoadmap';

interface ObeliskScreenProps {
  state: GameState;
  onStartFight: () => void;
  onAttack: () => { dealt: number; crit: boolean; astral: boolean; defeated: boolean } | null;
  onCancelFight: () => void;
  onJumpToScreen: (screen: MenuScreenId) => void;
}

const UNLOCK_TARGET_SCREEN: Partial<Record<number, { screen: MenuScreenId; label: string }>> = {
  1: { screen: 'mill', label: 'Ouvrir le Moulin' },
  2: { screen: 'market', label: 'Ouvrir le Marché' },
  3: { screen: 'amber', label: 'Boutique d’Ambre' },
  4: { screen: 'fairs', label: 'Voir les Foires' },
  5: { screen: 'prestige', label: 'Ascension & Almanach' },
  7: { screen: 'herbarium', label: 'Ouvrir l’Herbier' },
};

export function ObeliskScreen({
  state,
  onStartFight,
  onAttack,
  onCancelFight,
  onJumpToScreen,
}: ObeliskScreenProps) {
  const { allRun, currentRun } = state;
  const reduced = state.settings.reducedMotion;
  const sound = state.settings.soundEnabled;
  const fight = currentRun.obeliskFight;
  const isFighting = fight !== null && fight.lastResult === 'none';

  const nextBoss = getNextObeliskTier(allRun);
  const activeTierCfg = isFighting ? OBELISK_TIERS[fight.tier - 1] : nextBoss;
  const bonuses = getObeliskBonuses(allRun);
  const scythePower = getScythePower(state);
  const beeDps = getObeliskBeeDps(state);
  const estDamage = getObeliskEstimatedTotalDamage(state);
  const readyToWin = isObeliskChallengeReady(state);

  const defeatedTierBanner =
    fight && fight.lastResult === 'victory' ? OBELISK_TIERS[fight.tier - 1] : null;
  const unlockedTarget = defeatedTierBanner
    ? UNLOCK_TARGET_SCREEN[defeatedTierBanner.level]
    : undefined;

  return (
    <div className="space-y-2.5 pb-3">
      {/* Global Obelisk Progress & Active Permanent Bonuses */}
      <div className="bg-[#1b1921]/95 border-2 border-[#6e647d] rounded-xl px-2.5 py-2 text-[#f2eef7] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#ffe066]">
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              Obélisques : {allRun.obeliskLevel} / {OBELISK_TIERS.length}
            </span>
          </div>
          <span className="text-[10px] font-black tabular-nums bg-white/10 border border-white/15 rounded-md px-2 py-0.5 text-[#d7ccff]">
            Faux ×{formatDecimal(bonuses.powerMultiplier)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-bold">
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Dégâts / coup</span>
            <span className="text-[#ffe066] font-black tabular-nums">
              {formatDecimal(scythePower)}
            </span>
          </div>
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Bonus Récolte</span>
            <span className="text-[#a8f08f] font-black tabular-nums">
              +{Math.round(bonuses.yieldBonus * 100)}%
            </span>
          </div>
          <div className="bg-black/30 rounded-md py-1 px-1">
            <span className="text-[#aba3ba] block text-[9px]">Bonus Pousse</span>
            <span className="text-[#8ef0ff] font-black tabular-nums">
              +{Math.round(bonuses.growthBonus * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Victory / Defeat Result Banner */}
      {defeatedTierBanner && (
        <section className="bg-gradient-to-r from-[#264a1f] to-[#1d3b32] border-2 border-[#7be362] rounded-xl p-2.5 text-[#ecffe6] space-y-2 shadow-md">
          <div className="flex items-start gap-2">
            <Crown className="w-5 h-5 text-[#ffe066] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-[#ffe066]">
                ★ Boss #{defeatedTierBanner.level} vaincu : {defeatedTierBanner.name} !
              </div>
              <div className="text-[11px] font-bold text-[#d4f7c8] mt-0.5">
                {defeatedTierBanner.unlockDetails}
              </div>
            </div>
          </div>
          {unlockedTarget && (
            <button
              type="button"
              onClick={() => onJumpToScreen(unlockedTarget.screen)}
              className="w-full min-h-[36px] rounded-lg border-2 border-[#1f3d11] bg-gradient-to-b from-[#66bd44] to-[#428527] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
            >
              <span>{unlockedTarget.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </section>
      )}

      {fight && fight.lastResult === 'defeat' && (
        <section className="bg-[#3d1c19]/95 border-2 border-[#d95b4e] rounded-xl px-2.5 py-2 text-[#ffe5e2] flex items-center justify-between gap-2">
          <div className="text-[11px] font-bold leading-snug">
            Temps écoulé ! Il restait{' '}
            <strong className="text-[#ffd24d] tabular-nums">
              {Math.max(1, Math.round((fight.hp / fight.maxHp) * 100))}% PV
            </strong>
            . Renforce ta Faux à l’Établi et retente !
          </div>
          <button
            type="button"
            onClick={() => onJumpToScreen('bench')}
            className="shrink-0 h-7 px-2 rounded-md bg-[#66b842] text-white text-[10px] font-black active:scale-95 transition"
          >
            Établi
          </button>
        </section>
      )}

      {/* Main Boss Arena Card */}
      {activeTierCfg ? (
        <section
          style={{ borderColor: activeTierCfg.accentColor }}
          className="bg-[#18151c]/95 border-2 rounded-2xl p-3 text-[#f7f2e8] space-y-2.5 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#b8b0c7]">
                Boss #{activeTierCfg.level} • {activeTierCfg.subtitle}
              </div>
              <h3 className="text-base font-black leading-tight text-[#fff6dc]">
                {activeTierCfg.name}
              </h3>
            </div>
            <span
              style={{ borderColor: activeTierCfg.accentColor, color: activeTierCfg.accentColor }}
              className="shrink-0 text-[10px] font-black bg-black/40 border rounded-lg px-2 py-0.5"
            >
              Débloque : {activeTierCfg.unlockShort}
            </span>
          </div>

          {isFighting ? (
            <ObeliskFightArena
              tierCfg={activeTierCfg}
              fight={fight}
              beeDps={beeDps}
              reduced={reduced}
              sound={sound}
              onAttack={onAttack}
              onCancelFight={onCancelFight}
            />
          ) : (
            <ObeliskBossPreview
              tierCfg={activeTierCfg}
              estDamage={estDamage}
              readyToWin={readyToWin}
              sound={sound}
              onStartFight={onStartFight}
            />
          )}
        </section>
      ) : (
        <section className="bg-gradient-to-r from-[#2c4a26] to-[#3f2c66] border-2 border-[#ffe066] rounded-2xl p-3.5 text-center text-[#fff8e0] space-y-1">
          <Crown className="w-7 h-7 text-[#ffe066] mx-auto" />
          <div className="text-sm font-black">Tous les Obélisques vaincus !</div>
          <div className="text-[11px] font-semibold opacity-90">
            Palier Tech X accompli — Faux ×1 100 &amp; Graines d’Ascension ×2 à vie.
          </div>
        </section>
      )}

      <ObeliskRoadmap obeliskLevel={allRun.obeliskLevel} />
    </div>
  );
}
