import { AnimState, Direction4 } from '../data/artSpecData';
import {
  AscensionSpriteKey,
  getAscensionSpriteKey,
  parseAscensionFromSpriteKey,
} from '../data/ascensionData';
import { ArchetypeId } from '../data/classData';
import { getEquippedSpecialisation } from '../data/specialisationData';
import { ClassAscensionId, CrownAccessoryId, DruidFormId, HeroSpriteSkinId } from '../types/game';
import { CustomSvgSpriteKey, isCustomSvgSpriteKey } from './sprites/customSvgSprites';
import { getHdHeroSpriteCanvas } from './sprites/hdHeroSprites';
import { drawAscensionBackVfxAura, drawCharacterBackVfxAura } from './sprites/vfxAuraRenderer';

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
  unlockedSpecialisationIds?: string[]
): CharacterVisualKey {
  const safeSkin: HeroSpriteSkinId = (skin as string) === 'owner_crowned' ? 'class_default' : skin;
  const clampedIdx = Math.min(9, Math.max(0, tier - 1));

  if (safeSkin === 'class_default') {
    if (ascensionId) {
      return getAscensionSpriteKey(ascensionId, druidForm);
    }
    if (equippedSpecialisationId) {
      const activeSpec = getEquippedSpecialisation({
        tier,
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
      if (tier <= 7) return 'blood_mage_t7_sanguimancer';
      if (tier === 8) return 'blood_mage_t8_hemomancer';
      if (tier === 9) return 'blood_mage_t9_revenant_lord';
      return 'blood_mage_t10_nosferatu_archon';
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
    safeSkin.startsWith('sword_dancer_');
  if (isSubSkin && !safeSkin.startsWith(`${archetype}_`)) {
    return resolveHeroVisualKey(archetype, 'class_default', tier, ascensionId, druidForm);
  }

  return safeSkin as CharacterVisualKey;
}

// Draws an updated 64-bit HD character frame onto ctx at (ox, oy) scaled by `scale`
export function drawCharacterFrame32(
  ctx: CanvasRenderingContext2D,
  visualKey: CharacterVisualKey,
  dir: Direction4,
  state: AnimState,
  frame: number,
  ox = 0,
  oy = 0,
  scale = 1,
  options?: {
    showCollisionBox?: boolean;
    showLightArrow?: boolean;
    silhouetteOnly?: boolean;
    crownAccessory?: CrownAccessoryId;
    ascensionId?: ClassAscensionId | null;
    druidForm?: DruidFormId | null;
    hpRatio?: number;
    spiritBladesCount?: number;
    reaveChargePct?: number;
    showAura?: boolean;
  }
) {
  const parsedAsc = parseAscensionFromSpriteKey(visualKey);
  const resolvedAscId = options?.ascensionId ?? parsedAsc?.ascensionId ?? null;
  const resolvedDruidForm = options?.druidForm ?? parsedAsc?.druidForm ?? null;
  const effectiveKey: CharacterVisualKey =
    resolvedAscId && !String(visualKey).startsWith('asc_')
      ? getAscensionSpriteKey(resolvedAscId, resolvedDruidForm)
      : visualKey;

  const drawSize = Math.round(32 * scale);

  if (options?.showAura && !options?.silhouetteOnly && scale >= 2) {
    const cx = ox + 16 * scale;
    const cy = oy + 17 * scale;
    const auraGrad = ctx.createRadialGradient(cx, cy, 2 * scale, cx, cy, 16 * scale);
    auraGrad.addColorStop(0, 'rgba(212, 162, 76, 0.28)');
    auraGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(ox - 2 * scale, oy - 2 * scale, 36 * scale, 36 * scale);
  }

  // Hurt tint & knockback
  const hurtFlash = state === 'hurt' && frame === 0;
  const knockX = state === 'hurt' ? (dir === 'left' ? 2 : dir === 'right' ? -2 : 0) : 0;
  const knockY = state === 'hurt' ? (dir === 'up' ? 2 : -1) : 0;

  const bobY =
    state === 'walk'
      ? frame === 1 || frame === 3
        ? -1
        : 0
      : state === 'idle'
      ? frame === 1
        ? 1
        : 0
      : 0;

  const attackShift =
    state === 'attack' ? (frame === 0 ? -1 : frame === 1 ? 2 : 1) : 0;

  const dx =
    knockX + (dir === 'left' ? -attackShift : dir === 'right' ? attackShift : 0);
  const dy =
    knockY + bobY + (dir === 'up' ? -attackShift : dir === 'down' ? attackShift : 0);

  const drawX = Math.floor(ox + dx * scale);
  const drawY = Math.floor(oy + dy * scale);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(
    Math.floor(ox + 8 * scale),
    Math.floor(oy + 28 * scale),
    Math.ceil(16 * scale),
    Math.ceil(3 * scale)
  );

  // Back-layered Ascension & Crown VFX auras behind HD sprite
  if (!options?.silhouetteOnly) {
    if (resolvedAscId) {
      drawAscensionBackVfxAura(ctx, resolvedAscId, drawX, drawY, drawSize, {
        druidForm: resolvedDruidForm,
        hpRatio: options?.hpRatio,
        spiritBladesCount: options?.spiritBladesCount,
        reaveChargePct: options?.reaveChargePct,
      });
    }
    if (options?.crownAccessory && options.crownAccessory !== 'none') {
      drawCharacterBackVfxAura(ctx, options.crownAccessory, drawX, drawY, drawSize);
    }
  }

  const hdCanvas = !options?.silhouetteOnly ? getHdHeroSpriteCanvas(effectiveKey) : null;
  if (hdCanvas) {
    ctx.save();
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = 'high';
    }
    if (hurtFlash) {
      ctx.filter = 'brightness(1.35) sepia(0.35)';
    }
    if (dir === 'left') {
      ctx.translate(drawX + drawSize, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(hdCanvas, 0, 0, drawSize, drawSize);
    } else {
      ctx.drawImage(hdCanvas, drawX, drawY, drawSize, drawSize);
    }
    ctx.imageSmoothingEnabled = prevSmoothing;
    ctx.restore();
  } else {
    // Clean subtle astral silhouette placeholder while HD sprite sheet decodes (never old blocky sprites)
    const cx = drawX + drawSize * 0.5;
    const cy = drawY + drawSize * 0.5;
    const shGrad = ctx.createRadialGradient(cx, cy, drawSize * 0.08, cx, cy, drawSize * 0.42);
    shGrad.addColorStop(0, options?.silhouetteOnly ? 'rgba(24, 30, 43, 0.9)' : 'rgba(212, 162, 76, 0.24)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, drawSize * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options?.showCollisionBox) {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = Math.max(1, scale * 0.6);
    ctx.strokeRect(
      Math.floor(ox + 12 * scale),
      Math.floor(oy + 24 * scale),
      Math.floor(8 * scale),
      Math.floor(8 * scale)
    );
  }

  if (options?.showLightArrow) {
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox + 2 * scale, oy + 2 * scale);
    ctx.lineTo(ox + 8 * scale, oy + 8 * scale);
    ctx.stroke();
  }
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
      p(3, 5, 10, 8, '#111318');
      p(4, 6, 8, 6, '#8B5A2B');
      p(4, 6, 8, 2, '#D4A24C');
      p(4, 6, 5, 1, '#FEF08A');
      p(7, 8, 2, 2, '#FDE68A');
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
