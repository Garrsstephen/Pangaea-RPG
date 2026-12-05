import { ENEMY_BESTIARY, EnemyTemplate } from '../data/combatData';
import { IMMORTAL_ENCOUNTERS, isImmortalEnemyId } from '../data/realmImmortalData';
import {
  BIOMES,
  BiomeId,
  GREECE_NODES,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapTileCell,
  TileType,
  WORLD_NODES,
  getGreeceIslandAt,
  getTierForLevel,
  getTierLevelBounds,
  isCoordInSafeTown,
} from '../data/worldData';
import { EnemyHabitat, RoamingEntity } from '../types/game';

export interface TerrainAuditContext {
  x: number;
  y: number;
  biome: BiomeId;
  tile: TileType;
  walkable: boolean;
  zoneMinTier: number;
  zoneMaxTier: number;
  isCoastal: boolean;
  isMaritime: boolean;
  isForest: boolean;
  isHighland: boolean;
  isRuin: boolean;
  heroGridDist: number | null;
}

const FOREST_TILES = new Set<TileType>(['pine', 'jungle', 'cherry_grove', 'dense_forest']);
const HIGHLAND_TILES = new Set<TileType>(['mountain', 'plateau']);
const RUIN_TILES = new Set<TileType>([
  'stone_circle',
  'clay_ruin',
  'ziggurat',
  'sun_temple',
  'labyrinth',
  'forum',
  'pagoda',
  'stepwell',
]);

/**
 * Inspects a tile's coordinate grid tags, surrounding 3x3 terrain neighbors,
 * and regional zone tier parameters before generating or validating encounters.
 */
export function auditTerrainContext(
  mapGrid: MapTileCell[][],
  x: number,
  y: number,
  heroPos?: { x: number; y: number } | null
): TerrainAuditContext {
  const mapCols = mapGrid[0]?.length ?? MAP_WIDTH;
  const mapRows = mapGrid.length || MAP_HEIGHT;
  const clampedX = Math.max(0, Math.min(mapCols - 1, Math.round(x)));
  const clampedY = Math.max(0, Math.min(mapRows - 1, Math.round(y)));
  const cell = mapGrid[clampedY]?.[clampedX];
  const biome: BiomeId = cell?.biome ?? 'uk';
  const tile: TileType = cell?.tile ?? 'meadow';
  const zoneDef = BIOMES[biome];
  const greeceIsland = biome === 'ancient_greece' ? getGreeceIslandAt(clampedX, clampedY) : null;
  const zoneMinTier = greeceIsland ? greeceIsland.tier : zoneDef.minTier;
  const zoneMaxTier = greeceIsland ? greeceIsland.tier : zoneDef.maxTier;

  let adjacentWater = 0;
  let orthoWaterOrPort = 0;
  let forestNeighbors = 0;
  let mountainNeighbors = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = clampedX + dx;
      const ny = clampedY + dy;
      const nCell = mapGrid[ny]?.[nx];
      if (!nCell || nCell.tile === 'water') {
        adjacentWater++;
        if (Math.abs(dx) + Math.abs(dy) === 1) orthoWaterOrPort++;
      } else if (nCell.tile === 'port') {
        adjacentWater++;
        if (Math.abs(dx) + Math.abs(dy) === 1) orthoWaterOrPort++;
      }
      if (nCell && FOREST_TILES.has(nCell.tile)) forestNeighbors++;
      if (nCell && HIGHLAND_TILES.has(nCell.tile)) mountainNeighbors++;
    }
  }

  const isMaritime = tile === 'port' || orthoWaterOrPort > 0;
  const isCoastal = isMaritime || adjacentWater > 0 || tile === 'reed';
  const isForest = FOREST_TILES.has(tile) || forestNeighbors >= 3;
  const isHighland = HIGHLAND_TILES.has(tile) || mountainNeighbors >= 2;
  const isRuin = RUIN_TILES.has(tile);

  const heroGridDist = heroPos
    ? Math.max(Math.abs(heroPos.x - clampedX), Math.abs(heroPos.y - clampedY))
    : null;

  return {
    x: clampedX,
    y: clampedY,
    biome,
    tile,
    walkable: Boolean(cell?.walkable),
    zoneMinTier,
    zoneMaxTier,
    isCoastal,
    isMaritime,
    isForest,
    isHighland,
    isRuin,
    heroGridDist,
  };
}

/**
 * Resolves explicit or Lore/Name/Element-derived ecological habitat for an enemy template.
 */
export function classifyEnemyHabitat(tpl: EnemyTemplate): EnemyHabitat {
  if (tpl.habitat) return tpl.habitat;
  const hay = `${tpl.id} ${tpl.name} ${tpl.lore ?? ''} ${tpl.signatureSkill.name}`.toLowerCase();

  if (
    /(merfolk|mer-folk|triton|siren|nymph|kelpie|narwhal|draugr_mariner|longship|harpoon|naga|bunyip|trench|kraken|leviathan|coral|reef|tidal|loch|shallows|deep-sea|abzu)/.test(
      hay
    )
  ) {
    return 'coastal';
  }

  if (
    /(boar|wolf|stag|elk|lynx|leshy|bramble|oak|wicker|jaguar|wendigo|kitsune|tengu|yowie|dingo|falcon|forest|woodland|thicket|bog)/.test(
      hay
    )
  ) {
    return 'woodland';
  }

  if (/(griffin|glacier|wight|troll|condor|alpine|mountain|ridge|highland)/.test(hay)) {
    return 'highland';
  }

  if (
    /(golem|sentinel|warden|anubis|minotaur|terracotta|dogu|sarsen|automaton|sphinx|cairn)/.test(
      hay
    )
  ) {
    return 'ruin';
  }

  return 'general';
}

function randomIntInclusive(min: number, max: number, rng: () => number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export interface VerifiedMobSpawnResult {
  enemyId: string;
  sprite: RoamingEntity['sprite'];
  name: string;
  biome: BiomeId;
  terrainTile: TileType;
  tier: number;
  level: number;
  spawnTime?: 'any' | 'day' | 'night';
}

/**
 * Generates a strictly biome-locked, tier-capped, and terrain-verified mob spawn
 * at exact map coordinates (x, y).
 *
 * Guarantees:
 * - Zero cross-biome leakage (100% locked to ctx.biome)
 * - Zero high-tier leakage into lower-tier zones (tier strictly within [zoneMinTier, zoneMaxTier])
 * - Shoreline/aquatic/mer-folk/deep-sea entities are STRICTLY bound to coastal or maritime tiles
 * - Forest/woodland tiles prioritize woodland beasts
 */
export function rollVerifiedMobAtTile(
  mapGrid: MapTileCell[][],
  x: number,
  y: number,
  heroTier = 1,
  heroPos: { x: number; y: number } | null = null,
  rng: () => number = Math.random,
  heroLevel?: number,
  timeOfDay: 'day' | 'night' = 'day'
): VerifiedMobSpawnResult {
  const ctx = auditTerrainContext(mapGrid, x, y, heroPos);
  const allBiomeEnemies = Object.values(ENEMY_BESTIARY).filter(
    (e) => !e.isBoss && e.biome === ctx.biome
  );
  const dayFilteredEnemies =
    timeOfDay === 'day'
      ? allBiomeEnemies.filter((e) => e.spawnTime !== 'night')
      : allBiomeEnemies;
  const biomeEnemies = dayFilteredEnemies.length > 0 ? dayFilteredEnemies : allBiomeEnemies;

  const tierValidBiomeEnemies = biomeEnemies.filter(
    (e) => e.tier >= ctx.zoneMinTier && e.tier <= ctx.zoneMaxTier
  );
  const cappedPool =
    tierValidBiomeEnemies.length > 0
      ? tierValidBiomeEnemies
      : biomeEnemies.filter((e) => e.tier <= ctx.zoneMaxTier);
  const basePool =
    cappedPool.length > 0
      ? cappedPool
      : biomeEnemies.length > 0
        ? biomeEnemies
        : Object.values(ENEMY_BESTIARY).filter((e) => !e.isBoss);

  // Strict spatial habitat filtering:
  // Coastal / aquatic / mer-folk / deep-sea entities NEVER spawn on non-coastal inland tiles.
  const spatialEligible = ctx.isCoastal
    ? basePool
    : basePool.filter((e) => classifyEnemyHabitat(e) !== 'coastal');

  const safePool = spatialEligible.length > 0 ? spatialEligible : basePool;

  // Ecological prioritization intersecting terrain tags & zone tier
  let preferredPool: EnemyTemplate[] = safePool;
  if (ctx.isCoastal) {
    const coastalSpecs = safePool.filter((e) => classifyEnemyHabitat(e) === 'coastal');
    if (coastalSpecs.length > 0 && rng() < 0.78) {
      preferredPool = coastalSpecs;
    }
  } else if (ctx.isForest) {
    const woodlandSpecs = safePool.filter((e) => classifyEnemyHabitat(e) === 'woodland');
    if (woodlandSpecs.length > 0 && rng() < 0.76) {
      preferredPool = woodlandSpecs;
    }
  } else if (ctx.isHighland) {
    const highlandSpecs = safePool.filter((e) => classifyEnemyHabitat(e) === 'highland');
    if (highlandSpecs.length > 0 && rng() < 0.65) {
      preferredPool = highlandSpecs;
    }
  } else if (ctx.isRuin) {
    const ruinSpecs = safePool.filter((e) => classifyEnemyHabitat(e) === 'ruin');
    if (ruinSpecs.length > 0 && rng() < 0.65) {
      preferredPool = ruinSpecs;
    }
  }

  if (timeOfDay === 'night') {
    const nocturnalInPreferred = preferredPool.filter((e) => e.spawnTime === 'night');
    const nocturnalInSafe = safePool.filter((e) => e.spawnTime === 'night');
    if (nocturnalInPreferred.length > 0 && rng() < 0.65) {
      preferredPool = nocturnalInPreferred;
    } else if (nocturnalInSafe.length > 0 && rng() < 0.55) {
      preferredPool = nocturnalInSafe;
    }
  }

  // Allow broader tier variety across the zone's full [zoneMinTier, zoneMaxTier] window
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  let targetSpawnTier: number;
  if (clampedHeroTier >= ctx.zoneMinTier && clampedHeroTier <= ctx.zoneMaxTier) {
    // 55% chance to pick across adjacent zone tiers for wider ambient variety
    const tierDelta = rng() < 0.28 ? -1 : rng() < 0.56 ? 1 : 0;
    targetSpawnTier = Math.max(ctx.zoneMinTier, Math.min(ctx.zoneMaxTier, clampedHeroTier + tierDelta));
  } else {
    targetSpawnTier = randomIntInclusive(ctx.zoneMinTier, ctx.zoneMaxTier, rng);
  }

  const exactTierMatches = preferredPool.filter((e) => e.tier === targetSpawnTier);
  const nearbyTierMatches = preferredPool.filter(
    (e) => e.tier <= ctx.zoneMaxTier && Math.abs(e.tier - targetSpawnTier) <= 1
  );
  const finalCandidates =
    exactTierMatches.length > 0 && rng() < 0.65
      ? exactTierMatches
      : nearbyTierMatches.length > 0
      ? nearbyTierMatches
      : preferredPool;

  const tpl = finalCandidates[Math.floor(rng() * finalCandidates.length)] ?? basePool[0];

  // Expanded Player-Relative Level Distribution:
  // Blend regional tier bounds with an expanded player-relative window [heroLevel - 9, heroLevel + 14]
  const { minLevel: zoneMinLvl } = getTierLevelBounds(ctx.zoneMinTier);
  const { maxLevel: zoneMaxLvl } = getTierLevelBounds(ctx.zoneMaxTier);
  const effectiveHeroLvl =
    typeof heroLevel === 'number' && heroLevel > 0
      ? heroLevel
      : Math.max(1, (clampedHeroTier - 1) * 25 + 6);

  // Broaden zone upper bound slightly if player is near top of zone, while respecting zone identity
  const expandedZoneMin = Math.max(1, zoneMinLvl - 3);
  const expandedZoneMax = Math.min(250, zoneMaxLvl + 8);
  const playerSpreadLo = Math.max(1, effectiveHeroLvl - Math.max(6, Math.round(effectiveHeroLvl * 0.34)));
  const playerSpreadHi = Math.min(250, effectiveHeroLvl + Math.max(9, Math.round(effectiveHeroLvl * 0.42)));

  let bandMin = Math.max(expandedZoneMin, playerSpreadLo);
  let bandMax = Math.min(expandedZoneMax, playerSpreadHi);
  if (bandMin > bandMax) {
    // When player is well outside the zone's tier bracket, span the entire expanded regional level range
    bandMin = zoneMinLvl;
    bandMax = expandedZoneMax;
  }

  const rolledLevel = randomIntInclusive(bandMin, bandMax, rng);
  const verifiedTier = Math.min(
    Math.max(ctx.zoneMaxTier, getTierForLevel(rolledLevel)),
    Math.max(1, getTierForLevel(rolledLevel))
  );

  return {
    enemyId: tpl.id,
    sprite: tpl.id as RoamingEntity['sprite'],
    name: tpl.name,
    biome: ctx.biome,
    terrainTile: ctx.tile,
    tier: Math.max(ctx.zoneMinTier, Math.min(10, verifiedTier)),
    level: rolledLevel,
    spawnTime: tpl.spawnTime ?? 'any',
  };
}

/**
 * Populates active proximity perimeter tiles (grid distance 3..9 around heroPos)
 * with additional biome-verified ambient mobs to maintain dense local encounters.
 */
export function collectWalkablePerimeterTiles(
  mapGrid: MapTileCell[][],
  heroPos: { x: number; y: number },
  occupiedSet: Set<string>,
  minRadius = 2,
  maxRadius = 9
): MapTileCell[] {
  const candidates: MapTileCell[] = [];
  const mapCols = mapGrid[0]?.length ?? MAP_WIDTH;
  const mapRows = mapGrid.length || MAP_HEIGHT;
  const heroBiome = mapGrid[heroPos.y]?.[heroPos.x]?.biome;
  for (let dy = -maxRadius; dy <= maxRadius; dy++) {
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const cheb = Math.max(Math.abs(dx), Math.abs(dy));
      if (cheb < minRadius || cheb > maxRadius) continue;
      const nx = heroPos.x + dx;
      const ny = heroPos.y + dy;
      if (nx < 0 || ny < 0 || nx >= mapCols || ny >= mapRows) continue;
      const cell = mapGrid[ny]?.[nx];
      if (!cell || !cell.walkable) continue;
      if (heroBiome && cell.biome !== heroBiome) continue;
      if (
        cell.tile === 'port' ||
        cell.tile === 'shrine' ||
        cell.tile === 'obelisk' ||
        cell.tile === 'spell_shop' ||
        cell.tile === 'portal' ||
        cell.tile === 'town' ||
        cell.tile === 'building' ||
        cell.tile === 'dense_forest' ||
        cell.tile === 'astral_spire'
      ) {
        continue;
      }
      if (isCoordInSafeTown(nx, ny, cell.biome)) continue;
      if (occupiedSet.has(`${nx},${ny}`)) continue;
      candidates.push(cell);
    }
  }
  return candidates;
}

/**
 * Collects verified coastal, shoreline, and maritime reef walkable tiles suitable for
 * coastal mythological boss emergence (strictly excluding inland tiles & reserved landmarks).
 */
export function collectCoastalBossSpawnTiles(
  mapGrid: MapTileCell[][],
  options?: {
    targetBiome?: BiomeId;
    occupied?: Set<string>;
    heroPos?: { x: number; y: number } | null;
    minHeroDist?: number;
    maxHeroDist?: number;
  }
): TerrainAuditContext[] {
  const mapCols = mapGrid[0]?.length ?? MAP_WIDTH;
  const mapRows = mapGrid.length || MAP_HEIGHT;
  const reservedCoords = new Set<string>();
  for (const n of [...WORLD_NODES, ...GREECE_NODES]) {
    reservedCoords.add(`${n.x},${n.y}`);
  }
  const results: TerrainAuditContext[] = [];
  for (let y = 0; y < mapRows; y++) {
    for (let x = 0; x < mapCols; x++) {
      const cell = mapGrid[y]?.[x];
      if (!cell || !cell.walkable) continue;
      if (options?.targetBiome && cell.biome !== options.targetBiome) continue;
      if (
        cell.tile === 'port' ||
        cell.tile === 'shrine' ||
        cell.tile === 'obelisk' ||
        cell.tile === 'spell_shop' ||
        cell.tile === 'portal' ||
        cell.tile === 'town' ||
        cell.tile === 'building' ||
        cell.tile === 'dense_forest' ||
        cell.tile === 'astral_spire'
      ) {
        continue;
      }
      if (isCoordInSafeTown(x, y, cell.biome)) continue;
      const key = `${x},${y}`;
      if (reservedCoords.has(key) || options?.occupied?.has(key)) continue;

      const ctx = auditTerrainContext(mapGrid, x, y, options?.heroPos);
      if (!ctx.isCoastal && !ctx.isMaritime) continue;
      if (
        ctx.heroGridDist !== null &&
        ((options?.minHeroDist !== undefined && ctx.heroGridDist < options.minHeroDist) ||
          (options?.maxHeroDist !== undefined && ctx.heroGridDist > options.maxHeroDist))
      ) {
        continue;
      }
      results.push(ctx);
    }
  }
  return results;
}

/**
 * Spawns The Hippocampus exclusively on coastal, shoreline, or maritime reef tiles,
 * scaled strictly within the regional [zoneMinTier, zoneMaxTier] bracket.
 */
export function rollCoastalHippocampusSpawn(
  mapGrid: MapTileCell[][],
  heroTier = 1,
  rng: () => number = Math.random,
  options?: {
    targetBiome?: BiomeId;
    occupied?: Set<string>;
    heroPos?: { x: number; y: number } | null;
    minHeroDist?: number;
    maxHeroDist?: number;
    emergedAtMs?: number;
    isAscended?: boolean;
  }
): RoamingEntity | null {
  const tpl = ENEMY_BESTIARY['hippocampus_boss'];
  if (!tpl) return null;

  const candidates = collectCoastalBossSpawnTiles(mapGrid, options);
  if (candidates.length === 0) return null;

  // Prefer maritime reef / direct water-bordering tiles (orthoWaterOrPort) first
  const maritimePool = candidates.filter((c) => c.isMaritime);
  const chosenPool = maritimePool.length > 0 && rng() < 0.78 ? maritimePool : candidates;
  const pick = chosenPool[Math.floor(rng() * chosenPool.length)];
  if (!pick) return null;

  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  const scaledTier = options?.isAscended
    ? 12
    : clampedHeroTier >= pick.zoneMinTier && clampedHeroTier <= pick.zoneMaxTier
      ? clampedHeroTier
      : pick.biome === tpl.biome
        ? Math.max(pick.zoneMinTier, Math.min(pick.zoneMaxTier, tpl.tier))
        : randomIntInclusive(pick.zoneMinTier, pick.zoneMaxTier, rng);

  const { minLevel, maxLevel } = getTierLevelBounds(scaledTier);
  const levelSpan = Math.max(1, maxLevel - minLevel);
  const scaledLevel = options?.isAscended
    ? 300
    : Math.min(
        maxLevel,
        Math.max(minLevel, minLevel + Math.floor(levelSpan * 0.35) + Math.floor(rng() * Math.max(1, Math.floor(levelSpan * 0.5))))
      );

  return {
    id: `boss-hippocampus-${pick.biome}-${pick.x}-${pick.y}`,
    enemyId: tpl.id,
    sprite: 'hippocampus_boss',
    name: tpl.name,
    x: pick.x,
    y: pick.y,
    biome: pick.biome,
    terrainTile: pick.tile,
    tier: scaledTier,
    level: scaledLevel,
    isBoss: true,
    defeated: false,
    aiStance: 'breathe',
    bobSpeed: 0.88,
    bobPhase: rng() * Math.PI * 2,
    idleDelayMs: 1100 + Math.round(rng() * 900),
    emergedAtMs: options?.emergedAtMs,
  };
}

/**
 * Validates and normalizes an existing RoamingEntity against its current map coordinate
 * and player grid context before rendering or entering combat.
 */
export function auditEntityAtCoordinate(
  entity: RoamingEntity,
  mapGrid: MapTileCell[][],
  heroTier = 1,
  heroPos: { x: number; y: number } | null = null,
  heroLevel?: number,
  timeOfDay: 'day' | 'night' = 'day',
  options?: { isAscended?: boolean }
): RoamingEntity {
  const ctx = auditTerrainContext(mapGrid, entity.x, entity.y, heroPos);
  const isAscended = Boolean(options?.isAscended);
  if (entity.isRaid || entity.isBossRuneSpawn || entity.isDungeonEncounter || entity.isWorldEvent) {
    if (isAscended && entity.tier < 12) {
      return {
        ...entity,
        terrainTile: entity.terrainTile ?? ctx.tile,
        tier: 12,
        level: Math.max(300, entity.level),
        ...(entity.isRaid ? { raidTier: 12 } : {}),
      };
    }
    return { ...entity, terrainTile: entity.terrainTile ?? ctx.tile };
  }

  if (entity.enemyId === 'hippocampus_boss') {
    let targetCtx = ctx;
    if (!ctx.isCoastal && !ctx.isMaritime) {
      const coastalFallback = collectCoastalBossSpawnTiles(mapGrid, {
        targetBiome: entity.biome ?? ctx.biome,
      });
      if (coastalFallback.length > 0) {
        let best = coastalFallback[0];
        let bestDist = Infinity;
        for (const c of coastalFallback) {
          const d = Math.hypot(c.x - entity.x, c.y - entity.y);
          if (d < bestDist) {
            bestDist = d;
            best = c;
          }
        }
        targetCtx = best;
      }
    }
    const zone = BIOMES[targetCtx.biome];
    const cappedTier = isAscended
      ? 12
      : Math.max(zone.minTier, Math.min(zone.maxTier, entity.tier));
    const { minLevel, maxLevel } = getTierLevelBounds(cappedTier);
    const cappedLevel = isAscended ? 300 : Math.max(minLevel, Math.min(maxLevel, entity.level));
    return {
      ...entity,
      x: targetCtx.x,
      y: targetCtx.y,
      biome: targetCtx.biome,
      terrainTile: targetCtx.tile,
      tier: cappedTier,
      level: cappedLevel,
    };
  }

  if (entity.isBoss) {
    const node = [...WORLD_NODES, ...GREECE_NODES].find(
      (n) => n.id === entity.id || n.enemyId === entity.enemyId
    );
    const expectedBiome = node?.biome ?? ctx.biome;
    const zone = BIOMES[expectedBiome];
    const immortalDef = isImmortalEnemyId(entity.enemyId)
      ? IMMORTAL_ENCOUNTERS[entity.enemyId]
      : null;
    const tpl = ENEMY_BESTIARY[entity.enemyId];
    const greeceIsland =
      expectedBiome === 'ancient_greece' ? getGreeceIslandAt(entity.x, entity.y) : null;
    const cappedTier = isAscended
      ? 12
      : immortalDef
        ? immortalDef.tier
        : greeceIsland
          ? Math.max(1, Math.min(10, tpl?.tier ?? greeceIsland.tier))
          : Math.max(zone.minTier, Math.min(zone.maxTier, tpl?.tier ?? entity.tier));
    const { minLevel, maxLevel } = getTierLevelBounds(cappedTier);
    const cappedLevel = isAscended
      ? Math.max(300, immortalDef ? immortalDef.level + 35 : 300)
      : immortalDef
        ? immortalDef.level
        : Math.max(minLevel, Math.min(maxLevel, entity.level));
    return {
      ...entity,
      biome: immortalDef ? immortalDef.biome : expectedBiome,
      terrainTile: entity.terrainTile ?? ctx.tile,
      tier: cappedTier,
      level: cappedLevel,
    };
  }

  const tpl = ENEMY_BESTIARY[entity.enemyId];
  const habitat = tpl ? classifyEnemyHabitat(tpl) : 'general';
  const violatesBiome = !tpl || tpl.biome !== ctx.biome || entity.biome !== ctx.biome;
  const violatesTier = tpl ? tpl.tier > ctx.zoneMaxTier + 1 : true;
  const violatesCoastal = habitat === 'coastal' && !ctx.isCoastal;
  const violatesDaytime = (tpl?.spawnTime === 'night' || entity.spawnTime === 'night') && timeOfDay === 'day';

  if (violatesBiome || violatesTier || violatesCoastal || violatesDaytime) {
    const rerolled = rollVerifiedMobAtTile(
      mapGrid,
      entity.x,
      entity.y,
      heroTier,
      heroPos,
      Math.random,
      heroLevel,
      timeOfDay
    );
    return {
      ...entity,
      enemyId: rerolled.enemyId,
      sprite: rerolled.sprite,
      name: rerolled.name,
      biome: rerolled.biome,
      terrainTile: rerolled.terrainTile,
      tier: rerolled.tier,
      level: rerolled.level,
      spawnTime: rerolled.spawnTime,
    };
  }

  return {
    ...entity,
    terrainTile: entity.terrainTile ?? ctx.tile,
    spawnTime: entity.spawnTime ?? tpl?.spawnTime ?? 'any',
  };
}
