import { useMemo, useState } from 'react';
import { BookOpen, Check, RotateCcw, Search, X } from '@/src/components/LucideIcons';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  ElementType,
  LINEAGE_THEME_CLASSES,
  SkillDefinition,
  formatSkillAllowedClasses,
  getActiveResourceUnitLabel,
  getActiveSkillSlotCap,
  getAdaptedSkillCost,
  getMaxUnlockedTier,
  getSkillLineageSynergyBadges,
  isSkillAllowedForClass,
} from '../data/classData';
import { CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import { BIOME_SPELL_SHOPS, SHOP_SKILLS } from '../data/shopSkillsData';
import { RARITY_CONFIG, computeHeroTotalStats, computeWeaponRuleBonuses } from '../data/lootData';
import { LINEAGE_PROFICIENCIES } from '../data/lineageData';
import { getEffectiveAscensionId, isSkillForbiddenByAscension } from '../data/ascensionData';
import {
  PET_ROLE_META,
  PET_TYPE_META,
  SHADOWMANCER_GHOST_PET_BUFF_PCT,
  canHeroUsePets,
  computePetCombatValues,
  getPetDisplayName,
  getShopPetsForCatalog,
} from '../data/petData';
import { getSpecCostReductionFraction } from '../data/specialisationData';
import { BIOMES, BiomeId } from '../data/worldData';
import { ClassAscensionId, HeroBuildState, PetDefinition } from '../types/game';
import {
  ELEMENT_VISUALS,
  ElementIcon,
  SkillAttackTypeBadge,
  SkillTypeGlyph,
  getSkillClassification,
} from '../utils/elementVisuals';
import { getSkillAttackTypeDisplay } from '../utils/skillTargeting';
import {
  ARCANE_VELLUM_NAME,
  CRAFTABLE_SPELLS,
  getCraftableSpellRecipe,
} from '../data/spellCraftingData';
import {
  PixelEncyclopaediaIcon,
  PixelGoldCoinIcon,
  PixelLockPadlockIcon,
  PixelPetIcon,
  PixelShieldGuardIcon,
  PixelStoreStallIcon,
  PixelSwordSlashIcon,
  PixelWandStaffIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { PixelSprite } from './PixelSprite';
import { SpriteKey } from '../utils/pixelSprites';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  CustomSpellForgeWorkbench,
  type CustomSpellForgeInput,
} from './CustomSpellForgeWorkbench';

export type VendorProvisionId =
  | 'cleansing_potion'
  | 'torch'
  | 'view_potion'
  | 'boss_rune'
  | 'health_potion'
  | 'firepike';

interface SpellShopViewProps {
  hero: HeroBuildState;
  currentBiomeId: BiomeId;
  onPurchaseSkill: (skillId: string) => void;
  onCraftSpell?: (skillId: string) => void;
  onForgeCustomSpell?: (input: CustomSpellForgeInput) => void;
  onToggleActiveSkill: (skillId: string) => void;
  onInspectSkill?: (skillId: string) => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
  onPurchaseProvision?: (provisionId: VendorProvisionId, goldCost: number) => void;
  onPurchasePet?: (petId: string) => void;
  onEquipPet?: (petId: string | null) => void;
}

function getPreviewResourceCost(
  skill: SkillDefinition,
  archetype: HeroBuildState['archetype'],
  costReductionFraction: number,
  ascId?: ClassAscensionId | null,
  weaponSpellCostPct = 0,
  heroTier = 1
): string {
  const isWardMage =
    archetype === 'blood_mage' &&
    (ascId === 'blood_mage_ward_mage' || ascId === 'blood_mage_reaver');
  if (!isWardMage && typeof skill.hpCostPct === 'number' && skill.hpCostPct > 0) {
    const pct = costReductionFraction > 0 ? skill.hpCostPct * (1 - costReductionFraction) : skill.hpCostPct;
    return `${Math.round(pct * 100)}% Max HP`;
  }
  const cost = getAdaptedSkillCost(skill, archetype, costReductionFraction, ascId, weaponSpellCostPct, {
    heroTier,
  });
  const unit = getActiveResourceUnitLabel(archetype, ascId);
  return `${cost} ${unit === 'Charges' && cost === 1 ? 'Chg' : unit}`;
}

const SHOP_ELEMENT_OPTIONS: Array<{ id: ElementType; label: string }> = [
  { id: 'physical', label: 'Physical' },
  { id: 'fire', label: 'Fire' },
  { id: 'water', label: 'Water' },
  { id: 'storm', label: 'Storm' },
  { id: 'wind', label: 'Wind' },
  { id: 'earth', label: 'Earth' },
  { id: 'blood', label: 'Blood' },
  { id: 'curse', label: 'Shadow' },
  { id: 'astral', label: 'Spectral' },
];

type ShopSortBy = 'default' | 'cost_asc' | 'cost_desc' | 'tier_asc' | 'unowned' | 'name_asc';

export function SpellShopView({
  hero,
  currentBiomeId,
  onPurchaseSkill,
  onCraftSpell,
  onForgeCustomSpell,
  onToggleActiveSkill,
  onInspectSkill,
  onOpenEncyclopaedia,
  onPurchaseProvision,
  onPurchasePet,
  onEquipPet,
}: SpellShopViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | 'spell' | 'skill' | 'summon' | 'craft' | 'pets'>('all');
  const [tierFilter, setTierFilter] = useState<number | 'all'>('all');
  const [classFilter, setClassFilter] = useState<'all' | 'universal' | ArchetypeId>('all');
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [sortBy, setSortBy] = useState<ShopSortBy>('default');
  const [searchQuery, setSearchQuery] = useState('');

  const biomeDef = BIOMES[currentBiomeId] ?? BIOMES.uk;
  const shopTheme = BIOME_SPELL_SHOPS[currentBiomeId] ?? BIOME_SPELL_SHOPS.uk;
  const ownedSet = useMemo(() => new Set(hero.purchasedSkillIds ?? []), [hero.purchasedSkillIds]);
  const craftedSet = useMemo(() => new Set(hero.craftedSpellIds ?? []), [hero.craftedSpellIds]);
  const ownedPetsSet = useMemo(() => new Set(hero.ownedPetIds ?? []), [hero.ownedPetIds]);
  const equippedSet = useMemo(() => new Set(hero.equippedActiveSkillIds ?? []), [hero.equippedActiveSkillIds]);
  const vellumBalance = hero.arcaneVellum ?? 0;

  const heroStats = useMemo(() => computeHeroTotalStats(hero), [hero]);
  const weaponSpellCostPct = useMemo(
    () => computeWeaponRuleBonuses(hero).spellCostModifierPct,
    [hero]
  );
  const lineageProf = LINEAGE_PROFICIENCIES[hero.archetype];
  const maxHeroWard = Math.max(
    25,
    Math.round(heroStats.maxHp * 0.45 * lineageProf.wardPotencyMultiplier) + heroStats.ward
  );

  const shopPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = getShopPetsForCatalog(currentBiomeId).filter((pet) => {
      if (tierFilter !== 'all' && pet.tier !== tierFilter) return false;
      if (elementFilter !== 'all' && pet.element !== elementFilter) return false;
      if (q) {
        const hay = [
          pet.name,
          pet.petType,
          pet.role,
          pet.rarity,
          pet.lore,
          pet.biome ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'default') return list;
    return [...list].sort((a, b) => {
      const aCost = a.shopPriceGold ?? 250;
      const bCost = b.shopPriceGold ?? 250;
      if (sortBy === 'cost_asc') return aCost - bCost || a.tier - b.tier;
      if (sortBy === 'cost_desc') return bCost - aCost || b.tier - a.tier;
      if (sortBy === 'tier_asc') return a.tier - b.tier || aCost - bCost;
      if (sortBy === 'unowned') {
        const aOwned = ownedPetsSet.has(a.id) ? 1 : 0;
        const bOwned = ownedPetsSet.has(b.id) ? 1 : 0;
        if (aOwned !== bOwned) return aOwned - bOwned;
        return a.tier - b.tier;
      }
      return a.name.localeCompare(b.name);
    });
  }, [currentBiomeId, tierFilter, elementFilter, searchQuery, sortBy, ownedPetsSet]);

  const zoneTiers = useMemo(() => {
    const list: number[] = [];
    for (let t = biomeDef.minTier; t <= biomeDef.maxTier; t++) {
      list.push(t);
    }
    return list;
  }, [biomeDef.minTier, biomeDef.maxTier]);

  const zoneSkills = useMemo(
    () =>
      SHOP_SKILLS.filter(
        (s) => s.tierUnlock >= biomeDef.minTier && s.tierUnlock <= biomeDef.maxTier
      ),
    [biomeDef.minTier, biomeDef.maxTier]
  );

  const filteredZoneSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = zoneSkills.filter((s) => {
      if (kindFilter === 'spell' && s.skillKind !== 'spell') return false;
      if (kindFilter === 'skill' && s.skillKind !== 'skill') return false;
      if (kindFilter === 'summon' && !s.summon) return false;
      if (classFilter === 'universal') {
        if (s.archetype !== 'universal') return false;
      } else if (classFilter !== 'all') {
        if (!isSkillAllowedForClass(s, classFilter)) return false;
      }
      if (
        elementFilter !== 'all' &&
        s.element !== elementFilter &&
        s.secondaryElement !== elementFilter
      ) {
        return false;
      }
      if (q) {
        const hay = [
          s.name,
          s.description,
          s.element,
          s.element === 'curse' ? 'shadow' : '',
          s.element === 'astral' ? 'spectral' : '',
          s.summon?.name ?? '',
          s.archetype === 'blood_mage' ? 'blood mage' : s.archetype,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'default') return list;
    return [...list].sort((a, b) => {
      const aCost = a.goldCost ?? 100;
      const bCost = b.goldCost ?? 100;
      if (sortBy === 'cost_asc') return aCost - bCost || a.name.localeCompare(b.name);
      if (sortBy === 'cost_desc') return bCost - aCost || a.name.localeCompare(b.name);
      if (sortBy === 'tier_asc') return a.tierUnlock - b.tierUnlock || aCost - bCost;
      if (sortBy === 'unowned') {
        const aOwned = ownedSet.has(a.id) ? 1 : 0;
        const bOwned = ownedSet.has(b.id) ? 1 : 0;
        if (aOwned !== bOwned) return aOwned - bOwned;
        return a.tierUnlock - b.tierUnlock || aCost - bCost;
      }
      return a.name.localeCompare(b.name);
    });
  }, [zoneSkills, kindFilter, classFilter, elementFilter, searchQuery, sortBy, ownedSet]);

  const filteredCraftSpells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CRAFTABLE_SPELLS.filter((s) => {
      if (tierFilter !== 'all' && s.tierUnlock !== tierFilter) return false;
      if (classFilter !== 'all' && classFilter !== 'universal') {
        if (!isSkillAllowedForClass(s, classFilter)) return false;
      }
      if (
        elementFilter !== 'all' &&
        s.element !== elementFilter &&
        s.secondaryElement !== elementFilter
      ) {
        return false;
      }
      if (q) {
        const attackType = getSkillAttackTypeDisplay(s);
        const hay = [
          s.name,
          s.description,
          s.element,
          s.secondaryElement ?? '',
          attackType.label,
          'craft',
          'vellum',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tierFilter, classFilter, elementFilter, searchQuery]);

  const hasActiveShopFilters =
    kindFilter !== 'all' ||
    tierFilter !== 'all' ||
    classFilter !== 'all' ||
    elementFilter !== 'all' ||
    sortBy !== 'default' ||
    searchQuery.trim() !== '';

  const resetShopFilters = () => {
    setKindFilter('all');
    setTierFilter('all');
    setClassFilter('all');
    setElementFilter('all');
    setSortBy('default');
    setSearchQuery('');
  };

  const ownedInZoneCount = useMemo(
    () => zoneSkills.filter((s) => ownedSet.has(s.id)).length,
    [zoneSkills, ownedSet]
  );

  const maxTier = Math.max(
    hero.tier,
    getMaxUnlockedTier(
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
    )
  );
  const activeSlotCap = getActiveSkillSlotCap(maxTier);
  const equippedCount = (hero.equippedActiveSkillIds ?? []).length;

  const tiersToDisplay =
    tierFilter === 'all' || !zoneTiers.includes(tierFilter) ? zoneTiers : [tierFilter];

  const renderOfferCard = (item: SkillDefinition) => {
    const isOwned = ownedSet.has(item.id);
    const isEquipped = equippedSet.has(item.id);
    const isAboveTier = false;
    const isArchetypeLocked = !isSkillAllowedForClass(item, hero.archetype);
    const allowedClassLabel = formatSkillAllowedClasses(item);
    const requiredArchLabel =
      item.archetype === 'blood_mage'
        ? 'Blood Mage'
        : item.archetype === 'sword_dancer'
        ? 'Sword-Dancer'
        : item.archetype !== 'universal'
        ? ARCHETYPE_TREES[item.archetype].title.split(' ')[0]
        : item.allowedArchetypes && item.allowedArchetypes.length > 0
        ? allowedClassLabel
        : '';
    const effectiveAscId = getEffectiveAscensionId(hero);
    const ascBlock = isSkillForbiddenByAscension(item, effectiveAscId, hero.archetype);
    const isLocked = isAboveTier || isArchetypeLocked || ascBlock.forbidden;
    const goldCost = item.goldCost ?? 100;
    const canAfford = hero.gold >= goldCost;
    const atSlotCap = !isEquipped && equippedCount >= activeSlotCap;
    const elVis = ELEMENT_VISUALS[item.element];
    const classification = getSkillClassification(item, effectiveAscId);
    const costReductionFraction = getSpecCostReductionFraction(hero);
    const lineageBadges = getSkillLineageSynergyBadges(item, hero.archetype);
    const lineageTheme = LINEAGE_THEME_CLASSES[hero.archetype];

    const quickTags: string[] = [];
    if (requiredArchLabel) {
      quickTags.push(`${requiredArchLabel} Affinity`);
    }
    if (lineageBadges.length > 0) quickTags.push(`★ ${lineageBadges[0]}`);
    if (item.summon) {
      quickTags.push(
        item.summon.permanentUntilSlain
          ? `Summons ${item.summon.name} (Permanent)`
          : `Summons ${item.summon.name}`
      );
    }
    if (item.summon?.auraStat) {
      quickTags.push(`+${item.summon.auraStat.pct}% ${item.summon.auraStat.stat.toUpperCase()} Aura`);
    }
    if (item.healPct) quickTags.push(`+${Math.round(item.healPct * 100)}% HP`);
    if (item.wardDamageAbsorbPct) {
      quickTags.push(
        item.channeledWardTurns
          ? `${item.channeledWardTurns}T Channeled · ${item.wardDamageAbsorbPct}% DMG Absorbed`
          : `${item.wardDamageAbsorbPct}% DMG Absorbed (${item.wardDurationTurns ?? 2}T)`
      );
    }
    if (item.wardGainPct) quickTags.push(`+${Math.round(item.wardGainPct * 100)}% Ward`);
    if (item.selfBuff === 'shadow_evade') quickTags.push('Evade');
    else if (item.selfBuff === 'ironwall' || item.selfBuff === 'eclipse_ward') quickTags.push('Guard');

    return (
      <div
        key={item.id}
        style={{
          borderColor: isOwned
            ? `${shopTheme.accentHex}88`
            : isLocked
            ? 'rgba(255, 255, 255, 0.06)'
            : 'rgba(255, 255, 255, 0.12)',
        }}
        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
          isLocked ? 'bg-[#171314]/75 opacity-75' : 'bg-[#221D1F]/95'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {item.summon ? (
                <div
                  title={`${classification.kindLabel} (Summon) · ${elVis.label} · ${classification.basis}`}
                  className={`relative w-9 h-9 rounded-xl ring-1 ring-teal-400/45 border flex items-center justify-center shrink-0 ${elVis.socketClass}`}
                >
                  <PixelSprite sprite={item.summon.sprite as SpriteKey} size={28} />
                  <span
                    aria-hidden="true"
                    className={`absolute w-4 h-4 -bottom-1 -right-1 rounded-full border flex items-center justify-center shadow-sm ${classification.roleBgClass}`}
                  >
                    <ElementIcon element={item.element} className="w-2.5 h-2.5" />
                  </span>
                </div>
              ) : (
                <SkillTypeGlyph skill={item} size="lg" ascensionId={effectiveAscId} />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">{item.name}</h4>
                  <SkillAttackTypeBadge
                    skill={item}
                    displayMode="label"
                    className="px-1.5 py-0.5 text-[9.5px] font-mono font-semibold leading-none"
                    symbolClassName="w-3.5 h-2.5"
                  />
                </div>
                <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums leading-snug break-words mt-0.5">
                  <span className={classification.roleTextClass}>{classification.kindLabel}</span>
                  {' · '}T{item.tierUnlock}{' · '}
                  <span className={elVis.textClass}>
                    {elVis.shortLabel}
                    {item.secondaryElement ? `+${ELEMENT_VISUALS[item.secondaryElement].shortLabel}` : ''}
                  </span>{' '}
                  ({classification.basis})
                </p>
              </div>
            </div>

            <span
              style={!isLocked ? { color: shopTheme.accentHex } : undefined}
              className={`text-[11px] font-mono tabular-nums shrink-0 ${
                item.hpCostPct &&
                !(
                  hero.archetype === 'blood_mage' &&
                  (effectiveAscId === 'blood_mage_ward_mage' || effectiveAscId === 'blood_mage_reaver')
                )
                  ? 'text-red-300 font-semibold'
                  : isLocked
                  ? 'text-[#8892A0]'
                  : ''
              }`}
            >
              {getPreviewResourceCost(item, hero.archetype, costReductionFraction, effectiveAscId, weaponSpellCostPct, hero.tier)}
            </span>
          </div>

          {ascBlock.forbidden && ascBlock.reason && (
            <p className="text-[11px] font-mono text-rose-300 leading-snug break-words">
              {ascBlock.reason}
            </p>
          )}
          {quickTags.length > 0 && (
            <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug break-words">
              <span className={lineageBadges.length > 0 ? lineageTheme.text : 'text-[#A3ACB9]'}>
                {quickTags.join(' · ')}
              </span>
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          {isOwned ? (
            <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
              <span
                style={{ color: shopTheme.accentHex }}
                className="text-xs font-mono font-semibold flex items-center gap-1 shrink-0"
              >
                <Check className="w-3.5 h-3.5" /> Owned
              </span>
              <button
                type="button"
                disabled={atSlotCap || isArchetypeLocked || ascBlock.forbidden}
                title={ascBlock.forbidden ? ascBlock.reason : undefined}
                onClick={() => onToggleActiveSkill(item.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  ascBlock.forbidden
                    ? 'bg-rose-950/35 text-rose-300/75 border border-rose-500/25 cursor-not-allowed'
                    : isEquipped
                    ? 'bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-[#E0F2FE] hover:bg-[#38BDF8]/30'
                    : isArchetypeLocked || atSlotCap
                    ? 'bg-[#181E2B] text-[#6B7280] border border-white/10 cursor-not-allowed'
                    : 'bg-[#1E2636] hover:bg-[#2A354B] text-[#F3F4F6] border border-white/15'
                }`}
              >
                {ascBlock.forbidden ? 'Blocked' : isEquipped
                  ? 'Equipped'
                  : isArchetypeLocked
                  ? `${requiredArchLabel} Only`
                  : atSlotCap
                  ? `Full (${equippedCount}/${activeSlotCap})`
                  : 'Equip'}
              </button>
            </div>
          ) : isLocked ? (
            <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-mono text-[#F87171] flex items-center gap-1 leading-tight break-words">
                <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                {isAboveTier ? `Tier ${item.tierUnlock} Req` : item.archetype !== 'universal' ? `${requiredArchLabel} Req` : 'Class Affinity Req'}
              </span>
              <span className="text-xs font-mono text-[#6B7280] tabular-nums shrink-0">
                {goldCost.toLocaleString()}g
              </span>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-mono tabular-nums text-[#D4A24C] flex items-center gap-1 shrink-0">
                <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                {goldCost.toLocaleString()}g
              </span>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onPurchaseSkill(item.id)}
                style={
                  canAfford
                    ? { backgroundColor: shopTheme.accentHex, color: '#091017' }
                    : undefined
                }
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-opacity whitespace-nowrap ${
                  canAfford
                    ? 'hover:opacity-90 shadow-md cursor-pointer'
                    : 'bg-[#181E2B] border border-white/10 text-[#6B7280] cursor-not-allowed'
                }`}
              >
                {canAfford ? 'Buy' : 'Low Gold'}
              </button>
            </div>
          )}

          {onInspectSkill && (
            <button
              type="button"
              onClick={() => onInspectSkill(item.id)}
              aria-label={`View ${item.name} details in Encyclopaedia`}
              title="View full skill details in Encyclopaedia"
              className="min-w-[38px] min-h-[38px] px-2 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/10 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 transition-colors"
            >
              <PixelEncyclopaediaIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Biome-Themed Shop Header Banner */}
      <div
        style={{
          background: shopTheme.panelGradient,
          borderColor: shopTheme.borderTint,
        }}
        className="rounded-2xl border p-4 sm:p-5 shadow-2xl space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl min-w-0">
            <div
              style={{ color: shopTheme.accentHex }}
              className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider"
            >
              <PixelStoreStallIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{biomeDef.countryLabel} Arcanum</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{shopTheme.sigilText}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#F3F4F6] text-balance">
              {shopTheme.shopName}
            </h2>
            <p style={{ color: shopTheme.secondaryHex }} className="text-xs font-medium">
              {shopTheme.keeperName} · {shopTheme.subtitle}
            </p>
            <p className="text-xs text-[#CBD5E1] italic hidden sm:block">{shopTheme.greeting}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="bg-[#0B0E14]/90 border border-white/15 rounded-xl px-3 py-2 text-center">
              <p className="text-[10px] font-mono uppercase text-[#9AA4B2]">Tier Cap</p>
              <p
                style={{ color: shopTheme.accentHex }}
                className="text-sm sm:text-base font-bold font-mono tabular-nums"
              >
                {`Tier ${hero.tier}`}
              </p>
            </div>

            <div className="bg-[#0B0E14]/90 border border-sky-400/40 rounded-xl px-3 py-2 text-center">
              <p className="text-[10px] font-mono uppercase text-[#9AA4B2]">Vellum</p>
              <p className="text-sm sm:text-base font-bold text-[#7DD3FC] font-mono tabular-nums">
                {vellumBalance.toLocaleString()}
              </p>
            </div>

            <div className="bg-[#0B0E14]/90 border border-[#D4A24C]/40 rounded-xl px-3 py-2 text-center">
              <p className="text-[10px] font-mono uppercase text-[#9AA4B2]">Gold</p>
              <p className="text-sm sm:text-base font-bold text-[#F6E2B3] font-mono tabular-nums">
                {hero.gold.toLocaleString()}g
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#CBD5E1]">
          <span>
            Owned {ownedInZoneCount}/{zoneSkills.length} · Loadout {equippedCount}/{activeSlotCap} ({ARCHETYPE_TREES[hero.archetype].title.split(' ')[0]})
          </span>
          <span className="text-[#9AA4B2] hidden sm:inline">
            Tap tome icon on any offering for full Encyclopaedia stats
          </span>
        </div>
      </div>

      {/* Regional Provisions, Cleansing Draughts & Field Exploration Stock */}
      {onPurchaseProvision && (
        <section className="bg-[#141822] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3]">
                Regional Provisions &amp; Field Exploration Stock
              </h3>
              <p className="text-xs text-[#9AA4B2]">
                Stock up on Cleansing Potions, 30-minute View Distance consumables, Boss Runes, and the Firepike.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'cleansing_potion' as VendorProvisionId,
                  name: 'Cleansing Potion',
                  sprite: 'item_cleansing_potion' as SpriteKey,
                  desc: 'Purges all negative combat debuffs (even while Stunned).',
                  ownedLabel: `Owned: ${hero.cleansingPotions ?? 0}`,
                  baseCost: 75,
                  alreadyUniqueOwned: false,
                },
                {
                  id: 'torch' as VendorProvisionId,
                  name: 'Exploration Torch',
                  sprite: 'item_torch' as SpriteKey,
                  desc: '+3% Fog of War & proximity View Distance for 30:00.',
                  ownedLabel: `Owned: ${hero.torches ?? 0}`,
                  baseCost: 45,
                  alreadyUniqueOwned: false,
                },
                {
                  id: 'view_potion' as VendorProvisionId,
                  name: 'View Distance Potion',
                  sprite: 'item_view_potion' as SpriteKey,
                  desc: '+20% Fog of War & proximity View Distance for 30:00.',
                  ownedLabel: `Owned: ${hero.viewDistancePotions ?? 0}`,
                  baseCost: 160,
                  alreadyUniqueOwned: false,
                },
                {
                  id: 'boss_rune' as VendorProvisionId,
                  name: 'Boss Summoning Rune',
                  sprite: 'item_boss_rune' as SpriteKey,
                  desc: 'Spend at any Act Summoning Pad to summon a zone Boss until killed (50% rewards, no Mythics).',
                  ownedLabel: `Owned: ${hero.bossRunes ?? 0}`,
                  baseCost: 240,
                  alreadyUniqueOwned: false,
                },
                {
                  id: 'health_potion' as VendorProvisionId,
                  name: 'Health Potion',
                  sprite: 'item_health_potion' as SpriteKey,
                  desc: 'Restores 42% of Maximum HP in combat or overworld.',
                  ownedLabel: `Owned: ${hero.potions}`,
                  baseCost: 40,
                  alreadyUniqueOwned: false,
                },
                {
                  id: 'firepike' as VendorProvisionId,
                  name: 'Firepike (Weapon)',
                  sprite: 'item_weapon_firepike' as SpriteKey,
                  desc: 'Passive +10% View Distance while equipped in Weapon slot.',
                  ownedLabel: (hero.lootInventory ?? []).some((i) => i.templateId === 'weapon_firepike')
                    ? 'In Equipment Bag'
                    : 'Not Owned',
                  baseCost: 220,
                  alreadyUniqueOwned: (hero.lootInventory ?? []).some(
                    (i) => i.templateId === 'weapon_firepike'
                  ),
                },
              ] as const
            ).map((prov) => {
              const cost = prov.baseCost;
              const canAfford = hero.gold >= cost;
              return (
                <div
                  key={prov.id}
                  className="rounded-xl border border-white/10 bg-[#0D1017]/95 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-[#141822] border border-white/15 flex items-center justify-center shrink-0">
                      <PixelSprite sprite={prov.sprite} size={26} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
                        <h4 className="text-xs sm:text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                          {prov.name}
                        </h4>
                        <span className="text-[10px] font-mono text-[#9AA4B2] shrink-0 tabular-nums">
                          {prov.ownedLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] mt-0.5 leading-snug">{prov.desc}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono tabular-nums text-[#D4A24C] flex items-center gap-1">
                      <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                      {cost.toLocaleString()}g
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {prov.id === 'firepike' && onOpenEncyclopaedia && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEncyclopaedia({
                              tab: 'weapons',
                              templateId: 'weapon_firepike',
                            })
                          }
                          title="View Firepike in Encyclopaedia"
                          aria-label="View Firepike in Encyclopaedia"
                          className="min-h-[36px] w-9 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/10 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        >
                          <PixelEncyclopaediaIcon className="w-4 h-4" />
                        </button>
                      )}
                      {prov.alreadyUniqueOwned ? (
                        <span className="text-xs font-mono font-semibold text-emerald-300 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseProvision(prov.id, cost)}
                          style={
                            canAfford
                              ? { backgroundColor: shopTheme.accentHex, color: '#091017' }
                              : undefined
                          }
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-opacity whitespace-nowrap ${
                            canAfford
                              ? 'hover:opacity-90 cursor-pointer'
                              : 'bg-[#181E2B] border border-white/10 text-[#6B7280] cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? 'Buy' : 'Low Gold'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Controls */}
      <div className="bg-[#141822] border border-white/10 rounded-xl p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shop spells, skills, summons..."
              aria-label="Search shop spells and skills"
              className="w-full min-h-[36px] pl-8 pr-8 py-1 rounded-lg bg-[#0D1017] border border-white/10 focus:border-[#38BDF8] focus:outline-none text-xs text-[#F3F4F6] placeholder-[#6B7280]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear shop search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8892A0] hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'all' | 'universal' | ArchetypeId)}
            aria-label="Filter shop offerings by class"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#38BDF8] focus:outline-none"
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
            value={elementFilter}
            onChange={(e) => setElementFilter(e.target.value as 'all' | ElementType)}
            aria-label="Filter shop offerings by element"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="all">All Elements</option>
            {SHOP_ELEMENT_OPTIONS.map((el) => (
              <option key={el.id} value={el.id}>
                {el.label}
              </option>
            ))}
          </select>

          <select
            value={tierFilter === 'all' ? 'all' : String(tierFilter)}
            onChange={(e) =>
              setTierFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter shop offerings by tier"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1] focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="all">All Tiers</option>
            {zoneTiers.map((t) => (
              <option key={t} value={t}>
                Tier {t}{t > hero.tier ? ' (Locked)' : ''}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ShopSortBy)}
            aria-label="Sort shop offerings"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#F6E2B3] focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="default">Sort By: Catalog Order</option>
            <option value="cost_asc">Sort By: Cost (Low → High)</option>
            <option value="cost_desc">Sort By: Cost (High → Low)</option>
            <option value="unowned">Sort By: Unowned First</option>
            <option value="tier_asc">Sort By: Tier (Low → High)</option>
            <option value="name_asc">Sort By: Name (A–Z)</option>
          </select>

          {hasActiveShopFilters && (
            <button
              type="button"
              onClick={resetShopFilters}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs font-medium text-[#F6E2B3] flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: 'All', icon: <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" /> },
                { id: 'spell', label: 'Spells', icon: <PixelWandStaffIcon className="w-3.5 h-3.5 shrink-0" /> },
                { id: 'skill', label: 'Skills', icon: <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" /> },
                { id: 'summon', label: 'Summons', icon: <PixelShieldGuardIcon className="w-3.5 h-3.5 shrink-0" /> },
                { id: 'craft', label: `Spell Crafting (${CRAFTABLE_SPELLS.length})`, icon: <BookOpen className="w-3.5 h-3.5 shrink-0" /> },
                { id: 'pets', label: `Pets (${shopPets.length})`, icon: <PixelPetIcon className="w-3.5 h-3.5" /> },
              ] as const
            ).map((f) => {
              const active = kindFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setKindFilter(f.id)}
                  style={
                    active
                      ? { backgroundColor: shopTheme.accentHex, color: '#091017' }
                      : undefined
                  }
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? ''
                      : 'bg-[#0D1017] border border-white/10 text-[#9AA4B2] hover:text-[#F3F4F6]'
                  }`}
                >
                  {f.icon}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5-Part Modular Spell & Skill Forge */}
      {kindFilter === 'craft' && (
        <CustomSpellForgeWorkbench hero={hero} onForgeCustomSpell={onForgeCustomSpell} />
      )}

      {/* Arcane Spell Crafting Grimoire (Dedicated Currency: Arcane Vellum) */}
      {(kindFilter === 'craft' || kindFilter === 'all') && (
        <section className="bg-[#141822] border border-sky-400/35 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#7DD3FC]">
                Arcane Spell Crafting · {ARCANE_VELLUM_NAME} Workbench
              </h3>
              <p className="text-xs text-[#9AA4B2]">
                Inscribe unique Chain, Blood, Wind, Multi-Hit &amp; Cleansing spells using{' '}
                <span className="text-[#7DD3FC] font-semibold">{ARCANE_VELLUM_NAME}</span> earned from combat victories and gear salvage.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {kindFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setKindFilter('craft')}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#FACC15]/15 hover:bg-[#FACC15]/25 border border-amber-400/45 text-xs font-semibold text-[#FDE68A] whitespace-nowrap cursor-pointer"
                >
                  Open 5-Part Forge
                </button>
              )}
              <span className="text-xs font-mono font-bold text-[#7DD3FC] bg-[#0B0E14] border border-sky-400/35 rounded-lg px-2.5 py-1 tabular-nums whitespace-nowrap">
                {vellumBalance.toLocaleString()} {ARCANE_VELLUM_NAME}
              </span>
            </div>
          </div>

          {filteredCraftSpells.length === 0 ? (
            <p className="text-xs text-[#9AA4B2] py-2">
              No crafted spell recipes match your current filters.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredCraftSpells.map((spell) => {
                const recipe = getCraftableSpellRecipe(spell.id);
                if (!recipe) return null;
                const isCrafted = craftedSet.has(spell.id);
                const isEquipped = equippedSet.has(spell.id);
                const isTierLocked = hero.tier < recipe.minTier;
                const canAffordVellum = vellumBalance >= recipe.vellumCost;
                const canAffordGold = hero.gold >= recipe.goldCost;
                const canCraft = !isCrafted && !isTierLocked && canAffordVellum && canAffordGold && Boolean(onCraftSpell);
                const atSlotCap = !isEquipped && equippedCount >= activeSlotCap;
                const effectiveAscId = getEffectiveAscensionId(hero);
                const ascBlock = isSkillForbiddenByAscension(spell, effectiveAscId, hero.archetype);
                const elVis = ELEMENT_VISUALS[spell.element];
                const classification = getSkillClassification(spell, effectiveAscId);
                const costReductionFraction = getSpecCostReductionFraction(hero);

                return (
                  <div
                    key={spell.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                      isCrafted
                        ? 'bg-[#12202E]/90 border-sky-400/55'
                        : isTierLocked
                          ? 'bg-[#171314]/75 border-white/10 opacity-75'
                          : 'bg-[#181D29]/95 border-white/15'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SkillTypeGlyph skill={spell} size="lg" ascensionId={effectiveAscId} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug break-words">
                                {spell.name}
                              </h4>
                              <SkillAttackTypeBadge
                                skill={spell}
                                displayMode="label"
                                className="px-1.5 py-0.5 text-[9.5px] font-mono font-semibold leading-none"
                                symbolClassName="w-3.5 h-2.5"
                              />
                            </div>
                            <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums leading-snug mt-0.5">
                              <span className="text-sky-300">{recipe.categoryLabel}</span>
                              {' · '}T{spell.tierUnlock}{' · '}
                              <span className={elVis.textClass}>
                                {elVis.shortLabel}
                                {spell.secondaryElement ? `+${ELEMENT_VISUALS[spell.secondaryElement].shortLabel}` : ''}
                              </span>{' '}
                              ({classification.basis})
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-[#7DD3FC] shrink-0">
                          {getPreviewResourceCost(spell, hero.archetype, costReductionFraction, effectiveAscId, weaponSpellCostPct, hero.tier)}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#CBD5E1] leading-snug">{spell.description}</p>
                      <p className="text-[10.5px] font-mono text-[#8892A0] leading-snug">{recipe.craftNote}</p>
                      {ascBlock.forbidden && ascBlock.reason && (
                        <p className="text-[11px] font-mono text-rose-300 leading-snug">{ascBlock.reason}</p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                      {isCrafted ? (
                        <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                          <span className="text-xs font-mono font-semibold text-sky-300 flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" /> Crafted
                          </span>
                          <button
                            type="button"
                            disabled={atSlotCap || ascBlock.forbidden}
                            title={ascBlock.forbidden ? ascBlock.reason : undefined}
                            onClick={() => onToggleActiveSkill(spell.id)}
                            className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              ascBlock.forbidden
                                ? 'bg-rose-950/35 text-rose-300/75 border border-rose-500/25 cursor-not-allowed'
                                : isEquipped
                                  ? 'bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-[#E0F2FE] hover:bg-[#38BDF8]/30 cursor-pointer'
                                  : atSlotCap
                                    ? 'bg-[#181E2B] text-[#6B7280] border border-white/10 cursor-not-allowed'
                                    : 'bg-[#1E2636] hover:bg-[#2A354B] text-[#F3F4F6] border border-white/15 cursor-pointer'
                            }`}
                          >
                            {ascBlock.forbidden
                              ? 'Blocked'
                              : isEquipped
                                ? 'Equipped'
                                : atSlotCap
                                  ? `Full (${equippedCount}/${activeSlotCap})`
                                  : 'Equip'}
                          </button>
                        </div>
                      ) : isTierLocked ? (
                        <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                          <span className="text-[11px] font-mono text-[#F87171] flex items-center gap-1">
                            <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                            Tier {recipe.minTier} Req
                          </span>
                          <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                            {recipe.vellumCost} Vellum · {recipe.goldCost.toLocaleString()}g
                          </span>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                          <span className="text-[11px] font-mono tabular-nums flex items-center gap-1.5 flex-wrap">
                            <span className={canAffordVellum ? 'text-[#7DD3FC] font-semibold' : 'text-rose-300'}>
                              {recipe.vellumCost} Vellum
                            </span>
                            <span className="text-[#64748B]">+</span>
                            <span className={canAffordGold ? 'text-[#D4A24C]' : 'text-rose-300'}>
                              {recipe.goldCost.toLocaleString()}g
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => onCraftSpell?.(spell.id)}
                            className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                              canCraft
                                ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#091017] cursor-pointer shadow-md'
                                : 'bg-[#181E2B] border border-white/10 text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            {!canAffordVellum
                              ? 'Low Vellum'
                              : !canAffordGold
                                ? 'Low Gold'
                                : 'Craft Spell'}
                          </button>
                        </div>
                      )}

                      {onInspectSkill && (
                        <button
                          type="button"
                          onClick={() => onInspectSkill(spell.id)}
                          aria-label={`View ${spell.name} details in Encyclopaedia`}
                          title="View full spell details in Encyclopaedia"
                          className="min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/10 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        >
                          <PixelEncyclopaediaIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Companion Pets Stock (Shown under Pets tab or when browsing regional pets in All) */}
      {(kindFilter === 'pets' || kindFilter === 'all') && shopPets.length > 0 && (
        <section className="bg-[#141822] border border-[#D4A24C]/35 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <PixelPetIcon className="w-5 h-5" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3]">
                  Companion Menagerie &amp; Spirit Pets
                </h3>
                <p className="text-xs text-[#9AA4B2]">
                  Adopt pets to share stats &amp; 8% Guard.
                  {!canHeroUsePets(hero.archetype) && (
                    <span className="text-teal-300 font-medium">
                      {' '}Summoners store pets for other classes.
                    </span>
                  )}
                </p>
              </div>
              {onOpenEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'companions_summons',
                      articleId: 'companion_roles_guard_share',
                    })
                  }
                  title="Open Companion Roles & Guard Share Guide in Encyclopaedia"
                  aria-label="Open Companion Roles & Guard Share Guide in Encyclopaedia"
                  className="w-7 h-7 rounded-md bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-[11px] font-mono text-[#CBD5E1] tabular-nums">
              {kindFilter === 'all'
                ? `${shopPets.filter((p) => p.biome === currentBiomeId).length} Regional Featured`
                : `${shopPets.length} Available`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(kindFilter === 'all'
              ? shopPets.filter((p) => p.biome === currentBiomeId)
              : shopPets
            ).map((pet: PetDefinition) => {
              const heroCanUsePets = canHeroUsePets(hero.archetype);
              const isOwned = ownedPetsSet.has(pet.id);
              const isEquipped = heroCanUsePets && hero.equippedPetId === pet.id;
              const isLockedTier = pet.tier > hero.tier;
              const cost = pet.shopPriceGold ?? 250;
              const canAfford = hero.gold >= cost;
              const rStyle = RARITY_CONFIG[pet.rarity];
              const tMeta = PET_TYPE_META[pet.petType];
              const vals = computePetCombatValues(pet, heroStats, maxHeroWard, hero.archetype);

              return (
                <div
                  key={pet.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                    isOwned
                      ? `${rStyle.borderClass} ${rStyle.bgClass}`
                      : isLockedTier
                        ? 'border-white/5 bg-[#171314]/75 opacity-75'
                        : `${rStyle.borderClass} bg-[#181B24]`
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-10 h-10 rounded-lg border ${rStyle.borderClass} bg-[#0B0E14] flex items-center justify-center shrink-0`}>
                          <PixelSprite sprite={pet.sprite} size={30} showAura={vals.synergyActive || pet.rarity === 'Legendary' || pet.rarity === 'Mythic'} />
                        </div>
                        <div className="min-w-0">
                          <h4 className={`text-sm font-bold leading-snug break-words ${rStyle.textClass}`}>
                            {isOwned ? getPetDisplayName(pet, hero.petCustomNames) : pet.name}
                          </h4>
                          <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums leading-snug break-words">
                            T{pet.tier} · {pet.rarity} · <span style={{ color: tMeta.accentHex }}>{tMeta.label}</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono tabular-nums text-sky-300 shrink-0">
                        BLK {vals.blockChancePct}%
                      </span>
                    </div>

                    <p className="text-[11px] font-mono text-[#CBD5E1] leading-snug tabular-nums">
                      {PET_ROLE_META[pet.role].label} · {vals.attackPowerPct}% Strike (~{vals.estimatedHitDamage})
                      {vals.auraBuff ? ` · +${vals.auraBuff.pct}% ${vals.auraBuff.stat.toUpperCase()}` : ''}
                      {vals.wardPerTurnAmount > 0 ? ` · +${vals.wardPerTurnAmount} Ward/T` : ''}
                      {vals.synergyActive ? ` · Shadowmancer +${SHADOWMANCER_GHOST_PET_BUFF_PCT}%` : ''}
                    </p>
                    <p className="text-[11px] text-[#8892A0] leading-snug">{pet.lore}</p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                      {isOwned ? (
                        <>
                          <span className="text-xs font-mono font-semibold text-emerald-300 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Owned
                          </span>
                          {onEquipPet && (
                            <button
                              type="button"
                              disabled={!heroCanUsePets && !isEquipped}
                              title={!heroCanUsePets ? 'Summoners (Warden) cannot equip companion pets' : undefined}
                              onClick={() => onEquipPet(isEquipped ? null : pet.id)}
                              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                                isEquipped
                                  ? 'bg-[#D4A24C]/25 border border-[#D4A24C] text-[#F6E2B3] cursor-pointer'
                                  : !heroCanUsePets
                                    ? 'bg-[#171A23] border border-white/10 text-[#6B7280] opacity-65 cursor-not-allowed'
                                    : 'bg-[#1E2636] hover:bg-[#2A354B] border border-white/15 text-[#F3F4F6] cursor-pointer'
                              }`}
                            >
                              {isEquipped ? 'Equipped' : !heroCanUsePets ? 'Summoner Locked' : 'Equip'}
                            </button>
                          )}
                        </>
                      ) : isLockedTier ? (
                        <>
                          <span className="text-[11px] font-mono text-[#F87171] flex items-center gap-1">
                            <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" /> Tier {pet.tier} Req
                          </span>
                          <span className="text-xs font-mono text-[#6B7280] tabular-nums">
                            {cost.toLocaleString()}g
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-mono tabular-nums text-[#D4A24C] flex items-center gap-1">
                            <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                            {cost.toLocaleString()}g
                          </span>
                          <button
                            type="button"
                            disabled={!canAfford || !onPurchasePet}
                            onClick={() => onPurchasePet?.(pet.id)}
                            style={
                              canAfford
                                ? { backgroundColor: shopTheme.accentHex, color: '#091017' }
                                : undefined
                            }
                            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                              canAfford
                                ? 'hover:opacity-90 cursor-pointer'
                                : 'bg-[#181E2B] border border-white/10 text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? 'Buy Pet' : 'Low Gold'}
                          </button>
                        </>
                      )}
                    </div>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEncyclopaedia({
                            tab: 'pets',
                            petId: pet.id,
                          })
                        }
                        title={`View ${pet.name} in Encyclopaedia`}
                        aria-label={`View ${pet.name} in Encyclopaedia`}
                        className="min-w-[34px] min-h-[34px] rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/10 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <PixelEncyclopaediaIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier Sections (Hidden when browsing Pets-only or Craft-only tab) */}
      {kindFilter !== 'pets' && kindFilter !== 'craft' && (
      <div className="space-y-4 sm:space-y-5">
        {tiersToDisplay.every(
          (tierNum) => filteredZoneSkills.filter((s) => s.tierUnlock === tierNum).length === 0
        ) ? (
          <div className="bg-[#141822] border border-white/10 rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-[#F6E2B3]">
              No shop offerings match your current filters.
            </p>
            <button
              type="button"
              onClick={resetShopFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#38BDF8] text-[#091017] text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          tiersToDisplay.map((tierNum) => {
            const isTierRestricted = tierNum > hero.tier;
            const tierItems = filteredZoneSkills.filter((s) => s.tierUnlock === tierNum);
            if (tierItems.length === 0) return null;

            const tierSpells = tierItems.filter((s) => s.skillKind === 'spell');
            const tierSkills = tierItems.filter((s) => s.skillKind === 'skill');

            return (
              <section
                key={tierNum}
                style={{
                  borderColor: isTierRestricted ? 'rgba(255,255,255,0.08)' : shopTheme.borderTint,
                }}
                className="bg-[#141822] border rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    {isTierRestricted ? (
                      <PixelLockPadlockIcon className="w-4 h-4 shrink-0" />
                    ) : (
                      <PixelShieldGuardIcon className="w-4 h-4 shrink-0" />
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6]">
                      Tier {tierNum} Stock
                    </h3>
                    <span className="text-[11px] font-mono text-[#8892A0]">
                      · {tierSpells.length}S / {tierSkills.length}M
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-mono font-semibold ${
                      isTierRestricted ? 'text-[#F87171]' : 'text-[#34D399]'
                    }`}
                  >
                    {isTierRestricted ? `Locked (T${tierNum})` : 'Available'}
                  </span>
                </div>

                {tierSpells.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#7DD3FC] flex items-center gap-1.5">
                      <PixelWandStaffIcon className="w-3.5 h-3.5 shrink-0" /> Arcane Spells ({tierSpells.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {tierSpells.map(renderOfferCard)}
                    </div>
                  </div>
                )}

                {tierSkills.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#F6E2B3] flex items-center gap-1.5">
                      <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" /> Martial Skills ({tierSkills.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {tierSkills.map(renderOfferCard)}
                    </div>
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>
      )}
    </div>
  );
}
