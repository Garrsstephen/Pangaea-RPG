import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PixelCompassMapIcon,
  PixelEyeSightIcon,
  PixelGalleonShipIcon,
  PixelLockPadlockIcon,
  PixelMapPinIcon,
  PixelPortAnchorIcon,
  PixelShieldAlertIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import {
  ANCIENT_GREECE_ISLANDS,
  BIOMES,
  BiomeId,
  GREECE_NODES,
  GREECE_PORTS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapTileCell,
  TileType,
  WORLD_NODES,
  WORLD_PORTS,
  WorldPort,
  checkMaritimeTierGate,
  getBiomePort,
  getGreeceIslandAt,
  getPortAt,
} from '../data/worldData';
import { SAFE_TOWNS, getSafeTownAt, resolveSafeTownId } from '../data/explorationGauntletData';
import { ASCENSION_UNLOCK_LEVEL } from '../data/ascensionData';
import {
  IMMORTAL_ENCOUNTERS,
  ImmortalId,
  OUTER_REALM_DEFS,
  OUTER_REALM_MAP,
  OuterRealmDef,
  OuterRealmId,
  OuterRealmProgressState,
  countBrokenOuterSeals,
  isPaleBastionPinnacleUnsealed,
} from '../data/realmImmortalData';
import {
  HeroBuildState,
  PaleRidersHarvestState,
  RoamingEntity,
  StoryReliquaryState,
} from '../types/game';
import { checkTierTravelGate } from '../data/campaignZonesData';
import { resolveTrackedQuestCompassTarget } from '../data/questData';
import { ActiveWorldMapId } from '../utils/saveSystem';
import { getRealmPortalCanvas, type CustomRealmPortalId } from '../utils/sprites/realmPortalSprites';
import { getLocalRealmPersonalBest } from '../leaderboardService';
import {
  countDefeatedStandardRealms,
  hasDefeatedAllStandardRealms,
  STANDARD_THRONE_REALM_IDS,
  ALL_THRONE_REALM_IDS,
} from '../data/realmShrinesData';
import { formatNumber } from '../utils/formatNumber';

function RealmPortalThumbCanvas({
  realmId,
  size = 40,
}: {
  realmId: CustomRealmPortalId;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const src = getRealmPortalCanvas(realmId, 0);
    if (!src) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(src, 0, 0, el.width, el.height);
  }, [realmId]);
  return (
    <canvas
      ref={ref}
      width={128}
      height={128}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="pixelated block shrink-0"
      aria-hidden="true"
    />
  );
}

interface WorldAtlasViewProps {
  hero?: HeroBuildState;
  heroTier: number;
  heroLevel?: number;
  unlockedAct?: number;
  soulReliquary?: StoryReliquaryState;
  paleRidersHarvestQuest?: PaleRidersHarvestState;
  newGamePlusCycle?: number;
  onOpenSoulReliquary?: () => void;
  onTravelToThingvellir?: () => void;
  mapGrid: MapTileCell[][];
  fogGrid: number[][];
  heroPos: { x: number; y: number };
  entities: RoamingEntity[];
  activatedObeliskIds: string[];
  currentPort: WorldPort | undefined;
  onSailToBiomePort: (biomeId: BiomeId) => void;
  activeMapId?: ActiveWorldMapId;
  worldMapGrid?: MapTileCell[][];
  worldFogGrid?: number[][];
  worldHeroPos?: { x: number; y: number };
  greeceMapGrid?: MapTileCell[][];
  greeceFogGrid?: number[][];
  greeceHeroPos?: { x: number; y: number };
  discoveredTownIds?: string[];
  onTeleportToTown?: (townId: string) => void;
  outerRealmProgress?: OuterRealmProgressState;
  defeatedStandardRealms?: string[];
  claimedRealmBlessings?: string[];
  icelandRealmRoomUnlocked?: boolean;
  isDevRealmsUnlocked?: boolean;
  onEnterOuterRealm?: (realmId: OuterRealmId, source: 'anchor' | 'overview') => void;
  onEnterIcelandRealm?: () => void;
  onOpenRealmShrines?: () => void;
  onChallengeImmortal?: (immortalId: ImmortalId) => void;
}

type AtlasFilterLayer = 'all' | 'towns' | 'ports' | 'quests' | 'monuments' | 'bosses';
type AtlasSideTab = 'regions' | 'fast_travel';

interface AtlasPin {
  id: string;
  kind: 'town' | 'port' | 'portal' | 'obelisk' | 'shrine' | 'shop' | 'npc' | 'boss' | 'event';
  x: number;
  y: number;
  biome: BiomeId;
  title: string;
  subtitle: string;
  townId?: string;
  port?: WorldPort;
  realmId?: OuterRealmId;
  isActivated?: boolean;
  isLocked?: boolean;
}

const CANVAS_W = 960;
const CANVAS_H = 560;
const ATLAS_TILE_PX = 2;
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 3.8;
const OUTER_RING_RX_TILE = 415;
const OUTER_RING_RY_TILE = 245;

function getOuterRealmRingTileCoords(realm: OuterRealmDef): { rx: number; ry: number } {
  const rad = (realm.ringAngleDeg * Math.PI) / 180;
  return {
    rx: MAP_WIDTH / 2 + Math.cos(rad) * OUTER_RING_RX_TILE,
    ry: MAP_HEIGHT / 2 + Math.sin(rad) * OUTER_RING_RY_TILE,
  };
}

function hashCartography2D(x: number, y: number): number {
  let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967295;
}

const TILE_COLORS: Record<TileType, string> = {
  water: '#0F161E',
  road: '#736048',
  meadow: '#272F25',
  stone_circle: '#52575F',
  tundra: '#39454E',
  prairie: '#353A28',
  reed: '#3D3724',
  clay_ruin: '#6A4832',
  jungle: '#1C261E',
  ziggurat: '#454C42',
  sun_temple: '#784E2C',
  plateau: '#533425',
  stepwell: '#2C4A5B',
  mountain: '#363C44',
  pagoda: '#632B2A',
  sand: '#534332',
  labyrinth: '#582A28',
  red_outback: '#573124',
  forum: '#756F63',
  pine: '#1A231B',
  savanna: '#574831',
  cherry_grove: '#57303A',
  obelisk: '#9A7940',
  shrine: '#2B6886',
  spell_shop: '#533A68',
  port: '#9A7841',
  portal: '#276867',
  town: '#A17E43',
  building: '#585147',
  dense_forest: '#121814',
  astral_spire: '#655178',
  colosseum: '#876B3C',
  gates_tartarus: '#682123',
  pale_bastion: '#636A73',
  summoning_pad: '#7E22CE',
};

const FILTER_OPTIONS: { id: AtlasFilterLayer; label: string }[] = [
  { id: 'all', label: 'All Pins' },
  { id: 'towns', label: 'Towns' },
  { id: 'ports', label: 'Ports' },
  { id: 'quests', label: 'Quests & Shops' },
  { id: 'monuments', label: 'Obelisks & Shrines' },
  { id: 'bosses', label: 'Bosses & Events' },
];

function CartographyTooltipIcon({
  kind,
}: {
  kind: 'boss' | 'landmark' | 'quest' | 'waypoint' | 'port' | 'town';
}) {
  if (kind === 'boss') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#A88652]" fill="none" aria-hidden="true">
        <circle cx="8" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2" fill="#1C1917" />
        <circle cx="6.4" cy="6.6" r="0.8" fill="currentColor" />
        <circle cx="9.6" cy="6.6" r="0.8" fill="currentColor" />
        <path d="M6.2 10.5v2M8 10.8v2.2M9.8 10.5v2" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    );
  }
  if (kind === 'waypoint') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#7DD3FC]" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="#8C96A4" strokeWidth="1.2" fill="#0B1926" />
        <circle cx="8" cy="8" r="2.7" fill="#22A8E8" />
        <circle cx="8" cy="8" r="1.1" fill="#E0F2FE" />
      </svg>
    );
  }
  if (kind === 'port') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#9FB2C7]" fill="none" aria-hidden="true">
        <path d="M8 2.5v10M5.5 5h5M4.5 9.5a3.5 3.5 0 0 0 7 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'town') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#D4A95B]" fill="none" aria-hidden="true">
        <path d="M3 7.5 8 3l5 4.5v5.5H3V7.5Z" stroke="currentColor" strokeWidth="1.2" fill="#241D13" />
        <path d="M6.8 13V9.5h2.4V13" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    );
  }
  if (kind === 'quest') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#B4A68E]" fill="none" aria-hidden="true">
        <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="8" cy="8" r="1.6" fill="#221D16" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#9B9180]" fill="none" aria-hidden="true">
      <path d="M4 13V5l4-2 4 2v8H4Z" stroke="currentColor" strokeWidth="1.15" fill="#1B1916" />
      <path d="M6.5 8.5h3M6.5 11h3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function WorldAtlasView({
  hero,
  heroTier,
  heroLevel = 1,
  unlockedAct = 1,
  soulReliquary,
  paleRidersHarvestQuest,
  newGamePlusCycle = 0,
  onOpenSoulReliquary,
  onTravelToThingvellir,
  mapGrid,
  fogGrid,
  heroPos,
  entities,
  activatedObeliskIds,
  currentPort,
  onSailToBiomePort,
  activeMapId = 'world',
  worldMapGrid,
  worldFogGrid,
  worldHeroPos,
  greeceMapGrid,
  greeceFogGrid,
  greeceHeroPos,
  discoveredTownIds = [],
  onTeleportToTown,
  outerRealmProgress,
  defeatedStandardRealms = [],
  claimedRealmBlessings = [],
  icelandRealmRoomUnlocked = false,
  isDevRealmsUnlocked = false,
  onEnterOuterRealm,
  onEnterIcelandRealm,
  onOpenRealmShrines,
  onChallengeImmortal,
}: WorldAtlasViewProps) {
  const [viewedMap, setViewedMap] = useState<ActiveWorldMapId>(activeMapId);
  const viewMapGrid =
    viewedMap === 'ancient_greece' && greeceMapGrid
      ? greeceMapGrid
      : viewedMap === 'world' && worldMapGrid
        ? worldMapGrid
        : mapGrid;
  const viewFogGrid =
    viewedMap === 'ancient_greece' && greeceFogGrid
      ? greeceFogGrid
      : viewedMap === 'world' && worldFogGrid
        ? worldFogGrid
        : fogGrid;
  const viewHeroPos =
    viewedMap === 'ancient_greece' && greeceHeroPos
      ? greeceHeroPos
      : viewedMap === 'world' && worldHeroPos
        ? worldHeroPos
        : heroPos;

  const isViewingGreece = viewedMap === 'ancient_greece' || viewMapGrid.length < MAP_HEIGHT;
  const viewCols = viewMapGrid[0]?.length ?? MAP_WIDTH;
  const viewRows = viewMapGrid.length || MAP_HEIGHT;
  const baseW = viewCols * ATLAS_TILE_PX;
  const baseH = viewRows * ATLAS_TILE_PX;
  const viewNodes = isViewingGreece ? GREECE_NODES : WORLD_NODES;
  const viewPorts = isViewingGreece ? GREECE_PORTS : WORLD_PORTS;

  const currentTileBiome = mapGrid[heroPos.y]?.[heroPos.x]?.biome ?? 'uk';
  const [selectedBiome, setSelectedBiome] = useState<BiomeId>(currentTileBiome);
  const [selectedOuterRealmId, setSelectedOuterRealmId] = useState<OuterRealmId | null>(null);
  const [filterLayer, setFilterLayer] = useState<AtlasFilterLayer>('all');
  const [sideTab, setSideTab] = useState<AtlasSideTab>('regions');
  const [zoom, setZoom] = useState<number>(1);
  // Center fraction of the world shown in the viewport [0..1]
  const [panFrac, setPanFrac] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [hoveredTile, setHoveredTile] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<AtlasPin | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseTerrainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomStateRef = useRef({ zoom, panFrac });
  zoomStateRef.current = { zoom, panFrac };
  const dragRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    didDrag: boolean;
  } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldMidX: number;
    worldMidY: number;
  } | null>(null);
  const hadMultiTouchRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const attunedRealmsSet = useMemo(
    () => new Set<OuterRealmId>(outerRealmProgress?.attunedRealmIds ?? []),
    [outerRealmProgress]
  );
  const brokenSealsSet = useMemo(
    () => new Set<ImmortalId>(outerRealmProgress?.brokenSealImmortalIds ?? []),
    [outerRealmProgress]
  );
  const brokenOuterSealsCount = useMemo(
    () => (outerRealmProgress ? countBrokenOuterSeals(outerRealmProgress) : 0),
    [outerRealmProgress]
  );
  const paleBastionSealsUnsealed = useMemo(
    () =>
      isDevRealmsUnlocked ||
      (outerRealmProgress ? isPaleBastionPinnacleUnsealed(outerRealmProgress) : false),
    [outerRealmProgress, isDevRealmsUnlocked]
  );

  const normalizedDiscoveredTownSet = useMemo(
    () => new Set(['town_londinium', ...discoveredTownIds.map((id) => resolveSafeTownId(id))]),
    [discoveredTownIds]
  );

  const biome = BIOMES[selectedBiome];
  const selectedPort = getBiomePort(selectedBiome);
  const localPort = getBiomePort(currentTileBiome);
  const maritimeGate = checkMaritimeTierGate(heroTier, selectedBiome);
  const campaignGate = hero
    ? checkTierTravelGate(hero, { targetBiomeId: selectedBiome, devModeActive: isDevRealmsUnlocked })
    : null;
  const selectedGate = campaignGate
    ? {
        ...maritimeGate,
        allowed: maritimeGate.allowed && campaignGate.allowed,
        requiredMinTier: Math.max(maritimeGate.requiredMinTier, campaignGate.requiredTier),
        requiredHeroTierToUnlock: Math.max(
          maritimeGate.requiredHeroTierToUnlock,
          campaignGate.requiredTier
        ),
      }
    : maritimeGate;

  const clampPan = (cx: number, cy: number, z: number) => {
    if (z <= 1.001) {
      const maxOffset = z < 1 ? Math.min(0.14, (1 / z - 1) * 0.12) : 0;
      return {
        x: Math.max(0.5 - maxOffset, Math.min(0.5 + maxOffset, cx)),
        y: Math.max(0.5 - maxOffset, Math.min(0.5 + maxOffset, cy)),
      };
    }
    const halfSpan = 0.5 / z;
    return {
      x: Math.max(halfSpan, Math.min(1 - halfSpan, cx)),
      y: Math.max(halfSpan, Math.min(1 - halfSpan, cy)),
    };
  };

  const focusMapCoord = (tx: number, ty: number, targetZoom = 2.4) => {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
    setZoom(z);
    setPanFrac(clampPan((tx + 0.5) / viewCols, (ty + 0.5) / viewRows, z));
  };

  const explorationStats = useMemo(() => {
    let totalSeen = 0;
    let totalLandTiles = 0;
    const perBiome: Record<BiomeId, { seen: number; total: number }> = {
      uk: { seen: 0, total: 0 },
      scandinavia: { seen: 0, total: 0 },
      europe: { seen: 0, total: 0 },
      southern_europe: { seen: 0, total: 0 },
      eastern_europe: { seen: 0, total: 0 },
      greenland: { seen: 0, total: 0 },
      north_america: { seen: 0, total: 0 },
      south_america: { seen: 0, total: 0 },
      mediterranean: { seen: 0, total: 0 },
      africa: { seen: 0, total: 0 },
      asia: { seen: 0, total: 0 },
      japan: { seen: 0, total: 0 },
      australia: { seen: 0, total: 0 },
      iceland: { seen: 0, total: 0 },
      ancient_greece: { seen: 0, total: 0 },
    };

    for (let y = 0; y < viewRows; y++) {
      for (let x = 0; x < viewCols; x++) {
        const cell = viewMapGrid[y]?.[x];
        if (!cell || cell.tile === 'water') continue;
        totalLandTiles++;
        perBiome[cell.biome].total++;
        const fog = viewFogGrid[y]?.[x] ?? 0;
        if (fog > 0) {
          totalSeen++;
          perBiome[cell.biome].seen++;
        }
      }
    }

    return {
      totalSeen,
      totalTiles: totalLandTiles,
      totalPct: Math.round((totalSeen / Math.max(1, totalLandTiles)) * 100),
      perBiome,
    };
  }, [viewMapGrid, viewFogGrid, viewCols, viewRows]);

  // Collect all interactive pins visible on the current atlas layer
  const allPins = useMemo<AtlasPin[]>(() => {
    const list: AtlasPin[] = [];

    for (const port of viewPorts) {
      const mGate = checkMaritimeTierGate(heroTier, port.biome);
      const cGate = hero
        ? checkTierTravelGate(hero, { targetBiomeId: port.biome, devModeActive: isDevRealmsUnlocked })
        : null;
      const gateAllowed = mGate.allowed && (cGate ? cGate.allowed : true);
      const gateMinTier = Math.max(
        mGate.requiredHeroTierToUnlock,
        cGate?.requiredTier ?? mGate.requiredHeroTierToUnlock
      );
      const fog = viewFogGrid[port.y]?.[port.x] ?? 0;
      list.push({
        id: `port:${port.id}`,
        kind: 'port',
        x: port.x,
        y: port.y,
        biome: port.biome,
        title: port.name,
        subtitle: `${port.countryLabel} Harbor · ${port.seaLabel}${
          !gateAllowed
            ? ` · Locked (${cGate?.requiredQuestLabel ? `${cGate.requiredQuestLabel}, ` : ''}Hero T${gateMinTier}+)`
            : fog === 0
              ? ' · Uncharted'
              : ''
        }`,
        port,
        isLocked: !gateAllowed,
      });
    }

    if (!isViewingGreece) {
      for (const town of SAFE_TOWNS) {
        const fog = viewFogGrid[town.centerY]?.[town.centerX] ?? 0;
        const unlocked =
          town.id === 'town_londinium' || normalizedDiscoveredTownSet.has(town.id) || fog > 0;
        if (!unlocked) continue;
        list.push({
          id: `town:${town.id}`,
          kind: 'town',
          x: town.centerX,
          y: town.centerY,
          biome: town.biomeId,
          title: town.name,
          subtitle: `${town.subtitle} · ${BIOMES[town.biomeId]?.countryLabel ?? ''} Sanctuary`,
          townId: town.id,
        });
      }
    }

    for (const node of viewNodes) {
      const fog = viewFogGrid[node.y]?.[node.x] ?? 0;
      if (fog === 0 && node.kind !== 'portal') continue;

      if (node.kind === 'portal') {
        const matchedRealm =
          node.outerRealmId
            ? OUTER_REALM_MAP[node.outerRealmId as OuterRealmId]
            : OUTER_REALM_DEFS.find((r) => r.portalNodeId === node.id);
        if (matchedRealm) {
          const isAttuned =
            isDevRealmsUnlocked ||
            attunedRealmsSet.has(matchedRealm.id) ||
            defeatedStandardRealms.includes(matchedRealm.id);
          const sealBroken = brokenSealsSet.has(matchedRealm.immortalId);
          const standardBested = defeatedStandardRealms.includes(matchedRealm.id);
          list.push({
            id: `node:${node.id}`,
            kind: 'portal',
            x: node.x,
            y: node.y,
            biome: node.biome,
            title: `${matchedRealm.name} Portal`,
            subtitle: !isAttuned
              ? 'Portal Unattuned · Enter this portal in the world to unlock Atlas travel'
              : standardBested
                ? `Realm Leader Bested · Throne Room Open${sealBroken ? ' · Seal Shattered' : ''}`
                : 'Portal Attuned · Throne Room Open (Damage-Push at Tier 10)',
            realmId: matchedRealm.id,
            isLocked: !isAttuned,
          });
        } else {
          list.push({
            id: `node:${node.id}`,
            kind: 'portal',
            x: node.x,
            y: node.y,
            biome: node.biome,
            title: node.label,
            subtitle:
              node.portalTheme === 'hell'
                ? 'Hell Portal · Endless Domain'
                : 'Planar Rift Portal',
            isLocked: false,
          });
        }
      } else if (node.kind === 'obelisk') {
        const active = activatedObeliskIds.includes(node.id);
        list.push({
          id: `node:${node.id}`,
          kind: 'obelisk',
          x: node.x,
          y: node.y,
          biome: node.biome,
          title: node.label,
          subtitle: active
            ? 'Awakened Monument · Fog Lifted'
            : 'Dormant Obelisk · Click in-world to awaken',
          isActivated: active,
        });
      } else if (node.kind === 'shrine') {
        list.push({
          id: `node:${node.id}`,
          kind: 'shrine',
          x: node.x,
          y: node.y,
          biome: node.biome,
          title: node.label,
          subtitle: 'Restorative Fountain & Shrine Blessing',
        });
      } else if (node.kind === 'spell_shop') {
        list.push({
          id: `node:${node.id}`,
          kind: 'shop',
          x: node.x,
          y: node.y,
          biome: node.biome,
          title: node.label,
          subtitle: 'Regional Spell & Skill Shop',
        });
      } else if (node.kind === 'npc') {
        list.push({
          id: `node:${node.id}`,
          kind: 'npc',
          x: node.x,
          y: node.y,
          biome: node.biome,
          title: node.label,
          subtitle: node.zoneQuestId ? 'Regional Story Envoy' : 'Quest & Lore NPC',
        });
      } else if (node.kind === 'boss') {
        list.push({
          id: `node:${node.id}`,
          kind: 'boss',
          x: node.x,
          y: node.y,
          biome: node.biome,
          title: node.label,
          subtitle: `${BIOMES[node.biome]?.countryLabel ?? ''} Apex Boss Lair`,
        });
      }
    }

    if (viewedMap === activeMapId) {
      for (const ent of entities) {
        if (ent.defeated || !ent.isWorldEvent) continue;
        list.push({
          id: `event:${ent.id}`,
          kind: 'event',
          x: ent.x,
          y: ent.y,
          biome: ent.biome,
          title: ent.name,
          subtitle: `Live Celestial World Event · ${ent.worldEventWeather ?? 'Rare Climate'}`,
        });
      }
    }

    const trackedTarget = hero ? resolveTrackedQuestCompassTarget(hero) : null;
    if (
      trackedTarget &&
      (isViewingGreece ? trackedTarget.mapKind === 'ancient_greece' : trackedTarget.mapKind === 'world')
    ) {
      const targetBiome =
        viewMapGrid[trackedTarget.worldY]?.[trackedTarget.worldX]?.biome ??
        (isViewingGreece ? 'ancient_greece' : 'uk');
      list.push({
        id: trackedTarget.kind === 'horseman' ? 'quest:fourth_horseman' : 'quest:pinned_target',
        kind: 'npc',
        x: trackedTarget.worldX,
        y: trackedTarget.worldY,
        biome: targetBiome,
        title: trackedTarget.title,
        subtitle: trackedTarget.subtitle,
        townId: trackedTarget.townId,
      });
    }

    return list;
  }, [
    hero,
    viewPorts,
    viewNodes,
    viewFogGrid,
    heroTier,
    isViewingGreece,
    discoveredTownIds,
    activatedObeliskIds,
    viewedMap,
    activeMapId,
    entities,
    attunedRealmsSet,
    brokenSealsSet,
    brokenOuterSealsCount,
    paleBastionSealsUnsealed,
    isDevRealmsUnlocked,
  ]);

  const filteredPins = useMemo(() => {
    if (filterLayer === 'all') return allPins;
    if (filterLayer === 'towns') return allPins.filter((p) => p.kind === 'town');
    if (filterLayer === 'ports') return allPins.filter((p) => p.kind === 'port' || p.kind === 'portal');
    if (filterLayer === 'quests') return allPins.filter((p) => p.kind === 'npc' || p.kind === 'shop');
    if (filterLayer === 'monuments')
      return allPins.filter((p) => p.kind === 'obelisk' || p.kind === 'shrine');
    return allPins.filter((p) => p.kind === 'boss' || p.kind === 'event');
  }, [allPins, filterLayer]);

  const selectedPin = useMemo(
    () => allPins.find((p) => p.id === selectedPinId) ?? null,
    [allPins, selectedPinId]
  );

  // Bake static offscreen dark-fantasy hand-inked cartography canvas (grain, cross-hatching, pines, ruins, ridges, vignette)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const off = document.createElement('canvas');
    off.width = baseW;
    off.height = baseH;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#080A0E';
    ctx.fillRect(0, 0, baseW, baseH);

    // Pass 1: Base cartographic parchment/charcoal terrain, oceans & subtle regional washes
    for (let y = 0; y < viewRows; y++) {
      const row = viewMapGrid[y];
      const fogRow = viewFogGrid[y];
      if (!row) continue;
      for (let x = 0; x < viewCols; x++) {
        const cell = row[x];
        if (!cell) continue;
        const fog = fogRow?.[x] ?? 0;
        const px = x * ATLAS_TILE_PX;
        const py = y * ATLAS_TILE_PX;
        const h = hashCartography2D(x, y);

        if (fog === 0) {
          ctx.fillStyle = h > 0.88 ? '#10141C' : h < 0.14 ? '#07090D' : '#0B0E14';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          // Ink-washed uncharted parchment cross-hatching
          if ((x + y) % 9 === 0 || (x - y + 4096) % 13 === 0) {
            ctx.fillStyle = '#151B24';
            ctx.fillRect(px, py, 1, 1);
          }
          continue;
        }

        const isDimmedSeen = fog < 2;
        if (cell.tile === 'water') {
          const nearLand =
            (viewMapGrid[y - 1]?.[x] && viewMapGrid[y - 1][x].tile !== 'water') ||
            (viewMapGrid[y + 1]?.[x] && viewMapGrid[y + 1][x].tile !== 'water') ||
            (viewMapGrid[y]?.[x - 1] && viewMapGrid[y][x - 1].tile !== 'water') ||
            (viewMapGrid[y]?.[x + 1] && viewMapGrid[y][x + 1].tile !== 'water');
          const midShelf =
            !nearLand &&
            ((viewMapGrid[y - 2]?.[x] && viewMapGrid[y - 2][x].tile !== 'water') ||
              (viewMapGrid[y + 2]?.[x] && viewMapGrid[y + 2][x].tile !== 'water') ||
              (viewMapGrid[y]?.[x - 2] && viewMapGrid[y][x - 2].tile !== 'water') ||
              (viewMapGrid[y]?.[x + 2] && viewMapGrid[y][x + 2].tile !== 'water'));

          ctx.fillStyle = nearLand
            ? isDimmedSeen
              ? '#18222C'
              : '#1E2B37'
            : midShelf
              ? isDimmedSeen
                ? '#121A22'
                : '#151F29'
              : '#0D131A';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);

          // Hand-inked bathymetric wave ticks
          if (nearLand && h > 0.62) {
            ctx.fillStyle = '#334556';
            ctx.fillRect(px, py, 2, 1);
          } else if (midShelf && (x + y * 3) % 11 === 0) {
            ctx.fillStyle = '#1D2B38';
            ctx.fillRect(px, py + 1, 2, 1);
          } else if ((x * 5 + y * 11) % 23 === 0) {
            ctx.fillStyle = '#141D26';
            ctx.fillRect(px, py, 1, 1);
          }
          continue;
        }

        const effectiveAtlasTile =
          heroTier < 10 &&
          (cell.tile === 'astral_spire' ||
            cell.tile === 'pale_bastion' ||
            cell.tile === 'gates_tartarus')
            ? 'meadow'
            : cell.tile;

        let baseColor = TILE_COLORS[effectiveAtlasTile] ?? '#283026';
        if (cell.tile === 'mountain' && !cell.walkable) {
          baseColor = '#464C55';
        }

        ctx.fillStyle = baseColor;
        ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);

        // Burnt umber & crimson-rust atmospheric regional shading
        if (
          cell.biome === 'australia' ||
          cell.biome === 'africa' ||
          cell.biome === 'mediterranean'
        ) {
          if (h > 0.45) {
            ctx.fillStyle = 'rgba(116, 66, 36, 0.24)';
            ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          }
        } else if (
          cell.biome === 'japan' ||
          cell.biome === 'eastern_europe' ||
          cell.tile === 'labyrinth' ||
          cell.tile === 'pagoda' ||
          cell.tile === 'gates_tartarus'
        ) {
          if (h > 0.56) {
            ctx.fillStyle = 'rgba(108, 34, 34, 0.22)';
            ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          }
        } else if (cell.tile === 'meadow' || cell.tile === 'prairie') {
          // Desaturated parchment-moss mottling
          if (h > 0.72) {
            ctx.fillStyle = '#343A2B';
            ctx.fillRect(px, py, 1, 1);
          } else if (h < 0.2) {
            ctx.fillStyle = '#1D241C';
            ctx.fillRect(px + 1, py + 1, 1, 1);
          }
        }

        // Weathered inked road ruts
        if (cell.tile === 'road') {
          ctx.fillStyle = h > 0.5 ? '#877255' : '#6A5841';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          if (h > 0.78) {
            ctx.fillStyle = '#2A2118';
            ctx.fillRect(px, py + 1, 1, 1);
          }
        }

        // Dim slightly if only previously scouted (fog === 1)
        if (isDimmedSeen) {
          ctx.fillStyle = 'rgba(8, 10, 14, 0.36)';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
        }

        // Selected region muted antique-gold wash
        if (cell.biome === selectedBiome) {
          ctx.fillStyle = 'rgba(196, 156, 86, 0.16)';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
        }

        // Crisp hand-inked coastline outlines + bone-parchment inner rim
        if (viewMapGrid[y - 1]?.[x]?.tile === 'water') {
          ctx.fillStyle = '#07090D';
          ctx.fillRect(px, py, ATLAS_TILE_PX, 1);
          ctx.fillStyle = 'rgba(164, 152, 128, 0.42)';
          ctx.fillRect(px, py + 1, ATLAS_TILE_PX, 1);
        }
        if (viewMapGrid[y + 1]?.[x]?.tile === 'water') {
          ctx.fillStyle = '#06080B';
          ctx.fillRect(px, py + ATLAS_TILE_PX - 1, ATLAS_TILE_PX, 1);
        }
        if (viewMapGrid[y]?.[x - 1]?.tile === 'water') {
          ctx.fillStyle = '#07090D';
          ctx.fillRect(px, py, 1, ATLAS_TILE_PX);
          ctx.fillStyle = 'rgba(164, 152, 128, 0.32)';
          ctx.fillRect(px + 1, py, 1, ATLAS_TILE_PX);
        }
        if (viewMapGrid[y]?.[x + 1]?.tile === 'water') {
          ctx.fillStyle = '#06080B';
          ctx.fillRect(px + ATLAS_TILE_PX - 1, py, 1, ATLAS_TILE_PX);
        }
      }
    }

    // Pass 2: Hand-inked landmarks — dense dark pine clusters, jagged ridges & ruined stonework
    for (let y = 0; y < viewRows; y += 2) {
      const row = viewMapGrid[y];
      const fogRow = viewFogGrid[y];
      if (!row) continue;
      for (let x = 0; x < viewCols; x += 2) {
        const fog = fogRow?.[x] ?? 0;
        if (fog === 0) continue;
        const cell = row[x];
        if (!cell || cell.tile === 'water') continue;

        const h = hashCartography2D(x * 3 + 7, y * 5 + 11);
        const px = x * ATLAS_TILE_PX;
        const py = y * ATLAS_TILE_PX;

        if (cell.tile === 'pine' || cell.tile === 'jungle' || cell.tile === 'dense_forest') {
          if (h > 0.28) {
            // Tiny inked dark pine silhouette cluster
            ctx.fillStyle = '#0A0E0B';
            ctx.fillRect(px + 1, py, 2, 1);
            ctx.fillRect(px, py + 1, 4, 2);
            ctx.fillStyle = cell.tile === 'jungle' ? '#2A3B29' : '#313E30';
            ctx.fillRect(px + 1, py + 1, 1, 1);
            ctx.fillStyle = '#0E120E';
            ctx.fillRect(px + 1, py + 3, 2, 1);
          }
        } else if (cell.tile === 'mountain' || cell.tile === 'plateau') {
          // Hand-inked jagged ridge chevron with sunlit bone-slate crest & ink shadow flank
          const isPlateau = cell.tile === 'plateau';
          ctx.fillStyle = '#0A0C10';
          ctx.fillRect(px, py + 2, 4, 2);
          ctx.fillStyle = isPlateau ? '#825B3E' : cell.walkable ? '#747C86' : '#969DA6';
          ctx.fillRect(px + 1, py, 2, 1);
          ctx.fillRect(px, py + 1, 2, 2);
          ctx.fillStyle = '#181B20';
          ctx.fillRect(px + 2, py + 1, 2, 2);
        } else if (
          cell.tile === 'building' ||
          cell.tile === 'town' ||
          cell.tile === 'stone_circle' ||
          cell.tile === 'clay_ruin' ||
          cell.tile === 'ziggurat' ||
          cell.tile === 'sun_temple' ||
          cell.tile === 'pagoda' ||
          cell.tile === 'forum' ||
          cell.tile === 'colosseum' ||
          cell.tile === 'pale_bastion'
        ) {
          // Ruined stonework masonry blocks with ink mortar seams
          ctx.fillStyle = '#0D0F13';
          ctx.fillRect(px, py, 4, 4);
          ctx.fillStyle =
            cell.tile === 'sun_temple' || cell.tile === 'clay_ruin'
              ? '#8A6444'
              : cell.tile === 'pagoda'
                ? '#7D3B38'
                : '#726B5E';
          ctx.fillRect(px + 1, py + 1, 2, 1);
          ctx.fillRect(px, py + 2, 3, 1);
        } else if (cell.tile === 'cherry_grove' && h > 0.4) {
          ctx.fillStyle = '#161114';
          ctx.fillRect(px, py + 1, 3, 2);
          ctx.fillStyle = '#874D5B';
          ctx.fillRect(px + 1, py, 2, 2);
        }
      }
    }

    // Pass 3: Subtle hand-inked cross-hatching lines over deep ocean & uncharted fog
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 24, 34, 0.24)';
    ctx.lineWidth = 1;
    for (let d = -baseH; d < baseW + baseH; d += 18) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d - baseH * 0.45, baseH);
      ctx.stroke();
    }
    ctx.restore();

    // Pass 4: Baked procedural paper/charcoal grain (zero per-frame cost on Android WebView)
    try {
      const img = ctx.getImageData(0, 0, baseW, baseH);
      const data = img.data;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const px = p % baseW;
        const py = (p / baseW) | 0;
        const n = ((Math.imul(px + 17, 73856093) ^ Math.imul(py + 31, 19349663)) >>> 24) & 15;
        const delta = n - 7;
        data[i] = Math.max(0, Math.min(255, data[i] + delta));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + delta));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + delta - 1));
      }
      ctx.putImageData(img, 0, 0);
    } catch {
      // Ignore if canvas security context prevents getImageData
    }

    // Pass 5: Baked aged parchment/ink edge vignette
    const vig = ctx.createRadialGradient(
      baseW * 0.5,
      baseH * 0.5,
      Math.min(baseW, baseH) * 0.28,
      baseW * 0.5,
      baseH * 0.5,
      Math.hypot(baseW, baseH) * 0.56
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.7, 'rgba(6, 7, 10, 0.22)');
    vig.addColorStop(1, 'rgba(3, 4, 6, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, baseW, baseH);

    baseTerrainCanvasRef.current = off;
  }, [viewMapGrid, viewFogGrid, viewCols, viewRows, baseW, baseH, selectedBiome, heroTier]);

  // Compute current map->canvas affine mapping helper
  const getViewportTransform = () => {
    const viewTileW = viewCols / zoom;
    const viewTileH = viewRows / zoom;
    const minTileX = panFrac.x * viewCols - viewTileW / 2;
    const minTileY = panFrac.y * viewRows - viewTileH / 2;
    const tileToCanvasX = (tx: number) => ((tx - minTileX) / viewTileW) * CANVAS_W;
    const tileToCanvasY = (ty: number) => ((ty - minTileY) / viewTileH) * CANVAS_H;
    const canvasToTileX = (cx: number) => minTileX + (cx / CANVAS_W) * viewTileW;
    const canvasToTileY = (cy: number) => minTileY + (cy / CANVAS_H) * viewTileH;
    return { viewTileW, viewTileH, minTileX, minTileY, tileToCanvasX, tileToCanvasY, canvasToTileX, canvasToTileY };
  };

  // Render crisp interactive dark-fantasy cartography overlay canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const baseOff = baseTerrainCanvasRef.current;
    if (!canvas || !baseOff) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { viewTileW, viewTileH, minTileX, minTileY, tileToCanvasX, tileToCanvasY } =
      getViewportTransform();

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#07090D';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle deep ink-parchment radial wash when zoomed out past 1.0x
    if (!isViewingGreece && zoom < 1.0) {
      const bgGrad = ctx.createRadialGradient(
        tileToCanvasX(viewCols / 2),
        tileToCanvasY(viewRows / 2),
        60,
        tileToCanvasX(viewCols / 2),
        tileToCanvasY(viewRows / 2),
        CANVAS_W * 0.58
      );
      bgGrad.addColorStop(0, '#0E131B');
      bgGrad.addColorStop(0.65, '#090B10');
      bgGrad.addColorStop(1, '#050608');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // Blit cropped / zoomed portion of baked hand-inked terrain canvas
    const visStartX = Math.max(0, minTileX);
    const visStartY = Math.max(0, minTileY);
    const visEndX = Math.min(viewCols, minTileX + viewTileW);
    const visEndY = Math.min(viewRows, minTileY + viewTileH);
    if (visEndX > visStartX && visEndY > visStartY) {
      const sx = visStartX * ATLAS_TILE_PX;
      const sy = visStartY * ATLAS_TILE_PX;
      const sw = (visEndX - visStartX) * ATLAS_TILE_PX;
      const sh = (visEndY - visStartY) * ATLAS_TILE_PX;
      const dx = tileToCanvasX(visStartX);
      const dy = tileToCanvasY(visStartY);
      const dw = tileToCanvasX(visEndX) - dx;
      const dh = tileToCanvasY(visEndY) - dy;
      ctx.drawImage(baseOff, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    // World Earth border + aged-brass 16-Realm Ring (< 1.0x)
    if (!isViewingGreece && zoom < 1.0) {
      const ex = tileToCanvasX(0);
      const ey = tileToCanvasY(0);
      const ew = tileToCanvasX(viewCols) - ex;
      const eh = tileToCanvasY(viewRows) - ey;
      ctx.save();
      ctx.strokeStyle = 'rgba(154, 122, 68, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ex, ey, ew, eh);

      const centerX = tileToCanvasX(viewCols / 2);
      const centerY = tileToCanvasY(viewRows / 2);
      const ringRx = Math.abs(tileToCanvasX(viewCols / 2 + OUTER_RING_RX_TILE) - centerX);
      const ringRy = Math.abs(tileToCanvasY(viewRows / 2 + OUTER_RING_RY_TILE) - centerY);

      ctx.strokeStyle = 'rgba(38, 44, 54, 0.65)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(205, 174, 114, 0.56)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Persistent Branching Realm Ink Arms from the 16 Portal Anchors
    if (!isViewingGreece && (filterLayer === 'all' || filterLayer === 'ports')) {
      ctx.save();
      for (const realm of OUTER_REALM_DEFS) {
        const ax = tileToCanvasX(realm.anchorX + 0.5);
        const ay = tileToCanvasY(realm.anchorY + 0.5);
        const { rx, ry } = getOuterRealmRingTileCoords(realm);
        const bx = tileToCanvasX(rx);
        const by = tileToCanvasY(ry);

        const attuned = isDevRealmsUnlocked || attunedRealmsSet.has(realm.id);
        const alphaScale = attuned ? 0.72 : 0.42;

        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const ctrlX = mx + nx * (zoom < 1 ? 16 : 24);
        const ctrlY = my + ny * (zoom < 1 ? 16 : 24);

        ctx.globalAlpha = alphaScale * 0.45;
        ctx.strokeStyle = '#07090D';
        ctx.lineWidth = zoom < 1 ? 3.2 : 4;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();

        ctx.globalAlpha = alphaScale;
        ctx.strokeStyle = attuned ? realm.primaryHex : '#8B7D65';
        ctx.lineWidth = zoom < 1 ? 1.2 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        // Anchor rivet dot
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = attuned ? '#7DD3FC' : '#9B8966';
        ctx.beginPath();
        ctx.arc(ax, ay, zoom < 1 ? 2.2 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Travel Paths: Delicate dashed pale-gold / bone-white ink lines curving smoothly between hubs & harbors
    if (!isViewingGreece && (filterLayer === 'all' || filterLayer === 'ports' || filterLayer === 'towns')) {
      const seaRoutes: [BiomeId, BiomeId][] = [
        ['uk', 'greenland'],
        ['uk', 'iceland'],
        ['greenland', 'iceland'],
        ['iceland', 'scandinavia'],
        ['uk', 'scandinavia'],
        ['uk', 'europe'],
        ['greenland', 'north_america'],
        ['north_america', 'south_america'],
        ['europe', 'southern_europe'],
        ['southern_europe', 'mediterranean'],
        ['europe', 'mediterranean'],
        ['europe', 'eastern_europe'],
        ['eastern_europe', 'mediterranean'],
        ['eastern_europe', 'asia'],
        ['south_america', 'africa'],
        ['mediterranean', 'asia'],
        ['africa', 'asia'],
        ['asia', 'japan'],
        ['asia', 'australia'],
      ];

      ctx.save();
      ctx.lineCap = 'round';
      for (const [aId, bId] of seaRoutes) {
        const a = getBiomePort(aId);
        const b = getBiomePort(bId);
        const allowed =
          checkMaritimeTierGate(heroTier, aId).allowed &&
          checkMaritimeTierGate(heroTier, bId).allowed;
        const ax = tileToCanvasX(a.x + 0.5);
        const ay = tileToCanvasY(a.y + 0.5);
        const bx = tileToCanvasX(b.x + 0.5);
        const by = tileToCanvasY(b.y + 0.5);
        const midX = (ax + bx) / 2;
        const midY = (ay + by) / 2 - Math.min(24, Math.hypot(bx - ax, by - ay) * 0.14);

        // Dark ink casing underneath so dashed bone-white ink remains sharp over any terrain
        ctx.strokeStyle = 'rgba(6, 8, 12, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(midX, midY, bx, by);
        ctx.stroke();

        ctx.strokeStyle = allowed ? 'rgba(232, 217, 181, 0.72)' : 'rgba(138, 128, 112, 0.28)';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(midX, midY, bx, by);
        ctx.stroke();
      }

      // Delicate overland trails linking discovered Sanctuary Towns to their regional harbors
      for (const town of SAFE_TOWNS) {
        const fog = viewFogGrid[town.centerY]?.[town.centerX] ?? 0;
        const unlocked =
          town.id === 'town_londinium' || normalizedDiscoveredTownSet.has(town.id) || fog > 0;
        if (!unlocked) continue;
        const port = getBiomePort(town.biomeId);
        if (!port) continue;
        const ax = tileToCanvasX(town.centerX + 0.5);
        const ay = tileToCanvasY(town.centerY + 0.5);
        const bx = tileToCanvasX(port.x + 0.5);
        const by = tileToCanvasY(port.y + 0.5);
        const dx = bx - ax;
        const dy = by - ay;
        const ctrlX = (ax + bx) / 2 - dy * 0.18;
        const ctrlY = (ay + by) / 2 + dx * 0.18;

        ctx.strokeStyle = 'rgba(6, 8, 12, 0.78)';
        ctx.lineWidth = 2.3;
        ctx.setLineDash([2.5, 4]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(222, 198, 146, 0.78)';
        ctx.lineWidth = 1.15;
        ctx.setLineDash([2.5, 4]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Roaming mobs inside active line-of-sight (muted crimson ink marks)
    if (viewedMap === activeMapId && filterLayer === 'all') {
      for (const ent of entities) {
        if (ent.defeated || ent.isBoss || ent.isWorldEvent) continue;
        if ((viewFogGrid[ent.y]?.[ent.x] ?? 0) < 2) continue;
        const ex = Math.round(tileToCanvasX(ent.x + 0.5));
        const ey = Math.round(tileToCanvasY(ent.y + 0.5));
        if (ex < -4 || ey < -4 || ex > CANVAS_W + 4 || ey > CANVAS_H + 4) continue;
        ctx.fillStyle = '#07090D';
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
        ctx.fillStyle = '#B84444';
        ctx.fillRect(ex - 1, ey - 1, 2, 2);
      }
    }

    // Helper: Draw PoE2-inspired upward brass/gold spire banner above hubs & selected targets
    const drawUpwardSpire = (cx: number, cy: number, r: number, isHeroHub: boolean) => {
      ctx.save();
      const baseTop = cy - r - 1;
      const tipY = baseTop - (isHeroHub ? 17 : 13);
      ctx.fillStyle = '#07090D';
      ctx.beginPath();
      ctx.moveTo(cx, tipY - 2);
      ctx.lineTo(cx + 4.5, baseTop - 3);
      ctx.lineTo(cx, baseTop + 1);
      ctx.lineTo(cx - 4.5, baseTop - 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isHeroHub ? '#E6C275' : '#C49A4B';
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx + 3, baseTop - 3);
      ctx.lineTo(cx, baseTop);
      ctx.lineTo(cx - 3, baseTop - 3);
      ctx.closePath();
      ctx.fill();

      if (isHeroHub) {
        ctx.fillStyle = '#4B7744';
        ctx.fillRect(cx + 2, baseTop - 7, 3, 5);
        ctx.strokeStyle = '#D4A858';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(cx + 2, baseTop - 7, 3, 5);
      }
      ctx.restore();
    };

    // Draw ornate circular medallions for every interactive node
    const pinScale = Math.min(1.42, 0.96 + (zoom - 1) * 0.16);
    const activeTownHere = !isViewingGreece
      ? getSafeTownAt(viewHeroPos.x, viewHeroPos.y, 'world')
      : undefined;

    for (const pin of filteredPins) {
      const cx = Math.round(tileToCanvasX(pin.x + 0.5));
      const cy = Math.round(tileToCanvasY(pin.y + 0.5));
      if (cx < -24 || cy < -24 || cx > CANVAS_W + 24 || cy > CANVAS_H + 24) continue;

      const isSelected = pin.id === selectedPinId;
      const isHovered = hoveredPin?.id === pin.id;
      const fog = viewFogGrid[pin.y]?.[pin.x] ?? 0;
      const isCurrentHub =
        (pin.kind === 'town' &&
          (activeTownHere?.id === pin.townId || pin.biome === currentTileBiome)) ||
        (pin.kind === 'port' && currentPort?.id && pin.port?.id === currentPort.id);

      const baseR =
        pin.kind === 'town' || pin.kind === 'portal' || pin.kind === 'event'
          ? 8.4 * pinScale
          : pin.kind === 'port' || pin.kind === 'boss'
            ? 7.8 * pinScale
            : 6.8 * pinScale;

      ctx.save();

      // Selection / hover outer halo ring
      if (isSelected || isHovered) {
        ctx.strokeStyle = isSelected ? '#E6C275' : 'rgba(226, 214, 186, 0.85)';
        ctx.lineWidth = isSelected ? 2 : 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 1. Dark forged iron outer drop-border
      ctx.fillStyle = '#06080B';
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 2. Metallic bezel ring (warm brass/gold for hero hubs, dark iron/silver for waypoints, muted charcoal for locked)
      const isUnvisitedOrLocked =
        Boolean(pin.isLocked) ||
        (pin.kind === 'obelisk' && !pin.isActivated) ||
        (pin.kind === 'port' && fog === 0 && !isCurrentHub);

      const ringGrad = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
      if (isCurrentHub) {
        ringGrad.addColorStop(0, '#F6DA8D');
        ringGrad.addColorStop(0.5, '#BA8E45');
        ringGrad.addColorStop(1, '#58411D');
      } else if (isUnvisitedOrLocked) {
        ringGrad.addColorStop(0, '#5A616C');
        ringGrad.addColorStop(0.5, '#3A4049');
        ringGrad.addColorStop(1, '#20242A');
      } else if (pin.kind === 'boss' || pin.kind === 'event') {
        ringGrad.addColorStop(0, '#B08C54');
        ringGrad.addColorStop(0.55, '#685031');
        ringGrad.addColorStop(1, '#2E2318');
      } else {
        ringGrad.addColorStop(0, '#A5AFBD');
        ringGrad.addColorStop(0.5, '#596270');
        ringGrad.addColorStop(1, '#272C34');
      }

      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.fill();

      // 3. Dark recessed medallion well
      const innerR = Math.max(3, baseR - 2.3);
      ctx.fillStyle = '#0B0E14';
      ctx.beginPath();
      ctx.arc(cx, cy, innerR + 0.6, 0, Math.PI * 2);
      ctx.fill();

      // 4. Medallion Core by Node Role
      if (isUnvisitedOrLocked) {
        // Muted charcoal ring + dim question mark
        ctx.fillStyle = '#1B1F27';
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8C94A3';
        ctx.font = `700 ${Math.max(8, Math.round(innerR * 1.65))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, cy + 0.5);
      } else if (isCurrentHub || pin.kind === 'town') {
        // Warm brass/gold sanctuary medallion core + miniature town gable
        const coreGrad = ctx.createRadialGradient(cx, cy - 1, 0.5, cx, cy, innerR);
        coreGrad.addColorStop(0, '#5E4B2B');
        coreGrad.addColorStop(0.7, '#2A2216');
        coreGrad.addColorStop(1, '#120F0A');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();

        // Sanctuary spire / house roof glyph
        ctx.fillStyle = '#E8CA82';
        ctx.beginPath();
        ctx.moveTo(cx, cy - innerR * 0.62);
        ctx.lineTo(cx + innerR * 0.58, cy + innerR * 0.05);
        ctx.lineTo(cx + innerR * 0.38, cy + innerR * 0.05);
        ctx.lineTo(cx + innerR * 0.38, cy + innerR * 0.56);
        ctx.lineTo(cx - innerR * 0.38, cy + innerR * 0.56);
        ctx.lineTo(cx - innerR * 0.38, cy + innerR * 0.05);
        ctx.lineTo(cx - innerR * 0.58, cy + innerR * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2B2012';
        ctx.fillRect(cx - 1, cy + 1, 2, Math.max(2, innerR * 0.42));

        if (isCurrentHub) {
          drawUpwardSpire(cx, cy, baseR, true);
        }
      } else if (
        pin.kind === 'port' ||
        pin.kind === 'portal' ||
        pin.kind === 'shrine' ||
        (pin.kind === 'obelisk' && pin.isActivated)
      ) {
        // Active / unlocked waypoint: glowing arcane cyan-blue core inside dark iron/silver ring
        const orbGrad = ctx.createRadialGradient(
          cx - innerR * 0.22,
          cy - innerR * 0.22,
          0.5,
          cx,
          cy,
          innerR
        );
        orbGrad.addColorStop(0, '#E0F2FE');
        orbGrad.addColorStop(0.38, '#38BDF8');
        orbGrad.addColorStop(0.75, '#0369A1');
        orbGrad.addColorStop(1, '#081B2B');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle inner arcane swirl highlight
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, innerR * 0.58, -0.4, 2.2);
        ctx.stroke();

        if (pin.kind === 'portal' && pin.realmId) {
          const linkedRealm = OUTER_REALM_MAP[pin.realmId];
          if (linkedRealm) {
            ctx.strokeStyle = linkedRealm.primaryHex;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cx, cy, baseR - 0.6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (pin.kind === 'boss' || pin.kind === 'event') {
        // Boss / Event: dark crimson core with bone skull/star sigil
        ctx.fillStyle = pin.kind === 'event' ? '#58151B' : '#3C1618';
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E6D6B8';
        ctx.beginPath();
        ctx.arc(cx, cy - 0.6, innerR * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#190B0C';
        ctx.fillRect(cx - 2, cy - 1.2, 1.4, 1.4);
        ctx.fillRect(cx + 0.6, cy - 1.2, 1.4, 1.4);
      } else if (pin.id === 'quest:fourth_horseman' || pin.id === 'quest:pinned_target') {
        // Highlighted Pinned Quest Tracking Pin
        ctx.fillStyle = '#2A1D08';
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + 2.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.font = `700 ${Math.max(8, Math.round(innerR * 1.6))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pin.id === 'quest:fourth_horseman' ? 'IV' : '★', cx, cy + 0.5);
      } else {
        // Quest NPC / Spell Shop: dark bronze core with bone-gold emblem
        ctx.fillStyle = pin.kind === 'shop' ? '#241B2D' : '#262018';
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pin.kind === 'shop' ? '#C4B5FD' : '#E2C388';
        ctx.beginPath();
        ctx.arc(cx, cy, innerR * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isSelected && !isCurrentHub) {
        drawUpwardSpire(cx, cy, baseR, false);
      }

      ctx.restore();

      if (zoom >= 2.0 || isSelected || isHovered) {
        ctx.save();
        ctx.font = '600 8.5px "Cinzel", Georgia, serif';
        const shortLabel = pin.title.split('—')[0].split('(')[0].trim().slice(0, 22).toUpperCase();
        const tw = ctx.measureText(shortLabel).width + 8;
        const labelOffset = isSelected || isCurrentHub ? 32 : 20;
        ctx.fillStyle = 'rgba(13, 15, 19, 0.92)';
        ctx.fillRect(cx - tw / 2, cy - labelOffset, tw, 12);
        ctx.strokeStyle = isSelected ? '#C7A262' : 'rgba(148, 126, 86, 0.48)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(cx - tw / 2, cy - labelOffset, tw, 12);
        ctx.fillStyle = isSelected ? '#EBD39D' : '#D5CFC3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortLabel, cx, cy - labelOffset + 6.5);
        ctx.restore();
      }
    }

    // Engraved Vintage Compass Rose in bottom-left corner (aged brass & dark ink linework)
    const compX = 48;
    const compY = CANVAS_H - 48;
    ctx.save();
    ctx.globalAlpha = 0.9;
    // Soft ink halo backing so compass linework stays crisp over dark forest or water
    const compBg = ctx.createRadialGradient(compX, compY, 8, compX, compY, 34);
    compBg.addColorStop(0, 'rgba(9, 11, 15, 0.84)');
    compBg.addColorStop(0.75, 'rgba(9, 11, 15, 0.48)');
    compBg.addColorStop(1, 'rgba(9, 11, 15, 0)');
    ctx.fillStyle = compBg;
    ctx.beginPath();
    ctx.arc(compX, compY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Outer double graduated rings
    ctx.strokeStyle = 'rgba(156, 124, 70, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(compX, compY, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 102, 72, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(compX, compY, 17, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick notches around outer ring
    for (let t = 0; t < 16; t++) {
      const ang = (t * Math.PI) / 8;
      const rIn = t % 4 === 0 ? 18 : 19.5;
      ctx.strokeStyle = t % 4 === 0 ? 'rgba(209, 182, 126, 0.78)' : 'rgba(156, 124, 70, 0.45)';
      ctx.lineWidth = t % 4 === 0 ? 1.2 : 0.8;
      ctx.beginPath();
      ctx.moveTo(compX + Math.cos(ang) * rIn, compY + Math.sin(ang) * rIn);
      ctx.lineTo(compX + Math.cos(ang) * 22, compY + Math.sin(ang) * 22);
      ctx.stroke();
    }

    // 4 minor diagonal star points
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      const tipX = compX + Math.cos(ang) * 14;
      const tipY = compY + Math.sin(ang) * 14;
      const leftX = compX + Math.cos(ang - 0.35) * 4.5;
      const leftY = compY + Math.sin(ang - 0.35) * 4.5;
      const rightX = compX + Math.cos(ang + 0.35) * 4.5;
      const rightY = compY + Math.sin(ang + 0.35) * 4.5;
      ctx.fillStyle = '#5B4D36';
      ctx.beginPath();
      ctx.moveTo(compX, compY);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9E855B';
      ctx.beginPath();
      ctx.moveTo(compX, compY);
      ctx.lineTo(rightX, rightY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fill();
    }

    // 4 major split-shaded cardinal points (N / E / S / W)
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 2;
      const len = i === 0 ? 21 : 18.5;
      const tipX = compX + Math.cos(ang) * len;
      const tipY = compY + Math.sin(ang) * len;
      const leftX = compX + Math.cos(ang - 0.42) * 5;
      const leftY = compY + Math.sin(ang - 0.42) * 5;
      const rightX = compX + Math.cos(ang + 0.42) * 5;
      const rightY = compY + Math.sin(ang + 0.42) * 5;

      ctx.fillStyle = i === 0 ? '#E8CFA0' : '#B9A071';
      ctx.beginPath();
      ctx.moveTo(compX, compY);
      ctx.lineTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#4B3E2A';
      ctx.beginPath();
      ctx.moveTo(compX, compY);
      ctx.lineTo(rightX, rightY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#090B0E';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(leftX, leftY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.stroke();
    }

    // Center brass rivet
    ctx.fillStyle = '#090B0E';
    ctx.beginPath();
    ctx.arc(compX, compY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D4AC63';
    ctx.beginPath();
    ctx.arc(compX, compY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Engraved serif cardinal letters
    ctx.fillStyle = '#E6D2A2';
    ctx.font = '700 8.5px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', compX, compY - 28.5);
    ctx.fillStyle = 'rgba(196, 174, 132, 0.72)';
    ctx.font = '600 7.5px "Cinzel", Georgia, serif';
    ctx.fillText('S', compX, compY + 28.5);
    ctx.fillText('E', compX + 28.5, compY + 0.5);
    ctx.fillText('W', compX - 28.5, compY + 0.5);
    ctx.restore();

    // Hovered tile reticle (thin aged gold bracket)
    if (hoveredTile && !hoveredPin) {
      const hx = Math.round(tileToCanvasX(hoveredTile.x));
      const hy = Math.round(tileToCanvasY(hoveredTile.y));
      ctx.strokeStyle = 'rgba(218, 188, 126, 0.75)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hx, hy, Math.max(4, CANVAS_W / viewTileW), Math.max(4, CANVAS_H / viewTileH));
    }

    // Current Hero Marker — Warm brass/gold medallion + upward spire banner
    if (viewedMap === activeMapId) {
      const hx = Math.round(tileToCanvasX(viewHeroPos.x + 0.5));
      const hy = Math.round(tileToCanvasY(viewHeroPos.y + 0.5));
      ctx.save();
      ctx.fillStyle = '#06080B';
      ctx.beginPath();
      ctx.arc(hx, hy, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E6C275';
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1B1610';
      ctx.beginPath();
      ctx.arc(hx, hy, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(hx, hy, 1.8, 0, Math.PI * 2);
      ctx.fill();
      drawUpwardSpire(hx, hy, 6.2, true);
      ctx.restore();
    }
  }, [
    viewMapGrid,
    viewFogGrid,
    viewHeroPos,
    viewCols,
    viewRows,
    baseW,
    baseH,
    zoom,
    panFrac,
    filteredPins,
    selectedPinId,
    hoveredTile,
    hoveredPin,
    attunedRealmsSet,
    isDevRealmsUnlocked,
    isViewingGreece,
    viewedMap,
    activeMapId,
    entities,
    heroTier,
    filterLayer,
    discoveredTownIds,
    currentTileBiome,
    currentPort,
  ]);

  const findNearestPinAtCanvasPoint = (canvasX: number, canvasY: number): AtlasPin | null => {
    const { tileToCanvasX, tileToCanvasY } = getViewportTransform();
    let best: AtlasPin | null = null;
    let bestDist = 15;
    for (const pin of filteredPins) {
      const px = tileToCanvasX(pin.x + 0.5);
      const py = tileToCanvasY(pin.y + 0.5);
      const d = Math.hypot(canvasX - px, canvasY - py);
      if (d <= bestDist) {
        bestDist = d;
        best = pin;
      }
    }
    return best;
  };

  const beginPinchFromActivePointers = (rect: DOMRect) => {
    const pts = Array.from(activePointersRef.current.values());
    if (pts.length < 2) return;
    const [p1, p2] = pts;
    const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const fracX = (midX - rect.left) / Math.max(1, rect.width);
    const fracY = (midY - rect.top) / Math.max(1, rect.height);
    const { zoom: curZoom, panFrac: curPan } = zoomStateRef.current;
    pinchRef.current = {
      startDist: dist,
      startZoom: curZoom,
      worldMidX: curPan.x + (fracX - 0.5) / curZoom,
      worldMidY: curPan.y + (fracY - 0.5) / curZoom,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (activePointersRef.current.size >= 2) {
      hadMultiTouchRef.current = true;
      dragRef.current = null;
      setIsDragging(false);
      setHoveredPin(null);
      setHoveredTile(null);
      const canvas = canvasRef.current;
      if (canvas) {
        beginPinchFromActivePointers(canvas.getBoundingClientRect());
      }
      return;
    }

    pinchRef.current = null;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      didDrag: false,
    };
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size >= 2) {
      hadMultiTouchRef.current = true;
      if (!pinchRef.current) {
        beginPinchFromActivePointers(rect);
      }
      const pts = Array.from(activePointersRef.current.values());
      const pinch = pinchRef.current;
      if (pts.length >= 2 && pinch) {
        const [p1, p2] = pts;
        const curDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const scale = curDist / pinch.startDist;
        const nextZoom = Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, Math.round(pinch.startZoom * scale * 100) / 100)
        );
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const fracX = (midX - rect.left) / Math.max(1, rect.width);
        const fracY = (midY - rect.top) / Math.max(1, rect.height);
        setZoom(nextZoom);
        setPanFrac(
          clampPan(
            pinch.worldMidX - (fracX - 0.5) / nextZoom,
            pinch.worldMidY - (fracY - 0.5) / nextZoom,
            nextZoom
          )
        );
      }
      return;
    }

    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    const curZoom = zoomStateRef.current.zoom;

    if (dragRef.current) {
      const moved = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
      if (moved > 5 && Math.abs(curZoom - 1) > 0.005) {
        dragRef.current.didDrag = true;
        setIsDragging(true);
        const dx = (e.clientX - dragRef.current.lastX) / Math.max(1, rect.width);
        const dy = (e.clientY - dragRef.current.lastY) / Math.max(1, rect.height);
        setPanFrac((prev) => clampPan(prev.x - dx / curZoom, prev.y - dy / curZoom, curZoom));
      }
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    }

    if (e.pointerType === 'mouse') {
      const pinHit = findNearestPinAtCanvasPoint(cx, cy);
      setHoveredPin(pinHit);
      const { canvasToTileX, canvasToTileY } = getViewportTransform();
      const tx = Math.floor(canvasToTileX(cx));
      const ty = Math.floor(canvasToTileY(cy));
      if (tx >= 0 && ty >= 0 && tx < viewCols && ty < viewRows) {
        setHoveredTile({ x: tx, y: ty });
      } else {
        setHoveredTile(null);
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
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cleanupEndedPointer(e);

    if (activePointersRef.current.size === 1 && hadMultiTouchRef.current) {
      const rem = Array.from(activePointersRef.current.values())[0];
      dragRef.current = {
        startX: rem.x,
        startY: rem.y,
        lastX: rem.x,
        lastY: rem.y,
        didDrag: true,
      };
      setIsDragging(false);
      return;
    }

    const wasDrag = dragRef.current?.didDrag ?? false;
    const wasMultiTouch = hadMultiTouchRef.current;
    dragRef.current = null;
    setIsDragging(false);
    if (activePointersRef.current.size === 0) {
      hadMultiTouchRef.current = false;
    }
    if (wasDrag || wasMultiTouch) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;

    const pinHit = findNearestPinAtCanvasPoint(cx, cy);
    if (pinHit) {
      setSelectedPinId(pinHit.id);
      setSelectedBiome(pinHit.biome);
      setTooltipDismissed(false);
      return;
    }

    const { canvasToTileX, canvasToTileY } = getViewportTransform();
    const tx = Math.floor(canvasToTileX(cx));
    const ty = Math.floor(canvasToTileY(cy));
    if (tx < 0 || ty < 0 || tx >= viewCols || ty >= viewRows) return;
    const fog = viewFogGrid[ty]?.[tx] ?? 0;
    const cell = viewMapGrid[ty]?.[tx];
    if (cell && fog > 0 && cell.tile !== 'water') {
      setSelectedPinId(null);
      setSelectedBiome(cell.biome);
      setTooltipDismissed(false);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cleanupEndedPointer(e);
    if (activePointersRef.current.size === 0) {
      hadMultiTouchRef.current = false;
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      const fracX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const fracY = (e.clientY - rect.top) / Math.max(1, rect.height);
      const { zoom: curZoom, panFrac: curPan } = zoomStateRef.current;
      const nextZoom = e.ctrlKey
        ? Math.max(
            MIN_ZOOM,
            Math.min(MAX_ZOOM, Math.round(curZoom * Math.exp(-e.deltaY * 0.01) * 100) / 100)
          )
        : Math.max(
            MIN_ZOOM,
            Math.min(MAX_ZOOM, Math.round((curZoom + (e.deltaY < 0 ? 0.35 : -0.35)) * 100) / 100)
          );
      if (nextZoom === curZoom) return;

      const viewSpanOld = 1 / curZoom;
      const worldHoverX = curPan.x + (fracX - 0.5) * viewSpanOld;
      const worldHoverY = curPan.y + (fracY - 0.5) * viewSpanOld;
      const viewSpanNew = 1 / nextZoom;
      setZoom(nextZoom);
      setPanFrac(
        clampPan(
          worldHoverX - (fracX - 0.5) * viewSpanNew,
          worldHoverY - (fracY - 0.5) * viewSpanNew,
          nextZoom
        )
      );
    };
    const onTouchMoveMulti = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };
    const onGesturePrevent = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    canvas.addEventListener('touchmove', onTouchMoveMulti, { passive: false });
    canvas.addEventListener('gesturestart', onGesturePrevent, { passive: false });
    canvas.addEventListener('gesturechange', onGesturePrevent, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onNativeWheel);
      canvas.removeEventListener('touchmove', onTouchMoveMulti);
      canvas.removeEventListener('gesturestart', onGesturePrevent);
      canvas.removeEventListener('gesturechange', onGesturePrevent);
    };
  }, []);

  const hoveredInfo = useMemo(() => {
    if (hoveredPin) {
      return {
        title: `${hoveredPin.title} (${hoveredPin.x}, ${hoveredPin.y})`,
        sub: hoveredPin.subtitle,
      };
    }
    if (!hoveredTile) return null;
    const port = getPortAt(hoveredTile.x, hoveredTile.y, viewPorts);
    const fog = viewFogGrid[hoveredTile.y]?.[hoveredTile.x] ?? 0;
    const cell = viewMapGrid[hoveredTile.y]?.[hoveredTile.x];
    if (!cell) return null;
    if (port) {
      return {
        title: `${port.name} · ${port.countryLabel} (${port.x}, ${port.y})`,
        sub: `Coastal Harbor · ${port.seaLabel}`,
      };
    }
    if (fog === 0) {
      return {
        title: `Uncharted Territory (${hoveredTile.x}, ${hoveredTile.y})`,
        sub: 'Reveal Fog-of-War by exploring nearby or awakening regional obelisks.',
      };
    }
    const townHere = !isViewingGreece ? getSafeTownAt(hoveredTile.x, hoveredTile.y, 'world') : undefined;
    if (townHere && (fog > 0 || normalizedDiscoveredTownSet.has(townHere.id) || townHere.id === 'town_londinium')) {
      return {
        title: `${townHere.name} (${townHere.centerX}, ${townHere.centerY})`,
        sub: `${townHere.subtitle} · Click to inspect or Waystone teleport`,
      };
    }
    const greeceIsland = isViewingGreece
      ? getGreeceIslandAt(hoveredTile.x, hoveredTile.y)
      : null;
    return {
      title: greeceIsland
        ? `${greeceIsland.name} (Tier ${greeceIsland.tier}) · (${hoveredTile.x}, ${hoveredTile.y})`
        : `${BIOMES[cell.biome].countryLabel} · ${cell.tile.replace('_', ' ')} (${hoveredTile.x}, ${hoveredTile.y})`,
      sub: greeceIsland ? greeceIsland.subtitle : BIOMES[cell.biome].civilization,
    };
  }, [hoveredPin, hoveredTile, viewFogGrid, viewMapGrid, viewPorts, isViewingGreece, discoveredTownIds]);

  const cartographyCard = useMemo(() => {
    type TooltipRowIcon = 'boss' | 'landmark' | 'quest' | 'waypoint' | 'port' | 'town';
    interface TooltipCardData {
      title: string;
      subheader: string;
      flavor: string;
      rows: Array<{ icon: TooltipRowIcon; label: string }>;
    }

    if (selectedOuterRealmId) {
      const realm = OUTER_REALM_MAP[selectedOuterRealmId];
      const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
      const sealBroken = brokenSealsSet.has(realm.immortalId);
      const standardBested = defeatedStandardRealms.includes(realm.id);
      return {
        title: realm.name,
        subheader: `CELESTIAL REALM · ${imm.title.toUpperCase()}`,
        flavor: realm.subtitle,
        rows: [
          {
            icon: 'boss',
            label: `${imm.name} · ${standardBested ? 'Standard Bested' : 'Throne Encounter Ready'}`,
          },
          {
            icon: 'waypoint',
            label: `Earth Anchor (${realm.anchorX}, ${realm.anchorY}) · ${sealBroken ? 'Seal Shattered' : 'Outer Seal Intact'}`,
          },
        ],
      } satisfies TooltipCardData;
    }

    const focusPin = hoveredPin ?? selectedPin;
    if (focusPin) {
      const b = BIOMES[focusPin.biome];
      const pinIcon: TooltipRowIcon =
        focusPin.kind === 'boss' || focusPin.kind === 'event'
          ? 'boss'
          : focusPin.kind === 'port'
            ? 'port'
            : focusPin.kind === 'town'
              ? 'town'
              : focusPin.kind === 'npc' || focusPin.kind === 'shop'
                ? 'quest'
                : focusPin.kind === 'obelisk' || focusPin.kind === 'portal'
                  ? 'waypoint'
                  : 'landmark';
      return {
        title: focusPin.title,
        subheader: `${b ? b.tierRange.toUpperCase() : 'WAYPOINT'} · (${focusPin.x}, ${focusPin.y})`,
        flavor: focusPin.subtitle,
        rows: [
          {
            icon: pinIcon,
            label: b ? `${b.countryLabel} · ${b.name}` : 'Cartographic Node',
          },
          ...(b?.landmarks?.[0]
            ? [{ icon: 'landmark' as const, label: b.landmarks[0] }]
            : []),
          ...(b?.deities?.[0]
            ? [{ icon: 'quest' as const, label: `Pantheon: ${b.deities.slice(0, 2).join(', ')}` }]
            : []),
        ],
      } satisfies TooltipCardData;
    }

    if (hoveredTile) {
      const port = getPortAt(hoveredTile.x, hoveredTile.y, viewPorts);
      const fog = viewFogGrid[hoveredTile.y]?.[hoveredTile.x] ?? 0;
      const cell = viewMapGrid[hoveredTile.y]?.[hoveredTile.x];
      if (port) {
        const pb = BIOMES[port.biome];
        return {
          title: port.name,
          subheader: `${pb ? pb.tierRange.toUpperCase() : 'HARBOR'} · (${port.x}, ${port.y})`,
          flavor: `${port.countryLabel} · ${port.seaLabel}`,
          rows: [
            { icon: 'port', label: 'Maritime Waypoint & Harbor Mooring' },
            ...(pb?.landmarks?.[0] ? [{ icon: 'landmark' as const, label: pb.landmarks[0] }] : []),
          ],
        } satisfies TooltipCardData;
      }
      if (cell && fog === 0) {
        return {
          title: 'UNCHARTED EXPANSE',
          subheader: `SURVEY COORDS (${hoveredTile.x}, ${hoveredTile.y})`,
          flavor: 'Shrouded by fog-of-war until scouted or revealed by a regional obelisk.',
          rows: [
            { icon: 'waypoint', label: 'Awaken a nearby Waystone or Obelisk to chart' },
          ],
        } satisfies TooltipCardData;
      }
      if (cell) {
        const greeceIsland = isViewingGreece
          ? getGreeceIslandAt(hoveredTile.x, hoveredTile.y)
          : null;
        if (greeceIsland) {
          return {
            title: greeceIsland.name,
            subheader: `MYTHIC TIER ${greeceIsland.tier} · (${hoveredTile.x}, ${hoveredTile.y})`,
            flavor: greeceIsland.subtitle,
            rows: [
              { icon: 'landmark', label: `Aegean Rift Sanctuary · Tier ${greeceIsland.tier}` },
            ],
          } satisfies TooltipCardData;
        }
        const townHere = !isViewingGreece ? getSafeTownAt(hoveredTile.x, hoveredTile.y, 'world') : undefined;
        if (townHere && (fog > 0 || normalizedDiscoveredTownSet.has(townHere.id) || townHere.id === 'town_londinium')) {
          return {
            title: townHere.name,
            subheader: `SANCTUARY HUB · (${townHere.centerX}, ${townHere.centerY})`,
            flavor: townHere.subtitle,
            rows: [
              { icon: 'town', label: 'Fast-Travel Waystone & Town Haven' },
              { icon: 'quest', label: 'Outfitter, Blacksmith & Local Envoys' },
            ],
          } satisfies TooltipCardData;
        }
        const b = BIOMES[cell.biome];
        return {
          title: `${b.countryLabel} · ${b.name}`,
          subheader: `${b.tierRange.toUpperCase()} · ${cell.tile.replace('_', ' ').toUpperCase()}`,
          flavor: b.civilization,
          rows: [
            ...(b.landmarks.slice(0, 2).map((lm) => ({ icon: 'landmark' as const, label: lm }))),
            { icon: 'quest', label: `Pantheon: ${b.deities.slice(0, 2).join(', ')}` },
          ],
        } satisfies TooltipCardData;
      }
    }

    const activeBiome = BIOMES[selectedBiome];
    const activePort = getBiomePort(selectedBiome);
    const activeStat = explorationStats.perBiome[selectedBiome];
    const activePct = Math.round((activeStat.seen / Math.max(1, activeStat.total)) * 100);
    return {
      title: `${activeBiome.countryLabel} — ${activeBiome.name}`,
      subheader: `${activeBiome.tierRange.toUpperCase()} · ${selectedBiome === 'ancient_greece' ? 'RIFT DOMAIN' : `${activePct}% CHARTED`}`,
      flavor: activeBiome.civilization,
      rows: [
        { icon: 'port', label: `${activePort.name} (${activePort.x}, ${activePort.y})` },
        ...(activeBiome.landmarks.slice(0, 2).map((lm) => ({ icon: 'landmark' as const, label: lm }))),
      ],
    } satisfies TooltipCardData;
  }, [
    selectedOuterRealmId,
    brokenSealsSet,
    defeatedStandardRealms,
    hoveredPin,
    selectedPin,
    hoveredTile,
    viewPorts,
    viewFogGrid,
    viewMapGrid,
    isViewingGreece,
    discoveredTownIds,
    selectedBiome,
    explorationStats,
  ]);

  const activeWorldEvents = useMemo(
    () => entities.filter((ent) => !ent.defeated && ent.isWorldEvent),
    [entities]
  );

  const unlockedTowns = useMemo(
    () =>
      SAFE_TOWNS.filter((t) => {
        const revealedOnWorld = (worldFogGrid?.[t.centerY]?.[t.centerX] ?? fogGrid[t.centerY]?.[t.centerX] ?? 0) > 0;
        return t.id === 'town_londinium' || normalizedDiscoveredTownSet.has(t.id) || revealedOnWorld;
      }),
    [worldFogGrid, fogGrid, normalizedDiscoveredTownSet]
  );

  const canSailFromHere = Boolean(currentPort);
  const isAtSelectedDestination = currentPort
    ? selectedBiome === currentPort.biome
    : selectedBiome === currentTileBiome;

  return (
    <div className="space-y-4 sm:space-y-5 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]">
      {/* Section Header & Primary Harbor Sail Action */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8C7042]/45 pb-3.5">
        <div className="max-w-2xl space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#B89758] font-semibold tabular-nums">
              Cartography · {explorationStats.totalPct}% Charted ({explorationStats.totalSeen}/{explorationStats.totalTiles} Land Tiles) · Act {Math.min(16, unlockedAct)}/16
            </p>
            {newGamePlusCycle > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-950/75 border border-amber-400/60 text-[10px] font-mono font-bold text-amber-200 tabular-nums">
                NG+ Cycle {newGamePlusCycle}
              </span>
            )}
            {paleRidersHarvestQuest?.hellUnsealed && !paleRidersHarvestQuest?.beelzebubSlain && (
              <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-400/60 text-[10px] font-mono font-bold text-rose-200">
                Hell Unsealed · Uluru Rift
              </span>
            )}
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-[0.06em] text-[#E6D1A5] text-balance">
            World Cartography Atlas
          </h2>
        </div>

        {canSailFromHere ? (
          <button
            type="button"
            disabled={isAtSelectedDestination}
            onClick={() => onSailToBiomePort(selectedBiome)}
            className={`min-h-[42px] px-4 py-2 rounded-md text-xs sm:text-sm font-semibold text-center leading-tight flex items-center gap-2 transition-colors border whitespace-nowrap cursor-pointer ${
              isAtSelectedDestination
                ? 'bg-[#171A21] border-[#8C7042]/30 text-[#7E7668] cursor-not-allowed'
                : !selectedGate.allowed
                  ? 'bg-[#171920] border-[#8C7042]/45 text-[#9C9282] hover:border-[#C5A059]/70 hover:text-[#E6D1A5]'
                  : 'bg-[#1B2A30] hover:bg-[#233942] border-[#6BA6B8]/70 text-[#DDF3F8]'
            }`}
          >
            {!selectedGate.allowed && !isAtSelectedDestination ? (
              <PixelLockPadlockIcon className="w-4 h-4 shrink-0" />
            ) : (
              <PixelGalleonShipIcon className="w-4 h-4 shrink-0" />
            )}
            {isAtSelectedDestination
              ? `Docked at ${currentPort?.name ?? selectedPort.name}`
              : !selectedGate.allowed
                ? `Helm Locked · Waters T${selectedGate.requiredMinTier}+`
                : `Set Sail to ${selectedPort.countryLabel}`}
          </button>
        ) : (
          <div className="px-3 py-2 rounded-md bg-[#12151B] border border-[#8C7042]/45 text-xs text-[#A39988] flex items-center gap-2">
            <PixelPortAnchorIcon className="w-4 h-4 shrink-0" />
            <span>
              Nearest Harbor: <strong className="text-[#E6D1A5]">{localPort.name}</strong> ({localPort.x}, {localPort.y})
            </span>
          </div>
        )}
      </div>

      {/* Live Celestial Events Banner (only when active) */}
      {activeWorldEvents.length > 0 && (
        <div className="bg-[#170F12] border border-[#8C3B3B]/60 rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono font-bold text-[#D98A82] uppercase tracking-[0.12em]">
            Active World Omens ({activeWorldEvents.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {activeWorldEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  setViewedMap('world');
                  setSelectedBiome(ev.biome);
                  setSelectedPinId(`event:${ev.id}`);
                  setTooltipDismissed(false);
                  focusMapCoord(ev.x, ev.y, 2.6);
                }}
                className="px-2.5 py-1 rounded-sm bg-[#100A0C] hover:bg-[#241318] border border-[#9E4747]/55 text-xs text-[#E6D1A5] font-medium flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>{ev.name}</span>
                <span className="font-mono text-[11px] text-[#D98A82] tabular-nums">
                  ({ev.x}, {ev.y})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN INTERACTIVE MAP + COMPACT REGION / WAYSTONE SIDEBAR */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-5 items-start">
        <div className="bg-[#101217] border-2 border-[#07080B] ring-1 ring-[#8C7042]/65 rounded-lg p-3 sm:p-3.5 space-y-3 shadow-[0_14px_34px_rgba(0,0,0,0.6)]">
          {/* Interactive Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {greeceMapGrid && (
                <div className="inline-flex rounded-md border border-[#8C7042]/45 bg-[#151820] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedMap('world');
                      setSelectedPinId(null);
                      setHoveredTile(null);
                      setTooltipDismissed(false);
                      setZoom(1);
                      setPanFrac({ x: 0.5, y: 0.5 });
                    }}
                    className={`px-2.5 py-1 rounded-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      !isViewingGreece
                        ? 'bg-[#8C7042] text-[#0D0E12]'
                        : 'text-[#9E9585] hover:text-[#E6D1A5]'
                    }`}
                  >
                    Earth World
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewedMap('ancient_greece');
                      setSelectedBiome('ancient_greece');
                      setSelectedPinId(null);
                      setHoveredTile(null);
                      setTooltipDismissed(false);
                      setZoom(1);
                      setPanFrac({ x: 0.5, y: 0.5 });
                    }}
                    className={`px-2.5 py-1 rounded-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isViewingGreece
                        ? 'bg-[#2B6E75] text-[#F2F6F7]'
                        : 'text-[#9E9585] hover:text-[#E6D1A5]'
                    }`}
                  >
                    Atlantis
                  </button>
                </div>
              )}

              <div className="inline-flex items-center rounded-md border border-[#8C7042]/45 bg-[#151820] text-xs font-mono">
                <button
                  type="button"
                  onClick={() => {
                    const step = zoom <= 1.05 ? 0.25 : 0.4;
                    const nextZ = Math.max(MIN_ZOOM, Math.round((zoom - step) * 100) / 100);
                    setZoom(nextZ);
                    setPanFrac((p) => clampPan(p.x, p.y, nextZ));
                  }}
                  disabled={zoom <= MIN_ZOOM}
                  className="px-2.5 py-1 text-[#C8BEAE] hover:text-[#E6D1A5] disabled:opacity-35 cursor-pointer"
                  aria-label="Zoom out map"
                >
                  −
                </button>
                <span className="px-2 py-1 text-[#E6D1A5] tabular-nums border-x border-[#8C7042]/30">
                  {zoom.toFixed(2)}×
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const step = zoom < 1.0 ? 0.25 : 0.45;
                    const nextZ = Math.min(MAX_ZOOM, Math.round((zoom + step) * 100) / 100);
                    setZoom(nextZ);
                    setPanFrac((p) => clampPan(p.x, p.y, nextZ));
                  }}
                  disabled={zoom >= MAX_ZOOM}
                  className="px-2.5 py-1 text-[#C8BEAE] hover:text-[#E6D1A5] disabled:opacity-35 cursor-pointer"
                  aria-label="Zoom in map"
                >
                  +
                </button>
              </div>

              {!isViewingGreece && (
                <button
                  type="button"
                  onClick={() => {
                    if (zoom < 0.92) {
                      setZoom(1);
                      setPanFrac({ x: 0.5, y: 0.5 });
                      setSelectedOuterRealmId(null);
                    } else {
                      setZoom(0.48);
                      setPanFrac({ x: 0.5, y: 0.5 });
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    zoom < 0.92
                      ? 'border-[#C5A059]/80 bg-[#251E15] text-[#F1DFBA]'
                      : 'border-[#8C7042]/45 bg-[#151820] hover:bg-[#1E222B] hover:border-[#C5A059]/60 text-[#D4C7B2]'
                  }`}
                >
                  {zoom < 0.92 ? 'Earth View (1.0×)' : `${OUTER_REALM_DEFS.length}-Realm Ring (0.48×)`}
                </button>
              )}

              {onOpenSoulReliquary && (
                <button
                  type="button"
                  onClick={onOpenSoulReliquary}
                  className="px-2.5 py-1 rounded-md border border-teal-400/60 bg-[#0D1E22] hover:bg-[#132C32] text-teal-200 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors tabular-nums"
                >
                  Pale Lantern ({soulReliquary?.harvestedSouls.length ?? 0}/15 Souls)
                </button>
              )}

              {onTravelToThingvellir && (
                <button
                  type="button"
                  disabled={heroLevel < ASCENSION_UNLOCK_LEVEL}
                  onClick={() => {
                    if (heroLevel >= ASCENSION_UNLOCK_LEVEL) onTravelToThingvellir();
                  }}
                  title={
                    heroLevel >= ASCENSION_UNLOCK_LEVEL
                      ? 'Travel to Thingvellir & The Geyser Forge (Iceland Sanctuary)'
                      : `Automatically unlocks on the World Map at Level ${ASCENSION_UNLOCK_LEVEL}`
                  }
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    heroLevel >= ASCENSION_UNLOCK_LEVEL
                      ? 'border-emerald-400/65 bg-[#0F241D] hover:bg-[#15332A] text-emerald-200 cursor-pointer'
                      : 'border-white/10 bg-[#14161B] text-[#7D7568] opacity-75 cursor-not-allowed'
                  }`}
                >
                  {heroLevel >= ASCENSION_UNLOCK_LEVEL
                    ? '★ Iceland Sanctuary (Thingvellir)'
                    : `🔒 Iceland Sanctuary (Lv.${ASCENSION_UNLOCK_LEVEL})`}
                </button>
              )}

              {onOpenRealmShrines && (
                <button
                  type="button"
                  onClick={onOpenRealmShrines}
                  className="px-2.5 py-1 rounded-md border border-[#5B7A62]/65 bg-[#141D18] hover:bg-[#1B2821] text-[#C5DBC9] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Realm Shrines ({claimedRealmBlessings.length}/{ALL_THRONE_REALM_IDS.length})
                </button>
              )}

              {onEnterIcelandRealm && (() => {
                const standardCount = countDefeatedStandardRealms(defeatedStandardRealms);
                const icelandReady =
                  icelandRealmRoomUnlocked ||
                  isDevRealmsUnlocked ||
                  hasDefeatedAllStandardRealms(defeatedStandardRealms);
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (icelandReady) onEnterIcelandRealm();
                    }}
                    disabled={!icelandReady}
                    title={
                      icelandReady
                        ? 'Enter Iceland · Glacial Caldera Throne Room to challenge Thor for Mjölnir'
                        : `Best all ${STANDARD_THRONE_REALM_IDS.length} Standard Realm Bosses (${standardCount}/${STANDARD_THRONE_REALM_IDS.length}) to unlock the Iceland Realm Room`
                    }
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      icelandReady
                        ? 'border-[#7FB4D4]/75 bg-[#15202B] hover:bg-[#1D2D3D] text-[#D8ECF8] cursor-pointer'
                        : 'border-[#8C7042]/25 bg-[#14161B] text-[#7D7568] opacity-75 cursor-not-allowed'
                    }`}
                  >
                    {icelandReady
                      ? '⚡ Iceland Realm Room (Thor)'
                      : `🔒 Iceland Realm (${standardCount}/${STANDARD_THRONE_REALM_IDS.length})`}
                  </button>
                );
              })()}

              {isViewingGreece && onChallengeImmortal && (
                <button
                  type="button"
                  onClick={() => onChallengeImmortal('immortal_poseidon')}
                  className="px-2.5 py-1 rounded-md border border-[#5B8E94]/70 bg-[#142224] hover:bg-[#1C3033] text-[#CBE6E8] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Atlantis Throne (Poseidon)
                </button>
              )}

              {viewedMap === activeMapId && (
                <button
                  type="button"
                  onClick={() => focusMapCoord(viewHeroPos.x, viewHeroPos.y, Math.max(2.2, zoom))}
                  className="px-2.5 py-1 rounded-md border border-[#C5A059]/55 bg-[#211B13] hover:bg-[#2C2418] text-[11px] font-medium text-[#E6D1A5] whitespace-nowrap cursor-pointer"
                >
                  Center Hero ({viewHeroPos.x}, {viewHeroPos.y})
                </button>
              )}

              {Math.abs(zoom - 1) > 0.02 && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPanFrac({ x: 0.5, y: 0.5 });
                  }}
                  className="px-2.5 py-1 rounded-md border border-[#8C7042]/40 bg-[#151820] hover:bg-[#1E222C] text-[11px] text-[#C8BEAE] whitespace-nowrap cursor-pointer"
                >
                  Reset View
                </button>
              )}
            </div>

            <span className="text-[11px] font-mono text-[#968D7E] flex items-center gap-1.5">
              <PixelEyeSightIcon className="w-3.5 h-3.5 shrink-0" />
              Scroll / Pinch (&lt;1× Realms) · Drag · Inspect Pins
            </span>
          </div>

          {/* Layer Filter Buttons */}
          <div className="flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filterLayer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterLayer(opt.id)}
                  className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#282117] border-[#C5A059] text-[#F1DFBA]'
                      : 'bg-[#151820] border-[#8C7042]/30 text-[#9B9283] hover:text-[#E6D1A5] hover:border-[#8C7042]/65'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Forged Iron & Aged Brass Cartographic Frame */}
          <div className="relative w-full overflow-hidden rounded-md bg-[#06080C] border-[3px] border-[#1A1D24] ring-1 ring-[#8C7042]/75 shadow-[inset_0_0_26px_rgba(0,0,0,0.9)]">
            {/* Corner Forged Brass & Iron Rivets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 z-20 w-2 h-2 rounded-full bg-[#6E5631] border border-[#07080B] shadow-inner" />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-2 h-2 rounded-full bg-[#6E5631] border border-[#07080B] shadow-inner" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 z-20 w-2 h-2 rounded-full bg-[#6E5631] border border-[#07080B] shadow-inner" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 w-2 h-2 rounded-full bg-[#6E5631] border border-[#07080B] shadow-inner" />

            {/* Weathered Parchment Left Cartouche Plaque */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 hidden sm:flex flex-col bg-[#161411]/90 border border-[#8C7042]/70 ring-1 ring-[#07080B] rounded-sm px-2.5 py-1.5 shadow-md">
              <span className="font-display text-[10px] uppercase tracking-[0.14em] text-[#D8C194] leading-tight">
                {isViewingGreece ? 'Aegean Rift' : 'Pangaea Chart'}
              </span>
              <span className="font-mono text-[10px] text-[#9E9484] tabular-nums leading-tight mt-0.5">
                {explorationStats.totalPct}% Revealed
              </span>
            </div>

            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onPointerLeave={() => {
                setHoveredTile(null);
                setHoveredPin(null);
              }}
              style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}`, touchAction: 'none' }}
              className={`w-full block select-none ${
                hoveredPin
                  ? 'cursor-pointer'
                  : Math.abs(zoom - 1) > 0.01
                    ? isDragging
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : 'cursor-crosshair'
              }`}
            />

            {!isViewingGreece && zoom < 0.92 && (() => {
              const { tileToCanvasX, tileToCanvasY } = getViewportTransform();
              return (
                <div className="pointer-events-none absolute inset-0">
                  {OUTER_REALM_DEFS.map((realm) => {
                    const { rx, ry } = getOuterRealmRingTileCoords(realm);
                    const cx = tileToCanvasX(rx);
                    const cy = tileToCanvasY(ry);
                    const leftPct = (cx / CANVAS_W) * 100;
                    const topPct = (cy / CANVAS_H) * 100;
                    const isAttuned =
                      isDevRealmsUnlocked ||
                      attunedRealmsSet.has(realm.id) ||
                      defeatedStandardRealms.includes(realm.id);
                    const sealBroken = brokenSealsSet.has(realm.immortalId);
                    const standardBested = defeatedStandardRealms.includes(realm.id);
                    const isLocked = !isAttuned;
                    const isSelected = selectedOuterRealmId === realm.id;
                    const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
                    const localPb = getLocalRealmPersonalBest(realm.id);
                    const bestPushDmg = Math.max(
                      outerRealmProgress?.bestDamageByImmortal[realm.immortalId] ?? 0,
                      localPb?.maxDamage ?? 0
                    );
                    const tooltipText = `${realm.name} · ${imm.name} (${imm.title})${
                      !isAttuned
                        ? ' · Unattuned (Visit World Portal to Unlock)'
                        : standardBested
                          ? ' · Standard Bested ✓'
                          : ' · Attuned (Ready)'
                    }${bestPushDmg > 0 ? ` · Push PB: ${formatNumber(bestPushDmg)}` : ''}`;

                    return (
                      <button
                        key={realm.id}
                        type="button"
                        title={tooltipText}
                        onClick={() => {
                          setSelectedOuterRealmId(realm.id);
                          setSelectedPinId(null);
                          setTooltipDismissed(false);
                          if (isAttuned && onEnterOuterRealm) {
                            onEnterOuterRealm(realm.id, 'overview');
                          } else {
                            focusMapCoord(realm.anchorX, realm.anchorY, 2.2);
                          }
                        }}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                        }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#090B10]/94 border-2 flex items-center justify-center transition-transform duration-200 group-hover:scale-110 overflow-hidden ${
                            isSelected ? 'ring-2 ring-[#E6D1A5] scale-110' : ''
                          } ${isLocked ? 'opacity-75 saturate-50' : 'opacity-100'}`}
                          style={{
                            borderColor: isSelected ? '#E6D1A5' : '#8C7042',
                            boxShadow: `0 0 12px ${realm.glowHex}66`,
                          }}
                        >
                          <RealmPortalThumbCanvas realmId={realm.id} size={44} />
                          {isLocked && (
                            <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 p-0.5 border border-white/15">
                              <PixelLockPadlockIcon className="w-2.5 h-2.5 text-slate-300" />
                            </span>
                          )}
                          {!isLocked && sealBroken && (
                            <span className="absolute top-0.5 right-0.5 text-[9px] leading-none font-bold text-[#E6D1A5] drop-shadow">
                              ★
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 px-1.5 py-[1px] rounded-sm bg-[#0A0C10]/95 border text-[8px] sm:text-[8.5px] font-mono font-semibold whitespace-nowrap leading-tight ${
                            sealBroken
                              ? 'border-[#C5A059]/80 text-[#E6D1A5]'
                              : isAttuned
                                ? 'border-[#8C7042]/55 text-[#D8CEBE]'
                                : 'border-white/15 text-[#9B9283]'
                          }`}
                        >
                          {realm.name} · {imm.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* Floating PoE2-Inspired Zone Tooltip Card (Desktop overlay; placed cleanly below frame on narrow mobile) */}
            {!tooltipDismissed && cartographyCard && (
              <div className="hidden sm:block pointer-events-auto sm:absolute sm:top-2.5 sm:right-2.5 z-20 sm:w-[272px] rounded-sm bg-[#101216]/94 border border-[#8C7042]/75 ring-1 ring-[#07080B] p-3 shadow-[0_12px_28px_rgba(0,0,0,0.78)] backdrop-blur-xs">
                <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#8C7042]/35">
                  <div className="min-w-0">
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[#E6D1A5] leading-snug break-words">
                      {cartographyCard.title}
                    </h3>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#9E9585] mt-0.5 tabular-nums">
                      {cartographyCard.subheader}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTooltipDismissed(true)}
                    aria-label="Close zone tooltip"
                    className="text-[#8E8577] hover:text-[#E6D1A5] text-xs leading-none px-1 py-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
                <p className="text-[11px] italic text-[#AEA493] leading-snug mt-2 break-words">
                  {cartographyCard.flavor}
                </p>
                {cartographyCard.rows.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5 pt-2 border-t border-white/10">
                    {cartographyCard.rows.map((row, idx) => (
                      <li key={`${row.icon}-${idx}`} className="flex items-start gap-2 text-[11px] text-[#D4CBB9] leading-snug">
                        <span className="mt-0.5 shrink-0">
                          <CartographyTooltipIcon kind={row.icon} />
                        </span>
                        <span className="break-words">{row.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Mobile Zone Cartography Tooltip Card (unclipped above inspector on narrow screens) */}
          {!tooltipDismissed && cartographyCard && (
            <div className="sm:hidden rounded-sm bg-[#101216]/95 border border-[#8C7042]/70 ring-1 ring-[#07080B] p-3 shadow-md">
              <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#8C7042]/35">
                <div className="min-w-0">
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[#E6D1A5] leading-snug break-words">
                    {cartographyCard.title}
                  </h3>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#9E9585] mt-0.5 tabular-nums">
                    {cartographyCard.subheader}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTooltipDismissed(true)}
                  aria-label="Close zone tooltip"
                  className="text-[#8E8577] hover:text-[#E6D1A5] text-sm leading-none px-1.5 py-0.5 cursor-pointer"
                >
                  ×
                </button>
              </div>
              <p className="text-[11px] italic text-[#AEA493] leading-snug mt-1.5 break-words">
                {cartographyCard.flavor}
              </p>
              {cartographyCard.rows.length > 0 && (
                <ul className="mt-2 space-y-1.5 pt-2 border-t border-white/10">
                  {cartographyCard.rows.map((row, idx) => (
                    <li key={`m-${row.icon}-${idx}`} className="flex items-start gap-2 text-[11px] text-[#D4CBB9] leading-snug">
                      <span className="mt-0.5 shrink-0">
                        <CartographyTooltipIcon kind={row.icon} />
                      </span>
                      <span className="break-words">{row.label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Selected Outer Ring Realm OR Selected Pin Inspector OR Live Hover Readout */}
          <div className="rounded-md bg-[#13161C] border border-[#8C7042]/40 p-3 flex flex-wrap items-center justify-between gap-3">
            {selectedOuterRealmId ? (() => {
              const realm = OUTER_REALM_MAP[selectedOuterRealmId];
              const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
              const isAttuned =
                isDevRealmsUnlocked ||
                attunedRealmsSet.has(realm.id) ||
                defeatedStandardRealms.includes(realm.id);
              const sealBroken = brokenSealsSet.has(realm.immortalId);
              const standardBested = defeatedStandardRealms.includes(realm.id);
              const shrineClaimed = claimedRealmBlessings.includes(realm.id);
              const localPb = getLocalRealmPersonalBest(realm.id);
              const bestPushDmg = Math.max(
                outerRealmProgress?.bestDamageByImmortal[realm.immortalId] ?? 0,
                localPb?.maxDamage ?? 0
              );
              return (
                <>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="rounded-full bg-[#090B10] border p-1 shrink-0"
                      style={{ borderColor: '#8C7042' }}
                    >
                      <RealmPortalThumbCanvas realmId={realm.id} size={46} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-xs font-bold uppercase tracking-[0.06em] leading-snug break-words text-[#E6D1A5]">
                        {realm.name} · {realm.subtitle}
                      </p>
                      <p className="text-xs text-[#C4BCB0] leading-snug break-words mt-0.5">
                        Realm Leader: <strong className="text-[#E6D1A5]">{imm.name}</strong> ({imm.title})
                        {bestPushDmg > 0 ? (
                          <>
                            {' · '}
                            <span className="text-[#94C9A9] font-mono">
                              Damage-Push PB: {formatNumber(bestPushDmg)}
                            </span>
                          </>
                        ) : null}
                        {' · '}
                        {!isAttuned
                          ? 'Portal Locked on Atlas · Step into its world portal to unlock'
                          : standardBested
                            ? `Standard Bested ✓${shrineClaimed ? ' · +5% Shrine Active' : ' · Shrine Ready to Claim'}${sealBroken ? ' · Seal Shattered' : ''}`
                            : 'Portal Attuned · Throne Room Open'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onEnterOuterRealm && (
                      <button
                        type="button"
                        disabled={!isAttuned}
                        onClick={() => {
                          if (isAttuned) onEnterOuterRealm(realm.id, 'overview');
                        }}
                        className={`min-h-[42px] px-3.5 py-1.5 rounded-sm border text-xs font-semibold ${
                          isAttuned
                            ? 'bg-[#292016] hover:bg-[#362A1C] border-[#C5A059]/75 text-[#F1DFBA] cursor-pointer'
                            : 'bg-[#14161B] border-white/10 text-[#7D7568] cursor-not-allowed'
                        }`}
                      >
                        {isAttuned ? 'Enter Throne Room' : 'Locked (Find in World)'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOuterRealmId(null);
                        focusMapCoord(realm.anchorX, realm.anchorY, 2.4);
                      }}
                      className="px-3 py-1.5 rounded-sm bg-[#1A1D24] hover:bg-[#232730] border border-[#8C7042]/45 text-xs font-medium text-[#D8CEBE] cursor-pointer"
                    >
                      Locate Anchor ({realm.anchorX}, {realm.anchorY})
                    </button>
                  </div>
                </>
              );
            })() : selectedPin ? (
              <>
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[#E6D1A5] leading-snug break-words">
                    {selectedPin.title}{' '}
                    <span className="font-mono text-[#968D7E] font-normal tabular-nums normal-case">
                      ({selectedPin.x}, {selectedPin.y})
                    </span>
                  </p>
                  <p className="text-xs text-[#C4BCB0] leading-snug break-words mt-0.5">
                    {selectedPin.subtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedPin.realmId && onEnterOuterRealm && (
                    <button
                      type="button"
                      disabled={selectedPin.isLocked}
                      onClick={() => onEnterOuterRealm(selectedPin.realmId!, 'anchor')}
                      className={`px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer ${
                        selectedPin.isLocked
                          ? 'bg-[#14161B] border-white/10 text-[#7D7568] cursor-not-allowed'
                          : 'bg-[#292016] hover:bg-[#362A1C] border-[#C5A059]/75 text-[#F1DFBA]'
                      }`}
                    >
                      {selectedPin.isLocked ? 'Locked (Find in World)' : 'Enter Realm'}
                    </button>
                  )}
                  {selectedPin.townId && onTeleportToTown && (
                    <button
                      type="button"
                      onClick={() => onTeleportToTown(selectedPin.townId!)}
                      className="px-3 py-1.5 rounded-sm bg-[#162722] hover:bg-[#1E352E] border border-[#5D9B84]/70 text-xs font-semibold text-[#CBE8DC] flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
                      Teleport to Town
                    </button>
                  )}
                  {selectedPin.port && canSailFromHere && currentPort?.biome !== selectedPin.port.biome && (
                    <button
                      type="button"
                      onClick={() => onSailToBiomePort(selectedPin.port!.biome)}
                      className="px-3 py-1.5 rounded-sm bg-[#16252B] hover:bg-[#1E333B] border border-[#6BA6B8]/70 text-xs font-semibold text-[#D6EEF5] flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelGalleonShipIcon className="w-3.5 h-3.5 shrink-0" />
                      Sail Here
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => focusMapCoord(selectedPin.x, selectedPin.y, 2.8)}
                    className="px-3 py-1.5 rounded-sm bg-[#1A1D24] hover:bg-[#232730] border border-[#8C7042]/45 text-xs font-medium text-[#D8CEBE] cursor-pointer"
                  >
                    Zoom to Pin
                  </button>
                </div>
              </>
            ) : hoveredInfo ? (
              <div className="min-w-0">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.06em] text-[#E6D1A5] leading-snug break-words">
                  {hoveredInfo.title}
                </p>
                <p className="text-xs text-[#9E9585] leading-snug break-words">{hoveredInfo.sub}</p>
              </div>
            ) : (
              <p className="text-xs text-[#968D7E]">
                {zoom < 0.92
                  ? `Celestial Realm Ring Active (${brokenOuterSealsCount}/${OUTER_REALM_DEFS.length - 1} Outer Seals Broken). Click an Attuned Portal to fast-travel or an Unattuned Portal to locate its Earth anchor.`
                  : `Zoom out past 1.0× to view the ${OUTER_REALM_DEFS.length}-Realm Celestial Ring, or tap medallions to inspect routes and destinations.`}
              </p>
            )}
          </div>
        </div>

        {/* Interactive Sidebar: Regions OR Fast-Travel Waystones */}
        <div className="bg-[#12151B] border-2 border-[#07080B] ring-1 ring-[#8C7042]/55 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#8C7042]/35 pb-2.5">
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.07em] text-[#E6D1A5]">
              {isViewingGreece ? 'Mythic Islands' : sideTab === 'regions' ? 'World Regions' : 'Unlocked Towns'}
            </h3>
            {!isViewingGreece && onTeleportToTown && (
              <div className="inline-flex rounded-sm border border-[#8C7042]/40 bg-[#0C0E12] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSideTab('regions')}
                  className={`px-2 py-1 rounded-sm font-medium cursor-pointer ${
                    sideTab === 'regions' ? 'bg-[#282117] text-[#E6D1A5]' : 'text-[#8F8678] hover:text-[#E6D1A5]'
                  }`}
                >
                  Regions
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab('fast_travel')}
                  className={`px-2 py-1 rounded-sm font-medium cursor-pointer ${
                    sideTab === 'fast_travel'
                      ? 'bg-[#172822] text-[#A8D5C2]'
                      : 'text-[#8F8678] hover:text-[#E6D1A5]'
                  }`}
                >
                  Waystones ({unlockedTowns.length})
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2 max-h-[455px] overflow-y-auto pr-1">
            {isViewingGreece ? (
              ANCIENT_GREECE_ISLANDS.map((isl) => {
                const locked = heroTier < isl.tier;
                return (
                  <button
                    key={isl.id}
                    type="button"
                    onClick={() => {
                      setSelectedPinId(null);
                      setTooltipDismissed(false);
                      focusMapCoord(isl.center.x, isl.center.y, 2.4);
                    }}
                    className={`w-full text-left rounded-md p-2.5 border transition-colors space-y-1 cursor-pointer ${
                      locked
                        ? 'bg-[#0C0E13] border-white/10 opacity-65 hover:opacity-85'
                        : 'bg-[#11191E] border-[#5B8E94]/45 hover:border-[#7AB8BF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-xs font-bold uppercase tracking-[0.04em] text-[#E6D1A5] flex items-center gap-1.5 min-w-0">
                        {locked && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />}
                        <span className="break-words">{isl.name}</span>
                      </p>
                      <span className="font-mono text-[11px] font-bold text-[#7AB8BF] tabular-nums shrink-0">
                        T{isl.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9E9585] leading-snug break-words">
                      {isl.subtitle} · ({isl.center.x}, {isl.center.y})
                    </p>
                  </button>
                );
              })
            ) : sideTab === 'fast_travel' && onTeleportToTown ? (
              unlockedTowns.map((t) => (
                <div
                  key={t.id}
                  className="rounded-md px-3 py-2.5 bg-[#111917] border border-[#5D9B84]/45 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBiome(t.biomeId);
                      setSelectedPinId(`town:${t.id}`);
                      setTooltipDismissed(false);
                      focusMapCoord(t.centerX, t.centerY, 2.6);
                    }}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <p className="font-display text-xs font-bold uppercase tracking-[0.04em] text-[#E6D1A5] truncate">
                      {t.name}
                    </p>
                    <p className="text-[11px] text-[#9E9585] truncate tabular-nums">
                      {BIOMES[t.biomeId]?.countryLabel ?? t.subtitle} ({t.centerX}, {t.centerY})
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTeleportToTown(t.id)}
                    className="px-2.5 py-1 rounded-sm bg-[#182C25] hover:bg-[#213B32] border border-[#5D9B84]/65 text-[11px] font-semibold text-[#CBE8DC] shrink-0 cursor-pointer"
                  >
                    Teleport
                  </button>
                </div>
              ))
            ) : (
              (Object.keys(BIOMES) as BiomeId[]).map((id) => {
                const b = BIOMES[id];
                const port = getBiomePort(id);
                const stat = explorationStats.perBiome[id];
                const pct = Math.round((stat.seen / Math.max(1, stat.total)) * 100);
                const active = id === selectedBiome;
                const isHere = currentTileBiome === id;
                const gate = checkMaritimeTierGate(heroTier, id);

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedBiome(id);
                      setTooltipDismissed(false);
                      if (id === 'ancient_greece' && greeceMapGrid) {
                        setViewedMap('ancient_greece');
                        setZoom(1);
                        setPanFrac({ x: 0.5, y: 0.5 });
                      } else {
                        setViewedMap('world');
                        setSelectedPinId(`port:${port.id}`);
                        focusMapCoord(port.x, port.y, 1.8);
                      }
                    }}
                    className={`w-full text-left rounded-md p-2.5 border transition-colors space-y-1.5 cursor-pointer ${
                      !gate.allowed
                        ? active
                          ? 'bg-[#17191F] border-[#8C7042]/60 opacity-80 grayscale-[35%]'
                          : 'bg-[#0C0E13] border-white/10 opacity-55 grayscale-[50%] hover:opacity-75'
                        : active
                          ? 'bg-[#1F1B15] border-[#C5A059]'
                          : 'bg-[#0E1015] border-[#8C7042]/25 hover:bg-[#171920] hover:border-[#8C7042]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold uppercase tracking-[0.04em] text-[#E6D1A5] flex items-start gap-1.5 leading-snug">
                          {!gate.allowed && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                          <span className="break-words">
                            {b.countryLabel} {isHere ? '· Here' : ''}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#9E9585] leading-snug break-words">
                          {b.civilization}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#C5A059] block">
                          {id === 'ancient_greece' ? 'Rift' : `${pct}%`}
                        </span>
                        <span className="font-mono text-[10px] text-[#8A8274]">
                          {b.tierRange.split('(')[0].trim()}
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 bg-[#1B1E26] rounded-sm overflow-hidden border border-black/50">
                      <div
                        className="h-full transition-all duration-200"
                        style={{
                          width: `${id === 'ancient_greece' ? 100 : pct}%`,
                          backgroundColor: gate.allowed ? b.accentHex : '#4A515E',
                        }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Zone Narrative Dossier (Focused on Geography, Pantheon, History & Expedition Narrative) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#12151B] border-2 border-[#07080B] ring-1 ring-[#8C7042]/45 rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#8C7042]/35 pb-3.5">
            <div>
              <p className="text-xs text-[#9E9585]">
                {biome.civilization} · {biome.tierRange}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.06em] text-[#E6D1A5] mt-0.5">
                {biome.countryLabel} — {biome.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedPinId(`port:${selectedPort.id}`);
                setTooltipDismissed(false);
                focusMapCoord(selectedPort.x, selectedPort.y, 2.4);
              }}
              className="text-xs font-mono text-[#7BC2D6] hover:text-[#B4E0ED] flex items-center gap-1.5 cursor-pointer"
            >
              <PixelPortAnchorIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {selectedPort.name} ({selectedPort.x}, {selectedPort.y})
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C5A059]">Climate &amp; Geography</p>
              <p className="text-[#C8C0B4] leading-relaxed">{biome.climate}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C5A059]">Regional Pantheon</p>
              <p className="text-[#C8C0B4] leading-relaxed">{biome.deities.join(' · ')}</p>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[#8C7042]/25">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#E6D1A5] flex items-center gap-1.5">
              <PixelShieldAlertIcon className="w-4 h-4 shrink-0" /> Historical Collapse Element
            </p>
            <p className="text-sm text-[#C8C0B4] leading-relaxed">{biome.historicalCollapse}</p>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[#8C7042]/25">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#E6D1A5] flex items-center gap-1.5">
              <PixelCompassMapIcon className="w-4 h-4 shrink-0" /> Regional Expedition Questline
            </p>
            <p className="text-sm text-[#C8C0B4] leading-relaxed">{biome.overarchingQuest}</p>
          </div>
        </div>

        <div className="bg-[#12151B] border-2 border-[#07080B] ring-1 ring-[#8C7042]/45 rounded-lg p-5 sm:p-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C5A059] flex items-center gap-1.5">
            <PixelMapPinIcon className="w-3.5 h-3.5 shrink-0" /> Regional Landmarks
          </p>
          <ul className="space-y-2 text-sm text-[#C8C0B4]">
            {biome.landmarks.map((lm) => (
              <li key={lm} className="pb-2 border-b border-white/5 last:border-b-0 leading-snug">
                {lm}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
