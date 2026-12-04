import { SAFE_TOWNS, SafeTownDef } from './explorationGauntletData';
import { BIOME_SPELL_SHOPS } from './shopSkillsData';
import { BiomeId, MapTileCell, TileType, WorldNode } from './worldData';

export const TOWN_MAP_WIDTH = 24;
export const TOWN_MAP_HEIGHT = 18;
export const TOWN_SPAWN_POS = { x: 12, y: 14 };
export const TOWN_EXIT_GATE_POS = { x: 12, y: 16 };

export interface TownAreaData {
  town: SafeTownDef;
  mapGrid: MapTileCell[][];
  fullFogGrid: number[][];
  nodes: WorldNode[];
}

const TOWN_DUELIST_BY_BIOME: Partial<Record<BiomeId, { duelistId: string; label: string }>> = {
  uk: { duelistId: 'duelist-uk', label: 'Rowena — Avalon Card Duelist' },
  scandinavia: { duelistId: 'duelist-scand', label: 'Astrid — Skald Card Duelist' },
  europe: { duelistId: 'duelist-europe', label: 'Aurelius — Legion Card Duelist' },
  southern_europe: {
    duelistId: 'duelist-southern-europe',
    label: 'Tullia — Roman Card Duelist',
  },
  eastern_europe: {
    duelistId: 'duelist-eastern-europe',
    label: 'Mirela — Carpathian Card Duelist',
  },
  mediterranean: {
    duelistId: 'duelist-med',
    label: 'Hypatia — Serapeum Card Duelist',
  },
  greenland: {
    duelistId: 'duelist-greenland',
    label: 'Tulugaq — Aurora Card Duelist',
  },
  north_america: {
    duelistId: 'duelist-na',
    label: 'Tecumseh — Mound Card Duelist',
  },
  south_america: {
    duelistId: 'duelist-sa',
    label: 'Inti-Killa — Andean Card Duelist',
  },
  africa: {
    duelistId: 'duelist-africa',
    label: 'Mansa Tariq — Sankoré Card Duelist',
  },
  asia: {
    duelistId: 'duelist-asia',
    label: 'Aryabhata — Lotus Card Duelist',
  },
  japan: {
    duelistId: 'duelist-japan',
    label: 'Abe no Seimei — Kurama Card Duelist',
  },
  australia: {
    duelistId: 'duelist-aus',
    label: 'Kaelen — Songline Card Duelist',
  },
};

function getTownGardenTile(biome: BiomeId, x: number, y: number): { tile: TileType; walkable: boolean } {
  const isCornerGarden = (x === 3 || x === 20) && (y === 3 || y === 14);
  if (biome === 'scandinavia' || biome === 'greenland') {
    if (isCornerGarden) return { tile: 'pine', walkable: true };
    return { tile: 'tundra', walkable: true };
  }
  if (biome === 'mediterranean') {
    if (isCornerGarden) return { tile: 'sun_temple', walkable: true };
    return { tile: 'sand', walkable: true };
  }
  if (biome === 'africa') {
    if (isCornerGarden) return { tile: 'clay_ruin', walkable: true };
    return { tile: 'savanna', walkable: true };
  }
  if (biome === 'north_america') {
    if (isCornerGarden) return { tile: 'pine', walkable: true };
    return { tile: 'prairie', walkable: true };
  }
  if (biome === 'south_america') {
    if (isCornerGarden) return { tile: 'ziggurat', walkable: true };
    return { tile: 'jungle', walkable: true };
  }
  if (biome === 'asia') {
    if (isCornerGarden) return { tile: 'pine', walkable: true };
    return { tile: 'plateau', walkable: true };
  }
  if (biome === 'japan') {
    if (isCornerGarden) return { tile: 'cherry_grove', walkable: true };
    return { tile: 'cherry_grove', walkable: true };
  }
  if (biome === 'australia') {
    if (isCornerGarden) return { tile: 'sun_temple', walkable: true };
    return { tile: 'red_outback', walkable: true };
  }
  if (biome === 'eastern_europe') {
    if (isCornerGarden) return { tile: 'pine', walkable: true };
    return { tile: 'meadow', walkable: true };
  }
  if (biome === 'southern_europe') {
    if (isCornerGarden) return { tile: 'cherry_grove', walkable: true };
    return { tile: 'meadow', walkable: true };
  }
  return { tile: 'meadow', walkable: true };
}

function buildTownArea(town: SafeTownDef): TownAreaData {
  const biome = town.biomeId;
  const shopTheme = BIOME_SPELL_SHOPS[biome] ?? BIOME_SPELL_SHOPS.uk;
  const duelistInfo = TOWN_DUELIST_BY_BIOME[biome] ?? TOWN_DUELIST_BY_BIOME.uk!;

  const nodes: WorldNode[] = [
    // 1. Regional Spell & Skill Shop (Northwest Market Wing)
    {
      id: `${town.id}_spell_shop`,
      x: 6,
      y: 6,
      kind: 'spell_shop',
      biome,
      label: shopTheme.shopName,
      townId: town.id,
    },
    // 2. Town Provisioner & Apothecary NPC (Northeast Market Wing)
    {
      id: `${town.id}_provisioner`,
      x: 17,
      y: 6,
      kind: 'npc',
      biome,
      label: `${town.merchantName} — Town Provisioner`,
      townNpcRole: 'provisioner',
      townId: town.id,
      npcSprite: 'peddler_venetian_masquerade',
    },
    // 3. Innkeeper & Sanctuary Hearth NPC (Southwest Hearth Wing)
    {
      id: `${town.id}_innkeeper`,
      x: 6,
      y: 12,
      kind: 'npc',
      biome,
      label: `${town.innkeeperName} — Inn & Hearth`,
      townNpcRole: 'innkeeper',
      townId: town.id,
      npcSprite: 'mage_t1_scribe',
    },
    // 4. Town Rune Forgemaster & Salvage Artisan (Southwest Smithy)
    {
      id: `${town.id}_rune_forge`,
      x: 9,
      y: 12,
      kind: 'npc',
      biome,
      label: 'Town Forgemaster — Salvage & Runes',
      townNpcRole: 'rune_forge',
      townId: town.id,
      npcSprite: 'warrior_t4_centurion',
    },
    // 5. Guild Bounty Steward (North Civic Steps)
    {
      id: `${town.id}_bounties`,
      x: 15,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Guild Steward — Bounties & Quests',
      townNpcRole: 'bounties',
      townId: town.id,
      npcSprite: 'duelist_imperial_tactician',
    },
    // 6. Regional Card Duelist (Southeast Courtyard)
    {
      id: `${town.id}_duelist`,
      x: 17,
      y: 12,
      kind: 'npc',
      biome,
      label: duelistInfo.label,
      duelistId: duelistInfo.duelistId,
      townId: town.id,
    },
    // 7. Astral Town Waystone — Fast-Travel Teleport Hub (Central Plaza)
    {
      id: `${town.id}_waystone`,
      x: 12,
      y: 9,
      kind: 'npc',
      biome,
      label: 'Astral Waystone — Town Teleporter',
      townNpcRole: 'waystone',
      townId: town.id,
    },
    // 8. South Town Exit Gate back to Overworld
    {
      id: `${town.id}_exit_gate`,
      x: TOWN_EXIT_GATE_POS.x,
      y: TOWN_EXIT_GATE_POS.y,
      kind: 'portal',
      biome,
      label: `Exit ${town.name} Gate (Return to World)`,
      townId: town.id,
    },
  ];

  // 9. Town Quest Giver NPC (North Civic Plaza)
  if (town.questNpcId === 'van_helsing') {
    nodes.push({
      id: 'van-helsing-quest',
      x: 12,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Abraham Van Helsing — Vampire Hunter',
      townId: town.id,
      npcSprite: 'npc_van_helsing',
    });
  } else if (town.questNpcId) {
    nodes.push({
      id: `${town.id}_quest_npc`,
      x: 12,
      y: 5,
      kind: 'npc',
      biome,
      label: town.questNpcName ?? 'Town Envoy',
      zoneQuestId: town.questNpcId,
      townId: town.id,
    });
  }

  // In Londinium (starter sanctuary), also place Taweret Guide near North Plaza
  if (town.id === 'town_londinium') {
    nodes.push({
      id: `${town.id}_taweret_guide`,
      x: 9,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Taweret — Pantheon Guide',
      townNpcRole: 'guide_taweret',
      townId: town.id,
      npcSprite: 'taweret_hippo_goddess',
    });
  }

  // Distinct functional & residential town buildings around the paved square and districts
  const buildingCoords = new Set<string>([
    '6,5',   // Arcane Scriptorium (behind Spell Shop)
    '17,5',  // Provisioner Guildhall
    '6,11',  // Hearth & Inn Lodge
    '9,11',  // Town Forge / Anvil Smithy (behind Forgemaster)
    '12,3',  // Town Civic Keep (North Plaza)
    '15,4',  // Guild Bounty Hall (behind Guild Steward)
    '17,11', // Card Duelist Pavilion (behind Duelist)
    '4,4',   // West Market Storehouse
    '19,4',  // East Market Warehouse
    '4,6',   // West Apothecary Stall
    '19,6',  // East Watchhouse
    '4,13',  // Southwest Artisan Cottage
    '19,13', // Southeast Sanctuary Residence
  ]);

  const mapGrid: MapTileCell[][] = Array.from({ length: TOWN_MAP_HEIGHT }, (_, y) =>
    Array.from({ length: TOWN_MAP_WIDTH }, (_, x) => {
      const isOuterBorder = x === 0 || y === 0 || x === TOWN_MAP_WIDTH - 1 || y === TOWN_MAP_HEIGHT - 1;
      const isSouthRoadOutside = (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 1;
      const isSouthGateOpening = (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 2;
      const isWallRing = x === 1 || y === 1 || x === TOWN_MAP_WIDTH - 2 || y === TOWN_MAP_HEIGHT - 2;

      if (isOuterBorder) {
        if (isSouthRoadOutside) {
          return { x, y, biome, tile: 'road', walkable: true };
        }
        return {
          x,
          y,
          biome,
          tile: biome === 'mediterranean' ? 'sand' : biome === 'scandinavia' || biome === 'greenland' ? 'pine' : 'dense_forest',
          walkable: false,
        };
      }

      if (isWallRing && !isSouthGateOpening) {
        return { x, y, biome, tile: 'building', walkable: false };
      }

      if (x === TOWN_EXIT_GATE_POS.x && y === TOWN_EXIT_GATE_POS.y) {
        return { x, y, biome, tile: 'portal', walkable: true };
      }

      if (isSouthGateOpening) {
        return { x, y, biome, tile: 'road', walkable: true };
      }

      if (x === 6 && y === 6) {
        return { x, y, biome, tile: 'spell_shop', walkable: true };
      }

      if (buildingCoords.has(`${x},${y}`)) {
        return { x, y, biome, tile: 'building', walkable: false };
      }

      // Main civic crossroads & central paved plaza
      const isNorthSouthAve = x >= 11 && x <= 13 && y >= 4 && y <= 15;
      const isEastWestAve = y >= 8 && y <= 10 && x >= 3 && x <= 20;
      const isWestShopPath = x >= 5 && x <= 10 && (y === 6 || y === 7 || y === 12);
      const isEastShopPath = x >= 14 && x <= 18 && (y === 6 || y === 7 || y === 12);
      const isCentralSquare = x >= 9 && x <= 15 && y >= 5 && y <= 12;

      if (isCentralSquare || isNorthSouthAve || isEastWestAve || isWestShopPath || isEastShopPath) {
        return {
          x,
          y,
          biome,
          tile: isCentralSquare ? 'forum' : 'road',
          walkable: true,
        };
      }

      const garden = getTownGardenTile(biome, x, y);
      return {
        x,
        y,
        biome,
        tile: garden.tile,
        walkable: garden.walkable,
      };
    })
  );

  const fullFogGrid: number[][] = Array.from({ length: TOWN_MAP_HEIGHT }, () =>
    Array.from({ length: TOWN_MAP_WIDTH }, () => 2)
  );

  return {
    town,
    mapGrid,
    fullFogGrid,
    nodes,
  };
}

export const TOWN_AREAS: TownAreaData[] = SAFE_TOWNS.map(buildTownArea);

export const TOWN_AREAS_BY_ID: Record<string, TownAreaData> = Object.fromEntries(
  TOWN_AREAS.map((area) => [area.town.id, area])
);

export function getTownAreaById(townId: string | null | undefined): TownAreaData | null {
  if (!townId) return null;
  return TOWN_AREAS_BY_ID[townId] ?? null;
}
