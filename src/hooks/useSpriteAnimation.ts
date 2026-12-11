import { useEffect, useState, useCallback, useRef } from 'react';
import { ArchetypeId } from '../data/classData';
import {
  ClassAscensionId,
  CrownAccessoryId,
  DruidFormId,
  HeroBuildState,
  HeroSpriteSkinId,
} from '../types/game';
import { AnimState, Direction4 } from '../data/artSpecData';
import { drawCharacterFrame32 } from '../utils/tileArtRenderer';
import { SpriteManager } from '../utils/SpriteManager';
import { isHdHeroSpriteKey, subscribeHdHeroSpriteLoad } from '../utils/sprites/hdHeroSprites';
import { usePerformanceSettings } from '../utils/performanceSettings';

interface UseSpriteAnimationOptions {
  archetype: ArchetypeId;
  equippedSpriteSkin: HeroSpriteSkinId;
  equippedCrownAccessory?: CrownAccessoryId;
  ascensionId?: ClassAscensionId | null;
  druidForm?: DruidFormId | null;
  equippedSpecialisationId?: string | null;
  unlockedSpecialisationIds?: string[];
  unlockedSubClasses?: string[];
  tier: number;
  defaultDir?: Direction4;
  defaultState?: AnimState;
  intervalMs?: number;
}

export function useSpriteAnimation({
  archetype,
  equippedSpriteSkin,
  equippedCrownAccessory = 'none',
  ascensionId = null,
  druidForm = null,
  equippedSpecialisationId = null,
  unlockedSpecialisationIds,
  unlockedSubClasses,
  tier,
  defaultDir = 'down',
  defaultState = 'idle',
  intervalMs = 180,
}: UseSpriteAnimationOptions) {
  const [tick, setTick] = useState(0);
  const { reduceAnimations } = usePerformanceSettings();
  const hasAura =
    Boolean(equippedCrownAccessory && equippedCrownAccessory !== 'none') ||
    Boolean(ascensionId);
  const elapsedMsRef = useRef(0);

  useEffect(() => {
    if (reduceAnimations) return;
    let rafId = 0;
    const startMs = performance.now();
    let lastStep = -1;
    const stepMs = Math.max(16, intervalMs);

    const loop = (now: number) => {
      const elapsed = now - startMs;
      elapsedMsRef.current = elapsed;
      if (hasAura) {
        setTick((t) => (t + 1) % 60000);
      } else {
        const nextStep = Math.floor(elapsed / stepMs);
        if (nextStep !== lastStep) {
          lastStep = nextStep;
          setTick(nextStep % 60000);
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hasAura, intervalMs, reduceAnimations]);

  const visualKey = SpriteManager.resolveVisualKey({
    archetype,
    equippedSpriteSkin,
    tier,
    ascensionId,
    druidForm,
    equippedSpecialisationId,
    unlockedSpecialisationIds,
    unlockedSubClasses,
  } as HeroBuildState);

  useEffect(() => {
    if (!isHdHeroSpriteKey(visualKey)) return;
    return subscribeHdHeroSpriteLoad(() => setTick((t) => (t + 1) % 60000));
  }, [visualKey]);

  const renderCanvas = useCallback(
    (
      canvas: HTMLCanvasElement | null,
      dirOrScale: Direction4 | number = defaultDir,
      state: AnimState = defaultState,
      scale = 2
    ) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = false;
      const width = canvas.width || 64;
      const height = canvas.height || 64;
      ctx.clearRect(0, 0, width, height);

      const actualDir: Direction4 = typeof dirOrScale === 'string' ? dirOrScale : defaultDir;
      const actualScale = typeof dirOrScale === 'number' ? dirOrScale / 32 : scale;

      const animStep = Math.floor(elapsedMsRef.current / Math.max(1, intervalMs));
      const frameIdx =
        state === 'walk'
          ? animStep % 4
          : state === 'idle'
          ? Math.floor(animStep / 2) % 2
          : 0;

      drawCharacterFrame32(
        ctx,
        visualKey,
        actualDir,
        state,
        frameIdx,
        Math.floor((width - 32 * actualScale) / 2),
        Math.floor((height - 32 * actualScale) / 2),
        actualScale,
        {
          crownAccessory: equippedCrownAccessory,
          ascensionId,
          druidForm,
          showAura: true,
        }
      );
    },
    [
      visualKey,
      tick,
      intervalMs,
      defaultDir,
      defaultState,
      equippedCrownAccessory,
      ascensionId,
      druidForm,
    ]
  );

  return {
    tick,
    visualKey,
    renderCanvas,
  };
}
