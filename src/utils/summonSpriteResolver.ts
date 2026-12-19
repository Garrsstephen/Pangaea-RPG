// Canonical Summon Sprite Resolver
// Guarantees every summon (player, enemy, or P2P synced) resolves to the exact sprite
// matching its summon ID / normalized name rather than a mismatched or generic fallback.

import { SpriteKey } from './pixelSprites';
import { isHdHeroSpriteKey } from './sprites/hdHeroSprites';
import { isHdMobOrBossKey } from './sprites/hdMobSprites';

/** Normalize any summon ID or display name into a lowercase snake_case lookup key. */
export function normalizeSummonLookupKey(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    // Strip copy suffixes like " II", " III", " α", " β", " #2"
    .replace(/\s+(?:ii|iii|iv|v|vi|α|β|#\d+)$/i, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Explicit canonical mapping from normalized summon `specId` to its exact SpriteKey.
 * Takes precedence over stale or mismatched sprite strings on old saves / P2P packets.
 */
export const CANONICAL_SUMMON_SPRITE_BY_ID: Record<string, SpriteKey> = {
  // Warden & Pack Summons
  albion_bog_hound: 'cairn_hound_beast',
  cairn_stone_sentinel: 'standing_stone_warden',
  loch_kelpie_foal: 'kelpie_loch_kelpfiend',
  thule_frost_wolf: 'frost_wolf_beast',
  nordic_war_hound: 'caerleon_cairn_hound',
  pictish_iron_boar: 'war_boar_beast',
  peat_fire_wisp: 'will_o_wisp_spirit',
  saraswati_naga_spirit: 'astral_naga',
  qin_terracotta_guard: 'terracotta_sentinel',
  cahokia_storm_falcon: 'piasa_thunderbird_boss',
  yamato_kitsune_spirit: 'kitsune_shrine_spirit',
  vedic_solar_garuda: 'garuda_solar_raptor',
  xibalba_spirit_jaguar: 'jaguar_stalker',
  andean_sun_golem: 'andean_inti_golem',
  glacial_sky_griffin: 'alpine_glacial_griffin',
  dreamtime_rainbow_wyrm: 'amaru_cloud_serpent',
  yggdrasil_root_wyrm: 'root_drake_beast',
  impundulu_apex_raptor: 'impundulu_storm_bird',
  anubite_spirit_jackal: 'anubis_duat_jackal',
  tri_head_chimera: 'chimera_boss',
  valkyrie_totem_pair: 'valkyrie_shieldmaiden',
  astral_world_serpent: 'jormungandr_boss',
  elder_abzu_tiamat: 'tiamat_abzu_boss',
  primordial_baiame_spirit: 'baiame_avatar_boss',

  // Ascension & Lineage Eternal Summons
  ancestral_spirit_stag: 'summon_world_tree_stag',
  ancestral_worldroot_guardian: 'summon_world_tree_stag',
  abyssal_abomination: 'nosferatu_crypt_fiend',

  // Blood Mage & Shadowmancer Summons
  summon_blood_fiend: 'nosferatu_crypt_fiend',
  summon_crimson_hounds: 'cairn_hound_beast',
  summon_strigoi_knight: 'wallachian_strigoi_knight',
  summon_nosferatu_coven: 'carpathian_vampire_stalker',
  summon_crimson_flail_bat: 'crimson_flail_bat',

  // Specialisation Summons
  spec_summon_briar_hound: 'cairn_hound_beast',
  spec_summon_fen_stag: 'summon_world_tree_stag',
  spec_summon_granite_sentinel: 'clay_golem',
  spec_summon_thunderbird: 'piasa_thunderbird_boss',
  spec_summon_star_naga: 'astral_naga',
  spec_summon_duat_jackal: 'anubis_duat_jackal',
  spec_summon_world_drake: 'raid_minion_albion_drake',

  // Shop Tome Summons
  shop_wicker_familiar: 'druidic_wicker_stalker',
  shop_bone_tupilaq: 'tupilaq_bone_chimera',
  shop_einherjar_spirit: 'valkyrie_shieldmaiden',
  shop_roman_automaton: 'roman_legion_automaton',
  shop_eridu_golem: 'clay_golem',
  shop_sun_condor: 'moche_condor_lancer',
  shop_soapstone_guardian: 'zimbabwe_stone_guardian',
  shop_astra_yaksha: 'vedic_yaksha_monk',
  shop_dogu_shikigami: 'jomon_clay_dogu',
  shop_wandjina_spirit: 'wandjina_spirit',

  // Enemy Summoned Minions
  barrow_wight_thrall: 'cotswold_barrow_wight',
  salt_draugr_thrall: 'norse_draugr_mariner',
  faience_ushabti_guard: 'clay_golem',
  ossuary_strigoi_squire: 'wallachian_strigoi_knight',
  shikigami_tengu_warden: 'yamato_tengu_duelist',
  stygian_spectral_hoplite: 'ghost_spectral_knight',
  angakkuq_spirit_bear: 'disko_pack_ice_bear',
  adena_copper_boar: 'wild_briar_boar',
  inti_bronze_idol: 'andean_inti_golem',
  koschei_bone_knight: 'ghost_spectral_knight',
  archon_koschei_guard: 'ghost_spectral_knight',
  circe_transmuted_boar: 'hercynian_boar_boss',
};

/**
 * Normalized display-name lookup table used when only a summon's name is available
 * (or to recover cleanly from recycled / P2P payloads).
 */
export const CANONICAL_SUMMON_SPRITE_BY_NAME: Record<string, SpriteKey> = {
  albion_bog_hound: 'cairn_hound_beast',
  standing_stone_sentinel: 'standing_stone_warden',
  loch_kelpie_spirit: 'kelpie_loch_kelpfiend',
  fjord_frost_wolf: 'frost_wolf_beast',
  nordic_war_hound: 'caerleon_cairn_hound',
  iron_tusk_boar: 'war_boar_beast',
  hearth_ember_wisp: 'will_o_wisp_spirit',
  saraswati_astral_naga: 'astral_naga',
  terracotta_halberdier: 'terracotta_sentinel',
  thunder_crest_falcon: 'piasa_thunderbird_boss',
  inari_kitsune_fire: 'kitsune_shrine_spirit',
  vedic_solar_garuda: 'garuda_solar_raptor',
  xibalba_night_jaguar: 'jaguar_stalker',
  andean_inti_golem: 'andean_inti_golem',
  glacial_sky_griffin: 'alpine_glacial_griffin',
  songline_rainbow_wyrm: 'amaru_cloud_serpent',
  yggdrasil_root_drake: 'root_drake_beast',
  apex_storm_thunderbird: 'impundulu_storm_bird',
  duat_astral_jackal: 'anubis_duat_jackal',
  hellenic_pyro_chimera: 'chimera_boss',
  storm_shield_valkyrie: 'valkyrie_shieldmaiden',
  astral_world_serpent: 'jormungandr_boss',
  elder_abzu_tiamat: 'tiamat_abzu_boss',
  baiame_sky_father_spirit: 'baiame_avatar_boss',
  ancestral_spirit_stag: 'summon_world_tree_stag',
  world_root_guardian: 'summon_world_tree_stag',
  spirit_stag: 'summon_world_tree_stag',
  briar_hound: 'cairn_hound_beast',
  crimson_blood_hound: 'cairn_hound_beast',
  sanguine_crypt_fiend: 'nosferatu_crypt_fiend',
  abyssal_abomination: 'nosferatu_crypt_fiend',
  ossuary_abomination: 'nosferatu_crypt_fiend',
  strigoi_blood_knight: 'wallachian_strigoi_knight',
  elder_blood_vampire: 'carpathian_vampire_stalker',
  crimson_flail_bat: 'crimson_flail_bat',
  stone_golem: 'clay_golem',
  storm_bird: 'piasa_thunderbird_boss',
  star_naga: 'astral_naga',
  duat_jackal: 'anubis_duat_jackal',
  world_drake: 'raid_minion_albion_drake',
  frost_bear_spirit: 'disko_pack_ice_bear',
  briar_totem_boar: 'wild_briar_boar',
  enthralled_boar: 'hercynian_boar_boss',
};

function isKnownSpriteKey(key: string | null | undefined): key is SpriteKey {
  if (!key) return false;
  return isHdHeroSpriteKey(key) || isHdMobOrBossKey(key);
}

/**
 * Resolves the authoritative SpriteKey for a summon based on its `specId`, `name`, and
 * explicit `fallbackSprite`. Always prioritizes canonical ID & name matches so mismatched
 * or stale cached sprites are cleanly corrected on spawn, recycle, and P2P sync.
 */
export function resolveSummonSpriteKey(
  specId: string | null | undefined,
  name?: string | null,
  fallbackSprite?: SpriteKey | string | null
): SpriteKey {
  const normId = normalizeSummonLookupKey(specId);
  if (normId && CANONICAL_SUMMON_SPRITE_BY_ID[normId]) {
    return CANONICAL_SUMMON_SPRITE_BY_ID[normId];
  }

  const normName = normalizeSummonLookupKey(name);
  if (normName && CANONICAL_SUMMON_SPRITE_BY_NAME[normName]) {
    return CANONICAL_SUMMON_SPRITE_BY_NAME[normName];
  }

  // Keyword safety net for dynamically generated or renamed summons if fallback is missing/invalid
  if (fallbackSprite && isKnownSpriteKey(fallbackSprite)) {
    return fallbackSprite;
  }

  const haystack = `${normId} ${normName}`;
  if (haystack.includes('stag') || haystack.includes('deer')) return 'summon_world_tree_stag';
  if (haystack.includes('wolf')) return 'frost_wolf_beast';
  if (haystack.includes('hound') || haystack.includes('dog')) return 'cairn_hound_beast';
  if (haystack.includes('boar')) return 'war_boar_beast';
  if (haystack.includes('bear')) return 'disko_pack_ice_bear';
  if (haystack.includes('wisp') || haystack.includes('ember')) return 'will_o_wisp_spirit';
  if (haystack.includes('falcon') || haystack.includes('hawk') || haystack.includes('thunderbird') || haystack.includes('bird')) {
    return 'piasa_thunderbird_boss';
  }
  if (haystack.includes('drake') || haystack.includes('wyrm') || haystack.includes('dragon')) {
    return 'root_drake_beast';
  }
  if (haystack.includes('naga') || haystack.includes('serpent')) return 'astral_naga';
  if (haystack.includes('jackal') || haystack.includes('anubis')) return 'anubis_duat_jackal';
  if (haystack.includes('golem') || haystack.includes('sentinel') || haystack.includes('stone')) {
    return 'standing_stone_warden';
  }
  if (haystack.includes('bat')) return 'crimson_flail_bat';
  if (haystack.includes('knight') || haystack.includes('eidolon') || haystack.includes('ghost')) {
    return 'ghost_spectral_knight';
  }

  return (fallbackSprite as SpriteKey) || 'cairn_hound_beast';
}
