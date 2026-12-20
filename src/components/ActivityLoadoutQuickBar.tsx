import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  Compass,
  Flame,
  Layers,
  Save,
  Swords,
} from '@/src/components/LucideIcons';
import { PET_BY_ID, getPetDisplayName } from '../data/petData';
import type { ActivityLoadoutId, HeroBuildState } from '../types/game';
import {
  ACTIVITY_LOADOUT_META,
  ACTIVITY_LOADOUT_ORDER,
  type ApplyActivityLoadoutResult,
  getPresetAvailabilitySummary,
} from '../utils/activityLoadouts';
import { soundFx } from '../utils/soundFx';

export interface ActivityLoadoutQuickBarProps {
  hero: HeroBuildState;
  onSaveLoadout: (presetId: ActivityLoadoutId) => void;
  onApplyLoadout: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
  recommendedPresetId?: ActivityLoadoutId;
  compact?: boolean;
  className?: string;
}

function ActivityPresetIcon({
  id,
  className = 'w-3.5 h-3.5 shrink-0',
}: {
  id: ActivityLoadoutId;
  className?: string;
}) {
  switch (id) {
    case 'overworld_farming':
      return <Compass className={className} />;
    case 'dungeon_gauntlet':
      return <Layers className={className} />;
    case 'world_boss_raid':
      return <Flame className={className} />;
    case 'pvp_duel':
      return <Swords className={className} />;
  }
}

export function ActivityLoadoutQuickBar({
  hero,
  onSaveLoadout,
  onApplyLoadout,
  recommendedPresetId,
  compact = false,
  className = '',
}: ActivityLoadoutQuickBarProps) {
  const initialTarget: ActivityLoadoutId =
    recommendedPresetId ?? hero.activeActivityLoadoutId ?? 'overworld_farming';
  const [selectedPresetId, setSelectedPresetId] = useState<ActivityLoadoutId>(initialTarget);
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (recommendedPresetId) {
      setSelectedPresetId(recommendedPresetId);
    }
  }, [recommendedPresetId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const loadouts = hero.activityLoadouts ?? {};
  const selectedPreset = loadouts[selectedPresetId];
  const selectedMeta = ACTIVITY_LOADOUT_META[selectedPresetId];
  const selectedSummary = useMemo(
    () => getPresetAvailabilitySummary(hero, selectedPreset),
    [hero, selectedPreset]
  );

  const selectedPetLabel = useMemo(() => {
    if (!selectedPreset?.equippedPetId) return 'None';
    const pet = PET_BY_ID[selectedPreset.equippedPetId];
    if (!pet) return 'Unavailable';
    return getPetDisplayName(pet, hero.petCustomNames);
  }, [selectedPreset?.equippedPetId, hero.petCustomNames]);

  const handlePresetClick = (id: ActivityLoadoutId) => {
    setSelectedPresetId(id);
    const existing = loadouts[id];
    if (!existing) {
      soundFx.playUiConfirm();
      setFeedback({
        tone: 'warn',
        text: `${ACTIVITY_LOADOUT_META[id].label} is empty — tap "Save Current Setup to Preset" to store your gear, skills, pet & deck.`,
      });
      return;
    }

    const result = onApplyLoadout(id);
    if (result && result.applied) {
      const hasSkips =
        result.skippedGearSlots.length > 0 ||
        result.skippedSkillCount > 0 ||
        result.skippedPet ||
        result.skippedDeck;
      setFeedback({
        tone: hasSkips ? 'warn' : 'ok',
        text: result.summary,
      });
    } else {
      setFeedback({
        tone: 'ok',
        text: `Switched to ${ACTIVITY_LOADOUT_META[id].label}.`,
      });
    }
  };

  const handleSaveClick = () => {
    onSaveLoadout(selectedPresetId);
    setFeedback({
      tone: 'ok',
      text: `Saved current gear, skills, Horoscopes, pet & deck to ${selectedMeta.label}.`,
    });
  };

  return (
    <div
      className={`rpg-panel-recessed rounded-xl border border-[#D4A24C]/40 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      } ${className}`}
    >
      {/* Top Row: Title + Save Current Setup to Preset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookmarkCheck className="w-4 h-4 text-[#D4A24C] shrink-0" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#F6E2B3]">
            Activity Loadouts
          </span>
          {recommendedPresetId && (
            <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#0D1017] border border-white/15 text-[9px] font-mono uppercase tracking-wider text-[#CBD5E1]">
              Suggested: {ACTIVITY_LOADOUT_META[recommendedPresetId].shortLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleSaveClick}
          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#272017] hover:bg-[#352A1D] border border-[#D4A24C]/70 text-[#FDE68A] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          title={`Save your currently equipped gear, skill bar, active pet, and card deck into ${selectedMeta.label}`}
        >
          <Save className="w-3.5 h-3.5 shrink-0 text-[#D4A24C]" />
          <span>Save Current Setup to Preset</span>
          <span className="hidden sm:inline text-[10px] font-mono text-[#D4A24C]/90">
            ({selectedMeta.shortLabel})
          </span>
        </button>
      </div>

      {/* 4 Activity Preset Quick-Switch Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {ACTIVITY_LOADOUT_ORDER.map((id) => {
          const meta = ACTIVITY_LOADOUT_META[id];
          const preset = loadouts[id];
          const summary = getPresetAvailabilitySummary(hero, preset);
          const isSaved = Boolean(preset);
          const isActive = hero.activeActivityLoadoutId === id && isSaved;
          const isSelected = selectedPresetId === id;
          const isRecommended = recommendedPresetId === id;
          const hasMissingGear = Boolean(summary && summary.missingGearSlots.length > 0);

          return (
            <button
              key={id}
              type="button"
              onClick={() => handlePresetClick(id)}
              aria-pressed={isActive}
              title={
                isSaved && summary
                  ? `${meta.label}: ${summary.availableGearSlots}/${summary.totalGearSlots} gear · ${summary.skillCount} skills${
                      hasMissingGear
                        ? ` (${summary.missingGearSlots.length} missing/salvaged slot skipped safely)`
                        : ''
                    } — Tap to equip`
                  : `${meta.label} (Empty) — Tap to select, then click Save Current Setup to Preset`
              }
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                isActive
                  ? `${meta.activeBgClass} ${meta.activeBorderClass} ${meta.activeTextClass} shadow-[0_0_10px_rgba(212,162,76,0.18)]`
                  : isSelected
                    ? 'bg-[#1D1A18] border-[#D4A24C]/75 text-[#F6E2B3]'
                    : isRecommended
                      ? 'bg-[#151822] border-amber-400/45 text-[#E5E7EB] hover:border-amber-300/75'
                      : 'bg-[#0F1219] border-white/12 text-[#CBD5E1] hover:border-white/30 hover:bg-[#171C26]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span style={{ color: meta.accentHex }} className="shrink-0">
                  <ActivityPresetIcon id={id} className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold leading-tight truncate">
                    {compact ? meta.shortLabel : meta.label}
                  </div>
                  <div className="text-[9px] font-mono leading-tight text-[#9AA4B2] truncate">
                    {isSaved && summary
                      ? `${summary.availableGearSlots}G · ${summary.skillCount}S${
                          summary.horoscopeCount > 0 ? ` · ${summary.horoscopeCount}H` : ''
                        }${preset?.equippedPetId ? ' · Pet' : ''}`
                      : 'Empty slot'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {hasMissingGear && (
                  <AlertTriangle
                    className="w-3.5 h-3.5 text-amber-400 shrink-0"
                    aria-label="Some saved gear items were salvaged or moved"
                  />
                )}
                {isActive && <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Preset Snapshot Strip (Gear · Skills · Pet · Deck) */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] font-mono text-[#9AA4B2] pt-0.5">
          {selectedPreset && selectedSummary ? (
            <>
              <span className="truncate">
                <strong className="text-[#F6E2B3]">{selectedMeta.label}:</strong>{' '}
                {selectedSummary.availableGearSlots}/{selectedSummary.totalGearSlots} Gear ·{' '}
                {selectedSummary.skillCount} Skills · {selectedSummary.horoscopeCount} Horoscopes · Pet:{' '}
                {selectedPetLabel} · Deck: {selectedSummary.deckName ?? 'Default'}
              </span>
              {selectedSummary.missingGearSlots.length > 0 && (
                <span className="text-amber-300 inline-flex items-center gap-1 shrink-0">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  Missing: {selectedSummary.missingGearSlots.join(', ')} (skipped safely)
                </span>
              )}
            </>
          ) : (
            <span>
              <strong className="text-[#F6E2B3]">{selectedMeta.label}:</strong> Not saved yet —{' '}
              {selectedMeta.description}
            </span>
          )}
        </div>
      )}

      {/* Transient Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-mono border flex items-center gap-1.5 ${
            feedback.tone === 'warn'
              ? 'bg-amber-950/55 border-amber-400/55 text-amber-200'
              : 'bg-emerald-950/55 border-emerald-400/55 text-emerald-200'
          }`}
        >
          {feedback.tone === 'warn' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          ) : (
            <Check className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
          )}
          <span className="leading-snug">{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
