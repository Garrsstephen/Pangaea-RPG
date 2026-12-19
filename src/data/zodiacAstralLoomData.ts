import type { ArchetypeId } from './classData';
import type {
  AstralGlyphId,
  AstralKeystoneId,
  AstralLoomDomainId,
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

export const LOOM_VIEWBOX_WIDTH = 1800;
export const LOOM_VIEWBOX_HEIGHT = 900;
export const LOOM_HORIZON_Y = 748;
export const LOOM_MAX_HOROSCOPE_SLOTS = 12;

export type AstralLoomNodeKind = 'origin' | 'star' | 'keystone';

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
    originX: 308,
    originY: 722,
    centerX: 308,
    constellationIds: ['aries', 'taurus', 'gemini', 'cancer'],
    archetypes: ['warrior', 'rogue', 'monk', 'sword_dancer'],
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
    originX: 900,
    originY: 722,
    centerX: 900,
    constellationIds: ['leo', 'libra', 'virgo', 'scorpio'],
    archetypes: ['mage', 'blood_mage'],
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
    originX: 1492,
    originY: 722,
    centerX: 1492,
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
    case 'blood_mage':
      return 'magic';
    case 'warden':
    case 'shadowmancer':
      return 'summon';
    case 'warrior':
    case 'rogue':
    case 'monk':
    case 'sword_dancer':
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
  domainId: AstralLoomDomainId;
  signId: ZodiacSignId | null;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  pointCost: number;
  accentHex: string;
  flatStats: Partial<ZodiacFlatStats>;
  pctStats?: ConstellationStatPayload;
  keystoneId?: AstralKeystoneId;
  keystoneTitle?: string;
  keystoneRule?: string;
  lore: string;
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
  keystoneNodeId: string;
  /** Edges internal to this constellation (using node IDs) */
  edges: Array<[string, string]>;
  signatureHoroscopeId: string;
}

interface RawConstellationPlacement {
  signId: ZodiacSignId;
  domainId: AstralLoomDomainId;
  labelX: number;
  labelY: number;
  coords: Array<[number, number]>; // 5 authentic astronomical points matching ZODIAC_BRANCH_BY_ID[signId].stars
  customEdges?: Array<[number, number]>; // Explicit connected edges replacing sequential chain for true star-chart shapes
  extraEdges?: Array<[number, number]>;
  keystoneTitle: string;
  keystoneId?: AstralKeystoneId;
  keystoneRule: string;
  keystonePct: ConstellationStatPayload;
  signatureHoroscopeId: string;
}

const CONSTELLATION_PLACEMENTS: RawConstellationPlacement[] = [
  // ── PHYSICAL DOMAIN (Left Arch, x: 34..582) ─────────────────────────────
  {
    signId: 'aries',
    domainId: 'physical',
    labelX: 168,
    labelY: 396,
    // Top-left: short angular ram-horn arc rising to peak, sloping to bright Hamal & downward hook
    coords: [
      [96, 354],  // Sheratan (left tail)
      [126, 326], // Mesarthim (rising mid-left)
      [146, 276], // 41 Arietis (sharp upper crest)
      [264, 360], // Botein (right downward hook)
      [228, 314], // Hamal (Keystone radiant crown)
    ],
    customEdges: [
      [0, 1],
      [1, 2],
      [2, 4],
      [4, 3],
    ],
    keystoneTitle: 'Vanguard Ignition',
    keystoneRule: 'KEYSTONE: +8% Attack, +5% Crit Chance, and blazing +26 ATK / +6 SPD opening tempo.',
    keystonePct: { atkPct: 8, critAdd: 5 },
    signatureHoroscopeId: 'horoscope_aries_vanguard',
  },
  {
    signId: 'taurus',
    domainId: 'physical',
    labelX: 416,
    labelY: 472,
    // Upper-right: V-shaped Hyades horns opening upper-left + trailing line down-right
    coords: [
      [336, 384], // Prima Hyadum (lower-left horn tip)
      [424, 412], // Ain (lower Hyades V-base)
      [550, 456], // Alcyone (trailing lower-right line)
      [368, 324], // Elnath (upper-left horn tip)
      [452, 424], // Aldebaran (Keystone crimson eye at V-vertex)
    ],
    customEdges: [
      [0, 1],
      [1, 4],
      [3, 4],
      [4, 2],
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
    labelX: 204,
    labelY: 694,
    // Bottom-left: twin parallel chains with cross-bridges rising to Castor & Pollux
    coords: [
      [236, 654], // Tejat (lower-left twin foot)
      [172, 602], // Mebsuta (mid-left twin chain)
      [292, 588], // Alhena (lower-right twin foot)
      [194, 534], // Castor (upper-right twin head)
      [118, 554], // Pollux (Keystone bright upper-left head)
    ],
    customEdges: [
      [4, 3],
      [4, 1],
      [3, 2],
      [1, 0],
      [1, 3],
      [0, 2],
    ],
    keystoneTitle: 'Twin Resonance',
    keystoneRule: 'KEYSTONE: +6% Crit Chance, +10% Max Resource, and twin +18 ATK / +18 MAG / +10 SPD tempo.',
    keystonePct: { critAdd: 6, manaPct: 10, spdPct: 6 },
    signatureHoroscopeId: 'horoscope_gemini_fortune',
  },
  {
    signId: 'cancer',
    domainId: 'physical',
    labelX: 454,
    labelY: 696,
    // Bottom-right: compact inverted-Y cluster splitting cleanly at the Beehive fork
    coords: [
      [412, 660], // Tegmine (lower-left leg)
      [454, 578], // Asellus Borealis (upper stem)
      [454, 622], // Asellus Australis (central Beehive fork)
      [498, 664], // Acubens (lower-right leg)
      [452, 518], // Altarf (Keystone apex)
    ],
    customEdges: [
      [4, 1],
      [1, 2],
      [2, 0],
      [2, 3],
    ],
    keystoneTitle: 'Tidal Sanctuary',
    keystoneRule: 'KEYSTONE: +15% Summon & Companion Power, +12% Max Ward, and +105 HP carapace sustain.',
    keystonePct: { summonPowerPct: 15, wardPct: 12, hpPct: 8 },
    signatureHoroscopeId: 'horoscope_cancer_reliquary',
  },

  // ── MAGIC DOMAIN (Center Arch, x: 612..1188) ────────────────────────────
  {
    signId: 'leo',
    domainId: 'magic',
    labelX: 774,
    labelY: 438,
    // Top-left: sickle/mane curve on upper-right + lion torso and tail stretching left
    coords: [
      [848, 286], // Algenubi (sickle brow)
      [722, 342], // Zosma (upper haunch)
      [812, 330], // Algieba (mane curve)
      [668, 404], // Denebola (tail tip)
      [852, 386], // Regulus (Keystone radiant heart)
    ],
    customEdges: [
      [3, 1],
      [3, 4],
      [1, 2],
      [2, 0],
      [2, 4],
    ],
    keystoneTitle: 'Sovereign Heart',
    keystoneRule: 'KEYSTONE: +10% Attack, +15% Crit Multiplier, and +6% Max HP for relentless vanguard bursts.',
    keystonePct: { atkPct: 10, critMultPct: 15, hpPct: 6 },
    signatureHoroscopeId: 'horoscope_leo_sovereign',
  },
  {
    signId: 'libra',
    domainId: 'magic',
    labelX: 1052,
    labelY: 498,
    // Top-right: wide diamond/balance polygon with dangling lower pan
    coords: [
      [1014, 468], // Brachium (lower pan star)
      [1082, 440], // Zubenelhakrabi (lower-right diamond vertex)
      [1114, 384], // Zubenelgenubi (far-right diamond corner)
      [1048, 326], // Zubeneschamali (top balance apex)
      [988, 388],  // Derakrab (Keystone left beam star)
    ],
    customEdges: [
      [3, 4],
      [3, 2],
      [3, 1],
      [2, 1],
      [1, 0],
    ],
    keystoneTitle: 'Aegis Equilibrium',
    keystoneRule: 'KEYSTONE: +10% Ward Regen/Turn, +10% Status Resist, and balanced +18 DEF / +6 RES.',
    keystonePct: { wardRegenPct: 10, statusResistAdd: 10, wardPct: 10 },
    signatureHoroscopeId: 'horoscope_libra_equilibrium',
  },
  {
    signId: 'virgo',
    domainId: 'magic',
    labelX: 778,
    labelY: 688,
    // Bottom-left: branched Y-shaped maiden web rising toward upper branches
    coords: [
      [668, 606], // Zavijava (outstretched left arm)
      [756, 576], // Porrima (central waist junction)
      [778, 502], // Vindemiatrix (upper-left crown branch)
      [830, 638], // Heze (lower-right base connected to Magic Origin)
      [872, 518], // Spica (Keystone diamond jewel)
    ],
    customEdges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ],
    keystoneTitle: 'Prism Conduit',
    keystoneRule: 'KEYSTONE: +12% Elemental Damage, +12% Max Ward, and +10% Magic potency.',
    keystonePct: { elementalPct: 12, wardPct: 12, magPct: 10 },
    signatureHoroscopeId: 'horoscope_virgo_aegis',
  },
  {
    signId: 'scorpio',
    domainId: 'magic',
    labelX: 1084,
    labelY: 656,
    // Bottom-right: long curving spine descending from claws into the curled stinger hook
    coords: [
      [1134, 542], // Graffias (upper-right claw)
      [1024, 616], // Dschubba (mid-spine bend)
      [996, 668],  // Sargas (lower tail arc)
      [924, 642],  // Shaula (raised stinger hook)
      [1076, 572], // Antares (Keystone crimson heart)
    ],
    customEdges: [
      [0, 4],
      [4, 1],
      [1, 2],
      [2, 3],
    ],
    keystoneTitle: 'Hemorrhagic Pact',
    keystoneId: 'hemorrhagic_pact',
    keystoneRule:
      'KEYSTONE: Disables all direct Healing. Converts 40% of Bleed & True Damage dealt into uncapped Blood-Ward, plus +25% Bleed/True Damage.',
    keystonePct: { bleedTruePct: 25, atkPct: 8 },
    signatureHoroscopeId: 'horoscope_scorpio_antares',
  },

  // ── SUMMON DOMAIN (Right Arch, x: 1218..1766) ───────────────────────────
  {
    signId: 'sagittarius',
    domainId: 'summon',
    labelX: 1368,
    labelY: 458,
    // Top-left: teapot / drawn celestial bow-and-arrow pattern
    coords: [
      [1276, 344], // Alnasl (spout / arrowhead)
      [1360, 294], // Kaus Borealis (upper bow / lid)
      [1368, 356], // Kaus Media (bow grip / teapot heart)
      [1462, 326], // Nunki (upper handle)
      [1316, 422], // Kaus Australis (Keystone lower bow)
    ],
    customEdges: [
      [0, 1],
      [0, 4],
      [1, 2],
      [2, 3],
      [2, 4],
      [3, 4],
    ],
    keystoneTitle: 'Starbow Precision',
    keystoneRule: 'KEYSTONE: +8% Speed, +10% Armor Pierce, and twin +18 ATK / +18 MAG mastery.',
    keystonePct: { spdPct: 8, armorPiercePct: 10 },
    signatureHoroscopeId: 'horoscope_sagittarius_expedition',
  },
  {
    signId: 'capricorn',
    domainId: 'summon',
    labelX: 1620,
    labelY: 494,
    // Top-right: wide triangular / sea-goat boat loop
    coords: [
      [1520, 386], // Algedi (far-left horn tip)
      [1606, 388], // Dabih (dipping top ridge)
      [1644, 456], // Nashira (bottom keel)
      [1572, 434], // Omega (lower-left hull)
      [1714, 352], // Deneb Algedi (Keystone upper-right tail peak)
    ],
    customEdges: [
      [0, 1],
      [1, 4],
      [4, 2],
      [2, 3],
      [3, 0],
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
    labelX: 1370,
    labelY: 682,
    // Bottom-left: flowing water-bearer stream cascading outward from central jar
    coords: [
      [1270, 566], // Albali (left flowing bend)
      [1326, 528], // Sadachbia (upper-left arc)
      [1290, 640], // Skat (lower-left cascade tip)
      [1472, 574], // Sadalsuud (right outstretched stream)
      [1388, 526], // Sadalmelik (Keystone central water-jar star)
    ],
    customEdges: [
      [2, 0],
      [0, 1],
      [1, 4],
      [4, 3],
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
    // Bottom-right: two ribbons meeting at the bright V-knot Alrescha
    coords: [
      [1578, 562], // Fumalsamakah (north fish)
      [1544, 616], // Torcular (north ribbon)
      [1506, 666], // Alrescha (central V-knot)
      [1612, 642], // Kullat Nunu (east ribbon)
      [1706, 650], // Alpherg (Keystone east fish crown)
    ],
    customEdges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    keystoneTitle: 'Astral Dreamtide',
    keystoneRule:
      'KEYSTONE: +22% Summon & Companion Power, +12% Summon Speed, +12% Summon Crit, and supreme +6 RES sanctuary.',
    keystonePct: { summonPowerPct: 22, summonSpdPct: 12, summonCritAdd: 12, wardPct: 10 },
    signatureHoroscopeId: 'horoscope_pisces_dreamtide',
  },
];

// Build unified node definitions + constellation layouts
const originNodes: AstralLoomNodeDef[] = LOOM_SKY_DOMAINS.map((dom) => ({
  id: dom.originNodeId,
  kind: 'origin',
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
        ? 'Observatory horizon anchor of the Magic Sky. Automatically attuned for Omnimancer and Blood Mage.'
        : 'Monolith horizon anchor of the Summon Sky. Automatically attuned for Warden and Shadowmancer.',
}));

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
  const nodeIds: string[] = [];
  const internalEdges: Array<[string, string]> = [];

  branch.stars.forEach((star, idx) => {
    const [x, y] = placement.coords[idx];
    const isKeystone = star.isCapstone;
    nodeIds.push(star.id);
    constellationNodes.push({
      id: star.id,
      kind: isKeystone ? 'keystone' : 'star',
      domainId: placement.domainId,
      signId: placement.signId,
      name: isKeystone ? `${star.name} · ${placement.keystoneTitle}` : star.name,
      subtitle: isKeystone
        ? `${branch.glyph} ${branch.name} Astral Keystone · ${star.astronomicalDesignation.replace(' · Capstone', '')}`
        : `${branch.glyph} ${branch.name} · ${star.astronomicalDesignation}`,
      x,
      y,
      pointCost: isKeystone ? 2 : 1,
      accentHex: isKeystone ? '#FCD34D' : domain.accentHex,
      flatStats: star.stats,
      pctStats: isKeystone ? placement.keystonePct : undefined,
      keystoneId: isKeystone ? placement.keystoneId : undefined,
      keystoneTitle: isKeystone ? placement.keystoneTitle : undefined,
      keystoneRule: isKeystone ? placement.keystoneRule : undefined,
      lore: star.lore,
    });
    if (!placement.customEdges && idx > 0) {
      const edge: [string, string] = [branch.stars[idx - 1].id, star.id];
      internalEdges.push(edge);
      LOOM_EDGES.push(edge);
    }
  });

  if (placement.customEdges) {
    for (const [a, b] of placement.customEdges) {
      const edge: [string, string] = [branch.stars[a].id, branch.stars[b].id];
      internalEdges.push(edge);
      LOOM_EDGES.push(edge);
    }
  }

  if (placement.extraEdges) {
    for (const [a, b] of placement.extraEdges) {
      const edge: [string, string] = [branch.stars[a].id, branch.stars[b].id];
      internalEdges.push(edge);
      LOOM_EDGES.push(edge);
    }
  }

  LOOM_CONSTELLATIONS.push({
    signId: placement.signId,
    domainId: placement.domainId,
    name: branch.name,
    title: branch.title,
    glyph: branch.glyph,
    accentHex: domain.accentHex,
    labelX: placement.labelX,
    labelY: placement.labelY,
    starNodeIds: nodeIds,
    keystoneNodeId: branch.stars[branch.stars.length - 1].id,
    edges: internalEdges,
    signatureHoroscopeId: placement.signatureHoroscopeId,
  });
}

// Connect Horizon Origin Anchors upward to lower 1-pt stars, lower to upper constellations, and clean long-range cross-domain bridges
const SKY_BRIDGE_EDGES: Array<[string, string]> = [
  // Physical Domain loom threads (Aries, Taurus, Gemini, Cancer)
  ['origin_physical', 'gemini_tejat'],
  ['origin_physical', 'cancer_tegmine'],
  ['gemini_pollux', 'aries_sheratan'],
  ['gemini_castor', 'aries_botein'],
  ['cancer_altarf', 'taurus_ain'],
  ['aries_hamal', 'taurus_elnath'],

  // Magic Domain loom threads (Leo, Libra, Virgo, Scorpio)
  ['origin_magic', 'virgo_heze'],
  ['origin_magic', 'scorpio_sargas'],
  ['virgo_vindemiatrix', 'leo_denebola'],
  ['virgo_spica', 'leo_regulus'],
  ['scorpio_antares', 'libra_brachium'],
  ['leo_regulus', 'libra_upsilon'],

  // Summon Domain loom threads (Sagittarius, Capricorn, Aquarius, Pisces)
  ['origin_summon', 'aquarius_sadalsuud'],
  ['origin_summon', 'pisces_alrescha'],
  ['aquarius_sadalmelik', 'sagittarius_kaus_australis'],
  ['pisces_fumalsamakah', 'capricorn_omega'],
  ['sagittarius_nunki', 'capricorn_algedi'],

  // Long-range cross-domain bridges (2 per sector boundary for hybrid builds)
  ['taurus_alcyone', 'leo_denebola'],
  ['cancer_acubens', 'virgo_zavijava'],
  ['libra_zubenelgenubi', 'sagittarius_alnasl'],
  ['scorpio_graffias', 'aquarius_albali'],
];

for (const edge of SKY_BRIDGE_EDGES) {
  LOOM_EDGES.push(edge);
}

export const ALL_LOOM_NODES: AstralLoomNodeDef[] = [...originNodes, ...constellationNodes];

export const LOOM_NODE_BY_ID: Record<string, AstralLoomNodeDef> = Object.fromEntries(
  ALL_LOOM_NODES.map((n) => [n.id, n])
);

export const LOOM_CONSTELLATION_BY_SIGN: Record<ZodiacSignId, AstralLoomConstellationLayout> =
  Object.fromEntries(LOOM_CONSTELLATIONS.map((c) => [c.signId, c])) as Record<
    ZodiacSignId,
    AstralLoomConstellationLayout
  >;

export const TOTAL_LOOM_STARS = constellationNodes.length; // 60 stars across 12 constellations
export const MAX_LOOM_POINTS_NEEDED =
  constellationNodes.reduce((sum, n) => sum + n.pointCost, 0) + 2; // 72 stars + 2 non-home origins = 74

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
    focusedNodeId: originId,
  };
}

/**
 * Safely migrates legacy Zodiac Constellation Tree + Astral Keystones Web saves
 * into the unified Zodiac Astral Loom, refunding/converting previously spent points
 * and legacy Astral Glyphs while guaranteeing every hero starts anchored to their class
 * Origin Anchor with at least 1 Astral Point.
 */
export function migrateAndSanitizeAstralLoomState(
  hero: Pick<
    HeroBuildState,
    'archetype' | 'zodiacAstralLoom' | 'zodiacConstellation' | 'astralConstellation'
  >
): ZodiacAstralLoomState {
  const archetype = hero.archetype ?? 'warrior';
  const homeOriginId = getClassOriginNodeId(archetype);
  const raw = hero.zodiacAstralLoom;

  // Already migrated? Sanitize cleanly
  if (raw && typeof raw === 'object' && raw.migratedFromLegacy) {
    return sanitizeAstralLoomState(raw, archetype);
  }

  // Detect any legacy points/nodes from old save keys
  const legacyZodiac = sanitizeZodiacConstellationState(hero.zodiacConstellation);
  const legacyAstral = sanitizeAstralConstellationState(hero.astralConstellation);

  const legacyZodiacSpent = computeSpentZodiacStarPoints(legacyZodiac);
  const legacyAstralNonCore = legacyAstral.unlockedNodeIds.filter((id) => id !== 'core_origin');
  const legacyAstralBonusPts = legacyAstralNonCore.reduce((sum, id) => {
    const def = ASTRAL_CONSTELLATION_NODE_MAP[id];
    if (!def) return sum;
    return sum + (def.kind === 'keystone' ? 3 : def.kind === 'rare' || def.kind === 'glyph_socket' ? 2 : 1);
  }, 0);

  const migratedHoroscopes = new Set<string>(STARTER_HOROSCOPE_IDS);
  for (const glyphId of legacyAstral.unlockedGlyphIds) {
    const mapped = LEGACY_GLYPH_TO_HOROSCOPE[glyphId];
    if (mapped && mapped in HOROSCOPE_BY_ID) {
      migratedHoroscopes.add(mapped);
    }
  }
  // If the player had completed any legacy Zodiac sign, also preserve its signature Horoscope in their collection
  const legacyZodiacSet = new Set(legacyZodiac.unlockedStarIds);
  for (const layout of LOOM_CONSTELLATIONS) {
    if (layout.starNodeIds.every((id) => legacyZodiacSet.has(id))) {
      migratedHoroscopes.add(layout.signatureHoroscopeId);
    }
  }

  // Refund legacy spent points cleanly into the unified Astral Point pool
  // (Legacy Zodiac points already come from level/tier/realms formula, while legacy Astral Web Stygian Shard nodes
  // convert into bonus Astral Points so veterans keep 100% of their extra progression!)
  const existingBonus =
    typeof raw?.migratedBonusPoints === 'number' && Number.isFinite(raw.migratedBonusPoints)
      ? Math.max(0, Math.floor(raw.migratedBonusPoints))
      : 0;

  const bonusFromLegacy = Math.max(existingBonus, legacyAstralBonusPts);
  const preservedOwned = Array.isArray(raw?.ownedHoroscopeIds)
    ? raw.ownedHoroscopeIds.filter((id): id is string => typeof id === 'string' && id in HOROSCOPE_BY_ID)
    : [];
  for (const id of preservedOwned) migratedHoroscopes.add(id);

  // Start cleanly anchored at the hero's class Origin Anchor with all refunded points ready to weave
  // (Note: if legacyZodiacSpent > 0, leaving unlockedNodeIds at [homeOriginId] naturally refunds 100% of those points into availablePoints!)
  void legacyZodiacSpent;

  return sanitizeAstralLoomState(
    {
      unlockedNodeIds: [homeOriginId],
      ownedHoroscopeIds: Array.from(migratedHoroscopes),
      socketedHoroscopeIds: Array.isArray(raw?.socketedHoroscopeIds) ? raw.socketedHoroscopeIds : [],
      migratedBonusPoints: bonusFromLegacy,
      migratedFromLegacy: true,
      focusedNodeId: homeOriginId,
    },
    archetype
  );
}

export function sanitizeAstralLoomState(
  raw: Partial<ZodiacAstralLoomState> | null | undefined,
  archetype: ArchetypeId = 'warrior'
): ZodiacAstralLoomState {
  const homeOriginId = getClassOriginNodeId(archetype);
  const validNodeSet = new Set<string>([homeOriginId]);

  if (Array.isArray(raw?.unlockedNodeIds)) {
    for (const id of raw.unlockedNodeIds) {
      if (typeof id === 'string' && id in LOOM_NODE_BY_ID) {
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

  const migratedBonusPoints =
    typeof raw?.migratedBonusPoints === 'number' && Number.isFinite(raw.migratedBonusPoints)
      ? Math.max(0, Math.min(MAX_LOOM_POINTS_NEEDED, Math.floor(raw.migratedBonusPoints)))
      : 0;

  return {
    unlockedNodeIds: Array.from(connected),
    ownedHoroscopeIds: Array.from(ownedSet),
    socketedHoroscopeIds,
    migratedBonusPoints,
    migratedFromLegacy: true,
    focusedNodeId,
  };
}

/**
 * Point Economy:
 * - Players earn 1 Astral Point every Tier (Tier 1 = 1 starting pt ... Tier 10 = 10 pts).
 * - At Tier 10, players also earn +1 Astral Point every 2 levels up to Level 250,
 *   ensuring 100% of all nodes in the Zodiac Astral Loom are attainable.
 */
export function computeTotalAstralLoomPoints(
  hero: Pick<
    HeroBuildState,
    'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacAstralLoom' | 'archetype' | 'zodiacConstellation' | 'astralConstellation'
  >
): number {
  const state = migrateAndSanitizeAstralLoomState(hero);
  const level = Math.max(1, Math.floor(hero.level || 1));
  const tier = Math.max(1, Math.floor(hero.tier || 1));
  const tierPoints = Math.min(10, tier);
  const tier10LevelPoints = tier >= 10 ? Math.floor(Math.min(250, level) / 2) : 0;
  const baseEarned = tierPoints + tier10LevelPoints;
  const total = baseEarned + (state.migratedBonusPoints ?? 0);
  return Math.min(MAX_LOOM_POINTS_NEEDED, Math.max(1, total));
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

  const hasNeighbor = getLoomNodeNeighbors(nodeId).some((n) => unlocked.has(n));
  if (!hasNeighbor) {
    return {
      ok: false,
      reason: 'Connect from an adjacent glowing star or Origin Anchor first.',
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
  activeKeystones: AstralKeystoneId[];
  completedSignIds: ZodiacSignId[];
  unlockedHoroscopeSlotCount: number;
  socketedHoroscopeIds: (string | null)[];
  unlockedNodeCount: number;
  unlockedStarCount: number;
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
  const activeKeystones: AstralKeystoneId[] = [];
  let unlockedStarCount = 0;

  // 1. Sum unlocked Loom nodes (Origins, Stars, Astral Keystones)
  for (const nodeId of unlockedSet) {
    const def = LOOM_NODE_BY_ID[nodeId];
    if (!def) continue;
    if (def.kind !== 'origin') unlockedStarCount += 1;

    if (def.flatStats.hp) flat.hp += def.flatStats.hp;
    if (def.flatStats.atk) flat.atk += def.flatStats.atk;
    if (def.flatStats.mag) flat.mag += def.flatStats.mag;
    if (def.flatStats.def) flat.def += def.flatStats.def;
    if (def.flatStats.res) flat.res += def.flatStats.res;
    if (def.flatStats.spd) flat.spd += def.flatStats.spd;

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
    }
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

  const pts = computeAvailableAstralLoomPoints(hero);

  const summaryParts: string[] = [];
  if (flat.hp > 0) summaryParts.push(`+${flat.hp} HP`);
  if (flat.atk > 0) summaryParts.push(`+${flat.atk} ATK`);
  if (flat.mag > 0) summaryParts.push(`+${flat.mag} MAG`);
  if (flat.def > 0) summaryParts.push(`+${flat.def} DEF`);
  if (flat.res > 0) summaryParts.push(`+${flat.res} RES`);
  if (flat.spd > 0) summaryParts.push(`+${flat.spd} SPD`);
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
    activeKeystones,
    completedSignIds,
    unlockedHoroscopeSlotCount: completedSignIds.length,
    socketedHoroscopeIds: state.socketedHoroscopeIds,
    unlockedNodeCount: unlockedSet.size,
    unlockedStarCount,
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
  if (def.flatStats.hp) out.push(`+${def.flatStats.hp} Flat HP`);
  if (def.flatStats.atk) out.push(`+${def.flatStats.atk} Flat ATK`);
  if (def.flatStats.mag) out.push(`+${def.flatStats.mag} Flat MAG`);
  if (def.flatStats.def) out.push(`+${def.flatStats.def} Flat DEF`);
  if (def.flatStats.res) out.push(`+${def.flatStats.res} Flat RES`);
  if (def.flatStats.spd) out.push(`+${def.flatStats.spd} Flat SPD`);
  const p = def.pctStats;
  if (p) {
    if (p.atkPct) out.push(`+${p.atkPct}% ATK`);
    if (p.magPct) out.push(`+${p.magPct}% MAG`);
    if (p.defPct) out.push(`+${p.defPct}% DEF`);
    if (p.spdPct) out.push(`+${p.spdPct}% SPD`);
    if (p.hpPct) out.push(`+${p.hpPct}% Max HP`);
    if (p.wardPct) out.push(`+${p.wardPct}% Max Ward`);
    if (p.manaPct) out.push(`+${p.manaPct}% Max Resource`);
    if (p.critAdd) out.push(`+${p.critAdd}% Crit`);
    if (p.critMultPct) out.push(`+${p.critMultPct}% Crit Mult`);
    if (p.elementalPct) out.push(`+${p.elementalPct}% Elemental DMG`);
    if (p.bleedTruePct) out.push(`+${p.bleedTruePct}% Bleed/True DMG`);
    if (p.summonPowerPct) out.push(`+${p.summonPowerPct}% Summon DMG`);
    if (p.summonSpdPct) out.push(`+${p.summonSpdPct}% Summon SPD`);
    if (p.summonCritAdd) out.push(`+${p.summonCritAdd}% Summon Crit`);
    if (p.parryBlockAdd) out.push(`+${p.parryBlockAdd}% Parry/Block`);
    if (p.wardRegenPct) out.push(`+${p.wardRegenPct}% Ward Regen`);
    if (p.statusResistAdd) out.push(`+${p.statusResistAdd}% Status Resist`);
    if (p.armorPiercePct) out.push(`+${p.armorPiercePct}% Armor Pierce`);
  }
  return out;
}

// Re-export star map lookup helper for compatibility
export { ZODIAC_STAR_BY_ID };
