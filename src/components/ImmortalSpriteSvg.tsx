import React, { useEffect, useRef, useState } from 'react';
import type { ImmortalId } from '../data/realmImmortalData';
import { getHdHeroSpriteCanvas, subscribeHdHeroSpriteLoad } from '../utils/sprites/hdHeroSprites';
import { getHdMobOrBossCanvas, subscribeHdMobSpriteLoad } from '../utils/sprites/hdMobSprites';
import { getStoryBossSpriteCanvas } from '../utils/sprites/storyBossSprites';

interface ImmortalSpriteSvgProps {
  immortalId: ImmortalId;
  size?: number;
  className?: string;
  flipX?: boolean;
}

export const ImmortalSpriteSvg: React.FC<ImmortalSpriteSvgProps> = ({
  immortalId,
  size = 160,
  className = '',
  flipX = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hdRev, setHdRev] = useState(0);

  useEffect(() => {
    const resolveCanvas = () =>
      getStoryBossSpriteCanvas(immortalId) ??
      getHdHeroSpriteCanvas(immortalId) ??
      getHdMobOrBossCanvas(immortalId);
    if (resolveCanvas()) return;
    const onLoad = () => {
      if (resolveCanvas()) setHdRev((r) => r + 1);
    };
    const u1 = subscribeHdHeroSpriteLoad(onLoad);
    const u2 = subscribeHdMobSpriteLoad(onLoad);
    return () => {
      u1();
      u2();
    };
  }, [immortalId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr =
      typeof window !== 'undefined'
        ? Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)))
        : 1;
    const renderSize = size * dpr;
    if (canvas.width !== renderSize || canvas.height !== renderSize) {
      canvas.width = renderSize;
      canvas.height = renderSize;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, renderSize, renderSize);

    const spriteCanvas =
      getStoryBossSpriteCanvas(immortalId) ??
      getHdHeroSpriteCanvas(immortalId) ??
      getHdMobOrBossCanvas(immortalId);
    if (spriteCanvas) {
      if (flipX) {
        ctx.setTransform(-1, 0, 0, 1, renderSize, 0);
      }
      const pad = Math.round(renderSize * 0.03);
      const drawW = renderSize - pad * 2;
      ctx.drawImage(spriteCanvas, pad, pad, drawW, drawW);
      if (flipX) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
  }, [immortalId, size, hdRev, flipX]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`pixelated select-none shrink-0 ${className}`.trim()}
      role="img"
      aria-label={immortalId}
    />
  );
};
