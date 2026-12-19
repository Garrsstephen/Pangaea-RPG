import type { ElementType, SkillDefinition, StatusEffectId } from './classData';
import type { ClassAscensionId } from '../types/game';

// =============================================================================
// CANONICAL SPELL, SKILL & STATUS EFFECT TAXONOMY AND STAT SCALING ENGINE
// =============================================================================
// Strictly separates:
//   1. Type Classification: Magic (Spell) vs. Physical (Skill) + Support group
//   2. Stat Scaling Rules:  MAG vs. ATK vs. DEF vs. RES vs. explicit MAG+RES (Heal)
//
// Authoritative Rules:
//   - Magic (Spell) Offensive: Fire, Earth, Storm, Hex, Astral (+ Water/Wind/Blood legacy spells)
//   - Magic (Spell) Support:   Evade, Heal, Ward, Cleanse
//   - Magic (Spell) Statuses:  Burn (Fire), Drenched (Water), Cursed (Hex), Suspend (Astral)
//
//   - Physical (Skill) Offensive: Stab, Crush, Slash, Poison
//   - Physical (Skill) Support:   Shielded, Guard
//   - Physical (Skill) Statuses:  Bleed (Stab), Maimed (Slash), Venom (Poison), Stun (Crush), Oiled
//
//   - Scaling Stat Mapping:
//     * Magic Damage (MAG):    Fire, Storm, Hex, Astral (+ Water/Wind/Blood), Burn, Heal (Direct Output)
//     * Physical Damage (ATK): Earth (Magic Spell!), Stab, Crush, Slash, Poison, Bleed, Venom (Maimed)
//                              (Zero Support skills/spells scale with Physical Damage)
//     * Defense (DEF):         Guard
//     * Resistance (RES):      Ward, Cleanse, Heal (Bounded Restorative Potency Multiplier — no double-count with MAG)
// =============================================================================

export type CanonicalAbilityCategory = 'magic_spell' | 'physical_skill';

export type MagicOffensiveSubtype =
  | 'Fire'
  | 'Earth'
  | 'Storm'
  | 'Hex'
  | 'Astral'
  | 'Water'
  | 'Wind'
  | 'Blood';

export type MagicSupportSubtype = 'Evade' | 'Heal' | 'Ward' | 'Cleanse';

export type PhysicalOffensiveSubtype = 'Stab' | 'Crush' | 'Slash' | 'Poison';

export type PhysicalSupportSubtype = 'Shielded' | 'Guard';

export type CanonicalSkillSubtype =
  | MagicOffensiveSubtype
  | MagicSupportSubtype
  | PhysicalOffensiveSubtype
  | PhysicalSupportSubtype;

export type CanonicalScalingStat = 'mag' | 'atk' | 'def' | 'res' | 'mag_res' | 'utility';

export interface StatusTaxonomyMeta {
  id: StatusEffectId;
  label: string;
  category: CanonicalAbilityCategory;
  categoryLabel: 'Magic Spell' | 'Physical Skill';
  sourceType: string | null;
  sourceDisplay: string;
  scalingStat: CanonicalScalingStat;
  scalingShortTag: 'MAG' | 'ATK' | 'DEF' | 'RES' | 'UTIL';
  scalingLabel: string;
}

export const STATUS_TAXONOMY_MAP: Record<StatusEffectId, StatusTaxonomyMeta> = {
  burning: {
    id: 'burning',
    label: 'Burn',
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    sourceType: 'Fire',
    sourceDisplay: 'Burn (Fire)',
    scalingStat: 'mag',
    scalingShortTag: 'MAG',
    scalingLabel: 'Magic Damage (MAG)',
  },
  drenched: {
    id: 'drenched',
    label: 'Drenched',
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    sourceType: 'Water',
    sourceDisplay: 'Drenched (Water)',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Elemental Primer (Storm +30% / Fire -28%)',
  },
  cursed: {
    id: 'cursed',
    label: 'Cursed',
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    sourceType: 'Hex',
    sourceDisplay: 'Cursed (Hex)',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Hex Affliction (-12% Offense · +15% Astral/Hex DMG)',
  },
  suspended: {
    id: 'suspended',
    label: 'Suspended',
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    sourceType: 'Astral',
    sourceDisplay: 'Suspended (Astral)',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Astral Control (Skips Turn · +15% Magic/Astral DMG)',
  },
  bleeding: {
    id: 'bleeding',
    label: 'Bleeding',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Stab',
    sourceDisplay: 'Bleeding (Stab)',
    scalingStat: 'atk',
    scalingShortTag: 'ATK',
    scalingLabel: 'Physical Damage (ATK)',
  },
  maimed: {
    id: 'maimed',
    label: 'Maimed',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Slash',
    sourceDisplay: 'Maimed (Slash)',
    scalingStat: 'atk',
    scalingShortTag: 'ATK',
    scalingLabel: 'Physical Damage (ATK)',
  },
  venom: {
    id: 'venom',
    label: 'Venom',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Poison',
    sourceDisplay: 'Venom (Poison)',
    scalingStat: 'atk',
    scalingShortTag: 'ATK',
    scalingLabel: 'Physical Damage (ATK)',
  },
  stunned: {
    id: 'stunned',
    label: 'Stun',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Crush',
    sourceDisplay: 'Stun (Crush)',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Crush Control (Skips Turn · +20% DMG Taken)',
  },
  oiled: {
    id: 'oiled',
    label: 'Oiled',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: null,
    sourceDisplay: 'Oiled',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Physical Primer (+28% Fire & +25% Burn DMG)',
  },
  slowed: {
    id: 'slowed',
    label: 'Slowed',
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    sourceType: 'Water',
    sourceDisplay: 'Slowed',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Control (-30% to -55% SPD)',
  },
  shielded: {
    id: 'shielded',
    label: 'Shielded',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Shielded',
    sourceDisplay: 'Shielded',
    scalingStat: 'def',
    scalingShortTag: 'DEF',
    scalingLabel: 'Defense Support (-45% Hit DMG)',
  },
  blind: {
    id: 'blind',
    label: 'Blind',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Poison',
    sourceDisplay: 'Blind',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Control (-35% Accuracy)',
  },
  armor_break: {
    id: 'armor_break',
    label: 'Armor-Broken',
    category: 'physical_skill',
    categoryLabel: 'Physical Skill',
    sourceType: 'Crush',
    sourceDisplay: 'Armor-Broken (Crush)',
    scalingStat: 'utility',
    scalingShortTag: 'UTIL',
    scalingLabel: 'Debuff (-25% DEF · +18% Physical DMG)',
  },
};

export function getStatusSourceDisplay(statusId: StatusEffectId): string {
  return STATUS_TAXONOMY_MAP[statusId]?.sourceDisplay ?? statusId;
}

export interface ResolvedSkillTaxonomy {
  category: CanonicalAbilityCategory;
  categoryLabel: 'Magic Spell' | 'Physical Skill';
  isSupport: boolean;
  supportGroupLabel: 'Support · Magic Spell' | 'Support · Physical Skill' | 'Magic Spell' | 'Physical Skill';
  subtype: CanonicalSkillSubtype;
  subtypeAccentHex: string;
  scalingStat: CanonicalScalingStat;
  scalingShortTag: 'MAG' | 'ATK' | 'DEF' | 'RES' | 'MAG + RES' | 'UTIL';
  scalingLabel: string;
  scalingFormulaNote: string;
  linkedStatusId?: StatusEffectId;
  linkedStatusDisplay?: string;
}

export const SUBTYPE_ACCENT_HEX: Record<CanonicalSkillSubtype, string> = {
  Fire: '#F97316',
  Earth: '#84CC16',
  Storm: '#60A5FA',
  Hex: '#A855F7',
  Astral: '#C084FC',
  Water: '#38BDF8',
  Wind: '#2DD4BF',
  Blood: '#E11D48',
  Evade: '#34D399',
  Heal: '#10B981',
  Ward: '#7DD3FC',
  Cleanse: '#67E8F9',
  Stab: '#F87171',
  Crush: '#F59E0B',
  Slash: '#E2E8F0',
  Poison: '#22C55E',
  Shielded: '#38BDF8',
  Guard: '#D4A24C',
};

function isPoisonThemedSkill(skill: SkillDefinition, hay: string): boolean {
  if (skill.appliesStatus === 'venom' || skill.secondaryStatus?.id === 'venom') return true;
  if (/\b(poison|venom|toxin|viper|blight|plague|acid|serpent_fang|envenom)\b/.test(hay)) return true;
  return false;
}

function inferPhysicalOffensiveSubtype(skill: SkillDefinition, hay: string): PhysicalOffensiveSubtype {
  if (isPoisonThemedSkill(skill, hay)) return 'Poison';
  if (
    skill.appliesStatus === 'stunned' ||
    skill.appliesStatus === 'armor_break' ||
    /\b(crush|smash|slam|hammer|maul|mace|quake_slam|palm|fist|kick|punch|impact|shatter|bash|stomp|breaker|crushing|boulder)\b/.test(
      hay
    )
  ) {
    return 'Crush';
  }
  if (
    skill.appliesStatus === 'bleeding' ||
    /\b(stab|pierce|piercing|thrust|impale|spear|lance|pike|javelin|arrow|bow|volley|snipe|shot|bolt|backstab|ambush|shiv|dagger|fang|skewer|puncture|needle)\b/.test(
      hay
    )
  ) {
    return 'Stab';
  }
  if (
    skill.appliesStatus === 'maimed' ||
    /\b(slash|cleave|rend|slice|cut|blade|sword|whirlwind|execute|reave|scythe|edge|shehai|sweep|flurry|lacerat)\b/.test(
      hay
    )
  ) {
    return 'Slash';
  }
  // Archetype fallbacks for unlabeled physical martial techniques
  if (skill.archetype === 'monk') return 'Crush';
  if (skill.archetype === 'rogue' || skill.archetype === 'warden') return 'Stab';
  return 'Slash';
}

function inferMagicOffensiveSubtype(element: ElementType, hay: string): MagicOffensiveSubtype {
  if (element === 'fire') return 'Fire';
  if (element === 'earth') return 'Earth';
  if (element === 'storm') return 'Storm';
  if (element === 'curse' || /\b(hex|curse|malediction|anathema|doom|wither|blight)\b/.test(hay)) {
    return 'Hex';
  }
  if (element === 'astral') return 'Astral';
  if (element === 'water') return 'Water';
  if (element === 'wind') return 'Wind';
  if (element === 'blood') return 'Blood';
  return 'Astral';
}

function applyAscensionTaxonomyOverride(
  tax: ResolvedSkillTaxonomy,
  ascensionId?: ClassAscensionId | null
): ResolvedSkillTaxonomy {
  if (ascensionId === 'mage_shadow_weaver' && !tax.isSupport && tax.scalingStat === 'atk') {
    const linkedDisplay =
      tax.linkedStatusId === 'bleeding'
        ? 'Bleed (MAG · Shadow-Weaver)'
        : tax.linkedStatusId === 'maimed'
          ? 'Maimed (MAG · Shadow-Weaver)'
          : tax.linkedStatusId === 'venom'
            ? 'Venom (MAG · Shadow-Weaver)'
            : tax.linkedStatusDisplay;
    return {
      ...tax,
      scalingStat: 'mag',
      scalingShortTag: 'MAG',
      scalingLabel: 'Magic Damage (MAG + 65% SPD · Shadow-Weaver)',
      scalingFormulaNote: `${tax.scalingFormulaNote} Shadow-Weaver Mastery: Converts Physical/Earth scaling to Magic Damage (MAG + 65% SPD) and scales Bleed, Maimed, and Venom DoTs with MAG.`,
      linkedStatusDisplay: linkedDisplay,
    };
  }
  return tax;
}

/**
 * Authoritative Skill/Spell Classification & Stat-Scaling Resolver.
 * Separates Type Classification (Magic Spell vs. Physical Skill vs. Support)
 * from Stat Scaling (MAG, ATK, DEF, RES, or explicit MAG + RES for Heal).
 */
export function resolveSkillTaxonomy(
  skill: SkillDefinition,
  ascensionId?: ClassAscensionId | null
): ResolvedSkillTaxonomy {
  return applyAscensionTaxonomyOverride(resolveBaseSkillTaxonomy(skill), ascensionId);
}

function resolveBaseSkillTaxonomy(skill: SkillDefinition): ResolvedSkillTaxonomy {
  const hay = `${skill.id} ${skill.name} ${skill.description}`.toLowerCase();
  const isNonDamaging = skill.powerMultiplier <= 0 && !skill.summon;
  const linkedStatusId = skill.appliesStatus ?? skill.secondaryStatus?.id;
  const linkedStatusDisplay = linkedStatusId ? getStatusSourceDisplay(linkedStatusId) : undefined;

  // -------------------------------------------------------------------------
  // 1. SUPPORT SPELLS & SUPPORT SKILLS (Zero Physical-Damage Scaling Here)
  // -------------------------------------------------------------------------
  if (isNonDamaging) {
    // Support Spell: Cleanse (scales with Resistance)
    if (skill.cleanseDebuffs && !skill.healPct && !skill.wardDamageAbsorbPct && !skill.wardGainPct) {
      return {
        category: 'magic_spell',
        categoryLabel: 'Magic Spell',
        isSupport: true,
        supportGroupLabel: 'Support · Magic Spell',
        subtype: 'Cleanse',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Cleanse,
        scalingStat: 'res',
        scalingShortTag: 'RES',
        scalingLabel: 'Resistance (RES)',
        scalingFormulaNote:
          'Magic Support Spell (Cleanse): Purges active afflictions & debuffs and grants a Resistance-scaled Purifying Ward buffer (+0.5% per 1% RES, amplified per purged affliction).',
        linkedStatusId,
        linkedStatusDisplay,
      };
    }

    // Support Spell: Ward (scales with Resistance)
    if (
      Boolean(skill.wardDamageAbsorbPct) ||
      Boolean(skill.wardOnIntScale) ||
      (Boolean(skill.wardGainPct) && !skill.healPct && skill.selfBuff !== 'ironwall') ||
      skill.selfBuff === 'eclipse_ward'
    ) {
      return {
        category: 'magic_spell',
        categoryLabel: 'Magic Spell',
        isSupport: true,
        supportGroupLabel: 'Support · Magic Spell',
        subtype: 'Ward',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Ward,
        scalingStat: 'res',
        scalingShortTag: 'RES',
        scalingLabel: 'Resistance (RES)',
        scalingFormulaNote:
          'Magic Support Spell (Ward): Ward barrier gain scales with Resistance (+0.5% per 1% RES, up to +32.5% at 65% RES); active Ward Skills absorb up to 100% post-mitigation.',
        linkedStatusId: linkedStatusId ?? 'shielded',
        linkedStatusDisplay: linkedStatusDisplay ?? 'Shielded',
      };
    }

    // Support Spell: Heal (explicit, non-double-counted MAG output + RES potency)
    if (Boolean(skill.healPct && skill.healPct > 0) && skill.selfBuff !== 'ironwall') {
      return {
        category: 'magic_spell',
        categoryLabel: 'Magic Spell',
        isSupport: true,
        supportGroupLabel: 'Support · Magic Spell',
        subtype: 'Heal',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Heal,
        scalingStat: 'mag_res',
        scalingShortTag: 'MAG + RES',
        scalingLabel: 'Magic (Output) + Resistance (Potency)',
        scalingFormulaNote:
          'Magic Support Spell (Heal): Base HP% + Magic Damage (MAG) direct output, then multiplied by Resistance (RES) restorative potency (+0.4% per 1% RES, capped at +26%). Zero double-counting.',
        linkedStatusId,
        linkedStatusDisplay,
      };
    }

    // Support Spell: Evade
    if (
      skill.selfBuff === 'shadow_evade' ||
      skill.selfBuff === 'wind_veil' ||
      Boolean(skill.tempEvasionBonusPct && skill.tempEvasionBonusPct > 0)
    ) {
      return {
        category: 'magic_spell',
        categoryLabel: 'Magic Spell',
        isSupport: true,
        supportGroupLabel: 'Support · Magic Spell',
        subtype: 'Evade',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Evade,
        scalingStat: 'utility',
        scalingShortTag: 'UTIL',
        scalingLabel: 'Evasion / Dodge Utility',
        scalingFormulaNote: 'Magic Support Spell (Evade): Grants guaranteed dodge / evasion turns.',
        linkedStatusId,
        linkedStatusDisplay,
      };
    }

    // Support Skill: Guard (scales with Defense)
    if (skill.selfBuff === 'ironwall' || /\b(guard|ironwall|bulwark|fortress|brace)\b/.test(hay)) {
      return {
        category: 'physical_skill',
        categoryLabel: 'Physical Skill',
        isSupport: true,
        supportGroupLabel: 'Support · Physical Skill',
        subtype: 'Guard',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Guard,
        scalingStat: 'def',
        scalingShortTag: 'DEF',
        scalingLabel: 'Defense (DEF)',
        scalingFormulaNote:
          'Physical Support Skill (Guard): Mitigation & brace potency scale with Defense (DEF), contributing toward the 65% Damage Mitigation cap before Ward.',
        linkedStatusId: linkedStatusId ?? 'shielded',
        linkedStatusDisplay: linkedStatusDisplay ?? 'Shielded',
      };
    }

    // Support Skill: Shielded (defensive martial stance / reflect / temp mitigation / physical buffs)
    if (
      skill.skillKind === 'skill' ||
      skill.element === 'physical' ||
      Boolean(skill.tempDamageMitigationPct) ||
      Boolean(skill.damageReflectPct) ||
      /\b(shield|parry|aegis|stance|deflect)\b/.test(hay)
    ) {
      return {
        category: 'physical_skill',
        categoryLabel: 'Physical Skill',
        isSupport: true,
        supportGroupLabel: 'Support · Physical Skill',
        subtype: 'Shielded',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Shielded,
        scalingStat: 'def',
        scalingShortTag: 'DEF',
        scalingLabel: 'Defense (DEF)',
        scalingFormulaNote:
          'Physical Support Skill (Shielded): Defensive posture & mitigation buffs reinforced by Defense (DEF).',
        linkedStatusId: linkedStatusId ?? 'shielded',
        linkedStatusDisplay: linkedStatusDisplay ?? 'Shielded',
      };
    }

    // Remaining non-damaging Magic Spells (Hex debuffs vs arcane buffs)
    if (
      skill.element === 'curse' ||
      skill.appliesStatus === 'cursed' ||
      skill.statModifiers?.some((m) => m.direction === 'down')
    ) {
      return {
        category: 'magic_spell',
        categoryLabel: 'Magic Spell',
        isSupport: false,
        supportGroupLabel: 'Magic Spell',
        subtype: 'Hex',
        subtypeAccentHex: SUBTYPE_ACCENT_HEX.Hex,
        scalingStat: 'mag',
        scalingShortTag: 'MAG',
        scalingLabel: 'Magic Damage (MAG)',
        scalingFormulaNote: 'Magic Spell (Hex): Inflicts Curse / stat debuffs aligned with Magic.',
        linkedStatusId: linkedStatusId ?? 'cursed',
        linkedStatusDisplay: linkedStatusDisplay ?? 'Cursed (Hex)',
      };
    }

    return {
      category: 'magic_spell',
      categoryLabel: 'Magic Spell',
      isSupport: true,
      supportGroupLabel: 'Support · Magic Spell',
      subtype: skill.cleanseDebuffs ? 'Cleanse' : 'Ward',
      subtypeAccentHex: SUBTYPE_ACCENT_HEX.Ward,
      scalingStat: 'res',
      scalingShortTag: 'RES',
      scalingLabel: 'Resistance (RES)',
      scalingFormulaNote:
        'Magic Support Spell: Protective/utility enchantment aligned with Resistance (RES).',
      linkedStatusId,
      linkedStatusDisplay,
    };
  }

  // -------------------------------------------------------------------------
  // 2. SUMMONS (Preserve Summon identity while tagging Magic vs Physical)
  // -------------------------------------------------------------------------
  if (skill.summon) {
    const isPhysSummon =
      skill.element === 'physical' ||
      (skill.element === 'earth' && isPoisonThemedSkill(skill, hay));
    if (isPhysSummon) {
      const subtype = inferPhysicalOffensiveSubtype(skill, hay);
      return {
        category: 'physical_skill',
        categoryLabel: 'Physical Skill',
        isSupport: false,
        supportGroupLabel: 'Physical Skill',
        subtype,
        subtypeAccentHex: SUBTYPE_ACCENT_HEX[subtype],
        scalingStat: 'atk',
        scalingShortTag: 'ATK',
        scalingLabel: 'Physical Damage (ATK)',
        scalingFormulaNote: `Physical Summon (${subtype}): Companion attacks scale with Physical Damage (ATK).`,
        linkedStatusId: skill.summon.statusOnHit?.id ?? linkedStatusId,
        linkedStatusDisplay: skill.summon.statusOnHit?.id
          ? getStatusSourceDisplay(skill.summon.statusOnHit.id)
          : linkedStatusDisplay,
      };
    }
    const subtype = inferMagicOffensiveSubtype(skill.element, hay);
    const scalesWithAtk = subtype === 'Earth';
    return {
      category: 'magic_spell',
      categoryLabel: 'Magic Spell',
      isSupport: false,
      supportGroupLabel: 'Magic Spell',
      subtype,
      subtypeAccentHex: SUBTYPE_ACCENT_HEX[subtype],
      scalingStat: scalesWithAtk ? 'atk' : 'mag',
      scalingShortTag: scalesWithAtk ? 'ATK' : 'MAG',
      scalingLabel: scalesWithAtk ? 'Physical Damage (ATK)' : 'Magic Damage (MAG)',
      scalingFormulaNote: scalesWithAtk
        ? 'Magic Summon (Earth): Classified as Magic Spell; scales with Physical Damage (ATK).'
        : `Magic Summon (${subtype}): Companion attacks scale with Magic Damage (MAG).`,
      linkedStatusId: skill.summon.statusOnHit?.id ?? linkedStatusId,
      linkedStatusDisplay: skill.summon.statusOnHit?.id
        ? getStatusSourceDisplay(skill.summon.statusOnHit.id)
        : linkedStatusDisplay,
    };
  }

  // -------------------------------------------------------------------------
  // 3. OFFENSIVE SPELLS & PHYSICAL SKILLS
  // -------------------------------------------------------------------------
  // Poison skills are ALWAYS Physical Skill (Poison) scaling with Physical Damage (ATK)
  if (isPoisonThemedSkill(skill, hay) && skill.element !== 'curse' && skill.element !== 'fire') {
    return {
      category: 'physical_skill',
      categoryLabel: 'Physical Skill',
      isSupport: false,
      supportGroupLabel: 'Physical Skill',
      subtype: 'Poison',
      subtypeAccentHex: SUBTYPE_ACCENT_HEX.Poison,
      scalingStat: 'atk',
      scalingShortTag: 'ATK',
      scalingLabel: 'Physical Damage (ATK)',
      scalingFormulaNote:
        'Physical Skill (Poison): Scales with Physical Damage (ATK); inflicts Venom (Poison) which also scales with ATK.',
      linkedStatusId: linkedStatusId ?? 'venom',
      linkedStatusDisplay: linkedStatusDisplay ?? 'Venom (Poison)',
    };
  }

  // Earth offensive abilities are ALWAYS Magic Spell (Earth) that scale with Physical Damage (ATK)!
  if (skill.element === 'earth') {
    return {
      category: 'magic_spell',
      categoryLabel: 'Magic Spell',
      isSupport: false,
      supportGroupLabel: 'Magic Spell',
      subtype: 'Earth',
      subtypeAccentHex: SUBTYPE_ACCENT_HEX.Earth,
      scalingStat: 'atk',
      scalingShortTag: 'ATK',
      scalingLabel: 'Physical Damage (ATK)',
      scalingFormulaNote:
        'Magic Spell (Earth): Classified as a Magic Spell, but its kinetic stone/tectonic impact scales strictly with Physical Damage (ATK).',
      linkedStatusId,
      linkedStatusDisplay,
    };
  }

  // Physical offensive skills (Stab / Crush / Slash)
  if (skill.element === 'physical') {
    const subtype = inferPhysicalOffensiveSubtype(skill, hay);
    return {
      category: 'physical_skill',
      categoryLabel: 'Physical Skill',
      isSupport: false,
      supportGroupLabel: 'Physical Skill',
      subtype,
      subtypeAccentHex: SUBTYPE_ACCENT_HEX[subtype],
      scalingStat: 'atk',
      scalingShortTag: 'ATK',
      scalingLabel: 'Physical Damage (ATK)',
      scalingFormulaNote: `Physical Skill (${subtype}): Scales with Physical Damage (ATK).`,
      linkedStatusId,
      linkedStatusDisplay,
    };
  }

  // Magic Spell offensive types: Fire, Storm, Hex (curse), Astral (+ Water/Wind/Blood)
  const magicSubtype = inferMagicOffensiveSubtype(skill.element, hay);
  return {
    category: 'magic_spell',
    categoryLabel: 'Magic Spell',
    isSupport: false,
    supportGroupLabel: 'Magic Spell',
    subtype: magicSubtype,
    subtypeAccentHex: SUBTYPE_ACCENT_HEX[magicSubtype],
    scalingStat: 'mag',
    scalingShortTag: 'MAG',
    scalingLabel: 'Magic Damage (MAG)',
    scalingFormulaNote: `Magic Spell (${magicSubtype}): Scales with Magic Damage (MAG).`,
    linkedStatusId,
    linkedStatusDisplay,
  };
}

// =============================================================================
// DETERMINISTIC STAT SCALING FORMULAS (GUARD -> DEF, WARD -> RES, HEAL -> MAG+RES)
// =============================================================================

/**
 * Guard scales with Defense (DEF) and contributes toward the strict 65% Damage Mitigation cap.
 * Baseline 28% + up to +24% from DEF (diminishing-returns curve against tier) × lineage multiplier,
 * hard-capped at 65% mitigation ceiling.
 */
export function computeGuardDefenseScaling(
  heroDef: number,
  heroTier: number,
  wardPotencyMultiplier = 1,
  maxMitigationCapPct = 65
): {
  baseGuardPct: number;
  defBonusPct: number;
  totalGuardMitPct: number;
  guardFraction: number;
} {
  const safeDef = Math.max(0, heroDef);
  const tierDenom = Math.max(120, Math.max(1, heroTier) * 220);
  const baseGuardPct = 28;
  const defBonusPct = Math.min(24, Math.round((safeDef / (safeDef + tierDenom)) * 30));
  const scaledPct = Math.round((baseGuardPct + defBonusPct) * Math.max(0.5, wardPotencyMultiplier));
  const totalGuardMitPct = Math.min(maxMitigationCapPct, Math.max(20, scaledPct));
  return {
    baseGuardPct,
    defBonusPct,
    totalGuardMitPct,
    guardFraction: totalGuardMitPct / 100,
  };
}

/**
 * Ward barrier gains scale with Resistance (RES):
 * +0.5% Ward gain per 1% RES (up to +32.5% bonus at the 65% RES cap).
 */
export function computeWardResistanceMultiplier(heroResPct: number): {
  resBonusPct: number;
  multiplier: number;
} {
  const clampedRes = Math.min(65, Math.max(0, heroResPct));
  const resBonusPct = Math.round(clampedRes * 0.5 * 10) / 10;
  return {
    resBonusPct,
    multiplier: 1 + resBonusPct / 100,
  };
}

/**
 * Cleanse scales with Resistance (RES):
 * Purging afflictions grants a Resistance-amplified Purifying Ward buffer
 * (base 4% Max Ward + 2.5% per purged affliction, scaled by RES up to +32.5% at 65% RES).
 */
export function computeCleanseResistanceWardBuffer(
  maxHeroWard: number,
  heroResPct: number,
  purgedCount: number
): {
  wardBuffer: number;
  resBonusPct: number;
} {
  if (maxHeroWard <= 0) {
    return { wardBuffer: 0, resBonusPct: 0 };
  }
  const { resBonusPct, multiplier } = computeWardResistanceMultiplier(heroResPct);
  const baseFrac = 0.04 + Math.min(4, Math.max(0, purgedCount)) * 0.025;
  const wardBuffer = Math.max(4, Math.round(maxHeroWard * baseFrac * multiplier));
  return {
    wardBuffer,
    resBonusPct,
  };
}

/**
 * Explicit, non-double-counted dual scaling for Heal spells:
 *   1. Base Pool:    heroMaxHp * healPct
 *   2. MAG Output:   + heroMag * min(1.5, healPct * 2.4)  (direct Magic healing power)
 *   3. RES Potency:  × (1 + min(65, heroResPct) * 0.004)  (bounded restorative potency multiplier, max +26%)
 *
 * MAG determines direct output while RES acts strictly as an independent bounded potency multiplier,
 * preventing silent double-counting.
 */
export function computeHealScalingAmount(
  heroMaxHp: number,
  healPct: number,
  heroMag: number,
  heroResPct: number,
  extraMultiplier = 1
): {
  baseHpPortion: number;
  magOutputBonus: number;
  resPotencyBonusPct: number;
  totalHeal: number;
} {
  if (healPct <= 0) {
    return { baseHpPortion: 0, magOutputBonus: 0, resPotencyBonusPct: 0, totalHeal: 0 };
  }
  const baseHpPortion = Math.round(Math.max(0, heroMaxHp) * healPct);
  const magCoeff = Math.min(1.5, Math.max(0.25, healPct * 2.4));
  const magOutputBonus = Math.round(Math.max(0, heroMag) * magCoeff);
  const clampedRes = Math.min(65, Math.max(0, heroResPct));
  const resPotencyBonusPct = Math.round(clampedRes * 0.4 * 10) / 10;
  const resPotencyMult = 1 + resPotencyBonusPct / 100;
  const totalHeal = Math.max(
    8,
    Math.round((baseHpPortion + magOutputBonus) * resPotencyMult * Math.max(0.1, extraMultiplier))
  );
  return {
    baseHpPortion,
    magOutputBonus,
    resPotencyBonusPct,
    totalHeal,
  };
}

export interface CanonicalTaxonomyReferenceRow {
  category: 'Magic Spell' | 'Physical Skill' | 'Support (Magic Spell)' | 'Support (Physical Skill)';
  kind: 'Offensive Type' | 'Support Type' | 'Status Effect';
  name: string;
  sourceLink: string;
  scalingStat: string;
  notes: string;
}

export const CANONICAL_TAXONOMY_TABLE: CanonicalTaxonomyReferenceRow[] = [
  // Magic Spell Offensive
  { category: 'Magic Spell', kind: 'Offensive Type', name: 'Fire', sourceLink: 'Burn (Fire)', scalingStat: 'Magic Damage (MAG)', notes: 'Single canonical Fire type' },
  { category: 'Magic Spell', kind: 'Offensive Type', name: 'Earth', sourceLink: '—', scalingStat: 'Physical Damage (ATK)', notes: 'Magic Spell type; kinetic damage scales with Physical Damage (ATK)' },
  { category: 'Magic Spell', kind: 'Offensive Type', name: 'Storm', sourceLink: '—', scalingStat: 'Magic Damage (MAG)', notes: 'Bonus +30% vs Drenched targets' },
  { category: 'Magic Spell', kind: 'Offensive Type', name: 'Hex', sourceLink: 'Cursed (Hex)', scalingStat: 'Magic Damage (MAG)', notes: 'Curse / dark malediction spells' },
  { category: 'Magic Spell', kind: 'Offensive Type', name: 'Astral', sourceLink: 'Suspend (Astral)', scalingStat: 'Magic Damage (MAG)', notes: 'Celestial & arcane spells' },
  // Magic Spell Support
  { category: 'Support (Magic Spell)', kind: 'Support Type', name: 'Evade', sourceLink: '—', scalingStat: 'Utility (Dodge)', notes: 'Grants guaranteed dodge / evasion turns' },
  { category: 'Support (Magic Spell)', kind: 'Support Type', name: 'Heal', sourceLink: '—', scalingStat: 'MAG (Output) + RES (Potency)', notes: 'Explicit dual scaling: MAG adds flat output, RES multiplies potency up to +26% (no double-count)' },
  { category: 'Support (Magic Spell)', kind: 'Support Type', name: 'Ward', sourceLink: 'Shielded', scalingStat: 'Resistance (RES)', notes: 'Barrier gain scales with RES (+0.5% per 1% RES); active Ward absorbs up to 100%' },
  { category: 'Support (Magic Spell)', kind: 'Support Type', name: 'Cleanse', sourceLink: '—', scalingStat: 'Resistance (RES)', notes: 'Purges debuffs/afflictions and grants a RES-scaled Purifying Ward buffer (+0.5% per 1% RES)' },
  // Magic Spell Statuses
  { category: 'Magic Spell', kind: 'Status Effect', name: 'Burn', sourceLink: 'Fire', scalingStat: 'Magic Damage (MAG)', notes: 'Periodic DoT (cannot crit); scales with caster MAG' },
  { category: 'Magic Spell', kind: 'Status Effect', name: 'Drenched', sourceLink: 'Water', scalingStat: 'Utility (Primer)', notes: '+30% Storm DMG taken · -28% Fire / -40% Burn' },
  { category: 'Magic Spell', kind: 'Status Effect', name: 'Cursed', sourceLink: 'Hex', scalingStat: 'Utility (Debuff)', notes: '-12% outgoing offense · +15% Astral/Hex DMG taken' },
  { category: 'Magic Spell', kind: 'Status Effect', name: 'Suspend', sourceLink: 'Astral', scalingStat: 'Utility (Control)', notes: 'Astral gravity lock: skips next turn & +15% Magic/Astral DMG taken' },
  // Physical Skill Offensive
  { category: 'Physical Skill', kind: 'Offensive Type', name: 'Stab', sourceLink: 'Bleed (Stab)', scalingStat: 'Physical Damage (ATK)', notes: 'Piercing thrusts, spears, daggers & bows' },
  { category: 'Physical Skill', kind: 'Offensive Type', name: 'Crush', sourceLink: 'Stun (Crush)', scalingStat: 'Physical Damage (ATK)', notes: 'Heavy slams, hammers, fists & armor shatters' },
  { category: 'Physical Skill', kind: 'Offensive Type', name: 'Slash', sourceLink: 'Maimed (Slash)', scalingStat: 'Physical Damage (ATK)', notes: 'Cleaving blades, swords & severing arcs' },
  { category: 'Physical Skill', kind: 'Offensive Type', name: 'Poison', sourceLink: 'Venom (Poison)', scalingStat: 'Physical Damage (ATK)', notes: 'Venomous strikes & toxic blades' },
  // Physical Skill Support
  { category: 'Support (Physical Skill)', kind: 'Support Type', name: 'Shielded', sourceLink: 'Shielded', scalingStat: 'Defense (DEF)', notes: 'Martial parries & defensive postures' },
  { category: 'Support (Physical Skill)', kind: 'Support Type', name: 'Guard', sourceLink: 'Shielded', scalingStat: 'Defense (DEF)', notes: 'Mitigation scales with DEF toward 65% cap before Ward' },
  // Physical Skill Statuses
  { category: 'Physical Skill', kind: 'Status Effect', name: 'Bleed', sourceLink: 'Stab', scalingStat: 'Physical Damage (ATK)', notes: 'Periodic DoT (cannot crit); scales with caster ATK' },
  { category: 'Physical Skill', kind: 'Status Effect', name: 'Maimed', sourceLink: 'Slash', scalingStat: 'Physical Damage (ATK)', notes: 'Deep laceration DoT (cannot crit); scales with caster ATK' },
  { category: 'Physical Skill', kind: 'Status Effect', name: 'Venom', sourceLink: 'Poison', scalingStat: 'Physical Damage (ATK)', notes: 'Toxin DoT (cannot crit); scales with caster ATK & stacks' },
  { category: 'Physical Skill', kind: 'Status Effect', name: 'Stun', sourceLink: 'Crush', scalingStat: 'Utility (Control)', notes: 'Skips next turn & +20% all DMG taken' },
  { category: 'Physical Skill', kind: 'Status Effect', name: 'Oiled', sourceLink: 'Physical Primer', scalingStat: 'Utility (Primer)', notes: '+28% Fire & +25% Burn DMG taken' },
];
