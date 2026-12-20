import { BIOMES, type BiomeId, type MapTileCell, type TileType } from '../data/worldData';
import type { ShrineBuffId } from '../types/game';

/**
 * Clustered Regional Landmark & Micro-Interaction Types
 * Intentionally grouped along roads, crossroads, biome borders, and off-road wilds
 * to break up open stretches and create natural sightlines while keeping the full 576x338 map intact.
 */
export type ClusteredLandmarkKind =
  | 'ruined_arch'
  | 'watchtower_ruin'
  | 'wayside_shrine'
  | 'broken_wagon'
  | 'mini_stone_circle'
  | 'camp_remnant'
  | 'wayside_signpost'
  | 'flora_cluster'
  | 'ore_vein'
  | 'herb_cluster'
  | 'loot_crate';

export type MicroInteractionCategory =
  | 'shrine_buff'
  | 'campfire_rest'
  | 'resource_harvest'
  | 'loot_crate'
  | 'lore_discovery';

export interface ClusteredLandmarkInfo {
  kind: ClusteredLandmarkKind;
  tileKey: string;
  x: number;
  y: number;
  label: string;
  category: MicroInteractionCategory;
  interactive: boolean;
  cooldownSec: number;
  accentHex: string;
  isOffRoadRich: boolean;
}

export interface MicroInteractionOutcome {
  tileKey: string;
  title: string;
  detail: string;
  accentHex: string;
  category: MicroInteractionCategory;
  hpRestorePct?: number;
  resourceRestorePct?: number;
  goldGain?: number;
  soulsGain?: number;
  xpGain?: number;
  potionDrop?: 'health' | 'mana' | 'energy';
  shrineBuffId?: ShrineBuffId;
  shrineBuffDurationSec?: number;
  cooldownSec: number;
}

export interface TerrainTravelProfile {
  kind: 'road' | 'plains' | 'offroad_rough';
  label: string;
  speedMult: number;
  sightlineBonusTiles: number;
  rareEventMult: number;
  resourceDensityMult: number;
  isOffRoadRich: boolean;
}

export interface ActiveWorldHazardModifier {
  speedMult: number;
  visibilityDeltaTiles: number;
}

const SKIP_CLUSTER_TILES = new Set<TileType>([
  'water',
  'road',
  'forum',
  'mountain',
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
  'dense_forest',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
  'colosseum',
]);

export const OFFROAD_ROUGH_TILES = new Set<TileType>([
  'pine',
  'jungle',
  'cherry_grove',
  'reed',
  'tundra',
  'plateau',
  'red_outback',
  'clay_ruin',
  'stone_circle',
  'labyrinth',
  'ziggurat',
  'sun_temple',
  'stepwell',
  'pagoda',
]);

function hash01(x: number, y: number, salt: number): number {
  let h =
    (Math.imul(x + 374761393, 668265263) +
      Math.imul(y + 1274126177, 2246822519) +
      Math.imul(salt, 3266489917)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/**
 * Evaluates Roads vs. Off-Road Risk/Reward profile for any overworld cell.
 * - Roads: faster travel (+16%), wider clear sightlines (+1.2 tiles), lower hazard/rare density.
 * - Open Plains: balanced baseline speed and visibility.
 * - Off-Road Wilds (forests, marshes/reeds, ruins, plateaus, outback): -14% speed, tighter sightlines,
 *   denser resource nodes, higher hidden chest affinity, and 1.6x rare/elite encounter rate.
 */
export function getTerrainTravelProfile(
  cell: MapTileCell | undefined,
  activeHazard?: ActiveWorldHazardModifier | null
): TerrainTravelProfile {
  const hazSpeed = activeHazard?.speedMult ?? 1;
  const hazVis = activeHazard?.visibilityDeltaTiles ?? 0;

  if (!cell) {
    return {
      kind: 'plains',
      label: 'Open Ground',
      speedMult: 1 * hazSpeed,
      sightlineBonusTiles: hazVis,
      rareEventMult: 1,
      resourceDensityMult: 1,
      isOffRoadRich: false,
    };
  }

  if (cell.tile === 'road' || cell.tile === 'forum') {
    return {
      kind: 'road',
      label: cell.roadStyle === 'cobblestone' ? 'Imperial Road' : 'Trade Road',
      speedMult: 1.16 * hazSpeed,
      sightlineBonusTiles: 1.2 + hazVis,
      rareEventMult: 0.85,
      resourceDensityMult: 0.75,
      isOffRoadRich: false,
    };
  }

  if (OFFROAD_ROUGH_TILES.has(cell.tile)) {
    const label =
      cell.tile === 'reed'
        ? 'Marshland'
        : cell.tile === 'pine' || cell.tile === 'jungle' || cell.tile === 'cherry_grove'
          ? 'Deep Wilds'
          : cell.tile === 'plateau' || cell.tile === 'tundra'
            ? 'High Pass'
            : cell.tile === 'red_outback'
              ? 'Red Frontier'
              : 'Ancient Ruins';
    return {
      kind: 'offroad_rough',
      label,
      speedMult: 0.86 * hazSpeed,
      sightlineBonusTiles: -0.65 + hazVis,
      rareEventMult: 1.6,
      resourceDensityMult: 1.85,
      isOffRoadRich: true,
    };
  }

  return {
    kind: 'plains',
    label: 'Open Wilds',
    speedMult: 1.0 * hazSpeed,
    sightlineBonusTiles: hazVis,
    rareEventMult: 1.05,
    resourceDensityMult: 1.0,
    isOffRoadRich: false,
  };
}

/**
 * Deterministic clustered landmark & micro-POI resolver for any overworld tile.
 * Groups props into coherent 5x5 regional pockets anchored near roads, biome borders,
 * and deep off-road glades so the map has clear rhythm and sightlines rather than uniform scatter.
 */
export function getClusteredLandmarkAt(
  cell: MapTileCell | undefined,
  mapGrid: MapTileCell[][]
): ClusteredLandmarkInfo | null {
  if (!cell || !cell.walkable || cell.obstacle || SKIP_CLUSTER_TILES.has(cell.tile)) return null;

  const gx = cell.x;
  const gy = cell.y;
  const n = mapGrid[gy - 1]?.[gx];
  const s = mapGrid[gy + 1]?.[gx];
  const w = mapGrid[gy]?.[gx - 1];
  const e = mapGrid[gy]?.[gx + 1];

  const nearRoad =
    n?.tile === 'road' || s?.tile === 'road' || w?.tile === 'road' || e?.tile === 'road';
  const roadCount =
    (n?.tile === 'road' ? 1 : 0) +
    (s?.tile === 'road' ? 1 : 0) +
    (w?.tile === 'road' ? 1 : 0) +
    (e?.tile === 'road' ? 1 : 0);
  const nearBiomeBorder =
    (n && n.biome !== cell.biome) ||
    (s && s.biome !== cell.biome) ||
    (w && w.biome !== cell.biome) ||
    (e && e.biome !== cell.biome);
  const isOffRoadRough = OFFROAD_ROUGH_TILES.has(cell.tile);

  // Coarse 5x5 cluster anchor gives intentional POI clusters separated by clean open lanes
  const clusterX = Math.floor(gx / 5);
  const clusterY = Math.floor(gy / 5);
  const clusterSeed = hash01(clusterX, clusterY, 419);
  const clusterFocalX = clusterX * 5 + 1 + Math.floor(hash01(clusterX, clusterY, 521) * 3);
  const clusterFocalY = clusterY * 5 + 1 + Math.floor(hash01(clusterX, clusterY, 613) * 3);
  const distToFocal = Math.abs(gx - clusterFocalX) + Math.abs(gy - clusterFocalY);

  const roll = hash01(gx, gy, 829);
  const variant = hash01(gx, gy, 977);
  const tileKey = `${gx},${gy}`;

  // 1. Roadside & Crossroad Clusters (broken wagons, signposts, camp remnants, wayside shrines, watchtowers)
  if (nearRoad) {
    const roadGate = roadCount >= 2 ? 0.24 : 0.125;
    if (roll < roadGate) {
      if (variant < 0.22) {
        return {
          kind: 'broken_wagon',
          tileKey,
          x: gx,
          y: gy,
          label: 'Broken Supply Wagon',
          category: 'loot_crate',
          interactive: true,
          cooldownSec: 180,
          accentHex: '#F59E0B',
          isOffRoadRich: false,
        };
      }
      if (variant < 0.42) {
        return {
          kind: 'camp_remnant',
          tileKey,
          x: gx,
          y: gy,
          label: 'Wayfarer Campfire',
          category: 'campfire_rest',
          interactive: true,
          cooldownSec: 95,
          accentHex: '#FB923C',
          isOffRoadRich: false,
        };
      }
      if (variant < 0.60) {
        return {
          kind: 'wayside_shrine',
          tileKey,
          x: gx,
          y: gy,
          label: 'Wayside Shrine',
          category: 'shrine_buff',
          interactive: true,
          cooldownSec: 160,
          accentHex: '#38BDF8',
          isOffRoadRich: false,
        };
      }
      if (variant < 0.80) {
        return {
          kind: 'wayside_signpost',
          tileKey,
          x: gx,
          y: gy,
          label: 'Weathered Signpost',
          category: 'lore_discovery',
          interactive: true,
          cooldownSec: 240,
          accentHex: '#EAB308',
          isOffRoadRich: false,
        };
      }
      return {
        kind: 'watchtower_ruin',
        tileKey,
        x: gx,
        y: gy,
        label: 'Ruined Watchtower',
        category: 'lore_discovery',
        interactive: true,
        cooldownSec: 210,
        accentHex: '#94A3B8',
        isOffRoadRich: false,
      };
    }
    return null;
  }

  // 2. Biome Border Anchors (ruined arches, stone circles, watchtowers marking regional transitions)
  if (nearBiomeBorder && roll < 0.16) {
    if (variant < 0.42) {
      return {
        kind: 'ruined_arch',
        tileKey,
        x: gx,
        y: gy,
        label: 'Frontier Ruined Arch',
        category: 'lore_discovery',
        interactive: true,
        cooldownSec: 220,
        accentHex: '#D4A24C',
        isOffRoadRich: isOffRoadRough,
      };
    }
    if (variant < 0.72) {
      return {
        kind: 'watchtower_ruin',
        tileKey,
        x: gx,
        y: gy,
        label: 'Border Watchtower',
        category: 'lore_discovery',
        interactive: true,
        cooldownSec: 220,
        accentHex: '#CBD5E1',
        isOffRoadRich: isOffRoadRough,
      };
    }
    return {
      kind: 'mini_stone_circle',
      tileKey,
      x: gx,
      y: gy,
      label: 'Boundary Stone Ring',
      category: 'shrine_buff',
      interactive: true,
      cooldownSec: 170,
      accentHex: '#67E8F9',
      isOffRoadRich: isOffRoadRough,
    };
  }

  // 3. Clustered Focal Anchor & Satellite Props (intentional rhythm instead of uniform random noise)
  // Only ~46% of 5x5 clusters host an active landmark cluster; off-road rough terrain gets denser resource pockets!
  const clusterActive = clusterSeed < (isOffRoadRough ? 0.62 : 0.44);
  if (!clusterActive) return null;

  // Centerpiece of the cluster
  if (distToFocal === 0) {
    if (isOffRoadRough) {
      if (variant < 0.28) {
        return {
          kind: 'ore_vein',
          tileKey,
          x: gx,
          y: gy,
          label: 'Rich Mineral Vein',
          category: 'resource_harvest',
          interactive: true,
          cooldownSec: 140,
          accentHex: '#38BDF8',
          isOffRoadRich: true,
        };
      }
      if (variant < 0.54) {
        return {
          kind: 'herb_cluster',
          tileKey,
          x: gx,
          y: gy,
          label: 'Wild Alchemical Grove',
          category: 'resource_harvest',
          interactive: true,
          cooldownSec: 135,
          accentHex: '#4ADE80',
          isOffRoadRich: true,
        };
      }
      if (variant < 0.74) {
        return {
          kind: 'loot_crate',
          tileKey,
          x: gx,
          y: gy,
          label: 'Hidden Supply Crate',
          category: 'loot_crate',
          interactive: true,
          cooldownSec: 190,
          accentHex: '#FBBF24',
          isOffRoadRich: true,
        };
      }
      if (variant < 0.88) {
        return {
          kind: 'mini_stone_circle',
          tileKey,
          x: gx,
          y: gy,
          label: 'Ancient Stone Circle',
          category: 'shrine_buff',
          interactive: true,
          cooldownSec: 165,
          accentHex: '#A78BFA',
          isOffRoadRich: true,
        };
      }
      return {
        kind: 'ruined_arch',
        tileKey,
        x: gx,
        y: gy,
        label: 'Overgrown Ruined Arch',
        category: 'lore_discovery',
        interactive: true,
        cooldownSec: 210,
        accentHex: '#D4A24C',
        isOffRoadRich: true,
      };
    }

    // Open plains centerpiece
    if (variant < 0.25) {
      return {
        kind: 'camp_remnant',
        tileKey,
        x: gx,
        y: gy,
        label: 'Abandoned Campfire',
        category: 'campfire_rest',
        interactive: true,
        cooldownSec: 100,
        accentHex: '#FB923C',
        isOffRoadRich: false,
      };
    }
    if (variant < 0.48) {
      return {
        kind: 'ruined_arch',
        tileKey,
        x: gx,
        y: gy,
        label: 'Weathered Ruin Arch',
        category: 'lore_discovery',
        interactive: true,
        cooldownSec: 210,
        accentHex: '#D4A24C',
        isOffRoadRich: false,
      };
    }
    if (variant < 0.68) {
      return {
        kind: 'wayside_shrine',
        tileKey,
        x: gx,
        y: gy,
        label: 'Field Shrine',
        category: 'shrine_buff',
        interactive: true,
        cooldownSec: 160,
        accentHex: '#38BDF8',
        isOffRoadRich: false,
      };
    }
    if (variant < 0.84) {
      return {
        kind: 'loot_crate',
        tileKey,
        x: gx,
        y: gy,
        label: 'Weathered Loot Crate',
        category: 'loot_crate',
        interactive: true,
        cooldownSec: 185,
        accentHex: '#FBBF24',
        isOffRoadRich: false,
      };
    }
    return {
      kind: 'mini_stone_circle',
      tileKey,
      x: gx,
      y: gy,
      label: 'Standing Stone Ring',
      category: 'shrine_buff',
      interactive: true,
      cooldownSec: 170,
      accentHex: '#67E8F9',
      isOffRoadRich: false,
    };
  }

  // Satellite accents framing the cluster (distance 1-2 from focal point)
  if (distToFocal <= 2 && roll < (isOffRoadRough ? 0.34 : 0.22)) {
    if (isOffRoadRough && variant < 0.45) {
      return {
        kind: variant < 0.22 ? 'herb_cluster' : 'ore_vein',
        tileKey,
        x: gx,
        y: gy,
        label: variant < 0.22 ? 'Wild Herb Cluster' : 'Surface Ore Outcrop',
        category: 'resource_harvest',
        interactive: true,
        cooldownSec: 135,
        accentHex: variant < 0.22 ? '#4ADE80' : '#38BDF8',
        isOffRoadRich: true,
      };
    }
    return {
      kind: 'flora_cluster',
      tileKey,
      x: gx,
      y: gy,
      label: 'Regional Flora Cluster',
      category: 'lore_discovery',
      interactive: false,
      cooldownSec: 0,
      accentHex: '#86EFAC',
      isOffRoadRich: isOffRoadRough,
    };
  }

  return null;
}

const BIOME_LORE_SNIPPETS: Partial<Record<BiomeId, string[]>> = {
  uk: [
    'Chalk carvings trace an old Iceni watch-route toward the coastal standing stones.',
    'Iron-shod wagon tracks vanish into the heather where druids once lit solstice beacons.',
  ],
  scandinavia: [
    'Weathered runes warn of longship raiders prowling the frozen fjords after dusk.',
    'A jarl boundary cairn marks safe passage toward Uppsala’s hearth-fires.',
  ],
  europe: [
    'Sunken imperial milestones still count leagues to the old Alpine garrisons.',
    'Moss-covered oath stones bear faded silver seals of the ancient road-wardens.',
  ],
  southern_europe: [
    'Cracked marble reliefs depict legionaries holding the sunlit coastal causeways.',
    'An olive-shaded milestone points travelers toward the marble arenas of the south.',
  ],
  eastern_europe: [
    'Silver-warded ash stakes mark an old hunter’s perimeter along the Carpathian pass.',
    'Steppe courier notches carved into timber guide riders between fortified valleys.',
  ],
  mediterranean: [
    'Sun-baked clay amphorae mark a buried caravan cistern along the desert trade route.',
    'Obsidian surveyor stones align with the rising stars above the canyon passes.',
  ],
  africa: [
    'Acacia trail-markers point scouts toward shaded savanna springs and gold caravans.',
    'Sandstone glyphs record kings who crossed these dunes beneath twin desert moons.',
  ],
  asia: [
    'Silk-road jade tablets list monsoon passes and hidden mountain monastery bells.',
    'Weathered lantern notches guide nocturnal caravans through the bamboo ridges.',
  ],
  japan: [
    'Moss-draped stone lanterns line an ancient pilgrims’ ascent toward the sakura shrine.',
    'Faded lacquer seals warn travelers of yokai prowling beyond the cedar torii.',
  ],
  north_america: [
    'Turquoise trail cairns chart high canyon lookouts overlooking the pine valleys.',
    'Carved cedar posts mark safe river crossings along the northern frontier.',
  ],
  south_america: [
    'Stepped gold-flecked stelae align with hidden temple causeways beneath the canopy.',
    'Vines conceal an ancient courier marker carved by mountain-pass runners.',
  ],
  australia: [
    'Ochre hand-marks on red sandstone guide wayfarers between arid billabongs.',
    'Stacked ironstone cairns map the clearest paths across the burning outback.',
  ],
  iceland: [
    'Basalt trail posts stand firm beside steaming volcanic vents and glacial rifts.',
    'Skaldic runes commemorate heroes who braved the rimed highlands.',
  ],
  greenland: [
    'Carved whalebone markers point hunters across shifting glacier ridges.',
    'Aurora-etched stones hum softly beneath the eternal frost.',
  ],
  ancient_greece: [
    'Fluted marble waystones honor Argonaut navigators who charted the Aegean isles.',
    'Salt-crusted bronze plaques recall mythic trials along these sunlit shores.',
  ],
};

/**
 * Resolves a zero-menu micro-interaction when the player walks onto or taps a clustered landmark.
 */
export function resolveMicroLandmarkInteraction(
  landmark: ClusteredLandmarkInfo,
  biome: BiomeId,
  heroTier: number,
  heroLevel: number
): MicroInteractionOutcome {
  const tierScale = Math.max(1, heroTier);
  const levelScale = Math.max(1, heroLevel);
  const offRoadBonus = landmark.isOffRoadRich ? 1.35 : 1.0;

  switch (landmark.category) {
    case 'campfire_rest':
      return {
        tileKey: landmark.tileKey,
        title: landmark.label,
        detail: 'Warmed by the embers · Restored +28% HP & +35% Resource.',
        accentHex: '#FB923C',
        category: 'campfire_rest',
        hpRestorePct: 28,
        resourceRestorePct: 35,
        cooldownSec: landmark.cooldownSec,
      };

    case 'shrine_buff': {
      const buffs: Array<{ id: ShrineBuffId; name: string; desc: string }> = [
        { id: 'wayfarer', name: 'Wayfarer Stride', desc: '+15% Speed & Vision (90s)' },
        { id: 'astral_aegis', name: 'Aegis Ward', desc: '+15% Ward & Mitigation (90s)' },
        { id: 'ancients', name: 'Ancient Insight', desc: '+XP & Gold Boon (90s)' },
      ];
      const pickIdx =
        Math.abs((landmark.x * 31 + landmark.y * 17) | 0) % buffs.length;
      const chosen = buffs[pickIdx];
      return {
        tileKey: landmark.tileKey,
        title: landmark.label,
        detail: `${chosen.name} granted · ${chosen.desc}.`,
        accentHex: '#38BDF8',
        category: 'shrine_buff',
        shrineBuffId: chosen.id,
        shrineBuffDurationSec: 90,
        xpGain: Math.round((14 + levelScale * 2.2) * offRoadBonus),
        cooldownSec: landmark.cooldownSec,
      };
    }

    case 'resource_harvest': {
      const goldGain = Math.round((18 + tierScale * 22 + levelScale * 1.4) * offRoadBonus);
      const soulsGain = Math.max(4, Math.round((4 + tierScale * 3.5) * offRoadBonus));
      const roll = Math.random();
      const potionDrop: 'health' | 'mana' | 'energy' | undefined =
        roll < 0.22
          ? 'health'
          : roll < 0.38
            ? 'mana'
            : roll < 0.48
              ? 'energy'
              : undefined;
      return {
        tileKey: landmark.tileKey,
        title: landmark.label,
        detail: `Harvested +${goldGain} Gold, +${soulsGain} Souls${potionDrop ? ` & 1 ${potionDrop[0].toUpperCase() + potionDrop.slice(1)} Potion` : ''}.`,
        accentHex: landmark.accentHex,
        category: 'resource_harvest',
        goldGain,
        soulsGain,
        potionDrop,
        cooldownSec: landmark.cooldownSec,
      };
    }

    case 'loot_crate': {
      const goldGain = Math.round((26 + tierScale * 28 + levelScale * 1.8) * offRoadBonus);
      const soulsGain = Math.max(5, Math.round((5 + tierScale * 4) * offRoadBonus));
      const roll = Math.random();
      const potionDrop: 'health' | 'mana' | 'energy' | undefined =
        roll < 0.35 ? 'health' : roll < 0.55 ? 'mana' : undefined;
      return {
        tileKey: landmark.tileKey,
        title: landmark.label,
        detail: `Salvaged +${goldGain} Gold, +${soulsGain} Souls${potionDrop ? ` & 1 ${potionDrop === 'health' ? 'Health' : 'Mana'} Potion` : ''}.`,
        accentHex: '#FBBF24',
        category: 'loot_crate',
        goldGain,
        soulsGain,
        potionDrop,
        cooldownSec: landmark.cooldownSec,
      };
    }

    case 'lore_discovery':
    default: {
      const snippets = BIOME_LORE_SNIPPETS[biome] ?? [
        `Ancient stonework marks an old ${BIOMES[biome]?.countryLabel ?? 'Pangaea'} wayfarer route.`,
      ];
      const snippet = snippets[Math.abs((landmark.x * 13 + landmark.y * 29) | 0) % snippets.length];
      const xpGain = Math.round((16 + levelScale * 2.4) * offRoadBonus);
      const soulsGain = Math.max(3, Math.round(3 + tierScale * 2));
      return {
        tileKey: landmark.tileKey,
        title: landmark.label,
        detail: `${snippet} (+${xpGain} XP · +${soulsGain} Souls)`,
        accentHex: '#EAB308',
        category: 'lore_discovery',
        xpGain,
        soulsGain,
        cooldownSec: landmark.cooldownSec,
      };
    }
  }
}

/**
 * Draws crisp 64-bit pixel-art clustered landmarks on the overworld canvas.
 * Kept intentionally subordinate in visual height/scale to towns, portals, and quest pins
 * so major objectives remain unmistakable.
 */
export function drawClusteredLandmark(
  ctx: CanvasRenderingContext2D,
  landmark: ClusteredLandmarkInfo,
  screenCx: number,
  screenCy: number,
  tilePx: number,
  isNight: boolean,
  nowMs: number,
  reducedMotion: boolean,
  isOnCooldown: boolean,
  overhangAlpha = 1
): void {
  const x = Math.round(screenCx);
  const y = Math.round(screenCy + Math.round(tilePx * 0.14));
  const flicker = reducedMotion
    ? 0.9
    : 0.82 + 0.18 * Math.sin(nowMs / 115 + landmark.x * 3.1 + landmark.y * 4.7);

  ctx.save();
  const baseAlpha = isOnCooldown && landmark.interactive ? 0.62 : 1;
  const finalAlpha = Math.min(baseAlpha, overhangAlpha);
  if (finalAlpha < 0.99) {
    ctx.globalAlpha = finalAlpha;
  }

  switch (landmark.kind) {
    case 'ruined_arch': {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.44)';
      ctx.fillRect(x - 7, y + 1, 14, 2);
      // Left & right soot-stained weathered stone pillars
      ctx.fillStyle = '#333C48';
      ctx.fillRect(x - 6, y - 9, 3, 10);
      ctx.fillRect(x + 3, y - 9, 3, 10);
      ctx.fillStyle = '#5F6B7A';
      ctx.fillRect(x - 6, y - 9, 1, 9);
      ctx.fillRect(x + 3, y - 9, 1, 9);
      // Cracked chipped lintel arch across top
      ctx.fillStyle = '#475261';
      ctx.fillRect(x - 7, y - 11, 14, 3);
      ctx.fillStyle = '#7C8896';
      ctx.fillRect(x - 6, y - 11, 5, 1);
      ctx.fillStyle = '#0F131A';
      ctx.fillRect(x, y - 11, 2, 2);
      // Dead bog-moss drape
      ctx.fillStyle = '#364A1E';
      ctx.fillRect(x + 1, y - 10, 4, 2);
      ctx.fillRect(x - 5, y - 4, 2, 2);
      break;
    }

    case 'watchtower_ruin': {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
      ctx.fillRect(x - 6, y + 1, 12, 2);
      // Dark stone turret base
      ctx.fillStyle = '#252C36';
      ctx.fillRect(x - 5, y - 10, 10, 11);
      ctx.fillStyle = '#45505E';
      ctx.fillRect(x - 5, y - 10, 4, 10);
      // Broken battlements & soot streak
      ctx.fillStyle = '#333C48';
      ctx.fillRect(x - 6, y - 12, 3, 2);
      ctx.fillRect(x - 1, y - 12, 3, 2);
      ctx.fillRect(x + 3, y - 11, 3, 1);
      // Arrow slit
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(x - 1, y - 7, 2, 4);
      if (isNight) {
        ctx.fillStyle = `rgba(217, 119, 6, ${(0.20 * flicker).toFixed(2)})`;
        ctx.fillRect(x - 1, y - 6, 2, 2);
      }
      break;
    }

    case 'wayside_shrine': {
      if (isNight || !isOnCooldown) {
        ctx.fillStyle = `rgba(56, 189, 248, ${(isNight ? 0.2 : 0.1) * flicker})`;
        ctx.beginPath();
        ctx.arc(x, y - 5, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10, 14, 22, 0.36)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      // Stepped altar pedestal
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 5, y - 2, 10, 3);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(x - 3, y - 8, 6, 6);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(x - 4, y - 9, 8, 2);
      // Glowing rune crystal
      ctx.fillStyle = isOnCooldown ? '#64748B' : '#38BDF8';
      ctx.fillRect(x - 1, y - 7, 2, 3);
      if (!isOnCooldown) {
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(x - 1, y - 7, 1, 1);
      }
      break;
    }

    case 'broken_wagon': {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.44)';
      ctx.fillRect(x - 7, y + 1, 14, 2);
      // Tilted charred & weathered timber wagon bed
      ctx.fillStyle = '#452412';
      ctx.fillRect(x - 6, y - 5, 11, 5);
      ctx.fillStyle = '#6E3E22';
      ctx.fillRect(x - 5, y - 5, 9, 2);
      // Tattered stained soot-grey canvas rib
      ctx.fillStyle = '#64748B';
      ctx.fillRect(x - 4, y - 8, 6, 3);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(x - 1, y - 7, 2, 2);
      // Splintered iron-rimmed wheel
      ctx.fillStyle = '#29150A';
      ctx.fillRect(x + 2, y - 2, 4, 4);
      ctx.fillStyle = '#78716C';
      ctx.fillRect(x + 3, y - 1, 2, 2);
      break;
    }

    case 'mini_stone_circle': {
      if (!isOnCooldown) {
        ctx.fillStyle = `rgba(103, 232, 249, ${(0.12 * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x, y - 1, 8, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 4 mini standing megaliths in a ring
      const stones: Array<[number, number, number]> = [
        [-6, -5, 6],
        [4, -5, 6],
        [-2, -7, 5],
        [1, -2, 4],
      ];
      for (const [ox, oy, h] of stones) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + ox, y + oy, 2, h);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(x + ox, y + oy, 1, h - 1);
      }
      if (!isOnCooldown) {
        ctx.fillStyle = '#67E8F9';
        ctx.fillRect(x - 1, y - 3, 2, 1);
      }
      break;
    }

    case 'camp_remnant': {
      if (isNight || !isOnCooldown) {
        ctx.fillStyle = `rgba(249, 115, 22, ${((isNight ? 0.2 : 0.11) * flicker).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y - 2, 10 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10, 10, 14, 0.36)';
      ctx.fillRect(x - 6, y, 12, 2);
      // Bedroll/pack beside stone ring
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x - 6, y - 3, 3, 3);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(x - 6, y - 3, 2, 1);
      // Hearth stones + logs
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 2, y - 1, 6, 2);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(x - 1, y - 2, 4, 2);
      // Flame
      const flameShift = reducedMotion ? 0 : Math.round(Math.sin(nowMs / 120 + landmark.x));
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(x - 1, y - 4, 4, 2);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(x + flameShift, y - 6, 2, 2);
      break;
    }

    case 'wayside_signpost': {
      ctx.fillStyle = 'rgba(10, 15, 22, 0.36)';
      ctx.fillRect(x - 3, y + 1, 6, 2);
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(x - 1, y - 9, 2, 10);
      ctx.fillStyle = '#A16207';
      ctx.fillRect(x - 3, y - 8, 8, 3);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x - 2, y - 8, 6, 1);
      break;
    }

    case 'ore_vein': {
      ctx.fillStyle = 'rgba(10, 15, 22, 0.36)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      // Dark rocky outcrop
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 5, y - 4, 10, 5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 4, y - 6, 7, 3);
      // Glittering mineral seams
      ctx.fillStyle = isOnCooldown ? '#64748B' : '#38BDF8';
      ctx.fillRect(x - 3, y - 5, 2, 2);
      ctx.fillRect(x + 1, y - 3, 2, 2);
      if (!isOnCooldown) {
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(x - 3, y - 5, 1, 1);
      }
      break;
    }

    case 'herb_cluster': {
      ctx.fillStyle = 'rgba(8, 12, 10, 0.38)';
      ctx.fillRect(x - 5, y + 1, 10, 2);
      // Gnarled dark roots & muted alchemy-sage stalks
      ctx.fillStyle = '#263829';
      ctx.fillRect(x - 4, y - 4, 8, 5);
      ctx.fillStyle = '#435E45';
      ctx.fillRect(x - 3, y - 6, 2, 4);
      ctx.fillRect(x + 1, y - 5, 2, 4);
      // Pale fungal cap / spectral herb spores (readable interactive cue without neon meadow flowers)
      if (!isOnCooldown) {
        ctx.fillStyle = '#99B898';
        ctx.fillRect(x - 3, y - 7, 2, 2);
        ctx.fillStyle = '#D4C58D';
        ctx.fillRect(x + 1, y - 6, 2, 2);
      }
      break;
    }

    case 'loot_crate': {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.46)';
      ctx.fillRect(x - 4, y + 1, 9, 2);
      // Soot-darkened oak crate with rusted iron bands
      ctx.fillStyle = '#452412';
      ctx.fillRect(x - 4, y - 6, 8, 7);
      ctx.fillStyle = '#6E3E22';
      ctx.fillRect(x - 3, y - 5, 6, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 4, y - 4, 8, 1);
      ctx.fillRect(x - 4, y - 1, 8, 1);
      // Tarnished brass latch
      ctx.fillStyle = isOnCooldown ? '#475569' : '#CA8A04';
      ctx.fillRect(x - 1, y - 4, 2, 2);
      break;
    }

    case 'flora_cluster':
    default: {
      // Dead thorny brambles & gnarled roots instead of bright flowerbeds
      ctx.fillStyle = '#29211B';
      ctx.fillRect(x - 4, y - 2, 8, 3);
      ctx.fillStyle = '#3F352B';
      ctx.fillRect(x - 3, y - 4, 2, 3);
      ctx.fillRect(x + 1, y - 3, 2, 2);
      ctx.fillStyle = '#4D5C3B';
      ctx.fillRect(x - 2, y - 4, 1, 1);
      ctx.fillRect(x + 2, y - 3, 1, 1);
      break;
    }
  }

  // Subtle ready-to-interact sparkle pip (only when interactive and off cooldown)
  if (landmark.interactive && !isOnCooldown && !reducedMotion) {
    const glint = (Math.sin(nowMs / 320 + landmark.x * 2.3 + landmark.y * 1.9) + 1) * 0.5;
    if (glint > 0.58) {
      ctx.fillStyle = landmark.accentHex;
      ctx.globalAlpha = 0.55 + glint * 0.4;
      ctx.fillRect(x - 1, y - 12, 2, 1);
      ctx.fillRect(x, y - 13, 1, 3);
    }
  }

  ctx.restore();
}
