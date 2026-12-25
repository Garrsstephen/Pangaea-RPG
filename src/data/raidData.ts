import type { CombatWeatherId, EnemyTemplate } from './combatData';
import type { PersistentRaidState, RaidConsumableTier, RaidIntensity } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import type { ElementType, StatusEffectId } from './classData';
import type { BiomeId } from './worldData';

export interface RaidConsumableDef {
  tier: RaidConsumableTier;
  id: string;
  name: string;
  sprite: SpriteKey;
  bossId: string;
  description: string;
  lore: string;
}

export interface RaidMinionSpec {
  id: string;
  name: string;
  sprite: SpriteKey;
  element: ElementType;
  hpRatioOfBoss: number;
  atkRatio: number;
}

export interface RaidPhaseSpec {
  thresholdPct: number;
  title: string;
  battleCry: string;
  atkMult: number;
  spdBonus: number;
}

export interface RaidWeatherSynergy {
  weatherId: CombatWeatherId;
  blessingTitle: string;
  blessingEffect: string;
  counterElement: ElementType;
}

export interface RaidSkillSpec {
  id: string;
  name: string;
  element: ElementType;
  secondaryElement?: ElementType;
  multiplier: number;
  appliesStatus?: StatusEffectId;
  selfWardPct?: number;
  healBossPct?: number;
  drainsResourcePct?: number;
  debuffStat?: 'atk' | 'mag' | 'def' | 'spd';
  debuffPct?: number;
  /** Deterministic 3-skill rotation slot (0 = Signature, 1 = Tactical + Charge, 2 = Telegraphed Heavy) */
  rotationSlot?: 0 | 1 | 2;
  /** True when this skill is the boss's 1-turn telegraphed Heavy Tank-Buster (mitigated by Guard/Ward Spell or interrupted by Stagger) */
  isTelegraphedHeavy?: boolean;
  /** Explicit telegraph warning text displayed 1 turn before this heavy strike lands */
  telegraphWarning?: string;
  /** Bonus multiplier dealt to hero Wards/Shields on impact (e.g. 2.25 = 2.25x Ward shred) */
  wardShredMult?: number;
  /** Applies N stacks of Armor Fracture (-12% DEF & -5% passive DR cap per stack, max 5) */
  appliesArmorFracture?: number;
  /** Boss raises a reactive stance countered by Armor Break / Cursed / Dispel / Stagger */
  triggersReactiveStance?: 'aegis_bulwark' | 'power_surge';
  /** Applies 2-turn Doom Hex countdown on hero (detonates for 32% Max HP + +25% DMG amp unless cleansed or guarded) */
  appliesDoomHex?: boolean;
  description: string;
}

export interface RaidBossDefinition {
  id: string;
  name: string;
  subtitle: string;
  pantheon: string;
  baseTier: RaidConsumableTier;
  biome: BiomeId;
  sprite: SpriteKey;
  element: ElementType;
  weakness: ElementType;
  resistantElements?: ElementType[];
  immuneElements?: ElementType[];
  statusImmunities?: StatusEffectId[];
  signatureSkill: string;
  signatureEffect: string;
  skills: RaidSkillSpec[];
  shieldGates: number[]; // Descending HP% thresholds (e.g. [75, 45, 20])
  shieldGateHpRatio: number; // Barrier size as ratio of boss max HP
  enrageEveryTurns: number;
  minion: RaidMinionSpec;
  phases: RaidPhaseSpec[];
  weatherSynergy: RaidWeatherSynergy;
  lore: string;
  exclusiveLootTemplateIds: string[];
  baseHpAtTier: number;
  hpVarianceFactor: number; // Internal ±5% tier variation factor
  baseAtkAtTier: number;
  baseMagAtTier: number;
  baseDefAtTier: number;
  baseSpdAtTier: number;
  isInfiniteHp?: boolean;
  isHellThemed?: boolean;
}

export const ASCENSION_RAID_TIER = 12;
export const ASCENSION_RAID_LEVEL = 300;

export const RAID_TIER_HP_BENCHMARKS: Record<RaidConsumableTier, number> = {
  5: 850_000,
  6: 1_850_000,
  7: 4_200_000,
  8: 8_500_000,
  9: 14_000_000,
  10: 20_000_000,
};

export const ASCENSION_RAID_TIER_HP_BENCHMARKS: Record<number, number> = {
  11: 34_000_000,
  12: 52_000_000,
};

// Restructured Tier 5–10 Raid XP scaling up to 750,000 XP at Tier 10 (and 1,650,000 XP at Ascension Tier 12)
export const RAID_TIER_XP_REWARDS: Record<RaidConsumableTier, number> = {
  5: 42_000,
  6: 95_000,
  7: 185_000,
  8: 330_000,
  9: 520_000,
  10: 750_000,
};

export const ASCENSION_RAID_TIER_XP_REWARDS: Record<number, number> = {
  11: 1_150_000,
  12: 1_650_000,
};

export const RAID_CONSUMABLES: Record<RaidConsumableTier, RaidConsumableDef> = {
  5: {
    tier: 5,
    id: 'raid_rune_t5',
    name: 'Tier 5 Raid Summoning Rune',
    sprite: 'item_raid_relic_t5',
    bossId: 'raid_knucker_lyminster',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 5 Global Pantheon Raid Boss (~850,000 HP) onto the pad until defeated.',
    lore: 'An etched black-basalt sistrum rune recovered from sunken river sanctums that calls forth Tier 5 pantheon titans.',
  },
  6: {
    tier: 6,
    id: 'raid_rune_t6',
    name: 'Tier 6 Raid Summoning Rune',
    sprite: 'item_raid_relic_t6',
    bossId: 'raid_wilmington_longman',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 6 Global Pantheon Raid Boss (~1,850,000 HP) onto the pad until defeated.',
    lore: 'Star-bronze astrolabe rune tempered in celestial marble; tears open an astral gate for Tier 6 raid sovereigns.',
  },
  7: {
    tier: 7,
    id: 'raid_rune_t7',
    name: 'Tier 7 Raid Summoning Rune',
    sprite: 'item_raid_relic_t7',
    bossId: 'raid_st_leonards_wyrm',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 7 Global Pantheon Raid Boss (~4,200,000 HP) onto the pad until defeated.',
    lore: 'Iridescent emerald crest-rune humming with high-altitude flame and ancient solar covenants.',
  },
  8: {
    tier: 8,
    id: 'raid_rune_t8',
    name: 'Tier 8 Raid Summoning Rune',
    sprite: 'item_raid_relic_t8',
    bossId: 'raid_wealden_furnace_wraith',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 8 Global Pantheon Raid Boss (~8,500,000 HP) onto the pad until defeated.',
    lore: 'White-hot rune quenched where frost-giants and flame-jötunn forge twilight weapons.',
  },
  9: {
    tier: 9,
    id: 'raid_rune_t9',
    name: 'Tier 9 Raid Summoning Rune',
    sprite: 'item_raid_relic_t9',
    bossId: 'raid_chanctonbury_hart',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 9 Global Pantheon Raid Boss (~14,000,000 HP) onto the pad until defeated.',
    lore: 'Weighted silver judgment rune from the Hall of Two Truths; unseals monumental Tier 9 avatars.',
  },
  10: {
    tier: 10,
    id: 'raid_rune_t10',
    name: 'Tier 10 Raid Summoning Rune',
    sprite: 'item_raid_relic_t10',
    bossId: 'raid_pendragon_twin_wyrms',
    description:
      'Spend at any Act Summoning Pad to bind a Tier 10 Apex Pantheon Raid Boss (~20,000,000 HP · 750,000 XP) onto the pad until defeated.',
    lore: 'Inscribed at the dawn of the world-ocean; manifests the supreme 20M-HP multi-pantheon apex raid guardians.',
  },
};

interface RaidBossSeed {
  id: string;
  name: string;
  subtitle: string;
  pantheon: string;
  baseTier: RaidConsumableTier;
  biome: BiomeId;
  sprite: SpriteKey;
  element: ElementType;
  weakness: ElementType;
  signatureSkill: string;
  signatureEffect: string;
  minionName: string;
  minionSprite: SpriteKey;
  minionElement: ElementType;
  weatherId: CombatWeatherId;
  blessingTitle: string;
  blessingEffect: string;
  lore: string;
  exclusiveLootTemplateIds: string[];
  hpVarianceFactor: number;
  phaseTitles: [string, string, string] | [string, string, string, string];
  phaseCries: [string, string, string] | [string, string, string, string];
  isInfiniteHp?: boolean;
  isHellThemed?: boolean;
  resistantElements?: ElementType[];
  immuneElements?: ElementType[];
  statusImmunities?: StatusEffectId[];
  customSkills?: RaidSkillSpec[];
}

function buildTierStats(tier: RaidConsumableTier): {
  atk: number;
  mag: number;
  def: number;
  spd: number;
  shieldGates: number[];
  shieldGateHpRatio: number;
  enrageEveryTurns: number;
  minionHpRatio: number;
  minionAtkRatio: number;
} {
  switch (tier) {
    case 5:
      return {
        atk: 72,
        mag: 78,
        def: 44,
        spd: 30,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.06,
        enrageEveryTurns: 5,
        minionHpRatio: 0.038,
        minionAtkRatio: 0.80,
      };
    case 6:
      return {
        atk: 98,
        mag: 92,
        def: 62,
        spd: 34,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.062,
        enrageEveryTurns: 5,
        minionHpRatio: 0.036,
        minionAtkRatio: 0.82,
      };
    case 7:
      return {
        atk: 126,
        mag: 122,
        def: 76,
        spd: 42,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.066,
        enrageEveryTurns: 5,
        minionHpRatio: 0.034,
        minionAtkRatio: 0.85,
      };
    case 8:
      return {
        atk: 156,
        mag: 148,
        def: 96,
        spd: 48,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.068,
        enrageEveryTurns: 5,
        minionHpRatio: 0.032,
        minionAtkRatio: 0.88,
      };
    case 9:
      return {
        atk: 188,
        mag: 198,
        def: 114,
        spd: 56,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.072,
        enrageEveryTurns: 5,
        minionHpRatio: 0.030,
        minionAtkRatio: 0.90,
      };
    case 10:
      return {
        atk: 224,
        mag: 234,
        def: 138,
        spd: 64,
        shieldGates: [70, 35],
        shieldGateHpRatio: 0.076,
        enrageEveryTurns: 5,
        minionHpRatio: 0.028,
        minionAtkRatio: 0.94,
      };
  }
}

function hydrateRaidBoss(seed: RaidBossSeed): RaidBossDefinition {
  const st = buildTierStats(seed.baseTier);
  const benchmarkHp = RAID_TIER_HP_BENCHMARKS[seed.baseTier];
  // Deterministic 3-phase structure aligned to 100% -> 70% HP (Shield + Add) -> 35% HP (Apex Shield + Add + Charge)
  const phaseThresholds = [100, 70, 35];
  const resolvedTitles =
    seed.phaseTitles.length >= 3
      ? [
          seed.phaseTitles[0],
          seed.phaseTitles[1],
          seed.phaseTitles[seed.phaseTitles.length - 1],
        ]
      : [seed.phaseTitles[0] ?? 'Phase I', 'Phase II · 70% Barrier', 'Phase III · 35% Apex'];
  const resolvedCries =
    seed.phaseCries.length >= 3
      ? [
          seed.phaseCries[0],
          seed.phaseCries[1],
          seed.phaseCries[seed.phaseCries.length - 1],
        ]
      : [seed.phaseCries[0] ?? '', seed.phaseCries[1] ?? '', seed.phaseCries[2] ?? ''];
  const phases: RaidPhaseSpec[] = phaseThresholds.map((thresholdPct, idx) => ({
    thresholdPct,
    title: resolvedTitles[idx] ?? `Phase ${idx + 1}`,
    battleCry: resolvedCries[idx] ?? '',
    atkMult: idx === 0 ? 1 : idx === 1 ? 1.15 : 1.32,
    spdBonus: idx * 5,
  }));

  const mapElementStatus = (el: ElementType): StatusEffectId => {
    switch (el) {
      case 'fire':
        return 'burning';
      case 'water':
        return 'drenched';
      case 'storm':
        return 'stunned';
      case 'wind':
        return 'slowed';
      case 'blood':
        return 'bleeding';
      case 'curse':
        return 'cursed';
      case 'earth':
        return 'slowed';
      case 'astral':
        return 'cursed';
      case 'physical':
      default:
        return 'bleeding';
    }
  };
  const shortName = seed.name.split(',')[0];
  const secondaryCataclysmEl: ElementType =
    seed.minionElement !== seed.element ? seed.minionElement : seed.element === 'curse' ? 'blood' : 'astral';
  // Deterministic 3-Skill Rotation:
  // [0] Signature Strike -> [1] Tactical Anathema/Bastion (+1T Heavy Charge Telegraph) -> [2] Telegraphed Heavy Cataclysm
  const skills: RaidSkillSpec[] = seed.customSkills && seed.customSkills.length > 0
    ? seed.customSkills
    : [
    {
      id: `${seed.id}_sig`,
      name: seed.signatureSkill,
      element: seed.element,
      multiplier: 1.56,
      appliesStatus: mapElementStatus(seed.element),
      appliesArmorFracture: 1,
      rotationSlot: 0,
      description: `Rotation 1/3: ${seed.signatureEffect} Inflicts +1 Armor Fracture.`,
    },
    {
      id: `${seed.id}_tactical`,
      name: `${shortName}'s Pantheon Anathema`,
      element: 'curse',
      secondaryElement: seed.minionElement,
      multiplier: 1.28,
      appliesStatus: 'cursed',
      selfWardPct: 0.14,
      drainsResourcePct: 0.14,
      debuffStat: 'def',
      debuffPct: 18,
      triggersReactiveStance: seed.baseTier % 2 === 0 ? 'aegis_bulwark' : 'power_surge',
      appliesDoomHex: true,
      rotationSlot: 1,
      description: `Rotation 2/3: Inflicts 2T Doom Hex (Cleanse/Guard!), raises Reactive Stance (Dispel/Armor Break/Curse!) & charges ${shortName} Tank-Buster!`,
    },
    {
      id: `${seed.id}_cataclysm`,
      name: `${shortName} Apex Cataclysm`,
      element: seed.element,
      secondaryElement: secondaryCataclysmEl,
      multiplier: 2.35,
      appliesStatus: mapElementStatus(secondaryCataclysmEl),
      wardShredMult: 2.25,
      appliesArmorFracture: 2,
      rotationSlot: 2,
      isTelegraphedHeavy: true,
      telegraphWarning: `TANK-BUSTER · ${shortName} Apex Cataclysm (${seed.element.toUpperCase()}/${secondaryCataclysmEl.toUpperCase()} · 2.25× Ward Shred + Armor Fracture)! Use Active Guard, Ward Spell, or Stagger!`,
      description: `Rotation 3/3 (Telegraphed Tank-Buster): 235% dual-element strike shredding Wards 2.25× and applying +2 Armor Fracture. Active Guard/Ward Spell halves impact; unguarded hits deal +55% lethal punch!`,
    },
  ];

  return {
    id: seed.id,
    name: seed.name,
    subtitle: seed.subtitle,
    pantheon: seed.pantheon,
    baseTier: seed.baseTier,
    biome: seed.biome,
    sprite: seed.sprite,
    element: seed.element,
    weakness: seed.weakness,
    ...(seed.resistantElements ? { resistantElements: seed.resistantElements } : {}),
    ...(seed.immuneElements ? { immuneElements: seed.immuneElements } : {}),
    ...(seed.statusImmunities ? { statusImmunities: seed.statusImmunities } : {}),
    signatureSkill: seed.signatureSkill,
    signatureEffect: seed.signatureEffect,
    skills,
    shieldGates: seed.isInfiniteHp ? [] : st.shieldGates,
    shieldGateHpRatio: seed.isInfiniteHp ? 0 : st.shieldGateHpRatio,
    enrageEveryTurns: seed.isInfiniteHp ? 1 : st.enrageEveryTurns,
    minion: {
      id: `${seed.id}_minion`,
      name: seed.minionName,
      sprite: seed.minionSprite,
      element: seed.minionElement,
      hpRatioOfBoss: seed.isInfiniteHp ? 0 : st.minionHpRatio,
      atkRatio: st.minionAtkRatio,
    },
    phases,
    weatherSynergy: {
      weatherId: seed.weatherId,
      blessingTitle: seed.blessingTitle,
      blessingEffect: seed.blessingEffect,
      counterElement: seed.weakness,
    },
    lore: seed.lore,
    exclusiveLootTemplateIds: seed.exclusiveLootTemplateIds,
    baseHpAtTier: benchmarkHp,
    hpVarianceFactor: seed.hpVarianceFactor,
    baseAtkAtTier: seed.isInfiniteHp ? Math.round(st.atk * 1.45) : st.atk,
    baseMagAtTier: seed.isInfiniteHp ? Math.round(st.mag * 1.45) : st.mag,
    baseDefAtTier: st.def,
    baseSpdAtTier: st.spd,
    isInfiniteHp: Boolean(seed.isInfiniteHp),
    isHellThemed: Boolean(seed.isHellThemed),
  };
}

const RAID_BOSS_SEEDS: RaidBossSeed[] = [
  // =========================================================================
  // TIER 5 POOL (6 Unique Bosses · ~850,000 HP Pool)
  // =========================================================================
  {
    id: 'raid_knucker_lyminster',
    name: 'Sobek',
    subtitle: 'Egyptian Pantheon · Cataract Lord',
    pantheon: 'Egyptian Pantheon',
    baseTier: 5,
    biome: 'mediterranean',
    sprite: 'raid_knucker_lyminster',
    element: 'water',
    weakness: 'storm',
    signatureSkill: 'Oil Wave',
    signatureEffect: 'Sweeps heroes in Drenched & Cursed Nile cataract surges.',
    minionName: 'Nile Crocodile',
    minionSprite: 'raid_minion_knucker_eft',
    minionElement: 'water',
    weatherId: 'rain',
    blessingTitle: 'Nile Monsoon Dominion',
    blessingEffect: 'Rain empowers Sobek (+15% Water aura); Storm exploits Drenched barriers (+20%).',
    lore: 'Ancient Egyptian crocodile sovereign of fertility, sudden Nile cataracts, and temple-pool vengeance.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_tome', 'raid_t5_knucker_greaves'],
    hpVarianceFactor: 0.98,
    phaseTitles: ['Phase I · Rising Floodgate', 'Phase II · Cataract Bastion', 'Phase III · Wrath of Kom Ombo'],
    phaseCries: [
      'Black Nile silt erupts as Sobek’s armored jaws crest the sanctuary!',
      'Sobek raises a Tidal Salt-Barrier and calls a Nile Crocodile!',
      'Abyssal waters boil around the golden crocodile crown!',
    ],
  },
  {
    id: 'raid_t5_cernunnos_antler',
    name: 'Horned Cernunnos',
    subtitle: 'Celtic Pantheon · Wild Hunt Sovereign',
    pantheon: 'Celtic Pantheon',
    baseTier: 5,
    biome: 'uk',
    sprite: 'cernunnos_boss',
    element: 'earth',
    weakness: 'fire',
    signatureSkill: 'Thorncrown Stampede',
    signatureEffect: 'Rallies spectral oak-roots & torc wards to crush intruders.',
    minionName: 'Stag Hound',
    minionSprite: 'hercynian_boar_boss',
    minionElement: 'earth',
    weatherId: 'rain',
    blessingTitle: 'Albion Canopy Surge',
    blessingEffect: 'Verdant mists deepen Earth armor; Fire burns thorny briars (+20%).',
    lore: 'Horned Celtic lord of beasts and untamed deepwood groves, bearing gold torcs older than Albion kingdoms.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_greaves'],
    hpVarianceFactor: 1.02,
    phaseTitles: ['Phase I · Deepwood Horn', 'Phase II · Living Root-Wall', 'Phase III · Wild Hunt Verdict'],
    phaseCries: [
      'Ancient oak boughs part as Cernunnos steps forward crowned in brass!',
      'Root-shields harden while stag-hounds bay in the bracken!',
      'The Wild Hunt horn shakes every standing stone across the valley!',
    ],
  },
  {
    id: 'raid_t5_minotaur_knossos',
    name: 'Asterion',
    subtitle: 'Minoan Pantheon · Bull-King of Knossos',
    pantheon: 'Greek Pantheon',
    baseTier: 5,
    biome: 'ancient_greece',
    sprite: 'raid_t5_minotaur_knossos',
    element: 'physical',
    weakness: 'astral',
    signatureSkill: 'Iron Charge',
    signatureEffect: 'Gores shields with bronze Minoan axe arcs and labyrinth echoes.',
    minionName: 'Labrys Guard',
    minionSprite: 'spartan_bronze_hoplite',
    minionElement: 'physical',
    weatherId: 'heatwave',
    blessingTitle: 'Aegean Scorched Maze',
    blessingEffect: 'Sun glare fuels Cretan fury; Astral starlight reveals labyrinth traps.',
    lore: 'Monstrous bull-headed sovereign bound beneath the red-pillared labyrinth of Minoan Knossos.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_tome'],
    hpVarianceFactor: 1.01,
    phaseTitles: ['Phase I · Red-Pillar Maze', 'Phase II · Minoan Phalanx', 'Phase III · Labyrinth Collapse'],
    phaseCries: [
      'Hooves drum through winding Knossos stonework!',
      'Asterion raises a bronze maze-wall and whistles a Labrys Guard!',
      'Stone vaults crack beneath unstoppable Cretan wrath!',
    ],
  },
  {
    id: 'raid_t5_hercynian_boar',
    name: 'Moccus',
    subtitle: 'Gaulish Pantheon · Primordial Boar',
    pantheon: 'Celtic Pantheon',
    baseTier: 5,
    biome: 'europe',
    sprite: 'hercynian_boar_boss',
    element: 'earth',
    weakness: 'storm',
    signatureSkill: 'Frost Quake',
    signatureEffect: 'Shreds frontline defense with razor boar tusks and mud shocks.',
    minionName: 'War Boar',
    minionSprite: 'gaul_iron_chieftain',
    minionElement: 'physical',
    weatherId: 'rain',
    blessingTitle: 'Hercynian Mud & Mire',
    blessingEffect: 'Mire thickens hide (+15% Earth DEF); Storm cleaves soaked plates.',
    lore: 'Mythic tusked titan of the unending Hercynian primeval forest spanning ancient Europe.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_greaves'],
    hpVarianceFactor: 0.99,
    phaseTitles: ['Phase I · Bristling Thicket', 'Phase II · Peat-Iron Shield', 'Phase III · Primeval Stampede'],
    phaseCries: [
      'Century-old pines splinter before an armored wall of boar-tusk!',
      'Moccus cakes himself in iron bog-crust while Gaulish war-hounds charge!',
      'Tectonic tusks cleave the forest floor in two!',
    ],
  },
  {
    id: 'raid_t5_nyaminyami',
    name: 'Zambezi Nyaminyami',
    subtitle: 'African Pantheon · Kariba Gorge Wyrm',
    pantheon: 'African Pantheon',
    baseTier: 5,
    biome: 'africa',
    sprite: 'nyaminyami_boss',
    element: 'water',
    weakness: 'fire',
    signatureSkill: 'Frost Wave',
    signatureEffect: 'Drags challengers beneath sacred Zambian river-whirlpools.',
    minionName: 'Rapids Spirit',
    minionSprite: 'astral_naga',
    minionElement: 'water',
    weatherId: 'rain',
    blessingTitle: 'Kariba Monsoon Surge',
    blessingEffect: 'Rains swell the rapids; Solar Fire evaporates river mists.',
    lore: 'Serpent-headed river guardian whose coils turn Kariba Gorge crimson whenever ancestral treaties are broken.',
    exclusiveLootTemplateIds: ['raid_t5_knucker_tome', 'raid_t5_knucker_greaves'],
    hpVarianceFactor: 0.97,
    phaseTitles: ['Phase I · Red Current Crest', 'Phase II · Gorge Whirlwind', 'Phase III · River-Spirit Deluge'],
    phaseCries: [
      'A serpent neck of emerald scales rises above the roaring Zambezi!',
      'Torrential barriers swirl while a Rapids Spirit leaps onto shore!',
      'Sacred gorge waters spiral toward heaven!',
    ],
  },
  {
    id: 'raid_t5_bunyip_billabong',
    name: 'Wanjil Bunyip',
    subtitle: 'Dreamtime Pantheon · Outback Abyssal Beast',
    pantheon: 'Dreamtime Pantheon',
    baseTier: 5,
    biome: 'australia',
    sprite: 'raid_t5_bunyip_billabong',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Hex',
    signatureEffect: 'Inflicts Bleed & Curse from pitch-black outback waterholes.',
    minionName: 'Night Dingo',
    minionSprite: 'uluru_dreamtime_dingo',
    minionElement: 'curse',
    weatherId: 'sandstorm',
    blessingTitle: 'Red-Ochre Billabong Mist',
    blessingEffect: 'Dusk dust hides shadow fangs; Astral light banishes lagoon dread.',
    lore: 'Primeval swamp terror of Dreamtime songlines whose bellow freezes even apex red-ridge predators.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_tome'],
    hpVarianceFactor: 1.03,
    phaseTitles: ['Phase I · Ripples at Dusk', 'Phase II · Sunken Reed-Seal', 'Phase III · Songline Abyss'],
    phaseCries: [
      'A booming howl echoes from beneath black billabong reeds!',
      'Wanjil summons ochre shadows as a Night Dingo prowls the bank!',
      'The waterhole erupts in fangs and ancestral Dreamtime resonance!',
    ],
  },

  // =========================================================================
  // TIER 6 POOL (6 Unique Bosses · ~1,850,000 HP Pool)
  // =========================================================================
  {
    id: 'raid_wilmington_longman',
    name: 'Atlas',
    subtitle: 'Greek Pantheon · Firmament Warden',
    pantheon: 'Greek Pantheon',
    baseTier: 6,
    biome: 'ancient_greece',
    sprite: 'raid_wilmington_longman',
    element: 'earth',
    weakness: 'curse',
    signatureSkill: 'Astral Slam',
    signatureEffect: 'Shakes tectonic marble under the weight of the starry vault.',
    minionName: 'Bronze Automaton',
    minionSprite: 'raid_minion_chalk_ward',
    minionElement: 'earth',
    weatherId: 'thunderstorm',
    blessingTitle: 'Olympian Storm Mandate',
    blessingEffect: 'Tempests harden Titan stone (+15% Earth DEF); Curse pierces the vault (+20%).',
    lore: 'Elder Greek Titan condemned to shoulder the celestial sphere beyond the western Pillars of Hercules.',
    exclusiveLootTemplateIds: ['raid_t6_chalk_treads', 'raid_t6_wilmington_mantle', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 1.03,
    phaseTitles: ['Phase I · Pillars of the West', 'Phase II · Celestial Sphere Aegis', 'Phase III · Equinoctial Sky-Crash'],
    phaseCries: [
      'Marble ridges groan as Atlas lowers the bronze heavens toward the earth!',
      'Star-forged plates seal the Titan while an Olympian Automaton marches!',
      'Both titanic shoulders heave the weight of Olympus!',
    ],
  },
  {
    id: 'raid_t6_talos_cretan',
    name: 'Bronze Talos',
    subtitle: 'Greek Pantheon · Giant of Hephaestus',
    pantheon: 'Greek Pantheon',
    baseTier: 6,
    biome: 'ancient_greece',
    sprite: 'talos_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Nova',
    signatureEffect: 'Radiates furnace-bronze heat waves and ankle-lock slam strikes.',
    minionName: 'Forge Guard',
    minionSprite: 'roman_legion_automaton',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Hephaestan Sun-Kiln',
    blessingEffect: 'Heatwaves superheat bronze armor; Water quenches glowing ichor.',
    lore: 'Automated bronze sentinel forged by Hephaestus to hurl boulders at invading fleets along Aegean shores.',
    exclusiveLootTemplateIds: ['raid_t6_wilmington_mantle', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 0.99,
    phaseTitles: ['Phase I · Coastal Sentinel', 'Phase II · White-Hot Carapace', 'Phase III · Unsealed Ichor Surge'],
    phaseCries: [
      'Thirty-foot bronze heels crush Mediterranean cliffs into dust!',
      'Chestplates glow furnace-orange as a Forge-Automaton deploys!',
      'Pure divine ichor erupts from every seam of the living statue!',
    ],
  },
  {
    id: 'raid_t6_balor_evil_eye',
    name: 'Fomorian Balor',
    subtitle: 'Celtic Pantheon · Lord of the Poisoned Eye',
    pantheon: 'Celtic Pantheon',
    baseTier: 6,
    biome: 'uk',
    sprite: 'balor_boss',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Beam',
    signatureEffect: 'Sweeps lethal scorching blight rays across the battlefield.',
    minionName: 'Sea Reaver',
    minionSprite: 'celtic_woad_raider',
    minionElement: 'curse',
    weatherId: 'thunderstorm',
    blessingTitle: 'Atlantic Gale of Tory',
    blessingEffect: 'Storm winds carry Fomorian hexes; Astral clarity blinds the Blight Eye.',
    lore: 'One-eyed giant king of the Fomorians whose heavy eyelid required four war-chains to hoist before battle.',
    exclusiveLootTemplateIds: ['raid_t6_chalk_treads', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 0.97,
    phaseTitles: ['Phase I · Iron Chains Lifted', 'Phase II · Fomorian Sea-Wall', 'Phase III · Unblinking Gaze'],
    phaseCries: [
      'A blazing lid groans open atop Balor’s scarred brow!',
      'Curse-etched shields rise as a Fomorian Reaver leaps beside him!',
      'Nothing can shelter from the full glare of Tory Island’s doom!',
    ],
  },
  {
    id: 'raid_t6_piasa_thunderbird',
    name: 'Great Piasa',
    subtitle: 'Cahokia Pantheon · Sky-Serpent Bird',
    pantheon: 'North American Pantheon',
    baseTier: 6,
    biome: 'north_america',
    sprite: 'piasa_thunderbird_boss',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Tidal Charge',
    signatureEffect: 'Hurls forked lightning & gale-force wing-cleaves.',
    minionName: 'Sky Falcon',
    minionSprite: 'cahokia_falcon_warrior',
    minionElement: 'storm',
    weatherId: 'thunderstorm',
    blessingTitle: 'Mississippi Tempest Crown',
    blessingEffect: 'Thunderstorms recharge lightning pinions; Earth grounds sky bolts.',
    lore: 'Horned serpent-bird painted across limestone river bluffs, commanding summer squalls from horizon to horizon.',
    exclusiveLootTemplateIds: ['raid_t6_chalk_treads', 'raid_t6_wilmington_mantle'],
    hpVarianceFactor: 1.01,
    phaseTitles: ['Phase I · Limestone Cliff-Shadow', 'Phase II · Copper Tempest Ward', 'Phase III · Horizon-Wide Gale'],
    phaseCries: [
      'Twin antlers spark with violet cloud-lightning above the Mississippi!',
      'A cyclone barrier shields Piasa as a Cahokia Falcon dives!',
      'Every thunderhead across the continent converges on one wingbeat!',
    ],
  },
  {
    id: 'raid_t6_chimera_lycian',
    name: 'Lycian Chimera',
    subtitle: 'Anatolian Pantheon · Mount Chimaera Flame',
    pantheon: 'Greek Pantheon',
    baseTier: 6,
    biome: 'ancient_greece',
    sprite: 'chimera_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Nova',
    signatureEffect: 'Lion fangs, goat-horn shockwaves & viper tails strike in unison.',
    minionName: 'Bronze Viper',
    minionSprite: 'gorgon_aegean_petrifier',
    minionElement: 'curse',
    weatherId: 'heatwave',
    blessingTitle: 'Eternal Chimaera Vents',
    blessingEffect: 'Volcanic heatwaves fan triple flames; Water suffocates the vent.',
    lore: 'Fire-breathing Anatolian apex horror whose subterranean gas vents burn forever across Mediterranean peaks.',
    exclusiveLootTemplateIds: ['raid_t6_wilmington_mantle', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 1.0,
    phaseTitles: ['Phase I · Lion’s Roar', 'Phase II · Goat-Horn Aegis', 'Phase III · Serpent-Tail Nova'],
    phaseCries: [
      'Three sets of glowing eyes narrow amid sulfurous Lycian smoke!',
      'Scorched scales harden while a Gorgon slithers through the ash!',
      'Lion, goat, and dragon unleash a single blinding pillar of fire!',
    ],
  },
  {
    id: 'raid_t6_inti_colossus',
    name: 'Inti Raymi',
    subtitle: 'Andean Pantheon · Cusco Solar Colossus',
    pantheon: 'Andean Pantheon',
    baseTier: 6,
    biome: 'south_america',
    sprite: 'inti_sentinel_boss',
    element: 'fire',
    weakness: 'curse',
    signatureSkill: 'Flame Beam',
    signatureEffect: 'Focuses solid gold temple mirrors into blinding solar arcs.',
    minionName: 'Condor Lancer',
    minionSprite: 'moche_condor_lancer',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Solstice Crown Mirror',
    blessingEffect: 'Clear sun magnifies golden beam plates; Curse eclipses solar discs.',
    lore: 'Hammered sheets of sacred Andean gold animated by Cusco solstice hymns at twelve thousand feet.',
    exclusiveLootTemplateIds: ['raid_t6_chalk_treads', 'raid_t6_wilmington_mantle'],
    hpVarianceFactor: 1.02,
    phaseTitles: ['Phase I · Golden Threshold', 'Phase II · Mirror-Plate Seal', 'Phase III · Zenith Eclipse Beam'],
    phaseCries: [
      'Gold rays flare across high Andean terraces!',
      'Inti locks behind mirrored shields while a Condor Lancer swoops down!',
      'Noon sunlight itself bends into a searing blade!',
    ],
  },

  // =========================================================================
  // TIER 7 POOL (6 Unique Bosses · ~4,200,000 HP Pool)
  // =========================================================================
  {
    id: 'raid_st_leonards_wyrm',
    name: 'Quetzalcoatl',
    subtitle: 'Mesoamerican Pantheon · Wind & Solar Wyrm',
    pantheon: 'Mesoamerican Pantheon',
    baseTier: 7,
    biome: 'north_america',
    sprite: 'raid_st_leonards_wyrm',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Solar Nova',
    signatureEffect: 'Combines blinding solar plasma with turquoise serpent venom.',
    minionName: 'Obsidian Viper',
    minionSprite: 'raid_minion_horsham_adder',
    minionElement: 'earth',
    weatherId: 'heatwave',
    blessingTitle: 'Fifth-Sun Zenith',
    blessingEffect: 'Scorching Sun amplifies solar flares (+15% Fire aura); Water quenches coils (+20%).',
    lore: 'Mesoamerican creator-deity of wind, dawn, and sacred jade—descending from high pyramid temples in gold and emerald plumes.',
    exclusiveLootTemplateIds: ['raid_t7_leek_lance', 'raid_t7_wyrmscale_greaves', 'raid_t7_leonard_venom_focus'],
    hpVarianceFactor: 0.97,
    phaseTitles: [
      'Phase I · Jade-Plume Descent',
      'Phase II · Obsidian Pyramid Ward',
      'Phase III · Teotihuacan Conflagration',
      'Phase IV · Zenith of the Fifth Sun',
    ],
    phaseCries: [
      'Emerald quetzal plumes part the clouds in rings of morning star fire!',
      'Solar jade scales harden as Xibalba Vipers strike from cenote mists!',
      'Pyramid braziers erupt across the sky-serpent’s coils!',
      'The Feathered Serpent unseals blinding cosmic noon!',
    ],
  },
  {
    id: 'raid_t7_fenrir_unbound',
    name: 'Unbound Fenrir',
    subtitle: 'Norse Pantheon · Sun-Devouring Wolf',
    pantheon: 'Norse Pantheon',
    baseTier: 7,
    biome: 'scandinavia',
    sprite: 'fenrir_boss',
    element: 'physical',
    weakness: 'fire',
    signatureSkill: 'Iron Cleave',
    signatureEffect: 'Snaps silken fetters to unleash brutal Bleed & Armor-Break bites.',
    minionName: 'Blood Wolf',
    minionSprite: 'viking_ulfhednar',
    minionElement: 'physical',
    weatherId: 'blizzard',
    blessingTitle: 'Fimbulwinter Howl',
    blessingEffect: 'Blizzard snow chills heroes (+15% Wolf speed); Fire sears frost-matted fur.',
    lore: 'Colossal lupine doom whose lower jaw scrapes earth while his upper fangs rake the stars.',
    exclusiveLootTemplateIds: ['raid_t7_leek_lance', 'raid_t7_wyrmscale_greaves'],
    hpVarianceFactor: 1.03,
    phaseTitles: [
      'Phase I · Snapped Fetters',
      'Phase II · Runic Maw-Guard',
      'Phase III · Bloodmoon Pack Surge',
      'Phase IV · Horizon-Eating Jaws',
    ],
    phaseCries: [
      'Dwarven chains shatter as a mountain-sized wolf steps from the snow!',
      'Frost-forged ribs lock shut while an Ulfhednar rushes through the drift!',
      'Northern lights turn blood-red overhead!',
      'The jaws open wide enough to swallow the sky!',
    ],
  },
  {
    id: 'raid_t7_vrtra_drought',
    name: 'Elder Vritra',
    subtitle: 'Vedic Pantheon · Hoarder of Rivers',
    pantheon: 'Vedic Pantheon',
    baseTier: 7,
    biome: 'asia',
    sprite: 'vrtra_boss',
    element: 'earth',
    weakness: 'storm',
    signatureSkill: 'Earth Slam',
    signatureEffect: 'Walls off sacred rivers behind stone coils and venom clouds.',
    minionName: 'Yaksha Guard',
    minionSprite: 'vedic_yaksha_monk',
    minionElement: 'earth',
    weatherId: 'sandstorm',
    blessingTitle: 'Dammed Cloud-Fortress',
    blessingEffect: 'Dust winds cloak river dams; Storm lightning shatters stone forts (+20%).',
    lore: 'Primordial serpent-asura coiled across mountain passes, holding ninety-nine cloud-fortresses against monsoon thunderbolts.',
    exclusiveLootTemplateIds: ['raid_t7_wyrmscale_greaves', 'raid_t7_leonard_venom_focus'],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Dammed Monsoons',
      'Phase II · Fortress Wall of Vritra',
      'Phase III · Parched Sky Coils',
      'Phase IV · Thunderbolt Reckoning',
    ],
    phaseCries: [
      'Stone coils rise across ninety-nine peaks to hoard every storm!',
      'Asura barriers seal the pass while a Yaksha guards the crest!',
      'Dust chokes the horizon as Vritra constricts the sky!',
      'Only a Vajra-grade strike can shatter the Dragon of Drought!',
    ],
  },
  {
    id: 'raid_t7_camazotz_xibalba',
    name: 'Lord Camazotz',
    subtitle: 'Mesoamerican Pantheon · Night-House Lord',
    pantheon: 'Mesoamerican Pantheon',
    baseTier: 7,
    biome: 'north_america',
    sprite: 'camazotz_boss',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Cleave',
    signatureEffect: 'Slices shadows in total cavern darkness with vampire life-drain.',
    minionName: 'Tomb Jaguar',
    minionSprite: 'jaguar_stalker',
    minionElement: 'curse',
    weatherId: 'rain',
    blessingTitle: 'Underworld Cenote Shroud',
    blessingEffect: 'Cenote gloom boosts vampiric drain; Astral dawnlight pierces the cavern.',
    lore: 'Winged blood-sovereign of the Underworld Bat House whose obsidian wings eclipse the moon over Xibalba.',
    exclusiveLootTemplateIds: ['raid_t7_leek_lance', 'raid_t7_leonard_venom_focus'],
    hpVarianceFactor: 0.99,
    phaseTitles: [
      'Phase I · House of Bats',
      'Phase II · Obsidian Wing-Shroud',
      'Phase III · Midnight Blood-Scythe',
      'Phase IV · Xibalba Eclipse',
    ],
    phaseCries: [
      'Thousands of leather wings scream from submerged limestone caverns!',
      'Camazotz folds into shadow armor as a Bone-Court Jaguar leaps!',
      'Every razor wingtip slices through torchlight!',
      'Total underworld night descends across the battlefield!',
    ],
  },
  {
    id: 'raid_t7_shuten_doji',
    name: 'Shuten Doji',
    subtitle: 'Japanese Pantheon · Crimson Oni King',
    pantheon: 'Japanese Pantheon',
    baseTier: 7,
    biome: 'japan',
    sprite: 'shuten_doji_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Strike',
    signatureEffect: 'Hurls blazing kanabo craters & cursed demonic embers.',
    minionName: 'Oeyama Oni',
    minionSprite: 'oni_iron_kanabo',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Crimson Mountain Revel',
    blessingEffect: 'Scorching embers fuel Oni rage; Pure water breaks demonic intoxication.',
    lore: 'Giant horned lord of Mount Oeyama whose obsidian iron club shattered Kyoto samurai battalions.',
    exclusiveLootTemplateIds: ['raid_t7_leek_lance', 'raid_t7_wyrmscale_greaves'],
    hpVarianceFactor: 1.0,
    phaseTitles: [
      'Phase I · Iron Gate of Oeyama',
      'Phase II · Demon Gourd Barrier',
      'Phase III · Crimson Kanabo Frenzy',
      'Phase IV · Horned King Unleashed',
    ],
    phaseCries: [
      'Drunken laughter thunders down Mount Oeyama’s pine crags!',
      'Flame-seals harden over Oni armor while an Iron Guard charges!',
      'Sparks burst ten fathoms high with every iron club impact!',
      'The Demon-King of Japan drops all restraint!',
    ],
  },
  {
    id: 'raid_t7_torngarsuk_ice',
    name: 'Arctic Torngarsuk',
    subtitle: 'Inuit Pantheon · Polar Sea Sovereign',
    pantheon: 'Inuit Pantheon',
    baseTier: 7,
    biome: 'greenland',
    sprite: 'torngarsuk_boss',
    element: 'water',
    weakness: 'fire',
    signatureSkill: 'Frost Slam',
    signatureEffect: 'Encases challengers in permafrost slow & polar whirlpools.',
    minionName: 'Bone Stalker',
    minionSprite: 'tupilaq_bone_chimera',
    minionElement: 'water',
    weatherId: 'blizzard',
    blessingTitle: 'Polar Auroral Lock',
    blessingEffect: 'Blizzard ice fortifies abyssal frost (+15% Water/DEF); Fire thaws the pack ice.',
    lore: 'Primordial northern sea-spirit commanding polar storms, narwhal ivory, and drifting Greenland glaciers.',
    exclusiveLootTemplateIds: ['raid_t7_wyrmscale_greaves', 'raid_t7_leonard_venom_focus'],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Cracked Pack Ice',
      'Phase II · Ivory Glacier Wall',
      'Phase III · Auroral Maelstrom',
      'Phase IV · Polar Abyssal Wrath',
    ],
    phaseCries: [
      'Greenland icebergs split open around towering abyssal horns!',
      'Crystalline glacial shields lock while a Tupilaq rises from the floe!',
      'Freezing spray and emerald auroras twist together!',
      'Sub-zero tides surge across the polar world!',
    ],
  },

  // =========================================================================
  // TIER 8 POOL (6 Unique Bosses · ~8,500,000 HP Pool)
  // =========================================================================
  {
    id: 'raid_wealden_furnace_wraith',
    name: 'Surtur',
    subtitle: 'Norse Pantheon · Ragnarök Forgelord',
    pantheon: 'Norse Pantheon',
    baseTier: 8,
    biome: 'scandinavia',
    sprite: 'raid_wealden_furnace_wraith',
    element: 'fire',
    weakness: 'earth',
    signatureSkill: 'Flame Cleave',
    signatureEffect: 'Hurls molten Muspelheim magma grates and scorched rune-cinders.',
    minionName: 'Cinder Wolf',
    minionSprite: 'raid_minion_slag_hound',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Muspelheim Furnace Surge',
    blessingEffect: 'Scorching Sun stokes Ragnarök flames (+15% Fire ATK); Earth cracks slag armor (+20%).',
    lore: 'Firstborn fire-jötunn guarding the southern magma frontier of Muspelheim until the final bridge breaks.',
    exclusiveLootTemplateIds: ['raid_t8_iron_grate_bulwark', 'raid_t8_wealden_plate', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 1.04,
    phaseTitles: [
      'Phase I · Bellows of Muspelheim',
      'Phase II · Runeforge Magma Wall',
      'Phase III · Bifrost Ash-Storm',
      'Phase IV · Ragnarök Meltdown',
    ],
    phaseCries: [
      'Black obsidian gates swing wide as Norse twilight embers roar!',
      'Molten grate shields lock while Muspel Cinder-Hounds rush the flank!',
      'Burning sparks fill the Nine Realms as Surtur lifts the sun-bright blade!',
      'Crucible peaks shatter—pure world-ending fire surges forth!',
    ],
  },
  {
    id: 'raid_t8_jormungandr',
    name: 'Midgard Jörmungandr',
    subtitle: 'Norse Pantheon · World-Encircling Serpent',
    pantheon: 'Norse Pantheon',
    baseTier: 8,
    biome: 'scandinavia',
    sprite: 'jormungandr_boss',
    element: 'water',
    weakness: 'storm',
    signatureSkill: 'Oil Wave',
    signatureEffect: 'Floods arenas in corrosive abyssal brine & crushing serpent coils.',
    minionName: 'Abyssal Draugr',
    minionSprite: 'norse_draugr_mariner',
    minionElement: 'water',
    weatherId: 'thunderstorm',
    blessingTitle: 'Ragnarök Sea Swell',
    blessingEffect: 'Storm seas heave World Serpent venom; Mjölnir Storm lightning blasts scales.',
    lore: 'The Midgard Serpent, vast enough to coil around every ocean of Pangaea and bite its own tail.',
    exclusiveLootTemplateIds: ['raid_t8_iron_grate_bulwark', 'raid_t8_wealden_plate'],
    hpVarianceFactor: 0.98,
    phaseTitles: [
      'Phase I · Tail Unclenched',
      'Phase II · Abyssal Scale-Dam',
      'Phase III · Sea-Venom Deluge',
      'Phase IV · Tidal Ragnarök',
    ],
    phaseCries: [
      'A mountain-ridge of barnacled green scales breaches the northern ocean!',
      'World-sea shields close while Draugr Mariners surge off its spine!',
      'Acidic ocean mist blots out the sun!',
      'Midgard trembles as the World Serpent lashes!',
    ],
  },
  {
    id: 'raid_t8_amaru_sovereign',
    name: 'Sky Amaru',
    subtitle: 'Andean Pantheon · Twin-Headed Hail-Dragon',
    pantheon: 'Andean Pantheon',
    baseTier: 8,
    biome: 'south_america',
    sprite: 'amaru_sovereign_boss',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Storm Volley',
    signatureEffect: 'Shatters stone bastions with high-altitude Andean hail and thunder.',
    minionName: 'Cloud Herald',
    minionSprite: 'amaru_cloud_serpent',
    minionElement: 'storm',
    weatherId: 'thunderstorm',
    blessingTitle: 'Cordillera Storm-Bridge',
    blessingEffect: 'Tempest ridges charge twin wyrm heads; Earth breaks aerial resonance.',
    lore: 'Mythic winged puma-serpent bridging Lake Titicaca’s subterranean waters and Andean mountain peaks.',
    exclusiveLootTemplateIds: ['raid_t8_iron_grate_bulwark', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 1.0,
    phaseTitles: [
      'Phase I · Titicaca Breach',
      'Phase II · Hailstone Aegis',
      'Phase III · Rainbow Bridge Arc',
      'Phase IV · Sovereign Storm-Crash',
    ],
    phaseCries: [
      'Twin puma-headed dragon crests erupt through Andean thunderclouds!',
      'Ice-crusted cloud shields lock as a Cloud-Serpent Herald swoops!',
      'Rainbow lightning bridges mountain peaks!',
      'Hailstones the size of monoliths rain across the arena!',
    ],
  },
  {
    id: 'raid_t8_jiuding_general',
    name: 'Taishang Jiuding',
    subtitle: 'Eastern Pantheon · Imperial Bronze Colossus',
    pantheon: 'Eastern Pantheon',
    baseTier: 8,
    biome: 'asia',
    sprite: 'jiuding_general_boss',
    element: 'physical',
    weakness: 'curse',
    signatureSkill: 'Iron Cleave',
    signatureEffect: 'Hurls ritual bronze cauldron shockwaves that stun & cleave armor.',
    minionName: 'Clay Sentinel',
    minionSprite: 'terracotta_sentinel',
    minionElement: 'earth',
    weatherId: 'heatwave',
    blessingTitle: 'Dynastic Bronze Mandate',
    blessingEffect: 'Kiln-heat tempers imperial bronze; Curse erodes ancient sigils.',
    lore: 'Living avatar cast from the Nine Bronze Cauldrons that bound the Mandate of Heaven across all nine provinces.',
    exclusiveLootTemplateIds: ['raid_t8_wealden_plate', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Mandate of Haojing',
      'Phase II · Cauldron Tripod Wall',
      'Phase III · Imperial Dragon Halberd',
      'Phase IV · Nine-Cauldron Resonance',
    ],
    phaseCries: [
      'Bronze war-bells toll as the Nine-Cauldron General marches forth!',
      'Ritual tripod seals harden while a Terracotta Guard deploys!',
      'Heavenly halberd arcs slice the horizon!',
      'All Nine Provinces answer the Sovereign’s call!',
    ],
  },
  {
    id: 'raid_t8_yamata_orochi',
    name: 'Apex Orochi',
    subtitle: 'Japanese Pantheon · Eight-Headed Storm Dragon',
    pantheon: 'Japanese Pantheon',
    baseTier: 8,
    biome: 'japan',
    sprite: 'yamata_orochi_boss',
    element: 'storm',
    weakness: 'fire',
    signatureSkill: 'Storm Strike',
    signatureEffect: 'Strikes from eight storm-serpent heads in rapid multi-element gusts.',
    minionName: 'Shrine Kitsune',
    minionSprite: 'kitsune_shrine_spirit',
    minionElement: 'curse',
    weatherId: 'thunderstorm',
    blessingTitle: 'Izumo Typhoon Awakening',
    blessingEffect: 'Typhoons fuel eight-headed fury; Sacred Flame cauterizes hydra necks.',
    lore: 'Eight-headed, eight-tailed dragon stretching across eight valleys, hiding the Grass-Cutter Blade within its coils.',
    exclusiveLootTemplateIds: ['raid_t8_iron_grate_bulwark', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 0.97,
    phaseTitles: [
      'Phase I · Eight Valleys Stir',
      'Phase II · Susanoo Sake-Ward',
      'Phase III · Eight-Tail Typhoon',
      'Phase IV · Kusanagi Storm-Break',
    ],
    phaseCries: [
      'Eight crimson eyes blaze across eight mist-choked peaks!',
      'Typhoon barriers rise while a Shrine Phantom weaves illusions!',
      'Lightning leaps between all eight dragon jaws!',
      'The Grass-Cutter storm tears the Izumo sky apart!',
    ],
  },
  {
    id: 'raid_t8_apedemak_kush',
    name: 'Meroë Apedemak',
    subtitle: 'African Pantheon · Three-Headed War-Lion',
    pantheon: 'African Pantheon',
    baseTier: 8,
    biome: 'africa',
    sprite: 'apedemak_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Solar Volley',
    signatureEffect: 'Looses blinding Kushite sun-arrows & scorching sandstone roars.',
    minionName: 'Royal Spear',
    minionSprite: 'kandake_royal_spear',
    minionElement: 'physical',
    weatherId: 'sandstorm',
    blessingTitle: 'Kushite Sun-Sand Mastery',
    blessingEffect: 'Sahara gales sharpen lion-war fervor; Water douses solar mane-flames.',
    lore: 'Nubian lion-headed god of war and victory carved along the sacred sandstone pylons of Naqa and Meroë.',
    exclusiveLootTemplateIds: ['raid_t8_wealden_plate', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Sandstone Pylon Roar',
      'Phase II · Nubian Gold Phalanx',
      'Phase III · Three-Headed Conflagration',
      'Phase IV · Sovereign of Naqa',
    ],
    phaseCries: [
      'Desert sandstone cracks beneath a golden-maned war roar!',
      'Solar scales brace the Lion-God as a Kandake Spear-Guard steps out!',
      'Three lion heads breathe blinding Sahara fire!',
      'Meroë’s full imperial fury descends upon the field!',
    ],
  },

  // =========================================================================
  // TIER 9 POOL (6 Unique Bosses · ~14,000,000 HP Pool)
  // =========================================================================
  {
    id: 'raid_chanctonbury_hart',
    name: 'Anubis',
    subtitle: 'Egyptian Underworld · Scale-Master',
    pantheon: 'Egyptian Underworld',
    baseTier: 9,
    biome: 'mediterranean',
    sprite: 'raid_chanctonbury_hart',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Hex',
    signatureEffect: 'Drains Mana/Energy & binds challengers with Cursed + Slowed verdicts.',
    minionName: 'Soul Ammit',
    minionSprite: 'raid_minion_ring_witch',
    minionElement: 'curse',
    weatherId: 'sandstorm',
    blessingTitle: 'Duat Desert Shroud',
    blessingEffect: 'Sandstorm veils Anubis (+15% Curse & evasion); Astral starlight pierces the veil (+20%).',
    lore: 'Jackal-headed Egyptian guardian of tombs and final judgment—commanding the Hall of Two Truths.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_leek_lance', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 0.96,
    phaseTitles: [
      'Phase I · Hall of Two Truths',
      'Phase II · Judgment Seal & Ammit',
      'Phase III · Shadow of the Duat Gate',
      'Phase IV · Final Scales of Ma’at',
    ],
    phaseCries: [
      'Incense and obsidian dust settle as the Jackal-Lord raises the golden scales.',
      'Abyssal linen binds an underworld barrier while Ammit stalks the arena!',
      'Twelve midnight hours converge inside the sunken sandstone chamber!',
      'Every oath and battle scar is weighed against eternity!',
    ],
  },
  {
    id: 'raid_t9_apep_apex',
    name: 'Eternal Apep',
    subtitle: 'Egyptian Underworld · Chaos Serpent',
    pantheon: 'Egyptian Underworld',
    baseTier: 9,
    biome: 'mediterranean',
    sprite: 'apep_boss',
    element: 'curse',
    weakness: 'fire',
    signatureSkill: 'Oil Wave',
    signatureEffect: 'Extinguishes wards while inflicting high-potency Curse & Venom.',
    minionName: 'Shadow Jackal',
    minionSprite: 'anubis_duat_jackal',
    minionElement: 'curse',
    weatherId: 'sandstorm',
    blessingTitle: 'Duat Midnight Tide',
    blessingEffect: 'Sandstorms veil void coils; Dawnfire pierces primeval chaos.',
    lore: 'Primordial serpent of uncreation waiting beyond the western horizon to swallow Ra’s solar barge at the midnight hour.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 1.03,
    phaseTitles: [
      'Phase I · Seventh Hour of Night',
      'Phase II · Void-Scale Bastion',
      'Phase III · Swallowed Horizon',
      'Phase IV · Cataclysm of Isfet',
    ],
    phaseCries: [
      'Stars flicker out above the western dunes as endless obsidian coils rise!',
      'Dark chaos-shields lock while a Duat Jackal lunges out of eclipse!',
      'Daylight itself retreats before the Horizon-Eater!',
      'Pure anti-creation coils strike from every direction!',
    ],
  },
  {
    id: 'raid_t9_yurlunggur',
    name: 'Elder Yurlunggur',
    subtitle: 'Dreamtime Pantheon · Monsoon Creator-Wyrm',
    pantheon: 'Dreamtime Pantheon',
    baseTier: 9,
    biome: 'australia',
    sprite: 'yurlunggur_boss',
    element: 'water',
    weakness: 'earth',
    signatureSkill: 'Tidal Nova',
    signatureEffect: 'Unleashes prismatic lightning-rain & massive Water-Storm cascades.',
    minionName: 'Storm Wandjina',
    minionSprite: 'wandjina_spirit',
    minionElement: 'storm',
    weatherId: 'rain',
    blessingTitle: 'Songline Prismatic Deluge',
    blessingEffect: 'Monsoon rains heal copper coils; Earth anchors lightning floods.',
    lore: 'Copper-scaled Rainbow Serpent of Arnhem Land whose descent carved gorges and unleashed the primordial wet season.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_leek_lance'],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Red Ochre Rain',
      'Phase II · Prismatic Sky-Arch',
      'Phase III ·Arnhem Gorge Flood',
      'Phase IV · Eternal Wet Season',
    ],
    phaseCries: [
      'A shimmering seven-colored arc coils down over crimson outback stone!',
      'Rain-curtain wards flare while a Wandjina Spirit descends from stormclouds!',
      'Dry canyons roar into raging inland seas!',
      'The Rainbow Serpent fills heaven and earth alike!',
    ],
  },
  {
    id: 'raid_t9_gilgamesh_avatar',
    name: 'Gilgamesh',
    subtitle: 'Mesopotamian Pantheon · Two-Thirds Divine Monarch',
    pantheon: 'Mesopotamian Pantheon',
    baseTier: 9,
    biome: 'mediterranean',
    sprite: 'gilgamesh',
    element: 'astral',
    weakness: 'curse',
    signatureSkill: 'Star Strike',
    signatureEffect: 'Combines celestial lapis axe blows with bull-of-heaven shockwaves.',
    minionName: 'Siege Immortal',
    minionSprite: 'assyrian_siege_immortal',
    minionElement: 'physical',
    weatherId: 'thunderstorm',
    blessingTitle: 'Humbaba Cedar Tempest',
    blessingEffect: 'Thunder fuels royal astral might; Curse erodes Uruk’s wall.',
    lore: 'Legendary sovereign of Uruk’s fired-brick walls, tempered by trials against Humbaba and the Bull of Heaven.',
    exclusiveLootTemplateIds: ['raid_t9_leek_lance', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 0.99,
    phaseTitles: [
      'Phase I · Fired-Brick Citadel',
      'Phase II · Lapis Wall of Uruk',
      'Phase III · Bull of Heaven Charge',
      'Phase IV · King of the Four Quarters',
    ],
    phaseCries: [
      'Lapis-inlaid bronze armor gleams above ancient Mesopotamian ramparts!',
      'Royal cedar shields close while an Assyrian Immortal advances!',
      'The ground splits as though struck by the Bull of Heaven!',
      'Two-thirds divine majesty erupts without mercy!',
    ],
  },
  {
    id: 'raid_t9_vajra_ascendant',
    name: 'Indra',
    subtitle: 'Vedic Pantheon · Wielder of the Diamond Bolt',
    pantheon: 'Vedic Pantheon',
    baseTier: 9,
    biome: 'asia',
    sprite: 'vajra_ascendant',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Storm Volley',
    signatureEffect: 'Chains Storm & Astral diamond-bolts that pierce defenses.',
    minionName: 'Solar Garuda',
    minionSprite: 'garuda_solar_raptor',
    minionElement: 'storm',
    weatherId: 'thunderstorm',
    blessingTitle: 'Svarga Monsoon Sovereign',
    blessingEffect: 'Tempests supercharge the Vajra bolt; Earth absorbs heavenly arcs.',
    lore: 'King of the Vedic devas riding six-tusked Airavata across monsoon thunderheads with a diamond thunderbolt.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_leek_lance'],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Cloud-Palace Gates',
      'Phase II · Diamond Vajra Ward',
      'Phase III · Garuda Wing-Storm',
      'Phase IV · Zenith of Svarga',
    ],
    phaseCries: [
      'A hundred forked diamond bolts crack above Himalayan clouds!',
      'Diamond-lattice barriers form while Garuda dives from high sun!',
      'Monsoon winds howl across every peak!',
      'The King of Devas brings down the unguarded sky!',
    ],
  },
  {
    id: 'raid_t9_valkyrie_freyja',
    name: 'Freyja',
    subtitle: 'Norse Pantheon · Lady of Folkvangr',
    pantheon: 'Norse Pantheon',
    baseTier: 9,
    biome: 'scandinavia',
    sprite: 'raid_t9_valkyrie_freyja',
    element: 'astral',
    weakness: 'curse',
    signatureSkill: 'Frost Strike',
    signatureEffect: 'Executes piercing astral spear volleys & radiant wing-wards.',
    minionName: 'Einherjar Guard',
    minionSprite: 'varangian_silver_guard',
    minionElement: 'physical',
    weatherId: 'blizzard',
    blessingTitle: 'Auroral Bifrost Descent',
    blessingEffect: 'Blizzard auroras empower astral spears; Curse darkens silver shields.',
    lore: 'Chosen sovereign of half the slain warriors in Folkvangr, clad in falcon-feathered armor of starlight steel.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 0.98,
    phaseTitles: [
      'Phase I · Falcon-Cloak Arrival',
      'Phase II · Folkvangr Shieldwall',
      'Phase III · Auroral Spear-Rain',
      'Phase IV · Twilight Valkyrie Choir',
    ],
    phaseCries: [
      'Silver feathers scatter beneath a blazing Borealis canopy!',
      'A shimmering shield-seal locks while a Varangian Guard marches!',
      'Spears of starlight fall in dazzling formation!',
      'All of Folkvangr’s steel converges on a single thrust!',
    ],
  },

  // =========================================================================
  // TIER 10 POOL (6 Unique Apex Bosses · ~20,000,000 HP Pool · 750,000 XP)
  // =========================================================================
  {
    id: 'raid_pendragon_twin_wyrms',
    name: 'Abzu Tiamat',
    subtitle: 'Primordial World Pantheon · 20M Apex Raid',
    pantheon: 'Primordial World Pantheon',
    baseTier: 10,
    biome: 'asia',
    sprite: 'raid_pendragon_twin_wyrms',
    element: 'astral',
    weakness: 'curse',
    signatureSkill: 'Oil Nova',
    signatureEffect: 'Alternates Astral Nova & Primordial Curse shockwaves across phases.',
    minionName: 'Abyssal Wyrm',
    minionSprite: 'raid_minion_albion_drake',
    minionElement: 'fire',
    weatherId: 'thunderstorm',
    blessingTitle: 'Primordial Tempest Resonance',
    blessingEffect: 'Tempests charge Cosmic Dragon scales (+15% Astral power); Curse rends fate (+20%).',
    lore: 'Primordial dragoness uniting ancient Mesopotamian star-seas and Eastern imperial heavens—a 20,000,000 HP mythic summit.',
    exclusiveLootTemplateIds: [
      'raid_t10_iron_grate_bulwark',
      'raid_t10_royal_oak_club',
      'raid_t10_leek_lance',
      'raid_t10_pendragon_focus',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.0,
    phaseTitles: [
      'Phase I · Dawn of the Abzu Ocean',
      'Phase II · Astral Nebula Bastion',
      'Phase III · Twin-Pantheon Eclipse',
      'Phase IV · Cataclysm of Creation',
    ],
    phaseCries: [
      'Star-crowned dragon crests pierce the cosmic firmament!',
      'Primordial star-shields lock while Celestial Wyrmlings descend!',
      'Mesopotamian thunder and Eastern dragonfire fuse across the sky!',
      'The 20-million HP Mythic Peak unleashes the Tablet of Destinies!',
    ],
  },
  {
    id: 'raid_t10_baiame_allfather',
    name: 'Allfather Baiame',
    subtitle: 'Dreamtime Pantheon · 20M Apex Creator',
    pantheon: 'Dreamtime Pantheon',
    baseTier: 10,
    biome: 'australia',
    sprite: 'baiame_avatar_boss',
    element: 'astral',
    weakness: 'fire',
    signatureSkill: 'Star Strike',
    signatureEffect: 'Commands star-constellation barrages and crystal-ochre barriers.',
    minionName: 'Red Titan',
    minionSprite: 'yowie_red_ridge_titan',
    minionElement: 'earth',
    weatherId: 'heatwave',
    blessingTitle: 'Southern Cross Alignment',
    blessingEffect: 'Desert heat empowers ancestral crystals; Solar Fire challenges sky-stone.',
    lore: 'First Sky-Father who sang Pangaea’s rivers, songlines, and constellations into waking reality.',
    exclusiveLootTemplateIds: [
      'raid_t10_royal_oak_club',
      'raid_t10_pendragon_focus',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 0.99,
    phaseTitles: [
      'Phase I · Crystal Ochre Throne',
      'Phase II · Songline Firmament Wall',
      'Phase III · Southern Cross Tempest',
      'Phase IV · First Dawn of Creation',
    ],
    phaseCries: [
      'Uluru’s red monoliths resonate like cosmic tuning forks!',
      'Crystal-star wards lock while a Red-Ridge Titan storms out!',
      'Every star in the southern sky turns toward the arena!',
      'The creator’s full 20-million HP resonance shakes Pangaea!',
    ],
  },
  {
    id: 'raid_t10_duat_herald_osiris',
    name: 'Osiris',
    subtitle: 'Egyptian Underworld · 20M Apex Monarch',
    pantheon: 'Egyptian Underworld',
    baseTier: 10,
    biome: 'mediterranean',
    sprite: 'duat_herald',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Strike',
    signatureEffect: 'Shatters mortal endurance with green underworld lotus-blight & hexes.',
    minionName: 'Tomb Sovereign',
    minionSprite: 'zimbabwe_stone_guardian',
    minionElement: 'earth',
    weatherId: 'sandstorm',
    blessingTitle: 'Eternal Nile Rebirth',
    blessingEffect: 'Desert twilight deepens underworld shrouds; Astral truth sunders rebirth.',
    lore: 'Sovereign lord of the dead and green Nile renewal, enthroned beside eternity’s gates.',
    exclusiveLootTemplateIds: [
      'raid_t10_iron_grate_bulwark',
      'raid_t10_pendragon_focus',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Throne of Abydos',
      'Phase II · Emerald Linen Ward',
      'Phase III · Crooks & Flails of Eternity',
      'Phase IV · Unbroken Cycle of Duat',
    ],
    phaseCries: [
      'A royal crook and flail of star-iron glitter in the tomb-chamber!',
      'Undying lotus barriers rise while a Stone Guardian marches!',
      'Centuries of sunken empires echo in one commanding voice!',
      'Mortal time bends before the Sovereign of Rebirth!',
    ],
  },
  {
    id: 'raid_t10_jade_emperor',
    name: 'Jade Emperor',
    subtitle: 'Eastern Pantheon · 20M Celestial Emperor',
    pantheon: 'Eastern Pantheon',
    baseTier: 10,
    biome: 'asia',
    sprite: 'jade_general',
    element: 'astral',
    weakness: 'curse',
    signatureSkill: 'Star Strike',
    signatureEffect: 'Calls orbital jade seals & ten-thousand-sword astral cascades.',
    minionName: 'Jade Dragon',
    minionSprite: 'scythian_gilded_cataphract',
    minionElement: 'physical',
    weatherId: 'thunderstorm',
    blessingTitle: 'Kunlun Cloud-Palace',
    blessingEffect: 'Storms amplify celestial jade; Curse fractures imperial decrees.',
    lore: 'Supreme jade ruler atop the Kunlun Cloud Palace, adjudicating heaven’s thirty-six celestial bureaus.',
    exclusiveLootTemplateIds: [
      'raid_t10_iron_grate_bulwark',
      'raid_t10_leek_lance',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 0.98,
    phaseTitles: [
      'Phase I · Kunlun Cloud-Steps',
      'Phase II · Thirty-Six Bureau Seals',
      'Phase III · Jade-Blade Skyfall',
      'Phase IV · Mandate of Thirty Heavens',
    ],
    phaseCries: [
      'Golden dragon robes sweep across floating jade cloud-terraces!',
      'Imperial edict shields engage while a Gilded Cataphract charges!',
      'Countless astral blades hover across the zenith!',
      'The Celestial Emperor pronounces final judgment!',
    ],
  },
  {
    id: 'raid_t10_odin_allfather',
    name: 'Odin',
    subtitle: 'Norse Pantheon · 20M Apex Wanderer',
    pantheon: 'Norse Pantheon',
    baseTier: 10,
    biome: 'scandinavia',
    sprite: 'raid_t10_odin_allfather',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Storm Thrust',
    signatureEffect: 'Unleashes unavoidable Storm-Astral spear arcs & raven-curses.',
    minionName: 'Huginn Raven',
    minionSprite: 'nordic_runestone_troll',
    minionElement: 'earth',
    weatherId: 'blizzard',
    blessingTitle: 'Yggdrasil Nine-Realm Gale',
    blessingEffect: 'Blizzard sharpens rune-sight; Earth anchors Gungnir’s lightning.',
    lore: 'Lord of Hliðskjálf bearing Gungnir—the rune-carved spear forged by Ivaldi’s sons that never misses its mark.',
    exclusiveLootTemplateIds: [
      'raid_t10_leek_lance',
      'raid_t10_royal_oak_club',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.03,
    phaseTitles: [
      'Phase I · Ravens Over Asgard',
      'Phase II · Yggdrasil Rune-Ward',
      'Phase III · Einherjar Spear-Wall',
      'Phase IV · Gungnir Horizon Fracture',
    ],
    phaseCries: [
      'Two black ravens circle a cloak woven from northern storm-clouds!',
      'Ancient Futhark seals harden while a Runestone Sentinel erupts!',
      'Nine realms shudder beneath unerring spear-fire!',
      'Gungnir arcs across heaven to end the final age!',
    ],
  },
  {
    id: 'raid_t10_huitzilopochtli',
    name: 'Huitzilopochtli',
    subtitle: 'Mesoamerican Pantheon · 20M Apex Sun-God',
    pantheon: 'Mesoamerican Pantheon',
    baseTier: 10,
    biome: 'north_america',
    sprite: 'raid_t10_huitzilopochtli',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Strike',
    signatureEffect: 'Cleaves arenas with blazing turquoise serpent-lightning & solar burns.',
    minionName: 'Sun Champion',
    minionSprite: 'aztec_eagle_champion',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Tenochtitlan Zenith Blaze',
    blessingEffect: 'Blistering Sun empowers turquoise fire; Water cools solar plasma.',
    lore: 'Aztec hummingbird-crowned war sovereign wielding Xiuhcoatl, the living turquoise fire-serpent of the noon sun.',
    exclusiveLootTemplateIds: [
      'raid_t10_royal_oak_club',
      'raid_t10_leek_lance',
      'raid_t10_pendragon_focus',
    ],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Great Temple Brazier',
      'Phase II · Turquoise Scale-Shield',
      'Phase III · Four Hundred Stars Scattered',
      'Phase IV · Xiuhcoatl Solar Supernova',
    ],
    phaseCries: [
      'Obsidian war-horns echo atop sunlit turquoise temple steps!',
      'Solar barriers ignite as an Eagle Sun-Champion enters combat!',
      'Turquoise fire lashes across every horizon like dawn!',
      'The Fifth Sun burns at 20-million HP peak radiance!',
    ],
  },
  {
    id: 'caer_bannog_rabbit',
    name: 'Caer Bannog',
    subtitle: 'Legendary Tier 10 Raid · Killer Rabbit of Caer Bannog',
    pantheon: 'Folklore & Legend Pantheon',
    baseTier: 10,
    biome: 'uk',
    sprite: 'caer_bannog_rabbit',
    element: 'physical',
    weakness: 'fire',
    signatureSkill: 'Curse Slash',
    signatureEffect: 'Bypasses frontline vanguards with brutal execution leaps and Maimed bleeding fangs.',
    minionName: 'Unfortunate Bones',
    minionSprite: 'raid_minion_chalk_ward',
    minionElement: 'physical',
    weatherId: 'blizzard',
    blessingTitle: 'Cave of Caer Bannog Peril',
    blessingEffect: 'Cavern frost accelerates rabbit micro-dashes (+20% SPD); Fire melts permafrost.',
    lore: 'Deceptively small, fluffy white rabbit with blood-stained crimson jaws and glowing red eyes, resting amidst mountains of bones inside the Cave of Caer Bannog.',
    exclusiveLootTemplateIds: [
      'raid_t10_royal_oak_club',
      'raid_t10_leek_lance',
      'raid_t10_pendragon_focus',
    ],
    hpVarianceFactor: 1.04,
    phaseTitles: [
      'Phase I · Look at the Bones!',
      'Phase II · Holy Hand Grenade Counter',
      'Phase III · Gore-Splattered Burrow',
      'Phase IV · Mythic Bloodlust ("That\'s No Ordinary Rabbit!")',
    ],
    phaseCries: [
      'That\'s the most foul, cruel, and bad-tempered rodent you ever set eyes on!',
      'Look at the bones! Look at the bones around its lair!',
      'Quick! Bring up the Holy Hand Grenade of Antioch!',
      'Mythic Bloodlust! That\'s no ordinary rabbit — its eyes blaze crimson at 25% HP!',
    ],
  },
  // =========================================================================
  // ENDGAME INFINITE-HP HELL PORTAL RAID (Australia Outback Abyss)
  // =========================================================================
  {
    id: 'raid_beelzebub',
    name: 'Beelzebub',
    subtitle: 'Lord of the Flies · Seventh Pit of Hell (∞ HP)',
    pantheon: 'Infernal Abyss (Australia Portal)',
    baseTier: 10,
    biome: 'australia',
    sprite: 'raid_beelzebub',
    element: 'curse',
    weakness: 'astral',
    immuneElements: ['fire', 'curse'],
    statusImmunities: ['burning', 'venom', 'cursed'],
    signatureSkill: 'Stone Hex',
    signatureEffect: 'Possesses infinite health (∞ HP) and gains unstoppable Enrage every turn and whenever damage dealt crosses Infernal Fury thresholds. Rewards scale directly with damage dealt before death across the entire game loot pool at 0.5× drop rates.',
    minionName: 'Hellfire Locust Swarm',
    minionSprite: 'crimson_flail_bat',
    minionElement: 'fire',
    weatherId: 'blood_eclipse',
    blessingTitle: 'Seventh Pit Infernal Furnace',
    blessingEffect: 'Beelzebub cannot be slain (∞ HP) and gains Infernal Enrage from every turn elapsed and damage dealt to him. Astral strikes pierce his carapace; Fire and Curse heal naught but flame.',
    lore: 'Through a fractured brimstone archway in the red Australian outback waits Beelzebub, Prince of Demons and Lord of the Flies. No mortal blade can exhaust his infinite abyssal vitality—only the damage carved before his wrath overwhelms you determines your Infernal Reckoning spoils.',
    exclusiveLootTemplateIds: [
      'raid_t10_pendragon_focus',
      'raid_t10_royal_oak_club',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.0,
    isInfiniteHp: true,
    isHellThemed: true,
    customSkills: [
      {
        id: 'raid_beelzebub_swarm',
        name: 'Lord of the Flies · Plague Swarm',
        element: 'curse',
        secondaryElement: 'fire',
        multiplier: 1.72,
        appliesStatus: 'cursed',
        appliesArmorFracture: 1,
        debuffStat: 'def',
        debuffPct: 20,
        rotationSlot: 0,
        description: 'Rotation 1/3: Black chitinous swarms tear at armor, inflicting Cursed, +1 Armor Fracture & -20% DEF (2T).',
      },
      {
        id: 'raid_beelzebub_brimstone',
        name: 'Brimstone Deluge & Abyssal Miasma',
        element: 'fire',
        secondaryElement: 'curse',
        multiplier: 1.85,
        appliesStatus: 'burning',
        drainsResourcePct: 0.16,
        debuffStat: 'atk',
        debuffPct: 18,
        triggersReactiveStance: 'power_surge',
        appliesDoomHex: true,
        rotationSlot: 1,
        description: 'Rotation 2/3: Inflicts 2T Doom Hex & Power Surge (+35% ATK — Dispel/Debuff!) and charges Seventh Pit Tank-Buster!',
      },
      {
        id: 'raid_beelzebub_judgement',
        name: 'Seventh Pit Apocalyptic Maw',
        element: 'fire',
        secondaryElement: 'blood',
        multiplier: 2.55,
        appliesStatus: 'bleeding',
        wardShredMult: 2.25,
        appliesArmorFracture: 2,
        rotationSlot: 2,
        isTelegraphedHeavy: true,
        telegraphWarning: 'TANK-BUSTER · Seventh Pit Apocalyptic Maw (2.25× Ward Shred + Armor Fracture)! Use Active Guard, Ward Spell, or Stagger!',
        description: 'Rotation 3/3 (Telegraphed Tank-Buster): Infernal reckoning shredding Wards 2.25× and fracturing armor. Active Guard/Ward Spell halves impact!',
      },
    ],
    phaseTitles: [
      'Phase I · Seventh Pit Furnace (∞ HP)',
      'Phase II · Brimstone Swarm Escalation',
      'Phase III · Abyssal Sovereign Wrath',
      'Phase IV · Infinite Infernal Overdrive',
    ],
    phaseCries: [
      'A chasm of brimstone yawns beneath the red Australian earth — Beelzebub awakens with infinite health!',
      'Ten thousand black-winged locusts darken the infernal sky as his Enrage climbs!',
      'Brimstone cracks the obsidian floor; every passing turn multiplies his fury!',
      'Stand fast and carve every last point of damage into eternity before hell claims you!',
    ],
  },
  // =========================================================================
  // REGIONAL FOLKLORE RAIDS (Strict Zero-Crossover Pantheon Coverage)
  // =========================================================================
  {
    id: 'raid_t6_prague_golem',
    name: "Maharal's Golem",
    subtitle: 'Bohemian Legend · Animated Vltava Clay Colossus',
    pantheon: 'Bohemian Legend',
    baseTier: 6,
    biome: 'europe',
    sprite: 'prague_golem_boss',
    element: 'earth',
    weakness: 'water',
    signatureSkill: 'Stone Slam',
    signatureEffect: 'Crushes shields with inscribed kabbalistic river-clay shockwaves.',
    minionName: 'Sedlec Iron-Warden',
    minionSprite: 'gaul_iron_chieftain',
    minionElement: 'physical',
    weatherId: 'rain',
    blessingTitle: 'Vltava Kiln-Seal',
    blessingEffect: 'Hardened river-clay bolsters Earth DEF (+15%); Water softens inscribed tablets.',
    lore: 'Towering clay guardian shaped from Vltava riverbanks and awakened by the sacred Emeth inscription in Old Prague.',
    exclusiveLootTemplateIds: ['raid_t6_chalk_treads', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Awakening of the Shem',
      'Phase II · Vltava Brick Bastion',
      'Phase III · Unbound Josefov Fury',
    ],
    phaseCries: [
      'Baked river clay groans alive beneath Prague’s vaulted arches!',
      'Inscribed clay plates lock while an Iron-Warden guards the steps!',
      'The Emeth rune blazes white-hot across the Golem’s brow!',
    ],
  },
  {
    id: 'raid_t5_cacus_aventine',
    name: 'Cacus of the Aventine',
    subtitle: 'Roman Myth · Fire-Breathing Giant of the Seven Hills',
    pantheon: 'Roman Pantheon',
    baseTier: 5,
    biome: 'southern_europe',
    sprite: 'vulcan_titan_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Nova',
    signatureEffect: 'Blankets Roman stone in volcanic smoke and molten breath.',
    minionName: 'Aventine Cohort',
    minionSprite: 'roman_legion_automaton',
    minionElement: 'physical',
    weatherId: 'heatwave',
    blessingTitle: 'Tiber Cave Inferno',
    blessingEffect: 'Volcanic heat fans Roman cavern fire (+15% Fire ATK); Water quenches sulfur smoke.',
    lore: 'Monstrous fire-vomiting son of Vulcan who haunted the caves of Rome’s Aventine Hill in earliest Latin legend.',
    exclusiveLootTemplateIds: ['raid_t5_royal_oak_club', 'raid_t5_knucker_greaves'],
    hpVarianceFactor: 1.0,
    phaseTitles: [
      'Phase I · Smokefilled Aventine Cavern',
      'Phase II · Bronze Legion Blockade',
      'Phase III · Vulcan-Born Conflagration',
    ],
    phaseCries: [
      'Black pitch and volcanic flame roll out from beneath the Aventine!',
      'Iron cohorts interlock shields beside the roaring cavern mouth!',
      'The cavern itself splits apart in molten Roman fury!',
    ],
  },
  {
    id: 'raid_t6_vulcan_etna',
    name: 'Vulcan, Etna Forgelord',
    subtitle: 'Roman Pantheon · Master of the Sicilian Caldera',
    pantheon: 'Roman Pantheon',
    baseTier: 6,
    biome: 'southern_europe',
    sprite: 'mars_champion_boss',
    element: 'fire',
    weakness: 'water',
    signatureSkill: 'Flame Strike',
    signatureEffect: 'Strikes with white-hot Etna anvil-hammers and thunderbolt iron.',
    minionName: 'Palatine Automaton',
    minionSprite: 'roman_legion_automaton',
    minionElement: 'fire',
    weatherId: 'heatwave',
    blessingTitle: 'Caldera Anvil Mastery',
    blessingEffect: 'Etna magma superheats Roman bronze; Water cracks white-hot iron.',
    lore: 'Roman god of sacred forge-fire and volcanoes whose subterranean hammers shake Sicily beneath Mount Etna.',
    exclusiveLootTemplateIds: ['raid_t6_wilmington_mantle', 'raid_t6_iron_grate_bulwark'],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Anvil of the Seven Hills',
      'Phase II · Praetorian Crucible Wall',
      'Phase III · Eruption of Mount Etna',
    ],
    phaseCries: [
      'Sparks fountain skyward as Vulcan steps from the Etna magma vent!',
      'Slag-forged shields harden while a Palatine Automaton marches!',
      'All of Sicily trembles beneath the Forgelord’s final strike!',
    ],
  },
  {
    id: 'raid_t8_koschei_deathless',
    name: 'Koschei the Deathless',
    subtitle: 'Slavic Folklore · Sovereign of the Hidden Needle',
    pantheon: 'Slavic Pantheon',
    baseTier: 8,
    biome: 'eastern_europe',
    sprite: 'koschei_deathless_lich',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Strike',
    signatureEffect: 'Drains vitality with deathless Slavic necromancy and permafrost curses.',
    minionName: 'Boyar Halberdier',
    minionSprite: 'boyar_iron_halberdier',
    minionElement: 'physical',
    weatherId: 'blizzard',
    blessingTitle: 'Buyan Island Soul-Ward',
    blessingEffect: 'Blizzards cloak his hidden soul-needle (+15% Curse); Astral light shatters phylacteries.',
    lore: 'Immortal sorcerer of Russian and Carpathian folklore whose death lies sealed inside a needle within an egg atop Buyan Island.',
    exclusiveLootTemplateIds: ['raid_t8_iron_grate_bulwark', 'raid_t8_wealden_plate', 'raid_t8_royal_oak_club'],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Iron Chains of the Taiga',
      'Phase II · Phylactery Frost-Ward',
      'Phase III · Wrath of the Deathless Tsar',
    ],
    phaseCries: [
      'Twelve iron chains snap as Koschei rises above the frozen steppe!',
      'Ancestral bone shields lock while a Boyar Halberdier advances!',
      'No mortal blade touches his soul unless the hidden needle breaks!',
    ],
  },
  {
    id: 'raid_t10_chernobog_night',
    name: 'Chernobog, Black Sovereign',
    subtitle: 'Slavic Pantheon · 20M Apex Lord of Midnight Fate',
    pantheon: 'Slavic Pantheon',
    baseTier: 10,
    biome: 'eastern_europe',
    sprite: 'chernobog_boss',
    element: 'curse',
    weakness: 'astral',
    signatureSkill: 'Shadow Strike',
    signatureEffect: 'Unleashes abyssal fate-hexes & blood-iron halberd cleaves.',
    minionName: 'Rus Vanguard',
    minionSprite: 'varangian_rus_guard',
    minionElement: 'physical',
    weatherId: 'blizzard',
    blessingTitle: 'Ural Midnight Eclipse',
    blessingEffect: 'Northern winter deepens obsidian hexes; Astral dawn pierces eternal night.',
    lore: 'Slavic deity of dark fate and midnight winter, invoked across the Urals and Baltic forests when twilight swallows the sun.',
    exclusiveLootTemplateIds: [
      'raid_t10_iron_grate_bulwark',
      'raid_t10_leek_lance',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Horizon of the Black God',
      'Phase II · Obsidian Fate-Shield',
      'Phase III · Eclipse Over the Urals',
    ],
    phaseCries: [
      'Every shadow across the steppe lengthens as Chernobog lifts his iron crown!',
      'Obsidian fate-seals close while a Rus Vanguard locks shields!',
      'Unbroken midnight descends across twenty million heartbeats!',
    ],
  },
  {
    id: 'raid_t9_wakinyan_storm',
    name: 'Wakinyan, Winged Thunder',
    subtitle: 'Lakota & Plains Folklore · Sky-Lord of Lightning',
    pantheon: 'North American Pantheon',
    baseTier: 9,
    biome: 'north_america',
    sprite: 'piasa_thunderbird_boss',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Storm Volley',
    signatureEffect: 'Drops relentless forked thunderbolts & gale shocks from black storm clouds.',
    minionName: 'Cahokia Falcon',
    minionSprite: 'cahokia_falcon_warrior',
    minionElement: 'storm',
    weatherId: 'thunderstorm',
    blessingTitle: 'Great Plains Supercell',
    blessingEffect: 'Thunderstorms amplify storm wings (+15% Storm DMG); Earth grounds sky lightning.',
    lore: 'Sacred thunder-spirit of Great Plains legend whose blinking eyes flash sheet lightning and whose wings roll the summer thunder.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_leek_lance', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 1.0,
    phaseTitles: [
      'Phase I · Gathering Black Clouds',
      'Phase II · Cyclonic Pinion Ward',
      'Phase III · Zenith Sky-Thunderer',
    ],
    phaseCries: [
      'Black thunderheads stack miles high above the prairie horizon!',
      'Tempest-wind walls swirl while a Cahokia Falcon dives!',
      'Forked lightning turns midnight into noon across every ridge!',
    ],
  },
  {
    id: 'raid_t9_lusca_bluehole',
    name: 'Abyssal Lusca',
    subtitle: 'Caribbean Folklore · Sovereign of the Blue Holes',
    pantheon: 'Caribbean Pantheon',
    baseTier: 9,
    biome: 'north_america',
    sprite: 'lusca_caribbean_boss',
    element: 'water',
    weakness: 'storm',
    signatureSkill: 'Tidal Nova',
    signatureEffect: 'Pulls vessels under reef whirlpools with Drenched tentacle-slams.',
    minionName: 'Reef Siren',
    minionSprite: 'coral_sea_trench_siren',
    minionElement: 'water',
    weatherId: 'rain',
    blessingTitle: 'Andros Blue Hole Surge',
    blessingEffect: 'Deep-reef tides harden carapace; Storm discharges stun abyssal tentacles.',
    lore: 'Terrifying Bahamian & Antillean sea-monster lurking within sunken limestone blue holes where the ocean inhales whole ships.',
    exclusiveLootTemplateIds: ['raid_t9_chancton_crown', 'raid_t9_chancton_amulet'],
    hpVarianceFactor: 1.02,
    phaseTitles: [
      'Phase I · Whirlpool of Andros',
      'Phase II · Coral Trench Barrier',
      'Phase III · Undertow of the Deep Reef',
    ],
    phaseCries: [
      'A turquoise blue hole yawns wide as colossal tentacles breach the surf!',
      'Limestone reef wards seal while a Siren calls from the current!',
      'The whole Caribbean trench boils upward in crashing walls of water!',
    ],
  },
  {
    id: 'raid_t10_guabancex_storm',
    name: 'Guabancex, Lady of Hurricanes',
    subtitle: 'Taíno Pantheon · 20M Apex Storm-Sovereign',
    pantheon: 'Caribbean Pantheon',
    baseTier: 10,
    biome: 'north_america',
    sprite: 'guabancex_boss',
    element: 'storm',
    weakness: 'earth',
    signatureSkill: 'Storm Volley',
    signatureEffect: 'Sweeps the Caribbean with eye-wall lightning & torrential storm surges.',
    minionName: 'Tempest Herald',
    minionSprite: 'coral_sea_trench_siren',
    minionElement: 'water',
    weatherId: 'thunderstorm',
    blessingTitle: 'Huracán Eye-Wall Crown',
    blessingEffect: 'Hurricanes charge celestial wind fury; Earth anchors against tempest gusts.',
    lore: 'Supreme Taíno deity of hurricanes, earthquakes, and tempest winds reigning over the Antillean seas alongside Guatauva and Coatrisquie.',
    exclusiveLootTemplateIds: [
      'raid_t10_iron_grate_bulwark',
      'raid_t10_pendragon_focus',
      'raid_t10_wealden_plate',
    ],
    hpVarianceFactor: 1.01,
    phaseTitles: [
      'Phase I · Winds of Guatauva',
      'Phase II · Deluge of Coatrisquie',
      'Phase III · Eye of the Eternal Hurricane',
    ],
    phaseCries: [
      'Twin storm-messengers sound as Guabancex rises from the churning Atlantic!',
      'Spinning wall-clouds lock the horizon while abyssal waves surge!',
      'The full twenty-million HP eye-wall of the Caribbean hurricane strikes!',
    ],
  },
];

export const RAID_BOSSES: Record<string, RaidBossDefinition> = Object.fromEntries(
  RAID_BOSS_SEEDS.map((seed) => [seed.id, hydrateRaidBoss(seed)])
);

export const RAID_BOSS_LIST: RaidBossDefinition[] = Object.values(RAID_BOSSES).sort(
  (a, b) => a.baseTier - b.baseTier
);

export const RAID_TIER_BOSS_POOLS: Record<RaidConsumableTier, RaidBossDefinition[]> = {
  5: RAID_BOSS_LIST.filter((b) => b.baseTier === 5 && !b.isInfiniteHp),
  6: RAID_BOSS_LIST.filter((b) => b.baseTier === 6 && !b.isInfiniteHp),
  7: RAID_BOSS_LIST.filter((b) => b.baseTier === 7 && !b.isInfiniteHp),
  8: RAID_BOSS_LIST.filter((b) => b.baseTier === 8 && !b.isInfiniteHp),
  9: RAID_BOSS_LIST.filter((b) => b.baseTier === 9 && !b.isInfiniteHp),
  10: RAID_BOSS_LIST.filter((b) => b.baseTier === 10 && !b.isInfiniteHp),
};

export function rollRandomRaidBossForTier(
  targetTier: RaidConsumableTier,
  excludeBossIds: string[] = []
): RaidBossDefinition {
  const pool = RAID_TIER_BOSS_POOLS[targetTier] ?? RAID_BOSS_LIST;
  const excludeSet = new Set(excludeBossIds);
  const available = pool.filter((b) => !excludeSet.has(b.id));
  const candidates = available.length > 0 ? available : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? RAID_BOSS_LIST[0];
}

export function clampRaidTier(tier: number): RaidConsumableTier {
  const rounded = Math.round(tier);
  if (rounded <= 5) return 5;
  if (rounded >= 10) return 10;
  return rounded as RaidConsumableTier;
}

/**
 * Resolves raid encounter tier within the -1/+1 range around the hero's tier (or rune tier when hero < T5), clamped [5, 10].
 */
export function resolveRaidSummonTier(
  heroTier: number,
  runeTier: RaidConsumableTier,
  offset: -1 | 0 | 1
): RaidConsumableTier {
  const anchor = heroTier >= 5 ? heroTier : runeTier;
  return clampRaidTier(anchor + offset);
}

/**
 * Computes exact multi-million Pantheon Raid HP pool at any targetTier (5–10) with internal ±5% variation.
 */
const EARLY_RAID_TIER_HP_BENCHMARKS: Record<number, number> = {
  1: 22_000,
  2: 68_000,
  3: 185_000,
  4: 440_000,
};

const EARLY_RAID_TIER_XP_REWARDS: Record<number, number> = {
  1: 2_400,
  2: 6_200,
  3: 13_500,
  4: 26_000,
};

export function clampValidRaidEncounterTier(tier: number, maxTier = 10): number {
  return Math.max(1, Math.min(maxTier, Math.round(tier)));
}

/**
 * Automatically calculates the player's current character tier in the background
 * and rolls a Raid encounter strictly within [Player Tier - 1] to [Player Tier + 1]
 * clamped to valid tier bounds [1, 10] — or Apex Tier 12 (Lv.300) when playing an Ascension class.
 */
export function rollAutomatedRaidRuneSummon(
  heroTier: number,
  excludeBossIds: string[] = [],
  rng: () => number = Math.random,
  options?: { isAscended?: boolean }
): {
  bossDef: RaidBossDefinition;
  spawnTier: number;
} {
  if (options?.isAscended) {
    const bossDef = rollRandomRaidBossForTier(10, excludeBossIds);
    return { bossDef, spawnTier: ASCENSION_RAID_TIER };
  }
  const clampedHeroTier = clampValidRaidEncounterTier(heroTier);
  const offsets: (-1 | 0 | 1)[] = [-1, 0, 1];
  const offset = offsets[Math.floor(rng() * offsets.length)];
  const spawnTier = clampValidRaidEncounterTier(clampedHeroTier + offset);
  const poolLookupTier = clampRaidTier(spawnTier);
  const bossDef = rollRandomRaidBossForTier(poolLookupTier, excludeBossIds);
  return { bossDef, spawnTier };
}

export interface RaidIntensitySpec {
  id: RaidIntensity;
  label: string;
  shortLabel: string;
  hpBonusPct: number;
  dmgBonusPct: number;
  hpMult: number;
  dmgMult: number;
  defMult: number;
  spdBonus: number;
  shieldGateRatioMult: number;
  minionHpMult: number;
  enrageIntervalReduction: number;
  xpGoldMult: number;
  guaranteedDrops: number;
  extraDropChance: number;
  mythicGearChance: number;
  secondMythicGearChance: number;
  mythicCollectibleMult: number;
  lootSummary: string;
  currencySummary: string;
  description: string;
  accentHex: string;
}

export const RAID_INTENSITY_ORDER: RaidIntensity[] = ['standard', 'hardened', 'mythic'];

export const RAID_INTENSITY_CONFIG: Record<RaidIntensity, RaidIntensitySpec> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard (+20%)',
    hpBonusPct: 20,
    dmgBonusPct: 20,
    hpMult: 1.2,
    dmgMult: 1.2,
    defMult: 1.0,
    spdBonus: 0,
    shieldGateRatioMult: 1.0,
    minionHpMult: 1.0,
    enrageIntervalReduction: 0,
    xpGoldMult: 1.2,
    guaranteedDrops: 1,
    extraDropChance: 0.7,
    mythicGearChance: 0.0003,
    secondMythicGearChance: 0,
    mythicCollectibleMult: 1,
    lootSummary: '1–2 Ornate Raid Gear · Mythic & Ultra-Mythic Pool',
    currencySummary: '+4–7 Aether Marks',
    description: 'Skirmish intensity: +20% Raid Boss Health & Damage with baseline Ornate spoils alongside Mythic and Ultra-Mythic drop chances.',
    accentHex: '#38BDF8',
  },
  hardened: {
    id: 'hardened',
    label: 'Hardened',
    shortLabel: 'Hardened (+50%)',
    hpBonusPct: 50,
    dmgBonusPct: 50,
    hpMult: 1.5,
    dmgMult: 1.5,
    defMult: 1.2,
    spdBonus: 8,
    shieldGateRatioMult: 1.15,
    minionHpMult: 1.25,
    enrageIntervalReduction: 0,
    xpGoldMult: 1.5,
    guaranteedDrops: 2,
    extraDropChance: 0.55,
    mythicGearChance: 0.0003,
    secondMythicGearChance: 0,
    mythicCollectibleMult: 1,
    lootSummary: '2–3 Ornate Raid Gear · Mythic & Ultra-Mythic Pool',
    currencySummary: '+8–14 Aether Marks',
    description: 'Vanguard intensity: +50% Raid Boss Health & Damage with extra Ornate Raid Gear, Aether Marks, Mythic, and Ultra-Mythic drop chances.',
    accentHex: '#F59E0B',
  },
  mythic: {
    id: 'mythic',
    label: 'Mythic',
    shortLabel: 'Mythic (+250%)',
    hpBonusPct: 250,
    dmgBonusPct: 180,
    hpMult: 3.5,
    dmgMult: 2.8,
    defMult: 1.65,
    spdBonus: 26,
    shieldGateRatioMult: 1.65,
    minionHpMult: 1.85,
    enrageIntervalReduction: 0,
    xpGoldMult: 3.25,
    guaranteedDrops: 4,
    extraDropChance: 0.75,
    mythicGearChance: 0.0003,
    secondMythicGearChance: 0,
    mythicCollectibleMult: 1,
    lootSummary: '4–5 Ornate Raid Gear · Mythic & Ultra-Mythic Pool',
    currencySummary: '+24–36 Aether Marks',
    description: 'Apex Siege intensity: +250% Raid Boss HP, +180% ATK/MAG, +65% DEF & Shield Gates, stronger 5-turn Enrage escalation (+DMG & +Debuff RES) & reinforced Minions.',
    accentHex: '#F43F5E',
  },
};

export function getRaidIntensityConfig(intensity?: RaidIntensity): RaidIntensitySpec {
  if (intensity && RAID_INTENSITY_CONFIG[intensity]) {
    return RAID_INTENSITY_CONFIG[intensity];
  }
  return RAID_INTENSITY_CONFIG.standard;
}

export function computeRaidWorldEventMarks(
  raidTier: number,
  intensity: RaidIntensity = 'standard'
): number {
  const clamped = clampValidRaidEncounterTier(raidTier, ASCENSION_RAID_TIER);
  const tierStep = Math.max(0, Math.floor((clamped - 1) / 3));
  if (intensity === 'mythic') {
    return 24 + tierStep * 4;
  }
  if (intensity === 'hardened') {
    return 8 + tierStep * 2;
  }
  return 4 + tierStep;
}

/**
 * Computes exact Pantheon Raid HP pool at any targetTier (1–12) with internal ±5% variation
 * and active Raid Intensity HP multiplier (+20% / +50% / +250%).
 */
export function computeRaidTierHpPool(
  def: RaidBossDefinition,
  targetTier: number,
  randomRoll = false,
  intensity: RaidIntensity = 'standard'
): number {
  const clamped = clampValidRaidEncounterTier(targetTier, ASCENSION_RAID_TIER);
  const benchmark =
    clamped >= 11
      ? (ASCENSION_RAID_TIER_HP_BENCHMARKS[clamped] ?? ASCENSION_RAID_TIER_HP_BENCHMARKS[12])
      : clamped >= 5
        ? (RAID_TIER_HP_BENCHMARKS[clamped as RaidConsumableTier] ?? 850_000)
        : (EARLY_RAID_TIER_HP_BENCHMARKS[clamped] ?? 22_000);
  const variance = randomRoll ? 0.95 + Math.random() * 0.1 : def.hpVarianceFactor;
  const cfg = getRaidIntensityConfig(intensity);
  return Math.round(benchmark * variance * cfg.hpMult);
}

export const RAID_ENRAGE_INTERVAL_TURNS = 5;
export const RAID_FULL_ENRAGE_STACKS = 5;
export const RAID_STUN_UNSTOPPABLE_TURNS = 3;
export const BOSS_ARMOR_FRACTURE_MAX_STACKS = 5;
export const BOSS_ARMOR_FRACTURE_DEF_LOSS_PCT = 12;

/**
 * Escalating Boss Healing & Ward Suppression Aura active in all Raid & Realm God fights.
 * Reduces player healing & Ward generation by -8% every 3 turns (capped at -72%).
 */
export function computeBossHealWardSuppressionPct(turnNumber: number): number {
  const safeTurn = Math.max(1, Math.floor(turnNumber));
  const steps = Math.floor((safeTurn - 1) / 3);
  return Math.min(72, steps * 8);
}

export function computeRaidEnragePct(enrageStacks: number): number {
  if (enrageStacks <= 0) return 0;
  return Math.min(100, Math.round((enrageStacks / RAID_FULL_ENRAGE_STACKS) * 100));
}

/**
 * Escalating boss Debuff Resistance gained from Enrage stacks (every 5 turns).
 * Capped at 72% so early debuffs land reliably and late-fight bosses harden progressively.
 */
export function computeRaidEnrageDebuffResistPct(
  enrageStacks: number,
  isMythic = false
): number {
  if (enrageStacks <= 0) return 0;
  const perStack = isMythic ? 15 : 12;
  return Math.min(72, enrageStacks * perStack);
}

export function computeRaidMissingHpDamageMultiplier(
  currentHp: number,
  maxHp: number,
  tier: number,
  isInfiniteHp?: boolean
): number {
  if (isInfiniteHp || maxHp <= 0) return 1;
  const clampedHp = Math.max(0, Math.min(maxHp, currentHp));
  const missingRatio = (maxHp - clampedHp) / maxHp;
  if (missingRatio <= 0.005) return 1;
  const maxBonus = tier >= ASCENSION_RAID_TIER ? 1.55 : tier >= 10 ? 1.35 : 0.9;
  return 1 + Math.pow(missingRatio, 1.1) * maxBonus;
}

export function scaleRaidBossForTier(
  bossId: string,
  targetTier: number,
  intensity: RaidIntensity = 'standard'
): EnemyTemplate {
  const def = RAID_BOSSES[bossId] ?? RAID_BOSS_LIST[0];
  const validTier = clampValidRaidEncounterTier(targetTier, ASCENSION_RAID_TIER);
  const cfg = getRaidIntensityConfig(intensity);
  const delta = validTier - def.baseTier;
  const level =
    validTier >= ASCENSION_RAID_TIER
      ? ASCENSION_RAID_LEVEL
      : Math.min(275, Math.max(12, validTier * 25 - 8));
  const scaledHp = computeRaidTierHpPool(def, validTier, false, intensity);
  const baseXp =
    validTier >= 11
      ? (ASCENSION_RAID_TIER_XP_REWARDS[validTier] ?? ASCENSION_RAID_TIER_XP_REWARDS[12])
      : validTier >= 5
        ? (RAID_TIER_XP_REWARDS[validTier as RaidConsumableTier] ?? 750_000)
        : (EARLY_RAID_TIER_XP_REWARDS[validTier] ?? 2_400);
  const xpReward = Math.round(baseXp * cfg.xpGoldMult);
  const sigMult =
    (intensity === 'mythic' ? 1.75 : intensity === 'hardened' ? 1.58 : 1.48) +
    (validTier >= ASCENSION_RAID_TIER ? 0.25 : validTier >= 10 ? 0.2 : 0);
  const t12OffMult =
    validTier >= ASCENSION_RAID_TIER ? 1.58 : validTier === 11 ? 1.44 : validTier >= 10 ? 1.38 : 1;
  const t12DefMult = validTier >= ASCENSION_RAID_TIER ? 1.32 : validTier >= 10 ? 1.15 : 1;
  const t12SpdBonus = validTier >= ASCENSION_RAID_TIER ? 12 : validTier >= 10 ? 6 : 0;
  const baseGold = validTier >= ASCENSION_RAID_TIER ? 18_500 : 750 + validTier * 950;

  return {
    id: def.id,
    name: def.name,
    biome: def.biome,
    tier: validTier,
    category: 'Legend',
    isBoss: true,
    ...(def.isInfiniteHp ? { isInfiniteHp: true } : {}),
    ...(def.isHellThemed ? { isHellThemed: true } : {}),
    level,
    hp: scaledHp,
    atk: Math.max(18, Math.round(def.baseAtkAtTier * Math.pow(1.18, delta) * cfg.dmgMult * t12OffMult)),
    mag: Math.max(18, Math.round(def.baseMagAtTier * Math.pow(1.18, delta) * cfg.dmgMult * t12OffMult)),
    def: Math.max(12, Math.round(def.baseDefAtTier * Math.pow(1.15, delta) * cfg.defMult * t12DefMult)),
    spd: Math.max(10, Math.round(def.baseSpdAtTier + delta * 3 + cfg.spdBonus + t12SpdBonus)),
    weakness: def.weakness,
    ...(def.resistantElements ? { resistantElements: [...def.resistantElements] } : {}),
    ...(def.immuneElements ? { immuneElements: [...def.immuneElements] } : {}),
    ...(def.statusImmunities ? { statusImmunities: [...def.statusImmunities] } : {}),
    xpReward,
    goldReward: Math.round(baseGold * cfg.xpGoldMult),
    signatureSkill: {
      name: def.signatureSkill,
      element: def.element,
      multiplier: sigMult,
    },
    lore: def.lore,
  };
}

export function createInitialRaidState(
  bossId: string,
  targetTier: number,
  intensity: RaidIntensity = 'standard'
): PersistentRaidState {
  const def = RAID_BOSSES[bossId] ?? RAID_BOSS_LIST[0];
  const validTier = clampValidRaidEncounterTier(targetTier, ASCENSION_RAID_TIER);
  const cfg = getRaidIntensityConfig(intensity);
  const scaled = scaleRaidBossForTier(def.id, validTier, intensity);
  const rolledMaxHp = computeRaidTierHpPool(def, validTier, true, intensity);
  const maxShieldGateHp = Math.round(
    rolledMaxHp * Math.min(0.42, def.shieldGateHpRatio * cfg.shieldGateRatioMult)
  );
  const openingShieldGateHp =
    intensity === 'mythic' && !def.isInfiniteHp ? Math.round(maxShieldGateHp * 0.65) : 0;
  return {
    bossId: def.id,
    tier: scaled.tier,
    level: scaled.level,
    raidIntensity: intensity,
    currentHp: rolledMaxHp,
    maxHp: rolledMaxHp,
    currentShieldGateHp: openingShieldGateHp,
    maxShieldGateHp,
    brokenGateThresholds: [],
    enrageStacks: 0,
    turnProgress: 0,
    activeMinionHp: 0,
    activeMinionMaxHp: Math.round(
      rolledMaxHp * Math.min(0.45, def.minion.hpRatioOfBoss * cfg.minionHpMult)
    ),
    activeMinionName: null,
    activeMinionSprite: null,
    attempts: 1,
    totalDamageDealt: 0,
    defeatedCount: 0,
    lastUpdatedAt: Date.now(),
  };
}

/**
 * Rolls an optional unified Raid Summoning Rune drop.
 */
export function rollRaidConsumableDrop(
  enemyTier: number,
  isBoss: boolean,
  isRaid?: boolean
): { tier: RaidConsumableTier; count: number } | null {
  if (enemyTier < 4 && !isRaid && !isBoss) return null;
  const dropChance = isRaid ? 1.0 : isBoss ? 0.55 : enemyTier >= 5 ? 0.22 : 0.08;
  if (Math.random() > dropChance) return null;
  const offsets: (-1 | 0 | 1)[] = [-1, 0, 1];
  const offset = offsets[Math.floor(Math.random() * offsets.length)];
  const rolledTier = clampRaidTier(Math.max(5, enemyTier) + offset);
  return {
    tier: rolledTier,
    count: isRaid ? 2 : 1,
  };
}

