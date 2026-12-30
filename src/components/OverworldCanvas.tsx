import { useEffect, useRef, useState } from 'react';
import { Direction4 } from '../data/artSpecData';
import {
  BIOMES,
  BiomeId,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapTileCell,
  TileType,
  WORLD_NODES,
  WORLD_PORTS,
  WorldNode,
  WorldPort,
  getPortAt,
  getWorldBlockedRectAt,
  isZoneAboveHeroTier,
} from '../data/worldData';
import { BIOME_SPELL_SHOPS } from '../data/shopSkillsData';
import { IMMORTAL_ENCOUNTERS, OUTER_REALM_BY_ID, OuterRealmId } from '../data/realmImmortalData';
import { getLocalRealmPersonalBest } from '../leaderboardService';
import { formatNumber } from '../utils/formatNumber';
import { getEffectiveAscensionId, isEndgameAscensionUnlocked } from '../data/ascensionData';
import { scaleRoamingEntity, WeatherDefinition } from '../data/combatData';
import { isCampaignCompleted } from '../data/campaignZonesData';
import { canHeroUsePets, getPetById, PET_TYPE_META } from '../data/petData';
import { computeHeroViewDistanceBreakdown } from '../data/lootData';
import {
  shouldFlipSpriteForFacing,
  type FacingDirection,
} from '../utils/sprites/spriteFacing';
import {
  QuestIndicatorState,
  ZONE_QUEST_NPCS_BY_ID,
  getAquariusIndicatorState,
  getForgeMasterIndicatorState,
  getHorsemanIndicatorState,
  getHorsemanTrackingInfo,
  getTaweretIndicatorState,
  getVanHelsingIndicatorState,
  getZoneQuestIndicatorState,
  getZoneQuestState,
  isHorsemanQuestId,
  resolveTrackedQuestCompassTarget,
} from '../data/questData';
import { STONEHENGE_DUNGEONS, findDungeonAt, getDungeonThemeMeta, isDungeonEntranceTile } from '../data/dungeonData';
import { NPC_DUELISTS_BY_ID } from '../data/duelistCardData';
import {
  FOUNTAIN_COOLDOWN_MS,
  HeroBuildState,
  RoamingEntity,
  WanderingMerchantState,
  CaravanAmbushState,
} from '../types/game';
import {
  SHRINE_NODE_COOLDOWN_MS,
  getActiveShrineRemainingSec,
  getSafeTownAt,
} from '../data/explorationGauntletData';
import {
  ColosseumArenaDef,
  EUROPEAN_COLOSSEUMS,
  StygianRiftState,
} from '../data/forgeEndgameData';
import type { RemotePlayerPresence, SyncedPeerSummon } from '../types/multiplayer';
import { drawPixelSprite, SpriteKey } from '../utils/pixelSprites';
import { isHdHeroSpriteKey } from '../utils/sprites/hdHeroSprites';
import { getHdMobOrBossCanvas } from '../utils/sprites/hdMobSprites';
import {
  getRealmPortalCanvas,
  hasCustomRealmPortalSprite,
  type CustomRealmPortalId,
} from '../utils/sprites/realmPortalSprites';
import { getWhisperingBarrowsNodeCanvas } from '../utils/sprites/whisperingBarrowsArt';
import {
  getTrainingTargetSpriteCanvas,
  type TrainingEncounterType,
} from '../utils/sprites/trainingTargetSprites';
import {
  getHdEnvCanvas,
  getHdTerrainPattern,
  getHdTerrainPatternByKey,
  getHdTerrainVariantPattern,
  getHdTerrainVariantPatternByKey,
  getTerrainPatternVersion,
  getThemedZoneTerrainSwatch,
  HD_TERRAIN_PATTERN_SCALE,
  HdEnvPropKey,
  preloadThemedDungeonArt,
  subscribeHdEnvLoad,
} from '../utils/sprites/hdEnvironmentSprites';
import { SpriteManager } from '../utils/SpriteManager';
import {
  CanvasPixelBadgeKind,
  SAVATHUN_GOTHIC_PALETTE,
  TownBuildingKind,
  WallOrientation,
  WorldBuildingKind,
  drawBakedBastionGothicBuilding,
  drawBakedSpecialLandmark,
  drawBakedTownInteriorBuilding,
  drawBakedTownStructure,
  drawBakedWorldBuilding,
  drawFloatingPixelBadgeWithIcon,
  drawOverworldQuestMarker,
  getBiomeArchPalette64,
} from '../utils/sprites/pixelBuildingEngine';
import { auditEntityAtCoordinate } from '../utils/spawnEngine';
import { soundFx } from '../utils/soundFx';
import {
  isAmbientImmersionEnabled,
  usePerformanceSettings,
} from '../utils/performanceSettings';
import { useUiLayoutSettings } from '../utils/uiLayoutSettings';
import {
  computeDirectionalWalkPose,
  drawDirectionalPixelSprite,
  resolveDirection4FromVector,
} from '../utils/sprites/directionalSprite';
import {
  createOverworldPetFollowerState,
  resetOverworldPetFollower,
  stepOverworldPetFollower,
} from '../utils/overworldPetFollower';
import { isRoadConnectableTile } from '../utils/overworldRoadNetwork';
import {
  createHeroMotionState,
  createOverworldImmersionState,
  drawBiomeMicroLandmark,
  drawHeroMotionDebugOverlay,
  drawShorelineRipples,
  drawSwayingGrassTuft,
  drawTownOrShrineLantern,
  installMotionDebugGlobal,
  isMotionDebugEnabled,
  renderOverworldImmersionOverlay,
  resetHeroMotionState,
  resetOverworldImmersionState,
  stepHeroMotionState,
  stepOverworldImmersion,
  type HeroMotionState,
} from '../utils/overworldImmersion';
import {
  GP_BUTTON,
  getActiveGamepads,
  isGamepadButtonPressed,
  readStickVector,
} from '../utils/gamepad';
import { subscribeInputFlush } from '../utils/inputFlush';
import {
  findPolygonAtWorldPoint,
  getCellCentroid,
  getEdgeMidPoint,
  getMobAsyncMotion,
  getMobWorldPos,
  getVertexPoint,
  Point2D,
  traceCellPolygon,
  unitHash2D,
} from '../utils/polygonGrid';
import {
  drawClusteredLandmark,
  getClusteredLandmarkAt,
  getTerrainTravelProfile,
  type ClusteredLandmarkInfo,
} from '../utils/overworldLandmarksAndTerrain';
import {
  alertNearbyTerritorialGuards,
  drawMonsterBehaviorIndicator,
  evaluateCombatInitiative,
  rallyNearbyMonstersOnAttack,
  stepOverworldMonsterAI,
  type MonsterRuntimeState,
} from '../utils/overworldMonsterAI';
import {
  renderDynamicHazardOverlay,
  type ActiveOverworldHazard,
  type OverworldLiveEvent,
} from '../utils/overworldDynamicEvents';
import {
  computeOverhangFadeAlpha,
  draw25DObstacle,
  drawCliffChasmDropOff,
  drawDarkFantasySilhouetteProp,
  drawParallaxAbyssHorizon,
  drawTerraceStepTrim,
  isTallObstacleKind,
  type DarkFantasySilhouetteKind,
} from '../utils/overworldTerrainObstacles';
import { findOverworldAStarPath } from '../utils/overworldPathfinding';
import {
  collectNearbyOverworldCombatAdds,
  PROXIMITY_PULL_RADIUS,
} from '../utils/proximityCombat';

interface OverworldCanvasProps {
  mapGrid: MapTileCell[][];
  hero: HeroBuildState;
  heroPos: { x: number; y: number };
  setHeroPos: (pos: { x: number; y: number }) => void;
  fogGrid: number[][];
  entities: RoamingEntity[];
  showCollisionOverlay: boolean;
  isModalOpen: boolean;
  onTriggerCombat: (entity: RoamingEntity, nearbyAdds?: RoamingEntity[]) => void;
  /** Configurable proximity pull radius (tiles) for gathering nearby overworld monsters into one fight */
  proximityAggroRadius?: number;
  onActivateObelisk: (obeliskId: string, x: number, y: number, label: string) => void;
  onUseShrine: (shrineId: string, label: string) => void;
  onEnterPort: (port: WorldPort) => void;
  onEnterShop: (biome: BiomeId) => void;
  heroDir: Direction4;
  setHeroDir: (dir: Direction4) => void;
  onStepMoveRef?: React.MutableRefObject<((dx: number, dy: number) => void) | null>;
  onHoldMoveRef?: React.MutableRefObject<((dx: number, dy: number) => void) | null>;
  timeOfDay: 'day' | 'night';
  cameraZoom: number;
  onChangeCameraZoom: React.Dispatch<React.SetStateAction<number>>;
  cameraPan: { x: number; y: number };
  onChangeCameraPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  onOpenTaweretGuide?: () => void;
  onOpenHorsemanModal?: () => void;
  onOpenVanHelsingModal?: () => void;
  onOpenDuelistModal?: (duelistId: string) => void;
  activeWeather?: WeatherDefinition;
  onOpenChest?: (chestId: string, label: string, biome: BiomeId) => void;
  onEnterDungeon?: (x: number, y: number, biome: BiomeId, tile: TileType, explicitDungeonId?: string) => void;
  onGamepadInteractRef?: React.MutableRefObject<(() => void) | null>;
  activeNodes?: WorldNode[];
  activePorts?: WorldPort[];
  isGreeceMap?: boolean;
  isTownMap?: boolean;
  isPaleBastionRealm?: boolean;
  isAstralSpireRealm?: boolean;
  isGauntletFloor?: boolean;
  gauntletStairsUnlocked?: boolean;
  gauntletModifierAccent?: string;
  gauntletAmbientTint?: string;
  isThemedZone?: boolean;
  themedZoneAmbientTint?: string;
  themedZoneAccentHex?: string;
  onEnterPortal?: (node: WorldNode) => void;
  onOpenZoneQuestModal?: (zoneQuestId: string) => void;
  shrineCooldowns?: Record<string, number>;
  wanderingMerchant?: WanderingMerchantState | null;
  caravanAmbush?: CaravanAmbushState | null;
  onInteractTown?: (townId: string) => void;
  onInteractTownNpc?: (node: WorldNode) => void;
  onInteractAstralSpire?: () => void;
  onInteractMerchant?: () => void;
  onInteractCaravanAmbush?: () => void;
  stygianRift?: StygianRiftState | null;
  strongholdMountSpeedBonusPct?: number;
  onInteractPaleBastion?: () => void;
  onInteractGatesTartarus?: () => void;
  onInteractColosseum?: (arenaId: ColosseumArenaDef['id']) => void;
  onInteractStygianRift?: () => void;
  onInteractSummoningPad?: (zoneId: string, label: string) => void;
  remotePlayer?: RemotePlayerPresence | null;
  remotePlayers?: RemotePlayerPresence[];
  remotePeerSummons?: SyncedPeerSummon[];
  currentMapScopeId?: string;
  currentTownScopeId?: string | null;
  inBattleEntityIds?: string[];
  isMultiplayerGuest?: boolean;
  onLocalFloatChange?: (fx: number, fy: number, dir: Direction4) => void;
  activeTrainingTargetType?: TrainingEncounterType;
  isMidwinterActive?: boolean;
  activeWorldHazard?: ActiveOverworldHazard | null;
  activeLiveEvent?: OverworldLiveEvent | null;
  landmarkCooldowns?: Record<string, number>;
  postCombatGraceUntilMs?: number;
  onTriggerMicroLandmark?: (landmark: ClusteredLandmarkInfo) => void;
  onTerritorialGuardAlert?: (guardCount: number) => void;
  externalMonsterAiMapRef?: React.MutableRefObject<Map<string, MonsterRuntimeState>>;
  externalHeroFloatRef?: React.MutableRefObject<{ x: number; y: number }>;
}

export const TILE_PX = 28;
export const BASE_OVERWORLD_ZOOM = 2.35;
export const DEFAULT_OVERWORLD_ZOOM = Number((BASE_OVERWORLD_ZOOM * 1.52).toFixed(3));
export const MIN_OVERWORLD_ZOOM = 1.4;
export const MAX_OVERWORLD_ZOOM = 4.6;

/**
 * Computes responsive 3D-leaning camera projection metrics so the floor plane foreshortens
 * into a crisp oblique 3D perspective while upright actors, walls, trees, and shrines counter-scale
 * to stand tall without distortion, and click/drag math inverts with 100% accuracy.
 */
function get3DCameraProjection(
  cameraZoom: number,
  viewportWidth: number,
  viewportHeight: number,
  isThemedOrDungeon: boolean
): { effZoom: number; tiltY: number; uprightScaleY: number } {
  const minDim = Math.min(viewportWidth, viewportHeight);
  const aspect = viewportWidth / Math.max(1, viewportHeight);
  const widthScale =
    viewportWidth < 420 ? 0.84 : viewportWidth < 640 ? 0.9 : viewportWidth < 900 ? 0.95 : 1.0;
  const heightGuard = minDim < 380 ? 0.9 : aspect > 2.05 ? 0.94 : 1.0;
  const responsiveScale = Math.max(0.76, Math.min(1.04, widthScale * heightGuard));
  const clampedZoom = Math.max(MIN_OVERWORLD_ZOOM, Math.min(MAX_OVERWORLD_ZOOM, cameraZoom));
  const effZoom = clampedZoom * responsiveScale;
  const tiltY = isThemedOrDungeon ? 0.84 : 0.88;
  return { effZoom, tiltY, uprightScaleY: 1 / tiltY };
}

const HERO_MAX_SPEED_TILES_PER_SEC = 2.85;
const HERO_ACCEL = 16.0;
const HERO_FRICTION = 14.0;
const HERO_COLLISION_RADIUS = 0.24;
const PROXIMITY_INTERACT_RADIUS = 3.85;
const getMaxViewRadius = (archetype: HeroBuildState['archetype']): number =>
  archetype === 'rogue' || archetype === 'warden' ? 8.2 : 7.2;

export function clampCameraToMapBounds(
  camX: number,
  camY: number,
  effW: number,
  effH: number,
  mapCols: number,
  mapRows: number
): { x: number; y: number } {
  const worldW = mapCols * TILE_PX;
  const worldH = mapRows * TILE_PX;
  return {
    x: worldW <= effW ? (worldW - effW) / 2 : Math.max(0, Math.min(worldW - effW, camX)),
    y: worldH <= effH ? (worldH - effH) / 2 : Math.max(0, Math.min(worldH - effH, camY)),
  };
}

function drawSoftDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  maxAlpha: number,
  colorRgb = '4, 6, 12',
  rotation = 0
): void {
  if (rx <= 0.2 || ry <= 0.2 || maxAlpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  if (rotation !== 0) {
    ctx.rotate(rotation);
  }
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.14, 0, 0, rx);
  grad.addColorStop(0, `rgba(${colorRgb}, ${maxAlpha.toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(${colorRgb}, ${(maxAlpha * 0.56).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function clampCameraPan(
  pan: { x: number; y: number },
  heroPos: { x: number; y: number },
  mapCols: number = MAP_WIDTH,
  mapRows: number = MAP_HEIGHT
): { x: number; y: number } {
  const hCenter = getCellCentroid(heroPos.x, heroPos.y, TILE_PX);
  const minWorldX = -TILE_PX * 2;
  const maxWorldX = (mapCols + 2) * TILE_PX;
  const minWorldY = -TILE_PX * 2;
  const maxWorldY = (mapRows + 2) * TILE_PX;
  const clampedCenterX = Math.max(minWorldX, Math.min(maxWorldX, hCenter.x + pan.x));
  const clampedCenterY = Math.max(minWorldY, Math.min(maxWorldY, hCenter.y + pan.y));
  return {
    x: Math.round(clampedCenterX - hCenter.x),
    y: Math.round(clampedCenterY - hCenter.y),
  };
}

// Bilinearly maps continuous tile-space coords (fx, fy) onto exact organic polygon centroids
function getContinuousWorldPos(fx: number, fy: number, tilePx: number): Point2D {
  const baseX = fx - 0.5;
  const baseY = fy - 0.5;
  const tx = Math.floor(baseX);
  const ty = Math.floor(baseY);
  const u = baseX - tx;
  const v = baseY - ty;

  const c00 = getCellCentroid(tx, ty, tilePx);
  if (Math.abs(u) < 1e-4 && Math.abs(v) < 1e-4) {
    return c00;
  }
  const c10 = getCellCentroid(tx + 1, ty, tilePx);
  const c01 = getCellCentroid(tx, ty + 1, tilePx);
  const c11 = getCellCentroid(tx + 1, ty + 1, tilePx);

  const w00 = (1 - u) * (1 - v);
  const w10 = u * (1 - v);
  const w01 = (1 - u) * v;
  const w11 = u * v;
  return {
    x: c00.x * w00 + c10.x * w10 + c01.x * w01 + c11.x * w11,
    y: c00.y * w00 + c10.y * w10 + c01.y * w01 + c11.y * w11,
  };
}

const K = (n: number) => (n * TILE_PX) / 48;

function getEntityOverworldSpriteSize(
  ent: Pick<RoamingEntity, 'isRaid' | 'isBoss' | 'isRoamingChampion' | 'sprite'>
): number {
  if (ent.isRaid) return 54;
  if (ent.isBoss) return isHdHeroSpriteKey(ent.sprite) ? 40 : 30;
  if (ent.isRoamingChampion) return isHdHeroSpriteKey(ent.sprite) ? 26 : 23;
  return isHdHeroSpriteKey(ent.sprite) ? 22 : 19;
}

function getNpcOverworldSpriteSize(sprite: SpriteKey): number {
  return isHdHeroSpriteKey(sprite) ? 22 : 19;
}

const STRUCTURE_TILES = new Set<TileType>([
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
  'summoning_pad',
  'forum',
]);

// Tiles used as decorative courtyard/sanctum floors inside PoE2-style themed zones & Gauntlet floors
// rather than standalone overworld 20-wave dungeon buildings.
const THEMED_ZONE_COURTYARD_TILES = new Set<TileType>([
  'stone_circle',
  'forum',
  'ziggurat',
  'sun_temple',
  'clay_ruin',
  'labyrinth',
  'stepwell',
  'pagoda',
]);

function isWoodedTile(tile: TileType): boolean {
  return tile === 'pine' || tile === 'cherry_grove' || tile === 'jungle' || tile === 'dense_forest';
}

interface TreeInstance {
  wx: number;
  wy: number;
  scale: number;
  kind: 'pine' | 'cherry' | 'jungle' | 'oak' | 'acacia';
  shade: number;
  flipX: boolean;
  variant: 'gnarled' | 'withered' | 'soot' | 'mossy';
  tiltRad: number;
  toneJitter: number;
}

function drawHdEnvSprite(
  ctx: CanvasRenderingContext2D,
  key: HdEnvPropKey,
  dx: number,
  dy: number,
  dw: number,
  dh: number = dw,
  flipX: boolean = false,
  filterStr?: string
): boolean {
  const spriteCanvas = getHdEnvCanvas(key);
  if (!spriteCanvas) return false;
  const prevSmoothing = ctx.imageSmoothingEnabled;
  const prevFilter = ctx.filter;
  ctx.imageSmoothingEnabled = false;
  if (filterStr) {
    ctx.filter = filterStr;
  }
  const rx = Math.round(dx);
  const ry = Math.round(dy);
  const rw = Math.round(dw);
  const rh = Math.round(dh);
  if (flipX) {
    ctx.save();
    ctx.translate(rx + rw, ry);
    ctx.scale(-1, 1);
    ctx.drawImage(spriteCanvas, 0, 0, rw, rh);
    ctx.restore();
  } else {
    ctx.drawImage(spriteCanvas, rx, ry, rw, rh);
  }
  if (filterStr) {
    ctx.filter = prevFilter;
  }
  ctx.imageSmoothingEnabled = prevSmoothing;
  return true;
}

/**
 * Renders 3D depth cues & varied surface details on floor tiles in themed dungeon zones:
 * - Soft ambient-occlusion shadow cast south from northern walls/obstacles/cliffs
 * - Raised 3D stone/cliff drop-off ledges bordering water or chasms to the south
 * - Deterministic regional micro-details (cracked flagstones, moss seams, fallen leaves,
 *   snow drifts, damp reflective puddles, and faint floor runes) to break up tile repetition.
 */
function drawThemed3DFloorDetails(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  mapGrid: MapTileCell[][],
  px: number,
  py: number,
  tilePx: number,
  isNight: boolean,
  isGauntletFloor: boolean
): void {
  const gx = cell.x;
  const gy = cell.y;
  const rx = Math.round(px);
  const ry = Math.round(py);

  if (cell.walkable && cell.tile !== 'water') {
    // 1. 3D Wall-Edge Ambient Occlusion shadow cast onto floor directly south of solid walls/obstacles/mountains
    const northCell = mapGrid[gy - 1]?.[gx];
    const northSolid =
      northCell &&
      (Boolean(northCell.obstacle) ||
        northCell.tile === 'mountain' ||
        northCell.tile === 'dense_forest' ||
        northCell.tile === 'building');
    if (northSolid) {
      ctx.fillStyle = isNight ? 'rgba(3, 6, 15, 0.54)' : 'rgba(5, 9, 18, 0.40)';
      ctx.fillRect(rx, ry, tilePx + 1, 5);
      ctx.fillStyle = isNight ? 'rgba(3, 6, 15, 0.28)' : 'rgba(5, 9, 18, 0.18)';
      ctx.fillRect(rx, ry + 5, tilePx + 1, 4);
    }

    // Left (West) solid wall edge casts subtle directional side shadow (top-left key light -> soft east shadow)
    const westCell = mapGrid[gy]?.[gx - 1];
    const westSolid =
      westCell &&
      (Boolean(westCell.obstacle) ||
        westCell.tile === 'mountain' ||
        westCell.tile === 'dense_forest' ||
        westCell.tile === 'building');
    if (westSolid) {
      ctx.fillStyle = isNight ? 'rgba(3, 6, 15, 0.38)' : 'rgba(5, 9, 18, 0.26)';
      ctx.fillRect(rx, ry, 5, tilePx + 1);
    }

    // 2. 3D Raised Ledge / Cliff Drop-off lip when bordering water, astral chasm, or wall drop to the south
    const southCell = mapGrid[gy + 1]?.[gx];
    if (southCell && southCell.tile === 'water') {
      ctx.fillStyle = isGauntletFloor ? '#A78BFA' : '#CBD5E1';
      ctx.fillRect(rx, ry + tilePx - 3, tilePx + 1, 1);
      ctx.fillStyle = isGauntletFloor ? '#3B0764' : '#1E293B';
      ctx.fillRect(rx, ry + tilePx - 2, tilePx + 1, 5);
      ctx.fillStyle = 'rgba(4, 7, 14, 0.65)';
      ctx.fillRect(rx, ry + tilePx + 3, tilePx + 1, 3);
    }

    // 3. Varied per-tile surface micro-details breaking up repeating floor patterns
    const h1 = unitHash2D(gx, gy, 1543);
    const h2 = unitHash2D(gx, gy, 2111);
    const h3 = unitHash2D(gx, gy, 2879);

    // Subtle stone flagstone bevel, grime smudges & hairline cracks (no hard per-tile grid box)
    if (cell.tile === 'road' || THEMED_ZONE_COURTYARD_TILES.has(cell.tile) || isGauntletFloor) {
      if (h1 < 0.42) {
        const cx = rx + 4 + Math.floor(h2 * (tilePx - 10));
        const cy = ry + 4 + Math.floor(h3 * (tilePx - 10));
        ctx.fillStyle = isGauntletFloor ? 'rgba(196, 181, 253, 0.14)' : 'rgba(168, 178, 190, 0.08)';
        ctx.fillRect(cx, cy, 5, 1);
        ctx.fillStyle = 'rgba(6, 8, 12, 0.42)';
        ctx.fillRect(cx + 1, cy + 1, 4, 1);
        ctx.fillRect(cx + 4, cy + 2, 2, 1);
      } else if (!isGauntletFloor && h1 > 0.72) {
        // Soot scorch / damp mire smudge on worn dungeon stone
        const sx2 = rx + 5 + Math.floor(h2 * (tilePx - 12));
        const sy2 = ry + 6 + Math.floor(h3 * (tilePx - 12));
        ctx.fillStyle = h3 > 0.5 ? 'rgba(10, 12, 16, 0.28)' : 'rgba(22, 30, 24, 0.28)';
        ctx.beginPath();
        ctx.ellipse(sx2, sy2, 4.2, 2.2, h2 * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (isGauntletFloor && h1 > 0.78) {
        // Glowing astrolabe floor glyph inlay
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.24)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(rx + tilePx * 0.5, ry + tilePx * 0.5, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (cell.biome === 'scandinavia' || cell.biome === 'greenland' || cell.biome === 'iceland' || cell.tile === 'tundra') {
      // Wind-swept frost slate & ash-grey slush drift
      if (h1 < 0.34) {
        const dx = rx + 3 + Math.floor(h2 * 12);
        const dy = ry + 5 + Math.floor(h3 * 14);
        ctx.fillStyle = 'rgba(186, 198, 212, 0.22)';
        ctx.fillRect(dx, dy, 8, 2);
        ctx.fillStyle = 'rgba(120, 144, 166, 0.16)';
        ctx.fillRect(dx + 1, dy + 2, 6, 1);
      }
    } else if (cell.biome === 'eastern_europe' || cell.tile === 'reed') {
      // Dark murky mire puddle or fallen dead leaves
      if (h1 < 0.22) {
        const px2 = rx + 6 + Math.floor(h2 * 10);
        const py2 = ry + 7 + Math.floor(h3 * 10);
        ctx.fillStyle = isNight ? 'rgba(10, 18, 26, 0.50)' : 'rgba(18, 30, 36, 0.42)';
        ctx.beginPath();
        ctx.ellipse(px2, py2, 5.4, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.fillRect(px2 - 2, py2 - 1, 3, 1);
      } else if (h1 < 0.46) {
        const lx = rx + 4 + Math.floor(h2 * 16);
        const ly = ry + 4 + Math.floor(h3 * 16);
        ctx.fillStyle = h2 > 0.5 ? '#6B3812' : '#4A2C16';
        ctx.fillRect(lx, ly, 2, 1);
        ctx.fillStyle = '#7C5428';
        ctx.fillRect(lx + 4, ly + 2, 2, 1);
      }
    } else if (cell.biome === 'mediterranean' || cell.biome === 'africa' || cell.biome === 'australia') {
      // Scorched cracked earth / weathered grit pebbles
      if (h1 < 0.34) {
        const sx = rx + 4 + Math.floor(h2 * 14);
        const sy = ry + 4 + Math.floor(h3 * 14);
        ctx.fillStyle = 'rgba(42, 18, 6, 0.34)';
        ctx.fillRect(sx, sy, 4, 1);
        ctx.fillRect(sx + 3, sy + 1, 2, 1);
        ctx.fillStyle = 'rgba(180, 146, 108, 0.18)';
        ctx.fillRect(sx, sy - 1, 3, 1);
      }
    } else {
      // Sickly bog moss speckles, mire puddles & cracked pebbles
      if (h1 < 0.30) {
        const mx = rx + 4 + Math.floor(h2 * 15);
        const my = ry + 4 + Math.floor(h3 * 15);
        ctx.fillStyle = 'rgba(34, 48, 26, 0.38)';
        ctx.fillRect(mx, my, 4, 2);
        ctx.fillStyle = 'rgba(72, 92, 52, 0.22)';
        ctx.fillRect(mx + 1, my, 2, 1);
      } else if (h1 > 0.78) {
        const px2 = rx + 5 + Math.floor(h2 * 14);
        const py2 = ry + 5 + Math.floor(h3 * 14);
        ctx.fillStyle = 'rgba(10, 14, 20, 0.32)';
        ctx.fillRect(px2, py2, 3, 2);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.fillRect(px2, py2, 2, 1);
      }
    }
  }
}

function hasNearbyStructure(x: number, y: number, mapGrid: MapTileCell[][]): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nb = mapGrid[y + dy]?.[x + dx];
      if (nb && ((STRUCTURE_TILES.has(nb.tile) && nb.tile !== 'forum') || nb.tile === 'road')) {
        return true;
      }
    }
  }
  return false;
}

const TREE_CLUMP_CACHE = new WeakMap<MapTileCell[][], Map<number, TreeInstance[]>>();

function getCellTreeClump(cell: MapTileCell, mapGrid: MapTileCell[][]): TreeInstance[] {
  let mapCache = TREE_CLUMP_CACHE.get(mapGrid);
  if (!mapCache) {
    mapCache = new Map<number, TreeInstance[]>();
    TREE_CLUMP_CACHE.set(mapGrid, mapCache);
  }
  const cacheKey = (cell.y << 12) | cell.x;
  const cached = mapCache.get(cacheKey);
  if (cached) return cached;

  const trees = computeCellTreeClump(cell, mapGrid);
  mapCache.set(cacheKey, trees);
  return trees;
}

function computeCellTreeClump(cell: MapTileCell, mapGrid: MapTileCell[][]): TreeInstance[] {
  const trees: TreeInstance[] = [];
  if (cell.obstacle || STRUCTURE_TILES.has(cell.tile) || cell.tile === 'road') return trees;

  const nearStructure = hasNearbyStructure(cell.x, cell.y, mapGrid);
  const center = getCellCentroid(cell.x, cell.y, TILE_PX);

  const makeTreeMeta = (seedOffset: number) => {
    const vRoll = unitHash2D(cell.x, cell.y, 701 + seedOffset);
    const variant: TreeInstance['variant'] =
      vRoll < 0.24 ? 'withered' : vRoll < 0.52 ? 'gnarled' : vRoll < 0.76 ? 'soot' : 'mossy';
    const tiltRad = (unitHash2D(cell.x, cell.y, 757 + seedOffset) - 0.5) * 0.11;
    const toneJitter = unitHash2D(cell.x, cell.y, 821 + seedOffset);
    return { variant, tiltRad, toneJitter };
  };

  if (cell.tile === 'meadow' || cell.tile === 'prairie') {
    if (nearStructure) return trees;
    const copseRoll = unitHash2D(cell.x, cell.y, 71);
    if (copseRoll < 0.945) return trees;
    const count = 1 + Math.floor(unitHash2D(cell.x, cell.y, 73) * 3);
    for (let i = 0; i < count; i++) {
      const ang = unitHash2D(cell.x, cell.y, 101 + i * 13) * Math.PI * 2;
      const rad = (0.12 + unitHash2D(cell.x, cell.y, 149 + i * 17) * 0.25) * TILE_PX;
      trees.push({
        wx: center.x + Math.cos(ang) * rad,
        wy: center.y + Math.sin(ang) * rad,
        scale: 0.50 + unitHash2D(cell.x, cell.y, 211 + i * 19) * 0.44,
        kind: 'oak',
        shade: i % 2,
        flipX: unitHash2D(cell.x, cell.y, 251 + i * 11) > 0.5,
        ...makeTreeMeta(i * 29),
      });
    }
    return trees;
  }

  if (cell.tile === 'savanna') {
    if (nearStructure) return trees;
    const acaciaRoll = unitHash2D(cell.x, cell.y, 79);
    if (acaciaRoll < 0.93) return trees;
    const count = 1 + Math.floor(unitHash2D(cell.x, cell.y, 89) * 2);
    for (let i = 0; i < count; i++) {
      const ang = unitHash2D(cell.x, cell.y, 113 + i * 13) * Math.PI * 2;
      const rad = (0.09 + unitHash2D(cell.x, cell.y, 157 + i * 17) * 0.22) * TILE_PX;
      trees.push({
        wx: center.x + Math.cos(ang) * rad,
        wy: center.y + Math.sin(ang) * rad,
        scale: 0.54 + unitHash2D(cell.x, cell.y, 223 + i * 19) * 0.40,
        kind: 'acacia',
        shade: i % 2,
        flipX: unitHash2D(cell.x, cell.y, 263 + i * 17) > 0.5,
        ...makeTreeMeta(i * 31),
      });
    }
    return trees;
  }

  if (!isWoodedTile(cell.tile)) return trees;

  const kind: TreeInstance['kind'] =
    cell.tile === 'cherry_grove'
      ? 'cherry'
      : cell.tile === 'jungle'
        ? 'jungle'
        : cell.tile === 'dense_forest'
          ? 'oak'
          : 'pine';

  // Occasional glade clearings keep forests organic; dense_forest stays tightly packed
  const clearingRoll = unitHash2D(cell.x, cell.y, 293);
  const count =
    cell.tile === 'dense_forest'
      ? 4 + Math.floor(unitHash2D(cell.x, cell.y, 307) * 2)
      : nearStructure
        ? 1
        : clearingRoll < 0.14
          ? 1
          : 2 + Math.floor(unitHash2D(cell.x, cell.y, 307) * 3);
  for (let i = 0; i < count; i++) {
    const ang =
      unitHash2D(cell.x, cell.y, 331 + i * 23) * Math.PI * 2;
    const rad = (0.06 + unitHash2D(cell.x, cell.y, 379 + i * 29) * 0.30) * TILE_PX;
    trees.push({
      wx: center.x + Math.cos(ang) * rad,
      wy: center.y + Math.sin(ang) * rad,
      scale: 0.50 + unitHash2D(cell.x, cell.y, 409 + i * 31) * 0.48,
      kind,
      shade: Math.floor(unitHash2D(cell.x, cell.y, 443 + i * 37) * 3),
      flipX: unitHash2D(cell.x, cell.y, 467 + i * 19) > 0.5,
      ...makeTreeMeta(i * 41),
    });
  }

  if (!nearStructure) {
    const east = mapGrid[cell.y]?.[cell.x + 1];
    if (east && isWoodedTile(east.tile) && unitHash2D(cell.x, cell.y, 503) > 0.58) {
      const eMid = getEdgeMidPoint(cell.x + 1, cell.y, false, TILE_PX);
      trees.push({
        wx: eMid.x + (unitHash2D(cell.x, cell.y, 509) - 0.5) * 6,
        wy: eMid.y + (unitHash2D(cell.x, cell.y, 521) - 0.5) * 6,
        scale: 0.56 + unitHash2D(cell.x, cell.y, 541) * 0.38,
        kind,
        shade: 1,
        flipX: unitHash2D(cell.x, cell.y, 557) > 0.5,
        ...makeTreeMeta(313),
      });
    }
    const south = mapGrid[cell.y + 1]?.[cell.x];
    if (south && isWoodedTile(south.tile) && unitHash2D(cell.x, cell.y, 601) > 0.58) {
      const sMid = getEdgeMidPoint(cell.x, cell.y + 1, true, TILE_PX);
      trees.push({
        wx: sMid.x + (unitHash2D(cell.x, cell.y, 607) - 0.5) * 6,
        wy: sMid.y + (unitHash2D(cell.x, cell.y, 613) - 0.5) * 6,
        scale: 0.58 + unitHash2D(cell.x, cell.y, 619) * 0.38,
        kind,
        shade: 2,
        flipX: unitHash2D(cell.x, cell.y, 631) > 0.5,
        ...makeTreeMeta(419),
      });
    }
  }

  trees.sort((a, b) => a.wy - b.wy);
  return trees;
}

function getTreeHdKey(kind: TreeInstance['kind']): HdEnvPropKey {
  switch (kind) {
    case 'pine':
      return 'tree_pine';
    case 'cherry':
      return 'tree_cherry';
    case 'jungle':
      return 'tree_jungle';
    case 'acacia':
      return 'tree_acacia';
    default:
      return 'tree_oak';
  }
}

interface CachedTreeBitmap {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

const TREE_BITMAP_CACHE = new Map<string, CachedTreeBitmap>();

function getOrBakeTreeBitmap(tree: TreeInstance): CachedTreeBitmap {
  const sBucket = Math.max(0.45, Math.min(1.4, Math.round(tree.scale * 10) / 10));
  const toneBucket = Math.round(tree.toneJitter * 2);
  const hdCanvas = getHdEnvCanvas(getTreeHdKey(tree.kind));
  const cacheKey = `${tree.kind}_${tree.variant}_${tree.shade}_${tree.flipX ? 1 : 0}_${sBucket.toFixed(1)}_${toneBucket}_${hdCanvas ? 1 : 0}`;

  const existing = TREE_BITMAP_CACHE.get(cacheKey);
  if (existing) return existing;

  const size = Math.round(28 * sBucket);
  const padX = Math.ceil(16 * sBucket);
  const topPad = size + Math.ceil(6 * sBucket);
  const botPad = Math.ceil(10 * sBucket);
  const w = Math.max(24, size + padX * 2);
  const h = Math.max(28, topPad + botPad);
  const ax = Math.round(w * 0.5);
  const ay = topPad;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (octx) {
    octx.save();
    octx.translate(ax, ay);

    // 1. Pre-baked soft layered ground shadow (zero runtime createRadialGradient)
    octx.fillStyle = 'rgba(4, 7, 14, 0.24)';
    octx.beginPath();
    octx.ellipse(1.6 * sBucket, 2.8 * sBucket, 9.2 * sBucket, 3.8 * sBucket, 0, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = 'rgba(4, 7, 14, 0.20)';
    octx.beginPath();
    octx.ellipse(1.6 * sBucket, 2.8 * sBucket, 5.6 * sBucket, 2.3 * sBucket, 0, 0, Math.PI * 2);
    octx.fill();

    // 2. Gnarled exposed dark roots at trunk base on weathered variants
    if (tree.variant === 'gnarled' || tree.variant === 'withered') {
      octx.strokeStyle = '#18110D';
      octx.lineWidth = Math.max(1, 1.4 * sBucket);
      octx.beginPath();
      octx.moveTo(-1.5 * sBucket, 1 * sBucket);
      octx.lineTo(-5.2 * sBucket, 3.4 * sBucket);
      octx.moveTo(1.2 * sBucket, 1 * sBucket);
      octx.lineTo(4.8 * sBucket, 3.2 * sBucket);
      octx.stroke();
    }

    if (hdCanvas) {
      const toneVal = toneBucket * 0.5;
      const sat =
        tree.variant === 'withered'
          ? (0.62 + toneVal * 0.12).toFixed(2)
          : tree.variant === 'soot'
            ? (0.70 + toneVal * 0.12).toFixed(2)
            : (0.76 + toneVal * 0.14).toFixed(2);
      const bright =
        tree.variant === 'soot'
          ? (0.82 + toneVal * 0.08).toFixed(2)
          : tree.variant === 'withered'
            ? (0.85 + toneVal * 0.09).toFixed(2)
            : (0.88 + toneVal * 0.09).toFixed(2);
      const treeFilter = `saturate(${sat}) brightness(${bright}) contrast(1.08)`;
      drawHdEnvSprite(
        octx,
        getTreeHdKey(tree.kind),
        -size / 2,
        -size + 4.5 * sBucket,
        size,
        size,
        tree.flipX,
        treeFilter
      );
      if (tree.variant === 'withered') {
        octx.strokeStyle = '#1B1410';
        octx.lineWidth = Math.max(1, 1.3 * sBucket);
        octx.beginPath();
        const dir = tree.flipX ? -1 : 1;
        octx.moveTo(dir * 2 * sBucket, -size * 0.44);
        octx.lineTo(dir * 10 * sBucket, -size * 0.72);
        octx.moveTo(dir * 5 * sBucket, -size * 0.56);
        octx.lineTo(dir * 12 * sBucket, -size * 0.54);
        octx.stroke();
      }
    } else {
      // Fallback pixel trunk + crown baked once
      const tx = Math.round(-2.2 * sBucket);
      const ty = Math.round(-6 * sBucket);
      const tw = Math.max(2, Math.round(4.4 * sBucket));
      const th = Math.round(8.5 * sBucket);
      octx.fillStyle = '#080A0E';
      octx.fillRect(tx - 1, ty, tw + 2, th + 1);
      octx.fillRect(tx - 2, ty + th - 2, tw + 4, 2);
      octx.fillStyle = tree.kind === 'cherry' ? '#362019' : '#2C1B11';
      octx.fillRect(tx, ty, tw, th);
      octx.fillStyle = tree.kind === 'cherry' ? '#573628' : '#4C301E';
      octx.fillRect(tx, ty, Math.max(1, Math.floor(tw * 0.55)), th);
      octx.fillStyle = '#6D4A2E';
      octx.fillRect(tx, ty + 1, 1, Math.max(2, Math.floor(th * 0.5)));

      const pxRect = (dx: number, dy: number, rw: number, rh: number, col: string) => {
        octx.fillStyle = col;
        octx.fillRect(
          Math.round(dx * sBucket),
          Math.round(dy * sBucket),
          Math.max(1, Math.round(rw * sBucket)),
          Math.max(1, Math.round(rh * sBucket))
        );
      };

      if (tree.kind === 'pine') {
        const darkPalette = ['#1C2F23', '#203327', '#18281E'];
        const midPalette = ['#2B4431', '#314B37', '#263D2B'];
        const hiPalette = ['#3E593E', '#466246', '#385038'];
        const rimPalette = ['#55724F', '#5E7B57', '#4D6848'];
        for (let tier = 0; tier < 18; tier++) {
          const halfW = Math.max(1, Math.round((tier / 17) * 8.5));
          pxRect(-halfW - 1, -22 + tier, halfW * 2 + 2, 1, '#111316');
        }
        for (let tier = 0; tier < 16; tier++) {
          const halfW = Math.max(1, Math.round((tier / 15) * 7.5));
          const col =
            tier < 5
              ? hiPalette[tree.shade % 3]
              : tier < 11
                ? midPalette[tree.shade % 3]
                : darkPalette[tree.shade % 3];
          pxRect(-halfW, -20 + tier, halfW * 2, 1, col);
          if (tier % 3 === 1 && halfW >= 2) {
            pxRect(-halfW, -20 + tier, Math.max(1, halfW - 1), 1, rimPalette[tree.shade % 3]);
          }
        }
      } else if (tree.kind === 'cherry') {
        pxRect(-8, -16, 16, 13, '#111316');
        pxRect(-9, -13, 18, 8, '#111316');
        pxRect(-7, -15, 14, 11, tree.shade === 0 ? '#5C253E' : '#692C48');
        pxRect(-8, -12, 16, 6, tree.shade === 0 ? '#5C253E' : '#692C48');
        pxRect(-6, -15, 11, 8, '#8B3E5E');
        pxRect(1, -13, 6, 5, '#8B3E5E');
        pxRect(-5, -14, 7, 5, '#AC5F7C');
        pxRect(-4, -14, 4, 3, '#C7859D');
        pxRect(2, -11, 2, 2, '#C7859D');
      } else if (tree.kind === 'jungle') {
        pxRect(-9, -16, 18, 13, '#111316');
        pxRect(-10, -13, 20, 8, '#111316');
        pxRect(-8, -15, 16, 11, '#1A3424');
        pxRect(-9, -12, 18, 6, '#1A3424');
        pxRect(-7, -15, 12, 8, tree.shade === 1 ? '#284733' : '#233F2D');
        pxRect(2, -12, 5, 5, '#284733');
        pxRect(-6, -14, 7, 5, '#375B42');
        pxRect(-5, -14, 3, 2, '#4F7756');
        pxRect(3, -11, 2, 2, '#456B4D');
      } else if (tree.kind === 'acacia') {
        pxRect(-1, -10, 2, 10, '#3D291C');
        pxRect(-10, -15, 20, 7, '#111316');
        pxRect(-9, -14, 18, 5, '#4C3D1F');
        pxRect(-7, -15, 14, 3, '#6F5B30');
      } else {
        pxRect(-8, -16, 16, 13, '#111316');
        pxRect(-9, -13, 18, 8, '#111316');
        pxRect(-7, -15, 14, 11, '#223526');
        pxRect(-8, -12, 16, 6, '#223526');
        pxRect(-6, -15, 11, 7, '#324A34');
        pxRect(1, -12, 5, 4, '#324A34');
        pxRect(-5, -14, 6, 4, '#466144');
        pxRect(-4, -14, 3, 2, '#5F7B58');
      }
    }
    octx.restore();
  }

  if (TREE_BITMAP_CACHE.size > 260) {
    const firstKey = TREE_BITMAP_CACHE.keys().next().value;
    if (firstKey) TREE_BITMAP_CACHE.delete(firstKey);
  }
  const entry = { canvas: off, w, h, ax, ay };
  TREE_BITMAP_CACHE.set(cacheKey, entry);
  return entry;
}

function drawCachedTree(
  ctx: CanvasRenderingContext2D,
  tree: TreeInstance,
  sx: number,
  sy: number,
  uprightScaleY: number,
  alpha: number
): void {
  const bmp = getOrBakeTreeBitmap(tree);
  const prevAlpha = ctx.globalAlpha;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = prevAlpha * alpha;

  if (Math.abs(tree.tiltRad) > 0.015 || Math.abs(uprightScaleY - 1) > 0.005) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    if (Math.abs(uprightScaleY - 1) > 0.005) {
      ctx.scale(1, uprightScaleY);
    }
    if (Math.abs(tree.tiltRad) > 0.015) {
      ctx.rotate(tree.tiltRad);
    }
    ctx.drawImage(bmp.canvas, -bmp.ax, -bmp.ay);
    ctx.restore();
  } else {
    ctx.drawImage(bmp.canvas, Math.round(sx - bmp.ax), Math.round(sy - bmp.ay));
  }

  ctx.globalAlpha = prevAlpha;
  ctx.imageSmoothingEnabled = prevSmooth;
}

function getTileElevated(tile: TileType): number {
  if (
    tile === 'mountain' ||
    tile === 'building' ||
    tile === 'astral_spire' ||
    tile === 'pale_bastion' ||
    tile === 'gates_tartarus' ||
    tile === 'colosseum'
  ) {
    return 2;
  }
  if (
    tile === 'plateau' ||
    tile === 'dense_forest' ||
    tile === 'town' ||
    tile === 'ziggurat' ||
    tile === 'pagoda' ||
    tile === 'sun_temple' ||
    tile === 'stepwell' ||
    tile === 'labyrinth' ||
    tile === 'clay_ruin' ||
    tile === 'port'
  ) {
    return 1;
  }
  return 0;
}

type GroundSurfaceGroup = 'water' | 'grass' | 'stone' | 'road' | 'arid' | 'tundra' | 'rock' | 'arcane';

function getEffectiveGroundTile(tile: TileType, heroTier: number): TileType {
  if (
    heroTier < 10 &&
    (tile === 'astral_spire' || tile === 'pale_bastion' || tile === 'gates_tartarus')
  ) {
    return 'meadow';
  }
  return tile;
}

function getGroundSurfaceGroup(tile: TileType): GroundSurfaceGroup {
  switch (tile) {
    case 'water':
      return 'water';
    case 'meadow':
    case 'prairie':
    case 'reed':
    case 'pine':
    case 'cherry_grove':
    case 'jungle':
    case 'dense_forest':
    case 'savanna':
      return 'grass';
    case 'road':
    case 'port':
    case 'town':
      return 'road';
    case 'sand':
    case 'red_outback':
      return 'arid';
    case 'tundra':
      return 'tundra';
    case 'mountain':
    case 'plateau':
      return 'rock';
    case 'astral_spire':
    case 'pale_bastion':
    case 'gates_tartarus':
    case 'portal':
      return 'arcane';
    default:
      return 'stone';
  }
}

function getGroundBlendRgb(tile: TileType): string {
  switch (tile) {
    case 'meadow':
      return '58,74,50';
    case 'prairie':
    case 'reed':
      return '70,78,48';
    case 'pine':
    case 'jungle':
    case 'dense_forest':
    case 'cherry_grove':
      return '36,52,38';
    case 'savanna':
      return '86,72,44';
    case 'sand':
      return '112,92,64';
    case 'red_outback':
      return '98,54,40';
    case 'tundra':
      return '108,124,136';
    case 'road':
    case 'port':
    case 'town':
      return '80,62,45';
    case 'mountain':
    case 'plateau':
      return '60,68,74';
    case 'astral_spire':
    case 'pale_bastion':
    case 'gates_tartarus':
    case 'portal':
      return '44,40,68';
    case 'water':
      return '22,48,66';
    case 'summoning_pad':
      return '72,78,84';
    default:
      return '74,80,84';
  }
}


function renderSharedEdgeTransition(
  ctx: CanvasRenderingContext2D,
  tileA: TileType,
  tileB: TileType,
  v0: Point2D,
  mid: Point2D,
  v1: Point2D,
  cA: Point2D,
  cB: Point2D,
  camX: number,
  camY: number,
  seedX: number,
  seedY: number,
  isSouthEdge: boolean,
  waterPhase: boolean
): void {
  if (tileA === tileB) return;
  const grpA = getGroundSurfaceGroup(tileA);
  const grpB = getGroundSurfaceGroup(tileB);

  const p0x = Math.round(v0.x - camX);
  const p0y = Math.round(v0.y - camY);
  const pmx = Math.round(mid.x - camX);
  const pmy = Math.round(mid.y - camY);
  const p1x = Math.round(v1.x - camX);
  const p1y = Math.round(v1.y - camY);

  // Normal pointing from cellA toward cellB
  const nxRaw = cB.x - cA.x;
  const nyRaw = cB.y - cA.y;
  const nLen = Math.hypot(nxRaw, nyRaw) || 1;
  const nx = nxRaw / nLen;
  const ny = nyRaw / nLen;

  const edgePts: Point2D[] = [
    { x: Math.round(p0x * 0.42 + pmx * 0.58), y: Math.round(p0y * 0.42 + pmy * 0.58) },
    { x: pmx, y: pmy },
    { x: Math.round(pmx * 0.58 + p1x * 0.42), y: Math.round(pmy * 0.58 + p1y * 0.42) },
  ];

  // 1. Water <-> Land weathered damp-earth bank & muted slate-foam rim
  if ((grpA === 'water') !== (grpB === 'water')) {
    const dirToWater = grpB === 'water' ? 1 : -1;
    const landTile = grpA === 'water' ? tileB : tileA;
    const bankCol = landTile === 'tundra' ? '#7D8E9B' : '#7C684E';
    ctx.save();
    ctx.strokeStyle = '#121518';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.stroke();

    ctx.strokeStyle = bankCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p0x - nx * dirToWater * 1.6, p0y - ny * dirToWater * 1.6);
    ctx.lineTo(p1x - nx * dirToWater * 1.6, p1y - ny * dirToWater * 1.6);
    ctx.stroke();

    ctx.strokeStyle = waterPhase ? 'rgba(196, 214, 228, 0.46)' : 'rgba(164, 188, 206, 0.34)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(p0x + nx * dirToWater * 2.2, p0y + ny * dirToWater * 2.2);
    ctx.lineTo(p1x + nx * dirToWater * 2.2, p1y + ny * dirToWater * 2.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Tight autotile feathering across the shared edge (eliminates rectangular tile seams without blurring floor textures)
  const rgbA = getGroundBlendRgb(tileA);
  const rgbB = getGroundBlendRgb(tileB);
  const blendHalf = K(3.6);
  const grad = ctx.createLinearGradient(
    pmx - nx * blendHalf,
    pmy - ny * blendHalf,
    pmx + nx * blendHalf,
    pmy + ny * blendHalf
  );
  grad.addColorStop(0, `rgba(${rgbA}, 0)`);
  grad.addColorStop(0.45, `rgba(${rgbA}, 0.16)`);
  grad.addColorStop(0.55, `rgba(${rgbB}, 0.16)`);
  grad.addColorStop(1, `rgba(${rgbB}, 0)`);
  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = blendHalf * 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.lineTo(p1x, p1y);
  ctx.stroke();
  ctx.restore();

  if (grpA === grpB && tileA !== 'savanna' && tileB !== 'savanna' && tileA !== 'prairie' && tileB !== 'prairie' && tileA !== 'meadow' && tileB !== 'meadow') {
    return;
  }

  // 2. Grass <-> Stone / Ruin / Road / Arcane: smooth organic verge shading
  const isHardSurface = (g: GroundSurfaceGroup) => g === 'stone' || g === 'road' || g === 'arcane';
  if ((grpA === 'grass' && isHardSurface(grpB)) || (grpB === 'grass' && isHardSurface(grpA))) {
    const dirToStone = grpA === 'grass' ? 1 : -1;
    const stoneTile = grpA === 'grass' ? tileB : tileA;
    const isRoadBorder = stoneTile === 'road';
    ctx.save();
    for (let i = 0; i < edgePts.length; i++) {
      const h = unitHash2D(seedX, seedY, (isSouthEdge ? 617 : 509) + i * 23);
      const pt = edgePts[i];
      if (isRoadBorder) {
        ctx.fillStyle = 'rgba(72, 54, 36, 0.26)';
        ctx.beginPath();
        ctx.ellipse(
          pt.x - nx * dirToStone * K(2.0),
          pt.y - ny * dirToStone * K(2.0),
          K(2.8),
          K(1.8),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        if (h > 0.45) {
          ctx.fillStyle = h > 0.72 ? 'rgba(76, 96, 61, 0.45)' : 'rgba(58, 74, 46, 0.42)';
          ctx.beginPath();
          ctx.ellipse(
            pt.x + nx * dirToStone * K(1.4),
            pt.y + ny * dirToStone * K(1.4),
            K(2.2),
            K(1.4),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(18, 22, 20, 0.18)';
        ctx.beginPath();
        ctx.ellipse(
          pt.x + nx * dirToStone * K(1.0),
          pt.y + ny * dirToStone * K(1.0),
          K(2.5),
          K(1.5),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        if (h > 0.56) {
          ctx.fillStyle = 'rgba(66, 82, 52, 0.28)';
          ctx.beginPath();
          ctx.ellipse(
            pt.x + nx * dirToStone * K(1.8),
            pt.y + ny * dirToStone * K(1.8),
            K(2.2),
            K(1.4),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }
    ctx.restore();
  } else {
    // 3. Soft rounded organic fringe along biome-to-biome borders
    ctx.save();
    for (let i = 0; i < edgePts.length; i++) {
      const h = unitHash2D(seedX, seedY, (isSouthEdge ? 823 : 757) + i * 29);
      if (h < 0.42) continue;
      const pt = edgePts[i];
      ctx.fillStyle = `rgba(${rgbA}, 0.24)`;
      ctx.beginPath();
      ctx.ellipse(pt.x + nx * K(2.6), pt.y + ny * K(2.6), K(2.8), K(1.7), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${rgbB}, 0.24)`;
      ctx.beginPath();
      ctx.ellipse(pt.x - nx * K(2.6), pt.y - ny * K(2.6), K(2.8), K(1.7), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Stepped cliff/plateau elevation drop rim onto lower ground
  const elevA = getTileElevated(tileA);
  const elevB = getTileElevated(tileB);
  if (elevA !== elevB) {
    const dirToLower = elevA > elevB ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = '#121316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p0x + nx * dirToLower * 1.5, p0y + ny * dirToLower * 1.5);
    ctx.lineTo(p1x + nx * dirToLower * 1.5, p1y + ny * dirToLower * 1.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(104, 78, 54, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p0x + nx * dirToLower * 3.5, p0y + ny * dirToLower * 3.5);
    ctx.lineTo(p1x + nx * dirToLower * 3.5, p1y + ny * dirToLower * 3.5);
    ctx.stroke();
    ctx.restore();
  }
}

function renderGroundDetails(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  mapGrid: MapTileCell[][],
  center: Point2D,
  camX: number,
  camY: number,
  waterPhase: boolean
) {
  const cx = center.x - camX;
  const cy = center.y - camY;
  const px = cx - TILE_PX / 2;
  const py = cy - TILE_PX / 2;
  const x = cell.x;
  const y = cell.y;
  const nTile = mapGrid[y - 1]?.[x]?.tile;
  const sTile = mapGrid[y + 1]?.[x]?.tile;
  const wTile = mapGrid[y]?.[x - 1]?.tile;
  const eTile = mapGrid[y]?.[x + 1]?.tile;
  const h1 = unitHash2D(x, y, 17);
  const h2 = unitHash2D(x, y, 41);
  const h3 = unitHash2D(x, y, 83);
  const jx = (h1 - 0.5) * 6;
  const jy = (h2 - 0.5) * 5;
  const flipH = h3 > 0.5;

  switch (cell.tile) {
    case 'water': {
      // Soft tranquil oceanic currents & subtle crest shimmer (plus abyssal-teal bioluminescence in Atlantis)
      const isAtlantisWater = cell.biome === 'ancient_greece';
      if (h1 > 0.42) {
        ctx.fillStyle = isAtlantisWater ? 'rgba(45, 212, 191, 0.38)' : 'rgba(96, 165, 250, 0.32)';
        ctx.fillRect(
          Math.round(cx + jx * 0.7 + (waterPhase ? -K(3) : K(1.5)) - 4),
          Math.round(cy + jy * 0.6),
          8,
          1
        );
      }
      if (h2 > 0.68) {
        ctx.fillStyle = isAtlantisWater
          ? waterPhase
            ? 'rgba(94, 234, 212, 0.36)'
            : 'rgba(251, 113, 133, 0.22)'
          : waterPhase
            ? 'rgba(186, 230, 253, 0.26)'
            : 'rgba(125, 211, 252, 0.18)';
        ctx.beginPath();
        ctx.ellipse(
          cx - jx * 0.6 + (waterPhase ? -K(2) : K(1.5)),
          cy + jy * 0.5,
          K(3.2),
          Math.max(0.9, K(0.95)),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      break;
    }
    case 'road': {
      const connN = isRoadConnectableTile(nTile);
      const connS = isRoadConnectableTile(sTile);
      const connW = isRoadConnectableTile(wTile);
      const connE = isRoadConnectableTile(eTile);

      const hasWaterN = nTile === 'water';
      const hasWaterS = sTile === 'water';
      const hasWaterW = wTile === 'water';
      const hasWaterE = eTile === 'water';
      const isStreamBridge = (hasWaterN && hasWaterS) || (hasWaterW && hasWaterE);
      const style =
        cell.roadStyle === 'wood_bridge' && isStreamBridge
          ? 'wood_bridge'
          : isStreamBridge
            ? 'wood_bridge'
            : cell.roadStyle && cell.roadStyle !== 'wood_bridge'
              ? cell.roadStyle
              : cell.biome === 'ancient_greece' || cell.biome === 'southern_europe'
                ? 'cobblestone'
                : cell.biome === 'scandinavia' ||
                    cell.biome === 'iceland' ||
                    cell.biome === 'greenland' ||
                    cell.biome === 'japan'
                  ? 'weathered_stone'
                  : cell.biome === 'mediterranean' ||
                      cell.biome === 'africa' ||
                      cell.biome === 'australia'
                    ? 'sand_trail'
                    : 'dirt';

      // 64-bit Wooden Footbridge spanning narrow streams
      if (style === 'wood_bridge') {
        const isHorizontal =
          (hasWaterN && hasWaterS) ||
          ((connW || connE) && !(connN || connS));
        const deckPad = Math.max(2, Math.round(K(4)));
        const railThick = Math.max(2, Math.round(K(3)));

        // Subtle water ripple shimmer beneath bridge edges
        ctx.fillStyle = waterPhase ? 'rgba(186, 230, 253, 0.24)' : 'rgba(125, 211, 252, 0.16)';
        if (isHorizontal) {
          ctx.fillRect(Math.round(px + K(4)), Math.round(py + K(1)), Math.round(K(7)), 1);
          ctx.fillRect(Math.round(px + TILE_PX - K(12)), Math.round(py + TILE_PX - K(2)), Math.round(K(8)), 1);
        } else {
          ctx.fillRect(Math.round(px + K(1)), Math.round(py + K(5)), 1, Math.round(K(7)));
          ctx.fillRect(Math.round(px + TILE_PX - K(2)), Math.round(py + TILE_PX - K(12)), 1, Math.round(K(8)));
        }

        // Underside timber shadow cast on water
        ctx.fillStyle = 'rgba(7, 16, 28, 0.44)';
        if (isHorizontal) {
          ctx.fillRect(
            Math.round(px),
            Math.round(py + deckPad + 1),
            Math.round(TILE_PX),
            Math.round(TILE_PX - deckPad * 2 + 2)
          );
        } else {
          ctx.fillRect(
            Math.round(px + deckPad + 1),
            Math.round(py),
            Math.round(TILE_PX - deckPad * 2 + 2),
            Math.round(TILE_PX)
          );
        }

        // Cross-laid 64-bit timber planks
        const plankCount = 7;
        const plankStep = TILE_PX / plankCount;
        for (let p = 0; p < plankCount; p++) {
          const isAlt = (p + x + y) % 2 === 0;
          const plankTone = isAlt ? '#8E5B32' : '#7A4C27';
          const highlightTone = isAlt ? '#B88454' : '#A47144';
          if (isHorizontal) {
            const bx = Math.round(px + p * plankStep);
            const bw = Math.max(2, Math.round(plankStep) - 1);
            const by = Math.round(py + deckPad);
            const bh = Math.round(TILE_PX - deckPad * 2);
            ctx.fillStyle = '#3B2313';
            ctx.fillRect(bx, by, Math.ceil(plankStep), bh);
            ctx.fillStyle = plankTone;
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = highlightTone;
            ctx.fillRect(bx, by + 1, Math.max(1, bw - 1), Math.max(1, Math.round(K(2))));
            ctx.fillStyle = '#26170D';
            ctx.fillRect(bx + 1, by + railThick + 1, 1, 1);
            ctx.fillRect(bx + 1, by + bh - railThick - 2, 1, 1);
          } else {
            const by = Math.round(py + p * plankStep);
            const bh = Math.max(2, Math.round(plankStep) - 1);
            const bx = Math.round(px + deckPad);
            const bw = Math.round(TILE_PX - deckPad * 2);
            ctx.fillStyle = '#3B2313';
            ctx.fillRect(bx, by, bw, Math.ceil(plankStep));
            ctx.fillStyle = plankTone;
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = highlightTone;
            ctx.fillRect(bx + 1, by, Math.max(1, Math.round(K(2))), Math.max(1, bh - 1));
            ctx.fillStyle = '#26170D';
            ctx.fillRect(bx + railThick + 1, by + 1, 1, 1);
            ctx.fillRect(bx + bw - railThick - 2, by + 1, 1, 1);
          }
        }

        // Raised side timber handrails & corner post caps
        const drawRailBeam = (rx: number, ry: number, rw: number, rh: number) => {
          ctx.fillStyle = '#2E1A0D';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.fillStyle = '#A87444';
          ctx.fillRect(rx + (rw > rh ? 0 : 1), ry + (rh > rw ? 0 : 1), Math.max(1, rw - (rw > rh ? 0 : 1)), Math.max(1, rh - (rh > rw ? 0 : 1)));
        };
        const postSz = Math.max(3, Math.round(K(4)));
        const drawPostCap = (rx: number, ry: number) => {
          ctx.fillStyle = '#2B180C';
          ctx.fillRect(rx, ry, postSz, postSz);
          ctx.fillStyle = '#C99B6B';
          ctx.fillRect(rx + 1, ry + 1, Math.max(1, postSz - 2), Math.max(1, postSz - 2));
        };

        if (isHorizontal) {
          const topY = Math.round(py + deckPad - 1);
          const botY = Math.round(py + TILE_PX - deckPad - railThick + 1);
          drawRailBeam(Math.round(px), topY, Math.round(TILE_PX), railThick);
          drawRailBeam(Math.round(px), botY, Math.round(TILE_PX), railThick);
          drawPostCap(Math.round(px + 1), topY - 1);
          drawPostCap(Math.round(px + TILE_PX - postSz - 1), topY - 1);
          drawPostCap(Math.round(px + 1), botY);
          drawPostCap(Math.round(px + TILE_PX - postSz - 1), botY);
        } else {
          const leftX = Math.round(px + deckPad - 1);
          const rightX = Math.round(px + TILE_PX - deckPad - railThick + 1);
          drawRailBeam(leftX, Math.round(py), railThick, Math.round(TILE_PX));
          drawRailBeam(rightX, Math.round(py), railThick, Math.round(TILE_PX));
          drawPostCap(leftX - 1, Math.round(py + 1));
          drawPostCap(leftX - 1, Math.round(py + TILE_PX - postSz - 1));
          drawPostCap(rightX, Math.round(py + 1));
          drawPostCap(rightX, Math.round(py + TILE_PX - postSz - 1));
        }
        break;
      }

      // Clean, seamless terrain-blended path finish (no artificial '+' grid strokes or crossroads posts)
      const isAtlantisRoad = cell.biome === 'ancient_greece';
      const tintWash = isAtlantisRoad
        ? 'rgba(148, 176, 196, 0.14)'
        : style === 'cobblestone'
          ? 'rgba(138, 134, 124, 0.13)'
          : style === 'weathered_stone'
            ? 'rgba(116, 128, 140, 0.12)'
            : style === 'sand_trail'
              ? 'rgba(188, 148, 96, 0.15)'
              : 'rgba(110, 84, 58, 0.16)';
      const edgeFade = 'rgba(15, 23, 32, 0.10)';
      const speckLight = isAtlantisRoad
        ? 'rgba(226, 232, 240, 0.28)'
        : style === 'cobblestone'
          ? 'rgba(214, 210, 200, 0.24)'
          : style === 'weathered_stone'
            ? 'rgba(196, 210, 224, 0.20)'
            : style === 'sand_trail'
              ? 'rgba(242, 214, 166, 0.26)'
              : 'rgba(176, 146, 108, 0.22)';
      const speckDark = isAtlantisRoad
        ? 'rgba(30, 41, 59, 0.20)'
        : 'rgba(28, 22, 16, 0.22)';

      ctx.fillStyle = tintWash;
      ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(TILE_PX), Math.ceil(TILE_PX));

      // Gentle soft border feather only on outer non-road grass/cliff transitions
      const featherW = Math.max(1, Math.round(K(2.2)));
      ctx.fillStyle = edgeFade;
      if (!connN && nTile !== 'water') {
        ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(TILE_PX), featherW);
      }
      if (!connS && sTile !== 'water') {
        ctx.fillRect(Math.round(px), Math.round(py + TILE_PX - featherW), Math.ceil(TILE_PX), featherW);
      }
      if (!connW && wTile !== 'water') {
        ctx.fillRect(Math.round(px), Math.round(py), featherW, Math.ceil(TILE_PX));
      }
      if (!connE && eTile !== 'water') {
        ctx.fillRect(Math.round(px + TILE_PX - featherW), Math.round(py), featherW, Math.ceil(TILE_PX));
      }

      // Sparse deterministic micro-pebbles & weathered surface ticks (never uniform grid clutter)
      if (h1 > 0.56) {
        ctx.fillStyle = speckLight;
        ctx.fillRect(
          Math.round(cx - K(4.5) + jx * 0.45),
          Math.round(cy - K(2.5) + jy * 0.35),
          Math.max(1, Math.round(K(2.2))),
          Math.max(1, Math.round(K(1.4)))
        );
      }
      if (h2 > 0.62) {
        ctx.fillStyle = speckDark;
        ctx.fillRect(
          Math.round(cx + K(2.2) - jx * 0.3),
          Math.round(cy + K(2.0) + jy * 0.35),
          Math.max(1, Math.round(K(2.0))),
          1
        );
      }
      if (style === 'weathered_stone' && h3 > 0.72 && (!connN || !connW)) {
        ctx.fillStyle = 'rgba(74, 134, 88, 0.28)';
        ctx.fillRect(Math.round(px + K(3.5)), Math.round(py + K(3.5)), 2, 2);
      }
      break;
    }
    case 'forum': {
      const isWarmSandstone =
        cell.biome === 'mediterranean' ||
        cell.biome === 'africa' ||
        cell.biome === 'australia' ||
        cell.biome === 'south_america';
      const isMarble =
        cell.biome === 'southern_europe' || cell.biome === 'ancient_greece';
      const isDarkJade = cell.biome === 'asia' || cell.biome === 'japan';
      const wash = isMarble
        ? 'rgba(203, 213, 225, 0.11)'
        : isWarmSandstone
          ? 'rgba(217, 155, 92, 0.13)'
          : isDarkJade
            ? 'rgba(110, 231, 183, 0.08)'
            : 'rgba(148, 163, 184, 0.08)';
      const inlay = isMarble
        ? '#D4A24C'
        : isWarmSandstone
          ? '#D97706'
          : isDarkJade
            ? '#10B981'
            : '#D4A24C';

      ctx.fillStyle = wash;
      ctx.fillRect(Math.round(px + K(2)), Math.round(py + K(2)), Math.round(TILE_PX - K(4)), Math.round(TILE_PX - K(4)));
      if (nTile !== 'forum') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
        ctx.fillRect(Math.round(px + K(2)), Math.round(py + K(1)), Math.round(TILE_PX - K(4)), Math.max(1, Math.round(K(1.5))));
      }
      if (sTile !== 'forum') {
        ctx.fillStyle = 'rgba(11, 14, 20, 0.28)';
        ctx.fillRect(Math.round(px + K(2)), Math.round(py + TILE_PX - K(2.5)), Math.round(TILE_PX - K(4)), Math.max(1, Math.round(K(1.5))));
      }
      // Subtle etched stone bevel seams
      ctx.fillStyle = 'rgba(11, 14, 20, 0.22)';
      ctx.fillRect(Math.round(px + K(4)), Math.round(cy), Math.round(TILE_PX - K(8)), 1);
      ctx.fillRect(Math.round(cx), Math.round(py + K(4)), 1, Math.round(TILE_PX - K(8)));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(Math.round(px + K(4)), Math.round(cy + 1), Math.round(TILE_PX - K(8)), 1);
      ctx.fillRect(Math.round(cx + 1), Math.round(py + K(4)), 1, Math.round(TILE_PX - K(8)));

      if (h2 > 0.72) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fillRect(Math.round(cx - K(3.5)), Math.round(cy - K(3.5)), Math.round(K(7)), Math.round(K(7)));
        ctx.fillStyle = inlay;
        ctx.fillRect(Math.round(cx - K(2)), Math.round(cy - K(2)), Math.round(K(4)), Math.round(K(4)));
      }
      if (cell.biome === 'ancient_greece' && h1 > 0.58) {
        ctx.fillStyle = h3 > 0.5 ? 'rgba(45, 212, 191, 0.45)' : 'rgba(251, 113, 133, 0.42)';
        ctx.beginPath();
        ctx.arc(cx + K(4.5), cy + K(3.5), K(1.6), 0, Math.PI * 2);
        ctx.fill();
      }
      if ((nTile !== 'forum' || sTile !== 'forum') && (wTile !== 'forum' || eTile !== 'forum')) {
        ctx.fillStyle = '#0B0E14';
        ctx.fillRect(Math.round(cx - K(10)), Math.round(cy - K(11)), Math.round(K(3)), Math.round(K(9)));
        ctx.fillStyle = inlay;
        ctx.fillRect(Math.round(cx - K(9.5)), Math.round(cy - K(12)), Math.round(K(2)), Math.round(K(2.5)));
        ctx.fillStyle = cell.biome === 'ancient_greece' ? 'rgba(45, 212, 191, 0.28)' : 'rgba(251, 191, 36, 0.22)';
        ctx.beginPath();
        ctx.arc(cx - K(8.5), cy - K(11), K(5), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'meadow': {
      // Soft canopy AO cast from northern/western woodland & cliff neighbors
      const forestShade = (t?: TileType) =>
        t === 'pine' || t === 'dense_forest' || t === 'jungle' || t === 'mountain';
      if (forestShade(nTile) || forestShade(wTile)) {
        ctx.fillStyle = 'rgba(12, 16, 14, 0.24)';
        ctx.fillRect(Math.round(px), Math.round(py), Math.round(TILE_PX), Math.round(K(9)));
      }
      // Deterministic dark-fantasy organic ground decals (pebble clusters, moss patches, cracks, fallen leaves, roots)
      const nearWoods =
        forestShade(nTile) || forestShade(sTile) || forestShade(wTile) || forestShade(eTile);
      if (h1 > 0.64 && !cell.obstacle) {
        const decalRoll = unitHash2D(x, y, 521);
        const dx = Math.round(cx + jx * 0.8);
        const dy = Math.round(cy + jy * 0.8);
        ctx.save();
        ctx.translate(dx, dy);
        if (flipH) ctx.scale(-1, 1);
        ctx.rotate((h2 - 0.5) * 0.9);
        if (nearWoods && decalRoll < 0.28) {
          // Branching dark exposed root + fallen amber leaves
          ctx.strokeStyle = '#2A1E15';
          ctx.lineWidth = Math.max(1.2, K(1.8));
          ctx.beginPath();
          ctx.moveTo(-K(5), -K(2));
          ctx.quadraticCurveTo(0, 0, K(6), K(2));
          ctx.moveTo(-K(1), 0);
          ctx.lineTo(K(3), -K(3));
          ctx.stroke();
          ctx.fillStyle = '#8F5730';
          ctx.fillRect(Math.round(-K(3)), Math.round(K(1.5)), 2, 1);
          ctx.fillStyle = '#6B4226';
          ctx.fillRect(Math.round(K(2)), Math.round(-K(2)), 2, 1);
        } else if (decalRoll < 0.56) {
          // Muted mossy turf patch with 2-step dark olive shading
          ctx.fillStyle = 'rgba(20, 24, 18, 0.52)';
          ctx.fillRect(Math.round(-K(4)), Math.round(-K(1.5)), Math.round(K(8)), Math.round(K(3.2)));
          ctx.fillStyle = '#3B4C31';
          ctx.fillRect(Math.round(-K(3.5)), Math.round(-K(2)), Math.round(K(7)), Math.round(K(2.8)));
          ctx.fillStyle = '#536841';
          ctx.fillRect(Math.round(-K(2)), Math.round(-K(3)), 2, 2);
          ctx.fillRect(Math.round(K(0.5)), Math.round(-K(2.5)), 2, 2);
        } else if (decalRoll < 0.80) {
          // Weathered charcoal-slate pebble cluster
          ctx.fillStyle = 'rgba(14, 16, 18, 0.56)';
          ctx.fillRect(Math.round(-K(3)), Math.round(-K(1)), 4, 3);
          ctx.fillRect(Math.round(K(1)), Math.round(K(0.5)), 3, 2);
          ctx.fillStyle = '#596066';
          ctx.fillRect(Math.round(-K(3)), Math.round(-K(1.5)), 3, 2);
          ctx.fillStyle = '#737A7F';
          ctx.fillRect(Math.round(K(1)), 0, 2, 2);
          ctx.fillStyle = '#6E5A44';
          ctx.fillRect(Math.round(-K(0.5)), Math.round(K(1.5)), 2, 1);
        } else {
          // Hairline cracked earth + fallen burnt-amber leaf scatter
          ctx.strokeStyle = 'rgba(18, 20, 18, 0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-K(4), -K(1));
          ctx.lineTo(0, K(0.5));
          ctx.lineTo(K(4.5), -K(1.5));
          ctx.moveTo(0, K(0.5));
          ctx.lineTo(K(1.5), K(3.5));
          ctx.stroke();
          ctx.fillStyle = '#8C5630';
          ctx.fillRect(Math.round(-K(2.5)), Math.round(K(1.5)), 2, 1);
        }
        ctx.restore();
      } else if (h3 > 0.88) {
        // Sparse muted wildclover/pebble fleck
        ctx.fillStyle = h1 > 0.5 ? '#5E6E4A' : '#6A7176';
        ctx.fillRect(Math.round(cx - jx * 0.6), Math.round(cy + jy * 0.5), 2, 1);
      }
      break;
    }
    case 'tundra': {
      if (h1 > 0.85) {
        const iceSz = Math.round(K(21 + h3 * 8));
        if (
          drawHdEnvSprite(
            ctx,
            'prop_boulder_snow',
            cx - iceSz * 0.5 + jx * 0.7,
            cy - iceSz * 0.58 + jy * 0.7,
            iceSz,
            iceSz,
            flipH
          )
        ) {
          break;
        }
      }
      if (h2 > 0.48) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.42)';
        ctx.fillRect(Math.round(cx + jx - 4), Math.round(cy + jy), 8, 2);
      }
      if (h3 > 0.74) {
        ctx.fillStyle = 'rgba(92, 108, 122, 0.58)';
        ctx.fillRect(Math.round(cx - jx * 0.6), Math.round(cy + jy * 0.6), 3, 2);
      }
      break;
    }
    case 'prairie':
      if (h1 > 0.56) {
        const tx = Math.round(cx + jx);
        const ty = Math.round(cy + jy);
        ctx.fillStyle = '#4A5739';
        ctx.fillRect(tx - 2, ty, 3, 2);
        ctx.fillStyle = '#6B774B';
        ctx.fillRect(tx - 1, ty - 1, 2, 1);
        if (h3 > 0.74) {
          ctx.fillStyle = '#8E7342';
          ctx.fillRect(tx + 2, ty + 1, 2, 1);
        }
      }
      break;
    case 'reed': {
      const tx = Math.round(cx + jx);
      const ty = Math.round(cy + jy);
      ctx.fillStyle = 'rgba(18, 22, 16, 0.58)';
      ctx.fillRect(tx - 4, ty - 4, 8, 5);
      ctx.fillStyle = '#3B4A2D';
      ctx.fillRect(tx - 3, ty - 3, 6, 3);
      ctx.fillStyle = '#5E6E44';
      ctx.fillRect(tx - 3, ty - 4, 1, 2);
      ctx.fillRect(tx, ty - 5, 1, 3);
      ctx.fillRect(tx + 2, ty - 4, 1, 2);
      break;
    }
    case 'jungle':
      if (h1 > 0.58) {
        const tx = Math.round(cx + jx);
        const ty = Math.round(cy + jy);
        ctx.fillStyle = '#2B422C';
        ctx.fillRect(tx - 2, ty, 3, 2);
        ctx.fillStyle = '#6E4C2E';
        ctx.fillRect(tx + 1, ty - 1, 2, 1);
      }
      break;
    case 'plateau': {
      if (h1 >= 0.65) {
        const mesaSz = Math.round(K(34 + h3 * 10));
        const mesaKey: HdEnvPropKey =
          cell.biome === 'australia' || cell.biome === 'africa' || cell.biome === 'mediterranean' || cell.biome === 'north_america'
            ? 'prop_mesa_cliff'
            : 'prop_volcanic_crag';
        ctx.fillStyle = 'rgba(7, 10, 18, 0.30)';
        ctx.beginPath();
        ctx.ellipse(cx + jx * 0.5, cy + K(7) + jy * 0.5, mesaSz * 0.32, mesaSz * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        if (
          drawHdEnvSprite(
            ctx,
            mesaKey,
            cx - mesaSz * 0.5 + jx * 0.5,
            cy - mesaSz * 0.62 + jy * 0.5,
            mesaSz,
            mesaSz,
            flipH
          )
        ) {
          break;
        }
      }
      if (h2 > 0.52) {
        ctx.fillStyle = 'rgba(118, 82, 56, 0.45)';
        ctx.fillRect(Math.round(cx + jx - 2), Math.round(cy + jy), 4, 2);
      }
      break;
    }
    case 'mountain': {
      const mtnSz = cell.walkable
        ? Math.round(K(31 + h3 * 11))
        : Math.round(K(39 + h3 * 11));
      const mtnKey: HdEnvPropKey =
        cell.walkable
          ? h2 > 0.66 && (cell.biome === 'scandinavia' || cell.biome === 'greenland')
            ? 'prop_boulder_snow'
            : 'prop_volcanic_crag'
          : 'prop_mountain_peak';
      ctx.fillStyle = 'rgba(5, 8, 14, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cx + jx * 0.6, cy + K(8) + jy * 0.4, mtnSz * 0.31, mtnSz * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      if (
        drawHdEnvSprite(
          ctx,
          mtnKey,
          cx - mtnSz * 0.5 + jx * 0.6,
          cy - mtnSz * 0.65 + jy * 0.4,
          mtnSz,
          mtnSz,
          flipH
        )
      ) {
        break;
      }
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(Math.round(px + K(6)), Math.round(py + TILE_PX - K(7)), Math.round(TILE_PX - K(12)), Math.round(K(7)));
      ctx.fillStyle = cell.walkable ? '#3E474E' : '#535E66';
      ctx.fillRect(Math.round(px + K(8)), Math.round(py + K(10)), Math.round(K(32)), Math.round(K(24)));
      break;
    }
    case 'sand':
    case 'red_outback': {
      const hash = (x * 19 + y * 31) % 100;
      if (h1 > 0.87 || (hash <= 14 && h2 > 0.45)) {
        const cacSz = Math.round(K(21 + h3 * 8));
        ctx.fillStyle = 'rgba(15, 10, 8, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx + jx * 0.7 + 1, cy + K(5) + jy * 0.6, K(5), K(1.8), 0, 0, Math.PI * 2);
        ctx.fill();
        if (
          drawHdEnvSprite(
            ctx,
            'prop_cactus',
            cx - cacSz * 0.5 + jx * 0.7,
            cy - cacSz * 0.68 + jy * 0.6,
            cacSz,
            cacSz,
            flipH
          )
        ) {
          break;
        }
      }
      if (h2 > 0.58) {
        ctx.fillStyle = cell.tile === 'red_outback' ? 'rgba(136, 74, 52, 0.48)' : 'rgba(148, 122, 86, 0.48)';
        ctx.fillRect(Math.round(cx + jx - 3), Math.round(cy + jy), 6, 1);
      }
      break;
    }
    case 'pine':
    case 'dense_forest':
      if (h1 > 0.54 || cell.tile === 'dense_forest') {
        const tx = Math.round(cx + jx);
        const ty = Math.round(cy + jy);
        ctx.fillStyle = cell.tile === 'dense_forest' ? '#2B3E2B' : '#3C4D36';
        ctx.fillRect(tx - 1, ty, 2, 2);
        if (h2 > 0.52) {
          ctx.fillStyle = '#7E4D2C';
          ctx.fillRect(tx + 2, ty + 1, 2, 1);
        }
      }
      break;
    case 'savanna':
      if (h1 > 0.55) {
        const tx = Math.round(cx + jx);
        const ty = Math.round(cy + jy);
        ctx.fillStyle = '#7B6737';
        ctx.fillRect(tx - 1, ty, 2, 2);
      }
      break;
    case 'cherry_grove':
      if (h1 > 0.48) {
        ctx.fillStyle = 'rgba(214, 146, 174, 0.56)';
        ctx.fillRect(Math.round(cx + jx - 1), Math.round(cy + jy), 2, 1);
        ctx.fillStyle = 'rgba(182, 114, 142, 0.52)';
        ctx.fillRect(Math.round(cx + jx + 3), Math.round(cy + jy - 2), 2, 1);
      }
      break;
  }
}

// Pass 2: 64-Bit Coastal Seawalls, Weathered Timber Jetties & Moored Sailing Galleons
function renderPortHarborWaterAndPier(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  mapGrid: MapTileCell[][],
  center: Point2D,
  camX: number,
  camY: number,
  waterPhase: boolean,
  nowMs: number,
  prefersReducedMotion: boolean
) {
  const cx = center.x - camX;
  const cy = center.y - camY;
  const x = cell.x;
  const y = cell.y;

  const isWater = (nx: number, ny: number) => mapGrid[ny]?.[nx]?.tile === 'water';
  const wE = isWater(x + 1, y);
  const wW = isWater(x - 1, y);
  const wS = isWater(x, y + 1);
  const wN = isWater(x, y - 1);

  const dirX = wE ? 1 : wW ? -1 : 0;
  const dirY = dirX === 0 ? (wS ? 1 : wN ? -1 : 1) : 0;

  // Harbor surf waves lapping the seawall
  ctx.fillStyle = '#2A628F';
  ctx.fillRect(cx - TILE_PX * 0.45, cy - TILE_PX * 0.25, K(11), 2);
  ctx.fillRect(cx + TILE_PX * 0.15, cy + TILE_PX * 0.22, K(11), 2);
  ctx.fillStyle = waterPhase ? '#BAE6FD' : '#7DD3FC';
  ctx.fillRect(cx - TILE_PX * 0.47, cy + TILE_PX * 0.43, TILE_PX * 0.94, 2);

  // 64-bit Carved Ashlar Stone Seawall Foundation with mortar & bronze rings
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(cx - TILE_PX * 0.48, cy - TILE_PX * 0.46, TILE_PX * 0.96, TILE_PX * 0.92);
  ctx.fillStyle = '#3B485B';
  ctx.fillRect(cx - TILE_PX * 0.44, cy - TILE_PX * 0.42, TILE_PX * 0.88, TILE_PX * 0.82);
  // Ashlar stone blocks seam pattern
  ctx.fillStyle = '#52627A';
  ctx.fillRect(cx - TILE_PX * 0.42, cy - TILE_PX * 0.32, TILE_PX * 0.38, K(8));
  ctx.fillRect(cx + K(1), cy - TILE_PX * 0.32, TILE_PX * 0.38, K(8));
  ctx.fillRect(cx - TILE_PX * 0.35, cy + K(3), TILE_PX * 0.42, K(8));
  // Sunlit ashlar coping ledge
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(cx - TILE_PX * 0.44, cy - TILE_PX * 0.42, TILE_PX * 0.88, K(3));

  // Extending Timber Jetty / Pier onto neighboring water edge
  const pierLen = TILE_PX * 0.88;
  const pierW = K(17);
  const pierStartX = cx;
  const pierStartY = cy;
  const pierEndX = cx + dirX * pierLen;
  const pierEndY = cy + dirY * pierLen;

  ctx.fillStyle = '#23140A';
  if (dirX !== 0) {
    const pxMin = Math.min(pierStartX, pierEndX);
    const pw = Math.abs(pierEndX - pierStartX);
    ctx.fillRect(pxMin, cy - pierW * 0.5 + 1, pw, pierW + 3);
    ctx.fillStyle = '#6E4524';
    ctx.fillRect(pxMin, cy - pierW * 0.5, pw, pierW);
    ctx.fillStyle = '#9E6B3E';
    for (let p = 3; p < pw - 2; p += 4) {
      ctx.fillRect(pxMin + p, cy - pierW * 0.5 + 1, 2.5, pierW - 2);
      ctx.fillStyle = '#D6AD78';
      ctx.fillRect(pxMin + p, cy - pierW * 0.5 + 1, 2.5, 1.5);
      ctx.fillStyle = '#9E6B3E';
    }
    // Iron mooring bollards
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(pierEndX - dirX * 3 - 2, cy - pierW * 0.5 - 1, 3.5, 3.5);
    ctx.fillRect(pierEndX - dirX * 3 - 2, cy + pierW * 0.5 - 2, 3.5, 3.5);
    ctx.fillStyle = '#D4A24C';
    ctx.fillRect(pierEndX - dirX * 3 - 1, cy - pierW * 0.5, 1.5, 1.5);
    ctx.fillRect(pierEndX - dirX * 3 - 1, cy + pierW * 0.5 - 1, 1.5, 1.5);
  } else {
    const pyMin = Math.min(pierStartY, pierEndY);
    const ph = Math.abs(pierEndY - pierStartY);
    ctx.fillRect(cx - pierW * 0.5 - 1, pyMin, pierW + 3, ph);
    ctx.fillStyle = '#6E4524';
    ctx.fillRect(cx - pierW * 0.5, pyMin, pierW, ph);
    ctx.fillStyle = '#9E6B3E';
    for (let p = 3; p < ph - 2; p += 4) {
      ctx.fillRect(cx - pierW * 0.5 + 1, pyMin + p, pierW - 2, 2.5);
      ctx.fillStyle = '#D6AD78';
      ctx.fillRect(cx - pierW * 0.5 + 1, pyMin + p, 2, 2.5);
      ctx.fillStyle = '#9E6B3E';
    }
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx - pierW * 0.5 - 1, pierEndY - dirY * 3 - 2, 3.5, 3.5);
    ctx.fillRect(cx + pierW * 0.5 - 2, pierEndY - dirY * 3 - 2, 3.5, 3.5);
    ctx.fillStyle = '#D4A24C';
    ctx.fillRect(cx - pierW * 0.5, pierEndY - dirY * 3 - 1, 1.5, 1.5);
    ctx.fillRect(cx + pierW * 0.5 - 1, pierEndY - dirY * 3 - 1, 1.5, 1.5);
  }

  // Moored Sailing Galleon gently bobbing beside pier tip
  const bob = prefersReducedMotion ? 0 : Math.sin(nowMs * 0.0028 + x) * 1.4;
  const shipX = pierEndX + (dirX !== 0 ? dirX * K(6) : K(16));
  const shipY = pierEndY + (dirY !== 0 ? dirY * K(7) : K(14)) + bob;

  ctx.fillStyle = waterPhase ? 'rgba(125, 211, 252, 0.38)' : 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.ellipse(shipX, shipY + K(6), K(17), K(5.5), 0, 0, Math.PI * 2);
  ctx.fill();

  const shipSz = Math.round(K(52));
  if (drawHdEnvSprite(ctx, 'prop_ship_galleon', shipX - shipSz * 0.5, shipY - shipSz * 0.68, shipSz)) {
    return;
  }

  // Fallback procedural galleon while sheet loads
  ctx.fillStyle = '#140C07';
  ctx.fillRect(shipX - K(15), shipY - K(1), K(30), K(10.5));
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(shipX - K(14), shipY, K(28), K(8.5));
  ctx.fillStyle = '#96653E';
  ctx.fillRect(shipX - K(13), shipY, K(26), K(2.5));
  ctx.fillStyle = '#D4A24C';
  ctx.fillRect(shipX - K(13), shipY + K(3), K(26), 1.5);

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(shipX, shipY - K(19));
  ctx.lineTo(shipX - K(11), shipY);
  ctx.moveTo(shipX, shipY - K(19));
  ctx.lineTo(shipX + K(11), shipY);
  ctx.stroke();

  ctx.fillStyle = '#3F2715';
  ctx.fillRect(shipX - 1, shipY - K(20), 2.2, K(21));
  ctx.fillRect(shipX + K(7.5), shipY - K(15), 1.8, K(16));
  ctx.fillStyle = waterPhase ? '#F6E2B3' : '#FEF3C7';
  ctx.fillRect(shipX - K(8.5), shipY - K(17), K(15), K(10.5));
  ctx.fillRect(shipX + K(4.5), shipY - K(12.5), K(7.5), K(7.5));
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(shipX - K(8.5), shipY - K(17), K(15), 1.5);
  ctx.fillStyle = '#D4A24C';
  ctx.fillRect(shipX - K(8.5), shipY - K(12.5), K(15), 1.8);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(shipX - 1, shipY - K(22), K(6.5), 2.5);
}

// Pass 4: 64-Bit Architectural Structures & Restorative Fountains (drawn cleanly ABOVE terrain and trees)
function renderArchitecturalStructure(
  ctx: CanvasRenderingContext2D,
  cell: MapTileCell,
  center: Point2D,
  camX: number,
  camY: number,
  waterPhase: boolean,
  flamePhase: number,
  nowMs: number,
  prefersReducedMotion: boolean,
  fountainCooldowns?: Record<string, number>,
  activeNodes: WorldNode[] = WORLD_NODES,
  shrineCooldowns?: Record<string, number>,
  isNight = false,
  isTownMap = false,
  isPaleBastionRealm = false,
  isAstralSpireRealm = false,
  isGauntletFloor = false,
  gauntletStairsUnlocked = false,
  mapGrid?: MapTileCell[][]
) {
  const cx = center.x - camX;
  const cy = center.y - camY;
  const px = cx - TILE_PX / 2;
  const py = cy - TILE_PX / 2;

  const drawStructureShadow = (rx: number, ry: number, yOff = K(9)) => {
    drawSoftDropShadow(ctx, cx, cy + yOff, rx * 1.15, ry * 1.18, 0.56);
  };

  // Subtle dark-fantasy weathering pass on structures & monuments so they blend into PoE2 zones
  const prevStructFilter = ctx.filter;
  if (!isPaleBastionRealm && !isAstralSpireRealm && !isGauntletFloor) {
    ctx.filter = isNight
      ? 'saturate(0.68) brightness(0.78) contrast(1.10) sepia(0.10)'
      : 'saturate(0.72) brightness(0.86) contrast(1.08) sepia(0.12)';
  }

  try {
  switch (cell.tile) {
    case 'port': {
      drawStructureShadow(K(17), K(7), K(8));
      const sz = Math.round(K(52));
      if (drawHdEnvSprite(ctx, 'struct_port_house', cx - sz * 0.5, cy - sz * 0.68, sz)) {
        // Warm harbor beacon lantern shimmer
        const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.005) * 0.22;
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.24 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx - K(14), cy - K(6), K(5.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#120D0A';
      ctx.fillRect(px + K(4), py + K(6), K(21), K(18));
      ctx.fillStyle = '#6D4C34';
      ctx.fillRect(px + K(5), py + K(12), K(19), K(11));
      ctx.fillStyle = '#9E3A33';
      ctx.beginPath();
      ctx.moveTo(px + K(3), py + K(13));
      ctx.lineTo(px + K(14.5), py + K(3.5));
      ctx.lineTo(px + K(26), py + K(13));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flamePhase === 1 ? '#FEF9C3' : '#FBBF24';
      ctx.fillRect(px + K(12.5), py + K(0.5), K(4), K(4));
      break;
    }
    case 'spell_shop': {
      const shopTheme = BIOME_SPELL_SHOPS[cell.biome] ?? BIOME_SPELL_SHOPS.uk;
      drawStructureShadow(K(18), K(7.5), K(9));
      const sz = Math.round(K(56));
      const useEuropeanShopHd = cell.biome === 'uk' || cell.biome === 'europe';
      if (useEuropeanShopHd && drawHdEnvSprite(ctx, 'struct_spell_shop', cx - sz * 0.5, cy - sz * 0.65, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0045) * 0.28;
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.18 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(3), K(10), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#151210';
      ctx.fillRect(px + K(5), py + K(27), K(38), K(16));
      ctx.fillStyle = '#6D4C34';
      ctx.fillRect(px + K(10), py + K(18), K(28), K(18));
      ctx.fillStyle = shopTheme.accentHex;
      ctx.beginPath();
      ctx.moveTo(px + K(6), py + K(20));
      ctx.lineTo(cx, py + K(6));
      ctx.lineTo(px + K(42), py + K(20));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flamePhase === 1 ? '#FDE68A' : shopTheme.secondaryHex;
      ctx.fillRect(cx - K(10), py + K(23), K(4), K(4));
      ctx.fillRect(cx + K(6), py + K(23), K(4), K(4));
      break;
    }
    case 'obelisk': {
      drawStructureShadow(K(12), K(5.5), K(10));
      const sz = Math.round(K(56));
      const obeliskKey: HdEnvPropKey = getHdEnvCanvas('struct_obelisk')
        ? 'struct_obelisk'
        : 'prop_rune_monolith';
      if (drawHdEnvSprite(ctx, obeliskKey, cx - sz * 0.5, cy - sz * 0.72, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.7 + Math.sin(nowMs * 0.004) * 0.3;
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(14), K(8), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#090D16';
      ctx.fillRect(px + K(15), py + K(7), K(18), K(34));
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px + K(16), py + K(8), K(16), K(32));
      ctx.fillStyle = flamePhase === 1 ? '#FEF9C3' : '#D4A24C';
      ctx.fillRect(px + K(19), py + K(12), K(10), K(11));
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px + K(22), py + K(15), K(4), K(5));
      break;
    }
    case 'summoning_pad': {
      drawStructureShadow(K(20), K(10), K(12));
      const padPulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0042 + cell.x) * 0.28;
      // Outer stone ritual plinth
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(2), K(18), K(10.5), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(1), K(16.5), K(9.2), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(0.5), K(13.5), K(7.5), 0, 0, Math.PI * 2);
      ctx.fill();
      // Gilded bronze ring & inner glowing summoning sigil
      ctx.strokeStyle = '#D4A24C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(0.5), K(13.5), K(7.5), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.55 + 0.35 * padPulse).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(0.5), K(9.5), K(5.2), 0, 0, Math.PI * 2);
      ctx.stroke();
      // Glowing arcane core & 4 cardinal runestones
      const coreGrad = ctx.createRadialGradient(cx, cy, K(1), cx, cy, K(9));
      coreGrad.addColorStop(0, `rgba(216, 180, 254, ${(0.52 * padPulse).toFixed(3)})`);
      coreGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + K(0.5), K(11), K(6), 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ox, oy] of [
        [-13, -4],
        [13, -4],
        [-11, 6],
        [11, 6],
      ]) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(cx + K(ox) - 2, cy + K(oy) - 4, 4, 6);
        ctx.fillStyle = flamePhase === 1 ? '#FDE68A' : '#C084FC';
        ctx.fillRect(cx + K(ox) - 1, cy + K(oy) - 5, 2.2, 2.4);
      }
      break;
    }
    case 'shrine': {
      // 64-Bit Restorative Stone Masonry Fountain with Progressive Recharge Gauge
      const node = activeNodes.find((n) => n.kind === 'shrine' && n.x === cell.x && n.y === cell.y);
      const readyAt = node ? (fountainCooldowns?.[node.id] ?? 0) : 0;
      const shrineBlessReadyAt = node ? (shrineCooldowns?.[node.id] ?? 0) : 0;
      const remainingMs = Math.max(0, readyAt - nowMs);
      const blessingRemMs = Math.max(0, shrineBlessReadyAt - nowMs);
      const isCooling = remainingMs > 0;
      const fillProgress = isCooling
        ? Math.max(0, Math.min(1, 1 - remainingMs / FOUNTAIN_COOLDOWN_MS))
        : 1;

      drawStructureShadow(K(19), K(9.5), K(9));

      // Visual Shrine Blessing Cooldown Ring on the map after activation
      if (blessingRemMs > 0) {
        const ringRatio = Math.max(0, Math.min(1, blessingRemMs / SHRINE_NODE_COOLDOWN_MS));
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, K(20), 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, K(20), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringRatio);
        ctx.stroke();
        ctx.restore();
      }

      if (!isCooling) {
        const pulse = prefersReducedMotion ? 1 : 0.8 + Math.sin(nowMs * 0.0045) * 0.2;
        const glowGrad = ctx.createRadialGradient(cx, cy, K(4), cx, cy, K(24));
        glowGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.28 * pulse).toFixed(3)})`);
        glowGrad.addColorStop(0.65, `rgba(45, 212, 191, ${(0.12 * pulse).toFixed(3)})`);
        glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, K(24), 0, Math.PI * 2);
        ctx.fill();
      }

      const shrineSpriteKey: HdEnvPropKey = getHdEnvCanvas('prop_dungeon_shrine_altar')
        ? 'prop_dungeon_shrine_altar'
        : 'struct_shrine_fountain';
      const hdFountain = getHdEnvCanvas(shrineSpriteKey);
      if (hdFountain) {
        const sz = Math.round(K(56));
        ctx.save();
        if (isCooling) {
          ctx.filter = 'grayscale(100%) brightness(0.66) contrast(0.95)';
        }
        drawHdEnvSprite(ctx, shrineSpriteKey, cx - sz * 0.5, cy - sz * 0.66, sz);
        ctx.restore();

        if (isCooling) {
          // Crisp compact recharge progress bar beneath stone fountain
          const barW = Math.round(K(28));
          const barH = Math.max(3, Math.round(K(3.5)));
          const bx = Math.round(cx - barW / 2);
          const by = Math.round(cy + K(10));
          ctx.fillStyle = '#090D16';
          ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(bx, by, barW, barH);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(bx, by, Math.round(barW * fillProgress), barH);
        } else if (!prefersReducedMotion) {
          const ripA = (nowMs * 0.0012) % 1;
          const ripB = (nowMs * 0.0012 + 0.5) % 1;
          for (const rNorm of [ripA, ripB]) {
            ctx.strokeStyle = `rgba(186, 230, 253, ${(0.55 * (1 - rNorm)).toFixed(2)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(cx, cy + K(2), K(4 + rNorm * 10), K(1.8 + rNorm * 4), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let m = 0; m < 4; m++) {
            const mPhase = (nowMs * 0.0009 + m * 0.25) % 1;
            const mx = cx + Math.sin(m * 1.9 + nowMs * 0.002) * K(9);
            const my = cy + K(2) - mPhase * K(18);
            ctx.fillStyle =
              m % 2 === 0
                ? `rgba(186, 230, 253, ${(0.85 * (1 - mPhase)).toFixed(2)})`
                : `rgba(110, 231, 183, ${(0.85 * (1 - mPhase)).toFixed(2)})`;
            ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
          }
        }
        break;
      }

      // Fallback procedural fountain while sheet loads
      ctx.save();
      if (isCooling) {
        ctx.filter = 'grayscale(100%) brightness(0.74) contrast(0.95)';
      }
      ctx.fillStyle = '#0B111C';
      ctx.fillRect(px + K(5), py + K(14), K(38), K(25));
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px + K(7), py + K(15), K(34), K(19));
      ctx.restore();
      const basinX = px + K(11);
      const basinY = py + K(19);
      const basinW = K(26);
      const basinH = K(13);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(basinX, basinY, basinW, basinH);
      if (fillProgress > 0.01) {
        const waterH = basinH * fillProgress;
        ctx.fillStyle = isCooling ? '#38BDF8' : '#0EA5E9';
        ctx.fillRect(basinX, basinY + (basinH - waterH), basinW, waterH);
      }
      break;
    }
    case 'stone_circle': {
      drawStructureShadow(K(19), K(8), K(9));
      const sz = Math.round(K(60));
      const dungeonPortalNode = activeNodes.find(
        (n) => n.kind === 'portal' && n.x === cell.x && n.y === cell.y && Boolean(n.dungeonId)
      );
      const dungeonHere = findDungeonAt(
        cell.x,
        cell.y,
        cell.biome,
        cell.tile,
        dungeonPortalNode?.dungeonId
      );
      const themeMetaHere = dungeonHere
        ? getDungeonThemeMeta(dungeonHere.themeKind, dungeonHere)
        : null;
      if (
        cell.biome === 'uk' &&
        (!dungeonHere ||
          dungeonHere.id === 'dungeon_stonehenge_sarsen' ||
          dungeonHere.id === 'dungeon_act1_stonehenge')
      ) {
        const barrowFrame = prefersReducedMotion ? 0 : Math.floor(nowMs / 240) % 4;
        const barrowCanvas = getWhisperingBarrowsNodeCanvas(barrowFrame);
        if (barrowCanvas) {
          const prevSmooth = ctx.imageSmoothingEnabled;
          const prevQuality = ctx.imageSmoothingQuality;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            barrowCanvas,
            Math.round(cx - sz * 0.5),
            Math.round(cy - sz * 0.64),
            sz,
            sz
          );
          ctx.imageSmoothingEnabled = prevSmooth;
          ctx.imageSmoothingQuality = prevQuality;
          break;
        }
      }
      if (drawHdEnvSprite(ctx, 'struct_stone_circle', cx - sz * 0.5, cy - sz * 0.6, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.004) * 0.28;
        ctx.save();
        // Dark-inked overgrown roots & engraved glowing rune ring around standing stones
        ctx.strokeStyle = '#090C14';
        ctx.lineWidth = Math.max(1.5, K(2.4));
        ctx.beginPath();
        ctx.moveTo(cx - K(14), cy + K(2));
        ctx.quadraticCurveTo(cx - K(7), cy + K(7), cx + K(1), cy + K(5));
        ctx.moveTo(cx + K(14), cy + K(1));
        ctx.quadraticCurveTo(cx + K(8), cy + K(7), cx + K(2), cy + K(6));
        ctx.stroke();
        ctx.strokeStyle = '#2B5B38';
        ctx.lineWidth = Math.max(1, K(1.3));
        ctx.stroke();

        ctx.strokeStyle = themeMetaHere
          ? themeMetaHere.strokeRgba
          : `rgba(52, 211, 153, ${(0.55 * pulse).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, K(1.1));
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(1), K(10.5), K(4.6), 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = themeMetaHere
          ? `${themeMetaHere.accentHex}3D`
          : `rgba(74, 222, 128, ${(0.24 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(1), K(7.2), K(3.5), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(px + K(10), py + K(12), K(7), K(19));
      ctx.fillRect(px + K(30), py + K(12), K(7), K(19));
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(px + K(8), py + K(8), K(31), K(6));
      ctx.fillStyle = flamePhase === 1 ? '#4ADE80' : '#2FB573';
      ctx.fillRect(px + K(20), py + K(24), K(7), K(5));
      break;
    }
    case 'clay_ruin': {
      drawStructureShadow(K(17), K(7), K(9));
      const sz = Math.round(K(54));
      if (drawHdEnvSprite(ctx, 'struct_clay_ruin', cx - sz * 0.5, cy - sz * 0.62, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0045) * 0.28;
        ctx.save();
        ctx.strokeStyle = '#090C14';
        ctx.lineWidth = Math.max(1.4, K(2.1));
        ctx.beginPath();
        ctx.moveTo(cx - K(13), cy + K(2));
        ctx.quadraticCurveTo(cx - K(6), cy + K(6), cx, cy + K(4));
        ctx.stroke();
        ctx.strokeStyle = '#365E3D';
        ctx.lineWidth = Math.max(0.9, K(1.1));
        ctx.stroke();
        ctx.restore();
        if (cell.biome === 'ancient_greece') {
          ctx.fillStyle = `rgba(45, 212, 191, ${(0.28 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx, cy - K(10), K(7.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(251, 113, 133, ${(0.55 * pulse).toFixed(3)})`;
          ctx.fillRect(cx - K(5), cy - K(6), K(2.2), K(2.2));
          ctx.fillRect(cx + K(3.5), cy - K(4), K(2), K(2));
        } else if (cell.biome === 'mediterranean' || cell.biome === 'africa') {
          ctx.fillStyle = `rgba(245, 158, 11, ${(0.22 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cx, cy - K(10), K(6), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      ctx.fillStyle = '#18110C';
      ctx.fillRect(px + K(8), py + K(10), K(32), K(28));
      ctx.fillStyle = '#A87948';
      ctx.fillRect(px + K(9), py + K(11), K(30), K(26));
      break;
    }
    case 'ziggurat': {
      drawStructureShadow(K(20), K(8.5), K(9));
      const sz = Math.round(K(58));
      if (drawHdEnvSprite(ctx, 'struct_ziggurat', cx - sz * 0.5, cy - sz * 0.64, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.7 + Math.sin(nowMs * 0.0055) * 0.3;
        ctx.save();
        ctx.strokeStyle = `rgba(52, 211, 153, ${(0.52 * pulse).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, K(1.2));
        ctx.strokeRect(cx - K(7), cy - K(15), K(14), K(6));
        ctx.restore();
        ctx.fillStyle = `rgba(52, 211, 153, ${(0.24 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(12), K(6.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#4E5D52';
      ctx.fillRect(px + K(8), py + K(11), K(32), K(28));
      ctx.fillStyle = flamePhase === 2 ? '#4ADE80' : '#2FB573';
      ctx.fillRect(px + K(19), py + K(21), K(10), K(8));
      break;
    }
    case 'sun_temple': {
      drawStructureShadow(K(20), K(8.5), K(9));
      const sz = Math.round(K(58));
      if (drawHdEnvSprite(ctx, 'struct_sun_temple', cx - sz * 0.5, cy - sz * 0.64, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.005) * 0.28;
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(13), K(6.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#92400E';
      ctx.fillRect(px + K(8), py + K(10), K(32), K(28));
      ctx.fillStyle = flamePhase === 1 ? '#FEF9C3' : '#FDE68A';
      ctx.fillRect(px + K(19), py + K(19), K(10), K(10));
      break;
    }
    case 'stepwell': {
      drawStructureShadow(K(18), K(7.5), K(9));
      const sz = Math.round(K(52));
      if (drawHdEnvSprite(ctx, 'struct_stepwell', cx - sz * 0.5, cy - sz * 0.54, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0045) * 0.28;
        ctx.fillStyle =
          cell.biome === 'ancient_greece'
            ? `rgba(20, 184, 166, ${(0.34 * pulse).toFixed(3)})`
            : `rgba(56, 189, 248, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(1), K(7.5), K(3.8), 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#A86E42';
      ctx.fillRect(px + K(8), py + K(8), K(32), K(32));
      ctx.fillStyle = '#1E4E6E';
      ctx.fillRect(px + K(14), py + K(14), K(20), K(20));
      ctx.fillStyle = waterPhase ? '#7DD3FC' : '#38BDF8';
      ctx.fillRect(px + K(16), py + K(16), K(16), K(3));
      break;
    }
    case 'pagoda': {
      drawStructureShadow(K(17), K(7), K(9));
      const sz = Math.round(K(58));
      if (drawHdEnvSprite(ctx, 'struct_pagoda', cx - sz * 0.5, cy - sz * 0.68, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.005) * 0.28;
        ctx.fillStyle =
          cell.biome === 'japan'
            ? `rgba(244, 114, 182, ${(0.22 * pulse).toFixed(3)})`
            : `rgba(192, 132, 252, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(13), K(6.5), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#9E3A33';
      ctx.fillRect(px + K(8), py + K(18), K(32), K(8));
      ctx.fillRect(px + K(12), py + K(10), K(24), K(7));
      ctx.fillStyle = '#D4A24C';
      ctx.fillRect(px + K(16), py + K(26), K(16), K(14));
      break;
    }
    case 'labyrinth': {
      drawStructureShadow(K(18), K(7.5), K(9));
      const sz = Math.round(K(56));
      if (drawHdEnvSprite(ctx, 'struct_labyrinth', cx - sz * 0.5, cy - sz * 0.64, sz)) {
        const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0045) * 0.28;
        ctx.fillStyle =
          cell.biome === 'europe'
            ? `rgba(251, 146, 60, ${(0.22 * pulse).toFixed(3)})`
            : `rgba(251, 191, 36, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(11), K(6), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      ctx.fillStyle = '#9E3A33';
      ctx.fillRect(px + K(8), py + K(8), K(32), K(32));
      ctx.fillStyle = '#D4A24C';
      ctx.fillRect(px + K(19), py + K(19), K(10), K(10));
      break;
    }
    case 'forum': {
      drawStructureShadow(K(19), K(8), K(9));
      const sz = Math.round(K(58));
      const pulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.0045) * 0.28;
      const forumPortalNode = activeNodes.find(
        (n) => n.kind === 'portal' && n.x === cell.x && n.y === cell.y && Boolean(n.dungeonId)
      );
      const forumDungeonHere = findDungeonAt(
        cell.x,
        cell.y,
        cell.biome,
        cell.tile,
        forumPortalNode?.dungeonId
      );
      const forumThemeMeta = forumDungeonHere
        ? getDungeonThemeMeta(forumDungeonHere.themeKind, forumDungeonHere)
        : null;
      if (drawHdEnvSprite(ctx, 'struct_forum', cx - sz * 0.5, cy - sz * 0.64, sz)) {
        ctx.save();
        ctx.strokeStyle = forumThemeMeta
          ? forumThemeMeta.strokeRgba
          : `rgba(212, 162, 76, ${(0.55 * pulse).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, K(1.1));
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(2), K(10), K(4.2), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = forumThemeMeta
          ? `${forumThemeMeta.accentHex}38`
          : `rgba(251, 191, 36, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy - K(8), K(6.2), K(5.2), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      // Crisp pillared vault fallback while HD sheet loads
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(px + K(6), py + K(9), K(36), K(30));
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px + K(8), py + K(11), K(32), K(26));
      ctx.fillStyle = '#D4A24C';
      ctx.fillRect(px + K(9), py + K(11), K(30), K(4));
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px + K(17), py + K(20), K(14), K(17));
      ctx.fillStyle = forumThemeMeta?.accentHex ?? '#FBBF24';
      ctx.fillRect(px + K(20), py + K(23), K(8), K(12));
      break;
    }
    case 'portal': {
      drawStructureShadow(K(19), K(8), K(9));
      const pNode = activeNodes.find(
        (n) => n.kind === 'portal' && n.x === cell.x && n.y === cell.y
      );
      const outerRealm = pNode?.outerRealmId ? OUTER_REALM_BY_ID[pNode.outerRealmId as OuterRealmId] : undefined;
      const isHellPortal = pNode?.portalTheme === 'hell' || outerRealm?.id === 'hell';
      const isPaleBastionPortal =
        pNode?.portalTheme === 'pale_bastion' || outerRealm?.id === 'pale_bastion';
      const isAstralSpirePortal =
        pNode?.portalTheme === 'astral_spire' || outerRealm?.id === 'astral_archive';
      const isGauntletStairsPortal =
        isGauntletFloor && Boolean(pNode?.id.startsWith('gauntlet-stairs-'));
      const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0055) * 0.22;
      const halo = ctx.createRadialGradient(cx, cy - K(6), K(3), cx, cy - K(6), K(25));
      if (isGauntletStairsPortal) {
        if (gauntletStairsUnlocked) {
          halo.addColorStop(0, `rgba(250, 204, 21, ${(0.62 * pulse).toFixed(3)})`);
          halo.addColorStop(0.5, `rgba(56, 189, 248, ${(0.42 * pulse).toFixed(3)})`);
        } else {
          halo.addColorStop(0, `rgba(244, 63, 94, ${(0.44 * pulse).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(126, 34, 206, ${(0.34 * pulse).toFixed(3)})`);
        }
      } else if (isHellPortal) {
        halo.addColorStop(0, `rgba(239, 68, 68, ${(0.52 * pulse).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(249, 115, 22, ${(0.3 * pulse).toFixed(3)})`);
      } else if (isPaleBastionPortal) {
        halo.addColorStop(0, `rgba(52, 211, 153, ${(0.48 * pulse).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(230, 220, 150, ${(0.32 * pulse).toFixed(3)})`);
      } else if (isAstralSpirePortal) {
        halo.addColorStop(0, `rgba(168, 85, 247, ${(0.52 * pulse).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(216, 180, 254, ${(0.32 * pulse).toFixed(3)})`);
      } else if (outerRealm) {
        halo.addColorStop(0, outerRealm.primaryHex);
        halo.addColorStop(0.6, outerRealm.glowHex);
      } else {
        halo.addColorStop(0, `rgba(45, 212, 191, ${(0.44 * pulse).toFixed(3)})`);
        halo.addColorStop(0.6, `rgba(56, 189, 248, ${(0.24 * pulse).toFixed(3)})`);
      }
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      if (outerRealm && !isHellPortal && !isPaleBastionPortal && !isAstralSpirePortal) {
        ctx.globalAlpha = 0.45 * pulse;
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy - K(6), K(25), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const resolvedPortalRealmId: CustomRealmPortalId | null = outerRealm
        ? outerRealm.id
        : isHellPortal
          ? 'hell'
          : isPaleBastionPortal
            ? 'pale_bastion'
            : isAstralSpirePortal
              ? 'astral_archive'
              : pNode?.portalTargetMap !== 'world'
                ? 'atlantis'
                : null;
      const isCustomRealmPortal = Boolean(
        resolvedPortalRealmId && hasCustomRealmPortalSprite(resolvedPortalRealmId)
      );
      const portalSz =
        isPaleBastionPortal || isAstralSpirePortal
          ? Math.round(K(64))
          : isCustomRealmPortal
            ? Math.round(K(62))
            : Math.round(K(56));
      const portalAnimFrame = prefersReducedMotion ? 0 : Math.floor(nowMs / 220) % 4;
      const customPortalCanvas =
        resolvedPortalRealmId && hasCustomRealmPortalSprite(resolvedPortalRealmId)
          ? getRealmPortalCanvas(resolvedPortalRealmId, portalAnimFrame)
          : null;
      const isZoneWaypointPortal = Boolean(pNode?.id.startsWith('zone-waypoint-'));
      const isZoneExitPortal = Boolean(pNode?.id.startsWith('zone-exit-'));
      const portalKey: HdEnvPropKey = isZoneWaypointPortal
        ? 'prop_zone_waypoint'
        : isZoneExitPortal
          ? 'prop_zone_gate_arch'
          : isHellPortal
            ? 'struct_portal_hell'
            : isPaleBastionPortal
              ? 'portal_pale_bastion_gate'
              : isAstralSpirePortal
                ? 'portal_astral_spire_gate'
                : 'struct_portal_aegean';

      if (isGauntletStairsPortal) {
        // Distinct 2.5D Celestial Ascendant Stairway & Beacon Arch (never confused with the swirling Exit Spire portal)
        ctx.save();
        ctx.fillStyle = '#090714';
        ctx.fillRect(Math.round(cx - K(16)), Math.round(cy - K(2)), Math.round(K(32)), Math.round(K(11)));
        const stepColors = gauntletStairsUnlocked
          ? ['#312E81', '#4338CA', '#6366F1', '#FACC15']
          : ['#1E1B2E', '#2E1A36', '#4C1D4E', '#FB7185'];
        for (let si = 0; si < 4; si++) {
          const sw = K(28 - si * 4);
          const sy = cy + K(5 - si * 3.5);
          ctx.fillStyle = '#0B0A16';
          ctx.fillRect(Math.round(cx - sw * 0.5 - 1), Math.round(sy - 1), Math.round(sw + 2), Math.round(K(3.6) + 2));
          ctx.fillStyle = stepColors[si];
          ctx.fillRect(Math.round(cx - sw * 0.5), Math.round(sy), Math.round(sw), Math.round(K(3.2)));
          ctx.fillStyle = gauntletStairsUnlocked ? 'rgba(254, 240, 138, 0.35)' : 'rgba(244, 63, 94, 0.25)';
          ctx.fillRect(Math.round(cx - sw * 0.5), Math.round(sy), Math.round(sw), 1);
        }
        // Flanking celestial pillars & glowing archway keystone
        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(Math.round(cx - K(14)), Math.round(cy - K(19)), Math.round(K(5)), Math.round(K(21)));
        ctx.fillRect(Math.round(cx + K(9)), Math.round(cy - K(19)), Math.round(K(5)), Math.round(K(21)));
        ctx.fillStyle = gauntletStairsUnlocked ? '#FDE047' : '#F43F5E';
        ctx.fillRect(Math.round(cx - K(13)), Math.round(cy - K(20)), Math.round(K(3)), Math.round(K(3)));
        ctx.fillRect(Math.round(cx + K(10)), Math.round(cy - K(20)), Math.round(K(3)), Math.round(K(3)));
        ctx.fillStyle = gauntletStairsUnlocked
          ? `rgba(250, 204, 21, ${(0.34 * pulse).toFixed(3)})`
          : `rgba(244, 63, 94, ${(0.28 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - K(11), K(7.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (isZoneWaypointPortal && getHdEnvCanvas('prop_zone_waypoint')) {
        // PoE2-style carved stone Waypoint dais lying flat & glowing with runic starlight
        const wpSz = Math.round(K(54));
        drawHdEnvSprite(ctx, 'prop_zone_waypoint', cx - wpSz * 0.5, cy - wpSz * 0.54, wpSz);
      } else if (isZoneExitPortal && getHdEnvCanvas('prop_zone_gate_arch')) {
        // Ornate Gothic runic dungeon transition gate archway
        const gateArchSz = Math.round(K(62));
        drawHdEnvSprite(
          ctx,
          'prop_zone_gate_arch',
          cx - gateArchSz * 0.5,
          cy - gateArchSz * 0.72,
          gateArchSz
        );
      } else if (isPaleBastionRealm && isPaleBastionPortal) {
        // South Entrance: Pale Bastion Gate — gothic pale-ivory archway framing the swirling emerald rune portal
        const gateAura = ctx.createRadialGradient(cx, cy - K(4), K(2), cx, cy - K(4), K(28));
        gateAura.addColorStop(0, `rgba(52, 211, 153, ${(0.52 * pulse).toFixed(3)})`);
        gateAura.addColorStop(0.55, `rgba(214, 189, 120, ${(0.24 * pulse).toFixed(3)})`);
        gateAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gateAura;
        ctx.beginPath();
        ctx.ellipse(cx, cy, K(26), K(12), 0, 0, Math.PI * 2);
        ctx.fill();

        const gateSz = Math.round(K(82));
        if (
          !drawHdEnvSprite(
            ctx,
            'bastion_hall_portal',
            cx - gateSz * 0.5,
            cy - gateSz * 0.66,
            gateSz
          )
        ) {
          drawBakedSpecialLandmark(ctx, 'portal', cx, cy, Math.round(K(52)), flamePhase);
        }

        ctx.strokeStyle = `rgba(52, 211, 153, ${(0.82 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(3), K(14), K(5.4), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (customPortalCanvas) {
        const prevSmooth = ctx.imageSmoothingEnabled;
        const prevQuality = ctx.imageSmoothingQuality;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(
          customPortalCanvas,
          Math.round(cx - portalSz * 0.5),
          Math.round(cy - portalSz * 0.68),
          portalSz,
          portalSz
        );
        ctx.imageSmoothingEnabled = prevSmooth;
        ctx.imageSmoothingQuality = prevQuality;
      } else if (
        !drawHdEnvSprite(
          ctx,
          portalKey,
          cx - portalSz * 0.5,
          cy - portalSz * 0.66,
          portalSz
        )
      ) {
        drawBakedSpecialLandmark(
          ctx,
          isHellPortal ? 'portal_hell' : 'portal',
          cx,
          cy,
          Math.round(K(48)),
          flamePhase
        );
      }

      if (isGauntletStairsPortal) {
        ctx.save();
        ctx.strokeStyle = gauntletStairsUnlocked
          ? `rgba(250, 204, 21, ${(0.92 * pulse).toFixed(3)})`
          : `rgba(244, 63, 94, ${(0.85 * pulse).toFixed(3)})`;
        ctx.lineWidth = gauntletStairsUnlocked ? 1.8 : 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(4), K(16), K(6.2), 0, 0, Math.PI * 2);
        ctx.stroke();
        if (!gauntletStairsUnlocked) {
          // Crossed astral seal bars indicating the Floor Guardian still locks the stairs
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - K(8), cy - K(14));
          ctx.lineTo(cx + K(8), cy + K(2));
          ctx.moveTo(cx + K(8), cy - K(14));
          ctx.lineTo(cx - K(8), cy + K(2));
          ctx.stroke();
        }
        ctx.restore();
      } else if (outerRealm && !isHellPortal && !isPaleBastionPortal && !isAstralSpirePortal) {
        ctx.save();
        ctx.strokeStyle = outerRealm.primaryHex;
        ctx.globalAlpha = 0.52 * pulse;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy + K(5), K(15), K(5.2), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        const spin = nowMs * 0.004;
        const moteCount = isHellPortal ? 6 : isPaleBastionPortal || isAstralSpirePortal ? 5 : 4;
        const moteStep = isHellPortal ? 0.166 : isPaleBastionPortal || isAstralSpirePortal ? 0.2 : 0.25;
        for (let m = 0; m < moteCount; m++) {
          const ph = ((nowMs * 0.0014 + m * moteStep) % 1);
          const mx = Math.round(cx + Math.sin(spin + m * 1.6) * K(7.5));
          const my = Math.round(cy + K(2) - ph * K(22));
          ctx.fillStyle = isHellPortal
            ? m % 2 === 0
              ? '#FB923C'
              : '#FEF08A'
            : isPaleBastionPortal
              ? m % 2 === 0
                ? '#34D399'
                : SAVATHUN_GOTHIC_PALETTE.wallLight
              : isAstralSpirePortal
                ? m % 2 === 0
                  ? '#C084FC'
                  : '#F3E8FF'
                : outerRealm
                  ? m % 2 === 0
                    ? outerRealm.primaryHex
                    : outerRealm.secondaryHex
                  : m % 2 === 0
                    ? '#5EEAD4'
                    : '#FDE68A';
          ctx.fillRect(mx, my, 2, 2);
        }
      }
      break;
    }
    case 'town': {
      drawStructureShadow(K(23), K(9.5), K(9));
      const townPal = getBiomeArchPalette64(cell.biome);
      const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.004) * 0.22;
      const halo = ctx.createRadialGradient(cx, cy - K(4), K(3), cx, cy - K(4), K(26));
      halo.addColorStop(0, `${townPal.banner}44`);
      halo.addColorStop(0.65, `${townPal.trim}22`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy - K(4), K(26), 0, Math.PI * 2);
      ctx.fill();

      const useEuropeanTownHd = cell.biome === 'uk' || cell.biome === 'europe';
      const townSz = Math.round(K(62));
      if (!useEuropeanTownHd || !drawHdEnvSprite(ctx, 'struct_town_citadel', cx - townSz * 0.5, cy - townSz * 0.66, townSz)) {
        drawBakedTownStructure(ctx, cx, cy, Math.round(K(56)), cell.biome, isNight, flamePhase);
      }

      if (isNight) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
        ctx.beginPath();
        ctx.arc(cx, cy - K(2), K(14), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'building': {
      const pal = getBiomeArchPalette64(cell.biome);

      // Physical 2.5D Shattered Gauntlet Spire Procedural Astral Walls, Pillars & Corner Towers
      if (isGauntletFloor) {
        const detCx = (cell.x + 0.5) * TILE_PX - camX;
        const detCy = (cell.y + 0.5) * TILE_PX - camY;
        const hasWall = (nx: number, ny: number) => mapGrid?.[ny]?.[nx]?.tile === 'building';
        const nW = hasWall(cell.x, cell.y - 1);
        const sW = hasWall(cell.x, cell.y + 1);
        const wW = hasWall(cell.x - 1, cell.y);
        const eW = hasWall(cell.x + 1, cell.y);
        const horizCount = (wW ? 1 : 0) + (eW ? 1 : 0);
        const vertCount = (nW ? 1 : 0) + (sW ? 1 : 0);
        const isStandalonePillar = horizCount === 0 && vertCount === 0;
        const isCornerOrJunction =
          (horizCount >= 1 && vertCount >= 1) &&
          ((cell.x === 0 || cell.x === (mapGrid?.[0]?.length ?? 26) - 1) &&
            (cell.y === 0 || cell.y === (mapGrid?.length ?? 20) - 1));

        ctx.fillStyle = 'rgba(8, 5, 22, 0.52)';
        ctx.beginPath();
        ctx.ellipse(detCx, detCy + K(7), K(16), K(6.5), 0, 0, Math.PI * 2);
        ctx.fill();

        if (isStandalonePillar || isCornerOrJunction) {
          const propKey: HdEnvPropKey = isStandalonePillar ? 'astral_spire_tower' : 'astral_corner_tower';
          const twSz = Math.round(TILE_PX * (isStandalonePillar ? 1.52 : 1.44));
          if (
            !drawHdEnvSprite(
              ctx,
              propKey,
              detCx - twSz * 0.5,
              detCy - twSz * 0.66,
              twSz
            )
          ) {
            drawBakedTownInteriorBuilding(
              ctx,
              'corner_watchtower',
              detCx,
              detCy,
              Math.round(TILE_PX * 1.32),
              cell.biome,
              isNight,
              flamePhase,
              'h'
            );
          }
          if (isStandalonePillar) {
            const pillarPulse = prefersReducedMotion ? 1 : 0.72 + Math.sin(nowMs * 0.004 + cell.x + cell.y) * 0.28;
            ctx.fillStyle = `rgba(168, 85, 247, ${(0.24 * pillarPulse).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(detCx, detCy - K(6), K(12), 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const wallOrient: WallOrientation = vertCount > horizCount ? 'v' : 'h';
          const wKey: HdEnvPropKey = wallOrient === 'v' ? 'astral_wall_v' : 'astral_wall_h';
          const wSz = wallOrient === 'v' ? TILE_PX + 8 : TILE_PX + 6;
          if (
            !drawHdEnvSprite(
              ctx,
              wKey,
              detCx - wSz * 0.5,
              detCy - wSz * (wallOrient === 'v' ? 0.52 : 0.56),
              wSz
            )
          ) {
            drawBakedTownInteriorBuilding(
              ctx,
              'curtain_wall',
              detCx,
              detCy,
              TILE_PX + 4,
              cell.biome,
              isNight,
              flamePhase,
              wallOrient
            );
          }
        }
        break;
      }

      // Walkable 24x18 Safe Town / Realm Interior Buildings
      if (isTownMap) {
        const isCornerWatchtower =
          (cell.x === 1 || cell.x === 22) && (cell.y === 1 || cell.y === 16);
        const isWallRing = cell.x === 1 || cell.y === 1 || cell.x === 22 || cell.y === 16;
        const wallOrient: WallOrientation =
          (cell.x === 1 || cell.x === 22) && !isCornerWatchtower ? 'v' : 'h';

        if (isAstralSpireRealm) {
          const isGateFlankTower = (cell.x === 10 || cell.x === 14) && cell.y === 16;
          const isArchiveSpire =
            isCornerWatchtower ||
            isGateFlankTower ||
            ((cell.x === 5 || cell.x === 18) && cell.y === 12) ||
            ((cell.x === 9 || cell.x === 15) && cell.y === 4);

          if (isCornerWatchtower || isWallRing) {
            const detCx = (cell.x + 0.5) * TILE_PX - camX;
            const detCy = (cell.y + 0.5) * TILE_PX - camY;
            if (isCornerWatchtower || isGateFlankTower) {
              ctx.fillStyle = 'rgba(10, 6, 24, 0.5)';
              ctx.beginPath();
              ctx.ellipse(detCx, detCy + K(8), K(21), K(8.5), 0, 0, Math.PI * 2);
              ctx.fill();
              const twSz = Math.round(TILE_PX * 1.48);
              if (
                !drawHdEnvSprite(
                  ctx,
                  'astral_corner_tower',
                  detCx - twSz * 0.5,
                  detCy - twSz * 0.64,
                  twSz
                )
              ) {
                drawBakedTownInteriorBuilding(
                  ctx,
                  'corner_watchtower',
                  detCx,
                  detCy,
                  Math.round(TILE_PX * 1.35),
                  cell.biome,
                  isNight,
                  flamePhase,
                  wallOrient
                );
              }
              ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
              ctx.beginPath();
              ctx.arc(detCx, detCy - K(2), K(13), 0, Math.PI * 2);
              ctx.fill();
            } else {
              const wKey: HdEnvPropKey = wallOrient === 'v' ? 'astral_wall_v' : 'astral_wall_h';
              const wSz = wallOrient === 'v' ? TILE_PX + 8 : TILE_PX + 6;
              if (
                !drawHdEnvSprite(
                  ctx,
                  wKey,
                  detCx - wSz * 0.5,
                  detCy - wSz * (wallOrient === 'v' ? 0.52 : 0.56),
                  wSz
                )
              ) {
                drawBakedTownInteriorBuilding(
                  ctx,
                  'curtain_wall',
                  detCx,
                  detCy,
                  TILE_PX + 4,
                  cell.biome,
                  isNight,
                  flamePhase,
                  wallOrient
                );
              }
            }
            break;
          }

          drawStructureShadow(K(24), K(10), K(9));
          if (cell.x === 12 && cell.y === 3) {
            const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0035) * 0.22;
            const citadelGlow = ctx.createRadialGradient(cx, cy - K(10), K(4), cx, cy - K(10), K(36));
            citadelGlow.addColorStop(0, `rgba(192, 132, 252, ${(0.34 * pulse).toFixed(3)})`);
            citadelGlow.addColorStop(0.6, `rgba(124, 58, 237, ${(0.2 * pulse).toFixed(3)})`);
            citadelGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = citadelGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(10), K(36), 0, Math.PI * 2);
            ctx.fill();

            const citSz = Math.round(K(82));
            if (
              !drawHdEnvSprite(
                ctx,
                'astral_archive_citadel',
                cx - citSz * 0.5,
                cy - citSz * 0.72,
                citSz
              )
            ) {
              drawBakedTownInteriorBuilding(
                ctx,
                'civic_keep',
                cx,
                cy,
                Math.round(K(68)),
                cell.biome,
                isNight,
                flamePhase,
                wallOrient
              );
            }
          } else if (cell.x === 12 && cell.y === 9) {
            const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.004) * 0.22;
            const spireGlow = ctx.createRadialGradient(cx, cy - K(6), K(3), cx, cy - K(6), K(30));
            spireGlow.addColorStop(0, `rgba(216, 180, 254, ${(0.34 * pulse).toFixed(3)})`);
            spireGlow.addColorStop(0.6, `rgba(147, 51, 234, ${(0.2 * pulse).toFixed(3)})`);
            spireGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = spireGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(6), K(30), 0, Math.PI * 2);
            ctx.fill();

            const spireSz = Math.round(K(70));
            if (
              !drawHdEnvSprite(
                ctx,
                'astral_spire_tower',
                cx - spireSz * 0.5,
                cy - spireSz * 0.7,
                spireSz
              )
            ) {
              drawBakedTownInteriorBuilding(
                ctx,
                'civic_keep',
                cx,
                cy,
                Math.round(K(58)),
                cell.biome,
                isNight,
                flamePhase,
                wallOrient
              );
            }
          } else if (cell.x === 6 && cell.y === 6) {
            const webSz = Math.round(K(64));
            if (
              !drawHdEnvSprite(
                ctx,
                'astral_spire_tower',
                cx - webSz * 0.5,
                cy - webSz * 0.68,
                webSz
              )
            ) {
              drawBakedTownInteriorBuilding(
                ctx,
                'scriptorium',
                cx,
                cy,
                Math.round(K(56)),
                cell.biome,
                isNight,
                flamePhase,
                wallOrient
              );
            }
          } else if (cell.x === 17 && cell.y === 6) {
            const orrSz = Math.round(K(64));
            if (
              !drawHdEnvSprite(
                ctx,
                'astral_corner_tower',
                cx - orrSz * 0.5,
                cy - orrSz * 0.68,
                orrSz
              )
            ) {
              drawBakedTownInteriorBuilding(
                ctx,
                'scriptorium',
                cx,
                cy,
                Math.round(K(56)),
                cell.biome,
                isNight,
                flamePhase,
                wallOrient
              );
            }
          } else if (isArchiveSpire) {
            const turSz = Math.round(K(56));
            if (
              !drawHdEnvSprite(
                ctx,
                'astral_corner_tower',
                cx - turSz * 0.5,
                cy - turSz * 0.68,
                turSz
              )
            ) {
              drawBakedTownInteriorBuilding(
                ctx,
                'corner_watchtower',
                cx,
                cy,
                Math.round(K(52)),
                cell.biome,
                isNight,
                flamePhase,
                wallOrient
              );
            }
          } else {
            const fallSz = Math.round(K(56));
            drawHdEnvSprite(ctx, 'astral_corner_tower', cx - fallSz * 0.5, cy - fallSz * 0.68, fallSz);
          }
          ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
          ctx.beginPath();
          ctx.arc(cx, cy - K(2), K(12), 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        if (isPaleBastionRealm) {
          const isSouthGateFlankTower = (cell.x === 11 || cell.x === 13) && cell.y === 16;
          const isNavePartitionPillar =
            (cell.x === 8 || cell.x === 16) && (cell.y === 6 || cell.y === 11);
          const isWallTJunctionPillar =
            ((cell.x === 1 || cell.x === 22) && (cell.y === 6 || cell.y === 11)) ||
            ((cell.x === 8 || cell.x === 16) && (cell.y === 1 || cell.y === 16));
          const isInteriorVerticalWall =
            (cell.x === 8 || cell.x === 16) && cell.y >= 2 && cell.y <= 15;
          const isInteriorHorizontalWall =
            (cell.y === 6 || cell.y === 11) &&
            ((cell.x >= 2 && cell.x <= 7) || (cell.x >= 17 && cell.x <= 21));
          const isAnyCitadelWall =
            isCornerWatchtower ||
            isWallRing ||
            isInteriorVerticalWall ||
            isInteriorHorizontalWall;

          if (isAnyCitadelWall) {
            const detCx = (cell.x + 0.5) * TILE_PX - camX;
            const detCy = (cell.y + 0.5) * TILE_PX - camY;
            if (
              isCornerWatchtower ||
              isSouthGateFlankTower ||
              isNavePartitionPillar ||
              isWallTJunctionPillar
            ) {
              ctx.fillStyle = 'rgba(5, 8, 14, 0.54)';
              ctx.beginPath();
              ctx.ellipse(detCx, detCy + K(7), K(19), K(8), 0, 0, Math.PI * 2);
              ctx.fill();
              const twSz = Math.round(
                TILE_PX *
                  (isCornerWatchtower
                    ? 1.56
                    : isSouthGateFlankTower
                      ? 1.44
                      : 1.32)
              );
              if (
                !drawHdEnvSprite(
                  ctx,
                  'bastion_corner_tower',
                  detCx - twSz * 0.5,
                  detCy - twSz * 0.64,
                  twSz
                )
              ) {
                drawBakedBastionGothicBuilding(
                  ctx,
                  'corner_watchtower',
                  detCx,
                  detCy,
                  Math.round(TILE_PX * 1.35),
                  flamePhase,
                  wallOrient
                );
              }
              const lanternGlow = ctx.createRadialGradient(
                detCx,
                detCy - K(12),
                K(2),
                detCx,
                detCy - K(12),
                K(16)
              );
              lanternGlow.addColorStop(0, 'rgba(52, 211, 153, 0.24)');
              lanternGlow.addColorStop(0.55, 'rgba(212, 162, 76, 0.14)');
              lanternGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = lanternGlow;
              ctx.beginPath();
              ctx.arc(detCx, detCy - K(12), K(16), 0, Math.PI * 2);
              ctx.fill();
            } else {
              const isVert =
                isInteriorVerticalWall || ((cell.x === 1 || cell.x === 22) && !isCornerWatchtower);
              const wKey: HdEnvPropKey = isVert ? 'bastion_wall_v' : 'bastion_wall_h';
              const wSz = isVert ? TILE_PX + 8 : TILE_PX + 6;
              if (
                !drawHdEnvSprite(
                  ctx,
                  wKey,
                  detCx - wSz * 0.5,
                  detCy - wSz * (isVert ? 0.52 : 0.56),
                  wSz
                )
              ) {
                drawBakedBastionGothicBuilding(
                  ctx,
                  'curtain_wall',
                  detCx,
                  detCy,
                  TILE_PX + 4,
                  flamePhase,
                  isVert ? 'v' : 'h'
                );
              }
            }
            break;
          }

          drawStructureShadow(K(28), K(11), K(10));
          const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0036) * 0.22;

          if (cell.x === 12 && cell.y === 2) {
            // North Apse: PALE ALTAR • ASCENSION reliquary shrine
            const apseGlow = ctx.createRadialGradient(cx, cy - K(4), K(4), cx, cy - K(4), K(42));
            apseGlow.addColorStop(0, `rgba(52, 211, 153, ${(0.36 * pulse).toFixed(3)})`);
            apseGlow.addColorStop(0.55, `rgba(212, 162, 76, ${(0.22 * pulse).toFixed(3)})`);
            apseGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = apseGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(42), 0, Math.PI * 2);
            ctx.fill();

            const altarSz = Math.round(K(100));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_pale_altar_bldg',
                cx - altarSz * 0.5,
                cy - altarSz * 0.64,
                altarSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'chapel', cx, cy, Math.round(K(68)), flamePhase, wallOrient);
            }
          } else if (cell.x === 4 && cell.y === 3) {
            // North-West Room: WING OF CONQUEST — pale-gold & crimson serpent throne wing
            const goldGlow = ctx.createRadialGradient(cx, cy - K(4), K(3), cx, cy - K(4), K(34));
            goldGlow.addColorStop(0, `rgba(245, 158, 11, ${(0.26 * pulse).toFixed(3)})`);
            goldGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = goldGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(34), 0, Math.PI * 2);
            ctx.fill();

            const wingSz = Math.round(K(82));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_wing_conquest',
                cx - wingSz * 0.5,
                cy - wingSz * 0.66,
                wingSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'watchtower', cx, cy, Math.round(K(58)), flamePhase, wallOrient);
            }
          } else if (cell.x === 4 && cell.y === 8) {
            // Mid-West Room: WING OF WAR — crimson-bannered war chamber with crossed blades
            const warGlow = ctx.createRadialGradient(cx, cy - K(4), K(3), cx, cy - K(4), K(34));
            warGlow.addColorStop(0, `rgba(220, 38, 38, ${(0.28 * pulse).toFixed(3)})`);
            warGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = warGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(34), 0, Math.PI * 2);
            ctx.fill();

            const warSz = Math.round(K(82));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_wing_war',
                cx - warSz * 0.5,
                cy - warSz * 0.66,
                warSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'watchtower', cx, cy, Math.round(K(58)), flamePhase, wallOrient);
            }
          } else if (cell.x === 4 && cell.y === 13) {
            // South-West Room: STRONGHOLD WINGS HALL — Soul-Crucible, Trophies & Stygian Vaults
            const strongGlow = ctx.createRadialGradient(cx, cy - K(4), K(3), cx, cy - K(4), K(34));
            strongGlow.addColorStop(0, `rgba(212, 162, 76, ${(0.26 * pulse).toFixed(3)})`);
            strongGlow.addColorStop(0.6, `rgba(52, 211, 153, ${(0.16 * pulse).toFixed(3)})`);
            strongGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = strongGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(34), 0, Math.PI * 2);
            ctx.fill();

            const hallSz = Math.round(K(94));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_stronghold_hall',
                cx - hallSz * 0.5,
                cy - hallSz * 0.66,
                hallSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'chapel', cx, cy, Math.round(K(58)), flamePhase, wallOrient);
            }
          } else if (cell.x === 19 && cell.y === 3) {
            // North-East Room: WING OF FAMINE — bone-white roots & blighted crimson overgrowth
            const famGlow = ctx.createRadialGradient(cx, cy - K(2), K(3), cx, cy - K(2), K(32));
            famGlow.addColorStop(0, `rgba(74, 222, 128, ${(0.26 * pulse).toFixed(3)})`);
            famGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = famGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(2), K(32), 0, Math.PI * 2);
            ctx.fill();

            const famSz = Math.round(K(82));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_wing_famine',
                cx - famSz * 0.5,
                cy - famSz * 0.66,
                famSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'chapel', cx, cy, Math.round(K(56)), flamePhase, wallOrient);
            }
          } else if (cell.x === 19 && cell.y === 8) {
            // Mid-East Room: WING OF DEATH — bone-spire ossuary & necrotic emerald braziers
            const deathGlow = ctx.createRadialGradient(cx, cy - K(4), K(4), cx, cy - K(4), K(36));
            deathGlow.addColorStop(0, `rgba(45, 212, 191, ${(0.28 * pulse).toFixed(3)})`);
            deathGlow.addColorStop(0.6, `rgba(16, 185, 129, ${(0.16 * pulse).toFixed(3)})`);
            deathGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = deathGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(36), 0, Math.PI * 2);
            ctx.fill();

            const deathSz = Math.round(K(84));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_wing_death',
                cx - deathSz * 0.5,
                cy - deathSz * 0.68,
                deathSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'chapel', cx, cy, Math.round(K(62)), flamePhase, wallOrient);
            }
          } else if (cell.x === 19 && cell.y === 13) {
            // South-East Room: RUNIC AFFIX CRAFTING FORGE — gothic anvil bench & rune braziers
            const forgeGlow = ctx.createRadialGradient(cx, cy - K(4), K(3), cx, cy - K(4), K(34));
            forgeGlow.addColorStop(0, `rgba(16, 185, 129, ${(0.26 * pulse).toFixed(3)})`);
            forgeGlow.addColorStop(0.55, `rgba(212, 162, 76, ${(0.22 * pulse).toFixed(3)})`);
            forgeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = forgeGlow;
            ctx.beginPath();
            ctx.arc(cx, cy - K(4), K(34), 0, Math.PI * 2);
            ctx.fill();

            const forgeSz = Math.round(K(92));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_crafting_forge_bldg',
                cx - forgeSz * 0.5,
                cy - forgeSz * 0.66,
                forgeSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'watchtower', cx, cy, Math.round(K(58)), flamePhase, wallOrient);
            }
          } else {
            const fallbackSz = Math.round(K(58));
            if (
              !drawHdEnvSprite(
                ctx,
                'bastion_corner_tower',
                cx - fallbackSz * 0.5,
                cy - fallbackSz * 0.68,
                fallbackSz
              )
            ) {
              drawBakedBastionGothicBuilding(ctx, 'watchtower', cx, cy, Math.round(K(52)), flamePhase, wallOrient);
            }
          }
          break;
        }

        let tKind: TownBuildingKind = 'cottage';
        if (isCornerWatchtower) tKind = 'corner_watchtower';
        else if (isWallRing) tKind = 'curtain_wall';
        else if (cell.x === 6 && cell.y === 5) tKind = 'scriptorium';
        else if (cell.x === 17 && cell.y === 5) tKind = 'provisioner';
        else if (cell.x === 6 && cell.y === 11) tKind = 'inn';
        else if (cell.x === 9 && cell.y === 11) tKind = 'smithy';
        else if (cell.x === 12 && cell.y === 3) tKind = 'civic_keep';
        else if (cell.x === 15 && cell.y === 4) tKind = 'bounty_hall';
        else if (cell.x === 17 && cell.y === 11) tKind = 'duelist_pavilion';
        else if ((cell.x === 4 || cell.x === 19) && cell.y === 4) tKind = 'storehouse';
        else if (cell.x === 4 && cell.y === 6) tKind = 'apothecary';
        else if (cell.x === 19 && cell.y === 6) tKind = 'garrison';

        if (!isWallRing || isCornerWatchtower) {
          drawStructureShadow(K(22), K(9), K(9));
        }
        const drawSz =
          tKind === 'civic_keep'
            ? Math.round(K(56))
            : tKind === 'curtain_wall'
              ? Math.round(K(48))
              : Math.round(K(52));
        const townHdKeyMap: Record<TownBuildingKind, HdEnvPropKey> = {
          corner_watchtower: 'bldg_corner_watchtower',
          curtain_wall: wallOrient === 'v' ? 'bldg_curtain_wall_v' : 'bldg_curtain_wall_h',
          scriptorium: 'bldg_scriptorium',
          provisioner: 'bldg_provisioner',
          inn: 'bldg_inn',
          smithy: 'bldg_smithy',
          civic_keep: 'bldg_civic_keep',
          bounty_hall: 'bldg_bounty_hall',
          duelist_pavilion: 'bldg_duelist_pavilion',
          storehouse: 'bldg_storehouse',
          apothecary: 'bldg_apothecary',
          garrison: 'bldg_garrison',
          cottage: 'bldg_cottage',
        };
        const townAnchorCx = isWallRing || isCornerWatchtower ? (cell.x + 0.5) * TILE_PX - camX : cx;
        const townAnchorCy = isWallRing || isCornerWatchtower ? (cell.y + 0.5) * TILE_PX - camY : cy;
        const hdSz =
          tKind === 'civic_keep'
            ? Math.round(K(60))
            : tKind === 'curtain_wall'
              ? wallOrient === 'v'
                ? TILE_PX + 8
                : TILE_PX + 6
              : tKind === 'corner_watchtower'
                ? Math.round(TILE_PX * 1.42)
                : Math.round(K(56));
        const hdYOffsetFactor =
          tKind === 'curtain_wall'
            ? wallOrient === 'v'
              ? 0.52
              : 0.56
            : 0.64;
        const useEuropeanTownInteriorHd = cell.biome === 'uk' || cell.biome === 'europe';
        if (
          !useEuropeanTownInteriorHd ||
          !drawHdEnvSprite(
            ctx,
            townHdKeyMap[tKind],
            townAnchorCx - hdSz * 0.5,
            townAnchorCy - hdSz * hdYOffsetFactor,
            hdSz
          )
        ) {
          drawBakedTownInteriorBuilding(
            ctx,
            tKind,
            townAnchorCx,
            townAnchorCy,
            tKind === 'curtain_wall' ? TILE_PX + 4 : drawSz,
            cell.biome,
            isNight,
            flamePhase,
            wallOrient
          );
        }

        // Animated rooftop / chimney / forge pixel particles
        if (tKind === 'inn' && !prefersReducedMotion) {
          for (let s = 0; s < 3; s++) {
            const ph = (nowMs * 0.0007 + s * 0.33) % 1;
            ctx.fillStyle = `rgba(226, 232, 240, ${(0.55 * (1 - ph)).toFixed(2)})`;
            ctx.fillRect(
              Math.round(cx + K(10) + Math.sin(ph * 4 + s) * K(2)),
              Math.round(cy - K(22) - ph * K(9)),
              3,
              2
            );
          }
        } else if (tKind === 'smithy' && !prefersReducedMotion) {
          const spPh = (nowMs * 0.002) % 1;
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(Math.round(cx - K(8) + Math.sin(nowMs * 0.01) * 2), Math.round(cy - K(3) - spPh * K(8)), 2, 2);
        }
        if (isNight && (!isWallRing || isCornerWatchtower)) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
          ctx.beginPath();
          ctx.arc(cx, cy - K(2), K(13), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      // Overworld multi-tile real-world citadels (WORLD_BLOCKED_RECTS kind: 'building')
      const blockedBuildingRect = getWorldBlockedRectAt(cell.x, cell.y);
      if (blockedBuildingRect && blockedBuildingRect.kind === 'building') {
        const isLeft = cell.x === blockedBuildingRect.x1;
        const isRight = cell.x === blockedBuildingRect.x2;
        const isTop = cell.y === blockedBuildingRect.y1;
        const isBottom = cell.y === blockedBuildingRect.y2;
        const isCenterX = !isLeft && !isRight;
        const wallOrient: WallOrientation = (isLeft || isRight) && !isTop && !isBottom ? 'v' : 'h';

        const wKind: WorldBuildingKind =
          isTop && (isLeft || isRight)
            ? 'citadel_corner'
            : isTop && isCenterX
              ? 'citadel_keep'
              : isBottom && isCenterX
                ? 'citadel_gate'
                : 'citadel_rampart';
        if (wKind !== 'citadel_rampart') {
          drawStructureShadow(K(22), K(9), K(9));
        }
        const citadelSz =
          wKind === 'citadel_keep'
            ? Math.round(K(56))
            : wKind === 'citadel_rampart'
              ? Math.round(K(48))
              : Math.round(K(52));
        const citadelHdKey: HdEnvPropKey =
          wKind === 'citadel_corner'
            ? 'bldg_corner_watchtower'
            : wKind === 'citadel_keep'
              ? 'bldg_civic_keep'
              : wKind === 'citadel_gate'
                ? 'bldg_citadel_gate'
                : wallOrient === 'v'
                  ? 'bldg_curtain_wall_v'
                  : 'bldg_curtain_wall_h';
        const citadelHdSz =
          wKind === 'citadel_keep'
            ? Math.round(K(60))
            : wKind === 'citadel_rampart'
              ? Math.round(K(52))
              : Math.round(K(56));
        const useEuropeanCitadelHd = cell.biome === 'uk' || cell.biome === 'europe';
        if (!useEuropeanCitadelHd || !drawHdEnvSprite(ctx, citadelHdKey, cx - citadelHdSz * 0.5, cy - citadelHdSz * 0.64, citadelHdSz)) {
          drawBakedWorldBuilding(
            ctx,
            wKind,
            cx,
            cy,
            citadelSz,
            cell.biome,
            isNight,
            flamePhase,
            wallOrient
          );
        }
        if (isNight && wKind !== 'citadel_rampart') {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
          ctx.beginPath();
          ctx.arc(cx, cy - K(3), K(12), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      // Overworld Regional Single-Tile Cosmetic Buildings (5 Distinct Types Across All 14 Biomes)
      const buildingKindIdx = Math.floor(unitHash2D(cell.x, cell.y, 137) * 5);
      const wType: WorldBuildingKind =
        buildingKindIdx === 1
          ? 'watchtower'
          : buildingKindIdx === 2
            ? 'windmill'
            : buildingKindIdx === 3
              ? 'smithy'
              : buildingKindIdx === 4
                ? 'chapel'
                : 'cottage';
      const worldHdKey: HdEnvPropKey =
        wType === 'watchtower'
          ? 'bldg_watchtower'
          : wType === 'windmill'
            ? 'bldg_windmill'
            : wType === 'smithy'
              ? 'bldg_smithy'
              : wType === 'chapel'
                ? 'bldg_chapel'
                : 'bldg_cottage';
      drawStructureShadow(K(21), K(8.5), K(9));
      const worldHdSz = Math.round(K(56));
      const useEuropeanWorldBldgHd = cell.biome === 'uk' || cell.biome === 'europe';
      const drewWorldHd =
        useEuropeanWorldBldgHd &&
        drawHdEnvSprite(
          ctx,
          worldHdKey,
          cx - worldHdSz * 0.5,
          cy - worldHdSz * 0.64,
          worldHdSz
        );
      if (!drewWorldHd) {
        drawBakedWorldBuilding(ctx, wType, cx, cy, Math.round(K(51)), cell.biome, isNight, flamePhase);

        if (
          wType === 'windmill' &&
          (pal.style === 'timber_gable' ||
            pal.style === 'travertine_terracotta' ||
            pal.style === 'turret_gothic')
        ) {
          const rot = prefersReducedMotion ? 0.35 : (nowMs * 0.0014 + cell.x * 0.7) % (Math.PI * 2);
          ctx.save();
          ctx.translate(cx, cy - K(9));
          ctx.rotate(rot);
          for (let b = 0; b < 4; b++) {
            ctx.rotate(Math.PI / 2);
            ctx.fillStyle = pal.timber;
            ctx.fillRect(-K(0.9), -K(11), K(1.8), K(11));
            ctx.fillStyle = '#F5E6C8';
            ctx.fillRect(K(0.8), -K(10), K(3), K(7.5));
          }
          ctx.restore();
          ctx.fillStyle = '#0B0E14';
          ctx.fillRect(Math.round(cx - K(2)), Math.round(cy - K(11)), Math.round(K(4)), Math.round(K(4)));
          ctx.fillStyle = pal.trim;
          ctx.fillRect(Math.round(cx - K(1.2)), Math.round(cy - K(10.2)), Math.round(K(2.4)), Math.round(K(2.4)));
        }
      }

      if (isNight) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.beginPath();
        ctx.arc(cx, cy - K(4), K(13), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'astral_spire': {
      drawStructureShadow(K(20), K(8.5), K(9));
      const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0055) * 0.22;
      const floatOff = prefersReducedMotion ? 0 : Math.sin(nowMs * 0.004) * K(1.8);
      const halo = ctx.createRadialGradient(cx, cy - K(10), K(3), cx, cy - K(10), K(27));
      halo.addColorStop(0, `rgba(192, 132, 252, ${(0.48 * pulse).toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(250, 204, 21, ${(0.22 * pulse).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy - K(10), K(27), 0, Math.PI * 2);
      ctx.fill();

      const spireSz = Math.round(K(58));
      if (!drawHdEnvSprite(ctx, 'struct_astral_spire', cx - spireSz * 0.5, cy - spireSz * 0.72, spireSz)) {
        drawBakedSpecialLandmark(ctx, 'astral_spire', cx, cy, Math.round(K(50)), flamePhase);

        // Floating Crown Prism fallback
        ctx.fillStyle = '#0B0E14';
        ctx.fillRect(Math.round(cx - K(3)), Math.round(cy - K(29) + floatOff), Math.round(K(6)), Math.round(K(6)));
        ctx.fillStyle = '#E9D5FF';
        ctx.fillRect(Math.round(cx - K(1.8)), Math.round(cy - K(27.8) + floatOff), Math.round(K(3.6)), Math.round(K(3.6)));
      }

      if (!prefersReducedMotion) {
        for (let m = 0; m < 4; m++) {
          const ang = nowMs * 0.0025 + m * (Math.PI / 2);
          ctx.fillStyle = m % 2 === 0 ? '#FDE047' : '#C084FC';
          ctx.fillRect(Math.round(cx + Math.cos(ang) * K(11)), Math.round(cy - K(13) + Math.sin(ang) * K(4)), 2, 2);
        }
      }
      break;
    }
    case 'pale_bastion': {
      drawStructureShadow(K(23), K(9), K(9));
      const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.004) * 0.22;
      const halo = ctx.createRadialGradient(cx, cy - K(6), K(3), cx, cy - K(6), K(26));
      halo.addColorStop(0, `rgba(56, 189, 248, ${(0.32 * pulse).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy - K(6), K(26), 0, Math.PI * 2);
      ctx.fill();

      const bastionSz = Math.round(K(58));
      if (!drawHdEnvSprite(ctx, 'struct_pale_bastion', cx - bastionSz * 0.5, cy - bastionSz * 0.66, bastionSz)) {
        drawBakedSpecialLandmark(ctx, 'pale_bastion', cx, cy, Math.round(K(52)), flamePhase);
      }
      break;
    }
    case 'gates_tartarus': {
      drawStructureShadow(K(23), K(9), K(9));
      const pulse = prefersReducedMotion ? 1 : 0.76 + Math.sin(nowMs * 0.0055) * 0.24;
      const halo = ctx.createRadialGradient(cx, cy - K(8), K(3), cx, cy - K(8), K(27));
      halo.addColorStop(0, `rgba(192, 132, 252, ${(0.40 * pulse).toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(225, 29, 72, ${(0.22 * pulse).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy - K(8), K(27), 0, Math.PI * 2);
      ctx.fill();

      const tartarusSz = Math.round(K(58));
      if (!drawHdEnvSprite(ctx, 'struct_gates_tartarus', cx - tartarusSz * 0.5, cy - tartarusSz * 0.68, tartarusSz)) {
        drawBakedSpecialLandmark(ctx, 'gates_tartarus', cx, cy, Math.round(K(52)), flamePhase);
      }
      if (!prefersReducedMotion) {
        for (let e = 0; e < 3; e++) {
          const ph = (nowMs * 0.0015 + e * 0.33) % 1;
          ctx.fillStyle = e % 2 === 0 ? '#F43F5E' : '#E879F9';
          ctx.fillRect(Math.round(cx + Math.sin(nowMs * 0.005 + e * 2) * K(7)), Math.round(cy + K(3) - ph * K(20)), 2, 2);
        }
      }
      break;
    }
    case 'colosseum': {
      drawStructureShadow(K(23), K(9.5), K(9));
      const colosseumSz = Math.round(K(60));
      if (!drawHdEnvSprite(ctx, 'struct_colosseum', cx - colosseumSz * 0.5, cy - colosseumSz * 0.64, colosseumSz)) {
        drawBakedSpecialLandmark(ctx, 'colosseum', cx, cy, Math.round(K(52)), flamePhase);
      }
      break;
    }
  }
  } finally {
    ctx.filter = prevStructFilter;
  }
}

function renderTreasureChest64(
  ctx: CanvasRenderingContext2D,
  screenCx: number,
  screenCy: number,
  isOpened: boolean,
  nowMs: number,
  prefersReducedMotion: boolean,
  isFrostbound = false
): void {
  // Soft grounded shadow
  drawSoftDropShadow(
    ctx,
    screenCx,
    screenCy + 4,
    isFrostbound ? 8.4 : 7.2,
    isFrostbound ? 3.2 : 2.8,
    isFrostbound ? 0.58 : 0.5,
    isFrostbound ? '8, 32, 56' : '5, 8, 14'
  );

  const chestSz = 24;
  const chestKey: HdEnvPropKey = isOpened ? 'prop_chest_open' : 'prop_chest_closed';

  if (isFrostbound) {
    // Glacial cyan aura & frost-tinted HD sprite for Midwinter Frostbound Treasure Chests
    if (!isOpened) {
      const pulse = prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.005) * 0.22;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.72 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(screenCx, screenCy + 4.2, 9.6, 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.filter = isOpened
      ? 'hue-rotate(175deg) saturate(1.15) brightness(0.96)'
      : 'hue-rotate(175deg) saturate(1.35) brightness(1.12)';
    const drewFrostHd = drawHdEnvSprite(
      ctx,
      chestKey,
      screenCx - chestSz / 2,
      screenCy - chestSz * 0.65,
      chestSz
    );
    ctx.restore();

    if (drewFrostHd) {
      if (!isOpened) {
        const glintFrame = prefersReducedMotion ? 0 : Math.floor(nowMs / 240) % 4;
        if (glintFrame === 0 || glintFrame === 2) {
          const gx = Math.round(screenCx + (glintFrame === 0 ? 5.5 : -5.5));
          const gy = Math.round(screenCy - 8);
          ctx.fillStyle = '#67E8F9';
          ctx.fillRect(gx, gy - 1, 1, 3);
          ctx.fillRect(gx - 1, gy, 3, 1);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(gx, gy, 1, 1);
        }
      }
      return;
    }

    // 64-bit Frostbound beveled fallback while sprite sheet finishes decoding
    const x = screenCx - 7;
    const y = screenCy - 7;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#071422';
    ctx.beginPath();
    ctx.roundRect(x - 1, y, 16, 12, 2.5);
    ctx.fill();
    const lidGrad = ctx.createLinearGradient(x, y + 1, x, y + 6);
    lidGrad.addColorStop(0, '#38BDF8');
    lidGrad.addColorStop(0.55, '#0E7490');
    lidGrad.addColorStop(1, '#083344');
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.roundRect(x, isOpened ? y - 1 : y + 1, 14, isOpened ? 4 : 5, 1.5);
    ctx.fill();
    const bodyGrad = ctx.createLinearGradient(x, y + 6, x, y + 11);
    bodyGrad.addColorStop(0, '#0E3A5E');
    bodyGrad.addColorStop(1, '#061B30');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y + 5.5, 14, 5.5);
    ctx.fillStyle = '#A5F3FC';
    ctx.fillRect(x + 1.5, y + 1.5, 2, 9);
    ctx.fillRect(x + 10.5, y + 1.5, 2, 9);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(x + 5.5, y + 4.5, 3, 3);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(x + 6, y + 5, 2, 1.5);
    ctx.restore();
    return;
  }

  if (drawHdEnvSprite(ctx, chestKey, screenCx - chestSz / 2, screenCy - chestSz * 0.65, chestSz)) {
    if (!isOpened) {
      const glintFrame = prefersReducedMotion ? 0 : Math.floor(nowMs / 220) % 4;
      if (glintFrame === 0 || glintFrame === 2) {
        const gx = Math.round(screenCx + (glintFrame === 0 ? 5 : -5.5));
        const gy = Math.round(screenCy - 7.5);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(gx, gy - 1, 1, 3);
        ctx.fillRect(gx - 1, gy, 3, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(gx, gy, 1, 1);
      }
    }
    return;
  }

  // 64-bit multi-toned wooden & brass fallback while sprite sheet finishes decoding
  const x = screenCx - 7;
  const y = screenCy - 6.5;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#090C14';
  ctx.beginPath();
  ctx.roundRect(x - 1, y, 16, 11.5, 2.5);
  ctx.fill();
  const woodLid = ctx.createLinearGradient(x, y + 1, x, y + 6);
  woodLid.addColorStop(0, '#C27D38');
  woodLid.addColorStop(0.55, '#8A4B1B');
  woodLid.addColorStop(1, '#582C0D');
  ctx.fillStyle = woodLid;
  ctx.beginPath();
  ctx.roundRect(x, isOpened ? y - 1.5 : y + 1, 14, isOpened ? 4 : 5, 1.5);
  ctx.fill();
  const woodBody = ctx.createLinearGradient(x, y + 5.5, x, y + 11);
  woodBody.addColorStop(0, '#6B3B16');
  woodBody.addColorStop(1, '#3D1E09');
  ctx.fillStyle = woodBody;
  ctx.fillRect(x, y + 5.5, 14, 5);
  ctx.fillStyle = '#D4A24C';
  ctx.fillRect(x + 1.5, y + 1.2, 2, 9);
  ctx.fillRect(x + 10.5, y + 1.2, 2, 9);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(x + 5.5, y + 4.5, 3, 3);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(x + 6, y + 5, 2, 1.5);
  ctx.restore();
}

function renderMidwinterGentleSnowOverlay(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camPxX: number,
  camPxY: number,
  nowMs: number,
  prefersReducedMotion: boolean
): void {
  const wrap = (v: number, span: number) => ((v % span) + span) % span;
  const t = prefersReducedMotion ? 1000 : nowMs;
  const count = prefersReducedMotion ? 22 : 44;
  const spanW = viewW + 12;
  const spanH = viewH + 12;

  // Batch by color bucket so ctx.fillStyle changes only 4 times total per frame
  ctx.fillStyle = 'rgba(240, 249, 255, 0.54)';
  for (let i = 0; i < count; i++) {
    if (i % 9 === 0 || i % 5 === 0 || i % 2 !== 0) continue;
    const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0014 + i * 0.75) * 10;
    const px = Math.round(wrap(((i * 211 + 37) % 2048) - camPxX * 0.45 + sway - t * 0.015, spanW) - 6);
    const py = Math.round(wrap(((i * 293 + 61) % 2048) - camPxY * 0.45 + t * (0.042 + (i % 3) * 0.014), spanH) - 6);
    if (px < -2 || px > viewW + 2 || py < -2 || py > viewH + 2) continue;
    const sz = i % 3 === 0 ? 2 : 1.5;
    ctx.fillRect(px, py, sz, sz);
  }

  ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
  for (let i = 1; i < count; i += 2) {
    if (i % 9 === 0 || i % 5 === 0) continue;
    const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0014 + i * 0.75) * 10;
    const px = Math.round(wrap(((i * 211 + 37) % 2048) - camPxX * 0.45 + sway - t * 0.015, spanW) - 6);
    const py = Math.round(wrap(((i * 293 + 61) % 2048) - camPxY * 0.45 + t * (0.042 + (i % 3) * 0.014), spanH) - 6);
    if (px < -2 || px > viewW + 2 || py < -2 || py > viewH + 2) continue;
    const sz = i % 3 === 0 ? 2 : 1.5;
    ctx.fillRect(px, py, sz, sz);
  }

  ctx.fillStyle = 'rgba(224, 242, 254, 0.64)';
  for (let i = 0; i < count; i += 5) {
    if (i % 9 === 0) continue;
    const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0014 + i * 0.75) * 10;
    const px = Math.round(wrap(((i * 211 + 37) % 2048) - camPxX * 0.45 + sway - t * 0.015, spanW) - 6);
    const py = Math.round(wrap(((i * 293 + 61) % 2048) - camPxY * 0.45 + t * (0.042 + (i % 3) * 0.014), spanH) - 6);
    if (px < -2 || px > viewW + 2 || py < -2 || py > viewH + 2) continue;
    ctx.fillRect(px, py - 1, 1, 3);
    ctx.fillRect(px - 1, py, 3, 1);
  }

  ctx.fillStyle = 'rgba(245, 185, 66, 0.42)';
  for (let i = 0; i < count; i += 9) {
    const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0014 + i * 0.75) * 10;
    const px = Math.round(wrap(((i * 211 + 37) % 2048) - camPxX * 0.45 + sway - t * 0.015, spanW) - 6);
    const py = Math.round(wrap(((i * 293 + 61) % 2048) - camPxY * 0.45 + t * (0.042 + (i % 3) * 0.014), spanH) - 6);
    if (px < -2 || px > viewW + 2 || py < -2 || py > viewH + 2) continue;
    ctx.fillRect(px, py, 2, 2);
  }
}

function renderOverworldWeatherParticles(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camPxX: number,
  camPxY: number,
  nowMs: number,
  weather: WeatherDefinition | undefined,
  prefersReducedMotion: boolean,
  calmWeather = false
): void {
  if (!weather) return;
  const wId = weather.id;
  ctx.save();

  const wrap = (v: number, span: number) => ((v % span) + span) % span;
  const t = prefersReducedMotion ? 1000 : nowMs;
  const spanW = viewW + 16;
  const spanH = viewH + 16;

  if (wId === 'rain' || wId === 'thunderstorm') {
    const isStorm = wId === 'thunderstorm';
    const count = calmWeather ? (isStorm ? 48 : 36) : isStorm ? 76 : 54;
    const speedY = isStorm ? 0.48 : 0.34;
    const speedX = isStorm ? -0.14 : -0.07;

    if (isStorm && !prefersReducedMotion && !calmWeather && Math.floor(t / 140) % 92 === 0) {
      ctx.fillStyle = 'rgba(191, 219, 254, 0.065)';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    const brightCol = isStorm ? 'rgba(191, 219, 254, 0.58)' : 'rgba(186, 230, 253, 0.5)';
    const dimCol = isStorm ? 'rgba(96, 165, 250, 0.46)' : 'rgba(56, 189, 248, 0.38)';
    const splashStep = Math.floor(t / 120);

    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? brightCol : dimCol;
      for (let i = 0; i < count; i++) {
        if ((i % 3 === 0) !== (pass === 0)) continue;
        const px = Math.round(wrap(((i * 173 + 29) % 2048) - camPxX * 0.65 + t * speedX, spanW) - 8);
        const py = Math.round(wrap(((i * 293 + 71) % 2048) - camPxY * 0.65 + t * speedY, spanH) - 8);
        if (px < -4 || px > viewW + 4 || py < -12 || py > viewH + 4) continue;
        const dropLen = isStorm ? (i % 2 === 0 ? 10 : 8) : i % 2 === 0 ? 8 : 6;
        const half = Math.floor(dropLen * 0.5);
        ctx.fillRect(px, py, 2, half);
        ctx.fillRect(px - 1, py + half, 2, dropLen - half);
      }
    }

    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    for (let i = 0; i < count; i++) {
      if ((i + splashStep) % 11 !== 0) continue;
      const px = Math.round(wrap(((i * 173 + 29) % 2048) - camPxX * 0.65 + t * speedX, spanW) - 8);
      const py = Math.round(wrap(((i * 293 + 71) % 2048) - camPxY * 0.65 + t * speedY, spanH) - 8);
      if (px < -4 || px > viewW + 4 || py < -12 || py > viewH + 4) continue;
      const dropLen = isStorm ? (i % 2 === 0 ? 10 : 8) : i % 2 === 0 ? 8 : 6;
      ctx.fillRect(px - 3, py + dropLen, 2, 1);
      ctx.fillRect(px + 2, py + dropLen, 2, 1);
    }
  } else if (wId === 'blizzard') {
    const count = 60;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    for (let i = 0; i < count; i += 4) {
      const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0024 + i * 0.9) * 14;
      const px = Math.round(wrap(((i * 197 + 43) % 2048) - camPxX * 0.6 - t * 0.09 + sway, spanW) - 8);
      const py = Math.round(wrap(((i * 311 + 19) % 2048) - camPxY * 0.6 + t * (0.11 + (i % 3) * 0.03), spanH) - 8);
      if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
      ctx.fillRect(px, py - 1, 1, 3);
      ctx.fillRect(px - 1, py, 3, 1);
    }
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? 'rgba(248, 250, 252, 0.78)' : 'rgba(186, 230, 253, 0.65)';
      for (let i = 0; i < count; i++) {
        if (i % 4 === 0 || (i % 2 === 0) !== (pass === 0)) continue;
        const sway = prefersReducedMotion ? 0 : Math.sin(t * 0.0024 + i * 0.9) * 14;
        const px = Math.round(wrap(((i * 197 + 43) % 2048) - camPxX * 0.6 - t * 0.09 + sway, spanW) - 8);
        const py = Math.round(wrap(((i * 311 + 19) % 2048) - camPxY * 0.6 + t * (0.11 + (i % 3) * 0.03), spanH) - 8);
        if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
        const sz = i % 3 === 0 ? 3 : 2;
        ctx.fillRect(px, py, sz, sz);
      }
    }
  } else if (wId === 'mist') {
    // Drifting stepped 64-bit pixel fog ribbons across blighted moors & coasts
    const bandCount = 26;
    for (let i = 0; i < bandCount; i++) {
      const seedX = (i * 251 + 67) % 2400;
      const seedY = (i * 163 + 31) % 1800;
      const driftSpeed = 0.032 + (i % 3) * 0.014;
      const w = 44 + (i % 4) * 18;
      const h = i % 2 === 0 ? 6 : 4;
      const px = Math.round(wrap(seedX - camPxX * 0.5 + t * driftSpeed, viewW + w * 2) - w);
      const py = Math.round(wrap(seedY - camPxY * 0.5, viewH + 24) - 12);

      if (px + w < -2 || px > viewW + 2 || py + h < -2 || py > viewH + 2) continue;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(203, 213, 225, 0.16)' : 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(px + 6, py, w - 12, h);
      ctx.fillRect(px, py + 1, w, Math.max(2, h - 2));
    }
  } else if (wId === 'sandstorm') {
    const count = 68;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.06)';
    ctx.fillRect(0, 0, viewW, viewH);
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? 'rgba(253, 230, 138, 0.5)' : 'rgba(245, 158, 11, 0.42)';
      for (let i = 0; i < count; i++) {
        if ((i % 3 === 0) !== (pass === 0)) continue;
        const seedX = (i * 223 + 53) % 2048;
        const seedY = (i * 277 + 97) % 2048;
        const px = Math.round(wrap(seedX - camPxX * 0.65 + t * (0.42 + (i % 3) * 0.08), viewW + 28) - 14);
        const py = Math.round(wrap(seedY - camPxY * 0.65 + t * 0.04, viewH + 16) - 8);
        if (px < -10 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
        ctx.fillRect(px, py, i % 2 === 0 ? 8 : 4, 2);
      }
    }
  } else if (wId === 'heatwave') {
    const count = 36;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? 'rgba(254, 240, 138, 0.34)' : 'rgba(251, 146, 60, 0.28)';
      for (let i = 0; i < count; i++) {
        if ((i % 2 === 0) !== (pass === 0)) continue;
        const seedX = (i * 239 + 83) % 2048;
        const seedY = (i * 269 + 41) % 2048;
        const waveX = prefersReducedMotion ? 0 : Math.sin(t * 0.003 + i) * 5;
        const px = Math.round(wrap(seedX - camPxX * 0.5 + waveX, viewW + 16) - 8);
        const py = Math.round(wrap(seedY - camPxY * 0.5 - t * 0.06, viewH + 16) - 8);
        if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
        ctx.fillRect(px, py, 2, 3);
      }
    }
  } else if (wId === 'blood_eclipse') {
    // Rising scarlet embers & eclipse mist motes across the overworld
    const count = 42;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 211 + 37) % 2048;
      const seedY = (i * 283 + 59) % 2048;
      const swayX = prefersReducedMotion ? 0 : Math.sin(t * 0.0022 + i * 0.8) * 6;
      const px = Math.round(wrap(seedX - camPxX * 0.55 + swayX, viewW + 16) - 8);
      const py = Math.round(wrap(seedY - camPxY * 0.55 - t * (0.045 + (i % 3) * 0.015), viewH + 16) - 8);
      if (px < -4 || px > viewW + 4 || py < -4 || py > viewH + 4) continue;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(254, 202, 202, 0.52)'
          : i % 2 === 0
            ? 'rgba(239, 68, 68, 0.44)'
            : 'rgba(185, 28, 28, 0.36)';
      const sz = i % 5 === 0 ? 3 : 2;
      ctx.fillRect(px, py, sz, sz);
    }
  }

  ctx.restore();
}

export function OverworldCanvas({
  mapGrid,
  hero,
  heroPos,
  setHeroPos,
  fogGrid,
  entities,
  showCollisionOverlay,
  isModalOpen,
  onTriggerCombat,
  onActivateObelisk,
  onUseShrine,
  onEnterPort,
  onEnterShop,
  heroDir,
  setHeroDir,
  onStepMoveRef,
  onHoldMoveRef,
  timeOfDay,
  cameraZoom,
  onChangeCameraZoom,
  cameraPan,
  onChangeCameraPan,
  onOpenTaweretGuide,
  onOpenHorsemanModal,
  onOpenVanHelsingModal,
  onOpenDuelistModal,
  activeWeather,
  onOpenChest,
  onEnterDungeon,
  onGamepadInteractRef,
  activeNodes,
  activePorts,
  isGreeceMap,
  isTownMap,
  isPaleBastionRealm,
  isAstralSpireRealm,
  isGauntletFloor,
  gauntletStairsUnlocked,
  gauntletModifierAccent,
  gauntletAmbientTint,
  isThemedZone,
  themedZoneAmbientTint,
  themedZoneAccentHex,
  onEnterPortal,
  onOpenZoneQuestModal,
  shrineCooldowns,
  wanderingMerchant,
  caravanAmbush,
  onInteractTown,
  onInteractTownNpc,
  onInteractAstralSpire,
  onInteractMerchant,
  onInteractCaravanAmbush,
  stygianRift,
  strongholdMountSpeedBonusPct,
  onInteractPaleBastion,
  onInteractGatesTartarus,
  onInteractColosseum,
  onInteractStygianRift,
  onInteractSummoningPad,
  remotePlayer = null,
  remotePlayers = [],
  remotePeerSummons = [],
  currentMapScopeId = 'world',
  currentTownScopeId = null,
  inBattleEntityIds = [],
  isMultiplayerGuest = false,
  onLocalFloatChange,
  activeTrainingTargetType = 'boss',
  isMidwinterActive = false,
  activeWorldHazard = null,
  activeLiveEvent = null,
  landmarkCooldowns,
  postCombatGraceUntilMs = 0,
  onTriggerMicroLandmark,
  onTerritorialGuardAlert,
  externalMonsterAiMapRef,
  externalHeroFloatRef,
  proximityAggroRadius = PROXIMITY_PULL_RADIUS,
}: OverworldCanvasProps) {
  const resolvedNodes = activeNodes ?? WORLD_NODES;
  const resolvedPorts = activePorts ?? WORLD_PORTS;
  const resolvedIsGreece = Boolean(isGreeceMap);
  const resolvedIsTown = Boolean(isTownMap);
  const resolvedIsPaleBastion = Boolean(isPaleBastionRealm);
  const resolvedIsAstralSpire = Boolean(isAstralSpireRealm);
  const resolvedIsGauntletFloor = Boolean(isGauntletFloor);
  const resolvedGauntletStairsUnlocked = Boolean(gauntletStairsUnlocked);
  const resolvedIsThemedZone = Boolean(isThemedZone);
  const mapCols = mapGrid[0]?.length ?? MAP_WIDTH;
  const mapRows = mapGrid.length || MAP_HEIGHT;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const perfSettings = usePerformanceSettings();
  const uiLayoutSettings = useUiLayoutSettings();
  const [viewport, setViewport] = useState(() => ({
    width: 1280,
    height: 720,
    dpr:
      typeof window !== 'undefined'
        ? Math.min(2, Math.max(1, window.devicePixelRatio || 1))
        : 1,
  }));
  const prefersReducedMotion =
    perfSettings.reduceAnimations ||
    (typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  const comfortCamera = Boolean(uiLayoutSettings.comfortCamera || perfSettings.reduceCameraShake);
  const calmMotion = Boolean(prefersReducedMotion || uiLayoutSettings.comfortCamera);

  // Continuous sub-pixel physics & steering refs
  const internalHeroFloatRef = useRef<{ x: number; y: number }>({
    x: heroPos.x + 0.5,
    y: heroPos.y + 0.5,
  });
  const heroFloatRef = externalHeroFloatRef ?? internalHeroFloatRef;
  const heroVelRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const lastCommittedTileRef = useRef<{ x: number; y: number }>({ ...heroPos });
  const heldKeysRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const heldPadDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const walkPathRef = useRef<{ x: number; y: number }[]>([]);
  const walkTargetRef = useRef<{ x: number; y: number } | null>(null);
  const walkTargetToneRef = useRef<'move' | 'enemy' | 'interact'>('move');
  const pendingInteractionRef = useRef<{
    kind: 'entity' | 'point';
    entityId?: string;
    tx: number;
    ty: number;
    triggerRange: number;
    lastRepathMs: number;
    trigger: () => void;
  } | null>(null);
  const pressCircleRef = useRef<{ wx: number; wy: number; startMs: number } | null>(null);
  const stepSoundLastMsRef = useRef(0);
  const isWalkingRef = useRef(false);
  const heroWalkPhaseRef = useRef(0);
  const heroMotionRef = useRef<HeroMotionState>(createHeroMotionState(heroDir));
  const remoteLerpsRef = useRef<
    Map<string, { fx: number; fy: number; walkPhase: number; prevMapKey: string; active: boolean }>
  >(new Map());
  const remoteSummonLerpsRef = useRef<Map<string, { fx: number; fy: number; scopeKey: string }>>(
    new Map()
  );
  const petFollowerRef = useRef(createOverworldPetFollowerState());
  const roadDustRef = useRef<
    Array<{
      wx: number;
      wy: number;
      vx: number;
      vy: number;
      age: number;
      maxAge: number;
      size: number;
      color: string;
    }>
  >([]);
  const roadDustLastMsRef = useRef(0);
  const immersionRef = useRef(createOverworldImmersionState());
  const entityLerpMapRef = useRef<Map<string, { fx: number; fy: number }>>(new Map());
  const internalMonsterAiMapRef = useRef<Map<string, MonsterRuntimeState>>(new Map());
  const monsterAiMapRef = externalMonsterAiMapRef ?? internalMonsterAiMapRef;
  const lastFloatEmitRef = useRef<{ ms: number; fx: number; fy: number; dir: Direction4 }>({
    ms: 0,
    fx: -1,
    fy: -1,
    dir: heroDir,
  });
  const zoneMinimapCacheRef = useRef<{
    canvas: HTMLCanvasElement;
    mapKey: string;
    lastRedrawMs: number;
    lastHeroTileX: number;
    lastHeroTileY: number;
  } | null>(null);
  const terrainChunkCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const smoothZoomRef = useRef<number>(
    Math.max(MIN_OVERWORLD_ZOOM, Math.min(MAX_OVERWORLD_ZOOM, cameraZoom))
  );
  const snapCameraNextFrameRef = useRef<boolean>(true);

  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const hadMultiTouchRef = useRef(false);
  const hoveredInteractableRef = useRef<{ x: number; y: number } | null>(null);
  const [isHoveringInteractable, setIsHoveringInteractable] = useState(false);

  const initialHeroCentroid = getCellCentroid(heroPos.x, heroPos.y, TILE_PX);
  const initialCamProj = get3DCameraProjection(
    cameraZoom,
    viewport.width,
    viewport.height,
    Boolean(resolvedIsThemedZone || resolvedIsGauntletFloor)
  );
  const initialEffW = viewport.width / initialCamProj.effZoom;
  const initialEffH = viewport.height / (initialCamProj.effZoom * initialCamProj.tiltY);
  const camPosRef = useRef<{ x: number; y: number }>(
    clampCameraToMapBounds(
      initialHeroCentroid.x - initialEffW / 2,
      initialHeroCentroid.y - initialEffH * 0.46,
      initialEffW,
      initialEffH,
      mapCols,
      mapRows
    )
  );
  const lastDangerPulseMsRef = useRef<number>(0);

  // Preload 64-bit themed dungeon obstacles, shrines, waypoints, gates, and floor tiles on mount
  useEffect(() => {
    preloadThemedDungeonArt();
    installMotionDebugGlobal();
  }, []);

  const mapIdentityKey = `${resolvedIsGreece}:${resolvedIsTown}:${resolvedIsPaleBastion}:${resolvedIsAstralSpire}:${resolvedIsGauntletFloor}:${resolvedIsThemedZone}:${currentMapScopeId}:${mapCols}x${mapRows}`;
  const prevMapKeyRef = useRef<string>(mapIdentityKey);
  const hasMountedSyncRef = useRef(false);

  // Sync external position changes (initial mount with externalHeroFloatRef, Portal map swap, Town teleport, Ship sail, Shrine respawn, Slot load)
  useEffect(() => {
    const isInitialMount = !hasMountedSyncRef.current;
    hasMountedSyncRef.current = true;
    const mapChanged = prevMapKeyRef.current !== mapIdentityKey;
    prevMapKeyRef.current = mapIdentityKey;
    const floatOutOfBounds =
      !Number.isFinite(heroFloatRef.current.x) ||
      !Number.isFinite(heroFloatRef.current.y) ||
      heroFloatRef.current.x < 0 ||
      heroFloatRef.current.y < 0 ||
      heroFloatRef.current.x >= mapCols ||
      heroFloatRef.current.y >= mapRows;
    const floatDiverged =
      Math.hypot(
        heroFloatRef.current.x - (heroPos.x + 0.5),
        heroFloatRef.current.y - (heroPos.y + 0.5)
      ) > 1.75;
    if (
      isInitialMount ||
      mapChanged ||
      floatOutOfBounds ||
      floatDiverged ||
      heroPos.x !== lastCommittedTileRef.current.x ||
      heroPos.y !== lastCommittedTileRef.current.y
    ) {
      lastCommittedTileRef.current = { x: heroPos.x, y: heroPos.y };
      heroFloatRef.current = { x: heroPos.x + 0.5, y: heroPos.y + 0.5 };
      heroVelRef.current = { vx: 0, vy: 0 };
      walkPathRef.current = [];
      walkTargetRef.current = null;
      if (isInitialMount || mapChanged || floatOutOfBounds || floatDiverged) {
        roadDustRef.current = [];
        heroWalkPhaseRef.current = 0;
        resetHeroMotionState(heroMotionRef.current, stateRef.current.heroDir);
        monsterAiMapRef.current.clear();
        resetOverworldImmersionState(immersionRef.current);
        if (mapChanged) {
          terrainChunkCacheRef.current.clear();
        }
        snapCameraNextFrameRef.current = true;
        const s = stateRef.current;
        smoothZoomRef.current = Math.max(
          MIN_OVERWORLD_ZOOM,
          Math.min(MAX_OVERWORLD_ZOOM, s.cameraZoom)
        );
        const centroid = getCellCentroid(heroPos.x, heroPos.y, TILE_PX);
        const proj = get3DCameraProjection(
          smoothZoomRef.current,
          s.viewport.width,
          s.viewport.height,
          Boolean(s.isThemedZone || s.isGauntletFloor)
        );
        const effW = s.viewport.width / proj.effZoom;
        const effH = s.viewport.height / (proj.effZoom * proj.tiltY);
        camPosRef.current = clampCameraToMapBounds(
          centroid.x - effW / 2,
          centroid.y - effH * 0.46,
          effW,
          effH,
          mapCols,
          mapRows
        );
      }
    }
  }, [heroPos.x, heroPos.y, mapIdentityKey, mapCols, mapRows]);

  // Clear steering if modal opens
  useEffect(() => {
    if (isModalOpen) {
      walkPathRef.current = [];
      walkTargetRef.current = null;
      pendingInteractionRef.current = null;
      heroVelRef.current = { vx: 0, vy: 0 };
      heroMotionRef.current.smoothVx = 0;
      heroMotionRef.current.smoothVy = 0;
      heroMotionRef.current.accelX = 0;
      heroMotionRef.current.accelY = 0;
      heroMotionRef.current.walkWeight = 0;
      heldKeysRef.current = { up: false, down: false, left: false, right: false };
      heldPadDirRef.current = { dx: 0, dy: 0 };
      isWalkingRef.current = false;
    }
  }, [isModalOpen]);

  // Track container dimensions & clamped HiDPI devicePixelRatio (max 2x for crisp, steady mobile WebView FPS)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const dpr =
        typeof window !== 'undefined'
          ? Math.min(2, Math.max(1, window.devicePixelRatio || 1))
          : 1;
      setViewport({
        width: Math.max(320, el.clientWidth),
        height: Math.max(320, el.clientHeight),
        dpr,
      });
    };
    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Latest props snapshot ref so the 60fps loop reads current data without restarting
  const stateRef = useRef({
    mapGrid,
    mapCols,
    mapRows,
    activeNodes: resolvedNodes,
    activePorts: resolvedPorts,
    isGreeceMap: resolvedIsGreece,
    isTownMap: resolvedIsTown,
    isPaleBastionRealm: resolvedIsPaleBastion,
    isAstralSpireRealm: resolvedIsAstralSpire,
    isGauntletFloor: resolvedIsGauntletFloor,
    gauntletStairsUnlocked: resolvedGauntletStairsUnlocked,
    gauntletModifierAccent,
    gauntletAmbientTint,
    isThemedZone: resolvedIsThemedZone,
    themedZoneAmbientTint,
    themedZoneAccentHex,
    hero,
    heroPos,
    setHeroPos,
    fogGrid,
    entities,
    showCollisionOverlay,
    isModalOpen,
    onTriggerCombat,
    onActivateObelisk,
    onUseShrine,
    onEnterPort,
    onEnterShop,
    heroDir,
    setHeroDir,
    timeOfDay,
    cameraZoom,
    onChangeCameraZoom,
    cameraPan,
    onChangeCameraPan,
    onOpenTaweretGuide,
    onOpenHorsemanModal,
    onOpenVanHelsingModal,
    onOpenDuelistModal,
    onEnterPortal,
    onOpenZoneQuestModal,
    shrineCooldowns,
    wanderingMerchant,
    caravanAmbush,
    onInteractTown,
    onInteractTownNpc,
    onInteractAstralSpire,
    onInteractMerchant,
    onInteractCaravanAmbush,
    stygianRift,
    strongholdMountSpeedBonusPct,
    onInteractPaleBastion,
    onInteractGatesTartarus,
    onInteractColosseum,
    onInteractStygianRift,
    onInteractSummoningPad,
    activeWeather,
    onOpenChest,
    onEnterDungeon,
    viewport,
    prefersReducedMotion,
    comfortCamera,
    calmMotion,
    perfSettings,
    remotePlayer,
    remotePlayers,
    remotePeerSummons,
    currentMapScopeId,
    currentTownScopeId,
    inBattleEntityIds,
    isMultiplayerGuest,
    onLocalFloatChange,
    activeTrainingTargetType,
    isMidwinterActive,
    activeWorldHazard,
    activeLiveEvent,
    landmarkCooldowns,
    postCombatGraceUntilMs,
    onTriggerMicroLandmark,
    onTerritorialGuardAlert,
    proximityAggroRadius,
    mapIdentityKey,
  });
  stateRef.current = {
    mapGrid,
    mapCols,
    mapRows,
    activeNodes: resolvedNodes,
    activePorts: resolvedPorts,
    isGreeceMap: resolvedIsGreece,
    isTownMap: resolvedIsTown,
    isPaleBastionRealm: resolvedIsPaleBastion,
    isAstralSpireRealm: resolvedIsAstralSpire,
    isGauntletFloor: resolvedIsGauntletFloor,
    gauntletStairsUnlocked: resolvedGauntletStairsUnlocked,
    gauntletModifierAccent,
    gauntletAmbientTint,
    isThemedZone: resolvedIsThemedZone,
    themedZoneAmbientTint,
    themedZoneAccentHex,
    hero,
    heroPos,
    setHeroPos,
    fogGrid,
    entities,
    showCollisionOverlay,
    isModalOpen,
    onTriggerCombat,
    onActivateObelisk,
    onUseShrine,
    onEnterPort,
    onEnterShop,
    heroDir,
    setHeroDir,
    timeOfDay,
    cameraZoom,
    onChangeCameraZoom,
    cameraPan,
    onChangeCameraPan,
    onOpenTaweretGuide,
    onOpenHorsemanModal,
    onOpenVanHelsingModal,
    onOpenDuelistModal,
    onEnterPortal,
    onOpenZoneQuestModal,
    shrineCooldowns,
    wanderingMerchant,
    caravanAmbush,
    onInteractTown,
    onInteractTownNpc,
    onInteractAstralSpire,
    onInteractMerchant,
    onInteractCaravanAmbush,
    stygianRift,
    strongholdMountSpeedBonusPct,
    onInteractPaleBastion,
    onInteractGatesTartarus,
    onInteractColosseum,
    onInteractStygianRift,
    onInteractSummoningPad,
    activeWeather,
    onOpenChest,
    onEnterDungeon,
    viewport,
    prefersReducedMotion,
    comfortCamera,
    calmMotion,
    perfSettings,
    remotePlayer,
    remotePlayers,
    remotePeerSummons,
    currentMapScopeId,
    currentTownScopeId,
    inBattleEntityIds,
    isMultiplayerGuest,
    onLocalFloatChange,
    activeTrainingTargetType,
    isMidwinterActive,
    activeWorldHazard,
    activeLiveEvent,
    landmarkCooldowns,
    postCombatGraceUntilMs,
    onTriggerMicroLandmark,
    onTerritorialGuardAlert,
    proximityAggroRadius,
    mapIdentityKey,
  };

  const attemptSingleTileStep = (dx: number, dy: number) => {
    const s = stateRef.current;
    if (s.isModalOpen) return;
    walkPathRef.current = [];
    walkTargetRef.current = null;
    pendingInteractionRef.current = null;

    let stepDir: Direction4 | null = null;
    if (dx < 0) stepDir = 'left';
    else if (dx > 0) stepDir = 'right';
    else if (dy < 0) stepDir = 'up';
    else if (dy > 0) stepDir = 'down';
    if (stepDir) {
      s.setHeroDir(stepDir);
      resetHeroMotionState(heroMotionRef.current, stepDir);
    }

    const nx = lastCommittedTileRef.current.x + dx;
    const ny = lastCommittedTileRef.current.y + dy;
    if (nx < 0 || ny < 0 || nx >= s.mapCols || ny >= s.mapRows) return;
    if (!s.mapGrid[ny]?.[nx]?.walkable) return;

    lastCommittedTileRef.current = { x: nx, y: ny };
    heroFloatRef.current = { x: nx + 0.5, y: ny + 0.5 };
    heroVelRef.current = { vx: 0, vy: 0 };
    soundFx.playStep();
    s.setHeroPos({ x: nx, y: ny });
  };

  if (onStepMoveRef) {
    onStepMoveRef.current = (dx, dy) => attemptSingleTileStep(dx, dy);
  }
  if (onHoldMoveRef) {
    onHoldMoveRef.current = (dx, dy) => {
      heldPadDirRef.current = { dx, dy };
      if (dx !== 0 || dy !== 0) {
        walkPathRef.current = [];
        walkTargetRef.current = null;
        pendingInteractionRef.current = null;
      }
    };
  }
  if (onGamepadInteractRef) {
    onGamepadInteractRef.current = () => {
      const s = stateRef.current;
      if (s.isModalOpen) return;
      const hx = heroFloatRef.current.x;
      const hy = heroFloatRef.current.y;
      const distTo = (wx: number, wy: number) => Math.hypot(wx + 0.5 - hx, wy + 0.5 - hy);
      const viewInfo = computeHeroViewDistanceBreakdown(s.hero);
      const interactRadius =
        s.isTownMap || s.isGauntletFloor
          ? 32
          : s.isThemedZone
            ? 3.4
            : PROXIMITY_INTERACT_RADIUS * viewInfo.multiplier;

      if (s.isTownMap || s.isThemedZone) {
        const nearTownNpc = s.activeNodes
          .filter((n) => n.kind === 'npc' && n.townNpcRole && distTo(n.x, n.y) <= interactRadius)
          .sort((a, b) => distTo(a.x, a.y) - distTo(b.x, b.y))[0];
        if (
          nearTownNpc &&
          distTo(nearTownNpc.x, nearTownNpc.y) <=
            (s.isPaleBastionRealm || s.isAstralSpireRealm ? 3.2 : 2.8)
        ) {
          soundFx.playMerchantBell();
          s.onInteractTownNpc?.(nearTownNpc);
          return;
        }
      }
      if (s.isTownMap || s.isThemedZone) {
        const nearVanHelsing = s.activeNodes.find(
          (n) => n.kind === 'npc' && n.id === 'van-helsing-quest' && distTo(n.x, n.y) <= 3.0
        );
        if (nearVanHelsing) {
          soundFx.playObelisk();
          s.onOpenVanHelsingModal?.();
          return;
        }
        const nearTaweret = s.activeNodes.find(
          (n) => n.kind === 'npc' && n.id === 'taweret-onboarding' && distTo(n.x, n.y) <= 3.0
        );
        if (nearTaweret) {
          soundFx.playObelisk();
          s.onOpenTaweretGuide?.();
          return;
        }
      }
      const nearDuelist = s.activeNodes.find(
        (n) => n.kind === 'npc' && n.duelistId && distTo(n.x, n.y) <= interactRadius
      );
      if (nearDuelist?.duelistId) {
        soundFx.playObelisk();
        s.onOpenDuelistModal?.(nearDuelist.duelistId);
        return;
      }

      const nearZoneQuest = s.activeNodes.find(
        (n) => n.kind === 'npc' && n.zoneQuestId && distTo(n.x, n.y) <= interactRadius
      );
      if (nearZoneQuest?.zoneQuestId) {
        soundFx.playObelisk();
        s.onOpenZoneQuestModal?.(nearZoneQuest.zoneQuestId);
        return;
      }

      const nearPortal = s.activeNodes
        .filter((n) => n.kind === 'portal' && distTo(n.x, n.y) <= interactRadius)
        .sort((a, b) => distTo(a.x, a.y) - distTo(b.x, b.y))[0];
      if (
        nearPortal &&
        (!(s.isTownMap || s.isGauntletFloor || s.isThemedZone) || distTo(nearPortal.x, nearPortal.y) <= 3.0)
      ) {
        soundFx.playObelisk();
        s.onEnterPortal?.(nearPortal);
        return;
      }

      const nearShop = s.activeNodes.find(
        (n) => n.kind === 'spell_shop' && distTo(n.x, n.y) <= interactRadius
      );
      if (nearShop) {
        soundFx.playObelisk();
        s.onEnterShop(nearShop.biome);
        return;
      }

      const nearChest = s.activeNodes.find(
        (n) =>
          n.kind === 'chest' &&
          !(s.hero.openedChestIds ?? []).includes(n.id) &&
          distTo(n.x, n.y) <= interactRadius
      );
      if (nearChest) {
        soundFx.playObelisk();
        s.onOpenChest?.(nearChest.id, nearChest.label, nearChest.biome);
        return;
      }

      if (
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.wanderingMerchant &&
        Date.now() < s.wanderingMerchant.expiresAt &&
        distTo(s.wanderingMerchant.x, s.wanderingMerchant.y) <= interactRadius
      ) {
        soundFx.playMerchantBell();
        s.onInteractMerchant?.();
        return;
      }

      if (
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.caravanAmbush &&
        !s.caravanAmbush.completed &&
        Date.now() < s.caravanAmbush.expiresAt &&
        distTo(s.caravanAmbush.x, s.caravanAmbush.y) <= interactRadius
      ) {
        soundFx.playEncounter();
        s.onInteractCaravanAmbush?.();
        return;
      }

      const nearShrine = s.activeNodes.find(
        (n) => n.kind === 'shrine' && distTo(n.x, n.y) <= interactRadius
      );
      if (nearShrine) {
        soundFx.playObelisk();
        s.onUseShrine(nearShrine.id, nearShrine.label);
        return;
      }

      const nearObelisk = s.activeNodes.find(
        (n) => n.kind === 'obelisk' && distTo(n.x, n.y) <= interactRadius
      );
      if (nearObelisk) {
        soundFx.playObelisk();
        s.onActivateObelisk(nearObelisk.id, nearObelisk.x, nearObelisk.y, nearObelisk.label);
        return;
      }

      const nearSummoningPad = s.activeNodes.find(
        (n) => n.kind === 'summoning_pad' && distTo(n.x, n.y) <= interactRadius
      );
      if (nearSummoningPad) {
        soundFx.playObelisk();
        const padZoneId = nearSummoningPad.id.replace(/^zone-pad-/, '');
        s.onInteractSummoningPad?.(padZoneId, nearSummoningPad.label);
        return;
      }

      if (!s.isTownMap && !s.isGauntletFloor && !s.isThemedZone) {
        let bestSpecial: { tile: TileType; x: number; y: number; d: number } | null = null;
        const r = Math.ceil(interactRadius);
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const cx = s.heroPos.x + dx;
            const cy = s.heroPos.y + dy;
            const c = s.mapGrid[cy]?.[cx];
            if (!c) continue;
            const d = distTo(cx, cy);
            if (d > interactRadius) continue;
            if (
              c.tile === 'astral_spire' ||
              c.tile === 'pale_bastion' ||
              c.tile === 'gates_tartarus' ||
              c.tile === 'colosseum' ||
              c.tile === 'town'
            ) {
              if (!bestSpecial || d < bestSpecial.d) {
                bestSpecial = { tile: c.tile, x: cx, y: cy, d };
              }
            }
          }
        }
        if (bestSpecial?.tile === 'astral_spire' && s.hero.tier >= 10) {
          soundFx.playGauntletAscent();
          s.onInteractAstralSpire?.();
          return;
        }
        if (bestSpecial?.tile === 'pale_bastion' && s.hero.tier >= 10) {
          soundFx.playObelisk();
          s.onInteractPaleBastion?.();
          return;
        }
        if (bestSpecial?.tile === 'gates_tartarus' && s.hero.tier >= 10) {
          soundFx.playBossFloorHorn();
          s.onInteractGatesTartarus?.();
          return;
        }
        if (bestSpecial?.tile === 'colosseum') {
          const col =
            EUROPEAN_COLOSSEUMS.find(
              (a) => Math.abs(a.x - bestSpecial.x) <= 1 && Math.abs(a.y - bestSpecial.y) <= 1
            ) ?? EUROPEAN_COLOSSEUMS[0];
          soundFx.playColosseumGong();
          s.onInteractColosseum?.(col.id);
          return;
        }
        if (bestSpecial?.tile === 'town') {
          const safeTown = getSafeTownAt(bestSpecial.x, bestSpecial.y, s.isGreeceMap ? 'ancient_greece' : 'world');
          if (safeTown) {
            soundFx.playObelisk();
            s.onInteractTown?.(safeTown.id);
            return;
          }
        }
      }

      if (
        s.hero.tier >= 10 &&
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.stygianRift &&
        !s.stygianRift.completed &&
        Date.now() < s.stygianRift.expiresAt &&
        distTo(s.stygianRift.x, s.stygianRift.y) <= interactRadius
      ) {
        soundFx.playStygianRiftHum();
        s.onInteractStygianRift?.();
        return;
      }

      const nearPort = s.activePorts.find((p) => distTo(p.x, p.y) <= interactRadius);
      if (nearPort) {
        soundFx.playObelisk();
        s.onEnterPort(nearPort);
        return;
      }

      let nearestDungeonCell: { x: number; y: number; biome: BiomeId; tile: TileType; d: number } | null = null;
      if (!s.isThemedZone && !s.isGauntletFloor && !s.isTownMap && !s.isPaleBastionRealm && !s.isAstralSpireRealm) {
        const dr = Math.ceil(interactRadius);
        for (let dy = -dr; dy <= dr; dy++) {
          for (let dx = -dr; dx <= dr; dx++) {
            const cx = s.heroPos.x + dx;
            const cy = s.heroPos.y + dy;
            const c = s.mapGrid[cy]?.[cx];
            if (!c) continue;
            if (!isDungeonEntranceTile(c.tile, c.biome)) continue;
            const dNode = s.activeNodes.find(
              (n) => n.kind === 'portal' && n.x === cx && n.y === cy && Boolean(n.dungeonId)
            );
            if (!findDungeonAt(cx, cy, c.biome, c.tile, dNode?.dungeonId)) continue;
            const d = distTo(cx, cy);
            if (d <= interactRadius && (!nearestDungeonCell || d < nearestDungeonCell.d)) {
              nearestDungeonCell = { x: cx, y: cy, biome: c.biome, tile: c.tile, d };
            }
          }
        }
      }
      if (nearestDungeonCell) {
        soundFx.playObelisk();
        s.onEnterDungeon?.(
          nearestDungeonCell.x,
          nearestDungeonCell.y,
          nearestDungeonCell.biome,
          nearestDungeonCell.tile
        );
        return;
      }

      const getMobLivePos = (ent: RoamingEntity) => {
        const rt = monsterAiMapRef.current.get(ent.id);
        return rt
          ? { tx: Math.floor(rt.fx), ty: Math.floor(rt.fy) }
          : { tx: ent.x, ty: ent.y };
      };
      const nearestMob = s.entities
        .filter((ent) => {
          if (ent.defeated) return false;
          if (s.inBattleEntityIds?.includes(ent.id)) return false;
          const pos = getMobLivePos(ent);
          if ((s.fogGrid[pos.ty]?.[pos.tx] ?? 0) === 0) return false;
          return distTo(pos.tx, pos.ty) <= interactRadius;
        })
        .sort((a, b) => {
          const pa = getMobLivePos(a);
          const pb = getMobLivePos(b);
          return distTo(pa.tx, pa.ty) - distTo(pb.tx, pb.ty);
        })[0];

      if (nearestMob) {
        const pos = getMobLivePos(nearestMob);
        walkPathRef.current = [];
        walkTargetRef.current = null;
        heroVelRef.current = { vx: 0, vy: 0 };
        soundFx.playEncounter();
        rallyNearbyMonstersOnAttack(
          monsterAiMapRef.current,
          s.entities,
          nearestMob,
          heroFloatRef.current.x,
          heroFloatRef.current.y,
          s.mapGrid,
          Date.now(),
          undefined,
          {
            isInstancedZone: Boolean(
              s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
            ),
          }
        );
        const nearestRt = monsterAiMapRef.current.get(nearestMob.id);
        const combatInitiative = evaluateCombatInitiative(
          nearestMob,
          nearestRt,
          heroFloatRef.current.x,
          heroFloatRef.current.y,
          s.heroDir,
          false
        );
        const liveNearestMob: RoamingEntity = { ...nearestMob, x: pos.tx, y: pos.ty };
        const skipAudit = Boolean(
          s.isGauntletFloor ||
            s.isThemedZone ||
            nearestMob.isAmbushSpawn ||
            nearestMob.isWorldEvent
        );
        const audited = skipAudit
          ? liveNearestMob
          : auditEntityAtCoordinate(
              liveNearestMob,
              s.mapGrid,
              s.hero.tier,
              s.heroPos,
              s.hero.level,
              s.timeOfDay,
              { isAscended: Boolean(getEffectiveAscensionId(s.hero)) }
            );
        const primaryCombatEnt: RoamingEntity = {
          ...audited,
          packId: nearestMob.packId,
          combatInitiative,
          combatEngagementSource: 'player_attack',
          isWorldEvent: nearestMob.isWorldEvent,
          worldEventId: nearestMob.worldEventId,
          isRoamingChampion: nearestMob.isRoamingChampion,
          isAmbushSpawn: nearestMob.isAmbushSpawn,
          bonusLootMult: nearestMob.bonusLootMult,
        };
        const nearbyAdds = collectNearbyOverworldCombatAdds({
          primaryEntity: primaryCombatEnt,
          entities: s.entities,
          mapGrid: s.mapGrid,
          heroPos: lastCommittedTileRef.current,
          heroFloatPos: heroFloatRef.current,
          monsterAiMap: monsterAiMapRef.current,
          inBattleEntityIds: s.inBattleEntityIds ?? [],
          aggroRadius: s.proximityAggroRadius,
          isInstancedZone: Boolean(
            s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
          ),
          isTownMap: s.isTownMap,
          heroTier: s.hero.tier,
          heroLevel: s.hero.level,
        });
        s.onTriggerCombat(primaryCombatEnt, nearbyAdds);
      }
    };
  }

  // Lightweight 8-directional A* pathfinder with strict corner-cutting prevention
  const computeAStarPath = (
    start: { x: number; y: number },
    goal: { x: number; y: number }
  ): { x: number; y: number }[] => {
    const s = stateRef.current;
    return findOverworldAStarPath({
      mapGrid: s.mapGrid,
      fogGrid: s.fogGrid,
      start,
      goal,
      requireExplored: !s.isTownMap,
      pad: 20,
      maxExpansions: 2800,
    });
  };

  const flushedDuringStepRef = useRef(false);

  const flushMovementInputs = () => {
    flushedDuringStepRef.current = true;
    heldKeysRef.current = { up: false, down: false, left: false, right: false };
    heldPadDirRef.current = { dx: 0, dy: 0 };
    heroVelRef.current = { vx: 0, vy: 0 };
    heroMotionRef.current.smoothVx = 0;
    heroMotionRef.current.smoothVy = 0;
    heroMotionRef.current.accelX = 0;
    heroMotionRef.current.accelY = 0;
    heroMotionRef.current.walkWeight = 0;
    walkPathRef.current = [];
    walkTargetRef.current = null;
    pendingInteractionRef.current = null;
    isWalkingRef.current = false;
  };

  useEffect(() => {
    flushMovementInputs();
  }, [isModalOpen, mapIdentityKey]);

  // Held-key continuous keyboard steering
  useEffect(() => {
    const mapKey = (key: string): keyof typeof heldKeysRef.current | null => {
      if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'up';
      if (key === 'ArrowDown' || key === 's' || key === 'S') return 'down';
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
      if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.isModalOpen) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const dirKey = mapKey(e.key);
      if (!dirKey) return;
      e.preventDefault();
      heldKeysRef.current[dirKey] = true;
      walkPathRef.current = [];
      walkTargetRef.current = null;
      pendingInteractionRef.current = null;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dirKey = mapKey(e.key);
      if (!dirKey) return;
      heldKeysRef.current[dirKey] = false;
    };

    const onBlurOrHide = () => {
      flushMovementInputs();
    };

    const unsubscribeFlush = subscribeInputFlush(flushMovementInputs);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      unsubscribeFlush();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, []);

  // Unified 60fps Sub-Pixel Movement + Smooth Corner Sliding + Z-Sorted Canvas Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    // Decoupled mutable engine state refs (zero React re-renders during 60fps animation/movement)
    const liveDirRef = { current: stateRef.current.heroDir };
    const heroHorizontalFacingRef: { current: FacingDirection } = {
      current: stateRef.current.heroDir === 'left' ? -1 : 1,
    };
    let lastObservedPropDir: Direction4 = stateRef.current.heroDir;
    let lastDirSyncMs = 0;
    let forceModalRepaint = false;
    let lastObservedHeroSkin = stateRef.current.hero.equippedSpriteSkin;
    let lastObservedHeroCrown = stateRef.current.hero.equippedCrownAccessory;
    let lastObservedHeroDruidForm = stateRef.current.hero.druidForm;
    let lastObservedHeroSpec = stateRef.current.hero.equippedSpecialisationId;
    let lastObservedHeroAsc = getEffectiveAscensionId(stateRef.current.hero);
    let lastObservedSpriteRev = SpriteManager.getRevision();
    let cachedHeroRef: HeroBuildState | null = null;
    let cachedViewInfo = computeHeroViewDistanceBreakdown(stateRef.current.hero);
    let cachedHeroVisualKey: SpriteKey = SpriteManager.resolveVisualKey(
      stateRef.current.hero
    ) as SpriteKey;
    let cachedHeroAscId = getEffectiveAscensionId(stateRef.current.hero);

    const syncHeroDerivedCache = (heroObj: HeroBuildState) => {
      const rev = SpriteManager.getRevision();
      if (cachedHeroRef === heroObj && lastObservedSpriteRev === rev) return;
      cachedHeroRef = heroObj;
      lastObservedSpriteRev = rev;
      cachedViewInfo = computeHeroViewDistanceBreakdown(heroObj);
      cachedHeroVisualKey = SpriteManager.resolveVisualKey(heroObj) as SpriteKey;
      cachedHeroAscId = getEffectiveAscensionId(heroObj);
    };

    const unsubSpriteInvalidation = SpriteManager.subscribeInvalidation(() => {
      cachedHeroRef = null;
      forceModalRepaint = true;
    });

    const unsubHdEnvLoad = subscribeHdEnvLoad(() => {
      terrainChunkCacheRef.current.clear();
      forceModalRepaint = true;
    });

    const canOccupy = (
      fx: number,
      fy: number,
      grid: MapTileCell[][],
      cols: number,
      rows: number
    ): boolean => {
      const r = HERO_COLLISION_RADIUS;
      const samples = [
        [fx - r, fy - r],
        [fx + r, fy - r],
        [fx - r, fy + r],
        [fx + r, fy + r],
      ];
      for (const [sx, sy] of samples) {
        const tx = Math.floor(sx);
        const ty = Math.floor(sy);
        if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return false;
        if (!grid[ty]?.[tx]?.walkable) return false;
      }
      return true;
    };

    const stepPhysics = (dt: number, nowMs: number) => {
      const s = stateRef.current;
      flushedDuringStepRef.current = false;
      if (s.isModalOpen) {
        isWalkingRef.current = false;
        return;
      }

      const k = heldKeysRef.current;
      const pad = heldPadDirRef.current;
      let gpMoveX = 0;
      let gpMoveY = 0;
      const activePads =
        typeof document !== 'undefined' && (document.hidden || !document.hasFocus())
          ? []
          : getActiveGamepads();

      if (activePads.length > 0) {
        const gp = activePads[0];
        const lStick = readStickVector(gp, 0, 1, 0.35);
        const dpadX =
          (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_RIGHT) ? 1 : 0) -
          (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_LEFT) ? 1 : 0);
        const dpadY =
          (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_DOWN) ? 1 : 0) -
          (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_UP) ? 1 : 0);
        gpMoveX = Math.abs(lStick.dx) > 0.05 ? lStick.dx : dpadX;
        gpMoveY = Math.abs(lStick.dy) > 0.05 ? lStick.dy : dpadY;
        if (Math.hypot(gpMoveX, gpMoveY) > 0.05) {
          walkPathRef.current = [];
          walkTargetRef.current = null;
          pendingInteractionRef.current = null;
        }
      }

      const camTiltY = Boolean(s.isThemedZone || s.isGauntletFloor) ? 0.84 : 0.88;
      const analogPadDx = pad.dx;
      const analogPadDy = pad.dy !== 0 ? pad.dy / camTiltY : 0;
      const digitalX = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const digitalY = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      let inputX = digitalX + analogPadDx + gpMoveX;
      let inputY = digitalY + analogPadDy + gpMoveY;
      const rawInputMag = Math.hypot(inputX, inputY);
      const isAnalogStickInput =
        digitalX === 0 &&
        digitalY === 0 &&
        (Math.abs(pad.dx) > 0.01 ||
          Math.abs(pad.dy) > 0.01 ||
          Math.abs(gpMoveX) > 0.01 ||
          Math.abs(gpMoveY) > 0.01);

      if (rawInputMag > 0.01) {
        // Any directional button / key / pad immediately cancels click-to-move
        walkPathRef.current = [];
        walkTargetRef.current = null;
        pendingInteractionRef.current = null;
      }

      // Check active auto-approach interaction (enemy, shrine, chest, landmark, NPC)
      const pending = pendingInteractionRef.current;
      if (inputX === 0 && inputY === 0 && pending) {
        let targetFx = pending.tx + 0.5;
        let targetFy = pending.ty + 0.5;
        let targetStillValid = true;

        if (pending.kind === 'entity' && pending.entityId) {
          const liveEnt = s.entities.find((e) => e.id === pending.entityId && !e.defeated);
          if (!liveEnt || s.inBattleEntityIds?.includes(liveEnt.id)) {
            targetStillValid = false;
          } else {
            const rt = monsterAiMapRef.current.get(liveEnt.id);
            targetFx = rt ? rt.fx : liveEnt.x + 0.5;
            targetFy = rt ? rt.fy : liveEnt.y + 0.5;
            const liveTx = Math.floor(targetFx);
            const liveTy = Math.floor(targetFy);
            if (
              (liveTx !== pending.tx || liveTy !== pending.ty) &&
              nowMs - pending.lastRepathMs > 280
            ) {
              pending.tx = liveTx;
              pending.ty = liveTy;
              pending.lastRepathMs = nowMs;
              const updatedPath = computeAStarPath(
                { x: Math.floor(heroFloatRef.current.x), y: Math.floor(heroFloatRef.current.y) },
                { x: liveTx, y: liveTy }
              );
              walkPathRef.current = updatedPath;
              walkTargetRef.current = { x: liveTx, y: liveTy };
            }
          }
        }

        if (!targetStillValid) {
          pendingInteractionRef.current = null;
          walkPathRef.current = [];
          walkTargetRef.current = null;
        } else {
          const distToTarget = Math.hypot(
            targetFx - heroFloatRef.current.x,
            targetFy - heroFloatRef.current.y
          );
          if (distToTarget <= pending.triggerRange) {
            pendingInteractionRef.current = null;
            walkPathRef.current = [];
            walkTargetRef.current = null;
            heroVelRef.current = { vx: 0, vy: 0 };
            pending.trigger();
            return;
          }
        }
      }

      // Smooth A* waypoint steering when click/tap-to-move is active
      if (inputX === 0 && inputY === 0 && walkPathRef.current.length > 0) {
        while (walkPathRef.current.length > 0) {
          const nextWp = walkPathRef.current[0];
          const targetX = nextWp.x + 0.5;
          const targetY = nextWp.y + 0.5;
          const dx = targetX - heroFloatRef.current.x;
          const dy = targetY - heroFloatRef.current.y;
          const dist = Math.hypot(dx, dy);
          const arrivalThresh = walkPathRef.current.length > 1 ? 0.24 : 0.14;
          if (dist < arrivalThresh) {
            walkPathRef.current.shift();
            if (walkPathRef.current.length === 0) {
              walkTargetRef.current = null;
              if (pendingInteractionRef.current) {
                const p = pendingInteractionRef.current;
                const dRem = Math.hypot(
                  p.tx + 0.5 - heroFloatRef.current.x,
                  p.ty + 0.5 - heroFloatRef.current.y
                );
                if (dRem <= Math.max(2.15, p.triggerRange + 0.5)) {
                  pendingInteractionRef.current = null;
                  heroVelRef.current = { vx: 0, vy: 0 };
                  p.trigger();
                  return;
                }
                pendingInteractionRef.current = null;
              }
            }
          } else {
            inputX = dx / dist;
            inputY = dy / dist;
            break;
          }
        }
      }

      const currentHeroTile =
        s.mapGrid[Math.floor(heroFloatRef.current.y)]?.[Math.floor(heroFloatRef.current.x)];
      const heroOnRoad =
        currentHeroTile?.tile === 'road' || currentHeroTile?.tile === 'forum';
      const terrainProfile = getTerrainTravelProfile(
        currentHeroTile,
        s.activeWorldHazard && nowMs < s.activeWorldHazard.expiresAtMs ? s.activeWorldHazard : null
      );

      const len = Math.hypot(inputX, inputY);
      if (len > 0.001) {
        const throttle = isAnalogStickInput ? Math.max(0.28, Math.min(1, len)) : 1;
        inputX /= len;
        inputY /= len;

        const shrineSpeedMult =
          getActiveShrineRemainingSec(s.hero.activeShrineBuffs, 'wayfarer') > 0 ? 1.15 : 1;
        const stablesMult = 1 + (s.strongholdMountSpeedBonusPct ?? 0) / 100;
        const roadStrideMult = terrainProfile.speedMult;
        const maxSpeed =
          HERO_MAX_SPEED_TILES_PER_SEC * throttle * shrineSpeedMult * stablesMult * roadStrideMult;
        const targetVx = inputX * maxSpeed;
        const targetVy = inputY * maxSpeed;
        const blend = 1 - Math.exp(-HERO_ACCEL * dt);
        heroVelRef.current.vx += (targetVx - heroVelRef.current.vx) * blend;
        heroVelRef.current.vy += (targetVy - heroVelRef.current.vy) * blend;
      } else {
        const decay = Math.exp(-HERO_FRICTION * dt);
        heroVelRef.current.vx *= decay;
        heroVelRef.current.vy *= decay;
        if (Math.hypot(heroVelRef.current.vx, heroVelRef.current.vy) < 0.04) {
          heroVelRef.current.vx = 0;
          heroVelRef.current.vy = 0;
        }
      }

      const speed = Math.hypot(heroVelRef.current.vx, heroVelRef.current.vy);
      const motionState = stepHeroMotionState(heroMotionRef.current, {
        inputX,
        inputY,
        inputMag: len,
        vx: heroVelRef.current.vx,
        vy: heroVelRef.current.vy,
        dt,
        strideRate: heroOnRoad ? 4.8 : 4.3,
        refSpeed: Math.max(0.8, HERO_MAX_SPEED_TILES_PER_SEC * 0.45),
        reducedMotion: s.calmMotion,
      });

      const cosFacing = Math.cos(motionState.facingAngle);
      if (cosFacing < -0.22) {
        heroHorizontalFacingRef.current = -1;
      } else if (cosFacing > 0.22) {
        heroHorizontalFacingRef.current = 1;
      }

      const nextDir = motionState.activeDir4;
      liveDirRef.current = nextDir;
      if (nextDir !== s.heroDir && nowMs - lastDirSyncMs >= 110) {
        lastDirSyncMs = nowMs;
        s.setHeroDir(nextDir);
      }

      isWalkingRef.current = speed > 0.2;
      heroWalkPhaseRef.current = motionState.walkPhase;

      // Subtle braking dust puffs on sharp stops
      if (
        motionState.sharpStopDustTrigger &&
        !s.prefersReducedMotion &&
        s.perfSettings.vfxQuality !== 'minimal'
      ) {
        const stopWorld = getContinuousWorldPos(
          heroFloatRef.current.x,
          heroFloatRef.current.y,
          TILE_PX
        );
        const puffs = roadDustRef.current;
        for (let i = 0; i < 3; i++) {
          const jitterX = (Math.random() - 0.5) * 6;
          puffs.push({
            wx: stopWorld.x + jitterX,
            wy: stopWorld.y + 5.5 + (Math.random() - 0.5) * 2,
            vx: Math.cos(motionState.facingAngle) * (6 + Math.random() * 6) + (Math.random() - 0.5) * 4,
            vy: -(4 + Math.random() * 5),
            age: 0,
            maxAge: 0.28 + Math.random() * 0.12,
            size: i === 0 ? 2 : 1.5,
            color: heroOnRoad ? '#DEC19B' : '#94A3B8',
          });
        }
        if (puffs.length > 26) {
          puffs.splice(0, puffs.length - 26);
        }
      }

      if (speed > 0.001) {
        let fx = heroFloatRef.current.x;
        let fy = heroFloatRef.current.y;
        const stepX = heroVelRef.current.vx * dt;
        const stepY = heroVelRef.current.vy * dt;

        // Axis-separated movement with smooth corner sliding
        if (Math.abs(stepX) > 1e-5) {
          if (canOccupy(fx + stepX, fy, s.mapGrid, s.mapCols, s.mapRows)) {
            fx += stepX;
          } else {
            const slideAmt = Math.min(0.14, Math.abs(stepX) * 0.9);
            if (canOccupy(fx + stepX, fy + slideAmt, s.mapGrid, s.mapCols, s.mapRows)) {
              fx += stepX * 0.65;
              fy += slideAmt;
            } else if (canOccupy(fx + stepX, fy - slideAmt, s.mapGrid, s.mapCols, s.mapRows)) {
              fx += stepX * 0.65;
              fy -= slideAmt;
            } else {
              heroVelRef.current.vx = 0;
            }
          }
        }

        if (Math.abs(stepY) > 1e-5) {
          if (canOccupy(fx, fy + stepY, s.mapGrid, s.mapCols, s.mapRows)) {
            fy += stepY;
          } else {
            const slideAmt = Math.min(0.14, Math.abs(stepY) * 0.9);
            if (canOccupy(fx + slideAmt, fy + stepY, s.mapGrid, s.mapCols, s.mapRows)) {
              fx += slideAmt;
              fy += stepY * 0.65;
            } else if (canOccupy(fx - slideAmt, fy + stepY, s.mapGrid, s.mapCols, s.mapRows)) {
              fx -= slideAmt;
              fy += stepY * 0.65;
            } else {
              heroVelRef.current.vy = 0;
            }
          }
        }

        heroFloatRef.current = { x: fx, y: fy };

        const stepIntervalMs = heroOnRoad ? 275 : 320;
        if (nowMs - stepSoundLastMsRef.current > stepIntervalMs) {
          stepSoundLastMsRef.current = nowMs;
          soundFx.playStep();
        }

        // Subtle Road Stride dust/pebble puffs behind hero boots while moving along paths
        if (
          heroOnRoad &&
          speed > 0.35 &&
          !s.prefersReducedMotion &&
          s.perfSettings.vfxQuality !== 'minimal' &&
          nowMs - roadDustLastMsRef.current > 130
        ) {
          roadDustLastMsRef.current = nowMs;
          const hWorld = getContinuousWorldPos(fx, fy, TILE_PX);
          const normVx = heroVelRef.current.vx / speed;
          const normVy = heroVelRef.current.vy / speed;
          const style = currentHeroTile?.roadStyle;
          const dustPalette =
            style === 'cobblestone'
              ? ['#CBD5E1', '#94A3B8']
              : style === 'weathered_stone'
                ? ['#B8C7D6', '#8B9EB0']
                : style === 'sand_trail'
                  ? ['#F2D29B', '#D4A563']
                  : style === 'wood_bridge'
                    ? ['#D9B084', '#A87B50']
                    : ['#DEC19B', '#B89568'];

          const puffs = roadDustRef.current;
          for (let i = 0; i < 2; i++) {
            const jitter = (Math.random() - 0.5) * 4;
            puffs.push({
              wx: hWorld.x - normVx * 4.5 + jitter,
              wy: hWorld.y + 5.5 - normVy * 3.5 + (Math.random() - 0.5) * 2,
              vx: -normVx * (4 + Math.random() * 4) + (Math.random() - 0.5) * 3,
              vy: -(6 + Math.random() * 6),
              age: 0,
              maxAge: 0.34 + Math.random() * 0.14,
              size: i === 0 ? 2 : 1.5,
              color: dustPalette[i % dustPalette.length],
            });
          }
          if (puffs.length > 26) {
            puffs.splice(0, puffs.length - 26);
          }
        }

        const newTx = Math.max(0, Math.min(s.mapCols - 1, Math.floor(fx)));
        const newTy = Math.max(0, Math.min(s.mapRows - 1, Math.floor(fy)));
        if (
          newTx !== lastCommittedTileRef.current.x ||
          newTy !== lastCommittedTileRef.current.y
        ) {
          lastCommittedTileRef.current = { x: newTx, y: newTy };
          s.setHeroPos({ x: newTx, y: newTy });
          if (!s.isTownMap && !s.isGauntletFloor && !s.isThemedZone && !s.isMultiplayerGuest) {
            const steppedCell = s.mapGrid[newTy]?.[newTx];
            if (steppedCell) {
              const steppedLm = getClusteredLandmarkAt(steppedCell, s.mapGrid);
              if (steppedLm && steppedLm.interactive) {
                const cdUntil = s.landmarkCooldowns?.[steppedLm.tileKey] ?? 0;
                if (nowMs >= cdUntil) {
                  const alerted = alertNearbyTerritorialGuards(
                    monsterAiMapRef.current,
                    newTx,
                    newTy,
                    nowMs
                  );
                  if (alerted > 0) {
                    s.onTerritorialGuardAlert?.(alerted);
                  }
                }
              }
            }
          }
        }
      }

      // If a synchronous dynamic event or modal flushed movement inputs during onHeroStep, halt immediately before AI contact
      if (flushedDuringStepRef.current || stateRef.current.isModalOpen) {
        isWalkingRef.current = false;
        return;
      }

      // Step living overworld monster AI (patrols, awareness ?/!, pursuit/leash, level-gap flee, guards)
      if (!s.isTownMap && !s.isMultiplayerGuest && s.entities.length > 0) {
        const aiStep = stepOverworldMonsterAI({
          aiMap: monsterAiMapRef.current,
          entities: s.entities,
          activeNodes: s.activeNodes,
          mapGrid: s.mapGrid,
          fogGrid: s.fogGrid,
          heroFx: heroFloatRef.current.x,
          heroFy: heroFloatRef.current.y,
          heroDir: liveDirRef.current,
          heroLevel: s.hero.level,
          heroTier: s.hero.tier,
          inBattleEntityIds: s.inBattleEntityIds ?? [],
          isModalOpen: s.isModalOpen,
          isTownMap: s.isTownMap,
          isInstancedZone: Boolean(
            s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
          ),
          isMultiplayerGuest: Boolean(s.isMultiplayerGuest),
          postCombatGraceUntilMs: s.postCombatGraceUntilMs ?? 0,
          nowMs,
          dt,
        });
        if (aiStep.aggroPopped) {
          soundFx.playUiConfirm();
        }
        if (aiStep.contactTrigger && !s.isModalOpen) {
          walkPathRef.current = [];
          walkTargetRef.current = null;
          pendingInteractionRef.current = null;
          heroVelRef.current = { vx: 0, vy: 0 };
          soundFx.playEncounter();
          const rawEnt = aiStep.contactTrigger.entity;
          const contactRt = monsterAiMapRef.current.get(rawEnt.id);
          const liveContactEnt: RoamingEntity = contactRt
            ? { ...rawEnt, x: Math.floor(contactRt.fx), y: Math.floor(contactRt.fy) }
            : rawEnt;
          const audited =
            s.isGauntletFloor || s.isThemedZone || rawEnt.isAmbushSpawn || rawEnt.isWorldEvent
              ? liveContactEnt
              : auditEntityAtCoordinate(
                liveContactEnt,
                s.mapGrid,
                s.hero.tier,
                { x: lastCommittedTileRef.current.x, y: lastCommittedTileRef.current.y },
                s.hero.level,
                s.timeOfDay,
                { isAscended: Boolean(getEffectiveAscensionId(s.hero)) }
              );
          const primaryCombatEnt: RoamingEntity = {
            ...audited,
            packId: rawEnt.packId,
            combatInitiative: aiStep.contactTrigger.initiative,
            combatEngagementSource: 'enemy_rush',
            isWorldEvent: rawEnt.isWorldEvent,
            worldEventId: rawEnt.worldEventId,
            isRoamingChampion: rawEnt.isRoamingChampion,
            isAmbushSpawn: rawEnt.isAmbushSpawn,
            bonusLootMult: rawEnt.bonusLootMult,
          };
          const nearbyAdds = collectNearbyOverworldCombatAdds({
            primaryEntity: primaryCombatEnt,
            entities: s.entities,
            mapGrid: s.mapGrid,
            heroPos: lastCommittedTileRef.current,
            heroFloatPos: heroFloatRef.current,
            monsterAiMap: monsterAiMapRef.current,
            inBattleEntityIds: s.inBattleEntityIds ?? [],
            aggroRadius: s.proximityAggroRadius,
            isInstancedZone: Boolean(
              s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
            ),
            isTownMap: s.isTownMap,
            heroTier: s.hero.tier,
            heroLevel: s.hero.level,
          });
          s.onTriggerCombat(primaryCombatEnt, nearbyAdds);
        }
      }

      if (s.onLocalFloatChange) {
        const curFx = heroFloatRef.current.x;
        const curFy = heroFloatRef.current.y;
        const lastEmit = lastFloatEmitRef.current;
        const activeDir = liveDirRef.current;
        const moved =
          lastEmit.ms === 0 ||
          Math.abs(curFx - lastEmit.fx) > 0.008 ||
          Math.abs(curFy - lastEmit.fy) > 0.008 ||
          activeDir !== lastEmit.dir;
        // Throttle float coordinate callbacks to ~12Hz so React/networking never stalls 60fps
        if (moved && (lastEmit.ms === 0 || nowMs - lastEmit.ms >= 85)) {
          lastFloatEmitRef.current = { ms: nowMs, fx: curFx, fy: curFy, dir: activeDir };
          s.onLocalFloatChange(curFx, curFy, activeDir);
        }
      }
    };

    const renderScene = (nowMs: number, dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = stateRef.current;
      // Defensive guard: if heroFloatRef ever drifts out of map bounds (e.g. world->zone transition race), snap back to valid heroPos
      if (
        !Number.isFinite(heroFloatRef.current.x) ||
        !Number.isFinite(heroFloatRef.current.y) ||
        heroFloatRef.current.x < 0 ||
        heroFloatRef.current.y < 0 ||
        heroFloatRef.current.x >= s.mapCols ||
        heroFloatRef.current.y >= s.mapRows
      ) {
        const safeX = Math.max(0, Math.min(s.mapCols - 1, s.heroPos.x)) + 0.5;
        const safeY = Math.max(0, Math.min(s.mapRows - 1, s.heroPos.y)) + 0.5;
        heroFloatRef.current = { x: safeX, y: safeY };
        lastCommittedTileRef.current = { x: Math.floor(safeX), y: Math.floor(safeY) };
      }

      const targetZoom = Math.max(MIN_OVERWORLD_ZOOM, Math.min(MAX_OVERWORLD_ZOOM, s.cameraZoom));
      const zoomLerp = snapCameraNextFrameRef.current
        ? 1
        : 1 - Math.exp(-(s.comfortCamera ? 8.5 : 12.0) * Math.max(0.001, dt));
      smoothZoomRef.current += (targetZoom - smoothZoomRef.current) * zoomLerp;
      if (Math.abs(targetZoom - smoothZoomRef.current) < 0.002) {
        smoothZoomRef.current = targetZoom;
      }

      const { effZoom, tiltY, uprightScaleY } = get3DCameraProjection(
        smoothZoomRef.current,
        s.viewport.width,
        s.viewport.height,
        Boolean(s.isThemedZone || s.isGauntletFloor)
      );
      const effW = s.viewport.width / effZoom;
      const effH = s.viewport.height / (effZoom * tiltY);

      const heroWorld = getContinuousWorldPos(
        heroFloatRef.current.x,
        heroFloatRef.current.y,
        TILE_PX
      );
      // Lock camera smoothly onto the player with exponential damping + soft deadzone
      const clampedTarget = clampCameraToMapBounds(
        heroWorld.x - effW / 2,
        heroWorld.y - effH * 0.46,
        effW,
        effH,
        s.mapCols,
        s.mapRows
      );
      if (snapCameraNextFrameRef.current) {
        camPosRef.current.x = clampedTarget.x;
        camPosRef.current.y = clampedTarget.y;
        snapCameraNextFrameRef.current = false;
      } else {
        const camDx = clampedTarget.x - camPosRef.current.x;
        const camDy = clampedTarget.y - camPosRef.current.y;
        const camDist = Math.hypot(camDx, camDy);
        const deadzonePx = s.comfortCamera ? 6.5 : 1.5;
        if (camDist > deadzonePx) {
          const pullRatio = (camDist - deadzonePx) / camDist;
          const goalX = camPosRef.current.x + camDx * pullRatio;
          const goalY = camPosRef.current.y + camDy * pullRatio;
          const camLambda = s.comfortCamera ? 6.4 : s.prefersReducedMotion ? 7.8 : 10.2;
          const camLerp = 1 - Math.exp(-camLambda * Math.max(0.001, dt));
          const nextCam = clampCameraToMapBounds(
            camPosRef.current.x + (goalX - camPosRef.current.x) * camLerp,
            camPosRef.current.y + (goalY - camPosRef.current.y) * camLerp,
            effW,
            effH,
            s.mapCols,
            s.mapRows
          );
          camPosRef.current.x = nextCam.x;
          camPosRef.current.y = nextCam.y;
        }
      }

      const camX = camPosRef.current.x;
      const camY = camPosRef.current.y;
      const dpr = s.viewport.dpr || 1;
      const heroBiomeNow =
        s.mapGrid[Math.floor(heroFloatRef.current.y)]?.[Math.floor(heroFloatRef.current.x)]?.biome ?? 'uk';
      const isNight = s.timeOfDay === 'night';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);

      if (s.isThemedZone || s.isGauntletFloor || s.isAstralSpireRealm || s.isPaleBastionRealm) {
        drawParallaxAbyssHorizon(
          ctx,
          s.viewport.width,
          s.viewport.height,
          camX,
          camY,
          heroBiomeNow,
          isNight,
          Boolean(s.isGauntletFloor || s.isAstralSpireRealm),
          nowMs,
          s.prefersReducedMotion
        );
      }

      ctx.save();
      // Subtle oblique 3D camera tilt foreshortens ground tiles/shadows while standing sprites counter-scale upright
      ctx.scale(effZoom, effZoom * tiltY);

      const terrainMatrix =
        typeof DOMMatrix !== 'undefined'
          ? new DOMMatrix().translate(-camX, -camY).scale(HD_TERRAIN_PATTERN_SCALE)
          : null;
      const syncedTerrainPatterns = new Set<CanvasPattern>();

      const tick = Math.floor(nowMs / 90) % 60;
      const waterPhase = Math.floor(tick / 3) % 2 === 0;
      const flamePhase = Math.floor(tick / 2) % 3;

      const heroFloatX = heroFloatRef.current.x;
      const heroFloatY = heroFloatRef.current.y;
      syncHeroDerivedCache(s.hero);
      const viewInfo = cachedViewInfo;
      const heroCellForView =
        s.mapGrid[Math.floor(heroFloatY)]?.[Math.floor(heroFloatX)];
      const viewTerrainProfile = getTerrainTravelProfile(
        heroCellForView,
        s.activeWorldHazard && nowMs < s.activeWorldHazard.expiresAtMs ? s.activeWorldHazard : null
      );
      const isSquareGridMap = Boolean(s.isTownMap || s.isGauntletFloor || s.isThemedZone);
      const proximityRadius =
        s.isTownMap || s.isGauntletFloor
          ? 32
          : s.isThemedZone
            ? Math.max(5.5, PROXIMITY_INTERACT_RADIUS * viewInfo.multiplier)
            : PROXIMITY_INTERACT_RADIUS * viewInfo.multiplier;
      const maxViewRadius =
        s.isTownMap || s.isGauntletFloor
          ? 36
          : s.isThemedZone
            ? Math.max(10.5, getMaxViewRadius(s.hero.archetype) * viewInfo.multiplier + 2)
            : Math.max(
                4.8,
                getMaxViewRadius(s.hero.archetype) * viewInfo.multiplier +
                  viewTerrainProfile.sightlineBonusTiles
              );
      const getTileShadowAlpha = (fog: number, dist: number): number => {
        if (s.isTownMap || s.isGauntletFloor) {
          return isNight && !s.isGauntletFloor ? 0.08 : 0;
        }
        if (s.isThemedZone) {
          if (fog >= 2 && dist <= maxViewRadius) {
            const edgeT = Math.max(0, (dist - proximityRadius) / Math.max(1, maxViewRadius - proximityRadius));
            return isNight ? Math.min(0.42, edgeT * 0.42) : Math.min(0.24, edgeT * 0.24);
          }
          return isNight ? 0.66 : 0.52;
        }
        if (fog >= 2 && dist <= maxViewRadius) {
          return isNight && dist > proximityRadius
            ? Math.min(0.38, ((dist - proximityRadius) / Math.max(1, maxViewRadius - proximityRadius)) * 0.38)
            : 0;
        }
        return isNight ? 0.80 : 0.72;
      };

      // Tight viewport frustum culling (±1 tile border around visible camera bounds)
      const startCol = Math.floor(camX / TILE_PX) - 1;
      const endCol = Math.ceil((camX + effW) / TILE_PX) + 1;
      const startRow = Math.floor(camY / TILE_PX) - 1;
      const endRow = Math.ceil((camY + effH) / TILE_PX) + 1;

      const visibleTrees: { tree: TreeInstance; fog: number; dist: number }[] = [];
      const visibleObstacles: { cell: MapTileCell; center: Point2D; fog: number; dist: number }[] = [];
      const visibleClusteredLandmarks: {
        landmark: ClusteredLandmarkInfo;
        center: Point2D;
        fog: number;
        dist: number;
        onCooldown: boolean;
      }[] = [];
      const visiblePorts: { cell: MapTileCell; center: Point2D; fog: number; dist: number }[] = [];
      const visibleStructures: { cell: MapTileCell; center: Point2D; fog: number; dist: number }[] = [];
      const visibleLandCells: {
        cell: MapTileCell;
        effectiveTile: TileType;
        center: Point2D;
        fog: number;
        dist: number;
      }[] = [];
      const unexploredCells: { x: number; y: number }[] = [];

      const traceGroundCell = (gx: number, gy: number) => {
        if (isSquareGridMap) {
          ctx.beginPath();
          ctx.rect(gx * TILE_PX - camX, gy * TILE_PX - camY, TILE_PX + 0.6, TILE_PX + 0.6);
        } else {
          traceCellPolygon(ctx, gx, gy, TILE_PX, camX, camY);
        }
      };

      const resolveTerrainFillAndPat = (
        targetCtx: CanvasRenderingContext2D,
        cell: MapTileCell,
        effectiveTerrainTile: TileType,
        variantIdx = 0
      ): { baseFill: string; hdTerrainPat: CanvasPattern | null } => {
        let baseFill = BIOMES[cell.biome].groundHex;
        switch (cell.tile) {
          case 'water':
          case 'port':
            baseFill = '#162D3B';
            break;
          case 'road':
            baseFill =
              cell.roadStyle === 'wood_bridge'
                ? '#1A3B52'
                : cell.roadStyle === 'cobblestone'
                  ? '#5C6166'
                  : cell.roadStyle === 'weathered_stone'
                    ? '#4F575D'
                    : cell.roadStyle === 'sand_trail'
                      ? '#8B724E'
                      : '#5E4934';
            break;
          case 'meadow':
          case 'stone_circle':
            baseFill = cell.tile === 'stone_circle' ? '#545B61' : '#3E4F37';
            break;
          case 'tundra':
            baseFill = '#7B8C99';
            break;
          case 'prairie':
            baseFill = '#4A5739';
            break;
          case 'reed':
            baseFill = '#3D442B';
            break;
          case 'clay_ruin':
            baseFill = '#48453E';
            break;
          case 'jungle':
          case 'ziggurat':
            baseFill = cell.tile === 'ziggurat' ? '#414844' : '#223828';
            break;
          case 'pine':
            baseFill = cell.biome === 'scandinavia' ? '#223328' : '#243528';
            break;
          case 'plateau':
          case 'stepwell':
            baseFill = cell.tile === 'stepwell' ? '#4B443E' : '#433831';
            break;
          case 'mountain':
          case 'pagoda':
            baseFill = cell.tile === 'pagoda' ? '#464A4D' : '#354048';
            break;
          case 'sand':
            baseFill = '#6E5B42';
            break;
          case 'labyrinth':
            baseFill = '#473E3A';
            break;
          case 'red_outback':
            baseFill = '#5C3427';
            break;
          case 'forum':
          case 'summoning_pad':
            baseFill = '#484E54';
            break;
          case 'savanna':
            baseFill = '#564A2F';
            break;
          case 'cherry_grove':
            baseFill = '#2B3F33';
            break;
          case 'portal':
            baseFill = '#252440';
            break;
          case 'town':
            baseFill = '#48443C';
            break;
          case 'building':
            baseFill = '#3B4148';
            break;
          case 'dense_forest':
            baseFill = '#1C2A20';
            break;
          case 'astral_spire':
            baseFill = s.hero.tier >= 10 ? '#322952' : '#2C4330';
            break;
          case 'pale_bastion':
            baseFill = s.hero.tier >= 10 ? '#273144' : '#2C4330';
            break;
          case 'gates_tartarus':
            baseFill = s.hero.tier >= 10 ? '#301E44' : '#2C4330';
            break;
          case 'colosseum':
            baseFill = '#523E30';
            break;
        }

        if (s.isPaleBastionRealm) {
          baseFill = cell.tile === 'water' || cell.tile === 'port' ? '#070c10' : '#d4d3c0';
        } else if (s.isAstralSpireRealm || s.isGauntletFloor) {
          baseFill =
            cell.tile === 'water' || cell.tile === 'port'
              ? '#150B2A'
              : cell.tile === 'road'
                ? '#5B4E7C'
                : '#463D5E';
        } else if (cell.biome === 'ancient_greece') {
          if (cell.tile === 'water' || cell.tile === 'port' || cell.tile === 'stepwell') {
            baseFill = '#0C3B44';
          } else if (cell.tile === 'forum') {
            baseFill = '#7E8790';
          } else if (cell.tile === 'road') {
            baseFill = cell.roadStyle === 'wood_bridge' ? '#0C3B44' : '#535F6B';
          } else if (cell.tile === 'clay_ruin' || cell.tile === 'ziggurat') {
            baseFill = '#164B4F';
          }
        }

        const themedFloorSwatch =
          !s.isPaleBastionRealm && (s.isThemedZone || s.isGauntletFloor)
            ? getThemedZoneTerrainSwatch(cell.biome, cell.tile, Boolean(s.isGauntletFloor))
            : null;
        const hdTerrainPat = s.isPaleBastionRealm
          ? getHdTerrainVariantPatternByKey(
              cell.tile === 'water' || cell.tile === 'port'
                ? 'terrain_throne_mist'
                : 'terrain_throne_ivory_court',
              variantIdx,
              targetCtx
            )
          : (themedFloorSwatch ? getHdTerrainVariantPatternByKey(themedFloorSwatch, variantIdx, targetCtx) : null) ??
            (s.isAstralSpireRealm || s.isGauntletFloor
              ? getHdTerrainVariantPatternByKey(
                  cell.tile === 'water' || cell.tile === 'port'
                    ? 'terrain_astral_void'
                    : cell.tile === 'road'
                      ? 'terrain_arcane_slate'
                      : 'terrain_astral_flagstone',
                  variantIdx,
                  targetCtx
                )
              : cell.tile === 'road'
                ? getHdTerrainVariantPatternByKey(
                    cell.roadStyle === 'wood_bridge'
                      ? 'terrain_water'
                      : cell.roadStyle === 'cobblestone'
                        ? 'terrain_road_cobble'
                        : cell.roadStyle === 'weathered_stone'
                          ? 'terrain_road_weathered_stone'
                          : cell.roadStyle === 'sand_trail'
                            ? 'terrain_road_sand'
                            : 'terrain_road_dirt',
                    variantIdx,
                    targetCtx
                  )
                : getHdTerrainVariantPattern(effectiveTerrainTile, variantIdx, targetCtx));

        return { baseFill, hdTerrainPat };
      };

      const themedDungeonCoordSet = new Set<number>();
      for (const n of s.activeNodes) {
        if (n.kind === 'portal' && (n.dungeonId || n.id.startsWith('zone-dungeon-'))) {
          themedDungeonCoordSet.add((Math.round(n.y) << 12) | Math.round(n.x));
        }
      }

      // PASS 1A: Out-of-bounds coastal/abyssal border tiles & visible entity/prop collection
      for (let y = startRow; y <= endRow; y++) {
        for (let x = startCol; x <= endCol; x++) {
          const distFromHero = Math.hypot(x + 0.5 - heroFloatX, y + 0.5 - heroFloatY);

          if (x < 0 || y < 0 || x >= s.mapCols || y >= s.mapRows) {
            if (distFromHero > maxViewRadius) {
              continue;
            }
            traceGroundCell(x, y);
            const oobBaseFill = s.isPaleBastionRealm
              ? '#070c10'
              : s.isAstralSpireRealm || s.isGauntletFloor
                ? '#150d28'
                : '#183C5C';
            ctx.fillStyle = oobBaseFill;
            ctx.fill();
            const oobPat = s.isPaleBastionRealm
              ? getHdTerrainPatternByKey('terrain_throne_mist', ctx)
              : s.isAstralSpireRealm || s.isGauntletFloor
                ? getHdTerrainPatternByKey('terrain_astral_void', ctx)
                : getHdTerrainPattern('water', ctx);
            if (oobPat) {
              ctx.save();
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              if (
                terrainMatrix &&
                !syncedTerrainPatterns.has(oobPat) &&
                typeof oobPat.setTransform === 'function'
              ) {
                oobPat.setTransform(terrainMatrix);
                syncedTerrainPatterns.add(oobPat);
              }
              ctx.globalAlpha = 1.0;
              ctx.fillStyle = oobPat;
              ctx.fill();
              ctx.strokeStyle = oobPat;
              ctx.lineWidth = 0.9;
              ctx.stroke();
              ctx.restore();
            } else {
              ctx.strokeStyle = oobBaseFill;
              ctx.lineWidth = 0.9;
              ctx.stroke();
            }
            const oobShadow = getTileShadowAlpha(2, distFromHero);
            if (oobShadow > 0) {
              traceGroundCell(x, y);
              ctx.fillStyle = `rgba(0, 0, 0, ${oobShadow.toFixed(2)})`;
              ctx.fill();
            }
            continue;
          }

          const cell = s.mapGrid[y][x];
          const fog = s.fogGrid[y]?.[x] ?? 0;

          if (fog === 0) {
            unexploredCells.push({ x, y });
            continue;
          }

          const center = isSquareGridMap
            ? { x: (x + 0.5) * TILE_PX, y: (y + 0.5) * TILE_PX }
            : getCellCentroid(x, y, TILE_PX);
          const effectiveTerrainTile = getEffectiveGroundTile(cell.tile, s.hero.tier);

          visibleLandCells.push({
            cell,
            effectiveTile: effectiveTerrainTile,
            center,
            fog,
            dist: distFromHero,
          });

          if (cell.tile === 'port') {
            visiblePorts.push({ cell, center, fog, dist: distFromHero });
          } else if (
            STRUCTURE_TILES.has(cell.tile) &&
            (cell.tile === 'forum'
              ? themedDungeonCoordSet.has((y << 12) | x)
              : themedDungeonCoordSet.has((y << 12) | x) ||
                !((s.isThemedZone || s.isGauntletFloor) && THEMED_ZONE_COURTYARD_TILES.has(cell.tile)))
          ) {
            visibleStructures.push({ cell, center, fog, dist: distFromHero });
          }

          if (cell.obstacle) {
            visibleObstacles.push({ cell, center, fog, dist: distFromHero });
          }

          const clump = getCellTreeClump(cell, s.mapGrid);
          for (const t of clump) {
            visibleTrees.push({ tree: t, fog, dist: distFromHero });
          }
        }
      }

      // PASS 1A-CHUNK: 3x Oversampled LRU Offscreen Terrain Chunk Cache (crisp floor textures & zero subpixel tile shimmer)
      if (typeof document !== 'undefined' && visibleLandCells.length > 0) {
        const CHUNK_TILES = 12;
        const CHUNK_PAD = 12;
        const CHUNK_RES_SCALE = 3;
        const MAX_CHUNKS = 24;
        const patVer = getTerrainPatternVersion();
        const chunkCache = terrainChunkCacheRef.current;

        const minChunkX = Math.max(0, Math.floor(Math.max(0, startCol) / CHUNK_TILES));
        const maxChunkX = Math.min(
          Math.floor(Math.max(0, s.mapCols - 1) / CHUNK_TILES),
          Math.floor(Math.max(0, endCol) / CHUNK_TILES)
        );
        const minChunkY = Math.max(0, Math.floor(Math.max(0, startRow) / CHUNK_TILES));
        const maxChunkY = Math.min(
          Math.floor(Math.max(0, s.mapRows - 1) / CHUNK_TILES),
          Math.floor(Math.max(0, endRow) / CHUNK_TILES)
        );

        const prevSmooth = ctx.imageSmoothingEnabled;
        const prevQuality = ctx.imageSmoothingQuality;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        for (let cy = minChunkY; cy <= maxChunkY; cy++) {
          for (let cx = minChunkX; cx <= maxChunkX; cx++) {
            const tileStartX = cx * CHUNK_TILES;
            const tileStartY = cy * CHUNK_TILES;
            const tileEndX = Math.min(s.mapCols, tileStartX + CHUNK_TILES);
            const tileEndY = Math.min(s.mapRows, tileStartY + CHUNK_TILES);
            const innerW = (tileEndX - tileStartX) * TILE_PX;
            const innerH = (tileEndY - tileStartY) * TILE_PX;
            if (innerW <= 0 || innerH <= 0) continue;

            const chunkKey = `${s.mapIdentityKey}:${s.hero.tier >= 10 ? 1 : 0}:${isNight ? 'n' : 'd'}:${patVer}:r${CHUNK_RES_SCALE}:${cx},${cy}`;
            let chunkCanvas = chunkCache.get(chunkKey);
            if (chunkCanvas) {
              // Refresh LRU insertion order
              chunkCache.delete(chunkKey);
              chunkCache.set(chunkKey, chunkCanvas);
            } else {
              chunkCanvas = document.createElement('canvas');
              chunkCanvas.width = Math.round((innerW + CHUNK_PAD * 2) * CHUNK_RES_SCALE);
              chunkCanvas.height = Math.round((innerH + CHUNK_PAD * 2) * CHUNK_RES_SCALE);
              const cctx = chunkCanvas.getContext('2d');
              if (cctx) {
                cctx.setTransform(CHUNK_RES_SCALE, 0, 0, CHUNK_RES_SCALE, 0, 0);
                cctx.imageSmoothingEnabled = true;
                cctx.imageSmoothingQuality = 'high';
                const chunkCamX = tileStartX * TILE_PX - CHUNK_PAD;
                const chunkCamY = tileStartY * TILE_PX - CHUNK_PAD;
                const chunkWorldMatrix =
                  typeof DOMMatrix !== 'undefined'
                    ? new DOMMatrix()
                        .translate(-chunkCamX, -chunkCamY)
                        .scale(HD_TERRAIN_PATTERN_SCALE)
                    : null;
                const chunkSyncedPats = new Set<CanvasPattern>();

                const minTileY = Math.max(0, tileStartY - 1);
                const maxTileY = Math.min(s.mapRows - 1, tileEndY);
                const minTileX = Math.max(0, tileStartX - 1);
                const maxTileX = Math.min(s.mapCols - 1, tileEndX);

                // Bake continuous world-locked terrain fills with zero per-tile UV seams
                for (let ty = minTileY; ty <= maxTileY; ty++) {
                  for (let tx = minTileX; tx <= maxTileX; tx++) {
                    const cell = s.mapGrid[ty]?.[tx];
                    if (!cell) continue;
                    const effectiveTile = getEffectiveGroundTile(cell.tile, s.hero.tier);
                    const { baseFill, hdTerrainPat } = resolveTerrainFillAndPat(
                      cctx,
                      cell,
                      effectiveTile,
                      0
                    );

                    if (isSquareGridMap) {
                      cctx.beginPath();
                      cctx.rect(
                        tx * TILE_PX - chunkCamX,
                        ty * TILE_PX - chunkCamY,
                        TILE_PX + 0.6,
                        TILE_PX + 0.6
                      );
                    } else {
                      traceCellPolygon(cctx, tx, ty, TILE_PX, chunkCamX, chunkCamY);
                    }

                    cctx.fillStyle = baseFill;
                    cctx.fill();

                    if (hdTerrainPat) {
                      cctx.save();
                      cctx.imageSmoothingEnabled = true;
                      cctx.imageSmoothingQuality = 'high';
                      cctx.globalAlpha = 1.0;
                      if (
                        chunkWorldMatrix &&
                        !chunkSyncedPats.has(hdTerrainPat) &&
                        typeof hdTerrainPat.setTransform === 'function'
                      ) {
                        hdTerrainPat.setTransform(chunkWorldMatrix);
                        chunkSyncedPats.add(hdTerrainPat);
                      }
                      cctx.fillStyle = hdTerrainPat;
                      cctx.fill();
                      cctx.strokeStyle = hdTerrainPat;
                      cctx.lineWidth =
                        s.isPaleBastionRealm || s.isAstralSpireRealm ? 0.55 : 0.95;
                      cctx.stroke();
                      cctx.restore();
                    } else {
                      cctx.strokeStyle = baseFill;
                      cctx.lineWidth = 0.75;
                      cctx.stroke();
                    }
                  }
                }

                // Bake static biome borders, road ruts, pebble details, 2.5D cliffs & terraces
                for (let ty = minTileY; ty <= maxTileY; ty++) {
                  for (let tx = minTileX; tx <= maxTileX; tx++) {
                    const cell = s.mapGrid[ty]?.[tx];
                    if (!cell) continue;
                    const effectiveTile = getEffectiveGroundTile(cell.tile, s.hero.tier);
                    const center = isSquareGridMap
                      ? { x: (tx + 0.5) * TILE_PX, y: (ty + 0.5) * TILE_PX }
                      : getCellCentroid(tx, ty, TILE_PX);

                    const eastCell = s.mapGrid[ty]?.[tx + 1];
                    if (eastCell) {
                      const eastTile = getEffectiveGroundTile(eastCell.tile, s.hero.tier);
                      if (effectiveTile !== eastTile) {
                        renderSharedEdgeTransition(
                          cctx,
                          effectiveTile,
                          eastTile,
                          getVertexPoint(tx + 1, ty, TILE_PX),
                          getEdgeMidPoint(tx + 1, ty, false, TILE_PX),
                          getVertexPoint(tx + 1, ty + 1, TILE_PX),
                          center,
                          getCellCentroid(tx + 1, ty, TILE_PX),
                          chunkCamX,
                          chunkCamY,
                          tx,
                          ty,
                          false,
                          false
                        );
                      }
                    }

                    const southCell = s.mapGrid[ty + 1]?.[tx];
                    if (southCell) {
                      const southTile = getEffectiveGroundTile(southCell.tile, s.hero.tier);
                      if (effectiveTile !== southTile) {
                        renderSharedEdgeTransition(
                          cctx,
                          effectiveTile,
                          southTile,
                          getVertexPoint(tx, ty + 1, TILE_PX),
                          getEdgeMidPoint(tx, ty + 1, true, TILE_PX),
                          getVertexPoint(tx + 1, ty + 1, TILE_PX),
                          center,
                          getCellCentroid(tx, ty + 1, TILE_PX),
                          chunkCamX,
                          chunkCamY,
                          tx,
                          ty,
                          true,
                          false
                        );
                      }
                    }

                    if (cell.tile !== 'water') {
                      renderGroundDetails(
                        cctx,
                        cell,
                        s.mapGrid,
                        center,
                        chunkCamX,
                        chunkCamY,
                        false
                      );
                    }

                    if (isSquareGridMap) {
                      const tileScreenX = center.x - TILE_PX / 2 - chunkCamX;
                      const tileScreenY = center.y - TILE_PX / 2 - chunkCamY;
                      drawThemed3DFloorDetails(
                        cctx,
                        cell,
                        s.mapGrid,
                        tileScreenX,
                        tileScreenY,
                        TILE_PX,
                        isNight,
                        Boolean(s.isGauntletFloor)
                      );

                      const southNeighbor = s.mapGrid[ty + 1]?.[tx];
                      const northNeighbor = s.mapGrid[ty - 1]?.[tx];
                      if (
                        cell.walkable &&
                        cell.tile !== 'water' &&
                        (!southNeighbor ||
                          southNeighbor.tile === 'water' ||
                          southNeighbor.obstacle === 'cliff_ridge')
                      ) {
                        drawCliffChasmDropOff(
                          cctx,
                          tileScreenX,
                          tileScreenY,
                          TILE_PX,
                          Boolean(s.isGauntletFloor || s.isAstralSpireRealm),
                          isNight
                        );
                      }

                      if (THEMED_ZONE_COURTYARD_TILES.has(cell.tile) && cell.walkable) {
                        const southIsLower = Boolean(
                          southNeighbor &&
                            southNeighbor.walkable &&
                            southNeighbor.tile !== 'water' &&
                            !THEMED_ZONE_COURTYARD_TILES.has(southNeighbor.tile)
                        );
                        const northIsLower = Boolean(
                          northNeighbor &&
                            northNeighbor.walkable &&
                            northNeighbor.tile !== 'water' &&
                            !THEMED_ZONE_COURTYARD_TILES.has(northNeighbor.tile)
                        );
                        if (southIsLower || northIsLower) {
                          drawTerraceStepTrim(
                            cctx,
                            tileScreenX,
                            tileScreenY,
                            TILE_PX,
                            southIsLower,
                            northIsLower,
                            Boolean(s.isGauntletFloor || s.isAstralSpireRealm)
                          );
                        }
                      }
                    }
                  }
                }
              }

              if (chunkCache.size >= MAX_CHUNKS) {
                const oldestKey = chunkCache.keys().next().value;
                if (oldestKey !== undefined) {
                  chunkCache.delete(oldestKey);
                }
              }
              chunkCache.set(chunkKey, chunkCanvas);
            }

            ctx.drawImage(
              chunkCanvas,
              CHUNK_PAD * CHUNK_RES_SCALE,
              CHUNK_PAD * CHUNK_RES_SCALE,
              innerW * CHUNK_RES_SCALE,
              innerH * CHUNK_RES_SCALE,
              tileStartX * TILE_PX - camX,
              tileStartY * TILE_PX - camY,
              innerW,
              innerH
            );
          }
        }
        ctx.imageSmoothingEnabled = prevSmooth;
        ctx.imageSmoothingQuality = prevQuality;
      }

      // PASS 1B-DYNAMIC: Animated Water Ripples, Swaying Grass Tufts & Biome Micro-Landmarks
      const allowMicroLandmarks =
        !s.isTownMap && !s.isPaleBastionRealm && !s.isAstralSpireRealm && !s.isGauntletFloor && !s.isThemedZone;
      let occupiedPropTiles: Set<number> | null = null;
      if (allowMicroLandmarks) {
        occupiedPropTiles = new Set<number>();
        for (const node of s.activeNodes) {
          occupiedPropTiles.add((Math.round(node.y) << 12) | Math.round(node.x));
        }
        for (const ent of s.entities) {
          if (!ent.defeated) {
            occupiedPropTiles.add((Math.round(ent.y) << 12) | Math.round(ent.x));
          }
        }
        if (s.wanderingMerchant) {
          occupiedPropTiles.add(
            (Math.round(s.wanderingMerchant.y) << 12) | Math.round(s.wanderingMerchant.x)
          );
        }
        if (s.caravanAmbush && !s.caravanAmbush.completed) {
          occupiedPropTiles.add(
            (Math.round(s.caravanAmbush.y) << 12) | Math.round(s.caravanAmbush.x)
          );
        }
        if (s.stygianRift && !s.stygianRift.completed) {
          occupiedPropTiles.add(
            (Math.round(s.stygianRift.y) << 12) | Math.round(s.stygianRift.x)
          );
        }
      }

      for (const vc of visibleLandCells) {
        const { cell, center } = vc;
        const gx = cell.x;
        const gy = cell.y;

        if (cell.tile === 'water') {
          renderGroundDetails(ctx, cell, s.mapGrid, center, camX, camY, waterPhase);
          const landN = Boolean(s.mapGrid[gy - 1]?.[gx] && s.mapGrid[gy - 1][gx].tile !== 'water');
          const landS = Boolean(s.mapGrid[gy + 1]?.[gx] && s.mapGrid[gy + 1][gx].tile !== 'water');
          const landW = Boolean(s.mapGrid[gy]?.[gx - 1] && s.mapGrid[gy][gx - 1].tile !== 'water');
          const landE = Boolean(s.mapGrid[gy]?.[gx + 1] && s.mapGrid[gy][gx + 1].tile !== 'water');
          if (landN || landS || landW || landE) {
            drawShorelineRipples(
              ctx,
              center.x - TILE_PX / 2 - camX,
              center.y - TILE_PX / 2 - camY,
              TILE_PX,
              landN,
              landS,
              landW,
              landE,
              nowMs,
              unitHash2D(gx, gy, 271),
              cell.biome === 'ancient_greece',
              s.calmMotion
            );
          }
        } else {
          if (
            (cell.tile === 'meadow' ||
              cell.tile === 'prairie' ||
              cell.tile === 'savanna' ||
              cell.tile === 'reed') &&
            !s.isPaleBastionRealm &&
            !s.isAstralSpireRealm &&
            unitHash2D(gx, gy, 313) < 0.28
          ) {
            const jx = (unitHash2D(gx, gy, 331) - 0.5) * 10;
            const jy = (unitHash2D(gx, gy, 353) - 0.5) * 8;
            drawSwayingGrassTuft(
              ctx,
              center.x - camX + jx,
              center.y - camY + jy,
              gx,
              gy,
              cell.tile,
              nowMs,
              s.calmMotion
            );
          }

          if (
            allowMicroLandmarks &&
            occupiedPropTiles &&
            !STRUCTURE_TILES.has(cell.tile) &&
            !cell.obstacle &&
            !occupiedPropTiles.has((gy << 12) | gx)
          ) {
            const clustered = getClusteredLandmarkAt(cell, s.mapGrid);
            if (clustered) {
              const cdUntil = s.landmarkCooldowns?.[clustered.tileKey] ?? 0;
              visibleClusteredLandmarks.push({
                landmark: clustered,
                center,
                fog: vc.fog,
                dist: vc.dist,
                onCooldown: nowMs < cdUntil,
              });
            } else {
              drawBiomeMicroLandmark(
                ctx,
                cell,
                s.mapGrid,
                center.x - camX,
                center.y - camY,
                TILE_PX,
                isNight,
                nowMs,
                s.calmMotion
              );
            }
          }
        }
      }

      // PASS 1C: Fog-of-War & Night Distance Shading over Non-Structure Ground
      for (const vc of visibleLandCells) {
        const { cell, fog, dist } = vc;
        const groundShadow = getTileShadowAlpha(fog, dist);
        const treatAsFloorShadow =
          !themedDungeonCoordSet.has((cell.y << 12) | cell.x) &&
          (cell.tile === 'forum' ||
            ((s.isThemedZone || s.isGauntletFloor) && THEMED_ZONE_COURTYARD_TILES.has(cell.tile)));
        if (groundShadow > 0 && (!STRUCTURE_TILES.has(cell.tile) || treatAsFloorShadow)) {
          traceGroundCell(cell.x, cell.y);
          const shadowFill = isNight
            ? `rgba(4, 9, 24, ${groundShadow.toFixed(2)})`
            : `rgba(0, 0, 0, ${groundShadow.toFixed(2)})`;
          ctx.fillStyle = shadowFill;
          ctx.fill();
          ctx.strokeStyle = shadowFill;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        } else if (isNight && fog === 1) {
          traceGroundCell(cell.x, cell.y);
          ctx.fillStyle = 'rgba(6, 12, 32, 0.34)';
          ctx.fill();
        }
      }

      // PASS 2: Maritime Port Coastal Seawalls, Extended Wooden Piers & Bobbing Moored Ships
      for (const p of visiblePorts) {
        renderPortHarborWaterAndPier(
          ctx,
          p.cell,
          s.mapGrid,
          p.center,
          camX,
          camY,
          waterPhase,
          nowMs,
          s.prefersReducedMotion
        );
      }

      // PASS 3 & 4: Trees, 2.5D Physical Obstacles, Clustered Landmarks, and Architectural Structures
      // are depth-sorted directly inside PASS 5 (`actorQueue`) by grounded base Y so the player and
      // monsters walk naturally behind tall props and in front of their bases with overhang fading.

      // Throne World Pale Bastion: Gold & emerald inlaid Grand Nave spine lines + 6 open gothic wing archways
      if (s.isPaleBastionRealm) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const naveLeftX = 10.15 * TILE_PX - camX;
        const naveRightX = 14.85 * TILE_PX - camX;
        const naveTopY = 3.2 * TILE_PX - camY;
        const naveBotY = 15.6 * TILE_PX - camY;
        // Subtle gold & emerald nave runner inlays
        ctx.strokeStyle = 'rgba(184, 152, 86, 0.58)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(naveLeftX, naveTopY);
        ctx.lineTo(naveLeftX, naveBotY);
        ctx.moveTo(naveRightX, naveTopY);
        ctx.lineTo(naveRightX, naveBotY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.36)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(naveLeftX + 2.2, naveTopY);
        ctx.lineTo(naveLeftX + 2.2, naveBotY);
        ctx.moveTo(naveRightX - 2.2, naveTopY);
        ctx.lineTo(naveRightX - 2.2, naveBotY);
        ctx.stroke();

        // Open pointed gothic archways framing the 6 side-room thresholds
        const archwayCoords = [
          { x: 8, y: 4.5 },
          { x: 8, y: 8.5 },
          { x: 8, y: 12.5 },
          { x: 16, y: 4.5 },
          { x: 16, y: 8.5 },
          { x: 16, y: 12.5 },
        ];
        const archSz = Math.round(K(48));
        for (const arch of archwayCoords) {
          const ax = (arch.x + 0.5) * TILE_PX - camX;
          const ay = (arch.y + 0.5) * TILE_PX - camY;
          drawHdEnvSprite(ctx, 'bastion_archway', ax - archSz * 0.5, ay - archSz * 0.62, archSz);
        }
        ctx.restore();
      }

      // Compact Tap / Click Press Circle (no tile highlight)
      const press = pressCircleRef.current;
      if (press) {
        const age = nowMs - press.startMs;
        const duration = 340;
        if (age >= duration) {
          pressCircleRef.current = null;
        } else {
          const t = age / duration;
          const ease = 1 - Math.pow(1 - t, 2);
          const px = press.wx - camX;
          const py = press.wy - camY;
          const radius = s.prefersReducedMotion ? 5.5 : 2.4 + ease * 6.4;
          const alpha = (1 - t) * 0.85;
          ctx.save();
          ctx.strokeStyle = `rgba(246, 226, 179, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.stroke();
          if (t < 0.55) {
            ctx.fillStyle = `rgba(253, 224, 71, ${((1 - t / 0.55) * 0.65).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Active Click/Tap-to-Move A* Path Breadcrumbs & Grounded 2.5D Destination Marker
      const activeDest = walkTargetRef.current;
      if (activeDest) {
        const tone = walkTargetToneRef.current;
        const primaryRgb =
          tone === 'enemy'
            ? '248, 113, 113'
            : tone === 'interact'
              ? '56, 189, 248'
              : '251, 191, 36';
        const brightHex =
          tone === 'enemy' ? '#FCA5A5' : tone === 'interact' ? '#BAE6FD' : '#FDE68A';
        const pulse = s.prefersReducedMotion ? 0.85 : 0.72 + Math.sin(nowMs * 0.009) * 0.28;

        ctx.save();
        // Subtle stepping breadcrumb pips along the planned obstacle-avoiding route
        const queuedPath = walkPathRef.current;
        if (queuedPath.length > 1) {
          ctx.fillStyle = `rgba(${primaryRgb}, 0.42)`;
          for (let pi = 0; pi < queuedPath.length - 1; pi += 2) {
            const wp = queuedPath[pi];
            const wc = getCellCentroid(wp.x, wp.y, TILE_PX);
            const wx = wc.x - camX;
            const wy = wc.y - camY;
            if (wx < -12 || wx > effW + 12 || wy < -12 || wy > effH + 12) continue;
            ctx.beginPath();
            ctx.arc(wx, wy + 2, 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp 2.5D elliptical ground beacon at destination tile
        const destCenter = getCellCentroid(activeDest.x, activeDest.y, TILE_PX);
        const dxScreen = destCenter.x - camX;
        const dyScreen = destCenter.y - camY;
        if (dxScreen >= -24 && dxScreen <= effW + 24 && dyScreen >= -24 && dyScreen <= effH + 24) {
          const ringRx = 7.2 + (s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.008) * 1.1);
          const ringRy = ringRx * 0.44;
          ctx.fillStyle = `rgba(${primaryRgb}, ${(0.18 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(dxScreen, dyScreen + 2.5, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(${primaryRgb}, ${(0.88 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(dxScreen, dyScreen + 2.5, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Small bobbing pixel chevron above destination beacon
          const bob = s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.01) * 1.8;
          const chevY = Math.round(dyScreen - 7 + bob);
          ctx.fillStyle = brightHex;
          ctx.fillRect(Math.round(dxScreen - 2), chevY - 2, 4, 1.5);
          ctx.fillRect(Math.round(dxScreen - 1), chevY - 0.5, 2, 1.5);
        }
        ctx.restore();
      }

      // Subtle 64-bit Proximity Sight & Interaction Boundary Ring around Hero
      const ringCx = Math.round(heroWorld.x - camX);
      const ringCy = Math.round(heroWorld.y - camY);
      const innerPx = proximityRadius * TILE_PX;
      const outerPx = maxViewRadius * TILE_PX;

      const shroudGrad = ctx.createRadialGradient(ringCx, ringCy, innerPx * 0.94, ringCx, ringCy, outerPx);
      shroudGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shroudGrad.addColorStop(0.65, 'rgba(6, 10, 18, 0.08)');
      shroudGrad.addColorStop(1, isNight ? 'rgba(2, 6, 16, 0.42)' : 'rgba(6, 10, 16, 0.22)');
      ctx.fillStyle = shroudGrad;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, outerPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = 'rgba(212, 162, 76, 0.26)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, innerPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const hov = hoveredInteractableRef.current;
      if (hov) {
        const hDist = Math.hypot(hov.x + 0.5 - heroFloatX, hov.y + 0.5 - heroFloatY);
        const hFog = s.fogGrid[hov.y]?.[hov.x] ?? 0;
        if (hFog > 0 && hDist <= proximityRadius) {
          const hCenter = getCellCentroid(hov.x, hov.y, TILE_PX);
          const hxPos = hCenter.x - camX;
          const hyPos = hCenter.y - camY;
          const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.008) * 0.22;
          ctx.save();
          ctx.strokeStyle = `rgba(253, 224, 71, ${(0.82 * pulse).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(hxPos, hyPos + 4.5, 11.5, 5.2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // PASS 5: Unified 2.5D Y-Sorted World Props & Actors (Trees, Physical Obstacles, Landmarks, Structures, Hero, Mobs, NPCs, Pets)
      const isTileWalkable = (tx: number, ty: number) => Boolean(s.mapGrid[ty]?.[tx]?.walkable);
      type ActorDraw = { sortY: number; draw: () => void };
      const actorQueue: ActorDraw[] = [];

      // 5A. Wooded Tree Trunks & Canopies (Y-sorted with overhang transparency when hero walks behind canopy)
      for (const item of visibleTrees) {
        const baseTreeAlpha =
          item.fog >= 2 && item.dist <= proximityRadius
            ? isNight
              ? 0.88
              : 0.94
            : item.fog >= 2 && item.dist <= maxViewRadius
              ? isNight
                ? 0.44
                : 0.56
              : isNight
                ? 0.2
                : 0.3;
        const treeSortY = item.tree.wy + 1.5;
        const overhangAlpha = computeOverhangFadeAlpha(
          heroWorld.x,
          heroWorld.y,
          item.tree.wx,
          treeSortY,
          12 * item.tree.scale,
          25 * item.tree.scale,
          baseTreeAlpha
        );
        actorQueue.push({
          sortY: treeSortY,
          draw: () => {
            drawCachedTree(
              ctx,
              item.tree,
              item.tree.wx - camX,
              item.tree.wy - camY,
              uprightScaleY,
              overhangAlpha
            );
          },
        });
      }

      // 5B. 2.5D Solid Physical Obstacles (Tree clusters, ruin walls, pillars, boulders, hedges, cliff ridges)
      for (const ob of visibleObstacles) {
        const baseObAlpha =
          ob.fog >= 2 && ob.dist <= proximityRadius
            ? 1
            : ob.fog >= 2 && ob.dist <= maxViewRadius
              ? isNight
                ? 0.56
                : 0.68
              : isNight
                ? 0.32
                : 0.42;
        const obSortY = ob.center.y + TILE_PX * 0.2;
        const obAlpha = isTallObstacleKind(ob.cell.obstacle)
          ? computeOverhangFadeAlpha(
              heroWorld.x,
              heroWorld.y,
              ob.center.x,
              obSortY,
              13,
              24,
              baseObAlpha
            )
          : baseObAlpha;
        const obParallaxY = ((ob.center.y - camY) / Math.max(1, effH) - 0.5) * 4.5;
        actorQueue.push({
          sortY: obSortY,
          draw: () => {
            draw25DObstacle(
              ctx,
              ob.cell,
              ob.center.x - camX,
              ob.center.y - camY,
              TILE_PX,
              isNight,
              obAlpha,
              {
                uprightScaleY,
                isAstral: Boolean(s.isGauntletFloor || s.isAstralSpireRealm),
                parallaxY: obParallaxY,
              }
            );
          },
        });
      }

      // 5B-2. Non-Repeating 64-Bit Environmental Story Props in Themed Zones & Shattered Gauntlet
      const visibleBrazierLights: { wx: number; wy: number; isAstral: boolean; phase: number }[] = [];
      if (s.isThemedZone || s.isGauntletFloor) {
        const occupiedZoneProps = new Set<number>();
        for (const node of s.activeNodes) {
          occupiedZoneProps.add((Math.round(node.y) << 12) | Math.round(node.x));
        }
        for (const ent of s.entities) {
          if (!ent.defeated) {
            occupiedZoneProps.add((Math.round(ent.y) << 12) | Math.round(ent.x));
          }
        }
        occupiedZoneProps.add((s.heroPos.y << 12) | s.heroPos.x);

        const zonePropPool: HdEnvPropKey[] = s.isGauntletFloor
          ? ['prop_astral_brazier', 'prop_bone_cairn', 'prop_loot_urn_cache']
          : ['prop_dungeon_brazier', 'prop_moss_archway', 'prop_bone_cairn', 'prop_loot_urn_cache'];

        for (const vc of visibleLandCells) {
          const { cell, center, fog, dist } = vc;
          if (!cell.walkable || cell.obstacle || cell.tile === 'water') continue;
          if (STRUCTURE_TILES.has(cell.tile) && !THEMED_ZONE_COURTYARD_TILES.has(cell.tile)) continue;
          const gx = cell.x;
          const gy = cell.y;
          if (occupiedZoneProps.has((gy << 12) | gx)) continue;

          // Deterministic sparse placement (~3.2%) anchored slightly toward corridor edges & alcoves
          const hProp = unitHash2D(gx, gy, 4421);
          if (hProp >= 0.032) continue;

          // Avoid placing adjacent to another scattered prop or blocking narrow 1-tile chokes
          const hPrevW = unitHash2D(gx - 1, gy, 4421);
          const hPrevN = unitHash2D(gx, gy - 1, 4421);
          if (hPrevW < 0.032 || hPrevN < 0.032) continue;

          const northSolid = Boolean(s.mapGrid[gy - 1]?.[gx]?.obstacle || s.mapGrid[gy - 1]?.[gx]?.tile === 'mountain');
          const westSolid = Boolean(s.mapGrid[gy]?.[gx - 1]?.obstacle || s.mapGrid[gy]?.[gx - 1]?.tile === 'mountain');
          const eastSolid = Boolean(s.mapGrid[gy]?.[gx + 1]?.obstacle || s.mapGrid[gy]?.[gx + 1]?.tile === 'mountain');
          const southSolid = Boolean(s.mapGrid[gy + 1]?.[gx]?.obstacle || s.mapGrid[gy + 1]?.[gx]?.tile === 'mountain');
          if ((northSolid && southSolid) || (westSolid && eastSolid)) continue;

          const grimeKindRoll = unitHash2D(gx, gy, 5913);
          const propChoiceIdx =
            Math.floor(unitHash2D(gx, gy, 5381) * zonePropPool.length) % zonePropPool.length;
          const propKey = zonePropPool[propChoiceIdx];
          const flipProp = unitHash2D(gx, gy, 6199) > 0.5;
          const propSize =
            propKey === 'prop_moss_archway' || propKey === 'prop_rune_monolith'
              ? Math.round(TILE_PX * 1.18)
              : Math.round(TILE_PX * 0.92);
          const offsetX = westSolid ? -4 : eastSolid ? 4 : Math.round((unitHash2D(gx, gy, 7001) - 0.5) * 6);
          const offsetY = northSolid ? -3 : Math.round((unitHash2D(gx, gy, 7517) - 0.5) * 4);
          const propWx = center.x + offsetX;
          const propWy = center.y + offsetY;
          const useProceduralGrimeProp = !s.isGauntletFloor && grimeKindRoll > 0.64;
          const isBrazier =
            !useProceduralGrimeProp &&
            (propKey === 'prop_dungeon_brazier' || propKey === 'prop_astral_brazier');
          if (isBrazier && fog > 0) {
            visibleBrazierLights.push({
              wx: propWx,
              wy: propWy - 4,
              isAstral: propKey === 'prop_astral_brazier',
              phase: unitHash2D(gx, gy, 8111) * Math.PI * 2,
            });
          }

          const basePropAlpha =
            fog >= 2 && dist <= proximityRadius
              ? 1
              : fog >= 2 && dist <= maxViewRadius
                ? 0.72
                : 0.45;
          const propSortY = propWy + TILE_PX * 0.16;
          const isTallProp =
            !useProceduralGrimeProp &&
            (propKey === 'prop_moss_archway' || propKey === 'prop_rune_monolith');
          const propAlpha = isTallProp
            ? computeOverhangFadeAlpha(heroWorld.x, heroWorld.y, propWx, propSortY, 11, 20, basePropAlpha)
            : basePropAlpha;

          const toneJ = unitHash2D(gx, gy, 7717);
          const propFilter = s.isGauntletFloor
            ? `brightness(${(0.86 + toneJ * 0.14).toFixed(2)})`
            : `saturate(${(0.54 + toneJ * 0.18).toFixed(2)}) brightness(${(0.74 + toneJ * 0.14).toFixed(2)}) contrast(1.10) sepia(${(0.14 + toneJ * 0.12).toFixed(2)})`;

          actorQueue.push({
            sortY: propSortY,
            draw: () => {
              const ppx = propWx - camX;
              const ppy = propWy - camY;
              ctx.save();
              if (propAlpha < 0.99) ctx.globalAlpha = propAlpha;
              drawSoftDropShadow(ctx, ppx, ppy + 5, propSize * 0.38, propSize * 0.16, 0.52);
              ctx.translate(ppx, ppy + 5);
              ctx.scale(1, uprightScaleY);
              if (useProceduralGrimeProp) {
                const subRoll = unitHash2D(gx, gy, 8821);
                if (subRoll < 0.28) {
                  // Rusted iron palisade spikes
                  ctx.fillStyle = '#090B10';
                  ctx.fillRect(-8, -3, 16, 4);
                  ctx.fillStyle = '#47362A';
                  ctx.fillRect(-7, -2, 14, 2);
                  for (const sx of [-5, -1, 4]) {
                    ctx.fillStyle = '#57534E';
                    ctx.fillRect(sx, -11, 2, 10);
                    ctx.fillStyle = '#7C2D12';
                    ctx.fillRect(sx, -10, 1, 4);
                  }
                } else if (subRoll < 0.54) {
                  // Extinguished smoking brazier with cold ash
                  ctx.fillStyle = '#1E232B';
                  ctx.fillRect(-5, -8, 10, 7);
                  ctx.fillStyle = '#333C48';
                  ctx.fillRect(-6, -10, 12, 3);
                  ctx.fillStyle = '#57534E';
                  ctx.fillRect(-4, -11, 8, 2);
                  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
                  ctx.fillRect(-1, -15, 2, 3);
                } else if (subRoll < 0.8) {
                  // Overturned splintered cartwheel & cracked barrel
                  ctx.fillStyle = '#2B190E';
                  ctx.fillRect(-7, -6, 6, 6);
                  ctx.fillStyle = '#4A2B18';
                  ctx.fillRect(-6, -5, 4, 4);
                  ctx.fillStyle = '#334155';
                  ctx.fillRect(-7, -4, 6, 1);
                  ctx.fillStyle = '#3B2314';
                  ctx.beginPath();
                  ctx.arc(4, -3, 4.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#1A130E';
                  ctx.beginPath();
                  ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
                  ctx.fill();
                } else {
                  // Dark mire puddle & weathered bone shard
                  ctx.fillStyle = 'rgba(12, 18, 22, 0.58)';
                  ctx.beginPath();
                  ctx.ellipse(0, -2, 8, 4, 0.2, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.fillStyle = '#9CA3AF';
                  ctx.fillRect(-3, -3, 5, 1.5);
                  ctx.fillRect(-4, -4, 2, 2);
                }
              } else {
                drawHdEnvSprite(ctx, propKey, -propSize / 2, -propSize + 2, propSize, propSize, flipProp, propFilter);
              }
              ctx.restore();
            },
          });
        }
      }

      // 5B-3. Y-Sorted Tall Dark-Fantasy Corridor Silhouettes & Diegetic World Cues
      if (s.isThemedZone || s.isGauntletFloor) {
        const occupiedSilTiles = new Set<number>();
        for (const node of s.activeNodes) {
          occupiedSilTiles.add((Math.round(node.y) << 12) | Math.round(node.x));
        }
        for (const ent of s.entities) {
          if (!ent.defeated) {
            occupiedSilTiles.add((Math.round(ent.y) << 12) | Math.round(ent.x));
          }
        }
        occupiedSilTiles.add((s.heroPos.y << 12) | s.heroPos.x);

        const primaryExitNode =
          s.activeNodes.find(
            (n) =>
              n.kind === 'portal' &&
              (n.id.startsWith('gauntlet-stairs-') || n.id.startsWith('zone-exit-'))
          ) ?? null;

        for (const vc of visibleLandCells) {
          const { cell, center, fog, dist } = vc;
          if (!cell.walkable || cell.obstacle || cell.tile === 'water') continue;
          const gx = cell.x;
          const gy = cell.y;
          if (occupiedSilTiles.has((gy << 12) | gx)) continue;

          const northSolid = Boolean(
            s.mapGrid[gy - 1]?.[gx]?.obstacle || s.mapGrid[gy - 1]?.[gx]?.tile === 'mountain'
          );
          const westSolid = Boolean(
            s.mapGrid[gy]?.[gx - 1]?.obstacle || s.mapGrid[gy]?.[gx - 1]?.tile === 'mountain'
          );
          const eastSolid = Boolean(
            s.mapGrid[gy]?.[gx + 1]?.obstacle || s.mapGrid[gy]?.[gx + 1]?.tile === 'mountain'
          );
          const southSolid = Boolean(
            s.mapGrid[gy + 1]?.[gx]?.obstacle || s.mapGrid[gy + 1]?.[gx]?.tile === 'mountain'
          );
          const alongEdge = northSolid || westSolid || eastSolid;
          if (!alongEdge || (westSolid && eastSolid) || (northSolid && southSolid)) continue;

          // ~2.6% deterministic tall dark-fantasy silhouette accents anchored to edges
          const silRoll = unitHash2D(gx, gy, 9137);
          if (silRoll >= 0.026) continue;
          if (
            unitHash2D(gx - 1, gy, 9137) < 0.026 ||
            unitHash2D(gx, gy - 1, 9137) < 0.026
          ) {
            continue;
          }

          const kindRoll = unitHash2D(gx, gy, 9419);
          const silKind: DarkFantasySilhouetteKind = s.isGauntletFloor
            ? kindRoll < 0.45
              ? 'iron_lamppost'
              : kindRoll < 0.78
                ? 'aqueduct_pier'
                : 'tattered_banner'
            : kindRoll < 0.28
              ? 'iron_lamppost'
              : kindRoll < 0.56
                ? 'tattered_banner'
                : kindRoll < 0.82
                  ? 'gnarled_dead_tree'
                  : 'aqueduct_pier';

          const silWx = center.x + (westSolid ? -6 : eastSolid ? 6 : 0);
          const silWy = center.y + (northSolid ? -5 : 0);
          const silSortY = silWy + TILE_PX * 0.24;
          const baseSilAlpha =
            fog >= 2 && dist <= proximityRadius
              ? 1
              : fog >= 2 && dist <= maxViewRadius
                ? 0.68
                : 0.42;
          const silAlpha = computeOverhangFadeAlpha(
            heroWorld.x,
            heroWorld.y,
            silWx,
            silSortY,
            13,
            24,
            baseSilAlpha
          );

          if (silKind === 'iron_lamppost' && fog > 0) {
            visibleBrazierLights.push({
              wx: silWx,
              wy: silWy - 14,
              isAstral: Boolean(s.isGauntletFloor || s.isAstralSpireRealm),
              phase: unitHash2D(gx, gy, 9721) * Math.PI * 2,
            });
          }

          actorQueue.push({
            sortY: silSortY,
            draw: () => {
              drawDarkFantasySilhouetteProp(
                ctx,
                silKind,
                silWx - camX,
                silWy - camY,
                uprightScaleY,
                silAlpha,
                isNight,
                Boolean(s.isGauntletFloor || s.isAstralSpireRealm),
                nowMs,
                kindRoll,
                s.prefersReducedMotion
              );
            },
          });
        }

        // Diegetic World Cues: Pulsing ground rune rings under landmarks + drifting wind/mist threads toward the zone exit
        for (const node of s.activeNodes) {
          if (node.x < startCol || node.x > endCol || node.y < startRow || node.y > endRow) continue;
          const nFog = s.fogGrid[node.y]?.[node.x] ?? 0;
          if (nFog === 0) continue;
          const isPoi =
            node.kind === 'shrine' ||
            node.kind === 'obelisk' ||
            node.kind === 'portal' ||
            node.kind === 'summoning_pad' ||
            (node.kind === 'chest' && !(s.hero.openedChestIds ?? []).includes(node.id));
          if (!isPoi) continue;

          const nDist = Math.hypot(node.x + 0.5 - heroFloatX, node.y + 0.5 - heroFloatY);
          if (nDist > maxViewRadius) continue;

          const nCenter = getCellCentroid(node.x, node.y, TILE_PX);
          const nScreenX = nCenter.x - camX;
          const nScreenY = nCenter.y - camY;
          const pulse = s.prefersReducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(nowMs * 0.004 + node.x);
          const isPadOccupied =
            node.kind === 'summoning_pad' &&
            s.entities.some((e) => !e.defeated && e.isPadSummon && e.x === node.x && e.y === node.y);
          const runeColor =
            node.kind === 'summoning_pad'
              ? isPadOccupied
                ? '244, 63, 94'
                : '192, 132, 252'
              : node.kind === 'portal'
                ? node.id.startsWith('gauntlet-stairs-')
                  ? '196, 181, 253'
                  : '56, 189, 248'
                : node.kind === 'shrine'
                  ? '52, 211, 153'
                  : node.kind === 'chest'
                    ? '251, 191, 36'
                    : '167, 139, 250';

          ctx.save();
          ctx.strokeStyle = `rgba(${runeColor}, ${(0.42 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.ellipse(nScreenX, nScreenY + 4, 15 + pulse * 2.5, 6.5 + pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        if (primaryExitNode && !s.prefersReducedMotion) {
          const exDx = primaryExitNode.x + 0.5 - heroFloatX;
          const exDy = primaryExitNode.y + 0.5 - heroFloatY;
          const exLen = Math.hypot(exDx, exDy);
          if (exLen > 2.2) {
            const dirX = exDx / exLen;
            const dirY = exDy / exLen;
            ctx.save();
            for (let wi = 0; wi < 4; wi++) {
              const phase = ((nowMs * 0.00055 + wi * 0.25) % 1);
              const baseAngle = wi * 1.57 + 0.4;
              const startX = heroWorld.x - camX + Math.cos(baseAngle) * 28;
              const startY = heroWorld.y - camY + Math.sin(baseAngle) * 18;
              const drift = phase * 34;
              const x0 = startX + dirX * drift;
              const y0 = startY + dirY * drift;
              const x1 = x0 + dirX * 14;
              const y1 = y0 + dirY * 14;
              const alpha = Math.sin(phase * Math.PI) * 0.34;
              ctx.strokeStyle = s.isGauntletFloor
                ? `rgba(196, 181, 253, ${alpha.toFixed(3)})`
                : `rgba(203, 213, 225, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.quadraticCurveTo((x0 + x1) * 0.5 + dirY * 4, (y0 + y1) * 0.5 - dirX * 4, x1, y1);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      }

      // 5C. Clustered Overworld Landmarks (Ruined arches, watchtowers, shrines, wagons, campfires, signposts)
      for (const lm of visibleClusteredLandmarks) {
        const lmSortY = lm.center.y + TILE_PX * 0.14;
        const isTallLandmark =
          lm.landmark.kind === 'ruined_arch' ||
          lm.landmark.kind === 'watchtower_ruin' ||
          lm.landmark.kind === 'wayside_shrine';
        const baseLmAlpha =
          lm.fog >= 2 && lm.dist <= proximityRadius
            ? 1
            : lm.fog >= 2 && lm.dist <= maxViewRadius
              ? 0.64
              : 0.4;
        const lmAlpha = isTallLandmark
          ? computeOverhangFadeAlpha(
              heroWorld.x,
              heroWorld.y,
              lm.center.x,
              lmSortY,
              12,
              20,
              baseLmAlpha
            )
          : baseLmAlpha;
        actorQueue.push({
          sortY: lmSortY,
          draw: () => {
            const lmx = lm.center.x - camX;
            const lmy = lm.center.y - camY;
            ctx.save();
            ctx.translate(lmx, lmy);
            ctx.scale(1, uprightScaleY);
            drawClusteredLandmark(
              ctx,
              lm.landmark,
              0,
              0,
              TILE_PX,
              isNight,
              nowMs,
              s.prefersReducedMotion,
              lm.onCooldown,
              lmAlpha
            );
            ctx.restore();
          },
        });
      }

      // 5D. Maritime Port Buildings & Architectural Structures (Y-sorted with overhang transparency)
      for (const st of visiblePorts) {
        const portSortY = st.center.y + TILE_PX * 0.22;
        const portFade = computeOverhangFadeAlpha(
          heroWorld.x,
          heroWorld.y,
          st.center.x,
          portSortY,
          14,
          26,
          1
        );
        actorQueue.push({
          sortY: portSortY,
          draw: () => {
            const psx = st.center.x - camX;
            const psy = st.center.y - camY;
            ctx.save();
            if (portFade < 0.99) ctx.globalAlpha = portFade;
            ctx.translate(psx, psy);
            ctx.scale(1, uprightScaleY);
            ctx.translate(-psx, -psy);
            renderArchitecturalStructure(
              ctx,
              st.cell,
              st.center,
              camX,
              camY,
              waterPhase,
              flamePhase,
              nowMs,
              s.prefersReducedMotion,
              s.hero.fountainCooldowns,
              s.activeNodes,
              s.shrineCooldowns,
              isNight,
              Boolean(s.isTownMap)
            );
            ctx.restore();
            const portShadow = getTileShadowAlpha(st.fog, st.dist) * 0.88;
            if (portShadow > 0) {
              traceGroundCell(st.cell.x, st.cell.y);
              ctx.fillStyle = `rgba(0, 0, 0, ${portShadow.toFixed(2)})`;
              ctx.fill();
            }
          },
        });
      }

      for (const st of visibleStructures) {
        if (s.hero.tier < 10 && st.cell.tile === 'gates_tartarus') {
          continue;
        }
        const stSortY = st.center.y + TILE_PX * 0.22;
        const stFade = computeOverhangFadeAlpha(
          heroWorld.x,
          heroWorld.y,
          st.center.x,
          stSortY,
          15,
          28,
          1
        );
        actorQueue.push({
          sortY: stSortY,
          draw: () => {
            const ssx = st.center.x - camX;
            const ssy = st.center.y - camY;
            ctx.save();
            if (stFade < 0.99) ctx.globalAlpha = stFade;
            ctx.translate(ssx, ssy);
            ctx.scale(1, uprightScaleY);
            ctx.translate(-ssx, -ssy);
            renderArchitecturalStructure(
              ctx,
              st.cell,
              st.center,
              camX,
              camY,
              waterPhase,
              flamePhase,
              nowMs,
              s.prefersReducedMotion,
              s.hero.fountainCooldowns,
              s.activeNodes,
              s.shrineCooldowns,
              isNight,
              Boolean(s.isTownMap),
              Boolean(s.isPaleBastionRealm),
              Boolean(s.isAstralSpireRealm),
              Boolean(s.isGauntletFloor),
              Boolean(s.gauntletStairsUnlocked),
              s.mapGrid
            );
            ctx.restore();
            const structShadow = getTileShadowAlpha(st.fog, st.dist) * 0.88;
            if (structShadow > 0) {
              traceGroundCell(st.cell.x, st.cell.y);
              ctx.fillStyle = `rgba(0, 0, 0, ${structShadow.toFixed(2)})`;
              ctx.fill();
            }
          },
        });
      }

      // Regional Overworld Treasure Chests (frustum-culled to camera bounds)
      const chestNodes = s.activeNodes.filter((n) => n.kind === 'chest');
      for (const chest of chestNodes) {
        if (chest.x < startCol || chest.x > endCol || chest.y < startRow || chest.y > endRow) continue;
        const chestFog = s.fogGrid[chest.y]?.[chest.x] ?? 0;
        if (chestFog === 0) continue;
        const chestDist = Math.hypot(chest.x + 0.5 - heroFloatX, chest.y + 0.5 - heroFloatY);
        if (chestDist > maxViewRadius) continue;
        const inProximity = chestDist <= proximityRadius;
        const isOpened = (s.hero.openedChestIds ?? []).includes(chest.id);
        const cCenter = getCellCentroid(chest.x, chest.y, TILE_PX);

        actorQueue.push({
          sortY: cCenter.y - 1,
          draw: () => {
            const chx = cCenter.x - camX;
            const chy = cCenter.y - camY;
            ctx.save();
            if (!inProximity) ctx.globalAlpha = 0.42;
            ctx.translate(chx, chy + 3);
            ctx.scale(1, uprightScaleY);
            renderTreasureChest64(
              ctx,
              0,
              -3,
              isOpened,
              nowMs,
              s.prefersReducedMotion,
              chest.chestTheme === 'frostbound' || chest.id.startsWith('rand-chest-frostbound-')
            );
            ctx.restore();
          },
        });
      }

      // Visible Mobs & Bosses (strict viewport frustum culling before motion/scaling math)
      const entityLerpAlpha = Math.min(1, 14 * dt);
      for (const ent of s.entities) {
        if (ent.defeated) continue;
        const rt =
          !s.isMultiplayerGuest && !s.isTownMap
            ? monsterAiMapRef.current.get(ent.id)
            : undefined;
        const mobFx = rt ? rt.fx : ent.x + 0.5;
        const mobFy = rt ? rt.fy : ent.y + 0.5;
        const mobTx = Math.floor(mobFx);
        const mobTy = Math.floor(mobFy);
        if (mobTx < startCol - 1 || mobTx > endCol + 1 || mobTy < startRow - 1 || mobTy > endRow + 1) continue;
        const entFog = s.fogGrid[mobTy]?.[mobTx] ?? s.fogGrid[ent.y]?.[ent.x] ?? 0;
        if (entFog === 0) continue;

        const entDist = Math.hypot(mobFx - heroFloatX, mobFy - heroFloatY);
        if (entDist > maxViewRadius) continue;
        const inProximity = entDist <= proximityRadius;

        const motion = getMobAsyncMotion(ent, nowMs, TILE_PX, s.prefersReducedMotion);
        let mPos = rt
          ? getContinuousWorldPos(rt.fx, rt.fy, TILE_PX)
          : getMobWorldPos(ent, TILE_PX, isTileWalkable);
        if (s.isMultiplayerGuest) {
          const targetFx = ent.x + 0.5;
          const targetFy = ent.y + 0.5;
          const prevLerp = entityLerpMapRef.current.get(ent.id);
          if (!prevLerp || Math.hypot(targetFx - prevLerp.fx, targetFy - prevLerp.fy) > 6) {
            entityLerpMapRef.current.set(ent.id, { fx: targetFx, fy: targetFy });
          } else {
            prevLerp.fx += (targetFx - prevLerp.fx) * entityLerpAlpha;
            prevLerp.fy += (targetFy - prevLerp.fy) * entityLerpAlpha;
          }
          const lerped = entityLerpMapRef.current.get(ent.id)!;
          mPos = getContinuousWorldPos(lerped.fx, lerped.fy, TILE_PX);
        }
        const rtSpeed = rt ? Math.hypot(rt.vx, rt.vy) : 0;
        const rtMoving = Boolean(rt && rtSpeed > 0.12);
        const walkIntensity = rtMoving ? Math.min(1.12, rtSpeed / 2.15) : 0;
        const drawCx = mPos.x + (rt ? 0 : motion.dx);
        const drawCy = mPos.y + (rt ? 0 : motion.dy);
        const walkCycle = rt ? rt.walkCycle : 0;
        const walkBobY =
          rtMoving && !s.prefersReducedMotion
            ? -Math.abs(Math.sin(walkCycle)) * (ent.isBoss || ent.isRaid ? 1.85 : 2.25) * Math.min(1, walkIntensity)
            : motion.bobY;
        const walkStretch =
          rtMoving && !s.prefersReducedMotion
            ? Math.sin(walkCycle * 2) * (ent.isBoss || ent.isRaid ? 0.042 : 0.058) * Math.min(1, walkIntensity)
            : 0;
        const mobScaleX = rtMoving ? 1 - walkStretch : motion.scaleX;
        const mobScaleY = rtMoving ? 1 + walkStretch : motion.scaleY;
        const mobTilt =
          s.prefersReducedMotion
            ? 0
            : rtMoving
              ? Math.cos(walkCycle) * (ent.isBoss || ent.isRaid ? 0.045 : 0.068) * Math.min(1, walkIntensity) * (rt!.vx < -0.05 ? -1 : 1)
              : Math.sin(nowMs * 0.0022 + (ent.x * 0.73 + ent.y * 1.19)) * 0.012;
        const liftRatio = s.prefersReducedMotion ? 0 : Math.min(1, Math.abs(walkBobY) / 2.25);
        const shadowPulse = 1 - liftRatio * 0.18;
        const shadowAlphaScale = 1 - liftRatio * 0.24;
        const spriteFacingLeft = rt ? rt.facingLeft : motion.facingLeft;
        const spriteSize = getEntityOverworldSpriteSize(ent);
        const offset = Math.floor((TILE_PX - spriteSize) / 2);
        const ex = drawCx - TILE_PX / 2 - camX;
        const ey = drawCy - TILE_PX / 2 - camY;
        if (ex < -spriteSize - 18 || ex > effW + spriteSize + 18 || ey < -spriteSize - 18 || ey > effH + spriteSize + 18) {
          continue;
        }

        actorQueue.push({
          sortY: drawCy,
          draw: () => {
            ctx.save();
            if (!inProximity) {
              ctx.globalAlpha = 0.36;
            }

            if (ent.isRaid && inProximity) {
              const centerScreenX = drawCx - camX;
              const centerScreenY = Math.round(ey + offset + motion.bobY + spriteSize * 0.52);
              const pulse = s.prefersReducedMotion ? 1 : 0.85 + Math.sin(nowMs * 0.0055) * 0.15;

              // Glowing cosmic summoning seal at base (scaled 0.5x to match Raid overworld footprint)
              ctx.fillStyle = `rgba(251, 191, 36, ${(0.24 * pulse).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(centerScreenX, ey + offset + spriteSize - 2, 12, 4, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = `rgba(217, 70, 239, ${(0.62 * pulse).toFixed(3)})`;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.ellipse(centerScreenX, ey + offset + spriteSize - 2, 15, 5, 0, 0, Math.PI * 2);
              ctx.stroke();

              // Radiating 64-bit astral & golden light halo behind Raid Boss
              const auraGrad = ctx.createRadialGradient(
                centerScreenX,
                centerScreenY,
                3,
                centerScreenX,
                centerScreenY,
                24
              );
              auraGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.28 * pulse).toFixed(3)})`);
              auraGrad.addColorStop(0.55, `rgba(192, 132, 252, ${(0.16 * pulse).toFixed(3)})`);
              auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = auraGrad;
              ctx.beginPath();
              ctx.arc(centerScreenX, centerScreenY, 24, 0, Math.PI * 2);
              ctx.fill();

              // Orbiting 64-bit Light Particles
              const particleCount = 10;
              for (let pi = 0; pi < particleCount; pi++) {
                const phase = s.prefersReducedMotion ? pi / particleCount : ((nowMs * 0.0011 + pi / particleCount) % 1);
                const angle = (pi / particleCount) * Math.PI * 2 + (s.prefersReducedMotion ? 0 : nowMs * 0.0014);
                const radius = 11 + phase * 11;
                const px = Math.round(centerScreenX + Math.cos(angle) * radius);
                const py = Math.round(centerScreenY + Math.sin(angle) * (radius * 0.72) - phase * 5);
                const pAlpha = Math.max(0.12, 1 - phase * 0.88);
                ctx.fillStyle =
                  pi % 2 === 0
                    ? `rgba(253, 224, 71, ${pAlpha.toFixed(2)})`
                    : `rgba(192, 132, 252, ${pAlpha.toFixed(2)})`;
                const pSize = pi % 3 === 0 ? 2 : 1.5;
                ctx.fillRect(px, py, pSize, pSize);
              }
            } else if (ent.isBoss && inProximity) {
              if (ent.enemyId === 'hippocampus_boss') {
                const centerScreenX = drawCx - camX;
                const baseScreenY = ey + offset + spriteSize - 1;
                const emergeAge = ent.emergedAtMs ? Math.max(0, nowMs - ent.emergedAtMs) : 99999;
                const emergeBoost = emergeAge < 3200 ? 1 + (1 - emergeAge / 3200) * 0.75 : 1;
                const wavePhase = s.prefersReducedMotion ? 0 : (nowMs * 0.0055) % (Math.PI * 2);
                const pulse = s.prefersReducedMotion ? 1 : 0.82 + Math.sin(wavePhase) * 0.18;

                // Outer crashing cobalt tide surge ring
                ctx.strokeStyle = `rgba(56, 189, 248, ${(0.62 * pulse).toFixed(2)})`;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.ellipse(
                  centerScreenX,
                  baseScreenY,
                  Math.round(12 * emergeBoost),
                  Math.round(4.2 * emergeBoost),
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();

                // Inner sea-green & foam splash basin
                ctx.fillStyle = `rgba(14, 165, 233, ${(0.34 * pulse).toFixed(2)})`;
                ctx.beginPath();
                ctx.ellipse(
                  centerScreenX,
                  baseScreenY,
                  Math.round(9.5 * emergeBoost),
                  Math.round(3.2 * emergeBoost),
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();

                // Symmetrical 64-bit curling pixel wave crests + breaking foam droplets
                const crestCount = 6;
                for (let wi = 0; wi < crestCount; wi++) {
                  const side = wi < crestCount / 2 ? -1 : 1;
                  const idxOnSide = wi % (crestCount / 2);
                  const prog = s.prefersReducedMotion
                    ? 0.45
                    : (nowMs * 0.0018 + idxOnSide * 0.33) % 1;
                  const spreadX = side * (6 + prog * 7.5 * emergeBoost);
                  const arcY = -Math.sin(prog * Math.PI) * (6.5 * emergeBoost) + prog * 1.5;
                  const wx = Math.round(centerScreenX + spreadX);
                  const wy = Math.round(baseScreenY + arcY - 2);
                  ctx.fillStyle = prog < 0.45 ? '#E0F2FE' : prog < 0.78 ? '#38BDF8' : '#1D4ED8';
                  ctx.fillRect(wx, wy, 2, 2);
                  if (idxOnSide === 0) {
                    ctx.fillStyle = '#BAE6FD';
                    ctx.fillRect(wx - side * 2, wy + 1, 2, 1.5);
                  }
                }
              } else if (ent.isWorldEvent) {
                const centerScreenX = drawCx - camX;
                const centerScreenY = Math.round(ey + offset + motion.bobY + spriteSize * 0.55);
                const pulse = s.prefersReducedMotion ? 1 : 0.82 + Math.sin(nowMs * 0.0055) * 0.18;
                ctx.fillStyle = `rgba(225, 29, 72, ${(0.28 * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 10, 3.4, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(253, 224, 71, ${(0.7 * pulse).toFixed(3)})`;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 13, 4.4, 0, 0, Math.PI * 2);
                ctx.stroke();

                const evGrad = ctx.createRadialGradient(
                  centerScreenX,
                  centerScreenY,
                  2,
                  centerScreenX,
                  centerScreenY,
                  20
                );
                evGrad.addColorStop(0, `rgba(251, 113, 133, ${(0.3 * pulse).toFixed(3)})`);
                evGrad.addColorStop(0.6, `rgba(251, 191, 36, ${(0.14 * pulse).toFixed(3)})`);
                evGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = evGrad;
                ctx.beginPath();
                ctx.arc(centerScreenX, centerScreenY, 20, 0, Math.PI * 2);
                ctx.fill();
              } else if (ent.seasonalEventId === 'midwinter' && ent.isBoss) {
                const centerScreenX = drawCx - camX;
                const centerScreenY = Math.round(ey + offset + motion.bobY + spriteSize * 0.55);
                const pulse = s.prefersReducedMotion ? 1 : 0.8 + Math.sin(nowMs * 0.005) * 0.2;
                ctx.fillStyle = `rgba(14, 116, 144, ${(0.32 * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 11, 3.8, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(245, 185, 66, ${(0.78 * pulse).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 14, 4.8, 0, 0, Math.PI * 2);
                ctx.stroke();

                const mwGrad = ctx.createRadialGradient(
                  centerScreenX,
                  centerScreenY,
                  2,
                  centerScreenX,
                  centerScreenY,
                  22
                );
                mwGrad.addColorStop(0, `rgba(103, 232, 249, ${(0.34 * pulse).toFixed(3)})`);
                mwGrad.addColorStop(0.6, `rgba(245, 185, 66, ${(0.14 * pulse).toFixed(3)})`);
                mwGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = mwGrad;
                ctx.beginPath();
                ctx.arc(centerScreenX, centerScreenY, 22, 0, Math.PI * 2);
                ctx.fill();
              } else if (ent.isRimeTouched) {
                const centerScreenX = drawCx - camX;
                const pulse = s.prefersReducedMotion ? 1 : 0.82 + Math.sin(nowMs * 0.0045) * 0.18;
                ctx.fillStyle = `rgba(56, 189, 248, ${(0.24 * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 7.5, 2.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(165, 243, 252, ${(0.62 * pulse).toFixed(3)})`;
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 9.2, 3.1, 0, 0, Math.PI * 2);
                ctx.stroke();
              } else if (ent.isBloodMoonBossSpawn) {
                const centerScreenX = drawCx - camX;
                const centerScreenY = Math.round(ey + offset + motion.bobY + spriteSize * 0.55);
                const pulse = s.prefersReducedMotion ? 1 : 0.8 + Math.sin(nowMs * 0.006) * 0.2;
                ctx.fillStyle = `rgba(185, 28, 28, ${(0.34 * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 9.5, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(248, 113, 113, ${(0.78 * pulse).toFixed(3)})`;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.ellipse(centerScreenX, ey + offset + spriteSize - 1, 12, 4.1, 0, 0, Math.PI * 2);
                ctx.stroke();

                const bmGrad = ctx.createRadialGradient(
                  centerScreenX,
                  centerScreenY,
                  2,
                  centerScreenX,
                  centerScreenY,
                  18
                );
                bmGrad.addColorStop(0, `rgba(239, 68, 68, ${(0.3 * pulse).toFixed(3)})`);
                bmGrad.addColorStop(0.65, `rgba(127, 29, 29, ${(0.16 * pulse).toFixed(3)})`);
                bmGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = bmGrad;
                ctx.beginPath();
                ctx.arc(centerScreenX, centerScreenY, 18, 0, Math.PI * 2);
                ctx.fill();
              } else {
                const shadowSpread = (1 + (mobScaleX - 1) * 1.4) * shadowPulse;
                const bossFootX = drawCx - camX + (rtMoving ? 0 : motion.jitterDx * 0.5);
                const bossFootY = ey + offset + spriteSize - 1;
                drawSoftDropShadow(
                  ctx,
                  bossFootX,
                  bossFootY + 0.5,
                  8.6 * shadowSpread,
                  2.9 * shadowPulse,
                  0.56 * shadowAlphaScale
                );
                ctx.fillStyle = `rgba(212, 162, 76, ${(0.28 * shadowAlphaScale).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(
                  bossFootX,
                  bossFootY,
                  7 * shadowSpread,
                  2.2 * shadowPulse,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
            } else if (ent.isRoamingChampion) {
              const centerScreenX = drawCx - camX;
              const champFootY = ey + offset + spriteSize - 1;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0065) * 0.22;
              drawSoftDropShadow(
                ctx,
                centerScreenX,
                champFootY + 0.6,
                10.2 * shadowPulse,
                3.4 * shadowPulse,
                0.56 * shadowAlphaScale
              );
              ctx.fillStyle = `rgba(217, 119, 6, ${(0.32 * pulse).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(centerScreenX, champFootY, 8.8 * shadowPulse, 2.9 * shadowPulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = `rgba(253, 224, 71, ${(0.86 * pulse).toFixed(3)})`;
              ctx.lineWidth = 1.05;
              ctx.beginPath();
              ctx.ellipse(centerScreenX, champFootY, 10.8 * shadowPulse, 3.6 * shadowPulse, 0, 0, Math.PI * 2);
              ctx.stroke();

              // Subtle orbiting amber Champion ember sparks
              if (!s.prefersReducedMotion) {
                for (let ei = 0; ei < 3; ei++) {
                  const ePhase = (nowMs * 0.0018 + ei / 3) % 1;
                  const eAng = nowMs * 0.0022 + (ei * Math.PI * 2) / 3;
                  const exMote = Math.round(centerScreenX + Math.cos(eAng) * 9.5);
                  const eyMote = Math.round(champFootY - 4 - ePhase * 11 + Math.sin(eAng) * 2.4);
                  ctx.fillStyle = `rgba(253, 224, 71, ${(0.72 * (1 - ePhase)).toFixed(2)})`;
                  ctx.fillRect(exMote, eyMote, 1.5, 1.5);
                }
              }
            } else {
              const shadowSpread = (1 + (mobScaleX - 1) * 1.4) * shadowPulse;
              const mobFootScreenX = drawCx - camX + (rtMoving ? 0 : motion.jitterDx * 0.4);
              const mobFootScreenY = ey + offset + spriteSize - 0.5;
              // Soft grounded 2.5D contact shadow anchoring each roaming monster to the terrain
              drawSoftDropShadow(
                ctx,
                mobFootScreenX,
                mobFootScreenY,
                6.4 * shadowSpread,
                2.4 * shadowPulse,
                0.56 * shadowAlphaScale
              );

              // Crimson pack-aggro rush ring while actively charging the player
              if (rt && (rt.behavior === 'chase' || rt.behavior === 'intercept')) {
                const rushPulse = s.prefersReducedMotion
                  ? 0.85
                  : 0.65 + Math.sin(nowMs * 0.014) * 0.35;
                ctx.strokeStyle = `rgba(248, 113, 113, ${(0.76 * rushPulse).toFixed(3)})`;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.ellipse(mobFootScreenX, mobFootScreenY, 7.2, 2.7, 0, 0, Math.PI * 2);
                ctx.stroke();
              }
            }

            // Emergence ground ripple ring when an ambush/shrine/warband mob spawns in
            if (ent.emergedAtMs && inProximity) {
              const emergeAge = nowMs - ent.emergedAtMs;
              if (emergeAge >= 0 && emergeAge < 950) {
                const t = emergeAge / 950;
                const emergeCx = drawCx - camX;
                const emergeCy = ey + offset + spriteSize - 0.5;
                ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - t) * 0.85).toFixed(3)})`;
                ctx.lineWidth = 1.4 - t * 0.6;
                ctx.beginPath();
                ctx.ellipse(emergeCx, emergeCy, 5 + t * 14, 2 + t * 5, 0, 0, Math.PI * 2);
                ctx.stroke();
              }
            }

            const footCenterX = ex + offset + spriteSize / 2 + (rtMoving ? 0 : motion.jitterDx);
            const footY = ey + offset + spriteSize + walkBobY + (rtMoving ? 0 : motion.jitterDy);
            const mobDir4 = rt
              ? resolveDirection4FromVector(rt.vx, rt.vy, rt.facingLeft ? 'left' : 'right', 0.04)
              : spriteFacingLeft
                ? 'left'
                : 'right';
            ctx.save();
            ctx.translate(footCenterX, footY);
            if (mobTilt !== 0) {
              ctx.rotate(mobTilt);
            }
            ctx.scale((spriteFacingLeft ? -1 : 1) * mobScaleX, mobScaleY * uprightScaleY);
            if (!inProximity) {
              // Dark shadow silhouette when lurking at outer torchlight edge
              ctx.filter = 'brightness(0.32) contrast(1.22)';
            } else if (mobDir4 === 'up') {
              // Subtle cool rear-facing depth shade when walking north away from camera
              ctx.filter = 'brightness(0.86) saturate(0.92)';
            }
            drawPixelSprite(
              ctx,
              ent.sprite,
              Math.round(-spriteSize / 2),
              -spriteSize,
              spriteSize
            );
            ctx.filter = 'none';
            if (!inProximity) {
              // Faint glowing eyes peeking out from the light-edge shadow
              const glintPulse = s.prefersReducedMotion ? 0.85 : 0.65 + Math.sin(nowMs * 0.008 + ent.x) * 0.35;
              ctx.fillStyle = ent.isBoss || ent.isRoamingChampion
                ? `rgba(251, 191, 36, ${glintPulse.toFixed(2)})`
                : `rgba(248, 113, 113, ${glintPulse.toFixed(2)})`;
              const eyeY = -Math.round(spriteSize * 0.68);
              ctx.fillRect(1, eyeY, 1.8, 1.4);
              ctx.fillRect(4, eyeY, 1.8, 1.4);
            }
            ctx.restore();

            // Subtle audio tension pulse when approaching an undefeated Champion or Boss at light's edge
            if (
              (ent.isBoss || ent.isRoamingChampion) &&
              entDist <= maxViewRadius * 0.92 &&
              !s.isTownMap &&
              nowMs - lastDangerPulseMsRef.current > 4600
            ) {
              lastDangerPulseMsRef.current = nowMs;
              soundFx.playDangerProximityPulse(Boolean(ent.isBoss));
            }

            if (s.showCollisionOverlay) {
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 1;
              const boxSize = ent.isRaid ? 18 : ent.isBoss ? 9 : 5;
              ctx.strokeRect(
                ex + offset + (spriteSize - boxSize) / 2,
                ey + offset + spriteSize - boxSize,
                boxSize,
                boxSize
              );
            }
            ctx.restore();
          },
        });
      }

      // Live Overworld Dynamic Event World Anchors (Cursed Shrine sigil / Vanguard Rescue wayfarer)
      if (s.activeLiveEvent && (s.activeLiveEvent.kind === 'cursed_shrine' || s.activeLiveEvent.kind === 'vanguard_rescue')) {
        const ev = s.activeLiveEvent;
        const ax = ev.anchorPos.x;
        const ay = ev.anchorPos.y;
        const aFog = s.fogGrid[ay]?.[ax] ?? 0;
        const aDist = Math.hypot(ax + 0.5 - heroFloatX, ay + 0.5 - heroFloatY);
        if (aFog > 0 && aDist <= maxViewRadius) {
          const aCenter = getCellCentroid(ax, ay, TILE_PX);
          actorQueue.push({
            sortY: aCenter.y,
            draw: () => {
              const sx = aCenter.x - camX;
              const sy = aCenter.y - camY;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.006) * 0.22;
              if (ev.kind === 'cursed_shrine') {
                const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 18);
                glow.addColorStop(0, `rgba(168, 85, 247, ${(0.42 * pulse).toFixed(3)})`);
                glow.addColorStop(0.65, `rgba(126, 34, 206, ${(0.22 * pulse).toFixed(3)})`);
                glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(sx, sy, 18, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = `rgba(216, 180, 254, ${(0.88 * pulse).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.ellipse(sx, sy + 2, 11.5, 4.2, 0, 0, Math.PI * 2);
                ctx.stroke();

                drawSoftDropShadow(ctx, sx, sy + 4, 7, 2.5, 0.52);
                ctx.fillStyle = '#3B2F4A';
                ctx.fillRect(Math.round(sx - 4), Math.round(sy - 8), 8, 10);
                ctx.fillStyle = '#C084FC';
                ctx.fillRect(Math.round(sx - 2), Math.round(sy - 6), 4, 4);
              } else {
                const glow = ctx.createRadialGradient(sx, sy + 2, 2, sx, sy + 2, 14);
                glow.addColorStop(0, `rgba(52, 211, 153, ${(0.36 * pulse).toFixed(3)})`);
                glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(sx, sy + 2, 14, 0, Math.PI * 2);
                ctx.fill();

                drawSoftDropShadow(ctx, sx, sy + 6, 7.2, 2.6, 0.54);
                ctx.strokeStyle = `rgba(110, 231, 183, ${(0.78 * pulse).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.ellipse(sx, sy + 6, 9, 3, 0, 0, Math.PI * 2);
                ctx.stroke();

                ctx.save();
                ctx.translate(sx, sy + 6);
                ctx.scale(1, uprightScaleY);
                drawPixelSprite(ctx, 'duelist_avalon_herald', -10, -20, 20);
                ctx.restore();
              }
            },
          });
        }
      }

      // Quest Giver NPCs & Regional Duelists (Town-bound non-combat NPCs)
      const horsemanTrack = getHorsemanTrackingInfo(s.hero);
      const taweretMarkerState = getTaweretIndicatorState(s.hero);
      const horsemanMarkerState = getHorsemanIndicatorState(s.hero);
      const vanHelsingMarkerState = getVanHelsingIndicatorState(s.hero);
      const forgeMasterMarkerState = getForgeMasterIndicatorState(s.hero);
      const aquariusMarkerState = getAquariusIndicatorState(s.hero);
      const questNpcs: {
        x: number;
        y: number;
        sprite: SpriteKey;
        isWaystone?: boolean;
        hdPropKey?: HdEnvPropKey;
        hdPropSize?: number;
        badgeIcon: CanvasPixelBadgeKind;
        label: string;
        textColor: string;
        borderColor: string;
        auraColor: string;
        questMarkerState?: QuestIndicatorState;
      }[] = [
        ...(s.isTownMap || s.isThemedZone
          ? s.activeNodes
              .filter((n) => n.kind === 'npc' && n.id === 'van-helsing-quest')
              .map((n) => ({
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'npc_van_helsing') as SpriteKey,
                badgeIcon: (vanHelsingMarkerState === 'completed' ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Van Helsing',
                textColor: vanHelsingMarkerState === 'ready_to_turn_in' ? '#6EE7B7' : '#FCA5A5',
                borderColor:
                  vanHelsingMarkerState === 'ready_to_turn_in'
                    ? 'rgba(52, 211, 153, 0.96)'
                    : 'rgba(220, 38, 38, 0.92)',
                auraColor:
                  vanHelsingMarkerState === 'ready_to_turn_in'
                    ? 'rgba(16, 185, 129, 0.34)'
                    : 'rgba(220, 38, 38, 0.26)',
                questMarkerState: vanHelsingMarkerState,
              }))
          : []),
        ...(s.isThemedZone
          ? s.activeNodes
              .filter((n) => n.kind === 'npc' && n.id === 'taweret-onboarding')
              .map((n) => ({
                x: n.x,
                y: n.y,
                sprite: 'taweret_hippo_goddess' as SpriteKey,
                badgeIcon: (taweretMarkerState === 'completed' ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Taweret',
                textColor: '#5EEAD4',
                borderColor: 'rgba(45, 212, 191, 0.85)',
                auraColor: 'rgba(45, 212, 191, 0.24)',
                questMarkerState: taweretMarkerState,
              }))
          : []),
        ...s.activeNodes
          .filter((n) => n.kind === 'npc' && Boolean(n.townNpcRole))
          .map((n) => {
            const shortName = n.label.split('—')[0].trim();
            if (n.townNpcRole === 'waystone') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t1_scribe' as SpriteKey,
                isWaystone: true,
                badgeIcon: 'diamond' as CanvasPixelBadgeKind,
                label: 'Waystone Teleport',
                textColor: '#5EEAD4',
                borderColor: 'rgba(45, 212, 191, 0.95)',
                auraColor: 'rgba(45, 212, 191, 0.28)',
              };
            }
            if (n.townNpcRole === 'provisioner') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'peddler_venetian_masquerade') as SpriteKey,
                isWaystone: false,
                badgeIcon: 'scale' as CanvasPixelBadgeKind,
                label: `${shortName} · Shop`,
                textColor: '#FDE68A',
                borderColor: 'rgba(212, 162, 76, 0.92)',
                auraColor: 'rgba(212, 162, 76, 0.24)',
              };
            }
            if (n.townNpcRole === 'innkeeper') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'mage_t1_scribe') as SpriteKey,
                isWaystone: false,
                badgeIcon: 'heart' as CanvasPixelBadgeKind,
                label: `${shortName} · Inn`,
                textColor: '#6EE7B7',
                borderColor: 'rgba(52, 211, 153, 0.92)',
                auraColor: 'rgba(52, 211, 153, 0.24)',
              };
            }
            if (n.townNpcRole === 'rune_forge') {
              const needsIntro =
                n.townId === 'town_londinium' &&
                !s.hero.buildGuide?.spokeToLondiniumForgeMaster;
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'warrior_t4_centurion') as SpriteKey,
                isWaystone: false,
                badgeIcon: (needsIntro ? 'exclamation' : 'anvil') as CanvasPixelBadgeKind,
                label: 'Forge Master',
                textColor: needsIntro ? '#FDE68A' : '#E9D5FF',
                borderColor: needsIntro ? 'rgba(251, 191, 36, 0.96)' : 'rgba(168, 85, 247, 0.92)',
                auraColor: needsIntro ? 'rgba(251, 191, 36, 0.34)' : 'rgba(168, 85, 247, 0.24)',
                questMarkerState:
                  n.townId === 'town_londinium' ? forgeMasterMarkerState : undefined,
              };
            }
            if (n.townNpcRole === 'guide_taweret') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'taweret_hippo_goddess') as SpriteKey,
                isWaystone: false,
                badgeIcon: (taweretMarkerState === 'completed' ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Taweret',
                textColor: '#5EEAD4',
                borderColor: 'rgba(45, 212, 191, 0.85)',
                auraColor: 'rgba(45, 212, 191, 0.24)',
                questMarkerState: taweretMarkerState,
              };
            }
            if (n.townNpcRole === 'horseman_envoy') {
              const isCurrentTrackTown =
                isHorsemanQuestId(s.hero.trackedQuestId) && horsemanTrack.townId === n.townId;
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'death_fourth_horseman') as SpriteKey,
                isWaystone: false,
                badgeIcon: (horsemanMarkerState === 'completed' ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: isCurrentTrackTown ? 'Death · 4th Horseman (Pinned)' : 'Death · 4th Horseman',
                textColor: isCurrentTrackTown ? '#FDE68A' : '#E2D6B5',
                borderColor: isCurrentTrackTown ? 'rgba(251, 191, 36, 0.98)' : 'rgba(212, 162, 76, 0.78)',
                auraColor: isCurrentTrackTown ? 'rgba(251, 191, 36, 0.34)' : 'rgba(212, 162, 76, 0.2)',
                questMarkerState: horsemanMarkerState,
              };
            }
            if (n.townNpcRole === 'bastion_death_throne') {
              const bastionQuestDone = Boolean(
                s.hero.paleBastionQuest?.ascensionTrialCompleted ||
                  s.hero.paleBastionQuest?.completed ||
                  s.hero.ascensionId ||
                  s.hero.classAscensions?.[s.hero.archetype]
              );
              const bastionDeathMarkerState: QuestIndicatorState = bastionQuestDone
                ? 'completed'
                : s.hero.paleBastionQuest?.visitedWings &&
                    s.hero.paleBastionQuest?.visitedCrafting
                  ? 'ready_to_turn_in'
                  : s.hero.paleBastionQuest?.spokeToDeath
                    ? 'completed'
                    : 'available';
              return {
                x: n.x,
                y: n.y,
                sprite: 'death_fourth_horseman' as SpriteKey,
                isWaystone: false,
                hdPropKey: 'bastion_death_throne' as HdEnvPropKey,
                hdPropSize: 48,
                badgeIcon: (bastionDeathMarkerState === 'completed'
                  ? 'check'
                  : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Death · 4th Horseman',
                textColor: '#A7F3D0',
                borderColor: 'rgba(45, 212, 191, 0.96)',
                auraColor: 'rgba(16, 185, 129, 0.34)',
                questMarkerState: bastionDeathMarkerState,
              };
            }
            if (n.townNpcRole === 'bastion_conquest_wing') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'conquest_horse_rider' as SpriteKey,
                isWaystone: false,
                hdMobKey: 'conquest_horse_rider',
                hdMobSize: 58,
                badgeIcon: 'sword' as CanvasPixelBadgeKind,
                label: 'Conquest · Horse Rider',
                textColor: '#FDE68A',
                borderColor: 'rgba(212, 162, 76, 0.96)',
                auraColor: 'rgba(45, 212, 191, 0.32)',
              };
            }
            if (n.townNpcRole === 'bastion_famine_wing') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'famine_horse_rider' as SpriteKey,
                isWaystone: false,
                hdMobKey: 'famine_horse_rider',
                hdMobSize: 58,
                badgeIcon: 'sword' as CanvasPixelBadgeKind,
                label: 'Famine · Horse Rider',
                textColor: '#86EFAC',
                borderColor: 'rgba(74, 222, 128, 0.96)',
                auraColor: 'rgba(74, 222, 128, 0.34)',
              };
            }
            if (n.townNpcRole === 'bastion_aether_reliquary') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'npc_stronghold_steward') as SpriteKey,
                isWaystone: false,
                hdPropKey: 'bastion_crystal_spire' as HdEnvPropKey,
                hdPropSize: 38,
                badgeIcon: 'diamond' as CanvasPixelBadgeKind,
                label: 'Aether Reliquary',
                textColor: '#FDA4AF',
                borderColor: 'rgba(244, 63, 94, 0.94)',
                auraColor: 'rgba(244, 63, 94, 0.32)',
              };
            }
            if (n.townNpcRole === 'bastion_altar') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'obsidian_pale_altar') as SpriteKey,
                isWaystone: false,
                isAscensionSigil: true,
                badgeIcon: 'diamond' as CanvasPixelBadgeKind,
                label: 'Pale Altar • Ascension',
                textColor: '#A7F3D0',
                borderColor: 'rgba(52, 211, 153, 0.96)',
                auraColor: 'rgba(52, 211, 153, 0.34)',
              };
            }
            if (n.townNpcRole === 'bastion_wings') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'warrior_t4_centurion') as SpriteKey,
                isWaystone: false,
                badgeIcon: 'shield' as CanvasPixelBadgeKind,
                label: 'Stronghold Wings Hall',
                textColor: '#FDE68A',
                borderColor: 'rgba(212, 162, 76, 0.96)',
                auraColor: 'rgba(245, 158, 11, 0.28)',
              };
            }
            if (n.townNpcRole === 'bastion_crafting') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'duelist_imperial_tactician') as SpriteKey,
                isWaystone: false,
                badgeIcon: 'anvil' as CanvasPixelBadgeKind,
                label: 'Runic Affix Crafting Forge',
                textColor: '#C4B5FD',
                borderColor: 'rgba(139, 92, 246, 0.96)',
                auraColor: 'rgba(139, 92, 246, 0.3)',
              };
            }
            if (n.townNpcRole === 'bastion_training_dummy') {
              return {
                x: n.x,
                y: n.y,
                sprite: (n.npcSprite ?? 'warrior_t6_vanguard') as SpriteKey,
                isWaystone: false,
                isBastionTrainingAltar: true,
                badgeIcon: 'sword' as CanvasPixelBadgeKind,
                label: 'Bastion Training Altar',
                textColor: '#6EE7B7',
                borderColor: 'rgba(16, 185, 129, 0.98)',
                auraColor: 'rgba(16, 185, 129, 0.36)',
              };
            }
            if (n.townNpcRole === 'bastion_war_pinnacle') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'war_horse_rider' as SpriteKey,
                isWaystone: false,
                hdMobKey: 'war_horse_rider',
                hdMobSize: 58,
                badgeIcon: 'sword' as CanvasPixelBadgeKind,
                label: 'War · 1st Horseman',
                textColor: '#FCA5A5',
                borderColor: 'rgba(239, 68, 68, 0.98)',
                auraColor: 'rgba(239, 68, 68, 0.38)',
              };
            }
            if (n.townNpcRole === 'astral_aquarius') {
              const spireQuestDone = Boolean(
                s.hero.astralSpireQuest?.completed || (s.hero.gauntletHighestFloor ?? 0) >= 1
              );
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t9_celestial' as SpriteKey,
                isWaystone: false,
                hdPropKey: 'astral_aquarius_leader' as HdEnvPropKey,
                hdPropSize: 54,
                badgeIcon: (spireQuestDone ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Aquarius · Archive Keeper',
                textColor: '#F3E8FF',
                borderColor: 'rgba(192, 132, 252, 0.98)',
                auraColor: 'rgba(168, 85, 247, 0.38)',
                questMarkerState: aquariusMarkerState,
              };
            }
            if (n.townNpcRole === 'astral_gauntlet') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t10_pangaean' as SpriteKey,
                isWaystone: false,
                badgeIcon: 'diamond' as CanvasPixelBadgeKind,
                label: s.hero.gauntletActiveRun?.active
                  ? `Shattered Gauntlet · F${s.hero.gauntletActiveRun.floor}`
                  : 'Shattered Gauntlet Spire',
                textColor: '#E9D5FF',
                borderColor: 'rgba(168, 85, 247, 0.96)',
                auraColor: 'rgba(168, 85, 247, 0.34)',
              };
            }
            if (n.townNpcRole === 'astral_constellation') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t2_starreader' as SpriteKey,
                isWaystone: false,
                badgeIcon: 'scroll' as CanvasPixelBadgeKind,
                label: 'Constellation Web',
                textColor: '#F5D0FE',
                borderColor: 'rgba(217, 70, 239, 0.94)',
                auraColor: 'rgba(217, 70, 239, 0.3)',
              };
            }
            if (n.townNpcRole === 'astral_rift_orrery') {
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t5_archon' as SpriteKey,
                isWaystone: false,
                badgeIcon: 'rift' as CanvasPixelBadgeKind,
                label: 'Star-Rift Orrery',
                textColor: '#DDD6FE',
                borderColor: 'rgba(139, 92, 246, 0.94)',
                auraColor: 'rgba(139, 92, 246, 0.3)',
              };
            }
            if (n.townNpcRole === 'astral_orin') {
              const orinDone = Boolean(s.hero.orinZodiacUnlocked);
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t9_celestial' as SpriteKey,
                isWaystone: false,
                badgeIcon: (orinDone ? 'check' : 'exclamation') as CanvasPixelBadgeKind,
                label: 'Orin · Star-Bell Keeper',
                textColor: '#FDE68A',
                borderColor: 'rgba(251, 191, 36, 0.98)',
                auraColor: 'rgba(192, 132, 252, 0.38)',
                questMarkerState: (orinDone ? 'completed' : 'available') as QuestIndicatorState,
              };
            }
            if (n.townNpcRole === 'thingvellir_rift') {
              const ascUnlocked = isEndgameAscensionUnlocked(s.hero);
              const ascChosen = Boolean(getEffectiveAscensionId(s.hero));
              return {
                x: n.x,
                y: n.y,
                sprite: 'mage_t10_pangaean' as SpriteKey,
                isWaystone: false,
                badgeIcon: (ascChosen ? 'check' : ascUnlocked ? 'diamond' : 'lock') as CanvasPixelBadgeKind,
                label: !ascUnlocked
                  ? 'Tectonic Rift · Sealed'
                  : ascChosen
                    ? 'Tectonic Rift · Ascended'
                    : 'Tectonic Rift · Ascension',
                textColor: ascUnlocked ? '#99F6E4' : '#94A3B8',
                borderColor: ascUnlocked ? 'rgba(45, 212, 191, 0.98)' : 'rgba(100, 116, 139, 0.75)',
                auraColor: ascUnlocked ? 'rgba(45, 212, 191, 0.38)' : 'rgba(100, 116, 139, 0.14)',
                questMarkerState: (ascChosen ? 'completed' : ascUnlocked ? 'available' : 'locked') as QuestIndicatorState,
              };
            }
            return {
              x: n.x,
              y: n.y,
              sprite: (n.npcSprite ?? 'duelist_imperial_tactician') as SpriteKey,
              isWaystone: false,
              badgeIcon: 'scroll' as CanvasPixelBadgeKind,
              label: 'Guild Master',
              textColor: '#BAE6FD',
              borderColor: 'rgba(56, 189, 248, 0.92)',
              auraColor: 'rgba(56, 189, 248, 0.24)',
            };
          }),
        ...s.activeNodes
          .filter((n) => n.kind === 'npc' && Boolean(n.duelistId))
          .map((n) => {
            const duelistDef = n.duelistId ? NPC_DUELISTS_BY_ID[n.duelistId] : undefined;
            return {
              x: n.x,
              y: n.y,
              sprite: (duelistDef?.sprite ?? 'npc_card_duelist') as SpriteKey,
              badgeIcon: 'spade' as CanvasPixelBadgeKind,
              label: n.label.split('—')[0].trim(),
              textColor: '#6EE7B7',
              borderColor: 'rgba(16, 185, 129, 0.92)',
              auraColor: 'rgba(16, 185, 129, 0.25)',
            };
          }),
        ...s.activeNodes
          .filter((n) => n.kind === 'npc' && Boolean(n.zoneQuestId))
          .map((n) => {
            const qDef = n.zoneQuestId ? ZONE_QUEST_NPCS_BY_ID[n.zoneQuestId] : undefined;
            const qState = n.zoneQuestId ? getZoneQuestState(s.hero, n.zoneQuestId) : null;
            const markerState: QuestIndicatorState = n.zoneQuestId
              ? getZoneQuestIndicatorState(s.hero, n.zoneQuestId)
              : 'available';
            const badgeIcon: CanvasPixelBadgeKind =
              markerState === 'completed'
                ? 'check'
                : markerState === 'ready_to_turn_in'
                  ? 'check'
                  : markerState === 'in_progress'
                    ? 'scroll'
                    : 'exclamation';
            const prefix =
              markerState === 'ready_to_turn_in'
                ? 'Turn In · '
                : qState?.accepted && !qState.completed
                  ? `${qState.stage}/5 `
                  : '';
            return {
              x: n.x,
              y: n.y,
              sprite: (qDef?.sprite ?? 'taweret_hippo_goddess') as SpriteKey,
              badgeIcon,
              label: `${prefix}${qDef?.npcName ?? n.label.split('—')[0].trim()}`,
              textColor:
                markerState === 'ready_to_turn_in'
                  ? '#6EE7B7'
                  : markerState === 'completed'
                    ? '#86EFAC'
                    : markerState === 'in_progress'
                      ? '#E2E8F0'
                      : '#FDE68A',
              borderColor:
                markerState === 'ready_to_turn_in'
                  ? 'rgba(52, 211, 153, 0.96)'
                  : markerState === 'completed'
                    ? 'rgba(74, 222, 128, 0.88)'
                    : markerState === 'in_progress'
                      ? 'rgba(148, 163, 184, 0.85)'
                      : 'rgba(245, 158, 11, 0.94)',
              auraColor:
                markerState === 'ready_to_turn_in'
                  ? 'rgba(16, 185, 129, 0.34)'
                  : markerState === 'completed'
                    ? 'rgba(74, 222, 128, 0.22)'
                    : markerState === 'in_progress'
                      ? 'rgba(148, 163, 184, 0.18)'
                      : 'rgba(245, 158, 11, 0.28)',
              questMarkerState: markerState,
            };
          }),
      ];

      for (const npc of questNpcs) {
        if (npc.x < startCol || npc.x > endCol || npc.y < startRow || npc.y > endRow) continue;
        const npcFog = s.fogGrid[npc.y]?.[npc.x] ?? 0;
        if (npcFog === 0) continue;
        const npcDist = Math.hypot(npc.x + 0.5 - heroFloatX, npc.y + 0.5 - heroFloatY);
        if (npcDist > maxViewRadius) continue;
        const inProximity = npcDist <= proximityRadius;

        const nCenter = getCellCentroid(npc.x, npc.y, TILE_PX);
        const nx = nCenter.x - TILE_PX / 2 - camX;
        const ny = nCenter.y - TILE_PX / 2 - camY;
        const npcSize = getNpcOverworldSpriteSize(npc.sprite);
        const npcOffset = Math.floor((TILE_PX - npcSize) / 2);
        const npcBreathPhase = nowMs * 0.0026 + (npc.x * 0.83 + npc.y * 1.37);
        const npcBreathWave = s.prefersReducedMotion ? 0 : Math.sin(npcBreathPhase);
        const npcBob = s.prefersReducedMotion ? 0 : -Math.max(0, npcBreathWave) * 0.55;
        const npcScaleY = 1 + npcBreathWave * 0.032;
        const npcScaleX = 1 - npcBreathWave * 0.016;

        actorQueue.push({
          sortY: nCenter.y,
          draw: () => {
            ctx.save();
            if (!inProximity) ctx.globalAlpha = 0.42;
            const cxPos = nCenter.x - camX;
            const cyPos = nCenter.y - camY;
            const hdMobKey =
              'hdMobKey' in npc && typeof npc.hdMobKey === 'string' ? npc.hdMobKey : null;
            const isBastionTrainingAltar =
              'isBastionTrainingAltar' in npc && Boolean(npc.isBastionTrainingAltar);
            if (isBastionTrainingAltar) {
              // Central Multi-Tiered BASTION TRAINING ALTAR + Glowing Green Summoning Circle + Live 64-Bit Obsidian Bastion War-Golem
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0045) * 0.22;
              const altarSz = 82;
              const golemSz = 54;

              // Outer glowing emerald summoning ground halo
              const summonAura = ctx.createRadialGradient(
                cxPos,
                cyPos + 4,
                4,
                cxPos,
                cyPos + 4,
                altarSz * 0.62
              );
              summonAura.addColorStop(0, `rgba(16, 185, 129, ${(0.44 * pulse).toFixed(3)})`);
              summonAura.addColorStop(0.55, `rgba(52, 211, 153, ${(0.22 * pulse).toFixed(3)})`);
              summonAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = summonAura;
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos + 4, altarSz * 0.62, altarSz * 0.3, 0, 0, Math.PI * 2);
              ctx.fill();

              // Multi-tiered obsidian altar dais sprite
              drawSoftDropShadow(ctx, cxPos, cyPos + 16, altarSz * 0.48, altarSz * 0.2, 0.58);

              drawHdEnvSprite(
                ctx,
                'bastion_training_altar',
                cxPos - altarSz * 0.5,
                cyPos - altarSz * 0.44,
                altarSz
              );

              // Animated glowing green summoning ring projected across the upper altar dais
              ctx.save();
              ctx.strokeStyle = `rgba(52, 211, 153, ${(0.88 * pulse).toFixed(3)})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos - 3, 21, 9.5, 0, 0, Math.PI * 2);
              ctx.stroke();

              ctx.strokeStyle = `rgba(167, 243, 208, ${(0.72 * pulse).toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.setLineDash([3, 3]);
              ctx.lineDashOffset = s.prefersReducedMotion ? 0 : -(nowMs * 0.015);
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos - 3, 15, 6.8, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              // Active Training Target (Monster / Boss / Raid) standing ready on the dais
              const targetType = s.activeTrainingTargetType ?? 'boss';
              const targetCanvas = getTrainingTargetSpriteCanvas(targetType);
              if (targetCanvas) {
                const prevSmooth = ctx.imageSmoothingEnabled;
                ctx.imageSmoothingEnabled = false;
                drawSoftDropShadow(ctx, cxPos, cyPos - 2, 16, 6, 0.58, '4, 12, 10');
                ctx.drawImage(
                  targetCanvas,
                  Math.round(cxPos - golemSz * 0.5),
                  Math.round(cyPos - golemSz * 0.88 + npcBob),
                  golemSz,
                  golemSz
                );
                ctx.imageSmoothingEnabled = prevSmooth;
              } else {
                drawPixelSprite(
                  ctx,
                  npc.sprite,
                  Math.round(nx + npcOffset),
                  Math.round(ny + npcOffset - 8 + npcBob),
                  npcSize
                );
              }
            } else if ('isAscensionSigil' in npc && npc.isAscensionSigil) {
              // Subtle glowing cyan-gold kneeling sigil in front of the North Apse Altar of Ascension
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0045) * 0.22;
              const sigilGlow = ctx.createRadialGradient(cxPos, cyPos + 4, 2, cxPos, cyPos + 4, 18);
              sigilGlow.addColorStop(0, `rgba(103, 232, 249, ${(0.36 * pulse).toFixed(2)})`);
              sigilGlow.addColorStop(0.6, `rgba(212, 162, 76, ${(0.18 * pulse).toFixed(2)})`);
              sigilGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = sigilGlow;
              ctx.beginPath();
              ctx.arc(cxPos, cyPos + 4, 18, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = `rgba(103, 232, 249, ${(0.72 * pulse).toFixed(2)})`;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos + 6, 12, 4.5, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (hdMobKey) {
              const mobSz =
                'hdMobSize' in npc && typeof npc.hdMobSize === 'number' ? npc.hdMobSize : 42;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0045) * 0.22;
              const mobAura = ctx.createRadialGradient(cxPos, cyPos - 2, 2, cxPos, cyPos - 2, mobSz * 0.56);
              if (hdMobKey === 'famine_horse_rider') {
                mobAura.addColorStop(0, `rgba(52, 211, 153, ${(0.42 * pulse).toFixed(2)})`);
                mobAura.addColorStop(0.55, `rgba(212, 162, 76, ${(0.24 * pulse).toFixed(2)})`);
              } else if (hdMobKey === 'conquest_horse_rider') {
                mobAura.addColorStop(0, `rgba(45, 212, 191, ${(0.4 * pulse).toFixed(2)})`);
                mobAura.addColorStop(0.55, `rgba(253, 230, 138, ${(0.28 * pulse).toFixed(2)})`);
              } else {
                mobAura.addColorStop(0, `rgba(239, 68, 68, ${(0.44 * pulse).toFixed(2)})`);
                mobAura.addColorStop(0.55, `rgba(245, 158, 11, ${(0.26 * pulse).toFixed(2)})`);
              }
              mobAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = mobAura;
              ctx.beginPath();
              ctx.arc(cxPos, cyPos - 2, mobSz * 0.56, 0, Math.PI * 2);
              ctx.fill();

              drawSoftDropShadow(ctx, cxPos, cyPos + 10, mobSz * 0.4, mobSz * 0.16, 0.56);

              const mobCanvas = getHdMobOrBossCanvas(hdMobKey);
              if (mobCanvas) {
                const prevSmooth = ctx.imageSmoothingEnabled;
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(
                  mobCanvas,
                  Math.round(cxPos - mobSz * 0.5),
                  Math.round(cyPos - mobSz * 0.72 + npcBob),
                  mobSz,
                  mobSz
                );
                ctx.imageSmoothingEnabled = prevSmooth;
              } else {
                drawPixelSprite(
                  ctx,
                  npc.sprite,
                  Math.round(nx + npcOffset),
                  Math.round(ny + npcOffset + npcBob),
                  npcSize
                );
              }
            } else if ('hdPropKey' in npc && npc.hdPropKey) {
              const propSz = ('hdPropSize' in npc && npc.hdPropSize) ? npc.hdPropSize : 50;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.004) * 0.22;
              const throneAura = ctx.createRadialGradient(cxPos, cyPos - 2, 2, cxPos, cyPos - 2, propSz * 0.54);
              if (s.isAstralSpireRealm) {
                throneAura.addColorStop(0, `rgba(216, 180, 254, ${(0.38 * pulse).toFixed(2)})`);
                throneAura.addColorStop(0.55, `rgba(147, 51, 234, ${(0.24 * pulse).toFixed(2)})`);
              } else {
                throneAura.addColorStop(0, `rgba(230, 220, 150, ${(0.34 * pulse).toFixed(2)})`);
                throneAura.addColorStop(0.55, `rgba(52, 211, 153, ${(0.22 * pulse).toFixed(2)})`);
              }
              throneAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = throneAura;
              ctx.beginPath();
              ctx.arc(cxPos, cyPos - 2, propSz * 0.54, 0, Math.PI * 2);
              ctx.fill();

              drawSoftDropShadow(ctx, cxPos, cyPos + 10, propSz * 0.4, propSz * 0.16, 0.52);

              if (!drawHdEnvSprite(ctx, npc.hdPropKey, cxPos - propSz * 0.5, cyPos - propSz * 0.68, propSz)) {
                drawPixelSprite(
                  ctx,
                  npc.sprite,
                  Math.round(nx + npcOffset),
                  Math.round(ny + npcOffset + npcBob),
                  npcSize
                );
              }
            } else if ('isWaystone' in npc && npc.isWaystone) {
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.0055) * 0.22;
              const floatY = s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.004) * 1.4;
              const halo = ctx.createRadialGradient(cxPos, cyPos - 3, 1, cxPos, cyPos - 3, 13);
              halo.addColorStop(0, `rgba(45, 212, 191, ${(0.5 * pulse).toFixed(2)})`);
              halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(cxPos, cyPos - 3, 13, 0, Math.PI * 2);
              ctx.fill();

              drawSoftDropShadow(ctx, cxPos, cyPos + 4.8, 9.5, 3.3, 0.48);

              ctx.strokeStyle = `rgba(45, 212, 191, ${(0.75 * pulse).toFixed(2)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos + 4.5, 9, 3, 0, 0, Math.PI * 2);
              ctx.stroke();

              const wsSz = 26;
              ctx.save();
              ctx.translate(cxPos, cyPos + 4);
              ctx.scale(1, uprightScaleY);
              if (
                !drawHdEnvSprite(
                  ctx,
                  'prop_waystone',
                  -wsSz * 0.5,
                  -wsSz * 0.66 - 4 + floatY * 0.45,
                  wsSz
                )
              ) {
                drawBakedSpecialLandmark(ctx, 'waystone', 0, -4 + floatY * 0.45, 22, Math.floor(nowMs / 240) % 2);
              }
              ctx.restore();
            } else {
              const npcFootY = ny + npcOffset + npcSize;
              const npcShadowPulse = 1 - Math.max(0, npcBreathWave) * 0.06;
              drawSoftDropShadow(ctx, cxPos + 0.8, npcFootY - 0.8, 7.2 * npcShadowPulse, 2.7 * npcShadowPulse, 0.54);
              ctx.fillStyle = inProximity ? npc.auraColor : 'rgba(0, 0, 0, 0.25)';
              ctx.beginPath();
              ctx.ellipse(cxPos, npcFootY - 1.5, 5.8 * npcShadowPulse, 2.0 * npcShadowPulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.save();
              ctx.translate(Math.round(cxPos), Math.round(npcFootY + npcBob));
              ctx.scale(npcScaleX, npcScaleY * uprightScaleY);
              drawPixelSprite(
                ctx,
                npc.sprite,
                Math.round(-npcSize / 2),
                -npcSize,
                npcSize
              );
              ctx.restore();
            }
            if (s.showCollisionOverlay) {
              ctx.strokeStyle = '#2DD4BF';
              ctx.lineWidth = 1;
              ctx.strokeRect(nx + 7, ny + 12, 12, 10);
            }
            ctx.restore();
          },
        });
      }

      // Wandering Relic Peddler & Caravan Ambush Map Events
      if (
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.wanderingMerchant &&
        nowMs < s.wanderingMerchant.expiresAt
      ) {
        const mEv = s.wanderingMerchant;
        const mFog = s.fogGrid[mEv.y]?.[mEv.x] ?? 0;
        const mDist = Math.hypot(mEv.x + 0.5 - heroFloatX, mEv.y + 0.5 - heroFloatY);
        if (mFog > 0 && mDist <= maxViewRadius) {
          const mCenter = getCellCentroid(mEv.x, mEv.y, TILE_PX);
          const inProx = mDist <= proximityRadius;
          actorQueue.push({
            sortY: mCenter.y,
            draw: () => {
              ctx.save();
              if (!inProx) ctx.globalAlpha = 0.48;
              const mx = mCenter.x - camX;
              const my = mCenter.y - camY;
              const bob = s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.004) * 0.9;
              ctx.fillStyle = 'rgba(212, 162, 76, 0.28)';
              ctx.beginPath();
              ctx.ellipse(mx, my + 5, 11, 3.5, 0, 0, Math.PI * 2);
              ctx.fill();
              const wgSz = 26;
              if (
                !drawHdEnvSprite(
                  ctx,
                  'prop_merchant_wagon',
                  mx - 2 - wgSz * 0.5,
                  my - wgSz * 0.62 + bob,
                  wgSz
                )
              ) {
                drawBakedSpecialLandmark(ctx, 'merchant_wagon', mx - 2, my + bob, 22, Math.floor(nowMs / 240) % 2);
              }
              drawPixelSprite(
                ctx,
                'peddler_venetian_masquerade',
                Math.round(mx + 1),
                Math.round(my - 12 + bob * 0.5),
                17
              );
              ctx.restore();
            },
          });
        }
      }

      if (
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.caravanAmbush &&
        !s.caravanAmbush.completed &&
        nowMs < s.caravanAmbush.expiresAt
      ) {
        const cEv = s.caravanAmbush;
        const cFog = s.fogGrid[cEv.y]?.[cEv.x] ?? 0;
        const cDist = Math.hypot(cEv.x + 0.5 - heroFloatX, cEv.y + 0.5 - heroFloatY);
        if (cFog > 0 && cDist <= maxViewRadius) {
          const cCenter = getCellCentroid(cEv.x, cEv.y, TILE_PX);
          const inProx = cDist <= proximityRadius;
          actorQueue.push({
            sortY: cCenter.y,
            draw: () => {
              ctx.save();
              if (!inProx) ctx.globalAlpha = 0.48;
              const cxPos = cCenter.x - camX;
              const cyPos = cCenter.y - camY;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.007) * 0.22;
              ctx.strokeStyle = `rgba(244, 63, 94, ${(0.85 * pulse).toFixed(2)})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.ellipse(cxPos, cyPos + 4.5, 11.5, 3.8, 0, 0, Math.PI * 2);
              ctx.stroke();
              const caSz = 25;
              if (
                !drawHdEnvSprite(
                  ctx,
                  'prop_merchant_wagon',
                  cxPos - 2 - caSz * 0.5,
                  cyPos - caSz * 0.62,
                  caSz
                )
              ) {
                drawBakedSpecialLandmark(ctx, 'caravan_ambush', cxPos - 2, cyPos, 21, Math.floor(nowMs / 240) % 2);
              }
              drawPixelSprite(
                ctx,
                'celtic_woad_raider',
                Math.round(cxPos + 1),
                Math.round(cyPos - 14),
                17
              );
              ctx.restore();
            },
          });
        }
      }

      if (
        s.hero.tier >= 10 &&
        !s.isGreeceMap &&
        s.stygianRift &&
        !s.stygianRift.completed &&
        nowMs < s.stygianRift.expiresAt
      ) {
        const rEv = s.stygianRift;
        const rFog = s.fogGrid[rEv.y]?.[rEv.x] ?? 0;
        const rDist = Math.hypot(rEv.x + 0.5 - heroFloatX, rEv.y + 0.5 - heroFloatY);
        if (rFog > 0 && rDist <= maxViewRadius + 2) {
          const rCenter = getCellCentroid(rEv.x, rEv.y, TILE_PX);
          actorQueue.push({
            sortY: rCenter.y,
            draw: () => {
              const rx = rCenter.x - camX;
              const ry = rCenter.y - camY;
              const pulse = s.prefersReducedMotion ? 1 : 0.78 + Math.sin(nowMs * 0.006) * 0.22;
              ctx.save();
              ctx.strokeStyle = `rgba(217, 70, 239, ${(0.35 * pulse).toFixed(2)})`;
              ctx.lineWidth = 1.6;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.arc(rx, ry, rEv.radius * TILE_PX, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              const grad = ctx.createRadialGradient(rx, ry - 4, 2, rx, ry - 4, 20);
              grad.addColorStop(0, '#FDF4FF');
              grad.addColorStop(0.42, `rgba(192, 38, 211, ${(0.88 * pulse).toFixed(2)})`);
              grad.addColorStop(0.85, `rgba(126, 34, 206, ${(0.4 * pulse).toFixed(2)})`);
              grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(rx, ry - 4, 20, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#F0ABFC';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.ellipse(rx, ry - 4, 7, 11, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            },
          });
        }
      }

      // Road Stride Dust / Pebble Puffs (subtle pixel motes beneath hero boots)
      if (roadDustRef.current.length > 0) {
        const puffs = roadDustRef.current;
        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.age += dt;
          if (p.age >= p.maxAge) {
            puffs.splice(i, 1);
            continue;
          }
          p.wx += p.vx * dt;
          p.wy += p.vy * dt;
          p.vx *= Math.max(0, 1 - 5 * dt);
          p.vy *= Math.max(0, 1 - 4 * dt);
        }
        if (puffs.length > 0 && !s.prefersReducedMotion) {
          ctx.save();
          for (const p of puffs) {
            const lifeRatio = 1 - p.age / p.maxAge;
            ctx.globalAlpha = Math.max(0, Math.min(0.72, lifeRatio * 0.72));
            ctx.fillStyle = p.color;
            const sz = Math.max(1, Math.round(p.size * (0.7 + lifeRatio * 0.45)));
            ctx.fillRect(Math.round(p.wx - camX - sz / 2), Math.round(p.wy - camY - sz / 2), sz, sz);
          }
          ctx.restore();
        }
      }

      // Flickering Torches / Lanterns flanking Towns & Shrines (purely visual, Y-sorted)
      for (const st of visibleStructures) {
        const t = st.cell.tile;
        if (
          t === 'town' ||
          t === 'shrine' ||
          t === 'obelisk' ||
          t === 'spell_shop' ||
          (s.hero.tier >= 10 && (t === 'pale_bastion' || t === 'gates_tartarus'))
        ) {
          const lx = st.center.x - camX;
          const ly = st.center.y - camY + 8.5;
          const isShrineLantern = t === 'shrine' || t === 'obelisk';
          const seed = unitHash2D(st.cell.x, st.cell.y, 619);
          actorQueue.push({
            sortY: st.center.y + 8.5,
            draw: () => {
              drawTownOrShrineLantern(
                ctx,
                lx - 10,
                ly,
                isNight,
                isShrineLantern,
                nowMs,
                seed,
                s.calmMotion,
                uprightScaleY
              );
              drawTownOrShrineLantern(
                ctx,
                lx + 10,
                ly,
                isNight,
                isShrineLantern,
                nowMs,
                seed + 0.37,
                s.calmMotion,
                uprightScaleY
              );
            },
          });
        }
      }

      // Hero Actor (4-Directional Orientation, 4-Phase Walk Cycle, Grounded Shadow & Upright 2.5D Scale)
      const heroStandingTile =
        s.mapGrid[Math.floor(heroFloatY)]?.[Math.floor(heroFloatX)]?.tile;
      const heroRoadStrideActive =
        isWalkingRef.current &&
        (heroStandingTile === 'road' || heroStandingTile === 'forum');
      const heroVisual = cachedHeroVisualKey;
      const heroSpriteSize = isHdHeroSpriteKey(heroVisual) ? 23 : 19;
      const heroOffset = Math.floor((TILE_PX - heroSpriteSize) / 2);
      const hy = heroWorld.y - TILE_PX / 2 - camY;
      const heroMotion = heroMotionRef.current;
      const heroWalkWeight = s.calmMotion ? 0 : heroMotion.walkWeight;
      const heroWalkPhase = heroMotion.walkPhase;
      const activeHeroDir4 = heroMotion.activeDir4;
      const heroPose = computeDirectionalWalkPose(
        heroWalkPhase,
        heroWalkWeight,
        heroMotion.breathPhase,
        activeHeroDir4,
        s.calmMotion,
        {
          dirWeights: heroMotion.dirWeights,
          accelX: heroMotion.accelX,
          accelY: heroMotion.accelY,
          turnBlend: heroMotion.turnBlend,
        }
      );
      const heroBob = heroPose.bobY * (heroRoadStrideActive ? 1.15 : 1.0);
      const heroAscensionId = cachedHeroAscId;
      const heroLiftRatio = s.calmMotion ? 0 : Math.min(1, Math.abs(heroBob) / 2.6);
      const heroShadowAlphaScale = 1 - heroLiftRatio * 0.22;

      actorQueue.push({
        sortY: heroWorld.y,
        draw: () => {
          const heroShadowX = heroWorld.x - camX + heroPose.swayX;
          const heroFootY = hy + heroOffset + heroSpriteSize;
          const heroShadowY = heroFootY - 1.5;

          // Soft directional cast drop shadow anchored to the 3D tilted floor plane (synced to walk bob)
          drawSoftDropShadow(
            ctx,
            heroShadowX + 1.2,
            heroShadowY + 1.0,
            (heroRoadStrideActive ? 8.8 : 8.1) * heroPose.shadowScaleX,
            (heroRoadStrideActive ? 3.3 : 3.0) * heroPose.shadowScaleY,
            (isNight ? 0.64 : 0.58) * heroShadowAlphaScale,
            isNight ? '3, 6, 15' : '5, 8, 14',
            0.08
          );

          // Subtle golden compass/stride rim framing the hero's footing
          ctx.fillStyle = heroRoadStrideActive
            ? `rgba(245, 198, 108, ${(0.36 * heroShadowAlphaScale).toFixed(3)})`
            : `rgba(212, 162, 76, ${(0.24 * heroShadowAlphaScale).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(
            heroShadowX,
            heroShadowY,
            (heroRoadStrideActive ? 7.6 : 6.9) * heroPose.shadowScaleX,
            (heroRoadStrideActive ? 2.6 : 2.3) * heroPose.shadowScaleY,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          // Stand the hero upright out of the tilted floor plane with crisp 4-directional turn-blended rendering
          ctx.save();
          ctx.translate(heroShadowX, heroFootY + heroBob);
          if (heroPose.leanRad !== 0) {
            ctx.rotate(heroPose.leanRad);
          }
          ctx.scale(heroPose.scaleX, heroPose.scaleY * uprightScaleY);
          drawDirectionalPixelSprite({
            ctx,
            spriteKey: heroVisual,
            drawSize: heroSpriteSize,
            dir: activeHeroDir4,
            turnFromDir: heroMotion.turnFromDir4,
            turnBlend: heroMotion.turnBlend,
            dirWeights: heroMotion.dirWeights,
            facingAngle: heroMotion.facingAngle,
            accelLagX: heroMotion.accelX,
            walkWeight: heroWalkWeight,
            crownAccessory: s.hero.equippedCrownAccessory,
            spriteOpts: {
              ascensionId: heroAscensionId,
              druidForm: s.hero.druidForm ?? null,
            },
          });
          ctx.restore();

          if (s.showCollisionOverlay) {
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 1;
            ctx.strokeRect(
              heroWorld.x - camX - HERO_COLLISION_RADIUS * TILE_PX,
              heroWorld.y - camY - HERO_COLLISION_RADIUS * TILE_PX,
              HERO_COLLISION_RADIUS * TILE_PX * 2,
              HERO_COLLISION_RADIUS * TILE_PX * 2
            );
          }
        },
      });

      // Active Companion Pet (Purely visual — trails 1 tile behind hero's breadcrumb path, never blocks clicks/encounters)
      const activeCompanionPet =
        s.perfSettings.showOverworldPet && canHeroUsePets(s.hero)
          ? getPetById(s.hero.equippedPetId)
          : undefined;
      if (!activeCompanionPet) {
        if (petFollowerRef.current.initialized) {
          resetOverworldPetFollower(petFollowerRef.current);
        }
      } else {
        const petState = stepOverworldPetFollower(petFollowerRef.current, {
          heroFx: heroFloatX,
          heroFy: heroFloatY,
          heroDir: s.heroDir,
          mapKey: s.mapIdentityKey,
          petId: activeCompanionPet.id,
          dt,
          isWalkable: isTileWalkable,
          followDistance: 1.0,
        });

        const petTileX = Math.floor(petState.fx);
        const petTileY = Math.floor(petState.fy);
        const petFog = s.fogGrid[petTileY]?.[petTileX] ?? 0;
        if (petFog > 0) {
          const petWorld = getContinuousWorldPos(petState.fx, petState.fy, TILE_PX);
          const petScreenX = petWorld.x - camX;
          const petScreenY = petWorld.y - camY;
          const petOnScreen =
            petScreenX >= -TILE_PX * 2 &&
            petScreenX <= effW + TILE_PX * 2 &&
            petScreenY >= -TILE_PX * 2 &&
            petScreenY <= effH + TILE_PX * 2;

          if (petOnScreen) {
            const petSpriteSize = 15;
            const petAccent = PET_TYPE_META[activeCompanionPet.petType]?.accentHex ?? '#38BDF8';
            const petWalkWeight = s.prefersReducedMotion ? 0 : Math.min(1, petState.speed / 2.2);
            const petWalkPhase = nowMs * 0.0138 + 0.9;
            const petIdlePhase = nowMs / 390 + 1.35;
            const petIdleWave = s.prefersReducedMotion ? 0 : Math.sin(petIdlePhase);
            const petWalkBob = -Math.abs(Math.sin(petWalkPhase)) * 1.9 * petWalkWeight;
            const petIdleBob = -Math.max(0, petIdleWave) * 0.55 * (1 - petWalkWeight);
            const petBob = s.prefersReducedMotion ? 0 : petWalkBob + petIdleBob;
            const petWalkStretch = Math.sin(petWalkPhase * 2) * 0.052 * petWalkWeight;
            const breathScaleY =
              s.prefersReducedMotion
                ? 1
                : (1 + petIdleWave * 0.036) * (1 - petWalkWeight) + (1 + petWalkStretch) * petWalkWeight;
            const breathScaleX =
              s.prefersReducedMotion
                ? 1
                : (1 - petIdleWave * 0.018) * (1 - petWalkWeight) + (1 - petWalkStretch) * petWalkWeight;
            const petDesiredFacing: FacingDirection = petState.facing === 'left' ? -1 : 1;
            const petTilt = s.prefersReducedMotion ? 0 : Math.cos(petWalkPhase) * 0.068 * petWalkWeight * petDesiredFacing;
            const petLiftRatio = s.prefersReducedMotion ? 0 : Math.min(1, Math.abs(petBob) / 1.9);
            const petShadowPulse = 1 - petLiftRatio * 0.16;

            // Smooth pop-in & elemental ring whenever equipping/swapping a companion pet
            const rawSwap = petState.swapProgress;
            const swapEase = 1 - Math.pow(1 - rawSwap, 3);
            const swapScale = s.prefersReducedMotion ? 1 : 0.68 + 0.32 * swapEase;
            const fogAlpha = petFog === 1 ? 0.68 : 1;
            const totalAlpha = fogAlpha * (rawSwap < 1 ? 0.25 + 0.75 * swapEase : 1);

            const footX = petScreenX;
            const footY = petScreenY + petSpriteSize * 0.44;

            actorQueue.push({
              sortY: petWorld.y - 0.1,
              draw: () => {
                ctx.save();
                if (totalAlpha < 0.999) {
                  ctx.globalAlpha = totalAlpha;
                }

                // Soft grounded shadow anchored beneath pet (synced to bob height)
                drawSoftDropShadow(
                  ctx,
                  footX,
                  footY,
                  5.8 * swapScale * petShadowPulse,
                  2.2 * swapScale * petShadowPulse,
                  0.48 * (1 - petLiftRatio * 0.22)
                );

                ctx.fillStyle = petAccent;
                ctx.globalAlpha = totalAlpha * 0.24 * (1 - petLiftRatio * 0.2);
                ctx.beginPath();
                ctx.ellipse(
                  footX,
                  footY,
                  4.2 * swapScale * petShadowPulse,
                  1.5 * swapScale * petShadowPulse,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
                ctx.globalAlpha = totalAlpha;

                // Brief elemental ring pulse on pet swap
                if (rawSwap < 1 && !s.prefersReducedMotion) {
                  const ringRadius = 4 + swapEase * 7.5;
                  ctx.strokeStyle = petAccent;
                  ctx.lineWidth = 1.1;
                  ctx.globalAlpha = totalAlpha * (1 - swapEase) * 0.85;
                  ctx.beginPath();
                  ctx.ellipse(footX, footY - 1.5, ringRadius, ringRadius * 0.48, 0, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.globalAlpha = totalAlpha;
                }

                // Sprite anchored at feet so idle breathing, walk tilt, swap scale & 3D upright tilt stay grounded
                ctx.translate(Math.round(footX), Math.round(footY + petBob));
                if (petTilt !== 0) {
                  ctx.rotate(petTilt);
                }
                const flipX = shouldFlipSpriteForFacing(activeCompanionPet.sprite, petDesiredFacing)
                  ? -1
                  : 1;
                ctx.scale(
                  flipX * breathScaleX * swapScale,
                  breathScaleY * swapScale * uprightScaleY
                );
                drawPixelSprite(
                  ctx,
                  activeCompanionPet.sprite,
                  Math.round(-petSpriteSize / 2),
                  -petSpriteSize,
                  petSpriteSize
                );
                ctx.restore();
              },
            });
          }
        }
      }

      // Remote Co-Op Partners (Smoothly Interpolated — supports up to 3P party on same map/town)
      const allRemotePlayers =
        s.remotePlayers && s.remotePlayers.length > 0
          ? s.remotePlayers
          : s.remotePlayer
            ? [s.remotePlayer]
            : [];
      const activeRemotePlayerKeys = new Set<string>();
      const rpLerpAlpha = Math.min(1, 18 * dt);
      for (const rp of allRemotePlayers) {
        const rpKey = rp.peerId || rp.role;
        activeRemotePlayerKeys.add(rpKey);
        const sameRemoteScope =
          rp.mapId === s.currentMapScopeId &&
          (rp.townId ?? null) === (s.currentTownScopeId ?? null);
        let rl = remoteLerpsRef.current.get(rpKey);
        if (!rl) {
          rl = { fx: rp.fx, fy: rp.fy, walkPhase: 0, prevMapKey: '', active: false };
          remoteLerpsRef.current.set(rpKey, rl);
        }
        if (!sameRemoteScope) {
          rl.active = false;
          continue;
        }
        const rpScopeKey = `${rp.mapId}:${rp.townId ?? ''}`;
        if (
          !rl.active ||
          rl.prevMapKey !== rpScopeKey ||
          Math.hypot(rp.fx - rl.fx, rp.fy - rl.fy) > 10
        ) {
          rl.fx = rp.fx;
          rl.fy = rp.fy;
          rl.active = true;
          rl.prevMapKey = rpScopeKey;
        } else {
          rl.fx += (rp.fx - rl.fx) * rpLerpAlpha;
          rl.fy += (rp.fy - rl.fy) * rpLerpAlpha;
        }
        const rpWorld = getContinuousWorldPos(rl.fx, rl.fy, TILE_PX);
        const rpScreenX = rpWorld.x - camX;
        const rpScreenY = rpWorld.y - camY;
        const rpOnScreen =
          rpScreenX >= -TILE_PX * 2 &&
          rpScreenX <= effW + TILE_PX * 2 &&
          rpScreenY >= -TILE_PX * 2 &&
          rpScreenY <= effH + TILE_PX * 2;
        if (!rpOnScreen) continue;

        const rpVisual = (rp.spriteKey || heroVisual) as SpriteKey;
        const rpSpriteSize = isHdHeroSpriteKey(rpVisual) ? 18 : 15;
        const rpOffset = Math.floor((TILE_PX - rpSpriteSize) / 2);
        const rpy = rpWorld.y - TILE_PX / 2 - camY;
        const rpDist = Math.hypot(rp.fx - rl.fx, rp.fy - rl.fy);
        const rpIsMoving = rpDist > 0.025;
        if (rpIsMoving) {
          rl.walkPhase = (rl.walkPhase + dt * 11.5) % (Math.PI * 200);
        }
        const rpDir4 = rp.dir ?? 'down';
        const rpWalkWeight = s.calmMotion ? 0 : rpIsMoving ? 1 : 0;
        const rpPose = computeDirectionalWalkPose(
          rl.walkPhase,
          rpWalkWeight,
          nowMs / 435 + (rp.role === 'p3' ? 3.4 : 1.9),
          rpDir4,
          s.calmMotion
        );
        const rpLiftRatio = s.calmMotion ? 0 : Math.min(1, Math.abs(rpPose.bobY) / 2.6);
        const isP3Palette = rp.role === 'p3';
        const ringFill = isP3Palette ? 'rgba(167, 139, 250, 0.34)' : 'rgba(56, 189, 248, 0.34)';
        const ringStroke = isP3Palette ? 'rgba(167, 139, 250, 0.94)' : 'rgba(56, 189, 248, 0.92)';

        actorQueue.push({
          sortY: rpWorld.y,
          draw: () => {
            drawSoftDropShadow(
              ctx,
              rpWorld.x - camX + rpPose.swayX,
              rpy + rpOffset + rpSpriteSize - 1.2,
              8.2 * rpPose.shadowScaleX,
              2.9 * rpPose.shadowScaleY,
              0.52 * (1 - rpLiftRatio * 0.22)
            );
            ctx.fillStyle = ringFill;
            ctx.beginPath();
            ctx.ellipse(
              rpWorld.x - camX + rpPose.swayX,
              rpy + rpOffset + rpSpriteSize - 1.5,
              6.8 * rpPose.shadowScaleX,
              2.3 * rpPose.shadowScaleY,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.strokeStyle = ringStroke;
            ctx.lineWidth = 0.85;
            ctx.stroke();

            const rpFootX = Math.round(rpWorld.x - camX + rpPose.swayX);
            const rpFootY = Math.round(rpy + rpOffset + rpSpriteSize + rpPose.bobY);
            ctx.save();
            ctx.translate(rpFootX, rpFootY);
            if (rpPose.leanRad !== 0) {
              ctx.rotate(rpPose.leanRad);
            }
            ctx.scale(rpPose.scaleX, rpPose.scaleY * uprightScaleY);
            ctx.shadowColor = 'rgba(4, 8, 16, 0.7)';
            ctx.shadowBlur = 2.2;
            ctx.shadowOffsetY = 1;
            drawDirectionalPixelSprite({
              ctx,
              spriteKey: rpVisual,
              drawSize: rpSpriteSize,
              dir: rpDir4,
              walkWeight: rpWalkWeight,
              crownAccessory: rp.crownAccessory,
              spriteOpts: { ascensionId: rp.ascensionId ?? null },
            });
            ctx.restore();
          },
        });
      }
      for (const k of remoteLerpsRef.current.keys()) {
        if (!activeRemotePlayerKeys.has(k)) {
          remoteLerpsRef.current.delete(k);
        }
      }

      // Remote Co-Op Peer Summons (Instantiated, smoothly interpolated & pruned by `${ownerPeerId}:${summonId}`)
      const remoteSums = s.remotePeerSummons ?? [];
      const activeRemoteSumKeys = new Set<string>();
      const sumLerpAlpha = Math.min(1, 16 * dt);
      for (const ps of remoteSums) {
        if (ps.scope !== 'overworld' || ps.hp <= 0 || ps.animState === 'despawn') continue;
        if (ps.mapId && ps.mapId !== s.currentMapScopeId) continue;
        if ((ps.townId ?? null) !== (s.currentTownScopeId ?? null)) continue;
        const compositeKey = `${ps.ownerPeerId}:${ps.summonId}`;
        activeRemoteSumKeys.add(compositeKey);
        const scopeKey = `${ps.mapId ?? s.currentMapScopeId}:${ps.townId ?? ''}`;
        let sl = remoteSummonLerpsRef.current.get(compositeKey);
        if (!sl || sl.scopeKey !== scopeKey || Math.hypot(ps.x - sl.fx, ps.y - sl.fy) > 10) {
          sl = { fx: ps.x, fy: ps.y, scopeKey };
          remoteSummonLerpsRef.current.set(compositeKey, sl);
        } else {
          sl.fx += (ps.x - sl.fx) * sumLerpAlpha;
          sl.fy += (ps.y - sl.fy) * sumLerpAlpha;
        }
        const psWorld = getContinuousWorldPos(sl.fx, sl.fy, TILE_PX);
        const psScreenX = psWorld.x - camX;
        const psScreenY = psWorld.y - camY;
        if (
          psScreenX < -TILE_PX * 2 ||
          psScreenX > effW + TILE_PX * 2 ||
          psScreenY < -TILE_PX * 2 ||
          psScreenY > effH + TILE_PX * 2
        ) {
          continue;
        }
        const psSize = 14;
        const psBob = s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.006 + ps.x) * 1.1;
        actorQueue.push({
          sortY: psWorld.y - 0.1,
          draw: () => {
            drawSoftDropShadow(ctx, psScreenX, psScreenY + 3.2, 6.2, 2.3, 0.46);
            ctx.fillStyle = 'rgba(45, 212, 191, 0.30)';
            ctx.beginPath();
            ctx.ellipse(psScreenX, psScreenY + 3, 5.2, 1.9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(Math.round(psScreenX), Math.round(psScreenY + 3 + psBob));
            const psDesiredFacing: FacingDirection = ps.facing === 'left' ? -1 : 1;
            if (shouldFlipSpriteForFacing(ps.sprite, psDesiredFacing)) ctx.scale(-1, 1);
            drawPixelSprite(
              ctx,
              ps.sprite as SpriteKey,
              Math.round(-psSize / 2),
              -psSize,
              psSize
            );
            ctx.restore();
          },
        });
      }
      for (const k of remoteSummonLerpsRef.current.keys()) {
        if (!activeRemoteSumKeys.has(k)) {
          remoteSummonLerpsRef.current.delete(k);
        }
      }

      actorQueue.sort((a, b) => a.sortY - b.sortY);
      for (const item of actorQueue) {
        item.draw();
      }

      // PASS 6: Overhead Level & Quest Badges (Compact, anchored cleanly above each sprite's head, with collision avoidance)
      const NORMAL_BADGE_FONT = '700 3.8px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      const ELITE_BADGE_FONT = '700 4.2px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.font = NORMAL_BADGE_FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      interface BadgeRect {
        x: number;
        y: number;
        w: number;
        h: number;
      }
      const placedBadgeRects: BadgeRect[] = [];
      const actorBodyRects: BadgeRect[] = [];
      const rectsOverlap = (a: BadgeRect, b: BadgeRect, pad = 1.0): boolean =>
        a.x < b.x + b.w + pad &&
        a.x + a.w + pad > b.x &&
        a.y < b.y + b.h + pad &&
        a.y + a.h + pad > b.y;

      const resolveNonOverlappingBadgeRect = (
        cx: number,
        desiredBoxY: number,
        boxW: number,
        boxH: number,
        avoidActors = false
      ): number => {
        const bx = Math.round(cx - boxW / 2);
        let by = Math.round(desiredBoxY);
        const stepY = Math.max(5.5, Math.ceil(boxH + 1.0));
        for (let attempt = 0; attempt < 7; attempt++) {
          const cand: BadgeRect = { x: bx, y: by, w: boxW, h: boxH };
          const hitBadge = placedBadgeRects.some((r) => rectsOverlap(cand, r, 1.0));
          const hitActor = avoidActors ? actorBodyRects.some((r) => rectsOverlap(cand, r, 1.2)) : false;
          if (!hitBadge && !hitActor) break;
          by -= stepY;
        }
        placedBadgeRects.push({ x: bx, y: by, w: boxW, h: boxH });
        return by;
      };

      const drawResolvedBadgeWithIcon = (
        opts: Parameters<typeof drawFloatingPixelBadgeWithIcon>[1] & { avoidActors?: boolean }
      ): number => {
        const padX = opts.padX ?? 1.6;
        const iconSize = Math.max(0.4, Math.min(0.65, opts.boxH * 0.095));
        const iconSlotW = opts.icon ? Math.max(3.6, 7 * iconSize + 1.1) : 0;
        const boxW = Math.ceil(padX * 2 + iconSlotW + ctx.measureText(opts.label).width);
        const resolvedY = resolveNonOverlappingBadgeRect(
          opts.cx,
          opts.boxY,
          boxW,
          opts.boxH,
          Boolean(opts.avoidActors)
        );
        drawFloatingPixelBadgeWithIcon(ctx, { ...opts, boxY: resolvedY });
        return resolvedY;
      };

      for (const ent of s.entities) {
        if (ent.defeated) continue;
        const rt =
          !s.isMultiplayerGuest && !s.isTownMap
            ? monsterAiMapRef.current.get(ent.id)
            : undefined;
        const mobFx = rt ? rt.fx : ent.x + 0.5;
        const mobFy = rt ? rt.fy : ent.y + 0.5;
        const mobTx = Math.floor(mobFx);
        const mobTy = Math.floor(mobFy);
        if (mobTx < startCol - 1 || mobTx > endCol + 1 || mobTy < startRow - 1 || mobTy > endRow + 1) continue;
        if ((s.fogGrid[mobTy]?.[mobTx] ?? s.fogGrid[ent.y]?.[ent.x] ?? 0) === 0) continue;
        const entDist = Math.hypot(mobFx - heroFloatX, mobFy - heroFloatY);
        if (entDist > maxViewRadius) continue;
        const inProximity = entDist <= proximityRadius;

        const motion = getMobAsyncMotion(ent, nowMs, TILE_PX, s.prefersReducedMotion);
        const mPos = rt
          ? getContinuousWorldPos(rt.fx, rt.fy, TILE_PX)
          : getMobWorldPos(ent, TILE_PX, isTileWalkable);
        const rtMoving = Boolean(rt && Math.hypot(rt.vx, rt.vy) > 0.12);
        const drawCx = mPos.x + (rt ? 0 : motion.dx);
        const drawCy = mPos.y + (rt ? 0 : motion.dy);
        const walkBobY =
          rtMoving && !s.prefersReducedMotion
            ? -Math.abs(Math.sin(rt!.walkCycle)) * 2.1
            : motion.bobY;
        const badgeScreenX = drawCx - camX;
        const ey = drawCy - TILE_PX / 2 - camY;
        if (badgeScreenX < -28 || badgeScreenX > effW + 28 || ey < -32 || ey > effH + 24) continue;

        const isAscendedCanvas = Boolean(cachedHeroAscId);
        const isCampaignCompleteCanvas = isCampaignCompleted(s.hero);
        const scaledTpl = scaleRoamingEntity(ent, s.hero.tier, {
          isAscended: isAscendedCanvas,
          campaignComplete: isCampaignCompleteCanvas,
        });
        const displayLevel = ent.isRaid
          ? isAscendedCanvas
            ? Math.max(300, ent.level)
            : ent.level
          : scaledTpl
            ? scaledTpl.level
            : ent.level;
        const isMobInBattle = Boolean(s.inBattleEntityIds?.includes(ent.id));
        const baseLabelText = !inProximity
          ? ent.isRaid
            ? '??? ★'
            : ent.isWorldEvent
              ? '??? ★ EVENT'
              : ent.isBloodMoonBossSpawn
                ? '??? ★ BLOOD'
                : ent.isRoamingChampion
                  ? '??? ★ CHAMP'
                  : '???'
          : ent.isRaid
            ? `Lv.${displayLevel} ★ RAID`
            : ent.isWorldEvent
              ? `Lv.${displayLevel} ★ EVENT`
              : ent.isBloodMoonBossSpawn
                ? `Lv.${displayLevel} ★ BLOOD`
                : ent.isRoamingChampion
                  ? `Lv.${displayLevel} ★ CHAMP`
                  : ent.isBoss
                    ? `Lv.${displayLevel} ★`
                    : `Lv.${displayLevel}`;
        const labelText = isMobInBattle ? `${baseLabelText} · IN BATTLE` : baseLabelText;

        const isDynamicLiveEventMob = Boolean(
          ent.packId?.startsWith('live-event-') || ent.isAmbushSpawn
        );
        const isEliteBadge = Boolean(
          (ent.isRaid ||
            ent.isBoss ||
            ent.isWorldEvent ||
            ent.isRoamingChampion ||
            isDynamicLiveEventMob ||
            isMobInBattle) &&
            inProximity
        );
        const showBoxFrame = isEliteBadge || entDist <= 2.75;
        ctx.font = isEliteBadge ? ELITE_BADGE_FONT : NORMAL_BADGE_FONT;
        const textW = ctx.measureText(labelText).width;
        const boxW =
          Math.ceil(textW) +
          ((ent.isRaid || ent.isWorldEvent || ent.isBloodMoonBossSpawn || ent.isRoamingChampion) &&
          inProximity
            ? 3
            : ent.isBoss
              ? 2.5
              : 2.2);
        const boxH =
          (ent.isRaid || ent.isWorldEvent || ent.isBloodMoonBossSpawn || ent.isRoamingChampion) &&
          inProximity
            ? 5.8
            : ent.isBoss && inProximity
              ? 5.2
              : 4.8;

        // Match exact sprite render dimensions from Pass 5 so badges sit cleanly above the head
        const actualSpriteSize = getEntityOverworldSpriteSize(ent);
        const spriteOffset = Math.floor((TILE_PX - actualSpriteSize) / 2);
        const breathTopShift = (motion.scaleY - 1) * actualSpriteSize;
        const spriteTopY =
          ey + spriteOffset + walkBobY + (rtMoving ? 0 : motion.jitterDy) - breathTopShift;

        const cx = Math.round(drawCx + (rtMoving ? 0 : motion.jitterDx * 0.65) - camX);
        const boxX = Math.round(cx - boxW / 2);
        const headGap =
          ent.isRaid || ent.isWorldEvent || ent.isBloodMoonBossSpawn || ent.isRoamingChampion
            ? 1.8
            : 1.3;
        const rawBoxY = Math.round(spriteTopY - boxH - headGap);
        if (ent.isRaid || ent.isBoss || ent.isRoamingChampion) {
          actorBodyRects.push({
            x: Math.round(cx - actualSpriteSize * 0.42),
            y: Math.round(spriteTopY),
            w: Math.round(actualSpriteSize * 0.84),
            h: Math.round(actualSpriteSize),
          });
        }
        const boxY =
          showBoxFrame || inProximity
            ? resolveNonOverlappingBadgeRect(cx, rawBoxY, boxW, boxH, false)
            : rawBoxY;

        const levelDiff = displayLevel - s.hero.level;
        let textColor = '#4ADE80';
        let borderColor = 'rgba(74, 222, 128, 0.55)';
        if (isMobInBattle) {
          textColor = '#FDE047';
          borderColor = 'rgba(245, 158, 11, 0.96)';
        } else if (!inProximity) {
          textColor = '#64748B';
          borderColor = 'rgba(100, 116, 139, 0.35)';
        } else if (ent.isRaid) {
          textColor = '#FEF08A';
          borderColor = 'rgba(251, 191, 36, 0.98)';
        } else if (ent.isRoamingChampion) {
          textColor = '#FDE047';
          borderColor = 'rgba(245, 158, 11, 0.98)';
        } else if (ent.isWorldEvent || isDynamicLiveEventMob) {
          textColor = '#FDA4AF';
          borderColor = 'rgba(244, 63, 94, 0.98)';
        } else if (ent.isBloodMoonBossSpawn) {
          textColor = '#FCA5A5';
          borderColor = 'rgba(220, 38, 38, 0.96)';
        } else if (ent.isBoss) {
          if (ent.enemyId === 'hippocampus_boss') {
            textColor = '#BAE6FD';
            borderColor = 'rgba(56, 189, 248, 0.92)';
          } else {
            textColor = '#FDE68A';
            borderColor = 'rgba(212, 162, 76, 0.95)';
          }
        } else if (levelDiff > 25) {
          textColor = '#F87171';
          borderColor = 'rgba(248, 113, 113, 0.65)';
        } else if (levelDiff > 5) {
          textColor = '#FBBF24';
          borderColor = 'rgba(251, 191, 36, 0.65)';
        } else if (levelDiff < -6) {
          textColor = '#94A3B8';
          borderColor = 'rgba(148, 163, 184, 0.48)';
        }

        if (showBoxFrame) {
          ctx.fillStyle = inProximity ? 'rgba(9, 12, 18, 0.88)' : 'rgba(6, 8, 12, 0.72)';
          ctx.fillRect(boxX, boxY, boxW, boxH);
          ctx.strokeStyle = '#090708';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(boxX - 0.2, boxY - 0.2, boxW + 0.4, boxH + 0.4);
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = 0.55;
          ctx.strokeRect(boxX + 0.25, boxY + 0.25, boxW - 0.5, boxH - 0.5);
          ctx.fillStyle = textColor;
          ctx.fillText(labelText, cx, boxY + boxH / 2 + 0.15);
        } else if (inProximity) {
          // Subtle compact floating level text for foreground/mid-pack minions without bulky box clutter
          ctx.fillStyle = 'rgba(6, 8, 12, 0.82)';
          ctx.fillText(labelText, cx + 0.4, boxY + boxH / 2 + 0.55);
          ctx.fillStyle = textColor;
          ctx.fillText(labelText, cx, boxY + boxH / 2 + 0.15);
        }

        if (rt && inProximity) {
          drawMonsterBehaviorIndicator(ctx, rt, cx, boxY, nowMs, s.prefersReducedMotion);
        }
      }

      // Remote Co-Op Player Overhead Nameplates (always visible on screen for same map/town)
      for (const rp of allRemotePlayers) {
        const sameScope =
          rp.mapId === s.currentMapScopeId &&
          (rp.townId ?? null) === (s.currentTownScopeId ?? null);
        const rl = remoteLerpsRef.current.get(rp.peerId || rp.role);
        if (!sameScope || !rl || !rl.active) continue;
        const rpWorld = getContinuousWorldPos(rl.fx, rl.fy, TILE_PX);
        const rpScreenX = rpWorld.x - camX;
        const rpScreenY = rpWorld.y - camY;
        if (
          rpScreenX >= -TILE_PX * 2 &&
          rpScreenX <= effW + TILE_PX * 2 &&
          rpScreenY >= -TILE_PX * 2 &&
          rpScreenY <= effH + TILE_PX * 2
        ) {
          const rpVisual = (rp.spriteKey || heroVisual) as SpriteKey;
          const rpSpriteSize = isHdHeroSpriteKey(rpVisual) ? 18 : 15;
          const rpOffset = Math.floor((TILE_PX - rpSpriteSize) / 2);
          const rpTag = `${rp.role.toUpperCase()} · ${rp.name}${rp.inCombatEntityId ? ' [BATTLING]' : ''}`;
          ctx.font = ELITE_BADGE_FONT;
          const rpTw = ctx.measureText(rpTag).width;
          const rpBw = Math.ceil(rpTw) + 3.2;
          const rpBh = 5.4;
          const rpCx = Math.round(rpWorld.x - camX);
          const rpBx = Math.round(rpCx - rpBw / 2);
          const rpBy = Math.round(rpWorld.y - TILE_PX / 2 - camY + rpOffset - rpBh - 2.2);
          const isP3 = rp.role === 'p3';
          ctx.fillStyle = 'rgba(7, 13, 24, 0.92)';
          ctx.fillRect(rpBx, rpBy, rpBw, rpBh);
          ctx.strokeStyle = isP3 ? '#A78BFA' : '#38BDF8';
          ctx.lineWidth = 0.65;
          ctx.strokeRect(rpBx, rpBy, rpBw, rpBh);
          ctx.fillStyle = isP3 ? '#DDD6FE' : '#BAE6FD';
          ctx.fillText(rpTag, rpCx, rpBy + rpBh / 2 + 0.15);
        }
      }

      // Unopened Treasure Chest Overhead Badges inside Proximity Ring (frustum-culled)
      ctx.font = NORMAL_BADGE_FONT;
      for (const chest of chestNodes) {
        if (chest.x < startCol || chest.x > endCol || chest.y < startRow || chest.y > endRow) continue;
        if ((s.hero.openedChestIds ?? []).includes(chest.id)) continue;
        if ((s.fogGrid[chest.y]?.[chest.x] ?? 0) === 0) continue;
        const chestDist = Math.hypot(chest.x + 0.5 - heroFloatX, chest.y + 0.5 - heroFloatY);
        if (chestDist > proximityRadius) continue;
        const cCenter = getCellCentroid(chest.x, chest.y, TILE_PX);
        drawResolvedBadgeWithIcon({
          cx: Math.round(cCenter.x - camX),
          boxY: Math.round(cCenter.y - camY - 15),
          boxH: 4.8,
          label: 'Chest',
          icon: 'star',
          iconPrimaryHex: '#FBBF24',
          iconHighlightHex: '#FEF9C3',
          bgColor: 'rgba(9, 12, 18, 0.90)',
          borderColor: 'rgba(251, 191, 36, 0.85)',
          textColor: '#FDE68A',
          avoidActors: true,
        });
      }

      // Maritime Port Floating Name Badges
      ctx.font = ELITE_BADGE_FONT;
      for (const pt of visiblePorts) {
        if (pt.fog === 0) continue;
        if (pt.dist > maxViewRadius) continue;
        const portDef = getPortAt(pt.cell.x, pt.cell.y, s.activePorts);
        if (!portDef) continue;
        const inProx = pt.dist <= proximityRadius;
        const bobY = s.prefersReducedMotion ? 0 : Math.sin(nowMs * 0.003 + pt.cell.x) * 0.85;
        drawResolvedBadgeWithIcon({
          cx: Math.round(pt.center.x - camX),
          boxY: Math.round(pt.center.y - camY - 26 + bobY),
          boxH: 5.4,
          label: portDef.name,
          icon: 'anchor',
          iconPrimaryHex: inProx ? '#38BDF8' : '#7DD3FC',
          iconHighlightHex: '#E0F2FE',
          bgColor: inProx ? 'rgba(9, 14, 24, 0.94)' : 'rgba(6, 10, 18, 0.78)',
          borderColor: inProx ? 'rgba(56, 189, 248, 0.95)' : 'rgba(56, 189, 248, 0.45)',
          textColor: inProx ? '#BAE6FD' : '#7DD3FC',
          avoidActors: true,
        });
      }

      // Portal Rift Overhead Nameplates (Realm Portal + Realm Leader Name & Title + Damage-Push PB)
      const renderedPortalBadgeCoords = new Set<string>();
      ctx.font = ELITE_BADGE_FONT;
      for (const st of visibleStructures) {
        if (st.cell.tile !== 'portal') continue;
        if (st.fog === 0) continue;
        if (st.dist > maxViewRadius) continue;
        if (s.isTownMap || s.isGauntletFloor || s.isThemedZone) continue;
        const coordKey = `${st.cell.x},${st.cell.y}`;
        if (renderedPortalBadgeCoords.has(coordKey)) continue;
        renderedPortalBadgeCoords.add(coordKey);
        const pNode = s.activeNodes.find((n) => n.kind === 'portal' && n.x === st.cell.x && n.y === st.cell.y);
        const outerRealm = pNode?.outerRealmId ? OUTER_REALM_BY_ID[pNode.outerRealmId as OuterRealmId] : undefined;
        const inProx = st.dist <= proximityRadius;
        const isHellPortal = pNode?.portalTheme === 'hell' || outerRealm?.id === 'hell';
        const isPaleBastion = pNode?.portalTheme === 'pale_bastion' || outerRealm?.id === 'pale_bastion';
        const isAstral = pNode?.portalTheme === 'astral_spire' || outerRealm?.id === 'astral_archive';
        const isReturnPortal = pNode?.portalTargetMap === 'world';

        const resolvedRealmId: CustomRealmPortalId | null = isReturnPortal
          ? null
          : outerRealm
            ? outerRealm.id
            : isHellPortal
              ? 'hell'
              : isPaleBastion
                ? 'pale_bastion'
                : isAstral
                  ? 'astral_archive'
                  : 'atlantis';
        const realmLeader = resolvedRealmId
          ? IMMORTAL_ENCOUNTERS[
              resolvedRealmId === 'atlantis'
                ? 'immortal_poseidon'
                : OUTER_REALM_BY_ID[resolvedRealmId as OuterRealmId]?.immortalId ?? 'immortal_poseidon'
            ]
          : null;
        const localPb = resolvedRealmId ? getLocalRealmPersonalBest(resolvedRealmId) : null;
        const pbSuffix = localPb && localPb.maxDamage > 0 ? ` · PB ${formatNumber(localPb.maxDamage)}` : '';

        const portalTitle = isReturnPortal
          ? 'Return to Earth'
          : isPaleBastion
            ? 'Pale Bastion Gate'
            : isAstral
              ? 'Astral Spire Gate'
              : outerRealm
                ? outerRealm.name
                : isHellPortal
                  ? 'Hell — Seventh Pit'
                  : 'Atlantis Sanctum';

        const portalBadgeLabel = isReturnPortal
          ? 'Return to Earth'
          : inProx && realmLeader
            ? `${portalTitle} · ${realmLeader.name}, ${realmLeader.title}${pbSuffix}`
            : realmLeader
              ? `${portalTitle} · ${realmLeader.name}`
              : portalTitle;

        const basePrimary = isHellPortal
          ? inProx
            ? '#FB923C'
            : '#EF4444'
          : isPaleBastion
            ? '#D4A24C'
            : isAstral
              ? '#A855F7'
              : outerRealm
                ? outerRealm.primaryHex
                : inProx
                  ? '#2DD4BF'
                  : '#64748B';
        const baseSecondary = isHellPortal
          ? '#FEF08A'
          : isPaleBastion
            ? '#F5F3DF'
            : isAstral
              ? '#E9D5FF'
              : outerRealm
                ? outerRealm.secondaryHex
                : '#ECFEFF';

        drawResolvedBadgeWithIcon({
          cx: Math.round(st.center.x - camX),
          boxY: Math.round(st.center.y - camY - 28),
          boxH: 5.6,
          label: portalBadgeLabel,
          icon: 'rift',
          iconPrimaryHex: basePrimary,
          iconHighlightHex: baseSecondary,
          bgColor: isHellPortal
            ? inProx
              ? 'rgba(69, 10, 10, 0.95)'
              : 'rgba(28, 6, 8, 0.88)'
            : inProx
              ? 'rgba(9, 14, 24, 0.95)'
              : 'rgba(6, 8, 12, 0.78)',
          borderColor: inProx ? basePrimary : isHellPortal ? 'rgba(220, 38, 38, 0.65)' : 'rgba(148, 163, 184, 0.45)',
          textColor: inProx ? baseSecondary : basePrimary,
          avoidActors: true,
        });
      }

      // Regional & Themed-Zone 20-Wave Dungeon Overhead Badges
      if (!s.isTownMap && !s.isGauntletFloor && !s.isPaleBastionRealm && !s.isAstralSpireRealm) {
        ctx.font = NORMAL_BADGE_FONT;
        if (s.isThemedZone) {
          const completedSet = new Set(s.hero.completedDungeonIds ?? []);
          for (const dNode of s.activeNodes) {
            if (dNode.kind !== 'portal' || !dNode.id.startsWith('zone-dungeon-')) continue;
            if ((s.fogGrid[dNode.y]?.[dNode.x] ?? 0) === 0) continue;
            const dDist = Math.hypot(dNode.x + 0.5 - heroFloatX, dNode.y + 0.5 - heroFloatY);
            if (dDist > maxViewRadius) continue;
            const dDef = dNode.dungeonId ? STONEHENGE_DUNGEONS[dNode.dungeonId] : undefined;
            if (!dDef) continue;
            const inProx = dDist <= proximityRadius;
            const themeMeta = getDungeonThemeMeta(dDef.themeKind, dDef);
            const dCenter = getCellCentroid(dNode.x, dNode.y, TILE_PX);
            const isCleared = completedSet.has(dDef.id);
            const label = isCleared ? `${dDef.name} ✓` : dDef.name;
            drawResolvedBadgeWithIcon({
              cx: Math.round(dCenter.x - camX),
              boxY: Math.round(dCenter.y - camY - 25),
              boxH: 5.2,
              label,
              icon: isCleared ? 'check' : 'sword',
              iconPrimaryHex: inProx ? themeMeta.mapTextHex : '#64748B',
              iconHighlightHex: '#FFFFFF',
              bgColor: inProx ? 'rgba(9, 12, 18, 0.94)' : 'rgba(6, 8, 12, 0.74)',
              borderColor: inProx ? themeMeta.strokeRgba : 'rgba(100, 116, 139, 0.35)',
              textColor: inProx ? themeMeta.mapTextHex : '#94A3B8',
              avoidActors: true,
            });
          }
        } else {
          for (const st of visibleStructures) {
            if (st.fog === 0) continue;
            if (st.dist > maxViewRadius) continue;
            const dNode = s.activeNodes.find(
              (n) => n.kind === 'portal' && n.x === st.cell.x && n.y === st.cell.y && Boolean(n.dungeonId)
            );
            if (!dNode && !isDungeonEntranceTile(st.cell.tile, st.cell.biome)) continue;
            const dungeonDef = findDungeonAt(st.cell.x, st.cell.y, st.cell.biome, st.cell.tile, dNode?.dungeonId);
            if (!dungeonDef) continue;
            const inProx = st.dist <= proximityRadius;
            const themeMeta = getDungeonThemeMeta(dungeonDef.themeKind, dungeonDef);
            const rawTag =
              dungeonDef.id === 'dungeon_ur_ziggurat'
                ? 'Ziggurat'
                : dungeonDef.id === 'dungeon_avebury_solstice'
                  ? 'Avebury'
                  : themeMeta.mapBadge.replace(/^⚔\s*/, '');
            drawResolvedBadgeWithIcon({
              cx: Math.round(st.center.x - camX),
              boxY: Math.round(st.center.y - camY - 23.5),
              boxH: 5.0,
              label: rawTag,
              icon: 'sword',
              iconPrimaryHex: inProx ? themeMeta.mapTextHex : '#64748B',
              iconHighlightHex: '#FFFFFF',
              bgColor: inProx ? 'rgba(9, 12, 18, 0.92)' : 'rgba(6, 8, 12, 0.72)',
              borderColor: inProx ? themeMeta.strokeRgba : 'rgba(100, 116, 139, 0.35)',
              textColor: inProx ? themeMeta.mapTextHex : '#64748B',
              avoidActors: true,
            });
          }
        }
      }

      const questMarkerNowMs = Date.now();
      for (const npc of questNpcs) {
        if (npc.x < startCol || npc.x > endCol || npc.y < startRow || npc.y > endRow) continue;
        if ((s.fogGrid[npc.y]?.[npc.x] ?? 0) === 0) continue;
        const npcDist = Math.hypot(npc.x + 0.5 - heroFloatX, npc.y + 0.5 - heroFloatY);
        if (npcDist > maxViewRadius) continue;
        const inProximity = npcDist <= proximityRadius;

        const nCenter = getCellCentroid(npc.x, npc.y, TILE_PX);
        const ny = nCenter.y - TILE_PX / 2 - camY;
        const npcSize = getNpcOverworldSpriteSize(npc.sprite);
        const npcOffset = Math.floor((TILE_PX - npcSize) / 2);
        const npcBob = s.prefersReducedMotion ? 0 : Math.floor(tick / 7) % 2 === 0 ? 0 : -1;

        ctx.font = ELITE_BADGE_FONT;
        const hasHdProp = 'hdPropKey' in npc && Boolean(npc.hdPropKey);
        const isTrainingAltar =
          'isBastionTrainingAltar' in npc && Boolean(npc.isBastionTrainingAltar);
        const propSz = 'hdPropSize' in npc && npc.hdPropSize ? npc.hdPropSize : 50;
        const spriteTopY = isTrainingAltar
          ? nCenter.y - camY - 54
          : hasHdProp
            ? nCenter.y - camY - propSz * 0.68
            : ny + npcOffset + npcBob;
        const badgeCx = Math.round(nCenter.x - camX);
        const badgeBoxY = Math.round(spriteTopY - (hasHdProp || isTrainingAltar ? 4 : 7));

        const resolvedNpcBadgeY = drawResolvedBadgeWithIcon({
          cx: badgeCx,
          boxY: badgeBoxY,
          boxH: 5.2,
          label: inProximity ? npc.label : '???',
          icon: inProximity ? npc.badgeIcon : 'exclamation',
          iconPrimaryHex: inProximity ? npc.textColor : '#64748B',
          iconHighlightHex: '#FFFFFF',
          bgColor: inProximity ? 'rgba(9, 12, 18, 0.90)' : 'rgba(6, 8, 12, 0.70)',
          borderColor: inProximity ? npc.borderColor : 'rgba(100, 116, 139, 0.35)',
          textColor: inProximity ? npc.textColor : '#64748B',
          avoidActors: false,
        });

        if (
          npc.questMarkerState === 'available' ||
          npc.questMarkerState === 'in_progress' ||
          npc.questMarkerState === 'ready_to_turn_in'
        ) {
          drawOverworldQuestMarker(ctx, {
            cx: badgeCx,
            cy: resolvedNpcBadgeY - 8.5,
            state: npc.questMarkerState,
            nowMs: questMarkerNowMs,
            prefersReducedMotion: s.prefersReducedMotion,
          });
        }
      }

      // Town Safe-Zone & Astral Spire Overhead Badges
      ctx.font = ELITE_BADGE_FONT;
      for (const st of visibleStructures) {
        if (st.fog === 0 || st.dist > maxViewRadius) continue;
        if (st.cell.tile === 'town' && !s.isThemedZone && !s.isGauntletFloor && !s.isTownMap) {
          const safeTown = getSafeTownAt(st.cell.x, st.cell.y, s.isGreeceMap ? 'ancient_greece' : 'world');
          if (!safeTown) continue;
          const inProx = st.dist <= proximityRadius;
          drawResolvedBadgeWithIcon({
            cx: Math.round(st.center.x - camX),
            boxY: Math.round(st.center.y - camY - 27),
            boxH: 5.8,
            label: `SAFE TOWN · ${safeTown.name}`,
            icon: 'shield',
            iconPrimaryHex: inProx ? '#34D399' : '#10B981',
            iconHighlightHex: '#ECFDF5',
            bgColor: inProx ? 'rgba(6, 26, 20, 0.96)' : 'rgba(6, 18, 16, 0.86)',
            borderColor: inProx ? 'rgba(52, 211, 153, 0.98)' : 'rgba(52, 211, 153, 0.65)',
            textColor: inProx ? '#D1FAE5' : '#A7F3D0',
            avoidActors: true,
          });
        } else if (st.cell.tile === 'astral_spire' && s.hero.tier >= 10 && !s.isTownMap && !s.isThemedZone && !s.isGauntletFloor) {
          const inProx = st.dist <= proximityRadius;
          drawResolvedBadgeWithIcon({
            cx: Math.round(st.center.x - camX),
            boxY: Math.round(st.center.y - camY - 28),
            boxH: 5.4,
            label: 'Astral Spire',
            icon: 'diamond',
            iconPrimaryHex: inProx ? '#E9D5FF' : '#C084FC',
            iconHighlightHex: '#FFFFFF',
            bgColor: inProx ? 'rgba(20, 12, 40, 0.94)' : 'rgba(12, 8, 22, 0.74)',
            borderColor: inProx ? 'rgba(192, 132, 252, 0.95)' : 'rgba(192, 132, 252, 0.45)',
            textColor: inProx ? '#F3E8FF' : '#C084FC',
            avoidActors: true,
          });
        } else if (st.cell.tile === 'obelisk' && !s.isTownMap && !s.isGauntletFloor) {
          const obeliskNode = s.activeNodes.find(
            (n) => n.kind === 'obelisk' && n.x === st.cell.x && n.y === st.cell.y
          );
          if (!obeliskNode) continue;
          const isAwakened = s.hero.activatedObeliskIds.includes(obeliskNode.id);
          const inProx = st.dist <= proximityRadius;
          drawResolvedBadgeWithIcon({
            cx: Math.round(st.center.x - camX),
            boxY: Math.round(st.center.y - camY - 27),
            boxH: 5.4,
            label: isAwakened ? `${obeliskNode.label} · Awakened` : `${obeliskNode.label} · Obelisk`,
            icon: 'diamond',
            iconPrimaryHex: isAwakened ? '#34D399' : '#38BDF8',
            iconHighlightHex: '#E0F2FE',
            bgColor: inProx ? 'rgba(8, 22, 34, 0.95)' : 'rgba(8, 16, 28, 0.8)',
            borderColor: isAwakened ? 'rgba(52, 211, 153, 0.8)' : 'rgba(56, 189, 248, 0.85)',
            textColor: isAwakened ? '#A7F3D0' : '#BAE6FD',
            avoidActors: true,
          });
        } else if (s.isThemedZone && st.cell.tile === 'summoning_pad') {
          const padOccupied = s.entities.some(
            (e) => !e.defeated && e.isPadSummon && e.x === st.cell.x && e.y === st.cell.y
          );
          if (!padOccupied) {
            drawResolvedBadgeWithIcon({
              cx: Math.round(st.center.x - camX),
              boxY: Math.round(st.center.y - camY - 26),
              boxH: 5.4,
              label: 'Summoning Pad · Spend Tomes',
              icon: 'diamond',
              iconPrimaryHex: '#C084FC',
              iconHighlightHex: '#F5D0FE',
              bgColor: 'rgba(24, 10, 42, 0.94)',
              borderColor: 'rgba(192, 132, 252, 0.95)',
              textColor: '#F3E8FF',
              avoidActors: true,
            });
          }
        } else if (s.isTownMap && st.cell.tile === 'spell_shop') {
          drawResolvedBadgeWithIcon({
            cx: Math.round(st.center.x - camX),
            boxY: Math.round(st.center.y - camY - 27),
            boxH: 5.4,
            label: 'Spell & Skill Shop',
            icon: 'diamond',
            iconPrimaryHex: '#C084FC',
            iconHighlightHex: '#F5D0FE',
            bgColor: 'rgba(22, 12, 38, 0.94)',
            borderColor: 'rgba(168, 85, 247, 0.92)',
            textColor: '#E9D5FF',
            avoidActors: true,
          });
        } else if ((s.isTownMap || s.isGauntletFloor || s.isThemedZone) && st.cell.tile === 'portal') {
          const coordKey = `${st.cell.x},${st.cell.y}`;
          if (renderedPortalBadgeCoords.has(coordKey)) continue;
          renderedPortalBadgeCoords.add(coordKey);
          const portalNode = s.activeNodes.find(
            (n) => n.kind === 'portal' && n.x === st.cell.x && n.y === st.cell.y
          );
          const isGauntletStairs =
            s.isGauntletFloor && Boolean(portalNode?.id.startsWith('gauntlet-stairs-'));
          const isGauntletReturn =
            s.isGauntletFloor && Boolean(portalNode?.id.startsWith('gauntlet-exit-'));
          const isZoneWaypoint =
            s.isThemedZone && Boolean(portalNode?.id.startsWith('zone-waypoint-'));
          const isZoneExit =
            s.isThemedZone && Boolean(portalNode?.id.startsWith('zone-exit-'));
          const isTownExitPortal = isZoneExit && portalNode?.portalTheme === 'town';
          const isOtherThemedPortal = s.isThemedZone && !isZoneWaypoint && !isZoneExit;
          const townGateName = portalNode?.label
            ?.replace(/^Enter\s+/i, '')
            .replace(/^Return\s*→\s*/i, '')
            .trim();
          drawResolvedBadgeWithIcon({
            cx: Math.round(st.center.x - camX),
            boxY: Math.round(st.center.y - camY - (s.isPaleBastionRealm ? 28 : isTownExitPortal ? 28 : 26)),
            boxH: isTownExitPortal ? 5.8 : 5.4,
            label: isZoneWaypoint
              ? 'Zone Waypoint · Fast Travel'
              : isTownExitPortal
                ? `SAFE TOWN · ${townGateName || 'Sanctuary'}`
                : isZoneExit || isOtherThemedPortal
                  ? portalNode?.label ?? 'Zone Gate'
                  : isGauntletStairs
                    ? s.gauntletStairsUnlocked
                      ? 'Ascendant Stairs · Open'
                      : 'Stairs Sealed (Defeat Guardian)'
                    : isGauntletReturn
                      ? 'Exit Spire'
                      : s.isPaleBastionRealm
                        ? 'Pale Bastion Gate'
                        : s.isAstralSpireRealm
                          ? 'Return to Japan'
                          : 'Exit Town Gate',
            icon: isZoneWaypoint ? 'diamond' : isTownExitPortal ? 'shield' : 'door',
            iconPrimaryHex: isZoneWaypoint
              ? '#38BDF8'
              : isTownExitPortal
                ? '#34D399'
                : isZoneExit
                  ? s.themedZoneAccentHex ?? '#FBBF24'
                  : isOtherThemedPortal
                    ? '#C084FC'
                    : isGauntletStairs
                      ? s.gauntletStairsUnlocked
                        ? '#FACC15'
                        : '#FB7185'
                      : s.isPaleBastionRealm
                        ? '#34D399'
                        : s.isAstralSpireRealm || isGauntletReturn
                          ? '#C084FC'
                          : '#5EEAD4',
            iconHighlightHex: isZoneWaypoint
              ? '#E0F2FE'
              : isTownExitPortal
                ? '#ECFDF5'
                : isZoneExit
                  ? '#FEF3C7'
                  : isGauntletStairs
                    ? s.gauntletStairsUnlocked
                      ? '#FEF9C3'
                      : '#FFE4E6'
                    : s.isPaleBastionRealm
                      ? '#F7F2C6'
                      : s.isAstralSpireRealm || isGauntletReturn
                        ? '#F3E8FF'
                        : '#FDE68A',
            bgColor: isZoneWaypoint
              ? 'rgba(8, 22, 34, 0.94)'
              : isTownExitPortal
                ? 'rgba(6, 26, 20, 0.96)'
                : isZoneExit
                  ? 'rgba(20, 14, 8, 0.94)'
                  : isGauntletStairs
                    ? s.gauntletStairsUnlocked
                      ? 'rgba(28, 22, 8, 0.94)'
                      : 'rgba(34, 10, 22, 0.94)'
                    : s.isPaleBastionRealm
                      ? 'rgba(11, 18, 22, 0.94)'
                      : s.isAstralSpireRealm || isGauntletReturn
                        ? 'rgba(20, 12, 38, 0.94)'
                        : 'rgba(6, 20, 16, 0.94)',
            borderColor: isZoneWaypoint
              ? 'rgba(56, 189, 248, 0.95)'
              : isTownExitPortal
                ? 'rgba(52, 211, 153, 0.98)'
                : isZoneExit
                  ? 'rgba(251, 191, 36, 0.92)'
                  : isGauntletStairs
                    ? s.gauntletStairsUnlocked
                      ? 'rgba(250, 204, 21, 0.95)'
                      : 'rgba(244, 63, 94, 0.92)'
                    : s.isPaleBastionRealm
                      ? 'rgba(52, 211, 153, 0.95)'
                      : s.isAstralSpireRealm || isGauntletReturn
                        ? 'rgba(168, 85, 247, 0.94)'
                        : 'rgba(45, 212, 191, 0.95)',
            textColor: isZoneWaypoint
              ? '#BAE6FD'
              : isTownExitPortal
                ? '#D1FAE5'
                : isZoneExit
                  ? '#FEF08A'
                  : isGauntletStairs
                    ? s.gauntletStairsUnlocked
                      ? '#FEF08A'
                      : '#FDA4AF'
                    : s.isPaleBastionRealm
                      ? '#A7F3D0'
                      : s.isAstralSpireRealm || isGauntletReturn
                        ? '#E9D5FF'
                        : '#99F6E4',
            avoidActors: true,
          });
        }
      }

      // Wandering Merchant & Caravan Ambush Badges
      if (
        !s.isGreeceMap &&
        !s.isTownMap &&
        s.wanderingMerchant &&
        nowMs < s.wanderingMerchant.expiresAt
      ) {
        const mEv = s.wanderingMerchant;
        const mFog = s.fogGrid[mEv.y]?.[mEv.x] ?? 0;
        const mDist = Math.hypot(mEv.x + 0.5 - heroFloatX, mEv.y + 0.5 - heroFloatY);
        if (mFog > 0 && mDist <= maxViewRadius) {
          const mCenter = getCellCentroid(mEv.x, mEv.y, TILE_PX);
          const inProx = mDist <= proximityRadius;
          drawResolvedBadgeWithIcon({
            cx: Math.round(mCenter.x - camX),
            boxY: Math.round(mCenter.y - camY - 22.5),
            boxH: 5.4,
            label: inProx ? 'Relic Peddler' : '???',
            icon: 'diamond',
            iconPrimaryHex: '#FBBF24',
            iconHighlightHex: '#FEF08A',
            bgColor: 'rgba(20, 14, 6, 0.94)',
            borderColor: 'rgba(251, 191, 36, 0.92)',
            textColor: '#FDE68A',
            avoidActors: false,
          });
        }
      }

      if (
        !s.isGreeceMap &&
        s.caravanAmbush &&
        !s.caravanAmbush.completed &&
        nowMs < s.caravanAmbush.expiresAt
      ) {
        const cEv = s.caravanAmbush;
        const cFog = s.fogGrid[cEv.y]?.[cEv.x] ?? 0;
        const cDist = Math.hypot(cEv.x + 0.5 - heroFloatX, cEv.y + 0.5 - heroFloatY);
        if (cFog > 0 && cDist <= maxViewRadius) {
          const cCenter = getCellCentroid(cEv.x, cEv.y, TILE_PX);
          const inProx = cDist <= proximityRadius;
          drawResolvedBadgeWithIcon({
            cx: Math.round(cCenter.x - camX),
            boxY: Math.round(cCenter.y - camY - 22.5),
            boxH: 5.4,
            label: inProx ? 'Caravan Ambush' : '???',
            icon: 'sword',
            iconPrimaryHex: '#FB7185',
            iconHighlightHex: '#FFE4E6',
            bgColor: 'rgba(28, 8, 14, 0.94)',
            borderColor: 'rgba(244, 63, 94, 0.92)',
            textColor: '#FDA4AF',
            avoidActors: false,
          });
        }
      }

      if (s.activeLiveEvent && (s.activeLiveEvent.kind === 'cursed_shrine' || s.activeLiveEvent.kind === 'vanguard_rescue')) {
        const ev = s.activeLiveEvent;
        const ax = ev.anchorPos.x;
        const ay = ev.anchorPos.y;
        const aFog = s.fogGrid[ay]?.[ax] ?? 0;
        const aDist = Math.hypot(ax + 0.5 - heroFloatX, ay + 0.5 - heroFloatY);
        if (aFog > 0 && aDist <= maxViewRadius) {
          const aCenter = getCellCentroid(ax, ay, TILE_PX);
          drawResolvedBadgeWithIcon({
            cx: Math.round(aCenter.x - camX),
            boxY: Math.round(aCenter.y - camY - 22.5),
            boxH: 5.4,
            label:
              ev.kind === 'cursed_shrine'
                ? `Cursed Shrine · Wave ${ev.wave}/${ev.totalWaves}`
                : 'Save Vanguard!',
            icon: ev.kind === 'cursed_shrine' ? 'diamond' : 'shield',
            iconPrimaryHex: ev.kind === 'cursed_shrine' ? '#C084FC' : '#34D399',
            iconHighlightHex: '#F8FAFC',
            bgColor: ev.kind === 'cursed_shrine' ? 'rgba(22, 10, 36, 0.94)' : 'rgba(6, 24, 18, 0.94)',
            borderColor: ev.kind === 'cursed_shrine' ? 'rgba(192, 132, 252, 0.92)' : 'rgba(52, 211, 153, 0.92)',
            textColor: ev.kind === 'cursed_shrine' ? '#E9D5FF' : '#A7F3D0',
            avoidActors: false,
          });
        }
      }

      ctx.restore();

      // PASS 7: Atmospheric 3D Depth Lighting, Dynamic Light Pools & Regional Vignette
      const heroScreenX = (heroWorld.x - camX) * effZoom;
      const heroScreenY = (heroWorld.y - camY) * effZoom * tiltY;

      if (s.isPaleBastionRealm) {
        // Throne World deep shadow & swirling pale-emerald mist outer edge vignette
        const mistGrad = ctx.createRadialGradient(
          s.viewport.width * 0.5,
          s.viewport.height * 0.48,
          Math.min(s.viewport.width, s.viewport.height) * 0.28,
          s.viewport.width * 0.5,
          s.viewport.height * 0.5,
          Math.max(s.viewport.width, s.viewport.height) * 0.76
        );
        mistGrad.addColorStop(0, 'rgba(16, 28, 26, 0.02)');
        mistGrad.addColorStop(0.68, 'rgba(8, 20, 18, 0.16)');
        mistGrad.addColorStop(1, 'rgba(5, 11, 14, 0.44)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
      } else if (s.isAstralSpireRealm || s.isGauntletFloor) {
        // Astral Spire / Shattered Gauntlet cosmic nebula veil tinted by celestial floor modifier
        ctx.fillStyle = s.gauntletAmbientTint ?? 'rgba(26, 12, 48, 0.14)';
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
      } else if (isNight) {
        const isBloodMoonNight = Boolean(s.activeWeather?.nightOnly);
        // Moonlit atmospheric filter over the overworld map & explored terrain (crimson-shifted during Blood Moon)
        ctx.fillStyle = isBloodMoonNight
          ? 'rgba(30, 5, 11, 0.34)'
          : 'rgba(8, 15, 36, 0.28)';
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);

        const innerR = Math.max(28, 40 * viewInfo.multiplier * (effZoom / BASE_OVERWORLD_ZOOM));
        const outerR = Math.max(135, 255 * viewInfo.multiplier * (effZoom / BASE_OVERWORLD_ZOOM));
        const grad = ctx.createRadialGradient(
          heroScreenX,
          heroScreenY,
          innerR,
          heroScreenX,
          heroScreenY,
          outerR
        );
        if (isBloodMoonNight) {
          grad.addColorStop(0, 'rgba(252, 165, 165, 0.10)');
          grad.addColorStop(0.48, 'rgba(92, 12, 22, 0.18)');
          grad.addColorStop(1, 'rgba(28, 3, 7, 0.56)');
        } else {
          grad.addColorStop(0, 'rgba(253, 224, 150, 0.10)');
          grad.addColorStop(0.48, 'rgba(12, 22, 52, 0.14)');
          grad.addColorStop(1, 'rgba(4, 10, 26, 0.50)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
      } else {
        if (s.isThemedZone && s.themedZoneAmbientTint) {
          ctx.fillStyle = s.themedZoneAmbientTint;
          ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
        }
      }

      // Dynamic flickering player torchlight radius & environmental light pools across all maps
      const torchFlicker = s.prefersReducedMotion
        ? 1
        : 0.965 + Math.sin(nowMs * 0.0068) * 0.025 + Math.sin(nowMs * 0.017) * 0.012;
      const isDarkAtmosphericMap = Boolean(
        s.isThemedZone || s.isGauntletFloor || s.isAstralSpireRealm || isNight
      );
      if (s.isThemedZone || s.isGauntletFloor || s.isAstralSpireRealm) {
        const innerVisionPx =
          Math.max(74, proximityRadius * TILE_PX * 0.76 * (effZoom / BASE_OVERWORLD_ZOOM)) *
          torchFlicker;
        const outerVisionPx = Math.max(
          innerVisionPx + 75,
          maxViewRadius * TILE_PX * 0.96 * (effZoom / BASE_OVERWORLD_ZOOM)
        );

        // Tighter sightline darkness shroud outside player's warm torchlight radius
        const sightMask = ctx.createRadialGradient(
          heroScreenX,
          heroScreenY - 4,
          innerVisionPx * 0.58,
          heroScreenX,
          heroScreenY - 4,
          outerVisionPx
        );
        sightMask.addColorStop(0, 'rgba(0, 0, 0, 0)');
        sightMask.addColorStop(0.55, isNight ? 'rgba(4, 7, 15, 0.24)' : 'rgba(5, 8, 14, 0.14)');
        sightMask.addColorStop(1, isNight ? 'rgba(2, 4, 10, 0.64)' : 'rgba(3, 5, 10, 0.44)');
        ctx.fillStyle = sightMask;
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
      }

      // Soft additive dynamic lighting glows around hero, torches, braziers, lanterns, shrines & portals
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glowStrength = isDarkAtmosphericMap ? 1 : 0.62;
      const lightPulse = s.prefersReducedMotion ? 1 : 0.9 + Math.sin(nowMs * 0.004) * 0.1;

      const drawSoftLightPool = (
        lx: number,
        ly: number,
        radius: number,
        innerRgb: string,
        innerAlpha: number,
        midRgb: string,
        midAlpha: number
      ) => {
        if (
          lx + radius < 0 ||
          lx - radius > s.viewport.width ||
          ly + radius < 0 ||
          ly - radius > s.viewport.height
        ) {
          return;
        }
        const pool = ctx.createRadialGradient(lx, ly, Math.max(2, radius * 0.06), lx, ly, radius);
        pool.addColorStop(0, `rgba(${innerRgb}, ${(innerAlpha * glowStrength).toFixed(3)})`);
        pool.addColorStop(0.52, `rgba(${midRgb}, ${(midAlpha * glowStrength).toFixed(3)})`);
        pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.fill();
      };

      // Warm / astral lantern halo anchored on player
      const heroGlowR = Math.max(64, 104 * (effZoom / BASE_OVERWORLD_ZOOM)) * torchFlicker;
      drawSoftLightPool(
        heroScreenX,
        heroScreenY - 6,
        heroGlowR,
        s.isGauntletFloor || s.isAstralSpireRealm ? '196, 181, 253' : '253, 198, 120',
        isDarkAtmosphericMap ? 0.17 : 0.13,
        s.isGauntletFloor || s.isAstralSpireRealm ? '139, 92, 246' : '234, 88, 12',
        isDarkAtmosphericMap ? 0.065 : 0.045
      );

      // Additive light pools around shrines, obelisks, portals, towns, temples & flanking lanterns
      for (const st of visibleStructures) {
        const t = st.cell.tile;
        const sx = (st.center.x - camX) * effZoom;
        const sy = (st.center.y - camY) * effZoom * tiltY;
        if (t === 'shrine') {
          const rad = Math.max(46, 74 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 4, rad, '125, 211, 252', 0.24, '56, 189, 248', 0.1);
        } else if (t === 'obelisk') {
          const rad = Math.max(44, 70 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 6, rad, '253, 224, 71', 0.22, '245, 158, 11', 0.09);
        } else if (t === 'summoning_pad') {
          const rad = Math.max(48, 84 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 4, rad, '192, 132, 252', 0.25, '139, 92, 246', 0.11);
        } else if (t === 'portal' || t === 'astral_spire' || t === 'gates_tartarus') {
          const rad =
            Math.max(48, (t === 'portal' ? 86 : 80) * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(
            sx,
            sy - 4,
            rad,
            s.isGauntletFloor || t === 'astral_spire' ? '216, 180, 254' : '167, 139, 250',
            0.25,
            '99, 102, 241',
            0.1
          );
        } else if (t === 'pale_bastion') {
          const rad = Math.max(48, 78 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 4, rad, '110, 231, 183', 0.22, '16, 185, 129', 0.09);
        } else if (t === 'spell_shop') {
          const rad = Math.max(42, 68 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 4, rad, '147, 197, 253', 0.2, '59, 130, 246', 0.08);
        } else if (t === 'stone_circle' || t === 'sun_temple' || t === 'pagoda') {
          const rad = Math.max(42, 66 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(
            sx,
            sy - 4,
            rad,
            t === 'stone_circle' ? '110, 231, 183' : '253, 224, 130',
            0.17,
            t === 'stone_circle' ? '45, 212, 191' : '234, 179, 8',
            0.07
          );
        } else if (t === 'town' || t === 'port') {
          const rad = Math.max(46, 76 * (effZoom / BASE_OVERWORLD_ZOOM)) * lightPulse;
          drawSoftLightPool(sx, sy - 4, rad, '251, 191, 36', 0.2, '249, 115, 22', 0.08);
          if (t === 'town') {
            const lanternRad = Math.max(26, 40 * (effZoom / BASE_OVERWORLD_ZOOM)) * torchFlicker;
            const span = K(18) * effZoom;
            drawSoftLightPool(sx - span, sy - 2, lanternRad, '253, 186, 116', 0.2, '234, 88, 12', 0.07);
            drawSoftLightPool(sx + span, sy - 2, lanternRad, '253, 186, 116', 0.2, '234, 88, 12', 0.07);
          }
        }
      }

      // Flickering warm torch & cosmic brazier light pools on scattered props
      for (const br of visibleBrazierLights) {
        const bx = (br.wx - camX) * effZoom;
        const by = (br.wy - camY) * effZoom * tiltY;
        const flicker = s.prefersReducedMotion ? 1 : 0.9 + Math.sin(nowMs * 0.007 + br.phase) * 0.1;
        const bRad = Math.max(38, 64 * (effZoom / BASE_OVERWORLD_ZOOM)) * flicker;
        drawSoftLightPool(
          bx,
          by,
          bRad,
          br.isAstral ? '192, 132, 252' : '251, 146, 60',
          0.25,
          br.isAstral ? '139, 92, 246' : '234, 88, 12',
          0.09
        );
      }

      // Soft warm / arcane glows around camp remnants, watchtower sconces, wayside shrines & stone circles
      for (const lm of visibleClusteredLandmarks) {
        if (lm.onCooldown) continue;
        const k = lm.landmark.kind;
        if (
          k !== 'camp_remnant' &&
          k !== 'watchtower_ruin' &&
          k !== 'wayside_shrine' &&
          k !== 'mini_stone_circle'
        ) {
          continue;
        }
        const lx = (lm.center.x - camX) * effZoom;
        const ly = (lm.center.y - camY) * effZoom * tiltY;
        const flicker = s.prefersReducedMotion
          ? 1
          : 0.91 + Math.sin(nowMs * 0.0065 + lm.center.x * 0.17) * 0.09;
        const rad = Math.max(32, 54 * (effZoom / BASE_OVERWORLD_ZOOM)) * flicker;
        if (k === 'camp_remnant' || k === 'watchtower_ruin') {
          drawSoftLightPool(lx, ly - 3, rad, '251, 146, 60', 0.22, '234, 88, 12', 0.08);
        } else {
          drawSoftLightPool(lx, ly - 4, rad, '125, 211, 252', 0.2, '56, 189, 248', 0.08);
        }
      }
      ctx.restore();

      if (s.isThemedZone || s.isGauntletFloor || s.isAstralSpireRealm) {
        // Subtle atmospheric horizon mist at the upper edge to enhance tilted 3D depth perception
        const topMist = ctx.createLinearGradient(0, 0, 0, s.viewport.height * 0.24);
        topMist.addColorStop(
          0,
          s.isGauntletFloor || s.isAstralSpireRealm
            ? 'rgba(38, 18, 72, 0.28)'
            : isNight
              ? 'rgba(6, 12, 28, 0.30)'
              : 'rgba(12, 18, 30, 0.16)'
        );
        topMist.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topMist;
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height * 0.24);
      }

      // Gentle outer edge atmospheric vignette across all maps (keeps center crisp & GBA-bright)
      if (!s.isPaleBastionRealm) {
        const vig = ctx.createRadialGradient(
          s.viewport.width * 0.5,
          s.viewport.height * 0.48,
          Math.min(s.viewport.width, s.viewport.height) * 0.36,
          s.viewport.width * 0.5,
          s.viewport.height * 0.5,
          Math.max(s.viewport.width, s.viewport.height) * 0.8
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(0.75, 'rgba(4, 7, 15, 0.04)');
        vig.addColorStop(
          1,
          isNight
            ? 'rgba(3, 6, 15, 0.34)'
            : s.isThemedZone || s.isGauntletFloor || s.isAstralSpireRealm
              ? 'rgba(4, 7, 16, 0.22)'
              : 'rgba(4, 7, 12, 0.12)'
        );
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, s.viewport.width, s.viewport.height);
      }

      // PASS 7.5: Crisp 64-Bit Dynamic Regional Weather & Biome Immersion Overlay (clipped out of unexplored fog in Pass 8)
      const ambientImmersionOn =
        isAmbientImmersionEnabled(s.perfSettings) && !s.prefersReducedMotion;
      if (!ambientImmersionOn) {
        if (
          immersionRef.current.particles.length > 0 ||
          immersionRef.current.critters.length > 0
        ) {
          resetOverworldImmersionState(immersionRef.current);
        }
      } else {
        const heroCellBiome =
          s.mapGrid[Math.floor(heroFloatY)]?.[Math.floor(heroFloatX)]?.biome ?? 'uk';
        stepOverworldImmersion(immersionRef.current, {
          mapGrid: s.mapGrid,
          fogGrid: s.fogGrid,
          mapKey: s.mapIdentityKey,
          heroFx: heroFloatX,
          heroFy: heroFloatY,
          heroBiome: heroCellBiome,
          isNight,
          isTownMap: s.isTownMap,
          isPaleBastion: s.isPaleBastionRealm,
          isAstralSpire: s.isAstralSpireRealm || s.isGauntletFloor,
          isThemedZone: Boolean(s.isThemedZone),
          vfxQuality: s.perfSettings.vfxQuality,
          dt,
          viewSpanX: effW / TILE_PX,
          viewSpanY: effH / TILE_PX,
        });
        renderOverworldImmersionOverlay(
          ctx,
          immersionRef.current,
          s.fogGrid,
          (fx, fy) => getContinuousWorldPos(fx, fy, TILE_PX),
          camX,
          camY,
          effZoom,
          s.viewport.width,
          s.viewport.height,
          nowMs,
          tiltY,
          s.calmMotion
        );
      }

      if (!s.perfSettings.disableWeatherOverlays && s.perfSettings.vfxQuality !== 'minimal') {
        renderOverworldWeatherParticles(
          ctx,
          s.viewport.width,
          s.viewport.height,
          camX * effZoom,
          camY * effZoom * tiltY,
          nowMs,
          s.activeWeather,
          s.prefersReducedMotion,
          s.comfortCamera
        );
        if (s.isMidwinterActive && s.activeWeather?.id !== 'blizzard') {
          renderMidwinterGentleSnowOverlay(
            ctx,
            s.viewport.width,
            s.viewport.height,
            camX * effZoom,
            camY * effZoom * tiltY,
            nowMs,
            s.calmMotion
          );
        }
        if (s.activeWorldHazard && nowMs < s.activeWorldHazard.expiresAtMs) {
          renderDynamicHazardOverlay(
            ctx,
            s.activeWorldHazard,
            s.viewport.width,
            s.viewport.height,
            nowMs,
            s.calmMotion
          );
        }
      }

      // PASS 8: Pitch-Black Unexplored Blackout Shroud (prevents any tree, weather, or night-tint bleed into fog === 0)
      if (unexploredCells.length > 0) {
        ctx.save();
        ctx.scale(effZoom, effZoom * tiltY);
        ctx.fillStyle = '#000000';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.3;
        for (const uc of unexploredCells) {
          traceGroundCell(uc.x, uc.y);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // PASS 9: Co-Op Partners Unexplored-Tile Reveal & Off-Screen Edge Compasses
      let offscreenCompassIdx = 0;
      const offScopeRemotePlayers: RemotePlayerPresence[] = [];
      for (const rp of allRemotePlayers) {
        const sameScope =
          rp.mapId === s.currentMapScopeId &&
          (rp.townId ?? null) === (s.currentTownScopeId ?? null);
        const rl = remoteLerpsRef.current.get(rp.peerId || rp.role);
        if (!sameScope) {
          offScopeRemotePlayers.push(rp);
          continue;
        }
        if (!rl || !rl.active) continue;

        const isP3 = rp.role === 'p3';
        const rpWorld = getContinuousWorldPos(rl.fx, rl.fy, TILE_PX);
        const rpViewX = (rpWorld.x - camX) * effZoom;
        const rpViewY = (rpWorld.y - camY) * effZoom * tiltY;
        const padX = 28;
        const padY = 58;
        const isInsideViewport =
          rpViewX >= 12 &&
          rpViewX <= s.viewport.width - 12 &&
          rpViewY >= 12 &&
          rpViewY <= s.viewport.height - 12;

        const rpTileX = Math.floor(rl.fx);
        const rpTileY = Math.floor(rl.fy);
        const rpInFog = !s.isTownMap && (s.fogGrid[rpTileY]?.[rpTileX] ?? 0) === 0;

        if (isInsideViewport && rpInFog) {
          // Draw partner cleanly above the unexplored shroud so Fog-of-War never hides P1/P2/P3
          ctx.save();
          ctx.scale(effZoom, effZoom * tiltY);
          const rpVisual = (rp.spriteKey || heroVisual) as SpriteKey;
          const rpSpriteSize = isHdHeroSpriteKey(rpVisual) ? 21 : 17;
          const rpOffset = Math.floor((TILE_PX - rpSpriteSize) / 2);
          const rpy = rpWorld.y - TILE_PX / 2 - camY;
          ctx.fillStyle = isP3 ? 'rgba(167, 139, 250, 0.22)' : 'rgba(56, 189, 248, 0.22)';
          ctx.beginPath();
          ctx.arc(rpWorld.x - camX, rpWorld.y - camY, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isP3 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          ctx.save();
          ctx.translate(Math.round(rpWorld.x - camX), Math.round(rpy + rpOffset + rpSpriteSize));
          ctx.scale(1, uprightScaleY);
          drawDirectionalPixelSprite({
            ctx,
            spriteKey: rpVisual,
            drawSize: rpSpriteSize,
            dir: rp.dir ?? 'down',
            crownAccessory: rp.crownAccessory,
            spriteOpts: { ascensionId: rp.ascensionId ?? null },
          });
          ctx.restore();
          const rpTag = `${rp.role.toUpperCase()} · ${rp.name}`;
          ctx.font = ELITE_BADGE_FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const rpTw = ctx.measureText(rpTag).width;
          const rpBw = Math.ceil(rpTw) + 3.2;
          const rpBh = 5.4;
          const rpCx = Math.round(rpWorld.x - camX);
          const rpBx = Math.round(rpCx - rpBw / 2);
          const rpBy = Math.round(rpy + rpOffset - rpBh - 2.2);
          ctx.fillStyle = 'rgba(7, 13, 24, 0.94)';
          ctx.fillRect(rpBx, rpBy, rpBw, rpBh);
          ctx.strokeStyle = isP3 ? '#A78BFA' : '#38BDF8';
          ctx.lineWidth = 0.65;
          ctx.strokeRect(rpBx, rpBy, rpBw, rpBh);
          ctx.fillStyle = isP3 ? '#DDD6FE' : '#BAE6FD';
          ctx.fillText(rpTag, rpCx, rpBy + rpBh / 2 + 0.15);
          ctx.restore();
        } else if (!isInsideViewport) {
          // Off-screen partner compass indicator clamped cleanly along viewport edges
          const cx = s.viewport.width / 2;
          const cy = s.viewport.height / 2;
          const angle = Math.atan2(rpViewY - cy, rpViewX - cx);
          const maxRx = Math.max(40, cx - padX - 42);
          const maxRy = Math.max(40, cy - padY - 16);
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const scaleToEdge = Math.min(
            Math.abs(cosA) > 0.001 ? maxRx / Math.abs(cosA) : Infinity,
            Math.abs(sinA) > 0.001 ? maxRy / Math.abs(sinA) : Infinity
          );
          const ix = cx + cosA * scaleToEdge;
          const iy = cy + sinA * scaleToEdge + offscreenCompassIdx * 26;
          offscreenCompassIdx += 1;
          const distTiles = Math.max(1, Math.round(Math.hypot(rl.fx - heroFloatX, rl.fy - heroFloatY)));
          const label = `${rp.role.toUpperCase()} · ${rp.name} (${distTiles}t)`;

          ctx.save();
          ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
          const tw = ctx.measureText(label).width;
          const bw = Math.ceil(tw) + 22;
          const bh = 22;
          const bx = Math.max(12, Math.min(s.viewport.width - bw - 12, ix - bw / 2));
          const by = Math.max(54, Math.min(s.viewport.height - bh - 54, iy - bh / 2));

          ctx.fillStyle = 'rgba(7, 14, 28, 0.92)';
          ctx.strokeStyle = isP3 ? 'rgba(167, 139, 250, 0.92)' : 'rgba(56, 189, 248, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 5);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.translate(bx + 10, by + bh / 2);
          ctx.rotate(angle);
          ctx.fillStyle = isP3 ? '#A78BFA' : '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          ctx.fillStyle = isP3 ? '#EDE9FE' : '#E0F2FE';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, bx + 18, by + bh / 2 + 0.5);
          ctx.restore();
        }
      }
      if (offScopeRemotePlayers.length > 0) {
        offScopeRemotePlayers.forEach((rp, idx) => {
          const isP3 = rp.role === 'p3';
          const scopeLabel = rp.townId
            ? 'a Sanctuary / Town'
            : rp.mapId === 'ancient_greece'
              ? 'Ancient Greece'
              : 'Pangaea Overworld';
          const label = `${rp.role.toUpperCase()} · ${rp.name} is in ${scopeLabel} — open 3P Co-Op to Warp`;
          ctx.save();
          ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
          const tw = ctx.measureText(label).width;
          const bw = Math.ceil(tw) + 20;
          const bh = 22;
          const bx = Math.max(12, Math.round((s.viewport.width - bw) / 2));
          const by = 54 + idx * 26;
          ctx.fillStyle = 'rgba(7, 14, 28, 0.9)';
          ctx.strokeStyle = isP3 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isP3 ? '#DDD6FE' : '#BAE6FD';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
          ctx.restore();
        });
      }

      // PASS 9B: Pinned Quest Directional Compass Edge Indicator (Activated ONLY when a quest is pinned)
      const trackedTarget = !s.isGauntletFloor ? resolveTrackedQuestCompassTarget(s.hero) : null;
      if (trackedTarget) {
        let targetTileX: number | null = null;
        let targetTileY: number | null = null;
        let compassLabel = trackedTarget.overworldLabel;

        if (s.isTownMap) {
          const townNpc = s.activeNodes.find(
            (n) =>
              n.kind === 'npc' &&
              ((trackedTarget.zoneQuestId && n.zoneQuestId === trackedTarget.zoneQuestId) ||
                (trackedTarget.nodeId && n.id === trackedTarget.nodeId) ||
                (trackedTarget.townNpcRoles &&
                  n.townNpcRole &&
                  trackedTarget.townNpcRoles.includes(n.townNpcRole)))
          );
          if (townNpc) {
            targetTileX = townNpc.x;
            targetTileY = townNpc.y;
            compassLabel = trackedTarget.inTownLabel;
          } else {
            const exitGate = s.activeNodes.find(
              (n) => n.kind === 'portal' && n.id.endsWith('_exit') && n.portalTheme === 'town'
            );
            if (exitGate) {
              targetTileX = exitGate.x;
              targetTileY = exitGate.y;
              compassLabel = trackedTarget.overworldLabel;
            }
          }
        } else if (s.isThemedZone) {
          const zoneNpc = s.activeNodes.find(
            (n) =>
              n.kind === 'npc' &&
              ((trackedTarget.zoneQuestId && n.zoneQuestId === trackedTarget.zoneQuestId) ||
                (trackedTarget.nodeId && n.id === trackedTarget.nodeId))
          );
          if (zoneNpc) {
            targetTileX = zoneNpc.x;
            targetTileY = zoneNpc.y;
            compassLabel = trackedTarget.inTownLabel;
          } else {
            const townGate = s.activeNodes.find(
              (n) => n.kind === 'portal' && n.id.startsWith('zone-exit-') && n.portalTheme === 'town'
            );
            if (townGate) {
              targetTileX = townGate.x;
              targetTileY = townGate.y;
              compassLabel = trackedTarget.zoneExitLabel;
            }
          }
        } else if (s.isGreeceMap) {
          if (trackedTarget.mapKind === 'ancient_greece') {
            targetTileX = trackedTarget.worldX;
            targetTileY = trackedTarget.worldY;
          }
        } else if (trackedTarget.mapKind === 'world') {
          targetTileX = trackedTarget.worldX;
          targetTileY = trackedTarget.worldY;
        } else if (
          trackedTarget.overworldPortalX !== undefined &&
          trackedTarget.overworldPortalY !== undefined
        ) {
          targetTileX = trackedTarget.overworldPortalX;
          targetTileY = trackedTarget.overworldPortalY;
          compassLabel = `${trackedTarget.giverName} → Atlantis Portal`;
        }

        if (targetTileX !== null && targetTileY !== null) {
          const targetWorld = getContinuousWorldPos(targetTileX + 0.5, targetTileY + 0.5, TILE_PX);
          const tvx = (targetWorld.x - camX) * effZoom;
          const tvy = (targetWorld.y - camY) * effZoom * tiltY;
          const marginX = 30;
          const marginY = 64;
          const offScreen =
            tvx < marginX ||
            tvx > s.viewport.width - marginX ||
            tvy < marginY ||
            tvy > s.viewport.height - marginY;

          if (offScreen) {
            const cx = s.viewport.width / 2;
            const cy = s.viewport.height / 2;
            const ang = Math.atan2(tvy - cy, tvx - cx);
            const maxRx = Math.max(40, cx - marginX - 48);
            const maxRy = Math.max(40, cy - marginY - 22);
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            const scaleEdge = Math.min(
              Math.abs(cosA) > 0.001 ? maxRx / Math.abs(cosA) : Infinity,
              Math.abs(sinA) > 0.001 ? maxRy / Math.abs(sinA) : Infinity
            );
            const ix = cx + cosA * scaleEdge;
            const iy = cy + sinA * scaleEdge + offscreenCompassIdx * 26;
            const distTiles = Math.max(
              1,
              Math.round(Math.hypot(targetTileX + 0.5 - heroFloatX, targetTileY + 0.5 - heroFloatY))
            );
            const fullLabel = `${compassLabel} (${distTiles}t)`;

            ctx.save();
            ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
            const tw = ctx.measureText(fullLabel).width;
            const bw = Math.ceil(tw) + 22;
            const bh = 21;
            const bx = Math.max(12, Math.min(s.viewport.width - bw - 12, ix - bw / 2));
            const by = Math.max(58, Math.min(s.viewport.height - bh - 58, iy - bh / 2));

            ctx.fillStyle = trackedTarget.fillRgba;
            ctx.strokeStyle = trackedTarget.borderHex;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 5);
            ctx.fill();
            ctx.stroke();

            ctx.save();
            ctx.translate(bx + 10, by + bh / 2);
            ctx.rotate(ang);
            ctx.fillStyle = trackedTarget.arrowHex;
            ctx.beginPath();
            ctx.moveTo(5, 0);
            ctx.lineTo(-4, -3.8);
            ctx.lineTo(-4, 3.8);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = trackedTarget.textHex;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(fullLabel, bx + 18, by + bh / 2 + 0.5);
            ctx.restore();
          }
        }
      }

      // PASS 10: Cached Corner Exploration Minimap in PoE2-Style Themed Zones & Shattered Gauntlet
      if ((s.isThemedZone || s.isGauntletFloor) && s.mapCols > 0 && s.mapRows > 0 && typeof document !== 'undefined') {
        const isSmallScreen = s.viewport.width < 640;
        const mmW = isSmallScreen ? Math.min(88, Math.floor(s.viewport.width * 0.24)) : 128;
        const mmH = isSmallScreen ? Math.min(64, Math.floor(s.viewport.height * 0.14)) : 92;
        const mmX = Math.max(8, s.viewport.width - mmW - (isSmallScreen ? 12 : 16));
        const mmY = Math.max(58, s.viewport.height - mmH - (isSmallScreen ? 70 : 82));

        let mmCache = zoneMinimapCacheRef.current;
        if (!mmCache) {
          const off = document.createElement('canvas');
          off.width = mmW;
          off.height = mmH;
          mmCache = {
            canvas: off,
            mapKey: '',
            lastRedrawMs: 0,
            lastHeroTileX: -1,
            lastHeroTileY: -1,
          };
          zoneMinimapCacheRef.current = mmCache;
        } else if (mmCache.canvas.width !== mmW || mmCache.canvas.height !== mmH) {
          mmCache.canvas.width = mmW;
          mmCache.canvas.height = mmH;
          mmCache.lastRedrawMs = 0;
        }

        const heroTileX = Math.floor(heroFloatX);
        const heroTileY = Math.floor(heroFloatY);
        const needsRedraw =
          mmCache.mapKey !== s.mapIdentityKey ||
          mmCache.lastHeroTileX !== heroTileX ||
          mmCache.lastHeroTileY !== heroTileY ||
          nowMs - mmCache.lastRedrawMs >= 420;

        if (needsRedraw) {
          mmCache.mapKey = s.mapIdentityKey;
          mmCache.lastHeroTileX = heroTileX;
          mmCache.lastHeroTileY = heroTileY;
          mmCache.lastRedrawMs = nowMs;

          const mctx = mmCache.canvas.getContext('2d');
          if (mctx) {
            mctx.clearRect(0, 0, mmW, mmH);
            mctx.fillStyle = 'rgba(6, 9, 16, 0.90)';
            mctx.fillRect(0, 0, mmW, mmH);

            const sx = mmW / s.mapCols;
            const sy = mmH / s.mapRows;
            for (let gy = 0; gy < s.mapRows; gy++) {
              const row = s.mapGrid[gy];
              const fogRow = s.fogGrid[gy];
              if (!row) continue;
              for (let gx = 0; gx < s.mapCols; gx++) {
                const fog = fogRow?.[gx] ?? 0;
                if (fog === 0) continue;
                const cell = row[gx];
                if (!cell) continue;
                if (!cell.walkable || cell.obstacle || cell.tile === 'water') {
                  mctx.fillStyle = fog >= 2 ? 'rgba(20, 27, 42, 0.92)' : 'rgba(13, 18, 28, 0.88)';
                } else if (THEMED_ZONE_COURTYARD_TILES.has(cell.tile) || cell.tile === 'road') {
                  mctx.fillStyle = fog >= 2 ? 'rgba(148, 163, 184, 0.78)' : 'rgba(100, 116, 139, 0.56)';
                } else {
                  mctx.fillStyle = fog >= 2 ? 'rgba(71, 85, 105, 0.76)' : 'rgba(51, 65, 85, 0.52)';
                }
                mctx.fillRect(
                  Math.floor(gx * sx),
                  Math.floor(gy * sy),
                  Math.max(1, Math.ceil(sx)),
                  Math.max(1, Math.ceil(sy))
                );
              }
            }

            // Landmarks (portals, waypoints, shrines, unopened chests)
            const openedIds = s.hero.openedChestIds ?? [];
            for (const node of s.activeNodes) {
              if ((s.fogGrid[node.y]?.[node.x] ?? 0) === 0) continue;
              if (node.kind === 'chest') {
                if (openedIds.includes(node.id)) continue;
                mctx.fillStyle = '#FBBF24';
                mctx.fillRect(Math.round(node.x * sx) - 1, Math.round(node.y * sy) - 1, 2.5, 2.5);
              } else if (node.kind === 'shrine' || node.kind === 'obelisk') {
                mctx.fillStyle = '#38BDF8';
                mctx.fillRect(Math.round(node.x * sx) - 1, Math.round(node.y * sy) - 1, 2.5, 2.5);
              } else if (node.kind === 'summoning_pad') {
                const isOcc = s.entities.some(
                  (e) => !e.defeated && e.isPadSummon && e.x === node.x && e.y === node.y
                );
                mctx.fillStyle = isOcc ? '#F43F5E' : '#C084FC';
                mctx.fillRect(Math.round(node.x * sx) - 1.5, Math.round(node.y * sy) - 1.5, 4, 4);
              } else if (node.kind === 'portal') {
                const isExit = node.id.startsWith('zone-exit-') || node.id.startsWith('gauntlet-stairs-');
                mctx.fillStyle = isExit ? '#FACC15' : '#C084FC';
                mctx.fillRect(Math.round(node.x * sx) - 1.5, Math.round(node.y * sy) - 1.5, 3.5, 3.5);
              }
            }

            // Live Champion / Floor Boss marker
            for (const ent of s.entities) {
              if (ent.defeated || (!ent.isBoss && !ent.isRoamingChampion)) continue;
              if ((s.fogGrid[ent.y]?.[ent.x] ?? 0) === 0) continue;
              mctx.fillStyle = '#EF4444';
              mctx.fillRect(Math.round(ent.x * sx) - 1.5, Math.round(ent.y * sy) - 1.5, 3.5, 3.5);
            }
          }
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        // Forged-iron & aged-brass bevelled corner minimap frame
        ctx.fillStyle = '#090B0E';
        ctx.fillRect(mmX - 3, mmY - 3, mmW + 6, mmH + 6);
        ctx.fillStyle = s.isGauntletFloor ? '#7C3AED' : '#9E7636';
        ctx.fillRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4);
        ctx.fillStyle = '#12161D';
        ctx.fillRect(mmX - 1, mmY - 1, mmW + 2, mmH + 2);
        ctx.drawImage(mmCache.canvas, mmX, mmY, mmW, mmH);
        // 4 aged-brass corner rivets
        const rivetCoords: [number, number][] = [
          [mmX - 2, mmY - 2],
          [mmX + mmW, mmY - 2],
          [mmX - 2, mmY + mmH],
          [mmX + mmW, mmY + mmH],
        ];
        for (const [rx, ry] of rivetCoords) {
          ctx.fillStyle = s.isGauntletFloor ? '#DDD6FE' : '#C59B52';
          ctx.fillRect(rx, ry, 2, 2);
        }

        // Viewport frame & pulsing hero dot drawn live at 60fps
        const mmSx = mmW / s.mapCols;
        const mmSy = mmH / s.mapRows;
        const viewBoxX = mmX + Math.max(0, (camX / TILE_PX) * mmSx);
        const viewBoxY = mmY + Math.max(0, (camY / TILE_PX) * mmSy);
        const viewBoxW = Math.min(mmW - (viewBoxX - mmX), (effW / TILE_PX) * mmSx);
        const viewBoxH = Math.min(mmH - (viewBoxY - mmY), (effH / TILE_PX) * mmSy);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(viewBoxX), Math.round(viewBoxY), Math.max(4, Math.round(viewBoxW)), Math.max(4, Math.round(viewBoxH)));

        const hmx = Math.round(mmX + heroFloatX * mmSx);
        const hmy = Math.round(mmY + heroFloatY * mmSy);
        ctx.fillStyle = '#090B10';
        ctx.fillRect(hmx - 3, hmy - 3, 6, 6);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(hmx - 2, hmy - 2, 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(hmx - 1, hmy - 1, 2, 2);
        ctx.restore();
      }

      if (isMotionDebugEnabled()) {
        const dbgVx = heroVelRef.current.vx;
        const dbgVy = heroVelRef.current.vy;
        drawHeroMotionDebugOverlay(
          ctx,
          heroMotionRef.current,
          Math.hypot(dbgVx, dbgVy),
          dbgVx,
          dbgVy,
          s.viewport.width
        );
      }
    };

    let lastModalRenderMs = 0;
    let lastIdleRenderMs = 0;
    let wasModalOpen = false;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);

      // Pause completely when browser tab / WebView is backgrounded
      if (typeof document !== 'undefined' && document.hidden) {
        lastTime = now;
        return;
      }

      const s = stateRef.current;

      // Detect Wardrobe outfit/crown/form/ascension/spec updates immediately even while modal is open
      const currentHeroAsc = getEffectiveAscensionId(s.hero);
      if (
        s.hero.equippedSpriteSkin !== lastObservedHeroSkin ||
        s.hero.equippedCrownAccessory !== lastObservedHeroCrown ||
        s.hero.druidForm !== lastObservedHeroDruidForm ||
        s.hero.equippedSpecialisationId !== lastObservedHeroSpec ||
        currentHeroAsc !== lastObservedHeroAsc
      ) {
        lastObservedHeroSkin = s.hero.equippedSpriteSkin;
        lastObservedHeroCrown = s.hero.equippedCrownAccessory;
        lastObservedHeroDruidForm = s.hero.druidForm;
        lastObservedHeroSpec = s.hero.equippedSpecialisationId;
        lastObservedHeroAsc = currentHeroAsc;
        cachedHeroRef = null;
        forceModalRepaint = true;
      }

      // When Combat or a Modal covers the overworld, drop background redraws to ~2 FPS
      // so the overworld never competes with CombatArena or UI animations for GPU/CPU!
      if (s.isModalOpen) {
        if (forceModalRepaint || !wasModalOpen || now - lastModalRenderMs >= 500) {
          forceModalRepaint = false;
          wasModalOpen = true;
          lastModalRenderMs = now;
          lastTime = now;
          renderScene(Date.now(), 0.016);
        }
        return;
      }
      wasModalOpen = false;
      forceModalRepaint = false;

      // In Reduced Motion / Battery Saver mode while hero is idle, cap idle frame rate to ~30 FPS
      const isMoving =
        isWalkingRef.current ||
        walkPathRef.current.length > 0 ||
        heldKeysRef.current.up ||
        heldKeysRef.current.down ||
        heldKeysRef.current.left ||
        heldKeysRef.current.right ||
        Math.abs(heldPadDirRef.current.dx) > 0.05 ||
        Math.abs(heldPadDirRef.current.dy) > 0.05;

      if (s.prefersReducedMotion && !isMoving && now - lastIdleRenderMs < 33) {
        return;
      }
      lastIdleRenderMs = now;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const wallNowMs = Date.now();
      stepPhysics(dt, wallNowMs);
      renderScene(wallNowMs, dt);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      unsubSpriteInvalidation();
      unsubHdEnvLoad();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const resolveInRangeInteractable = (
    clientX: number,
    clientY: number,
    ignoreRangeLimit = false
  ): {
    hit: {
      tileX: number;
      tileY: number;
      kind: 'entity' | 'point';
      entityId?: string;
      inImmediateRange: boolean;
      trigger: () => void;
    } | null;
    tx: number;
    ty: number;
    worldX: number;
    worldY: number;
  } | null => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? s.viewport.width / rect.width : 1;
    const scaleY = rect.height > 0 ? s.viewport.height / rect.height : 1;
    const { effZoom, tiltY } = get3DCameraProjection(
      smoothZoomRef.current,
      s.viewport.width,
      s.viewport.height,
      Boolean(s.isThemedZone || s.isGauntletFloor)
    );
    // Exact inverse of ctx.scale(effZoom, effZoom * tiltY) so taps/clicks land on the precise visible tile
    const screenX = ((clientX - rect.left) * scaleX) / effZoom;
    const screenY = ((clientY - rect.top) * scaleY) / (effZoom * tiltY);
    const camX = camPosRef.current.x;
    const camY = camPosRef.current.y;
    const worldX = screenX + camX;
    const worldY = screenY + camY;
    const isSquareGridClick = Boolean(s.isTownMap || s.isGauntletFloor || s.isThemedZone);
    const { x: tx, y: ty } = isSquareGridClick
      ? {
          x: Math.floor(worldX / TILE_PX),
          y: Math.floor(worldY / TILE_PX),
        }
      : findPolygonAtWorldPoint(worldX, worldY, TILE_PX, s.mapCols, s.mapRows);

    const viewInfo = computeHeroViewDistanceBreakdown(s.hero);
    const proximityRadius =
      s.isTownMap || s.isGauntletFloor
        ? 32
        : s.isThemedZone
          ? Math.max(5.5, PROXIMITY_INTERACT_RADIUS * viewInfo.multiplier)
          : PROXIMITY_INTERACT_RADIUS * viewInfo.multiplier;
    const heroDistToTile = (wx: number, wy: number) =>
      Math.hypot(wx + 0.5 - heroFloatRef.current.x, wy + 0.5 - heroFloatRef.current.y);
    const getVisualCenter = (wx: number, wy: number) =>
      isSquareGridClick
        ? { x: (wx + 0.5) * TILE_PX, y: (wy + 0.5) * TILE_PX }
        : getCellCentroid(wx, wy, TILE_PX);

    // Collect all sprite-accurate hit candidates and pick the closest match to the click point
    interface HitCandidate {
      tileX: number;
      tileY: number;
      score: number;
      kind: 'entity' | 'point';
      entityId?: string;
      inImmediateRange: boolean;
      trigger: () => void;
    }
    const candidates: HitCandidate[] = [];
    const registerCandidate = (
      wx: number,
      wy: number,
      score: number,
      trigger: () => void,
      meta?: { kind?: 'entity' | 'point'; entityId?: string; immediateRange?: number }
    ) => {
      const dist = heroDistToTile(wx, wy);
      const maxImmediate = meta?.immediateRange ?? proximityRadius;
      candidates.push({
        tileX: wx,
        tileY: wy,
        score,
        kind: meta?.kind ?? 'point',
        entityId: meta?.entityId,
        inImmediateRange: dist <= maxImmediate,
        trigger,
      });
    };

    /**
     * Sprite-aligned bounding-box test (returns distance score or null if outside sprite/tile).
     * Never uses oversized blind circles that hijack clicks on neighboring tiles.
     */
    const scoreTileOrSpriteHit = (
      wx: number,
      wy: number,
      expandSide = 14,
      expandTop = 20,
      expandBottom = 11,
      allowExactTileMatch = true
    ): number | null => {
      if ((s.fogGrid[wy]?.[wx] ?? 0) === 0) return null;
      if (!ignoreRangeLimit && heroDistToTile(wx, wy) > proximityRadius) return null;
      const center = getVisualCenter(wx, wy);
      const sx = center.x - camX;
      const sy = center.y - camY;
      const boxCenterY = sy - (expandTop - expandBottom) * 0.45;
      const insideBox =
        screenX >= sx - expandSide &&
        screenX <= sx + expandSide &&
        screenY >= sy - expandTop &&
        screenY <= sy + expandBottom;
      if (insideBox) {
        return Math.hypot(screenX - sx, screenY - boxCenterY);
      }
      if (allowExactTileMatch && tx === wx && ty === wy) {
        return Math.hypot(screenX - sx, screenY - sy) + 3;
      }
      return null;
    };

    const clearMotion = () => {
      walkPathRef.current = [];
      walkTargetRef.current = null;
      pendingInteractionRef.current = null;
      heroVelRef.current = { vx: 0, vy: 0 };
    };

    // 1. Quest NPCs & Town Specialists (Town-bound)
    if (s.isTownMap || s.isThemedZone) {
      for (const n of s.activeNodes) {
        if (n.kind === 'npc' && n.id === 'van-helsing-quest') {
          const sc = scoreTileOrSpriteHit(n.x, n.y, 15, 22, 11);
          if (sc !== null) {
            registerCandidate(n.x, n.y, sc, () => {
              clearMotion();
              soundFx.playObelisk();
              s.onOpenVanHelsingModal?.();
            });
          }
          continue;
        }
        if (n.kind === 'npc' && n.id === 'taweret-onboarding') {
          const sc = scoreTileOrSpriteHit(n.x, n.y, 15, 22, 11);
          if (sc !== null) {
            registerCandidate(n.x, n.y, sc, () => {
              clearMotion();
              soundFx.playObelisk();
              s.onOpenTaweretGuide?.();
            });
          }
          continue;
        }
        if (!s.isTownMap && !s.isThemedZone) continue;
        if (n.kind === 'npc' && n.townNpcRole) {
          let bestSc = scoreTileOrSpriteHit(n.x, n.y, 16, 24, 12);
          const tryExtra = (ex: number, ey: number, sw: number, st: number, sb: number) => {
            const sc = scoreTileOrSpriteHit(ex, ey, sw, st, sb);
            if (sc !== null && (bestSc === null || sc < bestSc)) bestSc = sc;
          };
          if (s.isPaleBastionRealm) {
            if (n.townNpcRole === 'bastion_conquest_wing') tryExtra(4, 3, 28, 36, 16);
            if (n.townNpcRole === 'bastion_war_pinnacle') tryExtra(4, 8, 28, 36, 16);
            if (n.townNpcRole === 'bastion_wings') tryExtra(4, 13, 30, 38, 16);
            if (n.townNpcRole === 'bastion_famine_wing') {
              tryExtra(18, 4, 24, 34, 16);
              tryExtra(19, 3, 28, 36, 16);
            }
            if (n.townNpcRole === 'bastion_aether_reliquary') tryExtra(20, 5, 22, 28, 14);
            if (n.townNpcRole === 'bastion_death_throne') {
              tryExtra(18, 9, 24, 30, 14);
              tryExtra(19, 8, 28, 38, 16);
            }
            if (n.townNpcRole === 'bastion_crafting') tryExtra(19, 13, 30, 38, 16);
            if (n.townNpcRole === 'bastion_altar') tryExtra(12, 2, 30, 40, 16);
            if (n.townNpcRole === 'bastion_training_dummy') tryExtra(12, 9, 30, 40, 18);
          }
          if (s.isAstralSpireRealm) {
            if (n.townNpcRole === 'astral_constellation') tryExtra(6, 6, 24, 34, 16);
            if (n.townNpcRole === 'astral_rift_orrery') tryExtra(17, 6, 24, 34, 16);
            if (n.townNpcRole === 'astral_gauntlet') tryExtra(12, 9, 24, 34, 16);
            if (n.townNpcRole === 'astral_aquarius') {
              tryExtra(12, 5, 22, 30, 14);
              tryExtra(12, 3, 28, 38, 18);
            }
          }
          if (bestSc !== null) {
            registerCandidate(n.x, n.y, bestSc, () => {
              clearMotion();
              soundFx.playMerchantBell();
              s.onInteractTownNpc?.(n);
            });
          }
        }
      }
    }

    for (const n of s.activeNodes) {
      if (n.kind === 'npc' && n.duelistId) {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 15, 22, 11);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            s.onOpenDuelistModal?.(n.duelistId!);
          });
        }
      } else if (n.kind === 'npc' && n.zoneQuestId) {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 15, 22, 11);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            s.onOpenZoneQuestModal?.(n.zoneQuestId!);
          });
        }
      } else if (n.kind === 'spell_shop') {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 18, 26, 13);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            s.onEnterShop(n.biome);
          });
        }
      } else if (n.kind === 'portal') {
        let sc = scoreTileOrSpriteHit(n.x, n.y, 20, 28, 14);
        if (s.isPaleBastionRealm) {
          const gateSc = scoreTileOrSpriteHit(12, 16, 32, 40, 18);
          if (gateSc !== null && (sc === null || gateSc < sc)) sc = gateSc;
        }
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            s.onEnterPortal?.(n);
          });
        }
      } else if (n.kind === 'obelisk') {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 16, 26, 12);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            s.onActivateObelisk(n.id, n.x, n.y, n.label);
          });
        }
      } else if (n.kind === 'summoning_pad') {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 18, 22, 13);
        if (sc !== null) {
          const padOcc = s.entities.some(
            (e) => !e.defeated && e.isPadSummon && e.x === n.x && e.y === n.y
          );
          registerCandidate(n.x, n.y, padOcc ? sc + 8 : sc, () => {
            clearMotion();
            soundFx.playObelisk();
            const padZoneId = n.id.replace(/^zone-pad-/, '');
            s.onInteractSummoningPad?.(padZoneId, n.label);
          });
        }
      } else if (n.kind === 'shrine') {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 16, 24, 13);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            const alerted = alertNearbyTerritorialGuards(monsterAiMapRef.current, n.x, n.y, Date.now());
            if (alerted > 0) s.onTerritorialGuardAlert?.(alerted);
            s.onUseShrine(n.id, n.label);
          });
        }
      } else if (n.kind === 'chest' && !(s.hero.openedChestIds ?? []).includes(n.id)) {
        const sc = scoreTileOrSpriteHit(n.x, n.y, 14, 18, 11);
        if (sc !== null) {
          registerCandidate(n.x, n.y, sc, () => {
            clearMotion();
            soundFx.playObelisk();
            const alerted = alertNearbyTerritorialGuards(monsterAiMapRef.current, n.x, n.y, Date.now());
            if (alerted > 0) s.onTerritorialGuardAlert?.(alerted);
            s.onOpenChest?.(n.id, n.label, n.biome);
          });
        }
      }
    }

    // 5. Dynamic World Events: Wandering Relic Peddler, Caravan Ambush, Stygian Rift
    if (
      !s.isGreeceMap &&
      !s.isTownMap &&
      s.wanderingMerchant &&
      Date.now() < s.wanderingMerchant.expiresAt
    ) {
      const mEv = s.wanderingMerchant;
      const sc = scoreTileOrSpriteHit(mEv.x, mEv.y, 16, 24, 12);
      if (sc !== null) {
        registerCandidate(mEv.x, mEv.y, sc, () => {
          clearMotion();
          soundFx.playMerchantBell();
          s.onInteractMerchant?.();
        });
      }
    }

    if (
      !s.isGreeceMap &&
      !s.isTownMap &&
      s.caravanAmbush &&
      !s.caravanAmbush.completed &&
      Date.now() < s.caravanAmbush.expiresAt
    ) {
      const cEv = s.caravanAmbush;
      const sc = scoreTileOrSpriteHit(cEv.x, cEv.y, 16, 24, 12);
      if (sc !== null) {
        registerCandidate(cEv.x, cEv.y, sc, () => {
          clearMotion();
          soundFx.playEncounter();
          s.onInteractCaravanAmbush?.();
        });
      }
    }

    if (
      s.hero.tier >= 10 &&
      !s.isGreeceMap &&
      !s.isTownMap &&
      s.stygianRift &&
      !s.stygianRift.completed &&
      Date.now() < s.stygianRift.expiresAt
    ) {
      const rEv = s.stygianRift;
      const sc = scoreTileOrSpriteHit(rEv.x, rEv.y, 18, 24, 14);
      if (sc !== null) {
        registerCandidate(rEv.x, rEv.y, sc, () => {
          clearMotion();
          soundFx.playStygianRiftHum();
          s.onInteractStygianRift?.();
        });
      }
    }

    // 6. Monsters / Bosses / Raids / Blood Moon / Celestial Event Bosses (aligned with live AI sprite bounding boxes)
    const isTileWalkable = (wx: number, wy: number) => Boolean(s.mapGrid[wy]?.[wx]?.walkable);
    const nowMs = Date.now();
    for (const ent of s.entities) {
      if (ent.defeated) continue;
      if (s.inBattleEntityIds?.includes(ent.id)) continue;
      const rt =
        !s.isMultiplayerGuest && !s.isTownMap
          ? monsterAiMapRef.current.get(ent.id)
          : undefined;
      const mobFx = rt ? rt.fx : ent.x + 0.5;
      const mobFy = rt ? rt.fy : ent.y + 0.5;
      const mobTx = Math.floor(mobFx);
      const mobTy = Math.floor(mobFy);
      if ((s.fogGrid[mobTy]?.[mobTx] ?? s.fogGrid[ent.y]?.[ent.x] ?? 0) === 0) continue;
      const mobDistToHero = Math.hypot(mobFx - heroFloatRef.current.x, mobFy - heroFloatRef.current.y);
      if (!ignoreRangeLimit && mobDistToHero > proximityRadius) continue;
      if (ignoreRangeLimit && mobDistToHero > Math.max(16, proximityRadius + 10)) continue;

      const mPos = rt
        ? getContinuousWorldPos(rt.fx, rt.fy, TILE_PX)
        : getMobWorldPos(ent, TILE_PX, isTileWalkable);
      const motion = getMobAsyncMotion(ent, nowMs, TILE_PX, s.prefersReducedMotion);
      const mobScreenX = mPos.x + (rt ? 0 : motion.dx) - camX;
      const mobScreenY = mPos.y + (rt ? 0 : motion.dy) - camY;
      const spriteSize = getEntityOverworldSpriteSize(ent);
      const halfW = ent.isRaid ? Math.max(22, spriteSize * 0.56) : Math.max(12, spriteSize * 0.58);
      const topH = ent.isRaid ? Math.max(28, spriteSize * 0.78) : Math.max(15, spriteSize * 0.78);
      const botH = ent.isRaid ? 16 : 11;
      const insideMobSprite =
        screenX >= mobScreenX - halfW &&
        screenX <= mobScreenX + halfW &&
        screenY >= mobScreenY - topH &&
        screenY <= mobScreenY + botH;
      const exactMobTile = mobTx === tx && mobTy === ty;
      if (insideMobSprite || exactMobTile) {
        const visualCenterY = mobScreenY - (topH - botH) * 0.35;
        const sc =
          Math.hypot(screenX - mobScreenX, screenY - visualCenterY) +
          (insideMobSprite ? 0 : 4);
        registerCandidate(
          mobTx,
          mobTy,
          sc,
          () => {
            clearMotion();
            soundFx.playEncounter();
            const liveRt = monsterAiMapRef.current.get(ent.id);
            const liveTx = liveRt ? Math.floor(liveRt.fx) : mobTx;
            const liveTy = liveRt ? Math.floor(liveRt.fy) : mobTy;
            const combatInitiative = evaluateCombatInitiative(
              ent,
              liveRt ?? rt,
              heroFloatRef.current.x,
              heroFloatRef.current.y,
              s.heroDir,
              false
            );
            const audited =
              s.isGauntletFloor || s.isThemedZone || ent.isAmbushSpawn || ent.isWorldEvent
                ? { ...ent, x: liveTx, y: liveTy }
                : auditEntityAtCoordinate(
                  { ...ent, x: liveTx, y: liveTy },
                  s.mapGrid,
                  s.hero.tier,
                  lastCommittedTileRef.current,
                  s.hero.level,
                  s.timeOfDay,
                  { isAscended: Boolean(getEffectiveAscensionId(s.hero)) }
                );
            rallyNearbyMonstersOnAttack(
              monsterAiMapRef.current,
              s.entities,
              ent,
              heroFloatRef.current.x,
              heroFloatRef.current.y,
              s.mapGrid,
              Date.now(),
              undefined,
              {
                isInstancedZone: Boolean(
                  s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
                ),
              }
            );
            const primaryCombatEnt: RoamingEntity = {
              ...audited,
              packId: ent.packId,
              combatInitiative,
              combatEngagementSource: 'player_attack',
              isWorldEvent: ent.isWorldEvent,
              worldEventId: ent.worldEventId,
              isRoamingChampion: ent.isRoamingChampion,
              isAmbushSpawn: ent.isAmbushSpawn,
              bonusLootMult: ent.bonusLootMult,
            };
            const nearbyAdds = collectNearbyOverworldCombatAdds({
              primaryEntity: primaryCombatEnt,
              entities: s.entities,
              mapGrid: s.mapGrid,
              heroPos: lastCommittedTileRef.current,
              heroFloatPos: heroFloatRef.current,
              monsterAiMap: monsterAiMapRef.current,
              inBattleEntityIds: s.inBattleEntityIds ?? [],
              aggroRadius: s.proximityAggroRadius,
              isInstancedZone: Boolean(
                s.isGauntletFloor || s.isThemedZone || s.isPaleBastionRealm || s.isAstralSpireRealm
              ),
              isTownMap: s.isTownMap,
              heroTier: s.hero.tier,
              heroLevel: s.hero.level,
            });
            s.onTriggerCombat(primaryCombatEnt, nearbyAdds);
          },
          { kind: 'entity', entityId: ent.id, immediateRange: proximityRadius }
        );
      }
    }

    // 6B. Quick Zero-Menu Clustered Landmark Tap Interaction (nearby or auto-approach shrines, campfires, ore/herbs, crates, arches)
    if (!s.isTownMap && !s.isGauntletFloor && !s.isThemedZone && s.onTriggerMicroLandmark && tx >= 0 && ty >= 0 && tx < s.mapCols && ty < s.mapRows) {
      const tappedCell = s.mapGrid[ty]?.[tx];
      const lmDist = heroDistToTile(tx, ty);
      if (
        tappedCell &&
        (s.fogGrid[ty]?.[tx] ?? 0) > 0 &&
        (ignoreRangeLimit ? lmDist <= 18 : lmDist <= 2.6)
      ) {
        const lm = getClusteredLandmarkAt(tappedCell, s.mapGrid);
        if (lm && lm.interactive) {
          const cdUntil = s.landmarkCooldowns?.[lm.tileKey] ?? 0;
          if (nowMs >= cdUntil) {
            registerCandidate(
              tx,
              ty,
              9,
              () => {
                clearMotion();
                const alerted = alertNearbyTerritorialGuards(monsterAiMapRef.current, tx, ty, Date.now());
                if (alerted > 0) s.onTerritorialGuardAlert?.(alerted);
                s.onTriggerMicroLandmark?.(lm);
              },
              { kind: 'point', immediateRange: 2.6 }
            );
          }
        }
      }
    }

    // 7. Coastal Maritime Ports (tight hitbox; when already docked on the port tile, tapping an adjacent tile walks away instead of re-opening)
    for (const port of s.activePorts) {
      const heroStandingOnPort = s.heroPos.x === port.x && s.heroPos.y === port.y;
      if (heroStandingOnPort && (tx !== port.x || ty !== port.y)) {
        continue;
      }
      const sc = scoreTileOrSpriteHit(port.x, port.y, 16, 24, 11, true);
      if (sc !== null) {
        registerCandidate(port.x, port.y, sc + 2, () => {
          clearMotion();
          soundFx.playObelisk();
          s.onEnterPort(port);
        });
      }
    }

    // 8. Special Tier 10 Landmarks, Colosseums, Safe Towns, and 20-Wave Dungeons within range (or tapped directly for auto-approach)
    if (!s.isTownMap && !s.isGauntletFloor && !s.isThemedZone) {
      const searchR = ignoreRangeLimit ? 1 : Math.ceil(proximityRadius) + 1;
      const anchorX = ignoreRangeLimit ? tx : s.heroPos.x;
      const anchorY = ignoreRangeLimit ? ty : s.heroPos.y;
      for (let dy = -searchR; dy <= searchR; dy++) {
        for (let dx = -searchR; dx <= searchR; dx++) {
          const cxTile = anchorX + dx;
          const cyTile = anchorY + dy;
          const cell = s.mapGrid[cyTile]?.[cxTile];
          if (!cell) continue;
          const sc = scoreTileOrSpriteHit(cxTile, cyTile, 18, 26, 13);
          if (sc === null) continue;

          if (s.hero.tier >= 10 && cell.tile === 'astral_spire') {
            registerCandidate(cxTile, cyTile, sc, () => {
              clearMotion();
              soundFx.playGauntletAscent();
              s.onInteractAstralSpire?.();
            });
          } else if (s.hero.tier >= 10 && cell.tile === 'pale_bastion') {
            registerCandidate(cxTile, cyTile, sc, () => {
              clearMotion();
              soundFx.playObelisk();
              s.onInteractPaleBastion?.();
            });
          } else if (s.hero.tier >= 10 && cell.tile === 'gates_tartarus') {
            registerCandidate(cxTile, cyTile, sc, () => {
              clearMotion();
              soundFx.playBossFloorHorn();
              s.onInteractGatesTartarus?.();
            });
          } else if (cell.tile === 'colosseum') {
            const col =
              EUROPEAN_COLOSSEUMS.find(
                (a) => Math.abs(a.x - cxTile) <= 1 && Math.abs(a.y - cyTile) <= 1
              ) ?? EUROPEAN_COLOSSEUMS[0];
            registerCandidate(cxTile, cyTile, sc, () => {
              clearMotion();
              soundFx.playColosseumGong();
              s.onInteractColosseum?.(col.id);
            });
          } else if (cell.tile === 'town') {
            const safeTown = getSafeTownAt(
              cxTile,
              cyTile,
              s.isGreeceMap ? 'ancient_greece' : 'world'
            );
            if (safeTown) {
              registerCandidate(cxTile, cyTile, sc, () => {
                clearMotion();
                soundFx.playObelisk();
                s.onInteractTown?.(safeTown.id);
              });
            }
          } else if (
            !s.isThemedZone &&
            !s.isGauntletFloor &&
            !s.isTownMap &&
            !s.isPaleBastionRealm &&
            !s.isAstralSpireRealm &&
            isDungeonEntranceTile(cell.tile, cell.biome) &&
            findDungeonAt(
              cxTile,
              cyTile,
              cell.biome,
              cell.tile,
              s.activeNodes.find((n) => n.kind === 'portal' && n.x === cxTile && n.y === cyTile)?.dungeonId
            )
          ) {
            registerCandidate(cxTile, cyTile, sc, () => {
              clearMotion();
              soundFx.playObelisk();
              s.onEnterDungeon?.(cxTile, cyTile, cell.biome, cell.tile);
            });
          }
        }
      }
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.score - b.score);
      const best = candidates[0];
      return {
        tx,
        ty,
        worldX,
        worldY,
        hit: {
          tileX: best.tileX,
          tileY: best.tileY,
          kind: best.kind,
          entityId: best.entityId,
          inImmediateRange: best.inImmediateRange,
          trigger: best.trigger,
        },
      };
    }

    return { tx, ty, worldX, worldY, hit: null };
  };

  const handleTapAt = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (s.isModalOpen) return;

    // 1. Check immediate in-range interactables first
    const immediate = resolveInRangeInteractable(clientX, clientY, false);
    if (!immediate) return;

    const { tx, ty, worldX, worldY } = immediate;
    pressCircleRef.current = { wx: worldX, wy: worldY, startMs: Date.now() };

    if (immediate.hit) {
      immediate.hit.trigger();
      return;
    }

    const startTile = {
      x: Math.max(0, Math.min(s.mapCols - 1, Math.floor(heroFloatRef.current.x))),
      y: Math.max(0, Math.min(s.mapRows - 1, Math.floor(heroFloatRef.current.y))),
    };

    // 2. Check visible distant enemy / shrine / chest / landmark / NPC -> auto-move into range & trigger!
    const distant = resolveInRangeInteractable(clientX, clientY, true);
    if (distant?.hit) {
      const targetHit = distant.hit;
      const path = computeAStarPath(startTile, { x: targetHit.tileX, y: targetHit.tileY });
      if (path.length > 0) {
        const dest = path[path.length - 1];
        walkTargetRef.current = dest;
        walkPathRef.current = path;
        walkTargetToneRef.current = targetHit.kind === 'entity' ? 'enemy' : 'interact';
        pendingInteractionRef.current = {
          kind: targetHit.kind,
          entityId: targetHit.entityId,
          tx: targetHit.tileX,
          ty: targetHit.tileY,
          triggerRange: targetHit.kind === 'entity' ? 1.55 : 1.75,
          lastRepathMs: performance.now(),
          trigger: targetHit.trigger,
        };
        return;
      }
    }

    // 3. Click/Tap-to-Move on any explored walkable tile (routes cleanly around physical obstacles via A*)
    if (tx < 0 || ty < 0 || tx >= s.mapCols || ty >= s.mapRows) return;
    if (!s.isTownMap && (s.fogGrid[ty]?.[tx] ?? 0) === 0) return;

    const path = computeAStarPath(startTile, { x: tx, y: ty });
    if (path.length > 0) {
      walkTargetRef.current = path[path.length - 1];
      walkPathRef.current = path;
      walkTargetToneRef.current = 'move';
      pendingInteractionRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isModalOpen) return;
    // Ignore any pointer events that didn't originate directly on the overworld canvas (protects HUD/buttons/D-pad)
    if (e.target !== canvasRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (activePointersRef.current.size >= 2) {
      hadMultiTouchRef.current = true;
      pointerDownRef.current = null;
      hoveredInteractableRef.current = null;
      if (isHoveringInteractable) setIsHoveringInteractable(false);
      return;
    }

    pointerDownRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isModalOpen) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size >= 2) {
      hadMultiTouchRef.current = true;
      return;
    }

    if (e.pointerType === 'mouse' && !pointerDownRef.current) {
      const resolved = resolveInRangeInteractable(e.clientX, e.clientY);
      const nextHit = resolved?.hit ?? null;
      hoveredInteractableRef.current = nextHit ? { x: nextHit.tileX, y: nextHit.tileY } : null;
      const shouldHover = Boolean(nextHit);
      if (shouldHover !== isHoveringInteractable) {
        setIsHoveringInteractable(shouldHover);
      }
    }
  };

  const cleanupEndedPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    activePointersRef.current.delete(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cleanupEndedPointer(e);
    if (isModalOpen) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (activePointersRef.current.size === 1 && hadMultiTouchRef.current) {
      pointerDownRef.current = null;
      return;
    }

    const start = pointerDownRef.current;
    const wasMultiTouch = hadMultiTouchRef.current;
    pointerDownRef.current = null;
    if (activePointersRef.current.size === 0) {
      hadMultiTouchRef.current = false;
    }
    if (wasMultiTouch) return;
    if (start) {
      const dragDist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (dragDist > 10) return;
    }
    handleTapAt(e.clientX, e.clientY);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cleanupEndedPointer(e);
    if (activePointersRef.current.size === 0) {
      hadMultiTouchRef.current = false;
      pointerDownRef.current = null;
    }
    hoveredInteractableRef.current = null;
    if (isHoveringInteractable) setIsHoveringInteractable(false);
  };

  const handlePointerLeave = () => {
    hoveredInteractableRef.current = null;
    if (isHoveringInteractable) setIsHoveringInteractable(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      const s = stateRef.current;
      if (s.isModalOpen) return;
      e.preventDefault();
    };
    const onTouchMovePrevent = (e: TouchEvent) => {
      const s = stateRef.current;
      if (s.isModalOpen) return;
      e.preventDefault();
    };
    const onGesturePrevent = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    canvas.addEventListener('touchmove', onTouchMovePrevent, { passive: false });
    canvas.addEventListener('gesturestart', onGesturePrevent, { passive: false });
    canvas.addEventListener('gesturechange', onGesturePrevent, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onNativeWheel);
      canvas.removeEventListener('touchmove', onTouchMovePrevent);
      canvas.removeEventListener('gesturestart', onGesturePrevent);
      canvas.removeEventListener('gesturechange', onGesturePrevent);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ overflow: 'hidden', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
      className="w-full h-full relative overflow-hidden touch-none select-none bg-[#000000]"
    >
      <canvas
        ref={canvasRef}
        width={Math.round(viewport.width * viewport.dpr)}
        height={Math.round(viewport.height * viewport.dpr)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerLeave}
        style={{ overflow: 'hidden', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', imageRendering: 'pixelated' }}
        className={`w-full h-full block touch-none select-none ${
          isHoveringInteractable ? 'cursor-pointer' : 'cursor-default'
        }`}
        aria-label="Pangaea Aeterna Fullscreen Overworld"
      />
    </div>
  );
}
