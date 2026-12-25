import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Crown,
  Hammer,
  MapPin,
  MessageSquare,
  Pin,
  PinOff,
  X,
} from '@/src/components/LucideIcons';
import {
  CAMPAIGN_QUESTS,
  STARTING_FORGE_MASTER_QUEST_ID,
  VAN_HELSING_BLOOD_MAGE_QUEST,
  VAN_HELSING_POS_LABEL,
  VAN_HELSING_QUEST_REQUIREMENT,
  ZONE_QUEST_NPCS,
  getActiveCampaignQuest,
  getCampaignQuestProgress,
  getHorsemanTrackingInfo,
  getZoneQuestState,
  isZoneQuestReadyToTurnIn,
  isZoneStageRetroactivelySatisfied,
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

type QuestLogFilterTab = 'all' | 'story' | 'regional';

interface QuestLogPopoverProps {
  hero: HeroBuildState;
  focusedQuestId: string | null;
  onClose: () => void;
  onCompleteOnboarding?: () => void;
  onOpenTaweretMechanics?: () => void;
  onOpenZoneQuest?: (questId: string) => void;
  onOpenBuildGuide?: (tab: 'forge_helper' | 'guild_master') => void;
  onOpenHorsemanConversation?: () => void;
  onOpenVanHelsingConversation?: () => void;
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
  onOpenHorsemanConversation,
  onOpenVanHelsingConversation,
  onToggleTrackQuest,
}: QuestLogPopoverProps) {
  const activeQuest = getActiveCampaignQuest(hero);
  const [filterTab, setFilterTab] = useState<QuestLogFilterTab>('all');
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

  // Keep Starting Forge Master Quest & Tutorial Quest at the top, followed by campaign milestones + Van Helsing hunt
  const orderedQuests = useMemo(
    () => [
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
    ],
    []
  );

  const startedZoneQuests = useMemo(
    () =>
      ZONE_QUEST_NPCS.filter((q) => {
        const st = getZoneQuestState(hero, q.id);
        return st.accepted || st.completed;
      }),
    [hero]
  );

  const completedCount = orderedQuests.filter((q) => q.isComplete(hero)).length;
  const completedZoneCount = ZONE_QUEST_NPCS.filter(
    (q) => getZoneQuestState(hero, q.id).completed
  ).length;
  const horsemanTrack = getHorsemanTrackingInfo(hero);
  const onboardingClaimed = hero.unlockedShrineIds?.includes('taweret-onboarding') ?? false;
  const vhQuest = hero.vanHelsingQuest;
  const vhKills = Math.min(VAN_HELSING_QUEST_REQUIREMENT, vhQuest?.vampiresSlain ?? 0);

  return (
    <section
      aria-label="Campaign Quest Log"
      className="pointer-events-auto w-[min(340px,calc(100vw-20px))] max-h-[min(64dvh,calc(100dvh-210px),480px)] rpg-frame-stone rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#141A29] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-teal-950/90 border border-teal-400/40 flex items-center justify-center shrink-0">
            <PixelScrollQuillIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-display font-bold text-[#F6E2B3] leading-tight">
              Quest Log &amp; Hunts
            </h3>
            <p className="text-[10px] font-mono text-teal-300/90 leading-snug break-words tabular-nums mt-0.5">
              {completedCount}/{orderedQuests.length} Story · {completedZoneCount}/{ZONE_QUEST_NPCS.length} Regional
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Quest Log"
          className="p-1 rounded-md rpg-btn-stone text-[#9AA4B2] hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="px-2.5 py-1.5 bg-[#0F1420] border-b border-white/10 grid grid-cols-3 gap-1 shrink-0 text-[10.5px] font-mono font-bold">
        <button
          type="button"
          onClick={() => setFilterTab('all')}
          className={`py-1 px-1.5 rounded-md border transition-colors cursor-pointer tabular-nums ${
            filterTab === 'all'
              ? 'bg-[#D4A24C]/20 border-[#D4A24C]/70 text-[#F6E2B3]'
              : 'bg-[#141926] border-white/8 text-[#94A3B8] hover:text-white'
          }`}
        >
          All ({orderedQuests.length + startedZoneQuests.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('story')}
          className={`py-1 px-1.5 rounded-md border transition-colors cursor-pointer tabular-nums ${
            filterTab === 'story'
              ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
              : 'bg-[#141926] border-white/8 text-[#94A3B8] hover:text-white'
          }`}
        >
          Story ({completedCount}/{orderedQuests.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('regional')}
          className={`py-1 px-1.5 rounded-md border transition-colors cursor-pointer tabular-nums ${
            filterTab === 'regional'
              ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
              : 'bg-[#141926] border-white/8 text-[#94A3B8] hover:text-white'
          }`}
        >
          Regional ({startedZoneQuests.length})
        </button>
      </div>

      {onOpenBuildGuide && (
        <div className="px-2.5 py-1.5 bg-[#111520] border-b border-white/10 grid grid-cols-2 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuildGuide('forge_helper');
            }}
            className="py-1 px-2 rounded-lg bg-[#221A10] hover:bg-[#312515] border border-[#D4A24C]/45 text-[10px] font-semibold text-[#F6E2B3] cursor-pointer truncate"
          >
            Forge Tier Guide
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuildGuide('guild_master');
            }}
            className="py-1 px-2 rounded-lg bg-[#111E2D] hover:bg-[#192D42] border border-[#38BDF8]/45 text-[10px] font-semibold text-[#BAE6FD] cursor-pointer truncate"
          >
            Guild Build Crafting
          </button>
        </div>
      )}

      {/* Scrollable Quest List */}
      <div className="p-2.5 overflow-y-auto space-y-2 flex-1 min-h-0">
        {(filterTab === 'all' || filterTab === 'story') &&
          orderedQuests.map((quest) => {
            const isForgeIntro = quest.id === STARTING_FORGE_MASTER_QUEST_ID;
            const isTutorial = quest.id === 'quest_t0_onboarding';
            const isVanHelsing = quest.questGiver === 'van_helsing';
            const isDone = quest.isComplete(hero);
            const isActive =
              quest.id === activeQuest.id ||
              (isVanHelsing && !isDone);
            const isExpanded = expandedId === quest.id;
            const isPinned = hero.trackedQuestId === quest.id;
            const prog = getCampaignQuestProgress(quest, hero);
            const progPct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

            const npcSprite = isForgeIntro
              ? 'warrior_t4_centurion'
              : isTutorial
                ? 'taweret_hippo_goddess'
                : isVanHelsing
                  ? 'npc_van_helsing'
                  : 'death_fourth_horseman';

            const CategoryIcon = isForgeIntro
              ? Hammer
              : isTutorial
                ? Compass
                : isVanHelsing
                  ? Crosshair
                  : Crown;

            const categoryTag = isForgeIntro
              ? 'Start'
              : isTutorial
                ? 'Tutorial'
                : isVanHelsing
                  ? 'Side Hunt'
                  : `Tier ${quest.tierRequirement}`;

            const categoryColor = isForgeIntro
              ? 'text-amber-300'
              : isTutorial
                ? 'text-teal-300'
                : isVanHelsing
                  ? 'text-rose-300'
                  : 'text-[#F6E2B3]';

            const npcName = isForgeIntro
              ? 'Forge Master · Londinium Safe Town'
              : isTutorial
                ? 'Taweret · Londinium Safe Town'
                : isVanHelsing
                  ? `Van Helsing · ${VAN_HELSING_POS_LABEL}`
                  : isPinned
                    ? `4th Horseman · Town Envoys (${horsemanTrack.townName})`
                    : '4th Horseman · Town Envoys';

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
                      ? 'bg-[#0B0E14]/80 border-emerald-500/25 opacity-80'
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
                  <div className="flex items-center gap-2 min-w-0 flex-1">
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
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-mono">
                        <span className={`inline-flex items-center gap-1 font-bold uppercase ${categoryColor}`}>
                          <CategoryIcon className="w-3 h-3 shrink-0" />
                          <span>{categoryTag}</span>
                          {isActive && !isDone && (
                            <>
                              <span className="text-white/30">·</span>
                              <span className="text-amber-300">Active</span>
                            </>
                          )}
                          {isPinned && !isDone && (
                            <>
                              <span className="text-white/30">·</span>
                              <span className="text-amber-200">Pinned</span>
                            </>
                          )}
                        </span>
                        {isDone ? (
                          <span className="inline-flex items-center gap-0.5 font-bold uppercase text-emerald-400 shrink-0">
                            <PixelCheckSealIcon className="w-3 h-3" /> Done
                          </span>
                        ) : (
                          <span className="text-[#CBD5E1] font-bold tabular-nums shrink-0">
                            {prog.current} / {prog.target}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#F3F4F6] leading-snug break-words mt-0.5">
                        {quest.title}
                      </p>
                      {!isDone && prog.target > 1 && (
                        <div className="mt-1 w-full h-1 bg-black/50 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isVanHelsing ? 'bg-red-400' : isTutorial ? 'bg-teal-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${progPct}%` }}
                          />
                        </div>
                      )}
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
                  <div className="px-3 pb-3 pt-1.5 border-t border-white/8 space-y-2 text-[11px]">
                    <p className="text-[10px] font-mono text-[#9AA4B2]">
                      Giver:{' '}
                      <span className={categoryColor}>{npcName}</span>
                    </p>
                    <p className="text-[#C8D0DC] leading-snug">{quest.description}</p>

                    <div className="bg-[#090C12] border border-white/10 rounded-lg p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="uppercase text-[#D4A24C] inline-flex items-center gap-1 font-bold">
                          <PixelCompassMapIcon className="w-3 h-3" /> Target
                        </span>
                        <span className="tabular-nums text-[#E2E8F0] font-bold">
                          {isDone ? `${prog.target} / ${prog.target}` : `${prog.current} / ${prog.target}`}
                        </span>
                      </div>
                      <p className="font-semibold text-[#F3F4F6] text-[11px] leading-snug">
                        {quest.objective}
                      </p>
                      {!isDone && prog.target > 1 && (
                        <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isVanHelsing ? 'bg-red-400' : isTutorial ? 'bg-teal-400' : 'bg-[#D4A24C]'
                            }`}
                            style={{ width: `${progPct}%` }}
                          />
                        </div>
                      )}
                      {isVanHelsing && !isDone && !vhQuest?.accepted && (
                        <p className="text-[10px] font-mono text-rose-300 tabular-nums">
                          {vhKills}/{VAN_HELSING_QUEST_REQUIREMENT} slain · Meet Van Helsing in Vladivostok
                        </p>
                      )}
                      <p className="text-[10px] font-mono text-teal-300 tabular-nums">
                        Reward: {quest.rewardText}
                      </p>
                    </div>

                    {onToggleTrackQuest && !isDone && (
                      <button
                        type="button"
                        onClick={() => onToggleTrackQuest(quest.id)}
                        className={`w-full py-1.5 px-2.5 rounded-lg border text-[10.5px] font-mono font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isPinned
                            ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                            : 'bg-[#161C2A] hover:bg-[#1E2638] border-white/15 text-[#CBD5E1]'
                        }`}
                      >
                        {isPinned ? (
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
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#091017] font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <PixelSoulFlameIcon className="w-3.5 h-3.5" /> Accept (+150 Souls)
                          </button>
                        )}
                        {onOpenTaweretMechanics && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenTaweretMechanics();
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#182234] hover:bg-[#22304A] border border-teal-500/40 text-teal-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <PixelBookTomeIcon className="w-3.5 h-3.5" /> Speak with Taweret
                          </button>
                        )}
                      </div>
                    )}

                    {isForgeIntro && onOpenBuildGuide && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenBuildGuide('forge_helper');
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#221A10] hover:bg-[#312515] border border-[#D4A24C]/45 text-[#F6E2B3] font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Speak with Forge Master</span>
                      </button>
                    )}

                    {isVanHelsing && onOpenVanHelsingConversation && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenVanHelsingConversation();
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#241016] hover:bg-[#341620] border border-red-400/50 text-red-200 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Speak with Van Helsing</span>
                      </button>
                    )}

                    {!isForgeIntro && !isTutorial && !isVanHelsing && onOpenHorsemanConversation && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenHorsemanConversation();
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#112025] hover:bg-[#183037] border border-teal-400/50 text-teal-200 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Converse with Death</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

        {/* Regional 5-Stage Zone NPC Quests */}
        {(filterTab === 'all' || filterTab === 'regional') && (
          <div className={`${filterTab === 'all' ? 'pt-2 border-t border-white/10' : ''} space-y-1.5`}>
            <div className="flex items-center justify-between px-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#FBBF24] font-bold inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>Regional 5-Stage Quests</span>
              </p>
              <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                {completedZoneCount}/{ZONE_QUEST_NPCS.length} Done
              </span>
            </div>

            {startedZoneQuests.length === 0 ? (
              <p className="text-[11px] text-[#9AA4B2] px-1 leading-snug">
                Talk to any <span className="text-amber-300 font-semibold">!</span> Regional NPC on the map to begin a 5-stage contract.
              </p>
            ) : (
              startedZoneQuests.map((zq) => {
                const st = getZoneQuestState(hero, zq.id);
                const curStage = zq.stages[Math.min(4, Math.max(0, st.stage - 1))];
                const retroDone =
                  !st.completed && isZoneStageRetroactivelySatisfied(hero, curStage);
                const curProg = st.completed || retroDone
                  ? curStage.targetCount
                  : Math.min(curStage.targetCount, st.progress);
                const progPct = Math.min(
                  100,
                  Math.round((curProg / Math.max(1, curStage.targetCount)) * 100)
                );
                const readyToClaim = isZoneQuestReadyToTurnIn(hero, zq.id);
                const isPinned = hero.trackedQuestId === zq.id;
                const biomeDef = BIOMES[zq.biome];
                const biomeColor = biomeDef.accentHex;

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
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-bold text-[#F5F1ED] leading-snug truncate">
                            {zq.npcName}
                          </p>
                          <span
                            className={`text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                              st.completed || readyToClaim ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {st.completed ? '5 / 5' : `${curProg} / ${curStage.targetCount}`}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-[#94A3B8] truncate">
                          {biomeDef.countryLabel} · Stage {st.stage}/5
                          {readyToClaim ? ' · Ready to Turn In' : ''}
                        </p>
                        <p className="text-[10.5px] text-[#CBD5E1] leading-snug break-words mt-0.5">
                          {st.completed ? 'All 5 Stages Complete' : curStage.objectiveText}
                        </p>
                        {!st.completed && (
                          <div className="mt-1 w-full h-1 bg-black/50 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                readyToClaim ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                              style={{ width: `${progPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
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
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
