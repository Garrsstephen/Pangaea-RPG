import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Flame, Search, X } from '@/src/components/LucideIcons';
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
import {
  PHYSICAL_SUBTYPE_META,
  PhysicalSubtypeSymbol,
  UnifiedStatusSymbol,
} from '../EffectSymbolIcon';
import { SkillIconographyKeyPanel } from './SkillIconographyKeyPanel';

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
  const [showIconKey, setShowIconKey] = useState(true);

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
      {/* Compact Header, Mitigation Rule & Search/Filter Bar */}
      <div className="bg-[#121622] border border-white/12 rounded-xl p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
              Damage Types &amp; Elemental Synergies
            </h3>
            <p className="text-xs text-[#9AA4B2] mt-0.5">
              <strong className="text-[#FDE68A]">DEF</strong> mitigates Physical, Bleeding &amp; Venom ·{' '}
              <strong className="text-[#BAE6FD]">RES</strong> mitigates Fire, Frost, Earth, Water, Storm, Astral, Hex &amp; Blood.
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#64748B] shrink-0">
            {DAMAGE_TYPES_CODEX.length} Disciplines
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-white/[0.08] min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by damage type, synergy (Deluge, Oiled), or status..."
              aria-label="Search Damage Types"
              className="w-full min-w-0 min-h-[36px] pl-8 pr-8 py-1.5 rounded-lg bg-[#0B0F17] border border-white/12 focus:border-sky-400/70 text-xs text-[#F3F4F6] placeholder:text-[#64748B] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear Damage Type Search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9AA4B2] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'all', label: `All (${DAMAGE_TYPES_CODEX.length})` },
                { id: 'defense', label: 'DEF' },
                { id: 'resistance', label: 'RES' },
              ] as const
            ).map((btn) => {
              const active = domainFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setDomainFilter(btn.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1D2840] border-[#FDE68A]/70 text-[#FDE68A]'
                      : 'bg-[#0B0F17] border-white/12 text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Visual Iconography & Attack-Type Key */}
      <div className="bg-[#121622] border border-white/12 rounded-xl px-4 py-3 space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-display font-bold text-[#F6E2B3]">
              Skill &amp; Spell Emblem Key — Colors, Weapons, Cleave, Crush AoE, 2×/3× &amp; Chain
            </h4>
            <p className="text-[11px] text-[#9AA4B2]">
              Spells scale strictly with MAG; Skills scale strictly with ATK (unless an Ascension or item overrides).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIconKey((prev) => !prev)}
            className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/12 text-[11px] font-semibold text-[#BAE6FD] hover:text-white cursor-pointer shrink-0"
          >
            {showIconKey ? 'Hide Icon Key' : 'Show Icon Key'}
          </button>
        </div>
        {showIconKey && <SkillIconographyKeyPanel />}
      </div>

      {/* Empty Search Guard */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#131823] border border-white/12 rounded-xl p-6 text-center space-y-2">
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
          {/* Compact Selector Strip */}
          <div className="flex flex-wrap gap-1.5 min-w-0">
            {filteredEntries.map((entry) => {
              const isSelected = activeDetail.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#1A2234] text-[#F6E2B3]'
                      : 'bg-[#121622] border-white/10 text-[#CBD5E1] hover:border-white/25'
                  }`}
                  style={isSelected ? { borderColor: entry.accentHex } : undefined}
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: entry.accentHex }}
                  />
                  <span>{entry.name}</span>
                </button>
              );
            })}
          </div>

          {/* Flattened Detail Panel for Selected Damage Type */}
          <div
            className="bg-[#131823] border rounded-xl p-4 sm:p-5 space-y-4 min-w-0"
            style={{ borderColor: `${activeDetail.accentHex}55` }}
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
                  <h4 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] leading-tight break-words">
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
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#090D16] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>Browse Skills</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToCatalog({ tab: 'effects' })}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#0B0F17] hover:bg-[#162238] border border-white/12 text-[#BAE6FD] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    <span>Status Matrix</span>
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed break-words">
              {activeDetail.overview}
            </p>

            {activeDetail.id === 'physical' && (
              <div className="pt-3 border-t border-white/[0.08] space-y-2.5 min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                  Physical Discipline Symbols
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 min-w-0">
                  {PHYSICAL_SUBTYPE_META.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-lg bg-[#0B0F17] border border-white/10 p-2.5 space-y-1.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <PhysicalSubtypeSymbol subtype={sub.id} className="w-4 h-4 shrink-0" />
                          <span
                            className="text-xs font-bold truncate"
                            style={{ color: sub.accentHex }}
                          >
                            {sub.label}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#94A3B8] shrink-0">
                          {sub.scalingTag}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#E2E8F0] truncate">
                        {sub.linkedStatus}
                      </p>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                        {sub.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hairline Two-Column Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-white/[0.08] min-w-0">
              <div className="space-y-2 min-w-0">
                <p
                  className="text-[11px] font-mono font-bold uppercase tracking-wider"
                  style={{ color: activeDetail.accentHex }}
                >
                  Signature Classes, Skills &amp; Weapons
                </p>
                <ul className="space-y-1.5 text-xs text-[#DCE3EE]">
                  {activeDetail.signatureSkillsAndArchetypes.map((line, i) => (
                    <li key={i} className="leading-relaxed break-words">
                      • {line}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 lg:border-l lg:border-white/[0.08] lg:pl-5 min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                  Associated Status Effects
                </p>
                <div className="divide-y divide-white/[0.06]">
                  {activeDetail.associatedStatuses.map((st) => (
                    <div
                      key={`${activeDetail.id}-${st.id}`}
                      className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0 min-w-0"
                    >
                      <div className="w-7 h-7 rounded-md bg-[#0B0F17] border border-white/12 flex items-center justify-center shrink-0 mt-0.5">
                        <UnifiedStatusSymbol statusId={st.id} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F3F4F6] break-words">{st.label}</p>
                        <p className="text-[11.5px] text-[#9AA4B2] leading-snug break-words">
                          {st.roleNote}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Key Elemental & Status Synergies */}
            <div className="pt-3 border-t border-white/[0.08] space-y-2 min-w-0">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#7DD3FC]">
                Key Interactions
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
                {activeDetail.interactions.map((ix, idx) => (
                  <div key={idx} className="space-y-0.5 min-w-0">
                    <p
                      className="text-xs font-bold break-words"
                      style={{ color: activeDetail.accentHex }}
                    >
                      {ix.title}
                    </p>
                    <p className="text-[11.5px] text-[#CBD5E1] leading-relaxed break-words">
                      {ix.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08] text-xs min-w-0">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  Strengths
                </p>
                <p className="text-[#CBD5E1] leading-relaxed break-words">
                  {activeDetail.strengths}
                </p>
              </div>
              <div className="space-y-0.5 sm:border-l sm:border-white/[0.08] sm:pl-4 min-w-0">
                <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-rose-300">
                  Resistances &amp; Weaknesses
                </p>
                <p className="text-[#CBD5E1] leading-relaxed break-words">
                  {activeDetail.weaknesses}
                </p>
              </div>
            </div>
          </div>

          {/* Scannable Directory */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
            {filteredEntries.map((entry) => {
              const isSelected = activeDetail.id === entry.id;
              return (
                <button
                  key={`card-${entry.id}`}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer space-y-2 min-w-0 ${
                    isSelected
                      ? 'bg-[#171F30]'
                      : 'bg-[#131823] border-white/10 hover:border-white/25'
                  }`}
                  style={isSelected ? { borderColor: `${entry.accentHex}88` } : undefined}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AnimatedVfxPreviewCanvas
                      element={entry.vfxElement}
                      archetype={entry.vfxPreviewArchetype}
                      accentHex={entry.accentHex}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <h5 className="text-sm font-display font-bold text-[#F6E2B3] truncate">
                          {entry.name}
                        </h5>
                        <span
                          className="text-[10px] font-mono font-bold uppercase shrink-0"
                          style={{ color: entry.accentHex }}
                        >
                          {entry.mitigationFilter === 'defense' ? 'DEF' : 'RES'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#8892A0] truncate">
                        {entry.shortLabel}
                      </p>
                      <p className="text-xs text-[#CBD5E1] leading-snug line-clamp-1 break-words">
                        {entry.combatRole}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11px] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      {entry.id === 'physical'
                        ? PHYSICAL_SUBTYPE_META.map((sub) => (
                            <span
                              key={`phys-card-${sub.id}`}
                              className="inline-flex items-center gap-1 text-[#CBD5E1] font-mono text-[10.5px]"
                            >
                              <PhysicalSubtypeSymbol subtype={sub.id} className="w-3.5 h-3.5" />
                              <span style={{ color: sub.accentHex }}>{sub.label}</span>
                            </span>
                          ))
                        : entry.associatedStatuses.map((st) => (
                            <span
                              key={`${entry.id}-chip-${st.id}`}
                              className="inline-flex items-center gap-1 text-[#CBD5E1] font-mono text-[10.5px]"
                            >
                              <UnifiedStatusSymbol statusId={st.id} className="w-3.5 h-3.5" />
                              <span>{st.label}</span>
                            </span>
                          ))}
                    </div>
                    <span className="text-[10.5px] font-mono text-[#7DD3FC] shrink-0">
                      {entry.interactions.length} Synergies
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
