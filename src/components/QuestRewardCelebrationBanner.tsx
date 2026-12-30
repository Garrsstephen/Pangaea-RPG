import { useEffect, useState } from 'react';
import { Award, Coins, Flame, Package, Sparkles, X } from '@/src/components/LucideIcons';
import { SpriteKey } from '../utils/pixelSprites';
import { formatNumber } from '../utils/formatNumber';
import { PixelSprite } from './PixelSprite';

export interface QuestRewardCelebrationData {
  id: string;
  headline: string;
  questTitle: string;
  giverName: string;
  regionLabel: string;
  sprite: SpriteKey;
  isGrandFinale?: boolean;
  xpGained: number;
  goldGained: number;
  soulsGained: number;
  itemRewards: string[];
  leveledUpTo?: number;
  nextStageHint?: string;
}

interface QuestRewardCelebrationBannerProps {
  celebration: QuestRewardCelebrationData | null;
  onDismiss: () => void;
}

export function QuestRewardCelebrationBanner({
  celebration,
  onDismiss,
}: QuestRewardCelebrationBannerProps) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!celebration) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 'Enter') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [celebration, onDismiss]);

  useEffect(() => {
    if (!celebration || paused) return;
    const timer = window.setTimeout(onDismiss, celebration.isGrandFinale ? 9500 : 7200);
    return () => window.clearTimeout(timer);
  }, [celebration, paused, onDismiss]);

  if (!celebration) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="fixed top-[max(5.75rem,calc(env(safe-area-inset-top)+5.1rem))] sm:top-24 left-1/2 -translate-x-1/2 z-[65] w-[min(540px,calc(100vw-20px))] pointer-events-auto animate-fadeIn"
    >
      <div
        className={`rpg-frame-bronze rounded-2xl overflow-hidden border-2 shadow-[0_14px_50px_rgba(0,0,0,0.75)] ${
          celebration.isGrandFinale
            ? 'border-amber-300/90 shadow-[0_0_40px_rgba(251,191,36,0.32)]'
            : 'border-emerald-400/85 shadow-[0_0_34px_rgba(52,211,153,0.28)]'
        }`}
      >
        {/* Top Luminous Banner Bar */}
        <div
          className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 ${
            celebration.isGrandFinale
              ? 'bg-gradient-to-r from-[#2B1F0C] via-[#3A280E] to-[#1D160B] border-amber-300/35'
              : 'bg-gradient-to-r from-[#0C261E] via-[#11352A] to-[#0D1E19] border-emerald-400/30'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Award
              className={`w-4 h-4 shrink-0 ${
                celebration.isGrandFinale ? 'text-amber-300' : 'text-emerald-300'
              }`}
            />
            <span
              className={`text-[11px] font-mono font-extrabold uppercase tracking-widest truncate ${
                celebration.isGrandFinale ? 'text-amber-200' : 'text-emerald-200'
              }`}
            >
              {celebration.headline}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss quest reward celebration"
            className="w-7 h-7 rounded-full rpg-close-circle flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body with NPC Portrait + Itemized Rewards */}
        <div className="p-4 bg-[#101520]/98 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-13 h-13 rounded-xl bg-[#090D14] border-2 flex items-center justify-center shrink-0 ${
                celebration.isGrandFinale ? 'border-amber-300/80' : 'border-emerald-400/75'
              }`}
            >
              <PixelSprite
                sprite={celebration.sprite}
                size={40}
                showAura={true}
                showSparkles={true}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-mono text-[#94A3B8] truncate">
                {celebration.giverName} · {celebration.regionLabel}
              </p>
              <h3 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug break-words">
                {celebration.questTitle}
              </h3>
              {celebration.leveledUpTo && (
                <p className="text-[11px] font-mono font-bold text-amber-300 mt-0.5">
                  Level Up! Reached Level {celebration.leveledUpTo}
                </p>
              )}
            </div>
          </div>

          {/* Itemized Rewards Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {celebration.xpGained > 0 && (
              <div className="rounded-lg bg-[#161D2C] border border-sky-400/35 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">XP</p>
                  <p className="text-xs font-mono font-bold text-sky-200 tabular-nums truncate">
                    +{formatNumber(celebration.xpGained)}
                  </p>
                </div>
              </div>
            )}

            {celebration.goldGained > 0 && (
              <div className="rounded-lg bg-[#161D2C] border border-amber-400/35 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Gold</p>
                  <p className="text-xs font-mono font-bold text-amber-200 tabular-nums truncate">
                    +{formatNumber(celebration.goldGained)}g
                  </p>
                </div>
              </div>
            )}

            {celebration.soulsGained > 0 && (
              <div className="rounded-lg bg-[#161D2C] border border-teal-400/35 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-teal-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Souls</p>
                  <p className="text-xs font-mono font-bold text-teal-200 tabular-nums truncate">
                    +{formatNumber(celebration.soulsGained)}
                  </p>
                </div>
              </div>
            )}

            {celebration.itemRewards.length > 0 && (
              <div className="rounded-lg bg-[#161D2C] border border-emerald-400/35 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Package className="w-4 h-4 text-emerald-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Items</p>
                  <p className="text-[11px] font-semibold text-emerald-200 leading-tight break-words">
                    {celebration.itemRewards.join(' · ')}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <p className="text-[11px] text-[#B8C4D4] leading-snug">
              {celebration.nextStageHint ?? 'Rewards added to your character.'}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 ${
                celebration.isGrandFinale
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#120D05]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-[#05130E]'
              }`}
            >
              Claimed · Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
