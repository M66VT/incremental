import { ArrowRight, Sparkles, X } from 'lucide-react';
import type { GameState } from '../engine/types';
import type { MenuScreenId } from './MenuOverlay';

interface OnboardingGuideProps {
  state: GameState;
  onJumpTo: (screen: MenuScreenId) => void;
  onDismiss: () => void;
}

interface GuideStep {
  step: number;
  text: string;
  ctaLabel?: string;
  targetScreen?: MenuScreenId;
}

function getActiveGuideStep(state: GameState): GuideStep | null {
  const { currentRun, allRun, settings } = state;
  if (settings.onboardingDismissed) return null;
  if (allRun.totalAscensions > 0 || allRun.obeliskLevel >= 2) return null;

  if (allRun.totalLifetimeHarvests < 3) {
    return {
      step: 1,
      text: 'Touche ou maintiens la parcelle pour arroser et récolter tes 3 premiers Épis.',
    };
  }

  const totalEarlyUpgrades =
    currentRun.benchLevels.scythe +
    currentRun.benchLevels.watering +
    currentRun.benchLevels.harvest_yield;
  if (totalEarlyUpgrades < 4) {
    return {
      step: 2,
      text: 'Dépense ton Blé à l’Établi (+2 % / niv.) pour monter progressivement ta Faux.',
      ctaLabel: 'Établi',
      targetScreen: 'bench',
    };
  }

  if (allRun.obeliskLevel === 0) {
    return {
      step: 3,
      text: 'Défie le Boss #1 (Menhir du Sillon) pour débloquer le Moulin et l’Averse !',
      ctaLabel: 'Boss #1',
      targetScreen: 'obelisk',
    };
  }

  if (allRun.obeliskLevel === 1) {
    return {
      step: 4,
      text: 'Mouds ta 1ère Farine au Moulin puis défie le Boss #2 pour ouvrir le Marché !',
      ctaLabel: 'Moulin',
      targetScreen: 'mill',
    };
  }

  return null;
}

export function OnboardingGuide({ state, onJumpTo, onDismiss }: OnboardingGuideProps) {
  const guide = getActiveGuideStep(state);
  if (!guide) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#3d291a] border-b border-[#8c643e] px-2.5 py-1.5 flex items-center gap-2 text-[#fff4dc] shrink-0"
    >
      <Sparkles className="w-3.5 h-3.5 text-[#ffd24d] shrink-0" aria-hidden="true" />
      <p className="flex-1 min-w-0 text-[11px] font-bold leading-snug">
        <span className="text-[#ffd24d] font-black mr-1">{guide.step}/4</span>
        {guide.text}
      </p>
      {guide.ctaLabel && guide.targetScreen && (
        <button
          type="button"
          onClick={() => onJumpTo(guide.targetScreen!)}
          className="shrink-0 h-6 px-2 rounded-md bg-[#f4c84b] hover:bg-[#ffe073] text-[#2b1a0c] text-[10px] font-black inline-flex items-center gap-0.5 active:scale-95 transition"
        >
          <span>{guide.ctaLabel}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Masquer le guide de démarrage"
        className="shrink-0 w-6 h-6 rounded-md bg-black/25 hover:bg-black/40 text-[#d9c2a3] flex items-center justify-center active:scale-95 transition"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
