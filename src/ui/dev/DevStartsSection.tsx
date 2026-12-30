import { useEffect, useRef, useState } from 'react';
import { Bot, Undo2 } from 'lucide-react';
import type { StartingPoint, StartRequest } from '../../dev/balance/startingPoints';
import { PROFILE_ORDER, PROFILES, type ProfileId } from '../../dev/balance/targets';
import { hasOwnGame } from '../../dev/ownGame';
import { BOSS_ORDER, BOSSES } from '../../engine/config';
import { formatDuration } from '../../engine/format';
import type { BossId } from '../../engine/types';

/** A plain path, served by the dev server only: `new URL` would add the simulator to the build. */
const WORKER_PATH = '/src/dev/balance/startWorker.ts';
const MOMENTS = [
  { id: 'before', name: 'Avant le Boss' },
  { id: 'after', name: 'Après le Boss' },
] as const;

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
  const workerRef = useRef<Worker | null>(null);

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };
  useEffect(() => stop, []);

  const start = (boss: BossId) => {
    stop();
    const worker = new Worker(WORKER_PATH, { type: 'module' });
    workerRef.current = worker;
    setPending(boss);
    onStatus(`Le robot joue jusqu’au Boss ${BOSSES[boss].order}…`);
    const finish = (status: string) => {
      stop();
      setPending(null);
      onStatus(status);
    };
    worker.onmessage = ({ data }: MessageEvent<StartingPoint | null>) => {
      if (!data) return finish('Le robot ne bat pas ce Boss avec ce profil');
      const loaded = onLoadStart(data.save);
      const day = Math.floor(data.clock / 86_400) + 1;
      finish(
        loaded
          ? `Boss ${BOSSES[boss].order} : jour ${day}, ${formatDuration(data.t)} de jeu`
          : 'Partie non chargée : ta partie n’a pas pu être mise de côté',
      );
    };
    worker.onerror = () => finish('La simulation a échoué : voir la console');
    const request: StartRequest = { profile, boss, moment };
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
            setPending(null);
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
      <div className="grid grid-cols-4 gap-1.5">
        {BOSS_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            disabled={pending !== null}
            title={BOSSES[id].shortName}
            onClick={() => start(id)}
            className={`h-8 rounded-lg bg-[#422810] border border-[#eb9828] text-[11px] font-black text-[#ffe0a8] active:scale-95 disabled:opacity-40 ${
              pending === id ? 'animate-pulse disabled:opacity-100' : ''
            }`}
          >
            Boss {BOSSES[id].order}
          </button>
        ))}
      </div>
    </div>
  );
}
