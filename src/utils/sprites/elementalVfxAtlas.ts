// 64-bit pixel-art 9-Element Skill VFX & 10-Status Icon/Particle Sprite Atlas.
// Slices isolated transparent-keyed sub-sprites (separating projectile vs impact,
// ward vs nova, and individual status micro-particles), applies a crisp 1px dark-ink
// contrast rim for readability over bright snow/ice arenas, and pre-bakes 4-frame
// pixel-art animation strips so no combat VFX ever renders as a frozen sticker.

import { createCoalescedNotifier, enqueueImageLoad } from './hdSpriteQueue';
import { sliceDarkSlateRegionToCanvas } from './midwinterSnowmanSprites';

export type VfxElementFamily =
  | 'ice'
  | 'fire'
  | 'earth'
  | 'water'
  | 'astral'
  | 'storm'
  | 'curse'
  | 'venom'
  | 'blood';

export type VfxSpriteArchetype =
  | 'projectile'
  | 'projectile_impact'
  | 'melee_cleave'
  | 'dash_lunge'
  | 'ground_aoe'
  | 'ward'
  | 'nova';

export type StatusSpriteId =
  | 'bleeding'
  | 'venom'
  | 'burning'
  | 'drenched'
  | 'slowed'
  | 'oiled'
  | 'stunned'
  | 'maimed'
  | 'suspended'
  | 'cursed';

export const STATUS_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_i0xwk0i0xwk0i0xw_e26f9039.webp';

export const ELEMENTAL_VFX_SHEET_URLS: Record<VfxElementFamily, string> = {
  ice: '/assets/aistudio/Gemini_Generated_Image_ihs19ihs19ihs19i_e1f514e1.webp',
  astral: '/assets/aistudio/Gemini_Generated_Image_1jd6v61jd6v61jd6_278da14e.webp',
  water: '/assets/aistudio/Gemini_Generated_Image_4mo7le4mo7le4mo7_e2095636.webp',
  curse: '/assets/aistudio/Gemini_Generated_Image_5wo3gr5wo3gr5wo3_80c57d25.webp',
  venom: '/assets/aistudio/Gemini_Generated_Image_dorp53dorp53dorp_4565ce8a.webp',
  blood: '/assets/aistudio/Gemini_Generated_Image_42c86042c86042c8_2ab07cd7.webp',
  fire: '/assets/aistudio/Gemini_Generated_Image_5218rd5218rd5218_d9b76c23.webp',
  earth: '/assets/aistudio/Gemini_Generated_Image_7s405u7s405u7s40_82aa3606.webp',
  storm: '/assets/aistudio/Gemini_Generated_Image_qxk4r0qxk4r0qxk4_6d3aec55.webp',
};

interface CropRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

// Per-element exact isolated sub-sprite crop coordinates (strictly excluding white caption text
// and cleanly separating flying projectiles from their right-hand impact bursts).
const ELEMENT_VFX_RECTS: Record<VfxElementFamily, Record<VfxSpriteArchetype, CropRect>> = {
  ice: {
    melee_cleave: { x0: 0.025, y0: 0.055, x1: 0.475, y1: 0.315 },
    projectile: { x0: 0.515, y0: 0.085, x1: 0.72, y1: 0.305 },
    projectile_impact: { x0: 0.72, y0: 0.075, x1: 0.975, y1: 0.315 },
    dash_lunge: { x0: 0.19, y0: 0.395, x1: 0.81, y1: 0.59 },
    ground_aoe: { x0: 0.03, y0: 0.675, x1: 0.475, y1: 0.91 },
    ward: { x0: 0.495, y0: 0.665, x1: 0.725, y1: 0.905 },
    nova: { x0: 0.725, y0: 0.68, x1: 0.975, y1: 0.91 },
  },
  fire: {
    projectile: { x0: 0.03, y0: 0.06, x1: 0.275, y1: 0.305 },
    projectile_impact: { x0: 0.255, y0: 0.10, x1: 0.51, y1: 0.31 },
    melee_cleave: { x0: 0.54, y0: 0.06, x1: 0.955, y1: 0.31 },
    dash_lunge: { x0: 0.20, y0: 0.405, x1: 0.80, y1: 0.585 },
    ground_aoe: { x0: 0.03, y0: 0.635, x1: 0.475, y1: 0.90 },
    ward: { x0: 0.49, y0: 0.67, x1: 0.73, y1: 0.895 },
    nova: { x0: 0.73, y0: 0.67, x1: 0.965, y1: 0.895 },
  },
  earth: {
    projectile: { x0: 0.025, y0: 0.085, x1: 0.255, y1: 0.305 },
    projectile_impact: { x0: 0.235, y0: 0.10, x1: 0.49, y1: 0.31 },
    melee_cleave: { x0: 0.52, y0: 0.06, x1: 0.96, y1: 0.315 },
    dash_lunge: { x0: 0.24, y0: 0.40, x1: 0.76, y1: 0.575 },
    ground_aoe: { x0: 0.04, y0: 0.63, x1: 0.46, y1: 0.895 },
    ward: { x0: 0.495, y0: 0.67, x1: 0.725, y1: 0.89 },
    nova: { x0: 0.725, y0: 0.665, x1: 0.965, y1: 0.89 },
  },
  water: {
    projectile: { x0: 0.035, y0: 0.055, x1: 0.475, y1: 0.315 },
    projectile_impact: { x0: 0.715, y0: 0.695, x1: 0.965, y1: 0.91 },
    melee_cleave: { x0: 0.54, y0: 0.06, x1: 0.955, y1: 0.315 },
    dash_lunge: { x0: 0.20, y0: 0.405, x1: 0.77, y1: 0.58 },
    ground_aoe: { x0: 0.04, y0: 0.645, x1: 0.45, y1: 0.915 },
    ward: { x0: 0.485, y0: 0.675, x1: 0.715, y1: 0.91 },
    nova: { x0: 0.715, y0: 0.695, x1: 0.965, y1: 0.91 },
  },
  astral: {
    projectile: { x0: 0.07, y0: 0.05, x1: 0.43, y1: 0.335 },
    projectile_impact: { x0: 0.725, y0: 0.68, x1: 0.965, y1: 0.915 },
    melee_cleave: { x0: 0.56, y0: 0.06, x1: 0.94, y1: 0.32 },
    dash_lunge: { x0: 0.22, y0: 0.405, x1: 0.73, y1: 0.60 },
    ground_aoe: { x0: 0.08, y0: 0.645, x1: 0.42, y1: 0.92 },
    ward: { x0: 0.50, y0: 0.68, x1: 0.725, y1: 0.915 },
    nova: { x0: 0.725, y0: 0.68, x1: 0.965, y1: 0.915 },
  },
  storm: {
    projectile: { x0: 0.05, y0: 0.04, x1: 0.44, y1: 0.345 },
    projectile_impact: { x0: 0.725, y0: 0.67, x1: 0.97, y1: 0.90 },
    melee_cleave: { x0: 0.57, y0: 0.06, x1: 0.93, y1: 0.34 },
    dash_lunge: { x0: 0.24, y0: 0.41, x1: 0.74, y1: 0.595 },
    ground_aoe: { x0: 0.04, y0: 0.64, x1: 0.46, y1: 0.925 },
    ward: { x0: 0.49, y0: 0.675, x1: 0.725, y1: 0.90 },
    nova: { x0: 0.725, y0: 0.67, x1: 0.97, y1: 0.90 },
  },
  curse: {
    projectile: { x0: 0.025, y0: 0.10, x1: 0.26, y1: 0.27 },
    projectile_impact: { x0: 0.262, y0: 0.065, x1: 0.495, y1: 0.31 },
    melee_cleave: { x0: 0.55, y0: 0.055, x1: 0.955, y1: 0.315 },
    dash_lunge: { x0: 0.26, y0: 0.40, x1: 0.73, y1: 0.595 },
    ground_aoe: { x0: 0.055, y0: 0.615, x1: 0.42, y1: 0.925 },
    ward: { x0: 0.49, y0: 0.67, x1: 0.725, y1: 0.915 },
    nova: { x0: 0.725, y0: 0.67, x1: 0.965, y1: 0.915 },
  },
  venom: {
    projectile: { x0: 0.055, y0: 0.07, x1: 0.275, y1: 0.275 },
    projectile_impact: { x0: 0.25, y0: 0.115, x1: 0.45, y1: 0.31 },
    melee_cleave: { x0: 0.57, y0: 0.055, x1: 0.94, y1: 0.315 },
    dash_lunge: { x0: 0.21, y0: 0.42, x1: 0.76, y1: 0.58 },
    ground_aoe: { x0: 0.09, y0: 0.645, x1: 0.41, y1: 0.91 },
    ward: { x0: 0.49, y0: 0.675, x1: 0.72, y1: 0.90 },
    nova: { x0: 0.72, y0: 0.68, x1: 0.95, y1: 0.90 },
  },
  blood: {
    projectile: { x0: 0.025, y0: 0.095, x1: 0.255, y1: 0.275 },
    projectile_impact: { x0: 0.26, y0: 0.105, x1: 0.485, y1: 0.305 },
    melee_cleave: { x0: 0.56, y0: 0.065, x1: 0.945, y1: 0.30 },
    dash_lunge: { x0: 0.23, y0: 0.395, x1: 0.74, y1: 0.575 },
    ground_aoe: { x0: 0.065, y0: 0.65, x1: 0.42, y1: 0.905 },
    ward: { x0: 0.47, y0: 0.675, x1: 0.72, y1: 0.89 },
    nova: { x0: 0.715, y0: 0.675, x1: 0.96, y1: 0.895 },
  },
};

const ELEMENT_ACCENT_RGB: Record<VfxElementFamily, [number, number, number]> = {
  ice: [186, 230, 253],
  fire: [254, 240, 138],
  earth: [253, 224, 71],
  water: [186, 230, 253],
  astral: [254, 240, 138],
  storm: [224, 242, 254],
  curse: [233, 213, 255],
  venom: [190, 242, 100],
  blood: [254, 205, 211],
};

const STATUS_COLS: readonly { id: StatusSpriteId; row: 0 | 1; col: 0 | 1 | 2 | 3 | 4 }[] = [
  { id: 'bleeding', row: 0, col: 0 },
  { id: 'venom', row: 0, col: 1 },
  { id: 'burning', row: 0, col: 2 },
  { id: 'drenched', row: 0, col: 3 },
  { id: 'slowed', row: 0, col: 4 },
  { id: 'oiled', row: 1, col: 0 },
  { id: 'stunned', row: 1, col: 1 },
  { id: 'maimed', row: 1, col: 2 },
  { id: 'suspended', row: 1, col: 3 },
  { id: 'cursed', row: 1, col: 4 },
];

const STATUS_HIGHLIGHT_RGB: Record<StatusSpriteId, [number, number, number]> = {
  bleeding: [254, 202, 202],
  venom: [190, 242, 100],
  burning: [254, 240, 138],
  drenched: [186, 230, 253],
  slowed: [224, 242, 254],
  oiled: [217, 119, 6],
  stunned: [254, 249, 195],
  maimed: [254, 205, 211],
  suspended: [224, 242, 254],
  cursed: [233, 213, 255],
};

const STATUS_ID_SET = new Set<string>(STATUS_COLS.map((c) => c.id));

const vfxCache = new Map<string, HTMLCanvasElement>();
const vfxFramesCache = new Map<string, HTMLCanvasElement[]>();
const statusIconCache = new Map<StatusSpriteId, HTMLCanvasElement>();
const statusIconFramesCache = new Map<StatusSpriteId, HTMLCanvasElement[]>();
const statusParticleCache = new Map<StatusSpriteId, HTMLCanvasElement>();
const statusParticleFramesCache = new Map<StatusSpriteId, HTMLCanvasElement[]>();
const statusDataUrlCache = new Map<StatusSpriteId, string>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();
const notifyAtlasListeners = createCoalescedNotifier(loadListeners);

export function isSheetBackedStatusId(id: string): id is StatusSpriteId {
  return STATUS_ID_SET.has(id);
}

export function subscribeElementalVfxAtlas(cb: () => void): () => void {
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}

/**
 * Adds a crisp 1px dark midnight-slate contrast rim around opaque sprite silhouettes
 * so bright ice/water/astral/storm effects stay razor-sharp against bright snow backdrops.
 */
function addPixelContrastRim(
  source: HTMLCanvasElement,
  rimAlpha = 188,
  alphaThreshold = 128
): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  if (w < 2 || h < 2) return source;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const origAlpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    origAlpha[i] = d[i * 4 + 3];
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (origAlpha[idx] >= 48) continue;
      const hasOpaqueNeighbor =
        (x > 0 && origAlpha[idx - 1] >= alphaThreshold) ||
        (x + 1 < w && origAlpha[idx + 1] >= alphaThreshold) ||
        (y > 0 && origAlpha[idx - w] >= alphaThreshold) ||
        (y + 1 < h && origAlpha[idx + w] >= alphaThreshold);
      if (hasOpaqueNeighbor) {
        const p = idx * 4;
        d[p] = 8;
        d[p + 1] = 13;
        d[p + 2] = 24;
        d[p + 3] = Math.max(origAlpha[idx], rimAlpha);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

/**
 * Generates a 4-frame pixel-art animation strip from an isolated VFX sprite so every
 * projectile, cleave, dash, eruption, ward, and nova visibly animates through distinct
 * phases (stretch/shimmer/reveal/pulse/spark) instead of drawing a frozen image.
 */
function buildAnimatedVfxFrames(
  base: HTMLCanvasElement,
  archetype: VfxSpriteArchetype,
  element: VfxElementFamily
): HTMLCanvasElement[] {
  const w = base.width;
  const h = base.height;
  const [ar, ag, ab] = ELEMENT_ACCENT_RGB[element];
  const frames: HTMLCanvasElement[] = [];

  for (let f = 0; f < 4; f++) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) {
      frames.push(base);
      continue;
    }
    ctx.imageSmoothingEnabled = false;

    if (archetype === 'projectile') {
      // Frame 0: launch squash; 1: cruise; 2: aerodynamic stretch; 3: high-energy flare
      const sx = f === 0 ? 0.88 : f === 1 ? 1.0 : f === 2 ? 1.07 : 1.02;
      const sy = f === 0 ? 1.06 : f === 1 ? 1.0 : f === 2 ? 0.92 : 0.98;
      const dw = Math.max(2, Math.round(w * sx));
      const dh = Math.max(2, Math.round(h * sy));
      const dx = Math.round((w - dw) / 2);
      const dy = Math.round((h - dh) / 2 + (f === 1 ? -1 : f === 3 ? 1 : 0));
      ctx.drawImage(base, dx, dy, dw, dh);

      // Trailing pixel speed sparks on frames 1..3
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.9)`;
      const sparkCount = 3 + f;
      for (let s = 0; s < sparkCount; s++) {
        const px = Math.round(w * (0.08 + ((s * 0.17 + f * 0.11) % 0.42)));
        const py = Math.round(h * (0.24 + ((s * 0.23 + f * 0.19) % 0.52)));
        ctx.fillRect(px, py, s % 2 === 0 ? 4 : 2, 2);
      }
      if (f === 3) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(${ar},${ag},${ab},0.22)`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (archetype === 'projectile_impact' || archetype === 'nova') {
      // Frame 0: compressed white-hot core; 1: erupting blast; 2: peak bloom; 3: dissipating ring
      const sc = f === 0 ? 0.72 : f === 1 ? 0.94 : f === 2 ? 1.05 : 1.0;
      const dw = Math.max(2, Math.round(w * sc));
      const dh = Math.max(2, Math.round(h * sc));
      const dx = Math.round((w - dw) / 2);
      const dy = Math.round((h - dh) / 2);
      ctx.globalAlpha = f === 3 ? 0.76 : 1;
      ctx.drawImage(base, dx, dy, dw, dh);
      if (f === 0 || f === 1) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255,255,255,${f === 0 ? 0.34 : 0.16})`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (f >= 2) {
        ctx.globalAlpha = f === 2 ? 0.92 : 0.65;
        ctx.fillStyle = `rgba(${ar},${ag},${ab},0.95)`;
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2 + f * 0.45;
          const dist = Math.min(w, h) * (f === 2 ? 0.42 : 0.47);
          const sx = Math.round(w / 2 + Math.cos(ang) * dist);
          const sy = Math.round(h / 2 + Math.sin(ang) * dist);
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
        }
      }
    } else if (archetype === 'melee_cleave') {
      // Frame 0: leading crescent reveal; 1: full razor sweep; 2: follow-through pop; 3: fading edge sparks
      ctx.save();
      if (f === 0) {
        ctx.beginPath();
        ctx.rect(0, 0, w, Math.round(h * 0.62));
        ctx.clip();
        ctx.drawImage(base, Math.round(w * 0.04), -2, Math.round(w * 0.94), Math.round(h * 0.94));
      } else if (f === 1) {
        ctx.drawImage(base, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255,255,255,0.20)`;
        ctx.fillRect(0, 0, w, h);
      } else if (f === 2) {
        const dw = Math.round(w * 1.04);
        const dh = Math.round(h * 1.04);
        ctx.drawImage(base, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
      } else {
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.rect(0, Math.round(h * 0.24), w, Math.round(h * 0.76));
        ctx.clip();
        ctx.drawImage(base, -2, 2, w, h);
      }
      ctx.restore();

      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.92)`;
      for (let s = 0; s < 4; s++) {
        const sx = Math.round(w * (0.28 + ((s * 0.18 + f * 0.14) % 0.62)));
        const sy = Math.round(h * (0.18 + ((s * 0.21 + f * 0.16) % 0.66)));
        ctx.fillRect(sx, sy, 3, 2);
      }
    } else if (archetype === 'dash_lunge') {
      // Frame 0: launch burst; 1..2: alternating high-speed streak lines; 3: impact brake flare
      const sx = f === 0 ? 0.88 : f === 1 ? 1.0 : f === 2 ? 1.04 : 0.96;
      const sy = f === 0 ? 1.05 : f === 2 ? 0.93 : 1.0;
      const dw = Math.round(w * sx);
      const dh = Math.round(h * sy);
      ctx.drawImage(base, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);

      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.88)`;
      for (let l = 0; l < 4; l++) {
        const ly = Math.round(h * (0.2 + l * 0.19) + (f % 2 === 0 ? -1 : 1));
        const lx = Math.round(w * (0.04 + ((l * 0.19 + f * 0.21) % 0.45)));
        const lw = Math.round(w * (0.14 + (l % 2) * 0.08));
        ctx.fillRect(lx, ly, lw, 2);
      }
      if (f === 3) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(${ar},${ag},${ab},0.24)`;
        ctx.fillRect(Math.round(w * 0.55), 0, Math.round(w * 0.45), h);
      }
    } else if (archetype === 'ground_aoe') {
      // Frame 0: rising tips from ground; 1: surging eruption; 2: peak burst; 3: settling spark pulse
      const riseH = f === 0 ? 0.54 : f === 1 ? 0.82 : f === 2 ? 1.0 : 0.94;
      const drawH = Math.max(4, Math.round(h * riseH));
      const srcH = Math.max(4, Math.round(h * (f === 0 ? 0.62 : f === 1 ? 0.86 : 1.0)));
      const dy = h - drawH;
      ctx.drawImage(base, 0, 0, w, srcH, 0, dy, w, drawH);
      if (f === 2) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(255,255,255,0.18)`;
        ctx.fillRect(0, 0, w, Math.round(h * 0.55));
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.92)`;
      for (let s = 0; s < 5; s++) {
        const sx = Math.round(w * (0.18 + s * 0.16));
        const sy = Math.max(2, Math.round(h * (0.68 - f * 0.16) + ((s % 2) * 6)));
        ctx.fillRect(sx, sy, 2, 4);
      }
    } else {
      // ward: 4-phase diagonal shimmer band & orbiting pixel glints
      const breath = f === 1 || f === 2 ? 1.03 : 0.98;
      const dw = Math.round(w * breath);
      const dh = Math.round(h * breath);
      ctx.drawImage(base, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const bandX = Math.round((f / 4) * (w + 26) - 18);
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.28)`;
      ctx.fillRect(bandX, 0, 14, h);
      ctx.restore();

      const orbAngle = (f / 4) * Math.PI * 2;
      const gx = Math.round(w / 2 + Math.cos(orbAngle) * (w * 0.36));
      const gy = Math.round(h / 2 + Math.sin(orbAngle) * (h * 0.32));
      ctx.fillStyle = `rgba(255,255,255,0.95)`;
      ctx.fillRect(gx - 1, gy - 1, 3, 3);
    }

    frames.push(c);
  }

  return frames;
}

/**
 * Generates 4 subtle pixel-art animated frames for each status icon (flame flicker,
 * glint sweep, pulse breath) so overhead and HUD status icons feel alive.
 */
function buildAnimatedStatusIconFrames(
  base: HTMLCanvasElement,
  statusId: StatusSpriteId
): HTMLCanvasElement[] {
  const w = base.width;
  const h = base.height;
  const [hr, hg, hb] = STATUS_HIGHLIGHT_RGB[statusId];
  const frames: HTMLCanvasElement[] = [];

  for (let f = 0; f < 4; f++) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) {
      frames.push(base);
      continue;
    }
    ctx.imageSmoothingEnabled = false;
    const scale = f === 1 ? 1.04 : f === 2 ? 1.0 : f === 3 ? 0.97 : 1.0;
    const dw = Math.round(w * scale);
    const dh = Math.round(h * scale);
    const dyShift = f === 1 ? -1 : f === 3 ? 1 : 0;
    ctx.drawImage(base, Math.round((w - dw) / 2), Math.round((h - dh) / 2) + dyShift, dw, dh);

    if (f === 1 || f === 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const bandY = Math.round(((f - 1) * 0.42 + 0.12) * h);
      ctx.fillStyle = `rgba(${hr},${hg},${hb},${f === 1 ? 0.24 : 0.16})`;
      ctx.fillRect(0, bandY, w, Math.max(4, Math.round(h * 0.26)));
      ctx.restore();
    }

    // Crisp corner sparkle pixel on alternating frames
    const sx = f % 2 === 0 ? Math.round(w * 0.78) : Math.round(w * 0.2);
    const sy = f < 2 ? Math.round(h * 0.18) : Math.round(h * 0.72);
    ctx.fillStyle = `rgba(${hr},${hg},${hb},0.92)`;
    ctx.fillRect(sx, sy, 2, 2);

    frames.push(c);
  }
  return frames;
}

function triggerElementSheetLoad(element: VfxElementFamily): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  const url = ELEMENTAL_VFX_SHEET_URLS[element];
  if (!url || vfxCache.has(`${element}:projectile`) || loadingUrls.has(url)) return;

  loadingUrls.add(url);
  enqueueImageLoad(
    url,
    (img) => {
      try {
        const rects = ELEMENT_VFX_RECTS[element];
        const needsStrongRim =
          element === 'ice' || element === 'water' || element === 'astral' || element === 'storm';
        (Object.keys(rects) as VfxSpriteArchetype[]).forEach((arch) => {
          const outMax =
            arch === 'dash_lunge'
              ? 156
              : arch === 'melee_cleave' || arch === 'ground_aoe'
                ? 136
                : arch === 'projectile'
                  ? 112
                  : 124;
          const rawCanvas = sliceDarkSlateRegionToCanvas(img, rects[arch], outMax, 28, true);
          const rimmed = addPixelContrastRim(rawCanvas, needsStrongRim ? 210 : 170, 118);
          const key = `${element}:${arch}`;
          vfxCache.set(key, rimmed);
          vfxFramesCache.set(key, buildAnimatedVfxFrames(rimmed, arch, element));
        });
      } catch {
        // Fallback to procedural canvas particles if image decode fails
      } finally {
        loadingUrls.delete(url);
        notifyAtlasListeners();
      }
    },
    () => {
      loadingUrls.delete(url);
    }
  );
}

function triggerStatusSheetLoad(): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (statusIconCache.size > 0 || loadingUrls.has(STATUS_SHEET_URL)) return;

  loadingUrls.add(STATUS_SHEET_URL);
  enqueueImageLoad(
    STATUS_SHEET_URL,
    (img) => {
      try {
        for (const entry of STATUS_COLS) {
          const x0 = 0.024 + entry.col * 0.19;
          const x1 = x0 + 0.186;
          const midX = (x0 + x1) * 0.5;
          const iconY0 = entry.row === 0 ? 0.135 : 0.53;
          const iconY1 = entry.row === 0 ? 0.342 : 0.732;
          const partY0 = entry.row === 0 ? 0.346 : 0.736;
          const partY1 = entry.row === 0 ? 0.432 : 0.818;

          const rawIcon = sliceDarkSlateRegionToCanvas(
            img,
            { x0, y0: iconY0, x1, y1: iconY1, padRatio: 0.05 },
            48,
            26,
            false
          );
          const iconCanvas = addPixelContrastRim(rawIcon, 205, 115);

          // Isolate the LEFT and RIGHT micro-particles individually (never dumped as one wide blob!)
          const rawLeftPart = sliceDarkSlateRegionToCanvas(
            img,
            { x0, y0: partY0, x1: midX, y1: partY1, padRatio: 0.06 },
            28,
            26,
            false
          );
          const rawRightPart = sliceDarkSlateRegionToCanvas(
            img,
            { x0: midX, y0: partY0, x1, y1: partY1, padRatio: 0.06 },
            28,
            26,
            false
          );
          const leftPart = addPixelContrastRim(rawLeftPart, 195, 110);
          const rightPart = addPixelContrastRim(rawRightPart, 195, 110);

          statusIconCache.set(entry.id, iconCanvas);
          statusIconFramesCache.set(entry.id, buildAnimatedStatusIconFrames(iconCanvas, entry.id));
          statusParticleCache.set(entry.id, leftPart);
          statusParticleFramesCache.set(entry.id, [leftPart, rightPart]);
          try {
            statusDataUrlCache.set(entry.id, iconCanvas.toDataURL('image/png'));
          } catch {
            // ignore tainted canvas
          }
        }
      } catch {
        // Fallback cleanly to inline SVG icons
      } finally {
        loadingUrls.delete(STATUS_SHEET_URL);
        notifyAtlasListeners();
      }
    },
    () => {
      loadingUrls.delete(STATUS_SHEET_URL);
    }
  );
}

export function getElementalVfxSprite(
  element: VfxElementFamily,
  archetype: VfxSpriteArchetype
): HTMLCanvasElement | null {
  const key = `${element}:${archetype}`;
  const cached = vfxCache.get(key);
  if (cached) return cached;
  triggerElementSheetLoad(element);
  return null;
}

export function getElementalVfxFrames(
  element: VfxElementFamily,
  archetype: VfxSpriteArchetype
): HTMLCanvasElement[] | null {
  const key = `${element}:${archetype}`;
  const cached = vfxFramesCache.get(key);
  if (cached && cached.length > 0) return cached;
  triggerElementSheetLoad(element);
  return null;
}

export function getElementalVfxFrame(
  element: VfxElementFamily,
  archetype: VfxSpriteArchetype,
  frameIndex: number
): HTMLCanvasElement | null {
  const frames = getElementalVfxFrames(element, archetype);
  if (frames && frames.length > 0) {
    const safeIdx = ((Math.floor(frameIndex) % frames.length) + frames.length) % frames.length;
    return frames[safeIdx];
  }
  return getElementalVfxSprite(element, archetype);
}

export function getStatusIconCanvas(statusId: string): HTMLCanvasElement | null {
  if (!isSheetBackedStatusId(statusId)) return null;
  const cached = statusIconCache.get(statusId);
  if (cached) return cached;
  triggerStatusSheetLoad();
  return null;
}

export function getStatusIconFrames(statusId: string): HTMLCanvasElement[] | null {
  if (!isSheetBackedStatusId(statusId)) return null;
  const cached = statusIconFramesCache.get(statusId);
  if (cached && cached.length > 0) return cached;
  triggerStatusSheetLoad();
  return null;
}

export function getStatusIconFrame(statusId: string, frameIndex: number): HTMLCanvasElement | null {
  const frames = getStatusIconFrames(statusId);
  if (frames && frames.length > 0) {
    const safeIdx = ((Math.floor(frameIndex) % frames.length) + frames.length) % frames.length;
    return frames[safeIdx];
  }
  return getStatusIconCanvas(statusId);
}

export function getStatusIconDataUrl(statusId: string): string | null {
  if (!isSheetBackedStatusId(statusId)) return null;
  const cached = statusDataUrlCache.get(statusId);
  if (cached) return cached;
  triggerStatusSheetLoad();
  return null;
}

export function getStatusParticleCanvas(statusId: string): HTMLCanvasElement | null {
  if (!isSheetBackedStatusId(statusId)) return null;
  const cached = statusParticleCache.get(statusId);
  if (cached) return cached;
  triggerStatusSheetLoad();
  return null;
}

export function getStatusParticleFrames(statusId: string): HTMLCanvasElement[] | null {
  if (!isSheetBackedStatusId(statusId)) return null;
  const cached = statusParticleFramesCache.get(statusId);
  if (cached && cached.length > 0) return cached;
  triggerStatusSheetLoad();
  return null;
}

/**
 * Maps any Pangaea combat element + skill context cleanly into one of the 9 64-bit VFX sheets.
 */
export function resolveVfxElementFamily(
  element?: string | null,
  skillNameOrId?: string | null
): VfxElementFamily {
  const name = (skillNameOrId ?? '').toLowerCase();
  if (
    name.includes('glacial') ||
    name.includes('frost') ||
    name.includes('rime') ||
    name.includes('permafrost') ||
    name.includes('avalanche') ||
    name.includes('yule') ||
    name.includes('ice') ||
    name.includes('snow') ||
    name.includes('blizzard') ||
    name.includes('shatter') ||
    name.includes('boulder toss')
  ) {
    return 'ice';
  }
  if (
    name.includes('venom') ||
    name.includes('poison') ||
    name.includes('toxic') ||
    name.includes('blight') ||
    name.includes('viper') ||
    name.includes('serpent')
  ) {
    return 'venom';
  }
  if (
    name.includes('blood') ||
    name.includes('hemorrhage') ||
    name.includes('crimson') ||
    name.includes('sanguine') ||
    name.includes('rend') ||
    name.includes('bleed')
  ) {
    return 'blood';
  }
  if (
    name.includes('curse') ||
    name.includes('hex') ||
    name.includes('wither') ||
    name.includes('shadow') ||
    name.includes('void') ||
    name.includes('soul') ||
    name.includes('reap')
  ) {
    return 'curse';
  }

  switch ((element ?? '').toLowerCase()) {
    case 'ice':
    case 'frost':
      return 'ice';
    case 'fire':
    case 'ember':
      return 'fire';
    case 'earth':
      return 'earth';
    case 'water':
      return 'water';
    case 'astral':
    case 'light':
      return 'astral';
    case 'storm':
    case 'wind':
    case 'lightning':
      return 'storm';
    case 'curse':
    case 'shadow':
    case 'void':
    case 'dark':
      return 'curse';
    case 'venom':
    case 'poison':
      return 'venom';
    case 'blood':
      return 'blood';
    case 'physical':
    default:
      return name.includes('earth') || name.includes('crag') || name.includes('stone')
        ? 'earth'
        : 'astral';
  }
}

export function preloadElementalVfxAtlas(): void {
  triggerStatusSheetLoad();
  (Object.keys(ELEMENTAL_VFX_SHEET_URLS) as VfxElementFamily[]).forEach((el) => {
    triggerElementSheetLoad(el);
  });
}
