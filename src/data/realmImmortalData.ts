import type { ElementType, StatusEffectId } from './classData';
import type { EnemyTemplate } from './combatData';
import type { BiomeId } from './worldData';
import type { SaveSlotId } from '../utils/saveSystem';

export type OuterRealmId =
  | 'pale_bastion'
  | 'astral_archive'
  | 'valhalla'
  | 'hell'
  | 'uluru'
  | 'hunting_grounds'
  | 'caverns'
  | 'stonehenge'
  | 'overvoid'
  | 'niflheim'
  | 'iron_wood'
  | 'marble_pantheon'
  | 'winter_dark'
  | 'xibalba'
  | 'sanctum'
  | 'the_jade'
  | 'eye_of_the_tempest'
  | 'solar_observatory';

export type ImmortalId =
  | 'immortal_poseidon'
  | 'immortal_odin'
  | 'raid_beelzebub'
  | 'immortal_rainbow_snake'
  | 'immortal_orion'
  | 'immortal_wendigo'
  | 'immortal_nyx'
  | 'immortal_war'
  | 'immortal_dagda'
  | 'immortal_khonsu'
  | 'immortal_ymir'
  | 'immortal_mars'
  | 'immortal_jupiter'
  | 'immortal_krampus'
  | 'immortal_quetzalcoatl'
  | 'immortal_shiva'
  | 'immortal_sun_wukong'
  | 'immortal_thor'
  | 'immortal_huracan'
  | 'immortal_inti';

export interface OuterRealmDef {
  id: OuterRealmId;
  name: string;
  subtitle: string;
  anchorLabel: string;
  anchorBiome: BiomeId;
  /** Physical Portal Anchor coordinates on the 576×338 World Map */
  anchorX: number;
  anchorY: number;
  /** Angle in degrees around the Celestial Overview Ring (-90 = 12 o'clock) */
  ringAngleDeg: number;
  /** Distinct portal VFX theme colors */
  primaryHex: string;
  secondaryHex: string;
  glowHex: string;
  vfxStyle:
    | 'sanctuary_gold'
    | 'starlight_indigo'
    | 'solar_storm'
    | 'infernal_rift'
    | 'prism_dreamtime'
    | 'boreal_crimson'
    | 'void_shadow'
    | 'emerald_ley'
    | 'eclipse_silver'
    | 'glacial_rime'
    | 'martial_bronze'
    | 'imperial_lightning'
    | 'black_ice_ember'
    | 'feathered_jade'
    | 'cosmic_ash'
    | 'cloud_jade'
    | 'tempest_hurricane'
    | 'solar_zenith';
  immortalId: ImmortalId;
  isPinnacle?: boolean;
  linkedTownRealmId?: string;
  portalNodeId: string;
  summary: string;
}

export interface ImmortalSkillSpec {
  id: string;
  name: string;
  element: ElementType;
  multiplier: number;
  hitCount?: number;
  appliesStatus?: StatusEffectId;
  extraStatus?: StatusEffectId;
  drainsResourcePct?: number;
  shredWardPct?: number;
  ignoreDefPct?: number;
  reflectPct?: number;
  selfAtkScalePct?: number;
  healReductionPct?: number;
  critDmgMarkPct?: number;
  stripBuff?: boolean;
  isEnrageWipe?: boolean;
  isTelegraphedHeavy?: boolean;
  telegraphWarning?: string;
  /** Bonus multiplier dealt to hero Wards/Shields on Tank-Buster impact (e.g. 2.25x) */
  wardShredMult?: number;
  /** Applies N stacks of Armor Fracture (-12% DEF & -5% passive DR cap per stack, max 5) */
  appliesArmorFracture?: number;
  /** Realm God raises a reactive stance countered by Armor Break / Cursed / Dispel / Stagger */
  triggersReactiveStance?: 'aegis_bulwark' | 'power_surge';
  /** Applies 2-turn Doom Hex countdown on hero (detonates unless cleansed or guarded) */
  appliesDoomHex?: boolean;
  description: string;
}

export interface ImmortalPhaseState {
  phase: 1 | 2 | 3;
  remainingStabilityPct: number;
  title: string;
  atkMult: number;
  spdBonus: number;
  nextThresholdPct: 70 | 35 | null;
}

/**
 * Resolves deterministic 3-phase Immortal state based on remaining Seal Stability
 * (mirroring 70% and 35% HP phase transitions for infinite-HP Realm Immortals).
 */
export function resolveImmortalSealPhase(
  damageDealt: number,
  sealDamageThreshold: number
): ImmortalPhaseState {
  const safeThreshold = Math.max(1, sealDamageThreshold);
  const pctProgress = Math.min(100, Math.max(0, (damageDealt / safeThreshold) * 100));
  const remainingStabilityPct = Math.max(0, Math.round(100 - pctProgress));
  if (remainingStabilityPct <= 35) {
    return {
      phase: 3,
      remainingStabilityPct,
      title: 'Phase III · 35% Immortal Overdrive',
      atkMult: 1.32,
      spdBonus: 10,
      nextThresholdPct: null,
    };
  }
  if (remainingStabilityPct <= 70) {
    return {
      phase: 2,
      remainingStabilityPct,
      title: 'Phase II · 70% Aegis Surge',
      atkMult: 1.15,
      spdBonus: 5,
      nextThresholdPct: 35,
    };
  }
  return {
    phase: 1,
    remainingStabilityPct,
    title: 'Phase I · Trial Awakening',
    atkMult: 1.0,
    spdBonus: 0,
    nextThresholdPct: 70,
  };
}

export const DAMAGE_PUSH_ULT_MIN_TURNS = 3;
export const DAMAGE_PUSH_ULT_MAX_TURNS = 14;
export const DAMAGE_PUSH_ULT_MIN_DAMAGE = 100_000;
export const DAMAGE_PUSH_ULT_MAX_DAMAGE = 30_000_000;

/**
 * Discrete stepped % of player Max HP thresholds rolled randomly whenever any
 * Dungeon Boss, Raid Boss, or Realm God begins charging an Ultimate.
 */
export const BOSS_ULTIMATE_MAX_HP_THRESHOLDS = [
  50, 100, 200, 300, 400, 500, 600, 750, 1000,
] as const;

export type BossUltimateMaxHpPct = (typeof BOSS_ULTIMATE_MAX_HP_THRESHOLDS)[number];

export const DAMAGE_PUSH_ULT_MIN_HP_PCT: BossUltimateMaxHpPct = BOSS_ULTIMATE_MAX_HP_THRESHOLDS[0];
export const DAMAGE_PUSH_ULT_MAX_HP_PCT: BossUltimateMaxHpPct =
  BOSS_ULTIMATE_MAX_HP_THRESHOLDS[BOSS_ULTIMATE_MAX_HP_THRESHOLDS.length - 1];

export interface BossUltimateSeverityMeta {
  pct: BossUltimateMaxHpPct;
  tierIndex: number;
  /** Normalized 0.0 (50%) -> 1.0 (1000%) intensity scalar for audio & VFX */
  intensity01: number;
  severityLabel: 'SURGE' | 'LETHAL' | 'DEVASTATING' | 'CATACLYSMIC' | 'APOCALYPTIC';
  accentHex: string;
}

export function rollBossUltimateMaxHpPct(): BossUltimateMaxHpPct {
  const idx = Math.floor(Math.random() * BOSS_ULTIMATE_MAX_HP_THRESHOLDS.length);
  return BOSS_ULTIMATE_MAX_HP_THRESHOLDS[idx];
}

export function getBossUltimateSeverityMeta(hpPct: number): BossUltimateSeverityMeta {
  let closestIdx = 0;
  let closestDiff = Math.abs(hpPct - BOSS_ULTIMATE_MAX_HP_THRESHOLDS[0]);
  for (let i = 1; i < BOSS_ULTIMATE_MAX_HP_THRESHOLDS.length; i++) {
    const diff = Math.abs(hpPct - BOSS_ULTIMATE_MAX_HP_THRESHOLDS[i]);
    if (diff < closestDiff) {
      closestDiff = diff;
      closestIdx = i;
    }
  }
  const pct = BOSS_ULTIMATE_MAX_HP_THRESHOLDS[closestIdx];
  const intensity01 = closestIdx / (BOSS_ULTIMATE_MAX_HP_THRESHOLDS.length - 1);
  if (pct >= 750) {
    return { pct, tierIndex: closestIdx, intensity01, severityLabel: 'APOCALYPTIC', accentHex: '#DC2626' };
  }
  if (pct >= 500) {
    return { pct, tierIndex: closestIdx, intensity01, severityLabel: 'CATACLYSMIC', accentHex: '#EF4444' };
  }
  if (pct >= 300) {
    return { pct, tierIndex: closestIdx, intensity01, severityLabel: 'DEVASTATING', accentHex: '#F97316' };
  }
  if (pct >= 100) {
    return { pct, tierIndex: closestIdx, intensity01, severityLabel: 'LETHAL', accentHex: '#F59E0B' };
  }
  return { pct, tierIndex: closestIdx, intensity01, severityLabel: 'SURGE', accentHex: '#FBBF24' };
}

export interface DamagePushEscalationState {
  turnMultiplier: number;
  damageMultiplier: number;
  totalMultiplier: number;
  escalationPct: number;
  escalationTier: number;
}

export interface DamagePushUltimateState {
  turnsSinceLastUlt: number;
  damageSinceLastUlt: number;
  nextTurnThreshold: number;
  nextDamageThreshold: number;
  ultimatesTriggered: number;
  lastTriggerReason: 'turns' | 'damage' | null;
  lastHpPctRolled: BossUltimateMaxHpPct | null;
}

/**
 * Uncapped Damage-Push Trial boss escalation:
 * Every single turn AND every point of damage inflicted on the boss scales the boss's
 * outgoing damage higher across early, mid, and multi-million endgame damage pushes.
 */
export function computeDamagePushEscalation(
  turnsElapsed: number,
  totalDamageInflicted: number
): DamagePushEscalationState {
  const safeTurns = Math.max(0, turnsElapsed);
  const safeDmg = Math.max(0, totalDamageInflicted);
  // Every turn taken increases boss damage: +12% linear per turn + gentle superlinear ramp
  const turnBonus = safeTurns * 0.12 + Math.pow(safeTurns, 1.42) * 0.0085;
  // Every chunk of damage inflicted ramps boss fury smoothly from 10k through 30M+
  const dmgUnits = safeDmg / 100_000;
  const damageBonus =
    safeDmg > 0
      ? Math.log10(1 + safeDmg / 10_000) * 0.18 + Math.sqrt(dmgUnits) * 0.14
      : 0;
  const turnMultiplier = Number((1 + turnBonus).toFixed(3));
  const damageMultiplier = Number((1 + damageBonus).toFixed(3));
  const totalMultiplier = Number(
    (1 + turnBonus + damageBonus + turnBonus * damageBonus * 0.25).toFixed(3)
  );
  const escalationPct = Math.round((totalMultiplier - 1) * 100);
  const escalationTier = Math.max(
    1,
    1 + Math.floor(Math.log2(Math.max(1, totalMultiplier)) * 2.2)
  );
  return {
    turnMultiplier,
    damageMultiplier,
    totalMultiplier,
    escalationPct,
    escalationTier,
  };
}

/**
 * Rolls the next Boss Ultimate triggers for an uncapped Damage-Push Trial:
 * - Between 3 and 14 boss turns since last ultimate, OR
 * - Between 100,000 and 30,000,000 damage inflicted since last ultimate (log-uniform).
 */
export function rollNextDamagePushUltimateThresholds(): {
  nextTurnThreshold: number;
  nextDamageThreshold: number;
} {
  const nextTurnThreshold =
    DAMAGE_PUSH_ULT_MIN_TURNS +
    Math.floor(
      Math.random() * (DAMAGE_PUSH_ULT_MAX_TURNS - DAMAGE_PUSH_ULT_MIN_TURNS + 1)
    );
  const logMin = Math.log(DAMAGE_PUSH_ULT_MIN_DAMAGE);
  const logMax = Math.log(DAMAGE_PUSH_ULT_MAX_DAMAGE);
  const rawDmg = Math.exp(logMin + Math.random() * (logMax - logMin));
  const nextDamageThreshold = Math.max(
    DAMAGE_PUSH_ULT_MIN_DAMAGE,
    Math.min(DAMAGE_PUSH_ULT_MAX_DAMAGE, Math.round(rawDmg / 10_000) * 10_000)
  );
  return { nextTurnThreshold, nextDamageThreshold };
}

export function createInitialDamagePushUltimateState(): DamagePushUltimateState {
  const { nextTurnThreshold, nextDamageThreshold } = rollNextDamagePushUltimateThresholds();
  return {
    turnsSinceLastUlt: 0,
    damageSinceLastUlt: 0,
    nextTurnThreshold,
    nextDamageThreshold,
    ultimatesTriggered: 0,
    lastTriggerReason: null,
    lastHpPctRolled: null,
  };
}

/**
 * Rolls a stepped Boss Ultimate strike potency from [50, 100, 200, 300, 400, 500, 600, 750, 1000]% Max HP.
 */
export function rollDamagePushUltimateMaxHpPct(): BossUltimateMaxHpPct {
  return rollBossUltimateMaxHpPct();
}

export function formatCompactDamagePushValue(val: number): string {
  const n = Math.max(0, Math.floor(val));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

/**
 * Resolves the deterministic 3-step rotation for any of the 17 Realm Immortals:
 * - Turn % 3 === 1 -> Skill 1 (Primary Art)
 * - Turn % 3 === 2 -> Skill 2 (Disruption Art + 1-turn Heavy Telegraph Charge)
 * - Turn % 3 === 0 -> Telegraphed Heavy Strike (Overcharged Signature Cataclysm, 2.35x unless Guarded/Warded/Staggered)
 * - In uncapped Damage-Push Trials (`opts.isDamagePush === true`), there is NO turn cap wipe:
 *   boss damage escalates every turn and per damage inflicted, and Skill 3 unleashes dynamically
 *   as a 50–100% Max HP Realm Ultimate every 3–14 boss turns or 100k–30M damage inflicted.
 */
export function getImmortalRotationSkill(
  def: ImmortalEncounterDef,
  turnNumber: number,
  opts?: { isDamagePush?: boolean }
): {
  skill: ImmortalSkillSpec;
  rotationSlot: 0 | 1 | 2;
  isTelegraphedHeavy: boolean;
  chargesTelegraphForNextTurn: boolean;
  nextHeavySkillName: string;
} {
  const isDamagePush = Boolean(opts?.isDamagePush);
  const heavyName = `${def.skills[0].name} (Overcharged Cataclysm)`;
  if (!isDamagePush && turnNumber >= def.enrageTurn) {
    return {
      skill: def.skills[2],
      rotationSlot: 2,
      isTelegraphedHeavy: true,
      chargesTelegraphForNextTurn: false,
      nextHeavySkillName: def.skills[2].name,
    };
  }
  const slot = ((Math.max(1, turnNumber) - 1) % 3) as 0 | 1 | 2;
  const cycleIndex = Math.floor(Math.max(0, turnNumber - 1) / 3);
  if (slot === 0) {
    return {
      skill: {
        ...def.skills[0],
        appliesArmorFracture: turnNumber >= 4 ? 1 : undefined,
      },
      rotationSlot: 0,
      isTelegraphedHeavy: false,
      chargesTelegraphForNextTurn: false,
      nextHeavySkillName: heavyName,
    };
  }
  if (slot === 1) {
    const reactiveStance: 'aegis_bulwark' | 'power_surge' =
      cycleIndex % 2 === 0 ? 'aegis_bulwark' : 'power_surge';
    return {
      skill: {
        ...def.skills[1],
        triggersReactiveStance: reactiveStance,
        appliesDoomHex: true,
      },
      rotationSlot: 1,
      isTelegraphedHeavy: false,
      chargesTelegraphForNextTurn: true,
      nextHeavySkillName:
        !isDamagePush && turnNumber + 1 >= def.enrageTurn ? def.skills[2].name : heavyName,
    };
  }
  // Slot 2: Telegraphed Heavy Tank-Buster Strike
  const basePrimary = def.skills[0];
  const heavySkill: ImmortalSkillSpec = {
    ...basePrimary,
    id: `${basePrimary.id}_telegraphed_heavy`,
    name: heavyName,
    multiplier: Number(Math.max(2.35, basePrimary.multiplier * 1.4).toFixed(2)),
    hitCount: 1,
    shredWardPct: Math.max(basePrimary.shredWardPct ?? 0, 35),
    wardShredMult: 2.25,
    appliesArmorFracture: 2,
    isTelegraphedHeavy: true,
    telegraphWarning: `TANK-BUSTER · ${def.name} charges ${heavyName} (2.25× Ward Shred + Armor Fracture)! Use Active Guard, Ward Spell, or Stagger!`,
    description: `Telegraphed Tank-Buster (3/3): Overcharged ${basePrimary.element.toUpperCase()} strike shredding Wards 2.25× & applying +2 Armor Fracture. Active Guard/Ward Spell halves impact; unguarded hits deal +55% lethal punch!`,
  };
  return {
    skill: heavySkill,
    rotationSlot: 2,
    isTelegraphedHeavy: true,
    chargesTelegraphForNextTurn: false,
    nextHeavySkillName: heavyName,
  };
}

export interface ImmortalEncounterDef {
  id: ImmortalId;
  realmKey: OuterRealmId | 'atlantis' | 'iceland';
  realmName: string;
  name: string;
  title: string;
  biome: BiomeId;
  element: ElementType;
  weakness: ElementType;
  resistantElements: ElementType[];
  statusImmunities: StatusEffectId[];
  enrageTurn: 8 | 9 | 10;
  sealDamageThreshold: number;
  tier: number;
  level: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  accentHex: string;
  lore: string;
  skills: [ImmortalSkillSpec, ImmortalSkillSpec, ImmortalSkillSpec];
}

// =============================================================================
// 16 OUTER REALMS ARRANGED AROUND THE CELESTIAL OVERVIEW RING
// =============================================================================

export const OUTER_REALM_DEFS: OuterRealmDef[] = [
  {
    id: 'niflheim',
    name: "Niflheim's Abyss",
    subtitle: 'Glacial Frost-Blue Rime Vortex',
    anchorLabel: 'Greenland Anchor',
    anchorBiome: 'greenland',
    anchorX: 151,
    anchorY: 28,
    ringAngleDeg: -101.25,
    primaryHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    glowHex: '#0284C7',
    vfxStyle: 'glacial_rime',
    immortalId: 'immortal_ymir',
    portalNodeId: 'portal-realm-niflheim',
    summary:
      'A primordial abyss of rime-ice tethered to Greenland. Houses Ymir, Father of Frost-Giants.',
  },
  {
    id: 'pale_bastion',
    name: 'The Pale Bastion',
    subtitle: 'Endgame Pinnacle · Alabaster & Runic Gold',
    anchorLabel: 'Iceland Threshold Anchor',
    anchorBiome: 'iceland',
    anchorX: 196,
    anchorY: 28,
    ringAngleDeg: -78.75,
    primaryHex: '#F5F3DF',
    secondaryHex: '#D4A24C',
    glowHex: '#34D399',
    vfxStyle: 'sanctuary_gold',
    immortalId: 'immortal_war',
    isPinnacle: true,
    linkedTownRealmId: 'realm_pale_bastion',
    portalNodeId: 'portal-to-pale-bastion',
    summary:
      'Endgame Pinnacle Citadel housing the Astral Awakening Altar (+3 Ultra-Mythic ranks), Tier 10 Ascension Respec, DPS Training Dummy, Crafting Bench, Class-Line Loadouts, and War (1st Horseman).',
  },
  {
    id: 'valhalla',
    name: 'Valhalla',
    subtitle: 'Solar-Gold Storm Portal',
    anchorLabel: 'Scandinavia Anchor',
    anchorBiome: 'scandinavia',
    anchorX: 245,
    anchorY: 26,
    ringAngleDeg: -56.25,
    primaryHex: '#FBBF24',
    secondaryHex: '#FEF08A',
    glowHex: '#38BDF8',
    vfxStyle: 'solar_storm',
    immortalId: 'immortal_odin',
    portalNodeId: 'portal-realm-valhalla',
    summary:
      'Hall of the Slain suspended in golden lightning above Scandinavia. Houses Odin, the All-Father.',
  },
  {
    id: 'winter_dark',
    name: 'Winter-Dark',
    subtitle: 'Black-Ice & Blood-Ember Birch-Shadow Portal',
    anchorLabel: 'Eastern Europe & Russia Anchor',
    anchorBiome: 'eastern_europe',
    anchorX: 318,
    anchorY: 36,
    ringAngleDeg: -33.75,
    primaryHex: '#E11D48',
    secondaryHex: '#7DD3FC',
    glowHex: '#881337',
    vfxStyle: 'black_ice_ember',
    immortalId: 'immortal_krampus',
    portalNodeId: 'portal-realm-winter-dark',
    summary:
      'A nocturnal birch-forest realm of black ice and crimson embers. Houses Krampus, Shadow of Solstice.',
  },
  {
    id: 'astral_archive',
    name: 'Astral Archive',
    subtitle: 'Indigo-Gold Starlight Vortex',
    anchorLabel: 'Japan Anchor',
    anchorBiome: 'japan',
    anchorX: 410,
    anchorY: 58,
    ringAngleDeg: -11.25,
    primaryHex: '#6366F1',
    secondaryHex: '#FBBF24',
    glowHex: '#A855F7',
    vfxStyle: 'starlight_indigo',
    immortalId: 'immortal_orion',
    linkedTownRealmId: 'realm_astral_spire',
    portalNodeId: 'portal-to-astral-spire',
    summary:
      'Led by Aquarius, housing the Celestial Spire climbing trials, the Astral Constellation Web, and Orion, Celestial Hunter.',
  },
  {
    id: 'the_jade',
    name: 'The Jade',
    subtitle: 'Luminous Imperial-Jade & Cloud-Gold Portal',
    anchorLabel: 'Mainland Asia Anchor',
    anchorBiome: 'asia',
    anchorX: 372,
    anchorY: 88,
    ringAngleDeg: 11.25,
    primaryHex: '#10B981',
    secondaryHex: '#FBBF24',
    glowHex: '#A7F3D0',
    vfxStyle: 'cloud_jade',
    immortalId: 'immortal_sun_wukong',
    portalNodeId: 'portal-realm-the-jade',
    summary:
      'Celestial cloud-court of the Eastern Immortals tethered to Mainland Asia. Houses Sun Wukong, the Great Sage.',
  },
  {
    id: 'sanctum',
    name: 'Sanctum',
    subtitle: 'Violet & Saffron Cosmic Ash/Fire Vortex',
    anchorLabel: 'India Anchor',
    anchorBiome: 'asia',
    anchorX: 332,
    anchorY: 98,
    ringAngleDeg: 33.75,
    primaryHex: '#9333EA',
    secondaryHex: '#F97316',
    glowHex: '#FDE047',
    vfxStyle: 'cosmic_ash',
    immortalId: 'immortal_shiva',
    portalNodeId: 'portal-realm-sanctum',
    summary:
      'Sacred lotus-cremation plane of cosmic ash and fire tethered to India. Houses Shiva, Lord of the Tandava.',
  },
  {
    id: 'hell',
    name: 'Hell (The Pit of Ash & Flies)',
    subtitle: 'Molten Crimson-Obsidian Infernal Rift',
    anchorLabel: 'Australia — Infernal Rift Anchor',
    anchorBiome: 'australia',
    anchorX: 369,
    anchorY: 171,
    ringAngleDeg: 56.25,
    primaryHex: '#EF4444',
    secondaryHex: '#F97316',
    glowHex: '#7F1D1D',
    vfxStyle: 'infernal_rift',
    immortalId: 'raid_beelzebub',
    portalNodeId: 'portal-beelzebub-hell',
    summary:
      'Seventh Pit of Brimstone beneath the red Australian outback. Houses Beelzebub, The Fly Demon.',
  },
  {
    id: 'uluru',
    name: 'The Uluru Dreaming Arena',
    subtitle: 'Ochre & Iridescent Prism Dreamtime Vortex',
    anchorLabel: 'Australia — Songline Monolith Anchor',
    anchorBiome: 'australia',
    anchorX: 374,
    anchorY: 185,
    ringAngleDeg: 78.75,
    primaryHex: '#D97706',
    secondaryHex: '#EC4899',
    glowHex: '#22D3EE',
    vfxStyle: 'prism_dreamtime',
    immortalId: 'immortal_rainbow_snake',
    portalNodeId: 'portal-realm-uluru',
    summary:
      'Dreamtime prism sanctuary carved into Australia’s crimson monolith. Houses The Rainbow Serpent.',
  },
  {
    id: 'overvoid',
    name: 'Overvoid',
    subtitle: 'Silver-Crescent Cosmic Eclipse Portal',
    anchorLabel: 'Mediterranean, Egypt & Sumer Anchor',
    anchorBiome: 'mediterranean',
    anchorX: 278,
    anchorY: 96,
    ringAngleDeg: 101.25,
    primaryHex: '#E2E8F0',
    secondaryHex: '#94A3B8',
    glowHex: '#475569',
    vfxStyle: 'eclipse_silver',
    immortalId: 'immortal_khonsu',
    portalNodeId: 'portal-realm-overvoid',
    summary:
      'An eclipsed astral void suspended above the Nile and Sumer. Houses Khonsu, Celestial Time-Traveler.',
  },
  {
    id: 'caverns',
    name: 'The Crypt',
    subtitle: 'Deep Void-Violet Shadow Rift',
    anchorLabel: 'Central Africa Anchor',
    anchorBiome: 'africa',
    anchorX: 245,
    anchorY: 144,
    ringAngleDeg: 123.75,
    primaryHex: '#7C3AED',
    secondaryHex: '#E879F9',
    glowHex: '#4C1D95',
    vfxStyle: 'void_shadow',
    immortalId: 'immortal_nyx',
    portalNodeId: 'portal-realm-caverns',
    summary:
      'Subterranean starless caverns beneath Central Africa. Houses Nyx, Primordial Goddess of Night.',
  },
  {
    id: 'xibalba',
    name: 'Xibalba',
    subtitle: 'Jade & Solar-Gold Feathered Serpent Vortex',
    anchorLabel: 'Central America Anchor',
    anchorBiome: 'south_america',
    anchorX: 120,
    anchorY: 174,
    ringAngleDeg: 146.25,
    primaryHex: '#10B981',
    secondaryHex: '#F59E0B',
    glowHex: '#34D399',
    vfxStyle: 'feathered_jade',
    immortalId: 'immortal_quetzalcoatl',
    portalNodeId: 'portal-realm-xibalba',
    summary:
      'Solar-pyramid underworld gateway anchored to Yucatán. Houses Quetzalcoatl, the Feathered Serpent.',
  },
  {
    id: 'eye_of_the_tempest',
    name: 'The Eye of the Tempest',
    subtitle: 'Violet-Lightning Super-Hurricane Vortex',
    anchorLabel: 'Caribbean — Barbados Reefs Anchor',
    anchorBiome: 'north_america',
    anchorX: 102,
    anchorY: 122,
    ringAngleDeg: 157.5,
    primaryHex: '#818CF8',
    secondaryHex: '#E879F9',
    glowHex: '#4F46E5',
    vfxStyle: 'tempest_hurricane',
    immortalId: 'immortal_huracan',
    portalNodeId: 'portal-realm-eye-of-the-tempest',
    summary:
      'Caldera of howling gale-winds & purple lightning hovering above the sunken Caribbean shipwrecks. Houses Huracán, Lord of Wind & Fire.',
  },
  {
    id: 'solar_observatory',
    name: 'The Solar Observatory',
    subtitle: 'Blazing Golden Armillary Sun-Beam Vortex',
    anchorLabel: 'South America — Patagonia Anchor',
    anchorBiome: 'south_america',
    anchorX: 122,
    anchorY: 186,
    ringAngleDeg: 135,
    primaryHex: '#FACC15',
    secondaryHex: '#F97316',
    glowHex: '#FEF08A',
    vfxStyle: 'solar_zenith',
    immortalId: 'immortal_inti',
    portalNodeId: 'portal-realm-solar-observatory',
    summary:
      'High-altitude Andean sky sanctuary ringed by rotating golden sun-mirrors. Houses Inti, Sovereign of the Blazing Sun.',
  },
  {
    id: 'hunting_grounds',
    name: 'The Hunting Grounds',
    subtitle: 'Crimson-Lunar Boreal Mist Portal',
    anchorLabel: 'North America Anchor',
    anchorBiome: 'north_america',
    anchorX: 84,
    anchorY: 74,
    ringAngleDeg: 168.75,
    primaryHex: '#DC2626',
    secondaryHex: '#FCA5A5',
    glowHex: '#94A3B8',
    vfxStyle: 'boreal_crimson',
    immortalId: 'immortal_wendigo',
    portalNodeId: 'portal-realm-hunting-grounds',
    summary:
      'Blood-moon spruce wilds of North America where the eternal hunt never ceases. Houses The Wendigo.',
  },
  {
    id: 'stonehenge',
    name: 'Ring of Brodgar',
    subtitle: 'Emerald & Gold Megalithic Ley Vortex',
    anchorLabel: 'Albion — Caledonia Anchor',
    anchorBiome: 'uk',
    anchorX: 202,
    anchorY: 59,
    ringAngleDeg: -168.75,
    primaryHex: '#10B981',
    secondaryHex: '#D4A24C',
    glowHex: '#6EE7B7',
    vfxStyle: 'emerald_ley',
    immortalId: 'immortal_dagda',
    portalNodeId: 'portal-realm-stonehenge',
    summary:
      'Ancient megalithic ley-nexus anchored in Caledonia. Houses The Dagda, Earth-Father of the Tuatha Dé Danann.',
  },
  {
    id: 'iron_wood',
    name: 'The Iron-Wood',
    subtitle: 'Bronze & Crimson Martial Iron Portal',
    anchorLabel: 'Central Europe Anchor',
    anchorBiome: 'europe',
    anchorX: 244,
    anchorY: 62,
    ringAngleDeg: -146.25,
    primaryHex: '#B45309',
    secondaryHex: '#DC2626',
    glowHex: '#FCD34D',
    vfxStyle: 'martial_bronze',
    immortalId: 'immortal_mars',
    portalNodeId: 'portal-realm-iron-wood',
    summary:
      'Forged oak-and-iron warfield anchored in Central Europe. Houses Mars, War-God of the Iron Legions.',
  },
  {
    id: 'marble_pantheon',
    name: 'The Marble Pantheon',
    subtitle: 'Imperial Gold & Azure Lightning Vortex',
    anchorLabel: 'Southern Europe — Italy Anchor',
    anchorBiome: 'southern_europe',
    anchorX: 259,
    anchorY: 75,
    ringAngleDeg: -123.75,
    primaryHex: '#FACC15',
    secondaryHex: '#2563EB',
    glowHex: '#FEF9C3',
    vfxStyle: 'imperial_lightning',
    immortalId: 'immortal_jupiter',
    portalNodeId: 'portal-realm-marble-pantheon',
    summary:
      'Cloud-crowned white marble rotunda above Italia. Houses Jupiter, Thunderer of the Sky-Father.',
  },
];

export const OUTER_REALM_MAP: Record<OuterRealmId, OuterRealmDef> = Object.fromEntries(
  OUTER_REALM_DEFS.map((r) => [r.id, r])
) as Record<OuterRealmId, OuterRealmDef>;

export const OUTER_REALM_BY_ID = OUTER_REALM_MAP;

export const NON_PINNACLE_OUTER_REALM_IDS: OuterRealmId[] = OUTER_REALM_DEFS.filter(
  (r) => !r.isPinnacle
).map((r) => r.id);

// =============================================================================
// 17 UNKILLABLE IMMORTAL DAMAGE-PUSH ENCOUNTERS (POSEIDON + 16 OUTER REALMS)
// =============================================================================

export const IMMORTAL_ENCOUNTERS: Record<ImmortalId, ImmortalEncounterDef> = {
  immortal_poseidon: {
    id: 'immortal_poseidon',
    realmKey: 'atlantis',
    realmName: 'Atlantis (World Archipelago)',
    name: 'Poseidon',
    title: 'Lord of the Abyssal Tides',
    biome: 'ancient_greece',
    element: 'water',
    weakness: 'storm',
    resistantElements: ['water', 'fire'],
    statusImmunities: ['drenched', 'burning'],
    enrageTurn: 9,
    sealDamageThreshold: 320_000,
    tier: 10,
    level: 255,
    atk: 430,
    mag: 465,
    def: 215,
    spd: 122,
    accentHex: '#14B8A6',
    lore: 'Crowned sea-king in abyssal-teal and gold scale armor wielding a crackling three-pronged storm trident amidst swirling Atlantis tides.',
    skills: [
      {
        id: 'poseidon_tidal_surge',
        name: 'Tidal Wave',
        element: 'water',
        multiplier: 1.85,
        appliesStatus: 'drenched',
        healReductionPct: 25,
        description: 'Heavy water/physical surge inflicting Drenched and stacking -25% healing received.',
      },
      {
        id: 'poseidon_abyssal_maelstrom',
        name: 'Water Vortex',
        element: 'storm',
        multiplier: 0.68,
        hitCount: 3,
        shredWardPct: 35,
        description: 'Multi-hit 3× storm AoE ripping across the arena and shredding 35% of active Ward.',
      },
      {
        id: 'poseidon_cataclysmic_deluge',
        name: 'Tidal Flood',
        element: 'water',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Summons an inescapable abyssal ocean wall wiping all defenders.',
      },
    ],
  },
  immortal_odin: {
    id: 'immortal_odin',
    realmKey: 'valhalla',
    realmName: 'Valhalla',
    name: 'Odin',
    title: 'One-Eyed All-Father of Valhalla',
    biome: 'scandinavia',
    element: 'astral',
    weakness: 'curse',
    resistantElements: ['storm', 'physical'],
    statusImmunities: ['stunned', 'slowed'],
    enrageTurn: 8,
    sealDamageThreshold: 380_000,
    tier: 10,
    level: 265,
    atk: 460,
    mag: 460,
    def: 230,
    spd: 134,
    accentHex: '#FBBF24',
    lore: 'One-eyed sovereign in rune-etched Valkyrie plate and midnight cloak holding Gungnir, flanked by Huginn and Muninn.',
    skills: [
      {
        id: 'odin_ravens_omen',
        name: "Shadow Omen",
        element: 'astral',
        multiplier: 1.65,
        appliesStatus: 'cursed',
        selfAtkScalePct: 32,
        description: "Escalates Odin's ATK/MAG surging every 2 turns and inflicts Cursed Vulnerability.",
      },
      {
        id: 'odin_sleipnir_trample',
        name: "Storm Charge",
        element: 'physical',
        multiplier: 2.1,
        ignoreDefPct: 60,
        appliesStatus: 'bleeding',
        description: 'Eight-legged spear-charge piercing 60% of hero DEF at blinding speed.',
      },
      {
        id: 'odin_gungnir_pierce',
        name: 'Storm Spear',
        element: 'astral',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Unerring spear-throw ignoring Dodge, Block, and Ward.',
      },
    ],
  },
  raid_beelzebub: {
    id: 'raid_beelzebub',
    realmKey: 'hell',
    realmName: 'Hell (The Pit of Ash & Flies)',
    name: 'Beelzebub',
    title: 'The Fly Demon · Pit of Ash & Flies',
    biome: 'australia',
    element: 'curse',
    weakness: 'astral',
    resistantElements: ['fire', 'curse'],
    statusImmunities: ['burning', 'venom', 'cursed'],
    enrageTurn: 8,
    sealDamageThreshold: 400_000,
    tier: 10,
    level: 270,
    atk: 455,
    mag: 485,
    def: 225,
    spd: 128,
    accentHex: '#EF4444',
    lore: 'Towering chitinous-winged Fly Demon wreathed in crimson-black miasma and buzzing abyssal locusts beneath Uluru.',
    skills: [
      {
        id: 'beelzebub_plague_swarm',
        name: 'Shadow Swarm',
        element: 'curse',
        multiplier: 1.8,
        appliesStatus: 'venom',
        extraStatus: 'cursed',
        healReductionPct: 25,
        description: 'Stacking corruption DoT inflicting Venom, Cursed, and healing suppression.',
      },
      {
        id: 'beelzebub_chitinous_carapace',
        name: 'Chitinous Carapace',
        element: 'fire',
        multiplier: 1.9,
        reflectPct: 16,
        appliesStatus: 'burning',
        description: 'Hardens hell-chitin to reflect 16% of incoming damage while scorching with brimstone.',
      },
      {
        id: 'beelzebub_swarm_detonation',
        name: 'Swarm Detonation',
        element: 'fire',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Abyssal locust swarm detonates in an inescapable corruption blast.',
      },
    ],
  },
  immortal_rainbow_snake: {
    id: 'immortal_rainbow_snake',
    realmKey: 'uluru',
    realmName: 'The Uluru Dreaming Arena',
    name: 'The Rainbow Serpent',
    title: 'Primordial Serpent of the Uluru Dreaming Arena',
    biome: 'australia',
    element: 'earth',
    weakness: 'wind',
    resistantElements: ['water', 'earth', 'fire'],
    statusImmunities: ['oiled', 'drenched'],
    enrageTurn: 9,
    sealDamageThreshold: 360_000,
    tier: 10,
    level: 262,
    atk: 440,
    mag: 475,
    def: 240,
    spd: 124,
    accentHex: '#EC4899',
    lore: 'Colossal iridescent serpent coiling around floating ochre monolith stones with shimmering prismatic rain-mist scales.',
    skills: [
      {
        id: 'rainbow_prismatic_songline',
        name: 'Prismatic Songline',
        element: 'astral',
        multiplier: 0.68,
        hitCount: 3,
        appliesStatus: 'oiled',
        description: 'Shifts prismatic scales while firing 3 multi-elemental beams across the songline.',
      },
      {
        id: 'rainbow_monolith_crush',
        name: 'Monolith Crush',
        element: 'earth',
        multiplier: 2.05,
        appliesStatus: 'stunned',
        description: 'Drops sacred ochre monolith stones to crush defenses and risk Stun.',
      },
      {
        id: 'rainbow_primordial_flood_dream',
        name: 'Tidal Wave',
        element: 'water',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Unfolds the Dreamtime monsoon sweeping all combatants away.',
      },
    ],
  },
  immortal_orion: {
    id: 'immortal_orion',
    realmKey: 'astral_archive',
    realmName: 'Astral Archive',
    name: 'Orion',
    title: 'Star-Forged Celestial Hunter',
    biome: 'japan',
    element: 'astral',
    weakness: 'blood',
    resistantElements: ['astral', 'wind'],
    statusImmunities: ['slowed', 'cursed'],
    enrageTurn: 8,
    sealDamageThreshold: 390_000,
    tier: 10,
    level: 268,
    atk: 475,
    mag: 455,
    def: 215,
    spd: 140,
    accentHex: '#818CF8',
    lore: 'Star-forged celestial titan hunter clad in nebula-indigo armor drawing a blazing constellation greatbow.',
    skills: [
      {
        id: 'orion_starfall_volley',
        name: 'Starfall Volley',
        element: 'astral',
        multiplier: 0.65,
        hitCount: 3,
        selfAtkScalePct: 14,
        description: 'Fires 3 cosmic arrows scaling +14% power with every passing turn.',
      },
      {
        id: 'orion_constellation_lock',
        name: 'Constellation Lock',
        element: 'storm',
        multiplier: 1.8,
        critDmgMarkPct: 50,
        appliesStatus: 'stunned',
        description: 'Marks the hero with star-threads for +50% Crit Damage taken.',
      },
      {
        id: 'orion_supernova_arrow',
        name: 'Supernova Arrow',
        element: 'astral',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Looses a collapsing starlight beam erasing the arena.',
      },
    ],
  },
  immortal_wendigo: {
    id: 'immortal_wendigo',
    realmKey: 'hunting_grounds',
    realmName: 'The Hunting Grounds',
    name: 'The Wendigo',
    title: 'Apex Stag-Skulled Predator',
    biome: 'north_america',
    element: 'blood',
    weakness: 'fire',
    resistantElements: ['wind', 'blood'],
    statusImmunities: ['bleeding', 'slowed'],
    enrageTurn: 9,
    sealDamageThreshold: 350_000,
    tier: 10,
    level: 260,
    atk: 465,
    mag: 390,
    def: 205,
    spd: 138,
    accentHex: '#DC2626',
    lore: 'Gaunt, towering stag-skulled predator crowned with frost-rimed antlers, blood-stained claws, and crimson-moon fur aura.',
    skills: [
      {
        id: 'wendigo_endless_hunger',
        name: 'Endless Hunger',
        element: 'blood',
        multiplier: 1.9,
        appliesStatus: 'bleeding',
        extraStatus: 'armor_break',
        description: 'Rends flesh with feral claws inflicting Bleeding and Armor Break.',
      },
      {
        id: 'wendigo_boreal_howl',
        name: 'Boreal Howl',
        element: 'wind',
        multiplier: 1.7,
        appliesStatus: 'slowed',
        shredWardPct: 25,
        description: 'Freezing crimson-moon howl inflicting Slowed and eroding 25% Ward.',
      },
      {
        id: 'wendigo_apex_devouring',
        name: 'Apex Devouring',
        element: 'blood',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Unstoppable predatory pounce devouring all survivors.',
      },
    ],
  },
  immortal_nyx: {
    id: 'immortal_nyx',
    realmKey: 'caverns',
    realmName: 'The Crypt',
    name: 'Nyx',
    title: 'Primordial Night of the Crypt',
    biome: 'africa',
    element: 'curse',
    weakness: 'astral',
    resistantElements: ['curse', 'water'],
    statusImmunities: ['cursed', 'venom'],
    enrageTurn: 8,
    sealDamageThreshold: 380_000,
    tier: 10,
    level: 266,
    atk: 430,
    mag: 490,
    def: 220,
    spd: 135,
    accentHex: '#A855F7',
    lore: 'Cloaked goddess of starless shadow-wings crowned with void-violet crescent horns drifting amidst cavern darkness.',
    skills: [
      {
        id: 'nyx_abyssal_veil',
        name: 'Abyssal Veil',
        element: 'curse',
        multiplier: 1.7,
        appliesStatus: 'cursed',
        stripBuff: true,
        description: 'Drapes the battlefield in night-mist, cleansing a hero buff and inflicting Cursed.',
      },
      {
        id: 'nyx_shadow_lash',
        name: 'Shadow Lash',
        element: 'curse',
        multiplier: 2.05,
        drainsResourcePct: 18,
        appliesStatus: 'venom',
        description: 'Piercing umbral whip draining 18% Resource and poisoning the soul.',
      },
      {
        id: 'nyx_total_darkness',
        name: 'Total Darkness',
        element: 'curse',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Extinguish all light in absolute cavern void.',
      },
    ],
  },
  immortal_war: {
    id: 'immortal_war',
    realmKey: 'pale_bastion',
    realmName: 'The Pale Bastion',
    name: 'War',
    title: '1st Horseman · Sovereign of the Wing of War',
    biome: 'iceland',
    element: 'fire',
    weakness: 'astral',
    resistantElements: ['physical', 'fire', 'blood'],
    statusImmunities: ['bleeding', 'burning', 'stunned'],
    enrageTurn: 10,
    sealDamageThreshold: 650_000,
    tier: 12,
    level: 305,
    atk: 540,
    mag: 495,
    def: 260,
    spd: 145,
    accentHex: '#EF4444',
    lore: 'Horned crimson-plate colossus of the First Horseman, draped in skull-forged armor and roaring war-fire as he wields a blazing greatsword.',
    skills: [
      {
        id: 'war_apocalyptic_cleave',
        name: 'Apocalyptic Cleave',
        element: 'physical',
        multiplier: 2.2,
        ignoreDefPct: 45,
        appliesStatus: 'bleeding',
        extraStatus: 'armor_break',
        description: 'Sweeps the runic greatsword for massive Armor-Breaking cleave.',
      },
      {
        id: 'war_warmongers_aura',
        name: "Flame Strike",
        element: 'fire',
        multiplier: 1.95,
        selfAtkScalePct: 22,
        appliesStatus: 'burning',
        description: 'Ignites war-fire boosting War’s ATK/MAG +22% per cast and scorching with Burning.',
      },
      {
        id: 'war_world_breaker',
        name: 'Flame Nova',
        element: 'fire',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 10 Lethal Enrage: Shatters the bastion floor in a world-ending warstorm.',
      },
    ],
  },
  immortal_dagda: {
    id: 'immortal_dagda',
    realmKey: 'stonehenge',
    realmName: 'Ring of Brodgar',
    name: 'The Dagda',
    title: 'All-Father Druid of the Ring of Brodgar',
    biome: 'uk',
    element: 'earth',
    weakness: 'curse',
    resistantElements: ['earth', 'water'],
    statusImmunities: ['stunned', 'venom'],
    enrageTurn: 9,
    sealDamageThreshold: 340_000,
    tier: 10,
    level: 256,
    atk: 450,
    mag: 430,
    def: 245,
    spd: 118,
    accentHex: '#10B981',
    lore: 'Bearded Celtic giant-druid draped in emerald-and-gold oak robes bearing the iron-shod Club of Life and Death.',
    skills: [
      {
        id: 'dagda_cauldron_plenty',
        name: 'Stone Strike',
        element: 'earth',
        multiplier: 1.75,
        appliesStatus: 'oiled',
        reflectPct: 12,
        description: 'Brews surging ley-bark armor reflecting 12% damage while drenching foes in earthen oil.',
      },
      {
        id: 'dagda_living_oak_club',
        name: 'Iron Strike',
        element: 'physical',
        multiplier: 2.15,
        appliesStatus: 'stunned',
        description: 'Crushes the ground with a titanic oak-shod club capable of Stunning.',
      },
      {
        id: 'dagda_earth_father_wrath',
        name: 'Earth Strike',
        element: 'earth',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Megalithic stone-ring collapse annihilating all challengers.',
      },
    ],
  },
  immortal_khonsu: {
    id: 'immortal_khonsu',
    realmKey: 'overvoid',
    realmName: 'Overvoid',
    name: 'Khonsu',
    title: 'Silver Crescent of the Cosmic Eclipse',
    biome: 'mediterranean',
    element: 'astral',
    weakness: 'blood',
    resistantElements: ['astral', 'fire'],
    statusImmunities: ['slowed', 'cursed'],
    enrageTurn: 8,
    sealDamageThreshold: 385_000,
    tier: 10,
    level: 266,
    atk: 445,
    mag: 485,
    def: 220,
    spd: 136,
    accentHex: '#E2E8F0',
    lore: 'Falcon-headed lunar sovereign of silver bandages and floating eclipse-rings patrolling the Overvoid.',
    skills: [
      {
        id: 'khonsu_crescent_eclipse',
        name: 'Crescent Eclipse',
        element: 'astral',
        multiplier: 1.9,
        stripBuff: true,
        appliesStatus: 'cursed',
        description: 'Slices through time-space with a silver crescent, stripping buffs and cursing.',
      },
      {
        id: 'khonsu_time_slip',
        name: 'Storm Nova',
        element: 'storm',
        multiplier: 2.0,
        appliesStatus: 'slowed',
        drainsResourcePct: 16,
        description: 'Rewinds hero momentum, inflicting Slowed and draining 16% Resource.',
      },
      {
        id: 'khonsu_blood_moon_oblivion',
        name: 'Blood Strike',
        element: 'blood',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Drops the eclipsed moon straight onto the astral plane.',
      },
    ],
  },
  immortal_ymir: {
    id: 'immortal_ymir',
    realmKey: 'niflheim',
    realmName: "Niflheim's Abyss",
    name: 'Ymir',
    title: 'Primordial Frost-Titan of Niflheim',
    biome: 'greenland',
    element: 'water',
    weakness: 'fire',
    resistantElements: ['water', 'wind'],
    statusImmunities: ['slowed', 'drenched'],
    enrageTurn: 9,
    sealDamageThreshold: 360_000,
    tier: 10,
    level: 260,
    atk: 470,
    mag: 425,
    def: 250,
    spd: 114,
    accentHex: '#38BDF8',
    lore: 'Mountain-sized frost colossus formed of jagged glacier spires, rime beard, and freezing Niflheim mist.',
    skills: [
      {
        id: 'ymir_glacial_cleave',
        name: 'Glacial Cleave',
        element: 'water',
        multiplier: 2.05,
        shredWardPct: 30,
        appliesStatus: 'slowed',
        description: 'Giant ice-slab cleave fracturing 30% Ward and slowing movement.',
      },
      {
        id: 'ymir_rime_frost_tomb',
        name: 'Frost Strike',
        element: 'water',
        multiplier: 1.85,
        appliesStatus: 'drenched',
        ignoreDefPct: 35,
        description: 'Buries the arena in glacial rime bypassing 35% DEF.',
      },
      {
        id: 'ymir_absolute_zero',
        name: 'Absolute Zero',
        element: 'water',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Freezes every atom in Niflheim to shatter the challenger.',
      },
    ],
  },
  immortal_mars: {
    id: 'immortal_mars',
    realmKey: 'iron_wood',
    realmName: 'The Iron-Wood',
    name: 'Mars',
    title: 'Iron War-Lord of the Crimson Cohorts',
    biome: 'europe',
    element: 'physical',
    weakness: 'storm',
    resistantElements: ['physical', 'blood'],
    statusImmunities: ['bleeding', 'armor_break'],
    enrageTurn: 8,
    sealDamageThreshold: 375_000,
    tier: 10,
    level: 264,
    atk: 485,
    mag: 400,
    def: 235,
    spd: 132,
    accentHex: '#DC2626',
    lore: 'Bronze-and-crimson plumed Roman War God clad in iron cuirass and scarred wolf-pelt cape.',
    skills: [
      {
        id: 'mars_phalanx_breaker',
        name: 'Phalanx Breaker',
        element: 'physical',
        multiplier: 2.15,
        shredWardPct: 40,
        appliesStatus: 'armor_break',
        description: 'Siege-lance thrust shattering 40% Ward and applying Armor Break.',
      },
      {
        id: 'mars_iron_blood_banner',
        name: 'Blood Strike',
        element: 'blood',
        multiplier: 1.85,
        selfAtkScalePct: 20,
        appliesStatus: 'bleeding',
        description: 'Plants the Crimson Aquila (+20% ATK stack) and rends foes with Bleeding.',
      },
      {
        id: 'mars_legions_annihilation',
        name: "Iron Strike",
        element: 'physical',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Summons a thousand spectral iron spears in an inescapable volley.',
      },
    ],
  },
  immortal_jupiter: {
    id: 'immortal_jupiter',
    realmKey: 'marble_pantheon',
    realmName: 'The Marble Pantheon',
    name: 'Jupiter',
    title: 'Thunderer of the Marble Pantheon',
    biome: 'southern_europe',
    element: 'storm',
    weakness: 'earth',
    resistantElements: ['storm', 'astral'],
    statusImmunities: ['stunned', 'oiled'],
    enrageTurn: 8,
    sealDamageThreshold: 390_000,
    tier: 10,
    level: 268,
    atk: 445,
    mag: 495,
    def: 225,
    spd: 136,
    accentHex: '#FACC15',
    lore: 'Imperial Sky-Father enthroned in azure-trimmed marble robes, crowned with laurels and crackling golden lightning.',
    skills: [
      {
        id: 'jupiter_fulminating_bolt',
        name: 'Fulminating Bolt',
        element: 'storm',
        multiplier: 2.1,
        appliesStatus: 'stunned',
        extraStatus: 'oiled',
        description: 'Hurls an imperial lightning javelin with Stun risk.',
      },
      {
        id: 'jupiter_imperial_aegis',
        name: 'Imperial Aegis',
        element: 'astral',
        multiplier: 1.8,
        reflectPct: 15,
        shredWardPct: 25,
        description: 'Raises crackling golden Aegis reflecting 15% damage while arcing azure lightning.',
      },
      {
        id: 'jupiter_sky_fathers_wrath',
        name: 'Storm Strike',
        element: 'storm',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Calls down the Celestial Superbolt obliterating the dome.',
      },
    ],
  },
  immortal_krampus: {
    id: 'immortal_krampus',
    realmKey: 'winter_dark',
    realmName: 'Winter-Dark',
    name: 'Krampus',
    title: 'Horned Shadow of the Birch Solstice',
    biome: 'eastern_europe',
    element: 'curse',
    weakness: 'fire',
    resistantElements: ['curse', 'water'],
    statusImmunities: ['cursed', 'bleeding'],
    enrageTurn: 9,
    sealDamageThreshold: 355_000,
    tier: 10,
    level: 260,
    atk: 460,
    mag: 445,
    def: 215,
    spd: 130,
    accentHex: '#E11D48',
    lore: 'Goat-horned winter demon draped in rusted iron chains, ember-eyed fur, and woven wicker basket upon a frost-black birch glade.',
    skills: [
      {
        id: 'krampus_birch_scourge',
        name: 'Blood Strike',
        element: 'blood',
        multiplier: 0.68,
        hitCount: 3,
        appliesStatus: 'bleeding',
        extraStatus: 'venom',
        description: 'Lashes 3 times with thorn-birch rods inflicting Bleeding and Venom.',
      },
      {
        id: 'krampus_chains_frost_night',
        name: 'Frost Strike',
        element: 'curse',
        multiplier: 1.9,
        appliesStatus: 'cursed',
        extraStatus: 'slowed',
        description: 'Binds the hero in frozen iron links inflicting Cursed and Slowed.',
      },
      {
        id: 'krampus_soul_sack',
        name: 'Curse Strike',
        element: 'curse',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 9 Lethal Enrage: Swallows the battlefield in black-ice shadow chains.',
      },
    ],
  },
  immortal_quetzalcoatl: {
    id: 'immortal_quetzalcoatl',
    realmKey: 'xibalba',
    realmName: "Xibalba's Threshold",
    name: 'Quetzalcoatl',
    title: 'Feathered Serpent of the Fifth Sun',
    biome: 'south_america',
    element: 'wind',
    weakness: 'curse',
    resistantElements: ['wind', 'fire'],
    statusImmunities: ['burning', 'slowed'],
    enrageTurn: 8,
    sealDamageThreshold: 380_000,
    tier: 10,
    level: 266,
    atk: 455,
    mag: 480,
    def: 215,
    spd: 142,
    accentHex: '#10B981',
    lore: 'Radiant emerald-plumed serpent encircled by golden solar calendar wheels and turquoise wind-ribbons.',
    skills: [
      {
        id: 'quetz_feathered_tempest',
        name: 'Feathered Tempest',
        element: 'wind',
        multiplier: 0.66,
        hitCount: 3,
        shredWardPct: 30,
        appliesStatus: 'drenched',
        description: 'Whipped 3× emerald gale stripping 30% Ward.',
      },
      {
        id: 'quetz_obsidian_sun_fang',
        name: 'Flame Drain',
        element: 'fire',
        multiplier: 2.05,
        appliesStatus: 'burning',
        extraStatus: 'bleeding',
        description: 'Solar-flame bite inflicting Burning and Bleeding simultaneously.',
      },
      {
        id: 'quetz_fifth_sun_downfall',
        name: "Flame Strike",
        element: 'fire',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Collapses the Fifth Sun into a blinding solar flare.',
      },
    ],
  },
  immortal_shiva: {
    id: 'immortal_shiva',
    realmKey: 'sanctum',
    realmName: 'Sanctum',
    name: 'Shiva',
    title: 'Cosmic Dancer of the Sanctum',
    biome: 'asia',
    element: 'fire',
    weakness: 'water',
    resistantElements: ['fire', 'astral'],
    statusImmunities: ['burning', 'stunned'],
    enrageTurn: 8,
    sealDamageThreshold: 395_000,
    tier: 10,
    level: 270,
    atk: 465,
    mag: 495,
    def: 220,
    spd: 140,
    accentHex: '#F97316',
    lore: 'Four-armed cosmic ascetic ringed in saffron fire, crescent moon locks, glowing third eye, and blazing Trishula trident.',
    skills: [
      {
        id: 'shiva_third_eye_ray',
        name: 'Flame Beam',
        element: 'fire',
        multiplier: 2.15,
        appliesStatus: 'burning',
        extraStatus: 'armor_break',
        description: 'Unseals the third eye to scorch foes with cosmic ash (Burning + Armor Break).',
      },
      {
        id: 'shiva_trishula_dance',
        name: 'Trishula Dance',
        element: 'astral',
        multiplier: 0.68,
        hitCount: 3,
        ignoreDefPct: 45,
        description: 'Three-pronged cosmic spear strike bypassing 45% DEF.',
      },
      {
        id: 'shiva_tandava_cataclysm',
        name: 'Tandava Cataclysm',
        element: 'astral',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Completes the cosmic dance of dissolution.',
      },
    ],
  },
  immortal_sun_wukong: {
    id: 'immortal_sun_wukong',
    realmKey: 'the_jade',
    realmName: 'The Jade',
    name: 'Sun Wukong',
    title: 'Great Sage, Heaven’s Equal',
    biome: 'asia',
    element: 'physical',
    weakness: 'curse',
    resistantElements: ['physical', 'wind', 'storm'],
    statusImmunities: ['stunned', 'slowed'],
    enrageTurn: 8,
    sealDamageThreshold: 395_000,
    tier: 10,
    level: 270,
    atk: 495,
    mag: 440,
    def: 225,
    spd: 148,
    accentHex: '#10B981',
    lore: 'Golden-crowned Monkey King balancing atop luminous jade clouds, twirling the shrinking-and-growing Ruyi Jingu Bang.',
    skills: [
      {
        id: 'wukong_ruyi_extension',
        name: 'Iron Strike',
        element: 'physical',
        multiplier: 2.15,
        ignoreDefPct: 50,
        appliesStatus: 'stunned',
        description: 'Sky-pillar cudgel slam ignoring 50% DEF and threatening Stun.',
      },
      {
        id: 'wukong_72_transformations',
        name: 'Gale Strike',
        element: 'wind',
        multiplier: 0.95,
        hitCount: 2,
        selfAtkScalePct: 16,
        description: 'Splits into cloud-clones striking twice and increasing Sage ferocity.',
      },
      {
        id: 'wukong_havoc_in_heaven',
        name: 'Storm Strike',
        element: 'storm',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Multiplies into ten thousand golden staves smashing the sky.',
      },
    ],
  },
  immortal_thor: {
    id: 'immortal_thor',
    realmKey: 'iceland',
    realmName: 'Iceland · Glacial Caldera',
    name: 'Thor',
    title: 'Thunderer of the Glacial Caldera',
    biome: 'iceland',
    element: 'storm',
    weakness: 'earth',
    resistantElements: ['storm', 'water', 'fire'],
    statusImmunities: ['stunned', 'slowed'],
    enrageTurn: 9,
    sealDamageThreshold: 2_250_000,
    tier: 12,
    level: 285,
    atk: 465,
    mag: 430,
    def: 215,
    spd: 146,
    accentHex: '#38BDF8',
    lore: 'Lord of Fire and Frost enthroned where Iceland’s volcanic caldera splits the eternal glacier beneath the Northern Lights — unlocked only by besting every standard Realm God across Pangaea.',
    skills: [
      {
        id: 'thor_mjolnir_thunderstrike',
        name: 'Storm Burst',
        element: 'storm',
        multiplier: 2.25,
        shredWardPct: 30,
        appliesStatus: 'stunned',
        description: 'Volcanic lightning hammer blow shredding 30% Ward and threatening Stun.',
      },
      {
        id: 'thor_caldera_tempest',
        name: 'Frost Storm',
        element: 'fire',
        multiplier: 1.4,
        hitCount: 2,
        appliesStatus: 'burning',
        extraStatus: 'slowed',
        selfAtkScalePct: 18,
        description: 'Twin volcanic-glacial shockwaves inflicting Burn & Slow while ramping Thunderer Fury.',
      },
      {
        id: 'thor_ragnarok_hammerfall',
        name: 'Storm Slam',
        element: 'storm',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Realm Ultimate: Mjölnir splits the glacier and caldera sky in a blinding lightning cataclysm.',
      },
    ],
  },
  immortal_huracan: {
    id: 'immortal_huracan',
    realmKey: 'eye_of_the_tempest',
    realmName: 'The Eye of the Tempest',
    name: 'Huracán',
    title: 'Sovereign of the Caribbean Gale & Flame',
    biome: 'north_america',
    element: 'wind',
    weakness: 'earth',
    resistantElements: ['wind', 'storm', 'fire'],
    statusImmunities: ['slowed', 'drenched'],
    enrageTurn: 8,
    sealDamageThreshold: 385_000,
    tier: 10,
    level: 267,
    atk: 465,
    mag: 485,
    def: 215,
    spd: 146,
    accentHex: '#818CF8',
    lore: 'One-legged feathered tempest god spinning atop shattered caravel timbers inside an apocalyptic Caribbean cyclone ringed by violet lightning and fire.',
    skills: [
      {
        id: 'huracan_cyclone_vortex',
        name: 'Gale Strike',
        element: 'wind',
        multiplier: 0.7,
        hitCount: 3,
        shredWardPct: 30,
        appliesStatus: 'drenched',
        description: 'Spins 3 lacerating gale currents around the shipwreck, stripping 30% Ward and Drenching targets.',
      },
      {
        id: 'huracan_storm_hearth_flare',
        name: 'Storm Burst',
        element: 'storm',
        multiplier: 2.05,
        appliesStatus: 'burning',
        extraStatus: 'stunned',
        description: 'Unleashes violet storm-lightning fused with hearth-fire for Burning and Stun pressure.',
      },
      {
        id: 'huracan_cataclysm_eyewall',
        name: 'Tempest Eyewall',
        element: 'wind',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: Collapses the super-hurricane eyewall across the entire sea.',
      },
    ],
  },
  immortal_inti: {
    id: 'immortal_inti',
    realmKey: 'solar_observatory',
    realmName: 'The Solar Observatory',
    name: 'Inti',
    title: 'Emperor of the Blazing Andean Zenith',
    biome: 'south_america',
    element: 'fire',
    weakness: 'curse',
    resistantElements: ['fire', 'astral'],
    statusImmunities: ['burning', 'armor_break'],
    enrageTurn: 8,
    sealDamageThreshold: 395_000,
    tier: 10,
    level: 272,
    atk: 475,
    mag: 505,
    def: 225,
    spd: 142,
    accentHex: '#FACC15',
    lore: 'Golden solar-crowned deity standing amidst four colossal bronze mirror monoliths high above the Patagonian glaciers, focusing lethal zenith rays.',
    skills: [
      {
        id: 'inti_zenith_refraction',
        name: 'Solar Beam',
        element: 'fire',
        multiplier: 2.15,
        ignoreDefPct: 40,
        appliesStatus: 'burning',
        description: 'Focuses a concentrated beam of Andean noon sunlight through golden mirrors, bypassing 40% DEF.',
      },
      {
        id: 'inti_golden_halberd_flare',
        name: 'Flame Nova',
        element: 'astral',
        multiplier: 1.95,
        selfAtkScalePct: 18,
        shredWardPct: 25,
        description: 'Sweeps the Solar Halberd in a blazing ring (+18% ATK/MAG stack) eroding 25% Ward.',
      },
      {
        id: 'inti_coronal_incineration',
        name: 'Zenith Incineration',
        element: 'fire',
        multiplier: 999,
        isEnrageWipe: true,
        description: 'Turn 8 Lethal Enrage: All four observatory mirrors converge to vaporize the peak.',
      },
    ],
  },
};

export const IMMORTAL_LIST: ImmortalEncounterDef[] = Object.values(IMMORTAL_ENCOUNTERS);

export function getImmortalForRealm(realmId: OuterRealmId): ImmortalEncounterDef {
  return IMMORTAL_ENCOUNTERS[OUTER_REALM_MAP[realmId].immortalId];
}

export function isImmortalEnemyId(enemyId: string | undefined | null): enemyId is ImmortalId {
  return Boolean(enemyId && enemyId in IMMORTAL_ENCOUNTERS);
}

export function buildImmortalEnemyTemplate(
  immortalId: ImmortalId,
  isAscended = false,
  mode: 'damage_push' | 'standard' = 'damage_push',
  heroTier?: number,
  heroLevel?: number
): EnemyTemplate {
  const def = IMMORTAL_ENCOUNTERS[immortalId];
  const ascScale = isAscended ? 1.25 : 1;
  const isDamagePush = mode === 'damage_push';
  if (!isDamagePush) {
    const resolvedTier = Math.max(
      1,
      Math.min(12, isAscended ? Math.max(12, heroTier ?? def.tier) : heroTier ?? def.tier)
    );
    const resolvedLevel = Math.max(
      1,
      heroLevel ?? (isAscended ? Math.max(250, def.level) : Math.min(250, resolvedTier * 25 - 5))
    );
    // Smooth exponential boss scaling anchored so Tier 1 feels challenging (~420 HP) and Tier 10 matches full endgame Standard Realm Bosses
    const tierGapFromEndgame = Math.max(0, 10 - resolvedTier);
    const hpTierRatio =
      resolvedTier >= 10
        ? isAscended
          ? 0.85
          : 0.65
        : 0.65 * Math.pow(0.51, tierGapFromEndgame);
    const offTierRatio =
      resolvedTier >= 10
        ? ascScale
        : Math.pow(0.71, tierGapFromEndgame);
    const defTierRatio =
      resolvedTier >= 10
        ? ascScale
        : Math.pow(0.72, tierGapFromEndgame);
    const spdScaled =
      resolvedTier >= 10
        ? def.spd + (isAscended ? 12 : 0)
        : Math.max(11, Math.round(11 + (def.spd - 11) * (resolvedTier / 10)));
    const scaledHp = Math.max(360, Math.round(def.sealDamageThreshold * hpTierRatio));
    const rewardRatio = Math.pow(0.45, tierGapFromEndgame);
    return {
      id: def.id,
      name: def.name,
      category: 'Legend',
      faction: `${def.realmName} · Standard Realm Battle (T${resolvedTier})`,
      lore: def.lore,
      biome: def.biome,
      tier: resolvedTier,
      level: resolvedLevel,
      isBoss: true,
      isInfiniteHp: false,
      isImmortalTrial: false,
      isHellThemed: immortalId === 'raid_beelzebub',
      hp: scaledHp,
      atk: Math.max(14, Math.round(def.atk * offTierRatio)),
      mag: Math.max(14, Math.round(def.mag * offTierRatio)),
      def: Math.max(6, Math.round(def.def * defTierRatio)),
      spd: spdScaled,
      xpReward: Math.max(180, Math.round(185_000 * rewardRatio)),
      goldReward: Math.max(95, Math.round(42_000 * rewardRatio)),
      weakness: def.weakness,
      resistantElements: [...def.resistantElements],
      statusImmunities: [...def.statusImmunities],
      signatureSkill: {
        name: def.skills[0].name,
        element: def.skills[0].element,
        multiplier: def.skills[0].multiplier,
        appliesStatus: def.skills[0].appliesStatus,
      },
    };
  }
  return {
    id: def.id,
    name: def.name,
    category: 'Legend',
    faction: `${def.realmName} · Damage-Push Trial`,
    lore: def.lore,
    biome: def.biome,
    tier: isAscended ? 12 : def.tier,
    level: isAscended ? Math.max(300, def.level + 35) : def.level,
    isBoss: true,
    isInfiniteHp: true,
    isImmortalTrial: true,
    isHellThemed: immortalId === 'raid_beelzebub',
    hp: 999_999_999,
    atk: Math.round(def.atk * ascScale),
    mag: Math.round(def.mag * ascScale),
    def: Math.round(def.def * ascScale),
    spd: def.spd + (isAscended ? 12 : 0),
    xpReward: 120_000,
    goldReward: 25_000,
    weakness: def.weakness,
    resistantElements: [...def.resistantElements],
    statusImmunities: [...def.statusImmunities],
    signatureSkill: {
      name: def.skills[0].name,
      element: def.skills[0].element,
      multiplier: def.skills[0].multiplier,
      appliesStatus: def.skills[0].appliesStatus,
    },
  };
}

// =============================================================================
// LOCALSTORAGE PERSISTENCE FOR ATTUNEMENT, REALM SEALS & IMMORTAL DPS RECORDS
// =============================================================================

export interface OuterRealmProgressState {
  attunedRealmIds: (OuterRealmId | 'atlantis')[];
  brokenSealImmortalIds: ImmortalId[];
  bestDamageByImmortal: Partial<Record<ImmortalId, number>>;
  defeatedStandardRealms?: string[];
  claimedRealmBlessings?: string[];
  icelandRealmRoomUnlocked?: boolean;
}

const OUTER_REALM_STORAGE_PREFIX = 'pantheon_outer_realms_v1_slot_';

export function createEmptyOuterRealmProgress(): OuterRealmProgressState {
  return {
    attunedRealmIds: [],
    brokenSealImmortalIds: [],
    bestDamageByImmortal: {},
    defeatedStandardRealms: [],
    claimedRealmBlessings: [],
    icelandRealmRoomUnlocked: false,
  };
}

export function readOuterRealmProgress(slot: SaveSlotId): OuterRealmProgressState {
  try {
    const raw = localStorage.getItem(`${OUTER_REALM_STORAGE_PREFIX}${slot}`);
    if (!raw) return createEmptyOuterRealmProgress();
    const parsed = JSON.parse(raw) as Partial<OuterRealmProgressState> & {
      attunedRealmIds?: string[];
    };
    const rawAttuned: string[] = Array.isArray(parsed.attunedRealmIds) ? parsed.attunedRealmIds : [];
    // Safe migration if any legacy key ever stored 'aetherian_archive' or 'atherian_archive'
    const migratedAttuned = Array.from(
      new Set(
        rawAttuned
          .map((id) =>
            id === 'aetherian_archive' || id === 'atherian_archive' ? 'astral_archive' : id
          )
          .filter(
            (id): id is OuterRealmId | 'atlantis' =>
              id === 'atlantis' || id in OUTER_REALM_MAP
          )
      )
    );
    const brokenSeals = Array.isArray(parsed.brokenSealImmortalIds)
      ? parsed.brokenSealImmortalIds.filter((id): id is ImmortalId => id in IMMORTAL_ENCOUNTERS)
      : [];
    const bestDamage: Partial<Record<ImmortalId, number>> = {};
    if (parsed.bestDamageByImmortal && typeof parsed.bestDamageByImmortal === 'object') {
      for (const [k, v] of Object.entries(parsed.bestDamageByImmortal)) {
        if (k in IMMORTAL_ENCOUNTERS && typeof v === 'number' && Number.isFinite(v)) {
          bestDamage[k as ImmortalId] = Math.max(0, Math.floor(v));
        }
      }
    }
    const defeatedStandardRealms = Array.isArray(parsed.defeatedStandardRealms)
      ? Array.from(new Set(parsed.defeatedStandardRealms.filter((x): x is string => typeof x === 'string')))
      : [];
    const claimedRealmBlessings = Array.isArray(parsed.claimedRealmBlessings)
      ? Array.from(new Set(parsed.claimedRealmBlessings.filter((x): x is string => typeof x === 'string')))
      : [];
    const icelandRealmRoomUnlocked = Boolean(parsed.icelandRealmRoomUnlocked);
    return {
      attunedRealmIds: migratedAttuned,
      brokenSealImmortalIds: brokenSeals,
      bestDamageByImmortal: bestDamage,
      defeatedStandardRealms,
      claimedRealmBlessings,
      icelandRealmRoomUnlocked,
    };
  } catch {
    return createEmptyOuterRealmProgress();
  }
}

export function writeOuterRealmProgress(
  slot: SaveSlotId,
  state: OuterRealmProgressState
): void {
  try {
    localStorage.setItem(`${OUTER_REALM_STORAGE_PREFIX}${slot}`, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function countBrokenOuterSeals(progress: OuterRealmProgressState): number {
  const broken = new Set(progress.brokenSealImmortalIds);
  let count = 0;
  for (const rId of NON_PINNACLE_OUTER_REALM_IDS) {
    const immId = OUTER_REALM_MAP[rId].immortalId;
    if (broken.has(immId)) count++;
  }
  return count;
}

export function isPaleBastionPinnacleUnsealed(progress: OuterRealmProgressState): boolean {
  return countBrokenOuterSeals(progress) >= NON_PINNACLE_OUTER_REALM_IDS.length;
}
