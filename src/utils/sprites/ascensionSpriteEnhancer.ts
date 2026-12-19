// Dark High-Fantasy Painterly Finalization Pass for Tier 10 Class Ascension sprites.

import type { AscensionSpriteKey } from '../../data/ascensionData';
import { enforceHardAlphaAndCrispOutline } from './spriteEdgeCleaner';

export function enhanceAscensionCanvas(
  baseCanvas: HTMLCanvasElement,
  _ascensionKey: AscensionSpriteKey
): HTMLCanvasElement {
  const size = Math.max(baseCanvas.width, baseCanvas.height, 256);
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return baseCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const dx = Math.round((size - baseCanvas.width) / 2);
  const dy = Math.round((size - baseCanvas.height) / 2);
  ctx.drawImage(baseCanvas, dx, dy);

  return enforceHardAlphaAndCrispOutline(out, {
    alphaThreshold: 200,
    outlineHex: '#090c14',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
    painterly: true,
    applyStylePass: true,
  });
}
