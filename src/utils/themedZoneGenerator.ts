import { ENEMY_BESTIARY, EnemyTemplate } from '../data/combatData';
import { IMMORTAL_ENCOUNTERS } from '../data/realmImmortalData';
import { STONEHENGE_DUNGEONS, getDungeonThemeMeta } from '../data/dungeonData';
import {
  CampaignZoneDef,
  ZoneExitLink,
  ZoneLayoutArchetypeId,
} from '../data/campaignZonesData';
import {
  GREECE_NODES,
  MapTileCell,
  WORLD_NODES,
  WorldNode,
  getTierLevelBounds,
} from '../data/worldData';
import { reconcileZoneSummoningPad } from '../data/summoningPadData';
import type { RoadStyle } from './overworldRoadNetwork';
import type { PersistentRaidState, RoamingEntity, SummonedPadOccupant } from '../types/game';
import type { SpriteKey } from './pixelSprites';

export const THEMED_ZONE_WIDTH = 72;
export const THEMED_ZONE_HEIGHT = 52;

export interface GeneratedThemedZone {
  zoneId: string;
  seed: number;
  def: CampaignZoneDef;
  mapGrid: MapTileCell[][];
  fogGrid: number[][];
  nodes: WorldNode[];
  entities: RoamingEntity[];
  spawnPos: { x: number; y: number };
  waypointPos: { x: number; y: number };
  bossSanctumPos: { x: number; y: number };
  championPos: { x: number; y: number };
  summoningPadPos?: { x: number; y: number };
  /** Lookup from WorldNode.id ('zone-exit-...') to ZoneExitLink */
  exitByNodeId: Record<string, ZoneExitLink>;
  /** Lookup from compass slot ('S'|'N'|'E'|'W') to tile coordinates */
  slotPos: Record<'S' | 'N' | 'E' | 'W', { x: number; y: number }>;
  totalInitialFoes: number;
  scaledCampaignComplete?: boolean;
  scaledForHeroTier?: number;
}

export interface GenerateThemedZoneOptions {
  heroLevel: number;
  heroTier: number;
  timeOfDay: 'day' | 'night';
  /** Town ID or Zone ID we traveled from, used to place the hero beside the matching gate */
  entryFromId?: string | null;
  seedOverride?: number;
  summoningPads?: Record<string, SummonedPadOccupant>;
  activeRaids?: Record<string, PersistentRaidState>;
  campaignComplete?: boolean;
  isAscended?: boolean;
}

/**
 * 16 Distinct PoE2-Style Architectural Dungeon/Zone Blueprints (each 24 rows x 32 cols).
 * Legend:
 *  # = Primary 2.5D solid obstacle (trees, hedges, cliffs, ruin walls, boulders)
 *  % = Secondary interior 2.5D cover (pillars, boulders, hedges, statues)
 *  ~ = Water channel / chasm / volcanic rift (impassable)
 *  . = Ground floor tile
 *  , = Accent courtyard / temple / clearing tile
 *  : = Main causeway / road / bridge
 *  S / N / E / W = Compass exit gate slots
 *  T = Zone Waypoint pedestal near main entrance
 *  A = Side alcove / landmark POI anchor (NPCs, Van Helsing, shrines, chests, shops, obelisks)
 *  P = Regional monster pack staging clearing
 *  C = Regional Elite Champion patrol arena
 *  B = Regional Boss Sanctum
 */
const ARCHETYPE_BLUEPRINTS: Record<ZoneLayoutArchetypeId, readonly string[]> = {
  forest_corridors: [
    '################################',
    '###....###....:N:....###....####',
    '##..A..###....:::....###..A..###',
    '##.....#,,...,,B,,...#.......###',
    '##..P..#,,..%,:::,%..#...P...###',
    '###....##.....:::.....##....####',
    '####::#####...:::...#####::#####',
    '##..::..%.....:::.....%..::..###',
    '##..::..P..##.:::.##..P..::..###',
    '##..::.....#,,::,,#......::..###',
    '#W::::..A..#,,:C,,#..A...:::::E#',
    '##..::.....#,,::,,#......::..###',
    '##..::..%..##.:::.##..%..::..###',
    '####::#####...:::...#####::#####',
    '##..P..#......:::......#..P..###',
    '##..A..#..%...:::...%..#..A..###',
    '##.....##.....:::.....##.....###',
    '###..###...##.:::.##...###..####',
    '###..A.....#..:::..#.....A..####',
    '###........#..:::..#........####',
    '####....####.T:::..####....#####',
    '######......::S::.......########',
    '########..............##########',
    '################################',
  ],
  marsh_causeways: [
    '################################',
    '##~~~~~####...:N:...####~~~~~###',
    '##~~~A.::::...:::...::::.A~~~###',
    '##~~~..::::.,,B,,..::::..~~~####',
    '##~~P..:::~..%:::%..~:::..P~~###',
    '##~~~..:::~~~.:::.~~~:::..~~~###',
    '###~~..:::~~~~:::~~~~:::..~~####',
    '##..A..:::..%.:::.%..:::..A..###',
    '##..P..:::::..:::..:::::..P..###',
    '##~~~~.::~~~..:::..~~~::.~~~~###',
    '#W:::::::~.,,.:C:.,,.~::::::::E#',
    '##~~~~.::~~~..:::..~~~::.~~~~###',
    '##..%..:::::..:::..:::::..%..###',
    '##..P..:::~~~~:::~~~~:::..P..###',
    '##~~~..:::~~~.:::.~~~:::..~~~###',
    '##~~~A.:::..%.:::.%..:::.A~~~###',
    '##~~~..::::...:::...::::..~~~###',
    '###~~~...###..:::..###...~~~####',
    '###..A...#....:::....#...A..####',
    '###..P...#...T:::....#...P..####',
    '####.....##...:::...##.....#####',
    '######.......:S:........########',
    '########..............##########',
    '################################',
  ],
  ruined_courtyard: [
    '################################',
    '###.....###...:N:...###.....####',
    '##..A...#.....:::.....#...A..###',
    '##..%...#.,,..:B:..,,.###.%..###',
    '##..P...#.,,%.:::.%,,.###.P..###',
    '##......###...:::...###......###',
    '###.##......#.:::.#......##.####',
    '##..A..%....#.:::.#....%..A..###',
    '##..P.......#.:::.#.......P..###',
    '##..#####...,,:::,,...#####..###',
    '#W::::::::..,,:C:,,..:::::::::E#',
    '##..#####...,,:::,,...#####..###',
    '##..%.......#.:::.#.......%..###',
    '##..P..%....#.:::.#....%..P..###',
    '###.##......#.:::.#......##.####',
    '##..A...###...:::...###...A..###',
    '##......#.....:::.....#......###',
    '##..P...#..%..:::..%..#...P..###',
    '###.....#.....:::.....#.....####',
    '####..A.##...T:::....##.A..#####',
    '####..........:::..........#####',
    '######.......:S:........########',
    '########..............##########',
    '################################',
  ],
  coastal_cliffs: [
    '################################',
    '#~~~~~~###....:N:....###~~~~~~##',
    '#~~~~..A.#....:::....#.A..~~~~##',
    '#~~~.....#.,,.:B:.,,.#.....~~~##',
    '#~~~..P..#.,,%:::%,,.#..P..~~~##',
    '#~~~~....###..:::..###....~~~~##',
    '#~~~~~##......:::......##~~~~~##',
    '#~~~..A..%..##:::##..%..A..~~~##',
    '#~~...P.....#..:..#.....P...~~##',
    '#~~..####...#,,:,,#...####..~~##',
    '#W:::::::::..,,C,,..::::::::::E#',
    '#~~..####...#,,:,,#...####..~~##',
    '#~~...%.....#..:..#.....%...~~##',
    '#~~~..P..%..##:::##..%..P..~~~##',
    '#~~~~###......:::......###~~~~##',
    '#~~~..A..##...:::...##..A..~~~##',
    '#~~~.....#....:::....#.....~~~##',
    '#~~~~.P..#..%.:::.%..#..P.~~~~##',
    '#~~~~~...#....:::....#...~~~~~##',
    '#~~~~~A..##..T:::...##..A~~~~~##',
    '#~~~~~~.......:::.......~~~~~~##',
    '#~~~~~~~~....:S:.....~~~~~~~~~##',
    '#~~~~~~~~............~~~~~~~~~##',
    '################################',
  ],
  alpine_switchbacks: [
    '################################',
    '###....####...:N:...####....####',
    '##..A..#......:::......#..A..###',
    '##.....#..,,,.:B:.,,,..#.....###',
    '##..P..#..,%..:::..%,..#..P..###',
    '##..#######...:::...#######..###',
    '##.......##...:::...##.......###',
    '##..A..%......:::......%..A..###',
    '##..#######.#######.#######..###',
    '##..P.....#.#,,:,,#.#.....P..###',
    '#W:::::::...#,:C:,#...::::::::E#',
    '##..%.....#.#,,:,,#.#.....%..###',
    '##..#######.###.###.#######..###',
    '##..P.........:::.........P..###',
    '##..A..%..####:::####..%..A..###',
    '##........#...:::...#........###',
    '##..####..#...:::...#..####..###',
    '##..P..#..#.% ::: %.#..#..P..###',
    '##..A..#..#...:::...#..#..A..###',
    '###....#..##.T:::..##..#....####',
    '####..........:::..........#####',
    '######.......:S:........########',
    '########..............##########',
    '################################',
  ],
  gothic_citadel: [
    '################################',
    '###.....###...:N:...###.....####',
    '##..A...#.....:::.....#...A..###',
    '##..%...#.,,..:B:..,,.###.%..###',
    '##..P...#.,,%.:::.%,,.###.P..###',
    '##..#####.....:::.....#####..###',
    '##..#...##..#.:::.#..##...#..###',
    '##..#.A.....#.:::.#.....A.#..###',
    '##..#..P..%...:::...%..P..#..###',
    '##..###...###,:::,###...###..###',
    '#W::::::::..#,:C:,#..:::::::::E#',
    '##..###...###,:::,###...###..###',
    '##..#..%......:::......%..#..###',
    '##..#..P..#...:::...#..P..#..###',
    '##..#.A...#...:::...#...A.#..###',
    '##..#####.#..%:::%..#.#####..###',
    '##........#...:::...#........###',
    '##..P..%..##..:::..##..%..P..###',
    '###.A.........:::.........A.####',
    '####..###....T:::....###....####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  sunken_forum: [
    '################################',
    '##~~~~~~###...:N:...###~~~~~~###',
    '##~~~.A..##...:::...##..A.~~~###',
    '##~~......#.,,:B:,,.###....~~###',
    '##~~..P...#.,%:::%,.###.P..~~###',
    '##~~~..####...:::...####..~~~###',
    '##~~~~.#..~~..:::..~~..#.~~~~###',
    '##~~A..#..~...:::...~..#..A~~###',
    '##~~P..:::~.##:::##.~:::..P~~###',
    '##~~...:::..#,,:,,#..:::...~~###',
    '#W::::::::..#,:C:,#..:::::::::E#',
    '##~~...:::..#,,:,,#..:::...~~###',
    '##~~%..:::~.##:::##.~:::..%~~###',
    '##~~P..#..~...:::...~..#..P~~###',
    '##~~~~.#..~~..:::..~~..#.~~~~###',
    '##~~~..####...:::...####..~~~###',
    '##~~..A...#...:::...#...A..~~###',
    '##~~..P...#..%:::%..#...P..~~###',
    '##~~~.....#...:::...#.....~~~###',
    '###~~~.A..##.T:::..##..A.~~~####',
    '#####~~~~.....:::.....~~~~######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  river_mounds: [
    '################################',
    '###....###....:N:....###....####',
    '##..A..#......:::......#..A..###',
    '##..P..#..,,,.:B:.,,,..#..P..###',
    '##.....#..,%..:::..%,..#.....###',
    '##..~~~###....:::....###~~~..###',
    '##..~~~~......:::......~~~~..###',
    '##..~~~.A.%...:::...%.A.~~~..###',
    '##..~~..P..##.:::.##..P..~~..###',
    '##..~~.....#,,:::,,#.....~~..###',
    '#W:::::::::#,,:C:,,#::::::::::E#',
    '##..~~.....#,,:::,,#.....~~..###',
    '##..~~..%..##.:::.##..%..~~..###',
    '##..~~~.P.....:::.....P.~~~..###',
    '##..~~~~..##..:::..##..~~~~..###',
    '##..~~~A..#...:::...#..A~~~..###',
    '##.....#..#...:::...#..#.....###',
    '##..P..#..#..%:::%..#..#..P..###',
    '###.A..#......:::......#..A.####',
    '####......##.T:::..##.......####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  cenote_catacombs: [
    '################################',
    '###....####...:N:...####....####',
    '##..A..#......:::......#..A..###',
    '##..P..#..,,,.:B:.,,,..#..P..###',
    '##.....#..,%.:::::.%,..#.....###',
    '###.##.###...~~~~~...###.##.####',
    '##..#....#...~~:~~...#....#..###',
    '##..#.A..%...~~:~~...%..A.#..###',
    '##..#..P.....~~:~~.....P..#..###',
    '##..####...##,,:,,##...####..###',
    '#W:::::::::#,,,C,,,#::::::::::E#',
    '##..####...##,,:,,##...####..###',
    '##..#..%.....~~:~~.....%..#..###',
    '##..#..P.....~~:~~.....P..#..###',
    '##..#.A..#...~~~~~...#..A.#..###',
    '###.##.###....:::....###.##.####',
    '##.....#......:::......#.....###',
    '##..P..#..%...:::...%..#..P..###',
    '###.A..#......:::......#..A.####',
    '####......##.T:::..##.......####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  sun_terraces: [
    '################################',
    '###....###....:N:....###....####',
    '##..A..#......:::......#..A..###',
    '##..%..#..,,,.:B:.,,,..#..%..###',
    '##..P..#..,,%:::::%,,..#..P..###',
    '##..####......:::......####..###',
    '##.....###..##:::##..###.....###',
    '##..A..#....#..:..#....#..A..###',
    '##..P..#.%..#,,:,,#..%.#..P..###',
    '##.....#....#,,:,,#....#.....###',
    '#W::::::::..,,:C:,,..:::::::::E#',
    '##.....#....#,,:,,#....#.....###',
    '##..%..#.%..#,,:,,#..%.#..%..###',
    '##..P..#....#..:..#....#..P..###',
    '##.....###..##:::##..###.....###',
    '##..####......:::......####..###',
    '##..A..#..%...:::...%..#..A..###',
    '##..P..#......:::......#..P..###',
    '###....#......:::......#....####',
    '####..A.##...T:::...##..A...####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  canyon_geoglyphs: [
    '################################',
    '###...#####...:N:...#####...####',
    '##..A.#.......:::.......#.A..###',
    '##....#...,,,.:B:.,,,...#....###',
    '##..P.#...,,%.:::.%,,...#.P..###',
    '##..###.......:::.......###..###',
    '##.....#####..:::..#####.....###',
    '##..A..#...#..:::..#...#..A..###',
    '##..P..#.%....:::....%.#..P..###',
    '##.....###..,,:::,,..###.....###',
    '#W::::::::..,,:C:,,..:::::::::E#',
    '##.....###..,,:::,,..###.....###',
    '##..%..#.%....:::....%.#..%..###',
    '##..P..#...#..:::..#...#..P..###',
    '##.....#####..:::..#####.....###',
    '##..###.......:::.......###..###',
    '##..A.#...%...:::...%...#.A..###',
    '##..P.#.......:::.......#.P..###',
    '###...#.......:::.......#...####',
    '####..A.###..T:::..###..A...####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  delta_sanctuary: [
    '################################',
    '##~~~~####....:N:....####~~~~###',
    '##~~A..#......:::......#..A~~###',
    '##~~P..#..,,,.:B:.,,,..#..P~~###',
    '##~~...#..,,%:::::%,,..#...~~###',
    '##~~~.##......:::......##.~~~###',
    '##~~~~..~~~...:::...~~~..~~~~###',
    '##~~A...~..##.:::.##..~...A~~###',
    '##~~P...~..#,,:::,,#..~...P~~###',
    '##~~....~..#,,:::,,#..~....~~###',
    '#W:::::::::#,,:C:,,#::::::::::E#',
    '##~~....~..#,,:::,,#..~....~~###',
    '##~~%...~..#,,:::,,#..~...%~~###',
    '##~~P...~..##.:::.##..~...P~~###',
    '##~~~~..~~~...:::...~~~..~~~~###',
    '##~~~.##......:::......##.~~~###',
    '##~~A..#..%...:::...%..#..A~~###',
    '##~~P..#......:::......#..P~~###',
    '##~~~..#......:::......#..~~~###',
    '###~~A.##....T:::....##.A~~#####',
    '#####~~~......:::......~~~######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  obelisk_vaults: [
    '################################',
    '###....###....:N:....###....####',
    '##..A..#......:::......#..A..###',
    '##..%..#..,,,.:B:.,,,..#..%..###',
    '##..P..#..,,%:::::%,,..#..P..###',
    '##..#####...##:::##...#####..###',
    '##..#...#.....:::.....#...#..###',
    '##..#.A.#.%...:::...%.#.A.#..###',
    '##..#..P......:::......P..#..###',
    '##..###...###,:::,###...###..###',
    '#W::::::::..#,:C:,#..:::::::::E#',
    '##..###...###,:::,###...###..###',
    '##..#..%......:::......%..#..###',
    '##..#..P..%...:::...%..P..#..###',
    '##..#.A.#.....:::.....#.A.#..###',
    '##..#####...##:::##...#####..###',
    '##......#.....:::.....#......###',
    '##..P...#..%..:::..%..#...P..###',
    '###.A...#.....:::.....#...A.####',
    '####......##.T:::..##.......####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  savanna_enclosure: [
    '################################',
    '###.....###...:N:...###.....####',
    '##..A...#.....:::.....#...A..###',
    '##..P...#..,,,:B:,,,..#...P..###',
    '##......#..,%.:::.,%..#......###',
    '###..####.....:::.....####..####',
    '##...#....%...:::...%....#...###',
    '##..A#..P..##.:::.##..P..#A..###',
    '##...#.....#,,:::,,#.....#...###',
    '##..###....#,,:::,,#....###..###',
    '#W:::::::::#,,:C:,,#::::::::::E#',
    '##..###....#,,:::,,#....###..###',
    '##...#.....#,,:::,,#.....#...###',
    '##..%#..P..##.:::.##..P..#%..###',
    '##...#....%...:::...%....#...###',
    '###..####.....:::.....####..####',
    '##..A...#.....:::.....#...A..###',
    '##..P...#..%..:::..%..#...P..###',
    '###.....#.....:::.....#.....####',
    '####..A.##...T:::...##..A...####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  stepwell_pass: [
    '################################',
    '###....###....:N:....###....####',
    '##..A..#......:::......#..A..###',
    '##..P..#..,,,.:B:.,,,..#..P..###',
    '##.....#..,,%:::::%,,..#.....###',
    '##..####...~~~:::~~~...####..###',
    '##..#......~~~:::~~~......#..###',
    '##..#.A.%.....:::.....%.A.#..###',
    '##..#..P..###,:::,###..P..#..###',
    '##..###...#,,,:::,,,#...###..###',
    '#W::::::::#,,,:C:,,,#:::::::::E#',
    '##..###...#,,,:::,,,#...###..###',
    '##..#..%..###,:::,###..%..#..###',
    '##..#..P......:::......P..#..###',
    '##..#..A...~~~:::~~~...A..#..###',
    '##..####...~~~:::~~~...####..###',
    '##.....#......:::......#.....###',
    '##..P..#..%...:::...%..#..P..###',
    '###.A..#......:::......#..A.####',
    '####......##.T:::..##.......####',
    '#####.........:::.........######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
  volcanic_caldera: [
    '################################',
    '##~~~~####....:N:....####~~~~###',
    '##~~A..#......:::......#..A~~###',
    '##~~P..#..,,,.:B:.,,,..#..P~~###',
    '##~~...#..,,%:::::%,,..#...~~###',
    '##~~~.##..~~~.:::.~~~..##.~~~###',
    '##~~~~....~~~.:::.~~~....~~~~###',
    '##~~A..%......:::......%..A~~###',
    '##~~P.....###,:::,###.....P~~###',
    '##~~..~~..#,,,:::,,,#..~~..~~###',
    '#W::::::::#,,,:C:,,,#:::::::::E#',
    '##~~..~~..#,,,:::,,,#..~~..~~###',
    '##~~%.....###,:::,###.....%~~###',
    '##~~P.....~~~.:::.~~~.....P~~###',
    '##~~~~....~~~.:::.~~~....~~~~###',
    '##~~~.##......:::......##.~~~###',
    '##~~A..#..%...:::...%..#..A~~###',
    '##~~P..#......:::......#..P~~###',
    '##~~~..#......:::......#..~~~###',
    '###~~A.##....T:::....##.A~~#####',
    '#####~~~......:::......~~~######',
    '#######......:S:........########',
    '########..............##########',
    '################################',
  ],
};

function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isInsideInnerBounds(x: number, y: number): boolean {
  return x >= 1 && x <= THEMED_ZONE_WIDTH - 2 && y >= 1 && y <= THEMED_ZONE_HEIGHT - 2;
}

function resolveZoneRoadStyle(def: CampaignZoneDef): RoadStyle {
  if (def.groundTile === 'sand' || def.groundTile === 'savanna' || def.groundTile === 'red_outback') {
    return 'sand_trail';
  }
  if (def.groundTile === 'forum' || def.groundTile === 'labyrinth') {
    return 'cobblestone';
  }
  if (def.groundTile === 'tundra' || def.groundTile === 'plateau') {
    return 'weathered_stone';
  }
  if (def.layoutArchetype === 'marsh_causeways' || def.layoutArchetype === 'river_mounds') {
    return 'wood_bridge';
  }
  return 'dirt';
}

/**
 * Guarantees BFS reachability between two points inside the 32x24 mapGrid.
 * If blocked by any obstacle/water, carves a crisp road corridor so soft-locks are impossible.
 */
function ensureZonePathConnected(
  grid: MapTileCell[][],
  from: { x: number; y: number },
  to: { x: number; y: number },
  roadStyle: RoadStyle
): void {
  const visited = new Set<string>([`${from.x},${from.y}`]);
  const queue: Array<{ x: number; y: number }> = [from];
  let qi = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (qi < queue.length) {
    const cur = queue[qi++];
    if (cur.x === to.x && cur.y === to.y) return;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!isInsideInnerBounds(nx, ny)) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (!grid[ny][nx].walkable) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny });
    }
  }

  // Carve an L-corridor bridge/road connecting from -> to
  let cx = from.x;
  let cy = from.y;
  while (cx !== to.x || cy !== to.y) {
    if (cx !== to.x) cx += cx < to.x ? 1 : -1;
    else if (cy !== to.y) cy += cy < to.y ? 1 : -1;
    if (isInsideInnerBounds(cx, cy)) {
      const cell = grid[cy][cx];
      cell.walkable = true;
      cell.obstacle = undefined;
      if (cell.tile === 'water' || cell.tile === 'building' || cell.tile === 'mountain') {
        cell.tile = 'road';
        cell.roadStyle = roadStyle;
      }
    }
  }
}

/**
 * Reveals fog-of-war smoothly around the hero inside a themed zone.
 * Previously visible (2) tiles dim to explored (1); tiles within sight radius become active (2).
 */
export function revealThemedZoneFog(
  prevFog: number[][],
  hx: number,
  hy: number,
  radius = 7
): number[][] {
  const rows = prevFog.length;
  const cols = prevFog[0]?.length ?? 0;
  const next: number[][] = new Array(rows);
  const r2 = radius * radius;
  for (let y = 0; y < rows; y++) {
    const srcRow = prevFog[y];
    const dstRow = new Array<number>(cols);
    for (let x = 0; x < cols; x++) {
      const dx = x - hx;
      const dy = y - hy;
      if (dx * dx + dy * dy <= r2) {
        dstRow[x] = 2;
      } else {
        dstRow[x] = srcRow[x] === 2 ? 1 : srcRow[x];
      }
    }
    next[y] = dstRow;
  }
  return next;
}

const ALL_SOURCE_NODES_BY_ID: Record<string, WorldNode> = Object.fromEntries(
  [...WORLD_NODES, ...GREECE_NODES].map((n) => [n.id, n])
);

/**
 * Picks biome-authentic, tier-matched non-boss enemy templates for a themed zone.
 */
function pickZoneMonsterPool(def: CampaignZoneDef, timeOfDay: 'day' | 'night'): EnemyTemplate[] {
  const allTemplates = Object.values(ENEMY_BESTIARY);
  const strict = allTemplates.filter(
    (t) =>
      !t.isBoss &&
      !t.isImmortalTrial &&
      !t.isHellThemed &&
      !t.isInfiniteHp &&
      t.biome === def.biomeId &&
      t.tier >= def.minTier &&
      t.tier <= def.maxTier &&
      (!t.spawnTime || t.spawnTime === 'any' || t.spawnTime === timeOfDay)
  );
  if (strict.length >= 1) return strict;

  const sameBiome = allTemplates.filter(
    (t) =>
      !t.isBoss &&
      !t.isImmortalTrial &&
      !t.isHellThemed &&
      !t.isInfiniteHp &&
      t.biome === def.biomeId &&
      t.tier <= def.maxTier &&
      (!t.spawnTime || t.spawnTime === 'any' || t.spawnTime === timeOfDay)
  );
  if (sameBiome.length > 0) return sameBiome;

  const tierFallback = allTemplates.filter(
    (t) =>
      !t.isBoss &&
      !t.isImmortalTrial &&
      !t.isHellThemed &&
      !t.isInfiniteHp &&
      t.tier >= def.minTier &&
      t.tier <= def.maxTier
  );
  return tierFallback.length > 0
    ? tierFallback
    : allTemplates.filter((t) => !t.isBoss && t.tier <= def.maxTier).slice(0, 4);
}

/**
 * Resolves a boss template from ENEMY_BESTIARY or IMMORTAL_ENCOUNTERS.
 */
function resolveZoneBossTemplate(
  enemyId: string
): { name: string; sprite: SpriteKey; tier: number; level: number } | null {
  const std = ENEMY_BESTIARY[enemyId];
  if (std) {
    return {
      name: std.name,
      sprite: std.id as SpriteKey,
      tier: std.tier,
      level: std.level,
    };
  }
  const immortal = Object.values(IMMORTAL_ENCOUNTERS).find((im) => im.id === enemyId);
  if (immortal) {
    return {
      name: immortal.name,
      sprite: immortal.id as SpriteKey,
      tier: immortal.tier,
      level: immortal.level,
    };
  }
  return null;
}

/**
 * Expands any 32x24 archetype blueprint into a 72x52 PoE2-style multi-wing dungeon layout (~4.88x area),
 * carving additional side chambers, looping bypass corridors, pillar cover, dead-end treasure alcoves,
 * and extra pack clearings while keeping main causeways, compass gates, and sightlines crisp.
 */
function expandBlueprintToZoneGrid(
  blueprint: readonly string[],
  rng: () => number
): string[][] {
  const srcW = 32;
  const srcH = 24;
  const out: string[][] = Array.from({ length: THEMED_ZONE_HEIGHT }, () =>
    Array.from({ length: THEMED_ZONE_WIDTH }, () => '#')
  );

  const xEdge = (sx: number): number => {
    if (sx <= 1) return 1;
    if (sx >= srcW - 1) return THEMED_ZONE_WIDTH - 1;
    return Math.round(1 + ((sx - 1) / (srcW - 2)) * (THEMED_ZONE_WIDTH - 2));
  };
  const yEdge = (sy: number): number => {
    if (sy <= 1) return 1;
    if (sy >= srcH - 1) return THEMED_ZONE_HEIGHT - 1;
    return Math.round(1 + ((sy - 1) / (srcH - 2)) * (THEMED_ZONE_HEIGHT - 2));
  };

  const isSourceWalkable = (sx: number, sy: number): boolean => {
    const ch = blueprint[sy]?.[sx] ?? '#';
    return ch !== '#' && ch !== '~' && ch !== '%';
  };

  // 1) Macro-scale interior blocks while keeping pillars (%) and markers crisp
  for (let sy = 1; sy < srcH - 1; sy++) {
    const line = blueprint[sy] ?? '';
    const y0 = yEdge(sy);
    const y1 = Math.max(y0, yEdge(sy + 1) - 1);
    const cy = Math.floor((y0 + y1) / 2);

    for (let sx = 1; sx < srcW - 1; sx++) {
      const ch = line[sx] ?? '#';
      const x0 = xEdge(sx);
      const x1 = Math.max(x0, xEdge(sx + 1) - 1);
      const cx = Math.floor((x0 + x1) / 2);

      let fillChar = '.';
      if (ch === '#' || ch === '~' || ch === ':' || ch === ',' || ch === '.') {
        fillChar = ch;
      } else if (ch === 'S' || ch === 'N' || ch === 'E' || ch === 'W') {
        fillChar = ':';
      } else if (ch === 'T' || ch === 'B' || ch === 'C' || ch === 'A') {
        fillChar = ',';
      } else if (ch === '%') {
        const adjAccent =
          blueprint[sy - 1]?.[sx] === ',' ||
          blueprint[sy + 1]?.[sx] === ',' ||
          blueprint[sy]?.[sx - 1] === ',' ||
          blueprint[sy]?.[sx + 1] === ',';
        fillChar = adjAccent ? ',' : '.';
      } else if (ch === 'P') {
        fillChar = '.';
      }

      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          out[ty][tx] = fillChar;
        }
      }

      if (ch === '%') {
        out[cy][cx] = '%';
      } else if (ch === 'T' || ch === 'B' || ch === 'C' || ch === 'A' || ch === 'P') {
        out[cy][cx] = ch;
      } else if (ch === 'S') {
        out[y1][cx] = 'S';
      } else if (ch === 'N') {
        out[sy === 1 ? 1 : y0][cx] = 'N';
      } else if (ch === 'E') {
        out[cy][THEMED_ZONE_WIDTH - 2] = 'E';
      } else if (ch === 'W') {
        out[cy][1] = 'W';
      }
    }
  }

  // 2) Carve 5-6 bonus side chambers / secret wing alcoves inside thick '#' wall masses
  const isWalkChar = (ch: string) =>
    ch === '.' || ch === ',' || ch === ':' || ch === 'T' || ch === 'B' || ch === 'C' || ch === 'A' || ch === 'P' || ch === 'S' || ch === 'N' || ch === 'E' || ch === 'W';

  const bonusChamberCenters: Array<{ x: number; y: number }> = [];
  const wallCandidates: Array<{ x: number; y: number }> = [];
  for (let y = 5; y <= THEMED_ZONE_HEIGHT - 6; y += 2) {
    for (let x = 5; x <= THEMED_ZONE_WIDTH - 6; x += 2) {
      let solidCount = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (out[y + dy][x + dx] === '#') solidCount++;
        }
      }
      if (solidCount >= 22) {
        wallCandidates.push({ x, y });
      }
    }
  }
  wallCandidates.sort(() => rng() - 0.5);

  for (const cand of wallCandidates) {
    if (bonusChamberCenters.length >= 6) break;
    if (bonusChamberCenters.some((p) => Math.hypot(p.x - cand.x, p.y - cand.y) < 13)) continue;
    // Find nearest walkable corridor within Manhattan/Euclidean distance <= 10
    let nearest: { x: number; y: number; d: number } | null = null;
    for (let ry = Math.max(2, cand.y - 9); ry <= Math.min(THEMED_ZONE_HEIGHT - 3, cand.y + 9); ry++) {
      for (let rx = Math.max(2, cand.x - 9); rx <= Math.min(THEMED_ZONE_WIDTH - 3, cand.x + 9); rx++) {
        if (!isWalkChar(out[ry][rx])) continue;
        const d = Math.hypot(rx - cand.x, ry - cand.y);
        if (d >= 4 && d <= 9.5 && (!nearest || d < nearest.d)) {
          nearest = { x: rx, y: ry, d };
        }
      }
    }
    if (!nearest) continue;

    bonusChamberCenters.push(cand);
    const rw = rng() < 0.5 ? 2 : 1;
    const rh = 1;
    for (let dy = -rh; dy <= rh; dy++) {
      for (let dx = -rw; dx <= rw; dx++) {
        const tx = cand.x + dx;
        const ty = cand.y + dy;
        if (tx >= 2 && tx <= THEMED_ZONE_WIDTH - 3 && ty >= 2 && ty <= THEMED_ZONE_HEIGHT - 3) {
          out[ty][tx] = Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? ',' : '.';
        }
      }
    }
    out[cand.y][cand.x] = bonusChamberCenters.length % 2 === 1 ? 'A' : 'P';

    // Carve 2-tile-wide connecting passage to the nearby corridor
    let px = cand.x;
    let py = cand.y;
    const horizFirst = rng() < 0.5;
    const stepCarve = (x: number, y: number) => {
      for (const [ox, oy] of [
        [0, 0],
        [1, 0],
      ]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx >= 2 && cx <= THEMED_ZONE_WIDTH - 3 && cy >= 2 && cy <= THEMED_ZONE_HEIGHT - 3) {
          if (out[cy][cx] === '#' || out[cy][cx] === '~' || out[cy][cx] === '%') {
            out[cy][cx] = ':';
          }
        }
      }
    };
    while (px !== nearest.x || py !== nearest.y) {
      if (horizFirst) {
        if (px !== nearest.x) px += px < nearest.x ? 1 : -1;
        else if (py !== nearest.y) py += py < nearest.y ? 1 : -1;
      } else {
        if (py !== nearest.y) py += py < nearest.y ? 1 : -1;
        else if (px !== nearest.x) px += px < nearest.x ? 1 : -1;
      }
      stepCarve(px, py);
    }
  }

  // 3) Break up overly large open rooms with deterministic '%' pillars & organic corner bevels
  for (let y = 4; y < THEMED_ZONE_HEIGHT - 4; y += 4) {
    for (let x = 4; x < THEMED_ZONE_WIDTH - 4; x += 4) {
      if (out[y][x] !== '.' && out[y][x] !== ',') continue;
      if (rng() > 0.36) continue;
      let allWalkable = true;
      let hasSpecial = false;
      for (let dy = -2; dy <= 2 && allWalkable; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const c = out[y + dy][x + dx];
          if (!isWalkChar(c)) {
            allWalkable = false;
            break;
          }
          if (c !== '.' && c !== ',' && c !== ':') {
            hasSpecial = true;
          }
        }
      }
      if (allWalkable && !hasSpecial) {
        out[y][x] = '%';
      }
    }
  }

  // 4) Seed well-spaced monster pack staging anchors ('P') across all wings for ~5-7s travel cadence (~11-16 tiles between fights at 2.85 tiles/s)
  const protectedPts: Array<{ x: number; y: number }> = [];
  const existingPacks: Array<{ x: number; y: number }> = [];
  for (let y = 1; y < THEMED_ZONE_HEIGHT - 1; y++) {
    for (let x = 1; x < THEMED_ZONE_WIDTH - 1; x++) {
      const c = out[y][x];
      if (c === 'S' || c === 'N' || c === 'E' || c === 'W' || c === 'T' || c === 'B' || c === 'C' || c === 'A') {
        protectedPts.push({ x, y });
      } else if (c === 'P') {
        existingPacks.push({ x, y });
      }
    }
  }

  const openFloorCandidates: Array<{ x: number; y: number }> = [];
  for (let y = 4; y < THEMED_ZONE_HEIGHT - 4; y += 2) {
    for (let x = 4; x < THEMED_ZONE_WIDTH - 4; x += 2) {
      if (out[y][x] !== '.' && out[y][x] !== ',') continue;
      if (!isSourceWalkable(Math.min(srcW - 2, Math.max(1, Math.round((x / THEMED_ZONE_WIDTH) * srcW))), Math.min(srcH - 2, Math.max(1, Math.round((y / THEMED_ZONE_HEIGHT) * srcH)))) && rng() < 0.2) {
        continue;
      }
      openFloorCandidates.push({ x, y });
    }
  }
  openFloorCandidates.sort(() => rng() - 0.5);

  let addedPacks = 0;
  for (const pt of openFloorCandidates) {
    if (addedPacks >= 36) break;
    // Keep safe breathing pockets around spawns, waypoints, gates, shrines, and treasure alcoves
    if (protectedPts.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 5.8)) continue;
    // Keep natural skirmish intervals (~6.4+ tiles) between packs across rooms, crossroads & clearings
    if (existingPacks.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 6.4)) continue;
    // Require >= 5 walkable tiles in 3x3 neighborhood so packs have room to maneuver
    let walkNeighbors = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (isWalkChar(out[pt.y + dy][pt.x + dx])) walkNeighbors++;
      }
    }
    if (walkNeighbors < 5) continue;
    out[pt.y][pt.x] = 'P';
    existingPacks.push(pt);
    addedPacks++;
  }

  return out;
}

/**
 * Generates a complete, playable 72x52 PoE2-style 2.5D themed dungeon zone instance.
 */
export function generateThemedZone(
  def: CampaignZoneDef,
  opts: GenerateThemedZoneOptions
): GeneratedThemedZone {
  const seed = opts.seedOverride ?? (hashString(def.id) ^ (opts.timeOfDay === 'night' ? 0x9e3779b9 : 0x517cc1b7)) >>> 0;
  const rng = mulberry32(seed);
  const baseBlueprint = ARCHETYPE_BLUEPRINTS[def.layoutArchetype] ?? ARCHETYPE_BLUEPRINTS.forest_corridors;
  const expandedGrid = expandBlueprintToZoneGrid(baseBlueprint, rng);
  const roadStyle = resolveZoneRoadStyle(def);

  const mapGrid: MapTileCell[][] = [];
  const rawFog: number[][] = [];
  for (let y = 0; y < THEMED_ZONE_HEIGHT; y++) {
    const row: MapTileCell[] = [];
    const fogRow: number[] = [];
    for (let x = 0; x < THEMED_ZONE_WIDTH; x++) {
      row.push({
        x,
        y,
        biome: def.biomeId,
        tile: def.groundTile,
        walkable: true,
      });
      fogRow.push(0);
    }
    mapGrid.push(row);
    rawFog.push(fogRow);
  }

  const slotPos: Record<'S' | 'N' | 'E' | 'W', { x: number; y: number }> = {
    S: { x: Math.floor(THEMED_ZONE_WIDTH / 2), y: THEMED_ZONE_HEIGHT - 4 },
    N: { x: Math.floor(THEMED_ZONE_WIDTH / 2), y: 1 },
    E: { x: THEMED_ZONE_WIDTH - 2, y: Math.floor(THEMED_ZONE_HEIGHT * 0.45) },
    W: { x: 1, y: Math.floor(THEMED_ZONE_HEIGHT * 0.45) },
  };
  let waypointPos = { x: Math.floor(THEMED_ZONE_WIDTH / 2) - 4, y: THEMED_ZONE_HEIGHT - 7 };
  let bossSanctumPos = { x: Math.floor(THEMED_ZONE_WIDTH / 2), y: 7 };
  let championPos = { x: Math.floor(THEMED_ZONE_WIDTH / 2), y: Math.floor(THEMED_ZONE_HEIGHT * 0.45) };
  const alcoveAnchors: Array<{ x: number; y: number }> = [];
  const packAnchors: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < THEMED_ZONE_HEIGHT; y++) {
    const line = expandedGrid[y];
    for (let x = 0; x < THEMED_ZONE_WIDTH; x++) {
      const ch = line?.[x] ?? '#';
      const cell = mapGrid[y][x];
      if (ch === '#') {
        cell.tile = def.groundTile;
        cell.walkable = false;
        cell.obstacle = def.primaryObstacle;
      } else if (ch === '%') {
        cell.tile = def.accentTile;
        cell.walkable = false;
        cell.obstacle = def.secondaryObstacle;
      } else if (ch === '~') {
        if (def.chasmStyle === 'water') {
          cell.tile = 'water';
          cell.walkable = false;
        } else {
          cell.tile = 'mountain';
          cell.walkable = false;
          cell.obstacle = 'cliff_ridge';
        }
      } else if (ch === ':') {
        cell.tile = def.roadTile;
        cell.roadStyle = roadStyle;
        cell.walkable = true;
      } else if (ch === ',') {
        cell.tile = def.accentTile;
        cell.walkable = true;
      } else if (ch === 'S' || ch === 'N' || ch === 'E' || ch === 'W') {
        cell.tile = def.roadTile;
        cell.roadStyle = roadStyle;
        cell.walkable = true;
        slotPos[ch] = { x, y };
      } else if (ch === 'T') {
        cell.tile = def.accentTile;
        cell.walkable = true;
        waypointPos = { x, y };
      } else if (ch === 'B') {
        cell.tile = def.accentTile;
        cell.walkable = true;
        bossSanctumPos = { x, y };
      } else if (ch === 'C') {
        cell.tile = def.accentTile;
        cell.walkable = true;
        championPos = { x, y };
      } else if (ch === 'A') {
        cell.tile = def.accentTile;
        cell.walkable = true;
        alcoveAnchors.push({ x, y });
      } else if (ch === 'P') {
        cell.tile = def.groundTile;
        cell.walkable = true;
        packAnchors.push({ x, y });
      } else {
        cell.tile = def.groundTile;
        cell.walkable = true;
      }
    }
  }

  // Enforce solid outer 2.5D perimeter border (except active W/E gate tiles at x=1 / x=30 which are inside)
  for (let x = 0; x < THEMED_ZONE_WIDTH; x++) {
    mapGrid[0][x].walkable = false;
    mapGrid[0][x].obstacle = def.primaryObstacle;
    mapGrid[THEMED_ZONE_HEIGHT - 1][x].walkable = false;
    mapGrid[THEMED_ZONE_HEIGHT - 1][x].obstacle = def.primaryObstacle;
  }
  for (let y = 0; y < THEMED_ZONE_HEIGHT; y++) {
    mapGrid[y][0].walkable = false;
    mapGrid[y][0].obstacle = def.primaryObstacle;
    mapGrid[y][THEMED_ZONE_WIDTH - 1].walkable = false;
    mapGrid[y][THEMED_ZONE_WIDTH - 1].obstacle = def.primaryObstacle;
  }

  // Ensure breathing pocket around every active exit, waypoint, champion, and boss sanctum
  const activeExitSlots = def.exits.map((ex) => slotPos[ex.slot]);
  for (const pt of [...activeExitSlots, waypointPos, bossSanctumPos, championPos]) {
    if (isInsideInnerBounds(pt.x, pt.y)) {
      mapGrid[pt.y][pt.x].walkable = true;
      mapGrid[pt.y][pt.x].obstacle = undefined;
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = pt.x + dx;
      const ny = pt.y + dy;
      if (isInsideInnerBounds(nx, ny) && !mapGrid[ny][nx].walkable) {
        mapGrid[ny][nx].walkable = true;
        mapGrid[ny][nx].obstacle = undefined;
        mapGrid[ny][nx].tile = def.groundTile;
      }
    }
  }

  // Resolve entry spawn position: step 2 tiles inward from the gate matching entryFromId
  const matchingExit =
    (opts.entryFromId && def.exits.find((ex) => ex.targetId === opts.entryFromId)) ||
    def.exits.find((ex) => ex.slot === 'S') ||
    def.exits[0];
  const entryGatePos = matchingExit ? slotPos[matchingExit.slot] : slotPos.S;

  const inwardOffset = (slot: 'S' | 'N' | 'E' | 'W'): { dx: number; dy: number } => {
    if (slot === 'S') return { dx: 0, dy: -1 };
    if (slot === 'N') return { dx: 0, dy: 1 };
    if (slot === 'E') return { dx: -2, dy: 0 };
    return { dx: 2, dy: 0 };
  };

  const off = matchingExit ? inwardOffset(matchingExit.slot) : { dx: 0, dy: -1 };
  let spawnPos = {
    x: Math.max(2, Math.min(THEMED_ZONE_WIDTH - 3, entryGatePos.x + off.dx)),
    y: Math.max(2, Math.min(THEMED_ZONE_HEIGHT - 3, entryGatePos.y + off.dy)),
  };
  if (!mapGrid[spawnPos.y]?.[spawnPos.x]?.walkable) {
    mapGrid[spawnPos.y][spawnPos.x].walkable = true;
    mapGrid[spawnPos.y][spawnPos.x].obstacle = undefined;
    mapGrid[spawnPos.y][spawnPos.x].tile = def.roadTile;
    mapGrid[spawnPos.y][spawnPos.x].roadStyle = roadStyle;
  }

  // Guarantee BFS connectivity from spawnPos to every exit, waypoint, alcove, pack, champion, and boss sanctum
  for (const pt of [...activeExitSlots, waypointPos, bossSanctumPos, championPos, ...alcoveAnchors, ...packAnchors]) {
    ensureZonePathConnected(mapGrid, spawnPos, pt, roadStyle);
  }

  // Build interactive WorldNodes
  const nodes: WorldNode[] = [];
  const exitByNodeId: Record<string, ZoneExitLink> = {};
  const occupiedNodeTiles = new Set<string>([`${spawnPos.x},${spawnPos.y}`]);

  // 1) Zone Transition Gates
  for (const exit of def.exits) {
    const pos = slotPos[exit.slot];
    const nodeId = `zone-exit-${exit.id}`;
    occupiedNodeTiles.add(`${pos.x},${pos.y}`);
    mapGrid[pos.y][pos.x].tile = 'portal';
    mapGrid[pos.y][pos.x].walkable = true;
    mapGrid[pos.y][pos.x].obstacle = undefined;
    exitByNodeId[nodeId] = exit;
    nodes.push({
      id: nodeId,
      kind: 'portal',
      biome: def.biomeId,
      x: pos.x,
      y: pos.y,
      label:
        exit.targetKind === 'town'
          ? `Enter ${exit.label}`
          : `${exit.label}${exit.tierBadge ? ` (${exit.tierBadge})` : ''}`,
      portalTheme: exit.targetKind === 'town' ? 'town' : 'aether',
      portalTargetMap: 'world',
    });
  }

  // 2) Zone Waypoint Pedestal (PoE2-style fast travel hub)
  occupiedNodeTiles.add(`${waypointPos.x},${waypointPos.y}`);
  mapGrid[waypointPos.y][waypointPos.x].tile = 'portal';
  mapGrid[waypointPos.y][waypointPos.x].walkable = true;
  mapGrid[waypointPos.y][waypointPos.x].obstacle = undefined;
  nodes.push({
    id: `zone-waypoint-${def.id}`,
    kind: 'portal',
    biome: def.biomeId,
    x: waypointPos.x,
    y: waypointPos.y,
    label: `${def.name} Waypoint`,
    portalTheme: 'aether',
    portalTargetMap: 'world',
  });

  // Helper to locate a free walkable tile cleanly
  const findFreeTile = (
    cx: number,
    cy: number,
    occupied: Set<string>,
    maxRadius = 4,
    minDistFromSpawn = 0
  ): { x: number; y: number } | null => {
    for (let r = 0; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (!isInsideInnerBounds(nx, ny)) continue;
          const key = `${nx},${ny}`;
          if (occupied.has(key)) continue;
          if (!mapGrid[ny][nx].walkable) continue;
          if (minDistFromSpawn > 0 && Math.hypot(nx - spawnPos.x, ny - spawnPos.y) < minDistFromSpawn) {
            continue;
          }
          return { x: nx, y: ny };
        }
      }
    }
    return null;
  };

  // 3) Named Sub-Zone Dungeon Portal (Sub-Zones 1–4) OR Climax Sanctum Portal (Sub-Zone 5)
  if (def.dungeonId && STONEHENGE_DUNGEONS[def.dungeonId]) {
    const dDef = STONEHENGE_DUNGEONS[def.dungeonId];
    const dMeta = getDungeonThemeMeta(dDef.themeKind, dDef);
    const dPos = findFreeTile(bossSanctumPos.x, bossSanctumPos.y, occupiedNodeTiles, 3, 4);
    if (dPos) {
      occupiedNodeTiles.add(`${dPos.x},${dPos.y}`);
      mapGrid[dPos.y][dPos.x].tile = dMeta.fallbackTerrainTile;
      mapGrid[dPos.y][dPos.x].walkable = true;
      mapGrid[dPos.y][dPos.x].obstacle = undefined;
      nodes.push({
        id: `zone-dungeon-${dDef.id}`,
        kind: 'portal',
        biome: def.biomeId,
        x: dPos.x,
        y: dPos.y,
        dungeonId: dDef.id,
        label: `${dDef.name} — ${dDef.questTitle ? `Quest: ${dDef.questTitle}` : '20-Wave Dungeon'}`,
        portalTheme: 'aether',
      });
    }
  }

  // 2b) Act Summoning Pad (placed in an open clearing well clear of the Zone Waypoint & exit gates so large Raid Bosses never overlap badges)
  let summoningPadPos: { x: number; y: number } | undefined;
  if (!def.isPeaceful) {
    const findClearPadTile = (): { x: number; y: number } | null => {
      const candidates: Array<{ x: number; y: number; score: number }> = [];
      const padAnchors = [championPos, waypointPos, bossSanctumPos];
      for (const anchor of padAnchors) {
        for (let dy = -8; dy <= 8; dy++) {
          for (let dx = -8; dx <= 8; dx++) {
            const nx = anchor.x + dx;
            const ny = anchor.y + dy;
            if (!isInsideInnerBounds(nx, ny)) continue;
            if (occupiedNodeTiles.has(`${nx},${ny}`)) continue;
            if (!mapGrid[ny][nx].walkable) continue;
            if (Math.hypot(nx - waypointPos.x, ny - waypointPos.y) < 4.5) continue;
            if (Math.hypot(nx - spawnPos.x, ny - spawnPos.y) < 4.0) continue;
            if (activeExitSlots.some((ex) => Math.hypot(nx - ex.x, ny - ex.y) < 4.0)) continue;
            if (Math.hypot(nx - bossSanctumPos.x, ny - bossSanctumPos.y) < 3.0) continue;
            let openNb = 0;
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                if (mapGrid[ny + oy]?.[nx + ox]?.walkable) openNb++;
              }
            }
            if (openNb < 6) continue;
            const wpDist = Math.hypot(nx - waypointPos.x, ny - waypointPos.y);
            const score = openNb * 2 - Math.abs(wpDist - 6.0);
            candidates.push({ x: nx, y: ny, score });
          }
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => b.score - a.score);
          return { x: candidates[0].x, y: candidates[0].y };
        }
      }
      return null;
    };

    const padCandidate =
      findClearPadTile() ??
      findFreeTile(championPos.x, championPos.y, occupiedNodeTiles, 7, 4) ??
      findFreeTile(waypointPos.x, waypointPos.y, occupiedNodeTiles, 8, 4.5);
    if (padCandidate) {
      summoningPadPos = padCandidate;
      occupiedNodeTiles.add(`${padCandidate.x},${padCandidate.y}`);
      mapGrid[padCandidate.y][padCandidate.x].tile = 'summoning_pad';
      mapGrid[padCandidate.y][padCandidate.x].walkable = true;
      mapGrid[padCandidate.y][padCandidate.x].obstacle = undefined;
      ensureZonePathConnected(mapGrid, spawnPos, padCandidate, roadStyle);
      nodes.push({
        id: `zone-pad-${def.id}`,
        kind: 'summoning_pad',
        biome: def.biomeId,
        x: padCandidate.x,
        y: padCandidate.y,
        label: `${def.name} Summoning Pad`,
      });
    }
  }

  // Special Milestone Iceland Sanctuary Tectonic Rift Node
  if (def.id === 'zone_iceland_thingvellir') {
    const rPos = findFreeTile(bossSanctumPos.x, bossSanctumPos.y, occupiedNodeTiles, 3, 3);
    if (rPos) {
      occupiedNodeTiles.add(`${rPos.x},${rPos.y}`);
      mapGrid[rPos.y][rPos.x].tile = 'pale_bastion';
      mapGrid[rPos.y][rPos.x].walkable = true;
      nodes.push({
        id: 'node-thingvellir-tectonic-rift',
        kind: 'npc',
        biome: def.biomeId,
        x: rPos.x,
        y: rPos.y,
        label: 'Tectonic Rift — Split Class & Unlock Ascension (Lv. 250)',
        townNpcRole: 'thingvellir_rift',
        npcSprite: 'obsidian_pale_altar',
      });
    }
  }

  // 3b) Routed WORLD_NODES / GREECE_NODES (Van Helsing, Obelisks, Shrines, Chests, Shops, Quests, Duelists, Realms, Pinnacles)
  // Place Climax Realm Portals prominently near bossSanctumPos first, and NPCs near accessible alcoves!
  const sortedAlcoves = [...alcoveAnchors].sort((a, b) => b.y - a.y);
  let alcoveIdx = 0;
  for (const sourceNodeId of def.nodeIds) {
    const src = ALL_SOURCE_NODES_BY_ID[sourceNodeId];
    if (!src || src.kind === 'npc') continue;
    let targetPos: { x: number; y: number } | null = null;
    if (
      sourceNodeId === def.climaxPortalNodeId ||
      sourceNodeId === 'portal-beelzebub-hell'
    ) {
      targetPos = findFreeTile(bossSanctumPos.x, bossSanctumPos.y, occupiedNodeTiles, 5, 4);
    }
    while (!targetPos && alcoveIdx < sortedAlcoves.length) {
      const cand = sortedAlcoves[alcoveIdx++];
      const key = `${cand.x},${cand.y}`;
      if (!occupiedNodeTiles.has(key) && mapGrid[cand.y][cand.x].walkable) {
        targetPos = cand;
        break;
      }
    }
    if (!targetPos) {
      targetPos = findFreeTile(Math.floor(THEMED_ZONE_WIDTH / 2), Math.floor(THEMED_ZONE_HEIGHT / 2), occupiedNodeTiles, 18, 3);
    }
    if (!targetPos) continue;
    occupiedNodeTiles.add(`${targetPos.x},${targetPos.y}`);

    if (
      src.kind === 'shrine' ||
      src.kind === 'obelisk' ||
      src.kind === 'spell_shop' ||
      src.kind === 'portal'
    ) {
      mapGrid[targetPos.y][targetPos.x].tile = src.kind;
      mapGrid[targetPos.y][targetPos.x].walkable = true;
      mapGrid[targetPos.y][targetPos.x].obstacle = undefined;
      ensureZonePathConnected(mapGrid, spawnPos, targetPos, roadStyle);
    }

    nodes.push({
      ...src,
      x: targetPos.x,
      y: targetPos.y,
      biome: def.biomeId,
    });
  }

  // 3b) Place up to 2-3 bonus regional supply caches in remaining distant side alcoves
  const bonusChestTarget = def.isPeaceful ? 1 : def.minTier <= 2 ? 2 : 3;
  const remainingAlcoves = alcoveAnchors
    .filter(
      (a) =>
        !occupiedNodeTiles.has(`${a.x},${a.y}`) &&
        mapGrid[a.y]?.[a.x]?.walkable &&
        Math.hypot(a.x - spawnPos.x, a.y - spawnPos.y) >= 12
    )
    .sort((a, b) => Math.hypot(b.x - spawnPos.x, b.y - spawnPos.y) - Math.hypot(a.x - spawnPos.x, a.y - spawnPos.y));
  const isFrostZone =
    def.biomeId === 'scandinavia' || def.biomeId === 'iceland' || def.biomeId === 'greenland';
  for (let ci = 0; ci < Math.min(bonusChestTarget, remainingAlcoves.length); ci++) {
    const cPos = remainingAlcoves[ci];
    occupiedNodeTiles.add(`${cPos.x},${cPos.y}`);
    nodes.push({
      id: `zone-cache-${def.id}-${ci}`,
      kind: 'chest',
      biome: def.biomeId,
      x: cPos.x,
      y: cPos.y,
      label: isFrostZone ? 'Frostbound Supply Cache' : 'Hidden Relic Cache',
      chestTheme: isFrostZone ? 'frostbound' : undefined,
    });
  }

  // 4) Spawn Living Monster Packs, Patrolling Elite Champion, and Regional Boss(es)
  const entities: RoamingEntity[] = [];
  const occupiedMobTiles = new Set<string>(occupiedNodeTiles);

  const campaignComplete = Boolean(opts.campaignComplete);
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(opts.heroTier || 1)));
  const postCampaignTier = Math.min(12, Math.max(2, clampedHeroTier + 1));

  const resolveZoneEntityTierAndLevel = (
    rawTier: number,
    rawLevel: number,
    kind: 'mob' | 'elite' | 'boss' = 'mob'
  ): { tier: number; level: number } => {
    if (opts.isAscended && kind === 'boss') {
      return { tier: 12, level: 300 };
    }
    if (campaignComplete) {
      const bounds = getTierLevelBounds(postCampaignTier);
      const span = Math.max(1, bounds.maxLevel - bounds.minLevel);
      const baseOffset = rawLevel % (span + 1);
      const elevated =
        kind === 'boss'
          ? Math.max(baseOffset, Math.round(span * 0.65))
          : kind === 'elite'
            ? Math.max(baseOffset, Math.round(span * 0.45))
            : baseOffset;
      return {
        tier: postCampaignTier,
        level: Math.max(bounds.minLevel, Math.min(bounds.maxLevel, bounds.minLevel + elevated)),
      };
    }
    const clampedTier = Math.max(def.minTier, Math.min(def.maxTier, rawTier));
    const bounds = getTierLevelBounds(clampedTier);
    const span = Math.max(1, bounds.maxLevel - bounds.minLevel);
    const desiredLevel =
      kind === 'boss'
        ? Math.max(rawLevel, Math.round((bounds.minLevel + bounds.maxLevel) / 2))
        : kind === 'elite'
          ? Math.max(rawLevel + 2, bounds.minLevel + Math.round(span * 0.55))
          : rawLevel;
    return {
      tier: clampedTier,
      level: Math.max(bounds.minLevel, Math.min(bounds.maxLevel, desiredLevel)),
    };
  };

  if (!def.isPeaceful) {
    const monsterPool = pickZoneMonsterPool(def, opts.timeOfDay);
    const tierMid = Math.round((def.minTier + def.maxTier) / 2);

    // 4a) Regional Boss(es) in the Boss Sanctum
    const activeBossIds = [
      ...def.bossEnemyIds,
      ...(opts.timeOfDay === 'night' && def.nightBossEnemyIds ? def.nightBossEnemyIds : []),
    ];
    for (let bi = 0; bi < activeBossIds.length; bi++) {
      const bossId = activeBossIds[bi];
      const bossInfo = resolveZoneBossTemplate(bossId);
      if (!bossInfo) continue;
      const tile =
        findFreeTile(bossSanctumPos.x, bossSanctumPos.y, occupiedMobTiles, 3, 4.5) ??
        findFreeTile(bossSanctumPos.x, bossSanctumPos.y, occupiedMobTiles, 5, 2.5);
      if (!tile) continue;
      occupiedMobTiles.add(`${tile.x},${tile.y}`);
      const bossScaled = resolveZoneEntityTierAndLevel(bossInfo.tier, bossInfo.level, 'boss');
      entities.push({
        id: `zone-boss-${def.id}-${bossId}`,
        enemyId: bossId,
        sprite: bossInfo.sprite,
        name: bossInfo.name,
        x: tile.x,
        y: tile.y,
        biome: def.biomeId,
        tier: bossScaled.tier,
        level: bossScaled.level,
        isBoss: true,
        isRoamingChampion: false,
        packId: `zone-boss-pack-${def.id}-${bi}`,
        defeated: false,
        bonusLootMult: 1.5,
      });
    }

    // Helper for organic, non-grid pack member scatter around an anchor
    const findOrganicPackTile = (
      cx: number,
      cy: number,
      maxRadius = 3,
      minDistFromSpawn = 4.8
    ): { x: number; y: number } | null => {
      const candidates: Array<{ x: number; y: number; dist: number }> = [];
      for (let dy = -maxRadius; dy <= maxRadius; dy++) {
        for (let dx = -maxRadius; dx <= maxRadius; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (!isInsideInnerBounds(nx, ny)) continue;
          const key = `${nx},${ny}`;
          if (occupiedMobTiles.has(key)) continue;
          if (!mapGrid[ny][nx].walkable) continue;
          if (Math.hypot(nx - spawnPos.x, ny - spawnPos.y) < minDistFromSpawn) continue;
          const dist = Math.hypot(dx, dy);
          if (dist <= maxRadius + 0.45) {
            candidates.push({ x: nx, y: ny, dist });
          }
        }
      }
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => a.dist - b.dist + (rng() - 0.5) * 1.15);
      const topSlice = candidates.slice(0, Math.min(4, candidates.length));
      const chosen = topSlice[Math.floor(rng() * topSlice.length)] ?? candidates[0];
      return { x: chosen.x, y: chosen.y };
    };

    const countOpenNeighborhood = (cx: number, cy: number): number => {
      let open = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (mapGrid[cy + dy]?.[cx + dx]?.walkable) open++;
        }
      }
      return open;
    };

    const makeJitter = () => ({
      jitterX: Number(((rng() - 0.5) * 0.24).toFixed(3)),
      jitterY: Number(((rng() - 0.5) * 0.22).toFixed(3)),
      bobPhase: Number((rng() * Math.PI * 2).toFixed(2)),
      bobSpeed: Number((0.88 + rng() * 0.34).toFixed(2)),
      idleDelayMs: Math.round(rng() * 1400),
    });

    const isDenOrFortressZone = (
      arch: ZoneLayoutArchetypeId
    ): boolean =>
      arch === 'gothic_citadel' ||
      arch === 'cenote_catacombs' ||
      arch === 'obelisk_vaults' ||
      arch === 'volcanic_caldera' ||
      arch === 'delta_sanctuary' ||
      arch === 'stepwell_pass' ||
      arch === 'ruined_courtyard' ||
      arch === 'alpine_switchbacks';

    const highDensityZone = isDenOrFortressZone(def.layoutArchetype);
    const minTargetMonsters =
      tierMid <= 1.5
        ? highDensityZone
          ? 16
          : 12
        : tierMid <= 2.5
          ? highDensityZone
            ? 22
            : 18
          : tierMid <= 4.5
            ? highDensityZone
              ? 32
              : 24
            : highDensityZone
              ? 50
              : 35;
    const maxTargetMonsters =
      tierMid <= 1.5
        ? highDensityZone
          ? 24
          : 18
        : tierMid <= 2.5
          ? highDensityZone
            ? 30
            : 24
          : tierMid <= 4.5
            ? highDensityZone
              ? 44
              : 34
            : highDensityZone
              ? 70
              : 55;
    const tierDensityFrac = Math.max(0, Math.min(1, (tierMid - 1) / 9));
    const targetTotalMonsters = Math.round(
      minTargetMonsters +
        (maxTargetMonsters - minTargetMonsters) * (0.35 + tierDensityFrac * 0.45) +
        (rng() - 0.5) * 4
    );
    const clampedTargetMonsters = Math.max(
      minTargetMonsters,
      Math.min(maxTargetMonsters, targetTotalMonsters)
    );

    // 4b) Regional Elite Champion + 4-5 Escort Packmates patrolling the central courtyard
    if (monsterPool.length > 0) {
      const champTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? monsterPool[0];
      const champTile = findOrganicPackTile(championPos.x, championPos.y, 3, 5.0);
      if (champTile) {
        occupiedMobTiles.add(`${champTile.x},${champTile.y}`);
        const champPackId = `zone-champ-pack-${def.id}`;
        const champScaled = resolveZoneEntityTierAndLevel(def.maxTier, champTpl.level, 'elite');
        entities.push({
          id: `zone-champ-${def.id}-${seed % 9973}`,
          enemyId: champTpl.id,
          sprite: champTpl.id as SpriteKey,
          name: `${def.championTitle} (${champTpl.name})`,
          x: champTile.x,
          y: champTile.y,
          biome: def.biomeId,
          tier: champScaled.tier,
          level: champScaled.level,
          isBoss: false,
          isRoamingChampion: true,
          packId: champPackId,
          aiStance: 'patrol',
          defeated: false,
          bonusLootMult: 1.75,
          ...makeJitter(),
        });

        const escortCount = tierMid <= 1.5 ? 1 : tierMid <= 2.5 ? 2 : highDensityZone ? 5 : 4;
        for (let e = 0; e < escortCount; e++) {
          const escortTile = findOrganicPackTile(champTile.x, champTile.y, 3, 4.5);
          if (!escortTile) break;
          occupiedMobTiles.add(`${escortTile.x},${escortTile.y}`);
          const escortTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? champTpl;
          const escortScaled = resolveZoneEntityTierAndLevel(escortTpl.tier, escortTpl.level, 'mob');
          entities.push({
            id: `zone-mob-${def.id}-champ-escort-${e}-${seed % 9973}`,
            enemyId: escortTpl.id,
            sprite: escortTpl.id as SpriteKey,
            name: escortTpl.name,
            x: escortTile.x,
            y: escortTile.y,
            biome: def.biomeId,
            tier: escortScaled.tier,
            level: escortScaled.level,
            isBoss: false,
            isRoamingChampion: false,
            packId: champPackId,
            aiStance: 'patrol',
            defeated: false,
            ...makeJitter(),
          });
        }
      }
    }

    // 4c) Wing Warden Elite + 3-4 Raiders in a distant outer wing
    const validPackAnchors = packAnchors
      .filter((pt) => Math.hypot(pt.x - spawnPos.x, pt.y - spawnPos.y) >= 6.2)
      .sort(() => rng() - 0.5);

    if (monsterPool.length > 0) {
      const wingAnchor = validPackAnchors.find(
        (pt) =>
          Math.hypot(pt.x - spawnPos.x, pt.y - spawnPos.y) >= 15 &&
          Math.hypot(pt.x - championPos.x, pt.y - championPos.y) >= 12
      );
      if (wingAnchor) {
        const wingTile = findOrganicPackTile(wingAnchor.x, wingAnchor.y, 2, 10);
        if (wingTile) {
          occupiedMobTiles.add(`${wingTile.x},${wingTile.y}`);
          const wingPackId = `zone-wing-champ-pack-${def.id}`;
          const wingTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? monsterPool[0];
          const wingScaled = resolveZoneEntityTierAndLevel(def.maxTier, wingTpl.level, 'elite');
          entities.push({
            id: `zone-wing-champ-${def.id}-${seed % 9973}`,
            enemyId: wingTpl.id,
            sprite: wingTpl.id as SpriteKey,
            name: `${def.championTitle} (${wingTpl.name})`,
            x: wingTile.x,
            y: wingTile.y,
            biome: def.biomeId,
            tier: wingScaled.tier,
            level: wingScaled.level,
            isBoss: false,
            isRoamingChampion: true,
            packId: wingPackId,
            aiStance: 'patrol',
            defeated: false,
            bonusLootMult: 1.5,
            ...makeJitter(),
          });

          const wingEscortCount = tierMid <= 1.5 ? 1 : tierMid <= 2.5 ? 2 : highDensityZone ? 4 : 3;
          for (let we = 0; we < wingEscortCount; we++) {
            const wTile = findOrganicPackTile(wingTile.x, wingTile.y, 2, 8);
            if (!wTile) break;
            occupiedMobTiles.add(`${wTile.x},${wTile.y}`);
            const eTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? wingTpl;
            const eScaled = resolveZoneEntityTierAndLevel(eTpl.tier, eTpl.level, 'mob');
            entities.push({
              id: `zone-wing-mob-${def.id}-${we}-${seed % 9973}`,
              enemyId: eTpl.id,
              sprite: eTpl.id as SpriteKey,
              name: eTpl.name,
              x: wTile.x,
              y: wTile.y,
              biome: def.biomeId,
              tier: eScaled.tier,
              level: eScaled.level,
              isBoss: false,
              isRoamingChampion: false,
              packId: wingPackId,
              aiStance: 'patrol',
              defeated: false,
              ...makeJitter(),
            });
          }
        }
      }
    }

    // 4d) Roving Warband Patrols marching along primary road corridors & choke points
    const roadAnchors: Array<{ x: number; y: number }> = [];
    for (let ry = 4; ry < THEMED_ZONE_HEIGHT - 4; ry += 3) {
      for (let rx = 4; rx < THEMED_ZONE_WIDTH - 4; rx += 3) {
        const cell = mapGrid[ry]?.[rx];
        if (!cell?.walkable || cell.tile !== def.roadTile) continue;
        if (Math.hypot(rx - spawnPos.x, ry - spawnPos.y) < 9.5) continue;
        if (Math.hypot(rx - bossSanctumPos.x, ry - bossSanctumPos.y) < 6) continue;
        if (roadAnchors.some((p) => Math.hypot(p.x - rx, p.y - ry) < 12)) continue;
        roadAnchors.push({ x: rx, y: ry });
      }
    }
    roadAnchors.sort(() => rng() - 0.5);
    const warbandTarget = tierMid <= 2.5 ? 0 : tierMid <= 4.5 ? 1 : highDensityZone ? 2 : 1;
    for (let wi = 0; wi < Math.min(warbandTarget, roadAnchors.length); wi++) {
      if (entities.length >= clampedTargetMonsters - 4 || monsterPool.length === 0) break;
      const wAnchor = roadAnchors[wi];
      const warbandPackId = `zone-warband-${def.id}-w${wi}`;
      const leaderTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? monsterPool[0];
      const flankTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? leaderTpl;
      const warbandLeaderTile = findOrganicPackTile(wAnchor.x, wAnchor.y, 2, 7.5);
      if (!warbandLeaderTile) continue;
      occupiedMobTiles.add(`${warbandLeaderTile.x},${warbandLeaderTile.y}`);
      const leaderScaled = resolveZoneEntityTierAndLevel(leaderTpl.tier, leaderTpl.level, 'elite');
      entities.push({
        id: `zone-warband-lead-${def.id}-w${wi}-${seed % 9973}`,
        enemyId: leaderTpl.id,
        sprite: leaderTpl.id as SpriteKey,
        name: `Warband Captain (${leaderTpl.name})`,
        x: warbandLeaderTile.x,
        y: warbandLeaderTile.y,
        biome: def.biomeId,
        tier: leaderScaled.tier,
        level: leaderScaled.level,
        isBoss: false,
        isRoamingChampion: true,
        packId: warbandPackId,
        aiStance: 'patrol',
        defeated: false,
        bonusLootMult: 1.45,
        ...makeJitter(),
      });

      const raiderCount = 3 + Math.floor(rng() * 3); // 4-6 total in warband
      for (let m = 0; m < raiderCount; m++) {
        if (entities.length >= clampedTargetMonsters) break;
        const rTile = findOrganicPackTile(warbandLeaderTile.x, warbandLeaderTile.y, 2, 6.5);
        if (!rTile) break;
        occupiedMobTiles.add(`${rTile.x},${rTile.y}`);
        const tpl = m % 2 === 0 ? leaderTpl : flankTpl;
        const tplScaled = resolveZoneEntityTierAndLevel(tpl.tier, tpl.level, 'mob');
        entities.push({
          id: `zone-warband-mob-${def.id}-w${wi}-m${m}-${seed % 9973}`,
          enemyId: tpl.id,
          sprite: tpl.id as SpriteKey,
          name: tpl.name,
          x: rTile.x,
          y: rTile.y,
          biome: def.biomeId,
          tier: tplScaled.tier,
          level: tplScaled.level,
          isBoss: false,
          isRoamingChampion: false,
          packId: warbandPackId,
          aiStance: 'patrol',
          defeated: false,
          ...makeJitter(),
        });
      }
    }

    // 4e) Cohesive Elite Packs & Open-Clearing Swarms filling out target zone density
    // Supplement validPackAnchors with extra open-floor spots if needed to guarantee 35-55 / 50-70 range
    const packCandidates = [...validPackAnchors];
    if (packCandidates.length < 24) {
      const extraSpots: Array<{ x: number; y: number }> = [];
      for (let sy = 4; sy < THEMED_ZONE_HEIGHT - 4; sy += 3) {
        for (let sx = 4; sx < THEMED_ZONE_WIDTH - 4; sx += 3) {
          if (!mapGrid[sy]?.[sx]?.walkable) continue;
          if (Math.hypot(sx - spawnPos.x, sy - spawnPos.y) < 6.5) continue;
          if (packCandidates.some((p) => Math.hypot(p.x - sx, p.y - sy) < 5.4)) continue;
          if (countOpenNeighborhood(sx, sy) < 10) continue;
          extraSpots.push({ x: sx, y: sy });
        }
      }
      extraSpots.sort(() => rng() - 0.5);
      packCandidates.push(...extraSpots);
    }

    let pi = 0;
    for (const anchor of packCandidates) {
      if (entities.length >= clampedTargetMonsters || monsterPool.length === 0) break;
      const remainingNeeded = clampedTargetMonsters - entities.length;
      const openScore = countOpenNeighborhood(anchor.x, anchor.y);
      const isSwarmClearing = tierMid >= 3 && openScore >= 16 && rng() < 0.44;
      const desiredSize =
        tierMid <= 1.5
          ? 2 + Math.floor(rng() * 2) // 2-3 foe skirmish pack in starter Acts
          : tierMid <= 2.5
            ? 2 + Math.floor(rng() * 3) // 2-4 foes in early zones
            : isSwarmClearing
              ? 6 + Math.floor(rng() * 4) // 6-9 foe swarm in open clearings
              : 4 + Math.floor(rng() * 3); // 1 Champion/Elite + 3-5 minions
      const minPackFloor = tierMid <= 2.5 ? 2 : 3;
      const packSize = Math.min(remainingNeeded, Math.max(minPackFloor, desiredSize));
      const packId = `zone-pack-${def.id}-p${pi++}`;
      const leadTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? monsterPool[0];
      const flankTpl = monsterPool[Math.floor(rng() * monsterPool.length)] ?? leadTpl;
      const hasPackElite = !isSwarmClearing && (tierMid >= 3 ? (pi % 2 === 1 || def.minTier >= 3) : pi % 3 === 1);

      for (let m = 0; m < packSize; m++) {
        const mobTile = findOrganicPackTile(anchor.x, anchor.y, isSwarmClearing ? 4 : 3, 5.2);
        if (!mobTile) break;
        occupiedMobTiles.add(`${mobTile.x},${mobTile.y}`);
        const isEliteLeader = m === 0 && hasPackElite;
        const tpl = m === 0 || rng() < 0.55 ? leadTpl : flankTpl;
        const scaledMob = resolveZoneEntityTierAndLevel(
          tpl.tier,
          tpl.level,
          isEliteLeader ? 'elite' : 'mob'
        );
        entities.push({
          id: `zone-mob-${def.id}-p${pi}-m${m}-${seed % 9973}`,
          enemyId: tpl.id,
          sprite: tpl.id as SpriteKey,
          name: isEliteLeader ? `Pack Alpha (${tpl.name})` : tpl.name,
          x: mobTile.x,
          y: mobTile.y,
          biome: def.biomeId,
          tier: scaledMob.tier,
          level: scaledMob.level,
          isBoss: false,
          isRoamingChampion: isEliteLeader,
          packId,
          aiStance: isSwarmClearing ? 'prowl' : 'patrol',
          defeated: false,
          ...(isEliteLeader ? { bonusLootMult: 1.4 } : {}),
          ...makeJitter(),
        });
      }
    }
  }

  // Reveal initial fog pocket around spawnPos
  const fogGrid = revealThemedZoneFog(rawFog, spawnPos.x, spawnPos.y, 7);

  const generatedZone: GeneratedThemedZone = {
    zoneId: def.id,
    seed,
    def,
    mapGrid,
    fogGrid,
    nodes,
    entities,
    spawnPos,
    waypointPos,
    bossSanctumPos,
    championPos,
    summoningPadPos,
    exitByNodeId,
    slotPos,
    totalInitialFoes: entities.length,
    scaledCampaignComplete: campaignComplete,
    scaledForHeroTier: campaignComplete ? clampedHeroTier : undefined,
  };

  return reconcileZoneSummoningPad(generatedZone, opts.summoningPads, opts.activeRaids);
}
