import {
  ActiveShrineBuffs,
  CaravanAmbushState,
  CombatCarryoverSnapshot,
  GauntletRunState,
  HeroBuildState,
  HeroSpriteSkinId,
  ShrineBuffId,
  WanderingMerchantState,
} from '../types/game';
import { ENEMY_BESTIARY, EnemyTemplate } from './combatData';
import { RAID_BOSSES, RaidBossDefinition } from './raidData';
import { BiomeId, WORLD_NODES, getTierLevelBounds, scaleWorldCoord } from './worldData';
import type { SpriteKey } from '../utils/pixelSprites';
import {
  CELESTIAL_BOSS_ROSTER,
  CELESTIAL_REGULAR_ROSTER,
  buildScaledCelestialTemplate,
  getCelestialEnemySpriteKey,
  isCelestialEnemyId,
} from './celestialGauntletData';

const sc = scaleWorldCoord;

export const SHRINE_BUFF_DURATION_MS = 10 * 60 * 1000; // 10 minutes
export const SHRINE_NODE_COOLDOWN_MS = 10 * 60 * 1000; // 10-minute cooldown ring per shrine

export interface ShrineBlessingSpec {
  id: ShrineBuffId;
  name: string;
  subtitle: string;
  costLabel: string;
  goldCost?: number;
  hpSacrificePct?: number;
  durationSec: number;
  effectSummary: string;
  accentHex: string;
}

export const SHRINE_BLESSING_CATALOG: ShrineBlessingSpec[] = [
  {
    id: 'wayfarer',
    name: 'Shrine of the Wayfarer',
    subtitle: 'Lantern of Unbroken Horizons',
    costLabel: '50 G',
    goldCost: 50,
    durationSec: 600,
    effectSummary: '+20% View Distance & +15% Map Movement Speed for 10 min',
    accentHex: '#38BDF8',
  },
  {
    id: 'ancients',
    name: 'Shrine of the Ancients',
    subtitle: 'Pillar of Spoils & Sagacity',
    costLabel: '100 G',
    goldCost: 100,
    durationSec: 600,
    effectSummary: '+25% XP & Gold Gain from all battles for 10 min',
    accentHex: '#F59E0B',
  },
  {
    id: 'astral_aegis',
    name: 'Shrine of Astral Aegis',
    subtitle: 'Star-Blood Covenant',
    costLabel: '10% Current HP',
    hpSacrificePct: 0.1,
    durationSec: 600,
    effectSummary: '+25% Max Ward & +15% Dodge / Crit Chance for 10 min',
    accentHex: '#A855F7',
  },
];

export type ObeliskPassiveStat = 'dodgePct' | 'maxWardPct' | 'critPct' | 'maxHpPct' | 'damagePct';

export interface RegionalLoreObelisk {
  nodeId: string;
  biomeId: BiomeId;
  name: string;
  regionLabel: string;
  era: string;
  loreText: string;
  bonusStat: ObeliskPassiveStat;
  bonusAmount: number;
  bonusLabel: string;
}

export const REGIONAL_LORE_OBELISKS: RegionalLoreObelisk[] = [
  {
    nodeId: 'ob-uk',
    biomeId: 'uk',
    name: 'Stonehenge Astral Ring',
    regionLabel: 'Albion & the British Isles',
    era: 'Neolithic Solstice · 3000 BCE',
    loreText:
      'Sarsen trilithons quarried across Salisbury Plain to lock the midsummer solstice and anchor the Celtic ley-web against the northern fogs.',
    bonusStat: 'dodgePct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Dodge',
  },
  {
    nodeId: 'ob-scand',
    biomeId: 'scandinavia',
    name: 'Jelling Astral Runestone',
    regionLabel: 'Midgard Fjords & Scandinavia',
    era: 'Norse Runic Age · 965 CE',
    loreText:
      'Carved in elder serpentine knotwork by Skaldic runemasters to ward coastal fjords against Fimbulwinter blizzards and sea-wyrms.',
    bonusStat: 'maxWardPct',
    bonusAmount: 3,
    bonusLabel: '+3% Permanent Max Ward',
  },
  {
    nodeId: 'ob-europe',
    biomeId: 'europe',
    name: 'Carnac & Delphi Astral Pillar',
    regionLabel: 'Continental Europe',
    era: 'Megalithic & Gallic Era · 4500 BCE',
    loreText:
      'Thousands of Breton menhirs aligned toward the Alpine passes, singing softly whenever astral storms gather over Gaul.',
    bonusStat: 'critPct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Crit Chance',
  },
  {
    nodeId: 'ob-southern-europe',
    biomeId: 'southern_europe',
    name: 'Circus Maximus Triumphal Pillar',
    regionLabel: 'Italian Peninsula & Rome',
    era: 'Roman Republic · 10 BCE',
    loreText:
      'Red-granite spina obelisk set along the Via Appia to chart astral alignments from the Capitoline Hill down to the Aegean Rift.',
    bonusStat: 'maxHpPct',
    bonusAmount: 3,
    bonusLabel: '+3% Permanent Max HP',
  },
  {
    nodeId: 'ob-eastern-europe',
    biomeId: 'eastern_europe',
    name: 'Novgorod Birch-Taiga Obelisk',
    regionLabel: 'Eastern Europe & Russia',
    era: 'Early Rus & Voivode Chronicles · 882 CE',
    loreText:
      'Pale-quartz boundary stone raised where Wallachian silver-hunters and Volkhov river captains swore oaths beneath the lunar eclipse.',
    bonusStat: 'damagePct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent All Damage',
  },
  // Global Lore Obelisks (optional extra discoveries beyond Europe)
  {
    nodeId: 'ob-greenland',
    biomeId: 'greenland',
    name: 'Thule Aurora Pillar',
    regionLabel: 'Greenland',
    era: 'Dorset & Thule Era',
    loreText: 'Obsidian-veined basalt pillar reflecting geomagnetic auroras across Baffin Bay.',
    bonusStat: 'maxWardPct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Max Ward',
  },
  {
    nodeId: 'ob-na',
    biomeId: 'north_america',
    name: 'Xibalba Sun-Stele',
    regionLabel: 'North America',
    era: 'Classic Maya & Cahokia Era',
    loreText: 'limestone solstice shaft marking the passage of Kukulkan across emerald cenotes.',
    bonusStat: 'critPct',
    bonusAmount: 1,
    bonusLabel: '+1% Permanent Crit Chance',
  },
  {
    nodeId: 'ob-sa',
    biomeId: 'south_america',
    name: 'Nazca Astral Geoglyph',
    regionLabel: 'South America',
    era: 'Nazca & Inca Horizon',
    loreText: 'Desert stone compass etched for sky-watchers traversing the Andean cordillera.',
    bonusStat: 'dodgePct',
    bonusAmount: 1,
    bonusLabel: '+1% Permanent Dodge',
  },
  {
    nodeId: 'ob-med',
    biomeId: 'mediterranean',
    name: 'Knossos Lighthouse Stele',
    regionLabel: 'Mediterranean & Nile',
    era: 'Bronze Age Aegean',
    loreText: 'Pharos beacon inscribed with Minoan bull-script and Alexandrian constellations.',
    bonusStat: 'damagePct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent All Damage',
  },
  {
    nodeId: 'ob-africa',
    biomeId: 'africa',
    name: 'Great Zimbabwe Monolith',
    regionLabel: 'Sub-Saharan Africa',
    era: 'Kush & Zimbabwe Stonework',
    loreText: 'Dry-stone granite tower crowned with soapstone birds attuned to desert goldwinds.',
    bonusStat: 'maxHpPct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Max HP',
  },
  {
    nodeId: 'ob-asia',
    biomeId: 'asia',
    name: 'Saraswati Astral Pillar',
    regionLabel: 'India & Mainland Asia',
    era: 'Vedic & Zhou Synthesis',
    loreText: 'Ashoka-carved sandstone column beside subterranean stepwells of the Indus basin.',
    bonusStat: 'maxWardPct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Max Ward',
  },
  {
    nodeId: 'ob-japan',
    biomeId: 'japan',
    name: 'Mount Fuji Torii Beacon',
    regionLabel: 'Japan',
    era: 'Yamato Volcanic Watch',
    loreText: 'Vermilion cedar gate bracketing the snow cone of Fuji above crimson maple valleys.',
    bonusStat: 'critPct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent Crit Chance',
  },
  {
    nodeId: 'ob-aus',
    biomeId: 'australia',
    name: 'Uluru Songline Monolith',
    regionLabel: 'Australia',
    era: 'Deep-Time Songlines',
    loreText: 'Ochre arkose sentinel humming with ancestral Dreamtime navigation chants.',
    bonusStat: 'damagePct',
    bonusAmount: 2,
    bonusLabel: '+2% Permanent All Damage',
  },
];

export function getLoreObeliskByNodeId(nodeId: string): RegionalLoreObelisk | undefined {
  return REGIONAL_LORE_OBELISKS.find((o) => o.nodeId === nodeId);
}

export interface ObeliskPassiveTotals {
  dodgePct: number;
  maxWardPct: number;
  critPct: number;
  maxHpPct: number;
  damagePct: number;
  discoveredCount: number;
}

export function computeObeliskPassiveBonuses(
  hero?: Partial<Pick<HeroBuildState, 'discoveredLoreObeliskIds' | 'activatedObeliskIds'>> | null
): ObeliskPassiveTotals {
  const discovered = new Set<string>([
    ...(hero?.discoveredLoreObeliskIds ?? []),
    ...(hero?.activatedObeliskIds ?? []),
  ]);
  const totals: ObeliskPassiveTotals = {
    dodgePct: 0,
    maxWardPct: 0,
    critPct: 0,
    maxHpPct: 0,
    damagePct: 0,
    discoveredCount: 0,
  };
  for (const ob of REGIONAL_LORE_OBELISKS) {
    if (discovered.has(ob.nodeId)) {
      totals[ob.bonusStat] += ob.bonusAmount;
      totals.discoveredCount += 1;
    }
  }
  return totals;
}

// =============================================================================
// REAL-WORLD GEOGRAPHIC BLOCKING OBSTACLES (NON-SEA, IMPASSABLE, ZERO MOB SPAWNS)
// =============================================================================

export interface RealWorldBlockedZone {
  id: string;
  name: string;
  biomeId: BiomeId;
  kind: 'mountain' | 'dense_forest' | 'building';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  loreNote: string;
}

export const REAL_WORLD_BLOCKED_ZONES: RealWorldBlockedZone[] = [
  // United Kingdom
  {
    id: 'blk_uk_scottish_highlands',
    name: 'Scottish Highlands (Ben Nevis Peaks)',
    biomeId: 'uk',
    kind: 'mountain',
    x1: 196,
    y1: 43,
    x2: 200,
    y2: 46,
    loreNote: 'Jagged granite ridges above Glen Nevis impassable to foot caravans.',
  },
  {
    id: 'blk_uk_caledonian_forest',
    name: 'Caledonian Primeval Woods',
    biomeId: 'uk',
    kind: 'dense_forest',
    x1: 206,
    y1: 47,
    x2: 209,
    y2: 50,
    loreNote: 'Tangled ancient Scots pine canopy too dense for patrols or travelers.',
  },
  {
    id: 'blk_uk_snowdonia',
    name: 'Snowdonia Crags',
    biomeId: 'uk',
    kind: 'mountain',
    x1: 185,
    y1: 56,
    x2: 189,
    y2: 60,
    loreNote: 'Sheer slate cliffs looming over western Cambrian valleys.',
  },
  {
    id: 'blk_uk_hadrians_bastion',
    name: "Hadrian's Wall Bastion",
    biomeId: 'uk',
    kind: 'building',
    x1: 198,
    y1: 53,
    x2: 200,
    y2: 54,
    loreNote: 'Sealed Roman frontier turret-wall guarding the northern downs.',
  },
  // Scandinavia
  {
    id: 'blk_scand_jotunheimen',
    name: 'Jotunheimen Range (Galdhopiggen)',
    biomeId: 'scandinavia',
    kind: 'mountain',
    x1: 238,
    y1: 18,
    x2: 242,
    y2: 24,
    loreNote: 'Glacial Norwegian massif blocking central fjord passes.',
  },
  {
    id: 'blk_scand_kjolen',
    name: 'Kjolen Alpine Divide',
    biomeId: 'scandinavia',
    kind: 'mountain',
    x1: 250,
    y1: 14,
    x2: 254,
    y2: 17,
    loreNote: 'Frost-sheathed spine separating Norway from Swedish pine valleys.',
  },
  {
    id: 'blk_scand_tiilikka_forest',
    name: 'Tiilikka Boreal Taiga',
    biomeId: 'scandinavia',
    kind: 'dense_forest',
    x1: 245,
    y1: 32,
    x2: 248,
    y2: 36,
    loreNote: 'Impenetrable snow-heavy spruce thicket.',
  },
  {
    id: 'blk_scand_uppsala_hall',
    name: 'Uppsala Timber Hall',
    biomeId: 'scandinavia',
    kind: 'building',
    x1: 257,
    y1: 20,
    x2: 258,
    y2: 21,
    loreNote: 'Gilded oak-walled sacrificial sanctuary beside the Sacred Grove.',
  },
  // Continental Europe
  {
    id: 'blk_eu_pyrenees',
    name: 'Pyrenees Range',
    biomeId: 'europe',
    kind: 'mountain',
    x1: 229,
    y1: 68,
    x2: 233,
    y2: 71,
    loreNote: 'High stone wall dividing Iberia from Gallic plains.',
  },
  {
    id: 'blk_eu_schwarzwald',
    name: 'Schwarzwald (Black Forest)',
    biomeId: 'europe',
    kind: 'dense_forest',
    x1: 250,
    y1: 49,
    x2: 254,
    y2: 53,
    loreNote: 'Sunless fir canopy along the upper Rhine uplands.',
  },
  {
    id: 'blk_eu_swiss_alps',
    name: 'Pennine & Swiss Alps',
    biomeId: 'europe',
    kind: 'mountain',
    x1: 260,
    y1: 53,
    x2: 264,
    y2: 57,
    loreNote: 'Glacier-locked Matterhorn & Mont Blanc battlements.',
  },
  {
    id: 'blk_eu_austrian_alps',
    name: 'Tyrolean & Austrian Alps',
    biomeId: 'europe',
    kind: 'mountain',
    x1: 269,
    y1: 52,
    x2: 273,
    y2: 56,
    loreNote: 'Steep dolomite spires guarding the Danube approaches.',
  },
  {
    id: 'blk_eu_lugdunum_keep',
    name: 'Lugdunum Stone Citadel',
    biomeId: 'europe',
    kind: 'building',
    x1: 241,
    y1: 52,
    x2: 242,
    y2: 53,
    loreNote: 'Fortified Roman mint-bastion overlooking the Rhone confluence.',
  },
  // Southern Europe
  {
    id: 'blk_seu_vesuvius',
    name: 'Mount Vesuvius & Apennines',
    biomeId: 'southern_europe',
    kind: 'mountain',
    x1: 266,
    y1: 75,
    x2: 267,
    y2: 76,
    loreNote: 'Smoldering Campanian caldera crater above the Tyrrhenian Sea.',
  },
  {
    id: 'blk_seu_tuscan_woods',
    name: 'Tuscan Cypress Groves',
    biomeId: 'southern_europe',
    kind: 'dense_forest',
    x1: 250,
    y1: 77,
    x2: 251,
    y2: 79,
    loreNote: 'Thick Etruscan cypress wall overlooking Ostia.',
  },
  {
    id: 'blk_seu_flavian_ruin',
    name: 'Flavian Amphitheatre Vaults',
    biomeId: 'southern_europe',
    kind: 'building',
    x1: 253,
    y1: 79,
    x2: 254,
    y2: 80,
    loreNote: 'Monumental travertine arches enclosing Rome’s western forum.',
  },
  // Eastern Europe
  {
    id: 'blk_eeu_carpathians',
    name: 'Transylvanian Carpathians',
    biomeId: 'eastern_europe',
    kind: 'mountain',
    x1: 296,
    y1: 42,
    x2: 300,
    y2: 46,
    loreNote: 'Cragged alpine bow enclosing medieval Wallachia.',
  },
  {
    id: 'blk_eeu_bialowieza',
    name: 'Bialowieza Primeval Forest',
    biomeId: 'eastern_europe',
    kind: 'dense_forest',
    x1: 286,
    y1: 32,
    x2: 290,
    y2: 38,
    loreNote: 'Ancient European wisent woodland with unbroken old-growth walls.',
  },
  {
    id: 'blk_eeu_bran_castle',
    name: 'Bran Castle Fortress',
    biomeId: 'eastern_europe',
    kind: 'building',
    x1: 296,
    y1: 54,
    x2: 298,
    y2: 55,
    loreNote: 'Cliff-perched Wallachian keep looming beside Sighisoara.',
  },
  {
    id: 'blk_eeu_urals',
    name: 'Ural Mountain Spine',
    biomeId: 'eastern_europe',
    kind: 'mountain',
    x1: 342,
    y1: 34,
    x2: 345,
    y2: 48,
    loreNote: 'Iron-rich steppe barrier dividing Rus heartlands from Siberia.',
  },
];

export function getBlockedZoneAt(x: number, y: number): RealWorldBlockedZone | undefined {
  for (const z of REAL_WORLD_BLOCKED_ZONES) {
    if (x >= z.x1 && x <= z.x2 && y >= z.y1 && y <= z.y2) {
      return z;
    }
  }
  return undefined;
}

// =============================================================================
// SAFE-ZONE TOWNS WITH NPC QUEST GIVERS & SHOPS (ZERO MOB SPAWNS)
// =============================================================================

export interface SafeTownDef {
  id: string;
  name: string;
  subtitle: string;
  biomeId: BiomeId;
  centerX: number;
  centerY: number;
  safeRadius: number;
  tierHint: number;
  innkeeperName: string;
  merchantName: string;
  questNpcId?: string;
  questNpcName?: string;
  campaignQuestFocus?: string;
  loreSummary: string;
}

export const LEGACY_TOWN_ID_ALIASES: Record<string, string> = {
  town_nidaros: 'town_bergen',
  town_lutetia: 'town_lubeck',
  town_roma: 'town_verona',
  town_sighisoara: 'town_vladivostok',
  town_cahokia: 'town_quebec',
  town_cusco: 'town_cartagena',
  town_timbuktu: 'town_jinja',
  town_changan: 'town_dali',
  town_kyoto: 'town_nagasaki',
  town_karlu: 'town_port_jackson',
};

export function resolveSafeTownId(townId: string | null | undefined): string {
  if (!townId) return 'town_londinium';
  return LEGACY_TOWN_ID_ALIASES[townId] ?? townId;
}

export const SAFE_TOWNS: SafeTownDef[] = [
  {
    id: 'town_londinium',
    name: 'Londinium',
    subtitle: 'Act 1 · Albion · Breton Haven',
    biomeId: 'uk',
    centerX: 209,
    centerY: 68,
    safeRadius: 3,
    tierHint: 1,
    innkeeperName: 'Branwen of the Hearth',
    merchantName: 'Quartermaster Gareth',
    questNpcId: 'zq_uk_boudica',
    questNpcName: 'Queen Boudica / Death’s Envoy',
    campaignQuestFocus: 'quest_t0_onboarding',
    loreSummary:
      'Death awakens your mortal vessel within walled Londinium as ancient megalithic wards across Britain begin fracturing.',
  },
  {
    id: 'town_kirkwall',
    name: 'Kirkwall',
    subtitle: 'Act 1 · Caledonia Secondary Port Hub',
    biomeId: 'uk',
    centerX: 198,
    centerY: 49,
    safeRadius: 2,
    tierHint: 2,
    innkeeperName: 'Eilidh of the Orkney Hearth',
    merchantName: 'Harbormaster Torquil',
    questNpcId: 'zq_uk_merlin',
    questNpcName: 'Orkney Sea-Warden',
    loreSummary:
      'Storm-lashed northern harbor guarding the Ring of Brodgar and the sea-lanes bound for Hardangerfjord.',
  },
  {
    id: 'town_bergen',
    name: 'Bergen (Port Town)',
    subtitle: 'Act 2 · Scandinavia · Hardangerfjord',
    biomeId: 'scandinavia',
    centerX: 236,
    centerY: 27,
    safeRadius: 3,
    tierHint: 2,
    innkeeperName: 'Solveig Frosthearth',
    merchantName: 'Leif the Fjord-Trader',
    questNpcId: 'zq_scand_eyvind',
    questNpcName: 'Skald Eyvind',
    campaignQuestFocus: 'quest_t2_norse',
    loreSummary:
      'Wooden stave wharf sheltered by Hardangerfjord cliffs, staging expeditions against Odin’s encroaching war-lust.',
  },
  {
    id: 'town_lubeck',
    name: 'Lübeck',
    subtitle: 'Act 3 · Central Europe · Holstein & Elbe',
    biomeId: 'europe',
    centerX: 248,
    centerY: 68,
    safeRadius: 3,
    tierHint: 3,
    innkeeperName: 'Greta of the Salt-Hall',
    merchantName: 'Hanseatic Factor Konrad',
    questNpcId: 'zq_europe_vercingetorix',
    questNpcName: 'Alchemist’s Envoy',
    campaignQuestFocus: 'quest_t3_mediterranean',
    loreSummary:
      'Brick-gabled Hanseatic bastion resisting the unnatural iron blight spreading northward from the Alps.',
  },
  {
    id: 'town_verona',
    name: 'Verona',
    subtitle: 'Act 4 · Italy · The Po Valley',
    biomeId: 'southern_europe',
    centerX: 258,
    centerY: 77,
    safeRadius: 3,
    tierHint: 4,
    innkeeperName: 'Livia of the Po Hearth',
    merchantName: 'Mercator Quintus',
    questNpcId: 'zq_seurope_praetor',
    questNpcName: 'Praetor Marcus Cassius',
    campaignQuestFocus: 'quest_t4_mesopotamia',
    loreSummary:
      'Fortified marble amphitheatre city holding out against blinding sky-storms and volcanic tremors.',
  },
  {
    id: 'town_alexandria',
    name: 'Alexandria',
    subtitle: 'Act 5 · Egypt · The Nile Delta',
    biomeId: 'mediterranean',
    centerX: 275,
    centerY: 95,
    safeRadius: 2,
    tierHint: 5,
    innkeeperName: 'Scribe Nefertari',
    merchantName: 'Pharos Quartermaster',
    questNpcId: 'zq_med_imhotep',
    questNpcName: 'Imhotep Envoy',
    loreSummary:
      'Lantern-lit harbor of scholars below the sunken lighthouse as endless nocturnal eclipses stall Nile trade.',
  },
  {
    id: 'town_jinja',
    name: 'Jinja',
    subtitle: 'Act 6 · Central Africa · The Source (Uganda)',
    biomeId: 'africa',
    centerX: 228,
    centerY: 135,
    safeRadius: 2,
    tierHint: 5,
    innkeeperName: 'Hostess Aminata',
    merchantName: 'Rift Caravan Steward',
    questNpcId: 'zq_africa_sundiata',
    questNpcName: 'Griot Balla Envoy',
    loreSummary:
      'River-mist bastion perched above the roaring Ripon Falls where torchlight pushes back Nyx’s suffocating night.',
  },
  {
    id: 'town_kochi',
    name: 'Kochi',
    subtitle: 'Act 7 · India · Western Ghats (Kerala)',
    biomeId: 'asia',
    centerX: 346,
    centerY: 92,
    safeRadius: 2,
    tierHint: 6,
    innkeeperName: 'Devi of the Spice Wharf',
    merchantName: 'Malabar Merchant',
    questNpcId: 'zq_asia_chanakya',
    questNpcName: 'Sage Chanakya Envoy',
    loreSummary:
      'Monsoon-washed stone port of the Western Ghats, trembling under rhythmic cosmic ash-winds from the Himalayas.',
  },
  {
    id: 'town_dali',
    name: 'Dali',
    subtitle: 'Act 8 · China · The Stone Forest',
    biomeId: 'asia',
    centerX: 369,
    centerY: 82,
    safeRadius: 2,
    tierHint: 7,
    innkeeperName: 'Matron Lin',
    merchantName: 'Karst Guildmaster',
    questNpcId: 'zq_asia_fuhao',
    questNpcName: 'General Fu Hao Envoy',
    loreSummary:
      'Mountain-walled gate beside towering limestone karst spires where golden shockwaves herald the Great Sage’s rebellion.',
  },
  {
    id: 'town_nagasaki',
    name: 'Nagasaki',
    subtitle: 'Act 9 · Japan · The Shimabara Coast',
    biomeId: 'japan',
    centerX: 403,
    centerY: 90,
    safeRadius: 2,
    tierHint: 7,
    innkeeperName: 'Okami Shizuka',
    merchantName: 'Lantern-Guild Peddler',
    questNpcId: 'zq_japan_himiko',
    questNpcName: 'Orin’s Coastal Envoy',
    loreSummary:
      'Cedar-gabled bay harbor watching shooting stars blaze across Hokkaido toward Orin’s Astral Archive.',
  },
  {
    id: 'town_vladivostok',
    name: 'Vladivostok',
    subtitle: 'Act 10 · Eastern Europe & Russia · Ussuri Taiga',
    biomeId: 'eastern_europe',
    centerX: 302,
    centerY: 59,
    safeRadius: 3,
    tierHint: 8,
    innkeeperName: 'Ilona of the Silver Hearth',
    merchantName: 'Boyar Radu',
    questNpcId: 'van_helsing',
    questNpcName: 'Van Helsing Guild Envoy',
    campaignQuestFocus: 'quest_t7_van_helsing_blood_mage',
    loreSummary:
      'Iron-fortified eastern headland marshaling Eurasian expeditions westward into the suffocating polar night.',
  },
  {
    id: 'town_thingvellir',
    name: 'Thingvellir & The Geyser Forge',
    subtitle: 'Special Milestone · Iceland Tectonic Rift Sanctuary (Lv. 250)',
    biomeId: 'iceland',
    centerX: 196,
    centerY: 31,
    safeRadius: 2,
    tierHint: 10,
    innkeeperName: 'Völva of the Hot Springs',
    merchantName: 'Geothermal Forgemaster',
    loreSummary:
      'Standalone volcanic sanctuary island unlocked automatically at Level 250—split your class at the Tectonic Rift to unlock Ascension Classes.',
  },
  {
    id: 'town_brattahlid',
    name: 'Brattahlíð',
    subtitle: 'Act 11 · Greenland · Tunulliarfik Fjord',
    biomeId: 'greenland',
    centerX: 149,
    centerY: 25,
    safeRadius: 2,
    tierHint: 8,
    innkeeperName: 'Freydís of the Hearth',
    merchantName: 'Soapstone Trader Olaf',
    questNpcId: 'zq_greenland_tornaq',
    questNpcName: 'Elder Tornaq Envoy',
    loreSummary:
      'Turf-and-driftwood longhouses sheltering against primordial frosts calving colossal icebergs off Tunulliarfik Fjord.',
  },
  {
    id: 'town_quebec',
    name: 'Quebec City',
    subtitle: 'Act 12 · North America · The St. Lawrence Valley',
    biomeId: 'north_america',
    centerX: 72,
    centerY: 83,
    safeRadius: 2,
    tierHint: 8,
    innkeeperName: 'Keeper Tala',
    merchantName: 'Cap Diamant Quartermaster',
    questNpcId: 'zq_na_hiawatha',
    questNpcName: 'Hiawatha Envoy',
    loreSummary:
      'Stone cliff-citadel overlooking the St. Lawrence riverway, fortified against bone-chilling blizzards and Wendigo famine.',
  },
  {
    id: 'town_veracruz',
    name: 'Veracruz',
    subtitle: 'Act 13 · Central America · The Gulf Coast',
    biomeId: 'north_america',
    centerX: 80,
    centerY: 108,
    safeRadius: 2,
    tierHint: 9,
    innkeeperName: 'Xochitl of the Tide-Gate',
    merchantName: 'Obsidian Quartermaster',
    questNpcId: 'zq_na_itzamna',
    questNpcName: 'Cenote Watcher',
    loreSummary:
      'Coral-stone sea fortress bracing against Mesoamerican wind-storms and bottomless sinkholes.',
  },
  {
    id: 'town_port_royal',
    name: 'Port Royal',
    subtitle: 'Act 14 · Caribbean · Jamaica',
    biomeId: 'north_america',
    centerX: 96,
    centerY: 118,
    safeRadius: 2,
    tierHint: 9,
    innkeeperName: 'Anne of the Harbor Lantern',
    merchantName: 'Reef Navigator Morgan',
    loreSummary:
      'Fortified pirate-king Anchorage sheltering fleets blockaded by Huracán’s stationary apocalyptic super-hurricane.',
  },
  {
    id: 'town_cartagena',
    name: 'Cartagena',
    subtitle: 'Act 15 · South America · Sierra Nevada',
    biomeId: 'south_america',
    centerX: 128,
    centerY: 162,
    safeRadius: 2,
    tierHint: 9,
    innkeeperName: 'Mama Ocllo of the Hearth',
    merchantName: 'Andean Quipu Steward',
    questNpcId: 'zq_sa_pachacuti',
    questNpcName: 'Pachacuti Envoy',
    loreSummary:
      'Sun-shielded stone bastions beneath the Sierra Nevada massif, rallying against Inti’s blinding solar fire.',
  },
  {
    id: 'town_port_jackson',
    name: 'Port Jackson',
    subtitle: 'Act 16 · Australia · The Blue Mountains',
    biomeId: 'australia',
    centerX: 378,
    centerY: 185,
    safeRadius: 2,
    tierHint: 10,
    innkeeperName: 'Elder Ngalia',
    merchantName: 'Black-Opal Carver Jarrah',
    questNpcId: 'zq_aus_tjilbruke',
    questNpcName: 'Elder Tjilbruke Envoy',
    loreSummary:
      'Sandstone harbor at the foot of the Blue Mountains—the final staging port before Uluru and Death’s Pale Harvest.',
  },
];

export function getSafeTownAt(
  x: number,
  y: number,
  mapType: 'world' | 'ancient_greece' = 'world'
): SafeTownDef | undefined {
  if (mapType !== 'world') return undefined;
  for (const town of SAFE_TOWNS) {
    if (Math.abs(x - town.centerX) <= town.safeRadius && Math.abs(y - town.centerY) <= town.safeRadius) {
      return town;
    }
  }
  return undefined;
}

export function isSafeTownTile(
  x: number,
  y: number,
  mapType: 'world' | 'ancient_greece' = 'world'
): boolean {
  return Boolean(getSafeTownAt(x, y, mapType));
}

export function isTownCenterTile(x: number, y: number): SafeTownDef | undefined {
  return SAFE_TOWNS.find((t) => t.centerX === x && t.centerY === y);
}

// =============================================================================
// ASTRAL SPIRE & SHATTERED GAUNTLET (FLOORS 1..100+)
// =============================================================================

export const ASTRAL_SPIRE_COORDS = {
  id: 'astral-spire-japan',
  x: 410,
  y: 58,
  biome: 'japan' as BiomeId,
  label: 'Astral Archive Realm & Celestial Spire (Teleport Gate in Japan)',
};

export interface GauntletEncounterSpec {
  floor: number;
  isBossFloor: boolean;
  isEliteGamble: boolean;
  enemyId: string;
  enemyLevel: number;
  scaledTier: number;
  statMultiplier: number;
  goldMultiplier: number;
  xpMultiplier: number;
  rareDropFloorBoostPct: number;
  mythicDropChancePct: number;
  floorTitle: string;
}

const GAUNTLET_STANDARD_POOL: EnemyTemplate[] = (() => {
  return Object.values(ENEMY_BESTIARY).filter((e) => !e.isBoss);
})();

const GAUNTLET_BOSS_POOL: EnemyTemplate[] = (() => {
  const worldBosses = Object.values(ENEMY_BESTIARY).filter((e) => e.isBoss);
  const raidDerivedBosses: EnemyTemplate[] = Object.values(RAID_BOSSES)
    .filter((rb: RaidBossDefinition) => !rb.isInfiniteHp)
    .map((rb: RaidBossDefinition) => ({
    id: rb.id,
    name: rb.name,
    category: 'Myth',
    faction: rb.pantheon,
    lore: `${rb.subtitle} (${rb.pantheon})`,
    biome: rb.biome,
    tier: rb.baseTier,
    level: Math.max(100, rb.baseTier * 22),
    isBoss: true,
    hp: Math.max(2400, Math.round(rb.baseHpAtTier * 0.0025)),
    atk: Math.max(85, Math.round(rb.baseAtkAtTier * 0.85)),
    mag: Math.max(85, Math.round(rb.baseMagAtTier * 0.85)),
    def: Math.max(60, Math.round(rb.baseDefAtTier * 0.72)),
    spd: rb.baseSpdAtTier,
    xpReward: Math.round(rb.baseTier * 4500),
    goldReward: Math.round(rb.baseTier * 600),
    weakness: rb.weakness,
    signatureSkill: {
      name: rb.signatureSkill,
      element: rb.element,
      multiplier: 1.55,
      appliesStatus: rb.skills[0]?.appliesStatus,
    },
  }));
  return [...worldBosses, ...raidDerivedBosses];
})();

export function getGauntletEnemySprite(enemyId: string): SpriteKey {
  const celestialSprite = getCelestialEnemySpriteKey(enemyId);
  if (celestialSprite) return celestialSprite;
  const rb = RAID_BOSSES[enemyId];
  if (rb) return rb.sprite;
  return enemyId as SpriteKey;
}

export function buildGauntletEncounterSpec(
  floor: number,
  options?: { isEliteGamble?: boolean; isAscended?: boolean }
): GauntletEncounterSpec {
  const f = Math.max(1, Math.floor(floor));
  const isEliteGamble = Boolean(options?.isEliteGamble);
  const isAscended = Boolean(options?.isAscended);
  const isBossFloor = !isEliteGamble && f % 10 === 0;
  const scaledTier = isAscended ? 12 : Math.max(1, Math.min(10, Math.ceil(f / 10)));
  const bounds = getTierLevelBounds(scaledTier);
  const posInBand = ((f - 1) % 10) / 9;
  const enemyLevel = isAscended
    ? Math.max(300, 300 + Math.max(0, f - 100) * 2)
    : Math.min(
        260 + Math.max(0, f - 100) * 2,
        Math.round(bounds.minLevel + (bounds.maxLevel - bounds.minLevel) * posInBand)
      );

  // Depth scaling beyond floor 50 ramps cleanly
  const ascStatBoost = isAscended ? 1.45 : 1;
  const ascRewardBoost = isAscended ? 1.75 : 1;
  const statMultiplier = Number(((1 + (f - 1) * 0.045 + (f > 50 ? (f - 50) * 0.02 : 0) + (isEliteGamble ? 0.28 : 0)) * ascStatBoost).toFixed(2));
  const goldMultiplier = Number(((1 + f * 0.055 + (isBossFloor ? 0.8 : 0) + (isEliteGamble ? 0.6 : 0)) * ascRewardBoost).toFixed(2));
  const xpMultiplier = Number(((1 + f * 0.06 + (isBossFloor ? 0.9 : 0) + (isEliteGamble ? 0.4 : 0)) * ascRewardBoost).toFixed(2));
  const rareDropFloorBoostPct = Math.min(90, (isAscended ? 25 : 15) + f * 0.7);
  const mythicDropChancePct = isBossFloor
    ? Math.min(60, 10 + Math.floor(f / 10) * 5)
    : Math.min(18, Math.max(0, Math.floor((f - 20) / 10) * 2.5));

  if (isBossFloor) {
    const pickedBoss =
      CELESTIAL_BOSS_ROSTER[(Math.floor(f / 10) - 1 + Math.floor(Math.random() * CELESTIAL_BOSS_ROSTER.length)) % CELESTIAL_BOSS_ROSTER.length] ??
      CELESTIAL_BOSS_ROSTER[0];
    return {
      floor: f,
      isBossFloor: true,
      isEliteGamble: false,
      enemyId: pickedBoss.id,
      enemyLevel,
      scaledTier,
      statMultiplier,
      goldMultiplier,
      xpMultiplier,
      rareDropFloorBoostPct,
      mythicDropChancePct,
      floorTitle: `Floor ${f}${isAscended ? ' · T12' : ''} · Apex Sovereign (${pickedBoss.name})`,
    };
  }

  const pickedRegular =
    CELESTIAL_REGULAR_ROSTER[Math.floor(Math.random() * CELESTIAL_REGULAR_ROSTER.length)] ??
    CELESTIAL_REGULAR_ROSTER[0];

  return {
    floor: f,
    isBossFloor: false,
    isEliteGamble,
    enemyId: pickedRegular.id,
    enemyLevel: isEliteGamble ? enemyLevel + 4 : enemyLevel,
    scaledTier,
    statMultiplier,
    goldMultiplier,
    xpMultiplier,
    rareDropFloorBoostPct,
    mythicDropChancePct,
    floorTitle: isEliteGamble
      ? `Sanctuary Gamble${isAscended ? ' (T12)' : ''} · Celestial Ambusher (${pickedRegular.name})`
      : `Shattered Spire · Floor ${f}${isAscended ? ' · T12' : ''} (${pickedRegular.name})`,
  };
}

export function getGauntletBossTemplateFallback(enemyId: string): EnemyTemplate | undefined {
  if (isCelestialEnemyId(enemyId)) {
    return buildScaledCelestialTemplate(enemyId, 10, { isFloorGuardian: true }) ?? undefined;
  }
  return GAUNTLET_BOSS_POOL.find((b) => b.id === enemyId);
}

// =============================================================================
// WANDERING RELIC PEDDLER & CARAVAN AMBUSH
// =============================================================================

export interface PeddlerSkinOffer {
  skinId: HeroSpriteSkinId;
  name: string;
  regionLabel: string;
  subtitle: string;
  goldCost: number;
  tierHint: number;
}

export const PEDDLER_WARDROBE_SKINS: PeddlerSkinOffer[] = [
  {
    skinId: 'peddler_highland_ranger',
    name: 'Stag Ward',
    regionLabel: 'Albion & Caledonia',
    subtitle: 'Tartan weathered cloak & brass longbow bracer',
    goldCost: 350,
    tierHint: 1,
  },
  {
    skinId: 'peddler_valkyrie_skald',
    name: 'Fjord Skald-Mail',
    regionLabel: 'Scandinavia',
    subtitle: 'Frost-silver ringmail & raven-wing helm',
    goldCost: 650,
    tierHint: 2,
  },
  {
    skinId: 'peddler_alpine_templar',
    name: 'Alpine Gilded Surcoat',
    regionLabel: 'Continental Europe',
    subtitle: 'Sunburst heraldic tabard & rhine-forged steel',
    goldCost: 1100,
    tierHint: 3,
  },
  {
    skinId: 'peddler_venetian_masquerade',
    name: 'Adriatic Velvet Domino',
    regionLabel: 'Southern Europe',
    subtitle: 'Gold-filigree domino mask & crimson silk mantle',
    goldCost: 1650,
    tierHint: 5,
  },
  {
    skinId: 'peddler_wallachian_voivode',
    name: 'Carpathian Silver-Hunter',
    regionLabel: 'Eastern Europe',
    subtitle: 'Obsidian trench-coat with consecrated silver buckles',
    goldCost: 2600,
    tierHint: 7,
  },
];

export interface PeddlerCatalogItem {
  id: string;
  name: string;
  kind: 'boss_rune' | 'view_potion' | 'cleansing_potion' | 'raid_rune_t5' | 'skin';
  description: string;
  goldCost: number;
  skinId?: HeroSpriteSkinId;
}

export const WANDERING_PEDDLER_STOCK: PeddlerCatalogItem[] = [
  {
    id: 'peddler_view_potion',
    name: 'Astral Hawk-Eye Draft',
    kind: 'view_potion',
    description: '+2 View Distance tiles for 3 minutes across Fog of War.',
    goldCost: 90,
  },
  {
    id: 'peddler_cleansing_potion',
    name: 'Silver Hyssop Elixir',
    kind: 'cleansing_potion',
    description: 'Purges Burn, Bleed, Venom, Maimed, Blind & Armor Break in battle or camp.',
    goldCost: 110,
  },
  {
    id: 'peddler_boss_rune',
    name: 'Ancient Boss Summoning Rune',
    kind: 'boss_rune',
    description: 'Calls forth an elite biome Guardian immediately on your current continent.',
    goldCost: 380,
  },
  {
    id: 'peddler_raid_t5',
    name: 'Tier 5 Raid Summoning Rune',
    kind: 'raid_rune_t5',
    description: 'Channels a Tier 5 Pantheon Raid encounter onto the overworld.',
    goldCost: 950,
  },
  ...PEDDLER_WARDROBE_SKINS.map((s) => ({
    id: `skin_${s.skinId}`,
    name: `${s.name} (Wardrobe)`,
    kind: 'skin' as const,
    description: `${s.regionLabel} · ${s.subtitle}`,
    goldCost: s.goldCost,
    skinId: s.skinId,
  })),
];

const EUROPEAN_BIOMES: BiomeId[] = ['uk', 'scandinavia', 'europe', 'southern_europe', 'eastern_europe'];

export function pickEuropeanMerchantCandidateTiles(
  walkableTilesByBiome: Record<string, { x: number; y: number }[]>,
  heroTier: number
): { biomeId: BiomeId; x: number; y: number } | null {
  const unlockedEuro = EUROPEAN_BIOMES.filter((b) => {
    if (b === 'uk') return true;
    if (b === 'scandinavia') return heroTier >= 1;
    if (b === 'europe') return heroTier >= 2;
    if (b === 'southern_europe') return heroTier >= 3;
    return heroTier >= 5;
  });
  const poolBiomes = unlockedEuro.length > 0 ? unlockedEuro : ['uk' as BiomeId];
  const biomeId = poolBiomes[Math.floor(Math.random() * poolBiomes.length)];
  const tiles = walkableTilesByBiome[biomeId] ?? [];
  if (tiles.length === 0) return null;
  const pt = tiles[Math.floor(Math.random() * tiles.length)];
  return { biomeId, x: pt.x, y: pt.y };
}

export function createWanderingMerchantEvent(
  biomeId: BiomeId,
  x: number,
  y: number
): WanderingMerchantState {
  const names = [
    'Mirek the Amber-Peddler',
    'Isolde of the Silver Cart',
    'Kaspar the Astral Tinker',
    'Sorina the Relic-Monger',
  ];
  return {
    id: `peddler_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: names[Math.floor(Math.random() * names.length)],
    biomeId,
    x,
    y,
    expiresAt: Date.now() + 8 * 60 * 1000,
    purchasedIds: [],
  };
}

export function createCaravanAmbushEvent(
  biomeId: BiomeId,
  x: number,
  y: number,
  heroTier: number
): CaravanAmbushState {
  const titles = [
    'Ambush on the Amber Road',
    'Pillaged Merchant Convoy',
    'Bridled Cart in the Mist',
    'Stranded Relic Caravan',
  ];
  return {
    id: `caravan_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: titles[Math.floor(Math.random() * titles.length)],
    biomeId,
    x,
    y,
    expiresAt: Date.now() + 8 * 60 * 1000,
    wave: 1,
    goldBounty: Math.round((95 + heroTier * 65) * 2),
    completed: false,
  };
}

export function pickCaravanWaveEnemyId(biomeId: BiomeId, wave: 1 | 2): string {
  const all = Object.values(ENEMY_BESTIARY);
  const biomeMobs = all.filter((e) => e.biome === biomeId && !e.isBoss);
  const pool = biomeMobs.length > 0 ? biomeMobs : all.filter((e) => !e.isBoss && e.biome === 'uk');
  if (wave === 2) {
    const sorted = [...pool].sort((a, b) => b.tier - a.tier || b.hp - a.hp);
    return sorted[0]?.id ?? pool[0]?.id ?? 'woad_berserker';
  }
  return pool[Math.floor(Math.random() * pool.length)]?.id ?? 'woad_berserker';
}

// =============================================================================
// LOCALSTORAGE PERSISTENCE FOR SHRINES, OBELISKS, RUN CARRYOVER & GAUNTLET
// =============================================================================

const STORAGE_KEY_PREFIX = 'pantheon_exploration_gauntlet_v1_';

export interface LocalExplorationGauntletSave {
  activeShrineBuffs: ActiveShrineBuffs;
  shrineNodeCooldowns: Record<string, number>;
  discoveredLoreObeliskIds: string[];
  unlockedMerchantSkins: HeroSpriteSkinId[];
  gauntletHighestFloor: number;
  gauntletActiveRun: GauntletRunState | null;
  dungeonCarryover: CombatCarryoverSnapshot | null;
  updatedAt: number;
}

export function saveGauntletAndWorldExtras(
  heroSlotKey: string,
  payload: LocalExplorationGauntletSave
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!window.localStorage) return;
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${heroSlotKey}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or SecurityError in restricted contexts
  }
}

export function loadGauntletAndWorldExtras(
  heroSlotKey: string
): LocalExplorationGauntletSave | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!window.localStorage) return null;
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${heroSlotKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalExplorationGauntletSave>;
    const now = Date.now();
    const activeShrineBuffs: ActiveShrineBuffs = {};
    if (parsed.activeShrineBuffs) {
      for (const [k, exp] of Object.entries(parsed.activeShrineBuffs)) {
        if (typeof exp === 'number' && exp > now) {
          activeShrineBuffs[k as ShrineBuffId] = exp;
        }
      }
    }
    const shrineNodeCooldowns: Record<string, number> = {};
    if (parsed.shrineNodeCooldowns) {
      for (const [k, exp] of Object.entries(parsed.shrineNodeCooldowns)) {
        if (typeof exp === 'number' && exp > now) {
          shrineNodeCooldowns[k] = exp;
        }
      }
    }
    return {
      activeShrineBuffs,
      shrineNodeCooldowns,
      discoveredLoreObeliskIds: Array.isArray(parsed.discoveredLoreObeliskIds)
        ? parsed.discoveredLoreObeliskIds
        : [],
      unlockedMerchantSkins: Array.isArray(parsed.unlockedMerchantSkins)
        ? (parsed.unlockedMerchantSkins as HeroSpriteSkinId[])
        : [],
      gauntletHighestFloor: typeof parsed.gauntletHighestFloor === 'number' ? parsed.gauntletHighestFloor : 0,
      gauntletActiveRun: parsed.gauntletActiveRun ?? null,
      dungeonCarryover: parsed.dungeonCarryover ?? null,
      updatedAt: parsed.updatedAt ?? now,
    };
  } catch {
    return null;
  }
}

export function getActiveShrineRemainingSec(
  activeShrineBuffs: ActiveShrineBuffs | undefined,
  buffId: ShrineBuffId,
  nowMs: number = Date.now()
): number {
  const exp = activeShrineBuffs?.[buffId];
  if (!exp || exp <= nowMs) return 0;
  return Math.ceil((exp - nowMs) / 1000);
}

export function isEuropeanBiome(biomeId: BiomeId): boolean {
  return EUROPEAN_BIOMES.includes(biomeId);
}

export function getShrineNodeLabel(nodeId: string): string {
  const node = WORLD_NODES.find((n) => n.id === nodeId);
  return node?.label ?? 'Astral Shrine';
}

export const EUROPEAN_ROAD_SAFETY_ANCHOR_COORDS = [
  { x: sc(90), y: sc(28) },
  ASTRAL_SPIRE_COORDS,
];
