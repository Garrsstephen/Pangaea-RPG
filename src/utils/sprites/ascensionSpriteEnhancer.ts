// Pure 64-bit Pixel-Art Finalization Pass for Tier 10 Class Ascension sprites (256x256 space).
// Legacy smooth anti-aliased vector/gradient/shadowBlur overlays have been replaced with crisp
// bespoke 64-bit pixel-art Ascension sheets; this pass guarantees strict nearest-neighbor rendering,
// 1-bit binary alpha cleanup (zero white halos), and a crisp #090d16 dark pixel outline.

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

  ctx.imageSmoothingEnabled = false;
  const dx = Math.round((size - baseCanvas.width) / 2);
  const dy = Math.round((size - baseCanvas.height) / 2);
  ctx.drawImage(baseCanvas, dx, dy);

  return enforceHardAlphaAndCrispOutline(out, {
    alphaThreshold: 200,
    outlineHex: '#090d16',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
  });
}
