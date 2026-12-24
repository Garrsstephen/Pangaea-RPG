import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Search,
  X,
} from '@/src/components/LucideIcons';
import type { ThroneRealmId } from '../data/realmThemes';
import { RoadmapRealmPortalsSection } from './RoadmapRealmPortalsSection';
import { PangaeaLogo } from './PangaeaLogo';
import {
  ENCYCLOPEDIA_GLOSSARY_BY_ID,
  EncyclopediaChapterId,
} from '../data/encyclopediaManualData';
import {
  EncyclopediaManualDashboard,
  UniversalEncyclopediaSearchBar,
} from './EncyclopediaManualDashboard';
import {
  ENEMY_BESTIARY,
  EnemyTemplate,
  STAT_MODIFIER_CATALOG,
  STATUS_EFFECT_CATALOG,
  StatModifierCatalogCategory,
  formatStatModifierBadgeText,
} from '../data/combatData';
import { STATUS_TAXONOMY_MAP } from '../data/combatTaxonomy';
import { ALL_SKILLS } from '../data/shopSkillsData';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  MONK_STANCES,
  SkillDefinition,
  StatusEffectId,
  getWardenStartSummonRoll,
} from '../data/classData';
import { CRIMSON_MOON_DLC_ENABLED, isBloodMageAccountUnlocked } from '../data/classCodexData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  MAX_SKILL_SOUL_RANK,
  getRankedSkillDefinition,
  getSkillSoulRank,
  isSkillRankableWithSouls,
} from '../data/soulSkillLeveling';
import {
  ANCESTRAL_ECHO_CATALOG,
  AncestralEchoDefinition,
  ECHO_FLAVOR_CATEGORY_LABELS,
  ECHO_FRAGMENT_ROLE_LABELS,
  LINEAGE_PROFICIENCIES,
  RESONANCE_LINE_GUIDES,
  isAncestralFragmentUnlocked,
} from '../data/lineageData';
import { BIOMES, BiomeId } from '../data/worldData';
import {
  SPECIALISATIONS,
  SPECIALISATION_BRACKET_META,
  SPECIALISATION_BY_ID,
  SPECIALISATION_SKILL_BY_ID,
  SpecialisationDefinition,
} from '../data/specialisationData';
import {
  EQUIPMENT_LOOT_POOL,
  EQUIPMENT_SLOTS,
  RARITY_CONFIG,
  RARITY_ORDER,
  computeHeroTotalStats,
  formatClassRestriction,
  getLootRarityDisplay,
  isItemUsableByClass,
  isUltraMythicItem,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import {
  PET_CATALOG,
  PET_ROLE_META,
  PET_TYPE_META,
  SHADOWMANCER_GHOST_PET_BUFF_PCT,
  computePetCombatValues,
  getPetDisplayName,
} from '../data/petData';
import { ZodiacAstralLoomTab } from './encyclopedia/ZodiacAstralLoomTab';
import { LiveEventsEncyclopediaTab } from './encyclopedia/LiveEventsEncyclopediaTab';
import { DamageTypesEncyclopediaTab } from './encyclopedia/DamageTypesEncyclopediaTab';
import { DAMAGE_TYPES_CODEX, type DamageTypeCodexId } from '../data/damageTypesCodexData';
import { useSeasonalEventsState } from '../utils/seasonalRemoteConfig';
import {
  AFFIX_SLOT_LIMITS,
  PREFIX_DEFS,
  SUFFIX_DEFS,
} from '../data/affixCraftingData';
import {
  SUPPORT_RUNE_CATALOG,
  getSupportSocketUnlockCost,
} from '../data/supportRuneData';
import {
  EquipmentSlot,
  HeroBuildState,
  LootItemTemplate,
  LootRarity,
  PetDefinition,
  PetRole,
  PetType,
} from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import { PIXEL_SPRITES } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import { UnifiedModifierSymbol, UnifiedStatusSymbol } from './EffectSymbolIcon';
import {
  ELEMENT_VISUALS,
  ElementIcon,
  SkillTypeGlyph,
  getSkillClassification,
} from '../utils/elementVisuals';
import { SpriteManager, PlayableClassEncyclopaediaEntry } from '../utils/SpriteManager';
import {
  PixelBossSkullIcon,
  PixelCompassMapIcon,
  PixelCrosshairTargetIcon,
  PixelDeckCardsIcon,
  PixelDropletTearIcon,
  PixelEncyclopaediaIcon,
  PixelGoldCoinIcon,
  PixelLandmarkPillarIcon,
  PixelLayersDeckIcon,
  PixelLightningBoltIcon,
  PixelLockPadlockIcon,
  PixelPetIcon,
  PixelRuneCrestIcon,
  PixelShieldGuardIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelTrophyIcon,
  PixelWandStaffIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import {
  CARD_GAME_RULE_ENTRIES,
  buildCardGameRuleCardData,
  buildClassCardData,
  buildEchoCardData,
  buildEffectCardData,
  buildEnemyCardData,
  buildPetCardData,
  buildSkillCardData,
  buildSpecialisationCardData,
  buildWeaponCardData,
  resolveBestiarySpriteKey,
} from '../utils/encyclopaediaCardBuilders';
import {
  ASTRAL_SPIRE_COORDS,
  REGIONAL_LORE_OBELISKS,
  SAFE_TOWNS,
  SHRINE_BLESSING_CATALOG,
  computeObeliskPassiveBonuses,
} from '../data/explorationGauntletData';
import {
  EUROPEAN_COLOSSEUMS,
  GATES_OF_TARTARUS_COORDS,
  LocalForgeEndgameSave,
  PALE_BASTION_COORDS,
  REGIONAL_SETS,
  RUNE_FORGE_CATALOG,
  SALVAGE_MATERIALS,
  SALVAGE_MATERIAL_IDS,
  SOUL_LEDGER_MILESTONES,
} from '../data/forgeEndgameData';
import {
  AstralSpireSvg64,
  ObeliskSvg64,
  ShrineSvg64,
  TownBannerSvg64,
} from './OverworldLandmarkModals';
import {
  ColosseumArenaSvg64,
  PaleBastionSvg64,
  StygianRiftSvg64,
  TartarusGateSvg64,
} from './EndgameWorldModals';

function handleEncyclopaediaTiltMove(e: React.MouseEvent<HTMLElement>) {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const xRatio = (e.clientX - rect.left) / rect.width;
  const yRatio = (e.clientY - rect.top) / rect.height;
  const rx = Math.max(-6.5, Math.min(6.5, (0.5 - yRatio) * 13));
  const ry = Math.max(-6.5, Math.min(6.5, (xRatio - 0.5) * 13));
  el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
  el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
  el.style.setProperty('--tilt-gx', `${(xRatio * 100).toFixed(1)}%`);
  el.style.setProperty('--tilt-gy', `${(yRatio * 100).toFixed(1)}%`);
  el.style.setProperty('--tilt-glare', '1');
}

function handleEncyclopaediaTiltLeave(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  el.style.setProperty('--tilt-rx', '0deg');
  el.style.setProperty('--tilt-ry', '0deg');
  el.style.setProperty('--tilt-glare', '0');
}

export type EncyclopaediaTab =
  | 'guide'
  | 'tiers'
  | 'classes'
  | 'skills'
  | 'damage_types'
  | 'weapons'
  | 'constellation'
  | 'live_events'
  | 'bestiary'
  | 'pets'
  | 'effects'
  | 'landmarks'
  | 'card_game';

export interface EncyclopaediaReturnContext {
  label: string;
  playerTab?:
    | 'status'
    | 'loadout'
    | 'equipment'
    | 'item_bag'
    | 'skills'
    | 'pets'
    | 'bounties'
    | 'event_shop'
    | 'deck_builder'
    | 'appearance'
    | 'atlas'
    | 'combat'
    | 'encyclopaedia'
    | 'astral_web';
  shopBiome?: BiomeId;
  closeToOverlay?: boolean;
}

export interface EncyclopaediaFocusTarget {
  tab: EncyclopaediaTab;
  skillId?: string;
  enemyId?: string;
  templateId?: string;
  petId?: string;
  classArchetype?: ArchetypeId;
  subClassId?: string;
  specId?: string;
  effectId?: string;
  damageTypeId?: DamageTypeCodexId;
  chapterId?: EncyclopediaChapterId;
  articleId?: string;
  initialSearch?: string;
  returnTo?: EncyclopaediaReturnContext;
  requestKey: number;
}

interface EncyclopaediaViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  focusTarget?: EncyclopaediaFocusTarget | null;
  onReturnFromFocus?: (returnTo: EncyclopaediaReturnContext) => void;
  onClearReturnFocus?: () => void;
  defeatedStandardRealms?: string[];
  claimedRealmBlessings?: string[];
  icelandRealmRoomUnlocked?: boolean;
  isDevRealmsUnlocked?: boolean;
  onQuickLaunchRealmPortal?: (realmId: ThroneRealmId) => void;
  onOpenTaweretGuide?: () => void;
}

type SkillSourceFilter = 'all' | 'class' | 'specialisation' | 'shop' | 'echo';
type SlainFilter = 'all' | 'slain' | 'unslain';
type CategoryFilter = 'all' | 'Myth' | 'Legend' | 'Historical Warrior' | 'World Boss';
type BossFilter = 'all' | 'bosses' | 'regulars';
type EffectFilter = 'all' | StatModifierCatalogCategory | 'status';

interface UnifiedEncyclopaediaEffect {
  id: string;
  group: StatModifierCatalogCategory | 'status';
  groupLabel: string;
  title: string;
  shortBadge: string;
  durationSummary: string;
  description: string;
  stackingRule: string;
  cleanseRule: string;
  badgeClass: string;
  colorHex: string;
  statusId?: StatusEffectId | 'guard_stance' | 'shadow_evade' | 'summon_companion';
  direction?: 'up' | 'down';
  sources: {
    id: string;
    name: string;
    detail: string;
    kind: string;
  }[];
}

function getEncyclopaediaEffectIcon(effect: UnifiedEncyclopaediaEffect) {
  if (effect.direction) {
    return (
      <UnifiedModifierSymbol
        direction={effect.direction}
        className="w-4 h-4 shrink-0"
        style={{ color: effect.colorHex }}
      />
    );
  }
  return (
    <UnifiedStatusSymbol
      statusId={effect.statusId}
      className="w-4 h-4 shrink-0"
      colorHex={effect.colorHex}
    />
  );
}

const LINEAGE_ORDER: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'exorcist',
  ...(CRIMSON_MOON_DLC_ENABLED ? (['blood_mage'] as ArchetypeId[]) : []),
];

const LINEAGE_META: Record<
  ArchetypeId,
  { short: string; tagline: string; accentHex: string; icon: ReactNode }
> = {
  warrior: {
    short: 'Warrior',
    tagline: 'Heavy Plate, Shields, 2H Greatswords & Poise Cleaves',
    accentHex: '#D97736',
    icon: <PixelShieldGuardIcon className="w-4 h-4" />,
  },
  mage: {
    short: 'Omnimancer',
    tagline: 'Tomes, Staves & Omnimancer Tri-Stat Elemental Mastery',
    accentHex: '#4BA3C7',
    icon: <PixelXpSparkleIcon className="w-4 h-4" />,
  },
  rogue: {
    short: 'Rogue',
    tagline: 'Bows + Quivers, Crossbow Bolts, Dodge & High-Crit Burst',
    accentHex: '#2FB573',
    icon: <PixelCrosshairTargetIcon className="w-4 h-4" />,
  },
  warden: {
    short: 'Warden',
    tagline: 'Primal Totems, Beast Packs & Nature Wards (3 Base · 4 T7+ · 5 Spirit Warden)',
    accentHex: '#14B8A6',
    icon: <PixelPetIcon className="w-4 h-4" />,
  },
  shadowmancer: {
    short: 'Shadowmancer',
    tagline: 'Spectral Curses, Buffing Ghost Hosts & Umbral Crits',
    accentHex: '#8B5CF6',
    icon: <PixelBossSkullIcon className="w-4 h-4" />,
  },
  monk: {
    short: 'Monk',
    tagline: 'Tiger / Crane / Turtle Stances, Unbroken Flow & Quarterstaves',
    accentHex: '#F59E0B',
    icon: <PixelLightningBoltIcon className="w-4 h-4" />,
  },
  sword_dancer: {
    short: 'Sword-Dancer',
    tagline: 'Spirit Blades, Pure Shehai Resonance, Counter & Riposte',
    accentHex: '#38BDF8',
    icon: <PixelSwordSlashIcon className="w-4 h-4" />,
  },
  blood_mage: {
    short: 'Blood Mage',
    tagline: 'Vampire Lineage · Physical & Magic Blood-Arts, Bleed & Reave',
    accentHex: '#DC2626',
    icon: <PixelDropletTearIcon className="w-4 h-4" />,
  },
  exorcist: {
    short: 'Exorcist',
    tagline: 'Occult Banisher · Sigils, Anathema Purges & Sacred/Profane Rites',
    accentHex: '#EAB308',
    icon: <PixelXpSparkleIcon className="w-4 h-4" />,
  },
};

interface TierRoadmapEntry {
  tier: number;
  levelReq: number;
  soulCost: number;
  skillSlots: number;
  phaseTitle: string;
  headline: string;
  importantNow: string[];
  nextTierPrep: string[];
}

const TIER_ROADMAP_GUIDE: TierRoadmapEntry[] = [
  {
    tier: 1,
    levelReq: 1,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Lineage Awakening Across Albion & Europe',
    headline: 'All 8 Lineages, 16 Ascensions, and 9 Combat Bar slots are unlocked from the start.',
    importantNow: [
      'Choose any of the 8 Lineages (Warrior, Omnimancer, Rogue, Warden, Monk, Shadowmancer, Sword-Dancer, or Exorcist) and awaken one of its 2 Ascensions freely.',
      'Equip up to 9 exclusive skills right away, and use Defend whenever a foe telegraphs a heavy blow to cut damage by 45% and restore resource.',
      'Watch enemy Weakness icons above their health bar and equip skills or weapons matching those elements for bonus damage.',
    ],
    nextTierPrep: [
      'Spend collected Souls from battles and bounties to raise your favorite Exclusive Lineage Skills from Rank 1 toward Rank 10.',
      'Visit a Safe Town or Spell Shop to stock up on Health Potions and starter companions.',
    ],
  },
  {
    tier: 2,
    levelReq: 25,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Soul Skill Ranking & Frontier Hunts',
    headline: 'Rank up core skills with Souls, tame a companion pet, and push beyond starter borders.',
    importantNow: [
      'Invest Souls into your core builder, sustain, and finisher skills in Spells & Skills to directly boost damage, healing, Ward, and status potencies.',
      'Visit regional Spell Shops to recruit an early Companion Pet (pets cannot be hit and act alongside you every turn).',
      'Check the Bounties menu in town or your Player Menu—regional slayer quotas are a steady source of Souls and Gold.',
    ],
    nextTierPrep: [
      'Continue pushing toward Level 50 and unlock higher-tier gear across all 7 equipment slots.',
      'Experiment with Universal Specialisations in the Lineages tab for extra passive synergies.',
    ],
  },
  {
    tier: 3,
    levelReq: 50,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Cross-Class Synergies & Sub-Class Perks',
    headline: 'Pair your 9-skill Lineage bar with Universal Specialisations and weapon archetypes.',
    importantNow: [
      'Combine builders, primers, sustain, and payoffs across all 9 active slots—mix direct damage, status application (Bleed, Venom, Maimed, Slowed), and Ward or healing.',
      'Unlock a Universal Sub-Class Specialisation in the Lineages tab for an extra passive perk and auxiliary skills.',
      'Match Weapons & Off-Hands carefully: Shields fuel Dreadnought Ward, Dual 2H unleashes Berserker crits, and Staves/Orbs amplify Astral Sword-Dancer & Omnimancer casts.',
    ],
    nextTierPrep: [
      'Attune Regional Lore Obelisks as you explore new biomes for permanent account-wide stat bonuses.',
      'Keep investing Souls into your highest-impact Lineage and Beast Morph skills.',
    ],
  },
  {
    tier: 4,
    levelReq: 75,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Regional Expeditions & Dungeons',
    headline: 'Venture into Mediterranean, Alpine, and Eastern strongholds while chasing Ornate gear.',
    importantNow: [
      'Challenge Regional Dungeons and Biome Bosses using Boss Runes for high-rarity Ornate and Legendary equipment.',
      'Equip Ancestral Echoes in your Echo Forge slots—every attack charges your Echo meter toward a resonant Echo Surge burst.',
      'Pair Bleed, Venom, Maimed, or Cursed statuses with matching Lineage finishers to multiply damage and sustain.',
    ],
    nextTierPrep: [
      'Salvage unwanted duplicate gear at the Pale Bastion or Forge to gather regional crafting materials.',
      'Rank your primary damage and Ward skills past Rank 5 for noticeable boss-fight durability.',
    ],
  },
  {
    tier: 5,
    levelReq: 100,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Ascension Mastery & Pantheon Raids',
    headline: 'Mid-game power spike: deep Soul Skill ranks, Raid encounters, and overland Realm Portals.',
    importantNow: [
      'Refine your Ascension combat loop (Elemental Triad, Decoys/Riposte, Spirit Companions/Beast Morphs, Spirit Blades, or Blood Charge/Reave).',
      'Challenge Pantheon Raids with Raid Runes to earn Aether Marks (spent at the Store Reliquary) and enter overland Realm Portals for Standard Realm Battles and permanent +5% Shrine Blessings.',
      'Carry at least 2 complementary damage options or resistance-pierce tools in your 9-slot bar to overcome boss resistances.',
    ],
    nextTierPrep: [
      'Push toward Level 125+ hunting grounds in Eastern Europe, Asia, and Nordic zones.',
      'Seek Legendary 2-piece and 4-piece Regional Set bonuses.',
    ],
  },
  {
    tier: 6,
    levelReq: 125,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'High-Level Hunting Grounds',
    headline: 'Bridge into eastern & Nordic endgame zones with Legendary and Mythic gear sets.',
    importantNow: [
      'Farm Regional Set pieces (2-piece and 4-piece bonuses) from tough continent bosses and dungeons.',
      'Socket Runes into your Weapon, Armor, Shield, and Relic slots at the Forge using salvaged materials.',
      'Upgrade your Companion Pet to a higher-tier Legendary companion whose aura buffs your main offensive stat.',
    ],
    nextTierPrep: [
      'Start collecting gear with +Combat Ward and +RES—Ward scaling is vital against late-game boss telegraphs.',
      'Complete Van Helsing’s Crimson Covenant bounty in Vladivostok for Souls, XP, Gold, and a Boss Rune.',
    ],
  },
  {
    tier: 7,
    levelReq: 150,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Ward Mastery & Support Sockets',
    headline: 'Mythic Ward scaling, Support Sockets, and Eastern European Endgame Hunts.',
    importantNow: [
      'Combat Ward absorbs incoming damage before HP takes a hit—scale Ward through RES, gear, and your Lineage defensive skills.',
      'Unlock extra Support Sockets on your top-ranked skills so you can attach Support Runes from Raids and the Shattered Gauntlet.',
      'Clear Van Helsing’s Eastern Europe hunt and regional dungeons to stockpile Souls for Rank 7–10 skill upgrades.',
    ],
    nextTierPrep: [
      'Challenge Colosseum tournaments and higher Shattered Gauntlet floors for Mythic chests.',
      'Tune both Weapon/Armor runes and Echo Forge pairings for sustained boss DPS.',
    ],
  },
  {
    tier: 8,
    levelReq: 175,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Mythic Gear & Endurance Trials',
    headline: 'Refine affixes, push the Shattered Gauntlet, and sharpen your endgame loadout.',
    importantNow: [
      'Hunt Mythic equipment with bespoke Mythic Abilities and up to 3 Prefixes + 3 Suffixes.',
      'Use Cleansing Potions in tough fights—they wipe enemy debuffs even if your hero is Stunned.',
      'Round out your Lore Obelisks and Duelist Champions so all passive stat and timed card buffs are available.',
    ],
    nextTierPrep: [
      'Ensure your Resistance (RES) and Speed (SPD) are high enough to act before fast Apex bosses.',
      'Aim for Rank 8–10 on your flagship finisher, defensive Ward, and AoE farming skills.',
    ],
  },
  {
    tier: 9,
    levelReq: 200,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Threshold of the Astral Endgame',
    headline: 'Final preparations before Level 225 endgame strongholds open.',
    importantNow: [
      'High-rank Universal Specialisations and Rank 9–10 Lineage skills unlock peak scaling across every archetype.',
      'Push deep into the Astral Spire and Shattered Gauntlet to stockpile Stygian Shards and top-tier Ultra-Mythic gear.',
      'Refine your core 2-Echo Surge pairing so weak-point hits charge massive Echo Bursts every few turns.',
    ],
    nextTierPrep: [
      'Reach Level 225 (World Tier 10) to unlock the Japan Astral Archive and Iceland Pale Bastion Teleport Gates.',
      'Prepare Reaped Souls for Death’s Ledger and Horoscope mastery across the Zodiac Astral Loom.',
    ],
  },
  {
    tier: 10,
    levelReq: 225,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Apex Endgame: Pale Bastion, Tartarus & Astral Loom Mastery',
    headline: 'Full Rank 10 Soul mastery, Reaped Souls progression, and post-Hades Stygian Rifts.',
    importantNow: [
      'Open Death’s Ledger to earn Reaped Souls from endgame contracts—reaching 500 Reaped Souls unseals the Gates of Tartarus (Hades).',
      'Weave Astral Points across Physical, Magic, and Summon Sky Domains in the Zodiac Astral Loom to unlock major Astral Keystones and all 12 Horoscope Socket Slots.',
      'Upgrade facilities inside the Pale Bastion (Soul-Crucible potions, Hall of Reaped Trophies, Crafting Bench) and hunt Ultra-Mythic relics in Stygian Soul-Rifts after defeating Hades.',
    ],
    nextTierPrep: [
      'Enter any Realm Throne Room to challenge infinite-HP Damage-Push Trials for Mythological Artifact drops, and best all 17 Standard Realm Gods to unlock Iceland (Thor).',
      'Climb higher floors of the endless Astral Spire, maximize all 3 Support Sockets on your Rank 10 skills, and optimize Mythic item affixes.',
    ],
  },
];

export function EncyclopaediaView({
  hero,
  forgeEndgame,
  focusTarget,
  onReturnFromFocus,
  defeatedStandardRealms,
  claimedRealmBlessings,
  icelandRealmRoomUnlocked,
  isDevRealmsUnlocked,
  onQuickLaunchRealmPortal,
  onOpenTaweretGuide,
}: EncyclopaediaViewProps) {
  const seasonalEvents = useSeasonalEventsState();
  const effectiveAscId = getEffectiveAscensionId(hero);
  const [activeTab, setActiveTab] = useState<EncyclopaediaTab>(focusTarget?.tab ?? 'guide');
  const [selectedGuideTier, setSelectedGuideTier] = useState<number>(() =>
    Math.max(1, Math.min(10, hero.tier))
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [skillSourceFilter, setSkillSourceFilter] = useState<SkillSourceFilter>('all');
  const [skillClassFilter, setSkillClassFilter] = useState<'all' | ArchetypeId>('all');
  const [skillSortBy, setSkillSortBy] = useState<'default' | 'tier_asc' | 'tier_desc' | 'name_asc'>('default');
  const [showSupportReference, setShowSupportReference] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    focusTarget?.skillId ?? null
  );
  const [slainFilter, setSlainFilter] = useState<SlainFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [bossFilter, setBossFilter] = useState<BossFilter>('all');
  const [bestiarySortBy, setBestiarySortBy] = useState<'kills_desc' | 'level_asc' | 'level_desc' | 'name_asc'>('kills_desc');
  const [effectFilter, setEffectFilter] = useState<EffectFilter>('all');
  const [gearSlotFilter, setGearSlotFilter] = useState<EquipmentSlot | 'All'>('All');
  const [weaponClassFilter, setWeaponClassFilter] = useState<'all' | ArchetypeId>('all');
  const [armorySortBy, setArmorySortBy] = useState<'default' | 'rarity_desc' | 'rarity_asc' | 'tier_desc' | 'name_asc'>('default');
  const [weaponVisibleCount, setWeaponVisibleCount] = useState(48);
  const [armoryGuideOpen, setArmoryGuideOpen] = useState(true);
  const [petUnlockFilter, setPetUnlockFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [petRoleFilter, setPetRoleFilter] = useState<PetRole | 'all'>('all');
  const [petTypeFilter, setPetTypeFilter] = useState<PetType | 'all'>('all');
  const [petRarityFilter, setPetRarityFilter] = useState<LootRarity | 'all'>('all');
  const [petSortBy, setPetSortBy] = useState<'rarity' | 'type' | 'tier' | 'name'>('rarity');
  const [classViewFilter, setClassViewFilter] = useState<ArchetypeId | 'all' | 'specialisations'>(
    () => focusTarget?.classArchetype ?? (focusTarget?.specId ? 'specialisations' : hero.archetype)
  );
  const [selectedEnemy, setSelectedEnemy] = useState<EnemyTemplate | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<LootItemTemplate | null>(null);
  const [selectedPet, setSelectedPet] = useState<PetDefinition | null>(null);
  const [selectedEffectId, setSelectedEffectId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [selectedCardRuleId, setSelectedCardRuleId] = useState<string | null>(null);
  const [selectedDamageTypeId, setSelectedDamageTypeId] = useState<DamageTypeCodexId | null>(
    focusTarget?.damageTypeId ?? null
  );
  const [universalQuery, setUniversalQuery] = useState<string>(
    () => focusTarget?.initialSearch ?? ''
  );
  const [activeManualChapterId, setActiveManualChapterId] = useState<EncyclopediaChapterId>(
    () => focusTarget?.chapterId ?? 'hud_controls'
  );
  const [activeManualArticleId, setActiveManualArticleId] = useState<string>(
    () => focusTarget?.articleId ?? 'radial_hub_status'
  );

  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const clearCardSelection = () => {
    setSelectedSkillId(null);
    setSelectedEnemy(null);
    setSelectedWeapon(null);
    setSelectedPet(null);
    setSelectedEffectId(null);
    setSelectedClassId(null);
    setSelectedSpecId(null);
    setSelectedCardRuleId(null);
  };

  const handleSelectTab = (tab: EncyclopaediaTab) => {
    setActiveTab(tab);
    clearCardSelection();
  };

  const playableClasses = useMemo(() => SpriteManager.getPlayableClassesEncyclopaediaData(), []);
  const allWeapons = useMemo(() => {
    const mythics: LootItemTemplate[] = [];
    const nonMythicBestByKey = new Map<string, LootItemTemplate>();

    for (const item of EQUIPMENT_LOOT_POOL) {
      if (item.rarity === 'Mythic' || isUltraMythicItem(item)) {
        mythics.push(item);
        continue;
      }
      const key = `${item.name.trim().toLowerCase()}__${item.slot}`;
      const existing = nonMythicBestByKey.get(key);
      if (!existing) {
        nonMythicBestByKey.set(key, item);
      } else {
        const existingRank = RARITY_ORDER.indexOf(existing.rarity);
        const itemRank = RARITY_ORDER.indexOf(item.rarity);
        if (
          itemRank < existingRank ||
          (itemRank === existingRank && (item.minTier ?? 1) < (existing.minTier ?? 1))
        ) {
          nonMythicBestByKey.set(key, item);
        }
      }
    }

    const baseItems: LootItemTemplate[] = [];
    for (const baseTpl of nonMythicBestByKey.values()) {
      baseItems.push(
        resolveLootInstanceTemplate({ templateId: baseTpl.templateId, rarity: 'Basic' }) ?? baseTpl
      );
    }
    return [...baseItems, ...mythics];
  }, []);

  useEffect(() => {
    if (!focusTarget) return;
    setActiveTab(focusTarget.tab);
    setSearchQuery('');
    if (focusTarget.initialSearch) {
      setUniversalQuery(focusTarget.initialSearch);
    }
    if (focusTarget.articleId) {
      const art = ENCYCLOPEDIA_GLOSSARY_BY_ID[focusTarget.articleId];
      setActiveManualArticleId(focusTarget.articleId);
      if (art) {
        setActiveManualChapterId(art.chapterId);
      } else if (focusTarget.chapterId) {
        setActiveManualChapterId(focusTarget.chapterId);
      }
    } else if (focusTarget.chapterId) {
      setActiveManualChapterId(focusTarget.chapterId);
    }
    setSkillSourceFilter('all');
    setSkillClassFilter('all');
    setGearSlotFilter('All');
    setWeaponClassFilter('all');
    setSlainFilter('all');
    setCategoryFilter('all');
    setBossFilter('all');
    setPetUnlockFilter('all');
    setPetRoleFilter('all');
    setPetTypeFilter('all');
    setPetRarityFilter('all');
    setEffectFilter('all');
    setSelectedEnemy(
      focusTarget.enemyId ? ENEMY_BESTIARY[focusTarget.enemyId] ?? null : null
    );
    setSelectedWeapon(
      focusTarget.templateId
        ? (() => {
            const direct = allWeapons.find((w) => w.templateId === focusTarget.templateId);
            if (direct) return direct;
            const raw = EQUIPMENT_LOOT_POOL.find((w) => w.templateId === focusTarget.templateId);
            if (!raw) return null;
            if (raw.rarity === 'Mythic' || isUltraMythicItem(raw)) return raw;
            const byName = allWeapons.find(
              (w) =>
                w.rarity !== 'Mythic' &&
                !isUltraMythicItem(w) &&
                w.slot === raw.slot &&
                w.name.trim().toLowerCase() === raw.name.trim().toLowerCase()
            );
            return (
              byName ??
              resolveLootInstanceTemplate({ templateId: raw.templateId, rarity: 'Basic' }) ??
              raw
            );
          })()
        : null
    );
    setSelectedPet(
      focusTarget.petId
        ? PET_CATALOG.find((p) => p.id === focusTarget.petId) ?? null
        : null
    );
    setSelectedEffectId(focusTarget.effectId ?? null);
    setSelectedDamageTypeId(focusTarget.damageTypeId ?? null);

    let matchedClassId: string | null = null;
    if (focusTarget.subClassId) {
      const normalized = focusTarget.subClassId.replace(/_(\d+)$/, '_t$1');
      const bySub = playableClasses.find(
        (c) => c.id === focusTarget.subClassId || c.id === normalized
      );
      if (bySub) matchedClassId = bySub.id;
    }
    if (!matchedClassId && focusTarget.classArchetype) {
      const archMatches = playableClasses.filter(
        (c) => c.archetype === focusTarget.classArchetype
      );
      if (archMatches.length > 0) {
        const picked =
          focusTarget.classArchetype === hero.archetype
            ? [...archMatches].reverse().find((c) => c.tier <= hero.tier) ?? archMatches[0]
            : archMatches[0];
        matchedClassId = picked.id;
      }
    }
    setSelectedClassId(matchedClassId);
    setSelectedSpecId(focusTarget.specId ?? null);
    if (focusTarget.classArchetype) {
      setClassViewFilter(focusTarget.classArchetype);
    } else if (focusTarget.specId) {
      setClassViewFilter('specialisations');
    }
    setSelectedCardRuleId(null);
    setSelectedSkillId(focusTarget.skillId ?? null);
    if (focusTarget.tab === 'tiers') {
      setSelectedGuideTier(Math.max(1, Math.min(10, hero.tier)));
    }
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusTarget, playableClasses, allWeapons, hero.archetype, hero.tier]);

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
  const purchasedSet = useMemo(
    () => new Set(hero.purchasedSkillIds ?? []),
    [hero.purchasedSkillIds]
  );
  const equippedSkillSet = useMemo(
    () => new Set(hero.equippedActiveSkillIds ?? []),
    [hero.equippedActiveSkillIds]
  );
  const equippedEchoSet = useMemo(
    () => new Set(hero.inheritedSkillIds ?? []),
    [hero.inheritedSkillIds]
  );
  const unlockedSpecSet = useMemo(
    () => new Set(hero.unlockedSpecialisationIds ?? []),
    [hero.unlockedSpecialisationIds]
  );

  const selectedSkillEntry: SkillDefinition | null = useMemo(
    () => (selectedSkillId ? ALL_SKILLS.find((s) => s.id === selectedSkillId) ?? null : null),
    [selectedSkillId]
  );
  const selectedEchoEntry: AncestralEchoDefinition | null = useMemo(
    () =>
      selectedSkillId
        ? ANCESTRAL_ECHO_CATALOG.find((e) => e.id === selectedSkillId) ?? null
        : null,
    [selectedSkillId]
  );

  const filteredCatalogSkills = useMemo(() => {
    if (skillSourceFilter === 'echo') return [];
    const list = ALL_SKILLS.filter((s) => {
      const isShop = s.source === 'shop';
      const isSpec = s.source === 'specialisation';
      if (skillSourceFilter === 'class' && (isShop || isSpec)) return false;
      if (skillSourceFilter === 'specialisation' && !isSpec) return false;
      if (skillSourceFilter === 'shop' && !isShop) return false;
      if (skillClassFilter !== 'all') {
        if (isSpec) {
          const parentSpec = SPECIALISATION_BY_ID[s.milestoneId];
          if (!parentSpec || !parentSpec.playstyleTags.includes(skillClassFilter)) return false;
        } else if (s.archetype !== skillClassFilter) {
          return false;
        }
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const parentSpecName = isSpec ? (SPECIALISATION_BY_ID[s.milestoneId]?.name.toLowerCase() ?? '') : '';
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.element.toLowerCase().includes(q) ||
        s.archetype.toLowerCase().includes(q) ||
        parentSpecName.includes(q)
      );
    });
    if (skillSortBy === 'default') return list;
    return [...list].sort((a, b) => {
      if (skillSortBy === 'tier_asc') return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
      if (skillSortBy === 'tier_desc') return b.tierUnlock - a.tierUnlock || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
  }, [skillSourceFilter, skillClassFilter, skillSortBy, searchQuery]);

  const filteredCatalogEchoes = useMemo(() => {
    if (
      skillSourceFilter === 'class' ||
      skillSourceFilter === 'specialisation' ||
      skillSourceFilter === 'shop'
    ) {
      return [];
    }
    const list = ANCESTRAL_ECHO_CATALOG.filter((e) => {
      if (skillClassFilter !== 'all' && e.sourceArchetype !== skillClassFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const roleLabel = ECHO_FRAGMENT_ROLE_LABELS[e.fragmentRole].toLowerCase();
      const flavorLabel = ECHO_FLAVOR_CATEGORY_LABELS[e.flavorCategory].toLowerCase();
      const matchedLineText = RESONANCE_LINE_GUIDES.filter((g) => g.roles.includes(e.fragmentRole))
        .map((g) => `${g.lineName} ${g.ultimateName}`.toLowerCase())
        .join(' ');
      return (
        e.name.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.sourceClassTitle.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.element.toLowerCase().includes(q) ||
        flavorLabel.includes(q) ||
        roleLabel.includes(q) ||
        matchedLineText.includes(q)
      );
    });
    if (skillSortBy === 'default') return list;
    return [...list].sort((a, b) => {
      if (skillSortBy === 'tier_asc') return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
      if (skillSortBy === 'tier_desc') return b.tierUnlock - a.tierUnlock || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
  }, [skillSourceFilter, skillClassFilter, skillSortBy, searchQuery]);

  const killCounts = hero.enemyKillCounts ?? {};
  const allEnemies = useMemo(() => Object.values(ENEMY_BESTIARY), []);

  const totalSlainSpecies = useMemo(
    () => allEnemies.filter((e) => (killCounts[e.id] ?? 0) > 0).length,
    [allEnemies, killCounts]
  );

  const filteredEnemies = useMemo(() => {
    return allEnemies
      .filter((e) => {
        const kills = killCounts[e.id] ?? 0;
        if (slainFilter === 'slain' && kills === 0) return false;
        if (slainFilter === 'unslain' && kills > 0) return false;

        if (categoryFilter !== 'all') {
          if (categoryFilter === 'World Boss') {
            if (!e.isBoss) return false;
          } else {
            if (e.category !== categoryFilter) return false;
          }
        }

        if (bossFilter === 'bosses' && !e.isBoss) return false;
        if (bossFilter === 'regulars' && e.isBoss) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const biomeName = BIOMES[e.biome]?.countryLabel.toLowerCase() ?? '';
          const matchName = e.name.toLowerCase().includes(q);
          const matchLore = (e.lore ?? '').toLowerCase().includes(q);
          const matchBiome = biomeName.includes(q);
          const matchFaction = (e.faction ?? '').toLowerCase().includes(q);
          if (!matchName && !matchLore && !matchBiome && !matchFaction) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (bestiarySortBy === 'level_asc') return a.level - b.level || a.name.localeCompare(b.name);
        if (bestiarySortBy === 'level_desc') return b.level - a.level || a.name.localeCompare(b.name);
        if (bestiarySortBy === 'name_asc') return a.name.localeCompare(b.name);
        const killsA = killCounts[a.id] ?? 0;
        const killsB = killCounts[b.id] ?? 0;
        if (killsA !== killsB) return killsB - killsA;
        return a.level - b.level;
      });
  }, [allEnemies, killCounts, slainFilter, categoryFilter, bossFilter, bestiarySortBy, searchQuery]);

  const filteredWeapons = useMemo(() => {
    const list = allWeapons.filter((w) => {
      if (gearSlotFilter !== 'All' && w.slot !== gearSlotFilter) {
        return false;
      }
      if (weaponClassFilter !== 'all' && !isItemUsableByClass(w, weaponClassFilter)) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchName = w.name.toLowerCase().includes(q);
      const matchLore = w.lore.toLowerCase().includes(q);
      const displayRaritySearch = isUltraMythicItem(w)
        ? 'ultra-mythic ultra mythic pinnacle'
        : w.rarity === 'Mythic'
        ? 'mythic'
        : 'base basic';
      const matchRarity = displayRaritySearch.includes(q);
      const matchSlot = w.slot.toLowerCase().includes(q);
      return matchName || matchLore || matchRarity || matchSlot;
    });

    if (armorySortBy === 'default') return list;
    return [...list].sort((a, b) => {
      const aRank = RARITY_ORDER.indexOf(a.rarity) * 2 + (isUltraMythicItem(a) ? 1 : 0);
      const bRank = RARITY_ORDER.indexOf(b.rarity) * 2 + (isUltraMythicItem(b) ? 1 : 0);
      if (armorySortBy === 'rarity_desc') {
        return bRank - aRank || (b.minTier ?? 1) - (a.minTier ?? 1) || a.name.localeCompare(b.name);
      }
      if (armorySortBy === 'rarity_asc') {
        return aRank - bRank || (a.minTier ?? 1) - (b.minTier ?? 1) || a.name.localeCompare(b.name);
      }
      if (armorySortBy === 'tier_desc') {
        return (b.minTier ?? 1) - (a.minTier ?? 1) || bRank - aRank || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [allWeapons, gearSlotFilter, weaponClassFilter, armorySortBy, searchQuery]);

  const visibleWeapons = useMemo(
    () => filteredWeapons.slice(0, weaponVisibleCount),
    [filteredWeapons, weaponVisibleCount]
  );

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return playableClasses.filter((c) => {
      if (!q && classViewFilter !== 'all' && classViewFilter !== 'specialisations') {
        if (c.archetype !== classViewFilter) return false;
      }
      if (!q) return true;
      return (
        c.subClassName.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.archetype.toLowerCase().includes(q) ||
        c.unlockedSkillName.toLowerCase().includes(q) ||
        c.signaturePassive.toLowerCase().includes(q)
      );
    });
  }, [playableClasses, searchQuery, classViewFilter]);

  const filteredSpecialisations = useMemo<SpecialisationDefinition[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && classViewFilter !== 'all' && classViewFilter !== 'specialisations') {
      return [];
    }
    return SPECIALISATIONS.filter((sp) => {
      if (!q) return true;
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.subtitle.toLowerCase().includes(q) ||
        sp.flavorLabel.toLowerCase().includes(q) ||
        sp.passiveName.toLowerCase().includes(q) ||
        sp.lore.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, classViewFilter]);

  const allEffects = useMemo<UnifiedEncyclopaediaEffect[]>(() => {
    const groupLabels: Record<StatModifierCatalogCategory, string> = {
      perm_buff: 'Permanent Buff (∞)',
      temp_buff: 'Temporary Buff',
      perm_debuff: 'Permanent Debuff (∞)',
      temp_debuff: 'Temporary Debuff',
    };

    const modifierEntries: UnifiedEncyclopaediaEffect[] = Object.values(STAT_MODIFIER_CATALOG).map((entry) => {
      const sources = ALL_SKILLS.flatMap((sk) => {
        const matched = sk.statModifiers?.find((m) => m.id === entry.id);
        if (!matched) return [];
        const srcTag =
          sk.source === 'shop'
            ? `Shop T${sk.tierUnlock}`
            : sk.source === 'specialisation'
            ? `Sub-Class T${sk.tierUnlock}`
            : `${sk.archetype.toUpperCase()} T${sk.tierUnlock}`;
        return [
          {
            id: sk.id,
            name: sk.name,
            detail: formatStatModifierBadgeText(matched),
            kind: `${srcTag} · ${sk.skillKind === 'spell' ? 'Spell' : 'Skill'}`,
          },
        ];
      });

      return {
        id: entry.id,
        group: entry.category,
        groupLabel: groupLabels[entry.category],
        title: entry.title,
        shortBadge: entry.shortBadge,
        durationSummary: `${entry.typicalRange} · ${entry.durationType === 'permanent' ? 'Entire Battle (∞)' : '3 Turns'}`,
        description: entry.description,
        stackingRule: entry.stackingRule,
        cleanseRule: entry.cleanseRule,
        badgeClass: entry.badgeClass,
        colorHex: entry.colorHex,
        direction: entry.direction,
        sources,
      };
    });

    const statusOrder: StatusEffectId[] = [
      'burning',
      'drenched',
      'cursed',
      'suspended',
      'bleeding',
      'maimed',
      'venom',
      'stunned',
      'oiled',
      'slowed',
      'shielded',
    ];

    const statusEntries: UnifiedEncyclopaediaEffect[] = statusOrder.map((statusId) => {
      const meta = STATUS_EFFECT_CATALOG[statusId];
      const tax = STATUS_TAXONOMY_MAP[statusId];
      const subLabel = `${tax.categoryLabel} Status · ${tax.scalingLabel}`;
      const sources = ALL_SKILLS.flatMap((sk) => {
        const hitsPrimary = sk.appliesStatus === statusId;
        const hitsSecondary = sk.secondaryStatus?.id === statusId;
        const hitsWard = statusId === 'shielded' && (sk.selfBuff === 'ironwall' || sk.selfBuff === 'eclipse_ward');
        if (!hitsPrimary && !hitsSecondary && !hitsWard) return [];
        const srcTag =
          sk.source === 'shop'
            ? `Shop T${sk.tierUnlock}`
            : sk.source === 'specialisation'
            ? `Sub-Class T${sk.tierUnlock}`
            : `${(sk.archetype === 'mage' ? 'OMNIMANCER' : sk.archetype.toUpperCase())} T${sk.tierUnlock}`;
        const chancePct = hitsPrimary
          ? Math.round((sk.statusChance ?? 1) * 100)
          : hitsSecondary
          ? Math.round((sk.secondaryStatus?.chance ?? 1) * 100)
          : 100;
        return [
          {
            id: sk.id,
            name: sk.name,
            detail: hitsWard ? '2T Guard' : `${chancePct}% Chance`,
            kind: `${srcTag} · ${sk.skillKind === 'spell' ? 'Magic Spell' : 'Physical Skill'}`,
          },
        ];
      });

      return {
        id: `status_${statusId}`,
        group: 'status',
        groupLabel: subLabel,
        title: tax.sourceDisplay,
        shortBadge: meta.label.toUpperCase(),
        durationSummary: `Default ${meta.defaultDuration} Turn${meta.defaultDuration === 1 ? '' : 's'}`,
        description: meta.shortRule,
        stackingRule: 'Re-applying refreshes remaining turns to the higher duration and upgrades potency to the higher caster level.',
        cleanseRule:
          statusId === 'shielded'
            ? 'Beneficial physical defensive ward; expires after its duration.'
            : 'Cleansed immediately on the Hero by Cleanse spells or a Reed-Honey Draught; expires naturally or upon Synergy detonation on enemies.',
        badgeClass: meta.badgeClass,
        colorHex: meta.colorHex,
        statusId,
        sources,
      };
    });

    const stanceEntries: UnifiedEncyclopaediaEffect[] = [
      {
        id: 'stance_guard',
        group: 'status',
        groupLabel: 'Defensive Ward',
        title: 'Guard Stance (Ironwall / Eclipse Ward)',
        shortBadge: 'GUARD',
        durationSummary: '1–2 Turns (-45% Incoming DMG)',
        description:
          'Halves DoT attrition and reduces incoming direct hit damage by 45%. Grants +25 Warrior Poise when struck and triggers Runeguard / Ankle-Seal reflections.',
        stackingRule: 'Defend grants 1T Guard; Ironwall Bulwark, Stalwart Brace, and Aether Sanctuary grant 2T Guard.',
        cleanseRule: 'Decrements by 1 turn after each enemy action phase.',
        badgeClass: 'bg-[#4BA3C7]/15 border-[#4BA3C7]/45 text-[#BAE6FD]',
        colorHex: '#4BA3C7',
        statusId: 'guard_stance',
        sources: ALL_SKILLS.filter((sk) => sk.selfBuff === 'ironwall' || sk.selfBuff === 'eclipse_ward').map((sk) => ({
          id: sk.id,
          name: sk.name,
          detail: '2T Guard',
          kind: `${sk.source === 'shop' ? `Shop T${sk.tierUnlock}` : sk.source === 'specialisation' ? `Sub-Class T${sk.tierUnlock}` : `${sk.archetype.toUpperCase()} T${sk.tierUnlock}`} · ${sk.skillKind === 'spell' ? 'Spell' : 'Skill'}`,
        })),
      },
      {
        id: 'stance_shadow_evade',
        group: 'status',
        groupLabel: 'Evasion Buff',
        title: 'Shadow Evade',
        shortBadge: 'EVADE',
        durationSummary: '2 Turns (55% Base Dodge)',
        description:
          'Cloaks the Hero in phantom afterimages, boosting base evasion chance to 55% (plus weather & Slow bonuses). Rogues gain +1 Shadow Charge on every dodge.',
        stackingRule: 'Refreshing resets duration to 2 turns.',
        cleanseRule: 'Decrements by 1 turn after each enemy action phase.',
        badgeClass: 'bg-[#2FB573]/15 border-[#2FB573]/45 text-[#6EE7B7]',
        colorHex: '#2FB573',
        statusId: 'shadow_evade',
        sources: ALL_SKILLS.filter((sk) => sk.selfBuff === 'shadow_evade').map((sk) => ({
          id: sk.id,
          name: sk.name,
          detail: '2T Evade',
          kind: `${sk.source === 'shop' ? `Shop T${sk.tierUnlock}` : sk.source === 'specialisation' ? `Sub-Class T${sk.tierUnlock}` : `${sk.archetype.toUpperCase()} T${sk.tierUnlock}`} · ${sk.skillKind === 'spell' ? 'Spell' : 'Skill'}`,
        })),
      },
      {
        id: 'stance_summon_companion',
        group: 'status',
        groupLabel: 'Companion Summon (Cap 3–6)',
        title: 'Battlefield Companions & Spirit Summons',
        shortBadge: '3–6 PACT',
        durationSummary: 'Until Slain · 3 Base / 4 T7+ Warden / 5 Spirit Warden / 6 Necro-Sovereign',
        description:
          'Summoned beasts, totems, and spirit familiars fight autonomously after every Hero action, radiate passive stat auras, amplify Pack-Command skills, and intercept incoming enemy strikes via Guard-Share. Active summon cap is 3 by default, 4 for Tier 7+ Warden, 5 for Spirit Warden Ascension, and 6 for Necro-Sovereign Ascension.',
        stackingRule:
          'Summons remain on the battlefield until slain or rotated out. Exceeding your active Summon Cap rotates out the oldest summon.',
        cleanseRule: 'Never expires from turn count; despawns only when companion HP reaches 0 or when rotated/sacrificed.',
        badgeClass: 'bg-teal-500/15 border-teal-400/45 text-teal-200',
        colorHex: '#14B8A6',
        statusId: 'summon_companion',
        sources: ALL_SKILLS.filter((sk) => Boolean(sk.summon)).map((sk) => ({
          id: sk.id,
          name: sk.name,
          detail: sk.summon!.name,
          kind: `${sk.source === 'shop' ? `Shop T${sk.tierUnlock}` : sk.source === 'specialisation' ? `Sub-Class T${sk.tierUnlock}` : `${sk.archetype.toUpperCase()} T${sk.tierUnlock}`} · Summon`,
        })),
      },
    ];

    return [...modifierEntries, ...statusEntries, ...stanceEntries];
  }, []);

  const filteredEffects = useMemo(() => {
    return allEffects.filter((eff) => {
      if (effectFilter !== 'all' && eff.group !== effectFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        eff.title.toLowerCase().includes(q) ||
        eff.groupLabel.toLowerCase().includes(q) ||
        eff.description.toLowerCase().includes(q) ||
        eff.stackingRule.toLowerCase().includes(q) ||
        eff.sources.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [allEffects, effectFilter, searchQuery]);

  const filteredCardRules = useMemo(() => {
    if (!searchQuery.trim()) return CARD_GAME_RULE_ENTRIES;
    const q = searchQuery.toLowerCase();
    return CARD_GAME_RULE_ENTRIES.filter(
      (rule) =>
        rule.title.toLowerCase().includes(q) ||
        rule.subtitle.toLowerCase().includes(q) ||
        rule.summary.toLowerCase().includes(q) ||
        rule.keyPoints.some(
          (kp) => kp.label.toLowerCase().includes(q) || kp.text.toLowerCase().includes(q)
        )
    );
  }, [searchQuery]);

  const ownedPetSet = useMemo(() => new Set(hero.ownedPetIds ?? []), [hero.ownedPetIds]);
  const unlockedPetCount = ownedPetSet.size;
  const heroTotalStats = useMemo(
    () => computeHeroTotalStats(hero, forgeEndgame),
    [hero, forgeEndgame]
  );
  const heroMaxWard = useMemo(() => {
    const prof = LINEAGE_PROFICIENCIES[hero.archetype];
    return Math.max(
      25,
      Math.round(heroTotalStats.maxHp * 0.45 * prof.wardPotencyMultiplier) + heroTotalStats.ward
    );
  }, [hero.archetype, heroTotalStats]);

  const filteredPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PET_CATALOG.filter((pet) => {
      const unlocked = ownedPetSet.has(pet.id);
      if (petUnlockFilter === 'unlocked' && !unlocked) return false;
      if (petUnlockFilter === 'locked' && unlocked) return false;
      if (petRoleFilter !== 'all' && pet.role !== petRoleFilter) return false;
      if (petTypeFilter !== 'all' && pet.petType !== petTypeFilter) return false;
      if (petRarityFilter !== 'all' && pet.rarity !== petRarityFilter) return false;
      if (!q) return true;
      const customName = unlocked ? getPetDisplayName(pet, hero.petCustomNames) : pet.name;
      const enemyNames = (pet.tamableEnemyIds ?? [])
        .map((id) => ENEMY_BESTIARY[id]?.name ?? id)
        .join(' ');
      const hay = [
        customName,
        pet.name,
        pet.petType,
        PET_TYPE_META[pet.petType].label,
        pet.role,
        PET_ROLE_META[pet.role].label,
        pet.rarity,
        pet.element,
        pet.lore,
        pet.biome ? BIOMES[pet.biome]?.countryLabel ?? pet.biome : '',
        enemyNames,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const rarityRank = (r: LootRarity) => RARITY_ORDER.indexOf(r);
    return [...list].sort((a, b) => {
      if (petSortBy === 'rarity') {
        const rDiff = rarityRank(b.rarity) - rarityRank(a.rarity);
        if (rDiff !== 0) return rDiff;
        if (b.tier !== a.tier) return b.tier - a.tier;
        return a.name.localeCompare(b.name);
      }
      if (petSortBy === 'type') {
        const tDiff = PET_TYPE_META[a.petType].label.localeCompare(PET_TYPE_META[b.petType].label);
        if (tDiff !== 0) return tDiff;
        const rDiff = rarityRank(b.rarity) - rarityRank(a.rarity);
        if (rDiff !== 0) return rDiff;
        return b.tier - a.tier;
      }
      if (petSortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (b.tier !== a.tier) return b.tier - a.tier;
      return rarityRank(b.rarity) - rarityRank(a.rarity);
    });
  }, [
    searchQuery,
    petUnlockFilter,
    petRoleFilter,
    petTypeFilter,
    petRarityFilter,
    petSortBy,
    ownedPetSet,
    hero.petCustomNames,
  ]);

  const obeliskTotals = useMemo(() => computeObeliskPassiveBonuses(hero), [hero]);

  const activeCardModal = useMemo<{
    card: EncyclopaediaCardData;
    onClose: () => void;
    onPrev?: () => void;
    onNext?: () => void;
    positionLabel?: string;
  } | null>(() => {
    if (activeTab === 'skills' && (selectedSkillEntry || selectedEchoEntry)) {
      const combined = [
        ...filteredCatalogSkills.map((sk) => ({ kind: 'skill' as const, id: sk.id, item: sk })),
        ...filteredCatalogEchoes.map((ec) => ({ kind: 'echo' as const, id: ec.id, item: ec })),
      ];
      const activeId = selectedSkillEntry?.id ?? selectedEchoEntry?.id ?? '';
      const idx = combined.findIndex((entry) => entry.id === activeId);
      const card = selectedSkillEntry
        ? buildSkillCardData(
            selectedSkillEntry,
            hero,
            purchasedSet,
            unlockedSubSet,
            unlockedSpecSet,
            equippedSkillSet
          )
        : buildEchoCardData(selectedEchoEntry!, hero, equippedEchoSet);

      return {
        card,
        onClose: () => setSelectedSkillId(null),
        onPrev:
          combined.length > 1 && idx >= 0
            ? () => setSelectedSkillId(combined[(idx - 1 + combined.length) % combined.length].id)
            : undefined,
        onNext:
          combined.length > 1 && idx >= 0
            ? () => setSelectedSkillId(combined[(idx + 1) % combined.length].id)
            : undefined,
        positionLabel: idx >= 0 ? `${idx + 1} / ${combined.length}` : undefined,
      };
    }

    if (activeTab === 'bestiary' && selectedEnemy) {
      const idx = filteredEnemies.findIndex((e) => e.id === selectedEnemy.id);
      return {
        card: buildEnemyCardData(selectedEnemy, killCounts[selectedEnemy.id] ?? 0),
        onClose: () => setSelectedEnemy(null),
        onPrev:
          filteredEnemies.length > 1 && idx >= 0
            ? () =>
                setSelectedEnemy(
                  filteredEnemies[(idx - 1 + filteredEnemies.length) % filteredEnemies.length]
                )
            : undefined,
        onNext:
          filteredEnemies.length > 1 && idx >= 0
            ? () => setSelectedEnemy(filteredEnemies[(idx + 1) % filteredEnemies.length])
            : undefined,
        positionLabel: idx >= 0 ? `${idx + 1} / ${filteredEnemies.length}` : undefined,
      };
    }

    if (activeTab === 'effects' && selectedEffectId) {
      const selectedEff = allEffects.find((e) => e.id === selectedEffectId);
      if (selectedEff) {
        const idx = filteredEffects.findIndex((e) => e.id === selectedEff.id);
        return {
          card: buildEffectCardData({
            ...selectedEff,
            icon: getEncyclopaediaEffectIcon(selectedEff),
          }),
          onClose: () => setSelectedEffectId(null),
          onPrev:
            filteredEffects.length > 1 && idx >= 0
              ? () =>
                  setSelectedEffectId(
                    filteredEffects[(idx - 1 + filteredEffects.length) % filteredEffects.length].id
                  )
              : undefined,
          onNext:
            filteredEffects.length > 1 && idx >= 0
              ? () =>
                  setSelectedEffectId(filteredEffects[(idx + 1) % filteredEffects.length].id)
              : undefined,
          positionLabel: idx >= 0 ? `${idx + 1} / ${filteredEffects.length}` : undefined,
        };
      }
    }

    if (activeTab === 'classes' && (selectedClassId || selectedSpecId)) {
      const combined = [
        ...filteredClasses.map((c) => ({ kind: 'class' as const, id: c.id })),
        ...filteredSpecialisations.map((sp) => ({ kind: 'spec' as const, id: sp.id })),
      ];
      const pickAt = (targetIdx: number) => {
        const target = combined[targetIdx];
        if (!target) return;
        setSelectedClassId(target.kind === 'class' ? target.id : null);
        setSelectedSpecId(target.kind === 'spec' ? target.id : null);
      };
      const bloodMageUnlocked = CRIMSON_MOON_DLC_ENABLED && isBloodMageAccountUnlocked();

      if (selectedClassId) {
        const entry = playableClasses.find((c) => c.id === selectedClassId);
        if (entry) {
          const idx = combined.findIndex((x) => x.kind === 'class' && x.id === entry.id);
          return {
            card: buildClassCardData(entry, {
              isLocked: entry.archetype === 'blood_mage' && !bloodMageUnlocked,
            }),
            onClose: () => setSelectedClassId(null),
            onPrev:
              combined.length > 1 && idx >= 0
                ? () => pickAt((idx - 1 + combined.length) % combined.length)
                : undefined,
            onNext:
              combined.length > 1 && idx >= 0
                ? () => pickAt((idx + 1) % combined.length)
                : undefined,
            positionLabel: idx >= 0 ? `${idx + 1} / ${combined.length}` : undefined,
          };
        }
      }
      if (selectedSpecId) {
        const sp = SPECIALISATION_BY_ID[selectedSpecId];
        if (sp) {
          const idx = combined.findIndex((x) => x.kind === 'spec' && x.id === sp.id);
          return {
            card: buildSpecialisationCardData(sp),
            onClose: () => setSelectedSpecId(null),
            onPrev:
              combined.length > 1 && idx >= 0
                ? () => pickAt((idx - 1 + combined.length) % combined.length)
                : undefined,
            onNext:
              combined.length > 1 && idx >= 0
                ? () => pickAt((idx + 1) % combined.length)
                : undefined,
            positionLabel: idx >= 0 ? `${idx + 1} / ${combined.length}` : undefined,
          };
        }
      }
    }

    if (activeTab === 'weapons' && selectedWeapon) {
      const idx = filteredWeapons.findIndex((w) => w.templateId === selectedWeapon.templateId);
      return {
        card: buildWeaponCardData(selectedWeapon),
        onClose: () => setSelectedWeapon(null),
        onPrev:
          filteredWeapons.length > 1 && idx >= 0
            ? () =>
                setSelectedWeapon(
                  filteredWeapons[(idx - 1 + filteredWeapons.length) % filteredWeapons.length]
                )
            : undefined,
        onNext:
          filteredWeapons.length > 1 && idx >= 0
            ? () => setSelectedWeapon(filteredWeapons[(idx + 1) % filteredWeapons.length])
            : undefined,
        positionLabel: idx >= 0 ? `${idx + 1} / ${filteredWeapons.length}` : undefined,
      };
    }

    if (activeTab === 'card_game' && selectedCardRuleId) {
      const rule = CARD_GAME_RULE_ENTRIES.find((r) => r.id === selectedCardRuleId);
      if (rule) {
        const idx = filteredCardRules.findIndex((r) => r.id === rule.id);
        return {
          card: buildCardGameRuleCardData(rule),
          onClose: () => setSelectedCardRuleId(null),
          onPrev:
            filteredCardRules.length > 1 && idx >= 0
              ? () =>
                  setSelectedCardRuleId(
                    filteredCardRules[(idx - 1 + filteredCardRules.length) % filteredCardRules.length].id
                  )
              : undefined,
          onNext:
            filteredCardRules.length > 1 && idx >= 0
              ? () =>
                  setSelectedCardRuleId(
                    filteredCardRules[(idx + 1) % filteredCardRules.length].id
                  )
              : undefined,
          positionLabel: idx >= 0 ? `${idx + 1} / ${filteredCardRules.length}` : undefined,
        };
      }
    }

    if (activeTab === 'pets' && selectedPet) {
      const idx = filteredPets.findIndex((p) => p.id === selectedPet.id);
      const isPetUnlocked = ownedPetSet.has(selectedPet.id);
      return {
        card: buildPetCardData(selectedPet, isPetUnlocked, hero),
        onClose: () => setSelectedPet(null),
        onPrev:
          filteredPets.length > 1 && idx >= 0
            ? () => setSelectedPet(filteredPets[(idx - 1 + filteredPets.length) % filteredPets.length])
            : undefined,
        onNext:
          filteredPets.length > 1 && idx >= 0
            ? () => setSelectedPet(filteredPets[(idx + 1) % filteredPets.length])
            : undefined,
        positionLabel: idx >= 0 ? `${idx + 1} / ${filteredPets.length}` : undefined,
      };
    }

    return null;
  }, [
    activeTab,
    allEffects,
    equippedEchoSet,
    equippedSkillSet,
    filteredCardRules,
    filteredCatalogEchoes,
    filteredCatalogSkills,
    filteredClasses,
    filteredEffects,
    filteredEnemies,
    filteredPets,
    filteredSpecialisations,
    filteredWeapons,
    hero,
    killCounts,
    ownedPetSet,
    playableClasses,
    purchasedSet,
    selectedCardRuleId,
    selectedClassId,
    selectedEchoEntry,
    selectedEffectId,
    selectedEnemy,
    selectedPet,
    selectedSkillEntry,
    selectedSpecId,
    selectedWeapon,
    unlockedSpecSet,
    unlockedSubSet,
  ]);

  const chapterGroups: {
    groupLabel: string;
    items: {
      id: EncyclopaediaTab;
      label: string;
      countLabel: string;
      accentHex: string;
      icon: ReactNode;
    }[];
  }[] = [
    {
      groupLabel: 'Core Systems',
      items: [
        {
          id: 'guide',
          label: 'Game Basics & How to Play',
          countLabel: 'Start Here',
          accentHex: '#FBBF24',
          icon: <PixelEncyclopaediaIcon className="w-4 h-4" />,
        },
        {
          id: 'tiers',
          label: 'World & Level Roadmap',
          countLabel: `Lv. ${hero.level}`,
          accentHex: '#38BDF8',
          icon: <PixelTrophyIcon className="w-4 h-4" />,
        },
        {
          id: 'classes',
          label: 'Classes & Specialisations',
          countLabel: `${playableClasses.length + SPECIALISATIONS.length}`,
          accentHex: '#C084FC',
          icon: <PixelShieldGuardIcon className="w-4 h-4" />,
        },
        {
          id: 'skills',
          label: 'Skills, Echoes & Runes',
          countLabel: `${ALL_SKILLS.length + ANCESTRAL_ECHO_CATALOG.length}`,
          accentHex: '#38BDF8',
          icon: <PixelWandStaffIcon className="w-4 h-4" />,
        },
        {
          id: 'damage_types',
          label: 'Damage Types & Synergies',
          countLabel: `${DAMAGE_TYPES_CODEX.length} Types`,
          accentHex: '#F97316',
          icon: <PixelSoulFlameIcon className="w-4 h-4" />,
        },
        {
          id: 'effects',
          label: 'Buffs, Debuffs & Statuses',
          countLabel: `${allEffects.length}`,
          accentHex: '#34D399',
          icon: <PixelXpSparkleIcon className="w-4 h-4" />,
        },
      ],
    },
    {
      groupLabel: 'Arsenal & Companions',
      items: [
        {
          id: 'weapons',
          label: 'Armory, Sets & Crafting',
          countLabel: allWeapons.length.toLocaleString(),
          accentHex: '#A855F7',
          icon: <PixelSwordSlashIcon className="w-4 h-4" />,
        },
        {
          id: 'constellation',
          label: 'Zodiac Astral Loom',
          countLabel: '12 Signs · 12 Slots',
          accentHex: '#7DD3FC',
          icon: <PixelRuneCrestIcon className="w-4 h-4" />,
        },
        {
          id: 'pets',
          label: 'Pets & Companions',
          countLabel: `${unlockedPetCount}/${PET_CATALOG.length}`,
          accentHex: '#F59E0B',
          icon: <PixelPetIcon className="w-4 h-4" />,
        },
      ],
    },
    {
      groupLabel: 'World & Endgame',
      items: [
        {
          id: 'live_events',
          label: 'Live Events & Seasons',
          countLabel:
            seasonalEvents.activeEvents.length > 0
              ? `${seasonalEvents.activeEvents.length} Live`
              : `${seasonalEvents.resolvedEvents.length} Seasons`,
          accentHex: '#22D3EE',
          icon: <PixelXpSparkleIcon className="w-4 h-4" />,
        },
        {
          id: 'bestiary',
          label: 'Bestiary & Bosses',
          countLabel: `${totalSlainSpecies}/${allEnemies.length}`,
          accentHex: '#D4A24C',
          icon: <PixelBossSkullIcon className="w-4 h-4" />,
        },
        {
          id: 'landmarks',
          label: 'World, Dungeons & Endgame',
          countLabel: `${REGIONAL_LORE_OBELISKS.length} Obelisks`,
          accentHex: '#38BDF8',
          icon: <PixelLandmarkPillarIcon className="w-4 h-4" />,
        },
        {
          id: 'card_game',
          label: 'Card Clash Rules',
          countLabel: `${CARD_GAME_RULE_ENTRIES.length} Chapters`,
          accentHex: '#10B981',
          icon: <PixelDeckCardsIcon className="w-4 h-4" />,
        },
      ],
    },
  ];

  const allChaptersFlat = chapterGroups.flatMap((g) => g.items);
  const currentChapterMeta = allChaptersFlat.find((c) => c.id === activeTab) ?? allChaptersFlat[0];

  const hasSearchFilterBar =
    activeTab === 'classes' ||
    activeTab === 'skills' ||
    activeTab === 'weapons' ||
    activeTab === 'bestiary' ||
    activeTab === 'pets' ||
    activeTab === 'effects' ||
    activeTab === 'card_game';

  const renderClassCard = (c: PlayableClassEncyclopaediaEntry) => (
    <button
      key={c.id}
      type="button"
      onClick={() => {
        setSelectedSpecId(null);
        setSelectedClassId(c.id);
      }}
      onMouseMove={handleEncyclopaediaTiltMove}
      onMouseLeave={handleEncyclopaediaTiltLeave}
      className="encyclopaedia-tilt-card bg-[#141822] border border-[#C084FC]/30 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3.5 hover:border-[#C084FC] shadow-lg text-left cursor-pointer"
    >
      <div className="flex items-start gap-3.5 w-full">
        <div className="w-16 h-16 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0 shadow-inner">
          <PixelSprite sprite={c.spriteKey} size={48} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
            <span className="text-[#C084FC] uppercase tracking-wider font-semibold">
              {c.name} · Tier {c.tier}
            </span>
            <span className="text-[#9AA4B2]">Lv. {c.levelReq}</span>
          </div>
          <h3 className="text-base font-bold text-[#F3F4F6] leading-snug break-words">{c.subClassName}</h3>
          <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-sky-300">
            <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{c.soulCost === 0 ? 'Free / Story Unlock' : `${c.soulCost.toLocaleString()} Souls`}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 text-xs text-[#C8D0DC] w-full">
        <p className="text-xs text-[#A3ACB9] leading-relaxed">{c.fantasy}</p>

        <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1 font-mono">
          <p className="text-[#F6E2B3] font-semibold">Skill: {c.unlockedSkillName}</p>
          <p className="text-[#38BDF8] text-[11px] leading-snug">{c.signaturePassive}</p>
        </div>

        <div className="bg-[#0D1017] border border-white/10 rounded-xl p-2 grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-[11px]">
          <div>
            <span className="text-[#8892A0] block text-[9px]">ATK</span>
            <strong className="text-emerald-400">{c.baseStats.atk}</strong>
          </div>
          <div>
            <span className="text-[#8892A0] block text-[9px]">MAG</span>
            <strong className="text-sky-400">{c.baseStats.mag}</strong>
          </div>
          <div>
            <span className="text-[#8892A0] block text-[9px]">DEF</span>
            <strong className="text-amber-400">{c.baseStats.def}</strong>
          </div>
        </div>
      </div>
    </button>
  );

  return (
    <div ref={topAnchorRef} className="space-y-4 min-w-0 max-w-full overflow-x-hidden">
      {/* Return Navigation Bar when deep-linked via a Book Icon */}
      {focusTarget?.returnTo && onReturnFromFocus && (
        <div className="bg-[#141822] border border-[#D4A24C]/45 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onReturnFromFocus(focusTarget.returnTo!)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#0D1017] text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Return to {focusTarget.returnTo.label}</span>
          </button>
          <span className="text-xs font-mono text-[#9AA4B2] break-words">
            Encyclopaedia Reference · {currentChapterMeta.label}
          </span>
        </div>
      )}

      {/* Universal First-Stop Fuzzy Search Bar (Always Available Across Every Encyclopedia Tab) */}
      <UniversalEncyclopediaSearchBar
        query={universalQuery}
        onQueryChange={setUniversalQuery}
        onOpenArticle={(articleId) => {
          const art = ENCYCLOPEDIA_GLOSSARY_BY_ID[articleId];
          setActiveTab('guide');
          clearCardSelection();
          setActiveManualArticleId(articleId);
          if (art) setActiveManualChapterId(art.chapterId);
          topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onJumpToCatalog={(target) => {
          setActiveTab(target.tab);
          clearCardSelection();
          if (target.classArchetype) setClassViewFilter(target.classArchetype);
          if (target.skillId) setSelectedSkillId(target.skillId);
          if (target.effectId) setSelectedEffectId(target.effectId);
          if (target.damageTypeId) setSelectedDamageTypeId(target.damageTypeId);
          if (target.enemyId && ENEMY_BESTIARY[target.enemyId]) {
            setSelectedEnemy(ENEMY_BESTIARY[target.enemyId]);
          }
          if (target.templateId) {
            const w = EQUIPMENT_LOOT_POOL.find((x) => x.templateId === target.templateId);
            if (w) setSelectedWeapon(w);
          }
          if (target.petId) {
            const p = PET_CATALOG.find((x) => x.id === target.petId);
            if (p) setSelectedPet(p);
          }
          topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      {/* Grand Archive Masthead */}
      <div className="bg-[#121621] border border-[#D4A24C]/30 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <PangaeaLogo size="header" className="hidden sm:block" />
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
              <PixelEncyclopaediaIcon className="w-4 h-4 shrink-0" />
              <span className="truncate">Pangaea Aeterna Encyclopaedia</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F4F6] break-words">
              {currentChapterMeta.label}
            </h2>
            <p className="text-xs text-[#9AA4B2] break-words">
              Complete guide to the Zodiac Astral Loom, Live Events, classes, skills, enemies, items, pets, and tier milestones.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums shrink-0 min-w-0">
          <div className="bg-[#0B0E14] border border-white/10 rounded-lg px-2 sm:px-3 py-2 min-w-0">
            <span className="text-[10px] text-[#8892A0] block truncate">Enemies</span>
            <strong className="text-[#FDE047]">{totalSlainSpecies}/{allEnemies.length}</strong>
          </div>
          <div className="bg-[#0B0E14] border border-white/10 rounded-lg px-2 sm:px-3 py-2 min-w-0">
            <span className="text-[10px] text-[#8892A0] block truncate">Pets</span>
            <strong className="text-[#F59E0B]">{unlockedPetCount}/{PET_CATALOG.length}</strong>
          </div>
          <div className="bg-[#0B0E14] border border-white/10 rounded-lg px-2 sm:px-3 py-2 min-w-0">
            <span className="text-[10px] text-[#8892A0] block truncate">Obelisks</span>
            <strong className="text-[#38BDF8]">{obeliskTotals.discoveredCount}/{REGIONAL_LORE_OBELISKS.length}</strong>
          </div>
        </div>
      </div>

      {/* Unified Split Workspace: Grouped Chapter Directory + Content Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)] gap-4 items-start min-w-0">
        <aside className="bg-[#11151E] border border-white/12 rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 lg:sticky lg:top-2 min-w-0">
          {chapterGroups.map((group) => (
            <div key={group.groupLabel} className="space-y-1.5 min-w-0">
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#8892A0] font-semibold">
                {group.groupLabel}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer min-w-0 ${
                        active
                          ? 'bg-[#1B2232] text-[#F8FAFC]'
                          : 'bg-transparent border-transparent text-[#9AA4B2] hover:bg-white/[0.04] hover:text-[#E2E8F0]'
                      }`}
                      style={active ? { borderColor: `${item.accentHex}88` } : undefined}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span style={{ color: item.accentHex }} className="shrink-0">
                          {item.icon}
                        </span>
                        <span className="text-xs font-semibold truncate">{item.label}</span>
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-[#8892A0] shrink-0">
                        {item.countLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <div className="min-w-0 max-w-full space-y-4">
          {/* Search & Contextual Filters (when viewing searchable catalogs) */}
          {hasSearchFilterBar && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#141822] border border-white/10 rounded-xl p-3 sm:p-4 min-w-0">
              <div className="relative w-full sm:flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8892A0]" />
                <input
                  type="text"
                  placeholder={
                    activeTab === 'skills'
                      ? 'Search skills, spells, echoes, or elements...'
                      : activeTab === 'bestiary'
                      ? 'Search mobs by name, lore, biome, or faction...'
                      : activeTab === 'pets'
                      ? 'Search pets by name, specialization, type, biome, or tamable enemy...'
                      : activeTab === 'effects'
                      ? 'Search permanent/temp buffs, debuffs, status effects, or spells...'
                      : activeTab === 'classes'
                      ? 'Search classes, subclasses, specialisations, or passives...'
                      : activeTab === 'card_game'
                      ? 'Search card clash rules, aether, kill stacks, ward, or duelist rewards...'
                      : 'Search gear by name, slot, rarity, or lore...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[40px] bg-[#0D1017] border border-white/15 rounded-lg pl-10 pr-8 py-2 text-xs text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-[#D4A24C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8892A0] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {activeTab === 'skills' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={skillSourceFilter}
                    onChange={(e) => setSkillSourceFilter(e.target.value as SkillSourceFilter)}
                    aria-label="Filter Skills by Source"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">Source: All</option>
                    <option value="class">Class Skills</option>
                    <option value="specialisation">Sub-Class Skills</option>
                    <option value="shop">Arcanum Shop</option>
                    <option value="echo">Ancestral Echoes</option>
                  </select>

                  <select
                    value={skillClassFilter}
                    onChange={(e) => setSkillClassFilter(e.target.value as 'all' | ArchetypeId)}
                    aria-label="Filter Skills and Fragments by Class"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Classes</option>
                    {LINEAGE_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {LINEAGE_META[id].short}
                      </option>
                    ))}
                  </select>

                  <select
                    value={skillSortBy}
                    onChange={(e) =>
                      setSkillSortBy(e.target.value as 'default' | 'tier_asc' | 'tier_desc' | 'name_asc')
                    }
                    aria-label="Sort Skills and Echoes"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#F6E2B3]"
                  >
                    <option value="default">Sort By: Catalog Order</option>
                    <option value="tier_asc">Sort By: Tier (Low → High)</option>
                    <option value="tier_desc">Sort By: Tier (High → Low)</option>
                    <option value="name_asc">Sort By: Name (A–Z)</option>
                  </select>
                </div>
              )}

              {activeTab === 'bestiary' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={slainFilter}
                    onChange={(e) => setSlainFilter(e.target.value as SlainFilter)}
                    aria-label="Filter Bestiary by Discovery"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Species</option>
                    <option value="slain">Discovered (Slain &gt; 0)</option>
                    <option value="unslain">Undiscovered</option>
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
                    aria-label="Filter Bestiary by Category"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Categories</option>
                    <option value="Myth">Myth</option>
                    <option value="Legend">Legend</option>
                    <option value="Historical Warrior">Historical Warrior</option>
                    <option value="World Boss">World Boss</option>
                  </select>

                  <select
                    value={bossFilter}
                    onChange={(e) => setBossFilter(e.target.value as BossFilter)}
                    aria-label="Filter Bestiary by Rank"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Ranks</option>
                    <option value="bosses">Bosses Only</option>
                    <option value="regulars">Regular Mobs</option>
                  </select>

                  <select
                    value={bestiarySortBy}
                    onChange={(e) =>
                      setBestiarySortBy(
                        e.target.value as 'kills_desc' | 'level_asc' | 'level_desc' | 'name_asc'
                      )
                    }
                    aria-label="Sort Bestiary Entries"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#F6E2B3]"
                  >
                    <option value="kills_desc">Sort By: Most Slain</option>
                    <option value="level_asc">Sort By: Level (Low → High)</option>
                    <option value="level_desc">Sort By: Level (High → Low)</option>
                    <option value="name_asc">Sort By: Name (A–Z)</option>
                  </select>
                </div>
              )}

              {activeTab === 'effects' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={effectFilter}
                    onChange={(e) => setEffectFilter(e.target.value as EffectFilter)}
                    aria-label="Filter Effects by Type"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">Type: All Effects ({allEffects.length})</option>
                    <option value="perm_buff">Permanent Buffs (∞)</option>
                    <option value="temp_buff">Temporary Buffs</option>
                    <option value="perm_debuff">Permanent Debuffs (∞)</option>
                    <option value="temp_debuff">Temporary Debuffs</option>
                    <option value="status">Status Effects</option>
                  </select>
                </div>
              )}

              {activeTab === 'weapons' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={gearSlotFilter}
                    onChange={(e) => {
                      setGearSlotFilter(e.target.value as EquipmentSlot | 'All');
                      setWeaponVisibleCount(48);
                    }}
                    aria-label="Filter Gear by Slot"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="All">All 7 Slots</option>
                    {EQUIPMENT_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={weaponClassFilter}
                    onChange={(e) => {
                      setWeaponClassFilter(e.target.value as 'all' | ArchetypeId);
                      setWeaponVisibleCount(48);
                    }}
                    aria-label="Filter Gear by Class"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Classes</option>
                    {LINEAGE_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {LINEAGE_META[id].short}
                      </option>
                    ))}
                  </select>

                  <select
                    value={armorySortBy}
                    onChange={(e) => {
                      setArmorySortBy(
                        e.target.value as 'default' | 'rarity_desc' | 'rarity_asc' | 'tier_desc' | 'name_asc'
                      );
                      setWeaponVisibleCount(48);
                    }}
                    aria-label="Sort Armory Gear"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#F6E2B3]"
                  >
                    <option value="default">Sort By: Catalog Order</option>
                    <option value="rarity_desc">Sort By: Rarity (Highest First)</option>
                    <option value="rarity_asc">Sort By: Rarity (Lowest First)</option>
                    <option value="tier_desc">Sort By: Tier (Highest First)</option>
                    <option value="name_asc">Sort By: Name (A–Z)</option>
                  </select>
                </div>
              )}

              {activeTab === 'pets' && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={petUnlockFilter}
                    onChange={(e) => setPetUnlockFilter(e.target.value as 'all' | 'unlocked' | 'locked')}
                    aria-label="Filter Pets by Unlock Status"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Pets ({PET_CATALOG.length})</option>
                    <option value="unlocked">Unlocked ({unlockedPetCount})</option>
                    <option value="locked">Locked ({PET_CATALOG.length - unlockedPetCount})</option>
                  </select>

                  <select
                    value={petRoleFilter}
                    onChange={(e) => setPetRoleFilter(e.target.value as PetRole | 'all')}
                    aria-label="Filter Pets by Specialization"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Specializations</option>
                    {(Object.keys(PET_ROLE_META) as PetRole[]).map((role) => (
                      <option key={role} value={role}>
                        {PET_ROLE_META[role].label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={petTypeFilter}
                    onChange={(e) => setPetTypeFilter(e.target.value as PetType | 'all')}
                    aria-label="Filter Pets by Type"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Types</option>
                    {(Object.keys(PET_TYPE_META) as PetType[]).map((t) => (
                      <option key={t} value={t}>
                        {PET_TYPE_META[t].label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={petRarityFilter}
                    onChange={(e) => setPetRarityFilter(e.target.value as LootRarity | 'all')}
                    aria-label="Filter Pets by Rarity"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="all">All Rarities</option>
                    {RARITY_ORDER.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <select
                    value={petSortBy}
                    onChange={(e) => setPetSortBy(e.target.value as 'rarity' | 'type' | 'tier' | 'name')}
                    aria-label="Sort Pets"
                    className="min-h-[40px] max-w-full min-w-0 bg-[#0D1017] border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs text-[#C8D0DC]"
                  >
                    <option value="rarity">Sort: Rarity</option>
                    <option value="type">Sort: Type</option>
                    <option value="tier">Sort: Tier</option>
                    <option value="name">Sort: Name</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* CHAPTER 1: FIRST-STOP WIKI DASHBOARD (7 Chapters + A-Z Index + Cross-Links + Taweret Review) */}
          {activeTab === 'guide' && (
            <div className="space-y-5">
              <EncyclopediaManualDashboard
                hero={hero}
                activeChapterId={activeManualChapterId}
                activeArticleId={activeManualArticleId}
                onSelectChapter={setActiveManualChapterId}
                onSelectArticle={setActiveManualArticleId}
                onJumpToCatalog={(target) => {
                  setActiveTab(target.tab);
                  clearCardSelection();
                  if (target.classArchetype) setClassViewFilter(target.classArchetype);
                  if (target.effectId) setSelectedEffectId(target.effectId);
                  if (target.enemyId && ENEMY_BESTIARY[target.enemyId]) {
                    setSelectedEnemy(ENEMY_BESTIARY[target.enemyId]);
                  }
                  if (target.templateId) {
                    const w = EQUIPMENT_LOOT_POOL.find((x) => x.templateId === target.templateId);
                    if (w) setSelectedWeapon(w);
                  }
                  if (target.petId) {
                    const p = PET_CATALOG.find((x) => x.id === target.petId);
                    if (p) setSelectedPet(p);
                  }
                  topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                onOpenTaweretGuide={onOpenTaweretGuide}
              />

              {/* Simple 4-Step Game Loop */}
              <div className="bg-[#141822] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <h3 className="text-sm sm:text-base font-bold text-[#FBBF24]">
                    How To Play (The Core Loop)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGuideTier(Math.max(1, Math.min(10, hero.tier)));
                      handleSelectTab('tiers');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/45 text-xs font-semibold text-[#7DD3FC] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>See Advice for Your Tier (T{hero.tier})</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-[#38BDF8]">1. Explore &amp; Fight Monsters</p>
                    <p className="text-[#CBD5E1] leading-relaxed">
                      Walk around the map to fight creatures, claim chests, and discover towns and Obelisks. Every fight earns XP, Gold, Souls, and equipment drops.
                    </p>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-[#FBBF24]">2. Level Up Skills with Souls</p>
                    <p className="text-[#CBD5E1] leading-relaxed">
                      All 8 Lineages, 16 Ascensions, and 9 active slots are unlocked immediately. Spend collected Souls in Spells &amp; Skills to rank up Exclusive Lineage &amp; Beast Morph skills from Rank 1 to Rank 10.
                    </p>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-[#34D399]">3. Gear Up &amp; Pick Skills</p>
                    <p className="text-[#CBD5E1] leading-relaxed">
                      Equip better weapons and armor across all 7 slots, buy extra spells at regional Spell Shops, and equip a Companion Pet to fight alongside you.
                    </p>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-[#C084FC]">4. Conquer Bosses, Dungeons &amp; Endgame</p>
                    <p className="text-[#CBD5E1] leading-relaxed">
                      Take on Regional Dungeons, Raids, the Shattered Gauntlet, and the Astral Spire as you grow. Check the Chapters on the left whenever you want details on a specific system.
                    </p>
                  </div>
                </div>
              </div>

              {/* Combat Basics */}
              <div className="bg-[#141822] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-[#38BDF8] flex items-center gap-2 border-b border-white/10 pb-2.5">
                  <PixelSwordSlashIcon className="w-4 h-4" />
                  <span>Combat Basics</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-white">Defend &amp; Recover</p>
                    <p className="text-[#B7C0CE] leading-relaxed">
                      Choosing <strong className="text-white">Defend</strong> reduces incoming attack damage by 45%, halves burn/bleed/poison ticks, and restores some Class Resource so you can cast big skills next turn.
                    </p>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-white">Weaknesses &amp; Elements</p>
                    <p className="text-[#B7C0CE] leading-relaxed">
                      Look at the element icons under an enemy&apos;s name. Hitting a <strong className="text-emerald-300">Weakness</strong> deals heavy extra damage and charges your Echo meter faster.
                    </p>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-1">
                    <p className="font-bold text-white">Pets &amp; Summons</p>
                    <p className="text-[#B7C0CE] leading-relaxed">
                      Your <strong className="text-white">Pet</strong> cannot be killed, boosts your stats, and acts automatically after your turn. Field <strong className="text-white">Summons</strong> fight beside you (up to 3 active at once).
                    </p>
                  </div>
                </div>
              </div>

              {/* Simple Currency Overview */}
              <div className="bg-[#141822] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3]">
                  What Each Currency Does
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#CBD5E1] leading-relaxed">
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
                    <PixelGoldCoinIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[#FDE047]">Gold</p>
                      <p className="text-[#9AA4B2]">Used at Spell Shops for spells, pets, potions, and resting at camp.</p>
                    </div>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
                    <PixelSoulFlameIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sky-300">Souls</p>
                      <p className="text-[#9AA4B2]">Earned from fights and bounties to level up Exclusive Lineage &amp; Beast Morph skills (Ranks 1–10) and Specialisations.</p>
                    </div>
                  </div>
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
                    <PixelSoulFlameIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-fuchsia-300">Reaped Souls</p>
                      <p className="text-[#9AA4B2]">Endgame currency from Death&apos;s Ledger used for Tartarus, Pale Bastion wings, and skill sockets.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CHAPTER 2: WORLD & LEVEL PROGRESSION ROADMAP */}
          {activeTab === 'tiers' && (() => {
            const currentTierInfo =
              TIER_ROADMAP_GUIDE.find((t) => t.tier === selectedGuideTier) ?? TIER_ROADMAP_GUIDE[0];
            const heroClampedTier = Math.max(1, Math.min(10, hero.tier));
            const isHeroCurrentTier = currentTierInfo.tier === heroClampedTier;

            return (
              <div className="space-y-4">
                {/* Milestone Selector Bar */}
                <div className="bg-[#141822] border border-[#38BDF8]/35 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[#7DD3FC]">
                        World &amp; Level Progression Roadmap
                      </h3>
                      <p className="text-xs text-[#9AA4B2]">
                        Explore every level milestone from Albion to the Astral Spire and Pale Bastion.
                      </p>
                    </div>
                    {selectedGuideTier !== heroClampedTier && (
                      <button
                        type="button"
                        onClick={() => setSelectedGuideTier(heroClampedTier)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#38BDF8] text-[#0B0E14] text-xs font-bold cursor-pointer"
                      >
                        Jump to Your Tier (T{heroClampedTier})
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    {TIER_ROADMAP_GUIDE.map((entry) => {
                      const active = entry.tier === selectedGuideTier;
                      const isCurrent = entry.tier === heroClampedTier;
                      return (
                        <button
                          key={`tier-btn-${entry.tier}`}
                          type="button"
                          onClick={() => setSelectedGuideTier(entry.tier)}
                          className={`min-h-[42px] px-2 py-1.5 rounded-lg border text-center font-mono transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#0B0E14] font-bold'
                              : isCurrent
                                ? 'bg-[#172538] border-[#38BDF8]/70 text-[#E0F2FE]'
                                : 'bg-[#0D1017] border-white/10 text-[#9AA4B2] hover:text-white hover:border-white/25'
                          }`}
                        >
                          <span className="text-xs font-bold block">T{entry.tier}</span>
                          <span className="text-[9px] block opacity-80">
                            {isCurrent ? 'You' : `Lv.${entry.levelReq}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Tier Breakdown */}
                <div className="bg-[#141822] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#38BDF8] font-bold">
                          Tier {currentTierInfo.tier}
                        </span>
                        {isHeroCurrentTier && (
                          <span className="text-emerald-300 font-semibold">· Your Current Tier</span>
                        )}
                      </div>
                      <h4 className="text-base sm:text-lg font-bold text-[#F3F4F6]">
                        {currentTierInfo.phaseTitle}
                      </h4>
                      <p className="text-xs text-[#CBD5E1]">{currentTierInfo.headline}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                      <div className="bg-[#0D1017] border border-white/10 rounded-lg px-3 py-1.5">
                        <span className="text-[10px] text-[#8892A0] block">Level Needed</span>
                        <strong className="text-[#FDE047]">Lv. {currentTierInfo.levelReq}</strong>
                      </div>
                      <div className="bg-[#0D1017] border border-white/10 rounded-lg px-3 py-1.5">
                        <span className="text-[10px] text-[#8892A0] block">Class Unlock</span>
                        <strong className="text-sky-300 inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3 h-3 shrink-0" />
                          {currentTierInfo.soulCost === 0
                            ? 'Free'
                            : currentTierInfo.soulCost.toLocaleString()}
                        </strong>
                      </div>
                      <div className="bg-[#0D1017] border border-white/10 rounded-lg px-3 py-1.5">
                        <span className="text-[10px] text-[#8892A0] block">Skill Slots</span>
                        <strong className="text-emerald-300">{currentTierInfo.skillSlots} Active</strong>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#0D1017] border border-emerald-400/25 rounded-xl p-4 space-y-2.5">
                      <p className="text-xs font-bold text-emerald-300 uppercase tracking-wide font-mono">
                        What Matters Most at Tier {currentTierInfo.tier}
                      </p>
                      <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed list-disc pl-4">
                        {currentTierInfo.importantNow.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#0D1017] border border-amber-400/25 rounded-xl p-4 space-y-2.5">
                      <p className="text-xs font-bold text-[#FBBF24] uppercase tracking-wide font-mono">
                        {currentTierInfo.tier < 10
                          ? `Getting Ready for Tier ${currentTierInfo.tier + 1}`
                          : 'Endgame Goals at Tier 10'}
                      </p>
                      <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed list-disc pl-4">
                        {currentTierInfo.nextTierPrep.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Realm Portals & Quick-Launch Pantheon */}
                  <RoadmapRealmPortalsSection
                    hero={hero}
                    selectedGuideTier={currentTierInfo.tier}
                    defeatedStandardRealms={
                      defeatedStandardRealms ?? hero.defeatedStandardRealms ?? []
                    }
                    claimedRealmBlessings={
                      claimedRealmBlessings ?? hero.claimedRealmBlessings ?? []
                    }
                    icelandRealmRoomUnlocked={Boolean(
                      icelandRealmRoomUnlocked || hero.icelandRealmRoomUnlocked
                    )}
                    isDevRealmsUnlocked={isDevRealmsUnlocked}
                    onQuickLaunchRealmPortal={onQuickLaunchRealmPortal}
                    onSelectTier10={() => setSelectedGuideTier(10)}
                  />

                  {/* Clean Reference Table for Level & World Milestones */}
                  <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3.5 space-y-2">
                    <p className="text-[11px] font-mono font-bold text-[#C084FC]">
                      World Scaling &amp; Level Benchmarks
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums text-[#CBD5E1]">
                      {TIER_ROADMAP_GUIDE.map((row) => (
                        <button
                          key={`cost-row-${row.tier}`}
                          type="button"
                          onClick={() => setSelectedGuideTier(row.tier)}
                          className={`rounded-lg px-2.5 py-1.5 border text-left transition-colors cursor-pointer ${
                            row.tier === selectedGuideTier
                              ? 'bg-[#1B2232] border-[#38BDF8]/60 text-white'
                              : 'bg-[#141822] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <span className="text-[#9AA4B2] block">Milestone {row.tier} · Lv.{row.levelReq}</span>
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                            9 Slots Open
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#9AA4B2] pt-1">
                      All 8 Lineages (including Blood Mage) and 16 Ascensions are unlocked from creation—spend Souls directly to level Exclusive &amp; Morph skills up to Rank 10.
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* CHAPTER 3: CLASSES & SPECIALISATIONS */}
          {activeTab === 'classes' && (() => {
            const isSearching = searchQuery.trim().length > 0;
            const visibleLineages = isSearching
              ? LINEAGE_ORDER.filter((id) => filteredClasses.some((c) => c.archetype === id))
              : classViewFilter === 'specialisations'
              ? []
              : classViewFilter === 'all'
              ? LINEAGE_ORDER
              : [classViewFilter];

            return (
              <div className="space-y-4">
                {/* Lineage & Specialisation Selector Bar */}
                <div className="bg-[#141822] border border-white/12 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setClassViewFilter('all')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      classViewFilter === 'all'
                        ? 'bg-[#C084FC] border-[#C084FC] text-[#0D1017]'
                        : 'bg-[#0D1017] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    All Lineages ({playableClasses.length})
                  </button>
                  {LINEAGE_ORDER.map((archId) => {
                    const meta = LINEAGE_META[archId];
                    const active = classViewFilter === archId;
                    return (
                      <button
                        key={`cls-tab-${archId}`}
                        type="button"
                        onClick={() => setClassViewFilter(archId)}
                        style={
                          active
                            ? { backgroundColor: meta.accentHex, borderColor: meta.accentHex }
                            : undefined
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'text-[#0B0E14]'
                            : 'bg-[#0D1017] border-white/10 text-[#CBD5E1] hover:border-white/25'
                        }`}
                      >
                        <span style={{ color: active ? '#0B0E14' : meta.accentHex }}>{meta.icon}</span>
                        <span>{meta.short}</span>
                        {hero.archetype === archId && (
                          <span className="text-[10px] font-mono opacity-80">★</span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setClassViewFilter('specialisations')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      classViewFilter === 'specialisations'
                        ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                        : 'bg-[#0D1017] border-white/10 text-[#F6E2B3] hover:border-[#D4A24C]/50'
                    }`}
                  >
                    Specialisations ({SPECIALISATIONS.length})
                  </button>
                </div>

                {/* Selected Lineage Tiers */}
                {visibleLineages.map((archId) => {
                  const meta = LINEAGE_META[archId];
                  const tree = ARCHETYPE_TREES[archId];
                  const prof = LINEAGE_PROFICIENCIES[archId];
                  const archClasses = filteredClasses.filter((c) => c.archetype === archId);
                  if (archClasses.length === 0) return null;

                  return (
                    <div
                      key={`lineage-block-${archId}`}
                      className="bg-[#11151E] border border-white/12 rounded-2xl p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span style={{ color: meta.accentHex }}>{meta.icon}</span>
                            <h3 className="text-base font-bold" style={{ color: meta.accentHex }}>
                              {tree.title}
                            </h3>
                            {hero.archetype === archId && (
                              <span className="text-[10px] font-mono uppercase text-sky-300">
                                · Current Class
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#C8D0DC]">{tree.fantasy}</p>
                          <p className="text-[11px] font-mono text-[#9AA4B2]">
                            Resource: {tree.resourceName} · {prof.statBoostSummary}
                          </p>
                        </div>
                        <span className="text-xs font-mono text-[#9AA4B2] tabular-nums">
                          {archClasses.length} Tiers
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {archClasses.map(renderClassCard)}
                      </div>
                    </div>
                  );
                })}

                {/* Universal Sub-Class Specialisations */}
                {filteredSpecialisations.length > 0 && (
                  <div className="bg-[#11151E] border border-[#D4A24C]/30 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-[#D4A24C]">
                          Universal Sub-Class Specialisations ({filteredSpecialisations.length})
                        </h3>
                        <p className="text-[11px] font-mono text-[#9AA4B2]">
                          T1 (3) · T3 (5) · T5 (7) · T7 (7) · T9 (7) — Unlocked by any Lineage with Souls
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredSpecialisations.map((sp) => {
                        const spSkills = sp.skillIds
                          .map((id) => SPECIALISATION_SKILL_BY_ID[id]?.name)
                          .filter(Boolean);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              setSelectedClassId(null);
                              setSelectedSpecId(sp.id);
                            }}
                            onMouseMove={handleEncyclopaediaTiltMove}
                            onMouseLeave={handleEncyclopaediaTiltLeave}
                            className="encyclopaedia-tilt-card bg-[#141822] border border-white/15 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3.5 hover:border-[#D4A24C] shadow-lg text-left cursor-pointer"
                          >
                            <div className="flex items-start gap-3.5 w-full">
                              <div
                                className="w-14 h-14 rounded-xl bg-[#0B0E14] border flex items-center justify-center shrink-0"
                                style={{ borderColor: `${sp.accentHex}66` }}
                              >
                                <PixelSprite sprite={sp.sprite} size={42} />
                              </div>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                                  <span style={{ color: sp.accentHex }} className="uppercase tracking-wider font-bold">
                                    {SPECIALISATION_BRACKET_META[sp.bracket].tierRangeLabel} · Req T{sp.minTier}
                                  </span>
                                  <span className="text-sky-300 inline-flex items-center gap-1">
                                    <PixelSoulFlameIcon className="w-3 h-3" />
                                    {sp.soulCost.toLocaleString()}
                                  </span>
                                </div>
                                <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6] leading-snug break-words">
                                  {sp.name}
                                </h3>
                                <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug break-words">
                                  {sp.flavorLabel} · Universal Sub-Class
                                </p>
                              </div>
                            </div>
                            <p className="text-xs text-[#A3ACB9] leading-relaxed w-full">{sp.lore}</p>
                            <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1 font-mono text-[11px] w-full">
                              <p className="text-[#F6E2B3] font-semibold leading-snug break-words">
                                Passive: {sp.passiveName}
                              </p>
                              <p className="text-[#9AA4B2] leading-relaxed">{sp.passiveDescription}</p>
                              <p className="text-[#38BDF8] leading-snug break-words pt-1">
                                3 Skills: {spSkills.join(' · ')}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* CHAPTER 3: SKILLS, SPELLS, ANCESTRAL ECHOES & SUPPORT RUNES */}
          {activeTab === 'skills' && (
            <div className="space-y-4">
              {/* Support Rune & Socket Overview Toggle */}
              <div className="bg-[#141822] border border-fuchsia-400/35 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-fuchsia-200 flex items-center gap-2">
                      <PixelRuneCrestIcon className="w-4 h-4" />
                      <span>Skill Support Sockets &amp; {SUPPORT_RUNE_CATALOG.length} Support Runes</span>
                    </h3>
                    <p className="text-[11px] text-[#9AA4B2]">
                      Every active skill starts with 1 Support Socket (up to 3 max: Socket 2 costs{' '}
                      {getSupportSocketUnlockCost(1)?.stygianShards} Stygian Shards / {getSupportSocketUnlockCost(1)?.reapedSouls} Reaped Souls; Socket 3 costs{' '}
                      {getSupportSocketUnlockCost(2)?.stygianShards} Stygian Shards / {getSupportSocketUnlockCost(2)?.reapedSouls} Reaped Souls).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSupportReference((v) => !v)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0D1017] border border-white/15 text-xs font-semibold text-fuchsia-200 hover:bg-white/[0.05] cursor-pointer"
                  >
                    {showSupportReference ? 'Hide Support Runes' : 'Inspect All 6 Support Runes'}
                  </button>
                </div>

                {showSupportReference && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                    {SUPPORT_RUNE_CATALOG.map((sr) => (
                      <div
                        key={sr.id}
                        className="rounded-xl bg-[#0D1017] border border-white/10 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: sr.accentHex }}>
                            {sr.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            {sr.rarityLabel} · {sr.shortTag}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#CBD5E1] leading-snug">{sr.summary}</p>
                        <p className="text-[10px] font-mono text-[#8892A0] leading-snug">
                          {sr.combatDetail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(filteredCatalogSkills.length > 0 || filteredCatalogEchoes.length > 0) ? (
                <div className="space-y-4">
                  {filteredCatalogSkills.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {filteredCatalogSkills.map((rawSk) => {
                        const isRankable = isSkillRankableWithSouls(rawSk);
                        const soulRank = isRankable ? getSkillSoulRank(hero.skillRanks, rawSk.id) : 1;
                        const sk = soulRank > 1 ? getRankedSkillDefinition(rawSk, soulRank) : rawSk;
                        const elVis = ELEMENT_VISUALS[sk.element];
                        const skInfo = getSkillClassification(sk, effectiveAscId);
                        const isSelected = selectedSkillId === sk.id;
                        const originTag =
                          sk.source === 'shop'
                            ? `Shop T${sk.tierUnlock}`
                            : sk.source === 'specialisation'
                            ? `${SPECIALISATION_BY_ID[sk.milestoneId]?.name ?? 'Sub-Class'} · T${sk.tierUnlock}`
                            : `${sk.archetype === 'blood_mage' ? 'BLOOD MAGE' : sk.archetype === 'sword_dancer' ? 'SWORD-DANCER' : sk.archetype === 'mage' ? 'OMNIMANCER' : sk.archetype.toUpperCase()} · R${soulRank}/${MAX_SKILL_SOUL_RANK}`;
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            onClick={() => setSelectedSkillId(sk.id)}
                            onMouseMove={handleEncyclopaediaTiltMove}
                            onMouseLeave={handleEncyclopaediaTiltLeave}
                            className={`encyclopaedia-tilt-card min-h-[60px] p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                              isSelected
                                ? 'bg-[#38BDF8]/15 border-[#38BDF8]'
                                : 'bg-[#141822] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <SkillTypeGlyph skill={sk} size="lg" ascensionId={effectiveAscId} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-[#F3F4F6] leading-snug break-words">
                                  {sk.name}
                                </span>
                                {equippedSkillSet.has(sk.id) && (
                                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug break-words">
                                {originTag} · <span className={skInfo.roleTextClass}>{skInfo.supportGroupLabel}</span> ·{' '}
                                <span className={elVis.textClass}>{skInfo.subtype}</span> · Scales:{' '}
                                <span className="text-[#CBD5E1]">{skInfo.scalingShortTag}</span>
                                {skInfo.linkedStatusDisplay ? ` · ${skInfo.linkedStatusDisplay}` : ''}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredCatalogEchoes.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-mono uppercase tracking-wider text-[#C084FC]">
                        Ancestral Echo Invocations ({filteredCatalogEchoes.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {filteredCatalogEchoes.map((echo) => {
                          const elVis = ELEMENT_VISUALS[echo.element];
                          const isSelected = selectedSkillId === echo.id;
                          const unlocked = isAncestralFragmentUnlocked(echo, hero.unlockedSubClasses);
                          const flavorLabel = ECHO_FLAVOR_CATEGORY_LABELS[echo.flavorCategory];
                          return (
                            <button
                              key={echo.id}
                              type="button"
                              onClick={() => setSelectedSkillId(echo.id)}
                              onMouseMove={handleEncyclopaediaTiltMove}
                              onMouseLeave={handleEncyclopaediaTiltLeave}
                              className={`encyclopaedia-tilt-card min-h-[60px] p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                                isSelected
                                  ? 'bg-[#C084FC]/15 border-[#C084FC]'
                                  : 'bg-[#141822] border-white/10 hover:border-[#C084FC]/45'
                              }`}
                            >
                              <div
                                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${elVis.socketClass}`}
                              >
                                <ElementIcon element={echo.element} className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-semibold text-[#F6E2B3] leading-snug break-words">
                                    {echo.name}
                                  </span>
                                  {!unlocked ? (
                                    <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                                  ) : equippedEchoSet.has(echo.id) ? (
                                    <Check className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
                                  ) : (
                                    <PixelLayersDeckIcon className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug break-words">
                                  {echo.sourceClassTitle} · {flavorLabel}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-[#141822] border border-white/10 rounded-xl p-6 text-center text-xs text-[#9AA4B2]">
                  No skills or echoes matched your filter criteria.
                </div>
              )}
            </div>
          )}

          {/* CHAPTER 4: ARMORY, SETS, AFFIXES & RUNE FORGE */}
          {activeTab === 'weapons' && (
            <div className="space-y-4">
              {/* Crafting, Sets, Affixes & Rune Forge Reference Accordion */}
              <div className="bg-[#141822] border border-amber-400/35 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#FBBF24]">
                      Affix Crafting, Regional Sets &amp; Rune Forge Reference
                    </h3>
                    <p className="text-[11px] font-mono text-[#9AA4B2]">
                      {PREFIX_DEFS.length} Prefixes · {SUFFIX_DEFS.length} Suffixes · {Object.keys(REGIONAL_SETS).length} Regional Sets · {RUNE_FORGE_CATALOG.length} Equipment Runes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArmoryGuideOpen((v) => !v)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0D1017] border border-white/15 text-xs font-semibold text-[#F6E2B3] cursor-pointer"
                  >
                    {armoryGuideOpen ? 'Hide Crafting Guide' : 'Show Crafting Guide'}
                  </button>
                </div>

                {armoryGuideOpen && (
                  <div className="space-y-3 pt-2 border-t border-white/10 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1.5">
                        <p className="text-[11px] font-mono uppercase text-sky-300 font-bold">
                          Procedural Item Affixes (Max {AFFIX_SLOT_LIMITS.Mythic.maxPrefixes}+{AFFIX_SLOT_LIMITS.Mythic.maxSuffixes} on Mythic)
                        </p>
                        <p className="text-[#CBD5E1]">
                          <strong className="text-white">Prefixes ({PREFIX_DEFS.length}):</strong>{' '}
                          {PREFIX_DEFS.map((p) => p.label).join(', ')}.
                        </p>
                        <p className="text-[#CBD5E1]">
                          <strong className="text-white">Suffixes ({SUFFIX_DEFS.length}):</strong>{' '}
                          {SUFFIX_DEFS.map((s) => s.label).join(', ')}. Lock your favorite stats and reroll or add new modifiers at the Pale Bastion Crafting Bench!
                        </p>
                      </div>

                      <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1.5">
                        <p className="text-[11px] font-mono uppercase text-emerald-300 font-bold">
                          Rune Forge ({RUNE_FORGE_CATALOG.length} Socketable Runes)
                        </p>
                        <p className="text-[#CBD5E1] leading-relaxed">
                          Salvage duplicate gear for biome Essences to forge{' '}
                          <strong className="text-white">
                            {RUNE_FORGE_CATALOG.slice(0, 6).map((r) => r.name).join(', ')}
                          </strong>{' '}
                          and {Math.max(0, RUNE_FORGE_CATALOG.length - 6)} more Weapon, Shield, Armor &amp; Relic runes.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {Object.values(REGIONAL_SETS).map((setDef) => (
                        <div key={setDef.id} className="rounded-xl bg-[#0D1017] border border-white/10 p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold" style={{ color: setDef.accentHex }}>
                              {setDef.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#8892A0]">{setDef.regionLabel}</span>
                          </div>
                          <p className="text-[11px] text-emerald-300">2pc: {setDef.bonus2pcLabel}</p>
                          <p className="text-[11px] text-amber-200">4pc: {setDef.bonus4pcLabel}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-xs font-mono text-[#9AA4B2] tabular-nums">
                Showing {visibleWeapons.length.toLocaleString()} of {filteredWeapons.length.toLocaleString()} matching gear items ({allWeapons.length.toLocaleString()} base items, Mythics &amp; Ultra-Mythic relics across 7 slots)
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleWeapons.map((weapon) => {
                  const rStyle = getLootRarityDisplay(weapon);
                  const rarityTag = rStyle.isUltraMythic
                    ? 'Ultra-Mythic'
                    : weapon.rarity === 'Mythic'
                    ? 'Mythic'
                    : 'Base';
                  return (
                    <div
                      key={weapon.templateId}
                      onClick={() => setSelectedWeapon(weapon)}
                      onMouseMove={handleEncyclopaediaTiltMove}
                      onMouseLeave={handleEncyclopaediaTiltLeave}
                      className={`encyclopaedia-tilt-card ${
                        rStyle.isUltraMythic
                          ? 'ultra-mythic-card border-[#E5988E]/75'
                          : 'bg-[#141822] border-white/15'
                      } border rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer hover:border-[#38BDF8]`}
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-16 h-16 rounded-xl bg-[#0B0E14] border ${
                            rStyle.isUltraMythic ? 'border-[#E5988E]/70' : 'border-white/15'
                          } flex items-center justify-center shrink-0 shadow-inner`}
                        >
                          <PixelSprite sprite={(weapon.icon in PIXEL_SPRITES ? weapon.icon : 'warrior') as SpriteKey} size={48} />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <span className={`text-[10px] font-mono uppercase tracking-wider ${rStyle.textClass}`}>
                            {rarityTag} · {weapon.slot} · {formatClassRestriction(weapon)}
                          </span>
                          <h3
                            className={`text-base font-bold leading-snug break-words ${
                              rStyle.isUltraMythic ? 'text-rose-gold' : 'text-[#F3F4F6]'
                            }`}
                          >
                            {weapon.name}
                          </h3>
                        </div>
                      </div>

                      <p className="text-xs text-[#9AA4B2] leading-relaxed">{weapon.lore}</p>
                      {weapon.mythicAbility && (
                        <p
                          className={`text-[11px] font-mono leading-snug ${
                            rStyle.isUltraMythic ? 'text-[#FAD4CA]' : 'text-pink-300/95'
                          }`}
                        >
                          ★ {weapon.mythicAbility.title}: {weapon.mythicAbility.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              {visibleWeapons.length < filteredWeapons.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setWeaponVisibleCount((c) => c + 48)}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#141822] hover:bg-[#1E2535] border border-white/15 text-xs font-semibold text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Show More ({(filteredWeapons.length - visibleWeapons.length).toLocaleString()} remaining)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CHAPTER 4B: DAMAGE TYPES & ELEMENTAL SYNERGIES (ALL 10 TYPES) */}
          {activeTab === 'damage_types' && (
            <DamageTypesEncyclopediaTab
              initialFocusId={selectedDamageTypeId}
              onJumpToCatalog={(target) => {
                setActiveTab(target.tab);
                clearCardSelection();
                if (target.effectId) setSelectedEffectId(target.effectId);
                if (target.initialSearch) setSearchQuery(target.initialSearch);
                topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )}

          {/* CHAPTER 5: ZODIAC ASTRAL LOOM & HOROSCOPE INDEX */}
          {activeTab === 'constellation' && <ZodiacAstralLoomTab />}

          {/* CHAPTER 5B: LIVE EVENTS & SEASONS (AUTO-SYNCED) */}
          {activeTab === 'live_events' && (
            <LiveEventsEncyclopediaTab
              onJumpToCatalog={(target) => {
                setActiveTab(target.tab);
                clearCardSelection();
                if (target.enemyId && ENEMY_BESTIARY[target.enemyId]) {
                  setSelectedEnemy(ENEMY_BESTIARY[target.enemyId]);
                }
                if (target.templateId) {
                  const w = EQUIPMENT_LOOT_POOL.find((x) => x.templateId === target.templateId);
                  if (w) setSelectedWeapon(w);
                }
                if (target.petId) {
                  const p = PET_CATALOG.find((x) => x.id === target.petId);
                  if (p) setSelectedPet(p);
                }
                topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )}

          {/* CHAPTER 6: BESTIARY */}
          {activeTab === 'bestiary' && (
            <div className="space-y-4">
              <div className="bg-[#141822] border border-[#D4A24C]/30 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-[#FBBF24]">Unlock Entries by Defeating Foes</p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Every species you defeat reveals its name, sprite, home region, lore, and elemental weaknesses here.
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="font-bold text-emerald-300">Kill Count &amp; Card Clash Stacks</p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Defeating a monster grants copies of its Creature card for Chronicles of Aether (up to 4 regular, 3 bosses, or 1 raid card).
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="font-bold text-sky-300">Previously Slain Bonus</p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Species you have already defeated reward +10% extra XP when hunted again—use filters to find undiscovered foes.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredEnemies.map((enemy) => {
                const kills = killCounts[enemy.id] ?? 0;
                const discovered = kills > 0;
                const biomeInfo = BIOMES[enemy.biome];

                return (
                  <div
                    key={enemy.id}
                    onClick={() => setSelectedEnemy(enemy)}
                    onMouseMove={handleEncyclopaediaTiltMove}
                    onMouseLeave={handleEncyclopaediaTiltLeave}
                    className={`encyclopaedia-tilt-card bg-[#141822] border rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer hover:border-[#D4A24C] ${
                      discovered ? 'border-white/15' : 'border-dashed border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0 shadow-inner">
                        {discovered ? (
                          <PixelSprite
                            sprite={resolveBestiarySpriteKey(enemy.id)}
                            size={48}
                          />
                        ) : (
                          <PixelLockPadlockIcon className="w-6 h-6 text-[#6B7280]" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className="text-[10px] font-mono text-[#D4A24C] uppercase tracking-wider block">
                          {enemy.category}
                          {enemy.isBoss && (
                            <span className="text-amber-400 font-semibold"> · Boss</span>
                          )}
                        </span>
                        <h3 className="text-base font-bold text-[#F3F4F6] leading-snug break-words">
                          {discovered ? enemy.name : 'Undiscovered Entity'}
                        </h3>
                        <p className="text-[11px] font-mono text-[#8892A0]">
                          {biomeInfo?.countryLabel ?? 'Unknown Region'} · Lv. {enemy.level}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                      <span className="text-[#8892A0]">Species Slain:</span>
                      <strong className={`tabular-nums ${discovered ? 'text-emerald-400' : 'text-gray-500'}`}>
                        {kills.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {/* CHAPTER 7: COMPANION PETS COMPENDIUM */}
          {activeTab === 'pets' && (
            <div className="space-y-4">
              <div className="bg-[#141822] border border-[#F59E0B]/30 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="space-y-0.5">
                  <p className="font-mono uppercase text-[11px] text-[#FBBF24] font-semibold">
                    5 Balanced Specializations
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Pets specialize in Damage, Buffing, Debuffing, Ward Mgmt, or Support. Healer/Support &amp; Ward companions deal lower strike damage to keep roles balanced.
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="font-mono uppercase text-[11px] text-[#38BDF8] font-semibold">
                    Invulnerable &amp; Live Stat Scaling
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Pets cannot be targeted by enemies, block up to 8% of incoming strikes, and adopt your live Base Stats &amp; active T. Buffs.
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="font-mono uppercase text-[11px] text-[#C4B5FD] font-semibold">
                    0.5% Wild Tame &amp; Ghost Pact
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Buy companions at Biome Spell Shops or tame them at a 0.5% roll when defeating linked mobs. Shadowmancers boost Ghost pets by +{SHADOWMANCER_GHOST_PET_BUFF_PCT}%.
                  </p>
                </div>
              </div>

              <p className="text-xs font-mono text-[#9AA4B2] tabular-nums">
                Showing {filteredPets.length} of {PET_CATALOG.length} companions ({unlockedPetCount} unlocked)
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPets.map((pet) => {
                  const isUnlocked = ownedPetSet.has(pet.id);
                  const rStyle = RARITY_CONFIG[pet.rarity];
                  const typeMeta = PET_TYPE_META[pet.petType];
                  const roleMeta = PET_ROLE_META[pet.role];
                  const vals = computePetCombatValues(pet, heroTotalStats, heroMaxWard, hero.archetype);
                  const displayName = isUnlocked ? getPetDisplayName(pet, hero.petCustomNames) : pet.name;
                  const biomeLabel = pet.biome ? BIOMES[pet.biome]?.countryLabel ?? pet.biome : 'Pangaea';

                  const abilityBits: string[] = [`${vals.attackPowerPct}% Strike`];
                  if (vals.auraBuff) abilityBits.push(`+${vals.auraBuff.pct}% ${vals.auraBuff.stat.toUpperCase()} Aura`);
                  if (vals.tempBuff) abilityBits.push(`T.+${vals.tempBuff.pct}% ${vals.tempBuff.stat.toUpperCase()}`);
                  if (vals.startWardAmount > 0) abilityBits.push(`+${vals.startWardAmount} Start Ward`);
                  if (vals.wardPerTurnAmount > 0) abilityBits.push(`+${vals.wardPerTurnAmount} Ward/T`);
                  if (vals.healPerTurnAmount > 0) abilityBits.push(`+${vals.healPerTurnAmount} HP/T`);
                  if (vals.enemyDebuff) abilityBits.push(`-${vals.enemyDebuff.pct}% Enemy ${vals.enemyDebuff.stat.toUpperCase()}`);
                  if (pet.statusOnHit) abilityBits.push(`${Math.round(pet.statusOnHit.chance * 100)}% ${pet.statusOnHit.id.toUpperCase()}`);

                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setSelectedPet(pet)}
                      onMouseMove={handleEncyclopaediaTiltMove}
                      onMouseLeave={handleEncyclopaediaTiltLeave}
                      className={`encyclopaedia-tilt-card bg-[#141822] border rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3 text-left cursor-pointer transition-colors ${
                        isUnlocked
                          ? `${rStyle.borderClass} hover:border-[#FBBF24]`
                          : 'border-white/12 hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="space-y-3 w-full">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-14 h-14 rounded-xl bg-[#0B0E14] border ${rStyle.borderClass} flex items-center justify-center shrink-0 shadow-inner`}
                          >
                            <PixelSprite
                              sprite={pet.sprite}
                              size={44}
                              showAura={vals.synergyActive || pet.rarity === 'Legendary' || pet.rarity === 'Mythic'}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[10px] font-mono uppercase tracking-wider ${rStyle.textClass}`}>
                                T{pet.tier} · {pet.rarity}
                              </span>
                              {isUnlocked ? (
                                <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1 shrink-0">
                                  <Check className="w-3 h-3" /> Unlocked
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono text-[#6B7280] inline-flex items-center gap-1 shrink-0">
                                  <PixelLockPadlockIcon className="w-3 h-3" /> Locked
                                </span>
                              )}
                            </div>
                            <h3 className={`text-sm sm:text-base font-bold leading-snug break-words ${rStyle.textClass}`}>
                              {displayName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              <span style={{ color: typeMeta.accentHex }} className="font-semibold">
                                {typeMeta.label}
                              </span>
                              <span className="text-white/25">·</span>
                              <span style={{ color: roleMeta.accentHex }} className="font-semibold">
                                {roleMeta.label}
                              </span>
                              <span className="text-white/25">·</span>
                              <span className="text-sky-300">BLK {vals.blockChancePct}%</span>
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] font-mono text-[#E2E8F0] leading-snug tabular-nums">
                          {abilityBits.join(' · ')}
                        </p>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">{pet.lore}</p>
                      </div>

                      <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#9AA4B2] w-full">
                        <span className="leading-snug break-words min-w-0">
                          {biomeLabel} · {pet.shopPriceGold ? `${pet.shopPriceGold.toLocaleString()}g Shop` : 'Wild Tame Only'}
                        </span>
                        <span className="text-[#FBBF24] shrink-0">Inspect</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHAPTER 8: BUFFS, DEBUFFS & STATUS EFFECTS */}
          {activeTab === 'effects' && (
            <div className="space-y-6">
              <div className="bg-[#141822] border border-white/10 rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#FDE68A] font-semibold">
                    Permanent Modifiers (∞)
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Last for the entire battle until it ends. Enemy permanent debuffs on your hero can still be removed with a Cleansing Potion.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#BAE6FD] font-semibold">
                    Temporary Modifiers (3 Turns)
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Strong short-term boosts or penalties lasting 3 turns. Temporary effects add onto Permanent modifiers of the same stat.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#6EE7B7] font-semibold">
                    Status Effects &amp; Element Combos
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Statuses cause damage over time, skip turns (Stun), or set up bonus damage combos when struck with matching elements (like Oil + Fire or Drench + Storm).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEffects.map((eff) => (
                  <button
                    key={eff.id}
                    type="button"
                    onClick={() => setSelectedEffectId(eff.id)}
                    onMouseMove={handleEncyclopaediaTiltMove}
                    onMouseLeave={handleEncyclopaediaTiltLeave}
                    className="encyclopaedia-tilt-card bg-[#141822] border border-white/12 hover:border-[#34D399]/65 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg text-left cursor-pointer"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#0B0E14] border border-white/12 flex items-center justify-center shrink-0">
                            {getEncyclopaediaEffectIcon(eff)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                              {eff.groupLabel}
                            </p>
                            <h3 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">{eff.title}</h3>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono uppercase shrink-0 ${eff.badgeClass}`}
                        >
                          {eff.shortBadge}
                        </span>
                      </div>

                      <p className="text-[11px] font-mono text-[#F6E2B3] tabular-nums">
                        {eff.durationSummary}
                      </p>

                      <p className="text-xs text-[#C8D0DC] leading-relaxed">{eff.description}</p>

                      <div className="pt-2 border-t border-white/10 space-y-1.5 text-[11px] text-[#9AA4B2]">
                        <p>
                          <strong className="text-[#C8D0DC] font-mono">Stacking:</strong> {eff.stackingRule}
                        </p>
                        <p>
                          <strong className="text-[#C8D0DC] font-mono">Expiration / Cleanse:</strong> {eff.cleanseRule}
                        </p>
                      </div>
                    </div>

                    {eff.sources.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-1.5 w-full">
                        <p className="text-[10px] font-mono uppercase text-[#8892A0]">
                          Granted / Inflicted By ({eff.sources.length})
                        </p>
                        <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                          {eff.sources.map((src) => (
                            <div
                              key={`${eff.id}-${src.id}`}
                              className="flex items-center justify-between gap-2 text-[11px] font-mono"
                            >
                              <span className="text-[#F3F4F6] leading-snug break-words min-w-0">{src.name}</span>
                              <span className="text-[#8892A0] shrink-0">
                                {src.kind} · {src.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CHAPTER 9: WORLD, DUNGEONS, ENDGAME & LANDMARKS */}
          {activeTab === 'landmarks' && (() => {
            const discoveredSet = new Set([
              ...(hero.discoveredLoreObeliskIds ?? []),
              ...(hero.activatedObeliskIds ?? []),
            ]);
            const passiveTotals = obeliskTotals;

            return (
              <div className="space-y-6">
                <div className="bg-[#141822] border border-[#38BDF8]/35 rounded-2xl p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-6 gap-3 text-center font-mono tabular-nums">
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Obelisks Discovered</span>
                    <strong className="text-sm text-[#FDE047]">{passiveTotals.discoveredCount}/{REGIONAL_LORE_OBELISKS.length}</strong>
                  </div>
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Dodge Bonus</span>
                    <strong className="text-sm text-[#34D399]">+{passiveTotals.dodgePct}%</strong>
                  </div>
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Max Ward Bonus</span>
                    <strong className="text-sm text-[#C084FC]">+{passiveTotals.maxWardPct}%</strong>
                  </div>
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Crit Bonus</span>
                    <strong className="text-sm text-[#F59E0B]">+{passiveTotals.critPct}%</strong>
                  </div>
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Max HP Bonus</span>
                    <strong className="text-sm text-[#F87171]">+{passiveTotals.maxHpPct}%</strong>
                  </div>
                  <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-[#9AA4B2] block">Damage Bonus</span>
                    <strong className="text-sm text-[#38BDF8]">+{passiveTotals.damagePct}%</strong>
                  </div>
                </div>

                {/* Endgame Realms & Strongholds (Visible at any Tier for Whole-Game Reference) */}
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-fuchsia-300">
                    Endgame Trials, Strongholds, Raids &amp; Death&apos;s Ledger
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="rounded-2xl bg-[#1A1228] border border-[#C084FC]/50 p-4 flex items-start gap-3.5">
                      <AstralSpireSvg64 className="w-14 h-14 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-[#C084FC]">
                          Japan Gate ({ASTRAL_SPIRE_COORDS.x}, {ASTRAL_SPIRE_COORDS.y}) · Tier 10 Unlock
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">{ASTRAL_SPIRE_COORDS.label}</h4>
                        <p className="text-xs text-[#C8D0DC]">
                          Step through the Japan Teleport Gate (unlocked at Hero Tier 10) into the Astral Archive cosmic realm presided over by Aquarius. Houses the Celestial Spire Endless Shattered Gauntlet (Floors 1–100+), Zodiac Constellation Observatory, and Star-Rift Orrery.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#141822] border border-[#E6DC96]/50 p-4 flex items-start gap-3.5">
                      <PaleBastionSvg64 className="w-14 h-14 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-[#E6DC96]">
                          Iceland Gate ({PALE_BASTION_COORDS.x}, {PALE_BASTION_COORDS.y}) · Tier 10 Unlock
                        </p>
                        <h4 className="text-sm font-bold text-[#F7F2C6]">{PALE_BASTION_COORDS.label}</h4>
                        <p className="text-xs text-[#C8D0DC]">
                          Step through the secluded Iceland Teleport Gate (unlocked at Hero Tier 10) into a walkable pale sulfur-yellow Gothic Sanctum Realm housing the Stronghold Wings, Affix Crafting Bench, and the Pale Altar.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#191124] border border-purple-400/45 p-4 flex items-start gap-3.5">
                      <TartarusGateSvg64
                        className="w-14 h-14 shrink-0"
                        unlocked={(forgeEndgame?.reapedSouls ?? 0) >= 500}
                      />
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-purple-300 inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3 h-3" />
                          <span>Gates of Tartarus ({GATES_OF_TARTARUS_COORDS.x}, {GATES_OF_TARTARUS_COORDS.y})</span>
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Hades Final Boss Sanctum</h4>
                        <p className="text-xs text-[#C8D0DC]">
                          Unlocks at 500 Reaped Souls ({SOUL_LEDGER_MILESTONES.map((m) => `${m.soulsRequired}`).join(' / ')} milestones in Death&apos;s Ledger). Defeating Hades unseals Stygian Soul-Rifts across Europe.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#181026] border border-fuchsia-400/50 p-4 flex items-start gap-3.5">
                      <StygianRiftSvg64 className="w-14 h-14 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-fuchsia-300">
                          Post-Hades Endgame Event
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Stygian Soul-Rifts</h4>
                        <p className="text-xs text-[#C8D0DC]">
                          Timed portals spawning after Hades falls: purge Stage 1 Rift Shades to summon Charon, Cerberus, Megaera, or Echo of Hades for Stygian Shards &amp; Support Runes.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#1A1512] border border-amber-400/45 p-4 flex items-start gap-3.5 md:col-span-2">
                      <ColosseumArenaSvg64 className="w-14 h-14 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-amber-300">
                          4-Round Elimination Arenas · 20-Wave Regional Dungeons · Pantheon Raids
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Colosseums, Dungeons &amp; Shattered Gauntlet</h4>
                        <p className="text-xs text-[#C8D0DC]">
                          {EUROPEAN_COLOSSEUMS.map((c) => `${c.name} (${c.x},${c.y})`).join(' · ')} — Wager Gold or Reaped Souls vs AI Class Champions, delve 20-wave Regional Dungeons, or scale the Shattered Gauntlet for Mythic chests.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Regional Lore Obelisks */}
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#FDE047] flex items-center gap-1.5">
                    <PixelCompassMapIcon className="w-4 h-4" /> Regional Lore Obelisks (Permanent Passives)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {REGIONAL_LORE_OBELISKS.map((ob) => {
                      const unlocked = discoveredSet.has(ob.nodeId);
                      return (
                        <div
                          key={ob.nodeId}
                          className={`rounded-2xl border p-4 flex items-start gap-3.5 ${
                            unlocked
                              ? 'bg-[#171A24] border-[#F59E0B]/55'
                              : 'bg-[#10131B] border-white/10 opacity-75'
                          }`}
                        >
                          <ObeliskSvg64 className="w-14 h-14 shrink-0" activated={unlocked} />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-mono uppercase text-[#38BDF8]">
                                {ob.regionLabel}
                              </span>
                              <span className="text-[10px] font-mono text-[#9AA4B2]">
                                {unlocked ? 'Discovered' : 'Uncharted'}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-[#F3F4F6]">{ob.name}</h4>
                            <p className="text-[11px] font-mono text-[#A69C96]">{ob.era}</p>
                            <p className="text-xs text-[#C8D0DC] leading-relaxed">
                              {unlocked
                                ? ob.loreText
                                : 'Locate and attune this monolithic landmark on the Overworld map to unlock its historical chronicle.'}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-[#34D399] pt-0.5">
                              Permanent Bonus: {ob.bonusLabel}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Astral & Mythic Shrines */}
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
                    Astral &amp; Mythic Shrine Blessings (10m Timed Buffs)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {SHRINE_BLESSING_CATALOG.map((sh) => (
                      <div
                        key={sh.id}
                        className="rounded-2xl bg-[#141822] border border-white/12 p-4 flex items-start gap-3"
                      >
                        <ShrineSvg64 className="w-12 h-12 shrink-0" />
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold" style={{ color: sh.accentHex }}>
                            {sh.name}
                          </h4>
                          <p className="text-[11px] font-mono text-[#FDE047]">Offering: {sh.costLabel}</p>
                          <p className="text-xs text-[#C8D0DC]">{sh.effectSummary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Safe Towns */}
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#34D399]">
                    Safe-Zone Towns &amp; Fast Travel Ports
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {SAFE_TOWNS.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-2xl bg-[#141822] border border-[#34D399]/35 p-4 flex items-start gap-3.5"
                      >
                        <TownBannerSvg64 className="w-14 h-14 shrink-0" />
                        <div className="space-y-1">
                          <p className="text-[10px] font-mono uppercase text-[#34D399]">
                            Safe Zone ({t.centerX}, {t.centerY}) · Radius {t.safeRadius}
                          </p>
                          <h4 className="text-sm font-bold text-[#F3F4F6]">{t.name}</h4>
                          <p className="text-[11px] font-mono text-[#A69C96]">{t.subtitle}</p>
                          <p className="text-xs text-[#C8D0DC]">{t.loreSummary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Salvage Material Drop Zones */}
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    Salvage Material Drop Zones
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {SALVAGE_MATERIAL_IDS.map((mId) => {
                      const mat = SALVAGE_MATERIALS[mId];
                      return (
                        <div key={mId} className="rounded-xl bg-[#10131B] border border-white/10 p-3 space-y-1">
                          <p className="text-xs font-bold" style={{ color: mat.accentHex }}>{mat.name}</p>
                          <p className="text-[10px] font-mono text-sky-300">{mat.europeanDropZones}</p>
                          <p className="text-[11px] text-[#9AA4B2]">{mat.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* CHAPTER 10: CARD CLASH RULES & NPC DUELIST GUIDE */}
          {activeTab === 'card_game' && (
            <div className="space-y-5">
              <div className="bg-[#141822] border border-[#10B981]/35 rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#34D399] font-semibold">
                    Chronicles of Aether: Soulbound · 6 Prize Cards
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Deploy an Active Creature and up to 5 Bench cards, attach 1 Energy per turn, play Trainers, exploit Weakness ×2, and claim all 6 Prize Cards!
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#FBBF24] font-semibold">
                    42-Card Deck, Pets &amp; Kill Stacks
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Bought or wild-tamed Pets unlock collectible Creature cards (max 4/deck). Slain monsters grant stacks (max 4); Bosses cap at 3/deck and Raids at 1/deck alongside Trainers &amp; Energy.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono uppercase text-[11px] text-[#C084FC] font-semibold">
                    14 Biome Champions &amp; Spoils
                  </p>
                  <p className="text-[#9AA4B2] leading-relaxed">
                    Defeat Soulbound Chronicles Champions near each biome’s Spell Shop to unlock unique Cosmetic Skins &amp; Crowns plus timed 20–30m stat buffs.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCardRules.map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSelectedCardRuleId(rule.id)}
                    onMouseMove={handleEncyclopaediaTiltMove}
                    onMouseLeave={handleEncyclopaediaTiltLeave}
                    className="encyclopaedia-tilt-card bg-[#141822] border border-white/12 hover:border-[#34D399]/70 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg text-left cursor-pointer"
                  >
                    <div className="space-y-3 w-full">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-12 h-12 rounded-xl bg-[#0B0E14] border flex items-center justify-center shrink-0"
                            style={{ borderColor: `${rule.accentHex}66` }}
                          >
                            <PixelSprite sprite={rule.sprite} size={38} />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="text-[10px] font-mono uppercase tracking-wider leading-snug break-words"
                              style={{ color: rule.accentHex }}
                            >
                              Section {rule.romanTier} · {rule.subtitle}
                            </p>
                            <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6] leading-snug break-words">
                              {rule.title}
                            </h3>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-[#F6E2B3] shrink-0">
                          {rule.hangTagValue}
                        </span>
                      </div>

                      <p className="text-xs text-[#C8D0DC] leading-relaxed">{rule.summary}</p>

                      <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-2 text-[11px]">
                        {rule.keyPoints.map((kp) => (
                          <div key={kp.label} className="leading-snug text-[#9AA4B2]">
                            <strong className="text-[#F6E2B3] font-semibold">{kp.label}: </strong>
                            <span>{kp.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-[#34D399] w-full">
                      <span>Click card to inspect &amp; flip rulebook dossier</span>
                      <span>Section {rule.romanTier}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collectible Trading-Card Modal for Clicked Encyclopaedia Entries */}
      {activeCardModal && (
        <EncyclopaediaCardModal
          card={activeCardModal.card}
          onClose={activeCardModal.onClose}
          onPrev={activeCardModal.onPrev}
          onNext={activeCardModal.onNext}
          positionLabel={activeCardModal.positionLabel}
          returnLabel={focusTarget?.returnTo?.label}
          onReturn={
            focusTarget?.returnTo && onReturnFromFocus
              ? () => onReturnFromFocus(focusTarget.returnTo!)
              : undefined
          }
        />
      )}
    </div>
  );
}
