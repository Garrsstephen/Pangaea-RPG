import type { ArchetypeId } from './classData';
import type {
  AstralGlyphId,
  AstralKeystoneId,
  AstralLoomDomainId,
  AstralMajorBlessingId,
  HeroBuildState,
  ZodiacAstralLoomState,
  ZodiacSignId,
} from '../types/game';
import {
  ZODIAC_BRANCH_BY_ID,
  ZODIAC_STAR_BY_ID,
  computeSpentZodiacStarPoints,
  sanitizeZodiacConstellationState,
  type ZodiacFlatStats,
} from './zodiacConstellationData';
import {
  ASTRAL_CONSTELLATION_NODE_MAP,
  type ConstellationStatPayload,
  sanitizeAstralConstellationState,
} from './astralConstellationData';
import {
  HOROSCOPE_CODEX_ENTRIES,
  type HoroscopeCodexEntry,
} from './horoscopeCodexData';

export const LOOM_VIEWBOX_WIDTH = 2400;
export const LOOM_VIEWBOX_HEIGHT = 1200;
export const LOOM_HORIZON_Y = 1004;
export const LOOM_MAX_HOROSCOPE_SLOTS = 12;
export const LOOM_TREE_SCHEMA_VERSION = 3;

const scaleLoomX = (x: number) => Math.round((x * LOOM_VIEWBOX_WIDTH) / 1800);
const scaleLoomY = (y: number) => Math.round((y * LOOM_VIEWBOX_HEIGHT) / 900);

export type AstralLoomNodeKind = 'origin' | 'star' | 'major_star' | 'keystone';
export type AstralLoomNodeTier = 'origin' | 'minor' | 'major';

export interface AstralLoomDomainMeta {
  id: AstralLoomDomainId;
  name: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  secondaryHex: string;
  nebulaRgb: string;
  originNodeId: string;
  originX: number;
  originY: number;
  centerX: number;
  constellationIds: ZodiacSignId[];
  archetypes: ArchetypeId[];
}

export const LOOM_SKY_DOMAINS: AstralLoomDomainMeta[] = [
  {
    id: 'physical',
    name: 'Physical Domain',
    shortName: 'Physical',
    subtitle: 'Aries · Taurus · Gemini · Cancer',
    accentHex: '#F97316',
    secondaryHex: '#EF4444',
    nebulaRgb: '249, 115, 22',
    originNodeId: 'origin_physical',
    originX: scaleLoomX(308),
    originY: scaleLoomY(722),
    centerX: scaleLoomX(308),
    constellationIds: ['aries', 'taurus', 'gemini', 'cancer'],
    archetypes: ['warrior', 'rogue', 'monk', 'sword_dancer', 'skald'],
  },
  {
    id: 'magic',
    name: 'Magic Domain',
    shortName: 'Magic',
    subtitle: 'Leo · Libra · Virgo · Scorpio',
    accentHex: '#38BDF8',
    secondaryHex: '#2563EB',
    nebulaRgb: '56, 189, 248',
    originNodeId: 'origin_magic',
    originX: scaleLoomX(900),
    originY: scaleLoomY(722),
    centerX: scaleLoomX(900),
    constellationIds: ['leo', 'libra', 'virgo', 'scorpio'],
    archetypes: ['mage', 'exorcist', 'blood_mage'],
  },
  {
    id: 'summon',
    name: 'Summon Domain',
    shortName: 'Summon',
    subtitle: 'Sagittarius · Capricorn · Aquarius · Pisces',
    accentHex: '#34D399',
    secondaryHex: '#A855F7',
    nebulaRgb: '52, 211, 153',
    originNodeId: 'origin_summon',
    originX: scaleLoomX(1492),
    originY: scaleLoomY(722),
    centerX: scaleLoomX(1492),
    constellationIds: ['sagittarius', 'capricorn', 'aquarius', 'pisces'],
    archetypes: ['warden', 'shadowmancer'],
  },
];

export const LOOM_DOMAIN_BY_ID: Record<AstralLoomDomainId, AstralLoomDomainMeta> =
  Object.fromEntries(LOOM_SKY_DOMAINS.map((d) => [d.id, d])) as Record<
    AstralLoomDomainId,
    AstralLoomDomainMeta
  >;

export function getClassOriginDomain(archetype: ArchetypeId): AstralLoomDomainId {
  switch (archetype) {
    case 'mage':
    case 'exorcist':
    case 'blood_mage':
      return 'magic';
    case 'warden':
    case 'shadowmancer':
      return 'summon';
    case 'warrior':
    case 'rogue':
    case 'monk':
    case 'sword_dancer':
    case 'skald':
    default:
      return 'physical';
  }
}

export function getClassOriginNodeId(archetype: ArchetypeId): string {
  return LOOM_DOMAIN_BY_ID[getClassOriginDomain(archetype)].originNodeId;
}

export interface AstralLoomNodeDef {
  id: string;
  kind: AstralLoomNodeKind;
  nodeTier: AstralLoomNodeTier;
  tierTag: string;
  isMajorStar: boolean;
  domainId: AstralLoomDomainId;
  signId: ZodiacSignId | null;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  pointCost: number;
  accentHex: string;
  flatStats: Partial<ZodiacFlatStats> & { ward?: number };
  pctStats?: ConstellationStatPayload;
  keystoneId?: AstralKeystoneId;
  keystoneTitle?: string;
  keystoneRule?: string;
  majorBlessingId?: AstralMajorBlessingId;
  majorTraitTitle?: string;
  majorTraitRule?: string;
  exclusiveGroupId?: string;
  exclusiveGroupLabel?: string;
  tradeoffNote?: string;
  lore: string;
}

export interface AstralConvergenceDef {
  id: string;
  name: string;
  signs: [ZodiacSignId, ZodiacSignId];
  accentHex: string;
  summary: string;
  pctStats: ConstellationStatPayload;
}

export interface AstralLoomConstellationLayout {
  signId: ZodiacSignId;
  domainId: AstralLoomDomainId;
  name: string;
  title: string;
  glyph: string;
  accentHex: string;
  labelX: number;
  labelY: number;
  starNodeIds: string[];
  minorNodeIds: string[];
  majorNodeIds: string[];
  keystoneNodeId: string;
  majorBlessingNodeId: string;
  /** Edges internal to this constellation (using node IDs) */
  edges: Array<[string, string]>;
  signatureHoroscopeId: string;
}

interface ExtraLoomStarSpec {
  id: string;
  name: string;
  designation: string;
  x: number;
  y: number;
  isMajor?: boolean;
  flatStats: Partial<ZodiacFlatStats> & { ward?: number };
  pctStats?: ConstellationStatPayload;
  majorBlessingId?: AstralMajorBlessingId;
  majorTraitTitle?: string;
  majorTraitRule?: string;
  lore: string;
}

interface RawConstellationPlacement {
  signId: ZodiacSignId;
  domainId: AstralLoomDomainId;
  labelX: number;
  labelY: number;
  /** 5 base astronomical stars matching ZODIAC_BRANCH_BY_ID[signId].stars (0..3 minor, 4 apex keystone) */
  coords: Array<[number, number]>;
  /** Balanced focused flat/micro stats for the 4 base minor stars (indices 0..3) and apex keystone (index 4) */
  baseFlatOverrides?: Array<Partial<ZodiacFlatStats> & { ward?: number }>;
  basePctOverrides?: Array<ConstellationStatPayload | undefined>;
  /** 5 expanded stars per constellation: 4 additional Minor Stars + 1 mid-junction Major Constellation Star */
  extraStars: ExtraLoomStarSpec[];
  /** Connected edges across indices 0..9 (0..4 base, 5..9 extraStars) */
  customEdges: Array<[number, number]>;
  keystoneTitle: string;
  keystoneId: AstralKeystoneId;
  keystoneRule: string;
  keystonePct: ConstellationStatPayload;
  signatureHoroscopeId: string;
}

const CONSTELLATION_PLACEMENTS: RawConstellationPlacement[] = [
  // ── PHYSICAL DOMAIN (Left Arch, x: 48..574) ─────────────────────────────
  {
    signId: 'aries',
    domainId: 'physical',
    labelX: 168,
    labelY: 422,
    coords: [
      [82, 370],   // 0 Sheratan
      [112, 326],  // 1 Mesarthim
      [134, 266],  // 2 41 Arietis
      [258, 372],  // 3 Botein
      [234, 294],  // 4 Hamal (Apex Keystone)
    ],
    baseFlatOverrides: [
      { atk: 3 },
      { atk: 2, spd: 2 },
      { hp: 16, atk: 3 },
      { atk: 4 },
      { atk: 12, spd: 4, hp: 28 },
    ],
    basePctOverrides: [undefined, { critAdd: 1 }, undefined, { spdPct: 1.5 }, undefined],
    extraStars: [
      {
        id: 'aries_arietis_delta',
        name: 'Ariete Spur',
        designation: 'Alpha-II Arietis',
        x: 64,
        y: 312,
        flatStats: { hp: 14, def: 3 },
        lore: 'A sharp northern spur anchoring the charging brow of the Ram.',
      },
      {
        id: 'aries_bharani_spur',
        name: 'Vanguard Spark',
        designation: 'Gamma-II Arietis',
        x: 186,
        y: 236,
        flatStats: { atk: 3 },
        pctStats: { critAdd: 1.5 },
        lore: 'High horn beacon sharpening opening-turn precision.',
      },
      {
        id: 'aries_alpha_spur',
        name: 'Ember Flank',
        designation: 'Epsilon Arietis',
        x: 284,
        y: 322,
        flatStats: { spd: 2, hp: 12 },
        pctStats: { atkPct: 2 },
        lore: 'A bright orange companion flanking Hamal along the eastern arc.',
      },
      {
        id: 'aries_ram_tip',
        name: 'Ram Crest',
        designation: 'Lambda Arietis',
        x: 176,
        y: 388,
        flatStats: { atk: 3, def: 2 },
        lore: 'Lower horn counterweight stabilizing rapid melee momentum.',
      },
      {
        id: 'aries_crimson_crest_star',
        name: 'Crimson Vanguard Crest',
        designation: 'Major Astral Junction · Aries',
        x: 168,
        y: 314,
        isMajor: true,
        flatStats: { atk: 8, spd: 3 },
        pctStats: { critAdd: 3, critMultPct: 10 },
        majorBlessingId: 'aries_crimson_crest',
        majorTraitTitle: 'Crimson Vanguard Crest',
        majorTraitRule:
          'MAJOR BLESSING: +3% Crit Chance, +10% Crit Multiplier. Critical Hits restore 6% Max Resource and surge +15% ATK for 1 turn.',
        lore: 'Blazing junction star at the Ram’s crown that turns decisive critical blows into relentless tempo.',
      },
    ],
    customEdges: [
      [0, 5],
      [0, 1],
      [0, 8],
      [1, 9],
      [5, 2],
      [2, 9],
      [2, 6],
      [6, 4],
      [9, 4],
      [9, 3],
      [8, 3],
      [3, 7],
      [7, 4],
    ],
    keystoneTitle: 'Vanguard Ignition',
    keystoneId: 'vanguard_ignition',
    keystoneRule:
      'KEYSTONE: +8% ATK, +5% Crit Chance, and Turn 1 strikes deal +22% Damage with +15% Crit Chance.',
    keystonePct: { atkPct: 8, critAdd: 5 },
    signatureHoroscopeId: 'horoscope_aries_vanguard',
  },
  {
    signId: 'taurus',
    domainId: 'physical',
    labelX: 438,
    labelY: 472,
    coords: [
      [338, 404],  // 0 Prima Hyadum
      [404, 418],  // 1 Ain
      [554, 444],  // 2 Alcyone
      [362, 304],  // 3 Elnath
      [474, 404],  // 4 Aldebaran (Apex Keystone)
    ],
    baseFlatOverrides: [
      { def: 4 },
      { hp: 18, def: 3 },
      { atk: 3, hp: 14 },
      { atk: 4, def: 3 },
      { hp: 60, def: 14 },
    ],
    basePctOverrides: [undefined, { parryBlockAdd: 1 }, undefined, undefined, undefined],
    extraStars: [
      {
        id: 'taurus_pleione',
        name: 'Pleione',
        designation: '28 Tauri',
        x: 422,
        y: 280,
        flatStats: { hp: 18, res: 2 },
        pctStats: { defPct: 2 },
        lore: 'Pleiades anchor star reinforcing the Bull’s high shoulder.',
      },
      {
        id: 'taurus_tianguan',
        name: 'Tianguan',
        designation: 'Zeta Tauri',
        x: 344,
        y: 352,
        flatStats: { def: 4, hp: 14 },
        lore: 'Southern horn tip bracing against heavy frontline impact.',
      },
      {
        id: 'taurus_maia',
        name: 'Maia',
        designation: '20 Tauri',
        x: 528,
        y: 352,
        flatStats: { def: 3, ward: 14 },
        lore: 'Luminous sister of the Pleiades lending stony poise.',
      },
      {
        id: 'taurus_merope',
        name: 'Merope',
        designation: '23 Tauri',
        x: 526,
        y: 418,
        flatStats: { hp: 20 },
        pctStats: { parryBlockAdd: 1.5 },
        lore: 'Veiled cluster star guarding the Bull’s trailing flank.',
      },
      {
        id: 'taurus_earthen_aegis_star',
        name: 'Earthshaker Bulwark',
        designation: 'Major Astral Junction · Taurus',
        x: 418,
        y: 358,
        isMajor: true,
        flatStats: { def: 12, hp: 36 },
        pctStats: { defPct: 8, parryBlockAdd: 4 },
        majorBlessingId: 'taurus_earthen_aegis',
        majorTraitTitle: 'Earthshaker Bulwark',
        majorTraitRule:
          'MAJOR BLESSING: +8% DEF, +4% Parry/Block. Blocking or Parrying reflects 35% of your DEF as Physical damage back at the attacker.',
        lore: 'Heart of the Hyades V-nexus that turns ironclad defenses into punishing shockwaves.',
      },
    ],
    customEdges: [
      [0, 1],
      [0, 6],
      [6, 3],
      [3, 5],
      [5, 9],
      [6, 9],
      [1, 9],
      [1, 4],
      [9, 4],
      [5, 7],
      [7, 4],
      [4, 8],
      [8, 2],
    ],
    keystoneTitle: 'Ironclad Bastion',
    keystoneId: 'ironclad_bastion',
    keystoneRule:
      'KEYSTONE: Disables Dodge completely. Converts 100% of Dodge Rating into Armor (DEF) and Parry/Block %, plus +15% DEF.',
    keystonePct: { defPct: 15, parryBlockAdd: 8 },
    signatureHoroscopeId: 'horoscope_taurus_bulwark',
  },
  {
    signId: 'gemini',
    domainId: 'physical',
    labelX: 198,
    labelY: 694,
    coords: [
      [234, 654],  // 0 Tejat
      [172, 608],  // 1 Mebsuta
      [284, 594],  // 2 Alhena
      [208, 524],  // 3 Castor
      [104, 536],  // 4 Pollux (Apex Keystone)
    ],
    baseFlatOverrides: [
      { spd: 2 },
      { atk: 3, spd: 2 },
      { hp: 14, res: 2 },
      { mag: 3, atk: 3 },
      { spd: 6, atk: 10 },
    ],
    basePctOverrides: [{ critAdd: 1 }, undefined, { manaPct: 2.5 }, { critAdd: 1.5 }, undefined],
    extraStars: [
      {
        id: 'gemini_propus',
        name: 'Propus',
        designation: 'Eta Geminorum',
        x: 204,
        y: 632,
        flatStats: { spd: 2 },
        pctStats: { manaPct: 2 },
        lore: 'Twin forefoot stepping stone connecting the Horizon to Mebsuta.',
      },
      {
        id: 'gemini_mekbuda',
        name: 'Mekbuda',
        designation: 'Zeta Geminorum',
        x: 256,
        y: 552,
        flatStats: { spd: 2, atk: 2 },
        lore: 'Pulsating twin chest star keeping rapid cadence between Castor and Alhena.',
      },
      {
        id: 'gemini_wasat',
        name: 'Wasat',
        designation: 'Delta Geminorum',
        x: 118,
        y: 594,
        flatStats: { atk: 3 },
        pctStats: { spdPct: 1.5 },
        lore: 'Western twin belt star quickening follow-up casts.',
      },
      {
        id: 'gemini_tejat_west',
        name: 'Dirah',
        designation: 'Mu Geminorum Spur',
        x: 148,
        y: 490,
        flatStats: { hp: 14, spd: 2 },
        pctStats: { critAdd: 1 },
        lore: 'Crown bridge linking the twin heads of Gemini.',
      },
      {
        id: 'gemini_chrono_spark_star',
        name: 'Chrono-Twin Spark',
        designation: 'Major Astral Junction · Gemini',
        x: 156,
        y: 556,
        isMajor: true,
        flatStats: { spd: 5, atk: 6 },
        pctStats: { spdPct: 5, manaPct: 6 },
        majorBlessingId: 'gemini_chrono_spark',
        majorTraitTitle: 'Chrono-Twin Spark',
        majorTraitRule:
          'MAJOR BLESSING: +5% SPD, +6% Max Resource. Every 3rd Skill cast echoes through twin starlight, reducing all active Skill Cooldowns by 1 turn.',
        lore: 'Twin resonance node where every third technique bends the cadence of battle.',
      },
    ],
    customEdges: [
      [0, 5],
      [5, 1],
      [0, 2],
      [2, 6],
      [6, 3],
      [1, 7],
      [1, 9],
      [7, 9],
      [7, 4],
      [9, 3],
      [9, 4],
      [3, 8],
      [8, 4],
    ],
    keystoneTitle: 'Twin Resonance',
    keystoneId: 'twin_resonance',
    keystoneRule:
      'KEYSTONE: +6% Crit Chance, +10% Max Resource, +6% SPD, and 25% chance on skill cast to echo-refund 20% Resource cost.',
    keystonePct: { critAdd: 6, manaPct: 10, spdPct: 6 },
    signatureHoroscopeId: 'horoscope_gemini_fortune',
  },
  {
    signId: 'cancer',
    domainId: 'physical',
    labelX: 462,
    labelY: 696,
    coords: [
      [392, 660],  // 0 Tegmine
      [446, 562],  // 1 Asellus Borealis
      [448, 614],  // 2 Asellus Australis
      [518, 658],  // 3 Acubens
      [452, 498],  // 4 Altarf (Apex Keystone)
    ],
    baseFlatOverrides: [
      { hp: 16, def: 2 },
      { res: 3, ward: 14 },
      { hp: 18, res: 2 },
      { def: 3, hp: 14 },
      { hp: 46, ward: 40, res: 8 },
    ],
    basePctOverrides: [undefined, { wardPct: 2.5 }, undefined, undefined, undefined],
    extraStars: [
      {
        id: 'cancer_zeta',
        name: 'Tegmine Spur',
        designation: 'Zeta Cancri',
        x: 418,
        y: 632,
        flatStats: { ward: 14, def: 2 },
        lore: 'Triple star gateway feeding carapace resilience inward.',
      },
      {
        id: 'cancer_kullat',
        name: 'Beehive Shell',
        designation: 'Praesepe M44',
        x: 504,
        y: 618,
        flatStats: { res: 3, hp: 14 },
        pctStats: { wardRegenPct: 1.5 },
        lore: 'Shimmering cluster mist knitting defensive wards together.',
      },
      {
        id: 'cancer_iota',
        name: 'Northern Pincer',
        designation: 'Iota Cancri',
        x: 392,
        y: 544,
        flatStats: { def: 3, ward: 12 },
        lore: 'Left pincer star holding back sudden burst damage.',
      },
      {
        id: 'cancer_nahn',
        name: 'Nahn',
        designation: 'Xi Cancri',
        x: 514,
        y: 548,
        flatStats: { hp: 16, res: 3 },
        pctStats: { summonPowerPct: 4 },
        lore: 'Eastern pincer star bolstering both companion grit and carapace wards.',
      },
      {
        id: 'cancer_lunar_tide_star',
        name: 'Lunar Tidewell',
        designation: 'Major Astral Junction · Cancer',
        x: 478,
        y: 582,
        isMajor: true,
        flatStats: { ward: 36, res: 6 },
        pctStats: { wardPct: 10, wardRegenPct: 6 },
        majorBlessingId: 'cancer_lunar_tide',
        majorTraitTitle: 'Lunar Tidewell',
        majorTraitRule:
          'MAJOR BLESSING: +10% Max Ward, +6% Ward Regen/Turn. Triggering healing or Ward gain while at 80%+ HP grants +12% Damage for 2 turns.',
        lore: 'Tidal Praesepe heart that converts abundant vitality and wards into overwhelming retaliation.',
      },
    ],
    customEdges: [
      [0, 5],
      [5, 2],
      [2, 3],
      [3, 6],
      [2, 9],
      [6, 9],
      [2, 1],
      [1, 7],
      [7, 4],
      [9, 8],
      [8, 4],
      [1, 4],
    ],
    keystoneTitle: 'Tidal Sanctuary',
    keystoneId: 'tidal_sanctuary',
    keystoneRule:
      'KEYSTONE: +15% Summon Power, +12% Max Ward, +8% Max HP, and Defend cleanses 1 debuff while boosting Defend Ward by +25%.',
    keystonePct: { summonPowerPct: 15, wardPct: 12, hpPct: 8 },
    signatureHoroscopeId: 'horoscope_cancer_reliquary',
  },

  // ── MAGIC DOMAIN (Center Arch, x: 626..1174) ────────────────────────────
  {
    signId: 'leo',
    domainId: 'magic',
    labelX: 774,
    labelY: 448,
    coords: [
      [848, 266],  // 0 Algenubi
      [720, 336],  // 1 Zosma
      [812, 320],  // 2 Algieba
      [664, 412],  // 3 Denebola
      [860, 386],  // 4 Regulus (Apex Keystone)
    ],
    baseFlatOverrides: [
      { mag: 4 },
      { hp: 16, atk: 3 },
      { mag: 3, atk: 3 },
      { spd: 2, mag: 3 },
      { atk: 12, mag: 12, hp: 32 },
    ],
    basePctOverrides: [{ critMultPct: 4 }, undefined, { critAdd: 1.5 }, { spdPct: 1.5 }, undefined],
    extraStars: [
      {
        id: 'leo_rasalas',
        name: 'Rasalas',
        designation: 'Mu Leonis',
        x: 794,
        y: 256,
        flatStats: { mag: 3, res: 2 },
        lore: 'Crown of the Lion’s sickle fueling sovereign spellcraft.',
      },
      {
        id: 'leo_chertan',
        name: 'Chertan',
        designation: 'Theta Leonis',
        x: 754,
        y: 386,
        flatStats: { atk: 3, hp: 16 },
        lore: 'Steady rib star anchoring the Lion’s broad stride.',
      },
      {
        id: 'leo_adhafera',
        name: 'Adhafera',
        designation: 'Zeta Leonis',
        x: 868,
        y: 314,
        flatStats: { mag: 4 },
        pctStats: { elementalPct: 2.5 },
        lore: 'Bright sickle jewel burning with solar fire.',
      },
      {
        id: 'leo_subra',
        name: 'Subra',
        designation: 'Omicron Leonis',
        x: 702,
        y: 426,
        flatStats: { spd: 2, atk: 3 },
        lore: 'Trailing lion paw linking tail and breast.',
      },
      {
        id: 'leo_solar_flare_star',
        name: 'Solar Corona',
        designation: 'Major Astral Junction · Leo',
        x: 816,
        y: 364,
        isMajor: true,
        flatStats: { atk: 8, mag: 8 },
        pctStats: { atkPct: 6, magPct: 6, critMultPct: 12 },
        majorBlessingId: 'leo_solar_flare',
        majorTraitTitle: 'Solar Corona',
        majorTraitRule:
          'MAJOR BLESSING: +6% ATK, +6% MAG, +12% Crit Multiplier. Critical Hits scorch the target with Burning (2T).',
        lore: 'Incandescent mane heart that ignites enemies under every decisive critical blow.',
      },
    ],
    customEdges: [
      [3, 1],
      [3, 8],
      [8, 6],
      [1, 6],
      [1, 2],
      [2, 5],
      [5, 0],
      [0, 7],
      [2, 9],
      [6, 9],
      [9, 4],
      [7, 4],
    ],
    keystoneTitle: 'Sovereign Heart',
    keystoneId: 'sovereign_heart',
    keystoneRule:
      'KEYSTONE: +10% Attack, +15% Crit Multiplier, +6% Max HP, and +15% Damage against Bosses & Raids.',
    keystonePct: { atkPct: 10, critMultPct: 15, hpPct: 6 },
    signatureHoroscopeId: 'horoscope_leo_sovereign',
  },
  {
    signId: 'libra',
    domainId: 'magic',
    labelX: 1054,
    labelY: 500,
    coords: [
      [1002, 466], // 0 Brachium
      [1086, 444], // 1 Zubenelhakrabi
      [1132, 376], // 2 Zubenelgenubi
      [1050, 294], // 3 Zubeneschamali
      [964, 376],  // 4 Derakrab (Apex Keystone)
    ],
    baseFlatOverrides: [
      { res: 3, ward: 14 },
      { def: 3, res: 3 },
      { mag: 3, ward: 14 },
      { res: 4, hp: 16 },
      { def: 10, res: 12, ward: 38 },
    ],
    basePctOverrides: [undefined, { statusResistAdd: 1.5 }, { wardRegenPct: 1.5 }, undefined, undefined],
    extraStars: [
      {
        id: 'libra_zuben_pivot',
        name: 'Fulcrum Star',
        designation: 'Gamma-II Librae',
        x: 1050,
        y: 356,
        flatStats: { ward: 16, res: 2 },
        lore: 'Center pivot balancing the golden celestial scales.',
      },
      {
        id: 'libra_methuselah',
        name: 'Pan Counterweight',
        designation: 'HD 140283',
        x: 1118,
        y: 312,
        flatStats: { res: 4 },
        pctStats: { manaPct: 2.5 },
        lore: 'Ancient star older than empires, steadying spell resonance.',
      },
      {
        id: 'libra_tau',
        name: 'Iota Librae',
        designation: 'Iota Librae',
        x: 1124,
        y: 444,
        flatStats: { def: 3, hp: 14 },
        lore: 'Lower-right scale tether anchoring defensive equilibrium.',
      },
      {
        id: 'libra_west_beam',
        name: 'Equinox Beam',
        designation: 'Alpha-II Librae',
        x: 988,
        y: 316,
        flatStats: { mag: 3, res: 2 },
        pctStats: { wardPct: 2.5 },
        lore: 'Left beam brace guiding protective starlight toward Derakrab.',
      },
      {
        id: 'libra_scales_of_repose_star',
        name: 'Scales of Repose',
        designation: 'Major Astral Junction · Libra',
        x: 1052,
        y: 412,
        isMajor: true,
        flatStats: { res: 8, ward: 34 },
        pctStats: { statusResistAdd: 8, wardRegenPct: 6 },
        majorBlessingId: 'libra_scales_of_repose',
        majorTraitTitle: 'Scales of Repose',
        majorTraitRule:
          'MAJOR BLESSING: +8% Status Resist, +6% Ward Regen. While above 50% Ward, enemy hits suffer -12% Crit Chance and -12% Damage.',
        lore: 'Harmonic center pan that dampens incoming aggression as long as your Ward endures.',
      },
    ],
    customEdges: [
      [0, 1],
      [0, 9],
      [1, 7],
      [1, 9],
      [1, 2],
      [2, 6],
      [6, 3],
      [3, 5],
      [5, 9],
      [5, 4],
      [3, 8],
      [8, 4],
      [9, 4],
    ],
    keystoneTitle: 'Aegis Equilibrium',
    keystoneId: 'aegis_equilibrium',
    keystoneRule:
      'KEYSTONE: +10% Ward Regen/Turn, +10% Status Resist, +10% Max Ward, and -10% incoming damage while Warded or Guarding.',
    keystonePct: { wardRegenPct: 10, statusResistAdd: 10, wardPct: 10 },
    signatureHoroscopeId: 'horoscope_libra_equilibrium',
  },
  {
    signId: 'virgo',
    domainId: 'magic',
    labelX: 770,
    labelY: 688,
    coords: [
      [646, 598],  // 0 Zavijava
      [744, 578],  // 1 Porrima
      [758, 492],  // 2 Vindemiatrix
      [832, 648],  // 3 Heze
      [868, 514],  // 4 Spica (Apex Keystone)
    ],
    baseFlatOverrides: [
      { mag: 3, res: 2 },
      { mag: 4, ward: 12 },
      { mag: 4 },
      { ward: 16, hp: 14 },
      { mag: 16, ward: 40, res: 8 },
    ],
    basePctOverrides: [undefined, { elementalPct: 2 }, { manaPct: 2.5 }, undefined, undefined],
    extraStars: [
      {
        id: 'virgo_auva',
        name: 'Auva',
        designation: 'Delta Virginis',
        x: 786,
        y: 620,
        flatStats: { mag: 3, ward: 14 },
        lore: 'Girdle star channeling Horizon Magic upward to Porrima.',
      },
      {
        id: 'virgo_syrma',
        name: 'Syrma',
        designation: 'Iota Virginis',
        x: 822,
        y: 572,
        flatStats: { mag: 3 },
        pctStats: { armorPiercePct: 2 },
        lore: 'Garment hem star sharpening spell penetration.',
      },
      {
        id: 'virgo_minelauva',
        name: 'Minelauva',
        designation: 'Mu Virginis',
        x: 696,
        y: 516,
        flatStats: { res: 3, mag: 2 },
        pctStats: { elementalPct: 2 },
        lore: 'Upper-west wing star uniting elemental harmony.',
      },
      {
        id: 'virgo_zaniah',
        name: 'Zaniah',
        designation: 'Eta Virginis',
        x: 688,
        y: 646,
        flatStats: { ward: 16, res: 2 },
        lore: 'West threshold star linking Physical borderlands into arcane latticework.',
      },
      {
        id: 'virgo_astral_prism_star',
        name: 'Astral Prism Matrix',
        designation: 'Major Astral Junction · Virgo',
        x: 784,
        y: 544,
        isMajor: true,
        flatStats: { mag: 10, ward: 26 },
        pctStats: { elementalPct: 10, armorPiercePct: 8 },
        majorBlessingId: 'virgo_astral_prism',
        majorTraitTitle: 'Astral Prism Matrix',
        majorTraitRule:
          'MAJOR BLESSING: +10% Elemental DMG, +8% Armor Pierce. Inflicting Burning, Drenched, Slowed, or Cursed restores 8% Max Ward.',
        lore: 'Prismatic lens inside Virgo that refracts elemental afflictions directly into protective Ward.',
      },
    ],
    customEdges: [
      [3, 5],
      [3, 8],
      [8, 0],
      [0, 1],
      [5, 1],
      [0, 7],
      [7, 2],
      [1, 9],
      [2, 9],
      [5, 6],
      [6, 9],
      [9, 4],
      [6, 4],
    ],
    keystoneTitle: 'Prism Conduit',
    keystoneId: 'prism_conduit',
    keystoneRule:
      'KEYSTONE: +12% Elemental Damage, +12% Max Ward, +10% MAG, and +22% Synergy Reaction multiplier.',
    keystonePct: { elementalPct: 12, wardPct: 12, magPct: 10 },
    signatureHoroscopeId: 'horoscope_virgo_aegis',
  },
  {
    signId: 'scorpio',
    domainId: 'magic',
    labelX: 1084,
    labelY: 668,
    coords: [
      [1138, 534], // 0 Graffias
      [1018, 616], // 1 Dschubba
      [988, 668],  // 2 Sargas
      [924, 636],  // 3 Shaula
      [1078, 566], // 4 Antares (Apex Keystone)
    ],
    baseFlatOverrides: [
      { atk: 3, mag: 3 },
      { atk: 4 },
      { hp: 16, spd: 2 },
      { atk: 3, spd: 2 },
      { atk: 14, mag: 10, spd: 4 },
    ],
    basePctOverrides: [{ armorPiercePct: 2 }, { bleedTruePct: 3 }, undefined, { critAdd: 1.5 }, undefined],
    extraStars: [
      {
        id: 'scorpio_acrab',
        name: 'Acrab Spur',
        designation: 'Beta-II Scorpii',
        x: 1126,
        y: 598,
        flatStats: { mag: 3, atk: 3 },
        lore: 'Upper claw rib pulsing with arterial hex magic.',
      },
      {
        id: 'scorpio_lesath',
        name: 'Lesath',
        designation: 'Upsilon Scorpii',
        x: 938,
        y: 586,
        flatStats: { atk: 4 },
        pctStats: { bleedTruePct: 3 },
        lore: 'Paired stinger tip dripping with true-damage venom.',
      },
      {
        id: 'scorpio_jabbah',
        name: 'Jabbah',
        designation: 'Nu Scorpii',
        x: 1044,
        y: 536,
        flatStats: { res: 3, mag: 3 },
        lore: 'Claw bridge tying Libra balance lines into Antares.',
      },
      {
        id: 'scorpio_wei',
        name: 'Wei',
        designation: 'Epsilon Scorpii',
        x: 1042,
        y: 662,
        flatStats: { hp: 18, atk: 2 },
        pctStats: { critMultPct: 4 },
        lore: 'Curved spine segment amplifying lethal hemorrhage.',
      },
      {
        id: 'scorpio_venomed_stinger_star',
        name: 'Venomed Stinger',
        designation: 'Major Astral Junction · Scorpio',
        x: 992,
        y: 582,
        isMajor: true,
        flatStats: { atk: 8, mag: 6 },
        pctStats: { bleedTruePct: 14, armorPiercePct: 6 },
        majorBlessingId: 'scorpio_venomed_stinger',
        majorTraitTitle: 'Venomed Stinger',
        majorTraitRule:
          'MAJOR BLESSING: +14% Bleed/True DMG, +6% Armor Pierce. Active Bleed & Venom ticks have a 25% chance to extend all enemy DoTs by 1 turn.',
        lore: 'Ravenous spine nexus that feeds lingering bleeds and curses so wounds never close.',
      },
    ],
    customEdges: [
      [2, 8],
      [2, 3],
      [2, 1],
      [3, 6],
      [6, 9],
      [1, 9],
      [8, 5],
      [5, 4],
      [9, 4],
      [4, 0],
      [4, 7],
      [7, 0],
    ],
    keystoneTitle: 'Hemorrhagic Pact',
    keystoneId: 'hemorrhagic_pact',
    keystoneRule:
      'KEYSTONE: Disables all direct Healing. Converts 40% of Bleed & True Damage dealt into uncapped Blood-Ward, plus +25% Bleed/True Damage.',
    keystonePct: { bleedTruePct: 25, atkPct: 8 },
    signatureHoroscopeId: 'horoscope_scorpio_antares',
  },

  // ── SUMMON DOMAIN (Right Arch, x: 1226..1758) ───────────────────────────
  {
    signId: 'sagittarius',
    domainId: 'summon',
    labelX: 1368,
    labelY: 458,
    coords: [
      [1260, 344], // 0 Alnasl
      [1352, 272], // 1 Kaus Borealis
      [1374, 346], // 2 Kaus Media
      [1464, 316], // 3 Nunki
      [1318, 424], // 4 Kaus Australis (Apex Keystone)
    ],
    baseFlatOverrides: [
      { atk: 3, spd: 2 },
      { spd: 3 },
      { atk: 3, mag: 3 },
      { res: 3, hp: 14 },
      { spd: 6, atk: 12, mag: 8 },
    ],
    basePctOverrides: [{ armorPiercePct: 2 }, { critAdd: 1.5 }, undefined, { summonPowerPct: 4 }, undefined],
    extraStars: [
      {
        id: 'sagittarius_ascella',
        name: 'Ascella',
        designation: 'Zeta Sagittarii',
        x: 1424,
        y: 382,
        flatStats: { spd: 2, hp: 16 },
        lore: 'Lower bow string anchor steadying rapid volleys.',
      },
      {
        id: 'sagittarius_polis',
        name: 'Polis',
        designation: 'Mu Sagittarii',
        x: 1288,
        y: 288,
        flatStats: { atk: 3 },
        pctStats: { armorPiercePct: 2 },
        lore: 'Upper arrowhead star aimed cleanly across the rift.',
      },
      {
        id: 'sagittarius_tau',
        name: 'Tau Sagittarii',
        designation: 'Tau Sagittarii',
        x: 1472,
        y: 266,
        flatStats: { mag: 3, res: 2 },
        pctStats: { critMultPct: 4 },
        lore: 'Handle crest lending arcane edge to astral shafts.',
      },
      {
        id: 'sagittarius_albaldah',
        name: 'Albaldah',
        designation: 'Pi Sagittarii',
        x: 1408,
        y: 288,
        flatStats: { spd: 2, res: 2 },
        lore: 'Bowstring crown uniting Borealis and Nunki.',
      },
      {
        id: 'sagittarius_starfall_quiver_star',
        name: 'Starfall Nock',
        designation: 'Major Astral Junction · Sagittarius',
        x: 1326,
        y: 356,
        isMajor: true,
        flatStats: { atk: 7, spd: 5 },
        pctStats: { armorPiercePct: 8, critAdd: 4 },
        majorBlessingId: 'sagittarius_starfall_quiver',
        majorTraitTitle: 'Starfall Nock',
        majorTraitRule:
          'MAJOR BLESSING: +8% Armor Pierce, +4% Crit. Basic Attacks loose a follow-up Astral Arrow dealing +25% hybrid damage.',
        lore: 'Drawn bow heart that fires phantom star-arrows alongside every basic attack.',
      },
    ],
    customEdges: [
      [0, 6],
      [6, 1],
      [0, 9],
      [0, 4],
      [1, 8],
      [8, 3],
      [3, 7],
      [1, 2],
      [2, 9],
      [9, 4],
      [2, 3],
      [2, 5],
      [5, 4],
    ],
    keystoneTitle: 'Starbow Precision',
    keystoneId: 'starbow_precision',
    keystoneRule:
      'KEYSTONE: +8% Speed, +10% Armor Pierce, and +15% Damage / +8% Crit while at 50%+ Resource.',
    keystonePct: { spdPct: 8, armorPiercePct: 10 },
    signatureHoroscopeId: 'horoscope_sagittarius_expedition',
  },
  {
    signId: 'capricorn',
    domainId: 'summon',
    labelX: 1622,
    labelY: 494,
    coords: [
      [1520, 386], // 0 Algedi
      [1598, 382], // 1 Dabih
      [1656, 456], // 2 Nashira
      [1574, 434], // 3 Omega
      [1724, 344], // 4 Deneb Algedi (Apex Keystone)
    ],
    baseFlatOverrides: [
      { hp: 18 },
      { atk: 3, def: 2 },
      { hp: 20, ward: 14 },
      { def: 3, hp: 14 },
      { hp: 50, def: 10 },
    ],
    basePctOverrides: [
      { summonPowerPct: 5 },
      { summonSpdPct: 4 },
      { summonPowerPct: 5 },
      undefined,
      undefined,
    ],
    extraStars: [
      {
        id: 'capricorn_alshat',
        name: 'Alshat',
        designation: 'Nu Capricorni',
        x: 1554,
        y: 332,
        flatStats: { hp: 16 },
        pctStats: { summonCritAdd: 2 },
        lore: 'Horn crest star honing pack instincts.',
      },
      {
        id: 'capricorn_marakk',
        name: 'Marakk',
        designation: 'Psi Capricorni',
        x: 1528,
        y: 446,
        flatStats: { def: 3, res: 2 },
        pctStats: { summonPowerPct: 4 },
        lore: 'Lower hull star rallying spectral companions.',
      },
      {
        id: 'capricorn_yen',
        name: 'Yen',
        designation: 'Zeta Capricorni',
        x: 1704,
        y: 406,
        flatStats: { hp: 18, spd: 2 },
        pctStats: { summonSpdPct: 3 },
        lore: 'Sea-goat tail fin quickening pack cadence.',
      },
      {
        id: 'capricorn_dorado',
        name: 'Baten Spur',
        designation: 'Theta Capricorni',
        x: 1666,
        y: 312,
        flatStats: { atk: 3, res: 2 },
        pctStats: { summonPowerPct: 5 },
        lore: 'High ridge beacon strengthening the swarm vanguard.',
      },
      {
        id: 'capricorn_pack_frenzy_star',
        name: 'Horn of the Pack',
        designation: 'Major Astral Junction · Capricorn',
        x: 1644,
        y: 386,
        isMajor: true,
        flatStats: { hp: 40, spd: 4 },
        pctStats: { summonPowerPct: 18, summonSpdPct: 10 },
        majorBlessingId: 'capricorn_pack_frenzy',
        majorTraitTitle: 'Horn of the Pack',
        majorTraitRule:
          'MAJOR BLESSING: +18% Summon DMG, +10% Summon SPD. Each Summon attack rallies the Hero for +3% ATK/MAG & +2% Crit (stacks up to 5×).',
        lore: 'Commanding celestial horn that links your companions’ fury directly to your own.',
      },
    ],
    customEdges: [
      [0, 5],
      [5, 1],
      [0, 1],
      [0, 3],
      [3, 6],
      [3, 2],
      [2, 7],
      [7, 4],
      [1, 9],
      [9, 2],
      [5, 8],
      [8, 4],
      [9, 4],
    ],
    keystoneTitle: 'Avatar of the Swarm',
    keystoneId: 'avatar_of_the_swarm',
    keystoneRule:
      'KEYSTONE: -50% Direct Player Damage. Grants +120% Damage & +50% Speed (bonus extra strike!) to all Summons, Spirit Pets & Shadow Decoys.',
    keystonePct: { summonPowerPct: 120, summonSpdPct: 50 },
    signatureHoroscopeId: 'horoscope_capricorn_pack',
  },
  {
    signId: 'aquarius',
    domainId: 'summon',
    labelX: 1368,
    labelY: 688,
    coords: [
      [1256, 566], // 0 Albali
      [1318, 520], // 1 Sadachbia
      [1276, 646], // 2 Skat
      [1474, 578], // 3 Sadalsuud
      [1394, 514], // 4 Sadalmelik (Apex Keystone)
    ],
    baseFlatOverrides: [
      { mag: 4 },
      { mag: 3, ward: 14 },
      { spd: 3, ward: 12 },
      { mag: 3, res: 3 },
      { mag: 16, ward: 42 },
    ],
    basePctOverrides: [{ manaPct: 3 }, undefined, { critMultPct: 5 }, { manaPct: 2.5 }, undefined],
    extraStars: [
      {
        id: 'aquarius_situla',
        name: 'Situla',
        designation: 'Kappa Aquarii',
        x: 1432,
        y: 626,
        flatStats: { ward: 16, mag: 2 },
        lore: 'Urn spout star channeling Horizon Summon essence upward.',
      },
      {
        id: 'aquarius_anchaa',
        name: 'Ancha',
        designation: 'Theta Aquarii',
        x: 1384,
        y: 598,
        flatStats: { mag: 3 },
        pctStats: { manaPct: 3 },
        lore: 'Hip star swirling with deep arcane reservoirs.',
      },
      {
        id: 'aquarius_hydor',
        name: 'Hydor',
        designation: 'Lambda Aquarii',
        x: 1336,
        y: 636,
        flatStats: { spd: 2, res: 2 },
        pctStats: { elementalPct: 2.5 },
        lore: 'Lower cascade star cooling tempestuous Mana currents.',
      },
      {
        id: 'aquarius_fomal_spur',
        name: 'Fomal Spur',
        designation: 'Alpha-II Aquarii',
        x: 1446,
        y: 530,
        flatStats: { ward: 18, mag: 3 },
        lore: 'Starlight lip pouring excess Mana into high-altitude shields.',
      },
      {
        id: 'aquarius_tidal_conduit_star',
        name: 'Flowing Conduit',
        designation: 'Major Astral Junction · Aquarius',
        x: 1344,
        y: 564,
        isMajor: true,
        flatStats: { mag: 10, ward: 26 },
        pctStats: { magPct: 10, manaPct: 12 },
        majorBlessingId: 'aquarius_tidal_conduit',
        majorTraitTitle: 'Flowing Conduit',
        majorTraitRule:
          'MAJOR BLESSING: +10% MAG, +12% Max Resource. Converts 12% of Max Resource into bonus Flat MAG & +8% Elemental Damage.',
        lore: 'Overflowing celestial amphora that turns deep Mana & resource pools directly into spell power.',
      },
    ],
    customEdges: [
      [3, 5],
      [5, 7],
      [7, 2],
      [2, 0],
      [0, 1],
      [1, 9],
      [5, 6],
      [6, 9],
      [9, 4],
      [3, 8],
      [8, 4],
    ],
    keystoneTitle: 'Glass Astral Cannon',
    keystoneId: 'glass_astral_cannon',
    keystoneRule:
      'KEYSTONE: +45% Total Damage & +30% Crit Multiplier. Caps Max HP at 1 and converts 35% of sacrificed HP into Max Ward.',
    keystonePct: { critMultPct: 30, wardPct: 25, magPct: 12 },
    signatureHoroscopeId: 'horoscope_aquarius_tempest',
  },
  {
    signId: 'pisces',
    domainId: 'summon',
    labelX: 1630,
    labelY: 696,
    coords: [
      [1584, 540], // 0 Fumalsamakah
      [1546, 598], // 1 Torcular
      [1510, 668], // 2 Alrescha
      [1624, 650], // 3 Kullat Nunu
      [1724, 646], // 4 Alpherg (Apex Keystone)
    ],
    baseFlatOverrides: [
      { res: 3, ward: 14 },
      { hp: 16, res: 2 },
      { ward: 18, hp: 14 },
      { res: 3, spd: 2 },
      { ward: 42, res: 10, hp: 36 },
    ],
    basePctOverrides: [{ summonPowerPct: 4 }, undefined, { wardPct: 2.5 }, { summonCritAdd: 2 }, undefined],
    extraStars: [
      {
        id: 'pisces_revati',
        name: 'Revati',
        designation: 'Zeta Piscium',
        x: 1574,
        y: 668,
        flatStats: { ward: 16 },
        pctStats: { summonPowerPct: 4 },
        lore: 'Lower cord star guiding spirit wards safely back to the summoner.',
      },
      {
        id: 'pisces_circlet_w',
        name: 'Western Circlet',
        designation: 'Theta Piscium',
        x: 1634,
        y: 558,
        flatStats: { res: 3, hp: 14 },
        lore: 'Looping ribbon star above the twin fishes.',
      },
      {
        id: 'pisces_circlet_e',
        name: 'Eastern Circlet',
        designation: 'Iota Piscium',
        x: 1692,
        y: 582,
        flatStats: { ward: 16, spd: 2 },
        pctStats: { wardRegenPct: 2 },
        lore: 'Starlight clasp closing the outer Pisces loop.',
      },
      {
        id: 'pisces_kullat_south',
        name: 'Cord Jewel',
        designation: 'Omicron Piscium',
        x: 1676,
        y: 670,
        flatStats: { hp: 18, res: 2 },
        lore: 'Deep southern ribbon anchor feeding Alpherg.',
      },
      {
        id: 'pisces_veil_resonance_star',
        name: 'Veil-Tide Echo',
        designation: 'Major Astral Junction · Pisces',
        x: 1608,
        y: 604,
        isMajor: true,
        flatStats: { ward: 32, res: 6 },
        pctStats: { summonPowerPct: 14, summonCritAdd: 8 },
        majorBlessingId: 'pisces_veil_resonance',
        majorTraitTitle: 'Veil-Tide Echo',
        majorTraitRule:
          'MAJOR BLESSING: +14% Summon DMG, +8% Summon Crit. Whenever an active Summon or Decoy strikes or absorbs a hit, restore 4% Max Ward.',
        lore: 'Symbiotic ribbon knot that weaves every companion skirmish into protective astral veil.',
      },
    ],
    customEdges: [
      [2, 1],
      [1, 0],
      [2, 5],
      [5, 3],
      [1, 9],
      [0, 9],
      [9, 3],
      [9, 6],
      [6, 7],
      [7, 4],
      [3, 8],
      [8, 4],
    ],
    keystoneTitle: 'Astral Dreamtide',
    keystoneId: 'astral_dreamtide',
    keystoneRule:
      'KEYSTONE: +22% Summon Power, +12% Summon SPD & Crit, +10% Max Ward, and each Summon attack restores 4% Max Ward to the Hero.',
    keystonePct: { summonPowerPct: 22, summonSpdPct: 12, summonCritAdd: 12, wardPct: 10 },
    signatureHoroscopeId: 'horoscope_pisces_dreamtide',
  },
];

// Build unified node definitions + constellation layouts
const originNodes: AstralLoomNodeDef[] = LOOM_SKY_DOMAINS.map((dom) => ({
  id: dom.originNodeId,
  kind: 'origin',
  nodeTier: 'origin',
  tierTag: '[Origin Anchor] Celestial Root',
  isMajorStar: true,
  domainId: dom.id,
  signId: null,
  name: `${dom.name} Origin Anchor`,
  subtitle: `Horizon Anchor · ${dom.subtitle}`,
  x: dom.originX,
  y: dom.originY,
  pointCost: 1, // Free (0 cost) for hero's native class domain; 1 pt if bridging across horizon
  accentHex: dom.accentHex,
  flatStats:
    dom.id === 'physical'
      ? { atk: 6, hp: 20 }
      : dom.id === 'magic'
        ? { mag: 6, res: 2 }
        : { hp: 25, def: 4 },
  pctStats:
    dom.id === 'physical'
      ? { atkPct: 4 }
      : dom.id === 'magic'
        ? { magPct: 4 }
        : { summonPowerPct: 8 },
  lore:
    dom.id === 'physical'
      ? 'Standing-stone horizon anchor of the Physical Sky. Automatically attuned for Warrior, Rogue, Monk, and Sword-Dancer.'
      : dom.id === 'magic'
        ? 'Observatory horizon anchor of the Magic Sky. Automatically attuned for Omnimancer, Exorcist, and Blood Mage.'
        : 'Monolith horizon anchor of the Summon Sky. Automatically attuned for Warden and Shadowmancer.',
}));

/**
 * Mutually exclusive specialization fork stars branching off each Horizon Origin.
 * Players may attune only one star per exclusiveGroupId pair, trading a minor stat
 * for build-defining potency.
 */
const FORK_NODES: AstralLoomNodeDef[] = [
  {
    id: 'fork_phys_bloodied_edge',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'physical',
    signId: null,
    name: 'Bloodied Edge',
    subtitle: 'Physical Fork · Reckless Stance',
    x: scaleLoomX(262),
    y: scaleLoomY(688),
    pointCost: 1,
    accentHex: '#F97316',
    flatStats: { atk: 12 },
    pctStats: { bleedTruePct: 14, critAdd: 6, defPct: -8 },
    exclusiveGroupId: 'fork_phys_stance',
    exclusiveGroupLabel: 'Physical Doctrine Fork',
    majorTraitTitle: 'Reckless Edge Doctrine',
    majorTraitRule: 'Grants +14% Bleed/True DMG and +6% Crit Chance at the cost of -8% DEF.',
    tradeoffNote: 'Trades -8% DEF for +14% Bleed/True DMG & +6% Crit.',
    lore: 'Sharpens every strike along the crimson ecliptic at the cost of exposed armor.',
  },
  {
    id: 'fork_phys_towering_guard',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'physical',
    signId: null,
    name: 'Towering Guard',
    subtitle: 'Physical Fork · Bulwark Stance',
    x: scaleLoomX(356),
    y: scaleLoomY(688),
    pointCost: 1,
    accentHex: '#F97316',
    flatStats: { def: 14 },
    pctStats: { defPct: 16, parryBlockAdd: 6, spdPct: -6 },
    exclusiveGroupId: 'fork_phys_stance',
    exclusiveGroupLabel: 'Physical Doctrine Fork',
    majorTraitTitle: 'Bulwark Stance Doctrine',
    majorTraitRule: 'Grants +16% DEF and +6% Parry/Block at the cost of -6% SPD.',
    tradeoffNote: 'Trades -6% SPD for +16% DEF & +6% Parry/Block.',
    lore: 'Anchors your stance like basalt bedrock, turning heavy blows aside.',
  },
  {
    id: 'fork_magic_rift_surge',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'magic',
    signId: null,
    name: 'Rift Surge',
    subtitle: 'Magic Fork · Glass Arcana',
    x: scaleLoomX(844),
    y: scaleLoomY(694),
    pointCost: 1,
    accentHex: '#38BDF8',
    flatStats: { mag: 12 },
    pctStats: { elementalPct: 14, armorPiercePct: 8, wardPct: -10 },
    exclusiveGroupId: 'fork_magic_channel',
    exclusiveGroupLabel: 'Arcane Channel Fork',
    majorTraitTitle: 'Glass Arcana Doctrine',
    majorTraitRule: 'Grants +14% Elemental DMG and +8% Armor Pierce at the cost of -10% Max Ward.',
    tradeoffNote: 'Trades -10% Max Ward for +14% Elemental DMG & +8% Pierce.',
    lore: 'Thins your outer Ward to supercharge elemental bolts and spell penetration.',
  },
  {
    id: 'fork_magic_sanctum_conduit',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'magic',
    signId: null,
    name: 'Sanctum Conduit',
    subtitle: 'Magic Fork · Aegis Rite',
    x: scaleLoomX(956),
    y: scaleLoomY(694),
    pointCost: 1,
    accentHex: '#38BDF8',
    flatStats: { res: 6 },
    pctStats: { wardPct: 18, wardRegenPct: 8, critAdd: -6 },
    exclusiveGroupId: 'fork_magic_channel',
    exclusiveGroupLabel: 'Arcane Channel Fork',
    majorTraitTitle: 'Aegis Rite Doctrine',
    majorTraitRule: 'Grants +18% Max Ward and +8% Ward Regen at the cost of -6% Crit Chance.',
    tradeoffNote: 'Trades -6% Crit for +18% Max Ward & +8% Ward Regen.',
    lore: 'Channels excess spellweave into self-mending starlight barriers.',
  },
  {
    id: 'fork_summon_horde_tide',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'summon',
    signId: null,
    name: 'Horde Tide',
    subtitle: 'Summon Fork · Pack Frenzy',
    x: scaleLoomX(1434),
    y: scaleLoomY(702),
    pointCost: 1,
    accentHex: '#34D399',
    flatStats: { spd: 6 },
    pctStats: { summonPowerPct: 24, summonSpdPct: 12, hpPct: -10 },
    exclusiveGroupId: 'fork_summon_pact',
    exclusiveGroupLabel: 'Summoner Pact Fork',
    majorTraitTitle: 'Pack Frenzy Doctrine',
    majorTraitRule: 'Grants +24% Summon DMG and +12% Summon SPD at the cost of -10% Max HP.',
    tradeoffNote: 'Trades -10% Max HP for +24% Summon DMG & +12% Summon SPD.',
    lore: 'Pours your own vitality into feral spirits and relentless pack volleys.',
  },
  {
    id: 'fork_summon_soul_bastion',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Constellation Star] Doctrine Fork',
    isMajorStar: true,
    domainId: 'summon',
    signId: null,
    name: 'Soul Bastion',
    subtitle: 'Summon Fork · Tethered Warden',
    x: scaleLoomX(1550),
    y: scaleLoomY(702),
    pointCost: 1,
    accentHex: '#34D399',
    flatStats: { hp: 60, def: 10 },
    pctStats: { hpPct: 12, defPct: 10, statusResistAdd: 8, summonPowerPct: -10 },
    exclusiveGroupId: 'fork_summon_pact',
    exclusiveGroupLabel: 'Summoner Pact Fork',
    majorTraitTitle: 'Tethered Warden Doctrine',
    majorTraitRule: 'Grants +12% Max HP, +10% DEF, and +8% Status Resist at the cost of -10% Summon DMG.',
    tradeoffNote: 'Trades -10% Summon DMG for +12% Max HP, +10% DEF & +8% Resist.',
    lore: 'Draws spectral reinforcement inward to fortify your own mortal frame.',
  },
];

/**
 * 3 Cross-Domain Celestial Nexus Major Stars suspended between the upper sky arches,
 * linking hybrid builds across Physical, Magic, and Summon domains.
 */
const NEXUS_NODES: AstralLoomNodeDef[] = [
  {
    id: 'nexus_twilight_vanguard',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Celestial Nexus] Cross-Arch Star',
    isMajorStar: true,
    domainId: 'physical',
    signId: null,
    name: 'Twilight Vanguard Nexus',
    subtitle: 'Physical ↔ Magic Arch Bridge',
    x: 800,
    y: 332,
    pointCost: 2,
    accentHex: '#FBBF24',
    flatStats: { atk: 12, mag: 12, spd: 4 },
    pctStats: { critAdd: 4, elementalPct: 6 },
    majorTraitTitle: 'Twilight Vanguard',
    majorTraitRule: 'Bridges Physical & Magic arches: +12 ATK, +12 MAG, +4% Crit, +6% Elemental DMG.',
    lore: 'A blazing bridge-star suspended between the Lion’s Mane and the Bull’s Crown.',
  },
  {
    id: 'nexus_astral_choir',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Celestial Nexus] Cross-Arch Star',
    isMajorStar: true,
    domainId: 'summon',
    signId: null,
    name: 'Astral Choir Nexus',
    subtitle: 'Magic ↔ Summon Arch Bridge',
    x: 1600,
    y: 332,
    pointCost: 2,
    accentHex: '#A78BFA',
    flatStats: { mag: 10, ward: 32, res: 6 },
    pctStats: { summonPowerPct: 12, statusResistAdd: 6 },
    majorTraitTitle: 'Astral Choir',
    majorTraitRule: 'Bridges Magic & Summon arches: +10 MAG, +32 Ward, +12% Summon DMG, +6% Status Resist.',
    lore: 'Harmonizes crystalline wards with spectral packs across the eastern sky cleft.',
  },
  {
    id: 'nexus_zenith_crown',
    kind: 'major_star',
    nodeTier: 'major',
    tierTag: '[Major Celestial Nexus] Zenith Crown',
    isMajorStar: true,
    domainId: 'magic',
    signId: null,
    name: 'Crown of the Zenith',
    subtitle: 'Apex Celestial Observatory Star',
    x: 1200,
    y: 196,
    pointCost: 2,
    accentHex: '#FDE68A',
    flatStats: { hp: 40, atk: 12, mag: 12, spd: 6 },
    pctStats: { critMultPct: 10, armorPiercePct: 6 },
    majorTraitTitle: 'Zenith Sovereign',
    majorTraitRule: 'High polar nexus uniting all three arches: +40 HP, +12 ATK/MAG, +6 SPD, +10% Crit Mult, +6% Pierce.',
    lore: 'Polar meridian star crowning the entire Pangaea Celestial Star Map.',
  },
];

interface ExpansionOrbitalStarSpec {
  id: string;
  name: string;
  designation: string;
  x: number;
  y: number;
  flatStats: Partial<ZodiacFlatStats> & { ward?: number };
  pctStats?: ConstellationStatPayload;
  lore: string;
  connectIndices: [number, number];
}

/**
 * +4 orbital stars per constellation (+48 nodes) positioned in 2400x1200 dome coordinates
 * so every sign expands from 10 to 14 stars while preserving existing sign geometry.
 */
const EXPANSION_STARS_BY_SIGN: Record<ZodiacSignId, ExpansionOrbitalStarSpec[]> = {
  aries: [
    {
      id: 'aries_celestial_horn',
      name: 'Celestial Horn',
      designation: 'Rho Arietis',
      x: 124,
      y: 296,
      flatStats: { atk: 4, spd: 2 },
      pctStats: { critAdd: 1 },
      lore: 'Upper horn flare sharpening early ambush strikes.',
      connectIndices: [2, 6],
    },
    {
      id: 'aries_vanguard_spire',
      name: 'Vanguard Spire',
      designation: 'Tau Arietis',
      x: 322,
      y: 292,
      flatStats: { atk: 5 },
      pctStats: { critMultPct: 4 },
      lore: 'Northern ridge ember feeding Hamal’s charge.',
      connectIndices: [6, 4],
    },
    {
      id: 'aries_vernal_tail',
      name: 'Vernal Tail',
      designation: 'Kappa Arietis',
      x: 72,
      y: 536,
      flatStats: { hp: 20, atk: 3 },
      lore: 'Low western anchor rooting vanguard footing.',
      connectIndices: [0, 8],
    },
    {
      id: 'aries_crimson_halo',
      name: 'Crimson Halo',
      designation: 'Sigma Arietis',
      x: 416,
      y: 366,
      flatStats: { spd: 3, def: 3 },
      pctStats: { atkPct: 2 },
      lore: 'Eastern flank spark bridging toward the Bull’s brow.',
      connectIndices: [4, 7],
    },
  ],
  taurus: [
    {
      id: 'taurus_electra',
      name: 'Electra',
      designation: '17 Tauri',
      x: 650,
      y: 394,
      flatStats: { def: 4, res: 3 },
      pctStats: { defPct: 2 },
      lore: 'Pleiades sentinel bracing the Bull’s high crest.',
      connectIndices: [5, 7],
    },
    {
      id: 'taurus_taygeta',
      name: 'Taygeta',
      designation: '19 Tauri',
      x: 758,
      y: 434,
      flatStats: { hp: 22, def: 3 },
      lore: 'Azure cluster point facing the Magic borderland.',
      connectIndices: [7, 4],
    },
    {
      id: 'taurus_celano',
      name: 'Celaeno',
      designation: '16 Tauri',
      x: 782,
      y: 520,
      flatStats: { ward: 18, def: 3 },
      pctStats: { parryBlockAdd: 1.5 },
      lore: 'Shielded Pleiad fortifying guard stances.',
      connectIndices: [7, 2],
    },
    {
      id: 'taurus_hyades_ridge',
      name: 'Hyades Ridge',
      designation: 'Delta Tauri',
      x: 420,
      y: 596,
      flatStats: { hp: 24, def: 4 },
      lore: 'Basalt shoulder anchor below Prima Hyadum.',
      connectIndices: [0, 1],
    },
  ],
  gemini: [
    {
      id: 'gemini_alzirr',
      name: 'Alzirr',
      designation: 'Xi Geminorum',
      x: 384,
      y: 862,
      flatStats: { spd: 3, atk: 3 },
      lore: 'Trailing twin heel quickening follow-up turns.',
      connectIndices: [0, 2],
    },
    {
      id: 'gemini_jishui',
      name: 'Jishui',
      designation: 'Omicron Geminorum',
      x: 280,
      y: 628,
      flatStats: { mag: 4, spd: 2 },
      pctStats: { manaPct: 2.5 },
      lore: 'High twin halo fueling rapid spell cadence.',
      connectIndices: [3, 8],
    },
    {
      id: 'gemini_kappagem',
      name: 'Kappa Geminorum',
      designation: '77 Geminorum',
      x: 76,
      y: 756,
      flatStats: { atk: 4 },
      pctStats: { critAdd: 1.5 },
      lore: 'Outer twin blade sharpening precision strikes.',
      connectIndices: [4, 7],
    },
    {
      id: 'gemini_twin_halo',
      name: 'Twin Horizon Spur',
      designation: 'Rho Geminorum',
      x: 116,
      y: 858,
      flatStats: { hp: 18, spd: 3 },
      pctStats: { spdPct: 2 },
      lore: 'Western windward star racing across the dusk ridge.',
      connectIndices: [1, 7],
    },
  ],
  cancer: [
    {
      id: 'cancer_tarf_west',
      name: 'Tarf Shore',
      designation: 'Beta-II Cancri',
      x: 470,
      y: 776,
      flatStats: { def: 4, ward: 14 },
      lore: 'Western shell rim catching stray blows.',
      connectIndices: [0, 7],
    },
    {
      id: 'cancer_asellus_crest',
      name: 'Asellus Crest',
      designation: 'Gamma-II Cancri',
      x: 542,
      y: 656,
      flatStats: { res: 4, hp: 16 },
      pctStats: { wardRegenPct: 1.5 },
      lore: 'Northern tide crest sustaining lingering wards.',
      connectIndices: [7, 4],
    },
    {
      id: 'cancer_praesepe_core',
      name: 'Praesepe Core',
      designation: 'Epsilon Cancri',
      x: 676,
      y: 672,
      flatStats: { ward: 18, res: 3 },
      pctStats: { summonPowerPct: 4 },
      lore: 'Luminous heart of the Beehive Cluster.',
      connectIndices: [4, 8],
    },
    {
      id: 'cancer_carapace_edge',
      name: 'Carapace Edge',
      designation: 'Nu Cancri',
      x: 748,
      y: 842,
      flatStats: { hp: 20, def: 3 },
      pctStats: { wardPct: 2 },
      lore: 'Eastern shell brace looking toward Virgo’s stars.',
      connectIndices: [3, 6],
    },
  ],
  leo: [
    {
      id: 'leo_alterf',
      name: 'Alterf',
      designation: 'Lambda Leonis',
      x: 1162,
      y: 286,
      flatStats: { mag: 4, atk: 4 },
      pctStats: { critMultPct: 4 },
      lore: 'Fierce gaze of the Lion crowning the sickle.',
      connectIndices: [0, 5],
    },
    {
      id: 'leo_dhafera_crown',
      name: 'Mane Crest',
      designation: 'Eta Leonis',
      x: 986,
      y: 326,
      flatStats: { mag: 4, res: 2 },
      pctStats: { elementalPct: 2.5 },
      lore: 'Radiant mane jewel bridging toward the zenith.',
      connectIndices: [2, 5],
    },
    {
      id: 'leo_al_jabhah',
      name: 'Al Jabhah',
      designation: 'Eta-II Leonis',
      x: 1198,
      y: 468,
      flatStats: { atk: 4, spd: 2 },
      pctStats: { atkPct: 2 },
      lore: 'Golden breast star anchoring sovereign strikes.',
      connectIndices: [7, 4],
    },
    {
      id: 'leo_tail_spark',
      name: 'Tail Flare',
      designation: 'Beta-II Leonis',
      x: 838,
      y: 490,
      flatStats: { spd: 3, mag: 3 },
      pctStats: { critAdd: 1.5 },
      lore: 'Swishing tail ember poised near the Physical arch.',
      connectIndices: [1, 3],
    },
  ],
  libra: [
    {
      id: 'libra_crown_north',
      name: 'North Fulcrum',
      designation: 'Nu Librae',
      x: 1400,
      y: 322,
      flatStats: { res: 4, ward: 16 },
      pctStats: { statusResistAdd: 2 },
      lore: 'High equilibrium spire above Zubeneschamali.',
      connectIndices: [3, 6],
    },
    {
      id: 'libra_east_pan',
      name: 'East Scale Pan',
      designation: 'Sigma Librae',
      x: 1558,
      y: 536,
      flatStats: { mag: 4, def: 3 },
      pctStats: { wardRegenPct: 2 },
      lore: 'Eastern balance dish steadying cross-arch flow.',
      connectIndices: [2, 7],
    },
    {
      id: 'libra_west_scale',
      name: 'West Scale Pan',
      designation: 'Delta Librae',
      x: 1242,
      y: 444,
      flatStats: { ward: 18, res: 3 },
      pctStats: { wardPct: 2.5 },
      lore: 'Eclipsing jewel guarding the western beam.',
      connectIndices: [4, 8],
    },
    {
      id: 'libra_scepter_base',
      name: 'Fulcrum Plinth',
      designation: 'Upsilon Librae',
      x: 1372,
      y: 676,
      flatStats: { hp: 18, def: 3 },
      lore: 'Gilded pedestal below Brachium.',
      connectIndices: [0, 1],
    },
  ],
  virgo: [
    {
      id: 'virgo_khambaliya',
      name: 'Khambaliya',
      designation: 'Lambda Virginis',
      x: 1166,
      y: 826,
      flatStats: { mag: 4, ward: 14 },
      pctStats: { armorPiercePct: 2.5 },
      lore: 'Foot star focusing arcane piercing rays.',
      connectIndices: [3, 6],
    },
    {
      id: 'virgo_rijl_al_awwa',
      name: 'Rijl al Awwa',
      designation: 'Mu-II Virginis',
      x: 820,
      y: 738,
      flatStats: { res: 4, mag: 3 },
      pctStats: { elementalPct: 2 },
      lore: 'Western robe edge channeling pure resistance.',
      connectIndices: [0, 7],
    },
    {
      id: 'virgo_spica_crown',
      name: 'Wheat Sheaf',
      designation: 'Psi Virginis',
      x: 1096,
      y: 626,
      flatStats: { mag: 5 },
      pctStats: { manaPct: 3 },
      lore: 'Luminous sheaf feeding Spica’s apex resonance.',
      connectIndices: [2, 4],
    },
    {
      id: 'virgo_porrima_bloom',
      name: 'Porrima Bloom',
      designation: 'Chi Virginis',
      x: 944,
      y: 736,
      flatStats: { ward: 18, res: 2 },
      lore: 'Twin blossom threading protective starlight.',
      connectIndices: [1, 7],
    },
  ],
  scorpio: [
    {
      id: 'scorpio_fang',
      name: 'Dschubba Fang',
      designation: 'Pi Scorpii',
      x: 1558,
      y: 762,
      flatStats: { atk: 4, mag: 3 },
      pctStats: { armorPiercePct: 2.5 },
      lore: 'Outer pincer barb rending heavy mail.',
      connectIndices: [0, 5],
    },
    {
      id: 'scorpio_girtab',
      name: 'Girtab',
      designation: 'Kappa Scorpii',
      x: 1240,
      y: 916,
      flatStats: { atk: 4, spd: 2 },
      pctStats: { bleedTruePct: 3 },
      lore: 'Curved stinger spur brimming with crimson toxin.',
      connectIndices: [2, 3],
    },
    {
      id: 'scorpio_larawag',
      name: 'Larawag',
      designation: 'Epsilon-II Scorpii',
      x: 1454,
      y: 864,
      flatStats: { hp: 20, atk: 3 },
      pctStats: { critMultPct: 4 },
      lore: 'Lower spine node driving relentless hemorrhage.',
      connectIndices: [5, 8],
    },
    {
      id: 'scorpio_paikauhale',
      name: 'Paikauhale',
      designation: 'Tau Scorpii',
      x: 1318,
      y: 706,
      flatStats: { mag: 4, spd: 2 },
      pctStats: { critAdd: 1.5 },
      lore: 'Fierce companion star beside Antares’ brow.',
      connectIndices: [7, 9],
    },
  ],
  sagittarius: [
    {
      id: 'sagittarius_arkab',
      name: 'Arkab Prior',
      designation: 'Beta Sagittarii',
      x: 1666,
      y: 534,
      flatStats: { spd: 3, atk: 3 },
      pctStats: { armorPiercePct: 2 },
      lore: 'Archer’s heel bracing long-range volleys.',
      connectIndices: [0, 4],
    },
    {
      id: 'sagittarius_namalsadirah',
      name: 'Alnamal',
      designation: 'Phi Sagittarii',
      x: 1846,
      y: 304,
      flatStats: { atk: 4, mag: 3 },
      pctStats: { critAdd: 1.5 },
      lore: 'Upper bow crown aimed toward the zenith.',
      connectIndices: [1, 8],
    },
    {
      id: 'sagittarius_terebellum',
      name: 'Terebellum',
      designation: 'Omega Sagittarii',
      x: 1976,
      y: 504,
      flatStats: { res: 3, hp: 16 },
      pctStats: { summonPowerPct: 4 },
      lore: 'Fourfold eastern jewel empowering spirit shots.',
      connectIndices: [3, 5],
    },
    {
      id: 'sagittarius_kaus_apex',
      name: 'Bowstring Knot',
      designation: 'Gamma-II Sagittarii',
      x: 1836,
      y: 558,
      flatStats: { spd: 3, ward: 14 },
      lore: 'Taut astral cord tying the lower bow together.',
      connectIndices: [4, 5],
    },
  ],
  capricorn: [
    {
      id: 'capricorn_secunda',
      name: 'Secunda Giedi',
      designation: 'Alpha-II Capricorni',
      x: 2018,
      y: 396,
      flatStats: { hp: 20 },
      pctStats: { summonCritAdd: 2.5 },
      lore: 'Double horn tip rallying spectral fangs.',
      connectIndices: [0, 5],
    },
    {
      id: 'capricorn_dorsum',
      name: 'Dorsum',
      designation: 'Theta-II Capricorni',
      x: 2144,
      y: 412,
      flatStats: { def: 4, atk: 3 },
      pctStats: { summonPowerPct: 5 },
      lore: 'Sea-goat spine reinforcing pack endurance.',
      connectIndices: [5, 8],
    },
    {
      id: 'capricorn_armus',
      name: 'Armus',
      designation: 'Eta Capricorni',
      x: 2120,
      y: 646,
      flatStats: { ward: 18, hp: 14 },
      pctStats: { summonSpdPct: 3 },
      lore: 'Southern flank anchor quickening companion turns.',
      connectIndices: [3, 2],
    },
    {
      id: 'capricorn_tail_fin',
      name: 'Abyssal Fin',
      designation: 'Mu Capricorni',
      x: 2334,
      y: 522,
      flatStats: { spd: 3, res: 3 },
      pctStats: { summonPowerPct: 5 },
      lore: 'Far eastern tail fin swept by astral tides.',
      connectIndices: [4, 7],
    },
  ],
  aquarius: [
    {
      id: 'aquarius_sadalsuud_crown',
      name: 'Urn Rim',
      designation: 'Xi Aquarii',
      x: 1866,
      y: 626,
      flatStats: { mag: 4, ward: 16 },
      pctStats: { manaPct: 3 },
      lore: 'Gilded pitcher lip brimming with starlight.',
      connectIndices: [4, 8],
    },
    {
      id: 'aquarius_kapha',
      name: 'Kapha Wave',
      designation: 'Psi Aquarii',
      x: 1646,
      y: 822,
      flatStats: { spd: 3, mag: 3 },
      pctStats: { elementalPct: 2.5 },
      lore: 'Pouring foam touching the border of Scorpio.',
      connectIndices: [0, 2],
    },
    {
      id: 'aquarius_baham',
      name: 'Baham',
      designation: 'Theta-II Aquarii',
      x: 1708,
      y: 654,
      flatStats: { res: 4, ward: 14 },
      lore: 'Elevated torrent star guiding Arcane flow.',
      connectIndices: [0, 1],
    },
    {
      id: 'aquarius_stream_end',
      name: 'Delta Stream',
      designation: 'Phi Aquarii',
      x: 1856,
      y: 892,
      flatStats: { hp: 18, ward: 18 },
      pctStats: { wardRegenPct: 2 },
      lore: 'Deep southern pool stabilizing mana shields.',
      connectIndices: [5, 7],
    },
  ],
  pisces: [
    {
      id: 'pisces_simmah',
      name: 'Simmah',
      designation: 'Gamma Piscium',
      x: 2050,
      y: 720,
      flatStats: { res: 4, ward: 16 },
      pctStats: { summonPowerPct: 4 },
      lore: 'Western circlet pearl guiding wandering spirits.',
      connectIndices: [0, 1],
    },
    {
      id: 'pisces_circlet_apex',
      name: 'Circlet Crown',
      designation: 'Lambda Piscium',
      x: 2220,
      y: 694,
      flatStats: { ward: 20, res: 3 },
      pctStats: { summonCritAdd: 2.5 },
      lore: 'Topmost ringlet star glowing above the twin cords.',
      connectIndices: [6, 7],
    },
    {
      id: 'pisces_kaff',
      name: 'Kaff al Jidhmah',
      designation: 'Omega Piscium',
      x: 2334,
      y: 806,
      flatStats: { spd: 3, hp: 18 },
      pctStats: { wardPct: 2.5 },
      lore: 'Outer eastern tail clasp beyond Alpherg.',
      connectIndices: [4, 7],
    },
    {
      id: 'pisces_ribbon_foot',
      name: 'Ribbon Knot',
      designation: 'Alpha-II Piscium',
      x: 1998,
      y: 820,
      flatStats: { def: 3, res: 3 },
      pctStats: { summonSpdPct: 3 },
      lore: 'Silken tether knot securing Alrescha.',
      connectIndices: [1, 2],
    },
  ],
};

export const LOOM_CONVERGENCE_SYNERGIES: AstralConvergenceDef[] = [
  {
    id: 'conv_solar_vanguard',
    name: 'Solar Vanguard',
    signs: ['aries', 'leo'],
    accentHex: '#FB923C',
    summary: '+10% ATK · +10% Crit Mult · +5% SPD',
    pctStats: { atkPct: 10, critMultPct: 10, spdPct: 5 },
  },
  {
    id: 'conv_iron_sanctuary',
    name: 'Iron Sanctuary',
    signs: ['taurus', 'cancer'],
    accentHex: '#FBBF24',
    summary: '+12% DEF · +12% Max Ward · +6% Parry/Block',
    pctStats: { defPct: 12, wardPct: 12, parryBlockAdd: 6 },
  },
  {
    id: 'conv_tempest_twin',
    name: 'Tempest Twin-Arc',
    signs: ['gemini', 'aquarius'],
    accentHex: '#38BDF8',
    summary: '+10% Elemental DMG · +10% Max Resource · +8% SPD',
    pctStats: { elementalPct: 10, manaPct: 10, spdPct: 8 },
  },
  {
    id: 'conv_astral_equilibrium',
    name: 'Astral Equilibrium',
    signs: ['virgo', 'libra'],
    accentHex: '#60A5FA',
    summary: '+10% MAG · +8% Ward Regen · +8% Status Resist',
    pctStats: { magPct: 10, wardRegenPct: 8, statusResistAdd: 8 },
  },
  {
    id: 'conv_crimson_eclipse',
    name: 'Crimson Eclipse',
    signs: ['scorpio', 'capricorn'],
    accentHex: '#F472B6',
    summary: '+14% Bleed/True DMG · +16% Summon DMG · +6% Pierce',
    pctStats: { bleedTruePct: 14, summonPowerPct: 16, armorPiercePct: 6 },
  },
  {
    id: 'conv_astral_sovereign',
    name: 'Astral Sovereign',
    signs: ['sagittarius', 'pisces'],
    accentHex: '#34D399',
    summary: '+12% Summon DMG · +8% Armor Pierce · +8% Summon Crit',
    pctStats: { summonPowerPct: 12, armorPiercePct: 8, summonCritAdd: 8 },
  },
];

const constellationNodes: AstralLoomNodeDef[] = [];
export const LOOM_CONSTELLATIONS: AstralLoomConstellationLayout[] = [];
export const LOOM_EDGES: Array<[string, string]> = [
  // Horizon origin thread connecting all 3 domains along Pangaea's ridge
  ['origin_physical', 'origin_magic'],
  ['origin_magic', 'origin_summon'],
];

for (const placement of CONSTELLATION_PLACEMENTS) {
  const branch = ZODIAC_BRANCH_BY_ID[placement.signId];
  const domain = LOOM_DOMAIN_BY_ID[placement.domainId];
  const allSignNodes: AstralLoomNodeDef[] = [];

  // 1. Add the 5 canonical astronomical stars (indices 0..3 = Minor Stars, index 4 = Apex Keystone)
  branch.stars.forEach((star, idx) => {
    const [rawX, rawY] = placement.coords[idx];
    const x = scaleLoomX(rawX);
    const y = scaleLoomY(rawY);
    const isKeystone = star.isCapstone;
    const flatStats = placement.baseFlatOverrides?.[idx] ?? star.stats;
    const pctStats = isKeystone
      ? placement.keystonePct
      : placement.basePctOverrides?.[idx];
    const nodeDef: AstralLoomNodeDef = {
      id: star.id,
      kind: isKeystone ? 'keystone' : 'star',
      nodeTier: isKeystone ? 'major' : 'minor',
      tierTag: isKeystone
        ? '[Major Constellation Star] Apex Keystone'
        : '[Minor Star] Flat Bonus',
      isMajorStar: isKeystone,
      domainId: placement.domainId,
      signId: placement.signId,
      name: isKeystone ? `${star.name} · ${placement.keystoneTitle}` : star.name,
      subtitle: isKeystone
        ? `${branch.glyph} ${branch.name} Apex Keystone · ${star.astronomicalDesignation.replace(' · Capstone', '')}`
        : `${branch.glyph} ${branch.name} · ${star.astronomicalDesignation}`,
      x,
      y,
      pointCost: isKeystone ? 2 : 1,
      accentHex: isKeystone ? '#FCD34D' : domain.accentHex,
      flatStats,
      pctStats,
      keystoneId: isKeystone ? placement.keystoneId : undefined,
      keystoneTitle: isKeystone ? placement.keystoneTitle : undefined,
      keystoneRule: isKeystone ? placement.keystoneRule : undefined,
      majorTraitTitle: isKeystone ? placement.keystoneTitle : undefined,
      majorTraitRule: isKeystone ? placement.keystoneRule : undefined,
      lore: star.lore,
    };
    allSignNodes.push(nodeDef);
    constellationNodes.push(nodeDef);
  });

  // 2. Add the 5 expanded stars (indices 5..8 = Minor Stars, index 9 = Mid-Branch Major Constellation Star)
  let majorBlessingNodeId = branch.stars[branch.stars.length - 1].id;
  for (const extra of placement.extraStars) {
    const isMajor = Boolean(extra.isMajor);
    if (isMajor) majorBlessingNodeId = extra.id;
    const nodeDef: AstralLoomNodeDef = {
      id: extra.id,
      kind: isMajor ? 'major_star' : 'star',
      nodeTier: isMajor ? 'major' : 'minor',
      tierTag: isMajor
        ? '[Major Constellation Star] Unique Blessing'
        : '[Minor Star] Flat Bonus',
      isMajorStar: isMajor,
      domainId: placement.domainId,
      signId: placement.signId,
      name: extra.name,
      subtitle: isMajor
        ? `${branch.glyph} ${branch.name} Major Star · ${extra.designation}`
        : `${branch.glyph} ${branch.name} · ${extra.designation}`,
      x: scaleLoomX(extra.x),
      y: scaleLoomY(extra.y),
      pointCost: isMajor ? 2 : 1,
      accentHex: isMajor ? '#FDE68A' : domain.accentHex,
      flatStats: extra.flatStats,
      pctStats: extra.pctStats,
      majorBlessingId: extra.majorBlessingId,
      majorTraitTitle: extra.majorTraitTitle,
      majorTraitRule: extra.majorTraitRule,
      lore: extra.lore,
    };
    allSignNodes.push(nodeDef);
    constellationNodes.push(nodeDef);
  }

  // 2b. Add the +4 v3 Orbital Expansion Stars (indices 10..13 = Minor Orbital Stars)
  const expansionStars = EXPANSION_STARS_BY_SIGN[placement.signId] ?? [];
  const internalEdges: Array<[string, string]> = [];
  expansionStars.forEach((exp) => {
    const nodeDef: AstralLoomNodeDef = {
      id: exp.id,
      kind: 'star',
      nodeTier: 'minor',
      tierTag: '[Minor Star] Orbital Expansion',
      isMajorStar: false,
      domainId: placement.domainId,
      signId: placement.signId,
      name: exp.name,
      subtitle: `${branch.glyph} ${branch.name} · ${exp.designation}`,
      x: exp.x,
      y: exp.y,
      pointCost: 1,
      accentHex: domain.accentHex,
      flatStats: exp.flatStats,
      pctStats: exp.pctStats,
      lore: exp.lore,
    };
    allSignNodes.push(nodeDef);
    constellationNodes.push(nodeDef);
  });

  // 3. Connect internal constellation graph using indices 0..9 + expansion stars 10..13
  for (const [aIdx, bIdx] of placement.customEdges) {
    const nodeA = allSignNodes[aIdx];
    const nodeB = allSignNodes[bIdx];
    if (!nodeA || !nodeB) continue;
    const edge: [string, string] = [nodeA.id, nodeB.id];
    internalEdges.push(edge);
    LOOM_EDGES.push(edge);
  }
  expansionStars.forEach((exp, expOffset) => {
    const expNode = allSignNodes[10 + expOffset];
    if (!expNode) return;
    for (const targetIdx of exp.connectIndices) {
      const targetNode = allSignNodes[targetIdx];
      if (!targetNode) continue;
      const edge: [string, string] = [targetNode.id, expNode.id];
      internalEdges.push(edge);
      LOOM_EDGES.push(edge);
    }
  });

  LOOM_CONSTELLATIONS.push({
    signId: placement.signId,
    domainId: placement.domainId,
    name: branch.name,
    title: branch.title,
    glyph: branch.glyph,
    accentHex: domain.accentHex,
    labelX: scaleLoomX(placement.labelX),
    labelY: scaleLoomY(placement.labelY),
    starNodeIds: allSignNodes.map((n) => n.id),
    minorNodeIds: allSignNodes.filter((n) => !n.isMajorStar).map((n) => n.id),
    majorNodeIds: allSignNodes.filter((n) => n.isMajorStar).map((n) => n.id),
    keystoneNodeId: branch.stars[branch.stars.length - 1].id,
    majorBlessingNodeId,
    edges: internalEdges,
    signatureHoroscopeId: placement.signatureHoroscopeId,
  });
}

// Connect Horizon Origin Anchors upward through Minor Stars -> Constellations -> Cross-Domain Bridges
const SKY_BRIDGE_EDGES: Array<[string, string]> = [
  // Physical Domain loom threads (Aries, Taurus, Gemini, Cancer)
  ['origin_physical', 'gemini_tejat'],
  ['origin_physical', 'cancer_tegmine'],
  ['gemini_pollux', 'aries_sheratan'],
  ['gemini_castor', 'aries_ram_tip'],
  ['cancer_altarf', 'taurus_prima_hyadum'],
  ['aries_alpha_spur', 'taurus_tianguan'],
  ['aries_hamal', 'taurus_elnath'],

  // Magic Domain loom threads (Leo, Libra, Virgo, Scorpio)
  ['origin_magic', 'virgo_heze'],
  ['origin_magic', 'scorpio_sargas'],
  ['virgo_vindemiatrix', 'leo_denebola'],
  ['virgo_spica', 'leo_chertan'],
  ['scorpio_antares', 'libra_brachium'],
  ['leo_adhafera', 'libra_west_beam'],
  ['leo_regulus', 'libra_upsilon'],

  // Summon Domain loom threads (Sagittarius, Capricorn, Aquarius, Pisces)
  ['origin_summon', 'aquarius_sadalsuud'],
  ['origin_summon', 'pisces_alrescha'],
  ['aquarius_sadalmelik', 'sagittarius_kaus_australis'],
  ['aquarius_fomal_spur', 'sagittarius_ascella'],
  ['pisces_fumalsamakah', 'capricorn_marakk'],
  ['sagittarius_nunki', 'capricorn_algedi'],

  // Long-range cross-domain bridges (connecting adjacent sky arches for hybrid builds)
  ['taurus_alcyone', 'leo_denebola'],
  ['cancer_acubens', 'virgo_zaniah'],
  ['libra_zubenelgenubi', 'sagittarius_alnasl'],
  ['scorpio_acrab', 'aquarius_albali'],

  // Cross-Domain Celestial Nexus Bridges (v3 Upper Sky Network)
  ['taurus_taygeta', 'nexus_twilight_vanguard'],
  ['leo_tail_spark', 'nexus_twilight_vanguard'],
  ['nexus_twilight_vanguard', 'leo_rasalas'],
  ['libra_methuselah', 'nexus_astral_choir'],
  ['libra_east_pan', 'nexus_astral_choir'],
  ['nexus_astral_choir', 'sagittarius_polis'],
  ['nexus_astral_choir', 'sagittarius_albaldah'],
  ['leo_alterf', 'nexus_zenith_crown'],
  ['libra_crown_north', 'nexus_zenith_crown'],
  ['nexus_twilight_vanguard', 'nexus_zenith_crown'],
  ['nexus_astral_choir', 'nexus_zenith_crown'],

  // Mutually exclusive Origin Fork leaves
  ['origin_physical', 'fork_phys_bloodied_edge'],
  ['origin_physical', 'fork_phys_towering_guard'],
  ['origin_magic', 'fork_magic_rift_surge'],
  ['origin_magic', 'fork_magic_sanctum_conduit'],
  ['origin_summon', 'fork_summon_horde_tide'],
  ['origin_summon', 'fork_summon_soul_bastion'],
];

for (const edge of SKY_BRIDGE_EDGES) {
  LOOM_EDGES.push(edge);
}

export const ALL_LOOM_NODES: AstralLoomNodeDef[] = [
  ...originNodes,
  ...FORK_NODES,
  ...NEXUS_NODES,
  ...constellationNodes,
];

export const LOOM_NODE_BY_ID: Record<string, AstralLoomNodeDef> = Object.fromEntries(
  ALL_LOOM_NODES.map((n) => [n.id, n])
);

export const LOOM_NODES_BY_EXCLUSIVE_GROUP: Record<string, AstralLoomNodeDef[]> = (() => {
  const map: Record<string, AstralLoomNodeDef[]> = {};
  for (const n of ALL_LOOM_NODES) {
    if (!n.exclusiveGroupId) continue;
    (map[n.exclusiveGroupId] ??= []).push(n);
  }
  return map;
})();

export const LOOM_CONSTELLATION_BY_SIGN: Record<ZodiacSignId, AstralLoomConstellationLayout> =
  Object.fromEntries(LOOM_CONSTELLATIONS.map((c) => [c.signId, c])) as Record<
    ZodiacSignId,
    AstralLoomConstellationLayout
  >;

export const TOTAL_LOOM_STARS = constellationNodes.length; // 168 stars across 12 constellations (144 Minor + 24 Major)
export const TOTAL_LOOM_MINOR_STARS = constellationNodes.filter((n) => !n.isMajorStar).length;
export const TOTAL_LOOM_MAJOR_STARS =
  constellationNodes.filter((n) => n.isMajorStar).length + FORK_NODES.length + NEXUS_NODES.length;

export const MAX_LOOM_POINTS_NEEDED =
  constellationNodes.reduce((sum, n) => sum + n.pointCost, 0) +
  NEXUS_NODES.reduce((sum, n) => sum + n.pointCost, 0) +
  2 +
  Object.keys(LOOM_NODES_BY_EXCLUSIVE_GROUP).length; // 192 constellation + 6 nexus + 2 bridge origins + 3 fork picks = 203

// ── HOROSCOPE GAMEPLAY EFFECT PAYLOADS ──────────────────────────────────────

export interface HoroscopeNumericEffect {
  flatHp?: number;
  flatAtk?: number;
  flatMag?: number;
  flatDef?: number;
  flatRes?: number;
  flatSpd?: number;
  flatWard?: number;
  critAdd?: number;
  summonPowerPct?: number;
  elementalPct?: number;
  bleedTruePct?: number;
  parryBlockAdd?: number;
  lootLuckPct?: number;
  goldFindPct?: number;
  soulYieldPct?: number;
  eventCurrencyPct?: number;
  xpGainPct?: number;
}

export const HOROSCOPE_EFFECT_BY_ID: Record<string, HoroscopeNumericEffect> = {
  // Stats Horoscopes
  horoscope_aries_vanguard: { flatAtk: 24, flatSpd: 8, critAdd: 3 },
  horoscope_taurus_bulwark: { flatHp: 140, flatDef: 26, parryBlockAdd: 8 },
  horoscope_leo_sovereign: { flatAtk: 30, flatHp: 100, critAdd: 5 },
  horoscope_virgo_aegis: { flatMag: 28, flatRes: 24 },
  horoscope_libra_equilibrium: { flatDef: 18, flatRes: 18, flatWard: 110 },
  horoscope_scorpio_antares: { flatAtk: 34, flatSpd: 10, bleedTruePct: 14 },
  horoscope_capricorn_pack: { summonPowerPct: 14, flatDef: 20, flatHp: 90 },
  horoscope_aquarius_tempest: { flatMag: 36, flatSpd: 12, elementalPct: 12 },
  // Luck Horoscopes
  horoscope_gemini_fortune: { lootLuckPct: 12, goldFindPct: 10, flatSpd: 6 },
  horoscope_cancer_reliquary: { lootLuckPct: 16, eventCurrencyPct: 12, flatRes: 14 },
  horoscope_libra_gilded: { lootLuckPct: 15, goldFindPct: 8 },
  horoscope_pisces_aurora: { lootLuckPct: 20, soulYieldPct: 15, flatWard: 120 },
  horoscope_sagittarius_trailfinder: { lootLuckPct: 10, critAdd: 5 },
  // EXP Gain Horoscopes
  horoscope_sagittarius_expedition: { xpGainPct: 15, flatSpd: 6 },
  horoscope_gemini_scholar: { xpGainPct: 12 },
  horoscope_leo_glory: { xpGainPct: 20, soulYieldPct: 12, flatAtk: 16 },
  horoscope_virgo_celestial_tome: { xpGainPct: 18, flatMag: 16 },
  horoscope_pisces_dreamtide: { xpGainPct: 25, flatRes: 18 },
};

export const HOROSCOPE_BY_ID: Record<string, HoroscopeCodexEntry> = Object.fromEntries(
  HOROSCOPE_CODEX_ENTRIES.map((h) => [h.id, h])
);

export const ALL_HOROSCOPE_IDS: string[] = HOROSCOPE_CODEX_ENTRIES.map((h) => h.id);

export const STARTER_HOROSCOPE_IDS: string[] = [
  'horoscope_aries_vanguard',
  'horoscope_sagittarius_trailfinder',
  'horoscope_gemini_scholar',
];

const LEGACY_GLYPH_TO_HOROSCOPE: Record<AstralGlyphId, string> = {
  glyph_of_nova: 'horoscope_aquarius_tempest',
  glyph_of_bastion: 'horoscope_taurus_bulwark',
  glyph_of_pack: 'horoscope_capricorn_pack',
  glyph_of_hemorrhage: 'horoscope_scorpio_antares',
  glyph_of_chronos: 'horoscope_pisces_dreamtide',
};

export function getLoomNodeNeighbors(nodeId: string): string[] {
  const out: string[] = [];
  for (const [a, b] of LOOM_EDGES) {
    if (a === nodeId) out.push(b);
    else if (b === nodeId) out.push(a);
  }
  return out;
}

export function getLoomNodePointCost(nodeId: string, archetype: ArchetypeId): number {
  if (nodeId === getClassOriginNodeId(archetype)) return 0;
  return LOOM_NODE_BY_ID[nodeId]?.pointCost ?? 1;
}

export function createDefaultZodiacAstralLoomState(
  archetype: ArchetypeId = 'warrior'
): ZodiacAstralLoomState {
  const originId = getClassOriginNodeId(archetype);
  return {
    unlockedNodeIds: [originId],
    ownedHoroscopeIds: [...STARTER_HOROSCOPE_IDS],
    socketedHoroscopeIds: [],
    migratedBonusPoints: 0,
    migratedFromLegacy: true,
    treeSchemaVersion: LOOM_TREE_SCHEMA_VERSION,
    focusedNodeId: originId,
  };
}

/**
 * Safely migrates legacy Zodiac Tree / Astral Web / v1 Loom saves into the
 * expanded v2 Zodiac Astral Loom, preserving Horoscopes and bonus points while
 * cleanly resetting allocated nodes to the class Origin Anchor so players can
 * reallocate all points through the expanded Minor -> Major constellation paths.
 */
export function migrateAndSanitizeAstralLoomState(
  hero: Pick<
    HeroBuildState,
    'archetype' | 'zodiacAstralLoom' | 'zodiacConstellation' | 'astralConstellation'
  > & { tier?: number }
): ZodiacAstralLoomState {
  const archetype = hero.archetype ?? 'warrior';
  const homeOriginId = getClassOriginNodeId(archetype);
  const raw = hero.zodiacAstralLoom;

  // Current v2 schema? Sanitize connectivity cleanly
  if (
    raw &&
    typeof raw === 'object' &&
    raw.migratedFromLegacy &&
    raw.treeSchemaVersion === LOOM_TREE_SCHEMA_VERSION
  ) {
    return sanitizeAstralLoomState(raw, archetype, hero.tier);
  }

  // Upgrade from v1 Zodiac Astral Loom -> v2 expanded tree:
  // Preserve owned Horoscopes & migratedBonusPoints, refund allocated nodes cleanly to Origin Anchor
  if (raw && typeof raw === 'object' && raw.migratedFromLegacy) {
    const ownedSet = new Set<string>(STARTER_HOROSCOPE_IDS);
    if (Array.isArray(raw.ownedHoroscopeIds)) {
      for (const hId of raw.ownedHoroscopeIds) {
        if (typeof hId === 'string' && hId in HOROSCOPE_BY_ID) {
          ownedSet.add(hId);
        }
      }
    }
    const existingBonus =
      typeof raw.migratedBonusPoints === 'number' && Number.isFinite(raw.migratedBonusPoints)
        ? Math.max(0, Math.floor(raw.migratedBonusPoints))
        : 0;
    return sanitizeAstralLoomState(
      {
        unlockedNodeIds: [homeOriginId],
        ownedHoroscopeIds: Array.from(ownedSet),
        socketedHoroscopeIds: [],
        migratedBonusPoints: existingBonus,
        migratedFromLegacy: true,
        treeSchemaVersion: LOOM_TREE_SCHEMA_VERSION,
        focusedNodeId: homeOriginId,
      },
      archetype
    );
  }

  // Legacy pre-Loom save migration
  const legacyZodiac = sanitizeZodiacConstellationState(hero.zodiacConstellation);
  const legacyAstral = sanitizeAstralConstellationState(hero.astralConstellation);

  const legacyZodiacSpent = computeSpentZodiacStarPoints(legacyZodiac);
  const legacyAstralNonCore = legacyAstral.unlockedNodeIds.filter((id) => id !== 'core_origin');
  const legacyAstralBonusPts = legacyAstralNonCore.reduce((sum, id) => {
    const def = ASTRAL_CONSTELLATION_NODE_MAP[id];
    if (!def) return sum;
    return (
      sum +
      (def.kind === 'keystone' ? 3 : def.kind === 'rare' || def.kind === 'glyph_socket' ? 2 : 1)
    );
  }, 0);

  const migratedHoroscopes = new Set<string>(STARTER_HOROSCOPE_IDS);
  for (const glyphId of legacyAstral.unlockedGlyphIds) {
    const mapped = LEGACY_GLYPH_TO_HOROSCOPE[glyphId];
    if (mapped && mapped in HOROSCOPE_BY_ID) {
      migratedHoroscopes.add(mapped);
    }
  }
  const legacyZodiacSet = new Set(legacyZodiac.unlockedStarIds);
  for (const layout of LOOM_CONSTELLATIONS) {
    if (layout.starNodeIds.some((id) => legacyZodiacSet.has(id))) {
      const baseIds = ZODIAC_BRANCH_BY_ID[layout.signId]?.stars.map((s) => s.id) ?? [];
      if (baseIds.length > 0 && baseIds.every((id) => legacyZodiacSet.has(id))) {
        migratedHoroscopes.add(layout.signatureHoroscopeId);
      }
    }
  }

  const existingBonus =
    typeof raw?.migratedBonusPoints === 'number' && Number.isFinite(raw.migratedBonusPoints)
      ? Math.max(0, Math.floor(raw.migratedBonusPoints))
      : 0;

  const bonusFromLegacy = Math.max(existingBonus, legacyAstralBonusPts);
  const preservedOwned = Array.isArray(raw?.ownedHoroscopeIds)
    ? raw.ownedHoroscopeIds.filter((id): id is string => typeof id === 'string' && id in HOROSCOPE_BY_ID)
    : [];
  for (const id of preservedOwned) migratedHoroscopes.add(id);

  void legacyZodiacSpent;

  return sanitizeAstralLoomState(
    {
      unlockedNodeIds: [homeOriginId],
      ownedHoroscopeIds: Array.from(migratedHoroscopes),
      socketedHoroscopeIds: [],
      migratedBonusPoints: bonusFromLegacy,
      migratedFromLegacy: true,
      treeSchemaVersion: LOOM_TREE_SCHEMA_VERSION,
      focusedNodeId: homeOriginId,
    },
    archetype
  );
}

export function sanitizeAstralLoomState(
  raw: Partial<ZodiacAstralLoomState> | null | undefined,
  archetype: ArchetypeId = 'warrior',
  heroTier?: number
): ZodiacAstralLoomState {
  const homeOriginId = getClassOriginNodeId(archetype);
  const validNodeSet = new Set<string>([homeOriginId]);

  const seenExclusiveGroups = new Set<string>();
  if (Array.isArray(raw?.unlockedNodeIds)) {
    for (const id of raw.unlockedNodeIds) {
      if (typeof id === 'string' && id in LOOM_NODE_BY_ID) {
        const group = LOOM_NODE_BY_ID[id]?.exclusiveGroupId;
        if (group) {
          if (seenExclusiveGroups.has(group)) continue;
          seenExclusiveGroups.add(group);
        }
        validNodeSet.add(id);
      }
    }
  }

  // Enforce graph connectivity from the hero's class Origin Anchor
  const connected = new Set<string>([homeOriginId]);
  const queue: string[] = [homeOriginId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of getLoomNodeNeighbors(cur)) {
      if (validNodeSet.has(next) && !connected.has(next)) {
        connected.add(next);
        queue.push(next);
      }
    }
  }

  const ownedSet = new Set<string>(STARTER_HOROSCOPE_IDS);
  if (Array.isArray(raw?.ownedHoroscopeIds)) {
    for (const hId of raw.ownedHoroscopeIds) {
      if (typeof hId === 'string' && hId in HOROSCOPE_BY_ID) {
        ownedSet.add(hId);
      }
    }
  }

  // Count completed constellations -> unlocked Horoscope socket count (0..12)
  const completedSignCount = LOOM_CONSTELLATIONS.filter((c) =>
    c.starNodeIds.every((id) => connected.has(id))
  ).length;

  const rawSockets = Array.isArray(raw?.socketedHoroscopeIds) ? raw.socketedHoroscopeIds : [];
  const usedHoroscopes = new Set<string>();
  const socketedHoroscopeIds: (string | null)[] = [];
  for (let i = 0; i < completedSignCount; i++) {
    const candidate = rawSockets[i];
    if (
      typeof candidate === 'string' &&
      ownedSet.has(candidate) &&
      !usedHoroscopes.has(candidate)
    ) {
      usedHoroscopes.add(candidate);
      socketedHoroscopeIds.push(candidate);
    } else {
      socketedHoroscopeIds.push(null);
    }
  }

  const focusedNodeId =
    typeof raw?.focusedNodeId === 'string' && raw.focusedNodeId in LOOM_NODE_BY_ID
      ? raw.focusedNodeId
      : homeOriginId;

  const allowedPoints =
    typeof heroTier === 'number' && Number.isFinite(heroTier)
      ? Math.min(10, Math.max(1, Math.floor(heroTier)))
      : 10;
  let spentConnected = 0;
  for (const id of connected) {
    spentConnected += getLoomNodePointCost(id, archetype);
  }
  const finalUnlockedIds = spentConnected > allowedPoints ? [homeOriginId] : Array.from(connected);
  const finalSocketedHoroscopes = spentConnected > allowedPoints ? [] : socketedHoroscopeIds;

  return {
    unlockedNodeIds: finalUnlockedIds,
    ownedHoroscopeIds: Array.from(ownedSet),
    socketedHoroscopeIds: finalSocketedHoroscopes,
    migratedBonusPoints: 0,
    migratedFromLegacy: true,
    treeSchemaVersion: LOOM_TREE_SCHEMA_VERSION,
    focusedNodeId,
  };
}

/**
 * Astral Point Economy:
 * - Grants 1 Astral Point each time a new Tier is reached (Tier 1 = 1 ... Tier 10 = 10 total for now).
 */
export function computeTotalAstralLoomPoints(
  hero: Pick<
    HeroBuildState,
    'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacAstralLoom' | 'archetype' | 'zodiacConstellation' | 'astralConstellation'
  >
): number {
  const tier = Math.max(1, Math.floor(hero.tier || 1));
  return Math.min(10, tier);
}

export function computeSpentAstralLoomPoints(
  state: ZodiacAstralLoomState,
  archetype: ArchetypeId
): number {
  const clean = sanitizeAstralLoomState(state, archetype);
  let spent = 0;
  for (const id of clean.unlockedNodeIds) {
    spent += getLoomNodePointCost(id, archetype);
  }
  return spent;
}

export function computeAvailableAstralLoomPoints(
  hero: Pick<
    HeroBuildState,
    'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacAstralLoom' | 'archetype' | 'zodiacConstellation' | 'astralConstellation'
  >
): { total: number; spent: number; available: number } {
  const state = migrateAndSanitizeAstralLoomState(hero);
  const total = computeTotalAstralLoomPoints(hero);
  const spent = computeSpentAstralLoomPoints(state, hero.archetype);
  return {
    total,
    spent,
    available: Math.max(0, total - spent),
  };
}

export function isLoomGraphConnected(unlockedSet: Set<string>, archetype: ArchetypeId): boolean {
  const homeOriginId = getClassOriginNodeId(archetype);
  if (!unlockedSet.has(homeOriginId)) return false;
  const visited = new Set<string>([homeOriginId]);
  const queue = [homeOriginId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of getLoomNodeNeighbors(cur)) {
      if (unlockedSet.has(next) && !visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === unlockedSet.size;
}

export function getLoomUnlockRequirementsText(
  nodeId: string,
  unlockedSet: Set<string>
): string {
  const def = LOOM_NODE_BY_ID[nodeId];
  if (!def) return 'Unknown node';
  if (unlockedSet.has(nodeId)) return 'Attuned';
  const neighbors = getLoomNodeNeighbors(nodeId)
    .map((id) => LOOM_NODE_BY_ID[id])
    .filter((n): n is AstralLoomNodeDef => Boolean(n));
  const unlockedNeighbor = neighbors.find((n) => unlockedSet.has(n.id));
  if (unlockedNeighbor) {
    return `Connected via ${unlockedNeighbor.name}`;
  }
  const names = neighbors
    .slice(0, 2)
    .map((n) => n.name)
    .join(' or ');
  return names ? `Requires adjacent star: ${names}` : 'Requires adjacent connected star';
}

export function canUnlockLoomNode(
  hero: Pick<
    HeroBuildState,
    'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacAstralLoom' | 'archetype' | 'zodiacConstellation' | 'astralConstellation'
  >,
  nodeId: string
): { ok: boolean; reason?: string } {
  const def = LOOM_NODE_BY_ID[nodeId];
  if (!def) return { ok: false, reason: 'Unknown celestial node.' };
  const state = migrateAndSanitizeAstralLoomState(hero);
  const unlocked = new Set(state.unlockedNodeIds);
  if (unlocked.has(nodeId)) return { ok: false, reason: 'Already attuned.' };

  if (def.exclusiveGroupId) {
    const siblings = LOOM_NODES_BY_EXCLUSIVE_GROUP[def.exclusiveGroupId] ?? [];
    const activeConflict = siblings.find((s) => s.id !== nodeId && unlocked.has(s.id));
    if (activeConflict) {
      return {
        ok: false,
        reason: `Exclusive Fork: unattune ${activeConflict.name} first to switch paths.`,
      };
    }
  }

  const hasNeighbor = getLoomNodeNeighbors(nodeId).some((n) => unlocked.has(n));
  if (!hasNeighbor) {
    const req = getLoomUnlockRequirementsText(nodeId, unlocked);
    return {
      ok: false,
      reason: req,
    };
  }

  const cost = getLoomNodePointCost(nodeId, hero.archetype);
  const { available } = computeAvailableAstralLoomPoints(hero);
  if (available < cost) {
    return {
      ok: false,
      reason: `Requires ${cost} Astral Point${cost === 1 ? '' : 's'} (${available} available).`,
    };
  }
  return { ok: true };
}

export function canRefundLoomNode(
  state: ZodiacAstralLoomState,
  nodeId: string,
  archetype: ArchetypeId
): { ok: boolean; reason?: string } {
  const homeOriginId = getClassOriginNodeId(archetype);
  if (nodeId === homeOriginId) {
    return { ok: false, reason: 'Your class Origin Anchor cannot be unattuned.' };
  }
  const clean = sanitizeAstralLoomState(state, archetype);
  const unlocked = new Set(clean.unlockedNodeIds);
  if (!unlocked.has(nodeId)) {
    return { ok: false, reason: 'Node is not attuned.' };
  }
  unlocked.delete(nodeId);
  if (!isLoomGraphConnected(unlocked, archetype)) {
    return {
      ok: false,
      reason: 'Refund outer stars first so the loom thread stays connected.',
    };
  }
  return { ok: true };
}

export interface ActiveMajorTraitSummary {
  nodeId: string;
  title: string;
  signLabel: string;
  kindLabel: 'Apex Keystone' | 'Major Blessing' | 'Doctrine Fork';
  rule: string;
  accentHex: string;
}

export interface ComputedAstralLoomBonuses {
  flat: ZodiacFlatStats & { ward: number };
  pct: Required<ConstellationStatPayload>;
  utility: {
    xpGainPct: number;
    lootLuckPct: number;
    goldFindPct: number;
    soulYieldPct: number;
    eventCurrencyPct: number;
  };
  hasGlassAstralCannon: boolean;
  hasIroncladBastion: boolean;
  hasAvatarOfTheSwarm: boolean;
  hasHemorrhagicPact: boolean;
  hasVanguardIgnition: boolean;
  hasTwinResonance: boolean;
  hasTidalSanctuary: boolean;
  hasSovereignHeart: boolean;
  hasAegisEquilibrium: boolean;
  hasPrismConduit: boolean;
  hasStarbowPrecision: boolean;
  hasAstralDreamtide: boolean;
  // 12 Mid-Junction Major Constellation Star blessings
  hasAriesCrimsonCrest: boolean;
  hasTaurusEarthenAegis: boolean;
  hasGeminiChronoSpark: boolean;
  hasCancerLunarTide: boolean;
  hasLeoSolarFlare: boolean;
  hasLibraScalesOfRepose: boolean;
  hasVirgoAstralPrism: boolean;
  hasScorpioVenomedStinger: boolean;
  hasSagittariusStarfallQuiver: boolean;
  hasCapricornPackFrenzy: boolean;
  hasAquariusTidalConduit: boolean;
  hasPiscesVeilResonance: boolean;
  activeKeystones: AstralKeystoneId[];
  activeMajorBlessings: AstralMajorBlessingId[];
  activeMajorTraits: ActiveMajorTraitSummary[];
  activeConvergences: AstralConvergenceDef[];
  completedSignIds: ZodiacSignId[];
  unlockedHoroscopeSlotCount: number;
  socketedHoroscopeIds: (string | null)[];
  unlockedNodeCount: number;
  unlockedStarCount: number;
  unlockedMinorStarCount: number;
  unlockedMajorStarCount: number;
  spentPoints: number;
  totalPoints: number;
  availablePoints: number;
  summaryText: string;
}

export function computeAstralLoomBonuses(
  hero: Pick<
    HeroBuildState,
    'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacAstralLoom' | 'archetype' | 'zodiacConstellation' | 'astralConstellation'
  >
): ComputedAstralLoomBonuses {
  const archetype = hero.archetype ?? 'warrior';
  const state = migrateAndSanitizeAstralLoomState(hero);
  const unlockedSet = new Set(state.unlockedNodeIds);

  const flat = { hp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0, ward: 0 };
  const pct: Required<ConstellationStatPayload> = {
    atkPct: 0,
    magPct: 0,
    defPct: 0,
    spdPct: 0,
    hpPct: 0,
    wardPct: 0,
    manaPct: 0,
    critAdd: 0,
    critMultPct: 0,
    elementalPct: 0,
    bleedTruePct: 0,
    summonPowerPct: 0,
    summonSpdPct: 0,
    summonCritAdd: 0,
    parryBlockAdd: 0,
    wardRegenPct: 0,
    statusResistAdd: 0,
    armorPiercePct: 0,
  };
  const utility = {
    xpGainPct: 0,
    lootLuckPct: 0,
    goldFindPct: 0,
    soulYieldPct: 0,
    eventCurrencyPct: 0,
  };

  let hasGlassAstralCannon = false;
  let hasIroncladBastion = false;
  let hasAvatarOfTheSwarm = false;
  let hasHemorrhagicPact = false;
  let hasVanguardIgnition = false;
  let hasTwinResonance = false;
  let hasTidalSanctuary = false;
  let hasSovereignHeart = false;
  let hasAegisEquilibrium = false;
  let hasPrismConduit = false;
  let hasStarbowPrecision = false;
  let hasAstralDreamtide = false;

  let hasAriesCrimsonCrest = false;
  let hasTaurusEarthenAegis = false;
  let hasGeminiChronoSpark = false;
  let hasCancerLunarTide = false;
  let hasLeoSolarFlare = false;
  let hasLibraScalesOfRepose = false;
  let hasVirgoAstralPrism = false;
  let hasScorpioVenomedStinger = false;
  let hasSagittariusStarfallQuiver = false;
  let hasCapricornPackFrenzy = false;
  let hasAquariusTidalConduit = false;
  let hasPiscesVeilResonance = false;

  const activeKeystones: AstralKeystoneId[] = [];
  const activeMajorBlessings: AstralMajorBlessingId[] = [];
  const activeMajorTraits: ActiveMajorTraitSummary[] = [];
  let unlockedStarCount = 0;
  let unlockedMinorStarCount = 0;
  let unlockedMajorStarCount = 0;

  // 1. Sum unlocked Loom nodes (Origins, Minor Stars, Major Blessings, Keystones, Forks)
  for (const nodeId of unlockedSet) {
    const def = LOOM_NODE_BY_ID[nodeId];
    if (!def) continue;
    if (def.kind !== 'origin') {
      unlockedStarCount += 1;
      if (def.isMajorStar) unlockedMajorStarCount += 1;
      else unlockedMinorStarCount += 1;
    }

    if (def.flatStats.hp) flat.hp += def.flatStats.hp;
    if (def.flatStats.atk) flat.atk += def.flatStats.atk;
    if (def.flatStats.mag) flat.mag += def.flatStats.mag;
    if (def.flatStats.def) flat.def += def.flatStats.def;
    if (def.flatStats.res) flat.res += def.flatStats.res;
    if (def.flatStats.spd) flat.spd += def.flatStats.spd;
    if (def.flatStats.ward) flat.ward += def.flatStats.ward;

    if (def.pctStats) {
      for (const [k, v] of Object.entries(def.pctStats) as [
        keyof ConstellationStatPayload,
        number | undefined,
      ][]) {
        if (typeof v === 'number' && v !== 0) {
          pct[k] += v;
        }
      }
    }

    if (def.keystoneId) {
      activeKeystones.push(def.keystoneId);
      if (def.keystoneId === 'glass_astral_cannon') hasGlassAstralCannon = true;
      if (def.keystoneId === 'ironclad_bastion') hasIroncladBastion = true;
      if (def.keystoneId === 'avatar_of_the_swarm') hasAvatarOfTheSwarm = true;
      if (def.keystoneId === 'hemorrhagic_pact') hasHemorrhagicPact = true;
      if (def.keystoneId === 'vanguard_ignition') hasVanguardIgnition = true;
      if (def.keystoneId === 'twin_resonance') hasTwinResonance = true;
      if (def.keystoneId === 'tidal_sanctuary') hasTidalSanctuary = true;
      if (def.keystoneId === 'sovereign_heart') hasSovereignHeart = true;
      if (def.keystoneId === 'aegis_equilibrium') hasAegisEquilibrium = true;
      if (def.keystoneId === 'prism_conduit') hasPrismConduit = true;
      if (def.keystoneId === 'starbow_precision') hasStarbowPrecision = true;
      if (def.keystoneId === 'astral_dreamtide') hasAstralDreamtide = true;
    }

    if (def.majorBlessingId) {
      activeMajorBlessings.push(def.majorBlessingId);
      if (def.majorBlessingId === 'aries_crimson_crest') hasAriesCrimsonCrest = true;
      if (def.majorBlessingId === 'taurus_earthen_aegis') hasTaurusEarthenAegis = true;
      if (def.majorBlessingId === 'gemini_chrono_spark') hasGeminiChronoSpark = true;
      if (def.majorBlessingId === 'cancer_lunar_tide') hasCancerLunarTide = true;
      if (def.majorBlessingId === 'leo_solar_flare') hasLeoSolarFlare = true;
      if (def.majorBlessingId === 'libra_scales_of_repose') hasLibraScalesOfRepose = true;
      if (def.majorBlessingId === 'virgo_astral_prism') hasVirgoAstralPrism = true;
      if (def.majorBlessingId === 'scorpio_venomed_stinger') hasScorpioVenomedStinger = true;
      if (def.majorBlessingId === 'sagittarius_starfall_quiver') hasSagittariusStarfallQuiver = true;
      if (def.majorBlessingId === 'capricorn_pack_frenzy') hasCapricornPackFrenzy = true;
      if (def.majorBlessingId === 'aquarius_tidal_conduit') hasAquariusTidalConduit = true;
      if (def.majorBlessingId === 'pisces_veil_resonance') hasPiscesVeilResonance = true;
    }

    if (def.isMajorStar && def.kind !== 'origin') {
      const signMeta = def.signId ? ZODIAC_BRANCH_BY_ID[def.signId] : null;
      activeMajorTraits.push({
        nodeId: def.id,
        title: def.majorTraitTitle ?? def.keystoneTitle ?? def.name,
        signLabel: signMeta ? `${signMeta.glyph} ${signMeta.name}` : LOOM_DOMAIN_BY_ID[def.domainId].shortName,
        kindLabel:
          def.kind === 'keystone'
            ? 'Apex Keystone'
            : def.exclusiveGroupId
              ? 'Doctrine Fork'
              : 'Major Blessing',
        rule: def.majorTraitRule ?? def.keystoneRule ?? def.tradeoffNote ?? def.lore,
        accentHex: def.accentHex,
      });
    }
  }

  // Flowing Conduit passive bonus conversion: +8% Elemental Damage on top of Resource -> MAG scaling
  if (hasAquariusTidalConduit) {
    pct.elementalPct += 8;
  }

  // 2. Sum Socketed Horoscopes (Combat Stats, Luck/Drop Rates, EXP Gain)
  for (const horoId of state.socketedHoroscopeIds) {
    if (!horoId) continue;
    const eff = HOROSCOPE_EFFECT_BY_ID[horoId];
    if (!eff) continue;
    if (eff.flatHp) flat.hp += eff.flatHp;
    if (eff.flatAtk) flat.atk += eff.flatAtk;
    if (eff.flatMag) flat.mag += eff.flatMag;
    if (eff.flatDef) flat.def += eff.flatDef;
    if (eff.flatRes) flat.res += eff.flatRes;
    if (eff.flatSpd) flat.spd += eff.flatSpd;
    if (eff.flatWard) flat.ward += eff.flatWard;
    if (eff.critAdd) pct.critAdd += eff.critAdd;
    if (eff.summonPowerPct) pct.summonPowerPct += eff.summonPowerPct;
    if (eff.elementalPct) pct.elementalPct += eff.elementalPct;
    if (eff.bleedTruePct) pct.bleedTruePct += eff.bleedTruePct;
    if (eff.parryBlockAdd) pct.parryBlockAdd += eff.parryBlockAdd;
    if (eff.xpGainPct) utility.xpGainPct += eff.xpGainPct;
    if (eff.lootLuckPct) utility.lootLuckPct += eff.lootLuckPct;
    if (eff.goldFindPct) utility.goldFindPct += eff.goldFindPct;
    if (eff.soulYieldPct) utility.soulYieldPct += eff.soulYieldPct;
    if (eff.eventCurrencyPct) utility.eventCurrencyPct += eff.eventCurrencyPct;
  }

  const completedSignIds: ZodiacSignId[] = LOOM_CONSTELLATIONS.filter((c) =>
    c.starNodeIds.every((id) => unlockedSet.has(id))
  ).map((c) => c.signId);
  const completedSignSet = new Set(completedSignIds);

  // 3. Activate Cross-Constellation Convergence Synergies
  const activeConvergences = LOOM_CONVERGENCE_SYNERGIES.filter(
    (conv) => completedSignSet.has(conv.signs[0]) && completedSignSet.has(conv.signs[1])
  );
  for (const conv of activeConvergences) {
    for (const [k, v] of Object.entries(conv.pctStats) as [
      keyof ConstellationStatPayload,
      number | undefined,
    ][]) {
      if (typeof v === 'number' && v !== 0) {
        pct[k] += v;
      }
    }
  }

  const pts = computeAvailableAstralLoomPoints(hero);

  const summaryParts: string[] = [];
  if (flat.hp > 0) summaryParts.push(`+${flat.hp} HP`);
  if (flat.atk > 0) summaryParts.push(`+${flat.atk} ATK`);
  if (flat.mag > 0) summaryParts.push(`+${flat.mag} MAG`);
  if (flat.def > 0) summaryParts.push(`+${flat.def} DEF`);
  if (flat.res > 0) summaryParts.push(`+${flat.res} RES`);
  if (flat.spd > 0) summaryParts.push(`+${flat.spd} SPD`);
  if (flat.ward > 0) summaryParts.push(`+${flat.ward} Ward`);
  if (activeMajorTraits.length > 0) {
    summaryParts.push(`${activeMajorTraits.length} Major Blessing${activeMajorTraits.length === 1 ? '' : 's'}`);
  }
  if (activeConvergences.length > 0) {
    summaryParts.push(`${activeConvergences.length} Convergence${activeConvergences.length === 1 ? '' : 's'}`);
  }
  if (utility.lootLuckPct > 0) summaryParts.push(`+${utility.lootLuckPct}% Luck`);
  if (utility.xpGainPct > 0) summaryParts.push(`+${utility.xpGainPct}% EXP`);

  return {
    flat,
    pct,
    utility,
    hasGlassAstralCannon,
    hasIroncladBastion,
    hasAvatarOfTheSwarm,
    hasHemorrhagicPact,
    hasVanguardIgnition,
    hasTwinResonance,
    hasTidalSanctuary,
    hasSovereignHeart,
    hasAegisEquilibrium,
    hasPrismConduit,
    hasStarbowPrecision,
    hasAstralDreamtide,
    hasAriesCrimsonCrest,
    hasTaurusEarthenAegis,
    hasGeminiChronoSpark,
    hasCancerLunarTide,
    hasLeoSolarFlare,
    hasLibraScalesOfRepose,
    hasVirgoAstralPrism,
    hasScorpioVenomedStinger,
    hasSagittariusStarfallQuiver,
    hasCapricornPackFrenzy,
    hasAquariusTidalConduit,
    hasPiscesVeilResonance,
    activeKeystones,
    activeMajorBlessings,
    activeMajorTraits,
    activeConvergences,
    completedSignIds,
    unlockedHoroscopeSlotCount: completedSignIds.length,
    socketedHoroscopeIds: state.socketedHoroscopeIds,
    unlockedNodeCount: unlockedSet.size,
    unlockedStarCount,
    unlockedMinorStarCount,
    unlockedMajorStarCount,
    spentPoints: pts.spent,
    totalPoints: pts.total,
    availablePoints: pts.available,
    summaryText:
      summaryParts.length > 0 ? summaryParts.join(' · ') : 'Anchored at Horizon Origin',
  };
}

/**
 * Rolls a collectible Horoscope drop from bosses, dungeons, raids, chests, or Midwinter events.
 */
export function rollHoroscopeDrop(
  ownedHoroscopeIds: string[],
  chance: number
): HoroscopeCodexEntry | null {
  if (Math.random() > chance) return null;
  const ownedSet = new Set(ownedHoroscopeIds);
  const unowned = HOROSCOPE_CODEX_ENTRIES.filter((h) => !ownedSet.has(h.id));
  if (unowned.length === 0) return null;
  return unowned[Math.floor(Math.random() * unowned.length)] ?? null;
}

export function formatLoomNodeBonuses(def: AstralLoomNodeDef): string[] {
  const out: string[] = [];
  const fmt = (n: number, suffix: string) => `${n > 0 ? '+' : ''}${n}${suffix}`;
  if (def.flatStats.hp) out.push(fmt(def.flatStats.hp, ' Flat HP'));
  if (def.flatStats.atk) out.push(fmt(def.flatStats.atk, ' Flat ATK'));
  if (def.flatStats.mag) out.push(fmt(def.flatStats.mag, ' Flat MAG'));
  if (def.flatStats.def) out.push(fmt(def.flatStats.def, ' Flat DEF'));
  if (def.flatStats.res) out.push(fmt(def.flatStats.res, ' Flat RES'));
  if (def.flatStats.spd) out.push(fmt(def.flatStats.spd, ' Flat SPD'));
  if (def.flatStats.ward) out.push(fmt(def.flatStats.ward, ' Flat Ward'));
  const p = def.pctStats;
  if (p) {
    if (p.atkPct) out.push(fmt(p.atkPct, '% ATK'));
    if (p.magPct) out.push(fmt(p.magPct, '% MAG'));
    if (p.defPct) out.push(fmt(p.defPct, '% DEF'));
    if (p.spdPct) out.push(fmt(p.spdPct, '% SPD'));
    if (p.hpPct) out.push(fmt(p.hpPct, '% Max HP'));
    if (p.wardPct) out.push(fmt(p.wardPct, '% Max Ward'));
    if (p.manaPct) out.push(fmt(p.manaPct, '% Max Resource'));
    if (p.critAdd) out.push(fmt(p.critAdd, '% Crit'));
    if (p.critMultPct) out.push(fmt(p.critMultPct, '% Crit Mult'));
    if (p.elementalPct) out.push(fmt(p.elementalPct, '% Elemental DMG'));
    if (p.bleedTruePct) out.push(fmt(p.bleedTruePct, '% Bleed/True DMG'));
    if (p.summonPowerPct) out.push(fmt(p.summonPowerPct, '% Summon DMG'));
    if (p.summonSpdPct) out.push(fmt(p.summonSpdPct, '% Summon SPD'));
    if (p.summonCritAdd) out.push(fmt(p.summonCritAdd, '% Summon Crit'));
    if (p.parryBlockAdd) out.push(fmt(p.parryBlockAdd, '% Parry/Block'));
    if (p.wardRegenPct) out.push(fmt(p.wardRegenPct, '% Ward Regen'));
    if (p.statusResistAdd) out.push(fmt(p.statusResistAdd, '% Status Resist'));
    if (p.armorPiercePct) out.push(fmt(p.armorPiercePct, '% Armor Pierce'));
  }
  return out;
}

export function formatLoomNodeSplitBonuses(def: AstralLoomNodeDef): {
  flatLines: string[];
  statModLines: string[];
} {
  const flatLines: string[] = [];
  const statModLines: string[] = [];
  const fmt = (n: number, suffix: string) => `${n > 0 ? '+' : ''}${n}${suffix}`;
  if (def.flatStats.hp) flatLines.push(fmt(def.flatStats.hp, ' HP'));
  if (def.flatStats.atk) flatLines.push(fmt(def.flatStats.atk, ' ATK'));
  if (def.flatStats.mag) flatLines.push(fmt(def.flatStats.mag, ' MAG'));
  if (def.flatStats.def) flatLines.push(fmt(def.flatStats.def, ' Armor (DEF)'));
  if (def.flatStats.res) flatLines.push(fmt(def.flatStats.res, ' RES'));
  if (def.flatStats.spd) flatLines.push(fmt(def.flatStats.spd, ' SPD'));
  if (def.flatStats.ward) flatLines.push(fmt(def.flatStats.ward, ' Max Ward'));
  const p = def.pctStats;
  if (p) {
    if (p.atkPct) statModLines.push(fmt(p.atkPct, '% ATK'));
    if (p.magPct) statModLines.push(fmt(p.magPct, '% MAG'));
    if (p.defPct) statModLines.push(fmt(p.defPct, '% DEF'));
    if (p.spdPct) statModLines.push(fmt(p.spdPct, '% SPD'));
    if (p.hpPct) statModLines.push(fmt(p.hpPct, '% Max HP'));
    if (p.wardPct) statModLines.push(fmt(p.wardPct, '% Max Ward'));
    if (p.manaPct) statModLines.push(fmt(p.manaPct, '% Max Resource'));
    if (p.critAdd) statModLines.push(fmt(p.critAdd, '% Crit Chance'));
    if (p.critMultPct) statModLines.push(fmt(p.critMultPct, '% Crit Multiplier'));
    if (p.elementalPct) statModLines.push(fmt(p.elementalPct, '% Elemental DMG'));
    if (p.bleedTruePct) statModLines.push(fmt(p.bleedTruePct, '% Bleed/True DMG'));
    if (p.summonPowerPct) statModLines.push(fmt(p.summonPowerPct, '% Summon DMG'));
    if (p.summonSpdPct) statModLines.push(fmt(p.summonSpdPct, '% Summon SPD'));
    if (p.summonCritAdd) statModLines.push(fmt(p.summonCritAdd, '% Summon Crit'));
    if (p.parryBlockAdd) statModLines.push(fmt(p.parryBlockAdd, '% Parry/Block'));
    if (p.wardRegenPct) statModLines.push(fmt(p.wardRegenPct, '% Ward Regen'));
    if (p.statusResistAdd) statModLines.push(fmt(p.statusResistAdd, '% Status Resist'));
    if (p.armorPiercePct) statModLines.push(fmt(p.armorPiercePct, '% Armor Pierce'));
  }
  return { flatLines, statModLines };
}

export { ZODIAC_STAR_BY_ID };
