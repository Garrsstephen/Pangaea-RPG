import { useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  ASTRAL_CONSTELLATION_EDGES,
  ASTRAL_CONSTELLATION_NODES,
  ASTRAL_CONSTELLATION_NODE_MAP,
  ASTRAL_GLYPHS,
  ASTRAL_GLYPH_BY_ID,
  AstralConstellationNodeDef,
  canRefundConstellationNode,
  canUnlockConstellationNode,
  computeAstralConstellationBonuses,
  getGlyphUpgradeCostShards,
  getNodesWithinGlyphRadius,
  isAstralConstellationUnlocked,
  sanitizeAstralConstellationState,
} from '../data/astralConstellationData';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import { computeHeroTotalStats } from '../data/lootData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import type { AstralGlyphId, HeroBuildState } from '../types/game';
import { PixelLockPadlockIcon, PixelStygianRiftIcon } from './PixelUiIcons';
import { ZodiacConstellationTreeView } from './ZodiacConstellationTreeView';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import { computeAvailableZodiacStarPoints } from '../data/zodiacConstellationData';

interface AstralConstellationViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onToggleConstellationNode?: (nodeId: string) => void;
  onSocketAstralGlyph?: (socketNodeId: string, glyphId: AstralGlyphId | null) => void;
  onUpgradeAstralGlyph?: (glyphId: AstralGlyphId) => void;
  onResetConstellationWeb?: () => void;
  onToggleZodiacStar?: (starId: string) => void;
  onResetZodiacConstellation?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

export function AstralConstellationView({
  hero,
  forgeEndgame,
  onToggleConstellationNode,
  onSocketAstralGlyph,
  onUpgradeAstralGlyph,
  onResetConstellationWeb,
  onToggleZodiacStar,
  onResetZodiacConstellation,
  onOpenEncyclopaedia,
}: AstralConstellationViewProps) {
  const [constellationMode, setConstellationMode] = useState<'zodiac' | 'astral'>('zodiac');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('core_origin');
  const [inspectorTab, setInspectorTab] = useState<'star' | 'glyphs'>('star');

  const zodiacPoints = useMemo(() => computeAvailableZodiacStarPoints(hero), [hero]);
  const isUnlocked = isAstralConstellationUnlocked(hero, forgeEndgame);
  const state = useMemo(
    () => sanitizeAstralConstellationState(hero.astralConstellation),
    [hero.astralConstellation]
  );
  const unlockedSet = useMemo(() => new Set(state.unlockedNodeIds), [state.unlockedNodeIds]);
  const bonuses = useMemo(
    () => computeAstralConstellationBonuses(hero, forgeEndgame),
    [hero, forgeEndgame]
  );
  const totals = useMemo(() => computeHeroTotalStats(hero, forgeEndgame), [hero, forgeEndgame]);
  const statsSnapshot = useMemo(
    () => ({
      atk: totals.atk,
      mag: totals.mag,
      def: totals.def,
      spd: totals.spd,
      activeSkillCount: (hero.equippedActiveSkillIds ?? []).length,
    }),
    [totals.atk, totals.mag, totals.def, totals.spd, hero.equippedActiveSkillIds]
  );

  const selectedNode: AstralConstellationNodeDef =
    ASTRAL_CONSTELLATION_NODE_MAP[selectedNodeId] ?? ASTRAL_CONSTELLATION_NODES[0];
  const selectedIsAllocated = unlockedSet.has(selectedNode.id);
  const selectedCanUnlock = canUnlockConstellationNode(state, selectedNode.id, statsSnapshot);
  const selectedCanRefund = canRefundConstellationNode(state, selectedNode.id);
  const stygianShards = forgeEndgame?.stygianShards ?? 0;
  const isBerserker = getEffectiveAscensionId(hero) === 'warrior_berserker';

  const allocatedNonCoreCount = Math.max(0, state.unlockedNodeIds.length - 1);
  const selectedGlyphId =
    selectedNode.kind === 'glyph_socket' ? state.socketedGlyphs[selectedNode.id] ?? null : null;
  const selectedGlyph = selectedGlyphId ? ASTRAL_GLYPH_BY_ID[selectedGlyphId] : null;
  const selectedAmpMult = bonuses.amplifiedNodeIds[selectedNode.id] ?? 1;

  const modeSwitcher = (
    <div className="flex flex-wrap items-center gap-2 bg-[#0C101A] border border-white/10 rounded-2xl p-1.5">
      <button
        type="button"
        onClick={() => setConstellationMode('zodiac')}
        className={`flex-1 min-w-[160px] min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
          constellationMode === 'zodiac'
            ? 'bg-[#1D2436] border border-[#D4A24C]/70 text-[#FDE68A]'
            : 'text-[#9AA4B2] hover:text-white hover:bg-white/5 border border-transparent'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">Zodiac Constellation Tree (12 Signs)</span>
        {zodiacPoints.available > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-[#D4A24C]/25 border border-[#D4A24C]/60 text-[10px] font-mono text-[#FDE68A] tabular-nums shrink-0">
            {zodiacPoints.available} Pt
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => setConstellationMode('astral')}
        className={`flex-1 min-w-[160px] min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
          constellationMode === 'astral'
            ? 'bg-[#1E1630] border border-purple-400/70 text-purple-100'
            : 'text-[#9AA4B2] hover:text-white hover:bg-white/5 border border-transparent'
        }`}
      >
        <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
        <span className="truncate">Astral Keystones Web (Tier 10)</span>
        {!isUnlocked && <PixelLockPadlockIcon className="w-3.5 h-3.5 text-purple-300 shrink-0" />}
      </button>
    </div>
  );

  if (constellationMode === 'zodiac') {
    return (
      <div className="space-y-4">
        {modeSwitcher}
        <ZodiacConstellationTreeView
          hero={hero}
          onToggleZodiacStar={onToggleZodiacStar}
          onResetZodiacConstellation={onResetZodiacConstellation}
          onOpenEncyclopaedia={onOpenEncyclopaedia}
        />
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <div className="space-y-4">
        {modeSwitcher}
        <div className="bg-[#141822] border border-white/10 rounded-2xl p-6 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0D1017] border border-purple-400/40 flex items-center justify-center">
            <PixelLockPadlockIcon className="w-7 h-7 text-purple-300" />
          </div>
          <h3 className="text-lg font-display font-bold text-[#F6E2B3]">
            Tier 10 Astral Constellation Web Sealed
          </h3>
          <p className="text-xs text-[#9AA4B2] max-w-md mx-auto leading-relaxed">
            Reach <strong className="text-amber-300">Tier 10</strong> to attune the
            Astral Constellation Web, socket Astral Glyphs earned from Stygian Soul-Rifts, and bend the
            rules of combat with Endgame Keystones.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {modeSwitcher}
      {/* Header Summary Bar */}
      <div className="bg-[#141822] border border-purple-400/35 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-purple-400/50 flex items-center justify-center shrink-0">
            <PixelStygianRiftIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] truncate">
              Astral Constellation Web · Tier 10 Endgame
            </h3>
            <p className="text-[11px] font-mono text-[#CBD5E1]">
              {allocatedNonCoreCount} Stars Attuned · {state.unlockedGlyphIds.length}/5 Glyphs ·{' '}
              {bonuses.activeKeystones.length} Keystone{bonuses.activeKeystones.length === 1 ? '' : 's'} Active
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={allocatedNonCoreCount <= 0}
            onClick={() => onResetConstellationWeb?.()}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1D1824] hover:bg-[#292033] disabled:opacity-45 border border-purple-400/40 text-xs font-semibold text-purple-200 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Web</span>
          </button>
        </div>
      </div>

      {/* Main Constellation SVG + Inspector Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Interactive SVG Constellation Canvas */}
        <div className="xl:col-span-2 bg-[#090B12] border border-purple-400/30 rounded-2xl p-2 sm:p-3 overflow-hidden relative">
          <svg
            viewBox="0 0 1000 640"
            className="w-full h-auto select-none rounded-xl"
            role="img"
            aria-label="Astral Constellation Star Map"
          >
            <defs>
              <radialGradient id="astral-nebula-bg" cx="50%" cy="50%" r="65%">
                <stop offset="0%" stopColor="#1E1838" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#0D111E" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#06070C" stopOpacity="1" />
              </radialGradient>
              <filter id="astral-node-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="1000" height="640" fill="url(#astral-nebula-bg)" rx="14" />

            {/* Subtle background starlight grid */}
            {[
              [80, 60], [180, 175], [460, 75], [560, 110], [820, 65], [925, 195],
              [95, 340], [210, 560], [495, 575], [640, 580], [880, 410], [930, 585],
              [430, 210], [580, 430], [320, 315], [690, 315],
            ].map(([sx, sy], idx) => (
              <circle
                key={`bgstar-${idx}`}
                cx={sx}
                cy={sy}
                r={idx % 3 === 0 ? 1.8 : 1.1}
                fill="#E2E8F0"
                opacity={0.28 + (idx % 4) * 0.12}
              />
            ))}

            {/* Quadrant Headers */}
            <text x="36" y="34" fill="#38BDF8" fontSize="13" fontWeight="700" fontFamily="monospace" opacity="0.78">
              NW · GLASS ASTRAL CANNON (WARD &amp; CRIT)
            </text>
            <text x="964" y="34" textAnchor="end" fill="#FBBF24" fontSize="13" fontWeight="700" fontFamily="monospace" opacity="0.78">
              NE · IRONCLAD BASTION (ARMOR &amp; PARRY)
            </text>
            <text x="36" y="618" fill="#34D399" fontSize="13" fontWeight="700" fontFamily="monospace" opacity="0.78">
              SW · AVATAR OF THE SWARM (SUMMONS &amp; PETS)
            </text>
            <text x="964" y="618" textAnchor="end" fill="#FB7185" fontSize="13" fontWeight="700" fontFamily="monospace" opacity="0.78">
              SE · HEMORRHAGIC PACT (BLEED &amp; BLOOD-WARD)
            </text>

            {/* Glyph Radius Rings */}
            {ASTRAL_CONSTELLATION_NODES.filter(
              (n) => n.kind === 'glyph_socket' && unlockedSet.has(n.id)
            ).map((sock) => {
              const gId = state.socketedGlyphs[sock.id];
              const glyphDef = gId ? ASTRAL_GLYPH_BY_ID[gId] : null;
              const color = glyphDef?.accentHex ?? '#94A3B8';
              const radius = sock.glyphRadius ?? 175;
              return (
                <g key={`radius-${sock.id}`}>
                  <circle
                    cx={sock.x}
                    cy={sock.y}
                    r={radius}
                    fill={color}
                    fillOpacity={glyphDef ? 0.08 : 0.03}
                    stroke={color}
                    strokeOpacity={glyphDef ? 0.55 : 0.25}
                    strokeWidth={glyphDef ? 1.8 : 1.2}
                    strokeDasharray={glyphDef ? undefined : '6 6'}
                  />
                </g>
              );
            })}

            {/* Connection Edges */}
            {ASTRAL_CONSTELLATION_EDGES.map(([aId, bId]) => {
              const a = ASTRAL_CONSTELLATION_NODE_MAP[aId];
              const b = ASTRAL_CONSTELLATION_NODE_MAP[bId];
              if (!a || !b) return null;
              const aUnl = unlockedSet.has(aId);
              const bUnl = unlockedSet.has(bId);
              const both = aUnl && bUnl;
              const one = aUnl || bUnl;
              const strokeColor = both ? b.accentHex : one ? '#94A3B8' : '#334155';
              return (
                <line
                  key={`edge-${aId}-${bId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={strokeColor}
                  strokeWidth={both ? 3.2 : 1.8}
                  strokeOpacity={both ? 0.9 : one ? 0.45 : 0.28}
                  strokeDasharray={both ? undefined : one ? '5 4' : '3 6'}
                />
              );
            })}

            {/* Star Nodes */}
            {ASTRAL_CONSTELLATION_NODES.map((node) => {
              const allocated = unlockedSet.has(node.id);
              const check = canUnlockConstellationNode(state, node.id, statsSnapshot);
              const reachable = !allocated && check.ok && stygianShards >= node.shardCost;
              const isSelected = selectedNodeId === node.id;
              const radius =
                node.kind === 'core'
                  ? 26
                  : node.kind === 'keystone'
                    ? 24
                    : node.kind === 'glyph_socket'
                      ? 20
                      : node.kind === 'rare'
                        ? 19
                        : 15;
              const gId = node.kind === 'glyph_socket' ? state.socketedGlyphs[node.id] : null;
              const ampMult = bonuses.amplifiedNodeIds[node.id] ?? 1;

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {isSelected && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + 8}
                      fill="none"
                      stroke="#FDE68A"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}
                  {node.kind === 'keystone' ? (
                    <polygon
                      points={`${node.x},${node.y - radius} ${node.x + radius},${node.y} ${node.x},${node.y + radius} ${node.x - radius},${node.y}`}
                      fill={allocated ? node.accentHex : '#131722'}
                      fillOpacity={allocated ? 0.28 : 0.92}
                      stroke={allocated ? node.accentHex : reachable ? '#E2E8F0' : '#475569'}
                      strokeWidth={allocated ? 3 : 2}
                      filter={allocated ? 'url(#astral-node-glow)' : undefined}
                    />
                  ) : node.kind === 'glyph_socket' ? (
                    <rect
                      x={node.x - radius}
                      y={node.y - radius}
                      width={radius * 2}
                      height={radius * 2}
                      rx={6}
                      fill={allocated ? (gId ? ASTRAL_GLYPH_BY_ID[gId].accentHex : node.accentHex) : '#131722'}
                      fillOpacity={allocated ? (gId ? 0.35 : 0.2) : 0.92}
                      stroke={allocated ? (gId ? ASTRAL_GLYPH_BY_ID[gId].accentHex : node.accentHex) : reachable ? '#E2E8F0' : '#475569'}
                      strokeWidth={allocated ? 2.8 : 1.8}
                      filter={allocated ? 'url(#astral-node-glow)' : undefined}
                    />
                  ) : (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill={allocated ? node.accentHex : '#131722'}
                      fillOpacity={allocated ? 0.28 : 0.92}
                      stroke={allocated ? node.accentHex : reachable ? '#E2E8F0' : '#475569'}
                      strokeWidth={allocated ? 2.8 : 1.8}
                      filter={allocated ? 'url(#astral-node-glow)' : undefined}
                    />
                  )}

                  {/* Center Glyph / Badge Symbol */}
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fill={allocated ? '#FFFFFF' : reachable ? '#F6E2B3' : '#94A3B8'}
                    fontSize={node.kind === 'keystone' || node.kind === 'core' ? '12' : '11'}
                    fontWeight="700"
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {node.kind === 'core'
                      ? 'CORE'
                      : node.kind === 'keystone'
                        ? 'KEY'
                        : node.kind === 'glyph_socket'
                          ? gId
                            ? `G·Lv${state.glyphLevels[gId] ?? 1}`
                            : 'GLYPH'
                          : allocated
                            ? ampMult > 1
                              ? `×${ampMult.toFixed(1)}`
                              : '★'
                            : `${node.shardCost}`}
                  </text>

                  {/* Node Name Caption */}
                  <text
                    x={node.x}
                    y={node.y + radius + 14}
                    textAnchor="middle"
                    fill={allocated ? '#F8FAFC' : '#94A3B8'}
                    fontSize="10"
                    fontWeight={allocated ? '700' : '500'}
                    fontFamily="sans-serif"
                    pointerEvents="none"
                  >
                    {node.name.length > 22 ? `${node.name.slice(0, 20)}…` : node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Column Sub-Tabs: Selected Star vs Glyphs & Totals */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5 bg-[#0D1017] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setInspectorTab('star')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                inspectorTab === 'star'
                  ? 'bg-purple-600/35 border border-purple-400/60 text-white'
                  : 'text-[#9AA4B2] hover:text-white'
              }`}
            >
              Selected Star
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('glyphs')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                inspectorTab === 'glyphs'
                  ? 'bg-[#D4A24C]/25 border border-[#D4A24C] text-[#F6E2B3]'
                  : 'text-[#9AA4B2] hover:text-white'
              }`}
            >
              Glyphs ({state.unlockedGlyphIds.length}/5) &amp; Totals
            </button>
          </div>

          {inspectorTab === 'star' && (
          <div
            className="bg-[#141822] border rounded-2xl p-4 space-y-3"
            style={{ borderColor: `${selectedNode.accentHex}66` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-[10px] font-mono uppercase tracking-wider font-bold"
                  style={{ color: selectedNode.accentHex }}
                >
                  {selectedNode.kind === 'keystone'
                    ? 'Rule-Bending Keystone'
                    : selectedNode.kind === 'glyph_socket'
                      ? 'Astral Glyph Socket'
                      : selectedNode.kind === 'rare'
                        ? 'Rare Threshold Node'
                        : selectedNode.kind === 'core'
                          ? 'Origin Core'
                          : 'Minor Constellation Star'}
                </p>
                <h4 className="text-base font-bold text-[#F3F4F6] leading-snug">
                  {selectedNode.name}
                </h4>
              </div>
              {selectedNode.shardCost > 0 && (
                <span className="px-2 py-1 rounded bg-[#0D1017] border border-fuchsia-400/40 text-[11px] font-mono text-fuchsia-200 shrink-0">
                  {selectedNode.shardCost} Shards
                </span>
              )}
            </div>

            <p className="text-xs text-[#DDE3EE] leading-relaxed">{selectedNode.summary}</p>

            {selectedAmpMult > 1 && selectedIsAllocated && (
              <p className="text-[11px] font-mono text-sky-300 bg-sky-950/35 border border-sky-400/35 rounded-lg px-2.5 py-1.5">
                Empowered by nearby Astral Glyph: {Math.round(selectedAmpMult * 100)}% Node Power
              </p>
            )}

            {selectedNode.thresholdReq && (
              <div
                className={`rounded-lg px-2.5 py-1.5 border text-[11px] font-mono ${
                  selectedNode.thresholdReq.check(statsSnapshot)
                    ? 'bg-emerald-950/35 border-emerald-400/45 text-emerald-200'
                    : 'bg-rose-950/35 border-rose-400/45 text-rose-200'
                }`}
              >
                {selectedNode.thresholdReq.label}{' '}
                {selectedNode.thresholdReq.check(statsSnapshot) ? '✓ Met' : '✗ Unmet'}
              </div>
            )}

            {selectedNode.keystoneId === 'glass_astral_cannon' && isBerserker && (
              <div className="rounded-lg px-2.5 py-1.5 border border-rose-400/50 bg-rose-950/40 text-[11px] text-rose-200">
                Berserker Class Passive Warning: Berserker cannot gain Ward (Ward stays 0 even with HP capped at 1)!
              </div>
            )}

            {/* Node Action Button */}
            {selectedNode.id !== 'core_origin' && (
              <div className="pt-1">
                {selectedIsAllocated ? (
                  <button
                    type="button"
                    disabled={!selectedCanRefund}
                    onClick={() => onToggleConstellationNode?.(selectedNode.id)}
                    className="w-full py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 disabled:opacity-45 border border-rose-400/45 text-xs font-bold text-rose-200 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {selectedCanRefund
                      ? `Refund Star (+${selectedNode.shardCost} Shards)`
                      : 'Cannot Refund (Bridging Star)'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!selectedCanUnlock.ok || stygianShards < selectedNode.shardCost}
                    onClick={() => onToggleConstellationNode?.(selectedNode.id)}
                    className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-bold text-white cursor-pointer disabled:cursor-not-allowed"
                  >
                    {!selectedCanUnlock.ok
                      ? selectedCanUnlock.reason
                      : stygianShards < selectedNode.shardCost
                        ? `Need ${selectedNode.shardCost} Stygian Shards`
                        : `Attune ${selectedNode.name} (${selectedNode.shardCost} Shards)`}
                  </button>
                )}
              </div>
            )}

            {/* Glyph Socketing Controls when a Glyph Socket is selected */}
            {selectedNode.kind === 'glyph_socket' && selectedIsAllocated && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-sky-300 font-bold uppercase">
                    Socketed Glyph ({getNodesWithinGlyphRadius(selectedNode.id).filter((id) => unlockedSet.has(id)).length} stars in radius)
                  </span>
                  {selectedGlyph && (
                    <button
                      type="button"
                      onClick={() => onSocketAstralGlyph?.(selectedNode.id, null)}
                      className="text-rose-300 hover:underline cursor-pointer"
                    >
                      Unsocket
                    </button>
                  )}
                </div>
                {selectedGlyph ? (
                  <div className="rounded-lg bg-[#0D1017] border border-sky-400/40 p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold" style={{ color: selectedGlyph.accentHex }}>
                        {selectedGlyph.name}
                      </span>
                      <span className="font-mono text-[11px] text-amber-300">
                        Rank {state.glyphLevels[selectedGlyph.id] ?? 1}/{selectedGlyph.maxLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1]">{selectedGlyph.perInRadiusSummary}</p>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9AA4B2]">
                    Empty Glyph Socket. Select an unlocked Astral Glyph below to socket it here.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-1.5">
                  {ASTRAL_GLYPHS.map((glyph) => {
                    const owned = state.unlockedGlyphIds.includes(glyph.id);
                    const lv = state.glyphLevels[glyph.id] ?? 1;
                    const ampPct = glyph.baseNodeAmplifyPct + (lv - 1) * glyph.perLevelAmplifyPct;
                    const socketedElsewhere = Object.entries(state.socketedGlyphs).find(
                      ([nId, gId]) => gId === glyph.id && nId !== selectedNode.id
                    )?.[0];
                    const isHere = selectedGlyphId === glyph.id;
                    return (
                      <button
                        key={glyph.id}
                        type="button"
                        disabled={!owned || isHere}
                        onClick={() => onSocketAstralGlyph?.(selectedNode.id, glyph.id)}
                        className={`text-left px-2.5 py-2 rounded-lg border text-[11px] transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          isHere
                            ? 'bg-sky-950/45 border-sky-400/60 text-white'
                            : owned
                              ? 'bg-[#0D1017] hover:bg-[#192030] border-white/15 text-[#E2E8F0]'
                              : 'bg-[#0B0D13] border-white/5 text-[#64748B] opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold" style={{ color: owned ? glyph.accentHex : '#64748B' }}>
                            {glyph.name}
                          </span>
                          <span className="font-mono text-[10px]">
                            {!owned
                              ? 'Drop: Rifts / Hades'
                              : isHere
                                ? 'Socketed'
                                : socketedElsewhere
                                  ? 'Move Here'
                                  : `Lv.${lv} (+${ampPct}%)`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          )}

          {inspectorTab === 'glyphs' && (
          <div className="bg-[#141822] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider font-bold text-[#F6E2B3] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Astral Glyphs &amp; Totals
              </span>
              <span className="text-[11px] font-mono text-[#9AA4B2]">
                Rifts drop &amp; level Glyphs
              </span>
            </div>

            {/* Upgradeable Glyphs */}
            {state.unlockedGlyphIds.length === 0 ? (
              <p className="text-[11px] text-[#8892A0]">
                Clear Stygian Soul-Rifts or defeat Hades to discover Astral Glyphs.
              </p>
            ) : (
              <div className="space-y-1.5">
                {state.unlockedGlyphIds.map((gId) => {
                  const glyph = ASTRAL_GLYPH_BY_ID[gId];
                  if (!glyph) return null;
                  const lv = state.glyphLevels[gId] ?? 1;
                  const upgCost = getGlyphUpgradeCostShards(lv);
                  const ampPct = glyph.baseNodeAmplifyPct + (lv - 1) * glyph.perLevelAmplifyPct;
                  return (
                    <div
                      key={gId}
                      className="rounded-lg bg-[#0D1017] border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate" style={{ color: glyph.accentHex }}>
                          {glyph.name} · Lv.{lv}/{glyph.maxLevel}
                        </p>
                        <p className="text-[10px] text-[#9AA4B2] font-mono">
                          +{ampPct}% Radius Nodes · {glyph.perInRadiusSummary}
                        </p>
                      </div>
                      {upgCost ? (
                        <button
                          type="button"
                          disabled={stygianShards < upgCost}
                          onClick={() => onUpgradeAstralGlyph?.(gId)}
                          className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-500 text-[10px] font-mono font-bold text-white shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          +{upgCost} Shards
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono">
                          MAX
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Summary Stat Strip */}
            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-1.5 text-[11px] font-mono tabular-nums text-[#E2E8F0]">
              {bonuses.atkPct > 0 && <span>ATK +{bonuses.atkPct}%</span>}
              {bonuses.magPct > 0 && <span>MAG +{bonuses.magPct}%</span>}
              {bonuses.defPct > 0 && <span>DEF +{bonuses.defPct}%</span>}
              {bonuses.spdPct > 0 && <span>SPD +{bonuses.spdPct}%</span>}
              {bonuses.wardPct > 0 && <span className="text-[#7DD3FC]">Ward +{bonuses.wardPct}%</span>}
              {bonuses.hpPct > 0 && <span className="text-[#8CE0B4]">HP +{bonuses.hpPct}%</span>}
              {bonuses.elementalPct > 0 && <span className="text-sky-300">Elem +{bonuses.elementalPct}%</span>}
              {bonuses.bleedTruePct > 0 && <span className="text-rose-300">Bleed/True +{bonuses.bleedTruePct}%</span>}
              {bonuses.summonPowerPct > 0 && <span className="text-emerald-300">Summon +{bonuses.summonPowerPct}%</span>}
              {bonuses.parryBlockAdd > 0 && <span className="text-amber-300">Parry +{bonuses.parryBlockAdd}%</span>}
              {bonuses.critMultPct > 0 && <span className="text-amber-200">CritMult +{bonuses.critMultPct}%</span>}
              {bonuses.armorPiercePct > 0 && <span className="text-purple-300">Pierce +{bonuses.armorPiercePct}%</span>}
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
