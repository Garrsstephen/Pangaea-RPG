import type { OuterRealmId } from '../../data/realmImmortalData';

export type CustomRealmPortalId = Exclude<
  OuterRealmId,
  'hell' | 'pale_bastion' | 'astral_archive'
>;

export const CUSTOM_REALM_PORTAL_IDS = new Set<string>([
  'niflheim',
  'valhalla',
  'winter_dark',
  'the_jade',
  'sanctum',
  'uluru',
  'overvoid',
  'caverns',
  'xibalba',
  'hunting_grounds',
  'stonehenge',
  'iron_wood',
  'marble_pantheon',
]);

export function hasCustomRealmPortalSprite(
  realmId: string | undefined | null
): realmId is CustomRealmPortalId {
  return Boolean(realmId && CUSTOM_REALM_PORTAL_IDS.has(realmId));
}

const PORTAL_SPRITE_PX = 128;
const realmPortalCanvasCache = new Map<string, HTMLCanvasElement>();

function drawVortexCore(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  outerHex: string,
  midHex: string,
  coreHex: string,
  sparkHex: string,
  phase: number
) {
  g.save();
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.clip();

  const bg = g.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
  bg.addColorStop(0, coreHex);
  bg.addColorStop(0.42, midHex);
  bg.addColorStop(0.82, outerHex);
  bg.addColorStop(1, '#070910');
  g.fillStyle = bg;
  g.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);

  // Swirling portal energy ribbons
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const startA = phase * 0.9 + (i * Math.PI) / 2;
    g.strokeStyle = i % 2 === 0 ? coreHex : sparkHex;
    g.globalAlpha = 0.55;
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(cx, cy, rx * (0.42 + i * 0.13), ry * (0.42 + i * 0.13), startA * 0.2, startA, startA + Math.PI * 0.85);
    g.stroke();
  }

  // Luminous sparks inside the gate
  g.globalAlpha = 0.85;
  for (let s = 0; s < 5; s++) {
    const a = phase * 1.4 + s * 1.25;
    const sx = cx + Math.cos(a) * rx * 0.45;
    const sy = cy + Math.sin(a * 1.3) * ry * 0.55;
    g.fillStyle = s % 2 === 0 ? '#FFFFFF' : sparkHex;
    g.beginPath();
    g.arc(sx, sy, s % 2 === 0 ? 1.8 : 1.3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // Crisp dark-lined portal rim
  g.strokeStyle = '#090C14';
  g.lineWidth = 2.2;
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  g.stroke();
}

function drawSteppedPlinth(
  g: CanvasRenderingContext2D,
  y: number,
  wBottom: number,
  darkHex: string,
  midHex: string,
  topHex: string
) {
  const xB = 64 - wBottom / 2;
  const wTop = wBottom - 10;
  const xT = 64 - wTop / 2;

  g.fillStyle = '#080B12';
  g.fillRect(xB - 2, y + 6, wBottom + 4, 10);
  g.fillStyle = darkHex;
  g.fillRect(xB, y + 7, wBottom, 8);

  g.fillStyle = '#080B12';
  g.fillRect(xT - 2, y - 1, wTop + 4, 9);
  g.fillStyle = midHex;
  g.fillRect(xT, y, wTop, 7);
  g.fillStyle = topHex;
  g.fillRect(xT + 2, y, wTop - 4, 2.5);
}

function drawOutlinedPolygon(
  g: CanvasRenderingContext2D,
  pts: ReadonlyArray<[number, number]>,
  fill: string,
  stroke = '#090D16',
  lineWidth = 2.2
) {
  g.beginPath();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = lineWidth;
  g.lineJoin = 'round';
  g.stroke();
}

function paintRealmPortalSprite(
  g: CanvasRenderingContext2D,
  realmId: CustomRealmPortalId,
  phase: number
) {
  g.clearRect(0, 0, PORTAL_SPRITE_PX, PORTAL_SPRITE_PX);
  const pulse = phase === 1 ? 1 : 0.78;

  switch (realmId) {
    case 'niflheim': {
      // Niflheim (Ymir, Father of Frost-Giants): Glacial ice-fjord arch with Frost runes & horned ice crown
      drawSteppedPlinth(g, 99, 96, '#0C2D48', '#1E4E75', '#7DD3FC');
      drawVortexCore(g, 64, 68, 22, 30, '#075985', '#0EA5E9', '#E0F2FE', '#7DD3FC', phase);

      // Left & Right jagged glacier monolith pillars
      drawOutlinedPolygon(g, [[22, 100], [20, 42], [27, 22], [39, 32], [44, 100]], '#1E5F8A');
      drawOutlinedPolygon(g, [[26, 98], [25, 45], [29, 28], [36, 36], [37, 98]], '#38BDF8', '#0C2D48', 1);
      drawOutlinedPolygon(g, [[84, 100], [89, 32], [101, 22], [108, 42], [106, 100]], '#1E5F8A');
      drawOutlinedPolygon(g, [[91, 98], [92, 36], [99, 28], [103, 45], [102, 98]], '#38BDF8', '#0C2D48', 1);

      // Ice-ridge arch & frost-giant horned crown keystone
      drawOutlinedPolygon(g, [[25, 42], [44, 24], [84, 24], [103, 42], [90, 48], [64, 38], [38, 48]], '#0EA5E9');
      drawOutlinedPolygon(g, [[51, 32], [42, 12], [56, 22], [64, 14], [72, 22], [86, 12], [77, 32], [64, 39]], '#BAE6FD');

      // Hanging icicles & glowing Elder Futhark frost runes
      for (const ix of [48, 56, 72, 80]) {
        drawOutlinedPolygon(g, [[ix - 3, 40], [ix + 3, 40], [ix, 51 + (ix % 3) * 2]], '#E0F2FE', '#0B253A', 1.2);
      }
      g.strokeStyle = phase === 1 ? '#F0F9FF' : '#7DD3FC';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(31, 56); g.lineTo(31, 78);
      g.moveTo(31, 63); g.lineTo(36, 67); g.lineTo(31, 71);
      g.moveTo(97, 56); g.lineTo(97, 78);
      g.moveTo(97, 63); g.lineTo(92, 67); g.lineTo(97, 71);
      g.stroke();
      break;
    }

    case 'valhalla': {
      // Valhalla (Odin, the All-Father): Winged Asgardian gold gate, Bifrost rainbow arc & twin ravens
      drawSteppedPlinth(g, 99, 98, '#3B2308', '#92400E', '#FDE047');
      drawVortexCore(g, 64, 69, 21, 29, '#B45309', '#F59E0B', '#FEFCE8', '#38BDF8', phase);

      // Shimmering Bifrost prism arc behind top ring
      const bifrostColors = ['#EF4444', '#F59E0B', '#22C55E', '#38BDF8', '#A855F7'];
      bifrostColors.forEach((col, i) => {
        g.strokeStyle = col;
        g.globalAlpha = 0.7;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(64, 58, 28 + i * 2.1, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      });
      g.globalAlpha = 1;

      // Golden fluted Norse pillars & splayed Valkyrie wings
      drawOutlinedPolygon(g, [[28, 100], [28, 38], [43, 38], [43, 100]], '#92400E');
      drawOutlinedPolygon(g, [[85, 100], [85, 38], [100, 38], [100, 100]], '#92400E');
      // Gold wing blades left & right
      drawOutlinedPolygon(g, [[30, 62], [11, 40], [16, 32], [32, 46]], '#FACC15');
      drawOutlinedPolygon(g, [[28, 72], [13, 56], [19, 50], [31, 61]], '#FDE047');
      drawOutlinedPolygon(g, [[98, 62], [117, 40], [112, 32], [96, 46]], '#FACC15');
      drawOutlinedPolygon(g, [[100, 72], [115, 56], [109, 50], [97, 61]], '#FDE047');

      // Carved golden arch beam & Valkyrie helm crest
      drawOutlinedPolygon(g, [[24, 38], [32, 24], [96, 24], [104, 38]], '#D97706');
      drawOutlinedPolygon(g, [[54, 29], [64, 13], [74, 29], [64, 35]], '#FEF08A');

      // Perched ravens (Huginn & Muninn) silhouettes on beam ends
      drawOutlinedPolygon(g, [[27, 24], [22, 16], [28, 15], [33, 21], [35, 24]], '#1E293B');
      drawOutlinedPolygon(g, [[101, 24], [106, 16], [100, 15], [95, 21], [93, 24]], '#1E293B');
      break;
    }

    case 'winter_dark': {
      // Winter-Dark (Krampus, Shadow of Solstice): Black-birch iron arch, huge Krampus goat-horns, chains & blood embers
      drawSteppedPlinth(g, 99, 96, '#180B14', '#4C0D26', '#7DD3FC');
      drawVortexCore(g, 64, 70, 22, 29, '#7F1D1D', '#E11D48', '#FFE4E6', '#7DD3FC', phase);

      // Black-barked knotted pillars with frost cracks
      drawOutlinedPolygon(g, [[25, 100], [27, 36], [42, 38], [42, 100]], '#1F1624');
      drawOutlinedPolygon(g, [[86, 100], [86, 38], [101, 36], [103, 100]], '#1F1624');
      // Birch/frost bands
      for (const py of [50, 66, 82]) {
        g.fillStyle = '#94A3B8';
        g.fillRect(29, py, 9, 2.5);
        g.fillRect(90, py + 3, 9, 2.5);
      }

      // Massive curved Krampus horns crowning the arch
      drawOutlinedPolygon(g, [[46, 36], [30, 28], [16, 16], [24, 10], [36, 20], [52, 28]], '#2E1023');
      drawOutlinedPolygon(g, [[82, 36], [98, 28], [112, 16], [104, 10], [92, 20], [76, 28]], '#2E1023');
      drawOutlinedPolygon(g, [[34, 34], [94, 34], [88, 42], [40, 42]], '#4C0D26');

      // Hanging solstice chains & glowing crimson lantern bells
      g.strokeStyle = '#94A3B8';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(46, 42); g.lineTo(44, 58);
      g.moveTo(82, 42); g.lineTo(84, 58);
      g.stroke();
      for (const bx of [44, 84]) {
        g.fillStyle = phase === 1 ? '#FB7185' : '#E11D48';
        g.beginPath();
        g.arc(bx, 60, 3.6, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#090D16';
        g.lineWidth = 1.4;
        g.stroke();
      }
      break;
    }

    case 'the_jade': {
      // The Jade (Sun Wukong, Great Sage): Imperial jade-pillar & vermilion-gold pagoda paifang with golden Ruyi staff
      drawSteppedPlinth(g, 99, 100, '#064E3B', '#059669', '#A7F3D0');
      drawVortexCore(g, 64, 71, 21, 27, '#065F46', '#10B981', '#ECFDF5', '#FBBF24', phase);

      // Luminous carved imperial-jade pillars with golden dragon coils
      drawOutlinedPolygon(g, [[28, 100], [28, 40], [42, 40], [42, 100]], '#10B981');
      drawOutlinedPolygon(g, [[86, 100], [86, 40], [100, 40], [100, 100]], '#10B981');
      g.strokeStyle = '#FBBF24';
      g.lineWidth = 2.2;
      for (const py of [52, 68, 84]) {
        g.beginPath();
        g.moveTo(29, py); g.lineTo(41, py + 4);
        g.moveTo(99, py); g.lineTo(87, py + 4);
        g.stroke();
      }

      // Vermilion & golden upturned pagoda paifang roof tiers
      drawOutlinedPolygon(g, [[12, 40], [26, 30], [102, 30], [116, 40], [104, 44], [24, 44]], '#B91C1C');
      drawOutlinedPolygon(g, [[24, 30], [38, 19], [90, 19], [104, 30]], '#D97706');
      // Sun Wukong golden-banded Ruyi Jingu Bang staff motif across upper crest
      drawOutlinedPolygon(g, [[34, 16], [94, 16], [94, 21], [34, 21]], '#FDE047');
      g.fillStyle = '#DC2626';
      g.fillRect(48, 16.5, 32, 4);
      // Glowing jade orb jewel
      g.fillStyle = phase === 1 ? '#A7F3D0' : '#34D399';
      g.beginPath();
      g.arc(64, 34, 5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#090D16';
      g.lineWidth = 1.6;
      g.stroke();
      break;
    }

    case 'sanctum': {
      // Sanctum (Shiva, Lord of the Tandava): Flaming Prabhamandala cosmic ring, Trishul trident & lotus pedestal
      drawSteppedPlinth(g, 99, 98, '#3B0764', '#7E22CE', '#F97316');
      drawVortexCore(g, 64, 68, 22, 28, '#581C87', '#9333EA', '#FEF08A', '#F97316', phase);

      // Outer flaming ring of Shiva Nataraja (Prabhamandala)
      g.strokeStyle = '#F97316';
      g.lineWidth = 3.2;
      g.beginPath();
      g.arc(64, 65, 34, Math.PI * 0.85, Math.PI * 2.15);
      g.stroke();
      for (let f = 0; f < 9; f++) {
        const ang = Math.PI * 0.92 + (f / 8) * Math.PI * 1.16;
        const fx = 64 + Math.cos(ang) * 38;
        const fy = 65 + Math.sin(ang) * 38;
        g.fillStyle = (f + phase) % 2 === 0 ? '#FEF08A' : '#FB923C';
        g.beginPath();
        g.arc(fx, fy, 3, 0, Math.PI * 2);
        g.fill();
      }

      // Sandstone & violet carved temple pillars
      drawOutlinedPolygon(g, [[27, 100], [29, 42], [42, 42], [42, 100]], '#4C1D95');
      drawOutlinedPolygon(g, [[86, 100], [86, 42], [99, 42], [101, 100]], '#4C1D95');
      drawOutlinedPolygon(g, [[34, 34], [64, 24], [94, 34], [88, 43], [40, 43]], '#D97706');

      // Sacred golden Trishul (Trident) crowning the arch
      g.strokeStyle = '#FEF08A';
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(64, 34); g.lineTo(64, 10);
      g.moveTo(56, 22); g.quadraticCurveTo(54, 14, 57, 12);
      g.moveTo(72, 22); g.quadraticCurveTo(74, 14, 71, 12);
      g.moveTo(56, 22); g.lineTo(72, 22);
      g.stroke();

      // Lotus petals at base
      for (const lx of [46, 55, 64, 73, 82]) {
        drawOutlinedPolygon(g, [[lx - 5, 98], [lx, 90], [lx + 5, 98]], '#EC4899', '#3B0764', 1.2);
      }
      break;
    }

    case 'uluru': {
      // Uluru (Rainbow Snake): Split red-ochre desert monolith arch + Dreamtime songline dots & prismatic serpent
      drawSteppedPlinth(g, 99, 100, '#5C1E12', '#B45309', '#F59E0B');
      drawVortexCore(g, 64, 70, 21, 27, '#B45309', '#EC4899', '#FEF3C7', '#22D3EE', phase);

      // Twin stratified Uluru terracotta sandstone crag walls
      drawOutlinedPolygon(g, [[18, 100], [20, 48], [32, 26], [56, 24], [48, 44], [42, 100]], '#9A3412');
      drawOutlinedPolygon(g, [[86, 100], [80, 44], [72, 24], [96, 26], [108, 48], [110, 100]], '#9A3412');
      drawOutlinedPolygon(g, [[46, 26], [64, 19], [82, 26], [78, 39], [50, 39]], '#C2410C');

      // Desert sandstone strata lines & white/gold Aboriginal songline dot spirals
      g.fillStyle = '#FDBA74';
      g.fillRect(22, 60, 18, 2.5);
      g.fillRect(88, 64, 18, 2.5);
      for (const [dx, dy, col] of [
        [30, 46, '#FEF3C7'], [33, 52, '#22D3EE'], [30, 74, '#FDE047'], [35, 82, '#F472B6'],
        [98, 46, '#FEF3C7'], [95, 52, '#22D3EE'], [98, 74, '#FDE047'], [93, 82, '#F472B6'],
      ] as const) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(dx, dy, 2.1, 0, Math.PI * 2);
        g.fill();
      }

      // Iridescent Rainbow Serpent arching over the monolith top
      const snakeCols = ['#EC4899', '#F59E0B', '#22D3EE'];
      snakeCols.forEach((sc, idx) => {
        g.strokeStyle = sc;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(40, 34 + idx * 2.5);
        g.bezierCurveTo(52, 15 + idx * 2, 76, 15 + idx * 2, 88, 34 + idx * 2.5);
        g.stroke();
      });
      break;
    }

    case 'overvoid': {
      // Overvoid (Khonsu, Celestial Time-Traveler): Egyptian basalt temple pylons + silver lunar crescent eclipse
      drawSteppedPlinth(g, 99, 98, '#0F172A', '#334155', '#CBD5E1');
      drawVortexCore(g, 64, 70, 21, 28, '#1E293B', '#64748B', '#F8FAFC', '#E2E8F0', phase);

      // Sloped Egyptian temple pylon walls with gilded hieroglyph vertical bands
      drawOutlinedPolygon(g, [[20, 100], [26, 36], [44, 36], [42, 100]], '#1E293B');
      drawOutlinedPolygon(g, [[86, 100], [84, 36], [102, 36], [108, 100]], '#1E293B');
      drawOutlinedPolygon(g, [[23, 33], [105, 33], [101, 41], [27, 41]], '#475569');
      g.fillStyle = '#D4A24C';
      g.fillRect(32, 46, 4, 42);
      g.fillRect(92, 46, 4, 42);

      // Khonsu lunar crescent cradling a total solar eclipse black disc
      g.fillStyle = '#E2E8F0';
      g.beginPath();
      g.arc(64, 24, 12, 0.25, Math.PI - 0.25);
      g.arc(64, 21, 10, Math.PI - 0.25, 0.25, true);
      g.closePath();
      g.fill();
      g.strokeStyle = '#090D16';
      g.lineWidth = 1.6;
      g.stroke();

      // Eclipsed sun-disc corona
      g.fillStyle = phase === 1 ? '#F8FAFC' : '#94A3B8';
      g.beginPath();
      g.arc(64, 21, 8.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#050811';
      g.beginPath();
      g.arc(64, 21, 6.2, 0, Math.PI * 2);
      g.fill();
      break;
    }

    case 'caverns': {
      // The Caverns (Nyx, Primordial Goddess of Night): Obsidian stalactite cavern maw + glowing amethyst crystals
      drawSteppedPlinth(g, 99, 98, '#140826', '#3B0764', '#A855F7');
      drawVortexCore(g, 64, 69, 22, 28, '#2E1065', '#7C3AED', '#FAE8FF', '#E879F9', phase);

      // Jagged subterranean stalagmite/stalactite cavern frame
      drawOutlinedPolygon(g, [[18, 100], [20, 44], [32, 24], [52, 22], [44, 44], [42, 100]], '#1E1035');
      drawOutlinedPolygon(g, [[86, 100], [84, 44], [76, 22], [96, 24], [108, 44], [110, 100]], '#1E1035');
      drawOutlinedPolygon(g, [[34, 24], [64, 16], [94, 24], [86, 40], [64, 34], [42, 40]], '#3B0764');

      // Glowing amethyst crystal clusters protruding from the stone
      drawOutlinedPolygon(g, [[22, 62], [13, 46], [26, 48]], '#C084FC', '#140826', 1.4);
      drawOutlinedPolygon(g, [[106, 62], [115, 46], [102, 48]], '#C084FC', '#140826', 1.4);
      drawOutlinedPolygon(g, [[56, 22], [64, 8], [72, 22]], phase === 1 ? '#F0ABFC' : '#A855F7', '#140826', 1.4);
      // Hanging cavern stalactites inside rim
      for (const sx of [50, 64, 78]) {
        drawOutlinedPolygon(g, [[sx - 3, 36], [sx + 3, 36], [sx, 47]], '#4C1D95', '#090D16', 1.2);
      }
      break;
    }

    case 'xibalba': {
      // Xibalba's Threshold (Quetzalcoatl, Feathered Serpent): Stepped jade-limestone Maya temple + feathered serpent heads
      drawSteppedPlinth(g, 99, 102, '#113025', '#1E5641', '#34D399');
      drawVortexCore(g, 64, 70, 20, 27, '#065F46', '#10B981', '#FEF3C7', '#F59E0B', phase);

      // Stepped Mesoamerican temple jambs
      drawOutlinedPolygon(g, [[20, 100], [20, 76], [24, 76], [24, 54], [28, 54], [28, 36], [44, 36], [44, 100]], '#3E6B56');
      drawOutlinedPolygon(g, [[84, 100], [84, 36], [100, 36], [100, 54], [104, 54], [104, 76], [108, 76], [108, 100]], '#3E6B56');

      // Carved solar lintel & feathered serpent heads with quetzal plumes
      drawOutlinedPolygon(g, [[24, 27], [104, 27], [100, 38], [28, 38]], '#D97706');
      drawOutlinedPolygon(g, [[16, 44], [29, 34], [34, 48], [20, 52]], '#10B981');
      drawOutlinedPolygon(g, [[112, 44], [99, 34], [94, 48], [108, 52]], '#10B981');
      // Solar Fifth-Sun disc keystone
      g.fillStyle = phase === 1 ? '#FEF08A' : '#F59E0B';
      g.beginPath();
      g.arc(64, 25, 9.5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#090D16';
      g.lineWidth = 1.8;
      g.stroke();
      g.fillStyle = '#10B981';
      g.beginPath();
      g.arc(64, 25, 4, 0, Math.PI * 2);
      g.fill();
      break;
    }

    case 'hunting_grounds': {
      // The Hunting Grounds (The Wendigo): Weathered bone-and-spruce totem arch + stag skull & crimson-tipped antlers
      drawSteppedPlinth(g, 99, 96, '#271316', '#5C111C', '#94A3B8');
      drawVortexCore(g, 64, 71, 21, 27, '#7F1D1D', '#DC2626', '#FEE2E2', '#94A3B8', phase);

      // Gnarled winter spruce & bleached bone upright posts
      drawOutlinedPolygon(g, [[26, 100], [28, 38], [41, 38], [43, 100]], '#3E2723');
      drawOutlinedPolygon(g, [[85, 100], [87, 38], [100, 38], [102, 100]], '#3E2723');
      // Crimson sinew bindings
      g.fillStyle = '#DC2626';
      g.fillRect(28, 54, 13, 3);
      g.fillRect(28, 76, 13, 3);
      g.fillRect(87, 54, 13, 3);
      g.fillRect(87, 76, 13, 3);

      // Crossbeam & Wendigo bleached stag skull + towering antlers
      drawOutlinedPolygon(g, [[23, 33], [105, 33], [101, 41], [27, 41]], '#4E342E');
      // Antlers left & right
      g.strokeStyle = '#E2E8F0';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(57, 25); g.quadraticCurveTo(40, 20, 32, 9);
      g.moveTo(45, 20); g.lineTo(44, 11);
      g.moveTo(71, 25); g.quadraticCurveTo(88, 20, 96, 9);
      g.moveTo(83, 20); g.lineTo(84, 11);
      g.stroke();
      // Stag skull keystone with crimson eye-glow
      drawOutlinedPolygon(g, [[56, 22], [72, 22], [68, 37], [60, 37]], '#E2E8F0');
      g.fillStyle = phase === 1 ? '#FCA5A5' : '#EF4444';
      g.fillRect(59.5, 27, 2.5, 2.5);
      g.fillRect(66, 27, 2.5, 2.5);
      break;
    }

    case 'stonehenge': {
      // Stonehenge (Dagda, Earth-Father): Mossy rough-hewn sarsen trilithon megaliths + emerald triskele + cauldron
      drawSteppedPlinth(g, 99, 98, '#1C2E24', '#3F5949', '#6EE7B7');
      drawVortexCore(g, 64, 70, 22, 27, '#065F46', '#10B981', '#ECFDF5', '#FBBF24', phase);

      // Massive rough-hewn grey-green sarsen upright stones
      drawOutlinedPolygon(g, [[24, 100], [23, 38], [41, 36], [43, 100]], '#64748B');
      drawOutlinedPolygon(g, [[85, 100], [87, 36], [105, 38], [104, 100]], '#64748B');
      // Heavy sarsen lintel capstone with mortise notch look
      drawOutlinedPolygon(g, [[18, 23], [110, 22], [108, 38], [20, 39]], '#94A3B8');
      // Moss patches
      drawOutlinedPolygon(g, [[22, 24], [46, 23], [41, 30], [21, 31]], '#15803D', '#090D16', 1);
      drawOutlinedPolygon(g, [[84, 23], [108, 22], [107, 30], [89, 30]], '#15803D', '#090D16', 1);

      // Glowing Celtic triskele / ley spiral on keystone
      g.strokeStyle = phase === 1 ? '#A7F3D0' : '#34D399';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(64, 30, 5.5, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#FBBF24';
      g.beginPath();
      g.arc(64, 30, 2.2, 0, Math.PI * 2);
      g.fill();

      // Dagda's bronze cauldron glowing emerald at left base
      drawOutlinedPolygon(g, [[17, 99], [16, 88], [28, 88], [27, 99]], '#B45309', '#090D16', 1.4);
      g.fillStyle = `rgba(52, 211, 153, ${pulse})`;
      g.fillRect(18, 85, 8, 3);
      break;
    }

    case 'iron_wood': {
      // The Iron-Wood (Mars, War-God): Forged dark-iron & Roman bronze triumphal arch, crossed spears & braziers
      drawSteppedPlinth(g, 99, 98, '#29150E', '#78350F', '#F59E0B');
      drawVortexCore(g, 64, 70, 21, 28, '#991B1B', '#EA580C', '#FEF3C7', '#FCD34D', phase);

      // Riveted iron-and-bronze war columns
      drawOutlinedPolygon(g, [[25, 100], [25, 36], [42, 36], [42, 100]], '#334155');
      drawOutlinedPolygon(g, [[86, 100], [86, 36], [103, 36], [103, 100]], '#334155');
      drawOutlinedPolygon(g, [[22, 28], [106, 28], [104, 39], [24, 39]], '#B45309');

      // Crossed Roman legionnaire spears & crimson war-plume crest atop arch
      g.strokeStyle = '#CBD5E1';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(46, 34); g.lineTo(82, 11);
      g.moveTo(82, 34); g.lineTo(46, 11);
      g.stroke();
      drawOutlinedPolygon(g, [[54, 28], [58, 12], [70, 12], [74, 28]], '#DC2626');
      // Bronze rivet studs & glowing war-braziers
      g.fillStyle = '#FCD34D';
      for (const ry of [46, 62, 78]) {
        g.fillRect(31, ry, 4, 3);
        g.fillRect(93, ry, 4, 3);
      }
      g.fillStyle = phase === 1 ? '#FEF08A' : '#FB923C';
      g.beginPath();
      g.arc(20, 74, 4.5, 0, Math.PI * 2);
      g.arc(108, 74, 4.5, 0, Math.PI * 2);
      g.fill();
      break;
    }

    case 'marble_pantheon': {
      // The Marble Pantheon (Jupiter, Sky-Father): White marble Corinthian temple portico, gold Aquila pediment & bolts
      drawSteppedPlinth(g, 99, 102, '#475569', '#CBD5E1', '#F8FAFC');
      drawVortexCore(g, 64, 71, 21, 27, '#1E3A8A', '#2563EB', '#FEF9C3', '#FACC15', phase);

      // Fluted white marble Corinthian columns & gold capitals
      drawOutlinedPolygon(g, [[26, 100], [27, 40], [42, 40], [42, 100]], '#E2E8F0');
      drawOutlinedPolygon(g, [[86, 100], [86, 40], [101, 40], [102, 100]], '#E2E8F0');
      g.strokeStyle = '#94A3B8';
      g.lineWidth = 1.4;
      for (const fx of [31, 37, 91, 97]) {
        g.beginPath(); g.moveTo(fx, 44); g.lineTo(fx, 96); g.stroke();
      }
      g.fillStyle = '#FACC15';
      g.fillRect(26, 39, 17, 4);
      g.fillRect(85, 39, 17, 4);

      // Triangular Classical marble pediment with golden trim
      drawOutlinedPolygon(g, [[20, 39], [64, 15], [108, 39]], '#F1F5F9');
      drawOutlinedPolygon(g, [[31, 36], [64, 20], [97, 36]], '#1E3A8A', '#FACC15', 1.6);

      // Golden thunderbolt emblem inside pediment
      g.strokeStyle = phase === 1 ? '#FEF08A' : '#FACC15';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(67, 23); g.lineTo(61, 29); g.lineTo(66, 29); g.lineTo(60, 35);
      g.stroke();
      break;
    }
  }
}

export function getRealmPortalCanvas(
  realmId: CustomRealmPortalId,
  flamePhase: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const phase = flamePhase % 2;
  const cacheKey = `${realmId}:${phase}`;
  const cached = realmPortalCanvasCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = PORTAL_SPRITE_PX;
  canvas.height = PORTAL_SPRITE_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  paintRealmPortalSprite(ctx, realmId, phase);
  realmPortalCanvasCache.set(cacheKey, canvas);
  return canvas;
}
