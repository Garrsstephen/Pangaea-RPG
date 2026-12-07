// 64-Bit Pixel-Art Sprite Loader & Binary Alpha Edge Cleaner for Pale Bastion Training Targets
// Enforces ctx.imageSmoothingEnabled = false, zero white edge halos, and crisp #090d16 1px dark outline.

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

export type TrainingEncounterType = 'monster' | 'boss' | 'raid';

const TRAINING_TARGET_ASSET_URLS: Record<TrainingEncounterType, string> = {
  monster: '/src/assets/images/training_target_monster_1796598535752.webp',
  boss: '/src/assets/images/training_target_boss_1796598536451.webp',
  raid: '/src/assets/images/training_target_raid_1796598535911.webp',
};

const processedCanvasCache = new Map<TrainingEncounterType, HTMLCanvasElement>();
const loadingTypes = new Set<TrainingEncounterType>();
const loadListeners = new Set<() => void>();
const notifyListeners = createCoalescedNotifier(loadListeners);

export function subscribeTrainingTargetSpriteLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}

function processTrainingSpriteCutout(img: HTMLImageElement): HTMLCanvasElement | null {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) return null;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  // 1. Exterior BFS flood-fill from image borders across neutral light background
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const seed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isSpriteBackdropNeutral(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    seed(y * w);
    seed(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ];
    for (const n of neighbors) {
      if (n < 0 || visited[n]) continue;
      visited[n] = 1;
      const p = n * 4;
      if (isSpriteBackdropNeutral(data[p], data[p + 1], data[p + 2])) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // 2. Enclosed pure-white background pockets (between legs, weapon hafts, horns, halo rings)
  const pocketAreaThreshold = Math.max(20, Math.floor((total / (1024 * 1024)) * 220));
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!isEnclosedWhitePocket(data[p], data[p + 1], data[p + 2])) continue;

    let cHead = 0;
    let cTail = 0;
    pocketVisited[i] = 1;
    compIndices[cTail++] = i;

    while (cHead < cTail) {
      const cur = compIndices[cHead++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n] || pocketVisited[n]) continue;
        const np = n * 4;
        if (isEnclosedWhitePocket(data[np], data[np + 1], data[np + 2])) {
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

  // 3. Binary alpha snap & white-halo matte removal
  stripWhiteHaloAndSnapAlpha(data, w, h, isBg);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= 200) {
      const x = i % w;
      const y = (i - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (maxX < minX || maxY < minY) {
    disposeCanvas(work);
    return null;
  }

  const out = cropAndFinalizePixelSprite(work, minX, minY, maxX, maxY, 256, 0.04, {
    alphaThreshold: 200,
    outlineHex: '#090d16',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
  });
  disposeCanvas(work);
  return out;
}

function ensureLoaded(type: TrainingEncounterType): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  if (processedCanvasCache.has(type) || loadingTypes.has(type)) return;

  loadingTypes.add(type);
  enqueueImageLoad(
    TRAINING_TARGET_ASSET_URLS[type],
    (img) => {
      loadingTypes.delete(type);
      try {
        const cleaned = processTrainingSpriteCutout(img);
        if (cleaned) {
          processedCanvasCache.set(type, cleaned);
          notifyListeners();
        }
      } catch {
        // Ignore tainted canvas errors gracefully
      }
    },
    () => {
      loadingTypes.delete(type);
    }
  );
}

export function preloadTrainingTargetSprites(): void {
  ensureLoaded('monster');
  ensureLoaded('boss');
  ensureLoaded('raid');
}

export function getTrainingTargetSpriteCanvas(
  type: TrainingEncounterType
): HTMLCanvasElement | null {
  const cached = processedCanvasCache.get(type);
  if (cached) return cached;
  ensureLoaded(type);
  return null;
}
