import { useMemo, useState } from 'react';
import { Calendar, Clock, Compass, Crown, Gift, Snowflake, Sparkles, Swords } from '@/src/components/LucideIcons';
import {
  MIDWINTER_RIME_VARIANTS,
  SEASONAL_BOSS_COOLDOWN_MS,
  SEASONAL_EVENT_BY_ID,
  type SeasonalEventId,
} from '../../data/seasonalEventsData';
import { useSeasonalEventsState } from '../../utils/seasonalRemoteConfig';
import {
  ENEMY_BESTIARY,
  STATUS_EFFECT_CATALOG,
  getEnemyAffinities,
} from '../../data/combatData';
import { EQUIPMENT_LOOT_POOL } from '../../data/lootData';
import { PET_CATALOG } from '../../data/petData';
import { PixelSprite } from '../PixelSprite';
import type { SpriteKey } from '../../utils/pixelSprites';
import type { EncyclopediaCatalogTabRef } from '../../data/encyclopediaManualData';

interface LiveEventsEncyclopediaTabProps {
  onJumpToCatalog: (target: {
    tab: EncyclopediaCatalogTabRef;
    enemyId?: string;
    templateId?: string;
    petId?: string;
  }) => void;
}

export function LiveEventsEncyclopediaTab({ onJumpToCatalog }: LiveEventsEncyclopediaTabProps) {
  const seasonalState = useSeasonalEventsState();
  const defaultEventId: SeasonalEventId =
    seasonalState.primaryActiveEvent?.def.id ?? 'midwinter';
  const [selectedEventId, setSelectedEventId] = useState<SeasonalEventId>(defaultEventId);

  const selectedResolved = useMemo(
    () =>
      seasonalState.resolvedEvents.find((ev) => ev.def.id === selectedEventId) ??
      seasonalState.resolvedEvents[0],
    [seasonalState.resolvedEvents, selectedEventId]
  );

  const def = selectedResolved?.def ?? SEASONAL_EVENT_BY_ID.midwinter;
  const isMidwinter = def.id === 'midwinter';
  const bossTemplate = ENEMY_BESTIARY[def.bossEncounter.enemyId];
  const bossAffinities = bossTemplate ? getEnemyAffinities(bossTemplate) : null;
  const storyQuests = def.quests.filter((q) => !q.isDaily);
  const dailyBounties = def.quests.filter((q) => q.isDaily);
  const lockoutMinutes = Math.round(SEASONAL_BOSS_COOLDOWN_MS / 60_000);

  const relicItems = useMemo(() => {
    const ids = def.bossEncounter.relicDropPool ?? [];
    return ids
      .map((tplId) => EQUIPMENT_LOOT_POOL.find((t) => t.templateId === tplId))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [def.bossEncounter.relicDropPool]);

  const rimeEntries = useMemo(() => {
    if (!isMidwinter) return [];
    return MIDWINTER_RIME_VARIANTS.map((v) => ({
      variant: v,
      bestiary: ENEMY_BESTIARY[v.enemyId],
    }));
  }, [isMidwinter]);

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      {/* Live Auto-Synced Seasonal Directory */}
      <div className="bg-[#0F1826] border border-cyan-400/35 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan-300 font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>Auto-Synced Seasonal Almanac · Calendar + Firebase Remote Config</span>
            </p>
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] break-words">
              Live Events &amp; Seasonal Festivals
            </h3>
          </div>
          <span className="text-[10.5px] font-mono text-cyan-200 bg-cyan-950/60 border border-cyan-400/40 rounded-lg px-2.5 py-1 shrink-0">
            {seasonalState.activeEvents.length > 0
              ? `${seasonalState.activeEvents.length} Active Now`
              : `${seasonalState.resolvedEvents.length} Annual Seasons`}
          </span>
        </div>

        <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
          Every seasonal event below reads live from Pangaea&apos;s seasonal calendar and Remote
          Config engine—remaining 100% playable offline. All unlocked event weapons, companion pets,
          titles, booster cards, and currencies save permanently to your local slots and Firestore
          cloud save.
        </p>

        {/* Responsive Event Selector Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 min-w-0">
          {seasonalState.resolvedEvents.map((ev) => {
            const isSelected = ev.def.id === def.id;
            const statusText = ev.isActive
              ? ev.daysRemaining
                ? `LIVE · ${ev.daysRemaining}d left`
                : 'LIVE NOW'
              : ev.daysUntilStart
                ? `Starts in ${ev.daysUntilStart}d`
                : 'Scheduled';
            return (
              <button
                key={ev.def.id}
                type="button"
                onClick={() => setSelectedEventId(ev.def.id)}
                className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer min-w-0 space-y-1 ${
                  isSelected
                    ? 'bg-[#15243A] border-cyan-300 shadow-md'
                    : 'bg-[#09101B] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="text-xs font-bold text-[#F6E2B3] truncate">
                    {ev.def.iconGlyph} {ev.def.shortLabel}
                  </span>
                  <span
                    className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                      ev.isActive
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-white/10 text-slate-300'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-white truncate">{ev.def.name}</p>
                <p className="text-[10px] font-mono text-[#94A3B8] truncate">
                  {ev.calendarWindowLabel} · {ev.def.currencyName}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Event Full Guide Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 min-w-0 ${
          isMidwinter
            ? 'bg-gradient-to-br from-[#07182B] via-[#0B223C] to-[#0D1A2B] border-cyan-400/50'
            : 'bg-[#121825] border-white/15'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border"
                style={{
                  borderColor: `${def.accentHex}88`,
                  color: def.accentHex,
                  backgroundColor: '#07111F',
                }}
              >
                {selectedResolved?.calendarWindowLabel}
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-amber-400/45 bg-amber-950/50 text-amber-200">
                Currency: {def.currencyName}
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-white/15 bg-black/30 text-[#CBD5E1]">
                Weather: {def.weatherLabel}
              </span>
            </div>
            <h4 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] break-words">
              {def.iconGlyph} {def.name}
            </h4>
            <p className="text-xs text-[#DCE7F5] leading-relaxed break-words">{def.description}</p>
          </div>
        </div>

        {/* Atmosphere & Chest Spawns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1.5">
              <Snowflake className="w-3.5 h-3.5 shrink-0" />
              <span>Overworld Atmosphere</span>
            </p>
            <p className="text-[11.5px] text-[#CBD5E1] leading-snug break-words">
              {isMidwinter
                ? 'Gentle falling snow particle overlay sweeps across every biome while Midwinter is active, accompanied by icy lantern highlights.'
                : `${def.weatherLabel} sweeps across Pangaea with seasonal world accents while this festival is active.`}
            </p>
          </div>

          <div className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span>{def.chestLabel}s</span>
            </p>
            <p className="text-[11.5px] text-[#CBD5E1] leading-snug break-words">
              {isMidwinter
                ? `Frostbound Treasure Chests spawn across biomes via the dynamic chest spawner, awarding +${def.frostboundChestBonusCurrency ?? 18} Frost Shards (regular chests award +${def.chestBonusCurrency}) plus +10% bonus with Frost-Fox Pup.`
                : `Opening overworld chests awards +${def.chestBonusCurrency} ${def.currencyName} alongside normal gold, souls, and equipment rolls.`}
            </p>
          </div>

          <div className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{lockoutMinutes}-Minute Lockout Timer</span>
            </p>
            <p className="text-[11.5px] text-[#CBD5E1] leading-snug break-words">
              Event Boss and Event Raid encounters share a safe {lockoutMinutes}-minute lockout timer
              between the Event Hub and overworld spawns, displayed live inside the HUD status drawer.
            </p>
          </div>
        </div>
      </div>

      {/* Event Boss Guide Card (Abilities, Phases, Loot Table, Lockout) */}
      <div className="bg-[#121826] border border-cyan-400/35 rounded-2xl p-4 sm:p-5 space-y-3.5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-16 h-16 rounded-xl bg-[#07111F] border border-cyan-400/45 flex items-center justify-center shrink-0">
              <PixelSprite sprite={def.bossEncounter.sprite} size={48} />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Event Boss · {lockoutMinutes}-Minute Shared Lockout</span>
              </p>
              <h4 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] break-words">
                {def.bossEncounter.title}
              </h4>
              <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">
                {bossTemplate?.lore ?? def.bossEncounter.subtitle}
              </p>
            </div>
          </div>

          {bossTemplate && (
            <button
              type="button"
              onClick={() =>
                onJumpToCatalog({ tab: 'bestiary', enemyId: bossTemplate.id })
              }
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#D4A24C] hover:bg-[#E0B15E] text-[#090D16] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Inspect in Bestiary</span>
            </button>
          )}
        </div>

        {/* Boss Combat Profile & Telegraphed Phases */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
          <div className="rounded-xl bg-[#0A101C] border border-white/10 p-3.5 space-y-2 min-w-0">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#FDE68A] font-bold">
              Signature Skill &amp; Telegraphed Phases
            </p>
            {bossTemplate && (
              <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono">
                {bossTemplate.weakness && (
                  <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-400/45 text-emerald-200">
                    Weakness: {bossTemplate.weakness.toUpperCase()}
                  </span>
                )}
                {bossAffinities && bossAffinities.resistantElements.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-400/45 text-sky-200">
                    Resists:{' '}
                    {bossAffinities.resistantElements.map((el) => el.toUpperCase()).join(' / ')}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-400/45 text-amber-200">
                  +{def.bossEncounter.rewardCurrency} {def.currencyName}
                </span>
                <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-400/45 text-purple-200">
                  +{def.bossEncounter.rewardAetherMarks} Aether Marks
                </span>
              </div>
            )}

            {bossTemplate?.signatureSkill && (
              <div className="rounded-lg bg-[#121D30] border border-cyan-400/30 p-2.5 space-y-0.5">
                <p className="text-xs font-bold text-cyan-200">
                  Signature: {bossTemplate.signatureSkill.name}
                </p>
                <p className="text-[11px] text-[#CBD5E1] leading-snug break-words">
                  {bossTemplate.signatureSkill.element.toUpperCase()} Strike ·{' '}
                  {Math.round(bossTemplate.signatureSkill.multiplier * 100)}% Power Scaling
                  {bossTemplate.signatureSkill.appliesStatus
                    ? ` · Inflicts ${
                        STATUS_EFFECT_CATALOG[bossTemplate.signatureSkill.appliesStatus]?.label ??
                        bossTemplate.signatureSkill.appliesStatus
                      }`
                    : ''}
                </p>
              </div>
            )}

            {bossTemplate?.bossPhases && bossTemplate.bossPhases.length > 0 ? (
              <div className="space-y-1.5">
                {bossTemplate.bossPhases.map((phase) => (
                  <div
                    key={phase.phase}
                    className="rounded-lg bg-[#0E1524] border border-white/8 p-2 space-y-0.5 min-w-0"
                  >
                    <p className="text-[11px] font-mono font-bold text-amber-200 break-words">
                      Phase {phase.phase} (≤{phase.hpThresholdPct}% HP): {phase.title}
                      {' '}· +{phase.atkBoostPct}% ATK / +{phase.spdBoost} SPD
                    </p>
                    <p className="text-[11px] text-[#B7C0CE] leading-snug break-words">
                      {phase.mechanic}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#9AA4B2]">
                Scales dynamically to your Hero Tier (+{def.bossEncounter.tierBonus}) with stepped
                Boss Ultimate telegraphs.
              </p>
            )}
          </div>

          {/* Boss Loot Table & Rare Relic Drops */}
          <div className="rounded-xl bg-[#0A101C] border border-white/10 p-3.5 space-y-2.5 min-w-0">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
              Loot Table &amp; Rare Relic Drops
            </p>
            <ul className="space-y-1 text-xs text-[#CBD5E1] leading-snug">
              <li>
                • Guaranteed <strong className="text-cyan-200">+{def.bossEncounter.rewardCurrency} {def.currencyName}</strong> &amp;{' '}
                <strong className="text-amber-200">+{def.bossEncounter.rewardAetherMarks} Aether Marks</strong> per clear.
              </li>
              <li>
                • Shared <strong className="text-white">{lockoutMinutes}-minute lockout</strong> across Event Hub summon and overworld boss tile.
              </li>
              {def.bossEncounter.relicDropChance && (
                <li>
                  • <strong className="text-amber-300">{Math.round(def.bossEncounter.relicDropChance * 100)}% Rare Midwinter Relic/Weapon Drop</strong> (prioritizes unowned items first; 45% in Event Raid).
                </li>
              )}
            </ul>

            {relicItems.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                  Relic &amp; Frost Weapon Drop Pool (Tap to Inspect)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {relicItems.map((tpl) => (
                    <button
                      key={tpl.templateId}
                      type="button"
                      onClick={() =>
                        onJumpToCatalog({ tab: 'weapons', templateId: tpl.templateId })
                      }
                      className="rounded-lg bg-[#111B2E] hover:bg-[#192842] border border-cyan-400/30 hover:border-cyan-300 px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0"
                    >
                      <p className="text-xs font-bold text-[#F6E2B3] truncate">{tpl.name}</p>
                      <p className="text-[10px] font-mono text-cyan-200 truncate">
                        {tpl.rarity} · {tpl.slot}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rime-Touched Roaming Enemies (Midwinter) */}
      {rimeEntries.length > 0 && (
        <div className="bg-[#121826] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-display font-bold text-cyan-200 flex items-center gap-1.5">
              <Swords className="w-4 h-4 shrink-0" />
              <span>Rime-Touched Overworld Roamers ({rimeEntries.length} Variants)</span>
            </h4>
            <span className="text-[10.5px] font-mono text-[#9AA4B2]">
              Spawn near you across biomes during Midwinter
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
            {rimeEntries.map(({ variant, bestiary }) => (
              <button
                key={variant.enemyId}
                type="button"
                onClick={() =>
                  bestiary && onJumpToCatalog({ tab: 'bestiary', enemyId: bestiary.id })
                }
                className="rounded-xl bg-[#0A101C] hover:bg-[#121C30] border border-cyan-400/25 hover:border-cyan-300/70 p-3 text-left transition-colors cursor-pointer space-y-2 min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-[#07111F] border border-white/10 flex items-center justify-center shrink-0">
                    <PixelSprite sprite={variant.sprite} size={36} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F6E2B3] truncate">{variant.name}</p>
                    <p className="text-[10px] font-mono text-cyan-300">
                      +{variant.frostShardsReward} Frost Shards ·{' '}
                      {bestiary?.weakness ? `Weak: ${bestiary.weakness.toUpperCase()}` : 'Rime-Touched'}
                    </p>
                  </div>
                </div>
                {bestiary?.lore && (
                  <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                    {bestiary.lore}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Event Story Questline & Daily Bounties */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 min-w-0">
        <div className="bg-[#121826] border border-white/12 rounded-2xl p-4 space-y-2.5 min-w-0">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#FDE68A] font-bold">
            {isMidwinter ? '3-Part Midwinter Story Questline' : 'Event Quests'} ({storyQuests.length})
          </h4>
          <div className="space-y-2">
            {storyQuests.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl bg-[#0A101C] border border-white/10 p-3 space-y-1 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-xs font-bold text-[#F6E2B3] break-words">
                    {q.storyStep ? `Part ${q.storyStep}: ` : `${idx + 1}. `}
                    {q.title}
                  </p>
                  <span className="text-[10px] font-mono font-bold text-cyan-200 shrink-0">
                    +{q.rewardCurrency} {def.currencyName}
                  </span>
                </div>
                <p className="text-[11px] text-[#CBD5E1] leading-snug break-words">
                  {q.description}
                </p>
                <p className="text-[10px] font-mono text-[#8892A0]">
                  Bonus: +{q.rewardGold}g · +{q.rewardXp} XP · +{q.rewardAetherMarks} Aether Marks
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#121826] border border-white/12 rounded-2xl p-4 space-y-2.5 min-w-0">
          <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-bold">
            {dailyBounties.length > 0
              ? `Repeatable Daily Bounties (${dailyBounties.length} · Refresh Daily)`
              : 'Event Raid Encounter'}
          </h4>
          {dailyBounties.length > 0 ? (
            <div className="space-y-2">
              {dailyBounties.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-[#0A101C] border border-cyan-400/25 p-3 space-y-1 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="text-xs font-bold text-[#F6E2B3] break-words">{q.title}</p>
                    <span className="text-[10px] font-mono font-bold text-cyan-200 shrink-0">
                      +{q.rewardCurrency} {def.currencyName}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#CBD5E1] leading-snug break-words">
                    {q.description}
                  </p>
                  <p className="text-[10px] font-mono text-[#8892A0]">
                    Resets daily at midnight · +{q.rewardGold}g · +{q.rewardXp} XP
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-[#0A101C] border border-white/10 p-3 space-y-1.5">
              <p className="text-xs font-bold text-[#F6E2B3]">{def.raidEncounter.title}</p>
              <p className="text-[11px] text-[#CBD5E1] leading-snug">
                {def.raidEncounter.subtitle}
              </p>
              <p className="text-[10.5px] font-mono text-amber-200">
                +{def.raidEncounter.rewardCurrency} {def.currencyName} · +
                {def.raidEncounter.rewardAetherMarks} Aether Marks
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Exchange Shop Catalog: 4 Class Frost Weapons, Frost-Fox Pup, Title & Booster Pack */}
      <div className="bg-[#121826] border border-[#D4A24C]/35 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{def.shortLabel} Exchange Shop &amp; Permanent Rewards</span>
          </h4>
          <span className="text-[10.5px] font-mono text-[#9AA4B2]">
            Tap weapons or pets to open full Codex cards
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 min-w-0">
          {def.rewards.map((rew) => {
            const weaponTpl = rew.templateId
              ? EQUIPMENT_LOOT_POOL.find((t) => t.templateId === rew.templateId)
              : undefined;
            const petDef = rew.petId
              ? PET_CATALOG.find((p) => p.id === rew.petId)
              : undefined;
            const spriteKey: SpriteKey | null =
              (rew.sprite as SpriteKey | undefined) ??
              (petDef?.sprite as SpriteKey | undefined) ??
              null;
            const canDeepLink = Boolean(weaponTpl || petDef);

            return (
              <div
                key={rew.id}
                className="rounded-xl bg-[#0A101C] border border-white/12 p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[9.5px] font-mono uppercase font-bold px-1.5 py-0.5 rounded border border-cyan-400/40 bg-cyan-950/60 text-cyan-200">
                        {rew.badgeLabel}
                      </span>
                      {rew.classTag && (
                        <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded border border-amber-400/40 bg-amber-950/50 text-amber-200">
                          {rew.classTag}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#FDE68A] shrink-0">
                      {rew.costCurrency} {def.currencyName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    {spriteKey && (
                      <div className="w-11 h-11 rounded-lg bg-[#07111F] border border-white/10 flex items-center justify-center shrink-0">
                        <PixelSprite sprite={spriteKey} size={34} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h5 className="text-xs sm:text-sm font-bold text-[#F6E2B3] leading-snug break-words">
                        {rew.name}
                      </h5>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                        {rew.subtitle}
                      </p>
                    </div>
                  </div>

                  {weaponTpl?.mythicAbility && (
                    <div className="rounded-lg bg-[#111B2E] border border-cyan-400/25 p-2 space-y-0.5">
                      <p className="text-[10.5px] font-bold text-cyan-200">
                        {weaponTpl.mythicAbility.title}
                      </p>
                      <p className="text-[10.5px] text-[#CBD5E1] leading-snug break-words">
                        {weaponTpl.mythicAbility.description}
                      </p>
                    </div>
                  )}

                  {petDef && (
                    <div className="rounded-lg bg-[#111B2E] border border-emerald-400/25 p-2 space-y-0.5">
                      <p className="text-[10.5px] font-bold text-emerald-200">
                        {petDef.rarity} {petDef.role} Companion · Overworld Follower
                      </p>
                      <p className="text-[10.5px] text-[#CBD5E1] leading-snug break-words">
                        {petDef.lore}
                      </p>
                    </div>
                  )}
                </div>

                {canDeepLink && (
                  <button
                    type="button"
                    onClick={() => {
                      if (weaponTpl) {
                        onJumpToCatalog({ tab: 'weapons', templateId: weaponTpl.templateId });
                      } else if (petDef) {
                        onJumpToCatalog({ tab: 'pets', petId: petDef.id });
                      }
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#162238] hover:bg-[#1E3152] border border-sky-400/45 text-[11px] font-mono font-bold text-sky-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>{weaponTpl ? 'Inspect in Armory' : 'Inspect in Pets'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
