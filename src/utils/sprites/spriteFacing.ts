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
];

const LEFT_FACING_NATIVE_SPRITES: ReadonlySet<string> = (() => {
  const set = new Set<string>(BASE_LEFT_FACING_SPRITES);
  for (const mob of EXPANDED_MOBS) {
    if (set.has(mob.baseSprite)) {
      set.add(mob.id);
    }
  }
  return set;
})();

export function isSpriteNativelyLeftFacing(
  spriteKey: string,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): boolean {
  const effectiveKey =
    ascensionId && !spriteKey.startsWith('item_')
      ? getAscensionSpriteKey(ascensionId, druidForm)
      : spriteKey;
  return LEFT_FACING_NATIVE_SPRITES.has(effectiveKey) || LEFT_FACING_NATIVE_SPRITES.has(spriteKey);
}

/**
 * Determines whether a sprite should be horizontally mirrored on the combat stage.
 * - `side === 'left'` (player team): must face RIGHT toward enemies.
 * - `side === 'right'` (enemy team): must face LEFT toward the player.
 */
export function shouldFlipSpriteForCombatSide(
  spriteKey: string,
  side: 'left' | 'right',
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): boolean {
  const nativeFacesLeft = isSpriteNativelyLeftFacing(spriteKey, ascensionId, druidForm);
  return side === 'left' ? nativeFacesLeft : !nativeFacesLeft;
}
