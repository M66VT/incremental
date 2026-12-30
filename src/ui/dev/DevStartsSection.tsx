import { useEffect, useRef, useState } from 'react';
import { Bot, Undo2, X } from 'lucide-react';
import type { StartReply } from '../../dev/balance/startWorker';
import type { StartingPoint, StartRequest } from '../../dev/balance/startingPoints';
import { PROFILE_ORDER, PROFILES, type ProfileId } from '../../dev/balance/targets';
import { hasOwnGame } from '../../dev/ownGame';
import { BOSS_ORDER, BOSSES } from '../../engine/config';
import { formatDuration } from '../../engine/format';
import type { BossId } from '../../engine/types';

/** A plain path, served by the dev server only: `new URL` would add the simulator to the build. */
const WORKER_PATH = '/src/dev/balance/startWorker.ts';
const DAY = 86_400;
const MOMENTS = [
  { id: 'before', name: 'Avant le Boss' },
  { id: 'after', name: 'Après le Boss' },
] as const;

/** Points already reached, kept until the page reloads: one game passes by many Bosses. */
const known = new Map<string, StartingPoint>();
const keyOf = ({ profile, boss, moment }: StartRequest) => `${profile} ${boss} ${moment}`;

interface DevStartsSectionProps {
  onLoadStart: (raw: string) => boolean;
  onReturnToOwnGame: () => boolean;
  onStatus: (status: string) => void;
}

const choiceClass = (on: boolean) =>
  `h-8 rounded-lg text-[11px] font-black border transition active:scale-95 ${
    on ? 'bg-[#7d49c7] border-[#e2c7ff] text-white' : 'bg-black/30 border-white/15 text-[#d7c4f0]'
  }`;

/** The simulated player plays up to a boss with the current balance, then hands over its game. */
export function DevStartsSection({ onLoadStart, onReturnToOwnGame, onStatus }: DevStartsSectionProps) {
  const [profile, setProfile] = useState<ProfileId>('average');
  const [moment, setMoment] = useState<StartRequest['moment']>('before');
  const [pending, setPending] = useState<BossId | null>(null);
  const [progress, setProgress] = useState<{ clock: number; wave: number } | null>(null);
  const workerRef = useRef<Worker | null>(null);

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    setPending(null);
    setProgress(null);
  };
  useEffect(() => () => workerRef.current?.terminate(), []);

  const load = (point: StartingPoint) => {
    const day = Math.floor(point.clock / DAY) + 1;
    onStatus(
      onLoadStart(point.save)
        ? `Boss ${BOSSES[point.boss].order} : jour ${day}, ${formatDuration(point.t)} de jeu`
        : 'Partie non chargée : ta partie n’a pas pu être mise de côté',
    );
  };

  const start = (boss: BossId) => {
    stop();
    const request: StartRequest = { profile, boss, moment };
    const ready = known.get(keyOf(request));
    if (ready) return load(ready);

    const worker = new Worker(WORKER_PATH, { type: 'module' });
    workerRef.current = worker;
    setPending(boss);
    onStatus(`Le robot joue jusqu’au Boss ${BOSSES[boss].order}…`);
    worker.onmessage = ({ data }: MessageEvent<StartReply>) => {
      if (data.kind === 'progress') return setProgress(data);
      if (data.kind === 'point') {
        known.set(keyOf({ profile, boss: data.point.boss, moment: data.point.moment }), data.point);
        return;
      }
      stop();
      const point = known.get(keyOf(request));
      if (point) load(point);
      else onStatus('Le robot ne bat pas ce Boss avec ce profil');
    };
    worker.onerror = () => {
      stop();
      onStatus('La simulation a échoué : voir la console');
    };
    worker.postMessage(request);
  };

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] font-black uppercase tracking-wider text-[#cbb3eb] flex items-center gap-1">
        <Bot className="w-3 h-3" />
        <span>Points de départ</span>
      </div>

      {hasOwnGame() && (
        <button
          type="button"
          onClick={() => {
            stop();
            onStatus(onReturnToOwnGame() ? 'Ta partie est de retour' : 'Ta partie mise de côté est illisible');
          }}
          className="w-full h-9 rounded-lg bg-[#274523] border border-[#6ad455] text-xs font-black text-[#dcffd4] inline-flex items-center justify-center gap-1.5 active:scale-95"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>Reprendre ma partie</span>
        </button>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {PROFILE_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            title={PROFILES[id].hint}
            onClick={() => setProfile(id)}
            className={choiceClass(profile === id)}
          >
            {PROFILES[id].name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {MOMENTS.map(({ id, name }) => (
          <button key={id} type="button" onClick={() => setMoment(id)} className={choiceClass(moment === id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {BOSS_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            disabled={pending !== null}
            title={BOSSES[id].shortName}
            onClick={() => start(id)}
            className={`h-8 rounded-lg border text-[11px] font-black active:scale-95 disabled:opacity-40 ${
              known.has(keyOf({ profile, boss: id, moment }))
                ? 'bg-[#eb9828] border-[#ffe0a8] text-[#2b1705]'
                : 'bg-[#422810] border-[#eb9828] text-[#ffe0a8]'
            } ${pending === id ? 'animate-pulse disabled:opacity-100' : ''}`}
          >
            {BOSSES[id].order}
          </button>
        ))}
      </div>
      {pending && (
        <div className="flex items-center gap-2 text-[11px] font-black text-[#ffe0a8]">
          <div className="flex-1 h-2 rounded-full bg-black/40 overflow-hidden">
            <div
              className="h-full bg-[#eb9828]"
              style={{ width: `${Math.min(100, ((progress?.wave ?? 0) / BOSSES[pending].wave) * 100)}%` }}
            />
          </div>
          <span>{progress ? `Vague ${progress.wave}, jour ${Math.floor(progress.clock / DAY) + 1}` : 'Départ…'}</span>
          <button
            type="button"
            aria-label="Arrêter"
            onClick={() => {
              stop();
              onStatus('Simulation arrêtée');
            }}
            className="w-6 h-6 rounded-lg bg-black/30 border border-white/15 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
