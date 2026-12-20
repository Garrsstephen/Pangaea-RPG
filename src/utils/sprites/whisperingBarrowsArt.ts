// 64-Bit Pixel-Art Renderer for United Kingdom's Standard Dungeon: "The Whispering Barrows"
// 1. 128x128 Overland Dungeon Node: Moss-covered earthen barrow-mounds, carved Celtic knotwork
//    stone entrance, twilight mist, gnarled hawthorn roots, and flickering pale-blue will-o'-the-wisps.
// 2. 320x180 Subterranean Combat Backdrop: Damp stone burial chamber with engraved Celtic pillars,
//    mossy flagstones, arched burial alcoves, hanging roots, and spectral blue wisp-braziers.

import {
  PixelBuffer,
  bayerThreshold,
  hash2D,
  makeRamp,
  parseHex,
  pickRampColor,
  valueNoise2D,
} from './pixelArt64Engine';

const BARROW_NODE_PX = 128;
const BARROW_SCENE_W = 320;
const BARROW_SCENE_H = 180;

const barrowNodeCache = new Map<number, HTMLCanvasElement>();
let barrowSceneBaseCache: PixelBuffer | null = null;

// ============================================================================
// 1. OVERLAND DUNGEON NODE (128x128, 4-frame flickering will-o'-the-wisps)
// ============================================================================
function paintWhisperingBarrowsNode(frame: number): PixelBuffer {
  const buf = new PixelBuffer(BARROW_NODE_PX, BARROW_NODE_PX);

  const turf = makeRamp('#06110D', '#0F251B', '#1B3D2C', '#2B5B40', '#48825D', '#7AB58A');
  const earth = makeRamp('#0A0806', '#1E1611', '#38291F', '#574031', '#7A5B47', '#A6836B');
  const stone = makeRamp('#080C12', '#1B2430', '#313E4E', '#516275', '#7B90A6', '#B4C7D9');
  const root = makeRamp('#0A0605', '#21140E', '#3D2419', '#5E3928', '#85563E', '#B07B5F');

  // 1. Grounded crisp Bayer-dithered shadow & sprawling twilight Salisbury turf base
  buf.fillEllipse(64, 108, 56, 15, (x, y, _nx, _ny, dist) => {
    if (dist > 0.9 && (x + y) % 2 !== 0) return null;
    return parseHex('#04080C', 255);
  });
  buf.fillEllipse(64, 104, 54, 15, (x, y, _nx, ny, dist) => {
    const n = valueNoise2D(x, y, 4.5, 41) - 0.5;
    return pickRampColor(turf, 0.55 - ny * 0.4 - dist * 0.25 + n * 0.35, x, y);
  });

  // 2. Twin flanking earthen barrow-mounds (layered silhouettes for rich depth)
  buf.fillEllipse(30, 88, 24, 20, (x, y, nx, ny, dist) => {
    if (ny > 0.72) return null;
    const n = valueNoise2D(x, y, 4, 42) - 0.5;
    const tone = 0.52 - nx * 0.2 - ny * 0.45 - dist * 0.2 + n * 0.32;
    return ny > 0.25 ? pickRampColor(earth, tone, x, y) : pickRampColor(turf, tone + 0.08, x, y);
  });
  buf.fillEllipse(98, 88, 24, 20, (x, y, nx, ny, dist) => {
    if (ny > 0.72) return null;
    const n = valueNoise2D(x, y, 4, 43) - 0.5;
    const tone = 0.52 - nx * 0.2 - ny * 0.45 - dist * 0.2 + n * 0.32;
    return ny > 0.25 ? pickRampColor(earth, tone, x, y) : pickRampColor(turf, tone + 0.08, x, y);
  });

  // 3. Central towering moss-draped earthen burial mound
  buf.fillEllipse(64, 76, 44, 38, (x, y, nx, ny, dist) => {
    if (ny > 0.76) return null;
    if (dist > 0.94) return parseHex('#06110D');
    const n = valueNoise2D(x, y, 4.8, 44) - 0.5;
    const tone = 0.55 - nx * 0.25 - ny * 0.45 + n * 0.36;
    // Lower skirt transitions into mossy soil, upper dome lush mossy turf
    if (ny > 0.32 && n < 0.05) {
      return pickRampColor(earth, tone, x, y);
    }
    return pickRampColor(turf, tone, x, y);
  });

  // Small weathered Celtic standing marker stones perched on top of the barrow crest
  buf.drawMaterialPoly([[51, 44], [52, 29], [57, 27], [60, 44]], stone, {
    seed: 45, cracks: true, mossHex: '#3A9455', mossDarkHex: '#18472A', mossAmount: 0.45,
  });
  buf.drawMaterialPoly([[68, 44], [70, 31], [75, 29], [77, 44]], stone, {
    seed: 46, cracks: true, mossHex: '#3A9455', mossDarkHex: '#18472A', mossAmount: 0.45,
  });

  // 4. Deep sunken burial doorway opening with eerie pale-blue barrow glow
  buf.fillPolygon(
    [[46, 102], [48, 66], [64, 60], [80, 66], [82, 102]],
    (x, y) => {
      const d = Math.hypot((x - 64) / 20, (y - 84) / 24);
      const glow = Math.max(0, 1 - d * 1.15);
      if (glow > 0.55 && bayerThreshold(x, y) < glow) return parseHex('#1D4E6B');
      if (glow > 0.25 && bayerThreshold(x, y) < glow) return parseHex('#0E283D');
      return parseHex('#050A12');
    },
    '#04070C'
  );
  buf.drawGlowDisc(64, 84, 18, 20, '#38BDF8', 0.36, true);

  // Sunken mossy flagstone threshold steps descending into the barrow
  for (let s = 0; s < 3; s++) {
    const sy = 95 + s * 4;
    const sw = 30 + s * 6;
    buf.drawMaterialPoly(
      [[64 - sw / 2, sy + 4], [64 - sw / 2 + 2, sy], [64 + sw / 2 - 2, sy], [64 + sw / 2, sy + 4]],
      stone,
      { seed: 50 + s, cracks: true, mossHex: '#2E7D4A', mossDarkHex: '#144226', mossAmount: 0.25 }
    );
  }

  // 5. Carved Celtic knotwork granite jambs & arched lintel framing the barrow mouth
  buf.drawMaterialPoly([[35, 102], [36, 62], [48, 62], [48, 102]], stone, {
    seed: 55, cracks: true, mossHex: '#3F965A', mossDarkHex: '#174A2A', mossAmount: 0.35, rimHex: '#7DD3FC', rimSide: 'right',
  });
  buf.drawMaterialPoly([[80, 102], [80, 62], [92, 62], [93, 102]], stone, {
    seed: 56, cracks: true, mossHex: '#3F965A', mossDarkHex: '#174A2A', mossAmount: 0.35, rimHex: '#7DD3FC', rimSide: 'left',
  });
  buf.drawMaterialPoly([[31, 64], [35, 51], [64, 46], [93, 51], [97, 64], [83, 66], [64, 59], [45, 66]], stone, {
    seed: 57, cracks: true, bevelTop: true, mossHex: '#4ADE80', mossDarkHex: '#166534', mossAmount: 0.42, rimHex: '#BAE6FD', rimSide: 'bottom',
  });

  // Glowing carved Celtic knotwork spirals on jambs & lintel
  const runeCol = frame % 2 === 0 ? '#BAE6FD' : '#7DD3FC';
  buf.drawPixelRune(64, 54, 'triskele', '#38BDF8', runeCol);
  buf.drawPixelRune(41, 76, 'futhark', '#38BDF8', runeCol);
  buf.drawPixelRune(86, 76, 'futhark', '#38BDF8', runeCol);

  // 6. Gnarled hawthorn roots & twisted branches draping over the barrow arch
  const rootPaths: ReadonlyArray<ReadonlyArray<[number, number]>> = [
    [[26, 48], [32, 54], [36, 65], [33, 78], [28, 92]],
    [[102, 48], [96, 54], [92, 65], [95, 78], [100, 92]],
    [[44, 45], [50, 52], [48, 60]],
    [[84, 45], [78, 52], [80, 60]],
  ];
  for (const path of rootPaths) {
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i];
      const [x1, y1] = path[i + 1];
      buf.drawLine(x0, y0, x1, y1, root.outline, 255, 3);
      buf.drawLine(x0, y0, x1, y1, root.mid, 255, 1);
      buf.drawLine(x0, y0 - 1, x1, y1 - 1, root.light, 255, 1);
    }
  }

  // 7. Flickering pale-blue will-o'-the-wisps orbiting the barrow entrance
  const wispOffsets: ReadonlyArray<[number, number, number]> = [
    [25, 76, 0],
    [103, 72, 1],
    [56, 77, 2],
    [73, 83, 3],
    [64, 40, 1],
  ];
  for (const [wx, wy, seed] of wispOffsets) {
    const dx = Math.round(Math.sin((frame + seed) * 1.57) * 2);
    const dy = Math.round(Math.cos((frame + seed) * 1.57) * 2);
    buf.drawPixelFlame(
      wx + dx,
      wy + dy,
      2,
      5,
      { outer: '#0284C7', mid: '#7DD3FC', core: '#F0F9FF' },
      frame,
      seed,
      true
    );
  }

  // 8. Crisp Bayer-dithered twilight barrow mist flecks strictly over the solid turf base
  for (let m = 0; m < 12; m++) {
    const mx = 18 + ((m * 13 + frame * 4) % 92);
    const my = 100 + (m % 4) * 3;
    for (let dx = 0; dx < 7; dx += 2) {
      if (buf.hasAlpha(mx + dx, my)) {
        buf.setPx(mx + dx, my, parseHex(dx === 2 || dx === 4 ? '#7DD3FC' : '#38BDF8', 255));
      }
    }
  }

  // Enforce 1-bit transparency & 1px dark ink pixel border matching player sprites
  buf.finalizeCrispSpriteSilhouette('#0E1018', 200);

  return buf;
}

export function getWhisperingBarrowsNodeCanvas(flamePhase: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const frame = ((flamePhase | 0) % 4 + 4) % 4;
  const cached = barrowNodeCache.get(frame);
  if (cached) return cached;
  const canvas = paintWhisperingBarrowsNode(frame).toCanvas();
  barrowNodeCache.set(frame, canvas);
  return canvas;
}

// ============================================================================
// 2. SUBTERRANEAN BURIAL CHAMBER COMBAT BACKDROP (320x180, 64-bit pixel art)
// Damp stone burial chamber, engraved Celtic pillars, mossy flagstones,
// burial alcoves, gnarled ceiling roots, and flickering spectral blue wisp-braziers.
// ============================================================================
function buildWhisperingBarrowsBaseScene(): PixelBuffer {
  if (barrowSceneBaseCache) return barrowSceneBaseCache;
  const buf = new PixelBuffer(BARROW_SCENE_W, BARROW_SCENE_H);

  const chamberBg = makeRamp('#04080E', '#09131F', '#112233', '#1B344A', '#2B4E69', '#4A7A9C');
  const stone = makeRamp('#060A10', '#16202B', '#283645', '#425568', '#687E94', '#9EB5C9');
  const flagstone = makeRamp('#05090E', '#121C24', '#1F2F3B', '#334857', '#526D7D', '#7FA0B3');
  const root = makeRamp('#090605', '#1F140E', '#382419', '#573928', '#7A543E', '#A3775E');

  // 1. Vaulted subterranean twilight chamber backdrop
  buf.ditherGradientRect(0, 0, BARROW_SCENE_W, 118, ['#04080F', '#08131E', '#102230', '#162D3B']);

  // Recessed stone masonry chamber wall courses with damp cracks
  buf.drawMaterialPoly(
    [[0, 116], [0, 14], [320, 14], [320, 116]],
    chamberBg,
    { seed: 701, brickRows: 10, cracks: true, mossHex: '#266941', mossDarkHex: '#103621', mossAmount: 0.24 }
  );

  // Recessed dark burial alcoves & central Celtic altar archway
  for (const ax of [58, 160, 262]) {
    const w = ax === 160 ? 52 : 34;
    const h = ax === 160 ? 74 : 56;
    const topY = 114 - h;
    buf.fillPolygon(
      [
        [ax - w / 2, 115],
        [ax - w / 2, topY + 14],
        [ax, topY],
        [ax + w / 2, topY + 14],
        [ax + w / 2, 115],
      ],
      (x, y) => {
        const d = Math.hypot((x - ax) / (w * 0.6), (y - (topY + h * 0.55)) / (h * 0.55));
        if (d < 0.55 && bayerThreshold(x, y) < 0.55 - d) return parseHex('#14394F');
        return parseHex('#050A12');
      },
      '#04070C'
    );
    // Arch voussoir rim with top specular bevel
    buf.drawLine(ax - w / 2, topY + 14, ax, topY, '#5E748A', 255, 2);
    buf.drawLine(ax, topY, ax + w / 2, topY + 14, '#5E748A', 255, 2);
    buf.drawLine(ax - w / 2 + 1, topY + 13, ax, topY - 1, '#9EB5C9', 255, 1);

    // Side burial alcoves: carved Celtic funerary urns, ossuary skulls & ritual stone shelf
    if (ax !== 160) {
      buf.drawMaterialPoly(
        [[ax - 13, 114], [ax - 12, 102], [ax + 12, 102], [ax + 13, 114]],
        stone,
        { seed: 702 + ax, bevelTop: true, cracks: true }
      );
      // Funerary stone urn
      buf.drawMaterialPoly(
        [[ax - 7, 102], [ax - 9, 94], [ax - 6, 87], [ax - 2, 87], [ax + 1, 94], [ax - 1, 102]],
        stone,
        { seed: 703 + ax, bevelTop: true }
      );
      buf.fillRect(ax - 7, 93, 6, 1, '#38BDF8');
      // Ancient bleached barrow skull beside urn
      buf.fillRect(ax + 3, 94, 6, 6, '#CBD5E1');
      buf.fillRect(ax + 4, 93, 4, 1, '#F1F5F9');
      buf.fillRect(ax + 4, 100, 4, 2, '#94A3B8');
      buf.setPx(ax + 4, 96, parseHex('#04080F'));
      buf.setPx(ax + 7, 96, parseHex('#04080F'));
      buf.setPx(ax + 4, 96, parseHex('#38BDF8'));
      buf.setPx(ax + 7, 96, parseHex('#38BDF8'));
    }
  }
  // Central engraved Celtic triskele stele inside main burial alcove
  buf.drawMaterialPoly([[148, 112], [150, 62], [160, 56], [170, 62], [172, 112]], stone, {
    seed: 705, cracks: true, bevelTop: true, mossHex: '#348752', mossDarkHex: '#154226', mossAmount: 0.35,
  });
  buf.drawPixelRune(160, 74, 'triskele', '#38BDF8', '#BAE6FD');
  buf.drawPixelRune(160, 92, 'futhark', '#38BDF8', '#7DD3FC');

  // 2. Vaulted earthen ceiling with hanging gnarled hawthorn roots
  buf.drawMaterialPoly(
    [[0, 0], [320, 0], [320, 22], [250, 14], [160, 26], [70, 14], [0, 22]],
    root,
    { seed: 706, cracks: true, mossHex: '#2C7547', mossDarkHex: '#123820', mossAmount: 0.4 }
  );
  for (const [rx, rlen] of [[32, 34], [94, 24], [134, 18], [186, 20], [228, 26], [286, 36]] as const) {
    let cx: number = rx;
    for (let dy = 0; dy < rlen; dy += 4) {
      const nx = cx + Math.round((hash2D(rx, dy, 9) - 0.5) * 4);
      buf.drawLine(cx, 12 + dy, nx, 16 + dy, '#2B1910', 255, 2);
      buf.drawLine(cx, 12 + dy, nx, 16 + dy, '#5E3928', 255, 1);
      cx = nx;
    }
  }

  // 3. Four heavy engraved Celtic stone pillars framing the chamber
  const pillarXs = [14, 96, 202, 284];
  pillarXs.forEach((px, idx) => {
    const pw = idx === 0 || idx === 3 ? 24 : 20;
    const topY = idx === 0 || idx === 3 ? 10 : 20;
    const botY = idx === 0 || idx === 3 ? 132 : 118;
    buf.drawMaterialPoly(
      [[px, botY], [px + 1, topY], [px + pw - 1, topY], [px + pw, botY]],
      stone,
      {
        seed: 710 + idx,
        brickRows: 6,
        cracks: true,
        mossHex: '#3B9158',
        mossDarkHex: '#154226',
        mossAmount: 0.34,
        rimHex: '#38BDF8',
        rimSide: idx < 2 ? 'right' : 'left',
      }
    );
    // Capital & plinth caps
    buf.drawMaterialPoly([[px - 3, topY + 6], [px - 3, topY], [px + pw + 3, topY], [px + pw + 3, topY + 6]], stone, {
      seed: 720 + idx, bevelTop: true,
    });
    buf.drawMaterialPoly([[px - 3, botY], [px - 3, botY - 7], [px + pw + 3, botY - 7], [px + pw + 3, botY]], stone, {
      seed: 725 + idx, bevelTop: true,
    });
    // Glowing carved Celtic runes down the pillar shaft
    buf.drawPixelRune(px + Math.floor(pw / 2), topY + 26, 'futhark', '#38BDF8', '#BAE6FD');
    buf.drawPixelRune(px + Math.floor(pw / 2), topY + 52, 'triskele', '#38BDF8', '#7DD3FC');
  });

  // 4. Perspective damp mossy flagstone floor (y = 114..180)
  for (let y = 114; y < BARROW_SCENE_H; y++) {
    const depth = (y - 114) / (BARROW_SCENE_H - 114); // 0 far .. 1 near
    const rowStep = Math.max(4, Math.round(4 + depth * 10));
    const isRowJoint = (y - 114) % rowStep === 0;
    for (let x = 0; x < BARROW_SCENE_W; x++) {
      // Perspective vanishing lines toward center x=160
      const relX = (x - 160) / (0.35 + depth * 0.95);
      const colStep = 26;
      const rowIdx = Math.floor((y - 114) / 8);
      const isColJoint = Math.abs((Math.round(relX + rowIdx * 13) % colStep + colStep) % colStep) <= 1;

      const n = valueNoise2D(x, y, 5, 730) - 0.5;
      let tone = 0.25 + depth * 0.34 + n * 0.26;
      if (isRowJoint || isColJoint) tone -= 0.36;

      // Moss growing in damp flagstone crevices
      const mossN = valueNoise2D(x, y, 4.2, 735);
      if ((isRowJoint || isColJoint) && mossN > 0.45) {
        buf.setPx(x, y, parseHex(mossN > 0.65 ? '#2E7D4A' : '#144226'));
        continue;
      }
      // Wet puddle reflection streaks
      if (mossN < 0.26 && depth > 0.2 && depth < 0.8) {
        buf.setPx(x, y, parseHex(bayerThreshold(x, y) < 0.4 ? '#22536E' : '#122E42'));
        continue;
      }
      buf.setPx(x, y, pickRampColor(flagstone, tone, x, y));
    }
  }

  // 5. Four carved stone wisp-brazier pedestals (flames drawn live per frame)
  for (const [bx, by] of [[72, 118], [126, 114], [194, 114], [248, 118]] as const) {
    buf.drawMaterialPoly([[bx - 6, by + 6], [bx - 4, by - 12], [bx + 4, by - 12], [bx + 6, by + 6]], stone, {
      seed: 750 + bx, cracks: true,
    });
    buf.drawMaterialPoly([[bx - 8, by - 11], [bx - 6, by - 16], [bx + 6, by - 16], [bx + 8, by - 11]], stone, {
      seed: 760 + bx, bevelTop: true,
    });
  }

  // 6. Foreground framing mossy boulders in bottom corners
  buf.drawMaterialPoly([[0, 180], [0, 152], [22, 160], [36, 180]], stone, {
    seed: 770, cracks: true, mossHex: '#3B9158', mossDarkHex: '#154226', mossAmount: 0.5,
  });
  buf.drawMaterialPoly([[320, 180], [284, 180], [298, 160], [320, 152]], stone, {
    seed: 771, cracks: true, mossHex: '#3B9158', mossDarkHex: '#154226', mossAmount: 0.5,
  });

  barrowSceneBaseCache = buf;
  return buf;
}

export function renderWhisperingBarrowsBackdrop(
  ctx: CanvasRenderingContext2D,
  frameTick: number,
  reduceMotion = false
): void {
  const base = buildWhisperingBarrowsBaseScene();
  const frameBuf = base.clone();
  const animFrame = reduceMotion ? 0 : Math.floor(frameTick / 8) % 4;

  // Spectral blue wisp-brazier flames & dithered floor pools
  const braziers: ReadonlyArray<[number, number, number]> = [
    [72, 102, 1],
    [126, 98, 2],
    [194, 98, 3],
    [248, 102, 4],
  ];
  for (const [bx, by, seed] of braziers) {
    frameBuf.drawPixelFlame(
      bx,
      by,
      4,
      11,
      { outer: '#0284C7', mid: '#38BDF8', core: '#F0F9FF' },
      animFrame,
      seed
    );
    frameBuf.drawGlowDisc(bx, by + 22, 18, 7, '#38BDF8', 0.24);
  }

  // Drifting pale-blue will-o'-the-wisps across the burial chamber
  for (let w = 0; w < 10; w++) {
    const t = reduceMotion ? 0 : frameTick * 0.04;
    const wx = Math.round(((w * 37 + t * (w % 2 === 0 ? 5 : -4)) % BARROW_SCENE_W + BARROW_SCENE_W) % BARROW_SCENE_W);
    const wy = Math.round(34 + ((w * 29) % 82) + Math.sin(t + w) * 4);
    frameBuf.drawGlowDisc(wx, wy, 5, 5, '#38BDF8', 0.34);
    frameBuf.setPx(wx, wy, parseHex('#F0F9FF'));
    frameBuf.setPx(wx + 1, wy, parseHex('#7DD3FC'));
    frameBuf.setPx(wx, wy + 1, parseHex('#7DD3FC'));
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  frameBuf.blitToContext(ctx);
}

export const WHISPERING_BARROWS_DIMS = { width: BARROW_SCENE_W, height: BARROW_SCENE_H } as const;
