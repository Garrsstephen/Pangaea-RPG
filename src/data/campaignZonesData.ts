import type { BiomeId, TileType, OverworldObstacleKind } from './worldData';

export type CampaignActId = 1 | 2 | 3 | 4 | 5;

export type ZoneLayoutArchetypeId =
  | 'forest_corridors'
  | 'marsh_causeways'
  | 'ruined_courtyard'
  | 'coastal_cliffs'
  | 'alpine_switchbacks'
  | 'gothic_citadel'
  | 'sunken_forum'
  | 'river_mounds'
  | 'cenote_catacombs'
  | 'sun_terraces'
  | 'canyon_geoglyphs'
  | 'delta_sanctuary'
  | 'obelisk_vaults'
  | 'savanna_enclosure'
  | 'stepwell_pass'
  | 'volcanic_caldera';

export interface ZoneExitLink {
  id: string;
  label: string;
  targetKind: 'zone' | 'town';
  targetId: string;
  /** Compass slot in the 32x24 blueprint ('S' = entry/south, 'N' = north/far, 'E' = east wing, 'W' = west wing) */
  slot: 'S' | 'N' | 'E' | 'W';
  /** Optional minimum tier recommendation badge */
  tierBadge?: string;
}

export interface CampaignZoneDef {
  id: string;
  act: CampaignActId;
  actTitle: string;
  name: string;
  subtitle: string;
  biomeId: BiomeId;
  minTier: number;
  maxTier: number;
  /** Linked Town Hub for this region */
  townHubId: string;
  layoutArchetype: ZoneLayoutArchetypeId;
  /** Primary ground floor tile */
  groundTile: TileType;
  /** Secondary accent floor tile for courtyards & side rooms */
  accentTile: TileType;
  /** Road / causeway tile */
  roadTile: TileType;
  /** Primary solid 2.5D perimeter & room divider obstacle */
  primaryObstacle: OverworldObstacleKind;
  /** Secondary interior cover obstacle (pillars, boulders, hedges) */
  secondaryObstacle: OverworldObstacleKind;
  /** Whether border chasms render as water/sea or cliff/void */
  chasmStyle: 'water' | 'chasm' | 'lava';
  /** Subtle ambient regional atmosphere tint overlaid on the 2.5D canvas */
  ambientTintRgba: string;
  accentHex: string;
  loreBlurb: string;
  /** Peaceful threshold zone with zero hostile spawns (e.g. Iceland Basalt Gate) */
  isPeaceful?: boolean;
  /** Connected towns & adjacent themed zones */
  exits: ZoneExitLink[];
  /** Existing WORLD_NODES / GREECE_NODES IDs routed directly into this themed zone */
  nodeIds: string[];
  /** Optional Regional Boss IDs (from WORLD_NODES/GREECE_NODES enemyId) staged in the Boss Sanctum */
  bossEnemyIds: string[];
  /** Optional Nocturnal Boss IDs (spawn at night in this zone) */
  nightBossEnemyIds?: string[];
  /** Optional Regional Champion title prefix for the zone's patrolling Elite Champion */
  championTitle: string;
  /** Target pack count inside this 32x24 zone */
  packCount: number;
  /** Optional World Atlas pin coordinates (for visual mapping on WorldAtlasView) */
  atlasPos: { x: number; y: number };
}

export const CAMPAIGN_ACTS: { act: CampaignActId; title: string; subtitle: string; tierRange: string }[] = [
  { act: 1, title: 'Act I · Northern Isles & Fjords', subtitle: 'Albion, Scandinavia, Greenland & Iceland Threshold', tierRange: 'Tier 1 – 4' },
  { act: 2, title: 'Act II · Imperial Roads & Atlantis', subtitle: 'Continental Europe, Rome & Sunken Archipelago', tierRange: 'Tier 3 – 6' },
  { act: 3, title: 'Act III · Americas & Nile-Sumer', subtitle: 'Turtle Island, Tawantinsuyu & Mediterranean Delta', tierRange: 'Tier 3 – 9' },
  { act: 4, title: 'Act IV · Carpathia, Savanna & Silk Road', subtitle: 'Eastern Europe & Russia, Sub-Saharan Africa & Asia', tierRange: 'Tier 6 – 10' },
  { act: 5, title: 'Act V · Volcanic Rim, Outback & Spire', subtitle: 'Yamato Isles, Red Outback & Shattered Gauntlet Spire', tierRange: 'Tier 7 – 10' },
];

export const CAMPAIGN_ZONES: CampaignZoneDef[] = [
  // =========================================================================
  // ACT I — ALBION, SCANDINAVIA, GREENLAND & ICELAND
  // =========================================================================
  {
    id: 'zone_uk_downs',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Salisbury Stone-Downs',
    subtitle: 'Misty Megalithic Corridors & Celtic Ruins',
    biomeId: 'uk',
    minTier: 1,
    maxTier: 1,
    townHubId: 'town_londinium',
    layoutArchetype: 'forest_corridors',
    groundTile: 'meadow',
    accentTile: 'stone_circle',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(26, 72, 54, 0.14)',
    accentHex: '#2FB573',
    loreBlurb:
      'Ancient sarsen arches and briar-hedged causeways wind north from Londinium toward Stonehenge and the Channel crossing.',
    exits: [
      { id: 'exit-uk-downs-town', label: 'Londinium Town Hub', targetKind: 'town', targetId: 'town_londinium', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-uk-downs-highlands', label: 'Caledonian Barrow-Mires', targetKind: 'zone', targetId: 'zone_uk_highlands', slot: 'N', tierBadge: 'T2' },
      { id: 'exit-uk-downs-europe', label: 'Dover Crossing → Black Forest', targetKind: 'zone', targetId: 'zone_europe_gaul', slot: 'E', tierBadge: 'T3–T4' },
      { id: 'exit-uk-downs-scand', label: 'North Sea → Jelling Fjord-Pass', targetKind: 'zone', targetId: 'zone_scand_fjords', slot: 'W', tierBadge: 'T2–T3' },
    ],
    nodeIds: ['ob-uk', 'sh-uk', 'taweret-onboarding', 'shop-uk', 'chest-uk-downs', 'zq-uk-boudica', 'duelist-uk'],
    bossEnemyIds: ['cernunnos_boss'],
    championTitle: 'Woad War-Chieftain',
    packCount: 5,
    atlasPos: { x: 204, y: 62 },
  },
  {
    id: 'zone_uk_highlands',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Caledonian Barrow-Mires',
    subtitle: 'Peat Causeways, Standing Cairns & Highland Crags',
    biomeId: 'uk',
    minTier: 2,
    maxTier: 2,
    townHubId: 'town_londinium',
    layoutArchetype: 'marsh_causeways',
    groundTile: 'meadow',
    accentTile: 'reed',
    roadTile: 'road',
    primaryObstacle: 'hedge_wall',
    secondaryObstacle: 'boulder',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(18, 56, 48, 0.18)',
    accentHex: '#34D399',
    loreBlurb:
      'Mist-drenched cairn corridors and sunken peat bridges guard the ancient druidic reliquary and Balor’s storm-crag.',
    exits: [
      { id: 'exit-uk-highlands-downs', label: 'Salisbury Stone-Downs', targetKind: 'zone', targetId: 'zone_uk_downs', slot: 'S', tierBadge: 'T1' },
      { id: 'exit-uk-highlands-scand', label: 'Fjord Ferry → Jelling Fjord-Pass', targetKind: 'zone', targetId: 'zone_scand_fjords', slot: 'N', tierBadge: 'T2–T3' },
    ],
    nodeIds: ['chest-uk-ridge', 'zq-uk-merlin', 'portal-realm-stonehenge'],
    bossEnemyIds: ['balor_boss'],
    nightBossEnemyIds: ['black_shuck_boss'],
    championTitle: 'Highland Cairn-Reaver',
    packCount: 5,
    atlasPos: { x: 198, y: 49 },
  },
  {
    id: 'zone_scand_fjords',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Jelling Fjord-Pass',
    subtitle: 'Boreal Timber Bridges & Runestone Chokepoints',
    biomeId: 'scandinavia',
    minTier: 2,
    maxTier: 3,
    townHubId: 'town_nidaros',
    layoutArchetype: 'coastal_cliffs',
    groundTile: 'pine',
    accentTile: 'tundra',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'boulder',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(20, 62, 92, 0.16)',
    accentHex: '#38BDF8',
    loreBlurb:
      'Frost-rimmed sea-cliffs and runecarved bridges funnel Norse raiding parties from Nidaros toward the Uppsala glacier ridges.',
    exits: [
      { id: 'exit-scand-fjords-town', label: 'Nidaros Town Hub', targetKind: 'town', targetId: 'town_nidaros', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-scand-fjords-uppsala', label: 'Uppsala Frost-Sanctum', targetKind: 'zone', targetId: 'zone_scand_uppsala', slot: 'N', tierBadge: 'T3–T4' },
      { id: 'exit-scand-fjords-uk', label: 'Return → Salisbury Stone-Downs', targetKind: 'zone', targetId: 'zone_uk_downs', slot: 'W', tierBadge: 'T1' },
      { id: 'exit-scand-fjords-greenland', label: 'Arctic Crossing → Thule Glaciers', targetKind: 'zone', targetId: 'zone_greenland_ice', slot: 'E', tierBadge: 'T2–T3' },
    ],
    nodeIds: ['ob-scand', 'shop-scand', 'chest-scand-fjord', 'zq-scand-eyvind', 'duelist-scand'],
    bossEnemyIds: ['fenrir_boss'],
    championTitle: 'Jomsviking Jarl',
    packCount: 6,
    atlasPos: { x: 242, y: 31 },
  },
  {
    id: 'zone_scand_uppsala',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Uppsala Frost-Sanctum',
    subtitle: 'Glacial Switchbacks & Elder Runestone Courtyard',
    biomeId: 'scandinavia',
    minTier: 3,
    maxTier: 4,
    townHubId: 'town_nidaros',
    layoutArchetype: 'alpine_switchbacks',
    groundTile: 'tundra',
    accentTile: 'pine',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(24, 78, 120, 0.2)',
    accentHex: '#7DD3FC',
    loreBlurb:
      'High frost-walled ravines surround the Sacred Grove of Uppsala, where Jörmungandr coils beneath the Valhalla portal anchor.',
    exits: [
      { id: 'exit-scand-uppsala-fjords', label: 'Jelling Fjord-Pass', targetKind: 'zone', targetId: 'zone_scand_fjords', slot: 'S', tierBadge: 'T2–T3' },
      { id: 'exit-scand-uppsala-eeurope', label: 'Baltic Ice-Road → Ural Frost-Taiga', targetKind: 'zone', targetId: 'zone_eeurope_taiga', slot: 'E', tierBadge: 'T8–T10' },
    ],
    nodeIds: ['sh-scand', 'zq-scand-sigrid', 'portal-realm-valhalla'],
    bossEnemyIds: ['jormungandr_boss'],
    nightBossEnemyIds: ['nattmara_boss'],
    championTitle: 'Valkyrie Shield-Captain',
    packCount: 6,
    atlasPos: { x: 254, y: 20 },
  },
  {
    id: 'zone_greenland_ice',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Thule Glacier-Fjords',
    subtitle: 'Aurora Ice-Shelves & Basalt Crevasses',
    biomeId: 'greenland',
    minTier: 2,
    maxTier: 3,
    townHubId: 'town_brattahlid',
    layoutArchetype: 'coastal_cliffs',
    groundTile: 'tundra',
    accentTile: 'tundra',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'boulder',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(30, 92, 132, 0.19)',
    accentHex: '#7DD3FC',
    loreBlurb:
      'Aurora-lit ice corridors and narrow whale-bone crossings wind between frozen fjords toward the Niflheim anchor.',
    exits: [
      { id: 'exit-greenland-town', label: 'Brattahlíð Town Hub', targetKind: 'town', targetId: 'town_brattahlid', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-greenland-iceland', label: 'Basalt Gate → Iceland Threshold', targetKind: 'zone', targetId: 'zone_iceland_gate', slot: 'E', tierBadge: 'Sanctuary' },
      { id: 'exit-greenland-na', label: 'Vinland Crossing → Cahokia Mounds', targetKind: 'zone', targetId: 'zone_na_mounds', slot: 'W', tierBadge: 'T3–T4' },
      { id: 'exit-greenland-scand', label: 'Return → Jelling Fjord-Pass', targetKind: 'zone', targetId: 'zone_scand_fjords', slot: 'N', tierBadge: 'T2–T3' },
    ],
    nodeIds: ['ob-greenland', 'sh-greenland', 'shop-greenland', 'chest-greenland-ice', 'zq-greenland-tornaq', 'duelist-greenland', 'portal-realm-niflheim'],
    bossEnemyIds: ['torngarsuk_boss'],
    nightBossEnemyIds: ['qivittoq_wraith_boss'],
    championTitle: 'Glacier Wight-Lord',
    packCount: 6,
    atlasPos: { x: 151, y: 28 },
  },
  {
    id: 'zone_iceland_gate',
    act: 1,
    actTitle: 'Act I · Northern Isles',
    name: 'Reykjavík Basalt Threshold',
    subtitle: 'Peaceful Obsidian Sanctuary · Pale Bastion Gate',
    biomeId: 'iceland',
    minTier: 1,
    maxTier: 1,
    townHubId: 'town_brattahlid',
    layoutArchetype: 'ruined_courtyard',
    groundTile: 'tundra',
    accentTile: 'forum',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(110, 180, 175, 0.14)',
    accentHex: '#A7F3D0',
    loreBlurb:
      'A silent obsidian basalt sanctuary devoid of hostile beasts, housing only the sealed Pale Bastion Pinnacle Gate.',
    isPeaceful: true,
    exits: [
      { id: 'exit-iceland-greenland', label: 'Thule Glacier-Fjords', targetKind: 'zone', targetId: 'zone_greenland_ice', slot: 'W', tierBadge: 'T2–T3' },
      { id: 'exit-iceland-uk', label: 'Salisbury Stone-Downs', targetKind: 'zone', targetId: 'zone_uk_downs', slot: 'S', tierBadge: 'T1' },
    ],
    nodeIds: ['portal-to-pale-bastion'],
    bossEnemyIds: [],
    championTitle: 'Basalt Sentinel',
    packCount: 0,
    atlasPos: { x: 196, y: 30 },
  },

  // =========================================================================
  // ACT II — CONTINENTAL EUROPE, ROME & ATLANTIS
  // =========================================================================
  {
    id: 'zone_europe_gaul',
    act: 2,
    actTitle: 'Act II · Imperial Roads',
    name: 'Black Forest & Carnac Ruins',
    subtitle: 'Hedge Labyrinths, Menhir Clearings & Roman Ways',
    biomeId: 'europe',
    minTier: 3,
    maxTier: 4,
    townHubId: 'town_lutetia',
    layoutArchetype: 'forest_corridors',
    groundTile: 'meadow',
    accentTile: 'stone_circle',
    roadTile: 'road',
    primaryObstacle: 'hedge_wall',
    secondaryObstacle: 'ruin_wall',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(64, 46, 22, 0.15)',
    accentHex: '#E07A38',
    loreBlurb:
      'Sun-dappled Schwarzwald timber walls and shattered Breton menhirs frame the Gallic approaches east of Lutetia.',
    exits: [
      { id: 'exit-eu-gaul-town', label: 'Lutetia Town Hub', targetKind: 'town', targetId: 'town_lutetia', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-eu-gaul-alps', label: 'Alpine Aqueduct Pass', targetKind: 'zone', targetId: 'zone_europe_alps', slot: 'N', tierBadge: 'T4–T5' },
      { id: 'exit-eu-gaul-uk', label: 'Channel Ferry → Salisbury Downs', targetKind: 'zone', targetId: 'zone_uk_downs', slot: 'W', tierBadge: 'T1' },
    ],
    nodeIds: ['ob-europe', 'shop-europe', 'chest-europe-road', 'zq-europe-vercingetorix', 'duelist-europe'],
    bossEnemyIds: ['hercynian_boar_boss'],
    championTitle: 'Gallic Iron-Chieftain',
    packCount: 6,
    atlasPos: { x: 242, y: 63 },
  },
  {
    id: 'zone_europe_alps',
    act: 2,
    actTitle: 'Act II · Imperial Roads',
    name: 'Alpine Aqueduct Pass',
    subtitle: 'High Stone Viaducts, Mountain Chokepoints & Ruins',
    biomeId: 'europe',
    minTier: 4,
    maxTier: 5,
    townHubId: 'town_lutetia',
    layoutArchetype: 'alpine_switchbacks',
    groundTile: 'meadow',
    accentTile: 'forum',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(84, 58, 36, 0.15)',
    accentHex: '#F59E0B',
    loreBlurb:
      'Broken Roman aqueduct arches span sheer Alpine cliffs leading south to Roma and east toward cursed Carpathia.',
    exits: [
      { id: 'exit-eu-alps-gaul', label: 'Black Forest & Carnac Ruins', targetKind: 'zone', targetId: 'zone_europe_gaul', slot: 'W', tierBadge: 'T3–T4' },
      { id: 'exit-eu-alps-roma', label: 'Appian Colonnades (Italy)', targetKind: 'zone', targetId: 'zone_seurope_appian', slot: 'S', tierBadge: 'T4–T5' },
      { id: 'exit-eu-alps-carpathia', label: 'Danube Gate → Carpathian Blood-Mires', targetKind: 'zone', targetId: 'zone_eeurope_carpathia', slot: 'E', tierBadge: 'T7–T8' },
    ],
    nodeIds: ['sh-europe', 'zq-europe-hildegard', 'portal-realm-iron-wood'],
    bossEnemyIds: ['chimera_boss'],
    nightBossEnemyIds: ['leshy_nightmare_boss'],
    championTitle: 'Alpine Legion-Tribune',
    packCount: 6,
    atlasPos: { x: 263, y: 58 },
  },
  {
    id: 'zone_seurope_appian',
    act: 2,
    actTitle: 'Act II · Imperial Roads',
    name: 'Appian Colonnades & Forum',
    subtitle: 'Travertine Courtyards, Cypress Walls & Triumphal Arches',
    biomeId: 'southern_europe',
    minTier: 4,
    maxTier: 5,
    townHubId: 'town_roma',
    layoutArchetype: 'ruined_courtyard',
    groundTile: 'forum',
    accentTile: 'meadow',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(130, 82, 24, 0.14)',
    accentHex: '#F59E0B',
    loreBlurb:
      'Sun-warmed marble colonnades and fortified Senate courtyards ring the Via Appia outside Roma’s sanctuary gates.',
    exits: [
      { id: 'exit-seu-appian-town', label: 'Roma Town Hub', targetKind: 'town', targetId: 'town_roma', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-seu-appian-vesuvius', label: 'Campanian Rift & Brundisium', targetKind: 'zone', targetId: 'zone_seurope_vesuvius', slot: 'E', tierBadge: 'T5–T6' },
      { id: 'exit-seu-appian-alps', label: 'Alpine Aqueduct Pass', targetKind: 'zone', targetId: 'zone_europe_alps', slot: 'N', tierBadge: 'T4–T5' },
    ],
    nodeIds: ['ob-southern-europe', 'sh-southern-europe', 'shop-southern-europe', 'chest-southern-europe-forum', 'zq-seurope-praetor', 'duelist-southern-europe', 'portal-realm-marble-pantheon'],
    bossEnemyIds: ['mars_champion_boss'],
    championTitle: 'Praetorian Legate',
    packCount: 6,
    atlasPos: { x: 257, y: 75 },
  },
  {
    id: 'zone_seurope_vesuvius',
    act: 2,
    actTitle: 'Act II · Imperial Roads',
    name: 'Campanian Rift & Brundisium',
    subtitle: 'Volcanic Ash Trenches & The Aegean Rift Archway',
    biomeId: 'southern_europe',
    minTier: 5,
    maxTier: 6,
    townHubId: 'town_roma',
    layoutArchetype: 'volcanic_caldera',
    groundTile: 'sand',
    accentTile: 'forum',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'boulder',
    chasmStyle: 'lava',
    ambientTintRgba: 'rgba(148, 52, 22, 0.18)',
    accentHex: '#FB923C',
    loreBlurb:
      'Smoldering Vesuvian vents border the harbor road to Brundisium, where the Aegean Rift Archway opens into Sunken Atlantis.',
    exits: [
      { id: 'exit-seu-vesuvius-appian', label: 'Appian Colonnades & Forum', targetKind: 'zone', targetId: 'zone_seurope_appian', slot: 'W', tierBadge: 'T4–T5' },
      { id: 'exit-seu-vesuvius-atlantis', label: 'Aegean Rift → Sunken Atlantis', targetKind: 'zone', targetId: 'zone_atlantis_outer', slot: 'E', tierBadge: 'T1–T5' },
      { id: 'exit-seu-vesuvius-med', label: 'Alexandria Galley → Nile Delta', targetKind: 'zone', targetId: 'zone_med_delta', slot: 'S', tierBadge: 'T5–T7' },
    ],
    nodeIds: ['zq-seurope-sibyl'],
    bossEnemyIds: ['vulcan_titan_boss'],
    nightBossEnemyIds: ['striga_noctis_boss'],
    championTitle: 'Vesuvian Forge-Centurion',
    packCount: 6,
    atlasPos: { x: 266, y: 82 },
  },
  {
    id: 'zone_atlantis_outer',
    act: 2,
    actTitle: 'Act II · Sunken Atlantis',
    name: 'Sunken Marble Plazas',
    subtitle: 'Tidal Aqueducts, Coral Basins & Orichalcum Forum',
    biomeId: 'ancient_greece',
    minTier: 1,
    maxTier: 5,
    townHubId: 'town_roma',
    layoutArchetype: 'sunken_forum',
    groundTile: 'forum',
    accentTile: 'sand',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(14, 116, 144, 0.18)',
    accentHex: '#2DD4BF',
    loreBlurb:
      'White-and-gold Atlantean causeways rise above bioluminescent kelp basins, patrolled by sunken hoplites and tidal serpents.',
    exits: [
      { id: 'exit-atlantis-outer-rome', label: 'Return → Campanian Rift', targetKind: 'zone', targetId: 'zone_seurope_vesuvius', slot: 'S', tierBadge: 'T5–T6' },
      { id: 'exit-atlantis-outer-abyss', label: 'Flooded Orichalcum Abyss', targetKind: 'zone', targetId: 'zone_atlantis_abyss', slot: 'N', tierBadge: 'T6–T10' },
    ],
    nodeIds: ['sh-greece-ithaca', 'ob-greece-delos', 'shop-greece', 'duelist-greece', 'sh-greece-delphi', 'chest-greece-sparta', 'zq-greece-eurycleia'],
    bossEnemyIds: ['greek_boss_t3_palladium', 'greek_boss_t5_leonidas'],
    championTitle: 'Atlantean Phalanx-Champion',
    packCount: 6,
    atlasPos: { x: 274, y: 85 },
  },
  {
    id: 'zone_atlantis_abyss',
    act: 2,
    actTitle: 'Act II · Sunken Atlantis',
    name: 'Flooded Orichalcum Abyss',
    subtitle: "Submerged Labyrinth & Poseidon's Sunken Palace",
    biomeId: 'ancient_greece',
    minTier: 6,
    maxTier: 10,
    townHubId: 'town_roma',
    layoutArchetype: 'obelisk_vaults',
    groundTile: 'labyrinth',
    accentTile: 'forum',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(15, 76, 129, 0.24)',
    accentHex: '#38BDF8',
    loreBlurb:
      'Deep-trench vaults spiral into the sunken labyrinth and Poseidon’s golden abyssal throne.',
    exits: [
      { id: 'exit-atlantis-abyss-outer', label: 'Sunken Marble Plazas', targetKind: 'zone', targetId: 'zone_atlantis_outer', slot: 'S', tierBadge: 'T1–T5' },
    ],
    nodeIds: ['ob-greece-knossos', 'chest-greece-aeaea', 'sh-greece-styx', 'ob-greece-olympus', 'zq-greece-chiron'],
    bossEnemyIds: ['greek_boss_t7_asterion', 'greek_boss_t10_typhon', 'immortal_poseidon'],
    nightBossEnemyIds: ['nyx_erebus_boss'],
    championTitle: 'Abyssal Tide-Caller Champion',
    packCount: 7,
    atlasPos: { x: 278, y: 88 },
  },

  // =========================================================================
  // ACT III — THE AMERICAS & NILE-MEDITERRANEAN
  // =========================================================================
  {
    id: 'zone_na_mounds',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Cahokia River-Mounds',
    subtitle: 'Cedar Palisades, Terraced Mounds & Great River Prairies',
    biomeId: 'north_america',
    minTier: 3,
    maxTier: 4,
    townHubId: 'town_cahokia',
    layoutArchetype: 'river_mounds',
    groundTile: 'prairie',
    accentTile: 'meadow',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'boulder',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(120, 82, 26, 0.14)',
    accentHex: '#D99B38',
    loreBlurb:
      'Timbered river-mound avenues wind outward from Cahokia’s palisades toward the Thunderbird cliffs and southern jungles.',
    exits: [
      { id: 'exit-na-mounds-town', label: 'Cahokia Town Hub', targetKind: 'town', targetId: 'town_cahokia', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-na-mounds-xibalba', label: 'Xibalba Cenote Jungle', targetKind: 'zone', targetId: 'zone_na_xibalba', slot: 'N', tierBadge: 'T4–T5' },
      { id: 'exit-na-mounds-greenland', label: 'Return → Thule Glacier-Fjords', targetKind: 'zone', targetId: 'zone_greenland_ice', slot: 'E', tierBadge: 'T2–T3' },
    ],
    nodeIds: ['sh-na', 'shop-na', 'chest-na-mound', 'zq-na-hiawatha', 'duelist-na'],
    bossEnemyIds: ['piasa_thunderbird_boss'],
    championTitle: 'Falcon-Crest Warlord',
    packCount: 6,
    atlasPos: { x: 74, y: 74 },
  },
  {
    id: 'zone_na_xibalba',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Xibalba Cenote Jungle',
    subtitle: 'Obsidian Temple Corridors & Sunken Maya Cenotes',
    biomeId: 'north_america',
    minTier: 4,
    maxTier: 5,
    townHubId: 'town_cahokia',
    layoutArchetype: 'cenote_catacombs',
    groundTile: 'jungle',
    accentTile: 'ziggurat',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'ruin_wall',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(18, 68, 42, 0.2)',
    accentHex: '#10B981',
    loreBlurb:
      'Dense Yucatan canopy walls and sunken limestone cenotes conceal Jaguar Warbands and Camazotz’s shadow sanctuary.',
    exits: [
      { id: 'exit-na-xibalba-mounds', label: 'Cahokia River-Mounds', targetKind: 'zone', targetId: 'zone_na_mounds', slot: 'N', tierBadge: 'T3–T4' },
      { id: 'exit-na-xibalba-sa', label: 'Isthmus Trail → Andean Sun-Terraces', targetKind: 'zone', targetId: 'zone_sa_andes', slot: 'S', tierBadge: 'T4–T5' },
    ],
    nodeIds: ['ob-na', 'zq-na-itzamna', 'portal-realm-hunting-grounds'],
    bossEnemyIds: ['camazotz_boss'],
    nightBossEnemyIds: ['wendigo_boss'],
    championTitle: 'Jaguar Obsidian-Champion',
    packCount: 6,
    atlasPos: { x: 80, y: 108 },
  },
  {
    id: 'zone_sa_andes',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Andean Sun-Terraces',
    subtitle: 'Cyclopean Ashlar Steps & Cloud-Forest Bridges',
    biomeId: 'south_america',
    minTier: 4,
    maxTier: 5,
    townHubId: 'town_cusco',
    layoutArchetype: 'sun_terraces',
    groundTile: 'jungle',
    accentTile: 'sun_temple',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(140, 96, 20, 0.14)',
    accentHex: '#F59E0B',
    loreBlurb:
      'Stepped granite terraces and golden Inti braziers climb above the Amazon canopy around Cusco.',
    exits: [
      { id: 'exit-sa-andes-town', label: 'Cusco Town Hub', targetKind: 'town', targetId: 'town_cusco', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-sa-andes-nazca', label: 'Nazca Canyon Geoglyphs', targetKind: 'zone', targetId: 'zone_sa_nazca', slot: 'E', tierBadge: 'T5–T6' },
      { id: 'exit-sa-andes-na', label: 'Return → Xibalba Cenote Jungle', targetKind: 'zone', targetId: 'zone_na_xibalba', slot: 'N', tierBadge: 'T4–T5' },
    ],
    nodeIds: ['sh-sa', 'shop-sa', 'chest-sa-terrace', 'zq-sa-pachacuti', 'duelist-sa'],
    bossEnemyIds: ['inti_sentinel_boss'],
    championTitle: 'Inti Solar-Automaton',
    packCount: 6,
    atlasPos: { x: 124, y: 165 },
  },
  {
    id: 'zone_sa_nazca',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Nazca Canyon Geoglyphs',
    subtitle: 'Carved Desert Labyrinths & Xibalba Threshold',
    biomeId: 'south_america',
    minTier: 5,
    maxTier: 6,
    townHubId: 'town_cusco',
    layoutArchetype: 'canyon_geoglyphs',
    groundTile: 'plateau',
    accentTile: 'sand',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'boulder',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(136, 76, 30, 0.16)',
    accentHex: '#FBBF24',
    loreBlurb:
      'Geoglyph-etched sandstone canyons lead past ancient condor perches to Cloud Amaru’s sky-ridge.',
    exits: [
      { id: 'exit-sa-nazca-andes', label: 'Andean Sun-Terraces', targetKind: 'zone', targetId: 'zone_sa_andes', slot: 'W', tierBadge: 'T4–T5' },
      { id: 'exit-sa-nazca-med', label: 'Atlantic Galley → Nile Delta', targetKind: 'zone', targetId: 'zone_med_delta', slot: 'E', tierBadge: 'T5–T7' },
    ],
    nodeIds: ['ob-sa', 'zq-sa-yacana', 'portal-realm-xibalba'],
    bossEnemyIds: ['amaru_sovereign_boss'],
    nightBossEnemyIds: ['soucouyant_boss'],
    championTitle: 'Nazca Condor-Warden',
    packCount: 6,
    atlasPos: { x: 118, y: 184 },
  },
  {
    id: 'zone_med_delta',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Nile Delta & Knossos Ruins',
    subtitle: 'Sun-Baked Aqueducts, Reed Canals & Bronze Courtyards',
    biomeId: 'mediterranean',
    minTier: 5,
    maxTier: 7,
    townHubId: 'town_alexandria',
    layoutArchetype: 'delta_sanctuary',
    groundTile: 'sand',
    accentTile: 'clay_ruin',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(154, 108, 38, 0.16)',
    accentHex: '#D4A24C',
    loreBlurb:
      'Irrigated Nile-Euphrates causeways and Minoan masonry connect Alexandria to the brass guardian Talos and Sumerian ruins.',
    exits: [
      { id: 'exit-med-delta-town', label: 'Alexandria Town Hub', targetKind: 'town', targetId: 'town_alexandria', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-med-delta-duat', label: 'Duat Obelisk Vaults', targetKind: 'zone', targetId: 'zone_med_duat', slot: 'E', tierBadge: 'T7–T9' },
      { id: 'exit-med-delta-africa', label: 'Nile Caravan → Sankoré Wastes', targetKind: 'zone', targetId: 'zone_africa_savanna', slot: 'W', tierBadge: 'T6–T7' },
      { id: 'exit-med-delta-rome', label: 'Return → Campanian Rift', targetKind: 'zone', targetId: 'zone_seurope_vesuvius', slot: 'N', tierBadge: 'T5–T6' },
    ],
    nodeIds: ['ob-med', 'sh-med', 'shop-med', 'chest-med-harbor', 'zq-med-imhotep', 'zq-med-enheduanna', 'duelist-med'],
    bossEnemyIds: ['talos_boss', 'tiamat_abzu_boss', 'unsinkable_juggler_boss'],
    championTitle: 'Bronze Labyrinth-Champion',
    packCount: 6,
    atlasPos: { x: 274, y: 94 },
  },
  {
    id: 'zone_med_duat',
    act: 3,
    actTitle: 'Act III · Americas & Nile',
    name: 'Duat Obelisk Vaults',
    subtitle: 'Sunken Sandstone Halls & Serpent-Rift Sanctum',
    biomeId: 'mediterranean',
    minTier: 7,
    maxTier: 9,
    townHubId: 'town_alexandria',
    layoutArchetype: 'obelisk_vaults',
    groundTile: 'labyrinth',
    accentTile: 'sand',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(92, 54, 24, 0.22)',
    accentHex: '#F59E0B',
    loreBlurb:
      'Torchlit obsidian-sandstone chambers guard the Overvoid anchor and Apep, Devourer of the Solar Barge.',
    exits: [
      { id: 'exit-med-duat-delta', label: 'Nile Delta & Knossos Ruins', targetKind: 'zone', targetId: 'zone_med_delta', slot: 'W', tierBadge: 'T5–T7' },
      { id: 'exit-med-duat-asia', label: 'Silk Road → Saraswati Stepwells', targetKind: 'zone', targetId: 'zone_asia_stepwells', slot: 'E', tierBadge: 'T6–T7' },
    ],
    nodeIds: ['portal-realm-overvoid'],
    bossEnemyIds: ['apep_boss'],
    championTitle: 'Anubite Jackal-Executor',
    packCount: 7,
    atlasPos: { x: 266, y: 112 },
  },

  // =========================================================================
  // ACT IV — CARPATHIA (EASTERN EUROPE & RUSSIA), AFRICA & ASIA
  // =========================================================================
  {
    id: 'zone_africa_savanna',
    act: 4,
    actTitle: 'Act IV · Carpathia & Silk Road',
    name: 'Sankoré Caravan Wastes',
    subtitle: 'Acacia Gorge Passages & Sandstone Watchtowers',
    biomeId: 'africa',
    minTier: 6,
    maxTier: 7,
    townHubId: 'town_timbuktu',
    layoutArchetype: 'savanna_enclosure',
    groundTile: 'savanna',
    accentTile: 'clay_ruin',
    roadTile: 'road',
    primaryObstacle: 'boulder',
    secondaryObstacle: 'tree_cluster',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(156, 108, 28, 0.16)',
    accentHex: '#FBBF24',
    loreBlurb:
      'Sun-scorched sandstone ridges and caravan corridors defend the Timbuktu manuscript wells and Apedemak’s lion-shrine.',
    exits: [
      { id: 'exit-africa-savanna-town', label: 'Timbuktu Town Hub', targetKind: 'town', targetId: 'town_timbuktu', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-africa-savanna-zimbabwe', label: 'Great Zimbabwe Monolith Courts', targetKind: 'zone', targetId: 'zone_africa_zimbabwe', slot: 'E', tierBadge: 'T7–T8' },
      { id: 'exit-africa-savanna-med', label: 'Return → Nile Delta', targetKind: 'zone', targetId: 'zone_med_delta', slot: 'N', tierBadge: 'T5–T7' },
    ],
    nodeIds: ['sh-africa', 'shop-africa', 'chest-africa-caravan', 'zq-africa-sundiata', 'duelist-africa'],
    bossEnemyIds: ['apedemak_boss'],
    nightBossEnemyIds: ['popobawa_boss'],
    championTitle: 'Kandake Lion-Champion',
    packCount: 6,
    atlasPos: { x: 236, y: 136 },
  },
  {
    id: 'zone_africa_zimbabwe',
    act: 4,
    actTitle: 'Act IV · Carpathia & Silk Road',
    name: 'Great Zimbabwe Monolith Courts',
    subtitle: 'Dry-Stone Granite Enclosures & Storm-River Sanctum',
    biomeId: 'africa',
    minTier: 7,
    maxTier: 8,
    townHubId: 'town_timbuktu',
    layoutArchetype: 'ruined_courtyard',
    groundTile: 'savanna',
    accentTile: 'stone_circle',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(118, 84, 24, 0.18)',
    accentHex: '#F59E0B',
    loreBlurb:
      'Curving dry-stone monolith ramparts enclose the Caverns portal anchor and Nyaminyami’s river-lord basin.',
    exits: [
      { id: 'exit-africa-zimbabwe-savanna', label: 'Sankoré Caravan Wastes', targetKind: 'zone', targetId: 'zone_africa_savanna', slot: 'W', tierBadge: 'T6–T7' },
    ],
    nodeIds: ['ob-africa', 'zq-africa-makhado', 'portal-realm-caverns'],
    bossEnemyIds: ['nyaminyami_boss'],
    championTitle: 'Monolith Stone-Sentinel',
    packCount: 7,
    atlasPos: { x: 254, y: 174 },
  },
  {
    id: 'zone_eeurope_carpathia',
    act: 4,
    actTitle: 'Act IV · Eastern Europe & Russia',
    name: 'Carpathian Blood-Mires',
    subtitle: 'Gothic Citadel Approaches · Abraham Van Helsing Camp',
    biomeId: 'eastern_europe',
    minTier: 7,
    maxTier: 8,
    townHubId: 'town_sighisoara',
    layoutArchetype: 'gothic_citadel',
    groundTile: 'meadow',
    accentTile: 'pine',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'tree_cluster',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(124, 18, 34, 0.22)',
    accentHex: '#DC2626',
    loreBlurb:
      'Silver-warded stakes line the blood-mist courtyards outside Sighisoara, where Abraham Van Helsing rallies hunters against Voivode Dracul’s vampire coven.',
    exits: [
      { id: 'exit-eeu-carpathia-town', label: 'Sighisoara Town Hub', targetKind: 'town', targetId: 'town_sighisoara', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-eeu-carpathia-taiga', label: 'Novgorod & Ural Frost-Taiga', targetKind: 'zone', targetId: 'zone_eeurope_taiga', slot: 'N', tierBadge: 'T8–T10' },
      { id: 'exit-eeu-carpathia-alps', label: 'Return → Alpine Aqueduct Pass', targetKind: 'zone', targetId: 'zone_europe_alps', slot: 'W', tierBadge: 'T4–T5' },
    ],
    nodeIds: ['van-helsing-quest', 'sh-eastern-europe', 'shop-eastern-europe', 'chest-carpathia-crypt', 'duelist-eastern-europe'],
    bossEnemyIds: ['dracul_sovereign_boss'],
    championTitle: 'Strigoi Blood-Baron',
    packCount: 7,
    atlasPos: { x: 296, y: 56 },
  },
  {
    id: 'zone_eeurope_taiga',
    act: 4,
    actTitle: 'Act IV · Eastern Europe & Russia',
    name: 'Novgorod & Ural Frost-Taiga',
    subtitle: 'Birch-Frost Ravines, Witch-Coven Woods & Chernobog Keep',
    biomeId: 'eastern_europe',
    minTier: 8,
    maxTier: 10,
    townHubId: 'town_sighisoara',
    layoutArchetype: 'alpine_switchbacks',
    groundTile: 'pine',
    accentTile: 'tundra',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'cliff_ridge',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(82, 24, 46, 0.22)',
    accentHex: '#F43F5E',
    loreBlurb:
      'Obsidian-frost birch corridors lead past Boyar Dobrynya’s outpost toward the Winter-Dark anchor and Chernobog’s black throne.',
    exits: [
      { id: 'exit-eeu-taiga-carpathia', label: 'Carpathian Blood-Mires', targetKind: 'zone', targetId: 'zone_eeurope_carpathia', slot: 'S', tierBadge: 'T7–T8' },
      { id: 'exit-eeu-taiga-asia', label: 'Steppe Pass → Kunlun Bronze Pagodas', targetKind: 'zone', targetId: 'zone_asia_kunlun', slot: 'E', tierBadge: 'T7–T8' },
      { id: 'exit-eeu-taiga-scand', label: 'Baltic Ice-Road → Uppsala Sanctum', targetKind: 'zone', targetId: 'zone_scand_uppsala', slot: 'W', tierBadge: 'T3–T4' },
    ],
    nodeIds: ['ob-eastern-europe', 'chest-russia-taiga', 'zq-eeurope-ivan', 'portal-realm-winter-dark'],
    bossEnemyIds: ['chernobog_boss'],
    championTitle: 'Koschei Frost-Voivode',
    packCount: 7,
    atlasPos: { x: 330, y: 34 },
  },
  {
    id: 'zone_asia_stepwells',
    act: 4,
    actTitle: 'Act IV · Silk Road & Kunlun',
    name: 'Saraswati Stepwell Valleys',
    subtitle: 'Sunken Sandstone Terraces & Saffron Monsoon Canals',
    biomeId: 'asia',
    minTier: 6,
    maxTier: 7,
    townHubId: 'town_changan',
    layoutArchetype: 'stepwell_pass',
    groundTile: 'plateau',
    accentTile: 'stepwell',
    roadTile: 'road',
    primaryObstacle: 'ruin_wall',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(32, 92, 118, 0.16)',
    accentHex: '#4BA3C7',
    loreBlurb:
      'Descending geometric sandstone stepwells channel sacred monsoon waters toward Vritra’s storm-basin.',
    exits: [
      { id: 'exit-asia-stepwells-town', label: "Chang'an Town Hub", targetKind: 'town', targetId: 'town_changan', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-asia-stepwells-kunlun', label: 'Kunlun Bronze Pagoda Passes', targetKind: 'zone', targetId: 'zone_asia_kunlun', slot: 'E', tierBadge: 'T7–T8' },
      { id: 'exit-asia-stepwells-med', label: 'Return → Duat Obelisk Vaults', targetKind: 'zone', targetId: 'zone_med_duat', slot: 'W', tierBadge: 'T7–T9' },
    ],
    nodeIds: ['ob-asia', 'shop-asia', 'chest-asia-steppe', 'zq-asia-chanakya', 'duelist-asia', 'portal-realm-sanctum'],
    bossEnemyIds: ['vrtra_boss'],
    nightBossEnemyIds: ['vetala_boss'],
    championTitle: 'Saka Cataphract-Champion',
    packCount: 6,
    atlasPos: { x: 346, y: 92 },
  },
  {
    id: 'zone_asia_kunlun',
    act: 4,
    actTitle: 'Act IV · Silk Road & Kunlun',
    name: 'Kunlun Bronze Pagoda Passes',
    subtitle: 'Karst Cliff Bridges, Jade Courtyards & Terracotta Ranks',
    biomeId: 'asia',
    minTier: 7,
    maxTier: 8,
    townHubId: 'town_changan',
    layoutArchetype: 'sun_terraces',
    groundTile: 'plateau',
    accentTile: 'pagoda',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(34, 84, 96, 0.18)',
    accentHex: '#38BDF8',
    loreBlurb:
      'Mist-wreathed karst bridges connect bronze cauldron shrines to The Jade anchor and the Eastern Sea crossing to Japan.',
    exits: [
      { id: 'exit-asia-kunlun-stepwells', label: 'Saraswati Stepwell Valleys', targetKind: 'zone', targetId: 'zone_asia_stepwells', slot: 'W', tierBadge: 'T6–T7' },
      { id: 'exit-asia-kunlun-japan', label: 'Eastern Sea → Sakura Torii Terraces', targetKind: 'zone', targetId: 'zone_japan_yamato', slot: 'E', tierBadge: 'T7–T8' },
      { id: 'exit-asia-kunlun-taiga', label: 'Steppe Pass → Ural Frost-Taiga', targetKind: 'zone', targetId: 'zone_eeurope_taiga', slot: 'N', tierBadge: 'T8–T10' },
    ],
    nodeIds: ['sh-asia', 'zq-asia-fuhao', 'portal-realm-the-jade'],
    bossEnemyIds: ['jiuding_general_boss'],
    championTitle: 'Terracotta Vanguard-Captain',
    packCount: 7,
    atlasPos: { x: 368, y: 80 },
  },

  // =========================================================================
  // ACT V — YAMATO ISLES, RED OUTBACK & SHATTERED GAUNTLET SPIRE
  // =========================================================================
  {
    id: 'zone_japan_yamato',
    act: 5,
    actTitle: 'Act V · Volcanic Rim & Spire',
    name: 'Sakura Torii Terraces',
    subtitle: 'Blossom Grove Corridors, Shrine Bridges & Oni Watch',
    biomeId: 'japan',
    minTier: 7,
    maxTier: 8,
    townHubId: 'town_kyoto',
    layoutArchetype: 'forest_corridors',
    groundTile: 'cherry_grove',
    accentTile: 'pagoda',
    roadTile: 'road',
    primaryObstacle: 'tree_cluster',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'water',
    ambientTintRgba: 'rgba(136, 42, 92, 0.16)',
    accentHex: '#F472B6',
    loreBlurb:
      'Vermilion torii lanes wind through drifting sakura groves outside Heian-kyō toward Shuten-Dōji’s shrine terrace.',
    exits: [
      { id: 'exit-japan-yamato-town', label: 'Heian-kyō Town Hub', targetKind: 'town', targetId: 'town_kyoto', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-japan-yamato-caldera', label: 'Mount Fuji Caldera & Astral Spire', targetKind: 'zone', targetId: 'zone_japan_caldera', slot: 'N', tierBadge: 'T8–T10' },
      { id: 'exit-japan-yamato-asia', label: 'Return → Kunlun Pagoda Passes', targetKind: 'zone', targetId: 'zone_asia_kunlun', slot: 'W', tierBadge: 'T7–T8' },
    ],
    nodeIds: ['sh-japan', 'shop-japan', 'chest-japan-shrine', 'zq-japan-himiko', 'duelist-japan'],
    bossEnemyIds: ['shuten_doji_boss'],
    nightBossEnemyIds: ['nurarihyon_boss'],
    championTitle: 'Kurama Tengu-Blademaster',
    packCount: 7,
    atlasPos: { x: 406, y: 74 },
  },
  {
    id: 'zone_japan_caldera',
    act: 5,
    actTitle: 'Act V · Volcanic Rim & Spire',
    name: 'Mount Fuji Obsidian Caldera',
    subtitle: 'Ash-Bridge Ridges · Astral Archive & Gauntlet Spire Gate',
    biomeId: 'japan',
    minTier: 8,
    maxTier: 9,
    townHubId: 'town_kyoto',
    layoutArchetype: 'volcanic_caldera',
    groundTile: 'plateau',
    accentTile: 'cherry_grove',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'boulder',
    chasmStyle: 'lava',
    ambientTintRgba: 'rgba(128, 36, 86, 0.2)',
    accentHex: '#C084FC',
    loreBlurb:
      'Obsidian volcanic ridges lead past Yamata-no-Orochi’s caldera directly to the Astral Archive & Shattered Gauntlet Spire gate.',
    exits: [
      { id: 'exit-japan-caldera-yamato', label: 'Sakura Torii Terraces', targetKind: 'zone', targetId: 'zone_japan_yamato', slot: 'S', tierBadge: 'T7–T8' },
      { id: 'exit-japan-caldera-aus', label: 'Pacific Crossing → Red-Ochre Outback', targetKind: 'zone', targetId: 'zone_aus_outback', slot: 'E', tierBadge: 'T8–T9' },
    ],
    nodeIds: ['ob-japan', 'portal-to-astral-spire'],
    bossEnemyIds: ['yamata_orochi_boss'],
    championTitle: 'Iron Oni-Warden',
    packCount: 7,
    atlasPos: { x: 410, y: 64 },
  },
  {
    id: 'zone_aus_outback',
    act: 5,
    actTitle: 'Act V · Dreamtime Outback',
    name: 'Red-Ochre Songline Canyons',
    subtitle: 'Sandstone Gorges, Sacred Billabongs & Ochre Cairns',
    biomeId: 'australia',
    minTier: 8,
    maxTier: 9,
    townHubId: 'town_karlu',
    layoutArchetype: 'canyon_geoglyphs',
    groundTile: 'red_outback',
    accentTile: 'sand',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'boulder',
    chasmStyle: 'chasm',
    ambientTintRgba: 'rgba(148, 46, 28, 0.18)',
    accentHex: '#EF4444',
    loreBlurb:
      'Red-ochre sandstone corridors wind from Karlu Haven through sacred billabong alcoves toward Uluru’s crimson heartland.',
    exits: [
      { id: 'exit-aus-outback-town', label: 'Karlu Haven Town Hub', targetKind: 'town', targetId: 'town_karlu', slot: 'S', tierBadge: 'Safe Hub' },
      { id: 'exit-aus-outback-uluru', label: 'Uluru Monolith & Hell Rift', targetKind: 'zone', targetId: 'zone_aus_uluru', slot: 'N', tierBadge: 'T9–T10' },
      { id: 'exit-aus-outback-japan', label: 'Return → Mount Fuji Caldera', targetKind: 'zone', targetId: 'zone_japan_caldera', slot: 'W', tierBadge: 'T8–T9' },
    ],
    nodeIds: ['sh-aus', 'shop-aus', 'chest-aus-billabong', 'zq-aus-tjilbruke', 'duelist-aus'],
    bossEnemyIds: ['baiame_avatar_boss'],
    nightBossEnemyIds: ['min_min_wraith_boss'],
    championTitle: 'Wandjina Storm-Champion',
    packCount: 7,
    atlasPos: { x: 374, y: 180 },
  },
  {
    id: 'zone_aus_uluru',
    act: 5,
    actTitle: 'Act V · Dreamtime Outback',
    name: 'Uluru Monolith & Hell Rift',
    subtitle: 'Crimson Arkose Sanctum · Yurlunggur & Seventh Pit Gate',
    biomeId: 'australia',
    minTier: 9,
    maxTier: 10,
    townHubId: 'town_karlu',
    layoutArchetype: 'obelisk_vaults',
    groundTile: 'red_outback',
    accentTile: 'sun_temple',
    roadTile: 'road',
    primaryObstacle: 'cliff_ridge',
    secondaryObstacle: 'ruin_pillar',
    chasmStyle: 'lava',
    ambientTintRgba: 'rgba(156, 30, 26, 0.22)',
    accentHex: '#F87171',
    loreBlurb:
      'At the crimson heart of Pangaea, Uluru’s ancient monolith hums beside the Hell Rift Anchor and Yurlunggur, the Tier 10 Rainbow Serpent.',
    exits: [
      { id: 'exit-aus-uluru-outback', label: 'Red-Ochre Songline Canyons', targetKind: 'zone', targetId: 'zone_aus_outback', slot: 'S', tierBadge: 'T8–T9' },
    ],
    nodeIds: ['ob-aus', 'zq-aus-waramurungundi', 'portal-realm-uluru', 'portal-beelzebub-hell'],
    bossEnemyIds: ['yurlunggur_boss'],
    championTitle: 'Dreamtime Serpent-Warden',
    packCount: 8,
    atlasPos: { x: 376, y: 188 },
  },
];

export const CAMPAIGN_ZONES_BY_ID: Record<string, CampaignZoneDef> = Object.fromEntries(
  CAMPAIGN_ZONES.map((z) => [z.id, z])
);

export const DEFAULT_STARTING_ZONE_ID = 'zone_uk_downs';

/** Resolves the primary entry Campaign Zone when stepping out of a Town Hub gate */
export function getPrimaryZoneForTown(townId: string): CampaignZoneDef {
  const exact = CAMPAIGN_ZONES.find((z) => z.townHubId === townId);
  return exact ?? CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
}

/** Resolves the best Campaign Zone for a given biome (used for legacy save migration & quest routing) */
export function getPrimaryZoneForBiome(biomeId: BiomeId): CampaignZoneDef {
  const exact = CAMPAIGN_ZONES.find((z) => z.biomeId === biomeId);
  return exact ?? CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
}

/** Finds which Campaign Zone hosts a specific WORLD_NODES / GREECE_NODES id (e.g. 'van-helsing-quest') */
export function getZoneHostingNodeId(nodeId: string): CampaignZoneDef | undefined {
  return CAMPAIGN_ZONES.find((z) => z.nodeIds.includes(nodeId));
}

/** Finds which Campaign Zone hosts a specific boss enemyId */
export function getZoneHostingBossEnemyId(enemyId: string): CampaignZoneDef | undefined {
  return CAMPAIGN_ZONES.find(
    (z) => z.bossEnemyIds.includes(enemyId) || (z.nightBossEnemyIds ?? []).includes(enemyId)
  );
}
