import type { ClassAscensionId, DruidFormId } from '../types/game';
import { getAscensionSpriteKey, parseAscensionFromSpriteKey } from '../data/ascensionData';
import { getHdHeroSpriteCanvas } from './sprites/hdHeroSprites';
import { isSpriteNativelyLeftFacing } from './sprites/spriteFacing';

export type ArticulatedRigState = 'idle' | 'move' | 'attack' | 'guard' | 'hit';

export type ArticulatedAttackStyle = 'slash' | 'thrust' | 'cast' | 'ranged';

export type ArticulatedWeaponKind =
  | 'sword'
  | 'greatsword'
  | 'axe'
  | 'dagger'
  | 'spear'
  | 'staff'
  | 'bow'
  | 'scythe'
  | 'claw'
  | 'fist'
  | 'orb'
  | 'none';

export interface ArticulatedRigOptions {
  enabled?: boolean;
  state: ArticulatedRigState;
  attackStyle?: ArticulatedAttackStyle;
  weaponKind?: ArticulatedWeaponKind;
  weaponHint?: string;
  archetype?: string;
  role?: 'hero' | 'partner' | 'enemy' | 'summon' | 'pet';
  summonRole?: 'striker' | 'assault' | 'guardian' | 'mystic';
  element?: string;
  accentColor?: string;
  ascensionId?: ClassAscensionId | null;
  druidForm?: DruidFormId | null;
  /** Increment or change to trigger a fresh one-shot attack animation cycle */
  attackTriggerKey?: number;
  /** Duration of the active attack animation in ms (default 460) */
  attackDurationMs?: number;
  /** Optional explicit normalized progress [0..1] for attack animation */
  attackProgress?: number;
  /** Suppress built-in generic slash/star overlay when CombatArena renders dedicated skill VFX */
  suppressInternalAttackVfx?: boolean;
  /** Optional hooks for back auras (crown/ascension/boss) and front sparkles */
  drawBackAura?: () => void;
  drawFrontSparkle?: () => void;
  /** Movement speed multiplier for walk stride cadence (default 1) */
  speedScale?: number;
  /** Deterministic phase seed so multiple units do not animate in unison */
  seed?: number;
  /** Respects Reduced Motion / Battery Saver setting */
  reducedMotion?: boolean;
  /** Optional compact rendering hint for tiny overworld sprites */
  compact?: boolean;
}

interface AnalyzedSpriteRig {
  w: number;
  h: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  hipY: number;
  shoulderY: number;
  legSplitX: number;
  dominantAccent: string;
}

interface PuppetPose {
  // Upper torso / head offsets (in 32-unit virtual pixels; +X is always forward toward target)
  torsoDx: number;
  torsoDy: number;
  /** Slight horizontal pixel-snapped lean applied only to upper body during windup/lunge */
  upperSkew: number;
  // Head/crest secondary breathing lag
  headDy: number;
  // Lower legs (actual sprite leg pixels split at legSplitX)
  backLegDx: number;
  backLegDy: number;
  frontLegDx: number;
  frontLegDy: number;
  // Attack VFX synced directly to sprite's own leading edge & skill color
  vfxKind: 'none' | 'slash' | 'thrust' | 'cast' | 'ranged';
  vfxProgress: number;
  /** Subtle motion-smear afterimage offset during fast lunges */
  afterimageDx: number;
}

const rigAnalysisCache = new WeakMap<HTMLCanvasElement, AnalyzedSpriteRig>();

const ELEMENT_ACCENTS: Record<string, string> = {
  fire: '#FB923C',
  ice: '#38BDF8',
  lightning: '#FACC15',
  shadow: '#C084FC',
  nature: '#4ADE80',
  holy: '#FDE047',
  blood: '#FB7185',
  arcane: '#818CF8',
  water: '#38BDF8',
  earth: '#D97706',
  wind: '#5EEAD4',
  physical: '#F8FAFC',
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function inferWeaponKindFromHint(hint?: string): ArticulatedWeaponKind | null {
  if (!hint) return null;
  const h = hint.toLowerCase();
  if (h.includes('crossbow') || h.includes('bow') || h.includes('longbow') || h.includes('shortbow')) {
    return 'bow';
  }
  if (h.includes('scythe') || h.includes('sickle') || h.includes('reaper')) return 'scythe';
  if (h.includes('greatsword') || h.includes('claymore') || h.includes('zweihander')) return 'greatsword';
  if (h.includes('axe') || h.includes('cleaver') || h.includes('halberd') || h.includes('hammer') || h.includes('mace')) {
    return 'axe';
  }
  if (h.includes('spear') || h.includes('lance') || h.includes('pike') || h.includes('trident') || h.includes('glaive')) {
    return 'spear';
  }
  if (h.includes('dagger') || h.includes('knife') || h.includes('dirk') || h.includes('kris') || h.includes('sai') || h.includes('rimefang')) {
    return 'dagger';
  }
  if (h.includes('staff') || h.includes('quarterstaff') || h.includes('wand') || h.includes('rod') || h.includes('scepter') || h.includes('sceptre') || h.includes('censer')) {
    return 'staff';
  }
  if (h.includes('tome') || h.includes('orb') || h.includes('grimoire') || h.includes('focus')) return 'orb';
  if (h.includes('claw') || h.includes('talon') || h.includes('fang')) return 'claw';
  if (h.includes('knuckle') || h.includes('fist') || h.includes('cestus') || h.includes('wrap')) return 'fist';
  if (h.includes('sword') || h.includes('blade') || h.includes('katana') || h.includes('sabre') || h.includes('rapier') || h.includes('khopesh') || h.includes('glacierbreaker')) {
    return 'sword';
  }
  return null;
}

type MidwinterWeaponVisualKind = 'glacierbreaker' | 'rimefang' | 'solstice_longbow' | 'permafrost_sceptre';

function detectMidwinterWeaponVisual(hint?: string): MidwinterWeaponVisualKind | null {
  if (!hint) return null;
  const h = hint.toLowerCase();
  if (h.includes('glacierbreaker')) return 'glacierbreaker';
  if (h.includes('rimefang')) return 'rimefang';
  if (h.includes('solstice longbow') || h.includes('solstice_longbow')) return 'solstice_longbow';
  if (h.includes('permafrost sceptre') || h.includes('permafrost_sceptre')) return 'permafrost_sceptre';
  return null;
}

/**
 * Draws a crisp pixel-snapped icy cyan/silver & lantern-gold Midwinter Frost weapon silhouette
 * anchored to the front hand of the 2D articulated rig, synced with idle/walk/attack pose and facing.
 */
function drawMidwinterFrostWeaponOverlay(
  ctx: CanvasRenderingContext2D,
  size: number,
  kind: MidwinterWeaponVisualKind,
  pose: PuppetPose,
  state: ArticulatedRigState,
  attackProgress: number,
  nowMs: number,
  reducedMotion: boolean
): void {
  const unit = size / 32;
  const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    const x0 = Math.round(gx * unit);
    const y0 = Math.round(gy * unit);
    const x1 = Math.round((gx + gw) * unit);
    const y1 = Math.round((gy + gh) * unit);
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  };

  const outline = '#082032';
  const glacialSteel = '#CBD5E1';
  const frostCyan = '#67E8F9';
  const iceCore = '#F0F9FF';
  const lanternGold = '#F5B942';

  const swayY = reducedMotion ? 0 : Math.round(pose.torsoDy);
  const swingDx = Math.round(pose.torsoDx);
  const isStrike = state === 'attack' && attackProgress >= 0.24 && attackProgress <= 0.7;
  const glintOn = !reducedMotion && Math.floor(nowMs / 280) % 3 === 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (kind === 'glacierbreaker') {
    // Broad icy cyan & silver greatsword held forward-right; swings horizontally during strike
    const bx = 22 + swingDx + (isStrike ? 3 : 0);
    const by = 15 + swayY + (isStrike ? 2 : 0);
    if (isStrike) {
      // Horizontal cleave blade
      px(bx - 1, by - 1, 10, 4, outline);
      px(bx, by, 8, 2, frostCyan);
      px(bx + 1, by, 6, 1, iceCore);
      px(bx - 1, by - 2, 2, 6, lanternGold);
    } else {
      // Upright poised glacial greatsword
      px(bx - 1, by - 12, 5, 13, outline);
      px(bx, by - 11, 3, 11, glacialSteel);
      px(bx + 1, by - 11, 1, 10, frostCyan);
      px(bx + 1, by - 10, 1, 4, iceCore);
      // Crossguard & lantern-gold pommel
      px(bx - 2, by, 7, 2, outline);
      px(bx - 1, by, 5, 1, lanternGold);
      px(bx, by + 2, 2, 3, '#1E3A5F');
      px(bx, by + 4, 2, 1, lanternGold);
      if (glintOn) px(bx + 1, by - 12, 1, 1, '#FFFFFF');
    }
  } else if (kind === 'rimefang') {
    // Dual frosted cyan/silver daggers (back hand + leading hand)
    const fx = 23 + swingDx + (isStrike ? 4 : 0);
    const fy = 17 + swayY;
    // Leading dagger
    px(fx - 1, fy - 1, 7, 3, outline);
    px(fx, fy, 5, 1, frostCyan);
    px(fx + 2, fy, 3, 1, iceCore);
    px(fx - 1, fy - 1, 1, 3, lanternGold);
    // Off-hand dagger (rear flank)
    const ox = 6 + Math.round(swingDx * 0.5);
    const oy = 18 + swayY;
    px(ox, oy - 1, 5, 3, outline);
    px(ox + 1, oy, 3, 1, glacialSteel);
    px(ox + 1, oy, 2, 1, frostCyan);
    px(ox + 4, oy, 1, 2, lanternGold);
  } else if (kind === 'solstice_longbow') {
    // Tall curved cyan/silver longbow with taut frost bowstring & glowing arrow
    const bx = 23 + swingDx;
    const by = 14 + swayY;
    // Bow limbs
    px(bx - 1, by - 8, 3, 16, outline);
    px(bx, by - 7, 2, 4, glacialSteel);
    px(bx + 1, by - 4, 2, 8, frostCyan);
    px(bx, by + 3, 2, 4, glacialSteel);
    // Bowstring
    px(bx - 1, by - 6, 1, 12, '#E0F2FE');
    // Lantern-gold grip & nocked frost arrow
    px(bx + 1, by - 1, 2, 2, lanternGold);
    const arrowX = bx - 2 + (isStrike ? 4 : 0);
    px(arrowX, by, 7, 1, iceCore);
    px(arrowX + 5, by - 1, 2, 3, frostCyan);
  } else if (kind === 'permafrost_sceptre') {
    // Glacial silver caster sceptre topped with warm lantern-gold & cyan frost crystal
    const sx = 23 + swingDx;
    const sy = 15 + swayY - (isStrike ? 2 : 0);
    px(sx, sy - 9, 3, 18, outline);
    px(sx + 1, sy - 8, 1, 16, glacialSteel);
    px(sx + 1, sy - 6, 1, 4, frostCyan);
    // Crystalline head with warm lantern gold core
    px(sx - 1, sy - 13, 5, 5, outline);
    px(sx, sy - 12, 3, 3, frostCyan);
    px(sx + 1, sy - 11, 1, 1, lanternGold);
    if (glintOn || isStrike) {
      px(sx + 1, sy - 14, 1, 1, iceCore);
      px(sx + 4, sy - 11, 1, 1, iceCore);
    }
  }

  ctx.restore();
}

export function inferAttackStyleForWeapon(weapon: ArticulatedWeaponKind): ArticulatedAttackStyle {
  switch (weapon) {
    case 'bow':
      return 'ranged';
    case 'staff':
    case 'orb':
      return 'cast';
    case 'dagger':
    case 'spear':
    case 'fist':
      return 'thrust';
    case 'sword':
    case 'greatsword':
    case 'axe':
    case 'scythe':
    case 'claw':
    case 'none':
    default:
      return 'slash';
  }
}

export function inferDefaultAttackStyle(
  spriteKey: string,
  opts?: Partial<ArticulatedRigOptions>
): ArticulatedAttackStyle {
  if (opts?.attackStyle) return opts.attackStyle;
  if (opts?.weaponKind) return inferAttackStyleForWeapon(opts.weaponKind);
  const hinted = inferWeaponKindFromHint(opts?.weaponHint);
  if (hinted) return inferAttackStyleForWeapon(hinted);

  const arch = (opts?.archetype || '').toLowerCase();
  if (arch === 'mage' || arch === 'blood_mage' || arch === 'shadowmancer') return 'cast';
  if (arch === 'rogue' || arch === 'monk' || arch === 'warden') return 'thrust';
  if (arch === 'warrior' || arch === 'sword_dancer') return 'slash';

  if (opts?.summonRole === 'mystic') return 'cast';
  if (opts?.summonRole === 'striker') return 'thrust';

  const key = (spriteKey || '').toLowerCase();
  if (
    key.includes('mage') ||
    key.includes('witch') ||
    key.includes('lich') ||
    key.includes('shaman') ||
    key.includes('priest') ||
    key.includes('oracle') ||
    key.includes('ghost') ||
    key.includes('wisp') ||
    key.includes('spirit') ||
    key.includes('leshy') ||
    key.includes('druid') ||
    key.includes('invoker')
  ) {
    return 'cast';
  }
  if (key.includes('archer') || key.includes('ranger') || key.includes('bow')) return 'ranged';
  if (key.includes('lancer') || key.includes('spear') || key.includes('dagger') || key.includes('assassin')) {
    return 'thrust';
  }
  return 'slash';
}

/**
 * Inspects the actual HD sprite canvas ONCE to determine exact anatomical bounds
 * (hip split, shoulder split, leg center split, and natural palette accent).
 */
function analyzeSpriteCanvas(canvas: HTMLCanvasElement): AnalyzedSpriteRig {
  const cached = rigAnalysisCache.get(canvas);
  if (cached) return cached;

  const w = canvas.width;
  const h = canvas.height;
  const fallback: AnalyzedSpriteRig = {
    w,
    h,
    minX: Math.floor(w * 0.12),
    minY: Math.floor(h * 0.08),
    maxX: Math.ceil(w * 0.88),
    maxY: Math.ceil(h * 0.96),
    hipY: Math.round(h * 0.72),
    shoulderY: Math.round(h * 0.34),
    legSplitX: Math.round(w * 0.5),
    dominantAccent: '#FDE68A',
  };

  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || w <= 0 || h <= 0) {
      rigAnalysisCache.set(canvas, fallback);
      return fallback;
    }
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;

    // Sample stride to keep analysis sub-millisecond even on 256x256 sprites
    const step = w >= 128 ? 2 : 1;
    let bestSatScore = 0;
    let accentR = 248;
    let accentG = 224;
    let accentB = 138;

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4;
        const a = data[idx + 3];
        if (a < 32) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;
        const lum = maxC;
        const score = sat * 1.4 + lum * 0.4;
        if (lum > 110 && sat > 45 && score > bestSatScore) {
          bestSatScore = score;
          accentR = r;
          accentG = g;
          accentB = b;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      rigAnalysisCache.set(canvas, fallback);
      return fallback;
    }

    const contentH = maxY - minY;
    const hipY = Math.max(minY + 2, Math.min(maxY - 2, Math.round(minY + contentH * 0.72)));
    const shoulderY = Math.max(minY + 1, Math.min(hipY - 2, Math.round(minY + contentH * 0.34)));

    // Compute horizontal center of mass of the lower leg band so left/right feet divide cleanly
    let legXSum = 0;
    let legCount = 0;
    for (let y = hipY; y <= maxY; y += step) {
      for (let x = minX; x <= maxX; x += step) {
        if (data[(y * w + x) * 4 + 3] >= 32) {
          legXSum += x;
          legCount++;
        }
      }
    }
    const legSplitX =
      legCount > 0 ? Math.round(legXSum / legCount) : Math.round((minX + maxX) * 0.5);

    const hex = `#${accentR.toString(16).padStart(2, '0')}${accentG
      .toString(16)
      .padStart(2, '0')}${accentB.toString(16).padStart(2, '0')}`;

    const analyzed: AnalyzedSpriteRig = {
      w,
      h,
      minX,
      minY,
      maxX,
      maxY,
      hipY,
      shoulderY,
      legSplitX,
      dominantAccent: hex,
    };
    rigAnalysisCache.set(canvas, analyzed);
    return analyzed;
  } catch {
    rigAnalysisCache.set(canvas, fallback);
    return fallback;
  }
}

function computePuppetPose(
  state: ArticulatedRigState,
  attackStyle: ArticulatedAttackStyle,
  nowMs: number,
  seed: number,
  speedScale: number,
  attackProgress: number,
  reducedMotion: boolean
): PuppetPose {
  const neutral: PuppetPose = {
    torsoDx: 0,
    torsoDy: 0,
    upperSkew: 0,
    headDy: 0,
    backLegDx: 0,
    backLegDy: 0,
    frontLegDx: 0,
    frontLegDy: 0,
    vfxKind: 'none',
    vfxProgress: 0,
    afterimageDx: 0,
  };

  if (reducedMotion) return neutral;

  if (state === 'guard') {
    return {
      ...neutral,
      torsoDx: -1,
      torsoDy: 1.4,
      upperSkew: -0.04,
      headDy: 0.4,
      backLegDx: -1.2,
      frontLegDx: 1.2,
    };
  }

  if (state === 'hit') {
    return {
      ...neutral,
      torsoDx: -2.4,
      torsoDy: -0.5,
      upperSkew: -0.1,
      headDy: -0.5,
      backLegDx: -0.5,
      frontLegDx: 0.5,
    };
  }

  if (state === 'move') {
    // Crisp 4-phase stepped pixel stride cycle synced directly to movement speed
    const periodMs = Math.max(210, Math.round(420 / Math.max(0.55, speedScale)));
    const phase = Math.floor(((nowMs / periodMs + seed) % 1) * 4) % 4;
    if (phase === 0) {
      return {
        ...neutral,
        torsoDx: 0.6,
        torsoDy: -1.1,
        upperSkew: 0.04,
        headDy: -0.4,
        backLegDx: -1.8,
        backLegDy: -0.4,
        frontLegDx: 1.8,
        frontLegDy: -0.8,
      };
    }
    if (phase === 2) {
      return {
        ...neutral,
        torsoDx: 0.6,
        torsoDy: -1.1,
        upperSkew: 0.04,
        headDy: -0.4,
        backLegDx: 1.8,
        backLegDy: -0.8,
        frontLegDx: -1.8,
        frontLegDy: -0.4,
      };
    }
    // Passing frames (grounded)
    return {
      ...neutral,
      torsoDx: 0.3,
      torsoDy: 0,
      upperSkew: 0.02,
    };
  }

  if (state === 'attack') {
    const t = Math.max(0, Math.min(1, attackProgress));

    if (attackStyle === 'slash') {
      if (t < 0.26) {
        // Coiled melee wind-up (lean back before cleave)
        return {
          ...neutral,
          torsoDx: -2,
          torsoDy: -1,
          upperSkew: -0.1,
          headDy: -0.4,
          backLegDx: -1.2,
          frontLegDx: 0.8,
        };
      }
      if (t < 0.68) {
        // Explosive forward cleave with sprite-matched slash arc
        const vfxP = (t - 0.26) / 0.42;
        return {
          ...neutral,
          torsoDx: 3.4,
          torsoDy: 0.8,
          upperSkew: 0.12,
          headDy: 0.3,
          backLegDx: -2,
          frontLegDx: 2.4,
          vfxKind: 'slash',
          vfxProgress: vfxP,
          afterimageDx: -2.4,
        };
      }
      // Clean stepped recovery to idle
      return {
        ...neutral,
        torsoDx: 1,
        torsoDy: 0.2,
        upperSkew: 0.03,
        backLegDx: -0.6,
        frontLegDx: 0.8,
      };
    }

    if (attackStyle === 'thrust') {
      if (t < 0.22) {
        // Tight crouch coil
        return {
          ...neutral,
          torsoDx: -2.2,
          torsoDy: 1.1,
          upperSkew: -0.06,
          backLegDx: -1.4,
          frontLegDx: 0.4,
        };
      }
      if (t < 0.64) {
        // Sharp forward horizontal lunge + thrust glint
        const vfxP = (t - 0.22) / 0.42;
        return {
          ...neutral,
          torsoDx: 4.2,
          torsoDy: 0.3,
          upperSkew: 0.14,
          backLegDx: -2.2,
          frontLegDx: 2.6,
          vfxKind: 'thrust',
          vfxProgress: vfxP,
          afterimageDx: -3,
        };
      }
      return {
        ...neutral,
        torsoDx: 1,
        torsoDy: 0,
        upperSkew: 0.03,
        backLegDx: -0.5,
        frontLegDx: 0.6,
      };
    }

    if (attackStyle === 'ranged') {
      if (t < 0.36) {
        // Taut draw stance
        return {
          ...neutral,
          torsoDx: -1.8,
          torsoDy: -0.4,
          upperSkew: -0.07,
          backLegDx: -1.4,
          frontLegDx: 1.6,
        };
      }
      if (t < 0.72) {
        // Crisp release snap + arrow glint
        const vfxP = (t - 0.36) / 0.36;
        return {
          ...neutral,
          torsoDx: vfxP < 0.35 ? 1.2 : -1.2,
          torsoDy: -0.3,
          upperSkew: vfxP < 0.35 ? 0.05 : -0.06,
          backLegDx: -1.2,
          frontLegDx: 1.4,
          vfxKind: 'ranged',
          vfxProgress: vfxP,
        };
      }
      return neutral;
    }

    // attackStyle === 'cast'
    if (t < 0.32) {
      // Raised channel lift (feet grounded, chest & arms lift)
      return {
        ...neutral,
        torsoDx: -0.5,
        torsoDy: -2,
        upperSkew: -0.04,
        headDy: -0.6,
        backLegDx: -0.8,
        frontLegDx: 0.8,
      };
    }
    if (t < 0.72) {
      // Cast release pulse & subtle recoil
      const vfxP = (t - 0.32) / 0.4;
      return {
        ...neutral,
        torsoDx: vfxP < 0.45 ? 1.8 : -0.8,
        torsoDy: -1.2,
        upperSkew: vfxP < 0.45 ? 0.07 : -0.03,
        headDy: -0.4,
        backLegDx: -1,
        frontLegDx: 1.2,
        vfxKind: 'cast',
        vfxProgress: vfxP,
      };
    }
    return {
      ...neutral,
      torsoDy: -0.5,
    };
  }

  // Idle: Stepped 2-frame pixel breathing bob (feet stay planted; upper body breathes cleanly)
  const step = Math.floor(((nowMs / 1400 + seed) % 1) * 4) % 4;
  const inhale = step === 1 || step === 2;
  const crestLag = step === 2;
  return {
    ...neutral,
    torsoDx: crestLag ? 0.35 : 0,
    torsoDy: inhale ? -0.9 : 0,
    headDy: crestLag ? -0.45 : 0,
  };
}

function drawAlignedPixelVfx(
  ctx: CanvasRenderingContext2D,
  size: number,
  pose: PuppetPose,
  accentColor: string,
  compact: boolean
) {
  if (pose.vfxKind === 'none' || compact || size < 32) return;
  const unit = size / 32;
  const p = pose.vfxProgress;
  const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    const x0 = Math.round(gx * unit);
    const y0 = Math.round(gy * unit);
    const x1 = Math.round((gx + gw) * unit);
    const y1 = Math.round((gy + gh) * unit);
    ctx.fillStyle = color;
    ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (pose.vfxKind === 'slash') {
    const frame2 = p >= 0.48;
    const pts: [number, number][] = frame2
      ? [
          [24, 11],
          [26, 13],
          [28, 16],
          [28, 19],
          [26, 22],
          [23, 24],
        ]
      : [
          [22, 8],
          [25, 10],
          [27, 13],
          [28, 16],
          [27, 19],
          [25, 21],
        ];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      px(ax, ay, 2, 2, accentColor);
      if (i > 0 && i < pts.length - 1) {
        px(ax + 1, ay, 1, 1, '#FFFFFF');
      }
    }
  } else if (pose.vfxKind === 'thrust') {
    const sx = 22 + Math.round(p * 3);
    px(sx, 16, 7, 1, accentColor);
    px(sx + 1, 16, 5, 1, '#FFFFFF');
    if (p < 0.65) {
      px(sx + 5, 14, 1, 5, accentColor);
      px(sx + 5, 15, 1, 3, '#FFFFFF');
    }
  } else if (pose.vfxKind === 'ranged') {
    const ax = 22 + Math.round(p * 5);
    px(ax, 14, 5, 1, accentColor);
    px(ax + 2, 14, 2, 1, '#FFFFFF');
  } else if (pose.vfxKind === 'cast') {
    const r = p < 0.5 ? 2 : 4;
    const cx = 24;
    const cy = 11;
    px(cx - 1, cy - 1, 2, 2, '#FFFFFF');
    px(cx - r, cy, 1, 1, accentColor);
    px(cx + r, cy, 1, 1, accentColor);
    px(cx, cy - r, 1, 1, accentColor);
    px(cx, cy + r, 1, 1, accentColor);
    if (p >= 0.35) {
      px(cx - r + 1, cy - r + 1, 1, 1, '#FFFFFF');
      px(cx + r - 1, cy + r - 1, 1, 1, '#FFFFFF');
    }
  }

  ctx.restore();
}

/**
 * Animates an entity's ACTUAL 64-bit pixel-art sprite using pixel-snapped anatomical puppet slicing
 * (Back Leg, Front Leg, Torso/Arms/Weapon, and Head Crest) directly from the real HD sprite canvas.
 * Never overlays synthetic mismatched stick-limbs or duplicate weapons.
 */
export function drawArticulatedPixelEntity(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  spriteKey: string,
  drawBodyFn: (bx: number, by: number, bSize: number) => void,
  options: ArticulatedRigOptions,
  nowMs: number = typeof performance !== 'undefined' ? performance.now() : Date.now()
): void {
  const key = (spriteKey || '').toLowerCase();
  if (
    options.enabled === false ||
    key.startsWith('item_') ||
    key.includes('chest') ||
    key.includes('portal') ||
    key.includes('shrine')
  ) {
    drawBodyFn(x, y, size);
    return;
  }

  const midwinterWeapon = detectMidwinterWeaponVisual(options.weaponHint);
  const reducedMotion = Boolean(options.reducedMotion);
  if (reducedMotion) {
    drawBodyFn(x, y, size);
    if (midwinterWeapon && size >= 20) {
      const parsedAscRm = parseAscensionFromSpriteKey(spriteKey);
      const nativeLeftRm = isSpriteNativelyLeftFacing(
        spriteKey,
        options.ascensionId ?? parsedAscRm?.ascensionId ?? null,
        options.druidForm ?? parsedAscRm?.druidForm ?? null
      );
      ctx.save();
      if (nativeLeftRm) {
        ctx.translate(Math.round(x + size), Math.round(y));
        ctx.scale(-1, 1);
      } else {
        ctx.translate(Math.round(x), Math.round(y));
      }
      drawMidwinterFrostWeaponOverlay(
        ctx,
        size,
        midwinterWeapon,
        computePuppetPose('idle', 'slash', nowMs, 0, 1, 0, true),
        'idle',
        0,
        nowMs,
        true
      );
      ctx.restore();
    }
    return;
  }

  const parsedAsc = parseAscensionFromSpriteKey(spriteKey);
  const resolvedAscId = options.ascensionId ?? parsedAsc?.ascensionId ?? null;
  const resolvedDruidForm = options.druidForm ?? parsedAsc?.druidForm ?? null;
  const effectiveKey = resolvedAscId
    ? getAscensionSpriteKey(resolvedAscId, resolvedDruidForm)
    : spriteKey;

  const hdCanvas = getHdHeroSpriteCanvas(effectiveKey) ?? getHdHeroSpriteCanvas(spriteKey);
  const compact = options.compact ?? size <= 24;
  const seed = options.seed ?? hashSeed(spriteKey);
  const speedScale = options.speedScale ?? 1;
  const attackStyle = inferDefaultAttackStyle(spriteKey, options);
  const attackProgress = options.attackProgress ?? 0;

  const pose = computePuppetPose(
    options.state,
    attackStyle,
    nowMs,
    seed,
    speedScale,
    attackProgress,
    false
  );

  // Direction sign in pre-flip canvas space: +1 if sprite natively faces RIGHT, -1 if natively faces LEFT
  const nativeFacesLeft = isSpriteNativelyLeftFacing(spriteKey, resolvedAscId, resolvedDruidForm);
  const dirSign = nativeFacesLeft ? -1 : 1;
  const unit = size / 32;

  // If the HD sheet hasn't finished decoding yet, gracefully animate via stepped body offset
  if (!hdCanvas) {
    const dx = Math.round(pose.torsoDx * dirSign * unit);
    const dy = Math.round(pose.torsoDy * unit);
    drawBodyFn(Math.round(x + dx), Math.round(y + dy), size);
    return;
  }

  const rig = analyzeSpriteCanvas(hdCanvas);
  const sxToDst = size / rig.w;
  const syToDst = size / rig.h;

  // Draw any background auras/crowns cleanly via drawBodyFn ONLY if we aren't double-drawing the sprite.
  // For full-sprite articulation on hdCanvas, render the sliced real sprite directly (preserving crisp pixel edges)
  // while leaving any crown/ascension glow cleanly centered on the entity root.
  const drawSrcSlice = (
    srcX: number,
    srcY: number,
    srcW: number,
    srcH: number,
    dstDxPx: number,
    dstDyPx: number,
    skewX = 0,
    pivotYFrac = 0.72
  ) => {
    if (srcW <= 0 || srcH <= 0) return;
    const dx = Math.round(x + srcX * sxToDst + dstDxPx);
    const dy = Math.round(y + srcY * syToDst + dstDyPx);
    const dw = Math.max(1, Math.round((srcX + srcW) * sxToDst) - Math.round(srcX * sxToDst));
    const dh = Math.max(1, Math.round((srcY + srcH) * syToDst) - Math.round(srcY * syToDst));

    if (Math.abs(skewX) < 0.005) {
      ctx.drawImage(hdCanvas, srcX, srcY, srcW, srcH, dx, dy, dw, dh);
      return;
    }

    const pivotX = Math.round(x + size * 0.5);
    const pivotY = Math.round(y + size * pivotYFrac);
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.transform(1, 0, skewX, 1, 0, 0);
    ctx.translate(-pivotX, -pivotY);
    ctx.drawImage(hdCanvas, srcX, srcY, srcW, srcH, dx, dy, dw, dh);
    ctx.restore();
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (options.drawBackAura) {
    options.drawBackAura();
  }

  const hipOverlap = Math.max(2, Math.round(rig.h * 0.045));
  const legTop = Math.max(0, rig.hipY - hipOverlap);
  const legH = rig.h - legTop;
  const torsoBottom = Math.min(rig.h, rig.hipY + hipOverlap);
  const splitX = Math.max(1, Math.min(rig.w - 1, rig.legSplitX));

  // Determine which horizontal leg slice is Back Leg vs Front Leg based on native facing
  const backLegSrcX = nativeFacesLeft ? splitX : 0;
  const backLegSrcW = nativeFacesLeft ? rig.w - splitX : splitX;
  const frontLegSrcX = nativeFacesLeft ? 0 : splitX;
  const frontLegSrcW = nativeFacesLeft ? splitX : rig.w - splitX;

  const torsoDxPx = Math.round(pose.torsoDx * dirSign * unit);
  const torsoDyPx = Math.round(pose.torsoDy * unit);
  const headDyPx = Math.round((pose.torsoDy + pose.headDy) * unit);
  const backLegDxPx = Math.round(pose.backLegDx * dirSign * unit);
  const backLegDyPx = Math.round(pose.backLegDy * unit);
  const frontLegDxPx = Math.round(pose.frontLegDx * dirSign * unit);
  const frontLegDyPx = Math.round(pose.frontLegDy * unit);
  const appliedSkew = -pose.upperSkew * dirSign;

  // Optional crisp stepped afterimage echo during high-speed combat lunges
  if (!compact && Math.abs(pose.afterimageDx) > 0.5) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    const ghostDx = Math.round((pose.torsoDx + pose.afterimageDx) * dirSign * unit);
    ctx.drawImage(
      hdCanvas,
      0,
      0,
      rig.w,
      rig.h,
      Math.round(x + ghostDx),
      Math.round(y + torsoDyPx),
      Math.round(size),
      Math.round(size)
    );
    ctx.restore();
  }

  // 1. Back Leg (real pixels from the sprite's rear half below hip)
  drawSrcSlice(backLegSrcX, legTop, backLegSrcW, legH, backLegDxPx, backLegDyPx);

  // 2. Front Leg (real pixels from the sprite's leading half below hip)
  drawSrcSlice(frontLegSrcX, legTop, frontLegSrcW, legH, frontLegDxPx, frontLegDyPx);

  // 3. Mid Torso + Arms + Real Weapon (seamless overlap across hip joint)
  const shoulderOverlap = Math.max(2, Math.round(rig.h * 0.03));
  const midTop = Math.max(0, rig.shoulderY - shoulderOverlap);
  const midH = Math.max(1, torsoBottom - midTop);
  drawSrcSlice(0, midTop, rig.w, midH, torsoDxPx, torsoDyPx, appliedSkew, rig.hipY / rig.h);

  // 4. Head / Upper Crest (subtle secondary breathing lag synced cleanly with torso)
  const headH = Math.min(rig.h, rig.shoulderY + shoulderOverlap);
  drawSrcSlice(0, 0, rig.w, headH, torsoDxPx, headDyPx, appliedSkew, rig.hipY / rig.h);

  // 4b. Class-matched Midwinter Frost Weapon silhouette overlay (icy cyan/silver + lantern gold)
  if (midwinterWeapon && size >= 18) {
    ctx.save();
    if (nativeFacesLeft) {
      ctx.translate(Math.round(x + size), Math.round(y));
      ctx.scale(-1, 1);
    } else {
      ctx.translate(Math.round(x), Math.round(y));
    }
    drawMidwinterFrostWeaponOverlay(
      ctx,
      size,
      midwinterWeapon,
      pose,
      options.state,
      attackProgress,
      nowMs,
      false
    );
    ctx.restore();
  }

  // 5. Optional internal attack VFX (suppressed in CombatArena where dedicated skill VFX render)
  if (!options.suppressInternalAttackVfx && pose.vfxKind !== 'none' && !compact) {
    const vfxAccent =
      (midwinterWeapon ? '#67E8F9' : undefined) ||
      options.accentColor ||
      (options.element ? ELEMENT_ACCENTS[options.element] : undefined) ||
      rig.dominantAccent;
    ctx.save();
    if (nativeFacesLeft) {
      ctx.translate(Math.round(x + size), Math.round(y));
      ctx.scale(-1, 1);
    } else {
      ctx.translate(Math.round(x), Math.round(y));
    }
    drawAlignedPixelVfx(ctx, size, pose, vfxAccent, compact);
    ctx.restore();
  }

  if (options.drawFrontSparkle) {
    options.drawFrontSparkle();
  }

  ctx.restore();
}
