import { isCoordInSafeTown, type MapTileCell, type WorldNode } from '../data/worldData';
import type { Direction4 } from '../data/artSpecData';
import type { CombatInitiativeMode, RoamingEntity } from '../types/game';
import { getClusteredLandmarkAt } from './overworldLandmarksAndTerrain';
import { findMobDetourWaypoint } from './overworldPathfinding';

export type MonsterBehaviorState =
  | 'patrol'
  | 'guard'
  | 'alert'
  | 'chase'
  | 'flee'
  | 'return'
  | 'intercept';

export type MonsterIndicatorKind = '?' | '!' | '!!' | 'flee' | 'guard' | null;

export interface MonsterRuntimeState {
  entityId: string;
  packId?: string;
  homeX: number;
  homeY: number;
  fx: number;
  fy: number;
  vx: number;
  vy: number;
  facingAngle: number;
  facingLeft: boolean;
  behavior: MonsterBehaviorState;
  isTerritorialGuard: boolean;
  guardAnchorX: number;
  guardAnchorY: number;
  waypointX: number;
  waypointY: number;
  waitUntilMs: number;
  alertStartedAtMs: number;
  indicator: MonsterIndicatorKind;
  indicatorUntilMs: number;
  lastAggroSoundMs: number;
  walkCycle: number;
  leashCooldownUntilMs: number;
  /** Cached micro-A* detour step when navigating around walls/boulders/trees */
  detourX?: number;
  detourY?: number;
  detourUntilMs?: number;
  stuckSec?: number;
}

export interface StepMonsterAiOptions {
  aiMap: Map<string, MonsterRuntimeState>;
  entities: RoamingEntity[];
  activeNodes: WorldNode[];
  mapGrid: MapTileCell[][];
  fogGrid: number[][];
  heroFx: number;
  heroFy: number;
  heroDir: Direction4;
  heroLevel: number;
  heroTier: number;
  inBattleEntityIds: string[];
  isModalOpen: boolean;
  isTownMap: boolean;
  isInstancedZone?: boolean;
  isMultiplayerGuest: boolean;
  postCombatGraceUntilMs: number;
  nowMs: number;
  dt: number;
}

export interface MonsterContactTrigger {
  entity: RoamingEntity;
  initiative: CombatInitiativeMode;
}

const AI_ACTIVE_RADIUS = 15;
const EVENT_ACTIVE_RADIUS = 24;
const PATROL_SPEED = 0.86;
const CHASE_SPEED = 2.28;
const INTERCEPT_SPEED = 2.48;
const FLEE_SPEED = 2.0;
const RETURN_SPEED = 1.65;
const NORMAL_LEASH_RADIUS = 6.8;
const GUARD_LEASH_RADIUS = 5.2;
const CHAMPION_LEASH_RADIUS = 9.0;
const BOSS_LEASH_RADIUS = 6.8;
const EVENT_LEASH_RADIUS = 24.0;
const CONTACT_ENGAGE_RADIUS = 0.76;
const CHAMPION_CONTACT_ENGAGE_RADIUS = 0.96;
const PACK_BROADCAST_RADIUS = 4.4;
const SAME_PACK_BROADCAST_RADIUS = 12.0;
const DEFENSIVE_RALLY_RADIUS = 4.8;
const CHAMPION_DETECT_RADIUS = 4.8;
const BOSS_DETECT_RADIUS = 4.2;
const MOB_COLLISION_RADIUS = 0.22;
const MOB_SEPARATION_DIST = 0.78;

/** Returns true for Elite Champions, Zone Bosses, or Blood Moon Bosses that auto-engage cleanly (excludes world-raid anchors) */
export function isChampionOrZoneBoss(ent: RoamingEntity): boolean {
  if (ent.isRaid) return false;
  return Boolean(ent.isRoamingChampion || ent.isBoss || ent.isBloodMoonBossSpawn || ent.isWorldEvent);
}

/**
 * Applies a per-mob re-aggro cooldown & clean return-to-post reset after combat ends or after escaping,
 * preventing surviving/nearby packs from immediately re-locking onto the player on the next frame.
 */
export function applyPostCombatDeaggroCooldown(
  aiMap: Map<string, MonsterRuntimeState>,
  heroFx: number,
  heroFy: number,
  nowMs: number,
  opts?: {
    engagedIds?: ReadonlyArray<string>;
    wasEscape?: boolean;
    radius?: number;
  }
): void {
  const engagedSet = new Set(opts?.engagedIds ?? []);
  const wasEscape = Boolean(opts?.wasEscape);
  const cooldownMs = wasEscape ? 6_200 : 4_200;
  const sweepRadius = opts?.radius ?? 6.0;

  for (const rt of aiMap.values()) {
    const dist = Math.hypot(rt.fx - heroFx, rt.fy - heroFy);
    const isActiveAggro =
      rt.behavior === 'alert' || rt.behavior === 'chase' || rt.behavior === 'intercept';
    if (engagedSet.has(rt.entityId) || isActiveAggro || dist <= sweepRadius) {
      rt.leashCooldownUntilMs = Math.max(rt.leashCooldownUntilMs, nowMs + cooldownMs);
      rt.behavior = Math.hypot(rt.fx - rt.homeX, rt.fy - rt.homeY) > 0.6 ? 'return' : rt.isTerritorialGuard ? 'guard' : 'patrol';
      rt.indicator = null;
      rt.indicatorUntilMs = 0;
      rt.detourUntilMs = 0;
      rt.vx = 0;
      rt.vy = 0;
    }
  }
}

function hashUnit(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function directionToVector(dir: Direction4): { x: number; y: number } {
  switch (dir) {
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'up':
      return { x: 0, y: -1 };
    case 'down':
    default:
      return { x: 0, y: 1 };
  }
}

function isMobTileWalkable(
  tx: number,
  ty: number,
  mapGrid: MapTileCell[][],
  _homeBiome: string,
  ignoreSafeTownCheck = false
): boolean {
  const cell = mapGrid[ty]?.[tx];
  if (!cell || !cell.walkable || cell.obstacle) return false;
  if (
    cell.tile === 'water' ||
    cell.tile === 'town' ||
    cell.tile === 'port' ||
    cell.tile === 'portal' ||
    cell.tile === 'building' ||
    cell.tile === 'astral_spire' ||
    cell.tile === 'pale_bastion' ||
    cell.tile === 'gates_tartarus'
  ) {
    return false;
  }
  if (!ignoreSafeTownCheck && isCoordInSafeTown(tx, ty, cell.biome)) return false;
  return true;
}

function canMobOccupy(
  fx: number,
  fy: number,
  mapGrid: MapTileCell[][],
  homeBiome: string,
  ignoreSafeTownCheck = false
): boolean {
  const r = MOB_COLLISION_RADIUS;
  return (
    isMobTileWalkable(Math.floor(fx - r), Math.floor(fy - r), mapGrid, homeBiome, ignoreSafeTownCheck) &&
    isMobTileWalkable(Math.floor(fx + r), Math.floor(fy - r), mapGrid, homeBiome, ignoreSafeTownCheck) &&
    isMobTileWalkable(Math.floor(fx - r), Math.floor(fy + r), mapGrid, homeBiome, ignoreSafeTownCheck) &&
    isMobTileWalkable(Math.floor(fx + r), Math.floor(fy + r), mapGrid, homeBiome, ignoreSafeTownCheck)
  );
}

/**
 * Checks whether a straight line of sight between (ax, ay) and (bx, by) is free of physical obstacles.
 */
function hasClearObstaclePath(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  mapGrid: MapTileCell[][],
  _homeBiome: string,
  ignoreSafeTownCheck = false
): boolean {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.min(14, Math.ceil(dist * 2.5));
  if (steps <= 1) return true;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const dStart = dist * t;
    const dEnd = dist * (1 - t);
    // Avoid blocking LOS on the mob's or hero's own starting edge tile
    if (dStart < 0.52 || dEnd < 0.42) continue;
    const sx = ax + (bx - ax) * t;
    const sy = ay + (by - ay) * t;
    const tx = Math.floor(sx);
    const ty = Math.floor(sy);
    const cell = mapGrid[ty]?.[tx];
    if (
      !cell ||
      !cell.walkable ||
      cell.obstacle ||
      cell.tile === 'water' ||
      cell.tile === 'building' ||
      cell.tile === 'mountain' ||
      cell.tile === 'dense_forest'
    ) {
      return false;
    }
    if (!ignoreSafeTownCheck && isCoordInSafeTown(tx, ty, cell.biome)) {
      return false;
    }
  }
  return true;
}

function findTerritorialGuardAnchor(
  ent: RoamingEntity,
  activeNodes: WorldNode[],
  mapGrid: MapTileCell[][]
): { x: number; y: number } | null {
  if (ent.isTerritorialGuard) {
    return { x: ent.x + 0.5, y: ent.y + 0.5 };
  }
  for (const node of activeNodes) {
    if (node.kind === 'chest' || node.kind === 'shrine' || node.kind === 'obelisk') {
      const d = Math.hypot(node.x - ent.x, node.y - ent.y);
      if (d <= 3.6) {
        return { x: node.x + 0.5, y: node.y + 0.5 };
      }
    }
  }
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const c = mapGrid[ent.y + dy]?.[ent.x + dx];
      if (!c) continue;
      const lm = getClusteredLandmarkAt(c, mapGrid);
      if (
        lm &&
        (lm.kind === 'wayside_shrine' ||
          lm.kind === 'mini_stone_circle' ||
          lm.kind === 'ruined_arch' ||
          lm.kind === 'loot_crate' ||
          lm.kind === 'broken_wagon')
      ) {
        return { x: c.x + 0.5, y: c.y + 0.5 };
      }
    }
  }
  return null;
}

function pickNextPatrolWaypoint(
  rt: MonsterRuntimeState,
  mapGrid: MapTileCell[][],
  biome: string,
  ignoreSafeTownCheck = false,
  packCenter?: { x: number; y: number }
): { x: number; y: number } {
  const maxR = rt.isTerritorialGuard ? 1.5 : 3.2;
  const anchorX = packCenter ? rt.homeX * 0.45 + packCenter.x * 0.55 : rt.homeX;
  const anchorY = packCenter ? rt.homeY * 0.45 + packCenter.y * 0.55 : rt.homeY;
  for (let attempt = 0; attempt < 8; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.7 + Math.random() * (maxR - 0.7);
    const wx = anchorX + Math.cos(angle) * dist;
    const wy = anchorY + Math.sin(angle) * dist;
    if (canMobOccupy(wx, wy, mapGrid, biome, ignoreSafeTownCheck)) {
      return { x: wx, y: wy };
    }
  }
  return { x: rt.homeX, y: rt.homeY };
}

/**
 * Level-gap exclusion has been removed: ALL hostile overworld monsters participate in
 * pack aggro, rushes, and defensive rallies regardless of level or tier relative to the hero.
 */
export function isMonsterOutmatchedByHero(
  _ent: RoamingEntity,
  _heroLevel: number,
  _heroTier: number
): boolean {
  return false;
}

/**
 * Evaluates pre-combat initiative when engaging a monster:
 * - 'first_strike': Hero engages a patrolling/guarding monster while it faces away
 * - 'ambushed': A rushing/intercepting hunter catches the hero from behind
 * - 'neutral': Direct clash
 */
export function evaluateCombatInitiative(
  ent: RoamingEntity,
  rt: MonsterRuntimeState | undefined,
  heroFx: number,
  heroFy: number,
  heroDir: Direction4,
  triggeredByMonsterContact: boolean
): CombatInitiativeMode {
  if (ent.isAmbushSpawn) return 'ambushed';
  if (ent.isBoss || ent.isRaid) return 'neutral';
  if (!rt) return 'neutral';

  const dxToHero = heroFx - rt.fx;
  const dyToHero = heroFy - rt.fy;
  const len = Math.max(0.001, Math.hypot(dxToHero, dyToHero));
  const mobToHeroX = dxToHero / len;
  const mobToHeroY = dyToHero / len;

  const mobFaceX = Math.cos(rt.facingAngle);
  const mobFaceY = Math.sin(rt.facingAngle);
  const mobFacingDotHero = mobFaceX * mobToHeroX + mobFaceY * mobToHeroY;

  const heroVec = directionToVector(heroDir);
  const heroFacingDotMob = heroVec.x * -mobToHeroX + heroVec.y * -mobToHeroY;

  if (triggeredByMonsterContact) {
    if (
      (rt.behavior === 'chase' || rt.behavior === 'intercept') &&
      heroFacingDotMob < -0.18
    ) {
      return 'ambushed';
    }
    if (rt.behavior === 'patrol' && mobFacingDotHero < -0.2) {
      return 'first_strike';
    }
    return 'neutral';
  }

  if (
    rt.behavior !== 'chase' &&
    rt.behavior !== 'intercept' &&
    (mobFacingDotHero < -0.1 || rt.behavior === 'flee')
  ) {
    return 'first_strike';
  }
  return 'neutral';
}

/**
 * Immediately snaps nearby Territorial Guards (and their packmates) into aggressive pursuit
 * when the player interacts with a shrine, chest, or landmark they are protecting.
 */
export function alertNearbyTerritorialGuards(
  aiMap: Map<string, MonsterRuntimeState>,
  interactX: number,
  interactY: number,
  nowMs: number,
  radius = 5.2
): number {
  let alertedCount = 0;
  for (const rt of aiMap.values()) {
    if (!rt.isTerritorialGuard) continue;
    const dist = Math.hypot(rt.fx - (interactX + 0.5), rt.fy - (interactY + 0.5));
    if (dist <= radius) {
      rt.behavior = 'chase';
      rt.indicator = '!';
      rt.indicatorUntilMs = nowMs + 2600;
      rt.leashCooldownUntilMs = 0;
      alertedCount++;
    }
  }
  return alertedCount;
}

/**
 * Defensive Rally: When the player initiates an attack on any hostile monster,
 * ALL nearby hostile mobs within rally range of either the player OR the attacked target
 * (excluding safe zones/towns) immediately alert (`!`) and rally to defend regardless of level.
 */
export function rallyNearbyMonstersOnAttack(
  aiMap: Map<string, MonsterRuntimeState>,
  entities: RoamingEntity[],
  targetEntity: RoamingEntity,
  heroFx: number,
  heroFy: number,
  mapGrid: MapTileCell[][],
  nowMs: number,
  rallyRadius = DEFENSIVE_RALLY_RADIUS,
  options?: { isInstancedZone?: boolean }
): number {
  const targetRt = aiMap.get(targetEntity.id);
  const targetFx = targetRt ? targetRt.fx : targetEntity.x + 0.5;
  const targetFy = targetRt ? targetRt.fy : targetEntity.y + 0.5;

  const isInstancedDungeon =
    Boolean(options?.isInstancedZone) ||
    (mapGrid.length <= 96 && (mapGrid[0]?.length ?? 0) <= 120);
  let ralliedCount = 0;
  for (const ent of entities) {
    if (!ent || ent.defeated || ent.id === targetEntity.id) continue;
    if (ent.isRaid) continue;
    // Allow Champions (isRoamingChampion) to rally & defend their pack; keep separate standalone World Bosses out unless same pack
    if (
      ent.isBoss &&
      !ent.isRoamingChampion &&
      !ent.isWorldEvent &&
      !ent.isBloodMoonBossSpawn &&
      (!targetEntity.packId || ent.packId !== targetEntity.packId)
    ) {
      continue;
    }

    const rt = aiMap.get(ent.id);
    const mobFx = rt ? rt.fx : ent.x + 0.5;
    const mobFy = rt ? rt.fy : ent.y + 0.5;
    const mobTx = Math.floor(mobFx);
    const mobTy = Math.floor(mobFy);
    const cell = mapGrid[mobTy]?.[mobTx] ?? mapGrid[ent.y]?.[ent.x];
    if (!cell || (!isInstancedDungeon && (cell.tile === 'town' || isCoordInSafeTown(mobTx, mobTy, cell.biome)))) {
      continue;
    }

    const distToHero = Math.hypot(mobFx - heroFx, mobFy - heroFy);
    const distToTarget = Math.hypot(mobFx - targetFx, mobFy - targetFy);
    const effectiveDist = Math.min(distToHero, distToTarget);
    const samePack = Boolean(targetEntity.packId && ent.packId && ent.packId === targetEntity.packId);
    const hasLos =
      hasClearObstaclePath(mobFx, mobFy, targetFx, targetFy, mapGrid, ent.biome, isInstancedDungeon) ||
      hasClearObstaclePath(mobFx, mobFy, heroFx, heroFy, mapGrid, ent.biome, isInstancedDungeon);

    if (
      (effectiveDist <= rallyRadius && (hasLos || effectiveDist <= 2.8)) ||
      (samePack && effectiveDist <= SAME_PACK_BROADCAST_RADIUS)
    ) {
      if (rt) {
        rt.behavior = ent.isRoamingChampion || ent.isBoss ? 'intercept' : 'chase';
        rt.indicator = ent.isRoamingChampion || ent.isBoss ? '!!' : '!';
        rt.indicatorUntilMs = nowMs + 2800;
        rt.leashCooldownUntilMs = 0;
        rt.facingAngle = Math.atan2(heroFy - rt.fy, heroFx - rt.fx);
        rt.facingLeft = Math.cos(rt.facingAngle) < 0;
      }
      ralliedCount++;
    }
  }
  return ralliedCount;
}

interface ActiveMobEntry {
  ent: RoamingEntity;
  rt: MonsterRuntimeState;
  distToHero: number;
  distFromHome: number;
  leashLimit: number;
  canSenseHero: boolean;
}

/**
 * Steps overworld monster pack AI:
 * - Mutual pack aggro regardless of level: entering the aggro range of any hostile mob immediately
 *   pops crisp `!` telegraphs across all nearby hostile mobs and rushes the hero together.
 * - Obstacle-aware routing: rushing mobs steer smoothly around 2.5D trees, walls, boulders, and cliffs
 *   via whisker steering + bounded micro-A* detouring.
 * - Smooth fan-out separation: rushing mobs spread around the player instead of stacking into one sprite.
 * - Safe-zone respect: towns and post-combat grace are always respected.
 */
export function stepOverworldMonsterAI(
  opts: StepMonsterAiOptions
): { contactTrigger: MonsterContactTrigger | null; aggroPopped: boolean } {
  const {
    aiMap,
    entities,
    activeNodes,
    mapGrid,
    fogGrid,
    heroFx,
    heroFy,
    heroDir,
    heroLevel,
    heroTier,
    inBattleEntityIds,
    isModalOpen,
    isTownMap,
    isInstancedZone,
    isMultiplayerGuest,
    postCombatGraceUntilMs,
    nowMs,
  } = opts;
  const dt = Math.max(0, Math.min(0.08, opts.dt));

  if (isTownMap || isMultiplayerGuest) {
    return { contactTrigger: null, aggroPopped: false };
  }

  const inBattleSet = new Set(inBattleEntityIds);
  const liveIds = new Set<string>();
  const heroTx = Math.floor(heroFx);
  const heroTy = Math.floor(heroFy);
  const heroCell = mapGrid[heroTy]?.[heroTx];
  const isInstancedDungeon =
    Boolean(isInstancedZone) ||
    (mapGrid.length <= 96 && (mapGrid[0]?.length ?? 0) <= 120);
  const heroInSafeZone = Boolean(
    !isInstancedDungeon &&
      heroCell &&
      (isCoordInSafeTown(heroTx, heroTy, heroCell.biome) || heroCell.tile === 'town')
  );

  let contactTrigger: MonsterContactTrigger | null = null;
  let aggroPopped = false;

  const activeEntries: ActiveMobEntry[] = [];

  // PASS 1: Initialize runtime state & evaluate individual detection/state transitions
  for (const ent of entities) {
    if (ent.defeated) continue;
    liveIds.add(ent.id);

    // World Raid anchors stay stationary until clicked; ALL Champions, Elites, and Zone Bosses participate!
    if (ent.isRaid) {
      continue;
    }

    const isChampionOrBoss = isChampionOrZoneBoss(ent);
    const isZoneBoss = Boolean(ent.isBoss && !ent.isRoamingChampion);

    const isLiveOverworldEventMob = Boolean(ent.isAmbushSpawn || (ent.isWorldEvent && ent.packId?.startsWith('live-event-')));
    const maxMobActiveRadius = isLiveOverworldEventMob ? EVENT_ACTIVE_RADIUS : AI_ACTIVE_RADIUS;
    const isStillEmerging = Boolean(ent.emergedAtMs && nowMs - ent.emergedAtMs < 950);

    const baseDist = Math.hypot(ent.x + 0.5 - heroFx, ent.y + 0.5 - heroFy);
    let rt = aiMap.get(ent.id);

    if (!rt) {
      if (baseDist > maxMobActiveRadius + 2) continue;
      const guardAnchor = isChampionOrBoss
        ? { x: ent.x + 0.5, y: ent.y + 0.5 }
        : findTerritorialGuardAnchor(ent, activeNodes, mapGrid);
      const isGuard = !isLiveOverworldEventMob && Boolean(guardAnchor);
      const seedAngle = hashUnit(ent.id) * Math.PI * 2;
      rt = {
        entityId: ent.id,
        packId: ent.packId,
        homeX: ent.x + 0.5,
        homeY: ent.y + 0.5,
        fx: ent.x + 0.5,
        fy: ent.y + 0.5,
        vx: 0,
        vy: 0,
        facingAngle: seedAngle,
        facingLeft: Math.cos(seedAngle) < 0,
        behavior: isGuard ? 'guard' : 'patrol',
        isTerritorialGuard: isGuard,
        guardAnchorX: guardAnchor?.x ?? ent.x + 0.5,
        guardAnchorY: guardAnchor?.y ?? ent.y + 0.5,
        waypointX: ent.x + 0.5,
        waypointY: ent.y + 0.5,
        waitUntilMs: nowMs + Math.round(hashUnit(`${ent.id}_w`) * 1400),
        alertStartedAtMs: 0,
        indicator: isLiveOverworldEventMob ? '!' : isChampionOrBoss ? 'guard' : null,
        indicatorUntilMs: isLiveOverworldEventMob ? nowMs + 2200 : isChampionOrBoss ? nowMs + 1500 : 0,
        lastAggroSoundMs: 0,
        walkCycle: hashUnit(`${ent.id}_c`) * Math.PI * 2,
        leashCooldownUntilMs: 0,
        stuckSec: 0,
      };
      aiMap.set(ent.id, rt);
    } else {
      rt.packId = ent.packId;
      if (Math.hypot(rt.homeX - (ent.x + 0.5), rt.homeY - (ent.y + 0.5)) > 1.2) {
        rt.homeX = ent.x + 0.5;
        rt.homeY = ent.y + 0.5;
        rt.fx = ent.x + 0.5;
        rt.fy = ent.y + 0.5;
        rt.waypointX = rt.homeX;
        rt.waypointY = rt.homeY;
        rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
        rt.indicator = null;
        rt.detourUntilMs = 0;
        rt.stuckSec = 0;
      }
    }

    const distToHero = Math.hypot(heroFx - rt.fx, heroFy - rt.fy);
    if (distToHero > maxMobActiveRadius + 4) {
      rt.fx = rt.homeX;
      rt.fy = rt.homeY;
      rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
      rt.detourUntilMs = 0;
      continue;
    }

    if (isModalOpen || inBattleSet.has(ent.id)) {
      rt.vx = 0;
      rt.vy = 0;
      continue;
    }

    const mobTileX = Math.floor(rt.fx);
    const mobTileY = Math.floor(rt.fy);
    const isVisibleInFog = (fogGrid[mobTileY]?.[mobTileX] ?? 0) > 0 || distToHero <= 2.6 || isLiveOverworldEventMob;
    const distFromHome = Math.hypot(rt.fx - rt.homeX, rt.fy - rt.homeY);
    const leashLimit = isLiveOverworldEventMob
      ? EVENT_LEASH_RADIUS
      : ent.isRoamingChampion
        ? CHAMPION_LEASH_RADIUS
        : isZoneBoss
          ? BOSS_LEASH_RADIUS
          : rt.isTerritorialGuard
            ? GUARD_LEASH_RADIUS
            : NORMAL_LEASH_RADIUS;

    if (
      rt.indicatorUntilMs > 0 &&
      nowMs > rt.indicatorUntilMs &&
      rt.behavior !== 'chase' &&
      rt.behavior !== 'intercept'
    ) {
      rt.indicator = null;
    }

    const canSenseHero =
      !isStillEmerging &&
      isVisibleInFog &&
      !heroInSafeZone &&
      nowMs >= postCombatGraceUntilMs &&
      nowMs >= rt.leashCooldownUntilMs;

    // Never keep legacy 'flee' state — all hostile mobs engage within their tuned radii
    if (rt.behavior === 'flee') {
      rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
      rt.indicator = null;
    }

    // Live overworld ambush/shrine wave hunters relentlessly pursue the player once emerged
    if (isLiveOverworldEventMob && canSenseHero && distToHero <= EVENT_ACTIVE_RADIUS) {
      rt.behavior = ent.isRoamingChampion || ent.isBoss ? 'intercept' : 'chase';
      rt.indicator = ent.isRoamingChampion || ent.isBoss ? '!!' : '!';
      rt.indicatorUntilMs = nowMs + 1800;
    }

    const dxH = heroFx - rt.fx;
    const dyH = heroFy - rt.fy;
    const hasLineOfSight =
      distToHero <= 1.85 ||
      hasClearObstaclePath(rt.fx, rt.fy, heroFx, heroFy, mapGrid, ent.biome, isInstancedDungeon);
    const canDetectAroundCorner = (maxDetectDist: number): boolean => {
      if (hasLineOfSight) return true;
      if (distToHero <= (isChampionOrBoss ? 3.0 : 2.45)) return true;
      if (distToHero > maxDetectDist) return false;
      return Boolean(
        findMobDetourWaypoint(mapGrid, mobTileX, mobTileY, heroTx, heroTy, (tx, ty) =>
          isMobTileWalkable(tx, ty, mapGrid, ent.biome, isInstancedDungeon)
        )
      );
    };

    if (isChampionOrBoss) {
      const detectRadius = ent.isRoamingChampion ? CHAMPION_DETECT_RADIUS : BOSS_DETECT_RADIUS;
      if (rt.behavior === 'intercept' || rt.behavior === 'chase') {
        if (!canSenseHero || distFromHome > leashLimit || distToHero > leashLimit + 2.2) {
          rt.behavior = 'return';
          rt.indicator = null;
          rt.detourUntilMs = 0;
          rt.leashCooldownUntilMs = nowMs + 1800;
        } else {
          rt.indicator = '!!';
        }
      } else if (rt.behavior === 'alert') {
        if (!canSenseHero || distToHero > detectRadius + 2.0) {
          rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
          rt.indicator = null;
        } else if (nowMs - rt.alertStartedAtMs >= 200) {
          rt.behavior = 'intercept';
          rt.indicator = '!!';
          rt.indicatorUntilMs = nowMs + 2800;
          if (nowMs - rt.lastAggroSoundMs > 3500) {
            rt.lastAggroSoundMs = nowMs;
            aggroPopped = true;
          }
        }
      } else if (rt.behavior === 'return') {
        if (distFromHome < 0.52) {
          rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
          rt.waitUntilMs = nowMs + 700;
          rt.detourUntilMs = 0;
        } else if (
          canSenseHero &&
          distToHero <= detectRadius * 0.85 &&
          distFromHome < leashLimit * 0.72 &&
          canDetectAroundCorner(detectRadius * 0.85)
        ) {
          rt.behavior = 'intercept';
          rt.indicator = '!!';
          rt.indicatorUntilMs = nowMs + 2400;
        }
      } else {
        if (canSenseHero && distToHero <= detectRadius && canDetectAroundCorner(detectRadius)) {
          rt.behavior = 'alert';
          rt.alertStartedAtMs = nowMs;
          rt.indicator = '!!';
          rt.indicatorUntilMs = nowMs + 700;
          rt.facingAngle = Math.atan2(dyH, dxH);
          rt.facingLeft = Math.cos(rt.facingAngle) < 0;
          if (nowMs - rt.lastAggroSoundMs > 3500) {
            rt.lastAggroSoundMs = nowMs;
            aggroPopped = true;
          }
        } else if (distToHero <= detectRadius + 1.8) {
          rt.indicator = 'guard';
          rt.indicatorUntilMs = nowMs + 600;
        }
      }
    } else {
      const dLen = Math.max(0.001, distToHero);
      const facingDot =
        (Math.cos(rt.facingAngle) * dxH + Math.sin(rt.facingAngle) * dyH) / dLen;
      // Tuned PoE2 tactical detection radii (forward ~3.65 tiles, flank/rear ~2.85 tiles) + obstacle-aware corner detection
      const awarenessRange = rt.isTerritorialGuard
        ? facingDot > 0.0
          ? 3.25
          : 2.65
        : facingDot > 0.0
          ? 3.65
          : 2.85;

      if (rt.behavior === 'chase') {
        if (!canSenseHero || distFromHome > leashLimit || distToHero > leashLimit + 1.8) {
          rt.behavior = 'return';
          rt.indicator = null;
          rt.detourUntilMs = 0;
          rt.leashCooldownUntilMs = nowMs + 1800;
        } else {
          rt.indicator = '!';
        }
      } else if (rt.behavior === 'alert') {
        if (!canSenseHero || distToHero > awarenessRange + 1.8) {
          rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
          rt.indicator = null;
        } else if (nowMs - rt.alertStartedAtMs >= 220) {
          rt.behavior = 'chase';
          rt.indicator = '!';
          rt.indicatorUntilMs = nowMs + 2400;
          if (nowMs - rt.lastAggroSoundMs > 3500) {
            rt.lastAggroSoundMs = nowMs;
            aggroPopped = true;
          }
        }
      } else if (rt.behavior === 'return') {
        if (distFromHome < 0.48) {
          rt.behavior = rt.isTerritorialGuard ? 'guard' : 'patrol';
          rt.waitUntilMs = nowMs + 750;
          rt.detourUntilMs = 0;
        } else if (
          canSenseHero &&
          distToHero <= awarenessRange * 0.9 &&
          distFromHome < leashLimit * 0.72 &&
          canDetectAroundCorner(awarenessRange * 0.9)
        ) {
          rt.behavior = 'chase';
          rt.indicator = '!';
          rt.indicatorUntilMs = nowMs + 2000;
        }
      } else {
        if (canSenseHero && distToHero <= awarenessRange && canDetectAroundCorner(awarenessRange)) {
          rt.behavior = 'alert';
          rt.alertStartedAtMs = nowMs;
          rt.indicator = '!';
          rt.indicatorUntilMs = nowMs + 600;
          rt.facingAngle = Math.atan2(dyH, dxH);
          rt.facingLeft = Math.cos(rt.facingAngle) < 0;
        } else if (rt.isTerritorialGuard && hasLineOfSight && distToHero <= awarenessRange + 1.3) {
          rt.indicator = 'guard';
          rt.indicatorUntilMs = nowMs + 500;
        }
      }
    }

    activeEntries.push({
      ent,
      rt,
      distToHero,
      distFromHome,
      leashLimit,
      canSenseHero,
    });
  }

  // PASS 2: Coordinated Pack Rush (prevents room-wide chain pulls while keeping same-pack allies cohesive)
  if (!heroInSafeZone && nowMs >= postCombatGraceUntilMs) {
    const aggroSources = activeEntries.filter(
      (e) =>
        e.rt.behavior === 'alert' || e.rt.behavior === 'chase' || e.rt.behavior === 'intercept'
    );

    if (aggroSources.length > 0) {
      for (const candidate of activeEntries) {
        if (nowMs < candidate.rt.leashCooldownUntilMs) continue;
        if (
          candidate.rt.behavior === 'chase' ||
          candidate.rt.behavior === 'intercept' ||
          candidate.rt.behavior === 'alert'
        ) {
          continue;
        }
        if (candidate.distFromHome > candidate.leashLimit * 1.15) continue;

        // Exclude mobs standing inside safe towns
        const cTx = Math.floor(candidate.rt.fx);
        const cTy = Math.floor(candidate.rt.fy);
        const cCell = mapGrid[cTy]?.[cTx];
        if (!cCell || (!isInstancedDungeon && (cCell.tile === 'town' || isCoordInSafeTown(cTx, cTy, cCell.biome)))) {
          continue;
        }

        let shouldJoinRush = false;
        for (const src of aggroSources) {
          const distBetween = Math.hypot(
            src.rt.fx - candidate.rt.fx,
            src.rt.fy - candidate.rt.fy
          );
          const samePack = Boolean(candidate.ent.packId && candidate.ent.packId === src.ent.packId);
          if (samePack && distBetween <= SAME_PACK_BROADCAST_RADIUS) {
            shouldJoinRush = true;
            break;
          }
          if (
            candidate.distFromHome <= candidate.leashLimit * 0.88 &&
            distBetween <= PACK_BROADCAST_RADIUS &&
            candidate.distToHero <= PACK_BROADCAST_RADIUS + 1.6 &&
            hasClearObstaclePath(candidate.rt.fx, candidate.rt.fy, src.rt.fx, src.rt.fy, mapGrid, candidate.ent.biome, isInstancedDungeon)
          ) {
            shouldJoinRush = true;
            break;
          }
        }

        if (shouldJoinRush) {
          const candIsChamp = isChampionOrZoneBoss(candidate.ent);
          candidate.rt.behavior = candIsChamp ? 'intercept' : 'chase';
          candidate.rt.indicator = candIsChamp ? '!!' : '!';
          candidate.rt.indicatorUntilMs = nowMs + 2600;
          candidate.rt.facingAngle = Math.atan2(
            heroFy - candidate.rt.fy,
            heroFx - candidate.rt.fx
          );
          candidate.rt.facingLeft = Math.cos(candidate.rt.facingAngle) < 0;
          if (nowMs - candidate.rt.lastAggroSoundMs > 4000) {
            candidate.rt.lastAggroSoundMs = nowMs;
            aggroPopped = true;
          }
        }
      }
    }
  }

  // Precompute pack centroids for cohesive warband patrolling & swarm clustering
  const packSumMap = new Map<string, { x: number; y: number; count: number }>();
  for (const e of activeEntries) {
    if (!e.ent.packId) continue;
    const cur = packSumMap.get(e.ent.packId) ?? { x: 0, y: 0, count: 0 };
    cur.x += e.rt.fx;
    cur.y += e.rt.fy;
    cur.count += 1;
    packSumMap.set(e.ent.packId, cur);
  }

  // Index actively rushing mobs so they fan out smoothly into flanking slots around the hero
  const rushingEntries = activeEntries.filter(
    (e) => e.rt.behavior === 'chase' || e.rt.behavior === 'intercept'
  );
  const rushIndexMap = new Map<string, number>();
  rushingEntries.forEach((e, idx) => rushIndexMap.set(e.ent.id, idx));

  // PASS 3: Steering, Flocking Separation, Obstacle-Aware Micro-A* Navigation & Contact Trigger
  for (const entry of activeEntries) {
    const { ent, rt, distToHero, canSenseHero } = entry;
    let moveX = 0;
    let moveY = 0;
    let moveSpeed = 0;

    if (rt.behavior === 'chase' || rt.behavior === 'intercept') {
      let targetX = heroFx;
      let targetY = heroFy;

      // Roaming champions lead the hero's travel path slightly
      if (rt.behavior === 'intercept' && distToHero > 1.8) {
        const hv = directionToVector(heroDir);
        targetX += hv.x * 1.1;
        targetY += hv.y * 1.1;
      }

      // Multi-ring flanking fan-out when 2-12 pack/swarm members rush together (prevents overlapping or wall-pinning)
      const rushCount = rushingEntries.length;
      if (rushCount > 1 && distToHero > 0.85 && distToHero < 4.8) {
        const myIdx = rushIndexMap.get(ent.id) ?? 0;
        const baseAngle = Math.atan2(rt.fy - heroFy, rt.fx - heroFx);
        const ring = myIdx >= 6 ? 1 : 0;
        const ringRank = ring === 0 ? myIdx : myIdx - 6;
        const fanSpread = ((ringRank % 2 === 0 ? 1 : -1) * Math.ceil(ringRank / 2) * 0.46) + ring * 0.23;
        const flankAngle = baseAngle + fanSpread;
        const flankRadius = Math.min(0.62 + ring * 0.55, distToHero * (0.24 + ring * 0.14));
        const candX = heroFx + Math.cos(flankAngle) * flankRadius;
        const candY = heroFy + Math.sin(flankAngle) * flankRadius;
        if (isMobTileWalkable(Math.floor(candX), Math.floor(candY), mapGrid, ent.biome, isInstancedDungeon)) {
          targetX = candX;
          targetY = candY;
        }
      }

      // Obstacle-aware micro-A* detour when a wall/tree/boulder blocks direct approach
      const directClear = hasClearObstaclePath(rt.fx, rt.fy, targetX, targetY, mapGrid, ent.biome, isInstancedDungeon);
      if (!directClear || (rt.stuckSec ?? 0) > 0.14) {
        if (!rt.detourUntilMs || nowMs >= rt.detourUntilMs || rt.detourX === undefined || rt.detourY === undefined) {
          const nextStep = findMobDetourWaypoint(
            mapGrid,
            Math.floor(rt.fx),
            Math.floor(rt.fy),
            Math.floor(heroFx),
            Math.floor(heroFy),
            (tx, ty) => isMobTileWalkable(tx, ty, mapGrid, ent.biome, isInstancedDungeon)
          );
          if (nextStep) {
            rt.detourX = nextStep.x + 0.5;
            rt.detourY = nextStep.y + 0.5;
            rt.detourUntilMs = nowMs + 340;
          } else {
            rt.detourUntilMs = nowMs + 220;
          }
        }
        if (rt.detourX !== undefined && rt.detourY !== undefined) {
          if (Math.hypot(rt.detourX - rt.fx, rt.detourY - rt.fy) < 0.22) {
            rt.detourUntilMs = 0;
          } else {
            targetX = rt.detourX;
            targetY = rt.detourY;
          }
        }
      } else {
        rt.detourUntilMs = 0;
      }

      const dx = targetX - rt.fx;
      const dy = targetY - rt.fy;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      moveX = dx / len;
      moveY = dy / len;
      moveSpeed = rt.behavior === 'intercept' ? INTERCEPT_SPEED : CHASE_SPEED;
    } else if (rt.behavior === 'flee') {
      const dx = rt.fx - heroFx;
      const dy = rt.fy - heroFy;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      moveX = dx / len;
      moveY = dy / len;
      moveSpeed = FLEE_SPEED;
    } else if (rt.behavior === 'return') {
      let targetX = rt.homeX;
      let targetY = rt.homeY;
      if (!hasClearObstaclePath(rt.fx, rt.fy, rt.homeX, rt.homeY, mapGrid, ent.biome, isInstancedDungeon)) {
        if (!rt.detourUntilMs || nowMs >= rt.detourUntilMs || rt.detourX === undefined || rt.detourY === undefined) {
          const nextStep = findMobDetourWaypoint(
            mapGrid,
            Math.floor(rt.fx),
            Math.floor(rt.fy),
            Math.floor(rt.homeX),
            Math.floor(rt.homeY),
            (tx, ty) => isMobTileWalkable(tx, ty, mapGrid, ent.biome, isInstancedDungeon)
          );
          if (nextStep) {
            rt.detourX = nextStep.x + 0.5;
            rt.detourY = nextStep.y + 0.5;
            rt.detourUntilMs = nowMs + 420;
          }
        }
        if (rt.detourX !== undefined && rt.detourY !== undefined) {
          targetX = rt.detourX;
          targetY = rt.detourY;
        }
      }
      const dx = targetX - rt.fx;
      const dy = targetY - rt.fy;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      if (len > 0.15) {
        moveX = dx / len;
        moveY = dy / len;
        moveSpeed = RETURN_SPEED;
      }
    } else if (rt.behavior === 'patrol' || rt.behavior === 'guard') {
      if (nowMs >= rt.waitUntilMs) {
        const dx = rt.waypointX - rt.fx;
        const dy = rt.waypointY - rt.fy;
        const len = Math.hypot(dx, dy);
        if (len < 0.2) {
          const packSum = ent.packId ? packSumMap.get(ent.packId) : undefined;
          const packCenter =
            packSum && packSum.count > 1
              ? { x: packSum.x / packSum.count, y: packSum.y / packSum.count }
              : undefined;
          const nextWp = pickNextPatrolWaypoint(rt, mapGrid, ent.biome, isInstancedDungeon, packCenter);
          rt.waypointX = nextWp.x;
          rt.waypointY = nextWp.y;
          rt.waitUntilMs =
            nowMs + (rt.isTerritorialGuard ? 2200 : 1000) + Math.round(Math.random() * 1400);
          if (rt.isTerritorialGuard) {
            rt.facingAngle = Math.atan2(rt.fy - rt.guardAnchorY, rt.fx - rt.guardAnchorX);
            rt.facingLeft = Math.cos(rt.facingAngle) < 0;
          }
        } else {
          moveX = dx / len;
          moveY = dy / len;
          moveSpeed = rt.isTerritorialGuard ? PATROL_SPEED * 0.65 : PATROL_SPEED;
        }
      }
    }

    // Soft pairwise separation force so rushing/patrolling packs never merge into one overlapping sprite
    if (moveSpeed > 0.01) {
      let sepX = 0;
      let sepY = 0;
      for (const other of activeEntries) {
        if (other.ent.id === ent.id) continue;
        const ddx = rt.fx - other.rt.fx;
        const ddy = rt.fy - other.rt.fy;
        const d = Math.hypot(ddx, ddy);
        if (d > 0.001 && d < MOB_SEPARATION_DIST) {
          const push = (MOB_SEPARATION_DIST - d) / MOB_SEPARATION_DIST;
          sepX += (ddx / d) * push;
          sepY += (ddy / d) * push;
        }
      }
      if (Math.hypot(sepX, sepY) > 0.01) {
        const blendSep = rt.behavior === 'chase' || rt.behavior === 'intercept' ? 0.55 : 0.35;
        moveX += sepX * blendSep;
        moveY += sepY * blendSep;
        const norm = Math.hypot(moveX, moveY);
        if (norm > 0.001) {
          moveX /= norm;
          moveY /= norm;
        }
      }

      // Apply obstacle-respecting movement with angled whisker fallback around corners
      const tryAdvance = (dirX: number, dirY: number, spd: number): boolean => {
        const sx = dirX * spd * dt;
        const sy = dirY * spd * dt;
        let ok = false;
        const canMoveTo = (nx: number, ny: number): boolean =>
          canMobOccupy(nx, ny, mapGrid, ent.biome, isInstancedDungeon) ||
          (!canMobOccupy(rt.fx, rt.fy, mapGrid, ent.biome, isInstancedDungeon) &&
            isMobTileWalkable(Math.floor(nx), Math.floor(ny), mapGrid, ent.biome, isInstancedDungeon));
        if (Math.abs(sx) > 1e-4 && canMoveTo(rt.fx + sx, rt.fy)) {
          rt.fx += sx;
          ok = true;
        }
        if (Math.abs(sy) > 1e-4 && canMoveTo(rt.fx, rt.fy + sy)) {
          rt.fy += sy;
          ok = true;
        }
        return ok;
      };

      let moved = tryAdvance(moveX, moveY, moveSpeed);
      if (!moved && (rt.behavior === 'chase' || rt.behavior === 'intercept' || rt.behavior === 'flee')) {
        const baseAng = Math.atan2(moveY, moveX);
        const probeOffsets = [0.58, -0.58, 1.12, -1.12, 1.55, -1.55];
        for (const off of probeOffsets) {
          const px = Math.cos(baseAng + off);
          const py = Math.sin(baseAng + off);
          if (tryAdvance(px, py, moveSpeed * 0.9)) {
            moveX = px;
            moveY = py;
            moved = true;
            break;
          }
        }
      }

      if (moved) {
        rt.vx = moveX * moveSpeed;
        rt.vy = moveY * moveSpeed;
        rt.stuckSec = 0;
        rt.facingAngle = Math.atan2(moveY, moveX);
        if (Math.abs(moveX) > 0.08) {
          rt.facingLeft = moveX < 0;
        }
        rt.walkCycle += dt * (moveSpeed * 5.6);
      } else {
        rt.vx = 0;
        rt.vy = 0;
        rt.stuckSec = (rt.stuckSec ?? 0) + dt;
        if (rt.behavior === 'patrol' || rt.behavior === 'guard') {
          rt.waypointX = rt.homeX;
          rt.waypointY = rt.homeY;
          rt.waitUntilMs = nowMs + 500;
        }
      }
    } else {
      rt.vx = 0;
      rt.vy = 0;
      rt.stuckSec = 0;
    }

    // PASS 4: Contact Engagement Check
    // - Rushing/intercepting hunters engage on contact
    // - Champions & Zone Bosses ALWAYS auto-engage if touched directly (even during alert/guard)
    if (!contactTrigger && canSenseHero) {
      const postDist = Math.hypot(heroFx - rt.fx, heroFy - rt.fy);
      const isChampOrBoss = isChampionOrZoneBoss(ent);
      const engageRadius = isChampOrBoss ? CHAMPION_CONTACT_ENGAGE_RADIUS : CONTACT_ENGAGE_RADIUS;
      const eligibleToEngage =
        rt.behavior === 'chase' ||
        rt.behavior === 'intercept' ||
        (isChampOrBoss && (rt.behavior === 'alert' || rt.behavior === 'guard' || rt.behavior === 'patrol') && postDist <= engageRadius);

      if (eligibleToEngage && postDist <= engageRadius) {
        const initiative = evaluateCombatInitiative(ent, rt, heroFx, heroFy, heroDir, true);
        contactTrigger = {
          entity: {
            ...ent,
            x: Math.floor(rt.fx),
            y: Math.floor(rt.fy),
            combatInitiative: initiative,
          },
          initiative,
        };
      }
    }
  }

  // Prune defeated/removed entities from the runtime AI map
  if (aiMap.size > liveIds.size + 12) {
    for (const key of aiMap.keys()) {
      if (!liveIds.has(key)) aiMap.delete(key);
    }
  }

  return { contactTrigger, aggroPopped };
}

/**
 * Renders crisp pixel-fantasy awareness / aggro / flee / territorial indicator
 * above a living overworld monster's nameplate.
 */
export function drawMonsterBehaviorIndicator(
  ctx: CanvasRenderingContext2D,
  rt: MonsterRuntimeState,
  centerX: number,
  topY: number,
  nowMs: number,
  reducedMotion: boolean
): void {
  if (!rt.indicator) return;
  if (
    rt.indicatorUntilMs > 0 &&
    nowMs > rt.indicatorUntilMs &&
    rt.behavior !== 'chase' &&
    rt.behavior !== 'intercept'
  ) {
    return;
  }

  const bounce = reducedMotion ? 0 : Math.sin(nowMs / 105 + rt.walkCycle) * 1.15;
  const x = Math.round(centerX);
  const y = Math.round(topY - 6 + bounce);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawGbaBubble = (
    w: number,
    h: number,
    fillHex: string,
    borderHex: string,
    accentRimHex?: string
  ) => {
    const left = Math.round(x - w / 2);
    const top = Math.round(y - h / 2);
    // Outer crisp dark outline + notched corners for authentic 16-bit speech bubble silhouette
    ctx.fillStyle = borderHex;
    ctx.fillRect(left - 1, top, w + 2, h);
    ctx.fillRect(left, top - 1, w, h + 2);
    // Pointer tail at bottom center
    ctx.fillRect(x - 2, top + h + 1, 4, 1);
    ctx.fillRect(x - 1, top + h + 2, 2, 1);
    if (accentRimHex) {
      ctx.fillStyle = accentRimHex;
      ctx.fillRect(left - 1, top - 1, 1, 1);
      ctx.fillRect(left + w, top - 1, 1, 1);
      ctx.fillRect(left - 1, top + h, 1, 1);
      ctx.fillRect(left + w, top + h, 1, 1);
    }
    // Crisp white/cream interior + pointer fill
    ctx.fillStyle = fillHex;
    ctx.fillRect(left, top, w, h);
    ctx.fillRect(x - 1, top + h, 2, 1);
  };

  if (rt.indicator === '!' || rt.indicator === '!!') {
    const isChamp = rt.indicator === '!!';
    const w = isChamp ? 10 : 8;
    const h = 9;
    drawGbaBubble(w, h, '#FFFFFF', '#14151B', isChamp ? '#F59E0B' : undefined);
    if (isChamp) {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, 1);
    }
    // Crisp pixel exclamation glyph(s)
    ctx.fillStyle = '#DC2626';
    if (isChamp) {
      ctx.fillRect(x - 2, y - 3, 2, 4);
      ctx.fillRect(x - 2, y + 2, 2, 2);
      ctx.fillRect(x + 1, y - 3, 2, 4);
      ctx.fillRect(x + 1, y + 2, 2, 2);
    } else {
      ctx.fillRect(x - 1, y - 3, 2, 4);
      ctx.fillRect(x - 1, y + 2, 2, 2);
    }
  } else if (rt.indicator === '?') {
    drawGbaBubble(8, 9, '#FEF9C3', '#14151B');
    ctx.font = '900 6.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#B45309';
    ctx.fillText('?', x, y + 0.5);
  } else if (rt.indicator === 'flee') {
    drawGbaBubble(9, 7, '#E0F2FE', '#14151B');
    ctx.font = '800 5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#0369A1';
    ctx.fillText('»', x, y + 0.2);
  } else if (rt.indicator === 'guard') {
    ctx.fillStyle = '#14151B';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  ctx.restore();
}
