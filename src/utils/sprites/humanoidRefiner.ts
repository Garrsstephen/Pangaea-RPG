import type { SpriteDef24 } from './playerSprites';
import { HUMANOID_NECK_ROW_T6_T10 } from './tier6To10Sprites';

export const NON_HUMANOIDS = new Set<string>([
  'standing_stone_warden',
  'kelpie_loch_kelpfiend',
  'tupilaq_bone_chimera',
  'nidhogg_root_wyrmling',
  'alpine_glacial_griffin',
  'chimera_boss',
  'jaguar_stalker',
  'nazca_geoglyph_wisp',
  'amaru_cloud_serpent',
  'clay_golem',
  'andean_inti_golem',
  'apep_boss',
  'impundulu_storm_bird',
  'astral_naga',
  'garuda_solar_raptor',
  'jomon_clay_dogu',
  'kitsune_shrine_spirit',
  'billabong_bunyip',
  'uluru_dreamtime_dingo',
  'yurlunggur_boss',
  'torngarsuk_boss',
  'fenrir_boss',
  'jormungandr_boss',
  'hercynian_boar_boss',
  'piasa_thunderbird_boss',
  'camazotz_boss',
  'amaru_sovereign_boss',
  'tiamat_abzu_boss',
  'nyaminyami_boss',
  'vrtra_boss',
  'yamata_orochi_boss',
  'hippocampus_boss',
  'caer_bannog_rabbit',
  'summon_world_tree_stag',
  'crimson_flail_bat',
  'raid_knucker_lyminster',
  'raid_st_leonards_wyrm',
  'raid_chanctonbury_hart',
  'raid_pendragon_twin_wyrms',
  'raid_minion_knucker_eft',
  'raid_minion_horsham_adder',
  'raid_minion_slag_hound',
  'raid_minion_ring_witch',
  'raid_minion_albion_drake',
  'frost_wolf_beast',
  'war_boar_beast',
  'root_drake_beast',
  'cairn_hound_beast',
  'shuck_phantom_hound',
  'polar_spirit_bear',
  'savanna_crowned_lion',
  'bronze_spotted_lynx',
  'wild_briar_boar',
  'iron_muskox_beast',
  'skeleton_barrow_wight',
  'shadow_death_bat',
  'triton_merfolk_warrior',
  'abyssal_sea_siren',
  'abyssal_trench_kraken',
  'river_kappa_grappler',
  'giant_flood_toad',
  'abyssal_sea_serpent',
  'crimson_adder_wyvern',
  'golden_weaver_arachnid',
  'moon_drum_tanuki',
  'storm_raven_raptor',
  'cassowary_jungle_bird',
  'will_o_wisp_spirit',
  'jade_long_dragon',
  'mountain_snow_yeti',
  'wind_gale_spirit',
  'steppe_mounted_outrider',
  'ghost_lantern_wisp',
  'ghost_spectral_knight',
  'ghost_banshee_cantor',
  'ghost_umbral_phantom',
  'ghost_void_oracle',
  'ghost_astral_sovereign',
  'ghost_shadow_hound',
  'ghost_eclipse_seraph',
  'ghost_phantom_wyrm',
  'wendigo_frost_hunger',
  'wendigo_boss',
  'black_shuck_boss',
  'soucouyant_boss',
  'popobawa_boss',
  'min_min_wraith_boss',
  'nyx_erebus_boss',
]);

// Retained for backward compatibility with any external imports
export const HUMANOID_NECK_ROW: Record<string, number> = {
  warrior_t1_conscript: 11,
  warrior_t2_hoplite: 11,
  warrior_t3_vanguard: 11,
  warrior_t4_centurion: 11,
  warrior_t5_mandate: 11,
  warrior: 11,
  mage_t1_scribe: 11,
  mage_t2_starreader: 11,
  mage_t3_hierophant: 11,
  mage_t4_invoker: 11,
  mage_t5_archon: 11,
  mage: 11,
  rogue_t1_pathfinder: 11,
  rogue_t2_jaguar: 11,
  rogue_t3_hashashin: 11,
  rogue_t4_runner: 11,
  rogue_t5_nightblade: 11,
  rogue: 11,
  warden_t1_grovekeeper: 11,
  warden_t2_beastcaller: 11,
  warden_t3_spiritbinder: 11,
  warden_t4_packlord: 11,
  warden_t5_worldtree: 11,
  warden: 11,
  gilgamesh: 11,
  jaguar_avatar: 11,
  vajra_ascendant: 11,
  jade_general: 11,
  bronze_colossus: 11,
  duat_herald: 11,
  monk: 9,
  monk_t1_initiate: 9,
  monk_t2_iron_palm: 9,
  monk_t3_jade_acolyte: 9,
  monk_t4_tempest_disciple: 9,
  monk_t5_storm_arhat: 9,
  sword_dancer: 6,
  sword_dancer_t1_initiate: 6,
  sword_dancer_t2_sand_blade: 6,
  sword_dancer_t3_cantor: 6,
  sword_dancer_t4_blade_dancer: 6,
  sword_dancer_t5_star_fencer: 6,
  ...HUMANOID_NECK_ROW_T6_T10,
};

function darkenOutlineHex(hex: string | undefined): string | undefined {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const maxLum = Math.max(r, g, b);
  if (maxLum <= 26) return '#14151B';
  // Keep outlines crisp rich dark charcoal matching classic retro tactical pixel sprites
  const scale = 22 / maxLum;
  const toHex = (n: number) => Math.max(12, Math.round(n * scale)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Normalizes the dark silhouette border color ('O') into a crisp, cohesive charcoal ink
 * without slicing or distorting hand-crafted facial, collar, beard, or armor pixels.
 */
export function refineHumanoidHeadBodySeparation(
  sprite: SpriteDef24,
  _key: string
): SpriteDef24 {
  const sharpenedPalette = { ...sprite.palette };
  if (sharpenedPalette.O) {
    sharpenedPalette.O = darkenOutlineHex(sharpenedPalette.O) ?? '#14151B';
  }
  return {
    palette: sharpenedPalette,
    rows: sprite.rows,
  };
}
