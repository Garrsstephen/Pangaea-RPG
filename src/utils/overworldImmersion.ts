import type { BiomeId, MapTileCell, TileType } from '../data/worldData';
import type { VfxQuality } from './performanceSettings';
import type { Direction4 } from './sprites/directionalSprite';
import { getHdEnvCanvas } from './sprites/hdEnvironmentSprites';

export type AmbientParticleKind =
  | 'firefly'
  | 'leaf'
  | 'petal'
  | 'snow'
  | 'ember'
  | 'sand_mote'
  | 'dust_mote'
  | 'astral_spark';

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
  isThemedZone?: boolean;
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
  randVal: number,
  isThemedZone = false
): AmbientParticleKind {
  if (isPaleBastion || tile === 'gates_tartarus' || tile === 'pale_bastion') {
    return randVal < 0.55 ? 'ember' : 'dust_mote';
  }
  if (isAstralSpire) {
    return randVal < 0.60 ? 'astral_spark' : randVal < 0.85 ? 'dust_mote' : 'firefly';
  }
  if (VOLCANIC_BIOMES.has(biome)) {
    return randVal < 0.42 ? 'ember' : randVal < 0.72 ? 'dust_mote' : 'snow';
  }
  if (ARCTIC_BIOMES.has(biome) || tile === 'tundra') {
    return randVal < 0.72 ? 'snow' : 'dust_mote';
  }
  if (isThemedZone && randVal > 0.54) {
    // Drifting sunlit/torchlit dust motes & mist wisps give PoE2 dungeon corridors atmospheric depth
    if (biome === 'eastern_europe') return randVal > 0.82 ? 'ember' : 'dust_mote';
    return 'dust_mote';
  }
  // Subtle ambient dust motes catch atmospheric light across all exploration maps
  if (randVal < 0.30) {
    return 'dust_mote';
  }
  if (isNight) {
    if (ARID_BIOMES.has(biome) && randVal < 0.48) return 'ember';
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
    return randVal < 0.45 ? 'ember' : 'sand_mote';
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
        vx: (r1 - 0.5) * 0.42,
        vy: -0.16 - r2 * 0.2,
        phase,
        age: 0,
        maxAge: 3.4 + r2 * 2.4,
        size: r1 > 0.65 ? 1.8 : 1.3,
        color: r1 > 0.5 ? '#D6C68E' : '#94A3B8',
        glowColor: 'rgba(180, 160, 108, 0.24)',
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
        size: r1 > 0.6 ? 1.8 : 1.4,
        color: r1 > 0.35 ? '#CBD5E1' : '#94A3B8',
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
        size: r1 > 0.65 ? 2 : 1.4,
        color: r1 > 0.55 ? '#D97706' : r1 > 0.25 ? '#9A3412' : '#78716C',
        glowColor: 'rgba(194, 65, 12, 0.26)',
      };
    case 'petal':
      return {
        kind,
        fx,
        fy,
        vx: 0.52 + r1 * 0.5,
        vy: 0.34 + r2 * 0.34,
        phase,
        age: 0,
        maxAge: 3.4 + r2 * 1.8,
        size: 1.8,
        color: r1 > 0.55 ? '#B88999' : r1 > 0.25 ? '#94A3B8' : '#78716C',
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
        size: 1.4,
        color: biome === 'australia' ? '#9C6248' : '#B89C74',
      };
    case 'dust_mote':
      return {
        kind,
        fx,
        fy,
        vx: (r1 - 0.5) * 0.32,
        vy: -0.14 - r2 * 0.16,
        phase,
        age: 0,
        maxAge: 3.8 + r2 * 2.6,
        size: r1 > 0.6 ? 1.65 : 1.15,
        color:
          biome === 'eastern_europe'
            ? '#CBD5E1'
            : r1 > 0.55
              ? '#E7D8B6'
              : '#B8B4AC',
        glowColor: r1 > 0.55 ? 'rgba(246, 224, 179, 0.24)' : 'rgba(148, 163, 184, 0.20)',
      };
    case 'astral_spark':
      return {
        kind,
        fx,
        fy,
        vx: (r1 - 0.5) * 0.42,
        vy: -0.32 - r2 * 0.28,
        phase,
        age: 0,
        maxAge: 2.8 + r2 * 2.0,
        size: r1 > 0.55 ? 2 : 1.5,
        color: r1 > 0.5 ? '#D8B4FE' : '#7DD3FC',
        glowColor: r1 > 0.5 ? 'rgba(168, 85, 247, 0.34)' : 'rgba(56, 189, 248, 0.30)',
      };
    case 'leaf':
    default: {
      // Drifting dead leaves, soot ash & blighted spores instead of cheerful neon foliage
      const leafPalette =
        biome === 'eastern_europe' || biome === 'uk' || biome === 'europe'
          ? ['#78350F', '#57534E', '#6B5B35', '#94A3B8']
          : ['#6B5B35', '#525E3A', '#78350F', '#57534E'];
      return {
        kind: 'leaf',
        fx,
        fy,
        vx: 0.5 + r1 * 0.7,
        vy: 0.3 + r2 * 0.4,
        phase,
        age: 0,
        maxAge: 3.2 + r2 * 2.0,
        size: 1.8,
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
        nextRand(state),
        Boolean(opts.isThemedZone)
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
          const spawnDuskMoth = !isArctic && nextRand(state) < 0.34;
          if (spawnDuskMoth) {
            const mothColors: Array<[string, string]> = [
              ['#78716C', '#A8A29E'],
              ['#6B5B45', '#9E8C6E'],
              ['#475569', '#94A3B8'],
              ['#52414C', '#9E8795'],
            ];
            const [pCol, aCol] = mothColors[Math.floor(nextRand(state) * mothColors.length) % mothColors.length];
            state.critters.push({
              kind: 'butterfly',
              fx: cx,
              fy: cy,
              alt: 4,
              vx: (nextRand(state) - 0.5) * 0.5,
              vy: (nextRand(state) - 0.5) * 0.4,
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
                  ['#94A3B8', '#64748B'],
                  ['#475569', '#94A3B8'],
                ]
              : [
                  ['#1E222B', '#475569'], // Carrion Crow / Raven
                  ['#3F3F46', '#71717A'], // Ash Sparrow
                  ['#574234', '#8A6748'], // Moor Thrush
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
      ? '#665432'
      : tile === 'prairie' || tile === 'reed'
        ? '#485636'
        : '#3B4C32';
  const tipCol =
    tile === 'savanna'
      ? '#8B7446'
      : tile === 'prairie' || tile === 'reed'
        ? '#68774C'
        : '#5B6E47';

  const bx = Math.round(cx);
  const by = Math.round(cy);
  // Crisp dark-ink outline around 3-blade mossy grass tuft
  ctx.fillStyle = '#111310';
  ctx.fillRect(bx - 3, by - 3, 2, 4);
  ctx.fillRect(bx - 1, by - 4, 3, 5);
  ctx.fillRect(bx + 2, by - 3, 2, 4);
  // 3 desaturated dark-fantasy moss blades swaying gently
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
  reducedMotion: boolean,
  uprightScaleY = 1
): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY);
  const flicker = reducedMotion
    ? 0.93
    : 0.9 + 0.06 * Math.sin(nowMs / 360 + seed * 19.3) * Math.cos(nowMs / 540 + seed * 7.1);

  // Warm torch / cool shrine pool of light on the tilted ground plane (visible in dungeons & dramatically richer at night)
  const lightIntensity = isNight ? 1.0 : 0.48;
  const glowR = (isShrine ? 18 : 20) * (0.96 + (flicker - 0.9) * 0.4);
  ctx.fillStyle = isShrine
    ? `rgba(56, 189, 248, ${(0.14 * flicker * lightIntensity).toFixed(3)})`
    : `rgba(249, 115, 22, ${(0.16 * flicker * lightIntensity).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y - 3, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isShrine
    ? `rgba(125, 211, 252, ${(0.24 * flicker * lightIntensity).toFixed(3)})`
    : `rgba(254, 240, 138, ${(0.24 * flicker * lightIntensity).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y - 3, glowR * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Soft grounded contact shadow
  ctx.save();
  ctx.translate(x + 1, y + 0.5);
  ctx.scale(1, 2.2 / 5.4);
  const lanternShadow = ctx.createRadialGradient(0, 0, 0.8, 0, 0, 5.4);
  lanternShadow.addColorStop(0, 'rgba(6, 10, 18, 0.46)');
  lanternShadow.addColorStop(0.6, 'rgba(6, 10, 18, 0.2)');
  lanternShadow.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctx.fillStyle = lanternShadow;
  ctx.beginPath();
  ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const brazierCanvas = getHdEnvCanvas(isShrine ? 'prop_astral_brazier' : 'prop_dungeon_brazier');
  if (brazierCanvas) {
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.scale(1, uprightScaleY);
    const sz = 14;
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevQuality = ctx.imageSmoothingQuality;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(brazierCanvas, -sz / 2, -sz, sz, sz);
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.imageSmoothingQuality = prevQuality;
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, uprightScaleY);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-1, -6, 2, 6);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -6, 1, 5);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-2, -7, 4, 2);

  if (isNight) {
    const sway = reducedMotion ? 0 : Math.round(Math.sin(nowMs / 280 + seed * 11));
    ctx.fillStyle = isShrine ? '#38BDF8' : '#F97316';
    ctx.fillRect(-1, -9, 2, 2);
    ctx.fillStyle = isShrine ? '#E0F2FE' : '#FEF08A';
    ctx.fillRect(sway > 0 ? 0 : -1, -10, 1, 2);
  } else {
    ctx.fillStyle = isShrine ? 'rgba(125, 211, 252, 0.72)' : 'rgba(251, 146, 60, 0.72)';
    ctx.fillRect(-1, -8, 2, 1);
  }
  ctx.restore();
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
  nowMs: number,
  tiltY = 1,
  reducedMotion = false
): void {
  if (state.particles.length === 0 && state.critters.length === 0) return;

  ctx.save();
  ctx.scale(zoom, zoom * tiltY);
  const effW = viewW / zoom;
  const effH = viewH / (zoom * tiltY);

  // 1. Render wildlife critters (butterflies & birds)
  for (const c of state.critters) {
    const tx = Math.floor(c.fx);
    const ty = Math.floor(c.fy);
    if ((fogGrid[ty]?.[tx] ?? 0) === 0) continue;

    const wPos = getWorldPos(c.fx, c.fy);
    const sx = wPos.x - camX;
    const sy = wPos.y - camY;
    if (sx < -16 || sx > effW + 16 || sy < -24 || sy > effH + 16) continue;

    if (c.kind === 'butterfly') {
      const wingOpen = reducedMotion ? true : Math.floor(nowMs / 160 + c.phase * 3) % 2 === 0;
      const by = Math.round(sy - c.alt);
      const bx = Math.round(sx);
      ctx.fillStyle = 'rgba(10, 15, 22, 0.22)';
      ctx.fillRect(bx - 1, Math.round(sy + 1), 2, 1);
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
      const bx = Math.round(sx);
      const by = Math.round(sy - c.alt);
      const shadowAlpha = Math.max(0.05, 0.34 - c.alt * 0.006);
      ctx.fillStyle = `rgba(10, 15, 22, ${shadowAlpha.toFixed(2)})`;
      ctx.fillRect(bx - 2, Math.round(sy + 1), 4, 1);

      if (c.state === 'flying') {
        const wingUp = Math.floor(nowMs / 85 + c.phase * 4) % 2 === 0;
        const fadeOut =
          c.age > c.maxAge * 0.72
            ? Math.max(0, 1 - (c.age - c.maxAge * 0.72) / (c.maxAge * 0.28))
            : 1;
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
        ctx.globalAlpha = 1;
      } else {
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

  // 2. Render biome-specific ambient particles (strict viewport culling + soft HD-2D circular bokeh & dust motes)
  for (const p of state.particles) {
    const tx = Math.floor(p.fx);
    const ty = Math.floor(p.fy);
    if ((fogGrid[ty]?.[tx] ?? 0) === 0) continue;

    const wPos = getWorldPos(p.fx, p.fy);
    const sx = wPos.x - camX;
    const sy = wPos.y - camY;
    if (sx < -8 || sx > effW + 8 || sy < -8 || sy > effH + 8) continue;

    const fadeIn = Math.min(1, p.age / 0.45);
    const fadeOut = Math.min(1, Math.max(0, (p.maxAge - p.age) / 0.65));
    let alpha = fadeIn * fadeOut;

    if (p.kind === 'firefly' || p.kind === 'astral_spark') {
      const pulse = reducedMotion
        ? 0.72
        : 0.56 + 0.36 * ((Math.sin(nowMs / 560 + p.phase) + 1) * 0.5);
      alpha *= pulse;
      if (p.glowColor) {
        const haloR = p.size * 2.4;
        const grad = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, haloR);
        grad.addColorStop(0, p.glowColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = alpha * (reducedMotion ? 0.65 : 0.78);
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, Math.min(0.88, alpha * 0.8));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.65, p.size * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember' || p.kind === 'dust_mote') {
      if (p.glowColor) {
        const haloR = p.size * (p.kind === 'dust_mote' ? 2.1 : 2.2);
        const grad = ctx.createRadialGradient(sx, sy, 0.15, sx, sy, haloR);
        grad.addColorStop(0, p.glowColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = alpha * (p.kind === 'dust_mote' ? 0.68 : 0.78);
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, Math.min(0.88, alpha * (p.kind === 'dust_mote' ? 0.65 : 0.85)));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.55, p.size * 0.48), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = Math.max(0, Math.min(0.88, alpha * 0.82));
      ctx.fillStyle = p.color;
      const sz = Math.max(1, Math.round(p.size));
      ctx.fillRect(Math.round(sx - sz * 0.5), Math.round(sy - sz * 0.5), sz, sz);
    }
  }

  ctx.restore();
}

export type BiomeMicroLandmarkKind =
  | 'wayside_signpost'
  | 'coastal_driftwood'
  | 'mossy_ruin'
  | 'hunter_campfire'
  | 'wildflower_ring'
  | 'ward_post'
  | 'nordic_runestone'
  | 'basalt_cairn'
  | 'geothermal_vent'
  | 'marble_column'
  | 'coral_plinth'
  | 'desert_monolith'
  | 'outback_cairn'
  | 'stone_lantern'
  | 'jade_stele'
  | 'jungle_stele';

function tileHash01(x: number, y: number, salt: number): number {
  let h = (Math.imul(x + 374761393, 668265263) + Math.imul(y + 1274126177, 2246822519) + Math.imul(salt, 3266489917)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

const SKIP_PROP_TILES = new Set<TileType>([
  'water',
  'road',
  'forum',
  'mountain',
  'plateau',
  'stone_circle',
  'obelisk',
  'shrine',
  'spell_shop',
  'port',
  'ziggurat',
  'pagoda',
  'sun_temple',
  'stepwell',
  'labyrinth',
  'clay_ruin',
  'portal',
  'town',
  'building',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
  'colosseum',
]);

/**
 * Draws deterministic, biome-authentic micro-landmarks & environmental clusters on open land tiles
 * (wayside signposts along roads, driftwood/reeds along coasts, campfires, runestones, ruined pillars,
 * stone lanterns, and regional relics) with zero per-frame object allocations.
 */
export function drawBiomeMicroLandmark(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  mapGrid: MapTileCell[][],
  screenCx: number,
  screenCy: number,
  tilePx: number,
  isNight: boolean,
  nowMs: number,
  reducedMotion: boolean
): void {
  if (SKIP_PROP_TILES.has(cell.tile)) return;

  const gx = cell.x;
  const gy = cell.y;
  const nTile = mapGrid[gy - 1]?.[gx]?.tile;
  const sTile = mapGrid[gy + 1]?.[gx]?.tile;
  const wTile = mapGrid[gy]?.[gx - 1]?.tile;
  const eTile = mapGrid[gy]?.[gx + 1]?.tile;

  const nearRoad = nTile === 'road' || sTile === 'road' || wTile === 'road' || eTile === 'road';
  const nearWater = nTile === 'water' || sTile === 'water' || wTile === 'water' || eTile === 'water';

  // Coarse 3x3 cluster region gate creates organic pockets instead of uniform noise
  const clusterX = Math.floor(gx / 3);
  const clusterY = Math.floor(gy / 3);
  const clusterDensity = tileHash01(clusterX, clusterY, 509);
  const tileRoll = tileHash01(gx, gy, 733);
  const variantRoll = tileHash01(gx, gy, 911);

  let kind: BiomeMicroLandmarkKind | null = null;

  if (nearRoad && tileRoll < 0.14) {
    kind = 'wayside_signpost';
  } else if (nearWater && tileRoll < 0.19) {
    kind = cell.biome === 'ancient_greece' ? 'coral_plinth' : 'coastal_driftwood';
  } else {
    const threshold = clusterDensity > 0.62 ? 0.18 : 0.055;
    if (tileRoll >= threshold) return;

    switch (cell.biome) {
      case 'uk':
      case 'europe':
      case 'north_america':
        kind =
          variantRoll < 0.38
            ? 'mossy_ruin'
            : variantRoll < 0.68
              ? 'wildflower_ring'
              : 'hunter_campfire';
        break;
      case 'eastern_europe':
        kind =
          variantRoll < 0.42
            ? 'ward_post'
            : variantRoll < 0.74
              ? 'mossy_ruin'
              : 'hunter_campfire';
        break;
      case 'scandinavia':
      case 'greenland':
        kind = variantRoll < 0.56 ? 'nordic_runestone' : 'basalt_cairn';
        break;
      case 'iceland':
        kind =
          variantRoll < 0.45
            ? 'geothermal_vent'
            : variantRoll < 0.78
              ? 'nordic_runestone'
              : 'basalt_cairn';
        break;
      case 'ancient_greece':
        kind = variantRoll < 0.55 ? 'coral_plinth' : 'marble_column';
        break;
      case 'mediterranean':
      case 'southern_europe':
        kind = variantRoll < 0.6 ? 'marble_column' : 'hunter_campfire';
        break;
      case 'africa':
        kind = variantRoll < 0.62 ? 'desert_monolith' : 'hunter_campfire';
        break;
      case 'australia':
        kind = variantRoll < 0.68 ? 'outback_cairn' : 'desert_monolith';
        break;
      case 'japan':
        kind = variantRoll < 0.68 ? 'stone_lantern' : 'wildflower_ring';
        break;
      case 'asia':
        kind = variantRoll < 0.52 ? 'jade_stele' : 'stone_lantern';
        break;
      case 'south_america':
        kind = variantRoll < 0.58 ? 'jungle_stele' : 'wildflower_ring';
        break;
      default:
        kind = 'mossy_ruin';
        break;
    }
  }

  if (!kind) return;

  // Deterministic sub-tile placement kept comfortably inside the cell interior
  const spread = Math.max(4, tilePx * 0.16);
  const ox = (tileHash01(gx, gy, 1021) - 0.5) * spread * 2;
  const oy = (tileHash01(gx, gy, 1297) - 0.5) * spread * 1.5;
  const x = Math.round(screenCx + ox);
  const y = Math.round(screenCy + oy);
  const flicker = reducedMotion
    ? 0.93
    : 0.89 + 0.08 * Math.sin(nowMs / 380 + gx * 3.7 + gy * 5.3);

  switch (kind) {
    case 'wayside_signpost': {
      const pointRight = variantRoll >= 0.5;
      ctx.fillStyle = 'rgba(10, 15, 22, 0.36)';
      ctx.fillRect(x - 3, y + 1, 6, 2);
      // Base pebbles
      ctx.fillStyle = '#64748B';
      ctx.fillRect(x - 2, y, 4, 1);
      // Timber post
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(x - 1, y - 9, 2, 10);
      ctx.fillStyle = '#855836';
      ctx.fillRect(x, y - 9, 1, 9);
      // Directional wooden board
      const dir = pointRight ? 1 : -1;
      ctx.fillStyle = '#A16207';
      ctx.fillRect(pointRight ? x - 2 : x - 5, y - 8, 7, 3);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(pointRight ? x - 1 : x - 4, y - 8, 5, 1);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(pointRight ? x + 5 : x - 6, y - 7, 1, 1);
      // Subtle iron nail
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(x + dir * 0, y - 7, 1, 1);
      break;
    }

    case 'coastal_driftwood': {
      ctx.fillStyle = 'rgba(12, 18, 28, 0.28)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      // Weathered bleached log
      ctx.fillStyle = '#7C6F64';
      ctx.fillRect(x - 5, y - 1, 9, 2);
      ctx.fillStyle = '#A89984';
      ctx.fillRect(x - 4, y - 1, 7, 1);
      // Branch stub & reed cluster beside it
      ctx.fillStyle = '#665C54';
      ctx.fillRect(x + 2, y - 3, 2, 2);
      ctx.fillStyle = '#4D7C4F';
      ctx.fillRect(x - 5, y - 4, 1, 4);
      ctx.fillRect(x - 3, y - 5, 1, 5);
      ctx.fillStyle = '#A16207';
      ctx.fillRect(x - 3, y - 6, 1, 1);
      break;
    }

    case 'mossy_ruin': {
      // Crisp GBA weathered gravestone / monolith with dark #14151B outline & cyan rune inlay
      ctx.fillStyle = 'rgba(10, 12, 18, 0.34)';
      ctx.fillRect(x - 6, y + 1, 12, 2);
      ctx.fillStyle = '#14151B';
      ctx.fillRect(x - 5, y - 9, 10, 11);
      ctx.fillRect(x - 4, y - 10, 8, 1);
      // Plinth & stone headstone body
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(x - 4, y - 2, 8, 3);
      ctx.fillStyle = '#6B7785';
      ctx.fillRect(x - 3, y - 8, 6, 7);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(x - 3, y - 9, 5, 2);
      ctx.fillRect(x - 3, y - 8, 1, 6);
      // Subtle weathered rune glyph
      ctx.fillStyle = variantRoll > 0.5 ? '#5EEAD4' : '#334155';
      ctx.fillRect(x - 1, y - 6, 2, 3);
      ctx.fillStyle = '#3F6212';
      ctx.fillRect(x - 4, y - 2, 2, 2);
      ctx.fillRect(x + 2, y - 3, 2, 2);
      break;
    }

    case 'hunter_campfire': {
      if (isNight) {
        ctx.fillStyle = `rgba(217, 119, 6, ${(0.15 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 2, 10 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(8, 8, 12, 0.38)';
      ctx.fillRect(x - 5, y, 10, 2);
      // Outlined ash-stone hearth ring
      ctx.fillStyle = '#14151B';
      ctx.fillRect(x - 5, y - 2, 10, 4);
      ctx.fillStyle = '#525E6E';
      ctx.fillRect(x - 4, y - 1, 2, 2);
      ctx.fillRect(x + 2, y - 1, 2, 2);
      ctx.fillRect(x - 2, y + 1, 4, 1);
      ctx.fillStyle = '#3E2111';
      ctx.fillRect(x - 2, y - 2, 4, 2);
      if (isNight || variantRoll > 0.55) {
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(x - 2, y - 4, 4, 2);
        ctx.fillStyle = '#FACC15';
        const flameOffset = reducedMotion ? 0 : Math.round(Math.sin(nowMs / 290 + gx));
        ctx.fillRect(x - 1 + flameOffset, y - 5, 2, 1);
      } else {
        ctx.fillStyle = '#9A3412';
        ctx.fillRect(x - 1, y - 2, 2, 1);
      }
      break;
    }

    case 'wildflower_ring': {
      // Crisp 16-bit GBA pale wildflower / skull-bone cluster with dark outlines
      ctx.fillStyle = 'rgba(10, 14, 12, 0.24)';
      ctx.fillRect(x - 4, y, 8, 2);
      if (variantRoll < 0.45) {
        // Outlined pale skull / bone cairn
        ctx.fillStyle = '#14151B';
        ctx.fillRect(x - 3, y - 4, 6, 5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(x - 2, y - 3, 4, 3);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(x - 2, y - 3, 3, 1);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(x - 1, y - 2, 1, 1);
        ctx.fillRect(x + 1, y - 2, 1, 1);
      } else {
        // Crisp GBA white, gold & coral wildflower buds over green stems
        ctx.fillStyle = '#2E6B42';
        ctx.fillRect(x - 3, y - 2, 1, 2);
        ctx.fillRect(x, y - 3, 1, 3);
        ctx.fillRect(x + 2, y - 2, 1, 2);
        const petal = variantRoll > 0.78 ? '#FB7185' : variantRoll > 0.6 ? '#FACC15' : '#F8FAFC';
        ctx.fillStyle = '#14151B';
        ctx.fillRect(x - 4, y - 4, 3, 2);
        ctx.fillRect(x - 1, y - 5, 3, 2);
        ctx.fillRect(x + 1, y - 4, 3, 2);
        ctx.fillStyle = petal;
        ctx.fillRect(x - 3, y - 4, 2, 1);
        ctx.fillRect(x, y - 5, 2, 1);
        ctx.fillRect(x + 2, y - 4, 2, 1);
      }
      break;
    }

    case 'ward_post': {
      // Van Helsing silver-ward stake & wrought-iron skull/cross cairn
      if (isNight) {
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.12 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 6, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10, 12, 18, 0.42)';
      ctx.fillRect(x - 3, y + 1, 6, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 3, y - 1, 6, 2);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x - 1, y - 10, 2, 10);
      ctx.fillRect(x - 3, y - 8, 6, 2);
      // Silver sigil cap
      ctx.fillStyle = isNight ? '#FDE68A' : '#CBD5E1';
      ctx.fillRect(x - 1, y - 11, 2, 2);
      break;
    }

    case 'nordic_runestone': {
      if (isNight) {
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.18 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 5, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(8, 14, 24, 0.34)';
      ctx.fillRect(x - 4, y + 1, 8, 2);
      // Outlined standing glacial slab
      ctx.fillStyle = '#14151B';
      ctx.fillRect(x - 4, y - 10, 8, 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 3, y - 9, 6, 10);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(x - 2, y - 9, 4, 1);
      ctx.fillRect(x - 3, y - 9, 2, 9);
      // Glowing rune carving
      ctx.fillStyle = isNight ? '#38BDF8' : '#7DD3FC';
      ctx.fillRect(x - 1, y - 7, 1, 4);
      ctx.fillRect(x, y - 6, 1, 2);
      ctx.fillRect(x - 1, y - 2, 2, 1);
      break;
    }

    case 'basalt_cairn': {
      // Crisp GBA faceted ice/mana crystal cluster & frost-dusted cairn
      ctx.fillStyle = 'rgba(10, 15, 22, 0.32)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      if (variantRoll > 0.45) {
        // Outlined pale-ice / mana crystal cluster (matches mockup crystal clusters)
        ctx.fillStyle = '#14151B';
        ctx.fillRect(x - 4, y - 5, 4, 6);
        ctx.fillRect(x - 1, y - 8, 4, 9);
        ctx.fillRect(x + 2, y - 4, 3, 5);
        ctx.fillStyle = '#93C5FD';
        ctx.fillRect(x - 3, y - 4, 2, 4);
        ctx.fillRect(x, y - 7, 2, 7);
        ctx.fillRect(x + 3, y - 3, 1, 3);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(x, y - 7, 1, 5);
        ctx.fillRect(x - 3, y - 4, 1, 2);
      } else {
        ctx.fillStyle = '#14151B';
        ctx.fillRect(x - 5, y - 3, 10, 5);
        ctx.fillRect(x - 4, y - 6, 8, 4);
        ctx.fillRect(x - 3, y - 8, 6, 3);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - 4, y - 2, 8, 3);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 3, y - 5, 6, 3);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(x - 2, y - 7, 4, 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(x - 2, y - 7, 3, 1);
      }
      break;
    }

    case 'geothermal_vent': {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x - 4, y - 1, 8, 3);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x - 3, y - 2, 6, 2);
      // Sulfur / mineral crust
      ctx.fillStyle = '#CA8A04';
      ctx.fillRect(x - 2, y - 2, 1, 1);
      ctx.fillRect(x + 1, y - 1, 1, 1);
      // Animated steam wisps
      const lift = reducedMotion ? 0 : Math.floor((nowMs / 240 + gx) % 4);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
      ctx.fillRect(x - 1, y - 4 - lift, 2, 2);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
      ctx.fillRect(x, y - 7 - lift, 2, 2);
      break;
    }

    case 'marble_column': {
      ctx.fillStyle = 'rgba(10, 14, 22, 0.40)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      // Weathered cracked slate-marble pedestal
      ctx.fillStyle = '#788494';
      ctx.fillRect(x - 4, y - 7, 4, 8);
      ctx.fillStyle = '#9AA5B4';
      ctx.fillRect(x - 4, y - 7, 2, 7);
      // Soot crack & fluted shadow ribs
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 2, y - 6, 1, 6);
      ctx.fillRect(x - 4, y - 3, 3, 1);
      // Toppled cracked drum beside it
      ctx.fillStyle = '#8793A2';
      ctx.fillRect(x + 1, y - 2, 4, 3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 4, y - 2, 1, 3);
      break;
    }

    case 'coral_plinth': {
      // Atlantis sunken marble plinth with glowing abyssal coral / bioluminescence
      ctx.fillStyle = 'rgba(8, 28, 36, 0.42)';
      ctx.fillRect(x - 4, y + 1, 8, 2);
      ctx.fillStyle = '#1E5B63';
      ctx.fillRect(x - 3, y - 6, 6, 7);
      ctx.fillStyle = '#99F6E4';
      ctx.fillRect(x - 2, y - 7, 4, 2);
      ctx.fillStyle = isNight ? '#5EEAD4' : '#2DD4BF';
      ctx.fillRect(x + 1, y - 9, 2, 3);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(x - 3, y - 4, 2, 2);
      break;
    }

    case 'desert_monolith': {
      ctx.fillStyle = 'rgba(42, 24, 12, 0.34)';
      ctx.fillRect(x - 4, y + 1, 8, 2);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x - 3, y - 8, 5, 9);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(x - 3, y - 8, 2, 8);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x - 2, y - 9, 3, 1);
      // Hardy desert scrub tuft
      ctx.fillStyle = '#4D7C0F';
      ctx.fillRect(x + 2, y - 2, 3, 2);
      break;
    }

    case 'outback_cairn': {
      ctx.fillStyle = 'rgba(40, 14, 10, 0.36)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(x - 4, y - 3, 7, 4);
      ctx.fillStyle = '#C2410C';
      ctx.fillRect(x - 3, y - 7, 5, 4);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(x - 2, y - 8, 3, 2);
      // Dry spinifex grass
      ctx.fillStyle = '#A16207';
      ctx.fillRect(x + 3, y - 2, 2, 2);
      break;
    }

    case 'stone_lantern': {
      if (isNight) {
        ctx.fillStyle = `rgba(251, 146, 60, ${(0.16 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 6, 10 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10, 15, 22, 0.34)';
      ctx.fillRect(x - 3, y + 1, 6, 2);
      // Toro base & pillar
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 2, y - 2, 4, 3);
      ctx.fillRect(x - 1, y - 5, 2, 3);
      // Firebox glow
      ctx.fillStyle = isNight ? '#FBBF24' : '#94A3B8';
      ctx.fillRect(x - 2, y - 8, 4, 3);
      // Curved stone roof cap
      ctx.fillStyle = '#64748B';
      ctx.fillRect(x - 3, y - 10, 6, 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(x - 1, y - 11, 2, 1);
      break;
    }

    case 'jade_stele': {
      ctx.fillStyle = 'rgba(10, 18, 16, 0.36)';
      ctx.fillRect(x - 4, y + 1, 8, 2);
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(x - 3, y - 9, 5, 10);
      ctx.fillStyle = '#14B8A6';
      ctx.fillRect(x - 3, y - 9, 2, 9);
      ctx.fillStyle = '#99F6E4';
      ctx.fillRect(x - 1, y - 7, 1, 4);
      // Bamboo shoot beside stele
      ctx.fillStyle = '#4D7C0F';
      ctx.fillRect(x + 3, y - 7, 1, 7);
      ctx.fillStyle = '#84CC16';
      ctx.fillRect(x + 3, y - 8, 2, 1);
      break;
    }

    case 'jungle_stele': {
      ctx.fillStyle = 'rgba(10, 18, 14, 0.38)';
      ctx.fillRect(x - 4, y + 1, 8, 2);
      ctx.fillStyle = '#57534E';
      ctx.fillRect(x - 3, y - 9, 6, 10);
      ctx.fillStyle = '#78716C';
      ctx.fillRect(x - 3, y - 9, 2, 9);
      // Gold/jade glyph inlay
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(x - 1, y - 7, 2, 1);
      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(x - 1, y - 5, 2, 2);
      // Jungle vine drape
      ctx.fillStyle = '#15803D';
      ctx.fillRect(x + 1, y - 9, 2, 4);
      ctx.fillRect(x - 4, y - 3, 2, 3);
      break;
    }
  }
}

// ============================================================================
// SMOOTH HERO MOTION, CONTINUOUS FACING & VELOCITY-COUPLED ANIMATION MACHINE
// ============================================================================

export interface Dir4Weights {
  up: number;
  down: number;
  left: number;
  right: number;
}

export interface HeroMotionState {
  facingAngle: number;
  targetAngle: number;
  activeDir4: Direction4;
  turnFromDir4: Direction4;
  turnBlend: number;
  dirWeights: Dir4Weights;
  walkWeight: number;
  walkPhase: number;
  breathPhase: number;
  activeFrameIdx: number;
  smoothVx: number;
  smoothVy: number;
  accelX: number;
  accelY: number;
  prevSpeed: number;
  decelSlideActive: boolean;
  sharpStopDustTrigger: boolean;
}

export interface StepHeroMotionOptions {
  inputX: number;
  inputY: number;
  inputMag: number;
  vx: number;
  vy: number;
  dt: number;
  strideRate: number;
  refSpeed: number;
  reducedMotion: boolean;
}

const DIR4_CENTER_ANGLE: Record<Direction4, number> = {
  right: 0,
  down: Math.PI * 0.5,
  left: Math.PI,
  up: -Math.PI * 0.5,
};

const DIR4_LIST: readonly Direction4[] = ['up', 'down', 'left', 'right'];

// Hysteresis threshold around 45-deg diagonals: stay in current sector until >57 deg off-axis
const TURN_HYSTERESIS_RAD = (57 * Math.PI) / 180;
const INPUT_DEADZONE_MAG = 0.12;
const TURN_BLEND_DURATION_SEC = 0.115; // ~115ms turn cross-fade (within 90-140ms)

export function wrapAnglePi(angle: number): number {
  let a = (angle + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export function expLerpFactor(ratePerSec: number, dt: number): number {
  if (dt <= 0) return 0;
  return 1 - Math.exp(-Math.max(0, ratePerSec) * Math.min(dt, 0.05));
}

function makePureDirWeights(dir: Direction4): Dir4Weights {
  return {
    up: dir === 'up' ? 1 : 0,
    down: dir === 'down' ? 1 : 0,
    left: dir === 'left' ? 1 : 0,
    right: dir === 'right' ? 1 : 0,
  };
}

function computeTargetWeightsFromAngle(angle: number): Dir4Weights {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const u = Math.pow(Math.max(0, -sin), 1.35);
  const d = Math.pow(Math.max(0, sin), 1.35);
  const l = Math.pow(Math.max(0, -cos), 1.35);
  const r = Math.pow(Math.max(0, cos), 1.35);
  const sum = u + d + l + r;
  if (sum <= 1e-5) {
    return { up: 0, down: 1, left: 0, right: 0 };
  }
  return { up: u / sum, down: d / sum, left: l / sum, right: r / sum };
}

function resolveDir4WithHysteresis(angle: number, currentDir: Direction4): Direction4 {
  const distFromCurrent = Math.abs(wrapAnglePi(angle - DIR4_CENTER_ANGLE[currentDir]));
  if (distFromCurrent <= TURN_HYSTERESIS_RAD) {
    return currentDir;
  }
  let bestDir: Direction4 = currentDir;
  let bestDist = Infinity;
  for (const dir of DIR4_LIST) {
    const d = Math.abs(wrapAnglePi(angle - DIR4_CENTER_ANGLE[dir]));
    if (d < bestDist) {
      bestDist = d;
      bestDir = dir;
    }
  }
  return bestDir;
}

export function createHeroMotionState(initialDir: Direction4 = 'down'): HeroMotionState {
  const angle = DIR4_CENTER_ANGLE[initialDir] ?? DIR4_CENTER_ANGLE.down;
  return {
    facingAngle: angle,
    targetAngle: angle,
    activeDir4: initialDir,
    turnFromDir4: initialDir,
    turnBlend: 1,
    dirWeights: makePureDirWeights(initialDir),
    walkWeight: 0,
    walkPhase: 0,
    breathPhase: 0,
    activeFrameIdx: 0,
    smoothVx: 0,
    smoothVy: 0,
    accelX: 0,
    accelY: 0,
    prevSpeed: 0,
    decelSlideActive: false,
    sharpStopDustTrigger: false,
  };
}

export function resetHeroMotionState(
  state: HeroMotionState,
  dir: Direction4 = 'down'
): void {
  const angle = DIR4_CENTER_ANGLE[dir] ?? DIR4_CENTER_ANGLE.down;
  state.facingAngle = angle;
  state.targetAngle = angle;
  state.activeDir4 = dir;
  state.turnFromDir4 = dir;
  state.turnBlend = 1;
  state.dirWeights = makePureDirWeights(dir);
  state.walkWeight = 0;
  state.walkPhase = 0;
  state.activeFrameIdx = 0;
  state.smoothVx = 0;
  state.smoothVy = 0;
  state.accelX = 0;
  state.accelY = 0;
  state.prevSpeed = 0;
  state.decelSlideActive = false;
  state.sharpStopDustTrigger = false;
}

export function stepHeroMotionState(
  state: HeroMotionState,
  opts: StepHeroMotionOptions
): HeroMotionState {
  const dt = Math.min(0.05, Math.max(0.001, opts.dt));
  const speed = Math.hypot(opts.vx, opts.vy);

  // 1. Input debounce / deadzone before steering facingAngle
  const hasIntent = opts.inputMag >= INPUT_DEADZONE_MAG;
  if (hasIntent) {
    state.targetAngle = Math.atan2(opts.inputY, opts.inputX);
  } else if (speed > 0.35 && state.walkWeight > 0.25) {
    // Allow residual slide momentum to gently guide facing if moving without active stick
    state.targetAngle = Math.atan2(opts.vy, opts.vx);
  }

  // 2. Smooth continuous facingAngle via shortest arc (front-facing bias on 180-deg reversal)
  let angleDelta = wrapAnglePi(state.targetAngle - state.facingAngle);
  if (Math.abs(angleDelta) > 2.75 && state.facingAngle !== 0) {
    // Nudge 180-deg flips slightly toward camera-front (+PI/2) so turns pivot forward cleanly
    const downBias = Math.sin(state.facingAngle + 0.15) >= 0 ? 1 : -1;
    angleDelta = Math.abs(angleDelta) * downBias;
  }
  const turnAlpha = opts.reducedMotion ? 1 : expLerpFactor(17.5, dt);
  state.facingAngle = wrapAnglePi(state.facingAngle + angleDelta * turnAlpha);

  // 3. Damped 4-way directional weights normalized to sum = 1
  const targetWeights = computeTargetWeightsFromAngle(state.facingAngle);
  const weightAlpha = opts.reducedMotion ? 1 : expLerpFactor(18, dt);
  state.dirWeights.up += (targetWeights.up - state.dirWeights.up) * weightAlpha;
  state.dirWeights.down += (targetWeights.down - state.dirWeights.down) * weightAlpha;
  state.dirWeights.left += (targetWeights.left - state.dirWeights.left) * weightAlpha;
  state.dirWeights.right += (targetWeights.right - state.dirWeights.right) * weightAlpha;
  const wSum =
    state.dirWeights.up +
    state.dirWeights.down +
    state.dirWeights.left +
    state.dirWeights.right;
  if (wSum > 1e-5) {
    state.dirWeights.up /= wSum;
    state.dirWeights.down /= wSum;
    state.dirWeights.left /= wSum;
    state.dirWeights.right /= wSum;
  }

  // 4. Turn cross-fade with diagonal hysteresis (eliminates 45-deg stick wobble)
  const candidateDir = resolveDir4WithHysteresis(
    hasIntent ? state.facingAngle : DIR4_CENTER_ANGLE[state.activeDir4],
    state.activeDir4
  );
  if (hasIntent && candidateDir !== state.activeDir4) {
    state.turnFromDir4 = state.activeDir4;
    state.activeDir4 = candidateDir;
    state.turnBlend = opts.reducedMotion ? 1 : 0;
  }
  if (state.turnBlend < 1) {
    state.turnBlend = opts.reducedMotion
      ? 1
      : Math.min(1, state.turnBlend + dt / TURN_BLEND_DURATION_SEC);
  }

  // 5. Velocity-coupled walk cycle & smooth start/stop walkWeight blending
  if (speed > 0.03) {
    state.walkPhase = (state.walkPhase + speed * dt * opts.strideRate) % (Math.PI * 200);
  }
  state.breathPhase = (state.breathPhase + dt * 2.4) % (Math.PI * 200);

  const twoPi = Math.PI * 2;
  const normPhase = ((state.walkPhase % twoPi) + twoPi) % twoPi;
  state.activeFrameIdx = Math.floor((normPhase / twoPi) * 4) % 4;

  const targetWalkWeight = opts.reducedMotion
    ? 0
    : Math.max(0, Math.min(1, speed / Math.max(0.5, opts.refSpeed)));
  const walkRate = targetWalkWeight >= state.walkWeight ? 15 : 9.5;
  state.walkWeight += (targetWalkWeight - state.walkWeight) * expLerpFactor(walkRate, dt);
  if (speed < 0.03 && state.walkWeight < 0.015) {
    state.walkWeight = 0;
  }

  // 6. Acceleration follow-through lag vector (for cape/robe/weapon inertia)
  const velAlpha = expLerpFactor(24, dt);
  const rawAx = (opts.vx - state.smoothVx) / dt;
  const rawAy = (opts.vy - state.smoothVy) / dt;
  state.smoothVx += (opts.vx - state.smoothVx) * velAlpha;
  state.smoothVy += (opts.vy - state.smoothVy) * velAlpha;
  const rawAMag = Math.hypot(rawAx, rawAy);
  const clampedScale = rawAMag > 24 ? 24 / rawAMag : 1;
  const accelAlpha = opts.reducedMotion ? 1 : expLerpFactor(10.5, dt);
  state.accelX += (rawAx * clampedScale - state.accelX) * accelAlpha;
  state.accelY += (rawAy * clampedScale - state.accelY) * accelAlpha;

  // 7. Sharp stop detection for footstep dust puffs & deceleration slide
  state.sharpStopDustTrigger = false;
  if (!hasIntent && state.prevSpeed > 1.5 && speed < state.prevSpeed - 0.12 && !state.decelSlideActive) {
    state.sharpStopDustTrigger = true;
    state.decelSlideActive = true;
  } else if (hasIntent || speed < 0.22) {
    state.decelSlideActive = false;
  }
  state.prevSpeed = speed;

  return state;
}

const MOTION_DEBUG_STORAGE_KEY = 'pangaea_motion_debug';
let motionDebugFlag = false;
let motionDebugInitialized = false;

export function installMotionDebugGlobal(): void {
  if (typeof window === 'undefined' || motionDebugInitialized) return;
  motionDebugInitialized = true;
  try {
    motionDebugFlag = window.localStorage?.getItem(MOTION_DEBUG_STORAGE_KEY) === '1';
  } catch {
    motionDebugFlag = false;
  }
  const win = window as unknown as {
    __PANGAEA_MOTION_DEBUG?: boolean;
    togglePangaeaMotionDebug?: (force?: boolean) => boolean;
  };
  try {
    Object.defineProperty(win, '__PANGAEA_MOTION_DEBUG', {
      configurable: true,
      get: () => motionDebugFlag,
      set: (val: unknown) => {
        setMotionDebugEnabled(Boolean(val));
      },
    });
  } catch {
    win.__PANGAEA_MOTION_DEBUG = motionDebugFlag;
  }
  win.togglePangaeaMotionDebug = (force?: boolean) => {
    const next = typeof force === 'boolean' ? force : !motionDebugFlag;
    setMotionDebugEnabled(next);
    return next;
  };
}

export function setMotionDebugEnabled(enabled: boolean): void {
  motionDebugFlag = Boolean(enabled);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(MOTION_DEBUG_STORAGE_KEY, motionDebugFlag ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }
}

export function isMotionDebugEnabled(): boolean {
  if (!motionDebugInitialized && typeof window !== 'undefined') {
    installMotionDebugGlobal();
  }
  if (typeof window !== 'undefined') {
    const win = window as unknown as { __PANGAEA_MOTION_DEBUG?: boolean };
    if (typeof win.__PANGAEA_MOTION_DEBUG === 'boolean' && win.__PANGAEA_MOTION_DEBUG !== motionDebugFlag) {
      motionDebugFlag = win.__PANGAEA_MOTION_DEBUG;
    }
  }
  return motionDebugFlag;
}

export function drawHeroMotionDebugOverlay(
  ctx: CanvasRenderingContext2D,
  motion: HeroMotionState,
  speed: number,
  vx: number,
  vy: number,
  viewportWidth: number
): void {
  const deg = Math.round((motion.facingAngle * 180) / Math.PI);
  const w = motion.dirWeights;
  const lines = [
    `VEL: (${vx.toFixed(2)}, ${vy.toFixed(2)}) spd=${speed.toFixed(2)} t/s`,
    `DIR: ${motion.activeDir4.toUpperCase()} <- ${motion.turnFromDir4.toUpperCase()} (${Math.round(motion.turnBlend * 100)}%) ang=${deg}°`,
    `WGT: U:${w.up.toFixed(2)} D:${w.down.toFixed(2)} L:${w.left.toFixed(2)} R:${w.right.toFixed(2)}`,
    `CYC: walk=${motion.walkWeight.toFixed(2)} ph=${(motion.walkPhase % (Math.PI * 2)).toFixed(2)} frm=${motion.activeFrameIdx}/3`,
  ];

  ctx.save();
  ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  let maxTw = 0;
  for (const line of lines) {
    maxTw = Math.max(maxTw, ctx.measureText(line).width);
  }
  const boxW = Math.ceil(maxTw) + 18;
  const boxH = lines.length * 15 + 12;
  const bx = Math.max(10, Math.min(viewportWidth - boxW - 10, 12));
  const by = 56;
  ctx.fillStyle = 'rgba(7, 11, 18, 0.86)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, boxW, boxH);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#E0F2FE';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], bx + 9, by + 7 + i * 15);
  }
  ctx.restore();
}


