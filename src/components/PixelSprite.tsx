import { memo, useEffect, useRef, useState } from 'react';
import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../types/game';
import { getAscensionSpriteKey, parseAscensionFromSpriteKey } from '../data/ascensionData';
import {
  AscensionSpriteKey,
  drawPixelSprite,
  SpriteKey,
} from '../utils/pixelSprites';
import {
  getHdHeroSpriteCanvas,
  isHdHeroSpriteKey,
  subscribeHdHeroSpriteLoad,
} from '../utils/sprites/hdHeroSprites';
import {
  getHdItemSpriteCanvas,
  isHdItemSpriteKey,
  subscribeHdItemSpriteLoad,
} from '../utils/sprites/hdItemSprites';
import { usePerformanceSettings } from '../utils/performanceSettings';
import { SpriteManager } from '../utils/SpriteManager';

const BASE_ARCHETYPE_KEYS = new Set<string>([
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

interface PixelSpriteProps {
  sprite: SpriteKey | AscensionSpriteKey;
  size?: number;
  className?: string;
  crownAccessory?: CrownAccessoryId;
  showAura?: boolean;
  showSparkles?: boolean;
  ascensionId?: ClassAscensionId | null;
  druidForm?: DruidFormId | null;
  hpRatio?: number;
  spiritBladesCount?: number;
  reaveChargePct?: number;
  animateAscension?: boolean;
  awakeningRank?: number;
  flipX?: boolean;
}

export const PixelSprite = memo(function PixelSprite({
  sprite,
  size = 48,
  className = '',
  crownAccessory,
  showAura = false,
  showSparkles,
  ascensionId,
  druidForm,
  hpRatio,
  spiritBladesCount,
  reaveChargePct,
  animateAscension: _animateAscension = false,
  awakeningRank: _awakeningRank = 0,
  flipX = false,
}: PixelSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hdRev, setHdRev] = useState(0);
  const { reduceAnimations, vfxQuality } = usePerformanceSettings();

  const isItemSprite = sprite.startsWith('item_') || isHdItemSpriteKey(sprite);
  const spriteStr = String(sprite);
  const allowAscSpriteOverride =
    BASE_ARCHETYPE_KEYS.has(spriteStr) || spriteStr.startsWith('asc_');
  const effectiveSprite: SpriteKey | AscensionSpriteKey =
    ascensionId && !isItemSprite && allowAscSpriteOverride
      ? getAscensionSpriteKey(ascensionId, druidForm)
      : sprite;
  const resolvedAscId = !isItemSprite
    ? (ascensionId ?? parseAscensionFromSpriteKey(effectiveSprite)?.ascensionId ?? null)
    : null;
  const isHdSprite = isHdHeroSpriteKey(effectiveSprite) || isHdItemSpriteKey(effectiveSprite);
  const hasCrownAura = Boolean(
    crownAccessory && crownAccessory !== 'none' && !isItemSprite
  );
  const bleedCss = hasCrownAura ? Math.round(size * 0.28) : 0;
  const totalCssSize = size + bleedCss * 2;

  useEffect(() => {
    const checkReady = () =>
      isItemSprite
        ? Boolean(getHdItemSpriteCanvas(effectiveSprite))
        : Boolean(getHdHeroSpriteCanvas(effectiveSprite));

    const unsubs: (() => void)[] = [];
    if (!isItemSprite) {
      unsubs.push(
        SpriteManager.subscribeInvalidation(() => {
          setHdRev((r) => r + 1);
        })
      );
    }

    if (!checkReady()) {
      const onAnyLoad = () => {
        if (checkReady()) {
          setHdRev((r) => r + 1);
        }
      };
      if (isHdHeroSpriteKey(effectiveSprite)) {
        unsubs.push(subscribeHdHeroSpriteLoad(onAnyLoad));
      }
      if (isHdItemSpriteKey(effectiveSprite)) {
        unsubs.push(subscribeHdItemSpriteLoad(onAnyLoad));
      }
    }

    if (unsubs.length === 0) return;
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [effectiveSprite, isItemSprite]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nativeDpr =
      typeof window !== 'undefined'
        ? Math.max(1, window.devicePixelRatio || 1)
        : 1;
    const dpr = hasCrownAura
      ? Math.min(3, vfxQuality === 'minimal' ? nativeDpr : Math.max(2, nativeDpr))
      : nativeDpr;
    const renderTotal = Math.round(totalCssSize * dpr);
    const renderSpriteSize = Math.round(size * dpr);
    const renderBleed = Math.round((renderTotal - renderSpriteSize) * 0.5);
    if (canvas.width !== renderTotal || canvas.height !== renderTotal) {
      canvas.width = renderTotal;
      canvas.height = renderTotal;
    }

    const animateAura = !reduceAnimations && vfxQuality !== 'minimal' && hasCrownAura;

    const paint = (timeMs?: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = hasCrownAura;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, renderTotal, renderTotal);
      if (flipX) {
        ctx.setTransform(-1, 0, 0, 1, renderTotal, 0);
      }

      drawPixelSprite(
        ctx,
        effectiveSprite,
        renderBleed,
        renderBleed,
        renderSpriteSize,
        crownAccessory,
        {
          showAura,
          showSparkles,
          ascensionId: resolvedAscId,
          druidForm,
          hpRatio,
          spiritBladesCount,
          reaveChargePct,
          vfxQuality,
          vfxTimeMs: timeMs,
        }
      );

      if (flipX) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    };

    paint(animateAura ? performance.now() : 1200);
    if (!animateAura) return;

    let rafId = 0;
    let lastPaintAt = performance.now();
    const minIntervalMs = vfxQuality === 'high' ? 24 : 40;
    const step = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      if (now - lastPaintAt >= minIntervalMs) {
        lastPaintAt = now;
        paint(now);
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    effectiveSprite,
    isItemSprite,
    isHdSprite,
    resolvedAscId,
    druidForm,
    hpRatio,
    spiritBladesCount,
    reaveChargePct,
    size,
    totalCssSize,
    hasCrownAura,
    crownAccessory,
    showAura,
    showSparkles,
    hdRev,
    reduceAnimations,
    vfxQuality,
    flipX,
  ]);

  if (!hasCrownAura) {
    return (
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          maxWidth: '100%',
          maxHeight: '100%',
          aspectRatio: '1 / 1',
          objectFit: 'contain',
          overflow: 'hidden',
          imageRendering: 'pixelated',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
        className={`shrink-0 select-none ${className}`.trim()}
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      style={{
        width: size,
        height: size,
        maxWidth: '100%',
        maxHeight: '100%',
        aspectRatio: '1 / 1',
        position: 'relative',
        display: 'inline-block',
        overflow: 'visible',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      className={`shrink-0 select-none ${className}`.trim()}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        width={totalCssSize}
        height={totalCssSize}
        style={{
          position: 'absolute',
          left: -bleedCss,
          top: -bleedCss,
          width: totalCssSize,
          height: totalCssSize,
          maxWidth: 'none',
          maxHeight: 'none',
          pointerEvents: 'none',
          imageRendering: 'auto',
        }}
      />
    </span>
  );
});
