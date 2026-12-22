// 64-bit Pixel-Art Realm Portal Renderer (128x128 integer pixel grid)
// Covers ALL 17 Realms (Stonehenge flagship benchmark + Atlantis + all 15 remaining Outer Realms)
// Strictly rendered onto an offscreen integer PixelBuffer with multi-tone dithering,
// weathered textures, glowing carved runes, and 4-frame animated vortex cores.

import type { OuterRealmId } from '../../data/realmImmortalData';
import type { ThroneRealmId } from '../../data/realmThemes';
import {
  PixelBuffer,
  hash2D,
  makeRamp,
  parseHex,
  pickRampColor,
  valueNoise2D,
  type PixelRamp,
} from './pixelArt64Engine';

export type CustomRealmPortalId = ThroneRealmId;

export const CUSTOM_REALM_PORTAL_IDS = new Set<string>([
  'atlantis',
  'niflheim',
  'pale_bastion',
  'valhalla',
  'winter_dark',
  'astral_archive',
  'the_jade',
  'sanctum',
  'hell',
  'uluru',
  'overvoid',
  'caverns',
  'xibalba',
  'hunting_grounds',
  'stonehenge',
  'iron_wood',
  'marble_pantheon',
  'iceland',
  'eye_of_the_tempest',
  'solar_observatory',
]);

export function hasCustomRealmPortalSprite(
  realmId: string | undefined | null
): realmId is CustomRealmPortalId {
  return Boolean(realmId && CUSTOM_REALM_PORTAL_IDS.has(realmId));
}

const PORTAL_SPRITE_PX = 128;
const PORTAL_ANIM_FRAMES = 4;
const realmPortalCanvasCache = new Map<string, HTMLCanvasElement>();

// Shared pixel helpers for grounded bases, steps, mist, and stone rims
function drawPixelBaseMound(
  buf: PixelBuffer,
  cy: number,
  rx: number,
  ry: number,
  ramp: PixelRamp,
  seed: number,
  rimGlowHex?: string
) {
  buf.fillEllipse(64, cy + 3, rx + 2, ry + 1, (x, y, _nx, _ny, dist) => {
    if (dist > 0.92 && (x + y) % 2 !== 0) return null;
    return parseHex(ramp.outline, 255);
  });
  buf.fillEllipse(64, cy, rx, ry, (x, y, nx, ny, dist) => {
    const n = valueNoise2D(x, y, 4.2, seed) - 0.5;
    let tone = 0.58 - ny * 0.42 - dist * 0.25 + n * 0.34;
    if (Math.abs(nx) < 0.38 && ny < 0.25 && rimGlowHex) {
      tone += 0.22;
    }
    return pickRampColor(ramp, tone, x, y);
  });
  if (rimGlowHex) {
    buf.drawGlowDisc(64, cy - 3, rx * 0.55, ry * 0.65, rimGlowHex, 0.38, true);
  }
}

function drawSteppedStonePlinth(
  buf: PixelBuffer,
  topY: number,
  width: number,
  ramp: PixelRamp,
  seed: number,
  rimHex?: string
) {
  const half = Math.round(width / 2);
  // Bottom wide step
  buf.drawMaterialPoly(
    [
      [64 - half - 4, topY + 13],
      [64 - half - 2, topY + 6],
      [64 + half + 2, topY + 6],
      [64 + half + 4, topY + 13],
    ],
    ramp,
    { seed, brickRows: 2, bevelTop: true, cracks: true }
  );
  // Upper step
  buf.drawMaterialPoly(
    [
      [64 - half + 3, topY + 7],
      [64 - half + 5, topY],
      [64 + half - 5, topY],
      [64 + half - 3, topY + 7],
    ],
    ramp,
    { seed: seed + 13, brickRows: 1, bevelTop: true, rimHex, rimSide: 'center' }
  );
}

// ============================================================================
// FLAGSHIP 64-BIT PIXEL ART BENCHMARK: STONEHENGE
// Weathered sarsen megalithic trilithon circle, mossy crevices, glowing Celtic
// ley-line runes, sunken bluestone inner ring, misty Salisbury turf, cauldron,
// and a swirling emerald-gold solstice portal vortex.
// ============================================================================
function paintStonehengePortal(buf: PixelBuffer, frame: number) {
  const turfRamp = makeRamp('#07120C', '#0E2418', '#173A26', '#255B38', '#3E824E', '#74B878');
  const sarsenRamp = makeRamp('#090D12', '#1F2933', '#36434F', '#586773', '#8293A0', '#B6C6D1');
  const bluestoneRamp = makeRamp('#080C14', '#162436', '#253D57', '#3B5C7D', '#6289AD', '#9BC2E0');
  const bronzeRamp = makeRamp('#0C0805', '#2D1A0B', '#5C3414', '#9A5B22', '#D4923B', '#FDE047');

  // 1. Misty Salisbury grass mound + ambient solstice earth glow
  drawPixelBaseMound(buf, 106, 54, 15, turfRamp, 101, '#34D399');

  // Glowing emerald-gold ley-line circle etched into the Salisbury turf
  buf.fillEllipse(64, 104, 39, 9, (x, y, _nx, _ny, dist) => {
    if (dist > 0.84 && dist < 0.96) {
      return parseHex((x + y + frame) % 3 === 0 ? '#FDE047' : '#34D399', 210);
    }
    return null;
  });

  // 2. Background flanking outer sarsen trilithons (depth silhouettes)
  buf.drawMaterialPoly(
    [[11, 102], [10, 56], [19, 54], [21, 102]],
    sarsenRamp,
    { seed: 12, cracks: true, mossHex: '#2F7D4A', mossDarkHex: '#174227', mossAmount: 0.32 }
  );
  buf.drawMaterialPoly(
    [[107, 102], [109, 54], [118, 56], [117, 102]],
    sarsenRamp,
    { seed: 13, cracks: true, mossHex: '#2F7D4A', mossDarkHex: '#174227', mossAmount: 0.32 }
  );
  // Side lintel shoulders connecting to central arch
  buf.drawMaterialPoly(
    [[8, 57], [9, 48], [26, 46], [26, 55]],
    sarsenRamp,
    { seed: 14, bevelTop: true, mossHex: '#46A361', mossDarkHex: '#1E5231', mossAmount: 0.45 }
  );
  buf.drawMaterialPoly(
    [[102, 55], [102, 46], [119, 48], [120, 57]],
    sarsenRamp,
    { seed: 15, bevelTop: true, mossHex: '#46A361', mossDarkHex: '#1E5231', mossAmount: 0.45 }
  );

  // 3. Swirling emerald-gold solstice portal vortex inside the central trilithon
  buf.drawGlowDisc(64, 70, 34, 36, '#10B981', 0.42, true);
  buf.drawPixelVortex(
    64,
    70,
    24,
    31,
    {
      voidHex: '#041C14',
      outerHex: '#065F46',
      midHex: '#10B981',
      brightHex: '#6EE7B7',
      coreHex: '#FEF9C3',
      sparkHex: '#FACC15',
    },
    frame
  );

  // 4. Sunken bluestone inner ring peeking around the vortex base
  const bluestones: ReadonlyArray<[number, number, number, number]> = [
    [35, 97, 8, 16],
    [85, 97, 8, 16],
    [45, 103, 7, 12],
    [76, 103, 7, 12],
  ];
  bluestones.forEach(([bx, by, bw, bh], i) => {
    buf.drawMaterialPoly(
      [
        [bx, by],
        [bx + 1, by - bh + 2],
        [bx + Math.floor(bw / 2), by - bh],
        [bx + bw - 1, by - bh + 2],
        [bx + bw, by],
      ],
      bluestoneRamp,
      { seed: 40 + i, cracks: true, rimHex: '#6EE7B7', rimSide: 'center' }
    );
    // Tiny glowing rune dot on each bluestone
    buf.setPx(bx + Math.floor(bw / 2), by - Math.floor(bh * 0.55), parseHex(frame % 2 === 0 ? '#A7F3D0' : '#FDE047'));
  });

  // 5. Monumental central sarsen upright megaliths (multi-tone weathered stone + mossy cracks)
  buf.drawMaterialPoly(
    [[23, 104], [22, 40], [26, 36], [42, 37], [44, 104]],
    sarsenRamp,
    {
      seed: 201,
      cracks: true,
      mossHex: '#3A9455',
      mossDarkHex: '#18472A',
      mossAmount: 0.34,
      rimHex: '#34D399',
      rimSide: 'right',
    }
  );
  buf.drawMaterialPoly(
    [[84, 104], [86, 37], [102, 36], [106, 40], [105, 104]],
    sarsenRamp,
    {
      seed: 202,
      cracks: true,
      mossHex: '#3A9455',
      mossDarkHex: '#18472A',
      mossAmount: 0.34,
      rimHex: '#34D399',
      rimSide: 'left',
    }
  );

  // 6. Heavy mortise-notched sarsen capstone lintel with lush moss overhang
  buf.drawMaterialPoly(
    [[16, 39], [17, 23], [22, 20], [106, 20], [111, 23], [112, 39], [104, 41], [24, 41]],
    sarsenRamp,
    {
      seed: 203,
      cracks: true,
      bevelTop: true,
      mossHex: '#4ADE80',
      mossDarkHex: '#166534',
      mossAmount: 0.42,
      rimHex: '#6EE7B7',
      rimSide: 'bottom',
    }
  );

  // Hanging pixel moss tendrils from lintel corners
  for (const [mx, mh] of [[24, 7], [30, 5], [96, 6], [103, 8]] as const) {
    for (let dy = 0; dy < mh; dy++) {
      buf.setPx(mx, 40 + dy, parseHex(dy < 2 ? '#4ADE80' : '#15803D'));
      if (dy < mh - 2) buf.setPx(mx + 1, 40 + dy, parseHex('#166534'));
    }
  }

  // 7. Carved glowing Celtic ley-line runes on uprights & central triskele keystone
  const runeGlow = frame % 2 === 0 ? '#34D399' : '#10B981';
  const runeCore = frame % 2 === 0 ? '#FEF9C3' : '#A7F3D0';
  buf.drawPixelRune(64, 30, 'triskele', '#10B981', runeCore);
  buf.drawPixelRune(33, 58, 'futhark', runeGlow, runeCore);
  buf.drawPixelRune(33, 78, 'sun', runeGlow, '#6EE7B7');
  buf.drawPixelRune(95, 58, 'futhark', runeGlow, runeCore);
  buf.drawPixelRune(95, 78, 'sun', runeGlow, '#6EE7B7');

  // 8. Dagda's bubbling bronze cauldron at left base
  buf.drawMaterialPoly(
    [[14, 104], [12, 95], [15, 90], [27, 90], [30, 95], [28, 104]],
    bronzeRamp,
    { seed: 208, bevelTop: true }
  );
  buf.drawPixelFlame(21, 90, 4, 7, { outer: '#10B981', mid: '#6EE7B7', core: '#FEF9C3' }, frame, 3, true);

  // 9. Salisbury crisp grass tufts & dithered turf dew highlights in foreground
  for (let i = 0; i < 14; i++) {
    const gx = 16 + ((i * 19) % 96);
    const gy = 104 + ((i * 7) % 10);
    buf.setPx(gx, gy, parseHex('#4ADE80'));
    buf.setPx(gx, gy - 1, parseHex('#22C55E'));
    buf.setPx(gx + 1, gy - 1, parseHex('#15803D'));
  }
  for (let m = 0; m < 10; m++) {
    const mx = 20 + ((m * 11 + frame * 3) % 88);
    const my = 101 + (m % 4) * 3;
    for (let dx = 0; dx < 5; dx += 2) {
      if (buf.hasAlpha(mx + dx, my)) {
        buf.setPx(mx + dx, my, parseHex(dx === 2 ? '#A7F3D0' : '#34D399', 255));
      }
    }
  }
}

// ============================================================================
// ALL 16 OTHER REALMS (ATLANTIS, PALE BASTION, ASTRAL ARCHIVE, HELL, + 12 OUTER)
// Same 128x128 64-bit pixel-art multi-tone standard
// ============================================================================
function paintAtlantisPortal(buf: PixelBuffer, frame: number) {
  const coralRamp = makeRamp('#04151B', '#0B3540', '#125968', '#1D8494', '#4EC5D1', '#A5F3FC');
  const goldRamp = makeRamp('#1C1204', '#4A2C0A', '#854D0E', '#CA8A04', '#FACC15', '#FEF9C3');
  const seaRamp = makeRamp('#031018', '#072436', '#0D4463', '#157094', '#38BDF8', '#E0F2FE');

  drawPixelBaseMound(buf, 107, 52, 13, seaRamp, 301, '#2DD4BF');
  drawSteppedStonePlinth(buf, 96, 86, coralRamp, 302, '#5EEAD4');

  buf.drawGlowDisc(64, 68, 35, 36, '#14B8A6', 0.44, true);
  buf.drawPixelVortex(
    64, 69, 23, 30,
    { voidHex: '#041C24', outerHex: '#0F766E', midHex: '#14B8A6', brightHex: '#5EEAD4', coreHex: '#FEF9C3', sparkHex: '#38BDF8' },
    frame
  );

  // Sunken fluted coral-marble columns
  buf.drawMaterialPoly([[24, 98], [26, 38], [41, 38], [43, 98]], coralRamp, {
    seed: 303, fluteCols: 3, cracks: true, rimHex: '#5EEAD4', rimSide: 'right',
    mossHex: '#10B981', mossDarkHex: '#065F46', mossAmount: 0.25,
  });
  buf.drawMaterialPoly([[85, 98], [87, 38], [102, 38], [104, 98]], coralRamp, {
    seed: 304, fluteCols: 3, cracks: true, rimHex: '#5EEAD4', rimSide: 'left',
    mossHex: '#10B981', mossDarkHex: '#065F46', mossAmount: 0.25,
  });

  // Orichalcum curved shell arch & kelp drapes
  buf.drawMaterialPoly([[20, 41], [28, 25], [100, 25], [108, 41], [94, 45], [64, 35], [34, 45]], goldRamp, {
    seed: 305, bevelTop: true, cracks: true,
  });
  // Branching pink/teal reef coral spurs on shoulders
  const reefRamp = makeRamp('#2A0A1A', '#6B1839', '#A82653', '#EC4899', '#F472B6', '#FBCFE8');
  buf.drawMaterialPoly([[14, 70], [10, 56], [17, 50], [22, 60], [25, 48], [28, 66]], reefRamp, { seed: 306 });
  buf.drawMaterialPoly([[114, 70], [118, 56], [111, 50], [106, 60], [103, 48], [100, 66]], reefRamp, { seed: 307 });

  // Poseidon's gilded Trident crest at apex
  buf.drawMaterialPoly([[61, 34], [61, 9], [67, 9], [67, 34]], goldRamp, { seed: 308 });
  buf.drawMaterialPoly([[51, 25], [51, 12], [56, 12], [56, 22], [72, 22], [72, 12], [77, 12], [77, 25]], goldRamp, { seed: 309 });
  buf.drawPixelRune(64, 28, 'trident', '#2DD4BF', '#FEF9C3');

  // Rising pixel bubbles & seafoam spray
  for (let b = 0; b < 9; b++) {
    const bx = 24 + ((b * 13) % 80);
    const by = 104 - ((b * 15 + frame * 7) % 60);
    buf.setPx(bx, by, parseHex('#E0F2FE'));
    buf.setPx(bx + 1, by, parseHex('#38BDF8'));
    buf.setPx(bx, by + 1, parseHex('#38BDF8'));
  }
}

function paintPaleBastionPortal(buf: PixelBuffer, frame: number) {
  const alabaster = makeRamp('#12100C', '#383328', '#6B6350', '#A89F86', '#DCD6BE', '#FAF8EE');
  const gold = makeRamp('#1A1105', '#4D320E', '#8A5B1A', '#C88D2E', '#F2C14E', '#FEF9C3');

  drawSteppedStonePlinth(buf, 97, 98, alabaster, 401, '#34D399');
  buf.drawGlowDisc(64, 67, 38, 40, '#34D399', 0.4, true);
  buf.drawPixelVortex(
    64, 70, 21, 29,
    { voidHex: '#051A13', outerHex: '#047857', midHex: '#10B981', brightHex: '#6EE7B7', coreHex: '#FAF8EE', sparkHex: '#F2C14E' },
    frame
  );

  // Twin Gothic alabaster buttress spires
  buf.drawMaterialPoly([[20, 100], [22, 34], [29, 12], [36, 34], [43, 100]], alabaster, {
    seed: 402, brickRows: 7, cracks: true, rimHex: '#34D399', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 100], [92, 34], [99, 12], [106, 34], [108, 100]], alabaster, {
    seed: 403, brickRows: 7, cracks: true, rimHex: '#34D399', rimSide: 'left',
  });

  // Soaring Gothic pointed lancet arch & gilded cathedral crown
  buf.drawMaterialPoly([[31, 44], [64, 15], [97, 44], [87, 48], [64, 28], [41, 48]], alabaster, {
    seed: 404, bevelTop: true, cracks: true,
  });
  buf.drawMaterialPoly([[56, 26], [64, 7], [72, 26], [64, 33]], gold, { seed: 405, bevelTop: true });
  buf.drawPixelRune(64, 22, 'crown', '#34D399', '#FEF9C3');

  // Consecrated emerald Soulfire braziers flanking steps
  buf.drawMaterialPoly([[14, 98], [16, 86], [24, 86], [26, 98]], gold, { seed: 406 });
  buf.drawMaterialPoly([[102, 98], [104, 86], [112, 86], [114, 98]], gold, { seed: 407 });
  buf.drawPixelFlame(20, 85, 4, 8, { outer: '#059669', mid: '#34D399', core: '#FAF8EE' }, frame, 1, true);
  buf.drawPixelFlame(108, 85, 4, 8, { outer: '#059669', mid: '#34D399', core: '#FAF8EE' }, frame, 2, true);
}

function paintAstralArchivePortal(buf: PixelBuffer, frame: number) {
  const indigo = makeRamp('#070618', '#151238', '#292266', '#463A9E', '#7568D9', '#C7D2FE');
  const brass = makeRamp('#1C1306', '#4E3410', '#8A5D1E', '#C98F30', '#F5C451', '#FEF9C3');

  drawSteppedStonePlinth(buf, 98, 94, indigo, 501, '#818CF8');

  // Outer rotating brass astrolabe ring (crisp pixel circle + degree ticks)
  buf.fillEllipse(64, 62, 41, 41, (x, y, nx, ny, dist) => {
    if (dist > 0.87 && dist <= 0.98) {
      const ang = Math.atan2(ny, nx) + frame * 0.35;
      const tick = Math.sin(ang * 12) > 0.65 ? 0.88 : 0.56;
      return pickRampColor(brass, tick, x, y);
    }
    return null;
  });
  buf.fillEllipse(64, 62, 34, 34, (x, y, _nx, _ny, dist) => {
    if (dist > 0.9 && dist <= 0.99) {
      return pickRampColor(indigo, 0.72, x, y);
    }
    return null;
  });

  // Swirling cosmic nebula vortex
  buf.drawGlowDisc(64, 64, 36, 36, '#6366F1', 0.45, true);
  buf.drawPixelVortex(
    64, 65, 24, 28,
    { voidHex: '#07061A', outerHex: '#312E81', midHex: '#6366F1', brightHex: '#C084FC', coreHex: '#FEF9C3', sparkHex: '#FBBF24' },
    frame
  );

  // Twin obsidian-indigo obelisk pylons with starlight runes
  buf.drawMaterialPoly([[20, 100], [24, 30], [31, 18], [38, 30], [41, 100]], indigo, {
    seed: 502, cracks: true, rimHex: '#A855F7', rimSide: 'right',
  });
  buf.drawMaterialPoly([[87, 100], [90, 30], [97, 18], [104, 30], [108, 100]], indigo, {
    seed: 503, cracks: true, rimHex: '#A855F7', rimSide: 'left',
  });
  buf.drawPixelRune(31, 52, 'star', '#818CF8', '#FEF9C3');
  buf.drawPixelRune(31, 74, 'star', '#A855F7', '#E0E7FF');
  buf.drawPixelRune(97, 52, 'star', '#818CF8', '#FEF9C3');
  buf.drawPixelRune(97, 74, 'star', '#A855F7', '#E0E7FF');

  // Brass astrolabe apex pointer & orbiting star jewels
  buf.drawMaterialPoly([[58, 22], [64, 8], [70, 22], [64, 27]], brass, { seed: 504 });
  for (let i = 0; i < 4; i++) {
    const a = frame * 0.78 + (i * Math.PI) / 2;
    const ox = Math.round(64 + Math.cos(a) * 38);
    const oy = Math.round(62 + Math.sin(a) * 38);
    buf.fillRect(ox - 1, oy - 1, 3, 3, i % 2 === 0 ? '#FEF08A' : '#C084FC');
  }
}

function paintHellPortal(buf: PixelBuffer, frame: number) {
  const obsidian = makeRamp('#090406', '#1C0B0E', '#36161B', '#522229', '#75343C', '#A64D57');
  const magma = makeRamp('#2A0505', '#7F1D1D', '#DC2626', '#F97316', '#FACC15', '#FEF9C3');

  drawPixelBaseMound(buf, 107, 54, 14, obsidian, 601, '#EF4444');
  // Molten lava fissures across the volcanic base
  for (const [lx, ly, lw] of [[24, 106, 14], [48, 110, 32], [88, 106, 15]] as const) {
    buf.fillRect(lx, ly, lw, 2, frame % 2 === 0 ? '#F97316' : '#EF4444');
    buf.fillRect(lx + 3, ly, Math.max(2, lw - 6), 1, '#FEF08A');
  }

  buf.drawGlowDisc(64, 69, 38, 38, '#EF4444', 0.5, true);
  buf.drawPixelVortex(
    64, 70, 23, 29,
    { voidHex: '#1F0404', outerHex: '#991B1B', midHex: '#EF4444', brightHex: '#FB923C', coreHex: '#FEF9C3', sparkHex: '#FDE047' },
    frame
  );

  // Jagged volcanic obsidian spikes forming infernal caldera maw
  buf.drawMaterialPoly([[16, 103], [14, 54], [22, 26], [35, 36], [43, 103]], obsidian, {
    seed: 602, cracks: true, rimHex: '#F97316', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 103], [93, 36], [106, 26], [114, 54], [112, 103]], obsidian, {
    seed: 603, cracks: true, rimHex: '#F97316', rimSide: 'left',
  });
  // Curved obsidian demon horns crowning top
  buf.drawMaterialPoly([[42, 34], [28, 22], [20, 8], [32, 14], [49, 26]], obsidian, { seed: 604 });
  buf.drawMaterialPoly([[86, 34], [100, 22], [108, 8], [96, 14], [79, 26]], obsidian, { seed: 605 });
  buf.drawMaterialPoly([[32, 38], [46, 22], [82, 22], [96, 38], [84, 44], [64, 34], [44, 44]], obsidian, {
    seed: 606, cracks: true, rimHex: '#FACC15', rimSide: 'bottom',
  });

  // Glowing magma veins & infernal fang sigil
  buf.drawMaterialPoly([[56, 20], [64, 12], [72, 20], [68, 32], [60, 32]], magma, { seed: 607 });
  buf.drawPixelRune(64, 24, 'fang', '#EF4444', '#FEF9C3');
  buf.drawPixelFlame(20, 92, 4, 9, { outer: '#DC2626', mid: '#F97316', core: '#FEF9C3' }, frame, 4, true);
  buf.drawPixelFlame(108, 92, 4, 9, { outer: '#DC2626', mid: '#F97316', core: '#FEF9C3' }, frame, 5, true);
}

function paintNiflheimPortal(buf: PixelBuffer, frame: number) {
  const iceRamp = makeRamp('#061424', '#0F304D', '#1B5580', '#2E86B8', '#7DD3FC', '#F0F9FF');
  const rockRamp = makeRamp('#080E18', '#172336', '#293B54', '#465F80', '#7391B5', '#CBD5E1');

  drawPixelBaseMound(buf, 107, 52, 13, rockRamp, 701, '#38BDF8');
  drawSteppedStonePlinth(buf, 96, 92, iceRamp, 702, '#BAE6FD');

  buf.drawGlowDisc(64, 68, 36, 36, '#38BDF8', 0.44, true);
  buf.drawPixelVortex(
    64, 69, 22, 30,
    { voidHex: '#041426', outerHex: '#075985', midHex: '#0EA5E9', brightHex: '#7DD3FC', coreHex: '#F8FAFC', sparkHex: '#BAE6FD' },
    frame
  );

  // Towering crystalline glacial monoliths
  buf.drawMaterialPoly([[18, 100], [16, 46], [26, 18], [39, 32], [44, 100]], iceRamp, {
    seed: 703, cracks: true, bevelTop: true, rimHex: '#E0F2FE', rimSide: 'right',
  });
  buf.drawMaterialPoly([[84, 100], [89, 32], [102, 18], [112, 46], [110, 100]], iceRamp, {
    seed: 704, cracks: true, bevelTop: true, rimHex: '#E0F2FE', rimSide: 'left',
  });
  // Horned frost-giant ice crown arch
  buf.drawMaterialPoly([[24, 42], [42, 22], [86, 22], [104, 42], [90, 48], [64, 37], [38, 48]], iceRamp, {
    seed: 705, cracks: true, bevelTop: true,
  });
  buf.drawMaterialPoly([[50, 30], [41, 10], [56, 20], [64, 11], [72, 20], [87, 10], [78, 30], [64, 37]], iceRamp, {
    seed: 706, bevelTop: true,
  });
  // Hanging pixel icicles
  for (const [ix, ih] of [[47, 11], [56, 8], [72, 8], [81, 11]] as const) {
    buf.drawMaterialPoly([[ix - 3, 40], [ix + 3, 40], [ix, 40 + ih]], iceRamp, { seed: 710 + ix });
  }
  buf.drawPixelRune(31, 64, 'futhark', '#38BDF8', '#F0F9FF');
  buf.drawPixelRune(97, 64, 'futhark', '#38BDF8', '#F0F9FF');
}

function paintValhallaPortal(buf: PixelBuffer, frame: number) {
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#C9831E', '#FBBF24', '#FEF9C3');
  const bronze = makeRamp('#140D07', '#382210', '#633B1A', '#945B28', '#C98A48', '#FDE68A');

  drawSteppedStonePlinth(buf, 97, 98, bronze, 801, '#FBBF24');

  // Shimmering pixel Bifrost rainbow arc behind top
  const bifrost = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
  for (let i = 0; i < bifrost.length; i++) {
    const r = 27 + i * 2;
    for (let deg = 195; deg <= 345; deg += 2) {
      const rad = (deg * Math.PI) / 180;
      const bx = Math.round(64 + Math.cos(rad) * r);
      const by = Math.round(58 + Math.sin(rad) * r);
      buf.setPx(bx, by, parseHex(bifrost[(i + frame) % bifrost.length], 220));
    }
  }

  buf.drawGlowDisc(64, 69, 36, 36, '#F59E0B', 0.42, true);
  buf.drawPixelVortex(
    64, 70, 21, 29,
    { voidHex: '#1F1204', outerHex: '#92400E', midHex: '#F59E0B', brightHex: '#FDE047', coreHex: '#FFFFFF', sparkHex: '#38BDF8' },
    frame
  );

  // Fluted golden Asgardian columns & sculpted Valkyrie wing blades
  buf.drawMaterialPoly([[27, 99], [27, 36], [43, 36], [43, 99]], bronze, {
    seed: 802, fluteCols: 3, rimHex: '#FDE047', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 99], [85, 36], [101, 36], [101, 99]], bronze, {
    seed: 803, fluteCols: 3, rimHex: '#FDE047', rimSide: 'left',
  });
  buf.drawMaterialPoly([[28, 60], [8, 38], [14, 29], [31, 45]], gold, { seed: 804, bevelTop: true });
  buf.drawMaterialPoly([[27, 73], [11, 56], [17, 49], [30, 62]], gold, { seed: 805 });
  buf.drawMaterialPoly([[100, 60], [120, 38], [114, 29], [97, 45]], gold, { seed: 806, bevelTop: true });
  buf.drawMaterialPoly([[101, 73], [117, 56], [111, 49], [98, 62]], gold, { seed: 807 });

  // Architrave & Valkyrie crown keystone + perched ravens (Huginn & Muninn)
  buf.drawMaterialPoly([[22, 38], [29, 23], [99, 23], [106, 38]], gold, { seed: 808, bevelTop: true, cracks: true });
  buf.drawMaterialPoly([[53, 29], [64, 11], [75, 29], [64, 35]], gold, { seed: 809 });
  buf.drawPixelRune(64, 25, 'futhark', '#38BDF8', '#FEF9C3');

  const raven = makeRamp('#04060A', '#0F172A', '#1E293B', '#334155', '#475569', '#94A3B8');
  buf.drawMaterialPoly([[24, 24], [19, 15], [26, 13], [32, 19], [34, 24]], raven, { seed: 810 });
  buf.drawMaterialPoly([[104, 24], [109, 15], [102, 13], [96, 19], [94, 24]], raven, { seed: 811 });
  buf.setPx(24, 16, parseHex('#38BDF8'));
  buf.setPx(104, 16, parseHex('#38BDF8'));
}

function paintWinterDarkPortal(buf: PixelBuffer, frame: number) {
  const birch = makeRamp('#0B060D', '#1F1524', '#382A40', '#5E4E66', '#9CA3AF', '#E2E8F0');
  const crimson = makeRamp('#19040A', '#4C0D22', '#881337', '#BE123C', '#F43F5E', '#FDA4AF');

  drawPixelBaseMound(buf, 107, 52, 13, birch, 901, '#E11D48');
  drawSteppedStonePlinth(buf, 97, 94, crimson, 902, '#7DD3FC');

  buf.drawGlowDisc(64, 69, 36, 36, '#E11D48', 0.45, true);
  buf.drawPixelVortex(
    64, 70, 22, 29,
    { voidHex: '#1A040B', outerHex: '#881337', midHex: '#E11D48', brightHex: '#FB7185', coreHex: '#FFE4E6', sparkHex: '#7DD3FC' },
    frame
  );

  // Gnarled black-birch & frost-scarred pillars
  buf.drawMaterialPoly([[23, 100], [25, 35], [42, 37], [43, 100]], birch, {
    seed: 903, cracks: true, rimHex: '#FB7185', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 100], [86, 37], [103, 35], [105, 100]], birch, {
    seed: 904, cracks: true, rimHex: '#FB7185', rimSide: 'left',
  });
  // Birch horizontal bark streaks
  for (const py of [48, 60, 74, 86]) {
    buf.fillRect(27, py, 10, 2, '#E2E8F0');
    buf.fillRect(91, py + 2, 10, 2, '#E2E8F0');
  }

  // Towering curved Krampus goat-horns
  buf.drawMaterialPoly([[48, 35], [30, 27], [14, 14], [22, 8], [36, 18], [54, 27]], birch, { seed: 905, cracks: true });
  buf.drawMaterialPoly([[80, 35], [98, 27], [114, 14], [106, 8], [92, 18], [74, 27]], birch, { seed: 906, cracks: true });
  buf.drawMaterialPoly([[31, 33], [97, 33], [91, 43], [37, 43]], crimson, { seed: 907, bevelTop: true });

  // Hanging iron pixel chains & glowing crimson lantern bells
  for (const cx of [46, 82]) {
    for (let cy = 43; cy <= 57; cy += 2) {
      buf.fillRect(cx - 1, cy, 2, 2, cy % 4 === 0 ? '#CBD5E1' : '#475569');
    }
    buf.drawPixelFlame(cx, 60, 3, 5, { outer: '#E11D48', mid: '#FB7185', core: '#FEF08A' }, frame, cx, true);
  }
}

function paintJadePortal(buf: PixelBuffer, frame: number) {
  const jade = makeRamp('#041C14', '#064E3B', '#047857', '#10B981', '#6EE7B7', '#ECFDF5');
  const vermilion = makeRamp('#210606', '#691010', '#991B1B', '#DC2626', '#F87171', '#FEE2E2');
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#D97706', '#FBBF24', '#FEF9C3');

  drawSteppedStonePlinth(buf, 97, 100, jade, 1001, '#6EE7B7');
  buf.drawGlowDisc(64, 70, 36, 35, '#10B981', 0.42, true);
  buf.drawPixelVortex(
    64, 71, 21, 27,
    { voidHex: '#041C14', outerHex: '#065F46', midHex: '#10B981', brightHex: '#6EE7B7', coreHex: '#FEF9C3', sparkHex: '#FBBF24' },
    frame
  );

  // Carved imperial jade columns wrapped in gold dragon coils
  buf.drawMaterialPoly([[27, 99], [27, 40], [42, 40], [42, 99]], jade, {
    seed: 1002, cracks: true, rimHex: '#A7F3D0', rimSide: 'right',
  });
  buf.drawMaterialPoly([[86, 99], [86, 40], [101, 40], [101, 99]], jade, {
    seed: 1003, cracks: true, rimHex: '#A7F3D0', rimSide: 'left',
  });
  for (const py of [50, 66, 82]) {
    buf.drawLine(28, py, 41, py + 5, '#FBBF24', 255, 2);
    buf.drawLine(100, py, 87, py + 5, '#FBBF24', 255, 2);
  }

  // Two-tier upturned vermilion & gold pagoda paifang roof eaves
  buf.drawMaterialPoly([[8, 39], [22, 29], [106, 29], [120, 39], [105, 44], [23, 44]], vermilion, {
    seed: 1004, bevelTop: true, brickRows: 2,
  });
  buf.drawMaterialPoly([[20, 29], [35, 18], [93, 18], [108, 29]], gold, { seed: 1005, bevelTop: true });

  // Sun Wukong's Ruyi Jingu Bang golden-banded staff across the ridge
  buf.drawMaterialPoly([[30, 14], [98, 14], [98, 19], [30, 19]], gold, { seed: 1006 });
  buf.fillRect(46, 15, 36, 3, '#DC2626');
  // Floating jade pearl & golden cloud curls
  buf.drawGlowDisc(64, 35, 9, 9, '#6EE7B7', 0.55, true);
  buf.fillEllipse(64, 35, 5, 5, (x, y, _nx, _ny, d) =>
    d > 0.82 ? parseHex('#041C14') : pickRampColor(jade, 1 - d * 0.6, x, y)
  );
}

function paintSanctumPortal(buf: PixelBuffer, frame: number) {
  const violetStone = makeRamp('#12041F', '#2E104E', '#4C1D7A', '#7E22CE', '#A855F7', '#E9D5FF');
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#D97706', '#F59E0B', '#FEF08A');
  const lotus = makeRamp('#2E061B', '#70103D', '#BE185D', '#EC4899', '#F472B6', '#FCE7F3');

  drawSteppedStonePlinth(buf, 97, 98, violetStone, 1101, '#F97316');

  // Blazing Prabhamandala cosmic ring behind arch
  buf.fillEllipse(64, 64, 41, 41, (x, y, _nx, _ny, dist) => {
    if (dist > 0.87 && dist <= 0.96 && y < 96) {
      return pickRampColor(gold, 0.72, x, y);
    }
    return null;
  });
  for (let f = 0; f < 9; f++) {
    const ang = Math.PI * 0.95 + (f / 8) * Math.PI * 1.1;
    const fx = Math.round(64 + Math.cos(ang) * 41);
    const fy = Math.round(64 + Math.sin(ang) * 41);
    buf.drawPixelFlame(fx, fy, 2, 5, { outer: '#EA580C', mid: '#FACC15', core: '#FEF9C3' }, frame, f, true);
  }

  buf.drawGlowDisc(64, 68, 35, 36, '#9333EA', 0.45, true);
  buf.drawPixelVortex(
    64, 69, 22, 28,
    { voidHex: '#18052B', outerHex: '#581C87', midHex: '#9333EA', brightHex: '#F97316', coreHex: '#FEF08A', sparkHex: '#FDE047' },
    frame
  );

  // Carved violet temple columns & golden shikhara arch
  buf.drawMaterialPoly([[26, 99], [28, 41], [42, 41], [42, 99]], violetStone, {
    seed: 1102, brickRows: 5, rimHex: '#F97316', rimSide: 'right',
  });
  buf.drawMaterialPoly([[86, 99], [86, 41], [100, 41], [102, 99]], violetStone, {
    seed: 1103, brickRows: 5, rimHex: '#F97316', rimSide: 'left',
  });
  buf.drawMaterialPoly([[30, 35], [64, 21], [98, 35], [90, 44], [38, 44]], gold, { seed: 1104, bevelTop: true });
  buf.drawPixelRune(64, 15, 'trident', '#F97316', '#FEF08A');

  // Blossoming crimson-pink lotus petals along plinth
  for (const lx of [44, 54, 64, 74, 84]) {
    buf.drawMaterialPoly([[lx - 6, 98], [lx, 89], [lx + 6, 98]], lotus, { seed: 1110 + lx });
  }
}

function paintUluruPortal(buf: PixelBuffer, frame: number) {
  const ochre = makeRamp('#1C0A05', '#4D1A0E', '#852D14', '#C2410C', '#EA580C', '#FDBA74');
  drawPixelBaseMound(buf, 107, 54, 13, ochre, 1201, '#F59E0B');

  buf.drawGlowDisc(64, 69, 36, 36, '#EC4899', 0.42, true);
  buf.drawPixelVortex(
    64, 70, 21, 28,
    { voidHex: '#1C0904', outerHex: '#B45309', midHex: '#EC4899', brightHex: '#22D3EE', coreHex: '#FEF9C3', sparkHex: '#FDE047' },
    frame
  );

  // Stratified terracotta Uluru sandstone monolith arch
  buf.drawMaterialPoly([[14, 102], [17, 46], [30, 24], [55, 22], [47, 44], [43, 102]], ochre, {
    seed: 1202, cracks: true, brickRows: 6, rimHex: '#FDBA74', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 102], [81, 44], [73, 22], [98, 24], [111, 46], [114, 102]], ochre, {
    seed: 1203, cracks: true, brickRows: 6, rimHex: '#FDBA74', rimSide: 'left',
  });
  buf.drawMaterialPoly([[44, 24], [64, 16], [84, 24], [80, 39], [48, 39]], ochre, {
    seed: 1204, bevelTop: true, cracks: true,
  });

  // Dreamtime songline pixel dot-art on monolith faces
  const dotColors = ['#FEF3C7', '#22D3EE', '#FDE047', '#F472B6'];
  for (let i = 0; i < 12; i++) {
    const col = dotColors[(i + frame) % dotColors.length];
    const lx = 24 + (i % 3) * 5;
    const ly = 44 + Math.floor(i / 3) * 12;
    buf.fillRect(lx, ly, 2, 2, col);
    buf.fillRect(126 - lx, ly, 2, 2, col);
  }

  // Iridescent Rainbow Serpent arching across crest
  const serp = ['#EC4899', '#F59E0B', '#22D3EE', '#4ADE80'];
  for (let s = 0; s < serp.length; s++) {
    for (let t = 0; t <= 48; t++) {
      const u = t / 48;
      const sx = Math.round(36 + u * 56);
      const sy = Math.round(33 - Math.sin(u * Math.PI) * 18 + s * 2);
      buf.setPx(sx, sy, parseHex(serp[(s + frame) % serp.length]));
    }
  }
}

function paintOvervoidPortal(buf: PixelBuffer, frame: number) {
  const basalt = makeRamp('#04070D', '#0F172A', '#1E293B', '#334155', '#64748B', '#CBD5E1');
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#C98F30', '#F2C14E', '#FEF9C3');

  drawSteppedStonePlinth(buf, 97, 98, basalt, 1301, '#E2E8F0');
  buf.drawGlowDisc(64, 69, 36, 36, '#94A3B8', 0.38, true);
  buf.drawPixelVortex(
    64, 70, 21, 28,
    { voidHex: '#050811', outerHex: '#1E293B', midHex: '#64748B', brightHex: '#CBD5E1', coreHex: '#FFFFFF', sparkHex: '#38BDF8' },
    frame
  );

  // Sloped Egyptian basalt temple pylons with gold hieroglyph strips
  buf.drawMaterialPoly([[18, 100], [25, 36], [44, 36], [42, 100]], basalt, {
    seed: 1302, brickRows: 6, cracks: true, rimHex: '#E2E8F0', rimSide: 'right',
  });
  buf.drawMaterialPoly([[86, 100], [84, 36], [103, 36], [110, 100]], basalt, {
    seed: 1303, brickRows: 6, cracks: true, rimHex: '#E2E8F0', rimSide: 'left',
  });
  buf.drawMaterialPoly([[20, 31], [108, 31], [103, 41], [25, 41]], gold, { seed: 1304, bevelTop: true });
  buf.drawPixelRune(34, 58, 'ankh', '#38BDF8', '#FEF9C3');
  buf.drawPixelRune(94, 58, 'ankh', '#38BDF8', '#FEF9C3');

  // Khonsu's silver lunar crescent cradling a total solar eclipse disc
  buf.drawGlowDisc(64, 21, 18, 18, '#E2E8F0', 0.48, true);
  buf.fillEllipse(64, 24, 13, 13, (_x, _y, _nx, ny, dist) => {
    if (dist > 0.72 && ny > -0.15) return parseHex('#E2E8F0');
    return null;
  });
  buf.fillEllipse(64, 20, 9, 9, (_x, _y, _nx, _ny, dist) => {
    if (dist > 0.76) return parseHex(frame % 2 === 0 ? '#FFFFFF' : '#38BDF8');
    return parseHex('#050811');
  });
}

function paintCavernsPortal(buf: PixelBuffer, frame: number) {
  const cavern = makeRamp('#070310', '#160A2B', '#29124D', '#432075', '#6838A8', '#A855F7');
  const crystal = makeRamp('#1E0836', '#581C87', '#7C3AED', '#A855F7', '#E879F9', '#FAE8FF');

  drawPixelBaseMound(buf, 107, 54, 13, cavern, 1401, '#A855F7');
  buf.drawGlowDisc(64, 68, 36, 36, '#7C3AED', 0.46, true);
  buf.drawPixelVortex(
    64, 69, 22, 28,
    { voidHex: '#0D041C', outerHex: '#3B0764', midHex: '#7C3AED', brightHex: '#E879F9', coreHex: '#FAE8FF', sparkHex: '#C084FC' },
    frame
  );

  // Jagged subterranean stalactite cavern maw
  buf.drawMaterialPoly([[14, 103], [16, 44], [30, 22], [52, 20], [44, 44], [42, 103]], cavern, {
    seed: 1402, cracks: true, rimHex: '#E879F9', rimSide: 'right',
  });
  buf.drawMaterialPoly([[86, 103], [84, 44], [76, 20], [98, 22], [112, 44], [114, 103]], cavern, {
    seed: 1403, cracks: true, rimHex: '#E879F9', rimSide: 'left',
  });
  buf.drawMaterialPoly([[32, 24], [64, 14], [96, 24], [87, 41], [64, 34], [41, 41]], cavern, {
    seed: 1404, cracks: true,
  });

  // Glowing faceted amethyst crystal clusters
  buf.drawMaterialPoly([[20, 68], [8, 44], [24, 46], [28, 66]], crystal, { seed: 1405, bevelTop: true });
  buf.drawMaterialPoly([[108, 68], [120, 44], [104, 46], [100, 66]], crystal, { seed: 1406, bevelTop: true });
  buf.drawMaterialPoly([[55, 22], [64, 6], [73, 22], [64, 27]], crystal, { seed: 1407, bevelTop: true });
  // Hanging stalactites
  for (const sx of [49, 64, 79]) {
    buf.drawMaterialPoly([[sx - 3, 35], [sx + 3, 35], [sx, 48]], cavern, { seed: 1410 + sx });
  }
}

function paintXibalbaPortal(buf: PixelBuffer, frame: number) {
  const mayaStone = makeRamp('#081711', '#15382A', '#245B44', '#3D8262', '#68B08C', '#A7F3D0');
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#D97706', '#F59E0B', '#FEF08A');

  drawSteppedStonePlinth(buf, 97, 104, mayaStone, 1501, '#34D399');
  buf.drawGlowDisc(64, 70, 35, 35, '#10B981', 0.44, true);
  buf.drawPixelVortex(
    64, 70, 20, 27,
    { voidHex: '#051A12', outerHex: '#065F46', midHex: '#10B981', brightHex: '#F59E0B', coreHex: '#FEF3C7', sparkHex: '#34D399' },
    frame
  );

  // Stepped Mesoamerican pyramid jambs with weathered moss
  buf.drawMaterialPoly([[16, 100], [16, 76], [22, 76], [22, 54], [27, 54], [27, 36], [44, 36], [44, 100]], mayaStone, {
    seed: 1502, brickRows: 6, cracks: true, mossHex: '#22C55E', mossDarkHex: '#14532D', mossAmount: 0.25, rimHex: '#34D399', rimSide: 'right',
  });
  buf.drawMaterialPoly([[84, 100], [84, 36], [101, 36], [101, 54], [106, 54], [106, 76], [112, 76], [112, 100]], mayaStone, {
    seed: 1503, brickRows: 6, cracks: true, mossHex: '#22C55E', mossDarkHex: '#14532D', mossAmount: 0.25, rimHex: '#34D399', rimSide: 'left',
  });

  // Solar gold lintel & feathered serpent heads
  buf.drawMaterialPoly([[22, 26], [106, 26], [101, 38], [27, 38]], gold, { seed: 1504, bevelTop: true });
  buf.drawMaterialPoly([[12, 46], [26, 33], [33, 47], [18, 53]], mayaStone, { seed: 1505 });
  buf.drawMaterialPoly([[116, 46], [102, 33], [95, 47], [110, 53]], mayaStone, { seed: 1506 });
  // Fifth-Sun carved medallion keystone
  buf.fillEllipse(64, 24, 10, 10, (x, y, _nx, _ny, d) =>
    d > 0.85 ? parseHex('#1E1205') : d < 0.38 ? parseHex('#10B981') : pickRampColor(gold, 0.9 - d * 0.4, x, y)
  );
  buf.drawPixelRune(64, 24, 'sun', '#F59E0B', '#FEF9C3');
}

function paintHuntingGroundsPortal(buf: PixelBuffer, frame: number) {
  const timber = makeRamp('#120907', '#2B1611', '#4A261D', '#6E3B2E', '#965848', '#C98A77');
  const bone = makeRamp('#1A1816', '#47433E', '#78716C', '#A8A29E', '#D6D3D1', '#F5F5F4');

  drawPixelBaseMound(buf, 107, 52, 13, timber, 1601, '#DC2626');
  buf.drawGlowDisc(64, 70, 35, 35, '#DC2626', 0.46, true);
  buf.drawPixelVortex(
    64, 71, 21, 27,
    { voidHex: '#1A0404', outerHex: '#7F1D1D', midHex: '#DC2626', brightHex: '#F87171', coreHex: '#FEE2E2', sparkHex: '#CBD5E1' },
    frame
  );

  // Gnarled boreal spruce totem posts & crimson sinew lashes
  buf.drawMaterialPoly([[24, 101], [27, 36], [42, 36], [44, 101]], timber, {
    seed: 1602, cracks: true, rimHex: '#F87171', rimSide: 'right',
  });
  buf.drawMaterialPoly([[84, 101], [86, 36], [101, 36], [104, 101]], timber, {
    seed: 1603, cracks: true, rimHex: '#F87171', rimSide: 'left',
  });
  for (const sy of [52, 74]) {
    buf.fillRect(27, sy, 15, 3, '#DC2626');
    buf.fillRect(86, sy, 15, 3, '#DC2626');
  }
  buf.drawMaterialPoly([[21, 32], [107, 32], [102, 41], [26, 41]], timber, { seed: 1604, cracks: true });

  // Towering bleached pixel stag antlers + skull keystone
  buf.drawLine(55, 25, 36, 17, '#E7E5E4', 255, 3);
  buf.drawLine(36, 17, 28, 7, '#F5F5F4', 255, 2);
  buf.drawLine(44, 20, 42, 10, '#D6D3D1', 255, 2);
  buf.drawLine(73, 25, 92, 17, '#E7E5E4', 255, 3);
  buf.drawLine(92, 17, 100, 7, '#F5F5F4', 255, 2);
  buf.drawLine(84, 20, 86, 10, '#D6D3D1', 255, 2);

  buf.drawMaterialPoly([[55, 20], [73, 20], [70, 36], [64, 40], [58, 36]], bone, { seed: 1605, cracks: true });
  buf.fillRect(59, 27, 3, 3, frame % 2 === 0 ? '#EF4444' : '#FCA5A5');
  buf.fillRect(66, 27, 3, 3, frame % 2 === 0 ? '#EF4444' : '#FCA5A5');
}

function paintIronWoodPortal(buf: PixelBuffer, frame: number) {
  const iron = makeRamp('#090C12', '#1B2230', '#303B4F', '#4B5B75', '#788AA8', '#CBD5E1');
  const bronze = makeRamp('#1C0E05', '#4A240B', '#803E12', '#B45309', '#EA8C24', '#FDE047');
  const plume = makeRamp('#240505', '#690D0D', '#991B1B', '#DC2626', '#F87171', '#FECACA');

  drawSteppedStonePlinth(buf, 97, 98, bronze, 1701, '#F59E0B');
  buf.drawGlowDisc(64, 69, 36, 36, '#EA580C', 0.44, true);
  buf.drawPixelVortex(
    64, 70, 21, 28,
    { voidHex: '#1F0804', outerHex: '#991B1B', midHex: '#EA580C', brightHex: '#FBBF24', coreHex: '#FEF9C3', sparkHex: '#FDE047' },
    frame
  );

  // Riveted iron-oak war columns & hammered bronze architrave
  buf.drawMaterialPoly([[24, 99], [24, 36], [42, 36], [42, 99]], iron, {
    seed: 1702, brickRows: 5, rimHex: '#FB923C', rimSide: 'right',
  });
  buf.drawMaterialPoly([[86, 99], [86, 36], [104, 36], [104, 99]], iron, {
    seed: 1703, brickRows: 5, rimHex: '#FB923C', rimSide: 'left',
  });
  buf.drawMaterialPoly([[20, 27], [108, 27], [105, 39], [23, 39]], bronze, { seed: 1704, bevelTop: true });

  // Rivet studs
  for (const ry of [46, 62, 78]) {
    buf.fillRect(31, ry, 4, 3, '#FDE047');
    buf.fillRect(93, ry, 4, 3, '#FDE047');
  }

  // Crossed legionnaire spears & crimson war-plume crest
  buf.drawLine(44, 34, 84, 10, '#E2E8F0', 255, 2);
  buf.drawLine(84, 34, 44, 10, '#E2E8F0', 255, 2);
  buf.drawMaterialPoly([[53, 27], [57, 10], [71, 10], [75, 27]], plume, { seed: 1705, bevelTop: true });

  // Blazing iron war-braziers
  buf.drawMaterialPoly([[13, 98], [15, 78], [23, 78], [25, 98]], iron, { seed: 1706 });
  buf.drawMaterialPoly([[103, 98], [105, 78], [113, 78], [115, 98]], iron, { seed: 1707 });
  buf.drawPixelFlame(19, 77, 4, 9, { outer: '#DC2626', mid: '#F97316', core: '#FEF08A' }, frame, 7, true);
  buf.drawPixelFlame(109, 77, 4, 9, { outer: '#DC2626', mid: '#F97316', core: '#FEF08A' }, frame, 8, true);
}

function paintMarblePantheonPortal(buf: PixelBuffer, frame: number) {
  const marble = makeRamp('#111827', '#334155', '#64748B', '#94A3B8', '#E2E8F0', '#FFFFFF');
  const gold = makeRamp('#1E1205', '#4D2D0A', '#8A5212', '#CA8A04', '#FACC15', '#FEF9C3');
  const azure = makeRamp('#061029', '#102454', '#1D4ED8', '#2563EB', '#60A5FA', '#DBEAFE');

  drawSteppedStonePlinth(buf, 97, 104, marble, 1801, '#FACC15');
  buf.drawGlowDisc(64, 70, 36, 36, '#3B82F6', 0.42, true);
  buf.drawPixelVortex(
    64, 71, 21, 27,
    { voidHex: '#071330', outerHex: '#1E3A8A', midHex: '#2563EB', brightHex: '#60A5FA', coreHex: '#FEF9C3', sparkHex: '#FACC15' },
    frame
  );

  // Fluted Corinthian white-marble columns & gold capitals
  buf.drawMaterialPoly([[25, 99], [26, 40], [42, 40], [43, 99]], marble, {
    seed: 1802, fluteCols: 4, rimHex: '#60A5FA', rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 99], [86, 40], [102, 40], [103, 99]], marble, {
    seed: 1803, fluteCols: 4, rimHex: '#60A5FA', rimSide: 'left',
  });
  buf.drawMaterialPoly([[23, 42], [23, 37], [45, 37], [45, 42]], gold, { seed: 1804 });
  buf.drawMaterialPoly([[83, 42], [83, 37], [105, 37], [105, 42]], gold, { seed: 1805 });

  // Classical triangular marble pediment with azure tympanum & golden lightning bolt
  buf.drawMaterialPoly([[16, 39], [64, 13], [112, 39]], marble, { seed: 1806, bevelTop: true });
  buf.drawMaterialPoly([[29, 36], [64, 19], [99, 36]], azure, { seed: 1807 });
  const boltCol = frame % 2 === 0 ? '#FEF9C3' : '#FACC15';
  buf.drawLine(67, 22, 60, 28, boltCol, 255, 2);
  buf.drawLine(60, 28, 67, 28, boltCol, 255, 2);
  buf.drawLine(67, 28, 60, 35, boltCol, 255, 2);
}

function paintIcelandPortal(buf: PixelBuffer, frame: number) {
  const basalt = makeRamp('#060911', '#151D2B', '#253145', '#3B4C66', '#647999', '#A8BED9');
  const glacier = makeRamp('#041524', '#0B3552', '#13608A', '#2694C4', '#7DD3FC', '#F0F9FF');
  const gold = makeRamp('#1C1004', '#4A280A', '#854D0E', '#D97706', '#FACC15', '#FEF9C3');

  // Volcanic-glacial dais with glowing magma fissures
  drawSteppedStonePlinth(buf, 97, 102, basalt, 1901, '#F97316');
  buf.drawLine(34, 101, 48, 104, '#F97316', 255, 1);
  buf.drawLine(78, 104, 94, 100, '#F97316', 255, 1);

  // Shimmering northern aurora pixel crest tightly framed above the basalt arch
  for (let x = 28; x <= 100; x++) {
    const ay = Math.round(13 + Math.sin(x * 0.1 + frame * 0.8) * 3);
    if ((x + frame) % 2 === 0) {
      buf.setPx(x, ay, parseHex('#34D399', 255));
    }
    buf.setPx(x, ay + 1, parseHex('#38BDF8', 255));
    if ((x + frame) % 3 === 0) {
      buf.setPx(x, ay + 2, parseHex('#818CF8', 255));
    }
  }

  buf.drawGlowDisc(64, 68, 37, 37, '#38BDF8', 0.48, true);
  buf.drawPixelVortex(
    64,
    69,
    21,
    28,
    {
      voidHex: '#040B1A',
      outerHex: '#0C4A6E',
      midHex: '#0284C7',
      brightHex: '#F97316',
      coreHex: '#FEF9C3',
      sparkHex: '#7DD3FC',
    },
    frame
  );

  // Jagged columnar volcanic basalt pillars with glowing orange magma veins
  buf.drawMaterialPoly(
    [[19, 100], [17, 50], [27, 26], [42, 34], [43, 100]],
    basalt,
    { seed: 1902, cracks: true, rimHex: '#38BDF8', rimSide: 'right' }
  );
  buf.drawMaterialPoly(
    [[85, 100], [86, 34], [101, 26], [111, 50], [109, 100]],
    basalt,
    { seed: 1903, cracks: true, rimHex: '#38BDF8', rimSide: 'left' }
  );

  // Glacial ice ribs jutting along outer flanks
  buf.drawMaterialPoly([[12, 88], [8, 56], [21, 46], [24, 84]], glacier, { seed: 1904, bevelTop: true });
  buf.drawMaterialPoly([[116, 88], [120, 56], [107, 46], [104, 84]], glacier, { seed: 1905, bevelTop: true });

  // Runic basalt storm-arch & Mjölnir anvil keystone
  buf.drawMaterialPoly([[24, 34], [64, 15], [104, 34], [94, 42], [64, 29], [34, 42]], basalt, {
    seed: 1906,
    cracks: true,
    bevelTop: true,
  });
  buf.drawMaterialPoly([[55, 22], [73, 22], [71, 33], [57, 33]], gold, { seed: 1907, bevelTop: true });
  buf.fillRect(62, 13, 4, 11, '#FACC15');
  buf.drawPixelRune(32, 62, 'futhark', '#38BDF8', '#FEF9C3');
  buf.drawPixelRune(96, 62, 'futhark', '#38BDF8', '#FEF9C3');

  // Crackling storm-fire sparks flanking the hammer keystone
  const sparkCol = frame % 2 === 0 ? '#FEF9C3' : '#38BDF8';
  buf.drawLine(46, 26, 54, 29, sparkCol, 255, 1);
  buf.drawLine(82, 26, 74, 29, sparkCol, 255, 1);
  // Magma embers rising at pillar bases
  buf.drawPixelFlame(20, 96, 3, 7, { outer: '#DC2626', mid: '#F97316', core: '#FEF08A' }, frame, 9, true);
  buf.drawPixelFlame(108, 96, 3, 7, { outer: '#DC2626', mid: '#F97316', core: '#FEF08A' }, frame, 11, true);
}

function paintEyeOfTempestPortal(buf: PixelBuffer, frame: number) {
  const timber = makeRamp('#0C0807', '#261712', '#472C22', '#6E4636', '#966552', '#C79B88');
  const stormStone = makeRamp('#070817', '#17193B', '#2B2E66', '#464A9E', '#7C80D6', '#D8B4FE');
  const seaFoam = makeRamp('#041620', '#0C364D', '#165D82', '#268EB8', '#67E8F9', '#ECFEFF');

  // Shattered galleon timber & churning maelstrom reef base
  drawPixelBaseMound(buf, 107, 54, 14, seaFoam, 2001, '#A855F7');
  drawSteppedStonePlinth(buf, 97, 94, timber, 2002, '#C084FC');

  // Swirling violet-indigo super-hurricane vortex
  buf.drawGlowDisc(64, 68, 38, 38, '#7C3AED', 0.48, true);
  buf.drawPixelVortex(
    64,
    69,
    22,
    29,
    {
      voidHex: '#0A061C',
      outerHex: '#3B0764',
      midHex: '#7C3AED',
      brightHex: '#C084FC',
      coreHex: '#FEF9C3',
      sparkHex: '#38BDF8',
    },
    frame
  );

  // Shattered Taíno storm-totem & galleon rib pillars
  buf.drawMaterialPoly(
    [[19, 100], [16, 48], [26, 26], [41, 35], [43, 100]],
    stormStone,
    { seed: 2003, cracks: true, rimHex: '#C084FC', rimSide: 'right' }
  );
  buf.drawMaterialPoly(
    [[85, 100], [87, 35], [102, 26], [112, 48], [109, 100]],
    stormStone,
    { seed: 2004, cracks: true, rimHex: '#C084FC', rimSide: 'left' }
  );

  // Sweeping cyclone wing-ribs & storm arch lintel
  buf.drawMaterialPoly([[24, 38], [64, 17], [104, 38], [93, 44], [64, 31], [35, 44]], timber, {
    seed: 2005,
    cracks: true,
    bevelTop: true,
  });
  buf.drawPixelRune(31, 60, 'trident', '#A855F7', '#E0E7FF');
  buf.drawPixelRune(97, 60, 'trident', '#A855F7', '#E0E7FF');

  // Crackling purple lightning arcs & hurricane eye crest
  const boltCol = frame % 2 === 0 ? '#FEF08A' : '#E879F9';
  buf.drawLine(36, 24, 52, 13, boltCol, 255, 2);
  buf.drawLine(92, 24, 76, 13, boltCol, 255, 2);
  buf.drawPixelFlame(20, 92, 3, 7, { outer: '#7C3AED', mid: '#F97316', core: '#FEF9C3' }, frame, 12, true);
  buf.drawPixelFlame(108, 92, 3, 7, { outer: '#7C3AED', mid: '#F97316', core: '#FEF9C3' }, frame, 13, true);
}

function paintSolarObservatoryPortal(buf: PixelBuffer, frame: number) {
  const incaGold = makeRamp('#1C1004', '#4A280A', '#854D0E', '#CA8A04', '#FACC15', '#FEFCE8');
  const andeanStone = makeRamp('#14110D', '#2E271E', '#4F4435', '#786852', '#A89476', '#E5D8C1');

  drawSteppedStonePlinth(buf, 97, 102, andeanStone, 2101, '#FACC15');

  // Rotating golden armillary ring framing the observatory portal
  buf.fillEllipse(64, 62, 42, 42, (x, y, nx, ny, dist) => {
    if (dist > 0.89 && dist <= 0.98) {
      const ang = Math.atan2(ny, nx) + frame * 0.4;
      const tone = Math.sin(ang * 8) > 0.55 ? 0.92 : 0.62;
      return pickRampColor(incaGold, tone, x, y);
    }
    return null;
  });

  // Blinding solar zenith vortex
  buf.drawGlowDisc(64, 68, 37, 37, '#F59E0B', 0.48, true);
  buf.drawPixelVortex(
    64,
    69,
    22,
    28,
    {
      voidHex: '#260B02',
      outerHex: '#B45309',
      midHex: '#F59E0B',
      brightHex: '#FDE047',
      coreHex: '#FFFFFF',
      sparkHex: '#FB923C',
    },
    frame
  );

  // Carved Andean golden masonry jambs
  buf.drawMaterialPoly([[23, 100], [26, 36], [43, 36], [43, 100]], andeanStone, {
    seed: 2102,
    brickRows: 6,
    cracks: true,
    rimHex: '#FACC15',
    rimSide: 'right',
  });
  buf.drawMaterialPoly([[85, 100], [85, 36], [102, 36], [105, 100]], andeanStone, {
    seed: 2103,
    brickRows: 6,
    cracks: true,
    rimHex: '#FACC15',
    rimSide: 'left',
  });

  // Golden Inti sun-arch & flanking reflecting mirror discs
  buf.drawMaterialPoly([[20, 39], [36, 22], [92, 22], [108, 39], [96, 44], [32, 44]], incaGold, {
    seed: 2104,
    bevelTop: true,
    cracks: true,
  });
  buf.fillEllipse(64, 24, 11, 11, (x, y, _nx, _ny, d) =>
    d > 0.84 ? parseHex('#4A280A') : pickRampColor(incaGold, 1 - d * 0.4, x, y)
  );
  buf.drawPixelRune(64, 24, 'sun', '#F97316', '#FEFCE8');

  // Floating angled bronze-gold solar mirror lenses on left and right
  buf.fillEllipse(15, 62, 6, 10, (x, y, _nx, _ny, d) =>
    d > 0.78 ? parseHex('#78350F') : pickRampColor(incaGold, 0.95 - d * 0.35, x, y)
  );
  buf.fillEllipse(113, 62, 6, 10, (x, y, _nx, _ny, d) =>
    d > 0.78 ? parseHex('#78350F') : pickRampColor(incaGold, 0.95 - d * 0.35, x, y)
  );
  buf.drawLine(21, 62, 44, 68, frame % 2 === 0 ? '#FEF08A' : '#FDE047', 190, 1);
  buf.drawLine(107, 62, 84, 68, frame % 2 === 0 ? '#FEF08A' : '#FDE047', 190, 1);
}

function paintRealmPortalBuffer(realmId: CustomRealmPortalId, frame: number): PixelBuffer {
  const buf = new PixelBuffer(PORTAL_SPRITE_PX, PORTAL_SPRITE_PX);

  switch (realmId) {
    case 'stonehenge':
      paintStonehengePortal(buf, frame);
      break;
    case 'atlantis':
      paintAtlantisPortal(buf, frame);
      break;
    case 'pale_bastion':
      paintPaleBastionPortal(buf, frame);
      break;
    case 'astral_archive':
      paintAstralArchivePortal(buf, frame);
      break;
    case 'hell':
      paintHellPortal(buf, frame);
      break;
    case 'niflheim':
      paintNiflheimPortal(buf, frame);
      break;
    case 'valhalla':
      paintValhallaPortal(buf, frame);
      break;
    case 'winter_dark':
      paintWinterDarkPortal(buf, frame);
      break;
    case 'the_jade':
      paintJadePortal(buf, frame);
      break;
    case 'sanctum':
      paintSanctumPortal(buf, frame);
      break;
    case 'uluru':
      paintUluruPortal(buf, frame);
      break;
    case 'overvoid':
      paintOvervoidPortal(buf, frame);
      break;
    case 'caverns':
      paintCavernsPortal(buf, frame);
      break;
    case 'xibalba':
      paintXibalbaPortal(buf, frame);
      break;
    case 'hunting_grounds':
      paintHuntingGroundsPortal(buf, frame);
      break;
    case 'iron_wood':
      paintIronWoodPortal(buf, frame);
      break;
    case 'marble_pantheon':
      paintMarblePantheonPortal(buf, frame);
      break;
    case 'iceland':
      paintIcelandPortal(buf, frame);
      break;
    case 'eye_of_the_tempest':
      paintEyeOfTempestPortal(buf, frame);
      break;
    case 'solar_observatory':
      paintSolarObservatoryPortal(buf, frame);
      break;
  }

  // Enforce crisp 1-bit transparency & 1px dark ink pixel border matching player sprites
  buf.finalizeCrispSpriteSilhouette('#0E1018', 200);

  // Crisp 1-bit opaque orbiting energy motes around portal rim (zero alpha-halo bleed)
  for (let i = 0; i < 6; i++) {
    const px = Math.round(20 + hash2D(i, frame, realmId.length * 13) * 88);
    const py = Math.round(24 + ((hash2D(i + 7, 1, realmId.length * 17) * 68 - frame * 4 + 68) % 68));
    if (!buf.hasAlpha(px, py) && px > 2 && px < PORTAL_SPRITE_PX - 3 && py > 2 && py < PORTAL_SPRITE_PX - 3) {
      buf.setPx(px, py - 1, parseHex('#0E1018', 255));
      buf.setPx(px, py + 1, parseHex('#0E1018', 255));
      buf.setPx(px - 1, py, parseHex('#0E1018', 255));
      buf.setPx(px + 1, py, parseHex('#0E1018', 255));
      buf.setPx(px, py, parseHex(i % 2 === 0 ? '#FEF08A' : '#7DD3FC', 255));
    }
  }

  return buf;
}

export function getRealmPortalCanvas(
  realmId: CustomRealmPortalId | OuterRealmId,
  flamePhase: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const frame = ((flamePhase | 0) % PORTAL_ANIM_FRAMES + PORTAL_ANIM_FRAMES) % PORTAL_ANIM_FRAMES;
  const cacheKey = `${realmId}:64bit_v2:${frame}`;
  const cached = realmPortalCanvasCache.get(cacheKey);
  if (cached) return cached;

  const buf = paintRealmPortalBuffer(realmId as CustomRealmPortalId, frame);
  const canvas = buf.toCanvas();
  realmPortalCanvasCache.set(cacheKey, canvas);
  return canvas;
}
