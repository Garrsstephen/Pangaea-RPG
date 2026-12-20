import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Crown, Flame, Lock, Sparkles, X } from '@/src/components/LucideIcons';
import {
  ALL_THRONE_REALM_IDS,
  REALM_SHRINE_CATALOG,
  STANDARD_THRONE_REALM_IDS,
  computeActiveRealmShrineBonuses,
  countDefeatedStandardRealms,
  hasDefeatedAllStandardRealms,
} from '../data/realmShrinesData';
import { getRealmTheme, type ThroneRealmId } from '../data/realmThemes';
import { getRealmPortalCanvas } from '../utils/sprites/realmPortalSprites';
import { combatAudio } from '../audio/combatAudio';

interface RealmShrinesTrackerModalProps {
  isOpen: boolean;
  heroTier: number;
  defeatedStandardRealms: string[];
  claimedRealmBlessings: string[];
  icelandRealmRoomUnlocked: boolean;
  isDevRealmsUnlocked?: boolean;
  onClose: () => void;
  onClaimShrineBlessing: (realmId: ThroneRealmId) => void;
  onOpenRealmThroneRoom: (realmId: ThroneRealmId) => void;
}

function ShrinePortalBadge({ realmId }: { realmId: ThroneRealmId }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sprite = getRealmPortalCanvas(realmId, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (sprite) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, 0, 0, canvas.width, canvas.height);
    }
  }, [realmId]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={128}
      style={{ width: 42, height: 42, imageRendering: 'pixelated' }}
      className="pixelated shrink-0 rounded-md bg-[#060912] border border-white/15"
      aria-hidden="true"
    />
  );
}

type ShrineFilter = 'all' | 'active' | 'ready' | 'unclaimed';

export function RealmShrinesTrackerModal({
  isOpen,
  heroTier,
  defeatedStandardRealms,
  claimedRealmBlessings,
  icelandRealmRoomUnlocked,
  isDevRealmsUnlocked = false,
  onClose,
  onClaimShrineBlessing,
  onOpenRealmThroneRoom,
}: RealmShrinesTrackerModalProps) {
  const [filter, setFilter] = useState<ShrineFilter>('all');

  const bonuses = useMemo(
    () => computeActiveRealmShrineBonuses(claimedRealmBlessings),
    [claimedRealmBlessings]
  );

  const standardCount = useMemo(
    () => countDefeatedStandardRealms(defeatedStandardRealms),
    [defeatedStandardRealms]
  );

  const icelandUnlocked =
    icelandRealmRoomUnlocked ||
    isDevRealmsUnlocked ||
    hasDefeatedAllStandardRealms(defeatedStandardRealms);

  if (!isOpen) return null;

  const activeBonusPills: string[] = [];
  if (bonuses.maxHpPct > 0) activeBonusPills.push(`+${bonuses.maxHpPct}% Max HP`);
  if (bonuses.atkPct > 0) activeBonusPills.push(`+${bonuses.atkPct}% ATK`);
  if (bonuses.magPct > 0) activeBonusPills.push(`+${bonuses.magPct}% MAG`);
  if (bonuses.defPct > 0) activeBonusPills.push(`+${bonuses.defPct}% DEF`);
  if (bonuses.spdPct > 0) activeBonusPills.push(`+${bonuses.spdPct}% SPD`);
  if (bonuses.wardPct > 0) activeBonusPills.push(`+${bonuses.wardPct}% Ward`);
  if (bonuses.critChancePct > 0) activeBonusPills.push(`+${bonuses.critChancePct}% Crit`);
  if (bonuses.critDmgPct > 0) activeBonusPills.push(`+${bonuses.critDmgPct}% Crit DMG`);
  if (bonuses.dotPct > 0) activeBonusPills.push(`+${bonuses.dotPct}% Bleed/DoT`);
  if (bonuses.elemDmgPct > 0) activeBonusPills.push(`+${bonuses.elemDmgPct}% Elem DMG`);
  if (bonuses.lifestealPct > 0) activeBonusPills.push(`+${bonuses.lifestealPct}% Lifesteal`);
  if (bonuses.dodgePct > 0) activeBonusPills.push(`+${bonuses.dodgePct}% Dodge`);
  if (bonuses.bossDmgPct > 0) activeBonusPills.push(`+${bonuses.bossDmgPct}% Boss DMG`);
  if (bonuses.mitigationPct > 0) activeBonusPills.push(`+${bonuses.mitigationPct}% Mitigation`);
  if (bonuses.statusPct > 0) activeBonusPills.push(`+${bonuses.statusPct}% Status Potency`);
  if (bonuses.resPct > 0) activeBonusPills.push(`+${bonuses.resPct}% Elem RES`);
  if (bonuses.healingPct > 0) activeBonusPills.push(`+${bonuses.healingPct}% Healing`);

  const readyCount = REALM_SHRINE_CATALOG.filter(
    (s) =>
      defeatedStandardRealms.includes(s.realmId) &&
      !claimedRealmBlessings.includes(s.realmId)
  ).length;

  const filteredShrines = REALM_SHRINE_CATALOG.filter((s) => {
    const isClaimed = claimedRealmBlessings.includes(s.realmId);
    const isBested = defeatedStandardRealms.includes(s.realmId);
    if (filter === 'active') return isClaimed;
    if (filter === 'ready') return isBested && !isClaimed;
    if (filter === 'unclaimed') return !isClaimed;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Realm Shrines and Permanent Blessings Tracker"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-[#0B0F1A] border-2 border-[#D4A24C]/65 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 border-b border-white/12 bg-gradient-to-r from-[#131A2D] via-[#0F1424] to-[#1A1525] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-amber-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Pantheon of 18 Realms · Permanent +5% Shrine Blessings</span>
            </div>
            <h2 className="text-base sm:text-xl font-display font-bold text-[#F8FAFC] truncate">
              Realm Shrines &amp; Mythic Artifacts ({claimedRealmBlessings.length}/{ALL_THRONE_REALM_IDS.length} Active)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Realm Shrines Tracker"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* Top Overview Grid: Active Bonuses + Iceland Realm Room Pinnacle Unlock */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Active +5% Bonuses Summary */}
            <div className="lg:col-span-7 rounded-xl bg-[#111728] border border-emerald-400/35 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Active Permanent Shrine Bonuses
                </p>
                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                  {claimedRealmBlessings.length} / {ALL_THRONE_REALM_IDS.length} Claimed
                </span>
              </div>
              {activeBonusPills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeBonusPills.map((label) => (
                    <span
                      key={label}
                      className="px-2 py-0.5 rounded bg-emerald-950/75 border border-emerald-400/50 text-[11px] font-mono font-semibold text-emerald-200"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No Shrine blessings claimed yet. Enter any overland Realm Portal and best its
                  Realm God in Standard Battle (1% HP yield) to claim their permanent +5% stat
                  blessing!
                </p>
              )}
            </div>

            {/* Iceland Realm Room Unlock Progress */}
            <div
              className={`lg:col-span-5 rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                icelandUnlocked
                  ? 'bg-gradient-to-br from-sky-950/75 via-[#11192E] to-amber-950/45 border-sky-300/70'
                  : 'bg-[#111728] border-sky-500/30'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-sky-200 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Iceland · Glacial Caldera</span>
                  </span>
                  <span className="text-amber-200 font-bold tabular-nums">
                    {standardCount}/{STANDARD_THRONE_REALM_IDS.length} Standard
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                  <div
                    className="h-full transition-all duration-300 bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((standardCount / STANDARD_THRONE_REALM_IDS.length) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {icelandUnlocked
                    ? 'Unlocked! Face Thor in the Glacial Caldera for +5% All Core Stats & Mjölnir (Tier 10).'
                    : 'Best all 17 Standard Realm Bosses to unseal the Iceland Realm Room (Thor).'}
                </p>
              </div>
              <button
                type="button"
                disabled={!icelandUnlocked}
                onClick={() => {
                  if (!icelandUnlocked) return;
                  onClose();
                  onOpenRealmThroneRoom('iceland');
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${
                  icelandUnlocked
                    ? 'bg-gradient-to-r from-sky-500 via-indigo-500 to-amber-500 hover:brightness-110 border-sky-200/80 text-[#070B12] shadow-lg cursor-pointer'
                    : 'bg-slate-900/90 border-white/12 text-slate-500 cursor-not-allowed'
                }`}
              >
                {icelandUnlocked ? (
                  <>
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>Enter Iceland Throne Room (Thor)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Locked ({standardCount}/17 Bested)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Realms (${REALM_SHRINE_CATALOG.length})` },
                  { id: 'active', label: `Active ✓ (${claimedRealmBlessings.length})` },
                  { id: 'ready', label: `Ready to Claim (${readyCount})` },
                  {
                    id: 'unclaimed',
                    label: `Unclaimed (${REALM_SHRINE_CATALOG.length - claimedRealmBlessings.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[44px] px-3 rounded-lg font-mono text-[11px] font-bold border transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#D4A24C]/22 border-[#D4A24C] text-[#FDE68A]'
                      : 'bg-[#111624] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {heroTier >= 10
                ? 'Tier 10 Active · Damage-Push Trials Unlocked'
                : `Hero Tier ${heroTier} · Standard Battles Open (Damage-Push at T10)`}
            </span>
          </div>

          {/* 18 Realm Shrine Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredShrines.map((entry) => {
              const theme = getRealmTheme(entry.realmId);
              const isClaimed = claimedRealmBlessings.includes(entry.realmId);
              const isBested = defeatedStandardRealms.includes(entry.realmId);
              const isLockedIceland = entry.isIcelandPinnacle && !icelandUnlocked;

              return (
                <div
                  key={entry.realmId}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                    isClaimed
                      ? 'bg-emerald-950/22 border-emerald-400/45'
                      : isBested
                        ? 'bg-amber-950/24 border-amber-400/60'
                        : isLockedIceland
                          ? 'bg-[#0D111D] border-white/10 opacity-75'
                          : 'bg-[#111624] border-white/12'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <ShrinePortalBadge realmId={entry.realmId} />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p
                          className="text-xs font-bold truncate"
                          style={{ color: theme.palette.primaryHex }}
                        >
                          {entry.realmName} · {entry.godName}
                        </p>
                        {isClaimed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/55 text-[10px] font-mono font-bold text-emerald-200 shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            Active ✓
                          </span>
                        ) : isBested ? (
                          <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-400/65 text-[10px] font-mono font-bold text-amber-200 shrink-0">
                            Ready to Claim
                          </span>
                        ) : isLockedIceland ? (
                          <span className="px-2 py-0.5 rounded bg-slate-900 border border-white/15 text-[10px] font-mono text-slate-400 shrink-0">
                            Locked ({standardCount}/17)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/12 text-[10px] font-mono text-slate-400 shrink-0">
                            Unclaimed
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-emerald-300">
                        {entry.shrineName}: {entry.shortLabel}
                      </p>
                      <p className="text-[10px] font-mono text-amber-200/85 truncate">
                        T10 Artifact: {entry.mythicArtifactName}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-white/8">
                    {isBested && !isClaimed && (
                      <button
                        type="button"
                        onClick={() => {
                          combatAudio.playProfile('ward', { volumeScale: 0.9 });
                          onClaimShrineBlessing(entry.realmId);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-emerald-400 hover:brightness-110 text-[#070B12] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Claim {entry.shortLabel}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isLockedIceland}
                      onClick={() => {
                        if (isLockedIceland) return;
                        onClose();
                        onOpenRealmThroneRoom(entry.realmId);
                      }}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                        isLockedIceland
                          ? 'bg-slate-900/70 border-white/10 text-slate-500 cursor-not-allowed'
                          : 'bg-[#172033] hover:bg-[#22304C] border-white/20 text-slate-100 cursor-pointer'
                      }`}
                    >
                      {isLockedIceland ? 'Best 17 Standard Bosses' : 'Visit Throne'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
