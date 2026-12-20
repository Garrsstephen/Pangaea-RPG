import { useMemo, useState } from 'react';
import { Compass, Search, Sparkles, Star, X } from '@/src/components/LucideIcons';
import { ASTRAL_CONSTELLATION_NODES } from '../../data/astralConstellationData';
import { ZODIAC_BRANCHES } from '../../data/zodiacConstellationData';
import {
  ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS,
  ASTRAL_LOOM_SKY_DOMAINS,
  ASTRAL_LOOM_STARTING_POINTS,
  HOROSCOPE_CODEX_ENTRIES,
  type HoroscopeBonusCategory,
} from '../../data/horoscopeCodexData';
import type { ZodiacSignId } from '../../types/game';

const RARITY_BADGE_CLASS: Record<string, string> = {
  Rare: 'bg-sky-950/60 border-sky-400/45 text-sky-200',
  Famed: 'bg-emerald-950/60 border-emerald-400/45 text-emerald-200',
  Ornate: 'bg-amber-950/60 border-amber-400/55 text-amber-200',
  Mythic: 'bg-fuchsia-950/60 border-fuchsia-400/55 text-fuchsia-200',
};

const CATEGORY_BADGE_CLASS: Record<HoroscopeBonusCategory, string> = {
  stats: 'bg-orange-950/60 border-orange-400/50 text-orange-200',
  luck: 'bg-amber-950/60 border-amber-400/50 text-amber-200',
  exp: 'bg-cyan-950/60 border-cyan-400/50 text-cyan-200',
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
    <div className="space-y-4 sm:space-y-5 min-w-0">
      {/* Unified Zodiac Astral Loom Masthead */}
      <div className="bg-[#111827] border border-sky-400/40 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-300 font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Unified Celestial Progression · Replaces Separate Zodiac Tree &amp; Astral Web</span>
            </p>
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] break-words">
              The Zodiac Astral Loom
            </h3>
          </div>
          <span className="text-[11px] font-mono text-sky-200 bg-sky-950/60 border border-sky-400/40 rounded-lg px-2.5 py-1 shrink-0">
            3 Sky Domains · 12 Signs · {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} Horoscope Slots
          </span>
        </div>

        <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
          The night sky is woven into one continuous celestial tapestry divided into{' '}
          <strong className="text-orange-300">Physical</strong>,{' '}
          <strong className="text-sky-300">Magic</strong>, and{' '}
          <strong className="text-emerald-300">Summon</strong> sky domains across all 12 real
          constellations. Every hero begins with{' '}
          <strong className="text-[#FDE68A]">{ASTRAL_LOOM_STARTING_POINTS} starting Astral Point</strong>{' '}
          at their class&apos;s <strong className="text-white">Origin Anchor Node</strong>, weaves through
          connected stars to awaken major <strong className="text-purple-300">Astral Keystones</strong>,
          and unlocks a <strong className="text-amber-300">Horoscope Socket Slot</strong> (up to{' '}
          {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} total) each time a constellation is completed.
        </p>

        {/* 3-Step Progression Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-xl bg-[#0A0F1A] border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-[#FDE68A]">
              1. Origin Anchor ({ASTRAL_LOOM_STARTING_POINTS} Starting Point)
            </p>
            <p className="text-[11.5px] text-[#B7C0CE] leading-snug break-words">
              Begin at your class&apos;s Origin Anchor inside its natural Domain. Earn 1 Astral Point every Tier (T1–T10), then at Tier 10 earn +1 Point every 2 levels up to Lv. 250 so every node on the Star Map is attainable.
            </p>
          </div>
          <div className="rounded-xl bg-[#0A0F1A] border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-purple-300">
              2. Weave to Major Astral Keystones
            </p>
            <p className="text-[11.5px] text-[#B7C0CE] leading-snug break-words">
              Link adjacent stars across real constellations to bridge into neighboring Sky Domains and activate rule-bending Astral Keystones.
            </p>
          </div>
          <div className="rounded-xl bg-[#0A0F1A] border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-amber-300">
              3. Unlock up to {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} Horoscope Slots
            </p>
            <p className="text-[11.5px] text-[#B7C0CE] leading-snug break-words">
              Finishing any constellation opens a Horoscope Socket Slot for Stats, Luck, or EXP Gain Horoscopes—swappable per Activity Loadout.
            </p>
          </div>
        </div>
      </div>

      {/* 3 Sky Domains & 12 Real Constellations */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#FDE68A] font-bold flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>3 Sky Domains Across the 12 Real Constellations</span>
          </h4>
          <span className="text-[10.5px] font-mono text-[#9AA4B2]">
            Free star respec anytime
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 min-w-0">
          {ASTRAL_LOOM_SKY_DOMAINS.map((domain) => (
            <div
              key={domain.id}
              className={`rounded-2xl bg-[#131926] border ${domain.borderClass} p-3.5 sm:p-4 space-y-3 min-w-0`}
            >
              <div className="space-y-1 min-w-0">
                <span
                  className={`inline-block text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${domain.badgeClass}`}
                >
                  {domain.name}
                </span>
                <p className="text-[11px] font-mono text-[#CBD5E1] break-words">
                  {domain.subtitle}
                </p>
                <p className="text-xs text-[#9AA4B2] leading-relaxed break-words">
                  {domain.focusSummary}
                </p>
              </div>

              {/* Class Origin Anchors */}
              <div className="rounded-xl bg-[#0A0F1A] border border-white/10 p-2.5 space-y-1.5 min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  Class Origin Anchors
                </p>
                <div className="space-y-1">
                  {domain.originClasses.map((oc) => (
                    <div
                      key={oc.archetype}
                      className="flex flex-wrap items-center justify-between gap-1 text-[11px] min-w-0"
                    >
                      <span className="font-bold text-[#F3F4F6]">{oc.label}</span>
                      <span className="font-mono text-[10px] text-sky-300 break-words">
                        {oc.anchorNodeName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Constellations in this Domain */}
              <div className="space-y-1.5 min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  Constellations (1 Horoscope Slot Each)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                  {domain.constellationIds.map((signId) => {
                    const branch = branchById[signId];
                    if (!branch) return null;
                    const capstone = branch.stars.find((s) => s.isCapstone);
                    return (
                      <div
                        key={branch.id}
                        className="rounded-lg bg-[#0B101B] border border-white/10 px-2.5 py-2 space-y-0.5 min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="text-xs font-bold text-[#F6E2B3] truncate">
                            {branch.glyph} {branch.name} · {branch.title}
                          </span>
                          <span className="text-[9.5px] font-mono uppercase text-[#9AA4B2] shrink-0">
                            {branch.statFocus.join('/')}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-[#9AA4B2] leading-snug break-words">
                          {branch.stars.length} Stars{capstone ? ` · Capstone: ${capstone.name}` : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Major Astral Keystones */}
      <div className="space-y-2.5 min-w-0">
        <h4 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 shrink-0" />
          <span>Major Astral Keystones ({keystones.length})</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
          {keystones.map((ks) => (
            <div
              key={ks.id}
              className="rounded-2xl bg-[#131926] border p-3.5 sm:p-4 space-y-1.5 min-w-0"
              style={{ borderColor: `${ks.accentHex}66` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-sm font-bold break-words" style={{ color: ks.accentHex }}>
                  {ks.name}
                </h5>
                <span className="text-[10px] font-mono text-[#9AA4B2] uppercase">
                  Major Keystone
                </span>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">{ks.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Searchable & Filterable Horoscope Index */}
      <div className="bg-[#121723] border border-[#D4A24C]/35 rounded-2xl p-3.5 sm:p-5 space-y-3.5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] font-bold">
              Horoscope Socket Codex · Up to {ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS} Equipped Slots
            </p>
            <h4 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] break-words">
              Searchable Horoscope Index ({filteredHoroscopes.length}/{HOROSCOPE_CODEX_ENTRIES.length})
            </h4>
          </div>
          <span className="text-[10.5px] font-mono text-[#9AA4B2]">
            Filter by Stats, Luck, EXP Gain or Sign
          </span>
        </div>

        {/* Mobile-Safe Search + Category + Constellation Filters */}
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-col sm:flex-row gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={horoscopeQuery}
                onChange={(e) => setHoroscopeQuery(e.target.value)}
                placeholder="Search Horoscopes by name, bonus (ATK, Luck, EXP), or drop source..."
                aria-label="Search Horoscope Index"
                className="w-full min-w-0 min-h-[40px] pl-9 pr-9 py-2 rounded-xl bg-[#090D16] border border-white/15 focus:border-sky-400/70 text-xs text-[#F3F4F6] placeholder:text-[#64748B] outline-none"
              />
              {horoscopeQuery && (
                <button
                  type="button"
                  onClick={() => setHoroscopeQuery('')}
                  aria-label="Clear Horoscope Search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded bg-white/5 hover:bg-white/15 text-[#9AA4B2] hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={signFilter}
              onChange={(e) => setSignFilter(e.target.value as 'all' | ZodiacSignId)}
              aria-label="Filter Horoscopes by Constellation"
              className="w-full sm:w-auto sm:min-w-[175px] max-w-full min-h-[40px] rounded-xl bg-[#090D16] border border-white/15 px-3 py-2 text-xs text-[#E2E8F0]"
            >
              <option value="all">All 12 Constellations</option>
              {ZODIAC_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.glyph} {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'stats', label: `Stats (${counts.stats})` },
                { id: 'luck', label: `Luck (${counts.luck})` },
                { id: 'exp', label: `EXP Gain (${counts.exp})` },
              ] as const
            ).map((btn) => {
              const active = categoryFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setCategoryFilter(btn.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                      : 'bg-[#0A0F1A] border-white/10 text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Horoscope Cards Grid */}
        {filteredHoroscopes.length === 0 ? (
          <div className="rounded-xl bg-[#090D16] border border-white/10 p-5 text-center space-y-1">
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
              Reset Horoscope Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 min-w-0">
            {filteredHoroscopes.map((h) => (
              <div
                key={h.id}
                className="rounded-xl bg-[#0B101B] border border-white/12 p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                        CATEGORY_BADGE_CLASS[h.category]
                      }`}
                    >
                      {h.categoryLabel}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
                        RARITY_BADGE_CLASS[h.rarity] ?? 'bg-slate-900 border-white/15 text-slate-200'
                      }`}
                    >
                      {h.rarity}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h5 className="text-sm font-bold text-[#F6E2B3] leading-snug break-words">
                      {h.glyph} {h.name}
                    </h5>
                    <p className="text-[10.5px] font-mono text-[#8892A0]">
                      Constellation: {h.constellationName}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#121929] border border-white/8 p-2.5 space-y-1">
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

                <div className="pt-2 border-t border-white/8 space-y-1 min-w-0">
                  <p className="text-[9.5px] font-mono uppercase tracking-wider text-sky-300 font-bold">
                    Drop Sources
                  </p>
                  <p className="text-[11px] text-[#CBD5E1] leading-snug break-words">
                    {h.dropSources.join(' · ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
