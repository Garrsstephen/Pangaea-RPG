import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from '@/src/components/LucideIcons';
import { ARCHETYPE_TREES } from '../data/classData';
import { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  GUILD_MASTER_CLASS_CURRICULA,
  TIER_BUILD_HELPER_GUIDES,
  getClassGuildQuestState,
} from '../data/buildGuideData';
import { getBuildGuideConversation } from '../data/questConversations';
import { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import { QuestConversationBox } from './QuestConversationBox';
import {
  PixelCheckSealIcon,
  PixelEquipmentIcon,
  PixelGoldCoinIcon,
  PixelLockPadlockIcon,
  PixelRuneAnvilIcon,
  PixelScrollQuillIcon,
  PixelSoulFlameIcon,
  PixelUsersGuildIcon,
} from './PixelUiIcons';

export type BuildGuideTab = 'forge_helper' | 'guild_master';

interface BuildGuideModalProps {
  isOpen: boolean;
  initialTab: BuildGuideTab;
  townName?: string | null;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onClose: () => void;
  onClaimForgeTierQuest: (tier: number) => void;
  onCompleteGuildBuildStep: (stepId: string) => void;
  onSelectGuildStepIndex: (stepIndex: number) => void;
  onOpenRuneForge: () => void;
  onOpenCampaignQuests: () => void;
}

export function BuildGuideModal({
  isOpen,
  initialTab,
  townName,
  hero,
  forgeEndgame,
  onClose,
  onClaimForgeTierQuest,
  onCompleteGuildBuildStep,
  onSelectGuildStepIndex,
  onOpenRuneForge,
  onOpenCampaignQuests,
}: BuildGuideModalProps) {
  const [activeTab, setActiveTab] = useState<BuildGuideTab>(initialTab);
  const [selectedTier, setSelectedTier] = useState<number>(Math.max(1, Math.min(10, hero.tier || 1)));

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSelectedTier(Math.max(1, Math.min(10, hero.tier || 1)));
    }
  }, [isOpen, initialTab, hero.tier]);

  if (!isOpen) return null;

  const classTree = ARCHETYPE_TREES[hero.archetype];
  const spokeLondinium = Boolean(hero.buildGuide?.spokeToLondiniumForgeMaster);
  const claimedTiers = new Set(hero.buildGuide?.claimedForgeTiers ?? []);
  const tierDef =
    TIER_BUILD_HELPER_GUIDES.find((g) => g.tier === selectedTier) ??
    TIER_BUILD_HELPER_GUIDES[0];
  const tierStatus = tierDef.evaluateProgress(hero, forgeEndgame);
  const tierBlueprint = tierDef.getBlueprintForClass(hero.archetype);
  const isTierClaimed = claimedTiers.has(tierDef.tier);

  const guildSteps = GUILD_MASTER_CLASS_CURRICULA[hero.archetype];
  const guildState = getClassGuildQuestState(hero.buildGuide, hero.archetype);
  const currentGuildStep = guildSteps[guildState.stepIndex] ?? guildSteps[0];
  const completedGuildSet = new Set(guildState.completedStepIds);
  const currentGuildStatus = currentGuildStep.checkReady(hero, forgeEndgame);
  const isCurrentGuildDone = completedGuildSet.has(currentGuildStep.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Forge Master & Guild Master Build Guide"
    >
      <div className="rpg-frame-bronze w-full max-w-4xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#1B1618] border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#100D0E] border border-[#D4A24C]/45 flex items-center justify-center shrink-0">
              {activeTab === 'forge_helper' ? (
                <PixelRuneAnvilIcon className="w-9 h-9" />
              ) : (
                <PixelSprite sprite="duelist_imperial_tactician" size={38} />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                {activeTab === 'forge_helper'
                  ? `${townName ?? 'Londinium Sanctuary'} · Forge Master`
                  : `${townName ?? 'Sanctuary Guild'} · Guild Master`}
              </p>
              <h2 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] leading-tight">
                {activeTab === 'forge_helper'
                  ? 'Tier 1–10 Build Helper & Forge Quests'
                  : `${classTree.title} Build Crafting Mastery`}
              </h2>
              <p className="text-xs text-[#C8BEB4] mt-0.5">
                {activeTab === 'forge_helper'
                  ? spokeLondinium
                    ? 'Londinium Forge Master briefing unlocked · Claim tier build quests as you climb.'
                    : 'Visit the Forge Master in Londinium to complete your starting quest and claim welcome gold.'
                  : `Tailored strictly to ${classTree.title} · Progress saves independently per class.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Build Guide"
            className="min-w-[42px] min-h-[42px] rounded-xl bg-[#141011] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#131012] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('forge_helper')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'forge_helper'
                  ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                  : 'bg-[#191518] border-white/10 text-[#C8D0DC] hover:border-white/25'
              }`}
            >
              <PixelScrollQuillIcon className="w-3.5 h-3.5" />
              <span>
                Forge Master · Tier Helper ({claimedTiers.size}/10)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guild_master')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'guild_master'
                  ? 'bg-[#38BDF8] border-[#38BDF8] text-[#091017]'
                  : 'bg-[#191518] border-white/10 text-[#C8D0DC] hover:border-white/25'
              }`}
            >
              <PixelUsersGuildIcon className="w-3.5 h-3.5" />
              <span>
                Guild Master · {classTree.title} ({guildState.completedStepIds.length}/{guildSteps.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRuneForge();
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E1929] hover:bg-[#2A223B] border border-[#A855F7]/45 text-xs font-semibold text-[#E9D5FF] cursor-pointer whitespace-nowrap"
            >
              Open Salvage &amp; Rune Forge
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCampaignQuests();
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#191518] hover:bg-[#231D22] border border-white/15 text-xs font-semibold text-[#CBD5E1] cursor-pointer whitespace-nowrap"
            >
              All Quests
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 bg-[#0F0D0E] space-y-4">
          <QuestConversationBox
            conversation={getBuildGuideConversation(
              activeTab,
              hero,
              tierDef,
              currentGuildStep,
              spokeLondinium
            )}
            resetKey={`${activeTab}:${selectedTier}:${currentGuildStep.id}`}
            accentHex={activeTab === 'forge_helper' ? '#D4A24C' : '#38BDF8'}
            defaultTone={activeTab === 'forge_helper' ? 'amber' : 'sky'}
          />

          {activeTab === 'forge_helper' ? (
            <>
              {/* Tier Selector Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161316] border border-white/10 rounded-xl p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {TIER_BUILD_HELPER_GUIDES.map((g) => {
                    const isSelected = g.tier === selectedTier;
                    const claimed = claimedTiers.has(g.tier);
                    const lockedTier = g.tier > hero.tier + 1 && !claimed;
                    return (
                      <button
                        key={g.tier}
                        type="button"
                        onClick={() => setSelectedTier(g.tier)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#D4A24C] border-[#FDE68A] text-[#0D1017]'
                            : claimed
                            ? 'bg-emerald-950/55 border-emerald-500/45 text-emerald-300'
                            : lockedTier
                            ? 'bg-[#121013] border-white/5 text-[#64748B]'
                            : 'bg-[#121013] border-white/15 text-[#E2E8F0] hover:border-[#D4A24C]/55'
                        }`}
                      >
                        T{g.tier}{claimed ? ' ✓' : ''}
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#9AA4B2]">
                  <span className="font-mono">Jump Tier:</span>
                  <select
                    value={selectedTier}
                    onChange={(e) => setSelectedTier(Number(e.target.value))}
                    aria-label="Select Tier Build Helper"
                    className="bg-[#0B090A] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#F6E2B3]"
                  >
                    {TIER_BUILD_HELPER_GUIDES.map((g) => (
                      <option key={g.tier} value={g.tier}>
                        Tier {g.tier} — {g.biomeLabel.replace(/^T\d+\s*·\s*/, '')}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Active Tier Quest + Build Blueprint */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {/* Left: Quest Checklist & Claim */}
                <div className="lg:col-span-2 bg-[#161316] border border-[#D4A24C]/35 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-[11px] font-mono text-[#D4A24C] uppercase tracking-wider">
                        {tierDef.biomeLabel} · Forge Master Quest
                      </p>
                      <h3 className="text-base font-bold text-[#F6E2B3] mt-0.5">
                        {tierDef.questTitle}
                      </h3>
                      <p className="text-xs text-[#C8BEB4] mt-1 leading-relaxed">
                        {tierDef.objectiveSummary}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                        Readiness Checklist
                      </p>
                      {tierStatus.checks.map((chk) => (
                        <div
                          key={chk.label}
                          className={`flex items-center gap-2 text-xs rounded-lg px-2.5 py-2 border ${
                            chk.met
                              ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                              : 'bg-[#0E0C0D] border-white/10 text-[#CBD5E1]'
                          }`}
                        >
                          {chk.met ? (
                            <PixelCheckSealIcon className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0 opacity-60" />
                          )}
                          <span>{chk.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#9AA4B2]">Quest Reward</span>
                      <span className="text-[#FDE68A] font-bold">{tierDef.rewardLabel}</span>
                    </div>

                    {isTierClaimed ? (
                      <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-950/50 border border-emerald-500/45 text-xs font-mono font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                        <PixelCheckSealIcon className="w-4 h-4" />
                        <span>Tier {tierDef.tier} Helper Completed</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!tierStatus.completed}
                        onClick={() => onClaimForgeTierQuest(tierDef.tier)}
                        className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                          tierStatus.completed
                            ? 'rpg-btn-gold cursor-pointer'
                            : 'bg-[#1A1618] border border-white/10 text-[#6B7280] cursor-not-allowed'
                        }`}
                      >
                        <PixelGoldCoinIcon className="w-4 h-4" />
                        <span>
                          {tierStatus.completed
                            ? `Claim Tier ${tierDef.tier} Quest Reward`
                            : `Complete Tier ${tierDef.tier} Checklist Above`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Class-Tailored Blueprint for This Tier */}
                <div className="lg:col-span-3 bg-[#161316] border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                      <PixelEquipmentIcon className="w-4 h-4 text-[#D4A24C]" />
                      <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6]">
                        {classTree.title} Tier {tierDef.tier} Build Blueprint
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-[#9AA4B2]">
                      Your Hero: T{hero.tier} · Lv.{hero.level}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3 space-y-1">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#38BDF8]">
                        1. Stat &amp; Resource Priority
                      </p>
                      <p className="text-[#F3F4F6] font-semibold">{tierBlueprint.statFocus}</p>
                    </div>

                    <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3 space-y-1">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#FBBF24]">
                        2. Weapon &amp; Off-Hand Pairing
                      </p>
                      <p className="text-[#E2E8F0] leading-relaxed">
                        {tierBlueprint.weaponRecommendation}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3 space-y-1">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#34D399]">
                        3. Armor Sets &amp; Forge Runes
                      </p>
                      <p className="text-[#E2E8F0] leading-relaxed">
                        {tierBlueprint.armorAndSetTip}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3 space-y-1">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#C084FC]">
                        4. Skills, Stances &amp; Ancestral Echoes
                      </p>
                      <p className="text-[#E2E8F0] leading-relaxed">
                        {tierBlueprint.skillAndEchoTip}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* GUILD MASTER: CLASS-SPECIFIC BUILD CRAFTING */
            <div className="space-y-4">
              {/* Step Progress Bar */}
              <div className="bg-[#161316] border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {guildSteps.map((st, idx) => {
                    const isSelected = idx === guildState.stepIndex;
                    const done = completedGuildSet.has(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectGuildStepIndex(idx)}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#38BDF8] border-[#7DD3FC] text-[#091017]'
                            : done
                            ? 'bg-emerald-950/55 border-emerald-500/45 text-emerald-300'
                            : 'bg-[#100D0F] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        Step {st.stepNumber}{done ? ' ✓' : ''}
                      </button>
                    );
                  })}
                </div>

                <span className="text-[11px] font-mono text-[#9AA4B2]">
                  {classTree.title} Progress Saved Independently
                </span>
              </div>

              {/* Current Guild Master Lesson Card */}
              <div className="bg-[#161316] border border-[#38BDF8]/35 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                      Guild Master Build Crafting · {classTree.title} Chapter {currentGuildStep.stepNumber} of {guildSteps.length}
                    </p>
                    <h3 className="text-lg font-bold text-[#F6E2B3] mt-0.5">
                      {currentGuildStep.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                      <PixelGoldCoinIcon className="w-3.5 h-3.5" /> +{currentGuildStep.rewardGold} G
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="inline-flex items-center gap-1 text-[#C084FC]">
                      <PixelSoulFlameIcon className="w-3.5 h-3.5" /> +{currentGuildStep.rewardSouls} Souls
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#E2E8F0] leading-relaxed">
                  {currentGuildStep.lessonSummary}
                </p>

                <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3.5 space-y-2">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C]">
                    Key {classTree.title} Build Principles
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#CBD5E1] list-disc pl-4">
                    {currentGuildStep.buildRules.map((rule) => (
                      <li key={rule} className="leading-relaxed">
                        {rule}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Live Practical Verification */}
                <div className="rounded-xl bg-[#0F0C0D] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#34D399]">
                      Guild Practical Goal ({currentGuildStatus.current}/{currentGuildStatus.target})
                    </p>
                    <p className="text-xs font-semibold text-[#F3F4F6]">
                      {currentGuildStep.objectiveText}
                    </p>
                  </div>

                  {isCurrentGuildDone ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 shrink-0">
                      <PixelCheckSealIcon className="w-4 h-4" /> Mastered
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!currentGuildStatus.ready}
                      onClick={() => onCompleteGuildBuildStep(currentGuildStep.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        currentGuildStatus.ready
                          ? 'rpg-btn-sage text-emerald-100'
                          : 'bg-[#1A1618] border border-white/10 text-[#6B7280] cursor-not-allowed'
                      }`}
                    >
                      {currentGuildStatus.ready
                        ? 'Complete Chapter & Claim'
                        : 'Meet Goal Above to Complete'}
                    </button>
                  )}
                </div>

                {/* Step Navigation */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={guildState.stepIndex <= 0}
                    onClick={() => onSelectGuildStepIndex(Math.max(0, guildState.stepIndex - 1))}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#121012] border border-white/10 text-xs font-semibold text-[#CBD5E1] hover:text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Chapter</span>
                  </button>

                  <p className="text-[11px] font-mono text-[#9AA4B2] text-center hidden sm:block">
                    Switching classes starts that class at Step 1; returning restores Step {guildState.stepIndex + 1}.
                  </p>

                  <button
                    type="button"
                    disabled={guildState.stepIndex >= guildSteps.length - 1}
                    onClick={() =>
                      onSelectGuildStepIndex(Math.min(guildSteps.length - 1, guildState.stepIndex + 1))
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#121012] border border-white/10 text-xs font-semibold text-[#CBD5E1] hover:text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next Chapter</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
