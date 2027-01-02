import type { MutableRefObject } from 'react';
import { FastForward, RotateCcw } from 'lucide-react';
import {
  BOSS_ORDER,
  BOSSES,
  CROP_ORDER,
  CROPS,
  MAX_BOSS_STARS,
  MAX_WAVE,
  MILL_GOOD_ORDER,
} from '../../engine/config';
import { logDevAction } from '../../dev/runLogger';
import { saveToLocalStorage } from '../../engine/save';
import { goToWave, isBossDefeated, recordBossStars, recordBossVictory } from '../../engine/simulation';
import type { BossId, GameState } from '../../engine/types';
import { DevStartsSection } from './DevStartsSection';

interface DevGameTabProps {
  stateRef: MutableRefObject<GameState>;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  onSimulateOffline: (seconds: number) => boolean;
  onSyncUi: () => void;
  onResetSave: () => void;
  onLoadStart: (raw: string) => boolean;
  onReturnToOwnGame: () => boolean;
  onClose: () => void;
  onStatus: (status: string) => void;
}

/** What a tap on a resource gives: at least `least`, otherwise ten times the stock. */
const boost = (stock: number, least: number) => Math.max(least, Math.floor(stock) * 9);

function openWave(s: GameState, wave: number) {
  s.maxWaveUnlocked = wave;
  s.bestWave = Math.max(s.bestWave, wave);
  s.waveProgress = 0;
  goToWave(s, wave);
}

const SPEED_OPTIONS = [1, 3, 10, 25] as const;
const WAVE_JUMPS = [1, 10] as const;

/** Speed multiplier, time warp, instant resources and progression jumps. */
export function DevGameTab({
  stateRef,
  timeScale,
  onChangeTimeScale,
  onSimulateOffline,
  onSyncUi,
  onResetSave,
  onLoadStart,
  onReturnToOwnGame,
  onClose,
  onStatus,
}: DevGameTabProps) {
  const mutate = (fn: (s: GameState) => void, feedback: string) => {
    const s = stateRef.current;
    fn(s);
    logDevAction(feedback, s, timeScale);
    saveToLocalStorage(s);
    onSyncUi();
    onStatus(feedback);
  };

  const unlockUpToBoss = (target: BossId) => {
    mutate((s) => {
      // A Boss can only be beaten once its wave has been reached
      s.bestWave = Math.max(s.bestWave, BOSSES[target].wave);
      for (const id of BOSS_ORDER) {
        if (!isBossDefeated(s, id)) {
          recordBossVictory(s, id);
        }
        if (id === target) break;
      }
    }, `Boss vaincus jusqu’au ${BOSSES[target].shortName}`);
  };

  const state = stateRef.current;

  return (
    <>
      <DevStartsSection onLoadStart={onLoadStart} onReturnToOwnGame={onReturnToOwnGame} onStatus={onStatus} />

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
          Ressources (×10)
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {CROP_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                mutate((s) => {
                  const n = boost(s.crops[id], 1000);
                  s.crops[id] += n;
                  s.totalCrops[id] += n;
                }, `${CROPS[id].shortName} ×10`)
              }
              className="h-8 rounded-lg bg-black/30 border text-[11px] font-black active:scale-95"
              style={{ borderColor: CROPS[id].orbColor, color: CROPS[id].textColor }}
            >
              {CROPS[id].shortName}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                for (const id of MILL_GOOD_ORDER) {
                  const n = boost(s.millGoods[id], 100);
                  s.millGoods[id] += n;
                  s.totalMillGoods[id] += n;
                }
              }, 'Produits du Moulin ×10')
            }
            className="h-8 rounded-lg bg-[#3b2c15] border border-[#d9b48a] text-[#ffe7c9] text-[11px] font-black active:scale-95"
          >
            Moulin
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                const n = boost(s.gold, 5000);
                s.gold += n;
                s.totalGold += n;
              }, 'Or ×10')
            }
            className="h-8 rounded-lg bg-[#423212] border border-[#f5c23b] text-[#fff0a6] text-[11px] font-black active:scale-95"
          >
            Or
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                const n = boost(s.pearls, 20);
                s.pearls += n;
                s.totalPearls += n;
              }, 'Perles ×10')
            }
            className="h-8 rounded-lg bg-[#133242] border border-[#3cc7eb] text-[#b5f5ff] text-[11px] font-black active:scale-95"
          >
            Perles
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                const n = boost(s.talentPoints, 10);
                s.talentPoints += n;
                s.totalTalentPoints += n;
              }, 'Trèfles de talent ×10')
            }
            className="h-8 rounded-lg bg-[#2c1f50] border border-[#b48cff] text-[#efe2ff] text-[11px] font-black active:scale-95"
          >
            Trèfles
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                const n = boost(s.amber, 50);
                s.amber += n;
                s.totalAmber += n;
              }, 'Ambre ×10')
            }
            className="h-8 rounded-lg bg-[#422810] border border-[#eb9828] text-[#ffe0a8] text-[11px] font-black active:scale-95"
          >
            Ambre
          </button>
          <button
            type="button"
            onClick={() =>
              mutate((s) => {
                for (const id of BOSS_ORDER) recordBossStars(s, id, MAX_BOSS_STARS);
              }, 'Toutes les étoiles des Boss vaincus')
            }
            className="h-8 rounded-lg bg-[#2c2040] border border-[#cfa8ff] text-[#efe2ff] text-[11px] font-black active:scale-95"
          >
            Étoiles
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
          {WAVE_JUMPS.map((jump) => (
            <button
              key={jump}
              type="button"
              onClick={() =>
                mutate((s) => openWave(s, Math.min(MAX_WAVE, s.maxWaveUnlocked + jump)), `Vagues +${jump}`)
              }
              className="h-8 rounded-lg bg-[#273d24] border border-[#6bd455] text-[11px] font-black text-[#d9ffd1] active:scale-95"
            >
              Vague +{jump}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
          {BOSS_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => unlockUpToBoss(id)}
              className="h-8 rounded-lg bg-[#422810] border border-[#eb9828] text-[9px] font-black text-[#ffe0a8] truncate px-0.5 active:scale-95"
            >
              {BOSSES[id].order}. {BOSSES[id].shortName}
            </button>
          ))}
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
