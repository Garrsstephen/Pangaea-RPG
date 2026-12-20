import { useEffect } from 'react';
import { BookOpen, Coins, Flame, Package, Pin, PinOff, Sparkles, X } from '@/src/components/LucideIcons';
import {
  REGION_LORE_FLAVOR,
  ZoneQuestStage,
  getZoneQuestDef,
  getZoneQuestIndicatorState,
  getZoneQuestState,
  isZoneStageRetroactivelySatisfied,
} from '../data/questData';
import { BIOMES } from '../data/worldData';
import { HeroBuildState } from '../types/game';
import { formatNumber } from '../utils/formatNumber';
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
  isTracked?: boolean;
  onToggleTrackQuest?: (questId: string) => void;
  onAcceptQuest: (questId: string) => void;
  onClaimReadyStage: (questId: string) => void;
  onClose: () => void;
}

function StageRewardGrid({
  stage,
  heading,
}: {
  stage: ZoneQuestStage;
  heading: string;
}) {
  const itemSummary =
    stage.rewardItems && stage.rewardItems.length > 0
      ? stage.rewardItems
          .map((item) => (item.count && item.count > 1 ? `${item.count}× ${item.label}` : item.label))
          .join(' · ')
      : '—';

  return (
    <div className="rounded-xl bg-[#0B0F17] border border-white/10 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#D4A24C]">
          {heading}
        </span>
        <span className="text-[10px] font-mono text-[#94A3B8]">
          Guaranteed on Turn-In
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-lg bg-[#121724] border border-sky-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">XP</p>
            <p className="text-xs font-mono font-bold text-sky-200 tabular-nums truncate">
              +{formatNumber(stage.rewardXp)}
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-[#121724] border border-amber-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
          <Coins className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Gold</p>
            <p className="text-xs font-mono font-bold text-amber-200 tabular-nums truncate">
              +{formatNumber(stage.rewardGold)}g
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-[#121724] border border-teal-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
          <Flame className="w-4 h-4 text-teal-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Souls</p>
            <p className="text-xs font-mono font-bold text-teal-200 tabular-nums truncate">
              +{formatNumber(stage.rewardSouls)}
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-[#121724] border border-emerald-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
          <Package className="w-4 h-4 text-emerald-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Items</p>
            <p className="text-[11px] font-semibold text-emerald-200 leading-tight break-words">
              {itemSummary}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ZoneQuestModal({
  questId,
  hero,
  isTracked = false,
  onToggleTrackQuest,
  onAcceptQuest,
  onClaimReadyStage,
  onClose,
}: ZoneQuestModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const def = getZoneQuestDef(questId);
  if (!def) return null;

  const state = getZoneQuestState(hero, questId);
  const indicatorState = getZoneQuestIndicatorState(hero, questId);
  const biome = BIOMES[def.biome];
  const regionLore = REGION_LORE_FLAVOR[def.biome] ?? '';
  const activeStageIndex = Math.min(4, Math.max(0, state.stage - 1));
  const featuredStage = def.stages[state.accepted ? activeStageIndex : 0];
  const finalStage = def.stages[def.stages.length - 1];

  const isCurrentReady =
    state.accepted &&
    !state.completed &&
    featuredStage &&
    (state.progress >= featuredStage.targetCount ||
      isZoneStageRetroactivelySatisfied(hero, featuredStage));

  const featuredProgress = state.completed
    ? featuredStage.targetCount
    : !state.accepted
      ? 0
      : isCurrentReady
        ? featuredStage.targetCount
        : Math.min(featuredStage.targetCount, state.progress);
  const featuredPct = Math.min(
    100,
    Math.round((featuredProgress / Math.max(1, featuredStage.targetCount)) * 100)
  );

  // Full 5-stage campaign totals for pre-accept clarity
  const totalXp = def.stages.reduce((sum, st) => sum + st.rewardXp, 0);
  const totalGold = def.stages.reduce((sum, st) => sum + st.rewardGold, 0);
  const totalSouls = def.stages.reduce((sum, st) => sum + st.rewardSouls, 0);

  const statusMeta =
    indicatorState === 'ready_to_turn_in'
      ? {
          glyph: '?',
          label: 'Ready to Turn In',
          glyphClass:
            'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.45)]',
          textClass: 'text-emerald-300',
        }
      : indicatorState === 'in_progress'
        ? {
            glyph: '?',
            label: `In Progress · Stage ${state.stage}/5`,
            glyphClass: 'bg-slate-700/60 border-slate-300/60 text-slate-200',
            textClass: 'text-slate-200',
          }
        : indicatorState === 'completed'
          ? {
              glyph: '✓',
              label: 'Quest Line Completed',
              glyphClass: 'bg-emerald-950/80 border-emerald-400/60 text-emerald-300',
              textClass: 'text-emerald-300',
            }
          : {
              glyph: '!',
              label: 'New Quest Available',
              glyphClass:
                'bg-amber-500/20 border-amber-300 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]',
              textClass: 'text-amber-300',
            };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center safe-area-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${def.npcName} Regional Quest`}
        className="w-full max-w-4xl max-h-[92dvh] rpg-frame-stone rounded-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with NPC Portrait, Region Identity & Status Crest */}
        <div
          className="px-3.5 sm:px-4 py-2.5 bg-[#131926] border-b border-white/10 flex items-center justify-between gap-2.5 shrink-0"
          style={{ borderBottomColor: `${biome.accentHex}55` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0B0F17] border-2 flex items-center justify-center shadow-inner"
                style={{ borderColor: `${biome.accentHex}99` }}
              >
                <PixelSprite sprite={def.sprite} size={42} showAura={!state.completed} />
              </div>
              <span
                aria-hidden="true"
                className={`absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full border-2 font-mono text-xs font-black flex items-center justify-center ${statusMeta.glyphClass}`}
              >
                {statusMeta.glyph}
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-mono leading-snug break-words">
                <span style={{ color: biome.accentHex }} className="font-bold uppercase tracking-wider">
                  {biome.countryLabel}
                </span>
                <span className="text-[#64748B] mx-1.5">·</span>
                <span className={`font-bold uppercase tracking-wider ${statusMeta.textClass}`}>
                  {statusMeta.label}
                </span>
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words mt-0.5">
                {def.npcName}
              </h2>
              <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                {def.npcTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleTrackQuest && !state.completed && (
              <button
                type="button"
                onClick={() => onToggleTrackQuest(questId)}
                aria-pressed={isTracked}
                title={
                  isTracked
                    ? 'Unpin this quest from the overworld HUD'
                    : 'Pin this quest objective onto the overworld HUD'
                }
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isTracked
                    ? 'bg-amber-500/20 border-amber-300/80 text-amber-200'
                    : 'rpg-btn-stone border-white/15 text-[#CBD5E1] hover:text-white'
                }`}
              >
                {isTracked ? (
                  <PinOff className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Pin className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden sm:inline">{isTracked ? 'Tracking' : 'Track Quest'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Quest Giver Dialog"
              className="w-9 h-9 rounded-full rpg-close-circle flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Responsive Split-Pane Body: Stacked on Mobile, Side-by-Side on Wide Screens */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 bg-[#0D1119]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* Left Pane: Region Lore, Spoken Dialogue & Active Spotlight/Rewards */}
            <div className="lg:col-span-6 space-y-3">
              {/* Region Lore Flavor & Spoken NPC Dialogue */}
              <div className="rounded-xl bg-[#131824] border border-white/10 p-3 space-y-2">
                {regionLore && (
                  <div className="space-y-0.5 pb-2 border-b border-white/8">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] inline-flex items-center gap-1.5 font-bold">
                      <BookOpen className="w-3 h-3 shrink-0" />
                      <span>Chronicle of {biome.countryLabel}</span>
                    </p>
                    <p className="text-[11.5px] text-[#B8C4D4] leading-snug">
                      {regionLore}
                    </p>
                  </div>
                )}

                <div className="space-y-0.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                    {def.npcName} Speaks
                  </p>
                  <p className="text-xs sm:text-[13px] italic text-[#F4ECE1] leading-snug break-words">
                    &ldquo;{state.completed ? def.completionText : def.greeting}&rdquo;
                  </p>
                </div>
              </div>

              {/* Active / Next Stage Spotlight Card with Objective Progress Bar & Explicit Reward Preview */}
              {!state.completed && featuredStage && (
                <div
                  className={`rounded-xl border p-3 sm:p-3.5 space-y-2.5 ${
                    isCurrentReady
                      ? 'bg-[#0F1F1B] border-emerald-400/70'
                      : state.accepted
                        ? 'bg-[#161B29] border-amber-400/55'
                        : 'bg-[#151A27] border-[#D4A24C]/50'
                  }`}
                >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#D4A24C]">
                    {state.accepted
                      ? isCurrentReady
                        ? `Stage ${featuredStage.stageNumber} of 5 · Ready to Claim`
                        : `Active Objective · Stage ${featuredStage.stageNumber} of 5`
                      : 'Opening Contract · Stage 1 of 5'}
                  </p>
                  <h3 className="text-sm sm:text-base font-display font-bold text-[#F8FAFC] leading-snug break-words">
                    {featuredStage.title}
                  </h3>
                  <p className="text-xs text-[#C2CCD9] leading-relaxed">
                    {featuredStage.description}
                  </p>
                </div>
              </div>

              {/* Objective & Progress Bar */}
              <div className="rounded-lg bg-[#0A0E16] border border-white/10 p-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <PixelCompassMapIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-[13px] font-semibold text-[#F1F5F9] leading-snug break-words">
                      {featuredStage.objectiveText}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                      isCurrentReady ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {featuredProgress} / {featuredStage.targetCount}
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isCurrentReady
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                        : 'bg-gradient-to-r from-[#D4A24C] via-[#F59E0B] to-[#FDE68A]'
                    }`}
                    style={{ width: `${featuredPct}%` }}
                  />
                </div>
              </div>

              {/* Explicit Reward Preview Grid (XP, Gold, Souls, Items) */}
              <StageRewardGrid
                stage={featuredStage}
                heading={
                  state.accepted
                    ? `Stage ${featuredStage.stageNumber} Rewards`
                    : 'Stage 1 Rewards (Preview Before Accepting)'
                }
              />

              {!state.accepted && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#CBD5E1] pt-0.5">
                  <span>
                    Full 5-Stage Line Total:{' '}
                    <strong className="text-sky-300 tabular-nums">+{formatNumber(totalXp)} XP</strong>
                    {' · '}
                    <strong className="text-amber-300 tabular-nums">+{formatNumber(totalGold)}g</strong>
                    {' · '}
                    <strong className="text-teal-300 tabular-nums">+{formatNumber(totalSouls)} Souls</strong>
                  </span>
                  {finalStage?.rewardSkinName && (
                    <span className="text-emerald-300 font-bold">
                      Capstone: {finalStage.rewardSkinName}
                    </span>
                  )}
                </div>
              )}
            </div>
              )}
            </div>

            {/* Right Pane: Full 5-Stage Roadmap */}
            <div className="lg:col-span-6 space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h4 className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-[#94A3B8] inline-flex items-center gap-1.5">
                  <PixelScrollQuillIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>5-Stage Regional Quest Roadmap</span>
                </h4>
                <span className="text-[10.5px] font-mono text-[#94A3B8] tabular-nums">
                  {state.completed
                    ? '5 / 5 Complete'
                    : state.accepted
                      ? `${Math.max(0, state.stage - 1)} / 5 Claimed`
                      : 'Not Started'}
                </span>
              </div>

              <div className="space-y-1.5">
              {def.stages.map((stage) => {
                const isDone = state.completed || (state.accepted && stage.stageNumber < state.stage);
                const isCurrent =
                  state.accepted && !state.completed && stage.stageNumber === state.stage;
                const isLocked = !state.accepted ? stage.stageNumber > 1 : !isDone && !isCurrent;
                const retroDone = isCurrent && isZoneStageRetroactivelySatisfied(hero, stage);
                const curProg = isCurrent
                  ? retroDone
                    ? stage.targetCount
                    : Math.min(stage.targetCount, state.progress)
                  : isDone
                    ? stage.targetCount
                    : 0;
                const stageReady = isCurrent && curProg >= stage.targetCount;
                const pct = Math.min(
                  100,
                  Math.round((curProg / Math.max(1, stage.targetCount)) * 100)
                );

                return (
                  <div
                    key={stage.stageNumber}
                    className={`rounded-xl border p-2.5 transition-colors ${
                      stageReady
                        ? 'bg-[#0F1E1A] border-emerald-400/65'
                        : isCurrent
                          ? 'bg-[#171C29] border-amber-400/50'
                          : isDone
                            ? 'bg-[#0E1714] border-emerald-500/30'
                            : 'bg-[#0C1018] border-white/8 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                            isDone
                              ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-300'
                              : stageReady
                                ? 'bg-emerald-500/20 border-emerald-300 text-emerald-200'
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
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h5 className="text-xs sm:text-[13px] font-bold text-[#F5F1ED] leading-snug break-words">
                              Stage {stage.stageNumber}: {stage.title}
                            </h5>
                            <span
                              className={`text-[10px] font-mono font-bold uppercase ${
                                isDone
                                  ? 'text-emerald-400'
                                  : stageReady
                                    ? 'text-emerald-300'
                                    : isCurrent
                                      ? 'text-amber-300'
                                      : 'text-[#64748B]'
                              }`}
                            >
                              {isDone
                                ? 'Completed'
                                : stageReady
                                  ? 'Ready to Turn In'
                                  : isCurrent
                                    ? 'In Progress'
                                    : !state.accepted && stage.stageNumber === 1
                                      ? 'Available'
                                      : 'Locked'}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#CBD5E1] leading-snug break-words">
                            {stage.objectiveText}
                          </p>

                          <p className="text-[10.5px] font-mono text-[#94A3B8] tabular-nums leading-snug break-words">
                            <span className="text-sky-300">+{formatNumber(stage.rewardXp)} XP</span>
                            {' · '}
                            <span className="text-amber-300">+{formatNumber(stage.rewardGold)}g</span>
                            {' · '}
                            <span className="text-teal-300">+{formatNumber(stage.rewardSouls)} Souls</span>
                            {stage.rewardItems.length > 0 && (
                              <>
                                {' · '}
                                <span className="text-emerald-300">
                                  {stage.rewardItems
                                    .map((it) =>
                                      it.count && it.count > 1 ? `${it.count}× ${it.label}` : it.label
                                    )
                                    .join(', ')}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      {(isCurrent || isDone) && (
                        <span className="text-[11px] font-mono font-bold tabular-nums text-[#CBD5E1] shrink-0">
                          {curProg}/{stage.targetCount}
                        </span>
                      )}
                    </div>

                    {isCurrent && (
                      <div className="mt-2 w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            stageReady
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                              : 'bg-gradient-to-r from-[#F59E0B] to-[#34D399]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#131926] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {onToggleTrackQuest && !state.completed ? (
            <button
              type="button"
              onClick={() => onToggleTrackQuest(questId)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isTracked
                  ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                  : 'rpg-btn-stone border-white/15 text-[#CBD5E1] hover:text-white'
              }`}
            >
              {isTracked ? (
                <PinOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Pin className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isTracked ? 'Pinned on HUD' : 'Track Quest on HUD'}</span>
            </button>
          ) : (
            <span className="text-[11px] font-mono text-emerald-300">
              {state.completed ? 'Regional Quest Honored' : ''}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {!state.accepted ? (
              <button
                type="button"
                onClick={() => onAcceptQuest(questId)}
                className="min-h-[42px] px-4 py-2 rounded-lg rpg-btn-sage text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
                <span>Accept Quest</span>
              </button>
            ) : isCurrentReady ? (
              <button
                type="button"
                onClick={() => onClaimReadyStage(questId)}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-200/80 text-[#05130E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(52,211,153,0.35)]"
              >
                <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
                <span>Claim Stage {state.stage} Reward</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg rpg-btn-stone text-xs font-semibold text-[#E2E8F0] cursor-pointer"
            >
              {state.completed ? 'Farewell' : 'Keep Exploring'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
