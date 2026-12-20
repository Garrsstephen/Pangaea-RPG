import type { BiomeId, MapTileCell, TileType } from '../data/worldData';
import { getHdEnvCanvas, type HdEnvPropKey } from './sprites/hdEnvironmentSprites';

export type OverworldObstacleKind =
  | 'tree_cluster'
  | 'hedge_wall'
  | 'ruin_wall'
  | 'ruin_pillar'
  | 'boulder'
  | 'cliff_ridge';

const PROTECTED_OBSTACLE_TILES = new Set<TileType>([
  'water',
  'road',
  'forum',
  'town',
  'port',
  'portal',
  'shrine',
  'obelisk',
  'spell_shop',
  'colosseum',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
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

const WOODED_OBSTACLE_TILES = new Set<TileType>(['pine', 'jungle', 'cherry_grove']);
const ARID_BIOMES = new Set<BiomeId>(['mediterranean', 'africa', 'australia']);
const FROST_BIOMES = new Set<BiomeId>(['scandinavia', 'greenland', 'iceland']);

function hash01(x: number, y: number, salt: number): number {
  let h =
    (Math.imul(x + 374761393, 668265263) +
      Math.imul(y + 1274126177, 2246822519) +
      Math.imul(salt, 3266489917)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/**
 * Verifies that turning (x, y) into a solid obstacle does NOT disconnect any of the
 * walkable tiles in its 3x3 neighborhood (classic digital-topology simple-point check).
 * Mathematically guarantees we never split a region, seal a doorway, or create a soft-lock.
 */
function preservesLocalConnectivity(grid: MapTileCell[][], x: number, y: number): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  // Count 4-connected walkable neighbors in the 3x3 ring (excluding center)
  const walkableIdx: number[] = [];
  const walkableGrid = new Uint8Array(9);

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx].walkable) {
        const idx = (dy + 1) * 3 + (dx + 1);
        walkableGrid[idx] = 1;
        walkableIdx.push(idx);
      }
    }
  }

  // Never seal off a narrow 1-tile pocket
  if (walkableIdx.length <= 1) return false;

  // BFS across the 8 perimeter cells (4-connectivity within the 3x3 ring)
  const visited = new Uint8Array(9);
  const queue: number[] = [walkableIdx[0]];
  visited[walkableIdx[0]] = 1;
  let reached = 0;

  while (queue.length > 0) {
    const cur = queue.pop()!;
    reached++;
    const cx = cur % 3;
    const cy = Math.floor(cur / 3);
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [ddx, ddy] of dirs) {
      const nx = cx + ddx;
      const ny = cy + ddy;
      if (nx < 0 || ny < 0 || nx > 2 || ny > 2) continue;
      if (nx === 1 && ny === 1) continue; // center is being blocked
      const nIdx = ny * 3 + nx;
      if (walkableGrid[nIdx] && !visited[nIdx]) {
        visited[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  return reached === walkableIdx.length;
}

/**
 * Checks if any tile within `radius` tiles of (x, y) is a road, town, portal, shrine, or protected structure.
 */
function hasProtectedNeighbor(
  grid: MapTileCell[][],
  x: number,
  y: number,
  radius: number
): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const t = grid[ny][nx].tile;
      if (
        t === 'road' ||
        t === 'forum' ||
        t === 'town' ||
        t === 'port' ||
        t === 'portal' ||
        t === 'shrine' ||
        t === 'obelisk' ||
        t === 'spell_shop' ||
        t === 'colosseum' ||
        t === 'astral_spire' ||
        t === 'pale_bastion' ||
        t === 'gates_tartarus' ||
        t === 'stone_circle' ||
        t === 'sun_temple' ||
        t === 'ziggurat' ||
        t === 'stepwell' ||
        t === 'pagoda' ||
        t === 'labyrinth' ||
        t === 'clay_ruin'
      ) {
        return true;
      }
    }
  }
  return false;
}

export interface DungeonObstacleOptions {
  /** Coordinates that must remain walkable (and keep a 1-tile breathing clearance around them) */
  protectedPoints: ReadonlyArray<{ x: number; y: number; radius?: number }>;
  /** Biomes to skip (e.g. iceland hub) */
  skipBiomes?: ReadonlyArray<BiomeId>;
}

/**
 * Sculpts intentional dungeon-crawler spatial geometry across the full overworld:
 * - Organizes physical obstacles (tree clusters, dense hedges, ruin walls, pillars, boulders, cliff ridges)
 *   into corridors, clearings, chokepoints, and winding wild lanes.
 * - Preserves 100% of roads, towns, shrines, quest NPCs, dungeons, and ports with guaranteed passability.
 * - Uses strict local connectivity preservation so no tile or biome can ever be sealed off.
 */
export function applyDungeonCrawlerObstacles(
  grid: MapTileCell[][],
  opts: DungeonObstacleOptions
): { obstacleCount: number } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const skipSet = new Set<BiomeId>(opts.skipBiomes ?? []);

  // Fast spatial lookup for protected points
  const protectedMask = new Uint8Array(rows * cols);
  for (const pt of opts.protectedPoints) {
    const r = pt.radius ?? 2;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = pt.x + dx;
        const ny = pt.y + dy;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) {
          protectedMask[ny * cols + nx] = 1;
        }
      }
    }
  }

  let obstacleCount = 0;

  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const cell = grid[y][x];
      if (!cell || !cell.walkable) continue;
      if (skipSet.has(cell.biome)) continue;
      if (PROTECTED_OBSTACLE_TILES.has(cell.tile)) continue;
      if (protectedMask[y * cols + x]) continue;

      // Never encroach directly on roads, doorways, shrines, or landmarks
      if (hasProtectedNeighbor(grid, x, y, 1)) continue;

      // Macro 8x8 dungeon-room / clearing rhythm:
      // Each 8x8 cell has an open clearing interior (lx 2..5, ly 2..5) framed by
      // wall/tree borders with guaranteed 2-tile-wide North/South/East/West doorways!
      const sectorX = Math.floor(x / 8);
      const sectorY = Math.floor(y / 8);
      const lx = x % 8;
      const ly = y % 8;
      const sectorSeed = hash01(sectorX, sectorY, 173);

      // Doorway center offset varies per sector so paths wind organically instead of rigid straight grids
      const doorX = 3 + Math.floor(hash01(sectorX, sectorY, 211) * 2); // 3 or 4
      const doorY = 3 + Math.floor(hash01(sectorX, sectorY, 269) * 2); // 3 or 4

      const inVerticalDoorway = Math.abs(lx - doorX) <= 1;
      const inHorizontalDoorway = Math.abs(ly - doorY) <= 1;
      const onSectorEdge = lx === 0 || ly === 0;
      const isCornerPocket = (lx <= 1 || lx >= 6) && (ly <= 1 || ly >= 6);
      const isClearingCenter = lx >= 2 && lx <= 5 && ly >= 2 && ly <= 5;

      // Keep clearings largely open for grouped mob packs & skirmish room
      if (isClearingCenter) {
        // Occasional lone central cover pillar/boulder in ~14% of sectors
        const isCenterPillar = lx === 4 && ly === 3 && sectorSeed > 0.84;
        if (!isCenterPillar) continue;
      }

      // Always keep wide 2-tile doorways open on sector borders
      if (onSectorEdge && (inVerticalDoorway || inHorizontalDoorway)) {
        continue;
      }

      const tileRoll = hash01(x, y, 401);
      const isWooded = WOODED_OBSTACLE_TILES.has(cell.tile);
      const isHighland = cell.tile === 'plateau' || cell.tile === 'red_outback' || cell.tile === 'tundra';
      const isMarsh = cell.tile === 'reed';

      let shouldPlace = false;
      if (isClearingCenter) {
        shouldPlace = true;
      } else if (onSectorEdge) {
        // Framed corridors & choke walls (~54% density on wooded borders, ~38% on plains/highlands)
        const threshold = isWooded ? 0.56 : isHighland ? 0.44 : isMarsh ? 0.34 : 0.36;
        shouldPlace = tileRoll < threshold;
      } else if (isCornerPocket) {
        // Natural thicket / boulder corners framing each clearing
        const threshold = isWooded ? 0.36 : isHighland ? 0.28 : 0.21;
        shouldPlace = tileRoll < threshold;
      }

      if (!shouldPlace) continue;

      // Topological safety check: never disconnect adjacent walkable tiles or pinch into a trap
      if (!preservesLocalConnectivity(grid, x, y)) continue;

      // Select biome- & terrain-appropriate 2.5D physical obstacle type
      const kindRoll = hash01(x, y, 733);
      let obstacle: OverworldObstacleKind;

      if (isClearingCenter) {
        obstacle = kindRoll < 0.55 ? 'ruin_pillar' : 'boulder';
      } else if (isWooded) {
        obstacle = kindRoll < 0.72 ? 'tree_cluster' : kindRoll < 0.9 ? 'hedge_wall' : 'boulder';
      } else if (cell.biome === 'ancient_greece' || cell.biome === 'southern_europe') {
        obstacle =
          kindRoll < 0.44
            ? 'ruin_wall'
            : kindRoll < 0.72
              ? 'ruin_pillar'
              : kindRoll < 0.88
                ? 'hedge_wall'
                : 'boulder';
      } else if (isHighland || cell.tile === 'sand') {
        obstacle =
          kindRoll < 0.42
            ? 'cliff_ridge'
            : kindRoll < 0.76
              ? 'boulder'
              : kindRoll < 0.9
                ? 'ruin_wall'
                : 'ruin_pillar';
      } else if (isMarsh) {
        obstacle = kindRoll < 0.58 ? 'hedge_wall' : kindRoll < 0.85 ? 'boulder' : 'ruin_pillar';
      } else {
        // Meadow / Prairie / Savanna tactical mix of groves, hedges, weathered walls, boulders
        obstacle =
          kindRoll < 0.34
            ? 'tree_cluster'
            : kindRoll < 0.54
              ? 'hedge_wall'
              : kindRoll < 0.74
                ? 'ruin_wall'
                : kindRoll < 0.88
                  ? 'boulder'
                  : 'ruin_pillar';
      }

      cell.obstacle = obstacle;
      cell.walkable = false;
      obstacleCount++;
    }
  }

  return { obstacleCount };
}

/**
 * Returns true if the obstacle rises tall enough to cast an overhang over an actor
 * standing directly behind (north of) it.
 */
export function isTallObstacleKind(kind: OverworldObstacleKind | undefined): boolean {
  return (
    kind === 'tree_cluster' ||
    kind === 'ruin_wall' ||
    kind === 'ruin_pillar' ||
    kind === 'cliff_ridge'
  );
}

/**
 * Computes smooth overhang transparency when the hero walks directly behind a tall 2.5D/3D prop
 * so trees, arches, walls, pillars, and roofs gently reveal the player instead of hiding them.
 */
export function computeOverhangFadeAlpha(
  heroWorldX: number,
  heroWorldY: number,
  propWorldX: number,
  propWorldY: number,
  halfWidthPx: number,
  overhangHeightPx: number,
  baseAlpha = 1
): number {
  const dx = Math.abs(heroWorldX - propWorldX);
  const dy = propWorldY - heroWorldY; // positive when hero is behind (north of) prop base
  if (dx <= halfWidthPx && dy > 0.5 && dy <= overhangHeightPx) {
    const xProximity = 1 - dx / Math.max(1, halfWidthPx);
    const yProximity = 1 - Math.abs(dy - overhangHeightPx * 0.45) / Math.max(1, overhangHeightPx * 0.65);
    const fadeStrength = Math.max(0.35, Math.min(1, xProximity * 0.65 + yProximity * 0.45));
    const targetAlpha = 0.62 - fadeStrength * 0.28; // smoothly settles around 0.34–0.52
    return Math.min(baseAlpha, targetAlpha);
  }
  return baseAlpha;
}

/**
 * Resolves the biome-matched 64-bit 3D obstacle artwork key for a map cell.
 */
function resolve3DObstacleArtKey(
  cell: MapTileCell,
  kind: OverworldObstacleKind,
  isAstral: boolean
): HdEnvPropKey {
  const isArid = ARID_BIOMES.has(cell.biome) || cell.tile === 'sand' || cell.tile === 'red_outback';
  const isFrost = FROST_BIOMES.has(cell.biome) || cell.tile === 'tundra';
  const isMarble = cell.biome === 'ancient_greece' || cell.biome === 'southern_europe';
  const isCherry = cell.tile === 'cherry_grove' || cell.biome === 'japan';
  const isJungle = cell.tile === 'jungle' || cell.biome === 'south_america';

  switch (kind) {
    case 'tree_cluster':
      if (isFrost) return 'obs_tree_cluster_frost';
      if (isCherry) return 'obs_tree_cluster_cherry';
      if (isJungle) return 'obs_tree_cluster_jungle';
      return 'obs_tree_cluster_temperate';
    case 'hedge_wall':
      return isFrost ? 'obs_hedge_wall_frost' : 'obs_hedge_wall_moss';
    case 'ruin_wall':
      if (isMarble) return 'obs_ruin_wall_marble';
      if (isArid) return 'obs_ruin_wall_sandstone';
      return 'obs_ruin_wall_stone';
    case 'ruin_pillar':
      if (isAstral || cell.tile === 'astral_spire') return 'obs_ruin_pillar_astral';
      if (isMarble) return 'obs_ruin_pillar_marble';
      return 'obs_ruin_pillar_stone';
    case 'cliff_ridge':
      if (isFrost) return 'obs_cliff_ridge_frost';
      if (isArid) return 'obs_cliff_ridge_arid';
      return 'obs_cliff_ridge_rock';
    case 'boulder':
    default:
      if (isFrost) return 'obs_boulder_frost';
      if (isArid) return 'obs_boulder_arid';
      return 'obs_boulder_moss';
  }
}

/**
 * Renders crisp 3D-shaded physical obstacles with vertical wall faces, beveled edges, grounded
 * directional drop shadows, and upright billboard counter-scaling under a tilted 3D camera.
 */
export function draw25DObstacle(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  screenCx: number,
  screenCy: number,
  tilePx: number,
  isNight: boolean,
  alpha = 1,
  opts?: { uprightScaleY?: number; isAstral?: boolean; parallaxY?: number }
): void {
  const kind = cell.obstacle;
  if (!kind) return;

  const x = Math.round(screenCx);
  const y = Math.round(screenCy + tilePx * 0.24);
  const variant = hash01(cell.x, cell.y, 911);
  const flipX = hash01(cell.x, cell.y, 1301) > 0.5;
  const uprightScaleY = opts?.uprightScaleY ?? 1;
  const isAstral = Boolean(opts?.isAstral);
  const parallaxY = opts?.parallaxY ?? 0;

  ctx.save();
  if (alpha < 0.99) {
    ctx.globalAlpha = alpha;
  }

  const drawSoftEllipseShadow = (
    cxPos: number,
    cyPos: number,
    rx: number,
    ry: number,
    alpha: number,
    rot = 0
  ) => {
    if (rx <= 0.5 || ry <= 0.5) return;
    ctx.save();
    ctx.translate(cxPos, cyPos);
    if (rot !== 0) ctx.rotate(rot);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
    grad.addColorStop(0, `rgba(4, 7, 13, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.6, `rgba(4, 7, 13, ${(alpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(4, 7, 13, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Grounded 3D directional cast shadow lying flat on the tilted ground plane (top-left key light -> bottom-right shadow)
  const isTall = isTallObstacleKind(kind);
  drawSoftEllipseShadow(
    x + (isTall ? 3.5 : 2.2),
    y + 1.5,
    tilePx * (kind === 'ruin_pillar' ? 0.42 : 0.56),
    tilePx * (isTall ? 0.28 : 0.24),
    isNight ? 0.58 : 0.44,
    0.12
  );

  // Tight ambient occlusion base shadow right beneath the footprint
  drawSoftEllipseShadow(x, y + 0.5, tilePx * 0.42, tilePx * 0.17, 0.56);

  const hTone = hash01(cell.x, cell.y, 131);
  const hWear = hash01(cell.x, cell.y, 277);
  const hCrack = hash01(cell.x, cell.y, 419);

  // Try high-craft 64-bit generated 3D obstacle artwork first!
  const artKey = resolve3DObstacleArtKey(cell, kind, isAstral);
  const artCanvas = getHdEnvCanvas(artKey);
  if (artCanvas) {
    const scaleVar = 0.94 + variant * 0.14;
    const baseW =
      kind === 'tree_cluster'
        ? tilePx * 1.48
        : kind === 'ruin_pillar'
          ? tilePx * 1.04
          : kind === 'ruin_wall' || kind === 'cliff_ridge'
            ? tilePx * 1.32
            : kind === 'hedge_wall'
              ? tilePx * 1.24
              : tilePx * 1.06;
    const baseH =
      kind === 'tree_cluster'
        ? tilePx * 1.56
        : kind === 'ruin_pillar'
          ? tilePx * 1.48
          : kind === 'ruin_wall' || kind === 'cliff_ridge'
            ? tilePx * 1.34
            : kind === 'hedge_wall'
              ? tilePx * 1.12
              : tilePx * 1.02;
    const drawW = baseW * scaleVar;
    const drawH = baseH * (0.95 + (1 - variant) * 0.12);

    ctx.save();
    ctx.translate(x, y + 2);
    // Subtle natural lean on organic clusters/boulders so identical pieces don't feel stamped
    if (kind === 'tree_cluster' || kind === 'boulder') {
      ctx.rotate((hTone - 0.5) * 0.065);
    }
    // Upright 3D compensation keeps vertical facades crisp & un-squished while standing out of the tilted floor!
    ctx.scale(flipX ? -1 : 1, uprightScaleY);

    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevFilter = ctx.filter;
    ctx.imageSmoothingEnabled = false;
    // Crisp 16-bit GBA contrast & brightness without muddy sepia wash
    if (!isAstral) {
      const sat = (0.76 + hTone * 0.16).toFixed(2);
      const bright = (isNight ? 0.74 + hWear * 0.10 : 0.94 + hWear * 0.10).toFixed(2);
      ctx.filter = `saturate(${sat}) brightness(${bright}) contrast(1.12)`;
    } else {
      const bright = (0.92 + hWear * 0.10).toFixed(2);
      ctx.filter = `brightness(${bright}) contrast(1.10)`;
    }
    ctx.drawImage(artCanvas, -drawW / 2, -drawH + parallaxY * 0.35, drawW, drawH);
    ctx.filter = prevFilter;
    ctx.imageSmoothingEnabled = prevSmooth;

    const topY = -drawH + parallaxY * 0.35;
    // Subtle lower base contact darkening / soot scorch smudge
    ctx.fillStyle = isNight ? 'rgba(3, 6, 15, 0.44)' : 'rgba(6, 8, 12, 0.32)';
    ctx.fillRect(-drawW * 0.34, -3 + parallaxY * 0.35, drawW * 0.68, 3.5);

    if (kind === 'ruin_wall' || kind === 'cliff_ridge' || kind === 'ruin_pillar' || kind === 'boulder') {
      // Tarnished slate top rim
      ctx.fillStyle = isAstral ? 'rgba(196, 181, 253, 0.16)' : 'rgba(168, 178, 190, 0.11)';
      ctx.fillRect(-drawW * 0.28, topY + 2, drawW * 0.56, 1);

      // Chipped/broken top notch + vertical fissure crack on worn masonry/rocks
      if (hWear > 0.32) {
        const notchX = (hCrack - 0.5) * drawW * 0.32;
        ctx.fillStyle = 'rgba(7, 9, 13, 0.68)';
        ctx.fillRect(notchX, topY + 1, Math.max(2, drawW * 0.11), 3);
        ctx.strokeStyle = 'rgba(8, 10, 14, 0.58)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(notchX + 1, topY + 4);
        ctx.lineTo(notchX - 2, topY + drawH * 0.32);
        ctx.lineTo(notchX + 1.5, topY + drawH * 0.54);
        ctx.stroke();
      }
      // Damp moss / soot streak along lower face
      if (hTone > 0.38 && !isAstral) {
        ctx.fillStyle = hTone > 0.72 ? 'rgba(42, 58, 32, 0.36)' : 'rgba(12, 13, 16, 0.34)';
        ctx.fillRect(-drawW * 0.22 + (hWear - 0.5) * 6, -drawH * 0.36 + parallaxY * 0.35, drawW * 0.26, drawH * 0.28);
      }
    } else if (kind === 'tree_cluster' || kind === 'hedge_wall') {
      // Tarnish shadow hollow + gnarled exposed dead limbs on weathered clusters
      if (hWear > 0.42 && !isAstral) {
        ctx.strokeStyle = '#1C1613';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const bx = (hTone - 0.5) * drawW * 0.24;
        ctx.moveTo(bx, topY + drawH * 0.34);
        ctx.lineTo(bx + (hCrack > 0.5 ? 5 : -5), topY + drawH * 0.12);
        ctx.moveTo(bx + (hCrack > 0.5 ? 2 : -2), topY + drawH * 0.23);
        ctx.lineTo(bx + (hCrack > 0.5 ? 7 : -7), topY + drawH * 0.18);
        ctx.stroke();
      }
      if (!isAstral && hTone > 0.48) {
        ctx.fillStyle = 'rgba(28, 34, 22, 0.26)';
        ctx.beginPath();
        ctx.ellipse((hWear - 0.5) * 6, topY + drawH * 0.42, drawW * 0.24, drawH * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle glowing torch/astral light halo on gothic torch pillars & astral obelisks
    if (kind === 'ruin_pillar' && (artKey === 'obs_ruin_pillar_stone' || artKey === 'obs_ruin_pillar_astral')) {
      ctx.fillStyle =
        artKey === 'obs_ruin_pillar_astral'
          ? isNight
            ? 'rgba(192, 132, 252, 0.24)'
            : 'rgba(192, 132, 252, 0.16)'
          : isNight
            ? 'rgba(251, 146, 60, 0.22)'
            : 'rgba(234, 88, 12, 0.10)';
      ctx.beginPath();
      ctx.arc(artKey === 'obs_ruin_pillar_astral' ? 0 : 4, -drawH * 0.64, tilePx * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Crisp procedural 3D fallback while 64-bit sheets finish decoding (muted PoE2 dark-fantasy tones)
  const isArid = ARID_BIOMES.has(cell.biome) || cell.tile === 'sand' || cell.tile === 'red_outback';
  const isFrost = FROST_BIOMES.has(cell.biome) || cell.tile === 'tundra';
  const isMarble = cell.biome === 'ancient_greece' || cell.biome === 'southern_europe';
  const isCherry = cell.tile === 'cherry_grove' || cell.biome === 'japan';
  const isJungle = cell.tile === 'jungle';
  const isSavanna = cell.tile === 'savanna';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, uprightScaleY);

  switch (kind) {
    case 'tree_cluster': {
      const trunkCol = isCherry ? '#352019' : '#2C1C12';
      const trunkHi = isCherry ? '#543528' : '#4A3120';
      const darkLeaf = isCherry
        ? '#4B1D34'
        : isFrost
          ? '#182C2B'
          : isSavanna
            ? '#3F3418'
            : isJungle
              ? '#132B1D'
              : '#162C1E';
      const midLeaf = isCherry
        ? '#7E3554'
        : isFrost
          ? '#26423E'
          : isSavanna
            ? '#5E4E25'
            : isJungle
              ? '#1F472B'
              : '#24422C';
      const hiLeaf = isCherry
        ? '#A6667E'
        : isFrost
          ? '#829CA8'
          : isSavanna
            ? '#84703A'
            : '#3A5E3E';

      ctx.fillStyle = trunkCol;
      ctx.fillRect(-6, -10, 3, 11);
      ctx.fillStyle = trunkHi;
      ctx.fillRect(-6, -10, 1, 10);
      ctx.fillStyle = trunkCol;
      ctx.fillRect(2, -9, 3, 10);
      ctx.fillStyle = trunkHi;
      ctx.fillRect(2, -9, 1, 9);

      ctx.fillStyle = '#070B09';
      ctx.fillRect(-12, -23, 24, 14);
      ctx.fillRect(-9, -27, 18, 5);
      ctx.fillStyle = darkLeaf;
      ctx.fillRect(-11, -22, 22, 12);
      ctx.fillRect(-8, -26, 16, 5);
      ctx.fillStyle = midLeaf;
      ctx.fillRect(-10, -23, 14, 8);
      ctx.fillRect(-1, -19, 11, 6);
      ctx.fillRect(-7, -26, 12, 3);
      ctx.fillStyle = hiLeaf;
      ctx.fillRect(-7, -25, 8, 3);
      ctx.fillRect(1, -20, 5, 2);
      if (hWear > 0.55) {
        // Dead leafless limb poking from canopy
        ctx.fillStyle = trunkCol;
        ctx.fillRect(5, -24, 4, 1);
        ctx.fillRect(8, -26, 1, 3);
      }
      if (isFrost) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(-6, -26, 10, 2);
      }
      break;
    }

    case 'hedge_wall': {
      // Gnarled dead-briar & tarnished moss hedgerow (no cheerful blooms)
      const baseCol = isArid ? '#3E361E' : isFrost ? '#1B2D30' : '#182A1C';
      const midCol = isArid ? '#574C2A' : isFrost ? '#2B4446' : '#283F29';
      const topCol = isArid ? '#78683C' : isFrost ? '#6A868E' : '#3C5438';
      ctx.fillStyle = '#070A09';
      ctx.fillRect(-11, -12, 22, 13);
      ctx.fillStyle = baseCol;
      ctx.fillRect(-10, -6, 20, 6);
      ctx.fillStyle = midCol;
      ctx.fillRect(-10, -11, 20, 5);
      ctx.fillStyle = topCol;
      ctx.fillRect(-9, -12, 18, 2);
      // Twisted dark bramble thorns
      ctx.fillStyle = '#1E1612';
      ctx.fillRect(-6, -10, 3, 1);
      ctx.fillRect(3, -8, 4, 1);
      break;
    }

    case 'ruin_wall': {
      const faceDark = isMarble ? '#434C59' : isArid ? '#5B3923' : isFrost ? '#28323E' : '#282E38';
      const faceMid = isMarble ? '#647080' : isArid ? '#7C4E30' : isFrost ? '#3A4656' : '#3B4352';
      const topLight = isMarble ? '#9AA6B5' : isArid ? '#A47D59' : isFrost ? '#8998AA' : '#657080';
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-11, -18, 22, 19);
      ctx.fillStyle = faceDark;
      ctx.fillRect(-10, -12, 20, 12);
      ctx.fillStyle = faceMid;
      ctx.fillRect(-10, -12, 9, 5);
      ctx.fillRect(1, -12, 9, 5);
      ctx.fillRect(-5, -6, 10, 5);
      ctx.fillStyle = topLight;
      ctx.fillRect(-10, -17, 20, 5);
      if (variant > 0.35) {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(2, -17, 3, 2);
      }
      // Soot & dead moss streaks
      ctx.fillStyle = isFrost ? '#94A3B8' : isArid ? '#785A3C' : '#2D3E1C';
      ctx.fillRect(-9, -16, 5, 2);
      ctx.fillStyle = 'rgba(10, 10, 12, 0.45)';
      ctx.fillRect(-8, -4, 6, 4);
      break;
    }

    case 'ruin_pillar': {
      const colDark = isAstral ? '#3B1973' : isMarble ? '#475260' : isArid ? '#57351D' : '#262E3A';
      const colMid = isAstral ? '#6D28D9' : isMarble ? '#7D8B99' : isArid ? '#855836' : '#455161';
      const colHi = isAstral ? '#C4B5FD' : isMarble ? '#A8B5C4' : isArid ? '#AD8962' : '#748294';
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-7, -4, 14, 6);
      ctx.fillStyle = colDark;
      ctx.fillRect(-6, -3, 12, 4);
      const h = variant > 0.5 ? 22 : 17;
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-5, -h - 2, 10, h);
      ctx.fillStyle = colDark;
      ctx.fillRect(-4, -h - 1, 8, h - 1);
      ctx.fillStyle = colMid;
      ctx.fillRect(-4, -h - 1, 5, h - 1);
      ctx.fillStyle = colHi;
      ctx.fillRect(-3, -h - 1, 2, h - 2);
      ctx.fillStyle = colHi;
      ctx.fillRect(-6, -h - 3, 12, 3);
      if (hWear > 0.45) {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(0, -h, 4, 2);
      }
      break;
    }

    case 'cliff_ridge': {
      // Crisp GBA 16-bit stepped cliff ledge: dark outline + overhanging grass/slate cap + ribbed earthen face
      const cliffDark = isArid ? '#5A321E' : isFrost ? '#2F3D4D' : '#533522';
      const cliffMid = isArid ? '#824B2E' : isFrost ? '#485C70' : '#734D33';
      const cliffHi = isArid ? '#A86843' : isFrost ? '#647C94' : '#946747';
      const capMain = isArid ? '#B6895E' : isFrost ? '#B6C9DA' : '#5E997B';
      const capHi = isArid ? '#D4AC82' : isFrost ? '#DCE8F2' : '#7BB897';
      // Bold dark silhouette outline
      ctx.fillStyle = '#14151B';
      ctx.fillRect(-12, -19, 24, 20);
      // Lower earthen/rock vertical face with dark ribbed strata
      ctx.fillStyle = cliffDark;
      ctx.fillRect(-11, -12, 22, 12);
      ctx.fillStyle = cliffMid;
      ctx.fillRect(-11, -12, 9, 10);
      ctx.fillRect(1, -12, 8, 10);
      ctx.fillStyle = cliffHi;
      ctx.fillRect(-9, -11, 4, 8);
      ctx.fillRect(3, -11, 4, 8);
      // Vertical earthen strata seam lines
      ctx.fillStyle = '#2B1B12';
      ctx.fillRect(-4, -12, 1, 11);
      ctx.fillRect(4, -12, 1, 11);
      // Overhanging turf/slate cap with crisp dark underside lip
      ctx.fillStyle = '#14151B';
      ctx.fillRect(-12, -13, 24, 2);
      ctx.fillStyle = capMain;
      ctx.fillRect(-11, -18, 22, 6);
      ctx.fillStyle = capHi;
      ctx.fillRect(-10, -18, 18, 2);
      break;
    }

    case 'boulder':
    default: {
      const rockDark = isArid ? '#522C1B' : '#242D38';
      const rockMid = isArid ? '#784429' : isFrost ? '#485766' : '#3F4A57';
      const rockTop = isArid ? '#9E6E4C' : isFrost ? '#90A2B2' : '#647280';
      ctx.fillStyle = '#080A0F';
      ctx.fillRect(-9, -11, 18, 12);
      ctx.fillRect(-7, -13, 14, 3);
      ctx.fillStyle = rockDark;
      ctx.fillRect(-8, -7, 16, 7);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-8, -10, 14, 5);
      ctx.fillStyle = rockTop;
      ctx.fillRect(-6, -12, 10, 4);
      break;
    }
  }

  ctx.restore();
  ctx.restore();
}

export type DarkFantasySilhouetteKind =
  | 'iron_lamppost'
  | 'tattered_banner'
  | 'gnarled_dead_tree'
  | 'aqueduct_pier';

/**
 * Multi-band 64-bit parallax horizon & chasm abyss rendered underneath the foreground map plane.
 * Scrolling distant jagged spires, shattered aqueduct spans, and abyss fog move at 0.14x–0.28x
 * camera speed to amplify 3/4 oblique 3D depth across chasms and zone boundaries.
 */
export function drawParallaxAbyssHorizon(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  camX: number,
  camY: number,
  biome: BiomeId,
  isNight: boolean,
  isAstral: boolean,
  nowMs: number,
  reducedMotion: boolean
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
  if (isAstral) {
    skyGrad.addColorStop(0, '#070412');
    skyGrad.addColorStop(0.5, '#110924');
    skyGrad.addColorStop(1, '#05030B');
  } else if (isNight) {
    skyGrad.addColorStop(0, '#04060D');
    skyGrad.addColorStop(0.52, '#0A101D');
    skyGrad.addColorStop(1, '#030509');
  } else {
    const isArid = ARID_BIOMES.has(biome);
    skyGrad.addColorStop(0, isArid ? '#110C09' : '#080B12');
    skyGrad.addColorStop(0.55, isArid ? '#1B130E' : '#10151F');
    skyGrad.addColorStop(1, '#05070B');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, vw, vh);

  // Far parallax layer (0.12x): distant ruined cathedrals, mountain teeth & broken viaducts
  const farOffsetX = -(camX * 0.12);
  const farOffsetY = -(camY * 0.06);
  const bandStep = 140;
  const firstCol = Math.floor(-farOffsetX / bandStep) - 1;
  const lastCol = Math.ceil((vw - farOffsetX) / bandStep) + 1;
  const horizonBaseY = vh * 0.42 + (farOffsetY % 48);

  ctx.save();
  ctx.fillStyle = isAstral
    ? 'rgba(30, 17, 56, 0.52)'
    : isNight
      ? 'rgba(13, 19, 32, 0.58)'
      : 'rgba(18, 22, 30, 0.54)';
  for (let c = firstCol; c <= lastCol; c++) {
    const h = hash01(c, 19, 773);
    const sx = Math.round(c * bandStep + farOffsetX);
    const spireH = 44 + Math.round(h * 72);
    const peakW = 46 + Math.round(hash01(c, 23, 811) * 52);
    ctx.beginPath();
    ctx.moveTo(sx - 12, vh);
    ctx.lineTo(sx - 12, horizonBaseY - spireH * 0.35);
    ctx.lineTo(sx + peakW * 0.32, horizonBaseY - spireH);
    ctx.lineTo(sx + peakW * 0.55, horizonBaseY - spireH * 0.72);
    ctx.lineTo(sx + peakW * 0.78, horizonBaseY - spireH * 0.92);
    ctx.lineTo(sx + peakW + 24, horizonBaseY - spireH * 0.3);
    ctx.lineTo(sx + peakW + 24, vh);
    ctx.closePath();
    ctx.fill();
  }

  // Mid parallax layer (0.24x): drifting chasm haze + faint sunken pillars
  const midOffsetX = -(camX * 0.24);
  const drift = reducedMotion ? 0 : (nowMs * 0.012) % 240;
  const midStep = 110;
  const mFirst = Math.floor(-midOffsetX / midStep) - 1;
  const mLast = Math.ceil((vw - midOffsetX) / midStep) + 1;
  ctx.fillStyle = isAstral
    ? 'rgba(42, 22, 74, 0.36)'
    : 'rgba(11, 15, 22, 0.42)';
  for (let c = mFirst; c <= mLast; c++) {
    const h = hash01(c, 41, 313);
    if (h < 0.38) continue;
    const px = Math.round(c * midStep + midOffsetX);
    const colW = 14 + Math.round(h * 12);
    const topY = Math.round(vh * 0.34 + hash01(c, 43, 509) * vh * 0.22);
    ctx.fillRect(px, topY, colW, vh - topY);
    if (h > 0.72) {
      // Broken lintel span jutting from sunken viaduct pier
      ctx.fillRect(px - 6, topY - 4, colW + 26, 6);
    }
  }

  // Subtle creeping abyss fog stratum
  const mistGrad = ctx.createLinearGradient(0, vh * 0.2, 0, vh * 0.9);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(
    0.5,
    isAstral ? 'rgba(91, 33, 182, 0.08)' : 'rgba(51, 65, 85, 0.07)'
  );
  mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(Math.round(-drift * 0.02), 0, vw + 16, vh);
  ctx.restore();
}

/**
 * Draws a crisp 2.5D sunken stone/earth cliff drop-off face where elevated ground overlooks a
 * water channel, chasm, or abyss tile (`~` or OOB), adding physical verticality beneath walkways.
 */
export function drawCliffChasmDropOff(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tilePx: number,
  isAstral: boolean,
  isNight: boolean
): void {
  const dropH = Math.max(8, Math.round(tilePx * 0.42));
  const rx = Math.round(sx);
  const ry = Math.round(sy + tilePx - 2);
  const rw = Math.ceil(tilePx);
  ctx.save();
  // Base shadow onto water/chasm below
  ctx.fillStyle = 'rgba(10, 12, 18, 0.45)';
  ctx.fillRect(rx, ry + dropH, rw, 3);
  // Crisp dark outline framing the cliff wall
  ctx.fillStyle = '#14151B';
  ctx.fillRect(rx, ry, rw, dropH + 1);
  // Weathered GBA earthen / astral slate vertical cliff body
  ctx.fillStyle = isAstral ? '#2D1A4D' : isNight ? '#3D291C' : '#6D4931';
  ctx.fillRect(rx, ry + 2, rw, dropH - 2);
  // Alternating vertical stone/earth ribs for unmistakable stepped cliff silhouette
  const ribW = Math.max(3, Math.round(tilePx * 0.2));
  const ribMid = isAstral ? '#462873' : isNight ? '#523726' : '#8A5F42';
  const ribShadow = isAstral ? '#1A0E30' : '#3B2518';
  for (let off = 2; off < rw - 2; off += ribW + 3) {
    ctx.fillStyle = ribMid;
    ctx.fillRect(rx + off, ry + 3, ribW, dropH - 4);
    ctx.fillStyle = ribShadow;
    ctx.fillRect(rx + off + ribW, ry + 3, 1, dropH - 4);
  }
  // Overhanging upper turf/stone rim highlight + dark lip shadow
  ctx.fillStyle = isAstral ? '#A78BFA' : isNight ? '#4F7A65' : '#6AA687';
  ctx.fillRect(rx, ry, rw, 2);
  ctx.fillStyle = '#14151B';
  ctx.fillRect(rx, ry + 2, rw, 1);
  ctx.restore();
}

/**
 * Draws crisp GBA stone terrace risers & miniature staircase steps at elevated courtyard boundaries
 * so plateaus, sanctums, and sunken walkways read as layered elevations.
 */
export function drawTerraceStepTrim(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tilePx: number,
  southIsLower: boolean,
  northIsLower: boolean,
  isAstral: boolean
): void {
  const rx = Math.round(sx);
  const ry = Math.round(sy);
  const rw = Math.ceil(tilePx);
  ctx.save();
  if (southIsLower) {
    // South-facing crisp stone terrace lip & 3 carved staircase treads
    ctx.fillStyle = '#14151B';
    ctx.fillRect(rx, ry + tilePx - 5, rw, 7);
    ctx.fillStyle = isAstral ? '#8B5CF6' : '#8E99A8';
    ctx.fillRect(rx, ry + tilePx - 4, rw, 2);
    ctx.fillStyle = isAstral ? '#5B21B6' : '#667180';
    ctx.fillRect(rx + 2, ry + tilePx - 1, rw - 4, 2);
    ctx.fillStyle = isAstral ? '#3B0764' : '#4A5462';
    ctx.fillRect(rx + 3, ry + tilePx + 1, rw - 6, 1);
    ctx.fillStyle = 'rgba(10, 12, 18, 0.42)';
    ctx.fillRect(rx + 2, ry + tilePx + 2, rw - 4, 2);
  }
  if (northIsLower) {
    ctx.fillStyle = '#14151B';
    ctx.fillRect(rx, ry, rw, 2);
    ctx.fillStyle = isAstral ? '#A78BFA' : '#94A3B8';
    ctx.fillRect(rx, ry + 2, rw, 1);
  }
  ctx.restore();
}

/**
 * Renders tall 2.5D vertical dark-fantasy silhouettes (crooked iron lampposts, tattered war-banners,
 * gnarled ash trees, crumbling aqueduct piers) in Y-sorted PASS 5 with player-behind fade support.
 */
export function drawDarkFantasySilhouetteProp(
  ctx: CanvasRenderingContext2D,
  kind: DarkFantasySilhouetteKind,
  screenX: number,
  screenY: number,
  uprightScaleY: number,
  alpha: number,
  isNight: boolean,
  isAstral: boolean,
  nowMs: number,
  seed: number,
  reducedMotion: boolean
): void {
  ctx.save();
  if (alpha < 0.99) ctx.globalAlpha = alpha;

  // Soft feathered ground contact shadow on tilted plane
  ctx.save();
  ctx.translate(screenX + 2, screenY + 2);
  ctx.scale(1, 3.8 / 9.5);
  const silShadow = ctx.createRadialGradient(0, 0, 1.2, 0, 0, 9.5);
  silShadow.addColorStop(0, 'rgba(4, 6, 10, 0.54)');
  silShadow.addColorStop(0.6, 'rgba(4, 6, 10, 0.24)');
  silShadow.addColorStop(1, 'rgba(4, 6, 10, 0)');
  ctx.fillStyle = silShadow;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(Math.round(screenX), Math.round(screenY + 2));
  ctx.scale(seed > 0.5 ? -1 : 1, uprightScaleY);

  switch (kind) {
    case 'iron_lamppost': {
      // Crooked wrought-iron gothic lamppost with swaying rusted lantern cage
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-3, -4, 6, 5);
      ctx.fillRect(-1.5, -34, 3, 31);
      ctx.fillRect(-1.5, -35, 9, 2.5);
      ctx.fillStyle = '#2A313C';
      ctx.fillRect(-1, -33, 1.4, 29);
      ctx.fillRect(0, -34.5, 7, 1.4);
      // Hanging lantern cage
      const sway = reducedMotion ? 0 : Math.sin(nowMs * 0.0032 + seed * 8) * 1.1;
      ctx.fillStyle = '#141820';
      ctx.fillRect(5.5 + sway, -33, 1, 3);
      ctx.fillStyle = '#0A0D12';
      ctx.fillRect(3.5 + sway, -30, 5, 6);
      // Warm ember or pale astral flame inside lantern
      ctx.fillStyle = isAstral ? '#C084FC' : isNight ? '#FDBA74' : '#F59E0B';
      ctx.fillRect(4.5 + sway, -28.5, 3, 3.2);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(5.2 + sway, -27.8, 1.6, 1.6);
      break;
    }

    case 'tattered_banner': {
      // Rusted iron pike pole + shredded, wind-torn heraldic cloth
      const flutter = reducedMotion ? 0 : Math.sin(nowMs * 0.0045 + seed * 10) * 1.6;
      ctx.fillStyle = '#181412';
      ctx.fillRect(-1.5, -36, 2.6, 37);
      ctx.fillStyle = '#57534E';
      ctx.fillRect(-2, -38, 3.6, 3);
      ctx.fillRect(-1, -32, 11, 2);
      // Tattered cloth ribbons
      ctx.fillStyle = isAstral ? '#3B1E66' : '#4A1D1F';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(9 + flutter, -30);
      ctx.lineTo(8 + flutter * 1.2, -16);
      ctx.lineTo(5.5 + flutter * 0.7, -21);
      ctx.lineTo(3 + flutter * 0.8, -13);
      ctx.lineTo(0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isAstral ? '#A78BFA' : '#8C6D3F';
      ctx.fillRect(1, -28, 6, 1.2);
      break;
    }

    case 'aqueduct_pier': {
      // Tall mossy fractured stone viaduct column / partial arch shoulder
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-7, -34, 14, 35);
      ctx.fillStyle = isAstral ? '#2A194B' : '#262D38';
      ctx.fillRect(-6, -33, 12, 33);
      ctx.fillStyle = isAstral ? '#4C2885' : '#3C4654';
      ctx.fillRect(-6, -33, 5, 31);
      // Top crumbling corbel overhang
      ctx.fillStyle = isAstral ? '#6D28D9' : '#4F5A6B';
      ctx.fillRect(-8, -35, 16, 4);
      ctx.fillRect(4, -33, 6, 5);
      // Dead moss & soot fissures
      ctx.fillStyle = isAstral ? '#C4B5FD' : '#2D3A24';
      ctx.fillRect(-5, -24, 4, 7);
      ctx.fillStyle = 'rgba(7, 9, 13, 0.65)';
      ctx.fillRect(-2, -18, 2, 11);
      break;
    }

    case 'gnarled_dead_tree':
    default: {
      // Silhouetted skeletal dead ash/oak trunk reaching high with twisted leafless limbs
      ctx.fillStyle = '#0C0A09';
      ctx.fillRect(-3.5, -24, 7, 25);
      ctx.fillStyle = '#1E1815';
      ctx.fillRect(-2.5, -23, 3, 23);
      ctx.strokeStyle = '#14100E';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(-9, -33);
      ctx.lineTo(-14, -37);
      ctx.moveTo(-5, -27);
      ctx.lineTo(-2, -39);
      ctx.moveTo(1, -22);
      ctx.lineTo(10, -32);
      ctx.lineTo(14, -35);
      ctx.stroke();
      // Faint hanging moss wisps
      ctx.fillStyle = 'rgba(54, 72, 48, 0.55)';
      ctx.fillRect(-10, -31, 1.5, 5);
      ctx.fillRect(9, -30, 1.5, 4);
      break;
    }
  }

  ctx.restore();
}

