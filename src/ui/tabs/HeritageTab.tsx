import { Crown, Lock, Sparkles, TreeDeciduous } from 'lucide-react';
import { COMPANION_ORDER, COMPANIONS } from '../../engine/config';
import { formatNumber } from '../../engine/format';
import {
  getAncestralSeedPreview,
  getCompanionXpRequired,
  getCritChance,
  getGiantChance,
  getGoldenChance,
  getOfflineConfig,
  getScythePower,
  isCompanionUnlocked,
  isFairCompleted,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';

interface HeritageTabProps {
  state: GameState;
  onTriggerPrestige: () => void;
  onOpenAlmanac: () => void;
}

export function HeritageTab({
  state,
  onTriggerPrestige,
  onOpenAlmanac,
}: HeritageTabProps) {
  const { allRun } = state;
  const prestigeUnlocked = isFairCompleted(allRun, 'fair_grand_harvest');
  const seedPreview = getAncestralSeedPreview(state);
  const offlineCfg = getOfflineConfig(allRun);
  const goldenPct = Math.round(getGoldenChance(state) * 100);
  const giantPct = Math.round(getGiantChance(state) * 100);
  const critPct = Math.round(getCritChance(state) * 100);
  const scythePower = getScythePower(state);

  const treeStageLabel =
    allRun.year >= 3
      ? 'Arbre-Lanterne céleste (Acte III)'
      : allRun.year >= 2
        ? 'Arbre d’automne doré (Acte II)'
        : 'Pommier du terroir (Acte I)';

  return (
    <div className="space-y-3 pb-4">
      {/* 1. New Year Prestige Card */}
      <section className="bg-[#f7edd9] border-2 border-[#9e74b8] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-black text-[#472959]">
            <Sparkles className="w-4 h-4 text-[#8c52b3]" />
            <span>Nouvelle Année (An {allRun.year})</span>
          </div>
          <span className="text-xs font-black tabular-nums bg-[#ead9f5] border border-[#b78bd4] text-[#472959] rounded-lg px-2 py-0.5">
            {formatNumber(allRun.ancestralSeeds)} Graines
          </span>
        </div>

        <p className="text-xs text-[#593d6b] leading-snug">
          Recommence la ferme au Printemps pour récolter des <strong>Graines Ancestrales</strong> et
          débloquer les <strong>Grosses Cultures (×3)</strong> dès l’Année 2. Tes{' '}
          <strong>Foires</strong>, ton <strong>Almanach</strong>, ton <strong>Herbier</strong> et tes{' '}
          <strong>Compagnons</strong> restent acquis pour toujours.
        </p>

        {prestigeUnlocked ? (
          <button
            type="button"
            disabled={seedPreview <= 0}
            onClick={onTriggerPrestige}
            className="w-full min-h-[46px] rounded-xl border-2 border-[#4d2866] bg-[#7e4da6] text-white text-xs font-black shadow-sm hover:bg-[#8e5ab8] active:scale-[0.98] transition"
          >
            Passer à l’Année {allRun.year + 1} (+{formatNumber(seedPreview)} Graines Ancestrales)
          </button>
        ) : (
          <div className="flex items-center gap-2 bg-[#ebe1cf] border border-[#cbb794] rounded-xl px-3 py-2.5 text-xs font-bold text-[#6e5034]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Valide la Grande Foire des Moissons (Palier 3) pour ouvrir la Nouvelle Année.</span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenAlmanac}
          className="w-full min-h-[40px] rounded-xl border-2 border-[#9e74b8] bg-[#fcf5e6] text-[#472959] text-xs font-extrabold active:scale-[0.98] transition"
        >
          Ouvrir l’Almanach Ancestral
        </button>
      </section>

      {/* 2. Persistent Companions (Pets à la Obelisk Miner) */}
      <section className="space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5034]">
          Compagnons permanents
        </div>
        {COMPANION_ORDER.map((id) => {
          const cfg = COMPANIONS[id];
          const unlocked = isCompanionUnlocked(allRun, id);
          const comp = allRun.companions[id];
          const req = getCompanionXpRequired(comp.level);
          const pct = Math.min(1, comp.xp / req);

          if (!unlocked) {
            return (
              <div
                key={id}
                className="bg-[#e6d7bd] border-2 border-[#cbb794] rounded-xl p-2.5 flex items-center gap-2 text-xs text-[#7a6349]"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <div>
                  <span className="font-extrabold">{cfg.name}</span> — {cfg.unlockHint}
                </div>
              </div>
            );
          }

          return (
            <div
              key={id}
              className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3a2618]">
                  <Crown className="w-4 h-4 text-[#d99626]" />
                  <span>{cfg.name}</span>
                </div>
                <span className="text-xs font-black text-[#5c9442] tabular-nums">
                  Niv. {comp.level}
                </span>
              </div>
              <div className="text-[11px] font-bold text-[#4e341e]">{cfg.bonusPerLevelLabel}</div>
              <div className="h-1.5 bg-[#e5d4b3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d99626] transition-all"
                  style={{ width: `${Math.round(pct * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-[#7d6245] tabular-nums">
                XP : {formatNumber(comp.xp)} / {formatNumber(req)}
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. Mother Tree & Live Combat/Farm Stats */}
      <section className="bg-[#fcf5e6] border-2 border-[#cbb187] rounded-xl p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#3a2618]">
          <TreeDeciduous className="w-4 h-4 text-[#5c9442]" />
          <span>Arbre-Mère • {treeStageLabel}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Puissance Faux / Crit</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {scythePower} PV • {critPct} %
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Dorées / Grosses ×3</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {goldenPct}% / {giantPct}%
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Rendement hors-ligne</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {Math.round(offlineCfg.efficiency * 100)} % ({offlineCfg.maxSeconds / 3600}h)
            </div>
          </div>
          <div className="bg-[#f2e6cf] rounded-lg px-2.5 py-1.5">
            <div className="text-[10px] font-bold text-[#7d6245]">Papillons / Crits</div>
            <div className="font-black text-[#3a2618] tabular-nums">
              {formatNumber(allRun.totalButterfliesCaught)} / {formatNumber(allRun.totalLifetimeCrits)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
