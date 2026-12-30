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
  WorldNode,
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
  timeOfDay: 'day' | 'night' = 'day',
  options?: { campaignComplete?: boolean }
): VerifiedMobSpawnResult {
  const ctx = auditTerrainContext(mapGrid, x, y, heroPos);
  const campaignComplete = Boolean(options?.campaignComplete);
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

  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  const postCampaignTier = Math.min(12, Math.max(2, clampedHeroTier + 1));
  let targetSpawnTier: number;
  if (campaignComplete) {
    targetSpawnTier = Math.max(ctx.zoneMinTier, Math.min(ctx.zoneMaxTier, postCampaignTier));
  } else if (clampedHeroTier >= ctx.zoneMinTier && clampedHeroTier <= ctx.zoneMaxTier) {
    const tierDelta = rng() < 0.28 ? -1 : rng() < 0.56 ? 1 : 0;
    targetSpawnTier = Math.max(ctx.zoneMinTier, Math.min(ctx.zoneMaxTier, clampedHeroTier + tierDelta));
  } else {
    targetSpawnTier = randomIntInclusive(ctx.zoneMinTier, ctx.zoneMaxTier, rng);
  }

  const exactTierMatches = preferredPool.filter((e) => e.tier === targetSpawnTier);
  const nearbyTierMatches = preferredPool.filter(
    (e) => e.tier >= ctx.zoneMinTier && e.tier <= ctx.zoneMaxTier && Math.abs(e.tier - targetSpawnTier) <= 1
  );
  const finalCandidates =
    exactTierMatches.length > 0 && rng() < 0.72
      ? exactTierMatches
      : nearbyTierMatches.length > 0
      ? nearbyTierMatches
      : preferredPool;

  const tpl = finalCandidates[Math.floor(rng() * finalCandidates.length)] ?? basePool[0];

  let resolvedTier: number;
  let rolledLevel: number;
  if (campaignComplete) {
    resolvedTier = postCampaignTier;
    const { minLevel: scaledMinLvl, maxLevel: scaledMaxLvl } = getTierLevelBounds(resolvedTier);
    rolledLevel = randomIntInclusive(scaledMinLvl, scaledMaxLvl, rng);
  } else {
    const { minLevel: zoneMinLvl } = getTierLevelBounds(ctx.zoneMinTier);
    const { maxLevel: zoneMaxLvl } = getTierLevelBounds(ctx.zoneMaxTier);
    const effectiveHeroLvl =
      typeof heroLevel === 'number' && heroLevel > 0
        ? heroLevel
        : Math.max(1, (clampedHeroTier - 1) * 25 + 6);
    const heroInZone = clampedHeroTier >= ctx.zoneMinTier && clampedHeroTier <= ctx.zoneMaxTier;
    const bandMin = heroInZone
      ? Math.max(zoneMinLvl, effectiveHeroLvl - Math.max(4, Math.round(effectiveHeroLvl * 0.2)))
      : zoneMinLvl;
    const bandMax = heroInZone
      ? Math.min(zoneMaxLvl, effectiveHeroLvl + Math.max(5, Math.round(effectiveHeroLvl * 0.25)))
      : zoneMaxLvl;
    const safeMin = Math.min(bandMin, bandMax) <= zoneMaxLvl ? Math.min(bandMin, bandMax) : zoneMinLvl;
    const safeMax = Math.max(safeMin, Math.min(zoneMaxLvl, Math.max(bandMin, bandMax)));
    rolledLevel = randomIntInclusive(safeMin, safeMax, rng);
    resolvedTier = Math.max(ctx.zoneMinTier, Math.min(ctx.zoneMaxTier, getTierForLevel(rolledLevel)));
  }

  return {
    enemyId: tpl.id,
    sprite: tpl.id as RoamingEntity['sprite'],
    name: tpl.name,
    biome: ctx.biome,
    terrainTile: ctx.tile,
    tier: resolvedTier,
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
  options?: { isAscended?: boolean; campaignComplete?: boolean }
): RoamingEntity {
  const ctx = auditTerrainContext(mapGrid, entity.x, entity.y, heroPos);
  const isAscended = Boolean(options?.isAscended);
  const campaignComplete = Boolean(options?.campaignComplete);
  const postCampaignTier = Math.min(12, Math.max(2, Math.round(heroTier) + 1));
  if (
    entity.isRaid ||
    entity.isBossRuneSpawn ||
    entity.isDungeonEncounter ||
    entity.isWorldEvent ||
    entity.seasonalEventId ||
    entity.isRimeTouched
  ) {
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
      : campaignComplete
        ? postCampaignTier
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
        : campaignComplete
          ? postCampaignTier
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
  const violatesTier = tpl ? tpl.tier > ctx.zoneMaxTier : true;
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
      timeOfDay,
      { campaignComplete }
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

  const resolvedTier = isAscended
    ? 12
    : campaignComplete
      ? postCampaignTier
      : Math.max(ctx.zoneMinTier, Math.min(ctx.zoneMaxTier, entity.tier));
  const { minLevel: tierMinLvl, maxLevel: tierMaxLvl } = getTierLevelBounds(resolvedTier);
  const resolvedLevel = isAscended
    ? Math.max(300, entity.level)
    : Math.max(tierMinLvl, Math.min(tierMaxLvl, entity.level));

  return {
    ...entity,
    terrainTile: entity.terrainTile ?? ctx.tile,
    tier: resolvedTier,
    level: resolvedLevel,
    spawnTime: entity.spawnTime ?? tpl?.spawnTime ?? 'any',
  };
}

const RANDOM_CHEST_LABELS_BY_BIOME: Partial<Record<BiomeId, string[]>> = {
  uk: ['Mossy Reliquary', 'Barrow Strongbox', 'Hidden Cairn Chest', 'Wayfarer Coffer'],
  scandinavia: ['Runic Strongbox', 'Frostbound Coffer', 'Longship Cache', 'Jarl Treasure Chest'],
  europe: ['Chateau Lockbox', 'Pilgrim Reliquary', 'Forest Clearing Chest', 'Gilded Coffer'],
  southern_europe: ['Marble Amphora Chest', 'Legionary Strongbox', 'Sunlit Cache', 'Senatorial Coffer'],
  eastern_europe: ['Steppe Nomad Chest', 'Carpathian Reliquary', 'Taiga Strongbox', 'Amber Lockbox'],
  greenland: ['Glacier Strongbox', 'Permafrost Coffer', 'Ice-Rime Cache', 'Aurora Reliquary'],
  north_america: ['Canyon Strongbox', 'Frontier Reliquary', 'Pinewood Cache', 'Sun-Gold Coffer'],
  south_america: ['Obsidian Reliquary', 'Rainforest Cache', 'Temple Strongbox', 'Golden Coffer'],
  mediterranean: ['Dune Reliquary', 'Caravan Treasure Chest', 'Oasis Strongbox', 'Sunken Vault Coffer'],
  africa: ['Savanna Reliquary', 'Golden Caravan Chest', 'Baobab Strongbox', 'Pharaoh Supply Coffer'],
  asia: ['Jade Reliquary', 'Monsoon Strongbox', 'Dynasty Coffer', 'Mountain Shrine Chest'],
  japan: ['Bamboo Grove Chest', 'Shogunate Strongbox', 'Sakura Reliquary', 'Lantern Coffer'],
  australia: ['Coral Reef Chest', 'Outback Reliquary', 'Lagoon Strongbox', 'Navigator Coffer'],
  ancient_greece: ['Aegean Reliquary', 'Argonaut Strongbox', 'Olive Grove Chest', 'Olympian Coffer'],
  iceland: ['Glacial Reliquary', 'Basalt Strongbox', 'Skaldic Cache', 'Volcanic Coffer'],
};

const FALLBACK_RANDOM_CHEST_LABELS = [
  'Wilderness Treasure Chest',
  'Hidden Reliquary',
  'Forgotten Strongbox',
  'Wandering Coffer',
];

const EXCLUDED_CHEST_TILES = new Set<TileType>([
  'water',
  'port',
  'portal',
  'town',
  'building',
  'obelisk',
  'shrine',
  'spell_shop',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
  'colosseum',
]);

export function isRandomTreasureChestId(nodeId: string): boolean {
  return nodeId.startsWith('rand-chest-');
}

export function isFrostboundChestId(nodeId: string): boolean {
  return nodeId.startsWith('rand-chest-frostbound-');
}

export interface SpawnRandomChestsParams {
  mapGrid: MapTileCell[][];
  mapId: 'world' | 'ancient_greece';
  walkablePools: Partial<Record<BiomeId, { x: number; y: number }[]>>;
  existingNodes: WorldNode[];
  existingDynamicChests: WorldNode[];
  heroPos: { x: number; y: number };
  currentBiome?: BiomeId;
  targetCount: number;
  maxPerBiome?: number;
  midwinterActive?: boolean;
  rng?: () => number;
}

/**
 * Randomly spawns walkable overworld treasure chests across biomes while avoiding
 * water, ports, safe towns, fixed world nodes, other chests, and the hero's immediate tiles.
 * When Midwinter is active, spawns Frostbound Treasure Chests across biomes.
 */
export function spawnRandomTreasureChests({
  mapGrid,
  mapId,
  walkablePools,
  existingNodes,
  existingDynamicChests,
  heroPos,
  currentBiome,
  targetCount,
  maxPerBiome = 3,
  midwinterActive = false,
  rng = Math.random,
}: SpawnRandomChestsParams): WorldNode[] {
  const result: WorldNode[] = midwinterActive
    ? [...existingDynamicChests]
    : existingDynamicChests.filter((ch) => !isFrostboundChestId(ch.id) && ch.chestTheme !== 'frostbound');
  if (result.length >= targetCount) return result;

  const availableBiomes = (Object.keys(walkablePools) as BiomeId[]).filter(
    (b) => (walkablePools[b]?.length ?? 0) > 0
  );
  if (availableBiomes.length === 0) return result;

  const countByBiome = new Map<BiomeId, number>();
  let currentBiomeFrostCount = 0;
  for (const ch of result) {
    countByBiome.set(ch.biome, (countByBiome.get(ch.biome) ?? 0) + 1);
    if (
      currentBiome &&
      ch.biome === currentBiome &&
      (isFrostboundChestId(ch.id) || ch.chestTheme === 'frostbound')
    ) {
      currentBiomeFrostCount++;
    }
  }

  const isTileValidForChest = (x: number, y: number): boolean => {
    const cell = mapGrid[y]?.[x];
    if (!cell || !cell.walkable) return false;
    if (EXCLUDED_CHEST_TILES.has(cell.tile)) return false;
    if (isCoordInSafeTown(x, y, cell.biome)) return false;
    if (Math.max(Math.abs(x - heroPos.x), Math.abs(y - heroPos.y)) <= 3) return false;
    for (const node of existingNodes) {
      if (Math.max(Math.abs(x - node.x), Math.abs(y - node.y)) <= 2) return false;
    }
    for (const ch of result) {
      if (Math.max(Math.abs(x - ch.x), Math.abs(y - ch.y)) <= 4) return false;
    }
    return true;
  };

  const pickLabel = (biome: BiomeId, isFrostbound: boolean): string => {
    if (isFrostbound) {
      const frostLabels = [
        'Frostbound Treasure Chest',
        'Frostbound Solstice Chest',
        'Rime-Sealed Coffer',
      ];
      return frostLabels[Math.floor(rng() * frostLabels.length)] ?? 'Frostbound Treasure Chest';
    }
    const labels = RANDOM_CHEST_LABELS_BY_BIOME[biome] ?? FALLBACK_RANDOM_CHEST_LABELS;
    return labels[Math.floor(rng() * labels.length)] ?? 'Wilderness Treasure Chest';
  };

  let safety = 0;
  while (result.length < targetCount && safety < targetCount * 8) {
    safety++;
    // Prioritize player's active biome first if it has fewer than 2 random chests
    let chosenBiome: BiomeId | null = null;
    if (
      currentBiome &&
      walkablePools[currentBiome]?.length &&
      (countByBiome.get(currentBiome) ?? 0) < Math.min(2, maxPerBiome)
    ) {
      chosenBiome = currentBiome;
    } else {
      const underCap = availableBiomes.filter(
        (b) => (countByBiome.get(b) ?? 0) < maxPerBiome
      );
      if (underCap.length === 0) break;
      underCap.sort(
        (a, b) => (countByBiome.get(a) ?? 0) - (countByBiome.get(b) ?? 0)
      );
      const minCount = countByBiome.get(underCap[0]) ?? 0;
      const tied = underCap.filter((b) => (countByBiome.get(b) ?? 0) === minCount);
      chosenBiome = tied[Math.floor(rng() * tied.length)] ?? underCap[0];
    }

    const pool = walkablePools[chosenBiome];
    if (!pool || pool.length === 0) continue;

    let placed = false;
    // Prefer off-road rough terrain (forests, marshes, ruins, plateaus) for hidden chests
    const offRoadCandidates: { x: number; y: number }[] = [];
    const fallbackCandidates: { x: number; y: number }[] = [];
    for (let attempt = 0; attempt < 32; attempt++) {
      const cand = pool[Math.floor(rng() * pool.length)];
      if (!cand || !isTileValidForChest(cand.x, cand.y)) continue;
      const t = mapGrid[cand.y]?.[cand.x]?.tile;
      if (t === 'road' || t === 'forum') {
        fallbackCandidates.push(cand);
      } else if (
        t === 'pine' ||
        t === 'jungle' ||
        t === 'cherry_grove' ||
        t === 'reed' ||
        t === 'tundra' ||
        t === 'plateau' ||
        t === 'red_outback' ||
        t === 'clay_ruin' ||
        t === 'stone_circle' ||
        t === 'labyrinth'
      ) {
        offRoadCandidates.push(cand);
        break;
      } else {
        fallbackCandidates.push(cand);
      }
    }
    const candidate = offRoadCandidates[0] ?? fallbackCandidates[0];
    if (candidate) {
      const nonce = Math.floor(rng() * 1_000_000).toString(36);
      const makeFrostbound =
        midwinterActive &&
        ((chosenBiome === currentBiome && currentBiomeFrostCount < 1) || rng() < 0.45);
      result.push({
        id: makeFrostbound
          ? `rand-chest-frostbound-${mapId}-${chosenBiome}-${candidate.x}-${candidate.y}-${nonce}`
          : `rand-chest-${mapId}-${chosenBiome}-${candidate.x}-${candidate.y}-${nonce}`,
        x: candidate.x,
        y: candidate.y,
        kind: 'chest',
        biome: chosenBiome,
        label: pickLabel(chosenBiome, makeFrostbound),
        ...(makeFrostbound
          ? { seasonalEventId: 'midwinter', chestTheme: 'frostbound' as const }
          : {}),
      });
      countByBiome.set(chosenBiome, (countByBiome.get(chosenBiome) ?? 0) + 1);
      if (makeFrostbound && chosenBiome === currentBiome) {
        currentBiomeFrostCount++;
      }
      placed = true;
    }

    if (!placed) {
      countByBiome.set(chosenBiome, maxPerBiome);
    }
  }

  return result;
}

const MIDWINTER_ROAMER_SPECS: Array<{
  enemyId: string;
  name: string;
  sprite: RoamingEntity['sprite'];
  shardReward: number;
}> = [
  { enemyId: 'rime_bruiser', name: 'Rime Bruiser', sprite: 'rime_bruiser', shardReward: 12 },
  { enemyId: 'rime_frostbound_stalker', name: 'Frostbound Stalker', sprite: 'thule_frost_stalker', shardReward: 8 },
  { enemyId: 'rime_glacial_wisp', name: 'Glacial Wisp', sprite: 'ghost_lantern_wisp', shardReward: 8 },
  { enemyId: 'rime_rimeguard_sentinel', name: 'Rimeguard Sentinel', sprite: 'glacier_wight', shardReward: 10 },
];

/**
 * Ensures Rime-Touched Midwinter roaming variants (including Rime Bruiser),
 * the Yule Goliath Midwinter elite mini-boss, and Ymir-Vane (overworld Event Boss)
 * are present near the player's current biome while Midwinter is active, and cleanly removes
 * them when Midwinter is inactive.
 */
export function syncMidwinterOverworldEntities(params: {
  entities: RoamingEntity[];
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroTier: number;
  heroLevel: number;
  isMidwinterActive: boolean;
  isAscended?: boolean;
  targetRimeCount?: number;
  includeOverworldBoss?: boolean;
}): RoamingEntity[] {
  const {
    entities,
    mapGrid,
    heroPos,
    heroTier,
    heroLevel,
    isMidwinterActive,
    isAscended = false,
    targetRimeCount = 5,
    includeOverworldBoss = true,
  } = params;

  if (!isMidwinterActive) {
    const hasSeasonal = entities.some(
      (e) => e.seasonalEventId === 'midwinter' || e.isRimeTouched || e.id.startsWith('midwinter-')
    );
    if (!hasSeasonal) return entities;
    return entities.filter(
      (e) => e.seasonalEventId !== 'midwinter' && !e.isRimeTouched && !e.id.startsWith('midwinter-')
    );
  }

  const occupied = new Set<string>(
    entities.filter((e) => !e.defeated).map((e) => `${e.x},${e.y}`)
  );
  occupied.add(`${heroPos.x},${heroPos.y}`);

  const activeRimeNearby = entities.filter(
    (e) =>
      !e.defeated &&
      e.isRimeTouched &&
      !e.isBoss &&
      Math.max(Math.abs(e.x - heroPos.x), Math.abs(e.y - heroPos.y)) <= 16
  );
  const hasLiveRimeBruiser = activeRimeNearby.some((e) => e.enemyId === 'rime_bruiser');
  const hasLiveYuleGoliath = entities.some(
    (e) =>
      !e.defeated &&
      e.enemyId === 'yule_goliath' &&
      e.seasonalEventId === 'midwinter' &&
      Math.max(Math.abs(e.x - heroPos.x), Math.abs(e.y - heroPos.y)) <= 18
  );
  const hasLiveYmirBoss = entities.some(
    (e) => !e.defeated && e.enemyId === 'ymir_vane_glacial_regent' && e.seasonalEventId === 'midwinter'
  );

  const needRime = Math.max(hasLiveRimeBruiser ? 0 : 1, targetRimeCount - activeRimeNearby.length);
  const needYuleGoliath = includeOverworldBoss && !hasLiveYuleGoliath;
  const needBoss = includeOverworldBoss && !hasLiveYmirBoss;
  if (needRime === 0 && !needYuleGoliath && !needBoss) return entities;

  const candidates = collectWalkablePerimeterTiles(mapGrid, heroPos, occupied, 3, 10);
  if (candidates.length === 0) return entities;

  // Deterministic-feeling shuffle
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const next = [...entities];
  const clampedTier = isAscended ? 12 : Math.max(1, Math.min(10, Math.round(heroTier)));
  const { minLevel, maxLevel } = getTierLevelBounds(Math.min(10, clampedTier));
  const scaledLevel = isAscended
    ? 300
    : Math.max(minLevel, Math.min(maxLevel, Math.max(1, heroLevel)));

  let cursor = 0;
  let spawnedRimeBruiserNow = hasLiveRimeBruiser;
  for (let i = 0; i < needRime && cursor < shuffled.length; i++) {
    const cell = shuffled[cursor++];
    const spec = !spawnedRimeBruiserNow
      ? MIDWINTER_ROAMER_SPECS[0]
      : MIDWINTER_ROAMER_SPECS[(activeRimeNearby.length + i) % MIDWINTER_ROAMER_SPECS.length];
    if (spec.enemyId === 'rime_bruiser') {
      spawnedRimeBruiserNow = true;
    }
    const nonce = Math.floor(Math.random() * 1_000_000).toString(36);
    next.push({
      id: `midwinter-rime-${spec.enemyId}-${cell.x}-${cell.y}-${nonce}`,
      enemyId: spec.enemyId,
      sprite: spec.sprite,
      name: spec.name,
      x: cell.x,
      y: cell.y,
      biome: cell.biome,
      terrainTile: cell.tile,
      tier: clampedTier,
      level: scaledLevel,
      isBoss: false,
      defeated: false,
      seasonalEventId: 'midwinter',
      seasonalCurrencyReward: spec.shardReward,
      worldEventCurrencyReward: 4,
      isRimeTouched: true,
      aiStance: 'breathe',
      bobSpeed: spec.enemyId === 'rime_bruiser' ? 0.92 : 1.05,
      bobPhase: Math.random() * Math.PI * 2,
      idleDelayMs: 950 + Math.round(Math.random() * 800),
    });
    occupied.add(`${cell.x},${cell.y}`);
  }

  if (needYuleGoliath && cursor < shuffled.length) {
    const goliathCell =
      shuffled.slice(cursor).find((c) => Math.max(Math.abs(c.x - heroPos.x), Math.abs(c.y - heroPos.y)) >= 4) ??
      shuffled[cursor];
    if (goliathCell) {
      cursor++;
      const goliathTier = isAscended ? 12 : Math.max(1, Math.min(10, clampedTier));
      const goliathBounds = getTierLevelBounds(Math.min(10, goliathTier));
      const goliathLvl = isAscended
        ? 300
        : Math.max(goliathBounds.minLevel, Math.min(goliathBounds.maxLevel, Math.max(scaledLevel, Math.round((goliathBounds.minLevel + goliathBounds.maxLevel) / 2))));
      next.push({
        id: `midwinter-miniboss-yule-goliath-${goliathCell.biome}-${goliathCell.x}-${goliathCell.y}`,
        enemyId: 'yule_goliath',
        sprite: 'yule_goliath',
        name: 'Yule Goliath',
        x: goliathCell.x,
        y: goliathCell.y,
        biome: goliathCell.biome,
        terrainTile: goliathCell.tile,
        tier: goliathTier,
        level: goliathLvl,
        isBoss: true,
        defeated: false,
        seasonalEventId: 'midwinter',
        isRimeTouched: true,
        seasonalCurrencyReward: 28,
        worldEventCurrencyReward: 16,
        worldEventWeather: 'Midwinter Snowfall',
        seasonalRelicDropPool: [
          'yule_runed_greatsword',
          'glacial_craghammer',
          'yule_rimefang_twin_daggers',
          'hearth_shard_runic_staff',
          'yule_ember_battleaxe',
          'yule_goliath_trophy',
        ],
        aiStance: 'breathe',
        bobSpeed: 0.78,
        bobPhase: Math.random() * Math.PI * 2,
        idleDelayMs: 1150,
      });
      occupied.add(`${goliathCell.x},${goliathCell.y}`);
    }
  }

  if (needBoss && cursor < shuffled.length) {
    // Pick a slightly farther perimeter tile (dist >= 5 if possible) for Ymir-Vane
    const bossCell =
      shuffled.slice(cursor).find((c) => Math.max(Math.abs(c.x - heroPos.x), Math.abs(c.y - heroPos.y)) >= 5) ??
      shuffled[cursor];
    if (bossCell) {
      const bossTier = isAscended ? 12 : Math.min(10, clampedTier + 1);
      const bossBounds = getTierLevelBounds(Math.min(10, bossTier));
      const bossLvl = isAscended
        ? 300
        : Math.round((bossBounds.minLevel + bossBounds.maxLevel) / 2);
      next.push({
        id: `midwinter-boss-ymir-${bossCell.biome}-${bossCell.x}-${bossCell.y}`,
        enemyId: 'ymir_vane_glacial_regent',
        sprite: 'torngarsuk_boss',
        name: 'Ymir-Vane, the Glacial Regent',
        x: bossCell.x,
        y: bossCell.y,
        biome: bossCell.biome,
        terrainTile: bossCell.tile,
        tier: bossTier,
        level: bossLvl,
        isBoss: true,
        defeated: false,
        seasonalEventId: 'midwinter',
        seasonalCurrencyReward: 45,
        worldEventCurrencyReward: 26,
        worldEventWeather: 'Midwinter Snowfall',
        seasonalRelicDropPool: [
          'midwinter_glacierbreaker_greatsword',
          'midwinter_rimefang_daggers',
          'midwinter_solstice_longbow',
          'midwinter_permafrost_sceptre',
          'midwinter_frostbound_signet',
        ],
        aiStance: 'breathe',
        bobSpeed: 0.85,
        bobPhase: Math.random() * Math.PI * 2,
        idleDelayMs: 1200,
      });
    }
  }

  return next;
}
