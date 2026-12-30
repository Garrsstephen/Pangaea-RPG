let terrainPatternVersion = 1;
// Client-side 3x3 sprite sheet slicer, chroma-key processor & world-locked terrain pattern cache
// for all 64-bit retro pixel art structures, trees, mountains, ships, chests, flora bits & ground textures.
// Never imports binary image files directly so Node/tsx tooling remains unaffected.

import { BiomeId, TileType } from '../../data/worldData';
import {
  createCoalescedNotifier,
  disposeCanvas,
  enqueueImageLoad,
} from './hdSpriteQueue';
import {
  cropAndFinalizePixelSprite,
  stripWhiteHaloAndSnapAlpha,
} from './spriteEdgeCleaner';

export type HdEnvPropKey =
  | 'struct_port_house'
  | 'struct_spell_shop'
  | 'struct_obelisk'
  | 'struct_shrine_fountain'
  | 'struct_stone_circle'
  | 'struct_clay_ruin'
  | 'struct_ziggurat'
  | 'struct_sun_temple'
  | 'struct_stepwell'
  | 'struct_pagoda'
  | 'struct_labyrinth'
  | 'struct_forum'
  | 'prop_ship_galleon'
  | 'prop_chest_closed'
  | 'prop_chest_open'
  | 'prop_mountain_peak'
  | 'prop_mesa_cliff'
  | 'prop_volcanic_crag'
  | 'tree_pine'
  | 'tree_oak'
  | 'tree_cherry'
  | 'tree_jungle'
  | 'tree_acacia'
  | 'prop_cactus'
  | 'prop_wildflowers'
  | 'prop_reeds_marsh'
  | 'prop_boulder_snow'
  | 'struct_town_citadel'
  | 'struct_portal_aegean'
  | 'struct_portal_hell'
  | 'struct_astral_spire'
  | 'struct_pale_bastion'
  | 'struct_gates_tartarus'
  | 'struct_colosseum'
  | 'prop_waystone'
  | 'prop_merchant_wagon'
  | 'bldg_civic_keep'
  | 'bldg_inn'
  | 'bldg_smithy'
  | 'bldg_provisioner'
  | 'bldg_scriptorium'
  | 'bldg_bounty_hall'
  | 'bldg_duelist_pavilion'
  | 'bldg_apothecary'
  | 'bldg_garrison'
  | 'bldg_cottage'
  | 'bldg_storehouse'
  | 'bldg_watchtower'
  | 'bldg_windmill'
  | 'bldg_chapel'
  | 'bldg_corner_watchtower'
  | 'bldg_curtain_wall_h'
  | 'bldg_curtain_wall_v'
  | 'bldg_citadel_gate'
  | 'portal_pale_bastion_gate'
  | 'bastion_throne_keep'
  | 'bastion_hall_portal'
  | 'bastion_gothic_wing'
  | 'bastion_wing_conquest'
  | 'bastion_wing_war'
  | 'bastion_wing_famine'
  | 'bastion_wing_death'
  | 'bastion_wall_h'
  | 'bastion_wall_v'
  | 'bastion_corner_tower'
  | 'bastion_archway'
  | 'bastion_crystal_spire'
  | 'bastion_pale_altar_bldg'
  | 'bastion_stronghold_hall'
  | 'bastion_crafting_forge_bldg'
  | 'bastion_training_altar'
  | 'bastion_death_throne'
  | 'portal_astral_spire_gate'
  | 'astral_archive_citadel'
  | 'astral_spire_tower'
  | 'astral_wall_h'
  | 'astral_wall_v'
  | 'astral_corner_tower'
  | 'astral_aquarius_leader'
  | 'obs_ruin_wall_stone'
  | 'obs_ruin_wall_marble'
  | 'obs_ruin_wall_sandstone'
  | 'obs_ruin_pillar_stone'
  | 'obs_ruin_pillar_marble'
  | 'obs_ruin_pillar_astral'
  | 'obs_cliff_ridge_rock'
  | 'obs_cliff_ridge_frost'
  | 'obs_cliff_ridge_arid'
  | 'obs_tree_cluster_temperate'
  | 'obs_tree_cluster_frost'
  | 'obs_tree_cluster_cherry'
  | 'obs_tree_cluster_jungle'
  | 'obs_hedge_wall_moss'
  | 'obs_hedge_wall_frost'
  | 'obs_boulder_moss'
  | 'obs_boulder_frost'
  | 'obs_boulder_arid'
  | 'prop_dungeon_brazier'
  | 'prop_astral_brazier'
  | 'prop_zone_waypoint'
  | 'prop_zone_gate_arch'
  | 'prop_dungeon_shrine_altar'
  | 'prop_bone_cairn'
  | 'prop_moss_archway'
  | 'prop_loot_urn_cache'
  | 'prop_rune_monolith';

export type HdTerrainSwatchKey =
  | 'terrain_meadow'
  | 'terrain_water'
  | 'terrain_sand'
  | 'terrain_tundra'
  | 'terrain_savanna'
  | 'terrain_jungle_floor'
  | 'terrain_red_outback'
  | 'terrain_road_cobble'
  | 'terrain_road_dirt'
  | 'terrain_road_sand'
  | 'terrain_road_weathered_stone'
  | 'terrain_prairie'
  | 'terrain_ruin_stone'
  | 'terrain_mountain_rock'
  | 'terrain_arcane_slate'
  | 'terrain_savathun_flagstone'
  | 'terrain_savathun_water'
  | 'terrain_bastion_obsidian_court'
  | 'terrain_bastion_storm_sky'
  | 'terrain_throne_ivory_court'
  | 'terrain_throne_mist'
  | 'terrain_astral_flagstone'
  | 'terrain_astral_void'
  | 'terrain_dungeon_flagstone'
  | 'terrain_dungeon_moss_stone'
  | 'terrain_dungeon_crypt_slate'
  | 'terrain_dungeon_marble_court'
  | 'terrain_dungeon_sandstone_floor'
  | 'terrain_dungeon_frost_stone'
  | 'terrain_dungeon_astral_tile'
  | 'terrain_dungeon_crimson_brick'
  | 'terrain_dungeon_mire_earth';

interface EnvPropSheetSpec {
  url: string;
  grid?: 2 | 3;
  chromaKey?: 'white' | 'magenta';
  slots: readonly HdEnvPropKey[];
}

const ENV_PROP_SHEETS: readonly EnvPropSheetSpec[] = [
  {
    url: '/src/assets/images/env_sheet_structures_1_1795795316338.webp',
    slots: [
      'struct_port_house',
      'struct_spell_shop',
      'struct_obelisk',
      'struct_shrine_fountain',
      'struct_stone_circle',
      'struct_clay_ruin',
      'struct_ziggurat',
      'struct_sun_temple',
      'struct_stepwell',
    ],
  },
  {
    url: '/src/assets/images/env_sheet_structures_2_1795795317959.webp',
    slots: [
      'struct_pagoda',
      'struct_labyrinth',
      'struct_forum',
      'prop_ship_galleon',
      'prop_chest_closed',
      'prop_chest_open',
      'prop_mountain_peak',
      'prop_mesa_cliff',
      'prop_volcanic_crag',
    ],
  },
  {
    url: '/src/assets/images/env_sheet_trees_flora_1795795319425.webp',
    slots: [
      'tree_pine',
      'tree_oak',
      'tree_cherry',
      'tree_jungle',
      'tree_acacia',
      'prop_cactus',
      'prop_wildflowers',
      'prop_reeds_marsh',
      'prop_boulder_snow',
    ],
  },
  {
    url: '/src/assets/images/env_sheet_landmarks_1796400503323.webp',
    slots: [
      'struct_town_citadel',
      'struct_portal_aegean',
      'struct_portal_hell',
      'struct_astral_spire',
      'struct_pale_bastion',
      'struct_gates_tartarus',
      'struct_colosseum',
      'prop_waystone',
      'prop_merchant_wagon',
    ],
  },
  {
    url: '/src/assets/images/env_sheet_buildings_guild_1796400505448.webp',
    slots: [
      'bldg_civic_keep',
      'bldg_inn',
      'bldg_smithy',
      'bldg_provisioner',
      'bldg_scriptorium',
      'bldg_bounty_hall',
      'bldg_duelist_pavilion',
      'bldg_apothecary',
      'bldg_garrison',
    ],
  },
  {
    url: '/src/assets/images/env_sheet_buildings_world_1796400506034.webp',
    slots: [
      'bldg_cottage',
      'bldg_storehouse',
      'bldg_watchtower',
      'bldg_windmill',
      'bldg_chapel',
      'bldg_corner_watchtower',
      'bldg_curtain_wall_h',
      'bldg_curtain_wall_v',
      'bldg_citadel_gate',
    ],
  },
  {
    url: '/src/assets/images/throne_wall_arch_hedge_quad_1796601956492.webp',
    grid: 2,
    slots: [
      'bastion_corner_tower',
      'bastion_wall_h',
      'bastion_wall_v',
      'bastion_archway',
    ],
  },
  {
    url: '/src/assets/images/throne_gate_altars_quad_1796601958898.webp',
    grid: 2,
    slots: [
      'bastion_hall_portal',
      'bastion_training_altar',
      'bastion_pale_altar_bldg',
      'bastion_stronghold_hall',
    ],
  },
  {
    url: '/src/assets/images/throne_horsemen_wings_quad_1796601959222.webp',
    grid: 2,
    slots: [
      'bastion_wing_conquest',
      'bastion_wing_war',
      'bastion_wing_famine',
      'bastion_wing_death',
    ],
  },
  {
    url: '/src/assets/images/dungeon_obstacles_stone_sheet_1797698866266.webp',
    grid: 3,
    chromaKey: 'magenta',
    slots: [
      'obs_ruin_wall_stone',
      'obs_ruin_wall_marble',
      'obs_ruin_wall_sandstone',
      'obs_ruin_pillar_stone',
      'obs_ruin_pillar_marble',
      'obs_ruin_pillar_astral',
      'obs_cliff_ridge_rock',
      'obs_cliff_ridge_frost',
      'obs_cliff_ridge_arid',
    ],
  },
  {
    url: '/src/assets/images/dungeon_obstacles_nature_sheet_1797698867930.webp',
    grid: 3,
    chromaKey: 'magenta',
    slots: [
      'obs_tree_cluster_temperate',
      'obs_tree_cluster_frost',
      'obs_tree_cluster_cherry',
      'obs_tree_cluster_jungle',
      'obs_hedge_wall_moss',
      'obs_hedge_wall_frost',
      'obs_boulder_moss',
      'obs_boulder_frost',
      'obs_boulder_arid',
    ],
  },
  {
    url: '/src/assets/images/dungeon_props_shrines_sheet_1797698870097.webp',
    grid: 3,
    chromaKey: 'magenta',
    slots: [
      'prop_dungeon_brazier',
      'prop_astral_brazier',
      'prop_zone_waypoint',
      'prop_zone_gate_arch',
      'prop_dungeon_shrine_altar',
      'prop_bone_cairn',
      'prop_moss_archway',
      'prop_loot_urn_cache',
      'prop_rune_monolith',
    ],
  },
];

const GROUND_TILE_SLOTS: readonly HdTerrainSwatchKey[] = [
  'terrain_meadow',
  'terrain_water',
  'terrain_sand',
  'terrain_tundra',
  'terrain_savanna',
  'terrain_jungle_floor',
  'terrain_red_outback',
  'terrain_road_cobble',
  'terrain_prairie',
  'terrain_ruin_stone',
  'terrain_mountain_rock',
  'terrain_arcane_slate',
  'terrain_savathun_flagstone',
  'terrain_savathun_water',
  'terrain_bastion_obsidian_court',
  'terrain_bastion_storm_sky',
  'terrain_throne_ivory_court',
  'terrain_throne_mist',
  'terrain_astral_flagstone',
  'terrain_astral_void',
  'terrain_road_dirt',
  'terrain_road_sand',
  'terrain_road_weathered_stone',
  'terrain_dungeon_flagstone',
  'terrain_dungeon_moss_stone',
  'terrain_dungeon_crypt_slate',
  'terrain_dungeon_marble_court',
  'terrain_dungeon_sandstone_floor',
  'terrain_dungeon_frost_stone',
  'terrain_dungeon_astral_tile',
  'terrain_dungeon_crimson_brick',
  'terrain_dungeon_mire_earth',
];

const SINGLE_ENV_PROP_URLS: Partial<Record<HdEnvPropKey, string>> = {
  portal_pale_bastion_gate: '/src/assets/images/portal_iceland_bastion_1796419628085.webp',
  bastion_throne_keep: '/src/assets/images/bastion_hall_portal_hd_1796600750052.webp',
  bastion_gothic_wing: '/src/assets/images/pale_bastion_gothic_wing_1796419629880.webp',
  struct_pale_bastion: '/src/assets/images/bastion_hall_portal_hd_1796600750052.webp',
  bastion_crystal_spire: '/src/assets/images/bastion_corner_tower_1796421504246.webp',
  bastion_crafting_forge_bldg: '/src/assets/images/runic_affix_forge_1796644898378.webp',
  bastion_stronghold_hall: '/src/assets/images/stronghold_wings_hall_1796644876931.webp',
  bastion_pale_altar_bldg: '/src/assets/images/pale_altar_ascension_1796644694048.webp',
  bastion_death_throne: '/src/assets/images/bastion_death_throne_1796421505368.webp',
  portal_astral_spire_gate: '/src/assets/images/astral_portal_japan_1796421865677.webp',
  astral_archive_citadel: '/src/assets/images/astral_archive_citadel_1796421865837.webp',
  astral_spire_tower: '/src/assets/images/astral_spire_tower_1796421866447.webp',
  astral_wall_h: '/src/assets/images/astral_wall_h_1796421867141.webp',
  astral_wall_v: '/src/assets/images/astral_wall_v_1796421867348.webp',
  astral_corner_tower: '/src/assets/images/astral_corner_tower_1796421884289.webp',
  astral_aquarius_leader: '/src/assets/images/astral_aquarius_leader_1796421866431.webp',
};

export const ALL_HD_ENV_SHEET_URLS: readonly string[] = [
  ...ENV_PROP_SHEETS.map((s) => s.url),
  ...Array.from(new Set(Object.values(SINGLE_ENV_PROP_URLS))),
];

interface PropSlotRef {
  sheet: EnvPropSheetSpec;
  slotIdx: number;
}

const PROP_KEY_TO_SLOT = new Map<HdEnvPropKey, PropSlotRef>();
for (const sheet of ENV_PROP_SHEETS) {
  sheet.slots.forEach((key, slotIdx) => {
    PROP_KEY_TO_SLOT.set(key, { sheet, slotIdx });
  });
}

const TERRAIN_KEY_TO_SLOT = new Map<HdTerrainSwatchKey, number>();
GROUND_TILE_SLOTS.forEach((key, idx) => {
  TERRAIN_KEY_TO_SLOT.set(key, idx);
});

const slicedPropSheetCache = new Map<string, HTMLCanvasElement[]>();
const singlePropUrlCache = new Map<string, HTMLCanvasElement>();
const slicedGroundTilesCache = new Map<HdTerrainSwatchKey, HTMLCanvasElement>();
const slicedGroundVariantTilesCache = new Map<HdTerrainSwatchKey, HTMLCanvasElement[]>();
const terrainPatternWeakCache = new WeakMap<
  CanvasRenderingContext2D,
  Map<string, CanvasPattern | null>
>();
const loadingUrls = new Set<string>();
const loadListeners = new Set<() => void>();

const notifyLoadListeners = createCoalescedNotifier(loadListeners);

export function subscribeHdEnvLoad(cb: () => void): () => void {
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}

export function getTerrainPatternVersion(): number {
  return terrainPatternVersion;
}

// Strict neutral pure-white detector so pale ice-blue snow crystals & white marble roofs stay intact
function isLightNeutralBg(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= 238 && g >= 238 && b >= 238 && maxC - minC <= 14;
}

function isPureWhitePocket(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= 244 && g >= 244 && b >= 244 && maxC - minC <= 10;
}

// Pure #FF00FF magenta chroma-key detector (generous enough for JPEG edge compression while protecting cherry/amethyst tones)
function isMagentaChromaBg(r: number, g: number, b: number): boolean {
  return r >= 168 && b >= 168 && g <= Math.min(r, b) - 52 && Math.abs(r - b) <= 64;
}

function isMagentaFringe(r: number, g: number, b: number): boolean {
  return r >= 132 && b >= 132 && g <= Math.min(r, b) - 34 && Math.abs(r - b) <= 72;
}

function findValleySplit(density: Int32Array, minIdx: number, maxIdx: number, fallbackIdx: number): number {
  let bestIdx = fallbackIdx;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = minIdx; i <= maxIdx; i++) {
    const distBias = Math.abs(i - fallbackIdx) * 0.04;
    const score = density[i] + distBias;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function processEnvCellCutout(
  srcData: Uint8ClampedArray,
  sheetW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  chromaKey: 'white' | 'magenta' = 'white'
): HTMLCanvasElement {
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);
  const total = cw * ch;
  const isBgPixel = chromaKey === 'magenta' ? isMagentaChromaBg : isLightNeutralBg;
  const isPocketPixel = chromaKey === 'magenta' ? isMagentaChromaBg : isPureWhitePocket;

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cw;
  cellCanvas.height = ch;
  const cctx = cellCanvas.getContext('2d', { willReadFrequently: true });
  if (!cctx) return cellCanvas;

  const imgData = cctx.createImageData(cw, ch);
  const data = imgData.data;

  for (let y = 0; y < ch; y++) {
    const srcRow = (y0 + y) * sheetW;
    const dstRow = y * cw;
    for (let x = 0; x < cw; x++) {
      const sp = (srcRow + (x0 + x)) * 4;
      const dp = (dstRow + x) * 4;
      data[dp] = srcData[sp];
      data[dp + 1] = srcData[sp + 1];
      data[dp + 2] = srcData[sp + 2];
      data[dp + 3] = 255;
    }
  }

  // 1. Exterior BFS flood-fill from cell border through backdrop
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (isBgPixel(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    trySeed(x);
    trySeed((ch - 1) * cw + x);
  }
  for (let y = 1; y < ch - 1; y++) {
    trySeed(y * cw);
    trySeed(y * cw + (cw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % cw;
    const y = (idx - x) / cw;

    if (x > 0) {
      const n = idx - 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (x < cw - 1) {
      const n = idx + 1;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y > 0) {
      const n = idx - cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
    if (y < ch - 1) {
      const n = idx + cw;
      if (!visited[n]) {
        visited[n] = 1;
        const p = n * 4;
        if (isBgPixel(data[p], data[p + 1], data[p + 2])) {
          isBg[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // 2. Enclosed backdrop pockets (e.g. inside archways, between tree trunks/branches, brazier bars)
  const pocketAreaThreshold =
    chromaKey === 'magenta'
      ? Math.max(8, Math.floor((total / (1024 * 1024)) * 90))
      : Math.max(16, Math.floor((total / (1024 * 1024)) * 280));
  const pocketVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i] || pocketVisited[i]) continue;
    const p = i * 4;
    if (!isPocketPixel(data[p], data[p + 1], data[p + 2])) continue;

    let cHead = 0;
    let cTail = 0;
    pocketVisited[i] = 1;
    compIndices[cTail++] = i;

    while (cHead < cTail) {
      const cur = compIndices[cHead++];
      const cx = cur % cw;
      const cy = (cur - cx) / cw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < cw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy < ch - 1 ? cur + cw : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n] || pocketVisited[n]) continue;
        const np = n * 4;
        if (isPocketPixel(data[np], data[np + 1], data[np + 2])) {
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

  // 3. Matte strip & 1-bit alpha snap
  if (chromaKey === 'magenta') {
    // Strip 1px JPEG magenta spill bordering background pixels, then snap alpha
    const fringe = new Uint8Array(total);
    for (let y = 0; y < ch; y++) {
      const rowOff = y * cw;
      for (let x = 0; x < cw; x++) {
        const idx = rowOff + x;
        if (isBg[idx]) continue;
        const touchesBg =
          (x > 0 && isBg[idx - 1]) ||
          (x < cw - 1 && isBg[idx + 1]) ||
          (y > 0 && isBg[idx - cw]) ||
          (y < ch - 1 && isBg[idx + cw]);
        if (!touchesBg) continue;
        const p = idx * 4;
        if (isMagentaFringe(data[p], data[p + 1], data[p + 2])) {
          fringe[idx] = 1;
        }
      }
    }
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      if (isBg[i] || fringe[i]) {
        data[p] = 0;
        data[p + 1] = 0;
        data[p + 2] = 0;
        data[p + 3] = 0;
      } else {
        // Gentle magenta despill on remaining edge pixels touching transparency
        const x = i % cw;
        const y = (i - x) / cw;
        const nearAlpha =
          (x > 0 && (isBg[i - 1] || fringe[i - 1])) ||
          (x < cw - 1 && (isBg[i + 1] || fringe[i + 1])) ||
          (y > 0 && (isBg[i - cw] || fringe[i - cw])) ||
          (y < ch - 1 && (isBg[i + cw] || fringe[i + cw]));
        if (nearAlpha && data[p] > data[p + 1] + 24 && data[p + 2] > data[p + 1] + 24) {
          const avg = Math.round((data[p] + data[p + 1] * 2 + data[p + 2]) / 4);
          data[p] = Math.min(data[p], avg);
          data[p + 2] = Math.min(data[p + 2], avg);
        }
        data[p + 3] = 255;
      }
    }
  } else {
    stripWhiteHaloAndSnapAlpha(data, cw, ch, isBg);
  }

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;

  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] >= 200) {
      const x = i % cw;
      const y = (i - x) / cw;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  cctx.putImageData(imgData, 0, 0);

  if (maxX < minX || maxY < minY) {
    return cellCanvas;
  }

  // Painterly crop & center into a 256x256 square canvas with #090C14 dark ink rim & dark-fantasy contrast
  const out = cropAndFinalizePixelSprite(cellCanvas, minX, minY, maxX, maxY, 256, 0.03, {
    alphaThreshold: 200,
    outlineHex: '#090c14',
    reinforceDarkOutline: true,
    pruneStrayDust: true,
    painterly: true,
    applyStylePass: true,
  });
  if (out !== cellCanvas) {
    disposeCanvas(cellCanvas);
  }
  return out;
}

function slicePropSheet2x2(img: HTMLImageElement): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  const rowDensity = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const p = (rowOff + x) * 4;
      if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
        cnt++;
      }
    }
    rowDensity[y] = cnt;
  }

  const splitY = findValleySplit(rowDensity, Math.floor(h * 0.42), Math.floor(h * 0.58), Math.round(h * 0.5));
  const rowBounds = [0, splitY, h];

  const cells: HTMLCanvasElement[] = [];

  for (let r = 0; r < 2; r++) {
    const ry0 = rowBounds[r];
    const ry1 = rowBounds[r + 1];
    const colDensity = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let cnt = 0;
      for (let y = ry0; y < ry1; y++) {
        const p = (y * w + x) * 4;
        if (!isLightNeutralBg(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
          cnt++;
        }
      }
      colDensity[x] = cnt;
    }

    const splitX = findValleySplit(colDensity, Math.floor(w * 0.42), Math.floor(w * 0.58), Math.round(w * 0.5));
    const colBounds = [0, splitX, w];

    for (let c = 0; c < 2; c++) {
      cells.push(processEnvCellCutout(sheetData, w, colBounds[c], ry0, colBounds[c + 1], ry1));
    }
  }

  disposeCanvas(work);
  return cells;
}

function slicePropSheet3x3(
  img: HTMLImageElement,
  chromaKey: 'white' | 'magenta' = 'white'
): HTMLCanvasElement[] {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const isBgPixel = chromaKey === 'magenta' ? isMagentaChromaBg : isLightNeutralBg;

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) return [];

  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, w, h);
  const sheetData = wctx.getImageData(0, 0, w, h).data;

  const rowDensity = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const p = (rowOff + x) * 4;
      if (!isBgPixel(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
        cnt++;
      }
    }
    rowDensity[y] = cnt;
  }

  const splitY1 = findValleySplit(rowDensity, Math.floor(h * 0.24), Math.floor(h * 0.42), Math.round(h / 3));
  const splitY2 = findValleySplit(rowDensity, Math.floor(h * 0.58), Math.floor(h * 0.76), Math.round((h * 2) / 3));
  const rowBounds = [0, splitY1, splitY2, h];

  const cells: HTMLCanvasElement[] = [];

  for (let r = 0; r < 3; r++) {
    const ry0 = rowBounds[r];
    const ry1 = rowBounds[r + 1];
    const colDensity = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let cnt = 0;
      for (let y = ry0; y < ry1; y++) {
        const p = (y * w + x) * 4;
        if (!isBgPixel(sheetData[p], sheetData[p + 1], sheetData[p + 2])) {
          cnt++;
        }
      }
      colDensity[x] = cnt;
    }

    const splitX1 = findValleySplit(colDensity, Math.floor(w * 0.24), Math.floor(w * 0.42), Math.round(w / 3));
    const splitX2 = findValleySplit(colDensity, Math.floor(w * 0.58), Math.floor(w * 0.76), Math.round((w * 2) / 3));
    const colBounds = [0, splitX1, splitX2, w];

    for (let c = 0; c < 3; c++) {
      cells.push(
        processEnvCellCutout(sheetData, w, colBounds[c], ry0, colBounds[c + 1], ry1, chromaKey)
      );
    }
  }

  disposeCanvas(work);
  return cells;
}

export const HD_TERRAIN_PATTERN_SCALE = 0.29;

const TERRAIN_TEX_SIZE = 512;
const TAU = Math.PI * 2;

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function gradeDarkFantasyTerrainPixel(
  r: number,
  g: number,
  b: number,
  key: HdTerrainSwatchKey
): [number, number, number] {
  // Keep Astral Spire & Pale Bastion signature palettes intact
  if (
    key === 'terrain_astral_flagstone' ||
    key === 'terrain_astral_void' ||
    key === 'terrain_dungeon_astral_tile' ||
    key === 'terrain_bastion_obsidian_court' ||
    key === 'terrain_bastion_storm_sky' ||
    key === 'terrain_throne_ivory_court' ||
    key === 'terrain_throne_mist' ||
    key === 'terrain_savathun_flagstone' ||
    key === 'terrain_savathun_water'
  ) {
    return [clampByte(r), clampByte(g), clampByte(b)];
  }

  const lum = r * 0.299 + g * 0.587 + b * 0.114;
  // Unified dark-fantasy HD-2D palette: desaturated moss greens, weathered charcoal/slate stone, burnt umber earth
  let desat = 0.34;
  let darkMul = 0.78;
  let ashShiftR = 1;
  let ashShiftG = 1;
  let ashShiftB = -2;

  if (key === 'terrain_meadow' || key === 'terrain_prairie' || key === 'terrain_jungle_floor') {
    desat = 0.38;
    darkMul = 0.76;
    ashShiftR = 2;
    ashShiftG = 3;
    ashShiftB = -5;
  } else if (key === 'terrain_water') {
    desat = 0.34;
    darkMul = 0.76;
    ashShiftR = -4;
    ashShiftG = 2;
    ashShiftB = 6;
  } else if (key === 'terrain_tundra' || key === 'terrain_dungeon_frost_stone') {
    desat = 0.34;
    darkMul = 0.84;
    ashShiftR = -2;
    ashShiftG = 0;
    ashShiftB = 4;
  } else if (key === 'terrain_sand' || key === 'terrain_road_sand' || key === 'terrain_red_outback' || key === 'terrain_savanna') {
    desat = 0.32;
    darkMul = 0.8;
    ashShiftR = 4;
    ashShiftG = 0;
    ashShiftB = -5;
  } else if (key === 'terrain_road_dirt' || key === 'terrain_road_cobble' || key === 'terrain_road_weathered_stone' || key === 'terrain_ruin_stone') {
    desat = 0.32;
    darkMul = 0.8;
    ashShiftR = 3;
    ashShiftG = 2;
    ashShiftB = -2;
  } else if (key === 'terrain_dungeon_crimson_brick') {
    desat = 0.36;
    darkMul = 0.74;
    ashShiftR = 0;
    ashShiftG = -3;
    ashShiftB = -3;
  } else if (key === 'terrain_dungeon_mire_earth' || key === 'terrain_dungeon_moss_stone') {
    desat = 0.36;
    darkMul = 0.75;
    ashShiftR = 2;
    ashShiftG = 2;
    ashShiftB = -4;
  }

  const dr = r + (lum - r) * desat;
  const dg = g + (lum - g) * desat;
  const db = b + (lum - b) * desat;
  return [
    clampByte(dr * darkMul + ashShiftR),
    clampByte(dg * darkMul + ashShiftG),
    clampByte(db * darkMul + ashShiftB),
  ];
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function quinticEase(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function hashLattice2D(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

// Toroidally periodic 2D value noise (zero seams across u=0..1 and v=0..1)
function periodicNoise2D(u: number, v: number, period: number, seed: number): number {
  const x = ((u % 1) + 1) % 1 * period;
  const y = ((v % 1) + 1) % 1 * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const fx = quinticEase(x - x0);
  const fy = quinticEase(y - y0);

  const n00 = hashLattice2D(x0, y0, seed);
  const n10 = hashLattice2D(x1, y0, seed);
  const n01 = hashLattice2D(x0, y1, seed);
  const n11 = hashLattice2D(x1, y1, seed);

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function periodicFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise2D(u, v, period, seed + o * 101);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

interface WorleySample {
  d1: number;
  edgeDist: number;
  cellHash: number;
  bevel: number;
}

// Periodic organic cellular flagstones with rounded beveled joints (zero mirror seams)
function periodicStoneWorley(
  u: number,
  v: number,
  gridX: number,
  gridY: number,
  jitter: number,
  seed: number
): WorleySample {
  const px = (((u % 1) + 1) % 1) * gridX;
  const py = (((v % 1) + 1) % 1) * gridY;
  const ix = Math.floor(px);
  const iy = Math.floor(py);

  let d1 = 999;
  let d2 = 999;
  let bestHash = 0.5;
  let bestDx = 0;
  let bestDy = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ((ix + dx) % gridX + gridX) % gridX;
      const cy = ((iy + dy) % gridY + gridY) % gridY;
      const ox = 0.5 + (hashLattice2D(cx, cy, seed) - 0.5) * jitter;
      const oy = 0.5 + (hashLattice2D(cx, cy, seed + 53) - 0.5) * jitter;
      const fx = ix + dx + ox - px;
      const fy = iy + dy + oy - py;
      const dist = Math.hypot(fx, fy);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
        bestHash = hashLattice2D(cx, cy, seed + 131);
        bestDx = fx;
        bestDy = fy;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }

  // Directional top-left highlight bevel inside each flagstone
  const bevel = Math.max(-1, Math.min(1, (-bestDx - bestDy) * 1.45));
  return {
    d1,
    edgeDist: d2 - d1,
    cellHash: bestHash,
    bevel,
  };
}

function buildSeamlessTerrainCanvas(key: HdTerrainSwatchKey): HTMLCanvasElement {
  const size = TERRAIN_TEX_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let py = 0; py < size; py++) {
    const v = py / size;
    const rowOff = py * size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const idx = (rowOff + px) * 4;

      // Smooth organic domain warp shared seamlessly across edges
      const warpX = (periodicFbm(u, v, 4, 3, 17) - 0.5) * 0.095;
      const warpY = (periodicFbm(u + 0.37, v + 0.61, 4, 3, 79) - 0.5) * 0.095;
      const wu = u + warpX;
      const wv = v + warpY;

      const broad = periodicFbm(wu, wv, 4, 4, 211);
      const mid = periodicFbm(u + warpY * 0.6, v + warpX * 0.6, 10, 3, 439);
      // Smooth multi-scale natural micro-relief without harsh pixel speckles
      const grain =
        (periodicNoise2D(u, v, 32, 907) - 0.5) * 0.45 +
        (periodicNoise2D(u + 0.19, v + 0.43, 64, 1301) - 0.5) * 0.42;

      let r = 64;
      let g = 100;
      let b = 64;

      switch (key) {
        case 'terrain_meadow': {
          // Desaturated mossy dark-fantasy turf blended with damp burnt-umber loam pockets
          const mossMix = smoothStep(0.28, 0.76, broad * 0.62 + mid * 0.38);
          const earthHollow = smoothStep(0.62, 0.88, periodicFbm(wu + 0.41, wv + 0.17, 6, 3, 257));
          r = lerpNum(66, 92, mossMix) + earthHollow * 16 + grain * 5;
          g = lerpNum(88, 114, mossMix) - earthHollow * 12 + grain * 5;
          b = lerpNum(56, 70, mossMix) - earthHollow * 10 + grain * 4;
          break;
        }
        case 'terrain_prairie': {
          // Muted highland olive turf & windswept dry sedge
          const turfMix = smoothStep(0.28, 0.74, broad * 0.7 + mid * 0.3);
          const ochreDrift = smoothStep(0.56, 0.86, periodicFbm(wu + 0.2, wv, 6, 3, 307));
          r = lerpNum(84, 108, turfMix) + ochreDrift * 16 + grain * 5;
          g = lerpNum(94, 116, turfMix) + ochreDrift * 6 + grain * 5;
          b = lerpNum(58, 70, turfMix) - ochreDrift * 6 + grain * 4;
          break;
        }
        case 'terrain_jungle_floor': {
          // Deep shaded forest moss, damp humus & decaying leaves
          const canopyShade = smoothStep(0.26, 0.76, broad * 0.6 + mid * 0.4);
          const leafLoam = smoothStep(0.60, 0.88, mid);
          r = lerpNum(38, 56, canopyShade) + leafLoam * 14 + grain * 5;
          g = lerpNum(58, 80, canopyShade) + leafLoam * 4 + grain * 5;
          b = lerpNum(36, 48, canopyShade) - leafLoam * 4 + grain * 4;
          break;
        }
        case 'terrain_savanna': {
          // Dry burnt-ochre earth & weathered scrubland
          const dryWave = smoothStep(0.30, 0.74, broad * 0.65 + mid * 0.35);
          const ochrePatch = smoothStep(0.54, 0.85, periodicFbm(u + warpX, v, 7, 3, 521));
          r = lerpNum(98, 126, dryWave) + ochrePatch * 12 + grain * 7;
          g = lerpNum(78, 100, dryWave) + ochrePatch * 6 + grain * 6;
          b = lerpNum(46, 58, dryWave) + grain * 5;
          break;
        }
        case 'terrain_sand': {
          // Desaturated wind-rippled desert dunes & ochre grit
          const ripplePhase = (u * 3 + v * 1.5 + (broad - 0.5) * 0.65) * TAU;
          const duneWave = Math.sin(ripplePhase) * 0.5 + 0.5;
          const fineRipple = Math.sin((u * 9 + v * 4 + (mid - 0.5) * 0.5) * TAU) * 0.5 + 0.5;
          const sandTone = smoothStep(0.18, 0.84, duneWave * 0.56 + broad * 0.3 + fineRipple * 0.14);
          r = lerpNum(122, 152, sandTone) + grain * 6;
          g = lerpNum(98, 122, sandTone) + grain * 5;
          b = lerpNum(68, 86, sandTone) + grain * 4;
          break;
        }
        case 'terrain_red_outback': {
          // Muted iron-oxide clay & weathered rust dust
          const strata = Math.sin((u * 2 + v * 3 + (broad - 0.5) * 0.85) * TAU) * 0.5 + 0.5;
          const tone = smoothStep(0.24, 0.80, broad * 0.52 + strata * 0.3 + mid * 0.18);
          const mineral = smoothStep(0.68, 0.90, mid);
          r = lerpNum(108, 138, tone) + mineral * 9 + grain * 6;
          g = lerpNum(58, 76, tone) + mineral * 5 + grain * 5;
          b = lerpNum(42, 56, tone) + grain * 4;
          break;
        }
        case 'terrain_tundra': {
          // Overcast frost-slate stone & wind-packed ash snow
          const driftWave = Math.sin((u * 2 - v * 2 + (broad - 0.5) * 0.9) * TAU) * 0.5 + 0.5;
          const snowMix = smoothStep(0.25, 0.82, broad * 0.45 + driftWave * 0.35 + mid * 0.2);
          r = lerpNum(96, 134, snowMix) + grain * 5;
          g = lerpNum(112, 148, snowMix) + grain * 5;
          b = lerpNum(128, 162, snowMix) + grain * 5;
          break;
        }
        case 'terrain_water': {
          // Deep slate-teal cold waters with subtle caustic drift
          const flowA = periodicFbm(u + 0.08 * Math.sin(v * TAU), v + 0.04 * Math.cos(u * TAU), 5, 3, 601);
          const flowB = periodicFbm(wu * 1.0, wv * 1.0, 9, 2, 733);
          const caustic = Math.pow(1 - Math.abs(flowB * 2 - 1), 2.4);
          const depth = smoothStep(0.24, 0.78, broad * 0.6 + flowA * 0.4);
          r = lerpNum(24, 38, depth) + caustic * 14 + grain * 3;
          g = lerpNum(52, 76, depth) + caustic * 20 + grain * 4;
          b = lerpNum(72, 102, depth) + caustic * 24 + grain * 4;
          break;
        }
        case 'terrain_road_cobble':
        case 'terrain_dungeon_flagstone': {
          // Weathered charcoal-slate cobbles & flagstones with damp moss seams
          const cell = periodicStoneWorley(u + warpX * 0.35, v + warpY * 0.35, 6, 6, 0.68, 811);
          const stoneMask = smoothStep(0.03, 0.095, cell.edgeDist);
          const mossSeam = (1 - stoneMask) * smoothStep(0.54, 0.86, mid);
          const shade = (cell.cellHash - 0.5) * 16 + cell.bevel * 7;
          const mortarR = 52 - mossSeam * 6 + (broad - 0.5) * 10;
          const mortarG = 54 + mossSeam * 14 + (broad - 0.5) * 10;
          const mortarB = 50 - mossSeam * 6 + (broad - 0.5) * 8;
          const stoneR = 88 + shade + (mid - 0.5) * 10;
          const stoneG = 92 + shade + (mid - 0.5) * 10;
          const stoneB = 90 + shade + (mid - 0.5) * 9;
          r = lerpNum(mortarR, stoneR, stoneMask) + grain * 5;
          g = lerpNum(mortarG, stoneG, stoneMask) + grain * 5;
          b = lerpNum(mortarB, stoneB, stoneMask) + grain * 5;
          break;
        }
        case 'terrain_road_dirt':
        case 'terrain_dungeon_mire_earth': {
          // Packed dark-fantasy burnt-umber earth roadbed with scattered grit & damp ruts
          const pebble = periodicStoneWorley(u + warpX * 0.3, v + warpY * 0.3, 10, 10, 0.85, 823);
          const pebbleDot = smoothStep(0.14, 0.22, pebble.edgeDist) * (pebble.cellHash > 0.68 ? 1 : 0);
          const soilMix = smoothStep(0.2, 0.82, broad * 0.6 + mid * 0.4);
          r = lerpNum(84, 118, soilMix) + pebbleDot * 16 + grain * 5;
          g = lerpNum(66, 94, soilMix) + pebbleDot * 12 + grain * 5;
          b = lerpNum(48, 68, soilMix) + pebbleDot * 8 + grain * 4;
          break;
        }
        case 'terrain_road_sand':
        case 'terrain_dungeon_sandstone_floor': {
          // Worn dusty ochre-sandstone path with subtle mineral variation
          const ripple = Math.sin((u * 3 + v * 2 + (broad - 0.5) * 0.7) * TAU) * 0.5 + 0.5;
          const sandMix = smoothStep(0.22, 0.84, broad * 0.5 + ripple * 0.3 + mid * 0.2);
          r = lerpNum(118, 148, sandMix) + grain * 6;
          g = lerpNum(92, 116, sandMix) + grain * 5;
          b = lerpNum(60, 78, sandMix) + grain * 4;
          break;
        }
        case 'terrain_road_weathered_stone':
        case 'terrain_dungeon_crypt_slate': {
          // Highland weathered charcoal-slate flagstones with cool mineral bevels & sparse moss
          const slab = periodicStoneWorley(u + warpX * 0.22, v + warpY * 0.22, 6, 6, 0.62, 859);
          const slabMask = smoothStep(0.026, 0.088, slab.edgeDist);
          const mossSeam = (1 - slabMask) * smoothStep(0.56, 0.86, mid);
          const shade = (slab.cellHash - 0.5) * 16 + slab.bevel * 7;
          r = lerpNum(56, 88, slabMask) + shade - mossSeam * 10 + grain * 5;
          g = lerpNum(60, 94, slabMask) + shade + mossSeam * 12 + grain * 5;
          b = lerpNum(66, 100, slabMask) + shade - mossSeam * 8 + grain * 5;
          break;
        }
        case 'terrain_ruin_stone':
        case 'terrain_dungeon_moss_stone': {
          // Weathered mossy ruin flagstones matching Concept Art 2 & 3
          const cell = periodicStoneWorley(u + warpX * 0.25, v + warpY * 0.25, 5, 5, 0.55, 941);
          const slabMask = smoothStep(0.026, 0.085, cell.edgeDist);
          const mossPocket = smoothStep(0.55, 0.84, periodicFbm(wu + 0.15, wv + 0.45, 7, 3, 991)) * (1 - slabMask * 0.65);
          const slabVar = (cell.cellHash - 0.5) * 18 + cell.bevel * 7 + (mid - 0.5) * 12;
          const mortarR = 46 + (broad - 0.5) * 10;
          const mortarG = 50 + (broad - 0.5) * 10;
          const mortarB = 46 + (broad - 0.5) * 8;
          const slabR = 86 + slabVar;
          const slabG = 90 + slabVar;
          const slabB = 84 + slabVar;
          r = lerpNum(lerpNum(mortarR, slabR, slabMask), 56, mossPocket * 0.68) + grain * 5;
          g = lerpNum(lerpNum(mortarG, slabG, slabMask), 74, mossPocket * 0.68) + grain * 5;
          b = lerpNum(lerpNum(mortarB, slabB, slabMask), 44, mossPocket * 0.68) + grain * 4;
          break;
        }
        case 'terrain_dungeon_marble_court': {
          // Weathered pale limestone-slate tiles with soft shadow veins
          const cell = periodicStoneWorley(u + warpX * 0.16, v + warpY * 0.16, 6, 6, 0.32, 1021);
          const slabMask = smoothStep(0.022, 0.072, cell.edgeDist);
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 6;
          r = lerpNum(74, 124, slabMask) + shade + grain * 4;
          g = lerpNum(78, 128, slabMask) + shade + grain * 4;
          b = lerpNum(84, 134, slabMask) + shade + grain * 4;
          break;
        }
        case 'terrain_dungeon_frost_stone': {
          // Frosted slate flagstones with cold mineral joints
          const cell = periodicStoneWorley(u + warpX * 0.2, v + warpY * 0.2, 6, 6, 0.5, 1051);
          const slabMask = smoothStep(0.024, 0.08, cell.edgeDist);
          const frost = smoothStep(0.62, 0.88, mid) * (1 - slabMask * 0.65);
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 6;
          r = lerpNum(64, 102, slabMask) + shade + frost * 26 + grain * 4;
          g = lerpNum(76, 114, slabMask) + shade + frost * 30 + grain * 4;
          b = lerpNum(88, 128, slabMask) + shade + frost * 34 + grain * 5;
          break;
        }
        case 'terrain_dungeon_crimson_brick': {
          // Dark iron-oxide crypt brick with soot mortar
          const cell = periodicStoneWorley(u + warpX * 0.18, v + warpY * 0.18, 6, 6, 0.38, 1109);
          const slabMask = smoothStep(0.024, 0.076, cell.edgeDist);
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 5;
          r = lerpNum(38, 86, slabMask) + shade + grain * 4;
          g = lerpNum(28, 52, slabMask) + shade * 0.7 + grain * 4;
          b = lerpNum(30, 50, slabMask) + shade * 0.7 + grain * 4;
          break;
        }
        case 'terrain_mountain_rock': {
          // Layered dark charcoal/basalt strata with crag AO
          const cell = periodicStoneWorley(u + warpX * 0.48, v + warpY * 0.28, 5, 7, 0.72, 1087);
          const ridgeMask = smoothStep(0.03, 0.12, cell.edgeDist);
          const strataWave = smoothStep(0.28, 0.76, broad * 0.65 + mid * 0.35);
          const shade = (cell.cellHash - 0.5) * 16 + cell.bevel * 7;
          r = lerpNum(44, 72, ridgeMask * 0.65 + strataWave * 0.35) + shade * 0.6 + grain * 5;
          g = lerpNum(50, 78, ridgeMask * 0.65 + strataWave * 0.35) + shade * 0.6 + grain * 5;
          b = lerpNum(56, 86, ridgeMask * 0.65 + strataWave * 0.35) + shade * 0.6 + grain * 5;
          break;
        }
        case 'terrain_arcane_slate':
        case 'terrain_dungeon_astral_tile': {
          // Calm dark obsidian-indigo flagstones for endgame spires & portals (no giant bullseye repeat)
          const cell = periodicStoneWorley(u + warpX * 0.2, v + warpY * 0.2, 6, 6, 0.42, 1181);
          const slabMask = smoothStep(0.022, 0.074, cell.edgeDist);
          const shimmer = smoothStep(0.68, 0.92, mid) * (1 - slabMask * 0.8);
          const shade = (cell.cellHash - 0.5) * 12 + cell.bevel * 5;
          r = lerpNum(34, 58, slabMask) + shade + shimmer * 20 + grain * 4;
          g = lerpNum(31, 52, slabMask) + shade + shimmer * 12 + grain * 4;
          b = lerpNum(56, 86, slabMask) + shade + shimmer * 32 + grain * 5;
          break;
        }
        case 'terrain_savathun_flagstone': {
          // Pale sulfur-yellow & bone-ivory Throne World ashlar flagstones with refined warm mortar seams and subtle lucent glints
          const cell = periodicStoneWorley(u + warpX * 0.1, v + warpY * 0.1, 7, 7, 0.24, 1297);
          const slabMask = smoothStep(0.02, 0.068, cell.edgeDist);
          const glyphShimmer = smoothStep(0.7, 0.93, mid) * (1 - slabMask * 0.85);
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 6 + (mid - 0.5) * 8;
          r = lerpNum(146, 214, slabMask) + shade + glyphShimmer * 12 + grain * 4;
          g = lerpNum(142, 204, slabMask) + shade + glyphShimmer * 30 + grain * 4;
          b = lerpNum(98, 136, slabMask) + shade * 0.85 + glyphShimmer * 22 + grain * 4;
          break;
        }
        case 'terrain_savathun_water': {
          // Deep obsidian-emerald reflecting pool waters of the Pale Bastion courtyard
          const flowA = periodicFbm(u + 0.06 * Math.sin(v * TAU), v + 0.04 * Math.cos(u * TAU), 5, 3, 1409);
          const flowB = periodicFbm(wu * 1.1, wv * 1.1, 8, 2, 1511);
          const lucent = Math.pow(1 - Math.abs(flowB * 2 - 1), 2.5);
          const depth = smoothStep(0.25, 0.80, broad * 0.55 + flowA * 0.45);
          r = lerpNum(14, 24, depth) + lucent * 24 + grain * 3;
          g = lerpNum(34, 56, depth) + lucent * 68 + grain * 4;
          b = lerpNum(38, 60, depth) + lucent * 58 + grain * 4;
          break;
        }
        case 'terrain_bastion_obsidian_court': {
          // Gothic-ascendant carved obsidian flagstones with deep #090d16 mortar & subtle emerald/violet runic veins
          const cell = periodicStoneWorley(u + warpX * 0.08, v + warpY * 0.08, 7, 7, 0.2, 1451);
          const slabMask = smoothStep(0.018, 0.064, cell.edgeDist);
          const runeVein = smoothStep(0.72, 0.94, mid) * (1 - slabMask * 0.88);
          const violetShift = smoothStep(0.45, 0.75, periodicFbm(wu + 0.31, wv + 0.17, 6, 2, 1487));
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 7 + (mid - 0.5) * 7;
          const mortarR = 11 + runeVein * lerpNum(12, 86, violetShift);
          const mortarG = 16 + runeVein * lerpNum(116, 44, violetShift);
          const mortarB = 26 + runeVein * lerpNum(84, 148, violetShift);
          const slabR = 32 + shade;
          const slabG = 38 + shade;
          const slabB = 52 + shade * 1.1;
          r = lerpNum(mortarR, slabR, slabMask) + grain * 3.5;
          g = lerpNum(mortarG, slabG, slabMask) + grain * 3.5;
          b = lerpNum(mortarB, slabB, slabMask) + grain * 4;
          break;
        }
        case 'terrain_bastion_storm_sky': {
          // Dark brooding stormy gothic sky abyss beneath Pale Bastion crystalline spires
          const cloudA = periodicFbm(u + 0.09 * Math.sin(v * TAU), v + 0.05 * Math.cos(u * TAU), 4, 4, 1543);
          const cloudB = periodicFbm(wu * 1.15 + 0.2, wv * 1.15, 7, 3, 1597);
          const lightningWisp = Math.pow(1 - Math.abs(cloudB * 2 - 1), 3.6);
          const emeraldMist = smoothStep(0.62, 0.92, periodicFbm(u + 0.4, v + 0.15, 5, 2, 1619));
          const stormMix = smoothStep(0.22, 0.82, broad * 0.55 + cloudA * 0.45);
          r = lerpNum(9, 26, stormMix) + lightningWisp * 34 + grain * 2;
          g = lerpNum(13, 30, stormMix) + lightningWisp * 26 + emeraldMist * 22 + grain * 2;
          b = lerpNum(22, 54, stormMix) + lightningWisp * 62 + emeraldMist * 14 + grain * 3;
          break;
        }
        case 'terrain_throne_ivory_court': {
          // Destiny 2 Throne World pale ivory & alabaster gothic flagstones with greenish-slate mortar and gold/emerald inlays
          const cell = periodicStoneWorley(u + warpX * 0.06, v + warpY * 0.06, 6, 6, 0.14, 1663);
          const slabMask = smoothStep(0.018, 0.06, cell.edgeDist);
          const inlayBand = smoothStep(0.68, 0.92, mid) * (1 - slabMask * 0.9);
          const isEmeraldInlay = smoothStep(0.45, 0.72, periodicFbm(wu + 0.24, wv + 0.39, 5, 2, 1693));
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 7 + (mid - 0.5) * 6;
          const mortarR = 78 + inlayBand * lerpNum(132, -26, isEmeraldInlay);
          const mortarG = 96 + inlayBand * lerpNum(74, 96, isEmeraldInlay);
          const mortarB = 92 + inlayBand * lerpNum(-18, 42, isEmeraldInlay);
          const slabR = 198 + shade;
          const slabG = 197 + shade;
          const slabB = 176 + shade * 0.85;
          r = lerpNum(mortarR, slabR, slabMask) + grain * 3.5;
          g = lerpNum(mortarG, slabG, slabMask) + grain * 3.5;
          b = lerpNum(mortarB, slabB, slabMask) + grain * 3.5;
          break;
        }
        case 'terrain_throne_mist': {
          // Deep shadow surround threaded with swirling pale-emerald Throne World mist
          const swirlA = periodicFbm(u + 0.11 * Math.sin(v * TAU), v + 0.07 * Math.cos(u * TAU), 4, 4, 1733);
          const swirlB = periodicFbm(wu * 1.2 + 0.18, wv * 1.1, 6, 3, 1787);
          const mistRibbon = Math.pow(1 - Math.abs(swirlB * 2 - 1), 2.5);
          const depth = smoothStep(0.24, 0.84, broad * 0.52 + swirlA * 0.48);
          r = lerpNum(6, 18, depth) + mistRibbon * 22 + grain * 2;
          g = lerpNum(11, 34, depth) + mistRibbon * 68 + grain * 2.5;
          b = lerpNum(14, 34, depth) + mistRibbon * 54 + grain * 2.5;
          break;
        }
        case 'terrain_astral_flagstone': {
          // ESO Craglorn Aetherian Archive Nedic carved twilight-stone & glowing violet constellation veins
          const cell = periodicStoneWorley(u + warpX * 0.14, v + warpY * 0.14, 7, 7, 0.28, 1607);
          const slabMask = smoothStep(0.02, 0.07, cell.edgeDist);
          const runeGlow = smoothStep(0.68, 0.93, mid) * (1 - slabMask * 0.85);
          const shade = (cell.cellHash - 0.5) * 14 + cell.bevel * 6 + (mid - 0.5) * 9;
          r = lerpNum(88, 126, slabMask) + shade + runeGlow * 48 + grain * 4;
          g = lerpNum(68, 108, slabMask) + shade + runeGlow * 18 + grain * 4;
          b = lerpNum(92, 118, slabMask) + shade + runeGlow * 76 + grain * 5;
          break;
        }
        case 'terrain_astral_void': {
          // Deep purple space-magic cosmos & nebula starlight chasm surrounding Aetherian Archive islands
          const nebA = periodicFbm(u + 0.07 * Math.sin(v * TAU), v + 0.05 * Math.cos(u * TAU), 5, 3, 1721);
          const nebB = periodicFbm(wu * 1.25, wv * 1.25, 9, 2, 1847);
          const ribbon = Math.pow(1 - Math.abs(nebB * 2 - 1), 2.4);
          const star = hashLattice2D(px, py, 1993) > 0.992 ? 1 : 0;
          const depth = smoothStep(0.24, 0.82, broad * 0.55 + nebA * 0.45);
          r = lerpNum(20, 48, depth) + ribbon * 64 + star * 130 + grain * 3;
          g = lerpNum(12, 24, depth) + ribbon * 22 + star * 100 + grain * 3;
          b = lerpNum(44, 96, depth) + ribbon * 98 + star * 155 + grain * 4;
          break;
        }
      }

      const [gr, gg, gb] = gradeDarkFantasyTerrainPixel(r, g, b, key);
      data[idx] = gr;
      data[idx + 1] = gg;
      data[idx + 2] = gb;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function ensurePropSheetLoaded(sheet: EnvPropSheetSpec): void {
  const { url, grid = 3, chromaKey = 'white' } = sheet;
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (slicedPropSheetCache.has(url) || loadingUrls.has(url)) return;

  loadingUrls.add(url);
  enqueueImageLoad(
    url,
    (img) => {
      try {
        const sliced = grid === 2 ? slicePropSheet2x2(img) : slicePropSheet3x3(img, chromaKey);
        const expected = grid * grid;
        if (sliced.length === expected) {
          slicedPropSheetCache.set(url, sliced);
        }
      } catch {
        // ignore read failure, procedural fallback renders cleanly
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

const STANDALONE_TERRAIN_URLS: Partial<Record<HdTerrainSwatchKey, string>> = {
  terrain_meadow: '/src/assets/images/terrain_meadow.webp',
  terrain_sand: '/src/assets/images/terrain_sand.webp',
  terrain_tundra: '/src/assets/images/terrain_tundra.webp',
  terrain_mountain_rock: '/src/assets/images/terrain_mountain_rock_hd.webp',
  terrain_jungle_floor: '/src/assets/images/terrain_jungle_floor_hd.webp',
  terrain_prairie: '/src/assets/images/terrain_prairie_hd.webp',
  terrain_red_outback: '/src/assets/images/terrain_aus_outback.webp',
  terrain_bastion_obsidian_court: '/src/assets/images/terrain_pale_bastion_cream.webp',
  terrain_throne_ivory_court: '/src/assets/images/terrain_pale_bastion_cream.webp',
  terrain_astral_flagstone: '/src/assets/images/terrain_astral_flagstone.webp',
};

interface TerrainQuadrantTint {
  rMul: number;
  gMul: number;
  bMul: number;
  rAdd?: number;
  gAdd?: number;
  bAdd?: number;
}

interface TerrainQuadrantEntry {
  key: HdTerrainSwatchKey;
  col: 0 | 1 | 2;
  row: 0 | 1 | 2;
  insetPct?: number;
  tint?: TerrainQuadrantTint;
}

interface TerrainPack2x2Spec {
  url: string;
  grid?: 2 | 3;
  entries: readonly TerrainQuadrantEntry[];
}

const TERRAIN_2X2_PACKS: readonly TerrainPack2x2Spec[] = [
  {
    url: '/src/assets/images/terrain_pack_world_64_1797694099675.webp',
    grid: 2,
    entries: [
      // Note: [1,0] savanna clump & [1,1] bordered road strip intentionally excluded so unified seamless shaders render instead
      { key: 'terrain_water', col: 0, row: 0, insetPct: 0.08 },
      { key: 'terrain_road_cobble', col: 0, row: 1, insetPct: 0.16 },
    ],
  },
  {
    url: '/src/assets/images/terrain_pack_realm_64_1797694103345.webp',
    grid: 2,
    entries: [
      // [0,0] has decorative border frame around edge -> crop 20% inset inside flagstones
      // [1,0] cross-corridor & [1,1] edge bullseye ripples excluded in favor of clean procedural shaders
      { key: 'terrain_ruin_stone', col: 0, row: 0, insetPct: 0.2 },
      {
        key: 'terrain_road_weathered_stone',
        col: 0,
        row: 0,
        insetPct: 0.2,
        tint: { rMul: 0.88, gMul: 0.92, bMul: 0.98, rAdd: -2, gAdd: 0, bAdd: 4 },
      },
      {
        key: 'terrain_savathun_flagstone',
        col: 0,
        row: 0,
        insetPct: 0.2,
        tint: { rMul: 1.38, gMul: 1.36, bMul: 1.06, rAdd: 36, gAdd: 34, bAdd: 18 },
      },
      { key: 'terrain_astral_void', col: 0, row: 1, insetPct: 0.12 },
      {
        key: 'terrain_bastion_storm_sky',
        col: 0,
        row: 1,
        insetPct: 0.12,
        tint: { rMul: 0.42, gMul: 0.82, bMul: 0.92, rAdd: 2, gAdd: 10, bAdd: 16 },
      },
    ],
  },
  {
    url: '/src/assets/images/dungeon_floor_overlays_sheet_1797698869918.webp',
    grid: 3,
    entries: [
      // [0,2] giant centered circle arc excluded to avoid bullseye grid repeats; heavy framed cells cropped 18-22%
      { key: 'terrain_dungeon_flagstone', col: 0, row: 0, insetPct: 0.16 },
      { key: 'terrain_dungeon_moss_stone', col: 1, row: 0, insetPct: 0.16 },
      { key: 'terrain_dungeon_crypt_slate', col: 2, row: 0, insetPct: 0.21 },
      { key: 'terrain_dungeon_marble_court', col: 0, row: 1, insetPct: 0.16 },
      { key: 'terrain_dungeon_sandstone_floor', col: 1, row: 1, insetPct: 0.16 },
      { key: 'terrain_dungeon_frost_stone', col: 2, row: 1, insetPct: 0.22 },
      { key: 'terrain_dungeon_crimson_brick', col: 1, row: 2, insetPct: 0.17 },
      { key: 'terrain_dungeon_mire_earth', col: 2, row: 2, insetPct: 0.18 },
    ],
  },
];

const TERRAIN_PACK_BY_KEY = new Map<HdTerrainSwatchKey, TerrainPack2x2Spec>();
for (const pack of TERRAIN_2X2_PACKS) {
  for (const entry of pack.entries) {
    TERRAIN_PACK_BY_KEY.set(entry.key, pack);
  }
}

function makeSeamlessToroidalTile(
  srcData: Uint8ClampedArray,
  size: number,
  key: HdTerrainSwatchKey,
  tint?: TerrainQuadrantTint,
  quantStep = 0
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const octx = out.getContext('2d');
  if (!octx) return out;

  const outImg = octx.createImageData(size, size);
  const dst = outImg.data;
  const half = size >> 1;
  const band = Math.max(24, Math.floor(size * 0.24));

  const sampleCrisp = (sx: number, sy: number, ch: number): number => {
    const xm = (sx - 1 + size) % size;
    const xp = (sx + 1) % size;
    const ym = (sy - 1 + size) % size;
    const yp = (sy + 1) % size;
    const center = srcData[(sy * size + sx) * 4 + ch];
    const avg4 =
      (srcData[(ym * size + sx) * 4 + ch] +
        srcData[(yp * size + sx) * 4 + ch] +
        srcData[(sy * size + xm) * 4 + ch] +
        srcData[(sy * size + xp) * 4 + ch]) *
      0.25;
    const sharpened = center + (center - avg4) * 0.22;
    return sharpened < 0 ? 0 : sharpened > 255 ? 255 : sharpened;
  };

  for (let y = 0; y < size; y++) {
    const dyEdge = Math.min(y, size - 1 - y);
    const wy = dyEdge < band ? 0.5 * (1 - Math.cos((Math.PI * dyEdge) / band)) : 1;
    const oy = (y + half) % size;
    for (let x = 0; x < size; x++) {
      const dxEdge = Math.min(x, size - 1 - x);
      const wx = dxEdge < band ? 0.5 * (1 - Math.cos((Math.PI * dxEdge) / band)) : 1;
      const wPrimary = wx * wy;
      const ox = (x + half) % size;

      const p1 = (y * size + x) * 4;
      let r = sampleCrisp(x, y, 0) * wPrimary + sampleCrisp(ox, oy, 0) * (1 - wPrimary);
      let g = sampleCrisp(x, y, 1) * wPrimary + sampleCrisp(ox, oy, 1) * (1 - wPrimary);
      let b = sampleCrisp(x, y, 2) * wPrimary + sampleCrisp(ox, oy, 2) * (1 - wPrimary);

      if (tint) {
        r = r * tint.rMul + (tint.rAdd ?? 0);
        g = g * tint.gMul + (tint.gAdd ?? 0);
        b = b * tint.bMul + (tint.bAdd ?? 0);
      }

      if (quantStep > 1) {
        r = Math.round(r / quantStep) * quantStep;
        g = Math.round(g / quantStep) * quantStep;
        b = Math.round(b / quantStep) * quantStep;
      }
      const [gr, gg, gb] = gradeDarkFantasyTerrainPixel(r, g, b, key);
      dst[p1] = gr;
      dst[p1 + 1] = gg;
      dst[p1 + 2] = gb;
      dst[p1 + 3] = 255;
    }
  }

  octx.putImageData(outImg, 0, 0);
  return out;
}

function makeSeamlessTileFromQuadrant(
  img: HTMLImageElement,
  col: 0 | 1 | 2,
  row: 0 | 1 | 2,
  size: number,
  key: HdTerrainSwatchKey,
  tint?: TerrainQuadrantTint,
  grid: 2 | 3 = 2,
  insetPct = 0.12
): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const qw = Math.floor(w / grid);
  const qh = Math.floor(h / grid);
  const insetX = Math.max(4, Math.floor(qw * insetPct));
  const insetY = Math.max(4, Math.floor(qh * insetPct));
  const sx = col * qw + insetX;
  const sy = row * qh + insetY;
  const sw = Math.max(16, qw - insetX * 2);
  const sh = Math.max(16, qh - insetY * 2);

  const raw = document.createElement('canvas');
  raw.width = size;
  raw.height = size;
  const rctx = raw.getContext('2d', { willReadFrequently: true });
  if (!rctx) return raw;
  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

  const srcData = rctx.getImageData(0, 0, size, size).data;
  const out = makeSeamlessToroidalTile(srcData, size, key, tint, 0);
  disposeCanvas(raw);
  return out;
}

function buildTerrainVariantsFromBase(
  baseCanvas: HTMLCanvasElement,
  key: HdTerrainSwatchKey
): HTMLCanvasElement[] {
  const size = baseCanvas.width || TERRAIN_TEX_SIZE;
  const isSpecialSignature =
    key === 'terrain_astral_flagstone' ||
    key === 'terrain_astral_void' ||
    key === 'terrain_dungeon_astral_tile' ||
    key === 'terrain_bastion_obsidian_court' ||
    key === 'terrain_bastion_storm_sky' ||
    key === 'terrain_throne_ivory_court' ||
    key === 'terrain_throne_mist' ||
    key === 'terrain_savathun_flagstone' ||
    key === 'terrain_savathun_water';

  // 4 distinct seamless transforms + subtle organic moisture/moss/earth shade shifts
  const shifts: readonly [number, number, number][] = isSpecialSignature
    ? [
        [0, 0, 0],
        [-2, -2, 2],
        [2, 2, -2],
        [-3, 0, 3],
      ]
    : [
        [0, 0, 0],
        [-2, 2, -1],
        [2, 1, -2],
        [-2, -2, -1],
      ];

  const variants: HTMLCanvasElement[] = [baseCanvas];
  for (let v = 1; v < 4; v++) {
    const vc = document.createElement('canvas');
    vc.width = size;
    vc.height = size;
    const vctx = vc.getContext('2d', { willReadFrequently: true });
    if (!vctx) {
      variants.push(baseCanvas);
      continue;
    }
    vctx.save();
    if (v === 1) {
      vctx.translate(size, 0);
      vctx.rotate(Math.PI / 2);
    } else if (v === 2) {
      vctx.translate(size, 0);
      vctx.scale(-1, 1);
    } else {
      vctx.translate(0, size);
      vctx.rotate(-Math.PI / 2);
    }
    vctx.drawImage(baseCanvas, 0, 0);
    vctx.restore();

    const [dr, dg, db] = shifts[v];
    if (dr !== 0 || dg !== 0 || db !== 0) {
      const imgData = vctx.getImageData(0, 0, size, size);
      const px = imgData.data;
      for (let i = 0; i < px.length; i += 4) {
        px[i] = clampByte(px[i] + dr);
        px[i + 1] = clampByte(px[i + 1] + dg);
        px[i + 2] = clampByte(px[i + 2] + db);
      }
      vctx.putImageData(imgData, 0, 0);
    }
    variants.push(vc);
  }
  return variants;
}

const loadedStandaloneTerrain = new Set<HdTerrainSwatchKey>();

function ensureTerrainPackLoaded(pack: TerrainPack2x2Spec): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (loadingUrls.has(pack.url)) return;
  if (pack.entries.every((e) => loadedStandaloneTerrain.has(e.key))) return;

  loadingUrls.add(pack.url);
  enqueueImageLoad(
    pack.url,
    (img) => {
      try {
        for (const entry of pack.entries) {
          const tileCanvas = makeSeamlessTileFromQuadrant(
            img,
            entry.col,
            entry.row,
            TERRAIN_TEX_SIZE,
            entry.key,
            entry.tint,
            pack.grid ?? 2,
            entry.insetPct ?? 0.12
          );
          slicedGroundTilesCache.set(entry.key, tileCanvas);
          slicedGroundVariantTilesCache.set(
            entry.key,
            buildTerrainVariantsFromBase(tileCanvas, entry.key)
          );
          loadedStandaloneTerrain.add(entry.key);
        }
        terrainPatternVersion += 1;
      } catch {
        // keep procedural fallback if decode fails
      } finally {
        loadingUrls.delete(pack.url);
        notifyLoadListeners();
      }
    },
    () => {
      loadingUrls.delete(pack.url);
    }
  );
}

function ensureStandaloneTerrainLoaded(key: HdTerrainSwatchKey): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  const pack = TERRAIN_PACK_BY_KEY.get(key);
  if (pack) {
    ensureTerrainPackLoaded(pack);
    return;
  }

  const url = STANDALONE_TERRAIN_URLS[key];
  if (!url || loadedStandaloneTerrain.has(key) || loadingUrls.has(url)) return;

  loadingUrls.add(url);
  enqueueImageLoad(
    url,
    (img) => {
      try {
        const size = TERRAIN_TEX_SIZE;
        const baseCanvas = document.createElement('canvas');
        baseCanvas.width = size;
        baseCanvas.height = size;
        const bctx = baseCanvas.getContext('2d', { willReadFrequently: true });
        if (bctx) {
          bctx.imageSmoothingEnabled = true;
          bctx.imageSmoothingQuality = 'high';
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          // Crop 8% interior to remove edge vignette & border artifacts before toroidal seamless blending
          const cropX = Math.floor(w * 0.08);
          const cropY = Math.floor(h * 0.08);
          const cropW = Math.max(16, w - cropX * 2);
          const cropH = Math.max(16, h - cropY * 2);
          bctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, size, size);
          const rawImg = bctx.getImageData(0, 0, size, size);

          // Bake per-swatch toroidal seamless blending + unified dark-fantasy color grading
          (Object.entries(STANDALONE_TERRAIN_URLS) as Array<[HdTerrainSwatchKey, string]>).forEach(
            ([swatchKey, swatchUrl]) => {
              if (swatchUrl !== url) return;
              const seamlessCanvas = makeSeamlessToroidalTile(rawImg.data, size, swatchKey, undefined, 0);
              slicedGroundTilesCache.set(swatchKey, seamlessCanvas);
              slicedGroundVariantTilesCache.set(
                swatchKey,
                buildTerrainVariantsFromBase(seamlessCanvas, swatchKey)
              );
              loadedStandaloneTerrain.add(swatchKey);
            }
          );
          disposeCanvas(baseCanvas);
          terrainPatternVersion += 1;
        }
      } catch {
        // keep procedural fallback if decode fails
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

function ensureSeamlessTerrainBaked(key: HdTerrainSwatchKey): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  ensureStandaloneTerrainLoaded(key);
  const cached = slicedGroundTilesCache.get(key);
  if (cached) return cached;
  const canvas = buildSeamlessTerrainCanvas(key);
  slicedGroundTilesCache.set(key, canvas);
  slicedGroundVariantTilesCache.set(key, buildTerrainVariantsFromBase(canvas, key));
  return canvas;
}

function ensureSeamlessTerrainVariantBaked(
  key: HdTerrainSwatchKey,
  variantIdx: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const safeVariant = ((variantIdx % 4) + 4) % 4;
  ensureSeamlessTerrainBaked(key);
  let variants = slicedGroundVariantTilesCache.get(key);
  if (!variants) {
    const base = slicedGroundTilesCache.get(key);
    if (!base) return null;
    variants = buildTerrainVariantsFromBase(base, key);
    slicedGroundVariantTilesCache.set(key, variants);
  }
  return variants[safeVariant] ?? variants[0] ?? null;
}

function ensureSinglePropLoaded(url: string): void {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  if (singlePropUrlCache.has(url) || loadingUrls.has(url)) return;

  loadingUrls.add(url);
  enqueueImageLoad(
    url,
    (img) => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const work = document.createElement('canvas');
        work.width = w;
        work.height = h;
        const wctx = work.getContext('2d', { willReadFrequently: true });
        if (wctx) {
          wctx.imageSmoothingEnabled = false;
          wctx.drawImage(img, 0, 0, w, h);
          const srcData = wctx.getImageData(0, 0, w, h).data;
          const cut = processEnvCellCutout(srcData, w, 0, 0, w, h);
          singlePropUrlCache.set(url, cut);
        }
        disposeCanvas(work);
      } catch {
        // ignore read failure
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

const envDataUrlCache = new Map<HdEnvPropKey, string>();

export function getHdEnvCanvas(key: HdEnvPropKey): HTMLCanvasElement | null {
  const singleUrl = SINGLE_ENV_PROP_URLS[key];
  if (singleUrl) {
    const cut = singlePropUrlCache.get(singleUrl);
    if (cut) return cut;
    ensureSinglePropLoaded(singleUrl);
    return null;
  }

  const ref = PROP_KEY_TO_SLOT.get(key);
  if (!ref) return null;

  const cells = slicedPropSheetCache.get(ref.sheet.url);
  if (cells && cells[ref.slotIdx]) {
    return cells[ref.slotIdx];
  }

  ensurePropSheetLoaded(ref.sheet);
  return null;
}

export function getHdEnvDataUrl(key: HdEnvPropKey): string | null {
  const cached = envDataUrlCache.get(key);
  if (cached) return cached;
  const canvas = getHdEnvCanvas(key);
  if (!canvas) return null;
  try {
    const url = canvas.toDataURL('image/png');
    envDataUrlCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

export function mapTileTypeToTerrainSwatch(tile: TileType): HdTerrainSwatchKey {
  switch (tile) {
    case 'water':
    case 'port':
      return 'terrain_water';
    case 'meadow':
      return 'terrain_meadow';
    case 'sand':
      return 'terrain_sand';
    case 'tundra':
      return 'terrain_tundra';
    case 'savanna':
      return 'terrain_savanna';
    case 'jungle':
    case 'pine':
    case 'cherry_grove':
    case 'dense_forest':
      return 'terrain_jungle_floor';
    case 'red_outback':
      return 'terrain_red_outback';
    case 'road':
    case 'town':
      return 'terrain_road_cobble';
    case 'forum':
    case 'labyrinth':
    case 'obelisk':
    case 'shrine':
    case 'spell_shop':
    case 'stone_circle':
    case 'clay_ruin':
    case 'ziggurat':
    case 'sun_temple':
    case 'stepwell':
    case 'pagoda':
    case 'building':
    case 'colosseum':
    case 'summoning_pad':
      return 'terrain_ruin_stone';
    case 'mountain':
    case 'plateau':
      return 'terrain_mountain_rock';
    case 'pale_bastion':
      return 'terrain_bastion_obsidian_court';
    case 'astral_spire':
      return 'terrain_astral_flagstone';
    case 'gates_tartarus':
    case 'portal':
      return 'terrain_arcane_slate';
    case 'prairie':
    case 'reed':
    default:
      return 'terrain_prairie';
  }
}

const terrainPatternVersionMap = new WeakMap<CanvasRenderingContext2D, number>();

export function getHdTerrainVariantPatternByKey(
  key: HdTerrainSwatchKey,
  variantIdx: number,
  ctx: CanvasRenderingContext2D
): CanvasPattern | null {
  if (!TERRAIN_KEY_TO_SLOT.has(key)) return null;
  const safeVariant = ((variantIdx % 4) + 4) % 4;
  const cacheKey = `${key}:${safeVariant}`;

  const cachedVer = terrainPatternVersionMap.get(ctx) ?? 0;
  let ctxMap = terrainPatternWeakCache.get(ctx);
  if (cachedVer !== terrainPatternVersion) {
    ctxMap = new Map();
    terrainPatternWeakCache.set(ctx, ctxMap);
    terrainPatternVersionMap.set(ctx, terrainPatternVersion);
  }

  if (ctxMap && ctxMap.has(cacheKey)) {
    return ctxMap.get(cacheKey) ?? null;
  }

  const tileCanvas =
    safeVariant === 0
      ? ensureSeamlessTerrainBaked(key)
      : ensureSeamlessTerrainVariantBaked(key, safeVariant);
  if (!tileCanvas) {
    return null;
  }

  const pat = ctx.createPattern(tileCanvas, 'repeat');
  if (!ctxMap) {
    ctxMap = new Map();
    terrainPatternWeakCache.set(ctx, ctxMap);
  }
  ctxMap.set(cacheKey, pat);
  return pat;
}

export function getHdTerrainVariantPattern(
  tile: TileType,
  variantIdx: number,
  ctx: CanvasRenderingContext2D
): CanvasPattern | null {
  return getHdTerrainVariantPatternByKey(mapTileTypeToTerrainSwatch(tile), variantIdx, ctx);
}

export function getHdTerrainPatternByKey(
  key: HdTerrainSwatchKey,
  ctx: CanvasRenderingContext2D
): CanvasPattern | null {
  return getHdTerrainVariantPatternByKey(key, 0, ctx);
}

export function getHdTerrainPattern(
  tile: TileType,
  ctx: CanvasRenderingContext2D
): CanvasPattern | null {
  return getHdTerrainVariantPatternByKey(mapTileTypeToTerrainSwatch(tile), 0, ctx);
}

/**
 * Resolves the tailored 64-bit ARPG dungeon floor swatch for PoE2-style themed zones & Gauntlet floors.
 * Returns null when standard biome ground textures (water, meadow, forest floor, sand) should remain primary.
 */
export function getThemedZoneTerrainSwatch(
  biome: BiomeId,
  tile: TileType,
  isGauntletFloor = false
): HdTerrainSwatchKey | null {
  if (isGauntletFloor) {
    if (tile === 'water' || tile === 'port') return 'terrain_astral_void';
    if (tile === 'road' || tile === 'forum' || tile === 'portal') return 'terrain_dungeon_astral_tile';
    return 'terrain_astral_flagstone';
  }
  if (tile === 'water' || tile === 'port') return null;

  const isStoneRoadOrPlaza =
    tile === 'road' ||
    tile === 'forum' ||
    tile === 'town' ||
    tile === 'shrine' ||
    tile === 'obelisk' ||
    tile === 'portal' ||
    tile === 'stone_circle' ||
    tile === 'clay_ruin' ||
    tile === 'labyrinth' ||
    tile === 'colosseum' ||
    tile === 'sun_temple' ||
    tile === 'ziggurat' ||
    tile === 'stepwell' ||
    tile === 'pagoda' ||
    tile === 'spell_shop' ||
    tile === 'summoning_pad';

  switch (biome) {
    case 'eastern_europe':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_crypt_slate';
      if (tile === 'reed' || tile === 'pine' || tile === 'dense_forest') return 'terrain_dungeon_mire_earth';
      return 'terrain_dungeon_flagstone';
    case 'scandinavia':
    case 'greenland':
    case 'iceland':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_frost_stone';
      return null;
    case 'ancient_greece':
    case 'southern_europe':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_marble_court';
      return null;
    case 'mediterranean':
    case 'africa':
    case 'australia':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_sandstone_floor';
      return null;
    case 'uk':
    case 'europe':
    case 'north_america':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_moss_stone';
      if (tile === 'reed') return 'terrain_dungeon_mire_earth';
      return null;
    case 'japan':
    case 'asia':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_flagstone';
      return null;
    case 'south_america':
      if (isStoneRoadOrPlaza) return 'terrain_dungeon_moss_stone';
      if (tile === 'reed') return 'terrain_dungeon_mire_earth';
      return null;
    default:
      return isStoneRoadOrPlaza ? 'terrain_dungeon_flagstone' : null;
  }
}

/**
 * Eagerly queues the new 64-bit 3D obstacle, landmark, and dungeon floor texture sheets
 * so themed zones display upgraded artwork immediately with zero pop-in.
 */
export function preloadThemedDungeonArt(): void {
  const keys: HdEnvPropKey[] = [
    'obs_ruin_wall_stone',
    'obs_tree_cluster_temperate',
    'prop_zone_waypoint',
    'prop_zone_gate_arch',
    'prop_rune_monolith',
    'prop_dungeon_shrine_altar',
    'prop_chest_closed',
    'prop_chest_open',
    'struct_obelisk',
    'struct_shrine_fountain',
    'struct_spell_shop',
    'struct_stone_circle',
    'struct_clay_ruin',
    'struct_ziggurat',
    'struct_sun_temple',
    'struct_stepwell',
    'struct_pagoda',
    'struct_labyrinth',
    'struct_forum',
    'struct_town_citadel',
    'tree_oak',
  ];
  for (const k of keys) {
    getHdEnvCanvas(k);
  }
  const terrainKeys: HdTerrainSwatchKey[] = [
    'terrain_dungeon_flagstone',
    'terrain_dungeon_moss_stone',
    'terrain_dungeon_crypt_slate',
    'terrain_dungeon_marble_court',
    'terrain_dungeon_sandstone_floor',
    'terrain_dungeon_frost_stone',
    'terrain_dungeon_astral_tile',
    'terrain_dungeon_crimson_brick',
    'terrain_dungeon_mire_earth',
  ];
  for (const tk of terrainKeys) {
    ensureStandaloneTerrainLoaded(tk);
  }
}
