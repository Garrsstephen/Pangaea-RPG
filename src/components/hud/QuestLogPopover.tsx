import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pin,
  PinOff,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_QUESTS,
  STARTING_FORGE_MASTER_QUEST_ID,
  TIER_HORSEMAN_LOCATIONS,
  VAN_HELSING_BLOOD_MAGE_QUEST,
  VAN_HELSING_POS_LABEL,
  VAN_HELSING_QUEST_REQUIREMENT,
  ZONE_QUEST_NPCS,
  getActiveCampaignQuest,
  getZoneQuestState,
  isZoneQuestReadyToTurnIn,
} from '../../data/questData';
import { BIOMES } from '../../data/worldData';
import { HeroBuildState } from '../../types/game';
import { PixelSprite } from '../PixelSprite';
import {
  PixelBookTomeIcon,
  PixelCheckSealIcon,
  PixelCompassMapIcon,
  PixelScrollQuillIcon,
  PixelSoulFlameIcon,
} from '../PixelUiIcons';

interface QuestLogPopoverProps {
  hero: HeroBuildState;
  focusedQuestId: string | null;
  onClose: () => void;
  onCompleteOnboarding?: () => void;
  onOpenTaweretMechanics?: () => void;
  onOpenZoneQuest?: (questId: string) => void;
  onOpenBuildGuide?: (tab: 'forge_helper' | 'guild_master') => void;
  onToggleTrackQuest?: (questId: string) => void;
}

export function QuestLogPopover({
  hero,
  focusedQuestId,
  onClose,
  onCompleteOnboarding,
  onOpenTaweretMechanics,
  onOpenZoneQuest,
  onOpenBuildGuide,
  onToggleTrackQuest,
}: QuestLogPopoverProps) {
  const activeQuest = getActiveCampaignQuest(hero);
  const [expandedId, setExpandedId] = useState<string>(focusedQuestId ?? activeQuest.id);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const targetId = focusedQuestId ?? activeQuest.id;
    setExpandedId(targetId);
    const el = itemRefs.current[targetId];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [focusedQuestId, activeQuest.id]);

  // Keep Starting Forge Master Quest & Tutorial Quest at the top, followed by campaign milestones + Van Helsing T7 quest
  const orderedQuests = [
    ...CAMPAIGN_QUESTS.filter((q) => q.id === STARTING_FORGE_MASTER_QUEST_ID),
    ...CAMPAIGN_QUESTS.filter((q) => q.id === 'quest_t0_onboarding'),
    ...CAMPAIGN_QUESTS.filter(
      (q) =>
        q.id !== STARTING_FORGE_MASTER_QUEST_ID &&
        q.id !== 'quest_t0_onboarding' &&
        q.tierRequirement < 7
    ),
    VAN_HELSING_BLOOD_MAGE_QUEST,
    ...CAMPAIGN_QUESTS.filter((q) => q.tierRequirement >= 7),
  ];

  const completedCount = orderedQuests.filter((q) => q.isComplete(hero)).length;
  const horsemanLoc = TIER_HORSEMAN_LOCATIONS[hero.tier] ?? TIER_HORSEMAN_LOCATIONS[1];
  const onboardingClaimed = hero.unlockedShrineIds?.includes('taweret-onboarding') ?? false;
  const vhQuest = hero.vanHelsingQuest;
  const vhKills = Math.min(VAN_HELSING_QUEST_REQUIREMENT, vhQuest?.vampiresSlain ?? 0);

  return (
    <section
      aria-label="Campaign Quest Log"
      className="pointer-events-auto w-[min(324px,calc(100vw-20px))] max-h-[min(60dvh,calc(100dvh-225px),440px)] rpg-frame-stone rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#141A29] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-teal-950/90 border border-teal-400/40 flex items-center justify-center shrink-0">
            <PixelScrollQuillIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-display font-bold text-[#F6E2B3] leading-tight">
              Quest Log &amp; Campaign
            </h3>
            <p className="text-[10px] font-mono text-teal-300/90 leading-snug break-words tabular-nums mt-0.5">
              {completedCount}/{orderedQuests.length} Completed · Death @ {horsemanLoc.regionName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Quest Log"
          className="p-1 rounded-md rpg-btn-stone text-[#9AA4B2] hover:text-white transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {onOpenBuildGuide && (
        <div className="px-2.5 py-2 bg-[#111520] border-b border-white/10 grid grid-cols-2 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuildGuide('forge_helper');
            }}
            className="py-1.5 px-2 rounded-lg bg-[#221A10] hover:bg-[#312515] border border-[#D4A24C]/45 text-[10.5px] font-semibold text-[#F6E2B3] cursor-pointer truncate"
          >
            Forge Tier Guide
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuildGuide('guild_master');
            }}
            className="py-1.5 px-2 rounded-lg bg-[#111E2D] hover:bg-[#192D42] border border-[#38BDF8]/45 text-[10.5px] font-semibold text-[#BAE6FD] cursor-pointer truncate"
          >
            Guild Build Crafting
          </button>
        </div>
      )}

      {/* Scrollable Quest List (Starting & Tutorial Quests at top) */}
      <div className="p-2.5 overflow-y-auto space-y-2 flex-1 min-h-0">
        {orderedQuests.map((quest) => {
          const isForgeIntro = quest.id === STARTING_FORGE_MASTER_QUEST_ID;
          const isTutorial = quest.id === 'quest_t0_onboarding';
          const isVanHelsing = quest.questGiver === 'van_helsing';
          const isDone = quest.isComplete(hero);
          const isActive =
            quest.id === activeQuest.id ||
            (isVanHelsing && hero.tier >= 7 && !isDone);
          const isExpanded = expandedId === quest.id;
          const npcSprite = isForgeIntro
            ? 'warrior_t4_centurion'
            : isTutorial
              ? 'taweret_hippo_goddess'
              : isVanHelsing
                ? 'npc_van_helsing'
                : 'death_fourth_horseman';
          const npcName = isForgeIntro
            ? 'Forge Master (Londinium · 9,12)'
            : isTutorial
              ? 'Taweret (Port of Dover · 94,31)'
              : isVanHelsing
                ? `Van Helsing (Carpathia ${VAN_HELSING_POS_LABEL})`
                : `4th Horseman · Tier ${quest.tierRequirement}`;

          return (
            <div
              key={quest.id}
              ref={(el) => {
                itemRefs.current[quest.id] = el;
              }}
              className={`rounded-xl border transition-colors overflow-hidden ${
                isExpanded
                  ? isForgeIntro
                    ? 'bg-[#1D1710] border-[#D4A24C]/70'
                    : isTutorial
                      ? 'bg-[#111A24] border-teal-400/60'
                      : isVanHelsing
                        ? 'bg-[#211015] border-red-400/60'
                        : 'bg-[#171622] border-amber-400/55'
                  : isDone
                  ? 'bg-[#0B0E14]/80 border-emerald-500/25 opacity-85'
                  : isForgeIntro
                    ? 'bg-[#17130E] border-[#D4A24C]/40 hover:border-[#D4A24C]/70'
                    : isVanHelsing
                      ? 'bg-[#191014] border-red-500/30 hover:border-red-400/55'
                      : 'bg-[#121620] border-white/10 hover:border-white/25'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? '' : quest.id)}
                className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                      isForgeIntro
                        ? 'bg-amber-950/75 border-amber-400/50'
                        : isTutorial
                          ? 'bg-teal-950/70 border-teal-500/40'
                          : isVanHelsing
                            ? 'bg-red-950/75 border-red-500/45'
                            : 'bg-amber-950/60 border-amber-500/35'
                    }`}
                  >
                    <PixelSprite sprite={npcSprite} size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isForgeIntro && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-[9px] font-mono font-bold uppercase text-amber-200 shrink-0">
                          Start Quest
                        </span>
                      )}
                      {isTutorial && (
                        <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-400/40 text-[9px] font-mono font-bold uppercase text-teal-300 shrink-0">
                          Tutorial
                        </span>
                      )}
                      {isVanHelsing && (
                        <span className="px-1.5 py-0.5 rounded bg-red-500/20 border border-red-400/45 text-[9px] font-mono font-bold uppercase text-red-300 shrink-0">
                          T7 Blood Mage
                        </span>
                      )}
                      {isActive && !isDone && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-mono font-bold uppercase text-amber-300 shrink-0">
                          Active
                        </span>
                      )}
                      {isDone && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold uppercase text-emerald-400 shrink-0">
                          <PixelCheckSealIcon className="w-3 h-3" /> Done
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#F3F4F6] leading-snug break-words mt-0.5">
                      {quest.title}
                    </p>
                  </div>
                </div>
                <span className="text-[#8892A0] shrink-0">
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-white/8 space-y-2 text-[11px]">
                  <p className="text-[10px] font-mono text-[#9AA4B2]">
                    Quest Giver:{' '}
                    <span
                      className={
                        isTutorial
                          ? 'text-teal-300'
                          : isVanHelsing
                            ? 'text-red-300'
                            : 'text-amber-300'
                      }
                    >
                      {npcName}
                    </span>
                  </p>
                  <p className="text-[#C8D0DC] leading-relaxed">{quest.description}</p>

                  <div className="bg-[#090C12] border border-white/10 rounded-lg p-2 space-y-1">
                    <p className="text-[10px] font-mono uppercase text-[#D4A24C] flex items-center gap-1">
                      <PixelCompassMapIcon className="w-3 h-3" /> Objective
                    </p>
                    <p className="font-semibold text-[#F3F4F6] text-[11px]">{quest.objective}</p>
                    {isVanHelsing && !isDone && (
                      <p className="text-[10px] font-mono text-red-300 tabular-nums">
                        {vhQuest?.accepted
                          ? `Progress: ${vhKills}/${VAN_HELSING_QUEST_REQUIREMENT} Vampires Slain`
                          : 'Speak with Van Helsing in Eastern Europe & Russia to begin.'}
                      </p>
                    )}
                    <p className="text-[10px] font-mono text-teal-300">
                      Reward: {quest.rewardText}
                    </p>
                  </div>

                  {onToggleTrackQuest && !isDone && (
                    <button
                      type="button"
                      onClick={() => onToggleTrackQuest(quest.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg border text-[10.5px] font-mono font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        hero.trackedQuestId === quest.id
                          ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                          : 'bg-[#161C2A] hover:bg-[#1E2638] border-white/15 text-[#CBD5E1]'
                      }`}
                    >
                      {hero.trackedQuestId === quest.id ? (
                        <>
                          <PinOff className="w-3 h-3 shrink-0" />
                          <span>Pinned to Overworld HUD</span>
                        </>
                      ) : (
                        <>
                          <Pin className="w-3 h-3 shrink-0" />
                          <span>Track Quest on HUD</span>
                        </>
                      )}
                    </button>
                  )}

                  {isTutorial && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {!onboardingClaimed && onCompleteOnboarding && (
                        <button
                          type="button"
                          onClick={onCompleteOnboarding}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#091017] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors"
                        >
                          <PixelSoulFlameIcon className="w-3.5 h-3.5" /> Accept Rite (+150 Souls)
                        </button>
                      )}
                      {onOpenTaweretMechanics && (
                        <button
                          type="button"
                          onClick={onOpenTaweretMechanics}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#182234] hover:bg-[#22304A] border border-teal-500/40 text-teal-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors"
                        >
                          <PixelBookTomeIcon className="w-3.5 h-3.5" /> Mechanics Guide
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Regional 5-Stage Zone NPC Quests */}
        {(() => {
          const startedZoneQuests = ZONE_QUEST_NPCS.filter((q) => {
            const st = getZoneQuestState(hero, q.id);
            return st.accepted || st.completed;
          });
          const completedZoneCount = ZONE_QUEST_NPCS.filter((q) => getZoneQuestState(hero, q.id).completed).length;

          return (
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#FBBF24] font-bold">
                  Regional 5-Stage Quests
                </p>
                <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                  {completedZoneCount}/{ZONE_QUEST_NPCS.length} Done
                </span>
              </div>

              {startedZoneQuests.length === 0 ? (
                <p className="text-[11px] text-[#9AA4B2] px-1 leading-snug">
                  Speak with any <span className="text-amber-300 font-semibold">!</span> Regional Quest NPC on the map to begin their 5-stage quest line.
                </p>
              ) : (
                startedZoneQuests.map((zq) => {
                  const st = getZoneQuestState(hero, zq.id);
                  const curStage = zq.stages[Math.min(4, Math.max(0, st.stage - 1))];
                  const readyToClaim = isZoneQuestReadyToTurnIn(hero, zq.id);
                  const isPinned = hero.trackedQuestId === zq.id;
                  const biomeColor = BIOMES[zq.biome].accentHex;
                  return (
                    <div
                      key={zq.id}
                      className={`w-full rounded-xl border px-2.5 py-2 flex items-start justify-between gap-2 transition-colors ${
                        readyToClaim
                          ? 'border-emerald-400/70 bg-[#0E1E19]'
                          : isPinned
                            ? 'border-amber-400/60 bg-[#171622]'
                            : 'border-white/10 bg-[#10141E] hover:border-amber-400/45'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenZoneQuest?.(zq.id)}
                        className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div
                          className="w-7 h-7 rounded-lg bg-[#0B0E14] border flex items-center justify-center shrink-0"
                          style={{ borderColor: `${biomeColor}55` }}
                        >
                          <PixelSprite sprite={zq.sprite} size={22} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold text-[#F5F1ED] leading-snug break-words">
                              {zq.npcName}
                            </p>
                            {readyToClaim && (
                              <span className="text-[9.5px] font-mono font-bold uppercase text-emerald-300">
                                Ready to Turn In
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-[#9AA4B2] leading-snug break-words tabular-nums">
                            {st.completed
                              ? 'All 5 Stages Complete'
                              : `Stage ${st.stage}/5: ${curStage.objectiveText} (${Math.min(curStage.targetCount, st.progress)}/${curStage.targetCount})`}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onToggleTrackQuest && !st.completed && (
                          <button
                            type="button"
                            onClick={() => onToggleTrackQuest(zq.id)}
                            title={isPinned ? 'Unpin from Overworld HUD' : 'Track on Overworld HUD'}
                            aria-label={isPinned ? `Unpin ${zq.npcName}` : `Track ${zq.npcName}`}
                            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                              isPinned
                                ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                                : 'bg-[#141A26] border-white/12 text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {isPinned ? (
                              <PinOff className="w-3.5 h-3.5" />
                            ) : (
                              <Pin className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                        <span
                          className={`text-[9.5px] font-mono font-bold uppercase tabular-nums ${
                            st.completed || readyToClaim ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {st.completed ? 'Done' : readyToClaim ? 'Claim' : `${st.stage}/5`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })()}
      </div>
    </section>
  );
}
