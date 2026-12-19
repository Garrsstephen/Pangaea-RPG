import { useEffect, useRef, useState } from 'react';
import {
  UnifiedModifierSymbol,
  UnifiedStatusSymbol,
  type UnifiedStatusSymbolId,
} from './EffectSymbolIcon';

export interface StatusBadgeItem {
  id: string;
  kind: 'status' | 'buff' | 'debuff';
  label: string;
  shortLabel?: string;
  accentHex: string;
  statusIcon?: UnifiedStatusSymbolId;
  modifierDirection?: 'up' | 'down';
  stacks?: number;
  durationLabel?: string;
  isExpiringSoon?: boolean;
  isPermanent?: boolean;
  categoryLabel?: string;
  scalingLabel?: string;
  description: string;
}

interface StatusEffectBadgeBarProps {
  items: StatusBadgeItem[];
  maxVisible?: number;
  align?: 'left' | 'right' | 'center';
  popoverPlacement?: 'above' | 'below';
  compact?: boolean;
  ariaLabel?: string;
  onOpenFullDetails?: () => void;
  className?: string;
}

export function StatusEffectBadgeBar({
  items,
  maxVisible = 6,
  align = 'left',
  popoverPlacement = 'above',
  compact = false,
  ariaLabel = 'Active status effects',
  onOpenFullDetails,
  className = '',
}: StatusEffectBadgeBarProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pinnedId) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPinnedId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') setPinnedId(null);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [pinnedId]);

  // Clear pinned tooltip if that status expires mid-combat
  useEffect(() => {
    if (pinnedId && !items.some((i) => i.id === pinnedId)) {
      setPinnedId(null);
    }
    if (hoveredId && !items.some((i) => i.id === hoveredId)) {
      setHoveredId(null);
    }
  }, [items, pinnedId, hoveredId]);

  if (items.length === 0) return null;

  const visibleItems = items.slice(0, maxVisible);
  const hiddenCount = Math.max(0, items.length - visibleItems.length);
  const activeTooltipId = pinnedId ?? hoveredId;
  const activeItem = activeTooltipId
    ? visibleItems.find((i) => i.id === activeTooltipId) ?? null
    : null;

  const justifyClass =
    align === 'right'
      ? 'justify-end'
      : align === 'center'
        ? 'justify-center'
        : 'justify-start';

  const popoverAlignClass =
    align === 'right'
      ? 'right-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'left-0';

  const popoverPosClass =
    popoverPlacement === 'below' ? 'top-full mt-1.5' : 'bottom-full mb-1.5';

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={ariaLabel}
      className={`relative flex flex-wrap items-center gap-1 ${justifyClass} ${className}`}
    >
      {visibleItems.map((item) => {
        const isSelected = activeTooltipId === item.id;
        const showStacks = typeof item.stacks === 'number' && item.stacks > 1;
        const chipBg =
          item.kind === 'status'
            ? 'rgba(11, 14, 22, 0.92)'
            : item.kind === 'debuff'
              ? 'rgba(56, 12, 24, 0.92)'
              : item.isPermanent
                ? 'rgba(46, 30, 10, 0.92)'
                : 'rgba(9, 36, 26, 0.92)';

        return (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId((cur) => (cur === item.id ? null : cur))}
            onFocus={() => setHoveredId(item.id)}
            onBlur={() => setHoveredId((cur) => (cur === item.id ? null : cur))}
            onClick={(e) => {
              e.stopPropagation();
              setPinnedId((cur) => (cur === item.id ? null : item.id));
            }}
            aria-expanded={isSelected}
            aria-label={`${item.label}${showStacks ? ` x${item.stacks}` : ''}${
              item.durationLabel ? ` ${item.durationLabel}` : ''
            }: ${item.description}`}
            style={{
              backgroundColor: chipBg,
              borderColor: isSelected ? item.accentHex : `${item.accentHex}88`,
              boxShadow: isSelected
                ? `0 0 10px ${item.accentHex}55, inset 0 1px 0 rgba(255,255,255,0.12)`
                : `0 2px 5px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)`,
            }}
            className={`relative inline-flex items-center gap-1 rounded-[4px] border font-mono font-extrabold leading-none transition-transform cursor-pointer select-none ${
              compact
                ? 'px-1.5 py-0.5 text-[9px] min-h-[20px]'
                : 'px-1.5 py-1 text-[10px] min-h-[24px]'
            } ${isSelected ? 'scale-[1.04] z-10' : 'hover:scale-[1.03]'}`}
          >
            {item.statusIcon ? (
              <UnifiedStatusSymbol
                statusId={item.statusIcon}
                colorHex={item.accentHex}
                className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
              />
            ) : (
              <UnifiedModifierSymbol
                direction={item.modifierDirection ?? (item.kind === 'debuff' ? 'down' : 'up')}
                className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
              />
            )}

            {item.shortLabel && (
              <span
                style={{ color: item.accentHex }}
                className="tracking-tight whitespace-nowrap"
              >
                {item.shortLabel}
              </span>
            )}

            {showStacks && (
              <span
                style={{
                  backgroundColor: `${item.accentHex}2A`,
                  borderColor: `${item.accentHex}70`,
                  color: '#FFFBEB',
                }}
                className="px-1 py-[1px] rounded-[3px] border text-[8.5px] font-black tabular-nums leading-none"
              >
                ×{item.stacks}
              </span>
            )}

            {item.durationLabel && (
              <span
                className={`tabular-nums leading-none px-1 py-[1px] rounded-[2px] text-[8.5px] font-bold ${
                  item.isExpiringSoon
                    ? 'bg-amber-500/25 text-amber-200 animate-status-badge'
                    : 'bg-black/45 text-[#E2E8F0]'
                }`}
              >
                {item.durationLabel}
              </span>
            )}
          </button>
        );
      })}

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenFullDetails?.();
          }}
          title="View all active statuses, buffs, and debuffs"
          className={`rpg-chip-stone rounded-[4px] font-mono font-bold tabular-nums text-[#F6E2B3] hover:border-[#D4A24C] cursor-pointer ${
            compact ? 'px-1.5 py-0.5 text-[9px] min-h-[20px]' : 'px-1.5 py-1 text-[10px] min-h-[24px]'
          }`}
        >
          +{hiddenCount}
        </button>
      )}

      {/* Interactive Tap/Hover Tooltip Popover */}
      {activeItem && (
        <div
          role="tooltip"
          onMouseEnter={() => setHoveredId(activeItem.id)}
          onMouseLeave={() => setHoveredId(null)}
          onClick={(e) => e.stopPropagation()}
          style={{ borderColor: `${activeItem.accentHex}99` }}
          className={`absolute ${popoverPosClass} ${popoverAlignClass} z-[60] w-[235px] sm:w-[270px] rounded-[6px] bg-[#0B0F1A]/97 border shadow-[0_14px_32px_rgba(0,0,0,0.82)] p-2.5 text-left animate-overlay-pop`}
        >
          <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-white/10">
            <div className="flex items-center gap-1.5 min-w-0">
              {activeItem.statusIcon ? (
                <UnifiedStatusSymbol
                  statusId={activeItem.statusIcon}
                  colorHex={activeItem.accentHex}
                  className="w-4 h-4 shrink-0"
                />
              ) : (
                <UnifiedModifierSymbol
                  direction={
                    activeItem.modifierDirection ?? (activeItem.kind === 'debuff' ? 'down' : 'up')
                  }
                  className="w-4 h-4 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p
                  style={{ color: activeItem.accentHex }}
                  className="text-[11px] font-display font-bold uppercase tracking-wide leading-tight break-words"
                >
                  {activeItem.label}
                </p>
                {activeItem.categoryLabel && (
                  <p className="text-[9px] font-mono text-[#94A3B8] leading-tight">
                    {activeItem.categoryLabel}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono text-[9.5px] font-extrabold tabular-nums">
              {typeof activeItem.stacks === 'number' && activeItem.stacks > 1 && (
                <span
                  style={{
                    backgroundColor: `${activeItem.accentHex}28`,
                    borderColor: `${activeItem.accentHex}80`,
                    color: '#FFFBEB',
                  }}
                  className="px-1.5 py-0.5 rounded-[3px] border"
                >
                  ×{activeItem.stacks}
                </span>
              )}
              {activeItem.durationLabel && (
                <span className="px-1.5 py-0.5 rounded-[3px] bg-white/10 text-[#F8FAFC]">
                  {activeItem.durationLabel === '∞'
                    ? 'Permanent'
                    : activeItem.durationLabel.endsWith('T')
                      ? `${activeItem.durationLabel.slice(0, -1)} Turn${
                          activeItem.durationLabel === '1T' ? '' : 's'
                        }`
                      : activeItem.durationLabel}
                </span>
              )}
            </div>
          </div>

          <p className="mt-1.5 text-[10.5px] leading-snug text-[#E2E8F0] break-words">
            {activeItem.description}
          </p>

          {(activeItem.scalingLabel || onOpenFullDetails) && (
            <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[9px] font-mono">
              {activeItem.scalingLabel ? (
                <span className="text-[#94A3B8] truncate">
                  Scales: <strong className="text-[#CBD5E1]">{activeItem.scalingLabel}</strong>
                </span>
              ) : (
                <span className="text-[#64748B]">Tap outside to close</span>
              )}
              {onOpenFullDetails && (
                <button
                  type="button"
                  onClick={() => {
                    setPinnedId(null);
                    setHoveredId(null);
                    onOpenFullDetails();
                  }}
                  className="text-[#F6E2B3] hover:text-white underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  All Details
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
