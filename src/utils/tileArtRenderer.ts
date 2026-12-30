import {
  AscensionSpriteKey,
  getAscensionSpriteKey,
} from '../data/ascensionData';
import { ArchetypeId } from '../data/classData';
import { getEquippedSpecialisation } from '../data/specialisationData';
import { ClassAscensionId, DruidFormId, HeroSpriteSkinId } from '../types/game';
import { CustomSvgSpriteKey, isCustomSvgSpriteKey } from './sprites/customSvgSprites';

export type CharacterVisualKey =
  | ArchetypeId
  | Exclude<HeroSpriteSkinId, 'class_default'>
  | AscensionSpriteKey
  | CustomSvgSpriteKey;

export function resolveHeroVisualKey(
  archetype: ArchetypeId,
  skin: HeroSpriteSkinId,
  tier: number = 1,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null,
  equippedSpecialisationId?: string | null,
  unlockedSpecialisationIds?: string[],
  specTier?: number
): CharacterVisualKey {
  const safeSkin: HeroSpriteSkinId = (skin as string) === 'owner_crowned' ? 'class_default' : skin;
  const clampedIdx = Math.min(9, Math.max(0, tier - 1));

  if (safeSkin === 'class_default') {
    if (ascensionId) {
      return getAscensionSpriteKey(ascensionId, druidForm);
    }
    if (equippedSpecialisationId) {
      const activeSpec = getEquippedSpecialisation({
        tier: specTier ?? tier,
        equippedSpecialisationId,
        unlockedSpecialisationIds,
      });
      if (activeSpec && isCustomSvgSpriteKey(activeSpec.sprite)) {
        return activeSpec.sprite;
      }
    }
    if (archetype === 'warrior') {
      return (
        [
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
        ][clampedIdx] ?? 'warrior'
      ) as CharacterVisualKey;
    }
    if (archetype === 'mage') {
      return (
        [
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
        ][clampedIdx] ?? 'mage'
      ) as CharacterVisualKey;
    }
    if (archetype === 'warden') {
      return (
        [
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
        ][clampedIdx] ?? 'warden'
      ) as CharacterVisualKey;
    }
    if (archetype === 'blood_mage') {
      return (
        [
          'blood_mage_t1_acolyte',
          'blood_mage_t2_initiate',
          'blood_mage_t3_crimson_adept',
          'blood_mage_t4_sanguine_scholar',
          'blood_mage_t5_hematic_binder',
          'blood_mage_t6_vesper_mage',
          'blood_mage_t7_sanguimancer',
          'blood_mage_t8_hemomancer',
          'blood_mage_t9_revenant_lord',
          'blood_mage_t10_nosferatu_archon',
        ][clampedIdx] ?? 'blood_mage_t1_acolyte'
      ) as CharacterVisualKey;
    }
    if (archetype === 'shadowmancer') {
      return (
        [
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
        ][clampedIdx] ?? 'shadowmancer'
      ) as CharacterVisualKey;
    }
    if (archetype === 'monk') {
      return (
        [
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
        ][clampedIdx] ?? 'monk'
      ) as CharacterVisualKey;
    }
    if (archetype === 'sword_dancer') {
      return (
        [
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
        ][clampedIdx] ?? 'sword_dancer'
      ) as CharacterVisualKey;
    }
    if (archetype === 'exorcist') {
      return (
        [
          'exorcist_t1_hedge_initiate',
          'exorcist_t2_salt_circle_acolyte',
          'exorcist_t3_reliquary_binder',
          'exorcist_t4_hexbreaker',
          'exorcist_t5_sigil_warden',
          'exorcist_t6_inquisitor_of_ash',
          'exorcist_t7_hellfire_exorcist',
          'exorcist_t8_covenant_arbiter',
          'exorcist_t9_arch_banisher',
          'exorcist_t10_sovereign_of_the_veil',
        ][clampedIdx] ?? 'exorcist'
      ) as CharacterVisualKey;
    }
    if (archetype === 'skald') {
      return (
        [
          'skald_t1_rhymer',
          'skald_t2_chanter',
          'skald_t3_skald',
          'skald_t4_drum_bearer',
          'skald_t5_runesinger',
          'skald_t6_battle_skald',
          'skald_t7_saga_weaver',
          'skald_t8_storm_chanter',
          'skald_t9_high_skald',
          'skald_t10_master_skald',
        ][clampedIdx] ?? 'skald_t1_rhymer'
      ) as CharacterVisualKey;
    }
    return (
      [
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
      ][clampedIdx] ?? 'rogue'
    ) as CharacterVisualKey;
  }

  // If a subclass skin from a mismatched archetype is selected, fallback to default tier progression
  const isSubSkin =
    safeSkin.startsWith('warrior_') ||
    safeSkin.startsWith('mage_') ||
    safeSkin.startsWith('rogue_') ||
    safeSkin.startsWith('warden_') ||
    safeSkin.startsWith('blood_mage_') ||
    safeSkin.startsWith('shadowmancer_') ||
    safeSkin.startsWith('monk_') ||
    safeSkin.startsWith('sword_dancer_') ||
    safeSkin.startsWith('exorcist_') ||
    safeSkin.startsWith('skald_');
  if (isSubSkin && !safeSkin.startsWith(`${archetype}_`)) {
    return resolveHeroVisualKey(archetype, 'class_default', tier, ascensionId, druidForm);
  }

  return safeSkin as CharacterVisualKey;
}

export type TileAssetId =
  | 'grass'
  | 'water'
  | 'sand'
  | 'mountain'
  | 'dirt_path'
  | 'stone_road'
  | 'bridge'
  | 'tree'
  | 'rock'
  | 'bush'
  | 'flowers'
  | 'signpost'
  | 'chest'
  | 'campfire'
  | 'torch'
  | 'portal';

// Draws a crisp 64-bit shaded 16x16 pixel-art tile or prop at (ox, oy) scaled by `scale`
export function drawTileAsset16(
  ctx: CanvasRenderingContext2D,
  tileId: TileAssetId,
  animTick: number,
  ox: number,
  oy: number,
  scale = 1,
  autotileMask = 15 // 4-bit N(1) E(2) S(4) W(8)
) {
  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.floor(ox + x * scale),
      Math.floor(oy + y * scale),
      Math.ceil(w * scale),
      Math.ceil(h * scale)
    );
  };

  switch (tileId) {
    case 'grass': {
      p(0, 0, 16, 16, '#285237');
      p(1, 2, 7, 6, '#2E5E3F');
      p(2, 3, 2, 2, '#418557');
      p(3, 3, 1, 1, '#66B57D');
      p(10, 5, 2, 1, '#418557');
      p(5, 11, 2, 2, '#418557');
      p(12, 12, 2, 1, '#1C3B27');
      // 4-bit autotile shoreline/border edge highlights
      if ((autotileMask & 1) === 0) p(0, 0, 16, 2, '#5BA673');
      if ((autotileMask & 8) === 0) p(0, 0, 2, 16, '#5BA673');
      if ((autotileMask & 4) === 0) p(0, 14, 16, 2, '#183321');
      if ((autotileMask & 2) === 0) p(14, 0, 2, 16, '#183321');
      break;
    }
    case 'water': {
      const f = animTick % 3;
      p(0, 0, 16, 16, '#153C5E');
      p(0, 0, 16, 6, '#1C4E7A');
      p((2 + f * 2) % 12, 4, 5, 1, '#3B82B6');
      p((3 + f * 2) % 12, 4, 2, 1, '#93C5FD');
      p((8 - f * 2 + 12) % 11, 10, 4, 1, '#60A5FA');
      p((4 + f) % 12, 13, 3, 1, '#286496');
      if ((autotileMask & 1) === 0) p(0, 0, 16, 2, '#BAE6FD');
      break;
    }
    case 'sand': {
      p(0, 0, 16, 16, '#B89456');
      p(1, 1, 10, 5, '#C4A061');
      p(3, 4, 4, 1, '#DFBE7E');
      p(9, 10, 5, 1, '#94733B');
      p(2, 13, 3, 1, '#DFBE7E');
      if ((autotileMask & 1) === 0) p(0, 0, 16, 2, '#EBD094');
      if ((autotileMask & 4) === 0) p(0, 14, 16, 2, '#7D5F30');
      break;
    }
    case 'mountain': {
      p(0, 0, 16, 16, '#333A48');
      p(2, 2, 12, 12, '#4C566A');
      p(3, 2, 6, 5, '#6E7A91'); // 45° top-left highlight
      p(5, 2, 5, 3, '#E5E9F0'); // sunlit ridge cap
      p(5, 2, 2, 1, '#FFFFFF');
      p(1, 13, 14, 3, '#1E232D'); // deep base shadow
      break;
    }
    case 'dirt_path': {
      p(0, 0, 16, 16, '#285237');
      p(2, 2, 12, 12, '#7D5B3B');
      p(2, 2, 10, 2, '#8F6A47');
      p(4, 5, 2, 2, '#A37C56');
      p(10, 9, 2, 2, '#593F27');
      if (autotileMask & 1) p(2, 0, 12, 3, '#7D5B3B');
      if (autotileMask & 4) p(2, 13, 12, 3, '#7D5B3B');
      if (autotileMask & 2) p(13, 2, 3, 12, '#7D5B3B');
      if (autotileMask & 8) p(0, 2, 3, 12, '#7D5B3B');
      break;
    }
    case 'stone_road': {
      p(0, 0, 16, 16, '#3F4856');
      p(1, 1, 6, 6, '#7C8594');
      p(8, 1, 7, 6, '#6B7280');
      p(1, 8, 7, 7, '#6B7280');
      p(9, 8, 6, 7, '#7C8594');
      p(1, 1, 5, 1, '#B4BCC9');
      p(9, 8, 5, 1, '#B4BCC9');
      p(6, 6, 1, 1, '#374151');
      p(14, 14, 1, 1, '#374151');
      break;
    }
    case 'bridge': {
      p(0, 0, 16, 16, '#153C5E');
      p(0, 2, 16, 12, '#7A4F2B');
      for (let x = 1; x < 16; x += 4) {
        p(x, 2, 3, 12, '#9E6B3E');
        p(x, 2, 3, 2, '#BD8552');
      }
      p(0, 1, 16, 2, '#4A2E16');
      p(0, 13, 16, 2, '#4A2E16');
      break;
    }
    case 'tree': {
      p(0, 0, 16, 16, '#285237');
      p(6, 10, 4, 5, '#5C3A21');
      p(7, 10, 1, 5, '#8A5B37');
      p(2, 2, 12, 9, '#193D2D');
      p(3, 1, 10, 8, '#2D6A4F');
      p(4, 2, 5, 4, '#52B788');
      p(5, 2, 2, 2, '#95D5B2');
      break;
    }
    case 'rock': {
      p(0, 0, 16, 16, '#285237');
      p(3, 6, 10, 8, '#2E3B4E');
      p(4, 5, 8, 7, '#64748B');
      p(5, 5, 4, 3, '#94A3B8');
      p(5, 5, 2, 1, '#CBD5E1');
      break;
    }
    case 'bush': {
      p(0, 0, 16, 16, '#285237');
      p(3, 5, 10, 8, '#193D20');
      p(4, 4, 8, 7, '#38761D');
      p(4, 4, 5, 3, '#559E31');
      p(5, 6, 2, 2, '#EF4444');
      p(10, 7, 2, 2, '#F59E0B');
      break;
    }
    case 'flowers': {
      p(0, 0, 16, 16, '#285237');
      p(3, 4, 2, 2, '#FDE047');
      p(4, 6, 1, 2, '#166534');
      p(10, 3, 2, 2, '#7DD3FC');
      p(11, 5, 1, 2, '#166534');
      p(6, 11, 2, 2, '#F8FAFC');
      break;
    }
    case 'signpost': {
      p(0, 0, 16, 16, '#285237');
      p(7, 8, 2, 7, '#5C3A21');
      p(3, 3, 10, 6, '#9C6B3F');
      p(4, 4, 8, 1, '#E5B95C');
      p(4, 6, 6, 1, '#4A2E16');
      break;
    }
    case 'chest': {
      const glint = animTick % 4 === 0;
      p(0, 0, 16, 16, '#285237');
      // Ground shadow
      p(2, 12, 12, 2, 'rgba(0,0,0,0.42)');
      // Dark ink border
      p(2, 4, 12, 9, '#090C14');
      // Arched mahogany lid + beveled lower body
      p(3, 5, 10, 3, '#9A5B25');
      p(4, 5, 8, 1, '#C27D38');
      p(3, 8, 10, 4, '#6B3B16');
      p(3, 11, 10, 1, '#4A260D');
      // Brushed brass corner brackets & horizontal rim
      p(3, 7, 10, 1, '#D4A24C');
      p(4, 5, 2, 7, '#B8832E');
      p(10, 5, 2, 7, '#B8832E');
      p(4, 5, 2, 1, '#FDE68A');
      p(10, 5, 2, 1, '#FDE68A');
      // Ornate lockplate
      p(7, 6, 2, 4, '#F59E0B');
      p(7, 6, 2, 1, '#FEF08A');
      p(7.5, 8, 1, 1, '#1E1B18');
      if (glint) {
        p(11, 3, 3, 1, '#FFFFFF');
        p(12, 2, 1, 3, '#FFFFFF');
      }
      break;
    }
    case 'campfire': {
      const f = animTick % 3;
      p(0, 0, 16, 16, '#285237');
      p(4, 10, 8, 3, '#5C3A21');
      p(5, 11, 6, 2, '#334155');
      p(6, 5 + (f === 1 ? -1 : 0), 4, 6, '#EA580C');
      p(7, 6 + (f === 2 ? -1 : 0), 2, 4, '#FACC15');
      p(7, 7, 1, 2, '#FEF9C3');
      break;
    }
    case 'torch': {
      const f = animTick % 3;
      p(0, 0, 16, 16, '#434C59');
      p(6, 8, 4, 7, '#78716C');
      p(5, 7, 6, 2, '#D4A24C');
      p(6, 3 + (f === 0 ? -1 : 0), 4, 4, '#F97316');
      p(7, 4, 2, 2, '#FEF08A');
      break;
    }
    case 'portal': {
      const f = animTick % 4;
      p(0, 0, 16, 16, '#252934');
      p(4, 3, 8, 11, '#1E293B');
      p(5, 4, 6, 9, '#0EA5E9');
      p(6, 5 + f, 4, 2, '#BAE6FD');
      p(4, 2, 8, 2, '#D4A24C');
      p(5, 2, 4, 1, '#FEF08A');
      break;
    }
  }
}
