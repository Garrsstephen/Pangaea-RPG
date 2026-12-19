import { memo, useEffect, useRef, useState } from 'react';
import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../types/game';
import { getAscensionDef, getAscensionSpriteKey, parseAscensionFromSpriteKey } from '../data/ascensionData';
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
  animateAscension = true,
  awakeningRank = 0,
  flipX = false,
}: PixelSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hdRev, setHdRev] = useState(0);
  const { reduceAnimations } = usePerformanceSettings();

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

    const dpr =
      typeof window !== 'undefined'
        ? Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)))
        : 1;
    const renderSize = Math.round(size * dpr);
    if (canvas.width !== renderSize || canvas.height !== renderSize) {
      canvas.width = renderSize;
      canvas.height = renderSize;
    }

    const hasCrownAura = Boolean(
      crownAccessory && crownAccessory !== 'none' && !isItemSprite
    );
    const animateAura =
      !reduceAnimations && (hasCrownAura || (animateAscension && Boolean(resolvedAscId)));

    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = isHdSprite;
      if (isHdSprite) {
        ctx.imageSmoothingQuality = 'high';
      }
      ctx.clearRect(0, 0, renderSize, renderSize);
      if (flipX) {
        ctx.setTransform(-1, 0, 0, 1, renderSize, 0);
      }

      drawPixelSprite(
        ctx,
        effectiveSprite,
        0,
        0,
        renderSize,
        crownAccessory,
        {
          showAura,
          showSparkles,
          ascensionId: resolvedAscId,
          druidForm,
          hpRatio,
          spiritBladesCount,
          reaveChargePct,
        }
      );

      if (flipX) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    };

    paint();
    if (!animateAura) return;

    let rafId = 0;
    let lastPaintAt = performance.now();
    const minIntervalMs = 50; // smooth ~20fps aura pulse redraw when crown/ascension aura is active
    const step = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      if (now - lastPaintAt >= minIntervalMs) {
        lastPaintAt = now;
        paint();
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
    animateAscension,
    size,
    crownAccessory,
    showAura,
    showSparkles,
    hdRev,
    reduceAnimations,
    flipX,
  ]);

  const clampedAwakening = Math.max(0, Math.min(3, Math.floor(awakeningRank || 0)));
  const ascDef = resolvedAscId ? getAscensionDef(resolvedAscId) : null;
  const showGpuTrail = !isItemSprite && (clampedAwakening > 0 || (Boolean(resolvedAscId) && animateAscension));

  if (!showGpuTrail) {
    return (
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        style={
          isHdSprite
            ? { width: size, height: size, maxWidth: '100%', maxHeight: '100%', aspectRatio: '1 / 1', objectFit: 'contain' }
            : { width: size, height: size, maxWidth: '100%', maxHeight: '100%', aspectRatio: '1 / 1', objectFit: 'contain', imageRendering: 'pixelated' }
        }
        className={`${isHdSprite ? '' : 'pixelated '}shrink-0 ${className}`.trim()}
        aria-hidden="true"
      />
    );
  }

  const primaryHex = ascDef?.accentHex ?? '#FBBF24';
  const secondaryHex = ascDef?.secondaryHex ?? '#38BDF8';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`.trim()}
      style={{ width: size, height: size, maxWidth: '100%', maxHeight: '100%', aspectRatio: '1 / 1' }}
      aria-hidden="true"
    >
      {Boolean(resolvedAscId) && animateAscension && (
        <svg
          viewBox="0 0 100 100"
          shapeRendering="crispEdges"
          className={`pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] ${
            reduceAnimations ? '' : 'ascension-vfx-aura'
          }`}
        >
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={primaryHex}
            strokeOpacity="0.34"
            strokeWidth="1.5"
            strokeDasharray="10 7 3 7"
          />
          <circle
            cx="50"
            cy="5"
            r="2.4"
            fill={secondaryHex}
            fillOpacity="0.85"
          />
          <circle
            cx="50"
            cy="95"
            r="2.4"
            fill={primaryHex}
            fillOpacity="0.85"
          />
        </svg>
      )}
      {clampedAwakening > 0 && (
        <svg
          viewBox="0 0 100 100"
          shapeRendering="crispEdges"
          className={`pointer-events-none absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)] ${
            reduceAnimations ? '' : clampedAwakening >= 2 ? 'awakening-trail-orbit' : 'awakening-trail-ring'
          }`}
        >
          <circle
            cx="50"
            cy="50"
            r="47"
            fill="none"
            stroke={clampedAwakening >= 3 ? '#FDE047' : '#F59E0B'}
            strokeOpacity={0.32 + clampedAwakening * 0.14}
            strokeWidth={clampedAwakening >= 2 ? '1.8' : '1.3'}
            strokeDasharray={clampedAwakening === 1 ? '14 10' : clampedAwakening === 2 ? '10 6 4 6' : '8 4 2 4'}
          />
          {clampedAwakening >= 2 && (
            <circle
              cx="50"
              cy="50"
              r="41"
              fill="none"
              stroke={secondaryHex}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray="4 9"
            />
          )}
          {Array.from({ length: clampedAwakening + 1 }, (_, idx) => {
            const angle = (idx / (clampedAwakening + 1)) * Math.PI * 2;
            const cx = 50 + Math.cos(angle) * 47;
            const cy = 50 + Math.sin(angle) * 47;
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={clampedAwakening >= 3 ? 2.6 : 2.1}
                fill={idx % 2 === 0 ? '#FDE047' : secondaryHex}
              />
            );
          })}
        </svg>
      )}
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        style={
          isHdSprite
            ? { width: '100%', height: '100%', aspectRatio: '1 / 1', objectFit: 'contain' }
            : { width: '100%', height: '100%', aspectRatio: '1 / 1', objectFit: 'contain', imageRendering: 'pixelated' }
        }
        className={`${isHdSprite ? '' : 'pixelated '}relative z-[1] shrink-0`}
        aria-hidden="true"
      />
    </span>
  );
});
