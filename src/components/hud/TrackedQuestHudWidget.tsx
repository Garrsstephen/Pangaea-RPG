import { Pin, Sparkles, X } from '@/src/components/LucideIcons';
import {
  TrackedQuestHudSnapshot,
  resolveTrackedQuestHudSnapshot,
} from '../../data/questData';
import { HeroBuildState } from '../../types/game';
import { PixelSprite } from '../PixelSprite';

interface TrackedQuestHudWidgetProps {
  hero: HeroBuildState;
  compact?: boolean;
  onOpenTrackedQuest: (snapshot: TrackedQuestHudSnapshot) => void;
  onClaimTrackedQuest?: (snapshot: TrackedQuestHudSnapshot) => void;
  onUnpinQuest: () => void;
}

export function TrackedQuestHudWidget({
  hero,
  compact = false,
  onOpenTrackedQuest,
  onClaimTrackedQuest,
  onUnpinQuest,
}: TrackedQuestHudWidgetProps) {
  const snapshot = resolveTrackedQuestHudSnapshot(hero);
  if (!snapshot) return null;

  const isReady = snapshot.isReadyToTurnIn;

  return (
    <aside
      aria-label="Pinned Quest Tracker"
      className={`pointer-events-auto rounded-lg rpg-frame-stone border transition-colors shadow-xl ${
        isReady
          ? 'border-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.22)]'
          : 'border-[#D4A24C]/55'
      } ${compact ? 'w-[min(238px,100%)] px-2.5 py-2' : 'w-[min(286px,100%)] px-3 py-2.5'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenTrackedQuest(snapshot)}
          className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer group"
          title="Open quest details"
        >
          <div
            className="w-8 h-8 rounded-md bg-[#0B0F17] border flex items-center justify-center shrink-0 mt-0.5"
            style={{ borderColor: isReady ? 'rgba(52, 211, 153, 0.8)' : `${snapshot.accentHex}88` }}
          >
            <PixelSprite sprite={snapshot.sprite} size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider leading-none">
              <Pin className="w-2.5 h-2.5 text-[#D4A24C] shrink-0" />
              <span className={isReady ? 'text-emerald-300 font-bold' : 'text-[#D4A24C] font-bold'}>
                {isReady ? 'Ready to Turn In' : snapshot.subtitle}
              </span>
              <span className="text-[#64748B]">·</span>
              <span className="text-[#94A3B8] truncate">{snapshot.regionLabel}</span>
            </div>
            <p className="text-xs font-bold text-[#F6E2B3] group-hover:text-white leading-snug truncate mt-0.5">
              {snapshot.title}
            </p>
            <p className="text-[10.5px] text-[#CBD5E1] leading-snug line-clamp-2 mt-0.5">
              {snapshot.objectiveText}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onUnpinQuest}
          aria-label="Unpin tracked quest from HUD"
          title="Unpin quest"
          className="w-6 h-6 rounded rpg-btn-stone text-[#94A3B8] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Live Counter & Progress Bar */}
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
          <span className={isReady ? 'text-emerald-300 font-bold' : 'text-[#9AA4B2]'}>
            {snapshot.isCompleted
              ? 'Completed'
              : isReady
                ? 'Objective Complete'
                : 'Live Progress'}
          </span>
          <span className={isReady ? 'text-emerald-200 font-bold' : 'text-[#F6E2B3] font-bold'}>
            {snapshot.currentCount} / {snapshot.targetCount}
          </span>
        </div>

        <div className="w-full h-1.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isReady || snapshot.isCompleted
                ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                : 'bg-gradient-to-r from-[#D4A24C] to-[#FDE68A]'
            }`}
            style={{ width: `${snapshot.progressPct}%` }}
          />
        </div>
      </div>

      {/* Instant Claim Reward Action when Ready to Turn In */}
      {isReady && onClaimTrackedQuest && (
        <button
          type="button"
          onClick={() => onClaimTrackedQuest(snapshot)}
          className="mt-2 w-full min-h-[32px] px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 border border-emerald-200/80 text-[#05130E] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[0_0_14px_rgba(52,211,153,0.35)]"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Claim Reward</span>
        </button>
      )}
    </aside>
  );
}
