import { ElementType, SkillDefinition, StatusEffectId } from '../data/classData';
import { HeroBuildState } from '../types/game';

export type VfxSkillVariant =
  // Martial / Weapon / Class Skill Variations
  | 'heavy_cleave'
  | 'multi_flurry'
  | 'arrow_volley'
  | 'chi_palm'
  | 'spirit_blade'
  | 'shadow_strike'
  | 'pack_command'
  // Spell & Magic Variations
  | 'projectile_bolt'
  | 'beam_ray'
  | 'sky_bombard'
  | 'nova_eruption'
  | 'siphon_drain'
  | 'hex_malediction'
  | 'sanctuary_heal'
  | 'bastion_ward'
  | 'aura_buff'
  | 'summon_pact'
  | 'convergence_ult';

export interface SkillVfxProfile {
  variant: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount: number;
  skillKind: 'skill' | 'spell';
}

export interface HeroWeaponVfxContext {
  archetype?: HeroBuildState['archetype'];
  ascensionId?: string | null;
  hasBowEquipped?: boolean;
  hasCrossbowEquipped?: boolean;
  monkIsUnarmed?: boolean;
  monkHasQuarterstaff?: boolean;
  isSwordDancer?: boolean;
}

const BEAM_PATTERN =
  /\b(beam|ray|lance|laser|torrent|jet|pierce|spear|arrow|bolt)\b/i;
const SKY_PATTERN =
  /\b(meteor|comet|judgment|verdict|starfall|sky|thunder|lightning|descent|heaven|celestial|apocalypse|star)\b/i;
const NOVA_PATTERN =
  /\b(eruption|vortex|deluge|tempest|singularity|caldera|cataclysm|maelstrom|crucible|tsunami|supernova|quake|earthquake|tremor|storm|nova|shockwave|tidal|surge|wave|flood|crater|inferno|blizzard)\b/i;
const ARROW_PATTERN =
  /\b(arrow|bolt|volley|snipe|barrage|shot|bow|crossbow|quiver|rain|dart)\b/i;
const HEAVY_PATTERN =
  /\b(cleave|slam|crush|execut|guillotine|smash|rend|sunder|shatter|break|halberd|colossus|mortal|overhead|reave|maul|hammer|bash|crash)\b/i;
const SHADOW_PATTERN =
  /\b(shadow|ambush|backstab|assassinate|phantasm|eclipse|night|void|mirage|stealth|cloak|blink|lunge|shade|dread|ghost|wraith)\b/i;
const DRAIN_PATTERN =
  /\b(drain|siphon|leech|feast|crimson|reap|blood|vampir|vital|life)\b/i;
const HEX_PATTERN =
  /\b(hex|curse|miasma|doom|plague|wither|blight|bane|decay|omen|banshee)\b/i;
const SPIRIT_BLADE_PATTERN =
  /\b(blade|sword|slash|edge|dance|riposte|orbit|waltz|mirror|corona|parry)\b/i;

export function classifySkillVfx(
  skill: SkillDefinition,
  ctx?: HeroWeaponVfxContext
): SkillVfxProfile {
  const inferredKind: 'skill' | 'spell' =
    skill.skillKind ??
    (skill.element === 'fire' ||
    skill.element === 'water' ||
    skill.element === 'storm' ||
    skill.element === 'wind' ||
    skill.element === 'blood' ||
    skill.element === 'curse' ||
    skill.element === 'astral'
      ? 'spell'
      : 'skill');

  const hitCount = Math.max(1, skill.hitCount ?? 1);
  const label = `${skill.id} ${skill.name} ${skill.description ?? ''}`;
  const isRangedWeapon = Boolean(ctx?.hasBowEquipped || ctx?.hasCrossbowEquipped);
  const hasSecondary = Boolean(skill.secondaryElement && skill.secondaryElement !== skill.element);

  // 1. Summons & Pact Sacrifices
  if (skill.summon || skill.pactSacrifice) {
    return {
      variant: 'summon_pact',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 2. Non-damaging utility skills (Heals, Wards, Buffs, Hexes)
  if (skill.powerMultiplier <= 0) {
    if (skill.statModifiers?.some((m) => m.direction === 'down') || skill.element === 'curse' || skill.appliesStatus === 'cursed') {
      return {
        variant: 'hex_malediction',
        secondaryElement: skill.secondaryElement,
        hitCount,
        skillKind: inferredKind,
      };
    }
    if (
      skill.wardGainPct ||
      skill.wardDamageAbsorbPct ||
      skill.channeledWardTurns ||
      skill.selfBuff === 'ironwall' ||
      skill.selfBuff === 'eclipse_ward'
    ) {
      return {
        variant: 'bastion_ward',
        secondaryElement: skill.secondaryElement,
        hitCount,
        skillKind: inferredKind,
      };
    }
    if (skill.healPct && skill.healPct > 0 && !skill.selfBuff) {
      return {
        variant: 'sanctuary_heal',
        secondaryElement: skill.secondaryElement,
        hitCount,
        skillKind: inferredKind,
      };
    }
    return {
      variant: 'aura_buff',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 3. Pack Command / Companion Frenzy
  if (skill.packCommand) {
    return {
      variant: 'pack_command',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 4. Dual-element Cohesive Hybrid Spells (any spell blending 2 distinct elements launches a unified hybrid wave/orb)
  if (inferredKind === 'spell' && hasSecondary) {
    return {
      variant: 'convergence_ult',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 5. Blood / Soul Siphon & Lifesteal Drains
  if (
    (skill.lifestealPct && skill.lifestealPct > 0) ||
    (skill.element === 'blood' && DRAIN_PATTERN.test(label)) ||
    /\b(siphon|drain|leech|nosferatu)\b/i.test(label)
  ) {
    return {
      variant: 'siphon_drain',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 6. Sword Dancer / Spirit Blades / Shehai
  if (
    skill.skillTag === 'sword_form' ||
    skill.skillTag === 'shehai' ||
    skill.spiritBladeGain ||
    skill.consumesSpiritBlades ||
    skill.detonatesWardsAndBlades ||
    skill.grantSpiritBladeBuff ||
    (ctx?.isSwordDancer && inferredKind === 'skill' && SPIRIT_BLADE_PATTERN.test(label))
  ) {
    return {
      variant: 'spirit_blade',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 7. Monk Chi / Unarmed / Quarterstaff / Flow skills
  if (
    skill.skillTag === 'chi' ||
    skill.skillTag === 'unarmed' ||
    skill.skillTag === 'quarterstaff' ||
    skill.flowGain ||
    skill.consumesFlow ||
    (skill.archetype === 'monk' && inferredKind === 'skill')
  ) {
    if (hitCount >= 3) {
      return {
        variant: 'multi_flurry',
        secondaryElement: skill.secondaryElement,
        hitCount,
        skillKind: inferredKind,
      };
    }
    return {
      variant: 'chi_palm',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 8. Bow / Crossbow / Arrow / Bolt Volley Skills
  if (
    (inferredKind === 'skill' && isRangedWeapon) ||
    (inferredKind === 'skill' && ARROW_PATTERN.test(skill.name))
  ) {
    return {
      variant: 'arrow_volley',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 9. Shadowmancer / Rogue / Shadow-Weaver Melee Strikes & Combo Finishers
  if (
    skill.comboBuilder ||
    skill.comboFinisher ||
    skill.selfBuff === 'shadow_evade' ||
    (inferredKind === 'skill' &&
      hitCount === 1 &&
      !HEAVY_PATTERN.test(skill.name) &&
      (skill.archetype === 'shadowmancer' ||
        skill.id.startsWith('shadow_weave_') ||
        SHADOW_PATTERN.test(skill.name)))
  ) {
    return {
      variant: 'shadow_strike',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 10. Curse & Hex Maledictions
  if (
    skill.element === 'curse' ||
    (inferredKind === 'spell' && (skill.appliesStatus === 'cursed' || HEX_PATTERN.test(skill.name)))
  ) {
    return {
      variant: 'hex_malediction',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 11. Sky Bombardments (Comets, Meteors, Thunderbolts, Judgement)
  if (SKY_PATTERN.test(skill.name) || (skill.element === 'astral' && skill.powerMultiplier >= 2.0)) {
    return {
      variant: 'sky_bombard',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 12. Beams, Rays & Piercing Lances
  if (
    BEAM_PATTERN.test(skill.name) ||
    (inferredKind === 'spell' && skill.element === 'water') ||
    (skill.bypassesParryAndShields && inferredKind === 'spell')
  ) {
    return {
      variant: 'beam_ray',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 13. Ground Novas, Eruptions & Storms
  if (
    NOVA_PATTERN.test(skill.name) ||
    (inferredKind === 'spell' && (skill.powerMultiplier >= 1.95 || skill.element === 'earth'))
  ) {
    return {
      variant: 'nova_eruption',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 14. Multi-hit Martial Flurries & Multi-Bolt Barrages
  if (hitCount >= 2) {
    return {
      variant: 'multi_flurry',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 15. Heavy Martial Strikes, Executes & Armor-Breakers
  if (
    inferredKind === 'skill' &&
    (skill.executeBelowHpPct ||
      skill.shredDefPct ||
      skill.armorBreakPct ||
      skill.powerMultiplier >= 1.7 ||
      HEAVY_PATTERN.test(skill.name) ||
      skill.archetype === 'warrior')
  ) {
    return {
      variant: 'heavy_cleave',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  // 16. Martial vs Spell Defaults
  if (inferredKind === 'skill') {
    return {
      variant: skill.archetype === 'rogue' ? 'shadow_strike' : 'heavy_cleave',
      secondaryElement: skill.secondaryElement,
      hitCount,
      skillKind: inferredKind,
    };
  }

  return {
    variant: hasSecondary ? 'convergence_ult' : 'projectile_bolt',
    secondaryElement: skill.secondaryElement,
    hitCount,
    skillKind: inferredKind,
  };
}

export function classifyBasicAttackVfx(opts: {
  archetype: HeroBuildState['archetype'];
  ascensionId?: string | null;
  element: ElementType;
  hasBowEquipped?: boolean;
  hasCrossbowEquipped?: boolean;
  quiverFollowUp?: boolean;
  monkIsUnarmed?: boolean;
  monkHasQuarterstaff?: boolean;
  isSwordDancer?: boolean;
  isReaverFull?: boolean;
}): SkillVfxProfile {
  if (opts.isReaverFull) {
    return { variant: 'heavy_cleave', hitCount: 1, skillKind: 'skill' };
  }
  if (opts.hasBowEquipped || opts.hasCrossbowEquipped) {
    return {
      variant: 'arrow_volley',
      hitCount: opts.quiverFollowUp ? 2 : 1,
      skillKind: 'skill',
    };
  }
  if (opts.isSwordDancer || opts.archetype === 'sword_dancer') {
    return { variant: 'spirit_blade', hitCount: 1, skillKind: 'skill' };
  }
  if (opts.archetype === 'monk') {
    return {
      variant: opts.ascensionId === 'monk_astral' ? 'beam_ray' : 'chi_palm',
      hitCount: opts.monkIsUnarmed ? 2 : 1,
      skillKind: opts.ascensionId === 'monk_astral' ? 'spell' : 'skill',
    };
  }
  if (opts.archetype === 'blood_mage') {
    return { variant: 'siphon_drain', hitCount: 1, skillKind: 'spell' };
  }
  if (opts.archetype === 'mage') {
    if (opts.ascensionId === 'mage_shadow_weaver') {
      return { variant: 'shadow_strike', hitCount: 1, skillKind: 'skill' };
    }
    return { variant: 'projectile_bolt', hitCount: 1, skillKind: 'spell' };
  }
  if (opts.archetype === 'shadowmancer') {
    return { variant: 'shadow_strike', hitCount: 1, skillKind: 'skill' };
  }
  if (opts.archetype === 'warden') {
    return { variant: 'pack_command', hitCount: 1, skillKind: 'skill' };
  }
  if (opts.archetype === 'rogue') {
    return { variant: 'multi_flurry', hitCount: 2, skillKind: 'skill' };
  }
  if (opts.archetype === 'skald') {
    return { variant: 'heavy_cleave', hitCount: 1, skillKind: 'skill' };
  }
  return { variant: 'heavy_cleave', hitCount: 1, skillKind: 'skill' };
}

export function classifyEnemySkillVfx(
  enemySkill: {
    id?: string;
    name: string;
    element: ElementType;
    appliesStatus?: StatusEffectId;
  },
  isBoss = false,
  isSpecial = false
): SkillVfxProfile {
  const el = isSpecial ? enemySkill.element : 'physical';
  const label = `${enemySkill.id ?? ''} ${enemySkill.name}`;
  const isMagic =
    el === 'fire' ||
    el === 'water' ||
    el === 'storm' ||
    el === 'wind' ||
    el === 'blood' ||
    el === 'curse' ||
    el === 'astral';

  if (!isSpecial) {
    return { variant: 'heavy_cleave', hitCount: 1, skillKind: 'skill' };
  }
  if (ARROW_PATTERN.test(label)) {
    return { variant: 'arrow_volley', hitCount: isBoss ? 3 : 2, skillKind: 'skill' };
  }
  if (DRAIN_PATTERN.test(label) || el === 'blood') {
    return { variant: 'siphon_drain', hitCount: 1, skillKind: isMagic ? 'spell' : 'skill' };
  }
  if (el === 'curse' || HEX_PATTERN.test(label) || enemySkill.appliesStatus === 'cursed') {
    return { variant: 'hex_malediction', hitCount: 1, skillKind: 'spell' };
  }
  if (SKY_PATTERN.test(label)) {
    return { variant: 'sky_bombard', hitCount: isBoss ? 2 : 1, skillKind: 'spell' };
  }
  if (BEAM_PATTERN.test(label) || el === 'water') {
    return { variant: 'beam_ray', hitCount: 1, skillKind: 'spell' };
  }
  if (NOVA_PATTERN.test(label) || el === 'earth') {
    return { variant: 'nova_eruption', hitCount: 1, skillKind: 'spell' };
  }
  if (/\b(flurry|barrage|multi|swarm|twin|eight|nine)\b/i.test(label)) {
    return { variant: 'multi_flurry', hitCount: 3, skillKind: isMagic ? 'spell' : 'skill' };
  }
  if (/\b(howl|claw|fang|pack|roar|stampede|charge)\b/i.test(label)) {
    return { variant: 'pack_command', hitCount: 1, skillKind: 'skill' };
  }
  if (isBoss && isMagic) {
    return { variant: 'convergence_ult', hitCount: 1, skillKind: 'spell' };
  }
  return {
    variant: isMagic ? 'projectile_bolt' : 'heavy_cleave',
    hitCount: 1,
    skillKind: isMagic ? 'spell' : 'skill',
  };
}
