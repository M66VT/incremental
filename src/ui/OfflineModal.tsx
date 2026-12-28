import {
  getBeeIconUrl,
  getButterflyIconUrl,
  getMenuIconUrl,
  getMillGoodIconUrl,
  getPearlIconUrl,
} from '../canvas/menuIcons';
import { getSpriteDataUrl } from '../canvas/sprites';
import { BASE_PEARL_CHARGES, OFFLINE_MAX_SECONDS, SHOP_UPGRADES } from '../engine/config';
import { formatDuration, formatNumber } from '../engine/format';
import type { OfflineSummary } from '../engine/types';
import { Clock, Moon, Sparkles, Sprout, TrendingUp } from './shared/icons';

interface OfflineModalProps {
  summary: OfflineSummary | null;
  reducedMotion: boolean;
  onClaimPearlsAndClose: () => void;
  onClose: () => void;
}

export function OfflineModal({
  summary,
  reducedMotion,
  onClaimPearlsAndClose,
  onClose,
}: OfflineModalProps) {
  if (!summary) return null;

  const pearlIcon = getPearlIconUrl();
  const maxPossiblePearls = BASE_PEARL_CHARGES + SHOP_UPGRADES.shop_capacity.maxLevel;
  const vialFull = summary.pearlChargesAfter >= summary.maxPearlCharges;
  const canUpgradeVial = summary.maxPearlCharges < maxPossiblePearls;
  const hasCropsOrXp =
    summary.cropsGained.wheat > 0 ||
    summary.wheatMilled > 0 ||
    summary.cropsGained.apple > 0 ||
    summary.millGoodsCrafted.flour > 0 ||
    summary.millGoodsCrafted.bread > 0 ||
    summary.xpGained > 0 ||
    summary.wavesUnlocked > 0 ||
    summary.butterfliesWaiting > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Progression hors ligne"
      className={`absolute inset-0 z-50 bg-[#140c07]/82 backdrop-blur-[2px] flex items-center justify-center p-3 ${
        reducedMotion ? '' : 'animate-page-enter'
      }`}
    >
      <div className="w-full max-w-[360px] max-h-[88dvh] flex flex-col ui-ledger-sheet border-2 border-[#24160d] rounded-[3px] shadow-[0_4px_0_#1a0d06] overflow-hidden">
        {/* Header */}
        <header className="ui-ledger-header px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-[3px] bg-[#24160d] flex items-center justify-center shrink-0">
              <Moon className="w-4 h-4 text-[#e4d1af]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black uppercase tracking-wider text-[var(--ui-text-main)] leading-tight truncate">
                Hors Ligne
              </h2>
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[var(--ui-text-sub)] tabular-nums">
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  {formatDuration(summary.elapsedSeconds)}
                  {summary.wasCapped
                    ? ` (max ${formatDuration(OFFLINE_MAX_SECONDS)})`
                    : ''}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="p-3 space-y-2.5 overflow-y-auto mobile-scroll">
          {/* Dew Vial Stacking Section */}
          <div className="ui-well p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={pearlIcon}
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 pixelated shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#0e5a75]">
                    Rosée
                  </div>
                  <div className="text-xs font-black text-[var(--ui-text-main)] tabular-nums">
                    {summary.pearlsStacked > 0 ? (
                      <span className="text-[#0e5a75]">
                        +{formatNumber(summary.pearlsStacked)} en fiole
                      </span>
                    ) : vialFull ? (
                      <span>Fiole pleine</span>
                    ) : (
                      <span>En cours</span>
                    )}
                  </div>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-[2px] text-[10px] font-black tabular-nums shrink-0 border-2 border-[#24160d] ${
                  vialFull
                    ? 'bg-[#0e5a75] text-[#f2e5cb]'
                    : 'bg-[var(--ui-card-bg)] text-[var(--ui-text-main)]'
                }`}
              >
                {summary.pearlChargesAfter}/{summary.maxPearlCharges}
              </span>
            </div>

            {vialFull && canUpgradeVial && (
              <div className="text-[10px] font-bold text-[var(--ui-text-sub)]">
                Boutique : Réserve max ×{maxPossiblePearls}
              </div>
            )}
          </div>

          {/* Harvest & Progression Gains (Bee Active) */}
          {hasCropsOrXp && (
            <div className="grid grid-cols-2 gap-2">
              {(summary.cropsGained.wheat > 0 || summary.wheatMilled > 0) && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <img
                    src={getSpriteDataUrl('wheat')}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 pixelated shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">Blé</div>
                    <div className="text-xs font-black text-[var(--ui-text-gain)] tabular-nums truncate">
                      +{formatNumber(summary.cropsGained.wheat)}
                    </div>
                    {summary.wheatMilled > 0 && (
                      <div
                        title="Blé moulu par la Meule"
                        className="flex items-center gap-1 text-[10px] font-black text-[var(--ui-text-short)] tabular-nums"
                      >
                        <span>−{formatNumber(summary.wheatMilled)}</span>
                        <img
                          src={getMenuIconUrl('mill')}
                          alt="moulu"
                          className="w-3.5 h-3.5 pixelated shrink-0"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {summary.cropsGained.apple > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <img
                    src={getSpriteDataUrl('apple')}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 pixelated shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">Pommes</div>
                    <div className="text-xs font-black text-[#8f251b] tabular-nums truncate">
                      +{formatNumber(summary.cropsGained.apple)}
                    </div>
                  </div>
                </div>
              )}

              {summary.millGoodsCrafted.flour > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <img
                    src={getMillGoodIconUrl('flour')}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 pixelated shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">Farine</div>
                    <div className="text-xs font-black text-[#7a3c06] tabular-nums truncate">
                      +{formatNumber(summary.millGoodsCrafted.flour)}
                    </div>
                  </div>
                </div>
              )}

              {summary.millGoodsCrafted.bread > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <img
                    src={getMillGoodIconUrl('bread')}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 pixelated shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">Pain</div>
                    <div className="text-xs font-black text-[#7a3c06] tabular-nums truncate">
                      +{formatNumber(summary.millGoodsCrafted.bread)}
                    </div>
                  </div>
                </div>
              )}

              {summary.xpGained > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#52268f] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">
                      {summary.levelsGained > 0
                        ? `Niv.${summary.startLevel} → ${summary.endLevel}`
                        : 'XP'}
                    </div>
                    <div className="text-xs font-black text-[#52268f] tabular-nums truncate">
                      +{formatNumber(summary.xpGained)} XP
                    </div>
                  </div>
                </div>
              )}

              {summary.butterfliesWaiting > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <img
                    src={getButterflyIconUrl()}
                    alt=""
                    aria-hidden="true"
                    className="w-6 h-6 pixelated shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">
                      Papillon{summary.butterfliesWaiting > 1 ? 's' : ''}
                    </div>
                    <div className="text-xs font-black text-[#0e5a75] tabular-nums truncate">
                      {summary.butterfliesWaiting} à attraper
                    </div>
                  </div>
                </div>
              )}

              {summary.wavesUnlocked > 0 && (
                <div className="ui-well p-2 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#7a3c06] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-bold text-[var(--ui-text-sub)]">Vagues</div>
                    <div className="text-xs font-black text-[#7a3c06] tabular-nums truncate">
                      V.{summary.startWave} → V.{summary.endWave}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Naturally Matured Crops or Bee Teaser */}
          {!summary.beeActive && (
            <div className="ui-well p-2.5 space-y-1.5">
              {summary.plotsBloomed > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[var(--ui-text-gain)]">
                  <Sprout className="w-4 h-4 shrink-0" />
                  <span>
                    {summary.plotsBloomed} culture{summary.plotsBloomed > 1 ? 's' : ''} prête
                    {summary.plotsBloomed > 1 ? 's' : ''}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-[var(--ui-text-sub)] leading-snug">
                <img
                  src={getBeeIconUrl('reaper')}
                  alt=""
                  aria-hidden="true"
                  className="w-6 h-6 pixelated shrink-0"
                />
                <span>
                  <span className="font-black text-[#7a3c06]">Ruche</span> (Boss #4) : récolte hors
                  ligne
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <footer className="px-3 pb-3 pt-1 space-y-1.5 shrink-0">
          {summary.pearlChargesAfter > 0 ? (
            <>
              <button
                type="button"
                onClick={onClaimPearlsAndClose}
                className="ui-btn ui-btn-pearl w-full min-h-[44px] text-xs flex items-center justify-center gap-1.5"
              >
                <img src={pearlIcon} alt="" aria-hidden="true" className="w-4 h-4 pixelated" />
                <span>
                  Récolter la Rosée (+{formatNumber(summary.pearlChargesAfter)}) &amp; Jouer
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="ui-btn ui-btn-wood w-full min-h-[36px] text-[11px]"
              >
                Garder en fiole
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="ui-btn ui-btn-buy w-full min-h-[44px] text-xs"
            >
              Reprendre la récolte
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
