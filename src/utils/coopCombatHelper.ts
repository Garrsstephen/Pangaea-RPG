import {
  LINEAGE_PROFICIENCIES,
  SKILL_CATALOG,
  type SkillDefinition,
  getActiveResourceUnitLabel,
} from '../data/classData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { resolveSkillTaxonomy } from '../data/combatTaxonomy';
import {
  type ActiveStatusEffect,
  type EnemyTemplate,
  STATUS_EFFECT_CATALOG,
  type WeatherDefinition,
  applyWeatherElementMultiplier,
  checkSynergyReaction,
  computeLevelGapModifiers,
  computeModifiedCombatStats,
  decrementActiveStatuses,
  decrementTempStatModifiers,
  resolveEnemyElementMultiplier,
  upsertActiveStatus,
  upsertStatModifier,
} from '../data/combatData';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  getAdaptedSkillCost,
  getSkillHpCost,
  isBloodWardMageAscension,
} from '../data/lineageData';
import { computeHeroTotalStats, computeWeaponRuleBonuses } from '../data/lootData';
import { resolveSkillTargetingProfile } from './skillTargeting';
import { SHOP_SKILLS } from '../data/shopSkillsData';
import {
  getActiveSpecialisationSkills,
  getSpecCostReductionFraction,
} from '../data/specialisationData';
import type { CombatLogEntry, HeroBuildState } from '../types/game';
import type {
  CoopCombatFxEvent,
  CoopCombatPlayerAction,
  CoopCombatPopup,
  CoopCombatUnitSnapshot,
  CoopEnemyAggroState,
  CoopPlayerRole,
  SyncedPeerSummon,
} from '../types/multiplayer';
import { ELEMENT_VISUALS } from './elementVisuals';
import { SpriteManager } from './SpriteManager';
import { resolveSummonDamageSplit } from './summonCombatMath';

export function isCoopUnitAlive(
  unit: { hp: number; isDead?: boolean } | null | undefined
): boolean {
  return Boolean(unit && unit.hp > 0 && unit.isDead !== true);
}

export function selectAuthoritativeCoopEnemyTarget(params: {
  p1: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  p2: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  p3?: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  threatByRole: { p1: number; p2: number; p3?: number };
  preferVariance?: boolean;
}): CoopEnemyAggroState {
  const p1Alive = isCoopUnitAlive(params.p1);
  const p2Alive = isCoopUnitAlive(params.p2);
  const p3Alive = isCoopUnitAlive(params.p3);

  // Immediately exclude any dead player from threat & target evaluation
  const cleanThreat: { p1: number; p2: number; p3?: number } = {
    p1: p1Alive ? Math.max(0, Math.round(params.threatByRole.p1)) : 0,
    p2: p2Alive ? Math.max(0, Math.round(params.threatByRole.p2)) : 0,
    ...(params.p3 !== undefined || typeof params.threatByRole.p3 === 'number'
      ? { p3: p3Alive ? Math.max(0, Math.round(params.threatByRole.p3 ?? 0)) : 0 }
      : {}),
  };

  const living: Array<{ role: CoopPlayerRole; peerId: string; threat: number }> = [];
  if (p1Alive) {
    living.push({ role: 'p1', peerId: params.p1?.peerId ?? 'p1', threat: cleanThreat.p1 });
  }
  if (p2Alive) {
    living.push({ role: 'p2', peerId: params.p2?.peerId ?? 'p2', threat: cleanThreat.p2 });
  }
  if (p3Alive) {
    living.push({ role: 'p3', peerId: params.p3?.peerId ?? 'p3', threat: cleanThreat.p3 ?? 0 });
  }

  if (living.length === 0) {
    return {
      targetRole: 'idle',
      targetPeerId: null,
      threatByRole: { p1: 0, p2: 0, ...(cleanThreat.p3 !== undefined ? { p3: 0 } : {}) },
      leashed: true,
    };
  }
  if (living.length === 1) {
    return {
      targetRole: living[0].role,
      targetPeerId: living[0].peerId,
      threatByRole: cleanThreat,
      leashed: false,
    };
  }

  // Multiple living heroes: use threat weighting with a mild pull so highest-threat hero holds aggro
  let chosen = living[0];
  if (params.preferVariance === false) {
    for (const candidate of living) {
      if (candidate.threat > chosen.threat) {
        chosen = candidate;
      }
    }
  } else {
    const weights = living.map((c) => Math.max(12, c.threat));
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    // Guarantee every living hero has at least a small chance while preserving threat dominance
    const minShare = living.length >= 3 ? 0.12 : 0.18;
    const adjusted = weights.map((w) => Math.max(minShare, w / Math.max(1, totalWeight)));
    const adjTotal = adjusted.reduce((acc, w) => acc + w, 0);
    let roll = Math.random() * adjTotal;
    for (let i = 0; i < living.length; i += 1) {
      roll -= adjusted[i];
      if (roll <= 0) {
        chosen = living[i];
        break;
      }
    }
  }

  return {
    targetRole: chosen.role,
    targetPeerId: chosen.peerId,
    threatByRole: cleanThreat,
    leashed: false,
  };
}

export function purgeDeadPlayerFromAggroTable(params: {
  deadRole: CoopPlayerRole;
  p1: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  p2: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  p3?: { hp: number; isDead?: boolean; peerId?: string } | null | undefined;
  threatByRole: { p1: number; p2: number; p3?: number };
}): CoopEnemyAggroState {
  const purgedThreat: { p1: number; p2: number; p3?: number } = {
    p1: params.deadRole === 'p1' ? 0 : Math.max(0, params.threatByRole.p1),
    p2: params.deadRole === 'p2' ? 0 : Math.max(0, params.threatByRole.p2),
    ...(params.p3 !== undefined || typeof params.threatByRole.p3 === 'number'
      ? { p3: params.deadRole === 'p3' ? 0 : Math.max(0, params.threatByRole.p3 ?? 0) }
      : {}),
  };
  return selectAuthoritativeCoopEnemyTarget({
    p1: params.deadRole === 'p1' ? { ...(params.p1 ?? { hp: 0 }), hp: 0, isDead: true } : params.p1,
    p2: params.deadRole === 'p2' ? { ...(params.p2 ?? { hp: 0 }), hp: 0, isDead: true } : params.p2,
    p3:
      params.p3 === undefined
        ? undefined
        : params.deadRole === 'p3'
          ? { ...(params.p3 ?? { hp: 0 }), hp: 0, isDead: true }
          : params.p3,
    threatByRole: purgedThreat,
    preferVariance: false,
  });
}

export function computeCoopScaledEnemyHp(
  baseHp: number,
  isInfiniteHp: boolean,
  playerCount = 2
): number {
  if (isInfiniteHp) return baseHp;
  const mult = playerCount >= 3 ? 2.35 : 1.65;
  return Math.max(100, Math.round(baseHp * mult));
}

export function buildCoopUnitSnapshot(
  hero: HeroBuildState,
  overrides?: Partial<CoopCombatUnitSnapshot>,
  forgeEndgame?: LocalForgeEndgameSave
): CoopCombatUnitSnapshot {
  const totals = computeHeroTotalStats(hero, forgeEndgame);
  const ascensionId = getEffectiveAscensionId(hero);
  const isBloodMage = hero.archetype === 'blood_mage';
  const isWardForbidden = ascensionId === 'warrior_berserker';
  const lin = LINEAGE_PROFICIENCIES[hero.archetype];
  const baseWard = isWardForbidden
    ? 0
    : Math.max(
        25,
        Math.round(totals.maxHp * 0.45 * lin.wardPotencyMultiplier + totals.ward)
      );

  const hp = Math.max(0, Math.min(totals.maxHp, overrides?.hp ?? hero.hp));
  const resource = Math.max(
    0,
    Math.min(
      totals.maxResource,
      overrides?.resource ??
        (typeof hero.resource === 'number' ? hero.resource : totals.maxResource)
    )
  );
  const ward = isBloodMage
    ? Math.max(0, overrides?.ward ?? 0)
    : Math.max(0, overrides?.ward ?? Math.round(baseWard * 0.5));

  const isDead = hp <= 0 || Boolean(overrides?.isDead);

  return {
    peerId: overrides?.peerId,
    name: hero.name,
    archetype: hero.archetype,
    ascensionId,
    level: hero.level,
    tier: hero.tier,
    spriteKey: SpriteManager.resolveActiveSprite(hero),
    crownAccessory: hero.equippedCrownAccessory,
    hp,
    maxHp: totals.maxHp,
    isDead,
    resource,
    maxResource: totals.maxResource,
    ward,
    maxWard: baseWard,
    statuses: overrides?.statuses ?? [],
    statMods: overrides?.statMods ?? [],
    guardTurns: overrides?.guardTurns ?? 0,
    evadeTurns: overrides?.evadeTurns ?? 0,
    isStunned:
      overrides?.isStunned ??
      Boolean(overrides?.statuses?.some((s) => s.id === 'stunned')),
    mistFormActive: overrides?.mistFormActive ?? false,
    mistFormTurnsHeld: overrides?.mistFormTurnsHeld ?? 0,
  };
}

export function resolveAllPartnerSkills(hero: HeroBuildState): Map<string, SkillDefinition> {
  const map = new Map<string, SkillDefinition>();
  for (const s of SKILL_CATALOG) map.set(s.id, s);
  for (const s of SHOP_SKILLS) map.set(s.id, s);
  for (const s of getActiveSpecialisationSkills(hero)) map.set(s.id, s);
  return map;
}

export interface PartnerActionExecutionResult {
  nextPartner: CoopCombatUnitSnapshot;
  nextEnemyHp: number;
  nextEnemyWard: number;
  nextEnemyStatuses: ActiveStatusEffect[];
  damageToEnemy: number;
  threatGenerated: number;
  fled: boolean;
  logs: CombatLogEntry[];
  popups: CoopCombatPopup[];
  fx: CoopCombatFxEvent[];
}

export function executePartnerActionOnHost(params: {
  partnerHero: HeroBuildState;
  partnerSnap: CoopCombatUnitSnapshot;
  action: CoopCombatPlayerAction;
  enemyTemplate: EnemyTemplate;
  enemyHp: number;
  enemyWard: number;
  enemyStatuses: ActiveStatusEffect[];
  activeWeather: WeatherDefinition;
  turnNumber: number;
  forgeEndgame?: LocalForgeEndgameSave;
}): PartnerActionExecutionResult {
  const {
    partnerHero,
    partnerSnap,
    action,
    enemyTemplate,
    enemyHp,
    enemyWard,
    enemyStatuses,
    activeWeather,
    turnNumber,
  } = params;

  const totals = computeHeroTotalStats(partnerHero, params.forgeEndgame);
  const modStats = computeModifiedCombatStats(
    {
      atk: totals.atk,
      mag: totals.mag,
      def: totals.def,
      spd: totals.spd,
      crit: totals.crit,
    },
    partnerSnap.statMods
  );
  const ascensionId = getEffectiveAscensionId(partnerHero);
  const gapMods = computeLevelGapModifiers(partnerHero.level, enemyTemplate.level, {
    isAscendedHero: Boolean(ascensionId),
  });
  const lineageProf = LINEAGE_PROFICIENCIES[partnerHero.archetype];
  const costReduction = getSpecCostReductionFraction(partnerHero);
  const skillMap = resolveAllPartnerSkills(partnerHero);

  let nextHp = partnerSnap.hp;
  let nextRes = partnerSnap.resource;
  let nextWard = partnerSnap.ward;
  let nextStatuses = [...partnerSnap.statuses];
  let nextMods = [...partnerSnap.statMods];
  let nextGuardTurns = Math.max(0, partnerSnap.guardTurns);
  let nextEvadeTurns = Math.max(0, partnerSnap.evadeTurns);
  let nextMistFormActive = Boolean(partnerSnap.mistFormActive);
  let nextMistFormTurnsHeld = Math.max(0, partnerSnap.mistFormTurnsHeld ?? 0);
  const isPartnerBloodMage = partnerHero.archetype === 'blood_mage';
  const isPartnerBloodWardMage = isBloodWardMageAscension(ascensionId);
  const isPartnerElderBloodMage = ascensionId === 'blood_mage_elder';

  let nextEnemyHp = enemyHp;
  let nextEnemyWard = enemyWard;
  let nextEnemyStatuses = [...enemyStatuses];
  let totalDamageDealt = 0;

  const logs: CombatLogEntry[] = [];
  const popups: CoopCombatPopup[] = [];
  const fx: CoopCombatFxEvent[] = [];
  const makeId = () => Math.floor(Date.now() * 10 + Math.random() * 999);

  const pushEnemyDmg = (rawDmg: number, elementColor: string, label: string, isTrue = false, element = 'physical') => {
    const dmg = Math.max(1, Math.round(rawDmg));
    totalDamageDealt += dmg;
    let remaining = dmg;
    if (!isTrue && nextEnemyWard > 0) {
      const blocked = Math.min(nextEnemyWard, remaining);
      nextEnemyWard -= blocked;
      remaining -= blocked;
    }
    nextEnemyHp = Math.max(0, nextEnemyHp - remaining);
    popups.push({
      id: makeId(),
      target: 'enemy',
      text: label,
      color: elementColor,
      kind: label.includes('CRIT') ? 'crit' : 'damage',
    });
    fx.push({
      id: makeId(),
      target: 'enemy',
      kind: element === 'physical' ? 'physical' : 'magic',
      color: elementColor,
      element,
    });
  };

  if (action.kind === 'flee') {
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'system',
      action: `${partnerSnap.name} Retreated`,
      detail: `${partnerSnap.name} withdrew from the co-op battle.`,
    });
    return {
      nextPartner: { ...partnerSnap, hp: nextHp, isDead: nextHp <= 0, resource: nextRes, ward: nextWard },
      nextEnemyHp,
      nextEnemyWard,
      nextEnemyStatuses,
      damageToEnemy: 0,
      threatGenerated: 0,
      fled: true,
      logs,
      popups,
      fx,
    };
  }

  if (action.kind === 'recover' || partnerSnap.isStunned) {
    nextStatuses = nextStatuses.filter((s) => s.id !== 'stunned');
    const recRes = Math.min(partnerSnap.maxResource, nextRes + Math.round(partnerSnap.maxResource * 0.15));
    nextRes = recRes;
    popups.push({
      id: makeId(),
      target: 'partner',
      text: 'RECOVERED',
      color: '#38BDF8',
      kind: 'info',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Recover`,
      detail: `${partnerSnap.name} shakes off Stun and recovers focus.`,
    });
  } else if (action.kind === 'defend') {
    nextGuardTurns = Math.max(nextGuardTurns, 1);
    const wardGain = isPartnerBloodMage
      ? 0
      : Math.max(8, Math.round(partnerSnap.maxWard * 0.25));
    nextWard = Math.min(partnerSnap.maxWard, nextWard + wardGain);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: isPartnerBloodMage ? 'GUARD STANCE' : `GUARD +${wardGain}W`,
      color: '#60A5FA',
      kind: isPartnerBloodMage ? 'info' : 'ward',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Defend`,
      detail: isPartnerBloodMage
        ? `${partnerSnap.name} raises Guard (-45% incoming DMG; Sanguine Bastion blocks standard Ward).`
        : `${partnerSnap.name} raises Guard (-45% incoming DMG) and fortifies +${wardGain} Ward.`,
    });
  } else if (action.kind === 'mist_enter' || action.kind === 'mist_stay') {
    const nextTurns = action.kind === 'mist_enter' ? 1 : Math.max(1, nextMistFormTurnsHeld + 1);
    nextMistFormActive = true;
    nextMistFormTurnsHeld = nextTurns;
    nextGuardTurns = Math.max(nextGuardTurns, 1);
    if (isPartnerBloodWardMage) {
      const mpDrain = Math.max(4, Math.round(partnerSnap.maxResource * 0.06));
      nextRes = Math.max(0, nextRes - mpDrain);
    } else {
      const rawDrainPct = nextTurns <= 1 ? 0.04 : nextTurns === 2 ? 0.08 : nextTurns === 3 ? 0.14 : 0.2;
      const drainPct =
        isPartnerElderBloodMage && nextTurns <= 1 && nextHp <= Math.round(partnerSnap.maxHp * 0.3)
          ? 0.02
          : rawDrainPct;
      const hpDrain = Math.max(1, Math.round(partnerSnap.maxHp * drainPct));
      nextHp = Math.max(1, nextHp - hpDrain);
    }
    popups.push({
      id: makeId(),
      target: 'partner',
      text: action.kind === 'mist_enter' ? 'MIST FORM' : `DEEP MIST T${nextTurns}`,
      color: '#FB7185',
      kind: 'info',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · ${action.kind === 'mist_enter' ? 'Mist Form' : `Stay in Mist (T${nextTurns})`}`,
      detail: `${partnerSnap.name} dissolves into crimson mist (Turn ${nextTurns} mitigation active; spells locked).`,
    });
  } else if (action.kind === 'mist_leave') {
    const heldTurns = Math.max(1, nextMistFormTurnsHeld);
    nextMistFormActive = false;
    nextMistFormTurnsHeld = 0;
    const baseOff = Math.max(modStats.mag, modStats.atk * 0.85);
    const dmg = Math.max(
      gapMods.minChipFloor,
      Math.round((baseOff * (1.2 + heldTurns * 0.15) - enemyTemplate.def * 0.3) * gapMods.heroOutgoingMult)
    );
    pushEnemyDmg(dmg, '#FB7185', `LASH OUT -${dmg}`, false, 'blood');
    const bonusStacks = isPartnerElderBloodMage ? Math.min(2, heldTurns) : 0;
    for (let i = 0; i < 1 + bonusStacks; i += 1) {
      nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, 'bleeding', partnerHero.level);
    }
    nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, 'slowed', partnerHero.level);
    popups.push({
      id: makeId(),
      target: 'enemy',
      text: 'BLEED + SLOW!',
      color: '#FB7185',
      kind: 'status',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Leave Mist (Lash Out)`,
      damage: dmg,
      damageType: 'blood',
      detail: `${partnerSnap.name} surges out of Mist Form, lashing ${enemyTemplate.name} for ${dmg.toLocaleString()} Blood damage and inflicting Bleed + Slow.`,
    });
  } else if (action.kind === 'meditate') {
    const hpGain = Math.round(partnerSnap.maxHp * 0.55);
    const wardGain = isPartnerBloodMage ? 0 : Math.round(partnerSnap.maxWard * 0.55);
    const resGain = Math.round(partnerSnap.maxResource * 0.65);
    nextHp = Math.min(partnerSnap.maxHp, nextHp + hpGain);
    nextWard = Math.min(partnerSnap.maxWard, nextWard + wardGain);
    nextRes = Math.min(partnerSnap.maxResource, nextRes + resGain);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `MEDITATE +${hpGain}`,
      color: '#2DD4BF',
      kind: 'heal',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Meditate`,
      heal: hpGain,
      detail: `${partnerSnap.name} centers their spirit (+${hpGain} HP, +${wardGain} Ward, +${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype, ascensionId)}).`,
    });
  } else if (action.kind === 'potion') {
    const healAmt = Math.max(20, Math.round(partnerSnap.maxHp * 0.42));
    nextHp = Math.min(partnerSnap.maxHp, nextHp + healAmt);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `+${healAmt} HP`,
      color: '#4ADE80',
      kind: 'heal',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Health Potion`,
      heal: healAmt,
      detail: `${partnerSnap.name} restores +${healAmt} HP.`,
    });
  } else if (action.kind === 'mana_potion') {
    const resGain = Math.max(15, Math.round(partnerSnap.maxResource * 0.65));
    nextRes = Math.min(partnerSnap.maxResource, nextRes + resGain);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `+${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype, ascensionId)}`,
      color: '#38BDF8',
      kind: 'info',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Resource Draught`,
      detail: `${partnerSnap.name} restores +${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype, ascensionId)}.`,
    });
  } else if (action.kind === 'cleansing_potion') {
    nextStatuses = [];
    popups.push({
      id: makeId(),
      target: 'partner',
      text: 'CLEANSED',
      color: '#2DD4BF',
      kind: 'heal',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Cleansing Potion`,
      detail: `${partnerSnap.name} purges all negative afflictions.`,
    });
  } else if (action.kind === 'skill' && action.skillId && skillMap.get(action.skillId)) {
    const skill = skillMap.get(action.skillId)!;
    const weaponRuleBonuses = computeWeaponRuleBonuses(partnerHero);
    const resCost = getAdaptedSkillCost(
      skill,
      partnerHero.archetype,
      costReduction,
      ascensionId,
      weaponRuleBonuses.spellCostModifierPct
    );
    const hpCost = getSkillHpCost(skill, partnerHero.archetype, partnerSnap.maxHp, costReduction, ascensionId);
    nextRes = Math.max(0, nextRes - resCost);
    if (hpCost > 0) nextHp = Math.max(1, nextHp - hpCost);

    const partnerAscensionId = getEffectiveAscensionId(partnerHero);
    const skillTaxonomy = resolveSkillTaxonomy(skill, partnerAscensionId);
    const usesMagicStat =
      skillTaxonomy.scalingStat === 'mag' || skillTaxonomy.scalingStat === 'mag_res';
    const skillElements = skill.secondaryElement
      ? [skill.element, skill.secondaryElement]
      : [skill.element];
    const isWaterCoopSkill = skillElements.includes('water');
    const coopTargetProfile = resolveSkillTargetingProfile(skill);
    const weaponProfileDmgPct =
      coopTargetProfile.mode === 'cleave'
        ? weaponRuleBonuses.cleaveDmgPct
        : coopTargetProfile.mode === 'aoe' || coopTargetProfile.mode === 'chain'
          ? weaponRuleBonuses.aoeDmgPct
          : coopTargetProfile.mode === 'multi_hit'
            ? weaponRuleBonuses.triHitDmgPct
            : weaponRuleBonuses.singleTargetDmgPct;
    const weaponProfileMult = 1 + weaponProfileDmgPct / 100;

    const elVis = ELEMENT_VISUALS[skill.element];
    const baseOffense = usesMagicStat
      ? modStats.mag
      : Math.max(modStats.atk, modStats.spd * 0.85);
    const mult = Math.max(0.8, skill.powerMultiplier || 1.35) * Math.max(1, skill.hitCount ?? 1);
    const spellCritBonus = skill.skillKind === 'spell' ? weaponRuleBonuses.spellCritChancePct : 0;
    const isCrit = Math.random() * 100 < modStats.crit + (skill.critCascadeBonusPct ?? 0) + spellCritBonus;
    const elAff = resolveEnemyElementMultiplier(enemyTemplate, skillElements, 1.25);
    const defIgnoreMult = Math.max(0.15, 1 - weaponRuleBonuses.defIgnorePct / 100);
    let rawDmg =
      skill.powerMultiplier > 0
        ? Math.max(
            gapMods.minChipFloor,
            Math.round(
              (baseOffense * mult - enemyTemplate.def * 0.35 * defIgnoreMult) *
                weaponProfileMult *
                (isCrit ? 1.6 : 1) *
                (elAff.outcome === 'immune' ? 0 : elAff.multiplier) *
                gapMods.heroOutgoingMult
            )
          )
        : 0;
    if (rawDmg > 0) {
      const weatherMult =
        Math.max(...skillElements.map((el) => applyWeatherElementMultiplier(100, el, activeWeather))) / 100;
      rawDmg = Math.max(1, Math.round(rawDmg * weatherMult));
      const reactionPrimary = checkSynergyReaction(
        nextEnemyStatuses.map((s) => s.id),
        skill.element
      );
      const reactionSecondary = skill.secondaryElement
        ? checkSynergyReaction(
            reactionPrimary && reactionPrimary.consumesStatus !== false
              ? nextEnemyStatuses.filter((s) => s.id !== reactionPrimary.requiredStatus).map((s) => s.id)
              : nextEnemyStatuses.map((s) => s.id),
            skill.secondaryElement
          )
        : null;
      const reaction = reactionPrimary ?? reactionSecondary;
      if (reaction) {
        let synMult = reaction.bonusMultiplier;
        if (reactionPrimary && reactionSecondary) {
          synMult += (reactionSecondary.bonusMultiplier - 1) * 0.65;
        }
        rawDmg = Math.round(rawDmg * synMult);
        for (const rItem of [reactionPrimary, reactionSecondary]) {
          if (rItem && rItem.consumesStatus !== false) {
            nextEnemyStatuses = nextEnemyStatuses.filter((s) => s.id !== rItem.requiredStatus);
          }
        }
        popups.push({
          id: makeId(),
          target: 'enemy',
          text: `${reaction.name.toUpperCase()}!`,
          color: '#FBBF24',
          kind: 'synergy',
        });
      }
      pushEnemyDmg(
        rawDmg,
        elVis.accentHex,
        `-${rawDmg}${isCrit ? ' CRIT!' : ''}`,
        Boolean(skill.isTrueDamage),
        skill.element
      );
    }

    if (skill.healPct && skill.healPct > 0) {
      const hAmt = Math.max(10, Math.round(partnerSnap.maxHp * skill.healPct));
      nextHp = Math.min(partnerSnap.maxHp, nextHp + hAmt);
      popups.push({
        id: makeId(),
        target: 'partner',
        text: `+${hAmt} HP`,
        color: '#4ADE80',
        kind: 'heal',
      });
    }
    if (skill.id === 'bm_siphon_pulse') {
      const enemyBleedEntry = nextEnemyStatuses.find((s) => s.id === 'bleeding');
      const heroBleedEntry = nextStatuses.find((s) => s.id === 'bleeding');
      const consumedStacks =
        (enemyBleedEntry ? Math.max(1, enemyBleedEntry.stacks ?? 1) : 0) +
        (heroBleedEntry ? Math.max(1, heroBleedEntry.stacks ?? 1) : 0);
      nextEnemyStatuses = nextEnemyStatuses.filter((s) => s.id !== 'bleeding');
      nextStatuses = nextStatuses.filter((s) => s.id !== 'bleeding');
      const wAmt = Math.min(
        Math.max(0, partnerSnap.maxWard - nextWard),
        Math.round(partnerSnap.maxWard * (0.14 + Math.min(5, consumedStacks) * 0.08))
      );
      if (wAmt > 0) {
        nextWard += wAmt;
        popups.push({
          id: makeId(),
          target: 'partner',
          text: `+${wAmt} SIPHON WARD`,
          color: '#FB7185',
          kind: 'ward',
        });
      }
      if (isPartnerBloodWardMage && consumedStacks > 0) {
        const mpRestore = Math.max(4, Math.round(partnerSnap.maxResource * Math.min(0.32, 0.1 + consumedStacks * 0.04)));
        nextRes = Math.min(partnerSnap.maxResource, nextRes + mpRestore);
      }
    } else if (skill.wardGainPct && skill.wardGainPct > 0 && !isPartnerBloodMage) {
      const wAmt = Math.max(10, Math.round(partnerSnap.maxWard * skill.wardGainPct));
      nextWard = Math.min(Math.max(partnerSnap.maxWard, nextWard + wAmt), nextWard + wAmt);
      popups.push({
        id: makeId(),
        target: 'partner',
        text: `+${wAmt} WARD`,
        color: '#A78BFA',
        kind: 'ward',
      });
    }
    if (skill.selfBuff === 'shadow_evade' || skill.selfBuff === 'wind_veil') {
      nextEvadeTurns = Math.max(nextEvadeTurns, 1);
    }
    const canCoopApplyStatus = (stId: keyof typeof STATUS_EFFECT_CATALOG) => {
      if (isWaterCoopSkill && (stId === 'burning' || stId === 'cursed')) return false;
      if (stId === 'burning' && nextEnemyStatuses.some((s) => s.id === 'drenched')) return false;
      return true;
    };
    if (skill.appliesStatus && canCoopApplyStatus(skill.appliesStatus)) {
      const stChance = Math.min(
        1,
        (skill.statusChance ?? 0.65) + lineageProf.statusChanceBonusPct / 100
      );
      if (Math.random() < stChance) {
        nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, skill.appliesStatus, partnerHero.level);
        popups.push({
          id: makeId(),
          target: 'enemy',
          text: STATUS_EFFECT_CATALOG[skill.appliesStatus].label.toUpperCase(),
          color: STATUS_EFFECT_CATALOG[skill.appliesStatus].colorHex,
          kind: 'status',
        });
      }
    }
    if (skill.secondaryStatus && canCoopApplyStatus(skill.secondaryStatus.id)) {
      const secChance = Math.min(
        1,
        skill.secondaryStatus.chance + lineageProf.statusChanceBonusPct / 100
      );
      if (Math.random() < secChance) {
        nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, skill.secondaryStatus.id, partnerHero.level);
        popups.push({
          id: makeId(),
          target: 'enemy',
          text: STATUS_EFFECT_CATALOG[skill.secondaryStatus.id].label.toUpperCase(),
          color: STATUS_EFFECT_CATALOG[skill.secondaryStatus.id].colorHex,
          kind: 'status',
        });
      }
    }
    if (isPartnerBloodWardMage && totalDamageDealt > 0 && !nextEnemyStatuses.some((s) => s.id === 'bleeding')) {
      nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, 'bleeding', partnerHero.level);
    }
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · ${skill.name}`,
      damage: totalDamageDealt > 0 ? totalDamageDealt : undefined,
      damageType: skill.element,
      isCrit,
      detail: `${partnerSnap.name} unleashes ${skill.name}${totalDamageDealt > 0 ? ` dealing ${totalDamageDealt.toLocaleString()} ${elVis.label} damage` : ''}!`,
    });
  } else if (action.kind === 'class_payoff') {
    const baseOff = Math.max(modStats.atk, modStats.mag, modStats.spd * 0.9);
    const dmg = Math.max(
      gapMods.minChipFloor,
      Math.round((baseOff * 2.4 - enemyTemplate.def * 0.2) * 1.5 * gapMods.heroOutgoingMult)
    );
    pushEnemyDmg(dmg, '#FACC15', `CLASS PAYOFF -${dmg}!`, true, 'astral');
    const resRestore = Math.max(4, Math.round(partnerSnap.maxResource * 0.15));
    nextRes = Math.min(partnerSnap.maxResource, nextRes + resRestore);
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'synergy',
      action: `${partnerSnap.name} · Class Payoff`,
      damage: dmg,
      damageType: 'astral',
      isCrit: true,
      detail: `${partnerSnap.name} unleashes their primed Class Payoff for ${dmg.toLocaleString()} damage!`,
    });
  } else if (action.kind === 'necro_sacrifice') {
    const baseOff = Math.max(modStats.mag, modStats.atk);
    const dmg = Math.max(
      gapMods.minChipFloor,
      Math.round((baseOff * 2.1 - enemyTemplate.def * 0.15) * gapMods.heroOutgoingMult)
    );
    pushEnemyDmg(dmg, '#C084FC', `ABOMINATION SACRIFICE -${dmg}!`, true, 'curse');
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'synergy',
      action: `${partnerSnap.name} · Abomination Sacrifice`,
      damage: dmg,
      damageType: 'curse',
      isCrit: true,
      detail: `${partnerSnap.name} sacrifices 6 active summons to raise an Abyssal Abomination (${dmg.toLocaleString()} Curse surge)!`,
    });
  } else {
    // Default Basic Strike / Bolt
    const baseAtk = Math.max(modStats.atk, modStats.mag * 0.85, modStats.spd * 0.85);
    const isCrit = Math.random() * 100 < modStats.crit;
    const dmg = Math.max(
      gapMods.minChipFloor,
      Math.round((baseAtk * 1.15 - enemyTemplate.def * 0.35) * (isCrit ? 1.55 : 1) * gapMods.heroOutgoingMult)
    );
    pushEnemyDmg(dmg, '#FDE68A', `-${dmg}${isCrit ? ' CRIT!' : ''}`, false, 'physical');
    if (isPartnerBloodWardMage && dmg > 0) {
      nextEnemyStatuses = upsertActiveStatus(nextEnemyStatuses, 'bleeding', partnerHero.level);
    }
    const resRestore = Math.max(4, Math.round(partnerSnap.maxResource * 0.1));
    nextRes = Math.min(partnerSnap.maxResource, nextRes + resRestore);
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Strike`,
      damage: dmg,
      damageType: 'physical',
      isCrit,
      detail: `${partnerSnap.name} strikes ${enemyTemplate.name} for ${dmg.toLocaleString()} physical damage.`,
    });
  }

  // Tick partner DoT statuses lightly at the end of their action
  if (nextStatuses.length > 0 && nextHp > 0) {
    const dec = decrementActiveStatuses(nextStatuses, ['stunned']);
    nextStatuses = dec.next;
  }
  nextMods = decrementTempStatModifiers(nextMods).next;

  const threatGenerated =
    nextHp <= 0
      ? 0
      : Math.max(
          action.kind === 'defend' || action.kind === 'mist_enter' || action.kind === 'mist_stay'
            ? 140
            : 45,
          Math.round(totalDamageDealt * 1.15)
        );

  return {
    nextPartner: {
      ...partnerSnap,
      hp: nextHp,
      isDead: nextHp <= 0,
      resource: nextRes,
      ward: nextWard,
      statuses: nextStatuses,
      statMods: nextMods,
      guardTurns: Math.max(0, nextGuardTurns - (action.kind === 'defend' ? 0 : 1)),
      evadeTurns: Math.max(0, nextEvadeTurns),
      isStunned: nextStatuses.some((s) => s.id === 'stunned'),
      mistFormActive: nextMistFormActive,
      mistFormTurnsHeld: nextMistFormTurnsHeld,
    },
    nextEnemyHp,
    nextEnemyWard,
    nextEnemyStatuses,
    damageToEnemy: totalDamageDealt,
    threatGenerated,
    fled: false,
    logs,
    popups,
    fx,
  };
}

export function resolveEnemyHitAgainstPartner(params: {
  partnerSnap: CoopCombatUnitSnapshot;
  partnerSummons?: SyncedPeerSummon[];
  enemyTemplate: EnemyTemplate;
  rawIncomingDmg: number;
  attackName: string;
  attackElement: string;
  appliesStatus?: ActiveStatusEffect['id'];
  turnNumber: number;
}): {
  nextPartner: CoopCombatUnitSnapshot;
  nextPartnerSummons: SyncedPeerSummon[];
  removedSummonIds: string[];
  partnerDied: boolean;
  logEntry: CombatLogEntry;
  popups: CoopCombatPopup[];
  fx: CoopCombatFxEvent[];
} {
  const {
    partnerSnap,
    partnerSummons = [],
    enemyTemplate,
    rawIncomingDmg,
    attackName,
    attackElement,
    appliesStatus,
    turnNumber,
  } = params;
  const makeId = () => Math.floor(Date.now() * 10 + Math.random() * 999);
  const popups: CoopCombatPopup[] = [];
  const fx: CoopCombatFxEvent[] = [];

  if (partnerSnap.evadeTurns > 0) {
    popups.push({
      id: makeId(),
      target: 'partner',
      text: 'EVADED!',
      color: '#38BDF8',
      kind: 'info',
    });
    return {
      nextPartner: { ...partnerSnap, evadeTurns: Math.max(0, partnerSnap.evadeTurns - 1) },
      nextPartnerSummons: partnerSummons,
      removedSummonIds: [],
      partnerDied: false,
      popups,
      fx,
      logEntry: {
        id: makeId(),
        turn: turnNumber,
        kind: 'enemy',
        action: `${enemyTemplate.name} · ${attackName}`,
        detail: `${partnerSnap.name} evades ${attackName}!`,
      },
    };
  }

  let mitigated = rawIncomingDmg;
  if (partnerSnap.guardTurns > 0) {
    mitigated = Math.max(1, Math.round(mitigated * 0.55));
  }

  // Partner's synced living summons intercept & split incoming damage proportionally
  let nextPartnerSummons = partnerSummons.filter((s) => s.hp > 0);
  const removedSummonIds: string[] = [];
  let summonAbsorbed = 0;
  if (nextPartnerSummons.length > 0 && mitigated >= 2) {
    const splitRes = resolveSummonDamageSplit({
      incomingDamage: mitigated,
      summons: nextPartnerSummons.map((s) => ({
        uid: s.summonId,
        specId: s.specId,
        name: s.name,
        hp: s.hp,
        maxHp: s.maxHp,
        guardSharePct: s.guardSharePct,
      })),
    });
    summonAbsorbed = splitRes.totalAbsorbed;
    mitigated = splitRes.remainingHeroDamage;
    const survivedById = new Map(splitRes.nextSummons.map((s) => [s.uid, s.hp]));
    const updated: SyncedPeerSummon[] = [];
    for (const s of nextPartnerSummons) {
      const remHp = survivedById.get(s.summonId) ?? 0;
      if (remHp > 0) {
        updated.push({ ...s, hp: remHp, animState: 'hit', updatedAt: Date.now() });
      } else {
        removedSummonIds.push(s.summonId);
      }
    }
    nextPartnerSummons = updated;
  }

  let nextWard = partnerSnap.ward;
  let wardAbsorbed = 0;
  if (nextWard > 0 && mitigated > 0) {
    wardAbsorbed = Math.min(nextWard, mitigated);
    nextWard -= wardAbsorbed;
    mitigated -= wardAbsorbed;
  }
  const nextHp = Math.max(0, partnerSnap.hp - mitigated);
  const partnerDied = partnerSnap.hp > 0 && nextHp <= 0;
  let nextStatuses = [...partnerSnap.statuses];
  let nextMods = [...partnerSnap.statMods];

  if (appliesStatus && nextHp > 0 && Math.random() < 0.35) {
    nextStatuses = upsertActiveStatus(nextStatuses, appliesStatus, enemyTemplate.level);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: STATUS_EFFECT_CATALOG[appliesStatus].label.toUpperCase(),
      color: STATUS_EFFECT_CATALOG[appliesStatus].colorHex,
      kind: 'status',
    });
  }
  if (wardAbsorbed > 0 && mitigated === 0) {
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `WARD ABSORBED (${wardAbsorbed})`,
      color: '#A78BFA',
      kind: 'ward',
    });
  } else {
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `-${mitigated}${wardAbsorbed > 0 ? ` (${wardAbsorbed}W)` : ''}${summonAbsorbed > 0 ? ` (${summonAbsorbed}S)` : ''}`,
      color: '#F87171',
      kind: 'damage',
    });
  }
  if (partnerDied) {
    popups.push({
      id: makeId(),
      target: 'partner',
      text: 'FALLEN!',
      color: '#EF4444',
      kind: 'info',
    });
  }
  fx.push({
    id: makeId(),
    target: 'partner',
    kind: attackElement === 'physical' ? 'physical' : 'magic',
    color: '#EF4444',
    element: attackElement,
  });

  nextMods = upsertStatModifier(nextMods, {
    id: 'coop_sync_tick',
    target: 'self',
    stat: 'def',
    direction: 'up',
    durationType: 'temp',
    pct: 0,
    turns: 0,
  }).filter((m) => m.pct !== 0);

  return {
    nextPartner: {
      ...partnerSnap,
      hp: nextHp,
      isDead: nextHp <= 0,
      ward: nextWard,
      statuses: nextHp <= 0 ? [] : nextStatuses,
      statMods: nextMods,
      guardTurns: nextHp <= 0 ? 0 : Math.max(0, partnerSnap.guardTurns - 1),
      isStunned: nextHp > 0 && nextStatuses.some((s) => s.id === 'stunned'),
    },
    nextPartnerSummons,
    removedSummonIds,
    partnerDied,
    popups,
    fx,
    logEntry: {
      id: makeId(),
      turn: turnNumber,
      kind: 'enemy',
      action: `${enemyTemplate.name} · ${attackName}`,
      damage: mitigated,
      detail: `${enemyTemplate.name} strikes ${partnerSnap.name} with ${attackName} for ${mitigated.toLocaleString()} HP${wardAbsorbed > 0 ? ` (${wardAbsorbed} blocked by Ward)` : ''}${summonAbsorbed > 0 ? ` (${summonAbsorbed} intercepted by summons)` : ''}${partnerDied ? ` — ${partnerSnap.name} has fallen!` : '!'}`,
    },
  };
}
