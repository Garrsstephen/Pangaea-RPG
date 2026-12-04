import { X } from 'lucide-react';
import {
  getZoneQuestDef,
  getZoneQuestState,
  isZoneStageRetroactivelySatisfied,
} from '../data/questData';
import { BIOMES } from '../data/worldData';
import { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import {
  PixelCheckSealIcon,
  PixelCompassMapIcon,
  PixelLockPadlockIcon,
  PixelScrollQuillIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface ZoneQuestModalProps {
  questId: string;
  hero: HeroBuildState;
  onAcceptQuest: (questId: string) => void;
  onClaimReadyStage: (questId: string) => void;
  onClose: () => void;
}

export function ZoneQuestModal({
  questId,
  hero,
  onAcceptQuest,
  onClaimReadyStage,
  onClose,
}: ZoneQuestModalProps) {
  const def = getZoneQuestDef(questId);
  if (!def) return null;

  const state = getZoneQuestState(hero, questId);
  const biome = BIOMES[def.biome];
  const currentStageDef = def.stages[Math.min(4, Math.max(0, state.stage - 1))];
  const isCurrentRetroReady =
    state.accepted &&
    !state.completed &&
    currentStageDef &&
    (state.progress >= currentStageDef.targetCount ||
      isZoneStageRetroactivelySatisfied(hero, currentStageDef));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${def.npcName} 5-Stage Zone Quest`}
        className="w-full max-w-2xl max-h-[88dvh] rpg-frame-stone rounded-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 py-3 bg-[#141A29] border-b border-white/10 flex items-center justify-between gap-3 shrink-0"
          style={{ borderBottomColor: `${biome.accentHex}44` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-xl bg-[#0D1017] border flex items-center justify-center shrink-0"
              style={{ borderColor: `${biome.accentHex}77` }}
            >
              <PixelSprite sprite={def.sprite} size={38} />
            </div>
            <div className="min-w-0">
              <p
                className="text-[10px] font-mono uppercase tracking-wider leading-snug break-words"
                style={{ color: biome.accentHex }}
              >
                {def.npcTitle}
              </p>
              <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug break-words">
                {def.npcName} — 5-Stage Regional Quest
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Zone Quest Dialog"
            className="w-9 h-9 rounded-full rpg-close-circle flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
          {/* NPC Quote / Completion Banner */}
          <div className="rounded-xl bg-[#10141E] border border-white/10 p-3.5 space-y-2">
            <p className="text-xs sm:text-sm italic text-[#EAE3DC] leading-relaxed break-words">
              “{state.completed ? def.completionText : def.greeting}”
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono">
              <span className="text-[#CBD5E1] inline-flex items-center gap-1.5">
                <PixelScrollQuillIcon className="w-3.5 h-3.5 shrink-0" />
                {state.completed
                  ? 'All 5 Stages Completed'
                  : state.accepted
                    ? `Active Progress: Stage ${state.stage} / 5`
                    : 'Quest Not Yet Accepted'}
              </span>
              <span
                className="px-2 py-0.5 rounded border text-[10px] font-bold uppercase"
                style={{
                  borderColor: `${biome.accentHex}55`,
                  color: biome.accentHex,
                  backgroundColor: `${biome.accentHex}16`,
                }}
              >
                {biome.countryLabel}
              </span>
            </div>
          </div>

          {/* 5-Stage Progression List */}
          <div className="space-y-2">
            {def.stages.map((stage) => {
              const isDone = state.completed || (state.accepted && stage.stageNumber < state.stage);
              const isCurrent = state.accepted && !state.completed && stage.stageNumber === state.stage;
              const isLocked = !state.accepted ? stage.stageNumber > 1 : !isDone && !isCurrent;
              const retroDone = isCurrent && isZoneStageRetroactivelySatisfied(hero, stage);
              const curProg = isCurrent
                ? retroDone
                  ? stage.targetCount
                  : Math.min(stage.targetCount, state.progress)
                : isDone
                  ? stage.targetCount
                  : 0;
              const pct = Math.min(100, Math.round((curProg / Math.max(1, stage.targetCount)) * 100));

              return (
                <div
                  key={stage.stageNumber}
                  className={`rounded-xl border p-3 transition-colors ${
                    isCurrent
                      ? 'bg-[#171A26] border-[#FBBF24]/60'
                      : isDone
                        ? 'bg-[#0F1815] border-emerald-500/40'
                        : 'bg-[#0C0F16]/80 border-white/10 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                          isDone
                            ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
                            : isCurrent
                              ? 'bg-amber-950/70 border-amber-400/60 text-amber-200'
                              : 'bg-[#121620] border-white/15 text-[#64748B]'
                        }`}
                      >
                        {isDone ? (
                          <PixelCheckSealIcon className="w-4 h-4 shrink-0" />
                        ) : isLocked ? (
                          <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          stage.stageNumber
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-xs sm:text-sm font-bold text-[#F5F1ED] leading-snug break-words">
                            Stage {stage.stageNumber}: {stage.title}
                          </h3>
                          {isDone && (
                            <span className="text-[10px] font-mono font-bold uppercase text-emerald-400">
                              Completed
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
                              In Progress
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#B5C0CF] leading-snug break-words">
                          {stage.description}
                        </p>
                        <div className="text-[11px] font-semibold text-[#E2E8F0] flex items-start gap-1.5">
                          <PixelCompassMapIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="leading-snug break-words">{stage.objectiveText}</span>
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono text-[#6EE7B7] bg-emerald-950/40 border border-emerald-500/30 px-2 py-1 rounded-md shrink-0">
                      {stage.rewardLabel}
                    </span>
                  </div>

                  {isCurrent && (
                    <div className="mt-2.5 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#CBD5E1] tabular-nums">
                        <span>Progress</span>
                        <span>
                          {curProg} / {stage.targetCount}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#F59E0B] to-[#34D399] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 bg-[#10141E] border-t border-white/10 flex flex-wrap items-center justify-end gap-2 shrink-0">
          {!state.accepted ? (
            <button
              type="button"
              onClick={() => onAcceptQuest(questId)}
              className="min-h-[40px] px-4 py-2 rounded-lg rpg-btn-sage text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
              <span>Accept 5-Stage Quest</span>
            </button>
          ) : isCurrentRetroReady ? (
            <button
              type="button"
              onClick={() => onClaimReadyStage(questId)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E5B865] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
              <span>Claim Stage {state.stage} Reward</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg rpg-btn-stone text-xs font-semibold text-[#E2E8F0] cursor-pointer"
          >
            {state.completed ? 'Farewell' : 'Keep Exploring'}
          </button>
        </div>
      </div>
    </div>
  );
}
