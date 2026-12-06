// Shared 64-bit Pixel-Art Matte Cleaner, 1-Bit Alpha Thresholder & 1px Dark Ink Outline Engine
// Eliminates all white/light-grey anti-aliased edge halos from .webp/.jpg/.png sprite sheets
// and offscreen generated canvases while preserving crisp 1-bit silhouettes & dark pixel outlines.

export interface CrispOutlineOptions {
  /** Alpha threshold for 1-bit snapping: alpha < threshold -> 0, alpha >= threshold -> 255. Default 200. */
  alphaThreshold?: number;
  /** Dark ink border color matching the hero sprites' deep charcoal outline. Default '#11131B'. */
  outlineHex?: string;
  /** Whether to reinforce exposed light edges with a 1px dark shadow/ink outline pixel. Default true. */
  reinforceDarkOutline?: boolean;
  /** Whether to prune isolated 1px orphan dust specks left by JPEG/WebP compression. Default true. */
  pruneStrayDust?: boolean;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = parseInt(clean, 16) || 0x11131b;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Broad light-neutral background detector catching pure white AND JPEG/WebP compression haze
 * when flood-filling strictly from exterior cell borders.
 */
export function isSpriteBackdropNeutral(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  const mean = (r + g + b) / 3;
  return (mean >= 220 && min >= 198 && sat <= 34) || (min >= 228 && sat <= 24);
}

/**
 * Strict pure-white detector for enclosed backdrop pockets (between limbs, antlers, weapons, wings)
 * while protecting specular highlights inside metal/ice armor.
 */
export function isEnclosedWhitePocket(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 240 && max - min <= 16;
}

/**
 * Performs 2-pass exterior anti-halo fringe stripping & de-matting directly on RGBA pixel data
 * after exterior BFS + enclosed pocket detection. Outputs strict 1-bit alpha (0 or 255).
 */
export function stripWhiteHaloAndSnapAlpha(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  isBg: Uint8Array
): void {
  const total = w * h;

  // Pass 1: Strip any bright neutral/washed-out fringe pixel touching exterior background (8-connected)
  const peel1 = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const x = i % w;
    const y = (i - x) / w;

    let touchesBg4 = false;
    let touchesBg8 = false;
    if (x > 0 && isBg[i - 1]) { touchesBg4 = true; touchesBg8 = true; }
    if (x < w - 1 && isBg[i + 1]) { touchesBg4 = true; touchesBg8 = true; }
    if (y > 0 && isBg[i - w]) { touchesBg4 = true; touchesBg8 = true; }
    if (y < h - 1 && isBg[i + w]) { touchesBg4 = true; touchesBg8 = true; }
    if (!touchesBg8) {
      if (x > 0 && y > 0 && isBg[i - w - 1]) touchesBg8 = true;
      else if (x < w - 1 && y > 0 && isBg[i - w + 1]) touchesBg8 = true;
      else if (x > 0 && y < h - 1 && isBg[i + w - 1]) touchesBg8 = true;
      else if (x < w - 1 && y < h - 1 && isBg[i + w + 1]) touchesBg8 = true;
    }
    if (!touchesBg8) continue;

    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max - min;
    const mean = (r + g + b) / 3;

    // Strip near-white and grey-white JPEG/WebP anti-aliased border halo pixels
    if (
      (touchesBg4 && mean >= 176 && sat <= 42) ||
      (touchesBg4 && mean >= 206 && sat <= 68) ||
      (touchesBg8 && mean >= 202 && sat <= 34)
    ) {
      peel1[i] = 1;
    }
  }
  for (let i = 0; i < total; i++) {
    if (peel1[i]) isBg[i] = 1;
  }

  // Pass 2: Peel secondary faint white fringe newly exposed on 4-connected edges
  const peel2 = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    let bgCount = 0;
    if (x > 0 && isBg[i - 1]) bgCount++;
    if (x < w - 1 && isBg[i + 1]) bgCount++;
    if (y > 0 && isBg[i - w]) bgCount++;
    if (y < h - 1 && isBg[i + w]) bgCount++;
    if (bgCount === 0) continue;

    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const mean = (r + g + b) / 3;

    if ((mean >= 196 && sat <= 34) || (bgCount >= 2 && mean >= 166 && sat <= 36)) {
      peel2[i] = 1;
    }
  }
  for (let i = 0; i < total; i++) {
    if (peel2[i]) isBg[i] = 1;
  }

  // Pass 3: De-matte any remaining pale-grey border pixel touching dark outline pixels into deep charcoal ink
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (isBg[i]) {
      data[p + 3] = 0;
      continue;
    }
    data[p + 3] = 255;

    const x = i % w;
    const y = (i - x) / w;
    const touchesBg =
      (x > 0 && isBg[i - 1]) ||
      (x < w - 1 && isBg[i + 1]) ||
      (y > 0 && isBg[i - w]) ||
      (y < h - 1 && isBg[i + w]);
    if (!touchesBg) continue;

    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const mean = (r + g + b) / 3;

    // Check if an adjacent interior pixel is dark outline ink -> if so, this neutral edge pixel is white bleed
    if (sat <= 38 && mean >= 108) {
      let hasDarkNeighbor = false;
      const checkDark = (n: number) => {
        if (isBg[n]) return;
        const np = n * 4;
        const nLum = 0.2126 * data[np] + 0.7152 * data[np + 1] + 0.0722 * data[np + 2];
        if (nLum <= 78) hasDarkNeighbor = true;
      };
      if (x > 0) checkDark(i - 1);
      if (x < w - 1) checkDark(i + 1);
      if (y > 0) checkDark(i - w);
      if (y < h - 1) checkDark(i + w);

      if (hasDarkNeighbor) {
        if (mean >= 162) {
          // Pure white-bleed halo pixel right outside dark ink -> remove completely
          data[p + 3] = 0;
          isBg[i] = 1;
        } else {
          // Pull darkened outline pixel smoothly to deep ink
          data[p] = Math.round(r * 0.28);
          data[p + 1] = Math.round(g * 0.28);
          data[p + 2] = Math.round(b * 0.34);
        }
      }
    }
  }
}

/**
 * Post-processing pass for any offscreen sprite canvas (cutouts, portals, enhanced ascensions):
 *   1. Enforces hard 1-bit alpha (`alpha < 200 -> 0`, `alpha >= 200 -> 255`)
 *   2. Prunes isolated 1px orphan noise specks
 *   3. Strips residual near-white exterior edge pixels
 *   4. Reinforces exposed non-dark silhouette boundaries with a razor-sharp 1px dark ink outline (#11131B)
 */
export function enforceHardAlphaAndCrispOutline(
  canvas: HTMLCanvasElement,
  options?: CrispOutlineOptions
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const alphaThreshold = options?.alphaThreshold ?? 200;
  const [inkR, inkG, inkB] = parseHexRgb(options?.outlineHex ?? '#090d16');
  const reinforceDarkOutline = options?.reinforceDarkOutline ?? true;
  const pruneStrayDust = options?.pruneStrayDust ?? true;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = w * h;

  // 1. Strict 1-bit alpha threshold: alpha < 200 -> 0, alpha >= 200 -> 255
  const opaque = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (d[p + 3] < alphaThreshold) {
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
    } else {
      d[p + 3] = 255;
      opaque[i] = 1;
    }
  }

  // 2. Strip stray near-white/pale-grey single-pixel halo fringes still sitting on outer boundary
  const stripFringe = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (!opaque[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    let emptyNeighbors = 0;
    if (x === 0 || !opaque[i - 1]) emptyNeighbors++;
    if (x === w - 1 || !opaque[i + 1]) emptyNeighbors++;
    if (y === 0 || !opaque[i - w]) emptyNeighbors++;
    if (y === h - 1 || !opaque[i + w]) emptyNeighbors++;
    if (emptyNeighbors === 0) continue;

    // Isolated 1px dust speck with 0 opaque 4-neighbors
    if (pruneStrayDust && emptyNeighbors === 4) {
      stripFringe[i] = 1;
      continue;
    }

    const p = i * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const mean = (r + g + b) / 3;

    if (mean >= 198 && sat <= 34) {
      // Only peel if adjacent to a darker interior pixel (protects genuine bright ice/lightning tips)
      let hasDarkAdj = false;
      const checkAdj = (n: number) => {
        if (!opaque[n]) return;
        const np = n * 4;
        const nLum = 0.2126 * d[np] + 0.7152 * d[np + 1] + 0.0722 * d[np + 2];
        if (nLum <= 85) hasDarkAdj = true;
      };
      if (x > 0) checkAdj(i - 1);
      if (x < w - 1) checkAdj(i + 1);
      if (y > 0) checkAdj(i - w);
      if (y < h - 1) checkAdj(i + w);
      if (hasDarkAdj || emptyNeighbors >= 3) {
        stripFringe[i] = 1;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (stripFringe[i]) {
      opaque[i] = 0;
      const p = i * 4;
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
    }
  }

  // 3. Crisp 1px dark shadow/ink silhouette border wherever an exposed edge pixel is light/bright
  if (reinforceDarkOutline) {
    const addInk = new Uint8Array(total);
    for (let y = 1; y < h - 1; y++) {
      const rowOff = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = rowOff + x;
        if (opaque[idx]) continue;

        // Check 4-connected opaque neighbors: if any neighbor is a bright non-dark silhouette edge,
        // place a crisp 1px dark ink pixel here so the sprite silhouette stays razor-sharp against dark backgrounds.
        let needsInk = false;
        const checkNeighbor = (n: number) => {
          if (!opaque[n]) return;
          const np = n * 4;
          const lum = 0.2126 * d[np] + 0.7152 * d[np + 1] + 0.0722 * d[np + 2];
          if (lum > 64) {
            needsInk = true;
          }
        };
        checkNeighbor(idx - 1);
        checkNeighbor(idx + 1);
        checkNeighbor(idx - w);
        checkNeighbor(idx + w);

        if (needsInk) {
          addInk[idx] = 1;
        }
      }
    }

    for (let i = 0; i < total; i++) {
      if (addInk[i]) {
        const p = i * 4;
        d[p] = inkR;
        d[p + 1] = inkG;
        d[p + 2] = inkB;
        d[p + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Crops a tight bounding box from a source sprite canvas and scales it via strict
 * nearest-neighbor (`imageSmoothingEnabled = false`) into a crisp square `outSize x outSize` canvas,
 * followed by 1-bit alpha enforcement and 1px dark ink outline cleanup.
 */
export function cropAndFinalizePixelSprite(
  srcCanvas: HTMLCanvasElement,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  outSize: number,
  padRatio = 0.05,
  outlineOpts?: CrispOutlineOptions
): HTMLCanvasElement {
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh);
  const pad = Math.max(2, Math.round(side * padRatio));
  const cropSide = side + pad * 2;

  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!octx) return srcCanvas;

  octx.imageSmoothingEnabled = false;
  const dx = Math.round(((cropSide - bw) / 2 / cropSide) * outSize);
  const dy = Math.round(((cropSide - bh) / 2 / cropSide) * outSize);
  const dw = Math.max(1, Math.round((bw / cropSide) * outSize));
  const dh = Math.max(1, Math.round((bh / cropSide) * outSize));
  octx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);

  return enforceHardAlphaAndCrispOutline(out, outlineOpts);
}
