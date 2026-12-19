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
import { SAFE_TOWNS, getSafeTownAt } from '../data/explorationGauntletData';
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
import { RoamingEntity } from '../types/game';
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
  heroTier: number;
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

const TILE_COLORS: Record<TileType, string> = {
  water: '#163D5C',
  road: '#8A7352',
  meadow: '#2F5E3D',
  stone_circle: '#6E7F91',
  tundra: '#52738C',
  prairie: '#4E6B37',
  reed: '#544F32',
  clay_ruin: '#B07F4A',
  jungle: '#224B36',
  ziggurat: '#5E7563',
  sun_temple: '#C97A2B',
  plateau: '#6B422C',
  stepwell: '#357FA8',
  mountain: '#2D4550',
  pagoda: '#A94139',
  sand: '#61463A',
  labyrinth: '#8F3933',
  red_outback: '#7D3B28',
  forum: '#CBD5E1',
  pine: '#2D6A4F',
  savanna: '#856936',
  cherry_grove: '#EC4899',
  obelisk: '#D4A24C',
  shrine: '#38BDF8',
  spell_shop: '#A855F7',
  port: '#D4A24C',
  portal: '#2DD4BF',
  town: '#F59E0B',
  building: '#78716C',
  dense_forest: '#143825',
  astral_spire: '#C084FC',
  colosseum: '#EAB308',
  gates_tartarus: '#DC2626',
  pale_bastion: '#94A3B8',
};

const FILTER_OPTIONS: { id: AtlasFilterLayer; label: string }[] = [
  { id: 'all', label: 'All Pins' },
  { id: 'towns', label: 'Towns' },
  { id: 'ports', label: 'Ports' },
  { id: 'quests', label: 'Quests & Shops' },
  { id: 'monuments', label: 'Obelisks & Shrines' },
  { id: 'bosses', label: 'Bosses & Events' },
];

export function WorldAtlasView({
  heroTier,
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

  const biome = BIOMES[selectedBiome];
  const selectedPort = getBiomePort(selectedBiome);
  const localPort = getBiomePort(currentTileBiome);
  const selectedGate = checkMaritimeTierGate(heroTier, selectedBiome);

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
      const gate = checkMaritimeTierGate(heroTier, port.biome);
      const fog = viewFogGrid[port.y]?.[port.x] ?? 0;
      list.push({
        id: `port:${port.id}`,
        kind: 'port',
        x: port.x,
        y: port.y,
        biome: port.biome,
        title: port.name,
        subtitle: `${port.countryLabel} Harbor · ${port.seaLabel}${
          !gate.allowed ? ` · Locked (Hero T${gate.requiredHeroTierToUnlock}+)` : fog === 0 ? ' · Uncharted' : ''
        }`,
        port,
        isLocked: !gate.allowed,
      });
    }

    if (!isViewingGreece) {
      for (const town of SAFE_TOWNS) {
        const fog = viewFogGrid[town.centerY]?.[town.centerX] ?? 0;
        const unlocked =
          town.id === 'town_londinium' || discoveredTownIds.includes(town.id) || fog > 0;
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
          const isAttuned = isDevRealmsUnlocked || attunedRealmsSet.has(matchedRealm.id);
          const sealBroken = brokenSealsSet.has(matchedRealm.immortalId);
          const pinnacleLocked = false;
          const tierLocked = false;
          const standardBested = defeatedStandardRealms.includes(matchedRealm.id);
          list.push({
            id: `node:${node.id}`,
            kind: 'portal',
            x: node.x,
            y: node.y,
            biome: node.biome,
            title: `${matchedRealm.name} Portal`,
            subtitle: standardBested
              ? `Realm Leader Bested · Throne Room Open${sealBroken ? ' · Seal Shattered' : ''}`
              : isAttuned
                ? `Throne Room Open · Standard Battle Ready (Damage-Push at Tier 10)`
                : 'Realm Portal Open · Visit Anchor or Enter Throne Room',
            realmId: matchedRealm.id,
            isLocked: tierLocked || pinnacleLocked,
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

    return list;
  }, [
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

  // Bake static offscreen terrain + coastline + fog canvas for crisp smooth pan/zoom
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const off = document.createElement('canvas');
    off.width = baseW;
    off.height = baseH;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#030508';
    ctx.fillRect(0, 0, baseW, baseH);

    for (let y = 0; y < viewRows; y++) {
      for (let x = 0; x < viewCols; x++) {
        const cell = viewMapGrid[y]?.[x];
        if (!cell) continue;
        const fog = viewFogGrid[y]?.[x] ?? 0;
        const px = x * ATLAS_TILE_PX;
        const py = y * ATLAS_TILE_PX;

        if (fog === 0) {
          ctx.fillStyle = '#04060A';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          if ((x + y) % 18 === 0) {
            ctx.fillStyle = '#0B111C';
            ctx.fillRect(px + 1, py + 1, 1, 1);
          }
          continue;
        }

        const isSelectedRegion = cell.biome === selectedBiome && cell.tile !== 'water';
        ctx.save();
        ctx.globalAlpha = fog === 2 ? 1 : 0.65;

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

          ctx.fillStyle = nearLand ? '#22658F' : midShelf ? '#194A70' : '#11304C';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
          if ((x * 7 + y * 13) % 11 === 0) {
            ctx.fillStyle = nearLand ? '#7DD3FC' : '#286694';
            ctx.fillRect(px, py + 1, 1, 1);
          }
          ctx.restore();
          continue;
        }

        const effectiveAtlasTile =
          heroTier < 10 &&
          (cell.tile === 'astral_spire' ||
            cell.tile === 'pale_bastion' ||
            cell.tile === 'gates_tartarus')
            ? 'meadow'
            : cell.tile;
        let baseColor = TILE_COLORS[effectiveAtlasTile] ?? BIOMES[cell.biome].groundHex;
        if (cell.tile === 'mountain' && !cell.walkable) {
          baseColor = '#5B7D8C';
        }
        ctx.fillStyle = baseColor;
        ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);

        if (cell.tile === 'road') {
          ctx.fillStyle = '#B89D74';
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
        } else if (cell.tile === 'mountain') {
          ctx.fillStyle = cell.walkable ? '#94A3B8' : '#E2E8F0';
          ctx.fillRect(px, py, 2, 1);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(px + 1, py + 1, 1, 1);
        } else if (cell.tile === 'plateau') {
          ctx.fillStyle = '#C48A5A';
          ctx.fillRect(px, py, 2, 1);
          ctx.fillStyle = '#3B2014';
          ctx.fillRect(px, py + 1, 2, 1);
        } else if (cell.tile === 'pine' || cell.tile === 'jungle') {
          ctx.fillStyle = cell.tile === 'jungle' ? '#14532D' : '#1B4332';
          ctx.fillRect(px, py, 2, 2);
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = cell.tile === 'jungle' ? '#4ADE80' : '#52B788';
            ctx.fillRect(px, py, 1, 1);
          }
        } else if (cell.tile === 'cherry_grove') {
          ctx.fillStyle = '#F9A8D4';
          ctx.fillRect(px, py, 1, 1);
        }

        if (isSelectedRegion) {
          ctx.fillStyle = `${BIOMES[cell.biome].accentHex}34`;
          ctx.fillRect(px, py, ATLAS_TILE_PX, ATLAS_TILE_PX);
        }

        if (viewMapGrid[y - 1]?.[x]?.tile === 'water') {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
          ctx.fillRect(px, py, ATLAS_TILE_PX, 1);
        }
        if (viewMapGrid[y + 1]?.[x]?.tile === 'water') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
          ctx.fillRect(px, py + ATLAS_TILE_PX - 1, ATLAS_TILE_PX, 1);
        }
        if (viewMapGrid[y]?.[x - 1]?.tile === 'water') {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
          ctx.fillRect(px, py, 1, ATLAS_TILE_PX);
        }
        if (viewMapGrid[y]?.[x + 1]?.tile === 'water') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.40)';
          ctx.fillRect(px + ATLAS_TILE_PX - 1, py, 1, ATLAS_TILE_PX);
        }
        ctx.restore();
      }
    }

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

  // Render crisp interactive overlay canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const baseOff = baseTerrainCanvasRef.current;
    if (!canvas || !baseOff) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { viewTileW, viewTileH, minTileX, minTileY, tileToCanvasX, tileToCanvasY } =
      getViewportTransform();

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#030508';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle cosmic backdrop gradient + Celestial Overview Ring when zoomed out past 1.0x
    if (!isViewingGreece && zoom < 1.0) {
      const bgGrad = ctx.createRadialGradient(
        tileToCanvasX(viewCols / 2),
        tileToCanvasY(viewRows / 2),
        60,
        tileToCanvasX(viewCols / 2),
        tileToCanvasY(viewRows / 2),
        CANVAS_W * 0.56
      );
      bgGrad.addColorStop(0, '#07111F');
      bgGrad.addColorStop(0.65, '#070918');
      bgGrad.addColorStop(1, '#020308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // Blit cropped / zoomed portion of base terrain map cleanly (supports both <1.0x overview and >=1.0x zoom)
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

    // World Earth border + glowing Celestial Circular Overview Ring (< 1.0x)
    if (!isViewingGreece && zoom < 1.0) {
      const ex = tileToCanvasX(0);
      const ey = tileToCanvasY(0);
      const ew = tileToCanvasX(viewCols) - ex;
      const eh = tileToCanvasY(viewRows) - ey;
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 162, 76, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ex, ey, ew, eh);

      const centerX = tileToCanvasX(viewCols / 2);
      const centerY = tileToCanvasY(viewRows / 2);
      const ringRx = Math.abs(tileToCanvasX(viewCols / 2 + OUTER_RING_RX_TILE) - centerX);
      const ringRy = Math.abs(tileToCanvasY(viewRows / 2 + OUTER_RING_RY_TILE) - centerY);

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Persistent Branching Ley-Line Arms from all 16 outer Portal Anchors (visible at ALL zoom levels)
    if (!isViewingGreece && (filterLayer === 'all' || filterLayer === 'ports')) {
      ctx.save();
      for (const realm of OUTER_REALM_DEFS) {
        const ax = tileToCanvasX(realm.anchorX + 0.5);
        const ay = tileToCanvasY(realm.anchorY + 0.5);
        const { rx, ry } = getOuterRealmRingTileCoords(realm);
        const bx = tileToCanvasX(rx);
        const by = tileToCanvasY(ry);

        const attuned = isDevRealmsUnlocked || attunedRealmsSet.has(realm.id);
        const alphaScale = attuned ? 0.85 : 0.56;

        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const ctrlX = mx + nx * (zoom < 1 ? 16 : 24);
        const ctrlY = my + ny * (zoom < 1 ? 16 : 24);

        const grad = ctx.createLinearGradient(ax, ay, bx, by);
        grad.addColorStop(0, realm.primaryHex);
        grad.addColorStop(0.55, realm.glowHex);
        grad.addColorStop(1, realm.secondaryHex);

        ctx.globalAlpha = alphaScale * 0.35;
        ctx.strokeStyle = realm.glowHex;
        ctx.lineWidth = zoom < 1 ? 4.2 : 5.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();

        ctx.globalAlpha = alphaScale;
        ctx.strokeStyle = grad;
        ctx.lineWidth = zoom < 1 ? 1.5 : 2.1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(ctrlX, ctrlY, bx, by);
        ctx.stroke();

        // Twin branching sub-tendrils near the physical Portal Anchor
        const fLen = Math.min(34, len * 0.22);
        const ux = dx / len;
        const uy = dy / len;
        ctx.globalAlpha = alphaScale * 0.65;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ax + ux * 4, ay + uy * 4);
        ctx.lineTo(ax + ux * fLen + nx * 11, ay + uy * fLen + ny * 11);
        ctx.moveTo(ax + ux * 6, ay + uy * 6);
        ctx.lineTo(ax + ux * (fLen * 0.88) - nx * 10, ay + uy * (fLen * 0.88) - ny * 10);
        ctx.stroke();

        // Anchor jewel glow on terrain
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = realm.primaryHex;
        ctx.beginPath();
        ctx.arc(ax, ay, zoom < 1 ? 2.6 : 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Maritime Sea-Lanes
    if (!isViewingGreece && (filterLayer === 'all' || filterLayer === 'ports')) {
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
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      for (const [aId, bId] of seaRoutes) {
        const a = getBiomePort(aId);
        const b = getBiomePort(bId);
        const allowed =
          checkMaritimeTierGate(heroTier, aId).allowed &&
          checkMaritimeTierGate(heroTier, bId).allowed;
        ctx.strokeStyle = allowed ? 'rgba(56, 189, 248, 0.36)' : 'rgba(100, 116, 139, 0.20)';
        const ax = tileToCanvasX(a.x + 0.5);
        const ay = tileToCanvasY(a.y + 0.5);
        const bx = tileToCanvasX(b.x + 0.5);
        const by = tileToCanvasY(b.y + 0.5);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 18, bx, by);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Roaming mobs inside line of sight (subtle red specks)
    if (viewedMap === activeMapId && filterLayer === 'all') {
      for (const ent of entities) {
        if (ent.defeated || ent.isBoss || ent.isWorldEvent) continue;
        if ((viewFogGrid[ent.y]?.[ent.x] ?? 0) < 2) continue;
        const ex = Math.round(tileToCanvasX(ent.x + 0.5));
        const ey = Math.round(tileToCanvasY(ent.y + 0.5));
        if (ex < -4 || ey < -4 || ex > CANVAS_W + 4 || ey > CANVAS_H + 4) continue;
        ctx.fillStyle = '#F87171';
        ctx.fillRect(ex - 1.5, ey - 1.5, 3, 3);
      }
    }

    // Draw interactive map pins
    const pinScale = Math.min(1.45, 0.95 + (zoom - 1) * 0.18);
    for (const pin of filteredPins) {
      const cx = Math.round(tileToCanvasX(pin.x + 0.5));
      const cy = Math.round(tileToCanvasY(pin.y + 0.5));
      if (cx < -20 || cy < -20 || cx > CANVAS_W + 20 || cy > CANVAS_H + 20) continue;

      const isSelected = pin.id === selectedPinId;
      const isHovered = hoveredPin?.id === pin.id;
      const fog = viewFogGrid[pin.y]?.[pin.x] ?? 0;

      if (isSelected || isHovered) {
        ctx.save();
        ctx.strokeStyle = isSelected ? '#FDE047' : 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 11 * pinScale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (pin.kind === 'port') {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        const s = Math.round(6 * pinScale);
        ctx.fillStyle = pin.isLocked ? '#334155' : fog > 0 ? '#06B6D4' : '#155E75';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = pin.isLocked ? '#94A3B8' : fog > 0 ? '#FEF08A' : '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (pin.kind === 'town') {
        const s = Math.round(5.5 * pinScale);
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - s - 1, cy - s - 1, s * 2 + 2, s * 2 + 2);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
        ctx.strokeStyle = '#6EE7B7';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
      } else if (pin.kind === 'portal') {
        const linkedRealm = pin.realmId ? OUTER_REALM_MAP[pin.realmId] : null;
        const isHell = pin.title.toLowerCase().includes('hell');
        const isPaleBastion = pin.title.toLowerCase().includes('pale bastion');
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        const s = Math.round((linkedRealm ? 6.2 : 5.5) * pinScale);
        ctx.fillStyle = linkedRealm
          ? pin.isLocked
            ? '#334155'
            : linkedRealm.primaryHex
          : isHell
            ? '#DC2626'
            : isPaleBastion
              ? pin.isLocked
                ? '#475569'
                : '#D4C878'
              : '#14B8A6';
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.strokeStyle = linkedRealm
          ? pin.isLocked
            ? '#94A3B8'
            : linkedRealm.secondaryHex
          : isHell
            ? '#FB923C'
            : isPaleBastion
              ? pin.isLocked
                ? '#94A3B8'
                : '#34D399'
              : '#FDE68A';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (pin.kind === 'boss') {
        const s = Math.round(5.5 * pinScale);
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - s - 1, cy - s - 1, s * 2 + 2, s * 2 + 2);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(cx - 2.5, cy - 2.5, 2, 2);
        ctx.fillRect(cx + 0.5, cy - 2.5, 2, 2);
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
      } else if (pin.kind === 'event') {
        const s = Math.round(7 * pinScale);
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - s - 1, cy - s - 1, s * 2 + 2, s * 2 + 2);
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(cx - 2, cy - s + 1, 4, s * 2 - 2);
        ctx.fillRect(cx - s + 1, cy - 2, s * 2 - 2, 4);
      } else if (pin.kind === 'obelisk') {
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - 4, cy - 6, 8, 12);
        ctx.fillStyle = pin.isActivated ? '#FBBF24' : '#94A3B8';
        ctx.fillRect(cx - 3, cy - 5, 6, 10);
        ctx.fillStyle = pin.isActivated ? '#38BDF8' : '#E2E8F0';
        ctx.fillRect(cx - 1.5, cy - 2, 3, 3);
      } else if (pin.kind === 'shrine') {
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - 4.5, cy - 4.5, 9, 9);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
      } else if (pin.kind === 'shop') {
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - 4.5, cy - 4.5, 9, 9);
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(cx - 2, cy - 3.5, 4, 2);
      } else {
        ctx.fillStyle = '#090C12';
        ctx.fillRect(cx - 4, cy - 4, 8, 8);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(cx - 1, cy - 1, 2, 2);
      }

      if (zoom >= 2.0 || isSelected || isHovered) {
        ctx.save();
        ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        const shortLabel = pin.title.split('—')[0].split('(')[0].trim().slice(0, 22);
        const tw = ctx.measureText(shortLabel).width + 6;
        ctx.fillStyle = 'rgba(7, 10, 16, 0.88)';
        ctx.fillRect(cx - tw / 2, cy - 19, tw, 11);
        ctx.strokeStyle = isSelected ? '#FDE047' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(cx - tw / 2, cy - 19, tw, 11);
        ctx.fillStyle = isSelected ? '#FEF08A' : '#F3F4F6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortLabel, cx, cy - 13.5);
        ctx.restore();
      }
    }

    // Crisp Brass Pixel Compass Rose in bottom-left
    const compX = 34;
    const compY = CANVAS_H - 34;
    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = '#090D14';
    ctx.fillRect(compX - 15, compY - 15, 30, 30);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(compX - 14, compY - 14, 28, 28);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(compX - 2, compY - 11, 4, 10);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(compX - 2, compY + 1, 4, 10);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(compX - 11, compY - 2, 10, 4);
    ctx.fillRect(compX + 1, compY - 2, 10, 4);
    ctx.fillStyle = '#FEF9C3';
    ctx.font = '700 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', compX, compY - 18);
    ctx.restore();

    // Hovered tile highlight
    if (hoveredTile && !hoveredPin) {
      const hx = Math.round(tileToCanvasX(hoveredTile.x));
      const hy = Math.round(tileToCanvasY(hoveredTile.y));
      ctx.strokeStyle = 'rgba(246, 226, 179, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hx, hy, Math.max(3, CANVAS_W / viewTileW), Math.max(3, CANVAS_H / viewTileH));
    }

    // Hero marker
    if (viewedMap === activeMapId) {
      const hx = Math.round(tileToCanvasX(viewHeroPos.x + 0.5));
      const hy = Math.round(tileToCanvasY(viewHeroPos.y + 0.5));
      ctx.fillStyle = '#090C12';
      ctx.fillRect(hx - 6, hy - 6, 12, 12);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(hx - 5, hy - 5, 10, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hx - 2, hy - 2, 4, 4);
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
    if (townHere && (fog > 0 || discoveredTownIds.includes(townHere.id) || townHere.id === 'town_londinium')) {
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

  const activeWorldEvents = useMemo(
    () => entities.filter((ent) => !ent.defeated && ent.isWorldEvent),
    [entities]
  );

  const unlockedTowns = useMemo(
    () =>
      SAFE_TOWNS.filter((t) => {
        const revealedOnWorld = (worldFogGrid?.[t.centerY]?.[t.centerX] ?? fogGrid[t.centerY]?.[t.centerX] ?? 0) > 0;
        return t.id === 'town_londinium' || discoveredTownIds.includes(t.id) || revealedOnWorld;
      }),
    [worldFogGrid, fogGrid, discoveredTownIds]
  );

  const canSailFromHere = Boolean(currentPort);
  const isAtSelectedDestination = currentPort
    ? selectedBiome === currentPort.biome
    : selectedBiome === currentTileBiome;

  return (
    <div className="space-y-5">
      {/* Section Header & Primary Harbor Sail Action */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3.5">
        <div className="max-w-2xl">
          <p className="text-xs text-[#D4A24C] font-medium mb-1 tabular-nums">
            Cartography · {explorationStats.totalPct}% Revealed ({explorationStats.totalSeen}/{explorationStats.totalTiles} Land Tiles)
          </p>
          <h2 className="text-2xl font-bold text-[#F3F4F6] text-balance">
            Interactive World Atlas
          </h2>
        </div>

        {canSailFromHere ? (
          <button
            type="button"
            disabled={isAtSelectedDestination}
            onClick={() => onSailToBiomePort(selectedBiome)}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold text-center leading-tight flex items-center gap-2 transition-colors cursor-pointer ${
              isAtSelectedDestination
                ? 'bg-[#22D3EE] opacity-45 text-[#09111A] cursor-not-allowed'
                : !selectedGate.allowed
                  ? 'bg-[#1E2430] border border-white/15 text-[#94A3B8] hover:border-amber-400/50 hover:text-amber-200'
                  : 'bg-[#22D3EE] hover:bg-[#38BDF8] text-[#09111A]'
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
          <div className="px-3 py-2 rounded-lg bg-[#141A26] border border-[#22D3EE]/30 text-xs text-[#A3ACB9] flex items-center gap-2">
            <PixelPortAnchorIcon className="w-4 h-4 shrink-0" />
            <span>
              Nearest Harbor: <strong className="text-[#E6E8EE]">{localPort.name}</strong> ({localPort.x}, {localPort.y})
            </span>
          </div>
        )}
      </div>

      {/* Live Celestial Events Banner (only when active) */}
      {activeWorldEvents.length > 0 && (
        <div className="bg-[#1B0F17] border border-rose-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono font-bold text-rose-300 uppercase tracking-wider">
            Active World Events ({activeWorldEvents.length})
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
                  focusMapCoord(ev.x, ev.y, 2.6);
                }}
                className="px-2.5 py-1 rounded-md bg-[#120A10] hover:bg-[#2A1320] border border-rose-400/45 text-xs text-[#FDE68A] font-medium flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>{ev.name}</span>
                <span className="font-mono text-[11px] text-rose-300 tabular-nums">
                  ({ev.x}, {ev.y})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN INTERACTIVE MAP + COMPACT REGION / WAYSTONE SIDEBAR */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-5 items-start">
        <div className="bg-[#0B0E14] border border-white/15 rounded-xl p-3.5 space-y-3">
          {/* Interactive Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {greeceMapGrid && (
                <div className="inline-flex rounded-lg border border-white/15 bg-[#111722] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedMap('world');
                      setSelectedPinId(null);
                      setHoveredTile(null);
                      setZoom(1);
                      setPanFrac({ x: 0.5, y: 0.5 });
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      !isViewingGreece
                        ? 'bg-[#D4A24C] text-[#090C12]'
                        : 'text-[#9AA4B2] hover:text-white'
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
                      setZoom(1);
                      setPanFrac({ x: 0.5, y: 0.5 });
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      isViewingGreece
                        ? 'bg-[#2DD4BF] text-[#090C12]'
                        : 'text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    Atlantis
                  </button>
                </div>
              )}

              <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#111722] text-xs font-mono">
                <button
                  type="button"
                  onClick={() => {
                    const step = zoom <= 1.05 ? 0.25 : 0.4;
                    const nextZ = Math.max(MIN_ZOOM, Math.round((zoom - step) * 100) / 100);
                    setZoom(nextZ);
                    setPanFrac((p) => clampPan(p.x, p.y, nextZ));
                  }}
                  disabled={zoom <= MIN_ZOOM}
                  className="px-2 py-1 text-[#C8D0DC] hover:text-white disabled:opacity-35 cursor-pointer"
                  aria-label="Zoom out map"
                >
                  −
                </button>
                <span className="px-2 py-1 text-[#F6E2B3] tabular-nums border-x border-white/10">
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
                  className="px-2 py-1 text-[#C8D0DC] hover:text-white disabled:opacity-35 cursor-pointer"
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
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                    zoom < 0.92
                      ? 'border-purple-400/75 bg-purple-950/65 text-purple-100'
                      : 'border-indigo-400/40 bg-[#12162A] hover:bg-[#1B2240] text-indigo-200'
                  }`}
                >
                  {zoom < 0.92 ? 'Earth View (1.0×)' : '16-Realm Ring (0.48×)'}
                </button>
              )}

              {onOpenRealmShrines && (
                <button
                  type="button"
                  onClick={onOpenRealmShrines}
                  className="px-2.5 py-1 rounded-lg border border-emerald-400/55 bg-emerald-950/55 hover:bg-emerald-900/65 text-emerald-100 text-[11px] font-semibold cursor-pointer transition-colors"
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
                        : `Best all 17 Standard Realm Bosses (${standardCount}/${STANDARD_THRONE_REALM_IDS.length}) to unlock the Iceland Realm Room`
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                      icelandReady
                        ? 'border-sky-300/80 bg-gradient-to-r from-sky-900/85 via-indigo-900/85 to-amber-900/75 hover:brightness-115 text-sky-100 shadow-md cursor-pointer'
                        : 'border-white/12 bg-[#111620] text-slate-400 opacity-75 cursor-not-allowed'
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
                  className="px-2.5 py-1 rounded-lg border border-teal-400/65 bg-teal-950/60 hover:bg-teal-900/70 text-teal-100 text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  Atlantis Throne (Poseidon)
                </button>
              )}

              {viewedMap === activeMapId && (
                <button
                  type="button"
                  onClick={() => focusMapCoord(viewHeroPos.x, viewHeroPos.y, Math.max(2.2, zoom))}
                  className="px-2.5 py-1 rounded-lg border border-[#FBBF24]/40 bg-[#1B1710] hover:bg-[#2A2216] text-[11px] font-medium text-[#FDE68A] cursor-pointer"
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
                  className="px-2.5 py-1 rounded-lg border border-white/15 bg-[#111722] hover:bg-[#1B2231] text-[11px] text-[#C8D0DC] cursor-pointer"
                >
                  Reset View
                </button>
              )}
            </div>

            <span className="text-[11px] font-mono text-[#9AA4B2] flex items-center gap-1.5">
              <PixelEyeSightIcon className="w-3.5 h-3.5 shrink-0" />
              Scroll / Pinch (&lt;1× for Realms) · Drag · Click pins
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
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#FDE68A]'
                      : 'bg-[#111620] border-white/10 text-[#9AA4B2] hover:text-[#F3F4F6] hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Zoomable & Pannable Cartographic Canvas + 16-Realm Circular VFX Ring */}
          <div className="relative w-full overflow-hidden rounded-lg border border-[#D4A24C]/30 bg-[#030508]">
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
                    const isAttuned = isDevRealmsUnlocked || attunedRealmsSet.has(realm.id);
                    const sealBroken = brokenSealsSet.has(realm.immortalId);
                    const standardBested = defeatedStandardRealms.includes(realm.id);
                    const isLocked = false;
                    const isSelected = selectedOuterRealmId === realm.id;
                    const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
                    const localPb = getLocalRealmPersonalBest(realm.id);
                    const bestPushDmg = Math.max(
                      outerRealmProgress?.bestDamageByImmortal[realm.immortalId] ?? 0,
                      localPb?.maxDamage ?? 0
                    );
                    const tooltipText = `${realm.name} · ${imm.name} (${imm.title})${
                      standardBested ? ' · Standard Bested ✓' : ' · Standard Battle Open'
                    }${bestPushDmg > 0 ? ` · Push PB: ${formatNumber(bestPushDmg)}` : ''}`;

                    return (
                      <button
                        key={realm.id}
                        type="button"
                        title={tooltipText}
                        onClick={() => {
                          setSelectedOuterRealmId(realm.id);
                          setSelectedPinId(null);
                          if (onEnterOuterRealm) {
                            onEnterOuterRealm(realm.id, 'overview');
                          }
                        }}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                        }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#070B13]/92 border flex items-center justify-center transition-transform duration-200 group-hover:scale-110 overflow-hidden ${
                            isSelected ? 'ring-2 ring-amber-300 scale-110' : ''
                          } ${isLocked ? 'opacity-75 saturate-50' : 'opacity-100'}`}
                          style={{
                            borderColor: isSelected ? '#FDE047' : `${realm.primaryHex}AA`,
                            boxShadow: `0 0 14px ${realm.glowHex}88`,
                          }}
                        >
                          <RealmPortalThumbCanvas realmId={realm.id} size={44} />
                          {isLocked && (
                            <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 p-0.5 border border-white/15">
                              <PixelLockPadlockIcon className="w-2.5 h-2.5 text-slate-300" />
                            </span>
                          )}
                          {!isLocked && sealBroken && (
                            <span className="absolute top-0.5 right-0.5 text-[9px] leading-none font-bold text-amber-300 drop-shadow">
                              ★
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 px-1.5 py-[1px] rounded bg-[#070910]/92 border text-[8px] sm:text-[8.5px] font-mono font-bold whitespace-nowrap leading-tight ${
                            sealBroken
                              ? 'border-amber-400/75 text-amber-200'
                              : isAttuned
                                ? 'border-white/30 text-white'
                                : 'border-white/10 text-slate-400'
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
          </div>

          {/* Selected Outer Ring Realm OR Selected Pin Inspector OR Live Hover Readout */}
          <div className="rounded-lg bg-[#111622] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-3">
            {selectedOuterRealmId ? (() => {
              const realm = OUTER_REALM_MAP[selectedOuterRealmId];
              const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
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
                      className="rounded-lg bg-[#080B13] border p-1 shrink-0"
                      style={{ borderColor: `${realm.primaryHex}88` }}
                    >
                      <RealmPortalThumbCanvas realmId={realm.id} size={46} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug break-words" style={{ color: realm.primaryHex }}>
                        {realm.name} · {realm.subtitle}
                      </p>
                      <p className="text-xs text-[#C8D0DC] leading-snug break-words mt-0.5">
                        Realm Leader: <strong className="text-amber-200">{imm.name}</strong> ({imm.title})
                        {bestPushDmg > 0 ? (
                          <>
                            {' · '}
                            <span className="text-emerald-300 font-mono">
                              Damage-Push PB: {formatNumber(bestPushDmg)}
                            </span>
                          </>
                        ) : null}
                        {' · '}
                        {standardBested
                          ? `Standard Bested ✓${shrineClaimed ? ' · +5% Shrine Active' : ' · Shrine Ready to Claim'}${sealBroken ? ' · Seal Shattered' : ''}`
                          : `Throne Room Open · Standard Battle Ready`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onEnterOuterRealm && (
                      <button
                        type="button"
                        onClick={() => onEnterOuterRealm(realm.id, 'overview')}
                        className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/65 text-xs font-semibold text-purple-100 cursor-pointer"
                      >
                        Enter Throne Room
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOuterRealmId(null);
                        focusMapCoord(realm.anchorX, realm.anchorY, 2.4);
                      }}
                      className="px-3 py-1.5 rounded-md bg-[#1C2333] hover:bg-[#252F44] border border-white/15 text-xs font-medium text-[#E5E7EB] cursor-pointer"
                    >
                      Locate Anchor ({realm.anchorX}, {realm.anchorY})
                    </button>
                  </div>
                </>
              );
            })() : selectedPin ? (
              <>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#FDE68A] leading-snug break-words">
                    {selectedPin.title}{' '}
                    <span className="font-mono text-[#9AA4B2] font-normal tabular-nums">
                      ({selectedPin.x}, {selectedPin.y})
                    </span>
                  </p>
                  <p className="text-xs text-[#C8D0DC] leading-snug break-words mt-0.5">
                    {selectedPin.subtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedPin.realmId && onEnterOuterRealm && (
                    <button
                      type="button"
                      disabled={selectedPin.isLocked}
                      onClick={() => onEnterOuterRealm(selectedPin.realmId!, 'anchor')}
                      className={`px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                        selectedPin.isLocked
                          ? 'bg-slate-900/60 border-white/10 text-slate-400 cursor-not-allowed'
                          : 'bg-purple-600/30 hover:bg-purple-600/45 border-purple-400/65 text-purple-100'
                      }`}
                    >
                      {selectedPin.isLocked ? 'Realm Sealed' : 'Enter Realm'}
                    </button>
                  )}
                  {selectedPin.townId && onTeleportToTown && (
                    <button
                      type="button"
                      onClick={() => onTeleportToTown(selectedPin.townId!)}
                      className="px-3 py-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/55 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
                      Teleport to Town
                    </button>
                  )}
                  {selectedPin.port && canSailFromHere && currentPort?.biome !== selectedPin.port.biome && (
                    <button
                      type="button"
                      onClick={() => onSailToBiomePort(selectedPin.port!.biome)}
                      className="px-3 py-1.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/55 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelGalleonShipIcon className="w-3.5 h-3.5 shrink-0" />
                      Sail Here
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => focusMapCoord(selectedPin.x, selectedPin.y, 2.8)}
                    className="px-3 py-1.5 rounded-md bg-[#1C2333] hover:bg-[#252F44] border border-white/15 text-xs font-medium text-[#E5E7EB] cursor-pointer"
                  >
                    Zoom to Pin
                  </button>
                </div>
              </>
            ) : hoveredInfo ? (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F3F4F6] leading-snug break-words">
                  {hoveredInfo.title}
                </p>
                <p className="text-xs text-[#9AA4B2] leading-snug break-words">{hoveredInfo.sub}</p>
              </div>
            ) : (
              <p className="text-xs text-[#8892A0]">
                {zoom < 0.92
                  ? `Celestial Realm Ring Active (${brokenOuterSealsCount}/15 Outer Seals Broken). Click an Attuned Portal to fast-travel or an Unattuned Portal to locate its Earth anchor.`
                  : 'Zoom out past 1.0× to view the 16-Realm Celestial Ring, or click pins to inspect destinations.'}
              </p>
            )}
          </div>
        </div>

        {/* Interactive Sidebar: Regions OR Fast-Travel Waystones */}
        <div className="bg-[#141822] border border-white/10 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <h3 className="text-sm font-bold text-[#F3F4F6]">
              {isViewingGreece ? 'Mythic Islands' : sideTab === 'regions' ? 'World Regions' : 'Unlocked Towns'}
            </h3>
            {!isViewingGreece && onTeleportToTown && (
              <div className="inline-flex rounded-md border border-white/10 bg-[#0C1018] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSideTab('regions')}
                  className={`px-2 py-1 rounded font-medium cursor-pointer ${
                    sideTab === 'regions' ? 'bg-[#1F2737] text-[#F6E2B3]' : 'text-[#8892A0] hover:text-white'
                  }`}
                >
                  Regions
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab('fast_travel')}
                  className={`px-2 py-1 rounded font-medium cursor-pointer ${
                    sideTab === 'fast_travel'
                      ? 'bg-[#103029] text-[#6EE7B7]'
                      : 'text-[#8892A0] hover:text-white'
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
                      focusMapCoord(isl.center.x, isl.center.y, 2.4);
                    }}
                    className={`w-full text-left rounded-lg p-2.5 border transition-colors space-y-1 cursor-pointer ${
                      locked
                        ? 'bg-[#0B0E14] border-white/10 opacity-65 hover:opacity-85'
                        : 'bg-[#0D141C] border-[#2DD4BF]/35 hover:border-[#2DD4BF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#F3F4F6] flex items-center gap-1.5 min-w-0">
                        {locked && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />}
                        <span className="break-words">{isl.name}</span>
                      </p>
                      <span className="font-mono text-[11px] font-bold text-[#5EEAD4] tabular-nums shrink-0">
                        T{isl.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                      {isl.subtitle} · ({isl.center.x}, {isl.center.y})
                    </p>
                  </button>
                );
              })
            ) : sideTab === 'fast_travel' && onTeleportToTown ? (
              unlockedTowns.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg px-3 py-2.5 bg-[#0C1D1B] border border-emerald-500/35 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBiome(t.biomeId);
                      setSelectedPinId(`town:${t.id}`);
                      focusMapCoord(t.centerX, t.centerY, 2.6);
                    }}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-bold text-[#F3F4F6] truncate">{t.name}</p>
                    <p className="text-[11px] text-[#9AA4B2] truncate tabular-nums">
                      {BIOMES[t.biomeId]?.countryLabel ?? t.subtitle} ({t.centerX}, {t.centerY})
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTeleportToTown(t.id)}
                    className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-semibold text-emerald-200 shrink-0 cursor-pointer"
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
                    className={`w-full text-left rounded-lg p-2.5 border transition-colors space-y-1.5 cursor-pointer ${
                      !gate.allowed
                        ? active
                          ? 'bg-[#161B26] border-amber-500/50 opacity-75 grayscale-[35%]'
                          : 'bg-[#0B0E14] border-white/10 opacity-55 grayscale-[50%] hover:opacity-75'
                        : active
                          ? 'bg-[#1B2231] border-[#D4A24C]'
                          : 'bg-[#0D1017] border-white/10 hover:bg-[#161C29]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F3F4F6] flex items-start gap-1.5 leading-snug">
                          {!gate.allowed && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                          <span className="break-words">
                            {b.countryLabel} {isHere ? '· Here' : ''}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                          {b.civilization}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#D4A24C] block">
                          {id === 'ancient_greece' ? 'Rift' : `${pct}%`}
                        </span>
                        <span className="font-mono text-[10px] text-[#8892A0]">
                          {b.tierRange.split('(')[0].trim()}
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 bg-[#1A202C] rounded overflow-hidden">
                      <div
                        className="h-full transition-all duration-200"
                        style={{
                          width: `${id === 'ancient_greece' ? 100 : pct}%`,
                          backgroundColor: gate.allowed ? b.accentHex : '#475569',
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
        <div className="lg:col-span-2 bg-[#141822] border border-white/10 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-3.5">
            <div>
              <p className="text-xs text-[#9AA4B2]">
                {biome.civilization} · {biome.tierRange}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-[#F3F4F6] mt-0.5">
                {biome.countryLabel} — {biome.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedPinId(`port:${selectedPort.id}`);
                focusMapCoord(selectedPort.x, selectedPort.y, 2.4);
              }}
              className="text-xs font-mono text-[#22D3EE] hover:text-[#67E8F9] flex items-center gap-1.5 cursor-pointer"
            >
              <PixelPortAnchorIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {selectedPort.name} ({selectedPort.x}, {selectedPort.y})
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#D4A24C]">Climate &amp; Geography</p>
              <p className="text-[#C8D0DC] leading-relaxed">{biome.climate}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#D4A24C]">Regional Pantheon</p>
              <p className="text-[#C8D0DC] leading-relaxed">{biome.deities.join(' · ')}</p>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-white/10">
            <p className="text-xs font-semibold text-[#F3F4F6] flex items-center gap-1.5">
              <PixelShieldAlertIcon className="w-4 h-4 shrink-0" /> Historical Collapse Element
            </p>
            <p className="text-sm text-[#C8D0DC] leading-relaxed">{biome.historicalCollapse}</p>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-white/10">
            <p className="text-xs font-semibold text-[#F3F4F6] flex items-center gap-1.5">
              <PixelCompassMapIcon className="w-4 h-4 shrink-0" /> Regional Expedition Questline
            </p>
            <p className="text-sm text-[#C8D0DC] leading-relaxed">{biome.overarchingQuest}</p>
          </div>
        </div>

        <div className="bg-[#141822] border border-white/10 rounded-xl p-5 sm:p-6 space-y-3">
          <p className="text-xs font-semibold text-[#D4A24C] flex items-center gap-1.5">
            <PixelMapPinIcon className="w-3.5 h-3.5 shrink-0" /> Regional Landmarks
          </p>
          <ul className="space-y-2 text-sm text-[#C8D0DC]">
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
