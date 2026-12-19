import { EXPANDED_MOBS } from '../../data/expandedBestiary';
import { getAscensionSpriteKey } from '../../data/ascensionData';
import type { ClassAscensionId, DruidFormId } from '../../types/game';

/**
 * Sprite keys whose source artwork naturally faces LEFT instead of RIGHT.
 * All other combat sprites in Pangaea RPG natively face RIGHT (or front-right).
 *
 * Combat convention:
 * - Left side (Hero, Co-op Ally, Player Pet, Player Summons) must face RIGHT -> flip only left-facing native art.
 * - Right side (Enemies, Bosses, Immortals, Enemy Pets, Enemy Summons) must face LEFT -> flip right-facing native art.
 */
const BASE_LEFT_FACING_SPRITES: readonly string[] = [
  // npc_and_minion_sheet_1795793609599.webp
  'raid_minion_horsham_adder', // Xibalba Obsidian Viper (slot 2)
  'raid_minion_ring_witch', // Ammit Soul-Devourer (slot 4)
  // sheet_shadowmancer_ghosts_1795874284729.webp
  'ghost_phantom_wyrm', // Abyssal Phantom Wyrm (slot 8)
  // immortals_gods_a_sheet_1796430648601.webp
  'immortal_rainbow_snake', // Rainbow Serpent (slot 2)
  // warden_druid_morphs_sheet_1796408576544.webp
  'asc_warden_druid_bear', // Warden Druid Bear Form (slot 1)
  // Standalone Horseman sprites
  'war_horse_rider',
  'immortal_war',
  'conquest_horse_rider',
  // mob_australia_v2.webp (natively left-facing cutouts)
  'daintree_cassowary_stalker',
  'gulf_mangrove_croc_fiend',
  'gunditjmara_basalt_eel',
  // boss_t5_t6_v2.webp
  'hercynian_boar_boss',
  'nyaminyami_boss',
  'raid_t5_bunyip_billabong',
  'balor_boss',
  'chimera_boss',
  // boss_t7_t8_v2.webp
  'shuten_doji_boss',
  'raid_wealden_furnace_wraith',
  'jormungandr_boss',
  'jiuding_general_boss',
  'yamata_orochi_boss',
  'apedemak_boss',
  // boss_t9_t10_v2.webp
  'apep_boss',
  'yurlunggur_boss',
  'gilgamesh',
  'raid_t9_valkyrie_freyja',
  'raid_pendragon_twin_wyrms',
  'tiamat_abzu_boss',
  'caer_bannog_rabbit',
  // boss_greece_v2.webp
  'greek_boss_t4_python',
  'greek_boss_t7_asterion',
  'greek_boss_t10_typhon',
];

/** Bespoke right-facing v2 mob cutouts whose legacy baseSprite was left-facing. */
const RIGHT_FACING_BESPOKE_OVERRIDES: ReadonlySet<string> = new Set([
  'serpent_mound_coil',
  'boitata_fire_serpent',
  'duat_ammut_devourer',
  'izumo_yamata_spawn',
]);

const LEFT_FACING_NATIVE_SPRITES: ReadonlySet<string> = (() => {
  const set = new Set<string>(BASE_LEFT_FACING_SPRITES);
  for (const mob of EXPANDED_MOBS) {
    if (set.has(mob.baseSprite) && !RIGHT_FACING_BESPOKE_OVERRIDES.has(mob.id)) {
      set.add(mob.id);
    }
  }
  return set;
})();

export type FacingDirection = -1 | 1;

export function isSpriteNativelyLeftFacing(
  spriteKey: string,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): boolean {
  const effectiveKey =
    ascensionId && !spriteKey.startsWith('item_')
      ? getAscensionSpriteKey(ascensionId, druidForm)
      : spriteKey;
  if (RIGHT_FACING_BESPOKE_OVERRIDES.has(effectiveKey) || RIGHT_FACING_BESPOKE_OVERRIDES.has(spriteKey)) {
    return false;
  }
  return LEFT_FACING_NATIVE_SPRITES.has(effectiveKey) || LEFT_FACING_NATIVE_SPRITES.has(spriteKey);
}

/**
 * Returns the native facing orientation of the source artwork (`-1` = left, `+1` = right).
 * Handled in one canonical place so Warden, Druid forms, pets, summons, and mobs are never double-flipped.
 */
export function getSpriteNativeFacing(
  spriteKey: string,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): FacingDirection {
  return isSpriteNativelyLeftFacing(spriteKey, ascensionId, druidForm) ? -1 : 1;
}

/**
 * Returns true if the sprite must be horizontally mirrored to face `desiredFacing` (`-1` left, `+1` right).
 */
export function shouldFlipSpriteForFacing(
  spriteKey: string,
  desiredFacing: FacingDirection,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): boolean {
  return getSpriteNativeFacing(spriteKey, ascensionId, druidForm) !== desiredFacing;
}

/**
 * Determines whether a sprite should be horizontally mirrored on the combat stage.
 * - `side === 'left'` (player team): must face RIGHT (`+1`) toward enemies.
 * - `side === 'right'` (enemy team): must face LEFT (`-1`) toward the player.
 */
export function shouldFlipSpriteForCombatSide(
  spriteKey: string,
  side: 'left' | 'right',
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): boolean {
  const desiredFacing: FacingDirection = side === 'left' ? 1 : -1;
  return shouldFlipSpriteForFacing(spriteKey, desiredFacing, ascensionId, druidForm);
}
