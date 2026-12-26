import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Coins,
  Compass,
  Flower2,
  Gem,
  Leaf,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Wheat,
  Wind,
} from 'lucide-react';
import { CALENDAR_SEASONS, CROPS, FAIRS, WEATHERS, getWaveStats } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getActiveCalendarSeason,
  getDewYieldBonus,
  getNextFair,
  getNextObeliskTier,
  getNextWaveMilestone,
  getPlayerXpRequired,
  getWeather,
  isMenuUnlockMet,
  isObeliskChallengeReady,
  isWaveMechanicUnlocked,
} from '../engine/simulation';
import type { GameState } from '../engine/types';

interface TopHudProps {
  state: GameState;
  onOpenSettings: () => void;
  onJumpToObelisk: () => void;
  onJumpToFair: () => void;
  onJumpToMilestones: () => void;
  onJumpToMarket: () => void;
  onJumpToAlmanac: () => void;
  onJumpToAmber: () => void;
  onJumpToSeasons: () => void;
}

function useBumpOnIncrease(value: number, disabled: boolean): boolean {
  const prevRef = useRef(value);
  const [bumping, setBumping] = useState(false);

  useEffect(() => {
    if (!disabled && value > prevRef.current) {
      setBumping(true);
      const id = window.setTimeout(() => setBumping(false), 250);
      prevRef.current = value;
      return () => window.clearTimeout(id);
    }
    prevRef.current = value;
  }, [value, disabled]);

  return bumping;
}

export function TopHud({
  state,
  onOpenSettings,
  onJumpToObelisk,
  onJumpToFair,
  onJumpToMilestones,
  onJumpToMarket,
  onJumpToAlmanac,
  onJumpToAmber,
  onJumpToSeasons,
}: TopHudProps) {
  const { currentRun, allRun } = state;
  const reduced = state.settings.reducedMotion;
  const activeCrop = CROPS[getWaveStats(currentRun.currentWave).cropId];
  const activeCropAmount = currentRun.crops[activeCrop.id];
  const weather = WEATHERS[getWeather(state)];
  const activeCalSeason = getActiveCalendarSeason(allRun);
  const calSeasonCfg = activeCalSeason ? CALENDAR_SEASONS[activeCalSeason] : null;
  const CalSeasonIcon =
    activeCalSeason === 'spring'
      ? Flower2
      : activeCalSeason === 'summer'
        ? Sun
        : activeCalSeason === 'autumn'
          ? Leaf
          : Snowflake;
  const nextFairId = getNextFair(allRun);
  const nextFair = nextFairId ? FAIRS[nextFairId] : null;
  const nextMilestone = getNextWaveMilestone(state);

  const coinsBump = useBumpOnIncrease(currentRun.coins, reduced);
  const cropBump = useBumpOnIncrease(activeCropAmount, reduced);
  const amberBump = useBumpOnIncrease(allRun.solarAmber, reduced);
  const seedsBump = useBumpOnIncrease(allRun.ancestralSeeds, reduced);
  const levelBump = useBumpOnIncrease(allRun.playerLevel, reduced);
  const xpRequired = getPlayerXpRequired(allRun.playerLevel);
  const xpRatio = Math.min(1, allRun.playerXp / Math.max(1, xpRequired));
  const marketUnlocked = isMenuUnlockMet(state, 'market');
  const milestonesUnlocked = isMenuUnlockMet(state, 'milestones');
  const fairsUnlocked = isMenuUnlockMet(state, 'fairs');
  const nextObelisk = getNextObeliskTier(allRun);
  const obeliskReady = isObeliskChallengeReady(state);

  let fairProgress = 1;
  if (nextFair) {
    const ratios = nextFair.requirements.map((r) =>
      Math.min(1, currentRun.goods[r.goodId] / r.amount),
    );
    fairProgress = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  }
  const fairReady = nextFair !== null && fairProgress >= 1;

  const WeatherIcon =
    weather.id === 'sunny' ? Sun : weather.id === 'drizzle' ? CloudRain : Wind;
  const weatherLabel =
    weather.id === 'golden_breeze' && !isWaveMechanicUnlocked(state, 'golden_crops')
      ? 'Brise douce'
      : weather.bonusLabel;

  return (
    <header className="wood-bar-top text-[#fdf6e7] px-2.5 pt-[calc(0.45rem+env(safe-area-inset-top))] pb-2 border-b-2 border-[#26140a] shrink-0">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(marketUnlocked || currentRun.coins > 0) && (
            <button
              type="button"
              onClick={onJumpToMarket}
              className={`flex items-center gap-1 bg-[#432e1e] hover:bg-[#523825] border border-[#7d5b3e] rounded-lg px-2 py-1 text-xs font-bold tabular-nums active:scale-95 transition ${
                coinsBump ? 'animate-hud-bump border-[#f4c84b]' : ''
              }`}
              title="Pièces d'or"
            >
              <Coins className="w-3.5 h-3.5 text-[#f4c84b]" aria-hidden="true" />
              <span>{formatNumber(currentRun.coins)}</span>
            </button>
          )}

          <button
            type="button"
            onClick={marketUnlocked ? onJumpToMarket : onJumpToObelisk}
            className={`flex items-center gap-1 bg-[#432e1e] hover:bg-[#523825] border border-[#7d5b3e] rounded-lg px-2 py-1 text-xs font-bold tabular-nums active:scale-95 transition ${
              cropBump ? 'animate-hud-bump border-[#b8f08f]' : ''
            }`}
            title={activeCrop.name}
          >
            <Wheat className="w-3.5 h-3.5" style={{ color: activeCrop.color }} aria-hidden="true" />
            <span>{formatNumber(activeCropAmount)}</span>
          </button>

          {(allRun.solarAmber > 0 || allRun.totalLifetimeAmber > 0) && (
            <button
              type="button"
              onClick={onJumpToAmber}
              className={`flex items-center gap-1 bg-[#5e310c] hover:bg-[#733d10] border border-[#e89f2c] rounded-lg px-2 py-1 text-xs font-bold tabular-nums text-[#ffe9a8] active:scale-95 transition ${
                amberBump ? 'animate-hud-bump border-[#fff2b2]' : ''
              }`}
              title="Ambre Solaire"
            >
              <Gem className="w-3.5 h-3.5 text-[#ffc947]" aria-hidden="true" />
              <span>{formatNumber(allRun.solarAmber)}</span>
            </button>
          )}

          {allRun.ancestralSeeds > 0 && (
            <button
              type="button"
              onClick={onJumpToAlmanac}
              className={`flex items-center gap-1 bg-[#4a2b61] hover:bg-[#5c3678] border border-[#a978cc] rounded-lg px-2 py-1 text-xs font-bold tabular-nums text-[#f0dcff] active:scale-95 transition ${
                seedsBump ? 'animate-hud-bump border-[#f0dcff]' : ''
              }`}
              title="Graines d'Ascension"
            >
              <Sprout className="w-3.5 h-3.5 text-[#d7a8ff]" aria-hidden="true" />
              <span>{formatNumber(allRun.ancestralSeeds)}</span>
            </button>
          )}

          {currentRun.dewCharges > 0 && (
            <div
              className="flex items-center gap-1 bg-[#2b5870] border border-[#6ad1e3] rounded-lg px-2 py-1 text-xs font-bold tabular-nums text-[#d8f6ff]"
              title={`Rosée de repos : +${Math.round(getDewYieldBonus(allRun) * 100)} %`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#6ad1e3]" aria-hidden="true" />
              <span>{currentRun.dewCharges}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {calSeasonCfg ? (
            <button
              type="button"
              onClick={onJumpToSeasons}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold active:scale-95 transition border ${
                allRun.isRadiantSeason
                  ? 'bg-[#5c3c0c] border-[#ffd447] text-[#fff2b2]'
                  : 'bg-[#362619] border-[#7d5b3e] text-[#f5e7cf]'
              }`}
              title={`${calSeasonCfg.name} • An ${allRun.year}`}
            >
              <CalSeasonIcon
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: calSeasonCfg.accentColor }}
                aria-hidden="true"
              />
              <span>
                {calSeasonCfg.shortName}
                {allRun.isRadiantSeason ? '★' : ''}
              </span>
            </button>
          ) : (
            <div
              className="flex items-center gap-1 bg-[#432e1e] border border-[#7d5b3e] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#f3e3c3]"
              title={`${weather.name} : ${weatherLabel}`}
            >
              <WeatherIcon className="w-3.5 h-3.5 text-[#f4c84b]" aria-hidden="true" />
              <span className="hidden sm:inline">{weatherLabel}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Réglages et accessibilité"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#432e1e] border border-[#7d5b3e] hover:bg-[#6e4e35] active:scale-95 transition"
          >
            <Settings className="w-4 h-4 text-[#f3e3c3]" />
          </button>
        </div>
      </div>

      {/* Obelisk-style Global XP Bar + Fair & Milestone Pills */}
      <div className="mt-1.5 flex items-center gap-1.5">
        <div
          className={`flex-1 min-w-0 flex items-center gap-1.5 bg-[#26160c] border border-[#6e4b30] rounded-lg pr-2 pl-0.5 py-0.5 ${
            levelBump ? 'animate-hud-bump border-[#8ff578]' : ''
          }`}
          title={`Niveau de Fermier ${allRun.playerLevel} — Débloque les paliers d’améliorations`}
        >
          <span className="shrink-0 bg-gradient-to-b from-[#66bd44] to-[#3f8224] border border-[#1d3d10] text-white text-[10px] font-black tabular-nums rounded-md px-1.5 py-0.5 leading-none shadow-xs">
            Niv.{allRun.playerLevel}
          </span>
          <div className="flex-1 min-w-[44px] space-y-0.5">
            <div className="flex items-center justify-between text-[9px] font-extrabold leading-none tabular-nums">
              <span className="text-[#9ff084]">XP</span>
              <span className="text-[#f5e7cf]">
                {formatNumber(allRun.playerXp)}/{formatNumber(xpRequired)}
              </span>
            </div>
            <div className="h-1.5 bg-[#140b06] rounded-full overflow-hidden border border-[#4a3220]">
              <div
                className="h-full bg-gradient-to-r from-[#58b839] to-[#9ef578] transition-all duration-300"
                style={{ width: `${Math.round(xpRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {nextObelisk && (
          <button
            type="button"
            onClick={onJumpToObelisk}
            className={`shrink-0 flex items-center gap-1 rounded-lg px-2 py-1 border text-[10px] font-black transition active:scale-95 ${
              obeliskReady
                ? `bg-[#2f5c23] hover:bg-[#3a702b] border-[#8ff578] text-[#e8ffd9] ${reduced ? '' : 'btn-shimmer'}`
                : 'bg-[#363242] hover:bg-[#443f54] border-[#78718f] text-[#ece6ff]'
            }`}
            title={`Boss #${nextObelisk.level} : ${nextObelisk.name} → ${nextObelisk.unlockShort}`}
          >
            <Shield className="w-3 h-3 text-[#ffe066] shrink-0" aria-hidden="true" />
            <span className="tabular-nums whitespace-nowrap">Boss #{nextObelisk.level}</span>
          </button>
        )}

        {fairsUnlocked && (
          <button
            type="button"
            onClick={onJumpToFair}
            className={`shrink-0 flex items-center gap-1 bg-[#432e1e] hover:bg-[#4e3624] border rounded-lg px-2 py-1 text-left transition active:scale-[0.98] ${
              fairReady && !reduced ? 'border-[#ffe066] btn-shimmer' : 'border-[#7d5b3e]'
            }`}
            title={nextFair ? nextFair.name : `An ${allRun.year}`}
          >
            <span className="text-[10px] font-extrabold text-[#f4c84b] max-w-[66px] truncate">
              {nextFair ? nextFair.name.split(' ')[0] : `An ${allRun.year}`}
            </span>
            <span className="text-[10px] font-black tabular-nums text-[#f3e3c3]">
              {nextFair ? `${Math.round(fairProgress * 100)}%` : '★'}
            </span>
          </button>
        )}

        {milestonesUnlocked && (
          <button
            type="button"
            onClick={onJumpToMilestones}
            className="shrink-0 flex items-center gap-1 bg-[#3a5228] hover:bg-[#466331] border border-[#7aa859] rounded-lg px-2 py-1 text-[10px] font-extrabold text-[#e4ffd1] active:scale-95 transition"
          >
            <Compass className="w-3 h-3 text-[#b8f08f] shrink-0" aria-hidden="true" />
            <span className="tabular-nums whitespace-nowrap">
              {nextMilestone ? `V.${nextMilestone.wave}` : 'V.100 ★'}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
