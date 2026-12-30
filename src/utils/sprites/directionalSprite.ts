import { getAscensionSpriteKey, type AscensionSpriteKey } from '../../data/ascensionData';
import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../../types/game';
import type { Dir4Weights } from '../overworldImmersion';
import {
  drawPixelSprite,
  drawPixelSpriteBackAuras,
  drawPixelSpriteFrontAuras,
  drawPixelSpriteSparkles,
  type DrawPixelSpriteOptions,
  type SpriteKey,
} from '../pixelSprites';
import { getHdHeroSpriteCanvas, HD_HERO_SPRITE_URLS } from './hdHeroSprites';
import { shouldFlipSpriteForFacing } from './spriteFacing';

export type Direction4 = 'up' | 'down' | 'left' | 'right';

export interface WalkPoseSample {
  bobY: number;
  swayX: number;
  leanRad: number;
  scaleX: number;
  scaleY: number;
  cloakSwingPx: number;
  shadowScaleX: number;
  shadowScaleY: number;
}

export interface WalkPoseMotionExtras {
  dirWeights?: Dir4Weights;
  accelX?: number;
  accelY?: number;
  turnBlend?: number;
}

const ARCHETYPE_BASE_KEYS = new Set<string>([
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

function resolveDirectionalEffectiveKey(
  spriteKey: string,
  ascensionId?: ClassAscensionId | null,
  druidForm?: DruidFormId | null
): string {
  if (!ascensionId || spriteKey.startsWith('item_')) return spriteKey;
  if (ARCHETYPE_BASE_KEYS.has(spriteKey) || spriteKey.startsWith('asc_')) {
    return getAscensionSpriteKey(ascensionId, druidForm);
  }
  return spriteKey;
}

/**
 * Resolves a 4-way cardinal facing direction (`up`, `down`, `left`, `right`) from
 * a movement delta with diagonal hysteresis to prevent rapid flickering.
 */
export function resolveDirection4FromVector(
  dx: number,
  dy: number,
  prevDir: Direction4 = 'down',
  minMag = 0.015
): Direction4 {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < minMag && ay < minMag) return prevDir;

  const prevWasHoriz = prevDir === 'left' || prevDir === 'right';
  const horizBias = prevWasHoriz ? 1.12 : 0.89;
  if (ax * horizBias > ay) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

/**
 * Computes frame-rate-independent 4-phase walk cycle and idle breathing parameters
 * centered around grounded foot contact, optionally smoothed with continuous directional
 * weights and acceleration follow-through inertia.
 */
export function computeDirectionalWalkPose(
  walkPhase: number,
  walkWeight: number,
  breathPhase: number,
  dir: Direction4,
  reducedMotion: boolean,
  motionExtras?: WalkPoseMotionExtras
): WalkPoseSample {
  if (reducedMotion) {
    return {
      bobY: 0,
      swayX: 0,
      leanRad: 0,
      scaleX: 1,
      scaleY: 1,
      cloakSwingPx: 0,
      shadowScaleX: 1,
      shadowScaleY: 1,
    };
  }

  const w = Math.max(0, Math.min(1, walkWeight));
  const idleWeight = 1 - w;

  // Gentle idle breathing
  const breath = Math.sin(breathPhase);
  const idleScaleY = 1 + breath * 0.018 * idleWeight;
  const idleScaleX = 1 - breath * 0.012 * idleWeight;

  // 4-phase stride cycle: two foot plants per cycle (walkPhase * 2)
  const strideSin = Math.sin(walkPhase);
  const doubleStep = Math.sin(walkPhase * 2 - Math.PI * 0.5); // -1 at plant, +1 at apex
  const liftNorm = (doubleStep + 1) * 0.5; // 0..1 vertical stride lift

  const weights = motionExtras?.dirWeights;
  const horizNet = weights
    ? weights.right - weights.left
    : dir === 'left'
      ? -1
      : dir === 'right'
        ? 1
        : 0;
  const vertPresence = weights
    ? Math.max(0, Math.min(1, weights.up + weights.down))
    : dir === 'up' || dir === 'down'
      ? 1
      : 0;

  const accelX = motionExtras?.accelX ?? 0;
  const accelY = motionExtras?.accelY ?? 0;
  const accelLean = Math.max(-0.042, Math.min(0.042, accelX * 0.002));
  const accelCloakLag = Math.max(-2.6, Math.min(2.6, -accelX * 0.13));
  const accelStretchY = Math.max(-0.02, Math.min(0.02, -accelY * 0.001));

  const bobY = -liftNorm * 2.6 * w;
  const swayX = strideSin * 0.9 * vertPresence * w;
  const leanRad =
    (horizNet * (0.048 + 0.018 * Math.abs(strideSin)) + strideSin * 0.036 * vertPresence) * w +
    accelLean;

  // Contact squash at foot plant, slight stretch at lift apex
  const squashDelta = (liftNorm - 0.35) * 0.045 * w;
  const scaleY = idleScaleY + squashDelta + accelStretchY;
  const scaleX = idleScaleX - squashDelta * 0.72;
  const cloakSwingPx =
    (-horizNet * (1.45 + 0.9 * Math.abs(strideSin)) + strideSin * 1.5 * vertPresence) * w +
    accelCloakLag;

  const shadowLiftShrink = 1 - liftNorm * 0.14 * w;
  return {
    bobY,
    swayX,
    leanRad,
    scaleX,
    scaleY,
    cloakSwingPx,
    shadowScaleX: shadowLiftShrink,
    shadowScaleY: shadowLiftShrink,
  };
}

export interface DrawDirectionalHeroOptions {
  ctx: CanvasRenderingContext2D;
  spriteKey: SpriteKey | AscensionSpriteKey;
  drawSize: number;
  dir: Direction4;
  turnFromDir?: Direction4;
  turnBlend?: number;
  dirWeights?: Dir4Weights;
  facingAngle?: number;
  accelLagX?: number;
  walkWeight?: number;
  crownAccessory?: CrownAccessoryId;
  spriteOpts?: DrawPixelSpriteOptions;
}

function getExplicitDirCanvas(effectiveKey: string, dir: Direction4): HTMLCanvasElement | null {
  const dirSpecificKey = `${effectiveKey}_${dir}`;
  if (!(dirSpecificKey in HD_HERO_SPRITE_URLS)) return null;
  return getHdHeroSpriteCanvas(dirSpecificKey);
}

/**
 * Draws a pixel sprite anchored at bottom-center `(0, 0)` with full 4-directional orientation
 * and smooth turn cross-fading / pivot transitions:
 * 1) Checks for dedicated directional sheets (`${effectiveKey}_${dir}`).
 * 2) Falls back cleanly to single-angle HD cutout with horizontal flip and behind-sprite
 *    trailing cloak hem / shoulder drape, smoothly blending between outgoing and incoming
 *    facings over `turnBlend` (0..1) so direction changes never pop.
 */
export function drawDirectionalPixelSprite(opts: DrawDirectionalHeroOptions): void {
  const {
    ctx,
    spriteKey,
    drawSize,
    dir,
    turnFromDir,
    turnBlend = 1,
    crownAccessory,
    spriteOpts,
  } = opts;

  const effectiveKey = resolveDirectionalEffectiveKey(
    String(spriteKey),
    spriteOpts?.ascensionId,
    spriteOpts?.druidForm
  );

  const clampedBlend = Math.max(0, Math.min(1, turnBlend));
  const smoothT = clampedBlend * clampedBlend * (3 - 2 * clampedBlend);
  const isTurning = Boolean(turnFromDir && turnFromDir !== dir && smoothT < 0.99);

  const inExplicitCanvas = getExplicitDirCanvas(effectiveKey, dir);
  const outExplicitCanvas = isTurning && turnFromDir ? getExplicitDirCanvas(effectiveKey, turnFromDir) : null;

  const getFlipForDir = (targetDir: Direction4): boolean => {
    const desiredHoriz: -1 | 1 = targetDir === 'left' ? -1 : 1;
    return shouldFlipSpriteForFacing(
      String(spriteKey),
      desiredHoriz,
      spriteOpts?.ascensionId ?? null,
      spriteOpts?.druidForm ?? null
    );
  };

  const inFlip = getFlipForDir(dir);
  const outFlip = isTurning && turnFromDir ? getFlipForDir(turnFromDir) : inFlip;
  const needsSpriteCrossfade =
    isTurning &&
    (inExplicitCanvas !== outExplicitCanvas ||
      Boolean(inExplicitCanvas) !== Boolean(outExplicitCanvas) ||
      (!inExplicitCanvas && !outExplicitCanvas && inFlip !== outFlip));

  // Render back auras once before layered directional cross-fade (only when Wardrobe VFX is equipped)
  if (inExplicitCanvas || outExplicitCanvas) {
    drawPixelSpriteBackAuras(
      ctx,
      spriteKey,
      -drawSize * 0.5,
      -drawSize,
      drawSize,
      crownAccessory,
      spriteOpts
    );
  }

  const drawLayer = (
    layerDir: Direction4,
    explicitCanvas: HTMLCanvasElement | null,
    alphaScale: number,
    pivotScaleX: number
  ) => {
    if (alphaScale <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alphaScale;
    if (pivotScaleX !== 1) {
      ctx.scale(pivotScaleX, 1);
    }
    if (explicitCanvas) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        explicitCanvas,
        Math.round(-drawSize * 0.5),
        Math.round(-drawSize),
        Math.round(drawSize),
        Math.round(drawSize)
      );
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      if (getFlipForDir(layerDir)) {
        ctx.scale(-1, 1);
      }
      drawPixelSprite(
        ctx,
        spriteKey,
        -drawSize * 0.5,
        -drawSize,
        drawSize,
        crownAccessory,
        spriteOpts
      );
    }
    ctx.restore();
  };

  if (needsSpriteCrossfade && turnFromDir) {
    // Smooth cross-dissolve + gentle turn-pivot compression (never shrinks below 0.72x)
    const outPivot = 1 - smoothT * 0.28;
    const inPivot = 0.72 + smoothT * 0.28;
    drawLayer(turnFromDir, outExplicitCanvas, 1 - smoothT, outPivot);
    drawLayer(dir, inExplicitCanvas, smoothT, inPivot);
  } else {
    drawLayer(dir, inExplicitCanvas, 1, 1);
  }

  if (inExplicitCanvas || outExplicitCanvas) {
    drawPixelSpriteSparkles(ctx, spriteKey, -drawSize * 0.5, -drawSize, drawSize, spriteOpts);
    drawPixelSpriteFrontAuras(
      ctx,
      spriteKey,
      -drawSize * 0.5,
      -drawSize,
      drawSize,
      crownAccessory,
      spriteOpts
    );
  }
}

