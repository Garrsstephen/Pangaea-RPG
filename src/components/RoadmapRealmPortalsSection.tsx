import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Sparkles } from '@/src/components/LucideIcons';
import {
  ALL_THRONE_REALM_IDS,
  countDefeatedStandardRealms,
  hasDefeatedAllStandardRealms,
  REALM_SHRINE_CATALOG,
  STANDARD_THRONE_REALM_IDS,
} from '../data/realmShrinesData';
import type { ThroneRealmId } from '../data/realmThemes';
import type { HeroBuildState } from '../types/game';
import { getRealmPortalCanvas } from '../utils/sprites/realmPortalSprites';

interface RoadmapRealmPortalsSectionProps {
  hero: HeroBuildState;
  selectedGuideTier: number;
  defeatedStandardRealms: string[];
  claimedRealmBlessings: string[];
  icelandRealmRoomUnlocked: boolean;
  isDevRealmsUnlocked?: boolean;
  onSelectTier10?: () => void;
}

type PortalFilter = 'all' | 'open' | 'bested' | 'shrine_active';

function RoadmapPortalIcon({ realmId }: { realmId: ThroneRealmId }) {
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
      style={{
        width: 48,
        height: 48,
        imageRendering: 'pixelated',
      }}
      className="pixelated shrink-0 rounded-lg bg-[#060912] border border-white/15"
      aria-hidden="true"
    />
  );
}

export function RoadmapRealmPortalsSection({
  hero,
  selectedGuideTier,
  defeatedStandardRealms,
  claimedRealmBlessings,
  icelandRealmRoomUnlocked,
  isDevRealmsUnlocked = false,
  onSelectTier10,
}: RoadmapRealmPortalsSectionProps) {
  const [filter, setFilter] = useState<PortalFilter>('all');

  const standardBestedCount = useMemo(
    () => countDefeatedStandardRealms(defeatedStandardRealms),
    [defeatedStandardRealms]
  );

  const isIcelandOpen =
    icelandRealmRoomUnlocked ||
    isDevRealmsUnlocked ||
    hasDefeatedAllStandardRealms(defeatedStandardRealms);

  const heroHasTier10 = hero.tier >= 10 || isDevRealmsUnlocked;
  const viewingTier10 = selectedGuideTier >= 10;

  const filteredRealms = useMemo(() => {
    return REALM_SHRINE_CATALOG.filter((realm) => {
      const isBested = defeatedStandardRealms.includes(realm.realmId);
      const isClaimed = claimedRealmBlessings.includes(realm.realmId);
      if (filter === 'open') return !isBested;
      if (filter === 'bested') return isBested;
      if (filter === 'shrine_active') return isClaimed;
      return true;
    });
  }, [filter, defeatedStandardRealms, claimedRealmBlessings]);

  return (
    <div className="bg-[#131823] border border-white/12 rounded-xl p-4 sm:p-5 space-y-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 border-b border-white/10 pb-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#9AA4B2]">
            <span className="text-[#FBBF24] font-semibold">
              {standardBestedCount}/{STANDARD_THRONE_REALM_IDS.length} Standard Bested
            </span>{' '}
            ·{' '}
            <span className="text-emerald-300 font-semibold">
              {claimedRealmBlessings.length}/{ALL_THRONE_REALM_IDS.length} Shrines Active
            </span>
          </p>
          <h4 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3]">
            {viewingTier10
              ? 'Tier 10 Realm Portals · Damage-Push Trials & Mythological Artifacts'
              : `Realm Portals Reference (Tier ${selectedGuideTier})`}
          </h4>
          <p className="text-xs text-[#9AA4B2] leading-relaxed">
            {viewingTier10
              ? 'Damage-Push Trials & Mythological Artifact drops are active in all Throne Rooms. Enter Realm Portals from their physical gates in the world, or via the World Atlas once unlocked. Best all 17 Standard Realm Gods to unseal Iceland (Thor).'
              : 'Enter Realm Portals through their gates within the world—or via the World Atlas once unlocked—for Standard Battles and permanent +5% Shrine Blessings. Damage-Push Trials unlock at Tier 10.'}
          </p>
        </div>

        {!viewingTier10 && onSelectTier10 && (
          <button
            type="button"
            onClick={onSelectTier10}
            className="min-h-[32px] px-3 py-1 rounded-lg bg-[#1B2335] hover:bg-[#25304A] border border-[#D4A24C]/45 text-[11px] font-semibold text-[#FDE68A] whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            Preview Tier 10
          </button>
        )}
      </div>

      {/* Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${REALM_SHRINE_CATALOG.length})` },
              { id: 'open', label: 'Unbested' },
              { id: 'bested', label: `Bested (${defeatedStandardRealms.length})` },
              { id: 'shrine_active', label: `Shrine +5% (${claimedRealmBlessings.length})` },
            ] as { id: PortalFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D4A24C]/20 border-[#D4A24C]/70 text-[#FDE68A]'
                    : 'bg-[#0B0F17] border-white/10 text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-mono text-slate-400">
          {heroHasTier10
            ? 'Hero (T10): Standard + Trial Ready'
            : `Hero (T${hero.tier}): Standard Open · Trial at T10`}
        </p>
      </div>

      {/* Realm Portals Reference Grid */}
      {filteredRealms.length === 0 ? (
        <div className="rounded-xl bg-[#0D1017] border border-white/10 p-4 text-center text-xs text-slate-400">
          No Realm Portals match this filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredRealms.map((realm) => {
            const isBested = defeatedStandardRealms.includes(realm.realmId);
            const isShrineClaimed = claimedRealmBlessings.includes(realm.realmId);
            const isIceland = Boolean(realm.isIcelandPinnacle);
            const isLocked = isIceland && !isIcelandOpen;

            return (
              <div
                key={realm.realmId}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  isLocked
                    ? 'bg-[#0B0E16]/90 border-slate-700/60 opacity-85'
                    : isShrineClaimed
                      ? 'bg-[#0D141C] border-emerald-400/35'
                      : 'bg-[#0D1017] border-white/12'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <RoadmapPortalIcon realmId={realm.realmId} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <h5 className="text-xs font-display font-bold text-[#F8FAFC] truncate">
                        {realm.realmName}
                      </h5>
                      {isShrineClaimed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : isLocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : null}
                    </div>
                    <p className="text-[11px] font-semibold truncate" style={{ color: realm.accentHex }}>
                      {realm.godName}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-300/95 truncate">
                      {realm.shortLabel}
                    </p>
                  </div>
                </div>

                <div className="text-[10px] font-mono text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  {isLocked ? (
                    <span className="text-sky-300">
                      Unlocks at 17/17 Standard Realms ({standardBestedCount}/17)
                    </span>
                  ) : (
                    <>
                      <span className={isBested ? 'text-emerald-300 font-semibold' : 'text-slate-300'}>
                        {isBested ? 'Standard Bested' : 'World Portal'}
                      </span>
                      <span>·</span>
                      <span className={heroHasTier10 ? 'text-amber-300' : 'text-slate-400'}>
                        {heroHasTier10 ? 'T10 Trial Ready' : 'Trial at T10'}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/8">
                  <span className="text-[10px] text-slate-400 truncate inline-flex items-center gap-1 min-w-0">
                    <Sparkles className="w-3 h-3 text-amber-300/85 shrink-0" />
                    <span className="truncate">{realm.mythicArtifactName}</span>
                  </span>
                  <span
                    className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                      isLocked
                        ? 'text-slate-500'
                        : isShrineClaimed
                          ? 'text-emerald-300'
                          : 'text-[#9AA4B2]'
                    }`}
                  >
                    {isLocked
                      ? 'Sealed'
                      : isIceland
                        ? 'Atlas / Iceland'
                        : 'Atlas / World'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
