import type { HeroBuildState, ZodiacConstellationState, ZodiacSignId } from '../types/game';

export type ZodiacElement = 'Fire' | 'Earth' | 'Air' | 'Water';

export type ZodiacFlatStatKey = 'hp' | 'atk' | 'mag' | 'def' | 'res' | 'spd';

export interface ZodiacFlatStats {
  hp: number;
  atk: number;
  mag: number;
  def: number;
  res: number;
  spd: number;
}

export interface ZodiacStarNodeDef {
  id: string;
  signId: ZodiacSignId;
  order: 1 | 2 | 3 | 4 | 5;
  name: string;
  astronomicalDesignation: string;
  isCapstone: boolean;
  pointCost: number;
  requiresStarId: string | null;
  /** Local star-chain canvas coordinates (0..420 x 0..240) for authentic constellation rendering */
  localX: number;
  localY: number;
  /** Flat stat bonuses strictly feeding Base -> Flat layer (never crit mult or % DR bypass) */
  stats: Partial<ZodiacFlatStats>;
  lore: string;
}

export interface ZodiacSignBranchDef {
  id: ZodiacSignId;
  name: string;
  title: string;
  glyph: string;
  element: ZodiacElement;
  accentHex: string;
  secondaryHex: string;
  statFocus: ZodiacFlatStatKey[];
  eclipticAngleDeg: number; // 0..330 in 30-deg increments around the Celestial Wheel
  summary: string;
  stars: ZodiacStarNodeDef[];
  /** Extra authentic constellation line pairs (indices into stars) beyond sequential chain */
  extraConstellationEdges?: Array<[number, number]>;
}

export const ZODIAC_SIGN_ORDER: ZodiacSignId[] = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
];

export const ZODIAC_BRANCHES: ZodiacSignBranchDef[] = [
  {
    id: 'aries',
    name: 'Aries',
    title: 'The Celestial Ram',
    glyph: '♈',
    element: 'Fire',
    accentHex: '#F97316',
    secondaryHex: '#FDBA74',
    statFocus: ['atk', 'spd', 'hp'],
    eclipticAngleDeg: -90,
    summary: 'Relentless vanguard arc forging sharp +Flat ATK and +Flat SPD momentum.',
    stars: [
      {
        id: 'aries_sheratan',
        signId: 'aries',
        order: 1,
        name: 'Sheratan',
        astronomicalDesignation: 'Beta Arietis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 70,
        localY: 162,
        stats: { atk: 8 },
        lore: 'The gleaming twin horn that heralds the first strike of the Ram.',
      },
      {
        id: 'aries_mesarthim',
        signId: 'aries',
        order: 2,
        name: 'Mesarthim',
        astronomicalDesignation: 'Gamma Arietis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aries_sheratan',
        localX: 136,
        localY: 118,
        stats: { atk: 6, spd: 2 },
        lore: 'A paired white beacon quickening martial footwork.',
      },
      {
        id: 'aries_41_arietis',
        signId: 'aries',
        order: 3,
        name: 'Bharani',
        astronomicalDesignation: '41 Arietis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aries_mesarthim',
        localX: 214,
        localY: 88,
        stats: { atk: 12, hp: 20 },
        lore: 'Radiant blue giant hardening the Ram’s charging flank.',
      },
      {
        id: 'aries_botein',
        signId: 'aries',
        order: 4,
        name: 'Botein',
        astronomicalDesignation: 'Delta Arietis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aries_41_arietis',
        localX: 294,
        localY: 124,
        stats: { atk: 14, spd: 3 },
        lore: 'Orange star along the Ram’s spine driving relentless tempo.',
      },
      {
        id: 'aries_hamal',
        signId: 'aries',
        order: 5,
        name: 'Hamal',
        astronomicalDesignation: 'Alpha Arietis · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'aries_botein',
        localX: 356,
        localY: 76,
        stats: { atk: 26, spd: 6, hp: 40 },
        lore: 'Crown star of Aries — ignites decisive physical power and vanguard speed.',
      },
    ],
  },
  {
    id: 'taurus',
    name: 'Taurus',
    title: 'The Iron Bull',
    glyph: '♉',
    element: 'Earth',
    accentHex: '#D97706',
    secondaryHex: '#FDE68A',
    statFocus: ['hp', 'def', 'atk'],
    eclipticAngleDeg: -60,
    summary: 'Unbreakable earthen horn anchoring massive +Flat HP and +Flat DEF for Guard builds.',
    stars: [
      {
        id: 'taurus_prima_hyadum',
        signId: 'taurus',
        order: 1,
        name: 'Prima Hyadum',
        astronomicalDesignation: 'Gamma Tauri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 64,
        localY: 152,
        stats: { hp: 35 },
        lore: 'Vertex of the Hyades cluster fortifying mortal endurance.',
      },
      {
        id: 'taurus_ain',
        signId: 'taurus',
        order: 2,
        name: 'Ain',
        astronomicalDesignation: 'Epsilon Tauri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'taurus_prima_hyadum',
        localX: 138,
        localY: 96,
        stats: { def: 6, hp: 25 },
        lore: 'The northern eye of the Bull, steady against crushing blows.',
      },
      {
        id: 'taurus_alcyone',
        signId: 'taurus',
        order: 3,
        name: 'Alcyone',
        astronomicalDesignation: 'Eta Tauri (Pleiades)',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'taurus_ain',
        localX: 214,
        localY: 66,
        stats: { def: 9, hp: 40 },
        lore: 'Brightest of the Seven Sisters, tempering armor and resolve.',
      },
      {
        id: 'taurus_elnath',
        signId: 'taurus',
        order: 4,
        name: 'Elnath',
        astronomicalDesignation: 'Beta Tauri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'taurus_alcyone',
        localX: 294,
        localY: 108,
        stats: { def: 12, atk: 10 },
        lore: 'The butting horn-tip uniting heavy plating with counterforce.',
      },
      {
        id: 'taurus_aldebaran',
        signId: 'taurus',
        order: 5,
        name: 'Aldebaran',
        astronomicalDesignation: 'Alpha Tauri · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'taurus_elnath',
        localX: 354,
        localY: 158,
        stats: { hp: 110, def: 22, atk: 12 },
        lore: 'Royal fiery eye of Taurus — grants titanic vitality and Defense for Physical/Bleed/Poison mitigation and Guard.',
      },
    ],
    extraConstellationEdges: [[0, 4]],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    title: 'The Astral Twins',
    glyph: '♊',
    element: 'Air',
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    statFocus: ['spd', 'atk', 'mag'],
    eclipticAngleDeg: -30,
    summary: 'Dual-star symmetry delivering +Flat SPD alongside twin +Flat ATK and +Flat MAG.',
    stars: [
      {
        id: 'gemini_tejat',
        signId: 'gemini',
        order: 1,
        name: 'Tejat',
        astronomicalDesignation: 'Mu Geminorum',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 66,
        localY: 174,
        stats: { spd: 3 },
        lore: 'Swift footstep of the northern twin.',
      },
      {
        id: 'gemini_mebsuta',
        signId: 'gemini',
        order: 2,
        name: 'Mebsuta',
        astronomicalDesignation: 'Epsilon Geminorum',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'gemini_tejat',
        localX: 142,
        localY: 116,
        stats: { atk: 6, mag: 6 },
        lore: 'Outstretched star balancing steel and spellcraft.',
      },
      {
        id: 'gemini_alhena',
        signId: 'gemini',
        order: 3,
        name: 'Alhena',
        astronomicalDesignation: 'Gamma Geminorum',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'gemini_mebsuta',
        localX: 214,
        localY: 168,
        stats: { spd: 4, atk: 8 },
        lore: 'Bright mark of the southern twin accelerating every turn.',
      },
      {
        id: 'gemini_castor',
        signId: 'gemini',
        order: 4,
        name: 'Castor',
        astronomicalDesignation: 'Alpha Geminorum',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'gemini_alhena',
        localX: 288,
        localY: 74,
        stats: { mag: 10, spd: 4 },
        lore: 'Sextuple star system channeling arcane cadence.',
      },
      {
        id: 'gemini_pollux',
        signId: 'gemini',
        order: 5,
        name: 'Pollux',
        astronomicalDesignation: 'Beta Geminorum · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'gemini_castor',
        localX: 356,
        localY: 118,
        stats: { spd: 10, atk: 18, mag: 18 },
        lore: 'Immortal golden twin of Gemini — crowns hybrid tempo and first-strike mastery.',
      },
    ],
    extraConstellationEdges: [[1, 3]],
  },
  {
    id: 'cancer',
    name: 'Cancer',
    title: 'The Tide Carapace',
    glyph: '♋',
    element: 'Water',
    accentHex: '#2DD4BF',
    secondaryHex: '#99F6E4',
    statFocus: ['hp', 'res', 'def'],
    eclipticAngleDeg: 0,
    summary: 'Sheltered tidal constellation reinforcing +Flat HP, +Flat RES (Heal/Ward/Cleanse), and +Flat DEF.',
    stars: [
      {
        id: 'cancer_tegmine',
        signId: 'cancer',
        order: 1,
        name: 'Tegmine',
        astronomicalDesignation: 'Zeta Cancri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 74,
        localY: 166,
        stats: { hp: 30 },
        lore: 'Outer shell star steadying life essence under siege.',
      },
      {
        id: 'cancer_asellus_borealis',
        signId: 'cancer',
        order: 2,
        name: 'Asellus Borealis',
        astronomicalDesignation: 'Gamma Cancri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'cancer_tegmine',
        localX: 158,
        localY: 84,
        stats: { res: 2, hp: 25 },
        lore: 'Northern sentinel of the Beehive starlight.',
      },
      {
        id: 'cancer_asellus_australis',
        signId: 'cancer',
        order: 3,
        name: 'Asellus Australis',
        astronomicalDesignation: 'Delta Cancri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'cancer_asellus_borealis',
        localX: 214,
        localY: 128,
        stats: { def: 6, res: 2 },
        lore: 'Southern hinge pairing physical guard with spellwarding.',
      },
      {
        id: 'cancer_acubens',
        signId: 'cancer',
        order: 4,
        name: 'Acubens',
        astronomicalDesignation: 'Alpha Cancri',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'cancer_asellus_australis',
        localX: 294,
        localY: 168,
        stats: { hp: 45, def: 8 },
        lore: 'Pincer star anchoring the Crab’s defensive stance.',
      },
      {
        id: 'cancer_altarf',
        signId: 'cancer',
        order: 5,
        name: 'Altarf',
        astronomicalDesignation: 'Beta Cancri · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'cancer_acubens',
        localX: 356,
        localY: 102,
        stats: { hp: 105, res: 5, def: 14 },
        lore: 'Brightest star of Cancer — bolsters max HP, Defense, and Resistance-scaled Heal/Ward/Cleanse.',
      },
    ],
    extraConstellationEdges: [[0, 2]],
  },
  {
    id: 'leo',
    name: 'Leo',
    title: 'The Solar Lion',
    glyph: '♌',
    element: 'Fire',
    accentHex: '#FACC15',
    secondaryHex: '#FEF08A',
    statFocus: ['atk', 'hp', 'def'],
    eclipticAngleDeg: 30,
    summary: 'Regal sickle of stars bestowing commanding +Flat ATK, +Flat HP, and proud +Flat DEF.',
    stars: [
      {
        id: 'leo_algenubi',
        signId: 'leo',
        order: 1,
        name: 'Algenubi',
        astronomicalDesignation: 'Epsilon Leonis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 74,
        localY: 82,
        stats: { atk: 8 },
        lore: 'Crown of the Lion’s brow sharpening ferocious strikes.',
      },
      {
        id: 'leo_zosma',
        signId: 'leo',
        order: 2,
        name: 'Zosma',
        astronomicalDesignation: 'Delta Leonis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'leo_algenubi',
        localX: 150,
        localY: 112,
        stats: { hp: 30, atk: 6 },
        lore: 'Golden flank fortifying royal staying power.',
      },
      {
        id: 'leo_algieba',
        signId: 'leo',
        order: 3,
        name: 'Algieba',
        astronomicalDesignation: 'Gamma Leonis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'leo_zosma',
        localX: 214,
        localY: 74,
        stats: { atk: 12, def: 6 },
        lore: 'Twin golden mane-stars radiating martial majesty.',
      },
      {
        id: 'leo_denebola',
        signId: 'leo',
        order: 4,
        name: 'Denebola',
        astronomicalDesignation: 'Beta Leonis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'leo_algieba',
        localX: 298,
        localY: 126,
        stats: { atk: 14, spd: 3 },
        lore: 'Tail of the Lion whipping into sudden lunges.',
      },
      {
        id: 'leo_regulus',
        signId: 'leo',
        order: 5,
        name: 'Regulus',
        astronomicalDesignation: 'Alpha Leonis · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'leo_denebola',
        localX: 356,
        localY: 164,
        stats: { atk: 28, hp: 70, def: 10 },
        lore: 'Heart of the Lion — sovereign Royal Star conferring peerless flat ATK and battlefield poise.',
      },
    ],
    extraConstellationEdges: [[1, 4]],
  },
  {
    id: 'virgo',
    name: 'Virgo',
    title: 'The Astral Maiden',
    glyph: '♍',
    element: 'Earth',
    accentHex: '#34D399',
    secondaryHex: '#A7F3D0',
    statFocus: ['mag', 'res', 'spd'],
    eclipticAngleDeg: 60,
    summary: 'Refined arcane harvest amplifying +Flat MAG, +Flat RES, and crisp +Flat SPD.',
    stars: [
      {
        id: 'virgo_zavijava',
        signId: 'virgo',
        order: 1,
        name: 'Zavijava',
        astronomicalDesignation: 'Beta Virginis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 66,
        localY: 132,
        stats: { mag: 8 },
        lore: 'Cornerstone of the Maiden’s measured incantations.',
      },
      {
        id: 'virgo_porrima',
        signId: 'virgo',
        order: 2,
        name: 'Porrima',
        astronomicalDesignation: 'Gamma Virginis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'virgo_zavijava',
        localX: 144,
        localY: 120,
        stats: { res: 2, mag: 6 },
        lore: 'Binary star of prophecy harmonizing Magic and Resistance.',
      },
      {
        id: 'virgo_vindemiatrix',
        signId: 'virgo',
        order: 3,
        name: 'Vindemiatrix',
        astronomicalDesignation: 'Epsilon Virginis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'virgo_porrima',
        localX: 214,
        localY: 68,
        stats: { mag: 10, spd: 3 },
        lore: 'Vintage star accelerating spell weaving and Elemental Triads.',
      },
      {
        id: 'virgo_heze',
        signId: 'virgo',
        order: 4,
        name: 'Heze',
        astronomicalDesignation: 'Zeta Virginis',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'virgo_vindemiatrix',
        localX: 288,
        localY: 118,
        stats: { res: 3, mag: 12 },
        lore: 'Luminous conduit purifying Ward and Cleanse output.',
      },
      {
        id: 'virgo_spica',
        signId: 'virgo',
        order: 5,
        name: 'Spica',
        astronomicalDesignation: 'Alpha Virginis · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'virgo_heze',
        localX: 356,
        localY: 162,
        stats: { mag: 26, res: 6, spd: 5 },
        lore: 'Blue-white diamond of Virgo — empowers high-tier Magic Spells and Resistance-scaled support.',
      },
    ],
    extraConstellationEdges: [[1, 3]],
  },
  {
    id: 'libra',
    name: 'Libra',
    title: 'The Scales of Balance',
    glyph: '♎',
    element: 'Air',
    accentHex: '#22D3EE',
    secondaryHex: '#A5F3FC',
    statFocus: ['def', 'res', 'hp'],
    eclipticAngleDeg: 90,
    summary: 'Equilibrium of both defensive domains: paired +Flat DEF and +Flat RES with steady +Flat HP.',
    stars: [
      {
        id: 'libra_brachium',
        signId: 'libra',
        order: 1,
        name: 'Brachium',
        astronomicalDesignation: 'Sigma Librae',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 68,
        localY: 172,
        stats: { def: 6 },
        lore: 'Lower counterweight anchoring physical poise.',
      },
      {
        id: 'libra_zubenelhakrabi',
        signId: 'libra',
        order: 2,
        name: 'Zubenelhakrabi',
        astronomicalDesignation: 'Gamma Librae',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'libra_brachium',
        localX: 142,
        localY: 112,
        stats: { res: 2, def: 5 },
        lore: 'Fulcrum star weighing physical and astral threats alike.',
      },
      {
        id: 'libra_zubenelgenubi',
        signId: 'libra',
        order: 3,
        name: 'Zubenelgenubi',
        astronomicalDesignation: 'Alpha Librae',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'libra_zubenelhakrabi',
        localX: 214,
        localY: 150,
        stats: { def: 8, res: 2 },
        lore: 'Southern scale guarding against both blades and curses.',
      },
      {
        id: 'libra_zubeneschamali',
        signId: 'libra',
        order: 4,
        name: 'Zubeneschamali',
        astronomicalDesignation: 'Beta Librae',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'libra_zubenelgenubi',
        localX: 288,
        localY: 74,
        stats: { res: 3, spd: 4 },
        lore: 'Emerald-tinted northern scale steadying Guard and Ward timing.',
      },
      {
        id: 'libra_upsilon',
        signId: 'libra',
        order: 5,
        name: 'Derakrab',
        astronomicalDesignation: 'Upsilon Librae · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'libra_zubeneschamali',
        localX: 356,
        localY: 122,
        stats: { def: 18, res: 6, hp: 55 },
        lore: 'Balanced apex of Libra — harmonizes Defense and Resistance for all-domain survival.',
      },
    ],
    extraConstellationEdges: [[1, 3]],
  },
  {
    id: 'scorpio',
    name: 'Scorpio',
    title: 'The Crimson Scorpion',
    glyph: '♏',
    element: 'Water',
    accentHex: '#FB7185',
    secondaryHex: '#FECDD3',
    statFocus: ['atk', 'spd', 'res'],
    eclipticAngleDeg: 120,
    summary: 'Lethal curved stinger granting peak +Flat ATK and lethal +Flat SPD initiative.',
    stars: [
      {
        id: 'scorpio_graffias',
        signId: 'scorpio',
        order: 1,
        name: 'Graffias',
        astronomicalDesignation: 'Beta Scorpii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 68,
        localY: 80,
        stats: { atk: 9 },
        lore: 'Claw star honed for ruthless openings.',
      },
      {
        id: 'scorpio_dschubba',
        signId: 'scorpio',
        order: 2,
        name: 'Dschubba',
        astronomicalDesignation: 'Delta Scorpii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'scorpio_graffias',
        localX: 132,
        localY: 118,
        stats: { spd: 3, atk: 7 },
        lore: 'Crown of the Scorpion coiled to strike before foes react.',
      },
      {
        id: 'scorpio_sargas',
        signId: 'scorpio',
        order: 3,
        name: 'Sargas',
        astronomicalDesignation: 'Theta Scorpii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'scorpio_dschubba',
        localX: 214,
        localY: 174,
        stats: { atk: 12, res: 2 },
        lore: 'Southern curve of the tail steeled against dark curses.',
      },
      {
        id: 'scorpio_shaula',
        signId: 'scorpio',
        order: 4,
        name: 'Shaula',
        astronomicalDesignation: 'Lambda Scorpii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'scorpio_sargas',
        localX: 300,
        localY: 154,
        stats: { atk: 15, spd: 4 },
        lore: 'The raised stinger star delivering blistering execution tempo.',
      },
      {
        id: 'scorpio_antares',
        signId: 'scorpio',
        order: 5,
        name: 'Antares',
        astronomicalDesignation: 'Alpha Scorpii · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'scorpio_shaula',
        localX: 356,
        localY: 88,
        stats: { atk: 30, spd: 7, hp: 35 },
        lore: 'Crimson supergiant heart of Scorpio — apex flat Attack and predator speed.',
      },
    ],
  },
  {
    id: 'sagittarius',
    name: 'Sagittarius',
    title: 'The Celestial Archer',
    glyph: '♐',
    element: 'Fire',
    accentHex: '#A78BFA',
    secondaryHex: '#DDD6FE',
    statFocus: ['spd', 'atk', 'mag'],
    eclipticAngleDeg: 150,
    summary: 'Drawn star-bow granting swift +Flat SPD alongside dual +Flat ATK and +Flat MAG precision.',
    stars: [
      {
        id: 'sagittarius_alnasl',
        signId: 'sagittarius',
        order: 1,
        name: 'Alnasl',
        astronomicalDesignation: 'Gamma Sagittarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 66,
        localY: 138,
        stats: { spd: 3, atk: 5 },
        lore: 'Arrowhead star sighting weaknesses across the battlefield.',
      },
      {
        id: 'sagittarius_kaus_borealis',
        signId: 'sagittarius',
        order: 2,
        name: 'Kaus Borealis',
        astronomicalDesignation: 'Lambda Sagittarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'sagittarius_alnasl',
        localX: 144,
        localY: 74,
        stats: { mag: 8, spd: 2 },
        lore: 'Northern bow-tip humming with astral tension.',
      },
      {
        id: 'sagittarius_kaus_media',
        signId: 'sagittarius',
        order: 3,
        name: 'Kaus Media',
        astronomicalDesignation: 'Delta Sagittarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'sagittarius_kaus_borealis',
        localX: 214,
        localY: 122,
        stats: { atk: 10, mag: 8 },
        lore: 'Grip of the Archer’s bow channeling hybrid volleys.',
      },
      {
        id: 'sagittarius_nunki',
        signId: 'sagittarius',
        order: 4,
        name: 'Nunki',
        astronomicalDesignation: 'Sigma Sagittarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'sagittarius_kaus_media',
        localX: 292,
        localY: 94,
        stats: { spd: 4, mag: 12 },
        lore: 'Ancient Babylonian star of celestial navigation and swift casts.',
      },
      {
        id: 'sagittarius_kaus_australis',
        signId: 'sagittarius',
        order: 5,
        name: 'Kaus Australis',
        astronomicalDesignation: 'Epsilon Sagittarii · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'sagittarius_nunki',
        localX: 356,
        localY: 162,
        stats: { atk: 18, mag: 18, spd: 9 },
        lore: 'Brightest star of Sagittarius — unites rapid initiative with twin martial and arcane power.',
      },
    ],
    extraConstellationEdges: [[0, 2]],
  },
  {
    id: 'capricorn',
    name: 'Capricorn',
    title: 'The Stone Sea-Goat',
    glyph: '♑',
    element: 'Earth',
    accentHex: '#EAB308',
    secondaryHex: '#FEF08A',
    statFocus: ['def', 'hp', 'res'],
    eclipticAngleDeg: 180,
    summary: 'Mountain-forged triangle delivering the tree’s highest +Flat DEF, stout +Flat HP, and +Flat RES.',
    stars: [
      {
        id: 'capricorn_algedi',
        signId: 'capricorn',
        order: 1,
        name: 'Algedi',
        astronomicalDesignation: 'Alpha Capricorni',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 68,
        localY: 84,
        stats: { def: 7 },
        lore: 'Twin horn star setting an unyielding defensive line.',
      },
      {
        id: 'capricorn_dabih',
        signId: 'capricorn',
        order: 2,
        name: 'Dabih',
        astronomicalDesignation: 'Beta Capricorni',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'capricorn_algedi',
        localX: 138,
        localY: 140,
        stats: { hp: 35, def: 6 },
        lore: 'Golden star reinforcing plate and bone alike.',
      },
      {
        id: 'capricorn_nashira',
        signId: 'capricorn',
        order: 3,
        name: 'Nashira',
        astronomicalDesignation: 'Gamma Capricorni',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'capricorn_dabih',
        localX: 222,
        localY: 166,
        stats: { res: 2, def: 9 },
        lore: 'Bearer of endurance guarding against lingering afflictions.',
      },
      {
        id: 'capricorn_omega',
        signId: 'capricorn',
        order: 4,
        name: 'Baten Algiedi',
        astronomicalDesignation: 'Omega Capricorni',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'capricorn_nashira',
        localX: 294,
        localY: 122,
        stats: { hp: 50, def: 11 },
        lore: 'Deep bastion star shrugging off Bleed, Poison, and heavy strikes.',
      },
      {
        id: 'capricorn_deneb_algedi',
        signId: 'capricorn',
        order: 5,
        name: 'Deneb Algedi',
        astronomicalDesignation: 'Delta Capricorni · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'capricorn_omega',
        localX: 356,
        localY: 82,
        stats: { def: 24, hp: 95, res: 4 },
        lore: 'Tail star of Capricorn — pinnacle flat Defense to fuel Guard and survive boss onslaughts.',
      },
    ],
    extraConstellationEdges: [[0, 4]],
  },
  {
    id: 'aquarius',
    name: 'Aquarius',
    title: 'The Astral Water-Bearer',
    glyph: '♒',
    element: 'Air',
    accentHex: '#60A5FA',
    secondaryHex: '#BFDBFE',
    statFocus: ['mag', 'spd', 'res'],
    eclipticAngleDeg: 210,
    summary: 'Cascading star-stream unleashing peak +Flat MAG, swift +Flat SPD, and +Flat RES.',
    stars: [
      {
        id: 'aquarius_albali',
        signId: 'aquarius',
        order: 1,
        name: 'Albali',
        astronomicalDesignation: 'Epsilon Aquarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 66,
        localY: 158,
        stats: { mag: 8 },
        lore: 'First ripple of the Water-Bearer’s arcane vessel.',
      },
      {
        id: 'aquarius_sadachbia',
        signId: 'aquarius',
        order: 2,
        name: 'Sadachbia',
        astronomicalDesignation: 'Gamma Aquarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aquarius_albali',
        localX: 140,
        localY: 108,
        stats: { spd: 3, mag: 7 },
        lore: 'Hidden star quickening Omnimancer and Shadowmancer spell rotations.',
      },
      {
        id: 'aquarius_skat',
        signId: 'aquarius',
        order: 3,
        name: 'Skat',
        astronomicalDesignation: 'Delta Aquarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aquarius_sadachbia',
        localX: 214,
        localY: 156,
        stats: { mag: 12, res: 2 },
        lore: 'Pillar of the astral stream sharpening elemental potency.',
      },
      {
        id: 'aquarius_sadalsuud',
        signId: 'aquarius',
        order: 4,
        name: 'Sadalsuud',
        astronomicalDesignation: 'Beta Aquarii',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'aquarius_skat',
        localX: 292,
        localY: 100,
        stats: { mag: 14, spd: 4 },
        lore: 'Brightest supergiant of Aquarius pouring relentless spell power.',
      },
      {
        id: 'aquarius_sadalmelik',
        signId: 'aquarius',
        order: 5,
        name: 'Sadalmelik',
        astronomicalDesignation: 'Alpha Aquarii · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'aquarius_sadalsuud',
        localX: 356,
        localY: 74,
        stats: { mag: 28, spd: 7, res: 4 },
        lore: 'Lucky star of the Sovereign — crowns pure flat Magic and rapid arcane tempo.',
      },
    ],
  },
  {
    id: 'pisces',
    name: 'Pisces',
    title: 'The Astral Fishes',
    glyph: '♓',
    element: 'Water',
    accentHex: '#C084FC',
    secondaryHex: '#E9D5FF',
    statFocus: ['res', 'mag', 'hp'],
    eclipticAngleDeg: 240,
    summary: 'Woven celestial cord delivering peak +Flat RES (Heal/Ward/Cleanse), +Flat MAG, and +Flat HP.',
    stars: [
      {
        id: 'pisces_fumalsamakah',
        signId: 'pisces',
        order: 1,
        name: 'Fumalsamakah',
        astronomicalDesignation: 'Beta Piscium',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: null,
        localX: 66,
        localY: 112,
        stats: { res: 2, hp: 20 },
        lore: 'Western circlet star calming elemental backlash.',
      },
      {
        id: 'pisces_torcular',
        signId: 'pisces',
        order: 2,
        name: 'Torcular',
        astronomicalDesignation: 'Omicron Piscium',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'pisces_fumalsamakah',
        localX: 142,
        localY: 158,
        stats: { mag: 8, hp: 25 },
        lore: 'Cord-star linking deep vitality with mystic flow.',
      },
      {
        id: 'pisces_alrescha',
        signId: 'pisces',
        order: 3,
        name: 'Alrescha',
        astronomicalDesignation: 'Alpha Piscium',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'pisces_torcular',
        localX: 214,
        localY: 174,
        stats: { res: 3, mag: 10 },
        lore: 'The Knot of the Fishes — magnifies Resistance for Ward, Heal, and Cleanse.',
      },
      {
        id: 'pisces_kullat_nunu',
        signId: 'pisces',
        order: 4,
        name: 'Kullat Nunu',
        astronomicalDesignation: 'Eta Piscium Cord',
        isCapstone: false,
        pointCost: 1,
        requiresStarId: 'pisces_alrescha',
        localX: 292,
        localY: 124,
        stats: { hp: 45, mag: 12 },
        lore: 'Ascending tide star sustaining Blood Mages, Wardens, and Mystics.',
      },
      {
        id: 'pisces_alpherg',
        signId: 'pisces',
        order: 5,
        name: 'Alpherg',
        astronomicalDesignation: 'Eta Piscium · Capstone',
        isCapstone: true,
        pointCost: 2,
        requiresStarId: 'pisces_kullat_nunu',
        localX: 356,
        localY: 78,
        stats: { res: 6, mag: 24, hp: 80 },
        lore: 'Brightest star of Pisces — supreme Resistance sanctuary and astral depth.',
      },
    ],
  },
];

export const ZODIAC_BRANCH_BY_ID: Record<ZodiacSignId, ZodiacSignBranchDef> = Object.fromEntries(
  ZODIAC_BRANCHES.map((b) => [b.id, b])
) as Record<ZodiacSignId, ZodiacSignBranchDef>;

export const ALL_ZODIAC_STAR_NODES: ZodiacStarNodeDef[] = ZODIAC_BRANCHES.flatMap((b) => b.stars);

export const ZODIAC_STAR_BY_ID: Record<string, ZodiacStarNodeDef> = Object.fromEntries(
  ALL_ZODIAC_STAR_NODES.map((s) => [s.id, s])
);

export const TOTAL_ZODIAC_STARS = ALL_ZODIAC_STAR_NODES.length; // 60 stars (12 signs x 5)
export const MAX_ZODIAC_POINTS_NEEDED = ALL_ZODIAC_STAR_NODES.reduce((s, n) => s + n.pointCost, 0); // 72 points

export function createDefaultZodiacConstellationState(): ZodiacConstellationState {
  return {
    unlockedStarIds: [],
    focusedSignId: 'aries',
  };
}

/**
 * Computes total earned Zodiac Star Points from Hero Level, Tier, and Standard Realm victories.
 * Starts with 1 Star Point at Level 1 so every player can begin shaping their Zodiac immediately.
 */
export function computeTotalZodiacStarPoints(hero: Pick<HeroBuildState, 'level' | 'tier' | 'defeatedStandardRealms'>): number {
  const level = Math.max(1, Math.floor(hero.level || 1));
  const tier = Math.max(1, Math.floor(hero.tier || 1));
  const realmsCleared = Array.isArray(hero.defeatedStandardRealms)
    ? hero.defeatedStandardRealms.length
    : 0;
  const raw = 1 + Math.floor((level - 1) / 3) + (tier - 1) * 2 + realmsCleared;
  return Math.min(MAX_ZODIAC_POINTS_NEEDED, Math.max(1, raw));
}

export function sanitizeZodiacConstellationState(
  raw: ZodiacConstellationState | null | undefined
): ZodiacConstellationState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultZodiacConstellationState();
  }
  const focusedSignId: ZodiacSignId =
    raw.focusedSignId && raw.focusedSignId in ZODIAC_BRANCH_BY_ID ? raw.focusedSignId : 'aries';

  const rawIds = Array.isArray(raw.unlockedStarIds) ? raw.unlockedStarIds : [];
  const validSet = new Set<string>();
  for (const id of rawIds) {
    if (typeof id === 'string' && id in ZODIAC_STAR_BY_ID) {
      validSet.add(id);
    }
  }

  // Enforce strict star-chain dependency integrity (no floating outer star without prerequisite)
  const cleanIds: string[] = [];
  for (const branch of ZODIAC_BRANCHES) {
    for (const star of branch.stars) {
      if (!validSet.has(star.id)) break;
      if (star.requiresStarId && !cleanIds.includes(star.requiresStarId)) break;
      cleanIds.push(star.id);
    }
  }

  return {
    unlockedStarIds: cleanIds,
    focusedSignId,
  };
}

export function computeSpentZodiacStarPoints(state: ZodiacConstellationState): number {
  const clean = sanitizeZodiacConstellationState(state);
  let spent = 0;
  for (const id of clean.unlockedStarIds) {
    spent += ZODIAC_STAR_BY_ID[id]?.pointCost ?? 0;
  }
  return spent;
}

export function computeAvailableZodiacStarPoints(
  hero: Pick<HeroBuildState, 'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacConstellation'>
): { total: number; spent: number; available: number } {
  const total = computeTotalZodiacStarPoints(hero);
  const spent = computeSpentZodiacStarPoints(
    sanitizeZodiacConstellationState(hero.zodiacConstellation)
  );
  return {
    total,
    spent,
    available: Math.max(0, total - spent),
  };
}

export function canUnlockZodiacStar(
  hero: Pick<HeroBuildState, 'level' | 'tier' | 'defeatedStandardRealms' | 'zodiacConstellation'>,
  starId: string
): { ok: boolean; reason?: string } {
  const star = ZODIAC_STAR_BY_ID[starId];
  if (!star) return { ok: false, reason: 'Unknown Zodiac star.' };
  const state = sanitizeZodiacConstellationState(hero.zodiacConstellation);
  if (state.unlockedStarIds.includes(starId)) {
    return { ok: false, reason: 'Star is already attuned.' };
  }
  if (star.requiresStarId && !state.unlockedStarIds.includes(star.requiresStarId)) {
    const reqName = ZODIAC_STAR_BY_ID[star.requiresStarId]?.name ?? 'previous star';
    return { ok: false, reason: `Attune ${reqName} first to trace this constellation.` };
  }
  const { available } = computeAvailableZodiacStarPoints(hero);
  if (available < star.pointCost) {
    return {
      ok: false,
      reason: `Requires ${star.pointCost} Zodiac Star Point${star.pointCost === 1 ? '' : 's'} (${available} available).`,
    };
  }
  return { ok: true };
}

export function canRefundZodiacStar(
  state: ZodiacConstellationState,
  starId: string
): { ok: boolean; reason?: string } {
  const clean = sanitizeZodiacConstellationState(state);
  if (!clean.unlockedStarIds.includes(starId)) {
    return { ok: false, reason: 'Star is not attuned.' };
  }
  // Cannot refund if the next star in the same sign's chain is currently unlocked
  const dependent = ALL_ZODIAC_STAR_NODES.find(
    (s) => s.requiresStarId === starId && clean.unlockedStarIds.includes(s.id)
  );
  if (dependent) {
    return {
      ok: false,
      reason: `Refund ${dependent.name} first before unattuning this star.`,
    };
  }
  return { ok: true };
}

export interface ComputedZodiacConstellationBonuses {
  flat: ZodiacFlatStats;
  unlockedStarCount: number;
  completedSignIds: ZodiacSignId[];
  spentPoints: number;
  summaryText: string;
}

/**
 * Sums all attuned Zodiac Star nodes strictly into Flat Stat increases:
 * +Flat HP, +Flat ATK, +Flat MAG, +Flat DEF, +Flat RES, +Flat SPD.
 */
export function computeZodiacConstellationBonuses(
  hero: Pick<HeroBuildState, 'zodiacConstellation'>
): ComputedZodiacConstellationBonuses {
  const clean = sanitizeZodiacConstellationState(hero.zodiacConstellation);
  const flat: ZodiacFlatStats = { hp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0 };
  let spentPoints = 0;

  for (const id of clean.unlockedStarIds) {
    const star = ZODIAC_STAR_BY_ID[id];
    if (!star) continue;
    spentPoints += star.pointCost;
    if (star.stats.hp) flat.hp += star.stats.hp;
    if (star.stats.atk) flat.atk += star.stats.atk;
    if (star.stats.mag) flat.mag += star.stats.mag;
    if (star.stats.def) flat.def += star.stats.def;
    if (star.stats.res) flat.res += star.stats.res;
    if (star.stats.spd) flat.spd += star.stats.spd;
  }

  const unlockedSet = new Set(clean.unlockedStarIds);
  const completedSignIds: ZodiacSignId[] = ZODIAC_BRANCHES.filter((b) =>
    b.stars.every((s) => unlockedSet.has(s.id))
  ).map((b) => b.id);

  const parts: string[] = [];
  if (flat.hp > 0) parts.push(`+${flat.hp} HP`);
  if (flat.atk > 0) parts.push(`+${flat.atk} ATK`);
  if (flat.mag > 0) parts.push(`+${flat.mag} MAG`);
  if (flat.def > 0) parts.push(`+${flat.def} DEF`);
  if (flat.res > 0) parts.push(`+${flat.res} RES`);
  if (flat.spd > 0) parts.push(`+${flat.spd} SPD`);

  return {
    flat,
    unlockedStarCount: clean.unlockedStarIds.length,
    completedSignIds,
    spentPoints,
    summaryText: parts.length > 0 ? parts.join(' · ') : 'No Zodiac stars attuned yet',
  };
}

export function formatZodiacStatList(stats: Partial<ZodiacFlatStats>): string[] {
  const out: string[] = [];
  if (stats.hp) out.push(`+${stats.hp} Flat HP`);
  if (stats.atk) out.push(`+${stats.atk} Flat ATK`);
  if (stats.mag) out.push(`+${stats.mag} Flat MAG`);
  if (stats.def) out.push(`+${stats.def} Flat DEF`);
  if (stats.res) out.push(`+${stats.res} Flat RES`);
  if (stats.spd) out.push(`+${stats.spd} Flat SPD`);
  return out;
}
