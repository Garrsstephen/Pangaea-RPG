// Unified Player <-> Enemy Skill Travel & Deterministic Combat Reaction Engine.
// Centralizes elemental/status reactions across all 9 elements, all 10 statuses,
// all 5 travel archetypes (projectile, melee_cleave, dash_lunge, ground_aoe, ward_nova),
// and Midwinter Snowman / Yule Goliath mechanics with strict stage ordering and
// same-tick conflict/loop prevention.

import type { ElementType, StatusEffectId } from '../data/classData';
import {
  resolveVfxElementFamily,
  type VfxElementFamily,
  type VfxSpriteArchetype,
} from './sprites/elementalVfxAtlas';

export type SkillTravelArchetype =
  | 'projectile'
  | 'melee_cleave'
  | 'dash_lunge'
  | 'ground_aoe'
  | 'ward_nova';

export type CasterFaction = 'player' | 'enemy';

export type CombatReactionTag =
  | 'oil_detonation'
  | 'drenched_storm_chain'
  | 'glacial_crust'
  | 'burn_extinguished'
  | 'fire_dampened'
  | 'bastion_shatter'
  | 'core_melt';

export interface UnifiedSkillCastInput {
  casterFaction: CasterFaction;
  skillId?: string;
  skillName: string;
  element: ElementType;
  archetype?: SkillTravelArchetype;
  vfxVariant?: 'ward' | 'nova';
  appliesStatus?: StatusEffectId;
  isFireOrEmber?: boolean;
  isSelfBuff?: boolean;
  isSnowmanHit?: boolean;
}

export interface UnifiedSkillHitContext {
  casterFaction: CasterFaction;
  targetFaction: CasterFaction;
  targetEnemyId?: string;
  skillName: string;
  element: ElementType;
  /** Optional secondary element for dual-element / omni skills */
  secondaryElement?: ElementType;
  baseDamage: number;
  attackerStatuses: readonly StatusEffectId[];
  targetStatuses: readonly StatusEffectId[];
  appliesStatus?: StatusEffectId;
  /** Optional additional candidate statuses from passives/secondary effects */
  extraCandidateStatuses?: readonly StatusEffectId[];
  /** Explicit status immunities on the target (Stage 1 filter) */
  targetStatusImmunities?: readonly StatusEffectId[];
  /** True if cast by Fire element, Burn, or Fire/Ember weapon like Yule-Ember Battleaxe */
  hasFireOrEmberTag?: boolean;
  /** True if cast by Frost/Ice skill (distinguishes Ice chill from Water drench) */
  hasFrostOrIceTag?: boolean;
  /** True when Yule Goliath has Rime-Plate Bastion active */
  targetHasRimePlateBastion?: boolean;
  /** True when Yule Goliath is in its collapsed boulder-pile state with exposed coal core */
  targetCoreCollapsed?: boolean;
  /** True if skill is a defensive self-ward / heal rather than an offensive hit */
  isSelfBuff?: boolean;
  /**
   * When true, skips the generic status-vs-element damage multipliers that were
   * already folded into baseDamage by legacy computeStatusElementDamageModifier
   * so combos NEVER double-stack on a single hit.
   */
  legacyStatusElementModApplied?: boolean;
}

export interface UnifiedSkillHitResult {
  valid: boolean;
  finalDamage: number;
  vfxElement: VfxElementFamily;
  travelArchetype: SkillTravelArchetype;
  notes: string[];
  /** Statuses approved to be applied/refreshed after Stage 1–3 filtering */
  appliedStatuses: StatusEffectId[];
  /** Extra duration turns granted to specific statuses (e.g., Glacial Crust extends Slow) */
  statusDurationBonusTurns: Partial<Record<StatusEffectId, number>>;
  /** Target statuses cleansed/consumed during this hit */
  consumedTargetStatuses: StatusEffectId[];
  /** Statuses explicitly blocked from applying on this tick (prevents extinguish+re-ignite loops) */
  blockedStatusApplications: StatusEffectId[];
  /** Deduplicated reaction combo IDs resolved on this hit */
  resolvedCombos: string[];
  /** Highest-priority reaction tag for logic-driven procedural VFX */
  primaryReactionTag?: CombatReactionTag;
  bastionShattered: boolean;
  bastionReduced: boolean;
  coreMelted: boolean;
  knockbackResisted: boolean;
  ccResisted: boolean;
  oilDetonated: boolean;
  drenchedStormAmped: boolean;
  /** Secondary chain/arc lightning damage generated when Storm strikes a Drenched target */
  drenchedStormArcDamage: number;
  glacialCrustTriggered: boolean;
  burnExtinguished: boolean;
  fireDampenedByDrenched: boolean;
  frostResisted: boolean;
  fireWeaknessTriggered: boolean;
  stunInterruptedTelegraph: boolean;
}

export function isSnowmanEnemyId(enemyId?: string | null): boolean {
  return enemyId === 'yule_goliath' || enemyId === 'rime_bruiser';
}

export function isFireOrEmberAttack(opts: {
  element?: ElementType | string | null;
  secondaryElement?: ElementType | string | null;
  skillName?: string | null;
  weaponTemplateId?: string | null;
  appliesStatus?: StatusEffectId | null;
}): boolean {
  if (opts.element === 'fire' || opts.secondaryElement === 'fire') return true;
  if (opts.appliesStatus === 'burning') return true;
  if (opts.weaponTemplateId === 'yule_ember_battleaxe') return true;
  const n = (opts.skillName ?? '').toLowerCase();
  return (
    n.includes('fire') ||
    n.includes('ember') ||
    n.includes('flame') ||
    n.includes('burn') ||
    n.includes('inferno') ||
    n.includes('scorch') ||
    n.includes('solar') ||
    n.includes('pyre') ||
    n.includes('magma') ||
    n.includes('hearth')
  );
}

export function isFrostOrIceAttack(opts: {
  element?: ElementType | string | null;
  secondaryElement?: ElementType | string | null;
  skillName?: string | null;
  vfxElement?: VfxElementFamily;
}): boolean {
  if (opts.vfxElement === 'ice') return true;
  const n = (opts.skillName ?? '').toLowerCase();
  return (
    n.includes('frost') ||
    n.includes('ice') ||
    n.includes('glacial') ||
    n.includes('rime') ||
    n.includes('permafrost') ||
    n.includes('blizzard') ||
    n.includes('avalanche') ||
    n.includes('chill') ||
    n.includes('freeze') ||
    n.includes('snow') ||
    n.includes('yule') ||
    n.includes('hail') ||
    n.includes('cryo')
  );
}

/**
 * Strict faction filtering:
 * - Offensive player casts hit only enemies
 * - Offensive enemy casts hit only players/allies
 * - Self-buffs / wards target the caster's own faction
 */
export function isTargetValidForFaction(
  casterFaction: CasterFaction,
  targetFaction: CasterFaction,
  isSelfBuff = false
): boolean {
  return isSelfBuff ? casterFaction === targetFaction : casterFaction !== targetFaction;
}

/**
 * Maps any player or enemy skill into one of the 5 canonical travel archetypes.
 */
export function resolveSkillTravelArchetype(opts: {
  skillId?: string;
  skillName?: string;
  kind?: string;
  isBuffOrWard?: boolean;
  explicitArchetype?: SkillTravelArchetype;
}): SkillTravelArchetype {
  if (opts.explicitArchetype) return opts.explicitArchetype;
  const id = (opts.skillId ?? '').toLowerCase();
  const name = (opts.skillName ?? '').toLowerCase();
  const kind = (opts.kind ?? '').toLowerCase();

  // Explicit Snowman skills
  if (id === 'glacial_haymaker' || name.includes('glacial haymaker')) return 'melee_cleave';
  if (id === 'packed_boulder_toss' || name.includes('boulder toss')) return 'projectile';
  if (id === 'avalanche_charge' || name.includes('avalanche charge')) return 'dash_lunge';
  if (id === 'permafrost_slam' || name.includes('permafrost slam')) return 'ground_aoe';
  if (
    id === 'rime_plate_bastion' ||
    name.includes('rime-plate bastion') ||
    id === 'shatter_reform_nova' ||
    name.includes('core nova')
  ) {
    return 'ward_nova';
  }

  if (
    opts.isBuffOrWard ||
    kind === 'defend' ||
    kind === 'buff' ||
    name.includes('ward') ||
    name.includes('bastion') ||
    name.includes('aegis') ||
    name.includes('shield') ||
    name.includes('barrier') ||
    name.includes('nova') ||
    name.includes('aura') ||
    name.includes('heal') ||
    name.includes('blessing')
  ) {
    return 'ward_nova';
  }

  if (
    name.includes('charge') ||
    name.includes('lunge') ||
    name.includes('dash') ||
    name.includes('rush') ||
    name.includes('blink') ||
    name.includes('shadow-step') ||
    name.includes('leap') ||
    name.includes('ambush') ||
    name.includes('pounce') ||
    name.includes('assault') ||
    name.includes('blitz')
  ) {
    return 'dash_lunge';
  }

  if (
    name.includes('slam') ||
    name.includes('quake') ||
    name.includes('eruption') ||
    name.includes('meteor') ||
    name.includes('tempest') ||
    name.includes('blizzard') ||
    name.includes('pillar') ||
    name.includes('spire') ||
    name.includes('stomp') ||
    name.includes('tremor') ||
    name.includes('maelstrom') ||
    name.includes('rain') ||
    name.includes('vortex') ||
    name.includes('geyser') ||
    name.includes('shatter') ||
    name.includes('pit') ||
    name.includes('crater')
  ) {
    return 'ground_aoe';
  }

  if (
    name.includes('cleave') ||
    name.includes('slash') ||
    name.includes('strike') ||
    name.includes('haymaker') ||
    name.includes('sweep') ||
    name.includes('rend') ||
    name.includes('sever') ||
    name.includes('scythe') ||
    name.includes('fang') ||
    name.includes('claw') ||
    name.includes('blade') ||
    name.includes('hammer') ||
    name.includes('axe') ||
    name.includes('reap') ||
    name.includes('cut') ||
    name.includes('flurry') ||
    name.includes('punch') ||
    name.includes('kick') ||
    name.includes('bite') ||
    name.includes('crush')
  ) {
    return 'melee_cleave';
  }

  return kind === 'skill' ? 'melee_cleave' : 'projectile';
}

export function archetypeToVfxSpriteKey(
  archetype: SkillTravelArchetype,
  variant?: 'ward' | 'nova'
): VfxSpriteArchetype {
  if (archetype === 'ward_nova') {
    return variant === 'nova' ? 'nova' : 'ward';
  }
  return archetype;
}

/**
 * Centralized 4-stage deterministic combat reaction resolver for both
 * Player -> Enemy and Enemy -> Player attacks.
 *
 * Stage 1: Faction & Resistance / Immunity / Heavy Construct Check
 * Stage 2: Deduplicated Elemental & Status Reaction Combo Check
 * Stage 3: Conflict-Safe Status Application / Refresh / Cleanse
 * Stage 4: Encounter State Hooks (Rime-Plate Bastion & Coal-Core Collapse)
 */
export function resolveCombatReaction(ctx: UnifiedSkillHitContext): UnifiedSkillHitResult {
  const travelArchetype = resolveSkillTravelArchetype({
    skillName: ctx.skillName,
    isBuffOrWard: ctx.isSelfBuff,
  });
  const vfxElement = resolveVfxElementFamily(ctx.element, ctx.skillName);

  if (!isTargetValidForFaction(ctx.casterFaction, ctx.targetFaction, Boolean(ctx.isSelfBuff))) {
    return {
      valid: false,
      finalDamage: 0,
      vfxElement,
      travelArchetype,
      notes: [],
      appliedStatuses: [],
      statusDurationBonusTurns: {},
      consumedTargetStatuses: [],
      blockedStatusApplications: [],
      resolvedCombos: [],
      bastionShattered: false,
      bastionReduced: false,
      coreMelted: false,
      knockbackResisted: false,
      ccResisted: false,
      oilDetonated: false,
      drenchedStormAmped: false,
      drenchedStormArcDamage: 0,
      glacialCrustTriggered: false,
      burnExtinguished: false,
      fireDampenedByDrenched: false,
      frostResisted: false,
      fireWeaknessTriggered: false,
      stunInterruptedTelegraph: false,
    };
  }

  let dmg = Math.max(0, ctx.baseDamage);
  const notes: string[] = [];
  const candidateStatuses: StatusEffectId[] = [];
  const statusDurationBonusTurns: Partial<Record<StatusEffectId, number>> = {};
  const consumedSet = new Set<StatusEffectId>();
  const blockedSet = new Set<StatusEffectId>();
  const resolvedCombos = new Set<string>();
  const immunities = new Set<StatusEffectId>(ctx.targetStatusImmunities ?? []);

  const addCandidateStatus = (st?: StatusEffectId) => {
    if (st && !candidateStatuses.includes(st)) {
      candidateStatuses.push(st);
    }
  };
  addCandidateStatus(ctx.appliesStatus);
  if (ctx.extraCandidateStatuses) {
    for (const extra of ctx.extraCandidateStatuses) addCandidateStatus(extra);
  }

  const elements: ElementType[] = ctx.secondaryElement
    ? [ctx.element, ctx.secondaryElement]
    : [ctx.element];

  const isFire =
    Boolean(ctx.hasFireOrEmberTag) ||
    isFireOrEmberAttack({
      element: ctx.element,
      secondaryElement: ctx.secondaryElement,
      skillName: ctx.skillName,
      appliesStatus: ctx.appliesStatus,
    });

  const isFrost =
    Boolean(ctx.hasFrostOrIceTag) ||
    isFrostOrIceAttack({
      element: ctx.element,
      secondaryElement: ctx.secondaryElement,
      skillName: ctx.skillName,
      vfxElement,
    });

  const isWaterDrench =
    !isFrost && (elements.includes('water') || candidateStatuses.includes('drenched'));

  const isStorm = elements.includes('storm');
  const isPhysical = elements.includes('physical');
  const isNonPhysical = elements.some((el) => el !== 'physical');
  const isSnowman = isSnowmanEnemyId(ctx.targetEnemyId);

  const targetHas = (id: StatusEffectId) =>
    ctx.targetStatuses.includes(id) && !consumedSet.has(id);

  // =========================================================================
  // STAGE 1: RESISTANCE / IMMUNITY / HEAVY CONSTRUCT CHECK
  // =========================================================================
  let frostResisted = false;
  let fireWeaknessTriggered = false;
  const knockbackResisted = isSnowman;
  let ccResisted = false;

  for (const imm of immunities) {
    blockedSet.add(imm);
  }

  if (isSnowman) {
    if (isFire) {
      dmg = Math.round(dmg * 1.45);
      fireWeaknessTriggered = true;
      resolvedCombos.add('snowman_fire_weakness');
      notes.push('Glacial Melt (+45% Fire Weakness!)');
    } else if (isFrost || elements.includes('water')) {
      dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg * 0.65));
      frostResisted = true;
      ccResisted = true;
      // Snowman constructs naturally resist Frost/Chill slow application
      if (isFrost) {
        blockedSet.add('slowed');
      }
      resolvedCombos.add('snowman_frost_resist');
      notes.push('Frost & Chill Resistant (-35%)');
    }
  }

  // =========================================================================
  // STAGE 2: DEDUPLICATED ELEMENTAL & STATUS REACTION COMBO CHECK
  // =========================================================================
  let primaryReactionTag: CombatReactionTag | undefined;
  let burnExtinguished = false;
  let fireDampenedByDrenched = false;
  let oilDetonated = false;
  let drenchedStormAmped = false;
  let drenchedStormArcDamage = 0;
  let glacialCrustTriggered = false;
  const legacyModDone = Boolean(ctx.legacyStatusElementModApplied);

  // 2A. Attacker Maimed reduces outgoing physical attack power (-15%)
  if (ctx.attackerStatuses.includes('maimed') && isPhysical && !resolvedCombos.has('attacker_maimed_penalty')) {
    resolvedCombos.add('attacker_maimed_penalty');
    dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg * 0.85));
    notes.push('Maimed (-15% Physical ATK)');
  }

  // 2B. Target Maimed reduces armor/poise (+15% physical damage taken)
  if (targetHas('maimed') && isPhysical && !resolvedCombos.has('target_maimed_break')) {
    resolvedCombos.add('target_maimed_break');
    if (!legacyModDone) {
      dmg = Math.round(dmg * 1.15);
    }
    notes.push('Maimed Armor Break (+15% Phys)');
  }

  // 2C. Target Cursed lowers elemental/magic resistance (+18% elemental damage taken)
  if (targetHas('cursed') && isNonPhysical && !resolvedCombos.has('target_cursed_vuln')) {
    resolvedCombos.add('target_cursed_vuln');
    if (!legacyModDone) {
      dmg = Math.round(dmg * 1.18);
    }
    notes.push('Cursed Vulnerability (+18% Elem)');
  }

  // 2D. Water / Drenched vs Burning -> Extinguish Burn & block same-tick re-ignition
  if (
    (isWaterDrench || candidateStatuses.includes('drenched')) &&
    targetHas('burning') &&
    !resolvedCombos.has('water_extinguish_burn')
  ) {
    resolvedCombos.add('water_extinguish_burn');
    consumedSet.add('burning');
    blockedSet.add('burning'); // Prevent same-tick extinguish + re-ignite loop!
    burnExtinguished = true;
    primaryReactionTag = 'burn_extinguished';
    notes.push('Drenched Extinguished Burn');
  }

  // 2E. Fire / Ember vs Drenched -> Dampens Fire (-25%) & suppresses initial Burn on this tick
  if (isFire && targetHas('drenched') && !resolvedCombos.has('fire_vs_drenched')) {
    resolvedCombos.add('fire_vs_drenched');
    if (!legacyModDone) {
      dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg * 0.75));
    }
    blockedSet.add('burning'); // Drenched suppresses initial burn application on the same tick
    fireDampenedByDrenched = true;
    if (!primaryReactionTag) primaryReactionTag = 'fire_dampened';
    notes.push('Drenched Dampens Fire (-25%, Burn Suppressed)');
  }

  // 2F. Fire / Ember vs Oiled -> Detonates Oil (+40% Fire dmg) & amplifies/applies Burn
  // (Respects blockedSet so an active Drenched extinguish/suppression cannot loop-ignite on the same tick)
  if (isFire && targetHas('oiled') && !resolvedCombos.has('fire_oiled_detonation')) {
    resolvedCombos.add('fire_oiled_detonation');
    if (!legacyModDone) {
      dmg = Math.round(dmg * 1.4);
    } else {
      // Legacy modifier only applied +25%; top up cleanly to the deterministic +40% detonation without double-stacking
      dmg = Math.round(dmg * (1.4 / 1.25));
    }
    oilDetonated = true;
    consumedSet.add('oiled');
    primaryReactionTag = 'oil_detonation';
    if (!blockedSet.has('burning')) {
      addCandidateStatus('burning');
      statusDurationBonusTurns.burning = (statusDurationBonusTurns.burning ?? 0) + 1;
      notes.push('Oil Detonation (+40% Fire & Amplified Burn!)');
    } else {
      notes.push('Oil Detonation (+40% Fire · Burn Suppressed by Drenched)');
    }
  }

  // 2G. Frost / Ice vs Drenched -> Glacial Crust (bonus chill damage + stronger Slow CC)
  // Does not conflict with explicit Burn extinguish because Frost/Ice is distinct from Burn.
  if (
    isFrost &&
    targetHas('drenched') &&
    !burnExtinguished &&
    !resolvedCombos.has('ice_drenched_glacial_crust')
  ) {
    resolvedCombos.add('ice_drenched_glacial_crust');
    glacialCrustTriggered = true;
    if (!frostResisted) {
      dmg = Math.round(dmg * 1.2);
      addCandidateStatus('slowed');
      statusDurationBonusTurns.slowed = (statusDurationBonusTurns.slowed ?? 0) + 1;
      primaryReactionTag = 'glacial_crust';
      notes.push('Glacial Crust (+20% Frost & Extended Slow!)');
    } else {
      notes.push('Glacial Crust Resisted by Construct');
    }
  }

  // 2H. Storm / Lightning vs Drenched -> Amplified Shock (+35%) + Chain/Arc bonus damage
  if (isStorm && targetHas('drenched') && !resolvedCombos.has('storm_drenched_conduct')) {
    resolvedCombos.add('storm_drenched_conduct');
    if (!legacyModDone) {
      dmg = Math.round(dmg * 1.35);
    } else {
      // Legacy modifier only applied +28%; top up cleanly to +35% without double-stacking
      dmg = Math.round(dmg * (1.35 / 1.28));
    }
    drenchedStormAmped = true;
    drenchedStormArcDamage = dmg > 0 ? Math.max(4, Math.round(dmg * 0.22)) : 0;
    primaryReactionTag = 'drenched_storm_chain';
    notes.push(`Drenched Conduct (+35% Storm · Arc +${drenchedStormArcDamage})`);
  }

  // =========================================================================
  // STAGE 3: CONFLICT-SAFE STATUS APPLICATION / REFRESH / CLEANSE
  // =========================================================================
  const appliedStatuses: StatusEffectId[] = [];
  for (const st of candidateStatuses) {
    if (blockedSet.has(st)) continue;
    if (consumedSet.has(st)) continue; // Never re-apply a status consumed/extinguished on this exact tick
    if (!appliedStatuses.includes(st)) {
      appliedStatuses.push(st);
    }
  }
  const stunInterruptedTelegraph = appliedStatuses.includes('stunned');

  // =========================================================================
  // STAGE 4: ENCOUNTER STATE HOOKS (RIME-PLATE BASTION & COAL-CORE MELT)
  // =========================================================================
  let bastionShattered = false;
  let bastionReduced = false;
  let coreMelted = false;

  if (isSnowman) {
    if (ctx.targetHasRimePlateBastion) {
      if (isFire) {
        bastionShattered = true;
        dmg = Math.round(dmg * 1.25);
        primaryReactionTag = 'bastion_shatter';
        resolvedCombos.add('bastion_fire_shatter');
        notes.push('Rime-Plate Bastion SHATTERED by Fire!');
      } else {
        bastionReduced = true;
        dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg * 0.6));
        resolvedCombos.add('bastion_damage_reduction');
        notes.push('Rime-Plate Bastion (-40% DMG, Knockback Immune)');
      }
    }

    const activeBurnAfterCleanse =
      (ctx.targetStatuses.includes('burning') && !consumedSet.has('burning')) ||
      appliedStatuses.includes('burning');

    if (ctx.targetCoreCollapsed && (isFire || activeBurnAfterCleanse)) {
      coreMelted = true;
      primaryReactionTag = 'core_melt';
      resolvedCombos.add('yule_core_melt');
      notes.push('Coal-Ember Core MELTED!');
    }
  }

  return {
    valid: true,
    finalDamage: Math.max(0, Math.round(dmg)),
    vfxElement,
    travelArchetype,
    notes,
    appliedStatuses,
    statusDurationBonusTurns,
    consumedTargetStatuses: Array.from(consumedSet),
    blockedStatusApplications: Array.from(blockedSet),
    resolvedCombos: Array.from(resolvedCombos),
    primaryReactionTag,
    bastionShattered,
    bastionReduced,
    coreMelted,
    knockbackResisted,
    ccResisted,
    oilDetonated,
    drenchedStormAmped,
    drenchedStormArcDamage,
    glacialCrustTriggered,
    burnExtinguished,
    fireDampenedByDrenched,
    frostResisted,
    fireWeaknessTriggered,
    stunInterruptedTelegraph,
  };
}

/**
 * Backwards-compatible alias for the centralized combat reaction resolver.
 */
export function applySkillHit(ctx: UnifiedSkillHitContext): UnifiedSkillHitResult {
  return resolveCombatReaction(ctx);
}

/**
 * Physical Bleed escalation when a bleeding target takes an offensive or movement action.
 * Returns extra physical hemorrhage damage (0 if target is not bleeding).
 */
export function computeBleedActionEscalationDamage(opts: {
  actorStatuses: readonly StatusEffectId[];
  actorMaxHp: number;
  bleedStacks?: number;
  isBoss?: boolean;
}): number {
  if (!opts.actorStatuses.includes('bleeding')) return 0;
  const stacks = Math.max(1, Math.min(4, opts.bleedStacks ?? 1));
  const pct = opts.isBoss ? 0.012 : 0.028;
  const scaled = Math.round(opts.actorMaxHp * pct * (1 + (stacks - 1) * 0.25));
  return Math.max(3, opts.isBoss ? Math.min(scaled, Math.round(opts.actorMaxHp * 0.035)) : scaled);
}

/**
 * Helper used by healing & regen logic so:
 * - Poison (`venom`) reduces healing received by 35%
 * - Cursed (`cursed`) suppresses healing/regeneration by 40% (and blocks minor passive regen when isPassiveRegen is true)
 */
export function applyStatusHealingPenalty(
  rawHeal: number,
  statuses: readonly StatusEffectId[],
  opts?: { isPassiveRegen?: boolean }
): number {
  if (rawHeal <= 0) return 0;
  if (opts?.isPassiveRegen && statuses.includes('cursed')) {
    // Cursed actively suppresses passive regeneration ticks
    return 0;
  }
  let mult = 1;
  if (statuses.includes('venom')) mult *= 0.65;
  if (statuses.includes('cursed')) mult *= 0.6;
  return Math.max(0, Math.round(rawHeal * mult));
}

/**
 * Pure helper to safely release a unit from Suspended stasis when its timer expires or is cleansed,
 * guaranteeing that vertical lift / knockback displacement states never remain stuck.
 */
export function resolveSuspendedReleaseState<T extends { id: StatusEffectId; turnsLeft: number }>(
  prevStatuses: readonly T[],
  nextStatuses: readonly T[]
): { wasSuspended: boolean; releasedFromSuspension: boolean; nextVerticalOffsetPx: number } {
  const wasSuspended = prevStatuses.some((s) => s.id === 'suspended');
  const stillSuspended = nextStatuses.some((s) => s.id === 'suspended' && s.turnsLeft > 0);
  return {
    wasSuspended,
    releasedFromSuspension: wasSuspended && !stillSuspended,
    nextVerticalOffsetPx: stillSuspended ? -14 : 0,
  };
}
