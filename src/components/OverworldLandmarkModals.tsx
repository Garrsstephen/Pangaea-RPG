import { useState } from 'react';
import { Compass, RotateCcw, Shield, Skull, X } from '@/src/components/LucideIcons';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_ZONES,
  CAMPAIGN_ZONES_BY_ID,
  DEFAULT_STARTING_ZONE_ID,
  checkTierTravelGate,
  resolveCampaignZone,
  type CampaignActId,
  type CampaignZoneDef,
} from '../data/campaignZonesData';
import {
  SAFE_TOWNS,
  SHRINE_BLESSING_CATALOG,
  SafeTownDef,
  WANDERING_PEDDLER_STOCK,
  buildGauntletEncounterSpec,
  getActiveShrineRemainingSec,
  getGauntletBossTemplateFallback,
  resolveSafeTownId,
} from '../data/explorationGauntletData';
import { ENEMY_BESTIARY, STATUS_EFFECT_CATALOG } from '../data/combatData';
import { ASCENSION_UNLOCK_LEVEL, getEffectiveAscensionId } from '../data/ascensionData';
import {
  RAID_BOSSES,
  RAID_INTENSITY_CONFIG,
  RAID_INTENSITY_ORDER,
  scaleRaidBossForTier,
} from '../data/raidData';
import {
  getZoneSummonableRoster,
  type PadBossOption,
  type PadRaidOption,
} from '../data/summoningPadData';
import { CAMPAIGN_QUESTS, VAN_HELSING_BLOOD_MAGE_QUEST, ZONE_QUEST_NPCS_BY_ID } from '../data/questData';
import {
  ActiveShrineBuffs,
  ActivityLoadoutId,
  CaravanAmbushState,
  GauntletRunState,
  HeroBuildState,
  RaidConsumableTier,
  RaidIntensity,
  ShrineBuffId,
  SummonedPadOccupant,
  WanderingMerchantState,
} from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';
import { BIOMES } from '../data/worldData';
import type { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import {
  PixelAmbushWagonIcon,
  PixelAstralSpireIcon,
  PixelBuffAuraIcon,
  PixelCheckSealIcon,
  PixelCrownIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelExitGateIcon,
  PixelGoldCoinIcon,
  PixelHeartVitalIcon,
  PixelLockPadlockIcon,
  PixelLootChestIcon,
  PixelObeliskMonolithIcon,
  PixelPeddlerWagonIcon,
  PixelResetCompassIcon,
  PixelRuneCrestIcon,
  PixelScrollQuillIcon,
  PixelShieldGuardIcon,
  PixelShrineStatueIcon,
  PixelSkillRoleIcon,
  PixelSoulFlameIcon,
  PixelStoreStallIcon,
  PixelStygianRiftIcon,
  PixelTimerHourglassIcon,
  PixelTownHallCrestIcon,
} from './PixelUiIcons';

// =============================================================================
// 64-BIT PIXEL EMBLEMS FOR LANDMARKS, SHRINES, TOWNS, MERCHANTS & ASTRAL SPIRE
// =============================================================================

export function ShrineSvg64({ className = 'w-12 h-12 shrink-0', onCooldown = false }: { className?: string; onCooldown?: boolean }) {
  return <PixelShrineStatueIcon className={className} onCooldown={onCooldown} />;
}

export function ObeliskSvg64({ className = 'w-12 h-12 shrink-0', activated = false }: { className?: string; activated?: boolean }) {
  return <PixelObeliskMonolithIcon className={className} activated={activated} />;
}

export function TownBannerSvg64({ className = 'w-12 h-12 shrink-0' }: { className?: string }) {
  return <PixelTownHallCrestIcon className={className} />;
}

export function PeddlerCartSvg64({ className = 'w-12 h-12 shrink-0' }: { className?: string }) {
  return <PixelPeddlerWagonIcon className={className} />;
}

export function CaravanAmbushSvg64({ className = 'w-12 h-12 shrink-0' }: { className?: string }) {
  return <PixelAmbushWagonIcon className={className} />;
}

export function AstralSpireSvg64({ className = 'w-12 h-12 shrink-0' }: { className?: string }) {
  return <PixelAstralSpireIcon className={className} />;
}

function getTownSupplySprite(
  id: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune'
): SpriteKey {
  switch (id) {
    case 'potion':
      return 'item_health_potion';
    case 'mana':
      return 'item_mana_potion';
    case 'cleansing':
      return 'item_cleansing_potion';
    case 'view_potion':
      return 'item_view_potion';
    case 'torch':
      return 'item_torch';
    case 'boss_rune':
    default:
      return 'item_boss_rune';
  }
}

function getPeddlerOfferSprite(item: (typeof WANDERING_PEDDLER_STOCK)[number]): SpriteKey {
  if (item.skinId) return item.skinId as SpriteKey;
  switch (item.kind) {
    case 'view_potion':
      return 'item_view_potion';
    case 'cleansing_potion':
      return 'item_cleansing_potion';
    case 'raid_rune_t5':
      return 'item_raid_rune';
    case 'boss_rune':
    default:
      return 'item_boss_rune';
  }
}

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// =============================================================================
// 1. ASTRAL & MYTHIC SHRINE BLESSING MODAL
// =============================================================================

export function ShrineChoiceModal({
  shrineLabel,
  nodeId,
  hero,
  shrineCooldownUntil,
  activeShrineBuffs,
  nowMs,
  onActivateBlessing,
  onClose,
}: {
  shrineLabel: string;
  nodeId: string;
  hero: HeroBuildState;
  shrineCooldownUntil?: number;
  activeShrineBuffs: ActiveShrineBuffs;
  nowMs: number;
  onActivateBlessing: (nodeId: string, buffId: ShrineBuffId) => void;
  onClose: () => void;
}) {
  const shrineCooldownLeftSec =
    shrineCooldownUntil && shrineCooldownUntil > nowMs
      ? Math.ceil((shrineCooldownUntil - nowMs) / 1000)
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="rpg-frame-bronze w-full max-w-2xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ShrineSvg64 className="w-14 h-14 shrink-0" onCooldown={shrineCooldownLeftSec > 0} />
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Astral &amp; Mythic Shrine · Vitals Restored
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] break-words">{shrineLabel}</h2>
              <p className="text-xs text-[#C8BEB4]">
                Your HP, Resource, and respawn anchor are restored. Offer a tithe for a 10-minute Shrine Blessing.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Shrine Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {shrineCooldownLeftSec > 0 && (
          <div className="rounded-xl bg-[#1E293B]/60 border border-[#38BDF8]/40 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <span className="text-[#BAE6FD] font-semibold">
              This Shrine’s ley-basin is recharging its cooldown ring.
            </span>
            <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
              {formatCountdown(shrineCooldownLeftSec)}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {SHRINE_BLESSING_CATALOG.map((spec) => {
            const activeLeft = getActiveShrineRemainingSec(activeShrineBuffs, spec.id, nowMs);
            const goldShort = Boolean(spec.goldCost && hero.gold < spec.goldCost);
            const hpTooLow = Boolean(spec.hpSacrificePct && hero.hp <= 1);
            const disabled = shrineCooldownLeftSec > 0 || goldShort || hpTooLow;

            return (
              <div
                key={spec.id}
                className="rpg-frame-stone rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderColor: activeLeft > 0 ? spec.accentHex : undefined }}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#F5F1ED]" style={{ color: spec.accentHex }}>
                      {spec.name}
                    </h3>
                    {activeLeft > 0 && (
                      <span className="text-[11px] font-mono font-bold text-[#34D399] tabular-nums inline-flex items-center gap-1">
                        <PixelTimerHourglassIcon className="w-3.5 h-3.5 shrink-0" /> Active {formatCountdown(activeLeft)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#E2DBD4]">{spec.effectSummary}</p>
                  <p className="text-[11px] font-mono text-[#A69C96]">{spec.subtitle}</p>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onActivateBlessing(nodeId, spec.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border shrink-0 transition-colors ${
                    disabled
                      ? 'bg-[#171314] border-white/10 text-[#6B625D] cursor-not-allowed'
                      : 'rpg-btn-gold cursor-pointer'
                  }`}
                >
                  Offer {spec.costLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. SAFE-ZONE TOWN MODAL (INN, QUEST GIVER & MERCHANT SHOP)
// =============================================================================

export function TownSafeZoneModal({
  town,
  hero,
  onRestAtInn,
  onBuyTownItem,
  onOpenZoneQuest,
  onOpenCampaignQuests,
  onOpenSpellShop,
  onClose,
}: {
  town: SafeTownDef;
  hero: HeroBuildState;
  onRestAtInn: (townName: string) => void;
  onBuyTownItem: (itemKind: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune', cost: number) => void;
  onOpenZoneQuest: (zoneQuestId: string) => void;
  onOpenCampaignQuests: () => void;
  onOpenSpellShop: () => void;
  onClose: () => void;
}) {
  const [restFeedback, setRestFeedback] = useState<string | null>(null);
  const zoneQuestDef = town.questNpcId && town.questNpcId !== 'van_helsing' ? ZONE_QUEST_NPCS_BY_ID[town.questNpcId] : null;
  const campaignQuest = town.campaignQuestFocus
    ? town.campaignQuestFocus === 'quest_t7_van_helsing_blood_mage'
      ? VAN_HELSING_BLOOD_MAGE_QUEST
      : CAMPAIGN_QUESTS.find((q) => q.id === town.campaignQuestFocus)
    : undefined;

  const townSupplies: {
    id: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune';
    name: string;
    desc: string;
    cost: number;
    owned: number;
  }[] = [
    { id: 'potion', name: 'Health Potion', desc: 'Restores 50% HP inside or outside combat.', cost: 40, owned: hero.potions ?? 0 },
    { id: 'mana', name: 'Mana / Spirit Draft', desc: 'Restores 55% Class Resource.', cost: 45, owned: hero.manaPotions ?? 0 },
    { id: 'cleansing', name: 'Cleansing Potion', desc: 'Purges all active debuffs (Burn, Blind, Armor Break, Poison, Maim).', cost: 85, owned: hero.cleansingPotions ?? 0 },
    { id: 'view_potion', name: 'Hawk-Eye Elixir', desc: '+2 Fog-of-War View Distance for 3 min.', cost: 80, owned: hero.viewDistancePotions ?? 0 },
    { id: 'torch', name: 'Storm-Oil Torch', desc: '+1 View Distance & illuminates night patrols.', cost: 35, owned: hero.torches ?? 0 },
    { id: 'boss_rune', name: 'Regional Boss Rune', desc: 'Summons an elite biome boss onto the overworld.', cost: 340, owned: hero.bossRunes ?? 0 },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="rpg-frame-bronze w-full max-w-3xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TownBannerSvg64 className="w-14 h-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#34D399]">
                Safe Zone Sanctuary · Zero Monster Spawns
              </p>
              <h2 className="text-lg sm:text-2xl font-bold text-[#F6E2B3] break-words">
                {town.name}
              </h2>
              <p className="text-xs text-[#C8BEB4]">{town.subtitle} — {BIOMES[town.biomeId]?.countryLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Leave Town"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#D6CEC6] bg-[#161213] border border-white/10 rounded-xl px-3.5 py-2.5">
          {town.loreSummary}
        </p>

        {/* Hearth & NPC Quest Givers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rpg-frame-stone rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#F59E0B] inline-flex items-center gap-1.5">
                <PixelHeartVitalIcon className="w-4 h-4 shrink-0" /> Town Hearth &amp; Inn
              </span>
              <span className="text-[11px] font-mono text-[#34D399]">Free Sanctuary</span>
            </div>
            <p className="text-xs text-[#E2DBD4]">
              <strong className="text-[#F6E2B3]">{town.innkeeperName}</strong> tends the hearthfire. Resting restores 100% HP &amp; Resource and clears overworld afflictions.
            </p>
            <button
              type="button"
              onClick={() => {
                onRestAtInn(town.name);
                setRestFeedback(`Rested at ${town.name}: 100% HP & Resource restored.`);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl rpg-btn-sage text-xs font-bold cursor-pointer"
            >
              Rest at {town.name} Inn (100% Restore)
            </button>
            {restFeedback && (
              <p className="text-[11px] font-mono text-[#6EE7B7] flex items-center gap-1">
                <PixelCheckSealIcon className="w-3.5 h-3.5 shrink-0" /> {restFeedback}
              </p>
            )}
          </div>

          <div className="rpg-frame-stone rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8] inline-flex items-center gap-1.5">
                <PixelScrollQuillIcon className="w-4 h-4 shrink-0" /> Town Quest Giver
              </span>
              <span className="text-[11px] font-mono text-[#C8BEB4]">{town.questNpcName}</span>
            </div>
            {zoneQuestDef ? (
              <>
                <p className="text-xs text-[#E2DBD4] line-clamp-2">{zoneQuestDef.greeting}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenZoneQuest(zoneQuestDef.id);
                    }}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl rpg-btn-gold text-xs font-bold cursor-pointer"
                  >
                    Speak with {zoneQuestDef.npcName}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCampaignQuests();
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1D1819] border border-white/15 hover:border-[#D4A24C]/50 text-xs font-semibold text-[#E2DBD4] cursor-pointer"
                  >
                    Quests
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-[#E2DBD4]">
                  {campaignQuest?.description ?? 'Consult regional Guild Envoys and bounty boards.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCampaignQuests();
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl rpg-btn-gold text-xs font-bold cursor-pointer"
                >
                  Open Town Quest Ledger
                </button>
              </>
            )}
          </div>
        </div>

        {/* Town Merchant & Regional Skill Archive */}
        <div className="rpg-frame-stone rounded-xl p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#F6E2B3] inline-flex items-center gap-1.5">
                <PixelStoreStallIcon className="w-4 h-4 shrink-0" /> {town.merchantName} — Town Provisioner
              </h3>
              <p className="text-[11px] text-[#A69C96]">
                Gold Purse: <span className="font-mono font-bold text-[#FBBF24] tabular-nums">{hero.gold.toLocaleString()} G</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSpellShop();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#271C3A] hover:bg-[#352550] border border-[#A855F7]/50 text-xs font-bold text-[#E9D5FF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PixelEncyclopaediaIcon className="w-4 h-4 shrink-0" /> Regional Spell &amp; Skill Archive
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {townSupplies.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#141011] border border-white/10 p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
                    <PixelSprite sprite={getTownSupplySprite(item.id)} size={26} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F5F1ED]">
                      {item.name} <span className="font-mono text-[10px] text-[#A69C96]">({item.owned} owned)</span>
                    </p>
                    <p className="text-[11px] text-[#B5AAA4] leading-snug">{item.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hero.gold < item.cost}
                  onClick={() => onBuyTownItem(item.id, item.cost)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold font-mono shrink-0 tabular-nums border ${
                    hero.gold < item.cost
                      ? 'bg-[#171314] border-white/10 text-[#6B625D] cursor-not-allowed'
                      : 'rpg-btn-gold cursor-pointer'
                  }`}
                >
                  {item.cost} G
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2B. TOWN INNKEEPER & PROVISIONER NPC MODALS (INSIDE WALKABLE TOWNS)
// =============================================================================

export function TownInnkeeperModal({
  town,
  hero,
  onRestAtInn,
  onClose,
}: {
  town: SafeTownDef;
  hero: HeroBuildState;
  onRestAtInn: (townName: string) => void;
  onClose: () => void;
}) {
  const [restFeedback, setRestFeedback] = useState<string | null>(null);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze w-full max-w-lg rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TownBannerSvg64 className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-[#F59E0B]">
                {town.name} Hearth &amp; Inn · Free Sanctuary
              </p>
              <h2 className="text-lg font-bold text-[#F6E2B3] break-words">
                {town.innkeeperName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Inn Dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#E2DBD4] bg-[#161213] border border-white/10 rounded-xl px-3.5 py-2.5 leading-relaxed">
          “Welcome inside the walls of {town.name}. Warm yourself by the hearth—resting here restores 100% HP and Class Resource, purges all afflictions, and saves your journey.”
        </p>

        <div className="flex items-center justify-between text-xs font-mono text-[#C8BEB4] px-1 tabular-nums">
          <span>
            Current HP: <strong className="text-[#F5F1ED]">{hero.hp}</strong> / {hero.maxHp}
          </span>
          <span>
            Afflictions:{' '}
            <strong className="text-[#6EE7B7]">
              {(hero.overworldAfflictions ?? []).length}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onRestAtInn(town.name);
            setRestFeedback(`Rested at ${town.name}: 100% HP & Resource restored and saved.`);
          }}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl rpg-btn-sage text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <PixelHeartVitalIcon className="w-4 h-4 shrink-0" />
          <span>Rest at Hearth (100% Restore &amp; Save)</span>
        </button>

        {restFeedback && (
          <p className="text-[11px] font-mono text-[#6EE7B7] flex items-center gap-1.5">
            <PixelCheckSealIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{restFeedback}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export function TownProvisionerModal({
  town,
  hero,
  onBuyTownItem,
  onOpenSpellShop,
  onClose,
}: {
  town: SafeTownDef;
  hero: HeroBuildState;
  onBuyTownItem: (
    itemKind: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune',
    cost: number
  ) => void;
  onOpenSpellShop: () => void;
  onClose: () => void;
}) {
  const townSupplies: {
    id: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune';
    name: string;
    desc: string;
    cost: number;
    owned: number;
  }[] = [
    { id: 'potion', name: 'Health Potion', desc: 'Restores 50% HP inside or outside combat.', cost: 40, owned: hero.potions ?? 0 },
    { id: 'mana', name: 'Mana / Spirit Draft', desc: 'Restores 55% Class Resource.', cost: 45, owned: hero.manaPotions ?? 0 },
    { id: 'cleansing', name: 'Cleansing Potion', desc: 'Purges all active debuffs (Burn, Blind, Armor Break, Poison, Maim).', cost: 85, owned: hero.cleansingPotions ?? 0 },
    { id: 'view_potion', name: 'Hawk-Eye Elixir', desc: '+2 Fog-of-War View Distance for 3 min.', cost: 80, owned: hero.viewDistancePotions ?? 0 },
    { id: 'torch', name: 'Storm-Oil Torch', desc: '+1 View Distance & illuminates night patrols.', cost: 35, owned: hero.torches ?? 0 },
    { id: 'boss_rune', name: 'Regional Boss Rune', desc: 'Summons an elite biome boss onto the overworld.', cost: 340, owned: hero.bossRunes ?? 0 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze w-full max-w-2xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TownBannerSvg64 className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-[#D4A24C]">
                {town.name} Market · Town Provisioner
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] break-words">
                {town.merchantName}
              </h2>
              <p className="text-xs text-[#A69C96] tabular-nums">
                Gold Purse:{' '}
                <strong className="font-mono text-[#FBBF24]">
                  {hero.gold.toLocaleString()} G
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Leave Market"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {townSupplies.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#141011] border border-white/10 p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
                  <PixelSprite sprite={getTownSupplySprite(item.id)} size={26} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F5F1ED]">
                    {item.name}{' '}
                    <span className="font-mono text-[10px] text-[#A69C96] tabular-nums">
                      ({item.owned} owned)
                    </span>
                  </p>
                  <p className="text-[11px] text-[#B5AAA4] leading-snug">{item.desc}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={hero.gold < item.cost}
                onClick={() => onBuyTownItem(item.id, item.cost)}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold font-mono shrink-0 tabular-nums border ${
                  hero.gold < item.cost
                    ? 'bg-[#171314] border-white/10 text-[#6B625D] cursor-not-allowed'
                    : 'rpg-btn-gold cursor-pointer'
                }`}
              >
                {item.cost} G
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
          <p className="text-[11px] text-[#A69C96]">
            Looking for regional scrolls or pets? Visit the Arcane Scriptorium across the plaza.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSpellShop();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#271C3A] hover:bg-[#352550] border border-[#A855F7]/50 text-xs font-bold text-[#E9D5FF] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <PixelEncyclopaediaIcon className="w-4 h-4 shrink-0" /> Spell Shop
          </button>
        </div>
      </div>
    </div>
  );
}

export function TownWaystoneModal({
  currentTown,
  discoveredTownIds,
  onTeleportToTown,
  onExitToOverworld,
  onOpenCampaignWaypoints,
  onClose,
}: {
  currentTown: SafeTownDef;
  discoveredTownIds: string[];
  onTeleportToTown: (townId: string) => void;
  onExitToOverworld: () => void;
  onOpenCampaignWaypoints?: () => void;
  onClose: () => void;
}) {
  const discoveredSet = new Set([
    'town_londinium',
    ...discoveredTownIds.map((id) => resolveSafeTownId(id)),
  ]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze w-full max-w-3xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#0A1F26] border border-teal-400/50 flex items-center justify-center shrink-0">
              <PixelStygianRiftIcon className="w-9 h-9" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-teal-300 uppercase tracking-wider">
                Astral Town Waystone · Instant Fast Travel
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] break-words">
                Sanctuary Network ({discoveredSet.size}/{SAFE_TOWNS.length} Discovered)
              </h2>
              <p className="text-xs text-[#A69C96]">
                Channel the Waystone inside <strong className="text-[#F6E2B3]">{currentTown.name}</strong> to warp instantaneously between discovered regional Safe Towns.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Waystone"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SAFE_TOWNS.map((t) => {
            const isHere = t.id === currentTown.id;
            const isDiscovered = discoveredSet.has(t.id);
            const biomeMeta = BIOMES[t.biomeId];
            return (
              <div
                key={t.id}
                className={`rounded-xl p-3 border flex items-center justify-between gap-2.5 ${
                  isHere
                    ? 'bg-[#0C2621] border-teal-400/70'
                    : isDiscovered
                      ? 'bg-[#121620] border-[#D4A24C]/35'
                      : 'bg-[#0C0E14] border-white/10 opacity-60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-bold text-[#F5F1ED] truncate">{t.name}</p>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-teal-300">
                      T{biomeMeta?.tierRange?.[0] ?? 1}–{biomeMeta?.tierRange?.[1] ?? 10}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B5AAA4] truncate">
                    {biomeMeta?.countryLabel ?? t.subtitle} · ({t.centerX}, {t.centerY})
                  </p>
                </div>

                {isHere ? (
                  <span className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 border border-teal-400/50 text-[10px] font-mono font-bold text-teal-200 shrink-0">
                    Current
                  </span>
                ) : isDiscovered ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTeleportToTown(t.id);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-gold text-[11px] font-mono font-bold shrink-0 cursor-pointer"
                  >
                    Teleport
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-[10px] font-mono text-[#7C8594] shrink-0">
                    <PixelLockPadlockIcon className="w-3 h-3" /> Uncharted
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <p className="text-[11px] text-[#A69C96]">
            Discover new Towns and Zone Waypoints across Acts I–XVI &amp; Iceland Sanctuary to attune instant travel permanently.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenCampaignWaypoints && (
              <button
                type="button"
                onClick={onOpenCampaignWaypoints}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B2230] hover:bg-[#113144] border border-sky-400/60 text-xs font-bold text-sky-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4 shrink-0" /> Campaign Waypoints
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onExitToOverworld();
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0A2622] hover:bg-[#0F3530] border border-teal-400/60 text-xs font-bold text-teal-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <PixelExitGateIcon className="w-4 h-4 shrink-0" /> Enter Adjacent Zone
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2D. POE2-STYLE CAMPAIGN WAYPOINTS & INTERCONNECTED ZONE NAVIGATOR MODAL
// =============================================================================

export function CampaignWaypointsModal({
  hero,
  devModeActive = false,
  activeZoneId,
  activeTownId,
  discoveredZoneIds,
  discoveredTownIds,
  heroTier,
  heroLevel = 1,
  unlockedAct = 1,
  completedDungeonIds = [],
  acquiredProgressionKeys = [],
  orinZodiacUnlocked = false,
  icelandThingvellirUnlocked = false,
  defeatedBossIds,
  onTravelToZone,
  onTravelToTown,
  onClose,
}: {
  hero?: HeroBuildState;
  devModeActive?: boolean;
  activeZoneId: string | null;
  activeTownId: string | null;
  discoveredZoneIds: string[];
  discoveredTownIds: string[];
  heroTier: number;
  heroLevel?: number;
  unlockedAct?: number;
  completedDungeonIds?: string[];
  acquiredProgressionKeys?: string[];
  orinZodiacUnlocked?: boolean;
  icelandThingvellirUnlocked?: boolean;
  defeatedBossIds: string[];
  onTravelToZone: (zoneId: string, forceFresh?: boolean) => void;
  onTravelToTown: (townId: string) => void;
  onClose: () => void;
}) {
  const currentZone = activeZoneId ? resolveCampaignZone(activeZoneId) : null;
  const [selectedAct, setSelectedAct] = useState<CampaignActId | 'iceland'>(
    currentZone?.isMilestoneSanctuary ? 'iceland' : currentZone?.act ?? 1
  );

  const discoveredZoneSet = new Set([
    DEFAULT_STARTING_ZONE_ID,
    ...discoveredZoneIds.map((id) => resolveCampaignZone(id).id),
  ]);
  const discoveredTownSet = new Set([
    'town_londinium',
    ...discoveredTownIds.map((id) => resolveSafeTownId(id)),
  ]);
  const completedDungeonSet = new Set(completedDungeonIds);
  const acquiredKeySet = new Set(acquiredProgressionKeys);
  const icelandUnlocked = icelandThingvellirUnlocked || heroLevel >= ASCENSION_UNLOCK_LEVEL;
  if (icelandUnlocked) {
    discoveredZoneSet.add('zone_iceland_thingvellir');
    discoveredTownSet.add('town_thingvellir');
  }

  const adjacentZoneIds = new Set<string>(
    (currentZone?.exits ?? []).filter((e) => e.targetKind === 'zone').map((e) => e.targetId)
  );
  const selectedActDef =
    selectedAct === 'iceland' ? null : CAMPAIGN_ACTS.find((a) => a.act === selectedAct) ?? null;
  const zonesInAct =
    selectedAct === 'iceland'
      ? CAMPAIGN_ZONES.filter((z) => z.isMilestoneSanctuary)
      : CAMPAIGN_ZONES.filter((z) => z.act === selectedAct && !z.isMilestoneSanctuary);
  const townsInAct = SAFE_TOWNS.filter((t) =>
    zonesInAct.some((z) => z.townHubId === t.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze w-full max-w-5xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#091D2C] border border-sky-400/60 flex items-center justify-center shrink-0">
              <Compass className="w-7 h-7 text-sky-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-sky-300 uppercase tracking-wider">
                Pangaea Campaign Waypoints · Acts I–XVI &amp; Iceland Sanctuary
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] break-words tabular-nums">
                World Sub-Zones ({discoveredZoneSet.size}/{CAMPAIGN_ZONES.length} Charted · Act {Math.min(16, unlockedAct)}/16)
              </h2>
              <p className="text-xs text-[#A69C96]">
                Warp to discovered sub-zones, regional hubs, Orin&apos;s Astral Archive (Act 9), or Thingvellir Rift (Lv.{ASCENSION_UNLOCK_LEVEL}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Campaign Waypoints"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Act I - XVI + Iceland Lv.250 Selector */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
          {CAMPAIGN_ACTS.map((act) => {
            const active = selectedAct === act.act;
            const actUnlocked = act.act <= unlockedAct || zonesInAct.some((z) => discoveredZoneSet.has(z.id));
            return (
              <button
                key={act.act}
                type="button"
                onClick={() => setSelectedAct(act.act)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2A2013] border-[#D4A24C] text-[#FDE68A]'
                    : act.act <= unlockedAct
                      ? 'bg-[#141117] border-white/15 text-[#E5DDD5] hover:border-white/35'
                      : actUnlocked
                        ? 'bg-[#121016] border-white/10 text-[#B5AAA4] hover:border-white/30'
                        : 'bg-[#0E0D11] border-white/5 text-[#7A716C] hover:border-white/20'
                }`}
              >
                Act {act.act} · <span className="text-[10px] opacity-80">{act.title}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedAct('iceland')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
              selectedAct === 'iceland'
                ? 'bg-[#0F262C] border-teal-400 text-teal-100'
                : icelandUnlocked
                  ? 'bg-[#0D1A20] border-teal-500/45 text-teal-200 hover:border-teal-300'
                  : 'bg-[#101218] border-white/10 text-[#8D96A5] hover:border-white/25'
            }`}
          >
            {icelandUnlocked ? '★ Iceland Lv.250' : '🔒 Iceland Lv.250'}
          </button>
        </div>

        {/* Selected Act / Milestone Narrative Header */}
        {selectedActDef ? (
          <div className="rounded-xl border border-[#D4A24C]/30 bg-[#121118] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#F6E2B3]">
                  Act {selectedActDef.act}: {selectedActDef.title}
                </span>
                <span className="text-[10px] font-mono text-amber-300/90">
                  {selectedActDef.tierRange} · Hub: {selectedActDef.mainHubName}
                </span>
                {selectedActDef.isSystemUnlockAct && (
                  <span className="px-1.5 py-0.5 rounded bg-purple-950/80 border border-purple-400/50 text-[10px] font-mono text-purple-200">
                    Zodiac System Act
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#C8BEB4] leading-snug">{selectedActDef.narrativeArc}</p>
            </div>
            <div className="text-right shrink-0 space-y-0.5">
              <p className="text-[10px] font-mono text-rose-300">
                Climax: {selectedActDef.climaxBossName} ({selectedActDef.climaxRealmName})
              </p>
              <p className="text-[10px] font-mono text-emerald-300/90">{selectedActDef.unlocksText}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-teal-400/40 bg-[#0D1A21] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5 min-w-0 flex-1">
              <p className="font-bold text-teal-200">
                Special Milestone Sanctuary: Iceland (Automatic Level {ASCENSION_UNLOCK_LEVEL} Unlock)
              </p>
              <p className="text-[11px] text-slate-300 leading-snug">
                Standalone sanctuary island. Visit Thingvellir &amp; The Geyser Forge to split your class at the Tectonic Rift, awakening Ascension Classes before entering the Americas.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono font-bold shrink-0 ${
                icelandUnlocked
                  ? 'bg-emerald-950/75 border-emerald-400/55 text-emerald-200'
                  : 'bg-black/40 border-white/15 text-amber-300'
              }`}
            >
              {icelandUnlocked ? 'Unlocked ✓' : `Hero Lv.${heroLevel}/${ASCENSION_UNLOCK_LEVEL}`}
            </span>
          </div>
        )}

        {/* Town Hubs in Selected Act */}
        {townsInAct.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-teal-300">
              Regional Safe Town Hubs
            </p>
            <div className="flex flex-wrap gap-2">
              {townsInAct.map((town) => {
                const isHere = activeTownId === town.id;
                const unlocked =
                  discoveredTownSet.has(town.id) ||
                  zonesInAct.some((z) => z.townHubId === town.id && discoveredZoneSet.has(z.id));
                const townGate =
                  hero && town.id !== 'town_londinium'
                    ? checkTierTravelGate(hero, { targetTownId: town.id, devModeActive })
                    : { allowed: true, requiredTier: 1, requiredAct: 1 };
                const isTownLocked =
                  (selectedAct === 'iceland' && !icelandUnlocked) || !townGate.allowed;
                return (
                  <button
                    key={town.id}
                    type="button"
                    disabled={isTownLocked}
                    title={isTownLocked ? townGate.blockedReason : undefined}
                    onClick={() => {
                      onClose();
                      onTravelToTown(town.id);
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                      isTownLocked
                        ? 'bg-[#0D0F14] border-white/10 text-[#6F7887] cursor-not-allowed'
                        : isHere
                          ? 'bg-[#0C2621] border-teal-400 text-teal-200 cursor-pointer'
                          : unlocked
                            ? 'bg-[#0F1E22] hover:bg-[#152B30] border-teal-500/45 text-[#E2DBD4] cursor-pointer'
                            : 'bg-[#12151C] hover:bg-[#19202B] border-white/15 text-[#A69C96] cursor-pointer'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                    <span>{town.name}</span>
                    <span className="text-[10px] font-mono text-teal-300/80">
                      {isHere
                        ? 'Here'
                        : isTownLocked
                          ? `Locked · T${townGate.requiredTier}+`
                          : town.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-Zones in Selected Act / Milestone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {zonesInAct.map((zone) => {
            const isHere = currentZone?.id === zone.id && !activeTownId;
            const isDiscovered = discoveredZoneSet.has(zone.id);
            const isAdjacent = adjacentZoneIds.has(zone.id);
            const isDungeonCleared = Boolean(zone.dungeonId && completedDungeonSet.has(zone.dungeonId));
            const hasKey = Boolean(zone.progressionKeyName && acquiredKeySet.has(zone.progressionKeyName));
            const isOrinArchiveZone = zone.id === 'zone_act9_shiretoko';
            const bossesCleared = zone.bossEnemyIds.filter((b) => defeatedBossIds.includes(b)).length;
            const milestoneLocked = Boolean(zone.isMilestoneSanctuary && !icelandUnlocked);
            const travelGate = hero
              ? checkTierTravelGate(hero, { targetZoneId: zone.id, devModeActive })
              : null;
            const canWarp =
              !milestoneLocked &&
              (travelGate
                ? travelGate.allowed && (isDiscovered || isAdjacent || zone.act <= unlockedAct || heroTier >= travelGate.requiredTier)
                : isDiscovered || isAdjacent || zone.act <= unlockedAct || heroTier >= zone.minTier);

            return (
              <div
                key={zone.id}
                className={`rounded-xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                  isHere
                    ? 'bg-[#1D1810] border-[#D4A24C]'
                    : isDiscovered || isAdjacent
                      ? 'bg-[#13141C] border-white/15'
                      : 'bg-[#0E0F15] border-white/10 opacity-85'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {zone.subZoneIndex && (
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            SZ{zone.subZoneIndex}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-[#F6E2B3] truncate">{zone.name}</h3>
                        <span
                          className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border"
                          style={{
                            color: zone.accentHex,
                            borderColor: `${zone.accentHex}66`,
                            backgroundColor: `${zone.accentHex}18`,
                          }}
                        >
                          T{zone.minTier}
                          {zone.maxTier > zone.minTier ? `–${zone.maxTier}` : ''}
                        </span>
                        {zone.climaxRealmId && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-400/50 text-rose-200">
                            Act Climax Portal
                          </span>
                        )}
                        {isOrinArchiveZone && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-950/80 border border-purple-400/50 text-purple-200">
                            {orinZodiacUnlocked ? 'Orin · Zodiac Unlocked ✓' : 'NPC: Orin (Star-Bell)'}
                          </span>
                        )}
                        {zone.isPeaceful && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/50 text-emerald-200">
                            Sanctuary
                          </span>
                        )}
                      </div>
                      {zone.questTitle ? (
                        <p className="text-[11px] font-mono text-sky-200/90 mt-0.5">
                          Quest: {zone.questTitle}
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#C8BEB4]">{zone.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#9E948E] leading-snug">{zone.loreBlurb}</p>

                  {zone.dungeonName && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          isDungeonCleared
                            ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                            : 'bg-black/35 border-white/10 text-amber-200'
                        }`}
                      >
                        Dungeon: {zone.dungeonName} {isDungeonCleared ? '✓' : ''}
                      </span>
                      {zone.progressionKeyName && (
                        <span
                          className={`px-1.5 py-0.5 rounded border ${
                            hasKey
                              ? 'bg-amber-950/60 border-amber-400/50 text-amber-200'
                              : 'bg-black/35 border-white/10 text-[#9AA4B2]'
                          }`}
                        >
                          Key: {zone.progressionKeyName} {hasKey ? '✓' : ''}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono text-[#A69C96]">
                    <span>{BIOMES[zone.biomeId]?.countryLabel ?? zone.subtitle}</span>
                    {zone.bossEnemyIds.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Skull className="w-3 h-3" />
                        Bosses: {bossesCleared}/{zone.bossEnemyIds.length}
                      </span>
                    )}
                    {isAdjacent && !isHere && (
                      <span className="text-sky-300 font-bold">Adjacent Gate</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span className="text-[10px] font-mono text-[#8B817C] truncate">
                    Exits: {zone.exits.map((e) => e.label.split('→').pop()?.trim()).slice(0, 2).join(' · ')}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isHere ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onTravelToZone(zone.id, true);
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#231B12] hover:bg-[#322618] border border-[#D4A24C]/60 text-[11px] font-mono font-bold text-[#FDE68A] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Fresh Instance
                      </button>
                    ) : canWarp ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onTravelToZone(zone.id, false);
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg rpg-btn-gold text-[11px] font-mono font-bold cursor-pointer"
                        >
                          Travel
                        </button>
                        <button
                          type="button"
                          title="Enter a freshly generated instance of this zone"
                          onClick={() => {
                            onClose();
                            onTravelToZone(zone.id, true);
                          }}
                          className="min-h-[34px] px-2 py-1 rounded-lg bg-[#1A1822] hover:bg-[#262333] border border-white/15 text-[10px] font-mono text-[#CBD5E1] cursor-pointer"
                        >
                          New
                        </button>
                      </>
                    ) : (
                      <span
                        title={travelGate?.blockedReason}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 text-[10px] font-mono text-[#7C8594]"
                      >
                        <PixelLockPadlockIcon className="w-3 h-3" />
                        {milestoneLocked
                          ? `Lv.${ASCENSION_UNLOCK_LEVEL}`
                          : travelGate?.requiredQuestLabel
                            ? `Quest & T${travelGate.requiredTier}+`
                            : `Act ${zone.act} · T${travelGate?.requiredTier ?? zone.minTier}+`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 3. WANDERING RELIC PEDDLER MODAL
// =============================================================================

export function WanderingPeddlerModal({
  merchant,
  hero,
  nowMs,
  onBuyOffer,
  onClose,
}: {
  merchant: WanderingMerchantState;
  hero: HeroBuildState;
  nowMs: number;
  onBuyOffer: (offerId: string) => void;
  onClose: () => void;
}) {
  const timeRemainingSec = Math.max(0, Math.ceil((merchant.expiresAt - nowMs) / 1000));
  const ownedSkins = new Set(hero.unlockedMerchantSkins ?? []);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="rpg-frame-bronze w-full max-w-2xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PeddlerCartSvg64 className="w-14 h-14 shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#C084FC]">
                  Rare Timed Caravan · {BIOMES[merchant.biomeId]?.countryLabel}
                </p>
                <span className="text-[11px] font-mono text-[#FBBF24] tabular-nums inline-flex items-center gap-1">
                  <PixelTimerHourglassIcon className="w-3.5 h-3.5 shrink-0" /> {formatCountdown(timeRemainingSec)}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] break-words">{merchant.name}</h2>
              <p className="text-xs text-[#C8BEB4]">
                Purse: <span className="font-mono font-bold text-[#FBBF24] tabular-nums">{hero.gold.toLocaleString()} G</span> · Exclusive European garments &amp; astral drafts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Peddler Shop"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {WANDERING_PEDDLER_STOCK.map((item) => {
            const alreadyOwnedSkin = Boolean(item.skinId && ownedSkins.has(item.skinId));
            const boughtThisSpawn = merchant.purchasedIds.includes(item.id);
            const cantAfford = hero.gold < item.goldCost;
            const disabled = alreadyOwnedSkin || boughtThisSpawn || cantAfford;

            return (
              <div
                key={item.id}
                className="rpg-frame-stone rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-[#0D1017] border border-[#D4A24C]/40 flex items-center justify-center shrink-0">
                    <PixelSprite sprite={getPeddlerOfferSprite(item)} size={34} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#F5F1ED]">{item.name}</span>
                      {item.kind === 'skin' && (
                        <span className="text-[10px] font-mono uppercase text-[#C084FC]">Wardrobe</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#B5AAA4]">{item.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onBuyOffer(item.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold font-mono shrink-0 tabular-nums border ${
                    alreadyOwnedSkin || boughtThisSpawn
                      ? 'bg-[#11241B] border-[#34D399]/35 text-[#6EE7B7] cursor-default'
                      : cantAfford
                        ? 'bg-[#171314] border-white/10 text-[#6B625D] cursor-not-allowed'
                        : 'rpg-btn-gold cursor-pointer'
                  }`}
                >
                  {alreadyOwnedSkin ? 'Unlocked' : boughtThisSpawn ? 'Purchased' : `${item.goldCost} G`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 4. CARAVAN AMBUSH EVENT MODAL
// =============================================================================

export function CaravanAmbushModal({
  ambush,
  nowMs,
  onStartAmbushWave,
  onClose,
}: {
  ambush: CaravanAmbushState;
  nowMs: number;
  onStartAmbushWave: () => void;
  onClose: () => void;
}) {
  const timeLeft = Math.max(0, Math.ceil((ambush.expiresAt - nowMs) / 1000));
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="rpg-frame-bronze w-full max-w-lg rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CaravanAmbushSvg64 className="w-14 h-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#F87171]">
                Caravan Ambush · Wave {ambush.wave} of 2
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3]">{ambush.title}</h2>
              <p className="text-xs text-[#C8BEB4] tabular-nums">
                Expires in {formatCountdown(timeLeft)} · {BIOMES[ambush.biomeId]?.countryLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Leave Ambush"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rpg-frame-stone rounded-xl p-3.5 space-y-2 text-xs text-[#E2DBD4]">
          <p>
            Raiders have cornered an unescorted supply convoy! Defeat <strong>2 consecutive waves</strong> without retreating to claim full salvage honors.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px]">
            <span className="text-[#FBBF24] inline-flex items-center gap-1.5 tabular-nums">
              <PixelGoldCoinIcon className="w-4 h-4 shrink-0" /> 2× Gold (+{ambush.goldBounty} G Bounty)
            </span>
            <span className="text-[#38BDF8] inline-flex items-center gap-1">
              <PixelLootChestIcon className="w-3.5 h-3.5 shrink-0" /> Guaranteed Rare+ Gear Drop
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1A1617] border border-white/15 text-xs font-semibold text-[#C8BEB4] cursor-pointer"
          >
            Ignore
          </button>
          <button
            type="button"
            onClick={onStartAmbushWave}
            className="min-h-[44px] px-5 py-2 rounded-xl rpg-btn-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PixelEquipmentIcon className="w-4 h-4 shrink-0" /> Defend Caravan (Wave {ambush.wave}/2)
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 5. SHATTERED GAUNTLET (ASTRAL SPIRE & SANCTUARY BOON MODAL)
// =============================================================================

export type SanctuaryBoonChoice =
  | { kind: 'spring' }
  | { kind: 'blessing'; stat: 'damagePct' | 'dodgePct' | 'maxWardPct' }
  | { kind: 'gamble' };

export function ShatteredGauntletModal({
  hero,
  devModeActive = false,
  runState,
  onStartNewRun,
  onFightCurrentFloor,
  onChooseSanctuaryBoon,
  onAbandonRun,
  onClose,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
}: {
  hero: HeroBuildState;
  devModeActive?: boolean;
  runState: GauntletRunState | null;
  onStartNewRun: (startFloor?: number) => void;
  onFightCurrentFloor: () => void;
  onChooseSanctuaryBoon: (choice: SanctuaryBoonChoice) => void;
  onAbandonRun: () => void;
  onClose: () => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
}) {
  const [selectedBlessingStat, setSelectedBlessingStat] = useState<'damagePct' | 'dodgePct' | 'maxWardPct'>('damagePct');
  const highestFloor = Math.max(hero.gauntletHighestFloor ?? 0, runState?.active ? Math.max(0, runState.floor - 1) : 0);
  const currentFloor = runState?.active ? runState.floor : 1;
  const isAscended = Boolean(getEffectiveAscensionId(hero));
  const isInfiniteUnlocked = Boolean(devModeActive || (hero.tier >= 10 && hero.level >= 250));
  const spec = buildGauntletEncounterSpec(currentFloor, { isAscended });
  const bossTpl = spec.isBossFloor ? ENEMY_BESTIARY[spec.enemyId] ?? getGauntletBossTemplateFallback(spec.enemyId) : null;
  const carryover = runState?.carryover;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="rpg-frame-bronze w-full max-w-3xl rounded-2xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AstralSpireSvg64 className="w-14 h-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#C084FC]">
                Astral Spire · Endless Tower Mode (Floors 1 – 100+)
              </p>
              <h2 className="text-lg sm:text-2xl font-bold text-[#F6E2B3]">
                The Shattered Gauntlet
              </h2>
              <p className="text-xs text-[#C8BEB4] tabular-nums">
                Highest Floor Reached: <strong className="text-[#FDE047]">Floor {highestFloor}</strong> · Persistent HP, Mana, Ward, Buffs &amp; Debuffs carry between floors.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Close Shattered Gauntlet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!runState?.active && onSaveActivityLoadout && onApplyActivityLoadout && (
          <ActivityLoadoutQuickBar
            hero={hero}
            onSaveLoadout={onSaveActivityLoadout}
            onApplyLoadout={onApplyActivityLoadout}
            recommendedPresetId="dungeon_gauntlet"
            compact
          />
        )}

        {/* Active 5th-Floor Sanctuary Choice Modal */}
        {runState?.active && runState.awaitingSanctuaryChoice ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#171226] border border-[#C084FC]/50 p-4 space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-[#E9D5FF]">
                Sanctuary Altar · Milestone Cleared (Entering Floor {runState.floor})
              </p>
              <h3 className="text-base font-bold text-[#F6E2B3]">Choose 1 Sanctuary Boon Before Ascending</h3>
              <p className="text-xs text-[#C8BEB4]">
                Every 5th floor opens an Astral Sanctuary. Choose wisely—your carried-over debuffs and vitals persist unless cleansed.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* 1. Restorative Spring */}
              <div className="rpg-frame-stone rounded-xl p-4 flex flex-col justify-between gap-3 border-[#34D399]/40">
                <div className="space-y-1.5">
                  <p className="text-xs font-mono uppercase text-[#34D399] inline-flex items-center gap-1.5">
                    <PixelHeartVitalIcon className="w-4 h-4 shrink-0" /> 1. Restorative Spring
                  </p>
                  <h4 className="text-sm font-bold text-[#F5F1ED]">Astral Rejuvenation</h4>
                  <p className="text-xs text-[#C8BEB4] leading-relaxed">
                    Restore <strong>60% Max HP, Mana/Resource &amp; Ward</strong> and cleanse all active carried-over debuffs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChooseSanctuaryBoon({ kind: 'spring' })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl rpg-btn-sage text-xs font-bold cursor-pointer"
                >
                  Drink from Spring
                </button>
              </div>

              {/* 2. Astral Blessing */}
              <div className="rpg-frame-stone rounded-xl p-4 flex flex-col justify-between gap-3 border-[#A855F7]/45">
                <div className="space-y-2">
                  <p className="text-xs font-mono uppercase text-[#C084FC] inline-flex items-center gap-1.5">
                    <PixelBuffAuraIcon className="w-4 h-4 shrink-0" /> 2. Astral Blessing
                  </p>
                  <h4 className="text-sm font-bold text-[#F5F1ED]">Stacking Tower Boon</h4>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'damagePct', label: '+15% All Damage' },
                        { id: 'dodgePct', label: '+10% Dodge Chance' },
                        { id: 'maxWardPct', label: '+20% Max Ward' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedBlessingStat(opt.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                          selectedBlessingStat === opt.id
                            ? 'bg-[#3B1F5E] border-[#C084FC] text-[#F3E8FF] font-bold'
                            : 'bg-[#141013] border-white/10 text-[#B5AAA4]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChooseSanctuaryBoon({ kind: 'blessing', stat: selectedBlessingStat })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#7C3AED] border border-[#C084FC]/60 text-xs font-bold text-white cursor-pointer"
                >
                  Claim Astral Blessing
                </button>
              </div>

              {/* 3. Gamble of Fate */}
              <div className="rpg-frame-stone rounded-xl p-4 flex flex-col justify-between gap-3 border-[#F59E0B]/45">
                <div className="space-y-1.5">
                  <p className="text-xs font-mono uppercase text-[#FBBF24] inline-flex items-center gap-1.5">
                    <PixelSoulFlameIcon className="w-4 h-4 shrink-0" /> 3. Gamble of Fate
                  </p>
                  <h4 className="text-sm font-bold text-[#F5F1ED]">Elite Ambusher</h4>
                  <p className="text-xs text-[#C8BEB4] leading-relaxed">
                    Fight an immediate Elite guardian for a <strong>guaranteed Boss Rune</strong> &amp; bonus Gold before continuing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChooseSanctuaryBoon({ kind: 'gamble' })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl rpg-btn-gold text-xs font-bold cursor-pointer"
                >
                  Accept Gamble of Fate
                </button>
              </div>
            </div>
          </div>
        ) : runState?.active ? (
          /* Active Gauntlet Climb View */
          <div className="space-y-4">
            <div className={`rounded-xl border p-4 space-y-2 ${spec.isBossFloor ? 'bg-[#2B1215] border-[#EF4444]/60' : 'bg-[#171224] border-[#C084FC]/45'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-mono uppercase tracking-wider font-bold ${spec.isBossFloor ? 'text-[#FCA5A5]' : 'text-[#E9D5FF]'}`}>
                  {spec.isBossFloor ? '10th Floor Apex Guardian' : `Current Climb · Floor ${runState.floor}`}
                </span>
                <span className="text-xs font-mono text-[#FBBF24] tabular-nums">
                  Scaled Lv.{spec.enemyLevel} (T{spec.scaledTier}) · {spec.statMultiplier}× Power
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#F6E2B3] flex items-center gap-2">
                {spec.isBossFloor && <PixelCrownIcon className="w-4 h-4 shrink-0" />}
                {spec.floorTitle}
              </h3>
              {bossTpl && (
                <p className="text-xs text-[#E2DBD4]">
                  Guardian: <strong>{bossTpl.name}</strong> · Mythic Drop Chance:{' '}
                  <span className="font-mono text-[#C084FC]">{spec.mythicDropChancePct.toFixed(0)}%</span> · Rare+ Floor Bonus:{' '}
                  <span className="font-mono text-[#38BDF8]">+{spec.rareDropFloorBoostPct.toFixed(0)}%</span>
                </p>
              )}
            </div>

            {/* Carried Over State Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rpg-frame-stone rounded-xl p-3.5 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8] inline-flex items-center gap-1.5">
                  <PixelSkillRoleIcon role="guard" className="w-4 h-4 shrink-0" /> Carried-Over Vitals &amp; Statuses
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">HP</div>
                    <div className="font-bold text-[#FCA5A5]">{Math.max(1, Math.round(carryover?.hp ?? hero.hp))}</div>
                  </div>
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">Resource</div>
                    <div className="font-bold text-[#7DD3FC]">{Math.round(carryover?.resource ?? hero.resource ?? 100)}</div>
                  </div>
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">Ward</div>
                    <div className="font-bold text-[#C084FC]">{Math.round(carryover?.ward ?? 0)}</div>
                  </div>
                </div>
                {carryover && (carryover.statuses.length > 0 || carryover.statMods.length > 0) ? (
                  <div className="text-[11px] text-[#E2DBD4] space-y-1 pt-1">
                    {carryover.statuses.length > 0 && (
                      <p className="font-mono text-[#FBBF24]">
                        Active Statuses:{' '}
                        {carryover.statuses
                          .map((s) => `${STATUS_EFFECT_CATALOG[s.id]?.label ?? s.id} (${s.turnsLeft}T)`)
                          .join(', ')}
                      </p>
                    )}
                    {carryover.statMods.length > 0 && (
                      <p className="font-mono text-[#7DD3FC]">
                        Carried Modifiers:{' '}
                        {carryover.statMods
                          .map((m) => `${m.stat.toUpperCase()} ${m.direction === 'up' ? '+' : '-'}${m.pct}% (${m.turnsLeft}T)`)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#A69C96]">No lingering debuffs or turn timers carried over.</p>
                )}
              </div>

              <div className="rpg-frame-stone rounded-xl p-3.5 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#C084FC] inline-flex items-center gap-1.5">
                  <PixelBuffAuraIcon className="w-4 h-4 shrink-0" /> Stacked Sanctuary Blessings &amp; Spoils
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">Damage</div>
                    <div className="font-bold text-[#FBBF24]">+{runState.blessings.damagePct}%</div>
                  </div>
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">Dodge</div>
                    <div className="font-bold text-[#34D399]">+{runState.blessings.dodgePct}%</div>
                  </div>
                  <div className="rounded-lg bg-[#141012] border border-white/10 p-2">
                    <div className="text-[10px] text-[#A69C96]">Max Ward</div>
                    <div className="font-bold text-[#C084FC]">+{runState.blessings.maxWardPct}%</div>
                  </div>
                </div>
                <p className="text-[11px] font-mono text-[#C8BEB4] tabular-nums pt-1">
                  Run Spoils: {runState.earnedGold.toLocaleString()} G · {runState.earnedXp.toLocaleString()} XP · {runState.runesEarned} Boss Runes
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onAbandonRun}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#241618] hover:bg-[#331B1E] border border-[#EF4444]/40 text-xs font-semibold text-[#FCA5A5] cursor-pointer"
              >
                Retreat from Spire
              </button>
              <button
                type="button"
                disabled={!isInfiniteUnlocked}
                onClick={onFightCurrentFloor}
                className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 ${
                  isInfiniteUnlocked
                    ? 'rpg-btn-gold cursor-pointer'
                    : 'bg-[#171820] border border-white/10 text-[#7C8594] cursor-not-allowed'
                }`}
              >
                <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
                {isInfiniteUnlocked
                  ? `Enter Floor ${runState.floor}${runState.blueprintName ? ` · ${runState.blueprintName}` : ''}`
                  : 'Locked (Requires T10 & Lv.250)'}
              </button>
            </div>
          </div>
        ) : (
          /* Fresh Tower Entry View */
          <div className="space-y-4">
            <div className="rpg-frame-stone rounded-xl p-4 space-y-2 text-xs text-[#E2DBD4]">
              <p>
                Ascend the physical 2.5D <strong>Shattered Gauntlet Spire</strong> from Floor 1 upward. Each floor rolls one of <strong>20 celestial architectural layouts</strong> with rotated orientations, living cosmic packs, and an Ascendant Stairs Guardian.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-[#C8BEB4]">
                <li><strong>Living Celestial Floors:</strong> Navigate 2.5D astral walls, pillars, void chasms, Starlight Shrines, and Reliquary Caches while fighting rushing packs and defensive rallies.</li>
                <li><strong>Carryover Survival:</strong> HP, Resource, Ward, Buffs &amp; Debuffs persist across encounters. Defeat the Floor Guardian to unseal the <strong>Ascendant Stairs</strong>.</li>
                <li><strong>Every 5th Floor:</strong> Apex Celestial Sovereign &amp; Astral Sanctuary 3-card boon choice before ascending.</li>
              </ul>
              {!isInfiniteUnlocked && (
                <div className="mt-2 rounded-lg bg-rose-950/55 border border-rose-400/45 px-3 py-2 text-[11px] font-mono text-rose-200 flex items-center gap-2">
                  <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Infinite Spire unlocks at <strong>Tier 10 &amp; Level 250</strong> (currently Tier {hero.tier} · Lv.{hero.level}).
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {highestFloor >= 11 && (
                <button
                  type="button"
                  disabled={!isInfiniteUnlocked}
                  onClick={() => onStartNewRun(Math.max(1, Math.floor((highestFloor - 1) / 10) * 10 + 1))}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 tabular-nums ${
                    isInfiniteUnlocked
                      ? 'bg-[#261B3A] hover:bg-[#34244F] border-[#C084FC]/50 text-[#E9D5FF] cursor-pointer'
                      : 'bg-[#171820] border-white/10 text-[#7C8594] cursor-not-allowed'
                  }`}
                >
                  <PixelResetCompassIcon className="w-4 h-4 shrink-0" /> Checkpoint Floor {Math.max(1, Math.floor((highestFloor - 1) / 10) * 10 + 1)}
                </button>
              )}
              <button
                type="button"
                disabled={!isInfiniteUnlocked}
                onClick={() => onStartNewRun(1)}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 ${
                  isInfiniteUnlocked
                    ? 'rpg-btn-gold cursor-pointer'
                    : 'bg-[#171820] border border-white/10 text-[#7C8594] cursor-not-allowed'
                }`}
              >
                <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
                {isInfiniteUnlocked ? 'Enter Floor 1' : 'Requires Tier 10 & Lv.250'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// 11. ACT SUMMONING PAD MODAL (SPEND BOSS & RAID TOMES ON PERSISTENT PAD)
// =============================================================================

export interface ActSummoningPadModalProps {
  zoneDef: CampaignZoneDef;
  hero: HeroBuildState;
  activePadOccupant: SummonedPadOccupant | null;
  onSummonBoss: (zoneId: string, option: PadBossOption) => void;
  onSummonRaid: (
    zoneId: string,
    option: PadRaidOption,
    payment: 'raid_consumable' | 'raid_rune'
  ) => void;
  onSetRaidIntensity: (intensity: RaidIntensity) => void;
  onFightOccupant: (zoneId: string) => void;
  onClose: () => void;
}

const RAID_TOME_TIERS: RaidConsumableTier[] = [5, 6, 7, 8, 9, 10];

export function ActSummoningPadModal({
  zoneDef,
  hero,
  activePadOccupant,
  onSummonBoss,
  onSummonRaid,
  onSetRaidIntensity,
  onFightOccupant,
  onClose,
}: ActSummoningPadModalProps) {
  const roster = getZoneSummonableRoster(zoneDef);
  const isAscended = Boolean(getEffectiveAscensionId(hero));
  const selectedIntensity: RaidIntensity = hero.raidIntensity ?? 'standard';
  const bossRunes = hero.bossRunes ?? 0;
  const raidRunes = hero.raidRunes ?? 0;
  const raidConsumables = hero.raidConsumables ?? {};
  const ownedTomes = RAID_TOME_TIERS.filter((t) => (raidConsumables[t] ?? 0) > 0);
  const activeSiege =
    activePadOccupant?.kind === 'raid' ? hero.activeRaids?.[activePadOccupant.enemyId] : undefined;
  const activeRaidDef =
    activePadOccupant?.kind === 'raid' ? RAID_BOSSES[activePadOccupant.enemyId] : undefined;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto rpg-panel-parchment rounded-2xl p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#191229] border border-[#C084FC]/50 flex items-center justify-center shrink-0">
              <PixelRuneCrestIcon className="w-7 h-7 text-[#E9D5FF]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#C084FC] font-bold">
                {zoneDef.actTitle} · Act {zoneDef.act} Summoning Pad
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-[#F6E2B3] truncate">
                {zoneDef.name} Summoning Dais
              </h2>
              <p className="text-xs text-[#C8BEB4]">
                Spend Boss Runes or Raid Tomes here to call Act foes. Summoned foes remain bound to this pad until killed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Summoning Pad"
            className="w-9 h-9 rounded-full rpg-close-circle flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Owned Tomes & Runes Strip */}
        <div className="rpg-panel-recessed rounded-xl border border-white/10 p-3 flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-[#241317] border border-rose-400/45 text-rose-200 font-bold tabular-nums">
            Boss Runes: {bossRunes}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#231A0F] border border-[#D4A24C]/45 text-[#F6E2B3] font-bold tabular-nums">
            Pantheon Raid Runes: {raidRunes}
          </span>
          {ownedTomes.length > 0 ? (
            ownedTomes.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-lg bg-[#19142B] border border-[#C084FC]/45 text-[#E9D5FF] font-bold tabular-nums"
              >
                T{t} Tome: ×{raidConsumables[t]}
              </span>
            ))
          ) : (
            <span className="px-2.5 py-1 rounded-lg bg-[#12141B] border border-white/10 text-[#94A3B8]">
              T5–T10 Raid Tomes: 0
            </span>
          )}
        </div>

        {/* Occupied State vs Summon Catalogue */}
        {activePadOccupant ? (
          <div className="rounded-xl border border-[#EF4444]/55 bg-[#201115] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-16 h-16 rounded-xl bg-[#0B0E14] border border-[#EF4444]/55 flex items-center justify-center shrink-0">
                  <PixelSprite sprite={activePadOccupant.sprite} size={52} />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/50 text-[10px] font-mono font-bold uppercase tracking-wider text-[#FCA5A5]">
                      {activePadOccupant.kind === 'raid' ? 'Bound Pantheon Raid' : 'Bound Act Boss'}
                    </span>
                    <span className="text-xs font-mono text-[#FBBF24] tabular-nums">
                      Tier {activePadOccupant.tier} · Lv.{activePadOccupant.level}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#F6E2B3] truncate">
                    {activePadOccupant.name}
                  </h3>
                  {activeRaidDef && (
                    <p className="text-xs text-[#E2DBD4]">
                      {activeRaidDef.pantheon} · Signature: <strong>{activeRaidDef.signatureSkill}</strong>
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onFightOccupant(zoneDef.id)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl rpg-btn-gold text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
                <span>Fight Now</span>
              </button>
            </div>

            {activeSiege && (
              <div className="rounded-lg bg-[#120D10] border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#FCA5A5] font-bold">
                    Siege Vitality · Attempt #{activeSiege.attempts + 1}
                  </span>
                  <span className="text-[#F6E2B3]">
                    {activeSiege.currentHp.toLocaleString()} / {activeSiege.maxHp.toLocaleString()} HP
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B]"
                    style={{
                      width: `${Math.max(2, Math.min(100, Math.round((activeSiege.currentHp / Math.max(1, activeSiege.maxHp)) * 100)))}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#C8BEB4] tabular-nums">
                  {activeSiege.currentShieldGateHp > 0 && (
                    <span className="text-sky-300 inline-flex items-center gap-1">
                      <PixelShieldGuardIcon className="w-3.5 h-3.5" />
                      Shield Gate: {activeSiege.currentShieldGateHp.toLocaleString()}
                    </span>
                  )}
                  {activeSiege.enrageStacks > 0 && (
                    <span className="text-rose-300 inline-flex items-center gap-1">
                      <PixelSoulFlameIcon className="w-3.5 h-3.5" />
                      Enrage ×{activeSiege.enrageStacks}
                    </span>
                  )}
                </div>
              </div>
            )}

            <p className="text-xs font-mono text-[#FCA5A5]/90 flex items-center gap-2">
              <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                Pad Locked: This foe stays bound to the {zoneDef.name} Summoning Pad until slain. You cannot summon another foe here until it falls.
              </span>
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Act & Zone Bosses */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F6E2B3] uppercase tracking-wider font-mono flex items-center gap-2">
                  <PixelCrownIcon className="w-4 h-4 shrink-0" />
                  Folklore Bosses ({roster.bosses.length})
                </h3>
                <span className="text-[11px] font-mono text-rose-300">
                  Cost: 1× Boss Summoning Rune · 50% XP/Gold/Materials, No Mythics
                </span>
              </div>
              {roster.bosses.length === 0 ? (
                <p className="text-xs font-mono text-[#9AA4B2] py-2">
                  No folklore bosses are bound to this region.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {roster.bosses.map((opt) => {
                    const displayTier = isAscended ? 12 : opt.tier;
                    const displayLevel = isAscended ? 300 : opt.level;
                    return (
                      <div
                        key={opt.enemyId}
                        className="rounded-xl bg-[#131620] border border-rose-400/25 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-rose-400/35 flex items-center justify-center shrink-0">
                            <PixelSprite sprite={opt.sprite} size={36} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold text-[#F3F4F6] truncate">
                                {opt.name}
                              </span>
                              {opt.isZoneNative && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-[9px] font-mono text-rose-200 uppercase shrink-0">
                                  Zone
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums">
                              T{displayTier} · Lv.{displayLevel} · {opt.element}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={bossRunes <= 0}
                          onClick={() => onSummonBoss(zoneDef.id, opt)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone border-rose-400/60 text-[#F6E2B3] disabled:opacity-40 text-xs font-bold shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Summon
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Folklore Raids */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#F6E2B3] uppercase tracking-wider font-mono flex items-center gap-2">
                  <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
                  Folklore Raids ({roster.raids.length})
                </h3>
                <span className="text-[11px] font-mono text-[#C084FC]">
                  Spend Matching Tier Tome or 1× Pantheon Raid Rune
                </span>
              </div>

              {/* Raid Intensity Selector */}
              <div className="grid grid-cols-3 gap-2">
                {RAID_INTENSITY_ORDER.map((mode) => {
                  const cfg = RAID_INTENSITY_CONFIG[mode];
                  const active = selectedIntensity === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetRaidIntensity(mode)}
                      className={`rounded-lg px-2.5 py-2 border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D1710] border-[#D4A24C]'
                          : 'bg-[#0D1017] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold" style={{ color: cfg.accentHex }}>
                        {cfg.shortLabel}
                      </div>
                      <div className="text-[10px] font-mono text-[#C8BEB4] tabular-nums">
                        +{cfg.hpBonusPct}% HP · {cfg.lootSummary}
                      </div>
                    </button>
                  );
                })}
              </div>

              {roster.raids.length === 0 ? (
                <p className="text-xs font-mono text-[#9AA4B2] py-2">
                  No folklore raids are bound to this region.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {roster.raids.map((opt) => {
                    const summonTier = isAscended ? 12 : opt.effectiveTier;
                    const scaled = scaleRaidBossForTier(opt.raid.id, summonTier, selectedIntensity);
                    const matchingTomes = raidConsumables[opt.effectiveTier] ?? 0;
                    return (
                      <div
                        key={opt.raid.id}
                        className="rounded-xl bg-[#131620] border border-[#D4A24C]/35 p-3 space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-[#D4A24C]/45 flex items-center justify-center shrink-0">
                            <PixelSprite sprite={opt.raid.sprite} size={36} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold text-[#F6E2B3] truncate">
                                {opt.raid.name}
                              </span>
                            </div>
                            <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums">
                              T{summonTier} · Lv.{scaled.level} · {scaled.hp.toLocaleString()} HP
                            </p>
                            <p className="text-[11px] text-[#C8BEB4] truncate">
                              {opt.raid.pantheon} · {opt.raid.signatureSkill}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={matchingTomes <= 0}
                            onClick={() => onSummonRaid(zoneDef.id, opt, 'raid_consumable')}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#22193B] hover:bg-[#2F2352] border border-[#C084FC]/50 text-[#E9D5FF] disabled:opacity-40 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed tabular-nums"
                          >
                            T{opt.effectiveTier} Tome (×{matchingTomes})
                          </button>
                          <button
                            type="button"
                            disabled={raidRunes <= 0}
                            onClick={() => onSummonRaid(zoneDef.id, opt, 'raid_rune')}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg rpg-btn-bronze disabled:opacity-40 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed tabular-nums"
                          >
                            Raid Rune (×{raidRunes})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

