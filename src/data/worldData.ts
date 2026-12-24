import {
  applyProceduralRoadNetwork,
  resolveRoadStyleForCell,
  type RoadStyle,
} from '../utils/overworldRoadNetwork';
import {
  applyDungeonCrawlerObstacles,
  type OverworldObstacleKind,
} from '../utils/overworldTerrainObstacles';

export type { RoadStyle, OverworldObstacleKind };

export type BiomeId =
  | 'uk'
  | 'scandinavia'
  | 'europe'
  | 'southern_europe'
  | 'eastern_europe'
  | 'greenland'
  | 'north_america'
  | 'south_america'
  | 'mediterranean'
  | 'africa'
  | 'asia'
  | 'japan'
  | 'australia'
  | 'iceland'
  | 'ancient_greece';

export type TileType =
  | 'water'
  | 'road'
  | 'meadow'
  | 'stone_circle'
  | 'tundra'
  | 'prairie'
  | 'reed'
  | 'clay_ruin'
  | 'jungle'
  | 'ziggurat'
  | 'sun_temple'
  | 'plateau'
  | 'stepwell'
  | 'mountain'
  | 'pagoda'
  | 'sand'
  | 'labyrinth'
  | 'red_outback'
  | 'forum'
  | 'pine'
  | 'savanna'
  | 'cherry_grove'
  | 'obelisk'
  | 'shrine'
  | 'spell_shop'
  | 'port'
  | 'portal'
  | 'town'
  | 'building'
  | 'dense_forest'
  | 'astral_spire'
  | 'pale_bastion'
  | 'gates_tartarus'
  | 'colosseum';

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  countryLabel: string;
  civilization: string;
  tierRange: string;
  minTier: number;
  maxTier: number;
  climate: string;
  accentHex: string;
  groundHex: string;
  deities: string[];
  historicalCollapse: string;
  overarchingQuest: string;
  landmarks: string[];
  encounterTable: string[];
  explorationHazard: string;
  spawnTile: { x: number; y: number };
  portId: string;
}

export interface WorldPort {
  id: string;
  name: string;
  countryLabel: string;
  biome: BiomeId;
  x: number;
  y: number;
  seaLabel: string;
}

export type TownNpcRole =
  | 'innkeeper'
  | 'provisioner'
  | 'rune_forge'
  | 'bounties'
  | 'guide_taweret'
  | 'horseman_envoy'
  | 'waystone'
  | 'bastion_altar'
  | 'bastion_wings'
  | 'bastion_crafting'
  | 'bastion_death_throne'
  | 'bastion_training_dummy'
  | 'bastion_war_pinnacle'
  | 'bastion_conquest_wing'
  | 'bastion_famine_wing'
  | 'bastion_aether_reliquary'
  | 'astral_aquarius'
  | 'astral_gauntlet'
  | 'astral_constellation'
  | 'astral_rift_orrery'
  | 'astral_orin'
  | 'thingvellir_rift';

export interface WorldNode {
  id: string;
  x: number;
  y: number;
  kind: 'obelisk' | 'shrine' | 'boss' | 'spell_shop' | 'npc' | 'chest' | 'portal';
  biome: BiomeId;
  label: string;
  enemyId?: string;
  duelistId?: string;
  zoneQuestId?: string;
  dungeonId?: string;
  portalTargetMap?: 'world' | 'ancient_greece';
  portalTargetPos?: { x: number; y: number };
  portalTargetRealmId?: string;
  portalTheme?: 'aether' | 'hell' | 'pale_bastion' | 'astral_spire' | 'town';
  portalRaidBossId?: string;
  outerRealmId?: string;
  townNpcRole?: TownNpcRole;
  townId?: string;
  npcSprite?: string;
  seasonalEventId?: string;
  chestTheme?: 'frostbound';
}

export const WORLD_COORD_SCALE = 2.25;
const ASCII_SCALE = 4.5;
export const scaleWorldCoord = (v: number): number => Math.round(v * WORLD_COORD_SCALE);
const sc = scaleWorldCoord;

export const MAP_WIDTH = 576;
export const MAP_HEIGHT = 338;

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  uk: {
    id: 'uk',
    name: 'Albion & the British Isles',
    countryLabel: 'United Kingdom',
    civilization: 'Celtic Britons & Megalithic Druids',
    tierRange: 'Tier 1 – Tier 2 (Lv. 1–40)',
    minTier: 1,
    maxTier: 2,
    climate: 'Misty Emerald Downs, Chalk Cliffs & Standing-Stone Circles',
    accentHex: '#2FB573',
    groundHex: '#2C4A34',
    deities: ['Lugh (Master of Crafts)', 'Danu (Mother of Waters)', 'Cernunnos (Horned Stag-Lord)'],
    historicalCollapse:
      'Fracturing of the hillfort confederations during the bronze-to-iron upheaval and abandonment of the great solstice stonehenges.',
    overarchingQuest:
      'Attune the Stonehenge Astral Ring, clear the highland cairns, and embark from Dover Harbor to chart Europe and the distant continents.',
    landmarks: ['Stonehenge Sarsen Circle', 'Avalon Sacred Spring', 'Port of Dover, Albion'],
    encounterTable: [
      'Woad Berserker (T1 · Warrior)',
      'Iceni Spearmaiden (T1 · Warrior)',
      'Cairn Warden (T1 · Legend)',
      'Pictish Skirmisher (T1 · Warrior)',
      'Peat Spriggan (T2 · Myth)',
      'Loch Kelpie (T2 · Myth)',
    ],
    explorationHazard: 'Channel sea-fogs hide coastal cliffs beyond active line-of-sight.',
    spawnTile: { x: sc(90), y: sc(28) },
    portId: 'port_uk',
  },
  greenland: {
    id: 'greenland',
    name: 'Kalaallit & Thule Ice-Fjords',
    countryLabel: 'Greenland',
    civilization: 'Saqqaq, Dorset & Arctic Thule Mariners',
    tierRange: 'Tier 2 – Tier 3 (Lv. 25–75)',
    minTier: 2,
    maxTier: 3,
    climate: 'Glacial Ice-Shelves, Basalt Fjords & Aurora-Lit Tundra',
    accentHex: '#7DD3FC',
    groundHex: '#334E63',
    deities: ['Sedna (Mistress of the Deep)', 'Torngarsuk (Arctic Spirit-Bear)', 'Sila (Sky Breath)'],
    historicalCollapse:
      'Sudden Little Ice Age sea-ice lockouts that isolated Dorset turf-villages and frozen Norse-Thule coastal outposts.',
    overarchingQuest:
      'Rekindle the Saqqaq Hearth-Shrine and appease the glacier spirits before pack-ice seals the North Atlantic sea-lanes.',
    landmarks: ['Thule Aurora Pillar', 'Saqqaq Hearth-Shrine', 'Nuuk Ice-Harbor'],
    encounterTable: [
      'Dorset Lancer (T2 · Warrior)',
      'Thule Harpooner (T2 · Warrior)',
      'Qivittoq (T2 · Legend)',
      'Glacier Wight (T3 · Myth)',
      'Tupilaq (T3 · Myth)',
      'Sea Draugr (T3 · Legend)',
    ],
    explorationHazard: 'Bitter glacial squalls chill stamina across northern ice-shelf ridges.',
    spawnTile: { x: sc(66), y: sc(16) },
    portId: 'port_greenland',
  },
  iceland: {
    id: 'iceland',
    name: 'Iceland — Basalt Gate-Isle',
    countryLabel: 'Iceland',
    civilization: 'Secluded North Atlantic Threshold',
    tierRange: 'Tier 10 Threshold Gate (No Mobs)',
    minTier: 1,
    maxTier: 1,
    climate: 'Obsidian Volcanic Ridges, Basalt Cliffs & Lucent Mist',
    accentHex: '#A7F3D0',
    groundHex: '#2B3642',
    deities: ['The Pale Rider (Architect of the Bastion)', 'Lucent Threshold'],
    historicalCollapse:
      'Kept devoid of roaming beasts so only the Pale Bastion Teleport Gate and coastal basalt harbor endure amid North Atlantic mists.',
    overarchingQuest:
      'Sail from Albion, Greenland, or Scandinavia to Reykjavík Basalt Harbor and step through the Pale Bastion Teleport Gate once you reach Tier 10.',
    landmarks: ['Pale Bastion Teleport Gate (Tier 10)', 'Reykjavík Basalt Harbor'],
    encounterTable: ['No Mobs (Peaceful Sanctuary Isle)'],
    explorationHazard: 'The Pale Bastion Teleport Gate stays sealed until Tier 10 (Lv. 225+).',
    spawnTile: { x: 196, y: 31 },
    portId: 'port_iceland',
  },
  scandinavia: {
    id: 'scandinavia',
    name: 'Midgard Fjords & Uppsala',
    countryLabel: 'Scandinavia',
    civilization: 'Norse Fjord Clans & Sami Runekeepers',
    tierRange: 'Tier 2 – Tier 4 (Lv. 30–85)',
    minTier: 2,
    maxTier: 4,
    climate: 'Boreal Pine Fjords, Carved Runestones & Frost-Crowned Mountains',
    accentHex: '#38BDF8',
    groundHex: '#28464E',
    deities: ['Odin (Allfather of Runes)', 'Thor (Storm-Hammer)', 'Freya (Seidr Sovereign)'],
    historicalCollapse:
      'Fimbulwinter frosts and fracturing of coastal longship jarldoms along the Baltic and Norwegian fjords.',
    overarchingQuest:
      'Awaken the Jelling Astral Runestone and restore the Uppsala Sacred Grove before Ragnarok’s frost seals the northern fjords.',
    landmarks: ['Jelling Astral Runestone', 'Uppsala Sacred Grove', 'Port of Nidaros & Birka'],
    encounterTable: [
      'Ulfhednar (T2 · Warrior)',
      'Jomsviking (T2 · Warrior)',
      'Runestone Troll (T3 · Myth)',
      'Varangian Guard (T3 · Warrior)',
      'Asgard Valkyrie (T4 · Myth)',
      'Nidhogg Spawn (T4 · Myth)',
    ],
    explorationHazard: 'Steep fjord ridges funnel patrols along ancient runestone timber roads.',
    spawnTile: { x: sc(104), y: sc(14) },
    portId: 'port_scandinavia',
  },
  europe: {
    id: 'europe',
    name: 'Gaul, Iberia & Alpine Forums',
    countryLabel: 'Continental Europe',
    civilization: 'Hallstatt Celts, Etruscans & Classical Rome',
    tierRange: 'Tier 3 – Tier 5 (Lv. 55–125)',
    minTier: 3,
    maxTier: 5,
    climate: 'Marble Aqueduct Valleys, Emerald Gallic Woods & Snow-Capped Alps',
    accentHex: '#E07A38',
    groundHex: '#3C5438',
    deities: ['Jupiter (Sky Sovereign)', 'Toutatis (Tribal Protector)', 'Vesta (Hearth Eternal)'],
    historicalCollapse:
      'Collapse of the Alpine amber trade roads and sacking of Etruscan-Roman marble forums during the great migrations.',
    overarchingQuest:
      'March the imperial stone roads from Carnac to the Roman Aqueducts and slay the Etruscan Chimera guarding the Alpine passes.',
    landmarks: ['Carnac & Delphi Astral Pillar', 'Roman Aqueduct Spring', 'Port of Massilia & Ostia'],
    encounterTable: [
      'Gallic Chieftain (T3 · Warrior)',
      'Falcata Raider (T3 · Warrior)',
      'Roman Legionary (T4 · Warrior)',
      'Dacian Falxman (T4 · Warrior)',
      'Alpine Griffin (T5 · Myth)',
      'Forest Leshy (T5 · Myth)',
      'Chimera (T5 Boss)',
    ],
    explorationHazard: 'High Alpine passes divide Iberia and Gaul from the Danube and Mediterranean road.',
    spawnTile: { x: sc(110), y: sc(28) },
    portId: 'port_europe',
  },
  southern_europe: {
    id: 'southern_europe',
    name: 'Italian Peninsula, Rome & Magna Graecia',
    countryLabel: 'Southern Europe (Italy)',
    civilization: 'Roman Republic, Etruscan League & Cumaean Sibyls',
    tierRange: 'Tier 4 – Tier 6 (Lv. 75–150)',
    minTier: 4,
    maxTier: 6,
    climate: 'Travertine Forums, Cypress Hills, Volcanic Campania & Tyrrhenian Ports',
    accentHex: '#F59E0B',
    groundHex: '#4F5834',
    deities: ['Mars (Shield of Rome)', 'Vesta (Eternal Hearth)', 'Vulcan (Vesuvian Forge)'],
    historicalCollapse:
      'Fracturing of the Appian roads and eruption of Vesuvian forge-vents, leaving golden portals humming along the shores of Brundisium.',
    overarchingQuest:
      'Restore the Circus Maximus Triumphal Pillar, aid Praetor Cassius and Sibyl Octavia, and step through the Aegean Rift Archway at Brundisium into Atlantis.',
    landmarks: [
      'Circus Maximus Triumphal Pillar',
      'Vestal Eternal Fountain',
      'Port of Ostia & Brundisium',
      'Aegean Rift Archway (Portal to Atlantis)',
    ],
    encounterTable: [
      'Roman Centurion (T4 · Warrior)',
      'Etruscan Haruspex (T4 · Myth)',
      'Samnite Gladiator (T5 · Warrior)',
      'Vesuvian Magma-Golem (T5 · Myth)',
      'Praetorian Eagle-Guard (T6 · Warrior)',
      'Centurion Maximus & Vesuvian Automaton (T5–T6 Bosses)',
    ],
    explorationHazard: 'Volcanic tremors along Campania and disciplined Praetorian patrols along the Appian Way.',
    spawnTile: { x: 258, y: 75 },
    portId: 'port_southern_europe',
  },
  eastern_europe: {
    id: 'eastern_europe',
    name: 'Carpathia, Kievan Rus & Siberian Taiga',
    countryLabel: 'Eastern Europe & Russia',
    civilization: 'Wallachian Voivodes, Kievan Boyars & Ural Witch-Covens',
    tierRange: 'Tier 7 – Tier 10 (Lv. 150–250)',
    minTier: 7,
    maxTier: 10,
    climate: 'Twilight Carpathian Peaks, Birch-Taiga Steppes & Obsidian-Frost Citadels',
    accentHex: '#DC2626',
    groundHex: '#33222A',
    deities: ['Chernobog (Lord of Dark Fate)', 'Veles (Serpent-God of Underworld & Oath)', 'Perun (Thunder-Axe Sovereign)'],
    historicalCollapse:
      'Sundering of the ancient Carpathian mountain keeps under the Crimson Covenant and the descent of endless winter across the Ural steppes.',
    overarchingQuest:
      'Seek Abraham Van Helsing in Vladivostok, hunt 10 Vampires across the Eastern European marches to fulfill the Crimson Covenant bounty, and defeat Voivode Dracul and Chernobog.',
    landmarks: ['Novgorod Birch-Taiga Obelisk', 'Kievan Dnieper Shrine', 'Port of Odessa & Crimea'],
    encounterTable: [
      'Vampire Stalker (T7 · Myth)',
      'Strigoi Knight (T8 · Myth)',
      'Baba Yaga (T8 · Myth)',
      'Koschei the Deathless (T9 · Myth)',
      'Nosferatu (T9 · Myth)',
      'Voivode Dracul & Chernobog (T8–T10 Bosses)',
    ],
    explorationHazard: 'Crimson fogs hide nocturnal strigoi patrols and high-tier vampire covenants along the Carpathian-Ural ridges.',
    spawnTile: { x: sc(134), y: sc(24) },
    portId: 'port_eastern_europe',
  },
  north_america: {
    id: 'north_america',
    name: 'Turtle Island & Xibalba',
    countryLabel: 'North America',
    civilization: 'Mississippian Mound-Builders & Mesoamerican Maya',
    tierRange: 'Tier 3 – Tier 5 (Lv. 50–125)',
    minTier: 3,
    maxTier: 5,
    climate: 'Great River Prairies, Earthen Temple-Mounds & Yucatan Jungle Cenotes',
    accentHex: '#D99B38',
    groundHex: '#3B4D2B',
    deities: ['Quetzalcoatl (Feathered Serpent)', 'Great Falcon Spirit', 'Chaac (Rain & Lightning)'],
    historicalCollapse:
      'Great river drought and megadrought collapses across Cahokia’s timber palisades and the Maya lowland temple-cities.',
    overarchingQuest:
      'Unite the Cahokia Falcon-Crests with the southern Sun-Stele of Xibalba to quiet the awakened cenote guardians.',
    landmarks: ['Monks Mound of Cahokia', 'Xibalba Sun-Stele', 'Port of Vinland & Chesapeake'],
    encounterTable: [
      'Mohawk Scout (T3 · Warrior)',
      'Falcon Warrior (T3 · Warrior)',
      'Jaguar Warrior (T4 · Myth)',
      'Purépecha Axeman (T4 · Warrior)',
      'Eagle Knight (T5 · Warrior)',
      'Wendigo (T5 · Myth)',
    ],
    explorationHazard: 'Dense southern canopy obscures hidden obsidian ambushers.',
    spawnTile: { x: sc(44), y: sc(32) },
    portId: 'port_north_america',
  },
  south_america: {
    id: 'south_america',
    name: 'Andean Tawantinsuyu & Amazonia',
    countryLabel: 'South America',
    civilization: 'Inca, Moche & Nazca Sun-Kingdoms',
    tierRange: 'Tier 4 – Tier 6 (Lv. 75–150)',
    minTier: 4,
    maxTier: 6,
    climate: 'Emerald Amazon Canopy, Highland Andean Stoneways & Desert Geoglyphs',
    accentHex: '#F59E0B',
    groundHex: '#224A36',
    deities: ['Inti (Solar Sovereign)', 'Viracocha (Creator of Stone)', 'Pachamama (Earth Mother)'],
    historicalCollapse:
      'El Niño coastal floods and highland droughts that fractured Moche pyramid-states and Nazca aqueduct networks.',
    overarchingQuest:
      'Trace the Nazca Astral Geoglyph and restore the Cusco Inti-Well to calm the golden solar automatons.',
    landmarks: ['Nazca Astral Geoglyph', 'Cusco Inti-Well Shrine', 'Callao & Marajó Harbor'],
    encounterTable: [
      'Inca Maceman (T4 · Warrior)',
      'Moche Lancer (T4 · Warrior)',
      'Inti Golem (T5 · Myth)',
      'Mapuche Lancer (T5 · Warrior)',
      'Nazca Condor (T6 · Myth)',
      'Andean Amaru (T6 · Myth)',
    ],
    explorationHazard: 'High Andean ridges require navigating narrow mountain passes.',
    spawnTile: { x: sc(62), y: sc(72) },
    portId: 'port_south_america',
  },
  mediterranean: {
    id: 'mediterranean',
    name: 'Mediterranean, Nile & Mesopotamia',
    countryLabel: 'Mediterranean, Egypt & Sumer',
    civilization: 'Minoan Crete, Ancient Egypt & Sumerian Eridu',
    tierRange: 'Tier 5 – Tier 9 (Lv. 100–225)',
    minTier: 5,
    maxTier: 9,
    climate: 'Aegean Calderas, Irrigated Nile-Euphrates Deltas & Sun-Baked Ruins',
    accentHex: '#D4A24C',
    groundHex: '#57432D',
    deities: ['Ra (Solar Barge)', 'Enki (Lord of the Abzu)', 'Hephaestus (Forge-Titan)'],
    historicalCollapse:
      'The Bronze Age Collapse—eruption of Thera, Sea Peoples’ raids, and salinization of the Mesopotamian river valleys.',
    overarchingQuest:
      'Subdue the Brass Automaton Talos in the Aegean and banish Apep from the Nile Duat-Rift.',
    landmarks: ['Labyrinth of Knossos', 'Shrine of Enki & the Nile', 'Port of Alexandria & Knossos'],
    encounterTable: [
      'Spartan Hoplite (T5 · Warrior)',
      'Cretan Minotaur (T5 · Myth)',
      'Assyrian Lancer (T6 · Warrior)',
      'Sumerian Golem (T6 · Myth)',
      'Anubite Jackal (T7 · Myth)',
      'Aegean Gorgon (T7 · Myth)',
      'Talos & Apep (T8–T9 Bosses)',
    ],
    explorationHazard: 'Tectonic Aegean tremors and Duat curses reward Water and Fire synergies.',
    spawnTile: { x: sc(120), y: sc(42) },
    portId: 'port_mediterranean',
  },
  africa: {
    id: 'africa',
    name: 'Mali Savanna, Kush & Great Zimbabwe',
    countryLabel: 'Sub-Saharan Africa',
    civilization: 'Kingdom of Kush, Mali Empire & Great Zimbabwe',
    tierRange: 'Tier 6 – Tier 8 (Lv. 130–200)',
    minTier: 6,
    maxTier: 8,
    climate: 'Golden Acacia Savanna, Sandstone Monoliths & Equatorial Rainforests',
    accentHex: '#FBBF24',
    groundHex: '#634E29',
    deities: ['Apedemak (Lion-God of Kush)', 'Anansi (Weaver of Lore)', 'Mwari (Voice of Stone)'],
    historicalCollapse:
      'Shifting trans-Saharan caravan rivers and depletion of the ancient gold-stone enclosures across southern plateaus.',
    overarchingQuest:
      'Guard the Timbuktu Manuscript Well and rekindle the Great Zimbabwe Monolith across the savanna heartlands.',
    landmarks: ['Great Zimbabwe Monolith', 'Timbuktu Manuscript Well', 'Port of Gold Coast & Kilwa'],
    encounterTable: [
      'Mali Lancer (T6 · Warrior)',
      'Kandake Guard (T6 · Warrior)',
      'Kushite Archer (T7 · Warrior)',
      'Songhai Guard (T7 · Warrior)',
      'Stone Sentinel (T8 · Myth)',
      'Impundulu (T8 · Myth)',
    ],
    explorationHazard: 'Expansive savanna plains link Egypt directly to the southern stone citadels.',
    spawnTile: { x: sc(110), y: sc(62) },
    portId: 'port_africa',
  },
  asia: {
    id: 'asia',
    name: 'Indus Stepwells & Kunlun Peaks',
    countryLabel: 'India & Mainland Asia',
    civilization: 'Vedic Saraswati & Dynastic Shang / Zhou',
    tierRange: 'Tier 6 – Tier 8 (Lv. 125–200)',
    minTier: 6,
    maxTier: 8,
    climate: 'Saffron River Plateaus, Subterranean Stepwells & Misty Pagoda Peaks',
    accentHex: '#4BA3C7',
    groundHex: '#35454B',
    deities: ['Indra (Vajra Storm)', 'Agni (Sacred Flame)', 'Shangdi (Celestial Sovereign)'],
    historicalCollapse:
      'Drying of the Saraswati river channels alongside the shattering of the Nine Bronze Cauldrons of Zhou.',
    overarchingQuest:
      'Realign the Saraswati Stepwell and Haojing Pagoda before sailing east to Japan or south toward the Dreamtime seas.',
    landmarks: ['Saraswati Astral Pillar', 'Haojing Bronze Pagoda', 'Port of Canton & Malacca'],
    encounterTable: [
      'Kshatriya (T6 · Warrior)',
      'Astral Naga (T6 · Myth)',
      'Saka Cataphract (T7 · Warrior)',
      'Terracotta Guard (T7 · Warrior)',
      'Vedic Yaksha (T8 · Myth)',
      'Garuda (T8 · Myth)',
    ],
    explorationHazard: 'High karst peaks separate the Indus valley from the eastern dynastic roads.',
    spawnTile: { x: sc(160), y: sc(40) },
    portId: 'port_asia',
  },
  japan: {
    id: 'japan',
    name: 'Yamato & Jomon Volcanic Isles',
    countryLabel: 'Japan',
    civilization: 'Jomon Clay-Shapers & Early Yamato Shrines',
    tierRange: 'Tier 7 – Tier 9 (Lv. 165–230)',
    minTier: 7,
    maxTier: 9,
    climate: 'Sakura Blossom Groves, Volcanic Caldera Peaks & Coastal Torii Shrines',
    accentHex: '#F472B6',
    groundHex: '#2E4C3E',
    deities: ['Amaterasu (Sun Goddess)', 'Susanoo (Sea-Storm)', 'Inari (Fox Spirit of Harvest)'],
    historicalCollapse:
      'Volcanic caldera eruptions along the Pacific Rim that buried early Jomon shrine-villages beneath obsidian ash.',
    overarchingQuest:
      'Purify the Ise Grand Spring and light the Mount Fuji Torii Beacon across the volcanic archipelago.',
    landmarks: ['Mount Fuji Torii Beacon', 'Ise Grand Spring', 'Port of Nagasaki & Sakai', 'Astral Spire Teleport Gate (Tier 10)'],
    encounterTable: [
      'Clay Dogu (T7 · Myth)',
      'Emishi Rider (T7 · Warrior)',
      'Kurama Tengu (T8 · Myth)',
      'Sohei Monk (T8 · Warrior)',
      'Inari Kitsune (T9 · Myth)',
      'Iron Oni (T9 · Myth)',
    ],
    explorationHazard: 'Narrow volcanic ridge trails leave little room to dodge high-tier spirit duels.',
    spawnTile: { x: sc(180), y: sc(38) },
    portId: 'port_japan',
  },
  australia: {
    id: 'australia',
    name: 'Dreamtime Red Outback',
    countryLabel: 'Australia',
    civilization: 'Ancient Songline & Uluru-Kimberley Custodians',
    tierRange: 'Tier 8 – Tier 10 (Lv. 175–250)',
    minTier: 8,
    maxTier: 10,
    climate: 'Crimson Ochre Sandstone, Sacred Billabongs & Monolithic Uluru Heartland',
    accentHex: '#EF4444',
    groundHex: '#6E3324',
    deities: ['Yurlunggur (Rainbow Serpent)', 'Wandjina (Monsoon Sky Spirits)', 'Baiame (Sky Father)'],
    historicalCollapse:
      'Deep-time aridification of the inland lake basins, preserving ancient songlines in sacred ochre caves and rock monoliths.',
    overarchingQuest:
      'Chart the sprawling Red Outback songlines and face Yurlunggur, the Tier 10 Rainbow Serpent at Uluru.',
    landmarks: ['Uluru Songline Monolith', 'Kimberley Wandjina Spring', 'Port of Botany Haven'],
    encounterTable: [
      'Kalkadoon Tracker (T8 · Warrior)',
      'Wandjina (T8 · Myth)',
      'Mimi Spirit (T8 · Myth)',
      'Billabong Bunyip (T9 · Myth)',
      'Fire Dingo (T9 · Myth)',
      'Yowie (T9 · Legend)',
      'Yurlunggur (T10 Boss)',
    ],
    explorationHazard: 'Apex Dreamtime spirits demand mastery of Class Echoes and Mythic gear.',
    spawnTile: { x: sc(174), y: sc(84) },
    portId: 'port_australia',
  },
  ancient_greece: {
    id: 'ancient_greece',
    name: 'Sunken Mythic Archipelago of Atlantis',
    countryLabel: 'Atlantis',
    civilization: 'Abyssal Hoplites, Orichalcum Architects, Tide-Callers & Sea-King Court',
    tierRange: 'Tier 1 – Tier 10 (Lv. 1–250)',
    minTier: 1,
    maxTier: 10,
    climate: 'Sunken White-and-Gold Marble Plazas, Fractured Aqueducts, Bioluminescent Coral Ruins & Abyssal-Teal Tidal Pools',
    accentHex: '#2DD4BF',
    groundHex: '#0F766E',
    deities: ['Poseidon (Lord of the Abyssal Tides)', 'Athena (Orichalcum Aegis)', 'Amphitrite (Bioluminescent Queen)'],
    historicalCollapse:
      'When Atlantis sank beneath abyssal-teal tides, Poseidon’s orichalcum seals preserved ten sunken marble terraces—from the Outer Reef Plazas (Tier 1) to Poseidon’s Abyssal Throne (Tier 10).',
    overarchingQuest:
      'Traverse the sunken white-and-gold marble plazas and fractured aqueducts of Atlantis (T1–T10), defeat Abyssal Hoplites, Coral-Bound Leviathans, and Tide-Callers, and challenge Immortal Poseidon.',
    landmarks: [
      'Outer Sunken Marble Harbor (T1)',
      'Central Orichalcum Plaza & Fractured Aqueducts (T3)',
      'Bioluminescent Coral Oracle Basin (T4)',
      'Flooded Labyrinth & Orichalcum Vaults (T7)',
      'Poseidon’s Sunken Tidal Citadel (T10)',
    ],
    encounterTable: [
      'Abyssal Hoplite Vanguard (T1–T5)',
      'Tide-Caller Sorceress (T3–T8)',
      'Coral-Bound Leviathan (T4–T10)',
      'Orichalcum Palladium & Tidal Minotaur (T6–T9)',
      'Poseidon, Lord of the Abyssal Tides (Immortal Trial)',
    ],
    explorationHazard: 'Each sunken terrace is locked to its Tier (T1 Outer Plazas → T10 Abyssal Citadel); Poseidon awaits challengers atop the upper terrace.',
    spawnTile: { x: 36, y: 86 },
    portId: 'port_ancient_greece',
  },
};

export interface MaritimeGateStatus {
  allowed: boolean;
  heroTier: number;
  requiredMinTier: number;
  maxAllowedTier: number;
  requiredHeroTierToUnlock: number;
  tiersOver: number;
}

export function checkMaritimeTierGate(
  heroTier: number,
  destBiomeId: BiomeId
): MaritimeGateStatus {
  if (destBiomeId === 'iceland') {
    return {
      allowed: true,
      heroTier,
      requiredMinTier: 1,
      maxAllowedTier: Math.max(1, heroTier),
      requiredHeroTierToUnlock: 1,
      tiersOver: 0,
    };
  }
  const destBiome = BIOMES[destBiomeId];
  const maxAllowedTier = Math.max(1, heroTier);
  const requiredMinTier = destBiome.minTier;
  const allowed = requiredMinTier <= maxAllowedTier;
  return {
    allowed,
    heroTier,
    requiredMinTier,
    maxAllowedTier,
    requiredHeroTierToUnlock: Math.max(1, requiredMinTier),
    tiersOver: Math.max(0, requiredMinTier - maxAllowedTier),
  };
}

export const WORLD_PORTS: WorldPort[] = [
  {
    id: 'port_uk',
    name: 'Port of Dover, Albion',
    countryLabel: 'United Kingdom',
    biome: 'uk',
    x: sc(95),
    y: sc(31) + 1,
    seaLabel: 'English Channel & North Sea',
  },
  {
    id: 'port_greenland',
    name: 'Nuuk Ice-Harbor',
    countryLabel: 'Greenland',
    biome: 'greenland',
    x: sc(67),
    y: sc(21) + 2,
    seaLabel: 'Labrador & Irminger Sea',
  },
  {
    id: 'port_iceland',
    name: 'Reykjavík Basalt Harbor',
    countryLabel: 'Iceland',
    biome: 'iceland',
    x: 196,
    y: 34,
    seaLabel: 'Irminger & Norwegian Sea',
  },
  {
    id: 'port_scandinavia',
    name: 'Port of Nidaros & Birka',
    countryLabel: 'Scandinavia',
    biome: 'scandinavia',
    x: sc(104),
    y: sc(19),
    seaLabel: 'Norwegian & Baltic Sea',
  },
  {
    id: 'port_europe',
    name: 'Port of Massilia & Liguria',
    countryLabel: 'Continental Europe',
    biome: 'europe',
    x: sc(110),
    y: sc(31) + 1,
    seaLabel: 'Ligurian & Gallic Sea',
  },
  {
    id: 'port_southern_europe',
    name: 'Port of Ostia & Brundisium',
    countryLabel: 'Southern Europe (Italy)',
    biome: 'southern_europe',
    x: 252,
    y: 82,
    seaLabel: 'Tyrrhenian & Adriatic Sea',
  },
  {
    id: 'port_eastern_europe',
    name: 'Port of Odessa & Crimea',
    countryLabel: 'Eastern Europe & Russia',
    biome: 'eastern_europe',
    x: 295,
    y: 71,
    seaLabel: 'Black Sea & Sea of Azov',
  },
  {
    id: 'port_north_america',
    name: 'Port of Vinland & Chesapeake',
    countryLabel: 'North America',
    biome: 'north_america',
    x: sc(55),
    y: sc(32),
    seaLabel: 'Western Atlantic Bay',
  },
  {
    id: 'port_south_america',
    name: 'Callao & Marajó Harbor',
    countryLabel: 'South America',
    biome: 'south_america',
    x: sc(73),
    y: sc(72),
    seaLabel: 'Equatorial Atlantic Coast',
  },
  {
    id: 'port_mediterranean',
    name: 'Port of Alexandria & Knossos',
    countryLabel: 'Mediterranean & Nile',
    biome: 'mediterranean',
    x: sc(116),
    y: sc(40),
    seaLabel: 'Eastern Mediterranean Basin',
  },
  {
    id: 'port_africa',
    name: 'Port of Gold Coast & Kilwa',
    countryLabel: 'Sub-Saharan Africa',
    biome: 'africa',
    x: sc(96),
    y: sc(63),
    seaLabel: 'South Atlantic & Guinea Gulf',
  },
  {
    id: 'port_asia',
    name: 'Port of Canton & Malacca',
    countryLabel: 'India & Mainland Asia',
    biome: 'asia',
    x: sc(167),
    y: sc(51) + 1,
    seaLabel: 'South China & Bay of Bengal',
  },
  {
    id: 'port_japan',
    name: 'Port of Nagasaki & Sakai',
    countryLabel: 'Japan',
    biome: 'japan',
    x: sc(180) + 2,
    y: sc(43) + 1,
    seaLabel: 'East China Sea & Sea of Japan',
  },
  {
    id: 'port_australia',
    name: 'Port of Botany Haven',
    countryLabel: 'Australia',
    biome: 'australia',
    x: sc(179) + 1,
    y: sc(86),
    seaLabel: 'Tasman & Coral Sea',
  },
];

export const EXPLORATION_LOOP_RULES = [
  {
    step: '01. Twelve Expansive Ancient Regions',
    summary:
      'Explore a 576 × 338 scaled Earth (5× expanded continents & seas) spanning the UK, Scandinavia, Continental Europe, Eastern Europe & Russia, Greenland, North & South America, Mediterranean/Nile/Sumer, Africa, Asia, Japan, and Australia.',
  },
  {
    step: '02. Overland Corridors & Maritime Ports',
    summary:
      'Cross overland frontiers between Europe, the Mediterranean, Asia, and Africa—or click any region’s coastal Port within range to sail across the world’s oceans.',
  },
  {
    step: '03. Dynamic Fog-of-War & Watchtowers',
    summary:
      'Moving reveals tiles around your hero while Watchtower Monuments (Stonehenge, Carnac, Jelling, Mount Fuji, Uluru, etc.) permanently clear regional Fog-of-War on the World Atlas.',
  },
  {
    step: '04. High-Density Grind Patrols & Bosses',
    summary:
      'Each expanded region hosts 150–440 ancient civilization patrols that respawn dynamically as you explore—culminating in Europe’s Chimera, Talos, Apep, and Australia’s Tier 10 Rainbow Serpent.',
  },
];

export const WORLD_NODES: WorldNode[] = [
  // UK (2 bosses)
  { id: 'ob-uk', x: sc(90), y: sc(26), kind: 'obelisk', biome: 'uk', label: 'Stonehenge Astral Ring' },
  { id: 'sh-uk', x: sc(90), y: sc(22), kind: 'shrine', biome: 'uk', label: 'Avalon Sacred Spring' },
  { id: 'taweret-onboarding', x: sc(94), y: sc(31), kind: 'npc', biome: 'uk', label: 'Taweret, Hippo Goddess of Rebirth (Port of Dover)' },
  { id: 'shop-uk', x: sc(92), y: sc(30), kind: 'spell_shop', biome: 'uk', label: 'Avalon Cauldrons & Ogham Scriptorium' },
  { id: 'boss-cernunnos', x: sc(94), y: sc(27), kind: 'boss', biome: 'uk', label: 'Cernunnos', enemyId: 'cernunnos_boss' },
  { id: 'boss-balor', x: sc(91), y: sc(19), kind: 'boss', biome: 'uk', label: 'Balor', enemyId: 'balor_boss' },
  // Iceland (Pale Bastion Teleport Gate only — zero mobs)
  {
    id: 'portal-to-pale-bastion',
    x: 196,
    y: 28,
    kind: 'portal',
    biome: 'iceland',
    label: 'The Pale Bastion Pinnacle Gate (Requires Tier 10 & 15 Outer Seals)',
    portalTheme: 'pale_bastion',
    portalTargetRealmId: 'realm_pale_bastion',
    outerRealmId: 'pale_bastion',
  },
  // Greenland (1 boss)
  { id: 'ob-greenland', x: sc(68), y: sc(12), kind: 'obelisk', biome: 'greenland', label: 'Thule Aurora Pillar' },
  { id: 'sh-greenland', x: sc(64), y: sc(8), kind: 'shrine', biome: 'greenland', label: 'Saqqaq Hearth-Shrine' },
  { id: 'shop-greenland', x: sc(66), y: sc(14), kind: 'spell_shop', biome: 'greenland', label: 'Qivittoq Aurora Runehall' },
  { id: 'boss-torngarsuk', x: sc(71), y: sc(16), kind: 'boss', biome: 'greenland', label: 'Torngarsuk', enemyId: 'torngarsuk_boss' },
  // Scandinavia (2 bosses)
  { id: 'ob-scand', x: sc(108), y: sc(12), kind: 'obelisk', biome: 'scandinavia', label: 'Jelling Astral Runestone' },
  { id: 'sh-scand', x: sc(116), y: sc(8), kind: 'shrine', biome: 'scandinavia', label: 'Uppsala Sacred Grove' },
  { id: 'shop-scand', x: sc(106), y: sc(12), kind: 'spell_shop', biome: 'scandinavia', label: 'Mímir’s Seiðr & Skald-Forge' },
  { id: 'boss-fenrir', x: sc(107), y: sc(16), kind: 'boss', biome: 'scandinavia', label: 'Fenrir', enemyId: 'fenrir_boss' },
  { id: 'boss-jormungandr', x: sc(112), y: sc(12), kind: 'boss', biome: 'scandinavia', label: 'Jörmungandr', enemyId: 'jormungandr_boss' },
  // Continental Europe (2 bosses)
  { id: 'ob-europe', x: sc(106), y: sc(26), kind: 'obelisk', biome: 'europe', label: 'Carnac & Delphi Astral Pillar' },
  { id: 'sh-europe', x: sc(114), y: sc(28), kind: 'shrine', biome: 'europe', label: 'Roman Aqueduct Spring' },
  { id: 'shop-europe', x: sc(110), y: sc(30), kind: 'spell_shop', biome: 'europe', label: 'Lugdunum Collegium & Librarium' },
  { id: 'boss-boar', x: sc(112), y: sc(25), kind: 'boss', biome: 'europe', label: 'Erymanthian Boar', enemyId: 'hercynian_boar_boss' },
  { id: 'boss-chimera', x: sc(122), y: sc(28), kind: 'boss', biome: 'europe', label: 'Chimera', enemyId: 'chimera_boss' },
  // Eastern Europe & Russia (Van Helsing NPC + 2 bosses)
  { id: 'ob-eastern-europe', x: sc(146), y: sc(12), kind: 'obelisk', biome: 'eastern_europe', label: 'Novgorod Birch-Taiga Obelisk' },
  { id: 'sh-eastern-europe', x: sc(138), y: sc(20), kind: 'shrine', biome: 'eastern_europe', label: 'Kievan Dnieper Shrine' },
  { id: 'shop-eastern-europe', x: sc(134), y: sc(26), kind: 'spell_shop', biome: 'eastern_europe', label: 'Carpathian Blood-Codex Archive' },
  { id: 'van-helsing-quest', x: sc(128), y: sc(26), kind: 'npc', biome: 'eastern_europe', label: 'Abraham Van Helsing — Vampire Hunter (Blood Mage Quest)' },
  { id: 'boss-dracul', x: sc(130), y: sc(22), kind: 'boss', biome: 'eastern_europe', label: 'Voivode Dracul', enemyId: 'dracul_sovereign_boss' },
  { id: 'boss-chernobog', x: sc(158), y: sc(10), kind: 'boss', biome: 'eastern_europe', label: 'Chernobog', enemyId: 'chernobog_boss' },
  // North America (2 bosses)
  { id: 'ob-na', x: sc(38), y: sc(52), kind: 'obelisk', biome: 'north_america', label: 'Xibalba Sun-Stele' },
  { id: 'sh-na', x: sc(30), y: sc(28), kind: 'shrine', biome: 'north_america', label: 'Cahokia Mound Shrine' },
  { id: 'shop-na', x: sc(32), y: sc(34), kind: 'spell_shop', biome: 'north_america', label: 'Cahokia Sun-Smoke Apothecary' },
  { id: 'boss-piasa', x: sc(48), y: sc(33), kind: 'boss', biome: 'north_america', label: 'Piasa', enemyId: 'piasa_thunderbird_boss' },
  { id: 'boss-camazotz', x: sc(47), y: sc(25), kind: 'boss', biome: 'north_america', label: 'Camazotz', enemyId: 'camazotz_boss' },
  // South America (2 bosses)
  { id: 'ob-sa', x: sc(50), y: sc(80), kind: 'obelisk', biome: 'south_america', label: 'Nazca Astral Geoglyph' },
  { id: 'sh-sa', x: sc(48), y: sc(88), kind: 'shrine', biome: 'south_america', label: 'Cusco Inti-Well Shrine' },
  { id: 'shop-sa', x: sc(54), y: sc(72), kind: 'spell_shop', biome: 'south_america', label: 'Qorikancha Star-Encyclopaedia Sanctum' },
  { id: 'boss-inti', x: sc(66), y: sc(73), kind: 'boss', biome: 'south_america', label: 'Viracocha', enemyId: 'inti_sentinel_boss' },
  { id: 'boss-amaru', x: sc(64), y: sc(80), kind: 'boss', biome: 'south_america', label: 'Cloud Amaru', enemyId: 'amaru_sovereign_boss' },
  // Mediterranean & Nile (3 bosses)
  { id: 'ob-med', x: sc(122), y: sc(41), kind: 'obelisk', biome: 'mediterranean', label: 'Knossos Lighthouse Stele' },
  { id: 'sh-med', x: sc(126), y: sc(44), kind: 'shrine', biome: 'mediterranean', label: 'Shrine of Enki & the Nile' },
  { id: 'shop-med', x: sc(122), y: sc(42), kind: 'spell_shop', biome: 'mediterranean', label: 'Alexandrian Serapeum Scriptorium' },
  { id: 'boss-tiamat', x: sc(121), y: sc(45), kind: 'boss', biome: 'mediterranean', label: 'Tiamat', enemyId: 'tiamat_abzu_boss' },
  { id: 'boss-talos', x: sc(124), y: sc(40), kind: 'boss', biome: 'mediterranean', label: 'Talos', enemyId: 'talos_boss' },
  { id: 'boss-apep', x: sc(116), y: sc(52), kind: 'boss', biome: 'mediterranean', label: 'Apep', enemyId: 'apep_boss' },
  { id: 'boss-juggler', x: 263, y: 92, kind: 'boss', biome: 'mediterranean', label: 'The Unsinkable Juggler', enemyId: 'unsinkable_juggler_boss' },
  // Sub-Saharan Africa (2 bosses)
  { id: 'sh-africa', x: sc(104), y: sc(60), kind: 'shrine', biome: 'africa', label: 'Timbuktu Manuscript Well' },
  { id: 'ob-africa', x: sc(114), y: sc(80), kind: 'obelisk', biome: 'africa', label: 'Great Zimbabwe Monolith' },
  { id: 'shop-africa', x: sc(108), y: sc(60), kind: 'spell_shop', biome: 'africa', label: 'Timbuktu Sankoré Salt-Library' },
  { id: 'boss-apedemak', x: sc(115), y: sc(62), kind: 'boss', biome: 'africa', label: 'Apedemak', enemyId: 'apedemak_boss' },
  { id: 'boss-nyaminyami', x: sc(113), y: sc(69), kind: 'boss', biome: 'africa', label: 'Nyaminyami', enemyId: 'nyaminyami_boss' },
  // India & Mainland Asia (2 bosses)
  { id: 'ob-asia', x: sc(146), y: sc(44), kind: 'obelisk', biome: 'asia', label: 'Saraswati Astral Pillar' },
  { id: 'sh-asia', x: sc(164), y: sc(30), kind: 'shrine', biome: 'asia', label: 'Haojing Bronze Pagoda' },
  { id: 'shop-asia', x: sc(160), y: sc(44), kind: 'spell_shop', biome: 'asia', label: 'Nalanda Lotus Sutrarium' },
  { id: 'boss-vrtra', x: sc(165), y: sc(40), kind: 'boss', biome: 'asia', label: 'Vritra', enemyId: 'vrtra_boss' },
  { id: 'boss-jiuding', x: sc(163), y: sc(47), kind: 'boss', biome: 'asia', label: 'Jiuding General', enemyId: 'jiuding_general_boss' },
  // Japan (2 bosses + Tier 10 Astral Spire / Astral Archive Teleport Gate)
  {
    id: 'portal-to-astral-spire',
    x: 410,
    y: 58,
    kind: 'portal',
    biome: 'japan',
    label: 'Astral Archive Portal — Celestial Spire (Requires Tier 10)',
    portalTheme: 'astral_spire',
    portalTargetRealmId: 'realm_astral_spire',
    outerRealmId: 'astral_archive',
  },
  { id: 'ob-japan', x: sc(182), y: sc(34), kind: 'obelisk', biome: 'japan', label: 'Mount Fuji Torii Beacon' },
  { id: 'sh-japan', x: sc(184), y: sc(28), kind: 'shrine', biome: 'japan', label: 'Ise Grand Spring' },
  { id: 'shop-japan', x: sc(182), y: sc(32), kind: 'spell_shop', biome: 'japan', label: 'Kurama Onmyō Shrine & Dojo' },
  { id: 'boss-shutendoji', x: sc(185), y: sc(38), kind: 'boss', biome: 'japan', label: 'Shuten-Dōji', enemyId: 'shuten_doji_boss' },
  { id: 'boss-orochi', x: sc(177), y: sc(45), kind: 'boss', biome: 'japan', label: 'Yamata-no-Orochi', enemyId: 'yamata_orochi_boss' },
  // Australia (2 bosses + Hell & Uluru Outer Realm Anchors)
  { id: 'ob-aus', x: sc(164), y: sc(82), kind: 'obelisk', biome: 'australia', label: 'Uluru Songline Monolith' },
  { id: 'sh-aus', x: sc(156), y: sc(78), kind: 'shrine', biome: 'australia', label: 'Kimberley Wandjina Spring' },
  { id: 'shop-aus', x: sc(162), y: sc(82), kind: 'spell_shop', biome: 'australia', label: 'Uluru Songline Dreaming-Vault' },
  { id: 'boss-baiame', x: sc(178), y: sc(83), kind: 'boss', biome: 'australia', label: 'Baiame', enemyId: 'baiame_avatar_boss' },
  { id: 'boss-yurlunggur', x: sc(168), y: sc(84), kind: 'boss', biome: 'australia', label: 'Yurlunggur', enemyId: 'yurlunggur_boss' },
  {
    id: 'portal-beelzebub-hell',
    x: sc(164),
    y: sc(76),
    kind: 'portal',
    biome: 'australia',
    label: 'Hell (The Pit of Ash & Flies) — Beelzebub (Requires Tier 10)',
    portalTheme: 'hell',
    portalRaidBossId: 'raid_beelzebub',
    outerRealmId: 'hell',
  },
  // Remaining 15 Outer Realm Portal Anchors (Tier 10 Gate + Attunement Fast Travel)
  { id: 'portal-realm-niflheim', x: 151, y: 28, kind: 'portal', biome: 'greenland', label: "Niflheim's Abyss Anchor — Ymir (Requires Tier 10)", portalTheme: 'aether', outerRealmId: 'niflheim' },
  { id: 'portal-realm-valhalla', x: 245, y: 26, kind: 'portal', biome: 'scandinavia', label: 'Valhalla Portal Anchor — Odin (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'valhalla' },
  { id: 'portal-realm-winter-dark', x: 318, y: 36, kind: 'portal', biome: 'eastern_europe', label: 'Winter-Dark Portal Anchor — Krampus (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'winter_dark' },
  { id: 'portal-realm-the-jade', x: 372, y: 88, kind: 'portal', biome: 'asia', label: 'The Jade Portal Anchor — Sun Wukong (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'the_jade' },
  { id: 'portal-realm-sanctum', x: 332, y: 98, kind: 'portal', biome: 'asia', label: 'The Sanctum Portal Anchor — Shiva (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'sanctum' },
  { id: 'portal-realm-uluru', x: 374, y: 185, kind: 'portal', biome: 'australia', label: 'The Uluru Dreaming Arena — The Rainbow Serpent (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'uluru' },
  { id: 'portal-realm-overvoid', x: 278, y: 96, kind: 'portal', biome: 'mediterranean', label: 'Overvoid Portal Anchor — Khonsu (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'overvoid' },
  { id: 'portal-realm-caverns', x: 245, y: 144, kind: 'portal', biome: 'africa', label: 'The Crypt Portal Anchor — Nyx (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'caverns' },
  { id: 'portal-realm-xibalba', x: 120, y: 174, kind: 'portal', biome: 'south_america', label: 'Xibalba Portal Anchor — Quetzalcoatl (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'xibalba' },
  { id: 'portal-realm-eye-of-the-tempest', x: 102, y: 122, kind: 'portal', biome: 'north_america', label: 'The Eye of the Tempest — Huracán (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'eye_of_the_tempest' },
  { id: 'portal-realm-solar-observatory', x: 122, y: 186, kind: 'portal', biome: 'south_america', label: 'The Solar Observatory — Inti (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'solar_observatory' },
  { id: 'portal-realm-hunting-grounds', x: 84, y: 74, kind: 'portal', biome: 'north_america', label: 'The Hunting Grounds Anchor — The Wendigo (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'hunting_grounds' },
  { id: 'portal-realm-stonehenge', x: 202, y: 59, kind: 'portal', biome: 'uk', label: 'Ring of Brodgar Anchor — The Dagda (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'stonehenge' },
  { id: 'portal-realm-iron-wood', x: 244, y: 62, kind: 'portal', biome: 'europe', label: 'The Iron-Wood Anchor — Mars (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'iron_wood' },
  { id: 'portal-realm-marble-pantheon', x: 259, y: 75, kind: 'portal', biome: 'southern_europe', label: 'The Marble Pantheon Anchor — Jupiter (Requires Tier 10)', portalTheme: 'aether', outerRealmId: 'marble_pantheon' },
  // Regional Gear & Provision Treasure Chests (All 11 Biomes)
  { id: 'chest-uk-downs', x: sc(92), y: sc(28), kind: 'chest', biome: 'uk', label: 'Albion Barrow Supply Chest' },
  { id: 'chest-uk-ridge', x: sc(88), y: sc(24), kind: 'chest', biome: 'uk', label: 'Druidic Sarsen Reliquary' },
  { id: 'chest-greenland-ice', x: sc(66), y: sc(10), kind: 'chest', biome: 'greenland', label: 'Driftwood Whaler’s Coffer' },
  { id: 'chest-scand-fjord', x: sc(110), y: sc(14), kind: 'chest', biome: 'scandinavia', label: 'Jarl’s Hoard Chest' },
  { id: 'chest-europe-road', x: sc(108), y: sc(28), kind: 'chest', biome: 'europe', label: 'Legionary Quartermaster Chest' },
  { id: 'chest-carpathia-crypt', x: sc(130), y: sc(28), kind: 'chest', biome: 'eastern_europe', label: 'Carpathian Silver-Stake Reliquary' },
  { id: 'chest-russia-taiga', x: sc(142), y: sc(14), kind: 'chest', biome: 'eastern_europe', label: 'Boyar Siberian Sable Coffer' },
  { id: 'chest-na-mound', x: sc(34), y: sc(31), kind: 'chest', biome: 'north_america', label: 'Copper-Bound Mound Chest' },
  { id: 'chest-sa-terrace', x: sc(51), y: sc(84), kind: 'chest', biome: 'south_america', label: 'Andean Tambos Supply Chest' },
  { id: 'chest-med-harbor', x: sc(123), y: sc(40), kind: 'chest', biome: 'mediterranean', label: 'Phoenician Amphora Coffer' },
  { id: 'chest-africa-caravan', x: sc(110), y: sc(64), kind: 'chest', biome: 'africa', label: 'Trans-Saharan Caravan Chest' },
  { id: 'chest-asia-steppe', x: sc(158), y: sc(42), kind: 'chest', biome: 'asia', label: 'Silk-Road Bronze Strongbox' },
  { id: 'chest-japan-shrine', x: sc(183), y: sc(30), kind: 'chest', biome: 'japan', label: 'Lacquer Onmyō Coffer' },
  { id: 'chest-aus-billabong', x: sc(160), y: sc(80), kind: 'chest', biome: 'australia', label: 'Ochre Songline Strongbox' },
  // Regional NPC Card Duelists (All 12 Biomes)
  { id: 'duelist-uk', x: sc(91), y: sc(30), kind: 'npc', biome: 'uk', label: 'Rowena — Avalon Card Duelist', duelistId: 'duelist-uk' },
  { id: 'duelist-greenland', x: sc(67), y: sc(14), kind: 'npc', biome: 'greenland', label: 'Tulugaq — Aurora Card Duelist', duelistId: 'duelist-greenland' },
  { id: 'duelist-scand', x: sc(107), y: sc(12), kind: 'npc', biome: 'scandinavia', label: 'Astrid — Skald Card Duelist', duelistId: 'duelist-scand' },
  { id: 'duelist-europe', x: sc(111), y: sc(30), kind: 'npc', biome: 'europe', label: 'Aurelius — Legion Card Duelist', duelistId: 'duelist-europe' },
  { id: 'duelist-eastern-europe', x: sc(135), y: sc(26), kind: 'npc', biome: 'eastern_europe', label: 'Mirela — Carpathian Card Duelist', duelistId: 'duelist-eastern-europe' },
  { id: 'duelist-na', x: sc(33), y: sc(34), kind: 'npc', biome: 'north_america', label: 'Tecumseh — Mound Card Duelist', duelistId: 'duelist-na' },
  { id: 'duelist-sa', x: sc(53), y: sc(72), kind: 'npc', biome: 'south_america', label: 'Inti-Killa — Andean Card Duelist', duelistId: 'duelist-sa' },
  { id: 'duelist-med', x: sc(121), y: sc(42), kind: 'npc', biome: 'mediterranean', label: 'Hypatia — Serapeum Card Duelist', duelistId: 'duelist-med' },
  { id: 'duelist-africa', x: sc(109), y: sc(60), kind: 'npc', biome: 'africa', label: 'Mansa Tariq — Sankoré Card Duelist', duelistId: 'duelist-africa' },
  { id: 'duelist-asia', x: sc(159), y: sc(44), kind: 'npc', biome: 'asia', label: 'Aryabhata — Lotus Card Duelist', duelistId: 'duelist-asia' },
  { id: 'duelist-japan', x: sc(183), y: sc(32), kind: 'npc', biome: 'japan', label: 'Abe no Seimei — Kurama Card Duelist', duelistId: 'duelist-japan' },
  { id: 'duelist-aus', x: sc(163), y: sc(82), kind: 'npc', biome: 'australia', label: 'Kaelen — Songline Card Duelist', duelistId: 'duelist-aus' },
  // Southern Europe (Roman Italy + Portal to Atlantis)
  { id: 'ob-southern-europe', x: 256, y: 74, kind: 'obelisk', biome: 'southern_europe', label: 'Circus Maximus Triumphal Pillar' },
  { id: 'sh-southern-europe', x: 260, y: 74, kind: 'shrine', biome: 'southern_europe', label: 'Vestal Eternal Fountain' },
  { id: 'shop-southern-europe', x: 258, y: 78, kind: 'spell_shop', biome: 'southern_europe', label: 'Schola Romana & Sibylline Archive' },
  { id: 'chest-southern-europe-forum', x: 254, y: 74, kind: 'chest', biome: 'southern_europe', label: 'Senate Treasury Strongbox' },
  { id: 'duelist-southern-europe', x: 261, y: 78, kind: 'npc', biome: 'southern_europe', label: 'Tullia of Capua — Roman Card Duelist', duelistId: 'duelist-southern-europe' },
  { id: 'boss-mars-champion', x: 261, y: 73, kind: 'boss', biome: 'southern_europe', label: 'Centurion Maximus', enemyId: 'mars_champion_boss' },
  { id: 'boss-vulcan-titan', x: 265, y: 83, kind: 'boss', biome: 'southern_europe', label: 'Vesuvian Forge-Titan', enemyId: 'vulcan_titan_boss' },
  {
    id: 'portal-to-greece',
    x: 269,
    y: 83,
    kind: 'portal',
    biome: 'southern_europe',
    label: 'Aegean Rift Archway (Portal to Atlantis)',
    portalTargetMap: 'ancient_greece',
    portalTargetPos: { x: 36, y: 86 },
  },
  // Nocturnal World Bosses (Spawn only at Night, Despawn at Day)
  { id: 'boss-wendigo', x: 118, y: 53, kind: 'boss', biome: 'north_america', label: 'Wendigo, the Pale Hunger (Night)', enemyId: 'wendigo_boss' },
  { id: 'boss-black-shuck', x: 195, y: 62, kind: 'boss', biome: 'uk', label: 'Black Shuck (Night)', enemyId: 'black_shuck_boss' },
  { id: 'boss-qivittoq-wraith', x: 176, y: 17, kind: 'boss', biome: 'greenland', label: 'Qivittoq Aurora-Wraith (Night)', enemyId: 'qivittoq_wraith_boss' },
  { id: 'boss-nattmara', x: 251, y: 29, kind: 'boss', biome: 'scandinavia', label: 'Nattmara (Night)', enemyId: 'nattmara_boss' },
  { id: 'boss-leshy-nightmare', x: 266, y: 65, kind: 'boss', biome: 'europe', label: 'Nocturnal Leshy Sovereign (Night)', enemyId: 'leshy_nightmare_boss' },
  { id: 'boss-striga-noctis', x: 268, y: 79, kind: 'boss', biome: 'southern_europe', label: 'Striga Noctis (Night)', enemyId: 'striga_noctis_boss' },
  { id: 'boss-soucouyant', x: 150, y: 186, kind: 'boss', biome: 'south_america', label: 'Soucouyant Cinder-Hag (Night)', enemyId: 'soucouyant_boss' },
  { id: 'boss-popobawa', x: 226, y: 134, kind: 'boss', biome: 'africa', label: 'Popobawa Night-Terror (Night)', enemyId: 'popobawa_boss' },
  { id: 'boss-vetala', x: 353, y: 61, kind: 'boss', biome: 'asia', label: 'Vetala Charnel-Lord (Night)', enemyId: 'vetala_boss' },
  { id: 'boss-nurarihyon', x: 406, y: 87, kind: 'boss', biome: 'japan', label: 'Nurarihyon (Night)', enemyId: 'nurarihyon_boss' },
  { id: 'boss-min-min-wraith', x: 320, y: 189, kind: 'boss', biome: 'australia', label: 'Min-Min Phantom-Orb (Night)', enemyId: 'min_min_wraith_boss' },
  // Regional 5-Stage Zone Quest NPCs (1–2 per zone)
  { id: 'zq-uk-boudica', x: 200, y: 61, kind: 'npc', biome: 'uk', label: 'Queen Boudica — Albion Warband Quest (5 Stages)', zoneQuestId: 'zq_uk_boudica' },
  { id: 'zq-uk-merlin', x: 204, y: 52, kind: 'npc', biome: 'uk', label: 'Taliesin the Druid — Avalon Stones Quest (5 Stages)', zoneQuestId: 'zq_uk_merlin' },
  { id: 'zq-greenland-tornaq', x: 147, y: 29, kind: 'npc', biome: 'greenland', label: 'Elder Tornaq — Thule Hearth Quest (5 Stages)', zoneQuestId: 'zq_greenland_tornaq' },
  { id: 'zq-scand-eyvind', x: 236, y: 36, kind: 'npc', biome: 'scandinavia', label: 'Skald Eyvind — Fjord Saga Quest (5 Stages)', zoneQuestId: 'zq_scand_eyvind' },
  { id: 'zq-scand-sigrid', x: 254, y: 22, kind: 'npc', biome: 'scandinavia', label: 'Shieldmaiden Sigrid — Uppsala Trial (5 Stages)', zoneQuestId: 'zq_scand_sigrid' },
  { id: 'zq-europe-vercingetorix', x: 234, y: 65, kind: 'npc', biome: 'europe', label: 'Vercingetorix — Gallic Forge Quest (5 Stages)', zoneQuestId: 'zq_europe_vercingetorix' },
  { id: 'zq-europe-hildegard', x: 266, y: 59, kind: 'npc', biome: 'europe', label: 'Magistra Sabina — Alpine Road Quest (5 Stages)', zoneQuestId: 'zq_europe_hildegard' },
  { id: 'zq-seurope-praetor', x: 255, y: 76, kind: 'npc', biome: 'southern_europe', label: 'Praetor Marcus Cassius — Eagle Standard Quest (5 Stages)', zoneQuestId: 'zq_seurope_praetor' },
  { id: 'zq-seurope-sibyl', x: 257, y: 84, kind: 'npc', biome: 'southern_europe', label: 'Sibyl Octavia — Aegean Rift Quest (5 Stages)', zoneQuestId: 'zq_seurope_sibyl' },
  { id: 'zq-eeurope-ivan', x: 324, y: 36, kind: 'npc', biome: 'eastern_europe', label: 'Boyar Dobrynya — Taiga Bastion Quest (5 Stages)', zoneQuestId: 'zq_eeurope_ivan' },
  { id: 'zq-na-hiawatha', x: 72, y: 68, kind: 'npc', biome: 'north_america', label: 'Hiawatha — Great River Peace Quest (5 Stages)', zoneQuestId: 'zq_na_hiawatha' },
  { id: 'zq-na-itzamna', x: 74, y: 102, kind: 'npc', biome: 'north_america', label: 'Scribe Itzamna — Xibalba Cenote Quest (5 Stages)', zoneQuestId: 'zq_na_itzamna' },
  { id: 'zq-sa-pachacuti', x: 118, y: 166, kind: 'npc', biome: 'south_america', label: 'Pachacuti — Cusco Sun-Road Quest (5 Stages)', zoneQuestId: 'zq_sa_pachacuti' },
  { id: 'zq-sa-yacana', x: 114, y: 192, kind: 'npc', biome: 'south_america', label: 'Chaski Yacana — Nazca Geoglyph Quest (5 Stages)', zoneQuestId: 'zq_sa_yacana' },
  { id: 'zq-med-imhotep', x: 266, y: 102, kind: 'npc', biome: 'mediterranean', label: 'Imhotep — Nile Obelisk Quest (5 Stages)', zoneQuestId: 'zq_med_imhotep' },
  { id: 'zq-med-enheduanna', x: 282, y: 92, kind: 'npc', biome: 'mediterranean', label: 'Enheduanna — Eridu Tablet Quest (5 Stages)', zoneQuestId: 'zq_med_enheduanna' },
  { id: 'zq-africa-sundiata', x: 238, y: 138, kind: 'npc', biome: 'africa', label: 'Griot Balla — Sankoré Caravan Quest (5 Stages)', zoneQuestId: 'zq_africa_sundiata' },
  { id: 'zq-africa-makhado', x: 258, y: 174, kind: 'npc', biome: 'africa', label: 'Warden Makhado — Monolith Masonry Quest (5 Stages)', zoneQuestId: 'zq_africa_makhado' },
  { id: 'zq-asia-chanakya', x: 334, y: 92, kind: 'npc', biome: 'asia', label: 'Sage Chanakya — Stepwell Sutra Quest (5 Stages)', zoneQuestId: 'zq_asia_chanakya' },
  { id: 'zq-asia-fuhao', x: 364, y: 76, kind: 'npc', biome: 'asia', label: 'General Fu Hao — Nine Cauldron Quest (5 Stages)', zoneQuestId: 'zq_asia_fuhao' },
  { id: 'zq-japan-himiko', x: 411, y: 70, kind: 'npc', biome: 'japan', label: 'Queen Himiko — Yamatai Torii Quest (5 Stages)', zoneQuestId: 'zq_japan_himiko' },
  { id: 'zq-aus-tjilbruke', x: 356, y: 176, kind: 'npc', biome: 'australia', label: 'Elder Tjilbruke — Ochre Songline Quest (5 Stages)', zoneQuestId: 'zq_aus_tjilbruke' },
  { id: 'zq-aus-waramurungundi', x: 392, y: 180, kind: 'npc', biome: 'australia', label: 'Custodian Mirri — Rainbow Basin Quest (5 Stages)', zoneQuestId: 'zq_aus_waramurungundi' },
];

export interface MapTileCell {
  x: number;
  y: number;
  biome: BiomeId;
  tile: TileType;
  walkable: boolean;
  roadStyle?: RoadStyle;
  obstacle?: OverworldObstacleKind;
}

/**
 * 96 x 56 sculpted scaled-down World Map across 12 playable regions:
 * ~ = Ocean, U = UK, V = Scandinavia, E = Continental Europe, R = Eastern Europe & Russia,
 * G = Greenland, N = North America, S = South America, M = Mediterranean/Nile/Sumer,
 * F = Sub-Saharan Africa, A = India & Mainland Asia, J = Japan, O = Australia
 */
const WORLD_ASCII_MAP: string[] = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 00
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 01
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGG~~~~~~~~~~~~~~~VVVVVV~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 02
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~~~~~~~~~~~~VVVVVVVVV~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 03
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~~~~~~~~~~~~VVVVVVVVVVVVRRRRRRRRRRRRRRRRRR~~~~~~~~~~~~~', // 04
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~LLL~~~~~~~VVVVVVVVVVVVRRRRRRRRRRRRRRRRRRRRR~~~~~~~~~~~', // 05
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGG~~LLLLL~~~~~~VVVVVV~VVVV~RRRRRRRRRRRRRRRRRRRRRRR~~~~~~~~~~', // 06
  '~NNNNN~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGG~~~~LLL~~~~~~~VVVVV~~VVVV~RRRRRRRRRRRRRRRRRRRRRRR~~~~~~~~~~', // 07
  'NNNNNNNNN~~~~~~~~~~~~~~~~~~~~GGGGGGGG~~~~~~~~~~~~~~VVVV~~~~VVV~RRRRRRRRRRRRRRRAAAAAAA~~~~~~~~~~~', // 08
  'NNNNNNNNNNNN~~~~~~NNNNNN~~~~~~GGGGGG~~~~~~~UUU~~~~~~VVV~~~~~~~~RRRRRRRRRRRRAAAAAAAAAAAA~~~~~~~~~', // 09
  '~~~~NNNNNNNNNNNN~~NNNNNNN~~~~~~GGGG~~~~~~~~UUU~~~~~~~~EE~~~~EEERRRRRRRRRRRRAAAAAAAAAAAA~~~~~~~~~', // 10
  '~~~~~NNNNNNNNNNNNNNNNNNNNNNN~~~GG~~~~~~~~~~UUUU~~~~~~EEEEEEEEEERRRRRRRRRRRRAAAAAAAAAAA~~~~~~~~~~', // 11
  '~~~~~~NNNNNNNNNNNNNNNNNNNNNNN~~~~~~~~~~~UUUUUUU~~~EEEEEEEEEEEEERRRRRRRRRRRRAAAAAAAAAA~~~~~~JJJ~~', // 12
  '~~~~~~~NNNNNNNNNNNNNNNNNNNNN~~~~~~~~~~~~UU~UUUUU~~~EEEEEEEEEEEERRRRRRRRRRRRAAAAAAAAAA~~~~~~JJJ~~', // 13
  '~~~~~~~NNNNNNNNNNNNNNNNNNNN~~~~~~~~~~~~~U~~UUUUU~~~~EEEEEEEEEEERRRRRRRRRRRRAAAAAAAAAA~~~~~~JJ~~~', // 14
  '~~~~~~~NNNNNNNNNNNNNNNNNNN~~~~~~~~~~~~~~~~~UUUUU~~EEEEEEEEEIIIRRRRAAAAAAAAAAAAAAAAAAAA~~~~JJ~~~', // 15
  '~~~~~~~~NNNNNNNNNNNNNNNNNNNN~~~~~~~~~~~~~~~~~~~~~~EEEE~~IIII~~E~~~~AAAAAAAAAAAAAAAA~~AA~~~~JJJ~~', // 16
  '~~~~~~~~NNNNNNNNNNNNNNNNNN~~~~~~~~~~~~~~~~~~~~~~~~EEE~~~IIII~~~EEE~AAAAAAAAAAAAAAAA~~A~~~~~JJJ~~', // 17
  '~~~~~~~~~NNNNNNNNNNNNNNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~IIII~~~MMMM~AAAAAAAAAAAAAAAAA~~~~~JJJ~~~', // 18
  '~~~~~~~~~~NNNNNNNNNNNNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMM~~AAAAAAAAAAAAAAAA~~~~JJJJ~~~', // 19
  '~~~~~~~~~~N~NNNNNNNNNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMM~~MMMMMMM~~~AAAAAAAAAAAAAAA~~~JJJ~~~~~', // 20
  '~~~~~~~~~~N~NNNNNNNNN~NN~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMMMMMMMMMMMM~~~~AAAAAAAAAAAAA~~~~JJ~~~~~~', // 21
  '~~~~~~~~~~~~NNNNN~~~~~NN~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMMMMMMMMMMMM~~~~~AAAAAA~AAAAAA~~~JJ~~~~~~', // 22
  '~~~~~~~~~~~~~NNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMMMM~MMMMMM~~~~~~AAAA~~AAAAAA~~~J~~~~~~~', // 23
  '~~~~~~~~~~~~~~NNNN~~~NN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMMM~~MMMMM~~~~~~AAAA~~~AAAAA~~~~~~~~~~~', // 24
  '~~~~~~~~~~~~~~~NNNNNNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMM~~MMMM~~~~~~~~AA~~~~AAAAAA~~~~~~~~~~', // 25
  '~~~~~~~~~~~~~~~~NNNNN~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~MMMMMM~~MMM~~~~~~~~~A~~~~~~AA~~~~~~~~~~~~~', // 26
  '~~~~~~~~~~~~~~~~~~NNN~~~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~~AA~~~~~~~~~~~~~', // 27
  '~~~~~~~~~~~~~~~~~~~NNN~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~A~~~~~~~~~~~~~~', // 28
  '~~~~~~~~~~~~~~~~~~~~NN~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 29
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 30
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 31
  '~~~~~~~~~~~~~~~~~~~~~~SSSSSS~~~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 32
  '~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSS~~~~~~~~~~~~~~~~~~~~~~FFFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 33
  '~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSS~~~~~~~~~~~~~~~~~~~FFFFFFFF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 34
  '~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSSSS~~~~~~~~~~~~~~~~~FFFFFFFF~~~~~~~~~~~~~~~OOO~~~~OO~~~~~~~~~~~', // 35
  '~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSSSS~~~~~~~~~~~~~~~~FFFFFFFF~~~~~~~~~~~~~OOOOOO~~OOOO~~~~~~~~~~', // 36
  '~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSSSS~~~~~~~~~~~~~~~FFFFFFF~~~~~~~~~~~~OOOOOOOOOOOOOOOO~~~~~~~~', // 37
  '~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSSS~~~~~~~~~~~~~~~~FFFFFFF~~~~~~~~~~~OOOOOOOOOOOOOOOOOO~~~~~~~', // 38
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSS~~~~~~~~~~~~~~~~~FFFFFF~~~~~~~~~~OOOOOOOOOOOOOOOOOOOO~~~~~~', // 39
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSS~~~~~~~~~~~~~~~~~~FFFFFF~~~~~~~~~~OOOOOOOOOOOOOOOOOOOO~~~~~~', // 40
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSSS~~~~~~~~~~~~~~~~~~~FFFFFF~~~~~~~~~~OOOOOOOOOOOOOOOOOOOO~~~~~~', // 41
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSSS~~~~~~~~~~~~~~~~~~~~~FFFF~~~~~~~~~~~OOOOOOOOOOOOOOOOOOOO~~~~~~', // 42
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSSS~~~~~~~~~~~~~~~~~~~~~~FFFF~~~~~~~~~~~OOOOO~~~~OOOOOOOOOOO~~~~~~', // 43
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSSS~~~~~~~~~~~~~~~~~~~~~~~FFF~~~~~~~~~~~~OOOO~~~~~OOOOOOOOOO~~~~~~~', // 44
  '~~~~~~~~~~~~~~~~~~~~~~~SSSSSSSS~~~~~~~~~~~~~~~~~~~~~~~~FFF~~~~~~~~~~~~~~~~~~~~~~~~OOOO~~~~~~~~~~', // 45
  '~~~~~~~~~~~~~~~~~~~~~~~~SSSSSSS~~~~~~~~~~~~~~~~~~~~~~~~~F~~~~~~~~~~~~~~~~~~~~~~~~~~OO~~~~~~~~~~~', // 46
  '~~~~~~~~~~~~~~~~~~~~~~~~SSSS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 47
  '~~~~~~~~~~~~~~~~~~~~~~~~SSS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 48
  '~~~~~~~~~~~~~~~~~~~~~~~~SSS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 49
  '~~~~~~~~~~~~~~~~~~~~~~~~SS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 50
  '~~~~~~~~~~~~~~~~~~~~~~~~SS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 51
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 52
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 53
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 54
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 55
];

const CHAR_TO_BIOME: Record<string, BiomeId> = {
  U: 'uk',
  V: 'scandinavia',
  E: 'europe',
  I: 'southern_europe',
  R: 'eastern_europe',
  G: 'greenland',
  L: 'iceland',
  N: 'north_america',
  S: 'south_america',
  M: 'mediterranean',
  F: 'africa',
  A: 'asia',
  J: 'japan',
  O: 'australia',
};

function buildExpandedWorldChars(): string[] {
  const protectedCoords = new Set<string>();
  for (const p of WORLD_PORTS) protectedCoords.add(`${p.x},${p.y}`);
  for (const n of WORLD_NODES) protectedCoords.add(`${n.x},${n.y}`);
  for (const b of Object.values(BIOMES)) protectedCoords.add(`${b.spawnTile.x},${b.spawnTile.y}`);

  const raw: string[][] = Array.from({ length: MAP_HEIGHT }, (_, y) =>
    Array.from({ length: MAP_WIDTH }, (__, x) => {
      const bx = Math.floor(x / ASCII_SCALE);
      const by = Math.floor(y / ASCII_SCALE);
      return WORLD_ASCII_MAP[by]?.[bx] ?? '~';
    })
  );

  // Coastal smoothing: chamfer convex corners and fill concave inner L-elbows for organic 4.5x coastlines
  const smoothed: string[][] = raw.map((row) => [...row]);
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (protectedCoords.has(`${x},${y}`)) continue;
      const bxFloat = x / ASCII_SCALE;
      const byFloat = y / ASCII_SCALE;
      const bx = Math.floor(bxFloat);
      const by = Math.floor(byFloat);
      const fx = bxFloat - bx;
      const fy = byFloat - by;
      const inEdgeX = fx < 0.28 || fx > 0.72;
      const inEdgeY = fy < 0.28 || fy > 0.72;
      if (!inEdgeX || !inEdgeY) continue;

      const dx = fx < 0.5 ? -1 : 1;
      const dy = fy < 0.5 ? -1 : 1;
      const cur = raw[y][x];

      const nH = WORLD_ASCII_MAP[by]?.[bx + dx] ?? '~';
      const nV = WORLD_ASCII_MAP[by + dy]?.[bx] ?? '~';
      const oppH = WORLD_ASCII_MAP[by]?.[bx - dx] ?? '~';
      const oppV = WORLD_ASCII_MAP[by + dy * -1]?.[bx] ?? '~';

      if (cur !== '~') {
        // Chamfer convex outer corner only when opposite sides are solidly supported (never narrows 1-tile necks)
        if (nH === '~' && nV === '~' && oppH === cur && oppV === cur) {
          smoothed[y][x] = '~';
        }
      } else {
        // Fill concave inner L-elbow when two adjacent neighbors + diagonal belong to the same continent
        const nD = WORLD_ASCII_MAP[by + dy]?.[bx + dx] ?? '~';
        if (nH !== '~' && nH === nV && nH === nD) {
          smoothed[y][x] = nH;
        }
      }
    }
  }

  return smoothed.map((row) => row.join(''));
}

const EXPANDED_WORLD_CHARS = buildExpandedWorldChars();

export function getBiomeAt(x: number, y: number): BiomeId {
  const ch = EXPANDED_WORLD_CHARS[y]?.[x];
  if (ch && CHAR_TO_BIOME[ch]) return CHAR_TO_BIOME[ch];
  const bx = Math.floor(x / ASCII_SCALE);
  const by = Math.floor(y / ASCII_SCALE);
  if (bx < 39) {
    if (bx >= 28 && by <= 13) return 'greenland';
    return by < 31 ? 'north_america' : 'south_america';
  }
  if (bx >= 40 && bx <= 47 && by >= 4 && by <= 8) return 'iceland';
  if (bx <= 49 && by <= 16) return 'uk';
  if (bx >= 50 && bx <= 62 && by <= 9) return 'scandinavia';
  if (bx >= 50 && bx <= 62 && by <= 17) return 'europe';
  if (bx >= 63 && bx <= 85 && by <= 15) return 'eastern_europe';
  if (bx <= 66) return by >= 27 ? 'africa' : 'mediterranean';
  if (bx >= 87 && by <= 25) return 'japan';
  if (by >= 33) return 'australia';
  return 'asia';
}

export function getPortAt(x: number, y: number, ports: WorldPort[] = WORLD_PORTS): WorldPort | undefined {
  return ports.find((p) => p.x === x && p.y === y);
}

export function getBiomePort(biome: BiomeId): WorldPort {
  if (biome === 'ancient_greece') return GREECE_PORTS[0];
  return WORLD_PORTS.find((p) => p.biome === biome) ?? WORLD_PORTS[0];
}

export const MAX_HERO_LEVEL = 250;

export function getTierForLevel(level: number): number {
  return Math.max(1, Math.min(10, Math.floor(Math.max(1, level) / 25) + 1));
}

export function getTierLevelBounds(tier: number): { minLevel: number; maxLevel: number } {
  const t = Math.max(1, Math.min(12, Math.round(tier)));
  const minLevel = t === 1 ? 1 : (t - 1) * 25;
  const maxLevel = t >= 11 ? t * 25 : t >= 10 ? MAX_HERO_LEVEL : t * 25 - 1;
  return { minLevel, maxLevel };
}

/**
 * Exponential XP curve across Tiers 1–10 tuned for the 3-era progression structure:
 * - T1–T2 (Mob Meta): ~100–360 XP/lv
 * - T3–T7 (Boss & Early-Raid Meta): ~550–105,000 XP/lv
 * - T7–T10 (Raid Farming Supremacy): ~110,000–1,250,000+ XP/lv (aligned with 750,000 XP T10 Raid clears)
 */
export function getXpRequiredForNextLevel(level: number): number {
  const clampedLevel = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
  const tier = getTierForLevel(clampedLevel);
  const tierStart = tier === 1 ? 1 : (tier - 1) * 25;
  const levelInTier = Math.max(0, clampedLevel - tierStart);
  const tierExpBase = 240 * Math.pow(2.12, tier - 1);
  const tierLateBoost = tier >= 5 ? Math.pow(1.24, tier - 4) : 1;
  const inTierRamp = 1 + levelInTier * 0.036;
  return Math.round(tierExpBase * tierLateBoost * inTierRamp);
}

export interface XpGainResult {
  newLevel: number;
  newXp: number;
  levelsGained: number;
  nextLevelXpRequired: number;
}

export function applyXpGain(
  startLevel: number,
  startXp: number,
  gainedXp: number
): XpGainResult {
  let level = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(startLevel)));
  let xp = Math.max(0, Math.round(startXp)) + Math.max(0, Math.round(gainedXp));
  let levelsGained = 0;

  while (level < MAX_HERO_LEVEL) {
    const req = getXpRequiredForNextLevel(level);
    if (xp >= req) {
      xp -= req;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }

  const nextLevelXpRequired = getXpRequiredForNextLevel(level);
  if (level >= MAX_HERO_LEVEL) {
    xp = Math.min(xp, nextLevelXpRequired);
  }

  return {
    newLevel: level,
    newXp: xp,
    levelsGained,
    nextLevelXpRequired,
  };
}

export function getXpProgressPct(level: number, xp: number): number {
  const req = getXpRequiredForNextLevel(level);
  if (req <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((Math.max(0, xp) / req) * 100)));
}

export function getCumulativeXpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
  let total = 0;
  for (let lv = 1; lv < clamped; lv++) {
    total += getXpRequiredForNextLevel(lv);
  }
  return total;
}

export function getHeroTotalCumulativeXp(level: number, xp: number): number {
  return getCumulativeXpForLevel(level) + Math.max(0, Math.round(xp));
}

export function isZoneAboveHeroTier(biomeId: BiomeId, heroTier: number): boolean {
  const biome = BIOMES[biomeId];
  return biome ? biome.minTier > heroTier : false;
}

export function findNearestPort(x: number, y: number): WorldPort {
  let nearest = WORLD_PORTS[0];
  let bestDistSq = Infinity;
  for (const port of WORLD_PORTS) {
    const dx = port.x - x;
    const dy = port.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = port;
    }
  }
  return nearest;
}

export function resolveDefeatRespawnLocation(
  heroTier: number,
  unlockedShrineIds: string[],
  heroPos: { x: number; y: number },
  lastUnlockedShrineId?: string
): { x: number; y: number; label: string; kind: 'shrine' | 'port' } {
  const orderedIds = lastUnlockedShrineId
    ? [...unlockedShrineIds.filter((id) => id !== lastUnlockedShrineId), lastUnlockedShrineId]
    : [...unlockedShrineIds];

  for (let i = orderedIds.length - 1; i >= 0; i--) {
    const shrineId = orderedIds[i];
    const shrine = WORLD_NODES.find((n) => n.kind === 'shrine' && n.id === shrineId);
    if (shrine && !isZoneAboveHeroTier(shrine.biome, heroTier)) {
      return {
        x: shrine.x,
        y: shrine.y,
        label: shrine.label,
        kind: 'shrine',
      };
    }
  }

  const nearestPort = findNearestPort(heroPos.x, heroPos.y);
  return {
    x: nearestPort.x,
    y: nearestPort.y,
    label: nearestPort.name,
    kind: 'port',
  };
}

export function generateWorldMap(): MapTileCell[][] {
  const grid: MapTileCell[][] = [];

  for (let y = 0; y < MAP_HEIGHT; y++) {
    const row: MapTileCell[] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      const ch = EXPANDED_WORLD_CHARS[y]?.[x] ?? '~';
      const biome = getBiomeAt(x, y);

      if (ch === '~') {
        const waterPortal = WORLD_NODES.find((n) => n.x === x && n.y === y && n.kind === 'portal');
        if (waterPortal) {
          row.push({ x, y, biome: waterPortal.biome, tile: 'portal', walkable: true });
        } else {
          row.push({ x, y, biome, tile: 'water', walkable: false });
        }
        continue;
      }

      const bx = Math.floor(x / ASCII_SCALE);
      const by = Math.floor(y / ASCII_SCALE);
      let tile: TileType = 'meadow';
      let walkable = true;

      const groveWave =
        Math.sin(x * 0.21 + y * 0.17) + Math.cos(x * 0.15 - y * 0.24);

      if (biome === 'uk') {
        tile = groveWave > 0.58 ? 'pine' : 'meadow';
        if (
          (x === sc(88) && y === sc(26)) ||
          (x === sc(92) && y === sc(26)) ||
          (x === sc(88) && y === sc(30)) ||
          (x === sc(90) && y === sc(20))
        ) {
          tile = 'stone_circle';
        }
        if (by === 9 && (bx === 44 || bx === 45)) {
          tile = 'mountain';
          walkable = true;
        }
      } else if (biome === 'scandinavia') {
        tile = by <= 4 ? 'tundra' : 'pine';
        if (
          (x === sc(106) && y === sc(8)) ||
          (x === sc(108) && y === sc(10)) ||
          (x === sc(118) && y === sc(6))
        ) {
          tile = 'mountain';
          walkable = false;
        }
        if ((x === sc(110) && y === sc(8)) || (x === sc(118) && y === sc(12))) {
          tile = 'stone_circle';
        }
      } else if (biome === 'europe') {
        tile = groveWave > 0.45 ? 'pine' : 'meadow';
        if ((bx === 55 && by === 15) || (bx === 56 && by === 15)) {
          tile = 'forum';
        } else if ((bx === 52 && by === 12) || (bx === 57 && by === 11) || (bx === 63 && by === 12)) {
          tile = 'pine';
        } else if (x === sc(118) && (y === sc(26) || y === sc(27))) {
          tile = 'mountain';
          walkable = false;
        } else if ((bx === 51 && by === 16) || (bx === 62 && by === 16)) {
          tile = 'forum';
        }
        if ((x === sc(108) && y === sc(24)) || (x === sc(116) && y === sc(28))) {
          tile = 'labyrinth';
          walkable = true;
        }
      } else if (biome === 'southern_europe') {
        tile = groveWave > 0.35 ? 'meadow' : 'forum';
        if (by === 15 && bx >= 57) {
          tile = 'pine';
        }
        if ((x === 255 && y === 75) || (x === 262 && y === 80)) {
          tile = 'labyrinth';
          walkable = true;
        } else if (x === 267 && y === 82) {
          tile = 'mountain';
          walkable = true;
        }
      } else if (biome === 'eastern_europe') {
        tile = by <= 8 ? (groveWave > 0.35 ? 'pine' : 'tundra') : groveWave > 0.25 ? 'pine' : 'meadow';
        if ((x === sc(136) && y === sc(24)) || (x === sc(148) && y === sc(14))) {
          tile = 'stone_circle';
        } else if (bx === 65 && by === 11) {
          tile = 'forum';
        } else if (by === 5 && (bx === 76 || bx === 77) && Math.abs(x - sc(154)) > 1) {
          tile = 'mountain';
          walkable = false;
        }
      } else if (biome === 'greenland') {
        tile = 'tundra';
        if (x === sc(70) && y === sc(10)) {
          tile = 'stone_circle';
          walkable = true;
        }
        if (
          (x === sc(66) && y === sc(4)) ||
          (x === sc(68) && y === sc(6)) ||
          (x === sc(74) && y === sc(8)) ||
          (x === sc(72) && y === sc(14))
        ) {
          tile = 'mountain';
          walkable = false;
        }
      } else if (biome === 'iceland') {
        tile = 'tundra';
        walkable = true;
        if (
          (x <= 188 && y <= 29) ||
          (x >= 203 && y <= 29) ||
          (x === 190 && y === 24) ||
          (x === 201 && y === 24)
        ) {
          tile = 'mountain';
          walkable = false;
        } else if (Math.abs(x - 196) <= 1 && Math.abs(y - 28) <= 1) {
          tile = 'forum';
          walkable = true;
        }
      } else if (biome === 'north_america') {
        if (by >= 21) {
          tile = 'jungle';
          if (
            (x === sc(30) && y === sc(46)) ||
            (x === sc(42) && y === sc(50)) ||
            (x === sc(34) && y === sc(52))
          ) {
            tile = 'ziggurat';
          }
        } else {
          tile = groveWave > 0.48 ? 'pine' : 'prairie';
          if (
            (x === sc(26) && y === sc(24)) ||
            (x === sc(34) && y === sc(24)) ||
            (x === sc(42) && y === sc(28))
          ) {
            tile = 'ziggurat';
          }
          if (by >= 11 && by <= 15 && (bx === 8 || bx === 9)) {
            tile = 'mountain';
            walkable = y % 2 === 0;
          }
        }
      } else if (biome === 'south_america') {
        if (bx <= 22 && by >= 35 && by <= 40) {
          tile = 'mountain';
          walkable = y % 2 === 0;
        } else if (by >= 41) {
          tile = 'plateau';
          if ((x === sc(52) && y === sc(84)) || (x === sc(48) && y === sc(92))) tile = 'sun_temple';
        } else {
          tile = 'jungle';
          if ((x === sc(56) && y === sc(72)) || (x === sc(64) && y === sc(76))) tile = 'sun_temple';
        }
      } else if (biome === 'mediterranean') {
        if (by <= 19) {
          tile = 'sand';
          if ((x === sc(122) && y === sc(36)) || (x === sc(126) && y === sc(38))) {
            tile = 'labyrinth';
          }
        } else if (by <= 24 && bx >= 60) {
          tile = 'reed';
          if ((x === sc(122) && y === sc(44)) || (x === sc(126) && y === sc(48))) tile = 'ziggurat';
        } else {
          tile = 'sand';
          if ((x === sc(112) && y === sc(48)) || (x === sc(114) && y === sc(50))) {
            tile = 'sun_temple';
          } else if (x === sc(108) && y === sc(42)) {
            tile = 'clay_ruin';
          }
        }
      } else if (biome === 'africa') {
        if (by >= 32 && by <= 36 && bx <= 57) {
          tile = 'jungle';
        } else {
          tile = 'savanna';
        }
        if (
          (x === sc(100) && y === sc(58)) ||
          (x === sc(116) && y === sc(78)) ||
          (x === sc(112) && y === sc(86))
        ) {
          tile = 'clay_ruin';
        }
        if (y === sc(68) && (x === sc(116) || x === sc(118))) {
          tile = 'mountain';
          walkable = false;
        }
      } else if (biome === 'asia') {
        if (bx <= 77 && by >= 19) {
          tile = groveWave > 0.66 ? 'pine' : 'plateau';
          if ((x === sc(144) && y === sc(48)) || (x === sc(148) && y === sc(42))) tile = 'stepwell';
        } else if (y === sc(34) && bx >= 72 && bx <= 79 && Math.abs(x - sc(150)) > 2) {
          tile = 'mountain';
          walkable = false;
        } else if (by >= 11 && by <= 19 && bx >= 79) {
          tile = 'mountain';
          walkable = true;
          if (
            (x === sc(162) && y === sc(28)) ||
            (x === sc(166) && y === sc(32)) ||
            (x === sc(164) && y === sc(24))
          ) {
            tile = 'pagoda';
          }
        } else {
          tile = groveWave > 0.62 ? 'pine' : 'plateau';
          if (bx >= 80 && by >= 22) tile = 'jungle';
        }
      } else if (biome === 'japan') {
        tile = 'cherry_grove';
        if ((x === sc(182) && y === sc(30)) || (x === sc(180) && y === sc(38))) {
          tile = 'pagoda';
        }
      } else if (biome === 'australia') {
        tile = 'red_outback';
        if (
          (x === sc(162) && y === sc(80)) ||
          (x === sc(166) && y === sc(80)) ||
          (x === sc(160) && y === sc(84))
        ) {
          tile = 'sun_temple';
        }
        if (y === sc(74) && (x === sc(168) || x === sc(170))) {
          tile = 'mountain';
          walkable = false;
        }
      }

      const onRoadSeg = (x1: number, y1: number, x2: number, y2: number): boolean => {
        const sx1 = sc(x1);
        const sy1 = sc(y1);
        const sx2 = sc(x2);
        const sy2 = sc(y2);
        if (sx1 === sx2) {
          return x === sx1 && y >= Math.min(sy1, sy2) && y <= Math.max(sy1, sy2);
        }
        if (sy1 === sy2) {
          return y === sy1 && x >= Math.min(sx1, sx2) && x <= Math.max(sx1, sx2);
        }
        return false;
      };

      const onExactSeg = (x1: number, y1: number, x2: number, y2: number): boolean => {
        if (x1 === x2) return x === x1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
        if (y1 === y2) return y === y1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
        return false;
      };

      // Key regional highways connecting Shrines, Obelisks, Spawn & Coastal Ports (576x338)
      const isRegionalRoad =
        // UK highways
        (biome === 'uk' &&
          (onRoadSeg(90, 22, 90, 30) ||
            onRoadSeg(90, 30, 95, 30) ||
            onRoadSeg(95, 30, 95, 31))) ||
        // Scandinavia trails
        (biome === 'scandinavia' &&
          (onRoadSeg(104, 12, 104, 19) ||
            onRoadSeg(104, 12, 110, 12) ||
            onRoadSeg(110, 10, 110, 12) ||
            onRoadSeg(110, 10, 116, 10) ||
            onRoadSeg(116, 8, 116, 10))) ||
        // Continental Europe imperial roads (including Appian gateway down to Rome)
        (biome === 'europe' &&
          (onRoadSeg(106, 30, 122, 30) ||
            onRoadSeg(106, 26, 106, 30) ||
            onRoadSeg(110, 30, 110, 31) ||
            onExactSeg(sc(110), sc(31), sc(110), sc(31) + 1) ||
            onRoadSeg(114, 28, 114, 30) ||
            onExactSeg(257, 63, 257, 71) ||
            onRoadSeg(122, 28, 122, 30))) ||
        // Southern Europe Appian Way connecting Continental Europe, Rome, Ostia & Brundisium Portal
        (biome === 'southern_europe' &&
          (onExactSeg(257, 68, 257, 84) ||
            onExactSeg(252, 82, 269, 82) ||
            onExactSeg(256, 74, 260, 74) ||
            onExactSeg(254, 74, 256, 74) ||
            onExactSeg(258, 78, 261, 78) ||
            onExactSeg(264, 70, 264, 83) ||
            onExactSeg(269, 82, 269, 83))) ||
        // Eastern Europe & Russia Carpathian-Ural roads
        (biome === 'eastern_europe' &&
          (onRoadSeg(128, 26, 134, 26) ||
            onExactSeg(sc(132), sc(26), sc(132), 67) ||
            onExactSeg(295, 67, sc(132), 67) ||
            onExactSeg(295, 67, 295, 71) ||
            onRoadSeg(134, 20, 134, 26) ||
            onRoadSeg(130, 22, 138, 22) ||
            onRoadSeg(138, 20, 138, 22) ||
            onRoadSeg(138, 12, 138, 20) ||
            onRoadSeg(138, 12, 146, 12) ||
            onRoadSeg(146, 12, 158, 12) ||
            onRoadSeg(158, 10, 158, 12))) ||
        // Greenland trails
        (biome === 'greenland' &&
          (onRoadSeg(66, 8, 66, 21) ||
            onRoadSeg(66, 21, 67, 21) ||
            onExactSeg(sc(67), sc(21), sc(67), sc(21) + 2) ||
            onRoadSeg(66, 12, 68, 12) ||
            onRoadSeg(64, 8, 66, 8))) ||
        // North America trails
        (biome === 'north_america' &&
          (onRoadSeg(30, 32, 55, 32) ||
            onRoadSeg(30, 28, 30, 32) ||
            onRoadSeg(32, 32, 32, 50) ||
            onRoadSeg(32, 50, 38, 50) ||
            onRoadSeg(38, 50, 38, 52))) ||
        // South America trails
        (biome === 'south_america' &&
          (onRoadSeg(50, 72, 73, 72) ||
            onRoadSeg(50, 72, 50, 80) ||
            onRoadSeg(48, 80, 50, 80) ||
            onRoadSeg(48, 80, 48, 88))) ||
        // Mediterranean & Nile roads
        (biome === 'mediterranean' &&
          (onRoadSeg(122, 41, 122, 44) ||
            onExactSeg(275, 92, 279, 92) ||
            onExactSeg(277, 90, 277, 92) ||
            onRoadSeg(124, 40, 124, 41) ||
            onExactSeg(261, 92, 263, 92) ||
            onRoadSeg(116, 44, 126, 44) ||
            onRoadSeg(116, 40, 116, 52))) ||
        // Sub-Saharan Africa caravan trails
        (biome === 'africa' &&
          (onRoadSeg(96, 60, 114, 60) ||
            onRoadSeg(96, 60, 96, 63) ||
            onRoadSeg(114, 54, 114, 80))) ||
        // Asia roads
        (biome === 'asia' &&
          (onRoadSeg(164, 30, 164, 50) ||
            onRoadSeg(146, 44, 164, 44) ||
            onRoadSeg(164, 50, 167, 50) ||
            onRoadSeg(167, 50, 167, 51) ||
            onExactSeg(sc(167), sc(51), sc(167), sc(51) + 1))) ||
        // Japan mountain trails
        (biome === 'japan' &&
          (onRoadSeg(182, 28, 182, 38) ||
            onRoadSeg(182, 28, 184, 28) ||
            onRoadSeg(179, 38, 182, 38) ||
            onRoadSeg(179, 38, 179, 43) ||
            onRoadSeg(179, 43, 180, 43) ||
            onExactSeg(sc(180), sc(43), sc(180), sc(43) + 1) ||
            onExactSeg(sc(180), sc(43) + 1, sc(180) + 2, sc(43) + 1))) ||
        // Australia songline roads
        (biome === 'australia' &&
          (onRoadSeg(156, 82, 179, 82) ||
            onRoadSeg(156, 78, 156, 82) ||
            onRoadSeg(164, 76, 164, 82) ||
            onRoadSeg(179, 82, 179, 86) ||
            onExactSeg(sc(179), sc(86), sc(179) + 1, sc(86))));

      // Apply safe-zone town plaza paving around town centers
      for (const town of SAFE_TOWN_FOOTPRINTS) {
        if (Math.abs(x - town.centerX) <= 1 && Math.abs(y - town.centerY) <= 1 && ch !== '~') {
          tile = 'forum';
          walkable = true;
        }
      }

      // Stamp Japan Astral Spire Teleport Road, Iceland Teleport Road, Gates of Tartarus & Town road connectors
      const isSpireAndTownRoad =
        (biome === 'europe' && onExactSeg(248, 63, 248, 68)) ||
        (biome === 'southern_europe' &&
          (onExactSeg(257, 77, 258, 77) || onExactSeg(269, 80, 269, 82))) ||
        (biome === 'iceland' && onExactSeg(196, 28, 196, 34)) ||
        (biome === 'japan' && onExactSeg(410, 58, 410, 63));

      if (isRegionalRoad || isSpireAndTownRoad) {
        tile = 'road';
        walkable = true;
      }

      // World Nodes override terrain
      const node = WORLD_NODES.find((n) => n.x === x && n.y === y);
      if (node) {
        if (node.kind === 'obelisk') tile = 'obelisk';
        if (node.kind === 'shrine') tile = 'shrine';
        if (node.kind === 'spell_shop') tile = 'spell_shop';
        if (node.kind === 'portal') tile = 'portal';
        walkable = true;
      }

      // Coastal Port overrides terrain
      const port = getPortAt(x, y);
      if (port) {
        tile = 'port';
        walkable = true;
      }

      // Safe-Zone Town Center Monument overrides terrain
      const townCenter = SAFE_TOWN_FOOTPRINTS.find((t) => t.centerX === x && t.centerY === y);
      if (townCenter) {
        tile = 'town';
        walkable = true;
      }

      // Gates of Tartarus (Hades Final Story Landmark)
      if (x === 269 && y === 80) {
        tile = 'gates_tartarus';
        walkable = true;
      }

      // European Colosseum Arenas (Roman Colosseum, Athenian Arena, Constantinople Hippodrome)
      const isColosseumTile =
        (x === 255 && y === 82) || (x === 264 && y === 72) || (x === 295 && y === 65);
      if (isColosseumTile) {
        tile = 'colosseum';
        walkable = true;
      }

      // Real-life Blocking Geographical Zones (Forests / Mountains / Historic Buildings)
      // Strictly never overwrite roads, ports, spawns, towns, spire, bastion, gates, colosseums, or WorldNodes
      const nearProtectedLandmark =
        Boolean(node) ||
        Boolean(port) ||
        Boolean(townCenter) ||
        SAFE_TOWN_FOOTPRINTS.some((t) => Math.abs(t.centerX - x) <= 2 && Math.abs(t.centerY - y) <= 2) ||
        WORLD_NODES.some((n) => Math.abs(n.x - x) <= 1 && Math.abs(n.y - y) <= 1) ||
        WORLD_PORTS.some((p) => Math.abs(p.x - x) <= 1 && Math.abs(p.y - y) <= 1) ||
        Object.values(BIOMES).some((b) => Math.abs(b.spawnTile.x - x) <= 1 && Math.abs(b.spawnTile.y - y) <= 1);

      const isProtectedFeature =
        Boolean(node) ||
        Boolean(port) ||
        Boolean(townCenter) ||
        biome === 'iceland' ||
        (x === 269 && y === 80) ||
        isColosseumTile ||
        isRegionalRoad ||
        isSpireAndTownRoad ||
        Object.values(BIOMES).some((b) => b.spawnTile.x === x && b.spawnTile.y === y);

      if (!isProtectedFeature) {
        const blk = getWorldBlockedRectAt(x, y);
        if (blk && ch !== '~') {
          tile = blk.kind;
          walkable = false;
        } else if (
          !nearProtectedLandmark &&
          ch !== '~' &&
          tile !== 'mountain' &&
          tile !== 'stone_circle' &&
          tile !== 'ziggurat' &&
          tile !== 'sun_temple' &&
          tile !== 'stepwell' &&
          tile !== 'pagoda' &&
          tile !== 'labyrinth' &&
          tile !== 'clay_ruin'
        ) {
          // Sparse deterministic regional cosmetic buildings (cottages, towers, mills, smithies, chapels)
          const bldSeed = Math.abs((x * 73856093) ^ (y * 19349663)) % 1000;
          const onSparseGrid = x % 4 === 1 && y % 4 === 2;
          if (onSparseGrid && bldSeed < 185) {
            tile = 'building';
            walkable = false;
          }
        }
      }

      row.push({ x, y, biome, tile, walkable });
    }
    grid.push(row);
  }

  // Connect Towns, Strongholds/Bastions, Shrines, Quest Givers, Portals, Ports & Dungeon Entrances
  applyProceduralRoadNetwork(grid, {
    civicHubs: SAFE_TOWN_FOOTPRINTS.map((t) => ({
      x: t.centerX,
      y: t.centerY,
      biome: t.biomeId,
    })),
    pois: [
      ...WORLD_NODES.map((n) => ({
        x: n.x,
        y: n.y,
        biome: n.biome,
        priority: 'poi' as const,
      })),
      ...WORLD_PORTS.map((p) => ({
        x: p.x,
        y: p.y,
        biome: p.biome,
        priority: 'poi' as const,
      })),
    ],
    connectDungeonEntrances: true,
    maxBridgeSpan: 3,
  });

  // Sculpt intentional 2.5D physical obstacles (corridors, clearings, chokepoints, winding paths)
  // while keeping all roads, towns, shrines, quest NPCs, ports, spawns, and biome passages 100% passable.
  applyDungeonCrawlerObstacles(grid, {
    protectedPoints: [
      ...SAFE_TOWN_FOOTPRINTS.map((t) => ({ x: t.centerX, y: t.centerY, radius: t.safeRadius + 2 })),
      ...WORLD_NODES.map((n) => ({ x: n.x, y: n.y, radius: 2 })),
      ...WORLD_PORTS.map((p) => ({ x: p.x, y: p.y, radius: 2 })),
      ...Object.values(BIOMES).map((b) => ({ x: b.spawnTile.x, y: b.spawnTile.y, radius: 3 })),
      // Horsemen campaign NPCs
      { x: scaleWorldCoord(90), y: scaleWorldCoord(24), radius: 2 },
      { x: scaleWorldCoord(106), y: scaleWorldCoord(14), radius: 2 },
      { x: scaleWorldCoord(110), y: scaleWorldCoord(26), radius: 2 },
      { x: scaleWorldCoord(66), y: scaleWorldCoord(12), radius: 2 },
      { x: scaleWorldCoord(34), y: scaleWorldCoord(30), radius: 2 },
      { x: scaleWorldCoord(120), y: 88, radius: 2 },
      { x: scaleWorldCoord(128), y: scaleWorldCoord(26), radius: 2 },
      { x: scaleWorldCoord(164), y: scaleWorldCoord(32), radius: 2 },
      { x: scaleWorldCoord(182), y: scaleWorldCoord(32), radius: 2 },
      { x: scaleWorldCoord(164), y: scaleWorldCoord(82), radius: 2 },
    ],
    skipBiomes: ['iceland'],
  });

  return grid;
}

export interface WorldBlockedRect {
  id: string;
  name: string;
  kind: 'mountain' | 'dense_forest' | 'building';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const WORLD_BLOCKED_RECTS: WorldBlockedRect[] = [
  // United Kingdom
  { id: 'blk_uk_scottish_highlands', name: 'Scottish Highlands (Ben Nevis Peaks)', kind: 'mountain', x1: 196, y1: 43, x2: 200, y2: 46 },
  { id: 'blk_uk_caledonian_forest', name: 'Caledonian Primeval Woods', kind: 'dense_forest', x1: 206, y1: 47, x2: 209, y2: 50 },
  { id: 'blk_uk_snowdonia', name: 'Snowdonia Crags', kind: 'mountain', x1: 185, y1: 56, x2: 189, y2: 60 },
  { id: 'blk_uk_hadrians_bastion', name: "Hadrian's Wall Bastion", kind: 'building', x1: 198, y1: 53, x2: 200, y2: 54 },
  // Scandinavia
  { id: 'blk_scand_jotunheimen', name: 'Jotunheimen Range (Galdhopiggen)', kind: 'mountain', x1: 238, y1: 18, x2: 242, y2: 24 },
  { id: 'blk_scand_kjolen', name: 'Kjolen Alpine Divide', kind: 'mountain', x1: 250, y1: 14, x2: 254, y2: 17 },
  { id: 'blk_scand_tiilikka_forest', name: 'Tiilikka Boreal Taiga', kind: 'dense_forest', x1: 245, y1: 32, x2: 248, y2: 36 },
  { id: 'blk_scand_uppsala_hall', name: 'Uppsala Timber Hall', kind: 'building', x1: 257, y1: 20, x2: 258, y2: 21 },
  // Continental Europe
  { id: 'blk_eu_pyrenees', name: 'Pyrenees Range', kind: 'mountain', x1: 229, y1: 68, x2: 233, y2: 71 },
  { id: 'blk_eu_schwarzwald', name: 'Schwarzwald (Black Forest)', kind: 'dense_forest', x1: 250, y1: 49, x2: 254, y2: 53 },
  { id: 'blk_eu_swiss_alps', name: 'Pennine & Swiss Alps', kind: 'mountain', x1: 260, y1: 53, x2: 264, y2: 57 },
  { id: 'blk_eu_austrian_alps', name: 'Tyrolean & Austrian Alps', kind: 'mountain', x1: 269, y1: 52, x2: 273, y2: 56 },
  { id: 'blk_eu_lugdunum_keep', name: 'Lugdunum Stone Citadel', kind: 'building', x1: 241, y1: 52, x2: 242, y2: 53 },
  // Southern Europe
  { id: 'blk_seu_vesuvius', name: 'Mount Vesuvius & Apennines', kind: 'mountain', x1: 266, y1: 75, x2: 267, y2: 76 },
  { id: 'blk_seu_tuscan_woods', name: 'Tuscan Cypress Groves', kind: 'dense_forest', x1: 250, y1: 77, x2: 251, y2: 79 },
  { id: 'blk_seu_flavian_ruin', name: 'Flavian Amphitheatre Vaults', kind: 'building', x1: 253, y1: 79, x2: 254, y2: 80 },
  // Eastern Europe
  { id: 'blk_eeu_carpathians', name: 'Transylvanian Carpathians', kind: 'mountain', x1: 296, y1: 42, x2: 300, y2: 46 },
  { id: 'blk_eeu_bialowieza', name: 'Bialowieza Primeval Forest', kind: 'dense_forest', x1: 286, y1: 32, x2: 290, y2: 38 },
  { id: 'blk_eeu_bran_castle', name: 'Bran Castle Fortress', kind: 'building', x1: 296, y1: 54, x2: 298, y2: 55 },
  { id: 'blk_eeu_urals', name: 'Ural Mountain Spine', kind: 'mountain', x1: 342, y1: 34, x2: 345, y2: 48 },
  // Mediterranean, Africa, Americas, Asia, Japan & Australia Real-World Architectural Keeps
  { id: 'blk_med_qaitbay', name: 'Pharos Qaitbay Sea-Citadel', kind: 'building', x1: 268, y1: 94, x2: 270, y2: 95 },
  { id: 'blk_africa_zimbabwe', name: 'Great Zimbabwe Stone Enclosure', kind: 'building', x1: 249, y1: 174, x2: 251, y2: 175 },
  { id: 'blk_na_cahokia_stockade', name: 'Cahokia Grand Sun-Stockade', kind: 'building', x1: 77, y1: 75, x2: 78, y2: 76 },
  { id: 'blk_sa_sacsayhuaman', name: 'Sacsayhuamán Cyclopean Fortress', kind: 'building', x1: 118, y1: 171, x2: 120, y2: 172 },
  { id: 'blk_asia_forbidden_gate', name: 'Xianyang Imperial Bastion', kind: 'building', x1: 360, y1: 88, x2: 362, y2: 89 },
  { id: 'blk_japan_himeji', name: 'Shirasagi Mountain Castle', kind: 'building', x1: 407, y1: 79, x2: 408, y2: 80 },
  { id: 'blk_aus_stone_depot', name: 'Red-Ochre Songline Stronghold', kind: 'building', x1: 384, y1: 177, x2: 385, y2: 178 },
];

export function getWorldBlockedRectAt(x: number, y: number): WorldBlockedRect | undefined {
  for (const r of WORLD_BLOCKED_RECTS) {
    if (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2) return r;
  }
  return undefined;
}

export interface SafeTownFootprint {
  id: string;
  name: string;
  biomeId: BiomeId;
  centerX: number;
  centerY: number;
  safeRadius: number;
}

export const SAFE_TOWN_FOOTPRINTS: SafeTownFootprint[] = [
  { id: 'town_londinium', name: 'Londinium', biomeId: 'uk', centerX: 209, centerY: 68, safeRadius: 3 },
  { id: 'town_kirkwall', name: 'Kirkwall', biomeId: 'uk', centerX: 198, centerY: 49, safeRadius: 2 },
  { id: 'town_bergen', name: 'Bergen', biomeId: 'scandinavia', centerX: 236, centerY: 27, safeRadius: 3 },
  { id: 'town_lubeck', name: 'Lübeck', biomeId: 'europe', centerX: 248, centerY: 68, safeRadius: 3 },
  { id: 'town_verona', name: 'Verona', biomeId: 'southern_europe', centerX: 258, centerY: 77, safeRadius: 3 },
  { id: 'town_alexandria', name: 'Alexandria', biomeId: 'mediterranean', centerX: 275, centerY: 95, safeRadius: 2 },
  { id: 'town_jinja', name: 'Jinja', biomeId: 'africa', centerX: 228, centerY: 135, safeRadius: 2 },
  { id: 'town_kochi', name: 'Kochi', biomeId: 'asia', centerX: 346, centerY: 92, safeRadius: 2 },
  { id: 'town_dali', name: 'Dali', biomeId: 'asia', centerX: 369, centerY: 82, safeRadius: 2 },
  { id: 'town_nagasaki', name: 'Nagasaki', biomeId: 'japan', centerX: 403, centerY: 90, safeRadius: 2 },
  { id: 'town_vladivostok', name: 'Vladivostok', biomeId: 'eastern_europe', centerX: 302, centerY: 59, safeRadius: 3 },
  { id: 'town_thingvellir', name: 'Thingvellir & The Geyser Forge', biomeId: 'iceland', centerX: 196, centerY: 31, safeRadius: 2 },
  { id: 'town_brattahlid', name: 'Brattahlíð', biomeId: 'greenland', centerX: 149, centerY: 25, safeRadius: 2 },
  { id: 'town_quebec', name: 'Quebec City', biomeId: 'north_america', centerX: 72, centerY: 83, safeRadius: 2 },
  { id: 'town_veracruz', name: 'Veracruz', biomeId: 'north_america', centerX: 80, centerY: 108, safeRadius: 2 },
  { id: 'town_port_royal', name: 'Port Royal', biomeId: 'north_america', centerX: 96, centerY: 118, safeRadius: 2 },
  { id: 'town_cartagena', name: 'Cartagena', biomeId: 'south_america', centerX: 128, centerY: 162, safeRadius: 2 },
  { id: 'town_port_jackson', name: 'Port Jackson', biomeId: 'australia', centerX: 378, centerY: 185, safeRadius: 2 },
];

export function isCoordInSafeTown(x: number, y: number, biome?: BiomeId): boolean {
  if (biome === 'ancient_greece') return false;
  for (const t of SAFE_TOWN_FOOTPRINTS) {
    if (Math.abs(x - t.centerX) <= t.safeRadius && Math.abs(y - t.centerY) <= t.safeRadius) {
      return true;
    }
  }
  return false;
}

export const generatePangaeaMap = generateWorldMap;

export type ThreatLevelId = 'easy' | 'balanced' | 'hard' | 'deadly';

export interface ThreatInfo {
  id: ThreatLevelId;
  label: string;
  badgeClass: string;
  description: string;
}

export function getBiomeThreatInfo(biome: BiomeDefinition, heroTier: number): ThreatInfo {
  if (biome.maxTier < heroTier) {
    return {
      id: 'easy',
      label: 'Safe',
      badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400',
      description: 'Below your current tier. Relaxed combat and farming.',
    };
  }
  if (biome.minTier <= heroTier && biome.maxTier >= heroTier) {
    return {
      id: 'balanced',
      label: 'Balanced',
      badgeClass: 'bg-amber-500/15 border-amber-400/40 text-amber-400',
      description: 'Aligned with your current tier. Standard challenge.',
    };
  }
  const diff = biome.minTier - heroTier;
  if (diff === 1) {
    return {
      id: 'hard',
      label: 'Hard Threat',
      badgeClass: 'bg-orange-500/15 border-orange-400/40 text-orange-400',
      description: 'Above your tier. Mobs hit harder; caution advised.',
    };
  }
  return {
    id: 'deadly',
    label: 'Deadly Threat',
    badgeClass: 'bg-red-500/15 border-red-500/40 text-red-400',
    description: 'Far above your tier. Immediate danger or instant combat!',
  };
}

// =============================================================================
// SUNKEN ARCHIPELAGO OF ATLANTIS (SEPARATE PORTAL REALM · TIER 1–10 · POSEIDON)
// =============================================================================

export const GREECE_MAP_WIDTH = 288;
export const GREECE_MAP_HEIGHT = 180;

export interface GreeceIslandDef {
  id: string;
  tier: number;
  name: string;
  subtitle: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  center: { x: number; y: number };
  unlockSkinId?: string;
}

export const ANCIENT_GREECE_ISLANDS: GreeceIslandDef[] = [
  {
    id: 'island_ithaca',
    tier: 1,
    name: 'Outer Marble Plaza',
    subtitle: 'Sunken Arrival Terrace & Tidal Basin',
    x1: 18,
    y1: 68,
    x2: 62,
    y2: 108,
    center: { x: 40, y: 86 },
  },
  {
    id: 'island_delos',
    tier: 2,
    name: 'Fractured Aqueduct Terrace',
    subtitle: 'White-and-Gold Arches & Glowing Kelp Pools',
    x1: 64,
    y1: 42,
    x2: 96,
    y2: 72,
    center: { x: 80, y: 56 },
  },
  {
    id: 'island_athens',
    tier: 3,
    name: 'Grand Orichalcum Forum',
    subtitle: 'Sunken Marble Stoa & Hoplite Garrison',
    x1: 98,
    y1: 60,
    x2: 138,
    y2: 96,
    center: { x: 116, y: 78 },
    unlockSkinId: 'greece_athenian_strategos',
  },
  {
    id: 'island_delphi',
    tier: 4,
    name: 'Bioluminescent Coral Trench',
    subtitle: 'Tide-Caller Oracle Spires & Orichalcum Vents',
    x1: 78,
    y1: 14,
    x2: 118,
    y2: 45,
    center: { x: 96, y: 28 },
    unlockSkinId: 'greece_delphic_oracle',
  },
  {
    id: 'island_sparta',
    tier: 5,
    name: 'Abyssal Hoplite Causeway',
    subtitle: 'Flooded Colonnades & Phalanx Bastion',
    x1: 58,
    y1: 106,
    x2: 102,
    y2: 144,
    center: { x: 80, y: 124 },
    unlockSkinId: 'greece_spartan_hoplite',
  },
  {
    id: 'island_nemea',
    tier: 6,
    name: 'Coral-Reef Amphitheater',
    subtitle: 'Sunken Orichalcum Ring & Sea-Beast Ruins',
    x1: 114,
    y1: 98,
    x2: 158,
    y2: 132,
    center: { x: 135, y: 114 },
    unlockSkinId: 'greece_nemean_champion',
  },
  {
    id: 'island_crete',
    tier: 7,
    name: 'Flooded Orichalcum Labyrinth',
    subtitle: 'Submerged Vaults & Spiral Tidal Channels',
    x1: 96,
    y1: 142,
    x2: 158,
    y2: 174,
    center: { x: 126, y: 158 },
  },
  {
    id: 'island_aeaea',
    tier: 8,
    name: 'Luminous Coral Sanctuary',
    subtitle: 'Abyssal-Teal Tidal Pools & Tide-Caller Choir',
    x1: 168,
    y1: 78,
    x2: 208,
    y2: 118,
    center: { x: 188, y: 98 },
  },
  {
    id: 'island_tartarus',
    tier: 9,
    name: 'Deep Trench Aqueduct',
    subtitle: 'Fractured Obsidian-Marble Threshold',
    x1: 214,
    y1: 104,
    x2: 258,
    y2: 152,
    center: { x: 234, y: 128 },
  },
  {
    id: 'island_olympus',
    tier: 10,
    name: "Poseidon's Sunken Palace",
    subtitle: 'White-and-Gold Citadel · Lord of the Abyssal Tides',
    x1: 196,
    y1: 14,
    x2: 262,
    y2: 68,
    center: { x: 226, y: 40 },
  },
];

export function getGreeceIslandAt(x: number, y: number): GreeceIslandDef {
  for (const isl of ANCIENT_GREECE_ISLANDS) {
    if (x >= isl.x1 && x <= isl.x2 && y >= isl.y1 && y <= isl.y2) {
      return isl;
    }
  }
  let best = ANCIENT_GREECE_ISLANDS[0];
  let bestDistSq = Infinity;
  for (const isl of ANCIENT_GREECE_ISLANDS) {
    const dx = isl.center.x - x;
    const dy = isl.center.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = isl;
    }
  }
  return best;
}

export const GREECE_PORTS: WorldPort[] = [
  {
    id: 'port_ancient_greece',
    name: 'Orichalcum Grand Harbor, Atlantis',
    countryLabel: 'Atlantis',
    biome: 'ancient_greece',
    x: 105,
    y: 94,
    seaLabel: 'Atlantis Archipelago',
  },
];

export const GREECE_NODES: WorldNode[] = [
  {
    id: 'portal-to-world',
    x: 34,
    y: 86,
    kind: 'portal',
    biome: 'ancient_greece',
    label: 'Roman Return Portal (To Brundisium, Southern Europe)',
    portalTargetMap: 'world',
    portalTargetPos: { x: 268, y: 83 },
  },
  { id: 'sh-greece-ithaca', x: 40, y: 82, kind: 'shrine', biome: 'ancient_greece', label: 'Orichalcum Basin Spring (Outer Plaza · T1)' },
  { id: 'ob-greece-delos', x: 75, y: 58, kind: 'obelisk', biome: 'ancient_greece', label: 'Fractured Aqueduct Obelisk (T2)' },
  { id: 'shop-greece', x: 110, y: 78, kind: 'spell_shop', biome: 'ancient_greece', label: 'Grand Marble Plaza & Tide-Scriptorium' },
  { id: 'duelist-greece', x: 114, y: 78, kind: 'npc', biome: 'ancient_greece', label: 'Nikias of Atlantis — Tidal Card Duelist', duelistId: 'duelist-greece' },
  { id: 'sh-greece-delphi', x: 90, y: 32, kind: 'shrine', biome: 'ancient_greece', label: 'Bioluminescent Coral Font (T4)' },
  { id: 'chest-greece-sparta', x: 74, y: 124, kind: 'chest', biome: 'ancient_greece', label: 'Abyssal Hoplite Coffer (T5)' },
  { id: 'ob-greece-knossos', x: 114, y: 156, kind: 'obelisk', biome: 'ancient_greece', label: 'Flooded Vault Orichalcum Stele (T7)' },
  { id: 'chest-greece-aeaea', x: 182, y: 100, kind: 'chest', biome: 'ancient_greece', label: 'Tide-Caller Coral Reliquary (T8)' },
  { id: 'sh-greece-styx', x: 234, y: 132, kind: 'shrine', biome: 'ancient_greece', label: 'Abyssal-Teal Tidal Well (T9)' },
  { id: 'ob-greece-olympus', x: 216, y: 44, kind: 'obelisk', biome: 'ancient_greece', label: 'Orichalcum Pillar of Poseidon (T10)' },
  // 2 Atlantis 5-Stage Zone Quest NPCs
  { id: 'zq-greece-eurycleia', x: 39, y: 88, kind: 'npc', biome: 'ancient_greece', label: 'Eurycleia — Sunken Atlantis Quest (5 Stages)', zoneQuestId: 'zq_greece_eurycleia' },
  { id: 'zq-greece-chiron', x: 126, y: 114, kind: 'npc', biome: 'ancient_greece', label: 'Chiron — Reef Labors Quest (5 Stages)', zoneQuestId: 'zq_greece_chiron' },
  // Tier 1 – Tier 10 Atlantis Bosses + Immortal Leader Poseidon
  { id: 'boss-greece-t1', x: 48, y: 84, kind: 'boss', biome: 'ancient_greece', label: 'Usurper Antinous (T1)', enemyId: 'greek_boss_t1_antinous' },
  { id: 'boss-greece-t2', x: 80, y: 56, kind: 'boss', biome: 'ancient_greece', label: 'King Marsyas (T2)', enemyId: 'greek_boss_t2_marsyas' },
  { id: 'boss-greece-t3', x: 120, y: 74, kind: 'boss', biome: 'ancient_greece', label: 'Orichalcum Palladium (T3)', enemyId: 'greek_boss_t3_palladium' },
  { id: 'boss-greece-t4', x: 96, y: 28, kind: 'boss', biome: 'ancient_greece', label: 'Coral-Bound Leviathan Python (T4)', enemyId: 'greek_boss_t4_python' },
  { id: 'boss-greece-t5', x: 82, y: 122, kind: 'boss', biome: 'ancient_greece', label: 'Abyssal Commander Leonidas (T5)', enemyId: 'greek_boss_t5_leonidas' },
  { id: 'boss-greece-t6', x: 135, y: 114, kind: 'boss', biome: 'ancient_greece', label: 'Orichalcum Sea-Lion (T6)', enemyId: 'greek_boss_t6_nemean_lion' },
  { id: 'boss-greece-t7', x: 132, y: 156, kind: 'boss', biome: 'ancient_greece', label: 'Tidal Minotaur Asterion (T7)', enemyId: 'greek_boss_t7_asterion' },
  { id: 'boss-greece-t8', x: 190, y: 96, kind: 'boss', biome: 'ancient_greece', label: 'Tide-Caller Circe (T8)', enemyId: 'greek_boss_t8_circe' },
  { id: 'boss-greece-t9', x: 242, y: 126, kind: 'boss', biome: 'ancient_greece', label: 'Abyssal Titan Krios (T9)', enemyId: 'greek_boss_t9_krios' },
  { id: 'boss-greece-t10', x: 228, y: 38, kind: 'boss', biome: 'ancient_greece', label: 'Coral-Bound Leviathan Typhon (T10)', enemyId: 'greek_boss_t10_typhon' },
  { id: 'immortal-poseidon-atlantis', x: 226, y: 42, kind: 'boss', biome: 'ancient_greece', label: 'Poseidon — Lord of the Abyssal Tides (Immortal Trial)', enemyId: 'immortal_poseidon' },
  { id: 'boss-greece-erebus-night', x: 130, y: 157, kind: 'boss', biome: 'ancient_greece', label: 'Erebus Shade-Titan (Night)', enemyId: 'nyx_erebus_boss' },
];

// 64 x 40 scaled x4.5 -> 288 x 180 Aegean Archipelago
const ANCIENT_GREECE_ASCII_MAP: string[] = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 00
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 01
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 02
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGG~~~~~', // 03
  '~~~~~~~~~~~~~~~~~~GGGGGGGGG~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGG~~~~', // 04
  '~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGGGG~~~', // 05
  '~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGGGG~~~', // 06
  '~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGGGG~~~', // 07
  '~~~~~~~~~~~~~~~~~~GGGGGGGGG~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGGG~~~~', // 08
  '~~~~~~~~~~~~~~~~~~~~~~G~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGGG~~~~', // 09
  '~~~~~~~~~~~~~~~GGGGGG~G~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGG~~~~~', // 10
  '~~~~~~~~~~~~~~GGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~~~~~', // 11
  '~~~~~~~~~~~~~~GGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~GGGGGGG~~~~~~~~', // 12
  '~~~~~~~~~~~~~~GGGGGGGGGGGGGGGGGGG~~~~~~~~~~~~~~~~~~G~~~~~~~~~~~~', // 13
  '~~~~~~~~~~~~~~GGGGGGGGGGGGGGGGGGGGG~~~~~~~~~~~~~~~~G~~~~~~~~~~~~', // 14
  '~~~~~GGGGGGGG~~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~G~~~~~~~~~~~~', // 15
  '~~~~GGGGGGGGGG~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~G~~~~~~~~~~~~', // 16
  '~~~~GGGGGGGGGG~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~G~~~~~~~~~~~~', // 17
  '~~~~GGGGGGGGGG~~~~~~~GGGGGGGGGGGGGG~~~~~GGGGGGGGG~~G~~~~~~~~~~~~', // 18
  '~~~~GGGGGGGGGG~~~~~~~GGGGGGGGGGGGGG~~~~GGGGGGGGGGGGG~~~~~~~~~~~~', // 19
  '~~~~GGGGGGGGGG~~~~~~~~~GGGGGGGGGGG~~~~~GGGGGGGGGGGG~~~~~~~~~~~~~', // 20
  '~~~~GGGGGGGGGG~~~~~~~~~~G~~~~~~~~~~~~~~GGGGGGGGGGGG~~~~~~~~~~~~~', // 21
  '~~~~~~~~~G~~~~~~~~~~~~~~G~~GGGGGGGGGG~~GGGGGGGGGGGG~~~~~~~~~~~~~', // 22
  '~~~~~~~~~G~~~~~~~~GGGGGGGGGGGGGGGGGGG~~GGGGGGGGGGGG~~~~~~~~~~~~~', // 23
  '~~~~~~~~~G~~~GGGGGGGGGGGGGGGGGGGGGGGG~~~GGGGGGGGGG~~~~GGGGGGGG~~', // 24
  '~~~~~~~~~~~~~GGGGGGGG~~GGGGGGGGGGGGGG~~~~~~~~G~~~~~~GGGGGGGGGGG~', // 25
  '~~~~~~~~~~~~~GGGGGGGG~~GGGGGGGGGGGGGG~~~~~~~~G~~~~~GGGGGGGGGGGG~', // 26
  '~~~~~~~~~~~~~GGGGGGGG~~GGGGGGGGGGGGGG~~~~~~~~GGGGGGGGGGGGGGGGGG~', // 27
  '~~~~~~~~~~~~~GGGGGGGG~~~GGGGGGGGGGGG~~~~~~~~~~~~~~~GGGGGGGGGGGG~', // 28
  '~~~~~~~~~~~~~GGGGGGGG~~~~~~~~G~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~', // 29
  '~~~~~~~~~~~~~~GGGGGG~~~~~~~~~G~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~', // 30
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~G~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGG~~', // 31
  '~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~~~~~~~~~~~~~~~~~~GGGGGGGGG~~~', // 32
  '~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 33
  '~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 34
  '~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 35
  '~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 36
  '~~~~~~~~~~~~~~~~~~~~~~GGGGGGGGGGGG~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 37
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 38
  '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', // 39
];

export function generateAncientGreeceMap(): MapTileCell[][] {
  const grid: MapTileCell[][] = [];

  for (let y = 0; y < GREECE_MAP_HEIGHT; y++) {
    const row: MapTileCell[] = [];
    for (let x = 0; x < GREECE_MAP_WIDTH; x++) {
      const bx = Math.floor(x / ASCII_SCALE);
      const by = Math.floor(y / ASCII_SCALE);
      const ch = ANCIENT_GREECE_ASCII_MAP[by]?.[bx] ?? '~';
      const biome: BiomeId = 'ancient_greece';

      const onSeg = (x1: number, y1: number, x2: number, y2: number): boolean => {
        if (x1 === x2) return x === x1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
        if (y1 === y2) return y === y1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
        return false;
      };

      const isCausewayRoad =
        onSeg(34, 86, 48, 86) ||
        onSeg(40, 82, 40, 108) ||
        onSeg(40, 108, 82, 108) ||
        onSeg(74, 124, 82, 124) ||
        onSeg(82, 108, 82, 124) ||
        onSeg(75, 58, 120, 58) ||
        onSeg(96, 28, 96, 58) ||
        onSeg(90, 32, 96, 32) ||
        onSeg(108, 78, 120, 78) ||
        onSeg(108, 78, 108, 95) ||
        onSeg(105, 94, 108, 94) ||
        onSeg(120, 58, 120, 78) ||
        onSeg(114, 114, 135, 114) ||
        onSeg(132, 114, 132, 156) ||
        onSeg(114, 156, 132, 156) ||
        onSeg(135, 114, 190, 114) ||
        onSeg(182, 100, 190, 100) ||
        onSeg(190, 96, 190, 114) ||
        onSeg(190, 114, 234, 114) ||
        onSeg(234, 114, 234, 132) ||
        onSeg(234, 126, 242, 126) ||
        onSeg(216, 44, 216, 114) ||
        onSeg(216, 44, 228, 44) ||
        onSeg(228, 38, 228, 44);

      if (ch === '~' && !isCausewayRoad) {
        row.push({ x, y, biome, tile: 'water', walkable: false });
        continue;
      }

      const island = getGreeceIslandAt(x, y);
      const wave = Math.sin(x * 0.23 + y * 0.19) + Math.cos(x * 0.14 - y * 0.25);
      const landHash = Math.abs((x * 2654435761) ^ (y * 2246822519)) % 100;
      let tile: TileType = 'forum';
      let walkable = true;

      if (island.tier === 1 || island.tier === 3 || island.tier === 5 || island.tier === 10) {
        tile = wave > -0.35 ? 'forum' : 'meadow';
      } else if (island.tier === 2 || island.tier === 6 || island.tier === 8) {
        tile = wave > 0.2 ? 'forum' : wave > -0.45 ? 'meadow' : 'sand';
      } else {
        tile = wave > 0.05 ? 'forum' : 'sand';
      }

      // Narrow 1-block causeways linking islands become marble causeway roads
      const isVerticalBridge =
        (ANCIENT_GREECE_ASCII_MAP[by]?.[bx - 1] === '~' && ANCIENT_GREECE_ASCII_MAP[by]?.[bx + 1] === '~') ||
        (ANCIENT_GREECE_ASCII_MAP[by - 1]?.[bx] === '~' && ANCIENT_GREECE_ASCII_MAP[by + 1]?.[bx] === '~');
      if (isVerticalBridge || isCausewayRoad) {
        tile = 'road';
        walkable = true;
      }

      const node = GREECE_NODES.find((n) => n.x === x && n.y === y);
      if (node) {
        if (node.kind === 'obelisk') tile = 'obelisk';
        if (node.kind === 'shrine') tile = 'shrine';
        if (node.kind === 'spell_shop') tile = 'spell_shop';
        if (node.kind === 'portal') tile = 'portal';
        walkable = true;
      }

      const port = getPortAt(x, y, GREECE_PORTS);
      if (port) {
        tile = 'port';
        walkable = true;
      }

      const nearGreeceNodeOrRoad =
        isVerticalBridge ||
        isCausewayRoad ||
        Boolean(node) ||
        Boolean(port) ||
        GREECE_NODES.some((n) => Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2) ||
        GREECE_PORTS.some((p) => Math.abs(p.x - x) <= 2 && Math.abs(p.y - y) <= 2);

      // Guaranteed Labyrinth of Knossos entrance near center of Crete (Tier 7)
      if (!nearGreeceNodeOrRoad && x === 126 && y === 158) {
        tile = 'labyrinth';
        walkable = true;
      } else if (!nearGreeceNodeOrRoad) {
        // Sparse scenic Atlantis ruins & sanctuaries (~1 per 16x16 grid, never overlapping)
        if (x % 16 === 6 && y % 16 === 6 && landHash < 36) {
          if (island.tier === 7) {
            tile = 'labyrinth';
          } else if (island.tier === 10) {
            tile = 'ziggurat';
          } else if (island.tier === 1 || island.tier === 3 || island.tier === 8) {
            tile = 'stepwell';
          } else {
            tile = 'clay_ruin';
          }
          walkable = true;
        } else if (x % 14 === 11 && y % 14 === 11 && landHash < 28) {
          tile = 'building';
          walkable = false;
        }
      }

      row.push({ x, y, biome, tile, walkable });
    }
    grid.push(row);
  }

  // Connect Atlantis sanctuaries, portals, ports & Labyrinth entrances with marble-cobble causeways
  applyProceduralRoadNetwork(grid, {
    civicHubs: GREECE_PORTS.map((p) => ({
      x: p.x,
      y: p.y,
      biome: 'ancient_greece' as BiomeId,
    })),
    pois: GREECE_NODES.map((n) => ({
      x: n.x,
      y: n.y,
      biome: 'ancient_greece' as BiomeId,
      priority: 'poi' as const,
    })),
    connectDungeonEntrances: true,
    maxBridgeSpan: 2,
  });

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x].tile === 'road') {
        grid[y][x].roadStyle = resolveRoadStyleForCell(grid[y][x], grid, []);
      }
    }
  }

  applyDungeonCrawlerObstacles(grid, {
    protectedPoints: [
      ...GREECE_PORTS.map((p) => ({ x: p.x, y: p.y, radius: 2 })),
      ...GREECE_NODES.map((n) => ({ x: n.x, y: n.y, radius: 2 })),
      ...ANCIENT_GREECE_ISLANDS.map((isl) => ({ x: isl.center.x, y: isl.center.y, radius: 2 })),
      { x: 126, y: 158, radius: 2 },
    ],
  });

  return grid;
}


