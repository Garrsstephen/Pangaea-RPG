import { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Clock,
  CloudSnow,
  Gift,
  Lock,
  ScrollText,
  Sparkles,
  Swords,
  X,
} from '@/src/components/LucideIcons';
import {
  PLAYER_TITLE_CATALOG,
  SEASONAL_BOSS_COOLDOWN_MS,
  SEASONAL_RAID_COOLDOWN_MS,
  type ResolvedSeasonalEvent,
  type SeasonalEventId,
  evaluateSeasonalQuestStatus,
  formatCooldownMmSs,
  getHeroSeasonalProgress,
  getSafeCooldownRemainingMs,
} from '../data/seasonalEventsData';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import {
  getEquipmentTooltipText,
  getLootTemplate,
} from '../data/lootData';
import type { HeroBuildState } from '../types/game';
import { soundFx } from '../utils/soundFx';
import { dispatchInputFlush } from '../utils/inputFlush';
import { PixelSprite } from './PixelSprite';

interface SeasonalEventHubModalProps {
  isOpen: boolean;
  hero: HeroBuildState;
  resolvedEvents: ResolvedSeasonalEvent[];
  activeEvents: ResolvedSeasonalEvent[];
  devModeActive?: boolean;
  onClose: () => void;
  onClaimQuest: (eventId: SeasonalEventId, questId: string) => void;
  onPurchaseReward: (eventId: SeasonalEventId, rewardId: string) => void;
  onChallengeEncounter: (eventId: SeasonalEventId, kind: 'boss' | 'raid' | 'mini_boss') => void;
  onToggleEquipTitle?: (titleId: string | null) => void;
  onOpenWorldEvents?: () => void;
  onOpenSettings?: () => void;
}

const SOURCE_BADGE: Record<
  ResolvedSeasonalEvent['source'],
  { label: string; cls: string }
> = {
  local_preview: {
    label: 'Preview Override',
    cls: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
  },
  remote_config: {
    label: 'Remote Config',
    cls: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
  },
  calendar: {
    label: 'Calendar',
    cls: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
  },
};

export function SeasonalEventHubModal({
  isOpen,
  hero,
  resolvedEvents,
  activeEvents,
  devModeActive = false,
  onClose,
  onClaimQuest,
  onPurchaseReward,
  onChallengeEncounter,
  onToggleEquipTitle,
  onOpenWorldEvents,
  onOpenSettings,
}: SeasonalEventHubModalProps) {
  const [selectedEventId, setSelectedEventId] = useState<SeasonalEventId>(
    activeEvents[0]?.def.id ?? resolvedEvents[0]?.def.id ?? 'midwinter'
  );
  const [mobileSection, setMobileSection] = useState<'overview' | 'quests' | 'rewards'>('overview');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    dispatchInputFlush();
  }, [isOpen, selectedEventId, mobileSection]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeEvents.length > 0 && !activeEvents.some((e) => e.def.id === selectedEventId)) {
      setSelectedEventId(activeEvents[0].def.id);
    }
  }, [isOpen, activeEvents, selectedEventId]);

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selected =
    resolvedEvents.find((ev) => ev.def.id === selectedEventId) ??
    activeEvents[0] ??
    resolvedEvents[0];

  if (!selected) return null;

  const { def } = selected;
  const isMidwinter = def.id === 'midwinter';
  const progress = getHeroSeasonalProgress(hero, def.id);
  const sourceBadge = SOURCE_BADGE[selected.source];

  const bossCooldownMs = devModeActive
    ? 0
    : getSafeCooldownRemainingMs(progress.lastBossSummonAt, SEASONAL_BOSS_COOLDOWN_MS, nowMs);
  const raidCooldownMs = devModeActive
    ? 0
    : getSafeCooldownRemainingMs(progress.lastRaidSummonAt, SEASONAL_RAID_COOLDOWN_MS, nowMs);

  const ownedWeaponIds = new Set<string>([
    ...(hero.lootInventory ?? []).map((it) => it.templateId),
  ]);
  const ownedPetIds = new Set<string>(hero.ownedPetIds ?? []);
  const ownedTitleIds = new Set<string>(hero.unlockedTitles ?? []);

  const storyQuests = def.quests.filter((q) => !q.isDaily);
  const dailyBounties = def.quests.filter((q) => q.isDaily);

  const renderQuestCard = (q: (typeof def.quests)[number]) => {
    const status = evaluateSeasonalQuestStatus(q, progress);
    return (
      <div
        key={q.id}
        className={`rounded-lg p-2.5 space-y-1.5 border ${
          isMidwinter ? 'bg-[#081728]/90' : 'bg-[#10151F]'
        } ${
          status.ready
            ? 'border-[#F5B942]/80 shadow-[0_0_12px_rgba(245,185,66,0.16)]'
            : status.claimed
              ? 'border-white/5 opacity-75'
              : !status.unlocked
                ? 'border-white/5 opacity-65'
                : isMidwinter
                  ? 'border-cyan-400/25'
                  : 'border-white/10'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {typeof q.storyStep === 'number' && (
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-[9px] font-mono font-bold uppercase text-cyan-200">
                  Part {q.storyStep}
                </span>
              )}
              {q.isDaily && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-[9px] font-mono font-bold uppercase text-[#F5B942]">
                  Daily
                </span>
              )}
              <p className="text-xs font-bold text-[#F3F4F6] leading-snug">{q.title}</p>
            </div>
            <p className="text-[11px] text-[#9AA4B2] leading-snug mt-0.5">{q.description}</p>
          </div>
          <button
            type="button"
            disabled={!status.ready || !selected.isActive}
            onClick={() => {
              soundFx.playVictory();
              onClaimQuest(def.id, q.id);
            }}
            className={`min-h-[34px] px-2.5 rounded-lg text-[10.5px] font-mono font-bold shrink-0 flex items-center gap-1 ${
              status.claimed
                ? 'bg-emerald-950/50 border border-emerald-500/35 text-emerald-300 cursor-default'
                : !status.unlocked
                  ? 'bg-[#0F172A] border border-white/10 text-slate-400 cursor-not-allowed'
                  : status.ready && selected.isActive
                    ? 'bg-[#F5B942] hover:bg-[#FCD34D] text-[#081524] cursor-pointer'
                    : 'bg-[#181E2B] border border-white/10 text-[#94A3B8] cursor-not-allowed'
            }`}
          >
            {status.claimed ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Claimed</span>
              </>
            ) : !status.unlocked ? (
              <>
                <Lock className="w-3 h-3" />
                <span>Locked</span>
              </>
            ) : (
              <span>{status.ready ? 'Claim' : `${status.count}/${status.target}`}</span>
            )}
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-[#112236] overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${status.pct}%`,
              backgroundColor: status.claimed || status.ready ? '#F5B942' : def.accentHex,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-[#94A3B8] tabular-nums">
          <span>
            Reward: <strong style={{ color: def.accentHex }}>+{q.rewardCurrency} {def.currencyName}</strong> · +{q.rewardGold}g · +{q.rewardXp} XP
          </span>
          {q.altCurrencyTarget && (
            <span className="text-cyan-200/90">{status.progressLabel}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040B16]/84 backdrop-blur-sm flex items-end sm:items-center justify-center safe-area-modal-backdrop select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Seasonal Live Event Hub"
    >
      <div
        className={`w-full sm:max-w-[820px] lg:max-w-[1000px] max-h-[92dvh] rounded-t-2xl sm:rounded-xl overflow-hidden flex flex-col border-2 shadow-2xl ${
          isMidwinter
            ? 'border-cyan-400/70 bg-[#071525] shadow-[0_0_40px_rgba(56,189,248,0.18)]'
            : 'rpg-frame-bronze'
        }`}
      >
        {/* Header */}
        <div
          className={`px-3.5 sm:px-5 py-2.5 border-b shrink-0 space-y-2 ${
            isMidwinter
              ? 'bg-gradient-to-r from-[#081A2E] via-[#0B233D] to-[#081A2E] border-cyan-400/30'
              : 'bg-[#121722] border-white/10'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border ${def.borderClass} ${def.badgeBgClass} flex items-center justify-center text-lg shrink-0 shadow-inner`}
              >
                <span aria-hidden="true">{def.iconGlyph}</span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    className={`text-sm sm:text-base font-display font-bold leading-tight ${
                      isMidwinter ? 'text-[#FDE68A]' : 'text-[#F6E2B3]'
                    }`}
                  >
                    {def.name}
                  </h2>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9.5px] font-mono font-bold uppercase ${
                      selected.isActive
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-700/40 border-slate-500/45 text-slate-300'
                    }`}
                  >
                    {selected.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9.5px] font-mono font-semibold ${sourceBadge.cls}`}
                  >
                    {sourceBadge.label}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-[#9AA4B2] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                  <span className="inline-flex items-center gap-1 text-cyan-200/90">
                    <Calendar className="w-3 h-3 text-[#F5B942]" />
                    {selected.calendarWindowLabel}
                  </span>
                  {selected.inCalendarWindow && selected.daysRemaining !== null ? (
                    <span className="text-emerald-300">{selected.daysRemaining}d left in window</span>
                  ) : selected.daysUntilStart !== null ? (
                    <span>Next window in {selected.daysUntilStart}d</span>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] font-mono tabular-nums ${
                  isMidwinter
                    ? 'bg-[#061322] border-cyan-400/35'
                    : 'bg-[#0D111A] border-white/10'
                }`}
              >
                <span style={{ color: def.accentHex }} className="font-bold">
                  {def.iconGlyph} {progress.currency.toLocaleString()} {def.currencyName}
                </span>
                <span className="text-white/20">·</span>
                <span className="text-[#F5B942] font-semibold">
                  {(hero.eventCurrency ?? 0).toLocaleString()} {WORLD_EVENT_CURRENCY_NAME}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Event Hub"
                className="min-h-[40px] min-w-[40px] rounded-lg rpg-btn-stone text-[#C8D0DC] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Currency Strip + Seasonal Event Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {resolvedEvents.map((ev) => {
                const isSelected = ev.def.id === def.id;
                return (
                  <button
                    key={ev.def.id}
                    type="button"
                    onClick={() => {
                      soundFx.playUiConfirm();
                      setSelectedEventId(ev.def.id);
                    }}
                    className={`min-h-[30px] px-2 py-1 rounded-md border text-[10.5px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                      isSelected
                        ? `${ev.def.badgeBgClass} ${ev.def.borderClass} ${ev.def.badgeTextClass}`
                        : 'bg-[#0C1829] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    <span aria-hidden="true">{ev.def.iconGlyph}</span>
                    <span>{ev.def.shortLabel}</span>
                    {ev.isActive && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                        aria-label="Live"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex sm:hidden items-center gap-1.5 text-[10.5px] font-mono tabular-nums">
              <span style={{ color: def.accentHex }} className="font-bold">
                {def.iconGlyph} {progress.currency.toLocaleString()} {def.currencyName}
              </span>
            </div>
          </div>
        </div>

        {/* Mobile Compact Section Tabs */}
        <div className="grid grid-cols-3 gap-1 px-3 py-1.5 bg-[#06101D] border-b border-cyan-400/20 lg:hidden shrink-0">
          {(
            [
              { id: 'overview', label: 'Boss & World', icon: <Swords className="w-3.5 h-3.5" /> },
              { id: 'quests', label: 'Story & Daily', icon: <ScrollText className="w-3.5 h-3.5" /> },
              { id: 'rewards', label: 'Exchange', icon: <Gift className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileSection(t.id)}
              className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mobileSection === t.id
                  ? 'bg-[#0E2842] border-[#F5B942] text-[#FDE68A]'
                  : 'bg-[#091525] border-white/10 text-[#9AA4B2]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Responsive Body: 2-Column Split on Desktop, Tabbed Panels on Mobile */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 ${
            isMidwinter
              ? 'bg-gradient-to-b from-[#071525] via-[#091B30] to-[#06111F]'
              : 'bg-[#141112]'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* LEFT COLUMN: Event Overview, Overworld Atmosphere & Boss/Raid 30m Challenges */}
            <div
              className={`lg:col-span-5 space-y-3 ${
                mobileSection === 'overview' ? 'block' : 'hidden lg:block'
              }`}
            >
              <section
                className={`rounded-xl p-3.5 space-y-2.5 border ${
                  isMidwinter
                    ? 'bg-[#0A1E34]/85 border-cyan-400/45 shadow-inner'
                    : `rpg-panel-recessed ${def.borderClass}`
                }`}
              >
                <p className="text-xs text-[#D5E6F7] leading-relaxed">{def.description}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[10.5px] font-mono">
                  <div className="rounded-lg bg-[#061322] border border-cyan-400/25 px-2.5 py-2">
                    <span className="text-[#94A3B8] block uppercase text-[9.5px]">Atmosphere</span>
                    <span className="text-cyan-100 font-bold inline-flex items-center gap-1 mt-0.5">
                      <CloudSnow className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      {def.weatherLabel}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#061322] border border-[#F5B942]/35 px-2.5 py-2">
                    <span className="text-[#94A3B8] block uppercase text-[9.5px]">
                      {def.chestLabel}
                    </span>
                    <span className="font-bold mt-0.5 block text-[#F5B942]">
                      +{def.frostboundChestBonusCurrency ?? def.chestBonusCurrency} {def.currencyName}
                    </span>
                  </div>
                </div>
                {def.rimeVariants && def.rimeVariants.length > 0 && (
                  <div className="rounded-lg bg-[#061322] border border-cyan-400/20 px-2.5 py-2 text-[10px] font-mono">
                    <span className="text-[#F5B942] uppercase font-bold tracking-wider block mb-1">
                      Rime-Touched Overworld Variants
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {def.rimeVariants.map((rv) => (
                        <span
                          key={rv.enemyId}
                          className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-400/35 text-cyan-100"
                        >
                          ❄ {rv.name} (+{rv.frostShardsReward})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Boss & Raid Challenges with 30-Minute Safe Cooldown Timers */}
              <section
                className={`rounded-xl p-3.5 space-y-2.5 border ${
                  isMidwinter
                    ? 'bg-[#0A1E34]/85 border-[#F5B942]/35'
                    : 'rpg-panel-recessed border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5 text-[#F5B942]" />
                    Event Boss &amp; Raid
                  </h3>
                  <span className="text-[10px] font-mono text-cyan-200/85 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#F5B942]" />
                    30m Safety Lockout
                  </span>
                </div>

                {(
                  [
                    ...(def.miniBossEncounter
                      ? [
                          {
                            spec: def.miniBossEncounter,
                            cooldownMs: 0,
                            label: 'Hunt Elite',
                          },
                        ]
                      : []),
                    {
                      spec: def.bossEncounter,
                      cooldownMs: bossCooldownMs,
                      label: 'Challenge Boss',
                    },
                    {
                      spec: def.raidEncounter,
                      cooldownMs: raidCooldownMs,
                      label: 'Challenge Raid',
                    },
                  ] as const
                ).map(({ spec, cooldownMs, label }) => {
                  const onCooldown = cooldownMs > 0;
                  const canChallenge = selected.isActive && !onCooldown;
                  return (
                    <div
                      key={spec.kind}
                      className="rounded-lg bg-[#061322] border border-cyan-400/25 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-[#040C17] border border-cyan-400/30 flex items-center justify-center shrink-0">
                            <PixelSprite sprite={spec.sprite} size={36} showAura={false} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#F3F4F6] leading-snug">
                              {spec.title}
                            </p>
                            <p className="text-[10px] font-mono text-cyan-200/90 leading-snug">
                              +{spec.rewardCurrency} {def.currencyName} · +{spec.rewardAetherMarks}{' '}
                              {WORLD_EVENT_CURRENCY_NAME}
                            </p>
                            {spec.relicDropChance && (
                              <p className="text-[9.5px] font-mono text-[#F5B942]">
                                ★ {Math.round(spec.relicDropChance * 100)}% Rare Midwinter Relic / Weapon Drop
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canChallenge}
                          onClick={() => {
                            soundFx.playEncounter();
                            onChallengeEncounter(def.id, spec.kind);
                          }}
                          className={`min-h-[38px] px-3 rounded-lg text-[11px] font-mono font-bold shrink-0 transition-colors ${
                            canChallenge
                              ? 'bg-[#F5B942] hover:bg-[#FCD34D] text-[#071525] cursor-pointer shadow'
                              : 'bg-[#102033] border border-white/10 text-[#94A3B8] cursor-not-allowed'
                          }`}
                        >
                          {!selected.isActive
                            ? 'Inactive'
                            : onCooldown
                              ? `CD ${formatCooldownMmSs(cooldownMs)}`
                              : label}
                        </button>
                      </div>
                      {spec.enemyId === 'ymir_vane_glacial_regent' && (
                        <p className="text-[10px] font-mono text-cyan-200/75 leading-snug border-t border-white/5 pt-1.5">
                          Telegraphed Phases: Guard during Frost-Shatter Convergence &amp; Endless Blizzard warnings. Weak to Fire.
                        </p>
                      )}
                      {spec.enemyId === 'yule_goliath' && (
                        <p className="text-[10px] font-mono text-amber-200/85 leading-snug border-t border-white/5 pt-1.5">
                          Elite Mechanics: Break Rime-Plate Bastion &amp; melt its collapsed coal-core with Fire/Ember or Burn before it reforms at 35% HP! Drops 5 signature Yule weapons.
                        </p>
                      )}
                    </div>
                  );
                })}
              </section>
            </div>

            {/* RIGHT COLUMN: 3-Part Story Chain, Daily Winter Bounties & Midwinter Exchange Shop */}
            <div className="lg:col-span-7 space-y-3">
              {/* Story Chain & Daily Winter Bounties */}
              <section
                className={`rounded-xl p-3.5 space-y-2.5 border ${
                  isMidwinter
                    ? 'bg-[#0A1E34]/85 border-cyan-400/35'
                    : 'rpg-panel-recessed border-white/10'
                } ${mobileSection === 'quests' ? 'block' : 'hidden lg:block'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5">
                    <ScrollText className="w-3.5 h-3.5 text-cyan-300" />
                    {isMidwinter ? '3-Part Midwinter Story Chain' : 'Event Bounties & Quests'}
                  </h3>
                  <span className="text-[10px] font-mono text-cyan-200/80">
                    eventId: {def.id}
                  </span>
                </div>

                <div className="space-y-2">{storyQuests.map(renderQuestCard)}</div>

                {dailyBounties.length > 0 && (
                  <div className="pt-2 border-t border-cyan-400/20 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#F5B942]">
                        Repeatable Daily Winter Bounties
                      </h4>
                      <span className="text-[9.5px] font-mono text-cyan-200/75">
                        Refreshes Daily ({progress.dailyResetDate})
                      </span>
                    </div>
                    {dailyBounties.map(renderQuestCard)}
                  </div>
                )}
              </section>

              {/* Seasonal Rewards Exchange (Class Weapons, Frost-Fox Pup, Title, Booster Pack) */}
              <section
                className={`rounded-xl p-3.5 space-y-2.5 border ${
                  isMidwinter
                    ? 'bg-[#0A1E34]/85 border-[#F5B942]/35'
                    : 'rpg-panel-recessed border-white/10'
                } ${mobileSection === 'rewards' ? 'block' : 'hidden lg:block'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-[#F5B942]" />
                    {isMidwinter ? 'Midwinter Exchange Shop' : 'Seasonal Rewards Exchange'}
                  </h3>
                  <span
                    className="text-[11px] font-mono font-bold tabular-nums"
                    style={{ color: def.accentHex }}
                  >
                    {def.iconGlyph} {progress.currency.toLocaleString()} {def.currencyName}
                  </span>
                </div>

                <div className="space-y-2">
                  {def.rewards.map((rew) => {
                    const alreadyOwned =
                      (rew.kind === 'weapon' &&
                        Boolean(rew.templateId && ownedWeaponIds.has(rew.templateId))) ||
                      (rew.kind === 'pet' && Boolean(rew.petId && ownedPetIds.has(rew.petId))) ||
                      (rew.kind === 'title' &&
                        Boolean(rew.titleId && ownedTitleIds.has(rew.titleId)));
                    const isEquippedTitle =
                      rew.kind === 'title' &&
                      Boolean(rew.titleId && hero.equippedTitle === rew.titleId);
                    const canAfford = progress.currency >= rew.costCurrency;
                    const canClaim = selected.isActive && canAfford && !alreadyOwned;
                    const weaponTpl =
                      rew.kind === 'weapon' && rew.templateId
                        ? getLootTemplate(rew.templateId)
                        : undefined;

                    return (
                      <div
                        key={rew.id}
                        title={weaponTpl ? getEquipmentTooltipText(weaponTpl) : undefined}
                        className={`rounded-lg border p-2.5 flex items-center justify-between gap-2.5 ${
                          isMidwinter
                            ? 'bg-[#061322] border-cyan-400/25'
                            : 'bg-[#10151F] border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {rew.sprite ? (
                            <div className="w-10 h-10 rounded-lg bg-[#040C17] border border-cyan-400/30 flex items-center justify-center shrink-0">
                              <PixelSprite sprite={rew.sprite} size={32} showAura={false} />
                            </div>
                          ) : rew.kind === 'title' ? (
                            <div className="w-10 h-10 rounded-lg bg-[#040C17] border border-[#F5B942]/45 flex items-center justify-center shrink-0">
                              <Award className="w-5 h-5 text-[#F5B942]" />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#040C17] border border-cyan-400/30 flex items-center justify-center shrink-0">
                              <Sparkles className="w-4 h-4" style={{ color: def.accentHex }} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-xs font-bold text-[#F3F4F6] leading-snug">
                                {rew.name}
                              </p>
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[9px] font-mono uppercase text-cyan-200">
                                {rew.badgeLabel}
                              </span>
                              {rew.classTag && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-[#F5B942]/35 text-[9px] font-mono text-[#F5B942]">
                                  {rew.classTag}
                                </span>
                              )}
                            </div>
                            <p className="text-[10.5px] text-[#9AA4B2] leading-snug mt-0.5">
                              {rew.subtitle}
                            </p>
                          </div>
                        </div>

                        {rew.kind === 'title' && alreadyOwned && rew.titleId && onToggleEquipTitle ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playUiConfirm();
                              onToggleEquipTitle(isEquippedTitle ? null : rew.titleId ?? null);
                            }}
                            className={`min-h-[36px] px-3 rounded-lg text-[11px] font-mono font-bold shrink-0 cursor-pointer ${
                              isEquippedTitle
                                ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200'
                                : 'bg-[#F5B942] hover:bg-[#FCD34D] text-[#071525]'
                            }`}
                          >
                            {isEquippedTitle ? 'Equipped ✓' : 'Equip Title'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canClaim}
                            onClick={() => {
                              soundFx.playVictory();
                              onPurchaseReward(def.id, rew.id);
                            }}
                            className={`min-h-[36px] px-3 rounded-lg text-[11px] font-mono font-bold shrink-0 tabular-nums ${
                              alreadyOwned
                                ? 'bg-emerald-950/50 border border-emerald-500/35 text-emerald-300 cursor-default'
                                : canClaim
                                  ? 'bg-[#F5B942] hover:bg-[#FCD34D] text-[#071525] cursor-pointer shadow'
                                  : 'bg-[#102033] border border-white/10 text-[#94A3B8] cursor-not-allowed'
                            }`}
                          >
                            {alreadyOwned ? 'Owned' : `${rew.costCurrency} ${def.iconGlyph}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {hero.equippedTitle && PLAYER_TITLE_CATALOG[hero.equippedTitle] && (
                  <p className="text-[10px] font-mono text-[#F5B942] pt-1">
                    Active Title: <strong>{PLAYER_TITLE_CATALOG[hero.equippedTitle].label}</strong> (saved permanently to local &amp; cloud profile).
                  </p>
                )}
              </section>
            </div>
          </div>
        </div>

        {/* Compact Footer */}
        <div
          className={`px-3.5 sm:px-5 py-2.5 border-t shrink-0 flex flex-wrap items-center justify-between gap-2 ${
            isMidwinter
              ? 'bg-[#061221] border-cyan-400/25'
              : 'bg-[#101520] border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            {onOpenWorldEvents && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWorldEvents();
                }}
                className="min-h-[36px] px-3 rounded-lg rpg-btn-stone text-[11px] font-mono font-bold text-[#F6E2B3] cursor-pointer"
              >
                World Weather Bosses
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="min-h-[36px] px-3 rounded-lg rpg-btn-stone text-[11px] font-mono font-semibold text-[#CBD5E1] cursor-pointer"
              >
                Schedule Settings
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg rpg-btn-bronze text-xs font-bold cursor-pointer"
          >
            Close Hub
          </button>
        </div>
      </div>
    </div>
  );
}
