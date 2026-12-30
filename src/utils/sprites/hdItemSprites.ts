// Client-side 3x3 sprite sheet slicer, connected-component sub-splitter,
// chroma-key processor & rarity/lore palette shifter for all 64-bit retro pixel art
// equipment, consumables, summoning runes, treasure chests & wearable crowns.
// Never imports binary image files directly so Node/tsx tooling remains unaffected.

import type { CrownAccessoryId } from '../../types/game';
import {
  getMidwinterWeaponCanvas,
  isMidwinterWeaponSpriteKey,
  subscribeMidwinterSnowmanSprites,
} from './midwinterSnowmanSprites';
import {
  createCoalescedNotifier,
  disposeCanvas,
  enqueueImageLoad,
} from './hdSpriteQueue';
import {
  enforceHardAlphaAndCrispOutline,
  stripWhiteHaloAndSnapAlpha,
} from './spriteEdgeCleaner';

export type HdItemBaseKey =
  | 'base_khopesh'
  | 'base_cleaver'
  | 'base_labrys'
  | 'base_spear'
  | 'base_wand'
  | 'base_staff'
  | 'base_kukri'
  | 'base_twin_fangs'
  | 'base_warclub'
  | 'base_katar'
  | 'base_buckler'
  | 'base_tower_shield'
  | 'base_tome'
  | 'base_orb'
  | 'base_helmet'
  | 'base_breastplate'
  | 'base_robe'
  | 'base_legs'
  | 'base_feet'
  | 'base_health_potion'
  | 'base_mana_potion'
  | 'base_energy_potion'
  | 'base_cleansing_potion'
  | 'base_view_potion'
  | 'base_torch'
  | 'base_boss_rune'
  | 'base_raid_rune'
  | 'base_chest'
  | 'base_scarab_amulet'
  | 'base_astrolabe_amulet'
  | 'base_jade_seal'
  | 'base_chalice'
  | 'crown_t6_starforged_circlet'
  | 'crown_t7_wyrmcrest_horns'
  | 'crown_t8_forge_laurel'
  | 'crown_t9_chancton_antlers'
  | 'crown_t10_pendragon_crown'
  | 'crown_t10_gaia_halo'
  | 'tablet_uruk_flood_ward'
  | 'macuahuitl_fifth_sun'
  | 'chakra_kurukshetra'
  | 'bronze_ding_nine_cauldrons'
  | 'aegis_of_knossos'
  | 'base_greece_kopis'
  | 'base_greece_keraunos'
  | 'base_rome_scutum'
  | 'base_greece_laurel'
  | 'base_hunter_bow'
  | 'base_war_bow'
  | 'base_astral_bow'
  | 'base_leather_quiver'
  | 'base_gilded_quiver'
  | 'base_astral_quiver'
  | 'base_light_crossbow'
  | 'base_siege_arbalest'
  | 'base_astral_crossbow';

type SheetSlotSpec =
  | { kind: 'single'; key: HdItemBaseKey }
  | { kind: 'dual'; keys: readonly [HdItemBaseKey, HdItemBaseKey] };

interface ItemSheetSpec {
  url: string;
  slots: readonly SheetSlotSpec[];
}

const ITEM_SHEETS: readonly ItemSheetSpec[] = [
  {
    url: '/src/assets/images/item_sheet_weapons_1_1795795941942.webp',
    slots: [
      { kind: 'single', key: 'base_khopesh' },
      { kind: 'single', key: 'base_cleaver' },
      { kind: 'single', key: 'base_labrys' },
      { kind: 'single', key: 'base_spear' },
      { kind: 'single', key: 'base_wand' },
      { kind: 'single', key: 'base_staff' },
      { kind: 'single', key: 'base_kukri' },
      { kind: 'single', key: 'base_twin_fangs' },
      { kind: 'dual', keys: ['base_warclub', 'base_katar'] },
    ],
  },
  {
    url: '/src/assets/images/item_sheet_armor_shields_1795795943644.webp',
    slots: [
      { kind: 'single', key: 'base_buckler' },
      { kind: 'single', key: 'base_tower_shield' },
      { kind: 'single', key: 'base_tome' },
      { kind: 'single', key: 'base_orb' },
      { kind: 'single', key: 'base_helmet' },
      { kind: 'single', key: 'base_breastplate' },
      { kind: 'single', key: 'base_robe' },
      { kind: 'single', key: 'base_legs' },
      { kind: 'single', key: 'base_feet' },
    ],
  },
  {
    url: '/src/assets/images/item_sheet_consumables_relics_1795795945381.webp',
    slots: [
      { kind: 'single', key: 'base_health_potion' },
      { kind: 'single', key: 'base_mana_potion' },
      { kind: 'single', key: 'base_energy_potion' },
      { kind: 'single', key: 'base_cleansing_potion' },
      { kind: 'single', key: 'base_view_potion' },
      { kind: 'single', key: 'base_torch' },
      { kind: 'single', key: 'base_boss_rune' },
      { kind: 'single', key: 'base_raid_rune' },
      { kind: 'single', key: 'base_chest' },
    ],
  },
  {
    url: '/src/assets/images/item_sheet_accessories_crowns_1795795945260.webp',
    slots: [
      { kind: 'single', key: 'base_scarab_amulet' },
      { kind: 'single', key: 'base_astrolabe_amulet' },
      { kind: 'dual', keys: ['base_jade_seal', 'base_chalice'] },
      { kind: 'single', key: 'crown_t6_starforged_circlet' },
      { kind: 'single', key: 'crown_t7_wyrmcrest_horns' },
      { kind: 'single', key: 'crown_t8_forge_laurel' },
      { kind: 'single', key: 'crown_t9_chancton_antlers' },
      { kind: 'single', key: 'crown_t10_pendragon_crown' },
      { kind: 'single', key: 'crown_t10_gaia_halo' },
    ],
  },
  {
    url: '/src/assets/images/relics_greece_items_sheet_1795973297468.webp',
    slots: [
      { kind: 'single', key: 'tablet_uruk_flood_ward' },
      { kind: 'single', key: 'macuahuitl_fifth_sun' },
      { kind: 'single', key: 'chakra_kurukshetra' },
      { kind: 'single', key: 'bronze_ding_nine_cauldrons' },
      { kind: 'single', key: 'aegis_of_knossos' },
      { kind: 'single', key: 'base_greece_kopis' },
      { kind: 'single', key: 'base_greece_keraunos' },
      { kind: 'single', key: 'base_rome_scutum' },
      { kind: 'single', key: 'base_greece_laurel' },
    ],
  },
  {
    url: '/src/assets/images/item_sheet_bows_quivers_crossbows_1796156770460.webp',
    slots: [
      { kind: 'single', key: 'base_hunter_bow' },
      { kind: 'single', key: 'base_war_bow' },
      { kind: 'single', key: 'base_astral_bow' },
      { kind: 'single', key: 'base_leather_quiver' },
      { kind: 'single', key: 'base_gilded_quiver' },
      { kind: 'single', key: 'base_astral_quiver' },
      { kind: 'single', key: 'base_light_crossbow' },
      { kind: 'single', key: 'base_siege_arbalest' },
      { kind: 'single', key: 'base_astral_crossbow' },
    ],
  },
];

export interface ItemPaletteShift {
  hue: number;
  sat: number;
  /** Subtle tint applied to neutral steels/leathers so rarity tiers read distinctly (0..0.45). */
  neutralWash?: number;
  /** Optional lightness multiplier around midtones (e.g. 0.92..1.08). */
  lightMul?: number;
}

export interface ItemSpriteMapping {
  base: HdItemBaseKey;
  shift?: ItemPaletteShift;
}

const RARITY_SHIFTS = {
  basic: { hue: 32, sat: 0.28, neutralWash: 0.14, lightMul: 0.96 } satisfies ItemPaletteShift,
  standard: { hue: 142, sat: 0.56, neutralWash: 0.18, lightMul: 1.0 } satisfies ItemPaletteShift,
  advanced: { hue: 212, sat: 0.72, neutralWash: 0.26, lightMul: 1.02 } satisfies ItemPaletteShift,
  legendary: { hue: 274, sat: 0.78, neutralWash: 0.30, lightMul: 1.03 } satisfies ItemPaletteShift,
  ornate: { hue: 356, sat: 0.82, neutralWash: 0.32, lightMul: 1.02 } satisfies ItemPaletteShift,
  mythic: { hue: 43, sat: 0.92, neutralWash: 0.36, lightMul: 1.06 } satisfies ItemPaletteShift,
  duat: { hue: 266, sat: 0.86, neutralWash: 0.32, lightMul: 1.04 } satisfies ItemPaletteShift,
  fire: { hue: 22, sat: 0.88, neutralWash: 0.30, lightMul: 1.05 } satisfies ItemPaletteShift,
  emerald: { hue: 156, sat: 0.78, neutralWash: 0.26, lightMul: 1.02 } satisfies ItemPaletteShift,
};

export const HD_ITEM_KEY_MAP: Record<string, ItemSpriteMapping> = {
  // Direct consumables, runes, chests & standalone crowns
  item_health_potion: { base: 'base_health_potion' },
  item_mana_potion: { base: 'base_mana_potion' },
  item_energy_potion: { base: 'base_energy_potion' },
  item_cleansing_potion: { base: 'base_cleansing_potion' },
  item_view_potion: { base: 'base_view_potion' },
  item_torch: { base: 'base_torch' },
  item_boss_rune: { base: 'base_boss_rune' },
  item_raid_rune: { base: 'base_raid_rune' },
  item_treasure_chest: { base: 'base_chest' },

  item_crown_t6_starforged_circlet: { base: 'crown_t6_starforged_circlet' },
  item_crown_t7_wyrmcrest_horns: { base: 'crown_t7_wyrmcrest_horns' },
  item_crown_t8_forge_laurel: { base: 'crown_t8_forge_laurel' },
  item_crown_t9_chancton_antlers: { base: 'crown_t9_chancton_antlers' },
  item_crown_t10_pendragon_crown: { base: 'crown_t10_pendragon_crown' },
  item_crown_t10_gaia_halo: { base: 'crown_t10_gaia_halo' },
  item_crown_duelist_card_crest: { base: 'crown_t6_starforged_circlet', shift: RARITY_SHIFTS.emerald },
  item_crown_duelist_crimson_beret: { base: 'crown_t8_forge_laurel', shift: RARITY_SHIFTS.ornate },
  item_crown_duelist_jade_plume: { base: 'crown_t9_chancton_antlers', shift: RARITY_SHIFTS.emerald },
  item_crown_duelist_scarab_circlet: { base: 'crown_t6_starforged_circlet', shift: RARITY_SHIFTS.advanced },
  item_crown_duelist_tengu_crest: { base: 'crown_t7_wyrmcrest_horns', shift: RARITY_SHIFTS.ornate },
  item_crown_duelist_astral_tiara: { base: 'crown_t10_gaia_halo', shift: RARITY_SHIFTS.fire },

  // Raid Summoning Relics (Tier 5 - 10)
  item_raid_relic_t5: { base: 'base_raid_rune', shift: RARITY_SHIFTS.emerald },
  item_raid_relic_t6: { base: 'base_raid_rune', shift: RARITY_SHIFTS.advanced },
  item_raid_relic_t7: { base: 'base_raid_rune', shift: RARITY_SHIFTS.ornate },
  item_raid_relic_t8: { base: 'base_raid_rune' }, // native violet & gold
  item_raid_relic_t9: { base: 'base_raid_rune', shift: { hue: 188, sat: 0.85, neutralWash: 0.28, lightMul: 1.04 } },
  item_raid_relic_t10: { base: 'base_raid_rune', shift: RARITY_SHIFTS.mythic },

  // Weapons
  item_basic_copper_khopesh: { base: 'base_khopesh' },
  item_basic_cedar_wand: { base: 'base_wand' },
  item_std_lapis_wand: { base: 'base_wand' },
  item_adv_astral_wand: { base: 'base_wand' },
  item_leg_amethyst_wand: { base: 'base_wand' },
  item_orn_solar_wand: { base: 'base_wand' },
  item_mythic_omnimancer_wand: { base: 'base_wand' },
  item_basic_flint_dirk: { base: 'base_kukri', shift: RARITY_SHIFTS.basic },
  item_weapon_firepike: { base: 'base_spear', shift: RARITY_SHIFTS.fire },
  item_std_bronze_cleaver: { base: 'base_cleaver' },
  item_std_lapis_rod: { base: 'base_wand', shift: { hue: 222, sat: 0.82, neutralWash: 0.16 } },
  item_std_obsidian_macana: { base: 'base_khopesh', shift: RARITY_SHIFTS.standard },
  item_adv_vajra_spear: { base: 'base_spear' },
  item_adv_agni_censer_staff: { base: 'base_staff', shift: RARITY_SHIFTS.fire },
  item_adv_serpent_kukri: { base: 'base_kukri', shift: RARITY_SHIFTS.emerald },
  item_leg_marduk_cleaver: { base: 'base_cleaver', shift: RARITY_SHIFTS.legendary },
  item_leg_babylon_grimoire_staff: { base: 'base_staff', shift: RARITY_SHIFTS.legendary },
  item_leg_xibalba_twin_fangs: { base: 'base_twin_fangs', shift: RARITY_SHIFTS.duat },
  item_orn_crimson_labrys: { base: 'base_labrys' },
  item_orn_brahmanda_scepter: { base: 'base_staff', shift: RARITY_SHIFTS.ornate },
  item_orn_tezcat_mirror_blade: { base: 'base_kukri', shift: RARITY_SHIFTS.ornate },
  item_apep_fangs_unlit_duat: { base: 'base_twin_fangs', shift: RARITY_SHIFTS.mythic },
  item_talos_ichor_kris: { base: 'base_kukri', shift: RARITY_SHIFTS.mythic },
  item_raid_royal_oak_club: { base: 'base_warclub' },
  item_raid_leek_lance: { base: 'base_spear', shift: RARITY_SHIFTS.emerald },

  // Bows (1H)
  item_basic_hunter_bow: { base: 'base_hunter_bow' },
  item_std_recurve_bow: { base: 'base_hunter_bow', shift: RARITY_SHIFTS.standard },
  item_adv_composite_bow: { base: 'base_war_bow' },
  item_leg_shadow_warbow: { base: 'base_war_bow', shift: RARITY_SHIFTS.duat },
  item_orn_astral_runebow: { base: 'base_astral_bow' },

  // Crossbows (2H)
  item_basic_light_crossbow: { base: 'base_light_crossbow' },
  item_std_iron_crossbow: { base: 'base_light_crossbow', shift: RARITY_SHIFTS.standard },
  item_adv_siege_arbalest: { base: 'base_siege_arbalest' },
  item_leg_repeating_crossbow: { base: 'base_siege_arbalest', shift: RARITY_SHIFTS.legendary },
  item_orn_astral_crossbow: { base: 'base_astral_crossbow' },

  // Dedicated Scythes (rendered procedurally at 64x64 HD)
  item_basic_iron_scythe: { base: 'base_cleaver' },
  item_std_crimson_scythe: { base: 'base_cleaver' },
  item_adv_sanguine_scythe: { base: 'base_cleaver' },
  item_leg_stygian_scythe: { base: 'base_cleaver' },
  item_orn_harbinger_scythe: { base: 'base_cleaver' },

  // Off-Hands
  item_basic_reed_buckler: { base: 'base_buckler' },
  item_basic_clay_tablet_focus: { base: 'base_tome', shift: RARITY_SHIFTS.basic },
  item_std_hoplon_rim: { base: 'base_buckler', shift: RARITY_SHIFTS.standard },
  item_std_monsoon_tome: { base: 'base_tome', shift: RARITY_SHIFTS.emerald },
  item_std_parrying_katar: { base: 'base_katar' },
  item_adv_bullhorn_shield: { base: 'base_tower_shield' },
  item_adv_astrologer_orb: { base: 'base_orb' },
  item_adv_obsidian_buckler: { base: 'base_buckler', shift: RARITY_SHIFTS.advanced },
  item_adv_soma_chalice: { base: 'base_chalice' },
  item_leg_phalanx_mirror: { base: 'base_tower_shield', shift: RARITY_SHIFTS.legendary },
  item_leg_veda_yantra_wheel: { base: 'base_orb', shift: RARITY_SHIFTS.legendary },
  item_leg_smoke_gauntlet: { base: 'base_katar', shift: RARITY_SHIFTS.duat },
  item_leg_feathered_encyclopaedia: { base: 'base_tome', shift: RARITY_SHIFTS.legendary },
  item_orn_caldera_tower: { base: 'base_tower_shield', shift: RARITY_SHIFTS.ornate },
  item_orn_oracle_pythia_censer: { base: 'base_chalice', shift: RARITY_SHIFTS.ornate },
  item_orn_scorpion_stiletto: { base: 'base_katar', shift: RARITY_SHIFTS.ornate },
  item_apep_mirror_ra_barge: { base: 'base_orb', shift: RARITY_SHIFTS.mythic },
  item_raid_iron_grate_bulwark: { base: 'base_tower_shield', shift: RARITY_SHIFTS.ornate },
  item_raid_pendragon_focus: { base: 'base_orb', shift: RARITY_SHIFTS.mythic },
  item_basic_leather_quiver: { base: 'base_leather_quiver' },
  item_std_barbed_quiver: { base: 'base_leather_quiver', shift: RARITY_SHIFTS.standard },
  item_adv_venom_quiver: { base: 'base_gilded_quiver', shift: RARITY_SHIFTS.emerald },
  item_leg_gilded_quiver: { base: 'base_gilded_quiver' },
  item_orn_astral_quiver: { base: 'base_astral_quiver' },

  // Helmets & Crowns
  item_basic_helmet: { base: 'base_helmet', shift: RARITY_SHIFTS.basic },
  item_std_helmet: { base: 'base_helmet' },
  item_adv_helmet: { base: 'base_helmet', shift: RARITY_SHIFTS.advanced },
  item_leg_helmet: { base: 'base_helmet', shift: RARITY_SHIFTS.legendary },
  item_orn_helmet: { base: 'base_helmet', shift: RARITY_SHIFTS.ornate },
  item_raid_chancton_crown: { base: 'crown_t9_chancton_antlers' },
  item_apep_crown_horizon_eater: { base: 'crown_t7_wyrmcrest_horns', shift: RARITY_SHIFTS.duat },

  // Armor
  item_basic_linen_cuirass: { base: 'base_breastplate', shift: RARITY_SHIFTS.basic },
  item_std_phalanx_breastplate: { base: 'base_breastplate', shift: RARITY_SHIFTS.standard },
  item_std_scribe_vestments: { base: 'base_robe', shift: { hue: 36, sat: 0.78, neutralWash: 0.22 } },
  item_std_jaguar_brigandine: { base: 'base_breastplate', shift: RARITY_SHIFTS.emerald },
  item_adv_zhou_scale_mail: { base: 'base_breastplate', shift: RARITY_SHIFTS.advanced },
  item_adv_astral_silk_robe: { base: 'base_robe' },
  item_adv_corsair_leather: { base: 'base_robe', shift: { hue: 196, sat: 0.65, neutralWash: 0.18, lightMul: 0.94 } },
  item_leg_terracotta_lamellar: { base: 'base_breastplate', shift: RARITY_SHIFTS.legendary },
  item_leg_duat_star_mantle: { base: 'base_robe', shift: RARITY_SHIFTS.duat },
  item_leg_night_jaguar_cloak: { base: 'base_robe', shift: { hue: 280, sat: 0.66, neutralWash: 0.22, lightMul: 0.92 } },
  item_orn_warlord_mantle: { base: 'base_breastplate', shift: RARITY_SHIFTS.ornate },
  item_orn_demiurge_raiment: { base: 'base_robe', shift: RARITY_SHIFTS.ornate },
  item_orn_crimson_shinobi_garb: { base: 'base_robe', shift: { hue: 354, sat: 0.86, neutralWash: 0.28, lightMul: 0.94 } },
  item_apep_duat_star_shroud: { base: 'base_robe', shift: RARITY_SHIFTS.mythic },
  item_talos_brass_carapace: { base: 'base_breastplate', shift: RARITY_SHIFTS.mythic },
  item_raid_wealden_plate: { base: 'base_breastplate', shift: RARITY_SHIFTS.fire },

  // Legs
  item_basic_legs: { base: 'base_legs', shift: RARITY_SHIFTS.basic },
  item_std_legs: { base: 'base_legs', shift: RARITY_SHIFTS.standard },
  item_adv_legs: { base: 'base_legs', shift: RARITY_SHIFTS.advanced },
  item_leg_legs: { base: 'base_legs', shift: RARITY_SHIFTS.legendary },
  item_orn_legs: { base: 'base_legs', shift: RARITY_SHIFTS.ornate },
  item_raid_wyrmscale_greaves: { base: 'base_legs', shift: RARITY_SHIFTS.emerald },

  // Feet
  item_basic_feet: { base: 'base_feet', shift: RARITY_SHIFTS.basic },
  item_std_feet: { base: 'base_feet', shift: RARITY_SHIFTS.standard },
  item_adv_feet: { base: 'base_feet', shift: RARITY_SHIFTS.advanced },
  item_leg_feet: { base: 'base_feet', shift: RARITY_SHIFTS.legendary },
  item_orn_feet: { base: 'base_feet', shift: RARITY_SHIFTS.ornate },
  item_raid_chalk_treads: { base: 'base_feet', shift: RARITY_SHIFTS.mythic },

  // Amulets & Relics
  item_basic_clay_seal: { base: 'base_jade_seal', shift: RARITY_SHIFTS.basic },
  item_basic_river_pebble: { base: 'base_astrolabe_amulet', shift: { hue: 204, sat: 0.26, neutralWash: 0.16 } },
  item_std_carnelian_beads: { base: 'base_scarab_amulet', shift: RARITY_SHIFTS.fire },
  item_std_lapis_scarab: { base: 'base_scarab_amulet' },
  item_adv_stepwell_astrolabe: { base: 'base_astrolabe_amulet' },
  item_leg_jade_seal_haojing: { base: 'base_jade_seal' },
  item_orn_obsidian_heart_vessel: { base: 'base_scarab_amulet', shift: RARITY_SHIFTS.ornate },
  item_orn_crimson_bell_cauldrons: { base: 'base_chalice', shift: RARITY_SHIFTS.ornate },
  item_talos_ankle_seal: { base: 'base_astrolabe_amulet', shift: RARITY_SHIFTS.mythic },

  // World Relics & Bespoke Greece / Rome Signatures
  tablet_uruk_flood_ward: { base: 'tablet_uruk_flood_ward' },
  macuahuitl_fifth_sun: { base: 'macuahuitl_fifth_sun' },
  chakra_kurukshetra: { base: 'chakra_kurukshetra' },
  bronze_ding_nine_cauldrons: { base: 'bronze_ding_nine_cauldrons' },
  aegis_of_knossos: { base: 'aegis_of_knossos' },
  item_greece_kopis: { base: 'base_greece_kopis' },
  item_greece_keraunos_staff: { base: 'base_greece_keraunos' },
  item_rome_eagle_scutum: { base: 'base_rome_scutum' },
  item_greece_laurel_circlet: { base: 'base_greece_laurel' },
};

const CROWN_TO_BASE_KEY: Partial<Record<CrownAccessoryId, HdItemBaseKey>> = {
  t6_starforged_circlet: 'crown_t6_starforged_circlet',
  t7_wyrmcrest_horns: 'crown_t7_wyrmcrest_horns',
  t8_forge_laurel: 'crown_t8_forge_laurel',
  t9_chancton_antlers: 'crown_t9_chancton_antlers',
  t10_pendragon_crown: 'crown_t10_pendragon_crown',
  t10_gaia_halo: 'crown_t10_gaia_halo',
};

const DUELIST_CROWN_TO_ITEM_KEY: Partial<Record<CrownAccessoryId, string>> = {
  duelist_card_crest: 'item_crown_duelist_card_crest',
  duelist_crimson_beret: 'item_crown_duelist_crimson_beret',
  duelist_jade_plume: 'item_crown_duelist_jade_plume',
  duelist_scarab_circlet: 'item_crown_duelist_scarab_circlet',
  duelist_tengu_crest: 'item_crown_duelist_tengu_crest',
  duelist_astral_tiara: 'item_crown_duelist_astral_tiara',
};

interface BaseCellRef {
  sheet: ItemSheetSpec;
  slotIdx: number;
  subIdx: number; // 0 for single, 0 or 1 for dual
}

const BASE_KEY_TO_SLOT = new Map<HdItemBaseKey, BaseCellRef>();
for (const sheet of ITEM_SHEETS) {
  sheet.slots.forEach((slot, slotIdx) => {
    if (slot.kind === 'single') {
      BASE_KEY_TO_SLOT.set(slot.key, { sheet, slotIdx, subIdx: 0 });
    } else {
      BASE_KEY_TO_SLOT.set(slot.keys[0], { sheet, slotIdx, subIdx: 0 });
      BASE_KEY_TO_SLOT.set(slot.keys[1], { sheet, slotIdx, subIdx: 1 });
    }
  });
}

// Per sheet URL -> array of 9 slot results (each slot holds 1 or 2 processed canvases)
const slicedSheetCache = new Map<string, HTMLCanvasElement[][]>();
const variantCanvasCache = new Map<string, HTMLCanvasElement>();
const proceduralScytheCache = new Map<string, HTMLCanvasElement>();
const loadingSheetUrls = new Set<string>();
const loadListeners = new Set<() => void>();

interface ScythePaletteSpec {
  outline: string;
  bladeDark: string;
  bladeMid: string;
  bladeEdge: string;
  haftLight: string;
  haftDark: string;
  collar: string;
  gem: string;
  aura?: string;
}

const SCYTHE_PALETTES: Record<string, ScythePaletteSpec> = {
  item_basic_iron_scythe: {
    outline: '#0B0F17',
    bladeDark: '#475569',
    bladeMid: '#94A3B8',
    bladeEdge: '#E2E8F0',
    haftDark: '#451A03',
    haftLight: '#92400E',
    collar: '#CBD5E1',
    gem: '#94A3B8',
  },
  item_std_crimson_scythe: {
    outline: '#0E1211',
    bladeDark: '#475569',
    bladeMid: '#CBD5E1',
    bladeEdge: '#FCA5A5',
    haftDark: '#064E3B',
    haftLight: '#10B981',
    collar: '#D4A24C',
    gem: '#EF4444',
  },
  item_adv_sanguine_scythe: {
    outline: '#090D16',
    bladeDark: '#1E3A8A',
    bladeMid: '#60A5FA',
    bladeEdge: '#E0F2FE',
    haftDark: '#1E293B',
    haftLight: '#475569',
    collar: '#38BDF8',
    gem: '#F43F5E',
    aura: 'rgba(56, 189, 248, 0.22)',
  },
  item_leg_stygian_scythe: {
    outline: '#12081C',
    bladeDark: '#581C87',
    bladeMid: '#A855F7',
    bladeEdge: '#F5D0FE',
    haftDark: '#2E1065',
    haftLight: '#6B21A8',
    collar: '#FBBF24',
    gem: '#E879F9',
    aura: 'rgba(168, 85, 247, 0.28)',
  },
  item_orn_harbinger_scythe: {
    outline: '#160409',
    bladeDark: '#7F1D1D',
    bladeMid: '#DC2626',
    bladeEdge: '#FFE4E6',
    haftDark: '#2A0E16',
    haftLight: '#6E1E2B',
    collar: '#FBBF24',
    gem: '#FB7185',
    aura: 'rgba(225, 29, 72, 0.34)',
  },
};

function buildProceduralScytheCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = proceduralScytheCache.get(key);
  if (cached) return cached;
  const spec = SCYTHE_PALETTES[key];
  if (!spec) return null;

  const size = 64;
  const hdSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = hdSize;
  canvas.height = hdSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(hdSize / size, hdSize / size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (spec.aura) {
    const glow = ctx.createRadialGradient(28, 22, 4, 28, 24, 28);
    glow.addColorStop(0, spec.aura);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  // Sweeping Crescent Reaper Blade (curving left & down from top-right collar)
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawBladePath = () => {
    ctx.beginPath();
    ctx.moveTo(47, 13);
    ctx.bezierCurveTo(31, 4, 12, 9, 6, 30);
    ctx.bezierCurveTo(4, 36, 7, 42, 10, 44);
    ctx.bezierCurveTo(10, 34, 17, 22, 34, 20);
    ctx.bezierCurveTo(40, 19.5, 45, 20, 48, 21);
    ctx.closePath();
  };

  drawBladePath();
  ctx.fillStyle = spec.bladeDark;
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();
  drawBladePath();
  ctx.fillStyle = spec.bladeMid;
  ctx.fill();

  // Inner gleaming curved cutting edge
  ctx.beginPath();
  ctx.moveTo(45, 19.5);
  ctx.bezierCurveTo(34, 18.5, 17, 21, 9.5, 41.5);
  ctx.bezierCurveTo(13, 30, 21, 22, 44, 16.5);
  ctx.closePath();
  ctx.fillStyle = spec.bladeEdge;
  ctx.fill();

  // Outer spine highlight ridge
  ctx.beginPath();
  ctx.moveTo(46, 13.5);
  ctx.bezierCurveTo(31, 6, 15, 10, 9.5, 26);
  ctx.strokeStyle = spec.bladeEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Rear counter-balance spike extending top-right
  ctx.beginPath();
  ctx.moveTo(47, 13);
  ctx.lineTo(57, 7);
  ctx.lineTo(51, 18);
  ctx.closePath();
  ctx.fillStyle = spec.bladeMid;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  // Long diagonal Reaper Haft from top-right to bottom-left + slight reaper hook curve
  ctx.beginPath();
  ctx.moveTo(50, 14);
  ctx.quadraticCurveTo(34, 31, 14, 54);
  ctx.lineWidth = 7.4;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(50, 14);
  ctx.quadraticCurveTo(34, 31, 14, 54);
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = spec.haftDark;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(49, 14);
  ctx.quadraticCurveTo(33.5, 30.5, 14, 53);
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = spec.haftLight;
  ctx.stroke();

  // Decorative Collar & Socketed Blood/Arcane Gem at the blade-haft joint
  ctx.beginPath();
  ctx.arc(47.5, 16.5, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = spec.collar;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(47.5, 16.5, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = spec.gem;
  ctx.fill();

  // Bottom pommel spike
  ctx.beginPath();
  ctx.arc(13.5, 54.5, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = spec.collar;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  proceduralScytheCache.set(key, canvas);
  return canvas;
}

interface WandPaletteSpec {
  shaftDark: string;
  shaftMid: string;
  shaftHighlight: string;
  metalDark: string;
  metalLight: string;
  gemDark: string;
  gemMid: string;
  gemCore: string;
  sparkAccent: string;
  triadSecondary?: string;
}

const proceduralWandCache = new Map<string, HTMLCanvasElement>();

const WAND_PALETTES: Record<string, WandPaletteSpec> = {
  item_basic_cedar_wand: {
    shaftDark: '#4A2B16',
    shaftMid: '#8A5A36',
    shaftHighlight: '#C48A5A',
    metalDark: '#7C4D25',
    metalLight: '#D4A24C',
    gemDark: '#B45309',
    gemMid: '#F59E0B',
    gemCore: '#FEF08A',
    sparkAccent: '#FDE047',
  },
  item_std_lapis_wand: {
    shaftDark: '#162A45',
    shaftMid: '#254E7A',
    shaftHighlight: '#5A8CC2',
    metalDark: '#856024',
    metalLight: '#EAB308',
    gemDark: '#047857',
    gemMid: '#10B981',
    gemCore: '#A7F3D0',
    sparkAccent: '#6EE7B7',
  },
  item_adv_astral_wand: {
    shaftDark: '#172033',
    shaftMid: '#2D4166',
    shaftHighlight: '#64748B',
    metalDark: '#64748B',
    metalLight: '#E2E8F0',
    gemDark: '#0369A1',
    gemMid: '#38BDF8',
    gemCore: '#E0F2FE',
    sparkAccent: '#7DD3FC',
  },
  item_leg_amethyst_wand: {
    shaftDark: '#260A42',
    shaftMid: '#581C87',
    shaftHighlight: '#9333EA',
    metalDark: '#A16207',
    metalLight: '#FACC15',
    gemDark: '#7E22CE',
    gemMid: '#C084FC',
    gemCore: '#FAF5FF',
    sparkAccent: '#E879F9',
  },
  item_orn_solar_wand: {
    shaftDark: '#3B0812',
    shaftMid: '#7F1D1D',
    shaftHighlight: '#DC2626',
    metalDark: '#B45309',
    metalLight: '#FDE047',
    gemDark: '#BE123C',
    gemMid: '#FB7185',
    gemCore: '#FFF1F2',
    sparkAccent: '#FDBA74',
  },
  item_mythic_omnimancer_wand: {
    shaftDark: '#120E24',
    shaftMid: '#2B2250',
    shaftHighlight: '#5B4B99',
    metalDark: '#A16207',
    metalLight: '#FEF08A',
    gemDark: '#0284C7',
    gemMid: '#38BDF8',
    gemCore: '#FEF9C3',
    sparkAccent: '#34D399',
    triadSecondary: '#F97316',
  },
};

function buildProceduralWandCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = proceduralWandCache.get(key);
  if (cached) return cached;
  const spec = WAND_PALETTES[key];
  if (!spec) return null;

  // Render on a crisp 32x32 pixel-art grid then nearest-neighbor upscale 2x to 64x64 with #090d16 dark ink outlines
  const grid = 32;
  const mini = document.createElement('canvas');
  mini.width = grid;
  mini.height = grid;
  const mctx = mini.getContext('2d', { willReadFrequently: true });
  if (!mctx) return null;
  mctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, color: string, w = 1, h = 1) => {
    mctx.fillStyle = color;
    mctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  // Diagonal 1-Handed Wand shaft (bottom-left grip (5,26) -> upper-right focus cradle (20,11))
  for (let i = 0; i <= 15; i++) {
    const x = 5 + i;
    const y = 26 - i;
    px(x, y + 1, spec.shaftDark);
    px(x, y, spec.shaftMid);
    px(x - 1, y, spec.shaftHighlight);
  }

  // Pommel cap & grip wrap rings
  px(4, 26, spec.metalLight, 2, 2);
  px(5, 27, spec.metalDark, 2, 1);
  px(8, 22, spec.metalLight, 2, 2);
  px(9, 23, spec.metalDark, 1, 1);
  px(14, 16, spec.metalLight, 2, 2);
  px(15, 17, spec.metalDark, 1, 1);

  // Ornate upper focus collar & gothic twin prongs cradling the crystal
  px(18, 11, spec.metalDark, 3, 3);
  px(18, 11, spec.metalLight, 2, 2);
  // Upper-left prong
  px(17, 9, spec.metalLight, 2, 2);
  px(18, 7, spec.metalLight, 2, 2);
  px(19, 6, spec.metalDark, 1, 1);
  // Lower-right prong
  px(21, 12, spec.metalLight, 2, 2);
  px(23, 11, spec.metalLight, 2, 2);
  px(25, 10, spec.metalDark, 1, 1);

  // Faceted arcane crystal head centered at (22, 8)
  px(20, 6, spec.gemDark, 5, 5);
  px(21, 5, spec.gemDark, 3, 7);
  px(20, 7, spec.gemMid, 5, 3);
  px(21, 6, spec.gemMid, 3, 5);
  px(22, 7, spec.gemCore, 2, 2);
  px(21, 6, spec.gemCore, 1, 1);

  // Subtle pixel-art elemental sparkles (sharp 1px motes, zero white halo blur)
  px(26, 4, spec.sparkAccent, 1, 1);
  px(16, 6, spec.sparkAccent, 1, 1);
  if (spec.triadSecondary) {
    px(26, 8, spec.triadSecondary, 1, 1);
    px(22, 3, spec.sparkAccent, 1, 1);
  }

  // Enforce crisp 1-bit alpha & #090d16 dark ink outline directly on the 32x32 pixel grid
  enforceHardAlphaAndCrispOutline(mini, {
    alphaThreshold: 128,
    outlineHex: '#090d16',
    reinforceDarkOutline: true,
    pruneStrayDust: false,
  });

  // High-DPI 4x scale to 128x128 for crisp HD-2D wand rendering
  const out = document.createElement('canvas');
  out.width = 128;
  out.height = 128;
  const octx = out.getContext('2d');
  if (!octx) {
    disposeCanvas(mini);
    return null;
  }
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(mini, 0, 0, 128, 128);
  disposeCanvas(mini);

  proceduralWandCache.set(key, out);
  return out;
}

interface HornPaletteSpec {
  outline: string;
  bodyDark: string;
  bodyMid: string;
  bodyHighlight: string;
  bandDark: string;
  bandGold: string;
  bandHighlight: string;
  mouthpiece: string;
  runeGlow: string;
  aura?: string;
  cracked?: boolean;
}

const HORN_PALETTES: Record<string, HornPaletteSpec> = {
  item_skald_warhorn: {
    outline: '#120D0A',
    bodyDark: '#4A3323',
    bodyMid: '#9B754B',
    bodyHighlight: '#E7D1A8',
    bandDark: '#7C5318',
    bandGold: '#D4A24C',
    bandHighlight: '#FEF08A',
    mouthpiece: '#CBD5E1',
    runeGlow: '#38BDF8',
    aura: 'rgba(56, 189, 248, 0.24)',
  },
  item_gjallars_broken_reed: {
    outline: '#14090B',
    bodyDark: '#2B2029',
    bodyMid: '#6E5A64',
    bodyHighlight: '#D4B9B2',
    bandDark: '#6B2118',
    bandGold: '#F59E0B',
    bandHighlight: '#FDE68A',
    mouthpiece: '#FDE047',
    runeGlow: '#FB7185',
    aura: 'rgba(244, 63, 94, 0.28)',
    cracked: true,
  },
};

const proceduralHornCache = new Map<string, HTMLCanvasElement>();

function buildProceduralHornCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = proceduralHornCache.get(key);
  if (cached) return cached;
  const spec = HORN_PALETTES[key];
  if (!spec) return null;

  const size = 64;
  const hdSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = hdSize;
  canvas.height = hdSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(hdSize / size, hdSize / size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (spec.aura) {
    const glow = ctx.createRadialGradient(34, 34, 4, 34, 34, 27);
    glow.addColorStop(0, spec.aura);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Curved Nordic Gjallarhorn silhouette: narrow mouthpiece top-right (52,13) sweeping down-left and flaring to wide bell at bottom-left (14,47)
  const drawHornBody = () => {
    ctx.beginPath();
    ctx.moveTo(51, 13);
    ctx.bezierCurveTo(44, 18, 34, 25, 22, 31);
    ctx.bezierCurveTo(16, 34, 10, 39, 9, 44);
    ctx.bezierCurveTo(12, 49, 20, 54, 27, 54);
    ctx.bezierCurveTo(31, 49, 36, 42, 42, 32);
    ctx.bezierCurveTo(48, 22, 53, 17, 54, 15);
    ctx.closePath();
  };

  drawHornBody();
  ctx.fillStyle = spec.bodyDark;
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  drawHornBody();
  ctx.fillStyle = spec.bodyMid;
  ctx.fill();

  // Inner ivory/bone curve highlight
  ctx.beginPath();
  ctx.moveTo(49, 16);
  ctx.bezierCurveTo(41, 21, 31, 28, 17, 37);
  ctx.bezierCurveTo(15, 39, 16, 42, 20, 44);
  ctx.bezierCurveTo(30, 37, 41, 27, 50, 18);
  ctx.closePath();
  ctx.fillStyle = spec.bodyHighlight;
  ctx.fill();

  // Hollow dark acoustic bell mouth at bottom-left
  ctx.beginPath();
  ctx.ellipse(17.5, 47.5, 8.8, 5.2, -0.58, 0, Math.PI * 2);
  ctx.fillStyle = spec.outline;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = spec.bandGold;
  ctx.stroke();

  // Bell rim band & mid-horn engraved bronze/gold collars
  const drawCollar = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = w + 2.4;
    ctx.strokeStyle = spec.outline;
    ctx.stroke();
    ctx.lineWidth = w;
    ctx.strokeStyle = spec.bandGold;
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, w * 0.4);
    ctx.strokeStyle = spec.bandHighlight;
    ctx.stroke();
  };

  drawCollar(22, 32, 32, 43, 3.6);
  drawCollar(34, 24, 42, 31, 3.2);
  drawCollar(45, 16, 51, 21, 2.8);

  // Mouthpiece ferrule tip
  ctx.beginPath();
  ctx.arc(52.5, 13.5, 3.1, 0, Math.PI * 2);
  ctx.fillStyle = spec.mouthpiece;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = spec.outline;
  ctx.stroke();

  // Runic sigil / sonic glow along the horn body
  ctx.fillStyle = spec.runeGlow;
  ctx.beginPath();
  ctx.arc(32, 31, 1.8, 0, Math.PI * 2);
  ctx.arc(41, 23, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Jagged split reed crack for Gjallar's Broken Reed
  if (spec.cracked) {
    ctx.beginPath();
    ctx.moveTo(15, 42);
    ctx.lineTo(21, 41);
    ctx.lineTo(19, 46);
    ctx.lineTo(25, 47);
    ctx.strokeStyle = spec.runeGlow;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }

  proceduralHornCache.set(key, canvas);
  return canvas;
}

export function isHdItemSpriteKey(key: string): boolean {
  return (
    isMidwinterWeaponSpriteKey(key) ||
    key in HD_ITEM_KEY_MAP ||
    key in SCYTHE_PALETTES ||
    key in WAND_PALETTES ||
    key in HORN_PALETTES
  );
}

export function subscribeHdItemSpriteLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  const unsubMidwinter = subscribeMidwinterSnowmanSprites(cb);
  return () => {
    loadListeners.delete(cb);
    unsubMidwinter();
  };
}

const notifyLoadListeners = createCoalescedNotifier(loadListeners);

function isLightNeutralBg(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const mean = (r + g + b) / 3;
  return mean >= 224 && maxC - minC <= 32;
}

function isPureWhitePocket(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return minC >= 236 && maxC - minC <= 20;
}

function findValleySplit(
  density: Int32Array,
  minIdx: number,
  maxIdx: number,
  fallbackIdx: number
): number {
  let bestIdx = fallbackIdx;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = minIdx; i <= maxIdx; i++) {
    const distBias = Math.abs(i - fallbackIdx) * 0.04;
    const score = density[i] + distBias;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function cropAndCenterRegion(
  srcCanvas: HTMLCanvasElement,
  cw: number,
  ch: number,
  mask: Uint8Array | null, // if non-null, only keep pixels where mask[i] === 1
  outSize = 256
): HTMLCanvasElement {
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return srcCanvas;
  const imgData = sctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < cw * ch; i++) {
    if (data[i * 4 + 3] < 128) continue;
    if (mask && mask[i] === 0) continue;
    const x = i % cw;
    const y = (i - x) / cw;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  if (maxX < minX || maxY < minY) {
    return srcCanvas;
  }

  let workCanvas = srcCanvas;
  if (mask) {
    workCanvas = document.createElement('canvas');
    workCanvas.width = cw;
    workCanvas.height = ch;
    const wctx = workCanvas.getContext('2d');
    if (wctx) {
      const cloned = wctx.createImageData(cw, ch);
      cloned.data.set(data);
      for (let i = 0; i < cw * ch; i++) {
        if (mask[i] === 0) cloned.data[i * 4 + 3] = 0;
      }
      wctx.putImageData(cloned, 0, 0);
    }
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh);
  const pad = Math.round(side * 0.05);
  const cropSide = side + pad * 2;

  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!octx) return workCanvas;

  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  const dx = Math.round(((cropSide - bw) / 2 / cropSide) * outSize);
  const dy = Math.round(((cropSide - bh) / 2 / cropSide) * outSize);
  const dw = Math.max(1, Math.round((bw / cropSide) * outSize));
  const dh = Math.max(1, Math.round((bh / cropSide) * outSize));
  octx.drawImage(workCanvas, minX, minY, bw, bh, dx, dy, dw, dh);
  if (workCanvas !== srcCanvas) {
    disposeCanvas(workCanvas);
  }
  return enforceHardAlphaAndCrispOutline(out, {
    alphaThreshold: 200,
    outlineHex: '#11131B',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
  });
}

function splitDualCellComponents(
  cellCanvas: HTMLCanvasElement,
  cw: number,
  ch: number
): [HTMLCanvasElement, HTMLCanvasElement] {
  const cctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return [cellCanvas, cellCanvas];
  const data = cctx.getImageData(0, 0, cw, ch).data;
  const total = cw * ch;

  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const comps: { id: number; count: number; cx: number; cy: number }[] = [];
  let nextId = 1;

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] < 128 || labels[i] !== 0) continue;
    const compId = nextId++;
    let head = 0;
    let tail = 0;
    labels[i] = compId;
    queue[tail++] = i;
    let sumX = 0;
    let sumY = 0;

    while (head < tail) {
      const cur = queue[head++];
      const x = cur % cw;
      const y = (cur - x) / cw;
      sumX += x;
      sumY += y;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue;
          const n = ny * cw + nx;
          if (labels[n] === 0 && data[n * 4 + 3] >= 128) {
            labels[n] = compId;
            queue[tail++] = n;
          }
        }
      }
    }

    comps.push({
      id: compId,
      count: tail,
      cx: sumX / Math.max(1, tail),
      cy: sumY / Math.max(1, tail),
    });
  }

  if (comps.length < 2) {
    const single = cropAndCenterRegion(cellCanvas, cw, ch, null);
    return [single, single];
  }

  // Pick the 2 largest components and order left-to-right (cx ascending)
  const sortedBySize = [...comps].sort((a, b) => b.count - a.count);
  const twoMains = [sortedBySize[0], sortedBySize[1]].sort((a, b) => a.cx - b.cx);
  const leftComp = twoMains[0];
  const rightComp = twoMains[1];

  // Assign any small detached sparks/pixels to whichever of the two main bodies is closer
  const compToSide = new Map<number, 0 | 1>();
  for (const c of comps) {
    if (c.id === leftComp.id) {
      compToSide.set(c.id, 0);
    } else if (c.id === rightComp.id) {
      compToSide.set(c.id, 1);
    } else {
      const dLeft = Math.hypot(c.cx - leftComp.cx, c.cy - leftComp.cy);
      const dRight = Math.hypot(c.cx - rightComp.cx, c.cy - rightComp.cy);
      compToSide.set(c.id, dLeft <= dRight ? 0 : 1);
    }
  }

  const mask0 = new Uint8Array(total);
  const mask1 = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const lbl = labels[i];
    if (lbl === 0) continue;
    if (compToSide.get(lbl) === 0) mask0[i] = 1;
    else mask1[i] = 1;
  }

  return [
    cropAndCenterRegion(cellCanvas, cw, ch, mask0),
    cropAndCenterRegion(cellCanvas, cw, ch, mask1),
  ];
}

function processItemCellCutout(
  srcData: Uint8ClampedArray,
  sheetW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  isDual: boolean
): HTMLCanvasElement[] {
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);
  const total = cw * ch;

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cw;
  cellCanvas.height = ch;
  const cctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return [cellCanvas];

  const imgData = cctx.createImageData(cw, ch);
  const data = imgData.data;

  for (let y = 0; y < ch; y++) {
    const srcRow = (y0 + y) * sheetW;
    const dstRow = y * cw;
    for (let x = 0; x < cw; x++) {
      const sp = (srcRow + (x0 + x)) * 4;
      const dp = (dstRow + x) * 4;
      data[dp] = srcData[sp];
      data[dp + 1] = srcData[sp + 1];
      data[dp + 2] = srcData[sp + 2];
      data[dp + 3] = 255;
    }
  }

  // 1. Exterior BFS flood-fill from cell edges through pure white backdrop
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    trySeed(x);
    trySeed((ch - 1) * cw + x);
  }
  for (let y = 1; y < ch - 1; y++) {
    trySeed(y * cw);
    trySeed(y * cw + (cw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % cw;
    const y = (idx - x) / cw;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x < cw - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y < ch - 1) {
      const n = idx + cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // 2. Enclosed pure-white pockets inside crowns, astrolabe rings, crossed twin blades
  const pocketAreaThreshold = Math.max(12, Math.floor((total / (340 * 340)) * 42));
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!isPureWhitePocket(data[p], data[p + 1], data[p + 2])) continue;

    let cHead = 0;
    let cTail = 0;
    pocketVisited[i] = 1;
    compIndices[cTail++] = i;

    while (cHead < cTail) {
      const cur = compIndices[cHead++];
      const cx = cur % cw;
      const cy = (cur - cx) / cw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < cw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy < ch - 1 ? cur + cw : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n] || pocketVisited[n]) continue;
        const np = n * 4;
        if (isPureWhitePocket(data[np], data[np + 1], data[np + 2])) {
          pocketVisited[n] = 1;
          compIndices[cTail++] = n;
        }
      }
    }

    if (cTail >= pocketAreaThreshold) {
      for (let k = 0; k < cTail; k++) {
        isBg[compIndices[k]] = 1;
      }
    }
  }

  // 3. Two-pass white-halo matte strip & strict 1-bit alpha snap
  stripWhiteHaloAndSnapAlpha(data, cw, ch, isBg);
  cctx.putImageData(imgData, 0, 0);

  const results = isDual
    ? splitDualCellComponents(cellCanvas, cw, ch)
    : [cropAndCenterRegion(cellCanvas, cw, ch, null)];
  if (!results.includes(cellCanvas)) {
    disposeCanvas(cellCanvas);
  }
  return results;
}

function sliceItemSheet3x3(img: HTMLImageElement, spec: ItemSheetSpec): HTMLCanvasElement[][] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  const rowDensity = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const p = (rowOff + x) * 4;
      if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
        cnt++;
      }
    }
    rowDensity[y] = cnt;
  }

  const splitY1 = findValleySplit(rowDensity, Math.floor(h * 0.24), Math.floor(h * 0.42), Math.round(h / 3));
  const splitY2 = findValleySplit(rowDensity, Math.floor(h * 0.58), Math.floor(h * 0.76), Math.round((h * 2) / 3));
  const rowBounds = [0, splitY1, splitY2, h];

  const cells: HTMLCanvasElement[][] = [];

  for (let r = 0; r < 3; r++) {
    const ry0 = rowBounds[r];
    const ry1 = rowBounds[r + 1];
    const colDensity = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let cnt = 0;
      for (let y = ry0; y < ry1; y++) {
        const p = (y * w + x) * 4;
        if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
          cnt++;
        }
      }
      colDensity[x] = cnt;
    }

    const splitX1 = findValleySplit(colDensity, Math.floor(w * 0.24), Math.floor(w * 0.42), Math.round(w / 3));
    const splitX2 = findValleySplit(colDensity, Math.floor(w * 0.58), Math.floor(w * 0.76), Math.round((w * 2) / 3));
    const colBounds = [0, splitX1, splitX2, w];

    for (let c = 0; c < 3; c++) {
      const slot = spec.slots[r * 3 + c];
      const isDual = slot?.kind === 'dual';
      cells.push(processItemCellCutout(sheetData, w, colBounds[c], ry0, colBounds[c + 1], ry1, isDual));
    }
  }

  disposeCanvas(work);
  return cells;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s <= 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

function shortestHueDelta(from: number, to: number): number {
  let d = ((to - from + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

function buildItemVariantCanvas(
  baseCanvas: HTMLCanvasElement,
  shift: ItemPaletteShift
): HTMLCanvasElement {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!octx) return baseCanvas;

  octx.drawImage(baseCanvas, 0, 0);
  const imgData = octx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Detect dominant hue if the base sprite has strong accent pixels
  const hueBins = new Float32Array(24);
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] < 128) continue;
    const [ph, ps, pl] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
    if (ps < 0.24 || pl < 0.16 || pl > 0.86) continue;
    const bin = Math.floor((((ph % 360) + 360) % 360) / 15) % 24;
    hueBins[bin] += ps;
  }

  let bestBin = -1;
  let bestWeight = 0;
  for (let b = 0; b < 24; b++) {
    if (hueBins[b] > bestWeight) {
      bestWeight = hueBins[b];
      bestBin = b;
    }
  }
  const hasDominantAccent = bestBin >= 0 && bestWeight >= 3;
  const domHue = hasDominantAccent ? bestBin * 15 + 7.5 : shift.hue;
  const wash = shift.neutralWash ?? 0.18;
  const lightMul = shift.lightMul ?? 1.0;

  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] < 128) continue;
    const [ph, ps, pl] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
    // Keep dark charcoal outlines & pure white specular highlights untouched
    if (pl < 0.13 || pl > 0.89) continue;

    let newHue = ph;
    let newSat = ps;
    const newLight = Math.max(0.12, Math.min(0.9, pl * lightMul));

    if (ps >= 0.2) {
      const dist = hasDominantAccent ? Math.abs(shortestHueDelta(ph, domHue)) : 0;
      const weight = !hasDominantAccent || dist <= 62 ? 0.82 : ps >= 0.42 ? 0.38 : 0.15;
      newHue = ph + shortestHueDelta(ph, shift.hue) * weight;
      newSat = Math.min(0.95, Math.max(0.16, ps * (1 - weight * 0.42) + shift.sat * (weight * 0.42)));
    } else if (wash > 0) {
      // Gently tint neutral metals/leathers so rarity progression shines
      newHue = shift.hue;
      newSat = Math.min(0.55, ps + shift.sat * wash);
    } else {
      continue;
    }

    const [nr, ng, nb] = hslToRgb(newHue, newSat, newLight);
    data[p] = nr;
    data[p + 1] = ng;
    data[p + 2] = nb;
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}

function getBaseItemCanvas(baseKey: HdItemBaseKey): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const ref = BASE_KEY_TO_SLOT.get(baseKey);
  if (!ref) return null;

  const cells = slicedSheetCache.get(ref.sheet.url);
  if (cells && cells[ref.slotIdx]?.[ref.subIdx]) {
    return cells[ref.slotIdx][ref.subIdx];
  }

  if (!loadingSheetUrls.has(ref.sheet.url)) {
    loadingSheetUrls.add(ref.sheet.url);
    enqueueImageLoad(
      ref.sheet.url,
      (img) => {
        try {
          const sliced = sliceItemSheet3x3(img, ref.sheet);
          if (sliced.length === 9) {
            slicedSheetCache.set(ref.sheet.url, sliced);
          }
        } catch {
          // ignore read error; pixel matrix fallback renders cleanly
        } finally {
          loadingSheetUrls.delete(ref.sheet.url);
          notifyLoadListeners();
        }
      },
      () => {
        loadingSheetUrls.delete(ref.sheet.url);
      }
    );
  }

  return null;
}

export function getHdItemSpriteCanvas(key: string): HTMLCanvasElement | null {
  if (isMidwinterWeaponSpriteKey(key)) {
    return getMidwinterWeaponCanvas(key);
  }
  if (key in WAND_PALETTES) {
    return buildProceduralWandCanvas(key);
  }
  if (key in SCYTHE_PALETTES) {
    return buildProceduralScytheCanvas(key);
  }
  if (key in HORN_PALETTES) {
    return buildProceduralHornCanvas(key);
  }
  const mapping = HD_ITEM_KEY_MAP[key];
  if (!mapping) return null;

  if (!mapping.shift) {
    return getBaseItemCanvas(mapping.base);
  }

  const cached = variantCanvasCache.get(key);
  if (cached) return cached;

  const baseCanvas = getBaseItemCanvas(mapping.base);
  if (!baseCanvas) return null;

  const variant = buildItemVariantCanvas(baseCanvas, mapping.shift);
  variantCanvasCache.set(key, variant);
  return variant;
}

export function getHdCrownOverlayCanvas(
  crownId: CrownAccessoryId | undefined
): HTMLCanvasElement | null {
  if (!crownId || crownId === 'none') return null;
  const duelistItemKey = DUELIST_CROWN_TO_ITEM_KEY[crownId];
  if (duelistItemKey) {
    return getHdItemSpriteCanvas(duelistItemKey);
  }
  const baseKey = CROWN_TO_BASE_KEY[crownId];
  if (!baseKey) return null;
  return getBaseItemCanvas(baseKey);
}

/**
 * Draws the 64-bit HD crown/regalia accessory crisply anchored atop a hero sprite.
 * Returns true if the HD sheet is loaded and drawn; false lets the caller fall back.
 */
export function drawHdCrownOverlay(
  ctx: CanvasRenderingContext2D,
  crownId: CrownAccessoryId | undefined,
  bx: number,
  by: number,
  bSize: number
): boolean {
  const crownCanvas = getHdCrownOverlayCanvas(crownId);
  if (!crownCanvas) return false;

  const cw = Math.max(8, Math.round(bSize * 0.42));
  const ch = cw;
  const dx = Math.round(bx + (bSize - cw) * 0.5);
  const dy = Math.round(by - bSize * 0.04);

  const prevSmoothing = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(crownCanvas, dx, dy, cw, ch);
  ctx.imageSmoothingEnabled = prevSmoothing;
  ctx.imageSmoothingQuality = prevQuality;
  return true;
}
