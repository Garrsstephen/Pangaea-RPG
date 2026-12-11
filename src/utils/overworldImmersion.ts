import type { BiomeId, MapTileCell, TileType } from '../data/worldData';
import type { VfxQuality } from './performanceSettings';

export type AmbientParticleKind =
  | 'firefly'
  | 'leaf'
  | 'petal'
  | 'snow'
  | 'ember'
  | 'sand_mote';

export interface AmbientParticle {
  kind: AmbientParticleKind;
  /** World tile-space coordinates */
  fx: number;
  fy: number;
  vx: number;
  vy: number;
  phase: number;
  age: number;
  maxAge: number;
  size: number;
  color: string;
  glowColor?: string;
}

export type CritterKind = 'butterfly' | 'bird';

export interface AmbientCritter {
  kind: CritterKind;
  /** World tile-space position */
  fx: number;
  fy: number;
  /** Altitude in world pixels above ground (birds climb when startled) */
  alt: number;
  vx: number;
  vy: number;
  state: 'flutter' | 'perched' | 'flying';
  facing: 'left' | 'right';
  phase: number;
  age: number;
  maxAge: number;
  colorPrimary: string;
  colorAccent: string;
}

export interface OverworldImmersionState {
  mapKey: string;
  particles: AmbientParticle[];
  critters: AmbientCritter[];
  particleSpawnAccum: number;
  critterSpawnAccum: number;
  rngState: number;
}

export interface StepImmersionOptions {
  mapGrid: MapTileCell[][];
  fogGrid: number[][];
  mapKey: string;
  heroFx: number;
  heroFy: number;
  heroBiome: BiomeId;
  isNight: boolean;
  isTownMap: boolean;
  isPaleBastion: boolean;
  isAstralSpire: boolean;
  vfxQuality: VfxQuality;
  dt: number;
  /** Viewport radius in tiles around hero to spawn particles/critters */
  viewSpanX: number;
  viewSpanY: number;
}

const ARCTIC_BIOMES = new Set<BiomeId>(['scandinavia', 'greenland', 'iceland']);
const VOLCANIC_BIOMES = new Set<BiomeId>(['iceland']);
const ARID_BIOMES = new Set<BiomeId>(['mediterranean', 'africa', 'australia']);
const FOREST_BIOMES = new Set<BiomeId>([
  'uk',
  'europe',
  'eastern_europe',
  'north_america',
  'south_america',
  'asia',
]);

const BIRD_STARTLE_RADIUS_TILES = 2.8;

export function createOverworldImmersionState(): OverworldImmersionState {
  return {
    mapKey: '',
    particles: [],
    critters: [],
    particleSpawnAccum: 0,
    critterSpawnAccum: 0,
    rngState: 0x51a7f31b,
  };
}

export function resetOverworldImmersionState(state: OverworldImmersionState): void {
  state.particles.length = 0;
  state.critters.length = 0;
  state.particleSpawnAccum = 0;
  state.critterSpawnAccum = 0;
}

function nextRand(state: OverworldImmersionState): number {
  // Fast deterministic xorshift32
  let x = state.rngState | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x || 0x13579bdf;
  return ((x >>> 0) % 100000) / 100000;
}

/**
 * Resolves the primary ambient particle kind for a biome, tile, and time of day.
 */
export function resolveBiomeAmbientKind(
  biome: BiomeId,
  tile: TileType | undefined,
  isNight: boolean,
  isPaleBastion: boolean,
  isAstralSpire: boolean,
  randVal: number
): AmbientParticleKind {
  if (isPaleBastion || tile === 'gates_tartarus' || tile === 'pale_bastion') {
    return 'ember';
  }
  if (isAstralSpire) {
    return 'firefly';
  }
  if (VOLCANIC_BIOMES.has(biome)) {
    // Iceland blends crisp arctic snow flurries with volcanic embers
    return randVal < 0.45 ? 'ember' : 'snow';
  }
  if (ARCTIC_BIOMES.has(biome) || tile === 'tundra') {
    return 'snow';
  }
  if (isNight) {
    // At dusk/night, drifting fireflies dominate temperate/lush & coastal zones
    if (ARID_BIOMES.has(biome) && randVal < 0.35) return 'ember';
    return 'firefly';
  }
  if (biome === 'japan' || tile === 'cherry_grove') {
    return 'petal';
  }
  if (
    FOREST_BIOMES.has(biome) ||
    tile === 'pine' ||
    tile === 'jungle' ||
    tile === 'dense_forest'
  ) {
    return 'leaf';
  }
  if (ARID_BIOMES.has(biome) || tile === 'sand' || tile === 'red_outback') {
    return randVal < 0.32 ? 'ember' : 'sand_mote';
  }
  return 'leaf';
}

function createBiomeParticle(
  state: OverworldImmersionState,
  fx: number,
  fy: number,
  kind: AmbientParticleKind,
  biome: BiomeId
): AmbientParticle {
  const r1 = nextRand(state);
  const r2 = nextRand(state);
  const phase = r1 * Math.PI * 2;

  switch (kind) {
    case 'firefly':
      return {
        kind,
        fx,
        fy,
        vx: (r1 - 0.5) * 0.45,
        vy: -0.18 - r2 * 0.22,
        phase,
        age: 0,
        maxAge: 3.4 + r2 * 2.4,
        size: r1 > 0.65 ? 2 : 1.5,
        color: r1 > 0.5 ? '#FEF08A' : '#BEF264',
        glowColor: 'rgba(250, 204, 21, 0.35)',
      };
    case 'snow':
      return {
        kind,
        fx,
        fy,
        vx: 0.45 + r1 * 0.65,
        vy: 0.7 + r2 * 0.65,
        phase,
        age: 0,
        maxAge: 3.2 + r2 * 2.0,
        size: r1 > 0.6 ? 2 : 1.5,
        color: r1 > 0.35 ? '#F8FAFC' : '#BAE6FD',
      };
    case 'ember':
      return {
        kind,
        fx,
        fy,
        vx: (r1 - 0.35) * 0.65,
        vy: -(0.75 + r2 * 0.85),
        phase,
        age: 0,
        maxAge: 1.9 + r2 * 1.4,
        size: r1 > 0.65 ? 2 : 1.5,
        color: r1 > 0.55 ? '#FDE047' : r1 > 0.25 ? '#FB923C' : '#F87171',
        glowColor: 'rgba(249, 115, 22, 0.32)',
      };
    case 'petal':
      return {
        kind,
        fx,
        fy,
        vx: 0.55 + r1 * 0.55,
        vy: 0.35 + r2 * 0.35,
        phase,
        age: 0,
        maxAge: 3.4 + r2 * 1.8,
        size: 2,
        color: r1 > 0.45 ? '#FBCFE8' : '#FDA4AF',
      };
    case 'sand_mote':
      return {
        kind,
        fx,
        fy,
        vx: 0.9 + r1 * 0.9,
        vy: (r2 - 0.5) * 0.25,
        phase,
        age: 0,
        maxAge: 2.2 + r2 * 1.4,
        size: 1.5,
        color: biome === 'australia' ? '#E2906C' : '#F3D09A',
      };
    case 'leaf':
    default: {
      const autumn = biome === 'europe' || biome === 'eastern_europe' || biome === 'north_america';
      const leafPalette = autumn
        ? ['#F59E0B', '#D97706', '#84CC16']
        : ['#4ADE80', '#22C55E', '#86EFAC'];
      return {
        kind: 'leaf',
        fx,
        fy,
        vx: 0.5 + r1 * 0.7,
        vy: 0.3 + r2 * 0.4,
        phase,
        age: 0,
        maxAge: 3.2 + r2 * 2.0,
        size: 2,
        color: leafPalette[Math.floor(r1 * leafPalette.length) % leafPalette.length],
      };
    }
  }
}

function isCritterFriendlyTile(tile?: TileType): boolean {
  return (
    tile === 'meadow' ||
    tile === 'prairie' ||
    tile === 'pine' ||
    tile === 'cherry_grove' ||
    tile === 'savanna' ||
    tile === 'jungle' ||
    tile === 'road' ||
    tile === 'forum' ||
    tile === 'reed'
  );
}

/**
 * Advances lightweight ambient particles & wildlife critters (butterflies and startle-flight birds).
 */
export function stepOverworldImmersion(
  state: OverworldImmersionState,
  opts: StepImmersionOptions
): void {
  const {
    mapGrid,
    fogGrid,
    mapKey,
    heroFx,
    heroFy,
    heroBiome,
    isNight,
    isTownMap,
    isPaleBastion,
    isAstralSpire,
    vfxQuality,
    viewSpanX,
    viewSpanY,
  } = opts;
  const dt = Math.max(0, Math.min(0.1, opts.dt));

  if (state.mapKey !== mapKey) {
    state.mapKey = mapKey;
    resetOverworldImmersionState(state);
  }

  const rows = mapGrid.length;
  const cols = mapGrid[0]?.length ?? 0;
  const maxParticles = vfxQuality === 'high' ? 28 : vfxQuality === 'balanced' ? 14 : 0;
  const maxCritters =
    isPaleBastion || isAstralSpire
      ? 0
      : vfxQuality === 'high'
        ? 9
        : vfxQuality === 'balanced'
          ? 5
          : 0;

  // 1. Update existing ambient particles
  const spanX = Math.max(8, Math.min(26, viewSpanX));
  const spanY = Math.max(6, Math.min(18, viewSpanY));
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age += dt;
    if (
      p.age >= p.maxAge ||
      Math.abs(p.fx - heroFx) > spanX + 4 ||
      Math.abs(p.fy - heroFy) > spanY + 4
    ) {
      state.particles.splice(i, 1);
      continue;
    }
    const sway = Math.sin(p.age * 2.6 + p.phase);
    if (p.kind === 'firefly') {
      p.fx += (p.vx + sway * 0.35) * dt;
      p.fy += (p.vy + Math.cos(p.age * 2.1 + p.phase) * 0.28) * dt;
    } else if (p.kind === 'leaf' || p.kind === 'petal') {
      p.fx += (p.vx + sway * 0.32) * dt;
      p.fy += (p.vy + Math.abs(sway) * 0.2) * dt;
    } else if (p.kind === 'snow') {
      p.fx += (p.vx + sway * 0.25) * dt;
      p.fy += p.vy * dt;
    } else {
      p.fx += (p.vx + sway * 0.22) * dt;
      p.fy += p.vy * dt;
    }
  }

  // Spawn new ambient particles cleanly within visible explored tiles
  if (maxParticles > 0 && state.particles.length < maxParticles) {
    state.particleSpawnAccum += dt;
    const spawnInterval = vfxQuality === 'high' ? 0.14 : 0.26;
    let spawns = 0;
    while (
      state.particleSpawnAccum >= spawnInterval &&
      state.particles.length < maxParticles &&
      spawns < 3
    ) {
      state.particleSpawnAccum -= spawnInterval;
      spawns++;
      const rx = heroFx + (nextRand(state) - 0.5) * spanX * 1.8;
      const ry = heroFy + (nextRand(state) - 0.5) * spanY * 1.8;
      const tx = Math.floor(rx);
      const ty = Math.floor(ry);
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) continue;
      if ((fogGrid[ty]?.[tx] ?? 0) === 0) continue;
      const cell = mapGrid[ty][tx];
      const kind = resolveBiomeAmbientKind(
        cell?.biome ?? heroBiome,
        cell?.tile,
        isNight,
        isPaleBastion,
        isAstralSpire,
        nextRand(state)
      );
      state.particles.push(createBiomeParticle(state, rx, ry, kind, cell?.biome ?? heroBiome));
    }
  }

  // 2. Update wildlife critters (butterflies + birds that take off when hero approaches)
  for (let i = state.critters.length - 1; i >= 0; i--) {
    const c = state.critters[i];
    c.age += dt;

    if (c.kind === 'butterfly') {
      if (
        c.age >= c.maxAge ||
        isNight ||
        Math.abs(c.fx - heroFx) > spanX + 3 ||
        Math.abs(c.fy - heroFy) > spanY + 3
      ) {
        state.critters.splice(i, 1);
        continue;
      }
      const turnX = Math.sin(c.age * 2.2 + c.phase) * 0.85;
      const turnY = Math.cos(c.age * 1.7 + c.phase) * 0.65;
      c.fx += (c.vx + turnX * 0.55) * dt;
      c.fy += (c.vy + turnY * 0.55) * dt;
      c.alt = 4.5 + Math.sin(c.age * 6.5 + c.phase) * 2.0;
      if (c.vx + turnX * 0.55 < -0.05) c.facing = 'left';
      else if (c.vx + turnX * 0.55 > 0.05) c.facing = 'right';
    } else {
      // Bird critter
      if (c.state === 'perched') {
        const distToHero = Math.hypot(c.fx - heroFx, c.fy - heroFy);
        if (distToHero < BIRD_STARTLE_RADIUS_TILES) {
          // Startled! Take off away from hero!
          c.state = 'flying';
          const awayX = c.fx - heroFx;
          const awayY = c.fy - heroFy;
          const len = Math.max(0.01, Math.hypot(awayX, awayY));
          const speed = 3.8 + nextRand(state) * 1.4;
          c.vx = (awayX / len) * speed + (nextRand(state) - 0.5) * 1.1;
          c.vy = (awayY / len) * speed - 1.4;
          c.facing = c.vx < 0 ? 'left' : 'right';
          c.age = 0;
          c.maxAge = 3.0;
        } else if (
          c.age >= c.maxAge ||
          Math.abs(c.fx - heroFx) > spanX + 5 ||
          Math.abs(c.fy - heroFy) > spanY + 5
        ) {
          state.critters.splice(i, 1);
        } else {
          // Subtle idle perched hop every few seconds
          const hopWave = Math.sin(c.age * 3.1 + c.phase);
          c.alt = hopWave > 0.86 ? (hopWave - 0.86) * 18 : 0;
        }
      } else {
        // Flying away smoothly & climbing altitude
        c.fx += c.vx * dt;
        c.fy += c.vy * dt;
        c.alt += (14 + c.age * 16) * dt;
        if (c.age >= c.maxAge || c.alt > 68) {
          state.critters.splice(i, 1);
        }
      }
    }
  }

  // Spawn new wildlife critters on visible, critter-friendly tiles
  if (maxCritters > 0 && state.critters.length < maxCritters) {
    state.critterSpawnAccum += dt;
    const critterInterval = 0.65;
    if (state.critterSpawnAccum >= critterInterval) {
      state.critterSpawnAccum = 0;
      const angle = nextRand(state) * Math.PI * 2;
      const dist = 3.6 + nextRand(state) * Math.min(9.5, spanX * 0.72);
      const cx = heroFx + Math.cos(angle) * dist;
      const cy = heroFy + Math.sin(angle) * dist;
      const tx = Math.floor(cx);
      const ty = Math.floor(cy);
      if (tx >= 0 && ty >= 0 && tx < cols && ty < rows && (fogGrid[ty]?.[tx] ?? 0) > 0) {
        const cell = mapGrid[ty][tx];
        if (cell && isCritterFriendlyTile(cell.tile) && !isTownMap) {
          const isArctic = ARCTIC_BIOMES.has(cell.biome);
          const spawnButterfly = !isNight && !isArctic && nextRand(state) < 0.48;
          if (spawnButterfly) {
            const bColors: Array<[string, string]> = [
              ['#FB923C', '#FEF08A'],
              ['#38BDF8', '#E0F2FE'],
              ['#FDE047', '#FEF9C3'],
              ['#E879F9', '#F5D0FE'],
            ];
            const [pCol, aCol] = bColors[Math.floor(nextRand(state) * bColors.length) % bColors.length];
            state.critters.push({
              kind: 'butterfly',
              fx: cx,
              fy: cy,
              alt: 4,
              vx: (nextRand(state) - 0.5) * 0.55,
              vy: (nextRand(state) - 0.5) * 0.45,
              state: 'flutter',
              facing: nextRand(state) < 0.5 ? 'left' : 'right',
              phase: nextRand(state) * Math.PI * 2,
              age: 0,
              maxAge: 7 + nextRand(state) * 5,
              colorPrimary: pCol,
              colorAccent: aCol,
            });
          } else {
            const birdPalettes: Array<[string, string]> = isArctic
              ? [
                  ['#E2E8F0', '#94A3B8'],
                  ['#CBD5E1', '#38BDF8'],
                ]
              : [
                  ['#92400E', '#F97316'], // Robin
                  ['#334155', '#94A3B8'], // Starling / Sparrow
                  ['#1E3A8A', '#60A5FA'], // Bluejay
                ];
            const [pCol, aCol] =
              birdPalettes[Math.floor(nextRand(state) * birdPalettes.length) % birdPalettes.length];
            state.critters.push({
              kind: 'bird',
              fx: cx,
              fy: cy,
              alt: 0,
              vx: 0,
              vy: 0,
              state: 'perched',
              facing: nextRand(state) < 0.5 ? 'left' : 'right',
              phase: nextRand(state) * Math.PI * 2,
              age: 0,
              maxAge: 14 + nextRand(state) * 8,
              colorPrimary: pCol,
              colorAccent: aCol,
            });
          }
        }
      }
    }
  }
}

/**
 * Draws crisp 64-bit shoreline water ripples along edges where water meets land.
 */
export function drawShorelineRipples(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  tilePx: number,
  landN: boolean,
  landS: boolean,
  landW: boolean,
  landE: boolean,
  nowMs: number,
  seed: number,
  isAtlantis: boolean,
  reducedMotion: boolean
): void {
  if (!landN && !landS && !landW && !landE) return;
  const wave = reducedMotion ? 0.5 : (Math.sin(nowMs / 620 + seed * 6.28) + 1) * 0.5;
  const inset = Math.round(1 + wave * 2.2);
  const alpha = 0.22 + (1 - wave) * 0.24;
  ctx.fillStyle = isAtlantis
    ? `rgba(94, 234, 212, ${alpha.toFixed(2)})`
    : `rgba(224, 242, 254, ${alpha.toFixed(2)})`;

  const len = Math.max(4, Math.round(tilePx * 0.54));
  const offset = Math.round((tilePx - len) * 0.5);
  if (landN) ctx.fillRect(Math.round(px + offset), Math.round(py + inset), len, 1);
  if (landS) ctx.fillRect(Math.round(px + offset), Math.round(py + tilePx - inset - 1), len, 1);
  if (landW) ctx.fillRect(Math.round(px + inset), Math.round(py + offset), 1, len);
  if (landE) ctx.fillRect(Math.round(px + tilePx - inset - 1), Math.round(py + offset), 1, len);
}

/**
 * Draws subtle 64-bit swaying grass tufts on meadow/prairie/savanna/reed tiles.
 */
export function drawSwayingGrassTuft(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tileX: number,
  tileY: number,
  tile: TileType,
  nowMs: number,
  reducedMotion: boolean
): void {
  const sway = reducedMotion ? 0 : Math.round(Math.sin(nowMs / 480 + tileX * 0.72 + tileY * 0.41));
  const baseCol =
    tile === 'savanna'
      ? '#A18A44'
      : tile === 'prairie' || tile === 'reed'
        ? '#728B44'
        : '#4E8A52';
  const tipCol =
    tile === 'savanna'
      ? '#D4BA6A'
      : tile === 'prairie' || tile === 'reed'
        ? '#9EBA60'
        : '#74B876';

  const bx = Math.round(cx);
  const by = Math.round(cy);
  // Base shadow root
  ctx.fillStyle = 'rgba(15, 23, 18, 0.26)';
  ctx.fillRect(bx - 2, by, 5, 1);
  // 3 blades swaying in unison
  ctx.fillStyle = baseCol;
  ctx.fillRect(bx - 2, by - 2, 1, 2);
  ctx.fillRect(bx, by - 3, 1, 3);
  ctx.fillRect(bx + 2, by - 2, 1, 2);
  ctx.fillStyle = tipCol;
  ctx.fillRect(bx - 2 + sway, by - 3, 1, 1);
  ctx.fillRect(bx + sway, by - 4, 1, 1);
  ctx.fillRect(bx + 2 + sway, by - 3, 1, 1);
}

/**
 * Draws a 64-bit wrought-iron lantern/torch post outside towns and shrines,
 * flickering warmly with pixel flame & soft light pool at dusk/night.
 */
export function drawTownOrShrineLantern(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  isNight: boolean,
  isShrine: boolean,
  nowMs: number,
  seed: number,
  reducedMotion: boolean
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const flicker = reducedMotion
    ? 0.92
    : 0.84 + 0.16 * Math.sin(nowMs / 95 + seed * 19.3) * Math.cos(nowMs / 155 + seed * 7.1);

  // Nighttime warm glow pool beneath/around torch (zero gradient allocation per frame)
  if (isNight) {
    const glowR = (isShrine ? 14 : 16) * (0.94 + (flicker - 0.84) * 0.5);
    ctx.fillStyle = isShrine
      ? `rgba(56, 189, 248, ${(0.12 * flicker).toFixed(2)})`
      : `rgba(249, 115, 22, ${(0.14 * flicker).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y - 5, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isShrine
      ? `rgba(125, 211, 252, ${(0.24 * flicker).toFixed(2)})`
      : `rgba(254, 240, 138, ${(0.26 * flicker).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y - 5, glowR * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Post shadow + dark iron/timber pole
  ctx.fillStyle = 'rgba(8, 12, 18, 0.42)';
  ctx.fillRect(x - 1, y, 3, 1);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(x - 1, y - 6, 2, 6);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x, y - 6, 1, 5);
  // Brazier cradle cap
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x - 2, y - 7, 4, 2);

  // Flame / Lantern core (bright & flickering at night, subtle ember in daylight)
  if (isNight) {
    const sway = reducedMotion ? 0 : Math.round(Math.sin(nowMs / 110 + seed * 11));
    ctx.fillStyle = isShrine ? '#38BDF8' : '#F97316';
    ctx.fillRect(x - 1, y - 9, 2, 2);
    ctx.fillStyle = isShrine ? '#E0F2FE' : '#FEF08A';
    ctx.fillRect(x + (sway > 0 ? 0 : -1), y - 10, 1, 2);
  } else {
    ctx.fillStyle = isShrine ? 'rgba(125, 211, 252, 0.55)' : 'rgba(251, 146, 60, 0.55)';
    ctx.fillRect(x - 1, y - 8, 2, 1);
  }
}

/**
 * Renders active ambient biome particles & wildlife critters onto the lightweight canvas overlay.
 */
export function renderOverworldImmersionOverlay(
  ctx: CanvasRenderingContext2D,
  state: OverworldImmersionState,
  fogGrid: number[][],
  getWorldPos: (fx: number, fy: number) => { x: number; y: number },
  camX: number,
  camY: number,
  zoom: number,
  viewW: number,
  viewH: number,
  nowMs: number
): void {
  if (state.particles.length === 0 && state.critters.length === 0) return;

  ctx.save();
  ctx.scale(zoom, zoom);
  const effW = viewW / zoom;
  const effH = viewH / zoom;

  // 1. Render wildlife critters (butterflies & birds)
  for (const c of state.critters) {
    const tx = Math.floor(c.fx);
    const ty = Math.floor(c.fy);
    if ((fogGrid[ty]?.[tx] ?? 0) === 0) continue;

    const wPos = getWorldPos(c.fx, c.fy);
    const sx = wPos.x - camX;
    const sy = wPos.y - camY;
    if (sx < -24 || sx > effW + 24 || sy < -36 || sy > effH + 24) continue;

    if (c.kind === 'butterfly') {
      const wingOpen = Math.floor(nowMs / 115 + c.phase * 3) % 2 === 0;
      const by = Math.round(sy - c.alt);
      const bx = Math.round(sx);
      // Soft ground shadow
      ctx.fillStyle = 'rgba(10, 15, 22, 0.22)';
      ctx.fillRect(bx - 1, Math.round(sy + 1), 2, 1);
      // 64-bit butterfly wings
      ctx.fillStyle = c.colorPrimary;
      if (wingOpen) {
        ctx.fillRect(bx - 2, by - 1, 2, 2);
        ctx.fillRect(bx + 1, by - 1, 2, 2);
        ctx.fillStyle = c.colorAccent;
        ctx.fillRect(bx - 2, by - 1, 1, 1);
        ctx.fillRect(bx + 2, by - 1, 1, 1);
      } else {
        ctx.fillRect(bx - 1, by - 2, 1, 2);
        ctx.fillRect(bx + 1, by - 2, 1, 2);
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(bx, by - 1, 1, 2);
    } else {
      // Bird critter (perched or flying off!)
      const bx = Math.round(sx);
      const by = Math.round(sy - c.alt);
      const shadowAlpha = Math.max(0.05, 0.34 - c.alt * 0.006);
      ctx.fillStyle = `rgba(10, 15, 22, ${shadowAlpha.toFixed(2)})`;
      ctx.fillRect(bx - 2, Math.round(sy + 1), 4, 1);

      if (c.state === 'flying') {
        const wingUp = Math.floor(nowMs / 85 + c.phase * 4) % 2 === 0;
        const fadeOut = c.age > c.maxAge * 0.72 ? Math.max(0, 1 - (c.age - c.maxAge * 0.72) / (c.maxAge * 0.28)) : 1;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = c.colorPrimary;
        ctx.fillRect(bx - 1, by, 3, 2);
        ctx.fillStyle = c.colorAccent;
        if (wingUp) {
          ctx.fillRect(bx - 3, by - 2, 2, 2);
          ctx.fillRect(bx + 2, by - 2, 2, 2);
        } else {
          ctx.fillRect(bx - 3, by + 1, 2, 2);
          ctx.fillRect(bx + 2, by + 1, 2, 2);
        }
        ctx.restore();
      } else {
        // Tiny perched songbird with accent breast & beak
        const dir = c.facing === 'left' ? -1 : 1;
        ctx.fillStyle = c.colorPrimary;
        ctx.fillRect(bx - 1, by - 2, 3, 2);
        ctx.fillRect(bx + (dir > 0 ? 1 : -2), by - 3, 2, 2);
        ctx.fillStyle = c.colorAccent;
        ctx.fillRect(bx, by - 1, 2, 1);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(bx + (dir > 0 ? 3 : -3), by - 3, 1, 1);
      }
    }
  }

  // 2. Render biome-specific ambient particles
  for (const p of state.particles) {
    const tx = Math.floor(p.fx);
    const ty = Math.floor(p.fy);
    if ((fogGrid[ty]?.[tx] ?? 0) === 0) continue;

    const wPos = getWorldPos(p.fx, p.fy);
    const sx = wPos.x - camX;
    const sy = wPos.y - camY;
    if (sx < -16 || sx > effW + 16 || sy < -16 || sy > effH + 16) continue;

    const fadeIn = Math.min(1, p.age / 0.45);
    const fadeOut = Math.min(1, Math.max(0, (p.maxAge - p.age) / 0.65));
    let alpha = fadeIn * fadeOut;

    if (p.kind === 'firefly') {
      const pulse = 0.35 + 0.65 * ((Math.sin(nowMs / 290 + p.phase) + 1) * 0.5);
      alpha *= pulse;
      if (p.glowColor) {
        ctx.fillStyle = p.glowColor;
        ctx.globalAlpha = alpha * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'ember' && p.glowColor) {
      ctx.fillStyle = p.glowColor;
      ctx.globalAlpha = alpha * 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = Math.max(0, Math.min(0.92, alpha * 0.85));
    ctx.fillStyle = p.color;
    const sz = Math.max(1, Math.round(p.size));
    ctx.fillRect(Math.round(sx - sz * 0.5), Math.round(sy - sz * 0.5), sz, sz);
  }

  ctx.restore();
}
