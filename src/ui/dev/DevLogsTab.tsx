import { useEffect, useState, type MutableRefObject } from 'react';
import { ChartLine, Copy, PlusCircle, Send } from 'lucide-react';
import { getPendingLogCount } from '../../dev/logQueue';
import {
  getRunLogInfo,
  getRunLogText,
  logNote,
  startNewLogSession,
} from '../../dev/runLogger';
import type { GameState } from '../../engine/types';

interface DevLogsTabProps {
  stateRef: MutableRefObject<GameState>;
  timeScale: number;
  onStatus: (status: string) => void;
}

/** Current run log: notes, copy and new session. */
export function DevLogsTab({ stateRef, timeScale, onStatus }: DevLogsTabProps) {
  const [recentLogs, setRecentLogs] = useState<string[]>([]);
  const [noteInput, setNoteInput] = useState('');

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

  useEffect(() => {
    void refreshLogList();
  }, []);

  const info = getRunLogInfo();
  const pending = getPendingLogCount();
  const handleAddNote = () => {
    if (!noteInput.trim()) return;
    logNote(noteInput, stateRef.current, timeScale);
    setNoteInput('');
    onStatus('Note enregistrée dans le log');
    void refreshLogList();
  };
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getRunLogText());
      onStatus(`Log copié (${info.recentLines.length} lignes)`);
    } catch {
      onStatus('Copie impossible — lis le fichier dans .dev-logs/');
    }
  };
  const handleNewSession = () => {
    const nextFile = startNewLogSession(stateRef.current, timeScale);
    onStatus(`Nouvelle session : ${nextFile}`);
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
          {info.eventCount > 1 ? 's' : ''} (vagues, boss, achats, prestiges,
          objets, combats, écrans, snapshots 60 s)
          {pending > 0 && ` · ${pending} en attente d’envoi`}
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

      <a
        href="/balance.html"
        target="_blank"
        rel="noreferrer"
        className="h-9 rounded-lg bg-[#6c44a6] border border-[#cfa8ff] text-xs font-black text-white flex items-center justify-center gap-1.5 active:scale-95"
      >
        <ChartLine className="w-4 h-4" />
        <span>Courbe de progression</span>
      </a>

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
}
