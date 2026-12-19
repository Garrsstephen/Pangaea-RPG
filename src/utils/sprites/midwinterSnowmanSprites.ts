// 64-bit pixel-art sprite slicer & transparent dark-slate chroma-key loader
// for Midwinter Snowman enemies (Yule Goliath + Rime Bruiser) and Yule Goliath's 5 signature weapons.

import {
  createCoalescedNotifier,
  disposeCanvas,
  enqueueImageLoad,
} from './hdSpriteQueue';

export const SNOWMAN_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_es4pe4es4pe4es4p_9026b445.webp';

export const YULE_WEAPONS_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_e64w87e64w87e64w_bbd977d1.webp';

export type MidwinterSnowmanSpriteKey =
  | 'yule_goliath'
  | 'rime_bruiser';

export type MidwinterWeaponSpriteKey =
  | 'item_yule_runed_greatsword'
  | 'item_glacial_craghammer'
  | 'item_yule_rimefang_daggers'
  | 'item_hearth_shard_staff'
  | 'item_yule_ember_battleaxe'
  | 'item_packed_rime_core'
  | 'item_charred_coal_ember'
  | 'item_frost_bound_birch_twig'
  | 'item_yule_goliath_trophy';

interface NormalizedCropRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Optional scale boost when fitting inside square output canvas */
  padRatio?: number;
}

// Single canonical full sprite cells for Yule Goliath & Rime Bruiser
const SNOWMAN_CELL_RECTS: Record<MidwinterSnowmanSpriteKey, NormalizedCropRect> = {
  yule_goliath: { x0: 0.01, y0: 0.01, x1: 0.255, y1: 0.265, padRatio: 0.04 },
  rime_bruiser: { x0: 0.51, y0: 0.02, x1: 0.75, y1: 0.265, padRatio: 0.06 },
};

// Exact 5-weapon bounding rects on the attached Yule Goliath Weapons Sheet
const YULE_WEAPON_RECTS: Record<
  Exclude<
    MidwinterWeaponSpriteKey,
    | 'item_packed_rime_core'
    | 'item_charred_coal_ember'
    | 'item_frost_bound_birch_twig'
    | 'item_yule_goliath_trophy'
  >,
  NormalizedCropRect
> = {
  item_yule_runed_greatsword: { x0: 0.03, y0: 0.03, x1: 0.46, y1: 0.46, padRatio: 0.06 },
  item_glacial_craghammer: { x0: 0.54, y0: 0.03, x1: 0.97, y1: 0.46, padRatio: 0.06 },
  item_yule_rimefang_daggers: { x0: 0.36, y0: 0.31, x1: 0.64, y1: 0.66, padRatio: 0.07 },
  item_hearth_shard_staff: { x0: 0.03, y0: 0.56, x1: 0.44, y1: 0.97, padRatio: 0.06 },
  item_yule_ember_battleaxe: { x0: 0.54, y0: 0.54, x1: 0.97, y1: 0.97, padRatio: 0.06 },
};

const snowmanCanvasCache = new Map<MidwinterSnowmanSpriteKey, HTMLCanvasElement>();
const weaponCanvasCache = new Map<MidwinterWeaponSpriteKey, HTMLCanvasElement>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();
const notifyListeners = createCoalescedNotifier(loadListeners);

export function subscribeMidwinterSnowmanSprites(cb: () => void): () => void {
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}

export function isMidwinterSnowmanSpriteKey(key: string): key is MidwinterSnowmanSpriteKey {
  return key in SNOWMAN_CELL_RECTS;
}

export function isMidwinterWeaponSpriteKey(key: string): key is MidwinterWeaponSpriteKey {
  return (
    key in YULE_WEAPON_RECTS ||
    key === 'item_packed_rime_core' ||
    key === 'item_charred_coal_ember' ||
    key === 'item_frost_bound_birch_twig' ||
    key === 'item_yule_goliath_trophy'
  );
}

/**
 * Flood-fill strips solid dark-slate backdrop pixels starting from the border of a cropped
 * sprite sheet cell, keeping dark outlines and bright glows crisp with zero rectangular boxes.
 */
export function sliceDarkSlateRegionToCanvas(
  img: HTMLImageElement,
  rect: NormalizedCropRect,
  outSize: number,
  tolerance = 28,
  preserveAspect = false
): HTMLCanvasElement {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const sx = Math.max(0, Math.floor(rect.x0 * iw));
  const sy = Math.max(0, Math.floor(rect.y0 * ih));
  const sw = Math.max(2, Math.min(iw - sx, Math.ceil((rect.x1 - rect.x0) * iw)));
  const sh = Math.max(2, Math.min(ih - sy, Math.ceil((rect.y1 - rect.y0) * ih)));

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return work;

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = wctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;

  // Sample border corners to lock onto the exact dark-slate backdrop RGB of this cell
  const sampleCoords = [
    [1, 1],
    [sw - 2, 1],
    [1, sh - 2],
    [sw - 2, sh - 2],
    [Math.floor(sw / 2), 1],
    [1, Math.floor(sh / 2)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sampleCount = 0;
  for (const [cx, cy] of sampleCoords) {
    const px = Math.max(0, Math.min(sw - 1, cx));
    const py = Math.max(0, Math.min(sh - 1, cy));
    const p = (py * sw + px) * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    // Only average dark-slate neutral border pixels (ignore if a glowing corner tip touches edge)
    if (r < 92 && g < 106 && b < 118 && Math.abs(r - b) < 36) {
      sumR += r;
      sumG += g;
      sumB += b;
      sampleCount++;
    }
  }
  const bgR = sampleCount > 0 ? Math.round(sumR / sampleCount) : 42;
  const bgG = sampleCount > 0 ? Math.round(sumG / sampleCount) : 54;
  const bgB = sampleCount > 0 ? Math.round(sumB / sampleCount) : 65;

  const isBgPixel = (r: number, g: number, b: number, tol: number): boolean => {
    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= tol) return true;
    // Also catch subtle JPEG compression ripples of the dark-slate backdrop
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return dist <= tol * 1.35 && maxC - minC <= 26 && b >= r - 4 && r <= bgR + 22 && b <= bgB + 22;
  };

  const total = sw * sh;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isBgPixel(data[p], data[p + 1], data[p + 2], tolerance)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < sw; x++) {
    trySeed(x);
    trySeed((sh - 1) * sw + x);
  }
  for (let y = 1; y < sh - 1; y++) {
    trySeed(y * sw);
    trySeed(y * sw + (sw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % sw;
    const y = (idx - x) / sw;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2], tolerance)) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x < sw - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2], tolerance)) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - sw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2], tolerance)) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y < sh - 1) {
      const n = idx + sw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2], tolerance)) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // Also strip enclosed dark-slate pockets (e.g. gaps between legs or twin daggers)
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);
  const minPocketPixels = Math.max(12, Math.floor(total * 0.0005));
  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!isBgPixel(data[p], data[p + 1], data[p + 2], tolerance * 0.72)) continue;

    let cHead = 0;
    let cTail = 0;
    pocketVisited[i] = 1;
    compIndices[cTail++] = i;
    while (cHead < cTail) {
      const cur = compIndices[cHead++];
      const cx = cur % sw;
      const cy = (cur - cx) / sw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < sw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - sw : -1,
        cy < sh - 1 ? cur + sw : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n] || pocketVisited[n]) continue;
        const np = n * 4;
        if (isBgPixel(data[np], data[np + 1], data[np + 2], tolerance * 0.72)) {
          pocketVisited[n] = 1;
          compIndices[cTail++] = n;
        }
      }
    }
    if (cTail >= minPocketPixels) {
      for (let k = 0; k < cTail; k++) {
        isBg[compIndices[k]] = 1;
      }
    }
  }

  // Apply transparency + subtle 1px fringe cleanup on pixels bordering background
  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    }
  }
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const idx = y * sw + x;
      if (isBg[idx]) continue;
      if (isBg[idx - 1] || isBg[idx + 1] || isBg[idx - sw] || isBg[idx + sw]) {
        const p = idx * 4;
        const dr = data[p] - bgR;
        const dg = data[p + 1] - bgG;
        const db = data[p + 2] - bgB;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < tolerance * 1.45) {
          data[p + 3] = 0;
        }
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Tight bounding box crop
  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return work;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const out = document.createElement('canvas');
  if (preserveAspect) {
    const scale = Math.min(outSize / cropW, outSize / cropH);
    out.width = Math.max(16, Math.round(cropW * scale));
    out.height = Math.max(16, Math.round(cropH * scale));
    const octx = out.getContext('2d');
    if (octx) {
      octx.imageSmoothingEnabled = false;
      octx.drawImage(work, minX, minY, cropW, cropH, 0, 0, out.width, out.height);
    }
    disposeCanvas(work);
    return out;
  }

  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d');
  if (!octx) {
    disposeCanvas(work);
    return out;
  }
  const pad = Math.round(outSize * (rect.padRatio ?? 0.05));
  const avail = Math.max(8, outSize - pad * 2);
  const scale = Math.min(avail / cropW, avail / cropH);
  const drawW = Math.max(4, Math.round(cropW * scale));
  const drawH = Math.max(4, Math.round(cropH * scale));
  const dx = Math.round((outSize - drawW) * 0.5);
  const dy = Math.round((outSize - drawH) * 0.5);

  octx.imageSmoothingEnabled = false;
  octx.drawImage(work, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
  disposeCanvas(work);
  return out;
}

function triggerSnowmanSheetLoad(): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (snowmanCanvasCache.size > 0 || loadingUrls.has(SNOWMAN_SHEET_URL)) return;
  loadingUrls.add(SNOWMAN_SHEET_URL);
  enqueueImageLoad(
    SNOWMAN_SHEET_URL,
    (img) => {
      try {
        (Object.keys(SNOWMAN_CELL_RECTS) as MidwinterSnowmanSpriteKey[]).forEach((key) => {
          const rect = SNOWMAN_CELL_RECTS[key];
          const canvas = sliceDarkSlateRegionToCanvas(img, rect, 96, 26, false);
          snowmanCanvasCache.set(key, canvas);
        });
      } catch {
        // Ignore decode failure
      } finally {
        loadingUrls.delete(SNOWMAN_SHEET_URL);
        notifyListeners();
      }
    },
    () => {
      loadingUrls.delete(SNOWMAN_SHEET_URL);
    }
  );
}

function triggerWeaponSheetLoad(): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (weaponCanvasCache.has('item_yule_runed_greatsword') || loadingUrls.has(YULE_WEAPONS_SHEET_URL)) {
    return;
  }
  loadingUrls.add(YULE_WEAPONS_SHEET_URL);
  enqueueImageLoad(
    YULE_WEAPONS_SHEET_URL,
    (img) => {
      try {
        (Object.keys(YULE_WEAPON_RECTS) as (keyof typeof YULE_WEAPON_RECTS)[]).forEach((key) => {
          const rect = YULE_WEAPON_RECTS[key];
          const canvas = sliceDarkSlateRegionToCanvas(img, rect, 64, 24, false);
          weaponCanvasCache.set(key, canvas);
        });
      } catch {
        // Ignore decode failure
      } finally {
        loadingUrls.delete(YULE_WEAPONS_SHEET_URL);
        notifyListeners();
      }
    },
    () => {
      loadingUrls.delete(YULE_WEAPONS_SHEET_URL);
    }
  );
}

function buildThematicMidwinterDropIcon(
  key:
    | 'item_packed_rime_core'
    | 'item_charred_coal_ember'
    | 'item_frost_bound_birch_twig'
    | 'item_yule_goliath_trophy'
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = weaponCanvasCache.get(key);
  if (cached) return cached;

  const mini = document.createElement('canvas');
  mini.width = 32;
  mini.height = 32;
  const ctx = mini.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  if (key === 'item_packed_rime_core') {
    // Glacial faceted crystal core
    px(11, 5, 10, 22, '#0B1320');
    px(8, 9, 16, 14, '#0B1320');
    px(12, 6, 8, 20, '#38BDF8');
    px(9, 10, 14, 12, '#7DD3FC');
    px(11, 9, 10, 14, '#BAE6FD');
    px(13, 11, 6, 8, '#F0F9FF');
    px(10, 17, 12, 4, '#0284C7');
    px(14, 12, 3, 4, '#FFFFFF');
  } else if (key === 'item_charred_coal_ember') {
    // Cracked black coal glowing with hot orange ember fissures
    px(8, 8, 16, 16, '#0F172A');
    px(6, 11, 20, 10, '#0F172A');
    px(9, 9, 14, 14, '#1E293B');
    px(8, 12, 16, 8, '#334155');
    // Glowing orange-gold coal cracks
    px(12, 11, 2, 10, '#F97316');
    px(14, 14, 6, 2, '#FB923C');
    px(10, 16, 5, 2, '#F97316');
    px(13, 13, 3, 3, '#FEF08A');
    px(17, 11, 2, 2, '#FDE047');
  } else if (key === 'item_frost_bound_birch_twig') {
    // Gnarled dark birch branch frosted with pale ice needles
    for (let i = 0; i < 18; i++) {
      px(7 + i, 23 - i, 3, 3, '#1C1917');
      px(8 + i, 23 - i, 2, 2, i % 3 === 0 ? '#78350F' : '#573219');
    }
    // Forked twigs
    px(16, 9, 2, 6, '#573219');
    px(19, 13, 5, 2, '#573219');
    // Ice rime crystals clinging to bark
    px(11, 17, 3, 3, '#BAE6FD');
    px(16, 7, 3, 3, '#7DD3FC');
    px(22, 11, 3, 3, '#E0F2FE');
    px(23, 5, 3, 3, '#FFFFFF');
  } else {
    // Yule Goliath Trophy: stone-plated frost crest + glowing coal-ember eyes + carrot-icicle spike
    px(7, 5, 18, 22, '#0B1320');
    px(5, 9, 22, 14, '#0B1320');
    px(8, 6, 16, 20, '#CBD5E1');
    px(6, 10, 20, 12, '#E2E8F0');
    // Stone shoulder plates
    px(6, 19, 6, 5, '#475569');
    px(20, 19, 6, 5, '#475569');
    // Glowing orange ember eyes
    px(10, 11, 4, 3, '#F97316');
    px(18, 11, 4, 3, '#F97316');
    px(11, 12, 2, 1, '#FEF08A');
    px(19, 12, 2, 1, '#FEF08A');
    // Jagged carrot-icicle nose
    px(15, 13, 2, 5, '#FB923C');
    px(15, 17, 2, 2, '#EA580C');
    // Frost crest highlights
    px(10, 7, 12, 2, '#F8FAFC');
    px(12, 22, 8, 3, '#38BDF8');
  }

  const out = document.createElement('canvas');
  out.width = 64;
  out.height = 64;
  const octx = out.getContext('2d');
  if (!octx) {
    disposeCanvas(mini);
    return null;
  }
  octx.imageSmoothingEnabled = false;
  octx.drawImage(mini, 0, 0, 64, 64);
  disposeCanvas(mini);
  weaponCanvasCache.set(key, out);
  return out;
}

export function getMidwinterSnowmanCanvas(key: string): HTMLCanvasElement | null {
  if (!isMidwinterSnowmanSpriteKey(key)) return null;
  const cached = snowmanCanvasCache.get(key);
  if (cached) return cached;
  triggerSnowmanSheetLoad();
  return null;
}

export function getMidwinterWeaponCanvas(key: string): HTMLCanvasElement | null {
  if (!isMidwinterWeaponSpriteKey(key)) return null;
  if (
    key === 'item_packed_rime_core' ||
    key === 'item_charred_coal_ember' ||
    key === 'item_frost_bound_birch_twig' ||
    key === 'item_yule_goliath_trophy'
  ) {
    return buildThematicMidwinterDropIcon(key);
  }
  const cached = weaponCanvasCache.get(key);
  if (cached) return cached;
  triggerWeaponSheetLoad();
  return null;
}

export function preloadMidwinterSnowmanAssets(): void {
  triggerSnowmanSheetLoad();
  triggerWeaponSheetLoad();
}
