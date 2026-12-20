import type { MapTileCell, WorldNode } from '../data/worldData';
import type { RoamingEntity } from '../types/game';
import type { EnemyTemplate } from '../data/combatData';
import {
  CELESTIAL_AFFIXES,
  CELESTIAL_BOSS_ROSTER,
  CELESTIAL_FLOOR_MODIFIERS,
  CELESTIAL_REGULAR_ROSTER,
  CelestialAffixSpec,
  CelestialFloorModifier,
  CelestialModifierId,
  buildScaledCelestialTemplate,
  getCelestialFloorScaling,
} from '../data/celestialGauntletData';

export const GAUNTLET_FLOOR_WIDTH = 26;
export const GAUNTLET_FLOOR_HEIGHT = 20;

export type GauntletFloorOrientation = 0 | 1 | 2 | 3;

export interface GauntletBlueprintSpec {
  id: string;
  name: string;
  archetypeTag: string;
  /** 20 rows x 26 cols ASCII architectural map:
   *  # = solid 2.5D astral wall / pillar
   *  ~ = cosmic void chasm (impassable)
   *  . = walkable astral flagstone
   *  : = luminous starlight causeway / sightline road
   *  S = player spawn & return portal
   *  X = Ascendant Stairs (locked until Floor Guardian falls)
   *  A = optional Starlight Shrine / Celestial Cache alcove
   *  P = celestial pack staging anchor
   */
  rows: readonly string[];
}

export interface GeneratedGauntletFloor {
  floor: number;
  seed: number;
  blueprintId: string;
  blueprintName: string;
  archetypeTag: string;
  orientation: GauntletFloorOrientation;
  orientationLabel: string;
  modifier: CelestialFloorModifier;
  mapGrid: MapTileCell[][];
  fullFogGrid: number[][];
  nodes: WorldNode[];
  entities: RoamingEntity[];
  /** Lookup of pre-built scaled celestial templates keyed by entity instance ID */
  templateByEntityId: Record<string, EnemyTemplate>;
  spawnPos: { x: number; y: number };
  stairsPos: { x: number; y: number };
  guardianEntityId: string;
  guardianName: string;
  isApexBossFloor: boolean;
  totalInitialFoes: number;
}

const ORIENTATION_LABELS: Record<GauntletFloorOrientation, string> = {
  0: 'Northbound',
  1: 'Mirrored West',
  2: 'Inverted South',
  3: 'Rotated Eclipse',
};

/**
 * 20 Distinct Procedural Architectural Blueprints (each 26 cols x 20 rows).
 * Combined with 4 dihedral orientation transforms = 80 distinct spatial layouts.
 */
export const GAUNTLET_FLOOR_BLUEPRINTS: readonly GauntletBlueprintSpec[] = [
  {
    id: 'astral_rings',
    name: 'Concentric Astral Rings',
    archetypeTag: 'Orbital Ring',
    rows: [
      '##########################',
      '#~~~~~......X.......~~~~~#',
      '#~~~....###:::###....~~~~#',
      '#~~...##...:::...##...~~~#',
      '#~~..#..P..:::..P..#..~~~#',
      '#~~..#..~~:::::~~..#..~~~#',
      '#~~..A..~..###..~..A..~~~#',
      '#~~..#..~.#...#.~..#..~~~#',
      '#~~..:::::#.P.#:::::..~~~#',
      '#~~..:::::#...#:::::..~~~#',
      '#~~..#..~.#...#.~..#..~~~#',
      '#~~..#..~..###..~..#..~~~#',
      '#~~..#..~~:::::~~..#..~~~#',
      '#~~..#..P..:::..P..#..~~~#',
      '#~~...##...:::...##...~~~#',
      '#~~~....###:::###....~~~~#',
      '#~~~~~.....:::......~~~~~#',
      '#~~~~~.....:S:......~~~~~#',
      '#~~~~~..............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'twin_bridges',
    name: 'Twin Starlight Bridges',
    archetypeTag: 'Dual Causeway',
    rows: [
      '##########################',
      '#~~~~......:X:......~~~~~#',
      '#~~~~....#######....~~~~~#',
      '#~~~~..A...:::...A..~~~~~#',
      '#~~~~..:::::::......~~~~~#',
      '#~~~~..:::~:::~:::..~~~~~#',
      '#~~~~..:P:~:::~:P:..~~~~~#',
      '#~~~~..:::~:::~:::..~~~~~#',
      '#~~~~..:::~###~:::..~~~~~#',
      '#~~~~..:::..P..:::..~~~~~#',
      '#~~~~..:::..:..:::..~~~~~#',
      '#~~~~..:::~###~:::..~~~~~#',
      '#~~~~..:P:~:::~:P:..~~~~~#',
      '#~~~~..:::~:::~:::..~~~~~#',
      '#~~~~..:::::::......~~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~....##:::##....~~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'fractured_arena',
    name: 'Fractured Colosseum',
    archetypeTag: 'Ruined Arena',
    rows: [
      '##########################',
      '#~~~......::X::......~~~~#',
      '#~~..##...:::::...##..~~~#',
      '#~~.#A#..P..:..P..#A#.~~~#',
      '#~~.#.#.....:.....#.#.~~~#',
      '#~~....##.......##....~~~#',
      '#~~..~...#..P..#...~..~~~#',
      '#~~..~~..#.....#..~~..~~~#',
      '#~~...::::..#..::::...~~~#',
      '#~~...:::..#.#..:::...~~~#',
      '#~~...::::..#..::::...~~~#',
      '#~~..~~..#.....#..~~..~~~#',
      '#~~..~...#..P..#...~..~~~#',
      '#~~....##.......##....~~~#',
      '#~~..P.....:::.....P..~~~#',
      '#~~..##....:::....##..~~~#',
      '#~~~.......:::.......~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'spiral_gallery',
    name: 'Spiral Observatory',
    archetypeTag: 'Winding Spiral',
    rows: [
      '##########################',
      '#..::::::::::::::::::::..#',
      '#..:#################::..#',
      '#..:#...P........A..#::..#',
      '#..:#.#############.#::..#',
      '#..:#.#....:::....#.#::..#',
      '#..:#.#.P..:X:..P.#.#::..#',
      '#..:#.#....:::....#.#::..#',
      '#..:#.###..:::..###.#::..#',
      '#..:#.....#~~~#.....#::..#',
      '#..:###...#~~~#...###::..#',
      '#..:...#..#~~~#..#..P::..#',
      '#..:P..#..#####..#...::..#',
      '#..:...#.........#...::..#',
      '#..:######.....######::..#',
      '#..:A.....:::::......::..#',
      '#..:::::::.....::::::....#',
      '#...........S............#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'cruciform_sanctuary',
    name: 'Cruciform Sanctuary',
    archetypeTag: 'Grand Nave',
    rows: [
      '##########################',
      '#~~~~~~....:X:....~~~~~~~#',
      '#~~~~~~....:::....~~~~~~~#',
      '#~~~~~~.#..:::..#.~~~~~~~#',
      '#~~~~~~.#.P:::P.#.~~~~~~~#',
      '#~~~#####..:::..#####~~~~#',
      '#~~~#..A...:::...A..#~~~~#',
      '#~~~#..##..:::..##..#~~~~#',
      '#~~~#..P..:::::..P..#~~~~#',
      '#~~~#::::::#.#::::::#~~~~#',
      '#~~~#..P..:::::..P..#~~~~#',
      '#~~~#..##..:::..##..#~~~~#',
      '#~~~#......:::......#~~~~#',
      '#~~~#####..:::..#####~~~~#',
      '#~~~~~~.#..:::..#.~~~~~~~#',
      '#~~~~~~.#..:::..#.~~~~~~~#',
      '#~~~~~~....:::....~~~~~~~#',
      '#~~~~~~....:S:....~~~~~~~#',
      '#~~~~~~...........~~~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'collapsed_observatory',
    name: 'Collapsed Observatory',
    archetypeTag: 'Shattered Dome',
    rows: [
      '##########################',
      '#~~........:X:........~~~#',
      '#~~...###..:::..###...~~~#',
      '#~~..#...#.:::..#..#..~~~#',
      '#~~..#.A...:::...P.#..~~~#',
      '#~~..#..#~~:::~~#..#..~~~#',
      '#~~.....~~~:::~~~.....~~~#',
      '#~~..##....#.#....##..~~~#',
      '#~~..#..P..#.#..P..#..~~~#',
      '#~~.....::.....::.....~~~#',
      '#~~..#..::..#..::..#..~~~#',
      '#~~..#..#..###..#..#..~~~#',
      '#~~..P.....:::.....A..~~~#',
      '#~~..~~~...:::...~~~..~~~#',
      '#~~...##...:::...##...~~~#',
      '#~~......P.:::........~~~#',
      '#~~~.......:::.......~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'mirrored_halls',
    name: 'Mirrored Star-Halls',
    archetypeTag: 'Dual Gallery',
    rows: [
      '##########################',
      '#.........::X::..........#',
      '#..####...:::::...####...#',
      '#..#..#..P..:..P..#..#...#',
      '#..#A.#.....:.....#.A#...#',
      '#..#..###..###..###..#...#',
      '#..#.....#~~~~~#.....#...#',
      '#..#..P..#~~~~~#..P..#...#',
      '#..#.....:::::::.....#...#',
      '#..###...#~~~~~#...###...#',
      '#..#.....#~~~~~#.....#...#',
      '#..#..P..#~~~~~#..P..#...#',
      '#..#.....#~~~~~#.....#...#',
      '#..#..###..###..###..#...#',
      '#..#.......:::.......#...#',
      '#..####....:::....####...#',
      '#..........:::...........#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'constellation_islands',
    name: 'Constellation Isles',
    archetypeTag: 'Void Archipelago',
    rows: [
      '##########################',
      '#~~~~~~~...:::...~~~~~~~~#',
      '#~~~~~~~...:X:...~~~~~~~~#',
      '#~~~~~~~...:::...~~~~~~~~#',
      '#~~...~~~~..:..~~~~...~~~#',
      '#~~.A.::::..:..::::.P.~~~#',
      '#~~...~~~~..:..~~~~...~~~#',
      '#~~~~~~~~~..:..~~~~~~~~~~#',
      '#~~~~~....:::::....~~~~~~#',
      '#~~~~~..P..#.#..P..~~~~~~#',
      '#~~~~~....:::::....~~~~~~#',
      '#~~~~~~~~~..:..~~~~~~~~~~#',
      '#~~...~~~~..:..~~~~...~~~#',
      '#~~.P.::::..:..::::.A.~~~#',
      '#~~...~~~~..:..~~~~...~~~#',
      '#~~~~~~~...:::...~~~~~~~~#',
      '#~~~~~~~...:::...~~~~~~~~#',
      '#~~~~~~~...:S:...~~~~~~~~#',
      '#~~~~~~~.........~~~~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'eclipse_citadel',
    name: 'Eclipse Citadel',
    archetypeTag: 'Fortified Keep',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#..#######.:::.#######...#',
      '#..#..A..#..:..#..A..#...#',
      '#..#.....#..:..#.....#...#',
      '#..#..P....:::....P..#...#',
      '#..###..####.####..###...#',
      '#......#.........#.......#',
      '#..##..#..P...P..#..##...#',
      '#..##..#....#....#..##...#',
      '#..##..#.........#..##...#',
      '#......####...####.......#',
      '#..##......:::......##...#',
      '#..#...P...:::...P...#...#',
      '#..#..###..:::..###..#...#',
      '#..#.......:::.......#...#',
      '#..........:::...........#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'labyrinth_archive',
    name: 'Archive Cloister',
    archetypeTag: 'Pillared Cloister',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#..#..#..#..:..#..#..#...#',
      '#..#..#..#..:..#..#..#...#',
      '#....P.....:::.....P.....#',
      '#..####..##:::##..####...#',
      '#..#A....#..:..#....A#...#',
      '#..#..##.#..:..#.##..#...#',
      '#.....##...:::...##......#',
      '#..####..#..P..#..####...#',
      '#..#.....#.....#.....#...#',
      '#..#..##.##...##.##..#...#',
      '#.....##...:::...##......#',
      '#..#..P....:::....P..#...#',
      '#..####..##:::##..####...#',
      '#..........:::...........#',
      '#...#......:::......#....#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'comet_causeway',
    name: 'Comet Causeway',
    archetypeTag: 'Diagonal Span',
    rows: [
      '##########################',
      '#~~~~~~~~~~~~~~~....:X:..#',
      '#~~~~~~~~~~~~~~.....:::..#',
      '#~~~~~~~~~~~~~...#..:::..#',
      '#~~~~~~~~~~~....P..::::..#',
      '#~~~~~~~~~~...A...::::~..#',
      '#~~~~~~~~~..##...::::~~..#',
      '#~~~~~~~~..P....::::~~~..#',
      '#~~~~~~~.......::::~~~~..#',
      '#~~~~~~...#.#.::::~~~~~..#',
      '#~~~~~...P...::::~~~~~~..#',
      '#~~~~.......::::~~~~~~~..#',
      '#~~~..##...::::~~~~~~~~..#',
      '#~~..A....::::~~~P~~~~~..#',
      '#~~..P...::::~~~~~~~~~~..#',
      '#~~.....::::~~~~~~~~~~~..#',
      '#~~..#..:::~~~~~~~~~~~~..#',
      '#~~..:S:::~~~~~~~~~~~~~..#',
      '#~~......~~~~~~~~~~~~~~..#',
      '##########################',
    ],
  },
  {
    id: 'trident_promenade',
    name: 'Trident Promenade',
    archetypeTag: 'Three-Lane Assault',
    rows: [
      '##########################',
      '#~~~~......:X:......~~~~~#',
      '#~~~~..:::::::......~~~~~#',
      '#~~~~..:..:::::..:..~~~~~#',
      '#~~~~..:.#..:..#.:..~~~~~#',
      '#~~~~..:P#..:..#P:..~~~~~#',
      '#~~~~..:.#..P..#.:..~~~~~#',
      '#~~~~..:.#..:..#.:..~~~~~#',
      '#~~~~..:A#..:..#A:..~~~~~#',
      '#~~~~..:.#..:..#.:..~~~~~#',
      '#~~~~..:.#..P..#.:..~~~~~#',
      '#~~~~..:P#..:..#P:..~~~~~#',
      '#~~~~..:.#..:..#.:..~~~~~#',
      '#~~~~..:::::::......~~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~...##.:::.##...~~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'hourglass_vault',
    name: 'Hourglass Chronos Vault',
    archetypeTag: 'Chokepoint Vault',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#..#.......:::.......#...#',
      '#..#..A..P..:..P..A..#...#',
      '#..##.......:.......##...#',
      '#~~~###....:::....###~~~~#',
      '#~~~~~##...:::...##~~~~~~#',
      '#~~~~~~~#..:::..#~~~~~~~~#',
      '#~~~~~~~~#.:::..#~~~~~~~~#',
      '#~~~~~~~~#.:P:.#~~~~~~~~~#',
      '#~~~~~~~~#.:::..#~~~~~~~~#',
      '#~~~~~~~#..:::..#~~~~~~~~#',
      '#~~~~~##...:::...##~~~~~~#',
      '#~~~###..P.:::.P..###~~~~#',
      '#..##......:::......##...#',
      '#..#.......:::.......#...#',
      '#..#.......:::.......#...#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'zenith_amphitheater',
    name: 'Zenith Amphitheater',
    archetypeTag: 'Tiered Sanctum',
    rows: [
      '##########################',
      '#~~~~......:X:......~~~~~#',
      '#~~~...##..:::..##...~~~~#',
      '#~~..##....:::....##..~~~#',
      '#~~.#..P...:::...P..#.~~~#',
      '#~~.#.#####:::#####.#.~~~#',
      '#~~.#.#A.........A#.#.~~~#',
      '#~~...#..##...##..#...~~~#',
      '#~~.P....#..P..#....P.~~~#',
      '#~~...#..#.....#..#...~~~#',
      '#~~.#.#..##...##..#.#.~~~#',
      '#~~.#.#####:::#####.#.~~~#',
      '#~~.#......:::......#.~~~#',
      '#~~..##..P.:::.P..##..~~~#',
      '#~~~...##..:::..##...~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'shattered_colonnade',
    name: 'Shattered Colonnade',
    archetypeTag: 'Column Gallery',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#...#...#..:::..#...#....#',
      '#.......P..:::..P........#',
      '#...#...#..:::..#...#....#',
      '#..A.......:::.......A...#',
      '#...#...#..:::..#...#....#',
      '#....~~....:::....~~.....#',
      '#...#~~.#..:P:..#.~~#....#',
      '#....~~....:::....~~.....#',
      '#...#...#..:::..#...#....#',
      '#.......P..:::..P........#',
      '#...#...#..:::..#...#....#',
      '#..........:::...........#',
      '#...#...#..:::..#...#....#',
      '#..........:::...........#',
      '#...#......:::......#....#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'hex_orrery',
    name: 'Planetary Orrery',
    archetypeTag: 'Orbital Hub',
    rows: [
      '##########################',
      '#~~~~~.....:X:.....~~~~~~#',
      '#~~~~..###.:::.###..~~~~~#',
      '#~~~..#....:::....#..~~~~#',
      '#~~..#.A..P:::P..A.#..~~~#',
      '#~~.#..~~..:::..~~..#.~~~#',
      '#~~.#.~~~..###..~~~.#.~~~#',
      '#~~.#.~~..#...#..~~.#.~~~#',
      '#~~.::::::#.P.#::::::.~~~#',
      '#~~.::::::#...#::::::.~~~#',
      '#~~.#.~~..#...#..~~.#.~~~#',
      '#~~.#.~~~..###..~~~.#.~~~#',
      '#~~.#..~~..:::..~~..#.~~~#',
      '#~~..#....P:::P....#..~~~#',
      '#~~~..#....:::....#..~~~~#',
      '#~~~~..###.:::.###..~~~~~#',
      '#~~~~~.....:::.....~~~~~~#',
      '#~~~~~.....:S:.....~~~~~~#',
      '#~~~~~.............~~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'void_rift_canyon',
    name: 'Void-Rift Canyon',
    archetypeTag: 'Bridged Chasm',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#..#.......:::.......#...#',
      '#..#..P....:::....P..#...#',
      '#..A.......:::.......#...#',
      '#~~~~~~~~..:::..~~~~~~~~~#',
      '#~~~..:::..:::..:::..~~~~#',
      '#~~~..:::~~~~~~~:::..~~~~#',
      '#~~~..:P:~~~~~~~:P:..~~~~#',
      '#~~~..:::~~~~~~~:::..~~~~#',
      '#~~~..:::..:::..:::..~~~~#',
      '#~~~~~~~~..:::..~~~~~~~~~#',
      '#..#.......:::.......A...#',
      '#..#..P....:::....P..#...#',
      '#..##......:::......##...#',
      '#..........:::...........#',
      '#..........:::...........#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'prism_cathedral',
    name: 'Prismatic Cathedral',
    archetypeTag: 'Astral Basilica',
    rows: [
      '##########################',
      '#~~~~......:X:......~~~~~#',
      '#~~~..####.:::.####..~~~~#',
      '#~~..#....:::::....#..~~~#',
      '#~~..#.A..#...#..A.#..~~~#',
      '#~~..#....#...#....#..~~~#',
      '#~~..#..P..:::..P..#..~~~#',
      '#~~..###...:::...###..~~~#',
      '#~~..#..#..:::..#..#..~~~#',
      '#~~..#.....:P:.....#..~~~#',
      '#~~..#..#..:::..#..#..~~~#',
      '#~~..###...:::...###..~~~#',
      '#~~..#..P..:::..P..#..~~~#',
      '#~~..#.....:::.....#..~~~#',
      '#~~..####..:::..####..~~~#',
      '#~~~.......:::.......~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
  {
    id: 'pendulum_gallery',
    name: 'Pendulum Galleries',
    archetypeTag: 'Baffled Halls',
    rows: [
      '##########################',
      '#..........:X:...........#',
      '#..#############.........#',
      '#..#..A.....P..#....#....#',
      '#..#...........#....#....#',
      '#..#####...#####..P.#....#',
      '#..........:::......#....#',
      '#....#.....:::..#####....#',
      '#....#..P..:::...........#',
      '#....#.....:::..#..P.....#',
      '#....#####.:::..#........#',
      '#..........:::..#####....#',
      '#..#####...:::......#....#',
      '#..#..P....:::...A..#....#',
      '#..#.......:::......#....#',
      '#..#########...######....#',
      '#..........:::...........#',
      '#..........:S:...........#',
      '#........................#',
      '##########################',
    ],
  },
  {
    id: 'crown_observatory',
    name: 'Sovereign Crown Observatory',
    archetypeTag: 'Apex Sanctum',
    rows: [
      '##########################',
      '#~~~.......:X:.......~~~~#',
      '#~~..###...:::...###..~~~#',
      '#~~.#A..#..:::..#..A#.~~~#',
      '#~~.#...#..:::..#...#.~~~#',
      '#~~..###.P.:::.P.###..~~~#',
      '#~~..~....#####....~..~~~#',
      '#~~..~~..#.....#..~~..~~~#',
      '#~~..~...#..P..#...~..~~~#',
      '#~~..::::#.....#::::..~~~#',
      '#~~..~...#.....#...~..~~~#',
      '#~~..~~..##...##..~~..~~~#',
      '#~~..~.....:::.....~..~~~#',
      '#~~..#..P..:::..P..#..~~~#',
      '#~~..##....:::....##..~~~#',
      '#~~~.......:::.......~~~~#',
      '#~~~~......:::......~~~~~#',
      '#~~~~......:S:......~~~~~#',
      '#~~~~...............~~~~~#',
      '##########################',
    ],
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function transformCoord(
  x: number,
  y: number,
  orientation: GauntletFloorOrientation
): { x: number; y: number } {
  const w = GAUNTLET_FLOOR_WIDTH;
  const h = GAUNTLET_FLOOR_HEIGHT;
  switch (orientation) {
    case 1:
      return { x: w - 1 - x, y };
    case 2:
      return { x, y: h - 1 - y };
    case 3:
      return { x: w - 1 - x, y: h - 1 - y };
    case 0:
    default:
      return { x, y };
  }
}

function isInsideInnerBounds(x: number, y: number): boolean {
  return x >= 1 && x < GAUNTLET_FLOOR_WIDTH - 1 && y >= 1 && y < GAUNTLET_FLOOR_HEIGHT - 1;
}

/**
 * Guarantees BFS connectivity from `origin` to `target` by carving a 1-2 tile luminous star-bridge
 * if any procedural wall/chasm ever separates them.
 */
function ensurePathConnected(
  grid: MapTileCell[][],
  origin: { x: number; y: number },
  target: { x: number; y: number }
): void {
  const w = GAUNTLET_FLOOR_WIDTH;
  const h = GAUNTLET_FLOOR_HEIGHT;
  const visited = new Uint8Array(w * h);
  const qx: number[] = [origin.x];
  const qy: number[] = [origin.y];
  visited[origin.y * w + origin.x] = 1;
  let head = 0;

  while (head < qx.length) {
    const cx = qx[head];
    const cy = qy[head];
    head++;
    if (cx === target.x && cy === target.y) return;
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isInsideInnerBounds(nx, ny)) continue;
      const idx = ny * w + nx;
      if (visited[idx]) continue;
      if (grid[ny][nx].walkable) {
        visited[idx] = 1;
        qx.push(nx);
        qy.push(ny);
      }
    }
  }

  // Not connected — carve a crisp starlight causeway from origin toward target
  let cx = origin.x;
  let cy = origin.y;
  let safety = 0;
  while ((cx !== target.x || cy !== target.y) && safety < 200) {
    safety++;
    if (cx !== target.x) {
      cx += cx < target.x ? 1 : -1;
    } else if (cy !== target.y) {
      cy += cy < target.y ? 1 : -1;
    }
    if (isInsideInnerBounds(cx, cy)) {
      const cell = grid[cy][cx];
      if (!cell.walkable) {
        cell.tile = 'road';
        cell.roadStyle = 'weathered_stone';
        cell.walkable = true;
      }
    }
  }
}

export interface GenerateGauntletFloorOptions {
  floor: number;
  seed?: number;
  preferredBlueprintId?: string;
  preferredOrientation?: GauntletFloorOrientation;
  preferredModifierId?: CelestialModifierId;
  recentBlueprintIds?: string[];
  isAscended?: boolean;
}

/**
 * Generates a complete playable 2.5D Shattered Gauntlet Spire floor with:
 * - 1 of 20 distinct architectural blueprints × 4 orientation transforms (80 layouts)
 * - Guaranteed BFS navigability & safe entry pocket
 * - Pack-grouped celestial roaming monsters + 1 Floor Guardian / Apex Sovereign guarding the Ascendant Stairs
 * - Interactive Alcove Landmarks (Starlight Shrine + Celestial Cache) + Entry Return Portal + Ascendant Stairs
 */
export function generateGauntletFloor(opts: GenerateGauntletFloorOptions): GeneratedGauntletFloor {
  const floor = Math.max(1, Math.floor(opts.floor));
  const seed =
    opts.seed ??
    Math.floor((floor * 7919 + Date.now() * 13 + Math.random() * 999983) % 2147483647);
  const rng = mulberry32(seed);

  // Pick blueprint avoiding recently visited blueprints so consecutive floors always feel fresh
  const recentSet = new Set(opts.recentBlueprintIds ?? []);
  let blueprint = opts.preferredBlueprintId
    ? GAUNTLET_FLOOR_BLUEPRINTS.find((b) => b.id === opts.preferredBlueprintId)
    : undefined;
  if (!blueprint) {
    const freshPool = GAUNTLET_FLOOR_BLUEPRINTS.filter((b) => !recentSet.has(b.id));
    const pool = freshPool.length > 0 ? freshPool : GAUNTLET_FLOOR_BLUEPRINTS;
    blueprint = pool[Math.floor(rng() * pool.length)] ?? GAUNTLET_FLOOR_BLUEPRINTS[0];
  }

  const orientation: GauntletFloorOrientation =
    opts.preferredOrientation !== undefined
      ? opts.preferredOrientation
      : ((Math.floor(rng() * 4) % 4) as GauntletFloorOrientation);

  const modifier: CelestialFloorModifier =
    (opts.preferredModifierId &&
      CELESTIAL_FLOOR_MODIFIERS.find((m) => m.id === opts.preferredModifierId)) ||
    CELESTIAL_FLOOR_MODIFIERS[Math.floor(rng() * CELESTIAL_FLOOR_MODIFIERS.length)] ||
    CELESTIAL_FLOOR_MODIFIERS[0];

  // Build 26x20 base tile grid using transformed blueprint
  const mapGrid: MapTileCell[][] = [];
  const fullFogGrid: number[][] = [];
  for (let y = 0; y < GAUNTLET_FLOOR_HEIGHT; y++) {
    const row: MapTileCell[] = [];
    const fogRow: number[] = [];
    for (let x = 0; x < GAUNTLET_FLOOR_WIDTH; x++) {
      row.push({
        x,
        y,
        biome: 'japan',
        tile: 'forum',
        walkable: true,
      });
      fogRow.push(2);
    }
    mapGrid.push(row);
    fullFogGrid.push(fogRow);
  }

  let spawnPos = { x: 12, y: 17 };
  let stairsPos = { x: 12, y: 1 };
  const alcoveCandidates: Array<{ x: number; y: number }> = [];
  const packAnchors: Array<{ x: number; y: number }> = [];

  for (let rawY = 0; rawY < GAUNTLET_FLOOR_HEIGHT; rawY++) {
    const rawRow = blueprint.rows[rawY] ?? '';
    for (let rawX = 0; rawX < GAUNTLET_FLOOR_WIDTH; rawX++) {
      const ch = rawRow[rawX] ?? '#';
      const { x, y } = transformCoord(rawX, rawY, orientation);
      const cell = mapGrid[y][x];

      if (ch === '#') {
        cell.tile = 'building';
        cell.walkable = false;
      } else if (ch === '~') {
        cell.tile = 'water';
        cell.walkable = false;
      } else if (ch === ':') {
        cell.tile = 'road';
        cell.roadStyle = 'weathered_stone';
        cell.walkable = true;
      } else if (ch === 'S') {
        cell.tile = 'portal';
        cell.walkable = true;
        spawnPos = { x, y };
      } else if (ch === 'X') {
        cell.tile = 'portal';
        cell.walkable = true;
        stairsPos = { x, y };
      } else if (ch === 'A') {
        cell.tile = 'forum';
        cell.walkable = true;
        alcoveCandidates.push({ x, y });
      } else if (ch === 'P') {
        cell.tile = 'forum';
        cell.walkable = true;
        packAnchors.push({ x, y });
      } else {
        cell.tile = 'forum';
        cell.walkable = true;
      }
    }
  }

  // Ensure crisp outer astral perimeter wall
  for (let x = 0; x < GAUNTLET_FLOOR_WIDTH; x++) {
    mapGrid[0][x].tile = 'building';
    mapGrid[0][x].walkable = false;
    mapGrid[GAUNTLET_FLOOR_HEIGHT - 1][x].tile = 'building';
    mapGrid[GAUNTLET_FLOOR_HEIGHT - 1][x].walkable = false;
  }
  for (let y = 0; y < GAUNTLET_FLOOR_HEIGHT; y++) {
    mapGrid[y][0].tile = 'building';
    mapGrid[y][0].walkable = false;
    mapGrid[y][GAUNTLET_FLOOR_WIDTH - 1].tile = 'building';
    mapGrid[y][GAUNTLET_FLOOR_WIDTH - 1].walkable = false;
  }

  // Guarantee a walkable breathing pocket right around Spawn & Stairs
  for (const pt of [spawnPos, stairsPos]) {
    mapGrid[pt.y][pt.x].tile = 'portal';
    mapGrid[pt.y][pt.x].walkable = true;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = pt.x + dx;
      const ny = pt.y + dy;
      if (isInsideInnerBounds(nx, ny) && !mapGrid[ny][nx].walkable) {
        mapGrid[ny][nx].tile = 'forum';
        mapGrid[ny][nx].walkable = true;
      }
    }
  }

  // Guarantee BFS connectivity from spawn to stairs, all alcoves, and all pack anchors
  ensurePathConnected(mapGrid, spawnPos, stairsPos);
  for (const al of alcoveCandidates) ensurePathConnected(mapGrid, spawnPos, al);
  for (const pk of packAnchors) ensurePathConnected(mapGrid, spawnPos, pk);

  // Build interactive floor landmarks (Exit Return Portal, Ascendant Stairs, Alcove Shrine, Celestial Cache)
  const nodes: WorldNode[] = [
    {
      id: `gauntlet-exit-f${floor}`,
      kind: 'portal',
      biome: 'japan',
      x: spawnPos.x,
      y: spawnPos.y,
      label: 'Return to Astral Archive',
      portalTheme: 'astral_spire',
      portalTargetMap: 'world',
    },
    {
      id: `gauntlet-stairs-f${floor}`,
      kind: 'portal',
      biome: 'japan',
      x: stairsPos.x,
      y: stairsPos.y,
      label: `Ascendant Stairs (Floor ${floor + 1})`,
      portalTheme: 'astral_spire',
      portalTargetMap: 'world',
    },
  ];

  // Place up to 2 alcove landmarks (1 Starlight Fountain Shrine + 1 Celestial Reliquary Cache)
  const shuffledAlcoves = [...alcoveCandidates].sort(() => rng() - 0.5);
  const shrinePos = shuffledAlcoves[0];
  const cachePos = shuffledAlcoves[1];
  if (shrinePos) {
    mapGrid[shrinePos.y][shrinePos.x].tile = 'shrine';
    mapGrid[shrinePos.y][shrinePos.x].walkable = true;
    nodes.push({
      id: `gauntlet-shrine-f${floor}`,
      kind: 'shrine',
      biome: 'japan',
      x: shrinePos.x,
      y: shrinePos.y,
      label: 'Starlight Restoration Shrine',
    });
  }
  if (cachePos) {
    mapGrid[cachePos.y][cachePos.x].tile = 'forum';
    mapGrid[cachePos.y][cachePos.x].walkable = true;
    nodes.push({
      id: `gauntlet-cache-f${floor}`,
      kind: 'chest',
      biome: 'japan',
      x: cachePos.x,
      y: cachePos.y,
      label: 'Celestial Reliquary Cache',
    });
  }

  // Spawn Living Celestial Monster Packs + 1 Floor Guardian / Apex Boss guarding the Ascendant Stairs
  const scaling = getCelestialFloorScaling(floor, Boolean(opts.isAscended));
  const isApexBossFloor = floor % 5 === 0;
  const entities: RoamingEntity[] = [];
  const templateByEntityId: Record<string, EnemyTemplate> = {};
  const occupiedTiles = new Set<string>([
    `${spawnPos.x},${spawnPos.y}`,
    `${stairsPos.x},${stairsPos.y}`,
    ...(shrinePos ? [`${shrinePos.x},${shrinePos.y}`] : []),
    ...(cachePos ? [`${cachePos.x},${cachePos.y}`] : []),
  ]);

  const findNearbyWalkableTile = (
    cx: number,
    cy: number,
    maxRadius = 3,
    minDistFromSpawn = 4.2
  ): { x: number; y: number } | null => {
    for (let r = 0; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (!isInsideInnerBounds(nx, ny)) continue;
          const key = `${nx},${ny}`;
          if (occupiedTiles.has(key)) continue;
          if (!mapGrid[ny][nx].walkable) continue;
          if (Math.hypot(nx - spawnPos.x, ny - spawnPos.y) < minDistFromSpawn) continue;
          return { x: nx, y: ny };
        }
      }
    }
    return null;
  };

  // 1) Station the Floor Guardian / Apex Sovereign right in front of the Ascendant Stairs
  const bossIdx = (floor - 1 + Math.floor(rng() * CELESTIAL_BOSS_ROSTER.length)) % CELESTIAL_BOSS_ROSTER.length;
  const bossArch = CELESTIAL_BOSS_ROSTER[bossIdx] ?? CELESTIAL_BOSS_ROSTER[0];
  const bossAffix: CelestialAffixSpec =
    CELESTIAL_AFFIXES[Math.floor(rng() * CELESTIAL_AFFIXES.length)] ?? CELESTIAL_AFFIXES[0];

  // Nudge guardian 1-2 tiles toward center from stairs so it clearly guards the portal
  const dirToCenterX = spawnPos.x > stairsPos.x ? 1 : spawnPos.x < stairsPos.x ? -1 : 0;
  const dirToCenterY = spawnPos.y > stairsPos.y ? 1 : spawnPos.y < stairsPos.y ? -1 : 0;
  const guardianTile =
    findNearbyWalkableTile(stairsPos.x + dirToCenterX, stairsPos.y + dirToCenterY * 2, 3, 4.5) ??
    findNearbyWalkableTile(stairsPos.x, stairsPos.y, 4, 3.5) ?? {
      x: Math.max(2, Math.min(GAUNTLET_FLOOR_WIDTH - 3, stairsPos.x)),
      y: Math.max(2, Math.min(GAUNTLET_FLOOR_HEIGHT - 3, stairsPos.y + (stairsPos.y < 10 ? 2 : -2))),
    };
  occupiedTiles.add(`${guardianTile.x},${guardianTile.y}`);

  const guardianId = `gauntlet-floor-f${floor}-guardian-${seed % 9973}`;
  const guardianPackId = `gauntlet-pack-f${floor}-guardian`;
  const guardianTpl = buildScaledCelestialTemplate(bossArch.id, floor, {
    isAscended: opts.isAscended,
    isFloorGuardian: true,
    isApexBoss: isApexBossFloor,
    modifierId: modifier.id,
    affix: bossAffix,
  });

  if (guardianTpl) {
    templateByEntityId[guardianId] = guardianTpl;
    entities.push({
      id: guardianId,
      enemyId: bossArch.id,
      sprite: bossArch.sprite,
      name: guardianTpl.name,
      x: guardianTile.x,
      y: guardianTile.y,
      biome: 'japan',
      tier: scaling.tier,
      level: scaling.level,
      isBoss: true,
      isRoamingChampion: true,
      packId: guardianPackId,
      defeated: false,
      bonusLootMult: isApexBossFloor ? 1.8 : 1.35,
    });
  }

  // Spawn 1-3 Celestial Honor Guards flanking the Floor Guardian (scaled with floor depth)
  const honorGuardCount = floor >= 12 ? 3 : floor >= 5 ? 2 : 1;
  for (let g = 0; g < honorGuardCount; g++) {
    const tile = findNearbyWalkableTile(guardianTile.x, guardianTile.y, 2, 4.5);
    if (!tile) break;
    occupiedTiles.add(`${tile.x},${tile.y}`);
    const arch =
      CELESTIAL_REGULAR_ROSTER[Math.floor(rng() * CELESTIAL_REGULAR_ROSTER.length)] ??
      CELESTIAL_REGULAR_ROSTER[0];
    const entId = `gauntlet-floor-f${floor}-guard-${g}-${seed % 9973}`;
    const tpl = buildScaledCelestialTemplate(arch.id, floor, {
      isAscended: opts.isAscended,
      isElite: g === 0 && floor >= 4,
      modifierId: modifier.id,
      affix: g === 0 && floor >= 4 ? bossAffix : null,
    });
    if (!tpl) continue;
    templateByEntityId[entId] = tpl;
    entities.push({
      id: entId,
      enemyId: arch.id,
      sprite: arch.sprite,
      name: tpl.name,
      x: tile.x,
      y: tile.y,
      biome: 'japan',
      tier: scaling.tier,
      level: scaling.level,
      isBoss: false,
      isRoamingChampion: g === 0 && floor >= 4,
      packId: guardianPackId,
      defeated: false,
    });
  }

  // 2) Spawn Roaming Celestial Patrol Packs across the floor's tactical anchors
  // Pack density scales up smoothly with floor depth (supporting big multi-add pulls up to 20 foes at high floors!)
  const desiredPacks = Math.min(
    packAnchors.length,
    floor >= 14 ? 6 : floor >= 8 ? 5 : floor >= 4 ? 4 : 3
  );
  const packSizeBase = floor >= 15 ? 4 : floor >= 8 ? 3 : 2;
  const validAnchors = packAnchors
    .filter((a) => Math.hypot(a.x - spawnPos.x, a.y - spawnPos.y) >= 4.5)
    .sort(() => rng() - 0.5);

  let packIdx = 0;
  for (const anchor of validAnchors) {
    if (packIdx >= desiredPacks) break;
    packIdx++;
    const packId = `gauntlet-pack-f${floor}-p${packIdx}`;
    const leadArch =
      CELESTIAL_REGULAR_ROSTER[Math.floor(rng() * CELESTIAL_REGULAR_ROSTER.length)] ??
      CELESTIAL_REGULAR_ROSTER[0];
    const flankArch =
      CELESTIAL_REGULAR_ROSTER[Math.floor(rng() * CELESTIAL_REGULAR_ROSTER.length)] ??
      CELESTIAL_REGULAR_ROSTER[1];
    const packCount = packSizeBase + (rng() < 0.45 ? 1 : 0);
    const hasEliteLeader = floor >= 3 && (packIdx === 1 || rng() < 0.4);
    const eliteAffix =
      CELESTIAL_AFFIXES[Math.floor(rng() * CELESTIAL_AFFIXES.length)] ?? CELESTIAL_AFFIXES[0];

    for (let m = 0; m < packCount; m++) {
      const tile = findNearbyWalkableTile(anchor.x, anchor.y, 2, 4.2);
      if (!tile) break;
      occupiedTiles.add(`${tile.x},${tile.y}`);
      const arch = m === 0 ? leadArch : rng() < 0.55 ? leadArch : flankArch;
      const isElite = m === 0 && hasEliteLeader;
      const entId = `gauntlet-floor-f${floor}-p${packIdx}-m${m}-${seed % 9973}`;
      const tpl = buildScaledCelestialTemplate(arch.id, floor, {
        isAscended: opts.isAscended,
        isElite,
        modifierId: modifier.id,
        affix: isElite ? eliteAffix : null,
      });
      if (!tpl) continue;
      templateByEntityId[entId] = tpl;
      entities.push({
        id: entId,
        enemyId: arch.id,
        sprite: arch.sprite,
        name: tpl.name,
        x: tile.x,
        y: tile.y,
        biome: 'japan',
        tier: scaling.tier,
        level: scaling.level,
        isBoss: false,
        isRoamingChampion: isElite,
        packId,
        defeated: false,
      });
    }
  }

  return {
    floor,
    seed,
    blueprintId: blueprint.id,
    blueprintName: blueprint.name,
    archetypeTag: blueprint.archetypeTag,
    orientation,
    orientationLabel: ORIENTATION_LABELS[orientation],
    modifier,
    mapGrid,
    fullFogGrid,
    nodes,
    entities,
    templateByEntityId,
    spawnPos,
    stairsPos,
    guardianEntityId: guardianId,
    guardianName: guardianTpl?.name ?? bossArch.name,
    isApexBossFloor,
    totalInitialFoes: entities.length,
  };
}
