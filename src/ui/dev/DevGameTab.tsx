import type { MutableRefObject } from 'react';
import { FastForward, RotateCcw } from 'lucide-react';
import { BOSS_ORDER, MAX_WAVE_ZONE_1 } from '../../engine/config';
import { saveToLocalStorage } from '../../engine/save';
import { goToWave, isBossDefeated, recordBossVictory } from '../../engine/simulation';
import type { BossId, GameState } from '../../engine/types';

interface DevGameTabProps {
  stateRef: MutableRefObject<GameState>;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  onSimulateOffline: (seconds: number) => boolean;
  onSyncUi: () => void;
  onResetSave: () => void;
  onClose: () => void;
  onStatus: (status: string) => void;
}

const SPEED_OPTIONS = [1, 3, 10, 25] as const;

/** Speed multiplier, time warp, instant resources and progression jumps. */
export function DevGameTab({
  stateRef,
  timeScale,
  onChangeTimeScale,
  onSimulateOffline,
  onSyncUi,
  onResetSave,
  onClose,
  onStatus,
}: DevGameTabProps) {
  const mutate = (fn: (s: GameState) => void, feedback: string) => {
    const s = stateRef.current;
    fn(s);
    saveToLocalStorage(s);
    onSyncUi();
    onStatus(feedback);
  };

  const unlockUpToBoss = (target: BossId) => {
    mutate((s) => {
      for (const id of BOSS_ORDER) {
        if (!isBossDefeated(s, id)) {
          recordBossVictory(s, id);
        }
        if (id === target) break;
      }
    }, `Boss débloqué jusqu’à ${target}`);
  };

  const state = stateRef.current;

  return (
    <>
      {/* 1. Simulation Speed Multiplier */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb] flex items-center justify-between">
          <span className="inline-flex items-center gap-1">
            <FastForward className="w-3 h-3" />
            <span>Vitesse de simulation</span>
          </span>
          <span className="text-[#ffe066]">×{timeScale}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {SPEED_OPTIONS.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => {
                onChangeTimeScale(spd);
                onStatus(`Vitesse réglée sur ×${spd}`);
              }}
              className={`h-8 rounded-lg text-xs font-black border transition active:scale-95 ${
                timeScale === spd
                  ? 'bg-[#7d49c7] border-[#e2c7ff] text-white'
                  : 'bg-black/30 border-white/15 text-[#d7c4f0]'
              }`}
            >
              ×{spd}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Time Warp & Field Instant Actions */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
          Hors ligne &amp; Champ
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!onSimulateOffline(120)) {
                onStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
              }
            }}
            className="h-8 rounded-lg bg-[#2c2040] border border-[#7252a3] text-[11px] font-black active:scale-95"
          >
            +2 min
          </button>
          <button
            type="button"
            onClick={() => {
              if (!onSimulateOffline(600)) {
                onStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
              }
            }}
            className="h-8 rounded-lg bg-[#2c2040] border border-[#7252a3] text-[11px] font-black active:scale-95"
          >
            +10 min
          </button>
          <button
            type="button"
            onClick={() => {
              if (!onSimulateOffline(3600)) {
                onStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
              }
            }}
            className="h-8 rounded-lg bg-[#2c2040] border border-[#7252a3] text-[11px] font-black active:scale-95"
          >
            +1 h
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                for (const p of s.plots) {
                  if (!p.unlocked) continue;
                  p.stage = 'mature';
                  p.growth = p.maxGrowth;
                }
              }, 'Toutes les cases mûres')
            }
            className="h-8 rounded-lg bg-[#274523] border border-[#6ad455] text-[11px] font-black text-[#dcffd4] active:scale-95"
          >
            Mûrir
          </button>
        </div>
      </div>

      {/* 3. Instant Resources */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
          Ressources
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.crops.wheat += 500;
                s.runCropsHarvested.wheat += 500;
                s.totalCrops.wheat += 500;
              }, '+500 Blé')
            }
            className="h-8 rounded-lg bg-[#3b2c15] border border-[#d99d38] text-[11px] font-black text-[#ffe7a3] active:scale-95"
          >
            +500 Blé
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.crops.wheat += 50_000;
                s.runCropsHarvested.wheat += 50_000;
                s.totalCrops.wheat += 50_000;
              }, '+50k Blé')
            }
            className="h-8 rounded-lg bg-[#3b2c15] border border-[#d99d38] text-[11px] font-black text-[#ffe7a3] active:scale-95"
          >
            +50k Blé
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.crops.apple += 100;
                s.runCropsHarvested.apple += 100;
                s.totalCrops.apple += 100;
              }, '+100 Pommes')
            }
            className="h-8 rounded-lg bg-[#421b18] border border-[#e05b4c] text-[11px] font-black text-[#ffd0c7] active:scale-95"
          >
            +100 Pommes
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.gold += 5_000;
                s.totalGold += 5_000;
              }, '+5k Or')
            }
            className="h-8 rounded-lg bg-[#423212] border border-[#f5c23b] text-[11px] font-black text-[#fff0a6] active:scale-95"
          >
            +5k Or
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.pearls += 20;
                s.totalPearls += 20;
              }, '+20 Perles')
            }
            className="h-8 rounded-lg bg-[#133242] border border-[#3cc7eb] text-[11px] font-black text-[#b5f5ff] active:scale-95"
          >
            +20 Perles
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.amber += 50;
                s.totalAmber += 50;
              }, '+50 Ambre')
            }
            className="h-8 rounded-lg bg-[#422810] border border-[#eb9828] text-[11px] font-black text-[#ffe0a8] active:scale-95"
          >
            +50 Ambre
          </button>
        </div>
      </div>

      {/* 4. Progression: Levels, Waves & Boss Unlocks */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
          Progression (V.{state.currentWave}/{state.maxWaveUnlocked} · Niv.{state.runLevel})
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.runLevel += 5;
              }, '+5 Niveaux')
            }
            className="h-8 rounded-lg bg-[#352052] border border-[#a875f0] text-[11px] font-black text-[#ead9ff] active:scale-95"
          >
            +5 Niv.
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                const next = Math.min(MAX_WAVE_ZONE_1, s.maxWaveUnlocked + 1);
                s.maxWaveUnlocked = next;
                s.waveProgress = 0;
                goToWave(s, next);
              }, 'Vague suivante débloquée')
            }
            className="h-8 rounded-lg bg-[#273d24] border border-[#6bd455] text-[11px] font-black text-[#d9ffd1] active:scale-95"
          >
            Vague +1
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                s.maxWaveUnlocked = MAX_WAVE_ZONE_1;
                s.waveProgress = 0;
                goToWave(s, MAX_WAVE_ZONE_1);
              }, 'Toutes les vagues 1→10')
            }
            className="h-8 rounded-lg bg-[#273d24] border border-[#6bd455] text-[11px] font-black text-[#d9ffd1] active:scale-95"
          >
            V.10
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => unlockUpToBoss('amber_marmot')}
            className="h-8 rounded-lg bg-[#163445] border border-[#3cc7eb] text-[10px] font-black text-[#b5f5ff] active:scale-95"
          >
            Boss 1 (Shop)
          </button>
          <button
            type="button"
            onClick={() => unlockUpToBoss('orchard_boar')}
            className="h-8 rounded-lg bg-[#422810] border border-[#eb9828] text-[10px] font-black text-[#ffe0a8] active:scale-95"
          >
            Boss 2 (Prest)
          </button>
          <button
            type="button"
            onClick={() => unlockUpToBoss('copper_fox')}
            className="h-8 rounded-lg bg-[#193d27] border border-[#52c97a] text-[10px] font-black text-[#d4ffe0] active:scale-95"
          >
            Boss 3 (Besace)
          </button>
          <button
            type="button"
            onClick={() => unlockUpToBoss('golden_crow')}
            className="h-8 rounded-lg bg-[#4a1c19] border border-[#e35b4c] text-[10px] font-black text-[#ffd4cc] active:scale-95"
          >
            Boss 4 (Ruche)
          </button>
          <button
            type="button"
            onClick={() => unlockUpToBoss('granary_rat_king')}
            className="col-span-2 h-8 rounded-lg bg-[#3d2914] border border-[#e0a84b] text-[10px] font-black text-[#ffebb8] active:scale-95"
          >
            Boss 5 (Moulin)
          </button>
        </div>
      </div>

      {/* Quick Reset */}
      <button
        type="button"
        onClick={() => {
          onChangeTimeScale(1);
          onResetSave();
          onClose();
        }}
        className="w-full h-8 rounded-lg bg-[#401515] border border-[#c94242] text-[11px] font-black text-[#ffc7c7] inline-flex items-center justify-center gap-1.5 active:scale-95"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Réinitialiser la partie</span>
      </button>
    </>
  );
}
