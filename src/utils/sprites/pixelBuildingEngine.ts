import type { BiomeId } from '../../data/worldData';

/**
 * 128-Bit Integer-Pixel Architectural Sprite & Badge Engine
 * ---------------------------------------------------------------------------
 * Bakes crisp 128x128 offscreen pixel-art architectural sprites with #0B0E14
 * ink silhouettes, multi-tone mortared ashlar stonework, X-braced timber
 * framing, cast eaves shadows, scalloped shingle/slate/terracotta roofs,
 * cobblestone entrance aprons, directional connecting fortress walls, and
 * authentic biome variations across all 14 worlds/biomes.
 */

export type PixelArchStyle =
  | 'timber_gable'
  | 'nordic_stave'
  | 'turf_longhouse'
  | 'travertine_terracotta'
  | 'turret_gothic'
  | 'adobe_courtyard'
  | 'pagoda_eaves'
  | 'stepped_stone'
  | 'ironstone_outback';

export type WallOrientation = 'h' | 'v';

export interface BiomeArchPalette {
  style: PixelArchStyle;
  wallDark: string;
  wallMain: string;
  wallLight: string;
  mortar: string;
  plinth: string;
  roofDark: string;
  roofMain: string;
  roofLight: string;
  roofAccent: string;
  trim: string;
  timber: string;
  timberLight: string;
  banner: string;
  foliage: string;
}

export function getBiomeArchPalette64(biome: BiomeId): BiomeArchPalette {
  switch (biome) {
    case 'scandinavia':
      return {
        style: 'nordic_stave',
        wallDark: '#362011',
        wallMain: '#5C381E',
        wallLight: '#855532',
        mortar: '#1F120A',
        plinth: '#475569',
        roofDark: '#161F2D',
        roofMain: '#28374D',
        roofLight: '#495D78',
        roofAccent: '#38BDF8',
        trim: '#D4A24C',
        timber: '#231308',
        timberLight: '#6B4223',
        banner: '#0284C7',
        foliage: '#2D6A4F',
      };
    case 'greenland':
      return {
        style: 'turf_longhouse',
        wallDark: '#35414E',
        wallMain: '#546474',
        wallLight: '#8295A8',
        mortar: '#1D252E',
        plinth: '#3B4754',
        roofDark: '#193127',
        roofMain: '#2D5242',
        roofLight: '#E2E8F0',
        roofAccent: '#7DD3FC',
        trim: '#CBD5E1',
        timber: '#3A2313',
        timberLight: '#694328',
        banner: '#38BDF8',
        foliage: '#7DD3FC',
      };
    case 'iceland':
      return {
        style: 'turret_gothic',
        wallDark: '#5A583B',
        wallMain: '#B9B176',
        wallLight: '#E5DDA2',
        mortar: '#262B34',
        plinth: '#1E242E',
        roofDark: '#12161F',
        roofMain: '#242D3B',
        roofLight: '#425066',
        roofAccent: '#34D399',
        trim: '#D4A24C',
        timber: '#2A2518',
        timberLight: '#5E5338',
        banner: '#0D9488',
        foliage: '#2DD4BF',
      };
    case 'southern_europe':
    case 'ancient_greece':
      return {
        style: 'travertine_terracotta',
        wallDark: '#A89675',
        wallMain: '#E3D3AC',
        wallLight: '#FAF4E4',
        mortar: '#78684D',
        plinth: '#94866E',
        roofDark: '#7C2D12',
        roofMain: '#B85118',
        roofLight: '#EA6B27',
        roofAccent: '#F59E0B',
        trim: '#D4A24C',
        timber: '#5A3217',
        timberLight: '#8B542E',
        banner: biome === 'ancient_greece' ? '#0D9488' : '#DC2626',
        foliage: '#4D7C0F',
      };
    case 'mediterranean':
      return {
        style: 'adobe_courtyard',
        wallDark: '#AC8B5C',
        wallMain: '#E2C99A',
        wallLight: '#FAEBCA',
        mortar: '#7D603B',
        plinth: '#8A6C44',
        roofDark: '#7C3210',
        roofMain: '#BA5E22',
        roofLight: '#E59442',
        roofAccent: '#FBBF24',
        trim: '#FBBF24',
        timber: '#5E3618',
        timberLight: '#8C5830',
        banner: '#0EA5E9',
        foliage: '#3F7D46',
      };
    case 'africa':
      return {
        style: 'adobe_courtyard',
        wallDark: '#824E2A',
        wallMain: '#B97844',
        wallLight: '#DFAA76',
        mortar: '#593319',
        plinth: '#694022',
        roofDark: '#593014',
        roofMain: '#915426',
        roofLight: '#CC864B',
        roofAccent: '#FBBF24',
        trim: '#FBBF24',
        timber: '#45220B',
        timberLight: '#73421E',
        banner: '#D97706',
        foliage: '#65A30D',
      };
    case 'eastern_europe':
      return {
        style: 'turret_gothic',
        wallDark: '#202837',
        wallMain: '#3D485E',
        wallLight: '#687991',
        mortar: '#131822',
        plinth: '#2A3342',
        roofDark: '#2C0F40',
        roofMain: '#4E1F96',
        roofLight: '#7E3FF2',
        roofAccent: '#C084FC',
        trim: '#D4A24C',
        timber: '#1B1842',
        timberLight: '#3B3675',
        banner: '#991B1B',
        foliage: '#166534',
      };
    case 'japan':
      return {
        style: 'pagoda_eaves',
        wallDark: '#A89D8A',
        wallMain: '#EFE7D6',
        wallLight: '#FFFDF7',
        mortar: '#6E6557',
        plinth: '#4B5563',
        roofDark: '#1A2331',
        roofMain: '#2F3F54',
        roofLight: '#566A84',
        roofAccent: '#DC2626',
        trim: '#D4A24C',
        timber: '#3D1B0A',
        timberLight: '#783B1D',
        banner: '#E11D48',
        foliage: '#F472B6',
      };
    case 'asia':
      return {
        style: 'pagoda_eaves',
        wallDark: '#8F806B',
        wallMain: '#DACDB6',
        wallLight: '#F6EFE3',
        mortar: '#605445',
        plinth: '#57534E',
        roofDark: '#691313',
        roofMain: '#A61C1C',
        roofLight: '#DF2B2B',
        roofAccent: '#10B981',
        trim: '#FACC15',
        timber: '#421904',
        timberLight: '#7C3510',
        banner: '#F59E0B',
        foliage: '#10B981',
      };
    case 'south_america':
      return {
        style: 'stepped_stone',
        wallDark: '#434C41',
        wallMain: '#6A7767',
        wallLight: '#96A591',
        mortar: '#262C25',
        plinth: '#4A5448',
        roofDark: '#6B2D0B',
        roofMain: '#A64C10',
        roofLight: '#DE7B12',
        roofAccent: '#10B981',
        trim: '#FACC15',
        timber: '#382010',
        timberLight: '#694024',
        banner: '#10B981',
        foliage: '#22C55E',
      };
    case 'north_america':
      return {
        style: 'timber_gable',
        wallDark: '#4F2F19',
        wallMain: '#794A27',
        wallLight: '#AA7044',
        mortar: '#2D1A0C',
        plinth: '#57534E',
        roofDark: '#331E10',
        roofMain: '#54341C',
        roofLight: '#7C5231',
        roofAccent: '#14B8A6',
        trim: '#D97706',
        timber: '#261307',
        timberLight: '#613A1F',
        banner: '#0D9488',
        foliage: '#16A34A',
      };
    case 'australia':
      return {
        style: 'ironstone_outback',
        wallDark: '#702E1C',
        wallMain: '#A14E34',
        wallLight: '#CF7B5E',
        mortar: '#471B0F',
        plinth: '#63291A',
        roofDark: '#2B3748',
        roofMain: '#516278',
        roofLight: '#8798AE',
        roofAccent: '#F59E0B',
        trim: '#F59E0B',
        timber: '#47200C',
        timberLight: '#7C3E1D',
        banner: '#EA580C',
        foliage: '#84CC16',
      };
    case 'europe':
      return {
        style: 'timber_gable',
        wallDark: '#82745F',
        wallMain: '#DACDB5',
        wallLight: '#F5EEE0',
        mortar: '#574D3E',
        plinth: '#525D6B',
        roofDark: '#193254',
        roofMain: '#284F82',
        roofLight: '#4573AE',
        roofAccent: '#B91C1C',
        trim: '#D4A24C',
        timber: '#382010',
        timberLight: '#693E22',
        banner: '#2563EB',
        foliage: '#22C55E',
      };
    case 'uk':
    default:
      return {
        style: 'timber_gable',
        wallDark: '#4A5766',
        wallMain: '#E4D5B5',
        wallLight: '#F7EFE0',
        mortar: '#2B333E',
        plinth: '#525E6C',
        roofDark: '#172332',
        roofMain: '#2B3D52',
        roofLight: '#4D6580',
        roofAccent: '#059669',
        trim: '#D4A24C',
        timber: '#421A05',
        timberLight: '#753915',
        banner: '#10B981',
        foliage: '#16A34A',
      };
  }
}

const INK = '#0B0E14';
const SPRITE_GRID = 256;
const bakedBuildingCache = new Map<string, HTMLCanvasElement>();

function makePixelBuffer(): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = SPRITE_GRID;
  c.height = SPRITE_GRID;
  const g = c.getContext('2d');
  if (!g) return null;
  g.scale(2, 2);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}

/** Auto-applies a crisp 1px dark ink outline around every opaque pixel. */
function applyPixelInkOutline(c: HTMLCanvasElement, outlineHex = INK): HTMLCanvasElement {
  const g = c.getContext('2d');
  if (!g) return c;
  const w = c.width;
  const h = c.height;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const rOut = parseInt(outlineHex.slice(1, 3), 16);
  const gOut = parseInt(outlineHex.slice(3, 5), 16);
  const bOut = parseInt(outlineHex.slice(5, 7), 16);
  const out = new Uint8ClampedArray(d);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 20) continue;
      let touchesOpaque = false;
      if (x > 0 && d[i - 4 + 3] > 128) touchesOpaque = true;
      else if (x < w - 1 && d[i + 4 + 3] > 128) touchesOpaque = true;
      else if (y > 0 && d[i - w * 4 + 3] > 128) touchesOpaque = true;
      else if (y < h - 1 && d[i + w * 4 + 3] > 128) touchesOpaque = true;
      if (touchesOpaque) {
        out[i] = rOut;
        out[i + 1] = gOut;
        out[i + 2] = bOut;
        out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  g.putImageData(img, 0, 0);
  return c;
}

function px(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), rw, rh);
}

/** Grounded cobblestone foundation apron & stoop step under buildings */
function drawCobbleApron(g: CanvasRenderingContext2D, x: number, y: number, w: number, h = 9) {
  px(g, x, y, w, h, '#262F3B');
  px(g, x + 2, y, w - 4, 2, '#64748B');
  px(g, x + 1, y + 2, w - 2, h - 3, '#3B4758');
  for (let sx = x + 3; sx < x + w - 5; sx += 7) {
    px(g, sx, y + 3, 5, 2, '#6E7F94');
    px(g, sx + 2, y + 6, 4, 2, '#526175');
  }
  px(g, x + 2, y + h - 1, w - 4, 1, '#181E27');
}

/** 4-tone detailed ashlar masonry wall with corner quoins, mortar & subtle weathering */
function drawAshlarWall(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: BiomeArchPalette,
  mortarColor = pal.mortar
) {
  px(g, x, y, w, h, pal.wallMain);
  // Top shadow from roof overhang & sunlit left rim
  px(g, x, y, w, 3, 'rgba(11, 14, 20, 0.34)');
  px(g, x, y, 3, h, pal.wallLight);
  px(g, x + w - 3, y, 3, h, pal.wallDark);
  px(g, x, y + h - 3, w, 3, pal.wallDark);

  // Horizontal mortar courses & staggered vertical seams + subtle highlight bevels
  const courseH = 6;
  for (let row = 0; row * courseH < h - 3; row++) {
    const ry = y + 5 + row * courseH;
    px(g, x + 2, ry, w - 4, 1, mortarColor);
    if (ry + 1 < y + h - 2) {
      px(g, x + 2, ry + 1, w - 4, 1, pal.wallLight);
    }
    const step = row % 2 === 0 ? 7 : 3;
    for (let cx = x + step; cx < x + w - 4; cx += 9) {
      const segTop = Math.max(y + 1, ry - courseH + 1);
      const segH = Math.max(1, ry - segTop);
      px(g, cx, segTop, 1, segH, mortarColor);
      if ((row + cx) % 5 === 0 && cx + 3 < x + w - 3) {
        px(g, cx + 2, segTop + 1, 4, Math.max(1, segH - 2), pal.wallDark);
      }
    }
  }

  // Alternating heavy stone corner quoins
  for (let qy = y + 2; qy < y + h - 6; qy += 8) {
    const qw = ((qy / 8) | 0) % 2 === 0 ? 5 : 3;
    px(g, x, qy, qw, 5, pal.wallLight);
    px(g, x + w - qw, qy, qw, 5, pal.wallDark);
  }
}

/** 2-story half-timber wall with stone plinth, X-braced beams & overhanging jetty shadow */
function drawHalfTimberWall(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: BiomeArchPalette
) {
  const plinthH = Math.max(10, Math.floor(h * 0.32));
  drawAshlarWall(g, x + 1, y + h - plinthH, w - 2, plinthH, {
    ...pal,
    wallMain: pal.plinth,
    wallLight: '#7D8B9B',
    wallDark: '#333C48',
    mortar: '#1B222B',
  });

  const upH = h - plinthH;
  // Upper story slight jetty overhang (1px wider on each side)
  px(g, x, y, w, upH, pal.wallMain);
  px(g, x, y, 3, upH, pal.wallLight);
  px(g, x + w - 3, y, 3, upH, pal.wallDark);
  px(g, x, y, w, 3, 'rgba(11, 14, 20, 0.36)');
  // Jetty shadow cast onto plinth below
  px(g, x + 1, y + upH, w - 2, 2, '#0B0E14');

  // Heavy outer timber posts & horizontal beams
  px(g, x, y, 3, upH, pal.timber);
  px(g, x + 1, y + 1, 1, upH - 2, pal.timberLight);
  px(g, x + w - 3, y, 3, upH, pal.timber);
  px(g, x, y, w, 3, pal.timber);
  px(g, x, y + upH - 3, w, 3, pal.timber);
  px(g, x, y + upH - 3, w, 1, pal.timberLight);

  if (w >= 34) {
    const midX = x + Math.floor(w / 2) - 1;
    px(g, midX, y, 3, upH, pal.timber);
    // Crisp stepped diagonal timber braces on left and right bays
    const braceSpan = Math.min(9, Math.floor(upH * 0.36));
    for (let i = 0; i < braceSpan; i++) {
      px(g, x + 3 + i, y + 3 + i, 2, 2, pal.timber);
      px(g, x + w - 5 - i, y + 3 + i, 2, 2, pal.timber);
    }
  }
}

/** High-detail 128x128 Roof with shingle courses, gable fascia, shadow eave & crest */
function drawPixelSteppedRoof(
  g: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  pal: BiomeArchPalette,
  overrideMain?: string,
  overrideLight?: string,
  overrideDark?: string
) {
  const rMain = overrideMain ?? pal.roofMain;
  const rLight = overrideLight ?? pal.roofLight;
  const rDark = overrideDark ?? pal.roofDark;

  if (pal.style === 'pagoda_eaves') {
    for (let tier = 0; tier < 2; tier++) {
      const tHalf = tier === 0 ? halfW : Math.max(10, Math.round(halfW * 0.72));
      const tBaseY = tier === 0 ? baseY : baseY - Math.floor(height * 0.46);
      const tHeight = tier === 0 ? Math.ceil(height * 0.56) : Math.ceil(height * 0.58);
      for (let row = 0; row < tHeight; row++) {
        const y = tBaseY - row;
        const frac = row / Math.max(1, tHeight - 1);
        const curve = Math.pow(frac, 0.84);
        const rowHalf = Math.max(3, Math.round(tHalf * (1 - curve * 0.76)));
        px(g, cx - rowHalf, y, rowHalf * 2, 1, rMain);
        px(g, cx - rowHalf, y, Math.max(3, Math.floor(rowHalf * 0.58)), 1, rLight);
        px(g, cx + Math.floor(rowHalf * 0.35), y, Math.ceil(rowHalf * 0.65), 1, rDark);
        // Vertical ceramic tile ribs
        if (row % 3 === 0) {
          for (let rx = -rowHalf + 3; rx < rowHalf - 2; rx += 5) {
            px(g, cx + rx, y, 1, 2, rDark);
          }
        }
      }
      // Curved upturned dragon-tail eaves & gold fascia
      px(g, cx - tHalf - 4, tBaseY - 3, 5, 3, pal.trim);
      px(g, cx + tHalf - 1, tBaseY - 3, 5, 3, pal.trim);
      px(g, cx - tHalf, tBaseY, tHalf * 2, 2, rDark);
      px(g, cx - tHalf + 2, tBaseY - 1, tHalf * 2 - 4, 1, pal.trim);
    }
    // Ornamental golden finial spire
    px(g, cx - 2, baseY - height - 5, 4, 6, pal.trim);
    px(g, cx - 1, baseY - height - 7, 2, 3, '#FEF08A');
    return;
  }

  if (pal.style === 'adobe_courtyard' || pal.style === 'stepped_stone') {
    const paraH = Math.max(9, Math.floor(height * 0.56));
    px(g, cx - halfW + 2, baseY - paraH, (halfW - 2) * 2, paraH, pal.wallDark);
    px(g, cx - halfW + 4, baseY - paraH + 2, (halfW - 4) * 2, paraH - 4, rMain);
    px(g, cx - halfW, baseY - 3, halfW * 2, 3, pal.trim);
    // Projecting wooden viga roof beams
    for (let vx = -halfW + 6; vx <= halfW - 8; vx += 8) {
      px(g, cx + vx, baseY - 2, 3, 4, pal.timber);
    }
    // Stepped battlements
    for (let dx = -halfW + 2; dx <= halfW - 6; dx += 8) {
      px(g, cx + dx, baseY - paraH - 4, 5, 4, pal.wallLight);
      px(g, cx + dx + 1, baseY - paraH - 4, 2, 2, pal.trim);
    }
    // Ribbed dome cupola
    const domeR = Math.max(8, Math.floor(halfW * 0.42));
    for (let dy = 0; dy < domeR; dy++) {
      const wRow = Math.round(Math.sqrt(domeR * domeR - dy * dy));
      const y = baseY - paraH - dy;
      px(g, cx - wRow, y, wRow * 2, 1, rLight);
      px(g, cx, y, wRow, 1, rMain);
      px(g, cx + Math.floor(wRow * 0.5), y, Math.ceil(wRow * 0.5), 1, rDark);
    }
    px(g, cx - 2, baseY - paraH - domeR - 5, 4, 6, pal.trim);
    return;
  }

  // Pitched / Conical Slate-Shingle Roof with individual scalloped tile rows
  for (let row = 0; row < height; row++) {
    const y = baseY - row;
    const frac = row / Math.max(1, height - 1);
    const rowHalf = Math.max(2, Math.round(halfW * (1 - frac * 0.94)));
    px(g, cx - rowHalf, y, rowHalf * 2, 1, rMain);
    // Sunlit NW slope & shaded SE slope
    px(g, cx - rowHalf, y, Math.max(2, Math.floor(rowHalf * 0.82)), 1, rLight);
    if (rowHalf > 4) {
      px(g, cx + Math.floor(rowHalf * 0.25), y, Math.ceil(rowHalf * 0.75), 1, rDark);
    }
    // Staggered shingle course shadows every 4px
    if (row % 4 === 1 && rowHalf > 4) {
      px(g, cx - rowHalf + 1, y, rowHalf * 2 - 2, 1, rDark);
      const offset = (Math.floor(row / 4) % 2) * 3;
      for (let sx = -rowHalf + 2 + offset; sx < rowHalf - 2; sx += 6) {
        px(g, cx + sx, y - 1, 1, 2, rDark);
      }
    }
  }
  // Eave fascia trim + cast shadow + ridge cap finial
  px(g, cx - halfW - 1, baseY - 2, halfW * 2 + 2, 3, pal.trim);
  px(g, cx - halfW - 1, baseY + 1, halfW * 2 + 2, 2, rDark);
  px(g, cx - 3, baseY - height - 2, 6, 3, pal.trim);
  px(g, cx - 1, baseY - height - 6, 2, 5, pal.trim);
}

/** Arched mullioned window with warm/arcane glow and stone sill */
function drawPixelWindow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isNight: boolean,
  flamePhase: number,
  glowHex = '#FEF08A',
  dimHex = '#D97706'
) {
  px(g, x - 1, y - 1, w + 2, h + 2, '#1A110B');
  // Window sill
  px(g, x - 2, y + h, w + 4, 2, '#94A3B8');
  const paneCol = isNight || flamePhase === 1 ? glowHex : dimHex;
  px(g, x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2), paneCol);
  // Warm bright inner glass glint
  px(g, x + 2, y + 2, Math.max(1, Math.floor((w - 4) * 0.5)), Math.max(1, Math.floor((h - 4) * 0.5)), '#FFFBEB');
  if (w >= 7 && h >= 7) {
    px(g, x + Math.floor(w / 2), y + 1, 1, h - 2, '#1A110B');
    px(g, x + 1, y + Math.floor(h / 2), w - 2, 1, '#1A110B');
  }
}

/** Heavy studded oak doorway with arched stone lintel, steps & hanging lantern */
function drawPixelDoorway(
  g: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  w: number,
  h: number,
  trimColor = '#D4A24C',
  withLantern = false,
  flamePhase = 0
) {
  const x = cx - Math.floor(w / 2);
  const y = bottomY - h;
  // Stone arch surround
  px(g, x - 3, y - 3, w + 6, h + 3, '#2D3748');
  px(g, x - 2, y - 2, w + 4, 2, '#94A3B8');
  // Recessed dark frame & paneled oak door
  px(g, x - 1, y - 1, w + 2, h + 1, '#140B06');
  px(g, x, y, w, h, '#522C13');
  px(g, x + 2, y + 2, Math.max(2, w - 4), Math.max(2, h - 3), '#75411E');
  // Iron strap hinges & center seam
  if (w >= 11) {
    px(g, cx - 1, y, 2, h, '#1E293B');
    px(g, x + 1, y + 4, 4, 2, trimColor);
    px(g, x + w - 5, y + 4, 4, 2, trimColor);
    px(g, x + 1, bottomY - 6, 4, 2, trimColor);
    px(g, x + w - 5, bottomY - 6, 4, 2, trimColor);
  } else {
    px(g, x + w - 4, y + Math.floor(h / 2), 2, 2, trimColor);
  }
  // Stone stoop step
  px(g, x - 3, bottomY, w + 6, 3, '#64748B');
  px(g, x - 2, bottomY + 2, w + 4, 2, '#334155');

  if (withLantern) {
    const lx = x - 6;
    const ly = y + 3;
    px(g, lx, ly - 2, 4, 2, '#1E293B');
    px(g, lx, ly, 3, 4, flamePhase === 1 ? '#FEF08A' : '#F59E0B');
  }
}

function drawStoneChimney(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(g, x, y, w, h, '#475569');
  px(g, x, y, 2, h, '#94A3B8');
  px(g, x + w - 2, y, 2, h, '#1E293B');
  for (let cy = y + 4; cy < y + h - 2; cy += 5) {
    px(g, x + 1, cy, w - 2, 1, '#1E293B');
  }
  px(g, x - 2, y - 3, w + 4, 4, '#94A3B8');
  px(g, x - 1, y - 1, w + 2, 2, '#334155');
}

function drawWallBanner(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, pal: BiomeArchPalette) {
  px(g, x - 1, y - 2, w + 2, 2, pal.trim);
  px(g, x, y, w, h, pal.banner);
  px(g, x, y, 2, h, 'rgba(255,255,255,0.22)');
  px(g, x + Math.floor(w / 2) - 1, y + 3, 2, Math.max(2, h - 6), pal.trim);
}

function drawDirectionalWallSegment(
  g: CanvasRenderingContext2D,
  pal: BiomeArchPalette,
  orientation: WallOrientation,
  isNight: boolean,
  flamePhase: number
) {
  if (orientation === 'v') {
    // North-south vertical curtain wall spanning full tile height (y: 0..128)
    drawAshlarWall(g, 36, 0, 56, 128, pal);
    // West sunlit parapet & crenellations
    for (let by = 6; by < 120; by += 26) {
      px(g, 34, by, 10, 14, pal.wallLight);
      px(g, 84, by, 10, 14, pal.wallDark);
    }
    // Center wooden catwalk planking
    px(g, 48, 0, 32, 128, pal.timber);
    px(g, 51, 0, 26, 128, pal.timberLight);
    for (let py = 4; py < 126; py += 10) {
      px(g, 49, py, 30, 1, '#1A0E06');
    }
    // Brass sconce lantern on inner wall side
    if (isNight || flamePhase === 1) {
      px(g, 56, 56, 6, 8, '#1E293B');
      px(g, 57, 57, 4, 6, flamePhase === 1 ? '#FEF08A' : '#F59E0B');
    }
    return;
  }

  // East-west horizontal curtain wall spanning full tile width (x: 0..128)
  drawAshlarWall(g, 0, 36, 128, 66, pal);
  // Top timber catwalk lip + stone merlons
  px(g, 0, 32, 128, 7, pal.timber);
  px(g, 0, 38, 128, 3, pal.trim);
  for (let bx = 4; bx < 120; bx += 26) {
    px(g, bx, 20, 16, 14, pal.wallLight);
    px(g, bx + 2, 20, 12, 3, '#E2E8F0');
  }
  // Arrow slits & wall torch sconces
  for (const ax of [34, 90]) {
    px(g, ax, 54, 4, 18, '#090D16');
    px(g, ax + 1, 56, 2, 14, '#1E293B');
  }
  px(g, 60, 58, 8, 8, '#1E293B');
  px(g, 62, 59, 4, 5, isNight || flamePhase === 1 ? '#FEF08A' : '#F59E0B');
}

function drawCachedSprite(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  cx: number,
  cy: number,
  size: number,
  builder: (g: CanvasRenderingContext2D) => void
) {
  let cached = bakedBuildingCache.get(cacheKey);
  if (!cached) {
    const buf = makePixelBuffer();
    if (!buf) return;
    const [c, g] = buf;
    builder(g);
    applyPixelInkOutline(c, INK);
    bakedBuildingCache.set(cacheKey, c);
    cached = c;
  }
  const prev = ctx.imageSmoothingEnabled;
  const prevQuality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const drawSize = Math.round(size);
  const dx = Math.round(cx - drawSize / 2);
  const dy = Math.round(cy - drawSize * 0.58);
  ctx.drawImage(cached, dx, dy, drawSize, drawSize);
  ctx.imageSmoothingEnabled = prev;
  ctx.imageSmoothingQuality = prevQuality;
}

// =============================================================================
// 1. OVERWORLD SAFE TOWN CITADEL (128x128 Grand Sanctuary Gatehouse)
// =============================================================================

export function drawBakedTownStructure(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  biome: BiomeId,
  isNight: boolean,
  flamePhase: number
) {
  const key = `town128:${biome}:${isNight ? 'n' : 'd'}:${flamePhase % 2}`;
  drawCachedSprite(ctx, key, cx, cy, size, (g) => {
    const pal = getBiomeArchPalette64(biome);
    drawCobbleApron(g, 12, 98, 104, 11);

    // Twin Flanking Sanctuary Watchtowers
    for (const tx of [16, 86]) {
      drawAshlarWall(g, tx, 50, 26, 50, pal);
      // Crenellated cornice
      for (let bx = tx - 1; bx <= tx + 21; bx += 7) {
        px(g, bx, 45, 5, 6, pal.wallLight);
      }
      drawPixelSteppedRoof(g, tx + 13, 47, 16, 22, pal, '#065F46', '#10B981', '#064E3B');
      drawPixelWindow(g, tx + 8, 63, 10, 12, isNight, flamePhase, '#FEF08A', '#FBBF24');
      // Fluttering regional pennant
      px(g, tx + 12, 16, 2, 10, pal.trim);
      px(g, tx + 14, 16, 11, 6, pal.banner);
      px(g, tx + 16, 18, 4, 2, pal.trim);
    }

    // Central Sanctuary Keep & Dormer Belfry
    drawHalfTimberWall(g, 39, 44, 50, 56, pal);
    drawPixelSteppedRoof(g, 64, 44, 28, 25, pal, '#065F46', '#34D399', '#064E3B');
    // Emerald sanctuary medallion crest
    px(g, 58, 28, 12, 12, '#064E3B');
    px(g, 60, 30, 8, 8, '#34D399');
    px(g, 62, 32, 4, 4, '#FEF08A');
    // Twin gate lanterns & grand oak portal gate
    drawPixelDoorway(g, 64, 100, 20, 22, pal.trim, true, flamePhase);
    drawPixelWindow(g, 43, 52, 9, 10, isNight, flamePhase);
    drawPixelWindow(g, 76, 52, 9, 10, isNight, flamePhase);
  });
}

// =============================================================================
// 2. WALKABLE TOWN INTERIOR BUILDINGS (13 DISTINCT 128x128 SPEC BUILDINGS)
// =============================================================================

export type TownBuildingKind =
  | 'corner_watchtower'
  | 'curtain_wall'
  | 'scriptorium'
  | 'provisioner'
  | 'inn'
  | 'smithy'
  | 'civic_keep'
  | 'bounty_hall'
  | 'duelist_pavilion'
  | 'storehouse'
  | 'apothecary'
  | 'garrison'
  | 'cottage';

export function drawBakedTownInteriorBuilding(
  ctx: CanvasRenderingContext2D,
  kind: TownBuildingKind,
  cx: number,
  cy: number,
  size: number,
  biome: BiomeId,
  isNight: boolean,
  flamePhase: number,
  wallOrientation: WallOrientation = 'h'
) {
  const orientKey = kind === 'curtain_wall' ? `:${wallOrientation}` : '';
  const key = `townint128:${kind}${orientKey}:${biome}:${isNight ? 'n' : 'd'}:${flamePhase % 2}`;
  drawCachedSprite(ctx, key, cx, cy, size, (g) => {
    const pal = getBiomeArchPalette64(biome);

    switch (kind) {
      case 'corner_watchtower': {
        drawCobbleApron(g, 20, 99, 88, 9);
        drawAshlarWall(g, 24, 44, 80, 57, pal);
        for (let bx = 22; bx <= 96; bx += 11) {
          px(g, bx, 36, 7, 8, pal.wallLight);
        }
        drawPixelSteppedRoof(g, 64, 38, 44, 26, pal);
        drawWallBanner(g, 33, 56, 9, 24, pal);
        drawWallBanner(g, 86, 56, 9, 24, pal);
        drawPixelWindow(g, 58, 52, 12, 14, isNight, flamePhase);
        drawPixelDoorway(g, 64, 101, 16, 20, pal.trim, true, flamePhase);
        break;
      }
      case 'curtain_wall': {
        drawDirectionalWallSegment(g, pal, wallOrientation, isNight, flamePhase);
        break;
      }
      case 'scriptorium': {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawAshlarWall(g, 24, 48, 80, 53, pal);
        drawPixelSteppedRoof(g, 64, 48, 45, 30, pal, '#5B21B6', '#8B5CF6', '#3B0764');
        // Glowing astral orb spire
        px(g, 60, 8, 8, 12, '#C084FC');
        px(g, 62, 10, 4, 6, flamePhase === 1 ? '#FDF4FF' : '#E9D5FF');
        // Arcane rose window & hanging tome crest
        px(g, 55, 30, 18, 14, '#1E1B4B');
        px(g, 57, 32, 14, 10, '#A855F7');
        px(g, 62, 34, 4, 6, '#FEF08A');
        drawPixelDoorway(g, 64, 101, 18, 22, '#C084FC', true, flamePhase);
        drawPixelWindow(g, 31, 60, 11, 13, true, flamePhase, '#E9D5FF', '#C084FC');
        drawPixelWindow(g, 86, 60, 11, 13, true, flamePhase, '#E9D5FF', '#C084FC');
        break;
      }
      case 'provisioner': {
        drawCobbleApron(g, 16, 99, 96, 9);
        drawHalfTimberWall(g, 20, 48, 88, 53, pal);
        drawPixelSteppedRoof(g, 64, 48, 48, 26, pal, '#881337', '#BE123C', '#4C0519');
        // Striped merchant canopy with scalloped valance
        for (let i = 0; i < 8; i++) {
          px(g, 24 + i * 10, 68, 10, 9, i % 2 === 0 ? '#DC2626' : '#FEF3C7');
          px(g, 24 + i * 10, 77, 10, 2, '#7F1D1D');
        }
        // Gilded scale coin crest
        px(g, 57, 32, 14, 12, '#FACC15');
        px(g, 61, 34, 6, 8, '#92400E');
        // Stacked crates & barrels beside entry
        px(g, 24, 84, 14, 15, '#78350F');
        px(g, 26, 86, 10, 11, '#D97706');
        px(g, 90, 84, 14, 15, '#78350F');
        px(g, 92, 86, 10, 11, '#B45309');
        drawPixelDoorway(g, 64, 101, 18, 21, pal.trim);
        drawPixelWindow(g, 30, 52, 11, 9, isNight, flamePhase);
        drawPixelWindow(g, 87, 52, 11, 9, isNight, flamePhase);
        break;
      }
      case 'inn': {
        drawCobbleApron(g, 16, 99, 96, 9);
        drawStoneChimney(g, 84, 18, 14, 46);
        drawHalfTimberWall(g, 20, 50, 88, 51, pal);
        drawPixelSteppedRoof(g, 64, 50, 48, 28, pal, '#9A3412', '#C2410C', '#6C220A');
        // Roof dormer window
        px(g, 54, 30, 20, 16, pal.wallMain);
        drawPixelSteppedRoof(g, 64, 30, 13, 10, pal, '#9A3412', '#C2410C', '#6C220A');
        drawPixelWindow(g, 59, 34, 10, 8, true, flamePhase, '#FEF08A', '#F59E0B');
        // Hanging tavern tankard signboard
        px(g, 16, 58, 12, 14, '#D4A24C');
        px(g, 18, 60, 8, 10, '#FEF08A');
        drawPixelWindow(g, 32, 60, 12, 13, true, flamePhase, '#FEF08A', '#F59E0B');
        drawPixelWindow(g, 84, 60, 12, 13, true, flamePhase, '#FEF08A', '#F59E0B');
        drawPixelDoorway(g, 64, 101, 18, 22, '#F59E0B', true, flamePhase);
        break;
      }
      case 'smithy': {
        drawCobbleApron(g, 16, 99, 96, 9);
        drawAshlarWall(g, 20, 48, 88, 53, {
          ...pal,
          wallMain: '#3B4759',
          wallLight: '#64748B',
          wallDark: '#1E293B',
        });
        drawPixelSteppedRoof(g, 64, 48, 48, 22, pal, '#1E293B', '#334155', '#0F172A');
        // Brick furnace chimney stack & anvil crest
        drawStoneChimney(g, 48, 16, 28, 18);
        px(g, 56, 32, 16, 10, '#D4A24C');
        // Glowing arched stone forge hearth
        px(g, 28, 66, 28, 33, '#090D16');
        px(g, 32, 72, 20, 25, flamePhase === 1 ? '#FEF08A' : '#FB923C');
        px(g, 36, 80, 12, 17, '#EF4444');
        // Heavy iron anvil on oak stump & glowing embers window
        px(g, 74, 88, 14, 11, '#5C3419');
        px(g, 68, 80, 24, 7, '#CBD5E1');
        px(g, 72, 87, 16, 4, '#64748B');
        drawPixelWindow(g, 80, 58, 12, 11, true, flamePhase, '#FDE047', '#F97316');
        break;
      }
      case 'civic_keep': {
        drawCobbleApron(g, 12, 99, 104, 10);
        drawAshlarWall(g, 16, 42, 96, 59, pal);
        // Crenellated upper gallery + pitched keep roof
        drawPixelSteppedRoof(g, 64, 42, 52, 28, pal);
        // Grand golden clock / crest rose
        px(g, 55, 24, 18, 16, pal.trim);
        px(g, 58, 27, 12, 10, '#FEF08A');
        // Twin heraldic civic banners
        drawWallBanner(g, 26, 54, 11, 28, pal);
        drawWallBanner(g, 91, 54, 11, 28, pal);
        drawPixelWindow(g, 42, 54, 10, 12, isNight, flamePhase);
        drawPixelWindow(g, 76, 54, 10, 12, isNight, flamePhase);
        drawPixelDoorway(g, 64, 101, 22, 24, pal.trim, true, flamePhase);
        break;
      }
      case 'bounty_hall': {
        drawCobbleApron(g, 16, 99, 96, 9);
        drawHalfTimberWall(g, 20, 48, 88, 53, pal);
        drawPixelSteppedRoof(g, 64, 48, 48, 26, pal, '#0369A1', '#0EA5E9', '#0C4A6E');
        // Posted wooden bounty board on left bay
        px(g, 24, 66, 22, 24, '#78350F');
        px(g, 27, 69, 8, 8, '#FEF3C7');
        px(g, 37, 70, 7, 8, '#FDE68A');
        px(g, 28, 79, 11, 8, '#FEF3C7');
        // Guild crest on gable
        px(g, 57, 30, 14, 13, '#38BDF8');
        px(g, 61, 34, 6, 5, '#FEF08A');
        drawPixelDoorway(g, 69, 101, 18, 22, pal.trim, true, flamePhase);
        drawPixelWindow(g, 86, 58, 11, 12, isNight, flamePhase);
        break;
      }
      case 'duelist_pavilion': {
        drawCobbleApron(g, 16, 99, 96, 9);
        drawHalfTimberWall(g, 20, 50, 88, 51, pal);
        drawPixelSteppedRoof(g, 64, 50, 48, 25, pal, '#065F46', '#10B981', '#064E3B');
        for (let i = 0; i < 8; i++) {
          px(g, 24 + i * 10, 68, 10, 8, i % 2 === 0 ? '#059669' : '#FDE68A');
        }
        // Emerald card emblem
        px(g, 56, 32, 16, 15, '#0F172A');
        px(g, 58, 34, 12, 11, '#34D399');
        px(g, 62, 37, 4, 5, '#FEF08A');
        drawPixelDoorway(g, 64, 101, 18, 21, '#34D399', true, flamePhase);
        drawPixelWindow(g, 30, 54, 11, 10, isNight, flamePhase);
        drawPixelWindow(g, 87, 54, 11, 10, isNight, flamePhase);
        break;
      }
      case 'storehouse': {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawHalfTimberWall(g, 22, 54, 84, 47, pal);
        drawPixelSteppedRoof(g, 64, 54, 46, 22, pal);
        // Hoist beam + hayloft pulley under gable
        px(g, 61, 36, 6, 8, pal.timber);
        drawPixelDoorway(g, 64, 101, 26, 22, '#D97706');
        px(g, 26, 83, 13, 16, '#B45309');
        px(g, 28, 85, 9, 3, '#FDE68A');
        px(g, 89, 83, 13, 16, '#B45309');
        px(g, 91, 85, 9, 3, '#FDE68A');
        break;
      }
      case 'apothecary': {
        drawCobbleApron(g, 20, 99, 88, 9);
        drawHalfTimberWall(g, 24, 52, 80, 49, pal);
        drawPixelSteppedRoof(g, 64, 52, 44, 24, pal, '#0F766E', '#14B8A6', '#115E59');
        px(g, 57, 34, 14, 13, '#5EEAD4');
        px(g, 62, 37, 4, 7, '#0F766E');
        // Botanical flowerboxes
        px(g, 29, 84, 16, 10, '#10B981');
        px(g, 32, 82, 4, 4, '#FDE047');
        px(g, 83, 84, 16, 10, '#10B981');
        px(g, 88, 82, 4, 4, '#F472B6');
        drawPixelDoorway(g, 64, 101, 16, 20, '#5EEAD4', true, flamePhase);
        drawPixelWindow(g, 31, 61, 11, 11, true, flamePhase, '#99F6E4', '#14B8A6');
        drawPixelWindow(g, 86, 61, 11, 11, true, flamePhase, '#99F6E4', '#14B8A6');
        break;
      }
      case 'garrison': {
        drawCobbleApron(g, 20, 99, 88, 9);
        drawAshlarWall(g, 24, 46, 80, 55, pal);
        drawPixelSteppedRoof(g, 64, 46, 44, 24, pal);
        drawWallBanner(g, 32, 58, 9, 23, pal);
        drawWallBanner(g, 87, 58, 9, 23, pal);
        px(g, 57, 30, 14, 12, pal.trim);
        drawPixelDoorway(g, 64, 101, 18, 22, pal.trim, true, flamePhase);
        break;
      }
      case 'cottage':
      default: {
        drawCobbleApron(g, 20, 99, 88, 9);
        drawStoneChimney(g, 82, 24, 11, 34);
        drawHalfTimberWall(g, 24, 52, 80, 49, pal);
        drawPixelSteppedRoof(g, 64, 52, 44, 24, pal);
        drawPixelDoorway(g, 64, 101, 16, 20, pal.trim, true, flamePhase);
        drawPixelWindow(g, 31, 62, 11, 11, isNight, flamePhase);
        drawPixelWindow(g, 86, 62, 11, 11, isNight, flamePhase);
        // Flower box under left window
        px(g, 30, 74, 13, 4, '#78350F');
        px(g, 31, 72, 11, 3, pal.foliage);
        break;
      }
    }
  });
}

// =============================================================================
// 3. OVERWORLD REGIONAL BUILDINGS & MULTI-TILE CITADELS (128x128 SPEC)
// =============================================================================

export type WorldBuildingKind =
  | 'citadel_corner'
  | 'citadel_keep'
  | 'citadel_gate'
  | 'citadel_rampart'
  | 'watchtower'
  | 'windmill'
  | 'smithy'
  | 'chapel'
  | 'cottage';

export function drawBakedWorldBuilding(
  ctx: CanvasRenderingContext2D,
  kind: WorldBuildingKind,
  cx: number,
  cy: number,
  size: number,
  biome: BiomeId,
  isNight: boolean,
  flamePhase: number,
  wallOrientation: WallOrientation = 'h'
) {
  const orientKey = kind === 'citadel_rampart' ? `:${wallOrientation}` : '';
  const key = `worldb128:${kind}${orientKey}:${biome}:${isNight ? 'n' : 'd'}:${flamePhase % 2}`;
  drawCachedSprite(ctx, key, cx, cy, size, (g) => {
    const pal = getBiomeArchPalette64(biome);

    switch (kind) {
      case 'citadel_corner': {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawAshlarWall(g, 22, 44, 84, 57, pal);
        for (let bx = 20; bx <= 98; bx += 11) {
          px(g, bx, 36, 7, 8, pal.wallLight);
        }
        drawPixelSteppedRoof(g, 64, 38, 46, 26, pal);
        px(g, 62, 6, 3, 10, pal.trim);
        px(g, 65, 6, 14, 7, pal.banner);
        drawPixelWindow(g, 58, 56, 12, 14, isNight, flamePhase);
        break;
      }
      case 'citadel_keep': {
        drawCobbleApron(g, 10, 99, 108, 10);
        drawAshlarWall(g, 16, 40, 96, 61, pal);
        drawPixelSteppedRoof(g, 64, 40, 52, 28, pal);
        drawWallBanner(g, 26, 54, 11, 28, pal);
        drawWallBanner(g, 91, 54, 11, 28, pal);
        px(g, 57, 22, 14, 13, pal.trim);
        drawPixelWindow(g, 42, 56, 10, 12, isNight, flamePhase);
        drawPixelWindow(g, 76, 56, 10, 12, isNight, flamePhase);
        drawPixelDoorway(g, 64, 101, 20, 22, pal.trim, true, flamePhase);
        break;
      }
      case 'citadel_gate': {
        drawCobbleApron(g, 8, 99, 112, 10);
        // Side wall wings extending full width to join adjacent ramparts
        drawAshlarWall(g, 0, 54, 24, 47, pal);
        drawAshlarWall(g, 104, 54, 24, 47, pal);
        drawAshlarWall(g, 16, 46, 96, 55, pal);
        for (let bx = 14; bx <= 104; bx += 12) {
          px(g, bx, 37, 8, 9, pal.wallLight);
        }
        // Heavy iron portcullis archway
        px(g, 45, 64, 38, 37, '#090D16');
        px(g, 43, 60, 42, 5, pal.trim);
        for (let gx = 49; gx <= 78; gx += 6) {
          px(g, gx, 66, 2, 34, '#64748B');
        }
        px(g, 46, 78, 36, 2, '#475569');
        px(g, 46, 89, 36, 2, '#475569');
        drawPixelWindow(g, 25, 60, 8, 10, isNight, flamePhase);
        drawPixelWindow(g, 95, 60, 8, 10, isNight, flamePhase);
        break;
      }
      case 'citadel_rampart': {
        drawDirectionalWallSegment(g, pal, wallOrientation, isNight, flamePhase);
        break;
      }
      case 'watchtower': {
        drawCobbleApron(g, 26, 99, 76, 9);
        drawAshlarWall(g, 34, 40, 60, 61, pal);
        // Timber hoarding gallery under roof
        px(g, 30, 38, 68, 7, pal.timber);
        px(g, 30, 44, 68, 2, pal.trim);
        drawPixelSteppedRoof(g, 64, 38, 38, 26, pal);
        px(g, 62, 5, 3, 9, pal.trim);
        px(g, 65, 5, 13, 6, pal.banner);
        drawPixelWindow(g, 58, 52, 12, 14, isNight, flamePhase);
        drawPixelDoorway(g, 64, 101, 14, 19, pal.trim, true, flamePhase);
        break;
      }
      case 'windmill': {
        drawCobbleApron(g, 22, 99, 84, 9);
        drawAshlarWall(g, 30, 48, 68, 53, pal);
        drawPixelSteppedRoof(g, 64, 48, 39, 24, pal);
        drawPixelDoorway(g, 64, 101, 15, 19, pal.trim);
        px(g, 24, 86, 12, 15, '#92400E');
        px(g, 26, 88, 8, 3, '#FDE68A');
        if (
          pal.style !== 'timber_gable' &&
          pal.style !== 'travertine_terracotta' &&
          pal.style !== 'turret_gothic'
        ) {
          drawAshlarWall(g, 14, 64, 18, 37, pal);
          px(g, 14, 60, 18, 5, pal.roofAccent);
          px(g, 14, 78, 18, 3, pal.trim);
        }
        break;
      }
      case 'smithy': {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawStoneChimney(g, 78, 20, 13, 40);
        drawHalfTimberWall(g, 22, 52, 84, 49, pal);
        drawPixelSteppedRoof(g, 64, 52, 46, 22, pal, '#1E293B', '#334155', '#0F172A');
        px(g, 30, 72, 24, 27, '#090D16');
        px(g, 34, 77, 16, 20, flamePhase === 1 ? '#FEF08A' : '#FB923C');
        px(g, 72, 85, 20, 6, '#CBD5E1');
        px(g, 76, 91, 12, 8, '#64748B');
        break;
      }
      case 'chapel': {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawAshlarWall(g, 24, 50, 80, 51, pal);
        if (pal.style === 'travertine_terracotta' || pal.style === 'stepped_stone') {
          for (const colX of [29, 43, 79, 93]) {
            px(g, colX, 52, 6, 46, pal.wallLight);
          }
        }
        drawPixelSteppedRoof(g, 64, 50, 45, 28, pal);
        // Rose window & belfry crest
        px(g, 57, 31, 14, 12, pal.trim);
        px(g, 60, 33, 8, 8, flamePhase === 1 ? '#FEF9C3' : '#FDE68A');
        drawWallBanner(g, 34, 60, 9, 24, pal);
        drawWallBanner(g, 85, 60, 9, 24, pal);
        drawPixelDoorway(g, 64, 101, 18, 22, pal.trim, true, flamePhase);
        break;
      }
      case 'cottage':
      default: {
        drawCobbleApron(g, 18, 99, 92, 9);
        drawStoneChimney(g, 80, 24, 12, 34);
        drawHalfTimberWall(g, 24, 52, 80, 49, pal);
        drawPixelSteppedRoof(g, 64, 52, 44, 25, pal);
        drawPixelDoorway(g, 64, 101, 16, 20, pal.trim, true, flamePhase);
        drawPixelWindow(g, 31, 63, 11, 11, isNight, flamePhase);
        drawPixelWindow(g, 86, 63, 11, 11, isNight, flamePhase);
        px(g, 30, 75, 13, 4, '#78350F');
        px(g, 31, 73, 11, 3, pal.foliage);
        break;
      }
    }
  });
}

export const SAVATHUN_GOTHIC_PALETTE: BiomeArchPalette = {
  style: 'turret_gothic',
  wallDark: '#ABA057',
  wallMain: '#E6DC96',
  wallLight: '#F7F2C6',
  mortar: '#635C32',
  plinth: '#262B36',
  roofDark: '#12161F',
  roofMain: '#232B38',
  roofLight: '#435166',
  roofAccent: '#34D399',
  trim: '#D4A24C',
  timber: '#2D2719',
  timberLight: '#5C5035',
  banner: '#0D9488',
  foliage: '#2DD4BF',
};

export function drawBakedBastionGothicBuilding(
  ctx: CanvasRenderingContext2D,
  kind: 'curtain_wall' | 'corner_watchtower' | 'chapel' | 'watchtower',
  cx: number,
  cy: number,
  size: number,
  flamePhase: number,
  wallOrientation: WallOrientation = 'h'
) {
  const pal = SAVATHUN_GOTHIC_PALETTE;
  const key = `bastion_gothic128:${kind}:${wallOrientation}:${flamePhase % 2}`;
  drawCachedSprite(ctx, key, cx, cy, size, (g) => {
    const drawGothicLancet = (lx: number, ly: number, lw: number, lh: number) => {
      px(g, lx - 1, ly, lw + 2, lh + 1, '#0B0E14');
      px(g, lx, ly + 2, lw, lh - 2, flamePhase === 1 ? '#5EEAD4' : '#2DD4BF');
      px(g, lx + 1, ly + 1, Math.max(2, lw - 2), Math.max(2, lh - 4), '#FEF08A');
      px(g, lx + Math.floor(lw / 2), ly + 1, 1, lh - 2, '#1E293B');
    };

    switch (kind) {
      case 'curtain_wall': {
        if (wallOrientation === 'v') {
          // Pale-yellow vertical gothic rampart wall with dark obsidian coping
          px(g, 42, 0, 44, 128, pal.wallDark);
          px(g, 45, 0, 38, 128, pal.wallMain);
          px(g, 47, 0, 10, 128, pal.wallLight);
          px(g, 40, 0, 48, 128, '#0B0E14');
          px(g, 43, 0, 42, 128, pal.wallMain);
          px(g, 45, 0, 9, 128, pal.wallLight);
          px(g, 76, 0, 9, 128, pal.wallDark);
          px(g, 58, 0, 12, 128, pal.plinth);
          for (let ry = 8; ry < 128; ry += 22) {
            px(g, 43, ry, 42, 2, pal.mortar);
            px(g, 44, ry + 8, 7, 6, pal.roofDark);
            px(g, 77, ry + 8, 7, 6, pal.roofDark);
          }
          px(g, 61, 28, 6, 16, '#2DD4BF');
          px(g, 61, 84, 6, 16, '#2DD4BF');
        } else {
          // Horizontal pale-yellow gothic castle curtain wall with dark slate spires & crenels
          px(g, 0, 28, 128, 74, '#0B0E14');
          px(g, 0, 34, 128, 66, pal.wallMain);
          px(g, 0, 36, 128, 10, pal.wallLight);
          px(g, 0, 82, 128, 18, pal.plinth);
          px(g, 0, 96, 128, 6, pal.trim);
          // Pointed gothic crenellations & brass finials
          for (let bx = 4; bx < 124; bx += 22) {
            px(g, bx, 18, 13, 18, '#0B0E14');
            px(g, bx + 2, 20, 9, 14, pal.roofMain);
            px(g, bx + 4, 12, 5, 8, pal.trim);
            px(g, bx + 13, 28, 9, 8, pal.wallDark);
          }
          for (let rx = 10; rx < 118; rx += 32) {
            drawGothicLancet(rx + 6, 48, 8, 22);
          }
        }
        break;
      }
      case 'corner_watchtower': {
        drawCobbleApron(g, 18, 98, 92, 10);
        // Pale-yellow tall corner bastion tower with dark gothic spire
        px(g, 28, 36, 72, 66, '#0B0E14');
        px(g, 31, 39, 66, 60, pal.wallMain);
        px(g, 33, 39, 14, 60, pal.wallLight);
        px(g, 81, 39, 16, 60, pal.wallDark);
        px(g, 31, 86, 66, 13, pal.plinth);
        // Ashlar courses
        for (let y = 48; y < 86; y += 10) {
          px(g, 31, y, 66, 1, pal.mortar);
        }
        // Dark gothic pinnacle spire roof
        for (let r = 0; r < 34; r++) {
          const y = 38 - r;
          const hw = Math.max(2, Math.round(38 * (1 - r / 35)));
          px(g, 64 - hw - 1, y, hw * 2 + 2, 1, '#0B0E14');
          px(g, 64 - hw, y, hw * 2, 1, r < 8 ? pal.roofMain : pal.roofDark);
          px(g, 64 - Math.floor(hw * 0.65), y, Math.max(2, Math.floor(hw * 0.55)), 1, pal.roofLight);
        }
        px(g, 62, 1, 4, 7, pal.trim);
        drawGothicLancet(44, 52, 8, 20);
        drawGothicLancet(76, 52, 8, 20);
        drawWallBanner(g, 58, 56, 12, 24, pal);
        break;
      }
      case 'chapel':
      case 'watchtower':
      default: {
        drawCobbleApron(g, 22, 98, 84, 9);
        px(g, 30, 42, 68, 58, '#0B0E14');
        px(g, 33, 45, 62, 52, pal.wallMain);
        px(g, 35, 45, 13, 52, pal.wallLight);
        px(g, 82, 45, 13, 52, pal.wallDark);
        px(g, 33, 85, 62, 12, pal.plinth);
        for (let r = 0; r < 28; r++) {
          const y = 44 - r;
          const hw = Math.max(2, Math.round(36 * (1 - r / 29)));
          px(g, 64 - hw - 1, y, hw * 2 + 2, 1, '#0B0E14');
          px(g, 64 - hw, y, hw * 2, 1, pal.roofMain);
          px(g, 64 - Math.floor(hw * 0.6), y, Math.max(2, Math.floor(hw * 0.5)), 1, pal.roofLight);
        }
        px(g, 62, 10, 4, 7, pal.trim);
        drawGothicLancet(42, 56, 7, 17);
        drawGothicLancet(79, 56, 7, 17);
        drawPixelDoorway(g, 64, 97, 15, 21, pal.trim, true, flamePhase);
        break;
      }
    }
  });
}

// =============================================================================
// 4. SPECIAL LANDMARKS (128x128 PORTALS, SPIRE, BASTION, TARTARUS, COLOSSEUM)
// =============================================================================

export type SpecialLandmarkKind =
  | 'portal'
  | 'portal_hell'
  | 'astral_spire'
  | 'pale_bastion'
  | 'gates_tartarus'
  | 'colosseum'
  | 'waystone'
  | 'merchant_wagon'
  | 'caravan_ambush';

export function drawBakedSpecialLandmark(
  ctx: CanvasRenderingContext2D,
  kind: SpecialLandmarkKind,
  cx: number,
  cy: number,
  size: number,
  flamePhase: number
) {
  const key = `landmark128:${kind}:${flamePhase % 2}`;
  drawCachedSprite(ctx, key, cx, cy, size, (g) => {
    switch (kind) {
      case 'portal': {
        px(g, 20, 96, 88, 12, '#475569');
        px(g, 24, 94, 80, 5, '#CBD5E1');
        // Fluted marble columns
        px(g, 28, 36, 15, 60, '#CBD5E1');
        px(g, 85, 36, 15, 60, '#CBD5E1');
        px(g, 32, 40, 4, 52, '#94A3B8');
        px(g, 92, 40, 4, 52, '#94A3B8');
        // Bronze architrave + golden keystone
        px(g, 23, 24, 82, 14, '#E2E8F0');
        px(g, 25, 30, 78, 4, '#D4A24C');
        px(g, 57, 19, 14, 12, '#FDE68A');
        // Swirling Aegean vortex
        px(g, 43, 38, 42, 56, '#090D16');
        px(g, 47, 42, 34, 48, '#0D9488');
        px(g, 51, 46, 26, 40, '#22D3EE');
        px(g, 58, 52, 12, 26, flamePhase === 1 ? '#ECFEFF' : '#99F6E4');
        break;
      }
      case 'portal_hell': {
        px(g, 18, 96, 92, 12, '#1C0A0E');
        px(g, 22, 94, 84, 5, '#991B1B');
        px(g, 26, 34, 17, 62, '#2A0B12');
        px(g, 85, 34, 17, 62, '#2A0B12');
        px(g, 30, 38, 4, 54, '#7F1D1D');
        px(g, 94, 38, 4, 54, '#7F1D1D');
        // Obsidian demon horns
        px(g, 20, 18, 8, 16, '#14060A');
        px(g, 18, 11, 6, 8, '#EA580C');
        px(g, 100, 18, 8, 16, '#14060A');
        px(g, 104, 11, 6, 8, '#EA580C');
        px(g, 22, 24, 84, 14, '#450A0A');
        px(g, 26, 28, 76, 4, '#F97316');
        px(g, 55, 16, 18, 14, '#DC2626');
        px(g, 59, 20, 3, 4, '#FEF08A');
        px(g, 66, 20, 3, 4, '#FEF08A');
        // Blazing magma vortex
        px(g, 43, 38, 42, 56, '#190407');
        px(g, 47, 42, 34, 48, '#B91C1C');
        px(g, 51, 46, 26, 40, '#F97316');
        px(g, 58, 52, 12, 26, flamePhase === 1 ? '#FEF08A' : '#FDE047');
        // Twin flame braziers
        px(g, 19, 68, 6, 10, flamePhase === 1 ? '#FDE047' : '#FB923C');
        px(g, 103, 68, 6, 10, flamePhase === 1 ? '#FDE047' : '#FB923C');
        break;
      }
      case 'astral_spire': {
        px(g, 28, 92, 72, 15, '#1E1B4B');
        px(g, 34, 89, 60, 5, '#D4A24C');
        for (let row = 0; row < 70; row++) {
          const y = 89 - row;
          const hw = Math.max(2, Math.round(23 * (1 - row / 72)));
          px(g, 64 - hw, y, hw * 2, 1, '#312E81');
          px(g, 64 - Math.floor(hw * 0.6), y, Math.max(2, Math.floor(hw * 0.85)), 1, '#7E22CE');
          if (row % 10 === 0 && hw > 5) {
            px(g, 64 - hw + 2, y, hw * 2 - 4, 2, '#D4A24C');
          }
        }
        px(g, 62, 34, 4, 46, flamePhase === 1 ? '#FEF9C3' : '#FDE047');
        break;
      }
      case 'pale_bastion': {
        drawCobbleApron(g, 16, 99, 96, 9);
        px(g, 22, 46, 22, 55, '#334155');
        px(g, 84, 46, 22, 55, '#334155');
        for (const bx of [22, 34, 84, 96]) {
          px(g, bx, 36, 8, 10, '#64748B');
        }
        px(g, 42, 34, 44, 67, '#475569');
        px(g, 45, 36, 8, 63, '#94A3B8');
        for (let r = 0; r < 24; r++) {
          const y = 34 - r;
          const hw = Math.max(2, 23 - r);
          px(g, 64 - hw, y, hw * 2, 1, '#1E293B');
        }
        px(g, 40, 20, 6, 14, '#CBD5E1');
        px(g, 82, 20, 6, 14, '#CBD5E1');
        px(g, 51, 29, 26, 4, '#38BDF8');
        px(g, 52, 70, 24, 31, '#090D16');
        px(g, 58, 73, 3, 27, '#94A3B8');
        px(g, 67, 73, 3, 27, '#94A3B8');
        px(g, 58, 56, 12, 10, '#E2E8F0');
        px(g, 29, 60, 8, 10, flamePhase === 1 ? '#E0F2FE' : '#38BDF8');
        px(g, 91, 60, 8, 10, flamePhase === 1 ? '#E0F2FE' : '#38BDF8');
        break;
      }
      case 'gates_tartarus': {
        px(g, 22, 94, 84, 12, '#1E1B4B');
        px(g, 28, 36, 18, 58, '#3B0764');
        px(g, 82, 36, 18, 58, '#3B0764');
        px(g, 28, 48, 18, 4, '#D4A24C');
        px(g, 82, 48, 18, 4, '#D4A24C');
        px(g, 28, 70, 18, 4, '#D4A24C');
        px(g, 82, 70, 18, 4, '#D4A24C');
        px(g, 24, 24, 80, 14, '#4C1D95');
        px(g, 55, 16, 18, 13, '#D4A24C');
        px(g, 59, 20, 3, 4, '#F0ABFC');
        px(g, 66, 20, 3, 4, '#F0ABFC');
        px(g, 46, 38, 36, 56, '#130524');
        px(g, 51, 44, 26, 44, flamePhase === 1 ? '#F0ABFC' : '#C026D3');
        px(g, 58, 54, 12, 26, '#E11D48');
        break;
      }
      case 'colosseum': {
        drawCobbleApron(g, 14, 96, 100, 10);
        // Inner sand arena bowl rim + 2-tier travertine arcade
        px(g, 26, 40, 76, 16, '#F59E0B');
        px(g, 32, 43, 64, 10, '#FDE68A');
        px(g, 20, 48, 88, 50, '#B45309');
        px(g, 22, 48, 84, 22, '#D97706');
        px(g, 24, 46, 80, 4, '#FDE68A');
        px(g, 20, 70, 88, 4, '#D4A24C');
        for (const ax of [28, 43, 58, 73, 88]) {
          px(g, ax, 54, 9, 11, '#1C1917');
          px(g, ax, 76, 9, 16, '#1C1917');
        }
        // Velarium mast & crimson imperial banner
        px(g, 62, 18, 4, 22, '#D4A24C');
        px(g, 66, 18, 18, 10, '#DC2626');
        px(g, 70, 22, 8, 4, '#FACC15');
        break;
      }
      case 'waystone': {
        px(g, 38, 84, 52, 18, '#475569');
        px(g, 40, 81, 48, 5, '#D4A24C');
        px(g, 50, 62, 28, 20, '#0F766E');
        px(g, 54, 42, 20, 24, '#2DD4BF');
        px(g, 58, 30, 12, 14, '#5EEAD4');
        px(g, 62, 42, 4, 18, '#ECFEFF');
        break;
      }
      case 'merchant_wagon': {
        px(g, 26, 62, 72, 26, '#5C3419');
        px(g, 26, 62, 72, 4, '#D4A24C');
        for (let i = 0; i < 4; i++) {
          px(g, 28 + i * 17, 40, 17, 22, i % 2 === 0 ? '#7E22CE' : '#F6E2B3');
        }
        px(g, 20, 52, 6, 10, '#FEF08A');
        px(g, 32, 86, 17, 17, '#1E293B');
        px(g, 37, 91, 7, 7, '#D4A24C');
        px(g, 76, 86, 17, 17, '#1E293B');
        px(g, 81, 91, 7, 7, '#D4A24C');
        break;
      }
      case 'caravan_ambush': {
        px(g, 30, 56, 64, 32, '#78350F');
        px(g, 32, 48, 56, 10, '#991B1B');
        px(g, 22, 82, 23, 17, '#D97706');
        px(g, 24, 82, 19, 4, '#FACC15');
        px(g, 76, 86, 17, 17, '#1E293B');
        px(g, 81, 91, 7, 7, '#94A3B8');
        break;
      }
    }
  });
}

// =============================================================================
// 5. INLINE 7x7 CANVAS PIXEL BADGE ICONS
// =============================================================================

export type CanvasPixelBadgeKind =
  | 'shield'
  | 'anchor'
  | 'scroll'
  | 'door'
  | 'scale'
  | 'heart'
  | 'anvil'
  | 'diamond'
  | 'star'
  | 'spade'
  | 'sword'
  | 'exclamation'
  | 'check'
  | 'rift';

const BADGE_ICON_GRIDS: Record<CanvasPixelBadgeKind, readonly string[]> = {
  shield: [
    '0111110',
    '1121111',
    '1121111',
    '1111111',
    '0111110',
    '0011100',
    '0001000',
  ],
  anchor: [
    '0002000',
    '0021200',
    '0001000',
    '0111110',
    '0001000',
    '1101011',
    '0111110',
  ],
  scroll: [
    '0111112',
    '1122211',
    '0111110',
    '0122210',
    '0111110',
    '1111111',
    '2111110',
  ],
  door: [
    '0111110',
    '1111111',
    '1100011',
    '1100211',
    '1100011',
    '1100011',
    '1111111',
  ],
  scale: [
    '0002000',
    '1111111',
    '1001001',
    '2001002',
    '2201022',
    '0001000',
    '0111110',
  ],
  heart: [
    '0110110',
    '1211111',
    '1111111',
    '1111111',
    '0111110',
    '0011100',
    '0001000',
  ],
  anvil: [
    '0000000',
    '1111110',
    '0111111',
    '0011100',
    '0011100',
    '0111110',
    '1111111',
  ],
  diamond: [
    '0002000',
    '0021200',
    '0211120',
    '2112112',
    '0211120',
    '0021200',
    '0002000',
  ],
  star: [
    '0002000',
    '0011100',
    '2112112',
    '0111110',
    '0011100',
    '0100010',
    '1000001',
  ],
  spade: [
    '0001000',
    '0011100',
    '0112110',
    '1111111',
    '1101011',
    '0001000',
    '0011100',
  ],
  sword: [
    '0000022',
    '0000212',
    '0002100',
    '0121000',
    '0012000',
    '0100100',
    '1000000',
  ],
  exclamation: [
    '0011100',
    '0012100',
    '0011100',
    '0001000',
    '0000000',
    '0011100',
    '0011100',
  ],
  check: [
    '0000000',
    '0000012',
    '0000121',
    '2001210',
    '1212100',
    '0111000',
    '0000000',
  ],
  rift: [
    '0002000',
    '0012100',
    '0120210',
    '0120210',
    '0120210',
    '0012100',
    '0002000',
  ],
};

export function drawCanvasPixelBadgeIcon(
  ctx: CanvasRenderingContext2D,
  kind: CanvasPixelBadgeKind,
  x: number,
  y: number,
  pxSize = 0.72,
  primaryHex = '#FDE68A',
  highlightHex = '#FFFFFF'
) {
  const grid = BADGE_ICON_GRIDS[kind];
  const baseX = Math.round(x * 10) / 10;
  const baseY = Math.round(y * 10) / 10;
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '0') continue;
      ctx.fillStyle = ch === '2' ? highlightHex : primaryHex;
      ctx.fillRect(baseX + col * pxSize, baseY + row * pxSize, pxSize + 0.15, pxSize + 0.15);
    }
  }
}

export function drawFloatingPixelBadgeWithIcon(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    boxY: number;
    boxH: number;
    label: string;
    icon: CanvasPixelBadgeKind | null;
    iconPrimaryHex?: string;
    iconHighlightHex?: string;
    bgColor: string;
    borderColor: string;
    textColor: string;
    padX?: number;
  }
) {
  const padX = opts.padX ?? 1.6;
  const iconSize = Math.max(0.4, Math.min(0.65, opts.boxH * 0.095));
  const iconSlotW = opts.icon ? Math.max(3.6, 7 * iconSize + 1.1) : 0;
  const textW = ctx.measureText(opts.label).width;
  const boxW = Math.ceil(padX * 2 + iconSlotW + textW);
  const bx = Math.round(opts.cx - boxW / 2);
  const by = Math.round(opts.boxY);
  const bh = opts.boxH;

  ctx.fillStyle = opts.bgColor;
  ctx.fillRect(bx, by, boxW, bh);
  ctx.strokeStyle = '#090708';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(bx - 0.2, by - 0.2, boxW + 0.4, bh + 0.4);
  ctx.strokeStyle = opts.borderColor;
  ctx.lineWidth = 0.55;
  ctx.strokeRect(bx + 0.25, by + 0.25, boxW - 0.5, bh - 0.5);

  if (opts.icon) {
    const iconY = by + (bh - 7 * iconSize) / 2;
    drawCanvasPixelBadgeIcon(
      ctx,
      opts.icon,
      bx + padX,
      iconY,
      iconSize,
      opts.iconPrimaryHex ?? opts.textColor,
      opts.iconHighlightHex ?? '#FFFFFF'
    );
  }

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  ctx.fillStyle = opts.textColor;
  ctx.fillText(opts.label, bx + padX + iconSlotW, by + bh / 2 + 0.15);
  ctx.textAlign = prevAlign;
}

const QUEST_MARKER_EXCLAMATION_GRID: readonly string[] = [
  '0022200',
  '0021100',
  '0021100',
  '0011100',
  '0011100',
  '0001000',
  '0000000',
  '0021100',
  '0011100',
];

const QUEST_MARKER_QUESTION_GRID: readonly string[] = [
  '0222200',
  '2211120',
  '2100110',
  '0001110',
  '0021100',
  '0011000',
  '0000000',
  '0021000',
  '0011000',
];

export type OverworldQuestMarkerVisualState =
  | 'available'
  | 'in_progress'
  | 'ready_to_turn_in'
  | 'completed'
  | 'locked';

export function drawOverworldQuestMarker(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    state: OverworldQuestMarkerVisualState;
    nowMs: number;
    prefersReducedMotion?: boolean;
  }
) {
  const { state, nowMs, prefersReducedMotion } = opts;
  if (state !== 'available' && state !== 'in_progress' && state !== 'ready_to_turn_in') {
    return;
  }

  const isExclamation = state === 'available';
  const isReady = state === 'ready_to_turn_in';
  const isSilver = state === 'in_progress';

  const wave = prefersReducedMotion ? 0.5 : (Math.sin(nowMs * (isReady ? 0.0068 : 0.0052)) + 1) * 0.5;
  const bobY = prefersReducedMotion ? 0 : isSilver ? 0 : -Math.sin(nowMs * 0.0046) * 1.35;
  const scale = prefersReducedMotion
    ? 1
    : isExclamation
      ? 0.96 + wave * 0.14
      : isReady
        ? 0.98 + wave * 0.14
        : 1;

  const px = 1.05 * scale;
  const grid = isExclamation ? QUEST_MARKER_EXCLAMATION_GRID : QUEST_MARKER_QUESTION_GRID;
  const rows = grid.length;
  const cols = grid[0].length;
  const w = cols * px;
  const h = rows * px;
  const centerX = opts.cx;
  const centerY = opts.cy + bobY;
  const startX = centerX - w / 2;
  const startY = centerY - h / 2;

  ctx.save();

  // Radial glow aura
  const glowRadius = isSilver ? 6.5 : 8.5 + wave * 3.8;
  const glowGrad = ctx.createRadialGradient(centerX, centerY, 0.8, centerX, centerY, glowRadius);
  if (isExclamation) {
    glowGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.55 + wave * 0.32).toFixed(3)})`);
    glowGrad.addColorStop(0.55, `rgba(245, 158, 11, ${(0.22 + wave * 0.22).toFixed(3)})`);
    glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else if (isReady) {
    glowGrad.addColorStop(0, `rgba(52, 211, 153, ${(0.62 + wave * 0.32).toFixed(3)})`);
    glowGrad.addColorStop(0.55, `rgba(16, 185, 129, ${(0.28 + wave * 0.24).toFixed(3)})`);
    glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  } else {
    glowGrad.addColorStop(0, 'rgba(203, 213, 225, 0.30)');
    glowGrad.addColorStop(0.65, 'rgba(148, 163, 184, 0.10)');
    glowGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
  }
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing outer ring for available (!) and ready-to-turn-in (green ?)
  if (!isSilver) {
    ctx.strokeStyle = isExclamation
      ? `rgba(254, 240, 138, ${(0.3 + wave * 0.45).toFixed(3)})`
      : `rgba(167, 243, 208, ${(0.35 + wave * 0.5).toFixed(3)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5.4 + wave * 2.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp dark pixel outline pass (1px halo around every lit pixel)
  ctx.fillStyle = '#09070B';
  for (let r = 0; r < rows; r++) {
    const line = grid[r];
    for (let c = 0; c < cols; c++) {
      if (line[c] === '0') continue;
      const x = startX + c * px;
      const y = startY + r * px;
      ctx.fillRect(x - 0.85, y - 0.85, px + 1.7, px + 1.7);
    }
  }

  // Primary & highlight fill pass
  const primaryHex = isExclamation ? '#FACC15' : isReady ? '#34D399' : '#CBD5E1';
  const highlightHex = isExclamation ? '#FEF9C3' : isReady ? '#ECFDF5' : '#F8FAFC';

  for (let r = 0; r < rows; r++) {
    const line = grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch === '0') continue;
      ctx.fillStyle = ch === '2' ? highlightHex : primaryHex;
      ctx.fillRect(startX + c * px, startY + r * px, px + 0.12, px + 0.12);
    }
  }

  // Subtle sparkle glints on pulsing gold ! and glowing green ?
  if (!isSilver && wave > 0.45) {
    const glintAlpha = ((wave - 0.45) / 0.55) * 0.9;
    ctx.fillStyle = isExclamation
      ? `rgba(254, 249, 195, ${glintAlpha.toFixed(3)})`
      : `rgba(209, 250, 229, ${glintAlpha.toFixed(3)})`;
    ctx.fillRect(centerX - 5.2, centerY - 4.4, 1.2, 1.2);
    ctx.fillRect(centerX + 4.2, centerY - 3.0, 1.1, 1.1);
  }

  ctx.restore();
}

