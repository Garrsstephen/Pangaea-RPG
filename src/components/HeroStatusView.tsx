import { memo, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  ARCHETYPE_TREES,
  CLASS_RESOURCE_BAR_THEMES,
  getAllArchetypeMilestones,
  getActiveSkillSlotCap,
  getClassManaPotionConfig,
  getMaxUnlockedTier,
} from '../data/classData';
import { formatBuffStatLabel, formatRemainingBuffTime } from '../data/duelistCardData';
import { LINEAGE_PROFICIENCIES, LINEAGE_THEME_CLASSES } from '../data/lineageData';
import { computeHeroTotalStats, getDualWieldStatInfo, RARITY_CONFIG } from '../data/lootData';
import { PET_TYPE_META, canHeroUsePets, getPetById, getPetDisplayName } from '../data/petData';
import {
  SPECIALISATION_BRACKET_META,
  getEquippedSpecialisation,
} from '../data/specialisationData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { getXpProgressPct, getXpRequiredForNextLevel } from '../data/worldData';
import { HeroBuildState } from '../types/game';
import {
  buildPetCardData,
  buildSpecialisationCardData,
} from '../utils/encyclopaediaCardBuilders';
import { buildLineageProficiencyCardData } from '../utils/hubCardBuilders';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelAtlasMapIcon,
  PixelBuffAuraIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelHeartVitalIcon,
  PixelLayersDeckIcon,
  PixelPetIcon,
  PixelStygianRiftIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';
import type { PlayerMenuTab } from './PlayerScreenModal';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface HeroStatusViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onUseOverworldPotion: () => void;
  onNavigateTab: (tab: PlayerMenuTab) => void;
  onOpenDeathsLedger?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type HeroStatusSubTab = 'attributes' | 'loadout' | 'guides';

interface HeroCardModalState {
  card: EncyclopaediaCardData;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  returnLabel?: string;
  onReturn?: () => void;
}

export const HeroStatusView = memo(function HeroStatusView({
  hero,
  forgeEndgame,
  onUseOverworldPotion,
  onNavigateTab,
  onOpenEncyclopaedia,
}: HeroStatusViewProps) {
  const [subTab, setSubTab] = useState<HeroStatusSubTab>('attributes');
  const [inspectedModal, setInspectedModal] = useState<HeroCardModalState | null>(null);

  const archetypeInfo = ARCHETYPE_TREES[hero.archetype];
  const resTheme = CLASS_RESOURCE_BAR_THEMES[hero.archetype];
  const manaCfg = getClassManaPotionConfig(hero.archetype);
  const dualWieldInfo = getDualWieldStatInfo(hero);
  const stats = computeHeroTotalStats(hero, forgeEndgame);
  const equippedSpec = getEquippedSpecialisation(hero);
  const effectiveAscId = getEffectiveAscensionId(hero);
  const lineage = LINEAGE_PROFICIENCIES[hero.archetype];
  const theme = LINEAGE_THEME_CLASSES[hero.archetype];
  const unlockedSubSet = useMemo(
    () =>
      new Set(
        hero.unlockedSubClasses ?? [
          'warrior_1',
          'mage_1',
          'rogue_1',
          'warden_1',
          'shadowmancer_1',
          'monk_1',
          'sword_dancer_1',
        ]
      ),
    [hero.unlockedSubClasses]
  );
  const lineageMilestones = useMemo(() => getAllArchetypeMilestones(hero.archetype), [hero.archetype]);
  const lineageUnlockedCount = useMemo(
    () => lineageMilestones.filter((m) => unlockedSubSet.has(m.milestoneId)).length,
    [lineageMilestones, unlockedSubSet]
  );

  const maxTier = Math.max(
    hero.tier,
    getMaxUnlockedTier(hero.unlockedSubClasses ?? ['warrior_1', 'mage_1', 'rogue_1', 'warden_1', 'shadowmancer_1', 'monk_1', 'sword_dancer_1'])
  );
  const activeSlotCap = getActiveSkillSlotCap(maxTier);
  const maxResource = stats.maxResource;
  const currentRes =
    hero.archetype === 'blood_mage'
      ? hero.hp
      : Math.max(0, Math.min(maxResource, hero.resource ?? maxResource));
  const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, hero.maxHp)) * 100));
  const resPct =
    hero.archetype === 'blood_mage'
      ? hpPct
      : Math.max(0, Math.min(100, (currentRes / Math.max(1, maxResource)) * 100));
  const xpRequired = getXpRequiredForNextLevel(hero.level);
  const xpPct = getXpProgressPct(hero.level, hero.xp);

  const activeBuffs = (hero.temporaryDuelistBuffs ?? []).filter((b) => b.remainingSec > 0);
  const heroCanUsePets = canHeroUsePets(hero.archetype);
  const activePet = heroCanUsePets ? getPetById(hero.equippedPetId) : undefined;
  const petRarityStyle = activePet ? RARITY_CONFIG[activePet.rarity] : null;

  return (
    <div className="space-y-4">
      {/* Primary Hero Summary Banner */}
      <div className="bg-[#231E20] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-[#151213] border border-[#D4A24C]/55 flex items-center justify-center shrink-0 shadow-lg">
              <PixelSprite
                sprite={SpriteManager.resolveActiveSprite(hero) as SpriteKey}
                size={52}
                crownAccessory={hero.equippedCrownAccessory}
                ascensionId={effectiveAscId}
                druidForm={hero.druidForm}
                hpRatio={hero.hp / Math.max(1, hero.maxHp)}
                showAura={true}
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-mono text-[#D4A24C] leading-snug break-words">
                {archetypeInfo.title} · Tier {hero.tier} · Level {hero.level}
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-[#F5F1ED] leading-tight break-words">{hero.name}</h3>
              <p className="text-xs font-mono tabular-nums text-[#B5AAA4] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{(hero.equippedActiveSkillIds ?? []).length}/{activeSlotCap} Active Skills</span>
                <span>·</span>
                <span>{hero.potions} Health Potions</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onUseOverworldPotion}
              disabled={hero.potions <= 0 || hero.hp >= hero.maxHp}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-sage disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <PixelHeartVitalIcon className="w-4 h-4 shrink-0" />
              <span>Drink Draught ({hero.potions})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('loadout')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone text-xs font-semibold text-[#F6E2B3] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#D4A24C]" />
              <span>Classes &amp; Spec</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('appearance')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone text-xs font-medium text-[#DDD6D0] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <PixelWardrobeArmorIcon className="w-4 h-4" />
              <span>Wardrobe</span>
            </button>
            {hero.tier >= 10 && (
              <button
                type="button"
                onClick={() => onNavigateTab('astral_web')}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border border-fuchsia-400/60 bg-fuchsia-950/35 hover:bg-fuchsia-900/45 text-fuchsia-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
              >
                <PixelStygianRiftIcon className="w-4 h-4" />
                <span>Astral Web</span>
              </button>
            )}
          </div>
        </div>

        {/* Vitals & Experience Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rpg-panel-recessed rounded-[6px] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-emerald-400 font-semibold">HP</span>
              <span className="text-[#F5F1ED]">{hero.hp} / {hero.maxHp}</span>
            </div>
            <div className="h-3 rounded-[3px] rpg-gauge-track overflow-hidden relative">
              <div className="h-full bg-gradient-to-r from-[#16A34A] to-[#4ADE80] transition-all relative" style={{ width: `${hpPct}%` }}>
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1.5px] bg-white/30 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="rpg-panel-recessed rounded-[6px] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className={`font-semibold ${resTheme.textColorClass}`}>
                {archetypeInfo.resourceName}
              </span>
              <span className="text-[#F5F1ED]">
                {hero.archetype === 'blood_mage'
                  ? effectiveAscId === 'blood_mage_crimson_lord'
                    ? `HP-Cast · Blood-Ward ${(45000 + Math.round(hero.maxHp * 0.45 * lineage.wardPotencyMultiplier) + stats.ward).toLocaleString()}+ (Over-Extends)`
                    : `HP-Cast · Max Ward ${Math.max(25, Math.round(hero.maxHp * 0.45 * lineage.wardPotencyMultiplier) + stats.ward)}`
                  : `${currentRes} / ${maxResource}`}
              </span>
            </div>
            <div className="h-3 rounded-[3px] rpg-gauge-track overflow-hidden relative">
              <div
                className="h-full transition-all relative"
                style={{
                  width: `${hero.archetype === 'blood_mage' ? hpPct : resPct}%`,
                  background: resTheme.fillGradient,
                }}
              >
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1.5px] bg-white/30 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="rpg-panel-recessed rounded-[6px] p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between text-xs font-mono tabular-nums gap-x-2 gap-y-0.5">
              <span className="text-[#D4A24C] font-semibold">Experience</span>
              <span className="text-[#F5F1ED] leading-tight text-right break-words">
                {hero.xp.toLocaleString()} / {xpRequired.toLocaleString()} XP
              </span>
            </div>
            <div className="h-3 rounded-[3px] rpg-gauge-track overflow-hidden relative">
              <div className="h-full bg-gradient-to-r from-[#B8862B] to-[#F5D284] transition-all relative" style={{ width: `${xpPct}%` }}>
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1.5px] bg-white/30 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Weapon Stance & Class Mana Potion Rule */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono">
          <div className="rpg-chip-stone px-2.5 py-1.5 rounded-[5px] text-[#CBD5E1]">
            <span className="text-[#9AA4B2] mr-1.5">Stance:</span>
            {dualWieldInfo.isBerserkerTwoHandDualWield ? (
              <span className="text-rose-300 font-semibold">
                Berserker 2H Dual-Wield (100% + {Math.round(dualWieldInfo.offHandMultiplier * 100)}%)
              </span>
            ) : dualWieldInfo.isDreadnoughtShieldEquipped ? (
              <span className="text-amber-300 font-semibold">
                Dreadnought Bastion (+90% DEF -&gt; ATK)
              </span>
            ) : dualWieldInfo.isOffHandLockedByTwoHander ? (
              <span className="text-amber-300 font-semibold">
                2-Handed (Skills Hit Twice, 2nd 33%)
              </span>
            ) : dualWieldInfo.isBowPairedWithQuiver ? (
              <span className="text-emerald-300 font-semibold">
                Bow + Quiver ({dualWieldInfo.bowQuiverFollowUpChancePct}% Volley)
              </span>
            ) : dualWieldInfo.isBowWithoutQuiver ? (
              <span className="text-amber-300 font-semibold">
                1H Bow (Equip Quiver in Off-Hand)
              </span>
            ) : dualWieldInfo.isQuiverWithoutBow ? (
              <span className="text-amber-300 font-semibold">
                Unpaired Quiver (35% Stats)
              </span>
            ) : dualWieldInfo.isDualWielding ? (
              <span className="text-sky-300 font-semibold">
                Dual Wield ({Math.round(dualWieldInfo.weaponMultiplier * 100)}%/Weapon)
              </span>
            ) : (
              <span className="text-emerald-300 font-semibold">
                Standard 1-Handed (100% + Off-Hand)
              </span>
            )}
          </div>
          <div className="rpg-chip-stone px-2.5 py-1.5 rounded-[5px] text-[#CBD5E1]">
            <span className="text-[#9AA4B2] mr-1.5">Draught:</span>
            <span className={manaCfg.usesManaPotion ? resTheme.textColorClass : 'text-[#9AA4B2]'}>
              {manaCfg.usesManaPotion ? manaCfg.potionName : manaCfg.disabledReason}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Menu Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('attributes')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'attributes'
              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Attributes{activeBuffs.length > 0 ? ` · ${activeBuffs.length} Buff` : ''}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('loadout')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'loadout'
              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#E0F2FE]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Lineage, Spec &amp; Companion
        </button>
        <button
          type="button"
          onClick={() => setSubTab('guides')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'guides'
              ? 'bg-[#34D399]/15 border-[#34D399]/60 text-[#ECFDF5]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Guides &amp; Atlas
        </button>
      </div>

      {/* Sub-Menu 1: Attributes & Active Blessings */}
      {subTab === 'attributes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {[
              { label: 'Attack (ATK)', value: stats.atk, tone: 'text-[#F87171]' },
              { label: 'Magic (MAG)', value: stats.mag, tone: 'text-[#38BDF8]' },
              {
                label: hero.archetype === 'blood_mage' ? 'Defense (DEF · Main)' : 'Defense (DEF)',
                value: stats.def,
                tone: 'text-[#D4A24C]',
              },
              { label: 'Speed (SPD)', value: stats.spd, tone: 'text-[#34D399]' },
              { label: 'Crit Chance', value: `${stats.crit}%`, tone: 'text-[#FDE047]' },
              {
                label: hero.archetype === 'blood_mage' ? 'Max Vitality (Main)' : 'Max Vitality',
                value: stats.maxHp,
                tone: 'text-[#E6E8EE]',
              },
              {
                label: `${archetypeInfo.resourceName}`,
                value: hero.archetype === 'blood_mage' ? 'HP-Cast' : maxResource,
                tone: resTheme.textColorClass,
              },
              {
                label:
                  effectiveAscId === 'warrior_berserker'
                    ? 'Combat Ward (Forbidden)'
                    : hero.tier >= 7 && hero.archetype !== 'blood_mage'
                      ? 'Combat Ward (Main)'
                      : 'Combat Ward',
                value: effectiveAscId === 'warrior_berserker' ? '0 (Forbidden)' : `+${stats.ward}`,
                tone: effectiveAscId === 'warrior_berserker' ? 'text-rose-400' : 'text-[#7DD3FC]',
              },
              {
                label: hero.archetype === 'blood_mage' ? 'Elem Resist (Main)' : 'Elem Resist',
                value: `${stats.res}%`,
                tone: 'text-[#C084FC]',
              },
              { label: 'View Distance', value: `+${stats.viewDistanceBonusPct}%`, tone: 'text-cyan-300' },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-[#141822] border border-white/10 rounded-xl p-3 space-y-1"
              >
                <p className="text-[11px] font-mono text-[#8892A0]">{item.label}</p>
                <p className={`text-lg font-bold font-mono tabular-nums ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>

          {activeBuffs.length > 0 && (
            <div className="bg-[#141C1A] border border-[#34D399]/35 rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#34D399] flex items-center gap-1.5">
                  <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                  Active Soulbound Chronicles Blessings ({activeBuffs.length})
                </h4>
                <button
                  type="button"
                  onClick={() => onNavigateTab('deck_builder')}
                  className="text-[11px] font-mono text-[#7DD3FC] hover:underline cursor-pointer"
                >
                  Open Deck Builder
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {activeBuffs.map((buff) => (
                  <div
                    key={buff.id}
                    className="rounded-xl bg-[#0D1311] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#ECFDF5] leading-snug break-words">{buff.title}</p>
                      <p className="text-[11px] font-mono text-[#6EE7B7]">
                        +{buff.pct}% {formatBuffStatLabel(buff.stat)} · {buff.sourceDuelistName.split(' ')[0]}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#D4A24C] shrink-0">
                      {formatRemainingBuffTime(buff.remainingSec)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Menu 2: Lineage, Sub-Class Specialisation & Companion Cards */}
      {subTab === 'loadout' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Card 1: Lineage Proficiency */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              setInspectedModal({
                card: buildLineageProficiencyCardData({
                  archetype: hero.archetype,
                  unlockedCount: lineageUnlockedCount,
                  totalCount: lineageMilestones.length,
                  heroTier: hero.tier,
                  isCurrent: true,
                }),
                primaryActionLabel: 'Open Classes & Spec',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('loadout');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'classes',
                        classArchetype: hero.archetype,
                      });
                    }
                  : undefined,
              })
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className={`bg-[#141822] border ${theme.panelBorder} hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                <PixelSprite sprite={hero.archetype as SpriteKey} size={40} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Active Lineage · {lineageUnlockedCount}/{lineageMilestones.length}
                </p>
                <h4 className={`text-sm font-bold leading-snug break-words ${theme.text}`}>
                  {lineage.title}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#D4A24C] leading-snug">{lineage.statBoostSummary}</p>
            <span className="text-[11px] font-mono text-[#38BDF8]">Inspect Lineage Card →</span>
          </div>

          {/* Card 2: Sub-Class Specialisation */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!equippedSpec) {
                onNavigateTab('loadout');
                return;
              }
              setInspectedModal({
                card: buildSpecialisationCardData(equippedSpec),
                primaryActionLabel: 'Swap Sub-Class',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('loadout');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'classes',
                        specId: equippedSpec.id,
                      });
                    }
                  : undefined,
              });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className="bg-[#141822] border border-white/10 hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {equippedSpec ? (
                <div
                  className="w-12 h-12 rounded-xl bg-[#0B0E14] border flex items-center justify-center shrink-0"
                  style={{ borderColor: `${equippedSpec.accentHex}66` }}
                >
                  <PixelSprite sprite={equippedSpec.sprite} size={38} />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-center shrink-0">
                  <PixelLayersDeckIcon className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Sub-Class Spec
                </p>
                <h4
                  className="text-sm font-bold leading-snug break-words"
                  style={{ color: equippedSpec ? equippedSpec.accentHex : '#C8D0DC' }}
                >
                  {equippedSpec ? equippedSpec.name : 'None Equipped'}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#B5AAA4]">
              {equippedSpec
                ? `${SPECIALISATION_BRACKET_META[equippedSpec.bracket].tierRangeLabel} · ${equippedSpec.passiveName}`
                : 'Choose a Tier-gated Sub-Class'}
            </p>
            <span className="text-[11px] font-mono text-[#38BDF8]">
              {equippedSpec ? 'Inspect Spec Card →' : 'Choose Sub-Class →'}
            </span>
          </div>

          {/* Card 3: Companion Pet */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!activePet) {
                onNavigateTab('pets');
                return;
              }
              setInspectedModal({
                card: buildPetCardData(activePet, true, hero),
                primaryActionLabel: 'Manage Pets',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('pets');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'pets',
                        petId: activePet.id,
                      });
                    }
                  : undefined,
              });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className="bg-[#141822] border border-white/10 hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                {activePet ? (
                  <PixelSprite sprite={activePet.sprite} size={38} />
                ) : (
                  <PixelPetIcon className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Companion ({(hero.ownedPetIds ?? []).length} Owned)
                </p>
                <h4 className={`text-sm font-bold leading-snug break-words ${petRarityStyle ? petRarityStyle.textClass : 'text-[#C8D0DC]'}`}>
                  {activePet
                    ? getPetDisplayName(activePet, hero.petCustomNames)
                    : !heroCanUsePets
                      ? 'Summoner Slot Locked'
                      : 'No Pet Equipped'}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#B5AAA4]">
              {activePet
                ? `${activePet.rarity} ${PET_TYPE_META[activePet.petType].label} · ${activePet.blockChancePct}% BLK`
                : 'Equip a loyal companion'}
            </p>
            <span className="text-[11px] font-mono text-[#38BDF8]">
              {activePet ? 'Inspect Companion Card →' : 'Manage Pets →'}
            </span>
          </div>
        </div>
      )}

      {/* Sub-Menu 3: Guides & Atlas */}
      {subTab === 'guides' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('atlas')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-[#34D399]/50 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelAtlasMapIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#34D399]">World Atlas</p>
              <p className="text-[11px] text-[#8892A0]">Regional zones &amp; map landmarks</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('combat')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-[#D4A24C]/50 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelEquipmentIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F6E2B3]">Combat Spec</p>
              <p className="text-[11px] text-[#8892A0]">Boss rules &amp; encounter formulas</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('art')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-white/25 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelEncyclopaediaIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#E6E8EE]">Art Guide</p>
              <p className="text-[11px] text-[#8892A0]">64-bit sprite design archive</p>
            </div>
          </button>
        </div>
      )}

      {inspectedModal && (
        <EncyclopaediaCardModal
          card={inspectedModal.card}
          primaryActionLabel={inspectedModal.primaryActionLabel}
          onPrimaryAction={inspectedModal.onPrimaryAction}
          returnLabel={inspectedModal.returnLabel}
          onReturn={inspectedModal.onReturn}
          onClose={() => setInspectedModal(null)}
        />
      )}
    </div>
  );
});
