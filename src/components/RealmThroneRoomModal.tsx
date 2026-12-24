import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from '@/src/components/LucideIcons';
import {
  IMMORTAL_ENCOUNTERS,
  OUTER_REALM_MAP,
  type ImmortalId,
  type OuterRealmId,
  type OuterRealmProgressState,
} from '../data/realmImmortalData';
import {
  getRealmTheme,
  type RealmThemeConfig,
  type ThroneRealmId,
} from '../data/realmThemes';
import { getRealmShrineByRealmId } from '../data/realmShrinesData';
import { getImmortalLootBundle } from '../data/immortalLootData';
import { RARITY_CONFIG } from '../data/lootData';
import { ARCHETYPE_TREES } from '../data/classData';
import { ELEMENT_VISUALS } from '../utils/elementVisuals';
import { formatNumber } from '../utils/formatNumber';
import {
  renderRealmThroneRoomFrame,
  THRONE_SCENE_H,
  THRONE_SCENE_W,
} from '../utils/sprites/realmThroneRoomRenderer';
import { subscribeHdHeroSpriteLoad } from '../utils/sprites/hdHeroSprites';
import { subscribeHdMobSpriteLoad } from '../utils/sprites/hdMobSprites';
import { combatAudio } from '../audio/combatAudio';
import {
  fetchRealmLeaderboard,
  getLocalRealmPersonalBest,
  type LeaderboardEntry,
} from '../leaderboardService';
import type { ActivityLoadoutId, HeroBuildState } from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';

export type RealmBattleMode = 'standard' | 'damage_push';

interface RealmThroneRoomModalProps {
  realmId: ThroneRealmId | null;
  hero?: HeroBuildState;
  heroTier: number;
  heroLevel?: number;
  currentUid: string | null;
  outerRealmProgress: OuterRealmProgressState;
  defeatedStandardRealms?: string[];
  claimedRealmBlessings?: string[];
  isDevRealmsUnlocked?: boolean;
  onClose: () => void;
  onLaunchBattle: (immortalId: ImmortalId, mode: RealmBattleMode, realmId: ThroneRealmId) => void;
  onClaimRealmShrineBlessing?: (realmId: ThroneRealmId) => void;
  onOpenFullLeaderboards: (realmId: ThroneRealmId) => void;
  onEnterCitadelSanctuary?: (realmId: OuterRealmId) => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
}

function ThroneBackdropStage({
  theme,
  immortalId,
  immortalName,
  isRising,
}: {
  theme: RealmThemeConfig;
  immortalId: ImmortalId;
  immortalName: string;
  isRising: boolean;
}) {
  const { palette } = theme;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteRev, setSpriteRev] = useState(0);

  useEffect(() => {
    const bump = () => setSpriteRev((r) => r + 1);
    const u1 = subscribeHdHeroSpriteLoad(bump);
    const u2 = subscribeHdMobSpriteLoad(bump);
    return () => {
      u1();
      u2();
    };
  }, [immortalId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let tick = 0;
    let lastMs = 0;

    renderRealmThroneRoomFrame(ctx, theme.realmId, immortalId, 0, isRising, prefersReducedMotion);

    const loop = (now: number) => {
      if (prefersReducedMotion) return;
      if (now - lastMs >= 64) {
        lastMs = now;
        tick += 1;
        renderRealmThroneRoomFrame(ctx, theme.realmId, immortalId, tick, isRising, false);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme.realmId, immortalId, isRising, spriteRev]);

  return (
    <div
      className="relative w-full aspect-[2/1] max-h-[340px] min-h-[220px] overflow-hidden border-b-2 select-none bg-[#05070C]"
      style={{
        borderColor: `${palette.borderHex}77`,
      }}
    >
      {/* Crisp 384x192 64-Bit Pixel-Art Throne Room Scene & Dark-Outlined Enthroned Realm God */}
      <canvas
        ref={canvasRef}
        width={THRONE_SCENE_W}
        height={THRONE_SCENE_H}
        style={{ imageRendering: 'pixelated' }}
        className="pixelated absolute inset-0 w-full h-full object-cover"
        aria-hidden="true"
      />

      {/* Compact Dark-Fantasy Nameplate Plaque anchored cleanly at the bottom edge (zero muddy scrim over dais/throne) */}
      <div className="relative z-10 h-full flex flex-col items-center justify-end pb-2 sm:pb-2.5 pointer-events-none">
        <div
          className="px-3.5 py-1 rounded-sm border bg-[#070A12]/95 text-center shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
          style={{ borderColor: `${palette.primaryHex}AA` }}
        >
          <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.2em] leading-none mb-0.5" style={{ color: palette.primaryHex }}>
            {theme.throneTitle}
          </p>
          <p className="text-xs sm:text-sm font-display font-bold text-[#F8FAFC] leading-tight">
            {immortalName}
            {isRising ? ' — Rising From The Throne…' : ''}
          </p>
        </div>
      </div>

      {/* Top Left Realm Crest Badge */}
      <div className="absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5 max-w-[75%]">
        <span
          className="px-2.5 py-1 rounded-sm border bg-[#070A12]/92 text-[10px] font-mono font-bold uppercase tracking-wider"
          style={{ borderColor: `${palette.primaryHex}88`, color: palette.primaryHex }}
        >
          {theme.realmName}
        </span>
        <span className="hidden sm:inline-flex px-2 py-1 rounded-sm border border-white/15 bg-[#070A12]/88 text-[10px] font-mono text-slate-300">
          {theme.anchorLabel}
        </span>
      </div>
    </div>
  );
}

export function RealmThroneRoomModal({
  realmId,
  hero,
  heroTier,
  heroLevel,
  currentUid,
  outerRealmProgress,
  defeatedStandardRealms = [],
  claimedRealmBlessings = [],
  isDevRealmsUnlocked = false,
  onClose,
  onLaunchBattle,
  onClaimRealmShrineBlessing,
  onOpenFullLeaderboards,
  onEnterCitadelSanctuary,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
}: RealmThroneRoomModalProps) {
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'overview' | 'skills' | 'vault'>('overview');
  const [isRisingMode, setIsRisingMode] = useState<RealmBattleMode | null>(null);
  const [topChallengers, setTopChallengers] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  const theme = useMemo(() => (realmId ? getRealmTheme(realmId) : null), [realmId]);
  const imm = theme ? IMMORTAL_ENCOUNTERS[theme.immortalId] : null;

  useEffect(() => {
    setDialogueIdx(0);
    setActiveTab('overview');
    setIsRisingMode(null);
  }, [realmId]);

  useEffect(() => {
    if (!realmId) return;
    let cancelled = false;
    setLbLoading(true);
    void fetchRealmLeaderboard(realmId, 5).then((res) => {
      if (cancelled) return;
      setTopChallengers(res.entries);
      setLbLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [realmId]);

  if (!realmId || !theme || !imm) return null;

  const bundle = getImmortalLootBundle(imm.id);
  const shrine = getRealmShrineByRealmId(realmId);
  const sealBroken = outerRealmProgress.brokenSealImmortalIds.includes(imm.id);
  const isStandardBested =
    defeatedStandardRealms.includes(realmId) ||
    (outerRealmProgress.defeatedStandardRealms ?? []).includes(realmId);
  const isShrineClaimed =
    claimedRealmBlessings.includes(realmId) ||
    (outerRealmProgress.claimedRealmBlessings ?? []).includes(realmId);
  const localPb = getLocalRealmPersonalBest(realmId);
  const bestDmg = Math.max(
    outerRealmProgress.bestDamageByImmortal[imm.id] ?? 0,
    localPb?.maxDamage ?? 0
  );
  const pctTowardSeal = Math.min(
    100,
    Math.round((bestDmg / Math.max(1, imm.sealDamageThreshold)) * 100)
  );
  const resolvedHeroLevel = heroLevel ?? hero?.level ?? 1;
  const canEnterStandard = true;
  const canEnterDamagePush = isDevRealmsUnlocked || (heroTier >= 10 && resolvedHeroLevel >= 250);
  const currentLine = theme.dialogue[Math.min(dialogueIdx, theme.dialogue.length - 1)];
  const isOuterCitadel = realmId === 'pale_bastion' || realmId === 'astral_archive';
  const outerDef =
    realmId !== 'atlantis' && realmId !== 'iceland' ? OUTER_REALM_MAP[realmId] : null;

  const triggerBattle = (mode: RealmBattleMode) => {
    if (isRisingMode) return;
    if (mode === 'damage_push' && !canEnterDamagePush) return;
    if (mode === 'standard' && !canEnterStandard) return;
    combatAudio.playThroneChallenge(mode === 'damage_push');
    setIsRisingMode(mode);
    window.setTimeout(() => {
      onLaunchBattle(imm.id, mode, realmId);
    }, 360);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${theme.realmName} Throne Room`}
    >
      <div
        className="w-full max-w-4xl rounded-xl bg-[#0B0E17] border-2 shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col"
        style={{
          borderColor: `${theme.palette.borderHex}99`,
          boxShadow: `0 0 42px ${theme.palette.crestGlow}`,
        }}
      >
        {/* Close Button Overlay */}
        <div className="relative shrink-0">
          <ThroneBackdropStage
            theme={theme}
            immortalId={imm.id}
            immortalName={`${imm.name} — ${imm.title}`}
            isRising={isRisingMode !== null}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Leave Throne Room"
            className="absolute top-3 right-3 z-30 min-w-[44px] min-h-[44px] rounded-lg bg-[#070A12]/88 border border-white/20 hover:border-white/45 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5 text-xs">
          {/* Interactive Pre-Fight Dialogue Sequence */}
          <div
            className="rounded-lg border p-3 bg-[#101522] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            style={{ borderColor: `${theme.palette.primaryHex}55` }}
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
                <span className="font-bold" style={{ color: theme.palette.primaryHex }}>
                  {currentLine.speaker}
                </span>
                <span className="text-slate-500">
                  ({dialogueIdx + 1}/{theme.dialogue.length})
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#F1F5F9] italic leading-relaxed">
                &ldquo;{currentLine.line}&rdquo;
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {dialogueIdx < theme.dialogue.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setDialogueIdx((idx) => Math.min(theme.dialogue.length - 1, idx + 1))}
                  className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 font-mono text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDialogueIdx(0)}
                  className="min-h-[44px] px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-300 font-mono text-[11px] cursor-pointer"
                >
                  Replay
                </button>
              )}
            </div>
          </div>

          {/* Sub-Tab Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'overview', label: 'Throne & Top Challengers' },
                  { id: 'skills', label: '3-Skill Rotation' },
                  { id: 'vault', label: 'Immortal Vault' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-3 rounded-lg font-mono text-[11px] font-bold border transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white/12 text-white border-white/35'
                      : 'bg-[#111521] text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenFullLeaderboards(realmId)}
              className="min-h-[44px] px-3 rounded-lg border border-amber-400/50 bg-amber-950/35 hover:bg-amber-900/45 text-amber-200 font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span>Global Leaderboards</span>
            </button>
          </div>

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Left: Realm Modifiers & Seal Benchmark */}
              <div className="lg:col-span-7 space-y-3">
                <div className="rounded-lg bg-[#111624] border border-white/10 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                        sealBroken
                          ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                          : 'bg-amber-950/50 border-amber-400/50 text-amber-200'
                      }`}
                    >
                      {sealBroken ? 'REALM SEAL SHATTERED' : 'SEAL THRESHOLD BENCHMARK'}
                    </span>
                    <span className="font-mono text-[11px] text-[#FDE68A] tabular-nums">
                      Personal Best: {formatNumber(bestDmg)} / {formatNumber(imm.sealDamageThreshold)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${sealBroken ? 100 : pctTowardSeal}%`,
                        background: `linear-gradient(90deg, ${theme.palette.primaryHex}, ${theme.palette.secondaryHex})`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-300 pt-0.5">
                    <span>
                      Weakness:{' '}
                      <strong className={ELEMENT_VISUALS[imm.weakness].textClass}>
                        {ELEMENT_VISUALS[imm.weakness].shortLabel}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>Damage-Push: Uncapped · Ult 3–14T / 100k–30M DMG</span>
                    <span>·</span>
                    <span>Hazard: {theme.hazardLabel}</span>
                  </div>
                </div>

                {/* Realm Stat Boost Shrine (+5% Permanent Account/Hero Blessing) */}
                {shrine && (
                  <div
                    className="rounded-lg border p-3 space-y-2"
                    style={{
                      background: isShrineClaimed
                        ? 'linear-gradient(120deg, rgba(6,78,59,0.34), rgba(16,21,34,0.94))'
                        : isStandardBested
                          ? 'linear-gradient(120deg, rgba(120,53,15,0.42), rgba(16,21,34,0.94))'
                          : '#111624',
                      borderColor: isShrineClaimed
                        ? 'rgba(52,211,153,0.6)'
                        : isStandardBested
                          ? 'rgba(251,191,36,0.75)'
                          : 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>{shrine.shrineName}</span>
                        </p>
                        <p className="text-xs font-bold text-[#F8FAFC] mt-0.5">
                          Permanent Blessing: <span className="text-emerald-300">{shrine.shortLabel}</span>
                        </p>
                      </div>
                      {isShrineClaimed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-950/75 border border-emerald-400/60 text-[10px] font-mono font-bold text-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active ✓</span>
                        </span>
                      ) : isStandardBested && onClaimRealmShrineBlessing ? (
                        <button
                          type="button"
                          onClick={() => {
                            combatAudio.playProfile('ward', { volumeScale: 0.9 });
                            onClaimRealmShrineBlessing(realmId);
                          }}
                          className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-emerald-500 hover:brightness-110 text-[#070B12] font-bold text-[11px] flex items-center gap-1.5 shadow-md cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Claim {shrine.shortLabel}</span>
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded bg-white/5 border border-white/15 text-[10px] font-mono text-slate-300">
                          Best in Standard Battle to Claim
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {shrine.description} · Mythic Artifact (Tier 10 Damage-Push):{' '}
                      <strong className="text-amber-200">{shrine.mythicArtifactName}</strong>
                    </p>
                  </div>
                )}

                {/* Active Realm Modifiers */}
                <div className="rounded-lg bg-[#111624] border border-white/10 p-3 space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Active Realm Modifiers · {theme.architectureLabel}
                  </p>
                  <ul className="space-y-1.5">
                    {theme.realmModifiers.map((mod, i) => (
                      <li key={i} className="flex items-start gap-2 text-[11px] text-slate-200 leading-snug">
                        <span
                          className="mt-1 w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.palette.primaryHex }}
                        />
                        <span>{mod}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right: Top Challengers Preview */}
              <div className="lg:col-span-5 rounded-lg bg-[#111624] border border-white/10 p-3 flex flex-col justify-between space-y-2.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5" />
                      <span>Top Challengers · Damage-Push</span>
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">Cross-Platform</span>
                  </div>

                  {lbLoading ? (
                    <p className="text-[11px] font-mono text-slate-400 py-4 text-center">
                      Loading Realm rankings…
                    </p>
                  ) : topChallengers.length === 0 ? (
                    <div className="rounded-lg bg-[#0A0E18] border border-white/10 p-3 text-center space-y-1">
                      <p className="text-[11px] font-semibold text-slate-200">
                        No global records claimed yet
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Enter the Damage-Push Trial to claim #1 on {theme.realmName}&apos;s Throne!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {topChallengers.map((entry, idx) => {
                        const rank = idx + 1;
                        const isMe = Boolean(currentUid && entry.uid === currentUid);
                        const arch = ARCHETYPE_TREES[entry.classId];
                        return (
                          <div
                            key={`${entry.uid}-${idx}`}
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-[11px] ${
                              isMe
                                ? 'bg-amber-950/40 border-amber-400/55'
                                : 'bg-[#0B0F1A] border-white/8'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-5 text-center font-mono font-bold tabular-nums ${
                                  rank === 1
                                    ? 'text-amber-300'
                                    : rank === 2
                                      ? 'text-slate-200'
                                      : rank === 3
                                        ? 'text-amber-600'
                                        : 'text-slate-400'
                                }`}
                              >
                                #{rank}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-100 truncate">
                                  {entry.characterName}
                                </p>
                                <p className="text-[9px] font-mono text-slate-400 truncate">
                                  {arch?.title.replace(' Lineage', '') ?? entry.classId} · T{entry.tier} · {entry.turnsSurvived}T
                                </p>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-[#FDE68A] tabular-nums shrink-0">
                              {formatNumber(entry.maxDamage)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {bestDmg > 0 && (
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Your Best Push</span>
                    <span className="text-emerald-300 font-bold tabular-nums">
                      {formatNumber(bestDmg)} DMG
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {imm.skills.map((sk, idx) => (
                <div
                  key={sk.id}
                  className={`rounded-lg border p-3 space-y-1.5 ${
                    sk.isEnrageWipe
                      ? 'bg-red-950/35 border-red-500/50'
                      : 'bg-[#121726] border-white/12'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      {sk.isEnrageWipe ? 'Ultimate · 3–14T / 100k–30M' : `Rotation #${idx + 1}`}
                    </span>
                    <span
                      className={`text-[10px] font-mono uppercase font-bold ${ELEMENT_VISUALS[sk.element].textClass}`}
                    >
                      {ELEMENT_VISUALS[sk.element].shortLabel}
                    </span>
                  </div>
                  <p className={`font-bold text-xs ${sk.isEnrageWipe ? 'text-red-200' : 'text-[#F6E2B3]'}`}>
                    {sk.name}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {sk.isEnrageWipe
                      ? `Realm Ultimate: Triggers every 3–14 boss turns or 100k–30M damage inflicted in Damage-Push Trial, dealing 50%–100% of Max HP! (${sk.description})`
                      : sk.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'vault' && (
            <div className="space-y-2.5">
              <div className="rounded-lg border border-[#E5988E]/70 ultra-mythic-card p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-rose-gold text-xs">{bundle.ultra.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#E5988E]/20 border border-[#E5988E]/70 text-[9px] font-mono font-bold text-rose-gold">
                    ULTRA-MYTHIC · {bundle.ultra.slot}
                  </span>
                </div>
                <p className="text-[11px] text-amber-100/90">
                  {bundle.ultra.mythicAbility?.description ?? bundle.ultra.lore}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {bundle.mythics.map((m) => (
                  <div
                    key={m.templateId}
                    className={`rounded-lg border p-2.5 ${RARITY_CONFIG.Mythic.borderClass} ${RARITY_CONFIG.Mythic.bgClass}`}
                  >
                    <p className={`font-bold text-[11px] ${RARITY_CONFIG.Mythic.textClass}`}>{m.name}</p>
                    <p className="text-[10px] font-mono text-slate-300 mt-0.5">{m.slot} · Mythic</p>
                    <p className="text-[10px] text-slate-300 mt-1 leading-snug">
                      {m.mythicAbility?.description ?? m.lore}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {bundle.normalGear.map((g) => (
                  <span
                    key={g.templateId}
                    className="px-2 py-1 rounded bg-[#141926] border border-white/10 text-[10px] font-mono text-slate-300"
                  >
                    {g.name} ({g.slot})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Pre-Raid Activity Loadout Quick-Switcher */}
        {hero && onSaveActivityLoadout && onApplyActivityLoadout && (
          <div className="shrink-0 px-3 sm:px-4 pt-2.5 bg-[#080B13] border-t border-white/10">
            <ActivityLoadoutQuickBar
              hero={hero}
              onSaveLoadout={onSaveActivityLoadout}
              onApplyLoadout={onApplyActivityLoadout}
              recommendedPresetId="world_boss_raid"
              compact
            />
          </div>
        )}

        {/* Bottom Battle Mode Selection Bar (>= 44px Touch Targets) */}
        <div className="shrink-0 p-3 sm:p-4 border-t border-white/12 bg-[#080B13] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/12 text-slate-300 font-semibold text-xs cursor-pointer"
            >
              Depart
            </button>
            {isOuterCitadel && onEnterCitadelSanctuary && outerDef && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterCitadelSanctuary(outerDef.id);
                }}
                className="min-h-[44px] px-3.5 rounded-lg bg-[#141A29] hover:bg-[#1D263C] border border-amber-400/45 text-amber-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Enter {outerDef.name} Hall</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Mode 1: Standard Realm Battle (Unlocked Early — Bested at 1% HP for Standard Loot + 5% Shrine) */}
            <button
              type="button"
              disabled={!canEnterStandard || isRisingMode !== null}
              onClick={() => triggerBattle('standard')}
              className="min-h-[44px] px-4 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer bg-[#182236] hover:bg-[#22314E] border-sky-400/65 text-sky-100 shadow-md"
            >
              <Swords className="w-4 h-4 shrink-0 text-sky-300" />
              <div className="text-left">
                <div className="leading-tight flex items-center gap-1.5">
                  <span>Standard Realm Battle</span>
                  {isStandardBested && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-950/80 border border-emerald-400/50 text-[9px] font-mono text-emerald-200">
                      Bested ✓
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-mono font-normal text-sky-300/85">
                  Yields at 1% HP · Standard Loot &amp; +5% Shrine
                </div>
              </div>
            </button>

            {/* Mode 2: Damage-Push Trial (Gated Strictly at Tier 10 for Mythological Artifact Loot & Global Leaderboard) */}
            <button
              type="button"
              disabled={!canEnterDamagePush || isRisingMode !== null}
              title={
                canEnterDamagePush
                  ? 'Enter uncapped Damage-Push Trial for Mythological Artifact drops & global leaderboard ranking'
                  : `Requires Hero Tier 10 & Level 250 (currently Tier ${heroTier}, Lv.${resolvedHeroLevel}) to unlock Damage-Push Trials & Mythological Artifacts`
              }
              onClick={() => triggerBattle('damage_push')}
              className={`min-h-[44px] px-4 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                canEnterDamagePush
                  ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 hover:brightness-110 border-amber-300/70 text-white shadow-lg cursor-pointer'
                  : 'bg-slate-900/90 border-amber-500/30 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isRisingMode === 'damage_push' ? (
                <Sparkles className="w-4 h-4 shrink-0 animate-spin" />
              ) : canEnterDamagePush ? (
                <Flame className="w-4 h-4 shrink-0 text-amber-200" />
              ) : (
                <Lock className="w-4 h-4 shrink-0 text-amber-400/80" />
              )}
              <div className="text-left">
                <div className="leading-tight flex items-center gap-1.5">
                  <span>Damage-Push Trial</span>
                  {!canEnterDamagePush && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-950/75 border border-amber-400/50 text-[9px] font-mono text-amber-300">
                      T10 &amp; Lv.250
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-mono font-normal text-amber-100/85">
                  {canEnterDamagePush
                    ? 'Uncapped · Mythic Artifact & 50–100% HP Ults'
                    : `Requires T10 & Lv.250 (Now T${heroTier} · Lv.${resolvedHeroLevel})`}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
