// Client-side 3x3 sprite sheet slicer, caption stripper, chroma-key processor & variant palette shifter
// for all 64-bit retro pixel art mobs, bosses, raids, minions, summons, and NPCs.
// Never imports binary image files directly so Node/tsx tooling remains unaffected.

import { EXPANDED_MOBS, ExpandedMobSeed } from '../../data/expandedBestiary';
import type { ArchetypeId } from '../../data/classData';
import {
  type AscensionSpriteKey,
  getAscensionsForArchetype,
  getAscensionSpriteKey,
} from '../../data/ascensionData';
import { enhanceAscensionCanvas } from './ascensionSpriteEnhancer';
import { recolorShadowmancerHighlightsToGrey } from './hdHeroSprites';
import {
  createCoalescedNotifier,
  disposeCanvas,
  enqueueImageLoad,
} from './hdSpriteQueue';
import {
  type TaggedSpriteCanvas,
  cropAndFinalizePixelSprite,
  isEnclosedWhitePocket,
  isSpriteBackdropNeutral,
  stripWhiteHaloAndSnapAlpha,
} from './spriteEdgeCleaner';
import {
  getMidwinterSnowmanCanvas,
  isMidwinterSnowmanSpriteKey,
  subscribeMidwinterSnowmanSprites,
} from './midwinterSnowmanSprites';

interface SheetSpec {
  url: string;
  hasCaptions: boolean;
  hasGridLines?: boolean;
  preSliced?: boolean;
  cols?: number;
  rows?: number;
  slots: readonly (string | null)[];
}

const MOB_BOSS_SHEETS: readonly SheetSpec[] = [
  {
    url: '/src/assets/images/mob_sheet_uk_arctic_1795793583666.webp',
    hasCaptions: true,
    slots: [
      'celtic_woad_raider',
      'iceni_chariot_spearmaiden',
      'standing_stone_warden',
      'pictish_boar_skirmisher',
      'druidic_wicker_stalker',
      'kelpie_loch_kelpfiend',
      'skraeling_narwhal_hunter',
      'thule_frost_stalker',
      'inuit_qivittoq_wanderer',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_norse_1795793586213.webp',
    hasCaptions: false,
    slots: [
      'glacier_wight',
      'tupilaq_bone_chimera',
      'norse_draugr_mariner',
      'viking_ulfhednar',
      'jomsviking_shieldbreaker',
      'nordic_runestone_troll',
      'varangian_silver_guard',
      'valkyrie_shieldmaiden',
      'nidhogg_root_wyrmling',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_europe_na_1795793588212.webp',
    hasCaptions: true,
    slots: [
      'gaul_iron_chieftain',
      'iberic_falcata_rebel',
      'roman_legion_automaton',
      'thracian_falx_duelist',
      'alpine_glacial_griffin',
      'leshy_hercynian_stalker',
      'iroquois_warclub_scout',
      'cahokia_falcon_warrior',
      'jaguar_stalker',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_americas_1795793590575.webp',
    hasCaptions: false,
    slots: [
      'purepecha_copper_axeman',
      'aztec_eagle_champion',
      'wendigo_frost_hunger',
      'inca_sinchi_maceman',
      'moche_condor_lancer',
      'andean_inti_golem',
      'mapuche_toqui_lancer',
      'nazca_geoglyph_wisp',
      'amaru_cloud_serpent',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_med_africa_1795793593360.webp',
    hasCaptions: false,
    slots: [
      'spartan_bronze_hoplite',
      'minotaur_raider',
      'assyrian_siege_immortal',
      'clay_golem',
      'anubis_duat_jackal',
      'gorgon_aegean_petrifier',
      'mali_savanna_lancer',
      'kandake_royal_spear',
      'nubian_kushite_archer',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_africa_asia_1795793595481.webp',
    hasCaptions: true,
    slots: [
      'songhai_sofa_shieldman',
      'zimbabwe_stone_guardian',
      'impundulu_storm_bird',
      'kshatriya_urumi_duelist',
      'astral_naga',
      'scythian_gilded_cataphract',
      'terracotta_sentinel',
      'vedic_yaksha_monk',
      'garuda_solar_raptor',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_japan_aus_1795793597947.webp',
    hasCaptions: true,
    slots: [
      'jomon_clay_dogu',
      'emishi_warabite_rider',
      'yamato_tengu_duelist',
      'sohei_naginata_monk',
      'kitsune_shrine_spirit',
      'oni_iron_kanabo',
      'kalkadoon_boomerang_tracker',
      'wandjina_spirit',
      'mimi_rock_art_shadow',
    ],
  },
  {
    url: '/src/assets/images/boss_sheet_aus_myth_1795793600669.webp',
    hasCaptions: true,
    slots: [
      'billabong_bunyip',
      'uluru_dreamtime_dingo',
      'yowie_red_ridge_titan',
      'chimera_boss',
      'talos_boss',
      'apep_boss',
      'yurlunggur_boss',
      'cernunnos_boss',
      'balor_boss',
    ],
  },
  {
    url: '/src/assets/images/boss_sheet_world_1_1795793602964.webp',
    hasCaptions: true,
    slots: [
      'torngarsuk_boss',
      'fenrir_boss',
      'jormungandr_boss',
      'hercynian_boar_boss',
      'piasa_thunderbird_boss',
      'camazotz_boss',
      'inti_sentinel_boss',
      'amaru_sovereign_boss',
      'tiamat_abzu_boss',
    ],
  },
  {
    url: '/src/assets/images/boss_sheet_world_2_1795793606202.webp',
    hasCaptions: false,
    slots: [
      'apedemak_boss',
      'nyaminyami_boss',
      'vrtra_boss',
      'jiuding_general_boss',
      'shuten_doji_boss',
      'yamata_orochi_boss',
      'baiame_avatar_boss',
      'unsinkable_juggler_boss',
      'caer_bannog_rabbit',
    ],
  },
  {
    url: '/src/assets/images/boss_sheet_raids_specials_1795793608492.webp',
    hasCaptions: false,
    slots: [
      'raid_knucker_lyminster',
      'raid_wilmington_longman',
      'raid_st_leonards_wyrm',
      'raid_wealden_furnace_wraith',
      'raid_chanctonbury_hart',
      'raid_pendragon_twin_wyrms',
      'hippocampus_boss',
      'summon_world_tree_stag',
      'hades_raid_boss',
    ],
  },
  {
    url: '/src/assets/images/npc_and_minion_sheet_1795793609599.webp',
    hasCaptions: true,
    slots: [
      'raid_minion_knucker_eft',
      'raid_minion_chalk_ward',
      'raid_minion_horsham_adder',
      'raid_minion_slag_hound',
      'raid_minion_ring_witch',
      'raid_minion_albion_drake',
      'taweret_hippo_goddess',
      'death_fourth_horseman',
      null,
    ],
  },
  {
    url: '/src/assets/images/boss_sheet_tier_avatars_1795793611064.webp',
    hasCaptions: true,
    slots: [
      'gilgamesh',
      'vajra_ascendant',
      'duat_herald',
      'jade_general',
      'bronze_colossus',
      'jaguar_avatar',
      'frost_wolf_beast',
      'war_boar_beast',
      'root_drake_beast',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_hounds_beasts_1795811540084.webp',
    hasCaptions: false,
    slots: [
      'cairn_hound_beast',
      'shuck_phantom_hound',
      'polar_spirit_bear',
      'savanna_crowned_lion',
      'bronze_spotted_lynx',
      'wild_briar_boar',
      'iron_muskox_beast',
      'skeleton_barrow_wight',
      'shadow_death_bat',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_aquatic_dragons_1795811541459.webp',
    hasCaptions: false,
    slots: [
      'triton_merfolk_warrior',
      'abyssal_sea_siren',
      'abyssal_trench_kraken',
      'river_kappa_grappler',
      'giant_flood_toad',
      'abyssal_sea_serpent',
      'crimson_adder_wyvern',
      'golden_weaver_arachnid',
      'moon_drum_tanuki',
    ],
  },
  {
    url: '/src/assets/images/mob_sheet_avian_mystic_1795811541388.webp',
    hasCaptions: false,
    slots: [
      'storm_raven_raptor',
      'cassowary_jungle_bird',
      'will_o_wisp_spirit',
      'hooded_grove_druid',
      'jade_long_dragon',
      'mountain_snow_yeti',
      'wind_gale_spirit',
      'steppe_mounted_outrider',
      'ancient_temple_oracle',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_warrior_tiers_1795794519505.webp',
    hasCaptions: false,
    slots: [
      'warrior_t1_conscript',
      'warrior_t3_vanguard',
      'warrior_t4_centurion',
      'warrior_t5_mandate',
      'warrior_t6_spartan',
      'warrior_t7_berserker',
      'warrior_t8_paladin_asc_base',
      'warrior_t9_conqueror',
      'warrior_t10_deicide',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_mage_tiers_1795794521853.webp',
    hasCaptions: false,
    slots: [
      'mage_t2_starreader',
      'mage_t3_hierophant',
      'mage_t4_invoker',
      'mage_t5_archon',
      'mage_t6_chronomancer',
      'mage_t7_astral_weaver',
      'mage_t8_calamity_orig',
      'mage_t9_celestial_orig',
      'mage_t10_pangaean_asc_base',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_rogue_tiers_1795794524269.webp',
    hasCaptions: false,
    slots: [
      'rogue_t2_jaguar',
      'rogue_t3_hashashin',
      'rogue_t4_runner',
      'rogue_t5_nightblade',
      'rogue_t6_shinobi',
      'rogue_t7_corsair',
      'rogue_t8_phantom',
      'rogue_t9_reaper',
      'rogue_t10_eclipse',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_warden_tiers_1795794527412.webp',
    hasCaptions: true,
    slots: [
      'warden_t2_beastcaller',
      'warden_t3_spiritbinder',
      'warden_t4_packlord',
      'warden_t5_worldtree',
      'warden_t6_hydra_tamer',
      'warden_t7_dragon_bonded',
      'warden_t8_titan_caller',
      'warden_t9_primordial_druid_orig',
      'warden_t10_gaia_avatar',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_regalia_tiers_1795794528180.webp',
    hasCaptions: true,
    slots: [
      'regalia_t6_starforged_diadem',
      'regalia_t7_wyrmscale_sovereign',
      'regalia_t8_forge_lord',
      'regalia_t9_chancton_stag',
      'regalia_t10_pendragon_aureole',
      'regalia_t10_pangaea_ascendant',
      null,
      null,
      null,
    ],
  },
  {
    url: '', // Archived to dlc/blood_mage/sprites/
    hasCaptions: false,
    slots: [
      'blood_mage_t7_sanguimancer',
      'blood_mage_t8_hemomancer',
      'blood_mage_t9_revenant_lord',
      'blood_mage_t10_nosferatu_archon_asc_base',
      'npc_van_helsing',
      'carpathian_vampire_stalker',
      'wallachian_strigoi_knight',
      'koschei_deathless_lich',
      'baba_yaga_crone',
    ],
  },
  {
    url: '/src/assets/images/eastern_europe_russia_sheet_1795813390789.webp',
    hasCaptions: true,
    slots: [
      'dracul_sovereign_boss',
      'chernobog_boss',
      'boyar_iron_halberdier',
      'varangian_rus_guard',
      'cossack_sabre_duelist',
      'nosferatu_crypt_fiend',
      'vodyanoi_swamp_demon',
      'alkonost_bird_maiden',
      'frost_rusalka_maiden',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_shadowmancer_tiers_1795874282986.webp',
    hasCaptions: true,
    slots: [
      'shadowmancer_t2_spectral_adept',
      'shadowmancer_t3_wraithblade',
      'shadowmancer_t4_umbral_conjurer',
      'shadowmancer_t5_duskweaver',
      'shadowmancer_t6_phantom_reaver',
      'shadowmancer_t7_voidcaller',
      'shadowmancer_t8_nether_sovereign',
      'shadowmancer_t9_abyssal_archon',
      'shadowmancer_t10_astral_shadowlord',
    ],
  },
  {
    url: '/src/assets/images/sheet_shadowmancer_ghosts_1795874284729.webp',
    hasCaptions: true,
    slots: [
      'ghost_lantern_wisp',
      'ghost_spectral_knight',
      'ghost_banshee_cantor',
      'ghost_umbral_phantom',
      'ghost_void_oracle',
      'ghost_astral_sovereign',
      'ghost_shadow_hound',
      'ghost_eclipse_seraph',
      'ghost_phantom_wyrm',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_monk_tiers_1795940213846.webp',
    hasCaptions: false,
    slots: [
      'monk_t2_iron_palm',
      'monk_t3_jade_acolyte',
      'monk_t4_tempest_disciple',
      'monk_t5_storm_arhat',
      'monk_t6_thunder_fist',
      'monk_t7_vajra_mystic',
      'monk_t8_celestial_sifu',
      'monk_t9_astral_bodhisattva_asc_base',
      'monk_t10_nirvana_sovereign_orig',
    ],
  },
  {
    url: '/src/assets/images/class_sheet_sword_dancer_tiers_1796151031462.webp',
    hasCaptions: true,
    slots: [
      'sword_dancer_t2_sand_blade',
      'sword_dancer_t3_cantor',
      'sword_dancer_t4_blade_dancer',
      'sword_dancer_t5_star_fencer',
      'sword_dancer_t6_eclipse',
      'sword_dancer_t7_duelist',
      'sword_dancer_t8_astral_orig',
      'sword_dancer_t9_star_forged',
      'sword_dancer_t10_ansei_orig',
    ],
  },
  {
    url: '/src/assets/images/greece_rome_heroes_sheet_1795973296645.webp',
    hasCaptions: false,
    slots: [
      'greece_spartan_hoplite',
      'greece_athenian_strategos',
      'greece_delphic_oracle',
      'greece_nemean_champion',
      'mars_champion_boss',
      'vulcan_titan_boss',
      'greek_boss_t1_antinous',
      'greek_boss_t2_marsyas',
      'greek_boss_t3_palladium',
    ],
  },
  {
    url: '/src/assets/images/greece_bosses_monsters_sheet_1795973296162.webp',
    hasCaptions: false,
    slots: [
      'greek_boss_t4_python',
      'greek_boss_t5_leonidas',
      'greek_boss_t6_nemean_lion',
      'greek_boss_t7_asterion',
      'greek_boss_t8_circe',
      'greek_boss_t9_krios',
      'greek_boss_t10_typhon',
      'chiron_centaur_sage',
      'event_abyssal_morrigan',
    ],
  },
  {
    url: '/src/assets/images/lineage_redesigned_sheet_1796430642571.webp',
    hasCaptions: false,
    cols: 3,
    rows: 3,
    slots: [
      'monk_t10_nirvana_sovereign',
      'monk_t9_astral_bodhisattva',
      'warden_t9_primordial_druid',
      'warrior_t8_paladin',
      'mage_t8_calamity',
      'mage_t9_celestial',
      'mage_t10_pangaean',
      'sword_dancer_t8_astral',
      'sword_dancer_t10_ansei',
    ],
  },
  {
    url: '/src/assets/images/specs_pack_a_sheet_1796430642059.webp',
    hasCaptions: false,
    cols: 4,
    rows: 3,
    slots: [
      'blood_mage_t10_nosferatu_archon',
      'spec_t1_bulwark',
      'spec_t1_arcanist',
      'spec_t1_skirmisher',
      'spec_t3_sequencer',
      'spec_t3_tactician',
      'spec_t3_alchemist',
      'spec_t3_hexer',
      'spec_t3_houndkeeper',
      'spec_t5_spellblade',
      'spec_t5_nightblade',
      'spec_t5_beastbinder',
    ],
  },
  {
    url: '/src/assets/images/specs_pack_b_sheet_1796430644649.webp',
    hasCaptions: false,
    cols: 3,
    rows: 3,
    slots: [
      'spec_t5_runeguard',
      'spec_t5_starweaver',
      'spec_t5_bloodsworn',
      'spec_t5_aegis',
      'spec_t7_chronomancer',
      'spec_t7_sunderer',
      'spec_t7_catalyst',
      'spec_t7_echoist',
      'spec_t7_windrunner',
    ],
  },
  {
    url: '/src/assets/images/specs_pack_c_sheet_1796430645326.webp',
    hasCaptions: false,
    cols: 3,
    rows: 3,
    slots: [
      'spec_t7_reaper',
      'spec_t7_packmaster',
      'spec_t9_juggernaut',
      'spec_t9_executioner',
      'spec_t9_grove_sage',
      'spec_t9_judicator',
      'spec_t9_houndmaster',
      'spec_t9_phantom',
      'spec_t9_paragon',
    ],
  },
  {
    url: '/src/assets/images/asc_tier10_pack_a_1796596232619.webp',
    hasCaptions: false,
    cols: 3,
    rows: 2,
    slots: [
      'asc_warrior_dreadnought',
      'asc_warrior_berserker',
      'asc_warden_spirit',
      'asc_mage_astral_omnimancer',
      'asc_mage_shadow_weaver',
      'asc_rogue_nightblade',
    ],
  },
  {
    url: '/src/assets/images/asc_tier10_pack_b_1796596233201.webp',
    hasCaptions: true,
    cols: 3,
    rows: 2,
    slots: [
      'asc_rogue_crimson_duelist',
      'asc_shadowmancer_necro_sovereign',
      'asc_shadowmancer_void_channeler',
      'asc_monk_astral',
      'asc_blood_mage_crimson_lord',
      'asc_blood_mage_reaver',
    ],
  },
  {
    url: '/src/assets/images/store_exclusive_skins_sheet_1796598504952.webp',
    hasCaptions: false,
    cols: 3,
    rows: 2,
    slots: [
      'store_gilded_sovereign',
      'store_astral_starknight',
      'store_crimson_eclipse_warlord',
      'store_celestial_archsage',
      'store_obsidian_voidstrider',
      'store_sunforged_valkyrie',
    ],
  },
  {
    url: '/src/assets/images/immortals_gods_a_sheet_1796430648601.webp',
    hasCaptions: false,
    cols: 3,
    rows: 3,
    slots: [
      'immortal_poseidon',
      'immortal_odin',
      'immortal_rainbow_snake',
      'immortal_orion',
      'immortal_wendigo',
      'immortal_nyx',
      'immortal_war',
      'immortal_dagda',
      'immortal_khonsu',
    ],
  },
  {
    url: '/src/assets/images/immortals_gods_b_sheet_1796590747379.webp',
    hasCaptions: false,
    hasGridLines: true,
    cols: 3,
    rows: 3,
    slots: [
      'immortal_ymir',
      'immortal_mars',
      'immortal_jupiter',
      'immortal_krampus',
      'immortal_quetzalcoatl',
      'immortal_shiva',
      'immortal_sun_wukong',
      'immortal_thor',
      null,
    ],
  },
  // =========================================================================
  // UNIFIED DARK HIGH-FANTASY V2 ATLASES (256x256 pre-sliced transparent grids)
  // =========================================================================
  {
    url: '/assets/sprites/class_warrior_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'warrior_t1_conscript',
      'warrior_t2_hoplite',
      'warrior_t3_vanguard',
      'warrior_t4_centurion',
      'warrior_t5_mandate',
      'warrior_t6_spartan',
      'warrior_t7_berserker',
      'warrior_t8_paladin',
      'warrior_t9_conqueror',
      'warrior_t10_deicide',
    ],
  },
  {
    url: '/assets/sprites/class_mage_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'mage_t1_scribe',
      'mage_t2_starreader',
      'mage_t3_hierophant',
      'mage_t4_invoker',
      'mage_t5_archon',
      'mage_t6_chronomancer',
      'mage_t7_astral_weaver',
      'mage_t8_calamity',
      'mage_t9_celestial',
      'mage_t10_pangaean',
    ],
  },
  {
    url: '/assets/sprites/class_rogue_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'rogue_t1_pathfinder',
      'rogue_t2_jaguar',
      'rogue_t3_hashashin',
      'rogue_t4_runner',
      'rogue_t5_nightblade',
      'rogue_t6_shinobi',
      'rogue_t7_corsair',
      'rogue_t8_phantom',
      'rogue_t9_reaper',
      'rogue_t10_eclipse',
    ],
  },
  {
    url: '/assets/sprites/class_warden_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'warden_t1_grovekeeper',
      'warden_t2_beastcaller',
      'warden_t3_spiritbinder',
      'warden_t4_packlord',
      'warden_t5_worldtree',
      'warden_t6_hydra_tamer',
      'warden_t7_dragon_bonded',
      'warden_t8_titan_caller',
      'warden_t9_primordial_druid',
      'warden_t10_gaia_avatar',
    ],
  },
  {
    url: '/assets/sprites/class_shadowmancer_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'shadowmancer_t1_acolyte',
      'shadowmancer_t2_spectral_adept',
      'shadowmancer_t3_wraithblade',
      'shadowmancer_t4_umbral_conjurer',
      'shadowmancer_t5_duskweaver',
      'shadowmancer_t6_phantom_reaver',
      'shadowmancer_t7_voidcaller',
      'shadowmancer_t8_nether_sovereign',
      'shadowmancer_t9_abyssal_archon',
      'shadowmancer_t10_astral_shadowlord',
    ],
  },
  {
    url: '/assets/sprites/class_monk_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'monk_t1_initiate',
      'monk_t2_iron_palm',
      'monk_t3_jade_acolyte',
      'monk_t4_tempest_disciple',
      'monk_t5_storm_arhat',
      'monk_t6_thunder_fist',
      'monk_t7_vajra_mystic',
      'monk_t8_celestial_sifu',
      'monk_t9_astral_bodhisattva',
      'monk_t10_nirvana_sovereign',
    ],
  },
  {
    url: '/assets/sprites/class_sword_dancer_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 2,
    slots: [
      'sword_dancer_t1_initiate',
      'sword_dancer_t2_sand_blade',
      'sword_dancer_t3_cantor',
      'sword_dancer_t4_blade_dancer',
      'sword_dancer_t5_star_fencer',
      'sword_dancer_t6_eclipse',
      'sword_dancer_t7_duelist',
      'sword_dancer_t8_astral',
      'sword_dancer_t9_star_forged',
      'sword_dancer_t10_ansei',
    ],
  },
  {
    url: '', // Archived to dlc/blood_mage/sprites/
    hasCaptions: false,
    preSliced: true,
    cols: 4,
    rows: 1,
    slots: [
      'blood_mage_t7_sanguimancer',
      'blood_mage_t8_hemomancer',
      'blood_mage_t9_revenant_lord',
      'blood_mage_t10_nosferatu_archon',
    ],
  },
  {
    url: '/assets/sprites/mob_uk_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'cornish_tin_miner',
      'brigantes_moor_runner',
      'silures_oak_spearman',
      'avebury_sarsen_sentinel',
      'dartmoor_bog_wisp',
      'caerleon_cairn_hound',
      'trinovantes_sling_skirmisher',
      'orkney_skara_mason',
      'mona_oak_druid',
      'fens_marsh_stalker',
      'cotswold_barrow_wight',
      'caladbolg_duelist',
      'mercia_bog_iron_golem',
      'hebridean_selkie_caller',
      'badon_banner_warden',
      'black_shuck_phantom',
      'callanish_moon_mystic',
      'cambrian_red_wyvern',
      'pictish_silver_charioteer',
      'avalon_mist_weaver',
      'cernunnos_antler_lord',
    ],
  },
  {
    url: '/assets/sprites/mob_nordic_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'gotland_picture_skald',
      'sami_noaidi_mystic',
      'birka_spear_thane',
      'huldra_pine_siren',
      'nacken_fiddle_wraith',
      'berserkr_bear_coat',
      'uppsala_blod_godi',
      'skerry_krake_spawn',
      'lofoten_whaler_skirmisher',
      'jotun_ice_giant_kin',
      'heddal_stave_sentinel',
      'danewerk_iron_huscarl',
      'sleipnir_wind_steed',
      'seidr_volva_witch',
      'muspel_cinder_drengr',
      'huginn_storm_raven',
      'svartalfheim_forge_dwarf',
      'fenrir_chain_beast',
      'kvens_snow_archer',
      'yggdrasil_frost_serpent',
      'valhalla_einherjar_champion',
    ],
  },
  {
    url: '/assets/sprites/mob_arctic_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 3,
    rows: 7,
    slots: [
      'saqqaq_flint_tracker',
      'dorset_soapstone_carver',
      'disko_pack_ice_bear',
      'ilulissat_calving_shade',
      'angakkuq_drum_shaman',
      'thule_umiak_oarsman',
      'sedna_kelp_thrall',
      'brattahlid_snow_raider',
      'torngarsuk_spirit_hound',
      'amaroq_timber_wolf',
      'scoresby_blizzard_stalker',
      'nuuk_narwhal_matron',
      'herjolfsnes_frost_warden',
      'sisimiut_whale_shaman',
      'irpa_ice_valkyrie',
      'peary_land_muskox',
      'kulusuk_bone_reaper',
      'qaanaaq_polar_skirmisher',
      'tasiilaq_glacier_titan',
      'vinland_navigator_ghost',
      'sila_sky_breath_spirit',
    ],
  },
  {
    url: '/assets/sprites/mob_europe_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'helvetii_pike_veteran',
      'etruscan_haruspex_seer',
      'celtiberian_caetra_slinger',
      'hallstatt_salt_knight',
      'boii_boar_helm_raider',
      'carnac_menhir_watcher',
      'vascones_pyrenees_ambusher',
      'samnite_plumed_duelist',
      'danube_water_rusalka',
      'germanic_framea_charger',
      'pyrenees_lamia_stalker',
      'dacian_draco_standard',
      'romulus_praetorian_golem',
      'black_forest_wolpertinger',
      'avernus_volcanic_shade',
      'lusitanian_viriathus_blade',
      'illyrian_liburnian_corsair',
      'mont_blanc_frost_wyrm',
      'carpathian_zmey_drake',
      'arverni_vanguard_hero',
      'vestal_brazen_sentinel',
    ],
  },
  {
    url: '/assets/sprites/mob_eastern_europe_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 6,
    rows: 3,
    slots: [
      'carpathian_vampire_stalker',
      'transylvanian_vampire_noble',
      'wallachian_strigoi_knight',
      'nosferatu_crypt_fiend',
      'boyar_iron_halberdier',
      'varangian_rus_guard',
      'cossack_sabre_duelist',
      'frost_rusalka_maiden',
      'vodyanoi_swamp_demon',
      'alkonost_bird_maiden',
      'baba_yaga_crone',
      'koschei_deathless_lich',
      'crimson_vampire_voivode',
      'siberian_taiga_vampire',
      'novgorod_varangian_champion',
      'carpathian_blood_hound',
      'ural_frost_leshii',
      'pecheneg_steppe_lancer',
    ],
  },
  {
    url: '/assets/sprites/mob_mediterranean_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 5,
    rows: 4,
    slots: [
      'minoan_bull_leaper',
      'mycenaean_boar_tusk_hero',
      'sherden_sea_raider',
      'babylonian_mushussu_drake',
      'medjay_nile_archer',
      'sumerian_lamassu_warden',
      'delphi_pythia_oracle',
      'hittite_iron_charioteer',
      'eridu_abzu_apkallu',
      'phoenician_tyre_mariner',
      'santorini_caldera_automaton',
      'rhodes_helios_archer',
      'ur_ziggurat_scribe_wraith',
      'scylla_strait_horror',
      'babylon_marduk_paladin',
      'karnak_obelisk_sphinx',
      'duat_ammut_devourer',
      'cretan_bronze_hoplomachus',
      'osiris_lapis_ushabti',
      'serqet_scorpion_empress',
    ],
  },
  {
    url: '/assets/sprites/mob_africa_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 3,
    rows: 7,
    slots: [
      'nok_terracotta_spirit',
      'benin_bronze_leopard',
      'aksum_stele_sentinel',
      'yoruba_sango_invoker',
      'timbuktu_ink_scholar',
      'tuareg_indigo_outrider',
      'kilwa_coral_corsair',
      'anansi_golden_weaver',
      'meroitic_apedemak_lion',
      'congo_ironwood_sentinel',
      'dogon_sirius_astronomer',
      'zulu_iklwa_regiment',
      'serengeti_crowned_lion',
      'nile_sobek_stalker',
      'hausa_quilted_cavalry',
      'mami_wata_tide_spirit',
      'lalibela_basalt_templar',
      'grootslang_diamond_beast',
      'bornu_mail_emir_guard',
      'kalahari_sun_mantis',
      'nyaminyami_zambezi_lord',
    ],
  },
  {
    url: '/assets/sprites/mob_asia_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'indus_seal_unicorn_guard',
      'shang_oracle_bone_seer',
      'maurya_war_elephant_driver',
      'sogdian_silk_caravan_guard',
      'kunlun_jade_qilin',
      'kalaripayattu_viper_adept',
      'chu_bronze_chime_mystic',
      'himalayan_yeti_guardian',
      'kushan_sun_archer',
      'jiangshi_talisman_guard',
      'vedic_asura_fire_blade',
      'mekong_naga_rajah',
      'xiongnu_iron_raider',
      'tibetan_snow_lion',
      'varanasi_ghat_ascetic',
      'zhou_jiuding_guard',
      'taotie_bronze_mask',
      'han_repeating_crossbow',
      'mahakali_obsidian_dancer',
      'yellow_river_long_dragon',
      'indra_vajra_avatar',
    ],
  },
  {
    url: '/assets/sprites/mob_japan_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'kofun_haniwa_lancer',
      'ainu_kamuy_bear_warden',
      'yayoi_dotaku_mystic',
      'kappa_river_grappler',
      'hayato_bamboo_shieldman',
      'tanuki_moon_drummer',
      'ise_shrine_miko_sentinel',
      'koka_bamboo_shinobi',
      'yuki_onna_mount_wraith',
      'nara_bronze_guardian',
      'kamaitachi_gale_weasel',
      'izumo_yamata_spawn',
      'yamabushi_conch_ascetic',
      'jorogumo_silk_specter',
      'ashigaru_oyoroi_commander',
      'gashadokuro_star_skeleton',
      'raijin_thunder_drummer',
      'fujin_gale_bag_spirit',
      'sakurajima_magma_oni',
      'amaterasu_mirror_avatar',
      'ryujin_coral_dragon',
    ],
  },
  {
    url: '/assets/sprites/mob_australia_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 7,
    rows: 3,
    slots: [
      'pilbara_ironstone_warden',
      'nullarbor_limestone_phantom',
      'kakadu_barramundi_spirit',
      'koori_woomera_lancer',
      'kata_tjuta_ochre_monolith',
      'arnhem_namarrgon_lightning',
      'daintree_cassowary_stalker',
      'kimberley_boab_guardian',
      'simpson_dune_spinifex',
      'tasman_thylacine_phantom',
      'murujuga_petroglyph_dancer',
      'gulf_mangrove_croc_fiend',
      'noongar_karri_sentinel',
      'eyre_salt_mirage_wraith',
      'tiddalik_flood_frog',
      'flinders_copper_kestrel',
      'macdonnell_ghost_gum_warden',
      'barkly_bushfire_hawk',
      'gunditjmara_basalt_eel',
      'baiame_sky_crest_herald',
      'uluru_prismatic_guardian',
    ],
  },
  {
    url: '/assets/sprites/mob_north_america_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 3,
    rows: 7,
    slots: [
      'adena_copper_warden',
      'pueblo_mesa_slinger',
      'serpent_mound_coil',
      'ojibwe_thunderbird_scout',
      'olmec_basalt_head_golem',
      'mississippi_shell_lancer',
      'yucatan_cenote_diver',
      'zapotec_cloud_raider',
      'pacific_raven_trickster',
      'pawnee_morning_star_scout',
      'toltec_atlantean_column',
      'xibalba_camazotz_bat',
      'everglades_panther_stalker',
      'teotihuacan_feathered_viper',
      'tlaxcalan_heron_captain',
      'mexica_ocelotl_veteran',
      'mishipeshu_copper_lynx',
      'popocatepetl_ash_warrior',
      'apache_canyon_rider',
      'skinwalker_bone_howler',
      'quetzalcoatl_sun_herald',
    ],
  },
  {
    url: '/assets/sprites/mob_south_america_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 3,
    rows: 7,
    slots: [
      'chavin_jaguar_priest',
      'paracas_textile_mystic',
      'chimu_moon_goldsmith',
      'tiwanaku_gateway_colossus',
      'chachapoya_cloud_slinger',
      'amazon_poison_dart_hunter',
      'titicaca_reed_marauder',
      'supay_mine_demon',
      'muisca_el_dorado_guard',
      'huari_polychrome_sentinel',
      'atacama_salt_mirage',
      'boitata_fire_serpent',
      'patagonia_pampa_bola_rider',
      'inti_raymi_sun_priest',
      'amazon_anaconda_spirit',
      'sacsayhuaman_puma_guard',
      'condor_peak_sky_spirit',
      'mapuche_pillan_invoker',
      'curupira_backward_warden',
      'machu_picchu_sun_sentinel',
      'viracocha_foam_avatar',
    ],
  },
  {
    url: '/assets/sprites/boss_t5_t6_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 6,
    rows: 2,
    slots: [
      'raid_knucker_lyminster',
      'cernunnos_boss',
      'raid_t5_minotaur_knossos',
      'hercynian_boar_boss',
      'nyaminyami_boss',
      'raid_t5_bunyip_billabong',
      'raid_wilmington_longman',
      'talos_boss',
      'balor_boss',
      'piasa_thunderbird_boss',
      'chimera_boss',
      'inti_sentinel_boss',
    ],
  },
  {
    url: '/assets/sprites/boss_t7_t8_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 6,
    rows: 2,
    slots: [
      'raid_st_leonards_wyrm',
      'fenrir_boss',
      'vrtra_boss',
      'camazotz_boss',
      'shuten_doji_boss',
      'torngarsuk_boss',
      'raid_wealden_furnace_wraith',
      'jormungandr_boss',
      'amaru_sovereign_boss',
      'jiuding_general_boss',
      'yamata_orochi_boss',
      'apedemak_boss',
    ],
  },
  {
    url: '/assets/sprites/boss_t9_t10_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 6,
    rows: 3,
    slots: [
      'raid_chanctonbury_hart',
      'apep_boss',
      'yurlunggur_boss',
      'gilgamesh',
      'vajra_ascendant',
      'raid_t9_valkyrie_freyja',
      'baiame_avatar_boss',
      'duat_herald',
      null,
      null,
      'raid_pendragon_twin_wyrms',
      'tiamat_abzu_boss',
      'jade_general',
      null,
      'raid_t10_odin_allfather',
      'raid_t10_huitzilopochtli',
      'caer_bannog_rabbit',
      'raid_beelzebub',
    ],
  },
  {
    url: '/assets/sprites/boss_greece_v2.webp',
    hasCaptions: false,
    preSliced: true,
    cols: 6,
    rows: 2,
    slots: [
      'greek_boss_t1_antinous',
      'greek_boss_t2_marsyas',
      'greek_boss_t3_palladium',
      'greek_boss_t4_python',
      'greek_boss_t5_leonidas',
      'greek_boss_t6_nemean_lion',
      'greek_boss_t7_asterion',
      'greek_boss_t8_circe',
      'greek_boss_t9_krios',
      'greek_boss_t10_typhon',
      'immortal_poseidon',
      'nyx_erebus_boss',
    ],
  },
];

interface SheetSlotRef {
  sheet: SheetSpec;
  slotIdx: number;
}

const BASE_KEY_TO_SLOT = new Map<string, SheetSlotRef>();
for (const sheet of MOB_BOSS_SHEETS) {
  sheet.slots.forEach((slotKey, slotIdx) => {
    if (slotKey) {
      BASE_KEY_TO_SLOT.set(slotKey, { sheet, slotIdx });
    }
  });
}

const CLASS_KEY_ALIASES: Readonly<Record<string, string>> = {
  warrior: 'warrior_t1_conscript',
  mage: 'mage_t1_scribe',
  rogue: 'rogue_t1_pathfinder',
  warden: 'warden_t1_grovekeeper',
  shadowmancer: 'shadowmancer_t1_acolyte',
  monk: 'monk_t1_initiate',
  sword_dancer: 'sword_dancer_t1_initiate',
  blood_mage: 'blood_mage_t7_sanguimancer',
  blood_mage_t1_initiate: 'blood_mage_t7_sanguimancer',
  blood_mage_t10_count: 'blood_mage_t10_nosferatu_archon',
  immortal_odin: 'raid_t10_odin_allfather',
};

interface HdVariantSeed {
  id: string;
  baseSprite: string;
  palette: Readonly<Record<string, string>>;
}

const EXPANDED_MOB_BY_ID = new Map<string, ExpandedMobSeed>();
for (const mob of EXPANDED_MOBS) {
  EXPANDED_MOB_BY_ID.set(mob.id, mob);
}

const DUELIST_HD_VARIANTS = new Map<string, HdVariantSeed>([
  [
    'npc_card_duelist',
    {
      id: 'npc_card_duelist',
      baseSprite: 'mage_t6_chronomancer',
      palette: { B: '#065F46', C: '#10B981', G: '#FBBF24' },
    },
  ],
  [
    'duelist_avalon_herald',
    {
      id: 'duelist_avalon_herald',
      baseSprite: 'warden_t6_hydra_tamer',
      palette: { E: '#059669', T: '#10B981', G: '#FBBF24' },
    },
  ],
  ['duelist_imperial_tactician', { id: 'duelist_imperial_tactician', baseSprite: 'warrior_t8_paladin_asc_base', palette: { B: '#B91C1C', C: '#EF4444', G: '#F59E0B' } }],
  ['duelist_obsidian_oracle', { id: 'duelist_obsidian_oracle', baseSprite: 'mage_t7_astral_weaver', palette: { P: '#0F766E', V: '#14B8A6', C: '#2DD4BF' } }],
  ['duelist_duat_croupier', { id: 'duelist_duat_croupier', baseSprite: 'mage_t6_chronomancer', palette: { B: '#1D4ED8', C: '#60A5FA', G: '#F59E0B' } }],
  ['duelist_celestial_master', { id: 'duelist_celestial_master', baseSprite: 'rogue_t6_shinobi', palette: { R: '#DB2777', P: '#F472B6', G: '#FDE047' } }],
  ['duelist_dreamtime_sovereign', { id: 'duelist_dreamtime_sovereign', baseSprite: 'warden_t9_primordial_druid_orig', palette: { E: '#EA580C', T: '#F97316', B: '#38BDF8' } }],
  ['duelist_aurora_seer', { id: 'duelist_aurora_seer', baseSprite: 'mage_t9_celestial_orig', palette: { B: '#0284C7', C: '#38BDF8', V: '#6EE7B7' } }],
  ['duelist_skald_champion', { id: 'duelist_skald_champion', baseSprite: 'warden_t7_dragon_bonded', palette: { R: '#1E40AF', F: '#38BDF8', T: '#5EEAD4' } }],
  ['duelist_legion_tactician', { id: 'duelist_legion_tactician', baseSprite: 'warrior_t6_spartan', palette: { R: '#DC2626', P: '#F87171', G: '#F59E0B' } }],
  ['duelist_mound_watcher', { id: 'duelist_mound_watcher', baseSprite: 'mage_t10_pangaean_asc_base', palette: { E: '#059669', T: '#2DD4BF', G: '#D4A24C' } }],
  ['duelist_serapeum_scholar', { id: 'duelist_serapeum_scholar', baseSprite: 'mage_t9_celestial_orig', palette: { B: '#1D4ED8', C: '#60A5FA', G: '#F59E0B' } }],
  ['duelist_kurama_onmyo', { id: 'duelist_kurama_onmyo', baseSprite: 'mage_t7_astral_weaver', palette: { P: '#991B1B', V: '#EF4444', C: '#F59E0B' } }],
]);

const SPECIAL_BOSS_HD_VARIANTS = new Map<string, HdVariantSeed>([
  // All 18 Realm Gods now have bespoke 64-bit pixel-art sprites (Sheet A, Sheet B, & boss_beelzebub)
  // 15 Megalithic Dungeon Archons
  ['stonehenge_trilithon_boss', { id: 'stonehenge_trilithon_boss', baseSprite: 'standing_stone_warden', palette: { G: '#4ADE80', C: '#2DD4BF', B: '#38BDF8' } }],
  ['avebury_solstice_boss', { id: 'avebury_solstice_boss', baseSprite: 'cernunnos_boss', palette: { G: '#5EEAD4', C: '#2DD4BF', H: '#FDE68A' } }],
  ['thule_glacier_boss', { id: 'thule_glacier_boss', baseSprite: 'tupilaq_bone_chimera', palette: { B: '#38BDF8', C: '#7DD3FC', W: '#E0F2FE' } }],
  ['jelling_runestone_boss', { id: 'jelling_runestone_boss', baseSprite: 'nordic_runestone_troll', palette: { B: '#0EA5E9', C: '#38BDF8', G: '#22D3EE' } }],
  ['pantheon_forum_boss', { id: 'pantheon_forum_boss', baseSprite: 'mars_champion_boss', palette: { R: '#EA580C', G: '#FBBF24', C: '#FB923C' } }],
  ['carpathian_megalith_boss', { id: 'carpathian_megalith_boss', baseSprite: 'koschei_deathless_lich', palette: { R: '#FB7185', P: '#BE123C', V: '#A855F7' } }],
  ['giza_pyramid_boss', { id: 'giza_pyramid_boss', baseSprite: 'anubis_duat_jackal', palette: { G: '#FBBF24', Y: '#FDE68A', B: '#D97706' } }],
  ['ur_ziggurat_boss', { id: 'ur_ziggurat_boss', baseSprite: 'clay_golem', palette: { G: '#F59E0B', C: '#38BDF8', Y: '#FEF08A' } }],
  ['zimbabwe_monolith_boss', { id: 'zimbabwe_monolith_boss', baseSprite: 'zimbabwe_stone_guardian', palette: { G: '#F59E0B', E: '#4ADE80', Y: '#FCD34D' } }],
  ['xibalba_pyramid_boss', { id: 'xibalba_pyramid_boss', baseSprite: 'aztec_eagle_champion', palette: { E: '#34D399', T: '#10B981', G: '#FBBF24' } }],
  ['inti_pyramid_boss', { id: 'inti_pyramid_boss', baseSprite: 'andean_inti_golem', palette: { G: '#FACC15', Y: '#FEF08A', R: '#FB923C' } }],
  ['saraswati_stepwell_boss', { id: 'saraswati_stepwell_boss', baseSprite: 'astral_naga', palette: { B: '#38BDF8', T: '#2DD4BF', G: '#FBBF24' } }],
  ['haojing_pagoda_boss', { id: 'haojing_pagoda_boss', baseSprite: 'jade_general', palette: { P: '#C084FC', V: '#7E22CE', G: '#FBBF24' } }],
  ['kurama_pagoda_boss', { id: 'kurama_pagoda_boss', baseSprite: 'yamato_tengu_duelist', palette: { P: '#F472B6', R: '#EC4899', Y: '#FBCFE8' } }],
  ['uluru_pyramid_boss', { id: 'uluru_pyramid_boss', baseSprite: 'baiame_avatar_boss', palette: { R: '#FB923C', G: '#F59E0B', Y: '#FEF08A' } }],
  // Weather World Event Bosses
  ['event_crimson_archvampire', { id: 'event_crimson_archvampire', baseSprite: 'dracul_sovereign_boss', palette: { R: '#E11D48', P: '#FB7185', G: '#F59E0B' } }],
  ['event_astral_valkyrie', { id: 'event_astral_valkyrie', baseSprite: 'valkyrie_shieldmaiden', palette: { B: '#38BDF8', C: '#818CF8', G: '#FBBF24' } }],
  ['event_thunderbird_sovereign', { id: 'event_thunderbird_sovereign', baseSprite: 'piasa_thunderbird_boss', palette: { B: '#0EA5E9', C: '#22D3EE', G: '#FACC15' } }],
  ['event_solar_ra_phoenix', { id: 'event_solar_ra_phoenix', baseSprite: 'garuda_solar_raptor', palette: { R: '#F97316', G: '#FBBF24', Y: '#FEF08A' } }],
  ['event_sun_serpent_yurlung', { id: 'event_sun_serpent_yurlung', baseSprite: 'yurlunggur_boss', palette: { G: '#F59E0B', R: '#EA580C', Y: '#FEF08A' } }],
  // Nocturnal Regional Bosses (Spawn at Night, Despawn at Day)
  ['wendigo_boss', { id: 'wendigo_boss', baseSprite: 'wendigo_frost_hunger', palette: { W: '#E0F2FE', C: '#38BDF8', R: '#EF4444' } }],
  ['black_shuck_boss', { id: 'black_shuck_boss', baseSprite: 'shuck_phantom_hound', palette: { D: '#090D16', R: '#EF4444', C: '#7DD3FC' } }],
  ['qivittoq_wraith_boss', { id: 'qivittoq_wraith_boss', baseSprite: 'inuit_qivittoq_wanderer', palette: { C: '#38BDF8', G: '#4ADE80', P: '#9333EA' } }],
  ['nattmara_boss', { id: 'nattmara_boss', baseSprite: 'glacier_wight', palette: { P: '#9333EA', C: '#38BDF8', D: '#090D16' } }],
  ['leshy_nightmare_boss', { id: 'leshy_nightmare_boss', baseSprite: 'leshy_hercynian_stalker', palette: { G: '#15803D', P: '#9333EA', D: '#090D16' } }],
  ['striga_noctis_boss', { id: 'striga_noctis_boss', baseSprite: 'gorgon_aegean_petrifier', palette: { R: '#E11D48', P: '#7E22CE', D: '#090D16' } }],
  ['soucouyant_boss', { id: 'soucouyant_boss', baseSprite: 'shadow_death_bat', palette: { R: '#EA580C', G: '#FBBF24', D: '#090D16' } }],
  ['popobawa_boss', { id: 'popobawa_boss', baseSprite: 'impundulu_storm_bird', palette: { P: '#9333EA', R: '#EF4444', D: '#090D16' } }],
  ['vetala_boss', { id: 'vetala_boss', baseSprite: 'vedic_yaksha_monk', palette: { P: '#7E22CE', R: '#DC2626', D: '#090D16' } }],
  ['nurarihyon_boss', { id: 'nurarihyon_boss', baseSprite: 'yamato_tengu_duelist', palette: { P: '#A855F7', G: '#F59E0B', D: '#090D16' } }],
  ['min_min_wraith_boss', { id: 'min_min_wraith_boss', baseSprite: 'will_o_wisp_spirit', palette: { G: '#4ADE80', C: '#38BDF8', D: '#090D16' } }],
  ['nyx_erebus_boss', { id: 'nyx_erebus_boss', baseSprite: 'ghost_astral_sovereign', palette: { P: '#A855F7', C: '#38BDF8', D: '#090D16' } }],
  // Hades Final Story Arc & Post-Hades Stygian Soul-Rift Bosses / Adds
  ['hades_underworld_boss', { id: 'hades_underworld_boss', baseSprite: 'hades_raid_boss', palette: { P: '#A855F7', R: '#E11D48', G: '#FBBF24' } }],
  ['charon_ferryman_boss', { id: 'charon_ferryman_boss', baseSprite: 'koschei_deathless_lich', palette: { C: '#22D3EE', B: '#0F766E', G: '#D4A24C' } }],
  ['cerberus_hound_boss', { id: 'cerberus_hound_boss', baseSprite: 'fenrir_boss', palette: { R: '#EA580C', P: '#E11D48', G: '#FBBF24' } }],
  ['fury_megaera_boss', { id: 'fury_megaera_boss', baseSprite: 'event_abyssal_morrigan', palette: { R: '#DC2626', P: '#F43F5E', G: '#FBBF24' } }],
  ['echo_of_hades_boss', { id: 'echo_of_hades_boss', baseSprite: 'hades_raid_boss', palette: { C: '#38BDF8', P: '#C084FC', D: '#0F172A' } }],
  ['stygian_rift_add', { id: 'stygian_rift_add', baseSprite: 'ghost_spectral_knight', palette: { P: '#D946EF', C: '#818CF8', D: '#0F172A' } }],
  // Endgame & Wandering Peddler Player Skins / Town Provisioner NPC
  ['hades_pale_reaper', { id: 'hades_pale_reaper', baseSprite: 'rogue_t9_reaper', palette: { C: '#38BDF8', B: '#94A3B8', G: '#E2E8F0' } }],
  ['rift_stygian_harbinger', { id: 'rift_stygian_harbinger', baseSprite: 'blood_mage_t10_nosferatu_archon_asc_base', palette: { P: '#C026D3', V: '#E879F9', G: '#F59E0B' } }],
  ['peddler_highland_ranger', { id: 'peddler_highland_ranger', baseSprite: 'warden_t4_packlord', palette: { G: '#10B981', E: '#047857', H: '#D4A24C' } }],
  ['peddler_valkyrie_skald', { id: 'peddler_valkyrie_skald', baseSprite: 'valkyrie_shieldmaiden', palette: { B: '#38BDF8', W: '#E0F2FE', G: '#FACC15' } }],
  ['peddler_alpine_templar', { id: 'peddler_alpine_templar', baseSprite: 'warrior_t8_paladin_asc_base', palette: { R: '#DC2626', W: '#E2E8F0', G: '#FBBF24' } }],
  ['peddler_venetian_masquerade', { id: 'peddler_venetian_masquerade', baseSprite: 'sword_dancer_t7_duelist', palette: { R: '#BE123C', G: '#FBBF24', P: '#7E22CE' } }],
  ['peddler_wallachian_voivode', { id: 'peddler_wallachian_voivode', baseSprite: 'dracul_sovereign_boss', palette: { R: '#991B1B', P: '#E11D48', G: '#D4A24C' } }],
  // Regional Named Overworld / Quest Mobs
  ['cotswold_barrow_wight', { id: 'cotswold_barrow_wight', baseSprite: 'skeleton_barrow_wight', palette: { C: '#5EEAD4', G: '#34D399', B: '#94A3B8' } }],
  ['caerleon_cairn_hound', { id: 'caerleon_cairn_hound', baseSprite: 'cairn_hound_beast', palette: { G: '#64748B', R: '#F59E0B', B: '#475569' } }],
  ['dartmoor_bog_wisp', { id: 'dartmoor_bog_wisp', baseSprite: 'will_o_wisp_spirit', palette: { G: '#34D399', C: '#2DD4BF', P: '#0F766E' } }],
  ['disko_pack_ice_bear', { id: 'disko_pack_ice_bear', baseSprite: 'polar_spirit_bear', palette: { W: '#E0F2FE', C: '#38BDF8', B: '#0284C7' } }],
  ['anansi_golden_weaver', { id: 'anansi_golden_weaver', baseSprite: 'golden_weaver_arachnid', palette: { G: '#FACC15', Y: '#FEF08A', D: '#1C1917' } }],
  ['black_shuck_phantom', { id: 'black_shuck_phantom', baseSprite: 'shuck_phantom_hound', palette: { D: '#111827', R: '#EF4444', P: '#7E22CE' } }],
]);

const WARDEN_DRUID_MORPH_SHEET_URL =
  '/src/assets/images/warden_druid_morphs_sheet_1796408576544.webp';

const WARDEN_DRUID_MORPH_SLOT_INDEX: Record<string, number> = {
  asc_warden_druid: 0,
  asc_warden_druid_bear: 1,
  asc_warden_druid_dire_wolf: 2,
  asc_warden_druid_storm_eagle: 3,
};

// All 16 Tier 10 Class Ascensions now use bespoke 64-bit pixel-art sprites directly
// (asc_tier10_pack_a, asc_tier10_pack_b, warden_druid_morphs_sheet, and dedicated hdHeroSprites entries).
const ASCENSION_HD_VARIANTS = new Map<string, HdVariantSeed>();

const STANDALONE_HD_SPRITE_URLS: Readonly<Record<string, string>> = {
  famine_horse_rider: '/assets/aistudio/Gemini_Generated_Image_4cxmt04cxmt04cxm_b93ffaf8.webp',
  war_horse_rider: '/assets/aistudio/Gemini_Generated_Image_3lyjx03lyjx03lyj_75a9a959.webp',
  immortal_war: '/assets/aistudio/Gemini_Generated_Image_3lyjx03lyjx03lyj_75a9a959.webp',
  conquest_horse_rider: '/assets/aistudio/Gemini_Generated_Image_wse3qwse3qwse3qw_1ab912ca.webp',
};

const slicedSheetCache = new Map<string, HTMLCanvasElement[]>();
const standaloneSpriteCache = new Map<string, HTMLCanvasElement>();
const variantCanvasCache = new Map<string, HTMLCanvasElement>();
const loadingSheetUrls = new Set<string>();
const loadListeners = new Set<() => void>();

export function isHdMobOrBossKey(key: string): boolean {
  if (isMidwinterSnowmanSpriteKey(key)) return true;
  const lookupKey = CLASS_KEY_ALIASES[key] ?? key;
  if (lookupKey in STANDALONE_HD_SPRITE_URLS) return true;
  if (BASE_KEY_TO_SLOT.has(lookupKey)) return true;
  if (lookupKey in WARDEN_DRUID_MORPH_SLOT_INDEX) return true;
  const exp =
    EXPANDED_MOB_BY_ID.get(lookupKey) ??
    DUELIST_HD_VARIANTS.get(lookupKey) ??
    SPECIAL_BOSS_HD_VARIANTS.get(lookupKey) ??
    ASCENSION_HD_VARIANTS.get(lookupKey);
  return exp ? BASE_KEY_TO_SLOT.has(exp.baseSprite) : false;
}

export function subscribeHdMobSpriteLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  const unsubSnowman = subscribeMidwinterSnowmanSprites(cb);
  return () => {
    loadListeners.delete(cb);
    unsubSnowman();
  };
}

const notifyLoadListeners = createCoalescedNotifier(loadListeners);

function isLightNeutralBg(r: number, g: number, b: number): boolean {
  return isSpriteBackdropNeutral(r, g, b);
}

function isPureWhitePocket(r: number, g: number, b: number): boolean {
  return isEnclosedWhitePocket(r, g, b);
}

/**
 * Finds the best split coordinate within [lo..hi] at the midpoint of a minimal-density whitespace valley.
 * When `preferLast` is enabled (captioned 3x3 sheets), prefers the lowest valid valley so row cuts
 * fall beneath the prior row's caption rather than placing it atop the next row's cell.
 */
function findValleySplit(
  densities: Int32Array,
  lo: number,
  hi: number,
  fallback: number,
  preferLast = false
): number {
  const safeLo = Math.max(1, lo);
  const safeHi = Math.min(densities.length - 2, hi);
  if (safeHi <= safeLo) return fallback;

  let minVal = Infinity;
  for (let i = safeLo; i <= safeHi; i++) {
    if (densities[i] < minVal) minVal = densities[i];
  }

  const tol = minVal + (preferLast ? 3 : 2);
  let bestStart = -1;
  let bestLen = 0;
  let lastValidStart = -1;
  let lastValidLen = 0;
  let runStart = -1;

  for (let i = safeLo; i <= safeHi; i++) {
    if (densities[i] <= tol) {
      if (runStart < 0) runStart = i;
      const len = i - runStart + 1;
      if (len > bestLen) {
        bestLen = len;
        bestStart = runStart;
      }
      if (preferLast && len >= 3) {
        lastValidStart = runStart;
        lastValidLen = len;
      }
    } else {
      runStart = -1;
    }
  }

  if (preferLast && lastValidStart >= 0 && lastValidLen >= 3) {
    return lastValidStart + Math.floor(lastValidLen / 2);
  }
  if (bestStart >= 0 && bestLen > 0) {
    return bestStart + Math.floor(bestLen / 2);
  }
  return fallback;
}

function stripCaptionsInCell(
  isBg: Uint8Array,
  data: Uint8ClampedArray,
  cw: number,
  ch: number
): void {
  const total = cw * ch;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  let nextLabel = 1;

  interface CompStats {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    area: number;
    neutralInkCount: number;
  }
  const comps: CompStats[] = [
    { minX: cw, maxX: -1, minY: ch, maxY: -1, area: 0, neutralInkCount: 0 },
  ]; // 1-indexed

  for (let i = 0; i < total; i++) {
    if (isBg[i] || labels[i] !== 0) continue;
    const label = nextLabel++;
    let minX = cw;
    let maxX = -1;
    let minY = ch;
    let maxY = -1;
    let neutralInkCount = 0;
    let head = 0;
    let tail = 0;
    labels[i] = label;
    queue[tail++] = i;

    while (head < tail) {
      const cur = queue[head++];
      const x = cur % cw;
      const y = (cur - x) / cw;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      const p = cur * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const mean = (r + g + b) / 3;
      if (sat <= 52 && mean <= 224) {
        neutralInkCount++;
      }

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= cw) continue;
          const n = ny * cw + nx;
          if (!isBg[n] && labels[n] === 0) {
            labels[n] = label;
            queue[tail++] = n;
          }
        }
      }
    }

    comps.push({ minX, maxX, minY, maxY, area: tail, neutralInkCount });
  }

  // Only genuine large silhouettes count as primary sprite parts so wide caption words cannot promote themselves
  const minBodyH = Math.max(48, Math.round(ch * 0.15));
  const minBodyArea = Math.max(2600, Math.round(total * 0.025));
  const isBodyComp = new Uint8Array(comps.length);
  let mainMinY = ch;
  let mainMaxY = -1;

  for (let c = 1; c < comps.length; c++) {
    const st = comps[c];
    const h = st.maxY - st.minY + 1;
    const w = st.maxX - st.minX + 1;
    const neutralRatio = st.neutralInkCount / Math.max(1, st.area);
    // Guard against merged 2-line wide neutral text banners masquerading as short wide bodies
    const looksLikeWideMergedText =
      st.minY >= Math.round(ch * 0.7) &&
      h <= Math.round(ch * 0.18) &&
      w > h * 2.2 &&
      st.area < minBodyArea * 1.3 &&
      neutralRatio >= 0.58;

    if (!looksLikeWideMergedText && (h >= minBodyH || st.area >= minBodyArea)) {
      isBodyComp[c] = 1;
      if (st.minY < mainMinY) mainMinY = st.minY;
      if (st.maxY > mainMaxY) mainMaxY = st.maxY;
    }
  }

  if (mainMaxY < 0) return;

  const shouldErase = new Uint8Array(comps.length);
  const maxGlyphH = Math.max(36, Math.round(ch * 0.15));
  const maxGlyphArea = Math.max(2400, Math.round(total * 0.032));

  for (let c = 1; c < comps.length; c++) {
    if (isBodyComp[c]) continue;
    const st = comps[c];
    const h = st.maxY - st.minY + 1;
    if (h > maxGlyphH || st.area > maxGlyphArea) continue;

    const neutralRatio = st.neutralInkCount / Math.max(1, st.area);

    // 1. Leaked caption at top of cell above primary sprite head/crown
    if (
      st.maxY < mainMinY - 1 &&
      st.maxY <= Math.round(ch * 0.26) &&
      h <= Math.round(ch * 0.11) &&
      neutralRatio >= 0.48
    ) {
      shouldErase[c] = 1;
      continue;
    }

    // 2. Caption cleanly below lowest primary silhouette edge
    if (
      st.minY > mainMaxY + 1 &&
      h <= Math.max(34, Math.round(ch * 0.13)) &&
      st.area <= Math.max(2400, Math.round(total * 0.028))
    ) {
      shouldErase[c] = 1;
      continue;
    }

    // 3. Bottom-band caption/2-line label/corner letter leak alongside low flanking capes, waves, or lightning
    if (
      st.minY >= Math.round(ch * 0.65) &&
      h <= Math.max(38, Math.round(ch * 0.14)) &&
      neutralRatio >= 0.5
    ) {
      let lowestBodyYAbove = -1;
      const scanTop = Math.max(0, st.minY - Math.round(ch * 0.22));
      for (let y = st.minY - 1; y >= scanTop; y--) {
        const rowOff = y * cw;
        let hitBody = false;
        for (let x = st.minX; x <= st.maxX; x++) {
          const lbl = labels[rowOff + x];
          if (lbl > 0 && isBodyComp[lbl]) {
            lowestBodyYAbove = y;
            hitBody = true;
            break;
          }
        }
        if (hitBody) break;
      }

      if (lowestBodyYAbove < 0 || st.minY - lowestBodyYAbove >= 3) {
        shouldErase[c] = 1;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    const lbl = labels[i];
    if (lbl > 0 && shouldErase[lbl]) {
      isBg[i] = 1;
    }
  }
}

function processCellCutout(
  srcData: Uint8ClampedArray,
  sheetW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  hasCaptions: boolean
): HTMLCanvasElement {
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);
  const total = cw * ch;

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cw;
  cellCanvas.height = ch;
  const cctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return cellCanvas;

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

  // 1. Exterior BFS flood-fill from cell edges through light neutral background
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

  // 2. Enclosed pure-white pockets (only true backdrop cutouts, preserving silver/white armor glints & eyes)
  const pocketAreaThreshold = Math.max(42, Math.floor((total / (1024 * 1024)) * 380));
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

  // 3. Strip caption text (top leaks, bottom captions, 2-line titles, corner overflows) on labeled sheets
  if (hasCaptions) {
    stripCaptionsInCell(isBg, data, cw, ch);
  }

  // 4. Two-pass white-halo matte strip & strict 1-bit alpha snap (eliminates JPEG/WebP white edge halos)
  stripWhiteHaloAndSnapAlpha(data, cw, ch, isBg);

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= 200) {
      const x = i % cw;
      const y = (i - x) / cw;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  cctx.putImageData(imgData, 0, 0);

  if (maxX < minX || maxY < minY) {
    return cellCanvas;
  }

  // 5. Painterly crop & center into a 256x256 canvas with dark-fantasy contrast & #090C14 ink rim
  const out = cropAndFinalizePixelSprite(cellCanvas, minX, minY, maxX, maxY, 256, 0.05, {
    alphaThreshold: 200,
    outlineHex: '#090c14',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
    painterly: true,
    applyStylePass: true,
  });
  if (out !== cellCanvas) {
    disposeCanvas(cellCanvas);
  }
  return out;
}

function sliceGridSheet(
  img: HTMLImageElement,
  hasCaptions: boolean,
  cols = 3,
  rows = 3,
  hasGridLines = false
): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  // Uniform grid-line sheets (such as 3x3 bordered sprite sheets): inset every cell cleanly past the black borders
  if (hasGridLines) {
    const cellW = w / cols;
    const cellH = h / rows;
    const insetX = Math.max(8, Math.round(cellW * 0.025));
    const insetY = Math.max(8, Math.round(cellH * 0.025));
    const gridCells: HTMLCanvasElement[] = [];
    for (let r = 0; r < rows; r++) {
      const y0 = Math.min(h - 1, Math.round(r * cellH) + insetY);
      const y1 = Math.max(y0 + 1, Math.round((r + 1) * cellH) - insetY);
      for (let c = 0; c < cols; c++) {
        const x0 = Math.min(w - 1, Math.round(c * cellW) + insetX);
        const x1 = Math.max(x0 + 1, Math.round((c + 1) * cellW) - insetX);
        gridCells.push(processCellCutout(sheetData, w, x0, y0, x1, y1, hasCaptions));
      }
    }
    disposeCanvas(work);
    return gridCells;
  }

  // Row foreground pixel density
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

  const rowBounds: number[] = [0];
  for (let r = 1; r < rows; r++) {
    const frac = r / rows;
    rowBounds.push(
      findValleySplit(
        rowDensity,
        Math.floor(h * (frac - 0.09)),
        Math.floor(h * (frac + 0.09)),
        Math.round(h * frac),
        hasCaptions
      )
    );
  }
  rowBounds.push(h);

  const cells: HTMLCanvasElement[] = [];

  for (let r = 0; r < rows; r++) {
    const ry0 = rowBounds[r];
    const ry1 = rowBounds[r + 1];
    // Scan only upper 72% of row band on captioned sheets so wide or 2-line text labels do not pollute column gaps
    const colScanY1 = hasCaptions ? ry0 + Math.floor((ry1 - ry0) * 0.72) : ry1;
    const colDensity = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let cnt = 0;
      for (let y = ry0; y < colScanY1; y++) {
        const p = (y * w + x) * 4;
        if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
          cnt++;
        }
      }
      colDensity[x] = cnt;
    }

    const colBounds: number[] = [0];
    for (let c = 1; c < cols; c++) {
      const frac = c / cols;
      colBounds.push(
        findValleySplit(
          colDensity,
          Math.floor(w * (frac - 0.09)),
          Math.floor(w * (frac + 0.09)),
          Math.round(w * frac)
        )
      );
    }
    colBounds.push(w);

    for (let c = 0; c < cols; c++) {
      const cx0 = colBounds[c];
      const cx1 = colBounds[c + 1];
      cells.push(processCellCutout(sheetData, w, cx0, ry0, cx1, ry1, hasCaptions));
    }
  }

  disposeCanvas(work);
  return cells;
}

function sliceGridSheet2x2WithInset(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  const halfX = Math.floor(w / 2);
  const halfY = Math.floor(h / 2);
  const padX = Math.max(8, Math.round(halfX * 0.045));
  const padY = Math.max(8, Math.round(halfY * 0.045));

  const quads: Array<[number, number, number, number]> = [
    [padX, padY, halfX - padX, halfY - padY],
    [halfX + padX, padY, w - padX, halfY - padY],
    [padX, halfY + padY, halfX - padX, h - padY],
    [halfX + padX, halfY + padY, w - padX, h - padY],
  ];

  const cells = quads.map(([x0, y0, x1, y1]) =>
    processCellCutout(sheetData, w, x0, y0, x1, y1, false)
  );
  disposeCanvas(work);
  return cells;
}

function getDruidMorphCellCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const slotIdx = WARDEN_DRUID_MORPH_SLOT_INDEX[key];
  if (slotIdx === undefined) return null;

  const cells = slicedSheetCache.get(WARDEN_DRUID_MORPH_SHEET_URL);
  if (cells && cells[slotIdx]) {
    return cells[slotIdx];
  }

  if (!loadingSheetUrls.has(WARDEN_DRUID_MORPH_SHEET_URL)) {
    loadingSheetUrls.add(WARDEN_DRUID_MORPH_SHEET_URL);
    enqueueImageLoad(
      WARDEN_DRUID_MORPH_SHEET_URL,
      (img) => {
        try {
          const sliced = sliceGridSheet2x2WithInset(img);
          if (sliced.length === 4) {
            slicedSheetCache.set(WARDEN_DRUID_MORPH_SHEET_URL, sliced);
          }
        } catch {
          // fallback cleanly
        } finally {
          loadingSheetUrls.delete(WARDEN_DRUID_MORPH_SHEET_URL);
          notifyLoadListeners();
        }
      },
      () => {
        loadingSheetUrls.delete(WARDEN_DRUID_MORPH_SHEET_URL);
      }
    );
  }
  return null;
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
  const hn = ((h % 360) + 360) % 360 / 360;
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

function extractTargetAccentHsl(palette: Readonly<Record<string, string>>): [number, number] | null {
  let bestScore = -1;
  let bestH = 0;
  let bestS = 0;
  for (const hex of Object.values(palette)) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) continue;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) continue;
    const [h, s, l] = rgbToHsl(r, g, b);
    if (l < 0.16 || l > 0.88 || s < 0.2) continue;
    const score = s * (1 - Math.abs(l - 0.5) * 0.7);
    if (score > bestScore) {
      bestScore = score;
      bestH = h;
      bestS = s;
    }
  }
  return bestScore > 0 ? [bestH, bestS] : null;
}

function shortestHueDelta(from: number, to: number): number {
  let d = ((to - from + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

function buildVariantCanvas(baseCanvas: HTMLCanvasElement, mob: HdVariantSeed): HTMLCanvasElement {
  const accent = extractTargetAccentHsl(mob.palette);
  if (!accent) return baseCanvas;

  const [targetHue, targetSat] = accent;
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

  // Determine the base sprite's dominant vibrant hue (among pixels with s >= 0.26 & mid lightness)
  const hueBins = new Float32Array(24); // 15-degree buckets
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] < 128) continue;
    const [ph, ps, pl] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
    if (ps < 0.26 || pl < 0.18 || pl > 0.85) continue;
    const bin = Math.floor(((ph % 360) + 360) % 360 / 15) % 24;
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

  // Subtle deterministic lightness shift per mob ID so variants sharing a base hue remain distinguishable
  let idHash = 0;
  for (let i = 0; i < mob.id.length; i++) {
    idHash = (idHash * 31 + mob.id.charCodeAt(i)) | 0;
  }
  const lumNudge = ((Math.abs(idHash) % 5) - 2) * 0.015; // -0.03..+0.03

  // Neutral / dark / stone / white-fur sprites lack a strong dominant chromatic hue:
  // apply a gentle surface tint wash across midtones while preserving charcoal outlines & bright highlights.
  if (bestBin < 0 || bestWeight < 4) {
    for (let p = 0; p < data.length; p += 4) {
      if (data[p + 3] < 128) continue;
      const [ph, ps, pl] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
      if (pl < 0.16 || pl > 0.86) continue;

      const midWeight = 1 - Math.abs(pl - 0.5) * 1.4;
      if (midWeight <= 0.1) continue;

      const newHue = ps > 0.12 ? ph + shortestHueDelta(ph, targetHue) * 0.65 : targetHue;
      const newSat = Math.min(0.55, ps * 0.45 + targetSat * 0.38 * midWeight);
      const newLum = Math.max(0.14, Math.min(0.86, pl + lumNudge));
      const [nr, ng, nb] = hslToRgb(newHue, newSat, newLum);
      data[p] = nr;
      data[p + 1] = ng;
      data[p + 2] = nb;
    }
    octx.putImageData(imgData, 0, 0);
    return out;
  }

  const domHue = bestBin * 15 + 7.5;

  // Recolor pixels aligned with the base sprite's dominant accent hue toward the variant's signature hue
  // while leaving dark charcoal outlines, white highlights, neutral steels, and off-hue skin intact.
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] < 128) continue;
    const [ph, ps, pl] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
    if (ps < 0.16 || pl < 0.14 || pl > 0.88) continue;

    const distToDom = Math.abs(shortestHueDelta(ph, domHue));
    const weight = distToDom <= 60 ? 0.88 * (1 - (distToDom / 68) * 0.42) : ps >= 0.36 ? 0.3 : 0;
    if (weight <= 0.05) continue;

    const newHue = ph + shortestHueDelta(ph, targetHue) * weight;
    const newSat = Math.min(0.95, Math.max(0.16, ps * (1 - weight * 0.35) + targetSat * (weight * 0.35)));
    const newLum = Math.max(0.14, Math.min(0.88, pl + lumNudge * 0.7));
    const [nr, ng, nb] = hslToRgb(newHue, newSat, newLum);
    data[p] = nr;
    data[p + 1] = ng;
    data[p + 2] = nb;
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}

function slicePreSlicedAtlas(
  img: HTMLImageElement,
  cols: number,
  rows: number
): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const cellW = Math.max(1, Math.floor(w / cols));
  const cellH = Math.max(1, Math.floor(h / rows));
  const cells: HTMLCanvasElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement('canvas');
      cell.width = cellW;
      cell.height = cellH;
      const ctx = cell.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
      }
      (cell as TaggedSpriteCanvas).__painterly = true;
      cells.push(cell);
    }
  }
  return cells;
}

function getBaseCellCanvas(slotRef: SheetSlotRef): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const { sheet, slotIdx } = slotRef;
  const cells = slicedSheetCache.get(sheet.url);
  if (cells && cells[slotIdx]) {
    return cells[slotIdx];
  }

  if (!loadingSheetUrls.has(sheet.url)) {
    loadingSheetUrls.add(sheet.url);
    enqueueImageLoad(
      sheet.url,
      (img) => {
        try {
          const cols = sheet.cols ?? 3;
          const rows = sheet.rows ?? 3;
          const sliced = sheet.preSliced
            ? slicePreSlicedAtlas(img, cols, rows)
            : sliceGridSheet(img, sheet.hasCaptions, cols, rows, Boolean(sheet.hasGridLines));
          if (sliced.length === cols * rows) {
            slicedSheetCache.set(sheet.url, sliced);
          }
        } catch {
          // fallback cleanly to 24x24 pixel matrix sprite if canvas read fails
        } finally {
          loadingSheetUrls.delete(sheet.url);
          notifyLoadListeners();
        }
      },
      () => {
        loadingSheetUrls.delete(sheet.url);
      }
    );
  }

  return null;
}

const shadowmancerGreyCache = new Map<string, HTMLCanvasElement>();

function isCheckerboardNeutralBg(r: number, g: number, b: number): boolean {
  if (isLightNeutralBg(r, g, b)) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  const mean = (r + g + b) / 3;
  // Catch baked transparent-checkerboard light grey/white squares (including JPEG edge blend)
  return mean >= 170 && min >= 158 && sat <= 26;
}

function processStandaloneSpriteCutout(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const total = w * h;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Exterior 4-edge BFS flood-fill removing white/grey checkerboard backdrop
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isCheckerboardNeutralBg(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) trySeed(idx - 1);
    if (x < w - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - w);
    if (y < h - 1) trySeed(idx + w);
  }

  // 2. Remove enclosed checkerboard pockets (e.g. between horse legs, scythe shaft, scales)
  const pocketVisited = new Uint8Array(total);
  const pocketQueue = new Int32Array(total);
  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p0 = i * 4;
    if (!isCheckerboardNeutralBg(data[p0], data[p0 + 1], data[p0 + 2])) continue;

    let pHead = 0;
    let pTail = 0;
    pocketVisited[i] = 1;
    pocketQueue[pTail++] = i;

    let pureWhiteCount = 0;
    let midGreyCount = 0;
    let pureNeutralCount = 0;
    let checkerEdgeTransitions = 0;
    let darkBorderContacts = 0;
    let borderContacts = 0;

    while (pHead < pTail) {
      const cur = pocketQueue[pHead++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const cp = cur * 4;
      const cr = data[cp];
      const cg = data[cp + 1];
      const cb = data[cp + 2];
      const cMin = Math.min(cr, cg, cb);
      const cMax = Math.max(cr, cg, cb);
      const cSat = cMax - cMin;
      const cMean = (cr + cg + cb) / 3;
      if (cSat <= 10) pureNeutralCount++;
      if (cMin >= 236 && cSat <= 12) pureWhiteCount++;
      else if (cMean >= 176 && cMean <= 222 && cSat <= 12) midGreyCount++;

      // Detect crisp neutral white <-> mid-grey checkerboard square transitions (not smooth painted cloth)
      if (cSat <= 12) {
        if (cx + 1 < w) {
          const rp = (cur + 1) * 4;
          const rSat = Math.max(data[rp], data[rp + 1], data[rp + 2]) - Math.min(data[rp], data[rp + 1], data[rp + 2]);
          const rMean = (data[rp] + data[rp + 1] + data[rp + 2]) / 3;
          if (rSat <= 12 && Math.abs(cMean - rMean) >= 24 && Math.min(cMean, rMean) >= 174) {
            checkerEdgeTransitions++;
          }
        }
        if (cy + 1 < h) {
          const bp = (cur + w) * 4;
          const bSat = Math.max(data[bp], data[bp + 1], data[bp + 2]) - Math.min(data[bp], data[bp + 1], data[bp + 2]);
          const bMean = (data[bp] + data[bp + 1] + data[bp + 2]) / 3;
          if (bSat <= 12 && Math.abs(cMean - bMean) >= 24 && Math.min(cMean, bMean) >= 174) {
            checkerEdgeTransitions++;
          }
        }
      }

      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];
      for (let nIdx = 0; nIdx < 4; nIdx++) {
        const nb = neighbors[nIdx];
        if (nb < 0 || isBg[nb] || pocketVisited[nb]) continue;
        const np = nb * 4;
        if (isCheckerboardNeutralBg(data[np], data[np + 1], data[np + 2])) {
          pocketVisited[nb] = 1;
          pocketQueue[pTail++] = nb;
        } else {
          borderContacts++;
          const nMean = (data[np] + data[np + 1] + data[np + 2]) / 3;
          if (nMean <= 112) darkBorderContacts++;
        }
      }
    }

    const neutralRatio = pTail > 0 ? pureNeutralCount / pTail : 0;
    const looksLikeMultiSquareCheckerboard =
      pTail >= 24 && pureWhiteCount >= 6 && midGreyCount >= 6 && checkerEdgeTransitions >= 10;
    const looksLikeSmallSingleSquareHole =
      pTail >= 16 &&
      pTail <= 900 &&
      neutralRatio >= 0.82 &&
      borderContacts > 0 &&
      darkBorderContacts / borderContacts >= 0.64;

    if (looksLikeMultiSquareCheckerboard || looksLikeSmallSingleSquareHole) {
      for (let k = 0; k < pTail; k++) {
        isBg[pocketQueue[k]] = 1;
      }
    }
  }

  // 3. Strip anti-aliased light halo & snap strict 1-bit alpha
  stripWhiteHaloAndSnapAlpha(data, w, h, isBg);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= 200) {
      const x = i % w;
      const y = (i - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (maxX < minX || maxY < minY) return work;

  const out = cropAndFinalizePixelSprite(work, minX, minY, maxX, maxY, 320, 0.04, {
    alphaThreshold: 200,
    outlineHex: '#090c14',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
    painterly: true,
    applyStylePass: true,
  });
  if (out !== work) {
    disposeCanvas(work);
  }
  return out;
}

function getStandaloneSpriteCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const cached = standaloneSpriteCache.get(key);
  if (cached) return cached;

  const url = STANDALONE_HD_SPRITE_URLS[key];
  if (!url) return null;

  if (!loadingSheetUrls.has(url)) {
    loadingSheetUrls.add(url);
    enqueueImageLoad(
      url,
      (img) => {
        try {
          const processed = processStandaloneSpriteCutout(img);
          for (const [aliasKey, aliasUrl] of Object.entries(STANDALONE_HD_SPRITE_URLS)) {
            if (aliasUrl === url) {
              standaloneSpriteCache.set(aliasKey, processed);
            }
          }
        } catch {
          // fallback cleanly to 24x24 pixel matrix sprite if canvas read fails
        } finally {
          loadingSheetUrls.delete(url);
          notifyLoadListeners();
        }
      },
      () => {
        loadingSheetUrls.delete(url);
      }
    );
  }
  return null;
}

export function getHdMobOrBossCanvas(rawKey: string): HTMLCanvasElement | null {
  if (isMidwinterSnowmanSpriteKey(rawKey)) {
    return getMidwinterSnowmanCanvas(rawKey);
  }
  const key = CLASS_KEY_ALIASES[rawKey] ?? rawKey;
  if (key in STANDALONE_HD_SPRITE_URLS) {
    return getStandaloneSpriteCanvas(key);
  }
  if (key in WARDEN_DRUID_MORPH_SLOT_INDEX) {
    return getDruidMorphCellCanvas(key);
  }

  const directSlot = BASE_KEY_TO_SLOT.get(key);
  if (directSlot) {
    const baseCell = getBaseCellCanvas(directSlot);
    if (!baseCell) return null;
    return baseCell;
  }

  const cachedVariant = variantCanvasCache.get(key);
  if (cachedVariant) return cachedVariant;

  const expanded: HdVariantSeed | undefined =
    EXPANDED_MOB_BY_ID.get(key) ??
    DUELIST_HD_VARIANTS.get(key) ??
    SPECIAL_BOSS_HD_VARIANTS.get(key) ??
    ASCENSION_HD_VARIANTS.get(key);
  if (!expanded) return null;

  const baseSlot = BASE_KEY_TO_SLOT.get(expanded.baseSprite);
  if (!baseSlot) return null;

  const baseCanvas = getBaseCellCanvas(baseSlot);
  if (!baseCanvas) return null;

  const workingBase = baseCanvas;
  const variant = buildVariantCanvas(workingBase, expanded);
  const finalCanvas = ASCENSION_HD_VARIANTS.has(key)
    ? enhanceAscensionCanvas(variant, key as AscensionSpriteKey)
    : variant;
  if (workingBase !== baseCanvas && workingBase !== variant) {
    disposeCanvas(workingBase);
  }
  if (variant !== finalCanvas && variant !== baseCanvas) {
    disposeCanvas(variant);
  }
  variantCanvasCache.set(key, finalCanvas);
  return finalCanvas;
}

export function preloadAscensionPairForArchetype(archetype: ArchetypeId): void {
  const pair = getAscensionsForArchetype(archetype);
  for (const asc of pair) {
    const key = getAscensionSpriteKey(asc.id, null);
    getHdMobOrBossCanvas(key);
    if (asc.id === 'warden_druid') {
      getHdMobOrBossCanvas('asc_warden_druid_bear');
      getHdMobOrBossCanvas('asc_warden_druid_dire_wolf');
      getHdMobOrBossCanvas('asc_warden_druid_storm_eagle');
    }
  }
}

export function invalidateMobVariantCache(keys?: string[]): void {
  if (keys && keys.length > 0) {
    for (const key of keys) {
      const cachedVariant = variantCanvasCache.get(key);
      if (cachedVariant) {
        disposeCanvas(cachedVariant);
        variantCanvasCache.delete(key);
      }
      const greyKey = `${key}::hl-grey-v2`;
      const cachedGrey = shadowmancerGreyCache.get(greyKey);
      if (cachedGrey) {
        disposeCanvas(cachedGrey);
        shadowmancerGreyCache.delete(greyKey);
      }
      // Immediately warm the newly requested key so UI/Overworld/Combat switch instantaneously
      getHdMobOrBossCanvas(key);
    }
  }
  notifyLoadListeners();
}

export function preloadCoreMobAndClassSheets(): void {
  const coreKeys = [
    'warrior',
    'mage',
    'rogue',
    'warden',
    'shadowmancer',
    'monk',
    'sword_dancer',
    'blood_mage',
    'warrior_t10_deicide',
    'mage_t10_pangaean',
    'rogue_t10_eclipse',
    'warden_t10_gaia_avatar',
    'warden_t9_primordial_druid',
    'shadowmancer_t10_astral_shadowlord',
    'monk_t10_nirvana_sovereign',
    'sword_dancer_t10_ansei',
    'blood_mage_t7_sanguimancer',
    'raid_knucker_lyminster',
    'raid_st_leonards_wyrm',
    'raid_chanctonbury_hart',
    'greek_boss_t1_antinous',
    'summon_world_tree_stag',
    'ghost_spectral_knight',
    'famine_horse_rider',
    'war_horse_rider',
    'immortal_war',
    'conquest_horse_rider',
  ];
  for (const k of coreKeys) {
    getHdMobOrBossCanvas(k);
  }
}
