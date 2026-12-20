// Client-side 3x3 UI symbol sprite sheet slicer & chroma-key processor
// for crisp 64-bit dark-fantasy pixel art hub, menu, and currency icons.
// Never imports binary image files directly so Node/tsx tooling remains unaffected.

import {
  createCoalescedNotifier,
  disposeCanvas,
  enqueueImageLoad,
} from './hdSpriteQueue';
import {
  cropAndFinalizePixelSprite,
  isEnclosedWhitePocket,
  isSpriteBackdropNeutral,
  stripWhiteHaloAndSnapAlpha,
} from './spriteEdgeCleaner';

export type HdUiIconKey =
  | 'icon_equipment'
  | 'icon_inventory'
  | 'icon_skills'
  | 'icon_pets'
  | 'icon_deck_builder'
  | 'icon_wardrobe'
  | 'icon_settings'
  | 'icon_atlas'
  | 'icon_classes'
  | 'icon_achievements'
  | 'icon_encyclopaedia'
  | 'icon_gold_coin'
  | 'icon_soul_flame'
  | 'icon_rune_crest'
  | 'icon_aether_mark'
  | 'icon_chronicle_save'
  | 'icon_status_crown'
  | 'icon_astral_star'
  | 'icon_store'
  | 'icon_astral_web'
  | 'icon_floppy_save'
  | 'icon_boss_skull'
  | 'icon_heart_vital'
  | 'icon_shield_guard'
  | 'icon_sword_slash'
  | 'icon_port_anchor'
  | 'icon_sun_day'
  | 'icon_moon_night'
  | 'icon_lock_padlock'
  | 'icon_compass_reset'
  | 'icon_hourglass_timer'
  | 'icon_scroll_quill'
  | 'icon_exit_door'
  | 'icon_eye_sight'
  | 'icon_lightning_bolt'
  | 'icon_crosshair_target'
  | 'icon_users_guild'
  | 'icon_wind_gust';

interface UiIconSheetSpec {
  url: string;
  layout?: '3x3' | 'single';
  /** For sheets with thin uniform grid divider lines, split into exact thirds and trim cell margins by this fraction. */
  uniformGridInsetPct?: number;
  slots: readonly HdUiIconKey[];
}

const UI_ICON_SHEETS: readonly UiIconSheetSpec[] = [
  {
    url: '/src/assets/images/ui_sheet_radial_menu_1_1796401361213.webp',
    slots: [
      'icon_equipment',
      'icon_inventory',
      'icon_skills',
      'icon_pets',
      'icon_deck_builder',
      'icon_wardrobe',
      'icon_settings',
      'icon_atlas',
      'icon_classes',
    ],
  },
  {
    url: '/src/assets/images/ui_sheet_radial_menu_2_1796401361060.webp',
    slots: [
      'icon_achievements',
      'icon_encyclopaedia',
      'icon_gold_coin',
      'icon_soul_flame',
      'icon_rune_crest',
      'icon_aether_mark',
      'icon_chronicle_save',
      'icon_status_crown',
      'icon_astral_star',
    ],
  },
  {
    url: '/src/assets/images/ui_icon_store_chest_1796598502919.webp',
    layout: 'single',
    slots: ['icon_store'],
  },
  {
    url: '/src/assets/images/ui_icon_astral_web_1796598505476.webp',
    layout: 'single',
    slots: ['icon_astral_web'],
  },
  {
    url: '/src/assets/images/ui_sheet_hud_a_64_1797694104667.webp',
    slots: [
      'icon_floppy_save',
      'icon_boss_skull',
      'icon_heart_vital',
      'icon_shield_guard',
      'icon_sword_slash',
      'icon_port_anchor',
      'icon_sun_day',
      'icon_moon_night',
      'icon_lock_padlock',
    ],
  },
  {
    url: '/src/assets/images/ui_sheet_hud_b_64_1797694106422.webp',
    uniformGridInsetPct: 0.032,
    slots: [
      'icon_compass_reset',
      'icon_hourglass_timer',
      'icon_scroll_quill',
      'icon_exit_door',
      'icon_eye_sight',
      'icon_lightning_bolt',
      'icon_crosshair_target',
      'icon_users_guild',
      'icon_wind_gust',
    ],
  },
];

interface UiSheetSlotRef {
  sheet: UiIconSheetSpec;
  slotIdx: number;
}

const ICON_KEY_TO_SLOT = new Map<HdUiIconKey, UiSheetSlotRef>();
for (const sheet of UI_ICON_SHEETS) {
  sheet.slots.forEach((slotKey, slotIdx) => {
    ICON_KEY_TO_SLOT.set(slotKey, { sheet, slotIdx });
  });
}

const slicedSheetDataUrlCache = new Map<string, string[]>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();
const notifyLoadListeners = createCoalescedNotifier(loadListeners);

export function subscribeHdUiIconLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}


function isLightNeutralBg(r: number, g: number, b: number): boolean {
  return isSpriteBackdropNeutral(r, g, b);
}

// Strict neutral pure-white cutout check so warm ivory stars/scrolls/highlights are never punched through
function isPureWhitePocket(r: number, g: number, b: number): boolean {
  return isEnclosedWhitePocket(r, g, b);
}

function findValleySplit(
  density: Int32Array,
  minIdx: number,
  maxIdx: number,
  fallback: number
): number {
  let bestStart = -1;
  let bestLen = 0;
  let runStart = -1;

  for (let i = minIdx; i <= maxIdx; i++) {
    if (density[i] <= 1) {
      if (runStart < 0) runStart = i;
      const len = i - runStart + 1;
      if (len > bestLen) {
        bestLen = len;
        bestStart = runStart;
      }
    } else {
      runStart = -1;
    }
  }

  if (bestStart >= 0 && bestLen > 0) {
    return bestStart + Math.floor(bestLen / 2);
  }
  return fallback;
}

function processUiCellCutout(
  srcData: Uint8ClampedArray,
  sheetW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): string {
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);
  const total = cw * ch;

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cw;
  cellCanvas.height = ch;
  const cctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return '';

  const imgData = cctx.createImageData(cw, ch);
  const data = imgData.data;

  for (let y = 0; y < ch; y++) {
    const srcRow = (y0 + y) * sheetW;
    const dstRow = y * cw;
    for (let x = 0; x < cw; x++) {
      const sp = (srcRow + (x0 + x)) * 4;
      const dp = (dstRow + x) * 4;
      data[dp] = srcData[sp];
      data[dp + 1] = srcData[sp + 1];
      data[dp + 2] = srcData[sp + 2];
      data[dp + 3] = 255;
    }
  }

  // 1. Exterior BFS flood-fill from cell boundaries through light background
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    trySeed(x);
    trySeed((ch - 1) * cw + x);
  }
  for (let y = 1; y < ch - 1; y++) {
    trySeed(y * cw);
    trySeed(y * cw + (cw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % cw;
    const y = (idx - x) / cw;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x < cw - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y < ch - 1) {
      const n = idx + cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // 2. Enclosed pure-white background pockets (gear centers, trophy handle gaps)
  const pocketAreaThreshold = Math.max(24, Math.floor((total / (1024 * 1024)) * 320));
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!isPureWhitePocket(data[p], data[p + 1], data[p + 2])) continue;

    let cHead = 0;
    let cTail = 0;
    pocketVisited[i] = 1;
    compIndices[cTail++] = i;

    while (cHead < cTail) {
      const cur = compIndices[cHead++];
      const cx = cur % cw;
      const cy = (cur - cx) / cw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < cw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy < ch - 1 ? cur + cw : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n] || pocketVisited[n]) continue;
        const np = n * 4;
        if (isPureWhitePocket(data[np], data[np + 1], data[np + 2])) {
          pocketVisited[n] = 1;
          compIndices[cTail++] = n;
        }
      }
    }

    if (cTail >= pocketAreaThreshold) {
      for (let k = 0; k < cTail; k++) {
        isBg[compIndices[k]] = 1;
      }
    }
  }

  // 3. Two-pass white-halo matte strip & strict 1-bit alpha snap
  stripWhiteHaloAndSnapAlpha(data, cw, ch, isBg);

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= 200) {
      const x = i % cw;
      const y = (i - x) / cw;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  cctx.putImageData(imgData, 0, 0);

  if (maxX < minX || maxY < minY) {
    disposeCanvas(cellCanvas);
    return '';
  }

  const out = cropAndFinalizePixelSprite(cellCanvas, minX, minY, maxX, maxY, 192, 0.05, {
    alphaThreshold: 200,
    outlineHex: '#090d16',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
  });
  const url = out.toDataURL('image/png');
  disposeCanvas(cellCanvas);
  if (out !== cellCanvas) {
    disposeCanvas(out);
  }
  return url;
}

function sliceUiIconSheet3x3(img: HTMLImageElement, uniformGridInsetPct?: number): string[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  const cells: string[] = [];

  if (uniformGridInsetPct && uniformGridInsetPct > 0) {
    const colBounds = [0, Math.round(w / 3), Math.round((w * 2) / 3), w];
    const rowBounds = [0, Math.round(h / 3), Math.round((h * 2) / 3), h];
    const padX = Math.max(4, Math.round((w / 3) * uniformGridInsetPct));
    const padY = Math.max(4, Math.round((h / 3) * uniformGridInsetPct));
    for (let r = 0; r < 3; r++) {
      const y0 = Math.min(rowBounds[r + 1] - 4, rowBounds[r] + padY);
      const y1 = Math.max(y0 + 4, rowBounds[r + 1] - padY);
      for (let c = 0; c < 3; c++) {
        const x0 = Math.min(colBounds[c + 1] - 4, colBounds[c] + padX);
        const x1 = Math.max(x0 + 4, colBounds[c + 1] - padX);
        cells.push(processUiCellCutout(sheetData, w, x0, y0, x1, y1));
      }
    }
    disposeCanvas(work);
    return cells;
  }

  const rowDensity = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const p = (rowOff + x) * 4;
      if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
        cnt++;
      }
    }
    rowDensity[y] = cnt;
  }

  const splitY1 = findValleySplit(rowDensity, Math.floor(h * 0.24), Math.floor(h * 0.42), Math.round(h / 3));
  const splitY2 = findValleySplit(rowDensity, Math.floor(h * 0.58), Math.floor(h * 0.76), Math.round((h * 2) / 3));
  const rowBounds = [0, splitY1, splitY2, h];

  for (let r = 0; r < 3; r++) {
    const ry0 = rowBounds[r];
    const ry1 = rowBounds[r + 1];
    const colDensity = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let cnt = 0;
      for (let y = ry0; y < ry1; y++) {
        const p = (y * w + x) * 4;
        if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
          cnt++;
        }
      }
      colDensity[x] = cnt;
    }

    const splitX1 = findValleySplit(colDensity, Math.floor(w * 0.24), Math.floor(w * 0.42), Math.round(w / 3));
    const splitX2 = findValleySplit(colDensity, Math.floor(w * 0.58), Math.floor(w * 0.76), Math.round((w * 2) / 3));
    const colBounds = [0, splitX1, splitX2, w];

    for (let c = 0; c < 3; c++) {
      cells.push(processUiCellCutout(sheetData, w, colBounds[c], ry0, colBounds[c + 1], ry1));
    }
  }

  disposeCanvas(work);
  return cells;
}

function sliceSingleUiIcon(img: HTMLImageElement): string[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;
  const dataUrl = processUiCellCutout(sheetData, w, 0, 0, w, h);
  disposeCanvas(work);
  return dataUrl ? [dataUrl] : [];
}

function ensureSheetLoaded(sheet: UiIconSheetSpec): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const { url, layout = '3x3', slots, uniformGridInsetPct } = sheet;
  if (slicedSheetDataUrlCache.has(url) || loadingUrls.has(url)) return;

  loadingUrls.add(url);
  enqueueImageLoad(
    url,
    (img) => {
      loadingUrls.delete(url);
      try {
        const sliced =
          layout === 'single'
            ? sliceSingleUiIcon(img)
            : sliceUiIconSheet3x3(img, uniformGridInsetPct);
        if (sliced.length === slots.length) {
          slicedSheetDataUrlCache.set(url, sliced);
          notifyLoadListeners();
        }
      } catch {
        // Ignore cross-origin/tainted canvas errors; fallback SVGs remain intact.
      }
    },
    () => {
      loadingUrls.delete(url);
    }
  );
}

export function preloadHdUiIconSheets(): void {
  for (const sheet of UI_ICON_SHEETS) {
    ensureSheetLoaded(sheet);
  }
}

export function getHdUiIconUrl(key: HdUiIconKey): string | null {
  const ref = ICON_KEY_TO_SLOT.get(key);
  if (!ref) return null;
  const cells = slicedSheetDataUrlCache.get(ref.sheet.url);
  if (!cells) {
    ensureSheetLoaded(ref.sheet);
    return null;
  }
  return cells[ref.slotIdx] || null;
}
