import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Flame, Search, Shield, Sparkles, X } from '@/src/components/LucideIcons';
import {
  DAMAGE_TYPES_CODEX,
  type DamageTypeCodexEntry,
  type DamageTypeCodexId,
} from '../../data/damageTypesCodexData';
import type { EncyclopediaCatalogTabRef } from '../../data/encyclopediaManualData';
import {
  getElementalVfxFrame,
  preloadElementalVfxAtlas,
  subscribeElementalVfxAtlas,
  type VfxElementFamily,
  type VfxSpriteArchetype,
} from '../../utils/sprites/elementalVfxAtlas';
import { UnifiedStatusSymbol } from '../EffectSymbolIcon';

function AnimatedVfxPreviewCanvas({
  element,
  archetype,
  accentHex,
}: {
  element: VfxElementFamily;
  archetype: VfxSpriteArchetype;
  accentHex: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [, setAtlasRev] = useState(0);

  useEffect(() => {
    preloadElementalVfxAtlas();
    return subscribeElementalVfxAtlas(() => setAtlasRev((r) => r + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let frame = 0;
    const drawFrame = () => {
      const spr = getElementalVfxFrame(element, archetype, prefersReduced ? 1 : frame);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      if (!spr) {
        // Clean crisp fallback spark while atlas decodes
        ctx.fillStyle = accentHex;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return;
      }
      const scale = Math.min((canvas.width - 6) / spr.width, (canvas.height - 6) / spr.height);
      const dw = Math.max(1, Math.round(spr.width * scale));
      const dh = Math.max(1, Math.round(spr.height * scale));
      const dx = Math.round((canvas.width - dw) / 2);
      const dy = Math.round((canvas.height - dh) / 2);
      ctx.drawImage(spr, dx, dy, dw, dh);
    };

    drawFrame();
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      drawFrame();
    }, 185);
    return () => window.clearInterval(timer);
  }, [element, archetype, accentHex]);

  return (
    <div
      className="w-14 h-14 rounded-xl bg-[#080C15] border shrink-0 flex items-center justify-center overflow-hidden"
      style={{ borderColor: `${accentHex}55` }}
    >
      <canvas
        ref={canvasRef}
        width={52}
        height={52}
        aria-hidden="true"
        className="w-[52px] h-[52px] pixelated"
      />
    </div>
  );
}

interface DamageTypesEncyclopediaTabProps {
  initialFocusId?: DamageTypeCodexId | null;
  onJumpToCatalog?: (target: {
    tab: EncyclopediaCatalogTabRef;
    effectId?: string;
    initialSearch?: string;
  }) => void;
}

export function DamageTypesEncyclopediaTab({
  initialFocusId,
  onJumpToCatalog,
}: DamageTypesEncyclopediaTabProps) {
  const [domainFilter, setDomainFilter] = useState<'all' | 'defense' | 'resistance'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<DamageTypeCodexId | null>(initialFocusId ?? null);

  useEffect(() => {
    if (initialFocusId) {
      setSelectedId(initialFocusId);
    }
  }, [initialFocusId]);

  const filteredEntries = useMemo<DamageTypeCodexEntry[]>(() => {
    const q = query.trim().toLowerCase();
    return DAMAGE_TYPES_CODEX.filter((entry) => {
      if (domainFilter !== 'all' && entry.mitigationFilter !== domainFilter) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.shortLabel.toLowerCase().includes(q) ||
        entry.combatRole.toLowerCase().includes(q) ||
        entry.overview.toLowerCase().includes(q) ||
        entry.mitigationLabel.toLowerCase().includes(q) ||
        entry.signatureSkillsAndArchetypes.some((s) => s.toLowerCase().includes(q)) ||
        entry.associatedStatuses.some(
          (st) => st.label.toLowerCase().includes(q) || st.roleNote.toLowerCase().includes(q)
        ) ||
        entry.interactions.some(
          (ix) => ix.title.toLowerCase().includes(q) || ix.detail.toLowerCase().includes(q)
        ) ||
        entry.searchKeywords.some((kw) => kw.includes(q))
      );
    });
  }, [domainFilter, query]);

  const activeDetail = useMemo(
    () =>
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      DAMAGE_TYPES_CODEX[0],
    [filteredEntries, selectedId]
  );

  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-x-hidden">
      {/* Header & Mitigation Overview */}
      <div className="bg-[#121723] border border-[#D4A24C]/35 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
              Combat Taxonomy · 10 Damage Types
            </p>
            <h3 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] break-words">
              Damage Types, Elemental Synergies &amp; Counterplay
            </h3>
            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed max-w-3xl break-words">
              Every attack and spell in Pangaea channels one of ten damage disciplines. Pair status primers such as{' '}
              <strong className="text-[#FDE68A]">Oiled</strong>,{' '}
              <strong className="text-[#7DD3FC]">Drenched</strong>,{' '}
              <strong className="text-[#C084FC]">Cursed</strong>, and{' '}
              <strong className="text-[#FDA4AF]">Bleeding</strong> with matching finishers to trigger massive elemental reactions.
            </p>
          </div>
        </div>

        {/* Crisp Two-Domain Mitigation Bar (Unboxed Typographic Split) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-[#FDE68A]">Defense (DEF) Domain</p>
              <p className="text-[#B8C4D4] leading-relaxed break-words">
                Mitigates <strong className="text-white">Physical</strong> weapon hits,{' '}
                <strong className="text-white">Bleeding</strong> wounds, and{' '}
                <strong className="text-white">Venom / Poison</strong> attrition.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-[#BAE6FD]">Resistance (RES) Domain</p>
              <p className="text-[#B8C4D4] leading-relaxed break-words">
                Mitigates <strong className="text-white">Frost / Ice</strong>,{' '}
                <strong className="text-white">Fire / Ember</strong>,{' '}
                <strong className="text-white">Earth</strong>,{' '}
                <strong className="text-white">Water</strong>,{' '}
                <strong className="text-white">Astral</strong>,{' '}
                <strong className="text-white">Storm / Lightning</strong>,{' '}
                <strong className="text-white">Hex / Curse</strong>, and Sanguine{' '}
                <strong className="text-white">Blood</strong> spells.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#101521] border border-white/12 rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by damage type, synergy (Deluge, Oiled, Coal Core), or status..."
            aria-label="Search Damage Types"
            className="w-full min-w-0 min-h-[40px] pl-9 pr-9 py-2 rounded-xl bg-[#090D16] border border-white/15 focus:border-sky-400/75 text-xs sm:text-sm text-[#F3F4F6] placeholder:text-[#64748B] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear Damage Type Search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-[#9AA4B2] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'all', label: `All (${DAMAGE_TYPES_CODEX.length})` },
              { id: 'defense', label: 'DEF Domain' },
              { id: 'resistance', label: 'RES Domain' },
            ] as const
          ).map((btn) => {
            const active = domainFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setDomainFilter(btn.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1D2840] border-[#FDE68A] text-[#FDE68A]'
                    : 'bg-[#090D16] border-white/12 text-[#9AA4B2] hover:text-white hover:border-white/25'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty Search Guard */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#121723] border border-white/12 rounded-2xl p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#E2E8F0]">
            No damage types matched “{query.trim()}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDomainFilter('all');
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[#D4A24C] text-[#090D16] text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Quick Selector Index Grid (All 10 Types At-a-Glance) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 min-w-0">
            {filteredEntries.map((entry) => {
              const isSelected = activeDetail.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer min-w-0 ${
                    isSelected
                      ? 'bg-[#1A2234] shadow-md'
                      : 'bg-[#0E131F] border-white/10 hover:border-white/25'
                  }`}
                  style={
                    isSelected
                      ? { borderColor: entry.accentHex }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: entry.accentHex }}
                    />
                    <span className="text-xs sm:text-[13px] font-bold text-[#F3F4F6] truncate">
                      {entry.name}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-mono text-[#94A3B8] truncate mt-1">
                    {entry.shortLabel}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Featured Expanded Detail Card for Selected Damage Type */}
          <div
            className="bg-[#131926] border rounded-2xl p-4 sm:p-5 space-y-4 min-w-0"
            style={{ borderColor: `${activeDetail.accentHex}66` }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/10">
              <div className="flex items-start gap-3.5 min-w-0">
                <AnimatedVfxPreviewCanvas
                  element={activeDetail.vfxElement}
                  archetype={activeDetail.vfxPreviewArchetype}
                  accentHex={activeDetail.accentHex}
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-mono text-[#94A3B8] break-words">
                    <span style={{ color: activeDetail.accentHex }} className="font-bold uppercase">
                      {activeDetail.shortLabel}
                    </span>{' '}
                    · {activeDetail.mitigationLabel}
                  </p>
                  <h4 className="text-xl sm:text-2xl font-display font-bold text-[#F6E2B3] leading-tight break-words">
                    {activeDetail.name}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#E2E8F0] leading-relaxed break-words">
                    {activeDetail.combatRole}
                  </p>
                </div>
              </div>

              {onJumpToCatalog && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToCatalog({
                        tab: 'skills',
                        initialSearch: activeDetail.name.split('/')[0].trim(),
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#D4A24C] hover:bg-[#E0B15E] text-[#090D16] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>Browse Skills</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToCatalog({ tab: 'effects' })}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0B101B] hover:bg-[#162238] border border-white/15 text-[#BAE6FD] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    <span>Status Matrix</span>
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#D6DFEC] leading-relaxed break-words">
              {activeDetail.overview}
            </p>

            {/* Two-Column Breakdown: Signature Archetypes/Skills + Associated Statuses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
              <div className="rounded-xl bg-[#0B101B] border border-white/10 p-3.5 space-y-2 min-w-0">
                <p
                  className="text-[11px] font-mono font-bold uppercase tracking-wider"
                  style={{ color: activeDetail.accentHex }}
                >
                  Signature Classes, Skills &amp; Weapons
                </p>
                <ul className="space-y-1.5">
                  {activeDetail.signatureSkillsAndArchetypes.map((line, i) => (
                    <li
                      key={i}
                      className="text-xs text-[#DCE3EE] leading-relaxed flex items-start gap-2 break-words"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-sm mt-1.5 shrink-0"
                        style={{ backgroundColor: activeDetail.accentHex }}
                      />
                      <span className="min-w-0">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#0B101B] border border-white/10 p-3.5 space-y-2.5 min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                  Associated Status Effects
                </p>
                <div className="space-y-2">
                  {activeDetail.associatedStatuses.map((st) => (
                    <div
                      key={`${activeDetail.id}-${st.id}`}
                      className="flex items-start gap-2.5 pb-2 last:pb-0 border-b last:border-b-0 border-white/8 min-w-0"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#080C15] border border-white/12 flex items-center justify-center shrink-0 mt-0.5">
                        <UnifiedStatusSymbol statusId={st.id} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F3F4F6] break-words">{st.label}</p>
                        <p className="text-[11.5px] text-[#B8C4D4] leading-snug break-words">
                          {st.roleNote}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Key Elemental & Status Synergies */}
            <div className="rounded-xl bg-[#0B101B] border border-white/10 p-3.5 space-y-2.5 min-w-0">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#7DD3FC]">
                Key Elemental &amp; Status Interactions
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
                {activeDetail.interactions.map((ix, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-[#12192A] border border-white/8 p-3 space-y-1 min-w-0"
                  >
                    <p
                      className="text-xs font-bold break-words"
                      style={{ color: activeDetail.accentHex }}
                    >
                      {ix.title}
                    </p>
                    <p className="text-[11.5px] text-[#D6DFEC] leading-relaxed break-words">
                      {ix.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Resistances / Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs min-w-0">
              <div className="rounded-xl bg-emerald-950/25 border border-emerald-400/30 p-3 space-y-1 min-w-0">
                <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  Strengths &amp; Ideal Matchups
                </p>
                <p className="text-[#D6DFEC] leading-relaxed break-words">
                  {activeDetail.strengths}
                </p>
              </div>
              <div className="rounded-xl bg-rose-950/25 border border-rose-400/30 p-3 space-y-1 min-w-0">
                <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-rose-300">
                  Resistances &amp; Weaknesses to Watch
                </p>
                <p className="text-[#D6DFEC] leading-relaxed break-words">
                  {activeDetail.weaknesses}
                </p>
              </div>
            </div>
          </div>

          {/* Complete Scannable 10-Type Reference Directory */}
          <div className="space-y-2.5 min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#94A3B8]">
              Full Reference Cards ({filteredEntries.length} of {DAMAGE_TYPES_CODEX.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
              {filteredEntries.map((entry) => {
                const isSelected = activeDetail.id === entry.id;
                return (
                  <button
                    key={`card-${entry.id}`}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`rounded-2xl border p-4 text-left transition-all cursor-pointer space-y-2.5 min-w-0 ${
                      isSelected
                        ? 'bg-[#171F30]'
                        : 'bg-[#111622] border-white/10 hover:border-white/25'
                    }`}
                    style={isSelected ? { borderColor: `${entry.accentHex}99` } : undefined}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <AnimatedVfxPreviewCanvas
                        element={entry.vfxElement}
                        archetype={entry.vfxPreviewArchetype}
                        accentHex={entry.accentHex}
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <h5 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] truncate">
                            {entry.name}
                          </h5>
                          <span
                            className="text-[10px] font-mono font-bold uppercase shrink-0"
                            style={{ color: entry.accentHex }}
                          >
                            {entry.mitigationFilter === 'defense' ? 'DEF' : 'RES'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#94A3B8] truncate">
                          {entry.shortLabel} · {entry.mitigationLabel}
                        </p>
                        <p className="text-xs text-[#CBD5E1] leading-snug line-clamp-2 break-words pt-0.5">
                          {entry.combatRole}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-[11px] min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        {entry.associatedStatuses.map((st) => (
                          <span
                            key={`${entry.id}-chip-${st.id}`}
                            className="inline-flex items-center gap-1 text-[#DCE3EE] font-mono text-[10.5px]"
                          >
                            <UnifiedStatusSymbol statusId={st.id} className="w-3.5 h-3.5" />
                            <span>{st.label}</span>
                          </span>
                        ))}
                      </div>
                      <span className="text-[10.5px] font-mono text-[#7DD3FC] shrink-0">
                        {entry.interactions.length} Synergies →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
