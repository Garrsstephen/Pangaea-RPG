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
  WeaponHandedness,
} from '../types/game';
import { ARCHETYPE_TREES, ArchetypeId } from './classData';
import { applyLineageStatBoosts } from './lineageData';
import { buildRevisedLootCatalog } from './lootCatalogBuilder';
import { getRaidIntensityConfig, rollRaidConsumableDrop } from './raidData';
import { getEquippedSpecialisation, hasSpecCombatEffect } from './specialisationData';
import {
  STONEHENGE_DUNGEON_LOOT_POOL,
  rollDungeonLootDrops,
} from './dungeonData';
import {
  computeObeliskPassiveBonuses,
  getActiveShrineRemainingSec,
} from './explorationGauntletData';
import { computeActiveRealmShrineBonuses } from './realmShrinesData';
import {
  LocalForgeEndgameSave,
  computeEquippedRegionalSets,
  computeSocketedRuneBonuses,
  computeStrongholdBonuses,
  getDeterministicRarityRollPct,
  rollRarityRollPct,
} from './forgeEndgameData';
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
import { computeAstralConstellationBonuses } from './astralConstellationData';
import {
  IMMORTAL_LOOT_TEMPLATES,
  getImmortalLootBundle,
  rollImmortalReckoningRewards,
} from './immortalLootData';
import type { BiomeId } from './worldData';

export { getImmortalLootBundle, rollImmortalReckoningRewards };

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
}

export const ULTRA_MYTHIC_STYLE: LootRarityDisplayStyle = {
  label: 'Ultra-Mythic',
  textClass: 'text-rose-gold',
  borderClass: 'border-[#E5988E]/80',
  bgClass: 'bg-[#E5988E]/12',
  hex: '#E8A49A',
  isUltraMythic: true,
};

export function isUltraMythicItem(
  template?: Pick<LootItemTemplate, 'rarity' | 'isUltraMythic'> | null
): boolean {
  return Boolean(template && template.rarity === 'Mythic' && template.isUltraMythic);
}

export function getLootRarityDisplay(
  templateOrRarity:
    | Pick<LootItemTemplate, 'rarity' | 'isUltraMythic'>
    | LootRarity
    | undefined
): LootRarityDisplayStyle {
  if (!templateOrRarity) {
    return { ...RARITY_CONFIG.Basic, isUltraMythic: false };
  }
  if (typeof templateOrRarity === 'string') {
    return { ...RARITY_CONFIG[templateOrRarity], isUltraMythic: false };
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
    baseStats: { atk: 9, mag: 2, def: 2, spd: 1, crit: 2 },
  },
  {
    templateId: 'basic_cedar_wand',
    name: 'Cedar Wand',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['mage', 'blood_mage'],
    icon: 'item_basic_cedar_wand',
    lore: 'Carved cuneiform ash-wand tipped with temple copper wire.',
    baseStats: { atk: 2, mag: 10, def: 1, spd: 3, crit: 2 },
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
    baseStats: { atk: 7, mag: 1, def: 0, spd: 5, crit: 5 },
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
    baseStats: { atk: 8, mag: 9, def: 3, spd: 2, crit: 3, hpBonus: 16 },
  },
  {
    templateId: 'basic_umbral_dirk',
    name: 'Shadow Athame',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['shadowmancer'],
    icon: 'item_basic_flint_dirk',
    lore: 'Runed twilight-iron blade balanced for melee combos and spectral channeling.',
    baseStats: { atk: 7, mag: 8, def: 1, spd: 4, crit: 5 },
  },
  {
    templateId: 'basic_iron_shortsword',
    name: 'Bronze Blade',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Basic',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'],
    icon: 'item_basic_flint_dirk',
    lore: 'Balanced off-hand or main-hand bronze parrying blade carried by caravan scouts of all disciplines.',
    baseStats: { atk: 7, mag: 6, def: 2, spd: 4, crit: 4, hpBonus: 8 },
  },
  {
    templateId: 'basic_ash_quarterstaff',
    name: 'Ash Quarterstaff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'quarterstaff',
    rarity: 'Basic',
    allowedClasses: ['monk'],
    icon: 'item_basic_cedar_wand',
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
    icon: 'item_std_lapis_rod',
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
    icon: 'item_adv_vajra_spear',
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
    icon: 'item_std_bronze_cleaver',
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
    icon: 'item_leg_marduk_cleaver',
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
    icon: 'item_adv_obsidian_buckler',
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
    icon: 'item_leg_marduk_cleaver',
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
    icon: 'item_leg_babylon_grimoire_staff',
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
    icon: 'item_leg_xibalba_twin_fangs',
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
    icon: 'item_leg_babylon_grimoire_staff',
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
    icon: 'item_orn_crimson_bell_cauldrons',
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
    icon: 'item_adv_astrologer_orb',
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
    icon: 'item_raid_pendragon_focus',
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
    icon: 'item_raid_pendragon_focus',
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
    icon: 'item_raid_royal_oak_club',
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
    icon: 'item_orn_crimson_labrys',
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
    icon: 'item_leg_babylon_grimoire_staff',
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
    icon: 'item_std_lapis_rod',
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
    icon: 'item_greece_keraunos_staff',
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
  ...MYTHIC_COLLECTIBLES_POOL,
  ...GREECE_AND_ROME_LOOT_POOL,
  ...HADES_COLOSSEUM_RIFT_GEAR_POOL,
  ...IMMORTAL_LOOT_TEMPLATES,
];
export const MOB_LOOT_TABLES: Record<string, string[]> = { ...BUILT_LOOT_CATALOG.mobLootTables };
for (const item of GREECE_AND_ROME_LOOT_POOL) {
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

export function isItemUsableByClass(
  template: Pick<LootItemTemplate, 'slot' | 'rarity' | 'allowedClasses'>,
  archetype: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): boolean {
  const normalizedArch = normalizeEquipArchetype(archetype);
  const allowsClass = (allowed: ArchetypeId[]) => {
    const normalizedAllowed = allowed.map((cls) => normalizeEquipArchetype(cls));
    return (
      normalizedAllowed.includes(normalizedArch) ||
      (normalizedArch === 'sword_dancer' &&
        ascensionId === 'sword_dancer_astral' &&
        normalizedAllowed.includes('mage'))
    );
  };

  if (template.rarity === 'Mythic') {
    if (
      !template.allowedClasses ||
      template.allowedClasses.length === 0 ||
      template.allowedClasses.length >= 8
    ) {
      return true;
    }
    return allowsClass(template.allowedClasses);
  }
  if (template.slot === 'Weapon' || template.slot === 'Off-Hand') {
    return true;
  }
  if (!template.allowedClasses || template.allowedClasses.length === 0) return true;
  return allowsClass(template.allowedClasses);
}

export function hasNativeClassAffinity(
  template: Pick<LootItemTemplate, 'allowedClasses'>,
  archetype: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): boolean {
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
  allowedOrTemplate?:
    | ArchetypeId[]
    | Pick<LootItemTemplate, 'slot' | 'rarity' | 'allowedClasses'>
): string {
  const allowedClasses = Array.isArray(allowedOrTemplate)
    ? allowedOrTemplate
    : allowedOrTemplate
      ? getEffectiveAllowedClasses(allowedOrTemplate)
      : undefined;
  if (!allowedClasses || allowedClasses.length === 0 || allowedClasses.length >= 8) {
    return 'All Classes';
  }
  const labels: Record<ArchetypeId, string> = {
    warrior: 'Warrior',
    mage: 'Mage',
    rogue: 'Rogue',
    warden: 'Warden',
    shadowmancer: 'Shadowmancer',
    monk: 'Monk',
    sword_dancer: 'Sword-Dancer',
    blood_mage: 'Blood Mage',
  };
  return allowedClasses.map((c) => labels[c]).join(' / ');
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
  /** Multiplier applied to Elemental Resistance secondary stat */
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

/**
 * Normalizes raw template baseStats for armour pieces so DEF and defensive/utility secondaries
 * (Max HP, Ward, Elemental Resistance, Speed/Crit) lead while ATK and MAG stay modest,
 * strictly respecting Big Piece (Chest, Legs, Shield) vs. Small Piece (Helmet, Feet) budgets.
 * Non-armour items (Weapon, non-shield Off-Hand, Amulet) return their raw baseStats unchanged.
 */
export function getBalancedBaseLootStats(template: LootItemTemplate): LootStatTemplate {
  const profile = getArmourPieceProfile(template);
  const raw = template.baseStats;
  if (!profile) {
    return raw;
  }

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

  return {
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

/**
 * Equipment drop rarities are permanent (no rarity upgrades).
 * Standard rarities scale via their rarity roll; Mythic items scale to +300% over Red (4x Red)
 * and Ultra-Mythic items scale to +200% over Mythic (2x Mythic / 8x Red).
 */
function computeRawScaledAtRollPct(
  template: LootItemTemplate,
  heroTier: number,
  heroLevel: number,
  rollPct: number
): Required<LootStatTemplate> {
  const rarityMult = rollPct / 100;
  const progressionScale = 1 + (heroTier - 1) * 0.16 + Math.max(0, heroLevel - 1) * 0.015;
  const totalMult = rarityMult * progressionScale;
  const base = getBalancedBaseLootStats(template);
  const armourProfile = getArmourPieceProfile(template);

  const implicitWardBase =
    base.wardBonus ??
    (template.slot === 'Off-Hand'
      ? Math.round(base.def * 0.85)
      : template.slot === 'Armor' || template.slot === 'Amulet'
      ? Math.round((base.def + base.mag) * 0.35)
      : 0);
  const implicitResBase =
    base.resBonus ??
    ((template.minTier ?? 1) >= 5 &&
    (template.slot === 'Armor' ||
      template.slot === 'Off-Hand' ||
      template.slot === 'Helmet' ||
      template.slot === 'Amulet')
      ? Math.min(12, Math.round((template.minTier ?? 5) * 0.9))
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
    spd: Math.round(base.spd * (0.85 + progressionScale * 0.25) * (0.55 + rarityMult * 0.35)),
    crit: Math.round(base.crit * (0.5 + rarityMult * 0.38)),
    hpBonus: Math.round((base.hpBonus ?? 0) * totalMult),
    wardBonus: Math.round(implicitWardBase * (0.8 + progressionScale * 0.22) * (0.55 + rarityMult * 0.35)),
    resBonus: Math.min(40, Math.round(implicitResBase * (0.55 + rarityMult * 0.3))),
    resourceBonus: Math.round(implicitResourceBase * (0.72 + progressionScale * 0.28) * (0.58 + rarityMult * 0.38)),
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
    const redStats = computeRawScaledAtRollPct(template, heroTier, heroLevel, 200);
    const mythicMultiplier = isUltraMythicItem(template) ? 8 : 4;
    return {
      atk: redStats.atk * mythicMultiplier,
      mag: redStats.mag * mythicMultiplier,
      def: redStats.def * mythicMultiplier,
      spd: redStats.spd * mythicMultiplier,
      crit: redStats.crit * mythicMultiplier,
      hpBonus: redStats.hpBonus * mythicMultiplier,
      wardBonus: redStats.wardBonus * mythicMultiplier,
      resBonus: redStats.resBonus * mythicMultiplier,
      resourceBonus: redStats.resourceBonus * mythicMultiplier,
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
  if (template.weaponType === 'quarterstaff' || template.weaponType === 'crossbow') return 'two_handed';
  if (template.weaponType === 'bow') return 'one_handed';
  if (template.weaponHandedness) return template.weaponHandedness;
  const lower = template.name.toLowerCase();
  if (
    /\b(quarterstaff|bo-staff|bostaff|crossbow|arbalest|ballista|greatsword|halberd|spear|broadspear|pike|firepike|lance|polearm|glaive|crook|staff|greatstaff|stave|scythe|kanabo|labrys|world cleaver|warclub)\b/.test(
      lower
    )
  ) {
    return 'two_handed';
  }
  return 'one_handed';
}

export function isQuarterstaffWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'quarterstaff') return true;
  const lower = template.name.toLowerCase();
  return /\b(quarterstaff|bo-staff|bostaff)\b/.test(lower);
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
  if (/\b(quarterstaff|bo-staff|bostaff|halberd|spear|broadspear|pike|firepike|lance|polearm|staff|greatstaff|stave|wand|rod|scepter|cane|crook|axe|labrys|cleaver|kanabo|warclub)\b/.test(lower)) {
    // Allow explicit dual sword/blade words even if none of the above match
  }
  return /\b(sword|shortsword|longsword|greatsword|scimitar|khopesh|kopis|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|claymore|estoc|blade|blades)\b|(runeblade|wraithblade|sunblade|starblade|astralblade|shehai)/i.test(
    lower
  );
}

export function isStaffOrWandWeapon(
  template: Pick<LootItemTemplate, 'slot' | 'weaponType' | 'name'> | undefined
): boolean {
  if (!template || template.slot !== 'Weapon') return false;
  if (template.weaponType === 'quarterstaff') return true;
  const lower = template.name.toLowerCase();
  return /\b(staff|greatstaff|stave|wand|rod|scepter|cane|crook)\b/.test(lower);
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
    if (ascensionId === 'warrior_berserker') {
      if (isShieldEquipment(template)) return false;
      if (template.slot === 'Weapon' && !isBowWeapon(template) && !isCrossbowWeapon(template)) return true;
      return template.slot === 'Off-Hand' && !isShieldEquipment(template);
    }
    if (ascensionId === 'warrior_dreadnought') {
      return template.slot === 'Off-Hand' && isShieldEquipment(template);
    }
    return (
      template.slot === 'Off-Hand' ||
      (template.slot === 'Weapon' && !isTwoHandedWeapon(template) && !isBowWeapon(template) && !isCrossbowWeapon(template))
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
    return true;
  }
  if (ascensionId === 'warrior_dreadnought') {
    return isShieldEquipment(offHandCandidate) && !isTwoHandedWeapon(mainHandTemplate) && !isBowWeapon(mainHandTemplate);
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
    if (ascensionId === 'warrior_berserker' && isShieldEquipment(template)) {
      return 'Shields Forbidden (Berserker)';
    }
    if (ascensionId === 'warrior_dreadnought' && !isShieldEquipment(template)) {
      return 'Shield Only (Dreadnought)';
    }
    if (!canEquipTemplateInSlot(template, 'Off-Hand', ascensionId)) {
      if (isCrossbowWeapon(template)) return '2H Crossbows occupy Main-Hand only';
      if (isBowWeapon(template)) return 'Bows occupy Main-Hand only';
      if (isTwoHandedWeapon(template)) return '2H Weapons require Berserker to Off-Hand';
      return `Cannot equip in ${targetSlot}`;
    }
    if (equippedMainHand && !canPairOffHandWithWeapon(equippedMainHand, template, ascensionId)) {
      if (isCrossbowWeapon(equippedMainHand)) {
        return `Off-Hand locked by 2H Crossbow (${equippedMainHand.name})`;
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
  const isOffHandLockedByTwoHander =
    isCrossbowWeapon(mainHandTemplate) || (isTwoHandedWeapon(mainHandTemplate) && !isBerserker);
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
    (isTwoHandedWeapon(mainHandTemplate) || isTwoHandedWeapon(offHandTemplate));
  const isDreadnoughtShieldEquipped = isDreadnought && isShieldEquipment(offHandTemplate);
  const hasSequencerMastery = hasSpecCombatEffect(
    hero,
    'dual_wield_mastery'
  );
  const hasUltraBerserkerTwinFangs =
    isBerserker &&
    (mainHandTemplate?.templateId === 'ultra_warrior_berserker' ||
      offHandTemplate?.templateId === 'ultra_warrior_berserker');
  const weaponMultiplier = isBerserkerTwoHandDualWield
    ? 1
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
          ? (hasUltraBerserkerTwinFangs ? 1 : hasSequencerMastery ? 0.85 : 0.75)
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
    twoHandedSkillDoubleHitPct: isOffHandLockedByTwoHander || isBerserkerTwoHandDualWield ? 33 : 0,
    mainHandTemplate,
    offHandTemplate,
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
    if (
      (!isBerserker && isTwoHandedWeapon(candidate)) ||
      (isBowWeapon(candidate) && simOffTpl && !isQuiverOffHand(simOffTpl)) ||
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

  const nextLocked = isTwoHandedWeapon(simMainTpl) && !isBerserker;
  const nextBowMain = isBowWeapon(simMainTpl);
  const nextQuiverOff = isQuiverOffHand(simOffTpl);
  const nextDualWield =
    !nextLocked &&
    !nextBowMain &&
    simMainTpl?.slot === 'Weapon' &&
    simOffTpl?.slot === 'Weapon' &&
    !isBowWeapon(simOffTpl);
  const nextBerserker2H =
    isBerserker &&
    nextDualWield &&
    (isTwoHandedWeapon(simMainTpl) || isTwoHandedWeapon(simOffTpl));
  const dwMult = nextDualWield ? (currInfo.hasSequencerMastery ? 0.77 : 0.55) : 1;
  const nextMainMult = nextBerserker2H ? 1 : (nextDualWield ? dwMult : 1);
  const simHasUltraTwinFangs =
    isBerserker &&
    (simMainTpl?.templateId === 'ultra_warrior_berserker' ||
      simOffTpl?.templateId === 'ultra_warrior_berserker');
  const nextOffMult = nextLocked
    ? 0
    : nextBowMain && simOffTpl && !nextQuiverOff
      ? 0
      : !nextBowMain && nextQuiverOff
        ? 0.35
        : nextBerserker2H
          ? (simHasUltraTwinFangs ? 1 : currInfo.hasSequencerMastery ? 0.85 : 0.75)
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
  if (
    (initialOffTpl && !canEquipTemplateInSlot(initialOffTpl, 'Off-Hand', ascId)) ||
    (!isBerserker && isTwoHandedWeapon(initialWeaponTpl)) ||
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
        if (
          (!isBerserker && isTwoHandedWeapon(candidateTpl)) ||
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

export function computeHeroTotalStats(
  hero: HeroBuildState,
  forgeExtras?: LocalForgeEndgameSave | null
): {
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
} {
  const base = ARCHETYPE_TREES[hero.archetype].baseStats;
  const levelScale = 1 + Math.max(0, hero.level - 1) * 0.022 + (hero.tier - 1) * 0.14;
  const spdScale = 1 + Math.max(0, hero.level - 1) * 0.005 + (hero.tier - 1) * 0.04;

  let maxHp = Math.round(base.hp * levelScale);
  let atk = Math.round(base.atk * levelScale);
  let mag = Math.round(base.mag * levelScale);
  let def = Math.round(base.def * levelScale);
  let spd = Math.round(base.spd * spdScale);
  let crit = base.crit;
  let ward = 0;
  let res = 0;
  let gearResourceBonus = 0;
  let specResBonus = 0;

  // Add Equipped Sub-Class Specialisation Passive Stats (Active STRICTLY while equipped)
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
  }

  // Add Assignable Slot Equipment (scaled by Fixed Rarity Roll % + Hero Tier/Level + Dual-Wield & Bow/Quiver scaling)
  const equipped = getEquippedSlotItems(hero);
  const dualWieldInfo = getDualWieldStatInfo(hero);
  for (const slot of EQUIPMENT_SLOTS) {
    const entry = equipped[slot];
    if (!entry) continue;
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
    atk += Math.round(scaled.atk * ultraAwakenMult);
    mag += Math.round(scaled.mag * ultraAwakenMult);
    def += Math.round(scaled.def * ultraAwakenMult);
    spd += Math.round(scaled.spd * ultraAwakenMult);
    crit += Math.round(scaled.crit * ultraAwakenMult);
    maxHp += Math.round(scaled.hpBonus * ultraAwakenMult);
    ward += Math.round(scaled.wardBonus * ultraAwakenMult);
    res += Math.round((scaled.resBonus + (entry.template.mythicMod?.resistancePct ?? 0)) * ultraAwakenMult);
    gearResourceBonus += Math.round(scaled.resourceBonus * ultraAwakenMult);
  }

  // Add Socketed Rune Forge Bonuses
  let runeSocketCount = 0;
  if (forgeExtras) {
    const runeBonuses = computeSocketedRuneBonuses(forgeExtras.socketedSlotRunes);
    atk += runeBonuses.atk;
    mag += runeBonuses.mag;
    def += runeBonuses.def;
    spd += runeBonuses.spd;
    crit += runeBonuses.crit;
    maxHp += runeBonuses.hpBonus;
    ward += runeBonuses.wardBonus;
    runeSocketCount = runeBonuses.socketCount;
    gearResourceBonus += runeSocketCount * 6;
  }

  const boosted = applyLineageStatBoosts(hero.archetype, { maxHp, atk, mag, def, spd, crit });

  // Unified additive percentage bonus pools (prevents exponential multiplicative compounding)
  let hpBonusPct = 0;
  let atkBonusPct = 0;
  let magBonusPct = 0;
  let defBonusPct = 0;
  let spdBonusPct = 0;
  let wardBonusPct = 0;
  let manaBonusPct = 0;
  let critAddTotal = 0;
  let wardBaselineFraction = 0;

  const ensureWardBaseline = (frac: number) => {
    if (frac > wardBaselineFraction) wardBaselineFraction = frac;
  };

  const activeDuelistBuffs = (hero.temporaryDuelistBuffs ?? []).filter((b) => b.remainingSec > 0);
  if (activeDuelistBuffs.length > 0) {
    for (const buff of activeDuelistBuffs) {
      if (buff.stat === 'atk') atkBonusPct += buff.pct;
      else if (buff.stat === 'mag') magBonusPct += buff.pct;
      else if (buff.stat === 'def') defBonusPct += buff.pct;
      else if (buff.stat === 'spd') spdBonusPct += buff.pct;
      else if (buff.stat === 'maxHp') hpBonusPct += buff.pct;
      else if (buff.stat === 'crit') critAddTotal += buff.pct;
    }
  }

  // Regional 2-Piece & 4-Piece Set Bonuses + Stronghold Trophy Aura
  if (forgeExtras) {
    const setBonuses = computeEquippedRegionalSets(
      hero,
      resolveLootInstanceTemplate,
      forgeExtras.itemDropBiomes
    );
    hpBonusPct += setBonuses.maxHpPct;
    defBonusPct += setBonuses.defPct;
    spdBonusPct += setBonuses.spdPct;
    if (setBonuses.maxWardPct > 0) {
      ensureWardBaseline(0.1);
      wardBonusPct += setBonuses.maxWardPct;
    }
    critAddTotal += setBonuses.critAdd;

    const shBonuses = computeStrongholdBonuses(
      forgeExtras.stronghold,
      hero.defeatedBossIds?.length ?? 0,
      forgeExtras.hadesDefeated
    );
    critAddTotal += shBonuses.trophyCritPct;
    if (shBonuses.trophyMaxWardPct > 0) {
      ensureWardBaseline(0.08);
      wardBonusPct += shBonuses.trophyMaxWardPct;
    }
  }

  // Regional Lore Obelisk permanent passive bonuses
  const obeliskBonuses = computeObeliskPassiveBonuses(hero);
  hpBonusPct += obeliskBonuses.maxHpPct;
  wardBonusPct += obeliskBonuses.maxWardPct;
  critAddTotal += obeliskBonuses.critPct;

  // Permanent +5% Realm Shrine Blessings (claimed from bested Realm Gods across the 18 Realms)
  const realmShrineBonuses = computeActiveRealmShrineBonuses(hero.claimedRealmBlessings);
  hpBonusPct += realmShrineBonuses.maxHpPct;
  atkBonusPct += realmShrineBonuses.atkPct;
  magBonusPct += realmShrineBonuses.magPct;
  defBonusPct += realmShrineBonuses.defPct;
  spdBonusPct += realmShrineBonuses.spdPct;
  if (realmShrineBonuses.wardPct > 0) {
    ensureWardBaseline(0.08);
    wardBonusPct += realmShrineBonuses.wardPct;
  }
  critAddTotal += realmShrineBonuses.critChancePct;
  res += realmShrineBonuses.resPct;

  // Shrine of Astral Aegis active buff (+25% Additive Max Ward & +15% Crit/Dodge)
  if (getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis') > 0) {
    ensureWardBaseline(0.12);
    wardBonusPct += 25;
    critAddTotal += 15;
  }

  // Procedural Item Affixes (flat additions before additive % pool; % stats enter additive pool)
  const affixBonuses = computeEquippedAffixBonuses(hero, resolveLootInstanceTemplate);
  boosted.atk += affixBonuses.flatWeaponDmg;
  boosted.mag += affixBonuses.flatSpellDmg;
  boosted.maxHp += affixBonuses.maxHp;
  ward += affixBonuses.maxWard;
  spdBonusPct += affixBonuses.attackCastSpdPct;
  critAddTotal += affixBonuses.critChancePct;
  res += affixBonuses.statusResistPct;

  // Tier 10 Class Ascension Stat Modifiers (Normalized power budgets; additive % pool)
  const ascId: ClassAscensionId | null = hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;
  const masteryBonuses = computeAscensionMasteryBonuses(hero, ascId);
  const hasEquippedUltra = (tplId: string) =>
    Object.values(equipped).some((entry) => entry?.template.templateId === tplId);

  if (ascId) {
    switch (ascId) {
      case 'warden_spirit': {
        hpBonusPct += 18;
        atkBonusPct += 14;
        magBonusPct += 18;
        ensureWardBaseline(0.1);
        wardBonusPct += 30;
        break;
      }
      case 'warden_druid': {
        hpBonusPct += 20;
        atkBonusPct += 12;
        magBonusPct += 12;
        const druidForm: DruidFormId | null = hero.druidForm ?? null;
        const hasChimeraPelt = hasEquippedUltra('ultra_warden_druid');
        if (druidForm === 'bear') {
          defBonusPct += 35;
          atkBonusPct += 15;
          ensureWardBaseline(0.12);
          wardBonusPct += 25;
        } else if (druidForm === 'dire_wolf') {
          spdBonusPct += 25;
          atkBonusPct += 18;
          critAddTotal += 18;
        } else if (druidForm === 'storm_eagle') {
          spdBonusPct += 20;
          magBonusPct += 20;
        }
        // Pelt of the Tri-Horned Chimera: grants 35% of inactive shapeshift bonuses additively
        if (hasChimeraPelt) {
          if (druidForm !== 'bear') {
            defBonusPct += 12;
            atkBonusPct += 5;
            ensureWardBaseline(0.12);
            wardBonusPct += 9;
          }
          if (druidForm !== 'dire_wolf') {
            spdBonusPct += 9;
            atkBonusPct += 6;
            critAddTotal += 6;
          }
          if (druidForm !== 'storm_eagle') {
            spdBonusPct += 7;
            magBonusPct += 7;
          }
        }
        break;
      }
      case 'warrior_dreadnought': {
        defBonusPct += 22;
        ensureWardBaseline(0.12);
        wardBonusPct += 22;
        break;
      }
      case 'warrior_berserker': {
        atkBonusPct += 18;
        break;
      }
      case 'mage_astral_omnimancer': {
        magBonusPct += 20;
        manaBonusPct += 20;
        break;
      }
      case 'mage_shadow_weaver': {
        spdBonusPct += 20;
        magBonusPct += 10;
        break;
      }
      case 'rogue_nightblade': {
        spdBonusPct += 14;
        atkBonusPct += 12;
        break;
      }
      case 'rogue_crimson_duelist': {
        atkBonusPct += 20;
        critAddTotal += 8;
        break;
      }
      case 'shadowmancer_necro_sovereign': {
        hpBonusPct += 14;
        magBonusPct += 14;
        break;
      }
      case 'shadowmancer_void_channeler': {
        magBonusPct += 22;
        critAddTotal += 16;
        break;
      }
      case 'monk_eight_limb': {
        atkBonusPct += 15;
        spdBonusPct += 15;
        break;
      }
      case 'monk_astral': {
        magBonusPct += 22;
        ensureWardBaseline(0.2);
        const astralWardBonus =
          (hasEquippedUltra('ultra_monk_astral') ? 135 : 75) +
          (masteryBonuses.mechanicPctByOrder[1] ?? 0);
        wardBonusPct += astralWardBonus;
        break;
      }
      case 'sword_dancer_master_ansei': {
        atkBonusPct += 14;
        spdBonusPct += 12;
        break;
      }
      case 'sword_dancer_astral': {
        magBonusPct += 22;
        manaBonusPct += 25;
        break;
      }
      case 'blood_mage_crimson_lord': {
        magBonusPct += 14;
        hpBonusPct += 12;
        break;
      }
      case 'blood_mage_reaver': {
        magBonusPct += 16;
        atkBonusPct += 12;
        break;
      }
      default:
        break;
    }
  }

  // Tier 10-15 Stygian Soul-Rift Mastery Nodes (additive pool)
  hpBonusPct += masteryBonuses.hpPct;
  atkBonusPct += masteryBonuses.atkPct;
  magBonusPct += masteryBonuses.magPct;
  defBonusPct += masteryBonuses.defPct;
  spdBonusPct += masteryBonuses.spdPct;
  if (masteryBonuses.wardPct > 0) {
    ensureWardBaseline(0.1);
    wardBonusPct += masteryBonuses.wardPct;
  }
  manaBonusPct += masteryBonuses.manaPct;
  critAddTotal += masteryBonuses.critBonus;

  // Tier 10 Astral Constellation Web, Glyphs & Keystones (additive pool)
  const constellationBonuses = computeAstralConstellationBonuses(hero, forgeExtras);
  hpBonusPct += constellationBonuses.hpPct;
  atkBonusPct += constellationBonuses.atkPct;
  magBonusPct += constellationBonuses.magPct;
  defBonusPct += constellationBonuses.defPct;
  spdBonusPct += constellationBonuses.spdPct;
  if (constellationBonuses.wardPct > 0) {
    ensureWardBaseline(0.1);
    wardBonusPct += constellationBonuses.wardPct;
  }
  manaBonusPct += constellationBonuses.manaPct;
  critAddTotal += constellationBonuses.critAdd;
  res += constellationBonuses.statusResistAdd;

  // Apply unified additive percentage pools with sensible caps (no exponential runaway)
  const capStatPct = (pct: number, cap = 260) => Math.max(-50, Math.min(cap, pct));
  boosted.maxHp = Math.round(boosted.maxHp * (1 + capStatPct(hpBonusPct, 260) / 100));
  boosted.atk = Math.round(boosted.atk * (1 + capStatPct(atkBonusPct, 260) / 100));
  boosted.mag = Math.round(boosted.mag * (1 + capStatPct(magBonusPct, 260) / 100));
  boosted.def = Math.round(boosted.def * (1 + capStatPct(defBonusPct, 260) / 100));
  boosted.spd = Math.round(boosted.spd * (1 + capStatPct(spdBonusPct, 200) / 100));
  boosted.crit = Math.min(95, boosted.crit + critAddTotal);

  if (ward === 0 && wardBaselineFraction > 0) {
    ward = Math.round(boosted.maxHp * wardBaselineFraction);
  }
  if (ward > 0 && wardBonusPct !== 0) {
    ward = Math.round(ward * (1 + capStatPct(wardBonusPct, 300) / 100));
  }

  // Dreadnought Shield DEF -> ATK conversion (55% base / 110% Ultra-Mythic; applied after DEF pool)
  if (ascId === 'warrior_dreadnought' && dualWieldInfo.isDreadnoughtShieldEquipped) {
    const defToAtkRatio = hasEquippedUltra('ultra_warrior_dreadnought') ? 1.1 : 0.55;
    boosted.atk += Math.round(boosted.def * defToAtkRatio);
  }

  // Keystone: Ironclad Bastion (converts Dodge Rating into Armor & Parry, capped)
  if (constellationBonuses.hasIroncladBastion) {
    const dodgeRating = Math.min(
      90,
      Math.max(0, Math.round(boosted.spd * 0.2)) +
        masteryBonuses.dodgeBonus +
        affixBonuses.dodgeParryPct +
        (getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis') > 0 ? 15 : 0)
    );
    boosted.def = Math.round(boosted.def * (1 + dodgeRating / 100)) + dodgeRating;
  }

  // Keystone: Glass Astral Cannon (caps Max HP at 1 and converts 35% into Max Ward)
  if (constellationBonuses.hasGlassAstralCannon) {
    const sacrificedHp = Math.max(0, boosted.maxHp - 1);
    const baseW = ward > 0 ? ward : Math.round(boosted.maxHp * 0.15);
    ward = Math.round(baseW * 1.25) + Math.round(sacrificedHp * 0.35);
    boosted.maxHp = 1;
  }

  // Hard class/ascension passive overrides: Berserker Warrior is never allowed a Ward
  if (ascId === 'warrior_berserker' && hero.archetype === 'warrior') {
    ward = 0;
  }

  const resourceAscMult = 1 + capStatPct(manaBonusPct, 200) / 100;
  const maxResource = Math.round(
    computeHeroMaxResourceFromComputed(
      hero,
      boosted,
      gearResourceBonus,
      specResBonus,
      dualWieldInfo
    ) * resourceAscMult
  );

  const viewBreakdown = computeHeroViewDistanceBreakdown(hero);
  return {
    ...boosted,
    ward,
    res: Math.min(75, res),
    maxResource,
    gearResourceBonus,
    viewDistanceBonusPct: viewBreakdown.totalPct,
  };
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
    case 'blood_mage':
      return boosted.maxHp;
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
  }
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

export const ULTRA_MYTHIC_DROP_RATE = 0.000001; // Ultra-Mythic (Tier 10+) drop rate

export function getUltraMythicPool(): LootItemTemplate[] {
  return ULTRA_MYTHIC_ROSTER_16;
}

export function rollRosterMythicDrop(
  enemyTier: number,
  now = Date.now(),
  rateMultiplier = 1,
  heroArchetype?: ArchetypeId,
  biome?: BiomeId,
  _enemyId?: string,
  _dungeonTheme?: string,
  ascensionId?: ClassAscensionId | null
): LootItemInstance | null {
  if (enemyTier < 7) return null;
  if (Math.random() >= MYTHIC_COLLECTIBLE_DROP_RATE * Math.max(0, rateMultiplier)) return null;
  const tierEligible = MYTHIC_ROSTER_160.filter((t) => (t.minTier ?? 7) <= enemyTier);
  if (tierEligible.length === 0) return null;

  const finalPool = heroArchetype
    ? tierEligible.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
    : tierEligible;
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
  ascensionId?: ClassAscensionId | null
): LootItemInstance | null {
  if (enemyTier < 10) return null;
  if (Math.random() >= ULTRA_MYTHIC_DROP_RATE * Math.max(0, rateMultiplier)) return null;
  const ultraPool = getUltraMythicPool();
  if (ultraPool.length === 0) return null;
  const pool = heroArchetype
    ? ultraPool.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
    : ultraPool;
  if (pool.length === 0) return null;
  const ascMatching = ascensionId
    ? pool.filter((t) => t.ascensionSynergy?.ascensionId === ascensionId)
    : [];
  const finalPool =
    ascMatching.length > 0 && Math.random() < 0.65 ? ascMatching : pool;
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
  }
): LootItemInstance[] {
  const drops: LootItemInstance[] = [];
  const now = Date.now();
  const isBossRuneSpawn = Boolean(options?.isBossRuneSpawn);
  const isDungeonEncounter = Boolean(options?.isDungeonEncounter);
  const dungeonWave = options?.dungeonWave ?? 1;

  if (isDungeonEncounter) {
    const dungeonDrops = rollDungeonLootDrops(
      isBoss ? 20 : dungeonWave,
      enemyTier,
      heroArchetype,
      now,
      Math.random,
      options?.dungeonTheme
    );
    drops.push(
      ...dungeonDrops.map((d) => {
        const tpl = LOOT_TEMPLATE_MAP[d.templateId];
        const r = d.rarity ?? tpl?.rarity ?? 'Standard';
        return {
          ...d,
          rarityRollPct: d.rarityRollPct ?? rollRarityRollPct(r),
          dropBiome: d.dropBiome ?? options?.dropBiome,
          affixes:
            d.affixes ??
            (tpl ? rollProceduralAffixesForItem(tpl, r, enemyTier, d.instanceId) : undefined),
        };
      })
    );
  }

  const mobPoolAll = getMobLootTemplates(enemyId).filter(
    (t) => t.rarity !== 'Mythic' && (t.minTier ?? 1) <= Math.max(1, enemyTier)
  );
  const t6ToT10Eligible = TIER_6_TO_10_LOOT_POOL.filter(
    (t) => t.rarity !== 'Mythic' && (t.minTier ?? 1) <= Math.max(1, enemyTier)
  );
  const fallbackPool = EQUIPMENT_LOOT_POOL.filter(
    (t) =>
      t.rarity !== 'Mythic' &&
      !t.isRaidGear &&
      !t.isDungeonGear &&
      !t.isWorldEventGear &&
      (t.minTier ?? 1) <= Math.max(1, enemyTier)
  );
  const firepikeTemplate = EQUIPMENT_LOOT_POOL.find((t) => t.templateId === 'weapon_firepike');
  const basePool = mobPoolAll.length > 0 ? mobPoolAll : fallbackPool;
  const sourcePool = [
    ...(enemyTier >= 6 && t6ToT10Eligible.length > 0 ? t6ToT10Eligible : []),
    ...basePool,
    ...(firepikeTemplate ? [firepikeTemplate] : []),
  ].filter((t) => t.rarity !== 'Mythic');

  // Roll any non-Mythic rarity across Basic -> Ornate
  const rollTargetRarity = (): LootRarity => {
    const roll = Math.random() * 100;
    if (isBoss) {
      if (enemyTier >= 6) {
        if (roll < 36) return 'Ornate';
        if (roll < 68) return 'Legendary';
        if (roll < 86) return 'Advanced';
        if (roll < 96) return 'Standard';
        return 'Basic';
      }
      if (roll < 24) return 'Ornate';
      if (roll < 56) return 'Legendary';
      if (roll < 80) return 'Advanced';
      if (roll < 94) return 'Standard';
      return 'Basic';
    }
    if (enemyTier >= 8) {
      if (roll < 22) return 'Ornate';
      if (roll < 50) return 'Legendary';
      if (roll < 74) return 'Advanced';
      if (roll < 90) return 'Standard';
      return 'Basic';
    }
    if (enemyTier >= 5) {
      if (roll < 15) return 'Ornate';
      if (roll < 37) return 'Legendary';
      if (roll < 62) return 'Advanced';
      if (roll < 84) return 'Standard';
      return 'Basic';
    }
    if (enemyTier >= 3) {
      if (roll < 8) return 'Ornate';
      if (roll < 22) return 'Legendary';
      if (roll < 44) return 'Advanced';
      if (roll < 72) return 'Standard';
      return 'Basic';
    }
    if (roll < 4) return 'Ornate';
    if (roll < 13) return 'Legendary';
    if (roll < 30) return 'Advanced';
    if (roll < 60) return 'Standard';
    return 'Basic';
  };

  const pickFromMobPool = (
    preferHeroClass: boolean
  ): { tpl: LootItemTemplate; rolledRarity: LootRarity } => {
    const rolledRarity = rollTargetRarity();
    if (firepikeTemplate && Math.random() < 0.06) {
      return { tpl: firepikeTemplate, rolledRarity };
    }
    const highTierPreferred =
      enemyTier >= 6 && t6ToT10Eligible.length > 0 && Math.random() < (isBoss ? 0.8 : 0.6)
        ? t6ToT10Eligible
        : sourcePool;
    const classFiltered =
      preferHeroClass && heroArchetype && Math.random() < 0.72
        ? highTierPreferred.filter((t) => hasNativeClassAffinity(t, heroArchetype, options?.ascensionId))
        : highTierPreferred;
    const candidatePool = (classFiltered.length > 0 ? classFiltered : highTierPreferred).filter(
      (t) => t.rarity !== 'Mythic'
    );
    const poolToPick = candidatePool.length > 0 ? candidatePool : sourcePool;
    const tpl = poolToPick[Math.floor(Math.random() * poolToPick.length)];
    return { tpl, rolledRarity };
  };

  if (!isDungeonEncounter || drops.length === 0) {
    if (isBoss) {
      const { tpl: primaryTpl, rolledRarity: primaryRarity } = pickFromMobPool(true);
      const pInstId = `drop-${now}-${Math.random().toString(36).slice(2, 7)}`;
      drops.push({
        instanceId: pInstId,
        templateId: primaryTpl.templateId,
        rarity: primaryRarity,
        rarityRollPct: rollRarityRollPct(primaryRarity),
        dropBiome: options?.dropBiome ?? primaryTpl.biome,
        affixes: rollProceduralAffixesForItem(primaryTpl, primaryRarity, enemyTier, pInstId),
        acquiredAtTurnOrTime: now,
      });
      const secondaryChance = isBossRuneSpawn ? 0.32 : 0.65;
      if (Math.random() < secondaryChance) {
        const { tpl: secondaryTpl, rolledRarity: secondaryRarity } = pickFromMobPool(false);
        const sInstId = `drop-${now}-2-${Math.random().toString(36).slice(2, 7)}`;
        drops.push({
          instanceId: sInstId,
          templateId: secondaryTpl.templateId,
          rarity: secondaryRarity,
          rarityRollPct: rollRarityRollPct(secondaryRarity),
          dropBiome: options?.dropBiome ?? secondaryTpl.biome,
          affixes: rollProceduralAffixesForItem(secondaryTpl, secondaryRarity, enemyTier, sInstId),
          acquiredAtTurnOrTime: now + 1,
        });
      }
    } else {
      const gearDropChance = 0.45 + Math.min(0.15, enemyTier * 0.015);
      if (Math.random() < gearDropChance) {
        const { tpl: primaryTpl, rolledRarity: primaryRarity } = pickFromMobPool(true);
        const pInstId = `drop-${now}-${Math.random().toString(36).slice(2, 7)}`;
        drops.push({
          instanceId: pInstId,
          templateId: primaryTpl.templateId,
          rarity: primaryRarity,
          rarityRollPct: rollRarityRollPct(primaryRarity),
          dropBiome: options?.dropBiome ?? primaryTpl.biome,
          affixes: rollProceduralAffixesForItem(primaryTpl, primaryRarity, enemyTier, pInstId),
          acquiredAtTurnOrTime: now,
        });
      }
    }
  }

  // Class-exclusive Mythic (Tier 7+) & Ultra-Mythic (Tier 10+) drops across Overworld, Dungeons, Colosseum & Gauntlet
  if (!options?.excludeMythic) {
    const collectibleDrop = rollMythicCollectibleDrop(now, 1, heroArchetype, options?.ascensionId);
    if (collectibleDrop) {
      drops.push({
        ...collectibleDrop,
        dropBiome: options?.dropBiome,
      });
    }
    const rosterMythicDrop = rollRosterMythicDrop(
      enemyTier,
      now + 1,
      isBoss ? 1.8 : 1,
      heroArchetype,
      options?.dropBiome,
      enemyId,
      options?.dungeonTheme,
      options?.ascensionId
    );
    if (rosterMythicDrop) {
      drops.push(rosterMythicDrop);
    }
    const ultraDrop = rollUltraMythicDrop(
      now + 2,
      (isBoss ? 1.5 : 1) * (options?.ultraMythicRateMult ?? 1),
      heroArchetype,
      enemyTier,
      options?.ascensionId
    );
    if (ultraDrop) {
      drops.push({
        ...ultraDrop,
        dropBiome: options?.dropBiome,
      });
    }
  }

  return drops;
}

const RAID_MYTHIC_CLASSES: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'blood_mage',
];

export function getBalancedRaidMythicPool(): LootItemTemplate[] {
  return COMPLETE_MYTHIC_ROSTER_176;
}

export function rollRaidLootDrops(
  raidBossId: string,
  raidTier: number,
  heroArchetype?: ArchetypeId,
  intensity: RaidIntensity = 'standard',
  ascensionId?: ClassAscensionId | null,
  ultraMythicRateMult = 1
): LootItemInstance[] {
  const now = Date.now();
  const cfg = getRaidIntensityConfig(intensity);
  const clampedTier = Math.max(5, Math.min(10, Math.round(raidTier)));
  const bossSpecific = TIER_5_TO_10_RAID_GEAR_POOL.filter((t) => t.raidBossId === raidBossId);
  const exactTierPool = TIER_5_TO_10_RAID_GEAR_POOL.filter(
    (t) => (t.minTier ?? 5) === clampedTier
  );
  const tierEligible = TIER_5_TO_10_RAID_GEAR_POOL.filter(
    (t) => (t.minTier ?? 5) <= clampedTier
  );
  const primaryPool =
    bossSpecific.length > 0
      ? bossSpecific
      : exactTierPool.length > 0
      ? exactTierPool
      : tierEligible.length > 0
      ? tierEligible
      : TIER_5_TO_10_RAID_GEAR_POOL;

  const pickRaidOrnateDrop = (usedTemplateIds: Set<string>, preferClassBias: number): LootItemTemplate | undefined => {
    const fallbackPool = tierEligible.length > 0 ? tierEligible : TIER_5_TO_10_RAID_GEAR_POOL;
    const unpickedPrimary = primaryPool.filter((t) => !usedTemplateIds.has(t.templateId));
    const baseCandidates = unpickedPrimary.length > 0 ? unpickedPrimary : fallbackPool.filter((t) => !usedTemplateIds.has(t.templateId));
    const pool = baseCandidates.length > 0 ? baseCandidates : primaryPool;
    const classMatching = heroArchetype
      ? pool.filter((t) => hasNativeClassAffinity(t, heroArchetype, ascensionId))
      : [];
    const finalPool =
      classMatching.length > 0 && Math.random() < preferClassBias ? classMatching : pool;
    return finalPool[Math.floor(Math.random() * finalPool.length)];
  };

  const drops: LootItemInstance[] = [];
  const usedIds = new Set<string>();
  const classBias = intensity === 'mythic' ? 0.85 : intensity === 'hardened' ? 0.78 : 0.7;
  const isAscendedTier12 = raidTier >= 12;
  const totalOrnateRolls =
    cfg.guaranteedDrops + (isAscendedTier12 ? 1 : 0) + (Math.random() < cfg.extraDropChance ? 1 : 0);

  for (let i = 0; i < totalOrnateRolls; i++) {
    const picked = pickRaidOrnateDrop(usedIds, classBias);
    if (!picked) continue;
    usedIds.add(picked.templateId);
    const instId = `raid-gear-${now}-${i + 1}-${Math.random().toString(36).slice(2, 7)}`;
    drops.push({
      instanceId: instId,
      templateId: picked.templateId,
      affixes: rollProceduralAffixesForItem(picked, picked.rarity, clampedTier, instId),
      acquiredAtTurnOrTime: now + i,
    });
  }

  // Mythic Raid roll from Tier 7-10 roster — class-locked to heroArchetype (plus Mage gear for Astral Sword-Dancer)
  const raidMythicTierCap = Math.max(7, clampedTier);
  const raidMythics = MYTHIC_ROSTER_160.filter(
    (t) =>
      (t.minTier ?? 7) <= raidMythicTierCap &&
      (!heroArchetype || isItemUsableByClass(t, heroArchetype, ascensionId))
  );
  const rollRaidMythicDrop = (): LootItemInstance | null => {
    if (raidMythics.length === 0) return null;
    const unpickedAll = raidMythics.filter((t) => !usedIds.has(t.templateId));
    const pool = unpickedAll.length > 0 ? unpickedAll : raidMythics;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return null;
    usedIds.add(picked.templateId);
    const instId = `raid-mythic-${now}-${Math.random().toString(36).slice(2, 7)}`;
    return {
      instanceId: instId,
      templateId: picked.templateId,
      rarity: 'Mythic',
      rarityRollPct: 800,
      affixes: rollProceduralAffixesForItem(picked, 'Mythic', clampedTier, instId),
      acquiredAtTurnOrTime: now + 10,
    };
  };

  if (clampedTier >= 7 && Math.random() < cfg.mythicGearChance) {
    const mythicDrop = rollRaidMythicDrop();
    if (mythicDrop) drops.push(mythicDrop);
  }

  // Independent Ultra-Mythic Raid roll (Tier 10+)
  const ultraMythicDrop = rollUltraMythicDrop(
    now + 11,
    Math.max(1, ultraMythicRateMult),
    heroArchetype,
    clampedTier,
    ascensionId
  );
  if (ultraMythicDrop) {
    drops.push(ultraMythicDrop);
  }

  return drops;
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
}

export function rollConsumableDrops(
  enemyTier: number,
  isBoss: boolean,
  isRaid?: boolean,
  isBossRuneSpawn?: boolean
): ConsumableDrops {
  const raidDrop = isBossRuneSpawn ? null : rollRaidConsumableDrop(enemyTier, isBoss, isRaid);
  if (isRaid) {
    return {
      healthPotions: 3,
      manaPotions: 4,
      energyPotions: 0,
      cleansingPotions: 2,
      torches: 1,
      viewDistancePotions: 1,
      bossRunes: 1,
      raidRunes: raidDrop?.count ?? 1,
    };
  }
  if (isBoss) {
    // Bosses summoned via Boss Runes grant 50% material/consumable rewards vs natural world bosses
    if (isBossRuneSpawn) {
      return {
        healthPotions: 1,
        manaPotions: Math.random() < 0.75 ? 1 : 0,
        energyPotions: 0,
        cleansingPotions: Math.random() < 0.5 ? 1 : 0,
        torches: Math.random() < 0.4 ? 1 : 0,
        viewDistancePotions: Math.random() < 0.25 ? 1 : 0,
      };
    }
    return {
      healthPotions: 2,
      manaPotions: 2,
      energyPotions: 0,
      cleansingPotions: 1 + (Math.random() < 0.45 ? 1 : 0),
      torches: Math.random() < 0.65 ? 1 : 0,
      viewDistancePotions: Math.random() < 0.45 ? 1 : 0,
      bossRunes: Math.random() < 0.4 ? 1 : 0,
      raidRunes: raidDrop?.count ?? (enemyTier >= 4 && Math.random() < 0.35 ? 1 : 0),
    };
  }

  let healthPotions = 0;
  let manaPotions = 0;
  let cleansingPotions = 0;
  let torches = 0;
  let viewDistancePotions = 0;
  let bossRunes = 0;
  const raidRunes = raidDrop?.count ?? 0;

  // Guaranteed primary consumable drop from every mob (including Cleansing Potions & class-named Mana Potions!)
  const primaryRoll = Math.random();
  if (primaryRoll < 0.42) healthPotions += 1;
  else if (primaryRoll < 0.84) manaPotions += 1;
  else cleansingPotions += 1;

  // Tier-scaled bonus consumable chance (40%–75%)
  const bonusChance = Math.min(0.75, 0.4 + enemyTier * 0.04);
  if (Math.random() < bonusChance) {
    const secondaryRoll = Math.random();
    if (secondaryRoll < 0.28) healthPotions += 1;
    else if (secondaryRoll < 0.66) manaPotions += 1;
    else if (secondaryRoll < 0.84) cleansingPotions += 1;
    else if (secondaryRoll < 0.94) torches += 1;
    else viewDistancePotions += 1;
  }

  // Rare Boss Rune drop from ambient elites/patrols (8% + 1% per tier)
  if (Math.random() < Math.min(0.18, 0.08 + enemyTier * 0.01)) {
    bossRunes += 1;
  }

  return {
    healthPotions,
    manaPotions,
    energyPotions: 0,
    ...(cleansingPotions > 0 ? { cleansingPotions } : {}),
    ...(torches > 0 ? { torches } : {}),
    ...(viewDistancePotions > 0 ? { viewDistancePotions } : {}),
    ...(bossRunes > 0 ? { bossRunes } : {}),
    ...(raidRunes > 0 ? { raidRunes } : {}),
  };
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
  });
  // Ensure every chest grants at least 1 Cleansing Potion, Torches/View Potions, and a chance at Firepike or Runes!
  if (gearDrops.length === 0 && Math.random() < 0.75) {
    const firepike = EQUIPMENT_LOOT_POOL.find((t) => t.templateId === 'weapon_firepike');
    if (firepike) {
      gearDrops.push({
        instanceId: `chest-fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        templateId: firepike.templateId,
        acquiredAtTurnOrTime: Date.now(),
      });
    }
  }
  const consumables: ConsumableDrops = {
    healthPotions: 1 + (Math.random() < 0.5 ? 1 : 0),
    manaPotions: 2,
    energyPotions: 0,
    cleansingPotions: 1 + (Math.random() < 0.55 ? 1 : 0),
    torches: 1 + (Math.random() < 0.5 ? 1 : 0),
    viewDistancePotions: Math.random() < 0.65 ? 1 : 0,
    bossRunes: Math.random() < 0.5 ? 1 : 0,
    raidRunes: clampedTier >= 3 && Math.random() < 0.35 ? 1 : 0,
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
 * Computes Infernal Reckoning spoils upon dying to infinite-HP Beelzebub.
 * Currencies, Reaped Souls, consumables, and earned roll brackets scale with total damageDealt.
 * Equipment rolls draw from the ENTIRE game's loot pool (all biomes, raids, dungeons,
 * world events, collectibles, Mythics & Ultra-Mythics) with strictly halved (0.5x) drop rates.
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
  const now = Date.now();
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

  // Halved (0.5x) consumable drop rates scaled across damage brackets
  const dmgScale = Math.min(4, Math.max(0.5, Math.log10(Math.max(100, dmg)) - 2));
  const healthPotions = Math.random() < 0.5 ? (dmg >= 250_000 && Math.random() < 0.5 ? 2 : 1) : 0;
  const manaPotions = Math.random() < 0.5 ? (dmg >= 250_000 && Math.random() < 0.5 ? 2 : 1) : 0;
  const cleansingPotions = dmg >= 40_000 && Math.random() < 0.4 ? 1 : 0;
  const torches = dmg >= 60_000 && Math.random() < 0.32 ? 1 : 0;
  const viewDistancePotions = dmg >= 100_000 && Math.random() < 0.22 ? 1 : 0;
  const bossRunes = dmg >= 150_000 && Math.random() < Math.min(0.45, 0.18 * dmgScale * 0.5) ? 1 : 0;
  const raidRunes = dmg >= 500_000 && Math.random() < Math.min(0.45, 0.25 * dmgScale * 0.5) ? 1 : 0;

  // Whole-game non-Mythic pool: every single non-Mythic item across regions, dungeons, events & raids
  const wholeGameNonMythicPool = EQUIPMENT_LOOT_POOL.filter((t) => t.rarity !== 'Mythic');
  const rollHalvedRarity = (): LootRarity => {
    const r = Math.random() * 100;
    const highDmgShift = dmg >= 2_500_000 ? 18 : dmg >= 350_000 ? 10 : dmg >= 50_000 ? 4 : 0;
    if (r < 12 + highDmgShift) return 'Ornate';
    if (r < 34 + highDmgShift * 1.4) return 'Legendary';
    if (r < 62 + highDmgShift * 0.8) return 'Advanced';
    if (r < 84) return 'Standard';
    return 'Basic';
  };

  // Damage brackets unlock additional independent whole-game rolls; every roll uses a strictly halved (0.5x) drop rate
  const gearRollBrackets: { threshold: number; normalDropRate: number }[] = [
    { threshold: 1, normalDropRate: 0.6 },
    { threshold: 25_000, normalDropRate: 0.6 },
    { threshold: 120_000, normalDropRate: 0.65 },
    { threshold: 450_000, normalDropRate: 0.8 },
    { threshold: 1_500_000, normalDropRate: 0.9 },
    { threshold: 5_000_000, normalDropRate: 1.0 },
    { threshold: 15_000_000, normalDropRate: 1.0 },
  ];

  const droppedLoot: LootItemInstance[] = [];
  const usedIds = new Set<string>();

  gearRollBrackets.forEach((bracket, idx) => {
    if (dmg < bracket.threshold) return;
    const halvedRate = bracket.normalDropRate * 0.5;
    if (Math.random() >= halvedRate) return;
    const classFiltered =
      heroArchetype && Math.random() < 0.7
        ? wholeGameNonMythicPool.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId))
        : wholeGameNonMythicPool;
    const unpicked = (classFiltered.length > 0 ? classFiltered : wholeGameNonMythicPool).filter(
      (t) => !usedIds.has(t.templateId)
    );
    const pool = unpicked.length > 0 ? unpicked : wholeGameNonMythicPool;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return;
    usedIds.add(picked.templateId);
    const rarity =
      picked.isRaidGear || picked.isDungeonGear || picked.isWorldEventGear
        ? picked.rarity
        : rollHalvedRarity();
    droppedLoot.push({
      instanceId: `beelzebub-loot-${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      templateId: picked.templateId,
      rarity,
      rarityRollPct: rollRarityRollPct(rarity),
      dropBiome: picked.biome ?? 'australia',
      acquiredAtTurnOrTime: now + idx,
    });
  });

  // Whole-game Mythic Collectible, Roster Mythic (160), and Ultra-Mythic (16) rolls at strictly 0.5x rates
  const mythicThresholds = [1, 250_000, 1_500_000, 5_000_000, 15_000_000];
  mythicThresholds.forEach((threshold, idx) => {
    if (dmg < threshold) return;
    const collectible = rollMythicCollectibleDrop(now + 20 + idx, 0.5, heroArchetype, ascensionId);
    if (collectible && !usedIds.has(collectible.templateId)) {
      usedIds.add(collectible.templateId);
      droppedLoot.push(collectible);
    }
    const rosterMythic = rollRosterMythicDrop(
      10,
      now + 40 + idx,
      0.5,
      heroArchetype,
      undefined,
      undefined,
      undefined,
      ascensionId
    );
    if (rosterMythic && !usedIds.has(rosterMythic.templateId)) {
      usedIds.add(rosterMythic.templateId);
      droppedLoot.push(rosterMythic);
    }
    const ultraMythic = rollUltraMythicDrop(
      now + 60 + idx,
      0.5,
      heroArchetype,
      10,
      ascensionId
    );
    if (ultraMythic && !usedIds.has(ultraMythic.templateId)) {
      usedIds.add(ultraMythic.templateId);
      droppedLoot.push(ultraMythic);
    }
  });

  return {
    xpGained,
    goldGained,
    soulsGained,
    reapedSoulsGained,
    droppedLoot,
    droppedConsumables: {
      healthPotions,
      manaPotions,
      energyPotions: 0,
      ...(cleansingPotions > 0 ? { cleansingPotions } : {}),
      ...(torches > 0 ? { torches } : {}),
      ...(viewDistancePotions > 0 ? { viewDistancePotions } : {}),
      ...(bossRunes > 0 ? { bossRunes } : {}),
      ...(raidRunes > 0 ? { raidRunes } : {}),
    },
  };
}




