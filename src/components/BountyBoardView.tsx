import { useEffect, useState } from 'react';
import { BookOpen, RefreshCw } from '@/src/components/LucideIcons';
import {
  ACHIEVEMENTS_CATALOG,
  TIERED_ACHIEVEMENT_TRACKS,
  getTieredMilestoneReward,
  getTieredMilestoneTarget,
  getTieredUnlockId,
  isAchievementComplete,
  toRomanNumeral,
} from '../data/achievementData';
import { WEATHER_CATALOG } from '../data/combatData';
import { BIOMES } from '../data/worldData';
import {
  WORLD_EVENT_CURRENCY_NAME,
  WORLD_EVENTS,
} from '../data/worldEventData';
import { HeroBuildState, RoamingEntity } from '../types/game';
import {
  buildBountyCardData,
  buildMythicAvatarAchCardData,
  buildTieredTrackCardData,
  buildWorldEventCardData,
} from '../utils/hubCardBuilders';
import { SpriteKey } from '../utils/pixelSprites';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelBossSkullIcon,
  PixelCheckSealIcon,
  PixelCompassMapIcon,
  PixelLockPadlockIcon,
  PixelPaletteBrushIcon,
  PixelScrollQuillIcon,
  PixelSoulFlameIcon,
  PixelTrophyIcon,
} from './PixelUiIcons';

import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

export type AchievementsSubTab = 'passive' | 'avatars' | 'bounties' | 'events';

interface BountyBoardViewProps {
  hero: HeroBuildState;
  entities?: RoamingEntity[];
  defaultSubTab?: AchievementsSubTab;
  focusKey?: number;
  onClaimBounty: (bountyId: string) => void;
  onRefreshBounties: () => void;
  onPurchaseWorldEventReward?: (offerId: string) => void;
  onOpenAppearance?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

interface BountyCardModalState {
  card: EncyclopaediaCardData;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function BountyBoardView({
  hero,
  entities = [],
  defaultSubTab,
  focusKey,
  onClaimBounty,
  onRefreshBounties,
  onOpenAppearance,
  onOpenEncyclopaedia,
}: BountyBoardViewProps) {
  const [subTab, setSubTab] = useState<AchievementsSubTab>(defaultSubTab ?? 'passive');
  const [inspectedModal, setInspectedModal] = useState<BountyCardModalState | null>(null);

  useEffect(() => {
    if (defaultSubTab) {
      setSubTab(defaultSubTab);
    }
  }, [defaultSubTab, focusKey]);

  const activeWorldEvents = entities.filter((e) => !e.defeated && e.isWorldEvent);
  const activeEventById = new Map(
    activeWorldEvents.map((e) => [e.worldEventId ?? e.id, e])
  );

  const bounties = hero.bounties ?? [];
  const completedBountyCount = bounties.filter((b) => b.completed).length;
  const unlockedSet = new Set(hero.unlockedAchievementIds ?? []);

  const totalTierMilestones = TIERED_ACHIEVEMENT_TRACKS.reduce(
    (sum, t) => sum + t.maxTier,
    0
  );
  const completedTierMilestones = TIERED_ACHIEVEMENT_TRACKS.reduce((sum, track) => {
    const val = track.getValue(hero);
    let count = 0;
    for (let t = 1; t <= track.maxTier; t++) {
      if (unlockedSet.has(getTieredUnlockId(track.id, t)) || val >= getTieredMilestoneTarget(track.baseMilestone, t)) {
        count++;
      }
    }
    return sum + count;
  }, 0);

  const unlockedAvatarsCount = ACHIEVEMENTS_CATALOG.filter(
    (a) => unlockedSet.has(a.id) || isAchievementComplete(a, hero)
  ).length;

  return (
    <div className="space-y-4">
      {/* Sub-Menu Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('passive')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'passive'
                ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelTrophyIcon className="w-4 h-4" />
            <span>
              Milestones ({completedTierMilestones}/{totalTierMilestones})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('avatars')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'avatars'
                ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelPaletteBrushIcon className="w-3.5 h-3.5" />
            <span>
              Mythic Avatars ({unlockedAvatarsCount}/{ACHIEVEMENTS_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('bounties')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'bounties'
                ? 'bg-[#C084FC] border-[#C084FC] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelBossSkullIcon className="w-3.5 h-3.5" />
            <span>
              Bounties ({completedBountyCount}/{bounties.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('events')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'events'
                ? 'bg-rose-500 border-rose-400 text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelCompassMapIcon className="w-3.5 h-3.5" />
            <span>
              World Events ({activeWorldEvents.length} Live)
            </span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: MILESTONE TRACKS */}
      {subTab === 'passive' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {TIERED_ACHIEVEMENT_TRACKS.map((track) => {
            const currentVal = track.getValue(hero);
            let completedTiers = 0;
            for (let t = 1; t <= track.maxTier; t++) {
              if (
                unlockedSet.has(getTieredUnlockId(track.id, t)) ||
                currentVal >= getTieredMilestoneTarget(track.baseMilestone, t)
              ) {
                completedTiers = t;
              }
            }
            const nextTier = Math.min(track.maxTier, completedTiers + 1);
            const allDone = completedTiers >= track.maxTier;
            const nextTarget = getTieredMilestoneTarget(track.baseMilestone, nextTier);
            const nextReward = getTieredMilestoneReward(track.baseRewardSouls, nextTier);
            const pct = allDone
              ? 100
              : Math.min(100, Math.round((currentVal / Math.max(1, nextTarget)) * 100));

            return (
              <div
                key={track.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  setInspectedModal({
                    card: buildTieredTrackCardData(track, hero, unlockedSet),
                  })
                }
                onKeyDown={(e) => {
                  if (e.repeat) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedModal({
                      card: buildTieredTrackCardData(track, hero, unlockedSet),
                    });
                  }
                }}
                className={`rounded-xl border p-3.5 space-y-2.5 cursor-pointer transition-colors ${
                  allDone
                    ? 'bg-[#14201C] border-emerald-500/45 hover:border-emerald-400'
                    : 'bg-[#141822] border-white/10 hover:border-[#D4A24C]/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono text-[#D4A24C]">
                      Tier {completedTiers}/{track.maxTier} · {track.statLabel}
                    </p>
                    <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                      {track.title} {toRomanNumeral(nextTier)}
                    </h4>
                  </div>

                  <span className="text-xs font-mono font-bold text-[#E9D5FF] tabular-nums inline-flex items-center gap-1 shrink-0">
                    <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                    +{nextReward.toLocaleString()}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-[#9AA4B2]">{allDone ? 'Completed' : 'Next Tier'}</span>
                    <span className="text-[#F3F4F6] font-semibold">
                      {currentVal.toLocaleString()} / {nextTarget.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-[#0B0E14] rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        allDone ? 'bg-emerald-500' : 'bg-[#D4A24C]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 2: MYTHIC ACHIEVEMENT AVATARS */}
      {subTab === 'avatars' && (
        <div className="space-y-3">
          {onOpenAppearance && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenAppearance}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1C2332] hover:bg-[#252E42] border border-white/10 text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <PixelPaletteBrushIcon className="w-3.5 h-3.5" />
                <span>Appearance Wardrobe</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ACHIEVEMENTS_CATALOG.map((ach) => {
              const isClaimed = unlockedSet.has(ach.id);
              const isReady = isAchievementComplete(ach, hero);
              const isUnlocked = isClaimed || isReady;

              const openAvatarCard = () =>
                setInspectedModal({
                  card: buildMythicAvatarAchCardData(ach, hero, isClaimed, isReady),
                  primaryActionLabel: isUnlocked && onOpenAppearance ? 'Equip in Wardrobe' : undefined,
                  onPrimaryAction:
                    isUnlocked && onOpenAppearance
                      ? () => {
                          setInspectedModal(null);
                          onOpenAppearance();
                        }
                      : undefined,
                });

              return (
                <div
                  key={ach.id}
                  role="button"
                  tabIndex={0}
                  onClick={openAvatarCard}
                  onKeyDown={(e) => {
                    if (e.repeat) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openAvatarCard();
                    }
                  }}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                    isUnlocked
                      ? 'bg-[#181526] border-[#C084FC]/60 hover:border-[#E9D5FF]'
                      : 'bg-[#141822] border-white/10 hover:border-[#D4A24C]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                      <PixelSprite
                        sprite={ach.spriteId as SpriteKey}
                        size={40}
                        className={isUnlocked ? '' : 'grayscale opacity-60'}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono text-[#D4A24C] truncate">
                        {ach.difficultyLabel}
                      </p>
                      <h4 className="text-xs sm:text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                        {ach.spriteName}
                      </h4>
                      <p className="text-[11px] text-[#9AA4B2] truncate">{ach.title}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="text-xs font-mono font-bold text-[#C084FC] tabular-nums inline-flex items-center justify-end gap-1">
                      <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                      +{ach.rewardSouls}
                    </span>
                    <span
                      className={`text-[10px] font-mono flex items-center justify-end gap-1 ${
                        isUnlocked ? 'text-emerald-400 font-semibold' : 'text-[#8892A0]'
                      }`}
                    >
                      {isUnlocked ? (
                        <>
                          <PixelCheckSealIcon className="w-3 h-3" /> Unlocked
                        </>
                      ) : (
                        <>
                          <PixelLockPadlockIcon className="w-3 h-3" /> Locked
                        </>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: UNDERWORLD REAPER BOUNTIES */}
      {subTab === 'bounties' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#141822] border border-white/10 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-xs text-[#9AA4B2]">
                Regional slayer contracts for bonus Souls.
              </p>
              {onOpenEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'stronghold_realms',
                      articleId: 'bounties_exploration_guide',
                    })
                  }
                  title="Open Bounties & World Events Guide in Encyclopaedia"
                  aria-label="Open Bounties & World Events Guide in Encyclopaedia"
                  className="w-6 h-6 rounded-md bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onRefreshBounties}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1C2230] hover:bg-[#252E42] border border-white/10 text-[#F3F4F6] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4A24C]" />
              <span>New Contracts</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bounties.map((bounty) => {
              const biomeDef = BIOMES[bounty.biome];
              const progressPct = Math.min(
                100,
                Math.round((bounty.currentCount / bounty.targetCount) * 100)
              );
              const isReadyToClaim = !bounty.completed && bounty.currentCount >= bounty.targetCount;

              const openBountyCard = () =>
                setInspectedModal({
                  card: buildBountyCardData(bounty),
                  primaryActionLabel: isReadyToClaim ? 'Claim Reward' : undefined,
                  onPrimaryAction: isReadyToClaim
                    ? () => {
                        onClaimBounty(bounty.id);
                        setInspectedModal(null);
                      }
                    : undefined,
                });

              return (
                <div
                  key={bounty.id}
                  role="button"
                  tabIndex={0}
                  onClick={openBountyCard}
                  onKeyDown={(e) => {
                    if (e.repeat) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openBountyCard();
                    }
                  }}
                  className={`rounded-xl border p-3.5 space-y-3 cursor-pointer transition-all ${
                    bounty.completed
                      ? 'bg-[#0D1017]/60 border-emerald-500/30 opacity-75'
                      : isReadyToClaim
                      ? 'bg-[#181525] border-[#C084FC]/60 shadow-lg hover:border-[#E9D5FF]'
                      : 'bg-[#141822] border-white/10 hover:border-[#D4A24C]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <PixelScrollQuillIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#C084FC]">
                          {biomeDef?.countryLabel ?? bounty.biome}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words mt-0.5">
                        {bounty.title}
                      </h4>
                    </div>

                    <span className="text-xs font-mono text-[#E9D5FF] font-semibold tabular-nums shrink-0 inline-flex items-center gap-1">
                      <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                      +{bounty.rewardSouls}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-[#9AA4B2]">
                        {Math.min(bounty.currentCount, bounty.targetCount)} / {bounty.targetCount} Slain
                      </span>
                      {bounty.completed ? (
                        <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                          <PixelCheckSealIcon className="w-3 h-3" /> Claimed
                        </span>
                      ) : isReadyToClaim ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClaimBounty(bounty.id);
                          }}
                          className="min-h-[28px] px-3 py-0.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#0D1017] font-bold text-xs whitespace-nowrap cursor-pointer transition-colors"
                        >
                          Claim Reward
                        </button>
                      ) : (
                        <span className="text-[#6B7280]">In Progress</span>
                      )}
                    </div>
                    <div className="h-2 bg-[#0B0E14] rounded-full overflow-hidden border border-white/10">
                      <div
                        className={`h-full transition-all duration-300 ${
                          bounty.completed || bounty.currentCount >= bounty.targetCount
                            ? 'bg-emerald-500'
                            : 'bg-[#C084FC]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: WORLD EVENTS & LINK TO EVENT SHOP */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div className="bg-[#181118] border border-rose-500/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-sm font-bold text-[#F6E2B3] flex items-center gap-2">
                  <PixelCompassMapIcon className="w-4 h-4 shrink-0" />
                  <span>Celestial World Events · {activeWorldEvents.length} Live</span>
                </h4>
                <p className="text-xs text-[#CBD5E1]">
                  Weather bosses drop {WORLD_EVENT_CURRENCY_NAME}.
                </p>
              </div>
              {onOpenEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'stronghold_realms',
                      articleId: 'bounties_exploration_guide',
                    })
                  }
                  title="Open Bounties & World Events Guide in Encyclopaedia"
                  aria-label="Open Bounties & World Events Guide in Encyclopaedia"
                  className="w-7 h-7 rounded-md bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#221420] border border-rose-500/40 text-rose-100 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <PixelAetherMarkIcon className="w-4 h-4 shrink-0" />
              <span>Redeem at Aether Reliquary · Wing of Famine</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {WORLD_EVENTS.map((ev) => {
              const liveEntity = activeEventById.get(ev.id);
              const weatherDef = WEATHER_CATALOG[ev.requiredWeatherId];
              const biomeDef = BIOMES[ev.biome];

              return (
                <div
                  key={ev.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setInspectedModal({
                      card: buildWorldEventCardData(ev, liveEntity),
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.repeat) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedModal({
                        card: buildWorldEventCardData(ev, liveEntity),
                      });
                    }
                  }}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    liveEntity
                      ? 'bg-[#211018] border-rose-400/70 hover:border-rose-300 shadow-lg'
                      : 'bg-[#141822] border-white/10 hover:border-[#D4A24C]/60 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                      <PixelSprite sprite={ev.sprite} size={36} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] truncate">
                        {biomeDef?.countryLabel ?? ev.biome} · {weatherDef?.name ?? ev.requiredWeatherId}
                      </p>
                      <h5 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                        {ev.title}
                      </h5>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs font-mono font-bold tabular-nums block ${
                        liveEntity ? 'text-rose-300' : 'text-[#8892A0]'
                      }`}
                    >
                      +{ev.currencyReward} Marks
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold ${
                        liveEntity ? 'text-emerald-400' : 'text-[#64748B]'
                      }`}
                    >
                      {liveEntity ? 'LIVE NOW' : 'Awaiting'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {inspectedModal && (
        <EncyclopaediaCardModal
          card={inspectedModal.card}
          primaryActionLabel={inspectedModal.primaryActionLabel}
          onPrimaryAction={inspectedModal.onPrimaryAction}
          onClose={() => setInspectedModal(null)}
        />
      )}
    </div>
  );
}
