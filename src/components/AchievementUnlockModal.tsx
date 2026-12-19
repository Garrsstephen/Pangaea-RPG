import { PendingAchievementUnlock } from '../data/achievementData';
import { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import { PixelTrophyIcon, PixelXpSparkleIcon } from './PixelUiIcons';

interface AchievementUnlockModalProps {
  unlock: PendingAchievementUnlock | null;
  queueRemainingCount: number;
  onAcknowledge: () => void;
}

export function AchievementUnlockModal({
  unlock,
  queueRemainingCount,
  onAcknowledge,
}: AchievementUnlockModalProps) {
  if (!unlock) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06080D]/72 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Achievement Unlocked"
    >
      <div className="w-full max-w-[400px] rpg-frame-bronze rounded-xl p-5 text-center space-y-4">
        <div className="flex items-center justify-center">
          {unlock.spriteId ? (
            <div className="w-16 h-16 rounded-xl rpg-panel-recessed border-[#C084FC]/70 flex items-center justify-center shadow-lg">
              <PixelSprite sprite={unlock.spriteId as SpriteKey} size={50} />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-xl rpg-panel-recessed border-[#D4A24C]/80 flex items-center justify-center shadow-lg">
              <PixelTrophyIcon className="w-8 h-8" />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] text-balance leading-snug tracking-wide">
            Achievement Unlocked: {unlock.title}!
          </p>
          <p className="text-sm font-mono font-bold text-[#E9D5FF] flex items-center justify-center gap-1.5 tabular-nums">
            <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
            <span>Reward: {unlock.rewardSouls.toLocaleString()} Souls</span>
          </p>
          {unlock.subtitle && (
            <p className="text-xs text-[#9AA4B2] pt-0.5">{unlock.subtitle}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onAcknowledge}
          className="w-full min-h-[42px] px-4 py-2 rounded-lg rpg-btn-bronze font-bold text-sm transition-transform active:scale-95 cursor-pointer"
        >
          {queueRemainingCount > 0 ? `Okay (${queueRemainingCount} more)` : 'Okay'}
        </button>
      </div>
    </div>
  );
}
