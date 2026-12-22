import React from 'react';
import { AlertTriangle, Compass, Flame, Shield, Sparkles, Swords } from '@/src/components/LucideIcons';
import type {
  ActiveOverworldHazard,
  OverworldLiveEvent,
  OverworldTelegraphBanner,
} from '../utils/overworldDynamicEvents';
import type { MicroInteractionOutcome } from '../utils/overworldLandmarksAndTerrain';

interface OverworldEventOverlayProps {
  banner: OverworldTelegraphBanner | null;
  microToast: (MicroInteractionOutcome & { id: string }) | null;
  activeHazard: ActiveOverworldHazard | null;
  hazardSecLeft: number;
  activeLiveEvent?: OverworldLiveEvent | null;
  liveEventDefeatedCount?: number;
  terrainHint: { label: string; kind: 'road' | 'plains' | 'offroad_rough' } | null;
}

export function OverworldEventOverlay({
  banner,
  microToast,
  activeHazard,
  hazardSecLeft,
  activeLiveEvent = null,
  liveEventDefeatedCount = 0,
  terrainHint,
}: OverworldEventOverlayProps) {
  const totalInWave = Math.max(1, activeLiveEvent?.totalFoesInWave ?? 1);
  const clampedDefeated = Math.max(0, Math.min(totalInWave, liveEventDefeatedCount));
  const progressPct = Math.round((clampedDefeated / totalInWave) * 100);

  return (
    <>
      {/* Forged-Iron & Aged-Brass Live Overworld Threat Objective Banner (non-blocking) */}
      {activeLiveEvent && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-[max(3.35rem,calc(env(safe-area-inset-top)+2.75rem))] sm:top-16 left-1/2 -translate-x-1/2 z-[64] max-w-[min(92vw,520px)] animate-fade-in"
        >
          <div
            className="relative px-4 py-2 rounded-[4px] bg-[#0B0F17]/95 border border-[#C89D4C]/85 shadow-[0_8px_28px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(245,213,142,0.18)] backdrop-blur-sm"
            style={{
              boxShadow: `0 8px 28px rgba(0,0,0,0.92), 0 0 18px ${activeLiveEvent.accentHex}2a, inset 0 0 0 1px rgba(15,20,30,0.9)`,
            }}
          >
            {/* Subtle aged-brass corner diamond accents matching the dark-fantasy frame */}
            <span
              aria-hidden="true"
              className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#191F2C] border border-[#D4A753]"
            />
            <span
              aria-hidden="true"
              className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#191F2C] border border-[#D4A753]"
            />

            <div className="flex items-center justify-center gap-2 text-center">
              {activeLiveEvent.kind === 'cursed_shrine' ? (
                <Sparkles
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: activeLiveEvent.accentHex }}
                />
              ) : activeLiveEvent.kind === 'vanguard_rescue' ? (
                <Shield
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: activeLiveEvent.accentHex }}
                />
              ) : (
                <Swords
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: activeLiveEvent.accentHex }}
                />
              )}

              <div className="font-serif font-bold text-[11px] sm:text-[13px] tracking-[0.09em] uppercase text-[#F4E3BC] truncate">
                <span style={{ color: activeLiveEvent.accentHex === '#EF4444' ? '#FBBF24' : activeLiveEvent.accentHex }}>
                  {activeLiveEvent.title}
                </span>
                {activeLiveEvent.totalWaves > 1 && (
                  <>
                    <span className="mx-1.5 text-[#C89D4C]/75">·</span>
                    <span className="text-[#E6D19C]">
                      WAVE {activeLiveEvent.wave}/{activeLiveEvent.totalWaves}
                    </span>
                  </>
                )}
                <span className="mx-1.5 text-[#C89D4C]/75">·</span>
                <span>
                  {activeLiveEvent.objectiveLabel} ({clampedDefeated}/{totalInWave})
                </span>
              </div>
            </div>

            <div className="mt-1.5 h-[2px] w-full bg-[#1C2331] overflow-hidden rounded-full">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${activeLiveEvent.accentHex}, #F3C669)`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Brief Non-Blocking Event Arrival Telegraph (auto-fades; never shown on top of the active Threat HUD) */}
      {banner && !activeLiveEvent && (
        <div className="pointer-events-none fixed top-[max(3.35rem,calc(env(safe-area-inset-top)+2.75rem))] sm:top-16 left-1/2 -translate-x-1/2 z-[62] w-[min(92vw,440px)] animate-fade-in">
          <div
            className="rounded-lg bg-[#090D16]/95 border border-[#C89D4C]/80 px-4 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-sm"
            style={{ borderColor: banner.accentHex }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: `${banner.accentHex}22`,
                  borderColor: `${banner.accentHex}80`,
                  color: banner.accentHex,
                }}
              >
                {banner.archetype === 'ambush' ||
                banner.archetype === 'warband' ||
                banner.archetype === 'roaming_threat' ? (
                  <Swords className="w-4 h-4" />
                ) : banner.archetype === 'hazard' ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <Compass className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="text-[10px] font-extrabold uppercase tracking-[0.18em]"
                  style={{ color: banner.accentHex }}
                >
                  {banner.badge}
                </div>
                <div className="font-display font-bold text-sm sm:text-base text-[#F6E2B3] leading-tight truncate">
                  {banner.title}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5 line-clamp-2">
                  {banner.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero-Menu Landmark & Event Completion Toast */}
      {microToast && !banner && (
        <div className="pointer-events-none fixed bottom-24 sm:bottom-20 left-1/2 -translate-x-1/2 z-[56] w-[min(90vw,400px)]">
          <div
            className="rounded-lg bg-[#090D16]/92 border px-3.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.75)] backdrop-blur-sm flex items-center gap-2.5"
            style={{ borderColor: `${microToast.accentHex}99` }}
          >
            <div
              className="w-7 h-7 rounded flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${microToast.accentHex}22`,
                color: microToast.accentHex,
              }}
            >
              {microToast.category === 'campfire_rest' ? (
                <Flame className="w-4 h-4" />
              ) : microToast.category === 'shrine_buff' ? (
                <Shield className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="text-[11px] font-bold uppercase tracking-wider leading-none"
                style={{ color: microToast.accentHex }}
              >
                {microToast.title}
              </div>
              <div className="text-xs text-slate-200 leading-snug mt-0.5">
                {microToast.detail}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Active World Hazard & Road/Off-Road Stride Status Strip */}
      {(activeHazard || terrainHint) && (
        <div className="pointer-events-none fixed bottom-3 left-3 z-[42] hidden lg:flex items-center gap-2">
          {terrainHint && (
            <div
              className={`px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm ${
                terrainHint.kind === 'road'
                  ? 'bg-[#090D16]/85 border-amber-500/45 text-amber-200'
                  : terrainHint.kind === 'offroad_rough'
                    ? 'bg-[#090D16]/85 border-emerald-500/45 text-emerald-200'
                    : 'bg-[#090D16]/75 border-slate-600/45 text-slate-300'
              }`}
            >
              {terrainHint.label}
              {terrainHint.kind === 'road'
                ? ' · +16% Spd'
                : terrainHint.kind === 'offroad_rough'
                  ? ' · Rich Loot'
                  : ''}
            </div>
          )}

          {activeHazard && hazardSecLeft > 0 && (
            <div
              className="px-2.5 py-1 rounded-md border bg-[#090D16]/90 text-[10px] font-bold tracking-wider backdrop-blur-sm flex items-center gap-1.5"
              style={{
                borderColor: `${activeHazard.accentHex}90`,
                color: activeHazard.accentHex,
              }}
            >
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>
                {activeHazard.name} · {hazardSecLeft}s · {activeHazard.combatModifierLabel}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
