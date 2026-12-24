import { CloudRain, Coins, Settings, Sparkles, Sun, Wheat, Wind } from 'lucide-react';
import { CROPS, FAIRS, WEATHERS, getWaveStats } from '../engine/config';
import { formatNumber } from '../engine/format';
import { getNextFair, getWeather } from '../engine/simulation';
import type { GameState } from '../engine/types';

interface TopHudProps {
  state: GameState;
  onOpenSettings: () => void;
  onJumpToFair: () => void;
}

export function TopHud({ state, onOpenSettings, onJumpToFair }: TopHudProps) {
  const { currentRun, allRun } = state;
  const activeCrop = CROPS[getWaveStats(currentRun.currentWave).cropId];
  const weather = WEATHERS[getWeather(state)];
  const nextFairId = getNextFair(allRun);
  const nextFair = nextFairId ? FAIRS[nextFairId] : null;

  let fairProgress = 1;
  if (nextFair) {
    const ratios = nextFair.requirements.map((r) =>
      Math.min(1, currentRun.goods[r.goodId] / r.amount),
    );
    fairProgress = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  }

  const WeatherIcon =
    weather.id === 'sunny' ? Sun : weather.id === 'drizzle' ? CloudRain : Wind;

  return (
    <header className="bg-[#5c422c] text-[#fdf6e7] px-2.5 pt-2 pb-2 border-b-2 border-[#3a2618] shrink-0">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <div
            className="flex items-center gap-1 bg-[#432e1e] border border-[#7d5b3e] rounded-lg px-2 py-1 text-xs font-bold tabular-nums"
            title="Pièces d'or"
          >
            <Coins className="w-3.5 h-3.5 text-[#f4c84b]" aria-hidden="true" />
            <span>{formatNumber(currentRun.coins)}</span>
          </div>

          <div
            className="flex items-center gap-1 bg-[#432e1e] border border-[#7d5b3e] rounded-lg px-2 py-1 text-xs font-bold tabular-nums"
            title={activeCrop.name}
          >
            <Wheat className="w-3.5 h-3.5" style={{ color: activeCrop.color }} aria-hidden="true" />
            <span>{formatNumber(currentRun.crops[activeCrop.id])}</span>
          </div>

          {currentRun.dewCharges > 0 && (
            <div
              className="flex items-center gap-1 bg-[#2b5870] border border-[#6ad1e3] rounded-lg px-2 py-1 text-xs font-bold tabular-nums text-[#d8f6ff]"
              title="Rosée de repos : +60 % récolte active"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#6ad1e3]" aria-hidden="true" />
              <span>{currentRun.dewCharges}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="flex items-center gap-1 bg-[#432e1e] border border-[#7d5b3e] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#f3e3c3]"
            title={`${weather.name} : ${weather.bonusLabel}`}
          >
            <WeatherIcon className="w-3.5 h-3.5 text-[#f4c84b]" aria-hidden="true" />
            <span className="hidden xs:inline">{weather.bonusLabel}</span>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Réglages et accessibilité"
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#432e1e] border border-[#7d5b3e] hover:bg-[#6e4e35] active:scale-95 transition"
          >
            <Settings className="w-4 h-4 text-[#f3e3c3]" />
          </button>
        </div>
      </div>

      {/* Fair Milestone Progress Bar (Obelisk equivalent) */}
      <button
        type="button"
        onClick={onJumpToFair}
        className="mt-1.5 w-full flex items-center gap-2 bg-[#432e1e] hover:bg-[#4e3624] border border-[#7d5b3e] rounded-lg px-2 py-1 text-left transition"
      >
        <span className="text-[11px] font-bold text-[#f4c84b] whitespace-nowrap">
          {nextFair ? nextFair.name : `Année ${allRun.year} • Maître`}
        </span>
        <div className="flex-1 h-2 bg-[#2b1d12] rounded-full overflow-hidden border border-[#6b4d34]">
          <div
            className="h-full bg-gradient-to-r from-[#d98a36] to-[#f4c84b] transition-all duration-300"
            style={{ width: `${Math.round(fairProgress * 100)}%` }}
          />
        </div>
        <span className="text-[11px] font-bold tabular-nums text-[#f3e3c3]">
          {nextFair ? `${Math.round(fairProgress * 100)}%` : `Niv.${currentRun.seasonLevel}`}
        </span>
      </button>
    </header>
  );
}
