import React from 'react';
import { AlertTriangle, Compass, Flame, Shield, Sparkles, Swords } from '@/src/components/LucideIcons';
import type {
  ActiveOverworldDilemma,
  ActiveOverworldHazard,
  OverworldTelegraphBanner,
} from '../utils/overworldDynamicEvents';
import type { MicroInteractionOutcome } from '../utils/overworldLandmarksAndTerrain';

interface OverworldEventOverlayProps {
  banner: OverworldTelegraphBanner | null;
  microToast: (MicroInteractionOutcome & { id: string }) | null;
  activeHazard: ActiveOverworldHazard | null;
  hazardSecLeft: number;
  activeDilemma: ActiveOverworldDilemma | null;
  onResolveDilemma: (choiceId: string) => void;
  activeHazardModal?: ActiveOverworldHazard | null;
  onResolveHazardModal?: (choice: 'brace' | 'shelter' | 'hunt') => void;
  pendingCombatTelegraph?: OverworldTelegraphBanner | null;
  terrainHint: { label: string; kind: 'road' | 'plains' | 'offroad_rough' } | null;
}

export function OverworldEventOverlay({
  banner,
  microToast,
  activeHazard,
  hazardSecLeft,
  activeDilemma,
  onResolveDilemma,
  activeHazardModal = null,
  onResolveHazardModal,
  pendingCombatTelegraph = null,
  terrainHint,
}: OverworldEventOverlayProps) {
  const hasBlockingEventModal = Boolean(activeDilemma || activeHazardModal);

  return (
    <>
      {/* Unavoidable Ambush / Warband Intercept Pre-Combat Telegraph Overlay (locks movement briefly, then hands straight into combat) */}
      {pendingCombatTelegraph && !hasBlockingEventModal && (
        <div className="fixed inset-0 z-[84] flex items-center justify-center bg-black/55 backdrop-blur-[1.5px] p-4 animate-fade-in">
          <div
            role="alert"
            aria-live="assertive"
            className="w-full max-w-md rounded-xl bg-[#090D16]/96 border-2 px-5 py-4 shadow-[0_18px_56px_rgba(0,0,0,0.92)]"
            style={{
              borderColor: pendingCombatTelegraph.accentHex,
              boxShadow: `0 0 36px ${pendingCombatTelegraph.accentHex}44, 0 18px 56px rgba(0,0,0,0.92)`,
            }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border animate-pulse"
                style={{
                  backgroundColor: `${pendingCombatTelegraph.accentHex}26`,
                  borderColor: `${pendingCombatTelegraph.accentHex}99`,
                  color: pendingCombatTelegraph.accentHex,
                }}
              >
                <Swords className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="text-[10.5px] font-black uppercase tracking-[0.2em]"
                  style={{ color: pendingCombatTelegraph.accentHex }}
                >
                  {pendingCombatTelegraph.badge} · ENGAGING
                </div>
                <div className="font-display font-bold text-base sm:text-lg text-[#F6E2B3] leading-tight mt-0.5">
                  {pendingCombatTelegraph.title}
                </div>
                <p className="text-xs text-slate-200 leading-snug mt-1">
                  {pendingCombatTelegraph.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dramatic Event Telegraph Banner */}
      {banner && !hasBlockingEventModal && !pendingCombatTelegraph && (
        <div className="pointer-events-none fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-[62] w-[min(92vw,440px)] animate-fade-in">
          <div
            className="rounded-lg bg-[#090D16]/95 border-2 px-4 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-sm"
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
                {banner.archetype === 'ambush' || banner.archetype === 'roaming_threat' ? (
                  <Swords className="w-4 h-4" />
                ) : banner.archetype === 'hazard' ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <Compass className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-[0.18em]"
                    style={{ color: banner.accentHex }}
                  >
                    {banner.badge}
                  </span>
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

      {/* Zero-Menu Landmark Micro-Interaction Toast */}
      {microToast && !banner && !hasBlockingEventModal && !pendingCombatTelegraph && (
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
      {!hasBlockingEventModal && (activeHazard || terrainHint) && (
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

      {/* Unavoidable World Hazard Modal (Halts travel cleanly and presents immediate tactical response) */}
      {activeHazardModal && !activeDilemma && onResolveHazardModal && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/72 backdrop-blur-[2px] p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeHazardModal.name}
            className="w-full max-w-md rounded-xl bg-[#0B101C] border-2 shadow-[0_20px_60px_rgba(0,0,0,0.92)] overflow-hidden"
            style={{ borderColor: activeHazardModal.accentHex }}
          >
            <div
              className="px-4 py-3 border-b border-slate-800/90 flex items-center gap-3"
              style={{
                background: `linear-gradient(90deg, ${activeHazardModal.accentHex}26 0%, rgba(11,16,28,0.95) 100%)`,
              }}
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center border shrink-0"
                style={{
                  backgroundColor: `${activeHazardModal.accentHex}22`,
                  borderColor: `${activeHazardModal.accentHex}85`,
                  color: activeHazardModal.accentHex,
                }}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div
                  className="text-[10px] font-extrabold uppercase tracking-[0.18em]"
                  style={{ color: activeHazardModal.accentHex }}
                >
                  WORLD HAZARD · {activeHazardModal.combatModifierLabel}
                </div>
                <h3 className="font-display font-bold text-lg text-[#F6E2B3] leading-tight">
                  {activeHazardModal.name}
                </h3>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-sm text-slate-200 leading-relaxed">
                {activeHazardModal.description}
              </p>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => onResolveHazardModal('brace')}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-amber-500/60 hover:border-amber-300 bg-amber-950/30 hover:bg-amber-950/55 text-amber-100 transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm">Brace &amp; Press Forward</span>
                  <span className="text-[11px] opacity-85 shrink-0 text-right">
                    Keep {activeHazardModal.combatModifierLabel}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onResolveHazardModal('hunt')}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-red-500/60 hover:border-red-400 bg-red-950/35 hover:bg-red-950/60 text-red-100 transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm">Hunt Stormbound Raiders</span>
                  <span className="text-[11px] opacity-85 shrink-0 text-right">
                    Immediate Combat · +50% Spoils
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onResolveHazardModal('shelter')}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-600/60 hover:border-slate-400 bg-slate-900/65 hover:bg-slate-800/80 text-slate-200 transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <span className="font-bold text-sm">Take Cover &amp; Wait It Out</span>
                  <span className="text-[11px] opacity-85 shrink-0 text-right">
                    -8% Resource · Clear Hazard
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forced Encounter / Dilemma Choice Modal (Crisp 2-3 Option Tactical Decision) */}
      {activeDilemma && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/72 backdrop-blur-[2px] p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeDilemma.title}
            className="w-full max-w-md rounded-xl bg-[#0B101C] border-2 shadow-[0_20px_60px_rgba(0,0,0,0.92)] overflow-hidden"
            style={{ borderColor: activeDilemma.accentHex }}
          >
            <div
              className="px-4 py-3 border-b border-slate-800/90 flex items-center gap-3"
              style={{
                background: `linear-gradient(90deg, ${activeDilemma.accentHex}24 0%, rgba(11,16,28,0.95) 100%)`,
              }}
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center border shrink-0"
                style={{
                  backgroundColor: `${activeDilemma.accentHex}20`,
                  borderColor: `${activeDilemma.accentHex}85`,
                  color: activeDilemma.accentHex,
                }}
              >
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div
                  className="text-[10px] font-extrabold uppercase tracking-[0.18em]"
                  style={{ color: activeDilemma.accentHex }}
                >
                  {activeDilemma.badge}
                </div>
                <h3 className="font-display font-bold text-lg text-[#F6E2B3] leading-tight">
                  {activeDilemma.title}
                </h3>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-sm text-slate-200 leading-relaxed">
                {activeDilemma.prompt}
              </p>

              <div className="space-y-2 pt-1">
                {activeDilemma.options.map((opt) => {
                  const toneClasses =
                    opt.tone === 'crimson'
                      ? 'border-red-500/60 hover:border-red-400 bg-red-950/35 hover:bg-red-950/60 text-red-100'
                      : opt.tone === 'gold'
                        ? 'border-amber-500/60 hover:border-amber-300 bg-amber-950/30 hover:bg-amber-950/55 text-amber-100'
                        : opt.tone === 'emerald'
                          ? 'border-emerald-500/60 hover:border-emerald-300 bg-emerald-950/30 hover:bg-emerald-950/55 text-emerald-100'
                          : 'border-slate-600/60 hover:border-slate-400 bg-slate-900/65 hover:bg-slate-800/80 text-slate-200';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onResolveDilemma(opt.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${toneClasses}`}
                    >
                      <span className="font-bold text-sm">{opt.label}</span>
                      <span className="text-[11px] opacity-85 shrink-0 text-right">
                        {opt.riskRewardTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
