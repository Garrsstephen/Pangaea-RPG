// Client-side loader & dark high-fantasy chroma-key processor for Pangaea RPG character & boss sprites.
// Never imports binary image files directly so Node/tsx tooling remains unaffected.

import { getAscensionsForArchetype, getAscensionSpriteKey } from '../../data/ascensionData';
import type { ArchetypeId } from '../../data/classData';
import {
  getHdMobOrBossCanvas,
  isHdMobOrBossKey,
  preloadAscensionPairForArchetype as preloadMobAscensionPair,
  preloadCoreMobAndClassSheets,
  subscribeHdMobSpriteLoad,
} from './hdMobSprites';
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
import { renderAntleredSpiritBearCanvas } from './spiritBearRenderer';
import {
  isBloodMageProceduralSpriteKey,
  renderBloodMageSpriteCanvas,
  type BloodMageProceduralSpriteKey,
} from './bloodMageCanvasSprites';
import {
  isSkaldProceduralSpriteKey,
  renderSkaldSpriteCanvas,
  type SkaldProceduralSpriteKey,
} from './skaldCanvasSprites';
import { preloadMidwinterSnowmanAssets } from './midwinterSnowmanSprites';
import { preloadElementalVfxAtlas } from './elementalVfxAtlas';
import { getHdEnvCanvas } from './hdEnvironmentSprites';
import { EXORCIST_SPRITE_MAP } from '../../data/exorcistSprites';
import { BLOOD_MAGE_SPRITE_MAP } from '../../data/bloodMageSprites';
import { SKALD_SPRITE_MAP } from '../../data/skaldSprites';

export const HD_HERO_SPRITE_URLS: Record<string, string> = {
  ...EXORCIST_SPRITE_MAP,
  ...BLOOD_MAGE_SPRITE_MAP,
  ...SKALD_SPRITE_MAP,
  exorcist: EXORCIST_SPRITE_MAP.exorcist_t1_hedge_initiate,
  asc_sword_dancer_master_ansei: '/src/assets/images/asc_sword_dancer_master_ansei_1796408576213.webp',
  asc_sword_dancer_astral: '/src/assets/images/asc_sword_dancer_astral_1796408575965.webp',
  asc_monk_eight_limb: '/src/assets/images/asc_monk_eight_limb_1796418996895.webp',
};

export const HD_PRIMARY_BOSS_URLS: Record<string, string> = {
  hippocampus_boss: '/src/assets/images/boss_hippocampus_sprite_1795793903178.webp',
  hades_raid_boss: '/src/assets/images/boss_hades_sprite_1795793904911.webp',
  unsinkable_juggler_boss: '/src/assets/images/boss_juggler_sprite_1795793910089.webp',
  crimson_flail_bat: '/src/assets/images/crimson_flail_bat_sprite_1795874283344.webp',
};

const processedCache = new Map<string, HTMLCanvasElement>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();

export function isHdHeroSpriteKey(key: string): boolean {
  return (
    key === 'summon_spirit_bear' ||
    key === 'warden_spirit_bear' ||
    isBloodMageProceduralSpriteKey(key) ||
    isSkaldProceduralSpriteKey(key) ||
    key in HD_HERO_SPRITE_URLS ||
    key in HD_PRIMARY_BOSS_URLS ||
    isHdMobOrBossKey(key)
  );
}

export function subscribeHdHeroSpriteLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  const unsubMobs = subscribeHdMobSpriteLoad(cb);
  return () => {
    loadListeners.delete(cb);
    unsubMobs();
  };
}

const notifyLoadListeners = createCoalescedNotifier(loadListeners);

export function invalidateHeroTextureCache(keys?: string[]): void {
  if (keys && keys.length > 0) {
    for (const key of keys) {
      const url = HD_HERO_SPRITE_URLS[key];
      if (!url) continue;
      const existing = processedCache.get(url);
      if (existing) {
        disposeCanvas(existing);
        processedCache.delete(url);
      }
      // Immediately re-warm the newly equipped key so it paints without delay
      getHdHeroSpriteCanvas(key);
    }
  }
  notifyLoadListeners();
}

function isLightNeutralBg(r: number, g: number, b: number): boolean {
  return isSpriteBackdropNeutral(r, g, b);
}

function isPureWhitePocket(r: number, g: number, b: number): boolean {
  return isEnclosedWhitePocket(r, g, b);
}

function keyOutWhiteBackgroundAndCrop(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return work;

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, w, h);
  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  // 1. Exterior BFS flood-fill from all 4 borders through light neutral background
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (data[p + 3] < 48 || isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (data[p + 3] < 48 || isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x < w - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (data[p + 3] < 48 || isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - w;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (data[p + 3] < 48 || isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y < h - 1) {
      const n = idx + w;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (data[p + 3] < 48 || isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // 2. Remove enclosed pure-white pockets (only true backdrop pockets, preserving steel/eye highlights)
  const pocketAreaThreshold = Math.max(48, Math.floor((total / (1024 * 1024)) * 380));
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!(data[p + 3] < 48 || isPureWhitePocket(data[p], data[p + 1], data[p + 2]))) continue;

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
        if (data[np + 3] < 48 || isPureWhitePocket(data[np], data[np + 1], data[np + 2])) {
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

  // 3. Two-pass white-halo matte strip & strict 1-bit alpha snap (zero semi-transparent white fringe)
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

  wctx.putImageData(imgData, 0, 0);

  if (maxX < minX || maxY < minY) {
    return work;
  }

  // 4. Painterly high-resolution crop & center into a 320x320 dark-fantasy ink cutout
  const out = cropAndFinalizePixelSprite(work, minX, minY, maxX, maxY, 320, 0.05, {
    alphaThreshold: 200,
    outlineHex: '#090c14',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
    painterly: true,
    applyStylePass: true,
  });
  if (out !== work) {
    disposeCanvas(work);
  }
  return out;
}

function rgbToHslDeg(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  } else if (max === gn) {
    h = ((bn - rn) / d + 2) * 60;
  } else {
    h = ((rn - gn) / d + 4) * 60;
  }
  return [h, s, l];
}

export function recolorShadowmancerHighlightsToGrey(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return src;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [h, s, l] = rgbToHslDeg(r, g, b);

    if (l < 0.38 || s < 0.12) continue;
    if (h < 155 || h > 338) continue;

    const lumWeight = Math.max(0, Math.min(1, (l - 0.44) / 0.16));
    const glowWeight =
      l >= 0.38 && s >= 0.48
        ? Math.max(0, Math.min(1, (s - 0.45) * 2.2)) * Math.max(0, Math.min(1, (l - 0.37) / 0.12))
        : 0;
    const weight = Math.max(lumWeight, glowWeight);
    if (weight <= 0.02) continue;

    const baseGrey = Math.max(108, Math.min(230, Math.round(115 + (l - 0.45) * 245)));
    const targetR = Math.max(104, Math.min(224, Math.round(baseGrey * 0.95)));
    const targetG = Math.max(108, Math.min(230, Math.round(baseGrey * 0.99)));
    const targetB = Math.max(115, Math.min(240, Math.round(baseGrey * 1.05)));

    d[i] = Math.round(r + (targetR - r) * weight);
    d[i + 1] = Math.round(g + (targetG - g) * weight);
    d[i + 2] = Math.round(b + (targetB - b) * weight);
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

export function getHdHeroSpriteCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  if (key === 'summon_spirit_bear' || key === 'warden_spirit_bear') {
    const cachedBear = processedCache.get('__procedural_spirit_bear__');
    if (cachedBear) return cachedBear;
    const bearCanvas = renderAntleredSpiritBearCanvas(320);
    processedCache.set('__procedural_spirit_bear__', bearCanvas);
    return bearCanvas;
  }
  const url = HD_HERO_SPRITE_URLS[key] ?? HD_PRIMARY_BOSS_URLS[key];
  if (!url) {
    if (isBloodMageProceduralSpriteKey(key)) {
      const cacheId = `__procedural_bm_${key}__`;
      const cachedBm = processedCache.get(cacheId);
      if (cachedBm) return cachedBm;
      const bmCanvas = renderBloodMageSpriteCanvas(key as BloodMageProceduralSpriteKey, 320);
      processedCache.set(cacheId, bmCanvas);
      return bmCanvas;
    }
    if (isSkaldProceduralSpriteKey(key)) {
      const cacheId = `__procedural_skald_${key}__`;
      const cachedSkald = processedCache.get(cacheId);
      if (cachedSkald) return cachedSkald;
      const skaldCanvas = renderSkaldSpriteCanvas(key as SkaldProceduralSpriteKey, 320);
      processedCache.set(cacheId, skaldCanvas);
      return skaldCanvas;
    }
    return getHdMobOrBossCanvas(key);
  }

  const cached = processedCache.get(url);
  if (cached) return cached;

  if (!loadingUrls.has(url)) {
    loadingUrls.add(url);
    enqueueImageLoad(
      url,
      (img) => {
        try {
          const cropped = keyOutWhiteBackgroundAndCrop(img);
          processedCache.set(url, cropped);
        } catch {
          // fallback cleanly to matrix sprites if tainted
        } finally {
          loadingUrls.delete(url);
          notifyLoadListeners();
        }
      },
      () => {
        loadingUrls.delete(url);
      }
    );
  }

  return null;
}

export function preloadAscensionPairForArchetype(archetype: ArchetypeId): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  const pair = getAscensionsForArchetype(archetype);
  for (const asc of pair) {
    const key = getAscensionSpriteKey(asc.id, null);
    if (key in HD_HERO_SPRITE_URLS) {
      getHdHeroSpriteCanvas(key);
    }
  }
  preloadMobAscensionPair(archetype);
}

let preloadedCoreHd = false;
export function preloadCoreHdSpriteSheets(): void {
  if (preloadedCoreHd || typeof document === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  preloadedCoreHd = true;
  const baseKeys = ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage', 'exorcist', 'skald'];
  for (const key of baseKeys) {
    getHdHeroSpriteCanvas(key);
  }
  preloadCoreMobAndClassSheets();
  preloadMidwinterSnowmanAssets();
  preloadElementalVfxAtlas();
  for (const envKey of [
    'prop_chest_closed',
    'prop_chest_open',
    'struct_obelisk',
    'struct_shrine_fountain',
    'struct_spell_shop',
  ] as const) {
    getHdEnvCanvas(envKey);
  }
}
