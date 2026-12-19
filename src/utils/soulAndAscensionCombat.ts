import type { SkillDefinition } from '../data/classData';
import {
  canUpgradeSkillRank,
  clampSkillRank,
  getNextSkillUpgradeSoulCost,
  getScaledSkillResourceCost,
  getSkillPotencyMultiplier,
  getSkillRank,
  getSkillRankSpec,
  isApexSkillRank,
} from '../data/soulSkillLeveling';
import type { ClassAscensionId, HeroBuildState } from '../types/game';

// =============================================================================
// 1. SOUL SKILL RANK COMBAT, UI BADGES & UPGRADE HELPERS
// =============================================================================

export interface ResolvedSkillRankProfile {
  skillId: string;
  rank: number;
  potencyMultiplier: number;
  scaledResourceCost: number;
  isApex: boolean;
  nextSoulCost: number | null;
}

export interface SkillRankBadgeInfo {
  rank: number;
  label: string;
  potencyText: string;
  costText: string;
  nextUpgradeCost: number | null;
  canAffordNext: boolean;
}

export function resolveHeroSkillRankProfile(
  hero: Pick<HeroBuildState, 'skillRanks'>,
  skill: Pick<SkillDefinition, 'id' | 'resourceCost'>
): ResolvedSkillRankProfile {
  const rank = getSkillRank(hero.skillRanks, skill.id);
  return {
    skillId: skill.id,
    rank,
    potencyMultiplier: getSkillPotencyMultiplier(rank),
    scaledResourceCost: getScaledSkillResourceCost(skill.resourceCost, rank),
    isApex: isApexSkillRank(rank),
    nextSoulCost: getNextSkillUpgradeSoulCost(rank),
  };
}

export function getSkillRankBadgeInfo(
  hero: Pick<HeroBuildState, 'skillRanks'> & { reapedSouls?: number },
  skill: Pick<SkillDefinition, 'id' | 'resourceCost'>
): SkillRankBadgeInfo {
  const rank = getSkillRank(hero.skillRanks, skill.id);
  const spec = getSkillRankSpec(rank);
  const scaledCost = getScaledSkillResourceCost(skill.resourceCost, rank);
  const nextCost = getNextSkillUpgradeSoulCost(rank);
  const souls = (hero as HeroBuildState & { reapedSouls?: number }).reapedSouls ?? 0;

  return {
    rank,
    label: `Rank ${rank}/5`,
    potencyText: spec.potencyBonusPct > 0 ? `+${spec.potencyBonusPct}% Potency` : 'Base Potency',
    costText: `${scaledCost} Cost`,
    nextUpgradeCost: nextCost,
    canAffordNext: nextCost !== null && souls >= nextCost,
  };
}

export function computeEffectiveSkillValues(
  hero: Pick<HeroBuildState, 'skillRanks'>,
  skill: Pick<SkillDefinition, 'id' | 'powerMultiplier' | 'resourceCost' | 'wardGainPct' | 'healPct'>,
  manaBurnStacks = 0
) {
  const rank = getSkillRank(hero.skillRanks, skill.id);
  const potencyMult = getSkillPotencyMultiplier(rank);
  const baseScaledCost = getScaledSkillResourceCost(skill.resourceCost, rank);
  const manaBurnMult = manaBurnStacks > 0 ? 1 + manaBurnStacks * 3.0 : 1;

  return {
    rank,
    potencyMult,
    powerMultiplier: Number((skill.powerMultiplier * potencyMult).toFixed(4)),
    wardGainPct: skill.wardGainPct ? Number((skill.wardGainPct * potencyMult).toFixed(2)) : 0,
    healPct: skill.healPct ? Number((skill.healPct * potencyMult).toFixed(2)) : 0,
    finalResourceCost: Math.round(baseScaledCost * manaBurnMult),
  };
}

export function applySoulRankPotency(baseValue: number, rank?: number | null): number {
  if (baseValue <= 0) return baseValue;
  return Number((baseValue * getSkillPotencyMultiplier(rank)).toFixed(4));
}

export function upgradeHeroSkillWithSouls(
  hero: HeroBuildState,
  skillId: string
): { updatedHero: HeroBuildState; upgraded: boolean; newRank: number; soulsSpent: number } {
  const currentRank = getSkillRank(hero.skillRanks, skillId);
  const availableSouls = (hero as HeroBuildState & { reapedSouls?: number }).reapedSouls ?? 0;
  const cost = getNextSkillUpgradeSoulCost(currentRank);

  if (cost === null || !canUpgradeSkillRank(currentRank, availableSouls)) {
    return { updatedHero: hero, upgraded: false, newRank: currentRank, soulsSpent: 0 };
  }

  const newRank = clampSkillRank(currentRank + 1);
  return {
    upgraded: true,
    newRank,
    soulsSpent: cost,
    updatedHero: {
      ...hero,
      skillRanks: {
        ...(hero.skillRanks ?? {}),
        [skillId]: newRank,
      },
    },
  };
}

// =============================================================================
// 2. MONK TOP-BAR STANCE ROTATION MINI-GAME STATE & TRANSITIONS
// =============================================================================

export type MonkTopBarStanceId = 'tiger_storm' | 'crane_gale' | 'turtle_stone';

export const MONK_TOP_BAR_STANCES: readonly {
  id: MonkTopBarStanceId;
  label: string;
  elementLabel: string;
  accentHex: string;
  summary: string;
}[] = [
  {
    id: 'tiger_storm',
    label: 'Tiger-Storm',
    elementLabel: 'Storm · Offense',
    accentHex: '#F59E0B',
    summary: '+25% Crit & Shock Claw follow-up at 100% potency',
  },
  {
    id: 'crane_gale',
    label: 'Crane-Gale',
    elementLabel: 'Air · Evasion',
    accentHex: '#38BDF8',
    summary: '+22% Dodge, +20% SPD & 1.65x Gale Riposte at 100% potency',
  },
  {
    id: 'turtle_stone',
    label: 'Turtle-Stone',
    elementLabel: 'Earth · Bastion',
    accentHex: '#34D399',
    summary: '+30% DEF/RES & Stance Poise mitigation at 100% potency',
  },
];

export interface MonkTopBarRotationState {
  activeStances: MonkTopBarStanceId[];
  harmonicPromptStance: MonkTopBarStanceId;
  flowCombo: number;
  enlightenmentActive: boolean;
  shiftedThisTurn: boolean;
}

export function createInitialMonkRotationState(): MonkTopBarRotationState {
  return {
    activeStances: ['tiger_storm'],
    harmonicPromptStance: 'crane_gale',
    flowCombo: 0,
    enlightenmentActive: false,
    shiftedThisTurn: false,
  };
}

function getNextHarmonicPrompt(current: MonkTopBarStanceId): MonkTopBarStanceId {
  if (current === 'tiger_storm') return 'crane_gale';
  if (current === 'crane_gale') return 'turtle_stone';
  return 'tiger_storm';
}

export function activateMonkTopBarStance(
  state: MonkTopBarRotationState,
  selectedStance: MonkTopBarStanceId,
  ascensionId?: ClassAscensionId | null
): {
  nextState: MonkTopBarRotationState;
  matchedHarmonicFlow: boolean;
  triggeredEnlightenment: boolean;
  chiGain: number;
} {
  const maxActive = ascensionId === 'monk_eight_limb' ? 3 : 2;
  const filtered = state.activeStances.filter((s) => s !== selectedStance);
  const nextActive = [...filtered, selectedStance].slice(-maxActive);

  const matchedHarmonicFlow = !state.shiftedThisTurn && selectedStance === state.harmonicPromptStance;
  let nextCombo = state.flowCombo;
  let triggeredEnlightenment = false;
  let enlightenmentActive = state.enlightenmentActive;
  let chiGain = 0;

  if (matchedHarmonicFlow) {
    nextCombo += 1;
    if (nextCombo >= 3) {
      nextCombo = 0;
      triggeredEnlightenment = true;
      enlightenmentActive = true;
      chiGain = 30;
    }
  }

  return {
    matchedHarmonicFlow,
    triggeredEnlightenment,
    chiGain,
    nextState: {
      activeStances: nextActive,
      harmonicPromptStance: getNextHarmonicPrompt(selectedStance),
      flowCombo: nextCombo,
      enlightenmentActive,
      shiftedThisTurn: true,
    },
  };
}

// =============================================================================
// 3. REWORKED ASCENSION COMBAT MECHANIC RESOLVERS
// =============================================================================

export function resolveAstralElementalistTriadProc(currentManaBurnStacks: number): {
  autoEchoMultiplier: number;
  nextManaBurnStacks: number;
  manaCostMultiplier: number;
} {
  const nextManaBurnStacks = Math.max(1, currentManaBurnStacks + 1);
  return {
    autoEchoMultiplier: 2.5,
    nextManaBurnStacks,
    manaCostMultiplier: 1 + nextManaBurnStacks * 3.0,
  };
}

export function resolveCrimsonDuelistMetrics(params: {
  baseCritPct: number;
  enemyBleedStacks: number;
  hasSanguineStepBoots: boolean;
}) {
  const cappedBleeds = Math.max(0, Math.min(3, params.enemyBleedStacks));
  const bleedCritBonus = cappedBleeds * 35;
  const bleedCritDmgBonus = cappedBleeds * 20;
  const effectiveCritPct = params.baseCritPct + bleedCritBonus + (params.hasSanguineStepBoots ? 28 : 0);
  const overflowCritPct = Math.max(0, effectiveCritPct - 100);

  return {
    parryChancePct: 50 + (params.hasSanguineStepBoots ? 22 : 0),
    riposteAtkMultiplier: 1.65,
    riposteTriggerCount: params.hasSanguineStepBoots ? 2 : 1,
    riposteHealMaxHpPct: params.hasSanguineStepBoots ? 8 : 0,
    riposteEnergyGain: params.hasSanguineStepBoots ? 15 : 0,
    effectiveCritPct,
    bleedCritDmgBonus,
    doubleStrikeMultiplier: 1.85 + overflowCritPct * 0.015,
    doubleStrikeLifestealPct: 30,
  };
}

export function resolveMasterAnseiAtomSplit(currentBlades: number): {
  damageMultiplier: number;
  defAndResIgnorePct: number;
  aoeCleavePct: number;
  bladesAfterRefund: number;
} {
  const clamped = Math.max(3, Math.min(8, currentBlades));
  const damageMultiplier = Number((6.0 + (clamped - 3) * 1.1).toFixed(2));
  return {
    damageMultiplier,
    defAndResIgnorePct: 70,
    aoeCleavePct: 100,
    bladesAfterRefund: 3,
  };
}

export const REAVER_MAGE_TUNING = {
  chargePerActionPct: 30,
  executionTrueBloodMult: 3.6,
  executionBleedStacks: 5,
  immunityShieldTurns: 2,
  lowHpBloodDmgBonusPct: 95,
  lowHpThresholdPct: 15,
  postShieldBleedSiphonMaxHpPct: 35,
} as const;