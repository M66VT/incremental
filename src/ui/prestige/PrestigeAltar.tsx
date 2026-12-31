import { useState } from 'react';
import { getAmberIconUrl, getBossIconUrl, getMenuIconUrl, getPearlIconUrl, getGoldIconUrl } from '../../canvas/menuIcons';
import { getSpriteDataUrl } from '../../canvas/sprites';
import { BOSS_ORDER, MAX_BOSS_STARS, getWaveCrops } from '../../engine/config';
import { formatDecimal, formatNumber } from '../../engine/format';
import {
  canPrestige,
  getBossStarCount,
  getGlowChange,
  getPendingAmberBreakdown,
  getPrestigeCall,
  getRememberedLevels,
  getTrophyMultiplier,
  hasAmberCrown,
  isHiveUnlocked,
  isMarketUnlocked,
  isMillUnlocked,
  isPrestigeWorthwhile,
  isShopUnlocked,
} from '../../engine/simulation';
import type { GameState } from '../../engine/types';
import { InfoToggle } from '../shared/InfoToggle';
import { ArrowRight, Check, ChevronsUp, Crown, Reset, Sparkles, Sprout, Star, Swords, type PixelIcon } from '../shared/icons';
import { formatGlowDamage, formatGlowHarvest } from './glow';

interface GlowLineProps {
  Icon: PixelIcon;
  label: string;
  before: number;
  after: number;
  tone: string;
  format: (multiplier: number) => string;
}

function GlowLine({ Icon, label, before, after, format, tone }: GlowLineProps) {
  return (
    <div className="flex items-center gap-2 tabular-nums">
      <Icon aria-label={label} className={`w-5 h-5 shrink-0 ${tone}`} />
      <span className="flex-1 text-right text-[13px] font-black text-[var(--ui-text-sub)]">
        {format(before)}
      </span>
      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--ui-text-muted)]" />
      <span className="flex-1 text-[17px] font-black leading-none text-[var(--ui-text-gain)]">
        {format(after)}
      </span>
    </div>
  );
}

interface FateIcon {
  label: string;
  url: string;
}

/** A row of places and resources that share the same fate. */
function FateRow({ title, tone, Icon, items }: { title: string; tone: string; Icon: PixelIcon; items: FateIcon[] }) {
  return (
    <div className="flex items-start gap-2">
      <Icon aria-label={title} className={`w-4 h-4 mt-1 shrink-0 ${tone}`} />
      <ul className="flex flex-wrap gap-x-2 gap-y-1">
        {items.map(({ label, url }) => (
          <li key={label} className="flex items-center gap-1 text-[10px] font-extrabold">
            <img src={url} alt="" aria-hidden="true" className="w-5 h-5 pixelated" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function getLost(state: GameState): FateIcon[] {
  const crops = getWaveCrops(state.currentWave);
  const kept = getRememberedLevels(state);
  return [
    { label: 'Récoltes', url: getSpriteDataUrl(crops[crops.length - 1]) },
    { label: kept > 0 ? `Établi (${kept} niv. gardés)` : 'Établi', url: getMenuIconUrl('bench') },
    { label: 'Niveau et vague', url: getMenuIconUrl('stats') },
  ];
}

function getKept(state: GameState): FateIcon[] {
  return [
    { label: 'Prestige', url: getAmberIconUrl() },
    { label: 'Boss', url: getBossIconUrl(state.defeatedBosses[state.defeatedBosses.length - 1]) },
    ...(isShopUnlocked(state) ? [{ label: 'Boutique', url: getPearlIconUrl() }] : []),
    ...(isHiveUnlocked(state) ? [{ label: 'Ruche', url: getMenuIconUrl('hive') }] : []),
    ...(isMillUnlocked(state) ? [{ label: 'Moulin', url: getMenuIconUrl('mill') }] : []),
    ...(isMarketUnlocked(state) ? [{ label: 'Or', url: getGoldIconUrl() }] : []),
  ];
}

/** What a Prestige gives now: Amber, then Amber's Glow before and after. */
export function PrestigeAltar({ state, onPerformPrestige }: { state: GameState; onPerformPrestige: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const change = getGlowChange(state);
  const breakdown = getPendingAmberBreakdown(state);
  const ready = canPrestige(state);
  const worthwhile = isPrestigeWorthwhile(state);
  const pull = getPrestigeCall(state);
  const stars = getBossStarCount(state);
  const amberIcon = getAmberIconUrl();

  return (
    <div className={`ui-card ui-altar p-3 space-y-3 ${worthwhile ? 'is-calling' : ''}`}>
      <div className="flex items-center gap-2">
        <img
          src={amberIcon}
          alt="Ambre à gagner"
          className={`w-10 h-10 pixelated shrink-0 ${worthwhile ? 'animate-amber-beat' : ''}`}
        />
        <span className="flex-1 min-w-0 truncate font-title text-[34px] leading-none tabular-nums text-[#8a4a08]">
          +{formatNumber(change.amber)}
        </span>
        {breakdown.ripeness < 1 && (
          <span className="shrink-0 text-[11px] font-black tabular-nums text-[var(--ui-text-sub)]">
            mûr à {Math.floor(breakdown.ripeness * 100)} %
          </span>
        )}
        <InfoToggle
          open={showHelp}
          onToggle={() => setShowHelp((v) => !v)}
          label="Calcul du gain d’Ambre"
        />
      </div>

      {showHelp && (
        <div className="ui-well px-2.5 py-2 text-[11px] font-bold space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span>Nouvelles vagues</span>
            <span className="font-black">+{formatNumber(breakdown.newPart)}</span>
          </div>
          {state.harvestedDepth > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span>Vagues déjà récompensées</span>
              <span className="font-black">+{formatNumber(breakdown.knownPart)}</span>
            </div>
          )}
          {breakdown.bonusPct > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span>Bonus d’Ambre</span>
              <span className="font-black">+{formatDecimal(breakdown.bonusPct)} %</span>
            </div>
          )}
          {breakdown.nextWaveGain !== null && (
            <div className="flex items-center justify-between gap-2 text-[var(--ui-text-gain)]">
              <span>Avec la Vague {state.maxWaveUnlocked + 1}</span>
              <span className="font-black">+{formatNumber(breakdown.nextWaveGain)}</span>
            </div>
          )}
          <p className="pt-0.5 text-[10.5px] leading-snug text-[var(--ui-text-sub)]">
            Les vagues déjà récompensées redonnent leur Ambre en mûrissant, jour et nuit. Tout l’Ambre gagné
            nourrit l’Aura, même une fois dépensé.
          </p>
        </div>
      )}

      <div className="ui-well px-3 py-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-title text-[17px] leading-none">Aura d’Ambre</span>
          <span
            className={`px-1.5 py-0.5 rounded-[3px] text-[11px] font-black tabular-nums ${
              worthwhile ? 'bg-[#2a8c4a] text-white' : 'bg-[#24160d]/15'
            }`}
          >
            ×{formatDecimal(change.gain)}
          </span>
        </div>
        <GlowLine
          Icon={Swords}
          label="Dégâts"
          before={change.before.damage}
          after={change.after.damage}
          format={formatGlowDamage}
          tone="text-[#992519]"
        />
        <GlowLine
          Icon={Sprout}
          label="Récolte"
          before={change.before.harvest}
          after={change.after.harvest}
          format={formatGlowHarvest}
          tone="text-[#1f6118]"
        />
        <div
          role="meter"
          aria-label="Intérêt d’un Prestige maintenant"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pull * 100)}
          className="h-2 rounded-[2px] bg-[#24160d]/20 overflow-hidden"
        >
          <div
            className={`h-full transition-all duration-300 ${worthwhile ? 'bg-[#3f9c26]' : 'bg-[#d98213]'}`}
            style={{ width: `${pull * 100}%` }}
          />
        </div>
      </div>

      {confirming && (
        <div className="space-y-2">
          <FateRow title="Repart de zéro" tone="text-[#992519]" Icon={Reset} items={getLost(state)} />
          <FateRow title="Conservé" tone="text-[#1f6118]" Icon={Check} items={getKept(state)} />
        </div>
      )}

      {confirming ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="ui-btn ui-btn-wood flex-1 min-h-[46px] text-xs"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              onPerformPrestige();
            }}
            className="ui-btn ui-btn-amber flex-[1.6] min-h-[46px] text-xs flex items-center justify-center gap-1.5"
          >
            <Reset className="w-4 h-4" />
            <span>Recommencer</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={!ready}
          onClick={() => setConfirming(true)}
          className={`ui-btn w-full min-h-[48px] text-[13px] flex items-center justify-center gap-2 ${
            !ready ? 'ui-btn-muted' : worthwhile ? 'ui-btn-amber animate-amber-call' : 'ui-btn-wood'
          }`}
        >
          {worthwhile ? <ChevronsUp className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          <span>Prestige</span>
        </button>
      )}

      {stars > 0 && (
        <div
          title="Dégâts, pour toujours"
          className="flex items-center justify-center gap-1.5 text-[11px] font-black tabular-nums text-[var(--ui-text-sub)]"
        >
          <Star aria-label="Étoiles de Boss" className="w-4 h-4 text-[#c97a12]" />
          <span>
            {stars}/{BOSS_ORDER.length * MAX_BOSS_STARS}
          </span>
          {hasAmberCrown(state) && (
            <Crown aria-label="Couronne d’Ambre" className="w-4 h-4 text-[#c97a12]" />
          )}
          <Swords aria-label="Dégâts" className="w-3.5 h-3.5 ml-1.5" />
          <span className="text-[var(--ui-text-gain)]">×{formatDecimal(getTrophyMultiplier(state))}</span>
        </div>
      )}
    </div>
  );
}
