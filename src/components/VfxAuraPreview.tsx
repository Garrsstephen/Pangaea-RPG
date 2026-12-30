import { useEffect, useRef } from 'react';
import type { CrownAccessoryId } from '../types/game';
import {
  drawCharacterBackVfxAura,
  drawCharacterFrontVfxAura,
  VFX_AURA_THEMES,
} from '../utils/sprites/vfxAuraRenderer';
import { usePerformanceSettings } from '../utils/performanceSettings';

interface VfxAuraPreviewProps {
  auraId: CrownAccessoryId;
  size?: number;
  unlocked?: boolean;
  className?: string;
}

export function VfxAuraPreview({
  auraId,
  size = 42,
  unlocked = true,
  className = '',
}: VfxAuraPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reduceAnimations, vfxQuality } = usePerformanceSettings();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nativeDpr =
      typeof window !== 'undefined'
        ? Math.max(1, window.devicePixelRatio || 1)
        : 1;
    const dpr = Math.min(3, Math.max(2, nativeDpr));
    const renderSize = Math.round(size * dpr);
    if (canvas.width !== renderSize || canvas.height !== renderSize) {
      canvas.width = renderSize;
      canvas.height = renderSize;
    }

    const pad = Math.round(renderSize * 0.06);
    const auraBox = renderSize - pad * 2;
    const shouldAnimate = unlocked && !reduceAnimations && vfxQuality !== 'minimal';
    let rafId = 0;

    const renderFrame = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, renderSize, renderSize);

      const t = shouldAnimate ? now : 1200;
      drawCharacterBackVfxAura(ctx, auraId, pad, pad, auraBox, t, vfxQuality);

      // Subtle dark hero silhouette core in center so the aura framing is obvious
      const theme = auraId !== 'none' ? VFX_AURA_THEMES[auraId] : undefined;
      const cx = renderSize * 0.5;
      const cy = renderSize * 0.54;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 14, 20, 0.86)';
      ctx.beginPath();
      ctx.arc(cx, cy - auraBox * 0.13, auraBox * 0.095, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      const rx = cx - auraBox * 0.13;
      const ry = cy - auraBox * 0.02;
      const rw = auraBox * 0.26;
      const rh = auraBox * 0.24;
      const rr = Math.min(auraBox * 0.06, rw * 0.5, rh * 0.5);
      if (typeof (ctx as CanvasRenderingContext2D & { roundRect?: unknown }).roundRect === 'function') {
        ctx.roundRect(rx, ry, rw, rh, rr);
      } else {
        ctx.moveTo(rx + rr, ry);
        ctx.lineTo(rx + rw - rr, ry);
        ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
        ctx.lineTo(rx + rw, ry + rh - rr);
        ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
        ctx.lineTo(rx + rr, ry + rh);
        ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
        ctx.lineTo(rx, ry + rr);
        ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
        ctx.closePath();
      }
      ctx.fill();
      if (theme) {
        ctx.strokeStyle = theme.spark;
        ctx.globalAlpha = unlocked ? 0.62 : 0.25;
        ctx.lineWidth = Math.max(1, auraBox * 0.02);
        ctx.stroke();
      }
      ctx.restore();

      drawCharacterFrontVfxAura(ctx, auraId, pad, pad, auraBox, t, vfxQuality);

      if (shouldAnimate) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [auraId, size, unlocked, reduceAnimations, vfxQuality]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size, imageRendering: 'auto' }}
      className={`shrink-0 ${unlocked ? '' : 'grayscale opacity-45'} ${className}`}
      aria-hidden="true"
    />
  );
}
