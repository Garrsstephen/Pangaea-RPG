import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  X,
} from '@/src/components/LucideIcons';
import {
  ARCHETYPE_TREES,
  ASCENSION_SHOWCASE_LOADOUTS,
  ArchetypeId,
  CLASS_SHOWCASE_LOADOUTS,
  DRUID_MORPH_SKILLS_BY_FORM,
  ElementType,
  SKILL_CATALOG,
  SkillDefinition,
  getActiveResourceUnitLabel,
  getActiveSkillSlotCap,
  getAdaptedSkillCost,
  getMaxActiveSummons,
  getMaxUnlockedTier,
  getSkillCooldownTurns,
  getSkillEquipPartition,
  getSkillHpCost,
  getSkillLineageSynergyBadges,
  getSkillTacticalRole,
  getSkillTravelArchetype,
  getWardenStartSummonRoll,
  isSkillAllowedForClass,
  resolveClassShowcaseSkills,
} from '../data/classData';
import { CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import {
  ANCESTRAL_ECHO_CATALOG,
  ANCESTRAL_ECHO_RULES,
  AncestralEchoDefinition,
  ECHO_CHARGE_CRIT_OR_WEAKNESS,
  ECHO_CHARGE_STANDARD_ACTION,
  ECHO_FLAVOR_CATEGORY_LABELS,
  LINEAGE_PROFICIENCIES,
  LINEAGE_THEME_CLASSES,
  RESONANCE_LINE_GUIDES,
  getEchoLineageSynergyBadges,
  isAncestralFragmentUnlocked,
  sanitizeInheritedEchoIds,
  synthesizeEchoSurge,
} from '../data/lineageData';
import { SHOP_SKILLS } from '../data/shopSkillsData';
import { getHeroCraftedSkills } from '../data/spellCraftingData';
import {
  CustomSpellForgeWorkbench,
  type CustomSpellForgeInput,
} from './CustomSpellForgeWorkbench';
import {
  DRUID_FORM_DEFS,
  DRUID_FORM_ORDER,
  getAscensionDef,
  getAscensionsForArchetype,
  getEffectiveAscensionId,
  isEndgameAscensionUnlocked,
  isSkillForbiddenByAscension,
} from '../data/ascensionData';
import {
  MAX_SKILL_SOUL_RANK,
  getRankedSkillDefinition,
  getSkillRankUpgradeCost,
  getSkillSoulPotencyMetrics,
  getSkillSoulRank,
  isSkillRankableWithSouls,
} from '../data/soulSkillLeveling';
import {
  getActiveSpecialisationSkills,
  getEquippedSpecialisation,
  getSpecCostReductionFraction,
} from '../data/specialisationData';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  SUPPORT_RUNE_BY_ID,
  SUPPORT_RUNE_CATALOG,
  getSkillSupportResourceMultiplier,
  getSkillSupportState,
  getSupportSocketUnlockCost,
} from '../data/supportRuneData';
import { ClassAscensionId, HeroBuildState, SupportRuneId } from '../types/game';
import {
  ELEMENT_VISUALS,
  ElementIcon,
  SkillAttackTypeBadge,
  SkillTypeGlyph,
  getSkillClassification,
} from '../utils/elementVisuals';
import { resolveSkillTaxonomy } from '../data/combatTaxonomy';
import {
  ASCENSION_SHOWCASE_PRIMERS,
  CLASS_BASICS_PRIMERS,
  SHOWCASE_CATEGORY_META,
  SHOWCASE_CATEGORY_ORDER,
  analyzeShowcaseSlot,
  summarizeShowcaseCoverage,
} from '../data/classShowcaseData';
import { buildEchoCardData, buildSkillCardData } from '../utils/encyclopaediaCardBuilders';
import { computeWeaponRuleBonuses } from '../data/lootData';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelEncyclopaediaIcon,
  PixelLayersDeckIcon,
  PixelLockPadlockIcon,
  PixelShowcaseCategoryIcon,
  PixelSoulFlameIcon,
  PixelStoreStallIcon,
  PixelWandStaffIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface SkillLoadoutViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onChangeArchetype?: (archetype: ArchetypeId) => void;
  onToggleActiveSkill: (skillId: string) => void;
  onForgeCustomSpell?: (input: CustomSpellForgeInput) => void;
  onUpgradeSkillSoulRank?: (skillId: string) => void;
  onApplySkillLoadout?: (
    skillIds: string[],
    targetArchetype?: ArchetypeId,
    targetAscensionId?: ClassAscensionId | null
  ) => void;
  onToggleInheritedSkill: (skillId: string) => void;
  onSetEchoSlot?: (slotIndex: 0 | 1, echoId: string | 'swap') => void;
  onUnlockSkillSupportSocket?: (skillId: string) => void;
  onSocketSkillSupportRune?: (
    skillId: string,
    socketIndex: number,
    runeId: SupportRuneId | null
  ) => void;
  onInspectSkill?: (skillOrEchoId: string) => void;
  onInspectClass?: (classArchetype: ArchetypeId) => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type SkillsSubTab = 'skills' | 'showcase' | 'echo' | 'shop_lineage';
type SkillKindFilter = 'all' | 'spell' | 'skill' | 'summon' | 'combo' | 'utility';
type SkillStatusFilter = 'all' | 'equipped';
type SkillSortBy = 'recommended' | 'rank_desc' | 'cost_asc' | 'name_asc';
type FragmentSortBy = 'unlocked' | 'tier_asc' | 'name_asc';

const CLASS_FILTER_OPTIONS: Array<{ id: 'all' | ArchetypeId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'warrior', label: 'Warrior' },
  { id: 'mage', label: 'Omnimancer' },
  { id: 'rogue', label: 'Rogue' },
  { id: 'warden', label: 'Warden' },
  { id: 'shadowmancer', label: 'Shadowmancer' },
  { id: 'monk', label: 'Monk' },
  { id: 'sword_dancer', label: 'Sword-Dancer' },
  { id: 'exorcist', label: 'Exorcist' },
  ...(CRIMSON_MOON_DLC_ENABLED ? [{ id: 'blood_mage' as const, label: 'Blood Mage' }] : []),
  { id: 'skald', label: 'Skald' },
];

const CLASS_SECTION_ORDER: ArchetypeId[] = [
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

const ELEMENT_FILTER_OPTIONS: Array<{ id: ElementType; label: string }> = [
  { id: 'physical', label: 'Physical' },
  { id: 'fire', label: 'Fire' },
  { id: 'water', label: 'Water' },
  { id: 'storm', label: 'Storm' },
  { id: 'wind', label: 'Wind' },
  { id: 'earth', label: 'Earth' },
  { id: 'blood', label: 'Blood' },
  { id: 'curse', label: 'Hex' },
  { id: 'astral', label: 'Astral' },
];

const TACTICAL_ROLE_SHORT_LABELS: Record<ReturnType<typeof getSkillTacticalRole>, string> = {
  builder: 'Builder',
  primer: 'Primer',
  finisher: 'Finisher',
  control: 'Control',
  ward_sustain: 'Ward/Sustain',
  summon: 'Summon',
  stance_tempo: 'Stance/Tempo',
};

function formatSkillRoleAndCooldown(skill: SkillDefinition): string {
  return TACTICAL_ROLE_SHORT_LABELS[getSkillTacticalRole(skill)];
}

function matchesSkillKind(
  skill: SkillDefinition,
  kindFilter: SkillKindFilter,
  ascensionId?: ClassAscensionId | null
): boolean {
  if (kindFilter === 'all') return true;
  if (kindFilter === 'summon') return Boolean(skill.summon);
  if (kindFilter === 'combo') return Boolean(skill.comboBuilder || skill.comboFinisher);
  const tax = resolveSkillTaxonomy(skill, ascensionId);
  if (kindFilter === 'utility') return tax.isSupport;
  if (kindFilter === 'spell') return tax.category === 'magic_spell';
  if (kindFilter === 'skill') return tax.category === 'physical_skill';
  return true;
}

function matchesSkillSearch(
  skill: SkillDefinition,
  query: string,
  ascensionId?: ClassAscensionId | null
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const tax = resolveSkillTaxonomy(skill, ascensionId);
  const hay = [
    skill.name,
    skill.description,
    skill.element,
    skill.element === 'curse' ? 'hex shadow' : '',
    skill.element === 'astral' ? 'spectral astral' : '',
    skill.secondaryElement ?? '',
    skill.appliesStatus ?? '',
    tax.categoryLabel,
    tax.supportGroupLabel,
    tax.subtype,
    tax.scalingShortTag,
    tax.scalingLabel,
    tax.linkedStatusDisplay ?? '',
    skill.summon?.name ?? '',
    skill.combatStyle?.styleName ?? '',
    skill.archetype === 'blood_mage' ? 'blood mage' : skill.archetype === 'mage' ? 'omnimancer mage' : skill.archetype,
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

export function SkillLoadoutView({
  hero,
  forgeEndgame,
  onChangeArchetype,
  onToggleActiveSkill,
  onForgeCustomSpell,
  onUpgradeSkillSoulRank,
  onApplySkillLoadout,
  onToggleInheritedSkill,
  onSetEchoSlot,
  onUnlockSkillSupportSocket,
  onSocketSkillSupportRune,
  onInspectSkill,
  onInspectClass,
  onOpenEncyclopaedia,
}: SkillLoadoutViewProps) {
  const [subTab, setSubTab] = useState<SkillsSubTab>('skills');
  const [inspectedCard, setInspectedCard] = useState<{
    card: EncyclopaediaCardData;
    primaryActionLabel?: string;
    onPrimaryAction?: () => void;
    returnLabel?: string;
    onReturn?: () => void;
  } | null>(null);
  const [editingSocketTarget, setEditingSocketTarget] = useState<{
    skillId: string;
    socketIndex: number;
  } | null>(null);
  const [showcaseArch, setShowcaseArch] = useState<ArchetypeId>(hero.archetype);
  const [showcaseAscensionId, setShowcaseAscensionId] = useState<ClassAscensionId | null>(() =>
    getEffectiveAscensionId(hero)
  );
  const [pendingShowcaseApply, setPendingShowcaseApply] = useState<{
    archetype: ArchetypeId;
    ascensionId?: ClassAscensionId | null;
    ascensionName?: string;
    loadoutName: string;
    incomingIds: string[];
    existingIds: string[];
    isClassSwitch: boolean;
  } | null>(null);
  const [skillClassFilter, setSkillClassFilter] = useState<'all' | ArchetypeId>('all');
  const [skillSearch, setSkillSearch] = useState('');
  const [skillKindFilter, setSkillKindFilter] = useState<SkillKindFilter>('all');
  const [skillElementFilter, setSkillElementFilter] = useState<'all' | ElementType>('all');
  const [skillStatusFilter, setSkillStatusFilter] = useState<SkillStatusFilter>('all');
  const [skillSortBy, setSkillSortBy] = useState<SkillSortBy>('recommended');

  const [fragmentClassFilter, setFragmentClassFilter] = useState<'all' | ArchetypeId>('all');
  const [fragmentSortBy, setFragmentSortBy] = useState<FragmentSortBy>('unlocked');
  const [activeForgeSlot, setActiveForgeSlot] = useState<0 | 1>(0);
  const [showResonanceGuides, setShowResonanceGuides] = useState(false);

  const [shopSkillSearch, setShopSkillSearch] = useState('');
  const [shopSkillKindFilter, setShopSkillKindFilter] = useState<SkillKindFilter>('all');
  const [shopSkillElementFilter, setShopSkillElementFilter] = useState<'all' | ElementType>('all');
  const [shopSkillClassFilter, setShopSkillClassFilter] = useState<'all' | 'universal' | ArchetypeId>('all');
  const [shopSkillSortBy, setShopSkillSortBy] = useState<SkillSortBy>('recommended');

  const unlockedSubClassesList = hero.unlockedSubClasses ?? [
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
  ];
  const unlockedSet = new Set(unlockedSubClassesList);
  const unlockedSpecSet = new Set(hero.unlockedSpecialisationIds ?? []);
  const purchasedSkillSet = new Set(hero.purchasedSkillIds ?? []);
  const maxTier = Math.max(hero.tier, getMaxUnlockedTier(unlockedSubClassesList));
  const activeSlotCap = getActiveSkillSlotCap(maxTier);
  const hasCostReduction = getSpecCostReductionFraction(hero);
  const equippedSpec = getEquippedSpecialisation(hero);
  const activeSpecSkills = useMemo(
    () => getActiveSpecialisationSkills(hero),
    [hero]
  );
  const effectiveAscId = getEffectiveAscensionId(hero);
  const weaponSpellCostPct = useMemo(
    () => computeWeaponRuleBonuses(hero).spellCostModifierPct,
    [hero]
  );
  const resourceUnitLabel = getActiveResourceUnitLabel(hero.archetype, effectiveAscId);
  const activeLineage = LINEAGE_PROFICIENCIES[hero.archetype];
  const lineageTheme = LINEAGE_THEME_CLASSES[hero.archetype];
  const wardenRoll = getWardenStartSummonRoll(hero.tier);
  const maxActiveSummons = getMaxActiveSummons(hero.archetype, hero.tier, effectiveAscId);

  const allHeroCraftedSkills = useMemo(() => getHeroCraftedSkills(hero), [hero]);

  const skillLookup = useMemo(() => {
    const map = new Map<string, SkillDefinition>();
    for (const s of SKILL_CATALOG) map.set(s.id, s);
    for (const s of SHOP_SKILLS) map.set(s.id, s);
    for (const s of allHeroCraftedSkills) map.set(s.id, s);
    for (const s of activeSpecSkills) map.set(s.id, s);
    return map;
  }, [activeSpecSkills, allHeroCraftedSkills]);

  const equippedBarSkills = useMemo(() => {
    return (hero.equippedActiveSkillIds ?? [])
      .map((id) => skillLookup.get(id))
      .filter((s): s is SkillDefinition => Boolean(s));
  }, [hero.equippedActiveSkillIds, skillLookup]);

  const equippedClassSkills = useMemo(
    () =>
      equippedBarSkills.filter(
        (s) =>
          getSkillEquipPartition(
            s,
            hero.archetype,
            unlockedSubClassesList,
            hero.level,
            equippedSpec?.id ?? null
          ) === 'class'
      ),
    [equippedBarSkills, hero.archetype, unlockedSubClassesList, hero.level, equippedSpec?.id]
  );

  const equippedFlexEchoSkill = useMemo(
    () =>
      equippedBarSkills.find(
        (s) =>
          getSkillEquipPartition(
            s,
            hero.archetype,
            unlockedSubClassesList,
            hero.level,
            equippedSpec?.id ?? null
          ) === 'flex_echo'
      ) ?? null,
    [equippedBarSkills, hero.archetype, unlockedSubClassesList, hero.level, equippedSpec?.id]
  );

  const equippedIdSet = useMemo(
    () => new Set(hero.equippedActiveSkillIds ?? []),
    [hero.equippedActiveSkillIds]
  );

  const equippedSummonCount = useMemo(
    () => equippedBarSkills.filter((s) => Boolean(s.summon)).length,
    [equippedBarSkills]
  );

  const hasActiveSkillFilters =
    skillClassFilter !== 'all' ||
    skillSearch.trim() !== '' ||
    skillKindFilter !== 'all' ||
    skillElementFilter !== 'all' ||
    skillStatusFilter !== 'all' ||
    skillSortBy !== 'recommended';

  const resetSkillFilters = () => {
    setSkillClassFilter('all');
    setSkillSearch('');
    setSkillKindFilter('all');
    setSkillElementFilter('all');
    setSkillStatusFilter('all');
    setSkillSortBy('recommended');
  };

  const compareSkillsByOption = (a: SkillDefinition, b: SkillDefinition, mode: SkillSortBy): number => {
    if (mode === 'rank_desc') {
      const aRank = getSkillSoulRank(hero.skillRanks, a.id);
      const bRank = getSkillSoulRank(hero.skillRanks, b.id);
      if (aRank !== bRank) return bRank - aRank;
      return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
    }
    if (mode === 'cost_asc') {
      const aCost = getAdaptedSkillCost(a, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
        heroTier: hero.tier,
        skillRank: getSkillSoulRank(hero.skillRanks, a.id),
      });
      const bCost = getAdaptedSkillCost(b, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
        heroTier: hero.tier,
        skillRank: getSkillSoulRank(hero.skillRanks, b.id),
      });
      return aCost - bCost || a.tierUnlock - b.tierUnlock;
    }
    if (mode === 'name_asc') return a.name.localeCompare(b.name);
    const aEq = equippedIdSet.has(a.id) ? 0 : 1;
    const bEq = equippedIdSet.has(b.id) ? 0 : 1;
    if (aEq !== bEq) return aEq - bEq;
    const aRank = getSkillSoulRank(hero.skillRanks, a.id);
    const bRank = getSkillSoulRank(hero.skillRanks, b.id);
    if (aRank !== bRank) return bRank - aRank;
    return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
  };

  const filteredClassSkills = useMemo(() => {
    const list = SKILL_CATALOG.filter((s) => {
      if (skillClassFilter !== 'all' && s.archetype !== skillClassFilter) return false;
      if (!matchesSkillKind(s, skillKindFilter, effectiveAscId)) return false;
      if (
        skillElementFilter !== 'all' &&
        s.element !== skillElementFilter &&
        s.secondaryElement !== skillElementFilter
      ) {
        return false;
      }
      if (!matchesSkillSearch(s, skillSearch, effectiveAscId)) return false;
      if (skillStatusFilter === 'equipped' && !equippedIdSet.has(s.id)) return false;
      return true;
    });
    return [...list].sort((a, b) => compareSkillsByOption(a, b, skillSortBy));
  }, [
    skillClassFilter,
    skillKindFilter,
    skillElementFilter,
    skillSearch,
    skillStatusFilter,
    skillSortBy,
    hero.archetype,
    hero.skillRanks,
    effectiveAscId,
    hasCostReduction,
    equippedIdSet,
  ]);

  const craftedSpellSet = new Set(hero.craftedSpellIds ?? []);
  const ownedCraftedSkills = allHeroCraftedSkills.filter(
    (s) => craftedSpellSet.has(s.id) || Boolean(s.craftedComponents)
  );
  const ownedShopIds = new Set(hero.purchasedSkillIds ?? []);
  const ownedShopSkills = SHOP_SKILLS.filter((s) => ownedShopIds.has(s.id));
  const filteredOwnedShopSkills = useMemo(() => {
    const list = ownedShopSkills.filter((s) => {
      if (shopSkillClassFilter === 'universal') {
        if (s.archetype !== 'universal') return false;
      } else if (shopSkillClassFilter !== 'all') {
        if (!isSkillAllowedForClass(s, shopSkillClassFilter)) return false;
      }
      if (!matchesSkillKind(s, shopSkillKindFilter, effectiveAscId)) return false;
      if (
        shopSkillElementFilter !== 'all' &&
        s.element !== shopSkillElementFilter &&
        s.secondaryElement !== shopSkillElementFilter
      ) {
        return false;
      }
      if (!matchesSkillSearch(s, shopSkillSearch, effectiveAscId)) return false;
      return true;
    });
    return [...list].sort((a, b) => compareSkillsByOption(a, b, shopSkillSortBy));
  }, [
    ownedShopSkills,
    shopSkillClassFilter,
    shopSkillKindFilter,
    shopSkillElementFilter,
    shopSkillSearch,
    shopSkillSortBy,
    hero.archetype,
    effectiveAscId,
    hasCostReduction,
    equippedIdSet,
  ]);

  const equippedEchoIds = useMemo(
    () => sanitizeInheritedEchoIds(hero.inheritedSkillIds, unlockedSubClassesList),
    [hero.inheritedSkillIds, unlockedSubClassesList]
  );
  const equippedEchoDefs = useMemo(
    () =>
      equippedEchoIds
        .map((id) => ANCESTRAL_ECHO_CATALOG.find((e) => e.id === id))
        .filter((e): e is AncestralEchoDefinition => Boolean(e)),
    [equippedEchoIds]
  );
  const slotA = equippedEchoDefs[0] ?? null;
  const slotB = equippedEchoDefs[1] ?? null;
  const unlockedFragmentsCount = useMemo(
    () =>
      ANCESTRAL_ECHO_CATALOG.filter((e) =>
        isAncestralFragmentUnlocked(e, unlockedSubClassesList)
      ).length,
    [unlockedSubClassesList]
  );
  const comboCount =
    unlockedFragmentsCount >= 2
      ? (unlockedFragmentsCount * (unlockedFragmentsCount - 1)) / 2
      : 0;
  const filteredFragments = useMemo(() => {
    const list =
      fragmentClassFilter === 'all'
        ? ANCESTRAL_ECHO_CATALOG
        : ANCESTRAL_ECHO_CATALOG.filter((e) => e.sourceArchetype === fragmentClassFilter);
    return [...list].sort((a, b) => {
      if (fragmentSortBy === 'tier_asc') return a.tierUnlock - b.tierUnlock || a.name.localeCompare(b.name);
      if (fragmentSortBy === 'name_asc') return a.name.localeCompare(b.name);
      const aUnl = isAncestralFragmentUnlocked(a, unlockedSubClassesList) ? 0 : 1;
      const bUnl = isAncestralFragmentUnlocked(b, unlockedSubClassesList) ? 0 : 1;
      if (aUnl !== bUnl) return aUnl - bUnl;
      return a.tierUnlock - b.tierUnlock;
    });
  }, [fragmentClassFilter, fragmentSortBy, unlockedSubClassesList]);
  const echoSurgePreview = useMemo(
    () => synthesizeEchoSurge(equippedEchoDefs, hero.archetype),
    [equippedEchoDefs, hero.archetype]
  );

  const getOriginLabel = (skill: SkillDefinition) => {
    if (skill.source === 'specialisation') return 'Sub-Class';
    if (skill.source === 'crafted') return 'Crafted';
    if (skill.archetype === 'universal') return 'Shop';
    if (skill.archetype === 'blood_mage') return 'Blood Mage';
    if (skill.archetype === 'sword_dancer') return 'Sword-Dancer';
    return ARCHETYPE_TREES[skill.archetype].title.split(' ')[0];
  };

  const openSkillCardModal = (
    skill: SkillDefinition,
    ascensionIdOverride?: ClassAscensionId | null
  ) => {
    const isEquipped = equippedIdSet.has(skill.id);
    const ascBlock = isSkillForbiddenByAscension(skill, effectiveAscId, hero.archetype);
    const isUnlocked =
      skill.source === 'shop'
        ? purchasedSkillSet.has(skill.id)
        : skill.source === 'crafted'
          ? craftedSpellSet.has(skill.id)
          : skill.source === 'specialisation'
            ? equippedSpec?.id === skill.milestoneId
            : true;
    const atCap = !isEquipped && (hero.equippedActiveSkillIds ?? []).length >= activeSlotCap;
    const canToggle =
      isUnlocked &&
      !ascBlock.forbidden &&
      (isEquipped || !atCap);

    setInspectedCard({
      card: buildSkillCardData(
        skill,
        hero,
        purchasedSkillSet,
        unlockedSet,
        unlockedSpecSet,
        equippedIdSet,
        ascensionIdOverride
      ),
      primaryActionLabel: canToggle
        ? isEquipped
          ? 'Unequip Skill'
          : 'Equip to Combat Bar'
        : undefined,
      onPrimaryAction: canToggle
        ? () => {
            onToggleActiveSkill(skill.id);
            setInspectedCard(null);
          }
        : undefined,
      returnLabel: onInspectSkill ? 'Encyclopaedia' : undefined,
      onReturn: onInspectSkill
        ? () => {
            setInspectedCard(null);
            onInspectSkill(skill.id);
          }
        : undefined,
    });
  };

  const openEchoCardModal = (echo: AncestralEchoDefinition) => {
    const isUnlocked = isAncestralFragmentUnlocked(echo, unlockedSubClassesList);
    const equippedSet = new Set(equippedEchoIds);
    const inSlotA = slotA?.id === echo.id;
    const inSlotB = slotB?.id === echo.id;
    const targetSlotLabel = activeForgeSlot === 0 ? 'Slot A' : 'Slot B';
    const canAssign = isUnlocked && !((activeForgeSlot === 0 && inSlotA) || (activeForgeSlot === 1 && inSlotB));

    setInspectedCard({
      card: buildEchoCardData(echo, hero, equippedSet),
      primaryActionLabel: canAssign ? `Assign to ${targetSlotLabel}` : undefined,
      onPrimaryAction: canAssign
        ? () => {
            if (onSetEchoSlot) {
              onSetEchoSlot(activeForgeSlot, echo.id);
            } else {
              onToggleInheritedSkill(echo.id);
            }
            setInspectedCard(null);
          }
        : undefined,
      returnLabel: onInspectSkill ? 'Encyclopaedia' : undefined,
      onReturn: onInspectSkill
        ? () => {
            setInspectedCard(null);
            onInspectSkill(echo.id);
          }
        : undefined,
    });
  };

  return (
    <div className="space-y-4">
      {/* Focused Sub-Menu Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('skills')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'skills'
                ? 'bg-[#38BDF8] border-[#38BDF8] text-[#091017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelLayersDeckIcon className="w-3.5 h-3.5 shrink-0" />
            <span>
              Combat Bar ({equippedBarSkills.length}/{activeSlotCap})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('showcase')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'showcase'
                ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelWandStaffIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Showcase Presets</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('echo')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'echo'
                ? 'bg-[#C084FC] border-[#C084FC] text-[#0D1017]'
                : 'bg-[#141822] border-[#C084FC]/30 text-[#E9D5FF] hover:bg-[#1E2534]'
            }`}
          >
            <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Echo Forge (A + B)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('shop_lineage')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'shop_lineage'
                ? 'bg-[#2FB573] border-[#2FB573] text-[#09120D]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelStoreStallIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Shop &amp; Crafted ({ownedShopSkills.length + ownedCraftedSkills.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-mono ${lineageTheme.text}`}>
            {activeLineage.title} · {resourceUnitLabel}
          </span>
          {onInspectClass && (
            <button
              type="button"
              onClick={() => onInspectClass(hero.archetype)}
              title={`View ${ARCHETYPE_TREES[hero.archetype].title} in Encyclopaedia`}
              aria-label={`View ${ARCHETYPE_TREES[hero.archetype].title} in Encyclopaedia`}
              className="w-7 h-7 rounded-md bg-[#0D1017] hover:bg-[#1D2638] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: COMBAT BAR & CLASS SKILLS */}
      {subTab === 'skills' && (
        <div className="space-y-4">
          {/* Equipped Combat Bar Summary Strip (Class Skills + 1 Ancestral Echo Flex Slot) */}
          <div className="bg-[#141822] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex items-center gap-1.5">
                <span className="uppercase tracking-wider text-[#38BDF8] font-bold">
                  Active Combat Bar ({equippedBarSkills.length}/{activeSlotCap}) · Class {equippedClassSkills.length} · Echo {equippedFlexEchoSkill ? '1/1' : '0/1'}
                </span>
                {onOpenEncyclopaedia && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEncyclopaedia({
                        tab: 'guide',
                        chapterId: 'classes_ascensions',
                        articleId: 'soul_skill_leveling',
                      })
                    }
                    title="Open Soul Skill Leveling & Combat Bar Guide"
                    aria-label="Open Soul Skill Leveling & Combat Bar Guide"
                    className="w-6 h-6 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[#8892A0] hidden sm:inline">
                All class &amp; owned shop skills usable across classes
              </span>
            </div>

            {(() => {
              const renderEquippedSlotCard = (skill: SkillDefinition, isFlexEchoSlot: boolean) => {
                const skillInfo = getSkillClassification(skill, effectiveAscId);
                const hpCost = getSkillHpCost(skill, hero.archetype, hero.maxHp, hasCostReduction, effectiveAscId);
                const baseAdaptedCost = getAdaptedSkillCost(skill, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
                  heroTier: hero.tier,
                  skillRank: getSkillSoulRank(hero.skillRanks, skill.id),
                });
                const supportCostMult = getSkillSupportResourceMultiplier(hero, skill.id);
                const adaptedCost = Math.round(baseAdaptedCost * supportCostMult);
                const costLabel = hpCost > 0 ? `${hpCost} HP` : `${adaptedCost} ${resourceUnitLabel}`;
                const lineageBadges = getSkillLineageSynergyBadges(skill, hero.archetype);
                const isCrossClass =
                  skill.source === 'specialisation' ||
                  (skill.archetype !== 'universal' && skill.archetype !== hero.archetype);
                const supportState = getSkillSupportState(hero, skill.id);
                const unlockSocketCost = getSupportSocketUnlockCost(supportState.unlockedSockets);

                return (
                  <div
                    key={skill.id}
                    className={`flex flex-col rounded-lg bg-[#0D1017] overflow-hidden border ${
                      isFlexEchoSlot ? 'border-[#C084FC]/55' : 'border-[#38BDF8]/40'
                    }`}
                  >
                    <div className="flex items-stretch">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => openSkillCardModal(skill)}
                        onKeyDown={(e) => {
                          if (e.repeat) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSkillCardModal(skill);
                          }
                        }}
                        title={`Inspect ${skill.name}`}
                        className="flex-1 min-w-0 min-h-[44px] px-2.5 py-2 flex items-center gap-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                      >
                        <SkillTypeGlyph skill={skill} size="sm" ascensionId={effectiveAscId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#F3F4F6] truncate flex items-center gap-1.5">
                            <span className="truncate">{skill.name}</span>
                            <SkillAttackTypeBadge
                              skill={skill}
                              displayMode="tag"
                              className="px-1 py-0.5 text-[9px] font-mono font-semibold leading-none"
                              symbolClassName="w-3 h-2.5"
                            />
                            {isSkillRankableWithSouls(skill) && (
                              <span className="px-1 py-0.5 rounded bg-purple-950/70 border border-purple-400/45 text-[9px] font-mono font-bold text-[#E9D5FF] shrink-0 tabular-nums">
                                R{getSkillSoulRank(hero.skillRanks, skill.id)}
                              </span>
                            )}
                            {isFlexEchoSlot && (
                              <span className="text-[9px] font-mono uppercase text-[#E9D5FF] shrink-0">
                                · Echo Flex
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-[#8892A0] truncate mt-0.5 tabular-nums">
                            <span className={hpCost > 0 ? 'text-red-300 font-semibold' : ''}>
                              {costLabel}
                            </span>
                            <span> · </span>
                            <span className="text-[#CBD5E1]">{formatSkillRoleAndCooldown(skill)}</span>
                            <span> · </span>
                            <span className={skillInfo.roleTextClass}>{skillInfo.subtype}</span>
                            <span> · </span>
                            <span className="text-[#CBD5E1]">{skillInfo.scalingShortTag}</span>
                            {isCrossClass && (
                              <span className="text-[#D4A24C]"> · {getOriginLabel(skill)}</span>
                            )}
                            {lineageBadges.length > 0 && (
                              <span className={lineageTheme.text}> · ★</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleActiveSkill(skill.id)}
                        aria-label={`Unequip ${skill.name}`}
                        title={`Unequip ${skill.name}`}
                        className="w-9 min-h-[44px] border-l border-white/10 bg-[#101520] hover:bg-red-950/50 text-[#9AA4B2] hover:text-red-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Linked Support Rune Sockets (1..3) */}
                    <div className="px-2.5 py-1.5 border-t border-white/10 bg-[#0A0D14] flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span className="text-[#9AA4B2] mr-0.5">Links:</span>
                      {Array.from({ length: 3 }, (_, idx) => {
                        const unlocked = idx < supportState.unlockedSockets;
                        const runeId = supportState.runes[idx];
                        const runeDef = runeId ? SUPPORT_RUNE_BY_ID[runeId] : null;
                        const isEditing =
                          editingSocketTarget?.skillId === skill.id &&
                          editingSocketTarget?.socketIndex === idx;
                        if (!unlocked) {
                          if (idx === supportState.unlockedSockets && unlockSocketCost && onUnlockSkillSupportSocket) {
                            const shards = forgeEndgame?.stygianShards ?? 0;
                            const reaped = forgeEndgame?.reapedSouls ?? 0;
                            const canAfford =
                              shards >= unlockSocketCost.stygianShards ||
                              reaped >= unlockSocketCost.reapedSouls;
                            return (
                              <button
                                key={`sock-${idx}`}
                                type="button"
                                disabled={!canAfford}
                                onClick={() => onUnlockSkillSupportSocket(skill.id)}
                                title={`Unlock Socket #${idx + 1}: ${unlockSocketCost.stygianShards} Stygian Shards (or ${unlockSocketCost.reapedSouls} Reaped Souls)`}
                                className="px-1.5 py-0.5 rounded border border-dashed border-fuchsia-400/45 bg-fuchsia-950/25 hover:bg-fuchsia-950/50 disabled:opacity-45 text-fuchsia-200 cursor-pointer disabled:cursor-not-allowed"
                              >
                                +Slot ({unlockSocketCost.stygianShards}S)
                              </button>
                            );
                          }
                          return (
                            <span
                              key={`sock-${idx}`}
                              className="px-1.5 py-0.5 rounded border border-white/10 text-[#64748B]"
                            >
                              🔒
                            </span>
                          );
                        }
                        return (
                          <button
                            key={`sock-${idx}`}
                            type="button"
                            onClick={() =>
                              setEditingSocketTarget(
                                isEditing ? null : { skillId: skill.id, socketIndex: idx }
                              )
                            }
                            title={
                              runeDef
                                ? `${runeDef.name}: ${runeDef.summary}`
                                : `Socket #${idx + 1} (Click to link a Support Rune)`
                            }
                            style={
                              runeDef
                                ? {
                                    borderColor: `${runeDef.accentHex}88`,
                                    color: runeDef.accentHex,
                                  }
                                : undefined
                            }
                            className={`px-1.5 py-0.5 rounded border cursor-pointer transition-colors ${
                              isEditing
                                ? 'bg-sky-900/60 border-sky-300 text-white'
                                : runeDef
                                  ? 'bg-[#131926] hover:bg-[#1B2436]'
                                  : 'bg-[#121620] hover:bg-[#1B2230] border-white/20 text-[#9AA4B2]'
                            }`}
                          >
                            {runeDef ? runeDef.shortTag : `+Support ${idx + 1}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              return (
                <div className="space-y-3">
                  {/* Class Skills Grid */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                      Class Skills ({equippedClassSkills.length})
                    </div>
                    {equippedClassSkills.length === 0 ? (
                      <p className="text-xs text-[#8892A0] italic py-1">
                        No class techniques equipped. Tap any unlocked {ARCHETYPE_TREES[hero.archetype].title} skill below to equip it.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {equippedClassSkills.map((skill) => renderEquippedSlotCard(skill, false))}
                      </div>
                    )}
                  </div>

                  {/* Cross-class flex notice removed — all unlocked skills are equippable directly */}
                </div>
              );
            })()}

            {/* Inline Support Rune Socket Picker */}
            {editingSocketTarget && (() => {
              const targetSkill = skillLookup.get(editingSocketTarget.skillId);
              const sockState = getSkillSupportState(hero, editingSocketTarget.skillId);
              const currentRuneId = sockState.runes[editingSocketTarget.socketIndex] ?? null;
              const ownedRunes = hero.ownedSupportRunes ?? [];
              return (
                <div className="rounded-xl bg-[#0D111A] border border-sky-400/45 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-mono">
                      <span className="text-sky-300 font-bold">
                        Link Support Rune · {targetSkill?.name ?? editingSocketTarget.skillId} (Socket #
                        {editingSocketTarget.socketIndex + 1})
                      </span>
                      <span className="text-[#9AA4B2] ml-2">
                        ({ownedRunes.length}/6 Collected from Raids, Gauntlet &amp; Stygian Rifts)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {currentRuneId && (
                        <button
                          type="button"
                          onClick={() => {
                            onSocketSkillSupportRune?.(
                              editingSocketTarget.skillId,
                              editingSocketTarget.socketIndex,
                              null
                            );
                            setEditingSocketTarget(null);
                          }}
                          className="px-2 py-1 rounded bg-rose-950/60 border border-rose-400/45 text-[11px] font-mono text-rose-200 cursor-pointer"
                        >
                          Unlink
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingSocketTarget(null)}
                        className="px-2 py-1 rounded bg-white/10 text-[11px] font-mono text-slate-200 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {SUPPORT_RUNE_CATALOG.map((rune) => {
                      const isOwned = ownedRunes.includes(rune.id);
                      const isSelected = currentRuneId === rune.id;
                      return (
                        <button
                          key={rune.id}
                          type="button"
                          disabled={!isOwned}
                          onClick={() => {
                            onSocketSkillSupportRune?.(
                              editingSocketTarget.skillId,
                              editingSocketTarget.socketIndex,
                              rune.id
                            );
                            setEditingSocketTarget(null);
                          }}
                          className={`text-left rounded-lg p-2.5 border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            isSelected
                              ? 'bg-sky-950/50 border-sky-400'
                              : isOwned
                                ? 'bg-[#141A26] hover:bg-[#1C2536] border-white/15'
                                : 'bg-[#0B0E15] border-white/8 opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold" style={{ color: rune.accentHex }}>
                              {rune.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#9AA4B2]">
                              {isSelected ? 'Linked ✓' : isOwned ? rune.rarityLabel : 'Locked'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#CBD5E1] mt-1 leading-snug">
                            {rune.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Showcase Presets moved to dedicated sub-tab below */}

          {/* Active Sub-Class Specialisation Dedicated Skills (Strictly While Equipped) */}
          {equippedSpec && activeSpecSkills.length > 0 && (
            <div className="bg-[#141822] border border-[#D4A24C]/40 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg bg-[#0B0E14] border flex items-center justify-center shrink-0"
                    style={{ borderColor: `${equippedSpec.accentHex}66` }}
                  >
                    <PixelSprite sprite={equippedSpec.sprite} size={24} />
                  </div>
                  <div className="min-w-0">
                    <span
                      className="text-[11px] font-mono uppercase tracking-wider font-bold block leading-snug break-words"
                      style={{ color: equippedSpec.accentHex }}
                    >
                      Equipped Sub-Class: {equippedSpec.name} ({activeSpecSkills.length} Dedicated Skills)
                    </span>
                    <span className="text-[10px] font-mono text-[#8892A0] block leading-snug break-words mt-0.5">
                      Active strictly while {equippedSpec.name} is equipped · Swapping sub-classes replaces these skills
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {activeSpecSkills.map((skill) => {
                  const isEquipped = (hero.equippedActiveSkillIds ?? []).includes(skill.id);
                  const ascBlock = isSkillForbiddenByAscension(skill, effectiveAscId, hero.archetype);
                  const atCap =
                    !isEquipped && (hero.equippedActiveSkillIds ?? []).length >= activeSlotCap;
                  const elVis = ELEMENT_VISUALS[skill.element];
                  const skillInfo = getSkillClassification(skill, effectiveAscId);
                  const hpCost = getSkillHpCost(skill, hero.archetype, hero.maxHp, hasCostReduction, effectiveAscId);
                  const adaptedCost = getAdaptedSkillCost(skill, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
                    heroTier: hero.tier,
                    skillRank: getSkillSoulRank(hero.skillRanks, skill.id),
                  });
                  const costLabel = hpCost > 0 ? `${hpCost} HP` : `${adaptedCost} ${resourceUnitLabel}`;

                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border flex items-stretch overflow-hidden transition-colors ${
                        ascBlock.forbidden
                          ? 'bg-[#141822]/45 border-rose-500/25 text-[#94A3B8]'
                          : isEquipped
                          ? 'bg-[#D4A24C]/15 border-[#D4A24C]/65 text-[#F3F4F6]'
                          : 'bg-[#0D1017] border-white/10 text-[#C8D0DC]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={atCap || ascBlock.forbidden}
                        title={ascBlock.forbidden ? ascBlock.reason : undefined}
                        onClick={() => onToggleActiveSkill(skill.id)}
                        className={`flex-1 min-w-0 min-h-[54px] p-2.5 text-left flex flex-col justify-center gap-1.5 transition-colors ${
                          atCap || ascBlock.forbidden ? 'opacity-55 cursor-not-allowed' : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold flex items-start gap-2 min-w-0">
                            <SkillTypeGlyph skill={skill} size="sm" ascensionId={effectiveAscId} />
                            <span className="leading-snug break-words flex flex-wrap items-center gap-1.5">
                              <span>{skill.name}</span>
                              <SkillAttackTypeBadge
                                skill={skill}
                                displayMode="label"
                                className="px-1 py-0.5 text-[9px] font-mono font-semibold leading-none"
                                symbolClassName="w-3.5 h-2.5"
                              />
                            </span>
                          </span>
                          <span
                            className={`text-[10px] font-mono inline-flex items-center gap-1 shrink-0 ${
                              ascBlock.forbidden
                                ? 'text-rose-300 font-semibold'
                                : isEquipped
                                ? 'text-[#F6E2B3] font-semibold'
                                : 'text-[#9AA4B2]'
                            }`}
                          >
                            {ascBlock.forbidden ? (
                              <PixelLockPadlockIcon className="w-3 h-3" />
                            ) : isEquipped ? (
                              <Check className="w-3 h-3 text-[#D4A24C]" />
                            ) : null}
                            {ascBlock.forbidden
                              ? 'Path Sealed'
                              : isEquipped
                              ? 'Equipped'
                              : atCap
                              ? 'Bar Full'
                              : 'Equip'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-mono text-[#8892A0] leading-snug sm:pl-9">
                          <span className={skillInfo.roleTextClass}>{skillInfo.supportGroupLabel}</span>
                          <span>·</span>
                          <span className="text-[#CBD5E1]">{formatSkillRoleAndCooldown(skill)}</span>
                          <span>·</span>
                          <span className={elVis.textClass}>{skillInfo.subtype}</span>
                          <span>·</span>
                          <span className="text-[#CBD5E1]">Scales: {skillInfo.scalingShortTag}</span>
                          {skillInfo.linkedStatusDisplay && (
                            <>
                              <span>·</span>
                              <span className="text-[#F6E2B3]">{skillInfo.linkedStatusDisplay}</span>
                            </>
                          )}
                          <span>·</span>
                          <span className={hpCost > 0 ? 'text-red-300 font-semibold' : ''}>
                            {costLabel}
                          </span>
                        </div>
                      </button>

                      {onInspectSkill && (
                        <button
                          type="button"
                          onClick={() => onInspectSkill(skill.id)}
                          aria-label={`View ${skill.name} details in Encyclopaedia`}
                          title="View skill details in Encyclopaedia"
                          className="w-10 min-h-[54px] border-l border-white/10 bg-[#10141E] hover:bg-[#1D2638] text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <PixelEncyclopaediaIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Dropdown Filter & Sort Toolbar */}
          <div className="bg-[#141822] border border-white/10 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Search spells, skills, summons, elements..."
                  aria-label="Search spells and skills"
                  className="w-full min-h-[36px] pl-8 pr-8 py-1.5 rounded-lg bg-[#0D1017] border border-white/10 focus:border-[#38BDF8] focus:outline-none text-xs text-[#F3F4F6] placeholder-[#6B7280]"
                />
                {skillSearch && (
                  <button
                    type="button"
                    onClick={() => setSkillSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8892A0] hover:text-white p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <span className="text-[11px] font-mono text-[#9AA4B2] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 shrink-0 whitespace-nowrap">
                All Classes · Cross-Class Skills Unlocked
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={skillClassFilter}
                  onChange={(e) => setSkillClassFilter(e.target.value as 'all' | ArchetypeId)}
                  aria-label="Filter skills by Lineage"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none"
                >
                  {CLASS_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.id === 'all' ? 'Lineage: All' : opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={skillStatusFilter}
                  onChange={(e) => setSkillStatusFilter(e.target.value as SkillStatusFilter)}
                  aria-label="Filter skills by bar status"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="all">Bar: All</option>
                  <option value="equipped">Equipped Only</option>
                </select>

                <select
                  value={skillKindFilter}
                  onChange={(e) => setSkillKindFilter(e.target.value as SkillKindFilter)}
                  aria-label="Filter skills by type"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="all">Type: All</option>
                  <option value="spell">Magic Spells</option>
                  <option value="skill">Physical Skills</option>
                  <option value="utility">Support (Evade · Heal · Ward · Cleanse · Shielded · Guard)</option>
                  <option value="summon">Summons</option>
                  <option value="combo">Combos</option>
                </select>

                <select
                  value={skillElementFilter}
                  onChange={(e) => setSkillElementFilter(e.target.value as 'all' | ElementType)}
                  aria-label="Filter skills by element"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="all">Element: All</option>
                  {ELEMENT_FILTER_OPTIONS.map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.label}
                    </option>
                  ))}
                </select>

                <select
                  value={skillSortBy}
                  onChange={(e) => setSkillSortBy(e.target.value as SkillSortBy)}
                  aria-label="Sort skills"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#F6E2B3] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="recommended">Sort By: Equipped &amp; Soul Rank</option>
                  <option value="rank_desc">Sort By: Soul Rank (High → Low)</option>
                  <option value="cost_asc">Sort By: Cost (Low → High)</option>
                  <option value="name_asc">Sort By: Name (A–Z)</option>
                </select>

                {hasActiveSkillFilters && (
                  <button
                    type="button"
                    onClick={resetSkillFilters}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs font-medium text-[#F6E2B3] flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <span className="text-[11px] font-mono text-[#8892A0] whitespace-nowrap shrink-0 tabular-nums">
                {filteredClassSkills.length} matching
              </span>
            </div>
          </div>

          {/* Class Sections or Grouped Techniques */}
          {(() => {
            const playerSouls = hero.souls ?? 0;
            const renderSkillCard = (skill: SkillDefinition, showOriginInCard: boolean) => {
              const isUnlocked = true;
              const isEquipped = equippedIdSet.has(skill.id);
              const ascBlock = isSkillForbiddenByAscension(skill, effectiveAscId, hero.archetype);
              const partition = getSkillEquipPartition(
                skill,
                hero.archetype,
                unlockedSubClassesList,
                hero.level,
                equippedSpec?.id ?? null
              );
              const isClassLockedCrossClass = false;
              const isFlexEchoSkill = false;
              const flexSlotOccupied = false;
              const atCap =
                !isEquipped && (hero.equippedActiveSkillIds ?? []).length >= activeSlotCap;
              const disabled = !isUnlocked || atCap || ascBlock.forbidden;
              const soulRank = getSkillSoulRank(hero.skillRanks, skill.id);
              const potency = getSkillSoulPotencyMetrics(soulRank);
              const rankedSkill = getRankedSkillDefinition(skill, soulRank);
              const upgradeCost = getSkillRankUpgradeCost(soulRank);
              const canUpgradeWithSouls =
                Boolean(onUpgradeSkillSoulRank) &&
                isSkillRankableWithSouls(skill) &&
                !potency.isMaxRank &&
                upgradeCost !== null &&
                playerSouls >= upgradeCost;
              const elVis = ELEMENT_VISUALS[skill.element];
              const skillInfo = getSkillClassification(rankedSkill, effectiveAscId);
              const hpCost = getSkillHpCost(rankedSkill, hero.archetype, hero.maxHp, hasCostReduction, effectiveAscId);
              const adaptedCost = getAdaptedSkillCost(rankedSkill, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
                heroTier: hero.tier,
                skillRank: soulRank,
              });
              const costLabel = hpCost > 0 ? `${hpCost} HP` : `${adaptedCost} ${resourceUnitLabel}`;
              const lineageBadges = getSkillLineageSynergyBadges(rankedSkill, hero.archetype);
              const originName = getOriginLabel(skill);
              const lockTooltip = ascBlock.forbidden ? ascBlock.reason : undefined;

              return (
                <div
                  key={skill.id}
                  className={`rounded-xl border flex flex-col overflow-hidden transition-colors ${
                    isClassLockedCrossClass
                      ? 'bg-[#141822]/55 border-white/10 text-[#C8D0DC]'
                      : ascBlock.forbidden
                        ? 'bg-[#141822]/55 border-rose-500/25 text-[#94A3B8]'
                        : isEquipped
                          ? isFlexEchoSkill
                            ? 'bg-[#C084FC]/15 border-[#C084FC]/60 text-[#F3F4F6]'
                            : 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#F3F4F6]'
                          : 'bg-[#141822] hover:bg-[#19202D] border-white/10 text-[#C8D0DC]'
                  }`}
                >
                  <div className="flex items-stretch">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openSkillCardModal(rankedSkill)}
                      onKeyDown={(e) => {
                        if (e.repeat) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openSkillCardModal(rankedSkill);
                        }
                      }}
                      className={`flex-1 min-w-0 min-h-[54px] p-3 text-left flex items-center gap-2.5 cursor-pointer ${
                        ascBlock.forbidden || isClassLockedCrossClass ? 'opacity-75' : ''
                      }`}
                    >
                      <SkillTypeGlyph skill={rankedSkill} size="sm" ascensionId={effectiveAscId} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-1.5">
                          <span className="truncate">{skill.name}</span>
                          <SkillAttackTypeBadge
                            skill={rankedSkill}
                            displayMode="label"
                            className="px-1.5 py-0.5 text-[9px] font-mono font-semibold leading-none"
                            symbolClassName="w-3.5 h-2.5"
                          />
                          {isSkillRankableWithSouls(skill) && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-400/45 text-[9.5px] font-mono font-bold text-[#E9D5FF] shrink-0 tabular-nums">
                              R{soulRank}/{MAX_SKILL_SOUL_RANK}
                            </span>
                          )}
                          {skill.spiritCompanionSpec && (
                            <span className="px-1 py-0.5 rounded bg-teal-500/20 border border-teal-400/45 text-[9px] font-mono font-bold uppercase text-teal-200 shrink-0">
                              Rush/Pet
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[#8892A0] truncate tabular-nums mt-0.5">
                          <span className={skillInfo.roleTextClass}>{formatSkillRoleAndCooldown(rankedSkill)}</span>
                          <span> · </span>
                          <span className={elVis.textClass}>{skillInfo.subtype}</span>
                          <span> · </span>
                          <span className="text-[#CBD5E1]">{skillInfo.scalingShortTag}</span>
                          <span> · </span>
                          <span className={hpCost > 0 ? 'text-red-300 font-semibold' : ''}>{costLabel}</span>
                          {isFlexEchoSkill && (
                            <span className="text-[#E9D5FF]"> · Echo Flex</span>
                          )}
                          {isClassLockedCrossClass && (
                            <span className="text-[#94A3B8]"> · {originName} Only</span>
                          )}
                          {skillInfo.linkedStatusDisplay && (
                            <span className="text-[#F6E2B3]"> · {skillInfo.linkedStatusDisplay}</span>
                          )}
                          {showOriginInCard && <span> · {originName}</span>}
                          {lineageBadges.length > 0 && <span className={`font-semibold ${lineageTheme.text}`}> · ★</span>}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      title={lockTooltip}
                      onClick={() => onToggleActiveSkill(skill.id)}
                      className={`px-3 min-h-[54px] border-l border-white/10 text-[11px] font-mono font-bold flex items-center justify-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                        ascBlock.forbidden || isClassLockedCrossClass || flexSlotOccupied
                          ? 'bg-[#0E121A] text-[#64748B] cursor-not-allowed'
                          : isEquipped
                            ? isFlexEchoSkill
                              ? 'bg-[#C084FC]/20 hover:bg-red-950/40 text-[#E9D5FF] hover:text-red-300 cursor-pointer'
                              : 'bg-[#38BDF8]/20 hover:bg-red-950/40 text-[#38BDF8] hover:text-red-300 cursor-pointer'
                            : atCap
                              ? 'bg-[#0E121A] text-[#64748B] cursor-not-allowed'
                              : isFlexEchoSkill
                                ? 'bg-[#10141E] hover:bg-[#1E1930] text-[#E9D5FF] cursor-pointer'
                                : 'bg-[#10141E] hover:bg-[#1D2638] text-[#F6E2B3] cursor-pointer'
                      }`}
                    >
                      {ascBlock.forbidden ? (
                        <PixelLockPadlockIcon className="w-3.5 h-3.5" />
                      ) : isClassLockedCrossClass ? (
                        <>
                          <PixelLockPadlockIcon className="w-3 h-3" />
                          <span>Lineage</span>
                        </>
                      ) : isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{isFlexEchoSkill ? 'Echo' : 'Set'}</span>
                        </>
                      ) : flexSlotOccupied ? (
                        <span>Echo 1/1</span>
                      ) : atCap ? (
                        <span>Full</span>
                      ) : (
                        <span>{isFlexEchoSkill ? 'Echo' : 'Equip'}</span>
                      )}
                    </button>
                  </div>

                  {/* Soul Skill Leveling Footer */}
                  {isSkillRankableWithSouls(skill) && onUpgradeSkillSoulRank && (
                    <div className="px-3 py-1.5 border-t border-white/10 bg-[#0B0F18] flex items-center justify-between gap-2 text-[10.5px] font-mono">
                      <span className="text-[#CBD5E1] truncate tabular-nums">
                        {soulRank > 1
                          ? `+${potency.damagePotencyBonusPct}% DMG · +${potency.sustainPotencyBonusPct}% Heal/Ward${
                              potency.statusStackBonus > 0 ? ` · +${potency.statusStackBonus} Stack` : ''
                            }${
                              potency.statusDurationBonusTurns > 0 ? ` · +${potency.statusDurationBonusTurns}T` : ''
                            }`
                          : 'Base Potency · Spend Souls to Rank Up'}
                      </span>
                      {potency.isMaxRank ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold shrink-0">
                          MAX R10
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canUpgradeWithSouls}
                          onClick={() => onUpgradeSkillSoulRank(skill.id)}
                          title={`Upgrade ${skill.name} to Rank ${soulRank + 1} (${upgradeCost} Souls)`}
                          className={`px-2 py-0.5 rounded border inline-flex items-center gap-1 font-bold shrink-0 tabular-nums transition-colors ${
                            canUpgradeWithSouls
                              ? 'bg-[#3B1E54] hover:bg-[#502873] border-[#C084FC]/70 text-[#F3E8FF] cursor-pointer'
                              : 'bg-[#121622] border-white/10 text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          <PixelSoulFlameIcon className="w-3 h-3 shrink-0" />
                          <span>R{soulRank + 1} ({upgradeCost})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            };

            if (filteredClassSkills.length === 0) {
              return (
                <div className="bg-[#141822] border border-white/10 rounded-2xl p-8 text-center space-y-2.5">
                  <p className="text-sm font-semibold text-[#F6E2B3]">
                    No spells or skills match your current filters.
                  </p>
                  <p className="text-xs text-[#8892A0]">
                    Try clearing the search query or switching element, type, or unlock filters.
                  </p>
                  {hasActiveSkillFilters && (
                    <button
                      type="button"
                      onClick={resetSkillFilters}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#38BDF8] text-[#091017] text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All Filters</span>
                    </button>
                  )}
                </div>
              );
            }

            const classesToRender =
              skillClassFilter === 'all'
                ? CLASS_SECTION_ORDER
                : [skillClassFilter];

            return (
              <div className="space-y-4">
                {classesToRender.map((archId) => {
                  const classSkills = filteredClassSkills
                    .filter((s) => s.archetype === archId);
                  if (classSkills.length === 0) return null;

                  const tree = ARCHETYPE_TREES[archId];
                  const theme = LINEAGE_THEME_CLASSES[archId];

                  return (
                    <section
                      key={archId}
                      className={`bg-[#111520]/85 border ${theme.panelBorder} rounded-2xl p-3.5 sm:p-4 space-y-3`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <div className="min-w-0">
                          <h3 className={`text-sm sm:text-base font-bold ${theme.text} flex items-center gap-2`}>
                            <span>{tree.title} — 9 Exclusive Skills</span>
                            {archId === hero.archetype && (
                              <span className="text-[#D4A24C] text-[11px] font-mono font-normal">
                                · Active Lineage
                              </span>
                            )}
                          </h3>
                          <p className="text-[11px] text-[#9AA4B2] leading-snug">{tree.fantasy}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono text-emerald-300 tabular-nums">
                            {classSkills.length}/{classSkills.length} Unlocked
                          </span>
                          {onInspectClass && (
                            <button
                              type="button"
                              onClick={() => onInspectClass(archId)}
                              title={`View ${tree.title} in Encyclopaedia`}
                              aria-label={`View ${tree.title} in Encyclopaedia`}
                              className="w-7 h-7 rounded-md bg-[#0D1017] hover:bg-[#1D2638] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {classSkills.map((skill) => renderSkillCard(skill, false))}
                      </div>

                      {/* Warden Beast Morph Kits (Bear · Dire-Wolf · Storm-Eagle) with Soul Leveling */}
                      {archId === 'warden' && (
                        <div className="pt-3 mt-2 border-t border-white/10 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-mono uppercase tracking-wider font-bold text-amber-300">
                                Warden Beast Morph Kits · 9 Dedicated Morph Skills (Active While Shifted)
                              </p>
                              <p className="text-[11px] text-[#9AA4B2]">
                                Spend Souls to rank up Bear, Dire-Wolf, and Storm-Eagle morph abilities directly.
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
                            {DRUID_FORM_ORDER.map((formId) => {
                              const formDef = DRUID_FORM_DEFS[formId];
                              const morphSkills = DRUID_MORPH_SKILLS_BY_FORM[formId];
                              return (
                                <div
                                  key={`morph-kit-${formId}`}
                                  className="rounded-xl bg-[#0C1018] border border-white/12 p-3 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                                    <span
                                      className="text-xs font-bold"
                                      style={{ color: formDef.accentHex }}
                                    >
                                      {formDef.shortName} · {formDef.name}
                                    </span>
                                    <span className="text-[10px] font-mono text-[#9AA4B2]">3 Skills</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    {morphSkills.map((ms) => {
                                      const mRank = getSkillSoulRank(hero.skillRanks, ms.id);
                                      const mPotency = getSkillSoulPotencyMetrics(mRank);
                                      const mCost = getSkillRankUpgradeCost(mRank);
                                      const canUpMorph =
                                        Boolean(onUpgradeSkillSoulRank) &&
                                        !mPotency.isMaxRank &&
                                        mCost !== null &&
                                        playerSouls >= mCost;
                                      return (
                                        <div
                                          key={ms.id}
                                          className="rounded-lg bg-[#141822] border border-white/10 p-2 space-y-1"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[#F3F4F6] truncate">
                                              {ms.name}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-400/45 text-[9.5px] font-mono font-bold text-[#E9D5FF] shrink-0 tabular-nums">
                                              R{mRank}/{MAX_SKILL_SOUL_RANK}
                                            </span>
                                          </div>
                                          <p className="text-[10.5px] text-[#9AA4B2] leading-snug">
                                            {ms.description}
                                          </p>
                                          {onUpgradeSkillSoulRank && (
                                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5 text-[10px] font-mono">
                                              <span className="text-[#CBD5E1] tabular-nums">
                                                {mRank > 1
                                                  ? `+${mPotency.damagePotencyBonusPct}% DMG · +${mPotency.sustainPotencyBonusPct}% Sustain`
                                                  : 'Base Morph Potency'}
                                              </span>
                                              {mPotency.isMaxRank ? (
                                                <span className="text-amber-300 font-bold">MAX R10</span>
                                              ) : (
                                                <button
                                                  type="button"
                                                  disabled={!canUpMorph}
                                                  onClick={() => onUpgradeSkillSoulRank(ms.id)}
                                                  className={`px-2 py-0.5 rounded border inline-flex items-center gap-1 font-bold tabular-nums transition-colors ${
                                                    canUpMorph
                                                      ? 'bg-[#3B1E54] hover:bg-[#502873] border-[#C084FC]/70 text-[#F3E8FF] cursor-pointer'
                                                      : 'bg-[#0E121A] border-white/10 text-[#64748B] cursor-not-allowed'
                                                  }`}
                                                >
                                                  <PixelSoulFlameIcon className="w-3 h-3 shrink-0" />
                                                  <span>R{mRank + 1} ({mCost})</span>
                                                </button>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB-TAB 2: SHOWCASE PRESETS */}
      {subTab === 'showcase' && (() => {
        const showcaseSpec = CLASS_SHOWCASE_LOADOUTS[showcaseArch];
        const classPrimer = CLASS_BASICS_PRIMERS[showcaseArch];
        const archAscensions = getAscensionsForArchetype(showcaseArch);
        const showcaseAscensionsUnlocked = isEndgameAscensionUnlocked(hero);
        const heroAscForShowcaseArch: ClassAscensionId | null = showcaseAscensionsUnlocked
          ? hero.classAscensions?.[showcaseArch] ??
            (hero.archetype === showcaseArch ? getEffectiveAscensionId(hero) : null)
          : null;
        const activeShowcaseAscId =
          showcaseAscensionsUnlocked &&
          showcaseAscensionId &&
          ASCENSION_SHOWCASE_LOADOUTS[showcaseAscensionId]?.archetype === showcaseArch
            ? showcaseAscensionId
            : null;
        const activeShowcaseAscDef = activeShowcaseAscId
          ? getAscensionDef(activeShowcaseAscId)
          : null;
        const activeShowcaseAscSpec = activeShowcaseAscId
          ? ASCENSION_SHOWCASE_LOADOUTS[activeShowcaseAscId]
          : null;
        const activeShowcaseAscPrimer = activeShowcaseAscId
          ? ASCENSION_SHOWCASE_PRIMERS[activeShowcaseAscId]
          : null;

        const showcaseResolutionTier = 10;
        const resolvedShowcase = resolveClassShowcaseSkills(
          showcaseArch,
          showcaseResolutionTier,
          unlockedSubClassesList,
          hero.level,
          activeShowcaseAscId
        );
        const showcaseTheme = LINEAGE_THEME_CLASSES[showcaseArch];
        const applyAscensionConstraint = activeShowcaseAscId ?? heroAscForShowcaseArch;
        const effectiveApplyResolution = resolveClassShowcaseSkills(
          showcaseArch,
          showcaseResolutionTier,
          unlockedSubClassesList,
          hero.level,
          applyAscensionConstraint
        );
        const applySkillList = effectiveApplyResolution.equippableIds;
        const currentBarSet = new Set(hero.equippedActiveSkillIds ?? []);
        const isShowcaseEquipped =
          showcaseArch === hero.archetype &&
          (!activeShowcaseAscId || heroAscForShowcaseArch === activeShowcaseAscId) &&
          applySkillList.length > 0 &&
          applySkillList.length === currentBarSet.size &&
          applySkillList.every((id) => currentBarSet.has(id));

        const recommendedSkillDefs = resolvedShowcase.recommendedIds
          .map((id) => skillLookup.get(id))
          .filter((s): s is SkillDefinition => Boolean(s));
        const coverage = summarizeShowcaseCoverage(recommendedSkillDefs, activeShowcaseAscId);
        const displayedLoadoutName =
          activeShowcaseAscSpec?.loadoutName ?? showcaseSpec.loadoutName;
        const displayedPlaystyleTag =
          activeShowcaseAscSpec?.playstyleTag ?? showcaseSpec.playstyleTag;
        const displayedSummary = activeShowcaseAscSpec?.summary ?? showcaseSpec.summary;
        const displayedRotation =
          activeShowcaseAscSpec?.rotationGuide ?? showcaseSpec.rotationGuide;

        const handleRequestApplyShowcase = () => {
          if (
            !onApplySkillLoadout ||
            applySkillList.length === 0 ||
            isShowcaseEquipped
          ) {
            return;
          }
          const isClassSwitch = showcaseArch !== hero.archetype;
          const isAscensionSwitch =
            Boolean(activeShowcaseAscId) && heroAscForShowcaseArch !== activeShowcaseAscId;
          const existingIds = isClassSwitch
            ? (hero.classSkillLoadouts?.[showcaseArch] ?? [])
            : (hero.equippedActiveSkillIds ?? []);
          const existingSet = new Set(existingIds);
          const wouldReplaceCustomBar =
            isClassSwitch ||
            isAscensionSwitch ||
            (existingIds.length > 0 &&
              (existingIds.length !== applySkillList.length ||
                applySkillList.some((id) => !existingSet.has(id))));

          if (!wouldReplaceCustomBar) {
            onApplySkillLoadout(
              applySkillList,
              isClassSwitch ? showcaseArch : undefined,
              activeShowcaseAscId ?? undefined
            );
            return;
          }

          setPendingShowcaseApply({
            archetype: showcaseArch,
            ascensionId: activeShowcaseAscId,
            ascensionName: activeShowcaseAscDef?.name,
            loadoutName: displayedLoadoutName,
            incomingIds: applySkillList,
            existingIds,
            isClassSwitch,
          });
        };

        return (
          <div className={`bg-[#141822] border ${showcaseTheme.panelBorder} rounded-2xl p-4 sm:p-5 space-y-5`}>
            {/* 1. Lineage & Ascension Path Controls */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {CLASS_SECTION_ORDER.map((archId) => {
                  const theme = LINEAGE_THEME_CLASSES[archId];
                  const isSelected = showcaseArch === archId;
                  const shortTitle =
                    archId === 'blood_mage'
                      ? 'Blood Mage'
                      : archId === 'exorcist'
                      ? 'Exorcist'
                      : archId === 'sword_dancer'
                      ? 'Sword-Dancer'
                      : archId === 'mage'
                      ? 'Omnimancer'
                      : ARCHETYPE_TREES[archId].title.split(' ')[0];
                  return (
                    <button
                      key={`showcase-arch-${archId}`}
                      type="button"
                      onClick={() => {
                        setShowcaseArch(archId);
                        const activeForTarget = showcaseAscensionsUnlocked
                          ? hero.classAscensions?.[archId] ?? null
                          : null;
                        setShowcaseAscensionId(activeForTarget);
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? `bg-[#1B2232] ${theme.border} ${theme.text}`
                          : 'bg-[#0D1017] border-white/10 text-[#9AA4B2] hover:text-white'
                      }`}
                    >
                      <span>{shortTitle}</span>
                      {archId === hero.archetype && (
                        <span className="text-[10px] font-mono text-[#D4A24C]">★</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Path Selector: Shown only after unlocking Ascensions at Tier 10 in The Pale Bastion */}
              {showcaseAscensionsUnlocked ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-[11px] font-mono text-[#8892A0] mr-1">Path:</span>
                  <button
                    type="button"
                    onClick={() => setShowcaseAscensionId(null)}
                    className={`min-h-[32px] px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      !activeShowcaseAscId
                        ? 'bg-[#1D2638] border-[#38BDF8]/75 text-[#E0F2FE]'
                        : 'bg-[#0D1017] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    Base Lineage (9 Skills)
                  </button>
                  {archAscensions.map((asc) => {
                    const isAscSelected = activeShowcaseAscId === asc.id;
                    const isHeroActiveAsc = heroAscForShowcaseArch === asc.id;
                    return (
                      <button
                        key={`showcase-asc-${asc.id}`}
                        type="button"
                        onClick={() => setShowcaseAscensionId(asc.id)}
                        style={
                          isAscSelected
                            ? { borderColor: asc.accentHex, color: '#FFFFFF' }
                            : undefined
                        }
                        className={`min-h-[32px] px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          isAscSelected
                            ? 'bg-[#1F1A2B]'
                            : 'bg-[#0D1017] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: asc.accentHex }}
                        />
                        <span>{asc.name}</span>
                        {isHeroActiveAsc && (
                          <span className="text-[10px] font-mono text-[#D4A24C]">★</span>
                        )}
                      </button>
                    );
                  })}
                  <span className="text-[11px] font-mono tabular-nums text-[#9AA4B2] ml-auto">
                    {activeShowcaseAscDef
                      ? `${activeShowcaseAscDef.name} Ascension · ${resolvedShowcase.slotCap} Combat Slots`
                      : `${classPrimer.classTitle} Lineage · ${resolvedShowcase.slotCap} Combat Slots`}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span className="text-[11px] font-mono tabular-nums text-[#9AA4B2]">
                    {classPrimer.classTitle} Lineage · {resolvedShowcase.slotCap} Combat Slots
                  </span>
                </div>
              )}
            </div>

            {/* 2. Preset Header & Safe Apply Action */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-mono text-[#9AA4B2]">
                  <span
                    className={activeShowcaseAscDef ? '' : showcaseTheme.text}
                    style={activeShowcaseAscDef ? { color: activeShowcaseAscDef.accentHex } : undefined}
                  >
                    {activeShowcaseAscDef
                      ? `${classPrimer.classTitle} · ${activeShowcaseAscDef.name} (${activeShowcaseAscDef.title})`
                      : `${classPrimer.classTitle} Lineage Showcase`}
                  </span>
                  <span> · </span>
                  <span>{displayedPlaystyleTag}</span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#F6E2B3] leading-snug">
                  {displayedLoadoutName}
                </h4>
                <p className="text-xs sm:text-[13px] text-[#C8D0DC] leading-relaxed max-w-3xl">
                  {displayedSummary}
                </p>
              </div>

              {onApplySkillLoadout && (
                <button
                  type="button"
                  disabled={applySkillList.length === 0 || isShowcaseEquipped}
                  onClick={handleRequestApplyShowcase}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                    isShowcaseEquipped
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 cursor-default'
                      : 'bg-[#D4A24C] border-[#F6E2B3]/60 text-[#0B0E14] hover:bg-[#E5B865] cursor-pointer shadow'
                  }`}
                >
                  {isShowcaseEquipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Showcase Active</span>
                    </>
                  ) : showcaseArch !== hero.archetype ? (
                    <>
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>
                        Switch to {activeShowcaseAscDef ? activeShowcaseAscDef.name : classPrimer.classTitle} &amp; Equip
                      </span>
                    </>
                  ) : activeShowcaseAscDef && heroAscForShowcaseArch !== activeShowcaseAscId ? (
                    <>
                      <PixelXpSparkleIcon className="w-3.5 h-3.5" />
                      <span>Awaken {activeShowcaseAscDef.name} &amp; Equip ({applySkillList.length})</span>
                    </>
                  ) : (
                    <>
                      <PixelXpSparkleIcon className="w-3.5 h-3.5" />
                      <span>
                        Equip {activeShowcaseAscDef ? activeShowcaseAscDef.name : classPrimer.classTitle} Preset ({applySkillList.length})
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 3. Lineage / Ascension Mechanics Highlights */}
            {activeShowcaseAscDef && activeShowcaseAscPrimer ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h5
                      className="text-xs font-bold tracking-wide"
                      style={{ color: activeShowcaseAscDef.accentHex }}
                    >
                      Ascension Highlights — {activeShowcaseAscDef.name}
                    </h5>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEncyclopaedia({
                            tab: 'guide',
                            chapterId: 'classes_ascensions',
                            articleId: 'endgame_ascensions',
                          })
                        }
                        title="Open Ascensions & Class Codex in Encyclopaedia"
                        aria-label="Open Ascensions & Class Codex in Encyclopaedia"
                        className="w-6 h-6 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <dl className="space-y-1.5 text-xs leading-snug">
                    <div>
                      <dt className="font-mono text-[10.5px] text-[#F6E2B3]">Core Loop</dt>
                      <dd className="text-[#CBD5E1]">{activeShowcaseAscPrimer.signatureMechanic}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10.5px] text-[#7DD3FC]">Weapon Pairing</dt>
                      <dd className="text-[#CBD5E1]">{activeShowcaseAscPrimer.weaponGearPairing}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10.5px] text-rose-300">Trade-Off</dt>
                      <dd className="text-[#CBD5E1]">{activeShowcaseAscPrimer.sacrificeRule}</dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-2 lg:border-l lg:border-white/10 lg:pl-5">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-xs font-bold tracking-wide text-[#7DD3FC]">
                      Path Contrast &amp; Stat Highlights
                    </h5>
                    <span className="text-[11px] font-mono tabular-nums text-[#8892A0]">
                      9 Slots
                    </span>
                  </div>
                  <dl className="space-y-1.5 text-xs leading-snug">
                    <div>
                      <dt className="font-mono text-[10.5px] text-[#F6E2B3]">Sibling Contrast</dt>
                      <dd className="text-[#CBD5E1]">{activeShowcaseAscPrimer.siblingContrast}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10.5px] text-amber-300">Key Stat Highlights</dt>
                      <dd className="text-[11px] font-mono text-[#CBD5E1]">
                        {activeShowcaseAscDef.statHighlights.join(' · ')}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className={`text-xs font-bold tracking-wide ${showcaseTheme.text}`}>
                      Lineage Highlights — {classPrimer.classTitle}
                    </h5>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEncyclopaedia({
                            tab: 'classes',
                            classArchetype: showcaseArch,
                          })
                        }
                        title={`Open ${classPrimer.classTitle} Codex in Encyclopaedia`}
                        aria-label={`Open ${classPrimer.classTitle} Codex in Encyclopaedia`}
                        className="w-6 h-6 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <dl className="space-y-1.5 text-xs leading-snug">
                    <div>
                      <dt className="font-mono text-[10.5px] text-[#F6E2B3]">Weapon Pairing</dt>
                      <dd className="text-[#CBD5E1]">{classPrimer.weaponPairing}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10.5px] text-[#7DD3FC]">Resource Flow</dt>
                      <dd className="text-[#CBD5E1]">{classPrimer.resourceFlow}</dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-2 lg:border-l lg:border-white/10 lg:pl-5">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-xs font-bold tracking-wide text-[#7DD3FC]">
                      Scaling &amp; Soul Rank
                    </h5>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEncyclopaedia({
                            tab: 'guide',
                            chapterId: 'classes_ascensions',
                            articleId: 'soul_skill_leveling',
                          })
                        }
                        title="Open Soul Skill Leveling & Defense Rules in Encyclopaedia"
                        aria-label="Open Soul Skill Leveling & Defense Rules in Encyclopaedia"
                        className="w-6 h-6 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <dl className="space-y-1.5 text-xs leading-snug">
                    <div>
                      <dt className="font-mono text-[10.5px] text-emerald-300">Synergies &amp; Scaling</dt>
                      <dd className="text-[#CBD5E1]">{classPrimer.synergiesSummary}</dd>
                      <dd className="text-[11px] font-mono text-[#9AA4B2] mt-0.5">{classPrimer.coreScalingNote}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}

            {/* 4. Complementary Skill & Spell Bar Blueprint */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold text-[#F3F4F6]">
                  {activeShowcaseAscDef
                    ? `Recommended ${activeShowcaseAscDef.name} Bar (${recommendedSkillDefs.length}/${resolvedShowcase.slotCap} Slots · 0 Forbidden)`
                    : `Full ${classPrimer.classTitle} 9-Skill Showcase Bar (${recommendedSkillDefs.length}/${resolvedShowcase.slotCap} Slots)`}
                </h5>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[#9AA4B2]">
                  <span>{coverage.magicSpellCount} Magic Spell{coverage.magicSpellCount === 1 ? '' : 's'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{coverage.physicalSkillCount} Physical Skill{coverage.physicalSkillCount === 1 ? '' : 's'}</span>
                  {SHOWCASE_CATEGORY_ORDER.filter((cat) => coverage.counts[cat] > 0).map((cat) => {
                    const meta = SHOWCASE_CATEGORY_META[cat];
                    return (
                      <span key={`cov-${cat}`} className="inline-flex items-center gap-1">
                        <PixelShowcaseCategoryIcon category={cat} className="w-3.5 h-3.5" />
                        <span className={meta.textClass}>
                          {meta.label} {coverage.counts[cat]}
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {recommendedSkillDefs.map((skill, idx) => {
                  const soulRank = getSkillSoulRank(hero.skillRanks, skill.id);
                  const rankedSkill = getRankedSkillDefinition(skill, soulRank);
                  const elVis = ELEMENT_VISUALS[rankedSkill.element];
                  const skillInfo = getSkillClassification(rankedSkill, activeShowcaseAscId);
                  const slotGuide = analyzeShowcaseSlot(
                    rankedSkill,
                    idx,
                    recommendedSkillDefs,
                    activeShowcaseAscId
                  );
                  const isEquippedNow = equippedIdSet.has(skill.id);

                  return (
                    <button
                      key={`showcase-skill-${activeShowcaseAscId ?? 'base'}-${skill.id}`}
                      type="button"
                      onClick={() => openSkillCardModal(rankedSkill, activeShowcaseAscId)}
                      className={`rounded-xl border p-3 text-left flex flex-col gap-2 cursor-pointer transition-colors ${
                        isEquippedNow
                          ? 'bg-[#D4A24C]/10 border-[#D4A24C]/55 hover:bg-[#D4A24C]/15'
                          : 'bg-[#0D1017] hover:bg-[#131924] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <SkillTypeGlyph skill={rankedSkill} size="sm" ascensionId={activeShowcaseAscId} />
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-mono tabular-nums text-[#9AA4B2] flex items-center gap-1.5">
                              <span>Slot {slotGuide.slotNumber}</span>
                              <span aria-hidden="true">·</span>
                              <span className={slotGuide.roleAccentClass}>{slotGuide.roleLabel}</span>
                              {slotGuide.isFlexSlot && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#CBD5E1]">Flex</span>
                                </>
                              )}
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-[#F3F4F6] leading-snug break-words flex flex-wrap items-center gap-1.5">
                              <span>{skill.name}</span>
                              <SkillAttackTypeBadge
                                skill={rankedSkill}
                                displayMode="label"
                                className="px-1 py-0.5 text-[9px] font-mono font-semibold leading-none"
                                symbolClassName="w-3.5 h-2.5"
                              />
                            </div>
                          </div>
                        </div>
                        <span className="text-[10.5px] font-mono tabular-nums shrink-0 text-right">
                          {isEquippedNow ? (
                            <span className="text-emerald-300 font-semibold">Equipped</span>
                          ) : isSkillRankableWithSouls(skill) ? (
                            <span className="text-[#E9D5FF]">R{soulRank}/{MAX_SKILL_SOUL_RANK}</span>
                          ) : (
                            <span className="text-[#8892A0]">Ready</span>
                          )}
                        </span>
                      </div>

                      {/* Canonical Type, Role, Cooldown & Scaling Stat Metadata (Zero Pills) */}
                      <div className="text-[11px] font-mono text-[#9AA4B2] leading-snug flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className={skillInfo.roleTextClass}>{formatSkillRoleAndCooldown(rankedSkill)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={elVis.textClass}>{skillInfo.subtype}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#E2E8F0]">Scales: {skillInfo.scalingShortTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#7DD3FC]">{getSkillTravelArchetype(rankedSkill).replace(/_/g, ' ')}</span>
                        {skillInfo.linkedStatusDisplay && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F6E2B3]">{skillInfo.linkedStatusDisplay}</span>
                          </>
                        )}
                      </div>

                      {/* Category Icons Row (Offensive / Ward / Buff / Debuff / Healing / Cleanse) */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] font-mono">
                        {slotGuide.categories.map((cat) => {
                          const meta = SHOWCASE_CATEGORY_META[cat];
                          return (
                            <span
                              key={`${skill.id}-cat-${cat}`}
                              className={`inline-flex items-center gap-1 ${meta.textClass}`}
                            >
                              <PixelShowcaseCategoryIcon category={cat} className="w-3.5 h-3.5" />
                              <span>{meta.label}</span>
                            </span>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
                        {slotGuide.tacticalNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Concise Rotation & Preset Guidance */}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-[#CBD5E1] flex-1 min-w-[220px]">
                <span className="font-mono text-[11px] text-[#D4A24C] mr-1.5">Rotation:</span>
                {displayedRotation}
              </p>
              {onOpenEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'classes_ascensions',
                      articleId: 'showcase_presets',
                    })
                  }
                  title="Open Showcase Presets & Flex Slot Guide in Encyclopaedia"
                  aria-label="Open Showcase Presets & Flex Slot Guide in Encyclopaedia"
                  className="w-7 h-7 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* SUB-TAB 2: ECHO FORGE (SLOT A + SLOT B) */}
      {subTab === 'echo' && (
        <div className="space-y-4">
          {/* Slot A + Slot B Forge Workbench */}
          <div className="bg-[#141822] border border-[#C084FC]/30 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6]">
                  {ANCESTRAL_ECHO_RULES.title}
                </h3>
                <p className="text-[11px] font-mono text-[#9AA4B2]">
                  +{ECHO_CHARGE_STANDARD_ACTION}% Action · +{ECHO_CHARGE_CRIT_OR_WEAKNESS}% Crit/Weakness · {unlockedFragmentsCount}/{ANCESTRAL_ECHO_CATALOG.length} Fragments ({comboCount} Combos)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onOpenEncyclopaedia && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEncyclopaedia({
                        tab: 'guide',
                        chapterId: 'classes_ascensions',
                        articleId: 'soul_skill_leveling',
                      })
                    }
                    title="Open Echo Forge & Resonance Guide in Encyclopaedia"
                    aria-label="Open Echo Forge & Resonance Guide in Encyclopaedia"
                    className="w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowResonanceGuides((v) => !v)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0D1017] hover:bg-[#19202D] border border-white/10 text-xs font-medium text-[#C8D0DC] flex items-center gap-1.5 shrink-0"
                >
                  <span>Resonance Lines</span>
                  {showResonanceGuides ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {showResonanceGuides && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {RESONANCE_LINE_GUIDES.map((line) => {
                  const isMatched = Boolean(echoSurgePreview?.matchedLines.includes(line.id));
                  const equippedRoles = new Set(equippedEchoDefs.map((e) => e.fragmentRole));
                  const matchedCount = line.roles.filter((r) => equippedRoles.has(r)).length;
                  return (
                    <div
                      key={line.id}
                      className={`rounded-xl border p-2.5 space-y-1 transition-colors ${
                        isMatched
                          ? 'bg-[#D4A24C]/12 border-[#D4A24C]/60'
                          : 'bg-[#0D1017]/80 border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 text-[11px] font-mono">
                        <span className="font-bold leading-snug break-words min-w-0" style={{ color: line.accentHex }}>
                          {line.lineName} → {line.ultimateName}
                        </span>
                        <span
                          className={`shrink-0 tabular-nums ${
                            isMatched ? 'text-emerald-300 font-semibold' : 'text-[#8892A0]'
                          }`}
                        >
                          {isMatched ? 'Active' : `${matchedCount}/2`}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#C8D0DC] leading-snug break-words">{line.pairingLabel}</p>
                      <p className="text-[11px] text-[#8892A0] leading-snug break-words">{line.peakRule}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2.5 items-stretch">
              {([
                { slotIdx: 0 as const, label: 'Slot A', frag: slotA },
                { slotIdx: 1 as const, label: 'Slot B', frag: slotB },
              ]).map((entry, i) => {
                const isSelected = activeForgeSlot === entry.slotIdx;
                const frag = entry.frag;
                const elVis = frag ? ELEMENT_VISUALS[frag.element] : null;
                const archTheme = frag ? LINEAGE_THEME_CLASSES[frag.sourceArchetype] : null;
                const content = (
                  <button
                    key={entry.slotIdx}
                    type="button"
                    onClick={() => setActiveForgeSlot(entry.slotIdx)}
                    className={`min-h-[64px] p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-[#C084FC]/18 border-[#C084FC] shadow-md'
                        : 'bg-[#0D1017] border-white/15 hover:border-[#C084FC]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {frag && elVis ? (
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${elVis.socketClass}`}
                        >
                          <ElementIcon element={frag.element} className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded-lg border border-white/10 bg-[#141822] flex items-center justify-center shrink-0 text-xs font-mono text-[#8892A0]">
                          {entry.slotIdx === 0 ? 'A' : 'B'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-[#D4A24C]">{entry.label}</span>
                          {frag && archTheme && (
                            <>
                              <span className="text-[#6B7280]" aria-hidden="true">·</span>
                              <span className={archTheme.text}>{frag.sourceClassTitle}</span>
                            </>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[#F6E2B3] leading-snug break-words">
                          {frag ? frag.name : `Assign ${entry.label}`}
                        </p>
                        <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug break-words">
                          {frag
                            ? `${ECHO_FLAVOR_CATEGORY_LABELS[frag.flavorCategory]} · Recipe Component`
                            : 'Pick an unlocked fragment below'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono shrink-0 ${
                        isSelected ? 'text-[#E9D5FF] font-semibold' : 'text-[#8892A0]'
                      }`}
                    >
                      {isSelected ? 'Targeting' : 'Select'}
                    </span>
                  </button>
                );

                if (i === 0) {
                  return [
                    content,
                    <button
                      key="swap-slots"
                      type="button"
                      onClick={() => onSetEchoSlot?.(0, 'swap')}
                      title="Swap Slot A and Slot B"
                      aria-label="Swap Slot A and Slot B"
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0D1017] hover:bg-[#1E2636] border border-white/10 text-[#C8D0DC] hover:text-[#F6E2B3] flex items-center justify-center gap-1.5 text-xs font-mono transition-colors shrink-0"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      <span className="md:hidden">Swap A ↔ B</span>
                    </button>,
                  ];
                }
                return content;
              })}
            </div>

            {echoSurgePreview && (
              <div className="pt-2 border-t border-white/10 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-[#D4A24C] font-bold">{echoSurgePreview.lineTitle}</span>
                    <span className="text-[#6B7280]" aria-hidden="true">·</span>
                    <span className="text-[#F6E2B3] font-semibold">{echoSurgePreview.name}</span>
                    <span className="text-[#6B7280]" aria-hidden="true">·</span>
                    <span className="text-[#C084FC]">{echoSurgePreview.slotFlavors.join(' + ')}</span>
                  </div>
                  <span className="text-[#9AA4B2] tabular-nums shrink-0">
                    Cast Any % (Uses Turn)
                  </span>
                </div>
                <p className="text-xs text-[#E6E8EE] leading-relaxed">
                  {echoSurgePreview.peak100Summary}
                </p>
              </div>
            )}
          </div>

          {/* Class Fragment Collection Filter & Sort Dropdowns */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141822] border border-white/10 rounded-xl px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={fragmentClassFilter}
                onChange={(e) => setFragmentClassFilter(e.target.value as 'all' | ArchetypeId)}
                aria-label="Filter fragments by class"
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E2E8F0] focus:border-[#C084FC] focus:outline-none"
              >
                {CLASS_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.id === 'all' ? 'Class: All' : opt.label}
                  </option>
                ))}
              </select>

              <select
                value={fragmentSortBy}
                onChange={(e) => setFragmentSortBy(e.target.value as FragmentSortBy)}
                aria-label="Sort ancestral fragments"
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#E9D5FF] focus:border-[#C084FC] focus:outline-none"
              >
                <option value="unlocked">Sort By: Unlocked First</option>
                <option value="tier_asc">Sort By: Lineage Order</option>
                <option value="name_asc">Sort By: Name (A–Z)</option>
              </select>
            </div>
            <span className="text-[11px] font-mono text-[#8892A0] whitespace-nowrap">
              Assigning to {activeForgeSlot === 0 ? 'Slot A' : 'Slot B'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredFragments.map((echo) => {
              const isUnlocked = isAncestralFragmentUnlocked(echo, unlockedSubClassesList);
              const inSlotA = slotA?.id === echo.id;
              const inSlotB = slotB?.id === echo.id;
              const equipped = inSlotA || inSlotB;
              const elVis = ELEMENT_VISUALS[echo.element];
              const echoBadges = getEchoLineageSynergyBadges(echo, hero.archetype);
              const flavorLabel = ECHO_FLAVOR_CATEGORY_LABELS[echo.flavorCategory];

              const handlePickFragment = () => {
                if (!isUnlocked) return;
                if (onSetEchoSlot) {
                  onSetEchoSlot(activeForgeSlot, echo.id);
                } else {
                  onToggleInheritedSkill(echo.id);
                }
              };

              return (
                <div
                  key={echo.id}
                  className={`rounded-xl border flex items-stretch overflow-hidden transition-colors ${
                    !isUnlocked
                      ? 'bg-[#141822]/45 border-white/5'
                      : equipped
                        ? 'bg-[#C084FC]/15 border-[#C084FC]/65 text-[#F3F4F6]'
                        : 'bg-[#141822] hover:bg-[#1A202E] border-white/10 text-[#C8D0DC]'
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openEchoCardModal(echo)}
                    onKeyDown={(e) => {
                      if (e.repeat) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openEchoCardModal(echo);
                      }
                    }}
                    className={`flex-1 min-w-0 min-h-[54px] p-3 text-left flex items-center gap-2.5 cursor-pointer ${
                      !isUnlocked ? 'opacity-60' : ''
                    }`}
                  >
                    <ElementIcon element={echo.element} className={`w-4 h-4 shrink-0 ${elVis.textClass}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold truncate">{echo.name}</div>
                      <div className="text-[11px] font-mono text-[#9AA4B2] truncate mt-0.5">
                        <span className="text-[#F6E2B3]">{flavorLabel}</span> · {echo.sourceClassTitle}
                        {echoBadges.length > 0 && <span className={`font-semibold ${lineageTheme.text}`}> · ★</span>}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={handlePickFragment}
                    className={`px-3 min-h-[54px] border-l border-white/10 text-[11px] font-mono font-bold flex items-center justify-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                      !isUnlocked
                        ? 'bg-[#0E121A] text-[#64748B] cursor-not-allowed'
                        : equipped
                          ? 'bg-[#C084FC]/20 text-[#E9D5FF]'
                          : 'bg-[#10141E] hover:bg-[#1D2638] text-[#D4A24C] cursor-pointer'
                    }`}
                  >
                    {!isUnlocked ? (
                      <PixelLockPadlockIcon className="w-3.5 h-3.5" />
                    ) : inSlotA ? (
                      'Slot A'
                    ) : inSlotB ? (
                      'Slot B'
                    ) : (
                      `Set ${activeForgeSlot === 0 ? 'A' : 'B'}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SHOP SPELLS & ACTIVE LINEAGE PROFICIENCY */}
      {subTab === 'shop_lineage' && (
        <div className="space-y-4">
          {/* Active Lineage Proficiency & Quick Class Switch */}
          <div className={`bg-[#141822] border ${lineageTheme.panelBorder} rounded-2xl p-4 sm:p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className={`text-sm sm:text-base font-bold ${lineageTheme.text}`}>
                  {activeLineage.title}
                </h3>
                <p className="text-xs font-mono text-[#CBD5E1] mt-0.5">
                  {activeLineage.statBoostSummary}
                  {hero.archetype === 'warden' &&
                    ` · ${wardenRoll.guaranteedCount}${
                      wardenRoll.bonusChancePct > 0 ? `+${wardenRoll.bonusChancePct}%` : ''
                    } Pact (${equippedSummonCount} ready · ${maxActiveSummons} max field slots)`}
                </p>
              </div>

              {onChangeArchetype && (
                <div className="flex items-center gap-1 p-1 bg-[#0D1017] border border-white/10 rounded-lg overflow-x-auto no-scrollbar max-w-full">
                  {CLASS_SECTION_ORDER.map((archId) => {
                    const isActive = hero.archetype === archId;
                    const lockedBloodMage = false;
                    return (
                      <button
                        key={archId}
                        type="button"
                        disabled={lockedBloodMage}
                        onClick={() => !lockedBloodMage && onChangeArchetype(archId)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-[#D4A24C] text-[#0D1017] font-semibold'
                            : lockedBloodMage
                              ? 'text-[#64748B] opacity-55 cursor-not-allowed'
                              : 'text-[#9AA4B2] hover:text-[#F3F4F6] hover:bg-[#19202D]'
                        }`}
                      >
                        {archId === 'blood_mage'
                          ? 'Blood Mage'
                          : archId === 'exorcist'
                          ? 'Exorcist'
                          : archId === 'sword_dancer'
                          ? 'Sword-Dancer'
                          : ARCHETYPE_TREES[archId].title.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <p className="text-xs text-[#9AA4B2] leading-relaxed">{activeLineage.summary}</p>
            <p className={`text-[11px] font-mono leading-relaxed ${lineageTheme.text}`}>
              {activeLineage.bonuses.join(' · ')}
            </p>
          </div>

          {/* Purchased Shop Spells & Skills */}
          <div className="bg-[#141822] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <PixelStoreStallIcon className="w-4 h-4" />
                <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6]">
                  Purchased Arcanum Shop Spells
                </h3>
              </div>
              <span className="text-xs font-mono text-[#9AA4B2] tabular-nums">
                {filteredOwnedShopSkills.length}/{ownedShopSkills.length} Shown
              </span>
            </div>

            {ownedShopSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pb-1">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={shopSkillSearch}
                    onChange={(e) => setShopSkillSearch(e.target.value)}
                    placeholder="Filter owned shop spells & skills..."
                    aria-label="Filter owned shop spells and skills"
                    className="w-full min-h-[34px] pl-8 pr-7 py-1 rounded-lg bg-[#0D1017] border border-white/10 focus:border-[#2FB573] focus:outline-none text-xs text-[#F3F4F6] placeholder-[#6B7280]"
                  />
                  {shopSkillSearch && (
                    <button
                      type="button"
                      onClick={() => setShopSkillSearch('')}
                      aria-label="Clear shop spell search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8892A0] hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={shopSkillClassFilter}
                  onChange={(e) => setShopSkillClassFilter(e.target.value as 'all' | 'universal' | ArchetypeId)}
                  aria-label="Filter shop spells by class"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#2FB573] focus:outline-none"
                >
                  <option value="all">All Classes</option>
                  <option value="universal">Shared Affinity</option>
                  <option value="warrior">Warrior</option>
                  <option value="mage">Omnimancer</option>
                  <option value="rogue">Rogue</option>
                  <option value="warden">Warden</option>
                  <option value="shadowmancer">Shadowmancer</option>
                  <option value="monk">Monk</option>
                  <option value="sword_dancer">Sword-Dancer</option>
                  <option value="exorcist">Exorcist</option>
                  {CRIMSON_MOON_DLC_ENABLED && <option value="blood_mage">Blood Mage</option>}
                  <option value="skald">Skald</option>
                </select>

                <select
                  value={shopSkillKindFilter}
                  onChange={(e) => setShopSkillKindFilter(e.target.value as SkillKindFilter)}
                  aria-label="Filter shop spells by type"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#2FB573] focus:outline-none"
                >
                  <option value="all">All Types</option>
                  <option value="spell">Magic Spells</option>
                  <option value="skill">Physical Skills</option>
                  <option value="utility">Support (All)</option>
                  <option value="summon">Summons</option>
                </select>

                <select
                  value={shopSkillElementFilter}
                  onChange={(e) => setShopSkillElementFilter(e.target.value as 'all' | ElementType)}
                  aria-label="Filter shop spells by element"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#2FB573] focus:outline-none"
                >
                  <option value="all">All Elements</option>
                  {ELEMENT_FILTER_OPTIONS.map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.label}
                    </option>
                  ))}
                </select>

                <select
                  value={shopSkillSortBy}
                  onChange={(e) => setShopSkillSortBy(e.target.value as SkillSortBy)}
                  aria-label="Sort owned shop spells"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#F6E2B3] focus:border-[#2FB573] focus:outline-none"
                >
                  <option value="recommended">Sort By: Equipped First</option>
                  <option value="cost_asc">Sort By: Cost (Low → High)</option>
                  <option value="name_asc">Sort By: Name (A–Z)</option>
                </select>
              </div>
            )}

            {ownedShopSkills.length === 0 ? (
              <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 text-center space-y-1">
                <p className="text-xs sm:text-sm font-medium text-[#C8D0DC]">
                  No shop spells or skills purchased yet.
                </p>
                <p className="text-[11px] text-[#8892A0]">
                  Visit any regional Spell &amp; Skill Shop on the map to expand your arsenal.
                </p>
              </div>
            ) : filteredOwnedShopSkills.length === 0 ? (
              <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 text-center space-y-2">
                <p className="text-xs sm:text-sm font-medium text-[#C8D0DC]">
                  No owned shop spells or skills match those filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShopSkillSearch('');
                    setShopSkillClassFilter('all');
                    setShopSkillKindFilter('all');
                    setShopSkillElementFilter('all');
                    setShopSkillSortBy('recommended');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2FB573] text-[#09120D] text-xs font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Shop Filters</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredOwnedShopSkills.map((skill) => {
                  const isEquipped = (hero.equippedActiveSkillIds ?? []).includes(skill.id);
                  const isArchetypeLocked = false;
                  const ascBlock = isSkillForbiddenByAscension(skill, effectiveAscId, hero.archetype);
                  const atCap =
                    !isEquipped && (hero.equippedActiveSkillIds ?? []).length >= activeSlotCap;
                  const elVis = ELEMENT_VISUALS[skill.element];
                  const skillInfo = getSkillClassification(skill, effectiveAscId);
                  const hpCost = getSkillHpCost(skill, hero.archetype, hero.maxHp, hasCostReduction, effectiveAscId);
                  const adaptedCost = getAdaptedSkillCost(skill, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
                    heroTier: hero.tier,
                    skillRank: getSkillSoulRank(hero.skillRanks, skill.id),
                  });
                  const costLabel = hpCost > 0 ? `${hpCost} HP` : `${adaptedCost} ${resourceUnitLabel}`;
                  const lineageBadges = getSkillLineageSynergyBadges(skill, hero.archetype);

                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border flex items-stretch overflow-hidden transition-colors ${
                        ascBlock.forbidden
                          ? 'bg-[#0D1017]/55 border-rose-500/25 text-[#94A3B8]'
                          : isEquipped
                            ? 'bg-[#2FB573]/15 border-[#2FB573]/60 text-[#F3F4F6]'
                            : 'bg-[#0D1017] hover:bg-[#141A26] border-white/10 text-[#C8D0DC]'
                      }`}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => openSkillCardModal(skill)}
                        onKeyDown={(e) => {
                          if (e.repeat) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSkillCardModal(skill);
                          }
                        }}
                        className={`flex-1 min-w-0 min-h-[54px] p-3 text-left flex items-center gap-2.5 cursor-pointer ${
                          isArchetypeLocked || ascBlock.forbidden ? 'opacity-65' : ''
                        }`}
                      >
                        <SkillTypeGlyph skill={skill} size="sm" ascensionId={effectiveAscId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-1.5">
                            <span className="truncate">{skill.name}</span>
                            <SkillAttackTypeBadge
                              skill={skill}
                              displayMode="tag"
                              className="px-1 py-0.5 text-[9px] font-mono font-semibold leading-none"
                              symbolClassName="w-3 h-2.5"
                            />
                          </div>
                          <div className="text-[11px] font-mono text-[#8892A0] truncate tabular-nums mt-0.5">
                            <span className={skillInfo.roleTextClass}>{formatSkillRoleAndCooldown(skill)}</span>
                            <span> · </span>
                            <span className={elVis.textClass}>{skillInfo.subtype}</span>
                            <span> · </span>
                            <span className="text-[#CBD5E1]">{skillInfo.scalingShortTag}</span>
                            <span> · </span>
                            <span className={hpCost > 0 ? 'text-red-300 font-semibold' : ''}>{costLabel}</span>
                            {lineageBadges.length > 0 && <span className={`font-semibold ${lineageTheme.text}`}> · ★</span>}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={atCap || isArchetypeLocked || ascBlock.forbidden}
                        title={ascBlock.forbidden ? ascBlock.reason : undefined}
                        onClick={() => onToggleActiveSkill(skill.id)}
                        className={`px-3 min-h-[54px] border-l border-white/10 text-[11px] font-mono font-bold flex items-center justify-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                          isArchetypeLocked || ascBlock.forbidden || atCap
                            ? 'bg-[#0B0E14] text-[#64748B] cursor-not-allowed'
                            : isEquipped
                              ? 'bg-[#2FB573]/20 hover:bg-red-950/40 text-[#2FB573] hover:text-red-300 cursor-pointer'
                              : 'bg-[#121722]/90 hover:bg-[#1D2638] text-[#F6E2B3] cursor-pointer'
                        }`}
                      >
                        {ascBlock.forbidden || isArchetypeLocked ? (
                          <PixelLockPadlockIcon className="w-3.5 h-3.5" />
                        ) : isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Set</span>
                          </>
                        ) : atCap ? (
                          <span>Full</span>
                        ) : (
                          <span>Equip</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5-Part Modular Spell & Skill Forge */}
          <CustomSpellForgeWorkbench hero={hero} onForgeCustomSpell={onForgeCustomSpell} />

          {/* Crafted Spells & Skills (Arcane Vellum & 5-Part Forge) */}
          <div className="bg-[#141822] border border-sky-400/25 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#7DD3FC]" />
                <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6]">
                  Crafted Spells &amp; Skills
                </h3>
              </div>
              <span className="text-xs font-mono text-[#7DD3FC] tabular-nums">
                {ownedCraftedSkills.length} Crafted · {(hero.arcaneVellum ?? 0).toLocaleString()} Vellum
              </span>
            </div>

            {ownedCraftedSkills.length === 0 ? (
              <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 text-center space-y-1">
                <p className="text-xs sm:text-sm font-medium text-[#C8D0DC]">
                  No crafted spells or skills inscribed yet.
                </p>
                <p className="text-[11px] text-[#8892A0]">
                  Collect scarce Damage Cores, Effect Stones, Inscriptions &amp; Catalysts across the world to forge custom spells and skills above, or spend Arcane Vellum in any Spell &amp; Skill Shop.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {ownedCraftedSkills.map((skill) => {
                  const isEquipped = (hero.equippedActiveSkillIds ?? []).includes(skill.id);
                  const ascBlock = isSkillForbiddenByAscension(skill, effectiveAscId, hero.archetype);
                  const atCap =
                    !isEquipped && (hero.equippedActiveSkillIds ?? []).length >= activeSlotCap;
                  const elVis = ELEMENT_VISUALS[skill.element];
                  const skillInfo = getSkillClassification(skill, effectiveAscId);
                  const hpCost = getSkillHpCost(skill, hero.archetype, hero.maxHp, hasCostReduction, effectiveAscId);
                  const adaptedCost = getAdaptedSkillCost(skill, hero.archetype, hasCostReduction, effectiveAscId, weaponSpellCostPct, {
                    heroTier: hero.tier,
                    skillRank: getSkillSoulRank(hero.skillRanks, skill.id),
                  });
                  const costLabel = hpCost > 0 ? `${hpCost} HP` : `${adaptedCost} ${resourceUnitLabel}`;

                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border flex items-stretch overflow-hidden transition-colors ${
                        ascBlock.forbidden
                          ? 'bg-[#0D1017]/55 border-rose-500/25 text-[#94A3B8]'
                          : isEquipped
                            ? 'bg-sky-500/15 border-sky-400/60 text-[#F3F4F6]'
                            : 'bg-[#0D1017] hover:bg-[#141A26] border-white/10 text-[#C8D0DC]'
                      }`}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => openSkillCardModal(skill)}
                        onKeyDown={(e) => {
                          if (e.repeat) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSkillCardModal(skill);
                          }
                        }}
                        className={`flex-1 min-w-0 min-h-[54px] p-3 text-left flex items-center gap-2.5 cursor-pointer ${
                          ascBlock.forbidden ? 'opacity-65' : ''
                        }`}
                      >
                        <SkillTypeGlyph skill={skill} size="sm" ascensionId={effectiveAscId} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-1.5">
                            <span className="truncate">{skill.name}</span>
                            <SkillAttackTypeBadge
                              skill={skill}
                              displayMode="tag"
                              className="px-1 py-0.5 text-[9px] font-mono font-semibold leading-none"
                              symbolClassName="w-3 h-2.5"
                            />
                          </div>
                          <div className="text-[11px] font-mono text-[#8892A0] truncate tabular-nums mt-0.5">
                            <span className={skillInfo.roleTextClass}>{formatSkillRoleAndCooldown(skill)}</span>
                            <span> · </span>
                            <span className={elVis.textClass}>{skillInfo.subtype}</span>
                            <span> · </span>
                            <span className="text-[#CBD5E1]">{skillInfo.scalingShortTag}</span>
                            <span> · </span>
                            <span className={hpCost > 0 ? 'text-red-300 font-semibold' : ''}>{costLabel}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={atCap || ascBlock.forbidden}
                        title={ascBlock.forbidden ? ascBlock.reason : undefined}
                        onClick={() => onToggleActiveSkill(skill.id)}
                        className={`px-3 min-h-[54px] border-l border-white/10 text-[11px] font-mono font-bold flex items-center justify-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                          ascBlock.forbidden || atCap
                            ? 'bg-[#0B0E14] text-[#64748B] cursor-not-allowed'
                            : isEquipped
                              ? 'bg-sky-500/20 hover:bg-red-950/40 text-sky-300 hover:text-red-300 cursor-pointer'
                              : 'bg-[#121722]/90 hover:bg-[#1D2638] text-[#F6E2B3] cursor-pointer'
                        }`}
                      >
                        {ascBlock.forbidden ? (
                          <PixelLockPadlockIcon className="w-3.5 h-3.5" />
                        ) : isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Set</span>
                          </>
                        ) : atCap ? (
                          <span>Full</span>
                        ) : (
                          <span>Equip</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {pendingShowcaseApply && onApplySkillLoadout && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="showcase-apply-confirm-title"
          onClick={() => setPendingShowcaseApply(null)}
        >
          <div
            className="w-full max-w-xl bg-[#141822] border border-[#D4A24C]/55 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div className="space-y-0.5">
                <p className="text-[11px] font-mono text-[#D4A24C]">
                  {pendingShowcaseApply.isClassSwitch ? 'Switch Lineage & Equip Showcase Loadout' : 'Replace Current Skill Bar'}
                </p>
                <h4 id="showcase-apply-confirm-title" className="text-base font-bold text-[#F6E2B3]">
                  Equip {CLASS_BASICS_PRIMERS[pendingShowcaseApply.archetype].classTitle}
                  {pendingShowcaseApply.ascensionName ? ` · ${pendingShowcaseApply.ascensionName}` : ''} Preset?
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPendingShowcaseApply(null)}
                aria-label="Cancel applying preset"
                className="w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/10 text-[#9AA4B2] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {pendingShowcaseApply.isClassSwitch
                ? `Switching to ${CLASS_BASICS_PRIMERS[pendingShowcaseApply.archetype].classTitle} keeps your current ${CLASS_BASICS_PRIMERS[hero.archetype].classTitle} skill bar and gear saved, and replaces the ${CLASS_BASICS_PRIMERS[pendingShowcaseApply.archetype].classTitle} bar with the "${pendingShowcaseApply.loadoutName}" preset.`
                : `Applying "${pendingShowcaseApply.loadoutName}" will replace your active ${CLASS_BASICS_PRIMERS[pendingShowcaseApply.archetype].classTitle} skill bar. Review the skills below before confirming.`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-white/10">
              <div className="space-y-1.5">
                <p className="text-[11px] font-mono text-[#8892A0]">
                  Current Bar ({pendingShowcaseApply.existingIds.length})
                </p>
                {pendingShowcaseApply.existingIds.length === 0 ? (
                  <p className="text-xs text-[#64748B] italic">Empty skill bar</p>
                ) : (
                  <ul className="space-y-1 text-xs text-[#9AA4B2]">
                    {pendingShowcaseApply.existingIds.map((id) => {
                      const s = skillLookup.get(id);
                      if (!s) return null;
                      const info = getSkillClassification(s, effectiveAscId);
                      return (
                        <li key={`prev-${id}`} className="flex items-center justify-between gap-2">
                          <span className="truncate">{s.name}</span>
                          <span className="text-[10px] font-mono text-[#64748B] shrink-0">
                            {info.subtype} · {info.scalingShortTag}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5 sm:border-l sm:border-white/10 sm:pl-4">
                <p className="text-[11px] font-mono text-emerald-300">
                  Incoming Showcase ({pendingShowcaseApply.incomingIds.length})
                </p>
                <ul className="space-y-1 text-xs text-[#F3F4F6]">
                  {pendingShowcaseApply.incomingIds.map((id) => {
                    const s = skillLookup.get(id);
                    if (!s) return null;
                    const incomingAsc =
                      pendingShowcaseApply.ascensionId ??
                      hero.classAscensions?.[pendingShowcaseApply.archetype] ??
                      null;
                    const info = getSkillClassification(s, incomingAsc);
                    return (
                      <li key={`next-${id}`} className="flex items-center justify-between gap-2">
                        <span className="truncate">{s.name}</span>
                        <span className="text-[10px] font-mono text-[#7DD3FC] shrink-0">
                          {info.subtype} · {info.scalingShortTag}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setPendingShowcaseApply(null)}
                className="min-h-[38px] px-4 py-2 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs font-semibold text-[#CBD5E1] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const req = pendingShowcaseApply;
                  setPendingShowcaseApply(null);
                  onApplySkillLoadout(
                    req.incomingIds,
                    req.isClassSwitch ? req.archetype : undefined,
                    req.ascensionId ?? undefined
                  );
                }}
                className="min-h-[38px] px-4 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E5B865] border border-[#F6E2B3]/60 text-xs font-bold text-[#0B0E14] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm &amp; Equip Loadout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectedCard && (
        <EncyclopaediaCardModal
          card={inspectedCard.card}
          primaryActionLabel={inspectedCard.primaryActionLabel}
          onPrimaryAction={inspectedCard.onPrimaryAction}
          returnLabel={inspectedCard.returnLabel}
          onReturn={inspectedCard.onReturn}
          onClose={() => setInspectedCard(null)}
        />
      )}
    </div>
  );
}
