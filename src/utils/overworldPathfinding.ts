import type { MapTileCell } from '../data/worldData';

export interface GridPoint {
  x: number;
  y: number;
}

class BinaryMinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get size(): number {
    return this.vals.length;
  }

  push(key: number, val: number): void {
    const keys = this.keys;
    const vals = this.vals;
    keys.push(key);
    vals.push(val);
    let i = vals.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p] <= keys[i]) break;
      const tk = keys[p];
      const tv = vals[p];
      keys[p] = keys[i];
      vals[p] = vals[i];
      keys[i] = tk;
      vals[i] = tv;
      i = p;
    }
  }

  pop(): number {
    const keys = this.keys;
    const vals = this.vals;
    const top = vals[0];
    const lastK = keys.pop()!;
    const lastV = vals.pop()!;
    if (vals.length > 0) {
      keys[0] = lastK;
      vals[0] = lastV;
      let i = 0;
      const n = vals.length;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let s = i;
        if (l < n && keys[l] < keys[s]) s = l;
        if (r < n && keys[r] < keys[s]) s = r;
        if (s === i) break;
        const tk = keys[i];
        const tv = vals[i];
        keys[i] = keys[s];
        vals[i] = vals[s];
        keys[s] = tk;
        vals[s] = tv;
        i = s;
      }
    }
    return top;
  }
}

const DIRS_8: ReadonlyArray<{ dx: number; dy: number; cost: number; diag: boolean }> = [
  { dx: 1, dy: 0, cost: 1, diag: false },
  { dx: -1, dy: 0, cost: 1, diag: false },
  { dx: 0, dy: 1, cost: 1, diag: false },
  { dx: 0, dy: -1, cost: 1, diag: false },
  { dx: 1, dy: 1, cost: 1.4142, diag: true },
  { dx: 1, dy: -1, cost: 1.4142, diag: true },
  { dx: -1, dy: 1, cost: 1.4142, diag: true },
  { dx: -1, dy: -1, cost: 1.4142, diag: true },
];

function octileHeuristic(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  const minD = Math.min(dx, dy);
  const maxD = Math.max(dx, dy);
  return maxD + 0.4142 * minD;
}

export interface AStarPathOptions {
  mapGrid: MapTileCell[][];
  fogGrid?: number[][];
  start: GridPoint;
  goal: GridPoint;
  /** If true, restricts search to explored fog tiles (> 0). Defaults to true. */
  requireExplored?: boolean;
  /** Optional bounding padding around start..goal. Defaults to 16 tiles. */
  pad?: number;
  /** Maximum node expansions before falling back to closest reached node. Defaults to 2400. */
  maxExpansions?: number;
  /** Custom walkability predicate (defaults to `Boolean(cell?.walkable)`). */
  isWalkable?: (x: number, y: number) => boolean;
}

/**
 * Lightweight 8-directional A* pathfinder with strict corner-cutting prevention
 * (diagonal steps require both adjacent cardinal tiles to be walkable) and slight
 * road preference so click-to-move glides cleanly around trees, walls, boulders, and arches.
 */
export function findOverworldAStarPath(opts: AStarPathOptions): GridPoint[] {
  const {
    mapGrid,
    fogGrid,
    start,
    goal,
    requireExplored = true,
    pad = 34,
    maxExpansions = 6000,
  } = opts;

  const rows = mapGrid.length;
  const cols = mapGrid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return [];
  if (start.x === goal.x && start.y === goal.y) return [];

  const checkWalkable =
    opts.isWalkable ??
    ((x: number, y: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
      if (requireExplored && fogGrid && (fogGrid[y]?.[x] ?? 0) === 0) return false;
      return Boolean(mapGrid[y]?.[x]?.walkable);
    });

  // Resolve target: if exact goal is blocked, pick the closest walkable neighbor around goal
  let targetX = Math.max(0, Math.min(cols - 1, goal.x));
  let targetY = Math.max(0, Math.min(rows - 1, goal.y));
  if (!checkWalkable(targetX, targetY)) {
    let bestD = Infinity;
    let foundAdj: GridPoint | null = null;
    for (let radius = 1; radius <= 2 && !foundAdj; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ax = targetX + dx;
          const ay = targetY + dy;
          if (!checkWalkable(ax, ay)) continue;
          const d = Math.hypot(ax - start.x, ay - start.y) + Math.hypot(dx, dy) * 0.25;
          if (d < bestD) {
            bestD = d;
            foundAdj = { x: ax, y: ay };
          }
        }
      }
    }
    if (!foundAdj) return [];
    targetX = foundAdj.x;
    targetY = foundAdj.y;
  }

  if (start.x === targetX && start.y === targetY) return [];

  const minX = Math.max(0, Math.min(start.x, targetX) - pad);
  const maxX = Math.min(cols - 1, Math.max(start.x, targetX) + pad);
  const minY = Math.max(0, Math.min(start.y, targetY) - pad);
  const maxY = Math.min(rows - 1, Math.max(start.y, targetY) + pad);
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const boxSize = boxW * boxH;

  const toIdx = (x: number, y: number) => (y - minY) * boxW + (x - minX);
  const startIdx = toIdx(start.x, start.y);
  const goalIdx = toIdx(targetX, targetY);

  const gScore = new Float32Array(boxSize);
  gScore.fill(Infinity);
  const cameFrom = new Int32Array(boxSize);
  cameFrom.fill(-1);
  const closed = new Uint8Array(boxSize);
  const open = new BinaryMinHeap();

  gScore[startIdx] = 0;
  open.push(octileHeuristic(start.x, start.y, targetX, targetY), startIdx);

  let expanded = 0;
  let closestIdx = startIdx;
  let closestH = octileHeuristic(start.x, start.y, targetX, targetY);
  let reachedGoal = false;

  while (open.size > 0 && expanded < maxExpansions) {
    const curIdx = open.pop();
    if (curIdx === goalIdx) {
      reachedGoal = true;
      break;
    }
    if (closed[curIdx]) continue;
    closed[curIdx] = 1;
    expanded++;

    const cy = minY + Math.floor(curIdx / boxW);
    const cx = minX + (curIdx % boxW);
    const curG = gScore[curIdx];

    const hNow = octileHeuristic(cx, cy, targetX, targetY);
    if (hNow < closestH) {
      closestH = hNow;
      closestIdx = curIdx;
    }

    for (let i = 0; i < DIRS_8.length; i++) {
      const d = DIRS_8[i];
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const nIdx = toIdx(nx, ny);
      if (closed[nIdx]) continue;
      if (!checkWalkable(nx, ny)) continue;

      // Strict no corner-cutting: diagonal move requires both adjacent cardinal tiles to be clear
      if (d.diag) {
        if (!checkWalkable(cx + d.dx, cy) || !checkWalkable(cx, cy + d.dy)) {
          continue;
        }
      }

      const tile = mapGrid[ny]?.[nx]?.tile;
      const terrainMult = tile === 'road' || tile === 'forum' ? 0.9 : 1.0;
      const tentativeG = curG + d.cost * terrainMult;

      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curIdx;
        gScore[nIdx] = tentativeG;
        const h = octileHeuristic(nx, ny, targetX, targetY);
        open.push(tentativeG + h * 1.02, nIdx);
      }
    }
  }

  const endIdx = reachedGoal ? goalIdx : closestIdx;
  if (endIdx === startIdx) return [];

  const path: GridPoint[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    const py = minY + Math.floor(trace / boxW);
    const px = minX + (trace % boxW);
    path.push({ x: px, y: py });
    trace = cameFrom[trace];
  }
  path.reverse();
  return path;
}

/**
 * Fast micro-A* detour finder for overworld monsters navigating around physical obstacles
 * (walls, boulders, tree clusters, chokepoints) during pack rushes.
 * Bounded to a tight 13x13 window (max 110 expansions) so 60fps stays effortless.
 */
export function findMobDetourWaypoint(
  mapGrid: MapTileCell[][],
  startTx: number,
  startTy: number,
  goalTx: number,
  goalTy: number,
  isWalkableTile: (tx: number, ty: number) => boolean
): GridPoint | null {
  if (startTx === goalTx && startTy === goalTy) return null;
  const path = findOverworldAStarPath({
    mapGrid,
    start: { x: startTx, y: startTy },
    goal: { x: goalTx, y: goalTy },
    requireExplored: false,
    pad: 6,
    maxExpansions: 160,
    isWalkable: isWalkableTile,
  });
  if (path.length === 0) return null;
  return path[0];
}
