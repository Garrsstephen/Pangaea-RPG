import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, X } from '@/src/components/LucideIcons';
import { PixelChronicleLogIcon } from './PixelUiIcons';
import type { CombatLogEntry, CombatLogKind, CombatLogSourceTag } from '../types/game';
import { formatNumber } from '../utils/formatNumber';

export type { CombatLogEntry, CombatLogKind, CombatLogSourceTag } from '../types/game';

interface FloatingCombatLogProps {
  entries: CombatLogEntry[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onCloseExpand: () => void;
  onOpenFullArchive?: () => void;
}

const SOURCE_TAG_META: Record<
  CombatLogSourceTag,
  { label: string; pillClass: string }
> = {
  direct: {
    label: 'Direct Hit',
    pillClass: 'border-sky-400/55 bg-sky-950/75 text-sky-200',
  },
  echo: {
    label: 'Elemental Echo',
    pillClass: 'border-violet-400/60 bg-violet-950/75 text-violet-200',
  },
  dot: {
    label: 'Bleed/DoT',
    pillClass: 'border-emerald-400/55 bg-emerald-950/75 text-emerald-200',
  },
  parry: {
    label: 'Parry/Reflect',
    pillClass: 'border-amber-400/60 bg-amber-950/75 text-amber-200',
  },
  ward: {
    label: 'Ward Absorb',
    pillClass: 'border-cyan-400/55 bg-cyan-950/75 text-cyan-200',
  },
  reave: {
    label: 'Reave Burst',
    pillClass: 'border-rose-400/65 bg-rose-950/80 text-rose-200',
  },
  system: {
    label: 'System',
    pillClass: 'border-slate-500/50 bg-slate-900/80 text-slate-300',
  },
};

const FILTER_OPTIONS: Array<{ id: 'all' | CombatLogSourceTag; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'direct', label: 'Direct Hit' },
  { id: 'echo', label: 'Elemental Echo' },
  { id: 'dot', label: 'Bleed/DoT' },
  { id: 'parry', label: 'Parry/Reflect' },
  { id: 'ward', label: 'Ward Absorb' },
  { id: 'reave', label: 'Reave Burst' },
];

export function inferCombatLogSourceTag(entry: CombatLogEntry): CombatLogSourceTag {
  if (entry.sourceTag) return entry.sourceTag;
  const txt = `${entry.action} ${entry.detail}`.toLowerCase();
  if (txt.includes('reave') || txt.includes('hemorrhage') || txt.includes('scythe')) {
    return 'reave';
  }
  if (
    txt.includes('parry') ||
    txt.includes('reflect') ||
    txt.includes('riposte') ||
    txt.includes('counter') ||
    txt.includes('thorns')
  ) {
    return 'parry';
  }
  if (
    txt.includes('echo') ||
    txt.includes('resonance') ||
    txt.includes('synergy') ||
    txt.includes('convergence') ||
    txt.includes('volley')
  ) {
    return 'echo';
  }
  if (
    txt.includes('ward') ||
    txt.includes('aegis') ||
    txt.includes('shield') ||
    txt.includes('absorb') ||
    txt.includes('bastion')
  ) {
    return 'ward';
  }
  if (
    entry.kind === 'status' ||
    txt.includes('bleed') ||
    txt.includes('burn') ||
    txt.includes('poison') ||
    txt.includes('venom') ||
    txt.includes('curse') ||
    txt.includes('dot') ||
    txt.includes('tick')
  ) {
    return 'dot';
  }
  if (entry.kind === 'system') return 'system';
  return 'direct';
}

function getKindMeta(kind: CombatLogKind): {
  barClass: string;
  textClass: string;
  labelClass: string;
} {
  switch (kind) {
    case 'enemy':
      return {
        barClass: 'bg-rose-400',
        textClass: 'text-[#FECACA]',
        labelClass: 'text-rose-300',
      };
    case 'synergy':
      return {
        barClass: 'bg-amber-300',
        textClass: 'text-[#FEF08A]',
        labelClass: 'text-amber-300',
      };
    case 'status':
      return {
        barClass: 'bg-teal-300',
        textClass: 'text-[#99F6E4]',
        labelClass: 'text-teal-300',
      };
    case 'hero':
      return {
        barClass: 'bg-emerald-400',
        textClass: 'text-[#F1F5F9]',
        labelClass: 'text-emerald-300',
      };
    default:
      return {
        barClass: 'bg-slate-400',
        textClass: 'text-[#CBD5E1]',
        labelClass: 'text-slate-300',
      };
  }
}

/**
 * Single-line Last Action combat log bar that expands on click into a floating
 * overlay panel with filterable source tags and compact numeric formatting.
 */
export function FloatingCombatLog({
  entries,
  isExpanded,
  onToggleExpand,
  onCloseExpand,
  onOpenFullArchive,
}: FloatingCombatLogProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | CombatLogSourceTag>('all');

  const latestEntry = entries[0] ?? null;
  const latestMeta = getKindMeta(latestEntry?.kind ?? 'system');
  const latestTag = latestEntry ? inferCombatLogSourceTag(latestEntry) : null;
  const latestTagMeta = latestTag ? SOURCE_TAG_META[latestTag] : null;
  const latestSummary = latestEntry ? latestEntry.detail || latestEntry.action : 'Battle awaiting action.';

  const filteredEntries = useMemo(() => {
    if (activeFilter === 'all') return entries;
    return entries.filter((entry) => inferCombatLogSourceTag(entry) === activeFilter);
  }, [entries, activeFilter]);

  return (
    <>
      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={onCloseExpand}
          className="fixed inset-0 z-30 bg-black/25"
        />
      )}

      <div className="relative z-40 w-full">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse combat log' : 'Expand combat log'}
          title={isExpanded ? 'Click to collapse log (Esc)' : 'Click to expand full combat log'}
          className={`w-full h-6 rounded-[5px] border px-2 flex items-center justify-between gap-1.5 text-left cursor-pointer transition-colors ${
            isExpanded
              ? 'border-[#D4A24C]/85 bg-[#101624]'
              : 'border-slate-700/80 bg-[#0D121D] hover:border-[#D4A24C]/65'
          }`}
        >
          <div className="min-w-0 flex-1 flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`w-1 h-3 rounded-[1px] shrink-0 ${latestMeta.barClass}`}
            />
            {latestEntry && (
              <span className="text-[9.5px] font-mono font-bold tabular-nums text-[#94A3B8] shrink-0">
                T{latestEntry.turn}
              </span>
            )}
            {latestTagMeta && latestTag !== 'system' && (
              <span
                className={`hidden sm:inline-flex items-center px-1.5 py-0 rounded-[3px] border text-[8.5px] font-mono font-bold uppercase tracking-wider shrink-0 whitespace-nowrap ${latestTagMeta.pillClass}`}
              >
                {latestTagMeta.label}
              </span>
            )}
            <span
              className={`text-[10.5px] sm:text-xs font-mono leading-none truncate ${latestMeta.textClass}`}
            >
              {latestSummary}
            </span>
          </div>

          <span className="shrink-0 flex items-center gap-1 text-[9.5px] font-mono font-semibold tabular-nums text-[#94A3B8]">
            <span>{entries.length}</span>
            {isExpanded ? (
              <ChevronUp className="w-3 h-3 text-[#F6E2B3]" />
            ) : (
              <ChevronDown className="w-3 h-3 text-[#CBD5E1]" />
            )}
          </span>
        </button>

        {isExpanded && (
          <div
            role="region"
            aria-label="Expanded Combat Log"
            className="absolute top-[calc(100%+4px)] inset-x-0 z-50 rounded-[8px] border border-[#D4A24C]/65 bg-[#090D16] shadow-[0_18px_40px_rgba(0,0,0,0.92)] overflow-hidden animate-overlay-pop"
          >
            <div className="px-3 py-1.5 border-b border-white/10 bg-[#0E1422] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelChronicleLogIcon className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#F6E2B3] truncate">
                    Battle Log ({filteredEntries.length}/{entries.length})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenFullArchive && (
                    <button
                      type="button"
                      onClick={() => {
                        onCloseExpand();
                        onOpenFullArchive();
                      }}
                      className="px-2 py-0.5 rounded-[4px] rpg-btn-stone text-[10px] font-mono font-semibold text-[#CBD5E1] hover:text-[#F6E2B3] cursor-pointer"
                    >
                      Archive
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onCloseExpand}
                    aria-label="Collapse combat log"
                    className="px-1.5 py-0.5 rounded-[4px] rpg-btn-stone text-[10px] font-mono text-[#CBD5E1] hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {FILTER_OPTIONS.map((opt) => {
                  const isActive = activeFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveFilter(opt.id)}
                      className={`px-2 py-0.5 rounded-[4px] border text-[9px] font-mono font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                        isActive
                          ? 'border-[#D4A24C] bg-[#D4A24C]/25 text-[#F6E2B3]'
                          : 'border-white/10 bg-[#090D15] text-[#94A3B8] hover:text-[#E2E8F0] hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="max-h-[min(45dvh,340px)] overflow-y-auto divide-y divide-white/[0.06] px-3 py-1">
              {filteredEntries.length === 0 ? (
                <p className="py-4 text-center text-[11px] font-mono text-[#64748B]">
                  No combat events match the selected filter yet.
                </p>
              ) : (
                filteredEntries.map((entry, idx) => {
                  const meta = getKindMeta(entry.kind);
                  const srcTag = inferCombatLogSourceTag(entry);
                  const srcMeta = SOURCE_TAG_META[srcTag];
                  return (
                    <div
                      key={entry.id}
                      className={`py-1.5 flex items-start gap-2 ${
                        idx === 0 ? 'bg-white/[0.03] -mx-3 px-3' : ''
                      }`}
                    >
                      <span className="text-[10px] font-mono font-bold tabular-nums text-[#64748B] w-7 pt-0.5 shrink-0">
                        T{entry.turn}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] border text-[8.5px] font-mono font-bold uppercase tracking-wider whitespace-nowrap ${srcMeta.pillClass}`}
                          >
                            {srcMeta.label}
                          </span>
                          <p className={`text-[10px] font-mono font-bold uppercase tracking-wider leading-tight ${meta.labelClass}`}>
                            {entry.action}
                          </p>
                        </div>
                        <p className={`text-[11px] font-mono leading-snug break-words ${meta.textClass}`}>
                          {entry.detail}
                        </p>
                      </div>
                      {(typeof entry.damage === 'number' && entry.damage > 0) ||
                      (typeof entry.heal === 'number' && entry.heal > 0) ? (
                        <div className="shrink-0 text-right font-mono text-[10px] font-extrabold tabular-nums pt-0.5 space-y-0.5">
                          {typeof entry.damage === 'number' && entry.damage > 0 && (
                            <span
                              className={`block ${
                                entry.kind === 'enemy' ? 'text-rose-300' : 'text-amber-300'
                              }`}
                            >
                              {entry.isCrit ? 'CRIT ' : ''}-{formatNumber(entry.damage)}
                            </span>
                          )}
                          {typeof entry.heal === 'number' && entry.heal > 0 && (
                            <span className="block text-emerald-300">
                              +{formatNumber(entry.heal)}
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
