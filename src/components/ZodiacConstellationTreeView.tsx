import { useMemo, useState } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import {
  ALL_ZODIAC_STAR_NODES,
  TOTAL_ZODIAC_STARS,
  ZODIAC_BRANCHES,
  ZODIAC_BRANCH_BY_ID,
  ZODIAC_STAR_BY_ID,
  ZodiacFlatStatKey,
  ZodiacStarNodeDef,
  canRefundZodiacStar,
  canUnlockZodiacStar,
  computeAvailableZodiacStarPoints,
  computeZodiacConstellationBonuses,
  formatZodiacStatList,
  sanitizeZodiacConstellationState,
} from '../data/zodiacConstellationData';
import type { HeroBuildState, ZodiacSignId } from '../types/game';
import { useResolvedUiLayout } from '../utils/uiLayoutSettings';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface ZodiacConstellationTreeViewProps {
  hero: HeroBuildState;
  onToggleZodiacStar?: (starId: string) => void;
  onResetZodiacConstellation?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

const STAT_FILTER_OPTIONS: Array<{ key: 'all' | ZodiacFlatStatKey; label: string; colorClass: string }> = [
  { key: 'all', label: 'All 12', colorClass: 'text-[#F6E2B3]' },
  { key: 'hp', label: 'HP', colorClass: 'text-emerald-300' },
  { key: 'atk', label: 'ATK', colorClass: 'text-rose-300' },
  { key: 'mag', label: 'MAG', colorClass: 'text-violet-300' },
  { key: 'def', label: 'DEF', colorClass: 'text-amber-300' },
  { key: 'res', label: 'RES', colorClass: 'text-cyan-300' },
  { key: 'spd', label: 'SPD', colorClass: 'text-sky-300' },
];

const PIXEL_BG_STARS: Array<[number, number, number]> = [
  [18, 22, 2], [52, 46, 2], [96, 26, 2], [134, 58, 2], [180, 24, 2], [238, 38, 2],
  [276, 18, 2], [326, 36, 2], [388, 24, 2], [402, 74, 2], [38, 114, 2], [88, 206, 2],
  [148, 214, 2], [204, 198, 2], [268, 212, 2], [332, 202, 2], [392, 196, 2], [24, 216, 2],
  [114, 152, 2], [254, 88, 2], [312, 158, 2], [176, 146, 2],
];

/**
 * Renders a crisp 64-bit pixel-art star sprite (integer-grid rects with dark #090d16 ink outline, zero white halo).
 */
function PixelStarNodeSprite({
  x,
  y,
  isCapstone,
  allocated,
  reachable,
  selected,
  accentHex,
  secondaryHex,
}: {
  x: number;
  y: number;
  isCapstone: boolean;
  allocated: boolean;
  reachable: boolean;
  selected: boolean;
  accentHex: string;
  secondaryHex: string;
}) {
  const px = isCapstone ? 3 : 2;
  const fillCore = allocated ? '#FEF9C3' : reachable ? secondaryHex : '#64748B';
  const fillOuter = allocated ? accentHex : reachable ? '#94A3B8' : '#334155';
  const ink = '#090D16';

  return (
    <g transform={`translate(${Math.round(x)}, ${Math.round(y)})`} shapeRendering="crispEdges">
      {/* Crisp selection frame (dark ink + gold corners, zero blurry halo) */}
      {selected && (
        <>
          <rect x={-px * 5} y={-px * 5} width={px * 10} height={px * 10} fill="none" stroke={ink} strokeWidth={4} />
          <rect
            x={-px * 5}
            y={-px * 5}
            width={px * 10}
            height={px * 10}
            fill="none"
            stroke="#FDE68A"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        </>
      )}

      {/* Dark #090d16 pixel ink silhouette */}
      <rect x={-px * 3} y={-px * 2} width={px * 6} height={px * 4} fill={ink} />
      <rect x={-px * 2} y={-px * 3} width={px * 4} height={px * 6} fill={ink} />
      <rect x={-px * 4} y={-px} width={px * 8} height={px * 2} fill={ink} />
      <rect x={-px} y={-px * 4} width={px * 2} height={px * 8} fill={ink} />

      {/* Pixel star rays */}
      <rect x={-px * 3} y={-px * 0.5} width={px * 6} height={px} fill={fillOuter} />
      <rect x={-px * 0.5} y={-px * 3} width={px} height={px * 6} fill={fillOuter} />
      <rect x={-px * 2} y={-px * 2} width={px * 4} height={px * 4} fill={fillOuter} />

      {/* Inner luminous pixel core */}
      <rect x={-px} y={-px} width={px * 2} height={px * 2} fill={fillCore} />

      {/* Extra capstone crown pips */}
      {isCapstone && (
        <>
          <rect x={-px * 4} y={-px * 4} width={px} height={px} fill={allocated ? '#FDE68A' : '#475569'} />
          <rect x={px * 3} y={-px * 4} width={px} height={px} fill={allocated ? '#FDE68A' : '#475569'} />
          <rect x={-px * 4} y={px * 3} width={px} height={px} fill={allocated ? '#FDE68A' : '#475569'} />
          <rect x={px * 3} y={px * 3} width={px} height={px} fill={allocated ? '#FDE68A' : '#475569'} />
        </>
      )}
    </g>
  );
}

export function ZodiacConstellationTreeView({
  hero,
  onToggleZodiacStar,
  onResetZodiacConstellation,
  onOpenEncyclopaedia,
}: ZodiacConstellationTreeViewProps) {
  const uiLayout = useResolvedUiLayout();
  const state = useMemo(
    () => sanitizeZodiacConstellationState(hero.zodiacConstellation),
    [hero.zodiacConstellation]
  );
  const [activeSignId, setActiveSignId] = useState<ZodiacSignId>(state.focusedSignId ?? 'aries');
  const [selectedStarId, setSelectedStarId] = useState<string>(
    ZODIAC_BRANCH_BY_ID[state.focusedSignId ?? 'aries'].stars[0].id
  );
  const [statFilter, setStatFilter] = useState<'all' | ZodiacFlatStatKey>('all');

  const unlockedSet = useMemo(() => new Set(state.unlockedStarIds), [state.unlockedStarIds]);
  const bonuses = useMemo(() => computeZodiacConstellationBonuses(hero), [hero]);
  const pointsInfo = useMemo(() => computeAvailableZodiacStarPoints(hero), [hero]);

  const activeBranch = ZODIAC_BRANCH_BY_ID[activeSignId] ?? ZODIAC_BRANCHES[0];
  const selectedStar: ZodiacStarNodeDef =
    (selectedStarId && ZODIAC_STAR_BY_ID[selectedStarId]?.signId === activeBranch.id
      ? ZODIAC_STAR_BY_ID[selectedStarId]
      : activeBranch.stars.find((s) => !unlockedSet.has(s.id)) ?? activeBranch.stars[4]) ??
    activeBranch.stars[0];

  const selectedAllocated = unlockedSet.has(selectedStar.id);
  const unlockCheck = canUnlockZodiacStar(hero, selectedStar.id);
  const refundCheck = canRefundZodiacStar(state, selectedStar.id);

  const visibleBranches = useMemo(() => {
    if (statFilter === 'all') return ZODIAC_BRANCHES;
    return ZODIAC_BRANCHES.filter((b) =>
      b.stars.some((s) => (s.stats[statFilter] ?? 0) > 0)
    );
  }, [statFilter]);

  const handleSelectSign = (signId: ZodiacSignId) => {
    setActiveSignId(signId);
    const branch = ZODIAC_BRANCH_BY_ID[signId];
    const nextStar = branch.stars.find((s) => !unlockedSet.has(s.id)) ?? branch.stars[branch.stars.length - 1];
    setSelectedStarId(nextStar.id);
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Header & Points Economy Banner */}
      <div className="bg-[#121723] border-2 border-[#090D16] outline outline-1 outline-[#D4A24C]/45 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#090D16] border border-[#D4A24C]/55 text-[10px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                12 Zodiac Star Signs
              </span>
              <span className="text-[11px] font-mono text-[#7DD3FC] tabular-nums">
                {bonuses.unlockedStarCount}/{TOTAL_ZODIAC_STARS} Stars · {bonuses.completedSignIds.length}/12 Capstones
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-snug break-words">
              Zodiac Constellation Tree
            </h3>
            <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
              Trace authentic star chains across all 12 Zodiac Signs to gain permanent{' '}
              <strong className="text-[#FDE68A]">Flat Stat increases</strong> (Base → Flat layer).
              Earn Star Points from Hero Levels, Tiers, and Standard Realm clears — respec freely anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#090D16] border border-[#D4A24C]/55 text-left">
              <p className="text-[9.5px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                Star Points
              </p>
              <p className="text-sm font-mono font-bold text-[#FDE68A] tabular-nums">
                {pointsInfo.available}{' '}
                <span className="text-[11px] font-normal text-[#94A3B8]">
                  / {pointsInfo.total}
                </span>
              </p>
            </div>

            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() =>
                  onOpenEncyclopaedia({
                    tab: 'guide',
                    chapterId: 'classes_ascensions',
                    articleId: 'zodiac_constellation_tree',
                  })
                }
                title="Read Zodiac Constellation rules in Encyclopedia"
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0E1624] hover:bg-[#17243A] border border-sky-400/45 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Guide</span>
              </button>
            )}

            <button
              type="button"
              disabled={bonuses.unlockedStarCount <= 0}
              onClick={() => onResetZodiacConstellation?.()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1C1624] hover:bg-[#2A2036] disabled:opacity-45 border border-rose-400/45 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Respec All</span>
            </button>
          </div>
        </div>

        {/* Live Flat Stat Totals Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
          {[
            { label: 'Flat HP', val: bonuses.flat.hp, cls: 'text-emerald-300 border-emerald-400/35' },
            { label: 'Flat ATK', val: bonuses.flat.atk, cls: 'text-rose-300 border-rose-400/35' },
            { label: 'Flat MAG', val: bonuses.flat.mag, cls: 'text-violet-300 border-violet-400/35' },
            { label: 'Flat DEF', val: bonuses.flat.def, cls: 'text-amber-300 border-amber-400/35' },
            { label: 'Flat RES', val: bonuses.flat.res, cls: 'text-cyan-300 border-cyan-400/35' },
            { label: 'Flat SPD', val: bonuses.flat.spd, cls: 'text-sky-300 border-sky-400/35' },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-xl bg-[#090D16] border px-2.5 py-1.5 min-w-0 ${item.cls}`}
            >
              <p className="text-[9.5px] font-mono uppercase tracking-wider text-[#9AA4B2] truncate">
                {item.label}
              </p>
              <p className="text-sm font-mono font-bold tabular-nums">
                +{item.val}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Stat Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#9AA4B2] mr-1">
          Filter Sign Stat:
        </span>
        {STAT_FILTER_OPTIONS.map((opt) => {
          const active = statFilter === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatFilter(opt.key)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1D2436] border-[#D4A24C] text-[#FDE68A]'
                  : 'bg-[#0C101A] border-white/10 hover:border-white/25 ' + opt.colorClass
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* 12 Zodiac Sign Selector Grid */}
      <div
        className={`grid gap-2 ${
          uiLayout.isMobile
            ? 'grid-cols-2'
            : uiLayout.isTablet
              ? 'grid-cols-3 sm:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
        }`}
      >
        {visibleBranches.map((branch) => {
          const count = branch.stars.filter((s) => unlockedSet.has(s.id)).length;
          const isComplete = count === branch.stars.length;
          const isSelected = branch.id === activeBranch.id;
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => handleSelectSign(branch.id)}
              className={`rounded-xl border-2 p-2.5 text-left transition-all cursor-pointer min-w-0 flex flex-col gap-1 ${
                isSelected
                  ? 'bg-[#171E30] border-[#FDE68A] shadow-[0_0_0_2px_#090D16]'
                  : isComplete
                    ? 'bg-[#121C24] border-emerald-400/50 hover:border-emerald-300'
                    : count > 0
                      ? 'bg-[#121622] border-[#D4A24C]/45 hover:border-[#D4A24C]'
                      : 'bg-[#0B0F18] border-[#090D16] outline outline-1 outline-white/10 hover:outline-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-6 h-6 rounded-md bg-[#090D16] border border-white/15 flex items-center justify-center text-sm shrink-0"
                    style={{ color: branch.accentHex }}
                    aria-hidden="true"
                  >
                    {branch.glyph}
                  </span>
                  <span className="text-xs font-display font-bold text-[#F3F4F6] truncate">
                    {branch.name}
                  </span>
                </span>
                <span
                  className={`text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                    isComplete ? 'text-emerald-300' : count > 0 ? 'text-[#FDE68A]' : 'text-[#64748B]'
                  }`}
                >
                  {count}/5
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                <span style={{ color: branch.secondaryHex }}>{branch.element}</span>
                <span className="text-[#9AA4B2] uppercase">
                  {branch.statFocus.slice(0, 2).join('/')}
                </span>
              </div>

              {/* 5 Pixel Star Progress Pips */}
              <div className="flex items-center gap-1 pt-0.5" aria-hidden="true">
                {branch.stars.map((s) => {
                  const lit = unlockedSet.has(s.id);
                  return (
                    <span
                      key={s.id}
                      className={`h-1.5 flex-1 rounded-[1px] border border-[#090D16] ${
                        lit
                          ? s.isCapstone
                            ? 'bg-[#FDE68A]'
                            : ''
                          : 'bg-[#1E293B]'
                      }`}
                      style={lit && !s.isCapstone ? { backgroundColor: branch.accentHex } : undefined}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive 64-Bit Pixel-Art Constellation Canvas + Star Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 min-w-0">
        {/* Left: Pixel-Art Star Chain Canvas */}
        <div className="xl:col-span-2 bg-[#090D16] border-2 border-[#D4A24C]/40 rounded-2xl p-3 sm:p-4 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p
                className="text-[10px] font-mono uppercase tracking-[0.16em]"
                style={{ color: activeBranch.secondaryHex }}
              >
                {activeBranch.element} Sign · {activeBranch.title}
              </p>
              <h4 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] break-words">
                {activeBranch.glyph} {activeBranch.name} Constellation
              </h4>
            </div>
            <p className="text-[11px] font-mono text-[#9AA4B2] break-words max-w-md">
              {activeBranch.summary}
            </p>
          </div>

          <div className="rounded-xl overflow-hidden border-2 border-[#090D16] bg-[#070A12]">
            <svg
              viewBox="0 0 420 240"
              className="w-full h-auto block select-none"
              style={{ imageRendering: 'pixelated' }}
              shapeRendering="crispEdges"
              role="img"
              aria-label={`${activeBranch.name} Zodiac Constellation star chain`}
            >
              {/* Deep Cosmic Night Sky (dark #090d16 ink tone, no white halos) */}
              <rect x="0" y="0" width="420" height="240" fill="#090D16" />
              <rect x="4" y="4" width="412" height="232" fill="#0C1220" stroke="#1E293B" strokeWidth="2" />

              {/* Subtle pixel grid ticks */}
              {[60, 120, 180].map((gy) => (
                <line key={`gh-${gy}`} x1="6" y1={gy} x2="414" y2={gy} stroke="#141E33" strokeWidth="1" />
              ))}
              {[84, 168, 252, 336].map((gx) => (
                <line key={`gv-${gx}`} x1={gx} y1="6" x2={gx} y2="234" stroke="#141E33" strokeWidth="1" />
              ))}

              {/* Background pixel stars */}
              {PIXEL_BG_STARS.map(([sx, sy, sz], i) => (
                <rect
                  key={`bg-${i}`}
                  x={sx}
                  y={sy}
                  width={sz}
                  height={sz}
                  fill={i % 4 === 0 ? activeBranch.secondaryHex : '#475569'}
                  opacity={i % 3 === 0 ? 0.55 : 0.35}
                />
              ))}

              {/* Extra astronomical silhouette lines */}
              {(activeBranch.extraConstellationEdges ?? []).map(([iA, iB], idx) => {
                const a = activeBranch.stars[iA];
                const b = activeBranch.stars[iB];
                if (!a || !b) return null;
                const bothLit = unlockedSet.has(a.id) && unlockedSet.has(b.id);
                return (
                  <line
                    key={`extra-${idx}`}
                    x1={a.localX}
                    y1={a.localY}
                    x2={b.localX}
                    y2={b.localY}
                    stroke={bothLit ? activeBranch.accentHex : '#23304A'}
                    strokeWidth={bothLit ? 2 : 1}
                    strokeDasharray="4 4"
                    opacity={bothLit ? 0.65 : 0.45}
                  />
                );
              })}

              {/* Primary sequential star-chain connectors */}
              {activeBranch.stars.slice(1).map((star, idx) => {
                const prev = activeBranch.stars[idx];
                const prevLit = unlockedSet.has(prev.id);
                const curLit = unlockedSet.has(star.id);
                const bothLit = prevLit && curLit;
                return (
                  <g key={`edge-${prev.id}-${star.id}`}>
                    <line
                      x1={prev.localX}
                      y1={prev.localY}
                      x2={star.localX}
                      y2={star.localY}
                      stroke="#090D16"
                      strokeWidth={6}
                    />
                    <line
                      x1={prev.localX}
                      y1={prev.localY}
                      x2={star.localX}
                      y2={star.localY}
                      stroke={bothLit ? activeBranch.accentHex : prevLit ? activeBranch.secondaryHex : '#334155'}
                      strokeWidth={bothLit ? 3 : 2}
                      strokeDasharray={bothLit ? undefined : '5 4'}
                    />
                  </g>
                );
              })}

              {/* Interactive Pixel Star Nodes */}
              {activeBranch.stars.map((star) => {
                const allocated = unlockedSet.has(star.id);
                const check = canUnlockZodiacStar(hero, star.id);
                const isSelected = selectedStar.id === star.id;
                const labelY = star.localY > 170 ? star.localY - 22 : star.localY + 24;
                return (
                  <g
                    key={star.id}
                    onClick={() => setSelectedStarId(star.id)}
                    onDoubleClick={() => {
                      setSelectedStarId(star.id);
                      if (!allocated && check.ok) {
                        onToggleZodiacStar?.(star.id);
                      }
                    }}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`${star.name} (${star.astronomicalDesignation})`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedStarId(star.id);
                      }
                    }}
                  >
                    {/* Generous invisible hit area for mobile touch */}
                    <rect
                      x={star.localX - 24}
                      y={star.localY - 24}
                      width="48"
                      height="48"
                      fill="transparent"
                    />
                    <PixelStarNodeSprite
                      x={star.localX}
                      y={star.localY}
                      isCapstone={star.isCapstone}
                      allocated={allocated}
                      reachable={!allocated && check.ok}
                      selected={isSelected}
                      accentHex={activeBranch.accentHex}
                      secondaryHex={activeBranch.secondaryHex}
                    />
                    {/* Star Name Label with crisp dark backing */}
                    <rect
                      x={star.localX - 42}
                      y={labelY - 10}
                      width="84"
                      height="14"
                      fill="#090D16"
                      opacity="0.88"
                    />
                    <text
                      x={star.localX}
                      y={labelY}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="700"
                      fill={allocated ? '#FDE68A' : isSelected ? '#FFFFFF' : '#CBD5E1'}
                    >
                      {star.isCapstone ? `★ ${star.name}` : star.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile-Friendly Quick Chain Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {activeBranch.stars.map((star) => {
              const allocated = unlockedSet.has(star.id);
              const isSel = selectedStar.id === star.id;
              return (
                <button
                  key={star.id}
                  type="button"
                  onClick={() => setSelectedStarId(star.id)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer min-w-0 ${
                    isSel
                      ? 'bg-[#1D2538] border-[#FDE68A] text-[#FDE68A]'
                      : allocated
                        ? 'bg-[#111C26] border-emerald-400/45 text-emerald-200'
                        : 'bg-[#0C101A] border-white/10 text-[#9AA4B2] hover:border-white/25'
                  }`}
                >
                  <p className="text-[10px] font-mono font-bold truncate">
                    {star.order}. {star.name}
                  </p>
                  <p className="text-[9.5px] font-mono opacity-80 truncate">
                    {star.isCapstone ? 'Capstone · 2pt' : '1 Star Pt'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Star Inspector */}
        <div className="bg-[#121723] border-2 border-[#090D16] outline outline-1 outline-white/15 rounded-2xl p-4 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-3 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-[10px] font-mono uppercase tracking-[0.14em]"
                  style={{ color: activeBranch.secondaryHex }}
                >
                  {activeBranch.name} · Star {selectedStar.order} of 5
                  {selectedStar.isCapstone ? ' · Zodiac Capstone' : ''}
                </p>
                <h4 className="text-lg font-display font-bold text-[#F6E2B3] leading-snug break-words">
                  {selectedStar.name}
                </h4>
                <p className="text-[11px] font-mono text-[#94A3B8]">
                  {selectedStar.astronomicalDesignation}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold shrink-0 ${
                  selectedAllocated
                    ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#090D16] border-[#D4A24C]/50 text-[#FDE68A]'
                }`}
              >
                {selectedAllocated
                  ? 'Attuned'
                  : `${selectedStar.pointCost} Pt${selectedStar.pointCost === 1 ? '' : 's'}`}
              </span>
            </div>

            {/* Flat Stat Payload Box */}
            <div className="rounded-xl bg-[#090D16] border border-white/10 p-3 space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C]">
                Permanent Flat Stat Grants
              </p>
              <div className="flex flex-wrap gap-1.5">
                {formatZodiacStatList(selectedStar.stats).map((line) => (
                  <span
                    key={line}
                    className="px-2 py-1 rounded-md bg-[#141C2B] border border-[#D4A24C]/40 text-xs font-mono font-bold text-[#F6E2B3]"
                  >
                    {line}
                  </span>
                ))}
              </div>
              <p className="text-[10.5px] font-mono text-[#7DD3FC] leading-relaxed pt-1 break-words">
                Enters the Base → Flat pipeline cleanly. Flat DEF scales Guard &amp; Physical/Bleed/Poison DR; Flat RES scales Heal, Ward &amp; Cleanse (65% passive mitigation cap preserved).
              </p>
            </div>

            <p className="text-xs text-[#CBD5E1] leading-relaxed break-words italic">
              “{selectedStar.lore}”
            </p>

            {selectedStar.requiresStarId && !selectedAllocated && (
              <p className="text-[11px] font-mono text-[#9AA4B2] break-words">
                Prerequisite:{' '}
                <span
                  className={
                    unlockedSet.has(selectedStar.requiresStarId)
                      ? 'text-emerald-300 font-bold'
                      : 'text-amber-300 font-bold'
                  }
                >
                  {ZODIAC_STAR_BY_ID[selectedStar.requiresStarId]?.name}
                </span>
              </p>
            )}
          </div>

          {/* Primary Action Button */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            {selectedAllocated ? (
              <button
                type="button"
                disabled={!refundCheck.ok}
                onClick={() => onToggleZodiacStar?.(selectedStar.id)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#2A1721] hover:bg-[#3A1F2D] disabled:opacity-45 border border-rose-400/55 text-xs font-bold text-rose-100 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                {refundCheck.ok
                  ? `Refund ${selectedStar.name} (+${selectedStar.pointCost} Star Pt${selectedStar.pointCost === 1 ? '' : 's'})`
                  : refundCheck.reason}
              </button>
            ) : (
              <button
                type="button"
                disabled={!unlockCheck.ok}
                onClick={() => onToggleZodiacStar?.(selectedStar.id)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A24C] to-[#F59E0B] hover:brightness-110 disabled:opacity-45 disabled:grayscale text-[#090D16] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-all shadow-lg"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {unlockCheck.ok
                    ? `Attune ${selectedStar.name} (${selectedStar.pointCost} Star Pt${selectedStar.pointCost === 1 ? '' : 's'})`
                    : unlockCheck.reason}
                </span>
              </button>
            )}
            <p className="text-[10px] font-mono text-[#64748B] text-center break-words">
              {ALL_ZODIAC_STAR_NODES.filter((s) => unlockedSet.has(s.id)).length} attuned · Next Star Point every 3 Hero Levels, every Tier, or Realm clear.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
