import type { ClassAscensionId } from '../types/game';
import type { ArchetypeId, SkillDefinition } from './classData';
import { getActiveSkillSlotCap } from './classData';
import { resolveSkillTaxonomy } from './combatTaxonomy';

// =============================================================================
// CLASS SHOWCASE PRESETS — PRIMERS, CATEGORY EXTRACTORS & LOADOUT GUIDANCE
// =============================================================================

export type ShowcaseSkillCategory =
  | 'offensive'
  | 'ward'
  | 'buff'
  | 'debuff'
  | 'healing'
  | 'cleanse';

export interface ShowcaseCategoryMeta {
  id: ShowcaseSkillCategory;
  label: string;
  shortLabel: string;
  accentHex: string;
  textClass: string;
}

export const SHOWCASE_CATEGORY_ORDER: ShowcaseSkillCategory[] = [
  'offensive',
  'ward',
  'buff',
  'debuff',
  'healing',
  'cleanse',
];

export const SHOWCASE_CATEGORY_META: Record<ShowcaseSkillCategory, ShowcaseCategoryMeta> = {
  offensive: {
    id: 'offensive',
    label: 'Offensive',
    shortLabel: 'OFF',
    accentHex: '#F87171',
    textClass: 'text-rose-300',
  },
  ward: {
    id: 'ward',
    label: 'Ward',
    shortLabel: 'WARD',
    accentHex: '#38BDF8',
    textClass: 'text-sky-300',
  },
  buff: {
    id: 'buff',
    label: 'Buff',
    shortLabel: 'BUFF',
    accentHex: '#FBBF24',
    textClass: 'text-amber-300',
  },
  debuff: {
    id: 'debuff',
    label: 'Debuff',
    shortLabel: 'DEBUFF',
    accentHex: '#C084FC',
    textClass: 'text-purple-300',
  },
  healing: {
    id: 'healing',
    label: 'Healing',
    shortLabel: 'HEAL',
    accentHex: '#34D399',
    textClass: 'text-emerald-300',
  },
  cleanse: {
    id: 'cleanse',
    label: 'Cleanse',
    shortLabel: 'CLEANSE',
    accentHex: '#67E8F9',
    textClass: 'text-cyan-300',
  },
};

/**
 * Derives exact combat category tags (Offensive, Ward, Buff, Debuff, Healing, Cleanse)
 * directly from a skill's authoritative engine fields.
 */
export function getSkillShowcaseCategories(skill: SkillDefinition): ShowcaseSkillCategory[] {
  const cats: ShowcaseSkillCategory[] = [];
  const hasOffense = skill.powerMultiplier > 0 || Boolean(skill.summon);
  const hasWard =
    Boolean(skill.wardDamageAbsorbPct && skill.wardDamageAbsorbPct > 0) ||
    Boolean(skill.wardGainPct && skill.wardGainPct > 0) ||
    Boolean(skill.wardBonusIfSpiritBladePct && skill.wardBonusIfSpiritBladePct > 0) ||
    Boolean(skill.wardOnIntScale) ||
    skill.selfBuff === 'eclipse_ward' ||
    skill.selfBuff === 'ironwall';
  const hasHealing = Boolean(skill.healPct && skill.healPct > 0);
  const hasCleanse = Boolean(skill.cleanseDebuffs);
  const hasSelfBuff =
    Boolean(skill.statModifiers?.some((m) => m.target === 'self' && m.direction === 'up')) ||
    Boolean(skill.selfBuff) ||
    Boolean(skill.tempEvasionBonusPct && skill.tempEvasionBonusPct > 0) ||
    Boolean(skill.tempDamageMitigationPct && skill.tempDamageMitigationPct > 0) ||
    Boolean(skill.damageReflectPct && skill.damageReflectPct > 0) ||
    Boolean(skill.spiritBladeGain && skill.spiritBladeGain > 0) ||
    Boolean(skill.grantSpiritBladeBuff) ||
    Boolean(skill.comboBuilder);
  const hasDebuff =
    Boolean(skill.appliesStatus) ||
    Boolean(skill.secondaryStatus) ||
    Boolean(skill.statModifiers?.some((m) => m.target === 'enemy' && m.direction === 'down')) ||
    Boolean(skill.summon?.statusOnHit);

  if (hasOffense) cats.push('offensive');
  if (hasWard) cats.push('ward');
  if (hasHealing) cats.push('healing');
  if (hasCleanse) cats.push('cleanse');
  if (hasSelfBuff) cats.push('buff');
  if (hasDebuff) cats.push('debuff');

  if (cats.length === 0) {
    const tax = resolveSkillTaxonomy(skill);
    if (tax.subtype === 'Cleanse') cats.push('cleanse');
    else if (tax.subtype === 'Heal') cats.push('healing');
    else if (tax.subtype === 'Ward' || tax.subtype === 'Guard' || tax.subtype === 'Shielded') {
      cats.push('ward');
    } else if (tax.subtype === 'Evade') {
      cats.push('buff');
    } else {
      cats.push('offensive');
    }
  }

  return cats;
}

export interface ShowcaseSlotGuidance {
  slotNumber: number;
  roleLabel: string;
  roleAccentClass: string;
  isFlexSlot: boolean;
  tacticalNote: string;
  categories: ShowcaseSkillCategory[];
}

/**
 * Classifies a showcase skill's role inside the bar so players immediately understand
 * how Builders, Setup/Debuffs, Sustain/Wards, and Finishers fit together.
 */
export function analyzeShowcaseSlot(
  skill: SkillDefinition,
  index: number,
  allSkills: SkillDefinition[],
  ascensionId?: ClassAscensionId | null
): ShowcaseSlotGuidance {
  const categories = getSkillShowcaseCategories(skill);
  const tax = resolveSkillTaxonomy(skill, ascensionId);
  const totalSlots = allSkills.length;

  // Druid Warden: Summon / Pack / Sacrifice slots convert directly into Primal Aspect Surges
  if (
    ascensionId === 'warden_druid' &&
    (Boolean(skill.summon) || Boolean(skill.packCommand) || Boolean(skill.pactSacrifice))
  ) {
    return {
      slotNumber: index + 1,
      roleLabel: 'Primal Aspect Surge',
      roleAccentClass: 'text-amber-300',
      isFlexSlot: index >= 6,
      tacticalNote:
        'Druid Conversion: skips summoning to deal +25% direct Aspect damage and grant RES-scaled Primal Aspect Ward.',
      categories: Array.from(new Set([...categories, 'offensive', 'ward'])) as ShowcaseSkillCategory[],
    };
  }

  // Spirit Warden: Non-summoner offensive spirit spellcaster with Spirit Resonance
  if (
    ascensionId === 'warden_spirit' &&
    (Boolean(skill.summon) || Boolean(skill.packCommand) || skill.id.includes('spirit'))
  ) {
    return {
      slotNumber: index + 1,
      roleLabel: 'Spirit Resonance Spell',
      roleAccentClass: 'text-emerald-300',
      isFlexSlot: index >= 6,
      tacticalNote:
        'Non-summoner offensive spirit spell (ATK + DEF + SPD) with +35% spell damage, 50% armor pierce & guaranteed status procs.',
      categories: Array.from(new Set([...categories, 'offensive'])) as ShowcaseSkillCategory[],
    };
  }

  // Master Ansei: Up to 8 Spirit Blades & 6.0x–11.5x Atom Split Payoff
  if (ascensionId === 'sword_dancer_master_ansei' && skill.id === 'sd_atom_split') {
    return {
      slotNumber: index + 1,
      roleLabel: '8-Blade Finisher (11.5×)',
      roleAccentClass: 'text-[#FDE047]',
      isFlexSlot: false,
      tacticalNote:
        'Unleashes orbiting Spirit Blades (6.0× at 3 blades up to 11.5× at 8 blades), ignores 70% DEF & RES, cleaves all enemies for 100%, and refunds 3 blades.',
      categories,
    };
  }

  // Shadow-Weaver: Physical Melee Skill Conversion to MAG + 65% SPD
  if (ascensionId === 'mage_shadow_weaver' && !tax.isSupport && skill.skillKind === 'skill') {
    const statusText = tax.linkedStatusDisplay ? ` Applies ${tax.linkedStatusDisplay}.` : '';
    return {
      slotNumber: index + 1,
      roleLabel: index === 0 ? 'MAG-Scaled Melee Finisher' : 'MAG-Scaled Melee Blade',
      roleAccentClass: 'text-indigo-300',
      isFlexSlot: index >= totalSlots - 2 && totalSlots >= 6,
      tacticalNote: `Shadow-Weaver Conversion: scales off MAG + 65% SPD and triggers melee blade follow-ups.${statusText}`,
      categories,
    };
  }

  // Cleanse + Heal / Ward Sustain Anchor
  if (skill.cleanseDebuffs) {
    return {
      slotNumber: index + 1,
      roleLabel: skill.healPct ? 'Cleanse & Heal Sustain' : 'Cleanse Anchor',
      roleAccentClass: 'text-cyan-300',
      isFlexSlot: false,
      tacticalNote: skill.healPct
        ? 'Purges lethal DoTs/Hexes, restores HP, and grants a RES-scaled Purifying Ward buffer.'
        : 'Purges dangerous boss debuffs/afflictions and grants a RES-scaled Purifying Ward buffer.',
      categories,
    };
  }

  // Dedicated Healing Sustain
  if (skill.healPct && skill.powerMultiplier <= 0 && !skill.summon) {
    const alsoGuards =
      skill.selfBuff === 'ironwall' ||
      skill.selfBuff === 'eclipse_ward' ||
      Boolean(skill.wardGainPct);
    return {
      slotNumber: index + 1,
      roleLabel: alsoGuards ? 'Sustain & Ward/Guard' : 'Healing Sustain',
      roleAccentClass: 'text-emerald-300',
      isFlexSlot: false,
      tacticalNote: alsoGuards
        ? 'Restores HP while fortifying mitigation/Ward against heavy hits.'
        : 'Recovers HP mid-fight; scales with output and bounded Resistance restorative potency.',
      categories,
    };
  }

  // Dedicated Ward / Guard / Evade defensive slot
  if (skill.powerMultiplier <= 0 && !skill.summon) {
    if (tax.subtype === 'Guard' || tax.subtype === 'Shielded') {
      return {
        slotNumber: index + 1,
        roleLabel: 'Guard & Mitigation',
        roleAccentClass: 'text-amber-300',
        isFlexSlot: false,
        tacticalNote:
          'Scales with Defense (DEF) toward the 65% Damage Mitigation cap—press ahead of telegraphed boss strikes.',
        categories,
      };
    }
    if (tax.subtype === 'Ward') {
      return {
        slotNumber: index + 1,
        roleLabel: 'Ward Barrier Anchor',
        roleAccentClass: 'text-sky-300',
        isFlexSlot: false,
        tacticalNote:
          'Builds Resistance-scaled Ward that absorbs post-mitigation spillover.',
        categories,
      };
    }
    if (tax.subtype === 'Evade') {
      return {
        slotNumber: index + 1,
        roleLabel: 'Evasion & Tempo',
        roleAccentClass: 'text-emerald-300',
        isFlexSlot: totalSlots >= 6,
        tacticalNote:
          'Grants high dodge chance to sidestep telegraphed hits and fuel class counter or charge triggers.',
        categories,
      };
    }
    return {
      slotNumber: index + 1,
      roleLabel: 'Buff / Stance Opener',
      roleAccentClass: 'text-amber-300',
      isFlexSlot: totalSlots >= 6,
      tacticalNote: 'Stacks Player Buff tiers and primes follow-up damage windows.',
      categories,
    };
  }

  // Companion Summons
  if (skill.summon) {
    return {
      slotNumber: index + 1,
      roleLabel: index === 0 ? 'Lead Companion Anchor' : 'Pack Companion',
      roleAccentClass: 'text-teal-300',
      isFlexSlot: index >= 3,
      tacticalNote: `Deploys ${skill.summon.name} (${Math.round(skill.summon.guardSharePct * 100)}% hit intercept + autonomous volley).`,
      categories,
    };
  }

  // Finisher / High-Multiplier Burst Payoff
  const maxMult = Math.max(...allSkills.map((s) => s.powerMultiplier || 0));
  if (
    skill.comboFinisher ||
    (skill.minFlowRequired && skill.minFlowRequired >= 1) ||
    (skill.minSpiritBladesRequired && skill.minSpiritBladesRequired >= 2) ||
    (skill.powerMultiplier > 0 && skill.powerMultiplier >= maxMult * 0.92 && index <= 2)
  ) {
    return {
      slotNumber: index + 1,
      roleLabel: 'Burst Payoff / Finisher',
      roleAccentClass: 'text-[#F6E2B3]',
      isFlexSlot: false,
      tacticalNote: 'Primary damage cash-out after buffs, debuffs, and status primers are active.',
      categories,
    };
  }

  // Debuff / Elemental Primer / Control Setup
  if (
    skill.appliesStatus ||
    skill.statModifiers?.some((m) => m.target === 'enemy' && m.direction === 'down')
  ) {
    const statusText = tax.linkedStatusDisplay ? `${tax.linkedStatusDisplay}` : 'enemy debuffs';
    return {
      slotNumber: index + 1,
      roleLabel: index >= totalSlots - 2 && totalSlots >= 6 ? 'Flex Setup / Primer' : 'Debuff & Primer Setup',
      roleAccentClass: 'text-purple-300',
      isFlexSlot: index >= totalSlots - 2 && totalSlots >= 6,
      tacticalNote: `Applies ${statusText} to unlock debuff multipliers and status detonations.`,
      categories,
    };
  }

  // Hybrid Sustain Strike
  if (skill.wardGainPct || skill.healPct || skill.selfBuff) {
    return {
      slotNumber: index + 1,
      roleLabel: 'Bruiser Sustain Strike',
      roleAccentClass: 'text-sky-300',
      isFlexSlot: totalSlots >= 7 && index >= 5,
      tacticalNote:
        'Maintains damage pressure while refreshing defensive Ward, Guard, or healing sustain in the same turn.',
      categories,
    };
  }

  // Primary Action / Builder / Flex Offense
  return {
    slotNumber: index + 1,
    roleLabel: index >= totalSlots - 2 && totalSlots >= 5 ? 'Flex Damage Slot' : 'Primary Builder / Tempo',
    roleAccentClass: 'text-rose-300',
    isFlexSlot: index >= totalSlots - 2 && totalSlots >= 5,
    tacticalNote:
      index >= totalSlots - 2 && totalSlots >= 5
        ? 'Safe flex slot—swap freely for boss-weakness elements or utility skills.'
        : 'Reliable low-friction strike that builds momentum and sustains consistent turn pressure.',
    categories,
  };
}

export interface ClassBasicsPrimer {
  archetype: ArchetypeId;
  classTitle: string;
  roleIdentity: string;
  weaponPairing: string;
  resourceFlow: string;
  synergiesSummary: string;
  loadoutBlueprint: string;
  flexSwapAdvice: string;
  coreScalingNote: string;
}

export const CLASS_BASICS_PRIMERS: Record<ArchetypeId, ClassBasicsPrimer> = {
  warrior: {
    archetype: 'warrior',
    classTitle: 'Warrior',
    roleIdentity: 'Bruiser · Physical Melee, Bleed & Impairment Control',
    weaponPairing: '1H/2H Melee Weapons + Shield (Dreadnought) or Dual 2H Melee (Berserker).',
    resourceFlow:
      'Builds Stance Poise & Bruiser Grit through melee strikes, Guard, and taking hits; spend Souls to rank up skills (150 -> 400 -> 950 -> 2,200).',
    synergiesSummary:
      'Layer Maimed, Slowed, and Suspended onto Bleeding foes to amplify melee finishers and Frenzy/Grit payoffs.',
    loadoutBlueprint:
      'Run Bone-Crusher Slam, Ironhide Brace, Gouging Rend, Red-Mist Whirlwind, Brawler’s Second Wind, and Butcher’s Verdict.',
    flexSwapAdvice:
      'Keep your primary Bleed/Maimed setup and Butcher’s Verdict locked; rotate control/sustain slots to match encounter pressure.',
    coreScalingNote:
      'Primary Scaling: Physical Melee (ATK + DEF) & Bleed; Soul Ranks increase potency (+12% to +60%) with +15% resource cost per rank.',
  },
  mage: {
    archetype: 'mage',
    classTitle: 'Omnimancer',
    roleIdentity: 'Elementalist · Magic Caster (Fire, Water, Storm, Ice)',
    weaponPairing:
      'Staves or 1H Wands + Focus/Ward Off-Hand (Astral Elementalist) or Melee/Orb setups (Shadow-Weaver).',
    resourceFlow:
      'Cycles 3 distinct elements to trigger Elemental Triad; Astral Elementalist auto-casts 250% Echo Surges and applies stacking +300% Mana Burn per proc.',
    synergiesSummary:
      'Combine Cinder Lance (Fire), Riptide Surge (Water), Fulmination Arc (Storm), and Permafrost Shard (Ice) with Prismatic Ward and Mana Burn management.',
    loadoutBlueprint:
      'Slot 3–4 distinct elements for Triad procs + Prismatic Ward + Convection Nova / Cataclysmic Confluence.',
    flexSwapAdvice:
      'Balance Triad chaining speed against Mana Burn cost stacks and Aether Siphon mana/Ward recovery.',
    coreScalingNote:
      'Primary Scaling: Magic Caster (MAG) across Fire, Water, Storm & Ice + RES-scaled Ward.',
  },
  rogue: {
    archetype: 'rogue',
    classTitle: 'Rogue',
    roleIdentity: 'Saboteur · Physical, Poison, Bleed & Rigged Decoys',
    weaponPairing:
      'Daggers, Bows, or Crossbows (Nightblade) or Swords/Rapiers + Sanguine Step Mythic Boots (Crimson Duelist).',
    resourceFlow:
      'Nightblade opens with 2 Rigged Shadow Decoys (65% mirror DMG, detonating for -50% hit DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen); Crimson Duelist triggers 165% ATK Ripostes and 185% Crit-Overflow Double-Strikes.',
    synergiesSummary:
      'Stack Venom and Bleed for sabotage detonations (Nightblade) or push Crit past 100% into 185% Double-Strikes with 30% Lifesteal (Crimson Duelist).',
    loadoutBlueprint:
      'Run Decoy Feint, Viper Injector, Serrated Hamstring, Smoke & Mirrors, Rigged Parry, Alchemical Detonation, and Mastermind’s Execution.',
    flexSwapAdvice:
      'Swap between DoT detonation and Crit/Parry riposte setups depending on your chosen Ascension.',
    coreScalingNote:
      'Primary Scaling: Physical, Poison & Bleed + Crit/Parry/Decoy triggers.',
  },
  warden: {
    archetype: 'warden',
    classTitle: 'Warden',
    roleIdentity: 'Shapeshifter · Physical Caster (Earth, Storm & Water) + Morphs',
    weaponPairing:
      'Physical-stat weapons & armor scaling Earth, Storm & Water spells via ATK, DEF & SPD.',
    resourceFlow:
      'Base Warden casts Earth, Storm & Water spells and direct spirit rush attacks; Spirit Warden uses non-summoner offensive spirit spells (0 pets) with Spirit Resonance, while Druid Warden shifts into Bear, Dire-Wolf, or Storm-Eagle.',
    synergiesSummary:
      'Pair Earthen Briars, Tectonic Crag, and Monsoon Renewal with spirit rush strikes or 3-skill Beast Morph kits.',
    loadoutBlueprint:
      'Combine Earth/Water/Storm spells with spirit rush strikes and Ursa / Fenrir / Tempest Roc morphs.',
    flexSwapAdvice:
      'Use Spirit Warden for high-damage non-summoner spirit spells & Grove/Briar sustain, or Druid Warden for stun-on-shift beast forms.',
    coreScalingNote:
      'Primary Scaling: Physical Caster (ATK, DEF & SPD) across Earth, Storm & Water.',
  },
  monk: {
    archetype: 'monk',
    classTitle: 'Monk',
    roleIdentity: 'Physical Elementalist · Top-Bar Stance Rotation & Elemental Martial Arts',
    weaponPairing:
      'Unarmed / Martial Staffs & Fist gear emphasizing SPD, Crit, DEF/RES, or MAG (Astral Monk).',
    resourceFlow:
      'Stances (Tiger-Storm, Crane-Gale, Turtle-Stone) live on the Top-Bar Stance Rotation mini-game above the combat bar—matching Harmonic Flow advances Flow Combo (1/3 -> 3/3) into Elemental Enlightenment without consuming combat turns.',
    synergiesSummary:
      'Rotate stances on the top bar while firing the 9 pure offensive/utility martial skills on the combat bar.',
    loadoutBlueprint:
      'Run Meditate, Cyclone Palm, Avalanche Heel, Thunderclap Fist, Undertow Counter, Gale-Step Barrage, Tectonic Shockwave, Tempest Palm Thrust, and Four-Element Palm Cataclysm.',
    flexSwapAdvice:
      'Keep top-bar stance rotation flowing each turn to trigger Elemental Enlightenment (+40% Martial & Elemental DMG, +30 Chi, 100% Crit on next skill).',
    coreScalingNote:
      'Primary Scaling: Physical Melee (Air, Earth, Storm, Water) or pure MAG celestial scaling (Astral Monk).',
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    classTitle: 'Shadowmancer',
    roleIdentity: 'Realmshifter · Magic Melee (Curses, Hexes, Astral Rush)',
    weaponPairing:
      'Magic melee weapons, Wands, or Staffs scaling Astral rift-blades, Curses, and Hexes.',
    resourceFlow:
      'Base Realmshifter fires spectral entities as direct rush attacks; Necro-Sovereign turns them into persistent summons (up to 6) with Soul-Link & Abomination Sacrifice, while Void-Channeler deals boosted True Damage & Hex Siphon with 1 HP recoil floor.',
    synergiesSummary:
      'Apply Cursed/Hexes with Bane-Brand Hex and Abyssal Tether, siphon with Hex-Eater Rend, and finish with Astral Cataclysm.',
    loadoutBlueprint:
      'Anchor with Rift-Edge Slash, Bane-Brand Hex, Phantasmal Wraith, Rift-Stalker Lunge, Hex-Eater Rend, and Astral Cataclysm.',
    flexSwapAdvice:
      'Use Necro-Sovereign’s 4-skill summon/support showcase for swarm & Abomination play, or Void-Channeler for solo True Damage.',
    coreScalingNote:
      'Primary Scaling: Magic Melee (MAG) across Curses, Hexes & Astral.',
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    classTitle: 'Sword-Dancer',
    roleIdentity: 'Conjuration · Magic Melee (Astral Blade Swarm & Bleed)',
    weaponPairing:
      'Swords (Master Ansei) or Wands/Staves/Orbs/Omnimancer gear (Astral Sword-Dancer).',
    resourceFlow:
      'Master Ansei starts with 3 Spirit Blades and generates +3/turn/skill (up to 8 blades, 56% DR, 55% Parry, 85% Reflect, 6.0×–11.5× Atom Split with 3-blade refund); Astral Sword-Dancer scales off 135% MAG + 50% Max Mana.',
    synergiesSummary:
      'Build Spirit Blades and Bleed stacks, then unleash Atom Split or Sovereign Star-Tempest.',
    loadoutBlueprint:
      'Run Conjure Twin Blades, Atom Split, Aegis Blade-Orbit, Crimson Mirage-Edge, Starfall Flourish, and Sovereign Star-Tempest.',
    flexSwapAdvice:
      'Push Master Ansei toward 8 blades for 11.5× Atom Split with 70% DEF/RES pierce and a 3-blade refund.',
    coreScalingNote:
      'Primary Scaling: Magic Melee (Astral & Bleed) — Spirit Blades (Master Ansei) or 135% MAG + 50% Max Mana (Astral Sword-Dancer).',
  },
  blood_mage: {
    archetype: 'blood_mage',
    classTitle: 'Blood Mage',
    roleIdentity: 'Vampire · Physical & Magic, Bleed & Blood-Ward / Reave',
    weaponPairing:
      'Wands, Staffs, or hybrid weapons with Max HP, Ward, MAG, and RES.',
    resourceFlow:
      'Crimson Lord has +75% HP, 55% hit->Bleed conversion (70% DR cap), 100% Bleed tick heal/overflow, 3.0× Sanguine Detonation with zero self-stun & Crimson Chalice; Reaver Mage charges Reave 2× faster (25–35%/action) for 3.6× True Blood Reave + 2T 1 HP Immunity Shield + 35% Max HP Bleed siphon.',
    synergiesSummary:
      'Weave Bleed, Vampiric Drain, and Sanguine Carapace into either Sanguine Detonation or 100% Reave Execution.',
    loadoutBlueprint:
      'Run Nosferatu Fang, Sanguine Carapace, Crimson Feast, Vampiric Drain, Nightlord’s Scythe, Reave Execution, and Hemorrhage Detonation.',
    flexSwapAdvice:
      'Time Crimson Chalice (2/battle) on Crimson Lord or 2T 1 HP Immunity Shield windows on Reaver Mage.',
    coreScalingNote:
      'Primary Scaling: Physical & Magic Blood-Arts + Bleed.',
  },
  exorcist: {
    archetype: 'exorcist',
    classTitle: 'Exorcist',
    roleIdentity: 'Occult Banisher · Binding Mana & Sigils (0 HP Cost) · Anathema +25%',
    weaponPairing:
      'Staves, 1H Wands, Reliquary Orbs, or Crossbows stacking MAG, RES, Ward, and Crit.',
    resourceFlow:
      'Zero HP-cost cadence: spend Binding Mana to build Binding Sigils (Base Cap 3; Vessel of Grace Cap 4; Vessel of Damnation Cap 5), prime Turn-1 Anathema (+25% DMG) via Hexed Chalk Sigil, and cash out full Sigils for Stagger finishers.',
    synergiesSummary:
      'Chain Hexed Chalk Sigil into Brimstone Flare (+25% vs Cursed), fortify with Salt-Circle Ward & Reliquary Anchor, and finish with Rite of Banishment.',
    loadoutBlueprint:
      'Run Salt-Circle Ward, Hexed Chalk Sigil, Brimstone Flare, Purge & Absolve, Silver-Dusted Shot, Reliquary Anchor, Covenant Bargain, and Rite of Banishment.',
    flexSwapAdvice:
      'Align with Vessel of Grace at Lv 250+ for RES-scaled Ward sustain or Vessel of Damnation for 5-Sigil high-crit executions.',
    coreScalingNote:
      'Primary Scaling: MAG (Occult Conviction) + RES (Sanctified Ward & Reflect).',
  },
  skald: {
    archetype: 'skald',
    classTitle: 'Skald',
    roleIdentity: 'Frontline Rhythm & Melody Bruiser · Rolling FIFO Note Buffer',
    weaponPairing:
      'Bearded Axes, War-Axes, or Halberds paired with Wooden Shields or War-Horns stacking ATK, DEF, HP & MAG.',
    resourceFlow:
      'Notes I–IV (Iron Strike D3, Horn Call F3, Steel Ring A3, Battle Cry C4) emit Web Audio pitches, apply baseline melee effects, fill a 3-slot FIFO buffer (4-slot on Harmonic Skald), auto-trigger free Songs at turn end (with 1T Echoed anti-spam), and charge 3/3 Resonance for Crescendo.',
    synergiesSummary:
      'Chain War-Hymn (I→II→IV), Shield-Wall Saga (I→III→III), Sunder Dirge (II→II→I), Blood-Oath Chant (IV→II→III), and Storm-Refrain (III→IV→II) into Crescendo (I→II→III→IV).',
    loadoutBlueprint:
      'Always keep Notes I–IV (Iron Strike, Horn Call, Steel Ring, Battle Cry) plus Crescendo and War-Drum/Shield-Wall skills on your bar.',
    flexSwapAdvice:
      'Overlap ending notes (e.g., I→II→IV then III) to flow quickly between War-Hymn, Storm-Refrain, and Blood-Oath Chant without hitting 1T Echoed locks.',
    coreScalingNote:
      'Primary Scaling: ATK + DEF + MAG (Melee Notes & Sonic/Thunder Storm-Refrain Payoffs).',
  },
};

export interface TierBasicsPrimer {
  tier: number;
  title: string;
  slotCap: number;
  expectationSummary: string;
  defenseWardPriority: string;
  buffDebuffBossFocus: string;
}

export const TIER_BASICS_PRIMERS: Record<number, TierBasicsPrimer> = {
  1: {
    tier: 1,
    title: 'Lineage Foundations & Soul Ranks',
    slotCap: getActiveSkillSlotCap(1),
    expectationSummary:
      'Start with your chosen Lineage and spend collected Souls to rank up your exclusive skills/spells (150 -> 400 -> 950 -> 2,200 Souls) for higher potency.',
    defenseWardPriority:
      'Balance DEF and RES alongside Ward/sustain tools suited to your Lineage archetype.',
    buffDebuffBossFocus:
      'Pair status primers (Bleed, Venom, Cursed, Slowed, Maimed) with your Lineage finishers.',
  },
  2: {
    tier: 2,
    title: 'Ascension Paths & 4-Skill Showcases',
    slotCap: getActiveSkillSlotCap(2),
    expectationSummary:
      'Specialize into your Lineage’s Ascension and unlock its dedicated 4-Skill Ascension Showcase.',
    defenseWardPriority:
      'Manage mitigation caps, Ward barriers, and +15% per-rank resource cast cost scaling.',
    buffDebuffBossFocus:
      'Align cooldowns, stance rotations, and status stacks before major burst turns.',
  },
  3: {
    tier: 3,
    title: 'Apex Soul Mastery & Endgame Showcases',
    slotCap: getActiveSkillSlotCap(3),
    expectationSummary:
      'Push key Lineage and Ascension Showcase skills to Rank 5 (+60% Potency + Ascension Secondary Effect).',
    defenseWardPriority:
      'Pair defensive stances, Wards, or 1 HP / Bleed sustain loops with high-rank finishers.',
    buffDebuffBossFocus:
      'Maximize multi-turn synergies and boss telegraph responses across your full kit.',
  },
};

export interface ShowcaseCoverageSummary {
  counts: Record<ShowcaseSkillCategory, number>;
  magicSpellCount: number;
  physicalSkillCount: number;
  supportCount: number;
}

export function summarizeShowcaseCoverage(
  skills: SkillDefinition[],
  ascensionId?: ClassAscensionId | null
): ShowcaseCoverageSummary {
  const counts: Record<ShowcaseSkillCategory, number> = {
    offensive: 0,
    ward: 0,
    buff: 0,
    debuff: 0,
    healing: 0,
    cleanse: 0,
  };
  let magicSpellCount = 0;
  let physicalSkillCount = 0;
  let supportCount = 0;

  for (const s of skills) {
    const cats = getSkillShowcaseCategories(s);
    for (const c of cats) counts[c] += 1;
    const tax = resolveSkillTaxonomy(s, ascensionId);
    if (tax.category === 'magic_spell') magicSpellCount += 1;
    else physicalSkillCount += 1;
    if (tax.isSupport) supportCount += 1;
  }

  return { counts, magicSpellCount, physicalSkillCount, supportCount };
}

export interface AscensionShowcasePrimer {
  ascensionId: ClassAscensionId;
  archetype: ArchetypeId;
  signatureMechanic: string;
  weaponGearPairing: string;
  siblingContrast: string;
  sacrificeRule: string;
  loadoutBlueprint: string;
  flexSwapAdvice: string;
}

export const ASCENSION_SHOWCASE_PRIMERS: Record<ClassAscensionId, AscensionShowcasePrimer> = {
  warrior_dreadnought: {
    ascensionId: 'warrior_dreadnought',
    archetype: 'warrior',
    signatureMechanic:
      'Stun-immune shield-locked Bruiser pairing 1H/2H melee with an Off-Hand Shield, DEF+RES Ward/ATK scaling, and Maimed/Stun ripostes.',
    weaponGearPairing: '1H/2H Melee Main-Hand + Shield Off-Hand.',
    siblingContrast: 'Versus Berserker: Dreadnought fortifies with Shield & Ward; Berserker dual-wields 2H with 0 Ward.',
    sacrificeRule: 'Off-Hand slot is locked to Shields.',
    loadoutBlueprint: 'Aegis Fortress Bash, Unbreakable Bastion, Shield-Wall Retribution, Colossus Judgment.',
    flexSwapAdvice: 'Weave Bone-Crusher Slam, Ironhide Brace, and Butcher’s Verdict alongside your 4-skill showcase.',
  },
  warrior_berserker: {
    ascensionId: 'warrior_berserker',
    archetype: 'warrior',
    signatureMechanic:
      'Dual-wields 2H melee weapons with 0 Ward, guaranteed Crits vs Bleeding/Maimed/Slowed/Suspended foes, and Frenzy/Blood-Grit sustain.',
    weaponGearPairing: 'Dual 2H Melee Weapons.',
    siblingContrast: 'Versus Dreadnought: Berserker sacrifices Shields & Ward for dual-2H offense and guaranteed afflicted Crits.',
    sacrificeRule: '0 Ward; no Shields or Guard stances.',
    loadoutBlueprint: 'Blood-Frenzy Rampage, Severing Whirlwind, Undying Grit Surge, Apex Butcher’s Cleave.',
    flexSwapAdvice: 'Pair Gouging Rend, Red-Mist Whirlwind, and Butcher’s Verdict for heavy Bleed & Crit pressure.',
  },
  mage_astral_omnimancer: {
    ascensionId: 'mage_astral_omnimancer',
    archetype: 'mage',
    signatureMechanic:
      '3rd Triad element auto-casts a 250% Elemental Echo Surge; chaining applies stacking +300% Mana Burn per proc (300% -> 600% -> 900%) without Overheat lockout.',
    weaponGearPairing: 'Elemental Caster Staves / Wands & Ward/Mana gear.',
    siblingContrast: 'Versus Shadow-Weaver: Astral Elementalist chains ranged Triad auto-casts; Shadow-Weaver plays melee spellblade.',
    sacrificeRule: 'Each consecutive Triad proc adds +300% skill/spell Mana cost via Mana Burn.',
    loadoutBlueprint: 'Triad Singularity, Aether Siphon, Astral Conduit, Starfire Cataclysm.',
    flexSwapAdvice: 'Use Aether Siphon to manage Mana Burn stacks and restore Mana/Ward.',
  },
  mage_shadow_weaver: {
    ascensionId: 'mage_shadow_weaver',
    archetype: 'mage',
    signatureMechanic:
      'Melee spellblade scaling with MAG + 65% SPD and restoring Ward/Mana on Dodge.',
    weaponGearPairing: 'Melee weapons / Focus gear (avoid Staves/Wands where penalized).',
    siblingContrast: 'Versus Astral Elementalist: Shadow-Weaver focuses on close-range MAG + SPD melee & evasion sustain.',
    sacrificeRule: 'Staves/1H Wands incur a damage penalty; Tank-Busters are not passively dodged.',
    loadoutBlueprint: 'Umbral Blade-Weave, Shadow-Step Veil, Venomous Arc-Slash, Eclipse Convergence.',
    flexSwapAdvice: 'Mix elemental primers with close-quarters strikes and evasion tempo.',
  },
  rogue_nightblade: {
    ascensionId: 'rogue_nightblade',
    archetype: 'rogue',
    signatureMechanic:
      'Starts with 2 Rigged Shadow Decoys (65% mirror DMG; up to 3) that detonate on hit for -50% DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen; +35% DMG per active Decoy or DoT type.',
    weaponGearPairing: 'Saboteur Daggers, Bows, or Crossbows with SPD, Dodge & DoT scaling.',
    siblingContrast: 'Versus Crimson Duelist: Nightblade uses Rigged Decoys & DoT detonations; Crimson Duelist uses Parry & Crit Overflow.',
    sacrificeRule: 'Relies on Decoy placement/detonation and DoT stacking.',
    loadoutBlueprint: 'Phantom Ambush, Noxious Shroud, Rupture Detonator, Umbral Guillotine.',
    flexSwapAdvice: 'Pair with Decoy Feint, Viper Injector, Serrated Hamstring, and Alchemical Detonation.',
  },
  rogue_crimson_duelist: {
    ascensionId: 'rogue_crimson_duelist',
    archetype: 'rogue',
    signatureMechanic:
      '50% Parry, 165% ATK Crimson Riposte (2 Bleed stacks) on Parry/Dodge/Crit, +35% Crit & +20% Crit DMG per Bleed stack, and 185% Crit-Overflow Double-Strike + 30% Lifesteal.',
    weaponGearPairing: 'Swords/Rapiers + Sanguine Step, Boots of the Crimson Duelist (Mythic Feet).',
    siblingContrast: 'Versus Nightblade: Crimson Duelist pushes high Parry, Ripostes & Crit Overflow past 100%.',
    sacrificeRule: 'Forbids Stealth/Smoke skills; rewards high Crit above 100% for Double-Strike overflow.',
    loadoutBlueprint: 'Crimson Lunge, Duellist’s Rose-Guard, Arterial Cascade, Scarlet Finale.',
    flexSwapAdvice: 'Equip Sanguine Step to double Ripostes and stack SPD/DR on Crit-Overflow Double-Strikes.',
  },
  warden_spirit: {
    ascensionId: 'warden_spirit',
    archetype: 'warden',
    signatureMechanic:
      'Non-summoner offensive spirit spellcaster (0 persistent pets): channels ancestral spirits as Physical-scaling spells (ATK + DEF + SPD) with Spirit Resonance (+35% DMG, 50% pierce, guaranteed status procs), Grove Aura & Briar Counter.',
    weaponGearPairing: 'Physical-stat gear (ATK, DEF, SPD) & Ward/sustain pieces.',
    siblingContrast: 'Versus Druid Warden: Spirit Warden channels offensive spirit spells & Grove/Briar sustain without pets; Druid shifts into beast morphs.',
    sacrificeRule: '0 persistent summons.',
    loadoutBlueprint: 'Spectral Stampede, Spirit Fang Barrage, Elder Grove Wrath, Totemic Annihilation.',
    flexSwapAdvice: 'Combine with Earthen Briars, Tectonic Crag, and Monsoon Renewal.',
  },
  warden_druid: {
    ascensionId: 'warden_druid',
    archetype: 'warden',
    signatureMechanic:
      'Turn-using morphs into Bear, Dire-Wolf, or Storm-Eagle that stun on shift and swap into dedicated 3-skill beast kits.',
    weaponGearPairing: 'Physical-stat & hybrid gear supporting Humanoid and Beast Morphs.',
    siblingContrast: 'Versus Spirit Warden: Druid Warden focuses on shifting into Bear, Dire-Wolf, and Storm-Eagle.',
    sacrificeRule: 'Beast shifts consume your turn and stun on entry; reverting does not stun.',
    loadoutBlueprint: 'Primal Aspect Surge, Apex Shift Mastery, Wild-Heart Regeneration, Chimera Cataclysm.',
    flexSwapAdvice: 'Shift into Bear for defense/stun, Dire-Wolf for Bleed/AoE, or Storm-Eagle for speed/storm arcs.',
  },
  shadowmancer_necro_sovereign: {
    ascensionId: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    signatureMechanic:
      'Converts spectral rush skills into persistent summons (up to 6) with Soul-Link Guard & Sacrifice button for the Abomination, backed by a 4-skill summon & support showcase.',
    weaponGearPairing: 'Magic melee / Curse / Astral gear.',
    siblingContrast: 'Versus Void-Channeler: Necro-Sovereign builds a 6-summon swarm & Abomination; Void-Channeler has 0 summons.',
    sacrificeRule: 'Sacrificing 6 summons raises the Abomination and resets the swarm count.',
    loadoutBlueprint: 'Raise Dread Legion, Summon Grave-Wight, Unholy Bolster, Sovereign’s Dark Command.',
    flexSwapAdvice: 'Use Unholy Bolster and Sovereign’s Dark Command to buff and command your active legion.',
  },
  shadowmancer_void_channeler: {
    ascensionId: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    signatureMechanic:
      '0 summons; +18% baseline True Damage (+35% vs Cursed/Armor-Broken), Hex Siphon, and 4% HP Void Recoil clamped at 1 HP.',
    weaponGearPairing: 'High-MAG Curse/Astral gear.',
    siblingContrast: 'Versus Necro-Sovereign: Void-Channeler focuses on direct True Damage & Hex Siphon with 0 summons.',
    sacrificeRule: '0 summons; recoil never drops HP below 1.',
    loadoutBlueprint: 'Abyssal Rift-Lance, Null-Space Siphon, Void-Singularity Slash, Oblivion True-Rupture.',
    flexSwapAdvice: 'Pair with Bane-Brand Hex and Hex-Eater Rend for steady sustain.',
  },
  monk_eight_limb: {
    ascensionId: 'monk_eight_limb',
    archetype: 'monk',
    signatureMechanic:
      'Top-bar Stance Rotation mini-game (3 stances at 100% potency; Harmonic Flow -> Elemental Enlightenment), +35% Martial DMG, and 2T Meditate Hyper-Burst (0 Exposed).',
    weaponGearPairing: 'Physical Melee / Martial gear with SPD & Crit.',
    siblingContrast: 'Versus Astral Monk: Eight-Limb Grandmaster runs the 3-stance rotation & martial combos; Astral Monk uses MAG celestial scaling.',
    sacrificeRule: 'Stances sit on the top rotation bar above the combat bar rather than taking combat skill slots.',
    loadoutBlueprint: 'Eight-Limb Fury, Zenith Chi Burst, Iron-Body Transcendence, Grandmaster’s Final Palm.',
    flexSwapAdvice: 'Match top-bar Harmonic Flow prompts each turn to trigger Elemental Enlightenment.',
  },
  monk_astral: {
    ascensionId: 'monk_astral',
    archetype: 'monk',
    signatureMechanic:
      'Pure MAG celestial scaling with 75% DEF & RES pierce, +40% MAG, +65% Max Ward, and Celestial Aegis.',
    weaponGearPairing: 'MAG & RES / Ward gear.',
    siblingContrast: 'Versus Eight-Limb Grandmaster: Astral Monk shifts to MAG scaling with 75% defense pierce & Ward conversion.',
    sacrificeRule: 'Replaces Meditate with Celestial Aegis Ward mechanics.',
    loadoutBlueprint: 'Celestial Nova Palm, Starlight Aegis Surge, Astral Astride Kick, Nirvana Convergence.',
    flexSwapAdvice: 'Maintain Ward to benefit from Celestial Aegis damage conversion and Tank-Buster mitigation.',
  },
  sword_dancer_master_ansei: {
    ascensionId: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    signatureMechanic:
      'Starts with 3 Spirit Blades & +3/turn/skill (cap 8) for 56% DR, 55% Parry, 85% Reflect & 6.0×–11.5× Atom Split (70% DEF/RES ignore, 100% AoE cleave, 3-blade refund).',
    weaponGearPairing: 'Conjuration / Astral / Bleed swords & gear.',
    siblingContrast: 'Versus Astral Sword-Dancer: Master Ansei scales an 8-blade swarm & 11.5× Atom Split; Astral Sword-Dancer scales off 135% MAG + 50% Max Mana.',
    sacrificeRule: 'Atom Split consumes orbiting blades and immediately refunds 3 blades.',
    loadoutBlueprint: 'Shehai Manifestation, Thousand-Cut Sword Storm, Ansei Parry-Counter Stance, Sovereign Atom Split.',
    flexSwapAdvice: 'Build up to 8 blades before firing Sovereign Atom Split for maximum AoE burst.',
  },
  sword_dancer_astral: {
    ascensionId: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    signatureMechanic:
      'Unlocks Wands, Staves, Orbs & Omnimancer gear; scales off 135% MAG + 50% Max Mana with 75% RES pierce, +50% Crit DMG & 25% Mana -> Starlight Ward.',
    weaponGearPairing: '1H Wands, Staves, Orbs & Omnimancer gear.',
    siblingContrast: 'Versus Master Ansei: Astral Sword-Dancer scales off MAG + Max Mana with 75% resistance pierce.',
    sacrificeRule: 'Shifts focus to MAG/Max Mana scaling and Starlight Ward.',
    loadoutBlueprint: 'Astral Blade-Surge, Starlight Mana-Cleaver, Celestial Orbit-Ward, Nova-Prism Atom Split.',
    flexSwapAdvice: 'Pair high Max Mana & MAG with Astral sword-forms and Starlight Ward generation.',
  },
  blood_mage_elder: {
    ascensionId: 'blood_mage_elder',
    archetype: 'blood_mage',
    signatureMechanic:
      'Sanguine Overflow converts excess Bleed-to-Ward into stacking Crimson Charge (up to 5) to empower Siphon Pulse & Exsanguinate (Crimson Rupture); Blood-Bound Grace reduces Mist Form Turn-1 HP drain below ~30% HP; Deep Mist raises mitigation ceiling; Crimson Ambush stacks extra Hemorrhage on Lash Out.',
    weaponGearPairing: 'Max HP, MAG, Crit Chance & Bleed Potency gear.',
    siblingContrast: 'Versus Blood Ward Mage: Elder Blood Mage pushes HP-as-mana low-HP thresholds into Crimson Charge overflow bursts & Deep Mist.',
    sacrificeRule: 'Sanguine Bastion stays locked (0 Ward from standard Ward skills/items/pets). HP costs stop at 1 HP.',
    loadoutBlueprint: 'Bloodletting (Open Vein), Sanguine Bolt, Scarlet Mist, Siphon Pulse, Mist Form (Deep Mist), Exsanguinate (Crimson Rupture).',
    flexSwapAdvice: 'Cross below 30% HP before entering Deep Mist to minimize Turn-1 HP drain and ambush with bonus Hemorrhage stacks.',
  },
  blood_mage_ward_mage: {
    ascensionId: 'blood_mage_ward_mage',
    archetype: 'blood_mage',
    signatureMechanic:
      'Resource Shift moves spells from HP-as-mana to standard MP; Universal Bleed applies Hemorrhage on every damaging skill; Bloodward actively regenerates dark-crimson Ward by absorbing enemy Bleed stacks; Thin Veil still rewards deliberate low-HP positioning.',
    weaponGearPairing: 'MAG, Max MP, Mana Sustain & Bleed Potency gear.',
    siblingContrast: 'Versus Elder Blood Mage: Blood Ward Mage casts with standard MP and spreads Bleed on every skill to feed Bloodward.',
    sacrificeRule: 'Standard Ward skills/items/pets remain locked out; Mist Form uses light MP drain instead of steep HP drain.',
    loadoutBlueprint: 'Bloodletting (Amplifier), Sanguine Bolt, Scarlet Mist, Siphon Pulse (Ward + MP Surge), Mist Form, Exsanguinate.',
    flexSwapAdvice: 'Blanket multiple targets with Scarlet Mist, amplify absorption with Bloodletting, and cash out stacks via Siphon Pulse.',
  },
  exorcist_grace: {
    ascensionId: 'exorcist_grace',
    archetype: 'exorcist',
    signatureMechanic:
      '4 Grace Sigils, strictly 0 HP cost; Slot 8 mutates into Judicator’s Vow (+2 Sigils, cleanse, Pact Mark -> Sanctified Ward) and Slot 9 mutates into Decree of Absolution (ignores 100% RES on Undead/Fiends/Summons, refunds 1 Sigil on kill/Cursed, Staggers at 4 Sigils).',
    weaponGearPairing: 'RES, MAG, Max Ward, and Mana Sustain gear.',
    siblingContrast: 'Versus Vessel of Damnation: Vessel of Grace maximizes RES Ward sustain, cleanses, and Unholy RES penetration.',
    sacrificeRule: 'Trades Damnation’s +12% Crit DMG/Sigil burst ceiling for near-impervious Sanctified Ward sustain.',
    loadoutBlueprint: 'Salt-Circle Ward, Hexed Chalk Sigil, Purge & Absolve, Reliquary Anchor, Judicator’s Vow, Decree of Absolution.',
    flexSwapAdvice: 'Trigger Judicator’s Vow immediately after Covenant setup to convert Pact Marks into RES-scaled Ward.',
  },
  exorcist_damnation: {
    ascensionId: 'exorcist_damnation',
    archetype: 'exorcist',
    signatureMechanic:
      '5 Infernal Sigils, strictly 0 HP cost; Slot 8 mutates into Infernal Tithe (+3 Sigils, +40% Fire/Curse DMG, Hellbrand, +1T debuff extension) and Slot 9 mutates into Condemnation Engine (+12% Crit DMG/Sigil, detonates Cursed & Burning, 75% RES pierce + Stagger + Vulnerable at 5 Sigils).',
    weaponGearPairing: 'MAG, Crit Chance, Crit DMG, and Fire/Curse gear.',
    siblingContrast: 'Versus Vessel of Grace: Vessel of Damnation surrenders passive Ward sustain for 5-Sigil Hellfire execution nukes.',
    sacrificeRule: 'Surrenders passive Ward restoration and incurs Hellbrand (+20% threat & debuff susceptibility; 0 HP drain).',
    loadoutBlueprint: 'Hexed Chalk Sigil, Brimstone Flare, Ironbound Chain, Silver-Dusted Shot, Infernal Tithe, Condemnation Engine.',
    flexSwapAdvice: 'Stack Cursed + Burning before Infernal Tithe to extend both DoTs and launch a 5-Sigil Condemnation Engine.',
  },
  blood_mage_crimson_lord: {
    ascensionId: 'blood_mage_elder',
    archetype: 'blood_mage',
    signatureMechanic:
      'Sanguine Overflow converts excess Bleed-to-Ward into stacking Crimson Charge (up to 5) to empower Siphon Pulse & Exsanguinate (Crimson Rupture); Blood-Bound Grace reduces Mist Form Turn-1 HP drain below ~30% HP; Deep Mist raises mitigation ceiling.',
    weaponGearPairing: 'Max HP, MAG, Crit Chance & Bleed Potency gear.',
    siblingContrast: 'Versus Blood Ward Mage: Elder Blood Mage pushes HP-as-mana low-HP thresholds into Crimson Charge overflow bursts & Deep Mist.',
    sacrificeRule: 'Sanguine Bastion stays locked (0 Ward from standard Ward skills/items/pets). HP costs stop at 1 HP.',
    loadoutBlueprint: 'Bloodletting (Open Vein), Sanguine Bolt, Scarlet Mist, Siphon Pulse, Mist Form (Deep Mist), Exsanguinate (Crimson Rupture).',
    flexSwapAdvice: 'Cross below 30% HP before entering Deep Mist to minimize Turn-1 HP drain and ambush with bonus Hemorrhage stacks.',
  },
  blood_mage_reaver: {
    ascensionId: 'blood_mage_ward_mage',
    archetype: 'blood_mage',
    signatureMechanic:
      'Resource Shift moves spells from HP-as-mana to standard MP; Universal Bleed applies Hemorrhage on every damaging skill; Bloodward actively regenerates dark-crimson Ward by absorbing enemy Bleed stacks; Thin Veil still rewards deliberate low-HP positioning.',
    weaponGearPairing: 'MAG, Max MP, Mana Sustain & Bleed Potency gear.',
    siblingContrast: 'Versus Elder Blood Mage: Blood Ward Mage casts with standard MP and spreads Bleed on every skill to feed Bloodward.',
    sacrificeRule: 'Standard Ward skills/items/pets remain locked out; Mist Form uses light MP drain instead of steep HP drain.',
    loadoutBlueprint: 'Bloodletting (Amplifier), Sanguine Bolt, Scarlet Mist, Siphon Pulse (Ward + MP Surge), Mist Form, Exsanguinate.',
    flexSwapAdvice: 'Blanket multiple targets with Scarlet Mist, amplify absorption with Bloodletting, and cash out stacks via Siphon Pulse.',
  },
  skald_harmonic: {
    ascensionId: 'skald_harmonic',
    archetype: 'skald',
    signatureMechanic:
      '4-Slot FIFO Buffer & Dual-Voice Synthesis (Web Audio plays a 5th harmony + bonus Harmonic Echo damage); Chord-Triggering fires overlapping 3-note melodies back-to-back on the same turn; unlocks Twin-Tongue Saga (I→II→III→II) & Endless Chorus (IV→III→IV→I); Crescendo upgrades to Symphony of Blood & Iron (last 3 unique songs cascade).',
    weaponGearPairing: 'ATK, MAG, SPD, and Crit Chance gear with War-Horns or Rune-Axes.',
    siblingContrast: 'Versus Iron-Horn Skald: Harmonic Skald builds 4-note chords, overlapping double-song turns, and +2T buff/debuff extensions.',
    sacrificeRule: 'Trades out-of-turn Enemy Echo interrupts and taunting War-Banners for polyphonic chord cascades.',
    loadoutBlueprint: 'Notes I–IV, Crescendo (Symphony of Blood & Iron), Thunder Drum, Valkyrie Cleave.',
    flexSwapAdvice: 'Line up III→IV→II→III to fire Storm-Refrain and Blood-Oath Chant back-to-back on the same turn.',
  },
  skald_iron_horn: {
    ascensionId: 'skald_iron_horn',
    archetype: 'skald',
    signatureMechanic:
      'Reverse Tempo adds a 2-slot Enemy Echo bar that automatically blows free out-of-turn Counter-Chants when foes attack or buff; unlocks Horn of Shattering (III→II→II) & Dirge of the Fallen (III→I→III, 2T taunt + War-Hymn stacks); Crescendo upgrades to sub-bass Death-Horn (wipes enemy buffs/Ward, Staggers field, resets initiative/turn bar).',
    weaponGearPairing: 'DEF, Max HP, ATK & Ward Shields/War-Horns for frontline tanking.',
    siblingContrast: 'Versus Harmonic Skald: Iron-Horn Skald weaponizes enemy aggression via Counter-Chants, War-Banner taunt, and Death-Horn control.',
    sacrificeRule: 'Keeps the 3-slot friendly buffer and draws concentrated enemy hits while Dirge of the Fallen taunts.',
    loadoutBlueprint: 'Notes I–IV, Crescendo (Death-Horn), Skaldic Guard, Thunder Drum.',
    flexSwapAdvice: 'Open with III→I→III (Dirge of the Fallen) to soak hits for War-Hymn stacks, then detonate Enemy Echoes with III→II→II (Horn of Shattering).',
  },
};