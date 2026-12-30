import { useState, type MutableRefObject } from 'react';
import { Check, FileText, ImagePlus, Sparkles, X, Zap } from 'lucide-react';
import type { GameState } from '../engine/types';
import { DevCaptureTab } from './dev/DevCaptureTab';
import { DevGameTab } from './dev/DevGameTab';
import { DevLogsTab } from './dev/DevLogsTab';

interface DevRefModalProps {
  open: boolean;
  stateRef: MutableRefObject<GameState>;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  onSimulateOffline: (seconds: number) => boolean;
  onSyncUi: () => void;
  onResetSave: () => void;
  onLoadStart: (raw: string) => boolean;
  onReturnToOwnGame: () => boolean;
  onClose: () => void;
}

/**
 * Dev-only toolbox modal (stripped in production via import.meta.env.DEV):
 * - "Jeu" tab: realistic starting points, speed multiplier, time warp, instant resources, wave/level jumps, boss unlocks.
 * - "Capture" tab: send reference screenshots into `.dev-refs/`.
 */
export function DevRefModal({
  open,
  stateRef,
  timeScale,
  onChangeTimeScale,
  onSimulateOffline,
  onSyncUi,
  onResetSave,
  onLoadStart,
  onReturnToOwnGame,
  onClose,
}: DevRefModalProps) {
  const [tab, setTab] = useState<'game' | 'logs' | 'ref'>('game');
  const [status, setStatus] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Outils Dev"
      className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div className="w-full max-w-[380px] max-h-[90dvh] flex flex-col rounded-2xl border-2 border-[#b48cff] bg-[#1a1324] text-[#f7efff] shadow-2xl overflow-hidden">
        <header className="px-3 py-2 bg-[#2d1e42] border-b border-[#5b3d85] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTab('game');
                setStatus(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition ${
                tab === 'game'
                  ? 'bg-[#6c44a6] text-white border border-[#cfa8ff]'
                  : 'bg-black/25 text-[#c7b3e6] border border-white/10'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Jeu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('logs');
                setStatus(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition ${
                tab === 'logs'
                  ? 'bg-[#6c44a6] text-white border border-[#cfa8ff]'
                  : 'bg-black/25 text-[#c7b3e6] border border-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Logs</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('ref');
                setStatus(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition ${
                tab === 'ref'
                  ? 'bg-[#6c44a6] text-white border border-[#cfa8ff]'
                  : 'bg-black/25 text-[#c7b3e6] border border-white/10'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Capture</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-7 h-7 rounded-lg bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-3 overflow-y-auto mobile-scroll space-y-3">
          {tab === 'game' ? (
            <DevGameTab
              stateRef={stateRef}
              timeScale={timeScale}
              onChangeTimeScale={onChangeTimeScale}
              onSimulateOffline={onSimulateOffline}
              onSyncUi={onSyncUi}
              onResetSave={onResetSave}
              onLoadStart={onLoadStart}
              onReturnToOwnGame={onReturnToOwnGame}
              onClose={onClose}
              onStatus={setStatus}
            />
          ) : tab === 'ref' ? (
            <DevCaptureTab onStatus={setStatus} />
          ) : (
            <DevLogsTab stateRef={stateRef} timeScale={timeScale} onStatus={setStatus} />
          )}

          {status && (
            <div className="rounded-lg bg-[#24421a] border border-[#7be362] px-2.5 py-1.5 text-[11px] font-extrabold text-[#e4ffd6] flex items-center gap-1.5">
              {tab === 'game' ? (
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#ffe066]" />
              ) : (
                <Check className="w-4 h-4 shrink-0 text-[#8ef578]" />
              )}
              <span className="truncate">{status}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
