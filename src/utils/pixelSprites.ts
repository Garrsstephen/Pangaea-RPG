// Procedural retro pixel-art matrices (16x16 items/relics, 24x24 heroes & mobs) for Pangaea Aeterna
import { EXPANDED_MOBS, ExpandedMobSpriteKey } from '../data/expandedBestiary';
import { PLAYER_SPRITES_24 } from './sprites/playerSprites';
import { MOB_SPRITES_PART1 } from './sprites/mobSpritesPart1';
import { MOB_SPRITES_PART2 } from './sprites/mobSpritesPart2';
import { REGIONAL_BOSS_SPRITES } from './sprites/bossSprites';
import { applySpecialtyWeaponOverlay, groundSprite24 } from './sprites/weaponOverlays';
import {
  HUMANOID_NECK_ROW,
  NON_HUMANOIDS,
  refineHumanoidHeadBodySeparation,
} from './sprites/humanoidRefiner';
import { upgradeSpriteTo16Bit } from './sprites/sprite16BitEngine';
import { getHdHeroSpriteCanvas } from './sprites/hdHeroSprites';
import { getHdItemSpriteCanvas, isHdItemSpriteKey } from './sprites/hdItemSprites';
import type {
  MidwinterSnowmanSpriteKey,
  MidwinterWeaponSpriteKey,
} from './sprites/midwinterSnowmanSprites';
import {
  TIER6_TO_10_SPRITES_24,
  Tier6To10SpriteKey,
} from './sprites/tier6To10Sprites';
import {
  drawCharacterBackVfxAura,
  drawCharacterFrontVfxAura,
} from './sprites/vfxAuraRenderer';
import type { VfxQuality } from './performanceSettings';
import {
  type AscensionSpriteKey,
  getAscensionSpriteKey,
  parseAscensionFromSpriteKey,
} from '../data/ascensionData';
import {
  CUSTOM_SVG_SPRITES,
  CustomSvgSpriteKey,
  SPECIALISATION_SVG_SPRITE_KEYS,
} from './sprites/customSvgSprites';
import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../types/game';

export type { AscensionSpriteKey };

export type BaseSpriteKey =
  | Tier6To10SpriteKey
  | CustomSvgSpriteKey
  | 'warrior'
  | 'mage'
  | 'rogue'
  | 'warden'
  | 'warrior_t1_conscript'
  | 'warrior_t2_hoplite'
  | 'warrior_t3_vanguard'
  | 'warrior_t4_centurion'
  | 'warrior_t5_mandate'
  | 'mage_t1_scribe'
  | 'mage_t2_starreader'
  | 'mage_t3_hierophant'
  | 'mage_t4_invoker'
  | 'mage_t5_archon'
  | 'rogue_t1_pathfinder'
  | 'rogue_t2_jaguar'
  | 'rogue_t3_hashashin'
  | 'rogue_t4_runner'
  | 'rogue_t5_nightblade'
  | 'warden_t1_grovekeeper'
  | 'warden_t2_beastcaller'
  | 'warden_t3_spiritbinder'
  | 'warden_t4_packlord'
  | 'warden_t5_worldtree'
  | 'blood_mage_t1_acolyte'
  | 'blood_mage_t2_initiate'
  | 'blood_mage_t3_crimson_adept'
  | 'blood_mage_t4_sanguine_scholar'
  | 'blood_mage_t5_hematic_binder'
  | 'blood_mage_t6_vesper_mage'
  | 'blood_mage_mist_form'
  | 'blood_mage_deep_mist'
  | 'exorcist'
  | 'exorcist_t1_hedge_initiate'
  | 'exorcist_t2_salt_circle_acolyte'
  | 'exorcist_t3_reliquary_binder'
  | 'exorcist_t4_hexbreaker'
  | 'exorcist_t5_sigil_warden'
  | 'exorcist_t6_inquisitor_of_ash'
  | 'exorcist_t7_hellfire_exorcist'
  | 'exorcist_t8_covenant_arbiter'
  | 'exorcist_t9_arch_banisher'
  | 'exorcist_t10_sovereign_of_the_veil'
  | 'skald'
  | 'skald_t1_rhymer'
  | 'skald_t2_chanter'
  | 'skald_t3_skald'
  | 'skald_t4_drum_bearer'
  | 'skald_t5_runesinger'
  | 'skald_t6_battle_skald'
  | 'skald_t7_saga_weaver'
  | 'skald_t8_storm_chanter'
  | 'skald_t9_high_skald'
  | 'skald_t10_master_skald'
  | 'gilgamesh'
  | 'jaguar_avatar'
  | 'vajra_ascendant'
  | 'jade_general'
  | 'bronze_colossus'
  | 'duat_herald'
  | 'clay_golem'
  | 'jaguar_stalker'
  | 'astral_naga'
  | 'terracotta_sentinel'
  | 'minotaur_raider'
  | 'celtic_woad_raider'
  | 'standing_stone_warden'
  | 'thule_frost_stalker'
  | 'glacier_wight'
  | 'cahokia_falcon_warrior'
  | 'moche_condor_lancer'
  | 'andean_inti_golem'
  | 'wandjina_spirit'
  | 'billabong_bunyip'
  | 'druidic_wicker_stalker'
  | 'norse_draugr_mariner'
  | 'aztec_eagle_champion'
  | 'nazca_geoglyph_wisp'
  | 'anubis_duat_jackal'
  | 'vedic_yaksha_monk'
  | 'uluru_dreamtime_dingo'
  | 'talos_boss'
  | 'apep_boss'
  | 'yurlunggur_boss'
  | 'chimera_boss'
  | 'cernunnos_boss'
  | 'balor_boss'
  | 'torngarsuk_boss'
  | 'fenrir_boss'
  | 'jormungandr_boss'
  | 'hercynian_boar_boss'
  | 'piasa_thunderbird_boss'
  | 'camazotz_boss'
  | 'inti_sentinel_boss'
  | 'amaru_sovereign_boss'
  | 'tiamat_abzu_boss'
  | 'apedemak_boss'
  | 'nyaminyami_boss'
  | 'vrtra_boss'
  | 'jiuding_general_boss'
  | 'shuten_doji_boss'
  | 'yamata_orochi_boss'
  | 'baiame_avatar_boss'
  | 'unsinkable_juggler_boss'
  | 'caer_bannog_rabbit'
  | 'hippocampus_boss'
  | 'summon_world_tree_stag'
  | 'summon_spirit_bear'
  | 'warden_spirit_bear'
  | 'gaul_iron_chieftain'
  | 'roman_legion_automaton'
  | 'alpine_glacial_griffin'
  | 'viking_ulfhednar'
  | 'nordic_runestone_troll'
  | 'valkyrie_shieldmaiden'
  | 'mali_savanna_lancer'
  | 'nubian_kushite_archer'
  | 'zimbabwe_stone_guardian'
  | 'jomon_clay_dogu'
  | 'yamato_tengu_duelist'
  | 'kitsune_shrine_spirit'
  | 'tablet_uruk_flood_ward'
  | 'macuahuitl_fifth_sun'
  | 'chakra_kurukshetra'
  | 'bronze_ding_nine_cauldrons'
  | 'aegis_of_knossos'
  | 'taweret_hippo_goddess'
  | 'death_fourth_horseman'
  | 'famine_horse_rider'
  | 'war_horse_rider'
  | 'conquest_horse_rider'
  | 'hades_raid_boss'
  | 'raid_beelzebub'
  // Expanded Regional Lore, Myth & Historical Warrior Sprites
  | 'iceni_chariot_spearmaiden'
  | 'pictish_boar_skirmisher'
  | 'kelpie_loch_kelpfiend'
  | 'skraeling_narwhal_hunter'
  | 'inuit_qivittoq_wanderer'
  | 'tupilaq_bone_chimera'
  | 'jomsviking_shieldbreaker'
  | 'varangian_silver_guard'
  | 'nidhogg_root_wyrmling'
  | 'iberic_falcata_rebel'
  | 'thracian_falx_duelist'
  | 'leshy_hercynian_stalker'
  | 'iroquois_warclub_scout'
  | 'purepecha_copper_axeman'
  | 'wendigo_frost_hunger'
  | 'inca_sinchi_maceman'
  | 'mapuche_toqui_lancer'
  | 'amaru_cloud_serpent'
  | 'spartan_bronze_hoplite'
  | 'assyrian_siege_immortal'
  | 'gorgon_aegean_petrifier'
  | 'kandake_royal_spear'
  | 'songhai_sofa_shieldman'
  | 'impundulu_storm_bird'
  | 'kshatriya_urumi_duelist'
  | 'scythian_gilded_cataphract'
  | 'garuda_solar_raptor'
  | 'emishi_warabite_rider'
  | 'sohei_naginata_monk'
  | 'oni_iron_kanabo'
  | 'kalkadoon_boomerang_tracker'
  | 'mimi_rock_art_shadow'
  | 'yowie_red_ridge_titan'
  // Blood Mage T7-T10, Van Helsing NPC, and Eastern Europe Sprites
  | 'blood_mage'
  | 'blood_mage_t7_sanguimancer'
  | 'blood_mage_t8_hemomancer'
  | 'blood_mage_t9_revenant_lord'
  | 'blood_mage_t10_nosferatu_archon'
  | 'npc_van_helsing'
  | 'npc_card_duelist'
  | 'duelist_avalon_herald'
  | 'duelist_imperial_tactician'
  | 'duelist_obsidian_oracle'
  | 'duelist_duat_croupier'
  | 'duelist_celestial_master'
  | 'duelist_dreamtime_sovereign'
  | 'duelist_aurora_seer'
  | 'duelist_skald_champion'
  | 'duelist_legion_tactician'
  | 'duelist_mound_watcher'
  | 'duelist_serapeum_scholar'
  | 'duelist_kurama_onmyo'
  | 'dracul_sovereign_boss'
  | 'chernobog_boss'
  | 'carpathian_vampire_stalker'
  | 'wallachian_strigoi_knight'
  | 'koschei_deathless_lich'
  | 'baba_yaga_crone'
  | 'boyar_iron_halberdier'
  | 'varangian_rus_guard'
  | 'cossack_sabre_duelist'
  | 'nosferatu_crypt_fiend'
  | 'vodyanoi_swamp_demon'
  | 'alkonost_bird_maiden'
  | 'frost_rusalka_maiden'
  | 'crimson_flail_bat'
  // Shadowmancer T1-T5 & 9 Spectral Ghost Summons
  | 'shadowmancer'
  | 'shadowmancer_t1_acolyte'
  | 'shadowmancer_t2_spectral_adept'
  | 'shadowmancer_t3_wraithblade'
  | 'shadowmancer_t4_umbral_conjurer'
  | 'shadowmancer_t5_duskweaver'
  | 'ghost_lantern_wisp'
  | 'ghost_spectral_knight'
  | 'ghost_banshee_cantor'
  | 'ghost_umbral_phantom'
  | 'ghost_void_oracle'
  | 'ghost_astral_sovereign'
  | 'ghost_shadow_hound'
  | 'ghost_eclipse_seraph'
  | 'ghost_phantom_wyrm'
  // Monk T1-T5
  | 'monk'
  | 'monk_t1_initiate'
  | 'monk_t2_iron_palm'
  | 'monk_t3_jade_acolyte'
  | 'monk_t4_tempest_disciple'
  | 'monk_t5_storm_arhat'
  // Sword-Dancer T1-T5
  | 'sword_dancer'
  | 'sword_dancer_t1_initiate'
  | 'sword_dancer_t2_sand_blade'
  | 'sword_dancer_t3_cantor'
  | 'sword_dancer_t4_blade_dancer'
  | 'sword_dancer_t5_star_fencer'
  // Unlockable Ancient Greece Hero Skins
  | 'greece_spartan_hoplite'
  | 'greece_athenian_strategos'
  | 'greece_delphic_oracle'
  | 'greece_nemean_champion'
  | 'peddler_highland_ranger'
  | 'peddler_alpine_templar'
  | 'peddler_venetian_masquerade'
  | 'peddler_valkyrie_skald'
  | 'peddler_wallachian_voivode'
  | 'hades_pale_reaper'
  | 'rift_stygian_harbinger'
  | 'store_gilded_sovereign'
  | 'store_astral_starknight'
  | 'store_crimson_eclipse_warlord'
  | 'store_celestial_archsage'
  | 'store_obsidian_voidstrider'
  | 'store_sunforged_valkyrie'
  // Hades Final Story Boss & Post-Hades Stygian Soul-Rift Bosses/Adds (Player Sprite Theme)
  | 'hades_underworld_boss'
  | 'charon_ferryman_boss'
  | 'cerberus_hound_boss'
  | 'fury_megaera_boss'
  | 'echo_of_hades_boss'
  | 'stygian_rift_add'
  // Southern Europe (Roman) & Ancient Greece T1-T10 Bosses
  | 'mars_champion_boss'
  | 'vulcan_titan_boss'
  | 'greek_boss_t1_antinous'
  | 'greek_boss_t2_marsyas'
  | 'greek_boss_t3_palladium'
  | 'greek_boss_t4_python'
  | 'greek_boss_t5_leonidas'
  | 'greek_boss_t6_nemean_lion'
  | 'greek_boss_t7_asterion'
  | 'greek_boss_t8_circe'
  | 'greek_boss_t9_krios'
  | 'greek_boss_t10_typhon'
  | 'chiron_centaur_sage'
  | 'event_abyssal_morrigan'
  | 'wendigo_boss'
  | 'black_shuck_boss'
  | 'qivittoq_wraith_boss'
  | 'nattmara_boss'
  | 'leshy_nightmare_boss'
  | 'striga_noctis_boss'
  | 'soucouyant_boss'
  | 'popobawa_boss'
  | 'vetala_boss'
  | 'nurarihyon_boss'
  | 'min_min_wraith_boss'
  | 'nyx_erebus_boss'
  | 'item_greece_kopis'
  | 'item_greece_keraunos_staff'
  | 'item_rome_eagle_scutum'
  | 'item_greece_laurel_circlet'
  // Unique Equipment Item Sprites (59 distinct silhouettes)
  | 'item_basic_copper_khopesh'
  | 'item_basic_cedar_wand'
  | 'item_basic_flint_dirk'
  | 'item_basic_reed_buckler'
  | 'item_basic_clay_tablet_focus'
  | 'item_basic_linen_cuirass'
  | 'item_basic_clay_seal'
  | 'item_basic_river_pebble'
  | 'item_std_bronze_cleaver'
  | 'item_std_lapis_rod'
  | 'item_std_obsidian_macana'
  | 'item_std_hoplon_rim'
  | 'item_std_monsoon_tome'
  | 'item_std_parrying_katar'
  | 'item_std_phalanx_breastplate'
  | 'item_std_scribe_vestments'
  | 'item_std_jaguar_brigandine'
  | 'item_std_carnelian_beads'
  | 'item_std_lapis_scarab'
  | 'item_adv_vajra_spear'
  | 'item_adv_agni_censer_staff'
  | 'item_adv_serpent_kukri'
  | 'item_adv_bullhorn_shield'
  | 'item_adv_astrologer_orb'
  | 'item_adv_obsidian_buckler'
  | 'item_adv_zhou_scale_mail'
  | 'item_adv_astral_silk_robe'
  | 'item_adv_corsair_leather'
  | 'item_adv_stepwell_astrolabe'
  | 'item_adv_soma_chalice'
  | 'item_leg_marduk_cleaver'
  | 'item_leg_babylon_grimoire_staff'
  | 'item_leg_xibalba_twin_fangs'
  | 'item_leg_phalanx_mirror'
  | 'item_leg_veda_yantra_wheel'
  | 'item_leg_smoke_gauntlet'
  | 'item_leg_terracotta_lamellar'
  | 'item_leg_duat_star_mantle'
  | 'item_leg_night_jaguar_cloak'
  | 'item_leg_jade_seal_haojing'
  | 'item_leg_feathered_encyclopaedia'
  | 'item_orn_crimson_labrys'
  | 'item_orn_brahmanda_scepter'
  | 'item_orn_tezcat_mirror_blade'
  | 'item_orn_caldera_tower'
  | 'item_orn_oracle_pythia_censer'
  | 'item_orn_scorpion_stiletto'
  | 'item_orn_warlord_mantle'
  | 'item_orn_demiurge_raiment'
  | 'item_orn_crimson_shinobi_garb'
  | 'item_orn_obsidian_heart_vessel'
  | 'item_orn_crimson_bell_cauldrons'
  | 'item_apep_fangs_unlit_duat'
  | 'item_apep_mirror_ra_barge'
  | 'item_apep_duat_star_shroud'
  | 'item_apep_crown_horizon_eater'
  | 'item_talos_ichor_kris'
  | 'item_talos_ankle_seal'
  | 'item_talos_brass_carapace'
  | 'item_basic_helmet'
  | 'item_std_helmet'
  | 'item_adv_helmet'
  | 'item_leg_helmet'
  | 'item_orn_helmet'
  | 'item_basic_legs'
  | 'item_std_legs'
  | 'item_adv_legs'
  | 'item_leg_legs'
  | 'item_orn_legs'
  | 'item_basic_feet'
  | 'item_std_feet'
  | 'item_adv_feet'
  | 'item_leg_feet'
  | 'item_orn_feet'
  // Bows, Quivers & Crossbows
  | 'item_basic_hunter_bow'
  | 'item_std_recurve_bow'
  | 'item_adv_composite_bow'
  | 'item_leg_shadow_warbow'
  | 'item_orn_astral_runebow'
  | 'item_basic_leather_quiver'
  | 'item_std_barbed_quiver'
  | 'item_adv_venom_quiver'
  | 'item_leg_gilded_quiver'
  | 'item_orn_astral_quiver'
  | 'item_basic_light_crossbow'
  | 'item_std_iron_crossbow'
  | 'item_adv_siege_arbalest'
  | 'item_leg_repeating_crossbow'
  | 'item_orn_astral_crossbow'
  | 'item_basic_iron_scythe'
  | 'item_std_crimson_scythe'
  | 'item_adv_sanguine_scythe'
  | 'item_leg_stygian_scythe'
  | 'item_orn_harbinger_scythe'
  | 'item_std_lapis_wand'
  | 'item_adv_astral_wand'
  | 'item_leg_amethyst_wand'
  | 'item_orn_solar_wand'
  | 'item_mythic_omnimancer_wand'
  | 'item_skald_warhorn'
  | 'item_gjallars_broken_reed'
  // British/Sussex Raid Bosses & Minions (24x24)
  | 'raid_knucker_lyminster'
  | 'raid_wilmington_longman'
  | 'raid_st_leonards_wyrm'
  | 'raid_wealden_furnace_wraith'
  | 'raid_chanctonbury_hart'
  | 'raid_pendragon_twin_wyrms'
  | 'raid_minion_knucker_eft'
  | 'raid_minion_chalk_ward'
  | 'raid_minion_horsham_adder'
  | 'raid_minion_slag_hound'
  | 'raid_minion_ring_witch'
  | 'raid_minion_albion_drake'
  // Raid Summoning Relics (16x16)
  | 'item_raid_relic_t5'
  | 'item_raid_relic_t6'
  | 'item_raid_relic_t7'
  | 'item_raid_relic_t8'
  | 'item_raid_relic_t9'
  | 'item_raid_relic_t10'
  // Exclusive BiS Raid Equipment (16x16)
  | 'item_raid_iron_grate_bulwark'
  | 'item_raid_royal_oak_club'
  | 'item_raid_leek_lance'
  | 'item_raid_chancton_crown'
  | 'item_raid_wealden_plate'
  | 'item_raid_pendragon_focus'
  | 'item_raid_wyrmscale_greaves'
  | 'item_raid_chalk_treads'
  // Exploration, Cleansing & Automated Rune Consumables + Firepike (16x16)
  | 'item_weapon_firepike'
  | 'item_torch'
  | 'item_view_potion'
  | 'item_cleansing_potion'
  | 'item_boss_rune'
  | 'item_raid_rune'
  | 'item_treasure_chest'
  | 'item_health_potion'
  | 'item_mana_potion'
  | 'item_energy_potion'
  | 'item_crown_t6_starforged_circlet'
  | 'item_crown_t7_wyrmcrest_horns'
  | 'item_crown_t8_forge_laurel'
  | 'item_crown_t9_chancton_antlers'
  | 'item_crown_t10_pendragon_crown'
  | 'item_crown_t10_gaia_halo'
  | 'item_crown_duelist_card_crest'
  | 'item_crown_duelist_crimson_beret'
  | 'item_crown_duelist_jade_plume'
  | 'item_crown_duelist_scarab_circlet'
  | 'item_crown_duelist_tengu_crest'
  | 'item_crown_duelist_astral_tiara';

export type HdSummonBeastSpriteKey =
  | 'cairn_hound_beast'
  | 'shuck_phantom_hound'
  | 'frost_wolf_beast'
  | 'war_boar_beast'
  | 'wild_briar_boar'
  | 'will_o_wisp_spirit'
  | 'root_drake_beast'
  | 'raid_t5_minotaur_knossos'
  | 'raid_t5_bunyip_billabong'
  | 'raid_t9_valkyrie_freyja'
  | 'raid_t10_odin_allfather'
  | 'raid_t10_huitzilopochtli'
  | 'erlking_boss'
  | 'prague_golem_boss'
  | 'lusca_caribbean_boss'
  | 'guabancex_boss'
  | 'supay_andean_boss';

export type SpriteKey =
  | BaseSpriteKey
  | ExpandedMobSpriteKey
  | HdSummonBeastSpriteKey
  | MidwinterSnowmanSpriteKey
  | MidwinterWeaponSpriteKey;

interface SpriteDef {
  palette: Record<string, string>;
  rows: string[];
}

type Base24SpriteKey = Exclude<
  BaseSpriteKey,
  | 'tablet_uruk_flood_ward'
  | 'macuahuitl_fifth_sun'
  | 'chakra_kurukshetra'
  | 'bronze_ding_nine_cauldrons'
  | 'aegis_of_knossos'
  | `item_${string}`
>;

const NPC_QUEST_GIVER_SPRITES_24: Record<
  | 'taweret_hippo_goddess'
  | 'death_fourth_horseman'
  | 'famine_horse_rider'
  | 'war_horse_rider'
  | 'conquest_horse_rider'
  | 'hades_raid_boss',
  SpriteDef
> = {
  // Taweret, Hippo Goddess of Rebirth: Rounded hippo snout & ears facing right, golden horned solar crown, lapis-gold dress, left solar sistrum & Ankh staff
  taweret_hippo_goddess: {
    palette: {
      O: '#14151B',
      H: '#D48C94',
      P: '#EAACB2',
      S: '#A35E67',
      W: '#F8FAFC',
      G: '#EAB308',
      Y: '#FEF08A',
      C: '#14B8A6',
      B: '#0F766E',
      T: '#784522',
    },
    rows: [
      '.......OO.OOOO.OO.......',
      '.......OGOGYYGOGO....OO.',
      '......OOGOGYYGOGOO..OYYO',
      '.....OHOOGGGGGGOO...OYOY',
      '.....OHPHHHHHHHPO...OYYO',
      '......OHHHHHHOHHHO..OGGO',
      '......OHHHHHHPHHHHO..OTO',
      '......OHHHHHHOSSSSO..OTO',
      '.......OSSSSSWWSSO...OTO',
      '........OSSSSSSSO....OTO',
      '......OOGGCCCCCCGO...OTO',
      '....OOGGYYGGGGGGGOO..OTO',
      '...OYYOOGGCCCCCCGOO..OTO',
      '..OYYGOOOBBBBBBBBOOOOHHO',
      '...OYYOOOBBCCCCBBOOOOHHO',
      '....OO..OBBBBBBBBGO..OTO',
      '........OBGGGGGGGBO..OTO',
      '........OBBGGGGGBBO..OTO',
      '........OSSO..OSSO...OTO',
      '.......OGGGO..OGGGO..OTO',
      '.......OOOOO..OOOOO..OOO',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Death, 4th Horseman of the Apocalypse: Deep hooded midnight cloak facing right, pale skull profile, left soul hourglass & right crescent scythe
  death_fourth_horseman: {
    palette: {
      O: '#14151B',
      D: '#1E2433',
      K: '#334155',
      L: '#475569',
      P: '#E2E8F0',
      W: '#F8FAFC',
      S: '#94A3B8',
      G: '#D4A24C',
      A: '#FBBF24',
      T: '#5C3A21',
    },
    rows: [
      '.......OOOOOO....OOOOOO.',
      '......ODKKKKDO..OWWWWWSO',
      '.....ODDDDDDDDOOWWSSOOOO',
      '....ODDKODPPPPOOWO...OTO',
      '....ODKDDOPOPPPPO....OTO',
      '...ODKDDDOPPPPPPO....OTO',
      '...ODDDDDODPOPSO.....OTO',
      '....ODDDDDOSSSO......OTO',
      '.....ODDDSSSSO.......OTO',
      '...OOOGGGGGGGGO......OTO',
      '..OGGOODDDDDDDDO.....OTO',
      '.OGAAODKODDDDDKDO....OTO',
      '.OOAAODDODKKKKDDDOOOOPPO',
      '.OGGGODDODDDDDDDDOOOOPPO',
      '..OO.ODDKODDDDDDDO...OTO',
      '.....ODKDDDDDDDDDO...OTO',
      '.....ODD.ODDDDDDDDO..OTO',
      '.........ODDK.KDDO...OTO',
      '........OSSSS.SSSSO..OTO',
      '........OOOOO.OOOOO..OGO',
      '.....................OOO',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Famine, Horseman of the Withered Scales: Hooded rider mounted on a dark-armored pale steed with golden scales & blight scythe
  famine_horse_rider: {
    palette: {
      O: '#090D16',
      D: '#1A1F2C',
      K: '#31394D',
      B: '#D8CFC0',
      W: '#F1ECE1',
      S: '#8C857B',
      G: '#D4A24C',
      Y: '#FDE68A',
      E: '#34D399',
      T: '#5C3A21',
    },
    rows: [
      '........OOOOO....OOOOO..',
      '.......ODKKKDO..OWWSSSO.',
      '......ODDDDDDO.OWO..OTO.',
      '......ODKOPPDO......OTO.',
      '......ODDOEEOO..OO..OTO.',
      '.....OODDDDDDOOGYYGOOTO.',
      '....ODDDDDDDDOO.OG..OTO.',
      '....ODKDDDDDKDO.OG..OTO.',
      '....ODDDDDDDDDOOOGOOOTO.',
      '...OOOBBBBBBBBOOOOO.OTO.',
      '..OBWWBBBBBBBBWBO...OTO.',
      '.OBWWOBBBBBBBBWWBO..OTO.',
      '.OBBBOODDDDDDDBBBO..OTO.',
      '..OO.OBBBBBBBBBBO...OTO.',
      '.....OBBSSSSSSBBBO..OTO.',
      '.....OBBO....OBBBO..OTO.',
      '.....OBO..OO..OBO...OTO.',
      '....OBO..OBBO..OBO..OTO.',
      '....OSO..OSSO..OSO..OGO.',
      '....OOO..OOOO..OOO..OOO.',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // War, 1st Horseman of the Apocalypse: Horned crimson-armored colossus with skull pauldrons & blazing flame greatsword
  war_horse_rider: {
    palette: {
      O: '#090D16',
      R: '#991B1B',
      C: '#DC2626',
      K: '#3B0F14',
      B: '#E5DCCB',
      F: '#F97316',
      Y: '#FDE047',
      S: '#64748B',
      D: '#1E293B',
    },
    rows: [
      '.......OO....OO.........',
      '......OFOO..OOFO........',
      '......O.OORROO.O........',
      '.......OORCCROO.........',
      '.....FFOOROKROOFF.......',
      '....OFBOORCCROOBFO......',
      '...OOBBOORCCROOBBOO.....',
      '...ORRCROCRRCROCRRO.....',
      '..OORCCROOOBOOORCCRO....',
      '..OORKROODBBDOOORKROO...',
      '..OYFOOORCCCCROOORCCO...',
      '.OYFSO.ORCKKCRO..ORCRO..',
      '.OFSDO.ORRKKRRO..ORKRRO.',
      'OFSDO..OBBOOBBO...OKRRO.',
      'OFDO...ORROORRO...OKKRO.',
      'ODO....ORCOORCO....OKRO.',
      'OO.....ORKOORKO.....OO..',
      '.......ORROORRO.........',
      '......OORROORROO........',
      '......OOOO..OOOO........',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Conquest, Horseman of the Gilded Crown: Crowned jade-and-gold mounted rider wielding white crown banner lance & glowing bow
  conquest_horse_rider: {
    palette: {
      O: '#090D16',
      W: '#F1F5F9',
      S: '#CBD5E1',
      G: '#D4A24C',
      Y: '#FDE68A',
      T: '#0F766E',
      E: '#2DD4BF',
      C: '#67E8F9',
      B: '#E7E0D0',
      D: '#475569',
    },
    rows: [
      '.OO...OOOOOOO...........',
      '..OO.OWWWWWWWO..........',
      '...OOWWTTWTTWWO.........',
      '....OOWWTTTWWO.O.O.O....',
      '.....OOWWWWWOO.OGGGO....',
      '......OOWOO....OGOGO....',
      '.......OOWO...OOGTGOO...',
      '..OO....OOWO..OGTTTGGO..',
      '.OBBO...OOGOOOGTGGGGTOO.',
      'OBBGBO..OOGTGGTTTTTGGOO.',
      'OBDGBBO.OGTTTTTTTGGTTCO.',
      '.OOBBGGOOGTTTTTTGGCCEYO.',
      '..OOBBBBGGTTTTTGGO..OYO.',
      '..OBWWBBBTTTTTTGO...OO..',
      '.OBWOBBBOOTTTTTOO.......',
      '.OBO..OBO.OOBBBO........',
      '..O...OBO..OBBO.........',
      '......ODO..OBO..........',
      '......OOO..ODO..........',
      '...........OOO..........',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Hades, Lord of the Underworld: fallback 24x24 silhouette & palette metadata paired with 64-bit HD raid sheet slot
  hades_raid_boss: {
    palette: {
      O: '#0B0D14',
      D: '#1E2433',
      K: '#334155',
      L: '#64748B',
      P: '#CBD5E1',
      W: '#F8FAFC',
      S: '#94A3B8',
      G: '#D4A24C',
      A: '#F59E0B',
      T: '#475569',
    },
    rows: [
      '......OO.OOOO.OO........',
      '......OGOOOOOOGO.....OO.',
      '.....ODGGGGGGGGDO...OWSO',
      '.....ODDDDDDDDDDO...OWSO',
      '.....ODDKODPPPPO....OWSO',
      '....ODKDDOPOPPPPO....OTO',
      '....ODDDDDODPOPSO....OTO',
      '.....ODDDDDOSSSO.....OTO',
      '...OOOGGGGGGGGO......OTO',
      '..OGGOODDDDDDDDO.....OTO',
      '..OKKODKODDDDDKDO....OTO',
      '..OKKODDODKKKKDDDOOOOPPO',
      '...OOODDODDDDDDDDOOOOPPO',
      '.....ODDKODDDDDDDO...OTO',
      '.....ODKDDDDDDDDDO...OTO',
      '.....ODD.ODDDDDDDDO..OTO',
      '.........ODDK.KDDO...OTO',
      '........OSSSS.SSSSO..OTO',
      '........OOOOO.OOOOO..OGO',
      '.....................OOO',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
};

const RAW_BASE_MOBS_24: Record<string, SpriteDef> = {
  ...MOB_SPRITES_PART1,
  ...MOB_SPRITES_PART2,
  ...REGIONAL_BOSS_SPRITES,
};

const EASTERN_EUROPE_AND_REVENANT_FALLBACKS_24: Record<
  | 'blood_mage'
  | 'blood_mage_t1_acolyte'
  | 'blood_mage_t2_initiate'
  | 'blood_mage_t3_crimson_adept'
  | 'blood_mage_t4_sanguine_scholar'
  | 'blood_mage_t5_hematic_binder'
  | 'blood_mage_t6_vesper_mage'
  | 'blood_mage_mist_form'
  | 'blood_mage_deep_mist'
  | 'blood_mage_t7_sanguimancer'
  | 'blood_mage_t8_hemomancer'
  | 'blood_mage_t9_revenant_lord'
  | 'blood_mage_t10_nosferatu_archon'
  | 'skald'
  | 'skald_t1_rhymer'
  | 'skald_t2_chanter'
  | 'skald_t3_skald'
  | 'skald_t4_drum_bearer'
  | 'skald_t5_runesinger'
  | 'skald_t6_battle_skald'
  | 'skald_t7_saga_weaver'
  | 'skald_t8_storm_chanter'
  | 'skald_t9_high_skald'
  | 'skald_t10_master_skald'
  | 'npc_van_helsing'
  | 'npc_card_duelist'
  | 'duelist_avalon_herald'
  | 'duelist_imperial_tactician'
  | 'duelist_obsidian_oracle'
  | 'duelist_duat_croupier'
  | 'duelist_celestial_master'
  | 'duelist_dreamtime_sovereign'
  | 'duelist_aurora_seer'
  | 'duelist_skald_champion'
  | 'duelist_legion_tactician'
  | 'duelist_mound_watcher'
  | 'duelist_serapeum_scholar'
  | 'duelist_kurama_onmyo'
  | 'dracul_sovereign_boss'
  | 'chernobog_boss'
  | 'carpathian_vampire_stalker'
  | 'wallachian_strigoi_knight'
  | 'koschei_deathless_lich'
  | 'baba_yaga_crone'
  | 'boyar_iron_halberdier'
  | 'varangian_rus_guard'
  | 'cossack_sabre_duelist'
  | 'nosferatu_crypt_fiend'
  | 'vodyanoi_swamp_demon'
  | 'alkonost_bird_maiden'
  | 'frost_rusalka_maiden'
  | 'shadowmancer'
  | 'shadowmancer_t1_acolyte'
  | 'shadowmancer_t2_spectral_adept'
  | 'shadowmancer_t3_wraithblade'
  | 'shadowmancer_t4_umbral_conjurer'
  | 'shadowmancer_t5_duskweaver'
  | 'ghost_lantern_wisp'
  | 'ghost_spectral_knight'
  | 'ghost_banshee_cantor'
  | 'ghost_umbral_phantom'
  | 'ghost_void_oracle'
  | 'ghost_astral_sovereign'
  | 'ghost_shadow_hound'
  | 'ghost_eclipse_seraph'
  | 'ghost_phantom_wyrm'
  | 'monk'
  | 'monk_t1_initiate'
  | 'monk_t2_iron_palm'
  | 'monk_t3_jade_acolyte'
  | 'monk_t4_tempest_disciple'
  | 'monk_t5_storm_arhat'
  | 'sword_dancer'
  | 'sword_dancer_t1_initiate'
  | 'sword_dancer_t2_sand_blade'
  | 'sword_dancer_t3_cantor'
  | 'sword_dancer_t4_blade_dancer'
  | 'sword_dancer_t5_star_fencer'
  | 'greece_spartan_hoplite'
  | 'greece_athenian_strategos'
  | 'greece_delphic_oracle'
  | 'greece_nemean_champion'
  | 'hades_pale_reaper'
  | 'rift_stygian_harbinger'
  | 'store_gilded_sovereign'
  | 'store_astral_starknight'
  | 'store_crimson_eclipse_warlord'
  | 'store_celestial_archsage'
  | 'store_obsidian_voidstrider'
  | 'store_sunforged_valkyrie'
  | 'hades_underworld_boss'
  | 'charon_ferryman_boss'
  | 'cerberus_hound_boss'
  | 'fury_megaera_boss'
  | 'echo_of_hades_boss'
  | 'stygian_rift_add'
  | 'mars_champion_boss'
  | 'vulcan_titan_boss'
  | 'greek_boss_t1_antinous'
  | 'greek_boss_t2_marsyas'
  | 'greek_boss_t3_palladium'
  | 'greek_boss_t4_python'
  | 'greek_boss_t5_leonidas'
  | 'greek_boss_t6_nemean_lion'
  | 'greek_boss_t7_asterion'
  | 'greek_boss_t8_circe'
  | 'greek_boss_t9_krios'
  | 'greek_boss_t10_typhon'
  | 'chiron_centaur_sage'
  | 'event_abyssal_morrigan'
  | 'wendigo_boss'
  | 'black_shuck_boss'
  | 'qivittoq_wraith_boss'
  | 'nattmara_boss'
  | 'leshy_nightmare_boss'
  | 'striga_noctis_boss'
  | 'soucouyant_boss'
  | 'popobawa_boss'
  | 'vetala_boss'
  | 'nurarihyon_boss'
  | 'min_min_wraith_boss'
  | 'nyx_erebus_boss',
  SpriteDef
> = {
  blood_mage: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t1_acolyte: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t2_initiate: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t3_crimson_adept: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t4_sanguine_scholar: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t5_hematic_binder: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t6_vesper_mage: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_mist_form: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_deep_mist: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t7_sanguimancer: TIER6_TO_10_SPRITES_24.blood_mage_t7_sanguimancer,
  blood_mage_t8_hemomancer: TIER6_TO_10_SPRITES_24.blood_mage_t8_hemomancer,
  blood_mage_t9_revenant_lord: TIER6_TO_10_SPRITES_24.blood_mage_t9_revenant_lord,
  blood_mage_t10_nosferatu_archon: TIER6_TO_10_SPRITES_24.blood_mage_t10_nosferatu_archon,
  skald: TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
  skald_t1_rhymer: TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
  skald_t2_chanter: TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
  skald_t3_skald: TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
  skald_t4_drum_bearer: TIER6_TO_10_SPRITES_24.warrior_t7_berserker,
  skald_t5_runesinger: TIER6_TO_10_SPRITES_24.warrior_t7_berserker,
  skald_t6_battle_skald: TIER6_TO_10_SPRITES_24.warrior_t7_berserker,
  skald_t7_saga_weaver: TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
  skald_t8_storm_chanter: TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
  skald_t9_high_skald: TIER6_TO_10_SPRITES_24.warrior_t9_conqueror,
  skald_t10_master_skald: TIER6_TO_10_SPRITES_24.warrior_t10_deicide,
  npc_van_helsing: TIER6_TO_10_SPRITES_24.rogue_t7_corsair,
  npc_card_duelist: {
    ...TIER6_TO_10_SPRITES_24.mage_t6_chronomancer,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t6_chronomancer.palette,
      B: '#065F46',
      D: '#064E3B',
      C: '#10B981',
      L: '#6EE7B7',
      G: '#FBBF24',
      Y: '#FEF08A',
    },
  },
  duelist_avalon_herald: {
    ...TIER6_TO_10_SPRITES_24.warden_t6_hydra_tamer,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warden_t6_hydra_tamer.palette,
      E: '#065F46',
      T: '#10B981',
      C: '#6EE7B7',
      G: '#FBBF24',
      Y: '#FEF08A',
    },
  },
  duelist_imperial_tactician: {
    ...TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warrior_t8_paladin.palette,
      W: '#F8FAFC',
      L: '#CBD5E1',
      B: '#991B1B',
      C: '#DC2626',
      R: '#EF4444',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  duelist_obsidian_oracle: {
    ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver.palette,
      P: '#0F766E',
      V: '#14B8A6',
      L: '#5EEAD4',
      C: '#2DD4BF',
      D: '#134E4A',
      G: '#D4A24C',
    },
  },
  duelist_duat_croupier: {
    ...TIER6_TO_10_SPRITES_24.mage_t6_chronomancer,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t6_chronomancer.palette,
      B: '#1D4ED8',
      D: '#1E3A8A',
      C: '#60A5FA',
      L: '#93C5FD',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  duelist_celestial_master: {
    ...TIER6_TO_10_SPRITES_24.rogue_t6_shinobi,
    palette: {
      ...TIER6_TO_10_SPRITES_24.rogue_t6_shinobi.palette,
      D: '#831843',
      K: '#9D174D',
      R: '#DB2777',
      P: '#F472B6',
      G: '#FDE047',
    },
  },
  duelist_dreamtime_sovereign: {
    ...TIER6_TO_10_SPRITES_24.warden_t9_primordial_druid,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warden_t9_primordial_druid.palette,
      E: '#9A3412',
      T: '#EA580C',
      C: '#FDBA74',
      B: '#0284C7',
      L: '#38BDF8',
      G: '#F59E0B',
      P: '#FEF08A',
    },
  },
  duelist_aurora_seer: {
    ...TIER6_TO_10_SPRITES_24.mage_t9_celestial,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t9_celestial.palette,
      B: '#0284C7',
      C: '#38BDF8',
      L: '#E0F2FE',
      V: '#6EE7B7',
      G: '#94A3B8',
      Y: '#BAE6FD',
    },
  },
  duelist_skald_champion: {
    ...TIER6_TO_10_SPRITES_24.warden_t7_dragon_bonded,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warden_t7_dragon_bonded.palette,
      R: '#1E3A8A',
      F: '#38BDF8',
      E: '#0F766E',
      T: '#5EEAD4',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  duelist_legion_tactician: {
    ...TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warrior_t6_spartan.palette,
      R: '#B91C1C',
      P: '#F87171',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  duelist_mound_watcher: {
    ...TIER6_TO_10_SPRITES_24.mage_t10_pangaean,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t10_pangaean.palette,
      E: '#059669',
      T: '#2DD4BF',
      B: '#0EA5E9',
      G: '#D4A24C',
      Y: '#FEF08A',
    },
  },
  duelist_serapeum_scholar: {
    ...TIER6_TO_10_SPRITES_24.mage_t9_celestial,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t9_celestial.palette,
      B: '#1D4ED8',
      C: '#60A5FA',
      G: '#F59E0B',
      Y: '#FEF08A',
      V: '#38BDF8',
    },
  },
  duelist_kurama_onmyo: {
    ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver.palette,
      P: '#991B1B',
      V: '#EF4444',
      L: '#FCA5A5',
      C: '#F59E0B',
      D: '#1E293B',
      G: '#FEF08A',
    },
  },
  dracul_sovereign_boss: TIER6_TO_10_SPRITES_24.blood_mage_t10_nosferatu_archon,
  chernobog_boss: TIER6_TO_10_SPRITES_24.blood_mage_t9_revenant_lord,
  carpathian_vampire_stalker: TIER6_TO_10_SPRITES_24.rogue_t9_reaper,
  wallachian_strigoi_knight: TIER6_TO_10_SPRITES_24.blood_mage_t8_hemomancer,
  koschei_deathless_lich: TIER6_TO_10_SPRITES_24.mage_t8_calamity,
  baba_yaga_crone: TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
  boyar_iron_halberdier: TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
  varangian_rus_guard: TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
  cossack_sabre_duelist: TIER6_TO_10_SPRITES_24.rogue_t7_corsair,
  nosferatu_crypt_fiend: MOB_SPRITES_PART2.shadow_death_bat ?? TIER6_TO_10_SPRITES_24.rogue_t9_reaper,
  vodyanoi_swamp_demon: RAW_BASE_MOBS_24.billabong_bunyip ?? TIER6_TO_10_SPRITES_24.warden_t6_hydra_tamer,
  alkonost_bird_maiden: RAW_BASE_MOBS_24.valkyrie_shieldmaiden ?? TIER6_TO_10_SPRITES_24.mage_t9_celestial,
  frost_rusalka_maiden: RAW_BASE_MOBS_24.valkyrie_shieldmaiden ?? TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
  shadowmancer: TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
  shadowmancer_t1_acolyte: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
    palette: {
      O: '#09070D', A: '#151224', B: '#29214A', C: '#737880', H: '#AEB5C0', S: '#9CA3AF', G: '#94A3B8', K: '#CBD5E1',
    },
  },
  shadowmancer_t2_spectral_adept: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
    palette: {
      O: '#09070D', A: '#18142C', B: '#312659', C: '#737880', H: '#B8BFC9', S: '#9CA3AF', G: '#AEB6C4', K: '#E2E8F0',
    },
  },
  shadowmancer_t3_wraithblade: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
    palette: {
      O: '#08070C', A: '#141126', B: '#2E2354', C: '#737880', H: '#CBD5E1', S: '#94A3B8', G: '#B4BCC8', K: '#E5E7EB',
    },
  },
  shadowmancer_t4_umbral_conjurer: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t7_voidcaller,
    palette: {
      O: '#09070D', A: '#17122B', B: '#362763', C: '#737880', H: '#CBD5E1', S: '#9CA3AF', G: '#B8C0CC', K: '#E5E7EB',
    },
  },
  shadowmancer_t5_duskweaver: TIER6_TO_10_SPRITES_24.shadowmancer_t7_voidcaller,
  // Hades Underworld & Stygian Soul-Rift Entities (24x24 Player Sprite Theme)
  hades_pale_reaper: {
    ...TIER6_TO_10_SPRITES_24.blood_mage_t10_nosferatu_archon,
    palette: {
      O: '#060508', A: '#111116', B: '#4C0519', C: '#B91C1C', H: '#FBBF24', S: '#E2E8F0', G: '#FDE68A', K: '#FFFFFF',
    },
  },
  rift_stygian_harbinger: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord,
    palette: {
      O: '#06040A', A: '#181424', B: '#581C87', C: '#A855F7', H: '#F0ABFC', S: '#CBD5E1', G: '#E879F9', K: '#FFFFFF',
    },
  },
  store_gilded_sovereign: {
    ...TIER6_TO_10_SPRITES_24.warrior_t10_deicide,
    palette: {
      O: '#090D16', A: '#18181B', B: '#991B1B', C: '#D4A24C', H: '#FDE68A', S: '#E2E8F0', G: '#F59E0B', K: '#FFFFFF',
    },
  },
  store_astral_starknight: {
    ...TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
    palette: {
      O: '#090D16', A: '#172554', B: '#1E3A8A', C: '#38BDF8', H: '#BAE6FD', S: '#E2E8F0', G: '#67E8F9', K: '#FFFFFF',
    },
  },
  store_crimson_eclipse_warlord: {
    ...TIER6_TO_10_SPRITES_24.warrior_t7_berserker,
    palette: {
      O: '#090D16', A: '#18181B', B: '#7F1D1D', C: '#DC2626', H: '#FCA5A5', S: '#CBD5E1', G: '#EF4444', K: '#FFFFFF',
    },
  },
  store_celestial_archsage: {
    ...TIER6_TO_10_SPRITES_24.mage_t9_celestial,
    palette: {
      O: '#090D16', A: '#1E3A8A', B: '#2563EB', C: '#38BDF8', H: '#FEF3C7', S: '#F8FAFC', G: '#FBBF24', K: '#FFFFFF',
    },
  },
  store_obsidian_voidstrider: {
    ...TIER6_TO_10_SPRITES_24.rogue_t10_eclipse,
    palette: {
      O: '#090D16', A: '#1E1B4B', B: '#4C1D95', C: '#A855F7', H: '#E9D5FF', S: '#CBD5E1', G: '#C084FC', K: '#FFFFFF',
    },
  },
  store_sunforged_valkyrie: {
    ...TIER6_TO_10_SPRITES_24.warrior_t9_conqueror,
    palette: {
      O: '#090D16', A: '#78350F', B: '#D97706', C: '#FBBF24', H: '#FEF3C7', S: '#FFFBEB', G: '#F59E0B', K: '#FFFFFF',
    },
  },
  hades_underworld_boss: {
    ...TIER6_TO_10_SPRITES_24.blood_mage_t10_nosferatu_archon,
    palette: {
      O: '#07050A', A: '#18181B', B: '#4C0519', C: '#B91C1C', H: '#FBBF24', S: '#94A3B8', G: '#2DD4BF', K: '#FDE68A',
    },
  },
  charon_ferryman_boss: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t8_nether_sovereign,
    palette: {
      O: '#080A0D', A: '#1E242D', B: '#334155', C: '#64748B', H: '#2DD4BF', S: '#CBD5E1', G: '#5EEAD4', K: '#F0FDFA',
    },
  },
  cerberus_hound_boss: {
    ...(MOB_SPRITES_PART2.shuck_phantom_hound ?? TIER6_TO_10_SPRITES_24.warrior_t9_conqueror),
    palette: {
      ...(MOB_SPRITES_PART2.shuck_phantom_hound ?? TIER6_TO_10_SPRITES_24.warrior_t9_conqueror).palette,
      A: '#18181B', B: '#7F1D1D', C: '#DC2626', H: '#FB923C', G: '#FACC15',
    },
  },
  fury_megaera_boss: {
    ...(RAW_BASE_MOBS_24.valkyrie_shieldmaiden ?? TIER6_TO_10_SPRITES_24.sword_dancer_t9_star_forged),
    palette: {
      ...(RAW_BASE_MOBS_24.valkyrie_shieldmaiden ?? TIER6_TO_10_SPRITES_24.sword_dancer_t9_star_forged).palette,
      A: '#18181B', B: '#881337', C: '#E11D48', H: '#FDA4AF', G: '#FDE047',
    },
  },
  echo_of_hades_boss: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord,
    palette: {
      O: '#07050C', A: '#18181B', B: '#581C87', C: '#A855F7', H: '#FDE047', S: '#CBD5E1', G: '#E879F9', K: '#FFFFFF',
    },
  },
  stygian_rift_add: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
    palette: {
      O: '#09060E', A: '#1E1B2E', B: '#581C87', C: '#9333EA', H: '#E879F9', S: '#CBD5E1', G: '#C084FC', K: '#F5D0FE',
    },
  },
  ghost_lantern_wisp: MOB_SPRITES_PART2.will_o_wisp_spirit ?? TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
  ghost_spectral_knight: TIER6_TO_10_SPRITES_24.warrior_t7_berserker,
  ghost_banshee_cantor: TIER6_TO_10_SPRITES_24.mage_t9_celestial,
  ghost_umbral_phantom: TIER6_TO_10_SPRITES_24.rogue_t9_reaper,
  ghost_void_oracle: TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
  ghost_astral_sovereign: TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord,
  ghost_shadow_hound: MOB_SPRITES_PART2.shuck_phantom_hound ?? TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver,
  ghost_eclipse_seraph: RAW_BASE_MOBS_24.valkyrie_shieldmaiden ?? TIER6_TO_10_SPRITES_24.rogue_t10_eclipse,
  ghost_phantom_wyrm: RAW_BASE_MOBS_24.amaru_cloud_serpent ?? TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord,
  monk: {
    palette: {
      O: '#14151B',
      A: '#D97706',
      D: '#334155',
      G: '#F59E0B',
      B: '#784522',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#FDE68A',
      T: '#854D0E',
    },
    rows: [
      '........OOOOOO......OO..',
      '.......OSSSSSSO....OSSO.',
      '......OSSHHSSSSO....OTO.',
      '......OSSSSSSSSO....OTO.',
      '......OSSSOOSSSO....OTO.',
      '......OSSSOOSSSO....OTO.',
      '.......ONSSHSSO.....OTO.',
      '.....OOBBGGGGGBOO...OTO.',
      '....OAAOBGGGGGBAAO..OTO.',
      '...OAAAOAAGBGAAOOAO.OTO.',
      '..OWWAOOAAAAAAAOOWWOOTO.',
      '..OWWO.OGGGGGGGGSSO.OTO.',
      '...OO..OAAAGGGAAOOBOOTO.',
      '......OAAAGGGAAOO.OOOTO.',
      '......OAAAGGAAAOO...OTO.',
      '.....OAAAOGGAAAO....OTO.',
      '.....OAAAO.OGAAO....OTO.',
      '.....OGGGO.OAAAO....OTO.',
      '......OOO.ODDOODDO..SSO.',
      '.........OOGGOOGGO..OOO.',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  monk_t1_initiate: {
    palette: {
      O: '#14151B',
      A: '#D97706',
      D: '#334155',
      G: '#F59E0B',
      B: '#784522',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#FDE68A',
      T: '#854D0E',
    },
    rows: [
      '........OOOOOO......OO..',
      '.......OSSSSSSO....OSSO.',
      '......OSSHHSSSSO....OTO.',
      '......OSSSSSSSSO....OTO.',
      '......OSSSOOSSSO....OTO.',
      '......OSSSOOSSSO....OTO.',
      '.......ONSSHSSO.....OTO.',
      '.....OOBBGGGGGBOO...OTO.',
      '....OAAOBGGGGGBAAO..OTO.',
      '...OAAAOAAGBGAAOOAO.OTO.',
      '..OWWAOOAAAAAAAOOWWOOTO.',
      '..OWWO.OGGGGGGGGSSO.OTO.',
      '...OO..OAAAGGGAAOOBOOTO.',
      '......OAAAGGGAAOO.OOOTO.',
      '......OAAAGGAAAOO...OTO.',
      '.....OAAAOGGAAAO....OTO.',
      '.....OAAAO.OGAAO....OTO.',
      '.....OGGGO.OAAAO....OTO.',
      '......OOO.ODDOODDO..SSO.',
      '.........OOGGOOGGO..OOO.',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  monk_t2_iron_palm: {
    palette: {
      O: '#14151B',
      A: '#334155',
      D: '#1E293B',
      G: '#F59E0B',
      B: '#B45309',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#CBD5E1',
    },
    rows: [
      '........OOOOOO..........',
      '.......OSSSSSSO.........',
      '......OSSHHSSSSO........',
      '......OSSSSSSSSO........',
      '......OSSSOOSSSO........',
      '......OSSSOOSSSO........',
      '.......ONSSHSSO.........',
      '.....OOBBGGGGGBOO.......',
      '....OAAOBBGGGBBAAO......',
      '...OAAAOAAGBGAAOOAO.....',
      '..OWWAOOAAAAAAAOOWWO....',
      '..OWWO.OGGGGGGGGOSSO....',
      '...OO..OAAAGGGAAOOBO....',
      '......OAAAGGGAAOO.......',
      '......OAAAGGAAAOO.......',
      '.....OAAAOGGAAAO........',
      '.....OAAAO.OGAAO........',
      '.....OBBBO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  monk_t3_jade_acolyte: {
    palette: {
      O: '#14151B',
      A: '#059669',
      D: '#064E3B',
      G: '#FDE047',
      T: '#10B981',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#6EE7B7',
    },
    rows: [
      '........OOOOOO......OO..',
      '.......OSSSSSSO....OWWO.',
      '......OSSHHSSSSO...OWTO.',
      '......OSSSSSSSSO....OGO.',
      '......OSSSOOSSSO....OTO.',
      '......OSSSOOSSSO....OTO.',
      '.......ONSSHSSO.....OTO.',
      '.....OOGGGGGGGGOO...OTO.',
      '....OAAOGHHHHHGOAO..OTO.',
      '...OAAAOAAGHGAAOOAO.OTO.',
      '..OSSAOOAAAAAAAOOWWOOTO.',
      '..OSSO.OGGGGGGGGSSO.OTO.',
      '...OO..OAAAGGGAAOOBOOTO.',
      '......OAAADGGDAAOO.OOTO.',
      '......OAAADGGDAAO...OTO.',
      '.....OAAAOGGAAAO....OTO.',
      '.....OAAAO.OGAAO....OTO.',
      '.....OGGGO.OAAAO....OGO.',
      '......OOO.ODDOODDO..WWO.',
      '.........OOGGOOGGO..OOO.',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  monk_t4_tempest_disciple: {
    palette: {
      O: '#14151B',
      A: '#0284C7',
      D: '#1E293B',
      G: '#38BDF8',
      L: '#BAE6FD',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#FFFFFF',
    },
    rows: [
      '...OOOO.OOOOOO..........',
      '..OLLLLOSSSSSSO.........',
      '.OLLO..OSSCCSSSO........',
      '..OO...OSSSSSSSSO.......',
      '......OSSSOOSSSO........',
      '......OSSSOOSSSO........',
      '.......ONSSHSSO.........',
      '....OOOGGGGGGGGOO.......',
      '...OGGGOLLLLLLGAAO......',
      '..OLLOAOAAGLGAAOOAO.....',
      '..OWWLOOAAAAAAAOOWWO....',
      '..OWWO.OGGGGGGGGOSSO....',
      '...OO..OAAAGGGAAOOBO....',
      '......OAAADGGDAAOO......',
      '......OAAADGGDAAO.......',
      '.....OAAAOGGAAAO........',
      '.....OAAAO.OGAAO........',
      '.....OLLLO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  monk_t5_storm_arhat: {
    palette: {
      O: '#14151B',
      A: '#B91C1C',
      D: '#450A0A',
      G: '#F59E0B',
      Y: '#FEF08A',
      B: '#5C3A21',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#FFFFFF',
    },
    rows: [
      '........OOOOOO......OO..',
      '.......OSSSSSSO....OYYO.',
      '......OSSYYSSSSO...OGYO.',
      '......OSSSSSSSSO....OGO.',
      '......OSSSOOSSSO....OBO.',
      '......OSSSOOSSSO....OBO.',
      '.......ONSSHSSO.....OBO.',
      '.....OOBBGGGGGBOO...OBO.',
      '....OAAOBGGGGGBAAO..OBO.',
      '...OAAAOAAGYGAAOOAO.OBO.',
      '..OSSAOOAAAAAAAOOWWOOBO.',
      '..OSSO.OGGGGGGGGSSO.OBO.',
      '...OO..OAAAGGGAAOOBOOBO.',
      '......OAAADGGDAAOO.OOBO.',
      '......OAAADGGDAAO...OBO.',
      '.....OAAAOGGAAAO....OBO.',
      '.....OAAAO.OGAAO....OBO.',
      '.....OGGGO.OAAAO....OBO.',
      '......OOO.ODDOODDO..SSO.',
      '.........OOGGOOGGO..OOO.',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer: {
    palette: {
      O: '#14151B',
      A: '#0284C7',
      D: '#1E293B',
      G: '#F59E0B',
      B: '#784522',
      C: '#38BDF8',
      W: '#E0F2FE',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '........OOOOOO..........',
      '.......OGGGGGGO.........',
      '......OAAWWWWAAO........',
      '......OSSSSSSSSO........',
      '......OSSSOOSSSO........',
      '.......ONSSHSSO.........',
      '......OOCCCCCCOO....OO..',
      '....OOAAGGGGGGAAO..OCCO.',
      '...OAAOGGGGGGGGAAO.OCCO.',
      '..OWWAOAAAGCGAAOOAOCCO..',
      '..OWWOOAAAAAAAAOOWWCO...',
      '...OO..OGGGGGGGGOSSO....',
      '......OAAAGGGGAAOOBO....',
      '......OAAAGGGGAAOO......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OGGGO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer_t1_initiate: {
    palette: {
      O: '#14151B',
      A: '#0369A1',
      D: '#334155',
      G: '#D97706',
      B: '#784522',
      C: '#38BDF8',
      W: '#E0F2FE',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '........OOOOOO..........',
      '.......OGGGGGGO.........',
      '......OAAWWWWAAO........',
      '......OSSSSSSSSO........',
      '......OSSSOOSSSO........',
      '.......ONSSHSSO.........',
      '......OOCCCCCCOO....OO..',
      '....OOAAGGGGGGAAO..OCCO.',
      '...OAAOGGGGGGGGAAO.OCCO.',
      '..OWWAOAAAGCGAAOOAOCCO..',
      '..OWWOOAAAAAAAAOOWWCO...',
      '...OO..OGGGGGGGGOSSO....',
      '......OAAAGGGGAAOOBO....',
      '......OAAAGGGGAAOO......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OGGGO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer_t2_sand_blade: {
    palette: {
      O: '#14151B',
      A: '#B45309',
      D: '#1E293B',
      G: '#FBBF24',
      B: '#92400E',
      C: '#38BDF8',
      W: '#FEF08A',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '........OOOOOO..........',
      '.......OWWWWWWO.........',
      '......OAAAGGGGAAO.......',
      '......OSSSSSSSSO........',
      '......OSSSOOSSSO........',
      '.......ONSSHSSO.....OO..',
      '......OOCCCCCCOO...OWWO.',
      '....OOAAGGGGGGAAO..OCCO.',
      '...OAAOGGGGGGGGAAO.OCCO.',
      '..OWWAOAAAGCGAAOOAOCCO..',
      '..OWWOOAAAAAAAAOOWWCO...',
      '...OO..OGGGGGGGGOSSO....',
      '......OAAAGGGGAAOOBO....',
      '......OAAAGGGGAAOO......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OWWWO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer_t3_cantor: {
    palette: {
      O: '#14151B',
      A: '#991B1B',
      D: '#1E293B',
      G: '#F59E0B',
      B: '#78350F',
      C: '#67E8F9',
      W: '#FEF08A',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '.......OOOOOOOO.........',
      '......OGGGGGGGGO........',
      '......OAAWWWWAAO........',
      '......OSSSSSSSSO........',
      '......OSSSOOSSSO....OO..',
      '.......ONSSHSSO....OWWO.',
      '.....OOOGGGGGGOOO..OCCO.',
      '....OAAOGHHHHHGAAO.OCCO.',
      '...OAAAOAAGCGAAOOAOCCO..',
      '..OSSAOOAAAAAAAOOWWCO...',
      '..OSSO.OGGGGGGGGOSSO....',
      '...OO..OAAAGGGGAAOBO....',
      '......OAAADGGDAAOO......',
      '......OAAADGGDAAO.......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OGGGO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOGGOOGGO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer_t4_blade_dancer: {
    palette: {
      O: '#14151B',
      A: '#0284C7',
      D: '#0F172A',
      G: '#F59E0B',
      B: '#784522',
      C: '#38BDF8',
      W: '#FFFFFF',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '..OO....OOOOOO......OO..',
      '.OCCO..OGGGGGGO....OWWO.',
      '.OWCO.OAAWWWWAAO...OCCO.',
      '..OO..OSSSSSSSSO...OCCO.',
      '......OSSSOOSSSO....OO..',
      '.......ONSSHSSO.....OO..',
      '.....OOOGCCCCCOOO..OWWO.',
      '....OAAOGWWWWWGAAO.OCCO.',
      '...OAAAOAAGCGAAOOAOCCO..',
      '..OWWAOOAAAAAAAOOWWCO...',
      '..OWWO.OGGGGGGGGOSSO....',
      '...OO..OAAAGGGGAAOBO....',
      '......OAAADCCDDAAO......',
      '......OAAADCCDDAAO......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OCCCO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOCCOOCCO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  sword_dancer_t5_star_fencer: {
    palette: {
      O: '#14151B',
      A: '#4338CA',
      D: '#1E1B4B',
      G: '#FDE047',
      B: '#784522',
      C: '#67E8F9',
      W: '#FFFFFF',
      S: '#B68059',
      H: '#D7A57E',
      N: '#7C4D2E',
    },
    rows: [
      '..OO...OOOOOOOO.....OO..',
      '.OWCO.OGGGGGGGGO...OWWO.',
      '.OCCO.OAAWWWWAAO...OCCO.',
      '..OO..OSSSSSSSSO...OCCO.',
      '......OSSSOOSSSO....OO..',
      '.......ONSSHSSO.....OO..',
      '.....OOOGCCCCCOOO..OWWO.',
      '....OAAOGWWWWWGAAO.OCCO.',
      '...OAAAOAAGCGAAOOAOCCO..',
      '..OWWAOOAAAAAAAOOWWCO...',
      '..OWWO.OGGGGGGGGOSSO....',
      '...OO..OAAAGGGGAAOBO....',
      '......OAAADCCDDAAO......',
      '......OAAADCCDDAAO......',
      '.....OAAAAOGGAAAO.......',
      '.....OAAAO.OGAAO........',
      '.....OAAAO.OAAAO........',
      '.....OGGGO.OAAAO........',
      '......OOO.ODDOODDO......',
      '.........OOCCOOCCO......',
      '.........OOOOOOOOO......',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Unlockable Skin 1: Spartan Agema (Crimson horsehair crest, bronze Corinthian helm, scarlet cape, dory spear & Lambda aspis)
  greece_spartan_hoplite: {
    palette: {
      O: '#14151B',
      R: '#B91C1C',
      P: '#F87171',
      G: '#D97706',
      Y: '#FDE047',
      B: '#78350F',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      M: '#CBD5E1',
      W: '#F8FAFC',
    },
    rows: [
      '.....OOOOOOOOO......OO..',
      '....ORRRRRRRRRO....OWMO.',
      '....OPYYYYYYYPO.....OMO.',
      '.....OGGGGGGGGO.....OBO.',
      '.....OGGYYYYGGO.....OBO.',
      '.....OGSSSOSSSO.....OBO.',
      '.....OGSSSOSSO......OBO.',
      '......ONSSHSSO......OBO.',
      '..OO.OORRRRRRROO....OBO.',
      '.ORROOGGYYYYYGGOO...OBO.',
      '.ORROOGGGGGGGGGOO...OBO.',
      '.ORROORROGYYYYGOO...OBO.',
      '.ORROORROGYRRRYGO...OBO.',
      '..ORRORROGYRYRYGO...OBO.',
      '..ORRORROGYYRYYGO...OBO.',
      '..ORRRRRROGYRYGOO...OBO.',
      '..ORRRRROOGYYYGO....OBO.',
      '...ORRRROOBBBOOBO...OBO.',
      '...OGGGGOOGGGOOGGO..OBO.',
      '....OOOO.OOOOOOOOO..OOO.',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Unlockable Skin 2: Athenian Strategos (Aegean azure-crest bronze helm, white-blue chiton, olive laurel, owl aegis & spear)
  greece_athenian_strategos: {
    palette: {
      O: '#14151B',
      B: '#1D4ED8',
      C: '#38BDF8',
      L: '#BAE6FD',
      G: '#D4A24C',
      Y: '#FEF08A',
      W: '#F8FAFC',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      T: '#784522',
    },
    rows: [
      '.....OOOOOOOOO......OO..',
      '....OBBBBBBBBBO....OWLO.',
      '....OCCCCCCCCCO.....OLO.',
      '.....OGGGGGGGGO.....OTO.',
      '.....OGGLLLLGGO.....OTO.',
      '.....OGSSSOSSSO.....OTO.',
      '.....OGSSSOSSO......OTO.',
      '......ONSSHSSO......OTO.',
      '..OO.OOBBBBBBBBO....OTO.',
      '.OBBOOGWWWWWWGGOO...OTO.',
      '.OBBOOGWWWWWWGGOO...OTO.',
      '.OBBOOBBOGYYYYGOO...OTO.',
      '.OBBOOBBOGYBBBYGO...OTO.',
      '..OBBOBBOGYBYBYGO...OTO.',
      '..OBBOBBOGYCCYYGO...OTO.',
      '..OBBBBBOGYBBBYGO...OTO.',
      '..OBBBBBOOGYYYGO....OTO.',
      '...OBBBBOOGGGOOGGO..OTO.',
      '...OGGGGOOBBBOOBBO..OTO.',
      '....OOOO.OOOOOOOOO..OOO.',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Unlockable Skin 3: Delphic Pythia (Golden laurel diadem, ivory-teal mystic veil, laurel tripod staff & glowing prophecy orb)
  greece_delphic_oracle: {
    palette: {
      O: '#14151B',
      W: '#F8FAFC',
      L: '#E2E8F0',
      T: '#0F766E',
      C: '#2DD4BF',
      G: '#EAB308',
      Y: '#FEF08A',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      B: '#784522',
    },
    rows: [
      '......OOOOOOOO......OO..',
      '.....OGYYYYYYGO....OCCO.',
      '....OWWGGGGGGWWO...OCYO.',
      '....OWWSSSSSSWWO....OGO.',
      '....OWWSSSOSSSWO....OBO.',
      '....OWWSSSOSSWO.....OBO.',
      '.....OWONSSHSSO.....OBO.',
      '....OOWOGGGGGGOO....OBO.',
      '...OWWOOCCCCCCWWO...OBO.',
      '..OWLLOOGGGGGGWWO...OBO.',
      '..OWWWOOCCCCCCWWO...OBO.',
      '..OWWWOOTTTTTTWWO...OBO.',
      '...OWWOOTGGGGTWWO...OBO.',
      '...OWWOOTGCCGTWO....OBO.',
      '...OWWOOTTTTTTWO....OBO.',
      '...OWWOOGGGGGGWOO...OBO.',
      '....OWOOTTTTTTWO....OBO.',
      '....OWOOGGGOOGGO....OBO.',
      '.....OOOOBBOOOBO....OGO.',
      '........OOOOOOOOO...OOO.',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Unlockable Skin 4: Nemean Champion (Golden lion-pelt hood with mane, heroic bronze-gold tunic, olive wreath & twin gauntlets/club)
  greece_nemean_champion: {
    palette: {
      O: '#14151B',
      G: '#D97706',
      Y: '#FBBF24',
      L: '#FEF08A',
      M: '#92400E',
      R: '#B91C1C',
      S: '#E4C099',
      H: '#F6E2CC',
      N: '#A97E58',
      W: '#5C3A21',
    },
    rows: [
      '....OOOOOOOOOOO.........',
      '...OGGYYYYYYYGGO....OOO.',
      '..OGGLLLLLLLLLGGO..OWWWO',
      '..OGMSSSSSSSSSMGO..OWYWO',
      '..OGMSSSOOSSSOMGO..OWWWO',
      '..OGMSSSSOSSSSMGO...OWO.',
      '...OGONSSHSSOOGO....OWO.',
      '..OOROGGGGGGGOROO...OWO.',
      '.ORRROGGGGGGGORRRO..OWO.',
      '.ORRRGYGGGGGGYGRROO.OWO.',
      '.ORRROGGGGGGGGORROO.OWO.',
      '..ORROGMMMMMMGORO...OWO.',
      '..ORROOGGGGGGOORO...OWO.',
      '...ORROGYLLYGORO....OWO.',
      '...ORROGYGGYGORO....OWO.',
      '....OORGGGGGGRO.....OWO.',
      '....OOOGGGGGGOO.....OWO.',
      '.....OOGGGOOGGO.....OWO.',
      '.....OMMMOOMMMO.....OOO.',
      '.....OOOOOOOOOO.........',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  // Roman & Ancient Greece Bosses (grounded 24x24 palette-crafted silhouettes)
  mars_champion_boss: {
    ...PLAYER_SPRITES_24.warrior_t4_centurion,
    palette: {
      ...PLAYER_SPRITES_24.warrior_t4_centurion.palette,
      R: '#DC2626',
      G: '#F59E0B',
      Y: '#FEF08A',
      M: '#E2E8F0',
    },
  },
  vulcan_titan_boss: {
    ...RAW_BASE_MOBS_24.talos_boss,
    palette: {
      ...RAW_BASE_MOBS_24.talos_boss.palette,
      G: '#F97316',
      Y: '#FEF08A',
      B: '#7F1D1D',
      S: '#F59E0B',
      C: '#EF4444',
    },
  },
  greek_boss_t1_antinous: {
    ...TIER6_TO_10_SPRITES_24.rogue_t7_corsair,
    palette: {
      ...TIER6_TO_10_SPRITES_24.rogue_t7_corsair.palette,
      B: '#B45309',
      C: '#F59E0B',
      R: '#991B1B',
    },
  },
  greek_boss_t2_marsyas: {
    ...REGIONAL_BOSS_SPRITES.cernunnos_boss,
    palette: {
      ...REGIONAL_BOSS_SPRITES.cernunnos_boss.palette,
      G: '#D97706',
      H: '#FEF08A',
      L: '#F59E0B',
      D: '#78350F',
    },
  },
  greek_boss_t3_palladium: {
    ...TIER6_TO_10_SPRITES_24.warrior_t8_paladin,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warrior_t8_paladin.palette,
      B: '#1D4ED8',
      C: '#38BDF8',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  greek_boss_t4_python: {
    ...RAW_BASE_MOBS_24.apep_boss,
    palette: {
      ...RAW_BASE_MOBS_24.apep_boss.palette,
      G: '#10B981',
      Y: '#FEF08A',
      R: '#2DD4BF',
      D: '#064E3B',
    },
  },
  greek_boss_t5_leonidas: {
    ...TIER6_TO_10_SPRITES_24.warrior_t6_spartan,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warrior_t6_spartan.palette,
      R: '#DC2626',
      P: '#F87171',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  greek_boss_t6_nemean_lion: {
    ...REGIONAL_BOSS_SPRITES.apedemak_boss,
    palette: {
      ...REGIONAL_BOSS_SPRITES.apedemak_boss.palette,
      G: '#F59E0B',
      Y: '#FEF08A',
      R: '#B45309',
      D: '#78350F',
    },
  },
  greek_boss_t7_asterion: {
    ...RAW_BASE_MOBS_24.minotaur_raider,
    palette: {
      ...RAW_BASE_MOBS_24.minotaur_raider.palette,
      R: '#DC2626',
      G: '#F59E0B',
      Y: '#FEF08A',
    },
  },
  greek_boss_t8_circe: {
    ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver,
    palette: {
      ...TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver.palette,
      P: '#7E22CE',
      V: '#C084FC',
      L: '#F5D0FE',
      G: '#F59E0B',
    },
  },
  greek_boss_t9_krios: {
    ...NPC_QUEST_GIVER_SPRITES_24.hades_raid_boss,
    palette: {
      ...NPC_QUEST_GIVER_SPRITES_24.hades_raid_boss.palette,
      D: '#0F172A',
      G: '#38BDF8',
      A: '#2DD4BF',
    },
  },
  greek_boss_t10_typhon: {
    ...REGIONAL_BOSS_SPRITES.yamata_orochi_boss,
    palette: {
      ...REGIONAL_BOSS_SPRITES.yamata_orochi_boss.palette,
      R: '#EF4444',
      G: '#F97316',
      Y: '#FEF08A',
      D: '#450A0A',
    },
  },
  chiron_centaur_sage: {
    ...TIER6_TO_10_SPRITES_24.warden_t9_primordial_druid,
    palette: {
      ...TIER6_TO_10_SPRITES_24.warden_t9_primordial_druid.palette,
      E: '#92400E',
      G: '#D97706',
      L: '#4ADE80',
    },
  },
  event_abyssal_morrigan: {
    ...REGIONAL_BOSS_SPRITES.cernunnos_boss,
    palette: {
      ...REGIONAL_BOSS_SPRITES.cernunnos_boss.palette,
      G: '#BE123C',
      H: '#FB7185',
      D: '#1E1B4B',
    },
  },
  wendigo_boss: {
    ...RAW_BASE_MOBS_24.wendigo_frost_hunger,
    palette: {
      ...RAW_BASE_MOBS_24.wendigo_frost_hunger.palette,
      W: '#E0F2FE',
      C: '#38BDF8',
      R: '#EF4444',
      D: '#090D16',
    },
  },
  black_shuck_boss: {
    ...(MOB_SPRITES_PART2.shuck_phantom_hound ?? TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver),
    palette: {
      ...(MOB_SPRITES_PART2.shuck_phantom_hound ?? TIER6_TO_10_SPRITES_24.shadowmancer_t6_phantom_reaver).palette,
      D: '#090D16',
      R: '#EF4444',
      C: '#7DD3FC',
    },
  },
  qivittoq_wraith_boss: {
    ...RAW_BASE_MOBS_24.inuit_qivittoq_wanderer,
    palette: {
      ...RAW_BASE_MOBS_24.inuit_qivittoq_wanderer.palette,
      C: '#38BDF8',
      G: '#4ADE80',
      D: '#090D16',
    },
  },
  nattmara_boss: {
    ...RAW_BASE_MOBS_24.glacier_wight,
    palette: {
      ...RAW_BASE_MOBS_24.glacier_wight.palette,
      P: '#9333EA',
      C: '#38BDF8',
      D: '#090D16',
    },
  },
  leshy_nightmare_boss: {
    ...RAW_BASE_MOBS_24.leshy_hercynian_stalker,
    palette: {
      ...RAW_BASE_MOBS_24.leshy_hercynian_stalker.palette,
      G: '#15803D',
      P: '#9333EA',
      D: '#090D16',
    },
  },
  striga_noctis_boss: {
    ...RAW_BASE_MOBS_24.gorgon_aegean_petrifier,
    palette: {
      ...RAW_BASE_MOBS_24.gorgon_aegean_petrifier.palette,
      R: '#E11D48',
      P: '#7E22CE',
      D: '#090D16',
    },
  },
  soucouyant_boss: {
    ...(MOB_SPRITES_PART2.shadow_death_bat ?? TIER6_TO_10_SPRITES_24.rogue_t9_reaper),
    palette: {
      ...(MOB_SPRITES_PART2.shadow_death_bat ?? TIER6_TO_10_SPRITES_24.rogue_t9_reaper).palette,
      R: '#EA580C',
      G: '#FBBF24',
      D: '#090D16',
    },
  },
  popobawa_boss: {
    ...RAW_BASE_MOBS_24.impundulu_storm_bird,
    palette: {
      ...RAW_BASE_MOBS_24.impundulu_storm_bird.palette,
      P: '#9333EA',
      R: '#EF4444',
      D: '#090D16',
    },
  },
  vetala_boss: {
    ...RAW_BASE_MOBS_24.vedic_yaksha_monk,
    palette: {
      ...RAW_BASE_MOBS_24.vedic_yaksha_monk.palette,
      P: '#7E22CE',
      R: '#DC2626',
      D: '#090D16',
    },
  },
  nurarihyon_boss: {
    ...RAW_BASE_MOBS_24.yamato_tengu_duelist,
    palette: {
      ...RAW_BASE_MOBS_24.yamato_tengu_duelist.palette,
      P: '#A855F7',
      G: '#F59E0B',
      D: '#090D16',
    },
  },
  min_min_wraith_boss: {
    ...(MOB_SPRITES_PART2.will_o_wisp_spirit ?? TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver),
    palette: {
      ...(MOB_SPRITES_PART2.will_o_wisp_spirit ?? TIER6_TO_10_SPRITES_24.mage_t7_astral_weaver).palette,
      G: '#4ADE80',
      C: '#38BDF8',
      D: '#090D16',
    },
  },
  nyx_erebus_boss: {
    ...TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord,
    palette: {
      ...TIER6_TO_10_SPRITES_24.shadowmancer_t10_astral_shadowlord.palette,
      P: '#A855F7',
      C: '#38BDF8',
      D: '#090D16',
    },
  },
};

const GROUNDED_24_SPRITES = Object.fromEntries(
  Object.entries({
    ...PLAYER_SPRITES_24,
    ...TIER6_TO_10_SPRITES_24,
    ...RAW_BASE_MOBS_24,
    ...NPC_QUEST_GIVER_SPRITES_24,
    ...EASTERN_EUROPE_AND_REVENANT_FALLBACKS_24,
  }).map(([key, def]) => [
    key,
    upgradeSpriteTo16Bit(groundSprite24(refineHumanoidHeadBodySeparation(def, key)), {
      isHumanoid: !NON_HUMANOIDS.has(key),
      neckRow: HUMANOID_NECK_ROW[key],
    }),
  ])
) as Record<Base24SpriteKey, SpriteDef>;

const BASE_PIXEL_SPRITES_RAW: Record<BaseSpriteKey, SpriteDef> = {
  ...GROUNDED_24_SPRITES,
  tablet_uruk_flood_ward: {
    palette: {
      O: '#141210',
      C: '#C49A6C',
      D: '#8B6239',
      B: '#38BDF8',
      W: '#BAE6FD',
    },
    rows: [
      '...OOOOOOOOOO...',
      '..OCCCCCCCCCCO..',
      '..OCDDDDDDDDCO..',
      '..OCDBBBBBBDCO..',
      '..OCDBWWWWBDCO..',
      '..OCDBBBBBBDCO..',
      '..OCDDDDDDDDCO..',
      '..OCDDCCCCDDCO..',
      '..OCDDDDDDDDCO..',
      '..OCDDCCCCDDCO..',
      '..OCDDDDDDDDCO..',
      '..OCCCCCCCCCCO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  macuahuitl_fifth_sun: {
    palette: {
      O: '#111216',
      W: '#8C5A32',
      D: '#59361B',
      K: '#334155',
      B: '#94A3B8',
      G: '#F59E0B',
    },
    rows: [
      '.......OO.......',
      '......OWWO......',
      '....OKOWWOKO....',
      '....OBOWWOBO....',
      '....OKOWWOKO....',
      '....OBOWWOBO....',
      '....OKOWWOKO....',
      '....OBOWWOBO....',
      '......OGGO......',
      '......ODDO......',
      '......ODDO......',
      '......OGGO......',
      '.......OO.......',
      '................',
      '................',
      '................',
    ],
  },
  chakra_kurukshetra: {
    palette: {
      O: '#12131A',
      G: '#F59E0B',
      Y: '#FDE68A',
      B: '#38BDF8',
      D: '#B45309',
    },
    rows: [
      '......OOOO......',
      '....OOGYYGOO....',
      '...OGGYYYYGGO...',
      '..OGYOOOOOOYGO..',
      '.OGYOOOBBOOOYGO.',
      '.OGYOOBBBBOOYGO.',
      '.OGYOOBBBBOOYGO.',
      '.OGYOOOBBOOOYGO.',
      '..OGYOOOOOOYGO..',
      '...OGGYYYYGGO...',
      '....OOGDDGOO....',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  bronze_ding_nine_cauldrons: {
    palette: {
      O: '#111414',
      B: '#5FA896',
      D: '#356E61',
      G: '#D4A24C',
      L: '#9AE0CD',
    },
    rows: [
      '..OO........OO..',
      '.OGGO......OGGO.',
      '.OGGOOOOOOOOGGO.',
      '..OOBBBBBBBBOO..',
      '..OBLLLLLLLLBO..',
      '..OBBGGGGGGGBO..',
      '..OBBBBBBBBBBO..',
      '..ODDDDDDDDDDO..',
      '...OODDDDDDOO...',
      '...OGG.OO.GGO...',
      '...OGG.GG.GGO...',
      '...OO..OO..OO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  aegis_of_knossos: {
    palette: {
      O: '#141010',
      G: '#D4A24C',
      R: '#B91C1C',
      D: '#7F1D1D',
      Y: '#FDE68A',
    },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OGGGGGGGGGGGGO.',
      '.OGRRRRRRRRRRGO.',
      '.OGRYYRRRRYYRGO.',
      '.OGRRYYRRYYRRGO.',
      '.OGRRRRYYRRRRGO.',
      '.OGRRRDDDDDRRGO.',
      '..OGRDDDDDDRGO..',
      '..OGRRDDDDDRGO..',
      '...OGRRRRRRGO...',
      '....OGRRRRGO....',
      '.....OGGGGO.....',
      '......OOOO......',
      '................',
      '................',
      '................',
    ],
  },
  // ===========================================================================
  // UNIQUE EQUIPMENT ITEM SPRITES (16x16)
  // ===========================================================================
  item_basic_copper_khopesh: {
    palette: { O: '#14110F', C: '#C97B42', H: '#F2AE72', W: '#6E4728' },
    rows: [
      '.......OOOOO....',
      '......OCHHHCO...',
      '.....OCHHCCO....',
      '.....OCCOO......',
      '......OCCO......',
      '......OCCHO.....',
      '.......OCCO.....',
      '.......OCCO.....',
      '......OCCHO.....',
      '.....OCCOO......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWHO...........',
      '.OOO............',
      '................',
    ],
  },
  item_basic_cedar_wand: {
    palette: { O: '#090D16', W: '#8A5A36', L: '#B57B4C', C: '#D98A4E', G: '#FDE047' },
    rows: [
      '..........OOOO..',
      '.........OCGGCO.',
      '........OCGLLCO.',
      '........OCCCCO..',
      '.........OWLO...',
      '........OWLO....',
      '.......OWLO.....',
      '......OWLO......',
      '.....OWLO.......',
      '....OWLO........',
      '...OWLO.........',
      '..OWLO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_basic_flint_dirk: {
    palette: { O: '#14110F', F: '#8C929C', L: '#CBD5E1', D: '#475569', W: '#7B5233' },
    rows: [
      '..........OO....',
      '.........OLFO...',
      '........OLFFO...',
      '.......OLFFO....',
      '......OLFDO.....',
      '.....OLFDO......',
      '....OLFFO.......',
      '...OOFDO........',
      '...OWWWO........',
      '..OOWWO.........',
      '..OWLOO.........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_basic_reed_buckler: {
    palette: { O: '#14110F', R: '#C29B52', D: '#8C6B32', B: '#332C26', H: '#E3C37B' },
    rows: [
      '....OOOOOOOO....',
      '..OORHHHHHHROO..',
      '.ORHRDRDRDRDRRO.',
      '.OHRBBBBBBBBRHO.',
      'ORDBRHHHHHHRBDRO',
      'ORHRHDDDDDDRHRHO',
      'OHDRDHBHHBHDHRDO',
      'OHDRDHBBBBHDHRDO',
      'ORHRHDDDDDDRHRHO',
      'ORDBRHHHHHHRBDRO',
      '.OHRBBBBBBBBRHO.',
      '.ORDRDRDRDRDRRO.',
      '..OORDDDDDDROO..',
      '....OOOOOOOO....',
      '................',
      '................',
    ],
  },
  item_basic_clay_tablet_focus: {
    palette: { O: '#16110D', T: '#A87449', L: '#C99768', D: '#6E482A', C: '#4BA3C7' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OLLLLLLLLLLLLO.',
      '.OLTTTTTTTTTTDO.',
      '.OLTCCCCCCCCDDO.',
      '.OLTTDDDDDDTDDO.',
      '.OLTDTTTTTTTDDO.',
      '.OLTDDDTTDDTDDO.',
      '.OLTCCCCCCCCDDO.',
      '.OLTTDDDDDDTDDO.',
      '.OLTDTTTTTTTDDO.',
      '.OLTDDTTDDTTDDO.',
      '.OLDDDDDDDDDDDO.',
      '.OOOOOOOOOOOOOO.',
      '................',
      '................',
      '................',
    ],
  },
  item_basic_linen_cuirass: {
    palette: { O: '#14120E', L: '#DCD3B8', S: '#B8AC8E', B: '#7C5434', G: '#D4A24C' },
    rows: [
      '..OOOO....OOOO..',
      '.OLLLLOOOOLLLLO.',
      '.OLLSSLLLLSSOLL.',
      '.OLLLLLLLLLLLLO.',
      '..OLLSSSSSSLLO..',
      '..OLLLLLLLLLLO..',
      '..OLSSLLLLSSLO..',
      '..OBBBBBBBBBBO..',
      '..OBGGBBBBGBBO..',
      '..OLLLLLLLLLLO..',
      '..OLSSLLLLSSLO..',
      '..OSSSSSSSSSSO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  item_basic_clay_seal: {
    palette: { O: '#15100D', C: '#B5764A', D: '#7A4929', H: '#DDA57A', S: '#D4A24C' },
    rows: [
      '.....OOOOOO.....',
      '...OOHHHHCCOO...',
      '..OCCHSSSSCCDO..',
      '.OCHSSSSSSSSCD..',
      '.OCHSDDDDDDSCHO.',
      '.OCHSDHHHHDSCHO.',
      '.OCHSDHSSHDSCHO.',
      '.OCHSDHSSHDSCHO.',
      '.OCHSDHHHHDSCHO.',
      '.OCHSDDDDDDSCHO.',
      '.OCCSSSSSSSSCCO.',
      '..ODCCCCCCCCDO..',
      '...OODDDDDDOO...',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
  },
  item_basic_river_pebble: {
    palette: { O: '#11151C', S: '#6E8294', L: '#9BB1C4', D: '#445361', W: '#7DD3FC' },
    rows: [
      '................',
      '.....OOOOOO.....',
      '...OOLLLLLLOO...',
      '..OLLSSSSSSLLO..',
      '.OLSLLWWWWLLSSO.',
      '.OLSLWWLLWWLSSO.',
      '.OSSSSSSSSSSSSO.',
      '.OSSSSDDDDSSSSO.',
      '.OSSDDDDDDDDSSO.',
      '..ODDDDDDDDDDO..',
      '...OODDDDDDOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_bronze_cleaver: {
    palette: { O: '#14110E', B: '#C28B37', L: '#E6B965', D: '#7A511D', W: '#5C3C22' },
    rows: [
      '......OOOOOO....',
      '.....OLLLLBBO...',
      '....OLLBBBBBO...',
      '....OLBBBBBDO...',
      '....OLLBBDDDO...',
      '.....OOBBWWO....',
      '.......OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_std_lapis_rod: {
    palette: { O: '#10141F', B: '#2563EB', L: '#60A5FA', G: '#D4A24C', W: '#593A22' },
    rows: [
      '..........OOOO..',
      '.........OBLLBO.',
      '........OBLLLBO.',
      '........OGBBBGO.',
      '.........OGGGO..',
      '........OGWWO...',
      '.......OWWGO....',
      '......OWWLO.....',
      '.....OWWLO......',
      '....OWWLO.......',
      '...OWWLO........',
      '..OWWLO.........',
      '.OWGWO..........',
      '.OOOO...........',
      '................',
      '................',
    ],
  },
  item_std_obsidian_macana: {
    palette: { O: '#111115', W: '#7A4F2B', L: '#A36F43', K: '#2A2D3D', G: '#94A3B8' },
    rows: [
      '.........OOOO...',
      '........OGKWWOO.',
      '.......OGKWLLWO.',
      '......OGKWLLWO..',
      '.....OGKWLLWO...',
      '....OGKWLLWO....',
      '...OGKWLLWO.....',
      '..OOKWLLWO......',
      '..OWWLLKO.......',
      '..OWWWKO........',
      '.OWWLOO.........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_std_hoplon_rim: {
    palette: { O: '#14110D', B: '#B88435', H: '#E6B85C', R: '#8A2B26', D: '#5E3F16' },
    rows: [
      '....OOOOOOOO....',
      '..OOHHHHHHHHOO..',
      '.OHBBRRRRRRBBHO.',
      '.HBBRRRRRRRRBBO.',
      'OBRRHHHHHHHHBRBO',
      'OBRRHHBBBBHHBRBO',
      'OBRRHBDDDDHBRBBO',
      'OBRRHBDDDDHBRBBO',
      'OBRRHHBBBBHHBRBO',
      'OBRRHHHHHHHHBRBO',
      '.HBBRRRRRRRRBBO.',
      '.OHBBRRRRRRBBHO.',
      '..OODDDDDDDDOO..',
      '....OOOOOOOO....',
      '................',
      '................',
    ],
  },
  item_std_monsoon_tome: {
    palette: { O: '#121512', G: '#2E6F40', L: '#4ADE80', P: '#E8DEC0', A: '#D4A24C' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OGGGGGGGGGGGGO.',
      '.OGPPLLLLLLPPGO.',
      '.OGPPAAAAAAPPGO.',
      '.OGPPPPPPPPPPGO.',
      '.OGPPLLLLLLPPGO.',
      '.OGPPPPPPPPPPGO.',
      '.OGPPAAAAAAPPGO.',
      '.OGPPPPPPPPPPGO.',
      '.OGPPLLLLLLPPGO.',
      '.OGGGGGGGGGGGGO.',
      '.OAAAAAAAAAAAAO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
    ],
  },
  item_std_parrying_katar: {
    palette: { O: '#141210', M: '#CBD5E1', S: '#64748B', B: '#C28A38', H: '#FDE047' },
    rows: [
      '...........OOO..',
      '..........OMMO..',
      '.........OMMSO..',
      '........OMMSO...',
      '.......OMMSO....',
      '.....OOBBBO.....',
      '....OBBHHBBO....',
      '...OBBO..OBBO...',
      '..OBBO....OBBO..',
      '..OBBBBBBBBBO...',
      '..OOBBBBBBOOO...',
      '....OOOOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_phalanx_breastplate: {
    palette: { O: '#14110E', B: '#A8742D', H: '#E6B760', W: '#EAE2C9', R: '#992B24', G: '#D4A24C' },
    rows: [
      '..OOOO....OOOO..',
      '.OBBBBOOOOBBBBO.',
      '.OBHHBBBBBBHHBO.',
      '.OBWWWWWWWWWWBO.',
      '..OBBWWWWWWBBO..',
      '..OHBWWWWWWBHO..',
      '..OBBWWWWWWBBO..',
      '..ORRRRRRRRRRO..',
      '..OBGGBBBBGGBO..',
      '..OBBBBBBBBBBO..',
      '..OBB..OO..BBO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_scribe_vestments: {
    palette: { O: '#14110C', S: '#EA580C', Y: '#FBBF24', B: '#4BA3C7', D: '#9A3412' },
    rows: [
      '.....OOOOOO.....',
      '...OOSSSSSSOO...',
      '..OSSYYYYYYSSO..',
      '..OSSBBBBBBSSO..',
      '.OSSSSYYYYSSSSO.',
      '.OSSDDSSSSDDSSO.',
      '..OOSSSSSSSSOO..',
      '...OSSSSSSSSO...',
      '...OSSYYYYSSO...',
      '..OSSDSSSSSSSO..',
      '..OSSDDSSSDDSO..',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_jaguar_brigandine: {
    palette: { O: '#14100C', Y: '#D99B38', K: '#2A1D12', G: '#2FB573', L: '#F2C97D' },
    rows: [
      '..OOOO....OOOO..',
      '.OYYYYOOOOYYYYO.',
      '.OYKYYLLLLYYKYO.',
      '.OYYYYGGGGYYYYO.',
      '..OYYKYYYYKYYO..',
      '..OYLYYKKYYLYO..',
      '..OYYYYYYYYYYO..',
      '..OKKKKKKKKKKO..',
      '..OYKYYYYYYKYO..',
      '..OYYLYYYYLYYO..',
      '..OOOYYYYYYOOO..',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_carnelian_beads: {
    palette: { O: '#160E0C', R: '#DC2626', H: '#FB7185', G: '#D4A24C' },
    rows: [
      '....OOOOOOOO....',
      '..OORROOOORROO..',
      '.ORHO......OHRO.',
      '.ORO........ORO.',
      'ORHO........OHRO',
      'ORO..........ORO',
      '.ORO........ORO.',
      '.ORHO......OHRO.',
      '..ORRO....ORRO..',
      '...OORGHHGROO...',
      '....OOGGGGGO....',
      '.....OORROO.....',
      '......OOOO......',
      '................',
      '................',
      '................',
    ],
  },
  item_std_lapis_scarab: {
    palette: { O: '#0F131F', B: '#2563EB', L: '#60A5FA', G: '#EAB308', D: '#1E3A8A' },
    rows: [
      '.....OOOOOO.....',
      '...OOGGGGGGOO...',
      '..OGGGBBBBGGGO..',
      '.OGGBLLLLLLBGGO.',
      '.OGBBLBBBBBLBGO.',
      '.OGBBDDDDDDBBGO.',
      '.OGGBLLLLLLBGGO.',
      '.OGBBLDDDDLBBGO.',
      '.OGBBLDDDDLBBGO.',
      '..OGGDDDDDDGGO..',
      '...OOGGGGGGOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_vajra_spear: {
    palette: { O: '#10141D', S: '#93C5FD', W: '#E0F2FE', G: '#D4A24C', T: '#6E4A2A' },
    rows: [
      '...........OOO..',
      '..........OWSO..',
      '.........OWSSO..',
      '........OWSSO...',
      '........OOGGO...',
      '.......OWGGO....',
      '.......OOGO.....',
      '......OTTO......',
      '.....OTTO.......',
      '....OTTO........',
      '...OTTO.........',
      '..OTTO..........',
      '.OTTO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_adv_agni_censer_staff: {
    palette: { O: '#16100C', F: '#F97316', Y: '#FDE047', B: '#B45309', T: '#6B4226' },
    rows: [
      '.........OOOO...',
      '........OYYYYO..',
      '.......OFFFFFFO.',
      '.......OOBBBBOO.',
      '........OBBBBO..',
      '........OTTO....',
      '.......OTTO.....',
      '......OTTO......',
      '.....OTTO.......',
      '....OTTO........',
      '...OTTO.........',
      '..OTTO..........',
      '.OTTO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_adv_serpent_kukri: {
    palette: { O: '#111614', S: '#CBD5E1', V: '#2FB573', D: '#475569', W: '#5C3D24' },
    rows: [
      '......OOOOO.....',
      '.....OSSVVSO....',
      '....OSSSVVSO....',
      '....OSSDDDO.....',
      '.....OSSDO......',
      '......OSDO......',
      '......OSDO......',
      '.....OWWWO......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '..OOO...........',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_bullhorn_shield: {
    palette: { O: '#14110E', B: '#C28A38', H: '#F2C97D', W: '#F1E8D0', R: '#A63A33' },
    rows: [
      '.OO..........OO.',
      '.OWO.OOOOOO.OWO.',
      '.OWOOBBBBBBOOWO.',
      '..OOBHHHHHHBOO..',
      '..OBBRRRRRRBBO..',
      '.OBBRRWWWWWRBBO.',
      '.OBBRWWBBBWRBBO.',
      '.OBBRRWWWWWRBBO.',
      '..OBBRRRRRRBBO..',
      '..OOBBHHHHBBOO..',
      '...OOBBBBBBOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_astrologer_orb: {
    palette: { O: '#10131C', G: '#D4A24C', B: '#38BDF8', D: '#1E3A8A', S: '#FDE047' },
    rows: [
      '.....OOOOOO.....',
      '...OOGGGGGGOO...',
      '..OGGDDDDDDGGO..',
      '.OGDDBBSSBBDGGO.',
      '.OGDBBSSSSBBDGO.',
      '.OGGGGGGGGGGGGO.',
      '.OGDBBSSSSBBDGO.',
      '.OGDDBBSSBBDGGO.',
      '..OGGDDDDDDGGO..',
      '...OOGGGGGGOO...',
      '.....OOGGOO.....',
      '....OOGGGGOO....',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_obsidian_buckler: {
    palette: { O: '#101016', K: '#33364A', L: '#64748B', G: '#2FB573', D: '#1E202B' },
    rows: [
      '.........OOOO...',
      '........OLKKO...',
      '.......OLKKDO...',
      '......OLKKDO....',
      '.....OOGKDO.....',
      '...OOGGGGDO.....',
      '..OGKKDDKKGO....',
      '.OGKDDDDDDKGO...',
      '..OGKKDDKKGO....',
      '...OOGGGGOO.....',
      '.....OOOO.......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_zhou_scale_mail: {
    palette: { O: '#121318', B: '#C28A38', D: '#78501A', T: '#38BDF8', L: '#E6B85C' },
    rows: [
      '..OOOO....OOOO..',
      '.OBBBBOOOOBBBBO.',
      '.OBLLBBBBBBLLBO.',
      '..OBBTTTTTTBBO..',
      '..OBDBDBDBDBDO..',
      '..OLBLBLBLBLBO..',
      '..OBDBDBDBDBDO..',
      '..OTTTTTTTTTTO..',
      '..OBDBDBDBDBDO..',
      '..OLBLBLBLBLBO..',
      '..ODDDDDDDDDDO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_astral_silk_robe: {
    palette: { O: '#111524', B: '#38BDF8', D: '#1E40AF', W: '#E0F2FE', G: '#D4A24C' },
    rows: [
      '.....OOOOOO.....',
      '...OOBBBBBBOO...',
      '..OBBWWWWWWBBO..',
      '..OBBGGGGGGGBO..',
      '.OBBDBBBBBBBBBO.',
      '.OBDDWWWWWWDBBO.',
      '..OOBBBBBBBBOO..',
      '...OBBGGGGBBO...',
      '..OBDDBBBBDBBO..',
      '..OBDDBBBBDBBO..',
      '..OOBBDDDDDBOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_corsair_leather: {
    palette: { O: '#121216', L: '#334155', D: '#1E293B', T: '#2FB573', G: '#D4A24C' },
    rows: [
      '..OOOO....OOOO..',
      '.OLLLLOOOOLLLLO.',
      '.OLTTLLLLLLTTLO.',
      '..OLLLLLLLLLLO..',
      '..OLDDLLLLDDLO..',
      '..OLLLLGGLLLLO..',
      '..OLDDLLLLDDLO..',
      '..OGGGGGGGGGGO..',
      '..OLDLLLLLLDLO..',
      '..OLDLLOOLLDLO..',
      '..OLLO....OLLO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_stepwell_astrolabe: {
    palette: { O: '#14120E', G: '#D4A24C', B: '#38BDF8', L: '#F6E2B3', D: '#7A541F' },
    rows: [
      '......OOOO......',
      '.....OGLLGO.....',
      '......OOOO......',
      '...OOGGGGGGOO...',
      '..OGGBBBBBBGGO..',
      '.OGGBLDDDDLBGGO.',
      '.OGBBDGGGGDBBGO.',
      '.OGBBDGLLGDBBGO.',
      '.OGBBDGGGGDBBGO.',
      '.OGGBLDDDDLBGGO.',
      '..OGGBBBBBBGGO..',
      '...OOGGGGGGOO...',
      '......OOOO......',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_soma_chalice: {
    palette: { O: '#11151E', S: '#CBD5E1', W: '#38BDF8', G: '#D4A24C', D: '#64748B' },
    rows: [
      '................',
      '...OOOOOOOOOO...',
      '..OSSWWWWWWSSO..',
      '..OSWWWWWWWWSSO.',
      '...OSSSSSSSSD...',
      '....OSSDDDDD....',
      '.....OOGGGO.....',
      '......OGGO......',
      '......OSSO......',
      '.....OSSSSO.....',
      '...OOGGGGGGOO...',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_marduk_cleaver: {
    palette: { O: '#131018', B: '#D4A24C', P: '#A855F7', S: '#E2E8F0', D: '#5B21B6', W: '#6E4A2A' },
    rows: [
      '..........OOOO..',
      '.........OSSBBO.',
      '........OSSPBBO.',
      '.......OSSPBBO..',
      '......OSSPBBO...',
      '.....OSSPBBO....',
      '....OSSPBBO.....',
      '...OOSSBOO......',
      '..OBBBBBBO......',
      '...OODBO........',
      '..OWDDO.........',
      '.OWWDO..........',
      '.OOOO...........',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_babylon_grimoire_staff: {
    palette: { O: '#12101A', P: '#A855F7', G: '#EAB308', L: '#E9D5FF', T: '#4C1D95' },
    rows: [
      '.........OOOOO..',
      '........OPLLLPO.',
      '.......OPLGGGLPO',
      '.......OPLPPPLPO',
      '........OOGGGO..',
      '.......OGTTTO...',
      '......OTTGTO....',
      '.....OTTTO......',
      '....OTTTO.......',
      '...OTTTO........',
      '..OTTTO.........',
      '.OTGGTO.........',
      '.OOOOO..........',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_xibalba_twin_fangs: {
    palette: { O: '#100E16', K: '#3B3054', P: '#C084FC', W: '#E2E8F0', G: '#2FB573' },
    rows: [
      '..OOO......OOO..',
      '.OKWKO....OKWKO.',
      '.OKPKO....OKPKO.',
      '..OKWKO..OKWKO..',
      '..OKPKO..OKPKO..',
      '...OKWKOOKWKO...',
      '...OGGKOOKGGO...',
      '..OGGKO..OKGGO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_phalanx_mirror: {
    palette: { O: '#111118', S: '#E2E8F0', B: '#94A3B8', G: '#D4A24C', P: '#A855F7', W: '#FFFFFF' },
    rows: [
      '....OOOOOOOO....',
      '..OOGGGGGGGGOO..',
      '.OGSSSSSSSSSSGO.',
      '.OGSSWWWWWWSSGO.',
      'OGSSWWPPPPWWSSGO',
      'OGSSWPPWWPPWSSGO',
      'OGSSWPPWWPPWSSGO',
      'OGSSWWPPPPWWSSGO',
      '.OGSSBBBBBBSSGO.',
      '.OGSBBBBBBBBBSO.',
      '..OOGGGGGGGGOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_veda_yantra_wheel: {
    palette: { O: '#12101A', G: '#EAB308', P: '#C084FC', B: '#38BDF8', D: '#6B21A8', W: '#F8FAFC' },
    rows: [
      '....OOOOOOOO....',
      '..OOGGDDDDGGOO..',
      '.OGDDPPPPPPDDGO.',
      '.OGDPGGBBGGPDGO.',
      'OGDPGBWWWWBGPDGO',
      'OGDPGBWPPWBGPDGO',
      'OGDPGBWPPWBGPDGO',
      'OGDPGBWWWWBGPDGO',
      '.OGDPGGBBGGPDGO.',
      '.OGDDPPPPPPDDGO.',
      '..OOGGDDDDGGOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_smoke_gauntlet: {
    palette: { O: '#111218', K: '#334155', P: '#A855F7', S: '#E2E8F0', G: '#D4A24C' },
    rows: [
      '..........OOOO..',
      '.........OSSKO..',
      '........OSSKO...',
      '....OOOOOKKO....',
      '...OKKKKKKKO....',
      '..OKKPPPPKKO....',
      '..OKKGGGGKKO....',
      '..OKKKKKKKKO....',
      '..OOKKKKKKOO....',
      '...OKK..KKO.....',
      '...OOO..OOO.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_terracotta_lamellar: {
    palette: { O: '#151012', T: '#B4533C', L: '#E07A5F', G: '#D4A24C', P: '#9333EA' },
    rows: [
      '..OOOO....OOOO..',
      '.OTTTTOOOOTTTTO.',
      '.OTLLTTTTTTLLTO.',
      '..OTTPPPPPPTTO..',
      '..OTGTGTGTGTTO..',
      '..OLTLTLTLTLTO..',
      '..OTGTGTGTGTTO..',
      '..OPPPPPPPPPPO..',
      '..OTGTGTGTGTTO..',
      '..OLTLTLTLTLTO..',
      '..OTTTTTTTTTTO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_duat_star_mantle: {
    palette: { O: '#0E0D18', D: '#1E1B4B', P: '#A855F7', S: '#FDE047', B: '#4C1D95' },
    rows: [
      '.....OOOOOO.....',
      '...OOBBBBBBOO...',
      '..OBBSSSSSSBBO..',
      '..OBDPPPPPPDBO..',
      '.OBDDSDDDDSSDDO.',
      '.OBDDPPSSPPDDDO.',
      '..OODDDDDDDDOO..',
      '...OBBDSDDBBO...',
      '..OBDDBPPBBDDO..',
      '..OBSDDDDDDSBO..',
      '..OOBBBBBBBBOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_night_jaguar_cloak: {
    palette: { O: '#100E14', K: '#262033', P: '#A855F7', G: '#10B981', L: '#4C3D63' },
    rows: [
      '...OOOO..OOOO...',
      '..OKKKKOOOKKKO..',
      '.OKLLKKKKKKLLKO.',
      '.OKKGGGGGGGGKKO.',
      '.OKKPPPPPPPPKKO.',
      '..OKKKKKKKKKKO..',
      '..OKLLKKKKLLKO..',
      '..OKKKKKKKKKKO..',
      '.OKKKOOKKOOKKKO.',
      '.OKKO..OO..OKKO.',
      '.OOO........OOO.',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_jade_seal_haojing: {
    palette: { O: '#0E1612', J: '#10B981', L: '#6EE7B7', D: '#047857', G: '#D4A24C' },
    rows: [
      '.....OOOOOO.....',
      '...OOGGGGGGOO...',
      '..OGGJJJJJJGGO..',
      '..OGJLLLLLLJGO..',
      '..OGJLDDDDLJGO..',
      '..OGJLDGGDLJGO..',
      '..OGJLDGGDLJGO..',
      '..OGJLDDDDLJGO..',
      '..OGJLLLLLLJGO..',
      '..OJJJJJJJJJJO..',
      '...OODDDDDDOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_feathered_encyclopaedia: {
    palette: { O: '#121512', G: '#10B981', Y: '#FBBF24', R: '#EF4444', P: '#E5DEC5' },
    rows: [
      '..OOO......OOO..',
      '.OGGGOOOOOOGGGO.',
      '..OGOPPPPPPOGO..',
      '...OOPRRRRPOO...',
      '...OPYYYYYYPO...',
      '...OPPPPPPPPO...',
      '...OPGGGGGGPO...',
      '...OPPPPPPPPO...',
      '...OPRRRRRRPO...',
      '...OPPPPPPPPO...',
      '...OOGGGGGGOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_basic_iron_scythe: {
    palette: { O: '#12141A', S: '#CBD5E1', D: '#64748B', W: '#78350F', G: '#94A3B8' },
    rows: [
      '....OOOOOOOOOO..',
      '..OOSSSSSSSSSSO.',
      '.OSSDDDDDDGGSO..',
      'OSSDO....OWWO...',
      'OSDO....OWWO....',
      '.OO....OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_std_crimson_scythe: {
    palette: { O: '#140B10', S: '#E2E8F0', R: '#EF4444', W: '#065F46', G: '#D4A24C' },
    rows: [
      '....OOOOOOOOOO..',
      '..OOSSSSSSSSSSO.',
      '.OSSRRRRRRGGSO..',
      'OSSRO....OWWO...',
      'OSRO....OWWO....',
      '.OO....OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_sanguine_scythe: {
    palette: { O: '#12080E', S: '#FCA5A5', R: '#DC2626', W: '#1E293B', G: '#38BDF8' },
    rows: [
      '....OOOOOOOOOO..',
      '..OOSSSSSSSSSSO.',
      '.OSSRRRRRRGGSO..',
      'OSSRO....OWWO...',
      'OSRO....OWWO....',
      '.OO....OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_stygian_scythe: {
    palette: { O: '#120B1C', S: '#E9D5FF', P: '#9333EA', W: '#312E81', G: '#FDE047' },
    rows: [
      '....OOOOOOOOOO..',
      '..OOSSSSSSSSSSO.',
      '.OSSPPPPPPGGSO..',
      'OSSPO....OWWO...',
      'OSPO....OWWO....',
      '.OO....OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_harbinger_scythe: {
    palette: { O: '#16070B', S: '#FFE4E6', R: '#E11D48', W: '#3F1D28', G: '#FBBF24' },
    rows: [
      '....OOOOOOOOOO..',
      '..OOSSSSSSSSSSO.',
      '.OSSRRRRRRGGSO..',
      'OSSRO....OWWO...',
      'OSRO....OWWO....',
      '.OO....OWWO.....',
      '......OWWO......',
      '.....OWWO.......',
      '....OWWO........',
      '...OWWO.........',
      '..OWWO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
      '................',
    ],
  },
  item_std_lapis_wand: {
    palette: { O: '#090D16', W: '#1E3A5F', L: '#3B82F6', C: '#34D399', G: '#A7F3D0', M: '#D4A24C' },
    rows: [
      '..........OOOO..',
      '.........OCGGCO.',
      '........OCGCLCO.',
      '........OMCCMO..',
      '.........OMMO...',
      '........OWLO....',
      '.......OWLO.....',
      '......OWLO......',
      '.....OWLO.......',
      '....OWLO........',
      '...OWLO.........',
      '..OMMO..........',
      '.OWWO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_adv_astral_wand: {
    palette: { O: '#090D16', W: '#1E293B', L: '#60A5FA', C: '#38BDF8', G: '#E0F2FE', M: '#CBD5E1' },
    rows: [
      '.........OO.OO..',
      '........OMOGOMO.',
      '........OCGGCO..',
      '........OMCCMO..',
      '.........OMMO...',
      '........OWLO....',
      '.......OWLO.....',
      '......OMLO......',
      '.....OWLO.......',
      '....OWLO........',
      '...OWLO.........',
      '..OMMO..........',
      '.OWMO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_leg_amethyst_wand: {
    palette: { O: '#090D16', W: '#3B0764', L: '#A855F7', C: '#C084FC', G: '#F5D0FE', M: '#FBBF24' },
    rows: [
      '.........OOOOO..',
      '........OMGGMO..',
      '.......OMCGCMO..',
      '........OMCCMO..',
      '.........OMMO...',
      '........OWLO....',
      '.......OMLO.....',
      '......OWLO......',
      '.....OWLO.......',
      '....OMLO........',
      '...OWLO.........',
      '..OMMO..........',
      '.OMWO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_orn_solar_wand: {
    palette: { O: '#090D16', W: '#450A0A', L: '#EF4444', C: '#FB7185', G: '#FEF08A', M: '#F59E0B' },
    rows: [
      '........OO.OOO..',
      '.......OMOGGGMO.',
      '.......OMCGCCMO.',
      '........OMCCMO..',
      '.........OMMO...',
      '........OWLO....',
      '.......OMLO.....',
      '......OWLO......',
      '.....OMLO.......',
      '....OWLO........',
      '...OWLO.........',
      '..OMMO..........',
      '.OMGO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_mythic_omnimancer_wand: {
    palette: { O: '#090D16', W: '#181326', L: '#38BDF8', C: '#F59E0B', G: '#FEF08A', M: '#EAB308', E: '#34D399' },
    rows: [
      '........OOOOOO..',
      '.......OMLGGEMO.',
      '.......OMCECLMO.',
      '........OMCCMO..',
      '.........OMMO...',
      '........OWLO....',
      '.......OMEO.....',
      '......OWLO......',
      '.....OMCO.......',
      '....OWLO........',
      '...OMMO.........',
      '..OMGO..........',
      '.OMGO...........',
      '.OOO............',
      '................',
      '................',
    ],
  },
  item_skald_warhorn: {
    palette: { O: '#120D0A', D: '#4A3323', M: '#9B754B', H: '#E7D1A8', G: '#D4A24C', Y: '#FEF08A', C: '#38BDF8' },
    rows: [
      '................',
      '.........OOOO...',
      '........OMHHMO..',
      '.......OMMGGMHO.',
      '......OMMGYGMHO.',
      '.....OMMMGGMMO..',
      '....OMMMDDDMO...',
      '...OMMMDDDOO....',
      '..OGGDDDDO......',
      '.OYCGDDDO.......',
      '.OGGDDDO........',
      '..OOOOO.........',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_gjallars_broken_reed: {
    palette: { O: '#14090B', D: '#2B2029', M: '#6E5A64', H: '#D4B9B2', G: '#F59E0B', Y: '#FDE68A', R: '#FB7185' },
    rows: [
      '................',
      '.........OOOO...',
      '........OMHHMO..',
      '.......OMRGGMHO.',
      '......OMGGYGMHO.',
      '.....OMMMRMMMO..',
      '....OMMRDDDMO...',
      '...OMMMDDDOO....',
      '..OGGRDDDO......',
      '.OYRGDDDO.......',
      '.OGGDDDO........',
      '..OOOOO.........',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_crimson_labrys: {
    palette: { O: '#160D0D', R: '#DC2626', H: '#FCA5A5', G: '#D4A24C', K: '#3F1D1D' },
    rows: [
      '..OOO......OOO..',
      '.OHRRO.OO.ORRHO.',
      'OHRRROOGGOORRRHO',
      'OHRKKROGGOORKRHO',
      'OHRRROOGGOORRRHO',
      '.OHRROOGGOORRHO.',
      '..OOO..OGGO.OOO.',
      '.......OGGO.....',
      '.......OKKO.....',
      '.......OKKO.....',
      '.......OKKO.....',
      '.......OGGO.....',
      '.......OOOO.....',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_brahmanda_scepter: {
    palette: { O: '#140E14', R: '#EF4444', Y: '#FDE047', P: '#FB923C', G: '#D4A24C', K: '#2E2333' },
    rows: [
      '.........OOOO...',
      '........OYYYYO..',
      '.......OYRRRRPO.',
      '.......ORRRRRRO.',
      '........OOGGGO..',
      '.......OGGKKO...',
      '......OKKGO.....',
      '.....OKKGO......',
      '....OKKGO.......',
      '...OKKGO........',
      '..OKKGO.........',
      '.OGGGO..........',
      '.OOOO...........',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_tezcat_mirror_blade: {
    palette: { O: '#140E12', K: '#2A2330', R: '#EF4444', H: '#FCA5A5', G: '#D4A24C' },
    rows: [
      '...........OOO..',
      '..........ORHO..',
      '.........OKRRO..',
      '........ORHKO...',
      '.......OKRRO....',
      '......ORHKO.....',
      '.....OKRRO......',
      '....OGGGKO......',
      '...OGGGO........',
      '..OKKKO.........',
      '.OKRKO..........',
      '.OOOO...........',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_caldera_tower: {
    palette: { O: '#160D0D', R: '#B91C1C', H: '#F87171', G: '#D4A24C', D: '#5C1111' },
    rows: [
      '...OOOOOOOOOO...',
      '..OGGGGGGGGGGO..',
      '.OGHRRRRRRRRHGO.',
      '.OGRDDDDDDDDDRO.',
      '.OGRDGGGGGGGDRO.',
      '.OGRDGRRRRGDDRO.',
      '.OGRDGRHHGDDDRO.',
      '.OGRDGRRRRGDDRO.',
      '.OGRDGGGGGGGDRO.',
      '.OGRDDDDDDDDDRO.',
      '.OGHRRRRRRRRHGO.',
      '..OOGGGGGGGGOO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_oracle_pythia_censer: {
    palette: { O: '#140E0E', G: '#D4A24C', R: '#EF4444', S: '#7DD3FC', D: '#78350F' },
    rows: [
      '......OOOO......',
      '.....OSSSSO.....',
      '....OSSSSSSO....',
      '....OORRRROO....',
      '...OGGGGGGGGO...',
      '...OGRRRRRRGO...',
      '...OGDDDDDDGO...',
      '....OOGGGGOO....',
      '...OGGO..OGGO...',
      '..OGGO.OO.OGGO..',
      '..OOO..OO..OOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_scorpion_stiletto: {
    palette: { O: '#160D0E', R: '#EF4444', S: '#E2E8F0', G: '#D4A24C', K: '#3F1D1D' },
    rows: [
      '...........OOO..',
      '..........OSSO..',
      '.........OSSRRO.',
      '........OSSRRO..',
      '.......OSSO.....',
      '......OSSO......',
      '....OOGGGO......',
      '...OGGRRGGO.....',
      '...OGKOOOKGO....',
      '...OGG...GGO....',
      '....OO...OO.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_warlord_mantle: {
    palette: { O: '#160D0D', R: '#B91C1C', H: '#F87171', G: '#FBBF24', D: '#5C1111' },
    rows: [
      '.OOOOO....OOOOO.',
      'OGGGGROOOORGGGGO',
      'ORHHHRRRRRRHHHRO',
      '.ORRRGGGGGGGRRO.',
      '..ORDRRRRRRRDRO.',
      '..OGGRDDDDDRGGO.',
      '..ORDRRRRRRRDRO.',
      '..OGGGGGGGGGGGO.',
      '..ORDRRRRRRRDRO.',
      '..OHRRRRRRRRRHO.',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_demiurge_raiment: {
    palette: { O: '#140D16', R: '#DC2626', G: '#FDE047', P: '#E879F9', D: '#581C87' },
    rows: [
      '.....OOOOOO.....',
      '...OORRRRRROO...',
      '..ORRGGGGGGGRO..',
      '..ORDPPPPPPDRO..',
      '.ORRDDDDDDDDDRRO',
      '.ORRDGGGGGGDDRRO',
      '..OORRRRRRRROO..',
      '...ORRGGGGGRO...',
      '..ORDRRRRRRDRO..',
      '..ORDRDDDDDRRO..',
      '..OORRRRRRRROO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_crimson_shinobi_garb: {
    palette: { O: '#140D0F', R: '#991B1B', H: '#EF4444', K: '#1E1E24', G: '#D4A24C' },
    rows: [
      '..OOOO....OOOO..',
      '.OKKKKOOOOOKKKO.',
      '.OKRKKKKKKKKRKO.',
      '..OKRRRRRRRRKO..',
      '..OKHHKKKKHHKO..',
      '..OKKKGGGGKKKO..',
      '..OKRRRRRRRRKO..',
      '..OKKKKKKKKKKO..',
      '..OKRKO..OKRKO..',
      '..OKKO....OKKO..',
      '..OOO......OOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_obsidian_heart_vessel: {
    palette: { O: '#140D0E', K: '#2A1E24', R: '#EF4444', H: '#FCA5A5', G: '#D4A24C' },
    rows: [
      '......OOOO......',
      '.....OGGGGO.....',
      '...OOOGGGGOOO...',
      '..OKKROOOORKKO..',
      '.OKRRRHKKHRRRKO.',
      '.OKRHHHHHHHHHKO.',
      '.OKRRRRRRRRRRKO.',
      '..OKRRRRRRRRKO..',
      '...OKRRRRRRKO...',
      '....OKRRRRKO....',
      '.....OKRRKO.....',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_crimson_bell_cauldrons: {
    palette: { O: '#160D0D', R: '#B91C1C', H: '#F87171', G: '#FBBF24', D: '#5C1111' },
    rows: [
      '......OOOO......',
      '.....OGGGGO.....',
      '....ORRRRRRO....',
      '...ORHRRRRHRO...',
      '...ORRRRRRRRO...',
      '..ORHRRRRRRHRO..',
      '..ORGGGGGGGGRO..',
      '..ORRRRRRRRRRO..',
      '.ORDDDDDDDDDDRO.',
      '.OGGGGGGGGGGGGO.',
      '......OGGO......',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_apep_fangs_unlit_duat: {
    palette: { O: '#0E0A16', K: '#2D1E45', P: '#C084FC', G: '#FBBF24', W: '#F5D0FE' },
    rows: [
      '.OOO........OOO.',
      'OWPKO......OKPWO',
      '.OWPKO....OKPWO.',
      '..OWPKO..OKPWO..',
      '..OKWPKOOKPWKO..',
      '...OGGKOOKGGO...',
      '...OGGPOOPGGO...',
      '..OGGKO..OKGGO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_apep_mirror_ra_barge: {
    palette: { O: '#141008', G: '#FBBF24', H: '#FEF08A', B: '#38BDF8', D: '#92400E', W: '#FFFBEB' },
    rows: [
      '....OOOOOOOO....',
      '..OOGHHHHHHGOO..',
      '.OGHHBBBBBBHHGO.',
      '.OGHBBWWWWBBHGO.',
      'OGHBBWWGGWWBBHGO',
      'OGHBBWGGGGWBHGO.',
      'OGHHBBBBBBHHGO..',
      '.OGGHHHHHHGGO...',
      '..OOGGDDDDGO....',
      '....OOGGGGO.....',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_apep_duat_star_shroud: {
    palette: { O: '#0E0A18', D: '#1E1B4B', G: '#FBBF24', P: '#E879F9', H: '#FEF08A' },
    rows: [
      '.....OOOOOO.....',
      '...OOGGGGGGOO...',
      '..OGGDDDDDDGGO..',
      '..OGDHHHHHHDGO..',
      '.OGDDPPPPPPDDGO.',
      '.OGDPPHHHHPPDGO.',
      '..OODDDDDDDDOO..',
      '...OGGDPPDDGO...',
      '..OGDDGGGGDDGO..',
      '..OGHDDDDDDHGO..',
      '..OOGGGGGGGGOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_apep_crown_horizon_eater: {
    palette: { O: '#120D18', G: '#FBBF24', H: '#FEF08A', P: '#A855F7', R: '#EF4444' },
    rows: [
      '................',
      '..OO...OO...OO..',
      '.OGGO.OGHO.OGGO.',
      '.OGGOOGHHGOOGGO.',
      '.OGGGGGGGGGGGGO.',
      '.OGPPRGGGGRPPGO.',
      '.OGGGGGGGGGGGGO.',
      '.OGGGGGHHGGGGGO.',
      '..OGGGGGGGGGGO..',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_talos_ichor_kris: {
    palette: { O: '#160E08', G: '#FBBF24', H: '#FEF08A', R: '#F97316', D: '#92400E' },
    rows: [
      '...........OOO..',
      '..........OGHO..',
      '.........OGHRO..',
      '........OGHRO...',
      '.......OGRRO....',
      '......OGHRO.....',
      '.....OGRRO......',
      '....OOGGGO......',
      '...OGGDDGGO.....',
      '..OGGO..OGGO....',
      '..OOO....OOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_talos_ankle_seal: {
    palette: { O: '#160E08', G: '#FBBF24', R: '#F97316', H: '#FEF08A', D: '#92400E' },
    rows: [
      '.....OOOOOO.....',
      '...OOGHHHHGOO...',
      '..OGGDDDDDDGGO..',
      '..OGDRRRRRRDGO..',
      '..OGDRHHHHDRGO..',
      '..OGDRHGGHDRGO..',
      '..OGDRHHHHDRGO..',
      '..OGDRRRRRRDGO..',
      '..OGGDDDDDDGGO..',
      '...OOGGGGGGOO...',
      '......OGGO......',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_talos_brass_carapace: {
    palette: { O: '#160E08', B: '#D97706', G: '#FBBF24', H: '#FEF08A', R: '#EA580C' },
    rows: [
      '.OOOOO....OOOOO.',
      'OGGGGGOOOOGGGGGO',
      'OGHBBBBBBBBBBHGO',
      '.OGGRRRRRRRRGGO.',
      '..OBGGGGGGGGBO..',
      '..OBGRHHHHGRBO..',
      '..OBGRRRRRGRBO..',
      '..OGGGGGGGGGGO..',
      '..OBBGGGGGGGBO..',
      '..OGGGBBBBGGGO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- HELMETS (5 Rarity Silhouettes) ---
  item_basic_helmet: {
    palette: { O: '#14110E', L: '#9A6B42', D: '#6B4628', H: '#C89B6E', S: '#94A3B8' },
    rows: [
      '.....OOOOOO.....',
      '...OOLLLLLLOO...',
      '..OLLHHHHHHLLO..',
      '..OLHLLLLLLHLO..',
      '.OLLDDDDDDDDLLO.',
      '.OLDSSSSSSSSDL0.'.replace('0', 'O'),
      '.OLDOOOOOOOODLO.',
      '.OLDO..OO..ODLO.',
      '.OLDO..OO..ODLO.',
      '..OO...OO...OO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_helmet: {
    palette: { O: '#121316', B: '#CD7F32', G: '#F59E0B', H: '#FDE68A', R: '#16A34A' },
    rows: [
      '......OOOO......',
      '.....ORRRRO.....',
      '....OOOOOOOO....',
      '...OOBBBBBBOO...',
      '..OBBHHHHHHBBO..',
      '.OBBGGGGGGGGBBO.',
      '.OBGOOOOOOOOGBO.',
      '.OBGO..OG..OGBO.',
      '.OBBGO.OG.OGBBO.',
      '..OOBO.OO.OBOO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_helmet: {
    palette: { O: '#0F172A', S: '#64748B', L: '#94A3B8', H: '#E2E8F0', B: '#38BDF8' },
    rows: [
      '.OO..........OO.',
      'OBBO..OOOO..OBBO',
      '.OBBOOLHHLOOBBO.',
      '..OOOSHHHHSOOO..',
      '..OSSLBBBBLLSO..',
      '.OSLLSSSSSSLLSO.',
      '.OSLOOOOOOOOLSO.',
      '.OSLO..OB..OLSO.',
      '.OSSLO.OB.OLLSO.',
      '..OOSO.OO.OSOO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_helmet: {
    palette: { O: '#140F1D', P: '#9333EA', L: '#C084FC', G: '#FBBF24', H: '#FEF08A' },
    rows: [
      '..OO...OO...OO..',
      '.OGGO.OGGO.OGGO.',
      '..OGGOLHHLOGGO..',
      '..OOOPPPPPPOOO..',
      '.OPPLGGGGGGLLPO.',
      '.OPLPPPPPPPPLPO.',
      '.OPGOOOOOOOOGPO.',
      '.OPGO..OG..OGPO.',
      '.OPPGO.OG.OGPPO.',
      '..OOPO.OO.OPOO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_helmet: {
    palette: { O: '#1A0B0E', R: '#DC2626', D: '#991B1B', G: '#F59E0B', H: '#FEF08A' },
    rows: [
      'OO....OOOO....OO',
      'ORRO.OGHHGO.ORRO',
      '.ORROGHHHHGORRO.',
      '..OORRRRRRRROO..',
      '.ORRGGGGGGGGRRO.',
      '.ORGRRRRRRRRGRO.',
      '.ORGOOOOOOOOGRO.',
      '.ORGO..OH..OGRO.',
      '.ODRGO.OH.OGRDO.',
      '..OODO.OO.ODOO..',
      '...OO......OO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- LEGS / GREAVES (5 Rarity Silhouettes) ---
  item_basic_legs: {
    palette: { O: '#14110E', L: '#A8896C', D: '#73573D', B: '#523A24', S: '#CBD5E1' },
    rows: [
      '..OOOOOOOOOOOO..',
      '..OBBBBBSSSSBO..',
      '..OOOOOOOOOOOO..',
      '..OLLDDDDDDLLO..',
      '..OLLDOOOODLLO..',
      '..OLLDO..ODLLO..',
      '..OLLDO..ODLLO..',
      '..OLLDO..ODLLO..',
      '..ODDD0..0DDDO..'.replaceAll('0', 'O'),
      '..OLLDO..ODLLO..',
      '..OLLDO..ODLLO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_legs: {
    palette: { O: '#121512', G: '#22C55E', D: '#166534', B: '#B45309', H: '#FBBF24' },
    rows: [
      '..OOOOOOOOOOOO..',
      '..OBBHHHHHHBBO..',
      '..OOOOOOOOOOOO..',
      '..OGGDDDDDDGGO..',
      '..OGGDOOOODGGO..',
      '..OBHBO..OBHBO..',
      '..OGGDO..ODGGO..',
      '..OGGDO..ODGGO..',
      '..OBHBO..OBHBO..',
      '..OGGDO..ODGGO..',
      '..ODDD0..0DDDO..'.replaceAll('0', 'O'),
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_legs: {
    palette: { O: '#0F172A', S: '#475569', L: '#94A3B8', H: '#E2E8F0', B: '#38BDF8' },
    rows: [
      '..OOOOOOOOOOOO..',
      '..OLLBBBBBBLLO..',
      '..OOOOOOOOOOOO..',
      '.OSSLLLLLLLLSSO.',
      '.OSSLSOOOOSLSSO.',
      '..OBHBO..OBHBO..',
      '..OLLSO..OSLLO..',
      '..OHHLO..OLHHO..',
      '..OLLSO..OSLLO..',
      '..OLLSO..OSLLO..',
      '..OSSSO..OSSSO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_legs: {
    palette: { O: '#150F20', P: '#7E22CE', L: '#C084FC', G: '#F59E0B', H: '#FEF08A' },
    rows: [
      '..OOOOOOOOOOOO..',
      '..OGGHHHHHHGGO..',
      '..OOOOOOOOOOOO..',
      '.OPPLLLLLLLLPPO.',
      '.OPPLPOOOOPLPPO.',
      '..OGHGO..OGHGO..',
      '..OLLPO..OPLLO..',
      '..OGHGO..OGHGO..',
      '..OLLPO..OPLLO..',
      '..OLLPO..OPLLO..',
      '..OGGGO..OGGGO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_legs: {
    palette: { O: '#1A0A0D', R: '#DC2626', D: '#991B1B', G: '#FBBF24', H: '#FEF08A' },
    rows: [
      '.OOOOOOOOOOOOOO.',
      '.OGGHHHHHHHHGGO.',
      '..OOOOOOOOOOOO..',
      '.ORRGGRRRRGGRRO.',
      '.ORRDROOOORDRRO.',
      '..OGHGO..OGHGO..',
      '..ORRDO..ODRRO..',
      '..OGHGO..OGHGO..',
      '..ORRDO..ODRRO..',
      '..OGGDO..ODGGO..',
      '..OGHGO..OGHGO..',
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- FEET / BOOTS (5 Rarity Silhouettes) ---
  item_basic_feet: {
    palette: { O: '#14110E', L: '#9A6B42', D: '#6B4628', S: '#D6B48E', K: '#3E2714' },
    rows: [
      '................',
      '..OOOO....OOOO..',
      '..OLLO....OLLO..',
      '..OSLO....OSLO..',
      '..ODLO....ODLO..',
      '..ODLOO..ODLOO..',
      '..ODLLLO.ODLLLO.',
      '.OODDDLLOODDDLLO',
      '.OKKKKKKOKKKKKKO',
      '.OOOOOOOOOOOOOOO'.slice(0, 16),
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_feet: {
    palette: { O: '#121512', G: '#22C55E', D: '#166534', B: '#B45309', H: '#FBBF24' },
    rows: [
      '................',
      '..OOOO....OOOO..',
      '..OBHO....OBHO..',
      '..OGDO....OGDO..',
      '..OGDO....OGDO..',
      '..OBHOO..OBHOO..',
      '..OGGGDO.OGGGDO.',
      '.OODDDGGOODDDGGO',
      '.OBBBBBBOBBBBBBO',
      '..OOOOOO..OOOOOO',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_feet: {
    palette: { O: '#0F172A', S: '#475569', L: '#94A3B8', H: '#E2E8F0', B: '#38BDF8' },
    rows: [
      '................',
      '.OOOOO...OOOOO..',
      '.OBLLO...OBLLO..',
      '..OHLO....OHLO..',
      '..OSLO....OSLO..',
      '..OBLOO..OBLOO..',
      '..OLLSSO.OLLSSO.',
      '.OOSSSLLOOSSSLLO',
      '.OBBBBBBOBBBBBBO',
      '..OOOOOO..OOOOOO',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_feet: {
    palette: { O: '#150F20', P: '#7E22CE', L: '#C084FC', G: '#F59E0B', H: '#FEF08A' },
    rows: [
      '................',
      '.OOOOOO..OOOOOO.',
      '.OGHLLO..OGHLLO.',
      '..OPLO....OPLO..',
      '..OGLO....OGLO..',
      '..OPLOO..OPLOO..',
      '..OLLPPO.OLLPPO.',
      '.OOPPPLLOOPPPLLO',
      '.OGGGGGGOGGGGGGO',
      '..OOOOOO..OOOOOO',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_feet: {
    palette: { O: '#1A0A0D', R: '#DC2626', D: '#991B1B', G: '#FBBF24', H: '#FEF08A' },
    rows: [
      '.OO..........OO.',
      '.OGOOOO..OGOOOO.',
      '.OGHRRO..OGHRRO.',
      '..OGRO....OGRO..',
      '..ORDO....ORDO..',
      '..OGROO..OGROO..',
      '..ORRDDO.ORRDDO.',
      '.OODDDRROODDDRRO',
      '.OGHGGGGOGHGGGGO',
      '..OOOOOO..OOOOOO',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- BOWS (1H), QUIVERS (OFF-HAND) & CROSSBOWS (2H) ---
  item_basic_hunter_bow: {
    palette: { O: '#14110F', W: '#8A5A36', H: '#C48B57', S: '#D6D3D1' },
    rows: [
      '......OOOO......',
      '....OOHWWOO.....',
      '...OHWOO..SO....',
      '..OHWO.....SO...',
      '.OHWO.......SO..',
      '.OWO........SO..',
      '.OWO........SO..',
      '.OHWO.......SO..',
      '.OHWO.......SO..',
      '.OWO........SO..',
      '.OWO........SO..',
      '..OHWO.....SO...',
      '...OHWOO..SO....',
      '....OOHWWOO.....',
      '......OOOO......',
      '................',
    ],
  },
  item_std_recurve_bow: {
    palette: { O: '#121512', W: '#5F7143', H: '#84CC16', S: '#E2E8F0' },
    rows: [
      '.....OOOOO......',
      '...OOHWWWOO.....',
      '..OHWOO...SO....',
      '..OWO.....SO....',
      '.OHWO.....SO....',
      '.OWO......SO....',
      '.OWO......SO....',
      '.OHHO.....SO....',
      '.OHHO.....SO....',
      '.OWO......SO....',
      '.OWO......SO....',
      '..OWO.....SO....',
      '..OHWOO...SO....',
      '...OOHWWWOO.....',
      '.....OOOOO......',
      '................',
    ],
  },
  item_adv_composite_bow: {
    palette: { O: '#14110F', G: '#D97706', H: '#FDE047', W: '#78350F', S: '#CBD5E1' },
    rows: [
      '....OOOOOO......',
      '...OGGHHGGO.....',
      '..OGWO....SO....',
      '.OGWO.....SO....',
      '.OWO......SO....',
      '.OWO......SO....',
      '.OHHO.....SO....',
      '.OHHO.....SO....',
      '.OHHO.....SO....',
      '.OWO......SO....',
      '.OWO......SO....',
      '.OGWO.....SO....',
      '..OGWO....SO....',
      '...OGGHHGGO.....',
      '....OOOOOO......',
      '................',
    ],
  },
  item_leg_shadow_warbow: {
    palette: { O: '#120E19', P: '#7C3AED', H: '#C4B5FD', D: '#3B0764', S: '#A78BFA' },
    rows: [
      '....OOOOOO......',
      '..OOPPHHPPOO....',
      '..OPDO....SO....',
      '.OPDO.....SO....',
      '.ODO......SO....',
      '.ODO......SO....',
      '.OHPO.....SO....',
      '.OHPO.....SO....',
      '.OHPO.....SO....',
      '.ODO......SO....',
      '.ODO......SO....',
      '.OPDO.....SO....',
      '..OPDO....SO....',
      '..OOPPHHPPOO....',
      '....OOOOOO......',
      '................',
    ],
  },
  item_orn_astral_runebow: {
    palette: { O: '#0E131F', G: '#F59E0B', H: '#FEF08A', C: '#22D3EE', D: '#1E293B' },
    rows: [
      '....OOOOOO......',
      '..OOGGHHGGOO....',
      '..OGDO....CO....',
      '.OGDO.....CO....',
      '.ODO......CO....',
      '.OCDO.....CO....',
      '.OHHO.....CO....',
      '.OCCHO....CO....',
      '.OHHO.....CO....',
      '.OCDO.....CO....',
      '.ODO......CO....',
      '.OGDO.....CO....',
      '..OGDO....CO....',
      '..OOGGHHGGOO....',
      '....OOOOOO......',
      '................',
    ],
  },
  item_basic_leather_quiver: {
    palette: { O: '#14110F', L: '#8A5A36', H: '#B57B4C', F: '#E2E8F0', R: '#DC2626' },
    rows: [
      '........OFO.OFO.',
      '.......OFRFOFRFO',
      '......OORHOORHOO',
      '......OLHLLLLO..',
      '.....OLHHLLLO...',
      '.....OLLHLLLO...',
      '....OLLLLLLO....',
      '....OLLLLLLO....',
      '...OLLHHLLO.....',
      '...OLLLLLLO.....',
      '..OLLLLLLO......',
      '..OLLHLLO.......',
      '..OLLLLO........',
      '...OOOO.........',
      '................',
      '................',
    ],
  },
  item_std_barbed_quiver: {
    palette: { O: '#121512', L: '#4D7C0F', H: '#84CC16', F: '#E2E8F0', S: '#94A3B8' },
    rows: [
      '........OFO.OFO.',
      '.......OFSFOFSFO',
      '......OORHOORHOO',
      '......OLHLLLLO..',
      '.....OLHHLLLO...',
      '.....OLLHLLLO...',
      '....OLLLLLLO....',
      '....OLSSLLLO....',
      '...OLLHHLLO.....',
      '...OLLLLLLO.....',
      '..OLLLLLLO......',
      '..OLLHLLO.......',
      '..OLLLLO........',
      '...OOOO.........',
      '................',
      '................',
    ],
  },
  item_adv_venom_quiver: {
    palette: { O: '#101614', L: '#065F46', H: '#10B981', F: '#6EE7B7', G: '#D97706' },
    rows: [
      '........OFO.OFO.',
      '.......OFHFOFHFO',
      '......OOGHOOGHOO',
      '......OLHLLLLO..',
      '.....OLHHLLLO...',
      '.....OGGGGGGO...',
      '....OLLLLLLO....',
      '....OLLLLLLO....',
      '...OLLHHLLO.....',
      '...OGGGGLLO.....',
      '..OLLLLLLO......',
      '..OLLHLLO.......',
      '..OLLLLO........',
      '...OOOO.........',
      '................',
      '................',
    ],
  },
  item_leg_gilded_quiver: {
    palette: { O: '#16110F', R: '#991B1B', H: '#EF4444', G: '#F59E0B', F: '#FEF08A' },
    rows: [
      '........OFO.OFO.',
      '.......OFHFOFHFO',
      '......OOGFOOGFOO',
      '......ORGRRRRO..',
      '.....ORHHRRRO...',
      '.....OGGGGGGO...',
      '....ORRRRRRO....',
      '....ORGGGGRRO...',
      '...ORRHHRRO.....',
      '...ORRRRRRO.....',
      '..OGGGRRRO......',
      '..ORRHRO........',
      '..ORRRRO........',
      '...OOOO.........',
      '................',
      '................',
    ],
  },
  item_orn_astral_quiver: {
    palette: { O: '#0E121B', D: '#1E293B', G: '#F59E0B', C: '#22D3EE', F: '#E0F2FE' },
    rows: [
      '........OFO.OFO.',
      '.......OFCFOFCFO',
      '......OOGCOOGCOO',
      '......ODGDDDDO..',
      '.....ODCCDDDO...',
      '.....OGGGGGGO...',
      '....ODDDDDDO....',
      '....ODGGGGDO....',
      '...ODDCCDDO.....',
      '...ODDDDDDO.....',
      '..OGGGDDDO......',
      '..ODDCDO........',
      '..ODDDDO........',
      '...OOOO.........',
      '................',
      '................',
    ],
  },
  item_basic_light_crossbow: {
    palette: { O: '#14110F', W: '#8A5A36', H: '#B57B4C', M: '#94A3B8', S: '#E2E8F0' },
    rows: [
      '..........OOOO..',
      '........OOMMMO..',
      '.......OMSO..SO.',
      '......OMO...MSO.',
      '.....OWHO..MMO..',
      '....OWWHO.MMO...',
      '...OWWWHOMMO....',
      '..OWWWWHMMO.....',
      '..OOWWWWO.......',
      '.OWWOOWWO.......',
      '.OWO..OWO.......',
      '.OO....OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_std_iron_crossbow: {
    palette: { O: '#121512', W: '#4D7C0F', H: '#84CC16', M: '#CBD5E1', D: '#475569' },
    rows: [
      '.........OOOOO..',
      '.......OOMMMMO..',
      '......OMHO...MO.',
      '.....OMO....MMO.',
      '....OWMO...MMO..',
      '...OWWHMO.MMO...',
      '..OWWWHHOMMO....',
      '..OWWDDHMMO.....',
      '..OOWWWO........',
      '.OWWOOWWO.......',
      '.OWO..OWO.......',
      '.OO....OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_adv_siege_arbalest: {
    palette: { O: '#11141C', M: '#94A3B8', H: '#E2E8F0', D: '#334155', B: '#2563EB' },
    rows: [
      '........OOOOOO..',
      '......OOHHHHMO..',
      '.....OMMO....MO.',
      '....OMO.....HMO.',
      '...ODMO....MMO..',
      '..ODBMHO..MMO...',
      '.ODDMBHOMMMO....',
      '.ODDDMHMMMO.....',
      '..OODDDDO.......',
      '.ODDOODDO.......',
      '.ODO..ODO.......',
      '.OO....OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_leg_repeating_crossbow: {
    palette: { O: '#140E1A', P: '#7C3AED', H: '#DDD6FE', G: '#F59E0B', D: '#3B0764' },
    rows: [
      '........OOOOOO..',
      '......OOGGHHPO..',
      '.....OPPO....PO.',
      '....OPO.....HPO.',
      '...ODPO....PPO..',
      '..ODPGHO..PPO...',
      '.ODDPGHOPPPPO...',
      '.ODDDPHPPPO.....',
      '..OODDDDO.......',
      '.ODDOODDO.......',
      '.ODO..ODO.......',
      '.OO....OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_orn_astral_crossbow: {
    palette: { O: '#100E1B', P: '#9333EA', C: '#22D3EE', G: '#F59E0B', H: '#FEF08A' },
    rows: [
      '........OOOOOO..',
      '......OOGGHHCO..',
      '.....OCCO....CO.',
      '....OCO.....HCO.',
      '...OPCO....CCO..',
      '..OPCGHO..CCO...',
      '.OPPCGHOCCCCO...',
      '.OPPPCHCCCO.....',
      '..OOPPPPO.......',
      '.OPPOOPPO.......',
      '.OPO..OPO.......',
      '.OO....OO.......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- BRITISH / SUSSEX RAID RELICS (T5-T10) ---
  item_raid_relic_t5: {
    palette: { O: '#101412', S: '#94A3B8', H: '#E2E8F0', G: '#34D399', D: '#0F766E' },
    rows: [
      '................',
      '.....OOOOOO.....',
      '...OOSHHHHSOO...',
      '..OSHDDDDDDHSO..',
      '.OSHDDGGGGDDHSO.',
      '.OSHDGHHHHGDHSO.',
      '.OSHDGHDDHGDHSO.',
      '.OSHDGHDDHGDHSO.',
      '.OSHDGHHHHGDHSO.',
      '.OSHDDGGGGDDHSO.',
      '..OSHDDDDDDHSO..',
      '...OOSHHHHSOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_relic_t6: {
    palette: { O: '#161614', W: '#F1F5F9', S: '#CBD5E1', D: '#64748B', G: '#38BDF8' },
    rows: [
      '................',
      '...OOOOOOOOOO...',
      '..OWWWWWWWWWWO..',
      '..OWSSGGGGSSWO..',
      '..OWSGSSSSGSWO..',
      '..OWSGGWWGGSWO..',
      '..OWSDSSSSDSWO..',
      '..OWSDWWWWDSWO..',
      '..OWSDSSSSDSWO..',
      '..OWSDDGGDDSWO..',
      '..OWSDDDDDDSWO..',
      '..OSSSSSSSSSSO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_relic_t7: {
    palette: { O: '#140C0C', R: '#DC2626', Y: '#FBBF24', G: '#22C55E', D: '#7F1D1D' },
    rows: [
      '.......OO.......',
      '.....OORROO.....',
      '....ORRRRRRO....',
      '...ORRYYYYRRO...',
      '..ORRYDDDDYRRO..',
      '..ORYDDGGDDYRO..',
      '..ORYDGGGGDYRO..',
      '..ORYDDGGDDYRO..',
      '...ORRYDDYRRO...',
      '....ORRYYRRO....',
      '.....ORRRRO.....',
      '......ORRO......',
      '.......OO.......',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_relic_t8: {
    palette: { O: '#180E0A', I: '#475569', F: '#F97316', Y: '#FDE047', R: '#DC2626' },
    rows: [
      '................',
      '...OOOOOOOOOO...',
      '..OIIIIIIIIIIO..',
      '..OIIRRRRRRIIO..',
      '..OIRFFFFFFRIO..',
      '..OIRFYYYYFRIO..',
      '..OIRFYOOYFRIO..',
      '..OIRFYYYYFRIO..',
      '..OIRFFFFFFRIO..',
      '..OIIRRRRRRIIO..',
      '..OIIIIIIIIIIO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_relic_t9: {
    palette: { O: '#12101B', S: '#E2E8F0', D: '#64748B', G: '#D4A24C', P: '#A855F7' },
    rows: [
      '..........OOOO..',
      '........OOGGGO..',
      '......OOSSGGGO..',
      '.....OSSDDSSOO..',
      '....OSSPPSSO....',
      '...OSSDSSDO.....',
      '..OSSDDSSO......',
      '..OSDDSSO.......',
      '.OGGSSO.........',
      '.OGGSO..........',
      '.OSSO...........',
      '..OO............',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_relic_t10: {
    palette: { O: '#140F16', R: '#EF4444', W: '#F8FAFC', G: '#FBBF24', B: '#38BDF8' },
    rows: [
      '....OO....OO....',
      '...OGGO..OGGO...',
      '..ORRGGOOGGWWO..',
      '..ORRGGGGGGWWO..',
      '...ORRGBBGWWO...',
      '...OROGBBGOWO...',
      '..OOGGGGGGGGOO..',
      '..OGGWRGGWRGGO..',
      '...OOGGGGGGOO...',
      '....ORROOWWO....',
      '.....OROOOW.....',
      '......OOOO......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // --- EXCLUSIVE BRITISH / SUSSEX RAID BiS EQUIPMENT (16x16) ---
  item_raid_iron_grate_bulwark: {
    palette: { O: '#0F131A', I: '#64748B', H: '#CBD5E1', G: '#D4A24C', F: '#F97316' },
    rows: [
      '..OOOOOOOOOOOO..',
      '.OHIIIIIIIIIIHO.',
      '.OIGGGGGGGGGGGIO',
      '.OIHOOIHOOIHOOIO',
      '.OIHOOIHOOIHOOIO',
      '.OIGGGFFFFGGGGIO',
      '.OIHOOFOOFOOHOIO',
      '.OIHOOFOOFOOHOIO',
      '.OIGGGFFFFGGGGIO',
      '..OIHOOIHOOIHOIO',
      '..OIGGGGGGGGGIO.',
      '...OIIIIIIIIIO..',
      '....OIIIIIIIO...',
      '.....OOOOOOO....',
      '................',
      '................',
    ],
  },
  item_raid_royal_oak_club: {
    palette: { O: '#13160E', W: '#78350F', B: '#A16207', G: '#22C55E', Y: '#FBBF24' },
    rows: [
      '.........OOOO...',
      '........OGGGGO..',
      '.......OGBBBBGO.',
      '......OBBYYYYBO.',
      '.....OWWBBBBWWO.',
      '....OWWWGGGGWWWO',
      '....OWWWWWWWWWO.',
      '.....OWWWWWWWO..',
      '....OWBWWOOOO...',
      '...OWBWO........',
      '..OWBWO.........',
      '.OYYWO..........',
      '.OOOO...........',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_leek_lance: {
    palette: { O: '#0D1712', L: '#4ADE80', D: '#15803D', S: '#E2E8F0', G: '#D4A24C' },
    rows: [
      '.............OO.',
      '............OSSO',
      '...........OSSSO',
      '..........OSSDO.',
      '.........OGGDO..',
      '........OLLLO...',
      '.......OLLDO....',
      '......OLLDO.....',
      '.....OLLDO......',
      '....OLLDO.......',
      '...OLLDO........',
      '..OGGDO.........',
      '.OGGDO..........',
      '.OOOO...........',
      '................',
      '................',
    ],
  },
  item_raid_chancton_crown: {
    palette: { O: '#14111D', G: '#D4A24C', Y: '#FEF08A', P: '#C084FC', S: '#94A3B8' },
    rows: [
      '................',
      '..OO...OO...OO..',
      '.OGYO.OGYO.OGYO.',
      '.OGGOOGGGGOOGGO.',
      '.OGGGGGGGGGGGGO.',
      '.OGPGGGGGGGGPGO.',
      '.OGGGGGPPGGGGGO.',
      '.OYYYYYYYYYYYYO.',
      '.OSSSSSSSSSSSSO.',
      '.OOOOOOOOOOOOOO.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_wealden_plate: {
    palette: { O: '#111318', I: '#475569', H: '#CBD5E1', G: '#D4A24C', F: '#EF4444' },
    rows: [
      '..OOOO....OOOO..',
      '.OGGGGOOOOGGGGO.',
      '.OIIIIIIIIIIIIO.',
      '.OIHHGGGGGGHHIO.',
      '.OIIGFFFFFFGIIO.',
      '.OIIGFYYYYFGIIO.',
      '..OIGFFFFFFGIO..',
      '..OIIIGGGGIIIO..',
      '..OIIIIIIIIIIO..',
      '..OGGGGGGGGGGO..',
      '..OIIIIIIIIIIO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_pendragon_focus: {
    palette: { O: '#130E1A', R: '#EF4444', W: '#E2E8F0', G: '#FBBF24', B: '#38BDF8' },
    rows: [
      '......OOOO......',
      '....OOGGGGOO....',
      '...ORRGYYGWWO...',
      '..ORRBBBBBBWWO..',
      '..OROBWWWWBOWO..',
      '..OROBWGGWBOWO..',
      '..ORRBBBBBBWWO..',
      '...ORRGYYGWWO...',
      '....OOGGGGOO....',
      '.....OGGGGO.....',
      '......OGGO......',
      '......OGGO......',
      '.....OOGGOO.....',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
  },
  item_raid_wyrmscale_greaves: {
    palette: { O: '#160B0D', R: '#DC2626', D: '#7F1D1D', G: '#FBBF24', E: '#22C55E' },
    rows: [
      '.OOOOOOOOOOOOOO.',
      '.OGGGGGEEGGGGGO.',
      '..OOOOOOOOOOOO..',
      '.ORRRDRRRRDRRRO.',
      '.ORRDOOOOOODRRO.',
      '..OGEOO..OOGEO..',
      '..ORRDO..ODRRO..',
      '..ORRDO..ODRRO..',
      '..OGEOO..OOGEO..',
      '..ORRDO..ODRRO..',
      '..ODDD0..0DDDO..'.replaceAll('0', 'O'),
      '..OOOO....OOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_chalk_treads: {
    palette: { O: '#14171A', W: '#F8FAFC', S: '#94A3B8', G: '#D4A24C', B: '#38BDF8' },
    rows: [
      '................',
      '.OOOOOO..OOOOOO.',
      '.OBWWWO..OBWWWO.',
      '..OWWSO...OWWSO.',
      '..OGWSO...OGWSO.',
      '..OWWSOO.OWWSOO.',
      '..OWWSSSOOWWSSSO',
      '.OOWWWWWWWWWWWWO',
      '.OGGGGGGGGGGGGGO',
      '..OOOOOO..OOOOOO',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_weapon_firepike: {
    palette: { O: '#120C08', S: '#E2E8F0', I: '#94A3B8', F: '#F97316', Y: '#FEF08A', G: '#D4A24C', W: '#78350F' },
    rows: [
      '...........OOO..',
      '..........OYYFO.',
      '.........OFYYFFO',
      '........OFFSSFFO',
      '........OISSSFO.',
      '.......OOGGIIOO.',
      '.......OGWWGGO..',
      '......OOWWO.OO..',
      '.....OOWWO......',
      '....OOWWO.......',
      '...OOWWO........',
      '..OOWWO.........',
      '.OOGWO..........',
      'OGGGO...........',
      'OOOO............',
      '................',
    ],
  },
  item_torch: {
    palette: { O: '#140D08', Y: '#FEF9C3', F: '#F97316', R: '#EA580C', G: '#D4A24C', W: '#78350F', D: '#451A03' },
    rows: [
      '........OOO.....',
      '.......OYYFO....',
      '......OFYYFFO...',
      '.....ORFYFFRO...',
      '.....ORRFFRRO...',
      '......OOGGOO....',
      '......OGWWGO....',
      '......ODWWDO....',
      '.....OOWWDO.....',
      '.....OWWDO......',
      '....OOWWO.......',
      '....OWWDO.......',
      '...OOWWO........',
      '...OGGDO........',
      '...OOOO.........',
      '................',
    ],
  },
  item_view_potion: {
    palette: { O: '#0A121C', W: '#FFFFFF', C: '#38BDF8', B: '#0284C7', Y: '#FEF08A', G: '#D4A24C' },
    rows: [
      '......OOOO......',
      '.....OGYYGO.....',
      '......OWWO......',
      '.....OOWWOO.....',
      '....OWCCCCWO....',
      '...OWCCYYCCWO...',
      '..OWCCYYYYCCWO..',
      '..OBCCCYYCCCBO..',
      '..OBCCCCCCCCBO..',
      '...OBBBBBBBBO...',
      '...OOBBBBBBOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_cleansing_potion: {
    palette: { O: '#0B1614', W: '#FFFFFF', M: '#6EE7B7', E: '#10B981', T: '#2DD4BF', G: '#E2E8F0' },
    rows: [
      '......OOOO......',
      '.....OGWWGO.....',
      '......OWWO......',
      '.....OOWWOO.....',
      '....OWMMMMWO....',
      '...OWMMWWMMWO...',
      '..OWMWWWWWWMVO..'.replaceAll('V', 'W'),
      '..OTMMWWWWMMTO..',
      '..OTEEMWWMEETO..',
      '...OEEEEEEEEO...',
      '...OOEEEEEEOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_boss_rune: {
    palette: { O: '#14090C', S: '#475569', D: '#1E293B', R: '#EF4444', Y: '#FCA5A5', G: '#D4A24C' },
    rows: [
      '...OO......OO...',
      '..OGGOOOOOOGGO..',
      '.OGSSSSSSSSSSGO.',
      '.OSSRROOOORRSSO.',
      '.OSRYYRRRRYYRSO.',
      '.OSRROSRRSOORSO.',
      '.OSSSSRYYRSSSSO.',
      '.OSSSSRYYRSSSSO.',
      '.OSDDDRRRRDDDSO.',
      '.OSDDDOOOODDDSO.',
      '.OGDDDDDDDDDDGO.',
      '..OGGGGGGGGGGO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
    ],
  },
  item_raid_rune: {
    palette: { O: '#120E1A', P: '#7E22CE', V: '#C084FC', G: '#FBBF24', Y: '#FEF08A', C: '#38BDF8' },
    rows: [
      '....OOOOOOOO....',
      '..OOGGGGGGGGOO..',
      '.OGGPPPPPPPPGGO.',
      '.OGPVVVCCVVVPGO.',
      '.OGPVCCYYCCVPGO.',
      '.OGPVCYYYYCVPGO.',
      '.OGPVCCYYCCVPGO.',
      '.OGPVVVCCVVVPGO.',
      '.OGGPPPPPPPPGGO.',
      '..OOGGGGGGGGOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_treasure_chest: {
    palette: {
      O: '#0B0B10',
      W: '#7C4521',
      L: '#A86736',
      D: '#4A2811',
      G: '#D4A24C',
      Y: '#FEF08A',
      R: '#EF4444',
      S: '#FFFFFF',
    },
    rows: [
      '................',
      '..OOOOOOOOOOOO..',
      '.OGGLLLLLLLLGGO.',
      '.OGYWWWWWWWWYGO.',
      '.OGGLLLLLLLLGGO.',
      '.OGGWWWWWWWWGGO.',
      '.OOOOOOOOOOOOOO.',
      '.OGWDDGYYGDDWGO.',
      '.OGWDDGRRGDDWGO.',
      '.OGWDDGYYGDDWGO.',
      '.OGWDDDDDDDDWGO.',
      '.OGGDDDDDDDDGGO.',
      '..OOGGGGGGGGOO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
    ],
  },
  item_health_potion: {
    palette: { O: '#0E0B10', G: '#94A3B8', R: '#EF4444', H: '#FCA5A5', C: '#B45309' },
    rows: [
      '......OOOO......',
      '......OCCO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '....OOGGGGOO....',
      '...OORRRRRROO...',
      '..ORRHHRRRRRO...',
      '..ORRRRRRRRRRO..',
      '..ORRRRRRRRRRO..',
      '...OORRRRRROO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_mana_potion: {
    palette: { O: '#0E0B10', G: '#94A3B8', B: '#3B82F6', H: '#BAE6FD', C: '#B45309' },
    rows: [
      '......OOOO......',
      '......OCCO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '....OOGGGGOO....',
      '...OOBBBBBBOO...',
      '..OBBHHBBBBBO...',
      '..OBBBBBBBBBBO..',
      '..OBBBBBBBBBBO..',
      '...OOBBBBBBOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_energy_potion: {
    palette: { O: '#0E0B10', G: '#94A3B8', E: '#10B981', H: '#A7F3D0', C: '#B45309' },
    rows: [
      '......OOOO......',
      '......OCCO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '....OOGGGGOO....',
      '...OOEEEEEEOO...',
      '..OEEHHEEEEEO...',
      '..OEEEEEEEEEEO..',
      '..OEEEEEEEEEEO..',
      '...OOEEEEEEOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t6_starforged_circlet: {
    palette: { O: '#0B0E14', G: '#D4A24C', Y: '#FEF08A', B: '#38BDF8' },
    rows: [
      '................',
      '.......OO.......',
      '...OO.OYYO.OO...',
      '..OBBOOGGOOBBO..',
      '..OGGGGGGGGGGO..',
      '..OGYGGGGGGYGO..',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t7_wyrmcrest_horns: {
    palette: { O: '#0B0E14', G: '#D4A24C', R: '#EF4444', Y: '#FEF08A' },
    rows: [
      '.OO..........OO.',
      '.OROO......OORO.',
      '..ORRO.OO.ORRO..',
      '...OGGOYYOGGO...',
      '...OGGGGGGGGO...',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t8_forge_laurel: {
    palette: { O: '#0B0E14', G: '#F59E0B', Y: '#FDE047', F: '#EA580C' },
    rows: [
      '................',
      '..OOO..OO..OOO..',
      '.OYYO.OFFO.OYYO.',
      '.OGGOOOOOOOGGGO.',
      '..OGGGGGGGGGGO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t9_chancton_antlers: {
    palette: { O: '#0B0E14', W: '#F8FAFC', S: '#CBD5E1', T: '#2DD4BF' },
    rows: [
      '.OO..........OO.',
      '.OWO.OO..OO.OWO.',
      '..OWOOWOOWOOWO..',
      '...OSSOTTOSSO...',
      '....OTTTTTTO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t10_pendragon_crown: {
    palette: { O: '#0B0E14', G: '#F59E0B', Y: '#FEF08A', R: '#DC2626', B: '#38BDF8' },
    rows: [
      '..OO..OOOO..OO..',
      '.OYYO.OYYO.OYYO.',
      '.OGGOOGGGGOOGGO.',
      '.ORGGGGGGGGGBGO.',
      '.OGGGGGGGGGGGGO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_t10_gaia_halo: {
    palette: { O: '#0B0E14', Y: '#FEF08A', E: '#34D399', B: '#38BDF8' },
    rows: [
      '....OOOOOOOO....',
      '..OOYYYYYYYYOO..',
      '.OYYOEEEEEEOYYO.',
      '.OYOEBBBBBBEOYO.',
      '..OOEEEEEEEEOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_card_crest: {
    palette: { O: '#0B0E14', G: '#FBBF24', Y: '#FEF08A', E: '#10B981' },
    rows: [
      '......OOOO......',
      '.....OYYYYO.....',
      '...OOEGGEEGOO...',
      '..OEEGGGGGGEEO..',
      '..OGGGGGGGGGGO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_crimson_beret: {
    palette: { O: '#0B0E14', R: '#DC2626', P: '#FCA5A5', W: '#F8FAFC' },
    rows: [
      '...OOOOOOOOOO...',
      '..ORRRPPPPPRWO..',
      '.ORRRRRRRRRRWWO.',
      '.ORRRRRRRRRRRRO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_jade_plume: {
    palette: { O: '#0B0E14', T: '#2DD4BF', E: '#10B981', G: '#D4A24C', Y: '#FEF08A' },
    rows: [
      '..OO..OOOO..OO..',
      '.OTTO.OYYO.OEEO.',
      '.OTTEOGGGGOEEEO.',
      '..OOGGGGGGGGOO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_scarab_circlet: {
    palette: { O: '#0B0E14', G: '#F59E0B', B: '#0284C7', C: '#7DD3FC' },
    rows: [
      '.....OOOOOO.....',
      '....OBCCCCBO....',
      '..OOGBBBBBBGOO..',
      '.OGGGGGGGGGGGGO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_tengu_crest: {
    palette: { O: '#0B0E14', R: '#EF4444', G: '#F59E0B', Y: '#FEF08A' },
    rows: [
      '.OOO........OOO.',
      '.ORRO.OOOO.ORRO.',
      '..ORROGYYGORRO..',
      '..OGGGGGGGGGGO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_crown_duelist_astral_tiara: {
    palette: { O: '#0B0E14', A: '#EA580C', Y: '#FEF08A', B: '#38BDF8', P: '#C084FC' },
    rows: [
      '...OO..OO..OO...',
      '..OBBOYYYYOPPO..',
      '.OAAAAGGGGGGAAO.',
      '.OAAAAAAAAAAAOO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_greece_kopis: {
    palette: { O: '#0B0E14', B: '#D97706', G: '#FDE047', M: '#CBD5E1' },
    rows: [
      '..........OOO...',
      '.........OGBBO..',
      '........OMMBO...',
      '.......OMMBO....',
      '......OMMBO.....',
      '.....OMMBO......',
      '....OGBBO.......',
      '...OBBO.........',
      '..OBBO..........',
      '.OOO............',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_greece_keraunos_staff: {
    palette: { O: '#0B0E14', G: '#F59E0B', Y: '#FEF08A', C: '#38BDF8', W: '#ECFEFF' },
    rows: [
      '.......OCCO.....',
      '......OCWWCO....',
      '.....OGGYYGGO...',
      '......OGGGGG....',
      '.......OGGO.....',
      '......OGGO......',
      '.....OGGO.......',
      '....OGGO........',
      '...OGGO.........',
      '..OGGO..........',
      '..OOO...........',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_rome_eagle_scutum: {
    palette: { O: '#0B0E14', R: '#B91C1C', G: '#F59E0B', Y: '#FEF08A' },
    rows: [
      '...OOOOOOOOOO...',
      '..ORRRRRRRRRRO..',
      '..ORGGGGGGGGRO..',
      '..ORGYYYYYYGRO..',
      '..ORGGYYYYGGRO..',
      '..ORRGGGGGGGRO..',
      '..ORRRRRRRRRRO..',
      '..ORRRRRRRRRRO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  item_greece_laurel_circlet: {
    palette: { O: '#0B0E14', G: '#D97706', Y: '#FDE047', C: '#2DD4BF' },
    rows: [
      '................',
      '..OO........OO..',
      '.OYYO......OYYO.',
      '.OGGYO....OYGGO.',
      '..OGGGOCCOGGGO..',
      '...OOGGCCGGOO...',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  blood_mage_t10_count: {
    palette: { O: '#14151B', A: '#DC2626', C: '#CBD5E1', W: '#E6E4F0' },
    rows: ['OOOO', 'OACO', 'OWWO', 'OOOO'],
  },
  ...(Object.fromEntries(
    SPECIALISATION_SVG_SPRITE_KEYS.map((specKey) => {
      const def = CUSTOM_SVG_SPRITES[specKey];
      return [
        specKey,
        {
          palette: { O: '#14151B', A: def.accentHex, C: def.secondaryHex },
          rows: ['OOOO', 'OACO', 'OCAO', 'OOOO'],
        },
      ];
    })
  ) as unknown as Record<typeof SPECIALISATION_SVG_SPRITE_KEYS[number], SpriteDef>),
};

const BASE_PIXEL_SPRITES = Object.fromEntries(
  Object.entries(BASE_PIXEL_SPRITES_RAW).map(([key, def]) => {
    // 24x24 sprites are already upgraded in GROUNDED_24_SPRITES; upgrade 16x16 items & relics here
    if (def.rows.length <= 16 && def.rows.length > 4) {
      return [key, upgradeSpriteTo16Bit(def, { isHumanoid: false })];
    }
    return [key, def];
  })
) as Record<BaseSpriteKey, SpriteDef>;

const HD_TO_FALLBACK_PIXEL_KEY: Record<string, string> = {
  frost_wolf_beast: 'uluru_dreamtime_dingo',
  war_boar_beast: 'hercynian_boar_boss',
  root_drake_beast: 'nidhogg_root_wyrmling',
  cairn_hound_beast: 'uluru_dreamtime_dingo',
  shuck_phantom_hound: 'uluru_dreamtime_dingo',
  polar_spirit_bear: 'torngarsuk_boss',
  savanna_crowned_lion: 'apedemak_boss',
  bronze_spotted_lynx: 'jaguar_stalker',
  wild_briar_boar: 'hercynian_boar_boss',
  iron_muskox_beast: 'minotaur_raider',
  skeleton_barrow_wight: 'glacier_wight',
  shadow_death_bat: 'camazotz_boss',
  triton_merfolk_warrior: 'astral_naga',
  abyssal_sea_siren: 'astral_naga',
  abyssal_trench_kraken: 'billabong_bunyip',
  river_kappa_grappler: 'billabong_bunyip',
  giant_flood_toad: 'billabong_bunyip',
  abyssal_sea_serpent: 'amaru_cloud_serpent',
  crimson_adder_wyvern: 'nidhogg_root_wyrmling',
  golden_weaver_arachnid: 'impundulu_storm_bird',
  moon_drum_tanuki: 'kitsune_shrine_spirit',
  storm_raven_raptor: 'impundulu_storm_bird',
  cassowary_jungle_bird: 'garuda_solar_raptor',
  will_o_wisp_spirit: 'nazca_geoglyph_wisp',
  hooded_grove_druid: 'druidic_wicker_stalker',
  jade_long_dragon: 'amaru_cloud_serpent',
  mountain_snow_yeti: 'yowie_red_ridge_titan',
  wind_gale_spirit: 'yamato_tengu_duelist',
  steppe_mounted_outrider: 'scythian_gilded_cataphract',
  ancient_temple_oracle: 'gorgon_aegean_petrifier',
  carpathian_vampire_stalker: 'glacier_wight',
  wallachian_strigoi_knight: 'varangian_silver_guard',
  koschei_deathless_lich: 'glacier_wight',
  baba_yaga_crone: 'druidic_wicker_stalker',
  boyar_iron_halberdier: 'varangian_silver_guard',
  varangian_rus_guard: 'varangian_silver_guard',
  cossack_sabre_duelist: 'scythian_gilded_cataphract',
  nosferatu_crypt_fiend: 'shadow_death_bat',
  vodyanoi_swamp_demon: 'billabong_bunyip',
  alkonost_bird_maiden: 'valkyrie_shieldmaiden',
  frost_rusalka_maiden: 'valkyrie_shieldmaiden',
};

const EXPANDED_PIXEL_SPRITES = {} as Record<ExpandedMobSpriteKey, SpriteDef>;
for (const mob of EXPANDED_MOBS) {
  const fallbackKey = HD_TO_FALLBACK_PIXEL_KEY[mob.baseSprite] ?? mob.baseSprite;
  const rawBase = RAW_BASE_MOBS_24[fallbackKey] ?? RAW_BASE_MOBS_24.standing_stone_warden;
  const withPalette: SpriteDef = {
    palette: { ...rawBase.palette, ...mob.palette },
    rows: rawBase.rows,
  };
  const withWeapon = applySpecialtyWeaponOverlay(withPalette, mob.id);
  const refined = groundSprite24(refineHumanoidHeadBodySeparation(withWeapon, mob.baseSprite));
  EXPANDED_PIXEL_SPRITES[mob.id as ExpandedMobSpriteKey] = upgradeSpriteTo16Bit(refined, {
    isHumanoid: !NON_HUMANOIDS.has(mob.baseSprite) && !NON_HUMANOIDS.has(mob.id),
    neckRow: HUMANOID_NECK_ROW[mob.id] ?? HUMANOID_NECK_ROW[mob.baseSprite],
  });
}

export const PIXEL_SPRITES: Record<SpriteKey, SpriteDef> = {
  ...BASE_PIXEL_SPRITES,
  ...EXPANDED_PIXEL_SPRITES,
  // HD-first beast & spirit summon keys (rendered directly via hdMobSprites.ts)
  cairn_hound_beast: EXPANDED_PIXEL_SPRITES.caerleon_cairn_hound,
  shuck_phantom_hound: EXPANDED_PIXEL_SPRITES.black_shuck_phantom,
  frost_wolf_beast: BASE_PIXEL_SPRITES.fenrir_boss,
  war_boar_beast: BASE_PIXEL_SPRITES.hercynian_boar_boss,
  wild_briar_boar: BASE_PIXEL_SPRITES.hercynian_boar_boss,
  will_o_wisp_spirit: EXPANDED_PIXEL_SPRITES.dartmoor_bog_wisp,
  root_drake_beast: BASE_PIXEL_SPRITES.nidhogg_root_wyrmling,
  raid_t5_minotaur_knossos: BASE_PIXEL_SPRITES.minotaur_raider,
  raid_t5_bunyip_billabong: BASE_PIXEL_SPRITES.billabong_bunyip,
  raid_t9_valkyrie_freyja: BASE_PIXEL_SPRITES.valkyrie_shieldmaiden,
  raid_t10_odin_allfather: BASE_PIXEL_SPRITES.bronze_colossus,
  raid_t10_huitzilopochtli: BASE_PIXEL_SPRITES.jaguar_avatar,
  erlking_boss: BASE_PIXEL_SPRITES.leshy_hercynian_stalker,
  prague_golem_boss: BASE_PIXEL_SPRITES.clay_golem,
  lusca_caribbean_boss: BASE_PIXEL_SPRITES.billabong_bunyip,
  guabancex_boss: BASE_PIXEL_SPRITES.astral_naga,
  supay_andean_boss: BASE_PIXEL_SPRITES.chernobog_boss,
  // HD-first Midwinter Snowman & Yule Goliath 5-weapon keys (rendered directly via midwinterSnowmanSprites.ts)
  yule_goliath: BASE_PIXEL_SPRITES.torngarsuk_boss,
  rime_bruiser: BASE_PIXEL_SPRITES.glacier_wight,
  item_yule_runed_greatsword: BASE_PIXEL_SPRITES.item_orn_tezcat_mirror_blade,
  item_glacial_craghammer: BASE_PIXEL_SPRITES.item_raid_royal_oak_club,
  item_yule_rimefang_daggers: BASE_PIXEL_SPRITES.item_orn_scorpion_stiletto,
  item_hearth_shard_staff: BASE_PIXEL_SPRITES.item_orn_brahmanda_scepter,
  item_yule_ember_battleaxe: BASE_PIXEL_SPRITES.item_orn_crimson_labrys,
  item_packed_rime_core: BASE_PIXEL_SPRITES.item_orn_obsidian_heart_vessel,
  item_charred_coal_ember: BASE_PIXEL_SPRITES.item_orn_obsidian_heart_vessel,
  item_frost_bound_birch_twig: BASE_PIXEL_SPRITES.item_orn_brahmanda_scepter,
  item_yule_goliath_trophy: BASE_PIXEL_SPRITES.item_orn_obsidian_heart_vessel,
  peddler_highland_ranger: {
    ...BASE_PIXEL_SPRITES.greece_nemean_champion,
    palette: {
      ...BASE_PIXEL_SPRITES.greece_nemean_champion.palette,
      R: '#991B1B',
      P: '#F87171',
      G: '#15803D',
      Y: '#86EFAC',
      B: '#5C3A21',
    },
  },
  peddler_valkyrie_skald: {
    ...BASE_PIXEL_SPRITES.greece_athenian_strategos,
    palette: {
      ...BASE_PIXEL_SPRITES.greece_athenian_strategos.palette,
      C: '#38BDF8',
      G: '#CBD5E1',
      Y: '#E2E8F0',
      B: '#1E293B',
    },
  },
  peddler_alpine_templar: {
    ...BASE_PIXEL_SPRITES.greece_spartan_hoplite,
    palette: {
      ...BASE_PIXEL_SPRITES.greece_spartan_hoplite.palette,
      G: '#CBD5E1',
      Y: '#FEF08A',
      R: '#B91C1C',
      B: '#475569',
    },
  },
  peddler_venetian_masquerade: {
    ...BASE_PIXEL_SPRITES.greece_delphic_oracle,
    palette: {
      ...BASE_PIXEL_SPRITES.greece_delphic_oracle.palette,
      C: '#BE123C',
      T: '#FDA4AF',
      W: '#FDE047',
      G: '#F59E0B',
    },
  },
  peddler_wallachian_voivode: {
    ...BASE_PIXEL_SPRITES.greece_spartan_hoplite,
    palette: {
      ...BASE_PIXEL_SPRITES.greece_spartan_hoplite.palette,
      G: '#27272A',
      Y: '#E2E8F0',
      R: '#7F1D1D',
      P: '#EF4444',
      B: '#09090B',
    },
  },
};

interface SpriteAccentMeta {
  primary: string;
  secondary: string;
  motes: { rx: number; ry: number; cross: boolean; useSecondary: boolean }[];
}

const SPRITE_ACCENT_CACHE = new Map<SpriteKey, SpriteAccentMeta>();

function hexToRgbaTuple(hex: string): [number, number, number] | null {
  if (!hex || hex[0] !== '#' || hex.length !== 7) return null;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function getSpriteAccentMeta(key: SpriteKey, sprite: SpriteDef): SpriteAccentMeta {
  const cached = SPRITE_ACCENT_CACHE.get(key);
  if (cached) return cached;

  let bestChroma = -1;
  let primary = '#FBBF24';
  let bestBright = -1;
  let secondary = '#FEF08A';

  for (const hex of Object.values(sprite.palette)) {
    const rgb = hexToRgbaTuple(hex);
    if (!rgb) continue;
    const [r, g, b] = rgb;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum > 45 && lum < 245 && chroma > bestChroma) {
      bestChroma = chroma;
      primary = hex;
    }
    if (lum > bestBright && lum > 155) {
      bestBright = lum;
      secondary = hex;
    }
  }

  // Deterministic pseudo-random anchor hash per sprite key so glints frame weapons, crests & shoulders cleanly
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextRand = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) / 4294967296;
  };

  // Place 6 balanced perimeter sparkle anchors in normalized [0..1] sprite coordinates
  const perimeterBands: [number, number][] = [
    [0.14, 0.24],
    [0.84, 0.22],
    [0.10, 0.56],
    [0.88, 0.52],
    [0.20, 0.80],
    [0.82, 0.78],
  ];

  const motes = perimeterBands.map(([bx, by], idx) => ({
    rx: Math.max(0.06, Math.min(0.94, bx + (nextRand() - 0.5) * 0.09)),
    ry: Math.max(0.08, Math.min(0.90, by + (nextRand() - 0.5) * 0.09)),
    cross: idx === 0 || idx === 1 || idx === 3,
    useSecondary: idx % 2 === 1,
  }));

  const meta: SpriteAccentMeta = { primary, secondary, motes };
  SPRITE_ACCENT_CACHE.set(key, meta);
  return meta;
}

function drawPixelAura(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bSize: number,
  accentHex: string
) {
  const rgb = hexToRgbaTuple(accentHex) ?? [212, 162, 76];
  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.54;
  const radius = Math.max(8, bSize * 0.46);

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, Math.max(2, radius * 0.14), cx, cy, radius);
  grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.24)`);
  grad.addColorStop(0.65, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.08)`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPixelSparkles(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  sprite: SpriteDef,
  bx: number,
  by: number,
  bSize: number
) {
  const meta = getSpriteAccentMeta(key, sprite);
  const unit = Math.max(1, Math.round(bSize / 26));

  ctx.save();
  for (let i = 0; i < meta.motes.length; i++) {
    const m = meta.motes[i];
    const px = Math.round(bx + m.rx * bSize);
    const py = Math.round(by + m.ry * bSize);
    ctx.fillStyle = m.useSecondary ? meta.secondary : meta.primary;
    ctx.globalAlpha = m.cross ? 0.92 : 0.82;

    if (m.cross && bSize >= 40) {
      // Crisp 64-bit '+' sparkle glint
      ctx.fillRect(px - unit, py, unit * 3, unit);
      ctx.fillRect(px, py - unit, unit, unit * 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.95;
      ctx.fillRect(px, py, unit, unit);
    } else {
      ctx.fillRect(px, py, unit, unit);
    }
  }
  ctx.restore();
}

export interface DrawPixelSpriteOptions {
  showAura?: boolean;
  showSparkles?: boolean;
  ascensionId?: ClassAscensionId | null;
  druidForm?: DruidFormId | null;
  hpRatio?: number;
  spiritBladesCount?: number;
  reaveChargePct?: number;
  vfxQuality?: VfxQuality;
  vfxTimeMs?: number;
}

const BASE_ARCHETYPE_PIXEL_KEYS = new Set<string>([
  'warrior',
  'mage',
  'rogue',
  'warden',
  'blood_mage',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'exorcist',
  'skald',
]);

function resolveEffectivePixelSpriteKey(
  key: SpriteKey | AscensionSpriteKey,
  resolvedAscId: ClassAscensionId | null,
  resolvedDruidForm: DruidFormId | null,
  isItemKey: boolean
): SpriteKey | AscensionSpriteKey {
  if (!resolvedAscId || isItemKey) return key;
  const keyStr = String(key);
  if (BASE_ARCHETYPE_PIXEL_KEYS.has(keyStr) || keyStr.startsWith('asc_')) {
    return getAscensionSpriteKey(resolvedAscId, resolvedDruidForm);
  }
  return key;
}

export function clearHeroSpriteAccentCache(keys?: string[]): void {
  if (!keys || keys.length === 0) {
    SPRITE_ACCENT_CACHE.clear();
    return;
  }
  for (const k of keys) {
    SPRITE_ACCENT_CACHE.delete(k as SpriteKey);
  }
}

export function drawPixelSpriteBackAuras(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey | AscensionSpriteKey,
  x: number,
  y: number,
  size: number,
  crownAccessory?: CrownAccessoryId,
  options?: DrawPixelSpriteOptions
) {
  const isItemKey = key.startsWith('item_') || isHdItemSpriteKey(key);
  const parsedFromKey = !isItemKey ? parseAscensionFromSpriteKey(key) : null;
  const resolvedAscId = !isItemKey
    ? (options?.ascensionId ?? parsedFromKey?.ascensionId ?? null)
    : null;
  const resolvedDruidForm = !isItemKey
    ? (options?.druidForm ?? parsedFromKey?.druidForm ?? null)
    : null;
  const effectiveKey = resolveEffectivePixelSpriteKey(
    key,
    resolvedAscId,
    resolvedDruidForm,
    isItemKey
  );

  const sprite = PIXEL_SPRITES[effectiveKey as SpriteKey] ?? PIXEL_SPRITES[key as SpriteKey];
  const bx = Math.round(x);
  const by = Math.round(y);
  const bSize = Math.round(size);

  if (options?.showAura && bSize >= 32 && sprite) {
    const accentKey = (effectiveKey in PIXEL_SPRITES ? effectiveKey : key) as SpriteKey;
    const meta = getSpriteAccentMeta(accentKey, sprite);
    drawPixelAura(ctx, bx, by, bSize, meta.primary);
  }

  const hasBackVfxAura =
    Boolean(crownAccessory) &&
    crownAccessory !== 'none' &&
    !isItemKey;

  if (hasBackVfxAura) {
    drawCharacterBackVfxAura(
      ctx,
      crownAccessory,
      bx,
      by,
      bSize,
      options?.vfxTimeMs,
      options?.vfxQuality ?? 'high'
    );
  }
}

export function drawPixelSpriteFrontAuras(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey | AscensionSpriteKey,
  x: number,
  y: number,
  size: number,
  crownAccessory?: CrownAccessoryId,
  options?: DrawPixelSpriteOptions
) {
  const isItemKey = key.startsWith('item_') || isHdItemSpriteKey(key);
  if (isItemKey || !crownAccessory || crownAccessory === 'none') return;
  const bx = Math.round(x);
  const by = Math.round(y);
  const bSize = Math.round(size);
  drawCharacterFrontVfxAura(
    ctx,
    crownAccessory,
    bx,
    by,
    bSize,
    options?.vfxTimeMs,
    options?.vfxQuality ?? 'high'
  );
}

export function drawPixelSpriteSparkles(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey | AscensionSpriteKey,
  x: number,
  y: number,
  size: number,
  options?: DrawPixelSpriteOptions
) {
  if (options?.showSparkles !== true) return;
  const bSize = Math.round(size);
  if (bSize < 34) return;
  const isItemKey = key.startsWith('item_') || isHdItemSpriteKey(key);
  const parsedFromKey = !isItemKey ? parseAscensionFromSpriteKey(key) : null;
  const resolvedAscId = !isItemKey
    ? (options?.ascensionId ?? parsedFromKey?.ascensionId ?? null)
    : null;
  const resolvedDruidForm = !isItemKey
    ? (options?.druidForm ?? parsedFromKey?.druidForm ?? null)
    : null;
  const effectiveKey = resolveEffectivePixelSpriteKey(
    key,
    resolvedAscId,
    resolvedDruidForm,
    isItemKey
  );
  const sprite = PIXEL_SPRITES[effectiveKey as SpriteKey] ?? PIXEL_SPRITES[key as SpriteKey];
  if (!sprite) return;
  const sparkleKey = (effectiveKey in PIXEL_SPRITES ? effectiveKey : key) as SpriteKey;
  drawPixelSparkles(ctx, sparkleKey, sprite, Math.round(x), Math.round(y), bSize);
}

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey | AscensionSpriteKey,
  x: number,
  y: number,
  size: number,
  crownAccessory?: CrownAccessoryId,
  options?: DrawPixelSpriteOptions
) {
  const isItemKey = key.startsWith('item_') || isHdItemSpriteKey(key);
  const parsedFromKey = !isItemKey ? parseAscensionFromSpriteKey(key) : null;
  const resolvedAscId = !isItemKey
    ? (options?.ascensionId ?? parsedFromKey?.ascensionId ?? null)
    : null;
  const resolvedDruidForm = !isItemKey
    ? (options?.druidForm ?? parsedFromKey?.druidForm ?? null)
    : null;
  const effectiveKey = resolveEffectivePixelSpriteKey(
    key,
    resolvedAscId,
    resolvedDruidForm,
    isItemKey
  );

  const bx = Math.round(x);
  const by = Math.round(y);
  const bSize = Math.round(size);

  drawPixelSpriteBackAuras(ctx, key, bx, by, bSize, crownAccessory, options);

  const hdCanvas = getHdHeroSpriteCanvas(effectiveKey) ?? getHdItemSpriteCanvas(effectiveKey);

  if (hdCanvas) {
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hdCanvas, bx, by, bSize, bSize);
    ctx.imageSmoothingEnabled = prevSmoothing;
    drawPixelSpriteSparkles(ctx, key, bx, by, bSize, options);
    drawPixelSpriteFrontAuras(ctx, key, bx, by, bSize, crownAccessory, options);
    return;
  }

  // Legacy procedural pixel blocks are purged: display a clean subtle astral shimmer while HD sheet decodes
  if (bSize >= 8) {
    const cx = bx + bSize * 0.5;
    const cy = by + bSize * 0.5;
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      Math.max(1, bSize * 0.08),
      cx,
      cy,
      Math.max(2, bSize * 0.42)
    );
    grad.addColorStop(0, 'rgba(212, 162, 76, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, bSize * 0.42, 0, Math.PI * 2);
    ctx.fill();
    drawPixelSpriteFrontAuras(ctx, key, bx, by, bSize, crownAccessory, options);
  }
}
