import { createElement, type ReactNode } from 'react';

export type CustomSvgSpriteKey =
  // Redesigned Lineage Sub-Classes
  | 'monk_t10_nirvana_sovereign'
  | 'monk_t9_astral_bodhisattva'
  | 'warden_t9_primordial_druid'
  | 'warrior_t8_paladin'
  | 'mage_t8_calamity'
  | 'mage_t9_celestial'
  | 'mage_t10_pangaean'
  | 'sword_dancer_t8_astral'
  | 'sword_dancer_t10_ansei'
  | 'blood_mage_t10_nosferatu_archon'
  | 'blood_mage_t10_count'
  // 29 Unique Specialisation Sprites
  | 'spec_t1_bulwark'
  | 'spec_t1_arcanist'
  | 'spec_t1_skirmisher'
  | 'spec_t3_sequencer'
  | 'spec_t3_tactician'
  | 'spec_t3_alchemist'
  | 'spec_t3_hexer'
  | 'spec_t3_houndkeeper'
  | 'spec_t5_spellblade'
  | 'spec_t5_nightblade'
  | 'spec_t5_beastbinder'
  | 'spec_t5_runeguard'
  | 'spec_t5_starweaver'
  | 'spec_t5_bloodsworn'
  | 'spec_t5_aegis'
  | 'spec_t7_chronomancer'
  | 'spec_t7_sunderer'
  | 'spec_t7_catalyst'
  | 'spec_t7_echoist'
  | 'spec_t7_windrunner'
  | 'spec_t7_reaper'
  | 'spec_t7_packmaster'
  | 'spec_t9_juggernaut'
  | 'spec_t9_executioner'
  | 'spec_t9_grove_sage'
  | 'spec_t9_judicator'
  | 'spec_t9_houndmaster'
  | 'spec_t9_phantom'
  | 'spec_t9_paragon';

export interface SvgGradStop {
  offset: string;
  color: string;
  opacity?: number;
}

export interface SvgGradDef {
  id: string;
  x1?: string;
  y1?: string;
  x2?: string;
  y2?: string;
  stops: SvgGradStop[];
}

export type SvgNode =
  | {
      type: 'path';
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinecap?: 'round' | 'butt' | 'square';
      strokeLinejoin?: 'round' | 'miter' | 'bevel';
      opacity?: number;
    }
  | {
      type: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      type: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      transform?: string;
    }
  | {
      type: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      transform?: string;
    }
  | {
      type: 'polygon';
      points: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinejoin?: 'round' | 'miter' | 'bevel';
      opacity?: number;
    };

export interface CustomSvgSpriteDef {
  accentHex: string;
  secondaryHex: string;
  defs?: SvgGradDef[];
  nodes: SvgNode[];
}

const INK = '#14151B';

const path = (
  d: string,
  fill: string,
  stroke: string | undefined = INK,
  strokeWidth = 2.4,
  opacity?: number
): SvgNode => ({
  type: 'path',
  d,
  fill,
  stroke,
  strokeWidth,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  opacity,
});

const circle = (
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke: string | undefined = INK,
  strokeWidth = 2.2,
  opacity?: number
): SvgNode => ({
  type: 'circle',
  cx,
  cy,
  r,
  fill,
  stroke,
  strokeWidth,
  opacity,
});

const ellipse = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke: string | undefined = INK,
  strokeWidth = 2.2,
  opacity?: number,
  transform?: string
): SvgNode => ({
  type: 'ellipse',
  cx,
  cy,
  rx,
  ry,
  fill,
  stroke,
  strokeWidth,
  opacity,
  transform,
});

const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  rx = 2,
  stroke: string | undefined = INK,
  strokeWidth = 2.2,
  opacity?: number,
  transform?: string
): SvgNode => ({
  type: 'rect',
  x,
  y,
  width,
  height,
  rx,
  fill,
  stroke,
  strokeWidth,
  opacity,
  transform,
});

const poly = (
  points: string,
  fill: string,
  stroke: string | undefined = INK,
  strokeWidth = 2.2,
  opacity?: number
): SvgNode => ({
  type: 'polygon',
  points,
  fill,
  stroke,
  strokeWidth,
  strokeLinejoin: 'round',
  opacity,
});

function shadowBase(cx = 64, cy = 117, rx = 30): SvgNode {
  return ellipse(cx, cy, rx, 6.5, 'rgba(8, 10, 16, 0.5)', undefined, 0);
}

/**
 * Helper to draw a standard heroic 3/4 lower stance (boots + greaves/trousers)
 * with tailored palette so each class/spec keeps distinct grounded footwear.
 */
function legsStance(
  pantFill: string,
  bootFill: string,
  trimFill: string,
  wide = false
): SvgNode[] {
  const lx = wide ? 45 : 49;
  const rx = wide ? 71 : 67;
  return [
    path(
      `M51 78 L${lx} 106 L${lx + 12} 106 L59 83 Z`,
      pantFill,
      INK,
      2.3
    ),
    path(
      `M77 78 L${rx + 12} 106 L${rx} 106 L69 83 Z`,
      pantFill,
      INK,
      2.3
    ),
    path(
      `M${lx - 2} 98 L${lx + 13} 98 L${lx + 14} 114 L${lx - 4} 114 Z`,
      bootFill,
      INK,
      2.4
    ),
    path(
      `M${rx - 1} 98 L${rx + 14} 98 L${rx + 16} 114 L${rx - 2} 114 Z`,
      bootFill,
      INK,
      2.4
    ),
    rect(lx - 2, 97, 15, 4, trimFill, 1.5),
    rect(rx - 1, 97, 15, 4, trimFill, 1.5),
  ];
}

function headPortrait(
  skin: string,
  skinShadow: string,
  eyeColor: string,
  browColor = '#1F1B18',
  cx = 64,
  cy = 38
): SvgNode[] {
  return [
    rect(cx - 6, cy + 9, 12, 9, skinShadow, 2),
    ellipse(cx, cy, 13.5, 14.5, skin, INK, 2.5),
    path(
      `M${cx - 11} ${cy + 4} Q${cx} ${cy + 14} ${cx + 12} ${cy + 3} Q${cx + 5} ${cy + 13} ${cx - 8} ${cy + 9} Z`,
      skinShadow,
      undefined,
      0,
      0.55
    ),
    ellipse(cx - 4.5, cy - 1, 2.2, 2.8, eyeColor, INK, 1.2),
    ellipse(cx + 4.5, cy - 1, 2.2, 2.8, eyeColor, INK, 1.2),
    circle(cx - 4.1, cy - 1.8, 0.85, '#FFFFFF', undefined, 0),
    circle(cx + 4.9, cy - 1.8, 0.85, '#FFFFFF', undefined, 0),
    path(`M${cx - 8.5} ${cy - 5.5} L${cx - 1.5} ${cy - 4.5}`, 'none', browColor, 2.1),
    path(`M${cx + 1.5} ${cy - 4.5} L${cx + 8.5} ${cy - 5.5}`, 'none', browColor, 2.1),
    path(`M${cx - 2.5} ${cy + 6.5} Q${cx + 1} ${cy + 8} ${cx + 4} ${cy + 6.2}`, 'none', '#7C4B3A', 1.6),
  ];
}

// =============================================================================
// REDESIGNED LINEAGE SUB-CLASSES (Distinct from all Tier 10 Ascensions)
// =============================================================================

const MONK_GRANDMASTER: CustomSvgSpriteDef = {
  accentHex: '#F97316',
  secondaryHex: '#FDE68A',
  defs: [
    {
      id: 'gm_robe',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#FB923C' },
        { offset: '55%', color: '#EA580C' },
        { offset: '100%', color: '#9A3412' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 32),
    // Wide martial horse-stance monastic wraps & sandals
    ...legsStance('#7C2D12', '#E7D8C9', '#B45309', true),
    // Cloth shin wraps
    path('M44 100 L56 104 M44 106 L56 109', 'none', '#A88B6E', 2),
    path('M72 104 L84 100 M72 109 L84 106', 'none', '#A88B6E', 2),
    // Saffron martial gi skirt flaps
    path('M44 76 L37 97 L57 96 L64 81 L71 96 L91 97 L84 76 Z', 'url(#gm_robe)'),
    // Bare-chested athletic torso with saffron monastic shoulder drape
    path('M44 50 L84 50 L80 80 L48 80 Z', '#DDA87E'),
    path('M44 50 Q52 46 61 52 L77 76 L51 78 L45 64 Z', 'url(#gm_robe)'),
    // Black-gold martial waist sash with hanging tails
    rect(46, 74, 36, 7, '#1E293B', 2),
    path('M56 80 L50 100 L57 101 L61 81 Z', '#1E293B'),
    path('M67 80 L74 99 L80 97 L72 80 Z', '#B45309'),
    // Large amber wooden prayer beads around neck
    circle(54, 52, 3.6, '#D97706'),
    circle(59, 56, 3.8, '#B45309'),
    circle(65, 58, 3.8, '#D97706'),
    circle(71, 55, 3.6, '#B45309'),
    circle(75, 50, 3.5, '#D97706'),
    // Rear coiled martial fist (left side)
    path('M45 53 L32 62 L37 72 L49 65 Z', '#DDA87E'),
    rect(26, 61, 11, 10, '#F5EFE6', 3),
    circle(28, 66, 5.5, '#C99068'),
    // Lead extended martial palm & wrapped forearm (right side)
    path('M82 52 L98 58 L95 68 L79 62 Z', '#DDA87E'),
    rect(87, 56, 11, 10, '#F5EFE6', 3),
    path('M97 56 L109 53 L111 63 L98 66 Z', '#DDA87E'),
    // Shaved classic martial-arts monk head with focused brow
    ...headPortrait('#DDA87E', '#B97E56', '#291D16', '#2B1F19', 64, 34),
    // Subtle scalp shine & forehead temple dots (classic Shaolin 6 dots motif)
    ellipse(60, 24, 5, 2.2, '#F6CEAE', undefined, 0, 0.7),
    circle(61, 27.5, 1.1, '#7C2D12', undefined, 0),
    circle(64, 27.2, 1.1, '#7C2D12', undefined, 0),
    circle(67, 27.5, 1.1, '#7C2D12', undefined, 0),
  ],
};

const MONK_BODHISATTVA: CustomSvgSpriteDef = {
  accentHex: '#F59E0B',
  secondaryHex: '#FEF3C7',
  defs: [
    {
      id: 'bod_shawl',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#FFFBEB' },
        { offset: '55%', color: '#E7D4B5' },
        { offset: '100%', color: '#C2855A' },
      ],
    },
    {
      id: 'bod_lantern',
      x1: '0%',
      y1: '0%',
      x2: '0%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#FEF08A' },
        { offset: '100%', color: '#F59E0B' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 116, 33),
    // Blooming warm pale-gold lotus dais (subtle meditative base, not cosmic ring)
    path('M32 103 Q42 91 52 102 Q64 89 76 102 Q86 91 96 103 Q80 113 64 114 Q48 113 32 103 Z', '#FDE68A'),
    path('M42 105 Q53 97 64 106 Q75 97 86 105 Q74 112 64 112 Q54 112 42 105 Z', '#F59E0B'),
    // Crossed meditative legs draped in terracotta robe
    ellipse(64, 93, 25, 11, '#B45309'),
    path('M44 89 Q64 99 84 89', 'none', '#7C2D12', 2.4),
    // Peaceful robed torso + ivory monastic shawl
    path('M46 54 L82 54 L84 89 L44 89 Z', '#C2410C'),
    path('M45 53 Q64 62 83 54 L79 84 L48 72 Z', 'url(#bod_shawl)'),
    // Meditative folded right hand in mudra + left hand holding brass incense lantern
    ellipse(63, 79, 7, 5, '#E4BA94'),
    path('M46 57 L34 69 L41 75 L51 66 Z', 'url(#bod_shawl)'),
    // Brass incense lantern & warm amber aura glow
    circle(29, 75, 11, 'rgba(251, 191, 36, 0.25)', undefined, 0),
    rect(24, 65, 10, 14, 'url(#bod_lantern)', 2),
    path('M22 65 L29 58 L36 65 Z', '#B45309'),
    path('M29 58 L29 52', 'none', '#78350F', 2),
    // Gentle incense curl
    path('M29 50 Q25 44 30 39 Q34 34 29 29', 'none', '#FEF3C7', 1.8, 0.75),
    // Serene sage head with top-knot bun & peaceful half-lidded eyes
    circle(64, 21, 7, '#292524'),
    rect(59, 25, 10, 3.5, '#D97706', 1.5),
    ellipse(64, 39, 13, 14, '#E4BA94', INK, 2.4),
    path('M56 39 Q59.5 41.5 62.5 39', 'none', '#291D16', 2),
    path('M65.5 39 Q68.5 41.5 72 39', 'none', '#291D16', 2),
    circle(64, 32.5, 1.7, '#D97706', INK, 1.1),
    path('M60 46 Q64 49 68 46', 'none', '#8C5843', 1.7),
  ],
};

const WARDEN_CHIMERA_BINDER: CustomSvgSpriteDef = {
  accentHex: '#10B981',
  secondaryHex: '#D97706',
  defs: [
    {
      id: 'cb_cloak',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#166534' },
        { offset: '100%', color: '#064E3B' },
      ],
    },
  ],
  nodes: [
    shadowBase(50, 117, 25),
    shadowBase(96, 117, 17),
    // Grounded tracker boots & leather trousers (hero on left-center)
    path('M37 77 L33 105 L43 105 L47 81 Z', '#5C3A21'),
    path('M57 77 L65 105 L55 105 L49 81 Z', '#4A2E1A'),
    rect(31, 98, 13, 16, '#2E1E12', 2),
    rect(54, 98, 13, 16, '#2E1E12', 2),
    // Rugged forest cloak behind shoulders
    path('M29 48 L67 48 L71 91 L25 93 Z', 'url(#cb_cloak)'),
    // Tanned leather hide tunic & brass totem belt
    path('M34 50 L62 50 L60 80 L36 80 Z', '#854D0E'),
    path('M36 52 L48 68 L60 52', 'none', '#D97706', 2.4),
    rect(35, 73, 26, 6, '#3F2817', 1.5),
    circle(48, 76, 3.2, '#FBBF24'),
    // Left arm with leather gauntlet holding curved wooden binding crook
    path('M34 51 L21 63 L26 70 L36 61 Z', '#854D0E'),
    path('M23 30 L23 114', 'none', '#78350F', 4),
    path('M23 30 Q14 20 27 19 Q34 20 30 27', 'none', '#B45309', 3.5),
    circle(29, 28, 3, '#34D399'),
    // Right arm holding tether strap toward companion
    path('M61 52 L75 65 L71 72 L58 61 Z', '#854D0E'),
    path('M74 68 Q83 80 88 89', 'none', '#A16207', 2),
    // Hunter's feathered forest hood (NO antlers!) + alert tracker face
    path('M31 35 Q48 16 65 35 L64 52 L32 52 Z', 'url(#cb_cloak)'),
    path('M57 24 Q69 17 72 26 Q65 29 58 27 Z', '#F59E0B'),
    ...headPortrait('#DFB995', '#B78A62', '#D97706', '#291D16', 48, 39),
    // ONE grounded lynx-drake hybrid cub companion beside boots (no stag, no morph aura)
    path('M82 96 Q97 86 110 95 L111 108 L81 108 Z', '#B45309'),
    path('M109 98 Q121 90 119 102 Q116 105 110 103 Z', '#78350F'),
    rect(82, 105, 6, 11, '#92400E', 2),
    rect(98, 105, 6, 11, '#92400E', 2),
    // Lynx-drake horned cub head & tufted ears
    circle(89, 88, 9.5, '#D97706'),
    poly('80,82 83,71 89,80', '#92400E'),
    poly('91,80 96,71 98,82', '#2DD4BF'),
    circle(85.5, 87, 1.8, '#2DD4BF', INK, 1.1),
    circle(92, 87, 1.8, '#2DD4BF', INK, 1.1),
  ],
};

const WARRIOR_TITAN: CustomSvgSpriteDef = {
  accentHex: '#94A3B8',
  secondaryHex: '#D4A24C',
  defs: [
    {
      id: 'ti_iron',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#CBD5E1' },
        { offset: '45%', color: '#64748B' },
        { offset: '100%', color: '#334155' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 36),
    // Heavy greaves & broad iron boots
    ...legsStance('#334155', '#475569', '#D4A24C', true),
    // Chainmail kilt & heavy iron waist-tasset
    path('M41 75 L87 75 L90 95 L38 95 Z', '#334155'),
    path('M41 75 L49 94 M56 75 L57 95 M72 75 L71 95 M87 75 L79 94', 'none', '#94A3B8', 1.8),
    rect(41, 71, 46, 8, '#1E293B', 2),
    rect(58, 70, 12, 10, '#D4A24C', 2),
    // Massive two-handed iron siege warhammer held diagonally behind/across right shoulder
    path('M34 92 L95 25', 'none', '#5C3A21', 5.5),
    rect(82, 11, 28, 17, 'url(#ti_iron)', 2.5, INK, 2.5, 1, 'rotate(38 96 20)'),
    rect(92, 15, 7, 11, '#D4A24C', 1, INK, 1.8, 1, 'rotate(38 96 20)'),
    // Broad juggernaut cuirass
    path('M37 46 L91 46 L86 73 L42 73 Z', 'url(#ti_iron)'),
    path('M48 52 L64 66 L80 52', 'none', '#D4A24C', 2.4),
    // Oversized riveted colossus shoulder pauldrons
    path('M24 46 Q35 31 50 45 L46 61 L25 58 Z', 'url(#ti_iron)'),
    path('M104 46 Q93 31 78 45 L82 61 L103 58 Z', 'url(#ti_iron)'),
    circle(34, 46, 2.2, '#D4A24C'),
    circle(42, 48, 2.2, '#D4A24C'),
    circle(94, 46, 2.2, '#D4A24C'),
    circle(86, 48, 2.2, '#D4A24C'),
    // Gauntleted arms gripping hammer haft
    path('M28 57 L46 72 L53 66 L37 53 Z', '#475569'),
    path('M99 57 L81 66 L76 58 L92 50 Z', '#475569'),
    // Open-visor riveted iron bascinet helm (no crown, no radiant wings)
    path('M48 30 Q64 15 80 30 L81 47 L47 47 Z', 'url(#ti_iron)'),
    rect(50, 32, 28, 6, '#0F172A', 2),
    circle(57, 35, 2, '#FDE047', undefined, 0),
    circle(71, 35, 2, '#FDE047', undefined, 0),
    rect(61, 20, 6, 13, '#D4A24C', 1.5),
  ],
};

const MAGE_TRINITY_INVOKER: CustomSvgSpriteDef = {
  accentHex: '#EF4444',
  secondaryHex: '#38BDF8',
  defs: [
    {
      id: 'tri_cloak',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#991B1B' },
        { offset: '60%', color: '#4C1D95' },
        { offset: '100%', color: '#1E1B4B' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 30),
    // Layered ruby-indigo wizard robes & pointed scholar boots
    rect(47, 102, 11, 12, '#312E81', 3),
    rect(69, 102, 11, 12, '#312E81', 3),
    path('M40 53 L88 53 L95 107 L33 107 Z', 'url(#tri_cloak)'),
    path('M57 53 L71 53 L75 107 L53 107 Z', '#B91C1C'),
    rect(43, 73, 42, 6, '#D97706', 2),
    // Open tri-rune spellbook held in left hand
    path('M41 56 L26 65 L30 74 L44 66 Z', '#7F1D1D'),
    poly('12,62 27,57 38,67 23,74', '#FEF3C7'),
    poly('27,57 42,61 38,73 23,74', '#FDE68A'),
    circle(23, 65, 2.2, '#EF4444', undefined, 0),
    circle(31, 65, 2.2, '#38BDF8', undefined, 0),
    // Short elemental focus wand in right hand with tri-element spark
    path('M85 56 L99 66 L95 74 L81 64 Z', '#7F1D1D'),
    path('M96 71 L108 42', 'none', '#92400E', 3.4),
    circle(109, 39, 5, '#F59E0B', INK, 1.5),
    circle(105, 33, 2.5, '#EF4444', undefined, 0),
    circle(114, 34, 2.5, '#38BDF8', undefined, 0),
    // Classic face & trimmed wizard beard
    ...headPortrait('#E7C29E', '#BD906B', '#F59E0B', '#D1D5DB', 64, 42),
    path('M52 46 Q64 59 76 46 Q71 64 64 66 Q57 64 52 46 Z', '#E5E7EB'),
    // Tall pointed conical wizard hat with wide brim & tri-color ribbon
    ellipse(64, 31, 25, 6.5, '#4C1D95'),
    path('M45 30 L61 6 Q66 2 73 10 L69 13 L82 30 Z', '#5B21B6'),
    path('M47 26 Q64 29 81 26 L82 30 Q64 33 46 30 Z', '#F59E0B'),
    circle(64, 29, 3, '#38BDF8'),
  ],
};

const MAGE_COSMOS_MAGUS: CustomSvgSpriteDef = {
  accentHex: '#38BDF8',
  secondaryHex: '#C084FC',
  defs: [
    {
      id: 'cm_robe',
      x1: '0%',
      y1: '0%',
      x2: '0%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#0F766E' },
        { offset: '55%', color: '#1E3A8A' },
        { offset: '100%', color: '#1E1B4B' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 30),
    rect(48, 102, 11, 12, '#0F172A', 3),
    rect(69, 102, 11, 12, '#0F172A', 3),
    // Tall armillary-sphere scholar staff on right side
    path('M98 31 L95 113', 'none', '#92400E', 3.6),
    circle(98, 25, 10, '#1E1B4B', '#FBBF24', 2.4),
    ellipse(98, 25, 10, 4, 'none', '#38BDF8', 1.7),
    circle(98, 25, 3.2, '#FDE047', INK, 1),
    // Layered midnight-teal astronomer robes
    path('M42 52 L86 52 L93 107 L35 107 Z', 'url(#cm_robe)'),
    path('M56 52 L72 52 L76 107 L52 107 Z', '#1E293B'),
    path('M44 52 L64 70 L84 52', 'none', '#FBBF24', 2.4),
    // Astrolabe satchel strap across torso
    path('M48 52 L77 83', 'none', '#B45309', 3.4),
    circle(78, 86, 6.5, '#D97706'),
    // Arms
    path('M43 55 L32 71 L38 76 L49 62 Z', '#0F766E'),
    path('M85 55 L97 65 L95 72 L81 64 Z', '#0F766E'),
    // Scholar visage
    ...headPortrait('#E4BFA0', '#BC8F6C', '#38BDF8', '#334155', 64, 42),
    // Classic wide-brimmed starry scholar hat
    ellipse(64, 30, 29, 7, '#0F766E'),
    path('M46 29 Q54 11 64 11 Q74 11 82 29 Z', '#134E4A'),
    rect(47, 25, 34, 4.5, '#FBBF24', 1.5),
    circle(58, 20, 1.5, '#FEF08A', undefined, 0),
    circle(69, 18, 1.8, '#38BDF8', undefined, 0),
  ],
};

const MAGE_PRIME: CustomSvgSpriteDef = {
  accentHex: '#60A5FA',
  secondaryHex: '#FBBF24',
  defs: [
    {
      id: 'pm_robe',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#2563EB' },
        { offset: '60%', color: '#1E3A8A' },
        { offset: '100%', color: '#0F172A' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 31),
    // Sleek faceted prism-orb archmage staff on right side (NO giant astrolabe halo)
    path('M99 36 L97 114', 'none', '#CBD5E1', 3.5),
    poly('99,13 107,23 99,34 91,23', '#60A5FA', '#F8FAFC', 2),
    poly('99,18 103,23 99,29 95,23', '#E0F2FE', undefined, 0),
    // Royal azure & gold-embroidered archmage robes
    path('M37 52 L91 52 L97 109 L31 109 Z', 'url(#pm_robe)'),
    path('M55 52 L73 52 L77 109 L51 109 Z', '#F8FAFC'),
    path('M59 54 L69 54 L71 109 L57 109 Z', '#D97706'),
    // High layered archmage mantle collar
    path('M37 47 L64 58 L91 47 L85 62 L64 68 L43 62 Z', '#1D4ED8', '#FBBF24', 2.2),
    // Wide draped archmage sleeves
    path('M39 53 L23 73 L35 79 L46 62 Z', 'url(#pm_robe)'),
    path('M89 53 L100 66 L96 74 L82 62 Z', 'url(#pm_robe)'),
    circle(28, 72, 4.5, '#60A5FA', '#E0F2FE', 1.6),
    // Classic deep pointed archmage hood/cowl with shadowed visage & glowing azure eyes
    path('M43 45 Q43 13 64 11 Q85 13 85 45 L79 51 L49 51 Z', '#1E3A8A', '#FBBF24', 2.3),
    ellipse(64, 38, 12, 12.5, '#0B1120'),
    ellipse(59, 37, 2.5, 1.8, '#93C5FD', undefined, 0),
    ellipse(69, 37, 2.5, 1.8, '#93C5FD', undefined, 0),
  ],
};

const SWORD_DANCER_ASTRAL: CustomSvgSpriteDef = {
  accentHex: '#38BDF8',
  secondaryHex: '#E0F2FE',
  defs: [
    {
      id: 'sda_coat',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#1E3A8A' },
        { offset: '100%', color: '#0F172A' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 29),
    ...legsStance('#1E293B', '#0F172A', '#38BDF8', false),
    // Starry scabbard angled cleanly across back hip
    path('M34 89 L84 68', 'none', '#1E3A8A', 5),
    path('M34 89 L84 68', 'none', '#93C5FD', 1.5),
    // Desert-starlight vest & indigo-silver sash
    path('M47 50 L81 50 L79 80 L49 80 Z', 'url(#sda_coat)'),
    path('M48 53 L79 53 L77 77 L50 77 Z', 'none', '#94A3B8', 1.5),
    path('M48 74 L81 74 L85 95 L72 91 L68 78 Z', '#38BDF8'),
    // Leading arm drawing ONE curved moon-steel saber forward (zero orbiting blades!)
    path('M79 52 L92 64 L87 72 L75 61 Z', '#DDB892'),
    path('M90 66 Q110 47 115 24 Q107 41 87 62 Z', '#E2E8F0'),
    path('M85 63 L95 70', 'none', '#FBBF24', 3),
    path('M47 52 L34 64 L39 70 L50 61 Z', '#DDB892'),
    // Veiled starry desert nomad turban/keffiyeh with silver crescent pin
    ...headPortrait('#DDB892', '#B78A62', '#38BDF8', '#1E293B', 64, 37),
    path('M50 40 L78 40 L74 51 L54 51 Z', '#1E3A8A'),
    path('M48 33 Q64 16 80 33 L78 37 Q64 31 50 37 Z', '#0F172A', '#94A3B8', 2),
    circle(64, 26, 3.2, '#38BDF8', '#F8FAFC', 1.2),
  ],
};

const SWORD_DANCER_ANSEI: CustomSvgSpriteDef = {
  accentHex: '#EF4444',
  secondaryHex: '#FBBF24',
  defs: [
    {
      id: 'sdan_silk',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#DC2626' },
        { offset: '55%', color: '#991B1B' },
        { offset: '100%', color: '#1E3A8A' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 32),
    // Agile lunging duelist stance
    ...legsStance('#1E3A8A', '#7C2D12', '#FBBF24', true),
    // Flowing golden-crimson waist sash whipping behind
    path('M46 73 Q24 76 16 92 Q29 90 47 80 Z', '#DC2626', INK, 2),
    path('M48 75 Q30 84 22 98 Q36 93 52 80 Z', '#FBBF24', INK, 1.8),
    // Silk blade-dancer tunic
    path('M47 49 L81 49 L79 79 L49 79 Z', 'url(#sdan_silk)'),
    rect(48, 72, 32, 6, '#FBBF24', 1.5),
    // Left arm slashing rear curved steel scimitar high
    path('M48 51 L31 57 L35 66 L51 59 Z', '#DFB68E'),
    path('M32 58 Q15 41 12 21 Q22 36 35 55 Z', '#E2E8F0'),
    path('M29 54 L36 61', 'none', '#FBBF24', 2.8),
    // Right arm lunging front curved steel scimitar forward (held in hand, zero floating blades!)
    path('M80 51 L96 63 L90 71 L76 60 Z', '#DFB68E'),
    path('M93 64 Q112 58 119 42 Q108 52 90 60 Z', '#F8FAFC'),
    path('M89 60 L96 68', 'none', '#FBBF24', 2.8),
    // Windswept hair & crimson silk headband
    ...headPortrait('#DFB68E', '#B78A62', '#F59E0B', '#1C1917', 64, 35),
    path('M49 32 Q64 17 79 32 L77 28 Q64 21 51 28 Z', '#1C1917'),
    rect(50, 27, 28, 5, '#DC2626', 1.5),
    path('M50 29 L35 23 L37 31 L51 31 Z', '#DC2626'),
  ],
};

const BLOOD_MAGE_COUNT: CustomSvgSpriteDef = {
  accentHex: '#DC2626',
  secondaryHex: '#CBD5E1',
  defs: [
    {
      id: 'cnt_cape',
      x1: '0%',
      y1: '0%',
      x2: '100%',
      y2: '100%',
      stops: [
        { offset: '0%', color: '#1E1B2E' },
        { offset: '60%', color: '#3B0719' },
        { offset: '100%', color: '#09090E' },
      ],
    },
  ],
  nodes: [
    shadowBase(64, 117, 31),
    // High-collared aristocratic opera cape (crimson silk lining inside)
    path('M36 33 L49 48 L79 48 L92 33 L97 104 L31 104 Z', 'url(#cnt_cape)'),
    path('M40 37 L50 51 L78 51 L88 37 L87 96 L41 96 Z', '#7F1D1D', INK, 1.8),
    // Tailored gothic boots & dark trousers
    ...legsStance('#18181B', '#09090B', '#CBD5E1', false),
    // Tailored crimson brocade noble frock coat + silver buttons & ivory lace cravat
    path('M47 50 L81 50 L83 84 L45 84 Z', '#991B1B'),
    path('M59 50 L69 50 L67 66 L61 66 Z', '#F1F5F9'),
    circle(64, 70, 1.6, '#CBD5E1', undefined, 0),
    circle(64, 76, 1.6, '#CBD5E1', undefined, 0),
    // Left arm raising a crystal crimson chalice
    path('M47 52 L32 62 L36 70 L50 61 Z', '#7F1D1D'),
    poly('25,53 35,53 32,62 28,62', '#DC2626', '#CBD5E1', 1.8),
    path('M30 62 L30 68', 'none', '#CBD5E1', 2.4),
    // Right arm holding sleek silver-pommel aristocratic cane
    path('M81 52 L93 66 L88 73 L77 61 Z', '#7F1D1D'),
    path('M92 67 L96 114', 'none', '#18181B', 3.4),
    circle(92, 65, 4.2, '#CBD5E1'),
    // Pale cool alabaster-lavender aristocratic skin & slicked obsidian-silver hair
    ...headPortrait('#E6E4F0', '#C4C0D8', '#DC2626', '#18181B', 64, 36),
    path('M50 32 Q64 17 78 32 Q72 24 64 27 Q56 24 50 32 Z', '#18181B'),
    path('M51 31 Q55 24 59 26', 'none', '#CBD5E1', 1.6),
    path('M77 31 Q73 24 69 26', 'none', '#CBD5E1', 1.6),
  ],
};

// =============================================================================
// 29 COMPLETELY UNIQUE SPECIALISATION SPRITES (ZERO REUSED SILHOUETTES/PROPS)
// =============================================================================

const SPEC_SPRITES: Record<
  Exclude<
    CustomSvgSpriteKey,
    | 'monk_t10_nirvana_sovereign'
    | 'monk_t9_astral_bodhisattva'
    | 'warden_t9_primordial_druid'
    | 'warrior_t8_paladin'
    | 'mage_t8_calamity'
    | 'mage_t9_celestial'
    | 'mage_t10_pangaean'
    | 'sword_dancer_t8_astral'
    | 'sword_dancer_t10_ansei'
    | 'blood_mage_t10_nosferatu_archon'
    | 'blood_mage_t10_count'
  >,
  CustomSvgSpriteDef
> = {
  // T1 -------------------------------------------------------------------------
  spec_t1_bulwark: {
    accentHex: '#D97736',
    secondaryHex: '#FEF08A',
    nodes: [
      shadowBase(64, 117, 31),
      ...legsStance('#3E342B', '#5C3A21', '#D97736', false),
      path('M44 50 L80 50 L79 80 L45 80 Z', '#57534E'),
      // Short bronze mace in right hand
      path('M79 52 L93 60 L90 68 L76 60 Z', '#78716C'),
      path('M91 63 L98 37', 'none', '#78350F', 3.4),
      circle(99, 34, 6.5, '#D97736'),
      // Heavy oak-and-bronze kite-tower shield in front-left
      path('M22 52 L53 52 L51 86 L37 101 L24 86 Z', '#78350F', '#D97736', 2.8),
      path('M37 56 L37 94 M27 70 L48 70', 'none', '#D97706', 2.4),
      // Dome-capped iron kettle-sallet helm
      ...headPortrait('#DFB995', '#B78A62', '#334155', '#1C1917', 63, 38),
      path('M43 35 Q63 15 83 35 L87 38 L39 38 Z', '#94A3B8'),
    ],
  },
  spec_t1_arcanist: {
    accentHex: '#4BA3C7',
    secondaryHex: '#FEF3C7',
    nodes: [
      shadowBase(64, 117, 29),
      rect(49, 102, 10, 12, '#0F766E', 2),
      rect(69, 102, 10, 12, '#0F766E', 2),
      path('M43 52 L85 52 L89 106 L39 106 Z', '#0F766E'),
      path('M55 52 L73 52 L75 106 L53 106 Z', '#38BDF8'),
      rect(44, 73, 40, 5, '#FEF3C7', 1.5),
      // Parchment scroll bundle at hip
      rect(37, 74, 9, 16, '#FEF3C7', 2),
      // Luminous cyan crystal quill-rod in right hand
      path('M83 55 L97 64 L93 72 L79 62 Z', '#0F766E'),
      path('M95 69 L104 31', 'none', '#92400E', 3),
      poly('104,20 110,29 104,35 98,29', '#7DD3FC', '#0284C7', 2),
      // Scholar face + spectacles + flat cerulean mortar-beret cap
      ...headPortrait('#E4BFA0', '#BC8F6C', '#0284C7', '#1E293B', 64, 40),
      circle(59, 39, 3.6, 'none', '#FBBF24', 1.3),
      circle(69, 39, 3.6, 'none', '#FBBF24', 1.3),
      poly('43,27 64,20 85,27 64,33', '#0284C7'),
      rect(50, 29, 28, 5, '#0F766E', 1.5),
    ],
  },
  spec_t1_skirmisher: {
    accentHex: '#2FB573',
    secondaryHex: '#A7F3D0',
    nodes: [
      shadowBase(64, 117, 29),
      // Back quiver & arrows peeking over left shoulder
      rect(39, 31, 9, 22, '#78350F', 2, INK, 2, 1, 'rotate(-16 43 42)'),
      ...legsStance('#14532D', '#5C3A21', '#2FB573', false),
      path('M48 50 L80 50 L78 79 L50 79 Z', '#166534'),
      path('M52 50 L77 77', 'none', '#92400E', 3.5),
      // Recurve birch shortbow in right hand
      path('M81 53 L95 62 L91 69 L77 61 Z', '#DFB995'),
      path('M96 31 Q113 62 96 93', 'none', '#B45309', 3.8),
      path('M96 31 L96 93', 'none', '#E5E7EB', 1.3),
      // Belt dagger on left
      path('M46 53 L35 67 L40 72 L50 61 Z', '#DFB995'),
      poly('31,73 39,67 36,80', '#CBD5E1'),
      // Feather-pinned emerald hunter cap
      ...headPortrait('#DFB995', '#B78A62', '#10B981', '#14532D', 64, 37),
      path('M48 33 Q64 17 80 33 L78 36 L50 36 Z', '#15803D'),
      path('M44 26 Q53 16 58 28 Z', '#A7F3D0'),
    ],
  },

  // T3 -------------------------------------------------------------------------
  spec_t3_sequencer: {
    accentHex: '#F59E0B',
    secondaryHex: '#FEF08A',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#1E293B', '#0F172A', '#F59E0B', false),
      // Asymmetric amber half-cape
      path('M37 49 L64 52 L53 96 L30 90 Z', '#D97706'),
      path('M48 50 L80 50 L78 79 L50 79 Z', '#1E293B'),
      path('M58 50 L70 50 L68 79 L60 79 Z', '#F59E0B'),
      // Twin stiletto rapiers crossed in rhythm
      path('M47 53 L31 65 L36 72 L51 61 Z', '#E2C099'),
      path('M33 67 L15 35', 'none', '#F8FAFC', 2.8),
      circle(33, 67, 4, '#F59E0B'),
      path('M80 53 L95 65 L90 72 L76 61 Z', '#E2C099'),
      path('M93 67 L111 35', 'none', '#F8FAFC', 2.8),
      circle(93, 67, 4, '#F59E0B'),
      // Dual-tone fencer beret with twin brass tuning-pins
      ...headPortrait('#E2C099', '#B78A62', '#F59E0B', '#1E293B', 64, 37),
      ellipse(66, 26, 17, 6.5, '#D97706', INK, 2.2, 1, 'rotate(-10 66 26)'),
      path('M57 22 L54 12 M63 21 L62 11', 'none', '#FEF08A', 2),
    ],
  },
  spec_t3_tactician: {
    accentHex: '#E5A93C',
    secondaryHex: '#93C5FD',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#1E3A8A', '#1E293B', '#E5A93C', false),
      path('M45 50 L83 50 L81 82 L47 82 Z', '#1E3A8A'),
      path('M48 52 L80 52 L77 75 L51 75 Z', '#B91C1C'),
      // Rolled battle map tucked under left arm
      path('M45 53 L33 67 L39 73 L49 62 Z', '#1E3A8A'),
      rect(27, 62, 14, 7, '#FEF3C7', 2, INK, 2, 1, 'rotate(-24 34 65)'),
      // Brass command halberd-baton in right hand
      path('M82 53 L94 64 L90 71 L78 61 Z', '#1E3A8A'),
      path('M94 25 L94 114', 'none', '#E5A93C', 3.4),
      poly('94,16 104,26 94,35 88,26', '#CBD5E1'),
      // Brass-plumed bronze officer field-helm
      ...headPortrait('#DFB995', '#B78A62', '#1E3A8A', '#1E293B', 64, 38),
      path('M48 33 Q64 17 80 33 L79 37 L49 37 Z', '#D97706'),
      path('M58 20 Q68 9 79 20 Q72 24 60 22 Z', '#DC2626'),
    ],
  },
  spec_t3_alchemist: {
    accentHex: '#10B981',
    secondaryHex: '#84CC16',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#365314', '#451A03', '#84CC16', false),
      path('M43 52 L85 52 L89 102 L39 102 Z', '#3F6212'),
      // Diagonal potion-flask bandolier
      path('M47 52 L80 84', 'none', '#78350F', 4),
      circle(54, 59, 3.4, '#84CC16'),
      circle(63, 68, 3.4, '#F59E0B'),
      circle(72, 77, 3.4, '#38BDF8'),
      // Glass bubbling alembic flask held forward
      path('M82 55 L97 64 L93 72 L79 63 Z', '#3F6212'),
      circle(103, 62, 9, '#A3E635', '#E2E8F0', 2),
      rect(100, 48, 6, 7, '#E2E8F0', 1),
      circle(102, 43, 2.5, '#D9F99D', undefined, 0),
      circle(107, 40, 2, '#D9F99D', undefined, 0),
      path('M45 55 L34 69 L39 74 L48 63 Z', '#3F6212'),
      // Brass-rimmed green chemist goggles over leather cap
      ...headPortrait('#E2C099', '#B78A62', '#84CC16', '#365314', 64, 38),
      path('M49 32 Q64 18 79 32 L78 35 L50 35 Z', '#78350F'),
      circle(58, 34, 5.2, '#84CC16', '#D97706', 2),
      circle(70, 34, 5.2, '#84CC16', '#D97706', 2),
    ],
  },
  spec_t3_hexer: {
    accentHex: '#A855F7',
    secondaryHex: '#E9D5FF',
    nodes: [
      shadowBase(64, 117, 30),
      rect(48, 102, 11, 12, '#3B0764', 2),
      rect(69, 102, 11, 12, '#3B0764', 2),
      path('M41 53 L87 53 L91 107 L37 107 Z', '#3B0764'),
      // Bone-talisman fetishes draped across plum coat
      poly('52,55 56,64 49,64', '#FEF3C7'),
      poly('64,57 68,66 61,66', '#FEF3C7'),
      poly('76,55 79,64 72,64', '#FEF3C7'),
      // Gnarled curse-totem rod dripping violet mist on right
      path('M84 55 L97 65 L93 72 L80 62 Z', '#4C1D95'),
      path('M99 27 Q103 65 96 113', 'none', '#581C87', 3.6),
      circle(99, 25, 6.5, '#C084FC'),
      path('M99 32 Q94 38 99 44', 'none', '#E9D5FF', 2),
      // Jagged twilight-violet witch-cowl with stitched silver sigil
      ellipse(64, 40, 12, 12, '#0B0713'),
      circle(59, 39, 2.2, '#E879F9', undefined, 0),
      circle(69, 39, 2.2, '#E879F9', undefined, 0),
      path('M43 44 L48 22 L64 9 L80 22 L85 44 L76 49 L52 49 Z', '#581C87'),
      path('M64 14 L60 22 L68 22 Z', 'none', '#CBD5E1', 1.6),
    ],
  },
  spec_t3_houndkeeper: {
    accentHex: '#14B8A6',
    secondaryHex: '#CBD5E1',
    nodes: [
      shadowBase(50, 117, 25),
      shadowBase(96, 117, 17),
      path('M37 78 L34 106 L44 106 L48 81 Z', '#451A03'),
      path('M57 78 L64 106 L54 106 L49 81 Z', '#451A03'),
      rect(32, 98, 13, 16, '#1E293B', 2),
      rect(53, 98, 13, 16, '#1E293B', 2),
      path('M34 50 L62 50 L60 80 L36 80 Z', '#92400E'),
      // Wolf-pelt shoulder collar
      path('M30 48 Q48 59 66 48 L63 41 L33 41 Z', '#94A3B8'),
      // Brass horn whistle held in left hand
      path('M34 52 L22 61 L26 68 L36 60 Z', '#92400E'),
      poly('18,58 27,54 25,65', '#FBBF24'),
      // Chain leash & speckled grey hunting hound cub
      path('M61 53 L75 66 L71 72 L58 61 Z', '#92400E'),
      path('M74 68 L88 89', 'none', '#94A3B8', 2),
      ...headPortrait('#DFB995', '#B78A62', '#14B8A6', '#291D16', 48, 37),
      path('M35 32 Q48 19 61 32 Q55 26 48 27 Q41 26 35 32 Z', '#451A03'),
      // Speckled hound cub
      path('M82 97 L108 97 L110 108 L82 108 Z', '#64748B'),
      rect(83, 105, 5, 11, '#475569', 1.5),
      rect(99, 105, 5, 11, '#475569', 1.5),
      circle(88, 89, 8.5, '#94A3B8'),
      poly('81,82 84,74 88,81', '#475569'),
      circle(85, 88, 1.7, '#2DD4BF', INK, 1),
      circle(91, 88, 1.7, '#2DD4BF', INK, 1),
    ],
  },

  // T5 -------------------------------------------------------------------------
  spec_t5_spellblade: {
    accentHex: '#E5A93C',
    secondaryHex: '#60A5FA',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#1E3A8A', '#1E293B', '#E5A93C', false),
      // Split cobalt & gold coat
      path('M45 50 L64 50 L64 81 L46 81 Z', '#2563EB'),
      path('M64 50 L83 50 L82 81 L64 81 Z', '#D97706'),
      // Left arm floating blue ember sigil
      path('M45 53 L30 62 L35 69 L48 61 Z', '#2563EB'),
      circle(27, 56, 6.5, '#60A5FA', '#EFF6FF', 1.8),
      // Right arm wielding rune-etched glowing sword
      path('M82 53 L95 63 L90 71 L78 61 Z', '#D97706'),
      path('M93 65 L114 27 L110 23 L89 61 Z', '#93C5FD'),
      path('M88 60 L98 67', 'none', '#FBBF24', 3.2),
      // Gold-trimmed half fencing visor
      ...headPortrait('#E2C099', '#B78A62', '#38BDF8', '#1E293B', 64, 37),
      path('M49 32 Q64 20 79 32 L76 41 L64 38 L52 41 Z', '#E2E8F0', '#F59E0B', 2),
    ],
  },
  spec_t5_nightblade: {
    accentHex: '#10B981',
    secondaryHex: '#6EE7B7',
    nodes: [
      shadowBase(64, 117, 29),
      ...legsStance('#0F172A', '#020617', '#10B981', false),
      path('M46 50 L82 50 L79 80 L49 80 Z', '#0F172A'),
      path('M48 52 L64 67 L80 52', 'none', '#10B981', 2.4),
      // Left claw gauntlet
      path('M46 53 L31 64 L36 71 L49 62 Z', '#1E293B'),
      path('M31 68 L22 76 M34 71 L26 79', 'none', '#34D399', 2),
      // Reverse-gripped emerald katana-tanto
      path('M81 53 L95 63 L90 70 L77 61 Z', '#1E293B'),
      path('M93 67 L113 89 L109 93 L89 70 Z', '#34D399'),
      // Lower-face obsidian assassin mask with glowing jade ocular band
      ellipse(64, 37, 13, 14, '#111827'),
      rect(53, 33, 22, 6, '#052E16', 2),
      ellipse(59, 36, 2.5, 1.8, '#34D399', undefined, 0),
      ellipse(69, 36, 2.5, 1.8, '#34D399', undefined, 0),
      path('M50 31 Q64 16 78 31 L73 25 L64 28 L55 25 Z', '#020617'),
    ],
  },
  spec_t5_beastbinder: {
    accentHex: '#2DD4BF',
    secondaryHex: '#F59E0B',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#78350F', '#451A03', '#2DD4BF', false),
      // Leafy briar shaman poncho
      path('M38 51 L90 51 L86 84 L42 84 Z', '#0F766E'),
      path('M41 79 L49 87 L58 79 L66 87 L75 79 L85 85', 'none', '#2DD4BF', 2.2),
      // Curved bone totem-staff in left hand
      path('M30 29 L30 113', 'none', '#D6D3D1', 3.6),
      circle(30, 26, 6, '#F59E0B'),
      path('M43 55 L30 66 L34 72 L47 62 Z', '#DFB995'),
      // Perched turquoise-plumage falcon on right gauntlet!
      path('M84 55 L98 63 L95 70 L81 62 Z', '#78350F'),
      ellipse(98, 51, 6.5, 9, '#14B8A6'),
      poly('96,43 102,43 99,37', '#F59E0B'),
      poly('92,55 96,65 102,57', '#0F766E'),
      // Amber owl mask pushed onto forehead
      ...headPortrait('#DFB995', '#B78A62', '#14B8A6', '#451A03', 64, 38),
      path('M50 28 L64 19 L78 28 L72 34 L64 31 L56 34 Z', '#D97706'),
      circle(58, 27, 2.2, '#FEF08A', INK, 1),
      circle(70, 27, 2.2, '#FEF08A', INK, 1),
    ],
  },
  spec_t5_runeguard: {
    accentHex: '#F97316',
    secondaryHex: '#FDE047',
    nodes: [
      shadowBase(64, 117, 32),
      ...legsStance('#292524', '#44403C', '#F97316', true),
      path('M41 49 L87 49 L84 82 L44 82 Z', '#44403C'),
      // Rune-carved magma heater shield on left
      path('M20 51 L51 51 L49 84 L35 97 L22 84 Z', '#292524', '#F97316', 2.8),
      path('M35 58 L35 89 M27 72 L43 72', 'none', '#FBBF24', 2.5),
      // Magma hammer in right hand
      path('M84 53 L97 62 L93 70 L80 61 Z', '#44403C'),
      path('M96 66 L104 38', 'none', '#57534E', 3.6),
      rect(94, 24, 18, 14, '#292524', 2, '#F97316', 2.3),
      // Square obsidian volcanic great-helm with glowing magma rune across brow
      rect(47, 22, 34, 26, '#292524', 4),
      rect(53, 35, 22, 4.5, '#0C0A09', 1.5),
      path('M59 26 L64 32 L69 26', 'none', '#F97316', 2.4),
    ],
  },
  spec_t5_starweaver: {
    accentHex: '#60A5FA',
    secondaryHex: '#EFF6FF',
    nodes: [
      shadowBase(64, 117, 30),
      rect(48, 102, 11, 12, '#1E1B4B', 2),
      rect(69, 102, 11, 12, '#1E1B4B', 2),
      path('M40 52 L88 52 L93 107 L35 107 Z', '#1E3A8A'),
      path('M42 52 L64 71 L86 52 L77 83 L51 83 Z', '#60A5FA', '#EFF6FF', 2),
      // Floating twin prism lens-mirror focus cleanly in right palm
      path('M85 55 L97 64 L93 71 L81 62 Z', '#E2C099'),
      poly('104,35 113,47 104,59 95,47', '#93C5FD', '#EFF6FF', 2),
      poly('104,40 109,47 104,54 99,47', '#FFFFFF', undefined, 0),
      path('M43 55 L32 68 L37 74 L48 62 Z', '#E2C099'),
      // Flowing white hair & silver celestial circlet
      path('M45 31 Q42 56 48 64 M83 31 Q86 56 80 64', 'none', '#E2E8F0', 5),
      ...headPortrait('#E8D2BE', '#C5A28B', '#3B82F6', '#94A3B8', 64, 38),
      path('M49 29 Q64 23 79 29 L75 24 L64 26 L53 24 Z', '#CBD5E1'),
      circle(64, 24, 2.6, '#60A5FA'),
    ],
  },
  spec_t5_bloodsworn: {
    accentHex: '#EF4444',
    secondaryHex: '#FCA5A5',
    nodes: [
      shadowBase(64, 117, 30),
      ...legsStance('#1F2937', '#111827', '#EF4444', false),
      // Sleeveless scarred crimson-leather brigandine & jagged iron pauldrons
      path('M46 50 L82 50 L79 80 L49 80 Z', '#7F1D1D'),
      poly('36,48 50,47 47,58 34,55', '#4B5563'),
      poly('92,48 78,47 81,58 94,55', '#4B5563'),
      // Scarred arms + jagged curved crimson kukri blade
      path('M46 53 L34 65 L39 71 L49 61 Z', '#DEC3B4'),
      path('M82 53 L96 63 L91 70 L78 61 Z', '#DEC3B4'),
      path('M94 64 Q109 49 114 31 Q101 38 90 60 Z', '#EF4444'),
      // Pale scarred face with crimson blindfold ribbon sash!
      ...headPortrait('#DEC3B4', '#B5907E', '#EF4444', '#1F2937', 64, 37),
      rect(50, 32, 28, 6.5, '#DC2626', 1.5),
      path('M50 35 L35 42 L38 48 L51 39 Z', '#DC2626'),
      path('M51 28 Q64 17 77 28', 'none', '#1F2937', 5),
    ],
  },
  spec_t5_aegis: {
    accentHex: '#38BDF8',
    secondaryHex: '#E2E8F0',
    nodes: [
      shadowBase(64, 117, 32),
      ...legsStance('#1D4ED8', '#CBD5E1', '#38BDF8', false),
      path('M44 49 L84 49 L82 84 L46 84 Z', '#E2E8F0'),
      path('M58 50 L70 50 L68 84 L60 84 Z', '#38BDF8'),
      // Short spear in right hand
      path('M84 53 L96 64 L92 71 L80 61 Z', '#CBD5E1'),
      path('M96 24 L96 113', 'none', '#64748B', 3),
      poly('96,12 102,26 90,26', '#38BDF8'),
      // Luminous round mirror-aegis shield on left
      circle(36, 70, 19, '#1D4ED8', '#E2E8F0', 3.2),
      circle(36, 70, 11, '#7DD3FC', '#FFFFFF', 2),
      // Winged-brow silver barbute helm
      path('M49 30 Q64 14 79 30 L78 46 L50 46 Z', '#CBD5E1'),
      rect(59, 32, 10, 10, '#0F172A', 1),
      poly('47,29 36,19 49,23', '#38BDF8'),
      poly('81,29 92,19 79,23', '#38BDF8'),
    ],
  },

  // T7 -------------------------------------------------------------------------
  spec_t7_chronomancer: {
    accentHex: '#38BDF8',
    secondaryHex: '#D97706',
    nodes: [
      shadowBase(64, 117, 30),
      rect(48, 102, 11, 12, '#0F172A', 2),
      rect(69, 102, 11, 12, '#0F172A', 2),
      path('M42 52 L86 52 L90 107 L38 107 Z', '#1E293B'),
      // Hourglass bronze lapel trim
      poly('53,53 75,53 64,67', '#D97706'),
      poly('53,82 75,82 64,67', '#D97706'),
      // Handheld ornate brass & cyan hourglass chronometer
      path('M43 55 L29 64 L33 71 L46 62 Z', '#1E293B'),
      rect(18, 53, 14, 22, '#B45309', 2),
      poly('20,56 30,56 25,64', '#7DD3FC'),
      poly('20,72 30,72 25,64', '#38BDF8'),
      // Silver rapier-wand in right hand
      path('M84 55 L97 65 L93 72 L80 62 Z', '#1E293B'),
      path('M95 68 L113 33', 'none', '#E2E8F0', 2.8),
      // Clockwork hood & brass monocle
      ...headPortrait('#E2C099', '#B78A62', '#38BDF8', '#1E293B', 64, 38),
      circle(69, 37, 4.6, 'rgba(56, 189, 248, 0.35)', '#F59E0B', 2),
      path('M45 42 Q47 16 64 16 Q81 16 83 42 L77 32 L51 32 Z', '#0F172A', '#B45309', 2),
    ],
  },
  spec_t7_sunderer: {
    accentHex: '#EA580C',
    secondaryHex: '#94A3B8',
    nodes: [
      shadowBase(64, 117, 33),
      ...legsStance('#292524', '#44403C', '#EA580C', true),
      // Bare scarred warrior torso with heavy studded belt
      path('M44 50 L84 50 L80 80 L48 80 Z', '#D6A684'),
      rect(46, 70, 36, 10, '#451A03', 2),
      circle(54, 75, 2.2, '#EA580C'),
      circle(64, 75, 3.2, '#FBBF24'),
      circle(74, 75, 2.2, '#EA580C'),
      // Colossal jagged obsidian-orange two-handed maul
      path('M37 94 L94 26', 'none', '#57534E', 5),
      poly('80,14 108,26 101,42 75,28', '#292524', '#EA580C', 2.5),
      path('M44 52 L53 69 L45 74 L35 58 Z', '#D6A684'),
      path('M83 52 L73 67 L81 72 L91 58 Z', '#D6A684'),
      // Spiked iron jaw war-mask & fiery orange mohawk crest
      ...headPortrait('#D6A684', '#A67554', '#EA580C', '#1C1917', 64, 36),
      path('M51 37 L77 37 L74 49 L54 49 Z', '#44403C'),
      poly('58,23 64,8 70,23', '#EA580C'),
    ],
  },
  spec_t7_catalyst: {
    accentHex: '#FB923C',
    secondaryHex: '#FDE047',
    nodes: [
      shadowBase(64, 117, 31),
      // Twin copper condenser tanks strapped to back
      rect(37, 45, 10, 26, '#B45309', 3),
      rect(81, 45, 10, 26, '#B45309', 3),
      ...legsStance('#18181B', '#27272A', '#FB923C', false),
      path('M45 50 L83 50 L85 88 L43 88 Z', '#18181B', '#FB923C', 2),
      // Pressurized burning brazier-censer flail
      path('M83 54 L96 63 L92 70 L79 62 Z', '#27272A'),
      path('M95 66 L106 47', 'none', '#94A3B8', 2.6),
      path('M106 47 Q110 58 107 68', 'none', '#94A3B8', 2),
      circle(107, 74, 8, '#EA580C', '#FDE047', 2.2),
      path('M45 54 L33 67 L38 73 L48 62 Z', '#27272A'),
      // Smoky brass respirator-visor cowl
      path('M47 45 Q47 18 64 18 Q81 18 81 45 Z', '#27272A'),
      rect(52, 29, 24, 9, '#F97316', 2),
      circle(64, 41, 5.5, '#B45309'),
    ],
  },
  spec_t7_echoist: {
    accentHex: '#FBBF24',
    secondaryHex: '#F8FAFC',
    nodes: [
      shadowBase(64, 117, 32),
      ...legsStance('#F8FAFC', '#78350F', '#FBBF24', true),
      path('M46 50 L82 50 L80 81 L48 81 Z', '#F8FAFC'),
      rect(47, 73, 34, 6, '#FBBF24', 1.5),
      // Flowing golden wind ribbons
      path('M46 54 Q26 64 20 84', 'none', '#FBBF24', 3.4),
      path('M82 54 Q102 64 108 84', 'none', '#FBBF24', 3.4),
      // Dual brass-ringed iron tonfa/short-bo
      path('M46 54 L33 65 L38 71 L50 61 Z', '#E2C099'),
      path('M24 58 L39 76', 'none', '#78350F', 4),
      circle(27, 62, 3, '#FBBF24'),
      path('M82 54 L94 65 L89 71 L78 61 Z', '#E2C099'),
      path('M88 76 L104 58', 'none', '#78350F', 4),
      circle(100, 62, 3, '#FBBF24'),
      // Wide woven golden-bamboo kasa hat tilted cleanly over calm face
      ...headPortrait('#E2C099', '#B78A62', '#D97706', '#291D16', 64, 39),
      poly('31,32 64,14 97,32', '#D97706'),
      path('M42 29 L86 29', 'none', '#FEF08A', 2),
    ],
  },
  spec_t7_windrunner: {
    accentHex: '#34D399',
    secondaryHex: '#E0F2FE',
    nodes: [
      shadowBase(64, 117, 31),
      ...legsStance('#0F766E', '#064E3B', '#34D399', true),
      // Billowing seafoam scarf trailing left
      path('M48 49 Q25 46 15 62 Q28 63 49 58 Z', '#6EE7B7'),
      path('M47 51 L81 51 L78 78 L50 78 Z', '#0D9488'),
      // Twin curved gale feather fans
      path('M46 53 L31 64 L36 70 L49 61 Z', '#E2C099'),
      path('M20 55 Q27 46 36 59 L27 67 Z', '#A7F3D0'),
      path('M82 53 L97 64 L92 70 L79 61 Z', '#E2C099'),
      path('M93 58 Q105 42 114 55 L100 68 Z', '#A7F3D0'),
      // Aerodynamic mint-silver winglet goggles on forehead
      ...headPortrait('#E2C099', '#B78A62', '#10B981', '#064E3B', 64, 37),
      path('M48 31 Q64 17 80 31', 'none', '#065F46', 6),
      rect(50, 25, 28, 6, '#A7F3D0', 2),
      poly('49,26 39,18 50,22', '#E2E8F0'),
      poly('79,26 89,18 78,22', '#E2E8F0'),
    ],
  },
  spec_t7_reaper: {
    accentHex: '#10B981',
    secondaryHex: '#94A3B8',
    nodes: [
      shadowBase(64, 117, 31),
      ...legsStance('#111827', '#090D16', '#10B981', false),
      path('M41 52 L87 52 L91 104 L37 104 Z', '#1F2937', '#10B981', 2),
      // Long black-iron hooked executioner scythe-halberd on right
      path('M96 19 L93 114', 'none', '#374151', 3.8),
      path('M96 19 Q71 14 56 32 Q74 26 95 31 Z', '#94A3B8', '#10B981', 2),
      path('M84 55 L96 65 L92 72 L79 62 Z', '#111827'),
      path('M43 55 L32 68 L37 74 L48 63 Z', '#111827'),
      // Angular sharp grave-cowl with single crimson stitch scar
      ellipse(64, 38, 12, 12.5, '#090D16'),
      circle(59, 37, 2.1, '#34D399', undefined, 0),
      circle(69, 37, 2.1, '#34D399', undefined, 0),
      poly('43,45 50,21 64,12 78,21 85,45 77,48 51,48', '#1F2937'),
      path('M57 26 L70 30 M62 24 L65 32', 'none', '#EF4444', 1.5),
    ],
  },
  spec_t7_packmaster: {
    accentHex: '#2DD4BF',
    secondaryHex: '#E2E8F0',
    nodes: [
      shadowBase(50, 117, 25),
      shadowBase(98, 117, 19),
      path('M36 78 L33 106 L44 106 L48 81 Z', '#064E3B'),
      path('M57 78 L65 106 L54 106 L49 81 Z', '#064E3B'),
      rect(31, 98, 13, 16, '#1E293B', 2),
      rect(53, 98, 13, 16, '#1E293B', 2),
      // Heavy pine-pelt greatcoat & bear-fang collar
      path('M32 50 L64 50 L63 86 L33 86 Z', '#065F46'),
      path('M31 46 Q48 57 65 46 L62 41 L34 41 Z', '#E2E8F0'),
      poly('42,50 45,56 48,50', '#FFFFFF'),
      poly('50,50 53,56 56,50', '#FFFFFF'),
      // Commanding curved war-horn held up in left hand
      path('M34 53 L21 55 L22 63 L36 61 Z', '#065F46'),
      path('M18 55 Q12 42 22 33 Q24 44 24 55 Z', '#FEF3C7'),
      path('M62 54 L76 66 L71 72 L58 61 Z', '#065F46'),
      ...headPortrait('#DFB995', '#B78A62', '#2DD4BF', '#1E293B', 48, 36),
      path('M34 31 Q48 16 62 31 L56 26 L48 28 L40 26 Z', '#334155'),
      // Alert silver-grey timber wolf standing tall at boots
      path('M80 91 L110 91 L113 105 L80 105 Z', '#CBD5E1'),
      rect(81, 102, 6, 13, '#94A3B8', 2),
      rect(101, 102, 6, 13, '#94A3B8', 2),
      poly('85,84 96,75 104,88 90,94', '#E2E8F0'),
      poly('89,77 92,66 96,76', '#94A3B8'),
      poly('97,77 101,66 103,77', '#94A3B8'),
      circle(92, 83, 2, '#2DD4BF', INK, 1),
    ],
  },

  // T9 -------------------------------------------------------------------------
  spec_t9_juggernaut: {
    accentHex: '#DC2626',
    secondaryHex: '#D4A24C',
    nodes: [
      shadowBase(64, 117, 34),
      ...legsStance('#1F2937', '#111827', '#DC2626', true),
      // Layered crimson dread-plate cuirass
      path('M36 47 L92 47 L88 83 L40 83 Z', '#991B1B', '#1F2937', 2.6),
      rect(42, 71, 44, 9, '#1F2937', 2),
      // Flanged iron mace in right hand
      path('M88 54 L101 64 L96 71 L83 62 Z', '#374151'),
      path('M99 67 L107 34', 'none', '#1F2937', 3.6),
      circle(108, 31, 7.5, '#64748B', '#DC2626', 2),
      // Twin-pronged siege-ram wall shield on left
      path('M17 48 L48 48 L46 92 L32 102 L19 92 Z', '#1F2937', '#DC2626', 2.8),
      path('M32 54 L32 95', 'none', '#D4A24C', 2.6),
      // Domed crimson siege fortress helm with slit grate
      path('M45 31 Q64 14 83 31 L82 47 L46 47 Z', '#991B1B'),
      rect(52, 32, 24, 9, '#111827', 2),
      path('M57 32 L57 41 M64 32 L64 41 M71 32 L71 41', 'none', '#64748B', 1.8),
    ],
  },
  spec_t9_executioner: {
    accentHex: '#EF4444',
    secondaryHex: '#E2E8F0',
    nodes: [
      shadowBase(64, 117, 33),
      ...legsStance('#111827', '#090D16', '#EF4444', true),
      // Sleeveless butcher brigandine + iron forearm chains
      path('M44 50 L84 50 L81 82 L47 82 Z', '#18181B', '#EF4444', 2.2),
      path('M45 53 L32 65 L37 72 L49 61 Z', '#DFB995'),
      rect(30, 62, 9, 7, '#64748B', 1.5),
      // Gigantic double-bitted crimson-edged labrys greataxe held vertically on right
      path('M82 53 L95 64 L91 71 L78 61 Z', '#DFB995'),
      path('M97 14 L97 114', 'none', '#18181B', 4.5),
      path('M79 18 Q97 27 115 18 Q119 33 115 47 Q97 38 79 47 Q75 33 79 18 Z', '#64748B', '#EF4444', 2.4),
      // Heavy iron-studded crimson-black executioner sallet-hood
      path('M45 45 L49 20 L64 13 L79 20 L83 45 Z', '#18181B', '#EF4444', 2.2),
      rect(53, 33, 22, 5, '#09090B', 1.5),
      circle(59, 35.5, 1.9, '#EF4444', undefined, 0),
      circle(69, 35.5, 1.9, '#EF4444', undefined, 0),
    ],
  },
  spec_t9_grove_sage: {
    accentHex: '#818CF8',
    secondaryHex: '#4ADE80',
    nodes: [
      shadowBase(64, 117, 30),
      rect(48, 102, 11, 12, '#14532D', 2),
      rect(69, 102, 11, 12, '#14532D', 2),
      path('M39 52 L89 52 L94 107 L34 107 Z', '#15803D'),
      path('M43 53 L64 71 L85 53 L79 97 L49 97 Z', '#818CF8'),
      // Living spiral vine-staff topped with violet-amber seed pod on right
      path('M97 28 Q103 68 95 113', 'none', '#78350F', 3.8),
      ellipse(98, 22, 6.5, 9, '#A78BFA', '#4ADE80', 2.2),
      path('M83 55 L97 65 L93 72 L80 62 Z', '#E2C099'),
      path('M44 55 L32 69 L37 74 L48 63 Z', '#E2C099'),
      // Crown of woven living oak-boughs & violet wildflowers (no animal antlers)
      ...headPortrait('#E2C099', '#B78A62', '#818CF8', '#14532D', 64, 38),
      path('M47 29 Q64 20 81 29', 'none', '#166534', 4.5),
      circle(52, 24, 3.2, '#A78BFA'),
      circle(64, 21, 3.6, '#FDE047'),
      circle(76, 24, 3.2, '#A78BFA'),
    ],
  },
  spec_t9_judicator: {
    accentHex: '#F59E0B',
    secondaryHex: '#F1F5F9',
    nodes: [
      shadowBase(64, 117, 31),
      ...legsStance('#B91C1C', '#E2E8F0', '#F59E0B', false),
      path('M43 49 L85 49 L82 86 L46 86 Z', '#F8FAFC', '#F59E0B', 2.4),
      // Crimson justice-scales motif on chest
      path('M54 61 L74 61 M64 56 L64 73', 'none', '#B91C1C', 2.2),
      circle(54, 67, 3.2, '#F59E0B'),
      circle(74, 67, 3.2, '#F59E0B'),
      // Tall double-pointed solar halberd-pike on right
      path('M96 15 L96 114', 'none', '#D97706', 3.6),
      poly('96,9 107,23 96,35 85,23', '#FEF08A', '#B91C1C', 2),
      path('M83 54 L96 64 L92 71 L79 61 Z', '#F8FAFC'),
      path('M44 54 L33 67 L38 73 L48 62 Z', '#F8FAFC'),
      // Gilded tall pointed inquisitor mitre-helm (no floating ring)
      path('M49 46 L52 24 L64 9 L76 24 L79 46 Z', '#F59E0B', INK, 2.3),
      rect(54, 33, 20, 5, '#0F172A', 1.5),
      path('M64 13 L64 31', 'none', '#B91C1C', 2.4),
    ],
  },
  spec_t9_houndmaster: {
    accentHex: '#A855F7',
    secondaryHex: '#D97706',
    nodes: [
      shadowBase(50, 117, 25),
      shadowBase(98, 117, 18),
      path('M37 78 L34 106 L44 106 L48 81 Z', '#3B0764'),
      path('M57 78 L65 106 L54 106 L49 81 Z', '#3B0764'),
      rect(32, 98, 13, 16, '#1E1B4B', 2),
      rect(53, 98, 13, 16, '#1E1B4B', 2),
      // Plum & gold desert-marshal coat
      path('M33 50 L63 50 L61 84 L35 84 Z', '#6B21A8', '#F59E0B', 2),
      // Twin obsidian curved sickles
      path('M34 52 L22 61 L26 68 L36 60 Z', '#DFB995'),
      path('M22 62 Q11 49 18 37 Q17 48 25 60 Z', '#18181B', '#A855F7', 1.8),
      path('M62 53 L75 65 L70 71 L58 61 Z', '#DFB995'),
      path('M73 66 Q84 54 78 42 Q78 52 70 64 Z', '#18181B', '#A855F7', 1.8),
      // Jackal-ear bronze war-mask pushed half-up revealing sharp warrior eyes
      ...headPortrait('#C6946B', '#966844', '#FBBF24', '#1E1B4B', 48, 37),
      path('M35 31 L48 22 L61 31 L56 34 L40 34 Z', '#D97706'),
      poly('37,27 39,13 44,24', '#1E1B4B', '#F59E0B', 1.8),
      poly('59,27 57,13 52,24', '#1E1B4B', '#F59E0B', 1.8),
      // Sleek dark-violet desert hound at boots
      path('M83 94 L110 94 L112 106 L83 106 Z', '#3B0764'),
      rect(84, 103, 5, 13, '#1E1B4B', 1.5),
      rect(101, 103, 5, 13, '#1E1B4B', 1.5),
      poly('87,86 98,79 103,92 90,94', '#581C87'),
      poly('91,81 94,69 97,80', '#D97706'),
      circle(92, 85, 1.9, '#FBBF24', INK, 1),
    ],
  },
  spec_t9_phantom: {
    accentHex: '#C084FC',
    secondaryHex: '#E9D5FF',
    nodes: [
      shadowBase(64, 117, 29),
      // Tattered dusk-violet tailcoat blending into smoke wisps
      path('M42 50 L86 50 L92 103 L77 94 L64 106 L51 94 L36 103 Z', '#18181B', '#C084FC', 2),
      path('M51 82 L47 109 M77 82 L81 109', 'none', '#4C1D95', 6),
      // Spiked shadow collar
      poly('41,49 48,37 54,49', '#3B0764'),
      poly('87,49 80,37 74,49', '#3B0764'),
      // Dual glowing silver-lilac crescent phantom karambits
      path('M44 53 L30 64 L35 71 L48 61 Z', '#3B0764'),
      path('M30 66 Q16 58 19 44 Q23 55 32 62 Z', '#E9D5FF'),
      path('M84 53 L98 64 L93 71 L80 61 Z', '#3B0764'),
      path('M98 66 Q112 58 109 44 Q105 55 96 62 Z', '#E9D5FF'),
      // Translucent-edged lavender-black phantom opera half-mask
      ellipse(64, 37, 12.5, 13.5, '#09090B'),
      path('M51 35 Q64 25 77 35 L73 41 L55 41 Z', '#E9D5FF', '#7E22CE', 1.8),
      circle(59, 36, 2.2, '#C084FC', undefined, 0),
      circle(69, 36, 2.2, '#C084FC', undefined, 0),
    ],
  },
  spec_t9_paragon: {
    accentHex: '#FBBF24',
    secondaryHex: '#2563EB',
    nodes: [
      shadowBase(64, 117, 32),
      ...legsStance('#2563EB', '#F8FAFC', '#FBBF24', false),
      // Balanced pearl-white, sapphire & radiant-gold triaxial mantle (NO world-orb rings)
      path('M38 51 L90 51 L94 94 L34 94 Z', '#1D4ED8'),
      path('M45 50 L83 50 L80 82 L48 82 Z', '#F8FAFC', '#FBBF24', 2.4),
      poly('56,52 72,52 64,74', '#FBBF24'),
      // Gilded spell-buckler on left
      path('M45 54 L33 65 L38 72 L49 62 Z', '#F8FAFC'),
      circle(31, 69, 12, '#FBBF24', '#2563EB', 2.5),
      circle(31, 69, 5, '#EFF6FF'),
      // Balanced radiant greatsword in right hand
      path('M83 54 L96 64 L92 71 L79 62 Z', '#F8FAFC'),
      path('M95 66 L112 22 L106 19 L89 62 Z', '#FEF08A', '#D97706', 2),
      path('M88 60 L99 67', 'none', '#D97706', 3.4),
      // Crowned golden-laurel champion diadem over radiant warm-bronze visage
      ...headPortrait('#E2B892', '#B78A62', '#2563EB', '#1E293B', 64, 37),
      path('M49 29 Q64 21 79 29 L75 21 L69 25 L64 17 L59 25 L53 21 Z', '#FBBF24'),
    ],
  },
};

export const CUSTOM_SVG_SPRITES: Record<CustomSvgSpriteKey, CustomSvgSpriteDef> = {
  monk_t10_nirvana_sovereign: MONK_GRANDMASTER,
  monk_t9_astral_bodhisattva: MONK_BODHISATTVA,
  warden_t9_primordial_druid: WARDEN_CHIMERA_BINDER,
  warrior_t8_paladin: WARRIOR_TITAN,
  mage_t8_calamity: MAGE_TRINITY_INVOKER,
  mage_t9_celestial: MAGE_COSMOS_MAGUS,
  mage_t10_pangaean: MAGE_PRIME,
  sword_dancer_t8_astral: SWORD_DANCER_ASTRAL,
  sword_dancer_t10_ansei: SWORD_DANCER_ANSEI,
  blood_mage_t10_nosferatu_archon: BLOOD_MAGE_COUNT,
  blood_mage_t10_count: BLOOD_MAGE_COUNT,
  ...SPEC_SPRITES,
};

export const SPECIALISATION_SVG_SPRITE_KEYS = Object.keys(SPEC_SPRITES) as (keyof typeof SPEC_SPRITES)[];

export function isCustomSvgSpriteKey(key: string): key is CustomSvgSpriteKey {
  return key in CUSTOM_SVG_SPRITES;
}

const customSvgCanvasCache = new Map<string, HTMLCanvasElement>();

function applyCanvasGradOrColor(
  ctx: CanvasRenderingContext2D,
  paint: string,
  gradMap: Map<string, CanvasGradient>,
  fallbackColor: string
): string | CanvasGradient {
  if (paint.startsWith('url(#') && paint.endsWith(')')) {
    const id = paint.slice(5, -1);
    return gradMap.get(id) ?? fallbackColor;
  }
  return paint;
}

function buildCanvasGradientMap(
  ctx: CanvasRenderingContext2D,
  def: CustomSvgSpriteDef,
  size: number
): Map<string, CanvasGradient> {
  const map = new Map<string, CanvasGradient>();
  if (!def.defs) return map;
  const pct = (val: string | undefined, fallback: number): number => {
    if (!val) return fallback * size;
    if (val.endsWith('%')) {
      return (parseFloat(val) / 100) * size;
    }
    return parseFloat(val) * (size / 128);
  };
  for (const g of def.defs) {
    const cg = ctx.createLinearGradient(
      pct(g.x1, 0),
      pct(g.y1, 0),
      pct(g.x2, 1),
      pct(g.y2, 1)
    );
    for (const st of g.stops) {
      const off = st.offset.endsWith('%') ? parseFloat(st.offset) / 100 : parseFloat(st.offset);
      cg.addColorStop(Math.max(0, Math.min(1, off)), st.color);
    }
    map.set(g.id, cg);
  }
  return map;
}

function drawPolygonCanvas(
  ctx: CanvasRenderingContext2D,
  pointsStr: string
): void {
  const nums = pointsStr
    .trim()
    .split(/[\s,]+/)
    .map((n) => parseFloat(n))
    .filter((n) => !Number.isNaN(n));
  if (nums.length < 4) return;
  ctx.beginPath();
  ctx.moveTo(nums[0], nums[1]);
  for (let i = 2; i + 1 < nums.length; i += 2) {
    ctx.lineTo(nums[i], nums[i + 1]);
  }
  ctx.closePath();
}

function parseRotateTransform(transform?: string): [number, number, number] | null {
  if (!transform) return null;
  const m = /rotate\(\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\)/.exec(transform);
  if (!m) return null;
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
}

export function getCustomSvgHeroCanvas(key: string): HTMLCanvasElement | null {
  if (!isCustomSvgSpriteKey(key)) return null;
  const cached = customSvgCanvasCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const def = CUSTOM_SVG_SPRITES[key];
  const scale = size / 128;
  ctx.save();
  ctx.scale(scale, scale);

  const gradMap = buildCanvasGradientMap(ctx, def, 128);

  for (const node of def.nodes) {
    ctx.save();
    if (node.opacity !== undefined) {
      ctx.globalAlpha = node.opacity;
    }

    const rot = 'transform' in node ? parseRotateTransform(node.transform) : null;
    if (rot) {
      ctx.translate(rot[1], rot[2]);
      ctx.rotate((rot[0] * Math.PI) / 180);
      ctx.translate(-rot[1], -rot[2]);
    }

    const hasFill = Boolean(node.fill && node.fill !== 'none');
    const hasStroke = Boolean(node.stroke && (node.strokeWidth ?? 0) > 0);

    if (node.type === 'path') {
      if (typeof Path2D !== 'undefined') {
        const p2d = new Path2D(node.d);
        if (hasFill && node.fill) {
          ctx.fillStyle = applyCanvasGradOrColor(ctx, node.fill, gradMap, def.accentHex);
          ctx.fill(p2d);
        }
        if (hasStroke && node.stroke) {
          ctx.strokeStyle = applyCanvasGradOrColor(ctx, node.stroke, gradMap, INK);
          ctx.lineWidth = node.strokeWidth ?? 2.2;
          ctx.lineCap = node.strokeLinecap ?? 'round';
          ctx.lineJoin = node.strokeLinejoin ?? 'round';
          ctx.stroke(p2d);
        }
      }
    } else if (node.type === 'circle') {
      ctx.beginPath();
      ctx.arc(node.cx, node.cy, node.r, 0, Math.PI * 2);
      if (hasFill && node.fill) {
        ctx.fillStyle = applyCanvasGradOrColor(ctx, node.fill, gradMap, def.accentHex);
        ctx.fill();
      }
      if (hasStroke && node.stroke) {
        ctx.strokeStyle = applyCanvasGradOrColor(ctx, node.stroke, gradMap, INK);
        ctx.lineWidth = node.strokeWidth ?? 2.2;
        ctx.stroke();
      }
    } else if (node.type === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(node.cx, node.cy, node.rx, node.ry, 0, 0, Math.PI * 2);
      if (hasFill && node.fill) {
        ctx.fillStyle = applyCanvasGradOrColor(ctx, node.fill, gradMap, def.accentHex);
        ctx.fill();
      }
      if (hasStroke && node.stroke) {
        ctx.strokeStyle = applyCanvasGradOrColor(ctx, node.stroke, gradMap, INK);
        ctx.lineWidth = node.strokeWidth ?? 2.2;
        ctx.stroke();
      }
    } else if (node.type === 'rect') {
      ctx.beginPath();
      const r = Math.min(node.rx ?? 0, node.width / 2, node.height / 2);
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(node.x, node.y, node.width, node.height, r);
      } else {
        ctx.rect(node.x, node.y, node.width, node.height);
      }
      if (hasFill && node.fill) {
        ctx.fillStyle = applyCanvasGradOrColor(ctx, node.fill, gradMap, def.accentHex);
        ctx.fill();
      }
      if (hasStroke && node.stroke) {
        ctx.strokeStyle = applyCanvasGradOrColor(ctx, node.stroke, gradMap, INK);
        ctx.lineWidth = node.strokeWidth ?? 2.2;
        ctx.stroke();
      }
    } else if (node.type === 'polygon') {
      drawPolygonCanvas(ctx, node.points);
      if (hasFill && node.fill) {
        ctx.fillStyle = applyCanvasGradOrColor(ctx, node.fill, gradMap, def.accentHex);
        ctx.fill();
      }
      if (hasStroke && node.stroke) {
        ctx.strokeStyle = applyCanvasGradOrColor(ctx, node.stroke, gradMap, INK);
        ctx.lineWidth = node.strokeWidth ?? 2.2;
        ctx.lineJoin = node.strokeLinejoin ?? 'round';
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  ctx.restore();
  customSvgCanvasCache.set(key, canvas);
  return canvas;
}

export function CustomSvgSpriteElement({
  spriteKey,
  size,
  className = '',
  showAura = false,
}: {
  spriteKey: CustomSvgSpriteKey;
  size: number;
  className?: string;
  showAura?: boolean;
}): ReactNode {
  const def = CUSTOM_SVG_SPRITES[spriteKey];
  const auraGradId = `svg_aura_${spriteKey}`;
  const children: ReactNode[] = [];

  const defNodes: ReactNode[] = [];
  if (showAura) {
    defNodes.push(
      createElement(
        'radialGradient',
        { id: auraGradId, key: 'auraGrad', cx: '50%', cy: '54%', r: '48%' },
        createElement('stop', { offset: '0%', stopColor: def.accentHex, stopOpacity: 0.28 }),
        createElement('stop', { offset: '68%', stopColor: def.secondaryHex, stopOpacity: 0.08 }),
        createElement('stop', { offset: '100%', stopColor: def.accentHex, stopOpacity: 0 })
      )
    );
  }
  if (def.defs) {
    for (const g of def.defs) {
      defNodes.push(
        createElement(
          'linearGradient',
          {
            id: `${spriteKey}_${g.id}`,
            key: g.id,
            x1: g.x1 ?? '0%',
            y1: g.y1 ?? '0%',
            x2: g.x2 ?? '100%',
            y2: g.y2 ?? '100%',
          },
          g.stops.map((st, idx) =>
            createElement('stop', {
              key: idx,
              offset: st.offset,
              stopColor: st.color,
              stopOpacity: st.opacity,
            })
          )
        )
      );
    }
  }
  if (defNodes.length > 0) {
    children.push(createElement('defs', { key: 'defs' }, defNodes));
  }
  if (showAura) {
    children.push(
      createElement('circle', {
        key: 'aura_circle',
        cx: 64,
        cy: 68,
        r: 56,
        fill: `url(#${auraGradId})`,
      })
    );
  }

  const resolveFillOrStroke = (val: string | undefined): string | undefined => {
    if (!val) return undefined;
    if (val.startsWith('url(#') && val.endsWith(')')) {
      return `url(#${spriteKey}_${val.slice(5, -1)})`;
    }
    return val;
  };

  def.nodes.forEach((n, idx) => {
    const common = {
      key: `n_${idx}`,
      fill: resolveFillOrStroke(n.fill) ?? 'none',
      stroke: resolveFillOrStroke(n.stroke),
      strokeWidth: n.stroke ? n.strokeWidth : undefined,
      opacity: n.opacity,
    };
    if (n.type === 'path') {
      children.push(
        createElement('path', {
          ...common,
          d: n.d,
          strokeLinecap: n.strokeLinecap ?? 'round',
          strokeLinejoin: n.strokeLinejoin ?? 'round',
        })
      );
    } else if (n.type === 'circle') {
      children.push(
        createElement('circle', {
          ...common,
          cx: n.cx,
          cy: n.cy,
          r: n.r,
        })
      );
    } else if (n.type === 'ellipse') {
      children.push(
        createElement('ellipse', {
          ...common,
          cx: n.cx,
          cy: n.cy,
          rx: n.rx,
          ry: n.ry,
          transform: n.transform,
        })
      );
    } else if (n.type === 'rect') {
      children.push(
        createElement('rect', {
          ...common,
          x: n.x,
          y: n.y,
          width: n.width,
          height: n.height,
          rx: n.rx,
          transform: n.transform,
        })
      );
    } else if (n.type === 'polygon') {
      children.push(
        createElement('polygon', {
          ...common,
          points: n.points,
          strokeLinejoin: n.strokeLinejoin ?? 'round',
        })
      );
    }
  });

  return createElement(
    'svg',
    {
      viewBox: '0 0 128 128',
      width: size,
      height: size,
      className: `shrink-0 ${className}`.trim(),
      'aria-hidden': true,
    },
    children
  );
}
