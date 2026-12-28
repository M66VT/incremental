import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  Check,
  Copy,
  FastForward,
  FileText,
  ImagePlus,
  PlusCircle,
  RotateCcw,
  Send,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  getRunLogInfo,
  getRunLogText,
  logNote,
  startNewLogSession,
} from '../dev/runLogger';
import { BOSS_ORDER, MAX_WAVE_ZONE_1 } from '../engine/config';
import { saveToLocalStorage } from '../engine/save';
import {
  goToWave,
  isBossDefeated,
  recordBossVictory,
} from '../engine/simulation';
import type { BossId, GameState } from '../engine/types';

interface DevRefModalProps {
  open: boolean;
  stateRef: MutableRefObject<GameState>;
  timeScale: number;
  onChangeTimeScale: (scale: number) => void;
  onSimulateOffline: (seconds: number) => boolean;
  onSyncUi: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

const SPEED_OPTIONS = [1, 3, 10, 25] as const;

/**
 * Dev-only toolbox modal (stripped in production via import.meta.env.DEV):
 * - "Jeu" tab: speed multiplier, time warp, instant resources, wave/level jumps, boss unlocks.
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
  onClose,
}: DevRefModalProps) {
  const [tab, setTab] = useState<'game' | 'logs' | 'ref'>('game');
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const [recentLogs, setRecentLogs] = useState<string[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshLogList = async () => {
    try {
      const res = await fetch('/__dev/list-logs');
      if (res.ok) {
        const data = (await res.json()) as { files?: string[] };
        setRecentLogs(data.files ?? []);
      }
    } catch {
      // Ignore in non-dev
    }
  };

  const loadList = async () => {
    try {
      const res = await fetch('/__dev/list-refs');
      const data = (await res.json()) as { files?: string[] };
      setRecentFiles(data.files ?? []);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!open || tab !== 'ref') return;
    void loadList();

    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void uploadFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open, tab]);

  if (!open) return null;

  const mutate = (fn: (s: GameState) => void, feedback?: string) => {
    const s = stateRef.current;
    fn(s);
    saveToLocalStorage(s);
    onSyncUi();
    if (feedback) setStatus(feedback);
  };

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setStatus('Choisis une image (PNG, JPEG, WEBP).');
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read error'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/__dev/upload-ref', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name || 'capture.png', dataUrl }),
      });
      const out = (await res.json()) as { ok?: boolean; filename?: string; error?: string };
      if (out.ok && out.filename) {
        setStatus(`Envoyé : ${out.filename}`);
        await loadList();
      } else {
        setStatus(out.error ?? 'Échec de l’envoi.');
      }
    } catch {
      setStatus('Erreur réseau lors de l’envoi.');
    } finally {
      setBusy(false);
    }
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
                void refreshLogList();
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
                        setStatus(`Vitesse réglée sur ×${spd}`);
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
                        setStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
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
                        setStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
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
                        setStatus('Débloque Boss 1 (Rosée) pour le mode hors ligne');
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
          ) : tab === 'ref' ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void uploadFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center space-y-2 transition ${
                  dragging
                    ? 'border-[#ffe066] bg-[#4a3114]/70'
                    : 'border-[#7d583a] bg-[#140d08] hover:border-[#d99b38]'
                }`}
              >
                <Upload className="w-7 h-7 mx-auto text-[#ffd24d]" />
                <div className="text-xs font-black text-[#fff3d6]">
                  {busy ? 'Envoi en cours…' : 'Glisse une image ici'}
                </div>
                <div className="text-[10px] font-semibold text-[#c7ae8b]">
                  ou clique pour choisir un fichier • ou fais <strong>Cmd+V</strong>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadFile(file);
                    e.target.value = '';
                  }}
                />
              </div>

              {recentFiles.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#bfa382]">
                    Dernières références (.dev-refs)
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {recentFiles.slice(0, 5).map((f) => (
                      <div
                        key={f}
                        className="text-[10px] font-bold text-[#e6d0b0] bg-black/30 rounded px-2 py-1 truncate"
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}

          {tab === 'logs' && (() => {
            const info = getRunLogInfo();
            const handleAddNote = () => {
              if (!noteInput.trim()) return;
              logNote(noteInput, stateRef.current, timeScale);
              setNoteInput('');
              setStatus('Note enregistrée dans le log');
              void refreshLogList();
            };
            const handleCopy = async () => {
              try {
                await navigator.clipboard.writeText(getRunLogText());
                setStatus(`Log copié (${info.recentLines.length} lignes)`);
              } catch {
                setStatus('Copie impossible — lis le fichier dans .dev-logs/');
              }
            };
            const handleNewSession = () => {
              const nextFile = startNewLogSession(stateRef.current, timeScale);
              setStatus(`Nouvelle session : ${nextFile}`);
              void refreshLogList();
            };

            return (
              <div className="space-y-3">
                <div className="rounded-lg bg-black/35 border border-white/15 p-2.5 space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
                    Session active (.dev-logs/)
                  </div>
                  <div className="text-xs font-black text-[#ffe066] truncate">{info.filename}</div>
                  <div className="text-[10px] font-bold text-[#c7b3e6] tabular-nums">
                    {info.eventCount} événement{info.eventCount > 1 ? 's' : ''} enregistré
                    {info.eventCount > 1 ? 's' : ''} (vagues, boss, prestiges, contrats, objets,
                    snapshots 60 s)
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
                    Ajouter un marqueur de ressenti
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddNote();
                      }}
                      placeholder="Ex: V.6 trop rapide, Corbeau facile…"
                      className="flex-1 min-w-0 h-8 rounded-lg bg-black/40 border border-white/20 px-2.5 text-[11px] font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#cfa8ff]"
                    />
                    <button
                      type="button"
                      onClick={handleAddNote}
                      className="h-8 px-2.5 rounded-lg bg-[#6c44a6] border border-[#cfa8ff] text-xs font-black text-white inline-flex items-center gap-1 active:scale-95 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Noter</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="h-8 rounded-lg bg-[#2c2040] border border-[#7252a3] text-[11px] font-black inline-flex items-center justify-center gap-1 active:scale-95"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier le log</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNewSession}
                    className="h-8 rounded-lg bg-[#274523] border border-[#6ad455] text-[11px] font-black text-[#dcffd4] inline-flex items-center justify-center gap-1 active:scale-95"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Nouvelle run</span>
                  </button>
                </div>

                {recentLogs.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb]">
                      Fichiers sur disque (.dev-logs/)
                    </div>
                    <div className="max-h-28 overflow-y-auto space-y-1">
                      {recentLogs.slice(0, 8).map((f) => (
                        <div
                          key={f}
                          className="text-[10px] font-bold text-[#e6d8ff] bg-black/30 rounded px-2 py-1 truncate"
                        >
                          {f}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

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
