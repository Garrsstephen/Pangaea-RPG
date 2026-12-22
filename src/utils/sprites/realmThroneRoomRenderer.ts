// High-Definition 64-Bit Pixel-Art Realm Throne Room Scene Engine (384x192 integer pixel grid)
// Renders all 18 Realm Throne Rooms (including Niflheim's Abyss / Ymir, Iceland, Atlantis, Pale Bastion,
// Stonehenge, and all outer realms) with:
//   1. High-density 1px/2px sky, stars, dithered aurora curtains, caustics, magma cascades & distant terrain
//   2. Four sculpted architectural pillars with fine 1px facets, icicles/fluting/masonry, runes & royal banners
//   3. Crisp perspective tile floor with 1px grout/ice cracks, embroidered woven carpet & stepped stone dais
//   4. Bespoke ornate Throne split into Backrest + Foreground Armrests with #090d16 outer ink silhouettes
//   5. Dedicated 96x96 (112x112 rising) Enthroned Realm God sprite pass with 1-bit alpha cleanup,
//      1px deep dark ink outline (#090d16) & directional rim-light separation
//   6. Live flickering pixel braziers & animated crisp elemental pixel particles

import type { ImmortalId } from '../../data/realmImmortalData';
import { getRealmTheme, type ThroneRealmId } from '../../data/realmThemes';
import { getHdHeroSpriteCanvas } from './hdHeroSprites';
import { getHdMobOrBossCanvas } from './hdMobSprites';
import {
  PixelBuffer,
  bayerThreshold,
  hash2D,
  makeRamp,
  parseHex,
  pickRampColor,
  valueNoise2D,
  type PixelRamp,
} from './pixelArt64Engine';

export const THRONE_SCENE_W = 384;
export const THRONE_SCENE_H = 192;

const CX = 192; // Exact horizontal center of 384px wide scene
const FLOOR_Y = 130; // Horizon line for perspective tile floor
const INK_HEX = '#090D16';

interface RealmThronePaletteSpec {
  skyStops: string[];
  stoneRamp: PixelRamp;
  accentRamp: PixelRamp;
  floorRamp: PixelRamp;
  carpetHex: string;
  carpetTrimHex: string;
  flameColors: { outer: string; mid: string; core: string };
  runeKind: 'triskele' | 'futhark' | 'ankh' | 'star' | 'trident' | 'sun' | 'crown' | 'fang';
  hasMoss?: boolean;
  mossHex?: string;
  mossDarkHex?: string;
  flutedPillars?: boolean;
  brickPillars?: boolean;
  throneCrownStyle: 'sarsen' | 'trident' | 'gothic' | 'astrolabe' | 'horns' | 'pagoda' | 'sun' | 'spikes' | 'marble';
}

const REALM_THRONE_SPECS: Record<ThroneRealmId, RealmThronePaletteSpec> = {
  stonehenge: {
    skyStops: ['#04110C', '#0A261B', '#14442E', '#2A5C3D', '#6E7A3E'],
    stoneRamp: makeRamp('#090D16', '#1F2933', '#36434F', '#586773', '#8496A4', '#B8C9D4'),
    accentRamp: makeRamp('#0D1208', '#2C421C', '#4D732E', '#84A83E', '#D4A24C', '#FEF08A'),
    floorRamp: makeRamp('#06110C', '#102419', '#1A3A28', '#28523A', '#3F7350', '#69A378'),
    carpetHex: '#0F5132',
    carpetTrimHex: '#D4A24C',
    flameColors: { outer: '#10B981', mid: '#6EE7B7', core: '#FEF9C3' },
    runeKind: 'triskele',
    hasMoss: true,
    mossHex: '#4ADE80',
    mossDarkHex: '#166534',
    throneCrownStyle: 'sarsen',
  },
  atlantis: {
    skyStops: ['#020E17', '#052236', '#0A3F5C', '#126480', '#1E8EA6'],
    stoneRamp: makeRamp('#04151B', '#0B3540', '#125968', '#1D8494', '#4EC5D1', '#A5F3FC'),
    accentRamp: makeRamp('#1C1204', '#4A2C0A', '#854D0E', '#CA8A04', '#FACC15', '#FEF9C3'),
    floorRamp: makeRamp('#031117', '#082633', '#0F4254', '#186278', '#3393AD', '#7DD3FC'),
    carpetHex: '#0F766E',
    carpetTrimHex: '#FACC15',
    flameColors: { outer: '#0EA5E9', mid: '#5EEAD4', core: '#ECFEFF' },
    runeKind: 'trident',
    hasMoss: true,
    mossHex: '#10B981',
    mossDarkHex: '#065F46',
    flutedPillars: true,
    throneCrownStyle: 'trident',
  },
  pale_bastion: {
    skyStops: ['#0B0A08', '#1A1712', '#2E281D', '#4A402E', '#6B5E43'],
    stoneRamp: makeRamp('#12100C', '#383328', '#6B6350', '#A89F86', '#DCD6BE', '#FAF8EE'),
    accentRamp: makeRamp('#1A1105', '#4D320E', '#8A5B1A', '#C88D2E', '#F2C14E', '#FEF9C3'),
    floorRamp: makeRamp('#0E0D0A', '#24211B', '#3E392E', '#615948', '#8F856E', '#CFC6AC'),
    carpetHex: '#114B3A',
    carpetTrimHex: '#F2C14E',
    flameColors: { outer: '#059669', mid: '#34D399', core: '#FAF8EE' },
    runeKind: 'crown',
    brickPillars: true,
    throneCrownStyle: 'gothic',
  },
  astral_archive: {
    skyStops: ['#040312', '#0D0B2B', '#1B164F', '#2F247A', '#4B32A3'],
    stoneRamp: makeRamp('#070618', '#151238', '#292266', '#463A9E', '#7568D9', '#C7D2FE'),
    accentRamp: makeRamp('#1C1306', '#4E3410', '#8A5D1E', '#C98F30', '#F5C451', '#FEF9C3'),
    floorRamp: makeRamp('#060514', '#110E2E', '#1E1A4D', '#322B78', '#5249A8', '#8B80E0'),
    carpetHex: '#312E81',
    carpetTrimHex: '#F5C451',
    flameColors: { outer: '#6366F1', mid: '#C084FC', core: '#FEF9C3' },
    runeKind: 'star',
    throneCrownStyle: 'astrolabe',
  },
  hell: {
    skyStops: ['#0B0203', '#240507', '#4A0A0D', '#7F1215', '#B91C1C'],
    stoneRamp: makeRamp('#090406', '#1C0B0E', '#36161B', '#522229', '#75343C', '#A64D57'),
    accentRamp: makeRamp('#2A0505', '#7F1D1D', '#DC2626', '#F97316', '#FACC15', '#FEF9C3'),
    floorRamp: makeRamp('#0D0405', '#210A0C', '#3B1215', '#5C1C1E', '#8C2D26', '#D94B2B'),
    carpetHex: '#7F1D1D',
    carpetTrimHex: '#F97316',
    flameColors: { outer: '#DC2626', mid: '#F97316', core: '#FEF9C3' },
    runeKind: 'fang',
    throneCrownStyle: 'horns',
  },
  niflheim: {
    skyStops: ['#030916', '#06162B', '#0C2B4D', '#124670', '#1B6596'],
    stoneRamp: makeRamp('#061120', '#0F2A47', '#1B4B75', '#2E78AD', '#7CCDF7', '#EFF9FF'),
    accentRamp: makeRamp('#070D17', '#16253A', '#29405E', '#48688F', '#86B0D9', '#E0F2FE'),
    floorRamp: makeRamp('#040D18', '#0A2036', '#123859', '#1D5682', '#3988BD', '#8ED4FA'),
    carpetHex: '#074C73',
    carpetTrimHex: '#BAE6FD',
    flameColors: { outer: '#0284C7', mid: '#7DD3FC', core: '#F8FAFC' },
    runeKind: 'futhark',
    throneCrownStyle: 'spikes',
  },
  valhalla: {
    skyStops: ['#120B03', '#2B1A06', '#52320B', '#875312', '#C9841D'],
    stoneRamp: makeRamp('#140D07', '#382210', '#633B1A', '#945B28', '#C98A48', '#FDE68A'),
    accentRamp: makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#C9831E', '#FBBF24', '#FEF9C3'),
    floorRamp: makeRamp('#120C05', '#291B0A', '#472E11', '#6E491B', '#9E6E2B', '#D9A64C'),
    carpetHex: '#92400E',
    carpetTrimHex: '#FEF08A',
    flameColors: { outer: '#D97706', mid: '#FBBF24', core: '#FEFCE8' },
    runeKind: 'futhark',
    flutedPillars: true,
    throneCrownStyle: 'gothic',
  },
  winter_dark: {
    skyStops: ['#09030A', '#1C0715', '#3B0C21', '#631331', '#8C1A3D'],
    stoneRamp: makeRamp('#0B060D', '#1F1524', '#382A40', '#5E4E66', '#9CA3AF', '#E2E8F0'),
    accentRamp: makeRamp('#19040A', '#4C0D22', '#881337', '#BE123C', '#F43F5E', '#FDA4AF'),
    floorRamp: makeRamp('#0C060F', '#1A0E21', '#2D1A38', '#442A52', '#644575', '#9677A6'),
    carpetHex: '#881337',
    carpetTrimHex: '#7DD3FC',
    flameColors: { outer: '#BE123C', mid: '#FB7185', core: '#FFE4E6' },
    runeKind: 'fang',
    throneCrownStyle: 'horns',
  },
  the_jade: {
    skyStops: ['#031410', '#063327', '#0A5440', '#127D5E', '#2BA880'],
    stoneRamp: makeRamp('#041C14', '#064E3B', '#047857', '#10B981', '#6EE7B7', '#ECFDF5'),
    accentRamp: makeRamp('#1E1205', '#691010', '#B91C1C', '#D97706', '#FBBF24', '#FEF9C3'),
    floorRamp: makeRamp('#041711', '#083326', '#0E523D', '#177558', '#2EA17B', '#6EE7B7'),
    carpetHex: '#991B1B',
    carpetTrimHex: '#FBBF24',
    flameColors: { outer: '#059669', mid: '#34D399', core: '#FEF9C3' },
    runeKind: 'crown',
    throneCrownStyle: 'pagoda',
  },
  sanctum: {
    skyStops: ['#0E0419', '#24093D', '#43126B', '#6E1D8F', '#A33368'],
    stoneRamp: makeRamp('#12041F', '#2E104E', '#4C1D7A', '#7E22CE', '#A855F7', '#E9D5FF'),
    accentRamp: makeRamp('#1E1205', '#4D2D0A', '#9A3412', '#EA580C', '#F59E0B', '#FEF08A'),
    floorRamp: makeRamp('#11061C', '#240E38', '#3B1859', '#5A2585', '#823FB0', '#B673DB'),
    carpetHex: '#6B21A8',
    carpetTrimHex: '#F97316',
    flameColors: { outer: '#EA580C', mid: '#F97316', core: '#FEF08A' },
    runeKind: 'trident',
    brickPillars: true,
    throneCrownStyle: 'sun',
  },
  uluru: {
    skyStops: ['#140605', '#3B120C', '#702213', '#B03C19', '#D96B27'],
    stoneRamp: makeRamp('#1C0A05', '#4D1A0E', '#852D14', '#C2410C', '#EA580C', '#FDBA74'),
    accentRamp: makeRamp('#1E0821', '#6B185C', '#BE185D', '#EC4899', '#22D3EE', '#FEF9C3'),
    floorRamp: makeRamp('#1A0905', '#38150B', '#5E2411', '#8A3718', '#B85426', '#E38344'),
    carpetHex: '#9A3412',
    carpetTrimHex: '#22D3EE',
    flameColors: { outer: '#EC4899', mid: '#F59E0B', core: '#FEF9C3' },
    runeKind: 'sun',
    brickPillars: true,
    throneCrownStyle: 'sun',
  },
  overvoid: {
    skyStops: ['#03050A', '#0A101D', '#141E33', '#22314F', '#374C73'],
    stoneRamp: makeRamp('#04070D', '#0F172A', '#1E293B', '#334155', '#64748B', '#CBD5E1'),
    accentRamp: makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#C98F30', '#E2E8F0', '#FFFFFF'),
    floorRamp: makeRamp('#050810', '#0F1626', '#1B263D', '#2C3B59', '#455980', '#7990B8'),
    carpetHex: '#1E293B',
    carpetTrimHex: '#E2E8F0',
    flameColors: { outer: '#38BDF8', mid: '#CBD5E1', core: '#FFFFFF' },
    runeKind: 'ankh',
    brickPillars: true,
    throneCrownStyle: 'astrolabe',
  },
  caverns: {
    skyStops: ['#05020C', '#120624', '#240C45', '#3A136B', '#551E94'],
    stoneRamp: makeRamp('#070310', '#160A2B', '#29124D', '#432075', '#6838A8', '#A855F7'),
    accentRamp: makeRamp('#1E0836', '#581C87', '#7C3AED', '#A855F7', '#E879F9', '#FAE8FF'),
    floorRamp: makeRamp('#07030F', '#140826', '#241042', '#3A1B66', '#582E91', '#8252BD'),
    carpetHex: '#4C1D95',
    carpetTrimHex: '#E879F9',
    flameColors: { outer: '#7C3AED', mid: '#E879F9', core: '#FAE8FF' },
    runeKind: 'star',
    throneCrownStyle: 'spikes',
  },
  xibalba: {
    skyStops: ['#03120D', '#072B1F', '#0D4A34', '#166E4C', '#2A8F5E'],
    stoneRamp: makeRamp('#081711', '#15382A', '#245B44', '#3D8262', '#68B08C', '#A7F3D0'),
    accentRamp: makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#D97706', '#F59E0B', '#FEF08A'),
    floorRamp: makeRamp('#06140F', '#0F2E22', '#1B4A38', '#2B6950', '#448C6D', '#73B898'),
    carpetHex: '#065F46',
    carpetTrimHex: '#F59E0B',
    flameColors: { outer: '#10B981', mid: '#F59E0B', core: '#FEF3C7' },
    runeKind: 'sun',
    hasMoss: true,
    mossHex: '#22C55E',
    mossDarkHex: '#14532D',
    brickPillars: true,
    throneCrownStyle: 'pagoda',
  },
  hunting_grounds: {
    skyStops: ['#0A0305', '#21070C', '#420D15', '#69151E', '#911F28'],
    stoneRamp: makeRamp('#120907', '#2B1611', '#4A261D', '#6E3B2E', '#965848', '#C98A77'),
    accentRamp: makeRamp('#1A1816', '#47433E', '#78716C', '#A8A29E', '#D6D3D1', '#F5F5F4'),
    floorRamp: makeRamp('#0D0506', '#210E11', '#38191E', '#57282F', '#7D3F47', '#A8626B'),
    carpetHex: '#7F1D1D',
    carpetTrimHex: '#E7E5E4',
    flameColors: { outer: '#B91C1C', mid: '#F87171', core: '#FEE2E2' },
    runeKind: 'fang',
    throneCrownStyle: 'horns',
  },
  iron_wood: {
    skyStops: ['#120503', '#2E0D06', '#541A0B', '#802B11', '#B34318'],
    stoneRamp: makeRamp('#090C12', '#1B2230', '#303B4F', '#4B5B75', '#788AA8', '#CBD5E1'),
    accentRamp: makeRamp('#1C0E05', '#4A240B', '#803E12', '#B45309', '#EA8C24', '#FDE047'),
    floorRamp: makeRamp('#0E0806', '#21130D', '#382117', '#543324', '#784D38', '#A67358'),
    carpetHex: '#991B1B',
    carpetTrimHex: '#FCD34D',
    flameColors: { outer: '#DC2626', mid: '#F97316', core: '#FEF08A' },
    runeKind: 'crown',
    brickPillars: true,
    throneCrownStyle: 'gothic',
  },
  marble_pantheon: {
    skyStops: ['#071029', '#112252', '#1C3B82', '#2957B5', '#4B82E0'],
    stoneRamp: makeRamp('#111827', '#334155', '#64748B', '#94A3B8', '#E2E8F0', '#FFFFFF'),
    accentRamp: makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#CA8A04', '#FACC15', '#FEF9C3'),
    floorRamp: makeRamp('#0E1424', '#1F2A42', '#354566', '#54688F', '#8398BD', '#C4D4EB'),
    carpetHex: '#1D4ED8',
    carpetTrimHex: '#FACC15',
    flameColors: { outer: '#2563EB', mid: '#FACC15', core: '#FEF9C3' },
    runeKind: 'crown',
    flutedPillars: true,
    throneCrownStyle: 'marble',
  },
  iceland: {
    skyStops: ['#020714', '#061A2E', '#0A354F', '#124B63', '#2B324A'],
    stoneRamp: makeRamp('#060911', '#151D2B', '#253145', '#3B4C66', '#647999', '#B6CCE6'),
    accentRamp: makeRamp('#1C1004', '#4A280A', '#854D0E', '#D97706', '#FACC15', '#FEF9C3'),
    floorRamp: makeRamp('#050810', '#111827', '#1E293B', '#334155', '#475569', '#7DD3FC'),
    carpetHex: '#0C4A6E',
    carpetTrimHex: '#FACC15',
    flameColors: { outer: '#0284C7', mid: '#38BDF8', core: '#FEF9C3' },
    runeKind: 'futhark',
    throneCrownStyle: 'spikes',
  },
  eye_of_the_tempest: {
    skyStops: ['#050612', '#121336', '#261D59', '#4B2A85', '#7C3AED'],
    stoneRamp: makeRamp('#0C0807', '#261712', '#472C22', '#6E4636', '#966552', '#C79B88'),
    accentRamp: makeRamp('#070817', '#17193B', '#2B2E66', '#464A9E', '#7C80D6', '#D8B4FE'),
    floorRamp: makeRamp('#05141C', '#0A2938', '#114259', '#195E7D', '#2D85AB', '#67E8F9'),
    carpetHex: '#3B0764',
    carpetTrimHex: '#C084FC',
    flameColors: { outer: '#7C3AED', mid: '#F97316', core: '#FEF9C3' },
    runeKind: 'trident',
    flutedPillars: true,
    throneCrownStyle: 'spikes',
  },
  solar_observatory: {
    skyStops: ['#170B03', '#3D1D07', '#783B0C', '#B45D0E', '#EA8C15'],
    stoneRamp: makeRamp('#14110D', '#2E271E', '#4F4435', '#786852', '#A89476', '#E5D8C1'),
    accentRamp: makeRamp('#1C1004', '#4A280A', '#854D0E', '#CA8A04', '#FACC15', '#FEFCE8'),
    floorRamp: makeRamp('#17110B', '#2E2216', '#4A3724', '#6E5338', '#9C7852', '#D4A877'),
    carpetHex: '#92400E',
    carpetTrimHex: '#FEF08A',
    flameColors: { outer: '#EA580C', mid: '#FACC15', core: '#FEFCE8' },
    runeKind: 'sun',
    brickPillars: true,
    throneCrownStyle: 'astrolabe',
  },
};

interface CachedThroneLayers {
  backCanvas: HTMLCanvasElement;
  frontCanvas: HTMLCanvasElement;
}

const throneLayerCache = new Map<ThroneRealmId, CachedThroneLayers>();

// Cache for 1px dark-outlined & rim-lit high-contrast Enthroned Realm God sprites
const outlinedGodCache = new Map<string, HTMLCanvasElement>();

function getOutlinedEnthronedGodCanvas(
  immortalId: ImmortalId,
  rawSprite: HTMLCanvasElement,
  targetSize: number,
  rimHex: string
): HTMLCanvasElement {
  const key = `${immortalId}:${rawSprite.width}x${rawSprite.height}:${targetSize}:${rimHex}`;
  const cached = outlinedGodCache.get(key);
  if (cached) return cached;

  // Pad by 2px on each side so the crisp 1px #090d16 silhouette outline never clips
  const pad = 2;
  const outW = targetSize + pad * 2;
  const outH = targetSize + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawSprite;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(rawSprite, pad, pad, targetSize, targetSize);

  const img = ctx.getImageData(0, 0, outW, outH);
  const d = img.data;
  const mask = new Uint8Array(outW * outH);

  // 1. Alpha-threshold & anti-halo cleanup pass (strips white/semi-transparent matte fringes)
  for (let i = 0; i < outW * outH; i++) {
    const idx = i * 4;
    const a = d[idx + 3];
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    const isLightFringe = a < 235 && r > 210 && g > 210 && b > 210;
    if (a < 185 || isLightFringe) {
      d[idx] = 0;
      d[idx + 1] = 0;
      d[idx + 2] = 0;
      d[idx + 3] = 0;
    } else {
      d[idx + 3] = 255;
      mask[i] = 1;
    }
  }

  // 2. Subtle 1px directional top/side rim-light on upper silhouette pixels for razor-sharp crown/shoulder contrast
  const rim = parseHex(rimHex);
  for (let y = 1; y < outH - 1; y++) {
    for (let x = 1; x < outW - 1; x++) {
      const p = y * outW + x;
      if (!mask[p]) continue;
      const topEmpty = mask[p - outW] === 0;
      const leftEmpty = mask[p - 1] === 0;
      const rightEmpty = mask[p + 1] === 0;
      if (topEmpty || (y < outH * 0.55 && (leftEmpty || rightEmpty))) {
        const idx = p * 4;
        const blend = topEmpty ? 0.34 : 0.2;
        d[idx] = Math.min(255, Math.round(d[idx] * (1 - blend) + rim.r * blend));
        d[idx + 1] = Math.min(255, Math.round(d[idx + 1] * (1 - blend) + rim.g * blend));
        d[idx + 2] = Math.min(255, Math.round(d[idx + 2] * (1 - blend) + rim.b * blend));
      }
    }
  }

  // 3. Crisp 1px deep dark ink outline (#090d16) around every transparent neighbor of opaque pixels
  const ink = parseHex(INK_HEX);
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const p = y * outW + x;
      if (mask[p]) continue;
      const hasOpaqueNeighbor =
        (x > 0 && mask[p - 1] === 1) ||
        (x < outW - 1 && mask[p + 1] === 1) ||
        (y > 0 && mask[p - outW] === 1) ||
        (y < outH - 1 && mask[p + outW] === 1);
      if (hasOpaqueNeighbor) {
        const idx = p * 4;
        d[idx] = ink.r;
        d[idx + 1] = ink.g;
        d[idx + 2] = ink.b;
        d[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  outlinedGodCache.set(key, canvas);
  return canvas;
}

// Helper: draw fine 1px hanging icicle cluster along a horizontal ledge
function paintIcicleFringe(buf: PixelBuffer, x0: number, x1: number, y: number, seed: number) {
  for (let x = x0; x <= x1; x += 3) {
    const h = 3 + Math.floor(hash2D(x, y, seed) * 11);
    const w = h > 8 ? 3 : 2;
    for (let dy = 0; dy < h; dy++) {
      const taper = dy > h * 0.55 ? 1 : w;
      const sx = x + Math.floor((w - taper) / 2);
      for (let dx = 0; dx < taper; dx++) {
        const px = sx + dx;
        const py = y + dy;
        const col =
          dy === h - 1
            ? '#EFF9FF'
            : dx === 0
              ? '#BAE6FD'
              : dy < 3
                ? '#38BDF8'
                : '#1D5B8A';
        buf.setPx(px, py, parseHex(col));
      }
      // 1px dark outline right edge
      buf.setPx(sx + taper, y + dy, parseHex(INK_HEX, 180));
    }
  }
}

// Helper: fine 1px crisp dark outline rectangle frame
function strokeRect1px(buf: PixelBuffer, x: number, y: number, w: number, h: number, hex: string) {
  const c = parseHex(hex);
  for (let i = 0; i < w; i++) {
    buf.setPx(x + i, y, c);
    buf.setPx(x + i, y + h - 1, c);
  }
  for (let j = 0; j < h; j++) {
    buf.setPx(x, y + j, c);
    buf.setPx(x + w - 1, y + j, c);
  }
}

// ============================================================================
// SKY & DISTANT BACKDROP STORYTELLING PER REALM (384x192 HIGH-DETAIL)
// ============================================================================
function paintBackdropStory(buf: PixelBuffer, realmId: ThroneRealmId, spec: RealmThronePaletteSpec) {
  buf.ditherGradientRect(0, 0, THRONE_SCENE_W, FLOOR_Y + 4, spec.skyStops);
  const theme = getRealmTheme(realmId);

  // Crisp subtle dithered god-ray cone descending behind the throne (restrained so figure contrast stays sharp)
  for (let y = 0; y < FLOOR_Y + 2; y++) {
    const spread = 28 + y * 0.6;
    const x0 = Math.max(0, Math.round(CX - spread));
    const x1 = Math.min(THRONE_SCENE_W - 1, Math.round(CX + spread));
    for (let x = x0; x <= x1; x++) {
      const edge = 1 - Math.abs(x - CX) / Math.max(1, spread);
      const strength = edge * (1 - y / 170) * 0.19;
      if (strength > bayerThreshold(x, y) * 0.36) {
        buf.addGlowPx(x, y, parseHex(theme.palette.primaryHex), strength);
      }
    }
  }

  // Realm-specific distant environmental storytelling at 384x192 fine pixel density
  if (realmId === 'niflheim') {
    // 1. Crisp 1px starfield & diamond ice-stars in deep Nordic sky
    for (let s = 0; s < 68; s++) {
      const sx = Math.floor(hash2D(s, 1, 141) * THRONE_SCENE_W);
      const sy = Math.floor(hash2D(s, 2, 141) * 78);
      const col = s % 5 === 0 ? '#FEF9C3' : s % 2 === 0 ? '#E0F2FE' : '#7DD3FC';
      buf.setPx(sx, sy, parseHex(col, 230));
      if (s % 11 === 0) {
        buf.setPx(sx - 1, sy, parseHex('#7DD3FC', 140));
        buf.setPx(sx + 1, sy, parseHex('#7DD3FC', 140));
        buf.setPx(sx, sy - 1, parseHex('#7DD3FC', 140));
        buf.setPx(sx, sy + 1, parseHex('#7DD3FC', 140));
      }
    }

    // 2. Layered 1px vertical dithered aurora borealis curtains (emerald -> cyan -> frost violet)
    for (let x = 0; x < THRONE_SCENE_W; x++) {
      const waveA = Math.round(14 + Math.sin(x * 0.028) * 9 + Math.cos(x * 0.072) * 3);
      const curtainH = 18 + Math.round(Math.sin(x * 0.055 + 1.2) * 6);
      const fold = 0.55 + 0.45 * Math.sin(x * 0.14);
      for (let dy = 0; dy < curtainH; dy++) {
        const y = waveA + dy;
        const vFade = Math.sin((dy / curtainH) * Math.PI);
        const intensity = vFade * fold * 0.52;
        if (intensity > bayerThreshold(x, y) * 0.32) {
          const hex = dy < curtainH * 0.35 ? '#34D399' : dy < curtainH * 0.72 ? '#38BDF8' : '#818CF8';
          buf.addGlowPx(x, y, parseHex(hex), intensity);
        }
      }
    }

    // 3. Distant shadowed frost-peak range (far atmospheric layer)
    const farPeakRamp = makeRamp('#050D1A', '#091A30', '#102C4D', '#18416B', '#286496', '#5FA8D3');
    buf.drawMaterialPoly(
      [[0, FLOOR_Y], [28, 72], [68, 96], [114, 58], [156, 86], [192, 66], [228, 86], [270, 58], [316, 96], [356, 72], [384, FLOOR_Y]],
      farPeakRamp,
      { seed: 43, cracks: true }
    );

    // 4. Midground faceted jagged glacial peaks with crisp 1px specular ice ridges & dark crevasses
    buf.drawMaterialPoly(
      [[0, FLOOR_Y], [44, 66], [88, 108], [128, 74], [156, 114], [228, 114], [256, 74], [296, 108], [340, 66], [384, FLOOR_Y]],
      spec.accentRamp,
      { seed: 44, cracks: true, rimHex: '#BAE6FD', rimSide: 'left' }
    );
    // Specular 1px snow-ridge highlights on glacier crests
    buf.drawLine(44, 66, 66, 88, '#E0F2FE', 210, 1);
    buf.drawLine(128, 74, 144, 98, '#BAE6FD', 200, 1);
    buf.drawLine(256, 74, 240, 98, '#BAE6FD', 200, 1);
    buf.drawLine(340, 66, 318, 88, '#E0F2FE', 210, 1);

    // 5. Overhead frozen cavern ice-arch ribs & fine 1px hanging icicle stalactites along upper frame
    buf.drawMaterialPoly([[0, 0], [116, 0], [82, 16], [42, 22], [0, 32]], spec.stoneRamp, { seed: 46, cracks: true });
    buf.drawMaterialPoly([[384, 0], [268, 0], [302, 16], [342, 22], [384, 32]], spec.stoneRamp, { seed: 47, cracks: true });
    paintIcicleFringe(buf, 4, 88, 16, 401);
    paintIcicleFringe(buf, 296, 380, 16, 402);
  } else if (realmId === 'stonehenge') {
    // Glowing solstice moon above Salisbury Plain + distant standing sarsen circle
    buf.drawGlowDisc(CX, 34, 42, 42, '#6EE7B7', 0.42);
    buf.fillEllipse(CX, 34, 15, 15, (_x, _y, _nx, _ny, d) =>
      d > 0.88 ? parseHex('#34D399') : parseHex(d < 0.48 ? '#FEF9C3' : '#A7F3D0')
    );
    // Rolling twilight Salisbury hills
    for (let x = 0; x < THRONE_SCENE_W; x++) {
      const hillY = Math.round(104 + Math.sin(x * 0.022) * 7 + Math.cos(x * 0.055) * 3);
      for (let y = hillY; y < FLOOR_Y + 2; y++) {
        buf.setPx(x, y, parseHex(y - hillY < 2 ? '#2B6140' : y - hillY < 6 ? '#193D28' : '#0E261B'));
      }
    }
    // Distant outer ring of misty sarsen trilithons on the horizon
    for (const dx of [64, 108, 256, 300]) {
      buf.fillRect(dx, 86, 7, 30, '#1B3027');
      buf.fillRect(dx + 13, 86, 7, 30, '#1B3027');
      buf.fillRect(dx - 2, 80, 24, 7, '#2A4A3D');
      strokeRect1px(buf, dx - 2, 80, 24, 7, INK_HEX);
    }
    // Ancient living oak canopy branches arching into upper corners
    const oakRamp = makeRamp('#040D08', '#0A2114', '#143B24', '#1F5734', '#317848', '#4EA366');
    buf.drawMaterialPoly([[0, 0], [108, 0], [78, 20], [38, 28], [0, 38]], oakRamp, { seed: 31 });
    buf.drawMaterialPoly([[384, 0], [276, 0], [306, 20], [346, 28], [384, 38]], oakRamp, { seed: 32 });
  } else if (realmId === 'atlantis') {
    // Diagonal undersea light caustics from ocean surface + sunken arched aqueducts
    for (let i = 0; i < 7; i++) {
      const rx = 34 + i * 54;
      buf.drawLine(rx, 0, rx - 28, 126, '#5EEAD4', 38, 4);
      buf.drawLine(rx + 6, 0, rx - 22, 126, '#ECFEFF', 22, 1);
    }
    for (let ax = 28; ax < 356; ax += 48) {
      buf.fillRect(ax, 76, 9, 54, '#093445');
      buf.fillRect(ax + 1, 76, 2, 54, '#135D73');
      buf.fillRect(ax + 9, 76, 39, 7, '#0E4F63');
      strokeRect1px(buf, ax, 76, 9, 54, INK_HEX);
    }
  } else if (realmId === 'astral_archive' || realmId === 'overvoid') {
    // Twinkling 1px starfield + concentric celestial astrolabe rings behind throne
    for (let s = 0; s < 78; s++) {
      const sx = Math.floor(hash2D(s, 1, 91) * THRONE_SCENE_W);
      const sy = Math.floor(hash2D(s, 2, 91) * 116);
      buf.setPx(sx, sy, parseHex(s % 3 === 0 ? '#FEF9C3' : '#C7D2FE', 230));
    }
    buf.fillEllipse(CX, 66, 66, 66, (x, y, _nx, _ny, d) =>
      d > 0.955 && d < 0.992 ? pickRampColor(spec.accentRamp, 0.78, x, y) : null
    );
    buf.fillEllipse(CX, 66, 48, 48, (_x, _y, _nx, _ny, d) =>
      d > 0.95 && d < 0.992 ? parseHex(theme.palette.primaryHex, 195) : null
    );
    if (realmId === 'overvoid') {
      buf.drawGlowDisc(CX, 28, 26, 26, '#E2E8F0', 0.45);
      buf.fillEllipse(CX, 28, 13, 13, (_x, _y, _nx, _ny, d) =>
        d > 0.8 ? parseHex('#FFFFFF') : parseHex('#050811')
      );
    }
  } else if (realmId === 'hell' || realmId === 'iron_wood') {
    // Obsidian caldera ridges + twin molten lava waterfalls
    buf.drawMaterialPoly(
      [[0, FLOOR_Y], [54, 54], [118, 92], [164, 62], [220, 62], [266, 92], [330, 54], [384, FLOOR_Y]],
      spec.stoneRamp,
      { seed: 88, cracks: true }
    );
    for (const lx of [92, 278]) {
      buf.ditherGradientRect(lx, 18, 14, 112, ['#7F1D1D', '#DC2626', '#F97316', '#FEF08A']);
      buf.fillRect(lx + 5, 22, 2, 104, '#FEF9C3');
      buf.drawGlowDisc(lx + 7, 122, 24, 11, '#F97316', 0.45);
    }
  } else if (realmId === 'valhalla') {
    // Shimmering pixel Bifrost rainbow arch across golden sky
    const bifrost = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
    bifrost.forEach((col, i) => {
      const r = 78 + i * 2;
      for (let deg = 195; deg <= 345; deg++) {
        const rad = (deg * Math.PI) / 180;
        buf.setPx(Math.round(CX + Math.cos(rad) * r), Math.round(104 + Math.sin(rad) * r), parseHex(col, 185));
      }
    });
  } else if (realmId === 'iceland') {
    // Sweeping Icelandic aurora ribbons + volcanic glacier ridge + crackling storm arcs
    for (let s = 0; s < 58; s++) {
      const sx = Math.floor(hash2D(s, 5, 119) * THRONE_SCENE_W);
      const sy = Math.floor(hash2D(s, 7, 119) * 82);
      buf.setPx(sx, sy, parseHex(s % 3 === 0 ? '#FEF9C3' : '#BAE6FD', 220));
    }
    for (let x = 0; x < THRONE_SCENE_W; x++) {
      const ay = Math.round(20 + Math.sin(x * 0.028) * 10 + Math.cos(x * 0.064) * 3);
      for (let dy = 0; dy < 16; dy++) {
        const fade = 1 - dy / 16;
        const col = dy < 5 ? '#34D399' : dy < 11 ? '#38BDF8' : '#818CF8';
        buf.addGlowPx(x, ay + dy, parseHex(col), fade * 0.44);
      }
    }
    const glacierRidge = makeRamp('#061424', '#0F304D', '#1E5278', '#3B82A8', '#7DD3FC', '#E0F2FE');
    buf.drawMaterialPoly(
      [[0, FLOOR_Y], [46, 64], [104, 102], [152, 58], [CX, 78], [232, 58], [280, 102], [338, 64], [384, FLOOR_Y]],
      glacierRidge,
      { seed: 191, cracks: true }
    );
    for (const lx of [108, 266]) {
      buf.ditherGradientRect(lx, 78, 10, 52, ['#7F1D1D', '#EA580C', '#F97316', '#FEF08A']);
      buf.drawGlowDisc(lx + 5, 124, 22, 10, '#F97316', 0.42);
    }
    buf.drawLine(142, 10, 158, 34, '#BAE6FD', 225, 1);
    buf.drawLine(158, 34, 150, 50, '#FEF9C3', 240, 1);
    buf.drawLine(242, 10, 226, 34, '#BAE6FD', 225, 1);
    buf.drawLine(226, 34, 234, 50, '#FEF9C3', 240, 1);
  } else if (realmId === 'pale_bastion' || realmId === 'marble_pantheon') {
    // Tall pointed gothic stained-glass lancets with fine 1px tracery mullions
    for (const wx of [92, CX, 292]) {
      buf.fillPolygon(
        [[wx - 17, 118], [wx - 17, 36], [wx, 18], [wx + 17, 36], [wx + 17, 118]],
        (x, y) => {
          if (Math.abs(x - wx) === 0 || y === 58 || y === 88) return parseHex(spec.stoneRamp.deep);
          return parseHex(y < 58 ? theme.palette.accentHex : theme.palette.primaryHex, 78);
        },
        INK_HEX
      );
    }
  } else if (realmId === 'uluru') {
    const cols = ['#EC4899', '#F59E0B', '#22D3EE', '#4ADE80'];
    cols.forEach((c, idx) => {
      for (let x = 36; x <= 348; x++) {
        const u = (x - 36) / 312;
        const y = Math.round(84 - Math.sin(u * Math.PI) * 56 + idx * 2);
        buf.setPx(x, y, parseHex(c, 200));
      }
    });
  } else if (realmId === 'caverns') {
    for (let x = 10; x < 374; x += 16) {
      const h = 16 + Math.floor(hash2D(x, 3, 77) * 30);
      buf.drawMaterialPoly([[x - 5, 0], [x + 5, 0], [x, h]], spec.stoneRamp, { seed: x });
    }
  } else if (realmId === 'hunting_grounds' || realmId === 'winter_dark') {
    buf.drawGlowDisc(CX, 32, 38, 38, '#E11D48', 0.44);
    buf.fillEllipse(CX, 32, 15, 15, (_x, _y, _nx, _ny, d) =>
      parseHex(d < 0.65 ? '#FB7185' : '#BE123C')
    );
  } else if (realmId === 'eye_of_the_tempest') {
    // Churning hurricane eye rings & forked violet-gold storm lightning
    buf.drawGlowDisc(CX, 44, 62, 34, '#7C3AED', 0.36);
    buf.fillEllipse(CX, 44, 54, 24, (_x, _y, _nx, _ny, d) =>
      d > 0.88 && d < 0.96 ? parseHex('#C084FC', 180) : null
    );
    buf.drawLine(88, 6, 114, 34, '#E879F9', 220, 1);
    buf.drawLine(114, 34, 104, 58, '#FEF08A', 235, 1);
    buf.drawLine(296, 6, 270, 34, '#E879F9', 220, 1);
    buf.drawLine(270, 34, 280, 58, '#FEF08A', 235, 1);
  } else if (realmId === 'solar_observatory') {
    // Blazing Inca armillary sun-halo + converging reflecting mirror beams
    buf.drawGlowDisc(CX, 40, 52, 52, '#FACC15', 0.42);
    buf.fillEllipse(CX, 40, 20, 20, (_x, _y, _nx, _ny, d) =>
      d > 0.85 ? parseHex('#F97316') : parseHex(d < 0.5 ? '#FEFCE8' : '#FDE047')
    );
    buf.drawLine(46, 36, CX, 78, '#FEF08A', 95, 2);
    buf.drawLine(338, 36, CX, 78, '#FEF08A', 95, 2);
  } else {
    buf.drawGlowDisc(CX, 60, 66, 52, theme.palette.primaryHex, 0.34);
    buf.fillEllipse(CX, 62, 52, 52, (_x, _y, _nx, _ny, d) =>
      d > 0.94 && d < 0.99 ? parseHex(theme.palette.secondaryHex, 195) : null
    );
  }
}

// ============================================================================
// FOUR HIGH-DETAIL MIDGROUND ARCHITECTURAL PILLARS + HANGING REALM BANNERS
// ============================================================================
function paintThronePillars(buf: PixelBuffer, realmId: ThroneRealmId, spec: RealmThronePaletteSpec) {
  const theme = getRealmTheme(realmId);
  const positions: ReadonlyArray<{ x: number; w: number; topY: number; botY: number; isLeft: boolean; far: boolean }> = [
    { x: 10, w: 32, topY: 4, botY: 158, isLeft: true, far: false },
    { x: 76, w: 24, topY: 20, botY: 138, isLeft: true, far: true },
    { x: 284, w: 24, topY: 20, botY: 138, isLeft: false, far: true },
    { x: 342, w: 32, topY: 4, botY: 158, isLeft: false, far: false },
  ];

  positions.forEach((p, idx) => {
    const cx = p.x + Math.floor(p.w / 2);

    if (realmId === 'stonehenge') {
      buf.drawMaterialPoly(
        [[p.x, p.botY], [p.x + 1, p.topY + 10], [p.x + p.w - 1, p.topY + 8], [p.x + p.w, p.botY]],
        spec.stoneRamp,
        {
          seed: 100 + idx,
          cracks: true,
          mossHex: spec.mossHex,
          mossDarkHex: spec.mossDarkHex,
          mossAmount: 0.38,
          rimHex: theme.palette.primaryHex,
          rimSide: p.isLeft ? 'right' : 'left',
        }
      );
      buf.drawMaterialPoly(
        [[p.x - 6, p.topY + 12], [p.x - 5, p.topY], [p.x + p.w + 5, p.topY], [p.x + p.w + 6, p.topY + 12]],
        spec.stoneRamp,
        { seed: 110 + idx, bevelTop: true, cracks: true, mossHex: spec.mossHex, mossDarkHex: spec.mossDarkHex, mossAmount: 0.45 }
      );
    } else if (realmId === 'niflheim' || realmId === 'hell' || realmId === 'caverns' || realmId === 'iceland') {
      // Multi-faceted crystalline glacier / obsidian / cavern / basalt spire with fine 1px facet bevels
      buf.drawMaterialPoly(
        [[p.x - 3, p.botY], [p.x + 2, p.topY + 20], [cx, p.topY], [p.x + p.w - 2, p.topY + 20], [p.x + p.w + 3, p.botY]],
        spec.stoneRamp,
        { seed: 120 + idx, cracks: true, rimHex: theme.palette.primaryHex, rimSide: p.isLeft ? 'right' : 'left' }
      );
      // 1px carved crystal center ridge + specular edge bevel
      buf.drawLine(cx, p.topY + 2, cx, p.botY - 6, spec.stoneRamp.highlight, 190, 1);
      buf.drawLine(cx + 1, p.topY + 4, cx + 1, p.botY - 6, spec.stoneRamp.deep, 210, 1);
      // Carved stone/ice plinth collar
      buf.drawMaterialPoly(
        [[p.x - 5, p.botY], [p.x - 3, p.botY - 10], [p.x + p.w + 3, p.botY - 10], [p.x + p.w + 5, p.botY]],
        spec.accentRamp,
        { seed: 126 + idx, bevelTop: true }
      );
      if (realmId === 'niflheim') {
        // Fine 1px icicle clusters hanging from frost spire shoulders
        paintIcicleFringe(buf, p.x + 1, p.x + p.w - 2, p.topY + 24, 510 + idx);
        // Subtle glowing frost-rune collar band
        buf.fillRect(p.x + 3, p.topY + 21, p.w - 6, 2, '#BAE6FD');
        strokeRect1px(buf, p.x + 2, p.topY + 20, p.w - 4, 4, INK_HEX);
      }
      if (realmId === 'iceland') {
        buf.drawLine(cx - 2, p.botY - 12, cx + 2, p.botY - 42, '#F97316', 235, 1);
        buf.fillRect(p.x + 3, p.topY + 26, p.w - 6, 3, '#FACC15');
      }
    } else {
      // Classical fluted / masonry / jade pagoda / Gothic pillar with ornate capital & plinth
      buf.drawMaterialPoly(
        [[p.x, p.botY], [p.x + 1, p.topY + 10], [p.x + p.w - 1, p.topY + 10], [p.x + p.w, p.botY]],
        spec.stoneRamp,
        {
          seed: 130 + idx,
          cracks: true,
          fluteCols: spec.flutedPillars ? 4 : 0,
          brickRows: spec.brickPillars ? 9 : 0,
          mossHex: spec.hasMoss ? spec.mossHex : undefined,
          mossDarkHex: spec.hasMoss ? spec.mossDarkHex : undefined,
          mossAmount: spec.hasMoss ? 0.25 : 0,
          rimHex: theme.palette.primaryHex,
          rimSide: p.isLeft ? 'right' : 'left',
        }
      );
      buf.drawMaterialPoly(
        [[p.x - 5, p.topY + 11], [p.x - 4, p.topY + 2], [p.x + p.w + 4, p.topY + 2], [p.x + p.w + 5, p.topY + 11]],
        spec.accentRamp,
        { seed: 140 + idx, bevelTop: true }
      );
      buf.drawMaterialPoly(
        [[p.x - 4, p.botY], [p.x - 3, p.botY - 9], [p.x + p.w + 3, p.botY - 9], [p.x + p.w + 4, p.botY]],
        spec.accentRamp,
        { seed: 150 + idx, bevelTop: true }
      );
    }

    // Carved glowing runes on inner pillars + embroidered royal hanging banner on outer pillars
    if (p.far) {
      buf.drawPixelRune(cx, p.topY + 40, spec.runeKind, theme.palette.primaryHex, theme.palette.accentHex);
      buf.drawPixelRune(cx, p.topY + 72, spec.runeKind, theme.palette.primaryHex, '#FEF9C3');
    } else {
      const bx0 = cx - 8;
      const by0 = p.topY + 26;
      // Crossbar rod with 1px finial caps
      buf.fillRect(bx0 - 2, by0 - 2, 20, 2, spec.carpetTrimHex);
      strokeRect1px(buf, bx0 - 3, by0 - 3, 22, 4, INK_HEX);
      // Tapered royal tapestry banner with fine woven folds & dark outline
      buf.fillPolygon(
        [[bx0, by0], [bx0 + 16, by0], [bx0 + 16, by0 + 50], [cx, by0 + 61], [bx0, by0 + 50]],
        (x, y) => {
          const isOuterBorder = x === bx0 || x === bx0 + 16 || y === by0;
          const isGoldTrim = x === bx0 + 1 || x === bx0 + 15 || y === by0 + 1 || y === by0 + 2;
          if (isOuterBorder) return parseHex(INK_HEX);
          if (isGoldTrim) return parseHex(spec.carpetTrimHex);
          const fold = (x - bx0) % 4 === 0 ? 0.84 : (x - bx0) % 4 === 2 ? 1.1 : 0.96;
          const weave = ((x + y) & 1) === 0 ? 1.03 : 0.94;
          const base = parseHex(spec.carpetHex);
          return {
            r: Math.min(255, Math.round(base.r * fold * weave)),
            g: Math.min(255, Math.round(base.g * fold * weave)),
            b: Math.min(255, Math.round(base.b * fold * weave)),
            a: 255,
          };
        },
        INK_HEX
      );
      buf.drawPixelRune(cx, by0 + 24, spec.runeKind, theme.palette.primaryHex, '#FEF9C3');
    }
  });
}

// ============================================================================
// PERSPECTIVE CRACKED TILE FLOOR, EMBROIDERED CARPET & STEPPED DAIS
// ============================================================================
function paintFloorAndDais(buf: PixelBuffer, realmId: ThroneRealmId, spec: RealmThronePaletteSpec) {
  const theme = getRealmTheme(realmId);

  // High-detail perspective stone / frozen ice / tile floor (y = FLOOR_Y..192)
  for (let y = FLOOR_Y; y < THRONE_SCENE_H; y++) {
    const depth = (y - FLOOR_Y) / (THRONE_SCENE_H - FLOOR_Y);
    const rowStep = Math.max(4, Math.round(4 + depth * 10));
    const isRowJoint = (y - FLOOR_Y) % rowStep === 0;
    const isRowHighlight = (y - FLOOR_Y) % rowStep === 1;
    for (let x = 0; x < THRONE_SCENE_W; x++) {
      const relX = (x - CX) / (0.36 + depth * 0.94);
      const rowIdx = Math.floor((y - FLOOR_Y) / 7);
      const colMod = ((Math.round(relX + rowIdx * 13) % 28) + 28) % 28;
      const isColJoint = colMod === 0;
      const n = valueNoise2D(x, y, 4.0, 220) - 0.5;
      let tone = 0.28 + depth * 0.36 + n * 0.24;

      if (isRowJoint || isColJoint) {
        if (realmId === 'hell' || realmId === 'iceland') {
          buf.setPx(
            x,
            y,
            parseHex(
              realmId === 'iceland'
                ? depth > 0.45
                  ? '#F97316'
                  : '#38BDF8'
                : depth > 0.35
                  ? '#F97316'
                  : '#DC2626'
            )
          );
          continue;
        }
        if (realmId === 'niflheim') {
          buf.setPx(x, y, parseHex(depth > 0.32 ? '#0B233B' : '#061526'));
          continue;
        }
        tone -= 0.38;
      } else if (isRowHighlight) {
        tone += realmId === 'niflheim' ? 0.16 : 0.09;
      }

      buf.setPx(x, y, pickRampColor(spec.floorRamp, tone, x, y));
    }
  }

  // Niflheim special: crisp 1px specular glacial floor fractures & glowing frost ley-ring
  if (realmId === 'niflheim') {
    buf.drawLine(46, 152, 86, 168, '#7DD3FC', 180, 1);
    buf.drawLine(86, 168, 102, 184, '#E0F2FE', 190, 1);
    buf.drawLine(338, 152, 298, 168, '#7DD3FC', 180, 1);
    buf.drawLine(298, 168, 282, 184, '#E0F2FE', 190, 1);
  }

  // Stonehenge special: sunken bluestone ley-line ring carved into the Salisbury floor
  if (realmId === 'stonehenge') {
    buf.fillEllipse(CX, 160, 88, 17, (x, y, _nx, _ny, d) => {
      if (d > 0.89 && d < 0.96) return parseHex((x + y) % 3 === 0 ? '#FDE047' : '#34D399', 225);
      return null;
    });
  }

  // Stepped Dais Platform (2 crisp beveled tiers with dark #090d16 outline)
  buf.drawMaterialPoly([[104, 160], [114, 144], [270, 144], [280, 160]], spec.stoneRamp, {
    seed: 230,
    brickRows: 2,
    bevelTop: true,
    cracks: true,
  });
  buf.drawMaterialPoly([[124, 145], [132, 130], [252, 130], [260, 145]], spec.stoneRamp, {
    seed: 231,
    brickRows: 2,
    bevelTop: true,
    cracks: true,
    rimHex: theme.palette.primaryHex,
    rimSide: 'center',
  });
  // Crisp 1px top-step specular lip
  buf.fillRect(114, 144, 156, 1, spec.stoneRamp.light);
  buf.fillRect(132, 130, 120, 1, spec.stoneRamp.highlight);

  // Embroidered royal carpet runner descending from throne dais to bottom foreground
  buf.fillPolygon(
    [[164, 131], [220, 131], [244, 192], [140, 192]],
    (x, y, minX, _minY, maxX) => {
      const halfSpan = (maxX - minX) * 0.5;
      const normDist = Math.abs(x - CX) / Math.max(1, halfSpan * (((y - 131) / 61) * 0.45 + 0.55));
      if (normDist >= 0.95) return parseHex(INK_HEX);
      if (normDist > 0.84) return parseHex(spec.carpetTrimHex);
      if (normDist > 0.78 && normDist <= 0.81) return parseHex(INK_HEX);
      // Fine 1px woven diamond tapestry stitching
      const pat = (x + y) % 8 === 0 || (x - y + 384) % 8 === 0 ? 1.18 : (x + y) % 2 === 0 ? 0.96 : 0.88;
      const base = parseHex(spec.carpetHex);
      return {
        r: Math.min(255, Math.round(base.r * pat)),
        g: Math.min(255, Math.round(base.g * pat)),
        b: Math.min(255, Math.round(base.b * pat)),
        a: 255,
      };
    },
    INK_HEX
  );
}

// ============================================================================
// BESPOKE ORNATE THRONE (BACKREST LAYER + FOREGROUND ARMREST LAYER)
// Designed so the 96x96 dark-outlined Realm God sits with razor-sharp contrast!
// ============================================================================
function paintThroneBackrest(buf: PixelBuffer, realmId: ThroneRealmId, spec: RealmThronePaletteSpec) {
  const theme = getRealmTheme(realmId);

  // Controlled radiant crest halo behind backrest (keeps god foreground high-contrast)
  buf.drawGlowDisc(CX, 82, 52, 52, theme.palette.primaryHex, 0.3);

  // High sculpted backrest silhouette tailored to each Realm
  if (spec.throneCrownStyle === 'sarsen') {
    buf.drawMaterialPoly(
      [[148, 130], [150, 52], [160, 42], [224, 42], [234, 52], [236, 130]],
      spec.stoneRamp,
      { seed: 301, cracks: true, bevelTop: true, mossHex: '#4ADE80', mossDarkHex: '#166534', mossAmount: 0.36 }
    );
    buf.drawMaterialPoly([[142, 48], [146, 33], [238, 33], [242, 48]], spec.stoneRamp, {
      seed: 302,
      bevelTop: true,
      cracks: true,
      mossHex: '#4ADE80',
      mossDarkHex: '#166534',
      mossAmount: 0.44,
    });
    buf.drawPixelRune(CX, 40, 'triskele', '#34D399', '#FEF9C3');
  } else if (spec.throneCrownStyle === 'trident') {
    buf.drawMaterialPoly(
      [[148, 130], [144, 58], [168, 38], [CX, 28], [216, 38], [240, 58], [236, 130]],
      spec.stoneRamp,
      { seed: 303, fluteCols: 6, bevelTop: true }
    );
    buf.drawMaterialPoly([[188, 44], [188, 18], [196, 18], [196, 44]], spec.accentRamp, { seed: 304 });
    buf.drawMaterialPoly(
      [[174, 34], [174, 21], [180, 21], [180, 30], [204, 30], [204, 21], [210, 21], [210, 34]],
      spec.accentRamp,
      { seed: 305 }
    );
  } else if (spec.throneCrownStyle === 'horns') {
    buf.drawMaterialPoly(
      [[149, 130], [152, 50], [174, 36], [CX, 43], [210, 36], [232, 50], [235, 130]],
      spec.stoneRamp,
      { seed: 306, cracks: true }
    );
    buf.drawMaterialPoly([[158, 48], [136, 34], [126, 16], [140, 23], [164, 39]], spec.accentRamp, { seed: 307 });
    buf.drawMaterialPoly([[226, 48], [248, 34], [258, 16], [244, 23], [220, 39]], spec.accentRamp, { seed: 308 });
  } else if (spec.throneCrownStyle === 'pagoda') {
    buf.drawMaterialPoly([[150, 130], [152, 52], [232, 52], [234, 130]], spec.stoneRamp, { seed: 309, brickRows: 6 });
    buf.drawMaterialPoly([[134, 52], [152, 38], [232, 38], [250, 52], [236, 57], [148, 57]], spec.accentRamp, {
      seed: 310,
      bevelTop: true,
    });
    buf.drawMaterialPoly([[156, 38], [CX, 24], [228, 38]], spec.accentRamp, { seed: 311, bevelTop: true });
  } else if (spec.throneCrownStyle === 'spikes') {
    // Primordial Rime-Seat (Niflheim / Iceland / Caverns): Towering jagged crystal/basalt crown spikes
    buf.drawMaterialPoly(
      [[146, 130], [148, 48], [166, 32], [CX, 16], [218, 32], [236, 48], [238, 130]],
      spec.stoneRamp,
      { seed: 312, cracks: true, bevelTop: true }
    );
    // Flanking razor crystal spire wings on backrest shoulders
    buf.drawMaterialPoly([[150, 62], [134, 34], [146, 22], [160, 46]], spec.stoneRamp, { seed: 314, cracks: true });
    buf.drawMaterialPoly([[234, 62], [250, 34], [238, 22], [224, 46]], spec.stoneRamp, { seed: 315, cracks: true });
    // Center crown spire filigree & 1px specular ridge
    buf.drawMaterialPoly([[172, 42], [CX, 12], [212, 42], [202, 47], [CX, 26], [182, 47]], spec.accentRamp, {
      seed: 313,
      bevelTop: true,
    });
    buf.drawLine(CX, 14, CX, 40, '#EFF9FF', 220, 1);
  } else {
    buf.drawMaterialPoly(
      [[148, 130], [151, 52], [170, 36], [CX, 22], [214, 36], [233, 52], [236, 130]],
      spec.stoneRamp,
      { seed: 312, cracks: true, bevelTop: true, fluteCols: spec.flutedPillars ? 5 : 0 }
    );
    buf.drawMaterialPoly([[168, 44], [CX, 18], [216, 44], [206, 48], [CX, 32], [178, 48]], spec.accentRamp, {
      seed: 313,
      bevelTop: true,
    });
  }

  // Deep high-contrast inner throne velvet backing behind God (darkened slightly so the God pops razor-sharp!)
  buf.fillPolygon(
    [[158, 124], [160, 54], [CX, 42], [224, 54], [226, 124]],
    (x, y) => {
      const isTrim = x <= 162 || x >= 222 || y <= 55;
      if (isTrim) return parseHex(spec.carpetTrimHex);
      const base = parseHex(spec.carpetHex);
      // Deep shadowed inner recess for crisp figure-ground contrast behind enthroned God
      const recess = 0.56;
      const tuft = (x + y) % 7 === 0 ? 0.82 : 1.0;
      return {
        r: Math.round(base.r * recess * tuft),
        g: Math.round(base.g * recess * tuft),
        b: Math.round(base.b * recess * tuft),
        a: 255,
      };
    },
    INK_HEX
  );

  // Throne Seat Cushion & Stone Plinth Base
  buf.drawMaterialPoly([[144, 132], [146, 112], [238, 112], [240, 132]], spec.stoneRamp, {
    seed: 318,
    bevelTop: true,
    cracks: true,
  });
  buf.fillRect(154, 111, 76, 6, spec.carpetHex);
  buf.fillRect(154, 111, 76, 1, spec.carpetTrimHex);
  strokeRect1px(buf, 153, 110, 78, 8, INK_HEX);

  // Twin Flanking Brazier / Cauldron Pedestals on the dais
  for (const bx of [116, 268]) {
    if (realmId === 'stonehenge') {
      buf.drawMaterialPoly(
        [[bx - 9, 136], [bx - 12, 124], [bx - 8, 118], [bx + 8, 118], [bx + 12, 124], [bx + 9, 136]],
        spec.accentRamp,
        { seed: 320 + bx, bevelTop: true }
      );
    } else {
      buf.drawMaterialPoly([[bx - 7, 136], [bx - 5, 113], [bx + 5, 113], [bx + 7, 136]], spec.stoneRamp, {
        seed: 325 + bx,
        cracks: true,
      });
      buf.drawMaterialPoly([[bx - 11, 114], [bx - 8, 107], [bx + 8, 107], [bx + 11, 114]], spec.accentRamp, {
        seed: 330 + bx,
        bevelTop: true,
      });
    }
  }
}

/**
 * Foreground overlay drawn AFTER the Realm God sprite so the carved throne armrests
 * cradle the God's seated silhouette while keeping the full torso, crown & weapon unobscured.
 */
function paintThroneForegroundOverlay(buf: PixelBuffer, realmId: ThroneRealmId, spec: RealmThronePaletteSpec) {
  // Left & Right carved Throne Armrests (positioned cleanly outside the seated God's core silhouette)
  buf.drawMaterialPoly([[134, 132], [134, 98], [154, 98], [155, 132]], spec.stoneRamp, {
    seed: 340,
    bevelTop: true,
    cracks: true,
    mossHex: spec.hasMoss ? spec.mossHex : undefined,
    mossDarkHex: spec.hasMoss ? spec.mossDarkHex : undefined,
    mossAmount: spec.hasMoss ? 0.3 : 0,
  });
  buf.drawMaterialPoly([[229, 132], [230, 98], [250, 98], [250, 132]], spec.stoneRamp, {
    seed: 341,
    bevelTop: true,
    cracks: true,
    mossHex: spec.hasMoss ? spec.mossHex : undefined,
    mossDarkHex: spec.hasMoss ? spec.mossDarkHex : undefined,
    mossAmount: spec.hasMoss ? 0.3 : 0,
  });
  // Gilded armrest pommels
  buf.drawMaterialPoly([[132, 100], [134, 93], [155, 93], [156, 100]], spec.accentRamp, { seed: 342, bevelTop: true });
  buf.drawMaterialPoly([[228, 100], [229, 93], [250, 93], [252, 100]], spec.accentRamp, { seed: 343, bevelTop: true });

  // Foreground bottom-corner framing architecture (3-plane depth)
  buf.drawMaterialPoly([[0, 192], [0, 162], [24, 168], [40, 192]], spec.stoneRamp, {
    seed: 350,
    cracks: true,
    mossHex: spec.hasMoss ? spec.mossHex : undefined,
    mossDarkHex: spec.hasMoss ? spec.mossDarkHex : undefined,
    mossAmount: spec.hasMoss ? 0.45 : 0,
  });
  buf.drawMaterialPoly([[384, 192], [344, 192], [360, 168], [384, 162]], spec.stoneRamp, {
    seed: 351,
    cracks: true,
    mossHex: spec.hasMoss ? spec.mossHex : undefined,
    mossDarkHex: spec.hasMoss ? spec.mossDarkHex : undefined,
    mossAmount: spec.hasMoss ? 0.45 : 0,
  });

  if (realmId === 'stonehenge') {
    const bluestone = makeRamp('#080C14', '#162436', '#253D57', '#3B5C7D', '#6289AD', '#9BC2E0');
    buf.drawMaterialPoly([[64, 178], [66, 156], [73, 152], [80, 156], [82, 178]], bluestone, { seed: 355, cracks: true });
    buf.drawMaterialPoly([[302, 178], [304, 156], [311, 152], [318, 156], [320, 178]], bluestone, { seed: 356, cracks: true });
    buf.setPx(73, 162, parseHex('#6EE7B7'));
    buf.setPx(311, 162, parseHex('#6EE7B7'));
  }
}

function getCachedThroneLayers(realmId: ThroneRealmId): CachedThroneLayers {
  const existing = throneLayerCache.get(realmId);
  if (existing) return existing;

  const spec = REALM_THRONE_SPECS[realmId] ?? REALM_THRONE_SPECS.stonehenge;
  const backBuf = new PixelBuffer(THRONE_SCENE_W, THRONE_SCENE_H);
  paintBackdropStory(backBuf, realmId, spec);
  paintThronePillars(backBuf, realmId, spec);
  paintFloorAndDais(backBuf, realmId, spec);
  paintThroneBackrest(backBuf, realmId, spec);

  const frontBuf = new PixelBuffer(THRONE_SCENE_W, THRONE_SCENE_H);
  paintThroneForegroundOverlay(frontBuf, realmId, spec);

  const layers: CachedThroneLayers = {
    backCanvas: backBuf.toCanvas(),
    frontCanvas: frontBuf.toCanvas(),
  };
  throneLayerCache.set(realmId, layers);
  return layers;
}

/**
 * Renders a complete live frame of any of the 18 64-bit Pixel-Art Realm Throne Rooms
 * onto a crisp 384x192 target canvas context:
 *   Back Architecture & Throne Backrest -> Runic Halo -> Dark-Outlined 96x96 Enthroned Realm God ->
 *   Foreground Throne Armrests (when seated) -> Live Flickering Brazier Flames -> Crisp 1px/2px Particles
 */
export function renderRealmThroneRoomFrame(
  ctx: CanvasRenderingContext2D,
  realmId: ThroneRealmId,
  immortalId: ImmortalId,
  frameTick: number,
  isRising: boolean,
  reduceMotion = false
): void {
  const layers = getCachedThroneLayers(realmId);
  const spec = REALM_THRONE_SPECS[realmId] ?? REALM_THRONE_SPECS.stonehenge;
  const theme = getRealmTheme(realmId);
  const animStep = reduceMotion ? 0 : Math.floor(frameTick / 7) % 4;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, THRONE_SCENE_W, THRONE_SCENE_H);

  // 1. Blit pre-baked 384x192 64-bit pixel-art Sky, Pillars, Floor, Dais, and Throne Backrest
  ctx.drawImage(layers.backCanvas, 0, 0);

  // 2. Crisp stepped 1px/2px pixel runic halo orbiting behind the enthroned Realm God
  const haloR = isRising ? 42 : 34;
  const haloCy = 78;
  const rotStep = reduceMotion ? 0 : frameTick * 0.04;
  ctx.save();
  const ringDots = 28;
  for (let i = 0; i < ringDots; i++) {
    const ang = (i / ringDots) * Math.PI * 2 + rotStep;
    const rx = Math.round(CX + Math.cos(ang) * haloR);
    const ry = Math.round(haloCy + Math.sin(ang) * haloR);
    ctx.fillStyle = i % 3 === 0 ? theme.palette.accentHex : theme.palette.primaryHex;
    ctx.globalAlpha = i % 2 === 0 ? (isRising ? 0.88 : 0.68) : 0.42;
    ctx.fillRect(rx, ry, 2, 2);
  }
  const innerDots = 14;
  const innerR = Math.round(haloR * 0.68);
  for (let i = 0; i < innerDots; i++) {
    const ang = (i / innerDots) * Math.PI * 2 - rotStep * 1.4;
    const rx = Math.round(CX + Math.cos(ang) * innerR);
    const ry = Math.round(haloCy + Math.sin(ang) * innerR);
    ctx.fillStyle = i % 2 === 0 ? '#FEF9C3' : theme.palette.secondaryHex;
    ctx.globalAlpha = isRising ? 0.92 : 0.58;
    ctx.fillRect(rx, ry, 1, 1);
  }
  ctx.restore();

  // 3. Dedicated High-Contrast 96x96 (112x112 Rising) Enthroned Realm God Sprite
  //    with 1px #090d16 dark silhouette outline + subtle rim-lighting separation
  const rawGodSprite = getHdHeroSpriteCanvas(immortalId) ?? getHdMobOrBossCanvas(immortalId);
  const breathY = reduceMotion ? 0 : Math.round(Math.sin(frameTick * 0.12));
  const riseOffsetY = isRising ? -16 : 0;
  const spriteSize = isRising ? 112 : 96;
  const outlinedGod = rawGodSprite
    ? getOutlinedEnthronedGodCanvas(immortalId, rawGodSprite, spriteSize, theme.palette.primaryHex)
    : null;
  const drawW = outlinedGod ? outlinedGod.width : spriteSize;
  const drawH = outlinedGod ? outlinedGod.height : spriteSize;
  const godX = Math.round(CX - drawW / 2);
  const godY = Math.round((isRising ? 28 : 34) + breathY + riseOffsetY);

  // Crisp stepped contact shadow anchoring God onto the throne cushion
  if (!isRising) {
    ctx.fillStyle = '#070A12';
    ctx.fillRect(164, 113, 56, 5);
    ctx.fillRect(170, 112, 44, 1);
    ctx.fillRect(170, 118, 44, 1);
  }

  ctx.imageSmoothingEnabled = false;
  if (outlinedGod) {
    ctx.drawImage(outlinedGod, godX, godY);
  } else {
    // Crisp dark-outlined sovereign pixel silhouette while sprite loads
    const sy = 56 + breathY + riseOffsetY;
    ctx.fillStyle = INK_HEX;
    ctx.fillRect(170, sy + 12, 44, 48);
    ctx.fillRect(179, sy, 26, 14);
    ctx.fillStyle = theme.palette.accentHex;
    ctx.fillRect(181, sy - 5, 4, 6);
    ctx.fillRect(190, sy - 7, 4, 8);
    ctx.fillRect(199, sy - 5, 4, 6);
    ctx.fillStyle = theme.palette.primaryHex;
    ctx.fillRect(173, sy + 15, 38, 42);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(185, sy + 6, 4, 2);
    ctx.fillRect(195, sy + 6, 4, 2);
  }

  // 4. Foreground Throne Armrests & Corner Props
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layers.frontCanvas, 0, 0);
  if (isRising && outlinedGod) {
    // Rising God steps boldly in front of the armrests!
    ctx.drawImage(outlinedGod, godX, godY);
  }

  // 5. Live Flickering Pixel Brazier / Cauldron Flames (fine 1px/2px integer flame tongues)
  const flameY = realmId === 'stonehenge' ? 117 : 106;
  for (const [bx, seed] of [[116, 1], [268, 2]] as const) {
    const sway = reduceMotion ? 0 : Math.round(Math.sin(frameTick * 0.25 + seed * 2) * 1.5);
    const h = 12 + ((animStep + seed) % 3) * 2;
    ctx.fillStyle = spec.flameColors.outer;
    ctx.globalAlpha = 0.62;
    ctx.fillRect(bx - 10, flameY - 9 + (animStep % 2), 2, 2);
    ctx.fillRect(bx + 8, flameY - 10 - (animStep % 2), 2, 2);
    ctx.fillRect(bx - 8, flameY - 16, 1, 1);
    ctx.fillRect(bx + 7, flameY - 15, 1, 1);
    ctx.globalAlpha = 1;
    // Crisp dark ink base silhouette
    ctx.fillStyle = INK_HEX;
    ctx.fillRect(bx - 7, flameY - 4, 14, 5);
    // Outer flame body
    ctx.fillStyle = spec.flameColors.outer;
    ctx.fillRect(bx - 6, flameY - 3, 12, 4);
    ctx.fillRect(bx - 5 + Math.round(sway * 0.4), flameY - 8, 10, 6);
    ctx.fillRect(bx - 2 + sway, flameY - h, 4, h - 6);
    // Mid flame
    ctx.fillStyle = spec.flameColors.mid;
    ctx.fillRect(bx - 4, flameY - 4, 8, 4);
    ctx.fillRect(bx - 2 + Math.round(sway * 0.6), flameY - h + 3, 4, Math.max(2, h - 6));
    // Hot core & floating ember pixel
    ctx.fillStyle = spec.flameColors.core;
    ctx.fillRect(bx - 1, flameY - 3, 2, 3);
    ctx.fillRect(bx + sway, flameY - h - 4 - ((animStep + seed) % 3), 2, 2);
  }

  // 6. Animated Crisp 1px/2px Pixel Particles tailored to the Realm's element
  const particleCount = 26;
  const preset = theme.particlePreset;
  for (let i = 0; i < particleCount; i++) {
    const baseX = Math.floor(hash2D(i, 1, realmId.length * 19) * THRONE_SCENE_W);
    const baseY = Math.floor(hash2D(i, 2, realmId.length * 23) * THRONE_SCENE_H);
    const speed = 0.45 + (i % 4) * 0.25;
    const t = reduceMotion ? 0 : frameTick * speed;

    let px = baseX;
    let py = baseY;
    if (preset === 'frost' || preset === 'jade_petals') {
      py = Math.floor((baseY + t * 1.4) % THRONE_SCENE_H);
      px = Math.floor((baseX + Math.sin(t * 0.08 + i) * 8 + THRONE_SCENE_W) % THRONE_SCENE_W);
    } else if (
      preset === 'embers' ||
      preset === 'blood_embers' ||
      preset === 'ash_sparks' ||
      preset === 'deep_sea' ||
      preset === 'gold_dust'
    ) {
      py = Math.floor((((baseY - t * 1.5) % THRONE_SCENE_H) + THRONE_SCENE_H) % THRONE_SCENE_H);
      px = Math.floor((baseX + Math.sin(t * 0.1 + i) * 6 + THRONE_SCENE_W) % THRONE_SCENE_W);
    } else {
      px = Math.floor((baseX + Math.cos(t * 0.06 + i) * 5 + THRONE_SCENE_W) % THRONE_SCENE_W);
      py = Math.floor((baseY + Math.sin(t * 0.06 + i) * 5 + THRONE_SCENE_H) % THRONE_SCENE_H);
    }

    const sz = i % 5 === 0 ? 2 : 1;
    ctx.fillStyle = i % 2 === 0 ? theme.particleColorA : theme.particleColorB;
    ctx.globalAlpha = i % 3 === 0 ? 0.92 : 0.65;
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.globalAlpha = 1;
}
