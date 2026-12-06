// Authentic 64-bit Pixel-Art Offscreen Buffer Engine
// Renders strictly onto integer pixel grids (Uint32Array ImageData) with zero anti-aliasing,
// Bayer 4x4 ordered dithering, multi-tone material ramps, weathered stone/metal/organic
// textures, pixel-crisp runes, vortexes, flames, braziers, and banners.

export interface PixelRamp {
  outline: string;
  deep: string;
  shadow: string;
  mid: string;
  light: string;
  highlight: string;
}

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

// 4x4 Bayer ordered dithering matrix normalized to [0..15]
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const colorCache = new Map<string, RGBA>();

export function parseHex(hex: string, alpha = 255): RGBA {
  const key = `${hex}:${alpha}`;
  const cached = colorCache.get(key);
  if (cached) return cached;
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const full =
    clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean;
  const num = parseInt(full, 16) || 0;
  const rgba: RGBA = {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    a: alpha,
  };
  colorCache.set(key, rgba);
  return rgba;
}

export function mixRgba(a: RGBA, b: RGBA, t: number): RGBA {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
    a: Math.round(a.a + (b.a - a.a) * k),
  };
}

export function hash2D(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x: number, y: number, scale: number, seed = 0): number {
  const sx = x / scale;
  const sy = y / scale;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const fx = sx - ix;
  const fy = sy - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function bayerThreshold(x: number, y: number): number {
  return (BAYER_4X4[(y & 3) >>> 0][(x & 3) >>> 0] + 0.5) / 16;
}

export function pickRampColor(ramp: PixelRamp, tone01: number, x: number, y: number): RGBA {
  const stops = [
    parseHex(ramp.deep),
    parseHex(ramp.shadow),
    parseHex(ramp.mid),
    parseHex(ramp.light),
    parseHex(ramp.highlight),
  ];
  const clamped = Math.max(0, Math.min(0.9999, tone01)) * (stops.length - 1);
  const idx = Math.floor(clamped);
  const frac = clamped - idx;
  const chosen = frac > bayerThreshold(x, y) ? Math.min(stops.length - 1, idx + 1) : idx;
  return stops[chosen];
}

export class PixelBuffer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  clear(): void {
    this.data.fill(0);
  }

  clone(): PixelBuffer {
    const copy = new PixelBuffer(this.width, this.height);
    copy.data.set(this.data);
    return copy;
  }

  setPx(x: number, y: number, c: RGBA): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height || c.a <= 0) return;
    const o = (iy * this.width + ix) * 4;
    if (c.a >= 255) {
      this.data[o] = c.r;
      this.data[o + 1] = c.g;
      this.data[o + 2] = c.b;
      this.data[o + 3] = 255;
      return;
    }
    const sa = c.a / 255;
    const da = this.data[o + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA <= 0) return;
    this.data[o] = Math.round((c.r * sa + this.data[o] * da * (1 - sa)) / outA);
    this.data[o + 1] = Math.round((c.g * sa + this.data[o + 1] * da * (1 - sa)) / outA);
    this.data[o + 2] = Math.round((c.b * sa + this.data[o + 2] * da * (1 - sa)) / outA);
    this.data[o + 3] = Math.round(outA * 255);
  }

  addGlowPx(x: number, y: number, c: RGBA, strength = 1, onlyOverOpaque = false): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const o = (iy * this.width + ix) * 4;
    const s = (c.a / 255) * strength;
    if (s <= 0) return;
    if (this.data[o + 3] === 0) {
      if (onlyOverOpaque) return;
      this.data[o] = c.r;
      this.data[o + 1] = c.g;
      this.data[o + 2] = c.b;
      this.data[o + 3] = Math.min(255, Math.round(255 * s));
      return;
    }
    this.data[o] = Math.min(255, Math.round(this.data[o] + c.r * s));
    this.data[o + 1] = Math.min(255, Math.round(this.data[o + 1] + c.g * s));
    this.data[o + 2] = Math.min(255, Math.round(this.data[o + 2] + c.b * s));
    this.data[o + 3] = Math.min(255, Math.max(this.data[o + 3], Math.round(255 * s)));
  }

  hasAlpha(x: number, y: number): boolean {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return false;
    return this.data[(iy * this.width + ix) * 4 + 3] > 20;
  }

  fillRect(x: number, y: number, w: number, h: number, hex: string, alpha = 255): void {
    const c = parseHex(hex, alpha);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.setPx(px, py, c);
      }
    }
  }

  ditherGradientRect(
    x: number,
    y: number,
    w: number,
    h: number,
    hexStops: string[],
    vertical = true
  ): void {
    const stops = hexStops.map((s) => parseHex(s));
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    const span = Math.max(1, vertical ? y1 - y0 - 1 : x1 - x0 - 1);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const t = (vertical ? py - y0 : px - x0) / span;
        const scaled = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
        const i = Math.floor(scaled);
        const frac = scaled - i;
        const c = frac > bayerThreshold(px, py) ? stops[Math.min(stops.length - 1, i + 1)] : stops[i];
        this.setPx(px, py, c);
      }
    }
  }

  drawLine(x0: number, y0: number, x1: number, y1: number, hex: string, alpha = 255, thickness = 1): void {
    const c = parseHex(hex, alpha);
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const r = Math.floor(thickness / 2);
    while (true) {
      if (thickness <= 1) {
        this.setPx(ix0, iy0, c);
      } else {
        for (let oy = -r; oy <= r; oy++) {
          for (let ox = -r; ox <= r; ox++) {
            this.setPx(ix0 + ox, iy0 + oy, c);
          }
        }
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    pixelFn: (x: number, y: number, nx: number, ny: number, dist: number) => RGBA | null
  ): void {
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        const dist = Math.hypot(nx, ny);
        if (dist <= 1) {
          const c = pixelFn(x, y, nx, ny, dist);
          if (c) this.setPx(x, y, c);
        }
      }
    }
  }

  drawGlowDisc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    hex: string,
    maxAlpha = 0.55,
    onlyOverOpaque = false
  ): void {
    const base = parseHex(hex);
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot((x - cx) / Math.max(1, rx), (y - cy) / Math.max(1, ry));
        if (d >= 1) continue;
        const falloff = (1 - d) * (1 - d) * maxAlpha;
        // Dithered pixel glow bands for authentic 64-bit crispness
        if (falloff > bayerThreshold(x, y) * 0.25) {
          this.addGlowPx(x, y, { r: base.r, g: base.g, b: base.b, a: 255 }, falloff, onlyOverOpaque);
        }
      }
    }
  }

  fillPolygon(
    pts: ReadonlyArray<[number, number]>,
    pixelFn: (x: number, y: number, minX: number, minY: number, maxX: number, maxY: number) => RGBA | null,
    outlineHex?: string
  ): void {
    if (pts.length < 3) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.height - 1, Math.ceil(maxY));

    for (let y = yStart; y <= yEnd; y++) {
      const scanY = y + 0.5;
      const nodes: number[] = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi < scanY && yj >= scanY) || (yj < scanY && yi >= scanY)) {
          nodes.push(xi + ((scanY - yi) / (yj - yi)) * (xj - xi));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const xStart = Math.max(0, Math.floor(nodes[k]));
        const xEnd = Math.min(this.width - 1, Math.ceil(nodes[k + 1]));
        for (let x = xStart; x <= xEnd; x++) {
          const c = pixelFn(x, y, minX, minY, maxX, maxY);
          if (c) this.setPx(x, y, c);
        }
      }
    }

    if (outlineHex) {
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        this.drawLine(x0, y0, x1, y1, outlineHex, 255, 1);
      }
    }
  }

  /**
   * Draws a weathered architectural block / stone / metal / wood polygon with
   * directional lighting, value-noise grain, optional carved cracks, bevel highlights,
   * and optional rim lighting from a central portal/throne glow.
   */
  drawMaterialPoly(
    pts: ReadonlyArray<[number, number]>,
    ramp: PixelRamp,
    opts?: {
      seed?: number;
      lightDirX?: number;
      lightDirY?: number;
      grainScale?: number;
      grainAmp?: number;
      cracks?: boolean;
      bevelTop?: boolean;
      rimHex?: string;
      rimSide?: 'left' | 'right' | 'bottom' | 'center';
      mossHex?: string;
      mossDarkHex?: string;
      mossAmount?: number;
      brickRows?: number;
      fluteCols?: number;
    }
  ): void {
    const seed = opts?.seed ?? 17;
    const lx = opts?.lightDirX ?? -0.55;
    const ly = opts?.lightDirY ?? -0.65;
    const grainScale = opts?.grainScale ?? 4.5;
    const grainAmp = opts?.grainAmp ?? 0.28;
    const rimColor = opts?.rimHex ? parseHex(opts.rimHex) : null;
    const mossLight = opts?.mossHex ? parseHex(opts.mossHex) : null;
    const mossDark = opts?.mossDarkHex ? parseHex(opts.mossDarkHex) : null;
    const mossAmount = opts?.mossAmount ?? 0;

    this.fillPolygon(
      pts,
      (x, y, minX, minY, maxX, maxY) => {
        const w = Math.max(1, maxX - minX);
        const h = Math.max(1, maxY - minY);
        const u = (x - minX) / w;
        const v = (y - minY) / h;

        // Directional shading across the block face
        let tone = 0.46 + (0.5 - u) * -lx * 0.65 + (0.5 - v) * -ly * 0.55;

        // Multi-octave stone/metal/wood grain
        const n1 = valueNoise2D(x, y, grainScale, seed) - 0.5;
        const n2 = valueNoise2D(x, y, grainScale * 0.45, seed + 31) - 0.5;
        tone += (n1 * 0.68 + n2 * 0.32) * grainAmp;

        // Optional brick masonry courses
        if (opts?.brickRows && opts.brickRows > 0) {
          const rowH = Math.max(4, Math.round(h / opts.brickRows));
          const rowIdx = Math.floor((y - minY) / rowH);
          const inRowY = (y - minY) % rowH;
          const brickW = Math.max(6, Math.round(rowH * 1.9));
          const offsetX = (rowIdx % 2) * Math.floor(brickW / 2);
          const inBrickX = (x - minX + offsetX) % brickW;
          if (inRowY === 0 || inBrickX === 0) {
            tone -= 0.34;
          } else if (inRowY === 1 || inBrickX === 1) {
            tone += 0.14;
          }
        }

        // Optional classical fluted column grooves
        if (opts?.fluteCols && opts.fluteCols > 0) {
          const groove = Math.sin(u * Math.PI * opts.fluteCols * 2);
          tone += groove * 0.16;
        }

        // Optional weathered cracks
        if (opts?.cracks) {
          const cNoise = Math.abs(valueNoise2D(x * 1.15, y * 0.7, 5.2, seed + 97) - 0.5);
          if (cNoise < 0.032) {
            tone -= 0.42;
          } else if (cNoise < 0.055) {
            tone += 0.1;
          }
        }

        // Top bevel specular ridge
        if (opts?.bevelTop && y - minY <= 2) {
          tone += 0.28;
        }

        // Rim light near glowing core
        if (rimColor) {
          let rimAmt = 0;
          if (opts?.rimSide === 'right' && maxX - x <= 2) rimAmt = (3 - (maxX - x)) / 3;
          else if (opts?.rimSide === 'left' && x - minX <= 2) rimAmt = (3 - (x - minX)) / 3;
          else if (opts?.rimSide === 'bottom' && maxY - y <= 2) rimAmt = (3 - (maxY - y)) / 3;
          else if (opts?.rimSide === 'center' && (x - minX <= 1 || maxX - x <= 1 || maxY - y <= 1)) {
            rimAmt = 0.65;
          }
          if (rimAmt > 0) {
            const base = pickRampColor(ramp, tone, x, y);
            return mixRgba(base, rimColor, rimAmt * 0.62);
          }
        }

        // Organic hanging moss / lichen in upper crevices
        if (mossLight && mossDark && mossAmount > 0) {
          const mNoise = valueNoise2D(x, y * 1.15, 3.6, seed + 211);
          const topBias = Math.max(0, 1 - v * 2.1);
          const crevBias = opts?.cracks
            ? Math.abs(valueNoise2D(x * 1.15, y * 0.7, 5.2, seed + 97) - 0.5) < 0.07
              ? 0.25
              : 0
            : 0;
          if (mNoise + topBias * 0.36 + crevBias > 1.0 - mossAmount) {
            return mNoise > 0.58 ? mossLight : mossDark;
          }
        }

        return pickRampColor(ramp, tone, x, y);
      },
      ramp.outline
    );
  }

  /**
   * Renders an authentic multi-band 64-bit swirling pixel portal vortex with Bayer
   * dithering, spiraling energy ribbons, inner specular core, and floating pixel sparks.
   */
  drawPixelVortex(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    palette: {
      voidHex: string;
      outerHex: string;
      midHex: string;
      brightHex: string;
      coreHex: string;
      sparkHex: string;
    },
    frame: number
  ): void {
    const cVoid = parseHex(palette.voidHex);
    const cOuter = parseHex(palette.outerHex);
    const cMid = parseHex(palette.midHex);
    const cBright = parseHex(palette.brightHex);
    const cCore = parseHex(palette.coreHex);
    const cSpark = parseHex(palette.sparkHex);
    const angleShift = (frame * Math.PI) / 2;

    this.fillEllipse(cx, cy, rx, ry, (x, y, nx, ny, dist) => {
      const ang = Math.atan2(ny, nx);
      const swirl = Math.sin(ang * 3 - dist * 7.2 + angleShift) * 0.5 + 0.5;
      const swirl2 = Math.cos(ang * 2 + dist * 5.0 - angleShift * 0.7) * 0.5 + 0.5;
      const energy = (1 - dist) * 0.72 + swirl * 0.24 + swirl2 * 0.14;

      // Crisp dark rim
      if (dist > 0.93) return cVoid;

      const stops = [cVoid, cOuter, cMid, cBright, cCore];
      const scaled = Math.max(0, Math.min(0.9999, energy)) * (stops.length - 1);
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      const chosen = frac > bayerThreshold(x, y) ? Math.min(stops.length - 1, idx + 1) : idx;
      return stops[chosen];
    });

    // Crisp pixel energy sparks orbiting inside vortex
    for (let i = 0; i < 10; i++) {
      const a = angleShift * 0.65 + i * 0.68;
      const rad = 0.24 + ((i * 23) % 58) / 100;
      const sx = Math.round(cx + Math.cos(a) * rx * rad);
      const sy = Math.round(cy + Math.sin(a * 1.15) * ry * rad);
      this.setPx(sx, sy, i % 3 === 0 ? cCore : cSpark);
      if (i % 3 === 0) {
        this.setPx(sx + 1, sy, cSpark);
        this.setPx(sx, sy - 1, cSpark);
      }
    }
  }

  /**
   * Draws a multi-frame pixel-art flame (for torches, braziers, solstice fires, cauldrons)
   * plus a dithered pixel glow halo.
   */
  drawPixelFlame(
    cx: number,
    baseY: number,
    radius: number,
    height: number,
    colors: { outer: string; mid: string; core: string },
    frame: number,
    seed = 0,
    onlyGlowOverOpaque = false
  ): void {
    const cOuter = parseHex(colors.outer);
    const cMid = parseHex(colors.mid);
    const cCore = parseHex(colors.core);
    const sway = Math.round(Math.sin(frame * 1.57 + seed) * 1.4);

    // Subtle warm/elemental pixel light halo (clamped to solid surfaces on transparent sprites)
    this.drawGlowDisc(
      cx,
      baseY - height * 0.45,
      radius * 3.4,
      height * 1.7,
      colors.outer,
      0.36,
      onlyGlowOverOpaque
    );

    for (let dy = 0; dy <= height; dy++) {
      const t = dy / Math.max(1, height); // 0 at base, 1 at tip
      const halfW = Math.max(0, Math.round(radius * (1 - t * 0.85) + (t < 0.25 ? 1 : 0)));
      const tongueShift = Math.round(sway * t * 1.3 + (hash2D(dy, frame, seed) - 0.5) * 1.2);
      const py = Math.round(baseY - dy);
      for (let dx = -halfW; dx <= halfW; dx++) {
        const px = Math.round(cx + dx + tongueShift);
        const edgeDist = Math.abs(dx) / Math.max(1, halfW);
        if (t < 0.42 && edgeDist < 0.45) {
          this.setPx(px, py, cCore);
        } else if (t < 0.72 && edgeDist < 0.75) {
          this.setPx(px, py, cMid);
        } else {
          this.setPx(px, py, cOuter);
        }
      }
    }
    // Floating detached spark pixel
    const sparkY = Math.round(baseY - height - 2 - ((frame + seed) % 3));
    const sparkX = Math.round(cx + sway + ((frame + seed) % 2 === 0 ? -1 : 1));
    this.setPx(sparkX, sparkY, cCore);
  }

  /**
   * Draws a 7x7 crisp pixel rune glyph (glowing carved sigil) centered at (cx, cy).
   */
  drawPixelRune(
    cx: number,
    cy: number,
    kind: 'triskele' | 'futhark' | 'ankh' | 'star' | 'trident' | 'sun' | 'crown' | 'fang',
    glowHex: string,
    coreHex: string
  ): void {
    const patterns: Record<typeof kind, string[]> = {
      triskele: [
        '..XXX..',
        '.X...X.',
        'X.XXX.X',
        'X.X.X.X',
        'X.XXX..',
        '.X...X.',
        '..XXX..',
      ],
      futhark: [
        '..X.X..',
        '..XX...',
        '..X.X..',
        '..XX...',
        '..X.X..',
        '..X....',
        '..X....',
      ],
      ankh: [
        '..XXX..',
        '.X...X.',
        '..XXX..',
        'XXXXXXX',
        '...X...',
        '...X...',
        '...X...',
      ],
      star: [
        '...X...',
        '..XXX..',
        'XXXXXXX',
        '.XXXXX.',
        '..XXX..',
        '.X...X.',
        'X.....X',
      ],
      trident: [
        'X..X..X',
        'X..X..X',
        'X..X..X',
        'XXXXXXX',
        '...X...',
        '...X...',
        '...X...',
      ],
      sun: [
        '...X...',
        '.X.X.X.',
        '..XXX..',
        'XXX.XXX',
        '..XXX..',
        '.X.X.X.',
        '...X...',
      ],
      crown: [
        'X..X..X',
        'XX.X.XX',
        'XXXXXXX',
        'XXXXXXX',
        '.XXXXX.',
        '..XXX..',
        '.......',
      ],
      fang: [
        'X.....X',
        'XX...XX',
        '.XX.XX.',
        '..XXX..',
        '..XXX..',
        '...X...',
        '...X...',
      ],
    };
    const rows = patterns[kind];
    const cGlow = parseHex(glowHex, 150);
    const cCore = parseHex(coreHex, 255);
    const x0 = Math.round(cx - 3);
    const y0 = Math.round(cy - 3);
    // 1px outer glow halo
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c] === 'X') {
          this.addGlowPx(x0 + c - 1, y0 + r, cGlow, 0.5);
          this.addGlowPx(x0 + c + 1, y0 + r, cGlow, 0.5);
          this.addGlowPx(x0 + c, y0 + r - 1, cGlow, 0.5);
          this.addGlowPx(x0 + c, y0 + r + 1, cGlow, 0.5);
        }
      }
    }
    // Crisp bright pixel core
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c] === 'X') {
          this.setPx(x0 + c, y0 + r, cCore);
        }
      }
    }
  }

  /**
   * Enforces strict 1-bit transparency (alpha < threshold -> 0, >= threshold -> 255),
   * strips near-white exterior fringe, and draws a crisp 1px dark ink pixel border
   * matching our 64-bit player character sprite standard.
   */
  finalizeCrispSpriteSilhouette(outlineHex = '#11131B', alphaThreshold = 200): void {
    const w = this.width;
    const h = this.height;
    const d = this.data;

    // 1. Hard 1-bit alpha snap eliminating all soft translucent edge halos
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < alphaThreshold) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
      } else {
        d[i + 3] = 255;
      }
    }

    // 2. Snapshot opaque mask and paint crisp 1px dark ink outline on exterior transparent neighbors
    const opaque = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      opaque[i] = d[i * 4 + 3] === 255 ? 1 : 0;
    }

    const outline = parseHex(outlineHex, 255);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (opaque[idx]) continue;

        // Check 4-connected opaque neighbors; add dark ink pixel unless neighbor is already near-black
        const nIdx =
          opaque[idx - 1]
            ? idx - 1
            : opaque[idx + 1]
              ? idx + 1
              : opaque[idx - w]
                ? idx - w
                : opaque[idx + w]
                  ? idx + w
                  : -1;
        if (nIdx >= 0) {
          const no = nIdx * 4;
          const lum = (d[no] + d[no + 1] + d[no + 2]) / 3;
          // Ensure every exposed silhouette pixel has a crisp dark ink boundary
          if (lum > 34) {
            const o = idx * 4;
            d[o] = outline.r;
            d[o + 1] = outline.g;
            d[o + 2] = outline.b;
            d[o + 3] = 255;
          }
        }
      }
    }
  }

  /**
   * Renders this integer pixel buffer onto a target Canvas2D context cleanly.
   */
  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      const img = ctx.createImageData(this.width, this.height);
      img.data.set(this.data);
      ctx.putImageData(img, 0, 0);
    }
    return canvas;
  }

  blitToContext(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
    const img = ctx.createImageData(this.width, this.height);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
  }
}

export function makeRamp(
  outline: string,
  deep: string,
  shadow: string,
  mid: string,
  light: string,
  highlight: string
): PixelRamp {
  return { outline, deep, shadow, mid, light, highlight };
}
