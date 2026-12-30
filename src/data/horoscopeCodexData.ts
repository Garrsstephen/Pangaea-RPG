import type { ArchetypeId } from './classData';
import type { ZodiacSignId } from '../types/game';

export type AstralLoomSkyDomainId = 'physical' | 'magic' | 'summon';
export type HoroscopeBonusCategory = 'stats' | 'luck' | 'exp';

export interface AstralLoomSkyDomainDef {
  id: AstralLoomSkyDomainId;
  name: string;
  subtitle: string;
  accentHex: string;
  borderClass: string;
  badgeClass: string;
  constellationIds: ZodiacSignId[];
  originClasses: Array<{
    archetype: ArchetypeId;
    label: string;
    anchorConstellation: ZodiacSignId;
    anchorNodeName: string;
  }>;
  focusSummary: string;
}

export interface HoroscopeCodexEntry {
  id: string;
  name: string;
  constellationId: ZodiacSignId;
  constellationName: string;
  glyph: string;
  category: HoroscopeBonusCategory;
  categoryLabel: 'Stats' | 'Luck' | 'EXP Gain';
  rarity: 'Rare' | 'Famed' | 'Ornate' | 'Mythic';
  accentHex: string;
  bonuses: string[];
  dropSources: string[];
  lore: string;
}

export const ASTRAL_LOOM_MAX_HOROSCOPE_SLOTS = 12;
export const ASTRAL_LOOM_STARTING_POINTS = 1;

export const ASTRAL_LOOM_SKY_DOMAINS: AstralLoomSkyDomainDef[] = [
  {
    id: 'physical',
    name: 'Physical Domain',
    subtitle: 'Aries · Taurus · Gemini · Cancer',
    accentHex: '#F97316',
    borderClass: 'border-orange-400/45',
    badgeClass: 'bg-orange-950/60 border-orange-400/50 text-orange-200',
    constellationIds: ['aries', 'taurus', 'gemini', 'cancer'],
    originClasses: [
      { archetype: 'warrior', label: 'Warrior', anchorConstellation: 'taurus', anchorNodeName: 'Physical Domain Origin Anchor' },
      { archetype: 'rogue', label: 'Rogue', anchorConstellation: 'gemini', anchorNodeName: 'Physical Domain Origin Anchor' },
      { archetype: 'monk', label: 'Monk', anchorConstellation: 'aries', anchorNodeName: 'Physical Domain Origin Anchor' },
      { archetype: 'sword_dancer', label: 'Sword-Dancer', anchorConstellation: 'cancer', anchorNodeName: 'Physical Domain Origin Anchor' },
      { archetype: 'skald', label: 'Skald', anchorConstellation: 'taurus', anchorNodeName: 'Physical Domain Origin Anchor' },
    ],
    focusSummary:
      'Houses Aries, Taurus, Gemini, and Cancer on the western celestial arch. Governs martial vanguard might, Ironclad Bastion guard, twin tempo, and carapace resilience.',
  },
  {
    id: 'magic',
    name: 'Magic Domain',
    subtitle: 'Leo · Libra · Virgo · Scorpio',
    accentHex: '#38BDF8',
    borderClass: 'border-sky-400/45',
    badgeClass: 'bg-sky-950/60 border-sky-400/50 text-sky-200',
    constellationIds: ['leo', 'libra', 'virgo', 'scorpio'],
    originClasses: [
      { archetype: 'mage', label: 'Omnimancer', anchorConstellation: 'virgo', anchorNodeName: 'Magic Domain Origin Anchor' },
      { archetype: 'exorcist', label: 'Exorcist', anchorConstellation: 'libra', anchorNodeName: 'Magic Domain Origin Anchor' },
      { archetype: 'blood_mage', label: 'Blood Mage', anchorConstellation: 'scorpio', anchorNodeName: 'Magic Domain Origin Anchor' },
    ],
    focusSummary:
      'Houses Leo, Libra, Virgo, and Scorpio across the central observatory arch. Governs arcane mastery, elemental Ward conduits, Aegis Equilibrium, and Hemorrhagic Pact.',
  },
  {
    id: 'summon',
    name: 'Summon Domain',
    subtitle: 'Sagittarius · Capricorn · Aquarius · Pisces',
    accentHex: '#34D399',
    borderClass: 'border-emerald-400/45',
    badgeClass: 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200',
    constellationIds: ['sagittarius', 'capricorn', 'aquarius', 'pisces'],
    originClasses: [
      { archetype: 'warden', label: 'Warden', anchorConstellation: 'capricorn', anchorNodeName: 'Summon Domain Origin Anchor' },
      { archetype: 'shadowmancer', label: 'Shadowmancer', anchorConstellation: 'pisces', anchorNodeName: 'Summon Domain Origin Anchor' },
    ],
    focusSummary:
      'Houses Sagittarius, Capricorn, Aquarius, and Pisces across the eastern arch. Governs Avatar of the Swarm, Astral Dreamtide, Starbow precision, and Glass Astral Cannon.',
  },
];

export const HOROSCOPE_CODEX_ENTRIES: HoroscopeCodexEntry[] = [
  // ── STATS HOROSCOPES ─────────────────────────────────────────────────────
  {
    id: 'horoscope_aries_vanguard',
    name: 'Horoscope of the Charging Ram',
    constellationId: 'aries',
    constellationName: 'Aries',
    glyph: '♈',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Famed',
    accentHex: '#F97316',
    bonuses: ['+24 ATK', '+8 SPD', '+6% Physical Skill Damage'],
    dropSources: ['Albion & Iberia Overworld Bosses', 'Stonehenge Gauntlet Waves', 'Colosseum Arena Chests'],
    lore: 'Etched during the vernal ignition of Hamal; sharpens opening-turn strikes.',
  },
  {
    id: 'horoscope_taurus_bulwark',
    name: 'Horoscope of the Iron Hyades',
    constellationId: 'taurus',
    constellationName: 'Taurus',
    glyph: '♉',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Ornate',
    accentHex: '#D97706',
    bonuses: ['+140 Max HP', '+26 DEF', '+12% Guard Mitigation'],
    dropSources: ['Wing of War (Pale Bastion)', 'Regional Dungeons (Tier 4+)', 'Standard Realm Guardians'],
    lore: 'Grounded by Aldebaran’s crimson eye to brace heroes against boss Ultimates.',
  },
  {
    id: 'horoscope_leo_sovereign',
    name: 'Horoscope of Regulus’ Crown',
    constellationId: 'leo',
    constellationName: 'Leo',
    glyph: '♌',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Ornate',
    accentHex: '#FBBF24',
    bonuses: ['+30 ATK', '+100 Max HP', '+5% Crit Chance'],
    dropSources: ['Mediterranean & Greece Bosses', 'Pantheon Raids', 'Colosseum Champion Caches'],
    lore: 'Channels the Royal Star of the Lion into commanding critical pressure.',
  },
  {
    id: 'horoscope_virgo_aegis',
    name: 'Horoscope of Spica’s Prism',
    constellationId: 'virgo',
    constellationName: 'Virgo',
    glyph: '♍',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Ornate',
    accentHex: '#38BDF8',
    bonuses: ['+28 MAG', '+24 RES', '+10% Heal & Cleanse Potency'],
    dropSources: ['Ancient Greece Sanctuaries', 'Astral Spire Boss Floors', 'Standard Realm Shrines'],
    lore: 'Binary starlight distilled into crystalline magic output and pure Resistance.',
  },
  {
    id: 'horoscope_libra_equilibrium',
    name: 'Horoscope of Balanced Scales',
    constellationId: 'libra',
    constellationName: 'Libra',
    glyph: '♎',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Famed',
    accentHex: '#60A5FA',
    bonuses: ['+18 DEF', '+18 RES', '+110 Max Ward'],
    dropSources: ['Overworld Treasure Chests', 'Dungeons (Tier 3–8)', 'Wandering Peddler Stock'],
    lore: 'Harmonizes physical armor and arcane resistance across hybrid builds.',
  },
  {
    id: 'horoscope_scorpio_antares',
    name: 'Horoscope of Antares’ Venom',
    constellationId: 'scorpio',
    constellationName: 'Scorpio',
    glyph: '♏',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Mythic',
    accentHex: '#FB7185',
    bonuses: ['+34 ATK', '+10 SPD', '+14% Bleed & Poison DoT Damage'],
    dropSources: ['Carpathia Night Bosses', 'Stygian Soul-Rifts (Tier 10)', 'Gates of Tartarus'],
    lore: 'Pulses with the scarlet heart of Scorpio, empowering lethal afflictions.',
  },
  {
    id: 'horoscope_capricorn_pack',
    name: 'Horoscope of the Spectral Herd',
    constellationId: 'capricorn',
    constellationName: 'Capricorn',
    glyph: '♑',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Ornate',
    accentHex: '#34D399',
    bonuses: ['+14% Summon & Companion Power', '+20 DEF', '+90 Max HP'],
    dropSources: ['Scandinavia & Alpine Bosses', 'Ymir-Vane (Midwinter Event Boss)', 'Necropolis Dungeons'],
    lore: 'Anchors spirit companions and field summons against harsh winter attrition.',
  },
  {
    id: 'horoscope_aquarius_tempest',
    name: 'Horoscope of the Astral Current',
    constellationId: 'aquarius',
    constellationName: 'Aquarius',
    glyph: '♒',
    category: 'stats',
    categoryLabel: 'Stats',
    rarity: 'Mythic',
    accentHex: '#22D3EE',
    bonuses: ['+36 MAG', '+12 SPD', '+12% Elemental Synergy Damage'],
    dropSources: ['Astral Spire (Floor 10+)', 'Stygian Soul-Rifts', 'Midwinter Frostbound Chests & Ymir-Vane'],
    lore: 'Pours star-frost and storm currents directly into Omnimancer Triad spells.',
  },

  // ── LUCK HOROSCOPES ──────────────────────────────────────────────────────
  {
    id: 'horoscope_gemini_fortune',
    name: 'Horoscope of Twin Fortune',
    constellationId: 'gemini',
    constellationName: 'Gemini',
    glyph: '♊',
    category: 'luck',
    categoryLabel: 'Luck',
    rarity: 'Famed',
    accentHex: '#38BDF8',
    bonuses: ['+12% Loot Luck & Rarity Roll', '+10% Bonus Gold from Combats', '+6 SPD'],
    dropSources: ['Overworld Treasure Chests', 'Caravan Ambush Victories', 'Harbor Port Bounties'],
    lore: 'Castor and Pollux tilt every loot coffer toward rarer rolls and fuller purses.',
  },
  {
    id: 'horoscope_cancer_reliquary',
    name: 'Horoscope of the Moonlit Hoard',
    constellationId: 'cancer',
    constellationName: 'Cancer',
    glyph: '♋',
    category: 'luck',
    categoryLabel: 'Luck',
    rarity: 'Ornate',
    accentHex: '#A78BFA',
    bonuses: ['+16% Chest & Boss Relic Luck', '+12% Seasonal Event Currency Yield', '+14 RES'],
    dropSources: ['Frostbound Treasure Chests (Midwinter)', 'Rime-Touched Roamers', 'World Event Weather Bosses'],
    lore: 'Draws shimmering relics, Frost Shards, and rare charms from hidden caches.',
  },
  {
    id: 'horoscope_libra_gilded',
    name: 'Horoscope of the Gilded Fulcrum',
    constellationId: 'libra',
    constellationName: 'Libra',
    glyph: '♎',
    category: 'luck',
    categoryLabel: 'Luck',
    rarity: 'Ornate',
    accentHex: '#FBBF24',
    bonuses: ['+15% Equipment Drop Chance', '+15% Salvage Astral Dust Yield', '+8% Gold Find'],
    dropSources: ['Wing of Famine (Pale Bastion)', 'Aether Reliquary Coffers', 'Regional Dungeons'],
    lore: 'Tips the scales of salvage and boss drops toward Ornate and Mythic gear.',
  },
  {
    id: 'horoscope_pisces_aurora',
    name: 'Horoscope of the Solstice Shoal',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    glyph: '♓',
    category: 'luck',
    categoryLabel: 'Luck',
    rarity: 'Mythic',
    accentHex: '#2DD4BF',
    bonuses: ['+20% Rare Relic & Pet Tame Luck', '+15% Soul Yield', '+120 Max Ward'],
    dropSources: ['Ymir-Vane, the Glacial Regent (Midwinter)', 'Pantheon Raids', 'Outer Realm Guardians'],
    lore: 'Woven beneath winter auroras; pairs effortlessly with Frost-Fox Pup scavenging.',
  },
  {
    id: 'horoscope_sagittarius_trailfinder',
    name: 'Horoscope of the Golden Quarry',
    constellationId: 'sagittarius',
    constellationName: 'Sagittarius',
    glyph: '♐',
    category: 'luck',
    categoryLabel: 'Luck',
    rarity: 'Rare',
    accentHex: '#34D399',
    bonuses: ['+10% Overworld Drop Luck', '+12% Companion Tame Rate', '+5% Crit Chance'],
    dropSources: ['Wild Overworld Roamers', 'Zone Quest Rewards', 'Daily Bounties'],
    lore: 'Guides roving hunters toward prized trophies and wild companion spirits.',
  },

  // ── EXP GAIN HOROSCOPES ──────────────────────────────────────────────────
  {
    id: 'horoscope_sagittarius_expedition',
    name: 'Horoscope of the Far Horizon',
    constellationId: 'sagittarius',
    constellationName: 'Sagittarius',
    glyph: '♐',
    category: 'exp',
    categoryLabel: 'EXP Gain',
    rarity: 'Famed',
    accentHex: '#34D399',
    bonuses: ['+15% Combat EXP Gain', '+10% Quest & Bounty EXP', '+6 SPD'],
    dropSources: ['Zone Quest Milestones', 'Regional Lore Obelisks', 'Overworld Chests'],
    lore: 'Accelerates tier climbs across Europe and Ancient Greece for roving heroes.',
  },
  {
    id: 'horoscope_gemini_scholar',
    name: 'Horoscope of Twin Chronicle',
    constellationId: 'gemini',
    constellationName: 'Gemini',
    glyph: '♊',
    category: 'exp',
    categoryLabel: 'EXP Gain',
    rarity: 'Rare',
    accentHex: '#38BDF8',
    bonuses: ['+12% Combat EXP Gain', '+10% Bestiary Previously-Slain EXP Bonus'],
    dropSources: ['Overworld Patrols', 'NPC Card Duelists', 'Early Dungeons (Tier 1–4)'],
    lore: 'Turns every repeat encounter into compounded combat mastery.',
  },
  {
    id: 'horoscope_leo_glory',
    name: 'Horoscope of the Sunlit Arena',
    constellationId: 'leo',
    constellationName: 'Leo',
    glyph: '♌',
    category: 'exp',
    categoryLabel: 'EXP Gain',
    rarity: 'Ornate',
    accentHex: '#F59E0B',
    bonuses: ['+20% Boss & Dungeon EXP Gain', '+12% Soul Gain', '+16 ATK'],
    dropSources: ['Regional Dungeon Bosses', 'Shattered Gauntlet Milestones', 'Colosseum Brackets'],
    lore: 'Rewards bold boss hunters with surged experience and faster Tier unlocks.',
  },
  {
    id: 'horoscope_virgo_celestial_tome',
    name: 'Horoscope of the Astral Scribe',
    constellationId: 'virgo',
    constellationName: 'Virgo',
    glyph: '♍',
    category: 'exp',
    categoryLabel: 'EXP Gain',
    rarity: 'Ornate',
    accentHex: '#818CF8',
    bonuses: ['+18% All-Source EXP Gain', '+15% Astral Mastery Progress', '+16 MAG'],
    dropSources: ['Astral Spire Floors', 'Midwinter Daily Winter Bounties', 'Standard Realm Clear Rewards'],
    lore: 'Inscribed by celestial archivists to speed class tiering and Ascension prep.',
  },
  {
    id: 'horoscope_pisces_dreamtide',
    name: 'Horoscope of the Endless Tide',
    constellationId: 'pisces',
    constellationName: 'Pisces',
    glyph: '♓',
    category: 'exp',
    categoryLabel: 'EXP Gain',
    rarity: 'Mythic',
    accentHex: '#22D3EE',
    bonuses: ['+25% All-Source EXP Gain', '+15% Raid & Event Boss EXP', '+18 RES'],
    dropSources: ['Pantheon Raids', 'Ymir-Vane Raid & Boss Lockout Clears', 'Tier 10 Damage-Push Trials'],
    lore: 'A radiant solstice horoscope coveted for endgame leveling and Activity Loadout EXP presets.',
  },
];
