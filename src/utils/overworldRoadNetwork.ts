import type { BiomeId, MapTileCell, TileType } from '../data/worldData';

export type RoadStyle =
  | 'cobblestone'
  | 'dirt'
  | 'sand_trail'
  | 'weathered_stone'
  | 'wood_bridge';

export interface RoadPoiInput {
  x: number;
  y: number;
  biome: BiomeId;
  priority?: 'hub' | 'poi' | 'dungeon';
}

export interface RoadNetworkOptions {
  /** Primary civic hubs (towns, strongholds, bastions, colosseums) that get cobblestone approaches */
  civicHubs: ReadonlyArray<{ x: number; y: number; biome: BiomeId }>;
  /** Additional POIs to connect (shrines, obelisks, quest givers, portals, ports) */
  pois: ReadonlyArray<RoadPoiInput>;
  /** Whether to also scan the grid for dungeon entrance tiles and link them */
  connectDungeonEntrances?: boolean;
  /** Maximum narrow stream width (in water tiles) that can be spanned by a wooden footbridge */
  maxBridgeSpan?: number;
}

const PROTECTED_LANDMARK_TILES = new Set<TileType>([
  'town',
  'shrine',
  'obelisk',
  'spell_shop',
  'portal',
  'port',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
  'colosseum',
  'stone_circle',
  'sun_temple',
  'ziggurat',
  'stepwell',
  'pagoda',
  'labyrinth',
  'clay_ruin',
  'building',
  'mountain',
  'dense_forest',
]);

const DUNGEON_TILES = new Set<TileType>([
  'stone_circle',
  'sun_temple',
  'ziggurat',
  'stepwell',
  'pagoda',
  'labyrinth',
]);

const HIGHLAND_BIOMES = new Set<BiomeId>(['scandinavia', 'iceland', 'greenland', 'japan']);
const ARID_BIOMES = new Set<BiomeId>(['mediterranean', 'africa', 'australia']);

/**
 * Returns true if a tile visually connects to adjacent road pathways (so edges & corners
 * join seamlessly into towns, shrines, quest plazas, portals, ports, bastions, and dungeons).
 */
export function isRoadConnectableTile(tile?: TileType): boolean {
  if (!tile) return false;
  return (
    tile === 'road' ||
    tile === 'forum' ||
    tile === 'port' ||
    tile === 'shrine' ||
    tile === 'obelisk' ||
    tile === 'spell_shop' ||
    tile === 'town' ||
    tile === 'astral_spire' ||
    tile === 'pale_bastion' ||
    tile === 'gates_tartarus' ||
    tile === 'colosseum' ||
    tile === 'portal' ||
    tile === 'stone_circle' ||
    tile === 'sun_temple' ||
    tile === 'ziggurat' ||
    tile === 'stepwell' ||
    tile === 'pagoda' ||
    tile === 'labyrinth' ||
    tile === 'clay_ruin'
  );
}

function isDungeonTileForBiome(tile: TileType, biome: BiomeId): boolean {
  if (DUNGEON_TILES.has(tile)) return true;
  if (tile === 'clay_ruin' && (biome === 'mediterranean' || biome === 'africa')) return true;
  return false;
}

function isNarrowWaterCrossing(
  grid: MapTileCell[][],
  x: number,
  y: number,
  dx: number,
  dy: number,
  maxBridgeSpan: number
): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  // Walk forward in (dx, dy) from (x, y) to check how many contiguous water tiles span this crossing
  let span = 0;
  let cx = x;
  let cy = y;
  while (cx >= 0 && cy >= 0 && cx < cols && cy < rows && grid[cy][cx].tile === 'water') {
    span++;
    if (span > maxBridgeSpan) return false;
    cx += dx;
    cy += dy;
  }
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return false;
  const farBank = grid[cy][cx];
  if (!farBank.walkable || farBank.tile === 'water') return false;

  // Also check backwards to ensure the total water width along this axis does not exceed maxBridgeSpan
  let backX = x - dx;
  let backY = y - dy;
  while (backX >= 0 && backY >= 0 && backX < cols && backY < rows && grid[backY][backX].tile === 'water') {
    span++;
    if (span > maxBridgeSpan) return false;
    backX -= dx;
    backY -= dy;
  }
  if (backX < 0 || backY < 0 || backX >= cols || backY >= rows) return false;
  const nearBank = grid[backY][backX];
  return nearBank.walkable && nearBank.tile !== 'water';
}

class MinHeap<T> {
  private items: Array<{ key: number; value: T }> = [];

  get size(): number {
    return this.items.length;
  }

  push(key: number, value: T): void {
    const arr = this.items;
    arr.push({ key, value });
    let i = arr.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (arr[p].key <= arr[i].key) break;
      const tmp = arr[p];
      arr[p] = arr[i];
      arr[i] = tmp;
      i = p;
    }
  }

  pop(): T | undefined {
    const arr = this.items;
    if (arr.length === 0) return undefined;
    const top = arr[0].value;
    const last = arr.pop()!;
    if (arr.length > 0) {
      arr[0] = last;
      let i = 0;
      const n = arr.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < n && arr[l].key < arr[smallest].key) smallest = l;
        if (r < n && arr[r].key < arr[smallest].key) smallest = r;
        if (smallest === i) break;
        const tmp = arr[i];
        arr[i] = arr[smallest];
        arr[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

const CARDINAL_DIRS = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
] as const;

/**
 * Finds a terrain-respecting path between two POIs using bounded weighted A*.
 * Prefers reusing existing roads, routes around mountains/dense forests/buildings,
 * and allows narrow wooden footbridge crossings (1-3 tiles) across streams.
 */
function findRoadPath(
  grid: MapTileCell[][],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  maxBridgeSpan: number,
  maxNodes = 1600
): Array<{ x: number; y: number }> | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (
    startX < 0 ||
    startY < 0 ||
    goalX < 0 ||
    goalY < 0 ||
    startX >= cols ||
    startY >= rows ||
    goalX >= cols ||
    goalY >= rows
  ) {
    return null;
  }
  if (startX === goalX && startY === goalY) return [];

  const pad = 10;
  const minX = Math.max(0, Math.min(startX, goalX) - pad);
  const maxX = Math.min(cols - 1, Math.max(startX, goalX) + pad);
  const minY = Math.max(0, Math.min(startY, goalY) - pad);
  const maxY = Math.min(rows - 1, Math.max(startY, goalY) + pad);
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const boxSize = boxW * boxH;

  const toIdx = (x: number, y: number) => (y - minY) * boxW + (x - minX);
  const startIdx = toIdx(startX, startY);
  const goalIdx = toIdx(goalX, goalY);

  const gScore = new Float32Array(boxSize);
  gScore.fill(Infinity);
  const cameFrom = new Int32Array(boxSize);
  cameFrom.fill(-1);
  const closed = new Uint8Array(boxSize);
  const open = new MinHeap<number>();

  gScore[startIdx] = 0;
  open.push(Math.abs(goalX - startX) + Math.abs(goalY - startY), startIdx);

  let expanded = 0;

  while (open.size > 0 && expanded < maxNodes) {
    const curIdx = open.pop()!;
    if (curIdx === goalIdx) {
      const path: Array<{ x: number; y: number }> = [];
      let trace = curIdx;
      while (trace !== -1 && trace !== startIdx) {
        const ty = minY + Math.floor(trace / boxW);
        const tx = minX + (trace % boxW);
        path.push({ x: tx, y: ty });
        trace = cameFrom[trace];
      }
      path.reverse();
      return path;
    }

    if (closed[curIdx]) continue;
    closed[curIdx] = 1;
    expanded++;

    const cy = minY + Math.floor(curIdx / boxW);
    const cx = minX + (curIdx % boxW);
    const curG = gScore[curIdx];

    for (let d = 0; d < 4; d++) {
      const dir = CARDINAL_DIRS[d];
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const nIdx = toIdx(nx, ny);
      if (closed[nIdx]) continue;

      const cell = grid[ny][nx];
      let stepCost = Infinity;

      if (nx === goalX && ny === goalY) {
        stepCost = 0.5;
      } else if (cell.tile === 'road' || cell.tile === 'forum') {
        // Strongly encourage merging into existing trunk highways
        stepCost = 0.35;
      } else if (cell.tile === 'water') {
        // Allow narrow stream crossings only (1..maxBridgeSpan contiguous water tiles)
        if (maxBridgeSpan > 0 && isNarrowWaterCrossing(grid, nx, ny, dir.dx, dir.dy, maxBridgeSpan)) {
          stepCost = 6.5;
        }
      } else if (!cell.walkable || cell.tile === 'mountain' || cell.tile === 'dense_forest' || cell.tile === 'building') {
        stepCost = Infinity;
      } else if (PROTECTED_LANDMARK_TILES.has(cell.tile)) {
        stepCost = 1.9;
      } else {
        const hash = (((nx * 73856093) ^ (ny * 19349663)) & 0x7fffffff) % 100;
        const terrainPenalty =
          cell.tile === 'jungle' || cell.tile === 'pine' || cell.tile === 'reed'
            ? 0.25
            : cell.tile === 'plateau'
              ? 0.2
              : 0;
        stepCost = 1.0 + terrainPenalty + hash * 0.0016;
      }

      if (!Number.isFinite(stepCost)) continue;
      const tentativeG = curG + stepCost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curIdx;
        gScore[nIdx] = tentativeG;
        const h = (Math.abs(goalX - nx) + Math.abs(goalY - ny)) * 0.9;
        open.push(tentativeG + h, nIdx);
      }
    }
  }

  return null;
}

/**
 * Classifies the biome-appropriate 64-bit pixel-art road style for a road tile.
 */
export function resolveRoadStyleForCell(
  cell: MapTileCell,
  grid: MapTileCell[][],
  civicHubs: ReadonlyArray<{ x: number; y: number }>
): RoadStyle {
  const { x, y, biome } = cell;
  const nTile = grid[y - 1]?.[x]?.tile;
  const sTile = grid[y + 1]?.[x]?.tile;
  const wTile = grid[y]?.[x - 1]?.tile;
  const eTile = grid[y]?.[x + 1]?.tile;

  // Explicit wooden footbridge (converted from narrow stream water or flanked by water across axis)
  if (
    cell.roadStyle === 'wood_bridge' ||
    (nTile === 'water' && sTile === 'water') ||
    (wTile === 'water' && eTile === 'water')
  ) {
    return 'wood_bridge';
  }

  // Atlantis / Ancient Greece marble-cobblestone causeways
  if (biome === 'ancient_greece') {
    return 'cobblestone';
  }

  // Cobblestone near Towns, Strongholds/Bastions, Colosseums, or Forum plazas
  if (
    nTile === 'forum' ||
    sTile === 'forum' ||
    wTile === 'forum' ||
    eTile === 'forum' ||
    nTile === 'town' ||
    sTile === 'town' ||
    wTile === 'town' ||
    eTile === 'town' ||
    nTile === 'pale_bastion' ||
    sTile === 'pale_bastion' ||
    wTile === 'pale_bastion' ||
    eTile === 'pale_bastion' ||
    nTile === 'astral_spire' ||
    sTile === 'astral_spire' ||
    wTile === 'astral_spire' ||
    eTile === 'astral_spire' ||
    nTile === 'colosseum' ||
    sTile === 'colosseum' ||
    wTile === 'colosseum' ||
    eTile === 'colosseum'
  ) {
    return 'cobblestone';
  }

  for (const hub of civicHubs) {
    if (Math.abs(hub.x - x) <= 6 && Math.abs(hub.y - y) <= 6) {
      return 'cobblestone';
    }
  }

  // Highland / Nordic / Alpine weathered stone paths
  if (
    HIGHLAND_BIOMES.has(biome) ||
    nTile === 'mountain' ||
    sTile === 'mountain' ||
    wTile === 'mountain' ||
    eTile === 'mountain' ||
    nTile === 'plateau' ||
    sTile === 'plateau' ||
    wTile === 'plateau' ||
    eTile === 'plateau' ||
    nTile === 'stone_circle' ||
    sTile === 'stone_circle' ||
    wTile === 'stone_circle' ||
    eTile === 'stone_circle'
  ) {
    return 'weathered_stone';
  }

  // Arid / Desert / Outback packed sand & ochre trails
  if (
    ARID_BIOMES.has(biome) ||
    nTile === 'sand' ||
    sTile === 'sand' ||
    wTile === 'sand' ||
    eTile === 'sand' ||
    nTile === 'red_outback' ||
    sTile === 'red_outback' ||
    wTile === 'red_outback' ||
    eTile === 'red_outback'
  ) {
    return 'sand_trail';
  }

  // Southern Europe imperial cobbles near roads
  if (biome === 'southern_europe') {
    return 'cobblestone';
  }

  return 'dirt';
}

/**
 * Generates connecting pathways linking towns, strongholds/bastions, shrines,
 * quest givers, portals, ports, and dungeon entrances per biome, then tags every
 * road tile with its biome-appropriate 64-bit roadStyle (including wooden footbridges).
 */
export function applyProceduralRoadNetwork(
  grid: MapTileCell[][],
  opts: RoadNetworkOptions
): { carvedTiles: number; bridgeTiles: number } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const maxBridgeSpan = opts.maxBridgeSpan ?? 3;

  // Group all POIs by biome so each continent builds a coherent local road network
  const poisByBiome = new Map<BiomeId, RoadPoiInput[]>();
  const addPoi = (poi: RoadPoiInput) => {
    if (poi.x < 0 || poi.y < 0 || poi.x >= cols || poi.y >= rows) return;
    const cell = grid[poi.y][poi.x];
    if (!cell || cell.tile === 'water') return;
    const list = poisByBiome.get(poi.biome) ?? [];
    // Deduplicate POIs within 2 tiles of an existing POI
    if (list.some((p) => Math.abs(p.x - poi.x) + Math.abs(p.y - poi.y) <= 2)) return;
    list.push(poi);
    poisByBiome.set(poi.biome, list);
  };

  for (const hub of opts.civicHubs) {
    addPoi({ x: hub.x, y: hub.y, biome: hub.biome, priority: 'hub' });
  }
  for (const poi of opts.pois) {
    addPoi(poi);
  }

  // Discover regional strongholds/endgame structures & dungeon entrances right from the generated grid
  const extraCivicHubs: Array<{ x: number; y: number }> = opts.civicHubs.map((h) => ({
    x: h.x,
    y: h.y,
  }));
  const dungeonClustersByBiome = new Map<BiomeId, Array<{ x: number; y: number }>>();

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = grid[y][x];
      if (
        cell.tile === 'astral_spire' ||
        cell.tile === 'pale_bastion' ||
        cell.tile === 'gates_tartarus' ||
        cell.tile === 'colosseum'
      ) {
        extraCivicHubs.push({ x, y });
        addPoi({ x, y, biome: cell.biome, priority: 'hub' });
      } else if (opts.connectDungeonEntrances && isDungeonTileForBiome(cell.tile, cell.biome)) {
        const list = dungeonClustersByBiome.get(cell.biome) ?? [];
        if (list.length < 4 && !list.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) <= 18)) {
          list.push({ x, y });
          dungeonClustersByBiome.set(cell.biome, list);
        }
      }
    }
  }

  for (const [biome, list] of dungeonClustersByBiome.entries()) {
    for (const d of list) {
      addPoi({ x: d.x, y: d.y, biome, priority: 'dungeon' });
    }
  }

  let carvedTiles = 0;
  let bridgeTiles = 0;

  // Connect each biome's POIs via Prim's Minimum Spanning Tree (capped max edge distance so islands/far regions stay clean)
  for (const [, biomePois] of poisByBiome.entries()) {
    if (biomePois.length < 2) continue;

    // Sort so civic hubs come first
    biomePois.sort((a, b) => {
      const rank = (p?: string) => (p === 'hub' ? 0 : p === 'poi' ? 1 : 2);
      return rank(a.priority) - rank(b.priority);
    });

    const connected = new Set<number>([0]);
    while (connected.size < biomePois.length) {
      let bestFrom = -1;
      let bestTo = -1;
      let bestDist = Infinity;

      for (const i of connected) {
        for (let j = 0; j < biomePois.length; j++) {
          if (connected.has(j)) continue;
          const dist =
            Math.abs(biomePois[i].x - biomePois[j].x) +
            Math.abs(biomePois[i].y - biomePois[j].y);
          if (dist < bestDist) {
            bestDist = dist;
            bestFrom = i;
            bestTo = j;
          }
        }
      }

      if (bestTo === -1) break;
      connected.add(bestTo);

      // Skip huge cross-ocean gaps (> 54 Manhattan tiles)
      if (bestDist > 54) continue;

      const a = biomePois[bestFrom];
      const b = biomePois[bestTo];
      const path = findRoadPath(grid, a.x, a.y, b.x, b.y, maxBridgeSpan);
      if (!path) continue;

      for (const step of path) {
        const cell = grid[step.y]?.[step.x];
        if (!cell) continue;
        if (PROTECTED_LANDMARK_TILES.has(cell.tile) || cell.tile === 'forum') continue;
        if (cell.tile === 'water') {
          cell.tile = 'road';
          cell.walkable = true;
          cell.roadStyle = 'wood_bridge';
          carvedTiles++;
          bridgeTiles++;
        } else if (cell.tile !== 'road') {
          cell.tile = 'road';
          cell.walkable = true;
          carvedTiles++;
        }
      }
    }
  }

  // Classify roadStyle on every road tile (both handcrafted and newly carved)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = grid[y][x];
      if (cell.tile === 'road') {
        cell.roadStyle = resolveRoadStyleForCell(cell, grid, extraCivicHubs);
      }
    }
  }

  return { carvedTiles, bridgeTiles };
}
