import { useMemo, useState } from 'react';
import { Compass, Search, Star, X } from '@/src/components/LucideIcons';
import { ASTRAL_CONSTELLATION_NODES } from '../../data/astralConstellationData';
import { ZODIAC_BRANCHES } from '../../data/zodiacConstellationData';
import {
  ALL_LOOM_NODES,
  LOOM_CONSTELLATION_BY_SIGN,
  TOTAL_LOOM_MAJOR_STARS,
  TOTAL_LOOM_MINOR_STARS,
} from '../../data/zodiacAstralLoomData';
import {
  ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS,
  ASTRAL_LOOM_SKY_DOMAINS,
  ASTRAL_LOOM_STARTING_POINTS,
  HOROSCOPE_CODEX_ENTRIES,
  type HoroscopeBonusCategory,
} from '../../data/horoscopeCodexData';
import type { ZodiacSignId } from '../../types/game';

const RARITY_TEXT_CLASS: Record<string, string> = {
  Rare: 'text-sky-300',
  Famed: 'text-emerald-300',
  Ornate: 'text-amber-300',
  Mythic: 'text-fuchsia-300',
};

const CATEGORY_TEXT_CLASS: Record<HoroscopeBonusCategory, string> = {
  stats: 'text-orange-300',
  luck: 'text-amber-300',
  exp: 'text-cyan-300',
};

export function ZodiacAstralLoomTab() {
  const [horoscopeQuery, setHoroscopeQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HoroscopeBonusCategory>('all');
  const [signFilter, setSignFilter] = useState<'all' | ZodiacSignId>('all');

  const keystones = useMemo(
    () => ASTRAL_CONSTELLATION_NODES.filter((n) => n.kind === 'keystone'),
    []
  );

  const branchById = useMemo(
    () => Object.fromEntries(ZODIAC_BRANCHES.map((b) => [b.id, b])),
    []
  );

  const filteredHoroscopes = useMemo(() => {
    const q = horoscopeQuery.trim().toLowerCase();
    return HOROSCOPE_CODEX_ENTRIES.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (signFilter !== 'all' && entry.constellationId !== signFilter) return false;
      if (!q) return true;
      const haystack = [
        entry.name,
        entry.constellationName,
        entry.categoryLabel,
        entry.rarity,
        entry.lore,
        ...entry.bonuses,
        ...entry.dropSources,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [horoscopeQuery, categoryFilter, signFilter]);

  const counts = useMemo(
    () => ({
      all: HOROSCOPE_CODEX_ENTRIES.length,
      stats: HOROSCOPE_CODEX_ENTRIES.filter((h) => h.category === 'stats').length,
      luck: HOROSCOPE_CODEX_ENTRIES.filter((h) => h.category === 'luck').length,
      exp: HOROSCOPE_CODEX_ENTRIES.filter((h) => h.category === 'exp').length,
    }),
    []
  );

  return (
    <div className="space-y-5 min-w-0">
      {/* Unified Zodiac Astral Loom Masthead */}
      <div className="bg-[#121622] border border-white/12 rounded-xl p-4 space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
            The Zodiac Astral Loom
          </h3>
          <span className="text-[11px] font-mono text-sky-300 shrink-0">
            3 Sky Domains · {ALL_LOOM_NODES.length} Nodes ({TOTAL_LOOM_MINOR_STARS} Minor / {TOTAL_LOOM_MAJOR_STARS} Major) · {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} Horoscopes
          </span>
        </div>

        <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
          Start with <strong className="text-[#FDE68A]">{ASTRAL_LOOM_STARTING_POINTS} Astral Point</strong> at your class Origin Anchor and earn <strong className="text-[#FDE68A]">+1 Astral Point</strong> each time you reach a new Tier (10 points total at Tier 10). Bridge between <strong className="text-orange-300">Physical</strong>, <strong className="text-sky-300">Magic</strong>, and <strong className="text-emerald-300">Summon</strong> domains through Cross-Arch Nexus stars, awaken Keystones, and unlock a Horoscope Socket each time a 14-star constellation completes.
        </p>
      </div>

      {/* 3 Sky Domains & 12 Real Constellations */}
      <div className="space-y-2.5 min-w-0">
        <h4 className="text-xs font-mono uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          <span>3 Sky Domains &amp; 12 Constellations</span>
        </h4>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 min-w-0">
          {ASTRAL_LOOM_SKY_DOMAINS.map((domain) => (
            <div
              key={domain.id}
              className="rounded-xl bg-[#131823] border border-white/12 p-4 space-y-3 min-w-0"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-mono uppercase font-bold text-[#F6E2B3]">
                  {domain.name}
                </p>
                <p className="text-[11px] font-mono text-[#8892A0] break-words">
                  {domain.subtitle}
                </p>
                <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
                  {domain.focusSummary}
                </p>
              </div>

              <div className="pt-2.5 border-t border-white/[0.08] space-y-1 min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                  Origin Anchors
                </p>
                {domain.originClasses.map((oc) => (
                  <div
                    key={oc.archetype}
                    className="flex items-center justify-between gap-2 text-[11px] min-w-0"
                  >
                    <span className="font-semibold text-[#F3F4F6] truncate">{oc.label}</span>
                    <span className="font-mono text-[10.5px] text-sky-300 truncate">
                      {oc.anchorNodeName}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-white/[0.08] divide-y divide-white/[0.06] min-w-0">
                {domain.constellationIds.map((signId) => {
                  const branch = branchById[signId];
                  if (!branch) return null;
                  const loomSign = LOOM_CONSTELLATION_BY_SIGN[signId];
                  const starCount = loomSign ? loomSign.starNodeIds.length : branch.stars.length;
                  const capstone = branch.stars.find((s) => s.isCapstone);
                  return (
                    <div key={branch.id} className="py-1.5 first:pt-0 last:pb-0 space-y-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-xs font-semibold text-[#F6E2B3] truncate">
                          {branch.glyph} {branch.name} · {branch.title}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-[#8892A0] shrink-0">
                          {branch.statFocus.join('/')}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-[#9AA4B2] truncate">
                        {starCount} Stars{capstone ? ` · ${capstone.name}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Major Astral Keystones */}
      <div className="space-y-2.5 min-w-0">
        <h4 className="text-xs font-mono uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 shrink-0" />
          <span>Major Astral Keystones ({keystones.length})</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
          {keystones.map((ks) => (
            <div
              key={ks.id}
              className="rounded-xl bg-[#131823] border border-white/12 p-3.5 space-y-1 min-w-0"
            >
              <h5 className="text-sm font-bold break-words" style={{ color: ks.accentHex }}>
                {ks.name}
              </h5>
              <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">{ks.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Searchable Horoscope Index */}
      <div className="space-y-3 min-w-0">
        <div className="bg-[#121622] border border-white/12 rounded-xl p-3.5 space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-display font-bold text-[#F6E2B3]">
              Horoscope Socket Codex ({filteredHoroscopes.length}/{HOROSCOPE_CODEX_ENTRIES.length})
            </h4>
            <span className="text-[10.5px] font-mono text-[#8892A0]">
              Up to {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} equipped slots
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={horoscopeQuery}
                onChange={(e) => setHoroscopeQuery(e.target.value)}
                placeholder="Search Horoscopes by name, bonus (ATK, Luck, EXP), or drop source..."
                aria-label="Search Horoscope Index"
                className="w-full min-w-0 min-h-[36px] pl-8 pr-8 py-1.5 rounded-lg bg-[#0B0F17] border border-white/12 focus:border-sky-400/70 text-xs text-[#F3F4F6] placeholder:text-[#64748B] outline-none"
              />
              {horoscopeQuery && (
                <button
                  type="button"
                  onClick={() => setHoroscopeQuery('')}
                  aria-label="Clear Horoscope Search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9AA4B2] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={signFilter}
              onChange={(e) => setSignFilter(e.target.value as 'all' | ZodiacSignId)}
              aria-label="Filter Horoscopes by Constellation"
              className="w-full sm:w-auto sm:min-w-[165px] min-h-[36px] rounded-lg bg-[#0B0F17] border border-white/12 px-2.5 py-1 text-xs text-[#CBD5E1]"
            >
              <option value="all">All 12 Signs</option>
              {ZODIAC_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.glyph} {b.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5 shrink-0">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'stats', label: `Stats (${counts.stats})` },
                  { id: 'luck', label: `Luck (${counts.luck})` },
                  { id: 'exp', label: `EXP (${counts.exp})` },
                ] as const
              ).map((btn) => {
                const active = categoryFilter === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setCategoryFilter(btn.id)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D4A24C]/20 border-[#D4A24C]/70 text-[#FDE68A]'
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

        {filteredHoroscopes.length === 0 ? (
          <div className="rounded-xl bg-[#131823] border border-white/10 p-5 text-center space-y-1.5">
            <p className="text-xs font-mono text-[#CBD5E1]">
              No Horoscopes matched your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setHoroscopeQuery('');
                setCategoryFilter('all');
                setSignFilter('all');
              }}
              className="text-xs font-mono text-sky-300 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 min-w-0">
            {filteredHoroscopes.map((h) => (
              <div
                key={h.id}
                className="rounded-xl bg-[#131823] border border-white/12 p-4 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase">
                    <span className={CATEGORY_TEXT_CLASS[h.category]}>{h.categoryLabel}</span>
                    <span className={RARITY_TEXT_CLASS[h.rarity] ?? 'text-slate-300'}>
                      {h.rarity}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h5 className="text-sm font-bold text-[#F6E2B3] leading-snug break-words">
                      {h.glyph} {h.name}
                    </h5>
                    <p className="text-[10.5px] font-mono text-[#8892A0]">
                      {h.constellationName}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/[0.08] space-y-0.5">
                    {h.bonuses.map((bonus, idx) => (
                      <p
                        key={idx}
                        className="text-[11.5px] font-mono font-semibold text-emerald-300 leading-snug break-words"
                      >
                        • {bonus}
                      </p>
                    ))}
                  </div>

                  <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">{h.lore}</p>
                </div>

                <p className="pt-2 border-t border-white/[0.08] text-[10.5px] text-[#CBD5E1] leading-snug break-words">
                  <span className="font-mono text-sky-300">Drops: </span>
                  {h.dropSources.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
