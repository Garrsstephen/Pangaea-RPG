import { BIOMES, BiomeId, getTierForLevel, getTierLevelBounds } from './worldData';
import {
  ArchetypeId,
  CombatStatKey,
  ElementType,
  ModifierDurationType,
  StatModifierSpec,
  StatusEffectId,
} from './classData';
import { FactionId } from './factionData';
import { EXPANDED_ENEMY_TEMPLATES } from './expandedBestiary';
import { EnemyHabitat } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';

export type MitigationDomain = 'defense' | 'resistance';

/**
 * Canonical defensive mitigation split:
 * - DEFENSE (DEF): Physical, Bleed, and Poison
 * - RESISTANCE (RES): Magic, Elemental (Fire, Water, Storm, Earth, Wind), Astral, and Curse / Hex
 */
const ELEMENT_KEY_ALIASES: Record<string, ElementType> = {
  physical: 'physical',
  phys: 'physical',
  fire: 'fire',
  flame: 'fire',
  burn: 'fire',
  water: 'water',
  ice: 'water',
  frost: 'water',
  storm: 'storm',
  lightning: 'storm',
  thunder: 'storm',
  wind: 'wind',
  air: 'wind',
  gale: 'wind',
  earth: 'earth',
  stone: 'earth',
  nature: 'earth',
  blood: 'blood',
  crimson: 'blood',
  bleed: 'blood',
  hemorrhage: 'blood',
  curse: 'curse',
  hex: 'curse',
  shadow: 'curse',
  void: 'curse',
  dark: 'curse',
  astral: 'astral',
  spectral: 'astral',
  arcane: 'astral',
  aether: 'astral',
  holy: 'astral',
  starlight: 'astral',
};

export function normalizeElementKey(raw: unknown): ElementType {
  if (typeof raw !== 'string') return 'physical';
  const cleaned = raw.trim().toLowerCase();
  return ELEMENT_KEY_ALIASES[cleaned] ?? 'physical';
}

export function getElementMitigationDomain(element?: ElementType | null): MitigationDomain {
  const el = element ? normalizeElementKey(element) : 'physical';
  return el === 'physical' ? 'defense' : 'resistance';
}

export function getStatusMitigationDomain(statusId: StatusEffectId): MitigationDomain {
  switch (statusId) {
    case 'bleeding':
    case 'maimed':
    case 'venom':
      return 'defense';
    case 'burning':
    case 'cursed':
    case 'suspended':
    case 'drenched':
    case 'oiled':
    case 'stunned':
    case 'slowed':
    case 'blind':
    case 'armor_break':
    case 'shielded':
    default:
      return 'resistance';
  }
}

export function getRegionalFaction(biome: BiomeId): FactionId {
  switch (biome) {
    case 'uk':
    case 'scandinavia':
    case 'greenland':
    case 'north_america':
    case 'japan':
      return 'tempest_stalkers';
    case 'europe':
    case 'southern_europe':
    case 'mediterranean':
      return 'iron_phalanx';
    case 'eastern_europe':
      return 'duat_arbiters';
    case 'africa':
    case 'asia':
    case 'australia':
    case 'ancient_greece':
      return 'celestial_dawn';
    case 'south_america':
    default:
      return 'duat_arbiters';
  }
}

export interface SynergyReaction {
  id: string;
  name: string;
  requiredStatus: StatusEffectId;
  triggerElement: ElementType;
  bonusMultiplier: number;
  consumesStatus?: boolean;
  secondaryEffect: string;
  loreNote: string;
  accentHex: string;
}

export type EnemyLoreCategory = 'Myth' | 'Legend' | 'Historical Warrior';

export interface EnemyTemplate {
  id: string;
  name: string;
  category?: EnemyLoreCategory;
  faction?: string;
  lore?: string;
  biome: BiomeId;
  habitat?: EnemyHabitat;
  spawnTime?: 'any' | 'day' | 'night';
  tier: number;
  level: number;
  isBoss: boolean;
  isInfiniteHp?: boolean;
  isImmortalTrial?: boolean;
  isHellThemed?: boolean;
  hp: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  xpReward: number;
  goldReward: number;
  weakness: ElementType;
  resistantElements?: ElementType[];
  immuneElements?: ElementType[];
  statusImmunities?: StatusEffectId[];
  signatureSkill: {
    name: string;
    element: ElementType;
    multiplier: number;
    appliesStatus?: StatusEffectId;
  };
  bossPhases?: {
    phase: number;
    hpThresholdPct: number;
    title: string;
    mechanic: string;
    atkBoostPct: number;
    spdBoost: number;
  }[];
  summonerConfig?: EnemySummonerSpec;
}

export interface EnemySummonSpec {
  id: string;
  name: string;
  sprite: SpriteKey;
  element: ElementType;
  role: 'assault' | 'guardian' | 'mystic';
  powerMultiplier: number;
  maxHpPct: number;
  durationTurns: number;
  guardSharePct: number;
  appliesStatus?: StatusEffectId;
  statusChance?: number;
  healOwnerPct?: number;
  wardOwnerPct?: number;
}

export interface EnemySummonerSpec {
  summonSpellName: string;
  summonElement: ElementType;
  maxActiveSummons: number;
  cooldownTurns: number;
  summonsOnStart?: boolean;
  loreTag?: string;
  pool: EnemySummonSpec[];
}

export const ELEMENTAL_MYTHOS_SYNERGIES: SynergyReaction[] = [
  {
    id: 'greek_fire_detonation',
    name: 'Oil Nova',
    requiredStatus: 'oiled',
    triggerElement: 'fire',
    bonusMultiplier: 2.0,
    consumesStatus: true,
    secondaryEffect: 'Consumes Oiled · Explosive Naphtha Blast (+10% HP) & 3T Burning.',
    loreNote: 'Ancient Mediterranean naphtha ignites on contact with solar or forge sparks.',
    accentHex: '#EF4444',
  },
  {
    id: 'deluge_surge',
    name: 'Deluge Surge',
    requiredStatus: 'drenched',
    triggerElement: 'storm',
    bonusMultiplier: 1.95,
    consumesStatus: true,
    secondaryEffect: 'Consumes Drenched · Arc Lightning Explosion (+10% HP) & 75% Stun.',
    loreNote: 'Channeling Indra’s Vajra lightning across floodwaters creates a violent thunderclap.',
    accentHex: '#38BDF8',
  },
  {
    id: 'shatter_execution',
    name: 'Thunderous Shatter',
    requiredStatus: 'stunned',
    triggerElement: 'physical',
    bonusMultiplier: 1.9,
    consumesStatus: true,
    secondaryEffect: 'Consumes Stunned · Guaranteed Critical Strike & inflicts 3T Bleeding.',
    loreNote: 'Crushing bronze and obsidian weapons cleave straight through an unguarded stance.',
    accentHex: '#FBBF24',
  },
  {
    id: 'judgment_of_ash',
    name: 'Judgment of Ash',
    requiredStatus: 'cursed',
    triggerElement: 'fire',
    bonusMultiplier: 1.85,
    consumesStatus: true,
    secondaryEffect: 'Consumes Cursed · Shatters 35% Target DEF & inflicts 2T Burning.',
    loreNote: 'Combines Duat underworld seals with Ra/Agni solar fire to incinerate protective wards.',
    accentHex: '#F59E0B',
  },
  {
    id: 'blightfire_explosion',
    name: 'Blightfire Conflagration',
    requiredStatus: 'venom',
    triggerElement: 'fire',
    bonusMultiplier: 1.85,
    consumesStatus: true,
    secondaryEffect: 'Consumes Venom · Toxic Vapor Explosion (+12% HP) & 2T Burning.',
    loreNote: 'Volatile serpent bile flashes into emerald flame when struck by scorching embers.',
    accentHex: '#84CC16',
  },
  {
    id: 'stygian_eclipse',
    name: 'Stygian Eclipse',
    requiredStatus: 'cursed',
    triggerElement: 'astral',
    bonusMultiplier: 1.85,
    consumesStatus: true,
    secondaryEffect: 'Consumes Cursed · Restores 30% Hero Resource, heals 10% HP & inflicts Slow.',
    loreNote: 'Aligns Vedic celestial chakras with underworld hexes to siphon divine vitality.',
    accentHex: '#A78BFA',
  },
  {
    id: 'hex_hemorrhage',
    name: 'Plague Anathema',
    requiredStatus: 'venom',
    triggerElement: 'curse',
    bonusMultiplier: 1.8,
    consumesStatus: true,
    secondaryEffect: 'Consumes Venom · Inflicts Cursed + Bleeding (3T) & siphons 8% HP.',
    loreNote: 'Abyssal incantations turn circulating venom into a lingering blood-hex.',
    accentHex: '#C084FC',
  },
  {
    id: 'thermal_steamburst',
    name: 'Thermal Steam-Burst',
    requiredStatus: 'burning',
    triggerElement: 'water',
    bonusMultiplier: 1.75,
    consumesStatus: true,
    secondaryEffect: 'Consumes Burning · Shatters 35% DEF & inflicts Drenched + Slowed.',
    loreNote: 'Flash-boiling glacial tides over white-hot flames cracks bronze armor and primes Storm.',
    accentHex: '#22D3EE',
  },
  {
    id: 'miasmic_rupture',
    name: 'Miasmic Rupture',
    requiredStatus: 'bleeding',
    triggerElement: 'earth',
    bonusMultiplier: 1.75,
    consumesStatus: true,
    secondaryEffect: 'Consumes Bleeding · 14% Current HP tectonic rupture & inflicts Venom (3T).',
    loreNote: 'Xibalba serpent toxins and jagged basalt react violently with open wounds.',
    accentHex: '#10B981',
  },
  {
    id: 'arc_blood_overload',
    name: 'Galvanic Hemorrhage',
    requiredStatus: 'bleeding',
    triggerElement: 'storm',
    bonusMultiplier: 1.75,
    consumesStatus: false,
    secondaryEffect: 'Keeps Bleeding · Inflicts Slowed (2T) & restores 20% Hero Resource.',
    loreNote: 'Iron-rich blood conducts high-voltage storm arcs without closing the wound.',
    accentHex: '#60A5FA',
  },
  {
    id: 'seismic_crush',
    name: 'Tectonic Overdrive',
    requiredStatus: 'slowed',
    triggerElement: 'earth',
    bonusMultiplier: 1.75,
    consumesStatus: true,
    secondaryEffect: 'Consumes Slowed · 45% Stun chance & grants 1T Guard (-45% incoming DMG).',
    loreNote: 'Weighted foes cannot sidestep collapsing monoliths and earth-rending shockwaves.',
    accentHex: '#D97706',
  },
  {
    id: 'mudslide_entombment',
    name: 'Mudslide Entombment',
    requiredStatus: 'drenched',
    triggerElement: 'earth',
    bonusMultiplier: 1.75,
    consumesStatus: true,
    secondaryEffect: 'Consumes Drenched · Shatters 35% DEF & inflicts Slowed (3T).',
    loreNote: 'Waterlogged clay turns into crushing mire beneath heavy earth magic.',
    accentHex: '#34D399',
  },
  {
    id: 'firestorm_fanning',
    name: 'Firestorm Conflagration',
    requiredStatus: 'burning',
    triggerElement: 'wind',
    bonusMultiplier: 1.85,
    consumesStatus: false,
    secondaryEffect: 'Fans Burning · +10% HP Blaze Surge & shatters 35% Target DEF.',
    loreNote: 'Fierce gale winds whip smoldering embers into a roaring sky-furnace.',
    accentHex: '#FB923C',
  },
  {
    id: 'typhoon_squall',
    name: 'Typhoon Vortex',
    requiredStatus: 'drenched',
    triggerElement: 'wind',
    bonusMultiplier: 1.85,
    consumesStatus: true,
    secondaryEffect: 'Consumes Drenched · Freezing squall inflicts Slowed (2T) & Stunned.',
    loreNote: 'High-pressure cyclones tear through waterlogged foes, freezing footing solid.',
    accentHex: '#2DD4BF',
  },
  {
    id: 'sanguine_anathema',
    name: 'Sanguine Anathema',
    requiredStatus: 'cursed',
    triggerElement: 'blood',
    bonusMultiplier: 1.9,
    consumesStatus: false,
    secondaryEffect: 'Keeps Cursed · Inflicts 3T Bleeding, drains +10% Max HP Healing & +25% Ward.',
    loreNote: 'Carpathian Blood Magic weaponizes active underworld curses to rupture every vein at once.',
    accentHex: '#E11D48',
  },
  {
    id: 'boiling_ichor',
    name: 'Boiling Ichor Burst',
    requiredStatus: 'burning',
    triggerElement: 'blood',
    bonusMultiplier: 1.8,
    consumesStatus: true,
    secondaryEffect: 'Consumes Burning · Superheated Ichor Surge (+10% HP) & inflicts 3T Bleeding.',
    loreNote: 'White-hot embers flash-boil spilled arterial blood into scalding crimson vapor.',
    accentHex: '#F43F5E',
  },
  {
    id: 'crimson_hemorrhage_detonation',
    name: 'Crimson Malediction',
    requiredStatus: 'bleeding',
    triggerElement: 'curse',
    bonusMultiplier: 1.85,
    consumesStatus: false,
    secondaryEffect: 'Keeps Bleeding · Curse-seared wounds heal Hero +8% HP & shatter 35% Enemy DEF.',
    loreNote: 'Casting an underworld Curse into an open Blood Magic wound unravels armor and life alike.',
    accentHex: '#BE123C',
  },
];

export const ENEMY_BESTIARY: Record<string, EnemyTemplate> = {
  // UK (Albion & Megalithic Britons — Tier 1–2)
  celtic_woad_raider: {
    id: 'celtic_woad_raider',
    name: 'Woad Berserker',
    category: 'Historical Warrior',
    lore: 'Brythonic hillfort shock-fighter stained in blue Isatis woad dye, charging behind bronze-rimmed shields.',
    biome: 'uk',
    tier: 1,
    level: 3,
    isBoss: false,
    hp: 115,
    atk: 21,
    mag: 8,
    def: 12,
    spd: 16,
    xpReward: 46,
    goldReward: 34,
    weakness: 'fire',
    signatureSkill: {
      name: 'Chariot-Scythe Rush',
      element: 'physical',
      multiplier: 1.3,
      appliesStatus: 'bleeding',
    },
  },
  iceni_chariot_spearmaiden: {
    id: 'iceni_chariot_spearmaiden',
    name: 'Iceni Spearmaiden',
    category: 'Historical Warrior',
    lore: 'Warrior of Queen Boudica’s Norfolk confederacy who leaped onto chariot yokes to hurl ash-wood javelins.',
    biome: 'uk',
    tier: 1,
    level: 5,
    isBoss: false,
    hp: 122,
    atk: 22,
    mag: 10,
    def: 12,
    spd: 18,
    xpReward: 50,
    goldReward: 38,
    weakness: 'earth',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.32,
      appliesStatus: 'bleeding',
    },
  },
  standing_stone_warden: {
    id: 'standing_stone_warden',
    name: 'Cairn Warden',
    category: 'Legend',
    lore: 'Neolithic sarsen guardian animated by winter solstice alignments across the Salisbury chalk downs.',
    biome: 'uk',
    tier: 1,
    level: 8,
    isBoss: false,
    hp: 135,
    atk: 23,
    mag: 14,
    def: 16,
    spd: 12,
    xpReward: 54,
    goldReward: 42,
    weakness: 'storm',
    signatureSkill: {
      name: 'Frost Slam',
      element: 'earth',
      multiplier: 1.35,
    },
  },
  pictish_boar_skirmisher: {
    id: 'pictish_boar_skirmisher',
    name: 'Pictish Skirmisher',
    category: 'Historical Warrior',
    lore: 'Northern Caledonian Pict tattooed with sea-beast symbols, sounding boar-headed brass carnyx horns from misted glens.',
    biome: 'uk',
    tier: 1,
    level: 14,
    isBoss: false,
    hp: 140,
    atk: 24,
    mag: 12,
    def: 15,
    spd: 19,
    xpReward: 58,
    goldReward: 44,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.34,
      appliesStatus: 'bleeding',
    },
  },
  druidic_wicker_stalker: {
    id: 'druidic_wicker_stalker',
    name: 'Peat Spriggan',
    category: 'Myth',
    lore: 'Horned forest spirit woven of rowan and peat-moss, echoing the antlered Celtic god of wild herds.',
    biome: 'uk',
    tier: 2,
    level: 25,
    isBoss: false,
    hp: 148,
    atk: 24,
    mag: 18,
    def: 14,
    spd: 17,
    xpReward: 62,
    goldReward: 48,
    weakness: 'fire',
    signatureSkill: {
      name: 'Thorn Hex',
      element: 'curse',
      multiplier: 1.36,
      appliesStatus: 'cursed',
    },
  },
  kelpie_loch_kelpfiend: {
    id: 'kelpie_loch_kelpfiend',
    name: 'Loch Kelpie',
    category: 'Myth',
    lore: 'Shape-shifting Scottish water-horse wearing a forged iron bridle that drags armored riders beneath black loch waters.',
    biome: 'uk',
    tier: 2,
    level: 32,
    isBoss: false,
    hp: 156,
    atk: 25,
    mag: 22,
    def: 15,
    spd: 20,
    xpReward: 66,
    goldReward: 52,
    weakness: 'storm',
    resistantElements: ['fire'],
    statusImmunities: ['burning'],
    signatureSkill: {
      name: 'Bridle Undertow',
      element: 'water',
      multiplier: 1.38,
      appliesStatus: 'drenched',
    },
  },

  // Scandinavia (Norse Fjords & Uppsala — Tier 2–4)
  viking_ulfhednar: {
    id: 'viking_ulfhednar',
    name: 'Ulfhednar',
    category: 'Historical Warrior',
    lore: 'Odin’s elite wolf-skin shock warriors who entered trance-rage immune to iron chill on Nordic battlefields.',
    biome: 'scandinavia',
    tier: 2,
    level: 34,
    isBoss: false,
    hp: 152,
    atk: 28,
    mag: 10,
    def: 14,
    spd: 21,
    xpReward: 70,
    goldReward: 55,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Strike',
      element: 'physical',
      multiplier: 1.36,
      appliesStatus: 'bleeding',
    },
  },
  jomsviking_shieldbreaker: {
    id: 'jomsviking_shieldbreaker',
    name: 'Jomsviking',
    category: 'Historical Warrior',
    lore: 'Sworn Baltic mercenary of Jomsborg bound by strict brotherhood law, splitting shield-walls with two-handed Dane-axes.',
    biome: 'scandinavia',
    tier: 2,
    level: 44,
    isBoss: false,
    hp: 168,
    atk: 30,
    mag: 12,
    def: 18,
    spd: 19,
    xpReward: 78,
    goldReward: 62,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.38,
      appliesStatus: 'bleeding',
    },
  },
  nordic_runestone_troll: {
    id: 'nordic_runestone_troll',
    name: 'Runestone Troll',
    category: 'Myth',
    lore: 'Mountain jotun carved with elder futhark binding runes that turn to unyielding granite under twilight.',
    biome: 'scandinavia',
    tier: 3,
    level: 56,
    isBoss: false,
    hp: 182,
    atk: 30,
    mag: 20,
    def: 21,
    spd: 14,
    xpReward: 86,
    goldReward: 68,
    weakness: 'storm',
    signatureSkill: {
      name: 'Frost Quake',
      element: 'earth',
      multiplier: 1.4,
      appliesStatus: 'slowed',
    },
  },
  varangian_silver_guard: {
    id: 'varangian_silver_guard',
    name: 'Varangian Guard',
    category: 'Historical Warrior',
    lore: 'Norse Rus veteran returning from Miklagard’s imperial guard in gilded lamellar armor with a heavy bearded axe.',
    biome: 'scandinavia',
    tier: 3,
    level: 68,
    isBoss: false,
    hp: 190,
    atk: 32,
    mag: 16,
    def: 22,
    spd: 21,
    xpReward: 94,
    goldReward: 76,
    weakness: 'curse',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.41,
      appliesStatus: 'oiled',
    },
  },
  valkyrie_shieldmaiden: {
    id: 'valkyrie_shieldmaiden',
    name: 'Asgard Valkyrie',
    category: 'Myth',
    lore: 'Chooser of the Slain sweeping across Uppsala’s pine ridges to claim fallen heroes for Odin’s hall.',
    biome: 'scandinavia',
    tier: 4,
    level: 80,
    isBoss: false,
    hp: 196,
    atk: 32,
    mag: 28,
    def: 19,
    spd: 25,
    xpReward: 104,
    goldReward: 82,
    weakness: 'curse',
    signatureSkill: {
      name: 'Frost Thrust',
      element: 'storm',
      multiplier: 1.42,
    },
  },
  nidhogg_root_wyrmling: {
    id: 'nidhogg_root_wyrmling',
    name: 'Nidhogg Spawn',
    category: 'Myth',
    lore: 'Frost-scaled corpse-drake spawned beneath Yggdrasil’s northern ash roots, dripping venom across frozen stones.',
    biome: 'scandinavia',
    tier: 4,
    level: 86,
    isBoss: false,
    hp: 204,
    atk: 31,
    mag: 30,
    def: 20,
    spd: 23,
    xpReward: 110,
    goldReward: 88,
    weakness: 'fire',
    signatureSkill: {
      name: 'Venom Snare',
      element: 'earth',
      multiplier: 1.44,
      appliesStatus: 'venom',
    },
  },

  // Continental Europe (Gaul, Iberia & Alpine Forums — Tier 3–5)
  gaul_iron_chieftain: {
    id: 'gaul_iron_chieftain',
    name: 'Gallic Chieftain',
    category: 'Historical Warrior',
    lore: 'La Tène Celtic nobleman fighting in braided chainmail and winged iron helm beneath Vercingetorix’s war banners.',
    biome: 'europe',
    tier: 3,
    level: 58,
    isBoss: false,
    hp: 178,
    atk: 32,
    mag: 14,
    def: 18,
    spd: 22,
    xpReward: 88,
    goldReward: 70,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Charge',
      element: 'physical',
      multiplier: 1.38,
      appliesStatus: 'bleeding',
    },
  },
  iberic_falcata_rebel: {
    id: 'iberic_falcata_rebel',
    name: 'Falcata Raider',
    category: 'Historical Warrior',
    lore: 'Celtiberian guerrilla of Viriathus striking down mountain passes with a weight-forward curved falcata sword and caetra buckler.',
    biome: 'europe',
    tier: 3,
    level: 66,
    isBoss: false,
    hp: 186,
    atk: 33,
    mag: 14,
    def: 19,
    spd: 25,
    xpReward: 94,
    goldReward: 75,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Slash',
      element: 'physical',
      multiplier: 1.4,
      appliesStatus: 'bleeding',
    },
  },
  roman_legion_automaton: {
    id: 'roman_legion_automaton',
    name: 'Roman Legionary',
    category: 'Historical Warrior',
    lore: 'Disciplined classical heavy infantryman locked behind a curved scutum shield, pilum javelin, and short gladius.',
    biome: 'europe',
    tier: 4,
    level: 84,
    isBoss: false,
    hp: 210,
    atk: 35,
    mag: 16,
    def: 24,
    spd: 19,
    xpReward: 108,
    goldReward: 86,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.42,
      appliesStatus: 'oiled',
    },
  },
  thracian_falx_duelist: {
    id: 'thracian_falx_duelist',
    name: 'Dacian Falxman',
    category: 'Historical Warrior',
    lore: 'Danube highland warrior wielding the terrifying two-handed curved falx blade capable of shearing bronze rims clean in half.',
    biome: 'europe',
    tier: 4,
    level: 96,
    isBoss: false,
    hp: 216,
    atk: 37,
    mag: 15,
    def: 20,
    spd: 25,
    xpReward: 118,
    goldReward: 94,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.45,
      appliesStatus: 'bleeding',
    },
  },
  alpine_glacial_griffin: {
    id: 'alpine_glacial_griffin',
    name: 'Alpine Griffin',
    category: 'Myth',
    lore: 'Scythian-Alpine myth guardian of hidden gold veins, half mountain-eagle and half lion perched above snowy passes.',
    biome: 'europe',
    tier: 5,
    level: 108,
    isBoss: false,
    hp: 226,
    atk: 36,
    mag: 28,
    def: 21,
    spd: 27,
    xpReward: 126,
    goldReward: 100,
    weakness: 'fire',
    signatureSkill: {
      name: 'Gale Slash',
      element: 'storm',
      multiplier: 1.45,
      appliesStatus: 'drenched',
    },
  },
  leshy_hercynian_stalker: {
    id: 'leshy_hercynian_stalker',
    name: 'Forest Leshy',
    category: 'Myth',
    lore: 'Ancient Slavic-Germanic lord of the untamed Hercynian woods, weaving bewildering illusions among horned oak shadows.',
    biome: 'europe',
    tier: 5,
    level: 114,
    isBoss: false,
    hp: 234,
    atk: 34,
    mag: 33,
    def: 22,
    spd: 24,
    xpReward: 134,
    goldReward: 106,
    weakness: 'fire',
    signatureSkill: {
      name: 'Earth Snare',
      element: 'earth',
      multiplier: 1.46,
      appliesStatus: 'slowed',
    },
  },

  // Greenland (Thule & Saqqaq Arctic — Tier 2–3)
  skraeling_narwhal_hunter: {
    id: 'skraeling_narwhal_hunter',
    name: 'Dorset Lancer',
    category: 'Historical Warrior',
    lore: 'Palaeo-Inuit sea-ice tracker wielding barbed bone toggle-harpoons and spiral narwhal-ivory lances across pack ice.',
    biome: 'greenland',
    tier: 2,
    level: 28,
    isBoss: false,
    hp: 144,
    atk: 26,
    mag: 11,
    def: 14,
    spd: 21,
    xpReward: 64,
    goldReward: 48,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.34,
      appliesStatus: 'bleeding',
    },
  },
  thule_frost_stalker: {
    id: 'thule_frost_stalker',
    name: 'Thule Harpooner',
    category: 'Historical Warrior',
    lore: 'Master kayak navigator and bow-hunter of the early Kalaallit Thule culture armed with sinew-backed driftwood bows.',
    biome: 'greenland',
    tier: 2,
    level: 35,
    isBoss: false,
    hp: 150,
    atk: 27,
    mag: 12,
    def: 15,
    spd: 20,
    xpReward: 68,
    goldReward: 52,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.35,
      appliesStatus: 'bleeding',
    },
  },
  inuit_qivittoq_wanderer: {
    id: 'inuit_qivittoq_wanderer',
    name: 'Qivittoq',
    category: 'Legend',
    lore: 'Kalaallit legend of outcasts who fled into Greenland’s inland ice-caps, gaining uncanny speed across cliff and storm.',
    biome: 'greenland',
    tier: 2,
    level: 44,
    isBoss: false,
    hp: 160,
    atk: 27,
    mag: 21,
    def: 15,
    spd: 24,
    xpReward: 76,
    goldReward: 60,
    weakness: 'fire',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.38,
      appliesStatus: 'cursed',
    },
  },
  glacier_wight: {
    id: 'glacier_wight',
    name: 'Glacier Wight',
    category: 'Myth',
    lore: 'Rime-bound spirit awakened by Sedna’s ocean squalls along basalt fjord walls.',
    biome: 'greenland',
    tier: 3,
    level: 55,
    isBoss: false,
    hp: 170,
    atk: 20,
    mag: 30,
    def: 16,
    spd: 21,
    xpReward: 84,
    goldReward: 66,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Storm',
      element: 'water',
      multiplier: 1.4,
      appliesStatus: 'drenched',
    },
  },
  tupilaq_bone_chimera: {
    id: 'tupilaq_bone_chimera',
    name: 'Tupilaq',
    category: 'Myth',
    lore: 'Angakkuq shamanic avenger bound from polar-bear ribs, seal tendons, and raven beaks to stalk oathbreakers.',
    biome: 'greenland',
    tier: 3,
    level: 62,
    isBoss: false,
    hp: 178,
    atk: 29,
    mag: 24,
    def: 18,
    spd: 22,
    xpReward: 88,
    goldReward: 70,
    weakness: 'fire',
    signatureSkill: {
      name: 'Curse Hex',
      element: 'curse',
      multiplier: 1.41,
      appliesStatus: 'cursed',
    },
  },
  norse_draugr_mariner: {
    id: 'norse_draugr_mariner',
    name: 'Sea Draugr',
    category: 'Legend',
    lore: 'Undead Norse colonist from the frozen Eastern Settlement still clutching salt-rusted broadaxes on sunken hulls.',
    biome: 'greenland',
    tier: 3,
    level: 68,
    isBoss: false,
    hp: 185,
    atk: 31,
    mag: 16,
    def: 19,
    spd: 19,
    xpReward: 90,
    goldReward: 70,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Cleave',
      element: 'water',
      multiplier: 1.42,
      appliesStatus: 'drenched',
    },
  },

  // North America (Cahokia, Haudenosaunee & Mesoamerica — Tier 3–5)
  iroquois_warclub_scout: {
    id: 'iroquois_warclub_scout',
    name: 'Mohawk Scout',
    category: 'Historical Warrior',
    lore: 'Forest runner of the Five Nations Confederacy skilled in silent flank ambushes with carved hickory ball-headed war-clubs.',
    biome: 'north_america',
    tier: 3,
    level: 58,
    isBoss: false,
    hp: 168,
    atk: 29,
    mag: 12,
    def: 16,
    spd: 25,
    xpReward: 86,
    goldReward: 68,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Charge',
      element: 'physical',
      multiplier: 1.37,
      appliesStatus: 'bleeding',
    },
  },
  cahokia_falcon_warrior: {
    id: 'cahokia_falcon_warrior',
    name: 'Falcon Warrior',
    category: 'Historical Warrior',
    lore: 'Mississippian champion wearing hammered Lake Superior copper falcon plates atop earthen temple-mound palisades.',
    biome: 'north_america',
    tier: 3,
    level: 72,
    isBoss: false,
    hp: 175,
    atk: 31,
    mag: 14,
    def: 18,
    spd: 24,
    xpReward: 92,
    goldReward: 72,
    weakness: 'curse',
    signatureSkill: {
      name: 'Storm Charge',
      element: 'storm',
      multiplier: 1.38,
    },
  },
  jaguar_stalker: {
    id: 'jaguar_stalker',
    name: 'Jaguar Warrior',
    category: 'Myth',
    lore: 'Maya underworld Ocelotl night-prowler leaping through limestone cenotes with obsidian-edged clubs.',
    biome: 'north_america',
    tier: 4,
    level: 90,
    isBoss: false,
    hp: 195,
    atk: 34,
    mag: 14,
    def: 16,
    spd: 26,
    xpReward: 105,
    goldReward: 80,
    weakness: 'fire',
    signatureSkill: {
      name: 'Obsidian Pounce',
      element: 'physical',
      multiplier: 1.4,
      appliesStatus: 'bleeding',
    },
  },
  purepecha_copper_axeman: {
    id: 'purepecha_copper_axeman',
    name: 'Purépecha Axeman',
    category: 'Historical Warrior',
    lore: 'Tarascan metallurgist-warrior from Lake Pátzcuaro whose tin-bronze axes and helmets repelled imperial Aztec invasions.',
    biome: 'north_america',
    tier: 4,
    level: 100,
    isBoss: false,
    hp: 206,
    atk: 35,
    mag: 15,
    def: 21,
    spd: 22,
    xpReward: 112,
    goldReward: 88,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.43,
      appliesStatus: 'oiled',
    },
  },
  aztec_eagle_champion: {
    id: 'aztec_eagle_champion',
    name: 'Eagle Knight',
    category: 'Historical Warrior',
    lore: 'Elite Cuāuhtli noble warrior of the Triple Alliance wielding an obsidian-studded macuahuitl and feathered chimalli shield.',
    biome: 'north_america',
    tier: 5,
    level: 115,
    isBoss: false,
    hp: 218,
    atk: 36,
    mag: 18,
    def: 20,
    spd: 26,
    xpReward: 122,
    goldReward: 95,
    weakness: 'storm',
    signatureSkill: {
      name: 'Solar Slash',
      element: 'fire',
      multiplier: 1.44,
      appliesStatus: 'burning',
    },
  },
  wendigo_frost_hunger: {
    id: 'wendigo_frost_hunger',
    name: 'Wendigo',
    category: 'Myth',
    lore: 'Algonquian legend of the winter-famine spirit whose heart of black ice drives hunters deep into frozen spruce forests.',
    biome: 'north_america',
    tier: 5,
    level: 124,
    isBoss: false,
    hp: 228,
    atk: 36,
    mag: 28,
    def: 19,
    spd: 27,
    xpReward: 132,
    goldReward: 104,
    weakness: 'fire',
    signatureSkill: {
      name: 'Oil Cleave',
      element: 'curse',
      multiplier: 1.47,
      appliesStatus: 'cursed',
    },
  },

  // South America (Moche, Nazca, Inca & Mapuche — Tier 4–6)
  inca_sinchi_maceman: {
    id: 'inca_sinchi_maceman',
    name: 'Inca Maceman',
    category: 'Historical Warrior',
    lore: 'Highland Quechua war-leader of Tawantinsuyu shattering stone battlements with six-pointed bronze champi star-maces.',
    biome: 'south_america',
    tier: 4,
    level: 88,
    isBoss: false,
    hp: 194,
    atk: 33,
    mag: 14,
    def: 20,
    spd: 22,
    xpReward: 106,
    goldReward: 84,
    weakness: 'storm',
    signatureSkill: {
      name: 'Oil Slam',
      element: 'physical',
      multiplier: 1.4,
      appliesStatus: 'oiled',
    },
  },
  moche_condor_lancer: {
    id: 'moche_condor_lancer',
    name: 'Moche Lancer',
    category: 'Historical Warrior',
    lore: 'Ceremonial champion of the Moche adobe pyramids armed with copper tumi crescents and highland condor crests.',
    biome: 'south_america',
    tier: 4,
    level: 100,
    isBoss: false,
    hp: 205,
    atk: 35,
    mag: 16,
    def: 19,
    spd: 25,
    xpReward: 112,
    goldReward: 88,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.42,
      appliesStatus: 'bleeding',
    },
  },
  andean_inti_golem: {
    id: 'andean_inti_golem',
    name: 'Inti Golem',
    category: 'Myth',
    lore: 'Sun-forged stone sentinel raised around Tiwanaku’s Gate of the Sun, pulsing with midday solar heat.',
    biome: 'south_america',
    tier: 5,
    level: 122,
    isBoss: false,
    hp: 230,
    atk: 37,
    mag: 22,
    def: 26,
    spd: 16,
    xpReward: 128,
    goldReward: 102,
    weakness: 'water',
    signatureSkill: {
      name: 'Solar Beam',
      element: 'fire',
      multiplier: 1.45,
      appliesStatus: 'burning',
    },
  },
  mapuche_toqui_lancer: {
    id: 'mapuche_toqui_lancer',
    name: 'Mapuche Lancer',
    category: 'Historical Warrior',
    lore: 'Southern Araucanian war-chief bearing the sacred polished-basalt toqui axe and twenty-foot colihue bamboo pike.',
    biome: 'south_america',
    tier: 5,
    level: 132,
    isBoss: false,
    hp: 232,
    atk: 38,
    mag: 16,
    def: 22,
    spd: 26,
    xpReward: 136,
    goldReward: 108,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.46,
      appliesStatus: 'bleeding',
    },
  },
  nazca_geoglyph_wisp: {
    id: 'nazca_geoglyph_wisp',
    name: 'Nazca Condor',
    category: 'Myth',
    lore: 'Luminous desert phantom tracing monumental astronomical bird-lines across Peru’s arid coastal pampa.',
    biome: 'south_america',
    tier: 6,
    level: 142,
    isBoss: false,
    hp: 238,
    atk: 24,
    mag: 38,
    def: 21,
    spd: 24,
    xpReward: 142,
    goldReward: 114,
    weakness: 'curse',
    signatureSkill: {
      name: 'Frost Beam',
      element: 'astral',
      multiplier: 1.46,
      appliesStatus: 'slowed',
    },
  },
  amaru_cloud_serpent: {
    id: 'amaru_cloud_serpent',
    name: 'Andean Amaru',
    category: 'Myth',
    lore: 'Andean cosmic dragon bridging subterranean springs and hailstorms, revered in Quechua cosmology as bringer of mountain rain.',
    biome: 'south_america',
    tier: 6,
    level: 150,
    isBoss: false,
    hp: 248,
    atk: 30,
    mag: 40,
    def: 22,
    spd: 25,
    xpReward: 152,
    goldReward: 122,
    weakness: 'fire',
    signatureSkill: {
      name: 'Tidal Wave',
      element: 'water',
      multiplier: 1.49,
      appliesStatus: 'drenched',
    },
  },

  // Mediterranean, Nile & Mesopotamia (Tier 5–8 + Bosses Talos & Apep)
  spartan_bronze_hoplite: {
    id: 'spartan_bronze_hoplite',
    name: 'Spartan Hoplite',
    category: 'Historical Warrior',
    lore: 'Laconian heavy phalangite clad in crimson wool cloak and Corinthian bronze helm, locking shield-to-shield along narrow passes.',
    biome: 'mediterranean',
    tier: 5,
    level: 114,
    isBoss: false,
    hp: 232,
    atk: 37,
    mag: 14,
    def: 25,
    spd: 20,
    xpReward: 134,
    goldReward: 110,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.45,
      appliesStatus: 'bleeding',
    },
  },
  minotaur_raider: {
    id: 'minotaur_raider',
    name: 'Cretan Minotaur',
    category: 'Myth',
    lore: 'Bull-headed guardian of King Minos’ subterranean Cretan labyrinth wielding a ceremonial double-bladed labrys axe.',
    biome: 'mediterranean',
    tier: 5,
    level: 125,
    isBoss: false,
    hp: 240,
    atk: 39,
    mag: 18,
    def: 22,
    spd: 21,
    xpReward: 145,
    goldReward: 120,
    weakness: 'water',
    signatureSkill: {
      name: 'Caldera Gore',
      element: 'fire',
      multiplier: 1.5,
      appliesStatus: 'burning',
    },
  },
  assyrian_siege_immortal: {
    id: 'assyrian_siege_immortal',
    name: 'Assyrian Lancer',
    category: 'Historical Warrior',
    lore: 'Neo-Assyrian siege-corps veteran clad in laced iron scale mail, carrying a wicker tower-shield and composite bow.',
    biome: 'mediterranean',
    tier: 6,
    level: 138,
    isBoss: false,
    hp: 250,
    atk: 40,
    mag: 16,
    def: 26,
    spd: 20,
    xpReward: 152,
    goldReward: 128,
    weakness: 'water',
    signatureSkill: {
      name: 'Iron Volley',
      element: 'physical',
      multiplier: 1.48,
      appliesStatus: 'oiled',
    },
  },
  clay_golem: {
    id: 'clay_golem',
    name: 'Sumerian Golem',
    category: 'Myth',
    lore: 'Kiln-baked Tigris silt colossus inscribed with cuneiform temple seals from ancient Eridu.',
    biome: 'mediterranean',
    tier: 6,
    level: 148,
    isBoss: false,
    hp: 255,
    atk: 40,
    mag: 16,
    def: 26,
    spd: 17,
    xpReward: 158,
    goldReward: 132,
    weakness: 'water',
    signatureSkill: {
      name: 'Iron Slam',
      element: 'physical',
      multiplier: 1.48,
    },
  },
  anubis_duat_jackal: {
    id: 'anubis_duat_jackal',
    name: 'Anubite Jackal',
    category: 'Myth',
    lore: 'Jackal-headed psychopomp standing vigil beside the Hall of Two Truths where souls are weighed against Ma’at’s feather.',
    biome: 'mediterranean',
    tier: 7,
    level: 170,
    isBoss: false,
    hp: 270,
    atk: 38,
    mag: 32,
    def: 24,
    spd: 24,
    xpReward: 175,
    goldReward: 145,
    weakness: 'fire',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.5,
      appliesStatus: 'cursed',
    },
  },
  gorgon_aegean_petrifier: {
    id: 'gorgon_aegean_petrifier',
    name: 'Aegean Gorgon',
    category: 'Myth',
    lore: 'Archaic Greek island terror with golden wings and serpent hair whose glare freezes mariners to limestone pillars.',
    biome: 'mediterranean',
    tier: 7,
    level: 182,
    isBoss: false,
    hp: 280,
    atk: 36,
    mag: 38,
    def: 24,
    spd: 26,
    xpReward: 186,
    goldReward: 155,
    weakness: 'storm',
    signatureSkill: {
      name: 'Venom Beam',
      element: 'earth',
      multiplier: 1.53,
      appliesStatus: 'venom',
    },
  },

  // Sub-Saharan Africa (Mali, Kush, Songhai & Great Zimbabwe — Tier 6–8)
  mali_savanna_lancer: {
    id: 'mali_savanna_lancer',
    name: 'Mali Lancer',
    category: 'Historical Warrior',
    lore: 'Mandinka farariya cavalryman guarding Niger gold-caravans with broad iron-tipped lances and quilted cotton armor.',
    biome: 'africa',
    tier: 6,
    level: 138,
    isBoss: false,
    hp: 248,
    atk: 40,
    mag: 18,
    def: 22,
    spd: 27,
    xpReward: 155,
    goldReward: 132,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.48,
      appliesStatus: 'bleeding',
    },
  },
  kandake_royal_spear: {
    id: 'kandake_royal_spear',
    name: 'Kandake Guard',
    category: 'Historical Warrior',
    lore: 'Elite sentinel of Queen Amanirenas of Meroë, defending Kushite pyramids against northern legions with lion-crested spears.',
    biome: 'africa',
    tier: 6,
    level: 148,
    isBoss: false,
    hp: 256,
    atk: 41,
    mag: 20,
    def: 24,
    spd: 25,
    xpReward: 164,
    goldReward: 138,
    weakness: 'curse',
    signatureSkill: {
      name: 'Flame Thrust',
      element: 'fire',
      multiplier: 1.49,
      appliesStatus: 'burning',
    },
  },
  nubian_kushite_archer: {
    id: 'nubian_kushite_archer',
    name: 'Kushite Archer',
    category: 'Historical Warrior',
    lore: 'Renowned Ta-Seti ("Land of the Bow") Nubian longbowman famed across the ancient Nile for unerring precision.',
    biome: 'africa',
    tier: 7,
    level: 162,
    isBoss: false,
    hp: 266,
    atk: 42,
    mag: 24,
    def: 23,
    spd: 26,
    xpReward: 174,
    goldReward: 146,
    weakness: 'water',
    signatureSkill: {
      name: 'Solar Volley',
      element: 'fire',
      multiplier: 1.5,
      appliesStatus: 'burning',
    },
  },
  songhai_sofa_shieldman: {
    id: 'songhai_sofa_shieldman',
    name: 'Songhai Guard',
    category: 'Historical Warrior',
    lore: 'Disciplined West African Sofa regular infantryman marching to war-drums behind rawhide shields and crescent sabres.',
    biome: 'africa',
    tier: 7,
    level: 174,
    isBoss: false,
    hp: 278,
    atk: 43,
    mag: 20,
    def: 27,
    spd: 22,
    xpReward: 184,
    goldReward: 154,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Ward',
      element: 'physical',
      multiplier: 1.52,
      appliesStatus: 'oiled',
    },
  },
  zimbabwe_stone_guardian: {
    id: 'zimbabwe_stone_guardian',
    name: 'Stone Sentinel',
    category: 'Myth',
    lore: 'Soapstone Chapungu eagle monolith from Great Zimbabwe’s dry-laid granite walls awakened to guard ancestral relics.',
    biome: 'africa',
    tier: 8,
    level: 188,
    isBoss: false,
    hp: 298,
    atk: 43,
    mag: 30,
    def: 30,
    spd: 19,
    xpReward: 196,
    goldReward: 164,
    weakness: 'curse',
    signatureSkill: {
      name: 'Stone Quake',
      element: 'earth',
      multiplier: 1.54,
      appliesStatus: 'oiled',
    },
  },
  impundulu_storm_bird: {
    id: 'impundulu_storm_bird',
    name: 'Impundulu',
    category: 'Myth',
    lore: 'Southern African Xhosa and Zulu storm-spirit whose black-and-white wings hurl lightning bolts onto high savanna ridges.',
    biome: 'africa',
    tier: 8,
    level: 198,
    isBoss: false,
    hp: 296,
    atk: 38,
    mag: 44,
    def: 24,
    spd: 29,
    xpReward: 208,
    goldReward: 174,
    weakness: 'earth',
    signatureSkill: {
      name: 'Storm Beam',
      element: 'storm',
      multiplier: 1.56,
      appliesStatus: 'drenched',
    },
  },

  // India & Mainland Asia (Vedic Saraswati, Steppe & Dynastic Zhou — Tier 6–8)
  kshatriya_urumi_duelist: {
    id: 'kshatriya_urumi_duelist',
    name: 'Kshatriya',
    category: 'Historical Warrior',
    lore: 'Classical Indian martial master swirling flexible whip-steel urumi blades alongside long-draw bamboo war-bows.',
    biome: 'asia',
    tier: 6,
    level: 136,
    isBoss: false,
    hp: 242,
    atk: 40,
    mag: 18,
    def: 21,
    spd: 27,
    xpReward: 154,
    goldReward: 130,
    weakness: 'water',
    signatureSkill: {
      name: 'Gale Storm',
      element: 'physical',
      multiplier: 1.47,
      appliesStatus: 'bleeding',
    },
  },
  astral_naga: {
    id: 'astral_naga',
    name: 'Astral Naga',
    category: 'Myth',
    lore: 'Subterranean serpent-deity guarding sunken stepwells and river shrines of the ancient Vedic Saraswati.',
    biome: 'asia',
    tier: 6,
    level: 150,
    isBoss: false,
    hp: 250,
    atk: 26,
    mag: 41,
    def: 22,
    spd: 23,
    xpReward: 165,
    goldReward: 138,
    weakness: 'curse',
    signatureSkill: {
      name: 'Stepwell Deluge',
      element: 'water',
      multiplier: 1.48,
      appliesStatus: 'drenched',
    },
  },
  scythian_gilded_cataphract: {
    id: 'scythian_gilded_cataphract',
    name: 'Saka Cataphract',
    category: 'Historical Warrior',
    lore: 'Eurasian Saka-Scythian heavy cavalryman armored in bronze scale and gold-stag plaques sweeping across the Silk Steppe.',
    biome: 'asia',
    tier: 7,
    level: 164,
    isBoss: false,
    hp: 270,
    atk: 43,
    mag: 20,
    def: 26,
    spd: 25,
    xpReward: 178,
    goldReward: 148,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.5,
      appliesStatus: 'bleeding',
    },
  },
  terracotta_sentinel: {
    id: 'terracotta_sentinel',
    name: 'Terracotta Guard',
    category: 'Historical Warrior',
    lore: 'Fired clay-and-bronze dynastic sentinel armed with a Warring States ge dagger-axe halberd.',
    biome: 'asia',
    tier: 7,
    level: 175,
    isBoss: false,
    hp: 280,
    atk: 44,
    mag: 18,
    def: 28,
    spd: 20,
    xpReward: 185,
    goldReward: 154,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.52,
      appliesStatus: 'armor_break',
    },
  },
  vedic_yaksha_monk: {
    id: 'vedic_yaksha_monk',
    name: 'Vedic Yaksha',
    category: 'Myth',
    lore: 'Mountain nature-spirit and guardian of subterranean treasures honored across ancient Gandharan and Mauryan shrines.',
    biome: 'asia',
    tier: 8,
    level: 195,
    isBoss: false,
    hp: 295,
    atk: 36,
    mag: 40,
    def: 26,
    spd: 24,
    xpReward: 200,
    goldReward: 168,
    weakness: 'curse',
    signatureSkill: {
      name: 'Flame Strike',
      element: 'fire',
      multiplier: 1.54,
      appliesStatus: 'burning',
    },
  },
  garuda_solar_raptor: {
    id: 'garuda_solar_raptor',
    name: 'Garuda',
    category: 'Myth',
    lore: 'Blazing Hindu-Buddhist sky-king whose golden pinions part monsoon tempests and devour astral serpents.',
    biome: 'asia',
    tier: 8,
    level: 202,
    isBoss: false,
    hp: 304,
    atk: 42,
    mag: 42,
    def: 25,
    spd: 29,
    xpReward: 214,
    goldReward: 180,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Charge',
      element: 'fire',
      multiplier: 1.56,
      appliesStatus: 'burning',
    },
  },

  // Japan (Jomon, Emishi & Yamato Volcanic Isles — Tier 7–9)
  jomon_clay_dogu: {
    id: 'jomon_clay_dogu',
    name: 'Clay Dogu',
    category: 'Myth',
    lore: 'Cord-marked prehistoric clay figurine with goggle-eyed Shakōki gaze, imbued with ancient hearth-shrine spirits.',
    biome: 'japan',
    tier: 7,
    level: 168,
    isBoss: false,
    hp: 274,
    atk: 34,
    mag: 38,
    def: 27,
    spd: 19,
    xpReward: 180,
    goldReward: 150,
    weakness: 'water',
    signatureSkill: {
      name: 'Astral Beam',
      element: 'astral',
      multiplier: 1.5,
      appliesStatus: 'suspended',
    },
  },
  emishi_warabite_rider: {
    id: 'emishi_warabite_rider',
    name: 'Emishi Rider',
    category: 'Historical Warrior',
    lore: 'Northern Tohoku horse-archer wielding the fern-hilted warabite-tō curved blade that inspired the earliest Japanese tachi.',
    biome: 'japan',
    tier: 7,
    level: 178,
    isBoss: false,
    hp: 284,
    atk: 44,
    mag: 22,
    def: 24,
    spd: 28,
    xpReward: 192,
    goldReward: 160,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Slash',
      element: 'physical',
      multiplier: 1.52,
      appliesStatus: 'bleeding',
    },
  },
  yamato_tengu_duelist: {
    id: 'yamato_tengu_duelist',
    name: 'Kurama Tengu',
    category: 'Myth',
    lore: 'Winged mountain ascetic of Mount Kurama rumored to teach secret swordsmanship to legendary Yamato heroes.',
    biome: 'japan',
    tier: 8,
    level: 196,
    isBoss: false,
    hp: 296,
    atk: 46,
    mag: 26,
    def: 24,
    spd: 29,
    xpReward: 206,
    goldReward: 172,
    weakness: 'fire',
    signatureSkill: {
      name: 'Storm Slash',
      element: 'storm',
      multiplier: 1.54,
      appliesStatus: 'stunned',
    },
  },
  sohei_naginata_monk: {
    id: 'sohei_naginata_monk',
    name: 'Sohei Monk',
    category: 'Historical Warrior',
    lore: 'White-cowled mountain warrior-monk guarding sacred cedar temples with wide sweeping strokes of a long-shafted naginata.',
    biome: 'japan',
    tier: 8,
    level: 208,
    isBoss: false,
    hp: 312,
    atk: 47,
    mag: 28,
    def: 27,
    spd: 26,
    xpReward: 222,
    goldReward: 185,
    weakness: 'curse',
    signatureSkill: {
      name: 'Iron Slash',
      element: 'physical',
      multiplier: 1.56,
      appliesStatus: 'oiled',
    },
  },
  kitsune_shrine_spirit: {
    id: 'kitsune_shrine_spirit',
    name: 'Inari Kitsune',
    category: 'Myth',
    lore: 'Centuries-old celestial fox messenger of Mount Inari wreathed in crimson foxfire beneath vermilion torii gates.',
    biome: 'japan',
    tier: 9,
    level: 224,
    isBoss: false,
    hp: 332,
    atk: 32,
    mag: 48,
    def: 25,
    spd: 28,
    xpReward: 242,
    goldReward: 200,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Volley',
      element: 'fire',
      multiplier: 1.58,
      appliesStatus: 'burning',
    },
  },
  oni_iron_kanabo: {
    id: 'oni_iron_kanabo',
    name: 'Iron Oni',
    category: 'Myth',
    lore: 'Horned vermilion mountain demon of ancient Kyoto passes swinging an iron-studded kanabo war-club.',
    biome: 'japan',
    tier: 9,
    level: 230,
    isBoss: false,
    hp: 350,
    atk: 51,
    mag: 24,
    def: 29,
    spd: 23,
    xpReward: 252,
    goldReward: 210,
    weakness: 'water',
    signatureSkill: {
      name: 'Storm Slam',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
  },

  // Australia (Ancient Songline & Dreamtime Outback — Tier 8–9 + Tier 10 Boss)
  kalkadoon_boomerang_tracker: {
    id: 'kalkadoon_boomerang_tracker',
    name: 'Kalkadoon Tracker',
    category: 'Historical Warrior',
    lore: 'Fearless Queensland gorge defender famed for tight defensive formations using narrow mulga shields and heavy killer-boomerangs.',
    biome: 'australia',
    tier: 8,
    level: 186,
    isBoss: false,
    hp: 296,
    atk: 45,
    mag: 24,
    def: 26,
    spd: 27,
    xpReward: 198,
    goldReward: 166,
    weakness: 'fire',
    signatureSkill: {
      name: 'Iron Slash',
      element: 'physical',
      multiplier: 1.52,
      appliesStatus: 'bleeding',
    },
  },
  wandjina_spirit: {
    id: 'wandjina_spirit',
    name: 'Wandjina',
    category: 'Myth',
    lore: 'Mouthless Dreamtime sky-ancestor painted on Kimberley sandstone shelters, commanding seasonal monsoon lightning and rain.',
    biome: 'australia',
    tier: 8,
    level: 200,
    isBoss: false,
    hp: 305,
    atk: 28,
    mag: 46,
    def: 25,
    spd: 25,
    xpReward: 210,
    goldReward: 176,
    weakness: 'earth',
    signatureSkill: {
      name: 'Tidal Nova',
      element: 'storm',
      multiplier: 1.54,
      appliesStatus: 'drenched',
    },
  },
  mimi_rock_art_shadow: {
    id: 'mimi_rock_art_shadow',
    name: 'Mimi Spirit',
    category: 'Myth',
    lore: 'Slender ochre rock-art spirit of Arnhem Land escarpments that taught mortals hunting and slips through hairline stone cracks.',
    biome: 'australia',
    tier: 8,
    level: 212,
    isBoss: false,
    hp: 318,
    atk: 38,
    mag: 42,
    def: 24,
    spd: 30,
    xpReward: 228,
    goldReward: 190,
    weakness: 'water',
    signatureSkill: {
      name: 'Star Thrust',
      element: 'astral',
      multiplier: 1.56,
      appliesStatus: 'suspended',
    },
  },
  billabong_bunyip: {
    id: 'billabong_bunyip',
    name: 'Billabong Bunyip',
    category: 'Myth',
    lore: 'Amphibious Murray-Darling Dreamtime terror lurking in reed-choked billabongs and echoing across dusk waterholes.',
    biome: 'australia',
    tier: 9,
    level: 222,
    isBoss: false,
    hp: 340,
    atk: 48,
    mag: 22,
    def: 29,
    spd: 23,
    xpReward: 245,
    goldReward: 205,
    weakness: 'fire',
    signatureSkill: {
      name: 'Earth Charge',
      element: 'earth',
      multiplier: 1.58,
      appliesStatus: 'venom',
    },
  },
  uluru_dreamtime_dingo: {
    id: 'uluru_dreamtime_dingo',
    name: 'Fire Dingo',
    category: 'Myth',
    lore: 'Songline guardian hound sculpted of glowing red sandstone running along ancient Uluru fire-paths.',
    biome: 'australia',
    tier: 9,
    level: 235,
    isBoss: false,
    hp: 355,
    atk: 50,
    mag: 32,
    def: 26,
    spd: 28,
    xpReward: 260,
    goldReward: 215,
    weakness: 'water',
    signatureSkill: {
      name: 'Venom Bite',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
  },
  yowie_red_ridge_titan: {
    id: 'yowie_red_ridge_titan',
    name: 'Yowie',
    category: 'Legend',
    lore: 'Towering nocturnal bush-guardian of eastern Australian sandstone gorges said to hurl ironwood logs across misted ridges.',
    biome: 'australia',
    tier: 9,
    level: 240,
    isBoss: false,
    hp: 368,
    atk: 53,
    mag: 26,
    def: 31,
    spd: 24,
    xpReward: 270,
    goldReward: 225,
    weakness: 'fire',
    signatureSkill: {
      name: 'Stone Strike',
      element: 'earth',
      multiplier: 1.62,
      appliesStatus: 'oiled',
    },
  },

  // World Bosses
  talos_boss: {
    id: 'talos_boss',
    name: 'Talos',
    category: 'Myth',
    lore: 'Hephaestus’ towering bronze sentinel patrolling Crete’s shores with a single vein of molten ichor sealed at its ankle.',
    biome: 'ancient_greece',
    tier: 8,
    level: 200,
    isBoss: true,
    hp: 420,
    atk: 44,
    mag: 28,
    def: 30,
    spd: 17,
    xpReward: 420,
    goldReward: 380,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Nova',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Bronze Sentinel of the Harbor',
        mechanic: 'High physical armor; vulnerable to Water/Drenched cooling reactions.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — White-Hot Caldera Core',
        mechanic: 'Ignites furnace body (+25% ATK); attacks inflict Burning every other turn.',
        atkBoostPct: 25,
        spdBoost: 4,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Fractured Ankle-Seal',
        mechanic: 'Ichor leaks violently (+40% ATK, +8 SPD, -30% DEF): race to shatter the bronze seal.',
        atkBoostPct: 40,
        spdBoost: 8,
      },
    ],
  },
  apep_boss: {
    id: 'apep_boss',
    name: 'Apep',
    category: 'Myth',
    lore: 'Primordial serpent of chaos dwelling in the Duat abyss, surfacing only after dusk each night to swallow Ra’s solar barge.',
    biome: 'mediterranean',
    spawnTime: 'night',
    tier: 9,
    level: 225,
    isBoss: true,
    hp: 520,
    atk: 42,
    mag: 48,
    def: 24,
    spd: 24,
    xpReward: 650,
    goldReward: 550,
    weakness: 'fire',
    signatureSkill: {
      name: 'Oil Wave',
      element: 'curse',
      multiplier: 1.55,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Solar Eclipse Coil',
        mechanic: 'Applies Cursed seals; tests defensive stances and early status cleansing.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 65,
        title: 'Phase II — Scales of the Abyss',
        mechanic: 'Sheds cosmic scales (+20% ATK, +5 SPD) and retaliates with Abyssal Venom.',
        atkBoostPct: 20,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 30,
        title: 'Phase III — Unraveling of Ma’at',
        mechanic: 'Frenzied chaos (+45% ATK, +10 SPD). Solar Fire synergies deal +50% amplified damage.',
        atkBoostPct: 45,
        spdBoost: 10,
      },
    ],
  },
  yurlunggur_boss: {
    id: 'yurlunggur_boss',
    name: 'Yurlunggur',
    category: 'Myth',
    lore: 'Great Dreamtime Rainbow Serpent whose prismatic coils carved gorges, billabongs, and monsoon songlines across Australia.',
    biome: 'australia',
    tier: 10,
    level: 250,
    isBoss: true,
    hp: 640,
    atk: 48,
    mag: 54,
    def: 30,
    spd: 26,
    xpReward: 850,
    goldReward: 720,
    weakness: 'earth',
    signatureSkill: {
      name: 'Tidal Wave',
      element: 'storm',
      multiplier: 1.62,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Awakening of the Waterhole',
        mechanic: 'Floods the Outback with prismatic storm surges; primes Drenched states.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 65,
        title: 'Phase II — Songline Sky-Coil',
        mechanic: 'Ascends into thunderclouds (+25% ATK, +5 SPD) and strikes with Storm arcs.',
        atkBoostPct: 25,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 30,
        title: 'Phase III — Ochre Sovereign of Creation',
        mechanic: 'All-out prismatic tempest (+45% ATK, +10 SPD). Earth & Venom Ruptures deal heavy damage.',
        atkBoostPct: 45,
        spdBoost: 10,
      },
    ],
  },
  chimera_boss: {
    id: 'chimera_boss',
    name: 'Chimera',
    category: 'Myth',
    lore: 'Immortal fire-breathing tri-beast of ancient Greek myth—lion foreparts, alpine goat crest, and venomous serpent tail.',
    biome: 'ancient_greece',
    tier: 5,
    level: 118,
    isBoss: true,
    hp: 340,
    atk: 38,
    mag: 30,
    def: 24,
    spd: 22,
    xpReward: 320,
    goldReward: 290,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Hex',
      element: 'fire',
      multiplier: 1.52,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Lion-Crest Rampage',
        mechanic: 'Sweeps the Alpine passes with scorching fire breaths; primes Burning.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Serpent-Tail Venom Coil',
        mechanic: 'Unleashes serpent tail strikes (+20% ATK, +4 SPD) alongside fire.',
        atkBoostPct: 20,
        spdBoost: 4,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Etruscan Furnace Awakening',
        mechanic: 'Enraged triad (+35% ATK, +7 SPD). Water & Storm reactions break its guard.',
        atkBoostPct: 35,
        spdBoost: 7,
      },
    ],
  },
  cernunnos_boss: {
    id: 'cernunnos_boss',
    name: 'Cernunnos',
    category: 'Myth',
    lore: 'Horned Celtic sovereign of Albion’s sacred groves, crowned with bronze torcs and commanding primal earth-serpents.',
    biome: 'uk',
    tier: 1,
    level: 22,
    isBoss: true,
    hp: 210,
    atk: 26,
    mag: 22,
    def: 17,
    spd: 17,
    xpReward: 165,
    goldReward: 145,
    weakness: 'fire',
    signatureSkill: {
      name: 'Earth Strike',
      element: 'earth',
      multiplier: 1.46,
      appliesStatus: 'armor_break',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Warden of the Oak Ring', mechanic: 'Tests early guard stances with earth-rooted spear thrusts.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Horned Wild Hunt', mechanic: 'Summons grove wind (+18% ATK, +3 SPD) and inflicts Bleeding.', atkBoostPct: 18, spdBoost: 3 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Solstice Grove Fury', mechanic: 'All-out stag charge (+30% ATK, +5 SPD); Fire reactions shatter its bark-ward.', atkBoostPct: 30, spdBoost: 5 },
    ],
  },
  balor_boss: {
    id: 'balor_boss',
    name: 'Balor',
    category: 'Myth',
    lore: 'One-eyed Fomorian war-king of the stormy Irish Sea cliffs whose lifted eyelid unleashes scorching ruin across hillforts.',
    biome: 'uk',
    tier: 2,
    level: 42,
    isBoss: true,
    hp: 265,
    atk: 31,
    mag: 28,
    def: 21,
    spd: 16,
    xpReward: 220,
    goldReward: 190,
    weakness: 'storm',
    signatureSkill: {
      name: 'Flame Beam',
      element: 'fire',
      multiplier: 1.5,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Iron-Clad Fomorian King', mechanic: 'Heavy iron-axe blows backed by thick sea-cliff armor.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Unsheathed Evil Eye', mechanic: 'Opens the Baleful Eye (+20% ATK, +3 SPD), searing targets with Burning.', atkBoostPct: 20, spdBoost: 3 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Searing Tide of Tory', mechanic: 'Relentless fire glare (+35% ATK, +6 SPD); Storm & Water break its gaze.', atkBoostPct: 35, spdBoost: 6 },
    ],
  },
  torngarsuk_boss: {
    id: 'torngarsuk_boss',
    name: 'Torngarsuk',
    category: 'Myth',
    lore: 'Towering Kalaallit guardian spirit of northern pack-ice and aurora fjords whose frost-riven claws shatter longship hulls.',
    biome: 'greenland',
    tier: 3,
    level: 68,
    isBoss: true,
    hp: 310,
    atk: 34,
    mag: 30,
    def: 23,
    spd: 19,
    xpReward: 270,
    goldReward: 240,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Slam',
      element: 'water',
      multiplier: 1.52,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Pack-Ice Sovereign', mechanic: 'Sweeps frozen squalls that prime Drenched across the ice shelf.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Sedna Fjord Blizzard', mechanic: 'Chilling gale fury (+22% ATK, +4 SPD).', atkBoostPct: 22, spdBoost: 4 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Heart of the Polar Night', mechanic: 'Frenzied spirit roar (+38% ATK, +6 SPD); vulnerable to Fire bursts.', atkBoostPct: 38, spdBoost: 6 },
    ],
  },
  fenrir_boss: {
    id: 'fenrir_boss',
    name: 'Fenrir',
    category: 'Myth',
    lore: 'Monstrous Norse wolf straining against dwarven silk-fetters in Midgard’s pine fjords, jaws wide enough to bridge earth and sky.',
    biome: 'scandinavia',
    tier: 3,
    level: 72,
    isBoss: true,
    hp: 315,
    atk: 37,
    mag: 22,
    def: 21,
    spd: 23,
    xpReward: 285,
    goldReward: 250,
    weakness: 'fire',
    signatureSkill: {
      name: 'Venom Bite',
      element: 'physical',
      multiplier: 1.54,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Fettered Iron Beast', mechanic: 'High-speed predatory lunges causing deep Bleeding.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Shattered Dwarf-Chain', mechanic: 'Breaks free (+22% ATK, +5 SPD) with double-jaw frenzy.', atkBoostPct: 22, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Twilight Fang-Tempest', mechanic: 'Apex predator surge (+38% ATK, +8 SPD).', atkBoostPct: 38, spdBoost: 8 },
    ],
  },
  jormungandr_boss: {
    id: 'jormungandr_boss',
    name: 'Jörmungandr',
    category: 'Myth',
    lore: 'Ancient sea-serpent spawn whose venom-drenched coils churn the Norwegian fjords whenever winter storms break.',
    biome: 'scandinavia',
    tier: 4,
    level: 92,
    isBoss: true,
    hp: 355,
    atk: 36,
    mag: 35,
    def: 24,
    spd: 21,
    xpReward: 340,
    goldReward: 300,
    weakness: 'storm',
    signatureSkill: {
      name: 'Venom Wave',
      element: 'earth',
      multiplier: 1.55,
      appliesStatus: 'venom',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Fjord Undertow', mechanic: 'Floods combat with venomous sea-spray.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — World-Coil Constriction', mechanic: 'Tightens oceanic coils (+24% ATK, +4 SPD).', atkBoostPct: 24, spdBoost: 4 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Poisoned Sky-Bellow', mechanic: 'Unleashes Ragnarok venom mists (+40% ATK, +7 SPD).', atkBoostPct: 40, spdBoost: 7 },
    ],
  },
  hercynian_boar_boss: {
    id: 'hercynian_boar_boss',
    name: 'Hercynian Boar',
    category: 'Myth',
    lore: 'Colossal bronze-bristled beast trampling Germanic timber roads and Hercynian forest clearings with ivory tusks harder than spear-iron.',
    biome: 'europe',
    tier: 4,
    level: 88,
    isBoss: true,
    hp: 350,
    atk: 38,
    mag: 18,
    def: 27,
    spd: 20,
    xpReward: 330,
    goldReward: 290,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.55,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Bristle-Wall Charge', mechanic: 'High physical DEF; charges inflict Bleeding.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Shattered Aqueduct Trample', mechanic: 'Crushes shields (+22% ATK, +4 SPD).', atkBoostPct: 22, spdBoost: 4 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Unchecked Gorge Rampage', mechanic: 'Berserk tusk frenzy (+38% ATK, +6 SPD).', atkBoostPct: 38, spdBoost: 6 },
    ],
  },
  piasa_thunderbird_boss: {
    id: 'piasa_thunderbird_boss',
    name: 'Piasa',
    category: 'Myth',
    lore: 'Horned dragon-bird painted upon Mississippian limestone bluffs whose bronze wings summon forked canyon lightning.',
    biome: 'north_america',
    tier: 4,
    level: 94,
    isBoss: true,
    hp: 348,
    atk: 35,
    mag: 37,
    def: 22,
    spd: 25,
    xpReward: 345,
    goldReward: 310,
    weakness: 'earth',
    signatureSkill: {
      name: 'Storm Charge',
      element: 'storm',
      multiplier: 1.56,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — River-Bluff Soar', mechanic: 'Fast storm dives risking Stunned turns.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Copper-Plume Gale', mechanic: 'Supercharges wing-arcs (+22% ATK, +5 SPD).', atkBoostPct: 22, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Sovereign of the Storm-Bluff', mechanic: 'Unrelenting thunder barrage (+38% ATK, +8 SPD).', atkBoostPct: 38, spdBoost: 8 },
    ],
  },
  camazotz_boss: {
    id: 'camazotz_boss',
    name: 'Camazotz',
    category: 'Myth',
    lore: 'Maya underworld bat-deity ruling the House of Bats in Xibalba, emerging only after nightfall from limestone cenotes with obsidian-sharp wings.',
    biome: 'north_america',
    spawnTime: 'night',
    tier: 5,
    level: 120,
    isBoss: true,
    hp: 375,
    atk: 40,
    mag: 36,
    def: 23,
    spd: 27,
    xpReward: 390,
    goldReward: 345,
    weakness: 'fire',
    signatureSkill: {
      name: 'Shadow Cleave',
      element: 'curse',
      multiplier: 1.58,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Cavern Shadow-Wing', mechanic: 'Swift abyssal dives applying Cursed.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Obsidian Wing-Storm', mechanic: 'Siphons courage (+24% ATK, +5 SPD).', atkBoostPct: 24, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Night of the Fifth Sun', mechanic: 'Lethal cenote ambush (+40% ATK, +8 SPD); weak to Solar Fire.', atkBoostPct: 40, spdBoost: 8 },
    ],
  },
  inti_sentinel_boss: {
    id: 'inti_sentinel_boss',
    name: 'Viracocha',
    category: 'Myth',
    lore: 'Towering Tiwanaku monolith-sentinel crowned with solar gold that guards the high Andean sanctuaries of Lake Titicaca.',
    biome: 'south_america',
    tier: 5,
    level: 116,
    isBoss: true,
    hp: 390,
    atk: 41,
    mag: 34,
    def: 28,
    spd: 19,
    xpReward: 385,
    goldReward: 340,
    weakness: 'water',
    signatureSkill: {
      name: 'Solar Strike',
      element: 'fire',
      multiplier: 1.57,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Carved Monolith Guard', mechanic: 'Fortified Andean stone armor; radiates midday Burning.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Noon Solar Ignition', mechanic: 'Channels Inti rays (+24% ATK, +4 SPD).', atkBoostPct: 24, spdBoost: 4 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Cracked Horizon Crown', mechanic: 'Overloaded solar core (+40% ATK, +7 SPD).', atkBoostPct: 40, spdBoost: 7 },
    ],
  },
  amaru_sovereign_boss: {
    id: 'amaru_sovereign_boss',
    name: 'Cloud Amaru',
    category: 'Myth',
    lore: 'Primeval Inca dragon-serpent uniting mountain hail and emerald river-mist above the peaks of Tawantinsuyu.',
    biome: 'south_america',
    tier: 6,
    level: 144,
    isBoss: true,
    hp: 420,
    atk: 40,
    mag: 42,
    def: 26,
    spd: 24,
    xpReward: 440,
    goldReward: 390,
    weakness: 'storm',
    signatureSkill: {
      name: 'Storm Surge',
      element: 'water',
      multiplier: 1.58,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Amazonian Sky-Mist', mechanic: 'Batters explorers with glacial hail and Drenched.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Twin-Headed Hailstorm', mechanic: 'Dual elemental surge (+25% ATK, +5 SPD).', atkBoostPct: 25, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Andean Sovereign Coil', mechanic: 'Sky-splitting monsoon fury (+42% ATK, +8 SPD).', atkBoostPct: 42, spdBoost: 8 },
    ],
  },
  tiamat_abzu_boss: {
    id: 'tiamat_abzu_boss',
    name: 'Tiamat',
    category: 'Myth',
    lore: 'Primordial Mesopotamian salt-sea dragoness surging from the reed-marshes of Eridu bearing Tablet-of-Destinies wards.',
    biome: 'mediterranean',
    tier: 6,
    level: 142,
    isBoss: true,
    hp: 430,
    atk: 39,
    mag: 44,
    def: 27,
    spd: 22,
    xpReward: 450,
    goldReward: 400,
    weakness: 'storm',
    signatureSkill: {
      name: 'Tidal Wave',
      element: 'water',
      multiplier: 1.59,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Bitter Salt-Marsh Surge', mechanic: 'Floods the arena with Drenched tides.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Tablet-of-Destinies Aura', mechanic: 'Hardens primordial scales (+24% ATK, +5 SPD).', atkBoostPct: 24, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Chaos of the First Waters', mechanic: 'Unleashes abyssal fury (+42% ATK, +8 SPD); Storm shreds her salt-ward.', atkBoostPct: 42, spdBoost: 8 },
    ],
  },
  apedemak_boss: {
    id: 'apedemak_boss',
    name: 'Apedemak',
    category: 'Myth',
    lore: 'Three-headed Kushite lion-warrior deity of Nubian temples, wreathed in savanna sunfire and bearing gilded royal spears.',
    biome: 'africa',
    tier: 7,
    level: 168,
    isBoss: true,
    hp: 455,
    atk: 45,
    mag: 38,
    def: 28,
    spd: 25,
    xpReward: 495,
    goldReward: 440,
    weakness: 'water',
    signatureSkill: {
      name: 'Solar Hex',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Golden Temple Guardian', mechanic: 'Relentless royal spear strikes seared with Burning.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Three-Crested Roar', mechanic: 'Calls desert sun-glare (+25% ATK, +5 SPD).', atkBoostPct: 25, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Sovereign of Kushite Arms', mechanic: 'Apex lion frenzy (+42% ATK, +8 SPD).', atkBoostPct: 42, spdBoost: 8 },
    ],
  },
  nyaminyami_boss: {
    id: 'nyaminyami_boss',
    name: 'Nyaminyami',
    category: 'Myth',
    lore: 'Colossal Tonga river spirit with a serpent’s body and tigerfish crest guarding the raging gorges of the Zambezi.',
    biome: 'africa',
    tier: 8,
    level: 196,
    isBoss: true,
    hp: 495,
    atk: 44,
    mag: 46,
    def: 29,
    spd: 24,
    xpReward: 560,
    goldReward: 490,
    weakness: 'earth',
    signatureSkill: {
      name: 'Gale Strike',
      element: 'storm',
      multiplier: 1.61,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Gorge Rapids Coil', mechanic: 'Swirls river currents that apply Drenched.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Tigerfish Tempest', mechanic: 'Surges with electric river-arcs (+26% ATK, +5 SPD).', atkBoostPct: 26, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Wrath of the Dammed Gorge', mechanic: 'Unbridled cataract fury (+44% ATK, +9 SPD).', atkBoostPct: 44, spdBoost: 9 },
    ],
  },
  vrtra_boss: {
    id: 'vrtra_boss',
    name: 'Vritra',
    category: 'Myth',
    lore: 'Vedic storm-blocking serpent coiled around mountain glaciers, hoarding the monsoon rivers until Indra’s vajra splits its scales.',
    biome: 'asia',
    tier: 7,
    level: 172,
    isBoss: true,
    hp: 465,
    atk: 43,
    mag: 45,
    def: 28,
    spd: 23,
    xpReward: 510,
    goldReward: 455,
    weakness: 'storm',
    signatureSkill: {
      name: 'Oil Wave',
      element: 'curse',
      multiplier: 1.6,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Hoarder of the Seven Rivers', mechanic: 'Locks river mana with Cursed cloud-wards.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Iron-Castle Fog', mechanic: 'Manifests thunder-shrouds (+25% ATK, +5 SPD).', atkBoostPct: 25, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Vajra-Cracked Barrier', mechanic: 'Desperate storm-coil barrage (+42% ATK, +8 SPD); Storm splits its core.', atkBoostPct: 42, spdBoost: 8 },
    ],
  },
  jiuding_general_boss: {
    id: 'jiuding_general_boss',
    name: 'Jiuding General',
    category: 'Legend',
    lore: 'Undying Zhou dynasty marshal forged from jade seals and the lost Nine Bronze Cauldrons guarding the mountain roads.',
    biome: 'asia',
    tier: 8,
    level: 198,
    isBoss: true,
    hp: 505,
    atk: 47,
    mag: 40,
    def: 32,
    spd: 24,
    xpReward: 575,
    goldReward: 510,
    weakness: 'curse',
    signatureSkill: {
      name: 'Iron Cleave',
      element: 'physical',
      multiplier: 1.61,
      appliesStatus: 'oiled',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Jade-Seal Phalanx', mechanic: 'Imposing imperial armor; strikes splash cauldron oil.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Mandate of Bronze', mechanic: 'Commands spirit-road echoes (+26% ATK, +5 SPD).', atkBoostPct: 26, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Sovereign of Kunlun', mechanic: 'Relentless halberd sweep (+44% ATK, +8 SPD).', atkBoostPct: 44, spdBoost: 8 },
    ],
  },
  shuten_doji_boss: {
    id: 'shuten_doji_boss',
    name: 'Shuten Doji',
    category: 'Myth',
    lore: 'Legendary Oni monarch of Mount Ōe marching out under midnight moons with an iron kanabō club and volcanic gourds overflowing with crimson venom-wine.',
    biome: 'japan',
    spawnTime: 'night',
    tier: 8,
    level: 192,
    isBoss: true,
    hp: 495,
    atk: 48,
    mag: 38,
    def: 30,
    spd: 24,
    xpReward: 565,
    goldReward: 500,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Quake',
      element: 'fire',
      multiplier: 1.61,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Crimson Sake-Hall', mechanic: 'Crushing iron kanabō blows ignite Burning.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Oni War-Drum', mechanic: 'Drunken volcanic fury (+26% ATK, +5 SPD).', atkBoostPct: 26, spdBoost: 5 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Unbound Demon Sovereign', mechanic: 'Relentless hellfire smashes (+44% ATK, +8 SPD).', atkBoostPct: 44, spdBoost: 8 },
    ],
  },
  yamata_orochi_boss: {
    id: 'yamata_orochi_boss',
    name: 'Yamata Orochi',
    category: 'Myth',
    lore: 'Eight-headed dragon of Izumo legend whose moss-clad back stretches across eight valleys while concealing the Kusanagi blade.',
    biome: 'japan',
    tier: 9,
    level: 226,
    isBoss: true,
    hp: 550,
    atk: 49,
    mag: 50,
    def: 29,
    spd: 26,
    xpReward: 680,
    goldReward: 600,
    weakness: 'fire',
    signatureSkill: {
      name: 'Storm Strike',
      element: 'storm',
      multiplier: 1.63,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Eight-Valley Coils', mechanic: 'Multi-headed slashes inflict heavy Bleeding.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Kusanagi Grass-Cutter Storm', mechanic: 'Draws storm-steel from its tail (+28% ATK, +6 SPD).', atkBoostPct: 28, spdBoost: 6 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Cataclysm of Izumo', mechanic: 'Unleashes all eight crests (+45% ATK, +10 SPD).', atkBoostPct: 45, spdBoost: 10 },
    ],
  },
  baiame_avatar_boss: {
    id: 'baiame_avatar_boss',
    name: 'Baiame',
    category: 'Myth',
    lore: 'Radiant Dreamtime sky-sentinel carved in living ochre and thundercloud quartz guarding the songlines toward Uluru.',
    biome: 'australia',
    tier: 9,
    level: 224,
    isBoss: true,
    hp: 545,
    atk: 47,
    mag: 51,
    def: 30,
    spd: 26,
    xpReward: 675,
    goldReward: 590,
    weakness: 'curse',
    signatureSkill: {
      name: 'Storm Beam',
      element: 'astral',
      multiplier: 1.63,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Ochre Ridge Watcher', mechanic: 'Astral quartz strikes capable of Stun.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Songline Star-Mantle', mechanic: 'Illuminates the desert sky (+28% ATK, +6 SPD).', atkBoostPct: 28, spdBoost: 6 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Trial of the Great Serpent', mechanic: 'Final guardian judgment before Yurlunggur (+45% ATK, +9 SPD).', atkBoostPct: 45, spdBoost: 9 },
    ],
  },
  hades_raid_boss: {
    id: 'hades_raid_boss',
    name: 'Hades',
    category: 'Myth',
    lore: 'Sovereign of Tartarus and wielder of the Helm of Darkness, presiding over the Elysian Fields and the River Styx where mortal and mythic destinies converge in eternal raid trial.',
    biome: 'ancient_greece',
    tier: 10,
    level: 230,
    isBoss: true,
    hp: 680,
    atk: 54,
    mag: 58,
    def: 35,
    spd: 28,
    xpReward: 850,
    goldReward: 750,
    weakness: 'storm',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.72,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Helm of Darkness Veil', mechanic: 'Shadow strikes drain life and apply Cursed status.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Bident of Tartarus Depths', mechanic: 'Unleashes Styx torrents (+32% ATK, +8 SPD).', atkBoostPct: 32, spdBoost: 8 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Sovereign of the Dead', mechanic: 'Ultimate Underworld cataclysm (+52% ATK, +12 SPD).', atkBoostPct: 52, spdBoost: 12 },
    ],
  },
  unsinkable_juggler_boss: {
    id: 'unsinkable_juggler_boss',
    name: 'Unsinkable Juggler',
    category: 'Myth',
    lore: 'A recurrent 64-bit carnival terror featuring a purple curly clown wig, reddish-purple tunic, and whimsical yet menacing circus performer silhouette.',
    biome: 'mediterranean',
    tier: 4,
    level: 78,
    isBoss: true,
    hp: 340,
    atk: 36,
    mag: 34,
    def: 23,
    spd: 23,
    xpReward: 330,
    goldReward: 290,
    weakness: 'storm',
    signatureSkill: {
      name: 'Pin Toss',
      element: 'physical',
      multiplier: 1.45,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Pin Toss Volley', mechanic: 'Hurls spinning wooden juggling pins across the tactical corridor with kinetic impact.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Aquatic Squirt Cannon', mechanic: 'Deploys pressurized water jet, applying stackable Drenched to slow AP recovery (+22% ATK, +4 SPD).', atkBoostPct: 22, spdBoost: 4 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Unicycle Overdrive', mechanic: 'Spins wildly on 64-bit unicycle, boosting evasion and releasing Stun shockwaves (+38% ATK, +7 SPD).', atkBoostPct: 38, spdBoost: 7 },
    ],
  },
  hippocampus_boss: {
    id: 'hippocampus_boss',
    name: 'Hippocampus',
    category: 'Myth',
    faction: 'Poseidonic Reef Pantheon',
    lore: 'A legendary Greek sea-steed surging from coastal reefs—clad in a heavy dark-kelp dorsal carapace with tall vertical finned head crests, a piercing sapphire gaze, and a curling cobalt-blue serpentine tail.',
    biome: 'ancient_greece',
    habitat: 'coastal',
    tier: 6,
    level: 145,
    isBoss: true,
    hp: 405,
    atk: 39,
    mag: 42,
    def: 26,
    spd: 23,
    xpReward: 420,
    goldReward: 375,
    weakness: 'storm',
    signatureSkill: {
      name: "Tidal Wave",
      element: 'water',
      multiplier: 1.46,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Reef-Crest Emergence',
        mechanic: "Poseidon's Surge whips across the midpoint corridor, striking frontline summons and hero while infusing Drenched.",
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 65,
        title: 'Phase II — Abyssal Kelp Aegis',
        mechanic: 'Raises a high-value Kelp Ward barrier and fortifies elemental resistance for 2 turns (+18% ATK, +4 SPD).',
        atkBoostPct: 18,
        spdBoost: 4,
      },
      {
        phase: 3,
        hpThresholdPct: 30,
        title: 'Phase III — Riptide Stampede',
        mechanic: 'Lowers vertical head crests for crashing Tidal Pull & Trample waves that disrupt positioning and Stun (+34% ATK, +7 SPD).',
        atkBoostPct: 34,
        spdBoost: 7,
      },
    ],
  },
  dracul_sovereign_boss: {
    id: 'dracul_sovereign_boss',
    name: 'Voivode Dracul',
    category: 'Myth',
    faction: 'Carpathian Crimson Covenant',
    lore: 'Immortal vampire voivode brooding atop Carpathia’s spiked obsidian battlements in gilded crimson plate, descending only after nightfall to drink battle-essences.',
    biome: 'eastern_europe',
    spawnTime: 'night',
    tier: 8,
    level: 190,
    isBoss: true,
    hp: 495,
    atk: 46,
    mag: 48,
    def: 28,
    spd: 27,
    xpReward: 590,
    goldReward: 520,
    weakness: 'fire',
    signatureSkill: {
      name: 'Blood Thrust',
      element: 'blood',
      multiplier: 1.62,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Carpathian Wallachian Court',
        mechanic: 'Wields barbed blood-lances that inflict deep Bleeding and siphon crimson vitality.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Nocturnal Swarm-Mantle',
        mechanic: 'Shrouds himself in abyssal crimson mist (+26% ATK, +6 SPD) and weaves Cursed hexes.',
        atkBoostPct: 26,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Elder Sovereign of the Night',
        mechanic: 'Frenzied scarlet execution (+44% ATK, +9 SPD); Solar Fire reactions sear through his blood-ward.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  chernobog_boss: {
    id: 'chernobog_boss',
    name: 'Chernobog',
    category: 'Myth',
    faction: 'Siberian Abyssal Pantheon',
    lore: 'Towering horned Slavic deity of dark fate enthroned within frozen Ural mountain spires—manifesting only beneath night skies to unleash eclipse-cursed winter catastrophes.',
    biome: 'eastern_europe',
    spawnTime: 'night',
    tier: 10,
    level: 245,
    isBoss: true,
    hp: 650,
    atk: 51,
    mag: 56,
    def: 32,
    spd: 26,
    xpReward: 840,
    goldReward: 735,
    weakness: 'astral',
    signatureSkill: {
      name: 'Solar Strike',
      element: 'curse',
      multiplier: 1.68,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Throne of the Pale Eclipse',
        mechanic: 'Commands Ural frost-cursed bolts that prime Cursed and Slowed across the battlefield.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Shattered Birch-Taiga',
        mechanic: 'Cracks the permafrost (+28% ATK, +6 SPD) with storm-infused astral devastation.',
        atkBoostPct: 28,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Night of the Dark Fate',
        mechanic: 'All-out primordial calamity (+48% ATK, +10 SPD); Astral & Fire bursts break his dark-fate armor.',
        atkBoostPct: 48,
        spdBoost: 10,
      },
    ],
  },
  // ===========================================================================
  // NOCTURNAL REGIONAL BOSSES (SPAWN ONLY AT NIGHT · DESPAWN AT DAY)
  // ===========================================================================
  wendigo_boss: {
    id: 'wendigo_boss',
    name: 'Pale Wendigo',
    category: 'Myth',
    faction: 'Boreal Timberline Spirits',
    lore: 'Gaunt, antler-crowned embodiment of winter starvation stalking North America’s northern pine forests under deep darkness; its frost-riven howl chills breath to ice and fades only at daybreak.',
    biome: 'north_america',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 6,
    level: 140,
    isBoss: true,
    hp: 435,
    atk: 46,
    mag: 38,
    def: 25,
    spd: 28,
    xpReward: 485,
    goldReward: 430,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Strike',
      element: 'water',
      multiplier: 1.62,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Starlight Timberline Stalker',
        mechanic: 'High-speed frost-claw ambushes inflict Bleeding across frozen pine clearings.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Pale Blizzard Howl',
        mechanic: 'Summons bone-chilling squalls (+24% ATK, +6 SPD) while draining resolve.',
        atkBoostPct: 24,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Insatiable Heart of Ice',
        mechanic: 'Frenzied midnight hunger (+44% ATK, +9 SPD); Solar Fire burns through its rime-core.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  black_shuck_boss: {
    id: 'black_shuck_boss',
    name: 'Black Shuck',
    category: 'Myth',
    faction: 'Albion Moorland Apparitions',
    lore: 'Calf-sized coal-black spectre hound with blazing crimson eyes prowling East Anglian churchyards and stormy dunes strictly between dusk and sunrise.',
    biome: 'uk',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 2,
    level: 46,
    isBoss: true,
    hp: 278,
    atk: 34,
    mag: 26,
    def: 20,
    spd: 22,
    xpReward: 245,
    goldReward: 210,
    weakness: 'fire',
    signatureSkill: {
      name: 'Flame Bite',
      element: 'fire',
      multiplier: 1.52,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Silent Moorland Stalk', mechanic: 'Swift nocturnal bites inflict Bleeding.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Churchdoor Lightning', mechanic: 'Howls thunder (+22% ATK, +5 SPD); weak to bright Fire bursts.', atkBoostPct: 22, spdBoost: 5 },
    ],
  },
  qivittoq_wraith_boss: {
    id: 'qivittoq_wraith_boss',
    name: 'Aurora Wraith',
    category: 'Legend',
    faction: 'Polar Night Exiles',
    lore: 'Ancient mountain-wandering spirit cloaked in crackling green aurora ribbons, hunting Greenland’s frozen passes only while daylight sleeps.',
    biome: 'greenland',
    habitat: 'highland',
    spawnTime: 'night',
    tier: 3,
    level: 74,
    isBoss: true,
    hp: 325,
    atk: 35,
    mag: 34,
    def: 23,
    spd: 24,
    xpReward: 295,
    goldReward: 260,
    weakness: 'fire',
    signatureSkill: {
      name: 'Star Thrust',
      element: 'astral',
      multiplier: 1.54,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Aurora Drifter', mechanic: 'Freezing starlight needles apply Slowed.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Polar Midnight Surge', mechanic: 'Accelerates across snowfields (+22% ATK, +6 SPD).', atkBoostPct: 22, spdBoost: 6 },
    ],
  },
  nattmara_boss: {
    id: 'nattmara_boss',
    name: 'Fjord Nattmara',
    category: 'Myth',
    faction: 'Nordic Nocturne Host',
    lore: 'Sovereign spirit of Nordic sleep-terrors riding cold pine winds across moonlit fjords before vanishing at first sunbeam.',
    biome: 'scandinavia',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 4,
    level: 96,
    isBoss: true,
    hp: 365,
    atk: 37,
    mag: 39,
    def: 24,
    spd: 25,
    xpReward: 360,
    goldReward: 320,
    weakness: 'fire',
    signatureSkill: {
      name: 'Shadow Slam',
      element: 'curse',
      multiplier: 1.57,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Fjord Slumber-Fog', mechanic: 'Applies Cursed dread across the arena.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Unbroken Nightmare', mechanic: 'Rapid shadow volleys (+24% ATK, +6 SPD).', atkBoostPct: 24, spdBoost: 6 },
    ],
  },
  leshy_nightmare_boss: {
    id: 'leshy_nightmare_boss',
    name: 'Leshy Sovereign',
    category: 'Myth',
    faction: 'Slavic Taiga Night-Grove',
    lore: 'Ancient horn-antlered Slavic woodland sovereign swelling to pine-top height in dead darkness to punish midnight trespassers.',
    biome: 'eastern_europe',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 5,
    level: 122,
    isBoss: true,
    hp: 395,
    atk: 42,
    mag: 36,
    def: 27,
    spd: 23,
    xpReward: 410,
    goldReward: 365,
    weakness: 'fire',
    signatureSkill: {
      name: 'Thorn Slam',
      element: 'earth',
      multiplier: 1.58,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Canopy Giant', mechanic: 'Heavy bramble blows root and Slow challengers.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Howl of the Night-Wood', mechanic: 'Calls woodland gale (+24% ATK, +5 SPD).', atkBoostPct: 24, spdBoost: 5 },
    ],
  },
  striga_noctis_boss: {
    id: 'striga_noctis_boss',
    name: 'Striga Noctis',
    category: 'Myth',
    faction: 'Appian Shadow Coven',
    lore: 'Crimson-taloned nocturnal witch-owl shrieking over marble aqueducts beneath Roman night skies.',
    biome: 'southern_europe',
    habitat: 'ruin',
    spawnTime: 'night',
    tier: 6,
    level: 148,
    isBoss: true,
    hp: 445,
    atk: 44,
    mag: 46,
    def: 26,
    spd: 29,
    xpReward: 510,
    goldReward: 450,
    weakness: 'fire',
    signatureSkill: {
      name: 'Blood Slash',
      element: 'blood',
      multiplier: 1.62,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Silent Winged Shadow', mechanic: 'Swift nocturnal swoops inflict Bleeding.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Midnight Curse-Choir', mechanic: 'Speed and crimson magic surge (+25% ATK, +7 SPD).', atkBoostPct: 25, spdBoost: 7 },
    ],
  },
  soucouyant_boss: {
    id: 'soucouyant_boss',
    name: 'Soucouyant Cinder-Hag',
    category: 'Myth',
    faction: 'Caribbean Nocturne Spirits',
    lore: 'Meteor-bright fire-hag of Lesser Antilles folklore shedding mortal form at nightfall to streak over volcanic island palms like a ball of crimson flame.',
    biome: 'north_america',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 9,
    level: 226,
    isBoss: true,
    hp: 430,
    atk: 42,
    mag: 47,
    def: 25,
    spd: 28,
    xpReward: 490,
    goldReward: 435,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Strike',
      element: 'fire',
      multiplier: 1.62,
      appliesStatus: 'burning',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Blazing Night-Orb', mechanic: 'Ignites Burning across jungle clearings.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Ash-Drinker Frenzy', mechanic: 'Scorching speed surges (+26% ATK, +7 SPD).', atkBoostPct: 26, spdBoost: 7 },
    ],
  },
  popobawa_boss: {
    id: 'popobawa_boss',
    name: 'Night Popobawa',
    category: 'Myth',
    faction: 'Swahili Coast Phantoms',
    lore: 'One-eyed, bat-winged phantom shrieking in brimstone clouds along coastal savannas only in pitch darkness.',
    biome: 'africa',
    habitat: 'general',
    spawnTime: 'night',
    tier: 8,
    level: 198,
    isBoss: true,
    hp: 510,
    atk: 48,
    mag: 46,
    def: 29,
    spd: 29,
    xpReward: 615,
    goldReward: 540,
    weakness: 'astral',
    signatureSkill: {
      name: 'Storm Burst',
      element: 'curse',
      multiplier: 1.64,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Sulfur Dusk-Gale', mechanic: 'Applies Cursed brimstone vapors.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Midnight Claw-Storm', mechanic: 'Relentless nocturnal dives (+28% ATK, +8 SPD).', atkBoostPct: 28, spdBoost: 8 },
    ],
  },
  vetala_boss: {
    id: 'vetala_boss',
    name: 'Charnel Vetala',
    category: 'Myth',
    faction: 'Midnight Charnel Spirits',
    lore: 'Riddle-chanting lord of corpses descending from ancient banyans under moonless skies.',
    biome: 'asia',
    habitat: 'ruin',
    spawnTime: 'night',
    tier: 8,
    level: 202,
    isBoss: true,
    hp: 520,
    atk: 46,
    mag: 50,
    def: 30,
    spd: 27,
    xpReward: 630,
    goldReward: 555,
    weakness: 'fire',
    signatureSkill: {
      name: 'Curse Hex',
      element: 'curse',
      multiplier: 1.65,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Banyan Hang-Shadow', mechanic: 'Tests tactical poise with Curse hexes.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Unbroken Necromancy', mechanic: 'Dark spirit surge (+28% ATK, +7 SPD).', atkBoostPct: 28, spdBoost: 7 },
    ],
  },
  nurarihyon_boss: {
    id: 'nurarihyon_boss',
    name: 'Parade Nurarihyon',
    category: 'Myth',
    faction: 'Hyakki Yagyō Sovereign',
    lore: 'Supreme commander of the Night Parade of One Hundred Demons gliding silently through moonlit cedar paths.',
    biome: 'japan',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 9,
    level: 228,
    isBoss: true,
    hp: 575,
    atk: 49,
    mag: 54,
    def: 30,
    spd: 30,
    xpReward: 730,
    goldReward: 640,
    weakness: 'astral',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.68,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Silent Tea-House Stride', mechanic: 'Unseen illusions sap focus and apply Cursed.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Midnight Parade Banner', mechanic: 'Full yokai host fury (+30% ATK, +9 SPD).', atkBoostPct: 30, spdBoost: 9 },
    ],
  },
  min_min_wraith_boss: {
    id: 'min_min_wraith_boss',
    name: 'Phantom Orb',
    category: 'Myth',
    faction: 'Outback Starlight Phantasms',
    lore: 'Blinding ancient light-entity hovering above red desert horizons only in dead darkness, vanishing when sunrise washes over the scrub.',
    biome: 'australia',
    habitat: 'general',
    spawnTime: 'night',
    tier: 9,
    level: 232,
    isBoss: true,
    hp: 585,
    atk: 48,
    mag: 57,
    def: 31,
    spd: 31,
    xpReward: 750,
    goldReward: 660,
    weakness: 'earth',
    signatureSkill: {
      name: 'Astral Nova',
      element: 'astral',
      multiplier: 1.7,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Distant Horizon Glow', mechanic: 'Sudden blinding flares risk Stunned.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Star-Track Nova', mechanic: 'Hyper-fast astral pulses (+30% ATK, +9 SPD).', atkBoostPct: 30, spdBoost: 9 },
    ],
  },
  nyx_erebus_boss: {
    id: 'nyx_erebus_boss',
    name: 'Erebus Titan',
    category: 'Myth',
    faction: 'Primordial Night Pantheon',
    lore: 'Manifestation of primordial Atlantis darkness rising over sunken marble plazas between sunset and dawn.',
    biome: 'ancient_greece',
    habitat: 'ruin',
    spawnTime: 'night',
    tier: 7,
    level: 172,
    isBoss: true,
    hp: 530,
    atk: 50,
    mag: 54,
    def: 31,
    spd: 29,
    xpReward: 680,
    goldReward: 590,
    weakness: 'astral',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.68,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Veil of Primordial Night', mechanic: 'Drains light and applies Cursed seals.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Abyssal Cretan Eclipse', mechanic: 'Unleashes pure darkness blasts (+28% ATK, +8 SPD).', atkBoostPct: 28, spdBoost: 8 },
    ],
  },
  erlking_boss: {
    id: 'erlking_boss',
    name: 'The Erlkönig',
    category: 'Myth',
    faction: 'Schwarzwald Midnight Riders',
    lore: 'Crowned Alder-King of Germanic Black Forest folklore who stalks moonlit fir trails on cold wind to claim stray travelers after dusk.',
    biome: 'europe',
    habitat: 'woodland',
    spawnTime: 'night',
    tier: 4,
    level: 98,
    isBoss: true,
    hp: 390,
    atk: 40,
    mag: 38,
    def: 25,
    spd: 24,
    xpReward: 400,
    goldReward: 355,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Wind',
      element: 'wind',
      multiplier: 1.56,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Whispering Alder Boughs', mechanic: 'Cold gale strikes slow challengers beneath Black Forest pines.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Crown of the Mist-Rider', mechanic: 'Phantom hooves and frost winds accelerate (+24% ATK, +6 SPD).', atkBoostPct: 24, spdBoost: 6 },
    ],
  },
  prague_golem_boss: {
    id: 'prague_golem_boss',
    name: 'Golem of Prague',
    category: 'Myth',
    faction: 'Vltava Clay Wardens',
    lore: 'Ancient clay sentinel animated by Bohemian kabbalists with the sacred Emeth tablet beneath Prague’s Old New Synagogue.',
    biome: 'europe',
    habitat: 'ruin',
    tier: 5,
    level: 118,
    isBoss: true,
    hp: 410,
    atk: 42,
    mag: 28,
    def: 31,
    spd: 19,
    xpReward: 450,
    goldReward: 400,
    weakness: 'water',
    signatureSkill: {
      name: 'Stone Slam',
      element: 'earth',
      multiplier: 1.58,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — River-Clay Bulwark', mechanic: 'Baked river-clay armor resists physical shocks and inflicts Slowed.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Inscribed Emeth Seal', mechanic: 'Sacred rune flares boost kinetic power (+26% ATK, +4 SPD).', atkBoostPct: 26, spdBoost: 4 },
    ],
  },
  lusca_caribbean_boss: {
    id: 'lusca_caribbean_boss',
    name: 'Abyssal Lusca',
    category: 'Myth',
    faction: 'Caribbean Blue Hole Terrors',
    lore: 'Colossal half-shark, half-octopus horror of Bahamian and Caribbean blue holes that drags ships beneath limestone reef sinkholes.',
    biome: 'north_america',
    habitat: 'coastal',
    tier: 9,
    level: 224,
    isBoss: true,
    hp: 580,
    atk: 54,
    mag: 48,
    def: 33,
    spd: 27,
    xpReward: 740,
    goldReward: 650,
    weakness: 'storm',
    signatureSkill: {
      name: 'Tidal Slam',
      element: 'water',
      multiplier: 1.66,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Blue Hole Undertow', mechanic: 'Crushing whirlpools apply Drenched across the reef.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Kraken-Jaw Maelstrom', mechanic: 'Tentacle thrashing surges (+28% ATK, +7 SPD).', atkBoostPct: 28, spdBoost: 7 },
    ],
  },
  guabancex_boss: {
    id: 'guabancex_boss',
    name: 'Guabancex',
    category: 'Myth',
    faction: 'Taíno Hurricane Sovereigns',
    lore: 'Taíno goddess of raging storms and earth-shaking hurricanes who sweeps across Hispaniola flanked by Coatrisquie’s floodwaters.',
    biome: 'north_america',
    habitat: 'coastal',
    tier: 9,
    level: 230,
    isBoss: true,
    hp: 595,
    atk: 50,
    mag: 58,
    def: 31,
    spd: 30,
    xpReward: 770,
    goldReward: 680,
    weakness: 'earth',
    signatureSkill: {
      name: 'Storm Strike',
      element: 'storm',
      multiplier: 1.68,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Swell of the Eye', mechanic: 'Hurricane lightning bolts risk Stunned turns.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Fury of the Antillean Squall', mechanic: 'Unbroken tempest gale surges (+30% ATK, +8 SPD).', atkBoostPct: 30, spdBoost: 8 },
    ],
  },
  supay_andean_boss: {
    id: 'supay_andean_boss',
    name: 'Lord Supay',
    category: 'Myth',
    faction: 'Andean Ukhu Pacha Court',
    lore: 'Horned Quechua lord of the Andean underworld and silver-veined Potosí caverns who emerges only in pitch highland darkness.',
    biome: 'south_america',
    habitat: 'general',
    spawnTime: 'night',
    tier: 9,
    level: 232,
    isBoss: true,
    hp: 605,
    atk: 54,
    mag: 56,
    def: 32,
    spd: 29,
    xpReward: 790,
    goldReward: 695,
    weakness: 'astral',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.68,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Silver-Vein Shadow', mechanic: 'Sovereign of Ukhu Pacha inflicts Cursed dread.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 55, title: 'Phase II — Wrath of Cerro Rico', mechanic: 'Brimstone and cursed shadow flare (+30% ATK, +8 SPD).', atkBoostPct: 30, spdBoost: 8 },
    ],
  },
  stonehenge_trilithon_boss: {
    id: 'stonehenge_trilithon_boss',
    name: 'Gogmagog',
    category: 'Myth',
    faction: 'Salisbury Megalithic Circle',
    lore: 'Towering primordial stone-warden bound beneath Stonehenge’s great lintel stones; awakens at the 20th Solstice Wave with earth-splitting seismic fury.',
    biome: 'uk',
    habitat: 'ruin',
    tier: 2,
    level: 45,
    isBoss: true,
    hp: 345,
    atk: 35,
    mag: 30,
    def: 24,
    spd: 19,
    xpReward: 420,
    goldReward: 380,
    weakness: 'storm',
    signatureSkill: {
      name: 'Earth Slam',
      element: 'earth',
      multiplier: 1.58,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Ring of Bluestone',
        mechanic: 'Anchors beneath ancient sarsen monoliths, punishing reckless strikes with Earth tremors.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Equinox Leyline Surge',
        mechanic: 'Draws astral energy through the Heel Stone (+22% ATK, +4 SPD).',
        atkBoostPct: 22,
        spdBoost: 4,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Collapse of the Great Trilithon',
        mechanic: 'Unleashes full megalithic fury (+40% ATK, +7 SPD); Storm & Synergy bursts fracture his stone core.',
        atkBoostPct: 40,
        spdBoost: 7,
      },
    ],
  },
  avebury_solstice_boss: {
    id: 'avebury_solstice_boss',
    name: 'Queen Mab',
    category: 'Myth',
    faction: 'Avalon Star-Henge',
    lore: 'Crowned arch-fae of Albion’s northern megalith circles who weaves mist, gale-force winds, and lunar hexes through standing stones.',
    biome: 'uk',
    habitat: 'ruin',
    tier: 3,
    level: 68,
    isBoss: true,
    hp: 335,
    atk: 30,
    mag: 38,
    def: 21,
    spd: 24,
    xpReward: 440,
    goldReward: 395,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Storm',
      element: 'wind',
      multiplier: 1.56,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Veil of Avebury Mist',
        mechanic: 'Channels silver fae-winds and Lunar Curses across the stone ring.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Midsummer Spiral Dance',
        mechanic: 'Accelerates gale tempo (+20% ATK, +6 SPD) with arcane wind volleys.',
        atkBoostPct: 20,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Eclipse of the Standing Stones',
        mechanic: 'All-out solstice storm (+38% ATK, +9 SPD); Fire reactions shatter her mist mantle.',
        atkBoostPct: 38,
        spdBoost: 9,
      },
    ],
  },
  jelling_runestone_boss: {
    id: 'jelling_runestone_boss',
    name: 'Hrungnir',
    category: 'Myth',
    faction: 'Jelling Elder Ring',
    lore: 'Whetstone-hearted frost-giant etched with Elder Futhark runes beneath Scandinavia’s northern stone circle.',
    biome: 'scandinavia',
    habitat: 'ruin',
    tier: 4,
    level: 95,
    isBoss: true,
    hp: 385,
    atk: 42,
    mag: 32,
    def: 26,
    spd: 20,
    xpReward: 490,
    goldReward: 440,
    weakness: 'fire',
    signatureSkill: {
      name: 'Stone Cleave',
      element: 'water',
      multiplier: 1.6,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Runecarved Flint Shield',
        mechanic: 'Braces behind frost-etched megaliths while chilling intruders with Drenched.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Bifrost Stone-Tempest',
        mechanic: 'Shards hail across the ring (+24% ATK, +5 SPD).',
        atkBoostPct: 24,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Jötunn Heart-Shatter',
        mechanic: 'Berserk whetstone rage (+42% ATK, +8 SPD); Fire detonations crack his core.',
        atkBoostPct: 42,
        spdBoost: 8,
      },
    ],
  },
  carpathian_megalith_boss: {
    id: 'carpathian_megalith_boss',
    name: 'Archon Koschei',
    category: 'Myth',
    faction: 'Carpathian Crimson Circle',
    lore: 'Immortal deathless sorcerer enthroned inside an ancient steppe stone-circle soaked in blood-pact sigils and midnight frost.',
    biome: 'eastern_europe',
    habitat: 'ruin',
    tier: 8,
    level: 205,
    isBoss: true,
    hp: 465,
    atk: 38,
    mag: 48,
    def: 26,
    spd: 25,
    xpReward: 680,
    goldReward: 610,
    weakness: 'astral',
    signatureSkill: {
      name: 'Blood Hex',
      element: 'blood',
      multiplier: 1.64,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Crimson Monolith Seal',
        mechanic: 'Draws Blood-Pact potency from carved steppes stones; inflicts Bleeding.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Unsealed Deathless Needle',
        mechanic: 'Floods the circle with Curse & Blood magic (+25% ATK, +5 SPD).',
        atkBoostPct: 25,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Midnight Megalith Ascension',
        mechanic: 'Relentless hemomantic onslaught (+44% ATK, +9 SPD); Astral synergies shatter his phylactery.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  giza_pyramid_boss: {
    id: 'giza_pyramid_boss',
    name: 'Pharaoh Khufu',
    category: 'Myth',
    faction: 'Giza Solar Dynasty',
    lore: 'Undying Solar Pharaoh entombed within the deepest limestone vault of Giza, wreathed in Duat scarab-wards and gilded khopesh radiance.',
    biome: 'mediterranean',
    habitat: 'ruin',
    tier: 7,
    level: 175,
    isBoss: true,
    hp: 470,
    atk: 42,
    mag: 48,
    def: 28,
    spd: 24,
    xpReward: 640,
    goldReward: 575,
    weakness: 'water',
    signatureSkill: {
      name: 'Solar Beam',
      element: 'fire',
      multiplier: 1.62,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Limestone King’s Chamber',
        mechanic: 'Commands scarab phalanx shields and scorching pyramid rays.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Weighing of the Duat Scales',
        mechanic: 'Summons jackal curses and solar flare sweeps (+24% ATK, +5 SPD).',
        atkBoostPct: 24,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Apex of the Golden Capstone',
        mechanic: 'Unleashes full Pharaonic fury (+42% ATK, +8 SPD); Water & Storm extinguish his wards.',
        atkBoostPct: 42,
        spdBoost: 8,
      },
    ],
  },
  ur_ziggurat_boss: {
    id: 'ur_ziggurat_boss',
    name: 'Pazuzu',
    category: 'Myth',
    faction: 'Sumerian Abzu Sanctum',
    lore: 'Winged Mesopotamian storm-archon chained atop the seventh mud-brick terrace of Eridu’s stepped Ziggurat.',
    biome: 'mediterranean',
    habitat: 'ruin',
    tier: 8,
    level: 196,
    isBoss: true,
    hp: 495,
    atk: 45,
    mag: 46,
    def: 29,
    spd: 25,
    xpReward: 690,
    goldReward: 620,
    weakness: 'earth',
    signatureSkill: {
      name: 'Gale Storm',
      element: 'wind',
      multiplier: 1.63,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Baked-Brick Bastion',
        mechanic: 'Batters explorers with desert whirlwinds and Mesopotamian cuneiform wards.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Euphrates Tempest Seal',
        mechanic: 'Lashes high terraces with wind-borne lightning (+25% ATK, +6 SPD).',
        atkBoostPct: 25,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Collapse of the Abzu Gate',
        mechanic: 'Relentless ziggurat storm (+44% ATK, +9 SPD); Earth reactions shatter his ward.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  xibalba_pyramid_boss: {
    id: 'xibalba_pyramid_boss',
    name: 'Hun Came',
    category: 'Myth',
    faction: 'Stepped Cenote Temple',
    lore: 'Obsidian-crowned underworld judge seated atop the ninety-one limestone steps of Xibalba’s jungle pyramid.',
    biome: 'north_america',
    habitat: 'ruin',
    tier: 5,
    level: 122,
    isBoss: true,
    hp: 405,
    atk: 41,
    mag: 42,
    def: 25,
    spd: 26,
    xpReward: 510,
    goldReward: 460,
    weakness: 'fire',
    signatureSkill: {
      name: 'Oil Cleave',
      element: 'earth',
      multiplier: 1.59,
      appliesStatus: 'oiled',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Ninety-One Limestone Steps',
        mechanic: 'Strikes with macuahuitl obsidian arcs that inflict Bleeding.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Eclipse Cenote Awakening',
        mechanic: 'Summons underworld shadow-mist (+24% ATK, +5 SPD) and Cursed seals.',
        atkBoostPct: 24,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Sovereign of the Deep Pyramid',
        mechanic: 'Frenzied obsidian flurry (+42% ATK, +8 SPD); Solar Fire pierces his dark shroud.',
        atkBoostPct: 42,
        spdBoost: 8,
      },
    ],
  },
  inti_pyramid_boss: {
    id: 'inti_pyramid_boss',
    name: 'Manco Capac',
    category: 'Myth',
    faction: 'Qorikancha Sun-Pyramid',
    lore: 'Gilded Inca sun-monarch armored in hammered platinum plates atop the high Andean pyramid.',
    biome: 'south_america',
    habitat: 'ruin',
    tier: 6,
    level: 148,
    isBoss: true,
    hp: 435,
    atk: 42,
    mag: 44,
    def: 28,
    spd: 23,
    xpReward: 550,
    goldReward: 495,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Nova',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Gold-Clad Terrace',
        mechanic: 'Reflects midday glare across polished stone terraces with Burning strikes.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Tiwanaku Condor-Crown',
        mechanic: 'Radiates Astral & Solar waves (+24% ATK, +5 SPD).',
        atkBoostPct: 24,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Unbroken Sun Capstone',
        mechanic: 'Overdriven solar radiance (+42% ATK, +8 SPD); Water surges quench his crown.',
        atkBoostPct: 42,
        spdBoost: 8,
      },
    ],
  },
  uluru_pyramid_boss: {
    id: 'uluru_pyramid_boss',
    name: 'Altjira',
    category: 'Myth',
    faction: 'Ochre Songline Sanctum',
    lore: 'Primordial Dreamtime sandstone guardian towering inside the Outback’s monolithic sun-pyramid.',
    biome: 'australia',
    habitat: 'ruin',
    tier: 10,
    level: 250,
    isBoss: true,
    hp: 675,
    atk: 52,
    mag: 56,
    def: 33,
    spd: 27,
    xpReward: 920,
    goldReward: 820,
    weakness: 'curse',
    signatureSkill: {
      name: 'Stone Quake',
      element: 'astral',
      multiplier: 1.68,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Red Sandstone Threshold',
        mechanic: 'Commands ochre quartz shockwaves with high Stun potential.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Songline Horizon Convergence',
        mechanic: 'Channels blinding astral heat (+28% ATK, +6 SPD).',
        atkBoostPct: 28,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Eternal Capstone of the Outback',
        mechanic: 'Peak mythic trial (+48% ATK, +10 SPD); Curse & Earth bursts crack his monolith core.',
        atkBoostPct: 48,
        spdBoost: 10,
      },
    ],
  },
  thule_glacier_boss: {
    id: 'thule_glacier_boss',
    name: 'Sedna Tupilaq',
    category: 'Myth',
    faction: 'Thule Ice-Barrow Vault',
    lore: 'Colossal bone-and-glacier avenger summoned beneath Greenland’s aurora ice-vaults, armored in pack-ice and Sedna’s abyssal rime.',
    biome: 'greenland',
    habitat: 'ruin',
    tier: 3,
    level: 72,
    isBoss: true,
    hp: 365,
    atk: 38,
    mag: 36,
    def: 25,
    spd: 22,
    xpReward: 465,
    goldReward: 415,
    weakness: 'fire',
    signatureSkill: {
      name: 'Frost Strike',
      element: 'water',
      multiplier: 1.58,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Pack-Ice Threshold',
        mechanic: 'Freezes intruders with glacial rime surges and Drenched bone-spears.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Aurora Fjord Squall',
        mechanic: 'Draws biting arctic gale energy (+22% ATK, +5 SPD).',
        atkBoostPct: 22,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Abyss of Sedna',
        mechanic: 'Frenzied bone-tide onslaught (+40% ATK, +8 SPD); Fire melts its glacial carapace.',
        atkBoostPct: 40,
        spdBoost: 8,
      },
    ],
  },
  pantheon_forum_boss: {
    id: 'pantheon_forum_boss',
    name: 'Pontifex Mars',
    category: 'Myth',
    faction: 'Imperial Pantheon Labyrinth',
    lore: 'Bronze-crowned Roman war-archon enthroned within Italy’s subterranean marble labyrinth, flanked by sacred Vestal brazier flame.',
    biome: 'southern_europe',
    habitat: 'ruin',
    tier: 5,
    level: 118,
    isBoss: true,
    hp: 415,
    atk: 44,
    mag: 40,
    def: 27,
    spd: 24,
    xpReward: 520,
    goldReward: 470,
    weakness: 'storm',
    signatureSkill: {
      name: 'Flame Strike',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Marble Testudo',
        mechanic: 'Commands gilded legion shields and searing brazier volleys.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Vestal Brazier Surge',
        mechanic: 'Unleashes consecrated Mars-temple flames across the forum floor (+24% ATK, +5 SPD).',
        atkBoostPct: 24,
        spdBoost: 5,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Triumph of the Pantheon',
        mechanic: 'All-out imperial blitz (+42% ATK, +8 SPD); Storm bursts shatter his bronze aegis.',
        atkBoostPct: 42,
        spdBoost: 8,
      },
    ],
  },
  zimbabwe_monolith_boss: {
    id: 'zimbabwe_monolith_boss',
    name: 'Mansa Chapungu',
    category: 'Myth',
    faction: 'Kushite Monolith Vault',
    lore: 'Crowned soapstone eagle-sovereign towering inside Great Zimbabwe’s dry-laid granite sanctuary, channeling savanna lightning and ancestral stone.',
    biome: 'africa',
    habitat: 'ruin',
    tier: 8,
    level: 202,
    isBoss: true,
    hp: 515,
    atk: 46,
    mag: 48,
    def: 31,
    spd: 25,
    xpReward: 710,
    goldReward: 640,
    weakness: 'water',
    signatureSkill: {
      name: 'Storm Strike',
      element: 'storm',
      multiplier: 1.64,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Dry-Laid Granite Bastion',
        mechanic: 'Reinforces stone wards while calling savanna thunderbolts.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Impundulu Sky-Cry',
        mechanic: 'Strikes with storm-bird fury (+25% ATK, +6 SPD).',
        atkBoostPct: 25,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Crown of the Great Enclosure',
        mechanic: 'Relentless lightning-stone tempest (+44% ATK, +9 SPD); Water reactions erode his monolith.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  saraswati_stepwell_boss: {
    id: 'saraswati_stepwell_boss',
    name: 'Nagaraja Vasuki',
    category: 'Myth',
    faction: 'Chand Baori Lotus Stepwell',
    lore: 'Coiled thousand-scaled serpent king resting beneath thirteen hundred geometric stone steps of the sunken Vedic lotus stepwell.',
    biome: 'asia',
    habitat: 'ruin',
    tier: 8,
    level: 198,
    isBoss: true,
    hp: 505,
    atk: 42,
    mag: 52,
    def: 28,
    spd: 27,
    xpReward: 705,
    goldReward: 635,
    weakness: 'earth',
    signatureSkill: {
      name: 'Tidal Wave',
      element: 'water',
      multiplier: 1.64,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Sunken Lotus Stair',
        mechanic: 'Floods the lower terraces with venomous monsoon currents.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Astral Jewel Hood',
        mechanic: 'Projects blinding Nagamani beams (+25% ATK, +6 SPD).',
        atkBoostPct: 25,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Sovereign of Patala',
        mechanic: 'Coiled deluge storm (+44% ATK, +9 SPD); Earth shockwaves topple the stepwell pillars.',
        atkBoostPct: 44,
        spdBoost: 9,
      },
    ],
  },
  haojing_pagoda_boss: {
    id: 'haojing_pagoda_boss',
    name: 'Marshal Li',
    category: 'Legend',
    faction: 'Imperial Pagoda of Haojing',
    lore: 'Undying bronze-and-jade guardian general atop the ninth eaves of Haojing’s mountain pagoda, commanding the lost Nine Cauldrons.',
    biome: 'asia',
    habitat: 'ruin',
    tier: 8,
    level: 210,
    isBoss: true,
    hp: 530,
    atk: 49,
    mag: 45,
    def: 31,
    spd: 26,
    xpReward: 740,
    goldReward: 665,
    weakness: 'storm',
    signatureSkill: {
      name: 'Earth Cleave',
      element: 'earth',
      multiplier: 1.65,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Terracotta Watch-Tier',
        mechanic: 'Sweeps the pagoda gallery with bronze halberd arcs.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Imperial Jade Resonance',
        mechanic: 'Empowers weapons with dynastic seal-fire (+26% ATK, +6 SPD).',
        atkBoostPct: 26,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Mandate of the Ninth Roof',
        mechanic: 'Unleashes full cauldron shockwaves (+45% ATK, +9 SPD); Storm cleaves his jade armor.',
        atkBoostPct: 45,
        spdBoost: 9,
      },
    ],
  },
  kurama_pagoda_boss: {
    id: 'kurama_pagoda_boss',
    name: 'Tengu King',
    category: 'Myth',
    faction: 'Kurama Torii Spirit-Pagoda',
    lore: 'Winged mountain sovereign of Kurama’s crimson torii pagoda, wielding storm-gale fans and secret swordsmanship older than Yamato.',
    biome: 'japan',
    habitat: 'ruin',
    tier: 9,
    level: 232,
    isBoss: true,
    hp: 595,
    atk: 50,
    mag: 52,
    def: 30,
    spd: 31,
    xpReward: 840,
    goldReward: 750,
    weakness: 'astral',
    signatureSkill: {
      name: 'Gale Cleave',
      element: 'wind',
      multiplier: 1.66,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Vermilion Torii Ascent',
        mechanic: 'Slices across cedar rafters with razor wind-gales and foxfire curses.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Phase II — Hundred-Wing Tempest',
        mechanic: 'Surges to blinding mountain speed (+26% ATK, +8 SPD).',
        atkBoostPct: 26,
        spdBoost: 8,
      },
      {
        phase: 3,
        hpThresholdPct: 25,
        title: 'Phase III — Secret Art of Mount Kurama',
        mechanic: 'Apex tengu storm (+46% ATK, +11 SPD); Astral bursts pierce his gale veil.',
        atkBoostPct: 46,
        spdBoost: 11,
      },
    ],
  },
  ...EXPANDED_ENEMY_TEMPLATES,
  // ===========================================================================
  // RARE WEATHER WORLD EVENT BOSSES
  // ===========================================================================
  event_crimson_archvampire: {
    id: 'event_crimson_archvampire',
    name: 'Carmilla',
    category: 'Myth',
    faction: 'Blood Eclipse Coven',
    lore: 'An ancient Wallachian arch-vampire who manifests only beneath nocturnal Crimson Eclipses above the Carpathian crags.',
    biome: 'eastern_europe',
    habitat: 'ruin',
    spawnTime: 'night',
    tier: 8,
    level: 185,
    isBoss: true,
    hp: 34500,
    atk: 112,
    mag: 146,
    def: 68,
    spd: 46,
    xpReward: 16500,
    goldReward: 2800,
    weakness: 'fire',
    signatureSkill: {
      name: 'Venom Bite',
      element: 'blood',
      multiplier: 1.55,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Crimson Eclipse Ascension',
        mechanic: 'Carmilla drinks the eclipse moonlight, surging speed and blood-curse potency.',
        atkBoostPct: 24,
        spdBoost: 8,
      },
    ],
  },
  event_abyssal_morrigan: {
    id: 'event_abyssal_morrigan',
    name: 'The Morrígan',
    category: 'Myth',
    faction: 'Albion Eclipse Host',
    lore: 'Triple-aspect Celtic phantom of battle-fate who descends on Stonehenge during nocturnal Crimson Eclipses.',
    biome: 'uk',
    habitat: 'ruin',
    spawnTime: 'night',
    tier: 3,
    level: 58,
    isBoss: true,
    hp: 4600,
    atk: 42,
    mag: 52,
    def: 28,
    spd: 29,
    xpReward: 2200,
    goldReward: 540,
    weakness: 'astral',
    signatureSkill: {
      name: 'Shadow Strike',
      element: 'curse',
      multiplier: 1.48,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 45,
        title: 'Raven-Swarm Omens',
        mechanic: 'A storm of spectral crows shrouds the battlefield in dread.',
        atkBoostPct: 20,
        spdBoost: 6,
      },
    ],
  },
  event_astral_valkyrie: {
    id: 'event_astral_valkyrie',
    name: 'Valkyrie Skuld',
    category: 'Myth',
    faction: 'Niflheim Star-Choir',
    lore: 'Shearer of destiny threads who rides Northern Astral Tempests across Norway’s fjords.',
    biome: 'scandinavia',
    habitat: 'highland',
    tier: 5,
    level: 108,
    isBoss: true,
    hp: 12400,
    atk: 74,
    mag: 92,
    def: 46,
    spd: 38,
    xpReward: 6400,
    goldReward: 1280,
    weakness: 'earth',
    signatureSkill: {
      name: 'Gale Cleave',
      element: 'wind',
      multiplier: 1.5,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Bifröst Star-Shear',
        mechanic: 'Skuld weaves blinding aurora winds that accelerate her strikes.',
        atkBoostPct: 22,
        spdBoost: 8,
      },
    ],
  },
  event_thunderbird_sovereign: {
    id: 'event_thunderbird_sovereign',
    name: 'Wakinyan',
    category: 'Myth',
    faction: 'Upper-World Storm Spirits',
    lore: 'Colossal winged storm-being called forth over Cahokia when an Astral Tempest cracks the firmament.',
    biome: 'north_america',
    habitat: 'highland',
    tier: 6,
    level: 136,
    isBoss: true,
    hp: 18500,
    atk: 88,
    mag: 118,
    def: 54,
    spd: 42,
    xpReward: 9400,
    goldReward: 1750,
    weakness: 'blood',
    signatureSkill: {
      name: 'Storm Strike',
      element: 'storm',
      multiplier: 1.52,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 48,
        title: 'Stratosphere Fulmination',
        mechanic: 'Twin lightning arcs ignite across every feather crest.',
        atkBoostPct: 25,
        spdBoost: 7,
      },
    ],
  },
  event_solar_ra_phoenix: {
    id: 'event_solar_ra_phoenix',
    name: 'Bennu',
    category: 'Myth',
    faction: 'Heliopolis Solar Choir',
    lore: 'Sacred heron of rebirth who alights near the Nile obelisks only during a blazing Solar Zenith.',
    biome: 'mediterranean',
    habitat: 'ruin',
    tier: 4,
    level: 84,
    isBoss: true,
    hp: 8200,
    atk: 54,
    mag: 74,
    def: 36,
    spd: 34,
    xpReward: 4200,
    goldReward: 880,
    weakness: 'water',
    signatureSkill: {
      name: 'Heliopolis Corona',
      element: 'fire',
      multiplier: 1.5,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 45,
        title: 'Noon-Day Resurrection Flame',
        mechanic: 'Solar plumage flares to incandescent intensity.',
        atkBoostPct: 22,
        spdBoost: 7,
      },
    ],
  },
  event_sun_serpent_yurlung: {
    id: 'event_sun_serpent_yurlung',
    name: 'Yurlung Sun-Serpent',
    category: 'Myth',
    faction: 'Dreamtime Solar Songline',
    lore: 'A scorching Dreamtime creator-serpent of vitrified red sandstone that awakens beneath Uluru’s Solar Zenith.',
    biome: 'australia',
    habitat: 'general',
    tier: 10,
    level: 235,
    isBoss: true,
    hp: 62000,
    atk: 158,
    mag: 172,
    def: 92,
    spd: 54,
    xpReward: 29500,
    goldReward: 4800,
    weakness: 'wind',
    signatureSkill: {
      name: 'Solar Strike',
      element: 'fire',
      multiplier: 1.6,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Apex Zenith Overdrive',
        mechanic: 'Molten desert glass orbits the Sun-Devourer at lethal speed.',
        atkBoostPct: 28,
        spdBoost: 10,
      },
    ],
  },
  // ===========================================================================
  // SOUTHERN EUROPE (ROMAN ITALY) & ANCIENT GREECE T1–T10 ISLAND BOSSES
  // ===========================================================================
  mars_champion_boss: {
    id: 'mars_champion_boss',
    name: 'Centurion Maximus',
    category: 'Historical Warrior',
    faction: 'First Legion of Mars',
    lore: 'Undefeated Roman champion of the Circus Maximus, marching behind a crimson transverse crest and bronze eagle standard.',
    biome: 'southern_europe',
    habitat: 'general',
    tier: 5,
    level: 120,
    isBoss: true,
    hp: 430,
    atk: 45,
    mag: 36,
    def: 28,
    spd: 25,
    xpReward: 540,
    goldReward: 480,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Charge',
      element: 'physical',
      multiplier: 1.58,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Scutum Phalanx',
        mechanic: 'Holds an ironclad Roman shield wall along the Appian Forum.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 55,
        title: 'Phase II — Red Banner of Mars',
        mechanic: 'Rallies imperial fury (+24% ATK, +6 SPD) with armor-breaking gladius thrusts.',
        atkBoostPct: 24,
        spdBoost: 6,
      },
    ],
  },
  vulcan_titan_boss: {
    id: 'vulcan_titan_boss',
    name: 'Vesuvian Titan',
    category: 'Myth',
    faction: 'Foundry of Vulcan',
    lore: 'Colossal bronze-and-basalt automaton forged inside Mount Vesuvius’s magma chambers to guard the road to Brundisium.',
    biome: 'southern_europe',
    habitat: 'highland',
    tier: 6,
    level: 146,
    isBoss: true,
    hp: 495,
    atk: 48,
    mag: 46,
    def: 32,
    spd: 22,
    xpReward: 620,
    goldReward: 550,
    weakness: 'water',
    signatureSkill: {
      name: 'Flame Slam',
      element: 'fire',
      multiplier: 1.64,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Molten Anvil Shell',
        mechanic: 'Strikes with white-hot caldera bronze.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II — Eruption Furnace',
        mechanic: 'Vents superheated slag (+26% ATK, +5 SPD); Water quenches his core.',
        atkBoostPct: 26,
        spdBoost: 5,
      },
    ],
  },
  greek_boss_t1_antinous: {
    id: 'greek_boss_t1_antinous',
    name: 'Usurper Antinous',
    category: 'Historical Warrior',
    faction: 'Outer Reef Raiders',
    lore: 'Ringleader of gilded reef-usurpers seizing sunken white marble colonnades in Outer Atlantis.',
    biome: 'ancient_greece',
    habitat: 'general',
    tier: 1,
    level: 20,
    isBoss: true,
    hp: 195,
    atk: 26,
    mag: 16,
    def: 15,
    spd: 19,
    xpReward: 160,
    goldReward: 140,
    weakness: 'wind',
    signatureSkill: {
      name: 'Iron Thrust',
      element: 'physical',
      multiplier: 1.42,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Sunken Agora Showdown', mechanic: 'Fights desperately (+16% ATK, +4 SPD).', atkBoostPct: 16, spdBoost: 4 },
    ],
  },
  greek_boss_t2_marsyas: {
    id: 'greek_boss_t2_marsyas',
    name: 'King Marsyas',
    category: 'Myth',
    faction: 'Sunken Aqueduct Satyrs',
    lore: 'Conch-and-flute master of the Aqueduct Arches whose enchanted reeds whip abyssal tidal gales.',
    biome: 'ancient_greece',
    habitat: 'woodland',
    tier: 2,
    level: 44,
    isBoss: true,
    hp: 265,
    atk: 30,
    mag: 32,
    def: 19,
    spd: 22,
    xpReward: 250,
    goldReward: 220,
    weakness: 'fire',
    signatureSkill: {
      name: 'Storm Burst',
      element: 'wind',
      multiplier: 1.48,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Crescendo of the Tides', mechanic: 'Accelerates tide-flute tempo (+18% ATK, +5 SPD).', atkBoostPct: 18, spdBoost: 5 },
    ],
  },
  greek_boss_t3_palladium: {
    id: 'greek_boss_t3_palladium',
    name: 'Orichalcum Palladium',
    category: 'Myth',
    faction: 'Guardians of the Sunken Plaza',
    lore: 'Sacred white-and-gold automaton animated by orichalcum relays atop the Central Atlantis Plaza.',
    biome: 'ancient_greece',
    habitat: 'ruin',
    tier: 3,
    level: 70,
    isBoss: true,
    hp: 345,
    atk: 38,
    mag: 36,
    def: 25,
    spd: 23,
    xpReward: 380,
    goldReward: 340,
    weakness: 'storm',
    signatureSkill: {
      name: 'Star Thrust',
      element: 'astral',
      multiplier: 1.54,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Beacon of Atlantis', mechanic: 'Orichalcum shield flashes blinding light (+20% ATK, +5 SPD).', atkBoostPct: 20, spdBoost: 5 },
    ],
  },
  greek_boss_t4_python: {
    id: 'greek_boss_t4_python',
    name: 'Coral-Bound Leviathan Python',
    category: 'Myth',
    faction: 'Bioluminescent Chasm of Atlantis',
    lore: 'Primordial sea-serpent coiled beneath Atlantis’s glowing coral abyss.',
    biome: 'ancient_greece',
    habitat: 'highland',
    tier: 4,
    level: 96,
    isBoss: true,
    hp: 405,
    atk: 40,
    mag: 44,
    def: 26,
    spd: 25,
    xpReward: 480,
    goldReward: 430,
    weakness: 'fire',
    signatureSkill: {
      name: 'Venom Bite',
      element: 'earth',
      multiplier: 1.58,
      appliesStatus: 'venom',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Bioluminescent Surge', mechanic: 'Unleashes toxic abyssal vapors (+22% ATK, +6 SPD).', atkBoostPct: 22, spdBoost: 6 },
    ],
  },
  greek_boss_t5_leonidas: {
    id: 'greek_boss_t5_leonidas',
    name: 'Abyssal Commander Leonidas',
    category: 'Historical Warrior',
    faction: 'Atlantean Hoplite Agema',
    lore: 'Unbroken Abyssal Hoplite champion holding Atlantis’s fractured marble causeway.',
    biome: 'ancient_greece',
    habitat: 'general',
    tier: 5,
    level: 122,
    isBoss: true,
    hp: 465,
    atk: 49,
    mag: 32,
    def: 31,
    spd: 26,
    xpReward: 580,
    goldReward: 510,
    weakness: 'storm',
    signatureSkill: {
      name: 'Iron Strike',
      element: 'physical',
      multiplier: 1.62,
      appliesStatus: 'maimed',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 55, title: 'Sunken Phalanx Stand', mechanic: 'Locks crimson-gold shield wall (+25% ATK, +6 SPD).', atkBoostPct: 25, spdBoost: 6 },
    ],
  },
  greek_boss_t6_nemean_lion: {
    id: 'greek_boss_t6_nemean_lion',
    name: 'Orichalcum Sea-Lion',
    category: 'Myth',
    faction: 'Beasts of the Outer Reefs',
    lore: 'Golden-maned apex sea-beast patrolling Atlantis’s outer bioluminescent coral terraces.',
    biome: 'ancient_greece',
    habitat: 'general',
    tier: 6,
    level: 148,
    isBoss: true,
    hp: 530,
    atk: 54,
    mag: 40,
    def: 33,
    spd: 28,
    xpReward: 690,
    goldReward: 610,
    weakness: 'water',
    signatureSkill: {
      name: 'Earth Slam',
      element: 'earth',
      multiplier: 1.66,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Roar of the Reef', mechanic: 'Bloodied fangs surge with primal fury (+26% ATK, +7 SPD).', atkBoostPct: 26, spdBoost: 7 },
    ],
  },
  greek_boss_t7_asterion: {
    id: 'greek_boss_t7_asterion',
    name: 'Tidal Minotaur Asterion',
    category: 'Myth',
    faction: 'Labyrinth of Sunken Vaults',
    lore: 'Crowned Bull-Warden guarding the spiral brass heart of Atlantis’s flooded catacombs.',
    biome: 'ancient_greece',
    habitat: 'ruin',
    tier: 7,
    level: 172,
    isBoss: true,
    hp: 585,
    atk: 58,
    mag: 42,
    def: 34,
    spd: 26,
    xpReward: 780,
    goldReward: 690,
    weakness: 'astral',
    signatureSkill: {
      name: 'Earth Cleave',
      element: 'earth',
      multiplier: 1.7,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Flooded Vault Fury', mechanic: 'Tramples sunken corridors (+28% ATK, +7 SPD).', atkBoostPct: 28, spdBoost: 7 },
    ],
  },
  greek_boss_t8_circe: {
    id: 'greek_boss_t8_circe',
    name: 'Tide-Caller Circe',
    category: 'Myth',
    faction: 'Conclave of Coral Isles',
    lore: 'Immortal Tide-Caller ruling the bioluminescent coral palaces of Upper Atlantis.',
    biome: 'ancient_greece',
    habitat: 'woodland',
    tier: 8,
    level: 196,
    isBoss: true,
    hp: 625,
    atk: 48,
    mag: 62,
    def: 32,
    spd: 29,
    xpReward: 870,
    goldReward: 780,
    weakness: 'fire',
    signatureSkill: {
      name: 'Tidal Wave',
      element: 'curse',
      multiplier: 1.74,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 50, title: 'Coral Loom Enchantment', mechanic: 'Wields luminous ocean sorcery (+28% ATK, +8 SPD).', atkBoostPct: 28, spdBoost: 8 },
    ],
  },
  greek_boss_t9_krios: {
    id: 'greek_boss_t9_krios',
    name: 'Abyssal Titan Krios',
    category: 'Myth',
    faction: 'Trench Gatekeepers',
    lore: 'Obsidian-armored Titan warden guarding the black brass gates of Atlantis’s deepest trench.',
    biome: 'ancient_greece',
    habitat: 'ruin',
    tier: 9,
    level: 222,
    isBoss: true,
    hp: 690,
    atk: 62,
    mag: 60,
    def: 36,
    spd: 29,
    xpReward: 980,
    goldReward: 890,
    weakness: 'astral',
    signatureSkill: {
      name: 'Shadow Cleave',
      element: 'curse',
      multiplier: 1.78,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      { phase: 2, hpThresholdPct: 55, title: 'Chained Titan Awakes', mechanic: 'Shatters orichalcum shackles (+32% ATK, +8 SPD).', atkBoostPct: 32, spdBoost: 8 },
    ],
  },
  greek_boss_t10_typhon: {
    id: 'greek_boss_t10_typhon',
    name: 'Coral-Bound Leviathan Typhon',
    category: 'Myth',
    faction: 'Poseidon’s Inner Sanctum',
    lore: 'Hundred-headed abyssal leviathan guarding the marble palace steps of Poseidon in Tier 10 Atlantis.',
    biome: 'ancient_greece',
    habitat: 'highland',
    tier: 10,
    level: 248,
    isBoss: true,
    hp: 790,
    atk: 68,
    mag: 68,
    def: 38,
    spd: 33,
    xpReward: 1200,
    goldReward: 1050,
    weakness: 'storm',
    signatureSkill: {
      name: 'Frost Wave',
      element: 'water',
      multiplier: 1.84,
      appliesStatus: 'drenched',
    },
    bossPhases: [
      { phase: 1, hpThresholdPct: 100, title: 'Phase I — Abyssal Spires', mechanic: 'Roils Atlantis waters with crushing tidal force.', atkBoostPct: 0, spdBoost: 0 },
      { phase: 2, hpThresholdPct: 60, title: 'Phase II — Hundred Coral Heads', mechanic: 'Unleashes multi-elemental tidal cataclysms (+30% ATK, +8 SPD).', atkBoostPct: 30, spdBoost: 8 },
      { phase: 3, hpThresholdPct: 25, title: 'Phase III — Crown of the Sunken Throne', mechanic: 'Final apotheosis (+48% ATK, +12 SPD); Storm bolts shatter its coral crest.', atkBoostPct: 48, spdBoost: 12 },
    ],
  },
  // ===========================================================================
  // MIDWINTER: THE FROSTBOUND SOVEREIGN — EVENT BOSS & RIME-TOUCHED VARIANTS
  // ===========================================================================
  ymir_vane_glacial_regent: {
    id: 'ymir_vane_glacial_regent',
    name: 'Ymir-Vane, the Glacial Regent',
    category: 'Myth',
    faction: 'Midwinter Sovereign',
    lore: 'An ancient frostbound sovereign woken beneath the solstice aurora. Crystalline crown spires condense blinding blizzards and shatter-frost surges across Pangaea.',
    biome: 'scandinavia',
    habitat: 'highland',
    tier: 5,
    level: 115,
    isBoss: true,
    hp: 620,
    atk: 46,
    mag: 48,
    def: 30,
    spd: 24,
    xpReward: 780,
    goldReward: 680,
    weakness: 'fire',
    resistantElements: ['water', 'wind'],
    statusImmunities: ['slowed'],
    signatureSkill: {
      name: 'Frost Quake',
      element: 'water',
      multiplier: 2.02,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Phase I — Sovereign of Quiet Snow',
        mechanic: 'Channels biting frost gusts and marks foes with Slow before telegraphing Frost-Shatter.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 65,
        title: 'Phase II — Frost-Shatter Convergence',
        mechanic: 'Telegraphs crystalline Frost-Shatter waves (+18% ATK, +6 SPD). Guard or raise Ward when the warning sigil flashes!',
        atkBoostPct: 18,
        spdBoost: 6,
      },
      {
        phase: 3,
        hpThresholdPct: 30,
        title: 'Phase III — Crown of the Endless Blizzard',
        mechanic: 'Howling whiteout engulfs the arena (+32% ATK, +11 SPD); Fire strikes fracture the Regent’s glacial crown.',
        atkBoostPct: 32,
        spdBoost: 11,
      },
    ],
  },
  rime_frostbound_stalker: {
    id: 'rime_frostbound_stalker',
    name: 'Frostbound Stalker',
    category: 'Myth',
    faction: 'Rime-Touched',
    lore: 'A swift solstice hunter cloaked in hoarfrost pelts, prowling across snow-dusted trails to ambush careless wayfarers.',
    biome: 'scandinavia',
    habitat: 'woodland',
    tier: 2,
    level: 36,
    isBoss: false,
    hp: 138,
    atk: 26,
    mag: 14,
    def: 15,
    spd: 25,
    xpReward: 72,
    goldReward: 62,
    weakness: 'fire',
    resistantElements: ['water'],
    signatureSkill: {
      name: 'Frost Slash',
      element: 'water',
      multiplier: 1.48,
      appliesStatus: 'slowed',
    },
  },
  rime_glacial_wisp: {
    id: 'rime_glacial_wisp',
    name: 'Glacial Wisp',
    category: 'Myth',
    faction: 'Rime-Touched',
    lore: 'A drifting lantern of frozen aurora light condensed from Midwinter snowfall; its chime numbs armor and bone alike.',
    biome: 'greenland',
    habitat: 'general',
    tier: 2,
    level: 38,
    isBoss: false,
    hp: 124,
    atk: 14,
    mag: 29,
    def: 14,
    spd: 24,
    xpReward: 74,
    goldReward: 64,
    weakness: 'fire',
    resistantElements: ['water', 'astral'],
    signatureSkill: {
      name: 'Hoarfrost Chime',
      element: 'water',
      multiplier: 1.52,
      appliesStatus: 'slowed',
    },
  },
  rime_rimeguard_sentinel: {
    id: 'rime_rimeguard_sentinel',
    name: 'Rimeguard Sentinel',
    category: 'Myth',
    faction: 'Rime-Touched',
    lore: 'A glacier-armored vanguard sworn to Ymir-Vane, wielding a frosted halberd that cleaves shields in a spray of ice splinters.',
    biome: 'scandinavia',
    habitat: 'highland',
    tier: 3,
    level: 58,
    isBoss: false,
    hp: 168,
    atk: 29,
    mag: 18,
    def: 23,
    spd: 17,
    xpReward: 84,
    goldReward: 72,
    weakness: 'fire',
    resistantElements: ['water', 'physical'],
    signatureSkill: {
      name: 'Frost Slam',
      element: 'water',
      multiplier: 1.54,
      appliesStatus: 'slowed',
    },
  },
  rime_bruiser: {
    id: 'rime_bruiser',
    name: 'Rime Bruiser',
    category: 'Myth',
    faction: 'Rime-Touched',
    lore: 'A broad-shouldered glacial snowman construct built from packed snow boulders, gnarled dark birch-branch arms, glowing coal-ember eyes, and a jagged carrot-icicle snout. Relentless heavy melee brawler of the Midwinter snowfields—resistant to frost, water, and knockback, yet vulnerable to Fire and Ember.',
    biome: 'scandinavia',
    habitat: 'highland',
    tier: 2,
    level: 44,
    isBoss: false,
    hp: 245,
    atk: 34,
    mag: 16,
    def: 26,
    spd: 14,
    xpReward: 105,
    goldReward: 88,
    weakness: 'fire',
    resistantElements: ['water', 'physical'],
    statusImmunities: ['slowed'],
    signatureSkill: {
      name: 'Frost Slam',
      element: 'water',
      multiplier: 1.62,
      appliesStatus: 'slowed',
    },
  },
  yule_goliath: {
    id: 'yule_goliath',
    name: 'Yule Goliath',
    category: 'Myth',
    faction: 'Rime-Touched',
    lore: 'A towering Midwinter elite colossus forged from glacial boulders, stone-plated shoulders, and clawed birch limbs around a furnace-hot coal core. Clad in Rime-Plate Bastion armor, it shatters into snow boulders upon first defeat—unless melted with Fire or Ember damage before its coal core detonates and reforms it.',
    biome: 'scandinavia',
    habitat: 'highland',
    tier: 3,
    level: 68,
    isBoss: true,
    hp: 540,
    atk: 46,
    mag: 28,
    def: 34,
    spd: 16,
    xpReward: 340,
    goldReward: 290,
    weakness: 'fire',
    resistantElements: ['water', 'physical'],
    statusImmunities: ['slowed'],
    signatureSkill: {
      name: 'Ice Slam',
      element: 'water',
      multiplier: 1.78,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 60,
        title: 'Rime-Plate Bastion',
        mechanic:
          'Wraps its stone-plated shoulders in translucent glacial armor granting heavy damage reduction and knockback immunity until shattered by Fire/Ember damage.',
        atkBoostPct: 16,
        spdBoost: 2,
      },
      {
        phase: 3,
        hpThresholdPct: 1,
        title: 'Shatter & Reform Core Nova',
        mechanic:
          'Collapses into snow boulders with an exposed glowing orange coal-core. Strike it with Fire/Ember damage or Burn before it detonates, or it erupts in a Frost Nova and reforms at 35% HP!',
        atkBoostPct: 24,
        spdBoost: 3,
      },
    ],
  },
};

export interface BossRotationSkillSpec {
  id: string;
  name: string;
  element: ElementType;
  multiplier: number;
  appliesStatus?: StatusEffectId;
  summary: string;
}

export const RIME_BRUISER_ROTATION_SKILLS: BossRotationSkillSpec[] = [
  {
    id: 'glacial_haymaker',
    name: 'Glacial Haymaker',
    element: 'water',
    multiplier: 1.62,
    appliesStatus: 'slowed',
    summary:
      'Heavy wind-up birch-branch punch unleashing a directional frost-shard cone with heavy knockback and Slow.',
  },
  {
    id: 'packed_boulder_toss',
    name: 'Packed Boulder Toss',
    element: 'water',
    multiplier: 1.48,
    appliesStatus: 'slowed',
    summary:
      'Hurls a packed glacial snow-boulder projectile with a cyan frost trail that shatters on impact.',
  },
  {
    id: 'avalanche_charge',
    name: 'Avalanche Charge',
    element: 'physical',
    multiplier: 1.72,
    appliesStatus: 'maimed',
    summary:
      'Lowers its broad shoulders for a straight-line gap-closing snowdrift rush that slams and maims its target.',
  },
];

export const YULE_GOLIATH_ROTATION_SKILLS: BossRotationSkillSpec[] = [
  {
    id: 'glacial_haymaker',
    name: 'Glacial Haymaker',
    element: 'water',
    multiplier: 1.68,
    appliesStatus: 'slowed',
    summary:
      'Colossal two-step hook unleashing a directional cyan frost-shard cleave with heavy knockback and Slow.',
  },
  {
    id: 'packed_boulder_toss',
    name: 'Packed Boulder Toss',
    element: 'water',
    multiplier: 1.54,
    appliesStatus: 'slowed',
    summary:
      'Launches a compacted glacial boulder projectile that bursts into jagged pixel ice shards on impact.',
  },
  {
    id: 'permafrost_slam',
    name: 'Permafrost Slam',
    element: 'earth',
    multiplier: 1.84,
    appliesStatus: 'stunned',
    summary:
      'Overhead two-arm boulder slam sending jagged stone & permafrost spikes outward, stunning targets.',
  },
  {
    id: 'rime_plate_bastion',
    name: 'Rime-Plate Bastion',
    element: 'water',
    multiplier: 0,
    summary:
      'Encases its stone shoulder plates in an ice-blue ward aura granting heavy damage reduction and knockback immunity until broken by Fire/Ember.',
  },
];

export const HIPPOCAMPUS_ROTATION_SKILLS: BossRotationSkillSpec[] = [
  {
    id: 'poseidons_surge',
    name: "Poseidon's Surge (Tidal Tail Lash)",
    element: 'water',
    multiplier: 1.46,
    appliesStatus: 'drenched',
    summary: 'Whips its cobalt serpentine tail across the midpoint corridor, striking frontline summons and hero while infusing Drenched.',
  },
  {
    id: 'abyssal_kelp_aegis',
    name: 'Abyssal Kelp Aegis (Carapace Ward)',
    element: 'water',
    multiplier: 0,
    summary: 'Hardens its dark-moss kelp carapace to raise a Ward/Shield barrier and boost elemental resistance (+35%) for 2 turns.',
  },
  {
    id: 'riptide_stampede',
    name: 'Riptide Stampede (Tidal Pull & Trample)',
    element: 'water',
    multiplier: 1.58,
    appliesStatus: 'slowed',
    summary: 'Triggers a crashing wave Tidal Pull that disrupts positioning, deals heavy tidal impact, and inflicts Slowed.',
  },
];

export interface ScaledEnemyTemplate extends EnemyTemplate {
  baseTier: number;
  baseLevel: number;
  isScaled: boolean;
  hpScaleMultiplier: number;
  dmgScaleMultiplier: number;
}

/**
 * Dynamically scales an enemy's HP, ATK/MAG damage, DEF, SPD, Level, and Rewards
 * using a unified Level & Tier power curve (so Lv 1-250 mobs match player gear/level
 * progression at every tier, and Tier 1..10 catch-up scaling preserves lower-zone danger).
 */
export function scaleEnemyForHeroTier(
  template: EnemyTemplate,
  heroTier: number,
  spawnOverride?: {
    level?: number;
    tier?: number;
    biome?: BiomeId;
    isBossRuneSpawn?: boolean;
    isDungeonEncounter?: boolean;
    isEliteChampion?: boolean;
    dungeonWavePowerMult?: number;
    forceAscendedTier12?: boolean;
    campaignComplete?: boolean;
  }
): ScaledEnemyTemplate {
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  const tHero = Math.max(0, clampedHeroTier - 1);
  const spawnLevel = Math.max(1, spawnOverride?.level ?? template.level);
  const spawnTier = spawnOverride?.tier ?? getTierForLevel(spawnLevel);
  const zoneBiome = spawnOverride?.biome ?? template.biome;
  const zoneMaxTier = BIOMES[zoneBiome]?.maxTier ?? spawnTier;
  const isBossRuneSpawn = Boolean(spawnOverride?.isBossRuneSpawn);
  const isDungeonEncounter = Boolean(spawnOverride?.isDungeonEncounter);
  const dungeonWavePowerMult = spawnOverride?.dungeonWavePowerMult ?? 1;
  const campaignComplete = Boolean(spawnOverride?.campaignComplete);
  const forceAscendedTier12 =
    Boolean(spawnOverride?.forceAscendedTier12) ||
    spawnOverride?.tier === 12 ||
    template.tier >= 12;

  // During Acts 1–16 campaign, keep mobs tied strictly to their Act / Zone tiers (except Dungeon waves,
  // Boss Runes, or Ascended T12 encounters). Once campaign (Acts 1–16) is complete, scale all non-dungeon
  // mobs to Hero Tier + 1 (so Tier 10 heroes fight Tier 11 mobs).
  const isCampaignScaleActive = campaignComplete && !isDungeonEncounter && !forceAscendedTier12;
  const postCampaignTargetTier = Math.min(12, Math.max(2, clampedHeroTier + 1));

  let effectiveTier = spawnTier;
  let scaledLevel = spawnLevel;

  if (forceAscendedTier12) {
    effectiveTier = 12;
    scaledLevel =
      isDungeonEncounter &&
      spawnOverride?.level &&
      spawnOverride.level >= 285 &&
      spawnOverride.level < 300
        ? spawnOverride.level
        : Math.max(300, spawnOverride?.level ?? 300);
  } else if (isCampaignScaleActive) {
    effectiveTier = postCampaignTargetTier;
    const { minLevel, maxLevel } = getTierLevelBounds(effectiveTier);
    const span = Math.max(1, maxLevel - minLevel);
    const baseOffset = spawnLevel % (span + 1);
    const elevatedOffset = template.isBoss
      ? Math.max(baseOffset, Math.round(span * 0.65))
      : spawnOverride?.isEliteChampion
        ? Math.max(baseOffset, Math.round(span * 0.45))
        : baseOffset;
    scaledLevel = Math.max(minLevel, Math.min(maxLevel, minLevel + elevatedOffset));
  }

  const tierGap = isCampaignScaleActive ? Math.max(0, effectiveTier - spawnTier) : 0;

  // Normalize out the mild legacy slope baked into ENEMY_BESTIARY raw templates
  // so every creature sits on one consistent Level 1 -> 250 (+ Tier 11 Lv.250-275 & Ascension T12 Lv.300) power curve.
  const baseT = Math.max(0, Math.min(9, template.tier - 1));
  const baseHp = template.hp / (1 + baseT * 0.23);
  const baseAtk = template.atk / (1 + baseT * 0.14);
  const baseMag = template.mag / (1 + baseT * 0.14);
  const baseDef = template.def / (1 + baseT * 0.15);
  const baseSpd = template.spd / (1 + baseT * 0.08);

  const computeCurveFor = (lvl: number, tier: number, catchupEdge = 1) => {
    const L = Math.max(0, lvl - 1);
    const T = Math.max(0, tier - 1);
    const isChampion = Boolean(spawnOverride?.isEliteChampion && !template.isBoss);
    // Warm up Tier 1–2 enemy multipliers for low-gear, pre-specialisation heroes,
    // converging smoothly onto the full T3–T11 curve once players unlock fuller builds.
    const tierWarmupHp = T === 0 ? 0.62 : T === 1 ? 0.82 : 1.0;
    const tierWarmupOff = T === 0 ? 0.58 : T === 1 ? 0.8 : 1.0;
    const tierWarmupDef = T === 0 ? 0.72 : T === 1 ? 0.88 : 1.0;
    const gearPowerCreepHp =
      (1.52 + T * 0.045) *
      tierWarmupHp *
      (template.isBoss ? 1.48 : isChampion ? 1.26 : 1.0);
    const gearPowerCreepOff =
      (1.52 + T * 0.085) *
      tierWarmupOff *
      (template.isBoss ? 1.2 : isChampion ? 1.2 : 1.0);
    const gearPowerCreepDef = (1.24 + T * 0.024) * tierWarmupDef;
    const gearPowerCreepSpd = (T === 0 ? 0.96 : 1.1 + T * 0.012) * (isChampion ? 1.1 : 1.0);
    return {
      hp: (1 + L * 0.142 + T * 0.92 + Math.pow(T, 1.78) * 0.34) * gearPowerCreepHp * catchupEdge,
      off: (1 + L * 0.145 + T * 0.78 + Math.pow(T, 1.72) * 0.28) * gearPowerCreepOff * catchupEdge,
      def: (1 + L * 0.094 + T * 0.52 + Math.pow(T, 1.48) * 0.13) * gearPowerCreepDef * catchupEdge,
      spd: (1 + L * 0.014 + T * 0.14) * gearPowerCreepSpd,
    };
  };

  const nativeCurve = computeCurveFor(template.level, template.tier, 1);
  const zoneEdge = isCampaignScaleActive ? 1.0 : tierGap > 0 ? 0.96 : 1.0;
  const activeCurve = computeCurveFor(scaledLevel, effectiveTier, zoneEdge);

  const waveMult = isDungeonEncounter ? Math.max(0.7, dungeonWavePowerMult) : 1;
  const t12HpMult = effectiveTier >= 12 ? 1.6 : 1;
  const t12OffMult = effectiveTier >= 12 ? 1.4 : 1;
  const t12DefMult = effectiveTier >= 12 ? 1.3 : 1;
  const t12SpdBonus = effectiveTier >= 12 ? 14 : 0;
  const t12RewardMult = effectiveTier >= 12 ? 2.1 : 1;

  const scaledHp = Math.round(baseHp * activeCurve.hp * waveMult * t12HpMult);
  const scaledAtk = Math.round(baseAtk * activeCurve.off * (0.5 + waveMult * 0.5) * t12OffMult);
  const scaledMag = Math.round(baseMag * activeCurve.off * (0.5 + waveMult * 0.5) * t12OffMult);
  const scaledDef = Math.round(baseDef * activeCurve.def * (0.65 + waveMult * 0.35) * t12DefMult);
  const scaledSpd = Math.round(baseSpd * activeCurve.spd + t12SpdBonus);

  const nativeHp = Math.max(1, Math.round(baseHp * nativeCurve.hp));
  const nativeAtk = Math.max(1, Math.round(baseAtk * nativeCurve.off));
  const anomalyTierBonus = isCampaignScaleActive
    ? 0
    : Math.max(0, spawnTier - template.tier) * 0.4;
  const rewardMult =
    (1 + tHero * 0.35 + (isCampaignScaleActive ? 0.15 : tierGap * 0.14) + anomalyTierBonus) *
    t12RewardMult;
  // Restructured XP economy:
  // - T1–T2: Measured starter pacing (~1.0x -> ~1.45x).
  // - T3–T7: Regular mob XP tapers cleanly (~1.32x/tier), while World Bosses gain Boss XP surges.
  // - T7–T12: End-game scaling rewards Tier 11 post-campaign & Ascension T12 clears proportionally.
  const mobTierCurve =
    effectiveTier <= 1
      ? 1
      : effectiveTier === 2
      ? 1.45
      : effectiveTier <= 7
      ? 1.45 * Math.pow(1.32, effectiveTier - 2)
      : 1.45 * Math.pow(1.32, 5) * Math.pow(1.16, effectiveTier - 7);
  const bossMetaBoost = template.isBoss
    ? effectiveTier >= 12
      ? 8.5
      : effectiveTier >= 7
      ? 6.5
      : effectiveTier >= 3
      ? 4.6
      : 2.2
    : 1.0;
  const templateTierNorm = Math.max(1, 1 + (Math.min(10, template.tier) - 1) * 0.55);
  const overTierGap = Math.max(0, tHero - Math.max(0, effectiveTier - 1));
  const overlevelXpDampener = overTierGap > 0 ? Math.max(0.25, 1 - overTierGap * 0.25) : 1;
  const rawMobXpBase = Math.min(55, template.xpReward / templateTierNorm);
  const dungeonRewardMult = isDungeonEncounter ? 1.15 : 1;
  const scaledXpReward = Math.round(
    rawMobXpBase *
      mobTierCurve *
      bossMetaBoost *
      overlevelXpDampener *
      dungeonRewardMult *
      t12RewardMult *
      (1 + anomalyTierBonus)
  );

  void zoneMaxTier;

  return {
    ...template,
    tier: effectiveTier,
    level: scaledLevel,
    hp: scaledHp,
    atk: scaledAtk,
    mag: scaledMag,
    def: scaledDef,
    spd: scaledSpd,
    xpReward: Math.max(template.isBoss ? template.xpReward : 8, scaledXpReward),
    goldReward: Math.round(template.goldReward * rewardMult * dungeonRewardMult),
    baseTier: spawnTier,
    baseLevel: spawnLevel,
    isScaled:
      forceAscendedTier12 ||
      isCampaignScaleActive ||
      effectiveTier !== spawnTier ||
      scaledLevel !== template.level ||
      isDungeonEncounter,
    hpScaleMultiplier: scaledHp / nativeHp,
    dmgScaleMultiplier: scaledAtk / nativeAtk,
  };
}

export function scaleRoamingEntity(
  entity: {
    enemyId: string;
    level?: number;
    tier?: number;
    biome?: BiomeId;
    isBoss?: boolean;
    isRoamingChampion?: boolean;
    isBossRuneSpawn?: boolean;
    isDungeonEncounter?: boolean;
    dungeonWavePowerMult?: number;
  },
  heroTier: number,
  options?: { isAscended?: boolean; campaignComplete?: boolean }
): ScaledEnemyTemplate | null {
  const baseTpl = ENEMY_BESTIARY[entity.enemyId];
  if (!baseTpl) return null;
  const forceAscendedTier12 = Boolean(
    options?.isAscended && (entity.isBoss || entity.isDungeonEncounter)
  );
  if (
    entity.isBoss &&
    !entity.isBossRuneSpawn &&
    !entity.isDungeonEncounter &&
    entity.enemyId !== 'hippocampus_boss'
  ) {
    return scaleEnemyForHeroTier(baseTpl, heroTier, {
      ...(typeof entity.tier === 'number' ? { tier: entity.tier } : {}),
      ...(typeof entity.level === 'number' ? { level: entity.level } : {}),
      ...(entity.biome ? { biome: entity.biome } : {}),
      campaignComplete: options?.campaignComplete,
      ...(forceAscendedTier12 ? { forceAscendedTier12: true } : {}),
    });
  }
  return scaleEnemyForHeroTier(baseTpl, heroTier, {
    level: entity.level ?? baseTpl.level,
    tier: entity.tier ?? baseTpl.tier,
    biome: entity.biome ?? baseTpl.biome,
    isBossRuneSpawn: entity.isBossRuneSpawn,
    isDungeonEncounter: entity.isDungeonEncounter,
    isEliteChampion: Boolean(entity.isRoamingChampion),
    dungeonWavePowerMult: entity.dungeonWavePowerMult,
    forceAscendedTier12,
    campaignComplete: options?.campaignComplete,
  });
}

/**
 * Automatically rolls a Boss Rune encounter strictly within [Player Tier - 1] to [Player Tier + 1]
 * (clamped to valid tier bounds [1, 10]), or Tier 12 (Level 300) when playing an Ascension class.
 */
export function rollBossRuneSummonSpec(
  heroTier: number,
  currentBiome: BiomeId,
  rng: () => number = Math.random,
  timeOfDay: 'day' | 'night' = 'night',
  options?: { isBloodMoonWeather?: boolean; isAscended?: boolean }
): {
  enemyId: string;
  name: string;
  biome: BiomeId;
  tier: number;
  level: number;
} {
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  const offsets: (-1 | 0 | 1)[] = [-1, 0, 1];
  const offset = offsets[Math.floor(rng() * offsets.length)];
  const targetTier = options?.isAscended
    ? 12
    : Math.max(1, Math.min(10, clampedHeroTier + offset));
  const { minLevel, maxLevel } = getTierLevelBounds(targetTier);
  const rolledLevel = options?.isAscended
    ? 300
    : Math.min(
        maxLevel,
        Math.max(minLevel, minLevel + 4 + Math.floor(rng() * Math.max(1, maxLevel - minLevel - 3)))
      );

  const allBosses = Object.values(ENEMY_BESTIARY).filter(
    (e) => e.isBoss && (timeOfDay === 'night' || e.spawnTime !== 'night')
  );
  const nightBosses = allBosses.filter((e) => e.spawnTime === 'night');
  const regionalNightBosses = nightBosses.filter((e) => e.biome === currentBiome);
  const regionalBosses = allBosses.filter((e) => e.biome === currentBiome);
  const juggler = ENEMY_BESTIARY['unsinkable_juggler_boss'];
  const tierMatchedBosses = allBosses.filter((e) => Math.abs(e.tier - Math.min(10, targetTier)) <= 1);

  let pool: EnemyTemplate[] = [];
  if (timeOfDay === 'night' && options?.isBloodMoonWeather && nightBosses.length > 0 && rng() < 0.85) {
    pool = regionalNightBosses.length > 0 && rng() < 0.65 ? regionalNightBosses : nightBosses;
  } else if (juggler && targetTier >= 2 && targetTier <= 6 && rng() < 0.35) {
    pool = [juggler];
  } else if (regionalBosses.length > 0 && rng() < 0.55) {
    pool = regionalBosses;
  } else if (tierMatchedBosses.length > 0) {
    pool = tierMatchedBosses;
  } else {
    pool = allBosses;
  }

  const chosen = pool[Math.floor(rng() * pool.length)] ?? allBosses[0];
  return {
    enemyId: chosen.id,
    name: chosen.name,
    biome: currentBiome,
    tier: targetTier,
    level: rolledLevel,
  };
}

export interface LevelGapModifiers {
  levelGap: number;
  heroOutgoingMult: number;
  enemyIncomingMult: number;
  statusResistPenalty: number;
  minChipFloor: number;
  isOverwhelming: boolean;
}

/**
 * Enforces authentic RPG threat disparity when fighting far higher-level enemies
 * (e.g. a Level 11 hero engaging a Level 200 monster) without penalizing on-level play.
 * Awakened Ascension heroes engaging Tier 12 Lv.300 content receive softened disparity caps
 * so high boss stats drive the challenge without hard-gating outgoing damage.
 */
export function computeLevelGapModifiers(
  heroLevel: number,
  enemyLevel: number,
  options?: { isAscendedHero?: boolean }
): LevelGapModifiers {
  const effectiveHeroLevel = options?.isAscendedHero ? Math.max(heroLevel, 250) : heroLevel;
  const levelGap = enemyLevel - effectiveHeroLevel;
  if (levelGap <= 6) {
    return {
      levelGap,
      heroOutgoingMult: 1,
      enemyIncomingMult: 1,
      statusResistPenalty: 0,
      minChipFloor: 8,
      isOverwhelming: false,
    };
  }

  const excess = levelGap - 6;
  const rawOutgoing = Math.max(0.12, 1 - excess * 0.024);
  const rawIncoming = Math.min(1.85, 1 + excess * 0.022);
  const rawStatusPenalty = Math.min(0.8, excess * 0.018);

  if (options?.isAscendedHero) {
    return {
      levelGap,
      heroOutgoingMult: Math.max(0.78, rawOutgoing),
      enemyIncomingMult: Math.min(1.22, rawIncoming),
      statusResistPenalty: Math.min(0.15, rawStatusPenalty),
      minChipFloor: 8,
      isOverwhelming: false,
    };
  }

  return {
    levelGap,
    heroOutgoingMult: rawOutgoing,
    enemyIncomingMult: rawIncoming,
    statusResistPenalty: rawStatusPenalty,
    minChipFloor: levelGap >= 20 ? 1 : 4,
    isOverwhelming: levelGap >= 15,
  };
}

export interface TurnTimelineEntry {
  actor: 'hero' | 'enemy';
  name: string;
  effectiveSpeed: number;
  turnOffset: number;
}

export function predictTurnTimeline(
  heroSpeed: number,
  enemySpeed: number,
  heroName: string,
  enemyName: string,
  count = 8
): TurnTimelineEntry[] {
  let heroGauge = 1000 / Math.max(8, heroSpeed);
  let enemyGauge = 1000 / Math.max(8, enemySpeed);
  const heroStep = 1000 / Math.max(8, heroSpeed);
  const enemyStep = 1000 / Math.max(8, enemySpeed);

  const timeline: TurnTimelineEntry[] = [];
  for (let i = 0; i < count; i++) {
    if (heroGauge <= enemyGauge) {
      timeline.push({
        actor: 'hero',
        name: heroName,
        effectiveSpeed: heroSpeed,
        turnOffset: Math.round(heroGauge),
      });
      heroGauge += heroStep;
    } else {
      timeline.push({
        actor: 'enemy',
        name: enemyName,
        effectiveSpeed: enemySpeed,
        turnOffset: Math.round(enemyGauge),
      });
      enemyGauge += enemyStep;
    }
  }
  return timeline;
}

export function checkSynergyReaction(
  activeStatuses: StatusEffectId[],
  element: ElementType
): SynergyReaction | null {
  const normalizedElement = normalizeElementKey(element);
  let best: SynergyReaction | null = null;
  for (const reaction of ELEMENTAL_MYTHOS_SYNERGIES) {
    if (normalizeElementKey(reaction.triggerElement) === normalizedElement && activeStatuses.includes(reaction.requiredStatus)) {
      if (!best || reaction.bonusMultiplier > best.bonusMultiplier) {
        best = reaction;
      }
    }
  }
  return best;
}

export interface StatusElementModifierResult {
  multiplier: number;
  notes: string[];
}

export function computeStatusElementDamageModifier(
  targetStatuses: StatusEffectId[],
  rawAttackElement: ElementType
): StatusElementModifierResult {
  const attackElement = normalizeElementKey(rawAttackElement);
  let bonusPct = 0;
  const notes: string[] = [];

  if (targetStatuses.includes('drenched')) {
    if (attackElement === 'storm') {
      bonusPct += 28;
      notes.push('+28% Storm vs Drenched');
    } else if (attackElement === 'wind') {
      bonusPct += 16;
      notes.push('+16% Wind vs Drenched');
    } else if (attackElement === 'fire') {
      bonusPct -= 25;
      notes.push('-25% Fire vs Drenched');
    }
  }

  if (targetStatuses.includes('oiled') && attackElement === 'fire') {
    bonusPct += 25;
    notes.push('+25% Fire vs Oiled');
  }

  if (targetStatuses.includes('burning')) {
    if (attackElement === 'wind') {
      bonusPct += 20;
      notes.push('+20% Wind vs Burning');
    } else if (attackElement === 'fire' || attackElement === 'astral') {
      bonusPct += 15;
      notes.push(`+15% ${attackElement === 'fire' ? 'Fire' : 'Astral'} vs Burning`);
    }
  }

  if (targetStatuses.includes('bleeding')) {
    if (attackElement === 'blood') {
      bonusPct += 22;
      notes.push('+22% Blood vs Bleeding');
    } else if (attackElement === 'physical') {
      bonusPct += 18;
      notes.push('+18% Physical vs Bleeding');
    } else if (attackElement === 'storm') {
      bonusPct += 12;
      notes.push('+12% Storm vs Bleeding');
    }
  }

  if (targetStatuses.includes('venom')) {
    if (attackElement === 'physical' || attackElement === 'curse') {
      bonusPct += 15;
      notes.push(`+15% ${attackElement === 'physical' ? 'Physical' : 'Curse'} vs Venom`);
    }
  }

  if (targetStatuses.includes('maimed')) {
    if (attackElement === 'physical') {
      bonusPct += 20;
      notes.push('+20% Physical vs Maimed');
    } else {
      bonusPct += 10;
      notes.push('+10% vs Maimed');
    }
  }

  if (targetStatuses.includes('slowed') && attackElement === 'earth') {
    bonusPct += 18;
    notes.push('+18% Earth vs Slowed');
  }

  if (
    targetStatuses.includes('cursed') &&
    (attackElement === 'astral' || attackElement === 'curse' || attackElement === 'blood')
  ) {
    const add = attackElement === 'blood' ? 18 : 16;
    bonusPct += add;
    notes.push(
      `+${add}% ${
        attackElement === 'astral' ? 'Astral' : attackElement === 'blood' ? 'Blood' : 'Curse'
      } vs Cursed`
    );
  }

  if (targetStatuses.includes('stunned')) {
    bonusPct += 18;
    notes.push('+18% vs Stunned');
  }

  if (targetStatuses.includes('suspended')) {
    const suspAdd =
      attackElement === 'astral' ||
      attackElement === 'fire' ||
      attackElement === 'storm' ||
      attackElement === 'curse' ||
      attackElement === 'water' ||
      attackElement === 'wind' ||
      attackElement === 'blood'
        ? 15
        : 8;
    bonusPct += suspAdd;
    notes.push(`+${suspAdd}% vs Suspended`);
  }

  const clampedBonusPct = Math.max(-35, Math.min(65, bonusPct));
  return { multiplier: 1 + clampedBonusPct / 100, notes };
}

export interface StatusDotModifierResult {
  multiplier: number;
  note?: string;
}

export function computeStatusDotModifier(
  statusId: StatusEffectId,
  targetStatuses: StatusEffectId[],
  weather: WeatherDefinition
): StatusDotModifierResult {
  let multiplier = 1.0;
  const parts: string[] = [];

  if (statusId === 'burning') {
    multiplier *= weather.burnDotMultiplier;
    if (targetStatuses.includes('drenched')) {
      multiplier *= 0.6;
      parts.push('Drenched -40%');
    }
    if (targetStatuses.includes('oiled')) {
      multiplier *= 1.25;
      parts.push('Oiled +25%');
    }
  } else if (statusId === 'bleeding' && targetStatuses.includes('venom')) {
    multiplier *= 1.15;
    parts.push('Septic +15%');
  } else if (statusId === 'venom' && targetStatuses.includes('drenched')) {
    multiplier *= 1.1;
    parts.push('Diffused +10%');
  }

  return {
    multiplier,
    note: parts.length > 0 ? parts.join(' · ') : undefined,
  };
}

// =============================================================================
// STATUS EFFECT SYSTEM (LEVEL-SCALED DOT, STUN, SLOW & DURATION TRACKING)
// =============================================================================

export interface ActiveStatusEffect {
  id: StatusEffectId;
  turnsLeft: number;
  potencyLevel: number;
  /** Stack counter when the same status is refreshed/re-applied (1..maxStacks). */
  stacks?: number;
  /** Marks Blood Mage Hemorrhage/Self-Bleed stacks for stat-scaled DoT calculation. */
  isBloodMageBleed?: boolean;
  /** Remaining per-turn converted HP-cost damage ticks from The Phlebotomist's Ledger (up to 3 turns). */
  ledgerConvertedTicks?: number[];
  /** Number of Bloodletting self-bleed stacks separate from Ledger HP-cost conversions. */
  bloodlettingStacks?: number;
}

export interface StatusEffectMeta {
  id: StatusEffectId;
  label: string;
  sourceTypeLabel?: string;
  taxonomyCategory: 'magic_spell' | 'physical_skill';
  scalingStatLabel: string;
  defaultDuration: number;
  isDot: boolean;
  isControl: boolean;
  colorHex: string;
  badgeClass: string;
  shortRule: string;
}

export const STATUS_EFFECT_CATALOG: Record<StatusEffectId, StatusEffectMeta> = {
  bleeding: {
    id: 'bleeding',
    label: 'Bleeding',
    sourceTypeLabel: 'Stab',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Physical Damage (ATK)',
    defaultDuration: 3,
    isDot: true,
    isControl: false,
    colorHex: '#EF4444',
    badgeClass: 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]',
    shortRule: 'Bleeding (Stab) DoT scaling with Physical Damage (ATK); +15% Physical & +12% Storm DMG taken. Primes Miasmic Rupture & Galvanic Hemorrhage.',
  },
  maimed: {
    id: 'maimed',
    label: 'Maimed',
    sourceTypeLabel: 'Slash',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Physical Damage (ATK)',
    defaultDuration: 99,
    isDot: true,
    isControl: false,
    colorHex: '#EF4444',
    badgeClass: 'bg-[#991B1B]/25 border-[#EF4444]/65 text-[#FECACA]',
    shortRule: 'Maimed (Slash) arterial DoT scaling with Physical Damage (ATK); +22% Physical & +10% All DMG taken until purged.',
  },
  burning: {
    id: 'burning',
    label: 'Burn',
    sourceTypeLabel: 'Fire',
    taxonomyCategory: 'magic_spell',
    scalingStatLabel: 'Magic Damage (MAG)',
    defaultDuration: 3,
    isDot: true,
    isControl: false,
    colorHex: '#F97316',
    badgeClass: 'bg-[#F97316]/15 border-[#F97316]/50 text-[#FDBA74]',
    shortRule: 'Burn (Fire) thermal DoT scaling with Magic Damage (MAG) (-40% while Drenched; +25% while Oiled). Primes Thermal Steam-Burst.',
  },
  venom: {
    id: 'venom',
    label: 'Poison',
    sourceTypeLabel: 'Poison',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Physical Damage (ATK)',
    defaultDuration: 3,
    isDot: true,
    isControl: false,
    colorHex: '#22C55E',
    badgeClass: 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]',
    shortRule: 'Poison (Venom) toxin DoT scaling with Physical Damage (ATK) (+20% per active affliction). Primes Blightfire & Plague Anathema.',
  },
  stunned: {
    id: 'stunned',
    label: 'Stun',
    sourceTypeLabel: 'Crush',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Control (Crush)',
    defaultDuration: 1,
    isDot: false,
    isControl: true,
    colorHex: '#FBBF24',
    badgeClass: 'bg-[#FBBF24]/20 border-[#FBBF24]/60 text-[#FDE68A]',
    shortRule: 'Stun (Crush): Skips next turn, prevents dodging, +20% all DMG taken. Primes Thunderous Shatter.',
  },
  suspended: {
    id: 'suspended',
    label: 'Suspended',
    sourceTypeLabel: 'Astral',
    taxonomyCategory: 'magic_spell',
    scalingStatLabel: 'Control (Astral)',
    defaultDuration: 1,
    isDot: false,
    isControl: true,
    colorHex: '#C084FC',
    badgeClass: 'bg-[#A855F7]/20 border-[#C084FC]/60 text-[#F3E8FF]',
    shortRule: 'Suspended (Astral): Lifts target in astral stasis—skips next turn, prevents dodging, and inflicts +15% Magic/Astral DMG taken.',
  },
  slowed: {
    id: 'slowed',
    label: 'Slowed',
    sourceTypeLabel: 'Water',
    taxonomyCategory: 'magic_spell',
    scalingStatLabel: 'Control',
    defaultDuration: 3,
    isDot: false,
    isControl: true,
    colorHex: '#38BDF8',
    badgeClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/45 text-[#7DD3FC]',
    shortRule: 'Slowed: -30% to -55% SPD, stagger chance, +18% Earth DMG taken. Primes Tectonic Overdrive (Earth).',
  },
  drenched: {
    id: 'drenched',
    label: 'Drenched',
    sourceTypeLabel: 'Water',
    taxonomyCategory: 'magic_spell',
    scalingStatLabel: 'Elemental Primer',
    defaultDuration: 3,
    isDot: false,
    isControl: false,
    colorHex: '#0EA5E9',
    badgeClass: 'bg-[#0EA5E9]/15 border-[#0EA5E9]/45 text-[#BAE6FD]',
    shortRule: 'Drenched (Water): -15% SPD · +30% Storm DMG taken · -28% Fire DMG & -40% Burn DoT. Primes Deluge Surge & Mudslide Entombment.',
  },
  oiled: {
    id: 'oiled',
    label: 'Oiled',
    sourceTypeLabel: undefined,
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Physical Primer',
    defaultDuration: 3,
    isDot: false,
    isControl: false,
    colorHex: '#D97706',
    badgeClass: 'bg-[#D97706]/15 border-[#D97706]/45 text-[#FDBA74]',
    shortRule: 'Oiled (Physical Primer): +28% Fire DMG & +25% Burn DoT taken. Primes Aegean Pitch Detonation (2.0× Fire).',
  },
  cursed: {
    id: 'cursed',
    label: 'Cursed',
    sourceTypeLabel: 'Hex',
    taxonomyCategory: 'magic_spell',
    scalingStatLabel: 'Hex Affliction',
    defaultDuration: 3,
    isDot: false,
    isControl: false,
    colorHex: '#A78BFA',
    badgeClass: 'bg-[#A78BFA]/15 border-[#A78BFA]/45 text-[#DDD6FE]',
    shortRule: 'Cursed (Hex): -12% outgoing offense · +15% Astral/Hex DMG taken. Primes Judgment of Ash & Stygian Eclipse.',
  },
  shielded: {
    id: 'shielded',
    label: 'Shielded',
    sourceTypeLabel: 'Shielded',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Defense (DEF)',
    defaultDuration: 2,
    isDot: false,
    isControl: false,
    colorHex: '#4BA3C7',
    badgeClass: 'bg-[#4BA3C7]/15 border-[#4BA3C7]/45 text-[#BAE6FD]',
    shortRule: 'Shielded (Physical Support): -45% incoming hit damage and halves DoT attrition.',
  },
  blind: {
    id: 'blind',
    label: 'Blind',
    sourceTypeLabel: 'Poison',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Control',
    defaultDuration: 2,
    isDot: false,
    isControl: true,
    colorHex: '#94A3B8',
    badgeClass: 'bg-[#64748B]/20 border-[#94A3B8]/55 text-[#E2E8F0]',
    shortRule: '-35% attack accuracy on outgoing strikes until cleared or expired.',
  },
  armor_break: {
    id: 'armor_break',
    label: 'Armor-Broken',
    sourceTypeLabel: 'Crush',
    taxonomyCategory: 'physical_skill',
    scalingStatLabel: 'Debuff (Crush)',
    defaultDuration: 3,
    isDot: false,
    isControl: false,
    colorHex: '#FB7185',
    badgeClass: 'bg-[#E11D48]/20 border-[#FB7185]/55 text-[#FFE4E6]',
    shortRule: 'Armor-Broken: -25% DEF & +18% Physical/True damage taken while fractured.',
  },
};

/** Authoritative Combat Rule: Periodic Damage-over-Time (DoT) ticks can NEVER critically hit. */
export const DOT_CAN_CRIT = false as const;

export function computeStatusDotDamage(
  statusId: StatusEffectId,
  casterLevel: number,
  targetMaxHp: number,
  activeStatusCount: number,
  isTargetHero = false,
  casterStats?: {
    atk?: number;
    mag?: number;
    spd?: number;
    physicalScalesWithMag?: boolean;
    stacks?: number;
    isBloodMageBleed?: boolean;
  }
): number {
  const lvl = Math.max(1, casterLevel);
  const tierFactor = 1 + Math.floor(lvl / 30) * 0.1;
  const hpShareCap = 16 + lvl * 4.2;
  const casterAtk = Math.max(0, casterStats?.atk ?? 0);
  const casterMag = Math.max(0, casterStats?.mag ?? 0);
  const casterSpd = Math.max(0, casterStats?.spd ?? 0);
  const stacks = Math.max(1, casterStats?.stacks ?? 1);
  const physDotStat = casterStats?.physicalScalesWithMag
    ? casterMag + Math.round(casterSpd * 0.65)
    : casterAtk;

  let raw = 0;
  if (statusId === 'bleeding') {
    if (casterStats?.isBloodMageBleed) {
      if (isTargetHero) {
        // Controlled Self-Bleed (~4.5% Max HP base, scaling cleanly per stack up to 3 stacks)
        const selfStackMult = 1 + Math.min(2, stacks - 1) * 0.45;
        raw = Math.max(8, targetMaxHp * 0.045 * selfStackMult);
        return Math.max(6, Math.round(raw));
      }
      // Enemy Hemorrhage strictly scales off caster MAG/Level (never raw % boss Max HP)
      const enemyStackMult = 1 + (stacks - 1) * 0.52;
      raw = ((14 + lvl * 2.4) * tierFactor + casterMag * 0.24) * enemyStackMult;
      return Math.max(6, Math.round(raw));
    }
    // Bleed (Stab) scales with Physical Damage (ATK, or MAG for Shadow-Weaver)
    raw = (12 + lvl * 2.15) * tierFactor + physDotStat * 0.16 + Math.min(targetMaxHp * 0.025, hpShareCap);
  } else if (statusId === 'maimed') {
    // Maimed (Slash) scales with Physical Damage (ATK, or MAG for Shadow-Weaver)
    raw = (15 + lvl * 2.4) * tierFactor + physDotStat * 0.18 + Math.min(targetMaxHp * 0.032, hpShareCap * 1.2);
  } else if (statusId === 'burning') {
    // Burn (Fire) scales with Magic Damage (MAG)
    raw = (14 + lvl * 2.35) * tierFactor + casterMag * 0.18 + Math.min(targetMaxHp * 0.03, hpShareCap * 1.15);
  } else if (statusId === 'venom') {
    // Venom (Poison) scales with Physical Damage (ATK, or MAG for Shadow-Weaver)
    const stackMult = 1 + Math.max(0, activeStatusCount - 1) * 0.2;
    raw = (10 + lvl * 1.95 + physDotStat * 0.14) * stackMult + Math.min(targetMaxHp * 0.026, hpShareCap);
  }

  if (raw <= 0) return 0;
  const rounded = Math.max(4, Math.round(raw));
  return isTargetHero ? Math.min(Math.round(targetMaxHp * 0.12), rounded) : rounded;
}

export function computeSlowEffectMetrics(
  casterLevel: number,
  potencyMultiplier = 1
): {
  speedPenaltyPct: number;
  turnSkipChance: number;
} {
  const lvl = Math.max(1, casterLevel);
  const basePenalty = Math.min(0.55, 0.3 + Math.floor(lvl / 10) * 0.015);
  const baseSkip = Math.min(0.4, 0.18 + lvl * 0.0012);
  return {
    speedPenaltyPct: Math.min(0.7, basePenalty * potencyMultiplier),
    turnSkipChance: Math.min(0.55, baseSkip * potencyMultiplier),
  };
}

export function getSkillStatusMasteryBonus(heroLevel: number): number {
  return Math.min(0.2, Math.max(0, heroLevel - 1) * 0.001);
}

export interface CrossbowBoltSynergyResult {
  isActive: boolean;
  activeDotCount: number;
  element: ElementType;
  damageMultiplier: number;
  defPiercePct: number;
  wardPiercePct: number;
  critBonus: number;
  resourceRestorePct: number;
  calloutLabel: string;
  colorHex: string;
  synergyTags: string[];
}

export function evaluateCrossbowBoltSynergy(
  enemyStatuses: ActiveStatusEffect[],
  _isRogueProf: boolean
): CrossbowBoltSynergyResult {
  const hasId = (id: StatusEffectId) => enemyStatuses.some((s) => s.id === id && s.turnsLeft > 0);
  const activeDotEntries = enemyStatuses.filter(
    (s) => s.turnsLeft > 0 && STATUS_EFFECT_CATALOG[s.id].isDot
  );
  const activeDotCount = activeDotEntries.length;

  const hasBleed = hasId('bleeding') || hasId('maimed');
  const hasBurn = hasId('burning');
  const hasVenom = hasId('venom');
  const hasCurse = hasId('cursed');
  const hasOiled = hasId('oiled');

  let damageMultiplier = 1.0;
  let defPiercePct = 0;
  let wardPiercePct = 0;
  let critBonus = 0;
  let resourceRestorePct = 0;
  const synergyTags: string[] = [];

  if (activeDotCount > 0) {
    const firstFourDots = Math.min(4, activeDotCount);
    const extraDots = Math.max(0, activeDotCount - 4);
    const dotBonus = firstFourDots * 1.0 + extraDots * 0.25;
    damageMultiplier += dotBonus;
    synergyTags.push(
      `${activeDotCount} DoT${activeDotCount === 1 ? '' : 's'} (+${Math.round(dotBonus * 100)}% Bolt DMG · Explodes All DoTs)`
    );
  }

  if (hasBleed) {
    defPiercePct += 35;
    critBonus += 15;
    synergyTags.push('Bleed (+35% Armor-Pierce & +15% Crit)');
  }
  if (hasBurn) {
    synergyTags.push(`Burn (Fire Bolt${hasOiled ? ' · Oiled' : ''})`);
  }
  if (hasVenom) {
    defPiercePct += 25;
    wardPiercePct += 40;
    synergyTags.push('Venom (+25% Armor-Pierce & +40% Ward-Pierce)');
  }
  if (hasCurse) {
    if (activeDotCount === 0) {
      damageMultiplier += 0.35;
    }
    resourceRestorePct += 10;
    synergyTags.push('Cursed (+10% Resource)');
  }

  let element: ElementType = 'physical';
  let calloutLabel = 'BOLT';
  let colorHex = '#E2E8F0';

  if (activeDotCount >= 2) {
    element = hasBurn ? 'fire' : hasVenom ? 'earth' : hasCurse ? 'curse' : 'physical';
    calloutLabel = 'CATALYST BOLT';
    colorHex = '#F97316';
  } else if (hasBurn) {
    element = 'fire';
    calloutLabel = 'INFERNO BOLT';
    colorHex = '#F97316';
  } else if (hasVenom) {
    element = 'earth';
    calloutLabel = 'VENOM BOLT';
    colorHex = '#22C55E';
  } else if (hasBleed) {
    element = 'physical';
    calloutLabel = 'HEMORRHAGE BOLT';
    colorHex = '#EF4444';
  } else if (hasCurse) {
    element = 'curse';
    calloutLabel = 'HEX BOLT';
    colorHex = '#A78BFA';
  }

  return {
    isActive: activeDotCount > 0 || hasCurse,
    activeDotCount,
    element,
    damageMultiplier,
    defPiercePct: Math.min(85, defPiercePct),
    wardPiercePct: Math.min(85, wardPiercePct),
    critBonus,
    resourceRestorePct,
    calloutLabel,
    colorHex,
    synergyTags,
  };
}

export function rollBasicAttackStatuses(
  archetype: ArchetypeId,
  heroLevel: number,
  isCrit: boolean,
  weaponKind?: 'bow' | 'crossbow'
): StatusEffectId[] {
  const applied: StatusEffectId[] = [];
  const lvlBonus = Math.min(0.2, Math.max(0, heroLevel - 1) * 0.0012);
  const critBonus = isCrit ? 0.16 : 0;

  if (weaponKind === 'bow') {
    if (Math.random() < 0.34 + lvlBonus + critBonus) applied.push('bleeding');
    if (Math.random() < 0.18 + lvlBonus * 0.8 + (isCrit ? 0.12 : 0)) applied.push('slowed');
    return applied;
  }
  if (weaponKind === 'crossbow') {
    if (Math.random() < 0.32 + lvlBonus + critBonus) applied.push('bleeding');
    if (isCrit && Math.random() < 0.25 + lvlBonus) applied.push('venom');
    return applied;
  }

  if (archetype === 'warrior') {
    if (Math.random() < 0.26 + lvlBonus + critBonus) applied.push('bleeding');
    if (Math.random() < 0.1 + lvlBonus * 0.65 + (isCrit ? 0.12 : 0)) applied.push('stunned');
  } else if (archetype === 'mage') {
    if (Math.random() < 0.28 + lvlBonus + critBonus) applied.push('slowed');
    if (isCrit && Math.random() < 0.28 + lvlBonus) applied.push('burning');
  } else if (archetype === 'warden') {
    if (Math.random() < 0.26 + lvlBonus + critBonus) applied.push('bleeding');
    if (Math.random() < 0.22 + lvlBonus * 0.75 + (isCrit ? 0.12 : 0)) applied.push('drenched');
  } else {
    if (Math.random() < 0.32 + lvlBonus + critBonus) applied.push('bleeding');
    if (Math.random() < 0.2 + lvlBonus * 0.8 + (isCrit ? 0.1 : 0)) applied.push('slowed');
  }

  return applied;
}

export const STATUS_MAX_STACKS: Record<StatusEffectId, number> = {
  burning: 5,
  venom: 5,
  bleeding: 5,
  maimed: 5,
  slowed: 3,
  drenched: 3,
  oiled: 3,
  cursed: 3,
  armor_break: 3,
  shielded: 3,
  stunned: 1,
  suspended: 1,
  blind: 1,
};

export function upsertActiveStatus(
  list: ActiveStatusEffect[],
  id: StatusEffectId,
  potencyLevel: number,
  durationOverride?: number,
  options?: { maxStacksOverride?: number; isBloodMageBleed?: boolean; stacksToAdd?: number }
): ActiveStatusEffect[] {
  const duration = durationOverride ?? STATUS_EFFECT_CATALOG[id].defaultDuration;
  const maxStacks = options?.maxStacksOverride ?? STATUS_MAX_STACKS[id] ?? 1;
  const addCount = Math.max(1, options?.stacksToAdd ?? 1);
  const idx = list.findIndex((s) => s.id === id);
  if (idx === -1) {
    return [
      ...list,
      {
        id,
        turnsLeft: duration,
        potencyLevel,
        stacks: Math.min(maxStacks, addCount),
        ...(options?.isBloodMageBleed ? { isBloodMageBleed: true } : {}),
      },
    ];
  }
  const next = [...list];
  const prevStacks = Math.max(1, next[idx].stacks ?? 1);
  next[idx] = {
    ...next[idx],
    id,
    turnsLeft: Math.max(next[idx].turnsLeft, duration),
    potencyLevel: Math.max(next[idx].potencyLevel, potencyLevel),
    stacks: Math.min(maxStacks, prevStacks + addCount),
    ...(options?.isBloodMageBleed || next[idx].isBloodMageBleed ? { isBloodMageBleed: true } : {}),
  };
  return next;
}

export function decrementActiveStatuses(
  list: ActiveStatusEffect[],
  excludeIds: StatusEffectId[] = []
): { next: ActiveStatusEffect[]; expired: StatusEffectId[] } {
  const next: ActiveStatusEffect[] = [];
  const expired: StatusEffectId[] = [];
  for (const item of list) {
    if (excludeIds.includes(item.id)) {
      next.push(item);
      continue;
    }
    const nextLedgerTicks =
      Array.isArray(item.ledgerConvertedTicks) && item.ledgerConvertedTicks.length > 1
        ? item.ledgerConvertedTicks.slice(1)
        : undefined;
    const remaining = item.turnsLeft - 1;
    if (remaining > 0 || (nextLedgerTicks && nextLedgerTicks.length > 0)) {
      next.push({
        ...item,
        turnsLeft: Math.max(remaining, nextLedgerTicks?.length ?? 0),
        ledgerConvertedTicks: nextLedgerTicks,
      });
    } else {
      expired.push(item.id);
    }
  }
  return { next, expired };
}

// =============================================================================
// REGIONAL WEATHER SYSTEM (BIOME-INITIALIZED AMBIENT COMBAT MODIFIERS)
// =============================================================================

export type CombatWeatherId =
  | 'sandstorm'
  | 'rain'
  | 'thunderstorm'
  | 'blizzard'
  | 'heatwave'
  | 'mist'
  | 'blood_eclipse'
  | 'astral_tempest'
  | 'solar_zenith';

export interface WeatherDefinition {
  id: CombatWeatherId;
  name: string;
  shortTag: string;
  description: string;
  effectSummary: string;
  isRareEventWeather?: boolean;
  nightOnly?: boolean;
  accuracyPenaltyPct: number;
  speedMultiplier: number;
  dodgeBonusPct: number;
  critStormBonusPct: number;
  burnDotMultiplier: number;
  drenchedAmbientChance: number;
  elementMultipliers: Partial<Record<ElementType, number>>;
  accentHex: string;
  badgeClass: string;
}

export const WEATHER_CATALOG: Record<CombatWeatherId, WeatherDefinition> = {
  sandstorm: {
    id: 'sandstorm',
    name: 'Sandstorm',
    shortTag: 'SANDSTORM',
    description: 'Blinding desert grit sweeps across the arena, obscuring strikes while stoking arid flames.',
    effectSummary: '-18% Accuracy · +12% Fire & Earth DMG',
    accuracyPenaltyPct: 0.18,
    speedMultiplier: 1.0,
    dodgeBonusPct: 0.04,
    critStormBonusPct: 0,
    burnDotMultiplier: 1.1,
    drenchedAmbientChance: 0,
    elementMultipliers: {
      fire: 1.12,
      earth: 1.12,
      wind: 1.15,
      water: 0.9,
    },
    accentHex: '#D97706',
    badgeClass: 'bg-[#D97706]/15 border-[#D97706]/45 text-[#FCD34D]',
  },
  rain: {
    id: 'rain',
    name: 'Torrential Rain',
    shortTag: 'RAIN',
    description: 'Heavy regional downpour conducts electrical surges and dampens open flames across shorelines and valleys.',
    effectSummary: '+25% Electrical (Storm) DMG · +15% Water DMG · -15% Fire DMG · 22% Drench',
    accuracyPenaltyPct: 0.04,
    speedMultiplier: 1.0,
    dodgeBonusPct: 0,
    critStormBonusPct: 6,
    burnDotMultiplier: 0.85,
    drenchedAmbientChance: 0.22,
    elementMultipliers: {
      storm: 1.25,
      water: 1.15,
      wind: 1.08,
      fire: 0.85,
    },
    accentHex: '#38BDF8',
    badgeClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/45 text-[#7DD3FC]',
  },
  thunderstorm: {
    id: 'thunderstorm',
    name: 'Coastal Squall',
    shortTag: 'SQUALL',
    description: 'Crackling maritime storm-squalls supercharge lightning arts while gale-shear hampers distant aim.',
    effectSummary: '+30% Storm DMG · +20% Wind DMG · +10% Storm/Astral Crit · -10% Accuracy',
    accuracyPenaltyPct: 0.1,
    speedMultiplier: 1.0,
    dodgeBonusPct: 0,
    critStormBonusPct: 10,
    burnDotMultiplier: 0.9,
    drenchedAmbientChance: 0.28,
    elementMultipliers: {
      storm: 1.3,
      wind: 1.2,
      water: 1.12,
      fire: 0.88,
    },
    accentHex: '#60A5FA',
    badgeClass: 'bg-[#60A5FA]/15 border-[#60A5FA]/45 text-[#BFDBFE]',
  },
  blizzard: {
    id: 'blizzard',
    name: 'Alpine Snowstorm',
    shortTag: 'BLIZZARD',
    description: 'Driving snowstorms across alpine peaks and tundra chill turn initiative, obscure sightlines, and amplify frost-water surges.',
    effectSummary: '-15% Speed · -12% Accuracy · +15% Water & Wind DMG',
    accuracyPenaltyPct: 0.12,
    speedMultiplier: 0.85,
    dodgeBonusPct: 0.03,
    critStormBonusPct: 0,
    burnDotMultiplier: 0.85,
    drenchedAmbientChance: 0,
    elementMultipliers: {
      water: 1.15,
      wind: 1.15,
      fire: 0.9,
    },
    accentHex: '#7DD3FC',
    badgeClass: 'bg-[#7DD3FC]/15 border-[#7DD3FC]/45 text-[#E0F2FE]',
  },
  heatwave: {
    id: 'heatwave',
    name: 'Arid Heat Haze',
    shortTag: 'HEAT HAZE',
    description: 'Shimmering desert heat haze intensifies solar-astral strikes, flame potency, and Burning DoT attrition.',
    effectSummary: '+22% Fire & Astral DMG · +20% Burn DoT · -15% Water DMG',
    accuracyPenaltyPct: 0.05,
    speedMultiplier: 1.0,
    dodgeBonusPct: 0,
    critStormBonusPct: 0,
    burnDotMultiplier: 1.2,
    drenchedAmbientChance: 0,
    elementMultipliers: {
      fire: 1.22,
      astral: 1.22,
      water: 0.85,
    },
    accentHex: '#F59E0B',
    badgeClass: 'bg-[#F59E0B]/15 border-[#F59E0B]/45 text-[#FDE68A]',
  },
  mist: {
    id: 'mist',
    name: 'Dense Blight-Mist',
    shortTag: 'MIST',
    description: 'Drifting banks of cold moorland and sea mist shroud silhouettes, aiding evasion while empowering Curse, Wind, and Water rites.',
    effectSummary: '-14% Accuracy · +7% Dodge · +16% Curse/Water/Wind DMG · 16% Drench',
    accuracyPenaltyPct: 0.14,
    speedMultiplier: 0.96,
    dodgeBonusPct: 0.07,
    critStormBonusPct: 0,
    burnDotMultiplier: 0.88,
    drenchedAmbientChance: 0.16,
    elementMultipliers: {
      curse: 1.16,
      blood: 1.15,
      water: 1.16,
      wind: 1.16,
      fire: 0.88,
    },
    accentHex: '#94A3B8',
    badgeClass: 'bg-[#94A3B8]/15 border-[#94A3B8]/45 text-[#E2E8F0]',
  },
  blood_eclipse: {
    id: 'blood_eclipse',
    name: 'Crimson Eclipse',
    shortTag: 'ECLIPSE',
    description: 'RARE WORLD EVENT: A scarlet lunar corona awakens ancient Blood & Shadow sovereigns at regional shrines during the night.',
    effectSummary: 'WORLD EVENT · +25% Blood & Curse DMG · +15% Fire DMG · -10% Accuracy',
    isRareEventWeather: true,
    nightOnly: true,
    accuracyPenaltyPct: 0.1,
    speedMultiplier: 1.04,
    dodgeBonusPct: 0.04,
    critStormBonusPct: 8,
    burnDotMultiplier: 1.1,
    drenchedAmbientChance: 0,
    elementMultipliers: {
      blood: 1.25,
      curse: 1.25,
      fire: 1.15,
    },
    accentHex: '#F43F5E',
    badgeClass: 'bg-[#F43F5E]/20 border-[#FB7185]/60 text-[#FFE4E6]',
  },
  astral_tempest: {
    id: 'astral_tempest',
    name: 'Astral Tempest',
    shortTag: 'ASTRAL',
    description: 'RARE WORLD EVENT: Star-charged cyclone winds tear open celestial rifts, summoning sky-titans.',
    effectSummary: 'WORLD EVENT · +25% Astral & Wind DMG · +18% Storm DMG · +12% Crit',
    isRareEventWeather: true,
    accuracyPenaltyPct: 0.12,
    speedMultiplier: 1.08,
    dodgeBonusPct: 0.08,
    critStormBonusPct: 12,
    burnDotMultiplier: 0.95,
    drenchedAmbientChance: 0.12,
    elementMultipliers: {
      astral: 1.25,
      wind: 1.25,
      storm: 1.18,
    },
    accentHex: '#A855F7',
    badgeClass: 'bg-[#A855F7]/20 border-[#C084FC]/60 text-[#F3E8FF]',
  },
  solar_zenith: {
    id: 'solar_zenith',
    name: 'Solar Zenith',
    shortTag: 'ZENITH',
    description: 'RARE WORLD EVENT: Blazing zenith radiance ignites ancient desert monoliths, stirring Sun-Titans.',
    effectSummary: 'WORLD EVENT · +28% Fire & Earth DMG · +25% Burn DoT · +12% Astral DMG',
    isRareEventWeather: true,
    accuracyPenaltyPct: 0.04,
    speedMultiplier: 1.02,
    dodgeBonusPct: 0,
    critStormBonusPct: 6,
    burnDotMultiplier: 1.25,
    drenchedAmbientChance: 0,
    elementMultipliers: {
      fire: 1.28,
      earth: 1.28,
      astral: 1.12,
      water: 0.8,
    },
    accentHex: '#FBBF24',
    badgeClass: 'bg-[#FBBF24]/20 border-[#FDE047]/65 text-[#FEF9C3]',
  },
};

export const BIOME_WEATHER_POOLS: Record<BiomeId, CombatWeatherId[]> = {
  uk: ['mist', 'rain', 'thunderstorm', 'mist'],
  scandinavia: ['blizzard', 'blizzard', 'mist', 'thunderstorm'],
  europe: ['mist', 'rain', 'thunderstorm', 'blizzard'],
  southern_europe: ['heatwave', 'rain', 'thunderstorm', 'mist'],
  eastern_europe: ['mist', 'blizzard', 'thunderstorm', 'blizzard'],
  greenland: ['blizzard', 'blizzard', 'mist'],
  north_america: ['thunderstorm', 'rain', 'mist', 'blizzard'],
  south_america: ['rain', 'thunderstorm', 'mist', 'heatwave'],
  mediterranean: ['heatwave', 'sandstorm', 'thunderstorm'],
  africa: ['heatwave', 'sandstorm', 'heatwave', 'thunderstorm'],
  asia: ['rain', 'thunderstorm', 'mist', 'heatwave'],
  japan: ['mist', 'rain', 'thunderstorm', 'blizzard'],
  australia: ['heatwave', 'sandstorm', 'heatwave', 'sandstorm'],
  iceland: ['mist', 'blizzard', 'mist'],
  ancient_greece: ['thunderstorm', 'heatwave', 'mist', 'rain'],
};

const BIOME_RARE_WEATHER_MAP: Record<BiomeId, CombatWeatherId> = {
  uk: 'blood_eclipse',
  europe: 'blood_eclipse',
  southern_europe: 'solar_zenith',
  eastern_europe: 'blood_eclipse',
  japan: 'blood_eclipse',
  scandinavia: 'astral_tempest',
  greenland: 'astral_tempest',
  iceland: 'astral_tempest',
  north_america: 'astral_tempest',
  asia: 'astral_tempest',
  mediterranean: 'solar_zenith',
  africa: 'solar_zenith',
  south_america: 'solar_zenith',
  australia: 'solar_zenith',
  ancient_greece: 'astral_tempest',
};

export function rollWeatherForBiome(
  biome: BiomeId,
  rng: () => number = Math.random
): WeatherDefinition {
  const pool = BIOME_WEATHER_POOLS[biome] ?? ['rain'];
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return WEATHER_CATALOG[pool[idx]];
}

/**
 * Rolls dynamic time-varying regional weather tailored to the active biome AND local micro-terrain,
 * including a ~14% chance for a rare celestial World Event weather phenomenon.
 */
export function rollDynamicRegionalWeather(
  biome: BiomeId,
  options?: {
    isCoastal?: boolean;
    isHighland?: boolean;
    previousWeatherId?: CombatWeatherId;
    timeOfDay?: 'day' | 'night';
    rng?: () => number;
  }
): WeatherDefinition {
  const rng = options?.rng ?? Math.random;
  const activeTimeOfDay = options?.timeOfDay ?? 'day';

  // Rare / Night-only weather event rolls (nightOnly events never roll during day)
  if (activeTimeOfDay === 'night') {
    const rareCandidate = BIOME_RARE_WEATHER_MAP[biome];
    if (
      (rareCandidate === 'blood_eclipse' || rareCandidate === 'astral_tempest') &&
      options?.previousWeatherId !== rareCandidate &&
      rng() < 0.14
    ) {
      return WEATHER_CATALOG[rareCandidate];
    }
  } else {
    const rareCandidate = BIOME_RARE_WEATHER_MAP[biome];
    const rareCandidateDef = rareCandidate ? WEATHER_CATALOG[rareCandidate] : undefined;
    if (
      rareCandidate &&
      rareCandidateDef &&
      !rareCandidateDef.nightOnly &&
      options?.previousWeatherId !== rareCandidate &&
      rng() < 0.14
    ) {
      return rareCandidateDef;
    }
  }

  const basePool = BIOME_WEATHER_POOLS[biome] ?? ['rain', 'mist'];
  let weightedPool: CombatWeatherId[] = [...basePool];

  const isAridBiome = biome === 'africa' || biome === 'australia' || biome === 'mediterranean';
  const isPolarOrAlpineBiome = biome === 'greenland' || biome === 'scandinavia' || biome === 'eastern_europe';
  const isMoorBiome = biome === 'uk' || biome === 'europe' || biome === 'japan' || biome === 'eastern_europe';

  if (options?.isHighland || isPolarOrAlpineBiome) {
    weightedPool.push('blizzard', 'blizzard');
    if (!isAridBiome) weightedPool.push('mist');
  } else if (options?.isCoastal) {
    if (isPolarOrAlpineBiome) {
      weightedPool.push('blizzard', 'thunderstorm', 'mist');
    } else if (isAridBiome) {
      weightedPool.push('thunderstorm', 'heatwave', 'rain');
    } else {
      weightedPool.push('rain', 'thunderstorm', 'thunderstorm', 'mist');
    }
  } else if (isMoorBiome) {
    weightedPool.push('mist', 'mist', 'rain');
  } else if (isAridBiome) {
    weightedPool.push('heatwave', 'sandstorm', 'heatwave');
  }

  // Prefer transitioning to a fresh weather phase when multiple conditions exist in the pool
  const distinct = weightedPool.filter((id) => id !== options?.previousWeatherId);
  const pickSource = distinct.length > 0 && rng() < 0.78 ? distinct : weightedPool;
  const pickedId = pickSource[Math.floor(rng() * pickSource.length)] ?? basePool[0];
  return WEATHER_CATALOG[pickedId];
}

export function applyWeatherElementMultiplier(
  damage: number,
  element: ElementType,
  weather: WeatherDefinition
): number {
  const normalizedElement = normalizeElementKey(element);
  const mult = weather.elementMultipliers[normalizedElement] ?? 1.0;
  return Math.max(1, Math.round(damage * mult));
}

export function rollWeatherAccuracyHit(
  weather: WeatherDefinition,
  targetIsStunned: boolean,
  isGuaranteed = false,
  rng: () => number = Math.random
): boolean {
  if (isGuaranteed || targetIsStunned || weather.accuracyPenaltyPct <= 0) return true;
  return rng() >= weather.accuracyPenaltyPct;
}

// =============================================================================
// STAT MODIFIERS SYSTEM (PERMANENT & TEMPORARY BUFF / DEBUFF ENGINE)
// =============================================================================

export type StatModifierCatalogCategory =
  | 'perm_buff'
  | 'temp_buff'
  | 'perm_debuff'
  | 'temp_debuff';

export interface ActiveStatModifier {
  id: string;
  label: string;
  shortLabel: string;
  stat: CombatStatKey | 'all';
  direction: 'up' | 'down';
  durationType: ModifierDurationType;
  pct: number;
  turnsLeft: number; // ignored when durationType === 'permanent'
}

export interface StatModifierCatalogEntry {
  id: string;
  category: StatModifierCatalogCategory;
  title: string;
  shortBadge: string;
  stat: CombatStatKey | 'all';
  direction: 'up' | 'down';
  durationType: ModifierDurationType;
  typicalRange: string;
  stackingRule: string;
  cleanseRule: string;
  description: string;
  colorHex: string;
  badgeClass: string;
}

const STAT_SHORT_LABELS: Record<CombatStatKey | 'all', string> = {
  atk: 'ATK',
  mag: 'MAG',
  def: 'DEF',
  spd: 'SPD',
  crit: 'CRIT',
  all: 'ALL',
};

const STAT_FULL_LABELS: Record<CombatStatKey | 'all', string> = {
  atk: 'Attack Power',
  mag: 'Magic Power',
  def: 'Armor Defense',
  spd: 'Combat Speed',
  crit: 'Critical Chance',
  all: 'All Combat Stats',
};

function makeStatModifierEntry(
  stat: CombatStatKey | 'all',
  direction: 'up' | 'down',
  durationType: ModifierDurationType
): StatModifierCatalogEntry {
  const isUp = direction === 'up';
  const isPerm = durationType === 'permanent';
  const id = `${isPerm ? 'perm' : 'temp'}_${stat}_${isUp ? 'up' : 'down'}`;
  const shortStat = STAT_SHORT_LABELS[stat];
  const fullStat = STAT_FULL_LABELS[stat];
  const category: StatModifierCatalogCategory = isPerm
    ? isUp
      ? 'perm_buff'
      : 'perm_debuff'
    : isUp
    ? 'temp_buff'
    : 'temp_debuff';

  const durationPrefix = isPerm ? 'Permanent' : 'Temporary';
  const polarityWord = isUp ? 'Surge' : stat === 'all' ? 'Entropy' : 'Weaken';
  const title = `${durationPrefix} ${fullStat} ${polarityWord}`;
  const shortBadge = `${shortStat} ${isUp ? '▲' : '▼'}`;

  const typicalRange =
    stat === 'crit'
      ? isUp
        ? '1 Up (+15%) · 2 Up (+30%) · 3 Up (+50%)'
        : '1 Down (-10%) · 2 Down (-20%) · 3 Down (-35%)'
      : isUp
      ? '1 Up (+15% / ×1.15) · 2 Up (+30% / ×1.30) · 3 Up (+50% / ×1.50)'
      : '1 Down (-10% / ×1.10 taken) · 2 Down (-20% / ×1.20 taken) · 3 Down (-35% / ×1.35 taken)';

  const stackingRule = isPerm
    ? `Persists for the entire battle (∞). Multiplies cleanly with ${isUp ? 'Temporary Buffs (1/2/3 Up)' : 'Temporary Debuffs (1/2/3 Down)'} in the Damage Order of Operations; recasting upgrades tier.`
    : `Lasts 3 turns (ticks down at turn end). Multiplies cleanly with ${isUp ? 'Permanent Buffs (1/2/3 Up)' : 'Permanent Debuffs (1/2/3 Down)'} in the Damage Order of Operations; recasting refreshes duration.`;

  const cleanseRule = isUp
    ? isPerm
      ? 'Remains active until victory or defeat; unaffected by Reed-Honey Draught.'
      : 'Expires naturally after its turn counter reaches 0.'
    : isPerm
    ? 'Never expires on enemy targets for the entire battle; Reed-Honey Draught cleanses Hero debuffs.'
    : 'Expires naturally after its turn counter reaches 0, or cleansed on the Hero by Reed-Honey Draught.';

  const statMechanics =
    stat === 'atk'
      ? isUp
        ? 'Multiplies physical attack and Warrior/Rogue/Monk/Sword-Dancer martial output (1 Up ×1.15, 2 Up ×1.30, 3 Up ×1.50).'
        : 'Reduces physical attack and martial strike output (1 Down -10%, 2 Down -20%, 3 Down -35%).'
      : stat === 'mag'
      ? isUp
        ? 'Multiplies spell damage and elemental/astral magic output (1 Up ×1.15, 2 Up ×1.30, 3 Up ×1.50).'
        : 'Reduces spell damage and elemental magic output (1 Down -10%, 2 Down -20%, 3 Down -35%).'
      : stat === 'def'
      ? isUp
        ? 'Increases Defense (DEF) for Physical, Bleed, and Poison mitigation (total mitigation capped at 65%; Ward absorbs up to 100%).'
        : 'Amplifies damage taken by the debuffed target multiplicatively (1 Down ×1.10, 2 Down ×1.20, 3 Down ×1.35) and weakens DEF.'
      : stat === 'spd'
      ? isUp
        ? 'Accelerates Turn Initiative order, letting the buffed unit act sooner and more frequently.'
        : 'Delays Turn Initiative order in the timeline queue, granting the opposing side extra turns.'
      : stat === 'crit'
      ? isUp
        ? 'Adds normalized tier bonus to Critical Hit chance (+15% / +30% / +50% Crit).'
        : 'Suppresses Critical Hit chance (-10% / -20% / -35% Crit), blunting burst spikes.'
      : isUp
      ? 'Simultaneously empowers ATK, MAG, DEF, SPD (1/2/3 Up: ×1.15 / ×1.30 / ×1.50) and CRIT across the battlefield.'
      : 'Simultaneously weakens ATK, MAG, DEF, SPD and amplifies damage taken (1/2/3 Down: ×1.10 / ×1.20 / ×1.35).';

  const description = `${statMechanics} ${isPerm ? 'Locks in permanently (∞) for the rest of the encounter.' : 'Provides a high-potency 3-turn spike.'}`;

  const colorHex = isUp
    ? isPerm
      ? '#F59E0B'
      : '#38BDF8'
    : isPerm
    ? '#C084FC'
    : '#FB7185';

  const badgeClass = isUp
    ? isPerm
      ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FDE68A]'
      : 'bg-[#38BDF8]/15 border-[#38BDF8]/45 text-[#BAE6FD]'
    : isPerm
    ? 'bg-[#C084FC]/15 border-[#C084FC]/50 text-[#E9D5FF]'
    : 'bg-[#FB7185]/15 border-[#FB7185]/45 text-[#FECDD3]';

  return {
    id,
    category,
    title,
    shortBadge,
    stat,
    direction,
    durationType,
    typicalRange,
    stackingRule,
    cleanseRule,
    description,
    colorHex,
    badgeClass,
  };
}

// =====================================================================
// AUTHORITATIVE DAMAGE & MITIGATION HIERARCHY CONSTANTS & TIER TABLES
// =====================================================================

export type ModifierTierLevel = 1 | 2 | 3;

export interface ModifierTierDefinition {
  tier: ModifierTierLevel;
  pct: number;
  multiplier: number;
  label: string;
}

/** Default player proficiency multiplier: +25% (×1.25) before weapon/lineage/mastery proficiency bonuses. */
export const DEFAULT_PLAYER_PROFICIENCY_PCT = 25;

/** Hard ceiling for combined Defense / Resistance / Passive / Guard damage mitigation (65%). */
export const MAX_DAMAGE_MITIGATION_PCT = 65;

/** Ward skills bypass the 65% mitigation cap and can absorb up to 100% of incoming damage depending on the skill. */
export const MAX_WARD_SKILL_ABSORB_PCT = 100;

/** Canonical Player Buff Tiers (Step 4 of Outgoing Damage Pipeline). */
export const BUFF_TIER_TABLE: Record<ModifierTierLevel, ModifierTierDefinition> = {
  1: { tier: 1, pct: 15, multiplier: 1.15, label: '1 Up' },
  2: { tier: 2, pct: 30, multiplier: 1.3, label: '2 Up' },
  3: { tier: 3, pct: 50, multiplier: 1.5, label: '3 Up' },
};

/** Canonical Target Debuff Tiers (Step 5 of Outgoing Damage Pipeline). */
export const DEBUFF_TIER_TABLE: Record<ModifierTierLevel, ModifierTierDefinition> = {
  1: { tier: 1, pct: 10, multiplier: 1.1, label: '1 Down' },
  2: { tier: 2, pct: 20, multiplier: 1.2, label: '2 Down' },
  3: { tier: 3, pct: 35, multiplier: 1.35, label: '3 Down' },
};

export function getBuffTierFromPct(rawPct: number): ModifierTierDefinition {
  const abs = Math.abs(Math.round(rawPct));
  if (abs >= 36) return BUFF_TIER_TABLE[3];
  if (abs >= 23) return BUFF_TIER_TABLE[2];
  return BUFF_TIER_TABLE[1];
}

export function getDebuffTierFromPct(rawPct: number): ModifierTierDefinition {
  const abs = Math.abs(Math.round(rawPct));
  if (abs >= 30) return DEBUFF_TIER_TABLE[3];
  if (abs >= 19) return DEBUFF_TIER_TABLE[2];
  return DEBUFF_TIER_TABLE[1];
}

export function normalizeStatModifierPct(
  direction: 'up' | 'down',
  rawPct: number,
  options?: { preserveSmallUtilityPct?: boolean }
): number {
  const abs = Math.abs(Math.round(rawPct));
  if (abs <= 0) return 0;
  if (options?.preserveSmallUtilityPct && abs <= 8) return abs;
  return direction === 'up' ? getBuffTierFromPct(abs).pct : getDebuffTierFromPct(abs).pct;
}

export function getModifierTierDefinition(
  direction: 'up' | 'down',
  rawPct: number
): ModifierTierDefinition {
  return direction === 'up' ? getBuffTierFromPct(rawPct) : getDebuffTierFromPct(rawPct);
}

const STAT_KEYS_WITH_ALL: (CombatStatKey | 'all')[] = ['atk', 'mag', 'def', 'spd', 'crit', 'all'];
const DIRECTIONS: ('up' | 'down')[] = ['up', 'down'];
const DURATION_TYPES: ModifierDurationType[] = ['temp', 'permanent'];

export const STAT_MODIFIER_CATALOG: Record<string, StatModifierCatalogEntry> = Object.fromEntries(
  DURATION_TYPES.flatMap((dur) =>
    DIRECTIONS.flatMap((dir) =>
      STAT_KEYS_WITH_ALL.map((stat) => {
        const entry = makeStatModifierEntry(stat, dir, dur);
        return [entry.id, entry];
      })
    )
  )
);

export function upsertStatModifier(
  list: ActiveStatModifier[],
  spec: StatModifierSpec
): ActiveStatModifier[] {
  const normalizedPct = normalizeStatModifierPct(spec.direction, spec.pct);
  const catalogEntry = STAT_MODIFIER_CATALOG[spec.id];
  const shortLabel = STAT_SHORT_LABELS[spec.stat];
  const label = catalogEntry?.title ?? `${spec.durationType === 'permanent' ? 'Perm' : 'Temp'} ${shortLabel} ${spec.direction === 'up' ? 'Up' : 'Down'}`;
  const turns = spec.durationType === 'permanent' ? 999 : spec.turns ?? 3;
  const idx = list.findIndex((m) => m.id === spec.id);

  if (idx === -1) {
    return [
      ...list,
      {
        id: spec.id,
        label,
        shortLabel,
        stat: spec.stat,
        direction: spec.direction,
        durationType: spec.durationType,
        pct: normalizedPct,
        turnsLeft: turns,
      },
    ];
  }

  const next = [...list];
  const existing = next[idx];
  next[idx] = {
    ...existing,
    pct: Math.max(normalizeStatModifierPct(existing.direction, existing.pct), normalizedPct),
    turnsLeft: spec.durationType === 'permanent' ? 999 : Math.max(existing.turnsLeft, turns),
  };
  return next;
}

export function decrementTempStatModifiers(list: ActiveStatModifier[]): {
  next: ActiveStatModifier[];
  expired: ActiveStatModifier[];
} {
  const next: ActiveStatModifier[] = [];
  const expired: ActiveStatModifier[] = [];

  for (const mod of list) {
    if (mod.durationType === 'permanent') {
      next.push(mod);
      continue;
    }
    const remaining = mod.turnsLeft - 1;
    if (remaining > 0) {
      next.push({ ...mod, turnsLeft: remaining });
    } else {
      expired.push(mod);
    }
  }

  return { next, expired };
}

export interface ModifiedCombatStats {
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  res: number;
  deltasPct: Record<CombatStatKey, number>;
}

export function computeModifiedCombatStats(
  base: { atk: number; mag: number; def: number; spd: number; crit: number; res?: number },
  mods: ActiveStatModifier[]
): ModifiedCombatStats {
  const mults: Record<Exclude<CombatStatKey, 'crit'>, number> = {
    atk: 1,
    mag: 1,
    def: 1,
    spd: 1,
  };
  let critDelta = 0;

  const applyToKey = (
    key: Exclude<CombatStatKey, 'crit'>,
    direction: 'up' | 'down',
    pct: number
  ) => {
    const factor = direction === 'up' ? 1 + pct / 100 : Math.max(0.5, 1 - pct / 100);
    mults[key] *= factor;
  };

  for (const mod of mods) {
    const isSmallUtility = mod.id.startsWith('secret_') || mod.id.startsWith('summon_aura_');
    const normPct = normalizeStatModifierPct(mod.direction, mod.pct, {
      preserveSmallUtilityPct: isSmallUtility,
    });
    const signedCrit = mod.direction === 'up' ? normPct : -normPct;
    if (mod.stat === 'all') {
      applyToKey('atk', mod.direction, normPct);
      applyToKey('mag', mod.direction, normPct);
      applyToKey('def', mod.direction, normPct);
      applyToKey('spd', mod.direction, normPct);
      critDelta += Math.round(signedCrit * 0.5);
    } else if (mod.stat === 'crit') {
      critDelta += signedCrit;
    } else {
      applyToKey(mod.stat, mod.direction, normPct);
    }
  }

  const deltasPct: Record<CombatStatKey, number> = {
    atk: Math.round((mults.atk - 1) * 100),
    mag: Math.round((mults.mag - 1) * 100),
    def: Math.round((mults.def - 1) * 100),
    spd: Math.round((mults.spd - 1) * 100),
    crit: critDelta,
  };

  const scaleStat = (value: number, mult: number, floorVal = 1) =>
    Math.max(floorVal, Math.round(value * Math.max(0.35, mult)));

  return {
    atk: scaleStat(base.atk, mults.atk, 4),
    mag: scaleStat(base.mag, mults.mag, 4),
    def: scaleStat(base.def, mults.def, 2),
    spd: scaleStat(base.spd, mults.spd, 6),
    crit: Math.max(2, Math.min(95, Math.round(base.crit + critDelta))),
    res: Math.max(0, Math.min(MAX_DAMAGE_MITIGATION_PCT, Math.round(base.res ?? 0))),
    deltasPct,
  };
}

export function formatStatModifierBadgeText(spec: StatModifierSpec): string {
  const statLabel = STAT_SHORT_LABELS[spec.stat];
  const tierDef = getModifierTierDefinition(spec.direction, spec.pct);
  const arrow = spec.direction === 'up' ? '▲' : '▼';
  const sign = spec.direction === 'up' ? '+' : '-';
  const dur = spec.durationType === 'permanent' ? '∞' : `${spec.turns ?? 3}T`;
  return `${arrow} ${statLabel} ${tierDef.label} (${sign}${tierDef.pct}%) · ${dur}`;
}

// =====================================================================
// AUTHORITATIVE OUTGOING DAMAGE PIPELINE (6-STEP ORDER OF OPERATIONS)
// =====================================================================

export interface ResolvedModifierMultiplier {
  multiplier: number;
  activeLabels: string[];
  summaryText: string;
}

/**
 * Step 4: Multiplicative Player Buffs (1 Up ×1.15, 2 Up ×1.30, 3 Up ×1.50).
 * Also reflects any offensive debuffs on the player cleanly (1/2/3 Down: -10% / -20% / -35%).
 */
export function resolvePlayerBuffMultiplier(
  heroMods: ActiveStatModifier[],
  offensiveStatKey: 'atk' | 'mag'
): ResolvedModifierMultiplier {
  let multiplier = 1;
  const activeLabels: string[] = [];

  for (const mod of heroMods) {
    if (mod.stat !== offensiveStatKey && mod.stat !== 'all') continue;
    const isSmallUtility = mod.id.startsWith('secret_') || mod.id.startsWith('summon_aura_');
    if (mod.direction === 'up') {
      if (isSmallUtility && mod.pct <= 8) {
        const f = 1 + mod.pct / 100;
        multiplier *= f;
        activeLabels.push(`+${mod.pct}%`);
      } else {
        const tier = getBuffTierFromPct(mod.pct);
        multiplier *= tier.multiplier;
        activeLabels.push(`${tier.label} (×${tier.multiplier.toFixed(2)})`);
      }
    } else {
      const tier = getDebuffTierFromPct(mod.pct);
      const downFactor = Math.max(0.5, 1 - tier.pct / 100);
      multiplier *= downFactor;
      activeLabels.push(`${tier.label} (-${tier.pct}%)`);
    }
  }

  return {
    multiplier: Math.max(0.35, multiplier),
    activeLabels,
    summaryText:
      activeLabels.length > 0
        ? `${activeLabels.join(' × ')} = ×${multiplier.toFixed(2)}`
        : '×1.00',
  };
}

/**
 * Step 5: Multiplicative Target Debuffs (1 Down ×1.10, 2 Down ×1.20, 3 Down ×1.35).
 */
export function resolveTargetDebuffMultiplier(
  enemyMods: ActiveStatModifier[],
  options?: {
    hasDefShred?: boolean;
    hasArmorBreak?: boolean;
  }
): ResolvedModifierMultiplier {
  let multiplier = 1;
  const activeLabels: string[] = [];
  let hasDefDownMod = false;

  for (const mod of enemyMods) {
    if (mod.direction !== 'down') continue;
    if (mod.stat !== 'def' && mod.stat !== 'all') continue;
    hasDefDownMod = true;
    const tier = getDebuffTierFromPct(mod.pct);
    multiplier *= tier.multiplier;
    activeLabels.push(`${tier.label} (×${tier.multiplier.toFixed(2)})`);
  }

  // Normalize standalone Armor Break / DEF Shred into canonical Debuff Tiers without double-stacking
  if (options?.hasArmorBreak && !hasDefDownMod) {
    const tier = DEBUFF_TIER_TABLE[2]; // 2 Down (+20% damage taken)
    multiplier *= tier.multiplier;
    activeLabels.push(`Armor Break ${tier.label} (×${tier.multiplier.toFixed(2)})`);
  } else if (options?.hasDefShred && !hasDefDownMod) {
    const tier = DEBUFF_TIER_TABLE[1]; // 1 Down (+10% damage taken)
    multiplier *= tier.multiplier;
    activeLabels.push(`DEF Shred ${tier.label} (×${tier.multiplier.toFixed(2)})`);
  }

  return {
    multiplier,
    activeLabels,
    summaryText:
      activeLabels.length > 0
        ? `${activeLabels.join(' × ')} = ×${multiplier.toFixed(2)}`
        : '×1.00',
  };
}

export interface AuthoritativeOutgoingDamageInput {
  /** Step 1: Unbuffed character base scaling stat (ATK or MAG). */
  baseStat: number;
  /** Step 2a: Flat stat bonus from weapons, gear, affixes, runes, pets, lineages, shrines. */
  flatStatBonus: number;
  /** Scaling multiplier for the basic strike or skill (e.g. 1.15 basic strike, skill.powerMultiplier). */
  skillPowerMultiplier: number;
  /** Step 2b: Extra flat skill damage (HP/Ward scaling, detonation flat values, etc.). */
  skillFlatDamage?: number;
  /** Step 3: Additional weapon/lineage/mastery proficiency % added onto DEFAULT_PLAYER_PROFICIENCY_PCT (25%). */
  bonusProficiencyPct?: number;
  /** Step 4: Active player modifiers and which offensive stat ('atk' | 'mag') this action scales with. */
  heroMods: ActiveStatModifier[];
  offensiveStatKey: 'atk' | 'mag';
  /** Step 5: Active enemy modifiers & shred/armor_break flags. */
  enemyMods: ActiveStatModifier[];
  enemyHasDefShred?: boolean;
  enemyHasArmorBreak?: boolean;
  /** Enemy base DEF deduction applied cleanly before Step 6 final multipliers (0 for True Damage). */
  enemyDefDeduction?: number;
  /** Step 6: Debuff statuses, conditional passives, gear/ascension additive pool %, plus cap. */
  statusAndConditionalBonusPct?: number;
  statusPoolCapPct?: number;
  /** Step 6: Elemental/Triad weakness, resistance, or immunity multiplier. */
  elementalMultiplier?: number;
  isImmune?: boolean;
  /** Step 6: Weather multiplier. */
  weatherMultiplier?: number;
  /** Step 6: Elemental / Mythos Synergy Reaction multiplier. */
  synergyReactionMultiplier?: number;
  /** Step 6: Enemy elemental barrier multiplier (e.g. 0.65 or 0.825 when enemy has elem resist). */
  enemyElemResistMultiplier?: number;
  /** Step 6: Critical Hit multiplier (1 when non-crit). */
  critMultiplier?: number;
  /** Step 6: Level-gap & keystone final scaling (e.g. heroOutgoingMult, Avatar of the Swarm 0.5x). */
  extraFinalMultiplier?: number;
  minChipFloor?: number;
}

export interface AuthoritativeOutgoingDamageResult {
  finalDamage: number;
  step1BaseStat: number;
  step2FlatDamageTotal: number;
  step3ProficiencyPct: number;
  step3ProficiencyMult: number;
  step3Damage: number;
  step4PlayerBuffMult: number;
  step4PlayerBuffSummary: string;
  step4Damage: number;
  step5TargetDebuffMult: number;
  step5TargetDebuffSummary: string;
  step5Damage: number;
  step6StatusPoolMult: number;
  step6FinalMultiplier: number;
  compactPipelineText: string;
}

/**
 * Authoritative 6-Step Outgoing Damage Pipeline:
 * 1. Base Stat (ATK or MAG)
 * 2. + Flat Damage (gear, affixes, runes, pets, skill flat values)
 * 3. × Proficiency (default 25% = ×1.25 + bonus proficiency %)
 * 4. × Player Buffs (1 Up ×1.15, 2 Up ×1.30, 3 Up ×1.50)
 * 5. × Target Debuffs (1 Down ×1.10, 2 Down ×1.20, 3 Down ×1.35)
 * 6. × Debuff Statuses, Element/Triad/Weakness, Synergy & Crit Multipliers
 */
export function computeAuthoritativeOutgoingDamage(
  input: AuthoritativeOutgoingDamageInput
): AuthoritativeOutgoingDamageResult {
  const minChipFloor = Math.max(1, Math.round(input.minChipFloor ?? 1));
  const step1BaseStat = Math.max(0, Math.round(input.baseStat));
  const flatStatBonus = Math.max(0, Math.round(input.flatStatBonus));
  const skillFlatDamage = Math.max(0, Math.round(input.skillFlatDamage ?? 0));
  const skillPower = Math.max(0, input.skillPowerMultiplier);

  // Step 1 + Step 2: Base Stat + Flat Damage (scaled cleanly by strike/skill power)
  const step2Damage = Math.max(0, (step1BaseStat + flatStatBonus) * skillPower + skillFlatDamage);

  // Step 3: Proficiency Multiplier (Default 25% = ×1.25 + bonus proficiency %)
  const step3ProficiencyPct =
    DEFAULT_PLAYER_PROFICIENCY_PCT + Math.max(0, Math.round(input.bonusProficiencyPct ?? 0));
  const step3ProficiencyMult = 1 + step3ProficiencyPct / 100;
  const step3Damage = step2Damage * step3ProficiencyMult;

  // Step 4: Player Buffs (Multiplicative: 1 Up ×1.15, 2 Up ×1.30, 3 Up ×1.50)
  const playerBuff = resolvePlayerBuffMultiplier(input.heroMods, input.offensiveStatKey);
  const step4Damage = step3Damage * playerBuff.multiplier;

  // Step 5: Target Debuffs (Multiplicative: 1 Down ×1.10, 2 Down ×1.20, 3 Down ×1.35)
  const targetDebuff = resolveTargetDebuffMultiplier(input.enemyMods, {
    hasDefShred: input.enemyHasDefShred,
    hasArmorBreak: input.enemyHasArmorBreak,
  });
  const step5Damage = step4Damage * targetDebuff.multiplier;

  // Step 6: Enemy DEF Deduction, Debuff Statuses / Conditional Pool, Element/Triad/Weather/Synergy & Crit
  const defDeduct = Math.max(0, input.enemyDefDeduction ?? 0);
  const postDefDamage = Math.max(minChipFloor, step5Damage - defDeduct);

  const poolCap = input.statusPoolCapPct ?? 350;
  const clampedStatusPoolPct = Math.max(-50, Math.min(poolCap, input.statusAndConditionalBonusPct ?? 0));
  const step6StatusPoolMult = Math.max(0.5, 1 + clampedStatusPoolPct / 100);

  const elMult = input.isImmune ? 0 : Math.max(0, input.elementalMultiplier ?? 1);
  const weatherMult = Math.max(0.25, input.weatherMultiplier ?? 1);
  const synergyMult = Math.max(1, input.synergyReactionMultiplier ?? 1);
  const elemResistMult = Math.max(0.1, input.enemyElemResistMultiplier ?? 1);
  const critMult = Math.max(1, input.critMultiplier ?? 1);
  const extraFinalMult = Math.max(0.1, input.extraFinalMultiplier ?? 1);

  const step6FinalMultiplier =
    step6StatusPoolMult * elMult * weatherMult * synergyMult * elemResistMult * critMult * extraFinalMult;

  const finalDamage = input.isImmune
    ? 0
    : Math.max(minChipFloor, Math.round(postDefDamage * step6FinalMultiplier));

  const parts: string[] = [
    `Base ${step1BaseStat}+Flat ${flatStatBonus}${skillFlatDamage > 0 ? `+${skillFlatDamage}` : ''}`,
    `Prof ×${step3ProficiencyMult.toFixed(2)}`,
  ];
  if (playerBuff.multiplier !== 1) {
    parts.push(`Buff ×${playerBuff.multiplier.toFixed(2)}`);
  }
  if (targetDebuff.multiplier !== 1) {
    parts.push(`Debuff ×${targetDebuff.multiplier.toFixed(2)}`);
  }
  if (critMult > 1) {
    parts.push(`Crit ×${critMult.toFixed(2)}`);
  }

  return {
    finalDamage,
    step1BaseStat,
    step2FlatDamageTotal: flatStatBonus + skillFlatDamage,
    step3ProficiencyPct,
    step3ProficiencyMult,
    step3Damage: Math.round(step3Damage),
    step4PlayerBuffMult: playerBuff.multiplier,
    step4PlayerBuffSummary: playerBuff.summaryText,
    step4Damage: Math.round(step4Damage),
    step5TargetDebuffMult: targetDebuff.multiplier,
    step5TargetDebuffSummary: targetDebuff.summaryText,
    step5Damage: Math.round(step5Damage),
    step6StatusPoolMult,
    step6FinalMultiplier,
    compactPipelineText: parts.join(' → '),
  };
}

// =====================================================================
// AUTHORITATIVE INCOMING MITIGATION & WARD PIPELINE (65% CAP / 100% WARD)
// =====================================================================

export interface AuthoritativeIncomingMitigationInput {
  rawIncomingDamage: number;
  element: ElementType;
  /** Override domain explicitly (e.g. for Bleed/Poison DoTs routed to 'defense'). */
  mitigationDomain?: MitigationDomain;
  heroDef: number;
  heroResPct: number;
  /** Effective DEF deduction coefficient (converted cleanly into mitigation fraction within the 65% cap). */
  defEfficiency?: number;
  defIgnoreFrac?: number;
  armorFractureStacks?: number;
  resScaleFactor?: number;
  /** Passive DR sum (Blood Mage vitality, T7+ Ward DR, Spirit Blades, Mythic/Set DR, etc.) before 65% cap. */
  passiveDrFrac?: number;
  /** Active Guard / Blade Shield / Parry Stance DR fraction (also subject to the 65% Damage Mitigation cap). */
  activeMitigationDrFrac?: number;
  /** Optional lower cap override (never exceeds MAX_DAMAGE_MITIGATION_PCT = 65%). */
  maxMitigationCapPct?: number;
  /** Incoming vulnerability / weather / status / tank-buster multiplier applied to post-mitigation damage. */
  incomingAmpMultiplier?: number;
  /** Active Ward Skill absorption % (0–100%). Bypasses the 65% mitigation cap depending on the skill! */
  wardSkillAbsorbPct?: number;
  /** Current Hero Ward pool. */
  currentWard: number;
  /** Lineage Ward Mitigation Strength multiplier (e.g. Warrior/Mage 1.25×). */
  wardPotencyMultiplier?: number;
  /** Rune/Set Ward retention % (increases Ward absorption strength). */
  wardRetentionPct?: number;
  /** Enemy Ward-Shred multiplier (e.g. 2.25× on Tank-Busters). */
  wardShredMult?: number;
  /** Explicit Mythic / Infernal Enrage / Ultimate damage that pierces directly to HP. */
  bypassWardHpDmg?: number;
  /** Minimum post-mitigation floor when not 100%-absorbed by Ward. */
  minPostMitigationFloor?: number;
}

export interface AuthoritativeIncomingMitigationResult {
  domain: MitigationDomain;
  domainLabel: 'DEF' | 'RES';
  rawIncomingDamage: number;
  domainMitPct: number;
  appliedMitigationPct: number;
  mitigationCapPct: number;
  postMitigationDamage: number;
  wardSkillAbsorbPct: number;
  wardSkillAbsorbed: number;
  wardEfficiencyPct: number;
  wardPoolAbsorbed: number;
  totalWardAbsorbed: number;
  wardDepleted: number;
  nextWard: number;
  hpDamage: number;
  compactMitigationText: string;
}

/**
 * Authoritative Incoming Damage Mitigation Pipeline:
 * 1. Domain Routing: Physical / Bleed / Poison -> DEFENSE (DEF); Magic / Elemental / Astral / Curse / Hex -> RESISTANCE (RES).
 * 2. Damage Mitigation (DEF or RES + Passives + Active Guard/Stances) — STRICTLY HARD-CAPPED AT 65%.
 * 3. Ward Absorption (Active Ward Skill up to 100% + Ward Pool Mitigation Strength) BEFORE remaining damage spills into HP.
 */
export function computeAuthoritativeIncomingMitigation(
  input: AuthoritativeIncomingMitigationInput
): AuthoritativeIncomingMitigationResult {
  const rawDmg = Math.max(0, input.rawIncomingDamage);
  const domain: MitigationDomain = input.mitigationDomain ?? getElementMitigationDomain(input.element);
  const domainLabel: 'DEF' | 'RES' = domain === 'defense' ? 'DEF' : 'RES';
  const fractureStacks = Math.max(0, input.armorFractureStacks ?? 0);

  // Hard ceiling: Damage Mitigation NEVER exceeds 65% (reduced -5% per Armor Fracture stack, floor 25%)
  const requestedCapPct = Math.min(
    MAX_DAMAGE_MITIGATION_PCT,
    Math.max(25, input.maxMitigationCapPct ?? MAX_DAMAGE_MITIGATION_PCT)
  );
  const mitigationCapPct = Math.max(25, requestedCapPct - fractureStacks * 5);
  const mitigationCapFrac = mitigationCapPct / 100;

  // Step 1: Domain-Specific Mitigation (DEF for Physical/Bleed/Poison; RES for Magic/Elemental/Astral/Curse/Hex)
  // Smooth percentage curve prevents flat DEF from trivially capping mitigation at 65% and lets Guard/Passives remain meaningful.
  let domainMitFrac = 0;
  if (domain === 'defense' && rawDmg > 0) {
    const defIgnoreFrac = Math.max(0, Math.min(1, input.defIgnoreFrac ?? 0));
    const fractureDefLossFrac = Math.min(0.6, fractureStacks * 0.12);
    const effectiveDef = Math.max(0, input.heroDef * Math.max(0, 1 - defIgnoreFrac - fractureDefLossFrac));
    const defEff = Math.max(0.1, input.defEfficiency ?? 0.4);
    const effectiveDefScore = effectiveDef * defEff;
    const defPivot = Math.max(40, rawDmg * 1.15);
    const rawDefMitFrac = effectiveDefScore / (effectiveDefScore + defPivot);
    const armorDomainCapFrac = Math.min(mitigationCapFrac, 0.45);
    domainMitFrac = Math.min(armorDomainCapFrac, rawDefMitFrac);
  } else if (domain === 'resistance' && input.heroResPct > 0) {
    const resScale = input.resScaleFactor ?? 0.72;
    const clampedResPct = Math.max(0, Math.min(75, input.heroResPct));
    const resDomainCapFrac = Math.min(mitigationCapFrac, 0.5);
    domainMitFrac = Math.min(resDomainCapFrac, (clampedResPct * resScale) / 100);
  }

  // Step 2: Combine Domain Mitigation + Passive DR + Active Guard/Stance DR, HARD-CAPPED AT 65%
  const passiveDrFrac = Math.max(0, input.passiveDrFrac ?? 0);
  const activeDrFrac = Math.max(0, input.activeMitigationDrFrac ?? 0);
  const appliedMitFrac = Math.min(mitigationCapFrac, domainMitFrac + passiveDrFrac + activeDrFrac);
  const appliedMitigationPct = Math.round(appliedMitFrac * 100);
  const domainMitPct = Math.round(domainMitFrac * 100);

  const incomingAmp = Math.max(0.1, input.incomingAmpMultiplier ?? 1);
  const minFloor = Math.max(0, input.minPostMitigationFloor ?? 1);
  const postMitigationDamage =
    rawDmg <= 0 ? 0 : Math.max(minFloor, Math.round(rawDmg * (1 - appliedMitFrac) * incomingAmp));

  // Step 3a: Active Ward Skill Absorption (0%–100%, bypasses the 65% mitigation cap!)
  const wardSkillAbsorbPct = Math.max(
    0,
    Math.min(MAX_WARD_SKILL_ABSORB_PCT, Math.round(input.wardSkillAbsorbPct ?? 0))
  );
  const wardSkillAbsorbed =
    postMitigationDamage <= 0
      ? 0
      : wardSkillAbsorbPct >= 100
        ? postMitigationDamage
        : Math.round(postMitigationDamage * (wardSkillAbsorbPct / 100));
  const afterWardSkillDmg =
    wardSkillAbsorbPct >= 100
      ? 0
      : Math.max(0, postMitigationDamage - wardSkillAbsorbed);

  // Step 3b: Ward Pool Barrier (with Ward Mitigation Strength before HP spillover)
  const currentWard = Math.max(0, Math.round(input.currentWard));
  const wardShredMult = Math.max(1, input.wardShredMult ?? 1);
  const wardPotency = Math.max(0.75, input.wardPotencyMultiplier ?? 1);
  const wardRetentionFrac =
    wardShredMult > 1 ? 0 : Math.min(0.45, Math.max(0, (input.wardRetentionPct ?? 0) / 100));
  const wardEfficiency =
    wardShredMult > 1 ? 1 / wardShredMult : wardPotency * (1 + wardRetentionFrac);
  const wardEfficiencyPct = Math.round(wardEfficiency * 100);

  const bypassWardHpDmg = Math.max(0, Math.min(afterWardSkillDmg, Math.round(input.bypassWardHpDmg ?? 0)));
  const wardTargetDmg = Math.max(0, afterWardSkillDmg - bypassWardHpDmg);
  let wardPoolAbsorbed = 0;
  let wardDepleted = 0;
  let nextWard = currentWard;

  if (currentWard > 0 && wardTargetDmg > 0) {
    const effectiveWardCapacity = Math.max(1, Math.floor(currentWard * wardEfficiency));
    wardPoolAbsorbed = Math.min(wardTargetDmg, effectiveWardCapacity);
    wardDepleted =
      wardPoolAbsorbed > 0
        ? Math.min(currentWard, Math.max(1, Math.ceil(wardPoolAbsorbed / wardEfficiency)))
        : 0;
    nextWard = Math.max(0, currentWard - wardDepleted);
  }

  const totalWardAbsorbed = wardSkillAbsorbed + wardPoolAbsorbed;
  const hpDamage = Math.max(0, wardTargetDmg - wardPoolAbsorbed) + bypassWardHpDmg;

  const summaryParts: string[] = [
    `${domainLabel} MIT ${appliedMitigationPct}%${appliedMitigationPct >= mitigationCapPct ? ' (Cap)' : ''}`,
  ];
  if (wardSkillAbsorbPct > 0) {
    summaryParts.push(`Ward Skill ${wardSkillAbsorbPct}%`);
  }
  if (wardPoolAbsorbed > 0) {
    summaryParts.push(`Ward -${wardPoolAbsorbed}`);
  }
  summaryParts.push(`HP -${hpDamage}`);

  return {
    domain,
    domainLabel,
    rawIncomingDamage: Math.round(rawDmg),
    domainMitPct,
    appliedMitigationPct,
    mitigationCapPct,
    postMitigationDamage,
    wardSkillAbsorbPct,
    wardSkillAbsorbed,
    wardEfficiencyPct,
    wardPoolAbsorbed,
    totalWardAbsorbed,
    wardDepleted,
    nextWard,
    hpDamage,
    compactMitigationText: summaryParts.join(' → '),
  };
}

export const ENEMY_SUMMONER_CONFIGS: Record<string, EnemySummonerSpec> = {
  // === Dedicated Enemy Summoners ===
  barrow_necromancer: {
    summonSpellName: 'Tumulus Soul-Beckon',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Tumulus Necromancer',
    pool: [
      {
        id: 'barrow_wight_thrall',
        name: 'Barrow Wight',
        sprite: 'cotswold_barrow_wight',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.44,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.14,
        appliesStatus: 'cursed',
        statusChance: 0.45,
      },
      {
        id: 'tumulus_lantern_wisp',
        name: 'Lantern Wisp',
        sprite: 'ghost_lantern_wisp',
        element: 'astral',
        role: 'mystic',
        powerMultiplier: 0.36,
        maxHpPct: 0.16,
        durationTurns: 4,
        guardSharePct: 0.1,
        healOwnerPct: 0.06,
        wardOwnerPct: 0.14,
      },
    ],
  },
  runic_skald_conjurer: {
    summonSpellName: 'Galdr Draugr-Chant',
    summonElement: 'water',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Runic Summoner',
    pool: [
      {
        id: 'salt_draugr_thrall',
        name: 'Frost Draugr',
        sprite: 'norse_draugr_mariner',
        element: 'water',
        role: 'guardian',
        powerMultiplier: 0.42,
        maxHpPct: 0.24,
        durationTurns: 4,
        guardSharePct: 0.22,
        wardOwnerPct: 0.14,
        appliesStatus: 'drenched',
        statusChance: 0.55,
      },
      {
        id: 'futhark_root_wyrm',
        name: 'Frost Wyrm',
        sprite: 'nidhogg_root_wyrmling',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.48,
        maxHpPct: 0.19,
        durationTurns: 3,
        guardSharePct: 0.12,
        appliesStatus: 'slowed',
        statusChance: 0.55,
      },
    ],
  },
  duat_soul_binder: {
    summonSpellName: 'Canopic Host Awakening',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Duat Binder',
    pool: [
      {
        id: 'faience_ushabti_guard',
        name: 'Stone Guard',
        sprite: 'clay_golem',
        element: 'earth',
        role: 'guardian',
        powerMultiplier: 0.42,
        maxHpPct: 0.26,
        durationTurns: 4,
        guardSharePct: 0.24,
        wardOwnerPct: 0.16,
      },
      {
        id: 'duat_shadow_jackal',
        name: 'Shade Jackal',
        sprite: 'anubis_duat_jackal',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.52,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.14,
        appliesStatus: 'cursed',
        statusChance: 0.65,
      },
    ],
  },
  carpathian_bone_caller: {
    summonSpellName: 'Ossuary Bat-Coven',
    summonElement: 'blood',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Ossuary Summoner',
    pool: [
      {
        id: 'ossuary_crypt_bat',
        name: 'Blood Bat',
        sprite: 'crimson_flail_bat',
        element: 'blood',
        role: 'assault',
        powerMultiplier: 0.5,
        maxHpPct: 0.19,
        durationTurns: 4,
        guardSharePct: 0.12,
        appliesStatus: 'bleeding',
        statusChance: 0.7,
        healOwnerPct: 0.05,
      },
      {
        id: 'ossuary_strigoi_squire',
        name: 'Blood Thrall',
        sprite: 'wallachian_strigoi_knight',
        element: 'blood',
        role: 'guardian',
        powerMultiplier: 0.45,
        maxHpPct: 0.25,
        durationTurns: 4,
        guardSharePct: 0.24,
        wardOwnerPct: 0.15,
      },
    ],
  },
  kurama_shikigami_onmyo: {
    summonSpellName: 'Ofuda Spirit-Bind',
    summonElement: 'astral',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Shikigami Conjurer',
    pool: [
      {
        id: 'shikigami_kitsune_fox',
        name: 'Fire Fox',
        sprite: 'kitsune_shrine_spirit',
        element: 'fire',
        role: 'mystic',
        powerMultiplier: 0.48,
        maxHpPct: 0.19,
        durationTurns: 4,
        guardSharePct: 0.12,
        appliesStatus: 'burning',
        statusChance: 0.6,
        healOwnerPct: 0.06,
      },
      {
        id: 'shikigami_tengu_warden',
        name: 'Wind Guard',
        sprite: 'yamato_tengu_duelist',
        element: 'wind',
        role: 'guardian',
        powerMultiplier: 0.44,
        maxHpPct: 0.24,
        durationTurns: 4,
        guardSharePct: 0.22,
        wardOwnerPct: 0.16,
      },
    ],
  },
  stygian_eidolon_summoner: {
    summonSpellName: 'Hadean Shade Choir',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Stygian Necromancer',
    pool: [
      {
        id: 'stygian_spectral_hoplite',
        name: 'Ghost Hoplite',
        sprite: 'ghost_spectral_knight',
        element: 'astral',
        role: 'guardian',
        powerMultiplier: 0.48,
        maxHpPct: 0.26,
        durationTurns: 4,
        guardSharePct: 0.25,
        wardOwnerPct: 0.16,
      },
      {
        id: 'stygian_banshee_shade',
        name: 'Wail Shade',
        sprite: 'ghost_banshee_cantor',
        element: 'curse',
        role: 'mystic',
        powerMultiplier: 0.5,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.14,
        appliesStatus: 'cursed',
        statusChance: 0.75,
        healOwnerPct: 0.06,
      },
    ],
  },

  // === Updated Existing Caster / Mystic / Boss Summoners ===
  mona_oak_druid: {
    summonSpellName: 'Call Bog Familiar',
    summonElement: 'earth',
    maxActiveSummons: 1,
    cooldownTurns: 3,
    loreTag: 'Grove Summoner',
    pool: [
      {
        id: 'druid_cairn_hound',
        name: 'Oak Hound',
        sprite: 'caerleon_cairn_hound',
        element: 'earth',
        role: 'assault',
        powerMultiplier: 0.4,
        maxHpPct: 0.2,
        durationTurns: 3,
        guardSharePct: 0.14,
      },
    ],
  },
  hebridean_selkie_caller: {
    summonSpellName: 'Tide-Song Beckon',
    summonElement: 'water',
    maxActiveSummons: 1,
    cooldownTurns: 3,
    loreTag: 'Tide Caller',
    pool: [
      {
        id: 'selkie_kelp_spriggan',
        name: 'Kelp Spirit',
        sprite: 'kelpie_loch_kelpfiend',
        element: 'water',
        role: 'mystic',
        powerMultiplier: 0.38,
        maxHpPct: 0.18,
        durationTurns: 3,
        guardSharePct: 0.12,
        healOwnerPct: 0.06,
      },
    ],
  },
  avalon_mist_weaver: {
    summonSpellName: 'Mist-Lantern Conjuration',
    summonElement: 'astral',
    maxActiveSummons: 1,
    cooldownTurns: 2,
    loreTag: 'Mist Summoner',
    pool: [
      {
        id: 'avalon_wisp_familiar',
        name: 'Star Wisp',
        sprite: 'dartmoor_bog_wisp',
        element: 'astral',
        role: 'mystic',
        powerMultiplier: 0.42,
        maxHpPct: 0.18,
        durationTurns: 4,
        guardSharePct: 0.14,
        wardOwnerPct: 0.15,
      },
    ],
  },
  angakkuq_drum_shaman: {
    summonSpellName: 'Tundra Spirit Drum',
    summonElement: 'water',
    maxActiveSummons: 1,
    cooldownTurns: 3,
    loreTag: 'Spirit Shaman',
    pool: [
      {
        id: 'angakkuq_spirit_bear',
        name: 'Frost Bear',
        sprite: 'disko_pack_ice_bear',
        element: 'water',
        role: 'guardian',
        powerMultiplier: 0.44,
        maxHpPct: 0.24,
        durationTurns: 4,
        guardSharePct: 0.22,
        wardOwnerPct: 0.14,
      },
    ],
  },
  seidr_volva_witch: {
    summonSpellName: 'Seidr Hound-Weave',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Seidr Summoner',
    pool: [
      {
        id: 'volva_shuck_hound',
        name: 'Shadow Hound',
        sprite: 'ghost_shadow_hound',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.46,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.14,
        appliesStatus: 'cursed',
        statusChance: 0.55,
      },
    ],
  },
  adena_copper_warden: {
    summonSpellName: 'Mound Totem Awakening',
    summonElement: 'earth',
    maxActiveSummons: 1,
    cooldownTurns: 3,
    loreTag: 'Totem Summoner',
    pool: [
      {
        id: 'adena_copper_boar',
        name: 'Briar Boar',
        sprite: 'pictish_boar_skirmisher',
        element: 'earth',
        role: 'guardian',
        powerMultiplier: 0.42,
        maxHpPct: 0.23,
        durationTurns: 4,
        guardSharePct: 0.2,
      },
    ],
  },
  chavin_jaguar_priest: {
    summonSpellName: 'Call Stone-Jaguar Familiar',
    summonElement: 'earth',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    loreTag: 'Temple Summoner',
    pool: [
      {
        id: 'chavin_phantom_jaguar',
        name: 'Ghost Jaguar',
        sprite: 'jaguar_stalker',
        element: 'physical',
        role: 'assault',
        powerMultiplier: 0.48,
        maxHpPct: 0.2,
        durationTurns: 3,
        guardSharePct: 0.14,
        appliesStatus: 'bleeding',
        statusChance: 0.6,
      },
    ],
  },
  inti_raymi_sun_priest: {
    summonSpellName: 'Awaken Sun-Golem',
    summonElement: 'fire',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    loreTag: 'Solar Summoner',
    pool: [
      {
        id: 'inti_bronze_idol',
        name: 'Sun Idol',
        sprite: 'andean_inti_golem',
        element: 'fire',
        role: 'guardian',
        powerMultiplier: 0.44,
        maxHpPct: 0.25,
        durationTurns: 4,
        guardSharePct: 0.22,
        wardOwnerPct: 0.16,
      },
    ],
  },
  anansi_golden_weaver: {
    summonSpellName: 'Golden Web Hatchling',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Silk Summoner',
    pool: [
      {
        id: 'anansi_silk_spider',
        name: 'Venom Spider',
        sprite: 'anansi_golden_weaver',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.46,
        maxHpPct: 0.19,
        durationTurns: 4,
        guardSharePct: 0.12,
        appliesStatus: 'venom',
        statusChance: 0.65,
      },
    ],
  },
  yoruba_sango_invoker: {
    summonSpellName: 'Lightning Bird Invocation',
    summonElement: 'storm',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    loreTag: 'Storm Summoner',
    pool: [
      {
        id: 'sango_storm_familiar',
        name: 'Storm Bird',
        sprite: 'impundulu_storm_bird',
        element: 'storm',
        role: 'assault',
        powerMultiplier: 0.5,
        maxHpPct: 0.19,
        durationTurns: 3,
        guardSharePct: 0.14,
      },
    ],
  },
  baba_yaga_crone: {
    summonSpellName: 'Cauldron Hex-Conjuration',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Coven Witch',
    pool: [
      {
        id: 'yaga_shuck_familiar',
        name: 'Witch Hound',
        sprite: 'black_shuck_phantom',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.48,
        maxHpPct: 0.21,
        durationTurns: 4,
        guardSharePct: 0.16,
        appliesStatus: 'cursed',
        statusChance: 0.65,
      },
      {
        id: 'yaga_banshee_spirit',
        name: 'Water Spirit',
        sprite: 'ghost_banshee_cantor',
        element: 'water',
        role: 'mystic',
        powerMultiplier: 0.42,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.14,
        healOwnerPct: 0.06,
      },
    ],
  },
  koschei_deathless_lich: {
    summonSpellName: 'Deathless Needle Legion',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Deathless Lich',
    pool: [
      {
        id: 'koschei_bone_knight',
        name: 'Bone Knight',
        sprite: 'ghost_spectral_knight',
        element: 'curse',
        role: 'guardian',
        powerMultiplier: 0.48,
        maxHpPct: 0.25,
        durationTurns: 4,
        guardSharePct: 0.24,
        wardOwnerPct: 0.16,
      },
      {
        id: 'koschei_crypt_wraith',
        name: 'Crypt Wraith',
        sprite: 'ghost_umbral_phantom',
        element: 'astral',
        role: 'assault',
        powerMultiplier: 0.54,
        maxHpPct: 0.2,
        durationTurns: 4,
        guardSharePct: 0.12,
        appliesStatus: 'cursed',
        statusChance: 0.7,
      },
    ],
  },
  // === World Bosses with Active Summoning ===
  tiamat_abzu_boss: {
    summonSpellName: 'Spawn Abzu Serpent-Brood',
    summonElement: 'water',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Brood Mother',
    pool: [
      {
        id: 'tiamat_abzu_naga',
        name: 'Tide Naga',
        sprite: 'astral_naga',
        element: 'water',
        role: 'assault',
        powerMultiplier: 0.46,
        maxHpPct: 0.16,
        durationTurns: 4,
        guardSharePct: 0.18,
        appliesStatus: 'drenched',
        statusChance: 0.65,
      },
    ],
  },
  carpathian_megalith_boss: {
    summonSpellName: 'Raise Carpathian Bone-Guard',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Arch-Lich Summoner',
    pool: [
      {
        id: 'archon_koschei_guard',
        name: 'Bone Guard',
        sprite: 'ghost_spectral_knight',
        element: 'curse',
        role: 'guardian',
        powerMultiplier: 0.48,
        maxHpPct: 0.18,
        durationTurns: 4,
        guardSharePct: 0.24,
        wardOwnerPct: 0.15,
      },
      {
        id: 'archon_koschei_fiend',
        name: 'Blood Fiend',
        sprite: 'nosferatu_crypt_fiend',
        element: 'blood',
        role: 'assault',
        powerMultiplier: 0.5,
        maxHpPct: 0.15,
        durationTurns: 4,
        guardSharePct: 0.12,
        healOwnerPct: 0.04,
      },
    ],
  },
  greek_boss_t8_circe: {
    summonSpellName: 'Aeaean Chimera Transmutation',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Aeaean Summoner',
    pool: [
      {
        id: 'circe_transmuted_boar',
        name: 'Wild Boar',
        sprite: 'hercynian_boar_boss',
        element: 'physical',
        role: 'guardian',
        powerMultiplier: 0.46,
        maxHpPct: 0.17,
        durationTurns: 4,
        guardSharePct: 0.22,
      },
      {
        id: 'circe_aeaean_shade',
        name: 'Astral Wisp',
        sprite: 'ghost_lantern_wisp',
        element: 'astral',
        role: 'mystic',
        powerMultiplier: 0.44,
        maxHpPct: 0.15,
        durationTurns: 4,
        guardSharePct: 0.12,
        healOwnerPct: 0.05,
        wardOwnerPct: 0.15,
      },
    ],
  },
  dracul_sovereign_boss: {
    summonSpellName: 'Crimson Coven Call',
    summonElement: 'blood',
    maxActiveSummons: 2,
    cooldownTurns: 3,
    summonsOnStart: true,
    loreTag: 'Coven Sovereign',
    pool: [
      {
        id: 'dracul_blood_bat',
        name: 'Blood Bat',
        sprite: 'nosferatu_crypt_fiend',
        element: 'blood',
        role: 'assault',
        powerMultiplier: 0.48,
        maxHpPct: 0.16,
        durationTurns: 4,
        guardSharePct: 0.16,
        appliesStatus: 'bleeding',
        statusChance: 0.7,
        healOwnerPct: 0.04,
      },
    ],
  },
  chernobog_boss: {
    summonSpellName: 'Call Midnight Nav-Legion',
    summonElement: 'curse',
    maxActiveSummons: 2,
    cooldownTurns: 2,
    summonsOnStart: true,
    loreTag: 'Nav Summoner',
    pool: [
      {
        id: 'chernobog_phantom',
        name: 'Void Phantom',
        sprite: 'ghost_umbral_phantom',
        element: 'curse',
        role: 'assault',
        powerMultiplier: 0.52,
        maxHpPct: 0.16,
        durationTurns: 4,
        guardSharePct: 0.18,
        appliesStatus: 'cursed',
        statusChance: 0.75,
      },
    ],
  },
};

export function getEnemySummonerConfig(
  enemy: { id?: string; summonerConfig?: EnemySummonerSpec } | null | undefined
): EnemySummonerSpec | null {
  if (!enemy) return null;
  if (enemy.summonerConfig) return enemy.summonerConfig;
  if (enemy.id && ENEMY_SUMMONER_CONFIGS[enemy.id]) {
    return ENEMY_SUMMONER_CONFIGS[enemy.id];
  }
  return null;
}

export interface EnemyAffinityProfile {
  weakness: ElementType;
  resistantElements: ElementType[];
  immuneElements: ElementType[];
  statusImmunities: StatusEffectId[];
}

export interface EnemyElementHitResult {
  multiplier: number;
  outcome: 'weakness' | 'normal' | 'resisted' | 'immune';
  matchedElement: ElementType;
}

const AQUATIC_AFFINITY_RE =
  /kelpie|kappa|siren|kraken|triton|merfolk|hippocampus|leviathan|rusalka|vodyanoi|bunyip|sea_serpent|flood_toad|abyssal_sea|loch/i;
const FLAME_AFFINITY_RE =
  /pyre|magma|furnace|ember|inferno|solar|hellfire|volcan|ignis|fire_elemental|surtr|salamander/i;
const PURE_FLAME_IMMUNE_RE =
  /furnace_wraith|surtr|inti_golem|solar_raptor|magma|ember|inferno|ignis/i;
const STORM_AFFINITY_RE = /storm|thunder|raijin|lightning|tempest|impundulu|wandjina/i;
const UNDEAD_SPIRIT_RE =
  /wight|draugr|skeleton|lich|wraith|phantom|ghost|eidolon|wisp|banshee|vampire|strigoi|nosferatu|mummy/i;
const BLOODLESS_UNDEAD_RE = /skeleton|wight|draugr|lich|wraith|phantom|ghost|eidolon|wisp|banshee/i;
const CONSTRUCT_AFFINITY_RE =
  /golem|automaton|statue|colossus|terracotta|sarsen|megalith|stone_guardian|clay_dogu|brass_bull|talos/i;
const VENOMOUS_AFFINITY_RE = /adder|viper|cobra|taipan|venom|basilisk|manticore|arachnid|scorpion/i;

export function getEnemyAffinities(
  enemy: Partial<EnemyTemplate> | null | undefined
): EnemyAffinityProfile {
  const weakness: ElementType = enemy?.weakness ? normalizeElementKey(enemy.weakness) : 'fire';
  const resistantSet = new Set<ElementType>(
    (enemy?.resistantElements ?? []).map((el) => normalizeElementKey(el))
  );
  const immuneSet = new Set<ElementType>(
    (enemy?.immuneElements ?? []).map((el) => normalizeElementKey(el))
  );
  const statusImmunitySet = new Set<StatusEffectId>(enemy?.statusImmunities ?? []);

  const tag = `${enemy?.id ?? ''} ${enemy?.name ?? ''}`;
  const sigEl = enemy?.signatureSkill?.element
    ? normalizeElementKey(enemy.signatureSkill.element)
    : undefined;

  // Aquatic & Kelpie monsters resist Flame and cannot catch Burning (unless Fire is their weakness)
  if (AQUATIC_AFFINITY_RE.test(tag) || (sigEl === 'water' && weakness !== 'fire')) {
    if (weakness !== 'fire') {
      resistantSet.add('fire');
      statusImmunitySet.add('burning');
    }
  }

  // Solar / Furnace / Flame monsters resist or ignore Fire & cannot burn (unless Fire-weak)
  if ((FLAME_AFFINITY_RE.test(tag) || sigEl === 'fire') && weakness !== 'fire') {
    if (PURE_FLAME_IMMUNE_RE.test(tag)) {
      immuneSet.add('fire');
    } else {
      resistantSet.add('fire');
    }
    statusImmunitySet.add('burning');
  }

  // Storm-born entities resist Lightning/Storm (unless Storm-weak)
  if ((STORM_AFFINITY_RE.test(tag) || sigEl === 'storm') && weakness !== 'storm') {
    resistantSet.add('storm');
  }

  // Undead & Spectral horrors ignore Venom, and skeletal/incorporeal undead cannot Bleed
  if (UNDEAD_SPIRIT_RE.test(tag)) {
    statusImmunitySet.add('venom');
    if (BLOODLESS_UNDEAD_RE.test(tag)) {
      statusImmunitySet.add('bleeding');
    }
  }

  // Living Stone / Bronze / Clay / Iron constructs cannot Bleed or be Poisoned and resist Earth if not weak to it
  if (CONSTRUCT_AFFINITY_RE.test(tag)) {
    statusImmunitySet.add('bleeding');
    statusImmunitySet.add('venom');
    if (sigEl === 'earth' && weakness !== 'earth') {
      resistantSet.add('earth');
    }
  }

  // Venomous serpents & arachnids are immune to Venom
  if (VENOMOUS_AFFINITY_RE.test(tag)) {
    statusImmunitySet.add('venom');
  }

  // Never contradict explicit Weakness or grant immunity and resistance to the same element
  immuneSet.delete(weakness);
  resistantSet.delete(weakness);
  for (const immEl of immuneSet) {
    resistantSet.delete(immEl);
  }

  return {
    weakness,
    resistantElements: Array.from(resistantSet),
    immuneElements: Array.from(immuneSet),
    statusImmunities: Array.from(statusImmunitySet),
  };
}

export function resolveEnemyElementMultiplier(
  enemy: Partial<EnemyTemplate> | null | undefined,
  elements: ElementType[],
  weaknessBonusMultiplier = 1.25,
  pierceHalfResistances = false
): EnemyElementHitResult {
  const affinities = getEnemyAffinities(enemy);
  const normalizedList: ElementType[] =
    elements.length > 0 ? elements.map((el) => normalizeElementKey(el)) : ['physical'];
  const candidates: EnemyElementHitResult[] = normalizedList.map((el) => {
    if (affinities.immuneElements.includes(el)) {
      return pierceHalfResistances
        ? { multiplier: 0.5, outcome: 'resisted', matchedElement: el }
        : { multiplier: 0, outcome: 'immune', matchedElement: el };
    }
    if (affinities.weakness === el) {
      return { multiplier: weaknessBonusMultiplier, outcome: 'weakness', matchedElement: el };
    }
    if (affinities.resistantElements.includes(el)) {
      return pierceHalfResistances
        ? { multiplier: 0.75, outcome: 'resisted', matchedElement: el }
        : { multiplier: 0.5, outcome: 'resisted', matchedElement: el };
    }
    return { multiplier: 1, outcome: 'normal', matchedElement: el };
  });
  return candidates.reduce((best, cur) => (cur.multiplier > best.multiplier ? cur : best));
}




