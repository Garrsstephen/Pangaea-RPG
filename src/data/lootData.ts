import {
  ClassAscensionId,
  DruidFormId,
  EquipmentSlot,
  HeroBuildState,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
  LootStatTemplate,
  RaidIntensity,
  SpellCraftPartId,
  WeaponHandedness,
} from '../types/game';
import { rollSpellCraftPartDrops } from './spellCraftingData';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  computeArchetypeBaseStatsAtProgression,
} from './classData';
import { computeGuardDefenseScaling } from './combatTaxonomy';
import { applyLineageStatBoosts, LINEAGE_PROFICIENCIES } from './lineageData';
import { canHeroUsePets, getPetById, isShadowmancerGhostSynergy, SHADOWMANCER_GHOST_PET_BUFF_PCT } from './petData';
import { buildRevisedLootCatalog } from './lootCatalogBuilder';
import { getEquippedSpecialisation, hasSpecCombatEffect } from './specialisationData';
import { STONEHENGE_DUNGEON_LOOT_POOL } from './dungeonData';
import {
  computeObeliskPassiveBonuses,
  getActiveShrineRemainingSec,
} from './explorationGauntletData';
import { computeActiveRealmShrineBonuses } from './realmShrinesData';
import {
  LocalForgeEndgameSave,
  SalvageMaterialId,
  computeEquippedRegionalSets,
  computeSocketedRuneBonuses,
  computeStrongholdBonuses,
  getDeterministicRarityRollPct,
  rollRarityRollPct,
} from './forgeEndgameData';
import { computeEquippedZoneSets } from './zoneSetsData';
import {
  COMPLETE_MYTHIC_ROSTER_176,
  LEGACY_MYTHIC_TEMPLATE_ALIASES,
  MYTHIC_ROSTER_160,
  ULTRA_MYTHIC_ROSTER_16,
} from './mythicRosterData';
import {
  computeAscensionMasteryBonuses,
  getUltraMythicAwakeningRank,
  getUltraMythicPerkMultiplier,
} from './endgameMasteryData';
import {
  computeEquippedAffixBonuses,
  rollProceduralAffixesForItem,
} from './affixCraftingData';
import { computeAstralLoomBonuses } from './zodiacAstralLoomData';
import type { ZodiacFlatStats } from './zodiacConstellationData';
import {
  IMMORTAL_LOOT_TEMPLATES,
  getImmortalLootBundle,
  rollImmortalReckoningRewards,
} from './immortalLootData';
import { ENCOUNTER_MYTHIC_TEMPLATES } from './encounterMythicTemplates';
import {
  MYTHIC_UNIQUE_DEF_MAP,
  MYTHIC_UNIQUE_ITEM_DEFS,
  MYTHIC_UNIQUE_LOOT_TEMPLATES,
  getEquippedMythicUniqueFlags,
  hasMythicUniqueEquipped,
} from './mythicUniquesData';
import {
  ENEMY_LORE_LOOT_TABLE_MAP,
  ENEMY_LORE_LOOT_TEMPLATES,
} from './enemyLoreLootRegistry';
import {
  DROP_RARITY_CASCADE_PROBABILITIES,
  DROP_RARITY_LABELS,
  DROP_RARITY_ORDER,
  ENEMY_LOOT_TABLE_OVERRIDES,
  EVENT_LOOT_TABLE_OVERRIDES,
  UNIFIED_TIER_LOOT_TABLES,
  ZONE_LOOT_TABLE_OVERRIDES,
  classifyEnemyLootTier,
  fromPangaeaLootRarity,
  getDropRarityRank,
  resolveEncounterDropPools,
  resolveUnifiedEncounterLoot,
  rollCascadeDropRarity,
  selectItemWithStepDownFallback,
  toPangaeaLootRarity,
  type DropRarityTier,
  type EncounterLootContext,
  type EnemyLootTableOverride,
  type EnemyLootTier,
  type EventLootTableOverride,
  type ResolvedEncounterDropPools,
  type SelectedEncounterDrop,
  type TierLootTableConfig,
  type TierMaterialDropConfig,
  type UnifiedConsumableDrops,
  type UnifiedLootResolution,
  type UnifiedLootRollAuditEntry,
  type ZoneLootTableOverride,
} from './unifiedLootSystem';
import type { BiomeId } from './worldData';

export {
  getImmortalLootBundle,
  rollImmortalReckoningRewards,
  ENCOUNTER_MYTHIC_TEMPLATES,
  MYTHIC_UNIQUE_ITEM_DEFS,
  MYTHIC_UNIQUE_DEF_MAP,
  MYTHIC_UNIQUE_LOOT_TEMPLATES,
  getEquippedMythicUniqueFlags,
  hasMythicUniqueEquipped,
  ENEMY_LORE_LOOT_TEMPLATES,
  ENEMY_LORE_LOOT_TABLE_MAP,
  DROP_RARITY_CASCADE_PROBABILITIES,
  DROP_RARITY_LABELS,
  DROP_RARITY_ORDER,
  ENEMY_LOOT_TABLE_OVERRIDES,
  EVENT_LOOT_TABLE_OVERRIDES,
  UNIFIED_TIER_LOOT_TABLES,
  ZONE_LOOT_TABLE_OVERRIDES,
  classifyEnemyLootTier,
  fromPangaeaLootRarity,
  getDropRarityRank,
  resolveEncounterDropPools,
  resolveUnifiedEncounterLoot,
  rollCascadeDropRarity,
  selectItemWithStepDownFallback,
  toPangaeaLootRarity,
};
export type {
  DropRarityTier,
  EncounterLootContext,
  EnemyLootTableOverride,
  EnemyLootTier,
  EventLootTableOverride,
  ResolvedEncounterDropPools,
  SelectedEncounterDrop,
  TierLootTableConfig,
  TierMaterialDropConfig,
  UnifiedConsumableDrops,
  UnifiedLootResolution,
  UnifiedLootRollAuditEntry,
  ZoneLootTableOverride,
};

export function computeSoulMultiplier(hero: HeroBuildState): number {
  const equippedInstanceIds = Object.values(hero.equippedSlots ?? {});
  const hasHadesScythe = hero.lootInventory.some(
    (inst) =>
      equippedInstanceIds.includes(inst.instanceId) &&
      (inst.templateId === 'scythe_of_underworld_king' || inst.templateId.includes('hades'))
  );
  return hasHadesScythe ? 3.0 : 1.0;
}

// =============================================================================
// CHARACTER EQUIPMENT SLOTS, RARITY TIERS & SCALING LOOT POOL
// =============================================================================

export const EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
];

export const RARITY_ORDER: LootRarity[] = [
  'Basic',
  'Standard',
  'Advanced',
  'Legendary',
  'Ornate',
  'Mythic',
];

export const RARITY_CONFIG: Record<
  LootRarity,
  {
    label: LootRarity;
    textClass: string;
    borderClass: string;
    bgClass: string;
    hex: string;
    multiplier: number;
    salvageGold: number;
  }
> = {
  Basic: {
    label: 'Basic',
    textClass: 'text-white',
    borderClass: 'border-white/25',
    bgClass: 'bg-white/5',
    hex: '#FFFFFF',
    multiplier: 1.0,
    salvageGold: 12,
  },
  Standard: {
    label: 'Standard',
    textClass: 'text-green-400',
    borderClass: 'border-green-400/40',
    bgClass: 'bg-green-500/10',
    hex: '#4ADE80',
    multiplier: 1.28,
    salvageGold: 28,
  },
  Advanced: {
    label: 'Advanced',
    textClass: 'text-blue-400',
    borderClass: 'border-blue-400/45',
    bgClass: 'bg-blue-500/10',
    hex: '#60A5FA',
    multiplier: 1.6,
    salvageGold: 55,
  },
  Legendary: {
    label: 'Legendary',
    textClass: 'text-purple-400',
    borderClass: 'border-purple-400/50',
    bgClass: 'bg-purple-500/10',
    hex: '#C084FC',
    multiplier: 2.05,
    salvageGold: 110,
  },
  Ornate: {
    label: 'Ornate',
    textClass: 'text-red-400',
    borderClass: 'border-red-400/55',
    bgClass: 'bg-red-500/10',
    hex: '#F87171',
    multiplier: 2.55,
    salvageGold: 220,
  },
  Mythic: {
    label: 'Mythic',
    textClass: 'text-amber-400',
    borderClass: 'border-amber-400/75',
    bgClass: 'bg-amber-500/12',
    hex: '#FBBF24',
    multiplier: 3.35,
    salvageGold: 0,
  },
};

export interface LootRarityDisplayStyle {
  label: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
  hex: string;
  isUltraMythic: boolean;
  isMythicUnique?: boolean;
}

export const ULTRA_MYTHIC_STYLE: LootRarityDisplayStyle = {
  label: 'Ultra-Mythic',
  textClass: 'text-rose-gold',
  borderClass: 'border-[#E5988E]/80',
  bgClass: 'bg-[#E5988E]/12',
  hex: '#E8A49A',
  isUltraMythic: true,
};

export const MYTHIC_UNIQUE_STYLE: LootRarityDisplayStyle = {
  label: 'Mythic Unique',
  textClass: 'text-amber-200',
  borderClass: 'border-rose-400/80',
  bgClass: 'bg-gradient-to-r from-amber-500/15 to-rose-500/15',
  hex: '#FBBF24',
  isUltraMythic: false,
  isMythicUnique: true,
};

export function isUltraMythicItem(
  template?: Pick<LootItemTemplate, 'rarity' | 'isUltraMythic'> | null
): boolean {
  return Boolean(template && template.rarity === 'Mythic' && template.isUltraMythic);
}

export function isMythicUniqueItem(
  template?: Pick<LootItemTemplate, 'isMythicUnique' | 'mythicUniqueId'> | null
): boolean {
  return Boolean(template && (template.isMythicUnique || template.mythicUniqueId));
}

export function getLootRarityDisplay(
  templateOrRarity:
    | Pick<LootItemTemplate, 'rarity' | 'isUltraMythic' | 'isMythicUnique' | 'mythicUniqueId'>
    | LootRarity
    | undefined
): LootRarityDisplayStyle {
  if (!templateOrRarity) {
    return { ...RARITY_CONFIG.Basic, isUltraMythic: false };
  }
  if (typeof templateOrRarity === 'string') {
    return { ...RARITY_CONFIG[templateOrRarity], isUltraMythic: false };
  }
  if (isMythicUniqueItem(templateOrRarity)) {
    return MYTHIC_UNIQUE_STYLE;
  }
  if (isUltraMythicItem(templateOrRarity)) {
    return ULTRA_MYTHIC_STYLE;
  }
  return { ...RARITY_CONFIG[templateOrRarity.rarity], isUltraMythic: false };
}

const LEGACY_EQUIPMENT_LOOT_POOL: LootItemTemplate[] = [
  // --- BASIC (White) ---
  {
    templateId: 'basic_copper_khopesh',
    name: 'Copper Khopesh',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'sword_dancer'],
    icon: 'item_basic_copper_khopesh',
    lore: 'Cast in early Eridu smithies for river-patrol phalanx troops and desert duelists.',
    baseStats: { atk: 10, mag: 0, def: 2, spd: 1, crit: 2 },
  },
  {
    templateId: 'basic_cedar_wand',
    name: 'Cedar Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Basic',
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_basic_cedar_wand',
    lore: 'Carved 1-handed cuneiform ash-wand tipped with temple copper wire; channels pure Magic while leaving the Off-Hand free.',
    baseStats: { atk: 0, mag: 11, def: 1, spd: 3, crit: 3 },
  },
  {
    templateId: 'std_lapis_wand',
    name: 'Lapis Runewand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Standard',
    minTier: 2,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_std_lapis_wand',
    lore: 'Compact 1-handed lapis-and-bronze casting wand inset with an emerald prism; grants pure Magic with zero Attack bleed.',
    baseStats: { atk: 0, mag: 17, def: 2, spd: 5, crit: 4 },
  },
  {
    templateId: 'adv_astral_wand',
    name: 'Starlight Sapphire Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Advanced',
    minTier: 4,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_adv_astral_wand',
    lore: 'Twin-pronged silver 1-handed wand channeling celestial sapphire resonance for Omnimancers and arcane hybrids.',
    baseStats: { atk: 0, mag: 24, def: 3, spd: 7, crit: 6 },
  },
  {
    templateId: 'leg_amethyst_wand',
    name: 'Sovereign Amethyst Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_leg_amethyst_wand',
    lore: 'Gilded 1-handed arcane spire crowned with an imperial amethyst prism that focuses high-tier elemental triads.',
    baseStats: { atk: 0, mag: 32, def: 4, spd: 9, crit: 8, resBonus: 5 },
  },
  {
    templateId: 'orn_solar_wand',
    name: 'Sunforged Ruby Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_orn_solar_wand',
    lore: 'Ornate 1-handed sun-gold wand bearing a radiant ruby focus; maximizes spell potency alongside an Off-Hand Tome or Orb.',
    baseStats: { atk: 0, mag: 42, def: 5, spd: 11, crit: 10, resBonus: 8 },
  },
  {
    templateId: 'mythic_omnimancer_triad_wand',
    name: 'Triad Prism Wand of Pangaea',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'wand',
    rarity: 'Mythic',
    minTier: 9,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_mythic_omnimancer_wand',
    lore: 'Obsidian-and-gold 1-handed Mythic wand forged in the Pale Bastion to weave Fire, Storm, and Frost conduits simultaneously.',
    baseStats: { atk: 0, mag: 54, def: 8, spd: 14, crit: 12, resBonus: 12 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Triad Conduit Focus',
      description: '1H Wand Mastery: Elemental spells echo for +22% bonus Magic power while preserving synergy primers.',
    },
    mythicMod: {
      elementBonus: 'astral',
      bonusPct: 22,
      mageKeepSynergyPrimer: true,
      mageMultiElementEchoPct: 22,
    },
  },
  {
    templateId: 'basic_flint_dirk',
    name: 'Flint Dirk',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['rogue'],
    icon: 'item_basic_flint_dirk',
    lore: 'Razor-edged desert flint dagger balanced for quick ambushes.',
    baseStats: { atk: 8, mag: 0, def: 0, spd: 5, crit: 5 },
  },
  {
    templateId: 'basic_oak_totem_staff',
    name: 'Oak Crook',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Basic',
    allowedClasses: ['warden'],
    icon: 'item_basic_cedar_wand',
    lore: 'Gnarled bog-oak shepherd staff carved with beast-binding runes.',
    baseStats: { atk: 0, mag: 12, def: 3, spd: 2, crit: 3, hpBonus: 16 },
  },
  {
    templateId: 'basic_umbral_dirk',
    name: 'Shadow Athame',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['shadowmancer'],
    icon: 'item_basic_flint_dirk',
    lore: 'Runed twilight-iron dagger balanced for swift strikes and combo generation.',
    baseStats: { atk: 10, mag: 0, def: 1, spd: 4, crit: 5 },
  },
  {
    templateId: 'basic_iron_shortsword',
    name: 'Bronze Blade',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_flint_dirk',
    lore: 'Balanced off-hand or main-hand bronze parrying sword carried by caravan scouts of all disciplines.',
    baseStats: { atk: 9, mag: 0, def: 2, spd: 4, crit: 4, hpBonus: 8 },
  },
  {
    templateId: 'basic_ash_quarterstaff',
    name: 'Ash Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Basic',
    allowedClasses: ['monk'],
    icon: 'item_hearth_shard_staff',
    lore: 'Two-handed fire-hardened ash quarterstaff balanced for Monk stance transitions and sweeping chi strikes (+25% Monk proficiency).',
    baseStats: { atk: 12, mag: 6, def: 4, spd: 6, crit: 6, hpBonus: 14 },
  },
  {
    templateId: 'std_ironwood_quarterstaff',
    name: 'Ironwood Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Standard',
    allowedClasses: ['monk'],
    icon: 'item_adv_agni_censer_staff',
    lore: 'Copper-ferruled ironwood quarterstaff humming with rhythmic wind-chi (+25% Monk proficiency).',
    baseStats: { atk: 18, mag: 9, def: 6, spd: 8, crit: 8, hpBonus: 22 },
  },
  {
    templateId: 'adv_storm_bamboo_quarterstaff',
    name: 'Bamboo Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Advanced',
    allowedClasses: ['monk'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Lightning-struck mountain bamboo bound in storm-bronze rings (+25% Monk proficiency).',
    baseStats: { atk: 24, mag: 14, def: 8, spd: 12, crit: 12, hpBonus: 32 },
  },
  {
    templateId: 'leg_vajra_ash_quarterstaff',
    name: 'Vajra Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Legendary',
    allowedClasses: ['monk'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Sacred monastic quarterstaff tipped with twin brass vajra prongs (+25% Monk proficiency).',
    baseStats: { atk: 32, mag: 20, def: 12, spd: 15, crit: 15, hpBonus: 48 },
  },
  {
    templateId: 'orn_nirvana_lotus_quarterstaff',
    name: 'Lotus Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Ornate',
    allowedClasses: ['monk'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Enlightened sifu quarterstaff radiating astral-storm chi along every strike (+25% Monk proficiency).',
    baseStats: { atk: 42, mag: 28, def: 16, spd: 19, crit: 18, hpBonus: 65 },
  },
  {
    templateId: 'basic_desert_scimitar',
    name: 'Sand Scimitar',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['sword_dancer', 'warrior', 'rogue'],
    icon: 'item_basic_copper_khopesh',
    lore: 'Graceful curved desert scimitar balanced for Sword-Dancer feints and Shehai resonance (+25% Sword proficiency).',
    baseStats: { atk: 10, mag: 7, def: 2, spd: 6, crit: 5, hpBonus: 10 },
  },
  {
    templateId: 'std_desert_shamshir',
    name: 'Starlight Shamshir',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Standard',
    allowedClasses: ['sword_dancer', 'warrior'],
    icon: 'item_std_obsidian_macana',
    lore: 'Crescent-edged desert sabre etched with astral star-tracks (+25% Sword proficiency).',
    baseStats: { atk: 15, mag: 12, def: 4, spd: 9, crit: 7, hpBonus: 18 },
  },
  {
    templateId: 'adv_astral_tulwar',
    name: 'Astral Tulwar',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Advanced',
    allowedClasses: ['sword_dancer'],
    icon: 'item_adv_serpent_kukri',
    lore: 'Singing steel tulwar tuned to resonate with orbiting Spirit Blades (+25% Sword proficiency).',
    baseStats: { atk: 22, mag: 19, def: 6, spd: 12, crit: 11, hpBonus: 28 },
  },
  {
    templateId: 'leg_eclipse_khopesh',
    name: 'Eclipse Khopesh',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    allowedClasses: ['sword_dancer'],
    icon: 'item_greece_kopis',
    lore: 'Moon-silvered duelist khopesh forged for desert Blade-Dancers and Eclipse masters (+25% Sword proficiency).',
    baseStats: { atk: 30, mag: 27, def: 10, spd: 16, crit: 15, hpBonus: 42 },
  },
  {
    templateId: 'orn_ansei_shehai_blade',
    name: 'Ansei Sword',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    allowedClasses: ['sword_dancer'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Legendary star-forged sword crystalline enough to channel a Saint of the Sword’s Soul-Forged Edge (+25% Sword proficiency).',
    baseStats: { atk: 40, mag: 38, def: 14, spd: 21, crit: 19, hpBonus: 58 },
  },
  {
    templateId: 'weapon_firepike',
    name: 'Firepike',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Standard',
    minTier: 1,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'monk', 'sword_dancer'],
    icon: 'item_weapon_firepike',
    lore: 'Two-handed bronze-socketed watchman’s pike crowned with an oil-fed beacon cage that illuminates distant fog and ambush trails (+10% View Distance).',
    baseStats: { atk: 16, mag: 12, def: 4, spd: 3, crit: 5, viewDistanceBonusPct: 10 },
  },
  {
    templateId: 'basic_reed_buckler',
    name: 'Reed Buckler',
    slot: 'Off-Hand',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'rogue', 'warden', 'monk', 'sword_dancer'],
    icon: 'item_basic_reed_buckler',
    lore: 'Light marsh-reed frame bound with bitumen tar.',
    baseStats: { atk: 1, mag: 1, def: 6, spd: 2, crit: 1 },
  },
  // --- BOWS (1-HANDED), QUIVERS (OFF-HAND) & CROSSBOWS (2-HANDED) ACROSS TIERS ---
  {
    templateId: 'basic_hunter_bow',
    name: 'Ash Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Basic',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_basic_hunter_bow',
    lore: '1-Handed sinew-backed ash hunting bow designed to pair with an Off-Hand quiver (+25% Rogue proficiency).',
    baseStats: { atk: 8, mag: 2, def: 1, spd: 6, crit: 6 },
  },
  {
    templateId: 'std_recurve_bow',
    name: 'Recurve Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Standard',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_std_recurve_bow',
    lore: '1-Handed horn-laminated nomad recurve built for rapid mounted volleys and quiver synergy.',
    baseStats: { atk: 14, mag: 3, def: 2, spd: 9, crit: 9, hpBonus: 14 },
  },
  {
    templateId: 'adv_composite_bow',
    name: 'Composite Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Advanced',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_adv_composite_bow',
    lore: '1-Handed bronze-tipped war bow capable of punching through chariot shields when paired with barbed arrows.',
    baseStats: { atk: 21, mag: 5, def: 4, spd: 12, crit: 13, hpBonus: 24 },
  },
  {
    templateId: 'leg_shadow_warbow',
    name: 'Shadow Warbow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Legendary',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_leg_shadow_warbow',
    lore: '1-Handed obsidian-limb war-bow whose bowstring hums silently across nocturnal ambush lanes.',
    baseStats: { atk: 29, mag: 9, def: 6, spd: 17, crit: 17, hpBonus: 36 },
  },
  {
    templateId: 'orn_astral_runebow',
    name: 'Meridian Runebow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Ornate',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_runebow',
    lore: '1-Handed star-metal bow inlaid with astral string-runes that turns quiver arrows into meteors.',
    baseStats: { atk: 39, mag: 14, def: 8, spd: 22, crit: 21, hpBonus: 50 },
  },
  {
    templateId: 'basic_leather_quiver',
    name: 'Leather Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Basic',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_basic_leather_quiver',
    lore: 'Off-Hand leather quiver stocked with ash-shaft hunting arrows; empowers 1H Bow strikes.',
    baseStats: { atk: 3, mag: 1, def: 2, spd: 4, crit: 4 },
  },
  {
    templateId: 'std_barbed_quiver',
    name: 'Barbed Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Standard',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_std_barbed_quiver',
    lore: 'Off-Hand horse-hair quiver carrying broadhead barbed shafts for deep lacerating Bow volleys.',
    baseStats: { atk: 6, mag: 2, def: 4, spd: 6, crit: 7, hpBonus: 10 },
  },
  {
    templateId: 'adv_venom_quiver',
    name: 'Venom Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Advanced',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_adv_venom_quiver',
    lore: 'Off-Hand emerald-lacquered quiver steeped in viper toxin to coat every arrow nocked by a 1H Bow.',
    baseStats: { atk: 10, mag: 4, def: 6, spd: 9, crit: 10, hpBonus: 18 },
  },
  {
    templateId: 'leg_gilded_quiver',
    name: 'Crimson Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Legendary',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_leg_gilded_quiver',
    lore: 'Off-Hand brass-bound crimson war-quiver accelerating draw cadence and armor-piercing Bow crits.',
    baseStats: { atk: 15, mag: 6, def: 9, spd: 13, crit: 14, hpBonus: 30 },
  },
  {
    templateId: 'orn_astral_quiver',
    name: 'Astral Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Ornate',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_quiver',
    lore: 'Off-Hand void-gold quiver that endlessly replenishes starlight shafts for master 1H Bowyers.',
    baseStats: { atk: 22, mag: 10, def: 12, spd: 18, crit: 18, hpBonus: 44 },
  },
  {
    templateId: 'basic_light_crossbow',
    name: 'Iron Crossbow',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Basic',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_basic_light_crossbow',
    lore: '2-Handed windlass crossbow (no quiver required). Transforms Attack into Bolt, detonating enemy DoTs for bonus elemental damage.',
    baseStats: { atk: 11, mag: 3, def: 3, spd: 4, crit: 7, hpBonus: 12 },
  },
  {
    templateId: 'std_iron_crossbow',
    name: 'Siege Crossbow',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Standard',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_std_iron_crossbow',
    lore: '2-Handed steel-latched crossbow (no quiver needed). Its heavy Bolt triggers reactive bursts on Bleeding, Burning, or Poisoned foes.',
    baseStats: { atk: 19, mag: 5, def: 5, spd: 6, crit: 11, hpBonus: 22 },
  },
  {
    templateId: 'adv_siege_arbalest',
    name: 'Steel Arbalest',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Advanced',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_adv_siege_arbalest',
    lore: '2-Handed cranequin arbalest (no quiver needed). Converts Attack into Armor-Cracking Bolt with amplified DoT catalyst detonations.',
    baseStats: { atk: 28, mag: 8, def: 8, spd: 9, crit: 15, hpBonus: 34 },
  },
  {
    templateId: 'leg_repeating_crossbow',
    name: 'Astral Repeater',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Legendary',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_leg_repeating_crossbow',
    lore: '2-Handed magazine repeating crossbow (no quiver needed). Fires DoT-reactive Bolts capable of shattering fortified Ward barriers.',
    baseStats: { atk: 38, mag: 13, def: 11, spd: 13, crit: 19, hpBonus: 50 },
  },
  {
    templateId: 'orn_astral_crossbow',
    name: 'Eclipse Arbalest',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Ornate',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_orn_astral_crossbow',
    lore: '2-Handed celestial arbalest (no quiver needed). Fires hyper-velocity Bolts that chain Bleed, Burn, Venom, and Hex DoTs.',
    baseStats: { atk: 51, mag: 18, def: 14, spd: 17, crit: 24, hpBonus: 72 },
  },
  {
    templateId: 'basic_clay_tablet_focus',
    name: 'Cuneiform Focus',
    slot: 'Off-Hand',
    rarity: 'Basic',
    allowedClasses: ['mage', 'warden', 'shadowmancer', 'sword_dancer'],
    icon: 'item_basic_clay_tablet_focus',
    lore: 'Firing-hardened prayer slab channeling elemental cantrips.',
    baseStats: { atk: 0, mag: 6, def: 3, spd: 2, crit: 2 },
  },
  {
    templateId: 'basic_leather_cap',
    name: 'Scout Cap',
    slot: 'Helmet',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_helmet',
    lore: 'Stiffened river-hide browguard stitched with copper rivets.',
    baseStats: { atk: 1, mag: 2, def: 5, spd: 1, crit: 1, hpBonus: 12 },
  },
  {
    templateId: 'basic_linen_cuirass',
    name: 'Linen Cuirass',
    slot: 'Armor',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_linen_cuirass',
    lore: 'Layered flax tunic worn across Euphrates granaries.',
    baseStats: { atk: 0, mag: 2, def: 8, spd: 1, crit: 0, hpBonus: 16 },
  },
  {
    templateId: 'basic_linen_greaves',
    name: 'Linen Greaves',
    slot: 'Legs',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_legs',
    lore: 'Quilted reed-and-linen legwraps protecting against briars and bronze.',
    baseStats: { atk: 1, mag: 1, def: 5, spd: 2, crit: 1, hpBonus: 10 },
  },
  {
    templateId: 'basic_rawhide_sandals',
    name: 'Rawhide Striders',
    slot: 'Feet',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_feet',
    lore: 'Thick-soled oxhide sandals laced high around the ankle.',
    baseStats: { atk: 1, mag: 1, def: 3, spd: 4, crit: 2 },
  },
  {
    templateId: 'basic_clay_seal',
    name: 'Clay Seal',
    slot: 'Amulet',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_clay_seal',
    lore: 'Carved trade token bearing simple astral sigils.',
    baseStats: { atk: 2, mag: 4, def: 2, spd: 2, crit: 2 },
  },
  {
    templateId: 'basic_river_pebble',
    name: 'River Pebble',
    slot: 'Amulet',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_river_pebble',
    lore: 'Smooth silt-stone blessed at the reed-well.',
    baseStats: { atk: 2, mag: 4, def: 3, spd: 2, crit: 1 },
  },

  // --- STANDARD (Green) ---
  {
    templateId: 'std_bronze_cleaver',
    name: 'Bronze Cleaver',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Standard',
    allowedClasses: ['warrior'],
    icon: 'item_std_bronze_cleaver',
    lore: 'Heavy flanged bronze war-axe built to split shield-walls.',
    baseStats: { atk: 15, mag: 0, def: 4, spd: 1, crit: 3, hpBonus: 18 },
  },
  {
    templateId: 'std_lapis_rod',
    name: 'Lapis Rod',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Standard',
    allowedClasses: ['mage'],
    icon: 'item_std_lapis_rod',
    lore: 'Ceremonial Chaldean scepter capped with sky-blue lapis lazuli.',
    baseStats: { atk: 2, mag: 15, def: 2, spd: 4, crit: 4 },
  },
  {
    templateId: 'std_obsidian_macana',
    name: 'Obsidian Macana',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Standard',
    allowedClasses: ['rogue'],
    icon: 'item_std_obsidian_macana',
    lore: 'Light hardwood war-blade inlaid with keen volcanic shards.',
    baseStats: { atk: 12, mag: 2, def: 1, spd: 6, crit: 7 },
  },
  {
    templateId: 'std_hoplon_rim',
    name: 'Bronze Hoplon',
    slot: 'Off-Hand',
    rarity: 'Standard',
    allowedClasses: ['warrior'],
    icon: 'item_std_hoplon_rim',
    lore: 'Reinforced Aegean round shield strapped for phalanx drills.',
    baseStats: { atk: 3, mag: 0, def: 12, spd: 1, crit: 2, hpBonus: 14 },
  },
  {
    templateId: 'std_monsoon_tome',
    name: 'Mantra Folio',
    slot: 'Off-Hand',
    rarity: 'Standard',
    allowedClasses: ['mage'],
    icon: 'item_std_monsoon_tome',
    lore: 'Bound Vedic palm manuscripts humming with storm hymns.',
    baseStats: { atk: 0, mag: 11, def: 4, spd: 4, crit: 3 },
  },
  {
    templateId: 'std_parrying_katar',
    name: 'Bronze Katar',
    slot: 'Off-Hand',
    rarity: 'Standard',
    allowedClasses: ['rogue'],
    icon: 'item_std_parrying_katar',
    lore: 'Punch-dagger worn on the off-hand forearm for lethal counters.',
    baseStats: { atk: 7, mag: 1, def: 5, spd: 5, crit: 5 },
  },
  {
    templateId: 'std_phalanx_breastplate',
    name: 'Tusk Cuirass',
    slot: 'Armor',
    rarity: 'Standard',
    allowedClasses: ['warrior'],
    icon: 'item_std_phalanx_breastplate',
    lore: 'Stitched leather and bronze plates reinforced with boar ivory.',
    baseStats: { atk: 3, mag: 0, def: 15, spd: 1, crit: 1, hpBonus: 36 },
  },
  {
    templateId: 'std_scribe_vestments',
    name: 'Saffron Vestments',
    slot: 'Armor',
    rarity: 'Standard',
    allowedClasses: ['mage'],
    icon: 'item_std_scribe_vestments',
    lore: 'Saffron-dyed ritual robes woven with copper astral threads.',
    baseStats: { atk: 0, mag: 9, def: 10, spd: 3, crit: 3, hpBonus: 22 },
  },
  {
    templateId: 'std_jaguar_brigandine',
    name: 'Jaguar Brigandine',
    slot: 'Armor',
    rarity: 'Standard',
    allowedClasses: ['rogue'],
    icon: 'item_std_jaguar_brigandine',
    lore: 'Tanned jungle pelt stitched over flexible cedar scales.',
    baseStats: { atk: 4, mag: 1, def: 12, spd: 5, crit: 4, hpBonus: 24 },
  },
  {
    templateId: 'std_carnelian_beads',
    name: 'Carnelian Beads',
    slot: 'Amulet',
    rarity: 'Standard',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_std_carnelian_beads',
    lore: 'Polished Harappan gemstones traded from the Saraswati basin.',
    baseStats: { atk: 4, mag: 8, def: 3, spd: 4, crit: 3 },
  },
  {
    templateId: 'std_lapis_scarab',
    name: 'Lapis Scarab',
    slot: 'Amulet',
    rarity: 'Standard',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_std_lapis_scarab',
    lore: 'Deep azure stone ward against desert hexes.',
    baseStats: { atk: 4, mag: 8, def: 4, spd: 3, crit: 3 },
  },

  // --- ADVANCED (Blue) ---
  {
    templateId: 'adv_vajra_spear',
    name: 'Vajra Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Advanced',
    allowedClasses: ['warrior'],
    icon: 'item_adv_vajra_spear',
    lore: 'Sky-iron longspear forged for chariot-breaking vanguard charges.',
    baseStats: { atk: 24, mag: 5, def: 6, spd: 3, crit: 5, hpBonus: 32 },
  },
  {
    templateId: 'adv_agni_censer_staff',
    name: 'Agni Staff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Advanced',
    allowedClasses: ['mage'],
    icon: 'item_adv_agni_censer_staff',
    lore: 'Brazier-tipped ritual staff burning with clarified ghee embers.',
    baseStats: { atk: 4, mag: 27, def: 4, spd: 5, crit: 6 },
  },
  {
    templateId: 'adv_serpent_kukri',
    name: 'Venom Kukri',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Advanced',
    allowedClasses: ['rogue'],
    icon: 'item_adv_serpent_kukri',
    lore: 'Forward-curved jungle blade grooved for stepwell serums.',
    baseStats: { atk: 17, mag: 4, def: 1, spd: 8, crit: 9 },
  },
  {
    templateId: 'adv_bullhorn_shield',
    name: 'Minoan Shield',
    slot: 'Off-Hand',
    rarity: 'Advanced',
    allowedClasses: ['warrior'],
    icon: 'item_adv_bullhorn_shield',
    lore: 'Curved bronze buckler embossed with Knossos leaping bulls.',
    baseStats: { atk: 5, mag: 0, def: 16, spd: 2, crit: 2, hpBonus: 22 },
  },
  {
    templateId: 'adv_astrologer_orb',
    name: 'Star Sphere',
    slot: 'Off-Hand',
    rarity: 'Advanced',
    allowedClasses: ['mage'],
    icon: 'item_adv_astrologer_orb',
    lore: 'Armillary bronze sphere tracking eclipse conjunctions.',
    baseStats: { atk: 0, mag: 15, def: 6, spd: 6, crit: 4 },
  },
  {
    templateId: 'adv_obsidian_buckler',
    name: 'Mirror Knife',
    slot: 'Off-Hand',
    rarity: 'Advanced',
    allowedClasses: ['rogue'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Smoked volcanic glass blade used to deflect and riposte.',
    baseStats: { atk: 10, mag: 2, def: 7, spd: 8, crit: 6 },
  },
  {
    templateId: 'adv_zhou_scale_mail',
    name: 'Zhou Scalemail',
    slot: 'Armor',
    rarity: 'Advanced',
    allowedClasses: ['warrior'],
    icon: 'item_adv_zhou_scale_mail',
    lore: 'Overlapping bronze-lacquered scales worn by chariot guards.',
    baseStats: { atk: 5, mag: 0, def: 19, spd: 2, crit: 2, hpBonus: 48 },
  },
  {
    templateId: 'adv_astral_silk_robe',
    name: 'Cloud Robe',
    slot: 'Armor',
    rarity: 'Advanced',
    allowedClasses: ['mage'],
    icon: 'item_adv_astral_silk_robe',
    lore: 'Embroidered mountain silk spun to ground lightning static.',
    baseStats: { atk: 0, mag: 14, def: 12, spd: 5, crit: 4, hpBonus: 30 },
  },
  {
    templateId: 'adv_corsair_leather',
    name: 'Stalker Coat',
    slot: 'Armor',
    rarity: 'Advanced',
    allowedClasses: ['rogue'],
    icon: 'item_adv_corsair_leather',
    lore: 'Salt-treated leather coat worn by Arabian Sea night-scouts.',
    baseStats: { atk: 7, mag: 2, def: 13, spd: 8, crit: 5, hpBonus: 32 },
  },
  {
    templateId: 'adv_stepwell_astrolabe',
    name: 'Stepwell Astrolabe',
    slot: 'Amulet',
    rarity: 'Advanced',
    allowedClasses: ['mage', 'rogue'],
    icon: 'item_adv_stepwell_astrolabe',
    lore: 'Rotating brass rings aligning monsoon constellations.',
    baseStats: { atk: 5, mag: 14, def: 4, spd: 6, crit: 5 },
  },
  {
    templateId: 'adv_soma_chalice',
    name: 'Soma Chalice',
    slot: 'Off-Hand',
    rarity: 'Advanced',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_adv_soma_chalice',
    lore: 'Ritual silver cup brimming with distilled astral dew.',
    baseStats: { atk: 6, mag: 12, def: 5, spd: 5, crit: 4 },
  },

  // --- LEGENDARY (Purple) ---
  {
    templateId: 'leg_marduk_cleaver',
    name: 'Storm Cleaver',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Legendary',
    allowedClasses: ['warrior'],
    icon: 'item_leg_marduk_cleaver',
    lore: 'Serrated bronze greatsword engraved with the Enuma Elish.',
    baseStats: { atk: 30, mag: 5, def: 8, spd: 4, crit: 7, hpBonus: 42 },
  },
  {
    templateId: 'leg_babylon_grimoire_staff',
    name: 'Ziggurat Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    allowedClasses: ['mage'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Seven-ringed Babylonian rod channeling celestial judgment.',
    baseStats: { atk: 4, mag: 26, def: 4, spd: 6, crit: 7 },
  },
  {
    templateId: 'leg_xibalba_twin_fangs',
    name: 'Obsidian Fangs',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    allowedClasses: ['rogue'],
    icon: 'item_leg_xibalba_twin_fangs',
    lore: 'Paired jaguar-jaw daggers chipped from volcanic heartstone.',
    baseStats: { atk: 22, mag: 4, def: 2, spd: 10, crit: 11 },
  },
  {
    templateId: 'leg_phalanx_mirror',
    name: 'Phalanx Mirror',
    slot: 'Off-Hand',
    rarity: 'Legendary',
    allowedClasses: ['warrior'],
    icon: 'item_leg_phalanx_mirror',
    lore: 'Speculum-bronze shield polished to blind charging beasts.',
    baseStats: { atk: 6, mag: 2, def: 21, spd: 3, crit: 3, hpBonus: 30 },
  },
  {
    templateId: 'leg_veda_yantra_wheel',
    name: 'Cosmic Yantra',
    slot: 'Off-Hand',
    rarity: 'Legendary',
    allowedClasses: ['mage'],
    icon: 'item_leg_veda_yantra_wheel',
    lore: 'Engraved sacred-geometry bronze disc amplifying astral rituals.',
    baseStats: { atk: 0, mag: 19, def: 8, spd: 7, crit: 5 },
  },
  {
    templateId: 'leg_smoke_gauntlet',
    name: 'Smoke Vambrace',
    slot: 'Off-Hand',
    rarity: 'Legendary',
    allowedClasses: ['rogue'],
    icon: 'item_leg_smoke_gauntlet',
    lore: 'Concealed wrist-blade and naphtha striker of Nile shadow-scouts.',
    baseStats: { atk: 12, mag: 3, def: 9, spd: 10, crit: 8 },
  },
  {
    templateId: 'leg_terracotta_lamellar',
    name: 'Terracotta Lamellar',
    slot: 'Armor',
    rarity: 'Legendary',
    allowedClasses: ['warrior'],
    icon: 'item_leg_terracotta_lamellar',
    lore: 'Kiln-hardened spirit armor of the Haojing vanguard.',
    baseStats: { atk: 6, mag: 0, def: 24, spd: 3, crit: 3, hpBonus: 68 },
  },
  {
    templateId: 'leg_duat_star_mantle',
    name: 'Duat Mantle',
    slot: 'Armor',
    rarity: 'Legendary',
    allowedClasses: ['mage'],
    icon: 'item_leg_duat_star_mantle',
    lore: 'Midnight-dyed linen cloak charted with decan constellations.',
    baseStats: { atk: 0, mag: 18, def: 15, spd: 6, crit: 6, hpBonus: 46 },
  },
  {
    templateId: 'leg_night_jaguar_cloak',
    name: 'Camazotz Cloak',
    slot: 'Armor',
    rarity: 'Legendary',
    allowedClasses: ['rogue'],
    icon: 'item_leg_night_jaguar_cloak',
    lore: 'Feather-light cavern mantle worn by Xibalba night-stalkers.',
    baseStats: { atk: 10, mag: 2, def: 16, spd: 11, crit: 7, hpBonus: 48 },
  },
  {
    templateId: 'leg_jade_seal_haojing',
    name: 'Jade Seal',
    slot: 'Amulet',
    rarity: 'Legendary',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_leg_jade_seal_haojing',
    lore: 'Imperial nephrite pendant granting sovereign poise.',
    baseStats: { atk: 8, mag: 16, def: 7, spd: 8, crit: 6 },
  },
  {
    templateId: 'leg_feathered_encyclopaedia',
    name: 'Feathered Codex',
    slot: 'Off-Hand',
    rarity: 'Legendary',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_leg_feathered_encyclopaedia',
    lore: 'Folded bark-paper grimoire chronicling the Fifth Sun.',
    baseStats: { atk: 9, mag: 17, def: 6, spd: 7, crit: 6 },
  },

  // --- ORNATE (Red) ---
  {
    templateId: 'orn_crimson_labrys',
    name: 'Minos Labrys',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    allowedClasses: ['warrior'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Double-bitted ceremonial axe quenched in volcanic obsidian.',
    baseStats: { atk: 36, mag: 5, def: 9, spd: 5, crit: 9, hpBonus: 54 },
  },
  {
    templateId: 'orn_brahmanda_scepter',
    name: 'Brahmanda Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    allowedClasses: ['mage'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Meteoric-iron catalyst blazing with Vedic star-fire.',
    baseStats: { atk: 5, mag: 32, def: 5, spd: 8, crit: 8 },
  },
  {
    templateId: 'orn_tezcat_mirror_blade',
    name: 'Mirror Kris',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    allowedClasses: ['rogue'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Wave-forged obsidian dagger that leaves crimson afterimages.',
    baseStats: { atk: 26, mag: 5, def: 3, spd: 13, crit: 13 },
  },
  {
    templateId: 'orn_caldera_tower',
    name: 'Caldera Shield',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    allowedClasses: ['warrior'],
    icon: 'item_orn_caldera_tower',
    lore: 'Heavy red-gold bulwark salvaged from Thera’s shattered walls.',
    baseStats: { atk: 8, mag: 2, def: 26, spd: 4, crit: 4, hpBonus: 40 },
  },
  {
    templateId: 'orn_oracle_pythia_censer',
    name: 'Delphic Censer',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    allowedClasses: ['mage'],
    icon: 'item_orn_oracle_pythia_censer',
    lore: 'Oracle’s bronze vessel breathing prophetic storm-vapors.',
    baseStats: { atk: 0, mag: 24, def: 11, spd: 8, crit: 6 },
  },
  {
    templateId: 'orn_scorpion_stiletto',
    name: 'Scorpion Stiletto',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    allowedClasses: ['rogue'],
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Hollow-ground venom needle paired with a gilded knuckle-guard.',
    baseStats: { atk: 15, mag: 4, def: 10, spd: 12, crit: 10 },
  },
  {
    templateId: 'orn_warlord_mantle',
    name: 'Warlord Mantle',
    slot: 'Armor',
    rarity: 'Ornate',
    allowedClasses: ['warrior'],
    icon: 'item_orn_warlord_mantle',
    lore: 'Cinnabar-lacquered ceremonial plate worn only by apex champions.',
    baseStats: { atk: 8, mag: 0, def: 29, spd: 4, crit: 4, hpBonus: 92 },
  },
  {
    templateId: 'orn_demiurge_raiment',
    name: 'Demiurge Raiment',
    slot: 'Armor',
    rarity: 'Ornate',
    allowedClasses: ['mage'],
    icon: 'item_orn_demiurge_raiment',
    lore: 'Astral-woven vestments braided with Babylonian star-gold.',
    baseStats: { atk: 0, mag: 23, def: 18, spd: 8, crit: 7, hpBonus: 64 },
  },
  {
    templateId: 'orn_crimson_shinobi_garb',
    name: 'Crimson Shroud',
    slot: 'Armor',
    rarity: 'Ornate',
    allowedClasses: ['rogue'],
    icon: 'item_orn_crimson_shinobi_garb',
    lore: 'Silk-bound lacquer scales silent enough for palace rooftops.',
    baseStats: { atk: 14, mag: 3, def: 18, spd: 13, crit: 9, hpBonus: 62 },
  },
  {
    templateId: 'orn_obsidian_heart_vessel',
    name: 'Obsidian Heart',
    slot: 'Amulet',
    rarity: 'Ornate',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Blood-veined volcanic talisman pulsing with solar fury.',
    baseStats: { atk: 11, mag: 21, def: 8, spd: 9, crit: 8 },
  },
  {
    templateId: 'orn_crimson_bell_cauldrons',
    name: 'Crimson Bell',
    slot: 'Amulet',
    rarity: 'Ornate',
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_orn_crimson_bell_cauldrons',
    lore: 'Resonant imperial chime echoing the Mandate of Heaven.',
    baseStats: { atk: 11, mag: 22, def: 8, spd: 9, crit: 8 },
  },

  // --- MYTHIC (Gold) — ANCIENT DUAT/CRETAN & PANTHEON RAID MYTHIC RELICS ---
  {
    templateId: 'apep_fangs_unlit_duat',
    name: 'Duat Fangs',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'rogue'],
    icon: 'item_apep_fangs_unlit_duat',
    lore: 'Curved shadow-obsidian twin blades sheared from Apep’s cosmic maw where Ra’s solar barge crosses the twelfth hour of night. [Duat Relic · Mythic]',
    baseStats: { atk: 34, mag: 18, def: 6, spd: 11, crit: 12 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Eclipse Severance',
      description:
        '35% Echo Strike (60% dmg), 16% Lifesteal on all hits, Fire/Astral skills inflict Cursed (75%), and Basic Attacks siphon +12% Resource.',
    },
  },
  {
    templateId: 'apep_mirror_ra_barge',
    name: 'Solar Mirror',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['mage', 'warrior'],
    icon: 'item_apep_mirror_ra_barge',
    lore: 'A blazing gold prow-shard fractured against Apep’s abyssal coils during the nightly battle for dawn. [Duat Relic · Mythic]',
    baseStats: { atk: 14, mag: 26, def: 18, spd: 9, crit: 8 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Twin-Dawn Reflection',
      description:
        'Solar Spark & Solar Sundering strike twice (+55% solar echo), 30% Free Skill Cast refund, 25% Echo Strike, and +0.35x Elemental Synergy.',
    },
  },
  {
    templateId: 'apep_duat_star_shroud',
    name: 'Astral Shroud',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['mage'],
    icon: 'item_apep_duat_star_shroud',
    lore: 'Woven from celestial barge-linen scorched in Apep’s eclipse breath; crackles with stored Duat star-mana. [Pantheon Raid Mythic]',
    baseStats: { atk: 12, mag: 72, def: 46, spd: 20, crit: 18, hpBonus: 260, wardBonus: 145, resBonus: 14 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Nocturnal Eclipse Conduit',
      description:
        'Over-Capped Arcane Surge: Mana fuels up to +35% bonus spell power, 25% Free Cast, 15% Ward/turn, and +0.25x Synergy.',
    },
  },
  {
    templateId: 'apep_crown_horizon_eater',
    name: 'Horizon Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_apep_crown_horizon_eater',
    lore: 'Coiled stardust-hematite diadem torn from Apep’s third eye before Ma’at’s scales are balanced. [Duat Relic · Mythic]',
    baseStats: { atk: 20, mag: 38, def: 10, spd: 14, crit: 12, hpBonus: 70 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Devourer’s Ascendancy',
      description:
        '+25% Boss Damage, pierces 50% DEF & Raid Shield Gates, +12% Ward/turn, and Warriors gain +20% Crit above 80% Poise.',
    },
  },
  {
    templateId: 'talos_ichor_kris',
    name: 'Ichor Stiletto',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['rogue'],
    icon: 'item_talos_ichor_kris',
    lore: 'Medea’s moon-quenched bronze stiletto forged to unseat the ankle-nail holding Talos’s boiling lifeblood. [Pantheon Raid Mythic]',
    baseStats: { atk: 68, mag: 22, def: 12, spd: 34, crit: 28, hpBonus: 140 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Vein-Unsealing Strike',
      description:
        'Venomous Bloodshed: Critical strikes extend enemy DoTs by +2 Turns; 35% Echo Strike, +14% Crit, and guaranteed Bleed on knives.',
    },
  },
  {
    templateId: 'talos_ankle_seal',
    name: 'Molten Seal',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 6,
    allowedClasses: ['warrior', 'mage', 'rogue'],
    icon: 'item_talos_ankle_seal',
    lore: 'The sole bronze pin forged by Hephaestus that plugged Talos’s single vein of boiling divine ichor along the shores of Crete. [Cretan Relic · Mythic]',
    baseStats: { atk: 20, mag: 22, def: 14, spd: 10, crit: 9 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Hephaestan Boiling Vein',
      description:
        'Reflects 35% damage, 14% Lifesteal, scorches attackers while Guarding, and grants +35% missing-HP Blood Frenzy scaling.',
    },
  },
  {
    templateId: 'talos_brass_carapace',
    name: 'Brass Carapace',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['warrior'],
    icon: 'item_talos_brass_carapace',
    lore: 'Living sun-heated bronze plating cast in Thera’s caldera furnaces for Crete’s tireless brass giant. [Pantheon Raid Mythic]',
    baseStats: { atk: 28, mag: 10, def: 78, spd: 12, crit: 12, hpBonus: 360, wardBonus: 160, resBonus: 16 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Colossus of Thera',
      description:
        'Armored Juggernaut: Converts 35% DEF into ATK and counters Guarded hits (75% DEF); cheat-death +55% Ward & -20% damage.',
    },
  },
];

export const TIER_6_TO_10_LOOT_POOL: LootItemTemplate[] = [
  // ==================== TIER 6 ====================
  {
    templateId: 't6_war_sun_halberd',
    name: 'Solar Halberd',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['warrior'],
    icon: 'item_raid_leek_lance',
    lore: 'Tier 6 War-Forged bronze polearm quenched in Anatolian volcanic springs.',
    baseStats: { atk: 34, mag: 0, def: 10, spd: 5, crit: 8, hpBonus: 60 },
    mythicMod: { bossDmgBonusPct: 12 },
  },
  {
    templateId: 't6_mag_astral_scepter',
    name: 'Ecliptic Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['mage'],
    icon: 'item_leg_amethyst_wand',
    lore: 'Tier 6 celestial rod etched with Chaldean zodiacal longitudes.',
    baseStats: { atk: 6, mag: 38, def: 4, spd: 8, crit: 9, hpBonus: 35 },
    mythicMod: { elementBonus: 'storm', bonusPct: 14 },
  },
  {
    templateId: 't6_rog_twin_fang',
    name: 'Viper Katar',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['rogue'],
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Tier 6 twin obsidian-edged blades balanced for rapid vital strikes.',
    baseStats: { atk: 28, mag: 10, def: 4, spd: 16, crit: 15, hpBonus: 25 },
    mythicMod: { critBonus: 8 },
  },
  {
    templateId: 't6_wrd_totem_greatstaff',
    name: 'Totem Halberd',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['warden'],
    icon: 'item_raid_leek_lance',
    lore: 'Tier 6 living cedar stave bound in spirit-iron to empower pack companions.',
    baseStats: { atk: 18, mag: 24, def: 12, spd: 8, crit: 7, hpBonus: 75 },
    mythicMod: { summonPowerPct: 18 },
  },
  {
    templateId: 't6_uni_caldera_aegis',
    name: 'Caldera Aegis',
    slot: 'Off-Hand',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_leg_phalanx_mirror',
    lore: 'Tier 6 mirrored bronze tower shield that raises protective combat wards.',
    baseStats: { atk: 4, mag: 4, def: 28, spd: 2, crit: 3, hpBonus: 95 },
    mythicMod: { wardShieldPct: 22, incomingDmgReducePct: 8 },
  },
  {
    templateId: 't6_uni_sandstorm_greaves',
    name: 'Dune Greaves',
    slot: 'Legs',
    rarity: 'Legendary',
    minTier: 6,
    icon: 'item_leg_legs',
    lore: 'Tier 6 articulated lamellar legplates built for scorching marches.',
    baseStats: { atk: 6, mag: 6, def: 22, spd: 10, crit: 5, hpBonus: 70 },
  },

  // ==================== TIER 7 ====================
  {
    templateId: 't7_war_titan_cuirass',
    name: 'Titan Breastplate',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior'],
    icon: 'item_orn_warlord_mantle',
    lore: 'Tier 7 heavy bull-hide and orichalcum plate of the Aegean vanguard.',
    baseStats: { atk: 12, mag: 0, def: 42, spd: 4, crit: 6, hpBonus: 145 },
    mythicMod: { wardShieldPct: 26, incomingDmgReducePct: 12 },
  },
  {
    templateId: 't7_mag_yantra_wheel',
    name: 'Brahma Focus',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_orn_oracle_pythia_censer',
    lore: 'Tier 7 sacred geometric focus radiating stored Vedic mantra resonance.',
    baseStats: { atk: 4, mag: 34, def: 16, spd: 10, crit: 9, hpBonus: 65 },
    mythicMod: { synergyBonus: 20, resourceOnAttack: 5 },
  },
  {
    templateId: 't7_rog_tezcat_garb',
    name: 'Mirror Shroud',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['rogue'],
    icon: 'item_orn_crimson_shinobi_garb',
    lore: 'Tier 7 feather-woven obsidian mail granting uncanny evasion.',
    baseStats: { atk: 18, mag: 12, def: 24, spd: 20, crit: 14, hpBonus: 80 },
    mythicMod: { elementalProc: { element: 'curse', chance: 0.25, powerPct: 24 } },
  },
  {
    templateId: 't7_uni_sovereign_helm',
    name: 'Orichalcum Helm',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 7,
    icon: 'item_orn_helmet',
    lore: 'Tier 7 horned war-crown forged for high-tier Pangaean generals.',
    baseStats: { atk: 10, mag: 10, def: 30, spd: 7, crit: 8, hpBonus: 110 },
    mythicMod: { wardShieldPct: 18 },
  },
  {
    templateId: 't7_uni_gale_treads',
    name: 'Winged Sandals',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 7,
    icon: 'item_orn_feet',
    lore: 'Tier 7 storm-blessed bronze greaves doubling march agility.',
    baseStats: { atk: 8, mag: 8, def: 20, spd: 22, crit: 10, hpBonus: 65 },
    mythicMod: { elementalProc: { element: 'storm', chance: 0.22, powerPct: 20 } },
  },

  // ==================== TIER 8 ====================
  {
    templateId: 't8_war_labrys_sky',
    name: 'Sky Labrys',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Tier 8 meteoric-iron double axe capable of cleaving colossus plating.',
    baseStats: { atk: 54, mag: 8, def: 16, spd: 9, crit: 14, hpBonus: 120 },
    mythicMod: { elementalProc: { element: 'fire', chance: 0.28, powerPct: 30 }, bossDmgBonusPct: 18 },
  },
  {
    templateId: 't8_mag_brahmanda_rod',
    name: 'Cosmic Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['mage'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Tier 8 star-egg staff channeling primordial lightning and celestial fire.',
    baseStats: { atk: 8, mag: 62, def: 10, spd: 14, crit: 14, hpBonus: 70 },
    mythicMod: { elementBonus: 'fire', bonusPct: 22, elementalProc: { element: 'storm', chance: 0.3, powerPct: 32 } },
  },
  {
    templateId: 't8_rog_mirage_blade',
    name: 'Mirage Edge',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['rogue'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Tier 8 translucent mirror-steel blade striking twice across astral echoes.',
    baseStats: { atk: 44, mag: 18, def: 8, spd: 26, crit: 22, hpBonus: 60 },
    mythicMod: { critBonus: 14, elementalProc: { element: 'curse', chance: 0.32, powerPct: 28 } },
  },
  {
    templateId: 't8_wrd_spirit_raiment',
    name: 'Yggdrasil Lamellar',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warden'],
    icon: 'item_orn_demiurge_raiment',
    lore: 'Tier 8 petrified world-bark mantle that fortifies every summoned guardian.',
    baseStats: { atk: 16, mag: 28, def: 40, spd: 12, crit: 10, hpBonus: 180 },
    mythicMod: { summonPowerPct: 32, wardShieldPct: 24 },
  },
  {
    templateId: 't8_uni_heart_vessel',
    name: 'Canopic Amulet',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 8,
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Tier 8 obsidian scarab heart sealing vitality against catastrophic blows.',
    baseStats: { atk: 14, mag: 18, def: 22, spd: 14, crit: 12, hpBonus: 150 },
    mythicMod: { incomingDmgReducePct: 14, resourceOnAttack: 6 },
  },
  {
    templateId: 't8_uni_cauldron_bell',
    name: 'Ding Chime',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 8,
    icon: 'item_orn_crimson_bell_cauldrons',
    lore: 'Tier 8 miniature imperial bronze tripod amplifying elemental synergies.',
    baseStats: { atk: 16, mag: 22, def: 20, spd: 12, crit: 11, hpBonus: 130 },
    mythicMod: { synergyBonus: 26, summonPowerPct: 20 },
  },

  // ==================== TIER 9 ====================
  {
    templateId: 't9_war_apocalypse_bulwark',
    name: 'Dawn Bulwark',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_orn_caldera_tower',
    lore: 'Tier 9 siege tower shield forged from meteorite bronze and amber.',
    baseStats: { atk: 14, mag: 10, def: 52, spd: 6, crit: 8, hpBonus: 220 },
    mythicMod: { wardShieldPct: 40, incomingDmgReducePct: 16 },
  },
  {
    templateId: 't9_mag_demiurge_robe',
    name: 'Demiurge Mantle',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['mage'],
    icon: 'item_orn_demiurge_raiment',
    lore: 'Tier 9 woven firmament vestments sparkling with cosmic storm currents.',
    baseStats: { atk: 8, mag: 46, def: 32, spd: 18, crit: 15, hpBonus: 135 },
    mythicMod: { elementBonus: 'storm', bonusPct: 26, resourceOnAttack: 8 },
  },
  {
    templateId: 't9_rog_eclipse_stiletto',
    name: 'Eclipse Fang',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue'],
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Tier 9 venomous parrying stiletto delivering guaranteed phantom follow-ups.',
    baseStats: { atk: 34, mag: 16, def: 18, spd: 28, crit: 22, hpBonus: 90 },
    mythicMod: { critBonus: 16, statusOnHit: { id: 'venom', chance: 0.45 } },
  },
  {
    templateId: 't9_uni_primordial_tassets',
    name: 'Colossus Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 9,
    icon: 'item_orn_legs',
    lore: 'Tier 9 star-metal legplates anchoring the bearer against titanic shockwaves.',
    baseStats: { atk: 16, mag: 16, def: 44, spd: 18, crit: 10, hpBonus: 185 },
    mythicMod: { incomingDmgReducePct: 12 },
  },
  {
    templateId: 't9_uni_celestial_jade_seal',
    name: 'Mandate Seal',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['mage', 'monk', 'sword_dancer', 'warden'],
    icon: 'item_leg_jade_seal_haojing',
    lore: 'Tier 9 Mythic imperial jade seal resonating across eastern Pangaean leylines. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 24, mag: 28, def: 26, spd: 20, crit: 15, hpBonus: 210 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Azure Mandate Resonance',
      description: '30% Free Skill Cast refund, +35% Synergy Detonations, +10 Resource/hit, and Storm procs.',
    },
    mythicMod: {
      synergyBonus: 0.35,
      resourceOnAttack: 10,
      freeSkillChance: 0.3,
      wardRegenPct: 12,
      elementalProc: { element: 'storm', chance: 0.35, powerPct: 36 },
    },
  },

  // ==================== TIER 10 (APEX / SOVEREIGN MYTHICS & RAID RELICS) ====================
  {
    templateId: 't10_war_eternal_cleaver',
    name: 'World Cleaver',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['warrior'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Mythic greataxe forged in the Earth-Core rift when continents were whole. [Pantheon Raid Mythic]',
    baseStats: { atk: 88, mag: 14, def: 28, spd: 14, crit: 20, hpBonus: 260 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Tectonic Judgment',
      description: 'Poise Overflow: At 80%+ Poise, Warriors gain +35% Crit Chance; pierces 55% DEF/Gates, 30% Echo, and +30% Boss DMG.',
    },
    mythicMod: {
      bossDmgBonusPct: 30,
      wardShieldPct: 35,
      wardPiercePct: 55,
      echoStrikeChance: 0.3,
      echoStrikeMultPct: 65,
      elementalProc: { element: 'fire', chance: 0.4, powerPct: 45 },
      warriorPoiseOverflowCritBonus: 35,
    },
  },
  {
    templateId: 't10_mag_akashic_staff',
    name: 'Akashic Greatstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['mage'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Mythic scepter holding the primordial memories of all ancient pantheons. [Pantheon Raid Mythic]',
    baseStats: { atk: 12, mag: 98, def: 18, spd: 22, crit: 20, hpBonus: 170 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Genesis Storm',
      description: 'Perpetual Primer + Arcane Surge: Keeps Synergy Primers intact after detonations and adds up to +30% Mana-scaled spell DMG; 35% Free Cast & Echo.',
    },
    mythicMod: {
      elementBonus: 'storm',
      bonusPct: 35,
      synergyBonus: 0.4,
      freeSkillChance: 0.35,
      echoStrikeChance: 0.35,
      echoStrikeMultPct: 60,
      elementalProc: { element: 'storm', chance: 0.45, powerPct: 50 },
      mageKeepSynergyPrimer: true,
      mageManaSurgeScalingPct: 30,
    },
  },
  {
    templateId: 't10_rog_chronos_fang',
    name: 'Chronos Edge',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['rogue'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Mythic shadow-glass dagger cutting before the foe perceives motion. [Pantheon Raid Mythic]',
    baseStats: { atk: 74, mag: 28, def: 14, spd: 38, crit: 32, hpBonus: 140 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Severed Timeline',
      description: 'Temporal Rupture: Criticals extend enemy DoTs by +2 Turns; 45% Echo Strike (65% dmg), 18% Lifesteal, and +22% Crit.',
    },
    mythicMod: {
      critBonus: 22,
      bossDmgBonusPct: 25,
      echoStrikeChance: 0.45,
      echoStrikeMultPct: 65,
      lifestealPct: 18,
      elementalProc: { element: 'curse', chance: 0.45, powerPct: 42 },
      rogueCritDotExtendTurns: 2,
    },
  },
  {
    templateId: 't10_wrd_gaia_sovereign_stave',
    name: 'Primordial Crook',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    isRaidMythic: true,
    allowedClasses: ['warden'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Mythic living sanctuary stave awakening titanic ancient spirits. [Pantheon Raid Mythic]',
    baseStats: { atk: 44, mag: 64, def: 32, spd: 20, crit: 16, hpBonus: 320 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Ruler of All Beasts',
      description: 'Alpha Pack Command: Every offensive skill commands an active companion to strike alongside you (+55% Summon Power & 25% Free Cast).',
    },
    mythicMod: {
      summonPowerPct: 55,
      wardShieldPct: 40,
      freeSkillChance: 0.25,
      lifestealPct: 15,
      elementalProc: { element: 'water', chance: 0.35, powerPct: 35 },
      wardenPackCommandOnSkillChance: 1.0,
    },
  },
  {
    templateId: 't10_uni_pantheon_crown',
    name: 'Pangaea Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['warrior', 'warden', 'monk'],
    icon: 'item_orn_helmet',
    lore: 'Tier 10 Mythic diadem uniting the crowns of Sumer, Egypt, Olympus, and Xibalba. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 28, mag: 28, def: 58, spd: 18, crit: 18, hpBonus: 290 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Imperial Bastion',
      description: 'Regenerates 18% Ward every turn, opens combat with +50% Ward, 25% Free Skill Cast, and -18% incoming damage.',
    },
    mythicMod: {
      wardShieldPct: 50,
      incomingDmgReducePct: 18,
      wardRegenPct: 18,
      freeSkillChance: 0.25,
    },
  },
  {
    templateId: 't10_uni_pantheon_aegis_plate',
    name: 'Solar Mantle',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['warrior', 'blood_mage', 'warden'],
    icon: 'item_orn_warlord_mantle',
    lore: 'Tier 10 Mythic celestial mail turning apocalyptic blows into golden sparks. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 24, mag: 24, def: 74, spd: 16, crit: 14, hpBonus: 380 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Solar Invulnerability',
      description: 'Once per battle, cheat death with +60% Ward & Guard; reflects 35% damage, -22% incoming hits, and +45% starting Ward.',
    },
    mythicMod: {
      wardShieldPct: 45,
      incomingDmgReducePct: 22,
      cheatDeathWardPct: 60,
      thornsReflectPct: 35,
    },
  },
  {
    templateId: 't10_uni_cosmic_astrolabe',
    name: 'Horizon Astrolabe',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['mage', 'shadowmancer', 'sword_dancer'],
    icon: 'item_leg_veda_yantra_wheel',
    lore: 'Tier 10 Mythic planetary focus calculating every strike across reality. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 26, mag: 44, def: 46, spd: 22, crit: 18, hpBonus: 220 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Planetary Alignment',
      description: '32% Free Skill Cast refund, 25% Echo Strike, +40% Summon Power, +12 Resource/hit, and +0.30x Synergy.',
    },
    mythicMod: {
      summonPowerPct: 40,
      resourceOnAttack: 12,
      synergyBonus: 0.3,
      freeSkillChance: 0.32,
      echoStrikeChance: 0.25,
      echoStrikeMultPct: 55,
    },
  },
  {
    templateId: 't10_uni_astral_strides',
    name: 'Meridian Treads',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'monk', 'sword_dancer'],
    icon: 'item_orn_feet',
    lore: 'Tier 10 Mythic star-bronze greaves crossing oceans in a single stride. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 22, mag: 22, def: 38, spd: 40, crit: 20, hpBonus: 180 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Meridian Flash-Step',
      description: '32% Echo Strike (55% dmg), +12% Crit Chance, and 30% Storm lightning procs on hit.',
    },
    mythicMod: {
      critBonus: 12,
      echoStrikeChance: 0.32,
      echoStrikeMultPct: 55,
      elementalProc: { element: 'storm', chance: 0.3, powerPct: 30 },
    },
  },
  {
    templateId: 't10_uni_genesis_greaves',
    name: 'Atlas Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['warrior', 'warden', 'blood_mage'],
    icon: 'item_orn_legs',
    lore: 'Tier 10 Mythic foundational tassets unmovable even under world-shattering force. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 22, mag: 22, def: 62, spd: 22, crit: 14, hpBonus: 280 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'World-Pillar Unyielding',
      description: 'Regenerates 14% Ward/turn, pierces 40% DEF/Shield Gates, -16% incoming damage, and +18% Boss Damage.',
    },
    mythicMod: {
      incomingDmgReducePct: 16,
      bossDmgBonusPct: 18,
      wardRegenPct: 14,
      wardPiercePct: 40,
    },
  },
  {
    templateId: 't10_uni_pangaea_heart_core',
    name: 'Pangaea Core',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Tier 10 Mythic living lodestone from the ancient supercontinent core. [Ancient Sovereign · Mythic]',
    baseStats: { atk: 32, mag: 32, def: 42, spd: 24, crit: 20, hpBonus: 340 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Supercontinent Pulse',
      description: '20% Lifesteal on all hits, once-per-battle Cheat-Death (+50% Ward), +25% Elemental DMG, +35% Summons, and Fire shockwaves.',
    },
    mythicMod: {
      bonusPct: 25,
      summonPowerPct: 35,
      lifestealPct: 20,
      cheatDeathWardPct: 50,
      elementalProc: { element: 'fire', chance: 0.38, powerPct: 40 },
    },
  },
  // ==================== TIERS 6–10 BOWS, QUIVERS & CROSSBOWS ====================
  {
    templateId: 't6_rog_scorpion_bow',
    name: 'Scorpion Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_leg_shadow_warbow',
    lore: 'Tier 6 1-Handed reflex bow carved from desert ibex horn; pairs cleanly with Off-Hand quivers (+25% Rogue proficiency).',
    baseStats: { atk: 33, mag: 10, def: 6, spd: 18, crit: 18, hpBonus: 42 },
    mythicMod: { critBonus: 9, statusOnHit: { id: 'bleeding', chance: 0.28 } },
  },
  {
    templateId: 't6_rog_barbed_quiver',
    name: 'Obsidian Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Legendary',
    minTier: 6,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_leg_gilded_quiver',
    lore: 'Tier 6 Off-Hand obsidian-fletched war quiver magnifying precision and draw velocity for 1H Bows.',
    baseStats: { atk: 20, mag: 8, def: 12, spd: 16, crit: 16, hpBonus: 45 },
    mythicMod: { critBonus: 8 },
  },
  {
    templateId: 't7_war_siege_arbalest',
    name: 'Brass Arbalest',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_adv_siege_arbalest',
    lore: 'Tier 7 2-Handed naval siege crossbow (no quiver needed); turns Attack into Bolt with heavy Bleeding DoT synergy.',
    baseStats: { atk: 54, mag: 16, def: 16, spd: 16, crit: 20, hpBonus: 95 },
    mythicMod: { wardPiercePct: 30, statusOnHit: { id: 'bleeding', chance: 0.35 } },
  },
  {
    templateId: 't8_rog_duat_longbow',
    name: 'Duat Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_runebow',
    lore: 'Tier 8 1-Handed astral reflex bow built to unleash relentless critical volleys alongside an Off-Hand quiver.',
    baseStats: { atk: 48, mag: 18, def: 10, spd: 26, crit: 24, hpBonus: 72 },
    mythicMod: { critBonus: 14, elementalProc: { element: 'curse', chance: 0.3, powerPct: 30 } },
  },
  {
    templateId: 't8_rog_venom_quiver',
    name: 'Star Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_adv_venom_quiver',
    lore: 'Tier 8 Off-Hand venom-quiver saturating every nocked arrow with creeping toxin and astral pierce.',
    baseStats: { atk: 30, mag: 14, def: 16, spd: 22, crit: 20, hpBonus: 75 },
    mythicMod: { statusOnHit: { id: 'venom', chance: 0.42 }, critBonus: 10 },
  },
  {
    templateId: 't9_uni_astral_arbalest',
    name: 'Meridian Arbalest',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_leg_repeating_crossbow',
    lore: 'Tier 9 2-Handed repeating arbalest (no quiver needed); turns Attack into Bolt to detonate Burning & Bleed DoTs.',
    baseStats: { atk: 74, mag: 28, def: 22, spd: 24, crit: 28, hpBonus: 145 },
    mythicMod: { bossDmgBonusPct: 20, critBonus: 14, statusOnHit: { id: 'burning', chance: 0.35 } },
  },
  {
    templateId: 't10_rog_apollo_eclipse_bow',
    name: 'Apollo Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_runebow',
    lore: 'Tier 10 Mythic 1-Handed solar-eclipse bow strung with golden star-sinew (+25% Rogue proficiency). [Apex Sovereign · Mythic]',
    baseStats: { atk: 78, mag: 32, def: 16, spd: 40, crit: 34, hpBonus: 160 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solar Horizon Volley',
      description: '45% Echo Arrow (65% dmg), +22% Crit, +26% Boss DMG, and inflicts Bleeding + Astral procs.',
    },
    mythicMod: {
      critBonus: 22,
      bossDmgBonusPct: 26,
      echoStrikeChance: 0.45,
      echoStrikeMultPct: 65,
      statusOnHit: { id: 'bleeding', chance: 0.45 },
      elementalProc: { element: 'astral', chance: 0.4, powerPct: 42 },
    },
  },
  {
    templateId: 't10_rog_star_fletch_quiver',
    name: 'Starlight Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_quiver',
    lore: 'Tier 10 Mythic Off-Hand quiver forged from condensed comet-tails for unmatched Bow resonance. [Apex Sovereign · Mythic]',
    baseStats: { atk: 46, mag: 24, def: 24, spd: 34, crit: 28, hpBonus: 150 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Comet-Tail Fletching',
      description: 'Pierces 45% DEF, 30% Free Skill Cast refund, +12 Resource/hit, and Venom procs.',
    },
    mythicMod: {
      wardPiercePct: 45,
      freeSkillChance: 0.3,
      resourceOnAttack: 12,
      statusOnHit: { id: 'venom', chance: 0.45 },
    },
  },
  {
    templateId: 't10_uni_apocalypse_crossbow',
    name: 'Tiamat Crossbow',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_orn_astral_crossbow',
    lore: 'Tier 10 Mythic 2-Handed dragon-slaying crossbow (no quiver needed). Transforms Attack into Bolt with devastating multi-DoT Catalyst blasts. [Apex Sovereign · Mythic]',
    baseStats: { atk: 102, mag: 42, def: 28, spd: 32, crit: 34, hpBonus: 240 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Catalyst Siege Bolt',
      description: '40% Echo Bolt (70% dmg), pierces 55% DEF/Gates, +30% Boss DMG, and applies Burning on hit.',
    },
    mythicMod: {
      bossDmgBonusPct: 30,
      wardPiercePct: 55,
      critBonus: 18,
      echoStrikeChance: 0.4,
      echoStrikeMultPct: 70,
      statusOnHit: { id: 'burning', chance: 0.45 },
    },
  },
];

export const MYTHIC_COLLECTIBLE_DROP_RATE = 0.0003; // Astral Reliquary rare collectible drop rate

export const MYTHIC_COLLECTIBLES_POOL: LootItemTemplate[] = [
  {
    templateId: 'mythic_col_ember_shard',
    name: 'Ember Shard',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'mage', 'blood_mage'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'An ultra-rare primordial coal pulsing with undying emberlight (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 22, mag: 22, def: 14, spd: 12, crit: 12, hpBonus: 130, wardBonus: 65, resBonus: 10 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Undying Ember Heart',
      description: 'Once per battle, survive fatal blows with +50% Ward; Fire skills deal +28% damage and trigger 40% Fire blasts.',
    },
    mythicMod: {
      elementBonus: 'fire',
      bonusPct: 28,
      cheatDeathWardPct: 50,
      elementalProc: { element: 'fire', chance: 0.38, powerPct: 40 },
    },
  },
  {
    templateId: 'mythic_col_gilded_feather',
    name: 'Gilded Feather',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['rogue', 'monk', 'sword_dancer'],
    icon: 'item_raid_pendragon_focus',
    lore: 'A weightless golden solar plume untouched by wind or dust (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 16, mag: 24, def: 12, spd: 20, crit: 14, hpBonus: 100, wardBonus: 55, resBonus: 10 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solar Zephyr Echo',
      description: '35% Echo Strike (60% dmg), 25% Free Skill Cast refund, and Monk Stance Shifts trigger an instant 75% Martial Strike.',
    },
    mythicMod: {
      echoStrikeChance: 0.35,
      echoStrikeMultPct: 60,
      freeSkillChance: 0.25,
      critBonus: 10,
      monkShiftFreeStrikeMultPct: 75,
    },
  },
  {
    templateId: 'mythic_col_sunken_ring',
    name: 'Sunken Ring',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warden', 'mage', 'monk'],
    icon: 'item_std_lapis_scarab',
    lore: 'A tarnished lapis band hauled from forgotten sea-trenches (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 16, mag: 18, def: 20, spd: 12, crit: 10, hpBonus: 150, wardBonus: 75, resBonus: 12 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Abyssal Tide Barrier',
      description: 'Regenerates 16% Ward/turn, +24% Water DMG, 55% Drench, and Mage Mana fuels +25% bonus spell power.',
    },
    mythicMod: {
      wardRegenPct: 16,
      elementBonus: 'water',
      bonusPct: 24,
      statusOnHit: { id: 'drenched', chance: 0.55 },
      mageManaSurgeScalingPct: 25,
    },
  },
  {
    templateId: 'mythic_col_obsidian_core',
    name: 'Obsidian Core',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'shadowmancer', 'blood_mage'],
    icon: 'item_apep_mirror_ra_barge',
    lore: 'A cold mirror-black volcanic sphere resonating with ancient Pangaea ley-lines (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 18, mag: 22, def: 24, spd: 10, crit: 10, hpBonus: 170, wardBonus: 95, resBonus: 12 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Void Mirror Shatter',
      description: 'Pierces 50% DEF/Gates, reflects 35% dmg, +40% Ward, and converts 25% DEF into ATK for Warriors.',
    },
    mythicMod: {
      wardPiercePct: 50,
      thornsReflectPct: 35,
      wardShieldPct: 40,
      incomingDmgReducePct: 14,
      warriorArmorToAtkPct: 25,
    },
  },
  {
    templateId: 'mythic_col_starlit_compass',
    name: 'Starlit Compass',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['mage', 'rogue', 'sword_dancer'],
    icon: 'item_adv_stepwell_astrolabe',
    lore: 'Always points toward vanished horizons and lost sanctuaries (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 16, mag: 22, def: 14, spd: 20, crit: 14, hpBonus: 120, wardBonus: 65, resBonus: 10, viewDistanceBonusPct: 18 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Astral Horizon Navigator',
      description: '32% Free Cast, +18% Sight, +0.35x Synergy, and Mages preserve Synergy Primers after detonations.',
    },
    mythicMod: {
      freeSkillChance: 0.32,
      synergyBonus: 0.35,
      resourceOnAttack: 12,
      elementBonus: 'astral',
      bonusPct: 22,
      mageKeepSynergyPrimer: true,
    },
  },
  {
    templateId: 'mythic_col_votive_amber',
    name: 'Votive Amber',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warden', 'blood_mage', 'warrior'],
    icon: 'item_std_carnelian_beads',
    lore: 'Translucent honey resin preserving an impossibly ancient spark (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 18, mag: 18, def: 18, spd: 14, crit: 12, hpBonus: 145, wardBonus: 70, resBonus: 11 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Fossilized Immortality',
      description: 'Siphons 20% HP on hit, +12% Ward/turn, and Blood Mage overheal converts 30% into Ward Barrier.',
    },
    mythicMod: {
      lifestealPct: 20,
      wardRegenPct: 12,
      summonPowerPct: 25,
      revenantOverhealToWardPct: 30,
    },
  },
  {
    templateId: 'mythic_col_astral_key',
    name: 'Astral Key',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['mage', 'shadowmancer', 'sword_dancer'],
    icon: 'item_leg_jade_seal_haojing',
    lore: 'A cool star-silver key whose matching lock was lost before recorded history (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 20, mag: 22, def: 16, spd: 16, crit: 14, hpBonus: 130, wardBonus: 70, resBonus: 11 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Unsealed Vault Arcana',
      description: '35% Free Cast, 28% Echo Strike, +25% Boss DMG, and +1 Spirit Blade max cap for Sword-Dancers.',
    },
    mythicMod: {
      freeSkillChance: 0.35,
      echoStrikeChance: 0.28,
      echoStrikeMultPct: 55,
      bossDmgBonusPct: 25,
      swordDancerBonusSpiritBladeCap: 1,
    },
  },
  {
    templateId: 'mythic_col_tideworn_coin',
    name: 'Tideworn Coin',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['rogue', 'sword_dancer', 'monk'],
    icon: 'item_basic_clay_seal',
    lore: 'Smoothed beyond recognition by ten thousand tides (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 16, mag: 16, def: 18, spd: 18, crit: 16, hpBonus: 135, wardBonus: 65, resBonus: 10 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Fatespun Reversal',
      description: '38% Echo Strike, +15% Crit, +15% Resource/hit, and Rogues extend DoTs by +1 Turn on Crit.',
    },
    mythicMod: {
      echoStrikeChance: 0.38,
      echoStrikeMultPct: 60,
      critBonus: 15,
      resourceOnAttack: 15,
      rogueCritDotExtendTurns: 1,
    },
  },
  {
    templateId: 'mythic_col_ashen_signet',
    name: 'Ashen Signet',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'blood_mage', 'shadowmancer'],
    icon: 'item_std_lapis_scarab',
    lore: 'Stamped with the crest of a civilization unremembered in any chronicle (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 22, mag: 18, def: 16, spd: 14, crit: 15, hpBonus: 130, wardBonus: 60, resBonus: 10 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Cinder Executioner',
      description: 'Pierces 45% DEF/Gates, 16% Lifesteal, 50% Burn, and Shadowmancer finishers retain 1 Combo stack.',
    },
    mythicMod: {
      wardPiercePct: 45,
      lifestealPct: 16,
      bossDmgBonusPct: 22,
      statusOnHit: { id: 'burning', chance: 0.5 },
      shadowmancerFinisherRetainStacks: 1,
    },
  },
  {
    templateId: 'mythic_col_cinder_crown',
    name: 'Cinder Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'warden', 'monk'],
    icon: 'item_raid_chancton_crown',
    lore: 'A slender circlet of cooled basalt that faintly warms in battle (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 18, mag: 22, def: 22, spd: 16, crit: 12, hpBonus: 165, wardBonus: 80, resBonus: 12 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Ashen Sovereign Mantle',
      description: 'Cheat-Death (+55% Ward), reflects 30% dmg, -16% incoming hits, and Guarded Warriors counter for 60% DEF.',
    },
    mythicMod: {
      cheatDeathWardPct: 55,
      thornsReflectPct: 30,
      incomingDmgReducePct: 16,
      wardShieldPct: 35,
      warriorGuardCounterPct: 60,
    },
  },
  {
    templateId: 'mythic_col_dawnstone_idol',
    name: 'Dawnstone Idol',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warden', 'mage', 'monk'],
    icon: 'item_adv_soma_chalice',
    lore: 'Carved from sun-blushed limestone by hands older than the continents (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 18, mag: 24, def: 18, spd: 14, crit: 12, hpBonus: 155, wardBonus: 78, resBonus: 12 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'First-Dawn Sanctuary',
      description: '+15% Ward/turn, +45% Summon Power, +0.35x Synergy, and expands max active Summons by +1.',
    },
    mythicMod: {
      wardRegenPct: 15,
      summonPowerPct: 45,
      synergyBonus: 0.35,
      wardenBonusSummonSlot: 1,
    },
  },
  {
    templateId: 'mythic_col_hollow_pearl',
    name: 'Hollow Pearl',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['mage', 'shadowmancer', 'warden'],
    icon: 'item_talos_ankle_seal',
    lore: 'Murmurs softly with distant ocean waves when held to the ear (Astral Reliquary Mythic Collectible).',
    baseStats: { atk: 16, mag: 24, def: 18, spd: 18, crit: 14, hpBonus: 145, wardBonus: 82, resBonus: 12 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Resonant Maelstrom',
      description: '30% Free Cast, 15% Lifesteal, 38% Storm lightning procs, and +1 Shadow Combo per skill cast.',
    },
    mythicMod: {
      freeSkillChance: 0.3,
      lifestealPct: 15,
      elementalProc: { element: 'storm', chance: 0.38, powerPct: 40 },
      shadowmancerBonusComboPerSkill: 1,
    },
  },
];

export const TIER_5_TO_10_RAID_GEAR_POOL: LootItemTemplate[] = [
  // TIER 5 RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t5_royal_oak_club',
    name: 'Sobek Warclub',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_raid_royal_oak_club',
    lore: 'Carved from black Nubian cedar bound in bronze river-scales; shatters cataract wards and anchors primal pacts.',
    baseStats: { atk: 44, mag: 22, def: 24, spd: 12, crit: 14, hpBonus: 190, wardBonus: 65, resBonus: 8 },
    isRaidGear: true,
    raidBossId: 'raid_knucker_lyminster',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Cataract Crush',
      description: 'Stuns river beasts, increases Summon Power +24%, and bolsters Boss Damage +18%.',
    },
    mythicMod: { bossDmgBonusPct: 18, summonPowerPct: 24, statusOnHit: { id: 'stunned', chance: 0.25 } },
  },
  {
    templateId: 'raid_t5_knucker_tome',
    name: 'Papyrus Grimoire',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_leg_feathered_encyclopaedia',
    lore: 'Bound in gilded Nile-croc leather from Kom Ombo sanctums; amplifies Water and Astral invocations.',
    baseStats: { atk: 10, mag: 46, def: 18, spd: 16, crit: 15, hpBonus: 150, wardBonus: 85, resBonus: 12 },
    isRaidGear: true,
    raidBossId: 'raid_knucker_lyminster',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Inundation Ebb',
      description: 'Restores +10 Mana/Energy on attack and boosts Water damage +22%.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 22, resourceOnAttack: 10, resistancePct: 6 },
  },
  {
    templateId: 'raid_t5_knucker_greaves',
    name: 'Cataract Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 5,
    icon: 'item_raid_wyrmscale_greaves',
    lore: 'Water-shedding crocodile scale chausses forged for guardians of the First Cataract.',
    baseStats: { atk: 18, mag: 18, def: 36, spd: 18, crit: 10, hpBonus: 210, wardBonus: 70, resBonus: 10 },
    isRaidGear: true,
    raidBossId: 'raid_knucker_lyminster',
    mythicMod: { incomingDmgReducePct: 10, wardShieldPct: 22, resistancePct: 5 },
  },

  // TIER 6 RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t6_chalk_treads',
    name: 'Titan Striders',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_raid_chalk_treads',
    lore: 'Chiseled from star-lit Pentelic marble; lends the unshakeable stride of the Sky-Bearing Titan.',
    baseStats: { atk: 20, mag: 20, def: 38, spd: 32, crit: 18, hpBonus: 200, wardBonus: 80, resBonus: 10 },
    isRaidGear: true,
    raidBossId: 'raid_wilmington_longman',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Firmament Stride',
      description: '+12% Crit Chance and triggers Earth shockwaves on strike.',
    },
    mythicMod: { critBonus: 12, elementalProc: { element: 'earth', chance: 0.32, powerPct: 30 } },
  },
  {
    templateId: 'raid_t6_wilmington_mantle',
    name: 'Star Cuirass',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_raid_wealden_plate',
    lore: 'Celestial bronze battle harness etched with the constellations Atlas bore.',
    baseStats: { atk: 22, mag: 22, def: 58, spd: 14, crit: 12, hpBonus: 320, wardBonus: 125, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_wilmington_longman',
    mythicMod: { incomingDmgReducePct: 14, wardShieldPct: 30, resistancePct: 6 },
  },
  {
    templateId: 'raid_t6_iron_grate_bulwark',
    name: 'Olympian Aegis',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 6,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_raid_iron_grate_bulwark',
    lore: 'Lattice greatshield hammered in Hephaestan sky-forges to brace falling heavens.',
    baseStats: { atk: 18, mag: 14, def: 52, spd: 10, crit: 10, hpBonus: 250, wardBonus: 150, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_wilmington_longman',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Firmament Lattice',
      description: 'Fortifies Ward by +150 (+35%) and lowers incoming blows by 15%.',
    },
    mythicMod: { wardShieldPct: 35, incomingDmgReducePct: 15, resistancePct: 8 },
  },

  // TIER 7 RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t7_leek_lance',
    name: 'Serpent Lance',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['rogue', 'warrior'],
    icon: 'item_raid_leek_lance',
    lore: 'Adorned with radiant jade quetzal plumes and obsidian teeth tempered in Fifth-Sun flame.',
    baseStats: { atk: 60, mag: 24, def: 22, spd: 28, crit: 24, hpBonus: 220, wardBonus: 75, resBonus: 10 },
    isRaidGear: true,
    raidBossId: 'raid_st_leonards_wyrm',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solar Serpent Pierce',
      description: '+26% Boss Damage, +14% Crit Chance, and inflicts Bleeding on strike.',
    },
    mythicMod: { bossDmgBonusPct: 26, critBonus: 14, statusOnHit: { id: 'bleeding', chance: 0.42 } },
  },
  {
    templateId: 'raid_t7_wyrmscale_greaves',
    name: 'Jade Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 7,
    icon: 'item_raid_wyrmscale_greaves',
    lore: 'Emerald sky-serpent tassets woven from Teotihuacan pyramid sun-plates.',
    baseStats: { atk: 24, mag: 24, def: 54, spd: 22, crit: 14, hpBonus: 290, wardBonus: 110, resBonus: 16 },
    isRaidGear: true,
    raidBossId: 'raid_st_leonards_wyrm',
    mythicMod: { incomingDmgReducePct: 15, resistancePct: 8, elementalProc: { element: 'fire', chance: 0.28, powerPct: 32 } },
  },
  {
    templateId: 'raid_t7_leonard_venom_focus',
    name: 'Solar Codex',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 7,
    icon: 'item_leg_feathered_encyclopaedia',
    lore: 'Gold-leaf solar calendar folded between obsidian plates; empowers Omni & Pact magic.',
    baseStats: { atk: 24, mag: 44, def: 30, spd: 20, crit: 16, hpBonus: 240, wardBonus: 120, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_st_leonards_wyrm',
    mythicMod: { synergyBonus: 28, summonPowerPct: 32, statusOnHit: { id: 'venom', chance: 0.35 } },
  },

  // TIER 8 RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t8_iron_grate_bulwark',
    name: 'Runeforge Bulwark',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_raid_iron_grate_bulwark',
    lore: 'Black dwarf-iron lattice quenched in Bifrost embers; radiates unyielding Ward & Elemental Resistance.',
    baseStats: { atk: 26, mag: 18, def: 68, spd: 14, crit: 12, hpBonus: 340, wardBonus: 220, resBonus: 20 },
    isRaidGear: true,
    raidBossId: 'raid_wealden_furnace_wraith',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Bifrost Crucible Aegis',
      description: 'Grants colossal Ward (+220 / +45% Shield), +20% Base Resistance, and 20% Damage Reduction.',
    },
    mythicMod: { wardShieldPct: 45, incomingDmgReducePct: 20, resistancePct: 10 },
  },
  {
    templateId: 'raid_t8_wealden_plate',
    name: 'Magma Cuirass',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 8,
    icon: 'item_raid_wealden_plate',
    lore: 'Forged in Muspelheim’s core; glows molten-gold whenever an enemy strike lands.',
    baseStats: { atk: 30, mag: 26, def: 74, spd: 16, crit: 14, hpBonus: 410, wardBonus: 165, resBonus: 18 },
    isRaidGear: true,
    raidBossId: 'raid_wealden_furnace_wraith',
    mythicMod: { incomingDmgReducePct: 20, elementalProc: { element: 'fire', chance: 0.35, powerPct: 38 }, resistancePct: 8 },
  },
  {
    templateId: 'raid_t8_royal_oak_club',
    name: 'Surtur Verdict',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_raid_royal_oak_club',
    lore: 'World-Tree ash scepter banded in twilight magma-steel; shatters divine shields and empowers packmates.',
    baseStats: { atk: 70, mag: 32, def: 34, spd: 18, crit: 18, hpBonus: 310, wardBonus: 125, resBonus: 12 },
    isRaidGear: true,
    raidBossId: 'raid_wealden_furnace_wraith',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Muspelheim Verdict',
      description: '+28% Boss Damage, +42% Summon Power, and heavy Stun chance on hit.',
    },
    mythicMod: { bossDmgBonusPct: 28, summonPowerPct: 42, statusOnHit: { id: 'stunned', chance: 0.3 } },
  },

  // TIER 9 RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t9_chancton_crown',
    name: 'Truth Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 9,
    icon: 'item_raid_chancton_crown',
    lore: 'Gold-and-lapis jackal diadem from the Hall of Two Truths; wards off Curse and Astral hexes.',
    baseStats: { atk: 32, mag: 40, def: 64, spd: 24, crit: 22, hpBonus: 360, wardBonus: 180, resBonus: 22 },
    isRaidGear: true,
    raidBossId: 'raid_chanctonbury_hart',
    mythicAbility: {
      type: 'stat_surge',
      title: "Ma'at Balance Ward",
      description: 'Grants +50% Ward Shield, +30% Synergy Power, and high Curse/Elemental Resistance.',
    },
    mythicMod: { wardShieldPct: 50, synergyBonus: 30, resistancePct: 12 },
  },
  {
    templateId: 'raid_t9_leek_lance',
    name: 'Eclipse Polearm',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'warrior'],
    icon: 'item_raid_leek_lance',
    lore: 'Shadow-quenched apex spear blessed beneath Duat’s twelve midnight gates.',
    baseStats: { atk: 82, mag: 34, def: 28, spd: 36, crit: 30, hpBonus: 290, wardBonus: 110, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_chanctonbury_hart',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Duat Twin-Sever',
      description: '+32% Boss Damage, +18% Crit Chance, and Curse-Bleed procs.',
    },
    mythicMod: { bossDmgBonusPct: 32, critBonus: 18, elementalProc: { element: 'curse', chance: 0.35, powerPct: 40 } },
  },
  {
    templateId: 'raid_t9_chancton_amulet',
    name: 'Maat Torc',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 9,
    icon: 'item_raid_pendragon_focus',
    lore: 'Electrum funeral collar amplifying multi-element Omni spells and companion AI volleys.',
    baseStats: { atk: 30, mag: 48, def: 42, spd: 28, crit: 22, hpBonus: 320, wardBonus: 165, resBonus: 20 },
    isRaidGear: true,
    raidBossId: 'raid_chanctonbury_hart',
    mythicMod: { bonusPct: 24, resourceOnAttack: 14, summonPowerPct: 45, resistancePct: 10 },
  },

  // TIER 10 END-GAME RAID EXCLUSIVE GEAR
  {
    templateId: 'raid_t10_iron_grate_bulwark',
    name: 'Destiny Bastion',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 10,
    icon: 'item_raid_iron_grate_bulwark',
    lore: 'End-game pantheon greatshield—star-iron lattice inlaid with Cosmic Dragon scales.',
    baseStats: { atk: 34, mag: 34, def: 88, spd: 20, crit: 18, hpBonus: 460, wardBonus: 310, resBonus: 26 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Abzu Primordial Bastion',
      description: 'Grants +310 base Ward (+60% Shield), +25% Incoming Reduction, and +12% Extra Resistance.',
    },
    mythicMod: { wardShieldPct: 60, incomingDmgReducePct: 25, resistancePct: 12 },
  },
  {
    templateId: 'raid_t10_royal_oak_club',
    name: 'Primordial Scepter',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Supreme crushing scepter of the Primordial Pantheon—forged for heavy impact, Ward, and Pact mastery.',
    baseStats: { atk: 96, mag: 48, def: 46, spd: 24, crit: 22, hpBonus: 420, wardBonus: 180, resBonus: 16 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Pantheon World-Shatter',
      description: '+35% Boss Damage, +60% Summon Power, and high Stun chance with Astral tremors.',
    },
    mythicMod: {
      bossDmgBonusPct: 35,
      summonPowerPct: 60,
      statusOnHit: { id: 'stunned', chance: 0.35 },
      elementalProc: { element: 'astral', chance: 0.4, powerPct: 45 },
    },
  },
  {
    templateId: 'raid_t10_leek_lance',
    name: 'Dragonbane Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'warrior'],
    icon: 'item_raid_leek_lance',
    lore: 'Supreme pantheon dragon-slayer lance engineered for devastating Double-Hit critical cascades.',
    baseStats: { atk: 98, mag: 40, def: 32, spd: 44, crit: 36, hpBonus: 360, wardBonus: 140, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Tiamat Scale-Pierce',
      description: '+38% Boss Damage, +22% Crit Chance, and guaranteed Bleed / Storm shockwaves.',
    },
    mythicMod: {
      bossDmgBonusPct: 38,
      critBonus: 22,
      statusOnHit: { id: 'bleeding', chance: 0.45 },
      elementalProc: { element: 'storm', chance: 0.38, powerPct: 42 },
    },
  },
  {
    templateId: 'raid_t10_pendragon_focus',
    name: 'Nebula Astrolabe',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_raid_pendragon_focus',
    lore: 'Supreme arcane catalyst housing the First Ocean’s resonance for Omni-Skill mastery.',
    baseStats: { atk: 32, mag: 102, def: 36, spd: 34, crit: 28, hpBonus: 380, wardBonus: 210, resBonus: 20 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Cosmic Omni-Resonance',
      description: '+32% Elemental Damage, +36% Synergy Power, and +16 Resource per attack.',
    },
    mythicMod: { bonusPct: 32, synergyBonus: 36, resourceOnAttack: 16, summonPowerPct: 50 },
  },
  {
    templateId: 'raid_t10_wealden_plate',
    name: 'Pantheon Mail',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 10,
    icon: 'item_raid_wealden_plate',
    lore: 'End-game Raid cuirass imbued with primordial Ward, Resistance, and vitality.',
    baseStats: { atk: 36, mag: 36, def: 94, spd: 22, crit: 18, hpBonus: 520, wardBonus: 240, resBonus: 24 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Pantheon Eternal Aegis',
      description: 'Reduces all incoming hits by 26%, +55% Ward Shield, and +10% Resistance.',
    },
    mythicMod: { incomingDmgReducePct: 26, wardShieldPct: 55, resistancePct: 10 },
  },
  {
    templateId: 'raid_t5_nile_recurve_bow',
    name: 'Cataract Warbow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_adv_composite_bow',
    lore: '1-Handed Nile-reed & horn recurve salvaged from Sobek sanctums; pairs with Off-Hand quivers.',
    baseStats: { atk: 38, mag: 14, def: 12, spd: 22, crit: 18, hpBonus: 130, wardBonus: 45, resBonus: 6 },
    isRaidGear: true,
    raidBossId: 'raid_knucker_lyminster',
    mythicMod: { bossDmgBonusPct: 18, critBonus: 10, statusOnHit: { id: 'bleeding', chance: 0.35 } },
  },
  {
    templateId: 'raid_t7_wyrm_venom_quiver',
    name: 'Serpent Quiver',
    slot: 'Off-Hand',
    weaponType: 'quiver',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_adv_venom_quiver',
    lore: 'Off-Hand emerald plume quiver coated in sky-wyrm venom for lethal 1H Bow strikes.',
    baseStats: { atk: 34, mag: 18, def: 20, spd: 26, crit: 22, hpBonus: 180, wardBonus: 80, resBonus: 10 },
    isRaidGear: true,
    raidBossId: 'raid_st_leonards_wyrm',
    mythicMod: { critBonus: 12, statusOnHit: { id: 'venom', chance: 0.45 } },
  },
  {
    templateId: 'raid_t9_duat_siege_arbalest',
    name: 'Anubis Crossbow',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    icon: 'item_leg_repeating_crossbow',
    lore: '2-Handed Duat iron arbalest (no quiver needed); turns Attack into Bolt and amplifies Curse/Bleed DoTs.',
    baseStats: { atk: 86, mag: 34, def: 26, spd: 32, crit: 30, hpBonus: 260, wardBonus: 110, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_chanctonbury_hart',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Midnight Bolt Resonance',
      description: '+30% Boss Damage, +18% Crit Chance, and 45% Curse proc to prime Bolt DoT detonations.',
    },
    mythicMod: { bossDmgBonusPct: 30, critBonus: 18, statusOnHit: { id: 'cursed', chance: 0.45 } },
  },
  {
    templateId: 'raid_t10_pantheon_astral_bow',
    name: 'Tiamat Bow',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    weaponType: 'bow',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer'],
    icon: 'item_orn_astral_runebow',
    lore: 'End-game 1-Handed pantheon sky-bow firing comet-velocity arrows alongside any Off-Hand quiver.',
    baseStats: { atk: 88, mag: 38, def: 22, spd: 44, crit: 34, hpBonus: 290, wardBonus: 130, resBonus: 14 },
    isRaidGear: true,
    raidBossId: 'raid_pendragon_twin_wyrms',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Sky-Dragon Volley',
      description: '+35% Boss Damage, +20% Crit Chance, and 40% Astral shockwaves.',
    },
    mythicMod: {
      bossDmgBonusPct: 35,
      critBonus: 20,
      elementalProc: { element: 'astral', chance: 0.4, powerPct: 45 },
    },
  },
];

export const WORLD_EVENT_EXCHANGE_GEAR_POOL: LootItemTemplate[] = [
  {
    templateId: 'event_crimson_eclipse_greatsword',
    name: 'Eclipse Greatsword',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_yule_runed_greatsword',
    lore: 'Forged in Carpathian blood-eclipse iron; thirsts for bleeding & cursed foes.',
    baseStats: { atk: 78, mag: 62, def: 18, spd: 20, crit: 24, hpBonus: 260, wardBonus: 110 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Eclipse Hemorrhage',
      description: '+28% Blood & Physical damage, +24% Synergy power, and 50% Bleed on hit.',
    },
    mythicMod: { elementBonus: 'blood', bonusPct: 28, synergyBonus: 24, statusOnHit: { id: 'bleeding', chance: 0.5 } },
  },
  {
    templateId: 'event_astral_tempest_grimoire',
    name: 'Tempest Codices',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_leg_feathered_encyclopaedia',
    lore: 'Bound during rare celestial storms above Jelling; crackles with gale and thunder.',
    baseStats: { atk: 24, mag: 82, def: 38, spd: 26, crit: 22, hpBonus: 180, wardBonus: 210, resBonus: 14 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Tempest Convergence',
      description: '+30% Wind & Storm damage, +14 Resource per attack, and 35% Stun proc.',
    },
    mythicMod: { elementBonus: 'wind', bonusPct: 30, resourceOnAttack: 14, elementalProc: { element: 'storm', chance: 0.35, powerPct: 28 } },
  },
  {
    templateId: 'event_solar_zenith_crown',
    name: 'Solar Diadem',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_apep_crown_horizon_eater',
    lore: 'Blazing meridian circlet recovered when desert mirage suns align at noon.',
    baseStats: { atk: 44, mag: 54, def: 52, spd: 20, crit: 20, hpBonus: 320, wardBonus: 170, resBonus: 16 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Meridian Corona',
      description: '+26% Fire damage, +24% Boss damage, and +35% Ward shield capacity.',
    },
    mythicMod: { elementBonus: 'fire', bonusPct: 26, bossDmgBonusPct: 24, wardShieldPct: 35 },
  },
  {
    templateId: 'event_eclipse_sovereign_shroud',
    name: 'Eclipse Vestment',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 5,
    icon: 'item_apep_duat_star_shroud',
    lore: 'Woven from twilight mist and aether silk; deflects incoming hexes and blades.',
    baseStats: { atk: 24, mag: 32, def: 74, spd: 16, crit: 14, hpBonus: 380, wardBonus: 200, resBonus: 18 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Aether Ward Veil',
      description: 'Reduces incoming hits by 18%, +40% Ward Shield, and +10% Resistance.',
    },
    mythicMod: { incomingDmgReducePct: 18, wardShieldPct: 40, resistancePct: 10 },
  },
  {
    templateId: 'event_gale_thread_treads',
    name: 'Slipstream Greaves',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 5,
    icon: 'item_orn_feet',
    lore: 'Quicksilver anklets blessed by rare tempest spirits.',
    baseStats: { atk: 28, mag: 28, def: 46, spd: 34, crit: 18, hpBonus: 160, wardBonus: 120 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Cyclone Stride',
      description: '+24% Wind damage, +15% Crit Rate, and +28% Companion power.',
    },
    mythicMod: { elementBonus: 'wind', bonusPct: 24, critBonus: 15, summonPowerPct: 28 },
  },
  {
    templateId: 'event_aether_pendulum_amulet',
    name: 'Aether Astrolabe',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 5,
    icon: 'item_adv_stepwell_astrolabe',
    lore: 'Calibrates rare celestial conjunctions, magnifying every elemental resonance.',
    baseStats: { atk: 34, mag: 46, def: 32, spd: 22, crit: 20, hpBonus: 240, wardBonus: 160, resBonus: 14, viewDistanceBonusPct: 15 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Celestial Conjunction',
      description: '+26% Synergy Power, +40% Summon Strength, and +15% Overworld View Distance.',
    },
    mythicMod: { synergyBonus: 26, summonPowerPct: 40, resourceOnAttack: 12 },
  },
  {
    templateId: 'event_starfall_crescent_glaive',
    name: 'Starfall Glaive',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 3,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_adv_vajra_spear',
    lore: 'Tempered in meteoric silver from Jelling tempest strikes; cleaves with cyclonic velocity.',
    baseStats: { atk: 46, mag: 18, def: 16, spd: 22, crit: 16, hpBonus: 140, wardBonus: 60 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Meteor Gale Arc',
      description: '+22% Physical & Wind damage and +12% Critical Chance.',
    },
    mythicMod: { elementBonus: 'wind', bonusPct: 22, critBonus: 12 },
  },
  {
    templateId: 'event_eclipse_horizon_staff',
    name: 'Horizon Staff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['mage', 'shadowmancer'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Crown-scepter channeled under the Carpathian Blood Eclipse; bends astral hexes into siphon bolts.',
    baseStats: { atk: 18, mag: 86, def: 24, spd: 24, crit: 20, hpBonus: 200, wardBonus: 170, resBonus: 12 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Twilight Siphon',
      description: '+28% Curse & Astral damage, +16 Resource per attack, and 35% Cursed proc.',
    },
    mythicMod: { elementBonus: 'curse', bonusPct: 28, resourceOnAttack: 16, statusOnHit: { id: 'cursed', chance: 0.35 } },
  },
  {
    templateId: 'event_twin_comet_blades',
    name: 'Comet Daggers',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['rogue', 'shadowmancer'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Twin star-iron dirks quenched in desert zenith heat for lightning-fast precision.',
    baseStats: { atk: 48, mag: 28, def: 12, spd: 32, crit: 24, hpBonus: 110, wardBonus: 70 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Comet Flurry',
      description: '+22% Astral damage, +18% Crit Chance, and 40% Bleed on Hit.',
    },
    mythicMod: { elementBonus: 'astral', bonusPct: 22, critBonus: 18, statusOnHit: { id: 'bleeding', chance: 0.4 } },
  },
  {
    templateId: 'event_sunstone_aegis_buckler',
    name: 'Sunstone Buckler',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_orn_caldera_tower',
    lore: 'Mirrored solar bronze buckler forged during the Nile Solar Zenith to turn flames aside.',
    baseStats: { atk: 16, mag: 14, def: 58, spd: 14, crit: 10, hpBonus: 210, wardBonus: 160, resBonus: 12 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Solar Bastion',
      description: '-14% Incoming damage, +30% Ward Shield, and 30% Burning counter-strike.',
    },
    mythicMod: { incomingDmgReducePct: 14, wardShieldPct: 30, statusOnHit: { id: 'burning', chance: 0.3 } },
  },
  {
    templateId: 'event_lunar_veil_cowl',
    name: 'Lunar Cowl',
    slot: 'Helmet',
    rarity: 'Legendary',
    minTier: 2,
    icon: 'item_leg_helmet',
    lore: 'A silver-stitched expedition hood consecrated beneath Stonehenge during a crimson moon.',
    baseStats: { atk: 20, mag: 24, def: 26, spd: 16, crit: 12, hpBonus: 120, wardBonus: 80, resBonus: 8 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Moonlit Focus',
      description: '+16% Astral damage and +10% Critical Chance.',
    },
    mythicMod: { elementBonus: 'astral', bonusPct: 16, critBonus: 10 },
  },
  {
    templateId: 'event_constellation_legplates',
    name: 'Constellation Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 5,
    icon: 'item_orn_legs',
    lore: 'Star-mapped bronze cuisses inscribed with all twelve Pangaean sky-zodiacs.',
    baseStats: { atk: 32, mag: 32, def: 56, spd: 26, crit: 18, hpBonus: 270, wardBonus: 150, resBonus: 14 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Zodiac Stride',
      description: '+24% Synergy power, +20% Boss damage, and +14 Resource per attack.',
    },
    mythicMod: { synergyBonus: 24, bossDmgBonusPct: 20, resourceOnAttack: 14 },
  },
  {
    templateId: 'event_zenith_mirage_cuisses',
    name: 'Mirage Chausses',
    slot: 'Legs',
    rarity: 'Legendary',
    minTier: 3,
    icon: 'item_leg_legs',
    lore: 'Sun-bleached scale leg-guards worn by Uluru songline sentinels under blazing skies.',
    baseStats: { atk: 18, mag: 18, def: 32, spd: 18, crit: 11, hpBonus: 145, wardBonus: 95, resBonus: 8 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Mirage Guard',
      description: '+15% Fire damage and +20% Ward Shield capacity.',
    },
    mythicMod: { elementBonus: 'fire', bonusPct: 15, wardShieldPct: 20 },
  },
  {
    templateId: 'event_comet_scale_brigandine',
    name: 'Comet Brigandine',
    slot: 'Armor',
    rarity: 'Legendary',
    minTier: 2,
    icon: 'item_leg_night_jaguar_cloak',
    lore: 'Lightweight meteoric-iron scales tailored for World Event trackers across early expeditions.',
    baseStats: { atk: 14, mag: 16, def: 38, spd: 14, crit: 10, hpBonus: 170, wardBonus: 95, resBonus: 10 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'stat_surge',
      title: 'Aether Guard',
      description: '-12% Incoming damage and +18% Companion power.',
    },
    mythicMod: { incomingDmgReducePct: 12, summonPowerPct: 18 },
  },
  {
    templateId: 'seasonal_midwinter_frostblade',
    name: 'Frostbite Solstice Greatsword',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Tempered under Midwinter auroras; its glacial edge slows foes with winter frost.',
    baseStats: { atk: 68, mag: 62, def: 24, spd: 18, crit: 20, hpBonus: 220, wardBonus: 140 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solstice Permafrost',
      description: '+28% Water/Frost damage, +22% Ward Shield capacity, and 45% Slow on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 28, wardShieldPct: 22, statusOnHit: { id: 'slowed', chance: 0.45 } },
  },
  {
    templateId: 'seasonal_spring_thornblade',
    name: 'Equinox Verdant Thornblade',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Braided from living vernal briars and forged steel; blooms with venomous vigor.',
    baseStats: { atk: 64, mag: 64, def: 20, spd: 26, crit: 22, hpBonus: 200, wardBonus: 120 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Vernal Overgrowth',
      description: '+28% Earth damage, +14 Resource per attack, and 45% Venom on hit.',
    },
    mythicMod: { elementBonus: 'earth', bonusPct: 28, resourceOnAttack: 14, statusOnHit: { id: 'venom', chance: 0.45 } },
  },
  {
    templateId: 'seasonal_midsummer_sunspear',
    name: 'Helios Sunspire Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_weapon_firepike',
    lore: 'Forged at the Midsummer zenith; channels blinding solar flares through every thrust.',
    baseStats: { atk: 70, mag: 66, def: 18, spd: 24, crit: 24, hpBonus: 210, wardBonus: 120 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Zenith Flare',
      description: '+28% Fire damage, +20% Boss damage, and 45% Burn on hit.',
    },
    mythicMod: { elementBonus: 'fire', bonusPct: 28, bossDmgBonusPct: 20, statusOnHit: { id: 'burning', chance: 0.45 } },
  },
  {
    templateId: 'seasonal_harvest_scythe',
    name: "Reaper's Harvest Scythe",
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_harbinger_scythe',
    lore: 'Crescent harvest blade quenched in red moonlight; carves crimson arcs across the battlefield.',
    baseStats: { atk: 72, mag: 64, def: 16, spd: 22, crit: 26, hpBonus: 210, wardBonus: 110 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Blood Harvest',
      description: '+28% Blood damage, +22% Synergy power, and 50% Bleed on hit.',
    },
    mythicMod: { elementBonus: 'blood', bonusPct: 28, synergyBonus: 22, statusOnHit: { id: 'bleeding', chance: 0.5 } },
  },
  // === MIDWINTER: THE FROSTBOUND SOVEREIGN — CLASS-MATCHED FROST WEAPONS & RELIC ===
  {
    templateId: 'midwinter_glacierbreaker_greatsword',
    name: 'Glacierbreaker Greatsword',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Cleaved from glacial iron beneath Ymir-Vane’s aurora; its cyan-silver fuller shatters frostbound shields.',
    baseStats: { atk: 74, mag: 42, def: 26, spd: 16, crit: 20, hpBonus: 260, wardBonus: 170 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Glacierbreaker Cleave',
      description: '+28% Water/Frost damage, +22% Ward Shield capacity, and 45% Slow on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 28, wardShieldPct: 22, statusOnHit: { id: 'slowed', chance: 0.45 } },
  },
  {
    templateId: 'midwinter_rimefang_daggers',
    name: 'Rimefang Daggers',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Paired frosted-silver stilettos quenched in solstice snow; twin cyan arcs numb prey before they can strike.',
    baseStats: { atk: 64, mag: 36, def: 14, spd: 32, crit: 28, hpBonus: 180, wardBonus: 110 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Twin Rime-Bite',
      description: '+26% Water/Frost damage, +14 Resource per attack, and 50% Slow on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 26, resourceOnAttack: 14, statusOnHit: { id: 'slowed', chance: 0.5 } },
  },
  {
    templateId: 'midwinter_solstice_longbow',
    name: 'Solstice Longbow',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_astral_runebow',
    lore: 'Carved from frost-hardened yew and strung with silvered aurora cord; looses crystalline frost shafts.',
    baseStats: { atk: 68, mag: 54, def: 16, spd: 28, crit: 26, hpBonus: 200, wardBonus: 130 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solstice Piercing Volley',
      description: '+28% Water/Frost damage, +20% Boss damage, and 45% Armor Break on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 28, bossDmgBonusPct: 20, statusOnHit: { id: 'armor_break', chance: 0.45 } },
  },
  {
    templateId: 'midwinter_permafrost_sceptre',
    name: 'Permafrost Sceptre',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_brahmanda_scepter',
    lore: 'A glacial silver staff crowned with a warm solstice lantern crystal; channels freezing starlight with zero recoil.',
    baseStats: { atk: 34, mag: 76, def: 18, spd: 22, crit: 22, hpBonus: 210, wardBonus: 185 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: 'Lantern of Permafrost',
      description: '+30% Water/Frost damage, +16 Resource per attack, and 50% Slow on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 30, resourceOnAttack: 16, statusOnHit: { id: 'slowed', chance: 0.5 } },
  },
  {
    templateId: 'midwinter_frostbound_signet',
    name: "Regent's Frostbound Signet",
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Rare glacial signet shed by Ymir-Vane, the Glacial Regent; hums with solstice aurora and lantern warmth.',
    baseStats: { atk: 28, mag: 28, def: 22, spd: 18, crit: 18, hpBonus: 190, wardBonus: 180 },
    isWorldEventGear: true,
    mythicAbility: {
      type: 'skill_altering',
      title: "Sovereign's Solstice Ward",
      description: '+24% Ward Shield capacity, +20% Water/Frost damage, and +18% Boss damage.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 20, wardShieldPct: 24, bossDmgBonusPct: 18 },
  },
];

export const YULE_GOLIATH_WEAPON_TEMPLATE_IDS = [
  'yule_runed_greatsword',
  'glacial_craghammer',
  'yule_rimefang_twin_daggers',
  'hearth_shard_runic_staff',
  'yule_ember_battleaxe',
] as const;

export const YULE_GOLIATH_THEMATIC_DROP_IDS = [
  'yule_goliath_trophy',
  'packed_rime_core',
  'charred_coal_ember',
  'frost_bound_birch_twig',
] as const;

export const YULE_GOLIATH_LOOT_POOL: LootItemTemplate[] = [
  {
    templateId: 'yule_runed_greatsword',
    name: 'Yule-Runed Greatsword',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_yule_runed_greatsword',
    lore: 'Broad runed frost-steel greatsword claimed from the fallen Yule Goliath. Engraved Norse winter runes cleave straight through heavy armor.',
    baseStats: { atk: 78, mag: 34, def: 24, spd: 16, crit: 20, hpBonus: 265, wardBonus: 150 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 24 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Runed Glacial Cleave',
      description: '+28% Physical & Frost cleave damage, +22% Boss stagger/damage, and 55% Armor Break on hit.',
    },
    mythicMod: {
      elementBonus: 'water',
      bonusPct: 28,
      bossDmgBonusPct: 22,
      statusOnHit: { id: 'armor_break', chance: 0.55 },
    },
  },
  {
    templateId: 'glacial_craghammer',
    name: 'Glacial Craghammer',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_glacial_craghammer',
    lore: 'Stone-plated glacial maul strapped in weathered leather and winter runes. One overhead strike rings with avalanche thunder.',
    baseStats: { atk: 84, mag: 24, def: 32, spd: 12, crit: 18, hpBonus: 295, wardBonus: 160 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 24 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Permafrost Impact',
      description: '+30% Heavy Physical impact, +18% Ward Shield capacity, and 45% Stun on hit.',
    },
    mythicMod: {
      elementBonus: 'physical',
      bonusPct: 30,
      wardShieldPct: 18,
      statusOnHit: { id: 'stunned', chance: 0.45 },
    },
  },
  {
    templateId: 'yule_rimefang_twin_daggers',
    name: 'Rimefang Twin Daggers',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_yule_rimefang_daggers',
    lore: 'Matched glacial twin blades etched with pale blue solstice runes and wrapped in dark birch hilts. Tears frosty bleeding wounds in rapid flurries.',
    baseStats: { atk: 68, mag: 32, def: 14, spd: 36, crit: 32, hpBonus: 190, wardBonus: 115 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 24 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Twin Frost-Bite',
      description: '+26% Frost & Crit strike synergy, +16 Resource per attack, and 55% Bleed on hits & crits.',
    },
    mythicMod: {
      elementBonus: 'water',
      bonusPct: 26,
      resourceOnAttack: 16,
      statusOnHit: { id: 'bleeding', chance: 0.55 },
    },
  },
  {
    templateId: 'hearth_shard_runic_staff',
    name: 'Hearth-Shard Runic Staff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_hearth_shard_staff',
    lore: 'Gnarled winter-birch stave cradling an ember-warm prism locked inside glacial crystal. Channels both hearthfire and permafrost.',
    baseStats: { atk: 32, mag: 82, def: 18, spd: 24, crit: 24, hpBonus: 220, wardBonus: 200 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 24 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solstice Prism Conduit',
      description: '+32% Elemental Spell damage, +18 Resource on cast, and 45% Slow on hit.',
    },
    mythicMod: {
      elementBonus: 'water',
      bonusPct: 32,
      resourceOnAttack: 18,
      statusOnHit: { id: 'slowed', chance: 0.45 },
    },
  },
  {
    templateId: 'yule_ember_battleaxe',
    name: 'Yule-Ember Battleaxe',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_yule_ember_battleaxe',
    lore: 'Double-headed battleaxe forged with frost-runed steel on one crescent and incandescent coal-ember steel on the other. Shatters Rime-Plate Bastion and melts a collapsed Yule Goliath core.',
    baseStats: { atk: 80, mag: 46, def: 22, spd: 18, crit: 24, hpBonus: 255, wardBonus: 145 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 24 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Core-Melter Edge',
      description: '+34% Fire/Ember damage, +24% Boss damage, and 65% Burn on hit (shatters Rime-Plate Bastion & melts Yule Goliath’s coal core).',
    },
    mythicMod: {
      elementBonus: 'fire',
      bonusPct: 34,
      bossDmgBonusPct: 24,
      statusOnHit: { id: 'burning', chance: 0.65 },
    },
  },
  // === THEMATIC SNOWMAN & YULE GOLIATH TROPHY / COMPONENT DROPS ===
  {
    templateId: 'yule_goliath_trophy',
    name: 'Yule Goliath Trophy',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    icon: 'item_yule_goliath_trophy',
    lore: 'Rare glacial effigy carved from the Yule Goliath’s stone shoulder crest and glowing ember brow. Proof of mastery over Midwinter’s colossus.',
    baseStats: { atk: 24, mag: 24, def: 26, spd: 14, crit: 18, hpBonus: 220, wardBonus: 190 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath'],
    bossDropOnly: { bossId: 'yule_goliath', bossName: 'Yule Goliath', dropRatePct: 16 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Colossus of the Drift',
      description: '+24% Ward Shield capacity, +18% Boss damage, and Frost/Knockback resilience.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 18, wardShieldPct: 24, bossDmgBonusPct: 18 },
  },
  {
    templateId: 'packed_rime_core',
    name: 'Packed Rime Core',
    slot: 'Amulet',
    rarity: 'Legendary',
    minTier: 1,
    icon: 'item_packed_rime_core',
    lore: 'Dense glacial heart recovered from Midwinter snowmen; radiates a crisp frost aura that fortifies wards.',
    baseStats: { atk: 14, mag: 20, def: 20, spd: 10, crit: 12, hpBonus: 145, wardBonus: 140 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath', 'rime_bruiser'],
    mythicAbility: {
      type: 'stat_surge',
      title: 'Glacial Heart',
      description: '+18% Water/Frost power and +16% Ward Shield capacity.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 18, wardShieldPct: 16 },
  },
  {
    templateId: 'charred_coal_ember',
    name: 'Charred Coal Ember',
    slot: 'Amulet',
    rarity: 'Legendary',
    minTier: 1,
    icon: 'item_charred_coal_ember',
    lore: 'A still-smoldering hearthstone eye plucked from a shattered snowman construct. Infuses attacks with ember heat.',
    baseStats: { atk: 20, mag: 22, def: 10, spd: 14, crit: 16, hpBonus: 115, wardBonus: 95 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath', 'rime_bruiser'],
    mythicAbility: {
      type: 'skill_altering',
      title: 'Smoldering Core',
      description: '+22% Fire/Ember damage and 40% Burn on hit.',
    },
    mythicMod: { elementBonus: 'fire', bonusPct: 22, statusOnHit: { id: 'burning', chance: 0.4 } },
  },
  {
    templateId: 'frost_bound_birch_twig',
    name: 'Frost-Bound Birch Twig',
    slot: 'Off-Hand',
    rarity: 'Advanced',
    minTier: 1,
    icon: 'item_frost_bound_birch_twig',
    lore: 'Gnarled winter birch bough sheathed in crystalline rime, snapped from a Rime Bruiser’s arm.',
    baseStats: { atk: 16, mag: 18, def: 16, spd: 12, crit: 10, hpBonus: 110, wardBonus: 105 },
    isWorldEventGear: true,
    sourceEnemyIds: ['yule_goliath', 'rime_bruiser'],
    mythicAbility: {
      type: 'stat_surge',
      title: 'Birch-Claw Ward',
      description: '+14% Water/Frost damage and 30% Slow on hit.',
    },
    mythicMod: { elementBonus: 'water', bonusPct: 14, statusOnHit: { id: 'slowed', chance: 0.3 } },
  },
];

export const GREECE_AND_ROME_LOOT_POOL: LootItemTemplate[] = [
  {
    templateId: 'rome_mars_eagle_scutum',
    name: 'Legion Scutum',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_rome_eagle_scutum',
    lore: 'Towering crimson-and-gold scutum recovered from Centurion Maximus along the Appian Forum.',
    baseStats: { atk: 14, mag: 8, def: 46, spd: 12, crit: 10, hpBonus: 190, wardBonus: 110, resBonus: 10 },
    biome: 'southern_europe',
    sourceEnemyIds: ['mars_champion_boss', 'praetorian_eagle_guard'],
    bossDropOnly: { bossId: 'mars_champion_boss', bossName: 'Centurion Maximus', dropRatePct: 35 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Testudo Phalanx',
      description: '-14% incoming damage, +22% Ward Shield, and +18% Boss Damage.',
    },
    mythicMod: { incomingDmgReducePct: 14, wardShieldPct: 22, bossDmgBonusPct: 18 },
  },
  {
    templateId: 'rome_vulcan_pyroclast_plate',
    name: 'Vesuvian Lorica',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 6,
    allowedClasses: ['warrior', 'warden', 'monk'],
    icon: 'item_leg_terracotta_lamellar',
    lore: 'Volcanic-bronze lorica segmentata quenched inside Mount Vesuvius’s forge-vents.',
    baseStats: { atk: 24, mag: 24, def: 58, spd: 14, crit: 12, hpBonus: 260, wardBonus: 130, resBonus: 12 },
    biome: 'southern_europe',
    sourceEnemyIds: ['vulcan_titan_boss', 'samnite_arena_gladiator'],
    bossDropOnly: { bossId: 'vulcan_titan_boss', bossName: 'Vesuvian Titan', dropRatePct: 35 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Mantle of Vulcan',
      description: '+24% Fire damage, 20% Thorns reflect, and 35% chance to inflict Burning.',
    },
    mythicMod: { elementBonus: 'fire', bonusPct: 24, thornsReflectPct: 20, statusOnHit: { id: 'burning', chance: 0.35 } },
  },
  {
    templateId: 'greece_t1_ithaca_kopis',
    name: 'Ithaca Kopis',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Legendary',
    minTier: 1,
    allowedClasses: ['warrior', 'rogue', 'shadowmancer'],
    icon: 'item_greece_kopis',
    lore: 'Curved Ionian bronze blade prized by Odysseus’s mariners against Tier 1 suitors.',
    baseStats: { atk: 18, mag: 6, def: 6, spd: 14, crit: 12, hpBonus: 55 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t1_antinous', 'ithacan_sea_raider'],
  },
  {
    templateId: 'greece_t2_marsyas_panpipe_staff',
    name: 'Satyr Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Legendary',
    minTier: 2,
    allowedClasses: ['monk', 'mage', 'warden'],
    icon: 'item_adv_agni_censer_staff',
    lore: 'Hollow Boeotian olive-wood quarterstaff whistling with wind-borne melodies.',
    baseStats: { atk: 24, mag: 26, def: 12, spd: 20, crit: 14, hpBonus: 80 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t2_marsyas', 'thessalian_centaur_outrider'],
  },
  {
    templateId: 'greece_t3_athenian_owl_aegis',
    name: 'Owl Aegis',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 3,
    allowedClasses: ['warrior', 'mage', 'warden', 'sword_dancer'],
    icon: 'item_leg_phalanx_mirror',
    lore: 'Polished silver-rimmed Attic aspis embossed with Athena’s watchful owl.',
    baseStats: { atk: 12, mag: 22, def: 32, spd: 16, crit: 12, hpBonus: 140, wardBonus: 95, resBonus: 10 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t3_palladium', 'attic_hoplite_phalanxer'],
    bossDropOnly: { bossId: 'greek_boss_t3_palladium', bossName: 'Palladium Sentinel', dropRatePct: 35 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Wisdom of Pallas',
      description: '+20% Astral & Wind damage, +22% Ward Shield, and +8 Resource per strike.',
    },
    mythicMod: { elementBonus: 'astral', bonusPct: 20, wardShieldPct: 22, resourceOnAttack: 8 },
  },
  {
    templateId: 'greece_t4_delphic_laurel_diadem',
    name: 'Laurel Circlet',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['mage', 'warden', 'shadowmancer'],
    icon: 'item_greece_laurel_circlet',
    lore: 'Gilded prophetic diadem steeped in the fragrant mists of Mount Parnassus.',
    baseStats: { atk: 16, mag: 34, def: 26, spd: 20, crit: 16, hpBonus: 165, wardBonus: 110, resBonus: 12 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t4_python', 'delphic_laurel_mystic'],
    bossDropOnly: { bossId: 'greek_boss_t4_python', bossName: 'Omphalos Python', dropRatePct: 35 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Pythian Foresight',
      description: '24% Free Skill Cast refund, +16% Crit Chance, and +18% Synergy Power.',
    },
    mythicMod: { freeSkillChance: 0.24, critBonus: 16, synergyBonus: 0.18 },
  },
  {
    templateId: 'greece_t5_spartan_dory_spear',
    name: 'Spartan Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'monk', 'warden'],
    icon: 'item_adv_vajra_spear',
    lore: 'Ash-shafted Spartan dory balanced to pierce phalanx shields and Titan scales alike.',
    baseStats: { atk: 54, mag: 18, def: 22, spd: 26, crit: 22, hpBonus: 210, wardBonus: 85 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t5_leonidas', 'lacedaemon_agema_pikeman'],
    bossDropOnly: { bossId: 'greek_boss_t5_leonidas', bossName: 'King Leonidas', dropRatePct: 35 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Thermopylae Unbroken',
      description: '+26% Boss Damage, +18% Crit Chance, and 45% Armor-Piercing bleed.',
    },
    mythicMod: { bossDmgBonusPct: 26, critBonus: 18, wardPiercePct: 35, statusOnHit: { id: 'bleeding', chance: 0.45 } },
  },
  {
    templateId: 'greece_t6_nemean_pelt_cuirass',
    name: 'Nemean Cuirass',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 6,
    allowedClasses: ['warrior', 'rogue', 'warden', 'monk'],
    icon: 'item_leg_night_jaguar_cloak',
    lore: 'Impervious golden lion-hide draped over heroic bronze battle-harness.',
    baseStats: { atk: 28, mag: 22, def: 62, spd: 20, crit: 16, hpBonus: 310, wardBonus: 145, resBonus: 14 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t6_nemean_lion', 'nemean_pelt_gladiator'],
    bossDropOnly: { bossId: 'greek_boss_t6_nemean_lion', bossName: 'Nemean Lion', dropRatePct: 35 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Impervious Hide',
      description: '-20% Incoming damage, +35% Ward Shield, and survive fatal damage once per fight.',
    },
    mythicMod: { incomingDmgReducePct: 20, wardShieldPct: 35, cheatDeathWardPct: 45 },
  },
  {
    templateId: 'greece_t7_knossos_brass_labrys',
    name: 'Asterion Labrys',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Double-headed Minoan battleaxe humming with subterranean earth-tremors.',
    baseStats: { atk: 74, mag: 32, def: 24, spd: 24, crit: 24, hpBonus: 250, wardBonus: 100 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t7_asterion', 'labyrinth_minotaur_brute'],
    bossDropOnly: { bossId: 'greek_boss_t7_asterion', bossName: 'Minotaur Asterion', dropRatePct: 35 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Labyrinth Earth-Splitter',
      description: '+28% Earth damage, 35% Echo Strike (55% dmg), and 40% Stun proc.',
    },
    mythicMod: { elementBonus: 'earth', bonusPct: 28, echoStrikeChance: 0.35, echoStrikeMultPct: 55, statusOnHit: { id: 'stunned', chance: 0.4 } },
  },
  {
    templateId: 'greece_t8_circe_moly_scepter',
    name: 'Aeaean Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer', 'warden'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Helios-forged sorceress wand crowned with immortal moly blossom.',
    baseStats: { atk: 24, mag: 82, def: 28, spd: 30, crit: 24, hpBonus: 260, wardBonus: 170, resBonus: 16 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t8_circe', 'aeaea_lotus_sorceress'],
    bossDropOnly: { bossId: 'greek_boss_t8_circe', bossName: 'Sorceress Circe', dropRatePct: 35 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solar Loom Transmutation',
      description: '+30% Curse & Astral damage, +14 Resource per attack, and 28% Free Cast chance.',
    },
    mythicMod: { elementBonus: 'curse', bonusPct: 30, resourceOnAttack: 14, freeSkillChance: 0.28 },
  },
  {
    templateId: 'greece_t9_styx_ferryman_sandals',
    name: 'Hermes Greaves',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'monk', 'sword_dancer', 'shadowmancer'],
    icon: 'item_orn_feet',
    lore: 'Quicksilver-feathered greaves able to skim across the dark currents of River Styx.',
    baseStats: { atk: 30, mag: 30, def: 48, spd: 42, crit: 22, hpBonus: 220, wardBonus: 140, resBonus: 14 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t9_krios', 'styx_ferryman_wraith'],
    bossDropOnly: { bossId: 'greek_boss_t9_krios', bossName: 'Titan Krios', dropRatePct: 35 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Talaria Slipstream',
      description: '+26% Wind & Storm damage, +18% Crit Chance, and 35% Echo Strike.',
    },
    mythicMod: { elementBonus: 'wind', bonusPct: 26, critBonus: 18, echoStrikeChance: 0.35, echoStrikeMultPct: 50 },
  },
  {
    templateId: 'greece_t10_olympus_keraunos_staff',
    name: 'Keraunos Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['monk', 'mage', 'warrior', 'warden'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Apex Cyclops-forged thunderbolt stave claimed atop Mount Olympus after felling Typhon.',
    baseStats: { atk: 98, mag: 98, def: 38, spd: 40, crit: 32, hpBonus: 420, wardBonus: 195, resBonus: 18 },
    biome: 'ancient_greece',
    sourceEnemyIds: ['greek_boss_t10_typhon', 'olympian_storm_cyclops'],
    bossDropOnly: { bossId: 'greek_boss_t10_typhon', bossName: 'Typhon', dropRatePct: 35 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Olympian Thunderbolt',
      description: '+35% Storm & Fire damage, +35% Boss Damage, and 45% Storm Shockwave proc.',
    },
    mythicMod: { elementBonus: 'storm', bonusPct: 35, bossDmgBonusPct: 35, elementalProc: { element: 'storm', chance: 0.45, powerPct: 45 } },
  },
];

export const HADES_COLOSSEUM_RIFT_GEAR_POOL: LootItemTemplate[] = [
  {
    templateId: 'hades_bident_mythic',
    name: 'Bident of Tartarus',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['warrior', 'warden', 'blood_mage', 'monk'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Two-pronged Stygian obsidian fork wrested from Hades beneath the Gates of Tartarus.',
    baseStats: { atk: 108, mag: 108, def: 32, spd: 34, crit: 30, hpBonus: 360, wardBonus: 180, resBonus: 15 },
    biome: 'southern_europe',
    sourceEnemyIds: ['hades_underworld_boss', 'echo_of_hades_boss'],
    bossDropOnly: { bossId: 'hades_underworld_boss', bossName: 'Hades, Lord of the Underworld', dropRatePct: 100 },
    mythicAbility: {
      type: 'skill_altering',
      title: 'Stygian Astral-Inferno',
      description: '+35% Curse & Fire DMG, +12% Lifesteal, and +30% Boss Damage.',
    },
    mythicMod: { elementBonus: 'curse', bonusPct: 35, lifestealPct: 12, bossDmgBonusPct: 30 },
  },
  {
    templateId: 'hades_helm_of_darkness_mythic',
    name: 'Helm of Unseen Shadows',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['mage', 'rogue', 'shadowmancer', 'sword_dancer'],
    icon: 'item_orn_helmet',
    lore: 'Forged by the Cyclopes to grant Hades invisibility; blurs your silhouette in combat.',
    baseStats: { atk: 34, mag: 34, def: 64, spd: 46, crit: 24, hpBonus: 420, wardBonus: 260, resBonus: 18 },
    biome: 'southern_europe',
    sourceEnemyIds: ['hades_underworld_boss'],
    bossDropOnly: { bossId: 'hades_underworld_boss', bossName: 'Hades, Lord of the Underworld', dropRatePct: 100 },
    mythicAbility: {
      type: 'stat_surge',
      title: 'Veil of the Invisible King',
      description: '+40% Echo Strike chance, +16% Crit Chance, and 18% incoming damage reduction.',
    },
    mythicMod: { echoStrikeChance: 0.4, echoStrikeMultPct: 55, critBonus: 16, incomingDmgReducePct: 18 },
  },
  {
    templateId: 'colosseum_flavian_aegis',
    name: 'Flavian Arena Aegis',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 4,
    icon: 'item_rome_eagle_scutum',
    lore: 'Gilded travertine-rimmed tower shield awarded to undefeated champions of the Roman Colosseum.',
    baseStats: { atk: 24, mag: 12, def: 52, spd: 12, crit: 12, hpBonus: 220, wardBonus: 160, resBonus: 10 },
    biome: 'southern_europe',
  },
  {
    templateId: 'colosseum_athenian_spear',
    name: 'Panathenaic Champion Spear',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 6,
    icon: 'item_adv_vajra_spear',
    lore: 'Olive-engraved bronze dory presented at the Panathenaic Stadium for flawless 4-round dominance.',
    baseStats: { atk: 68, mag: 52, def: 22, spd: 28, crit: 22, hpBonus: 180, wardBonus: 95 },
    biome: 'southern_europe',
  },
  {
    templateId: 'colosseum_imperial_spatha',
    name: 'Hippodrome Imperial Spatha',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 8,
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Damascus-watered cavalry broadsword forged for the Sovereign of the Constantinople Hippodrome.',
    baseStats: { atk: 86, mag: 78, def: 28, spd: 32, crit: 26, hpBonus: 240, wardBonus: 125 },
    biome: 'eastern_europe',
  },
  {
    templateId: 'rift_forged_twin_scythe',
    name: 'Rift-Forged Stygian Scythe',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 10,
    allowedClasses: ['blood_mage', 'shadowmancer', 'sword_dancer', 'rogue'],
    icon: 'item_leg_stygian_scythe',
    lore: 'Crescent glaive condensed from violet Rift plasma; triples Soul Harvest resonance.',
    baseStats: { atk: 102, mag: 104, def: 30, spd: 42, crit: 32, hpBonus: 340, wardBonus: 210, resBonus: 16 },
    biome: 'europe',
    sourceEnemyIds: ['charon_ferryman_boss', 'cerberus_hound_boss', 'fury_megaera_boss', 'echo_of_hades_boss'],
    mythicAbility: {
      type: 'skill_altering',
      title: 'Stygian Soul-Siphon',
      description: '+32% Astral & Curse DMG, +15% Lifesteal, and +30% Boss Damage.',
    },
    mythicMod: { elementBonus: 'astral', bonusPct: 32, lifestealPct: 15, bossDmgBonusPct: 30 },
  },
  {
    templateId: 'rift_forged_stygian_aegis',
    name: 'Rift-Forged Obsidian Lorica',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 10,
    icon: 'item_orn_warlord_mantle',
    lore: 'Segmented obsidian cuirass tempered inside closed European Stygian Soul-Rifts.',
    baseStats: { atk: 28, mag: 34, def: 74, spd: 20, crit: 16, hpBonus: 440, wardBonus: 240, resBonus: 16 },
    biome: 'europe',
    sourceEnemyIds: ['charon_ferryman_boss', 'cerberus_hound_boss', 'fury_megaera_boss', 'echo_of_hades_boss'],
  },
];

// =============================================================================
// COMPLETE MYTHIC (160) & ULTRA-MYTHIC (16) EQUIPMENT ROSTER — 176 TOTAL
// =============================================================================
export const RAID_MYTHIC_POOL: LootItemTemplate[] = COMPLETE_MYTHIC_ROSTER_176;

const BUILT_LOOT_CATALOG = buildRevisedLootCatalog(LEGACY_EQUIPMENT_LOOT_POOL);

export const EQUIPMENT_LOOT_POOL: LootItemTemplate[] = [
  ...BUILT_LOOT_CATALOG.equipmentPool,
  ...TIER_6_TO_10_LOOT_POOL,
  ...TIER_5_TO_10_RAID_GEAR_POOL,
  ...RAID_MYTHIC_POOL,
  ...STONEHENGE_DUNGEON_LOOT_POOL,
  ...WORLD_EVENT_EXCHANGE_GEAR_POOL,
  ...YULE_GOLIATH_LOOT_POOL,
  ...MYTHIC_COLLECTIBLES_POOL,
  ...GREECE_AND_ROME_LOOT_POOL,
  ...HADES_COLOSSEUM_RIFT_GEAR_POOL,
  ...IMMORTAL_LOOT_TEMPLATES,
  ...ENCOUNTER_MYTHIC_TEMPLATES,
  ...ENEMY_LORE_LOOT_TEMPLATES,
  ...MYTHIC_UNIQUE_LOOT_TEMPLATES,
];
export const MOB_LOOT_TABLES: Record<string, string[]> = { ...BUILT_LOOT_CATALOG.mobLootTables };
for (const item of [
  ...GREECE_AND_ROME_LOOT_POOL,
  ...YULE_GOLIATH_LOOT_POOL,
  ...IMMORTAL_LOOT_TEMPLATES,
  ...ENCOUNTER_MYTHIC_TEMPLATES,
  ...ENEMY_LORE_LOOT_TEMPLATES,
]) {
  for (const enemyId of item.sourceEnemyIds ?? []) {
    if (!MOB_LOOT_TABLES[enemyId]) MOB_LOOT_TABLES[enemyId] = [];
    if (!MOB_LOOT_TABLES[enemyId].includes(item.templateId)) {
      MOB_LOOT_TABLES[enemyId].push(item.templateId);
    }
  }
}
export const CLASS_LOOT_COUNTS: Record<ArchetypeId, number> = BUILT_LOOT_CATALOG.classCounts;

export const LOOT_TEMPLATE_MAP: Record<string, LootItemTemplate> = Object.fromEntries(
  EQUIPMENT_LOOT_POOL.map((t) => [t.templateId, t])
);

const RARITY_BASE_SCALE: Record<LootRarity, number> = {
  Basic: 1.0,
  Standard: 1.35,
  Advanced: 1.75,
  Legendary: 2.2,
  Ornate: 2.65,
  Mythic: 3.1,
};

export function getLootTemplate(templateId: string): LootItemTemplate | undefined {
  const resolvedId = LEGACY_MYTHIC_TEMPLATE_ALIASES[templateId] ?? templateId;
  return LOOT_TEMPLATE_MAP[resolvedId];
}

/**
 * Resolves a LootItemInstance into a full LootItemTemplate with its rolled per-instance rarity
 * and fairly normalized base stats so any mob item can drop at any rarity cleanly.
 */
export function resolveLootInstanceTemplate(
  instance: Pick<LootItemInstance, 'templateId' | 'rarity'>
): LootItemTemplate | undefined {
  const resolvedId = LEGACY_MYTHIC_TEMPLATE_ALIASES[instance.templateId] ?? instance.templateId;
  const baseTpl = LOOT_TEMPLATE_MAP[resolvedId];
  if (!baseTpl) return undefined;
  const targetRarity = instance.rarity;
  if (!targetRarity || targetRarity === baseTpl.rarity) {
    return baseTpl;
  }

  const ratio = RARITY_BASE_SCALE[targetRarity] / RARITY_BASE_SCALE[baseTpl.rarity];
  const scaleField = (val: number | undefined): number => {
    if (!val || val <= 0) return 0;
    return Math.max(1, Math.round(val * ratio));
  };
  const scaleOptField = (val: number | undefined): number | undefined => {
    if (!val || val <= 0) return undefined;
    return Math.max(1, Math.round(val * ratio));
  };

  return {
    ...baseTpl,
    rarity: targetRarity,
    baseStats: {
      atk: scaleField(baseTpl.baseStats.atk),
      mag: scaleField(baseTpl.baseStats.mag),
      def: scaleField(baseTpl.baseStats.def),
      spd: scaleField(baseTpl.baseStats.spd),
      crit: scaleField(baseTpl.baseStats.crit),
      hpBonus: scaleOptField(baseTpl.baseStats.hpBonus),
      wardBonus: scaleOptField(baseTpl.baseStats.wardBonus),
      resBonus: scaleOptField(baseTpl.baseStats.resBonus),
      resourceBonus: scaleOptField(baseTpl.baseStats.resourceBonus),
      viewDistanceBonusPct: baseTpl.baseStats.viewDistanceBonusPct,
    },
  };
}

export function getMobLootTemplates(enemyId: string): LootItemTemplate[] {
  const ids = MOB_LOOT_TABLES[enemyId] ?? [];
  return ids
    .map((id) => LOOT_TEMPLATE_MAP[id])
    .filter((t): t is LootItemTemplate => Boolean(t));
}

export function getMobBossMythics(enemyId: string): LootItemTemplate[] {
  return EQUIPMENT_LOOT_POOL.filter(
    (t) => t.rarity === 'Mythic' && t.bossDropOnly?.bossId === enemyId
  );
}

function normalizeEquipArchetype(archetype: string | undefined): ArchetypeId {
  if (archetype === 'omnimancer') return 'mage';
  if (archetype === 'revenant') return 'blood_mage';
  return (archetype as ArchetypeId) ?? 'warrior';
}

export function isOrbOrFocusOffHand(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> & { templateId?: string })
    | undefined
): boolean {
  if (!template || template.slot !== 'Off-Hand') return false;
  const lower = template.name.toLowerCase();
  return /\b(orb|focus|sphere|astrolabe|grimoire|codex|tome|censer|chalice)\b/.test(lower);
}

export function isItemUsableByClass(
  _template: Pick<LootItemTemplate, 'slot' | 'rarity' | 'allowedClasses'> &
    Partial<Pick<LootItemTemplate, 'weaponType' | 'name'>>,
  _archetype: ArchetypeId,
  _ascensionId?: ClassAscensionId | null
): boolean {
  return true;
}

export function hasNativeClassAffinity(
  template: Pick<LootItemTemplate, 'allowedClasses'> &
    Partial<Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'>>,
  archetype: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): boolean {
  if (
    archetype === 'sword_dancer' &&
    ascensionId === 'sword_dancer_astral' &&
    ((template.slot === 'Weapon' &&
      (isWandWeapon({
        slot: template.slot,
        weaponType: template.weaponType,
        name: template.name ?? '',
      }) ||
        isStaffWeapon({
          slot: template.slot,
          weaponType: template.weaponType,
          name: template.name ?? '',
        }))) ||
      (template.slot === 'Off-Hand' &&
        isOrbOrFocusOffHand({
          slot: template.slot,
          weaponType: template.weaponType,
          name: template.name ?? '',
        })))
  ) {
    return true;
  }
  if (!template.allowedClasses || template.allowedClasses.length === 0) return true;
  return (
    template.allowedClasses.includes(archetype) ||
    (archetype === 'sword_dancer' &&
      ascensionId === 'sword_dancer_astral' &&
      template.allowedClasses.includes('mage'))
  );
}

export function getEffectiveAllowedClasses(
  template: Pick<LootItemTemplate, 'slot' | 'rarity' | 'allowedClasses'>
): ArchetypeId[] | undefined {
  if (template.rarity !== 'Mythic' && (template.slot === 'Weapon' || template.slot === 'Off-Hand')) {
    return undefined;
  }
  return template.allowedClasses;
}

export function formatClassRestriction(
  _allowedOrTemplate?:
    | ArchetypeId[]
    | Pick<LootItemTemplate, 'slot' | 'rarity' | 'allowedClasses'>
): string {
  return 'All Classes';
}

export function resolveItemRollPct(
  template: LootItemTemplate,
  instance?: Pick<LootItemInstance, 'instanceId' | 'rarity' | 'rarityRollPct'>,
  explicitRollMap?: Record<string, number>
): number {
  const rarity = instance?.rarity ?? template.rarity;
  const id = instance?.instanceId ?? template.templateId;
  if (typeof instance?.rarityRollPct === 'number') {
    return getDeterministicRarityRollPct(id, rarity, { [id]: instance.rarityRollPct });
  }
  return getDeterministicRarityRollPct(id, rarity, explicitRollMap);
}

export type ArmourPieceSize = 'big' | 'small';
export type ArmourPieceKind = 'chest' | 'legs' | 'shield' | 'helmet' | 'feet';

export interface ArmourPieceWeightProfile {
  kind: ArmourPieceKind;
  size: ArmourPieceSize;
  /** Human-readable size badge shown in item tooltips & cards */
  sizeLabel: 'Big Piece' | 'Small Piece';
  slotLabel: 'Chest' | 'Legs' | 'Shield' | 'Helmet' | 'Feet';
  /** Multiplier applied to primary Defense (DEF) */
  defMult: number;
  /** Multiplier applied to Max HP secondary stat */
  hpMult: number;
  /** Multiplier applied to Ward secondary stat */
  wardMult: number;
  /** Multiplier applied to Resistance (RES) secondary stat */
  resMult: number;
  /** Multiplier applied to Speed / Crit utility stats */
  utilityMult: number;
  /** Multiplier applied to ATK / MAG so armour only grants small offensive increments */
  offenseMult: number;
  /** Hard cap for ATK or MAG as a fraction of the piece's balanced DEF */
  offenseCapVsDef: number;
  /** Fallback Max HP per point of balanced DEF when an armour template lacks explicit hpBonus */
  implicitHpPerDef: number;
  /** Fallback Ward per point of balanced DEF when an armour template lacks explicit wardBonus */
  implicitWardPerDef: number;
  /** Implicit Resistance tier scaling factor for Tier 3+ armour pieces */
  implicitResTierMult: number;
}

/**
 * Canonical Big Piece vs. Small Piece stat-weight ratios for all armour slots.
 * - Big Pieces: Chest (Armor), Shield (shield Off-Hand), Legs
 * - Small Pieces: Helmet, Feet
 * Non-armour slots (Weapon, non-shield Off-Hand such as Quivers/Tomes/Orbs, Amulet) are unaffected.
 */
export const ARMOUR_PIECE_WEIGHTS: Record<ArmourPieceKind, ArmourPieceWeightProfile> = {
  chest: {
    kind: 'chest',
    size: 'big',
    sizeLabel: 'Big Piece',
    slotLabel: 'Chest',
    defMult: 1.32,
    hpMult: 1.28,
    wardMult: 1.24,
    resMult: 1.22,
    utilityMult: 1.0,
    offenseMult: 0.36,
    offenseCapVsDef: 0.28,
    implicitHpPerDef: 2.6,
    implicitWardPerDef: 0.48,
    implicitResTierMult: 1.05,
  },
  shield: {
    kind: 'shield',
    size: 'big',
    sizeLabel: 'Big Piece',
    slotLabel: 'Shield',
    defMult: 1.36,
    hpMult: 1.2,
    wardMult: 1.35,
    resMult: 1.26,
    utilityMult: 0.96,
    offenseMult: 0.32,
    offenseCapVsDef: 0.24,
    implicitHpPerDef: 2.2,
    implicitWardPerDef: 0.85,
    implicitResTierMult: 1.1,
  },
  legs: {
    kind: 'legs',
    size: 'big',
    sizeLabel: 'Big Piece',
    slotLabel: 'Legs',
    defMult: 1.24,
    hpMult: 1.2,
    wardMult: 1.14,
    resMult: 1.14,
    utilityMult: 1.02,
    offenseMult: 0.34,
    offenseCapVsDef: 0.26,
    implicitHpPerDef: 2.3,
    implicitWardPerDef: 0.4,
    implicitResTierMult: 0.92,
  },
  helmet: {
    kind: 'helmet',
    size: 'small',
    sizeLabel: 'Small Piece',
    slotLabel: 'Helmet',
    defMult: 0.86,
    hpMult: 0.8,
    wardMult: 0.82,
    resMult: 0.88,
    utilityMult: 1.05,
    offenseMult: 0.24,
    offenseCapVsDef: 0.22,
    implicitHpPerDef: 1.5,
    implicitWardPerDef: 0.32,
    implicitResTierMult: 0.75,
  },
  feet: {
    kind: 'feet',
    size: 'small',
    sizeLabel: 'Small Piece',
    slotLabel: 'Feet',
    defMult: 0.8,
    hpMult: 0.74,
    wardMult: 0.76,
    resMult: 0.8,
    utilityMult: 1.12,
    offenseMult: 0.22,
    offenseCapVsDef: 0.2,
    implicitHpPerDef: 1.3,
    implicitWardPerDef: 0.26,
    implicitResTierMult: 0.65,
  },
};

export function getArmourPieceProfile(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name' | 'icon'> & { templateId?: string })
    | undefined
): ArmourPieceWeightProfile | null {
  if (!template) return null;
  if (template.slot === 'Armor') return ARMOUR_PIECE_WEIGHTS.chest;
  if (template.slot === 'Legs') return ARMOUR_PIECE_WEIGHTS.legs;
  if (template.slot === 'Helmet') return ARMOUR_PIECE_WEIGHTS.helmet;
  if (template.slot === 'Feet') return ARMOUR_PIECE_WEIGHTS.feet;
  if (template.slot === 'Off-Hand' && isShieldEquipment(template)) {
    return ARMOUR_PIECE_WEIGHTS.shield;
  }
  return null;
}

export const MYTHIC_HYBRID_DAMAGE_CAP_PCT = 80;
export const MYTHIC_HYBRID_DAMAGE_CAP_MULT = 0.8;
export const BASE_CRIT_MULTIPLIER_PCT = 150;
export const MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT = 10;

export interface BaseClassLevelCritMultBreakdown {
  classBasePct: number;
  levelBonusPct: number;
  uncappedPct: number;
  cappedPct: number;
  isCapped: boolean;
}

/**
 * Computes the Critical Damage Multiplier bonus contributed strictly by Base Class + Character Level.
 * Hard-capped at +10% (0.10) regardless of how high character level climbs; bonuses beyond +10%
 * must come from Gear/Affixes, Astral Web, Stronghold, Realm Shrines, Pets, or Specialisations/Ascensions.
 */
export function computeBaseClassLevelCritMultBonusPct(
  archetype: ArchetypeId,
  level: number
): BaseClassLevelCritMultBreakdown {
  const classBasePct =
    archetype === 'rogue'
      ? 4
      : archetype === 'sword_dancer' || archetype === 'monk'
        ? 3
        : 2;
  const levelBonusPct = Math.floor(Math.max(0, level - 1) / 5);
  const uncappedPct = classBasePct + levelBonusPct;
  const cappedPct = Math.min(MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT, uncappedPct);
  return {
    classBasePct,
    levelBonusPct,
    uncappedPct,
    cappedPct,
    isCapped: uncappedPct > MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT,
  };
}

export interface ItemWeaponStatPolicy {
  kind: 'magic_only' | 'attack_only' | 'mythic_hybrid_capped' | 'standard_general';
  subtypeLabel: string;
  ruleSummary: string;
  isHybridCapped: boolean;
  hybridCapPct?: number;
  rawAtkBeforeCap?: number;
  rawMagBeforeCap?: number;
  cappedAtk?: number;
  cappedMag?: number;
}

export function getWeaponSubtypeLabel(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
    templateId?: string;
  }
): string {
  if (template.slot === 'Off-Hand') {
    const offCat = getOffHandRuleCategory(template);
    if (offCat === 'tower_shield') return 'Tower Shield';
    if (offCat === 'buckler') return 'Buckler';
    if (offCat === 'book') return 'Book / Tome';
    if (offCat === 'quiver') return 'Quiver';
    if (offCat === 'orb') return 'Orb / Focus';
    return template.slot;
  }
  if (template.slot !== 'Weapon') return template.slot;
  if (isWandWeapon(template)) return '1H Wand';
  if (isQuarterstaffWeapon(template)) return '2H Quarterstaff';
  if (isCrossbowWeapon(template)) return '2H Crossbow';
  if (isBowWeapon(template)) return '1H Bow';
  const handPrefix = getWeaponHandedness(template) === 'two_handed' ? '2H' : '1H';
  if (isStaffWeapon(template)) return `${handPrefix} Staff`;
  if (isDaggerWeapon(template)) return `${handPrefix} Dagger`;
  const mainCat = getMainHandWeaponCategory(template);
  if (mainCat === 'scimitar') return '1H Scimitar';
  if (mainCat === 'axe_1h') return '1H Axe';
  if (mainCat === 'axe_2h') return '2H Axe / Maul';
  if (isSwordWeapon(template)) return `${handPrefix} Sword`;
  return `${handPrefix} Weapon`;
}

export function getItemWeaponStatPolicy(
  template: LootItemTemplate | undefined
): ItemWeaponStatPolicy | null {
  if (!template) return null;
  const subtypeLabel = getWeaponSubtypeLabel(template);
  const isMythicTier = template.rarity === 'Mythic' || isUltraMythicItem(template);
  const noWardNote = isMainOneHandedWeapon(template)
    ? ' Main 1H weapons do not grant Ward (use Off-Hand or Armour for Ward).'
    : '';

  if (isMythicTier) {
    const raw = template.baseStats;
    if (raw.atk > 0 && raw.mag > 0) {
      const cappedAtk = Math.max(1, Math.round(raw.atk * MYTHIC_HYBRID_DAMAGE_CAP_MULT));
      const cappedMag = Math.max(1, Math.round(raw.mag * MYTHIC_HYBRID_DAMAGE_CAP_MULT));
      return {
        kind: 'mythic_hybrid_capped',
        subtypeLabel: template.slot === 'Weapon' ? `${subtypeLabel} · Hybrid` : `${template.slot} · Hybrid`,
        ruleSummary: `Hybrid Damage Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Combined Attack & Magic scaling is capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per offensive stat to prevent 100% dual-stat double-dipping.${noWardNote}`,
        isHybridCapped: true,
        hybridCapPct: MYTHIC_HYBRID_DAMAGE_CAP_PCT,
        rawAtkBeforeCap: raw.atk,
        rawMagBeforeCap: raw.mag,
        cappedAtk,
        cappedMag,
      };
    }
    return template.slot === 'Weapon'
      ? {
          kind: 'standard_general',
          subtypeLabel,
          ruleSummary: `${isUltraMythicItem(template) ? 'Ultra-Mythic' : 'Mythic'} single-stat weapon (full 100% scaling).${noWardNote}`,
          isHybridCapped: false,
        }
      : null;
  }

  if (template.slot !== 'Weapon') return null;

  if (isWandWeapon(template) || isStaffWeapon(template)) {
    return {
      kind: 'magic_only',
      subtypeLabel,
      ruleSummary: `Magic Only · Standard Staffs & 1H Wands grant Magic stats only (no Attack).${noWardNote}`,
      isHybridCapped: false,
    };
  }

  if (
    isBowWeapon(template) ||
    isCrossbowWeapon(template) ||
    isSwordWeapon(template) ||
    isDaggerWeapon(template)
  ) {
    return {
      kind: 'attack_only',
      subtypeLabel,
      ruleSummary: `Attack Only · Standard Bows, Swords & Daggers grant Attack stats only (no Magic).${noWardNote}`,
      isHybridCapped: false,
    };
  }

  return {
    kind: 'standard_general',
    subtypeLabel,
    ruleSummary: `${subtypeLabel} · Standard Weapon.${noWardNote}`,
    isHybridCapped: false,
  };
}

/**
 * Normalizes raw template baseStats for:
 * 1) Armour Big/Small piece balance (DEF/HP/Ward/RES lead while ATK/MAG stay modest)
 * 2) Strict Standard Weapon Stat Isolation (Staffs & 1H Wands = Magic only; Bows, Swords & Daggers = Attack only)
 * 3) Mythic & Ultra-Mythic Hybrid Cap (items combining Attack + Magic cap both offensive stats at 80% max)
 * 4) Main 1-Handed Weapon Ward Exclusion (main 1H weapons never grant Ward)
 */
export function getBalancedBaseLootStats(template: LootItemTemplate): LootStatTemplate {
  const profile = getArmourPieceProfile(template);
  const raw = template.baseStats;
  const isMythicTier = template.rarity === 'Mythic' || isUltraMythicItem(template);
  const isMain1HWeapon = isMainOneHandedWeapon(template);

  let normalized: LootStatTemplate;

  if (!profile) {
    normalized = { ...raw };
  } else {
    // Convert legacy offense-heavy armour templates (e.g. caster robes / artifact crowns) into primary DEF
    const convertedDefBase = Math.max(
      raw.def,
      Math.round((raw.atk + raw.mag) * 0.42)
    );
    const balancedDef = Math.max(1, Math.round(convertedDefBase * profile.defMult));
    const offenseCap = Math.max(1, Math.round(balancedDef * profile.offenseCapVsDef));

    const balancedAtk =
      raw.atk > 0
        ? Math.max(1, Math.min(offenseCap, Math.round(raw.atk * profile.offenseMult)))
        : 0;
    const balancedMag =
      raw.mag > 0
        ? Math.max(1, Math.min(offenseCap, Math.round(raw.mag * profile.offenseMult)))
        : 0;

    const balancedSpd =
      raw.spd > 0 ? Math.max(1, Math.round(raw.spd * profile.utilityMult)) : 0;
    const balancedCrit =
      raw.crit > 0 ? Math.max(1, Math.round(raw.crit * profile.utilityMult)) : 0;

    const rawHp = raw.hpBonus ?? 0;
    const implicitHpFloor = Math.round(balancedDef * profile.implicitHpPerDef);
    const balancedHp =
      rawHp > 0
        ? Math.max(Math.round(rawHp * profile.hpMult), Math.round(implicitHpFloor * 0.7))
        : implicitHpFloor;

    const rawWard = raw.wardBonus ?? 0;
    const implicitWardFloor = Math.round(balancedDef * profile.implicitWardPerDef);
    const balancedWard =
      rawWard > 0
        ? Math.max(Math.round(rawWard * profile.wardMult), Math.round(implicitWardFloor * 0.75))
        : implicitWardFloor;

    const tier = template.minTier ?? 1;
    const rawRes = raw.resBonus ?? 0;
    const implicitRes =
      tier >= 3
        ? Math.min(16, Math.max(1, Math.round((tier - 1) * 0.9 * profile.implicitResTierMult)))
        : 0;
    const balancedRes =
      rawRes > 0
        ? Math.min(20, Math.max(1, Math.round(rawRes * profile.resMult)))
        : implicitRes;

    normalized = {
      ...raw,
      atk: balancedAtk,
      mag: balancedMag,
      def: balancedDef,
      spd: balancedSpd,
      crit: balancedCrit,
      hpBonus: balancedHp,
      wardBonus: balancedWard,
      resBonus: balancedRes,
    };
  }

  // Main 1-handed weapons never grant Ward (pair with an Off-Hand Shield/Focus or Armour for Ward)
  if (isMain1HWeapon && (normalized.wardBonus ?? 0) !== 0) {
    normalized = {
      ...normalized,
      wardBonus: 0,
    };
  }

  // Enforce strict Mythic & Ultra-Mythic 80% Combined / Hybrid Damage Cap per item
  if (isMythicTier) {
    if (normalized.atk > 0 && normalized.mag > 0) {
      normalized = {
        ...normalized,
        atk: Math.max(1, Math.round(normalized.atk * MYTHIC_HYBRID_DAMAGE_CAP_MULT)),
        mag: Math.max(1, Math.round(normalized.mag * MYTHIC_HYBRID_DAMAGE_CAP_MULT)),
      };
    }
    return isMain1HWeapon ? { ...normalized, wardBonus: 0 } : normalized;
  }

  // Enforce strict Standard (non-Mythic) Weapon Stat Isolation
  if (template.slot === 'Weapon') {
    if (isWandWeapon(template) || isStaffWeapon(template)) {
      return {
        ...normalized,
        atk: 0,
        mag:
          normalized.atk > 0
            ? Math.max(1, normalized.mag + Math.round(normalized.atk * 0.35))
            : normalized.mag,
        ...(isMain1HWeapon ? { wardBonus: 0 } : {}),
      };
    }
    if (
      isBowWeapon(template) ||
      isCrossbowWeapon(template) ||
      isSwordWeapon(template) ||
      isDaggerWeapon(template)
    ) {
      return {
        ...normalized,
        atk:
          normalized.mag > 0
            ? Math.max(1, normalized.atk + Math.round(normalized.mag * 0.35))
            : normalized.atk,
        mag: 0,
        ...(isMain1HWeapon ? { wardBonus: 0 } : {}),
      };
    }
  }

  return isMain1HWeapon ? { ...normalized, wardBonus: 0 } : normalized;
}

/**
 * Equipment drop rarities are permanent (no rarity upgrades).
 * Standard rarities scale via rarity roll, item tier (T1–T10), and hero progression;
 * Mythic and Ultra-Mythic items scale cleanly above Ornate (Red max 295%).
 */
function computeRawScaledAtRollPct(
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number,
  rollPct: number
): Required<LootStatTemplate> {
  const rarityMult = rollPct / 100;
  const itemTier = Math.max(1, Math.min(10, template.minTier ?? 1));
  const itemTierScale = 1 + (itemTier - 1) * 0.1;
  const progressionScale = 1.15 + (heroTier - 1) * 0.2 + Math.max(0, heroLevel - 1) * 0.02;
  const totalMult = rarityMult * progressionScale * itemTierScale;
  const base = getBalancedBaseLootStats(template);
  const armourProfile = getArmourPieceProfile(template);

  const implicitWardBase = isMainOneHandedWeapon(template)
    ? 0
    : (base.wardBonus ??
      (template.slot === 'Off-Hand'
        ? Math.round(base.def * 0.85)
        : template.slot === 'Armor' || template.slot === 'Amulet'
        ? Math.round((base.def + base.mag) * 0.35)
        : 0));
  const implicitResBase =
    base.resBonus ??
    ((template.minTier ?? 1) >= 5 &&
    (template.slot === 'Armor' ||
      template.slot === 'Off-Hand' ||
      template.slot === 'Helmet' ||
      template.slot === 'Amulet')
      ? Math.min(14, Math.round((template.minTier ?? 5) * 1.0))
      : 0);
  const slotResourceWeight =
    template.slot === 'Amulet'
      ? 1.15
      : template.slot === 'Off-Hand'
        ? armourProfile
          ? 0.95
          : 1.05
        : template.slot === 'Weapon'
          ? 0.95
          : template.slot === 'Armor'
            ? 0.95
            : template.slot === 'Legs'
              ? 0.85
              : template.slot === 'Helmet'
                ? 0.68
                : 0.6;
  const implicitResourceBase =
    base.resourceBonus ??
    (isQuiverOffHand(template)
      ? Math.round(
          8 +
            base.atk * 0.65 +
            base.spd * 0.65 +
            base.crit * 0.35 +
            (base.mag ?? 0) * 0.4
        )
      : Math.max(
          2,
          Math.round(
            (base.mag * 0.68 +
              base.atk * 0.28 +
              base.def * 0.36 +
              base.spd * 0.32 +
              (base.hpBonus ?? 0) * 0.08) *
              slotResourceWeight
          )
        ));

  return {
    atk: Math.round(base.atk * totalMult),
    mag: Math.round(base.mag * totalMult),
    def: Math.round(base.def * totalMult),
    spd: Math.round(base.spd * (0.9 + progressionScale * 0.3) * (0.72 + rarityMult * 0.34) * (1 + (itemTier - 1) * 0.04)),
    crit: Math.round(base.crit * (0.75 + rarityMult * 0.42) * (1 + (itemTier - 1) * 0.03)),
    hpBonus: Math.round((base.hpBonus ?? 0) * totalMult),
    wardBonus: Math.round(implicitWardBase * (0.85 + progressionScale * 0.28) * (0.68 + rarityMult * 0.36) * (1 + (itemTier - 1) * 0.08)),
    resBonus: Math.min(32, Math.round(implicitResBase * (0.7 + rarityMult * 0.35))),
    resourceBonus: Math.round(implicitResourceBase * (0.78 + progressionScale * 0.32) * (0.68 + rarityMult * 0.38) * (1 + (itemTier - 1) * 0.06)),
    viewDistanceBonusPct: base.viewDistanceBonusPct ?? 0,
  };
}

export function scaleLootStats(
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number,
  rollOptions?: {
    instanceId?: string;
    explicitRollPct?: number;
  }
): Required<LootStatTemplate> {
  if (template.rarity === 'Mythic') {
    const redStats = computeRawScaledAtRollPct(template, heroTier, heroLevel, 295);
    const isUltra = isUltraMythicItem(template);
    const coreMult = isUltra ? 3.4 : 1.75;
    const spdMult = isUltra ? 2.4 : 1.45;
    const critMult = isUltra ? 1.85 : 1.3;
    const resMult = isUltra ? 2.0 : 1.35;
    return {
      atk: Math.round(redStats.atk * coreMult),
      mag: Math.round(redStats.mag * coreMult),
      def: Math.round(redStats.def * coreMult),
      spd: Math.round(redStats.spd * spdMult),
      crit: Math.round(redStats.crit * critMult),
      hpBonus: Math.round(redStats.hpBonus * coreMult),
      wardBonus: Math.round(redStats.wardBonus * coreMult),
      resBonus: Math.min(isUltra ? 55 : 36, Math.round(redStats.resBonus * resMult)),
      resourceBonus: Math.round(redStats.resourceBonus * coreMult),
      viewDistanceBonusPct: redStats.viewDistanceBonusPct,
    };
  }
  const rollPct = getDeterministicRarityRollPct(
    rollOptions?.instanceId ?? template.templateId,
    template.rarity,
    typeof rollOptions?.explicitRollPct === 'number'
      ? { [rollOptions?.instanceId ?? template.templateId]: rollOptions.explicitRollPct }
      : undefined
  );
  return computeRawScaledAtRollPct(template, heroTier, heroLevel, rollPct);
}

export function scaleLootInstanceStats(
  instance: Pick<LootItemInstance, 'instanceId' | 'rarity' | 'rarityRollPct'>,
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number,
  explicitRollMap?: Record<string, number>
): Required<LootStatTemplate> & { rollPct: number } {
  const rollPct = resolveItemRollPct(template, instance, explicitRollMap);
  const stats = scaleLootStats(template, heroTier, heroLevel, {
    instanceId: instance.instanceId,
    explicitRollPct: rollPct,
  });
  return { ...stats, rollPct };
}

/**
 * Computes exact net stat change if an unequipped item replaces the currently equipped item in its slot.
 */
export function computeEquipmentSwapDiff(
  candidate: LootItemTemplate,
  currentEquipped: LootItemTemplate | undefined,
  heroTier: number,
  heroLevel: number
): Required<LootStatTemplate> {
  const nextStats = scaleLootStats(candidate, heroTier, heroLevel);
  const currStats = currentEquipped
    ? scaleLootStats(currentEquipped, heroTier, heroLevel)
    : {
        atk: 0,
        mag: 0,
        def: 0,
        spd: 0,
        crit: 0,
        hpBonus: 0,
        wardBonus: 0,
        resBonus: 0,
        resourceBonus: 0,
        viewDistanceBonusPct: 0,
      };

  return {
    atk: nextStats.atk - currStats.atk,
    mag: nextStats.mag - currStats.mag,
    def: nextStats.def - currStats.def,
    spd: nextStats.spd - currStats.spd,
    crit: nextStats.crit - currStats.crit,
    hpBonus: nextStats.hpBonus - currStats.hpBonus,
    wardBonus: nextStats.wardBonus - currStats.wardBonus,
    resBonus: nextStats.resBonus - currStats.resBonus,
    resourceBonus: nextStats.resourceBonus - currStats.resourceBonus,
    viewDistanceBonusPct: nextStats.viewDistanceBonusPct - currStats.viewDistanceBonusPct,
  };
}

export function computeLootItemTotalStatValue(
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number
): number {
  const scaled = scaleLootStats(template, heroTier, heroLevel);
  return (
    scaled.atk +
    scaled.mag +
    scaled.def +
    scaled.spd +
    scaled.crit +
    scaled.hpBonus +
    scaled.wardBonus +
    scaled.resBonus +
    Math.round(scaled.resourceBonus * 0.5) +
    scaled.viewDistanceBonusPct
  );
}

export interface AutoEquipChange {
  slot: EquipmentSlot;
  itemName: string;
  rarity: LootRarity;
  replacedItemName?: string;
}

export function getWeaponHandedness(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined
): WeaponHandedness {
  if (!template) return 'one_handed';
  if (template.weaponType === 'wand' || template.weaponType === 'bow') return 'one_handed';
  if (template.weaponType === 'quarterstaff' || template.weaponType === 'crossbow') return 'two_handed';
  if (template.weaponHandedness) return template.weaponHandedness;
  const lower = template.name.toLowerCase();
  if (/\b(wand|spellwand)\b/.test(lower)) return 'one_handed';
  if (
    /\b(quarterstaff|bo-staff|bostaff|crossbow|arbalest|ballista|greatsword|halberd|spear|broadspear|pike|firepike|lance|polearm|glaive|crook|staff|greatstaff|stave|scythe|kanabo|labrys|world cleaver|warclub)\b/.test(
      lower
    )
  ) {
    return 'two_handed';
  }
  return 'one_handed';
}

export function isMainOneHandedWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined | null
): boolean {
  return Boolean(template && template.slot === 'Weapon' && getWeaponHandedness(template) === 'one_handed');
}

export function isWandWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'wand') return true;
  return /\b(wand|spellwand)\b/i.test(template.name);
}

export function isQuarterstaffWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'quarterstaff') return true;
  const lower = template.name.toLowerCase();
  return /\b(quarterstaff|bo-staff|bostaff)\b/.test(lower);
}

export function isStaffWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (isWandWeapon(template) || isQuarterstaffWeapon(template)) return false;
  const lower = template.name.toLowerCase();
  return /\b(staff|greatstaff|runestaff|stave|rod|scepter|sceptre|cane|crook)\b/.test(lower);
}

export function isDaggerWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  const lower = template.name.toLowerCase();
  return /\b(dagger|dirk|kris|kukri|athame|fang|fangs|stiletto|knife|lancet)\b/.test(lower);
}

export function isCrossbowWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'crossbow') return true;
  const lower = template.name.toLowerCase();
  return /\b(crossbow|arbalest|ballista)\b/.test(lower);
}

export function isBowWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'bow') return true;
  if (isCrossbowWeapon(template)) return false;
  const lower = template.name.toLowerCase();
  return /\b(bow|longbow|recurve|warbow|war-bow|shortbow|runebow|hunter-bow)\b/.test(lower);
}

export function isQuiverOffHand(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Off-Hand') return false;
  if (template.weaponType === 'quiver') return true;
  const lower = template.name.toLowerCase();
  return /\b(quiver|arrow-quiver|bolt-case)\b/.test(lower);
}

const SHIELD_SPRITE_ICONS = new Set([
  'item_basic_reed_buckler',
  'item_std_hoplon_rim',
  'item_adv_bullhorn_shield',
  'item_leg_phalanx_mirror',
  'item_orn_caldera_tower',
  'item_raid_iron_grate_bulwark',
  'item_rome_eagle_scutum',
]);

export function isShieldEquipment(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name' | 'icon'> & { templateId?: string })
    | undefined
): boolean {
  if (!template || template.slot !== 'Off-Hand') return false;
  if (template.weaponType === 'quiver') return false;
  const lower = template.name.toLowerCase();
  if (/\b(knife|blade|katar|core|orb|focus|codex|grimoire|chalice|censer|beads|astrolabe|compass|key|idol|gauntlet|gauntlets|handwrap|handwraps)\b/.test(lower)) {
    return false;
  }
  if (template.icon && SHIELD_SPRITE_ICONS.has(template.icon)) {
    return true;
  }
  if (template.templateId === 'apep_mirror_ra_barge' || lower === 'solar mirror') {
    return true;
  }
  return /\b(shield|buckler|hoplon|targe|tower|aegis|bulwark|scutum|bastion)\b/.test(lower);
}

export function isSwordWeapon(
  template: (Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> & { templateId?: string }) | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.templateId === 'ultra_sword_dancer_astral') return true;
  const lower = template.name.toLowerCase();
  if (
    /\b(quarterstaff|bo-staff|bostaff|halberd|spear|broadspear|pike|firepike|lance|polearm|staff|greatstaff|runestaff|stave|wand|spellwand|rod|scepter|sceptre|cane|crook|axe|labrys|cleaver|kanabo|warclub)\b/.test(
      lower
    ) &&
    !/\b(sword|shortsword|longsword|greatsword|scimitar|khopesh|kopis|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|claymore|estoc|blade|blades)\b|(runeblade|wraithblade|sunblade|starblade|astralblade|bloodblade|shehai)/i.test(
      lower
    )
  ) {
    return false;
  }
  return /\b(sword|shortsword|longsword|greatsword|scimitar|khopesh|kopis|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|claymore|estoc|blade|blades)\b|(runeblade|wraithblade|sunblade|starblade|astralblade|bloodblade|shehai)/i.test(
    lower
  );
}

export function isStaffOrWandWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  return isWandWeapon(template) || isStaffWeapon(template) || isQuarterstaffWeapon(template);
}

export function isHeroUnarmed(hero: HeroBuildState): boolean {
  const equipped = getEquippedSlotItems(hero);
  if (equipped.Weapon) return false;
  const offHandId = equipped['Off-Hand']?.template.templateId;
  return !equipped['Off-Hand'] || offHandId === 'ultra_monk_eight_limb';
}

export function isTwoHandedWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined
): boolean {
  return Boolean(
    template && template.slot === 'Weapon' && getWeaponHandedness(template) === 'two_handed'
  );
}

export function isTwoHandedMeleeWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined
): boolean {
  return (
    isTwoHandedWeapon(template) &&
    !isBowWeapon(template) &&
    !isCrossbowWeapon(template) &&
    !isStaffWeapon(template) &&
    !isQuarterstaffWeapon(template)
  );
}

export function isTwoHandedAxeOrSword(
  template: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!isTwoHandedMeleeWeapon(template) || !template) return false;
  const lower = template.name.toLowerCase();
  return !/\b(spear|lance|pike|firepike|halberd|glaive|polearm|bident)\b/.test(lower);
}

export type MainHandWeaponRuleCategory =
  | 'sword_1h'
  | 'axe_1h'
  | 'wand'
  | 'dagger'
  | 'scimitar'
  | 'staff'
  | 'bow'
  | 'axe_2h'
  | 'sword_2h'
  | 'quarterstaff'
  | 'crossbow';

export type OffHandRuleCategory =
  | 'weapon_1h'
  | 'weapon_2h_titan'
  | 'tower_shield'
  | 'buckler'
  | 'book'
  | 'orb'
  | 'quiver';

export interface WeaponRuleBonuses {
  mainCategory: MainHandWeaponRuleCategory | null;
  offCategory: OffHandRuleCategory | null;
  activeSynergies: string[];
  atkPct: number;
  magPct: number;
  defPct: number;
  spdPct: number;
  maxManaPct: number;
  critChancePct: number;
  critDmgPct: number;
  spellCritChancePct: number;
  evasionPct: number;
  blockGuardMitigationPct: number;
  defIgnorePct: number;
  bleedChancePct: number;
  bleedDmgPct: number;
  statusChancePct: number;
  statusPotencyPct: number;
  singleTargetDmgPct: number;
  cleaveDmgPct: number;
  aoeDmgPct: number;
  triHitDmgPct: number;
  spellCostModifierPct: number;
  titanGripActive: boolean;
}

export function getMainHandWeaponCategory(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> & {
        templateId?: string;
      })
    | undefined
): MainHandWeaponRuleCategory | null {
  if (!template || template.slot !== 'Weapon') return null;
  if (isCrossbowWeapon(template)) return 'crossbow';
  if (isBowWeapon(template)) return 'bow';
  if (isQuarterstaffWeapon(template)) return 'quarterstaff';
  if (isWandWeapon(template)) return 'wand';
  if (isStaffWeapon(template)) return 'staff';
  const lower = template.name.toLowerCase();
  const handedness = getWeaponHandedness(template);
  if (handedness === 'two_handed') {
    if (
      /\b(axe|battleaxe|greataxe|labrys|cleaver|warclub|craghammer|hammer|maul|mace)\b/.test(
        lower
      )
    ) {
      return 'axe_2h';
    }
    return 'sword_2h';
  }
  if (isDaggerWeapon(template) || /\b(katar)\b/.test(lower)) return 'dagger';
  if (/\b(scimitar|shamshir|khopesh|tulwar|falchion|sabre|saber|kopis)\b/.test(lower)) {
    return 'scimitar';
  }
  if (/\b(axe|cleaver|hatchet|tomahawk|labrys|macana)\b/.test(lower)) {
    return 'axe_1h';
  }
  return 'sword_1h';
}

export function getOffHandRuleCategory(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
        templateId?: string;
      })
    | undefined
): OffHandRuleCategory | null {
  if (!template) return null;
  if (isQuiverOffHand(template)) return 'quiver';
  if (template.slot === 'Weapon') {
    if (isTwoHandedAxeOrSword(template)) return 'weapon_2h_titan';
    if (
      !isStaffWeapon(template) &&
      !isBowWeapon(template) &&
      !isCrossbowWeapon(template) &&
      !isQuarterstaffWeapon(template)
    ) {
      return 'weapon_1h';
    }
    return null;
  }
  if (isShieldEquipment(template)) {
    const lower = template.name.toLowerCase();
    if (/\b(tower|bulwark|scutum|aegis|phalanx|bastion|caldera|pavise|wall)\b/.test(lower)) {
      return 'tower_shield';
    }
    return 'buckler';
  }
  const lower = template.name.toLowerCase();
  if (/\b(book|tome|grimoire|codex|codices|folio|tablet|scroll|encyclopaedia|encyclopedia|ledger)\b/.test(lower)) {
    return 'book';
  }
  return 'orb';
}

export function getWeaponPassiveSummary(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
        templateId?: string;
      })
    | undefined
): { mainRule?: string; offRule?: string; synergyRule?: string } | null {
  if (!template || (template.slot !== 'Weapon' && template.slot !== 'Off-Hand')) return null;
  if (template.slot === 'Weapon') {
    const mainCat = getMainHandWeaponCategory(template);
    const canOffHand = !isStaffWeapon(template) && !isBowWeapon(template) && !isCrossbowWeapon(template) && !isQuarterstaffWeapon(template);
    const is2H = isTwoHandedWeapon(template);
    const mainRuleByCat: Record<MainHandWeaponRuleCategory, string> = {
      sword_1h: '1H Sword (Main Hand): +4% ATK, +2% DEF, +5% Single-Target DMG',
      axe_1h: '1H Axe (Main Hand): +6% ATK, +4% Crit DMG, +6% Cleave DMG',
      wand: '1H Wand (Main Hand): +5% MAG, +3% SPD, +5% Single-Target DMG',
      dagger: '1H Dagger (Main Hand): +5% Crit Chance, +6% Multi-Hit DMG',
      scimitar: '1H Scimitar (Main Hand): +4% ATK, +3% Bleed Chance, +6% Multi-Hit DMG',
      staff: '2H Staff (Main Hand): +6% MAG, +4% Max Mana, +6% AoE DMG (Cannot Off-Hand)',
      bow: '1H Bow (Main Hand): +5% ATK, +3% Crit Chance, +5% Single-Target DMG',
      axe_2h: '2H Axe/Maul (Main Hand): +12% ATK, +3% Crit Chance, +10% Cleave DMG',
      sword_2h: '2H Sword/Polearm (Main Hand): +10% ATK, +5% DEF, +8% AoE DMG',
      quarterstaff: '2H Quarterstaff (Main Hand): +6% ATK, +6% MAG, +5% Evasion, +8% Multi-Hit DMG',
      crossbow: '2H Crossbow (Main Hand): +10% ATK, +6% DEF Ignore, +10% Single-Target DMG',
    };
    const synergyByCat: Partial<Record<MainHandWeaponRuleCategory, string>> = {
      sword_1h: 'Synergy: +8% Block/Guard Mitigation w/ Tower Shield or Buckler',
      axe_1h: 'Synergy: +6% DEF w/ Tower Shield',
      wand: 'Synergy: +6% Spell Crit w/ Orb',
      dagger: 'Synergy: +5% Crit DMG when Dual-Wielding or w/ Buckler',
      scimitar: 'Synergy: +10% Bleed DMG when Dual-Wielding',
      staff: 'Synergy: +8% MAG & Status Potency w/ Book or Orb',
      bow: 'Synergy: +8% Crit DMG w/ Quiver',
    };
    const offRule = !canOffHand
      ? isStaffWeapon(template)
        ? 'Off-Hand: Restricted (Staves cannot be Off-Handed)'
        : 'Off-Hand: Main-Hand Only'
      : is2H
        ? isTwoHandedAxeOrSword(template)
          ? "Titan's Grip (Berserker Off-Hand): Grants 50% of 2H Passives, +50% Spell Cost, -5% SPD"
          : "Off-Hand: Main-Hand Only (Titan's Grip allows 2H Axes/Swords only)"
        : `Off-Hand (Dual-Wield): +3% ${isWandWeapon(template) ? 'MAG' : 'ATK'}, +4% Multi-Hit DMG, +33% Spell Cost`;
    return {
      mainRule: mainCat ? mainRuleByCat[mainCat] : undefined,
      offRule,
      synergyRule: mainCat ? synergyByCat[mainCat] : undefined,
    };
  }
  const offCat = getOffHandRuleCategory(template);
  const offRuleByCat: Partial<Record<OffHandRuleCategory, string>> = {
    tower_shield: 'Tower Shield (Off-Hand): +8% DEF, +4% Block/Guard Mitigation, +5% Single-Target DMG',
    buckler: 'Buckler (Off-Hand): +4% DEF, +4% Evasion, +5% Multi-Hit DMG',
    book: 'Book / Tome (Off-Hand): +5% MAG, +5% Status Chance, +6% AoE DMG',
    orb: 'Orb / Focus (Off-Hand): +5% MAG, +4% Spell Crit, +5% Single-Target DMG, -33% Spell Cost',
    quiver: 'Quiver (Off-Hand): +4% ATK, +4% SPD, +6% Single-Target DMG, -33% Spell Cost',
  };
  return {
    offRule: offCat ? offRuleByCat[offCat] : undefined,
  };
}

export function getWeaponPassiveTagline(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
        templateId?: string;
      })
    | undefined
): string | null {
  const summary = getWeaponPassiveSummary(template);
  if (!summary) return null;
  if (template?.slot === 'Weapon') {
    return summary.mainRule ?? summary.offRule ?? null;
  }
  return summary.offRule ?? summary.mainRule ?? null;
}

export function getEquipmentTooltipText(
  template: LootItemTemplate | undefined,
  extraLines?: string | string[]
): string | undefined {
  if (!template) return undefined;
  const rStyle = getLootRarityDisplay(template);
  const subtype =
    template.slot === 'Weapon' || template.slot === 'Off-Hand'
      ? getWeaponSubtypeLabel(template)
      : template.slot;
  const lines: string[] = [
    `${template.name} [${rStyle.label} · ${subtype} · T${template.minTier ?? 1}+]`,
  ];
  const passiveSummary = getWeaponPassiveSummary(template);
  if (passiveSummary) {
    if (passiveSummary.mainRule) lines.push(`• ${passiveSummary.mainRule}`);
    if (passiveSummary.offRule) lines.push(`• ${passiveSummary.offRule}`);
    if (passiveSummary.synergyRule) lines.push(`• ${passiveSummary.synergyRule}`);
  }
  const weaponPolicy = getItemWeaponStatPolicy(template);
  if (weaponPolicy) {
    lines.push(
      weaponPolicy.isHybridCapped
        ? `• Hybrid Damage Cap (${weaponPolicy.hybridCapPct ?? MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Combined Attack & Magic capped per item.`
        : `• ${weaponPolicy.ruleSummary}`
    );
  }
  if (template.mythicAbility) {
    lines.push(`★ ${template.mythicAbility.title}: ${template.mythicAbility.description}`);
  }
  if (template.ascensionSynergy) {
    lines.push(
      `◈ Path Resonance (${template.ascensionSynergy.ascensionName}): ${template.ascensionSynergy.description}`
    );
  }
  if (extraLines) {
    const arr = Array.isArray(extraLines) ? extraLines : [extraLines];
    for (const ln of arr) {
      if (ln && ln.trim().length > 0) lines.push(ln.trim());
    }
  }
  return lines.join('\n');
}

export function canEquipTemplateInSlot(
  template:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
        templateId?: string;
      })
    | undefined,
  slot: EquipmentSlot,
  ascensionId?: ClassAscensionId | null
): boolean {
  if (!template) return false;
  if (slot === 'Off-Hand') {
    if (isStaffWeapon(template) || isQuarterstaffWeapon(template)) return false;
    if (ascensionId === 'warrior_berserker') {
      if (isShieldEquipment(template)) return false;
      if (template.slot === 'Weapon') {
        if (isBowWeapon(template) || isCrossbowWeapon(template)) return false;
        if (isTwoHandedWeapon(template)) return isTwoHandedAxeOrSword(template);
        return true;
      }
      return template.slot === 'Off-Hand' && !isShieldEquipment(template);
    }
    if (ascensionId === 'warrior_dreadnought') {
      return template.slot === 'Off-Hand' && isShieldEquipment(template);
    }
    return (
      template.slot === 'Off-Hand' ||
      (template.slot === 'Weapon' &&
        !isTwoHandedWeapon(template) &&
        !isBowWeapon(template) &&
        !isCrossbowWeapon(template))
    );
  }
  return template.slot === slot;
}

export function canPairOffHandWithWeapon(
  mainHandTemplate: Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'> | undefined,
  offHandCandidate:
    | (Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name' | 'icon'> & {
        templateId?: string;
      })
    | undefined,
  ascensionId?: ClassAscensionId | null
): boolean {
  if (!offHandCandidate || !canEquipTemplateInSlot(offHandCandidate, 'Off-Hand', ascensionId)) {
    return false;
  }
  if (isCrossbowWeapon(mainHandTemplate)) {
    return false;
  }
  if (ascensionId === 'warrior_berserker') {
    if (isShieldEquipment(offHandCandidate)) return false;
    if (isBowWeapon(mainHandTemplate)) return isQuiverOffHand(offHandCandidate);
    if (isTwoHandedWeapon(mainHandTemplate) && !isTwoHandedAxeOrSword(mainHandTemplate)) {
      return false;
    }
    return true;
  }
  if (ascensionId === 'warrior_dreadnought') {
    if (!isShieldEquipment(offHandCandidate)) return false;
    if (isBowWeapon(mainHandTemplate)) return false;
    if (isTwoHandedWeapon(mainHandTemplate) && !isTwoHandedMeleeWeapon(mainHandTemplate)) {
      return false;
    }
    return true;
  }
  if (isTwoHandedWeapon(mainHandTemplate)) {
    return false;
  }
  if (isBowWeapon(mainHandTemplate)) {
    return isQuiverOffHand(offHandCandidate);
  }
  return true;
}

export function getItemEquipBlockReason(
  template: LootItemTemplate | undefined,
  targetSlot: EquipmentSlot,
  archetype: ArchetypeId,
  ascensionId?: ClassAscensionId | null,
  equippedMainHand?: LootItemTemplate
): string | null {
  if (!template) return 'Invalid item';
  if (!isItemUsableByClass(template, archetype, ascensionId)) {
    return `Requires ${formatClassRestriction(template)}`;
  }
  if (targetSlot === 'Off-Hand') {
    if (isStaffWeapon(template) || isQuarterstaffWeapon(template)) {
      return 'Staves cannot be equipped in Off-Hand';
    }
    if (ascensionId === 'warrior_berserker' && isShieldEquipment(template)) {
      return 'Shields Forbidden (Berserker)';
    }
    if (ascensionId === 'warrior_dreadnought' && !isShieldEquipment(template)) {
      return 'Shield Only (Dreadnought)';
    }
    if (!canEquipTemplateInSlot(template, 'Off-Hand', ascensionId)) {
      if (isCrossbowWeapon(template)) return '2H Crossbows occupy Main-Hand only';
      if (isBowWeapon(template)) return 'Bows occupy Main-Hand only';
      if (isTwoHandedWeapon(template)) {
        return ascensionId === 'warrior_berserker'
          ? "Titan's Grip Off-Hand allows 2H Axe or 2H Sword only"
          : "2H Weapons require Barbarian Titan's Grip to Off-Hand";
      }
      return `Cannot equip in ${targetSlot}`;
    }
    if (equippedMainHand && !canPairOffHandWithWeapon(equippedMainHand, template, ascensionId)) {
      if (isCrossbowWeapon(equippedMainHand)) {
        return `Off-Hand locked by 2H Crossbow (${equippedMainHand.name})`;
      }
      if (
        ascensionId === 'warrior_dreadnought' &&
        isTwoHandedWeapon(equippedMainHand) &&
        !isTwoHandedMeleeWeapon(equippedMainHand)
      ) {
        return 'Dreadnought Off-Hand Shield pairs with 1H or 2H Melee only';
      }
      if (isTwoHandedWeapon(equippedMainHand) && ascensionId !== 'warrior_berserker') {
        return `Off-Hand locked by 2H Weapon (${equippedMainHand.name})`;
      }
      if (isBowWeapon(equippedMainHand) && !isQuiverOffHand(template)) {
        return 'Quiver Only alongside a Bow';
      }
      return 'Cannot pair with equipped Main-Hand';
    }
  } else if (!canEquipTemplateInSlot(template, targetSlot, ascensionId)) {
    return `Fits ${template.slot} slot only`;
  }
  return null;
}

export function getEquippedSlotItems(
  hero: HeroBuildState
): Partial<Record<EquipmentSlot, { instance: LootItemInstance; template: LootItemTemplate }>> {
  const result: Partial<Record<EquipmentSlot, { instance: LootItemInstance; template: LootItemTemplate }>> = {};
  const ascId = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;

  const weaponInstId = hero.equippedSlots?.Weapon;
  if (weaponInstId) {
    const weaponInst = hero.lootInventory?.find((i) => i.instanceId === weaponInstId);
    const weaponTpl = weaponInst ? resolveLootInstanceTemplate(weaponInst) : undefined;
    if (
      weaponInst &&
      weaponTpl &&
      weaponTpl.slot === 'Weapon' &&
      isItemUsableByClass(weaponTpl, hero.archetype, ascId)
    ) {
      result.Weapon = { instance: weaponInst, template: weaponTpl };
    }
  }

  for (const slot of EQUIPMENT_SLOTS) {
    if (slot === 'Weapon') continue;
    const instId = hero.equippedSlots?.[slot];
    if (!instId) continue;
    if (slot === 'Off-Hand' && instId === weaponInstId) continue;
    const inst = hero.lootInventory?.find((i) => i.instanceId === instId);
    if (!inst) continue;
    const tpl = resolveLootInstanceTemplate(inst);
    if (!tpl || !canEquipTemplateInSlot(tpl, slot, ascId) || !isItemUsableByClass(tpl, hero.archetype, ascId)) {
      continue;
    }
    if (slot === 'Off-Hand' && !canPairOffHandWithWeapon(result.Weapon?.template, tpl, ascId)) {
      continue;
    }
    result[slot] = { instance: inst, template: tpl };
  }
  return result;
}

export interface DualWieldStatInfo {
  isOffHandLockedByTwoHander: boolean;
  isDualWielding: boolean;
  isBerserkerTwoHandDualWield: boolean;
  isDreadnoughtShieldEquipped: boolean;
  isDreadnoughtTwoHandWithShield: boolean;
  isBowMainHand: boolean;
  isBowPairedWithQuiver: boolean;
  isBowWithoutQuiver: boolean;
  isQuiverWithoutBow: boolean;
  quiverRarity?: LootRarity;
  bowQuiverChargeBonus: number;
  bowQuiverFollowUpChancePct: number;
  hasSequencerMastery: boolean;
  weaponMultiplier: number;
  offHandMultiplier: number;
  twoHandedSkillDoubleHitPct: number;
  mainHandTemplate?: LootItemTemplate;
  offHandTemplate?: LootItemTemplate;
}

export function getBowQuiverTierBonuses(quiverTemplate: Pick<LootItemTemplate, 'rarity'> | undefined): {
  chargeBonus: number;
  followUpChancePct: number;
} {
  if (!quiverTemplate) return { chargeBonus: 0, followUpChancePct: 0 };
  switch (quiverTemplate.rarity) {
    case 'Mythic':
      return { chargeBonus: 3, followUpChancePct: 80 };
    case 'Ornate':
      return { chargeBonus: 3, followUpChancePct: 70 };
    case 'Legendary':
      return { chargeBonus: 2, followUpChancePct: 60 };
    case 'Advanced':
      return { chargeBonus: 2, followUpChancePct: 45 };
    case 'Standard':
      return { chargeBonus: 1, followUpChancePct: 35 };
    case 'Basic':
    default:
      return { chargeBonus: 1, followUpChancePct: 25 };
  }
}

export function getDualWieldStatInfo(
  hero: Pick<
    HeroBuildState,
    'tier' | 'archetype' | 'equippedSlots' | 'lootInventory' | 'equippedSpecialisationId' | 'unlockedSpecialisationIds' | 'ascensionId' | 'classAscensions'
  >
): DualWieldStatInfo {
  const ascId = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
  const isBerserker = ascId === 'warrior_berserker' && hero.archetype === 'warrior';
  const isDreadnought = ascId === 'warrior_dreadnought' && hero.archetype === 'warrior';
  const equipped = getEquippedSlotItems(hero as HeroBuildState);
  const mainHandTemplate = equipped.Weapon?.template;
  const offHandTemplate = equipped['Off-Hand']?.template;
  const isDreadnoughtAllowed2H = isDreadnought && isTwoHandedMeleeWeapon(mainHandTemplate);
  const isOffHandLockedByTwoHander =
    isCrossbowWeapon(mainHandTemplate) ||
    (isTwoHandedWeapon(mainHandTemplate) && !isBerserker && !isDreadnoughtAllowed2H);
  const isBowMainHand = isBowWeapon(mainHandTemplate);
  const hasQuiverOffHand = isQuiverOffHand(offHandTemplate);
  const isBowPairedWithQuiver = isBowMainHand && hasQuiverOffHand;
  const isBowWithoutQuiver = isBowMainHand && !hasQuiverOffHand;
  const isQuiverWithoutBow = !isBowMainHand && hasQuiverOffHand;
  const isDualWielding =
    !isOffHandLockedByTwoHander &&
    !isBowMainHand &&
    !isCrossbowWeapon(mainHandTemplate) &&
    mainHandTemplate?.slot === 'Weapon' &&
    offHandTemplate?.slot === 'Weapon' &&
    !isBowWeapon(offHandTemplate) &&
    !isCrossbowWeapon(offHandTemplate);
  const isBerserkerTwoHandDualWield =
    isBerserker &&
    isDualWielding &&
    (isTwoHandedAxeOrSword(mainHandTemplate) || isTwoHandedAxeOrSword(offHandTemplate));
  const isDreadnoughtShieldEquipped = isDreadnought && isShieldEquipment(offHandTemplate);
  const isDreadnoughtTwoHandWithShield = isDreadnoughtAllowed2H && isDreadnoughtShieldEquipped;
  const hasSequencerMastery = hasSpecCombatEffect(
    hero,
    'dual_wield_mastery'
  );
  const weaponMultiplier = isBerserkerTwoHandDualWield
    ? 1
    : isDreadnoughtTwoHandWithShield
      ? 0.85
      : isDualWielding
        ? (hasSequencerMastery ? 0.77 : 0.55)
        : 1;
  const offHandMultiplier = isOffHandLockedByTwoHander
    ? 0
    : isBowMainHand && offHandTemplate && !hasQuiverOffHand
      ? 0
      : isQuiverWithoutBow
        ? 0.35
        : isBerserkerTwoHandDualWield
          ? 0.5
          : isDualWielding
            ? hasSequencerMastery
              ? 0.77
              : 0.55
            : 1;
  const quiverBonuses = isBowPairedWithQuiver
    ? getBowQuiverTierBonuses(offHandTemplate)
    : { chargeBonus: 0, followUpChancePct: 0 };

  return {
    isOffHandLockedByTwoHander,
    isDualWielding,
    isBerserkerTwoHandDualWield,
    isDreadnoughtShieldEquipped,
    isDreadnoughtTwoHandWithShield,
    isBowMainHand,
    isBowPairedWithQuiver,
    isBowWithoutQuiver,
    isQuiverWithoutBow,
    quiverRarity: isBowPairedWithQuiver ? offHandTemplate?.rarity : undefined,
    bowQuiverChargeBonus: quiverBonuses.chargeBonus,
    bowQuiverFollowUpChancePct: quiverBonuses.followUpChancePct,
    hasSequencerMastery,
    weaponMultiplier,
    offHandMultiplier,
    twoHandedSkillDoubleHitPct:
      isOffHandLockedByTwoHander || isBerserkerTwoHandDualWield || isDreadnoughtTwoHandWithShield
        ? 33
        : 0,
    mainHandTemplate,
    offHandTemplate,
  };
}

export function computeWeaponRuleBonuses(
  hero: Pick<
    HeroBuildState,
    'tier' | 'archetype' | 'equippedSlots' | 'lootInventory' | 'equippedSpecialisationId' | 'unlockedSpecialisationIds' | 'ascensionId' | 'classAscensions'
  >
): WeaponRuleBonuses {
  const dualWieldInfo = getDualWieldStatInfo(hero);
  const mainTpl = dualWieldInfo.mainHandTemplate;
  const offTpl = dualWieldInfo.isOffHandLockedByTwoHander ? undefined : dualWieldInfo.offHandTemplate;
  const mainCategory = getMainHandWeaponCategory(mainTpl);
  const offCategory = getOffHandRuleCategory(offTpl);

  let atkPct = 0;
  let magPct = 0;
  let defPct = 0;
  let spdPct = 0;
  let maxManaPct = 0;
  let critChancePct = 0;
  let critDmgPct = 0;
  let spellCritChancePct = 0;
  let evasionPct = 0;
  let blockGuardMitigationPct = 0;
  let defIgnorePct = 0;
  let bleedChancePct = 0;
  let bleedDmgPct = 0;
  let statusChancePct = 0;
  let statusPotencyPct = 0;
  let singleTargetDmgPct = 0;
  let cleaveDmgPct = 0;
  let aoeDmgPct = 0;
  let triHitDmgPct = 0;
  let spellCostModifierPct = 0;
  const activeSynergies: string[] = [];

  const isDualWieldActive = dualWieldInfo.isDualWielding;
  const isTitanGripActive =
    dualWieldInfo.isBerserkerTwoHandDualWield &&
    offCategory === 'weapon_2h_titan';

  switch (mainCategory) {
    case 'sword_1h':
      atkPct += 4;
      defPct += 2;
      singleTargetDmgPct += 5;
      if (offCategory === 'tower_shield' || offCategory === 'buckler') {
        blockGuardMitigationPct += 8;
        activeSynergies.push('Sword + Shield (+8% Block/Guard Mitigation)');
      }
      break;
    case 'axe_1h':
      atkPct += 6;
      critDmgPct += 4;
      cleaveDmgPct += 6;
      if (offCategory === 'tower_shield') {
        defPct += 6;
        activeSynergies.push('Axe + Tower Shield (+6% DEF)');
      }
      break;
    case 'wand':
      magPct += 5;
      spdPct += 3;
      singleTargetDmgPct += 5;
      if (offCategory === 'orb') {
        spellCritChancePct += 6;
        activeSynergies.push('Wand + Orb (+6% Spell Crit)');
      }
      break;
    case 'dagger':
      critChancePct += 5;
      triHitDmgPct += 6;
      if (isDualWieldActive || offCategory === 'buckler') {
        critDmgPct += 5;
        activeSynergies.push('Dagger Synergy (+5% Crit Dmg)');
      }
      break;
    case 'scimitar':
      atkPct += 4;
      bleedChancePct += 3;
      triHitDmgPct += 6;
      if (isDualWieldActive) {
        bleedDmgPct += 10;
        activeSynergies.push('Scimitar Dual-Wield (+10% Bleed Dmg)');
      }
      break;
    case 'staff':
      magPct += 6;
      maxManaPct += 4;
      aoeDmgPct += 6;
      if (offCategory === 'book' || offCategory === 'orb') {
        magPct += 8;
        statusPotencyPct += 8;
        activeSynergies.push('Staff + Focus (+8% MAG & Status Potency)');
      }
      break;
    case 'bow':
      atkPct += 5;
      critChancePct += 3;
      singleTargetDmgPct += 5;
      if (offCategory === 'quiver') {
        critDmgPct += 8;
        activeSynergies.push('Bow + Quiver (+8% Crit Dmg)');
      }
      break;
    case 'axe_2h':
      atkPct += 12;
      critChancePct += 3;
      cleaveDmgPct += 10;
      break;
    case 'sword_2h':
      atkPct += 10;
      defPct += 5;
      aoeDmgPct += 8;
      break;
    case 'quarterstaff':
      atkPct += 6;
      magPct += 6;
      evasionPct += 5;
      triHitDmgPct += 8;
      break;
    case 'crossbow':
      atkPct += 10;
      defIgnorePct += 6;
      singleTargetDmgPct += 10;
      break;
    default:
      break;
  }

  switch (offCategory) {
    case 'weapon_1h':
      if (isWandWeapon(offTpl)) {
        magPct += 3;
      } else {
        atkPct += 3;
      }
      triHitDmgPct += 4;
      spellCostModifierPct += 33;
      break;
    case 'weapon_2h_titan': {
      const titanOffCategory = getMainHandWeaponCategory(offTpl);
      if (titanOffCategory === 'axe_2h') {
        atkPct += 6;
        critChancePct += 1.5;
        cleaveDmgPct += 5;
      } else if (titanOffCategory === 'sword_2h') {
        atkPct += 5;
        defPct += 2.5;
        aoeDmgPct += 4;
      } else if (titanOffCategory === 'quarterstaff') {
        atkPct += 3;
        magPct += 3;
        evasionPct += 2.5;
        triHitDmgPct += 4;
      } else if (titanOffCategory === 'crossbow') {
        atkPct += 5;
        defIgnorePct += 3;
        singleTargetDmgPct += 5;
      }
      spellCostModifierPct += 50;
      spdPct -= 5;
      activeSynergies.push("Titan's Grip (50% Off-Hand 2H Rules, +50% Spell Cost, -5% SPD)");
      break;
    }
    case 'tower_shield':
      defPct += 8;
      blockGuardMitigationPct += 4;
      singleTargetDmgPct += 5;
      break;
    case 'buckler':
      defPct += 4;
      evasionPct += 4;
      triHitDmgPct += 5;
      break;
    case 'book':
      magPct += 5;
      statusChancePct += 5;
      aoeDmgPct += 6;
      break;
    case 'orb':
      magPct += 5;
      spellCritChancePct += 4;
      singleTargetDmgPct += 5;
      spellCostModifierPct -= 33;
      break;
    case 'quiver':
      atkPct += 4;
      spdPct += 4;
      singleTargetDmgPct += 6;
      spellCostModifierPct -= 33;
      break;
    default:
      break;
  }

  return {
    mainCategory,
    offCategory,
    activeSynergies,
    atkPct,
    magPct,
    defPct,
    spdPct,
    maxManaPct,
    critChancePct,
    critDmgPct,
    spellCritChancePct,
    evasionPct,
    blockGuardMitigationPct,
    defIgnorePct,
    bleedChancePct,
    bleedDmgPct,
    statusChancePct,
    statusPotencyPct,
    singleTargetDmgPct,
    cleaveDmgPct,
    aoeDmgPct,
    triHitDmgPct,
    spellCostModifierPct,
    titanGripActive: isTitanGripActive,
  };
}

export function scaleLootStatsWithMultiplier(
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number,
  multiplier: number,
  rollOptions?: {
    instanceId?: string;
    explicitRollPct?: number;
  }
): Required<LootStatTemplate> {
  const s = scaleLootStats(template, heroTier, heroLevel, rollOptions);
  if (multiplier === 1) return s;
  return {
    atk: Math.round(s.atk * multiplier),
    mag: Math.round(s.mag * multiplier),
    def: Math.round(s.def * multiplier),
    spd: Math.round(s.spd * multiplier),
    crit: Math.round(s.crit * multiplier),
    hpBonus: Math.round(s.hpBonus * multiplier),
    wardBonus: Math.round(s.wardBonus * multiplier),
    resBonus: Math.round(s.resBonus * multiplier),
    resourceBonus: Math.round(s.resourceBonus * multiplier),
    viewDistanceBonusPct: s.viewDistanceBonusPct,
  };
}

/**
 * Computes exact net stat change if `candidate` is equipped into `targetSlot`,
 * accounting for dual-wielding (55% / 77% Sequencer, or Berserker 2H 100%/75%/85%), Bow + Quiver rules, and 2-handed Off-Hand locking.
 */
export function computeSlotAwareEquipmentDiff(
  hero: HeroBuildState,
  candidate: LootItemTemplate,
  targetSlot: EquipmentSlot,
  candidateInstanceId?: string
): Required<LootStatTemplate> {
  const ascId = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
  const isBerserker = ascId === 'warrior_berserker' && hero.archetype === 'warrior';
  const isDreadnought = ascId === 'warrior_dreadnought' && hero.archetype === 'warrior';
  const equipped = getEquippedSlotItems(hero);
  const currInfo = getDualWieldStatInfo(hero);

  if (targetSlot !== 'Weapon' && targetSlot !== 'Off-Hand') {
    return computeEquipmentSwapDiff(
      candidate,
      equipped[targetSlot]?.template,
      hero.tier,
      hero.level
    );
  }

  const zeroStats = (): Required<LootStatTemplate> => ({
    atk: 0,
    mag: 0,
    def: 0,
    spd: 0,
    crit: 0,
    hpBonus: 0,
    wardBonus: 0,
    resBonus: 0,
    resourceBonus: 0,
    viewDistanceBonusPct: 0,
  });

  const currMain = equipped.Weapon?.template
    ? scaleLootStatsWithMultiplier(equipped.Weapon.template, hero.tier, hero.level, currInfo.weaponMultiplier)
    : zeroStats();
  const currOff = equipped['Off-Hand']?.template
    ? scaleLootStatsWithMultiplier(equipped['Off-Hand'].template, hero.tier, hero.level, currInfo.offHandMultiplier)
    : zeroStats();

  let simMainTpl = equipped.Weapon?.template;
  let simOffTpl = equipped['Off-Hand']?.template;
  let simMainId = equipped.Weapon?.instance.instanceId;
  let simOffId = equipped['Off-Hand']?.instance.instanceId;

  if (targetSlot === 'Weapon') {
    simMainTpl = candidate;
    simMainId = candidateInstanceId ?? '__candidate__';
    const candidateDread2H = isDreadnought && isTwoHandedMeleeWeapon(candidate);
    if (
      (!isBerserker && !candidateDread2H && isTwoHandedWeapon(candidate)) ||
      (isBowWeapon(candidate) && simOffTpl && !isQuiverOffHand(simOffTpl)) ||
      (candidateDread2H && simOffTpl && !isShieldEquipment(simOffTpl)) ||
      (simOffId && simOffId === simMainId)
    ) {
      simOffTpl = undefined;
      simOffId = undefined;
    }
  } else {
    simOffTpl = candidate;
    simOffId = candidateInstanceId ?? '__candidate__';
    if (simMainId && simMainId === simOffId) {
      simMainTpl = undefined;
      simMainId = undefined;
    }
  }

  const nextDread2H = isDreadnought && isTwoHandedMeleeWeapon(simMainTpl);
  const nextLocked =
    isCrossbowWeapon(simMainTpl) ||
    (isTwoHandedWeapon(simMainTpl) && !isBerserker && !nextDread2H);
  const nextBowMain = isBowWeapon(simMainTpl);
  const nextQuiverOff = isQuiverOffHand(simOffTpl);
  const nextDualWield =
    !nextLocked &&
    !nextBowMain &&
    !isCrossbowWeapon(simMainTpl) &&
    simMainTpl?.slot === 'Weapon' &&
    simOffTpl?.slot === 'Weapon' &&
    !isBowWeapon(simOffTpl) &&
    !isCrossbowWeapon(simOffTpl);
  const nextBerserker2H =
    isBerserker &&
    nextDualWield &&
    (isTwoHandedAxeOrSword(simMainTpl) || isTwoHandedAxeOrSword(simOffTpl));
  const nextDread2HWithShield = nextDread2H && isShieldEquipment(simOffTpl);
  const dwMult = nextDualWield ? (currInfo.hasSequencerMastery ? 0.77 : 0.55) : 1;
  const nextMainMult = nextBerserker2H
    ? 1
    : nextDread2HWithShield
      ? 0.85
      : nextDualWield
        ? dwMult
        : 1;
  const nextOffMult = nextLocked
    ? 0
    : nextBowMain && simOffTpl && !nextQuiverOff
      ? 0
      : !nextBowMain && nextQuiverOff
        ? 0.35
        : nextBerserker2H
          ? 0.5
          : nextDualWield
            ? dwMult
            : 1;

  const nextMain = simMainTpl
    ? scaleLootStatsWithMultiplier(simMainTpl, hero.tier, hero.level, nextMainMult)
    : zeroStats();
  const nextOff =
    !nextLocked && simOffTpl
      ? scaleLootStatsWithMultiplier(simOffTpl, hero.tier, hero.level, nextOffMult)
      : zeroStats();

  return {
    atk: nextMain.atk + nextOff.atk - (currMain.atk + currOff.atk),
    mag: nextMain.mag + nextOff.mag - (currMain.mag + currOff.mag),
    def: nextMain.def + nextOff.def - (currMain.def + currOff.def),
    spd: nextMain.spd + nextOff.spd - (currMain.spd + currOff.spd),
    crit: nextMain.crit + nextOff.crit - (currMain.crit + currOff.crit),
    hpBonus: nextMain.hpBonus + nextOff.hpBonus - (currMain.hpBonus + currOff.hpBonus),
    wardBonus: isBerserker
      ? 0
      : nextMain.wardBonus + nextOff.wardBonus - (currMain.wardBonus + currOff.wardBonus),
    resBonus: nextMain.resBonus + nextOff.resBonus - (currMain.resBonus + currOff.resBonus),
    resourceBonus: nextMain.resourceBonus + nextOff.resourceBonus - (currMain.resourceBonus + currOff.resourceBonus),
    viewDistanceBonusPct:
      nextMain.viewDistanceBonusPct +
      nextOff.viewDistanceBonusPct -
      (currMain.viewDistanceBonusPct + currOff.viewDistanceBonusPct),
  };
}

export function applyAutoEquipForHero(
  hero: HeroBuildState,
  candidateItems: LootItemInstance[],
  inventoryPool: LootItemInstance[]
): {
  nextEquippedSlots: Partial<Record<EquipmentSlot, string>>;
  nextClassEquipmentLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>>;
  equippedChanges: AutoEquipChange[];
} {
  const ascId = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
  const isBerserker = ascId === 'warrior_berserker' && hero.archetype === 'warrior';
  const isDreadnought = ascId === 'warrior_dreadnought' && hero.archetype === 'warrior';
  const nextEquippedSlots: Partial<Record<EquipmentSlot, string>> = {
    ...(hero.equippedSlots ?? {}),
  };

  // Sanitize any invalid Off-Hand state before comparing auto-equip candidates
  const initialWeaponInst = nextEquippedSlots.Weapon
    ? inventoryPool.find((i) => i.instanceId === nextEquippedSlots.Weapon) ??
      candidateItems.find((i) => i.instanceId === nextEquippedSlots.Weapon)
    : undefined;
  const initialWeaponTpl = initialWeaponInst ? resolveLootInstanceTemplate(initialWeaponInst) : undefined;
  const initialOffInst = nextEquippedSlots['Off-Hand']
    ? inventoryPool.find((i) => i.instanceId === nextEquippedSlots['Off-Hand']) ??
      candidateItems.find((i) => i.instanceId === nextEquippedSlots['Off-Hand'])
    : undefined;
  const initialOffTpl = initialOffInst ? resolveLootInstanceTemplate(initialOffInst) : undefined;
  const initialDreadAllowed2H = isDreadnought && isTwoHandedMeleeWeapon(initialWeaponTpl);
  if (
    (initialOffTpl && !canEquipTemplateInSlot(initialOffTpl, 'Off-Hand', ascId)) ||
    (!isBerserker && !initialDreadAllowed2H && isTwoHandedWeapon(initialWeaponTpl)) ||
    (initialWeaponTpl && initialOffTpl && !canPairOffHandWithWeapon(initialWeaponTpl, initialOffTpl, ascId)) ||
    (isBowWeapon(initialWeaponTpl) && initialOffTpl && !isQuiverOffHand(initialOffTpl)) ||
    (nextEquippedSlots['Off-Hand'] && nextEquippedSlots['Off-Hand'] === nextEquippedSlots.Weapon)
  ) {
    delete nextEquippedSlots['Off-Hand'];
  }

  const changeBySlot = new Map<EquipmentSlot, AutoEquipChange>();

  for (const candidate of candidateItems) {
    const candidateTpl = resolveLootInstanceTemplate(candidate);
    if (!candidateTpl || !isItemUsableByClass(candidateTpl, hero.archetype, ascId)) {
      continue;
    }

    const slot = candidateTpl.slot;
    const weaponInstId = nextEquippedSlots.Weapon;
    const weaponInst = weaponInstId
      ? inventoryPool.find((i) => i.instanceId === weaponInstId) ??
        candidateItems.find((i) => i.instanceId === weaponInstId)
      : undefined;
    const weaponTpl = weaponInst ? resolveLootInstanceTemplate(weaponInst) : undefined;
    if (slot === 'Off-Hand' && !canPairOffHandWithWeapon(weaponTpl, candidateTpl, ascId)) {
      continue;
    }

    const currentInstId = nextEquippedSlots[slot];
    const currentInst = currentInstId
      ? inventoryPool.find((i) => i.instanceId === currentInstId) ??
        candidateItems.find((i) => i.instanceId === currentInstId)
      : undefined;
    const rawCurrentTpl = currentInst ? resolveLootInstanceTemplate(currentInst) : undefined;
    const currentTpl =
      rawCurrentTpl &&
      canEquipTemplateInSlot(rawCurrentTpl, slot, ascId) &&
      isItemUsableByClass(rawCurrentTpl, hero.archetype, ascId)
        ? rawCurrentTpl
        : undefined;

    if (currentInstId && currentInstId === candidate.instanceId && currentTpl) {
      continue;
    }

    const candidateValue = computeLootItemTotalStatValue(candidateTpl, hero.tier, hero.level);
    const currentValue = currentTpl
      ? computeLootItemTotalStatValue(currentTpl, hero.tier, hero.level)
      : -1;

    if (!currentTpl || candidateValue > currentValue) {
      const priorOriginalName = changeBySlot.has(slot)
        ? changeBySlot.get(slot)!.replacedItemName
        : currentTpl?.name;
      nextEquippedSlots[slot] = candidate.instanceId;
      if (slot === 'Weapon') {
        const curOffInstId = nextEquippedSlots['Off-Hand'];
        const curOffInst = curOffInstId
          ? inventoryPool.find((i) => i.instanceId === curOffInstId) ??
            candidateItems.find((i) => i.instanceId === curOffInstId)
          : undefined;
        const curOffTpl = curOffInst ? resolveLootInstanceTemplate(curOffInst) : undefined;
        const candDreadAllowed2H = isDreadnought && isTwoHandedMeleeWeapon(candidateTpl);
        if (
          (!isBerserker && !candDreadAllowed2H && isTwoHandedWeapon(candidateTpl)) ||
          curOffInstId === candidate.instanceId ||
          (curOffTpl && !canPairOffHandWithWeapon(candidateTpl, curOffTpl, ascId))
        ) {
          delete nextEquippedSlots['Off-Hand'];
        }
      }
      changeBySlot.set(slot, {
        slot,
        itemName: candidateTpl.name,
        rarity: candidateTpl.rarity,
        replacedItemName: priorOriginalName,
      });
    }
  }

  const nextClassEquipmentLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
    warrior: { ...(hero.classEquipmentLoadouts?.warrior ?? {}) },
    mage: { ...(hero.classEquipmentLoadouts?.mage ?? {}) },
    rogue: { ...(hero.classEquipmentLoadouts?.rogue ?? {}) },
    warden: { ...(hero.classEquipmentLoadouts?.warden ?? {}) },
    shadowmancer: { ...(hero.classEquipmentLoadouts?.shadowmancer ?? {}) },
    monk: { ...(hero.classEquipmentLoadouts?.monk ?? {}) },
    sword_dancer: { ...(hero.classEquipmentLoadouts?.sword_dancer ?? {}) },
    blood_mage: { ...(hero.classEquipmentLoadouts?.blood_mage ?? {}) },
    exorcist: { ...(hero.classEquipmentLoadouts?.exorcist ?? {}) },
    skald: { ...(hero.classEquipmentLoadouts?.skald ?? {}) },
  };
  nextClassEquipmentLoadouts[hero.archetype] = nextEquippedSlots;

  return {
    nextEquippedSlots,
    nextClassEquipmentLoadouts,
    equippedChanges: Array.from(changeBySlot.values()),
  };
}

export function hasEquippedMythicTemplate(hero: HeroBuildState, templateId: string): boolean {
  const equipped = getEquippedSlotItems(hero);
  return Object.values(equipped).some((entry) => entry?.template.templateId === templateId);
}

export function computeHeroViewDistanceBreakdown(hero: HeroBuildState): {
  gearPct: number;
  torchPct: number;
  potionPct: number;
  wayfarerShrinePct: number;
  torchSecs: number;
  viewPotionSecs: number;
  wayfarerShrineSecs: number;
  totalPct: number;
  multiplier: number;
} {
  let gearPct = 0;
  const equipped = getEquippedSlotItems(hero);
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = equipped[slot];
    if (!entry) continue;
    gearPct += entry.template.baseStats.viewDistanceBonusPct ?? 0;
  }
  const torchSecs = Math.max(0, Math.floor(hero.torchBuffRemainingSec ?? 0));
  const viewPotionSecs = Math.max(0, Math.floor(hero.viewDistanceBuffRemainingSec ?? 0));
  const wayfarerShrineSecs = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'wayfarer');
  const torchPct = torchSecs > 0 ? 3 : 0;
  const potionPct = viewPotionSecs > 0 ? 20 : 0;
  const wayfarerShrinePct = wayfarerShrineSecs > 0 ? 20 : 0;
  const totalPct = gearPct + torchPct + potionPct + wayfarerShrinePct;
  return {
    gearPct,
    torchPct,
    potionPct,
    wayfarerShrinePct,
    torchSecs,
    viewPotionSecs,
    wayfarerShrineSecs,
    totalPct,
    multiplier: 1 + totalPct / 100,
  };
}

export type HeroStatBreakdownSourceKey =
  | 'base'
  | 'gear'
  | 'zodiac'
  | 'astral_web'
  | 'class_lineage'
  | 'stronghold'
  | 'pet'
  | 'shrines_buffs';

export interface HeroStatBreakdownSource {
  key: HeroStatBreakdownSourceKey;
  label: string;
  value: number;
  detail?: string;
}

export type HeroStatLedgerKey =
  | 'hp'
  | 'resource'
  | 'ward'
  | 'atk'
  | 'def'
  | 'mag'
  | 'res'
  | 'spd'
  | 'stancePoise'
  | 'crit'
  | 'critMult'
  | 'viewDistance';

export interface HeroStatLedgerEntry {
  total: number;
  base: number;
  bonus: number;
  sources: HeroStatBreakdownSource[];
  note?: string;
}

export interface HeroComputedTotalStats {
  maxHp: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  ward: number;
  res: number;
  maxResource: number;
  gearResourceBonus: number;
  viewDistanceBonusPct: number;
  critMultiplierPct: number;
  baseClassLevelCritMultBonusPct: number;
  baseClassLevelCritMultUncappedPct: number;
  hybridCappedMythicItems: string[];
  stancePoise: number;
  guardMitigationPct: number;
  staggerResistPct: number;
  viewDistanceMeters: number;
  viewDistanceBaseMeters: number;
  viewDistanceBonusMeters: number;
  isBerserkerNoWard: boolean;
  hasGlassAstralCannon: boolean;
  bloodMageHpCapPct?: number;
  uncappedMaxHp?: number;
  baseProficiencyPct: number;
  maxDamageMitigationPct: number;
  wardMitigationStrengthPct: number;
  zodiacFlat: ZodiacFlatStats;
  weaponRuleBonuses?: WeaponRuleBonuses;
}

export interface HeroStatBreakdownResult {
  totals: HeroComputedTotalStats;
  rows: Record<HeroStatLedgerKey, HeroStatLedgerEntry>;
}

const SOURCE_LABELS: Record<HeroStatBreakdownSourceKey, string> = {
  base: 'Base Class & Level',
  gear: 'Gear, Runes & Affixes',
  zodiac: 'Zodiac Astral Loom (Flat)',
  astral_web: 'Zodiac Astral Loom (Stars & Keystones)',
  class_lineage: 'Class, Lineage & Ascension',
  stronghold: 'Stronghold & Obelisks',
  pet: 'Active Companion Pet',
  shrines_buffs: 'Realm Shrines & Active Buffs',
};

const SOURCE_ORDER: HeroStatBreakdownSourceKey[] = [
  'base',
  'gear',
  'zodiac',
  'class_lineage',
  'astral_web',
  'stronghold',
  'pet',
  'shrines_buffs',
];

function allocateProportionalDelta(
  totalDelta: number,
  weighted: { key: HeroStatBreakdownSourceKey; weight: number }[]
): Record<HeroStatBreakdownSourceKey, number> {
  const result: Record<HeroStatBreakdownSourceKey, number> = {
    base: 0,
    gear: 0,
    zodiac: 0,
    astral_web: 0,
    class_lineage: 0,
    stronghold: 0,
    pet: 0,
    shrines_buffs: 0,
  };
  if (totalDelta === 0) return result;
  const active = weighted.filter((w) => w.weight > 0);
  const weightSum = active.reduce((sum, w) => sum + w.weight, 0);
  if (weightSum <= 0 || active.length === 0) return result;

  const sign = totalDelta < 0 ? -1 : 1;
  const absTotal = Math.abs(totalDelta);
  const shares = active.map((item) => {
    const exact = (absTotal * item.weight) / weightSum;
    const floored = Math.floor(exact);
    return {
      key: item.key,
      floored,
      remainder: exact - floored,
    };
  });

  let remaining = absTotal - shares.reduce((sum, s) => sum + s.floored, 0);
  const sortedByRem = [...shares].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining; i++) {
    sortedByRem[i % sortedByRem.length].floored += 1;
  }
  for (const s of shares) {
    result[s.key] += s.floored * sign;
  }
  return result;
}

function buildLedgerEntry(
  total: number,
  baseVal: number,
  rawBuckets: Partial<Record<HeroStatBreakdownSourceKey, number>>,
  details?: Partial<Record<HeroStatBreakdownSourceKey, string>>,
  note?: string
): HeroStatLedgerEntry {
  const clampedBase = Math.max(0, Math.round(baseVal));
  const sources: HeroStatBreakdownSource[] = [];
  let sumWithoutAdjust = 0;

  for (const key of SOURCE_ORDER) {
    const val = Math.round(rawBuckets[key] ?? 0);
    if (key === 'base' || val !== 0 || Boolean(details?.[key])) {
      sources.push({
        key,
        label: SOURCE_LABELS[key],
        value: val,
        detail: details?.[key],
      });
      sumWithoutAdjust += val;
    }
  }

  // Keep source rows mathematically reconciled with the displayed total
  const diff = total - sumWithoutAdjust;
  if (diff !== 0) {
    const adjustTarget =
      sources.find((s) => s.key !== 'base' && s.value !== 0) ??
      sources.find((s) => s.key === 'base');
    if (adjustTarget) {
      adjustTarget.value += diff;
    }
  }

  const bonus = total - clampedBase;
  return {
    total,
    base: clampedBase,
    bonus,
    sources: sources.filter((s) => s.key === 'base' || s.value !== 0 || Boolean(s.detail)),
    note,
  };
}

export function computeHeroStatBreakdown(
  hero: HeroBuildState,
  forgeExtras?: LocalForgeEndgameSave | null
): HeroStatBreakdownResult {
  const lvBase = ARCHETYPE_TREES[hero.archetype].baseStats;
  const scaledBase = computeArchetypeBaseStatsAtProgression(
    hero.archetype,
    hero.level,
    hero.tier
  );

  const baseHpCore = scaledBase.hp;
  const baseAtkCore = scaledBase.atk;
  const baseMagCore = scaledBase.mag;
  const baseDefCore = scaledBase.def;
  const baseSpdCore = scaledBase.spd;
  const baseCritCore = scaledBase.crit;

  let maxHp = baseHpCore;
  let atk = baseAtkCore;
  let mag = baseMagCore;
  let def = baseDefCore;
  let spd = baseSpdCore;
  let crit = baseCritCore;
  let ward = 0;
  let res = 0;
  let gearResourceBonus = 0;
  let specResBonus = 0;

  // Track exact flat contributions per source
  let gearHpFlat = 0;
  let gearAtkFlat = 0;
  let gearMagFlat = 0;
  let gearDefFlat = 0;
  let gearSpdFlat = 0;
  let gearCritFlat = 0;
  let gearWardFlat = 0;
  let gearResFlat = 0;
  let gearArmourShieldDef = 0;
  let shieldResFlat = 0;
  let dreadnoughtResBonus = 0;
  let dreadnoughtShieldResToWardPct = 0;

  let specHpFlat = 0;
  let specAtkFlat = 0;
  let specMagFlat = 0;
  let specDefFlat = 0;
  let specSpdFlat = 0;
  let specCritFlat = 0;
  let specWardFlat = 0;

  // Equipped Sub-Class Specialisation Passive Stats (Active STRICTLY while equipped)
  const equippedSpec = getEquippedSpecialisation(hero);
  if (equippedSpec) {
    atk += equippedSpec.passiveStats.atk;
    mag += equippedSpec.passiveStats.mag;
    def += equippedSpec.passiveStats.def;
    spd += equippedSpec.passiveStats.spd;
    crit += equippedSpec.passiveStats.crit;
    maxHp += equippedSpec.passiveStats.hpBonus;
    ward += equippedSpec.passiveStats.wardBonus;
    res += equippedSpec.passiveStats.resBonus;
    specResBonus = equippedSpec.passiveStats.resBonus;

    specAtkFlat = equippedSpec.passiveStats.atk;
    specMagFlat = equippedSpec.passiveStats.mag;
    specDefFlat = equippedSpec.passiveStats.def;
    specSpdFlat = equippedSpec.passiveStats.spd;
    specCritFlat = equippedSpec.passiveStats.crit;
    specHpFlat = equippedSpec.passiveStats.hpBonus;
    specWardFlat = equippedSpec.passiveStats.wardBonus;
  }

  // Assignable Slot Equipment (scaled by Fixed Rarity Roll % + Hero Tier/Level + Dual-Wield & Bow/Quiver scaling)
  const equipped = getEquippedSlotItems(hero);
  const dualWieldInfo = getDualWieldStatInfo(hero);
  const hybridCappedMythicItems: string[] = [];
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = equipped[slot];
    if (!entry) continue;
    const itemPolicy = getItemWeaponStatPolicy(entry.template);
    if (itemPolicy?.isHybridCapped) {
      hybridCappedMythicItems.push(entry.template.name);
    }
    const slotMult =
      slot === 'Weapon'
        ? dualWieldInfo.weaponMultiplier
        : slot === 'Off-Hand'
          ? dualWieldInfo.offHandMultiplier
          : 1;
    const explicitRoll =
      entry.instance.rarityRollPct ??
      forgeExtras?.itemRarityRollPcts?.[entry.instance.instanceId];
    const scaled = scaleLootStatsWithMultiplier(entry.template, hero.tier, hero.level, slotMult, {
      instanceId: entry.instance.instanceId,
      explicitRollPct: explicitRoll,
    });
    const ultraAwakenMult = entry.template.isUltraMythic
      ? getUltraMythicPerkMultiplier(
          getUltraMythicAwakeningRank(forgeExtras, entry.template.templateId)
        )
      : 1;
    const itemAtk = Math.round(scaled.atk * ultraAwakenMult);
    const itemMag = Math.round(scaled.mag * ultraAwakenMult);
    const itemDef = Math.round(scaled.def * ultraAwakenMult);
    const itemSpd = Math.round(scaled.spd * ultraAwakenMult);
    const itemCrit = Math.round(scaled.crit * ultraAwakenMult);
    const itemHp = Math.round(scaled.hpBonus * ultraAwakenMult);
    const itemWard = Math.round(scaled.wardBonus * ultraAwakenMult);
    const itemRes = Math.round(
      (scaled.resBonus + (entry.template.mythicMod?.resistancePct ?? 0)) * ultraAwakenMult
    );
    const itemResource = Math.round(scaled.resourceBonus * ultraAwakenMult);

    atk += itemAtk;
    mag += itemMag;
    def += itemDef;
    spd += itemSpd;
    crit += itemCrit;
    maxHp += itemHp;
    ward += itemWard;
    res += itemRes;
    gearResourceBonus += itemResource;

    gearAtkFlat += itemAtk;
    gearMagFlat += itemMag;
    gearDefFlat += itemDef;
    gearSpdFlat += itemSpd;
    gearCritFlat += itemCrit;
    gearHpFlat += itemHp;
    gearWardFlat += itemWard;
    gearResFlat += itemRes;
    if (slot === 'Off-Hand' && isShieldEquipment(entry.template)) {
      shieldResFlat += itemRes;
    }
    if (getArmourPieceProfile(entry.template)) {
      gearArmourShieldDef += itemDef;
    }
  }

  // Socketed Rune Forge Bonuses
  let runeSocketCount = 0;
  let wardRetentionPctTotal = 0;
  if (forgeExtras) {
    const runeBonuses = computeSocketedRuneBonuses(forgeExtras.socketedSlotRunes);
    atk += runeBonuses.atk;
    mag += runeBonuses.mag;
    def += runeBonuses.def;
    spd += runeBonuses.spd;
    crit += runeBonuses.crit;
    maxHp += runeBonuses.hpBonus;
    ward += runeBonuses.wardBonus;
    wardRetentionPctTotal += runeBonuses.wardRetentionPct;
    runeSocketCount = runeBonuses.socketCount;
    gearResourceBonus += runeSocketCount * 6;

    gearAtkFlat += runeBonuses.atk;
    gearMagFlat += runeBonuses.mag;
    gearDefFlat += runeBonuses.def;
    gearSpdFlat += runeBonuses.spd;
    gearCritFlat += runeBonuses.crit;
    gearHpFlat += runeBonuses.hpBonus;
    gearWardFlat += runeBonuses.wardBonus;
  }

  // Procedural Item Affixes (flat additions before lineage/percentage pool; % stats enter additive pool)
  const affixBonuses = computeEquippedAffixBonuses(hero, resolveLootInstanceTemplate);

  const preLineageHp = maxHp + affixBonuses.maxHp;
  const preLineageAtk = atk + affixBonuses.flatWeaponDmg;
  const preLineageMag = mag + affixBonuses.flatSpellDmg;
  const preLineageDef = def;
  const preLineageSpd = spd;
  const preLineageCrit = crit;

  const boosted = applyLineageStatBoosts(hero.archetype, { maxHp, atk, mag, def, spd, crit });
  const lineageHpGain = boosted.maxHp - maxHp;
  const lineageAtkGain = boosted.atk - atk;
  const lineageMagGain = boosted.mag - mag;
  const lineageDefGain = boosted.def - def;
  const lineageSpdGain = boosted.spd - spd;
  const lineageCritGain = boosted.crit - crit;

  // Unified Zodiac Astral Loom (Origins, 12 Real Constellations, Astral Keystones & Horoscopes)
  const loomBonuses = computeAstralLoomBonuses(hero);
  const zodiacFlat = loomBonuses.flat;

  boosted.maxHp += affixBonuses.maxHp + zodiacFlat.hp;
  boosted.atk += affixBonuses.flatWeaponDmg + zodiacFlat.atk;
  boosted.mag += affixBonuses.flatSpellDmg + zodiacFlat.mag;
  boosted.def += zodiacFlat.def;
  boosted.spd += zodiacFlat.spd;
  ward += affixBonuses.maxWard + zodiacFlat.ward;
  res += affixBonuses.statusResistPct + zodiacFlat.res;

  gearAtkFlat += affixBonuses.flatWeaponDmg;
  gearMagFlat += affixBonuses.flatSpellDmg;
  gearHpFlat += affixBonuses.maxHp;
  gearWardFlat += affixBonuses.maxWard;
  gearResFlat += affixBonuses.statusResistPct;

  const prePctHp = boosted.maxHp;
  const prePctAtk = boosted.atk;
  const prePctMag = boosted.mag;
  const prePctDef = boosted.def;
  const prePctSpd = boosted.spd;

  // Source-tagged additive percentage pools
  const pctPools: Record<
    'hp' | 'atk' | 'mag' | 'def' | 'spd' | 'ward' | 'mana',
    Record<HeroStatBreakdownSourceKey, number>
  > = {
    hp: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    atk: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    mag: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    def: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    spd: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    ward: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
    mana: { base: 0, gear: 0, zodiac: 0, astral_web: 0, class_lineage: 0, stronghold: 0, pet: 0, shrines_buffs: 0 },
  };
  const critAdds: Record<HeroStatBreakdownSourceKey, number> = {
    base: 0,
    gear: 0,
    zodiac: 0,
    astral_web: 0,
    class_lineage: 0,
    stronghold: 0,
    pet: 0,
    shrines_buffs: 0,
  };

  const wardBaselineState: { fraction: number; owner: HeroStatBreakdownSourceKey } = {
    fraction: 0,
    owner: 'class_lineage',
  };
  const ensureWardBaseline = (frac: number, owner: HeroStatBreakdownSourceKey) => {
    if (frac > wardBaselineState.fraction) {
      wardBaselineState.fraction = frac;
      wardBaselineState.owner = owner;
    }
  };

  // Active Duelist / Arena Shrine Buffs
  const activeDuelistBuffs = (hero.temporaryDuelistBuffs ?? []).filter((b) => b.remainingSec > 0);
  for (const buff of activeDuelistBuffs) {
    if (buff.stat === 'atk') pctPools.atk.shrines_buffs += buff.pct;
    else if (buff.stat === 'mag') pctPools.mag.shrines_buffs += buff.pct;
    else if (buff.stat === 'def') pctPools.def.shrines_buffs += buff.pct;
    else if (buff.stat === 'spd') pctPools.spd.shrines_buffs += buff.pct;
    else if (buff.stat === 'maxHp') pctPools.hp.shrines_buffs += buff.pct;
    else if (buff.stat === 'crit') critAdds.shrines_buffs += buff.pct;
  }

  // Regional 2-Piece & 4-Piece Set Bonuses + Stronghold Trophy Aura
  if (forgeExtras) {
    const setBonuses = computeEquippedRegionalSets(
      hero,
      resolveLootInstanceTemplate,
      forgeExtras.itemDropBiomes
    );
    pctPools.hp.gear += setBonuses.maxHpPct;
    pctPools.def.gear += setBonuses.defPct;
    pctPools.spd.gear += setBonuses.spdPct;
    wardRetentionPctTotal += setBonuses.wardRetentionPct;
    if (setBonuses.maxWardPct > 0) {
      ensureWardBaseline(0.1, 'gear');
      pctPools.ward.gear += setBonuses.maxWardPct;
    }
    critAdds.gear += setBonuses.critAdd;

    const zoneSetBonuses = computeEquippedZoneSets(
      hero,
      resolveLootInstanceTemplate
    );
    pctPools.atk.gear += zoneSetBonuses.atkPct;
    pctPools.mag.gear += zoneSetBonuses.magPct;
    pctPools.def.gear += zoneSetBonuses.defPct;
    pctPools.spd.gear += zoneSetBonuses.spdPct;
    pctPools.hp.gear += zoneSetBonuses.maxHpPct;
    wardRetentionPctTotal += zoneSetBonuses.wardRetentionPct;
    if (zoneSetBonuses.maxWardPct > 0) {
      ensureWardBaseline(0.1, 'gear');
      pctPools.ward.gear += zoneSetBonuses.maxWardPct;
    }
    critAdds.gear += zoneSetBonuses.critAdd;

    const shBonuses = computeStrongholdBonuses(
      forgeExtras.stronghold,
      hero.defeatedBossIds?.length ?? 0,
      forgeExtras.hadesDefeated
    );
    critAdds.stronghold += shBonuses.trophyCritPct;
    if (shBonuses.trophyMaxWardPct > 0) {
      ensureWardBaseline(0.08, 'stronghold');
      pctPools.ward.stronghold += shBonuses.trophyMaxWardPct;
    }
  }

  // Regional Lore Obelisk permanent passive bonuses
  const obeliskBonuses = computeObeliskPassiveBonuses(hero);
  pctPools.hp.stronghold += obeliskBonuses.maxHpPct;
  pctPools.ward.stronghold += obeliskBonuses.maxWardPct;
  critAdds.stronghold += obeliskBonuses.critPct;

  // Permanent +5% Realm Shrine Blessings
  const realmShrineBonuses = computeActiveRealmShrineBonuses(hero.claimedRealmBlessings);
  pctPools.hp.shrines_buffs += realmShrineBonuses.maxHpPct;
  pctPools.atk.shrines_buffs += realmShrineBonuses.atkPct;
  pctPools.mag.shrines_buffs += realmShrineBonuses.magPct;
  pctPools.def.shrines_buffs += realmShrineBonuses.defPct;
  pctPools.spd.shrines_buffs += realmShrineBonuses.spdPct;
  if (realmShrineBonuses.wardPct > 0) {
    ensureWardBaseline(0.08, 'shrines_buffs');
    pctPools.ward.shrines_buffs += realmShrineBonuses.wardPct;
  }
  critAdds.shrines_buffs += realmShrineBonuses.critChancePct;
  res += realmShrineBonuses.resPct;

  // Shrine of Astral Aegis active buff
  if (getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis') > 0) {
    ensureWardBaseline(0.12, 'shrines_buffs');
    pctPools.ward.shrines_buffs += 25;
    critAdds.shrines_buffs += 15;
  }

  // Affix percentage & trade-off stats + #34 Weapon/Off-Hand Type & Synergy Rules
  const weaponRuleBonuses = computeWeaponRuleBonuses(hero);
  pctPools.spd.gear +=
    affixBonuses.attackCastSpdPct - affixBonuses.spdPctPenalty + weaponRuleBonuses.spdPct;
  pctPools.atk.gear += affixBonuses.atkPctBonus + weaponRuleBonuses.atkPct;
  pctPools.mag.gear += affixBonuses.magPctBonus + weaponRuleBonuses.magPct;
  pctPools.def.gear += weaponRuleBonuses.defPct - affixBonuses.defPctPenalty;
  pctPools.mana.gear += weaponRuleBonuses.maxManaPct;
  pctPools.hp.gear -= affixBonuses.maxHpPctPenalty;
  if (affixBonuses.wardPctBonus > 0) {
    ensureWardBaseline(0.08, 'gear');
    pctPools.ward.gear += affixBonuses.wardPctBonus;
  }
  critAdds.gear += affixBonuses.critChancePct + weaponRuleBonuses.critChancePct;

  // Active Companion Pet Aura (with Shadowmancer Ghost synergy)
  const equippedPet = canHeroUsePets(hero.archetype) ? getPetById(hero.equippedPetId) : undefined;
  const petSynergyMult =
    equippedPet && isShadowmancerGhostSynergy(equippedPet, hero.archetype)
      ? 1 + SHADOWMANCER_GHOST_PET_BUFF_PCT / 100
      : 1;
  if (equippedPet?.auraBuff) {
    const auraPct = Math.round(equippedPet.auraBuff.pct * petSynergyMult);
    if (equippedPet.auraBuff.stat === 'atk') pctPools.atk.pet += auraPct;
    else if (equippedPet.auraBuff.stat === 'mag') pctPools.mag.pet += auraPct;
    else if (equippedPet.auraBuff.stat === 'def') pctPools.def.pet += auraPct;
    else if (equippedPet.auraBuff.stat === 'spd') pctPools.spd.pet += auraPct;
    else if (equippedPet.auraBuff.stat === 'crit') critAdds.pet += auraPct;
  }

  // Tier 10 Class Ascension Stat Modifiers
  const ascId: ClassAscensionId | null =
    hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
  const masteryBonuses = computeAscensionMasteryBonuses(hero, ascId);
  const hasEquippedUltra = (tplId: string) =>
    Object.values(equipped).some((entry) => entry?.template.templateId === tplId);

  if (ascId) {
    switch (ascId) {
      case 'warden_spirit': {
        pctPools.hp.class_lineage += 24;
        pctPools.atk.class_lineage += 18;
        pctPools.mag.class_lineage += 22;
        ensureWardBaseline(0.14, 'class_lineage');
        pctPools.ward.class_lineage += 40;
        break;
      }
      case 'warden_druid': {
        pctPools.hp.class_lineage += 20;
        pctPools.atk.class_lineage += 12;
        pctPools.mag.class_lineage += 12;
        const druidForm: DruidFormId | null = hero.druidForm ?? null;
        const hasChimeraPelt = hasEquippedUltra('ultra_warden_druid');
        if (druidForm === 'bear') {
          pctPools.def.class_lineage += 35;
          pctPools.atk.class_lineage += 15;
          ensureWardBaseline(0.12, 'class_lineage');
          pctPools.ward.class_lineage += 25;
        } else if (druidForm === 'dire_wolf') {
          pctPools.spd.class_lineage += 25;
          pctPools.atk.class_lineage += 18;
          critAdds.class_lineage += 18;
        } else if (druidForm === 'storm_eagle') {
          pctPools.spd.class_lineage += 20;
          pctPools.mag.class_lineage += 20;
        }
        if (hasChimeraPelt) {
          if (druidForm !== 'bear') {
            pctPools.def.class_lineage += 12;
            pctPools.atk.class_lineage += 5;
            ensureWardBaseline(0.12, 'class_lineage');
            pctPools.ward.class_lineage += 9;
          }
          if (druidForm !== 'dire_wolf') {
            pctPools.spd.class_lineage += 9;
            pctPools.atk.class_lineage += 6;
            critAdds.class_lineage += 6;
          }
          if (druidForm !== 'storm_eagle') {
            pctPools.spd.class_lineage += 7;
            pctPools.mag.class_lineage += 7;
          }
        }
        break;
      }
      case 'warrior_dreadnought': {
        pctPools.def.class_lineage += 32;
        pctPools.spd.class_lineage -= dualWieldInfo.isDreadnoughtTwoHandWithShield ? 12 : 6;
        ensureWardBaseline(0.16, 'class_lineage');
        pctPools.ward.class_lineage += 34;
        if (dualWieldInfo.isDreadnoughtShieldEquipped) {
          dreadnoughtResBonus = 25;
          res += dreadnoughtResBonus;
          dreadnoughtShieldResToWardPct = Math.round((shieldResFlat + dreadnoughtResBonus) * 0.3);
          pctPools.ward.class_lineage += dreadnoughtShieldResToWardPct;
          wardRetentionPctTotal += dreadnoughtShieldResToWardPct;
        }
        break;
      }
      case 'warrior_berserker': {
        pctPools.atk.class_lineage += 26;
        critAdds.class_lineage += 8;
        break;
      }
      case 'mage_astral_omnimancer': {
        pctPools.mag.class_lineage += 20;
        pctPools.mana.class_lineage += 20;
        break;
      }
      case 'mage_shadow_weaver': {
        const swHasStaffOrWand =
          isStaffOrWandWeapon(equipped.Weapon?.template) ||
          isStaffOrWandWeapon(equipped['Off-Hand']?.template);
        if (!swHasStaffOrWand) {
          pctPools.spd.class_lineage += 22;
        }
        break;
      }
      case 'rogue_nightblade': {
        pctPools.spd.class_lineage += 14;
        pctPools.atk.class_lineage += 12;
        break;
      }
      case 'rogue_crimson_duelist': {
        if (
          isSwordWeapon(equipped.Weapon?.template) ||
          isSwordWeapon(equipped['Off-Hand']?.template)
        ) {
          pctPools.atk.class_lineage += 26;
          critAdds.class_lineage += 12;
        }
        break;
      }
      case 'shadowmancer_necro_sovereign': {
        pctPools.hp.class_lineage += 20;
        pctPools.mag.class_lineage += 20;
        break;
      }
      case 'shadowmancer_void_channeler': {
        pctPools.mag.class_lineage += 25;
        break;
      }
      case 'monk_eight_limb': {
        pctPools.atk.class_lineage += 20;
        pctPools.spd.class_lineage += 20;
        break;
      }
      case 'monk_astral': {
        pctPools.mag.class_lineage += 40;
        ensureWardBaseline(0.2, 'class_lineage');
        const astralWardBonus =
          (hasEquippedUltra('ultra_monk_astral') ? 105 : 65) +
          (masteryBonuses.mechanicPctByOrder[1] ?? 0);
        pctPools.ward.class_lineage += astralWardBonus;
        break;
      }
      case 'sword_dancer_master_ansei': {
        pctPools.atk.class_lineage += 20;
        pctPools.spd.class_lineage += 18;
        critAdds.class_lineage += 8;
        break;
      }
      case 'sword_dancer_astral': {
        pctPools.mag.class_lineage += 30;
        pctPools.mana.class_lineage += 30;
        break;
      }
      case 'blood_mage_elder':
      case 'blood_mage_crimson_lord': {
        pctPools.mag.class_lineage += 16;
        pctPools.hp.class_lineage += 24;
        pctPools.ward.class_lineage += 20;
        break;
      }
      case 'blood_mage_ward_mage':
      case 'blood_mage_reaver': {
        pctPools.mag.class_lineage += 22;
        pctPools.mana.class_lineage += 28;
        pctPools.ward.class_lineage += 26;
        break;
      }
      case 'skald_harmonic': {
        pctPools.atk.class_lineage += 18;
        pctPools.mag.class_lineage += 26;
        pctPools.spd.class_lineage += 16;
        pctPools.mana.class_lineage += 25;
        pctPools.ward.class_lineage += 22;
        break;
      }
      case 'skald_iron_horn': {
        pctPools.atk.class_lineage += 24;
        pctPools.def.class_lineage += 28;
        pctPools.hp.class_lineage += 26;
        pctPools.ward.class_lineage += 30;
        break;
      }
      default:
        break;
    }
  }
  if (hero.archetype === 'blood_mage') {
    ensureWardBaseline(0.45, 'class_lineage');
  }
  if (!ascId && hero.archetype === 'warden' && hero.druidForm) {
    // Base Warden Shapeshifter also gains active Beast Morph stat bonuses while shifted
    if (hero.druidForm === 'bear') {
      pctPools.def.class_lineage += 35;
      pctPools.atk.class_lineage += 15;
      ensureWardBaseline(0.12, 'class_lineage');
      pctPools.ward.class_lineage += 25;
    } else if (hero.druidForm === 'dire_wolf') {
      pctPools.spd.class_lineage += 25;
      pctPools.atk.class_lineage += 18;
      critAdds.class_lineage += 18;
    } else if (hero.druidForm === 'storm_eagle') {
      pctPools.spd.class_lineage += 20;
      pctPools.mag.class_lineage += 20;
    }
  }

  // Tier 10-15 Stygian Soul-Rift Mastery Nodes
  pctPools.hp.class_lineage += masteryBonuses.hpPct;
  pctPools.atk.class_lineage += masteryBonuses.atkPct;
  pctPools.mag.class_lineage += masteryBonuses.magPct;
  pctPools.def.class_lineage += masteryBonuses.defPct;
  pctPools.spd.class_lineage += masteryBonuses.spdPct;
  if (masteryBonuses.wardPct > 0) {
    ensureWardBaseline(0.1, 'class_lineage');
    pctPools.ward.class_lineage += masteryBonuses.wardPct;
  }
  pctPools.mana.class_lineage += masteryBonuses.manaPct;
  critAdds.class_lineage += masteryBonuses.critBonus;

  // Unified Zodiac Astral Loom Percentage Pools, Keystones & Horoscopes
  const constellationBonuses = {
    ...loomBonuses.pct,
    hasGlassAstralCannon: loomBonuses.hasGlassAstralCannon,
    hasIroncladBastion: loomBonuses.hasIroncladBastion,
    hasAvatarOfTheSwarm: loomBonuses.hasAvatarOfTheSwarm,
    hasHemorrhagicPact: loomBonuses.hasHemorrhagicPact,
    hasAquariusTidalConduit: loomBonuses.hasAquariusTidalConduit,
    activeKeystones: loomBonuses.activeKeystones,
  };
  pctPools.hp.astral_web += constellationBonuses.hpPct;
  pctPools.atk.astral_web += constellationBonuses.atkPct;
  pctPools.mag.astral_web += constellationBonuses.magPct;
  pctPools.def.astral_web += constellationBonuses.defPct;
  pctPools.spd.astral_web += constellationBonuses.spdPct;
  if (constellationBonuses.wardPct > 0) {
    ensureWardBaseline(0.1, 'astral_web');
    pctPools.ward.astral_web += constellationBonuses.wardPct;
  }
  pctPools.mana.astral_web += constellationBonuses.manaPct;
  critAdds.astral_web += constellationBonuses.critAdd;
  res += constellationBonuses.statusResistAdd;

  const sumPool = (p: Record<HeroStatBreakdownSourceKey, number>) =>
    Object.values(p).reduce((s, v) => s + v, 0);
  const capStatPct = (pct: number, cap = 260) => Math.max(-50, Math.min(cap, pct));

  const hpBonusPct = sumPool(pctPools.hp);
  const atkBonusPct = sumPool(pctPools.atk);
  const magBonusPct = sumPool(pctPools.mag);
  const defBonusPct = sumPool(pctPools.def);
  const spdBonusPct = sumPool(pctPools.spd);
  const wardBonusPct = sumPool(pctPools.ward);
  const manaBonusPct = sumPool(pctPools.mana);
  const critAddTotal = sumPool(critAdds);

  boosted.maxHp = Math.round(prePctHp * (1 + capStatPct(hpBonusPct, 260) / 100));
  boosted.atk = Math.round(prePctAtk * (1 + capStatPct(atkBonusPct, 260) / 100));
  boosted.mag = Math.round(prePctMag * (1 + capStatPct(magBonusPct, 260) / 100));
  boosted.def = Math.round(prePctDef * (1 + capStatPct(defBonusPct, 260) / 100));
  boosted.spd = Math.round(prePctSpd * (1 + capStatPct(spdBonusPct, 200) / 100));
  const critSheetCap = ascId === 'rogue_crimson_duelist' ? 175 : 95;
  boosted.crit = Math.min(critSheetCap, boosted.crit + critAddTotal);

  const hpPctBuckets = allocateProportionalDelta(
    boosted.maxHp - prePctHp,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.hp[key] }))
  );
  const atkPctBuckets = allocateProportionalDelta(
    boosted.atk - prePctAtk,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.atk[key] }))
  );
  const magPctBuckets = allocateProportionalDelta(
    boosted.mag - prePctMag,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.mag[key] }))
  );
  const defPctBuckets = allocateProportionalDelta(
    boosted.def - prePctDef,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.def[key] }))
  );
  const spdPctBuckets = allocateProportionalDelta(
    boosted.spd - prePctSpd,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.spd[key] }))
  );

  // Ward baseline + % scaling
  let wardBaselineAdded = 0;
  if (ward === 0 && wardBaselineState.fraction > 0) {
    wardBaselineAdded = Math.round(boosted.maxHp * wardBaselineState.fraction);
    ward = wardBaselineAdded;
  }
  const wardAfterBaseline = ward;
  if (ward > 0 && wardBonusPct !== 0) {
    ward = Math.round(ward * (1 + capStatPct(wardBonusPct, 300) / 100));
  }
  const wardPctDelta = ward - wardAfterBaseline;
  const wardPctBuckets = allocateProportionalDelta(
    wardPctDelta,
    SOURCE_ORDER.map((key) => ({ key, weight: pctPools.ward[key] }))
  );

  // Dreadnought Shield DEF -> ATK conversion
  let dreadnoughtDefToAtkBonus = 0;
  if (ascId === 'warrior_dreadnought' && dualWieldInfo.isDreadnoughtShieldEquipped) {
    const defToAtkRatio = hasEquippedUltra('ultra_warrior_dreadnought') ? 1.25 : 0.72;
    dreadnoughtDefToAtkBonus = Math.round(boosted.def * defToAtkRatio);
    boosted.atk += dreadnoughtDefToAtkBonus;
  }

  // Keystone: Ironclad Bastion (converts Dodge Rating into Armor & Parry)
  let ironcladDefBonus = 0;
  if (constellationBonuses.hasIroncladBastion) {
    const dodgeRating = Math.min(
      90,
      Math.max(0, Math.round(boosted.spd * 0.2)) +
        masteryBonuses.dodgeBonus +
        affixBonuses.dodgeParryPct +
        (getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis') > 0 ? 15 : 0)
    );
    const nextDef = Math.round(boosted.def * (1 + dodgeRating / 100)) + dodgeRating;
    ironcladDefBonus = nextDef - boosted.def;
    boosted.def = nextDef;
  }

  // Keystone: Glass Astral Cannon (caps Max HP at 1 and converts 35% into Max Ward)
  let glassCannonHpDelta = 0;
  let glassCannonWardBonus = 0;
  if (constellationBonuses.hasGlassAstralCannon) {
    const sacrificedHp = Math.max(0, boosted.maxHp - 1);
    const baseW = ward > 0 ? ward : Math.round(boosted.maxHp * 0.15);
    const nextWard = Math.round(baseW * 1.25) + Math.round(sacrificedHp * 0.35);
    glassCannonWardBonus = nextWard - ward;
    ward = nextWard;
    glassCannonHpDelta = 1 - boosted.maxHp;
    boosted.maxHp = 1;
  }

  // Blood Mage Mythic Unique: Heart of the Weeping Martyr caps Max HP at 70% while equipped
  let bloodMageHpCapPct: number | undefined;
  let uncappedMaxHp: number | undefined;
  let martyrHpCapDelta = 0;
  if (
    hero.archetype === 'blood_mage' &&
    !constellationBonuses.hasGlassAstralCannon &&
    hasMythicUniqueEquipped(hero, 'heart_of_the_weeping_martyr')
  ) {
    bloodMageHpCapPct = 70;
    uncappedMaxHp = boosted.maxHp;
    const cappedHp = Math.max(1, Math.round(uncappedMaxHp * 0.7));
    martyrHpCapDelta = cappedHp - boosted.maxHp;
    boosted.maxHp = cappedHp;
  }

  // Hard class/ascension passive overrides: Berserker Warrior is never allowed a Ward
  const isBerserkerNoWard = ascId === 'warrior_berserker' && hero.archetype === 'warrior';
  if (isBerserkerNoWard) {
    ward = 0;
  }

  const MAX_DAMAGE_MITIGATION_CAP_PCT = 65;
  const finalRes = Math.min(MAX_DAMAGE_MITIGATION_CAP_PCT, res);
  const resourceAscMult = 1 + capStatPct(manaBonusPct, 200) / 100;
  const rawMaxResource = computeHeroMaxResourceFromComputed(
    hero,
    boosted,
    gearResourceBonus,
    specResBonus,
    dualWieldInfo
  );
  const maxResource = Math.round(rawMaxResource * resourceAscMult);
  const aquariusMagBonus = constellationBonuses.hasAquariusTidalConduit
    ? Math.max(0, Math.round(maxResource * 0.12))
    : 0;
  if (aquariusMagBonus > 0) {
    boosted.mag += aquariusMagBonus;
  }

  // Stance Poise (Guard & Stagger-Resistance Rating)
  const lineageDef = LINEAGE_PROFICIENCIES[hero.archetype];
  const wardMitigationStrengthPct = Math.round(
    lineageDef.wardPotencyMultiplier * 100 + wardRetentionPctTotal
  );
  const poiseGear = Math.round(gearArmourShieldDef * 0.25);
  let poiseClassSpec =
    (hero.archetype === 'warrior' ? 25 : 0) +
    (ascId === 'warrior_dreadnought' ? 50 : 0) +
    Math.max(0, Math.round((lineageDef.wardPotencyMultiplier - 1) * 100));
  if (hasSpecCombatEffect(hero, 'guard_opening_ward')) poiseClassSpec += 15;
  if (hasSpecCombatEffect(hero, 'guard_thorns')) poiseClassSpec += 20;
  if (hasSpecCombatEffect(hero, 'unyielding_bastion')) poiseClassSpec += 25;
  const poiseAstralWeb = Math.round(constellationBonuses.parryBlockAdd * 2);
  const poiseShrines = Math.round(realmShrineBonuses.mitigationPct * 2);
  const stancePoise = 100 + poiseGear + poiseClassSpec + poiseAstralWeb + poiseShrines;
  const guardMitigationPct = Math.min(
    MAX_DAMAGE_MITIGATION_CAP_PCT,
    computeGuardDefenseScaling(
      def,
      hero.tier,
      lineageDef.wardPotencyMultiplier,
      MAX_DAMAGE_MITIGATION_CAP_PCT
    ).totalGuardMitPct + weaponRuleBonuses.blockGuardMitigationPct
  );
  const staggerResistPct = Math.min(75, Math.round(((stancePoise - 100) / (stancePoise + 100)) * 100));

  // Critical Multiplier (%)
  // Base 150% + Base Class & Level bonus STRICTLY CAPPED at +10% (max 160% from base class & level)
  const baseClassLevelCrit = computeBaseClassLevelCritMultBonusPct(hero.archetype, hero.level);
  const baseCritMultPct = BASE_CRIT_MULTIPLIER_PCT + baseClassLevelCrit.cappedPct;
  const rawAffixCritMult = Math.round(affixBonuses.critMultPct + weaponRuleBonuses.critDmgPct);
  const rawShrineCritMult = Math.round(realmShrineBonuses.critDmgPct);
  const rawWebCritMult = Math.round(constellationBonuses.critMultPct);
  const rawPoolCritMult = rawAffixCritMult + rawShrineCritMult + rawWebCritMult;
  const cappedPoolCritMult = Math.min(120, rawPoolCritMult);
  const poolCritBuckets = allocateProportionalDelta(cappedPoolCritMult, [
    { key: 'gear', weight: rawAffixCritMult },
    { key: 'astral_web', weight: rawWebCritMult },
    { key: 'shrines_buffs', weight: rawShrineCritMult },
  ]);
  let specAscCritMultPct = 0;
  if (hasSpecCombatEffect(hero, 'boss_bane')) specAscCritMultPct += 12;
  if (hasSpecCombatEffect(hero, 'crit_pack_frenzy')) specAscCritMultPct += 15;
  if (hasSpecCombatEffect(hero, 'crit_echo')) {
    specAscCritMultPct += Math.round(baseCritMultPct * 0.15);
  }
  if (
    ascId === 'rogue_crimson_duelist' &&
    (isSwordWeapon(equipped.Weapon?.template) || isSwordWeapon(equipped['Off-Hand']?.template))
  ) {
    specAscCritMultPct += 45;
  }
  if (ascId === 'sword_dancer_astral') specAscCritMultPct += 50;
  const critMultiplierPct = baseCritMultPct + cappedPoolCritMult + specAscCritMultPct;

  // View Distance (meters; 2.5m per overworld sight tile)
  const VIEW_METERS_PER_TILE = 2.5;
  const baseTileRadius = hero.archetype === 'rogue' || hero.archetype === 'warden' ? 8.2 : 7.2;
  const viewBreakdown = computeHeroViewDistanceBreakdown(hero);
  const viewDistanceBaseMeters = Math.round(baseTileRadius * VIEW_METERS_PER_TILE);
  const viewDistanceMeters = Math.round(baseTileRadius * viewBreakdown.multiplier * VIEW_METERS_PER_TILE);
  const viewDistanceBonusMeters = Math.max(0, viewDistanceMeters - viewDistanceBaseMeters);
  const viewShrineBuffPct =
    viewBreakdown.torchPct + viewBreakdown.potionPct + viewBreakdown.wayfarerShrinePct;
  const viewBuckets = allocateProportionalDelta(viewDistanceBonusMeters, [
    { key: 'gear', weight: viewBreakdown.gearPct },
    { key: 'shrines_buffs', weight: viewShrineBuffPct },
  ]);

  // Resource source decomposition
  const resourceBuckets: Partial<Record<HeroStatBreakdownSourceKey, number>> = {};
  let resourceBaseVal = 0;
  const isBloodWardMage =
    hero.archetype === 'blood_mage' &&
    (ascId === 'blood_mage_ward_mage' || ascId === 'blood_mage_reaver');
  if (hero.archetype === 'blood_mage' && !isBloodWardMage) {
    resourceBaseVal = baseHpCore;
    resourceBuckets.base = baseHpCore;
    resourceBuckets.gear = gearHpFlat + hpPctBuckets.gear;
    resourceBuckets.zodiac = zodiacFlat.hp;
    resourceBuckets.class_lineage = specHpFlat + lineageHpGain + hpPctBuckets.class_lineage;
    resourceBuckets.astral_web = hpPctBuckets.astral_web + glassCannonHpDelta;
    resourceBuckets.stronghold = hpPctBuckets.stronghold;
    resourceBuckets.pet = hpPctBuckets.pet;
    resourceBuckets.shrines_buffs = hpPctBuckets.shrines_buffs;
  } else if (hero.archetype === 'rogue') {
    const tierCharges = Math.floor(Math.max(0, hero.tier - 1) / 3);
    const hasXbow = isCrossbowWeapon(dualWieldInfo.mainHandTemplate);
    const gearCharges =
      Math.floor(gearResourceBonus / 55) +
      dualWieldInfo.bowQuiverChargeBonus +
      (hasXbow ? (hero.tier >= 5 ? 2 : 1) : 0);
    const specCharges = specResBonus >= 4 ? 1 : 0;
    const basePoolCharges = 5 + tierCharges;
    resourceBaseVal = basePoolCharges;
    const manaDelta = maxResource - rawMaxResource;
    const manaPctAlloc = allocateProportionalDelta(
      manaDelta,
      SOURCE_ORDER.map((key) => ({ key, weight: pctPools.mana[key] }))
    );
    resourceBuckets.base = basePoolCharges;
    resourceBuckets.gear = gearCharges + manaPctAlloc.gear;
    resourceBuckets.class_lineage = specCharges + manaPctAlloc.class_lineage;
    resourceBuckets.astral_web = manaPctAlloc.astral_web;
  } else {
    const baseStatsOnly = {
      maxHp: baseHpCore,
      atk: baseAtkCore,
      mag: baseMagCore,
      def: baseDefCore,
      spd: baseSpdCore,
    };
    const baseResOnly = computeHeroMaxResourceFromComputed(
      hero,
      baseStatsOnly,
      0,
      0,
      {
        ...dualWieldInfo,
        isBowPairedWithQuiver: false,
        bowQuiverChargeBonus: 0,
      }
    );
    resourceBaseVal = baseResOnly;
    const nonBaseRawDelta = Math.max(0, rawMaxResource - baseResOnly);
    const bowQuiverFlatBonus = dualWieldInfo.isBowPairedWithQuiver
      ? 10 + dualWieldInfo.bowQuiverChargeBonus * 6
      : 0;
    const gearResWeight =
      Math.max(0, gearResourceBonus) +
      bowQuiverFlatBonus +
      Math.max(0, gearMagFlat * 0.35 + gearAtkFlat * 0.2 + gearDefFlat * 0.25 + gearSpdFlat * 0.3);
    const classResWeight =
      Math.max(0, specResBonus) +
      Math.max(
        0,
        lineageMagGain * 0.35 +
          lineageAtkGain * 0.2 +
          lineageDefGain * 0.25 +
          lineageSpdGain * 0.3 +
          specMagFlat * 0.3 +
          specSpdFlat * 0.3
      );
    const zodiacResWeight = Math.max(
      0,
      zodiacFlat.mag * 0.35 + zodiacFlat.atk * 0.2 + zodiacFlat.def * 0.25 + zodiacFlat.spd * 0.3
    );
    const rawAlloc = allocateProportionalDelta(nonBaseRawDelta, [
      { key: 'gear', weight: gearResWeight },
      { key: 'zodiac', weight: zodiacResWeight },
      { key: 'class_lineage', weight: classResWeight },
      { key: 'astral_web', weight: Math.max(0, (pctPools.mag.astral_web + pctPools.spd.astral_web) * 2) },
      { key: 'stronghold', weight: Math.max(0, strongholdHpWeight(pctPools)) },
      { key: 'pet', weight: Math.max(0, (pctPools.atk.pet + pctPools.mag.pet + pctPools.def.pet + pctPools.spd.pet) * 2) },
      { key: 'shrines_buffs', weight: Math.max(0, (pctPools.atk.shrines_buffs + pctPools.mag.shrines_buffs + pctPools.def.shrines_buffs + pctPools.spd.shrines_buffs) * 2) },
    ]);
    const manaPctAlloc = allocateProportionalDelta(
      maxResource - rawMaxResource,
      SOURCE_ORDER.map((key) => ({ key, weight: pctPools.mana[key] }))
    );
    resourceBuckets.base = baseResOnly;
    resourceBuckets.gear = rawAlloc.gear + manaPctAlloc.gear;
    resourceBuckets.zodiac = rawAlloc.zodiac + manaPctAlloc.zodiac;
    resourceBuckets.class_lineage = rawAlloc.class_lineage + manaPctAlloc.class_lineage;
    resourceBuckets.astral_web = rawAlloc.astral_web + manaPctAlloc.astral_web;
    resourceBuckets.stronghold = rawAlloc.stronghold + manaPctAlloc.stronghold;
    resourceBuckets.pet = rawAlloc.pet + manaPctAlloc.pet;
    resourceBuckets.shrines_buffs = rawAlloc.shrines_buffs + manaPctAlloc.shrines_buffs;
  }

  // Ward buckets
  const wardBuckets: Partial<Record<HeroStatBreakdownSourceKey, number>> = {};
  if (!isBerserkerNoWard) {
    wardBuckets.base = 0;
    wardBuckets.gear =
      gearWardFlat +
      (wardBaselineState.owner === 'gear' ? wardBaselineAdded : 0) +
      wardPctBuckets.gear;
    wardBuckets.zodiac = zodiacFlat.ward;
    wardBuckets.class_lineage =
      specWardFlat +
      (wardBaselineState.owner === 'class_lineage' ? wardBaselineAdded : 0) +
      wardPctBuckets.class_lineage;
    wardBuckets.astral_web =
      (wardBaselineState.owner === 'astral_web' ? wardBaselineAdded : 0) +
      wardPctBuckets.astral_web +
      glassCannonWardBonus;
    wardBuckets.stronghold =
      (wardBaselineState.owner === 'stronghold' ? wardBaselineAdded : 0) + wardPctBuckets.stronghold;
    wardBuckets.shrines_buffs =
      (wardBaselineState.owner === 'shrines_buffs' ? wardBaselineAdded : 0) + wardPctBuckets.shrines_buffs;
  }

  const archTitle = ARCHETYPE_TREES[hero.archetype].title;
  const formatGrowthDetail = (lv1Val: number, perLv: number, tierMult: number, unit = '') =>
    `${archTitle} Lv.${hero.level} (${lv1Val}${unit} Lv.1 + ${perLv}${unit}/lv · Tier ×${tierMult.toFixed(2)})`;

  const rows: Record<HeroStatLedgerKey, HeroStatLedgerEntry> = {
    hp: buildLedgerEntry(
      boosted.maxHp,
      baseHpCore,
      {
        base: baseHpCore,
        gear: gearHpFlat + hpPctBuckets.gear + martyrHpCapDelta,
        zodiac: zodiacFlat.hp,
        class_lineage: specHpFlat + lineageHpGain + hpPctBuckets.class_lineage,
        astral_web: hpPctBuckets.astral_web + glassCannonHpDelta,
        stronghold: hpPctBuckets.stronghold,
        pet: hpPctBuckets.pet,
        shrines_buffs: hpPctBuckets.shrines_buffs,
      },
      {
        base: formatGrowthDetail(lvBase.hp, scaledBase.growth.hp, scaledBase.tierMult),
      },
      constellationBonuses.hasGlassAstralCannon
        ? 'Glass Astral Cannon locks Max HP at 1 and converts 35% of sacrificed HP into Max Ward.'
        : bloodMageHpCapPct === 70 && uncappedMaxHp
          ? `Heart of the Weeping Martyr caps Blood Mage Max HP at 70% (${boosted.maxHp.toLocaleString()} / ${uncappedMaxHp.toLocaleString()}).`
          : preLineageHp === 0
            ? undefined
            : undefined
    ),
    resource: buildLedgerEntry(maxResource, resourceBaseVal, resourceBuckets),
    ward: buildLedgerEntry(
      ward,
      0,
      isBerserkerNoWard ? { base: 0 } : wardBuckets,
      undefined,
      isBerserkerNoWard
        ? 'Berserker Warrior Ascension forbids protective Ward in exchange for +18% ATK and Frenzy Cleaves.'
        : undefined
    ),
    atk: buildLedgerEntry(
      boosted.atk,
      baseAtkCore,
      {
        base: baseAtkCore,
        gear: gearAtkFlat + atkPctBuckets.gear,
        zodiac: zodiacFlat.atk,
        class_lineage:
          specAtkFlat + lineageAtkGain + atkPctBuckets.class_lineage + dreadnoughtDefToAtkBonus,
        astral_web: atkPctBuckets.astral_web,
        stronghold: atkPctBuckets.stronghold,
        pet: atkPctBuckets.pet,
        shrines_buffs: atkPctBuckets.shrines_buffs,
      },
      {
        base: formatGrowthDetail(lvBase.atk, scaledBase.growth.atk, scaledBase.tierMult),
      }
    ),
    def: buildLedgerEntry(
      boosted.def,
      baseDefCore,
      {
        base: baseDefCore,
        gear: gearDefFlat + defPctBuckets.gear,
        zodiac: zodiacFlat.def,
        class_lineage: specDefFlat + lineageDefGain + defPctBuckets.class_lineage,
        astral_web: defPctBuckets.astral_web + ironcladDefBonus,
        stronghold: defPctBuckets.stronghold,
        pet: defPctBuckets.pet,
        shrines_buffs: defPctBuckets.shrines_buffs,
      },
      {
        base: formatGrowthDetail(lvBase.def, scaledBase.growth.def, scaledBase.tierMult),
      }
    ),
    mag: buildLedgerEntry(
      boosted.mag,
      baseMagCore,
      {
        base: baseMagCore,
        gear: gearMagFlat + magPctBuckets.gear,
        zodiac: zodiacFlat.mag,
        class_lineage: specMagFlat + lineageMagGain + magPctBuckets.class_lineage,
        astral_web: magPctBuckets.astral_web + aquariusMagBonus,
        stronghold: magPctBuckets.stronghold,
        pet: magPctBuckets.pet,
        shrines_buffs: magPctBuckets.shrines_buffs,
      },
      {
        base: formatGrowthDetail(lvBase.mag, scaledBase.growth.mag, scaledBase.tierMult),
      }
    ),
    res: buildLedgerEntry(
      finalRes,
      0,
      {
        base: 0,
        gear: gearResFlat,
        zodiac: zodiacFlat.res,
        class_lineage: specResBonus + dreadnoughtResBonus,
        astral_web: constellationBonuses.statusResistAdd,
        shrines_buffs: realmShrineBonuses.resPct,
      },
      undefined,
      res > MAX_DAMAGE_MITIGATION_CAP_PCT
        ? `Uncapped total ${res}% (capped at ${MAX_DAMAGE_MITIGATION_CAP_PCT}% maximum Damage Mitigation).`
        : dreadnoughtShieldResToWardPct > 0
          ? `Dreadnought Shield Posture grants +${dreadnoughtResBonus}% RES and converts 25% of Shield RES into +${dreadnoughtShieldResToWardPct}% Ward strength.`
          : undefined
    ),
    spd: buildLedgerEntry(
      boosted.spd,
      baseSpdCore,
      {
        base: baseSpdCore,
        gear: gearSpdFlat + spdPctBuckets.gear,
        zodiac: zodiacFlat.spd,
        class_lineage: specSpdFlat + lineageSpdGain + spdPctBuckets.class_lineage,
        astral_web: spdPctBuckets.astral_web,
        stronghold: spdPctBuckets.stronghold,
        pet: spdPctBuckets.pet,
        shrines_buffs: spdPctBuckets.shrines_buffs,
      },
      {
        base: formatGrowthDetail(lvBase.spd, scaledBase.growth.spd, scaledBase.spdTierMult),
      }
    ),
    stancePoise: buildLedgerEntry(stancePoise, 100, {
      base: 100,
      gear: poiseGear,
      class_lineage: poiseClassSpec,
      astral_web: poiseAstralWeb,
      shrines_buffs: poiseShrines,
    }),
    crit: buildLedgerEntry(
      boosted.crit,
      baseCritCore,
      {
        base: baseCritCore,
        gear: gearCritFlat + critAdds.gear,
        class_lineage: specCritFlat + lineageCritGain + critAdds.class_lineage,
        astral_web: critAdds.astral_web,
        stronghold: critAdds.stronghold,
        pet: critAdds.pet,
        shrines_buffs: critAdds.shrines_buffs,
      },
      {
        base: `${archTitle} Lv.${hero.level} (${lvBase.crit}% Lv.1 + ${(
          scaledBase.growth.critPerLevel * 100
        ).toFixed(0)}% per 100 lv, cap 30%)`,
      },
      ascId === 'rogue_crimson_duelist'
        ? 'Crimson Duelist allows Crit Chance above 100% (up to 145%) so excess Crit triggers guaranteed 75% Double-Strikes.'
        : preLineageCrit + critAddTotal > 95
          ? 'Capped at 95% maximum Critical Hit Chance.'
          : undefined
    ),
    critMult: buildLedgerEntry(
      critMultiplierPct,
      baseCritMultPct,
      {
        base: baseCritMultPct,
        gear: poolCritBuckets.gear,
        class_lineage: specAscCritMultPct,
        astral_web: poolCritBuckets.astral_web,
        shrines_buffs: poolCritBuckets.shrines_buffs,
      },
      {
        base: `${BASE_CRIT_MULTIPLIER_PCT}% Base + ${baseClassLevelCrit.cappedPct}% Class/Lv (${
          baseClassLevelCrit.isCapped
            ? `Capped at +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% max · uncapped +${baseClassLevelCrit.uncappedPct}%`
            : `Max +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% cap`
        })`,
      },
      baseClassLevelCrit.isCapped
        ? `Base Class & Level Crit Multiplier bonus is capped at +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% (160% base max). Additional bonuses come from Gear/Affixes, Astral Web, Stronghold, Shrines, Pets & Ascensions.`
        : `Base Class & Level Crit Multiplier bonus scales up to a strict +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% cap (160% base max); bonuses beyond +10% come from Gear/Affixes, Astral Web, Stronghold, Shrines, Pets & Ascensions.`
    ),
    viewDistance: buildLedgerEntry(viewDistanceMeters, viewDistanceBaseMeters, {
      base: viewDistanceBaseMeters,
      gear: viewBuckets.gear,
      shrines_buffs: viewBuckets.shrines_buffs,
    }),
  };

  void preLineageAtk;
  void preLineageMag;
  void preLineageDef;
  void preLineageSpd;

  return {
    totals: {
      ...boosted,
      ward,
      res: finalRes,
      maxResource,
      gearResourceBonus,
      viewDistanceBonusPct: viewBreakdown.totalPct,
      critMultiplierPct,
      baseClassLevelCritMultBonusPct: baseClassLevelCrit.cappedPct,
      baseClassLevelCritMultUncappedPct: baseClassLevelCrit.uncappedPct,
      hybridCappedMythicItems,
      stancePoise,
      guardMitigationPct,
      staggerResistPct,
      viewDistanceMeters,
      viewDistanceBaseMeters,
      viewDistanceBonusMeters,
      isBerserkerNoWard,
      hasGlassAstralCannon: Boolean(constellationBonuses.hasGlassAstralCannon),
      bloodMageHpCapPct,
      uncappedMaxHp,
      baseProficiencyPct: 25,
      maxDamageMitigationPct: MAX_DAMAGE_MITIGATION_CAP_PCT,
      wardMitigationStrengthPct,
      zodiacFlat,
      weaponRuleBonuses,
    },
    rows,
  };
}

function strongholdHpWeight(
  pools: Record<
    'hp' | 'atk' | 'mag' | 'def' | 'spd' | 'ward' | 'mana',
    Record<HeroStatBreakdownSourceKey, number>
  >
): number {
  return (pools.hp.stronghold + pools.ward.stronghold) * 1.5;
}

export function computeHeroTotalStats(
  hero: HeroBuildState,
  forgeExtras?: LocalForgeEndgameSave | null
): HeroComputedTotalStats {
  return computeHeroStatBreakdown(hero, forgeExtras).totals;
}

function computeHeroMaxResourceFromComputed(
  hero: HeroBuildState,
  boosted: { maxHp: number; atk: number; mag: number; def: number; spd: number },
  gearResourceBonus: number,
  specResBonus: number,
  dualWieldInfo: DualWieldStatInfo
): number {
  const tierDelta = Math.max(0, hero.tier - 1);
  const lvlDelta = Math.max(0, hero.level - 1);
  const bowQuiverFlatBonus = dualWieldInfo.isBowPairedWithQuiver
    ? 10 + dualWieldInfo.bowQuiverChargeBonus * 6
    : 0;

  switch (hero.archetype) {
    case 'blood_mage': {
      const asc = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
      if (asc === 'blood_mage_ward_mage' || asc === 'blood_mage_reaver') {
        return Math.round(
          90 + tierDelta * 16 + lvlDelta * 1.2 + boosted.mag * 0.48 + gearResourceBonus * 1.05 + specResBonus * 0.75
        );
      }
      return boosted.maxHp;
    }
    case 'rogue': {
      const hasXbow = isCrossbowWeapon(dualWieldInfo.mainHandTemplate);
      const tierCharges = Math.floor(tierDelta / 3);
      const gearCharges = Math.floor(gearResourceBonus / 55);
      const quiverCharges = dualWieldInfo.bowQuiverChargeBonus;
      const xbowCharges = hasXbow ? (hero.tier >= 5 ? 2 : 1) : 0;
      const specCharges = specResBonus >= 4 ? 1 : 0;
      return Math.min(18, 5 + tierCharges + gearCharges + quiverCharges + xbowCharges + specCharges);
    }
    case 'mage':
      return Math.round(
        90 + tierDelta * 18 + lvlDelta * 1.4 + boosted.mag * 0.55 + gearResourceBonus * 1.15 + specResBonus * 0.8
      );
    case 'shadowmancer':
      return Math.round(
        78 +
          tierDelta * 14 +
          lvlDelta * 1.1 +
          boosted.mag * 0.38 +
          boosted.atk * 0.18 +
          gearResourceBonus * 1.0 +
          specResBonus * 0.7
      );
    case 'warden':
      return Math.round(
        78 +
          tierDelta * 14 +
          lvlDelta * 1.1 +
          boosted.mag * 0.35 +
          boosted.maxHp * 0.03 +
          gearResourceBonus * 1.0 +
          specResBonus * 0.7 +
          bowQuiverFlatBonus
      );
    case 'sword_dancer':
      return Math.round(
        72 +
          tierDelta * 13 +
          lvlDelta * 1.0 +
          boosted.mag * 0.3 +
          boosted.spd * 0.32 +
          gearResourceBonus * 0.95 +
          specResBonus * 0.65 +
          bowQuiverFlatBonus
      );
    case 'warrior':
      return Math.round(
        70 +
          tierDelta * 12 +
          lvlDelta * 0.9 +
          boosted.def * 0.38 +
          boosted.atk * 0.25 +
          gearResourceBonus * 0.85 +
          specResBonus * 0.65 +
          bowQuiverFlatBonus
      );
    case 'monk':
      return Math.round(
        76 +
          tierDelta * 13 +
          lvlDelta * 0.95 +
          boosted.spd * 0.4 +
          boosted.mag * 0.28 +
          gearResourceBonus * 0.9 +
          specResBonus * 0.7
      );
    case 'exorcist':
      return Math.round(
        88 +
          tierDelta * 16 +
          lvlDelta * 1.25 +
          boosted.mag * 0.45 +
          gearResourceBonus * 1.05 +
          specResBonus * 0.75 +
          bowQuiverFlatBonus
      );
    case 'skald':
      return Math.round(
        84 +
          tierDelta * 14 +
          lvlDelta * 1.05 +
          boosted.atk * 0.25 +
          boosted.mag * 0.28 +
          gearResourceBonus * 0.95 +
          specResBonus * 0.7 +
          bowQuiverFlatBonus
      );
  }
  return 100;
}

export function getHeroMaxResource(
  hero: HeroBuildState,
  forgeExtras?: LocalForgeEndgameSave | null
): number {
  return computeHeroTotalStats(hero, forgeExtras).maxResource;
}

export function createStarterInventory(): {
  lootInventory: LootItemInstance[];
  equippedSlots: Partial<Record<EquipmentSlot, string>>;
} {
  const starterTemplates = [
    'basic_copper_khopesh',   // 0: Equipped Warrior 1H Weapon
    'std_bronze_cleaver',     // 1: Unequipped Warrior 1H Weapon upgrade (Dual-Wield ready!)
    'basic_reed_buckler',     // 2: Equipped Warrior/Rogue/Warden Off-Hand
    'basic_leather_cap',      // 3: Equipped Universal Helmet
    'basic_linen_cuirass',    // 4: Equipped Universal Armor
    'basic_linen_greaves',    // 5: Equipped Universal Legs
    'basic_rawhide_sandals',  // 6: Equipped Universal Feet
    'basic_clay_seal',        // 7: Equipped Universal Amulet
    'std_lapis_scarab',       // 8: Unequipped Universal Amulet upgrade
    'basic_cedar_wand',       // 9: Unequipped Mage 1H Weapon
    'basic_flint_dirk',       // 10: Unequipped Rogue 1H Weapon
    'basic_oak_totem_staff',  // 11: Unequipped Warden 2H Weapon
    'basic_umbral_dirk',      // 12: Unequipped Shadowmancer 1H Weapon
    'weapon_firepike',        // 13: Unequipped 2H Firepike (+10% View Distance)
    'basic_iron_shortsword',  // 14: Universal 1H Side-Blade for Dual-Wielding on any class
    'basic_ash_quarterstaff', // 15: Monk 2H Quarterstaff (+25% Monk Proficiency, locks Off-Hand)
    'basic_hunter_bow',       // 16: Rogue Primary 1H Bow (+25% Rogue Proficiency, pairs with Quiver)
    'basic_leather_quiver',   // 17: Off-Hand Quiver (+Bow Synergy)
    'basic_light_crossbow',   // 18: 2H Crossbow (Bolt DoT Synergy, no Quiver needed)
  ];
  const now = Date.now();
  const lootInventory: LootItemInstance[] = starterTemplates.map((templateId, idx) => ({
    instanceId: `starter-${idx}-${templateId}`,
    templateId,
    acquiredAtTurnOrTime: now + idx,
  }));

  const equippedSlots: Partial<Record<EquipmentSlot, string>> = {
    Weapon: lootInventory[0].instanceId,
    'Off-Hand': lootInventory[2].instanceId,
    Helmet: lootInventory[3].instanceId,
    Armor: lootInventory[4].instanceId,
    Legs: lootInventory[5].instanceId,
    Feet: lootInventory[6].instanceId,
    Amulet: lootInventory[7].instanceId,
  };

  return { lootInventory, equippedSlots };
}

export function rollMythicCollectibleDrop(
  now = Date.now(),
  rateMultiplier = 1,
  heroArchetype?: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): LootItemInstance | null {
  if (Math.random() >= MYTHIC_COLLECTIBLE_DROP_RATE * Math.max(0, rateMultiplier)) return null;
  const pool = heroArchetype
    ? MYTHIC_COLLECTIBLES_POOL.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
    : MYTHIC_COLLECTIBLES_POOL;
  if (pool.length === 0) return null;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (!picked) return null;
  const instId = `ornate-col-${now}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    instanceId: instId,
    templateId: picked.templateId,
    rarity: 'Ornate',
    rarityRollPct: rollRarityRollPct('Ornate'),
    affixes: rollProceduralAffixesForItem(picked, 'Ornate', picked.minTier ?? 7, instId),
    acquiredAtTurnOrTime: now,
  };
}

export const ULTRA_MYTHIC_DROP_RATE = DROP_RARITY_CASCADE_PROBABILITIES.ultra_mythic; // 1 in 4,000 (0.00025) — Raids+ only

export function getUltraMythicPool(): LootItemTemplate[] {
  return ULTRA_MYTHIC_ROSTER_16;
}

/**
 * Single unified loot resolution entry point bound to Pangaea's complete template
 * catalog, per-encounter drop tables, and class usability rules.
 */
export function resolveEncounterLoot(ctx: EncounterLootContext): UnifiedLootResolution {
  return resolveUnifiedEncounterLoot(ctx, {
    allTemplates: EQUIPMENT_LOOT_POOL,
    templateMap: LOOT_TEMPLATE_MAP,
    mobLootTables: MOB_LOOT_TABLES,
    raidGearPool: TIER_5_TO_10_RAID_GEAR_POOL,
    tier6To10Pool: TIER_6_TO_10_LOOT_POOL,
    dungeonGearPool: STONEHENGE_DUNGEON_LOOT_POOL,
    isItemUsableByClass,
    hasNativeClassAffinity,
  });
}

export function getEnemyEncounterLootPools(enemy: {
  id: string;
  tier: number;
  isBoss: boolean;
  biome?: BiomeId;
  isRaid?: boolean;
  isRealmBoss?: boolean;
}): ResolvedEncounterDropPools & { tier: EnemyLootTier } {
  const ctx: EncounterLootContext = {
    enemyId: enemy.id,
    enemyTier: enemy.tier,
    isBoss: enemy.isBoss,
    isRaid: enemy.isRaid,
    isRealmBoss: enemy.isRealmBoss,
    dropBiome: enemy.biome,
  };
  const tier = classifyEnemyLootTier(ctx);
  const pools = resolveEncounterDropPools(ctx, tier, {
    allTemplates: EQUIPMENT_LOOT_POOL,
    templateMap: LOOT_TEMPLATE_MAP,
    mobLootTables: MOB_LOOT_TABLES,
    raidGearPool: TIER_5_TO_10_RAID_GEAR_POOL,
    tier6To10Pool: TIER_6_TO_10_LOOT_POOL,
    dungeonGearPool: STONEHENGE_DUNGEON_LOOT_POOL,
    isItemUsableByClass,
    hasNativeClassAffinity,
  });
  return { ...pools, tier };
}

export function rollRosterMythicDrop(
  enemyTier: number,
  now = Date.now(),
  rateMultiplier = 1,
  heroArchetype?: ArchetypeId,
  biome?: BiomeId,
  enemyId?: string,
  _dungeonTheme?: string,
  ascensionId?: ClassAscensionId | null
): LootItemInstance | null {
  if (!enemyId) return null;
  if (Math.random() >= DROP_RARITY_CASCADE_PROBABILITIES.mythic * Math.max(0, rateMultiplier)) {
    return null;
  }
  const pools = resolveEncounterDropPools(
    {
      enemyId,
      enemyTier,
      isBoss: true,
      dropBiome: biome,
      heroArchetype,
      ascensionId,
    },
    'boss',
    {
      allTemplates: EQUIPMENT_LOOT_POOL,
      templateMap: LOOT_TEMPLATE_MAP,
      mobLootTables: MOB_LOOT_TABLES,
      raidGearPool: TIER_5_TO_10_RAID_GEAR_POOL,
      tier6To10Pool: TIER_6_TO_10_LOOT_POOL,
      dungeonGearPool: STONEHENGE_DUNGEON_LOOT_POOL,
      isItemUsableByClass,
      hasNativeClassAffinity,
    }
  );
  const eligible = heroArchetype
    ? pools.mythicPool.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
    : pools.mythicPool;
  const finalPool = eligible.length > 0 ? eligible : pools.mythicPool;
  if (finalPool.length === 0) return null;

  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  if (!picked) return null;
  const instId = `mythic-${now}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    instanceId: instId,
    templateId: picked.templateId,
    rarity: 'Mythic',
    rarityRollPct: 800,
    dropBiome: biome,
    affixes: rollProceduralAffixesForItem(picked, 'Mythic', enemyTier, instId),
    acquiredAtTurnOrTime: now,
  };
}

export function rollUltraMythicDrop(
  now = Date.now(),
  rateMultiplier = 1,
  heroArchetype?: ArchetypeId,
  enemyTier = 10,
  ascensionId?: ClassAscensionId | null,
  enemyId?: string
): LootItemInstance | null {
  if (!enemyId) return null;
  if (Math.random() >= ULTRA_MYTHIC_DROP_RATE * Math.max(0, rateMultiplier)) return null;
  const pools = resolveEncounterDropPools(
    {
      enemyId,
      enemyTier,
      isBoss: true,
      isRaid: true,
      heroArchetype,
      ascensionId,
    },
    'realm_boss_or_raid',
    {
      allTemplates: EQUIPMENT_LOOT_POOL,
      templateMap: LOOT_TEMPLATE_MAP,
      mobLootTables: MOB_LOOT_TABLES,
      raidGearPool: TIER_5_TO_10_RAID_GEAR_POOL,
      tier6To10Pool: TIER_6_TO_10_LOOT_POOL,
      dungeonGearPool: STONEHENGE_DUNGEON_LOOT_POOL,
      isItemUsableByClass,
      hasNativeClassAffinity,
    }
  );
  const eligible = heroArchetype
    ? pools.ultraMythicPool.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
    : pools.ultraMythicPool;
  const finalPool = eligible.length > 0 ? eligible : pools.ultraMythicPool;
  if (finalPool.length === 0) return null;
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  if (!picked) return null;
  return {
    instanceId: `ultra-mythic-${now}-${Math.random().toString(36).slice(2, 7)}`,
    templateId: picked.templateId,
    rarity: 'Mythic',
    rarityRollPct: 800,
    acquiredAtTurnOrTime: now,
  };
}

export function rollCombatLootDrops(
  enemyTier: number,
  isBoss: boolean,
  enemyId: string,
  heroArchetype?: ArchetypeId,
  options?: {
    excludeMythic?: boolean;
    isBossRuneSpawn?: boolean;
    isDungeonEncounter?: boolean;
    dungeonWave?: number;
    dungeonTheme?: string;
    dropBiome?: BiomeId;
    ascensionId?: ClassAscensionId | null;
    ultraMythicRateMult?: number;
    isRaid?: boolean;
    isRealmBoss?: boolean;
    isWorldEvent?: boolean;
    isSeasonalEncounter?: boolean;
    seasonalEventId?: string;
    isRimeTouched?: boolean;
    seasonalRelicDropPool?: string[];
    raidIntensity?: RaidIntensity;
    ownedTemplateIds?: ReadonlySet<string>;
    tierOverride?: EnemyLootTier;
  }
): LootItemInstance[] {
  return resolveEncounterLoot({
    enemyId,
    enemyTier,
    isBoss,
    isRaid: options?.isRaid,
    isRealmBoss: options?.isRealmBoss,
    isWorldEvent: options?.isWorldEvent,
    isSeasonalEncounter: options?.isSeasonalEncounter,
    seasonalEventId: options?.seasonalEventId,
    isRimeTouched: options?.isRimeTouched,
    seasonalRelicDropPool: options?.seasonalRelicDropPool,
    isBossRuneSpawn: options?.isBossRuneSpawn,
    isDungeonEncounter: options?.isDungeonEncounter,
    dungeonWave: options?.dungeonWave,
    dungeonTheme: options?.dungeonTheme,
    raidIntensity: options?.raidIntensity,
    dropBiome: options?.dropBiome,
    heroArchetype,
    ascensionId: options?.ascensionId,
    ownedTemplateIds: options?.ownedTemplateIds,
    excludeMythic: options?.excludeMythic,
    tierOverride: options?.tierOverride,
  }).items;
}

export function getBalancedRaidMythicPool(): LootItemTemplate[] {
  return COMPLETE_MYTHIC_ROSTER_176;
}

export function rollRaidLootDrops(
  raidBossId: string,
  raidTier: number,
  heroArchetype?: ArchetypeId,
  intensity: RaidIntensity = 'standard',
  ascensionId?: ClassAscensionId | null,
  _ultraMythicRateMult = 1
): LootItemInstance[] {
  return resolveEncounterLoot({
    enemyId: raidBossId,
    enemyTier: raidTier,
    isBoss: true,
    isRaid: true,
    raidIntensity: intensity,
    heroArchetype,
    ascensionId,
  }).items;
}

export interface ConsumableDrops {
  healthPotions: number;
  manaPotions: number;
  energyPotions: number;
  cleansingPotions?: number;
  torches?: number;
  viewDistancePotions?: number;
  bossRunes?: number;
  raidRunes?: number;
  craftingMaterials?: Partial<Record<SalvageMaterialId, number>>;
  spellCraftParts?: Partial<Record<SpellCraftPartId, number>>;
  lootTier?: EnemyLootTier;
}

export function rollConsumableDrops(
  enemyTier: number,
  isBoss: boolean,
  isRaid?: boolean,
  isBossRuneSpawn?: boolean,
  dropBiome?: BiomeId
): ConsumableDrops {
  return resolveEncounterLoot({
    enemyId: isRaid ? 'generic_raid' : isBoss ? 'generic_boss' : 'generic_mob',
    enemyTier,
    isBoss,
    isRaid,
    isBossRuneSpawn,
    dropBiome,
  }).consumables;
}

export function rollTreasureChestLoot(
  zoneTier: number,
  heroArchetype?: ArchetypeId
): {
  gold: number;
  souls: number;
  consumables: ConsumableDrops;
  gearDrops: LootItemInstance[];
} {
  const clampedTier = Math.max(1, Math.min(10, Math.round(zoneTier)));
  const gold = Math.round((85 + clampedTier * 65) * (0.9 + Math.random() * 0.25));
  const souls = Math.round(28 + clampedTier * 18);
  const gearDrops = rollCombatLootDrops(clampedTier, false, 'chest_cache', heroArchetype, {
    excludeMythic: true,
    tierOverride: 'monster',
  });
  if (gearDrops.length === 0 && Math.random() < 0.75) {
    const firepike = EQUIPMENT_LOOT_POOL.find((t) => t.templateId === 'weapon_firepike');
    if (firepike) {
      const { rarity } = toPangaeaLootRarity(rollCascadeDropRarity('red', 'white'));
      gearDrops.push({
        instanceId: `chest-fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        templateId: firepike.templateId,
        rarity,
        rarityRollPct: rollRarityRollPct(rarity),
        acquiredAtTurnOrTime: Date.now(),
      });
    }
  }
  const chestSpellParts = rollSpellCraftPartDrops({
    enemyTier: clampedTier,
    isTreasureChest: true,
  });
  const consumables: ConsumableDrops = {
    healthPotions: 1 + (Math.random() < 0.5 ? 1 : 0),
    manaPotions: 2,
    energyPotions: 0,
    cleansingPotions: 1 + (Math.random() < 0.55 ? 1 : 0),
    torches: 1 + (Math.random() < 0.5 ? 1 : 0),
    viewDistancePotions: Math.random() < 0.65 ? 1 : 0,
    bossRunes: Math.random() < 0.5 ? 1 : 0,
    raidRunes: clampedTier >= 3 && Math.random() < 0.35 ? 1 : 0,
    ...(Object.keys(chestSpellParts).length > 0 ? { spellCraftParts: chestSpellParts } : {}),
  };
  return { gold, souls, consumables, gearDrops };
}

export function partitionSalvageThresholdLoot(
  items: LootItemInstance[],
  threshold?: LootRarity | null
): {
  keptItems: LootItemInstance[];
  salvagedItems: LootItemInstance[];
  salvagedGold: number;
} {
  if (!threshold) {
    return { keptItems: items, salvagedItems: [], salvagedGold: 0 };
  }
  const thresholdIdx = RARITY_ORDER.indexOf(threshold);
  if (thresholdIdx <= 0) {
    return { keptItems: items, salvagedItems: [], salvagedGold: 0 };
  }
  const keptItems: LootItemInstance[] = [];
  const salvagedItems: LootItemInstance[] = [];
  let salvagedGold = 0;
  for (const item of items) {
    const tpl = resolveLootInstanceTemplate(item);
    if (!tpl || tpl.rarity === 'Mythic') {
      keptItems.push(item);
      continue;
    }
    const itemIdx = RARITY_ORDER.indexOf(tpl.rarity);
    if (itemIdx !== -1 && itemIdx < thresholdIdx) {
      salvagedItems.push(item);
      salvagedGold += Math.max(1, RARITY_CONFIG[tpl.rarity].salvageGold);
    } else {
      keptItems.push(item);
    }
  }
  return { keptItems, salvagedItems, salvagedGold };
}

/**
 * Computes Infernal Reckoning spoils upon falling to infinite-HP Beelzebub.
 * Currencies and Reaped Souls scale with damageDealt; equipment and materials
 * resolve strictly through the unified Realm Boss / Raid loot handler scoped
 * to Beelzebub's themed drop table (1/4000 Ultra-Mythic, 1/1000 Mythic, exact cascade).
 */
export function rollBeelzebubReckoningRewards(
  damageDealt: number,
  heroArchetype?: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): {
  xpGained: number;
  goldGained: number;
  soulsGained: number;
  reapedSoulsGained: number;
  droppedLoot: LootItemInstance[];
  droppedConsumables: ConsumableDrops;
} {
  const dmg = Math.max(0, Math.floor(damageDealt));

  if (dmg <= 0) {
    return {
      xpGained: 0,
      goldGained: 0,
      soulsGained: 0,
      reapedSoulsGained: 0,
      droppedLoot: [],
      droppedConsumables: {
        healthPotions: 0,
        manaPotions: 0,
        energyPotions: 0,
      },
    };
  }

  const xpGained = Math.max(
    150,
    Math.round(Math.min(1_250_000, Math.pow(dmg, 0.72) * 2.1 + dmg * 0.012))
  );
  const goldGained = Math.max(
    45,
    Math.round(Math.min(85_000, Math.pow(dmg, 0.56) * 1.4 + dmg * 0.0012))
  );
  const soulsGained = Math.max(
    15,
    Math.round(Math.min(12_000, 15 + Math.pow(dmg, 0.52) * 0.45))
  );
  const reapedSoulsGained =
    dmg >= 25_000
      ? Math.min(24, Math.max(1, Math.floor(Math.sqrt(dmg / 25_000))))
      : 0;

  const extraItemRolls = dmg >= 5_000_000 ? 2 : dmg >= 1_500_000 ? 1 : 0;
  const resolved = resolveEncounterLoot({
    enemyId: 'raid_beelzebub',
    enemyTier: 10,
    isBoss: true,
    isRaid: true,
    isRealmBoss: true,
    dropBiome: 'australia',
    heroArchetype,
    ascensionId,
    primarySlotMinRarityOverride: dmg >= 350_000 ? 'purple' : 'blue',
    extraItemRolls,
  });

  return {
    xpGained,
    goldGained,
    soulsGained,
    reapedSoulsGained,
    droppedLoot: resolved.items,
    droppedConsumables: resolved.consumables,
  };
}




