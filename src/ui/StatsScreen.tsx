import { BarChart3, Droplets, Flame, Sparkles, Swords, Trophy } from 'lucide-react';
import { BEE_MAX_LEVEL, BOSS_ORDER, PLOT_COUNT } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getBaseHarvestYield,
  getBaseHarvestYieldAtLevel,
  getBeeActionInterval,
  getBeeDamagePctAtLevel,
  getBladeTemperBonusPct,
  getComboStepBonusPctAtLevel,
  getCritChance,
  getCritMultiplier,
  getEstimatedBossDps,
  getGiantChance,
  getGiantChanceAtLevel,
  getMaxPearlCharges,
  getMillSpeedMultiplier,
  getOrchardHarvestBonusPct,
  getPrestigeDamageBonusPct,
  getPrestigeGiantChanceAtLevel,
  getPrestigeSplashRatioAtLevel,
  getPrestigeWaterBonusPct,
  getPrestigeXpBonusPct,
  getScytheDamage,
  getScytheDamageAtLevel,
  getShopDamageBonusPct,
  getShopWaterBonusPct,
  getUnlockedPlotCount,
  getWaterPowerBonusPct,
  getWaterSplashRatio,
  getWaterSplashRatioAtLevel,
  getWaterSurge,
  isHiveUnlocked,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeUnlocked,
  isShopUnlocked,
} from '../engine/simulation';
import type { GameState } from '../engine/types';

interface StatsScreenProps {
  state: GameState;
}

function fmtDec(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

function fmtPct(frac: number, digits = 1): string {
  const pct = Number((frac * 100).toFixed(digits));
  return `${fmtDec(pct)} %`;
}

function StatRow({
  label,
  value,
  detail,
  accent = 'text-[var(--ui-text-main)]',
}: {
  label: string;
  value: string;
  detail?: string;
  accent?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-1 border-b border-[#24160d]/15 last:border-b-0">
      <div className="min-w-0">
        <div className="text-[11px] font-extrabold text-[var(--ui-text-main)] leading-tight">
          {label}
        </div>
        {detail && (
          <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
            {detail}
          </div>
        )}
      </div>
      <div className={`text-xs font-black tabular-nums shrink-0 ${accent}`}>{value}</div>
    </div>
  );
}

export function StatsScreen({ state }: StatsScreenProps) {
  const shopOpen = isShopUnlocked(state);
  const prestigeOpen = isPrestigeUnlocked(state);
  const hiveOpen = isHiveUnlocked(state);
  const millOpen = isMillUnlocked(state);
  const marketOpen = isMarketUnlocked(state);

  const scytheBase = getScytheDamageAtLevel(state.upgrades.scythe_damage);
  const scytheTotal = getScytheDamage(state);
  const bossDps = getEstimatedBossDps(state);
  const prestigeDmgPct = getPrestigeDamageBonusPct(state.prestigeUpgrades.prestige_damage);
  const shopDmgPct = getShopDamageBonusPct(state.shopUpgrades.shop_damage);
  const bladePct = getBladeTemperBonusPct(state.upgrades.blade_temper);

  const critChance = getCritChance(state);
  const critMult = getCritMultiplier(state);

  const waterBenchPct = getWaterPowerBonusPct(state.upgrades.water_power);
  const waterPrestigePct = getPrestigeWaterBonusPct(state.prestigeUpgrades.prestige_water);
  const waterShopPct = getShopWaterBonusPct(state.shopUpgrades.shop_water);
  const splashTotal = getWaterSplashRatio(state);
  const splashBench = getWaterSplashRatioAtLevel(state.upgrades.water_splash);
  const splashPrestige = getPrestigeSplashRatioAtLevel(state.prestigeUpgrades.prestige_splash);

  const yieldTotal = getBaseHarvestYield(state);
  const yieldBenchPct = Math.round((getBaseHarvestYieldAtLevel(state.upgrades.harvest_yield) - 1) * 100);
  const orchardPct = getOrchardHarvestBonusPct(state.upgrades.orchard_harvest);

  const giantTotal = getGiantChance(state);
  const giantBench = getGiantChanceAtLevel(state.upgrades.giant_chance);
  const giantPrestige = getPrestigeGiantChanceAtLevel(state.prestigeUpgrades.prestige_giant);

  const xpBonusPct = getPrestigeXpBonusPct(state.prestigeUpgrades.prestige_xp);
  const comboStepPct = getComboStepBonusPctAtLevel(state.prestigeUpgrades.prestige_combo);
  const plotsUnlocked = getUnlockedPlotCount(state);

  const beeInterval = getBeeActionInterval(state);
  const beeDmgPct = getBeeDamagePctAtLevel(state.bees.reaper.level);
  const millSpeed = getMillSpeedMultiplier(state);

  const dmgParts = [`Base ${fmtDec(scytheBase)}`];
  if (prestigeOpen) dmgParts.push(`Prestige +${prestigeDmgPct} %`);
  if (shopOpen) dmgParts.push(`Rosée +${shopDmgPct} %`);
  if (marketOpen && bladePct > 0) dmgParts.push(`Lame Dorée +${bladePct} %`);

  const waterParts = [`Établi +${waterBenchPct} %`];
  if (prestigeOpen) waterParts.push(`Prestige +${waterPrestigePct} %`);
  if (shopOpen) waterParts.push(`Rosée +${waterShopPct} %`);

  const yieldParts = [`Établi +${yieldBenchPct} %`];
  if (marketOpen && orchardPct > 0) yieldParts.push(`Verger +${orchardPct} %`);

  const giantParts = [`Établi ${fmtPct(giantBench, 2)}`];
  if (prestigeOpen) giantParts.push(`Prestige ${fmtPct(giantPrestige, 0)}`);

  const splashParts = [`Établi ${fmtPct(splashBench, 0)}`];
  if (splashPrestige > 0) splashParts.push(`Prestige ${fmtPct(splashPrestige, 0)}`);

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      {/* Combat & Critique */}
      <section className="ui-card p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#7a3508] pb-0.5">
          <Swords className="w-3.5 h-3.5" />
          <span>Fauchage &amp; Combat</span>
        </div>
        <StatRow
          label="Dégâts de Faux"
          value={fmtDec(scytheTotal)}
          detail={dmgParts.join(' · ')}
          accent="text-[#7a3c06]"
        />
        <StatRow
          label="DPS estimé (Boss)"
          value={`${fmtDec(bossDps)} /s`}
          detail="Cadence soutenue + critiques inclus"
        />
        {millOpen && (
          <>
            <StatRow
              label="Chance de Coup Critique"
              value={fmtPct(critChance, 1)}
              detail="Max 25 % (Moulin — Farine)"
              accent="text-[#8a3a08]"
            />
            <StatRow
              label="Puissance Critique"
              value={`×${fmtDec(critMult)}`}
              detail="Max ×3,5 (Moulin — Pain)"
              accent="text-[#8a3a08]"
            />
          </>
        )}
      </section>

      {/* Arrosage */}
      <section className="ui-card p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#0e5a75] pb-0.5">
          <Droplets className="w-3.5 h-3.5" />
          <span>Arrosage &amp; Pousse</span>
        </div>
        <StatRow
          label="Puissance d’arrosage"
          value={`${fmtDec(Number(getWaterSurge(state).toFixed(2)))} s/tap`}
          detail={waterParts.join(' · ')}
          accent="text-[#0e5a75]"
        />
        <StatRow
          label="Éclaboussure d’eau"
          value={fmtPct(splashTotal, 0)}
          detail={splashParts.join(' · ')}
          accent="text-[#0e5a75]"
        />
      </section>

      {/* Récolte & Progression */}
      <section className="ui-card p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#1f6118] pb-0.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Récolte &amp; Progression</span>
        </div>
        <StatRow
          label="Quantité récoltée"
          value={`×${fmtDec(Number(yieldTotal.toFixed(2)))}`}
          detail={yieldParts.join(' · ')}
          accent="text-[var(--ui-text-gain)]"
        />
        <StatRow
          label="Chance de Culture Géante"
          value={fmtPct(giantTotal, 2)}
          detail={`${giantParts.join(' · ')} (×5 récolte, ×4 XP)`}
          accent="text-[#7a3c06]"
        />
        {prestigeOpen && (
          <>
            <StatRow
              label="Bonus d’XP de run"
              value={`+${xpBonusPct} %`}
              detail="Sanctuaire d’Ambre"
              accent="text-[#52268f]"
            />
            <StatRow
              label="Combo de Récolte"
              value={comboStepPct > 0 ? `+${comboStepPct} % / palier` : 'Inactif'}
              detail={`Meilleur combo : ×${state.bestCombo}`}
              accent="text-[#8a3a08]"
            />
          </>
        )}
        <StatRow
          label="Cases débloquées"
          value={`${plotsUnlocked} / ${PLOT_COUNT}`}
        />
      </section>

      {/* Systèmes débloqués */}
      {(shopOpen || hiveOpen || millOpen) && (
        <section className="ui-card p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#7a3c06] pb-0.5">
            <Flame className="w-3.5 h-3.5" />
            <span>Compagnons &amp; Ateliers</span>
          </div>
          {shopOpen && (
            <StatRow
              label="Réserve de Rosée"
              value={`×${getMaxPearlCharges(state)}`}
              detail={`Total récolté : ${formatNumber(state.totalPearls)} Perles`}
              accent="text-[#0e5a75]"
            />
          )}
          {hiveOpen && (
            <StatRow
              label="Abeille Faucheuse"
              value={`Niv. ${state.bees.reaper.level}/${BEE_MAX_LEVEL}`}
              detail={`Dégâts ${beeDmgPct} % · Cadence ${
                beeInterval !== null ? `${fmtDec(beeInterval)} s` : 'Repos'
              }`}
              accent="text-[#7a3c06]"
            />
          )}
          {millOpen && (
            <StatRow
              label="Vitesse du Moulin"
              value={`×${fmtDec(millSpeed)}`}
              detail={`Total : ${formatNumber(state.totalMillGoods.flour)} Farines · ${formatNumber(
                state.totalMillGoods.bread,
              )} Pains`}
              accent="text-[#7a3c06]"
            />
          )}
        </section>
      )}

      {/* Records */}
      <section className="ui-card p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#52268f] pb-0.5">
          <Trophy className="w-3.5 h-3.5" />
          <span>Bilan de la ferme</span>
        </div>
        <StatRow
          label="Boss vaincus"
          value={`${state.defeatedBosses.length} / ${BOSS_ORDER.length}`}
        />
        <StatRow label="Vague maximale (cette run)" value={`V.${state.maxWaveUnlocked}`} />
        <StatRow label="Prestiges effectués" value={formatNumber(state.prestigeCount)} />
        <StatRow label="Récoltes totales" value={formatNumber(state.totalReaped)} />
        <StatRow
          label="Production cumulée"
          value={`${formatNumber(state.totalCrops.wheat)} Blé`}
          detail={
            state.totalCrops.apple > 0
              ? `${formatNumber(state.totalCrops.apple)} Pommes`
              : undefined
          }
        />
      </section>

      <div className="flex items-center justify-center gap-1.5 text-[9.5px] font-bold text-[var(--ui-text-sub)] opacity-75">
        <BarChart3 className="w-3 h-3" />
        <span>Toutes les valeurs reflètent tes bonus actifs en temps réel.</span>
      </div>
    </div>
  );
}
