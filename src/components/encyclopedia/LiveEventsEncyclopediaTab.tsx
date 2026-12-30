import { useMemo, useState } from 'react';
import { Compass, Crown, Swords } from '@/src/components/LucideIcons';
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
import {
  EQUIPMENT_LOOT_POOL,
  getEquipmentTooltipText,
} from '../../data/lootData';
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
    <div className="space-y-4 min-w-0">
      {/* Live Auto-Synced Seasonal Selector */}
      <div className="bg-[#121622] border border-white/12 rounded-xl p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
            Live Events &amp; Seasonal Festivals
          </h3>
          <span className="text-[11px] font-mono text-cyan-300 shrink-0">
            {seasonalState.activeEvents.length > 0
              ? `${seasonalState.activeEvents.length} Active Now`
              : `${seasonalState.resolvedEvents.length} Annual Seasons`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 min-w-0">
          {seasonalState.resolvedEvents.map((ev) => {
            const isSelected = ev.def.id === def.id;
            const statusText = ev.isActive
              ? ev.daysRemaining
                ? `LIVE · ${ev.daysRemaining}d`
                : 'LIVE'
              : ev.daysUntilStart
                ? `In ${ev.daysUntilStart}d`
                : 'Scheduled';
            return (
              <button
                key={ev.def.id}
                type="button"
                onClick={() => setSelectedEventId(ev.def.id)}
                className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer min-w-0 space-y-0.5 ${
                  isSelected
                    ? 'bg-[#172336] border-cyan-300/70'
                    : 'bg-[#0B0F17] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="text-xs font-bold text-[#F6E2B3] truncate">
                    {ev.def.iconGlyph} {ev.def.shortLabel}
                  </span>
                  <span
                    className={`text-[10px] font-mono shrink-0 ${
                      ev.isActive ? 'text-emerald-300 font-semibold' : 'text-[#8892A0]'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-white truncate">{ev.def.name}</p>
                <p className="text-[10px] font-mono text-[#8892A0] truncate">
                  {ev.calendarWindowLabel} · {ev.def.currencyName}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Event Summary */}
      <div className="rounded-xl bg-[#131823] border border-white/12 p-4 space-y-3 min-w-0">
        <div className="space-y-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#8892A0]">
            <span style={{ color: def.accentHex }} className="font-semibold">
              {selectedResolved?.calendarWindowLabel}
            </span>{' '}
            · {def.currencyName} · {def.weatherLabel}
          </p>
          <h4 className="text-lg font-display font-bold text-[#F6E2B3] break-words">
            {def.iconGlyph} {def.name}
          </h4>
          <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">{def.description}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2.5 border-t border-white/[0.08] text-[11.5px]">
          <div className="space-y-0.5 min-w-0">
            <p className="font-mono font-semibold text-cyan-300">Atmosphere</p>
            <p className="text-[#9AA4B2] leading-snug">
              {isMidwinter
                ? 'Falling snow particle overlay and icy lantern highlights across every biome.'
                : `${def.weatherLabel} seasonal accents across Pangaea while active.`}
            </p>
          </div>

          <div className="space-y-0.5 min-w-0 md:border-l md:border-white/[0.08] md:pl-3">
            <p className="font-mono font-semibold text-amber-300">{def.chestLabel}s</p>
            <p className="text-[#9AA4B2] leading-snug">
              {isMidwinter
                ? `+${def.frostboundChestBonusCurrency ?? 18} Frost Shards from Frostbound Chests (+${def.chestBonusCurrency} regular; +10% with Frost-Fox Pup).`
                : `+${def.chestBonusCurrency} ${def.currencyName} from overworld chests.`}
            </p>
          </div>

          <div className="space-y-0.5 min-w-0 md:border-l md:border-white/[0.08] md:pl-3">
            <p className="font-mono font-semibold text-emerald-300">{lockoutMinutes}m Shared Lockout</p>
            <p className="text-[#9AA4B2] leading-snug">
              Event Boss and Raid share a {lockoutMinutes}-minute timer tracked live in the HUD.
            </p>
          </div>
        </div>
      </div>

      {/* Event Boss Guide Card */}
      <div className="bg-[#131823] border border-white/12 rounded-xl p-4 space-y-3.5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-14 h-14 rounded-lg bg-[#0B0F17] border border-cyan-400/35 flex items-center justify-center shrink-0">
              <PixelSprite sprite={def.bossEncounter.sprite} size={42} />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-semibold flex items-center gap-1">
                <Crown className="w-3 h-3 shrink-0" />
                <span>Event Boss · {lockoutMinutes}m Lockout</span>
              </p>
              <h4 className="text-base font-display font-bold text-[#F6E2B3] break-words">
                {def.bossEncounter.title}
              </h4>
              <p className="text-xs text-[#9AA4B2] leading-relaxed break-words">
                {bossTemplate?.lore ?? def.bossEncounter.subtitle}
              </p>
            </div>
          </div>

          {bossTemplate && (
            <button
              type="button"
              onClick={() => onJumpToCatalog({ tab: 'bestiary', enemyId: bossTemplate.id })}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#090D16] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Bestiary</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08] min-w-0">
          <div className="space-y-2 min-w-0">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#FDE68A] font-semibold">
              Signature Skill &amp; Phases
            </p>
            {bossTemplate && (
              <p className="text-[11px] font-mono text-[#CBD5E1]">
                {bossTemplate.weakness && (
                  <span className="text-emerald-300">Weak: {bossTemplate.weakness.toUpperCase()} · </span>
                )}
                {bossAffinities && bossAffinities.resistantElements.length > 0 && (
                  <span className="text-sky-300">
                    Resists: {bossAffinities.resistantElements.map((el) => el.toUpperCase()).join('/')} ·{' '}
                  </span>
                )}
                <span className="text-amber-200">
                  +{def.bossEncounter.rewardCurrency} {def.currencyName} · +{def.bossEncounter.rewardAetherMarks} Marks
                </span>
              </p>
            )}

            {bossTemplate?.signatureSkill && (
              <p className="text-xs text-cyan-200">
                <strong>{bossTemplate.signatureSkill.name}:</strong>{' '}
                <span className="text-[#CBD5E1]">
                  {bossTemplate.signatureSkill.element.toUpperCase()} ·{' '}
                  {Math.round(bossTemplate.signatureSkill.multiplier * 100)}% Power
                  {bossTemplate.signatureSkill.appliesStatus
                    ? ` · ${
                        STATUS_EFFECT_CATALOG[bossTemplate.signatureSkill.appliesStatus]?.label ??
                        bossTemplate.signatureSkill.appliesStatus
                      }`
                    : ''}
                </span>
              </p>
            )}

            {bossTemplate?.bossPhases && bossTemplate.bossPhases.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
                {bossTemplate.bossPhases.map((phase) => (
                  <div key={phase.phase} className="py-1.5 first:pt-0 last:pb-0 space-y-0.5 min-w-0">
                    <p className="text-[11px] font-mono font-semibold text-amber-200 break-words">
                      P{phase.phase} (≤{phase.hpThresholdPct}%): {phase.title} · +{phase.atkBoostPct}% ATK / +{phase.spdBoost} SPD
                    </p>
                    <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                      {phase.mechanic}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#9AA4B2]">
                Scales dynamically to your Hero Tier (+{def.bossEncounter.tierBonus}).
              </p>
            )}
          </div>

          <div className="space-y-2.5 lg:border-l lg:border-white/[0.08] lg:pl-4 min-w-0">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
              Loot Table &amp; Relic Drops
            </p>
            <ul className="space-y-1 text-xs text-[#CBD5E1] leading-snug">
              <li>
                • +{def.bossEncounter.rewardCurrency} {def.currencyName} &amp; +{def.bossEncounter.rewardAetherMarks} Aether Marks per clear
              </li>
              {def.bossEncounter.relicDropChance && (
                <li>
                  • {Math.round(def.bossEncounter.relicDropChance * 100)}% Rare Relic Drop (45% in Raid, unowned prioritized)
                </li>
              )}
            </ul>

            {relicItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {relicItems.map((tpl) => (
                  <button
                    key={tpl.templateId}
                    type="button"
                    onClick={() =>
                      onJumpToCatalog({ tab: 'weapons', templateId: tpl.templateId })
                    }
                    className="rounded-lg bg-[#0B0F17] hover:bg-[#172336] border border-white/10 hover:border-cyan-300/60 px-2.5 py-1.5 text-left transition-colors cursor-pointer min-w-0"
                  >
                    <p className="text-xs font-semibold text-[#F6E2B3] truncate">{tpl.name}</p>
                    <p className="text-[10px] font-mono text-cyan-300 truncate">
                      {tpl.rarity} · {tpl.slot}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rime-Touched Roaming Enemies */}
      {rimeEntries.length > 0 && (
        <div className="space-y-2.5 min-w-0">
          <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 shrink-0" />
            <span>Rime-Touched Overworld Roamers ({rimeEntries.length})</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
            {rimeEntries.map(({ variant, bestiary }) => (
              <button
                key={variant.enemyId}
                type="button"
                onClick={() =>
                  bestiary && onJumpToCatalog({ tab: 'bestiary', enemyId: bestiary.id })
                }
                className="rounded-xl bg-[#131823] hover:bg-[#182132] border border-white/12 hover:border-cyan-300/60 p-3.5 text-left transition-colors cursor-pointer space-y-2 min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-[#0B0F17] border border-white/10 flex items-center justify-center shrink-0">
                    <PixelSprite sprite={variant.sprite} size={34} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F6E2B3] truncate">{variant.name}</p>
                    <p className="text-[10px] font-mono text-cyan-300">
                      +{variant.frostShardsReward} Shards ·{' '}
                      {bestiary?.weakness ? `Weak: ${bestiary.weakness.toUpperCase()}` : 'Rime-Touched'}
                    </p>
                  </div>
                </div>
                {bestiary?.lore && (
                  <p className="text-[11px] text-[#9AA4B2] leading-snug line-clamp-2 break-words">
                    {bestiary.lore}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Event Quests & Daily Bounties */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 min-w-0">
        <div className="bg-[#131823] border border-white/12 rounded-xl p-4 space-y-2.5 min-w-0">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#FDE68A] font-semibold">
            {isMidwinter ? 'Midwinter Story Quests' : 'Event Quests'} ({storyQuests.length})
          </h4>
          <div className="divide-y divide-white/[0.06]">
            {storyQuests.map((q, idx) => (
              <div key={q.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#F6E2B3] break-words">
                    {q.storyStep ? `Part ${q.storyStep}: ` : `${idx + 1}. `}
                    {q.title}
                  </p>
                  <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0">
                    +{q.rewardCurrency} {def.currencyName}
                  </span>
                </div>
                <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                  {q.description}
                </p>
                <p className="text-[10px] font-mono text-[#64748B]">
                  +{q.rewardGold}g · +{q.rewardXp} XP · +{q.rewardAetherMarks} Marks
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#131823] border border-white/12 rounded-xl p-4 space-y-2.5 min-w-0">
          <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-semibold">
            {dailyBounties.length > 0
              ? `Daily Bounties (${dailyBounties.length})`
              : 'Event Raid Encounter'}
          </h4>
          {dailyBounties.length > 0 ? (
            <div className="divide-y divide-white/[0.06]">
              {dailyBounties.map((q) => (
                <div key={q.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F6E2B3] break-words">{q.title}</p>
                    <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0">
                      +{q.rewardCurrency} {def.currencyName}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                    {q.description}
                  </p>
                  <p className="text-[10px] font-mono text-[#64748B]">
                    Resets midnight · +{q.rewardGold}g · +{q.rewardXp} XP
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#F6E2B3]">{def.raidEncounter.title}</p>
              <p className="text-[11px] text-[#9AA4B2] leading-snug">
                {def.raidEncounter.subtitle}
              </p>
              <p className="text-[10.5px] font-mono text-amber-300">
                +{def.raidEncounter.rewardCurrency} {def.currencyName} · +
                {def.raidEncounter.rewardAetherMarks} Aether Marks
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Exchange Shop Catalog */}
      <div className="space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-[#FDE68A] font-semibold">
            {def.shortLabel} Exchange Rewards
          </h4>
          <span className="text-[10.5px] font-mono text-[#8892A0]">
            Click weapons or pets to inspect in Codex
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
                title={weaponTpl ? getEquipmentTooltipText(weaponTpl) : undefined}
                className="rounded-xl bg-[#131823] border border-white/12 p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-cyan-300 uppercase truncate">
                      {rew.badgeLabel}
                      {rew.classTag ? ` · ${rew.classTag}` : ''}
                    </span>
                    <span className="font-bold text-[#FDE68A] shrink-0">
                      {rew.costCurrency} {def.currencyName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 min-w-0">
                    {spriteKey && (
                      <div className="w-11 h-11 rounded-lg bg-[#0B0F17] border border-white/10 flex items-center justify-center shrink-0">
                        <PixelSprite sprite={spriteKey} size={34} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h5 className="text-xs sm:text-sm font-bold text-[#F6E2B3] leading-snug break-words">
                        {rew.name}
                      </h5>
                      <p className="text-[11px] text-[#8892A0] leading-snug break-words">
                        {rew.subtitle}
                      </p>
                    </div>
                  </div>

                  {weaponTpl?.mythicAbility && (
                    <p className="pt-2 border-t border-white/[0.08] text-[10.5px] text-[#CBD5E1] leading-snug break-words">
                      <strong className="text-cyan-300">{weaponTpl.mythicAbility.title}:</strong>{' '}
                      {weaponTpl.mythicAbility.description}
                    </p>
                  )}

                  {petDef && (
                    <p className="pt-2 border-t border-white/[0.08] text-[10.5px] text-[#9AA4B2] leading-snug break-words">
                      <strong className="text-emerald-300">{petDef.rarity} {petDef.role}:</strong>{' '}
                      {petDef.lore}
                    </p>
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
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0B0F17] hover:bg-[#172336] border border-white/12 text-[11px] font-mono text-sky-300 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Compass className="w-3 h-3 shrink-0" />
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
