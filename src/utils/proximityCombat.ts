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

/** Tightened pull / defensive rally radius around BOTH the hero AND the engaged enemy */
export const PROXIMITY_PULL_RADIUS = 3.6;
/** Tightened rally radius for mobs sharing the exact same packId as the engaged enemy */
export const PACK_RALLY_RADIUS = 4.6;
/** Tightened range cap for enemies actively in alert/chase/intercept aggro state */
export const AGGRO_PULL_MAX_RADIUS = 7.0;
/** Max total enemies in a single encounter (1 Lead + up to 19 Adds = 20 at Tier 10) */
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
  /** Optional custom template resolver for procedural floor mobs (e.g. celestial Spire roster) */
  resolveAddTemplate?: (ent: RoamingEntity) => EnemyTemplate | undefined;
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
 * Converts forced ambush horde / warband escort RoamingEntities into deduplicated CombatAddEnemySpec[],
 * scaling stats cleanly and preserving exact instance IDs.
 */
export function buildForcedCombatAddSpecs(params: {
  primaryEntity: RoamingEntity;
  forcedAdds: RoamingEntity[];
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroLevel: number;
  heroTier: number;
  timeOfDay: 'day' | 'night';
  isAscended: boolean;
  pullReason?: CombatAddPullReason;
}): CombatAddEnemySpec[] {
  const {
    primaryEntity,
    forcedAdds,
    mapGrid,
    heroPos,
    heroLevel,
    heroTier,
    timeOfDay,
    isAscended,
    pullReason = 'charging',
  } = params;
  if (!forcedAdds || forcedAdds.length === 0) return [];

  const seen = new Set<string>([primaryEntity.id]);
  const deduped: RoamingEntity[] = [];
  for (const ent of forcedAdds) {
    if (!ent || !ent.id || seen.has(ent.id)) continue;
    seen.add(ent.id);
    deduped.push(ent);
    if (deduped.length >= MAX_COMBAT_ADDS) break;
  }

  const totalGroupSize = 1 + deduped.length;
  const specs: CombatAddEnemySpec[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const raw = deduped[i];
    const audited = auditEntityAtCoordinate(
      raw,
      mapGrid,
      heroTier,
      heroPos,
      heroLevel,
      timeOfDay,
      { isAscended }
    );
    const scaled = scaleRoamingEntity(audited, heroTier, { isAscended });
    const baseTpl = scaled ?? ENEMY_BESTIARY[audited.enemyId];
    if (!baseTpl) continue;
    specs.push({
      entity: { ...audited, id: raw.id, level: baseTpl.level, tier: baseTpl.tier },
      template: scaleAddTemplateForPackSize(baseTpl, totalGroupSize),
      level: baseTpl.level,
      isElite: Boolean(audited.isRoamingChampion),
      arrivalTurn: 0,
      distanceTiles: 1.5,
      pullReason,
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
    isTownMap,
    isMultiplayerGuest,
    isCustomEncounter,
    excludeIds,
    maxAddsOverride,
    isGauntletFloor = false,
    isThemedZone = false,
    resolveAddTemplate,
  } = params;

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
  const effectiveMaxAdds = Math.max(0, Math.min(MAX_COMBAT_ADDS, maxAddsOverride ?? MAX_COMBAT_ADDS));
  if (effectiveMaxAdds === 0) return [];

  interface PullCandidate {
    entity: RoamingEntity;
    liveTx: number;
    liveTy: number;
    dist: number;
    pullReason: CombatAddPullReason;
  }

  const candidates: PullCandidate[] = [];

  for (const cand of allEntities) {
    if (!cand || !cand.id) continue;
    if (seenInstanceIds.has(cand.id)) continue;
    seenInstanceIds.add(cand.id);

    if (cand.defeated) continue;
    if (inBattleSet.has(cand.id)) continue;
    // Never pull separate Raids or World Event Bosses as side adds.
    // Allow Champions (isRoamingChampion) to join their pack; keep separate standalone World Bosses out unless sharing packId.
    const samePackAsPrimary = Boolean(
      primaryEntity.packId && cand.packId && cand.packId === primaryEntity.packId
    );
    if (
      cand.isRaid ||
      cand.isWorldEvent ||
      cand.isBloodMoonBossSpawn ||
      (cand.isBoss && !cand.isRoamingChampion && !isGauntletFloor && !samePackAsPrimary)
    ) {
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
        distToHero <= AGGRO_PULL_MAX_RADIUS
    );

    const isSamePackNearby = Boolean(
      samePackAsPrimary && effectiveDist <= PACK_RALLY_RADIUS
    );

    const isWithinPullRadius = effectiveDist <= PROXIMITY_PULL_RADIUS;

    if (isActivelyChargingOrAggroed || isWithinPullRadius || isSamePackNearby) {
      const pullReason: CombatAddPullReason =
        engagementSource === 'player_attack'
          ? isActivelyChargingOrAggroed && effectiveDist > PROXIMITY_PULL_RADIUS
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
        pullReason,
      });
    }
  }

  if (candidates.length === 0) return [];

  // Prioritize actively charging/rushing enemies first, then closest rallying/nearby defenders
  candidates.sort((a, b) => {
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
      const audited = auditEntityAtCoordinate(
        livePositionedCand,
        mapGrid,
        heroTier,
        heroPos,
        heroLevel,
        timeOfDay,
        { isAscended }
      );
      const scaled = scaleRoamingEntity(audited, heroTier, { isAscended });
      resolvedEntity = { ...audited, id: rawCand.id };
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
    bonusXp += Math.max(1, Math.round(add.template.xpReward * xpGoldMultiplier));
    bonusGold += Math.max(1, Math.round(add.template.goldReward * xpGoldMultiplier));
  }

  return {
    defeatedAddCount: defeatedAddIds.length,
    bonusXp,
    bonusGold,
    defeatedAddIds,
    defeatedEnemyTemplateIds,
  };
}
