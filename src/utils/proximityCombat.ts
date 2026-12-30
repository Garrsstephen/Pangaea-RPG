import {
  ENEMY_BESTIARY,
  scaleRoamingEntity,
  type ActiveStatusEffect,
  type EnemyTemplate,
} from '../data/combatData';
import { isCoordInSafeTown, type MapTileCell } from '../data/worldData';
import type { RoamingEntity } from '../types/game';
import { type MonsterRuntimeState } from './overworldMonsterAI';
import { auditEntityAtCoordinate } from './spawnEngine';

/**
 * Proximity, Defensive Rally, & Pack-Rush Multi-Add Combat Specification
 * Immediately pulls ALL qualifying nearby hostile monsters AND actively alert/charging/aggroed
 * monsters into the same encounter regardless of level, deduplicated strictly by instance ID.
 */
export type CombatAddPullReason = 'charging' | 'rally' | 'nearby';

export interface CombatAddEnemySpec {
  entity: RoamingEntity;
  template: EnemyTemplate;
  level: number;
  isElite: boolean;
  /** Always 0 for immediate Turn-1 entry (kept for compatibility with turn-based loop) */
  arrivalTurn: number;
  distanceTiles: number;
  /** Whether this add was actively rushing/charging, rallied to defend, or pulled via proximity */
  pullReason: CombatAddPullReason;
  /** Visual formation slot: 1..N (0 is always the Lead Enemy) */
  slotIndex: number;
}

export interface CombatAddUnitState {
  id: string;
  entity: RoamingEntity;
  template: EnemyTemplate;
  level: number;
  isElite: boolean;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  statuses: ActiveStatusEffect[];
  arrivalTurn: number;
  arrived: boolean;
  defeated: boolean;
  pullReason: CombatAddPullReason;
  slotIndex: number;
  anim: 'idle' | 'hit' | 'attack';
  lastHitText?: string;
  lastHitColor?: string;
  lastHitKey?: number;
}

/** Configurable proximity pull radius (tiles) around BOTH the hero AND the engaged enemy on combat entry */
export const PROXIMITY_PULL_RADIUS = 6.5;
/** Generous rally radius so all members sharing the same packId stay linked even after patrolling or sprinting */
export const PACK_RALLY_RADIUS = 16.0;
/** Range cap for enemies actively in alert/chase/intercept aggro state */
export const AGGRO_PULL_MAX_RADIUS = 8.5;
/** Max total enemies in a single encounter (1 Lead + up to 19 Adds = 20) */
export const MAX_TOTAL_COMBAT_ENEMIES = 20;
/** Max additional adds alongside the lead enemy (up to 20 total enemies cleanly laid out across the enemy half) */
export const MAX_COMBAT_ADDS = MAX_TOTAL_COMBAT_ENEMIES - 1;

export interface ScanProximityReinforcementsParams {
  primaryEntity: RoamingEntity;
  allEntities: RoamingEntity[];
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  /** Exact live floating player coordinates from OverworldCanvas when available */
  heroFloatPos?: { x: number; y: number };
  /** Live overworld monster AI runtime map containing real-time fx/fy & alert/chase/intercept states */
  monsterAiMap?: Map<string, MonsterRuntimeState>;
  /** Whether the player initiated the attack (defensive rally) or a rushing mob made contact (pack rush) */
  engagementSource?: 'player_attack' | 'enemy_rush';
  heroLevel: number;
  heroTier: number;
  timeOfDay: 'day' | 'night';
  inBattleEntityIds: string[];
  isAscended: boolean;
  campaignComplete?: boolean;
  isTownMap: boolean;
  isMultiplayerGuest: boolean;
  isCustomEncounter: boolean;
  /** Optional already-claimed instance IDs (e.g. forced ambush horde adds) to strictly deduplicate against */
  excludeIds?: Set<string>;
  /** Optional max add slots remaining after forced adds */
  maxAddsOverride?: number;
  /** True when combat starts inside a physical 2.5D Shattered Gauntlet Spire floor */
  isGauntletFloor?: boolean;
  /** True when combat starts inside an instanced PoE2-style themed dungeon zone */
  isThemedZone?: boolean;
  /** Optional override for proximity pull radius in tiles (defaults to PROXIMITY_PULL_RADIUS) */
  proximityRadius?: number;
  /** Optional custom template resolver for procedural floor mobs (e.g. celestial Spire roster) */
  resolveAddTemplate?: (ent: RoamingEntity) => EnemyTemplate | undefined;
}

/**
 * Scales non-boss proximity pack pull caps cleanly for early tiers so Lv 1-25 players
 * are not overwhelmed by massive 10-20 enemy swarms while preserving large-scale late-game packs.
 */
export function getTierScaledMaxCombatAdds(
  heroTier: number,
  heroLevel: number,
  isBoss = false
): number {
  if (isBoss) return MAX_COMBAT_ADDS;
  if (heroTier <= 1) return heroLevel <= 6 ? 2 : 3;
  if (heroTier === 2) return 4;
  if (heroTier === 3) return 6;
  return MAX_COMBAT_ADDS;
}

export interface CollectNearbyOverworldAddsParams {
  primaryEntity: RoamingEntity;
  entities: RoamingEntity[];
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroFloatPos?: { x: number; y: number };
  monsterAiMap?: Map<string, MonsterRuntimeState>;
  inBattleEntityIds?: string[];
  aggroRadius?: number;
  isInstancedZone?: boolean;
  isTownMap?: boolean;
  maxAdds?: number;
  heroTier?: number;
  heroLevel?: number;
}

/**
 * Collects ALL living overworld monsters within `aggroRadius` of either the player or the
 * collided/targeted primary monster—regardless of monster type (`isBoss`, elites, minions) or `packId`.
 * Returns a cleanly sorted, clamped RoamingEntity[] (with live tile coordinates synced) up to `maxAdds`.
 */
export function collectNearbyOverworldCombatAdds(
  params: CollectNearbyOverworldAddsParams
): RoamingEntity[] {
  const {
    primaryEntity,
    entities,
    mapGrid,
    heroPos,
    heroFloatPos,
    monsterAiMap,
    inBattleEntityIds = [],
    aggroRadius = PROXIMITY_PULL_RADIUS,
    isInstancedZone = false,
    isTownMap = false,
    maxAdds = MAX_COMBAT_ADDS,
    heroTier = 10,
    heroLevel = 250,
  } = params;

  if (
    isTownMap ||
    primaryEntity.isRaid ||
    primaryEntity.isPadSummon ||
    primaryEntity.isDungeonEncounter ||
    primaryEntity.id.startsWith('bastion-training-') ||
    primaryEntity.id.startsWith('colosseum-') ||
    primaryEntity.id.startsWith('duelist-')
  ) {
    return [];
  }

  const heroFx = heroFloatPos ? heroFloatPos.x : heroPos.x + 0.5;
  const heroFy = heroFloatPos ? heroFloatPos.y : heroPos.y + 0.5;
  const primaryAi = monsterAiMap?.get(primaryEntity.id);
  const primaryFx = primaryAi ? primaryAi.fx : primaryEntity.x + 0.5;
  const primaryFy = primaryAi ? primaryAi.fy : primaryEntity.y + 0.5;

  const effectiveRadius = Math.max(0.5, aggroRadius);
  const tierCap = getTierScaledMaxCombatAdds(heroTier, heroLevel, Boolean(primaryEntity.isBoss));
  const cap = Math.max(0, Math.min(MAX_COMBAT_ADDS, maxAdds, tierCap));
  if (cap === 0) return [];

  const inBattleSet = new Set(inBattleEntityIds);
  const seen = new Set<string>([primaryEntity.id]);
  const matches: Array<{ entity: RoamingEntity; dist: number; priority: number }> = [];

  for (const cand of entities) {
    if (!cand || !cand.id || seen.has(cand.id)) continue;
    seen.add(cand.id);
    if (cand.defeated || inBattleSet.has(cand.id)) continue;
    if (cand.isRaid || cand.isDungeonEncounter || cand.isPadSummon) continue;

    const ai = monsterAiMap?.get(cand.id);
    const candFx = ai ? ai.fx : cand.x + 0.5;
    const candFy = ai ? ai.fy : cand.y + 0.5;
    const candTx = Math.floor(candFx);
    const candTy = Math.floor(candFy);

    const candCell = mapGrid[candTy]?.[candTx] ?? mapGrid[cand.y]?.[cand.x];
    if (
      !candCell ||
      (!isInstancedZone && (candCell.tile === 'town' || isCoordInSafeTown(candTx, candTy, candCell.biome)))
    ) {
      continue;
    }

    const distToHero = Math.hypot(candFx - heroFx, candFy - heroFy);
    const distToPrimary = Math.hypot(candFx - primaryFx, candFy - primaryFy);
    const effectiveDist = Math.min(distToHero, distToPrimary);

    const samePack = Boolean(
      primaryEntity.packId && cand.packId && cand.packId === primaryEntity.packId
    );
    const isAggroed = Boolean(
      ai &&
        (ai.behavior === 'alert' || ai.behavior === 'chase' || ai.behavior === 'intercept') &&
        distToHero <= Math.max(AGGRO_PULL_MAX_RADIUS, effectiveRadius)
    );

    if (
      effectiveDist <= effectiveRadius ||
      isAggroed ||
      (samePack && effectiveDist <= PACK_RALLY_RADIUS)
    ) {
      const priority = samePack ? 0 : isAggroed ? 1 : 2;
      matches.push({
        entity: {
          ...cand,
          x: candTx,
          y: candTy,
        },
        dist: effectiveDist,
        priority,
      });
    }
  }

  matches.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.dist - b.dist;
  });

  return matches.slice(0, cap).map((m) => m.entity);
}

/**
 * Preserves full template strength for every secondary enemy (add) pulled into
 * multi-enemy combat so adds deal full intended damage and carry full rewards.
 */
function scaleAddTemplateForPackSize(baseTpl: EnemyTemplate, _totalGroupSize: number): EnemyTemplate {
  return {
    ...baseTpl,
  };
}

/**
 * Converts forced ambush horde / warband escort / proximity-gathered RoamingEntities into deduplicated
 * CombatAddEnemySpec[], scaling stats cleanly and preserving exact instance IDs and live coordinates.
 */
export function buildForcedCombatAddSpecs(params: {
  primaryEntity: RoamingEntity;
  forcedAdds: RoamingEntity[];
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroFloatPos?: { x: number; y: number };
  monsterAiMap?: Map<string, MonsterRuntimeState>;
  heroLevel: number;
  heroTier: number;
  timeOfDay: 'day' | 'night';
  isAscended: boolean;
  campaignComplete?: boolean;
  isThemedZone?: boolean;
  isGauntletFloor?: boolean;
  engagementSource?: 'player_attack' | 'enemy_rush';
  resolveAddTemplate?: (ent: RoamingEntity) => EnemyTemplate | undefined;
  pullReason?: CombatAddPullReason;
}): CombatAddEnemySpec[] {
  const {
    primaryEntity,
    forcedAdds,
    mapGrid,
    heroPos,
    heroFloatPos,
    monsterAiMap,
    heroLevel,
    heroTier,
    timeOfDay,
    isAscended,
    campaignComplete = false,
    isThemedZone = false,
    isGauntletFloor = false,
    engagementSource = 'player_attack',
    resolveAddTemplate,
    pullReason,
  } = params;
  if (!forcedAdds || forcedAdds.length === 0) return [];

  const heroFx = heroFloatPos ? heroFloatPos.x : heroPos.x + 0.5;
  const heroFy = heroFloatPos ? heroFloatPos.y : heroPos.y + 0.5;
  const primaryAi = monsterAiMap?.get(primaryEntity.id);
  const primaryFx = primaryAi ? primaryAi.fx : primaryEntity.x + 0.5;
  const primaryFy = primaryAi ? primaryAi.fy : primaryEntity.y + 0.5;

  const tierCap = getTierScaledMaxCombatAdds(heroTier, heroLevel, Boolean(primaryEntity.isBoss));
  const seen = new Set<string>([primaryEntity.id]);
  const deduped: RoamingEntity[] = [];
  for (const ent of forcedAdds) {
    if (!ent || !ent.id || ent.defeated || seen.has(ent.id)) continue;
    seen.add(ent.id);
    deduped.push(ent);
    if (deduped.length >= tierCap) break;
  }

  const totalGroupSize = 1 + deduped.length;
  const specs: CombatAddEnemySpec[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const raw = deduped[i];
    const ai = monsterAiMap?.get(raw.id);
    const candFx = ai ? ai.fx : raw.x + 0.5;
    const candFy = ai ? ai.fy : raw.y + 0.5;
    const liveTx = Math.floor(candFx);
    const liveTy = Math.floor(candFy);
    const effectiveDist = Math.min(
      Math.hypot(candFx - heroFx, candFy - heroFy),
      Math.hypot(candFx - primaryFx, candFy - primaryFy)
    );
    const isAggroed = Boolean(
      ai && (ai.behavior === 'alert' || ai.behavior === 'chase' || ai.behavior === 'intercept')
    );
    const resolvedPullReason: CombatAddPullReason =
      pullReason ??
      (isAggroed
        ? 'charging'
        : engagementSource === 'player_attack'
          ? 'rally'
          : 'nearby');

    const customTpl = resolveAddTemplate?.(raw);
    let resolvedEntity: RoamingEntity;
    let baseTpl: EnemyTemplate | undefined;
    if (customTpl) {
      resolvedEntity = {
        ...raw,
        x: liveTx,
        y: liveTy,
      };
      baseTpl = customTpl;
    } else {
      const livePositioned: RoamingEntity = {
        ...raw,
        x: liveTx,
        y: liveTy,
      };
      const audited =
        isThemedZone || isGauntletFloor || raw.isAmbushSpawn || raw.isWorldEvent
          ? livePositioned
          : auditEntityAtCoordinate(
              livePositioned,
              mapGrid,
              heroTier,
              heroPos,
              heroLevel,
              timeOfDay,
              { isAscended, campaignComplete }
            );
      const scaled = scaleRoamingEntity(audited, heroTier, { isAscended, campaignComplete });
      resolvedEntity = {
        ...audited,
        id: raw.id,
        packId: raw.packId ?? audited.packId,
        isWorldEvent: raw.isWorldEvent ?? audited.isWorldEvent,
        worldEventId: raw.worldEventId ?? audited.worldEventId,
        isRoamingChampion: raw.isRoamingChampion ?? audited.isRoamingChampion,
        isAmbushSpawn: raw.isAmbushSpawn ?? audited.isAmbushSpawn,
        bonusLootMult: raw.bonusLootMult ?? audited.bonusLootMult,
      };
      baseTpl = scaled ?? ENEMY_BESTIARY[audited.enemyId];
    }
    if (!baseTpl) continue;
    specs.push({
      entity: {
        ...resolvedEntity,
        level: baseTpl.level,
        tier: baseTpl.tier,
      },
      template: scaleAddTemplateForPackSize(baseTpl, totalGroupSize),
      level: baseTpl.level,
      isElite: Boolean(resolvedEntity.isRoamingChampion),
      arrivalTurn: 0,
      distanceTiles: Number(effectiveDist.toFixed(1)),
      pullReason: resolvedPullReason,
      slotIndex: specs.length + 1,
    });
  }
  return specs;
}

/**
 * Scans the overworld at the exact moment combat starts (whether initiated by player attack or by a
 * rushing monster) and pulls EVERY qualifying hostile enemy regardless of level:
 * - Every enemy actively alerted/charging/rushing the player
 * - Every hostile enemy within pull/rally range of either the player OR the engaged target
 * - Every packmate sharing the target's packId within pack rally range
 * Excludes safe towns/sanctuaries, respects MAX_COMBAT_ADDS (up to 20 total enemies), and deduplicates strictly by instance ID.
 */
export function scanProximityReinforcements(
  params: ScanProximityReinforcementsParams
): CombatAddEnemySpec[] {
  const {
    primaryEntity,
    allEntities,
    mapGrid,
    heroPos,
    heroFloatPos,
    monsterAiMap,
    engagementSource = 'player_attack',
    heroLevel,
    heroTier,
    timeOfDay,
    inBattleEntityIds,
    isAscended,
    campaignComplete = false,
    isTownMap,
    isMultiplayerGuest,
    isCustomEncounter,
    excludeIds,
    maxAddsOverride,
    isGauntletFloor = false,
    isThemedZone = false,
    proximityRadius,
    resolveAddTemplate,
  } = params;
  const pullRadius = Math.max(0.5, proximityRadius ?? PROXIMITY_PULL_RADIUS);

  // Never pull overworld adds into towns, raids, dungeons, flat non-floor gauntlets, colosseums, training, or co-op guest views
  if (
    isTownMap ||
    isMultiplayerGuest ||
    (!isGauntletFloor && isCustomEncounter) ||
    primaryEntity.isRaid ||
    primaryEntity.isDungeonEncounter ||
    (!isGauntletFloor && primaryEntity.id.startsWith('gauntlet-')) ||
    primaryEntity.id.startsWith('bastion-training-') ||
    primaryEntity.id.startsWith('colosseum-') ||
    primaryEntity.id.startsWith('duelist-')
  ) {
    return [];
  }

  // Resolve live floating coordinates for Hero and Engaged Primary Enemy
  const heroFx = heroFloatPos ? heroFloatPos.x : heroPos.x + 0.5;
  const heroFy = heroFloatPos ? heroFloatPos.y : heroPos.y + 0.5;
  const primaryAi = monsterAiMap?.get(primaryEntity.id);
  const primaryFx = primaryAi ? primaryAi.fx : primaryEntity.x + 0.5;
  const primaryFy = primaryAi ? primaryAi.fy : primaryEntity.y + 0.5;
  const primaryTx = Math.floor(primaryFx);
  const primaryTy = Math.floor(primaryFy);

  const isInstancedZone =
    isGauntletFloor ||
    Boolean(isThemedZone) ||
    (mapGrid.length <= 60 && (mapGrid[0]?.length ?? 0) <= 80);

  // Do not pull adds if combat somehow triggered inside a safe overworld town
  const primaryCell = mapGrid[primaryTy]?.[primaryTx] ?? mapGrid[primaryEntity.y]?.[primaryEntity.x];
  if (
    !isInstancedZone &&
    primaryCell &&
    (primaryCell.tile === 'town' ||
      isCoordInSafeTown(primaryTx, primaryTy, primaryCell.biome))
  ) {
    return [];
  }

  const inBattleSet = new Set(inBattleEntityIds);
  // Strict deduplication by instance ID (seeded with primaryEntity.id + any pre-claimed forced adds)
  const seenInstanceIds = new Set<string>([primaryEntity.id]);
  if (excludeIds) {
    for (const id of excludeIds) seenInstanceIds.add(id);
  }
  const tierCap = getTierScaledMaxCombatAdds(heroTier, heroLevel, Boolean(primaryEntity.isBoss));
  const existingClaimedCount = Math.max(0, seenInstanceIds.size - 1);
  const remainingTierCap = Math.max(0, tierCap - existingClaimedCount);
  const effectiveMaxAdds = Math.max(
    0,
    Math.min(MAX_COMBAT_ADDS, remainingTierCap, maxAddsOverride ?? MAX_COMBAT_ADDS)
  );
  if (effectiveMaxAdds === 0) return [];

  interface PullCandidate {
    entity: RoamingEntity;
    liveTx: number;
    liveTy: number;
    dist: number;
    samePack: boolean;
    pullReason: CombatAddPullReason;
  }

  const candidates: PullCandidate[] = [];

  for (const cand of allEntities) {
    if (!cand || !cand.id) continue;
    if (seenInstanceIds.has(cand.id)) continue;
    seenInstanceIds.add(cand.id);

    if (cand.defeated) continue;
    if (inBattleSet.has(cand.id)) continue;
    // Never pull separate Raids or Dungeon Encounters as side adds; all overworld mobs, elites,
    // champions, ambush waves, world-event foes, and mini-bosses within proximity combine cleanly regardless of type or packId.
    const samePackAsPrimary = Boolean(
      primaryEntity.packId && cand.packId && cand.packId === primaryEntity.packId
    );
    if (cand.isRaid || cand.isDungeonEncounter) {
      continue;
    }

    const ai = monsterAiMap?.get(cand.id);
    const candFx = ai ? ai.fx : cand.x + 0.5;
    const candFy = ai ? ai.fy : cand.y + 0.5;
    const candTx = Math.floor(candFx);
    const candTy = Math.floor(candFy);

    // Exclude safe towns / sanctuary tiles on the overworld
    const candCell = mapGrid[candTy]?.[candTx] ?? mapGrid[cand.y]?.[cand.x];
    if (
      !candCell ||
      (!isInstancedZone && (candCell.tile === 'town' || isCoordInSafeTown(candTx, candTy, candCell.biome)))
    ) {
      continue;
    }

    const distToHero = Math.hypot(candFx - heroFx, candFy - heroFy);
    const distToPrimary = Math.hypot(candFx - primaryFx, candFy - primaryFy);
    const effectiveDist = Math.min(distToHero, distToPrimary);

    const isActivelyChargingOrAggroed = Boolean(
      ai &&
        (ai.behavior === 'alert' ||
          ai.behavior === 'chase' ||
          ai.behavior === 'intercept') &&
        distToHero <= Math.max(AGGRO_PULL_MAX_RADIUS, pullRadius)
    );

    const isSamePackNearby = Boolean(
      samePackAsPrimary && effectiveDist <= PACK_RALLY_RADIUS
    );

    const isWithinPullRadius = effectiveDist <= pullRadius;

    if (isActivelyChargingOrAggroed || isWithinPullRadius || isSamePackNearby) {
      const pullReason: CombatAddPullReason =
        engagementSource === 'player_attack'
          ? isActivelyChargingOrAggroed && effectiveDist > pullRadius
            ? 'charging'
            : 'rally'
          : isActivelyChargingOrAggroed || isSamePackNearby
            ? 'charging'
            : 'nearby';
      candidates.push({
        entity: cand,
        liveTx: candTx,
        liveTy: candTy,
        dist: effectiveDist,
        samePack: samePackAsPrimary,
        pullReason,
      });
    }
  }

  if (candidates.length === 0) return [];

  // Prioritize same-pack allies first so pack members are never displaced by nearby stragglers,
  // then actively charging/rushing enemies, then closest rallying/nearby defenders.
  candidates.sort((a, b) => {
    if (a.samePack !== b.samePack) {
      return a.samePack ? -1 : 1;
    }
    if (a.pullReason !== b.pullReason) {
      if (a.pullReason === 'charging') return -1;
      if (b.pullReason === 'charging') return 1;
      if (a.pullReason === 'rally') return -1;
      if (b.pullReason === 'rally') return 1;
    }
    return a.dist - b.dist;
  });

  const selected = candidates.slice(0, effectiveMaxAdds);
  const totalGroupSize = 1 + selected.length + (excludeIds ? Math.max(0, excludeIds.size - 1) : 0);
  const specs: CombatAddEnemySpec[] = [];
  const emittedIds = new Set<string>([primaryEntity.id]);
  if (excludeIds) {
    for (const id of excludeIds) emittedIds.add(id);
  }

  for (let i = 0; i < selected.length; i++) {
    const { entity: rawCand, liveTx, liveTy, dist, pullReason } = selected[i];
    if (emittedIds.has(rawCand.id)) continue;

    const customTpl = resolveAddTemplate?.(rawCand);
    let resolvedEntity: RoamingEntity;
    let baseTpl: EnemyTemplate | undefined;
    if (customTpl) {
      resolvedEntity = {
        ...rawCand,
        x: liveTx,
        y: liveTy,
      };
      baseTpl = customTpl;
    } else {
      const livePositionedCand: RoamingEntity = {
        ...rawCand,
        x: liveTx,
        y: liveTy,
      };
      const skipAudit = Boolean(
        isThemedZone || isGauntletFloor || livePositionedCand.isAmbushSpawn || livePositionedCand.isWorldEvent
      );
      const audited = skipAudit
        ? livePositionedCand
        : auditEntityAtCoordinate(
            livePositionedCand,
            mapGrid,
            heroTier,
            heroPos,
            heroLevel,
            timeOfDay,
            { isAscended, campaignComplete }
          );
      const scaled = scaleRoamingEntity(audited, heroTier, { isAscended, campaignComplete });
      resolvedEntity = {
        ...audited,
        id: rawCand.id,
        packId: rawCand.packId ?? audited.packId,
        isWorldEvent: rawCand.isWorldEvent ?? audited.isWorldEvent,
        worldEventId: rawCand.worldEventId ?? audited.worldEventId,
        isRoamingChampion: rawCand.isRoamingChampion ?? audited.isRoamingChampion,
        isAmbushSpawn: rawCand.isAmbushSpawn ?? audited.isAmbushSpawn,
        bonusLootMult: rawCand.bonusLootMult ?? audited.bonusLootMult,
      };
      baseTpl = scaled ?? ENEMY_BESTIARY[audited.enemyId];
    }
    if (!baseTpl) continue;

    emittedIds.add(rawCand.id);

    const addTemplate = scaleAddTemplateForPackSize(baseTpl, totalGroupSize);

    specs.push({
      entity: { ...resolvedEntity, level: addTemplate.level, tier: addTemplate.tier },
      template: addTemplate,
      level: addTemplate.level,
      isElite: Boolean(resolvedEntity.isRoamingChampion),
      // Pull ALL qualifying nearby & charging adds immediately into Turn 1
      arrivalTurn: 0,
      distanceTiles: Number(dist.toFixed(1)),
      pullReason,
      slotIndex: specs.length + 1,
    });
  }

  return specs;
}

export function buildInitialPackAdds(specs: CombatAddEnemySpec[]): CombatAddUnitState[] {
  const seen = new Set<string>();
  const result: CombatAddUnitState[] = [];
  for (const spec of specs) {
    if (seen.has(spec.entity.id)) continue;
    seen.add(spec.entity.id);
    const maxWard = spec.entity.isRoamingChampion
      ? Math.round(spec.template.hp * 0.22)
      : 0;
    result.push({
      id: spec.entity.id,
      entity: spec.entity,
      template: spec.template,
      level: spec.level,
      isElite: spec.isElite,
      hp: spec.template.hp,
      maxHp: spec.template.hp,
      ward: maxWard,
      maxWard,
      statuses: [],
      arrivalTurn: spec.arrivalTurn,
      arrived: true,
      defeated: false,
      pullReason: spec.pullReason,
      slotIndex: result.length + 1,
      anim: 'idle',
    });
  }
  return result;
}

export interface PackBonusRewardTotals {
  defeatedAddCount: number;
  bonusXp: number;
  bonusGold: number;
  defeatedAddIds: string[];
  defeatedEnemyTemplateIds: string[];
}

export function computeDefeatedPackRewards(
  adds: CombatAddUnitState[],
  xpGoldMultiplier = 1
): PackBonusRewardTotals {
  let bonusXp = 0;
  let bonusGold = 0;
  const defeatedAddIds: string[] = [];
  const defeatedEnemyTemplateIds: string[] = [];

  for (const add of adds) {
    if (!add.defeated) continue;
    defeatedAddIds.push(add.id);
    defeatedEnemyTemplateIds.push(add.template.id);
    bonusXp += Math.max(1, Math.round(add.template.xpReward * xpGoldMultiplier * 0.32));
    bonusGold += Math.max(1, Math.round(add.template.goldReward * xpGoldMultiplier * 0.65));
  }

  return {
    defeatedAddCount: defeatedAddIds.length,
    bonusXp,
    bonusGold,
    defeatedAddIds,
    defeatedEnemyTemplateIds,
  };
}
