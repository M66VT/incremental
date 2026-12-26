import { CloudRain, Compass, Lock, Sparkles, Sprout } from 'lucide-react';
import { TOOLS } from '../engine/config';
import { formatDuration } from '../engine/format';
import { getToolRechargeSeconds, isToolUnlocked } from '../engine/simulation';
import type { GameState, ToolId } from '../engine/types';

interface BottomDockProps {
  state: GameState;
  menuOpen: boolean;
  menuBadgeCount: number;
  onToggleMenu: () => void;
  onUseTool: (toolId: ToolId) => void;
}

export function BottomDock({
  state,
  menuOpen,
  menuBadgeCount,
  onToggleMenu,
  onUseTool,
}: BottomDockProps) {
  const renderToolButton = (toolId: ToolId) => {
    const cfg = TOOLS[toolId];
    const unlocked = isToolUnlocked(state.allRun, toolId);
    const tool = state.allRun.tools[toolId];
    const rechargeTime = getToolRechargeSeconds(toolId, state.allRun);
    const remaining = Math.max(0, rechargeTime - tool.rechargeProgress);
    const ratio = tool.charges >= tool.maxCharges ? 1 : tool.rechargeProgress / rechargeTime;
    const ready = unlocked && tool.charges > 0;
    const Icon = toolId === 'rain_shower' ? CloudRain : Sparkles;
    const lockLabel = cfg.requiresObelisk ? `Boss #${cfg.requiresObelisk}` : 'Pressoirs';

    return (
      <button
        type="button"
        disabled={!ready}
        onClick={() => onUseTool(toolId)}
        className={`relative overflow-hidden min-h-[50px] flex-1 rounded-xl border-2 border-b-4 px-2 py-1 flex items-center justify-between gap-1.5 text-left transition active:translate-y-0.5 active:border-b-2 active:scale-[0.97] ${
          !unlocked
            ? 'bg-[#473322] border-[#664a32] text-[#a88e70] cursor-not-allowed'
            : ready
              ? toolId === 'rain_shower'
                ? `bg-gradient-to-b from-[#4192b5] to-[#2c6b87] border-[#193e4f] text-white shadow-sm hover:brightness-105 ${state.settings.reducedMotion ? '' : 'btn-shimmer'}`
                : `bg-gradient-to-b from-[#d97736] to-[#b5551c] border-[#6b2f0b] text-white shadow-sm hover:brightness-105 ${state.settings.reducedMotion ? '' : 'btn-shimmer'}`
              : 'bg-[#4a3524] border-[#6e5036] text-[#c7b093] cursor-not-allowed'
        }`}
      >
        {unlocked && tool.charges < tool.maxCharges && (
          <div
            className="absolute bottom-0 left-0 h-1 bg-white/50 transition-all"
            style={{ width: `${Math.round(ratio * 100)}%` }}
          />
        )}
        <div className="flex items-center gap-1.5 min-w-0">
          {unlocked ? (
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold leading-tight truncate">{cfg.name}</div>
            <div className="text-[10px] opacity-85 truncate">
              {!unlocked
                ? lockLabel
                : tool.charges >= tool.maxCharges
                  ? 'Prêt'
                  : formatDuration(remaining)}
            </div>
          </div>
        </div>
        {unlocked && (
          <span className="shrink-0 text-[11px] font-black tabular-nums bg-black/25 rounded-md px-1.5 py-0.5">
            {tool.charges}/{tool.maxCharges}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="relative z-40 wood-bar-bottom border-t-2 border-[#26140a] px-2.5 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] shrink-0">
      <div className="flex items-center gap-2">
        {renderToolButton('rain_shower')}

        {/* Central Hero Hub Button (Copper & Amber emblem!) */}
        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Revenir à la ferme' : 'Ouvrir le Menu'}
          className={`relative min-w-[104px] min-h-[56px] -mt-3.5 rounded-2xl border-2 border-b-[5px] px-3 flex flex-col items-center justify-center gap-0.5 shadow-lg transition active:translate-y-0.5 active:border-b-2 ${
            menuOpen
              ? 'bg-gradient-to-b from-[#6ca64d] to-[#4c7d32] border-[#244215] text-[#f5ffef]'
              : 'bg-gradient-to-b from-[#ffe88c] via-[#f0b435] to-[#c77116] border-[#421f07] text-[#2b1507]'
          }`}
        >
          <span className="pointer-events-none absolute top-1 left-2.5 right-2.5 h-1.5 rounded-full bg-white/30" />
          {menuOpen ? (
            <>
              <Sprout className="w-5 h-5" />
              <span className="text-[11px] font-black leading-none tracking-tight">Ferme</span>
            </>
          ) : (
            <>
              <Compass className="w-5 h-5" />
              <span className="text-[11px] font-black leading-none tracking-tight">Menu</span>
            </>
          )}

          {!menuOpen && menuBadgeCount > 0 && (
            <span
              aria-label={`${menuBadgeCount} actions disponibles dans le menu`}
              className={`absolute -top-2 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#5bd446] border-2 border-[#2b1a0c] text-[10px] font-black text-[#12260a] flex items-center justify-center tabular-nums shadow-sm ${
                state.settings.reducedMotion ? '' : 'animate-badge-ring'
              }`}
            >
              {menuBadgeCount}
            </span>
          )}
        </button>

        {renderToolButton('scythe_sweep')}
      </div>
    </div>
  );
}
