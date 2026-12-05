import {
  LINEAGE_PROFICIENCIES,
  SKILL_CATALOG,
  type SkillDefinition,
  getActiveResourceUnitLabel,
} from '../data/classData';
import { getEffectiveAscensionId } from '../data/ascensionData';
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
import { getAdaptedSkillCost, getSkillHpCost } from '../data/lineageData';
import { computeHeroTotalStats } from '../data/lootData';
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
} from '../types/multiplayer';
import { ELEMENT_VISUALS } from './elementVisuals';
import { SpriteManager } from './SpriteManager';

export function computeCoopScaledEnemyHp(
  baseHp: number,
  isInfiniteHp: boolean
): number {
  if (isInfiniteHp) return baseHp;
  return Math.max(100, Math.round(baseHp * 1.65));
}

export function buildCoopUnitSnapshot(
  hero: HeroBuildState,
  overrides?: Partial<CoopCombatUnitSnapshot>,
  forgeEndgame?: LocalForgeEndgameSave
): CoopCombatUnitSnapshot {
  const totals = computeHeroTotalStats(hero, forgeEndgame);
  const ascensionId = getEffectiveAscensionId(hero);
  const isCrimson = ascensionId === 'blood_mage_crimson_lord';
  const isWardForbidden = ascensionId === 'warrior_berserker';
  const lin = LINEAGE_PROFICIENCIES[hero.archetype];
  const baseWard = isWardForbidden
    ? 0
    : Math.max(
        25,
        Math.round((isCrimson ? 45000 : 0) + totals.maxHp * 0.45 * lin.wardPotencyMultiplier + totals.ward)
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
  const ward = Math.max(0, overrides?.ward ?? (isCrimson ? baseWard : Math.round(baseWard * 0.5)));

  return {
    name: hero.name,
    archetype: hero.archetype,
    ascensionId,
    level: hero.level,
    tier: hero.tier,
    spriteKey: SpriteManager.resolveActiveSprite(hero),
    crownAccessory: hero.equippedCrownAccessory,
    hp,
    maxHp: totals.maxHp,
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
      nextPartner: { ...partnerSnap, hp: nextHp, resource: nextRes, ward: nextWard },
      nextEnemyHp,
      nextEnemyWard,
      nextEnemyStatuses,
      damageToEnemy: 0,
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
    const wardGain = Math.max(8, Math.round(partnerSnap.maxWard * 0.25));
    nextWard = Math.min(partnerSnap.maxWard, nextWard + wardGain);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `GUARD +${wardGain}W`,
      color: '#60A5FA',
      kind: 'ward',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Defend`,
      detail: `${partnerSnap.name} raises Guard (-45% incoming DMG) and fortifies +${wardGain} Ward.`,
    });
  } else if (action.kind === 'blood_ward') {
    const hpCost = Math.max(5, Math.round(partnerSnap.maxHp * 0.12));
    nextHp = Math.max(1, nextHp - hpCost);
    const wardGain = Math.max(25, Math.round(partnerSnap.maxWard * 0.35));
    nextWard = Math.min(Math.max(partnerSnap.maxWard, nextWard + wardGain), nextWard + wardGain);
    nextGuardTurns = Math.max(nextGuardTurns, 2);
    popups.push({
      id: makeId(),
      target: 'partner',
      text: `+${wardGain} BLOOD-WARD`,
      color: '#FB7185',
      kind: 'ward',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Blood Ward`,
      detail: `${partnerSnap.name} sacrifices ${hpCost} HP to raise +${wardGain} Blood-Ward.`,
    });
  } else if (action.kind === 'meditate') {
    const hpGain = Math.round(partnerSnap.maxHp * 0.55);
    const wardGain = Math.round(partnerSnap.maxWard * 0.55);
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
      detail: `${partnerSnap.name} centers their spirit (+${hpGain} HP, +${wardGain} Ward, +${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype)}).`,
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
      text: `+${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype)}`,
      color: '#38BDF8',
      kind: 'info',
    });
    logs.push({
      id: makeId(),
      turn: turnNumber,
      kind: 'hero',
      action: `${partnerSnap.name} · Resource Draught`,
      detail: `${partnerSnap.name} restores +${resGain} ${getActiveResourceUnitLabel(partnerHero.archetype)}.`,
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
    const resCost = getAdaptedSkillCost(skill, partnerHero.archetype, costReduction);
    const hpCost = getSkillHpCost(skill, partnerHero.archetype, partnerSnap.maxHp, costReduction);
    nextRes = Math.max(0, nextRes - resCost);
    if (hpCost > 0) nextHp = Math.max(1, nextHp - hpCost);

    const elVis = ELEMENT_VISUALS[skill.element];
    const baseOffense =
      skill.element === 'physical'
        ? Math.max(modStats.atk, modStats.spd * 0.9)
        : Math.max(modStats.mag, modStats.atk * 0.72);
    const mult = Math.max(0.8, skill.powerMultiplier || 1.35) * Math.max(1, skill.hitCount ?? 1);
    const isCrit = Math.random() * 100 < modStats.crit + (skill.critCascadeBonusPct ?? 0);
    const elAff = resolveEnemyElementMultiplier(enemyTemplate, [skill.element], 1.25);
    let rawDmg =
      skill.powerMultiplier > 0
        ? Math.max(
            gapMods.minChipFloor,
            Math.round(
              (baseOffense * mult - enemyTemplate.def * 0.35) *
                (isCrit ? 1.6 : 1) *
                (elAff.outcome === 'immune' ? 0 : elAff.multiplier) *
                gapMods.heroOutgoingMult
            )
          )
        : 0;
    if (rawDmg > 0) {
      rawDmg = applyWeatherElementMultiplier(rawDmg, skill.element, activeWeather);
      const reaction = checkSynergyReaction(
        nextEnemyStatuses.map((s) => s.id),
        skill.element
      );
      if (reaction) {
        rawDmg = Math.round(rawDmg * reaction.bonusMultiplier);
        if (reaction.consumesStatus !== false) {
          nextEnemyStatuses = nextEnemyStatuses.filter((s) => s.id !== reaction.requiredStatus);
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
    if (skill.wardGainPct && skill.wardGainPct > 0) {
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
    if (skill.appliesStatus) {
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
  } else {
    // Default Basic Strike / Bolt
    const baseAtk = Math.max(modStats.atk, modStats.mag * 0.85, modStats.spd * 0.85);
    const isCrit = Math.random() * 100 < modStats.crit;
    const dmg = Math.max(
      gapMods.minChipFloor,
      Math.round((baseAtk * 1.15 - enemyTemplate.def * 0.35) * (isCrit ? 1.55 : 1) * gapMods.heroOutgoingMult)
    );
    pushEnemyDmg(dmg, '#FDE68A', `-${dmg}${isCrit ? ' CRIT!' : ''}`, false, 'physical');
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

  return {
    nextPartner: {
      ...partnerSnap,
      hp: nextHp,
      resource: nextRes,
      ward: nextWard,
      statuses: nextStatuses,
      statMods: nextMods,
      guardTurns: Math.max(0, nextGuardTurns - (action.kind === 'defend' ? 0 : 1)),
      evadeTurns: Math.max(0, nextEvadeTurns),
      isStunned: nextStatuses.some((s) => s.id === 'stunned'),
    },
    nextEnemyHp,
    nextEnemyWard,
    nextEnemyStatuses,
    damageToEnemy: totalDamageDealt,
    fled: false,
    logs,
    popups,
    fx,
  };
}

export function resolveEnemyHitAgainstPartner(params: {
  partnerSnap: CoopCombatUnitSnapshot;
  enemyTemplate: EnemyTemplate;
  rawIncomingDmg: number;
  attackName: string;
  attackElement: string;
  appliesStatus?: ActiveStatusEffect['id'];
  turnNumber: number;
}): {
  nextPartner: CoopCombatUnitSnapshot;
  logEntry: CombatLogEntry;
  popups: CoopCombatPopup[];
  fx: CoopCombatFxEvent[];
} {
  const {
    partnerSnap,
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
  let nextWard = partnerSnap.ward;
  let wardAbsorbed = 0;
  if (nextWard > 0 && mitigated > 0) {
    wardAbsorbed = Math.min(nextWard, mitigated);
    nextWard -= wardAbsorbed;
    mitigated -= wardAbsorbed;
  }
  const nextHp = Math.max(0, partnerSnap.hp - mitigated);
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
  // Small resilience armor modifier check if low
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
      text: `-${mitigated}${wardAbsorbed > 0 ? ` (${wardAbsorbed}W)` : ''}`,
      color: '#F87171',
      kind: 'damage',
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
      ward: nextWard,
      statuses: nextStatuses,
      statMods: nextMods,
      guardTurns: Math.max(0, partnerSnap.guardTurns - 1),
      isStunned: nextStatuses.some((s) => s.id === 'stunned'),
    },
    popups,
    fx,
    logEntry: {
      id: makeId(),
      turn: turnNumber,
      kind: 'enemy',
      action: `${enemyTemplate.name} · ${attackName}`,
      damage: mitigated,
      detail: `${enemyTemplate.name} strikes ${partnerSnap.name} with ${attackName} for ${mitigated.toLocaleString()} HP${wardAbsorbed > 0 ? ` (${wardAbsorbed} blocked by Ward)` : ''}!`,
    },
  };
}
