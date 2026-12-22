// Shared Painterly Dark-Fantasy & Pixel-Art Matte Cleaner, Alpha Enhancer & Ink Outline Engine
// Eliminates white/grey anti-aliased edge halos from .webp/.jpg/.png sprite assets while unifying
// every character, summon, boss, and prop with crisp #090C14 ink lines and rich painted contrast.

export interface CrispOutlineOptions {
  /** Alpha threshold for 1-bit snapping: alpha < threshold -> 0, alpha >= threshold -> 255. Default 200. */
  alphaThreshold?: number;
  /** Dark ink border color matching the hero sprites' deep charcoal outline. Default '#090C14'. */
  outlineHex?: string;
  /** Whether to reinforce exposed light edges with a crisp dark shadow/ink outline pixel. Default true. */
  reinforceDarkOutline?: boolean;
  /** Whether to prune isolated 1px orphan dust specks left by JPEG/WebP compression. Default true. */
  pruneStrayDust?: boolean;
  /** Preserve smooth painted anti-aliased silhouettes and rich shading instead of nearest-neighbor 1-bit crunch. */
  painterly?: boolean;
  /** Apply unified dark high-fantasy ink & metallic trim tonal pass. Default true. */
  applyStylePass?: boolean;
}

export type TaggedSpriteCanvas = HTMLCanvasElement & { __painterly?: boolean };

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = parseInt(clean, 16) || 0x090c14;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Broad light-neutral background detector catching white, #EAEAEA studio backdrops, AND JPEG/WebP haze
 * when flood-filling strictly from exterior cell borders.
 */
export function isSpriteBackdropNeutral(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  const mean = (r + g + b) / 3;
  return (mean >= 220 && min >= 198 && sat <= 34) || (min >= 224 && sat <= 24);
}

/**
 * Neutral white / studio-grey detector for enclosed backdrop pockets (between limbs, antlers, bows, staves)
 * while protecting specular highlights and bright elemental/rune glints.
 */
export function isEnclosedWhitePocket(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 224 && max - min <= 14;
}

/**
 * Applies a unified stylized dark high-fantasy painterly grading pass:
 * - Deepens ink shadows cleanly toward #090C14 without crushing midtone detail
 * - Enhances metallic silver/antique bronze-gold & elemental rune color richness
 * - Adds subtle crisp dark micro-edge contrast for readable silhouettes
 */
export function applyDarkFantasyStylePass(
  canvas: HTMLCanvasElement,
  opts?: { contrast?: number; inkPull?: number; vibrance?: number; sharpen?: number }
): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 2 || h <= 2) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const srcCopy = new Uint8ClampedArray(d);
  const contrast = opts?.contrast ?? 1.1;
  const inkPull = opts?.inkPull ?? 0.16;
  const vibrance = opts?.vibrance ?? 0.14;
  const sharpen = opts?.sharpen ?? 0.18;

  const clampByte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const a = srcCopy[p + 3];
      if (a < 24) continue;

      let r = srcCopy[p];
      let g = srcCopy[p + 1];
      let b = srcCopy[p + 2];

      // 1. Filmic contrast S-curve + cool deep-ink shadow anchor (#090C14)
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      if (lum < 0.24) {
        const t = Math.max(0, (0.24 - lum) / 0.24) * inkPull;
        r = r * (1 - t) + 9 * t;
        g = g * (1 - t) + 12 * t;
        b = b * (1 - t) + 20 * t;
      }

      const nr = ((r / 255 - 0.5) * contrast + 0.5) * 255;
      const ng = ((g / 255 - 0.5) * contrast + 0.5) * 255;
      const nb = ((b / 255 - 0.5) * contrast + 0.5) * 255;
      r = nr;
      g = ng;
      b = nb;

      // 2. Subtle vibrance lift on non-neutral midtones (runes, gold trim, cloaks, VFX) without clipping grays
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const satNorm = maxC > 1 ? (maxC - minC) / 255 : 0;
      if (satNorm > 0.06 && lum > 0.12 && lum < 0.92) {
        const boost = 1 + vibrance * (1 - satNorm * 0.65);
        const avg = (r + g + b) / 3;
        r = avg + (r - avg) * boost;
        g = avg + (g - avg) * boost;
        b = avg + (b - avg) * boost;
      }

      // 3. Lightweight interior micro-sharpen to keep engraved armor & ink lines razor crisp after scaling
      if (sharpen > 0 && x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const aL = srcCopy[(i - 1) * 4 + 3];
        const aR = srcCopy[(i + 1) * 4 + 3];
        const aU = srcCopy[(i - w) * 4 + 3];
        const aD = srcCopy[(i + w) * 4 + 3];
        if (aL >= 200 && aR >= 200 && aU >= 200 && aD >= 200) {
          const lapR = 4 * srcCopy[p] - srcCopy[(i - 1) * 4] - srcCopy[(i + 1) * 4] - srcCopy[(i - w) * 4] - srcCopy[(i + w) * 4];
          const lapG = 4 * srcCopy[p + 1] - srcCopy[(i - 1) * 4 + 1] - srcCopy[(i + 1) * 4 + 1] - srcCopy[(i - w) * 4 + 1] - srcCopy[(i + w) * 4 + 1];
          const lapB = 4 * srcCopy[p + 2] - srcCopy[(i - 1) * 4 + 2] - srcCopy[(i + 1) * 4 + 2] - srcCopy[(i - w) * 4 + 2] - srcCopy[(i + w) * 4 + 2];
          r += lapR * sharpen;
          g += lapG * sharpen;
          b += lapB * sharpen;
        }
      }

      d[p] = clampByte(r);
      d[p + 1] = clampByte(g);
      d[p + 2] = clampByte(b);
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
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
      (touchesBg8 && mean >= 200 && sat <= 34)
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

    if ((mean >= 192 && sat <= 34) || (bgCount >= 2 && mean >= 164 && sat <= 36)) {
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

    if (sat <= 38 && mean >= 106) {
      let hasDarkNeighbor = false;
      const checkDark = (n: number) => {
        if (isBg[n]) return;
        const np = n * 4;
        const nLum = 0.2126 * data[np] + 0.7152 * data[np + 1] + 0.0722 * data[np + 2];
        if (nLum <= 82) hasDarkNeighbor = true;
      };
      if (x > 0) checkDark(i - 1);
      if (x < w - 1) checkDark(i + 1);
      if (y > 0) checkDark(i - w);
      if (y < h - 1) checkDark(i + w);

      if (hasDarkNeighbor) {
        if (mean >= 158) {
          data[p + 3] = 0;
          isBg[i] = 1;
        } else {
          data[p] = Math.round(r * 0.26);
          data[p + 1] = Math.round(g * 0.27);
          data[p + 2] = Math.round(b * 0.34);
        }
      }
    }
  }
}

/**
 * Removes detached 8-connected alpha islands smaller than `minArea` pixels
 * (JPEG/WebP compression flecks, stray border dots) while keeping weapons/eyes/halos intact.
 */
export function pruneSmallAlphaComponents(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  minArea = 5,
  alphaCut = 28
): void {
  const total = w * h;
  if (total <= 0 || minArea <= 1) return;
  const visited = new Uint8Array(total);
  const comp = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (visited[i] || data[i * 4 + 3] < alphaCut) continue;
    let head = 0;
    let tail = 0;
    visited[i] = 1;
    comp[tail++] = i;

    while (head < tail) {
      const cur = comp[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const xMin = cx > 0 ? cx - 1 : 0;
      const xMax = cx < w - 1 ? cx + 1 : w - 1;
      const yMin = cy > 0 ? cy - 1 : 0;
      const yMax = cy < h - 1 ? cy + 1 : h - 1;
      for (let ny = yMin; ny <= yMax; ny++) {
        const rowOff = ny * w;
        for (let nx = xMin; nx <= xMax; nx++) {
          const n = rowOff + nx;
          if (!visited[n] && data[n * 4 + 3] >= alphaCut) {
            visited[n] = 1;
            comp[tail++] = n;
          }
        }
      }
    }

    if (tail < minArea) {
      for (let k = 0; k < tail; k++) {
        const p = comp[k] * 4;
        data[p] = 0;
        data[p + 1] = 0;
        data[p + 2] = 0;
        data[p + 3] = 0;
      }
    }
  }
}

/**
 * Cleans pre-sliced transparent WebP atlas cells:
 *   1. Trims `trimEdgePx` outer perimeter so grid dividers or neighbor cell pixels never bleed in.
 *   2. Removes residual light-neutral WebP matte halos and un-premultiplies soft edge pixels.
 *   3. Prunes detached compression dust specks (< `pruneDustArea` px).
 *   4. Applies cohesive dark high-fantasy tonal pass without jagged 1-bit pixel crunch.
 */
export function cleanTransparentCutoutCanvas(
  canvas: HTMLCanvasElement,
  options?: {
    trimEdgePx?: number;
    pruneDustArea?: number;
    applyStylePass?: boolean;
  }
): TaggedSpriteCanvas {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 4 || h <= 4) return canvas as TaggedSpriteCanvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas as TaggedSpriteCanvas;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = w * h;
  const trim = Math.max(0, options?.trimEdgePx ?? 1);

  if (trim > 0) {
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      const onEdgeY = y < trim || y >= h - trim;
      for (let x = 0; x < w; x++) {
        if (onEdgeY || x < trim || x >= w - trim) {
          const p = (rowOff + x) * 4;
          d[p] = 0;
          d[p + 1] = 0;
          d[p + 2] = 0;
          d[p + 3] = 0;
        }
      }
    }
  }

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const a = d[p + 3];
    if (a < 26) {
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
      continue;
    }
    if (a < 242) {
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const mean = (r + g + b) / 3;
      if ((a < 128 && mean >= 156 && sat <= 46) || (a < 204 && mean >= 184 && sat <= 38)) {
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
        d[p + 3] = 0;
        continue;
      }
      // Color-decontaminate semi-transparent edges matted against white/light backdrop
      const alphaNorm = a / 255;
      if (mean > 118 && alphaNorm > 0.22) {
        const bgEstimate = 242;
        const factor = 1 - alphaNorm;
        d[p] = Math.max(0, Math.min(255, Math.round((r - bgEstimate * factor) / alphaNorm)));
        d[p + 1] = Math.max(0, Math.min(255, Math.round((g - bgEstimate * factor) / alphaNorm)));
        d[p + 2] = Math.max(0, Math.min(255, Math.round((b - bgEstimate * factor) / alphaNorm)));
      }
    }
  }

  // Peel 1px bright neutral border fringe touching empty alpha & neighboring dark ink
  const peel = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (d[p + 3] < 200) continue;
    const x = i % w;
    const y = (i - x) / w;
    const touchesEmpty =
      (x > 0 && d[(i - 1) * 4 + 3] < 26) ||
      (x < w - 1 && d[(i + 1) * 4 + 3] < 26) ||
      (y > 0 && d[(i - w) * 4 + 3] < 26) ||
      (y < h - 1 && d[(i + w) * 4 + 3] < 26);
    if (!touchesEmpty) continue;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const mean = (r + g + b) / 3;
    if (mean >= 204 && sat <= 30) {
      let hasDarkAdj = false;
      const checkDark = (n: number) => {
        const np = n * 4;
        if (d[np + 3] < 160) return;
        const lum = 0.2126 * d[np] + 0.7152 * d[np + 1] + 0.0722 * d[np + 2];
        if (lum <= 96) hasDarkAdj = true;
      };
      if (x > 0) checkDark(i - 1);
      if (x < w - 1) checkDark(i + 1);
      if (y > 0) checkDark(i - w);
      if (y < h - 1) checkDark(i + w);
      if (hasDarkAdj) peel[i] = 1;
    }
  }
  for (let i = 0; i < total; i++) {
    if (!peel[i]) continue;
    const p = i * 4;
    d[p] = 0;
    d[p + 1] = 0;
    d[p + 2] = 0;
    d[p + 3] = 0;
  }

  pruneSmallAlphaComponents(d, w, h, options?.pruneDustArea ?? 5, 26);
  ctx.putImageData(img, 0, 0);

  if (options?.applyStylePass !== false) {
    applyDarkFantasyStylePass(canvas, { contrast: 1.06, inkPull: 0.12, vibrance: 0.12, sharpen: 0.12 });
  }

  const tagged = canvas as TaggedSpriteCanvas;
  tagged.__painterly = true;
  return tagged;
}

/**
 * Smooth painterly silhouette cleaner for high-detail dark-fantasy RPG artwork:
 * preserves clean anti-aliased edge gradients while eliminating bright matte fringes,
 * pruning orphan specks, and anchoring bright silhouettes with a crisp #090C14 ink rim.
 */
function finalizePainterlyInkCutout(
  canvas: HTMLCanvasElement,
  options?: CrispOutlineOptions
): TaggedSpriteCanvas {
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return canvas as TaggedSpriteCanvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas as TaggedSpriteCanvas;

  const [inkR, inkG, inkB] = parseHexRgb(options?.outlineHex ?? '#090c14');
  const reinforceDarkOutline = options?.reinforceDarkOutline ?? true;

  if (options?.applyStylePass !== false) {
    applyDarkFantasyStylePass(canvas, { contrast: 1.1, inkPull: 0.16, vibrance: 0.14, sharpen: 0.18 });
  }

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = w * h;

  // Clean pale semi-transparent halo fringe & decontaminate soft border pixels instead of blocky 1-bit snapping
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const a = d[p + 3];
    if (a < 52) {
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
      continue;
    }
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const mean = (r + g + b) / 3;
    if (a < 210 && mean >= 172 && sat <= 40) {
      d[p] = 0;
      d[p + 1] = 0;
      d[p + 2] = 0;
      d[p + 3] = 0;
    } else if (a < 238) {
      if (sat <= 34 && mean >= 126) {
        d[p] = inkR;
        d[p + 1] = inkG;
        d[p + 2] = inkB;
        d[p + 3] = Math.min(255, Math.round(a * 1.18));
      } else if (mean > 110) {
        const alphaNorm = a / 255;
        const factor = 1 - alphaNorm;
        d[p] = Math.max(0, Math.min(255, Math.round((r - 240 * factor) / alphaNorm)));
        d[p + 1] = Math.max(0, Math.min(255, Math.round((g - 240 * factor) / alphaNorm)));
        d[p + 2] = Math.max(0, Math.min(255, Math.round((b - 240 * factor) / alphaNorm)));
      }
    }
  }

  // Prune detached compression flecks (< 5px connected components)
  pruneSmallAlphaComponents(d, w, h, 5, 40);

  // Subtle dark-ink rim reinforcement where bright exposed pixels meet empty space
  if (reinforceDarkOutline) {
    const addInk = new Uint8Array(total);
    for (let y = 1; y < h - 1; y++) {
      const rowOff = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = rowOff + x;
        if (d[idx * 4 + 3] > 28) continue;
        let brightAdj = false;
        const check = (n: number) => {
          const np = n * 4;
          if (d[np + 3] < 205) return;
          const lum = 0.2126 * d[np] + 0.7152 * d[np + 1] + 0.0722 * d[np + 2];
          if (lum > 56) brightAdj = true;
        };
        check(idx - 1);
        check(idx + 1);
        check(idx - w);
        check(idx + w);
        if (brightAdj) addInk[idx] = 1;
      }
    }
    for (let i = 0; i < total; i++) {
      if (!addInk[i]) continue;
      const p = i * 4;
      d[p] = inkR;
      d[p + 1] = inkG;
      d[p + 2] = inkB;
      d[p + 3] = 215;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tagged = canvas as TaggedSpriteCanvas;
  tagged.__painterly = true;
  return tagged;
}

/**
 * Post-processing pass for any offscreen sprite canvas (cutouts, portals, enhanced ascensions):
 *   1. Enforces hard 1-bit alpha (`alpha < 200 -> 0`, `alpha >= 200 -> 255`)
 *   2. Prunes isolated 1px orphan noise specks
 *   3. Strips residual near-white exterior edge pixels
 *   4. Reinforces exposed non-dark silhouette boundaries with a razor-sharp 1px dark ink outline (#090C14)
 */
export function enforceHardAlphaAndCrispOutline(
  canvas: HTMLCanvasElement,
  options?: CrispOutlineOptions
): TaggedSpriteCanvas {
  if (options?.painterly) {
    return finalizePainterlyInkCutout(canvas, options);
  }
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return canvas as TaggedSpriteCanvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas as TaggedSpriteCanvas;

  if (options?.applyStylePass !== false) {
    applyDarkFantasyStylePass(canvas, { contrast: 1.07, inkPull: 0.14, vibrance: 0.1, sharpen: 0.1 });
  }

  const alphaThreshold = options?.alphaThreshold ?? 200;
  const [inkR, inkG, inkB] = parseHexRgb(options?.outlineHex ?? '#090c14');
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
  const tagged = canvas as TaggedSpriteCanvas;
  tagged.__painterly = true;
  return tagged;
}

/**
 * Crops a tight bounding box from a source sprite canvas and scales it cleanly into `outSize x outSize`,
 * using high-quality painterly resampling when `outlineOpts?.painterly` is true, or crisp scaling + dark-ink outline cleanup.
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
): TaggedSpriteCanvas {
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh);
  const pad = Math.max(2, Math.round(side * padRatio));
  const cropSide = side + pad * 2;

  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!octx) return srcCanvas as TaggedSpriteCanvas;

  if (outlineOpts?.painterly) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
  } else {
    octx.imageSmoothingEnabled = false;
  }
  const dx = Math.round(((cropSide - bw) / 2 / cropSide) * outSize);
  const dy = Math.round(((cropSide - bh) / 2 / cropSide) * outSize);
  const dw = Math.max(1, Math.round((bw / cropSide) * outSize));
  const dh = Math.max(1, Math.round((bh / cropSide) * outSize));
  octx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);

  return enforceHardAlphaAndCrispOutline(out, outlineOpts);
}
