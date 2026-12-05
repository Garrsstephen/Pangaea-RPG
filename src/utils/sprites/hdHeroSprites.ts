// Client-side loader & edge-flood chroma-key processor for generated 64-bit retro pixel art sprites.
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

export const HD_HERO_SPRITE_URLS: Record<string, string> = {
  warrior_t2_hoplite: '/src/assets/images/hero_warrior_sprite_1795793098684.webp',
  mage: '/src/assets/images/hero_mage_sprite_1795793100105.webp',
  mage_t1_scribe: '/src/assets/images/hero_mage_sprite_1795793100105.webp',
  rogue: '/src/assets/images/hero_rogue_sprite_1795793099736.webp',
  rogue_t1_pathfinder: '/src/assets/images/hero_rogue_sprite_1795793099736.webp',
  warden: '/src/assets/images/hero_warden_sprite_1795793100446.webp',
  warden_t1_grovekeeper: '/src/assets/images/hero_warden_sprite_1795793100446.webp',
  shadowmancer: '/src/assets/images/hero_shadowmancer_sprite_1795874280488.webp',
  shadowmancer_t1_acolyte: '/src/assets/images/hero_shadowmancer_sprite_1795874280488.webp',
  monk: '/src/assets/images/hero_monk_sprite_1795940211997.webp',
  monk_t1_initiate: '/src/assets/images/hero_monk_sprite_1795940211997.webp',
  sword_dancer: '/src/assets/images/hero_sword_dancer_sprite_1796151029220.webp',
  sword_dancer_t1_initiate: '/src/assets/images/hero_sword_dancer_sprite_1796151029220.webp',
  asc_sword_dancer_master_ansei: '/src/assets/images/asc_sword_dancer_master_ansei_1796408576213.webp',
  asc_sword_dancer_astral: '/src/assets/images/asc_sword_dancer_astral_1796408575965.webp',
  asc_monk_eight_limb: '/src/assets/images/asc_monk_eight_limb_1796418996895.webp',
};

export const HD_PRIMARY_BOSS_URLS: Record<string, string> = {
  apep_boss: '/src/assets/images/boss_apep_sprite_1795793900398.webp',
  talos_boss: '/src/assets/images/boss_talos_sprite_1795793902045.webp',
  hippocampus_boss: '/src/assets/images/boss_hippocampus_sprite_1795793903178.webp',
  yurlunggur_boss: '/src/assets/images/boss_yurlunggur_sprite_1795793903296.webp',
  hades_raid_boss: '/src/assets/images/boss_hades_sprite_1795793904911.webp',
  cernunnos_boss: '/src/assets/images/boss_cernunnos_sprite_1795793905069.webp',
  fenrir_boss: '/src/assets/images/boss_fenrir_sprite_1795793907089.webp',
  chimera_boss: '/src/assets/images/boss_chimera_sprite_1795793908209.webp',
  yamata_orochi_boss: '/src/assets/images/boss_yamata_orochi_sprite_1795793909406.webp',
  unsinkable_juggler_boss: '/src/assets/images/boss_juggler_sprite_1795793910089.webp',
  crimson_flail_bat: '/src/assets/images/crimson_flail_bat_sprite_1795874283344.webp',
  raid_beelzebub: '/src/assets/images/boss_beelzebub_sprite_1796305286784.webp',
};

const processedCache = new Map<string, HTMLCanvasElement>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();

export function isHdHeroSpriteKey(key: string): boolean {
  return (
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

function isLightNeutralBg(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const mean = (r + g + b) / 3;
  return mean >= 228 && min >= 210 && max - min <= 28;
}

function isPureWhitePocket(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 242 && max - min <= 15;
}

function keyOutWhiteBackgroundAndCrop(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return work;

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
    if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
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
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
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
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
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
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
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
        if (isLightNeutralBg(data[p], data[p + 1], data[p + 2])) {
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
    if (!isPureWhitePocket(data[p], data[p + 1], data[p + 2])) continue;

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

  // 3. Smooth anti-halo alpha feathering along exterior border
  const borderAlpha = new Uint8Array(total);
  borderAlpha.fill(255);
  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      borderAlpha[i] = 0;
      continue;
    }
    const x = i % w;
    const y = (i - x) / w;
    let bgNeighbors = 0;
    if (x > 0 && isBg[i - 1]) bgNeighbors++;
    if (x < w - 1 && isBg[i + 1]) bgNeighbors++;
    if (y > 0 && isBg[i - w]) bgNeighbors++;
    if (y < h - 1 && isBg[i + w]) bgNeighbors++;
    if (bgNeighbors === 0) continue;

    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const mean = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    if (mean >= 220 && sat <= 24) {
      borderAlpha[i] = Math.max(0, Math.min(140, Math.round((242 - mean) * 5)));
      data[p] = Math.max(0, Math.round(r * 0.78));
      data[p + 1] = Math.max(0, Math.round(g * 0.78));
      data[p + 2] = Math.max(0, Math.round(b * 0.78));
    } else if (bgNeighbors >= 2 && mean >= 190 && sat <= 28) {
      borderAlpha[i] = 175;
    } else {
      borderAlpha[i] = bgNeighbors >= 2 ? 215 : 235;
    }
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < total; i++) {
    const a = borderAlpha[i];
    data[i * 4 + 3] = a;
    if (a > 24) {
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

  // 4. Tightly crop & center into a crisp 256x256 square offscreen canvas
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh);
  const pad = Math.round(side * 0.05);
  const cropSide = side + pad * 2;
  const outSize = 256;

  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const octx = out.getContext('2d');
  if (!octx) return work;

  octx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in octx) {
    octx.imageSmoothingQuality = 'high';
  }
  const dx = Math.round(((cropSide - bw) / 2 / cropSide) * outSize);
  const dy = Math.round(((cropSide - bh) / 2 / cropSide) * outSize);
  const dw = Math.max(1, Math.round((bw / cropSide) * outSize));
  const dh = Math.max(1, Math.round((bh / cropSide) * outSize));
  octx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);
  disposeCanvas(work);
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
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [h, s, l] = rgbToHslDeg(r, g, b);

    // Keep deep obsidian shadows, dark armor/robes, and warm skin/bronze/gold tones untouched
    if (l < 0.38 || s < 0.12) continue;
    if (h < 155 || h > 338) continue;

    // Smooth highlight-only mask: specular highlights (l >= 0.44) or vivid glowing arcane runes/edges
    const lumWeight = Math.max(0, Math.min(1, (l - 0.44) / 0.16));
    const glowWeight =
      l >= 0.38 && s >= 0.48
        ? Math.max(0, Math.min(1, (s - 0.45) * 2.2)) * Math.max(0, Math.min(1, (l - 0.37) / 0.12))
        : 0;
    const weight = Math.max(lumWeight, glowWeight);
    if (weight <= 0.02) continue;

    // Calibrated around Shadow Focus bar (#737880 -> rgb(115, 120, 128)) up to crisp silver glints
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
  const url = HD_HERO_SPRITE_URLS[key] ?? HD_PRIMARY_BOSS_URLS[key];
  if (!url) {
    return getHdMobOrBossCanvas(key);
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const cacheKey = key.startsWith('shadowmancer') ? `${url}::hl-grey-v2` : url;
  const cached = processedCache.get(cacheKey);
  if (cached) return cached;

  if (!loadingUrls.has(cacheKey)) {
    loadingUrls.add(cacheKey);
    enqueueImageLoad(
      url,
      (img) => {
        try {
          const cropped = keyOutWhiteBackgroundAndCrop(img);
          if (key.startsWith('shadowmancer')) {
            const recolored = recolorShadowmancerHighlightsToGrey(cropped);
            if (recolored !== cropped) {
              disposeCanvas(cropped);
            }
            processedCache.set(cacheKey, recolored);
          } else {
            processedCache.set(cacheKey, cropped);
          }
        } catch {
          // fallback cleanly to matrix sprites if tainted
        } finally {
          loadingUrls.delete(cacheKey);
          notifyLoadListeners();
        }
      },
      () => {
        loadingUrls.delete(cacheKey);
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
  const baseKeys = ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'];
  for (const key of baseKeys) {
    getHdHeroSpriteCanvas(key);
  }
  preloadCoreMobAndClassSheets();
}
