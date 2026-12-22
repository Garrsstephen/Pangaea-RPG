import { useEffect, useState } from 'react';
import { Sparkles, X } from '@/src/components/LucideIcons';
import type { HeroBuildState } from '../types/game';
import {
  getStorySceneById,
  type StorySceneChoice,
  type StorySceneId,
} from '../data/storyBibleData';

interface PaleHarvestSceneModalProps {
  sceneId: StorySceneId;
  hero: HeroBuildState;
  onClose: () => void;
  onOpenZodiacLoom?: () => void;
  onOpenThingvellirRift?: () => void;
  onEnterHellBattle?: () => void;
  onBeginNewGamePlus?: () => void;
  onOpenWorldAtlas?: () => void;
}

export function PaleHarvestSceneModal({
  sceneId,
  hero,
  onClose,
  onOpenZodiacLoom,
  onOpenThingvellirRift,
  onEnterHellBattle,
  onBeginNewGamePlus,
  onOpenWorldAtlas,
}: PaleHarvestSceneModalProps) {
  const scene = getStorySceneById(sceneId);
  const [selectedChoice, setSelectedChoice] = useState<StorySceneChoice | null>(null);

  useEffect(() => {
    setSelectedChoice(null);
  }, [sceneId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!scene) return null;

  const harvestedCount = hero.soulReliquary?.harvestedSouls.length ?? 0;
  const beelzebubReaped = Boolean(
    hero.soulReliquary?.beelzebubSoulReaped || hero.paleRidersHarvestQuest?.beelzebubSlain
  );
  const notchFilledCount = scene.soulNotchIndex
    ? Math.max(harvestedCount, scene.soulNotchIndex)
    : harvestedCount;

  const canTriggerPrimary =
    (scene.primaryActionKind === 'zodiac_loom' && Boolean(onOpenZodiacLoom)) ||
    (scene.primaryActionKind === 'iceland_rift' && Boolean(onOpenThingvellirRift)) ||
    (scene.primaryActionKind === 'enter_hell' && Boolean(onEnterHellBattle)) ||
    (scene.primaryActionKind === 'new_game_plus' && Boolean(onBeginNewGamePlus)) ||
    (scene.primaryActionKind === 'open_atlas' && Boolean(onOpenWorldAtlas));

  const handlePrimaryAction = () => {
    onClose();
    if (scene.primaryActionKind === 'zodiac_loom') {
      onOpenZodiacLoom?.();
    } else if (scene.primaryActionKind === 'iceland_rift') {
      onOpenThingvellirRift?.();
    } else if (scene.primaryActionKind === 'enter_hell') {
      onEnterHellBattle?.();
    } else if (scene.primaryActionKind === 'new_game_plus') {
      onBeginNewGamePlus?.();
    } else if (scene.primaryActionKind === 'open_atlas') {
      onOpenWorldAtlas?.();
    }
  };

  const isBetrayalOrFinale =
    scene.milestoneKind === 'betrayal' || scene.milestoneKind === 'finale';

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={scene.title}
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col rpg-frame-bronze rounded-xl shadow-2xl overflow-hidden bg-[#090B11]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`shrink-0 px-4 py-3.5 border-b flex items-start justify-between gap-3 ${
            isBetrayalOrFinale
              ? 'border-rose-500/40 bg-gradient-to-r from-[#240A0D] via-[#130C12] to-[#0C1418]'
              : 'border-teal-400/25 bg-gradient-to-r from-[#0A1419] via-[#0D1018] to-[#17120D]'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-amber-200/90 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-teal-300" />
              <span className="truncate">
                {scene.locationLabel} · {scene.realmOrBossLabel}
              </span>
            </p>
            <h2 className="text-base sm:text-lg font-display font-bold text-[#F5F3DF] leading-snug">
              {scene.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Scene"
            className="min-h-[44px] min-w-[44px] rounded-lg rpg-btn-stone text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Pale Lantern 15-Notch Vessel Gauge */}
          <div className="rounded-lg border border-white/10 bg-[#0E121B] px-3 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-teal-200 font-semibold">The Pale Lantern</span>
              <span className="text-slate-300 tabular-nums">
                {beelzebubReaped
                  ? '15 / 15 Souls · Final Harvest Complete'
                  : `${notchFilledCount} / 15 Soul Notches Sealed`}
              </span>
            </div>
            <div className="grid grid-cols-16 gap-1" aria-hidden="true">
              {Array.from({ length: 15 }, (_, idx) => {
                const filled = idx < notchFilledCount;
                return (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-sm transition-colors ${
                      filled
                        ? isBetrayalOrFinale
                          ? 'bg-rose-400'
                          : 'bg-teal-300'
                        : 'bg-white/10'
                    }`}
                  />
                );
              })}
              <div
                className={`h-1.5 rounded-sm ${
                  beelzebubReaped
                    ? 'bg-amber-400'
                    : scene.milestoneKind === 'betrayal'
                      ? 'bg-rose-500/60'
                      : 'bg-white/10'
                }`}
              />
            </div>
          </div>

          {/* Narrative Beats */}
          <div className="space-y-3">
            {scene.beats.map((beat, index) => {
              const isNarrator = beat.speaker === 'Narrator';
              const speakerColor =
                beat.speaker === 'Death'
                  ? 'text-teal-300'
                  : beat.speaker === 'Orin'
                    ? 'text-sky-300'
                    : beat.speaker === 'Beelzebub'
                      ? 'text-rose-300'
                      : 'text-slate-400';

              return (
                <div
                  key={index}
                  className={`rounded-lg border p-3 sm:p-3.5 ${
                    isNarrator
                      ? 'border-white/10 bg-[#0D1017]'
                      : 'border-white/15 bg-[#121622]'
                  }`}
                >
                  {!isNarrator && (
                    <p
                      className={`text-[11px] font-mono uppercase tracking-wider font-bold mb-1 ${speakerColor}`}
                    >
                      {beat.speaker}
                    </p>
                  )}
                  <p
                    className={`text-xs sm:text-sm leading-relaxed ${
                      isNarrator ? 'italic text-slate-300' : 'text-[#F3EFE2]'
                    }`}
                  >
                    {isNarrator ? beat.text : `"${beat.text}"`}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Optional Interactive Story Choices */}
          {scene.choices && scene.choices.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Dialogue Prompt
              </p>
              <div className="flex flex-wrap gap-2">
                {scene.choices.map((choice) => {
                  const isActive = selectedChoice?.id === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => setSelectedChoice(choice)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold text-left cursor-pointer transition-colors ${
                        isActive
                          ? 'border-teal-300/75 bg-teal-950/60 text-teal-100'
                          : 'border-white/15 bg-[#111621] hover:bg-[#171E2C] text-slate-200'
                      }`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>

              {selectedChoice && (
                <div className="rounded-lg border border-teal-400/35 bg-[#0D161D] p-3">
                  {selectedChoice.responseSpeaker !== 'Narrator' && (
                    <p className="text-[11px] font-mono uppercase tracking-wider font-bold text-teal-300 mb-1">
                      {selectedChoice.responseSpeaker}
                    </p>
                  )}
                  <p
                    className={`text-xs sm:text-sm leading-relaxed ${
                      selectedChoice.responseSpeaker === 'Narrator'
                        ? 'italic text-slate-200'
                        : 'text-[#F3EFE2]'
                    }`}
                  >
                    {selectedChoice.responseSpeaker === 'Narrator'
                      ? selectedChoice.responseText
                      : `"${selectedChoice.responseText}"`}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Unlock & Milestone Footer Summary */}
          <div className="rounded-lg border border-amber-400/30 bg-[#14110B] px-3.5 py-2.5 space-y-0.5">
            {scene.soulName && (
              <p className="text-xs font-bold text-amber-200">
                Harvested: {scene.soulName}
              </p>
            )}
            <p className="text-[11px] font-mono text-slate-300">
              {scene.unlockSummary}
            </p>
          </div>
        </div>

        <div className="shrink-0 px-4 py-3 border-t border-white/10 bg-[#0B0E15] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 text-slate-200 font-semibold text-xs cursor-pointer"
          >
            {canTriggerPrimary ? 'Continue' : 'Close'}
          </button>
          {canTriggerPrimary && scene.primaryActionLabel && (
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="min-h-[44px] px-5 rounded-lg bg-gradient-to-r from-amber-500 to-teal-400 hover:brightness-110 text-[#070B12] font-bold text-xs cursor-pointer shadow-lg"
            >
              {scene.primaryActionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
