import type { ElementType, StatusEffectId } from './classData';
import type { EnemyTemplate } from './combatData';
import { getTierLevelBounds } from './worldData';
import type { SpriteKey } from '../utils/pixelSprites';

export type CelestialModifierId =
  | 'solar_zenith'
  | 'void_tide'
  | 'eclipse_veil'
  | 'comet_surge'
  | 'starlight_convergence'
  | 'astral_gravity';

export interface CelestialFloorModifier {
  id: CelestialModifierId;
  label: string;
  shortTag: string;
  accentHex: string;
  glowRgba: string;
  ambientTintRgba: string;
  summary: string;
  hpMult: number;
  offMult: number;
  spdBonus: number;
  rewardMult: number;
}

export const CELESTIAL_FLOOR_MODIFIERS: CelestialFloorModifier[] = [
  {
    id: 'solar_zenith',
    label: 'Solar Zenith',
    shortTag: 'Solar',
    accentHex: '#F59E0B',
    glowRgba: 'rgba(245, 158, 11, 0.28)',
    ambientTintRgba: 'rgba(42, 22, 10, 0.14)',
    summary: 'Radiant starfire intensifies enemy strikes (+8% ATK/MAG, +12% Spoils).',
    hpMult: 1.0,
    offMult: 1.08,
    spdBonus: 0,
    rewardMult: 1.12,
  },
  {
    id: 'void_tide',
    label: 'Void Tide',
    shortTag: 'Void',
    accentHex: '#A855F7',
    glowRgba: 'rgba(168, 85, 247, 0.30)',
    ambientTintRgba: 'rgba(26, 10, 48, 0.17)',
    summary: 'Astral fissures harden cosmic shells (+10% Enemy HP, +15% Spoils).',
    hpMult: 1.1,
    offMult: 1.0,
    spdBonus: 0,
    rewardMult: 1.15,
  },
  {
    id: 'eclipse_veil',
    label: 'Eclipse Veil',
    shortTag: 'Eclipse',
    accentHex: '#EC4899',
    glowRgba: 'rgba(236, 72, 153, 0.26)',
    ambientTintRgba: 'rgba(34, 8, 30, 0.18)',
    summary: 'Umbral convergence quickens stalking packs (+6% Off, +4 SPD, +14% Spoils).',
    hpMult: 1.02,
    offMult: 1.06,
    spdBonus: 4,
    rewardMult: 1.14,
  },
  {
    id: 'comet_surge',
    label: 'Comet Surge',
    shortTag: 'Comet',
    accentHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.28)',
    ambientTintRgba: 'rgba(10, 24, 48, 0.15)',
    summary: 'Slipstream trails accelerate celestial foes (+8 SPD, +12% Spoils).',
    hpMult: 0.96,
    offMult: 1.04,
    spdBonus: 8,
    rewardMult: 1.12,
  },
  {
    id: 'starlight_convergence',
    label: 'Starlight Convergence',
    shortTag: 'Starlight',
    accentHex: '#EAB308',
    glowRgba: 'rgba(234, 179, 8, 0.26)',
    ambientTintRgba: 'rgba(28, 22, 42, 0.13)',
    summary: 'Harmonic constellations enrich every victory (+5% Stats, +20% Spoils).',
    hpMult: 1.05,
    offMult: 1.05,
    spdBonus: 2,
    rewardMult: 1.2,
  },
  {
    id: 'astral_gravity',
    label: 'Astral Gravity',
    shortTag: 'Gravity',
    accentHex: '#818CF8',
    glowRgba: 'rgba(129, 140, 248, 0.28)',
    ambientTintRgba: 'rgba(18, 16, 46, 0.16)',
    summary: 'Heavy orbital wells bolster constructs and guardians (+8% HP/DEF, +14% Spoils).',
    hpMult: 1.08,
    offMult: 1.02,
    spdBonus: -2,
    rewardMult: 1.14,
  },
];

export const CELESTIAL_MODIFIER_BY_ID: Record<CelestialModifierId, CelestialFloorModifier> =
  Object.fromEntries(CELESTIAL_FLOOR_MODIFIERS.map((m) => [m.id, m])) as Record<
    CelestialModifierId,
    CelestialFloorModifier
  >;

export interface CelestialAffixSpec {
  id: string;
  tag: string;
  hpMult: number;
  atkMult: number;
  magMult: number;
  defMult: number;
  spdBonus: number;
  skillElement?: ElementType;
  appliesStatus?: StatusEffectId;
}

export const CELESTIAL_AFFIXES: CelestialAffixSpec[] = [
  {
    id: 'solar_flare',
    tag: 'Solar Flare',
    hpMult: 1.05,
    atkMult: 1.12,
    magMult: 1.15,
    defMult: 1.0,
    spdBonus: 2,
    skillElement: 'fire',
    appliesStatus: 'burning',
  },
  {
    id: 'void_singularity',
    tag: 'Void Singularity',
    hpMult: 1.12,
    atkMult: 1.05,
    magMult: 1.16,
    defMult: 1.06,
    spdBonus: 0,
    skillElement: 'curse',
    appliesStatus: 'cursed',
  },
  {
    id: 'eclipse_bulwark',
    tag: 'Eclipse Bulwark',
    hpMult: 1.2,
    atkMult: 1.04,
    magMult: 1.04,
    defMult: 1.18,
    spdBonus: -2,
    skillElement: 'curse',
    appliesStatus: 'armor_break',
  },
  {
    id: 'comet_haste',
    tag: 'Comet Haste',
    hpMult: 1.0,
    atkMult: 1.12,
    magMult: 1.08,
    defMult: 0.98,
    spdBonus: 12,
    skillElement: 'wind',
    appliesStatus: 'slowed',
  },
  {
    id: 'starlight_aegis',
    tag: 'Starlight Aegis',
    hpMult: 1.16,
    atkMult: 1.06,
    magMult: 1.12,
    defMult: 1.14,
    spdBonus: 3,
    skillElement: 'astral',
    appliesStatus: 'blind',
  },
  {
    id: 'astral_resonance',
    tag: 'Astral Resonance',
    hpMult: 1.1,
    atkMult: 1.1,
    magMult: 1.14,
    defMult: 1.06,
    spdBonus: 5,
    skillElement: 'astral',
    appliesStatus: 'stunned',
  },
];

export interface CelestialEnemyArchetype {
  id: string;
  name: string;
  roleTitle: string;
  sprite: SpriteKey;
  isBossArchetype: boolean;
  lore: string;
  weakness: ElementType;
  resistantElements: ElementType[];
  hpFactor: number;
  atkFactor: number;
  magFactor: number;
  defFactor: number;
  spdBase: number;
  signatureSkill: {
    name: string;
    element: ElementType;
    multiplier: number;
    appliesStatus?: StatusEffectId;
  };
  bossPhases?: EnemyTemplate['bossPhases'];
}

/**
 * 12 Regular Celestial Monster Archetypes (for roaming packs & honor guards inside Spire floors)
 */
export const CELESTIAL_REGULAR_ROSTER: CelestialEnemyArchetype[] = [
  {
    id: 'celestial_starforged_construct',
    name: 'Starforged Construct',
    roleTitle: 'Orbital Automaton',
    sprite: 'bronze_colossus',
    isBossArchetype: false,
    lore: 'An ancient astrolabe-forged colossus animated by captured pulsar cores to patrol the Shattered Spire.',
    weakness: 'astral',
    resistantElements: ['physical', 'earth'],
    hpFactor: 1.22,
    atkFactor: 1.08,
    magFactor: 0.85,
    defFactor: 1.24,
    spdBase: 14,
    signatureSkill: {
      name: 'Pulsar Slam',
      element: 'earth',
      multiplier: 1.55,
      appliesStatus: 'armor_break',
    },
  },
  {
    id: 'celestial_eclipse_warden',
    name: 'Eclipse Warden',
    roleTitle: 'Umbral Sentinel',
    sprite: 'ghost_spectral_knight',
    isBossArchetype: false,
    lore: 'Armored in eclipsed starlight, these silent wardens rally immediately whenever an intruder nears their sanctum.',
    weakness: 'fire',
    resistantElements: ['curse', 'physical'],
    hpFactor: 1.12,
    atkFactor: 1.16,
    magFactor: 0.95,
    defFactor: 1.12,
    spdBase: 22,
    signatureSkill: {
      name: 'Umbral Halberd',
      element: 'curse',
      multiplier: 1.6,
      appliesStatus: 'cursed',
    },
  },
  {
    id: 'celestial_void_weaver',
    name: 'Void Weaver',
    roleTitle: 'Astral Hexer',
    sprite: 'ghost_void_oracle',
    isBossArchetype: false,
    lore: 'Threads dark matter filaments across broken observatories, unraveling wards and distorting space.',
    weakness: 'physical',
    resistantElements: ['curse', 'water'],
    hpFactor: 0.88,
    atkFactor: 0.78,
    magFactor: 1.32,
    defFactor: 0.86,
    spdBase: 24,
    signatureSkill: {
      name: 'Singularity Thread',
      element: 'curse',
      multiplier: 1.68,
      appliesStatus: 'cursed',
    },
  },
  {
    id: 'celestial_comet_stalker',
    name: 'Comet Stalker',
    roleTitle: 'Star-Slipstream Hunter',
    sprite: 'ghost_umbral_phantom',
    isBossArchetype: false,
    lore: 'Darts along comet-lit bridges at blinding speed, flanking careless explorers in coordinated packs.',
    weakness: 'earth',
    resistantElements: ['wind', 'astral'],
    hpFactor: 0.84,
    atkFactor: 1.22,
    magFactor: 0.92,
    defFactor: 0.84,
    spdBase: 34,
    signatureSkill: {
      name: 'Meteor Flurry',
      element: 'wind',
      multiplier: 1.62,
      appliesStatus: 'bleeding',
    },
  },
  {
    id: 'celestial_astral_wraith',
    name: 'Astral Wraith',
    roleTitle: 'Nova Remnant',
    sprite: 'raid_wealden_furnace_wraith',
    isBossArchetype: false,
    lore: 'The burning afterimage of a collapsed star, drifting between fractured arches and searing all trespassers.',
    weakness: 'water',
    resistantElements: ['fire', 'curse'],
    hpFactor: 0.95,
    atkFactor: 0.9,
    magFactor: 1.26,
    defFactor: 0.92,
    spdBase: 26,
    signatureSkill: {
      name: 'Corona Sear',
      element: 'fire',
      multiplier: 1.65,
      appliesStatus: 'burning',
    },
  },
  {
    id: 'celestial_starlight_sentinel',
    name: 'Starlight Sentinel',
    roleTitle: 'Zenith Lancer',
    sprite: 'store_astral_starknight',
    isBossArchetype: false,
    lore: 'An oathbound knight of the Astral Archive whose lance crackles with harvested constellation bolts.',
    weakness: 'curse',
    resistantElements: ['astral', 'physical'],
    hpFactor: 1.14,
    atkFactor: 1.18,
    magFactor: 1.05,
    defFactor: 1.14,
    spdBase: 25,
    signatureSkill: {
      name: 'Constellation Lance',
      element: 'astral',
      multiplier: 1.66,
      appliesStatus: 'stunned',
    },
  },
  {
    id: 'celestial_solar_valkyrie',
    name: 'Solar Valkyrie',
    roleTitle: 'Sunforged Vanguard',
    sprite: 'store_sunforged_valkyrie',
    isBossArchetype: false,
    lore: 'Descends from the spire dome on wings of white-gold plasma, cleaving through shields with radiant arcs.',
    weakness: 'water',
    resistantElements: ['fire', 'wind'],
    hpFactor: 1.06,
    atkFactor: 1.2,
    magFactor: 1.12,
    defFactor: 1.04,
    spdBase: 28,
    signatureSkill: {
      name: 'Helios Dive',
      element: 'fire',
      multiplier: 1.68,
      appliesStatus: 'burning',
    },
  },
  {
    id: 'celestial_voidstrider',
    name: 'Obsidian Voidstrider',
    roleTitle: 'Rift Skirmisher',
    sprite: 'store_obsidian_voidstrider',
    isBossArchetype: false,
    lore: 'Steps instantaneously between cosmic chasms to ambush challengers attempting to bypass spire guardians.',
    weakness: 'astral',
    resistantElements: ['curse', 'wind'],
    hpFactor: 0.9,
    atkFactor: 1.26,
    magFactor: 1.04,
    defFactor: 0.88,
    spdBase: 32,
    signatureSkill: {
      name: 'Rift Rend',
      element: 'curse',
      multiplier: 1.7,
      appliesStatus: 'bleeding',
    },
  },
  {
    id: 'celestial_nebula_serpent',
    name: 'Nebula Serpent',
    roleTitle: 'Star-Tide Mystic',
    sprite: 'astral_naga',
    isBossArchetype: false,
    lore: 'Glides through pools of liquid starlight along ruined causeways, striking with crushing astral tides.',
    weakness: 'astral',
    resistantElements: ['water', 'fire'],
    hpFactor: 1.04,
    atkFactor: 1.02,
    magFactor: 1.2,
    defFactor: 1.0,
    spdBase: 24,
    signatureSkill: {
      name: 'Tidal Nebula',
      element: 'water',
      multiplier: 1.6,
      appliesStatus: 'drenched',
    },
  },
  {
    id: 'celestial_helios_golem',
    name: 'Helios Monolith',
    roleTitle: 'Sunstone Bulwark',
    sprite: 'andean_inti_golem',
    isBossArchetype: false,
    lore: 'A towering prism of sun-etched obsidian that anchors observatory chokepoints against advancing heroes.',
    weakness: 'water',
    resistantElements: ['earth', 'fire'],
    hpFactor: 1.28,
    atkFactor: 1.12,
    magFactor: 0.96,
    defFactor: 1.26,
    spdBase: 13,
    signatureSkill: {
      name: 'Solar Monolith Crush',
      element: 'earth',
      multiplier: 1.62,
      appliesStatus: 'stunned',
    },
  },
  {
    id: 'celestial_star_cantor',
    name: 'Starlight Cantor',
    roleTitle: 'Harmonic Wraith',
    sprite: 'ghost_banshee_cantor',
    isBossArchetype: false,
    lore: 'Sings discordant orbital chords that shatter concentration and draw nearby astral packs to battle.',
    weakness: 'physical',
    resistantElements: ['wind', 'curse'],
    hpFactor: 0.86,
    atkFactor: 0.82,
    magFactor: 1.28,
    defFactor: 0.88,
    spdBase: 27,
    signatureSkill: {
      name: 'Discordant Chime',
      element: 'wind',
      multiplier: 1.64,
      appliesStatus: 'blind',
    },
  },
  {
    id: 'celestial_rift_hound',
    name: 'Star-Rift Hound',
    roleTitle: 'Pack Interceptor',
    sprite: 'ghost_shadow_hound',
    isBossArchetype: false,
    lore: 'Hunts in swift celestial packs across mirrored halls, locking onto prey the instant a lantern enters range.',
    weakness: 'fire',
    resistantElements: ['curse', 'wind'],
    hpFactor: 0.82,
    atkFactor: 1.18,
    magFactor: 0.86,
    defFactor: 0.82,
    spdBase: 35,
    signatureSkill: {
      name: 'Eclipse Pounce',
      element: 'physical',
      multiplier: 1.56,
      appliesStatus: 'bleeding',
    },
  },
];

/**
 * 8 Celestial Floor Guardians & Apex Zenith Bosses
 * Every floor spawns one Guardian guarding the Ascendant Stairs (larger boss framing + boss phases).
 */
export const CELESTIAL_BOSS_ROSTER: CelestialEnemyArchetype[] = [
  {
    id: 'celestial_boss_eclipse_seraph',
    name: 'Eclipse Seraph',
    roleTitle: 'Floor Guardian · Umbral Choir',
    sprite: 'ghost_eclipse_seraph',
    isBossArchetype: true,
    lore: 'A six-winged seraph suspended between solar corona and lunar shadow, sworn to seal the Ascendant Stairs.',
    weakness: 'astral',
    resistantElements: ['curse', 'wind'],
    hpFactor: 1.42,
    atkFactor: 1.18,
    magFactor: 1.32,
    defFactor: 1.14,
    spdBase: 28,
    signatureSkill: {
      name: 'Totality Judgment',
      element: 'curse',
      multiplier: 1.92,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Umbral Coronation',
        mechanic: 'Wings of eclipsed starlight ignite — +22% ATK/MAG and accelerated turns.',
        atkBoostPct: 22,
        spdBoost: 8,
      },
    ],
  },
  {
    id: 'celestial_boss_astral_sovereign',
    name: 'Astral Sovereign',
    roleTitle: 'Zenith Warden · Crown of Stars',
    sprite: 'ghost_astral_sovereign',
    isBossArchetype: true,
    lore: 'A crowned echo of the Spire’s first architect, commanding orbital lightning across the shattered sanctum.',
    weakness: 'earth',
    resistantElements: ['astral', 'curse'],
    hpFactor: 1.5,
    atkFactor: 1.16,
    magFactor: 1.38,
    defFactor: 1.18,
    spdBase: 26,
    signatureSkill: {
      name: 'Zenith Decree',
      element: 'astral',
      multiplier: 1.96,
      appliesStatus: 'stunned',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 55,
        title: 'Phase II · Sovereign Constellation',
        mechanic: 'Summons focused starlight relays — +25% MAG/ATK and lethal cadence.',
        atkBoostPct: 25,
        spdBoost: 7,
      },
    ],
  },
  {
    id: 'celestial_boss_celestial_archsage',
    name: 'Celestial Archsage',
    roleTitle: 'Keeper of the Orrery',
    sprite: 'store_celestial_archsage',
    isBossArchetype: true,
    lore: 'Weaves planetary orbits into incandescent lances, turning the observatory floor into a furnace of starlight.',
    weakness: 'physical',
    resistantElements: ['fire', 'astral'],
    hpFactor: 1.36,
    atkFactor: 1.04,
    magFactor: 1.46,
    defFactor: 1.1,
    spdBase: 27,
    signatureSkill: {
      name: 'Supernova Cataclysm',
      element: 'fire',
      multiplier: 2.0,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Planetary Alignment',
        mechanic: 'Orrery rings lock into syzygy — +26% spell fury.',
        atkBoostPct: 26,
        spdBoost: 6,
      },
    ],
  },
  {
    id: 'celestial_boss_crimson_warlord',
    name: 'Crimson Eclipse Warlord',
    roleTitle: 'Blood-Star Executioner',
    sprite: 'store_crimson_eclipse_warlord',
    isBossArchetype: true,
    lore: 'Wields a greatsword quenched in a dying red giant, daring entire squads to weather its cleaving tide.',
    weakness: 'water',
    resistantElements: ['fire', 'physical'],
    hpFactor: 1.54,
    atkFactor: 1.38,
    magFactor: 1.12,
    defFactor: 1.24,
    spdBase: 23,
    signatureSkill: {
      name: 'Red Giant Cleave',
      element: 'fire',
      multiplier: 1.95,
      appliesStatus: 'bleeding',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Blood Corona',
        mechanic: 'Red-star aura surges — +28% strike force and relentless momentum.',
        atkBoostPct: 28,
        spdBoost: 7,
      },
    ],
  },
  {
    id: 'celestial_boss_comet_wyrm',
    name: 'Comet Wyrm',
    roleTitle: 'Apex Void-Dragon',
    sprite: 'ghost_phantom_wyrm',
    isBossArchetype: true,
    lore: 'A serpentine star-drake born in the frozen tail of a primordial comet, coiling above the Spire’s void chasms.',
    weakness: 'fire',
    resistantElements: ['wind', 'water'],
    hpFactor: 1.56,
    atkFactor: 1.3,
    magFactor: 1.32,
    defFactor: 1.2,
    spdBase: 30,
    signatureSkill: {
      name: 'Comet Tail Tempest',
      element: 'wind',
      multiplier: 1.94,
      appliesStatus: 'slowed',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Perihelion Dive',
        mechanic: 'Tears open a cosmic slipstream — +24% attack & +10 SPD.',
        atkBoostPct: 24,
        spdBoost: 10,
      },
    ],
  },
  {
    id: 'celestial_boss_zenith_colossus',
    name: 'Zenith Sun-Colossus',
    roleTitle: 'Apex Starforged Titan',
    sprite: 'inti_sentinel_boss',
    isBossArchetype: true,
    lore: 'The supreme solar sentinel of the Shattered Spire, armored in interlocking eclipse rings of gilded stone.',
    weakness: 'curse',
    resistantElements: ['earth', 'fire', 'physical'],
    hpFactor: 1.66,
    atkFactor: 1.32,
    magFactor: 1.22,
    defFactor: 1.34,
    spdBase: 19,
    signatureSkill: {
      name: 'Zenith World-Breaker',
      element: 'earth',
      multiplier: 1.98,
      appliesStatus: 'armor_break',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Solar Core Overdrive',
        mechanic: 'Radiant plating overcharges — +26% devastation.',
        atkBoostPct: 26,
        spdBoost: 5,
      },
    ],
  },
  {
    id: 'celestial_boss_starlight_paragon',
    name: 'Starforged Paragon',
    roleTitle: 'Grand Astral Champion',
    sprite: 'store_astral_starknight',
    isBossArchetype: true,
    lore: 'An immortal duelist tempered in the heart of the Astral Spire, guarding the highest ascendant arches.',
    weakness: 'curse',
    resistantElements: ['astral', 'wind'],
    hpFactor: 1.46,
    atkFactor: 1.34,
    magFactor: 1.2,
    defFactor: 1.2,
    spdBase: 29,
    signatureSkill: {
      name: 'Starfall Execution',
      element: 'astral',
      multiplier: 1.94,
      appliesStatus: 'blind',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Astral Ascendance',
        mechanic: 'Blade resonates with twin stars — +24% damage and swift strikes.',
        atkBoostPct: 24,
        spdBoost: 9,
      },
    ],
  },
  {
    id: 'celestial_boss_void_empress',
    name: 'Valkyrie of the Apex Sun',
    roleTitle: 'Zenith Radiant Sovereign',
    sprite: 'store_sunforged_valkyrie',
    isBossArchetype: true,
    lore: 'Herald of the Spire’s golden summit, raining spears of concentrated starlight across fractured causeways.',
    weakness: 'water',
    resistantElements: ['fire', 'astral'],
    hpFactor: 1.48,
    atkFactor: 1.28,
    magFactor: 1.34,
    defFactor: 1.18,
    spdBase: 30,
    signatureSkill: {
      name: 'Radiant Star-Volley',
      element: 'fire',
      multiplier: 1.96,
      appliesStatus: 'burning',
    },
    bossPhases: [
      {
        phase: 2,
        hpThresholdPct: 50,
        title: 'Phase II · Corona Ascendant',
        mechanic: 'Blinding solar flare erupts — +25% offensive power.',
        atkBoostPct: 25,
        spdBoost: 8,
      },
    ],
  },
];

export const CELESTIAL_ARCHETYPE_BY_ID: Record<string, CelestialEnemyArchetype> = Object.fromEntries(
  [...CELESTIAL_REGULAR_ROSTER, ...CELESTIAL_BOSS_ROSTER].map((a) => [a.id, a])
);

export function isCelestialEnemyId(enemyId: string): boolean {
  return Boolean(CELESTIAL_ARCHETYPE_BY_ID[enemyId]);
}

export function getCelestialEnemySpriteKey(enemyId: string): SpriteKey | null {
  return CELESTIAL_ARCHETYPE_BY_ID[enemyId]?.sprite ?? null;
}

export function getCelestialFloorScaling(floor: number, isAscended = false): {
  tier: number;
  level: number;
  powerMult: number;
  rewardMult: number;
} {
  const safeFloor = Math.max(1, Math.floor(floor));
  const scaledTier = isAscended
    ? 12
    : Math.min(10, Math.max(1, Math.ceil(safeFloor / 2)));
  const bounds = getTierLevelBounds(Math.min(10, scaledTier));
  const enemyLevel = isAscended
    ? 250 + Math.min(50, safeFloor * 2)
    : Math.min(250, bounds.minLevel + Math.min(bounds.maxLevel - bounds.minLevel, safeFloor * 2));
  const powerMult = Number(
    ((1 + (safeFloor - 1) * 0.085) * (isAscended ? 1.22 : 1)).toFixed(3)
  );
  const rewardMult = Number((1 + (safeFloor - 1) * 0.11).toFixed(3));
  return {
    tier: scaledTier,
    level: enemyLevel,
    powerMult,
    rewardMult,
  };
}

/**
 * Builds a complete, floor-scaled celestial EnemyTemplate for standard packs, elites, or Floor Guardians.
 */
export function buildScaledCelestialTemplate(
  enemyId: string,
  floor: number,
  opts?: {
    isAscended?: boolean;
    isElite?: boolean;
    isFloorGuardian?: boolean;
    isApexBoss?: boolean;
    modifierId?: CelestialModifierId;
    affix?: CelestialAffixSpec | null;
    overrideName?: string;
  }
): EnemyTemplate | null {
  const arch = CELESTIAL_ARCHETYPE_BY_ID[enemyId];
  if (!arch) return null;

  const scaling = getCelestialFloorScaling(floor, Boolean(opts?.isAscended));
  const mod = opts?.modifierId ? CELESTIAL_MODIFIER_BY_ID[opts.modifierId] : null;
  const affix = opts?.affix ?? null;
  const isGuardian = Boolean(opts?.isFloorGuardian || arch.isBossArchetype);
  const isApex = Boolean(opts?.isApexBoss);
  const isElite = Boolean(opts?.isElite);

  // Smooth endgame curve tuned around Pangaea's Tier 1..12 scaling
  const tierPower = Math.pow(Math.max(1, scaling.tier), 1.48);
  const baseHp = Math.round((130 + tierPower * 44 + scaling.level * 12.5) * scaling.powerMult);
  const baseAtk = Math.round((16 + tierPower * 5.2 + scaling.level * 1.48) * scaling.powerMult);
  const baseMag = Math.round((16 + tierPower * 5.4 + scaling.level * 1.52) * scaling.powerMult);
  const baseDef = Math.round((10 + tierPower * 3.1 + scaling.level * 0.92) * (0.94 + scaling.powerMult * 0.06));
  const baseSpd = Math.round(arch.spdBase + scaling.tier * 2.4 + Math.min(20, floor * 0.45));

  const roleHpMult = isApex ? 1.85 : isGuardian ? 1.5 : isElite ? 1.24 : 1.0;
  const roleOffMult = isApex ? 1.22 : isGuardian ? 1.12 : isElite ? 1.1 : 1.0;
  const roleDefMult = isApex ? 1.18 : isGuardian ? 1.1 : isElite ? 1.08 : 1.0;
  const roleRewardMult = isApex ? 2.4 : isGuardian ? 1.75 : isElite ? 1.35 : 1.0;

  const modHp = mod?.hpMult ?? 1;
  const modOff = mod?.offMult ?? 1;
  const modSpd = mod?.spdBonus ?? 0;
  const modRew = mod?.rewardMult ?? 1;

  const afHp = affix?.hpMult ?? 1;
  const afAtk = affix?.atkMult ?? 1;
  const afMag = affix?.magMult ?? 1;
  const afDef = affix?.defMult ?? 1;
  const afSpd = affix?.spdBonus ?? 0;

  const finalHp = Math.max(40, Math.round(baseHp * arch.hpFactor * roleHpMult * modHp * afHp));
  const finalAtk = Math.max(8, Math.round(baseAtk * arch.atkFactor * roleOffMult * modOff * afAtk));
  const finalMag = Math.max(8, Math.round(baseMag * arch.magFactor * roleOffMult * modOff * afMag));
  const finalDef = Math.max(4, Math.round(baseDef * arch.defFactor * roleDefMult * afDef));
  const finalSpd = Math.max(10, Math.round(baseSpd + modSpd + afSpd));

  const baseXp = Math.round((54 + scaling.level * 5.8 + scaling.tier * 26) * scaling.rewardMult * modRew * roleRewardMult);
  const baseGold = Math.round((28 + scaling.level * 2.7 + scaling.tier * 14) * scaling.rewardMult * modRew * roleRewardMult);

  const displayName =
    opts?.overrideName ??
    (affix && (isGuardian || isElite)
      ? `${arch.name} [${affix.tag}]`
      : isApex
        ? `${arch.name} · Apex Sovereign`
        : arch.name);

  return {
    id: arch.id,
    name: displayName,
    category: 'Myth',
    faction: 'Shattered Spire Celestial Host',
    lore: `${arch.lore}${affix ? ` Empowered by ${affix.tag}.` : ''}`,
    biome: 'japan',
    habitat: 'ruin',
    spawnTime: 'any',
    tier: scaling.tier,
    level: scaling.level,
    isBoss: isGuardian || isApex,
    hp: finalHp,
    atk: finalAtk,
    mag: finalMag,
    def: finalDef,
    spd: finalSpd,
    xpReward: baseXp,
    goldReward: baseGold,
    weakness: arch.weakness,
    resistantElements: arch.resistantElements,
    statusImmunities: isApex ? ['stunned', 'blind'] : isGuardian ? ['stunned'] : undefined,
    signatureSkill: {
      name: affix && (isGuardian || isElite) ? `${arch.signatureSkill.name} · ${affix.tag}` : arch.signatureSkill.name,
      element: affix?.skillElement ?? arch.signatureSkill.element,
      multiplier: Number((arch.signatureSkill.multiplier * (isApex ? 1.12 : isGuardian ? 1.06 : 1)).toFixed(2)),
      appliesStatus: affix?.appliesStatus ?? arch.signatureSkill.appliesStatus,
    },
    bossPhases: isGuardian ? arch.bossPhases : undefined,
  };
}
