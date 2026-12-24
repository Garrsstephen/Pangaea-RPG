import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Compass, Shield, Sparkles, Swords, X } from '@/src/components/LucideIcons';
import {
  ENCYCLOPEDIA_GLOSSARY_BY_ID,
  TAWERET_ALMANAC_REWARD,
  TAWERET_TUTORIAL_PHASES,
  TaweretTutorialPhaseId,
  TaweretTutorialStepId,
  computeTaweretTutorialProgress,
} from '../data/encyclopediaManualData';
import { getTaweretConversation } from '../data/questConversations';
import { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import { QuestConversationBox } from './QuestConversationBox';
import { PixelBookTomeIcon, PixelFloppyIcon } from './PixelUiIcons';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface TaweretGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  hero: HeroBuildState;
  onManualSave?: () => void;
  onLaunchTutorialAction?: (stepId: TaweretTutorialStepId) => void;
  onMarkTutorialComplete?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

export function TaweretGuideModal({
  isOpen,
  onClose,
  hero,
  onManualSave,
  onLaunchTutorialAction,
  onMarkTutorialComplete,
  onOpenEncyclopaedia,
}: TaweretGuideModalProps) {
  const progress = useMemo(() => computeTaweretTutorialProgress(hero), [hero]);
  const [selectedPhaseId, setSelectedPhaseId] = useState<TaweretTutorialPhaseId>(() =>
    progress.activePhaseNumber === 1
      ? 'phase_1_loadout'
      : progress.activePhaseNumber === 2
        ? 'phase_2_combat'
        : 'phase_3_progression'
  );
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isOpen) return null;

  const activePhase =
    TAWERET_TUTORIAL_PHASES.find((p) => p.id === selectedPhaseId) ?? TAWERET_TUTORIAL_PHASES[0];

  const handleSave = () => {
    onManualSave?.();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Taweret Interactive Tutorial Quest"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-[#101521] border-2 border-teal-400/55 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#121D26] border-b border-teal-400/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-teal-950/80 border border-teal-400/50 flex items-center justify-center shrink-0">
              <PixelSprite sprite="taweret_hippo_goddess" size={40} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-teal-500/20 border border-teal-400/45 text-[10px] font-mono font-bold uppercase text-teal-200">
                  3-Phase Guided Tutorial
                </span>
                <span className="text-[10.5px] font-mono text-[#FDE68A] tabular-nums">
                  {progress.completedCount}/{progress.totalSteps} Steps Complete
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-snug break-words">
                Taweret · Goddess of Rebirth &amp; Expedition Coach
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Taweret Tutorial Guide"
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-[#CBD5E1] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Phase Switcher Bar */}
        <div className="px-4 py-2.5 bg-[#0C121B] border-b border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2 shrink-0">
          {TAWERET_TUTORIAL_PHASES.map((phase) => {
            const done = progress.phaseDone[phase.id];
            const isSel = activePhase.id === phase.id;
            const phaseStepsDone = phase.steps.filter((s) => progress.steps[s.id]).length;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setSelectedPhaseId(phase.id)}
                className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer min-w-0 ${
                  isSel
                    ? 'bg-[#162733] border-teal-300 text-[#F6E2B3]'
                    : done
                      ? 'bg-emerald-950/30 border-emerald-400/45 text-emerald-100'
                      : 'bg-[#101622] border-white/10 hover:border-white/25 text-[#CBD5E1]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-teal-300">
                    Phase {phase.phaseNumber}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold tabular-nums ${
                      done ? 'text-emerald-300' : 'text-[#9AA4B2]'
                    }`}
                  >
                    {done ? '✓ DONE' : `${phaseStepsDone}/${phase.steps.length}`}
                  </span>
                </div>
                <p className="text-xs font-bold leading-snug break-words mt-0.5">
                  {phase.phaseNumber === 1
                    ? 'Loadout & STATUS'
                    : phase.phaseNumber === 2
                      ? 'Controlled Combat Drill'
                      : 'Stronghold & Realms'}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Phase Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
          <QuestConversationBox
            conversation={getTaweretConversation(
              hero,
              activePhase.phaseNumber,
              progress.completedCount,
              progress.totalSteps
            )}
            resetKey={activePhase.phaseNumber}
            accentHex="#2DD4BF"
            defaultTone="taweret"
          />

          <div className="rounded-xl bg-[#0D1620] border border-teal-400/25 p-3.5 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] break-words">
                {activePhase.title}
              </h3>
              <span className="text-[10.5px] font-mono text-teal-300">
                {activePhase.rewardHint}
              </span>
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
              {activePhase.subtitle}
            </p>
          </div>

          {/* Interactive Step Cards */}
          <div className="space-y-2.5">
            {activePhase.steps.map((step) => {
              const isDone = progress.steps[step.id];
              const isAlmanacStep = step.id === 'open_encyclopaedia_almanac';
              const art = ENCYCLOPEDIA_GLOSSARY_BY_ID[step.encyclopediaArticleId];
              return (
                <div
                  key={step.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                    isDone
                      ? 'bg-emerald-950/20 border-emerald-400/45'
                      : 'bg-[#131926] border-white/12'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-teal-300/75 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                          {step.title}
                        </h4>
                        <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
                          {step.description}
                        </p>
                        <p className="text-[11px] font-mono text-teal-200/90 leading-snug break-words">
                          {step.coachTip}
                        </p>
                        {isAlmanacStep && (
                          <p className="text-[11px] font-mono font-bold text-[#FDE68A]">
                            {progress.almanacRewardClaimed
                              ? `✓ Starter Almanac Bonus Claimed (${TAWERET_ALMANAC_REWARD.label})`
                              : `Reward: ${TAWERET_ALMANAC_REWARD.label}`}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {onLaunchTutorialAction && (
                        <button
                          type="button"
                          onClick={() => onLaunchTutorialAction(step.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isDone
                              ? 'bg-[#15222C] hover:bg-[#1E3140] border border-emerald-400/45 text-emerald-200'
                              : 'bg-gradient-to-r from-teal-400 to-emerald-400 hover:brightness-110 text-[#071014]'
                          }`}
                        >
                          {step.phaseId === 'phase_2_combat' ? (
                            <Swords className="w-3.5 h-3.5 shrink-0" />
                          ) : step.id === 'open_encyclopaedia_almanac' ? (
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          ) : step.id === 'open_realm_portal' ? (
                            <Compass className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Shield className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isDone ? `Replay: ${step.actionLabel}` : step.actionLabel}</span>
                        </button>
                      )}

                      {onOpenEncyclopaedia && art && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenEncyclopaedia({
                              tab: 'guide',
                              chapterId: art.chapterId,
                              articleId: art.id,
                            });
                          }}
                          title={`Read "${art.title}" in Encyclopedia`}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-[11px] font-mono font-bold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PixelBookTomeIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>Wiki</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: Save + Soft-Lock Completion Fallback + Wiki Link */}
        <div className="px-4 sm:px-5 py-3 bg-[#0C121B] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {onManualSave && (
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#192232] hover:bg-[#233046] border border-[#D4A24C]/45 text-xs font-semibold text-[#F6E2B3] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelFloppyIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{savedNotice ? 'Progress Saved!' : 'Save Progress'}</span>
              </button>
            )}
            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEncyclopaedia({
                    tab: 'guide',
                    chapterId: 'hud_controls',
                    articleId: 'radial_hub_status',
                  });
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Full Encyclopedia (H / F1)</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!progress.allComplete && onMarkTutorialComplete && (
              <button
                type="button"
                onClick={onMarkTutorialComplete}
                title="Veteran skip / soft-lock fallback: marks Taweret's tutorial complete and claims starter rewards"
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1A2426] hover:bg-[#243436] border border-emerald-400/45 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Mark Tutorial Complete</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
