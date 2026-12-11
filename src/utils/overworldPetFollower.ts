import type { Direction4 } from '../data/artSpecData';

export interface BreadcrumbPoint {
  x: number;
  y: number;
}

export interface OverworldPetFollowerState {
  initialized: boolean;
  mapKey: string;
  activePetId: string | null;
  /** Rendered continuous tile-space position of the companion pet */
  fx: number;
  fy: number;
  /** Horizontal facing direction for sprite flipping */
  facing: 'left' | 'right';
  /** Instantaneous smoothed movement speed in tiles/second */
  speed: number;
  /** 0 -> 1 animation progress when swapping equipped pets */
  swapProgress: number;
  /** Polyline of hero breadcrumb positions ordered oldest -> newest (last element = latest hero pos) */
  trail: BreadcrumbPoint[];
}

export interface StepOverworldPetOptions {
  heroFx: number;
  heroFy: number;
  heroDir: Direction4;
  mapKey: string;
  petId: string;
  dt: number;
  isWalkable?: (tx: number, ty: number) => boolean;
  /** Desired trailing distance behind the hero in tiles (default 1.0) */
  followDistance?: number;
}

const DEFAULT_FOLLOW_DISTANCE = 1.0;
const MIN_BREADCRUMB_STEP = 0.04;
const MAX_TRAIL_LENGTH = 3.6;
const TELEPORT_RESET_DIST = 3.5;
const FOLLOW_SMOOTHING_RATE = 11;
const SWAP_DURATION_SEC = 0.28;

export function createOverworldPetFollowerState(): OverworldPetFollowerState {
  return {
    initialized: false,
    mapKey: '',
    activePetId: null,
    fx: 0,
    fy: 0,
    facing: 'right',
    speed: 0,
    swapProgress: 1,
    trail: [],
  };
}

export function resetOverworldPetFollower(state: OverworldPetFollowerState): void {
  state.initialized = false;
  state.mapKey = '';
  state.activePetId = null;
  state.speed = 0;
  state.swapProgress = 1;
  state.trail = [];
}

function getBehindCandidates(heroDir: Direction4): Array<{ dx: number; dy: number }> {
  switch (heroDir) {
    case 'right':
      return [
        { dx: -1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 },
        { dx: 1, dy: 0 },
      ];
    case 'left':
      return [
        { dx: 1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 },
        { dx: -1, dy: 0 },
      ];
    case 'up':
      return [
        { dx: 0, dy: 1 },
        { dx: -1, dy: 0 },
        { dx: 1, dy: 0 },
        { dx: 0, dy: -1 },
      ];
    case 'down':
    default:
      return [
        { dx: 0, dy: -1 },
        { dx: -1, dy: 0 },
        { dx: 1, dy: 0 },
        { dx: 0, dy: 1 },
      ];
  }
}

function pickInitialSpawnPos(
  heroFx: number,
  heroFy: number,
  heroDir: Direction4,
  followDistance: number,
  isWalkable?: (tx: number, ty: number) => boolean
): BreadcrumbPoint {
  const candidates = getBehindCandidates(heroDir);
  for (const cand of candidates) {
    const cx = heroFx + cand.dx * followDistance;
    const cy = heroFy + cand.dy * followDistance;
    if (!isWalkable || isWalkable(Math.floor(cx), Math.floor(cy))) {
      return { x: cx, y: cy };
    }
  }
  // Fallback if completely boxed in: gentle behind-offset on hero's tile
  const primary = candidates[0];
  return {
    x: heroFx + primary.dx * 0.45,
    y: heroFy + primary.dy * 0.45,
  };
}

/**
 * Samples the exact point `distanceTiles` behind the newest breadcrumb along the
 * hero's recorded polyline path so the companion pet naturally follows corners
 * instead of cutting diagonally across tiles or overlapping the hero.
 */
export function sampleTrailBehindHero(
  trail: readonly BreadcrumbPoint[],
  distanceTiles: number = DEFAULT_FOLLOW_DISTANCE
): BreadcrumbPoint | null {
  if (trail.length === 0) return null;
  if (trail.length === 1) return { x: trail[0].x, y: trail[0].y };

  let remaining = Math.max(0, distanceTiles);
  for (let i = trail.length - 1; i > 0; i--) {
    const newer = trail[i];
    const older = trail[i - 1];
    const dx = older.x - newer.x;
    const dy = older.y - newer.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen <= 1e-6) continue;
    if (remaining <= segLen) {
      const t = remaining / segLen;
      return {
        x: newer.x + dx * t,
        y: newer.y + dy * t,
      };
    }
    remaining -= segLen;
  }

  // Trail is shorter than requested distance; sit at the oldest point
  const oldest = trail[0];
  return { x: oldest.x, y: oldest.y };
}

function pruneTrail(trail: BreadcrumbPoint[], maxArcLength: number): void {
  if (trail.length <= 2) return;
  let accum = 0;
  let keepFromIdx = 0;
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i];
    const b = trail[i - 1];
    accum += Math.hypot(a.x - b.x, a.y - b.y);
    if (accum >= maxArcLength) {
      keepFromIdx = Math.max(0, i - 1);
      break;
    }
  }
  if (keepFromIdx > 0) {
    trail.splice(0, keepFromIdx);
  }
}

/**
 * Advances the overworld companion pet follower by one animation frame.
 * Purely deterministic and side-effect-free outside mutating `state`.
 */
export function stepOverworldPetFollower(
  state: OverworldPetFollowerState,
  opts: StepOverworldPetOptions
): OverworldPetFollowerState {
  const {
    heroFx,
    heroFy,
    heroDir,
    mapKey,
    petId,
    isWalkable,
    followDistance = DEFAULT_FOLLOW_DISTANCE,
  } = opts;
  const clampedDt = Math.max(0, Math.min(0.1, opts.dt));

  const trailHead = state.trail.length > 0 ? state.trail[state.trail.length - 1] : null;
  const distFromHead = trailHead ? Math.hypot(heroFx - trailHead.x, heroFy - trailHead.y) : Infinity;
  const needsReset =
    !state.initialized ||
    state.mapKey !== mapKey ||
    distFromHead > TELEPORT_RESET_DIST;

  const isPetSwap = state.initialized && state.activePetId !== null && state.activePetId !== petId;

  if (needsReset) {
    const spawn = pickInitialSpawnPos(heroFx, heroFy, heroDir, followDistance, isWalkable);
    state.initialized = true;
    state.mapKey = mapKey;
    state.activePetId = petId;
    state.fx = spawn.x;
    state.fy = spawn.y;
    state.facing = heroDir === 'left' ? 'left' : 'right';
    state.speed = 0;
    state.swapProgress = 0;
    state.trail = [
      { x: spawn.x, y: spawn.y },
      { x: heroFx, y: heroFy },
    ];
    return state;
  }

  if (isPetSwap) {
    state.activePetId = petId;
    state.swapProgress = 0;
  } else {
    state.activePetId = petId;
    if (state.swapProgress < 1) {
      state.swapProgress = Math.min(1, state.swapProgress + clampedDt / SWAP_DURATION_SEC);
    }
  }

  // Append hero position to breadcrumb trail whenever the hero advances meaningfully
  if (trailHead) {
    const moveDist = Math.hypot(heroFx - trailHead.x, heroFy - trailHead.y);
    if (moveDist >= MIN_BREADCRUMB_STEP) {
      state.trail.push({ x: heroFx, y: heroFy });
      pruneTrail(state.trail, Math.max(MAX_TRAIL_LENGTH, followDistance * 3.2));
    }
  }

  // Build an effective trail ending at the hero's exact live sub-pixel position
  const samplePoints: BreadcrumbPoint[] =
    state.trail.length > 0 &&
    (Math.abs(state.trail[state.trail.length - 1].x - heroFx) > 1e-4 ||
      Math.abs(state.trail[state.trail.length - 1].y - heroFy) > 1e-4)
      ? [...state.trail, { x: heroFx, y: heroFy }]
      : state.trail;

  const target = sampleTrailBehindHero(samplePoints, followDistance);
  if (target) {
    const alpha = clampedDt > 0 ? 1 - Math.exp(-FOLLOW_SMOOTHING_RATE * clampedDt) : 0;
    const prevFx = state.fx;
    const prevFy = state.fy;
    state.fx += (target.x - state.fx) * alpha;
    state.fy += (target.y - state.fy) * alpha;

    const stepDx = state.fx - prevFx;
    const stepDy = state.fy - prevFy;
    const stepDist = Math.hypot(stepDx, stepDy);
    const instantSpeed = clampedDt > 1e-4 ? stepDist / clampedDt : 0;
    state.speed += (instantSpeed - state.speed) * Math.min(1, clampedDt * 14);
    if (state.speed < 0.02 && Math.hypot(target.x - state.fx, target.y - state.fy) < 0.015) {
      state.speed = 0;
    }

    if (stepDx < -0.004) {
      state.facing = 'left';
    } else if (stepDx > 0.004) {
      state.facing = 'right';
    }
  }

  return state;
}
