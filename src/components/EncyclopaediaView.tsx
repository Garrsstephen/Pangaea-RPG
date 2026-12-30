import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Search,
  X,
} from '@/src/components/LucideIcons';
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
  ArchetypeId,
  MONK_STANCES,
  SkillDefinition,
  StatusEffectId,
  getWardenStartSummonRoll,
  isSkillAllowedForClass,
} from '../data/classData';
import {
  SPELL_CRAFT_PART_BY_ID,
  getCraftableSpellRecipe,
  getHeroCustomCraftedSkills,
} from '../data/spellCraftingData';
import { ZONE_SETS, type ZoneSetFocusId, computeEquippedZoneSets } from '../data/zoneSetsData';
import { getSkillAttackTypeDisplay, resolveSkillTargetingProfile } from '../utils/skillTargeting';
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
  SPECIALISATION_BY_ID,
  SpecialisationDefinition,
} from '../data/specialisationData';
import {
  EQUIPMENT_LOOT_POOL,
  EQUIPMENT_SLOTS,
  RARITY_CONFIG,
  RARITY_ORDER,
  computeHeroTotalStats,
  formatClassRestriction,
  getEquipmentTooltipText,
  getLootRarityDisplay,
  getWeaponPassiveSummary,
  getWeaponSubtypeLabel,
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
import { SkillIconographyKeyPanel } from './encyclopedia/SkillIconographyKeyPanel';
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
  SkillAttackTypeBadge,
  SkillTypeGlyph,
  getSkillClassification,
} from '../utils/elementVisuals';
import { SpriteManager } from '../utils/SpriteManager';
import {
  PixelBossSkullIcon,
  PixelCompassMapIcon,
  PixelCrosshairTargetIcon,
  PixelDeckCardsIcon,
  PixelDropletTearIcon,
  PixelEncyclopaediaIcon,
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
  | 'zone_sets'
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
  zoneSetId?: string;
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
  onOpenTaweretGuide?: () => void;
}

type SkillSourceFilter = 'all' | 'class' | 'specialisation' | 'shop' | 'crafted' | 'echo';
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
  'skald',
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
  skald: {
    short: 'Skald',
    tagline: 'Nordic Rhythm Bruiser · Rolling Note Buffer, War-Hymns & Crescendo',
    accentHex: '#FBBF24',
    icon: <PixelRuneCrestIcon className="w-4 h-4" />,
  },
};

interface TierFocusGuideEntry {
  tier: number;
  levelReq: number;
  soulCost: number;
  skillSlots: number;
  phaseTitle: string;
  headline: string;
  importantNow: string[];
  nextTierPrep: string[];
}

const TIER_FOCUS_GUIDE: TierFocusGuideEntry[] = [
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
      'Prepare healing potions and sustain skills before Tier 3: after Tier 2, stats no longer auto-regenerate after fights or gauntlet/dungeon waves.',
    ],
  },
  {
    tier: 3,
    levelReq: 50,
    soulCost: 0,
    skillSlots: 9,
    phaseTitle: 'Cross-Class Synergies & Sub-Class Perks',
    headline: 'Pair your 9-skill Lineage bar with Universal Specialisations—auto-recovery ends after Tier 2.',
    importantNow: [
      'No Post-Fight Auto-Regen (Tier 3+): Starting at Tier 3, HP, Resources, and Ward persist between fights and Gauntlet/Dungeon waves without auto-regenerating—stock potions, heals, and Ward skills.',
      'Combine builders, primers, sustain, and payoffs across all 9 active slots—mix direct damage, status application (Bleed, Venom, Maimed, Slowed), and Ward or healing.',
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
  const [skillAttackFilter, setSkillAttackFilter] = useState<
    'all' | 'single' | 'cleave' | 'aoe' | 'multi_hit' | 'chain' | 'support'
  >('all');
  const [skillSortBy, setSkillSortBy] = useState<'default' | 'tier_asc' | 'tier_desc' | 'name_asc'>('default');
  const [showSupportReference, setShowSupportReference] = useState(false);
  const [showIconKey, setShowIconKey] = useState(false);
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
  const [armoryGuideOpen, setArmoryGuideOpen] = useState(false);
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
  const [zoneSetBiomeFilter, setZoneSetBiomeFilter] = useState<'all' | BiomeId>('all');
  const [zoneSetFocusFilter, setZoneSetFocusFilter] = useState<'all' | ZoneSetFocusId>('all');
  const [selectedZoneSetId, setSelectedZoneSetId] = useState<string | null>(
    focusTarget?.zoneSetId ?? null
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
    setSelectedZoneSetId(null);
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
    setSkillAttackFilter('all');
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
    setZoneSetBiomeFilter('all');
    setZoneSetFocusFilter('all');
    setSelectedZoneSetId(focusTarget.zoneSetId ?? null);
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
          'exorcist_1',
          'blood_mage_1',
          'skald_1',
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

  const customCraftedSkills = useMemo(
    () => getHeroCustomCraftedSkills(hero),
    [hero]
  );
  const allEncyclopaediaSkills = useMemo(
    () => [...ALL_SKILLS, ...customCraftedSkills],
    [customCraftedSkills]
  );

  const selectedSkillEntry: SkillDefinition | null = useMemo(
    () =>
      selectedSkillId
        ? allEncyclopaediaSkills.find((s) => s.id === selectedSkillId) ?? null
        : null,
    [selectedSkillId, allEncyclopaediaSkills]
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
    const list = allEncyclopaediaSkills.filter((s) => {
      const isShop = s.source === 'shop';
      const isCrafted = s.source === 'crafted';
      const isSpec = s.source === 'specialisation';
      if (skillSourceFilter === 'class' && (isShop || isSpec || isCrafted)) return false;
      if (skillSourceFilter === 'specialisation' && !isSpec) return false;
      if (skillSourceFilter === 'shop' && !isShop) return false;
      if (skillSourceFilter === 'crafted' && !isCrafted) return false;
      if (skillClassFilter !== 'all') {
        if (isSpec) {
          const parentSpec = SPECIALISATION_BY_ID[s.milestoneId];
          if (!parentSpec || !parentSpec.playstyleTags.includes(skillClassFilter)) return false;
        } else if (s.archetype === 'universal') {
          if (!isSkillAllowedForClass(s, skillClassFilter)) return false;
        } else if (s.archetype !== skillClassFilter) {
          return false;
        }
      }
      if (skillAttackFilter !== 'all') {
        const isSupportOrSummon = Boolean(s.summon) || s.powerMultiplier <= 0;
        if (skillAttackFilter === 'support') {
          if (!isSupportOrSummon) return false;
        } else {
          if (isSupportOrSummon) return false;
          const targetingMode = resolveSkillTargetingProfile(s).mode;
          if (targetingMode !== skillAttackFilter) return false;
        }
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const parentSpecName = isSpec ? (SPECIALISATION_BY_ID[s.milestoneId]?.name.toLowerCase() ?? '') : '';
      const attackLabel = getSkillAttackTypeDisplay(s).label.toLowerCase();
      const skInfo = getSkillClassification(s, effectiveAscId);
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.element.toLowerCase().includes(q) ||
        s.archetype.toLowerCase().includes(q) ||
        attackLabel.includes(q) ||
        skInfo.subtype.toLowerCase().includes(q) ||
        (isCrafted && 'crafted vellum spell crafting 5-part'.includes(q)) ||
        parentSpecName.includes(q)
      );
    });
    if (skillSortBy === 'default') return list;
    return [...list].sort((a, b) => {
      if (skillSortBy === 'tier_asc') return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
      if (skillSortBy === 'tier_desc') return b.tierUnlock - a.tierUnlock || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
  }, [allEncyclopaediaSkills, skillSourceFilter, skillClassFilter, skillAttackFilter, skillSortBy, searchQuery, effectiveAscId]);

  const filteredCatalogEchoes = useMemo(() => {
    if (
      skillSourceFilter === 'class' ||
      skillSourceFilter === 'specialisation' ||
      skillSourceFilter === 'shop' ||
      skillSourceFilter === 'crafted'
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
        : 'base basic standard advanced legendary ornate';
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

  const zoneSetBiomes = useMemo(
    () => Array.from(new Set(ZONE_SETS.map((z) => z.biome))),
    []
  );

  const equippedZoneSetSummary = useMemo(
    () => computeEquippedZoneSets(hero, resolveLootInstanceTemplate),
    [hero]
  );

  const filteredZoneSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ZONE_SETS.filter((zs) => {
      if (zoneSetBiomeFilter !== 'all' && zs.biome !== zoneSetBiomeFilter) return false;
      if (zoneSetFocusFilter !== 'all' && zs.focus !== zoneSetFocusFilter) return false;
      if (!q) return true;
      const biomeLabel = (BIOMES[zs.biome]?.countryLabel ?? zs.biome).toLowerCase();
      return (
        zs.setName.toLowerCase().includes(q) ||
        zs.zoneName.toLowerCase().includes(q) ||
        biomeLabel.includes(q) ||
        zs.focus.toLowerCase().includes(q) ||
        zs.bonus2pcLabel.toLowerCase().includes(q) ||
        zs.bonus3pcLabel.toLowerCase().includes(q) ||
        `act ${zs.actNumber}`.includes(q)
      );
    });
  }, [zoneSetBiomeFilter, zoneSetFocusFilter, searchQuery]);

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
      const bloodMageUnlocked = true;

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
          label: 'Start Here & Manual',
          countLabel: 'Wiki',
          accentHex: '#FBBF24',
          icon: <PixelEncyclopaediaIcon className="w-4 h-4" />,
        },
        {
          id: 'tiers',
          label: 'Tier Focus Guide',
          countLabel: `T${hero.tier}`,
          accentHex: '#38BDF8',
          icon: <PixelTrophyIcon className="w-4 h-4" />,
        },
        {
          id: 'classes',
          label: 'Classes & Progression',
          countLabel: `${LINEAGE_ORDER.length}`,
          accentHex: '#C084FC',
          icon: <PixelShieldGuardIcon className="w-4 h-4" />,
        },
        {
          id: 'skills',
          label: 'Skills & Runes',
          countLabel: `${allEncyclopaediaSkills.length + ANCESTRAL_ECHO_CATALOG.length}`,
          accentHex: '#38BDF8',
          icon: <PixelWandStaffIcon className="w-4 h-4" />,
        },
        {
          id: 'damage_types',
          label: 'Damage Types',
          countLabel: `${DAMAGE_TYPES_CODEX.length}`,
          accentHex: '#F97316',
          icon: <PixelSoulFlameIcon className="w-4 h-4" />,
        },
        {
          id: 'effects',
          label: 'Status Matrix',
          countLabel: `${allEffects.length}`,
          accentHex: '#34D399',
          icon: <PixelXpSparkleIcon className="w-4 h-4" />,
        },
      ],
    },
    {
      groupLabel: 'Gear & Build',
      items: [
        {
          id: 'weapons',
          label: 'Armory & Crafting',
          countLabel: allWeapons.length.toLocaleString(),
          accentHex: '#A855F7',
          icon: <PixelSwordSlashIcon className="w-4 h-4" />,
        },
        {
          id: 'zone_sets',
          label: 'Zone Sets',
          countLabel: `${ZONE_SETS.length}`,
          accentHex: '#34D399',
          icon: <PixelLayersDeckIcon className="w-4 h-4" />,
        },
        {
          id: 'constellation',
          label: 'Astral Loom',
          countLabel: '12 Signs',
          accentHex: '#7DD3FC',
          icon: <PixelRuneCrestIcon className="w-4 h-4" />,
        },
        {
          id: 'pets',
          label: 'Companions',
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
          label: 'Live Events',
          countLabel:
            seasonalEvents.activeEvents.length > 0
              ? `${seasonalEvents.activeEvents.length} Live`
              : `${seasonalEvents.resolvedEvents.length}`,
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
          label: 'World & Landmarks',
          countLabel: `${obeliskTotals.discoveredCount}/${REGIONAL_LORE_OBELISKS.length}`,
          accentHex: '#38BDF8',
          icon: <PixelLandmarkPillarIcon className="w-4 h-4" />,
        },
        {
          id: 'card_game',
          label: 'Card Clash',
          countLabel: `${CARD_GAME_RULE_ENTRIES.length}`,
          accentHex: '#10B981',
          icon: <PixelDeckCardsIcon className="w-4 h-4" />,
        },
      ],
    },
  ];

  const allChaptersFlat = chapterGroups.flatMap((g) => g.items);
  const currentChapterMeta = allChaptersFlat.find((c) => c.id === activeTab) ?? allChaptersFlat[0];

  const hasSearchFilterBar =
    activeTab === 'skills' ||
    activeTab === 'weapons' ||
    activeTab === 'zone_sets' ||
    activeTab === 'bestiary' ||
    activeTab === 'pets' ||
    activeTab === 'effects' ||
    activeTab === 'card_game';

  return (
    <div ref={topAnchorRef} className="space-y-4 min-w-0 max-w-full overflow-x-hidden">
      {/* Unified Archive Header & Global Search */}
      <div className="bg-[#121622] border border-white/12 rounded-xl p-3.5 sm:p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {focusTarget?.returnTo && onReturnFromFocus ? (
              <button
                type="button"
                onClick={() => onReturnFromFocus(focusTarget.returnTo!)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#0D1017] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{focusTarget.returnTo.label}</span>
              </button>
            ) : (
              <PangaeaLogo size="header" className="hidden sm:block shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] truncate">
                Pangaea Aeterna Encyclopaedia
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#F3F4F6] truncate">
                {currentChapterMeta.label}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[#9AA4B2] shrink-0">
            <span>
              Enemies <strong className="text-[#FDE047]">{totalSlainSpecies}/{allEnemies.length}</strong>
            </span>
            <span className="text-white/20">·</span>
            <span>
              Pets <strong className="text-[#F59E0B]">{unlockedPetCount}/{PET_CATALOG.length}</strong>
            </span>
            <span className="text-white/20">·</span>
            <span>
              Obelisks <strong className="text-[#38BDF8]">{obeliskTotals.discoveredCount}/{REGIONAL_LORE_OBELISKS.length}</strong>
            </span>
          </div>
        </div>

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
            if (target.specId) setSelectedSpecId(target.specId);
            if (target.skillId) setSelectedSkillId(target.skillId);
            if (target.effectId) setSelectedEffectId(target.effectId);
            if (target.damageTypeId) setSelectedDamageTypeId(target.damageTypeId);
            if (target.zoneSetId) setSelectedZoneSetId(target.zoneSetId);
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
      </div>

      {/* Compact Mobile / Tablet Chapter Quick-Jump Navigation */}
      <div className="lg:hidden flex items-center gap-2 bg-[#11151E] border border-white/10 rounded-xl p-2 min-w-0">
        <label htmlFor="encyclopaedia-mobile-chapter" className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0] shrink-0">
          Chapter
        </label>
        <select
          id="encyclopaedia-mobile-chapter"
          value={activeTab}
          onChange={(e) => handleSelectTab(e.target.value as EncyclopaediaTab)}
          className="flex-1 min-w-0 min-h-[34px] bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs font-medium text-[#F6E2B3]"
        >
          {chapterGroups.map((group) => (
            <optgroup key={group.groupLabel} label={group.groupLabel}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} ({item.countLabel})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Unified Split Workspace: Clean Chapter Sidebar + Content Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)] gap-4 items-start min-w-0">
        <aside className="hidden lg:grid bg-[#11151E] border border-white/10 rounded-xl p-2.5 grid-cols-1 gap-3 lg:sticky lg:top-2 min-w-0">
          {chapterGroups.map((group) => (
            <div key={group.groupLabel} className="space-y-1 min-w-0">
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                {group.groupLabel}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer min-w-0 ${
                        active
                          ? 'bg-[#1B2232] border-white/15 text-[#F8FAFC]'
                          : 'bg-transparent border-transparent text-[#9AA4B2] hover:bg-white/[0.04] hover:text-[#E2E8F0]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span style={{ color: item.accentHex }} className="shrink-0">
                          {item.icon}
                        </span>
                        <span className="text-xs font-medium truncate">{item.label}</span>
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-[#64748B] shrink-0">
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
          {/* Compact Contextual Filter Bar */}
          {hasSearchFilterBar && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121622] border border-white/10 rounded-xl p-2.5 min-w-0">
              <div className="relative w-full sm:flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8892A0]" />
                <input
                  type="text"
                  placeholder={
                    activeTab === 'skills'
                      ? 'Filter skills, spells, crafted spells, echoes, or attack types...'
                      : activeTab === 'zone_sets'
                      ? 'Filter zone sets by name, zone, act, biome, or 2pc/3pc bonus...'
                      : activeTab === 'bestiary'
                      ? 'Filter bestiary by name, biome, or faction...'
                      : activeTab === 'pets'
                      ? 'Filter pets by name, role, type, or biome...'
                      : activeTab === 'effects'
                      ? 'Filter buffs, debuffs, or status effects...'
                      : activeTab === 'card_game'
                      ? 'Filter card clash rules...'
                      : 'Filter armory by name, slot, rarity, or lore...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[36px] bg-[#0B0F17] border border-white/12 rounded-lg pl-8 pr-8 py-1.5 text-xs text-[#F3F4F6] placeholder-[#64748B] focus:outline-none focus:border-[#D4A24C]"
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={skillSourceFilter}
                    onChange={(e) => setSkillSourceFilter(e.target.value as SkillSourceFilter)}
                    aria-label="Filter Skills by Source"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">Source: All</option>
                    <option value="class">Class Skills</option>
                    <option value="specialisation">Sub-Class Skills</option>
                    <option value="shop">Arcanum Shop</option>
                    <option value="crafted">Crafted Spells</option>
                    <option value="echo">Ancestral Echoes</option>
                  </select>

                  <select
                    value={skillClassFilter}
                    onChange={(e) => setSkillClassFilter(e.target.value as 'all' | ArchetypeId)}
                    aria-label="Filter Skills and Fragments by Class"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Classes</option>
                    {LINEAGE_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {LINEAGE_META[id].short}
                      </option>
                    ))}
                  </select>

                  <select
                    value={skillAttackFilter}
                    onChange={(e) =>
                      setSkillAttackFilter(
                        e.target.value as 'all' | 'single' | 'cleave' | 'aoe' | 'multi_hit' | 'chain' | 'support'
                      )
                    }
                    aria-label="Filter Skills by Attack Type"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#7DD3FC]"
                  >
                    <option value="all">Attack: All</option>
                    <option value="single">Single-Target</option>
                    <option value="cleave">Cleave (Slash)</option>
                    <option value="aoe">AoE (Crush / Wave)</option>
                    <option value="multi_hit">2×/3×/4× Multi-Hit</option>
                    <option value="chain">Chain (Ricochet)</option>
                    <option value="support">Support / Summon</option>
                  </select>

                  <select
                    value={skillSortBy}
                    onChange={(e) =>
                      setSkillSortBy(e.target.value as 'default' | 'tier_asc' | 'tier_desc' | 'name_asc')
                    }
                    aria-label="Sort Skills and Echoes"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F6E2B3]"
                  >
                    <option value="default">Sort: Catalog</option>
                    <option value="tier_asc">Sort: Tier ↑</option>
                    <option value="tier_desc">Sort: Tier ↓</option>
                    <option value="name_asc">Sort: Name A–Z</option>
                  </select>
                </div>
              )}

              {activeTab === 'bestiary' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={slainFilter}
                    onChange={(e) => setSlainFilter(e.target.value as SlainFilter)}
                    aria-label="Filter Bestiary by Discovery"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Species</option>
                    <option value="slain">Discovered</option>
                    <option value="unslain">Undiscovered</option>
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
                    aria-label="Filter Bestiary by Category"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F6E2B3]"
                  >
                    <option value="kills_desc">Sort: Most Slain</option>
                    <option value="level_asc">Sort: Level ↑</option>
                    <option value="level_desc">Sort: Level ↓</option>
                    <option value="name_asc">Sort: Name A–Z</option>
                  </select>
                </div>
              )}

              {activeTab === 'effects' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={effectFilter}
                    onChange={(e) => setEffectFilter(e.target.value as EffectFilter)}
                    aria-label="Filter Effects by Type"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Effects ({allEffects.length})</option>
                    <option value="perm_buff">Permanent Buffs (∞)</option>
                    <option value="temp_buff">Temporary Buffs</option>
                    <option value="perm_debuff">Permanent Debuffs (∞)</option>
                    <option value="temp_debuff">Temporary Debuffs</option>
                    <option value="status">Status Effects</option>
                  </select>
                </div>
              )}

              {activeTab === 'weapons' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={gearSlotFilter}
                    onChange={(e) => {
                      setGearSlotFilter(e.target.value as EquipmentSlot | 'All');
                      setWeaponVisibleCount(48);
                    }}
                    aria-label="Filter Gear by Slot"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F6E2B3]"
                  >
                    <option value="default">Sort: Catalog</option>
                    <option value="rarity_desc">Sort: Rarity ↓</option>
                    <option value="rarity_asc">Sort: Rarity ↑</option>
                    <option value="tier_desc">Sort: Tier ↓</option>
                    <option value="name_asc">Sort: Name A–Z</option>
                  </select>
                </div>
              )}

              {activeTab === 'zone_sets' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={zoneSetBiomeFilter}
                    onChange={(e) => setZoneSetBiomeFilter(e.target.value as 'all' | BiomeId)}
                    aria-label="Filter Zone Sets by Biome"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Biomes ({zoneSetBiomes.length})</option>
                    {zoneSetBiomes.map((bId) => (
                      <option key={bId} value={bId}>
                        {BIOMES[bId]?.countryLabel ?? bId}
                      </option>
                    ))}
                  </select>

                  <select
                    value={zoneSetFocusFilter}
                    onChange={(e) => setZoneSetFocusFilter(e.target.value as 'all' | ZoneSetFocusId)}
                    aria-label="Filter Zone Sets by Build Focus"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F6E2B3]"
                  >
                    <option value="all">All Archetype Focuses</option>
                    <option value="vanguard">Vanguard (ATK/DEF/Single)</option>
                    <option value="conduit">Conduit (MAG/Ward/AoE)</option>
                    <option value="tempo">Tempo (SPD/Crit/Multi-Hit)</option>
                    <option value="bulwark">Bulwark (HP/DR/Retention)</option>
                    <option value="affliction">Affliction (Hybrid/Status/Boss)</option>
                  </select>
                </div>
              )}

              {activeTab === 'pets' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={petUnlockFilter}
                    onChange={(e) => setPetUnlockFilter(e.target.value as 'all' | 'unlocked' | 'locked')}
                    aria-label="Filter Pets by Unlock Status"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Pets ({PET_CATALOG.length})</option>
                    <option value="unlocked">Unlocked ({unlockedPetCount})</option>
                    <option value="locked">Locked ({PET_CATALOG.length - unlockedPetCount})</option>
                  </select>

                  <select
                    value={petRoleFilter}
                    onChange={(e) => setPetRoleFilter(e.target.value as PetRole | 'all')}
                    aria-label="Filter Pets by Specialization"
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
                  >
                    <option value="all">All Roles</option>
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#CBD5E1]"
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
                    className="min-h-[36px] max-w-full min-w-0 bg-[#0B0F17] border border-white/12 rounded-lg px-2.5 py-1 text-xs text-[#F6E2B3]"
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

          {/* CHAPTER 1: FIRST-STOP WIKI DASHBOARD */}
          {activeTab === 'guide' && (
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
          )}

          {/* CHAPTER 2: TIER FOCUS GUIDE */}
          {activeTab === 'tiers' && (() => {
            const currentTierInfo =
              TIER_FOCUS_GUIDE.find((t) => t.tier === selectedGuideTier) ?? TIER_FOCUS_GUIDE[0];
            const heroClampedTier = Math.max(1, Math.min(10, hero.tier));
            const isHeroCurrentTier = currentTierInfo.tier === heroClampedTier;

            return (
              <div className="space-y-4">
                <div className="bg-[#121622] border border-white/12 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3]">
                      Tier Focus Guide
                    </h3>
                    {selectedGuideTier !== heroClampedTier && (
                      <button
                        type="button"
                        onClick={() => setSelectedGuideTier(heroClampedTier)}
                        className="min-h-[32px] px-3 py-1 rounded-lg bg-[#38BDF8] text-[#0B0E14] text-xs font-bold cursor-pointer"
                      >
                        Your Tier (T{heroClampedTier})
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    {TIER_FOCUS_GUIDE.map((entry) => {
                      const active = entry.tier === selectedGuideTier;
                      const isCurrent = entry.tier === heroClampedTier;
                      return (
                        <button
                          key={`tier-btn-${entry.tier}`}
                          type="button"
                          onClick={() => setSelectedGuideTier(entry.tier)}
                          className={`min-h-[40px] px-2 py-1 rounded-lg border text-center font-mono transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#0B0E14] font-bold'
                              : isCurrent
                                ? 'bg-[#172538] border-[#38BDF8]/60 text-[#E0F2FE]'
                                : 'bg-[#0B0F17] border-white/10 text-[#9AA4B2] hover:text-white hover:border-white/25'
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

                {/* Selected Tier Breakdown (Flattened, Zero Nested Cards) */}
                <div className="bg-[#131823] border border-white/12 rounded-xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono">
                        <span className="text-[#38BDF8] font-bold">Tier {currentTierInfo.tier}</span>
                        {isHeroCurrentTier && (
                          <span className="text-emerald-300 font-semibold"> · Your Current Tier</span>
                        )}
                      </p>
                      <h4 className="text-base sm:text-lg font-bold text-[#F3F4F6]">
                        {currentTierInfo.phaseTitle}
                      </h4>
                      <p className="text-xs text-[#CBD5E1]">{currentTierInfo.headline}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#9AA4B2]">
                      <span>
                        Req <strong className="text-[#FDE047]">Lv. {currentTierInfo.levelReq}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        Unlock{' '}
                        <strong className="text-sky-300 inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3 h-3 shrink-0" />
                          {currentTierInfo.soulCost === 0
                            ? 'Free'
                            : currentTierInfo.soulCost.toLocaleString()}
                        </strong>
                      </span>
                      <span>
                        Slots <strong className="text-emerald-300">{currentTierInfo.skillSlots}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider font-mono">
                        Focus at Tier {currentTierInfo.tier}
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-disc pl-4">
                        {currentTierInfo.importantNow.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 md:border-l md:border-white/10 md:pl-5">
                      <p className="text-[11px] font-bold text-[#FBBF24] uppercase tracking-wider font-mono">
                        {currentTierInfo.tier < 10
                          ? `Next: Tier ${currentTierInfo.tier + 1}`
                          : 'Tier 10 Endgame'}
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-disc pl-4">
                        {currentTierInfo.nextTierPrep.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Realm Portals Reference */}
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
                  onSelectTier10={() => setSelectedGuideTier(10)}
                />
              </div>
            );
          })()}

          {/* CHAPTER 3: CLASSES & PROGRESSION */}
          {activeTab === 'classes' && (
            <article className="bg-[#131824] border border-white/12 rounded-xl p-4 sm:p-6 space-y-5">
              <div className="pb-3.5 border-b border-white/10 space-y-1">
                <p className="text-[10.5px] font-mono uppercase tracking-wider text-[#C084FC] font-semibold">
                  Encyclopedia Entry
                </p>
                <h3 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] leading-snug">
                  Classes &amp; Progression
                </h3>
              </div>

              <section className="space-y-2">
                <h4 className="text-sm sm:text-base font-display font-bold text-[#F3F4F6]">
                  Sprite &amp; Tier Progression
                </h4>
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  Every character follows a unified progression from{' '}
                  <strong className="text-[#F8FAFC] font-semibold">Level 1 to Level 250</strong> (
                  <strong className="text-[#F8FAFC] font-semibold">25 levels per tier</strong> across{' '}
                  <strong className="text-[#F8FAFC] font-semibold">Tiers 1–10</strong>) alongside{' '}
                  <strong className="text-[#F8FAFC] font-semibold">ascension</strong>. As your character
                  advances through tiers and ascends, their visual sprite evolves to reflect their growing
                  mastery—giving you a clear, readable sense of power.
                </p>
              </section>

              <hr className="border-white/10" />

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm sm:text-base font-display font-bold text-[#F3F4F6]">
                    Playable Classes
                  </h4>
                </div>

                <ul className="divide-y divide-white/[0.08] border border-white/10 rounded-xl bg-[#0D111B]/70">
                  {[
                    {
                      archId: 'warrior' as ArchetypeId,
                      name: 'Warrior',
                      description:
                        'Disciplined frontline tank and sustain fighter built to hold aggro, absorb punishment, and anchor fights with heavy strikes and defensive guard.',
                    },
                    {
                      archId: 'mage' as ArchetypeId,
                      name: 'Omnimancer',
                      description:
                        'Multi-elemental caster focused on broad area-of-effect damage, elemental bursts, and chaining spells across groups of enemies.',
                    },
                    {
                      archId: 'rogue' as ArchetypeId,
                      name: 'Rogue',
                      description:
                        'High-mobility single-target striker specializing in precision burst, critical hits, and evasive turn-based tempo.',
                    },
                    {
                      archId: 'warden' as ArchetypeId,
                      name: 'Warden',
                      description:
                        'Nature-bound controller and durable hybrid who blends crowd control, lockdown, and steady survivability.',
                    },
                    {
                      archId: 'shadowmancer' as ArchetypeId,
                      name: 'Shadowmancer',
                      description:
                        'Void and affliction specialist dealing damage-over-time, curses, and debilitating debuffs that wear targets down.',
                    },
                    {
                      archId: 'exorcist' as ArchetypeId,
                      name: 'Exorcist',
                      description:
                        'Warding and banishment caster tuned for protective barriers, cleansing, and punishing undead or corrupted foes.',
                    },
                    {
                      archId: 'sword_dancer' as ArchetypeId,
                      name: 'Sword Dancer',
                      description:
                        'Fluid, combo-driven blademaster centered on multi-hit chains, agile positioning, and escalating momentum.',
                    },
                    {
                      archId: 'monk' as ArchetypeId,
                      name: 'Monk',
                      description:
                        'Close-quarters brawler and tempo disruptor pairing rapid martial strikes with stuns, stagger, and shockwave finishers.',
                    },
                    {
                      archId: 'blood_mage' as ArchetypeId,
                      name: 'Blood Mage',
                      description:
                        'High-risk Eastern European gothic sanguine caster sacrificing HP instead of MP, fueling Ward exclusively through Hemorrhage bleed ticks, riding low HP, and weaving Mist Form.',
                    },
                    {
                      archId: 'skald' as ArchetypeId,
                      name: 'Skald',
                      description:
                        'Frontline Nordic rhythm and melody bruiser wielding monotone battle notes in a rolling FIFO buffer to weave War-Hymns, Shield-Wall Sagas, Dissonance refrains, and Resonance Crescendos.',
                    },
                  ].map((cls) => {
                    const meta = LINEAGE_META[cls.archId];
                    return (
                      <li key={cls.archId} className="px-4 py-3 flex items-start gap-3">
                        <span
                          style={{ color: meta.accentHex }}
                          className="mt-0.5 shrink-0"
                          aria-hidden="true"
                        >
                          {meta.icon}
                        </span>
                        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                          <strong className="text-[#F8FAFC] font-semibold">{cls.name}</strong> —{' '}
                          {cls.description}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </article>
          )}

          {/* CHAPTER 3: SKILLS, SPELLS, ANCESTRAL ECHOES & SUPPORT RUNES */}
          {activeTab === 'skills' && (
            <div className="space-y-4">
              {/* Compact Iconography Key & Support Runes Toggle Strip */}
              <div className="bg-[#121622] border border-white/10 rounded-xl px-3.5 py-2.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                    <span className="font-semibold text-fuchsia-200 inline-flex items-center gap-1.5">
                      <PixelRuneCrestIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Support Runes ({SUPPORT_RUNE_CATALOG.length})</span>
                    </span>
                    <span className="text-[#8892A0] text-[11px] font-mono">
                      1 Base Socket · +2 via {getSupportSocketUnlockCost(1)?.stygianShards}/{getSupportSocketUnlockCost(2)?.stygianShards} Shards
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowIconKey((v) => !v)}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/12 text-[11px] font-medium text-[#7DD3FC] hover:text-white cursor-pointer"
                    >
                      {showIconKey ? 'Hide Icon & Attack Key' : 'Icon & Attack Type Key'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSupportReference((v) => !v)}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/12 text-[11px] font-medium text-fuchsia-200 hover:text-white cursor-pointer"
                    >
                      {showSupportReference ? 'Hide Runes' : 'Inspect Runes'}
                    </button>
                  </div>
                </div>

                {showIconKey && <SkillIconographyKeyPanel />}

                {showSupportReference && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2.5 border-t border-white/10">
                    {SUPPORT_RUNE_CATALOG.map((sr) => (
                      <div key={sr.id} className="space-y-0.5 py-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: sr.accentHex }}>
                            {sr.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#8892A0]">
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
                        const craftedRecipe = sk.source === 'crafted' ? getCraftableSpellRecipe(sk.id) : undefined;
                        const isSelected = selectedSkillId === sk.id;
                        const originTag =
                          sk.source === 'shop'
                            ? `Shop T${sk.tierUnlock}`
                            : sk.source === 'crafted'
                            ? sk.craftedComponents
                              ? `5-Part Forge (${SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.inscriptionId]?.name ?? 'Custom'})`
                              : `Crafted (${craftedRecipe?.vellumCost ?? 0} Vellum)`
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
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-sm font-semibold text-[#F3F4F6] leading-snug break-words min-w-0">
                                  {sk.name}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <SkillAttackTypeBadge
                                    skill={sk}
                                    displayMode="tag"
                                    className="px-1.5 py-0.5 text-[9px] font-bold leading-none"
                                    symbolClassName="w-3.5 h-2.5"
                                  />
                                  {equippedSkillSet.has(sk.id) && (
                                    <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                                  )}
                                </div>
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
              {/* Compact Crafting, Sets & Rune Forge Toggle Strip */}
              <div className="bg-[#121622] border border-white/10 rounded-xl px-3.5 py-2.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                    <span className="font-semibold text-[#FBBF24]">Crafting, Sets &amp; Runes</span>
                    <span className="text-[11px] font-mono text-[#8892A0]">
                      {PREFIX_DEFS.length} Prefixes · {SUFFIX_DEFS.length} Suffixes · {Object.keys(REGIONAL_SETS).length} Sets · {RUNE_FORGE_CATALOG.length} Runes
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArmoryGuideOpen((v) => !v)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/12 text-[11px] font-medium text-[#F6E2B3] hover:text-white cursor-pointer"
                  >
                    {armoryGuideOpen ? 'Hide Reference' : 'Show Reference'}
                  </button>
                </div>

                {armoryGuideOpen && (
                  <div className="space-y-3 pt-2.5 border-t border-white/10 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[11px] font-mono uppercase text-sky-300 font-semibold">
                          Procedural Affixes (Max {AFFIX_SLOT_LIMITS.Mythic.maxPrefixes}+{AFFIX_SLOT_LIMITS.Mythic.maxSuffixes} Mythic)
                        </p>
                        <p className="text-[#CBD5E1] leading-relaxed">
                          <strong className="text-white">Prefixes ({PREFIX_DEFS.length}):</strong>{' '}
                          {PREFIX_DEFS.map((p) => p.label).join(', ')}.
                        </p>
                        <p className="text-[#CBD5E1] leading-relaxed">
                          <strong className="text-white">Suffixes ({SUFFIX_DEFS.length}):</strong>{' '}
                          {SUFFIX_DEFS.map((s) => s.label).join(', ')}. Reroll or lock affixes at the Pale Bastion Bench.
                        </p>
                      </div>

                      <div className="space-y-1 md:border-l md:border-white/10 md:pl-4">
                        <p className="text-[11px] font-mono uppercase text-emerald-300 font-semibold">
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

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-white/[0.08]">
                      {Object.values(REGIONAL_SETS).map((setDef) => (
                        <div key={setDef.id} className="space-y-0.5">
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

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8892A0] tabular-nums">
                <span>
                  Showing {visibleWeapons.length.toLocaleString()} of {filteredWeapons.length.toLocaleString()} items ({allWeapons.length.toLocaleString()} total)
                </span>
                <span>Click any item to inspect full stats &amp; drops</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {visibleWeapons.map((weapon) => {
                  const rStyle = getLootRarityDisplay(weapon);
                  const passiveSummary = getWeaponPassiveSummary(weapon);
                  const subtypeTag =
                    weapon.slot === 'Weapon' || weapon.slot === 'Off-Hand'
                      ? getWeaponSubtypeLabel(weapon)
                      : weapon.slot;
                  const rarityTag = rStyle.isUltraMythic
                    ? 'Ultra-Mythic'
                    : weapon.rarity === 'Mythic'
                    ? 'Mythic'
                    : 'Base';
                  return (
                    <div
                      key={weapon.templateId}
                      title={getEquipmentTooltipText(weapon)}
                      onClick={() => setSelectedWeapon(weapon)}
                      onMouseMove={handleEncyclopaediaTiltMove}
                      onMouseLeave={handleEncyclopaediaTiltLeave}
                      className={`encyclopaedia-tilt-card ${
                        rStyle.isUltraMythic
                          ? 'ultra-mythic-card border-[#E5988E]/70'
                          : 'bg-[#131823] border-white/12'
                      } border rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#38BDF8] transition-colors`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-14 h-14 rounded-lg bg-[#0B0E14] border ${
                            rStyle.isUltraMythic ? 'border-[#E5988E]/65' : 'border-white/12'
                          } flex items-center justify-center shrink-0`}
                        >
                          <PixelSprite sprite={(weapon.icon in PIXEL_SPRITES ? weapon.icon : 'warrior') as SpriteKey} size={42} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <span className={`text-[10px] font-mono uppercase tracking-wider block ${rStyle.textClass}`}>
                            {rarityTag} · {subtypeTag} · {formatClassRestriction(weapon)}
                          </span>
                          <h3
                            className={`text-sm sm:text-base font-bold leading-snug break-words ${
                              rStyle.isUltraMythic ? 'text-rose-gold' : 'text-[#F3F4F6]'
                            }`}
                          >
                            {weapon.name}
                          </h3>
                        </div>
                      </div>

                      <p className="text-xs text-[#9AA4B2] leading-relaxed line-clamp-2">{weapon.lore}</p>
                      {passiveSummary && (passiveSummary.mainRule || passiveSummary.offRule) && (
                        <div className="pt-2 border-t border-white/[0.07] space-y-0.5 text-[10.5px] font-mono leading-snug">
                          {passiveSummary.mainRule && (
                            <p className="text-emerald-300/95 line-clamp-2">{passiveSummary.mainRule}</p>
                          )}
                          {!passiveSummary.mainRule && passiveSummary.offRule && (
                            <p className="text-sky-300/95 line-clamp-2">{passiveSummary.offRule}</p>
                          )}
                          {passiveSummary.synergyRule && (
                            <p className="text-amber-300/90 line-clamp-1">{passiveSummary.synergyRule}</p>
                          )}
                        </div>
                      )}
                      {weapon.mythicAbility && (
                        <p
                          className={`text-[11px] font-mono leading-snug line-clamp-2 pt-2 border-t border-white/[0.07] ${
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
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setWeaponVisibleCount((c) => c + 48)}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#131823] hover:bg-[#1E2535] border border-white/15 text-xs font-semibold text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Show More ({(filteredWeapons.length - visibleWeapons.length).toLocaleString()} remaining)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CHAPTER 4A: ZONE SETS (83 CAMPAIGN ZONE SET BONUSES) */}
          {activeTab === 'zone_sets' && (
            <div className="space-y-4">
              <div className="bg-[#121622] border border-white/12 rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300">
                      Regional Zone Progression Sets
                    </p>
                    <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
                      Zone Set Bonuses ({ZONE_SETS.length} Zones)
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#9AA4B2] tabular-nums">
                    Showing {filteredZoneSets.length} of {ZONE_SETS.length} sets
                  </span>
                </div>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Equipment dropped inside each campaign zone carries that zone&apos;s Set origin. Equip{' '}
                  <strong className="text-emerald-300">2 pieces</strong> or{' '}
                  <strong className="text-amber-300">3 pieces</strong> from the same zone to activate stacking combat bonuses alongside Regional Sets.
                </p>

                {equippedZoneSetSummary.sets.length > 0 && (
                  <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C]">
                      Currently Equipped Zone Sets ({equippedZoneSetSummary.sets.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {equippedZoneSetSummary.sets.map((entry) => (
                        <button
                          key={entry.set.id}
                          type="button"
                          onClick={() => setSelectedZoneSetId(entry.set.id)}
                          className="rounded-lg bg-[#0B0F17] border border-emerald-400/35 px-2.5 py-1 text-left cursor-pointer hover:border-emerald-300"
                        >
                          <span className="text-xs font-semibold text-[#F6E2B3]">{entry.set.setName}</span>{' '}
                          <span className="text-[10.5px] font-mono text-emerald-300">
                            ({entry.equippedCount}/3 pc{entry.has3pc ? ' · 3pc Active' : entry.has2pc ? ' · 2pc Active' : ''})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {filteredZoneSets.length === 0 ? (
                <div className="bg-[#141822] border border-white/10 rounded-xl p-6 text-center text-xs text-[#9AA4B2]">
                  No zone sets matched your current search or filters.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredZoneSets.map((zs) => {
                    const activeEntry = equippedZoneSetSummary.sets.find((s) => s.set.id === zs.id);
                    const isFocused = selectedZoneSetId === zs.id;
                    const biomeLabel = BIOMES[zs.biome]?.countryLabel ?? zs.biome;
                    return (
                      <div
                        key={zs.id}
                        onClick={() => setSelectedZoneSetId(isFocused ? null : zs.id)}
                        className={`rounded-xl border p-3.5 space-y-2 transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[#172133] border-[#38BDF8] ring-1 ring-[#38BDF8]/50'
                            : activeEntry?.has2pc
                            ? 'bg-[#111D1B] border-emerald-400/40 hover:border-emerald-300'
                            : 'bg-[#131823] border-white/12 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2] truncate">
                              Act {zs.actNumber} · {biomeLabel} · {zs.focus}
                            </p>
                            <h4
                              className="text-sm font-bold leading-snug break-words"
                              style={{ color: zs.accentHex }}
                            >
                              {zs.setName}
                            </h4>
                            <p className="text-[11px] font-mono text-[#CBD5E1] truncate">{zs.zoneName}</p>
                          </div>
                          {activeEntry && (
                            <span className="shrink-0 rounded border border-emerald-400/50 bg-emerald-950/80 px-1.5 py-0.5 text-[10px] font-mono font-bold text-emerald-200 tabular-nums">
                              {activeEntry.equippedCount}/3 pc
                            </span>
                          )}
                        </div>

                        <div className="pt-2 border-t border-white/[0.08] space-y-1 text-xs font-mono">
                          <p className={activeEntry?.has2pc ? 'text-emerald-300 font-semibold' : 'text-emerald-200/85'}>
                            2pc: {zs.bonus2pcLabel}
                          </p>
                          <p className={activeEntry?.has3pc ? 'text-amber-300 font-semibold' : 'text-amber-200/85'}>
                            3pc: {zs.bonus3pcLabel}
                          </p>
                        </div>
                      </div>
                    );
                  })}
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8892A0] tabular-nums">
                <span>
                  Showing {filteredEnemies.length} of {allEnemies.length} species ({totalSlainSpecies} discovered)
                </span>
                <span>Defeating a species unlocks drops, +10% hunt XP &amp; Card Clash stacks</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
                      className={`encyclopaedia-tilt-card bg-[#131823] border rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#D4A24C] transition-colors ${
                        discovered ? 'border-white/12' : 'border-dashed border-white/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded-lg bg-[#0B0E14] border border-white/12 flex items-center justify-center shrink-0">
                          {discovered ? (
                            <PixelSprite
                              sprite={resolveBestiarySpriteKey(enemy.id)}
                              size={42}
                            />
                          ) : (
                            <PixelLockPadlockIcon className="w-5 h-5 text-[#6B7280]" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-mono text-[#D4A24C] uppercase tracking-wider block">
                            {enemy.category}
                            {enemy.isBoss && (
                              <span className="text-amber-400 font-semibold"> · Boss</span>
                            )}
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6] leading-snug break-words">
                            {discovered ? enemy.name : 'Undiscovered Entity'}
                          </h3>
                          <p className="text-[11px] font-mono text-[#8892A0]">
                            {biomeInfo?.countryLabel ?? 'Unknown Region'} · Lv. {enemy.level}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-xs font-mono">
                        <span className="text-[#8892A0]">Slain</span>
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8892A0] tabular-nums">
                <span>
                  Showing {filteredPets.length} of {PET_CATALOG.length} companions ({unlockedPetCount} unlocked)
                </span>
                <span>Invulnerable · 0.5% wild tame · Shadowmancers boost Ghost pets +{SHADOWMANCER_GHOST_PET_BUFF_PCT}%</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredPets.map((pet) => {
                  const isUnlocked = ownedPetSet.has(pet.id);
                  const rStyle = RARITY_CONFIG[pet.rarity];
                  const typeMeta = PET_TYPE_META[pet.petType];
                  const roleMeta = PET_ROLE_META[pet.role];
                  const vals = computePetCombatValues(pet, heroTotalStats, heroMaxWard, hero.archetype);
                  const displayName = isUnlocked ? getPetDisplayName(pet, hero.petCustomNames) : pet.name;
                  const biomeLabel = pet.biome ? BIOMES[pet.biome]?.countryLabel ?? pet.biome : 'Pangaea';

                  const abilityBits: string[] = [`${vals.attackPowerPct}% Strike`];
                  if (vals.auraBuff) abilityBits.push(`+${vals.auraBuff.pct}% ${vals.auraBuff.stat.toUpperCase()}`);
                  if (vals.tempBuff) abilityBits.push(`T.+${vals.tempBuff.pct}% ${vals.tempBuff.stat.toUpperCase()}`);
                  if (vals.startWardAmount > 0) abilityBits.push(`+${vals.startWardAmount} Start Ward`);
                  if (vals.wardPerTurnAmount > 0) abilityBits.push(`+${vals.wardPerTurnAmount} Ward/T`);
                  if (vals.healPerTurnAmount > 0) abilityBits.push(`+${vals.healPerTurnAmount} HP/T`);
                  if (vals.enemyDebuff) abilityBits.push(`-${vals.enemyDebuff.pct}% ${vals.enemyDebuff.stat.toUpperCase()}`);
                  if (pet.statusOnHit) abilityBits.push(`${Math.round(pet.statusOnHit.chance * 100)}% ${pet.statusOnHit.id.toUpperCase()}`);

                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setSelectedPet(pet)}
                      onMouseMove={handleEncyclopaediaTiltMove}
                      onMouseLeave={handleEncyclopaediaTiltLeave}
                      className={`encyclopaedia-tilt-card bg-[#131823] border rounded-xl p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors ${
                        isUnlocked
                          ? `${rStyle.borderClass} hover:border-[#FBBF24]`
                          : 'border-white/12 hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="space-y-2.5 w-full">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-13 h-13 rounded-lg bg-[#0B0E14] border ${rStyle.borderClass} flex items-center justify-center shrink-0`}
                          >
                            <PixelSprite
                              sprite={pet.sprite}
                              size={40}
                              showAura={vals.synergyActive || pet.rarity === 'Legendary' || pet.rarity === 'Mythic'}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[10px] font-mono uppercase tracking-wider ${rStyle.textClass}`}>
                                T{pet.tier} · {pet.rarity}
                              </span>
                              {isUnlocked ? (
                                <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1 shrink-0">
                                  <Check className="w-3 h-3" /> Owned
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
                            <p className="text-[10.5px] font-mono truncate">
                              <span style={{ color: typeMeta.accentHex }}>{typeMeta.label}</span>
                              <span className="text-white/25"> · </span>
                              <span style={{ color: roleMeta.accentHex }}>{roleMeta.label}</span>
                              <span className="text-white/25"> · </span>
                              <span className="text-sky-300">BLK {vals.blockChancePct}%</span>
                            </p>
                          </div>
                        </div>

                        <p className="text-[11px] font-mono text-[#E2E8F0] leading-snug tabular-nums line-clamp-1">
                          {abilityBits.slice(0, 3).join(' · ')}
                        </p>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed line-clamp-2">{pet.lore}</p>
                      </div>

                      <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[10.5px] font-mono text-[#8892A0] w-full">
                        <span className="truncate">
                          {biomeLabel} · {pet.shopPriceGold ? `${pet.shopPriceGold.toLocaleString()}g` : 'Wild Tame'}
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8892A0] tabular-nums">
                <span>
                  Showing {filteredEffects.length} of {allEffects.length} effects
                </span>
                <span>Permanent (∞) &amp; Temporary (3T) modifiers stack · Click any card for sources</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredEffects.map((eff) => (
                  <button
                    key={eff.id}
                    type="button"
                    onClick={() => setSelectedEffectId(eff.id)}
                    onMouseMove={handleEncyclopaediaTiltMove}
                    onMouseLeave={handleEncyclopaediaTiltLeave}
                    className="encyclopaedia-tilt-card bg-[#131823] border border-white/12 hover:border-[#34D399]/60 rounded-xl p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors"
                  >
                    <div className="space-y-2.5 w-full">
                      <div className="flex items-start gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-[#0B0E14] border border-white/12 flex items-center justify-center shrink-0">
                          {getEncyclopaediaEffectIcon(eff)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                            <span className="text-[#8892A0] truncate">{eff.groupLabel}</span>
                            <span className="text-[#7DD3FC] shrink-0">{eff.shortBadge}</span>
                          </div>
                          <h3 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                            {eff.title}
                          </h3>
                        </div>
                      </div>

                      <p className="text-[11px] font-mono text-[#F6E2B3] tabular-nums">
                        {eff.durationSummary}
                      </p>

                      <p className="text-xs text-[#CBD5E1] leading-relaxed line-clamp-2">
                        {eff.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[10.5px] font-mono text-[#8892A0] w-full">
                      <span className="truncate">{eff.cleanseRule}</span>
                      <span className="text-emerald-300 shrink-0 tabular-nums">
                        {eff.sources.length > 0 ? `${eff.sources.length} sources` : 'Inspect'}
                      </span>
                    </div>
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
              <div className="space-y-5">
                {/* Single-Row Tabular Obelisk Bonus Summary */}
                <div className="bg-[#121622] border border-white/12 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
                  <span className="text-[#8892A0]">
                    Obelisks <strong className="text-[#FDE047]">{passiveTotals.discoveredCount}/{REGIONAL_LORE_OBELISKS.length}</strong>
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#9AA4B2]">
                    <span>Dodge <strong className="text-[#34D399]">+{passiveTotals.dodgePct}%</strong></span>
                    <span>Ward <strong className="text-[#C084FC]">+{passiveTotals.maxWardPct}%</strong></span>
                    <span>Crit <strong className="text-[#F59E0B]">+{passiveTotals.critPct}%</strong></span>
                    <span>HP <strong className="text-[#F87171]">+{passiveTotals.maxHpPct}%</strong></span>
                    <span>DMG <strong className="text-[#38BDF8]">+{passiveTotals.damagePct}%</strong></span>
                  </div>
                </div>

                {/* Endgame Realms & Strongholds */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-fuchsia-300">
                    Endgame Trials, Strongholds &amp; Raids
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3">
                      <AstralSpireSvg64 className="w-12 h-12 shrink-0" />
                      <div className="space-y-1 min-w-0">
                        <p className="text-[10px] font-mono uppercase text-[#C084FC]">
                          Japan Gate ({ASTRAL_SPIRE_COORDS.x}, {ASTRAL_SPIRE_COORDS.y}) · T10
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">{ASTRAL_SPIRE_COORDS.label}</h4>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">
                          Houses the Celestial Spire Endless Shattered Gauntlet (Floors 1–100+), Zodiac Observatory, and Star-Rift Orrery.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3">
                      <PaleBastionSvg64 className="w-12 h-12 shrink-0" />
                      <div className="space-y-1 min-w-0">
                        <p className="text-[10px] font-mono uppercase text-[#E6DC96]">
                          Iceland Gate ({PALE_BASTION_COORDS.x}, {PALE_BASTION_COORDS.y}) · T10
                        </p>
                        <h4 className="text-sm font-bold text-[#F7F2C6]">{PALE_BASTION_COORDS.label}</h4>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">
                          Gothic Sanctum Realm housing Stronghold Wings, the Affix Crafting Bench, Soul-Crucible, and Pale Altar.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3">
                      <TartarusGateSvg64
                        className="w-12 h-12 shrink-0"
                        unlocked={(forgeEndgame?.reapedSouls ?? 0) >= 500}
                      />
                      <div className="space-y-1 min-w-0">
                        <p className="text-[10px] font-mono uppercase text-purple-300 inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3 h-3" />
                          <span>Gates of Tartarus ({GATES_OF_TARTARUS_COORDS.x}, {GATES_OF_TARTARUS_COORDS.y})</span>
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Hades Final Boss Sanctum</h4>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">
                          Unlocks at 500 Reaped Souls ({SOUL_LEDGER_MILESTONES.map((m) => `${m.soulsRequired}`).join(' / ')} Ledger milestones). Defeating Hades unseals Stygian Soul-Rifts.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3">
                      <StygianRiftSvg64 className="w-12 h-12 shrink-0" />
                      <div className="space-y-1 min-w-0">
                        <p className="text-[10px] font-mono uppercase text-fuchsia-300">
                          Post-Hades Endgame Event
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Stygian Soul-Rifts</h4>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">
                          Purge Rift Shades to summon Charon, Cerberus, Megaera, or Echo of Hades for Stygian Shards &amp; Support Runes.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3 md:col-span-2">
                      <ColosseumArenaSvg64 className="w-12 h-12 shrink-0" />
                      <div className="space-y-1 min-w-0">
                        <p className="text-[10px] font-mono uppercase text-amber-300">
                          Arenas · 20-Wave Dungeons · Shattered Gauntlet
                        </p>
                        <h4 className="text-sm font-bold text-[#F3F4F6]">Colosseums, Dungeons &amp; Gauntlet</h4>
                        <p className="text-xs text-[#9AA4B2] leading-relaxed">
                          {EUROPEAN_COLOSSEUMS.map((c) => `${c.name} (${c.x},${c.y})`).join(' · ')} — Wager vs AI Champions, delve Regional Dungeons, or climb the Shattered Gauntlet.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Regional Lore Obelisks */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#FDE047] flex items-center gap-1.5">
                    <PixelCompassMapIcon className="w-4 h-4" /> Regional Lore Obelisks
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {REGIONAL_LORE_OBELISKS.map((ob) => {
                      const unlocked = discoveredSet.has(ob.nodeId);
                      return (
                        <div
                          key={ob.nodeId}
                          className={`rounded-xl border p-4 flex items-start gap-3 ${
                            unlocked
                              ? 'bg-[#131823] border-[#F59E0B]/45'
                              : 'bg-[#10131B] border-white/10 opacity-75'
                          }`}
                        >
                          <ObeliskSvg64 className="w-12 h-12 shrink-0" activated={unlocked} />
                          <div className="min-w-0 space-y-1">
                            <p className="text-[10px] font-mono uppercase text-[#38BDF8]">
                              {ob.regionLabel} · <span className="text-[#9AA4B2]">{unlocked ? 'Discovered' : 'Uncharted'}</span>
                            </p>
                            <h4 className="text-sm font-bold text-[#F3F4F6]">{ob.name}</h4>
                            <p className="text-xs text-[#9AA4B2] leading-relaxed">
                              {unlocked
                                ? ob.loreText
                                : 'Attune this obelisk on the Overworld map to unlock its chronicle.'}
                            </p>
                            <p className="text-[11px] font-mono font-semibold text-[#34D399]">
                              {ob.bonusLabel}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Astral & Mythic Shrines */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
                    Shrine Blessings (10m Timed Buffs)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {SHRINE_BLESSING_CATALOG.map((sh) => (
                      <div
                        key={sh.id}
                        className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3"
                      >
                        <ShrineSvg64 className="w-10 h-10 shrink-0" />
                        <div className="space-y-0.5 min-w-0">
                          <h4 className="text-sm font-bold" style={{ color: sh.accentHex }}>
                            {sh.name}
                          </h4>
                          <p className="text-[10.5px] font-mono text-[#FDE047]">{sh.costLabel}</p>
                          <p className="text-xs text-[#9AA4B2] leading-snug">{sh.effectSummary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Safe Towns */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#34D399]">
                    Safe-Zone Towns &amp; Fast Travel Ports
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SAFE_TOWNS.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl bg-[#131823] border border-white/12 p-4 flex items-start gap-3"
                      >
                        <TownBannerSvg64 className="w-12 h-12 shrink-0" />
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-[10px] font-mono uppercase text-[#34D399]">
                            ({t.centerX}, {t.centerY}) · Radius {t.safeRadius}
                          </p>
                          <h4 className="text-sm font-bold text-[#F3F4F6]">{t.name}</h4>
                          <p className="text-[11px] font-mono text-[#8892A0]">{t.subtitle}</p>
                          <p className="text-xs text-[#9AA4B2] leading-relaxed">{t.loreSummary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Salvage Material Drop Zones */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-amber-300">
                    Salvage Material Drop Zones
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {SALVAGE_MATERIAL_IDS.map((mId) => {
                      const mat = SALVAGE_MATERIALS[mId];
                      return (
                        <div key={mId} className="rounded-xl bg-[#131823] border border-white/10 p-3 space-y-1">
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#8892A0]">
                <span>Chronicles of Aether · 6 Prize Cards · 42-card decks</span>
                <span>Click any chapter to inspect the full rulebook dossier</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredCardRules.map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSelectedCardRuleId(rule.id)}
                    onMouseMove={handleEncyclopaediaTiltMove}
                    onMouseLeave={handleEncyclopaediaTiltLeave}
                    className="encyclopaedia-tilt-card bg-[#131823] border border-white/12 hover:border-[#34D399]/65 rounded-xl p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-colors"
                  >
                    <div className="space-y-2.5 w-full">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-lg bg-[#0B0E14] border flex items-center justify-center shrink-0"
                            style={{ borderColor: `${rule.accentHex}55` }}
                          >
                            <PixelSprite sprite={rule.sprite} size={34} />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="text-[10px] font-mono uppercase tracking-wider truncate"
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

                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{rule.summary}</p>

                      <div className="pt-2 border-t border-white/[0.08] space-y-1 text-[11px]">
                        {rule.keyPoints.slice(0, 3).map((kp) => (
                          <div key={kp.label} className="leading-snug text-[#9AA4B2]">
                            <strong className="text-[#F6E2B3] font-medium">{kp.label}: </strong>
                            <span>{kp.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-[10.5px] font-mono text-[#34D399] w-full">
                      <span>Inspect rulebook dossier</span>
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
