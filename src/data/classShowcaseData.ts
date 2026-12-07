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
  const tax = resolveSkillTaxonomy(skill);
  const totalSlots = allSkills.length;

  // Primal Druid: Summon / Pack / Sacrifice slots convert directly into Primal Aspect Surges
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

  // Master Ansei: 6-Blade Atom Split Payoff
  if (ascensionId === 'sword_dancer_master_ansei' && skill.id === 'sd_atom_split') {
    return {
      slotNumber: index + 1,
      roleLabel: '6-Blade Finisher (5.4×)',
      roleAccentClass: 'text-[#FDE047]',
      isFlexSlot: false,
      tacticalNote:
        'Consumes all orbiting Spirit Blades—scales from 4.2× at 3 blades up to 5.4× at 6 blades for Master Ansei.',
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
    const alsoGuards = skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward' || Boolean(skill.wardGainPct);
    return {
      slotNumber: index + 1,
      roleLabel: alsoGuards ? 'Sustain & Ward/Guard' : 'Healing Sustain',
      roleAccentClass: 'text-emerald-300',
      isFlexSlot: false,
      tacticalNote: alsoGuards
        ? 'Restores HP (MAG output × RES potency) while fortifying mitigation/Ward against heavy hits.'
        : 'Recovers HP mid-fight; scales with Magic output and bounded Resistance restorative potency.',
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
          'Builds Resistance-scaled Ward that absorbs post-mitigation spillover (up to 100% on dedicated Ward skills).',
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
      tacticalNote:
        'Stacks Player Buff tiers (1 Up ×1.15 → 3 Up ×1.50) in Step 4 of the Outgoing Damage pipeline.',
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
    (skill.minFlowRequired && skill.minFlowRequired >= 3) ||
    (skill.minSpiritBladesRequired && skill.minSpiritBladesRequired >= 2) ||
    (skill.powerMultiplier > 0 && skill.powerMultiplier >= maxMult * 0.92 && index <= 2)
  ) {
    return {
      slotNumber: index + 1,
      roleLabel: 'Burst Payoff / Finisher',
      roleAccentClass: 'text-[#F6E2B3]',
      isFlexSlot: false,
      tacticalNote:
        'Primary damage cash-out after buffs, debuffs, and status primers are active (Step 6 multiplier window).',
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
      tacticalNote: `Applies ${statusText} to unlock Target Debuff tiers (Step 5) and Elemental Synergy detonations.`,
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
        ? 'Safe flex slot—swap freely for boss-weakness elements, Arcanum Shop spells, or Ward upgrades.'
        : 'Reliable low-friction strike that builds class momentum and sustains consistent turn pressure.',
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
    roleIdentity: 'Frontline Vanguard · Armor Sundering & Guard Bastion',
    weaponPairing:
      'Swords, Greatweapons, or Sword + Shield (Standard martial weapons grant Attack only—pair with high Defense & Ward armour).',
    resourceFlow:
      'Builds Stance Poise on Basic Strikes, Guard stances, and taking hits; spend Poise on crushing Physical Skills and Earth slams.',
    synergiesSummary:
      'Pair Guard (DEF-scaled mitigation toward 65% cap) with Armor Break, Stun (Crush), and Oiled/Bleed setups. Earth spells still scale with Physical Attack (ATK)!',
    loadoutBlueprint:
      'Run 1 Guard/Fortress anchor + 1 Cleanse/Heal rally + 2 Physical/Earth setup strikes + your highest-tier Execute payoff.',
    flexSwapAdvice:
      'Keep your Guard stance and highest Heal/Cleanse locked; rotate flex slots between Crush/Earth stuns, Bleed thrusts, or Arcanum Shop Ward spells against magic bosses.',
    coreScalingNote: 'Primary Scaling: Physical Damage (ATK) + Defense (DEF) for Guard; Resistance (RES) boosts Heal potency & Ward.',
  },
  mage: {
    archetype: 'mage',
    classTitle: 'Omnimancer',
    roleIdentity: 'Elemental Triad Caster · Synergy Detonation & Astral Control',
    weaponPairing:
      '1-Handed Wands (+ Off-Hand Focus/Shield for Ward & RES) or 2-Handed Staffs (Standard Wands & Staffs grant Magic only—never Attack).',
    resourceFlow:
      'Spends Mana/Focus to cycle the 3-slot Elemental Triad (0/3 → 3/3 Resonance); Basic Wand/Staff Strikes and Mana Philtres refill Mana.',
    synergiesSummary:
      'Prime Drenched (Water) → detonate with Storm (+30% / 2× Synergy), apply Cursed (Hex) or Suspend (Astral) for control, and protect your life pool with RES-scaled Ward & Heal.',
    loadoutBlueprint:
      'Always slot 3 distinct elements for Elemental Triad + 1 Hex/Suspend control + 1 Resistance-scaled Ward/Heal Sanctuary.',
    flexSwapAdvice:
      'Never drop your Mana Shield / Sanctuary Ward slot; swap flex elemental nukes to match regional boss weaknesses or slot an Arcanum Cleanse spell for curse-heavy realms.',
    coreScalingNote: 'Primary Scaling: Magic Damage (MAG) for Fire/Storm/Hex/Astral/Burn & Heal output + Resistance (RES) for Ward & Heal potency.',
  },
  rogue: {
    archetype: 'rogue',
    classTitle: 'Rogue',
    roleIdentity: 'High-Crit Skirmisher · 7% Base Crit · Bleed/Venom & Evasion',
    weaponPairing:
      '1-Handed Bow + Quiver (Volley follow-ups), 2-Handed Crossbow (Bolt DoT detonations), or Dual Daggers (Standard Bows/Daggers grant Attack only).',
    resourceFlow:
      'Generates Shadow Charges on strikes and dodges; spend Charges on high-crit Finishers (7% base Crit—remember DoT ticks cannot crit, direct finishers do).',
    synergiesSummary:
      'Layer Bleed (Stab), Venom (Poison), and Oiled primers to amplify burst windows, then dodge telegraphed blows with Shadow Evade.',
    loadoutBlueprint:
      'Combine 1 Shadow Evade/Sustain cloak + 1 Crit/SPD buff + 2 Bleed/Venom/Oiled primers + 1–2 high-multiplier Execution finishers.',
    flexSwapAdvice:
      'Keep your Evade/Heal cloak active at all times; flex between Venom stacks for long boss fights, Oiled + Fire combos, or a shop Ward spell for unavoidable AoE Ultimates.',
    coreScalingNote: 'Primary Scaling: Physical Damage (ATK) for Stab/Slash/Poison/Earth & Bleed/Venom DoTs + Crit Multiplier on Direct Finishers.',
  },
  warden: {
    archetype: 'warden',
    classTitle: 'Warden',
    roleIdentity: 'Companion Pack Commander · Multi-Summon Intercept & Grove Sustain',
    weaponPairing:
      '1-Handed Weapons + Shield/Focus or Staffs/Bows aligned with your pack type; focus on Max HP, DEF/RES balance, and Spirit Bond sustain.',
    resourceFlow:
      'Builds Spirit Bond through Basic Strikes and commands; spends Spirit Bond to maintain up to 3 active Companions that intercept hits and volley every turn.',
    synergiesSummary:
      'Frontline beasts soak direct boss damage while elemental companions apply Drenched, Burn, or Venom; bolster the pack with Guard & Grove Heals.',
    loadoutBlueprint:
      'Slot 2–3 complementary Companions (Tank/Intercept + Elemental Striker) + 1 Grove Heal/Guard Covenant + 1 Pack Command trigger.',
    flexSwapAdvice:
      'Maintain at least 1 defensive Intercept summon and 1 Grove Heal/Guard; swap extra summon slots to match enemy elemental weaknesses or add Cleanse.',
    coreScalingNote: 'Primary Scaling: ATK for Physical/Earth beasts, MAG for Elemental/Astral companions & Heal output, DEF for Guard, RES for Heal potency.',
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    classTitle: 'Shadowmancer',
    roleIdentity: 'Ghost-Pact Combo Weaver · Shadow Combos & Spectral Wards',
    weaponPairing:
      '1-Handed Wands + Off-Hand or Staffs (Magic only) for Hex/Astral focus, or hybrid Mythics (capped at 80% per offensive stat) when weaving Scythe slashes.',
    resourceFlow:
      'Stacks Shadow Combos with fast Builders and Hexes, then cashes out massive scaling damage and bonus Crit Chance with Combo Finishers.',
    synergiesSummary:
      'Apply Cursed (Hex) to weaken enemy offense while boosting Astral/Hex damage, weave Spectral Bulwark/Benediction for RES-scaled Ward, and reap with Finishers.',
    loadoutBlueprint:
      'Anchor with 1–2 fast Combo Builders + 1 Spectral Ward/Cleanse bastion + 1 Hex debuff + 1–2 Combo Finishers.',
    flexSwapAdvice:
      'Keep Spectral Bulwark / Sovereign Veil for Ward + Cleanse; rotate flex slots between Astral burst, Cursed debuffs, or Ghost-Pet synergy picks.',
    coreScalingNote: 'Primary Scaling: Magic Damage (MAG) for Hex/Astral + Resistance (RES) for Spectral Wards & Heal potency; Scythe Slash/Stab skills scale with ATK.',
  },
  monk: {
    archetype: 'monk',
    classTitle: 'Monk',
    roleIdentity: 'Unbroken Flow Martial Artist · 5% Base Crit · Chi Wards & Stances',
    weaponPairing:
      'Unarmed / Martial Staffs & Fist gear emphasizing Speed, Crit (5% base), and balanced Defense + Resistance for Chi Barriers.',
    resourceFlow:
      'Builds 0/3 → 3/3 Unbroken Flow through Strikes and Stance shifts; spend 3/3 Flow on devastating Extinction / True-Damage finishers.',
    synergiesSummary:
      'Chain Flow Builders into Iron Lotus / Vajra Guardian Mudra (Ward + Heal + Cleanse), use Wind Veil evasion against physical bursts, then unleash 3-Flow finishers.',
    loadoutBlueprint:
      'Balance 2–3 Flow Builders + 1 Chi Ward/Cleanse Mudra + 1 Evasion/Guard stance + 1–2 3-Flow Finishers.',
    flexSwapAdvice:
      'Never drop your Mudra / Lotus Heal+Cleanse slot in Tier 5+; flex between Crush Stun builders, Storm/Wind tempo, or extra Guard against physical raids.',
    coreScalingNote: 'Primary Scaling: Physical Damage (ATK) for Crush/Earth arts, Magic (MAG) for Wind/Storm/Astral arts & Heal output, DEF for Guard, RES for Chi Ward & Heal.',
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    classTitle: 'Sword-Dancer',
    roleIdentity: 'Shehai Blade-Saint · 5% Base Crit · Orbiting Spirit Blades & Riposte',
    weaponPairing:
      'Swords (Attack only on standard blades) paired with Astral Mana focus & Speed/Crit gear (5% base Crit); Mythic hybrids cap combined ATK/MAG at 80%.',
    resourceFlow:
      'Spends Astral Mana to manifest up to 3 orbiting Spirit Blades that grant follow-up strikes and mitigation; parry/evade to trigger Counter/Riposte turns.',
    synergiesSummary:
      'Manifest 3 Spirit Blades early, cleanse afflictions with Calm Breath / Clear Mind / Star Haven, trigger Counter with Parry/Mirror, and detonate with Atom Split.',
    loadoutBlueprint:
      'Include 1 Blade-Manifest opener + 1 Cleanse/Heal sustain + 1 Parry/Evade Counter + 2–3 Shehai Slash/Astral finishers.',
    flexSwapAdvice:
      'Always keep a Blade generator and Clear Mind / Star Haven Cleanse; swap flex slots between Shielded Parry (DEF) and First Mirror Evade depending on boss accuracy.',
    coreScalingNote: 'Primary Scaling: Astral/Fire/Wind Sword-Forms scale with MAG, Physical Slash/Parry with ATK/DEF, Ward/Heal potency with RES.',
  },
  blood_mage: {
    archetype: 'blood_mage',
    classTitle: 'Blood Mage',
    roleIdentity: 'Tier 7+ Crimson Archon · HP-Tithe Casting, Towering Wards & Siphon',
    weaponPairing:
      '1-Handed Wands + High-Ward Off-Hand or Staffs (Magic only) paired with high Max HP, Ward, and Resistance gear to amplify Blood Ward barriers.',
    resourceFlow:
      'Casts directly from Max HP instead of Mana—keeps life safe by stacking massive RES-scaled Crimson Wards and draining HP back with Blood Siphon.',
    synergiesSummary:
      'Raise Sanguine Aegis / Crimson Citadel (Ward + Cleanse) first, conjure Blood-Fiends/Strigoi for intercept & drain, inflict Bleed/Cursed, then detonate Blood bursts.',
    loadoutBlueprint:
      'Lock in 1–2 Heavy Ward/Cleanse rituals + 1 Blood Summon + 1 Lifesteal/Heal Siphon + 2–3 Hemorrhage/Eclipse bursts.',
    flexSwapAdvice:
      'Never run Blood Mage without Sanguine Aegis or Crimson Citadel; flex extra slots between additional Blood summons or Hex debuffs for raid bosses.',
    coreScalingNote: 'Primary Scaling: Magic Damage (MAG) for Blood/Hex/Astral & Heal output + Resistance (RES) for massive Ward gains & Heal potency.',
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
    title: 'Foundations & Core Loop',
    slotCap: getActiveSkillSlotCap(1),
    expectationSummary:
      'With 3 active slots, focus on learning your class resource loop: 1 primary damage opener, 1 elemental or status follow-up, and 1 defensive Ward/Heal/Guard button.',
    defenseWardPriority:
      'Learn the mitigation split early: Defense (DEF) reduces Physical/Bleed/Poison; Resistance (RES) reduces Magic/Elemental/Astral/Hex and boosts Ward & Heal.',
    buffDebuffBossFocus:
      'Practice alternating Basic Strikes (to refill resource) with Skills, and drink a Draught or cast Heal/Ward whenever your HP drops below 60%.',
  },
  2: {
    tier: 2,
    title: 'Stances, Primers & Sustain',
    slotCap: getActiveSkillSlotCap(2),
    expectationSummary:
      'Still 3 compact slots, now upgraded with stronger Guard stances, Evade cloaks, and dedicated Status primers like Bleed (Stab), Venom (Poison), and Drenched (Water).',
    defenseWardPriority:
      'Guard scales directly with Defense (DEF) toward the 65% Damage Mitigation cap—use it right before a heavy strike lands.',
    buffDebuffBossFocus:
      'Start pairing a primer on Turn 1 with a matching payoff on Turn 2, and keep 1-Handed Wands/Staffs for Magic classes vs. Bows/Swords/Daggers for Physical classes.',
  },
  3: {
    tier: 3,
    title: 'Full 6-Slot Synergy Bar',
    slotCap: getActiveSkillSlotCap(3),
    expectationSummary:
      'Tier 3 doubles your combat bar to 6 slots—you can now run complete multi-turn combos with dedicated Buffs, Debuffs, Elemental Synergies, and Sustain simultaneously.',
    defenseWardPriority:
      'Keep at least 1 Ward/Guard button and 1 Heal or Evade slot on your bar; DoT ticks (Burn, Bleed, Venom) cannot crit but still shred unprotected HP.',
    buffDebuffBossFocus:
      'Stack Player Buffs (1 Up ×1.15 → 2 Up ×1.30) and Enemy Debuffs (1 Down ×1.10 → 2 Down ×1.20) before firing your highest-multiplier skill.',
  },
  4: {
    tier: 4,
    title: 'Elemental Counters & Control',
    slotCap: getActiveSkillSlotCap(4),
    expectationSummary:
      'Tier 4 introduces stronger control statuses (Stun, Slow, Cursed) and higher-potency Wards across your 6 slots—enemy elemental resistance starts to matter.',
    defenseWardPriority:
      'Remember that Damage Mitigation hard-caps at 65%, while Ward absorbs post-mitigation spillover (up to 100% on dedicated Ward skills).',
    buffDebuffBossFocus:
      'Match enemy weaknesses in Step 6 of the damage pipeline and watch for telegraphed elite specials that punish unguarded turns.',
  },
  5: {
    tier: 5,
    title: '7-Slot Mid-Game Mastery',
    slotCap: getActiveSkillSlotCap(5),
    expectationSummary:
      'Unlocking your 7th slot lets you dedicate a permanent Flex or Cleanse/Heal slot without sacrificing your core offensive rotation.',
    defenseWardPriority:
      'Invest in both DEF and RES depending on the realm—Cleanse becomes increasingly valuable against multi-turn Hexes, Burn, and Venom stacks.',
    buffDebuffBossFocus:
      'Start slotting Sub-Class Specialisation passives and Support Runes to amplify your main payoff skill while keeping resource costs sustainable.',
  },
  6: {
    tier: 6,
    title: 'Ascendant Rotations & Cleanse',
    slotCap: getActiveSkillSlotCap(6),
    expectationSummary:
      'Tier 6 unlocks signature Ascendant techniques (including Omnimancer Convergence and high-tier Chi/Shadow arts) across 7 active slots.',
    defenseWardPriority:
      'Bosses punish pure glass-cannon bars—keep Ward active ahead of big turns and use Resistance to scale both Ward barrier gains and Heal potency.',
    buffDebuffBossFocus:
      'Push for 3 Up Player Buffs (×1.50) and 2–3 Down Enemy Debuffs (×1.20–×1.35) ahead of your signature finisher window.',
  },
  7: {
    tier: 7,
    title: '8-Slot Endgame & Blood Pact Era',
    slotCap: getActiveSkillSlotCap(7),
    expectationSummary:
      'Your 8th slot opens right as Tier 7 raids, Blood Mage, and multi-phase bosses ramp up—every bar should cover Offense, Setup, Ward/Guard, and Cleanse/Heal.',
    defenseWardPriority:
      'Boss Ultimates can now hit for massive Max HP percentages; pair 65%-capped DEF/RES mitigation with high-absorption Ward barriers.',
    buffDebuffBossFocus:
      'Watch boss telegraph banners closely: spend the telegraph turn refreshing Ward, Guard, or Cleanse so you survive intact and counter-burst.',
  },
  8: {
    tier: 8,
    title: 'Mythic Gear & Telegraph Survival',
    slotCap: getActiveSkillSlotCap(8),
    expectationSummary:
      'Tier 8 refines your 8-slot bar for sustained Mythic encounters, combining clean multi-stat scaling with reliable affliction cleanses.',
    defenseWardPriority:
      'Stack Resistance for Ward & Heal scaling against Astral/Hex bosses, and Defense for Guard mitigation against Physical/Bleed/Poison titans.',
    buffDebuffBossFocus:
      'Note that Mythic/Ultra-Mythic hybrid items cap combined ATK & MAG at 80% per stat—lean into your class’s primary scaling stat for peak Step 1–6 output.',
  },
  9: {
    tier: 9,
    title: 'Apex Raid Prep & Sovereign Arts',
    slotCap: getActiveSkillSlotCap(9),
    expectationSummary:
      'Tier 9 unlocks Sovereign-grade finishers and full-bar utility across 8 slots as you prepare for Realm Shrines and Tier 10 Ascension.',
    defenseWardPriority:
      'Boss Ultimates scale sharply (up to 50%–1000% Max HP stepped strikes)—a dedicated Ward + Cleanse + Guard/Evade core is mandatory.',
    buffDebuffBossFocus:
      'Coordinate your Ancestral Echo Surge with full Buff/Debuff stacks and enemy weakness windows to break raid enrage checks cleanly.',
  },
  10: {
    tier: 10,
    title: '9-Slot Pantheon & Damage-Push Trials',
    slotCap: getActiveSkillSlotCap(10),
    expectationSummary:
      'At full 9-slot capacity, your Showcase Bar balances Pantheon finishers, multi-element/combo setup, 100%-tier Ward protection, Healing, and Cleanse.',
    defenseWardPriority:
      'Layer 65% DEF/RES mitigation + high-absorption Ward + Cleanse to weather Tier 10 Realm Bosses and Pale Bastion Horsemen.',
    buffDebuffBossFocus:
      'Use the Bastion Training Altar to test Step 1–6 damage scaling, Crit Multiplier bonuses, and 3-slot Omnimancer Triad timing before Damage-Push Trials.',
  },
};

export interface ShowcaseCoverageSummary {
  counts: Record<ShowcaseSkillCategory, number>;
  magicSpellCount: number;
  physicalSkillCount: number;
  supportCount: number;
}

export function summarizeShowcaseCoverage(skills: SkillDefinition[]): ShowcaseCoverageSummary {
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
    const tax = resolveSkillTaxonomy(s);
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
      'Shield-locked fortress: +35% Max HP, +40% DEF, +20% RES, 25% of Shield RES converts into Ward strength, and 25% Reflect damage on enemy hits.',
    weaponGearPairing:
      '1-Handed Sword/Axe + High-DEF/RES Shield (mandatory for the +20% RES & Shield RES→Ward bonuses) paired with Big Heavy Plate.',
    siblingContrast:
      'Versus Berserker: Dreadnought wins long Tier 10 raid wars via capped 65% DEF/RES mitigation, Shield Ward, and Reflect, whereas Berserker drops all shields for explosive Dual-Wield burst.',
    sacrificeRule:
      'Trades 25% SPD and 15% Crit Chance—rely on Guard/Cleanse timing and counter-windows rather than speed racing.',
    loadoutBlueprint:
      'Anchor with Fortress of Atlas (Cleanse+Guard), Unbreakable Oath, and Imperial Barding, then punish with Titan Seismic Crusher & Deicide Sky-Splitter.',
    flexSwapAdvice:
      'Swap Cataphract Lance Drive or Vanguard Shockwave for an Arcanum Ward spell when facing pure Astral/Hex Horsemen.',
  },
  warrior_berserker: {
    ascensionId: 'warrior_berserker',
    archetype: 'warrior',
    signatureMechanic:
      'Dual-wields 2H weapons at 150% Off-Hand power, gains +15% ATK per 25% missing HP (up to +45%), and unlocks Blood-Grit Mitigation (up to +20% missing-HP DR inside the 65% cap).',
    weaponGearPairing:
      'Dual Heavy Weapons (no Shields!) paired with high Max HP, ATK, Crit Multiplier, and lifesteal/regen affixes to sit comfortably in the 40–65% HP Frenzy sweet spot.',
    siblingContrast:
      'Versus Dreadnought: Berserker sacrifices Shields, Guard, and Ward for relentless dual-wield DPS and missing-HP Blood-Grit grit.',
    sacrificeRule:
      'All Guard, Ward, and Shield skills are forbidden (and Shields cannot be equipped)—every slot on this preset is 100% legal.',
    loadoutBlueprint:
      'Open with Sovereign Breaker Cry (-24% All Stats) and Combat Style recoil cleaves to ignite Blood-Grit + Frenzy, keeping Warlord’s Sovereignty for emergency HP recovery.',
    flexSwapAdvice:
      'Swap Sun-Chariot Trample or Titan Seismic Crusher depending on whether you need Fire synergy or Ignores-Stun-Res control.',
  },
  mage_astral_omnimancer: {
    ascensionId: 'mage_astral_omnimancer',
    archetype: 'mage',
    signatureMechanic:
      'Charges the 3-slot Elemental Triad (0/3 → 3/3) to fire a 150% Triad Surge, converts 45% of Mana spent into RES-scaled Ward, and guards Arcane Overheat when Ward is active.',
    weaponGearPairing:
      '1-Handed Wand + High-RES/Ward Focus or 2-Handed Staff (pure MAG isolation) with Resistance & Max Mana affixes.',
    siblingContrast:
      'Versus Shadow-Weaver: Astral Omnimancer excels at pure spellcasting Triad detonations and Mana→Ward sustain, while Shadow-Weaver fights as a high-crit blade Spellblade.',
    sacrificeRule:
      'Triggering the 3rd Triad element without an active Ward inflicts 1T Arcane Overheat (+20% DMG taken)—watch the Triad HUD warning!',
    loadoutBlueprint:
      'Slot 4–5 distinct elements (Astral, Storm, Water, Fire, Curse) plus Primordial Sage Sanctuary & Qi Transmutation Seal for Overheat protection and sustain.',
    flexSwapAdvice:
      'Swap Abyssal Maelstrom Orb or Planetary Seal Collapse for an Arcanum Cleanse or 100% Channeled Ward against Tier 10 Ultimate bosses.',
  },
  mage_shadow_weaver: {
    ascensionId: 'mage_shadow_weaver',
    archetype: 'mage',
    signatureMechanic:
      'Spellblade mastery: +15% Spell & Basic Crit, +30% ATK/MAG hybrid synergy, and rapid blade-weave triggers when wielding non-Staff/non-Wand weapons.',
    weaponGearPairing:
      'Swords, Daggers, or Hybrid Mythic Blades (capped at 80% per offensive stat)—NEVER equip a Staff or 1-Handed Wand (incurs -15% damage penalty).',
    siblingContrast:
      'Versus Astral Omnimancer: Shadow-Weaver trades Triad surges for crisp melee-spell tempo, evasion, and sky-high Crit consistency.',
    sacrificeRule:
      'Wielding Staffs or 1-Handed Wands reduces damage by 15%—check your weapon slot before entering combat.',
    loadoutBlueprint:
      'Combine high-crit Astral/Curse/Fire spells with Loom of Foresight (Shadow Evade) and Astral Hurricane (Wind Veil) to weave dodges into burst.',
    flexSwapAdvice:
      'Swap Solstice Flame Vortex or Celestial Monsoon Rite to match the current realm boss’s elemental weakness.',
  },
  rogue_nightblade: {
    ascensionId: 'rogue_nightblade',
    archetype: 'rogue',
    signatureMechanic:
      'Dodges spawn up to 3 Shadow Decoys (+28% Mirror damage each); sacrificing a Decoy cuts incoming damage, detonates Bleed + Venom, and grants 3T of +20% DoT Armor Pen.',
    weaponGearPairing:
      '1H Bow + Quiver, 2H Crossbow (Bolt DoT detonation), or Dual Daggers with SPD, Evasion, and ATK affixes.',
    siblingContrast:
      'Versus Crimson Duelist: Nightblade dominates via evasion, Decoy mitigation, and Armor-Piercing Bleed/Venom DoTs, whereas Crimson Duelist bans Evade for over-100% Crit brawling.',
    sacrificeRule:
      'Relies on active Decoys and Evade windows—remember DoT ticks cannot crit, so scale raw ATK and Armor Pen!',
    loadoutBlueprint:
      'Pair 3–4 Evade/Wind-Veil generators with Venom & Bleed applicators (Wraith Siphon Ambush, Gorgon Neuro-Sting, Crimson Artery Sever) and Eclipse Shadow Clone Finisher.',
    flexSwapAdvice:
      'Swap Toxic Lotus Elixir or Gale Mirage Flourish for Naphtha Flask when partnering with Fire Echoes or allies.',
  },
  rogue_crimson_duelist: {
    ascensionId: 'rogue_crimson_duelist',
    archetype: 'rogue',
    signatureMechanic:
      'Gains +15% Crit per enemy Bleed stack (up to +45%) with uncapped Crit above 100% triggering a guaranteed +75% Double-Strike lunge, plus 25% direct lifesteal.',
    weaponGearPairing:
      'Dual Daggers or Bow + Quiver stacked with Crit Chance, Crit Multiplier, and ATK—push past 100% Crit once Bleed lands.',
    siblingContrast:
      'Versus Nightblade: Crimson Duelist gives up all Shadow Evade skills in exchange for relentless vampiric brawling and over-100% Crit Double-Strike bursts.',
    sacrificeRule:
      'All Shadow Evade skills are forbidden—this preset contains zero Evade skills and uses Umbral Veil Ascension (Eclipse Ward + Heal) for defense.',
    loadoutBlueprint:
      'Buff Crit with Shadow Lord’s Edge, apply Bleed immediately via Crimson Artery Sever & Kunai Barrage, then unleash Double-Strike Finishers.',
    flexSwapAdvice:
      'Keep Umbral Veil Ascension and Crimson Artery Sever locked; flex Wraith Siphon Ambush or Tempest Lotus Waltz for boss-specific elements.',
  },
  warden_spirit: {
    ascensionId: 'warden_spirit',
    archetype: 'warden',
    signatureMechanic:
      'Expands active Companion slots from 3 to 6, permanently deploys the Ancestral Spirit Stag, and coordinates all active beasts in a clean batched Pack Volley.',
    weaponGearPairing:
      'High-HP/DEF/RES Weapons & Armour with Summon Power, Spirit Bond regen, and Ward affixes to keep the commander standing.',
    siblingContrast:
      'Versus Primal Druid: Spirit Warden doubles your army to 6 companions with massive interception & Pack Volleys, whereas Druid removes all summons to solo-shapeshift.',
    sacrificeRule:
      'Personal direct strike scaling is lower than Druid—your power lives in keeping 5–6 companions alive and buffed.',
    loadoutBlueprint:
      'Run 5 top-tier elemental Summons alongside Pangaea Menagerie Apocalypse, Triple Mythic Volley, and dual Grove/Aegis heals.',
    flexSwapAdvice:
      'Swap Chimera Vanguard or Storm Valkyries for element-matched companions (Water/Earth/Astral) to trigger Pack Elemental Synergies.',
  },
  warden_druid: {
    ascensionId: 'warden_druid',
    archetype: 'warden',
    signatureMechanic:
      'Free mid-combat Shapeshifting between Bear (DEF/HP/Ward), Dire Wolf (Bleed/Crit/ATK), and Storm Eagle (SPD/Evade/Stun), converting Summon/Pack skills into RES-scaled Primal Aspect Surges (+25% DMG).',
    weaponGearPairing:
      'Balanced ATK/MAG Mythic weapons (or ATK for Wolf / MAG+RES for Bear & Eagle) paired with high Resistance for huge Primal Aspect Wards.',
    siblingContrast:
      'Versus Spirit Warden: Primal Druid trades companion summoning for self-sufficient tri-form adaptability and instant Primal Aspect Surge bursts.',
    sacrificeRule:
      'Cannot summon companions or pets—every Summon/Pack skill equipped automatically transforms into a Primal Aspect Surge.',
    loadoutBlueprint:
      'Mix high-tier Pack/Summon skills (for maximum Primal Aspect Surge scaling & RES Ward) with Chimera Binder Curse, Sky Zephyr, and Spirit Totem Bastion.',
    flexSwapAdvice:
      'Rotate forms proactively: Bear before telegraphed boss Ultimates, Wolf to punish bleeding foes, and Eagle to out-speed and stun.',
  },
  shadowmancer_necro_sovereign: {
    ascensionId: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    signatureMechanic:
      'Commands up to 6 undead servitors anchored by the permanent Abyssal Abomination, with Soul-Link Guard splitting up to 25% of incoming hits across all active servitors.',
    weaponGearPairing:
      '1-Handed Wand + Ward/RES Focus or Staff (pure MAG) with Max HP, Resistance, and Summon Power affixes.',
    siblingContrast:
      'Versus Void Channeler: Necro-Sovereign builds an unkillable undead fortress via Soul-Link Guard and Curses, while Void Channeler goes solo glass-cannon.',
    sacrificeRule:
      'Relies on keeping servitors active to fuel Soul-Link Guard—refresh Spectral Wards and heals before AoE turns.',
    loadoutBlueprint:
      'Pair Sovereign Ghost-Pact Veil (Ward+Cleanse+Heal) and Eclipse Benediction with Eternal Night Curse, Nether Anathema, and Astral Wraith Barrage.',
    flexSwapAdvice:
      'Flex Void Oracle Foresight or Abyssal Soul-Tempest for shop undead summons if you want even faster servitor replenishment.',
  },
  shadowmancer_void_channeler: {
    ascensionId: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    signatureMechanic:
      'Surrenders all summons for +50% MAG and +25% Crit Chance; offensive casts incur 4% Max HP Void Recoil (safely clamped at >= 1 HP) for blistering solo velocity.',
    weaponGearPairing:
      'High-MAG 1-Handed Wand + Crit/RES Off-Hand or 2-Handed Staff with Crit Multiplier & Lifesteal/Heal affixes.',
    siblingContrast:
      'Versus Necro-Sovereign: Void Channeler trades Soul-Link Guard and servitors for unmatched solo Shadow Combo Crit burst.',
    sacrificeRule:
      'Every offensive spell costs 4% Max HP Void Recoil (never fatal—always stops at >= 1 HP); weave heal spells to stay healthy.',
    loadoutBlueprint:
      'Anchor sustain with Phantom Wyrm Breath, Eclipse Benediction, and Sovereign Ghost-Pact Veil while firing Eternal Night Curse into Astral Shadow-Apotheosis.',
    flexSwapAdvice:
      'Keep at least 2 Heal/Ward anchors locked; flex Abyssal Soul-Sever or Astral Sovereign Edict for elemental boss counters.',
  },
  monk_eight_limb: {
    ascensionId: 'monk_eight_limb',
    archetype: 'monk',
    signatureMechanic:
      'Runs Tiger, Crane, and Turtle stances simultaneously at 60% power and upgrades Meditate into a 1-turn Hyper-Burst (3T CD: +40% HP/Ward, +60% Chi, 3/3 Flow, +35% next hit, 1T Exposed).',
    weaponGearPairing:
      'Unarmed / Martial Quarterstaffs with high ATK, SPD, Crit (5% base), and DEF/RES balance to survive the 1T Exposed window after Hyper-Burst.',
    siblingContrast:
      'Versus Astral Monk: Eight-Limb dominates with multi-stance martial combos and explosive 3T Hyper-Burst Meditate cycles, whereas Astral Monk drops Meditate for 50% DEF/RES pierce.',
    sacrificeRule:
      'Spending a Hyper-Burst attack leaves you Exposed (+20% DMG taken for 1T)—time Hyper-Burst Meditate away from boss Ultimate turns!',
    loadoutBlueprint:
      'Chain multi-hit Flow builders (Eternal Karma Cyclone, Asura Thousand-Fists) into Hyper-Burst Nirvana Thousand-Arms, backed by Lotus Dharma Mandala & Zenith Bodhi Sanctum.',
    flexSwapAdvice:
      'Swap Indra Sovereign Palm or Thunder-Dragon Fist for Mountain-Root Staff Barrier if you want extra Earth/DEF Guard.',
  },
  monk_astral: {
    ascensionId: 'monk_astral',
    archetype: 'monk',
    signatureMechanic:
      'Permanently pierces 50% of enemy DEF & Resistance on all strikes and regenerates +6% RES-scaled Ward every turn, scaling both Chi Wards and Heals via Resistance.',
    weaponGearPairing:
      'High-MAG/RES Martial Staffs & Spirit Robes prioritizing Magic, Resistance, and Chi Mana recovery (since Meditate is disabled).',
    siblingContrast:
      'Versus Eight-Limb Master: Astral Monk sacrifices Meditate for permanent 50% mitigation pierce and effortless RES-scaled Ward durability.',
    sacrificeRule:
      'Combat Meditate is permanently disabled—rely on Zenith Bodhi Sanctum, Vajra Guardian Mudra, and passive RES Ward regen.',
    loadoutBlueprint:
      'Stack pure Astral/Chi finishers (Nirvana Thousand-Arms, Celestial Sifu Convergence, Eightfold Chi-Shatter) with triple Cleanse/Heal/Ward mudras.',
    flexSwapAdvice:
      'Keep Zenith Bodhi Sanctum and Vajra Guardian Mudra locked; flex Astral Lotus Sanctuary for Storm/Wind counters as needed.',
  },
  sword_dancer_master_ansei: {
    ascensionId: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    signatureMechanic:
      'Doubles orbiting Spirit Blades from 3 to 6 (firing up to 6 autonomous astral strikes per turn) and scales Atom Split up to 5.4× power at 6 blades.',
    weaponGearPairing:
      'High-ATK Swords (pure Physical isolation) paired with SPD, Crit (5% base), and Astral Mana affixes.',
    siblingContrast:
      'Versus Astral Sword-Dancer: Master Ansei focuses on physical swordplay, Parry/Counter tempo, and 6-Blade Atom Split nuclear payoffs, while Astral Sword-Dancer shifts to Wand/Staff MAG casting.',
    sacrificeRule:
      'Atom Split consumes all active blades—only cash out at 5–6 blades when buffs and enemy debuffs are stacked!',
    loadoutBlueprint:
      'Ramp to 6 blades with Soul Awakening & Blade Storm, counter bosses via Grand Parry & First Mirror, cleanse with Star Haven, and finish with Atom Split.',
    flexSwapAdvice:
      'Swap Thousand Cuts or Soul Slash for Blade Shield when facing rapid multi-hit physical bosses.',
  },
  sword_dancer_astral: {
    ascensionId: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    signatureMechanic:
      'Unlocks 1-Handed Wands & Staffs for Sword-Dancer, shifts Shehai mastery to pure Magic/Astral scaling, and grants +25% Crit Damage on Astral arts.',
    weaponGearPairing:
      '1-Handed Wand + High-RES/Ward Off-Hand or 2-Handed Staff (pure MAG isolation) paired with Crit Chance & Resistance gear.',
    siblingContrast:
      'Versus Master Ansei: Astral Sword-Dancer trades the 6-blade cap for Wand/Staff MAG scaling, thicker RES Wards, and +25% Crit DMG on every Astral finisher.',
    sacrificeRule:
      'Lower physical ATK scaling than Master Ansei—prioritize pure MAG/Astral forms over physical hilt/cut skills.',
    loadoutBlueprint:
      'Layer Astral Form, Astral Reign, and Astral Aegis (RES Ward) with Star Haven Cleanse, then cycle Sword Requiem, Soul Slash, Galaxy Cut, and Star Collapse.',
    flexSwapAdvice:
      'Swap Star Execute for Grand Parry if you need an extra Cleanse + Counter slot against Curse-heavy raids.',
  },
  blood_mage_crimson_lord: {
    ascensionId: 'blood_mage_crimson_lord',
    archetype: 'blood_mage',
    signatureMechanic:
      '45k base Blood-Ward mitigates hits into Bleed, absorbs Bleed ticks & overheals amplified by Resistance (RES) to over-extend Ward, and detonates at 100% Charge for 100k × Bleed Turns + 2T Stun.',
    weaponGearPairing:
      '1-Handed Wand + High-Ward/RES Off-Hand or Staff paired with Max HP, Ward, and Resistance gear to supercharge Blood-Ward absorption.',
    siblingContrast:
      'Versus Reaver Mage: Crimson Lord plays a towering Ward fortress that harvests Bleed into catastrophic 100k×Turns detonations, while Reaver drops Ward/Summons for True Blood burst.',
    sacrificeRule:
      'Detonating Blood-Ward resets Ward/Charge to 0 and applies 1T Self-Stun (while stunning the boss for 2T, ignoring stun immunity)—immediately re-raise Ward afterward!',
    loadoutBlueprint:
      'Anchor with Crimson Citadel, Voivode Ward-Burst, Sanguine Aegis, and Nosferatu Coven to feed Bleed ticks continuously into Blood-Ward Charge.',
    flexSwapAdvice:
      'Keep Crimson Citadel & Sanguine Aegis locked; flex Blood Moon Eclipse or Vein-Shatter Ward for extra Curse or Cleanse coverage.',
  },
  blood_mage_reaver: {
    ascensionId: 'blood_mage_reaver',
    archetype: 'blood_mage',
    signatureMechanic:
      'Siphons enemy Bleed ticks & attacks to fill the Reave Gauge to 100%, unleashing +180% True Blood bursts and activating a 1-turn 1 HP Immunity Shield (negating lethal hits & all debuffs).',
    weaponGearPairing:
      'High-MAG 1-Handed Wand + Off-Hand or Staff stacked with Max HP, MAG, and Lifesteal/Heal potency (skip Ward stats—Ward is disabled!).',
    siblingContrast:
      'Versus Crimson Lord: Reaver Mage forbids all Blood Summons and disables Ward entirely in exchange for massive True Damage Reave executions and 1 HP Immunity clutch turns.',
    sacrificeRule:
      'All Blood Summons are forbidden and Ward is permanently disabled—this preset has zero summons and zero Ward-only casts.',
    loadoutBlueprint:
      'Stack Bleed every turn (Carpathian Tide, Exsanguinate, Hemorrhage Lance), drain HP back via Vampiric Exsanguination & Siphon Hemorrhage, and time 100% Reave on boss lethal turns.',
    flexSwapAdvice:
      'Swap Blood Eclipse Hex or Crimson Lancet for Vein-Shatter Ward only if you strictly need an emergency debuff Cleanse.',
  },
};
