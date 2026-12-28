import { useState } from 'react';
import { getBeeIconUrl, getMenuIconUrl } from '../canvas/menuIcons';
import { BEE_MAX_LEVEL, BEE_ORDER, BEES } from '../engine/config';
import { formatNumber } from '../engine/format';
import {
  getActiveBossId,
  getBeeActionIntervalAtLevel,
  getBeeDamagePctAtLevel,
  getBeeXpForNextLevel,
  isBossUnlocked,
  isHiveUnlocked,
} from '../engine/simulation';
import type { BeeId, BossId, GameState } from '../engine/types';
import { InfoToggle } from './shared/InfoToggle';
import { PlaceScene } from './shared/PlaceScene';
import { RunStatusLabel, RunToggleButton } from './shared/RunControl';
import { Lock, Swords, Timer } from './shared/icons';

interface HiveScreenProps {
  state: GameState;
  onToggleBee: (id: BeeId) => void;
  onGoToBoss: (bossId: BossId) => void;
}

function formatSecFr(sec: number): string {
  return `${Number.isInteger(sec) ? String(sec) : sec.toFixed(1).replace('.', ',')} s`;
}

export function HiveScreen({ state, onToggleBee, onGoToBoss }: HiveScreenProps) {
  const [showInfo, setShowInfo] = useState(false);
  const unlocked = isHiveUnlocked(state);
  const hiveIcon = getMenuIconUrl('hive');

  if (!unlocked) {
    const crowUnlocked = isBossUnlocked(state, 'golden_crow');
    const nextBoss = crowUnlocked ? 'golden_crow' : getActiveBossId(state);

    return (
      <div className="space-y-3 pt-1 pb-4">
        <div className="ui-card p-4 text-center space-y-3">
          <div className="ui-well w-14 h-14 mx-auto flex items-center justify-center">
            <img
              src={hiveIcon}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 pixelated opacity-80"
            />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--ui-text-main)]">Ruche</h3>
            <div className="inline-flex items-center gap-1 text-xs font-black text-[#9c5a08]">
              <Lock className="w-3.5 h-3.5" />
              <span>Boss #4 · Corbeau Doré</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToBoss(nextBoss)}
            className="ui-btn ui-btn-danger w-full min-h-[42px] text-xs flex items-center justify-center gap-1.5"
          >
            <Swords className="w-4 h-4" />
            <span>Affronter</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pt-0.5 pb-4">
      <PlaceScene
        place="hive"
        activity={BEE_ORDER.filter((id) => state.bees[id].deployed).length}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="ui-toolbar flex items-center justify-between gap-2">
        <span className="text-[11px] font-black">
          Essaim · {BEE_ORDER.filter((id) => state.bees[id].deployed).length}/{BEE_ORDER.length}
        </span>
        <InfoToggle
          open={showInfo}
          onToggle={() => setShowInfo((v) => !v)}
          label="Fonctionnement de la Ruche"
        />
      </div>

      {showInfo && (
        <div className="ui-well px-2.5 py-2 text-[10.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
          XP automatique à chaque action (même hors ligne). Les niveaux d’abeilles sont conservés au
          Prestige.
        </div>
      )}

      <div className="space-y-2">
        {BEE_ORDER.map((id) => {
          const cfg = BEES[id];
          const bee = state.bees[id];

          if (!bee.unlocked) {
            return (
              <div key={id} className="ui-card p-2.5 opacity-75">
                <div className="flex items-center gap-2.5">
                  <div className="ui-well w-10 h-10 shrink-0 flex items-center justify-center">
                    <img
                      src={getBeeIconUrl(id)}
                      alt=""
                      aria-hidden="true"
                      className="w-7 h-7 pixelated opacity-55 grayscale-[45%]"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[var(--ui-text-main)] truncate">
                      {cfg.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-[#24160d] text-[9.5px] font-black text-[#f2e5cb] shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{cfg.unlockHint ?? 'À venir'}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          }

          const maxed = bee.level >= BEE_MAX_LEVEL;
          const xpNeed = getBeeXpForNextLevel(bee.level);
          const xpPct = maxed ? 100 : Math.min(100, Math.round((bee.xp / Math.max(1, xpNeed)) * 100));
          const dmgPct = getBeeDamagePctAtLevel(bee.level);
          const nextDmgPct = maxed ? null : getBeeDamagePctAtLevel(bee.level + 1);
          const interval = getBeeActionIntervalAtLevel(bee.level);
          const nextInterval = maxed ? null : getBeeActionIntervalAtLevel(bee.level + 1);

          return (
            <div key={id} className={`ui-card p-2.5 space-y-2 ${bee.deployed ? 'is-afford' : ''}`}>
              <div className="flex items-center gap-2.5">
                <div className="ui-well w-10 h-10 shrink-0 flex items-center justify-center">
                  <img
                    src={getBeeIconUrl(id)}
                    alt=""
                    aria-hidden="true"
                    className="w-7 h-7 pixelated"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[var(--ui-text-main)] truncate">
                      {cfg.name}
                    </span>
                    <span className="text-[10px] font-black text-[#8a5209] tabular-nums shrink-0">
                      Niv.{bee.level}/{BEE_MAX_LEVEL}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] font-black tabular-nums whitespace-nowrap">
                    <span className="text-[#8a5209]">
                      <Swords aria-label="Dégâts" className="inline w-2.5 h-2.5 mr-0.5" />
                      {dmgPct}%
                      {nextDmgPct !== null && (
                        <span className="text-[var(--ui-text-gain)]"> &gt; {nextDmgPct}%</span>
                      )}
                    </span>
                    <span className="text-[#0f6885]">
                      <Timer aria-label="Cadence" className="inline w-2.5 h-2.5 mr-0.5" />
                      {formatSecFr(interval)}
                      {nextInterval !== null && (
                        <span className="text-[var(--ui-text-gain)]">
                          {' '}
                          &gt; {formatSecFr(nextInterval)}
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-[5px] rounded-[2px] bg-[#24160d]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#6d35b8] transition-all duration-200"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-bold text-[#6332a8] tabular-nums shrink-0">
                      {maxed ? 'MAX' : `${formatNumber(bee.xp)}/${formatNumber(xpNeed)}`}
                    </span>
                  </div>
                </div>

                <div className="w-[82px] shrink-0 flex flex-col items-center gap-1">
                  <RunStatusLabel
                    status={bee.deployed ? 'running' : 'stopped'}
                    label={bee.deployed ? 'Au travail' : 'Au repos'}
                  />
                  <RunToggleButton
                    active={bee.deployed}
                    startLabel="Envoyer"
                    stopLabel="Rappeler"
                    target={cfg.name}
                    className="w-full h-9 text-[10.5px]"
                    onToggle={() => onToggleBee(id)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
