import { SAFE_TOWNS, SafeTownDef, resolveSafeTownId } from './explorationGauntletData';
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

const SECONDARY_TOWN_QUEST_NPCS_BY_TOWN_ID: Record<
  string,
  Array<{ zoneQuestId?: string; duelistId?: string; label: string }>
> = {
  town_bergen: [{ zoneQuestId: 'zq_scand_sigrid', label: 'Shieldmaiden Sigrid — Uppsala Vanguard' }],
  town_lubeck: [{ zoneQuestId: 'zq_europe_hildegard', label: 'Magistra Sabina — Alpine Road Archivist' }],
  town_verona: [
    { zoneQuestId: 'zq_seurope_sibyl', label: 'Sibyl Octavia — Aegean Rift Seer' },
    { zoneQuestId: 'zq_greece_eurycleia', label: 'Eurycleia — Ithacan Elder (Atlantis)' },
    { zoneQuestId: 'zq_greece_chiron', label: 'Chiron the Centaur — Trainer of Heroes (Atlantis)' },
    { duelistId: 'duelist-greece', label: 'Nikias of Atlantis — Tidal Card Duelist' },
  ],
  town_alexandria: [{ zoneQuestId: 'zq_med_enheduanna', label: 'Enheduanna — Eridu Poet-Priestess' }],
  town_jinja: [{ zoneQuestId: 'zq_africa_makhado', label: 'Warden Makhado — Great Zimbabwe Mason' }],
  town_vladivostok: [{ zoneQuestId: 'zq_eeurope_ivan', label: 'Boyar Dobrynya — Carpathian Bastion' }],
  town_port_jackson: [{ zoneQuestId: 'zq_aus_waramurungundi', label: 'Custodian Mirri — Rainbow Basin Guardian' }],
};

const SECONDARY_TOWN_PLAZA_SLOTS: Array<{ x: number; y: number }> = [
  { x: 14, y: 7 },
  { x: 10, y: 7 },
  { x: 14, y: 11 },
  { x: 10, y: 11 },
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

  // 9b. Secondary Regional & Bonus Quest Givers / Duelists (Town Central Square)
  const secondaryNpcs = SECONDARY_TOWN_QUEST_NPCS_BY_TOWN_ID[town.id] ?? [];
  secondaryNpcs.forEach((npc, idx) => {
    const slot = SECONDARY_TOWN_PLAZA_SLOTS[idx];
    if (!slot) return;
    nodes.push({
      id: `${town.id}_sec_npc_${idx}`,
      x: slot.x,
      y: slot.y,
      kind: 'npc',
      biome,
      label: npc.label,
      ...(npc.zoneQuestId ? { zoneQuestId: npc.zoneQuestId } : {}),
      ...(npc.duelistId ? { duelistId: npc.duelistId } : {}),
      townId: town.id,
    });
  });

  // 9c. Death — 4th Horseman Envoy (Always easy to locate inside Towns)
  nodes.push({
    id: `${town.id}_horseman_envoy`,
    x: 10,
    y: 8,
    kind: 'npc',
    biome,
    label: 'Death · 4th Horseman',
    townNpcRole: 'horseman_envoy',
    townId: town.id,
    npcSprite: 'death_fourth_horseman',
  });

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

  // In Thingvellir & The Geyser Forge (Iceland Level 250 Sanctuary), place the Tectonic Rift Ascension Altar
  if (town.id === 'town_thingvellir') {
    nodes.push({
      id: `${town.id}_tectonic_rift`,
      x: 12,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Tectonic Rift — Split Class & Unlock Ascension (Lv. 250)',
      townNpcRole: 'thingvellir_rift',
      townId: town.id,
      npcSprite: 'obsidian_pale_altar',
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

  const roadStyleForBiome: MapTileCell['roadStyle'] =
    biome === 'uk' || biome === 'europe' || biome === 'southern_europe' || biome === 'ancient_greece'
      ? 'cobblestone'
      : biome === 'scandinavia' || biome === 'greenland' || biome === 'eastern_europe' || biome === 'iceland'
        ? 'weathered_stone'
        : biome === 'mediterranean' || biome === 'africa' || biome === 'australia'
          ? 'sand_trail'
          : 'dirt';
  const outerBorderTile: TileType =
    biome === 'mediterranean'
      ? 'sand'
      : biome === 'australia'
        ? 'red_outback'
        : biome === 'south_america'
          ? 'jungle'
          : biome === 'japan'
            ? 'cherry_grove'
            : biome === 'scandinavia' || biome === 'greenland' || biome === 'eastern_europe'
              ? 'pine'
              : 'dense_forest';

  const mapGrid: MapTileCell[][] = Array.from({ length: TOWN_MAP_HEIGHT }, (_, y) =>
    Array.from({ length: TOWN_MAP_WIDTH }, (_, x) => {
      const isOuterBorder = x === 0 || y === 0 || x === TOWN_MAP_WIDTH - 1 || y === TOWN_MAP_HEIGHT - 1;
      const isSouthRoadOutside = (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 1;
      const isSouthGateOpening = (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 2;
      const isWallRing = x === 1 || y === 1 || x === TOWN_MAP_WIDTH - 2 || y === TOWN_MAP_HEIGHT - 2;

      if (isOuterBorder) {
        if (isSouthRoadOutside) {
          return { x, y, biome, tile: 'road', roadStyle: roadStyleForBiome, walkable: true };
        }
        return {
          x,
          y,
          biome,
          tile: outerBorderTile,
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
        return { x, y, biome, tile: 'road', roadStyle: roadStyleForBiome, walkable: true };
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
          roadStyle: isCentralSquare ? undefined : roadStyleForBiome,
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

export const PALE_BASTION_REALM_ID = 'realm_pale_bastion';
export const PALE_BASTION_SPAWN_POS = { x: 12, y: 12 };
export const PALE_BASTION_RETURN_POS = { x: 196, y: 29 };
export const PALE_BASTION_HALL_PORTAL_POS = { x: 12, y: 16 };

function buildPaleBastionRealmArea(): TownAreaData {
  const biome: BiomeId = 'iceland';
  const realmId = PALE_BASTION_REALM_ID;

  const nodes: WorldNode[] = [
    // 1. South Entrance — Pale Bastion Gate (Emerald rune portal set into the southern gothic archway)
    {
      id: `${realmId}_exit_gate`,
      x: PALE_BASTION_HALL_PORTAL_POS.x,
      y: PALE_BASTION_HALL_PORTAL_POS.y,
      kind: 'portal',
      biome,
      label: 'Pale Bastion Gate',
      portalTheme: 'pale_bastion',
      townId: realmId,
    },
    // 2. Center of the Main Hall — Summonable Bastion Training Altar
    {
      id: `${realmId}_training_dummy`,
      x: 12,
      y: 9,
      kind: 'npc',
      biome,
      label: 'Bastion Training Altar',
      townNpcRole: 'bastion_training_dummy',
      townId: realmId,
      npcSprite: 'obsidian_pale_altar',
    },
    // 3. North Apse — Pale Altar • Ascension (Gothic Reliquary Shrine)
    {
      id: `${realmId}_pale_altar`,
      x: 12,
      y: 3,
      kind: 'npc',
      biome,
      label: 'Pale Altar • Ascension',
      townNpcRole: 'bastion_altar',
      townId: realmId,
      npcSprite: 'obsidian_pale_altar',
    },
    // 4. North-West Room — Wing of Conquest (Conquest · Horse Rider)
    {
      id: `${realmId}_conquest_wing`,
      x: 5,
      y: 4,
      kind: 'npc',
      biome,
      label: 'Conquest · Horse Rider',
      townNpcRole: 'bastion_conquest_wing',
      townId: realmId,
      npcSprite: 'conquest_horse_rider',
    },
    // 5. Mid-West Room — Wing of War (War · 1st Horseman)
    {
      id: `${realmId}_war_pinnacle`,
      x: 5,
      y: 9,
      kind: 'npc',
      biome,
      label: 'War · 1st Horseman',
      townNpcRole: 'bastion_war_pinnacle',
      townId: realmId,
      npcSprite: 'war_horse_rider',
    },
    // 6. North-East Room — Wing of Famine (Blighted bone-white roots, Famine Horse Rider & Aether Reliquary)
    {
      id: `${realmId}_famine_wing`,
      x: 18,
      y: 4,
      kind: 'npc',
      biome,
      label: 'Famine · Horse Rider',
      townNpcRole: 'bastion_famine_wing',
      townId: realmId,
      npcSprite: 'famine_horse_rider',
    },
    {
      id: `${realmId}_aether_reliquary`,
      x: 20,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Aether Reliquary',
      townNpcRole: 'bastion_aether_reliquary',
      townId: realmId,
      npcSprite: 'npc_stronghold_steward',
    },
    // 7. Mid-East Room — Wing of Death (Death · 4th Horseman)
    {
      id: `${realmId}_death_throne`,
      x: 18,
      y: 9,
      kind: 'npc',
      biome,
      label: 'Death · 4th Horseman',
      townNpcRole: 'bastion_death_throne',
      townId: realmId,
      npcSprite: 'death_fourth_horseman',
    },
    // 8. South-West Room — Stronghold Wings Hall (Soul-Crucible, Hall of Reaped Trophies & Stygian Vaults)
    {
      id: `${realmId}_stronghold_wings`,
      x: 5,
      y: 14,
      kind: 'npc',
      biome,
      label: 'Stronghold Wings Hall',
      townNpcRole: 'bastion_wings',
      townId: realmId,
      npcSprite: 'npc_stronghold_steward',
    },
    // 9. South-East Room — Runic Affix Crafting Forge (Runic Affix Bench / Anvil & Rune-Braziers)
    {
      id: `${realmId}_affix_bench`,
      x: 18,
      y: 14,
      kind: 'npc',
      biome,
      label: 'Runic Affix Crafting Forge',
      townNpcRole: 'bastion_crafting',
      townId: realmId,
      npcSprite: 'duelist_imperial_tactician',
    },
    // 10. North Nave Sanctuary Shrine — Font of Lucent Light
    {
      id: `${realmId}_lucent_font`,
      x: 10,
      y: 4,
      kind: 'shrine',
      biome,
      label: 'Font of Lucent Light (Sanctuary Restore)',
      townId: realmId,
    },
  ];

  // Dedicated pale-ivory gothic shrines & wing centerpieces anchored inside each physical room
  const roomCenterpieceCoords = new Set<string>([
    '12,2',  // North Apse: Pale Altar • Ascension Reliquary
    '4,3',   // North-West Room: Wing of Conquest Shrine
    '4,8',   // Mid-West Room: Wing of War Chamber
    '4,13',  // South-West Room: Stronghold Wings Hall (Soul-Crucible, Trophies, Vaults)
    '19,3',  // North-East Room: Wing of Famine Blighted Shrine
    '19,8',  // Mid-East Room: Wing of Death Ossuary
    '19,13', // South-East Room: Runic Affix Crafting Forge Bench & Anvil
  ]);

  // Structured walled central-spine interior partitions with open arched doorways at y=4..5, y=8..9, y=12..13
  const isInteriorPartitionWall = (x: number, y: number): boolean => {
    // West & East Grand Nave colonnade walls (open at doorways y=4..5, y=8..9, y=12..13)
    if ((x === 8 || x === 16) && y >= 2 && y <= 15) {
      const isDoorway = y === 4 || y === 5 || y === 8 || y === 9 || y === 12 || y === 13;
      return !isDoorway;
    }
    // Horizontal stone walls dividing the 3 West rooms & 3 East rooms
    if ((y === 6 || y === 11) && ((x >= 2 && x <= 7) || (x >= 17 && x <= 21))) {
      return true;
    }
    return false;
  };

  const mapGrid: MapTileCell[][] = Array.from({ length: TOWN_MAP_HEIGHT }, (_, y) =>
    Array.from({ length: TOWN_MAP_WIDTH }, (_, x) => {
      const isOuterBorder =
        x === 0 || y === 0 || x === TOWN_MAP_WIDTH - 1 || y === TOWN_MAP_HEIGHT - 1;
      const isWallRing =
        x === 1 || y === 1 || x === TOWN_MAP_WIDTH - 2 || y === TOWN_MAP_HEIGHT - 2;
      const isSouthGatePortal =
        x === PALE_BASTION_HALL_PORTAL_POS.x && y === PALE_BASTION_HALL_PORTAL_POS.y;

      if (isOuterBorder) {
        // Deep shadow and swirling pale-emerald Throne World mist surrounding the walled citadel
        return { x, y, biome, tile: 'water', walkable: false };
      }

      if (isSouthGatePortal) {
        return { x, y, biome, tile: 'portal', walkable: true };
      }

      if (isWallRing || isInteriorPartitionWall(x, y)) {
        return { x, y, biome, tile: 'building', walkable: false };
      }

      if (x === 10 && y === 4) {
        return { x, y, biome, tile: 'shrine', walkable: true };
      }

      if (roomCenterpieceCoords.has(`${x},${y}`)) {
        return { x, y, biome, tile: 'building', walkable: false };
      }

      // Grand Central Nave (x: 9..15) and Arched Wing Thresholds
      const isCentralSpine = x >= 9 && x <= 15 && y >= 2 && y <= 15;
      const isWingDoorway =
        (x === 8 || x === 16) && (y === 4 || y === 5 || y === 8 || y === 9 || y === 12 || y === 13);
      if (isCentralSpine || isWingDoorway) {
        return { x, y, biome, tile: 'forum', walkable: true };
      }

      return { x, y, biome, tile: 'road', walkable: true };
    })
  );

  const fullFogGrid: number[][] = Array.from({ length: TOWN_MAP_HEIGHT }, () =>
    Array.from({ length: TOWN_MAP_WIDTH }, () => 2)
  );

  return {
    town: {
      id: realmId,
      name: 'The Pale Bastion',
      subtitle: 'Throne World Citadel of the Four Horsemen',
      biomeId: 'iceland',
      centerX: PALE_BASTION_RETURN_POS.x,
      centerY: PALE_BASTION_RETURN_POS.y,
      safeRadius: 12,
      tierHint: 10,
      loreSummary:
        'A walled pale-ivory gothic citadel lined with crimson hedges and gold-emerald inlays amid swirling Throne World mist, anchored by the Grand Nave, the central Bastion Training Altar, Pale Altar Ascension, the Four Horsemen Wings, Stronghold Wings Hall, and the Runic Affix Crafting Forge.',
      innkeeperName: 'Warden of the Pale Gate',
      merchantName: 'Soul-Crucible Architect',
    },
    mapGrid,
    fullFogGrid,
    nodes,
  };
}

export const PALE_BASTION_REALM_AREA: TownAreaData = buildPaleBastionRealmArea();

export const ASTRAL_SPIRE_REALM_ID = 'realm_astral_spire';
export const ASTRAL_SPIRE_SPAWN_POS = { x: 12, y: 14 };
export const ASTRAL_SPIRE_RETURN_POS = { x: 410, y: 59 };

function buildAstralSpireRealmArea(): TownAreaData {
  const biome: BiomeId = 'japan';
  const realmId = ASTRAL_SPIRE_REALM_ID;

  const nodes: WorldNode[] = [
    // 1. North Star-Archive Observatory Dais — Aquarius, Celestial Leader
    {
      id: `${realmId}_aquarius`,
      x: 12,
      y: 5,
      kind: 'npc',
      biome,
      label: 'Aquarius — Celestial Warden of the Astral Archive',
      townNpcRole: 'astral_aquarius',
      townId: realmId,
      npcSprite: 'mage_t4_archmage',
    },
    // 1b. Orin, Keeper of the Star-Bell — Act 9 Friendly NPC unlocking Zodiac Constellation Tree & Act 10
    {
      id: `${realmId}_orin`,
      x: 12,
      y: 7,
      kind: 'npc',
      biome,
      label: 'Orin, Keeper of the Star-Bell — Zodiac Constellation & Act 10 Envoy',
      townNpcRole: 'astral_orin',
      townId: realmId,
      npcSprite: 'mage_t2_starreader',
    },
    // 2. West Pavilion — Astral Constellation Web Observatory
    {
      id: `${realmId}_constellation_web`,
      x: 6,
      y: 7,
      kind: 'npc',
      biome,
      label: 'Constellation Web Observatory — Star Nodes & Glyphs',
      townNpcRole: 'astral_constellation',
      townId: realmId,
      npcSprite: 'mage_t2_starreader',
    },
    // 3. East Pavilion — Astral Star-Rift Orrery
    {
      id: `${realmId}_rift_orrery`,
      x: 17,
      y: 7,
      kind: 'npc',
      biome,
      label: 'Astral Star-Rift Orrery — Stygian Soul-Rifts',
      townNpcRole: 'astral_rift_orrery',
      townId: realmId,
      npcSprite: 'mage_t5_archon',
    },
    // 4. Central Courtyard Spire — The Shattered Gauntlet Entrance
    {
      id: `${realmId}_shattered_gauntlet`,
      x: 12,
      y: 10,
      kind: 'npc',
      biome,
      label: 'The Shattered Gauntlet — Endless Astral Spire (Floors 1–100+)',
      townNpcRole: 'astral_gauntlet',
      townId: realmId,
      npcSprite: 'obsidian_pale_altar',
    },
    // 5. West Courtyard Shrine — Well of Astral Starlight (Sanctuary Healing)
    {
      id: `${realmId}_starlight_well`,
      x: 9,
      y: 11,
      kind: 'shrine',
      biome,
      label: 'Well of Astral Starlight (Sanctuary Restore)',
      townId: realmId,
    },
    // 6. South Astral Return Teleport Gate (Back to Japan)
    {
      id: `${realmId}_exit_gate`,
      x: TOWN_EXIT_GATE_POS.x,
      y: TOWN_EXIT_GATE_POS.y,
      kind: 'portal',
      biome,
      label: 'Japan Return Gate (Exit Astral Archive)',
      portalTheme: 'astral_spire',
      townId: realmId,
    },
  ];

  const buildingCoords = new Set<string>([
    '12,3',  // Astral Archive Grand Star-Citadel behind Aquarius
    '6,6',   // West Building: Constellation Web Observatory
    '17,6',  // East Building: Astral Star-Rift Orrery
    '12,9',  // Central Courtyard Obelisk: The Shattered Gauntlet
    '5,12',  // Southwest Celestial Turret
    '18,12', // Southeast Celestial Turret
    '9,4',   // North-West Observatory Buttress
    '15,4',  // North-East Observatory Buttress
  ]);

  const mapGrid: MapTileCell[][] = Array.from({ length: TOWN_MAP_HEIGHT }, (_, y) =>
    Array.from({ length: TOWN_MAP_WIDTH }, (_, x) => {
      const isOuterBorder =
        x === 0 || y === 0 || x === TOWN_MAP_WIDTH - 1 || y === TOWN_MAP_HEIGHT - 1;
      const isSouthRoadOutside =
        (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 1;
      const isSouthGateOpening =
        (x === 11 || x === 12 || x === 13) && y === TOWN_MAP_HEIGHT - 2;
      const isWallRing =
        x === 1 || y === 1 || x === TOWN_MAP_WIDTH - 2 || y === TOWN_MAP_HEIGHT - 2;

      if (isOuterBorder) {
        if (isSouthRoadOutside) {
          return { x, y, biome, tile: 'road', walkable: true };
        }
        return { x, y, biome, tile: 'water', walkable: false };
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

      if (x === 9 && y === 11) {
        return { x, y, biome, tile: 'shrine', walkable: true };
      }

      if (buildingCoords.has(`${x},${y}`)) {
        return { x, y, biome, tile: 'building', walkable: false };
      }

      // Corner purple space-nebula starlight chasms framing the floating archive island
      const isStarVoidPool =
        ((x >= 3 && x <= 4) || (x >= 19 && x <= 20)) &&
        ((y >= 3 && y <= 5) || (y >= 13 && y <= 14));
      if (isStarVoidPool) {
        return { x, y, biome, tile: 'water', walkable: false };
      }

      const isGrandNave = x >= 10 && x <= 14 && y >= 5 && y <= 15;
      const isTransect = y >= 7 && y <= 10 && x >= 5 && x <= 18;
      if (isGrandNave || isTransect) {
        return { x, y, biome, tile: 'forum', walkable: true };
      }

      return { x, y, biome, tile: 'road', walkable: true };
    })
  );

  const fullFogGrid: number[][] = Array.from({ length: TOWN_MAP_HEIGHT }, () =>
    Array.from({ length: TOWN_MAP_WIDTH }, () => 2)
  );

  return {
    town: {
      id: realmId,
      name: 'The Astral Archive',
      subtitle: 'Celestial Observatory of Orin & Aquarius',
      biomeId: 'japan',
      centerX: ASTRAL_SPIRE_RETURN_POS.x,
      centerY: ASTRAL_SPIRE_RETURN_POS.y,
      safeRadius: 12,
      tierHint: 7,
      loreSummary:
        'A suspended observatory floating in starlight above Hokkaido where Orin, Keeper of the Star-Bell, rings the chimes to awaken the Zodiac Constellation Tree and open Act 10.',
      innkeeperName: 'Orin, Keeper of the Star-Bell',
      merchantName: 'Astral Archivist',
    },
    mapGrid,
    fullFogGrid,
    nodes,
  };
}

export const ASTRAL_SPIRE_REALM_AREA: TownAreaData = buildAstralSpireRealmArea();

export const TOWN_AREAS: TownAreaData[] = SAFE_TOWNS.map(buildTownArea);

export const TOWN_AREAS_BY_ID: Record<string, TownAreaData> = Object.fromEntries(
  TOWN_AREAS.map((area) => [area.town.id, area])
);

export function getTownAreaById(townId: string | null | undefined): TownAreaData | null {
  if (!townId) return null;
  if (townId === PALE_BASTION_REALM_ID) return PALE_BASTION_REALM_AREA;
  if (townId === ASTRAL_SPIRE_REALM_ID) return ASTRAL_SPIRE_REALM_AREA;
  const resolved = resolveSafeTownId(townId);
  return TOWN_AREAS_BY_ID[resolved] ?? null;
}
