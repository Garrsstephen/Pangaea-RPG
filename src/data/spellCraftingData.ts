import type { SkillDefinition } from './classData';
import type { LootRarity } from '../types/game';

export const ARCANE_VELLUM_NAME = 'Arcane Vellum';

export interface SpellCraftingRecipe {
  spellId: string;
  vellumCost: number;
  goldCost: number;
  minTier: number;
  categoryLabel: string;
  craftNote: string;
}

/**
 * Curated Arcane Spell Crafting grimoire across Tiers 1–10.
 * Forged using Arcane Vellum (earned from combat victories and item salvage) + Gold.
 * Fills tactical gaps identified in the spell audit (Wind, Blood, Chain conduits, Multi-hit spells, and Cleansing Support).
 */
export const CRAFTABLE_SPELLS: SkillDefinition[] = [
  {
    id: 'craft_spell_gale_shear',
    name: 'Gale Shear',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'warden', 'windrunner' as never].filter(
      (v): v is NonNullable<SkillDefinition['allowedArchetypes']>[number] =>
        v === 'mage' || v === 'warden' || v === 'sword_dancer'
    ),
    tierUnlock: 1,
    levelReq: 5,
    milestoneId: 'craft_t1',
    resourceCost: 18,
    resourceLabel: 'Res',
    element: 'wind',
    powerMultiplier: 1.5,
    targetMode: 'chain',
    chainTargets: 3,
    chainDecayPct: 0.74,
    appliesStatus: 'slowed',
    statusChance: 0.75,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'control',
    travelArchetype: 'projectile',
    description:
      'Inscribe a razor-wind conduit dealing 150% MAG Wind damage and arcing across 3 enemies with 75% Slowed.',
  },
  {
    id: 'craft_spell_crimson_laceration',
    name: 'Crimson Laceration',
    archetype: 'universal',
    allowedArchetypes: ['blood_mage', 'shadowmancer', 'mage', 'rogue'],
    tierUnlock: 2,
    levelReq: 25,
    milestoneId: 'craft_t2',
    resourceCost: 22,
    resourceLabel: 'Res',
    element: 'blood',
    powerMultiplier: 1.85,
    targetMode: 'single',
    appliesStatus: 'bleeding',
    statusChance: 1.0,
    shredDefPct: 18,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'primer',
    travelArchetype: 'projectile',
    description:
      'Project a condensed blood-needle dealing 185% MAG Blood damage, shredding 18% DEF and inflicting guaranteed Bleeding.',
  },
  {
    id: 'craft_spell_tempest_arc',
    name: 'Tempest Arc',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'warden', 'skald', 'sword_dancer'],
    tierUnlock: 3,
    levelReq: 50,
    milestoneId: 'craft_t3',
    resourceCost: 26,
    resourceLabel: 'Res',
    element: 'storm',
    secondaryElement: 'water',
    powerMultiplier: 1.98,
    targetMode: 'chain',
    chainTargets: 3,
    chainDecayPct: 0.76,
    appliesStatus: 'drenched',
    statusChance: 0.85,
    secondaryStatus: { id: 'stunned', chance: 0.32 },
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'primer',
    travelArchetype: 'projectile',
    description:
      'Unleash a Storm + Water chain bolt for 198% MAG damage arcing across 3 foes (85% Drenched, 32% Stun).',
  },
  {
    id: 'craft_spell_tectonic_cleave',
    name: 'Magma Faultline',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'warrior', 'warden', 'skald'],
    tierUnlock: 4,
    levelReq: 75,
    milestoneId: 'craft_t4',
    resourceCost: 28,
    resourceLabel: 'Res',
    element: 'earth',
    secondaryElement: 'fire',
    powerMultiplier: 2.24,
    targetMode: 'aoe',
    aoeDamageScale: 0.86,
    armorBreakPct: 24,
    appliesStatus: 'burning',
    statusChance: 0.75,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'builder',
    travelArchetype: 'ground_aoe',
    description:
      'Rupture molten bedrock across all enemies for 224% MAG Earth + Fire AoE damage, Armor Break 24%, and 75% Burning.',
  },
  {
    id: 'craft_spell_zephyr_maelstrom',
    name: 'Zephyr Maelstrom',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'monk', 'warden', 'sword_dancer'],
    tierUnlock: 5,
    levelReq: 100,
    milestoneId: 'craft_t5',
    resourceCost: 34,
    resourceLabel: 'Res',
    element: 'wind',
    secondaryElement: 'storm',
    powerMultiplier: 2.55,
    targetMode: 'aoe',
    aoeDamageScale: 0.88,
    appliesStatus: 'slowed',
    statusChance: 0.9,
    enemyAccuracyPenaltyPct: 20,
    enemyAccuracyPenaltyTurns: 2,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'control',
    travelArchetype: 'ground_aoe',
    description:
      'Conjure a sweeping Wind + Storm cyclone hitting all enemies for 255% MAG damage, 90% Slowed, and -20% enemy Accuracy (2T).',
  },
  {
    id: 'craft_spell_sanguine_surge',
    name: 'Sanguine Surge',
    archetype: 'universal',
    allowedArchetypes: ['blood_mage', 'shadowmancer', 'mage'],
    tierUnlock: 6,
    levelReq: 125,
    milestoneId: 'craft_t6',
    resourceCost: 38,
    resourceLabel: 'Res',
    element: 'blood',
    secondaryElement: 'curse',
    powerMultiplier: 2.8,
    targetMode: 'aoe',
    aoeDamageScale: 0.86,
    appliesStatus: 'bleeding',
    statusChance: 0.95,
    lifestealPct: 0.14,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'primer',
    travelArchetype: 'ground_aoe',
    description:
      'Detonate a Blood + Curse shockwave hitting all enemies for 280% MAG damage, 95% Bleeding, and 14% Lifesteal.',
  },
  {
    id: 'craft_spell_twilight_purge',
    name: 'Astral Absolution',
    archetype: 'universal',
    allowedArchetypes: ['exorcist', 'mage', 'warden', 'skald', 'monk'],
    tierUnlock: 7,
    levelReq: 150,
    milestoneId: 'craft_t7',
    resourceCost: 30,
    resourceLabel: 'Res',
    element: 'astral',
    secondaryElement: 'curse',
    powerMultiplier: 0,
    cleanseDebuffs: 2,
    removeEnemyBuffs: 1,
    statModifiers: [
      { id: 'craft_abs_mag', target: 'self', stat: 'mag', direction: 'up', durationType: 'temp', pct: 28, turns: 3 },
      { id: 'craft_abs_def', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 22, turns: 3 },
    ],
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'control',
    cooldownTurns: 1,
    travelArchetype: 'ward_nova',
    description:
      'Sanctified incantation: Cleanse 2 self debuffs, strip 1 enemy buff, and gain +28% MAG & +22% DEF for 3 turns.',
  },
  {
    id: 'craft_spell_astral_prism_chain',
    name: 'Prism Refraction',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'exorcist', 'shadowmancer', 'sword_dancer'],
    tierUnlock: 8,
    levelReq: 175,
    milestoneId: 'craft_t8',
    resourceCost: 44,
    resourceLabel: 'Res',
    element: 'astral',
    powerMultiplier: 3.3,
    targetMode: 'chain',
    chainTargets: 4,
    chainDecayPct: 0.78,
    ignoreDefPct: 35,
    appliesStatus: 'blind',
    statusChance: 0.7,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'finisher',
    travelArchetype: 'projectile',
    description:
      'Refract starlight across up to 4 enemies for 330% MAG Astral damage, ignoring 35% DEF and inflicting 70% Blind.',
  },
  {
    id: 'craft_spell_cinder_eclipse',
    name: 'Cinder Eclipse',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'shadowmancer', 'exorcist', 'blood_mage'],
    tierUnlock: 9,
    levelReq: 200,
    milestoneId: 'craft_t9',
    resourceCost: 48,
    resourceLabel: 'Res',
    element: 'fire',
    secondaryElement: 'curse',
    powerMultiplier: 1.25,
    hitCount: 3,
    targetMode: 'multi_hit',
    appliesStatus: 'burning',
    statusChance: 0.9,
    secondaryStatus: { id: 'cursed', chance: 0.7 },
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'builder',
    travelArchetype: 'projectile',
    description:
      'Rain 3 eclipse firebolts at 125% MAG Fire + Curse damage each with 90% Burning and 70% Cursed.',
  },
  {
    id: 'craft_spell_world_tempest',
    name: 'Sovereign Tempest',
    archetype: 'universal',
    allowedArchetypes: ['mage', 'warden', 'skald', 'exorcist', 'sword_dancer'],
    tierUnlock: 10,
    levelReq: 225,
    milestoneId: 'craft_t10',
    resourceCost: 56,
    resourceLabel: 'Res',
    element: 'wind',
    secondaryElement: 'astral',
    powerMultiplier: 4.15,
    targetMode: 'aoe',
    aoeDamageScale: 0.92,
    ignoreDefPct: 45,
    appliesStatus: 'stunned',
    statusChance: 0.65,
    skillKind: 'spell',
    source: 'crafted',
    inheritable: false,
    tacticalRole: 'finisher',
    travelArchetype: 'ground_aoe',
    description:
      'Unleash a zenith Wind + Astral storm hitting all enemies for 415% MAG damage, ignoring 45% DEF with 65% Stun.',
  },
];

// Normalize allowedArchetypes on craft_spell_gale_shear cleanly without cast hacks
CRAFTABLE_SPELLS[0].allowedArchetypes = ['mage', 'warden', 'sword_dancer', 'monk', 'skald'];

export const CRAFTABLE_SPELL_RECIPES: Record<string, SpellCraftingRecipe> = {
  craft_spell_gale_shear: {
    spellId: 'craft_spell_gale_shear',
    vellumCost: 2,
    goldCost: 120,
    minTier: 1,
    categoryLabel: 'Wind Chain',
    craftNote: 'Bouncing T1 Wind spell for early multi-target encounters.',
  },
  craft_spell_crimson_laceration: {
    spellId: 'craft_spell_crimson_laceration',
    vellumCost: 3,
    goldCost: 320,
    minTier: 2,
    categoryLabel: 'Blood Primer',
    craftNote: 'Reliable Bleed + DEF shred sigil crafted from Arcane Vellum.',
  },
  craft_spell_tempest_arc: {
    spellId: 'craft_spell_tempest_arc',
    vellumCost: 4,
    goldCost: 700,
    minTier: 3,
    categoryLabel: 'Storm Conduit',
    craftNote: '3-target bouncing Storm/Water arc with Drench & Stun synergy.',
  },
  craft_spell_tectonic_cleave: {
    spellId: 'craft_spell_tectonic_cleave',
    vellumCost: 5,
    goldCost: 1450,
    minTier: 4,
    categoryLabel: 'Earth AoE',
    craftNote: 'Seismic AoE spell pairing Armor Break with Burning.',
  },
  craft_spell_zephyr_maelstrom: {
    spellId: 'craft_spell_zephyr_maelstrom',
    vellumCost: 7,
    goldCost: 2700,
    minTier: 5,
    categoryLabel: 'Wind AoE',
    craftNote: 'Full-field Wind + Storm vortex suppressing enemy accuracy.',
  },
  craft_spell_sanguine_surge: {
    spellId: 'craft_spell_sanguine_surge',
    vellumCost: 9,
    goldCost: 4400,
    minTier: 6,
    categoryLabel: 'Blood AoE',
    craftNote: 'Blood + Curse AoE pulse with guaranteed hemorrhage sustain.',
  },
  craft_spell_twilight_purge: {
    spellId: 'craft_spell_twilight_purge',
    vellumCost: 11,
    goldCost: 6500,
    minTier: 7,
    categoryLabel: 'Utility Support',
    craftNote: 'Self cleanse + enemy dispel rite usable even under Ward locks.',
  },
  craft_spell_astral_prism_chain: {
    spellId: 'craft_spell_astral_prism_chain',
    vellumCost: 14,
    goldCost: 9200,
    minTier: 8,
    categoryLabel: '4-Target Chain',
    craftNote: '4-target Astral chain piercing 35% DEF across packs.',
  },
  craft_spell_cinder_eclipse: {
    spellId: 'craft_spell_cinder_eclipse',
    vellumCost: 17,
    goldCost: 12800,
    minTier: 9,
    categoryLabel: '3× Multi-Hit',
    craftNote: 'Triple-bolt Fire + Curse barrage rolling 3 independent crits.',
  },
  craft_spell_world_tempest: {
    spellId: 'craft_spell_world_tempest',
    vellumCost: 22,
    goldCost: 19000,
    minTier: 10,
    categoryLabel: 'Pinnacle AoE',
    craftNote: 'Grand Tier 10 Wind + Astral cataclysm piercing 45% DEF.',
  },
};

const CRAFTABLE_SPELL_MAP = new Map<string, SkillDefinition>(
  CRAFTABLE_SPELLS.map((s) => [s.id, s])
);

export function getCraftableSpellById(spellId: string): SkillDefinition | undefined {
  return CRAFTABLE_SPELL_MAP.get(spellId);
}

export function getCraftableSpellRecipe(spellId: string): SpellCraftingRecipe | undefined {
  return CRAFTABLE_SPELL_RECIPES[spellId];
}

export function computeVictoryVellumReward(params: {
  enemyTier: number;
  wasBoss?: boolean;
  isRaid?: boolean;
  isDungeonEncounter?: boolean;
  isGauntletEncounter?: boolean;
  isStygianRiftEncounter?: boolean;
  isBossRuneSpawn?: boolean;
}): number {
  const tier = Math.max(1, Math.min(10, Math.round(params.enemyTier || 1)));
  let reward = tier >= 5 ? 2 : 1;
  if (params.wasBoss) reward += tier >= 6 ? 3 : 2;
  if (params.isDungeonEncounter) reward += 2;
  if (params.isRaid || params.isGauntletEncounter || params.isStygianRiftEncounter) {
    reward += 3;
  }
  if (params.isBossRuneSpawn) {
    reward = Math.max(1, Math.floor(reward * 0.5));
  }
  return reward;
}

export function computeSalvageVellumBonus(rarity: LootRarity): number {
  switch (rarity) {
    case 'Mythic':
    case 'Legendary':
      return 3;
    case 'Ornate':
      return 2;
    case 'Advanced':
    case 'Standard':
      return 1;
    case 'Basic':
    default:
      return 0;
  }
}

// =============================================================================
// 5-PART MODULAR SPELL & SKILL FORGING SYSTEM
// (2 Damage Cores + 1 Effect Stone + 1 Inscription + 1 Binding Catalyst)
// =============================================================================

import type { ElementType, StatModifierSpec, StatusEffectId, SummonAiSkillSpec } from './classData';
import type {
  CustomCraftedSpellRecipe,
  HeroBuildState,
  SkillTargetingMode,
  SpellCatalystPartId,
  SpellCorePartId,
  SpellCraftPartId,
  SpellInscriptionPartId,
  SpellStonePartId,
} from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';

export type SpellCraftPartKind = 'core' | 'stone' | 'inscription' | 'catalyst';

export interface SpellCorePartDef {
  id: SpellCorePartId;
  kind: 'core';
  name: string;
  shortName: string;
  element: ElementType;
  atkWeight: number;
  magWeight: number;
  primaryStatus: StatusEffectId;
  statusChance: number;
  accentHex: string;
  prefixWord: string;
  nounWord: string;
  summonName: string;
  summonSprite: SpriteKey;
  dropWeight: number;
  description: string;
}

export interface SpellStonePartDef {
  id: SpellStonePartId;
  kind: 'stone';
  name: string;
  shortName: string;
  targetMode: SkillTargetingMode;
  hitCount: number;
  cleaveSplashPct?: number;
  aoeDamageScale?: number;
  chainTargets?: number;
  chainDecayPct?: number;
  randomMultiTarget?: boolean;
  atkWeight: number;
  magWeight: number;
  basePowerScalar: number;
  costDelta: number;
  accentHex: string;
  deliveryNoun: string;
  summonRole: 'striker' | 'guardian' | 'mystic';
  dropWeight: number;
  description: string;
}

export interface SpellInscriptionPartDef {
  id: SpellInscriptionPartId;
  kind: 'inscription';
  name: string;
  shortName: string;
  roleKind: 'offensive' | 'defensive' | 'support' | 'summon';
  accentHex: string;
  roleVerb: string;
  dropWeight: number;
  description: string;
}

export interface SpellCatalystPartDef {
  id: SpellCatalystPartId;
  kind: 'catalyst';
  name: string;
  shortName: string;
  accentHex: string;
  traitLabel: string;
  dropWeight: number;
  description: string;
}

export type AnySpellCraftPartDef =
  | SpellCorePartDef
  | SpellStonePartDef
  | SpellInscriptionPartDef
  | SpellCatalystPartDef;

export const SPELL_CRAFT_CORE_CATALOG: SpellCorePartDef[] = [
  {
    id: 'core_physical',
    kind: 'core',
    name: 'Ironheart Martial Core',
    shortName: 'Physical',
    element: 'physical',
    atkWeight: 4,
    magWeight: 0,
    primaryStatus: 'maimed',
    statusChance: 0.72,
    accentHex: '#D4A24C',
    prefixWord: 'Ironbound',
    nounWord: 'Rend',
    summonName: 'War-Tusk Boar',
    summonSprite: 'war_boar_beast',
    dropWeight: 13,
    description: 'Dense martial core (+4 ATK / +0 MAG weight). Inflicts Maimed and favors physical skills.',
  },
  {
    id: 'core_earth',
    kind: 'core',
    name: 'Basalt Tectonic Core',
    shortName: 'Earth',
    element: 'earth',
    atkWeight: 3,
    magWeight: 1,
    primaryStatus: 'armor_break',
    statusChance: 0.7,
    accentHex: '#B45309',
    prefixWord: 'Tectonic',
    nounWord: 'Shatter',
    summonName: 'Standing Sentinel',
    summonSprite: 'standing_stone_warden',
    dropWeight: 12,
    description: 'Seismic stone core (+3 ATK / +1 MAG weight). Inflicts Armor Break and heavy stagger force.',
  },
  {
    id: 'core_blood',
    kind: 'core',
    name: 'Sanguine Vein Core',
    shortName: 'Blood',
    element: 'blood',
    atkWeight: 2,
    magWeight: 2,
    primaryStatus: 'bleeding',
    statusChance: 0.85,
    accentHex: '#EF4444',
    prefixWord: 'Crimson',
    nounWord: 'Hemorrhage',
    summonName: 'Scarlet Stalker',
    summonSprite: 'crimson_flail_bat',
    dropWeight: 10,
    description: 'Balanced hemomantic core (+2 ATK / +2 MAG weight). Inflicts high-chance Bleeding.',
  },
  {
    id: 'core_wind',
    kind: 'core',
    name: 'Tempest Zephyr Core',
    shortName: 'Air / Wind',
    element: 'wind',
    atkWeight: 1.5,
    magWeight: 2.5,
    primaryStatus: 'slowed',
    statusChance: 0.75,
    accentHex: '#7DD3FC',
    prefixWord: 'Gale',
    nounWord: 'Shear',
    summonName: 'Glacial Griffin',
    summonSprite: 'alpine_glacial_griffin',
    dropWeight: 11,
    description: 'Swift cyclonic core (+1.5 ATK / +2.5 MAG weight). Inflicts Slowed and evasion grace.',
  },
  {
    id: 'core_storm',
    kind: 'core',
    name: 'Fulmination Storm Core',
    shortName: 'Storm',
    element: 'storm',
    atkWeight: 1,
    magWeight: 3,
    primaryStatus: 'stunned',
    statusChance: 0.42,
    accentHex: '#FACC15',
    prefixWord: 'Stormforged',
    nounWord: 'Thunderclap',
    summonName: 'Thunderbird Spirit',
    summonSprite: 'piasa_thunderbird_boss',
    dropWeight: 11,
    description: 'Crackling lightning core (+1 ATK / +3 MAG weight). Can Stun and surges vs Drenched foes.',
  },
  {
    id: 'core_water',
    kind: 'core',
    name: 'Abyssal Tide Core',
    shortName: 'Water',
    element: 'water',
    atkWeight: 0.5,
    magWeight: 3.5,
    primaryStatus: 'drenched',
    statusChance: 0.85,
    accentHex: '#2563EB',
    prefixWord: 'Riptide',
    nounWord: 'Deluge',
    summonName: 'Kelpie Spirit',
    summonSprite: 'kelpie_loch_kelpfiend',
    dropWeight: 11,
    description: 'Tidal arcane core (+0.5 ATK / +3.5 MAG weight). Inflicts Drenched to prime Storm bursts.',
  },
  {
    id: 'core_fire',
    kind: 'core',
    name: 'Pyre Cinder Core',
    shortName: 'Fire',
    element: 'fire',
    atkWeight: 0.5,
    magWeight: 3.5,
    primaryStatus: 'burning',
    statusChance: 0.85,
    accentHex: '#F97316',
    prefixWord: 'Ember',
    nounWord: 'Conflagration',
    summonName: 'Ember Wisp',
    summonSprite: 'will_o_wisp_spirit',
    dropWeight: 11,
    description: 'Volatile solar core (+0.5 ATK / +3.5 MAG weight). Ignites enemies with Burning.',
  },
  {
    id: 'core_curse',
    kind: 'core',
    name: 'Umbral Hex Core',
    shortName: 'Hex',
    element: 'curse',
    atkWeight: 0,
    magWeight: 4,
    primaryStatus: 'cursed',
    statusChance: 0.8,
    accentHex: '#A855F7',
    prefixWord: 'Umbral',
    nounWord: 'Malediction',
    summonName: 'Spectral Knight',
    summonSprite: 'ghost_spectral_knight',
    dropWeight: 10,
    description: 'Pure occult core (+0 ATK / +4 MAG weight). Inflicts Cursed and weakens enemy output.',
  },
  {
    id: 'core_astral',
    kind: 'core',
    name: 'Starlight Astral Core',
    shortName: 'Astral',
    element: 'astral',
    atkWeight: 0,
    magWeight: 4,
    primaryStatus: 'blind',
    statusChance: 0.72,
    accentHex: '#F472B6',
    prefixWord: 'Astral',
    nounWord: 'Convergence',
    summonName: 'Astral Naga',
    summonSprite: 'astral_naga',
    dropWeight: 9,
    description: 'Celestial convergence core (+0 ATK / +4 MAG weight). Inflicts Blind and cosmic burst.',
  },
];

export const SPELL_CRAFT_STONE_CATALOG: SpellStonePartDef[] = [
  {
    id: 'stone_single',
    kind: 'stone',
    name: 'Apex Focus Stone',
    shortName: 'Single-Target',
    targetMode: 'single',
    hitCount: 1,
    atkWeight: 2,
    magWeight: 1,
    basePowerScalar: 1.08,
    costDelta: -2,
    accentHex: '#CBD5E1',
    deliveryNoun: 'Spike',
    summonRole: 'guardian',
    dropWeight: 20,
    description: 'Concentrates force onto one target (+2 ATK / +1 MAG weight). High single-target potency.',
  },
  {
    id: 'stone_cleave',
    kind: 'stone',
    name: 'Sweeping Cleave Stone',
    shortName: 'Cleave',
    targetMode: 'cleave',
    hitCount: 1,
    cleaveSplashPct: 0.62,
    atkWeight: 8,
    magWeight: 0,
    basePowerScalar: 0.98,
    costDelta: 2,
    accentHex: '#FBBF24',
    deliveryNoun: 'Cleave',
    summonRole: 'guardian',
    dropWeight: 18,
    description: 'Slashing cleave hitting primary + 62% splash (+8 ATK / +0 MAG weight). Cleave always forms a Slashing Skill.',
  },
  {
    id: 'stone_twin',
    kind: 'stone',
    name: 'Twin-Echo Stone',
    shortName: '2× Twin-Hit',
    targetMode: 'multi_hit',
    hitCount: 2,
    atkWeight: 1.5,
    magWeight: 1.5,
    basePowerScalar: 1.0,
    costDelta: 2,
    accentHex: '#38BDF8',
    deliveryNoun: 'Twin-Strike',
    summonRole: 'striker',
    dropWeight: 17,
    description: 'Splits delivery into 2 discrete strikes (+1.5 ATK / +1.5 MAG weight) rolling independent crits.',
  },
  {
    id: 'stone_tri',
    kind: 'stone',
    name: 'Tri-Vortex Stone',
    shortName: '3× Tri-Hit',
    targetMode: 'multi_hit',
    hitCount: 3,
    randomMultiTarget: false,
    atkWeight: 3.5,
    magWeight: 0,
    basePowerScalar: 1.04,
    costDelta: 5,
    accentHex: '#60A5FA',
    deliveryNoun: 'Flurry',
    summonRole: 'striker',
    dropWeight: 15,
    description: 'Unleashes a piercing 3-hit flurry (+3.5 ATK / +0 MAG weight) with multi-color tri-arrowheads.',
  },
  {
    id: 'stone_aoe',
    kind: 'stone',
    name: 'Cataclysm AoE Stone',
    shortName: 'AoE',
    targetMode: 'aoe',
    hitCount: 1,
    aoeDamageScale: 0.88,
    atkWeight: 0,
    magWeight: 3,
    basePowerScalar: 0.94,
    costDelta: 6,
    accentHex: '#FB7185',
    deliveryNoun: 'Nova',
    summonRole: 'mystic',
    dropWeight: 15,
    description: 'Crushing shockwave or full-field AoE blast (+0 ATK / +3 MAG weight). Favors Spells or Crushing Skills.',
  },
  {
    id: 'stone_chain',
    kind: 'stone',
    name: 'Conduit Chain Stone',
    shortName: 'Chain (3)',
    targetMode: 'chain',
    hitCount: 1,
    chainTargets: 3,
    chainDecayPct: 0.76,
    atkWeight: 0.5,
    magWeight: 2.5,
    basePowerScalar: 0.96,
    costDelta: 4,
    accentHex: '#C084FC',
    deliveryNoun: 'Conduit',
    summonRole: 'mystic',
    dropWeight: 15,
    description: 'Bounces across 3 enemies (+0.5 ATK / +2.5 MAG weight). Excels at chaining debuffs and wards.',
  },
];

export const SPELL_CRAFT_INSCRIPTION_CATALOG: SpellInscriptionPartDef[] = [
  {
    id: 'inscr_offensive',
    kind: 'inscription',
    name: 'Wrath Inscription (Offensive)',
    shortName: 'Offensive',
    roleKind: 'offensive',
    accentHex: '#F97316',
    roleVerb: 'Unleashes pure destructive power and amplified status affliction.',
    dropWeight: 34,
    description: 'Determines Offensive form: maximum ATK/MAG damage multiplier and status potency.',
  },
  {
    id: 'inscr_defensive',
    kind: 'inscription',
    name: 'Bulwark Inscription (Defensive)',
    shortName: 'Defensive',
    roleKind: 'defensive',
    accentHex: '#38BDF8',
    roleVerb: 'Combines an impact strike with Guard/Ward fortification and damage mitigation.',
    dropWeight: 24,
    description: 'Determines Defensive form: fortified Guard/Ward barrier, incoming DMG mitigation, and counter-force.',
  },
  {
    id: 'inscr_support',
    kind: 'inscription',
    name: 'Sanctum Inscription (Support)',
    shortName: 'Support',
    roleKind: 'support',
    accentHex: '#34D399',
    roleVerb: 'Channels healing, buffing, debuff cleansing, enemy dispels, and resource surge.',
    dropWeight: 22,
    description: 'Determines Support form: non-damaging Heal, Cleanse, Stat Surge, and enemy dispel tailored to your Cores + Stone.',
  },
  {
    id: 'inscr_summon',
    kind: 'inscription',
    name: 'Pact Inscription (Summon)',
    shortName: 'Summon',
    roleKind: 'summon',
    accentHex: '#2DD4BF',
    roleVerb: 'Conjures a companion spirit forged directly from your Damage Cores and Effect Stone.',
    dropWeight: 20,
    description: 'Determines Summon form: calls an elemental companion whose attacks scale off the forged ATK or MAG scale.',
  },
];

export const SPELL_CRAFT_CATALYST_CATALOG: SpellCatalystPartDef[] = [
  {
    id: 'cat_quicksilver',
    kind: 'catalyst',
    name: 'Quicksilver Catalyst',
    shortName: 'Quicksilver',
    accentHex: '#FB7185',
    traitLabel: '+14% Siphon & +10% SPD',
    dropWeight: 24,
    description: 'Imparts 14% Lifesteal (or +10% Heal / Syphon companion drain) and a +10% SPD tempo surge.',
  },
  {
    id: 'cat_prism',
    kind: 'catalyst',
    name: 'Refractive Prism Catalyst',
    shortName: 'Prism',
    accentHex: '#C084FC',
    traitLabel: '30% DEF Pierce & +15% Status',
    dropWeight: 22,
    description: 'Ignores 30% DEF, boosts status affliction by +15%, and adds +1 Chain bounce or +12% Splash.',
  },
  {
    id: 'cat_aether_thread',
    kind: 'catalyst',
    name: 'Aether Thread Catalyst',
    shortName: 'Aether Thread',
    accentHex: '#38BDF8',
    traitLabel: '-25% Cost & +15% Crit',
    dropWeight: 22,
    description: 'Reduces resource cost by 25% and adds +15% Crit Chance (+20% Crit Damage).',
  },
  {
    id: 'cat_titan_filigree',
    kind: 'catalyst',
    name: 'Titan Filigree Catalyst',
    shortName: 'Titan Filigree',
    accentHex: '#F59E0B',
    traitLabel: '+20% Power & Armor Break',
    dropWeight: 18,
    description: 'Boosts base potency by +20%, shreds 22% DEF / Armor Break, and strengthens Summon Guard intercept.',
  },
  {
    id: 'cat_elder_vellum',
    kind: 'catalyst',
    name: 'Elder Vellum Catalyst',
    shortName: 'Elder Vellum',
    accentHex: '#FDE047',
    traitLabel: '+30% Ascendant & Eternal Summon',
    dropWeight: 14,
    description: 'Rare zenith binding: +30% potency, +1 tier power bonus, and renders forged Summons Permanent Until Slain.',
  },
];

export const ALL_SPELL_CRAFT_PARTS: AnySpellCraftPartDef[] = [
  ...SPELL_CRAFT_CORE_CATALOG,
  ...SPELL_CRAFT_STONE_CATALOG,
  ...SPELL_CRAFT_INSCRIPTION_CATALOG,
  ...SPELL_CRAFT_CATALYST_CATALOG,
];

export const SPELL_CRAFT_PART_BY_ID: Record<SpellCraftPartId, AnySpellCraftPartDef> = Object.fromEntries(
  ALL_SPELL_CRAFT_PARTS.map((p) => [p.id, p])
) as Record<SpellCraftPartId, AnySpellCraftPartDef>;

export interface CustomSpellScaleEvaluation {
  core1: SpellCorePartDef;
  core2: SpellCorePartDef;
  stone: SpellStonePartDef;
  inscription: SpellInscriptionPartDef;
  catalyst: SpellCatalystPartDef;
  atkWeight: number;
  magWeight: number;
  scalingStat: 'atk' | 'mag';
  skillKind: 'skill' | 'spell';
  scalingBadgeLabel: 'Physical Skill (ATK)' | 'Magic Spell (MAG)';
  effectiveTier: number;
  resourceCost: number;
}

export function evaluateCustomSpellPreview(input: {
  core1Id: SpellCorePartId;
  core2Id: SpellCorePartId;
  stoneId: SpellStonePartId;
  inscriptionId: SpellInscriptionPartId;
  catalystId: SpellCatalystPartId;
  heroTier: number;
}): CustomSpellScaleEvaluation {
  const core1 = SPELL_CRAFT_CORE_CATALOG.find((c) => c.id === input.core1Id) ?? SPELL_CRAFT_CORE_CATALOG[0];
  const core2 = SPELL_CRAFT_CORE_CATALOG.find((c) => c.id === input.core2Id) ?? SPELL_CRAFT_CORE_CATALOG[1];
  const stone = SPELL_CRAFT_STONE_CATALOG.find((s) => s.id === input.stoneId) ?? SPELL_CRAFT_STONE_CATALOG[0];
  const inscription =
    SPELL_CRAFT_INSCRIPTION_CATALOG.find((i) => i.id === input.inscriptionId) ??
    SPELL_CRAFT_INSCRIPTION_CATALOG[0];
  const catalyst =
    SPELL_CRAFT_CATALYST_CATALOG.find((k) => k.id === input.catalystId) ?? SPELL_CRAFT_CATALYST_CATALOG[0];

  const atkWeight = Number((core1.atkWeight + core2.atkWeight + stone.atkWeight).toFixed(1));
  const magWeight = Number((core1.magWeight + core2.magWeight + stone.magWeight).toFixed(1));
  // Combined 3 parts (Core 1 + Core 2 + Effect Stone) determine MAG vs ATK scale; exact tie resolves via martial stone/core bias
  const scalingStat: 'atk' | 'mag' =
    atkWeight > magWeight
      ? 'atk'
      : magWeight > atkWeight
        ? 'mag'
        : stone.atkWeight >= stone.magWeight && core1.atkWeight >= core1.magWeight
          ? 'atk'
          : 'mag';
  const skillKind: 'skill' | 'spell' = scalingStat === 'atk' ? 'skill' : 'spell';
  const scalingBadgeLabel =
    scalingStat === 'atk' ? 'Physical Skill (ATK)' : 'Magic Spell (MAG)';

  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(input.heroTier || 1)));
  const effectiveTier = Math.min(
    10,
    clampedHeroTier + (catalyst.id === 'cat_elder_vellum' ? 1 : 0)
  );
  const rawCost =
    18 +
    effectiveTier * 2 +
    stone.costDelta +
    (inscription.roleKind === 'summon' ? 6 : inscription.roleKind === 'support' ? -2 : 0);
  const resourceCost = Math.max(
    10,
    Math.round(rawCost * (catalyst.id === 'cat_aether_thread' ? 0.75 : 1))
  );

  return {
    core1,
    core2,
    stone,
    inscription,
    catalyst,
    atkWeight,
    magWeight,
    scalingStat,
    skillKind,
    scalingBadgeLabel,
    effectiveTier,
    resourceCost,
  };
}

export function generateDefaultCraftedSpellName(input: {
  core1Id: SpellCorePartId;
  core2Id: SpellCorePartId;
  stoneId: SpellStonePartId;
  inscriptionId: SpellInscriptionPartId;
  catalystId: SpellCatalystPartId;
}): string {
  const core1 = SPELL_CRAFT_CORE_CATALOG.find((c) => c.id === input.core1Id) ?? SPELL_CRAFT_CORE_CATALOG[0];
  const core2 = SPELL_CRAFT_CORE_CATALOG.find((c) => c.id === input.core2Id) ?? SPELL_CRAFT_CORE_CATALOG[1];
  const stone = SPELL_CRAFT_STONE_CATALOG.find((s) => s.id === input.stoneId) ?? SPELL_CRAFT_STONE_CATALOG[0];
  const inscr =
    SPELL_CRAFT_INSCRIPTION_CATALOG.find((i) => i.id === input.inscriptionId) ??
    SPELL_CRAFT_INSCRIPTION_CATALOG[0];

  if (inscr.roleKind === 'summon') {
    const prefix = core1.id === core2.id ? 'Elder' : core2.prefixWord;
    return `${prefix} ${core1.summonName}`;
  }
  if (inscr.roleKind === 'support') {
    const titleWord =
      stone.targetMode === 'aoe'
        ? 'Chorus'
        : stone.targetMode === 'chain'
          ? 'Conduit'
          : stone.targetMode === 'multi_hit'
            ? 'Cadence'
            : 'Rite';
    return `${core1.prefixWord} ${titleWord}`;
  }
  if (inscr.roleKind === 'defensive') {
    const defWord =
      stone.targetMode === 'cleave'
        ? 'Repulse'
        : stone.targetMode === 'aoe'
          ? 'Bastion'
          : 'Aegis';
    return `${core1.prefixWord} ${defWord}`;
  }
  return core1.id === core2.id
    ? `Pure ${core1.prefixWord} ${stone.deliveryNoun}`
    : `${core1.prefixWord} ${core2.nounWord}`;
}

export function compileCustomCraftedSpell(recipe: CustomCraftedSpellRecipe): SkillDefinition {
  const evalRes = evaluateCustomSpellPreview({
    core1Id: recipe.core1Id,
    core2Id: recipe.core2Id,
    stoneId: recipe.stoneId,
    inscriptionId: recipe.inscriptionId,
    catalystId: recipe.catalystId,
    heroTier: recipe.forgedAtTier,
  });

  const { core1, core2, stone, inscription, catalyst, scalingStat, skillKind, effectiveTier, resourceCost } =
    evalRes;
  const dualSameCore = core1.id === core2.id;
  const primaryElement = core1.element;
  const secondaryElement = dualSameCore ? undefined : core2.element;
  const pureResonanceBonus = dualSameCore ? 1.08 : 1.0;

  const catalystPotencyMult =
    catalyst.id === 'cat_elder_vellum'
      ? 1.3
      : catalyst.id === 'cat_titan_filigree'
        ? 1.2
        : 1.0;

  const tierBaseMult = 1.32 + effectiveTier * 0.25;
  const statusBonus =
    (catalyst.id === 'cat_prism' ? 0.15 : 0) + (dualSameCore ? 0.12 : 0);
  const primaryStatusChance = Math.min(1, Number((core1.statusChance + statusBonus).toFixed(2)));
  const secondaryStatusSpec =
    !dualSameCore && core2.primaryStatus !== core1.primaryStatus
      ? {
          id: core2.primaryStatus,
          chance: Math.min(1, Number((core2.statusChance * 0.72 + statusBonus * 0.5).toFixed(2))),
        }
      : undefined;

  const sharedBase: Omit<SkillDefinition, 'powerMultiplier' | 'description'> = {
    id: recipe.id,
    name: recipe.name.trim() || generateDefaultCraftedSpellName(recipe),
    archetype: 'universal',
    tierUnlock: effectiveTier,
    levelReq: Math.max(1, (effectiveTier - 1) * 25),
    milestoneId: `custom_forge_t${effectiveTier}`,
    resourceCost,
    resourceLabel: 'Res',
    element: primaryElement,
    secondaryElement,
    skillKind,
    customScalingStat: scalingStat,
    craftedComponents: {
      core1Id: recipe.core1Id,
      core2Id: recipe.core2Id,
      stoneId: recipe.stoneId,
      inscriptionId: recipe.inscriptionId,
      catalystId: recipe.catalystId,
    },
    source: 'crafted',
    inheritable: false,
    ...(catalyst.id === 'cat_aether_thread'
      ? { critChanceBonus: 15, critDamageBonusPct: 20 }
      : {}),
    ...(catalyst.id === 'cat_quicksilver' ? { lifestealPct: 0.14 } : {}),
    ...(catalyst.id === 'cat_prism' ? { ignoreDefPct: 30 } : {}),
    ...(catalyst.id === 'cat_titan_filigree'
      ? { shredDefPct: 22, armorBreakPct: 22, armorBreakTurns: 2 }
      : {}),
  };

  const statTag = scalingStat === 'atk' ? 'ATK' : 'MAG';
  const kindWord = skillKind === 'skill' ? 'Skill' : 'Spell';
  const elLabel = secondaryElement
    ? `${core1.shortName} + ${core2.shortName}`
    : `${core1.shortName} (Resonant)`;
  const stoneCleaveSplash =
    stone.targetMode === 'cleave'
      ? Math.min(0.85, (stone.cleaveSplashPct ?? 0.6) + (catalyst.id === 'cat_prism' ? 0.12 : 0))
      : undefined;
  const stoneChainTargets =
    stone.targetMode === 'chain'
      ? (stone.chainTargets ?? 3) + (catalyst.id === 'cat_prism' ? 1 : 0)
      : undefined;
  const stoneAoeScale =
    stone.targetMode === 'aoe'
      ? Math.min(1.0, (stone.aoeDamageScale ?? 0.88) + (catalyst.id === 'cat_prism' ? 0.08 : 0))
      : undefined;

  if (inscription.roleKind === 'summon') {
    const summonBasePower = Number(
      ((0.88 + effectiveTier * 0.09) * catalystPotencyMult * pureResonanceBonus).toFixed(2)
    );
    const maxHpPct = Number(
      Math.min(
        0.72,
        0.26 +
          effectiveTier * 0.025 +
          (stone.summonRole === 'guardian' ? 0.08 : 0) +
          (catalyst.id === 'cat_titan_filigree' ? 0.08 : 0)
      ).toFixed(2)
    );
    const guardSharePct = Number(
      Math.min(
        0.45,
        (stone.summonRole === 'guardian' ? 0.24 : 0.14) +
          (catalyst.id === 'cat_titan_filigree' ? 0.1 : 0)
      ).toFixed(2)
    );
    const isPermanent = catalyst.id === 'cat_elder_vellum' || effectiveTier >= 8;
    const durationTurns = isPermanent ? 99 : 4 + (catalyst.id === 'cat_prism' ? 1 : 0);
    const summonName = dualSameCore
      ? `Elder ${core1.summonName}`
      : `${core2.prefixWord} ${core1.summonName}`;
    const aiToolkit: SummonAiSkillSpec[] = [
      {
        id: `${recipe.id}_ai_assault`,
        name: `${core1.prefixWord} Strike`,
        roleTag: 'assault',
        powerMult: stone.hitCount >= 2 ? 1.15 : 1.0,
        elementOverride: primaryElement,
        ...(catalyst.id === 'cat_quicksilver' ? { syphonTargetHpPct: 0.04 } : {}),
      },
      {
        id: `${recipe.id}_ai_afflict`,
        name: `${core2.prefixWord} Surge`,
        roleTag: 'afflict',
        powerMult: 0.92,
        elementOverride: secondaryElement ?? primaryElement,
        bonusStatus: core2.primaryStatus,
        ...(stone.targetMode === 'aoe' || stone.summonRole === 'mystic'
          ? { wardGainPct: 0.08 }
          : {}),
      },
    ];
    return {
      ...sharedBase,
      powerMultiplier: 0,
      targetMode: 'single',
      cooldownTurns: 2,
      tacticalRole: 'summon',
      travelArchetype: 'ward_nova',
      summon: {
        id: `craft_sum_${recipe.id}`,
        name: summonName,
        sprite: core1.summonSprite,
        element: primaryElement,
        role: stone.summonRole,
        powerMultiplier: summonBasePower,
        maxHpPct,
        durationTurns,
        permanentUntilSlain: isPermanent,
        guardSharePct,
        statusOnHit: { id: core1.primaryStatus, chance: Math.min(0.95, primaryStatusChance) },
        auraStat: {
          stat: scalingStat,
          pct: Math.round(6 + effectiveTier * 1.1),
        },
        customScalingStat: scalingStat,
        aiToolkit,
      },
      description: `Forged Summon ${kindWord} (${statTag}): Conjures ${summonName} (${elLabel}, ${Math.round(
        summonBasePower * 100
      )}% ${statTag} power, ${Math.round(guardSharePct * 100)}% Intercept${
        isPermanent ? ', Permanent' : `, ${durationTurns}T`
      }). Catalyst: ${catalyst.traitLabel}.`,
    };
  }

  if (inscription.roleKind === 'support') {
    const buffPct = Math.round(
      (16 + effectiveTier * 1.8) * catalystPotencyMult * pureResonanceBonus
    );
    const buffTurns =
      2 + (catalyst.id === 'cat_prism' || catalyst.id === 'cat_elder_vellum' ? 1 : 0);
    const healPct = Number(
      (
        (0.14 + effectiveTier * 0.015) *
        (catalyst.id === 'cat_quicksilver' ? 1.15 : catalystPotencyMult * 0.92)
      ).toFixed(2)
    );
    const wardGainPct = Number(
      (
        (stone.targetMode === 'aoe' ? 0.28 : 0.22) +
        effectiveTier * 0.018
      ).toFixed(2)
    );
    const statModifiers: StatModifierSpec[] = [
      {
        id: `${recipe.id}_buff_primary`,
        target: 'self',
        stat: scalingStat,
        direction: 'up',
        durationType: 'temp',
        pct: buffPct,
        turns: buffTurns,
      },
      {
        id: `${recipe.id}_buff_sec`,
        target: 'self',
        stat:
          catalyst.id === 'cat_quicksilver'
            ? 'spd'
            : stone.targetMode === 'cleave' || stone.targetMode === 'single'
              ? 'def'
              : 'crit',
        direction: 'up',
        durationType: 'temp',
        pct: Math.max(12, Math.round(buffPct * 0.75)),
        turns: buffTurns,
      },
      ...(secondaryElement === 'curse' || core1.element === 'curse'
        ? [
            {
              id: `${recipe.id}_debuff_enemy`,
              target: 'enemy' as const,
              stat: 'atk' as const,
              direction: 'down' as const,
              durationType: 'temp' as const,
              pct: Math.min(28, 12 + effectiveTier),
              turns: buffTurns,
            },
          ]
        : []),
    ];
    return {
      ...sharedBase,
      powerMultiplier: 0,
      targetMode: stone.targetMode,
      healPct,
      wardGainPct,
      cleanseDebuffs: stone.targetMode === 'aoe' || stone.targetMode === 'chain' ? 2 : 1,
      removeEnemyBuffs: stone.targetMode === 'chain' ? 1 : undefined,
      manaRestoreFlat: stone.targetMode === 'multi_hit' ? 16 : 10,
      statModifiers,
      cooldownTurns: 2,
      tacticalRole: 'ward_sustain',
      travelArchetype: 'ward_nova',
      description: `Forged Support ${kindWord} (${statTag}): Restores ${Math.round(
        healPct * 100
      )}% HP + ${Math.round(wardGainPct * 100)}% Ward, cleanses debuffs, and grants +${buffPct}% ${statTag} (${buffTurns}T). Catalyst: ${catalyst.traitLabel}.`,
    };
  }

  if (inscription.roleKind === 'defensive') {
    const defPowerMult = Number(
      (
        tierBaseMult *
        0.68 *
        stone.basePowerScalar *
        pureResonanceBonus *
        catalystPotencyMult /
        (stone.hitCount > 1 ? 1.0 : 1.0)
      ).toFixed(2)
    );
    const wardGainPct = Number(Math.min(0.58, 0.24 + effectiveTier * 0.024).toFixed(2));
    const tempMitPct = Math.min(35, 16 + effectiveTier * 2);
    return {
      ...sharedBase,
      powerMultiplier:
        stone.hitCount > 1 ? Number((defPowerMult / stone.hitCount).toFixed(2)) : defPowerMult,
      hitCount: stone.hitCount,
      targetMode: stone.targetMode,
      cleaveSplashPct: stoneCleaveSplash,
      chainTargets: stoneChainTargets,
      chainDecayPct: stone.chainDecayPct,
      aoeDamageScale: stoneAoeScale,
      appliesStatus: core1.primaryStatus,
      statusChance: primaryStatusChance,
      secondaryStatus: secondaryStatusSpec,
      selfBuff: scalingStat === 'atk' ? 'ironwall' : 'eclipse_ward',
      wardGainPct,
      tempDamageMitigationPct: tempMitPct,
      statModifiers: [
        {
          id: `${recipe.id}_def_up`,
          target: 'self',
          stat: 'def',
          direction: 'up',
          durationType: 'temp',
          pct: Math.round(18 + effectiveTier * 1.5),
          turns: 2 + (catalyst.id === 'cat_elder_vellum' ? 1 : 0),
        },
      ],
      cooldownTurns: 1,
      tacticalRole: 'ward_sustain',
      travelArchetype: stone.targetMode === 'aoe' ? 'ground_aoe' : 'ward_nova',
      description: `Forged Defensive ${kindWord} (${statTag}): Deals ${
        stone.hitCount > 1 ? `${stone.hitCount}×${Math.round((defPowerMult / stone.hitCount) * 100)}%` : `${Math.round(defPowerMult * 100)}%`
      } ${statTag} ${elLabel} (${stone.shortName}), grants +${Math.round(
        wardGainPct * 100
      )}% Ward & -${tempMitPct}% DMG Taken. Catalyst: ${catalyst.traitLabel}.`,
    };
  }

  // Offensive Inscription
  const totalOffMult = Number(
    (
      tierBaseMult *
      stone.basePowerScalar *
      pureResonanceBonus *
      catalystPotencyMult
    ).toFixed(2)
  );
  const perHitMult =
    stone.hitCount > 1 ? Number((totalOffMult / stone.hitCount).toFixed(2)) : totalOffMult;
  return {
    ...sharedBase,
    powerMultiplier: perHitMult,
    hitCount: stone.hitCount,
    targetMode: stone.targetMode,
    cleaveSplashPct: stoneCleaveSplash,
    chainTargets: stoneChainTargets,
    chainDecayPct: stone.chainDecayPct,
    aoeDamageScale: stoneAoeScale,
    appliesStatus: core1.primaryStatus,
    statusChance: primaryStatusChance,
    secondaryStatus: secondaryStatusSpec,
    tacticalRole: effectiveTier >= 7 ? 'finisher' : 'builder',
    travelArchetype:
      stone.targetMode === 'aoe' || stone.targetMode === 'cleave'
        ? 'ground_aoe'
        : skillKind === 'skill' && stone.targetMode !== 'chain'
          ? 'dash_lunge'
          : 'projectile',
    description: `Forged Offensive ${kindWord} (${statTag}): ${
      stone.hitCount > 1
        ? `Strikes ${stone.hitCount}× for ${Math.round(perHitMult * 100)}%`
        : `Deals ${Math.round(perHitMult * 100)}%`
    } ${statTag} ${elLabel} damage (${stone.shortName}) with ${Math.round(
      primaryStatusChance * 100
    )}% ${core1.primaryStatus}. Catalyst: ${catalyst.traitLabel}.`,
  };
}

export function getHeroCustomCraftedSkills(
  hero: Pick<HeroBuildState, 'customCraftedSpells'> | null | undefined
): SkillDefinition[] {
  const recipes = hero?.customCraftedSpells ?? [];
  const out: SkillDefinition[] = [];
  for (const r of recipes) {
    if (!r || !r.id || !r.core1Id || !r.core2Id || !r.stoneId || !r.inscriptionId || !r.catalystId) {
      continue;
    }
    out.push(compileCustomCraftedSpell(r));
  }
  return out;
}

export function getHeroCraftedSkills(
  hero: Pick<HeroBuildState, 'craftedSpellIds' | 'customCraftedSpells'> | null | undefined
): SkillDefinition[] {
  const craftedSet = new Set(hero?.craftedSpellIds ?? []);
  const staticOwned = CRAFTABLE_SPELLS.filter((s) => craftedSet.has(s.id));
  const customOwned = getHeroCustomCraftedSkills(hero);
  return [...staticOwned, ...customOwned];
}

export function buildHeroCraftedSkillMap(
  hero: Pick<HeroBuildState, 'craftedSpellIds' | 'customCraftedSpells'> | null | undefined
): Map<string, SkillDefinition> {
  const map = new Map<string, SkillDefinition>();
  for (const s of CRAFTABLE_SPELLS) map.set(s.id, s);
  for (const s of getHeroCustomCraftedSkills(hero)) map.set(s.id, s);
  return map;
}

function pickWeightedPart(rng: () => number): SpellCraftPartId {
  // Rare-category weighting: Cores (50%), Effect Stones (25%), Inscriptions (15%), Binding Catalysts (10%)
  const categoryRoll = rng();
  const pool: AnySpellCraftPartDef[] =
    categoryRoll < 0.5
      ? SPELL_CRAFT_CORE_CATALOG
      : categoryRoll < 0.75
        ? SPELL_CRAFT_STONE_CATALOG
        : categoryRoll < 0.9
          ? SPELL_CRAFT_INSCRIPTION_CATALOG
          : SPELL_CRAFT_CATALYST_CATALOG;
  const totalWeight = pool.reduce((sum, p) => sum + p.dropWeight, 0);
  let target = rng() * totalWeight;
  for (const part of pool) {
    target -= part.dropWeight;
    if (target <= 0) return part.id;
  }
  return pool[0].id;
}

/**
 * Rolls rare world drops of the 5 modular Spell & Skill Forging Parts.
 * Intentionally scarce so assembling a custom 5-part spell or skill feels earned.
 */
export function rollSpellCraftPartDrops(params: {
  enemyTier: number;
  isBoss?: boolean;
  isRaid?: boolean;
  isWorldEvent?: boolean;
  isDungeonEncounter?: boolean;
  dungeonWave?: number;
  isGauntletEncounter?: boolean;
  isStygianRiftEncounter?: boolean;
  isTreasureChest?: boolean;
  isBossRuneSpawn?: boolean;
  rng?: () => number;
}): Partial<Record<SpellCraftPartId, number>> {
  const rng = params.rng ?? Math.random;
  const tier = Math.max(1, Math.min(10, Math.round(params.enemyTier || 1)));
  let chance = 0.015; // Regular world mobs: 1.5%

  if (params.isTreasureChest) {
    chance = tier >= 7 ? 0.14 : 0.1;
  } else if (params.isRaid || params.isStygianRiftEncounter || params.isGauntletEncounter) {
    chance = 0.28;
  } else if (params.isBoss) {
    chance = params.isBossRuneSpawn ? 0.07 : 0.18;
  } else if (params.isDungeonEncounter) {
    chance = (params.dungeonWave ?? 1) >= 10 ? 0.24 : 0.06;
  } else if (params.isWorldEvent) {
    chance = 0.08;
  }

  if (params.isBossRuneSpawn && !params.isBoss) {
    chance *= 0.5;
  }

  const out: Partial<Record<SpellCraftPartId, number>> = {};
  if (rng() < chance) {
    const id1 = pickWeightedPart(rng);
    out[id1] = (out[id1] ?? 0) + 1;
  }

  // Ultra-rare 2nd part chance strictly on Endgame Raids, Rifts, or Deep Archons
  if ((params.isRaid || params.isStygianRiftEncounter) && rng() < 0.08) {
    const id2 = pickWeightedPart(rng);
    out[id2] = (out[id2] ?? 0) + 1;
  }

  return out;
}

