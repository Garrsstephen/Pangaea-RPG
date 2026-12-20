import type { SkillDefinition } from './classData';

// =============================================================================
// SOUL SKILL & SPELL LEVELING SYSTEM (RANKS 1–5)
// =============================================================================

export const MIN_SKILL_RANK = 1;
export const MAX_SKILL_RANK = 5;

export const MIN_SKILL_SOUL_RANK = MIN_SKILL_RANK;
export const MAX_SKILL_SOUL_RANK = MAX_SKILL_RANK;

/**
 * Soul upgrade costs per rank transition:
 * - Rank 1 -> 2: 150 Souls (+12% Potency)
 * - Rank 2 -> 3: 400 Souls (+25% Potency)
 * - Rank 3 -> 4: 950 Souls (+40% Potency)
 * - Rank 4 -> 5 (Apex): 2,200 Souls (+60% Potency + Ascension Secondary Effect)
 */
export const SOUL_SKILL_UPGRADE_COSTS: Record<number, number> = {
  1: 150,
  2: 400,
  3: 950,
  4: 2200,
};

/**
 * Cumulative potency bonus % at each rank (Rank 1 = 0% bonus, i.e. 1.00x baseline).
 */
export const SOUL_SKILL_POTENCY_BONUS_PCT: Record<number, number> = {
  1: 0,
  2: 12,
  3: 25,
  4: 40,
  5: 60,
};

/**
 * Base resource (Mana / Chi / Stamina / Poise) cast cost scales by +15% per rank above Rank 1.
 */
export const SKILL_RANK_RESOURCE_COST_STEP_PCT = 15;

export interface SkillRankSpec {
  rank: number;
  title: string;
  soulCostToNext: number | null;
  potencyBonusPct: number;
  potencyMultiplier: number;
  resourceCostBonusPct: number;
  resourceCostMultiplier: number;
  unlocksApexEffect: boolean;
}

export interface SkillSoulPotencyMetrics {
  rank: number;
  potencyBonusPct: number;
  potencyMultiplier: number;
  damagePotencyBonusPct: number;
  sustainPotencyBonusPct: number;
  damagePotencyMult: number;
  lineageMechanicMult: number;
  statusDurationBonusTurns: number;
  statusStackBonus: number;
  isMaxRank: boolean;
  resourceCostBonusPct: number;
  resourceCostMultiplier: number;
  scaledResourceCost: number;
  isApex: boolean;
}

export const SKILL_RANK_SPECS: Record<number, SkillRankSpec> = {
  1: {
    rank: 1,
    title: 'Rank I — Initiate',
    soulCostToNext: 150,
    potencyBonusPct: 0,
    potencyMultiplier: 1.0,
    resourceCostBonusPct: 0,
    resourceCostMultiplier: 1.0,
    unlocksApexEffect: false,
  },
  2: {
    rank: 2,
    title: 'Rank II — Adept',
    soulCostToNext: 400,
    potencyBonusPct: 12,
    potencyMultiplier: 1.12,
    resourceCostBonusPct: 15,
    resourceCostMultiplier: 1.15,
    unlocksApexEffect: false,
  },
  3: {
    rank: 3,
    title: 'Rank III — Veteran',
    soulCostToNext: 950,
    potencyBonusPct: 25,
    potencyMultiplier: 1.25,
    resourceCostBonusPct: 30,
    resourceCostMultiplier: 1.3,
    unlocksApexEffect: false,
  },
  4: {
    rank: 4,
    title: 'Rank IV — Master',
    soulCostToNext: 2200,
    potencyBonusPct: 40,
    potencyMultiplier: 1.4,
    resourceCostBonusPct: 45,
    resourceCostMultiplier: 1.45,
    unlocksApexEffect: false,
  },
  5: {
    rank: 5,
    title: 'Rank V — Apex',
    soulCostToNext: null,
    potencyBonusPct: 60,
    potencyMultiplier: 1.6,
    resourceCostBonusPct: 60,
    resourceCostMultiplier: 1.6,
    unlocksApexEffect: true,
  },
};

export function clampSkillRank(rawRank?: number | null): number {
  if (typeof rawRank !== 'number' || !Number.isFinite(rawRank)) {
    return MIN_SKILL_RANK;
  }
  return Math.max(MIN_SKILL_RANK, Math.min(MAX_SKILL_RANK, Math.floor(rawRank)));
}

export function clampSkillSoulRank(rawRank?: number | null): number {
  return clampSkillRank(rawRank);
}

export function getSkillRankSpec(rawRank?: number | null): SkillRankSpec {
  const rank = clampSkillRank(rawRank);
  return SKILL_RANK_SPECS[rank];
}

export function getSkillRank(
  skillRanks: Record<string, number> | undefined | null,
  skillId: string
): number {
  return clampSkillRank(skillRanks?.[skillId]);
}

export function getSkillSoulRank(
  skillRanks: Record<string, number> | undefined | null,
  skillId: string
): number {
  return getSkillRank(skillRanks, skillId);
}

export function getNextSkillUpgradeSoulCost(currentRank?: number | null): number | null {
  const rank = clampSkillRank(currentRank);
  if (rank >= MAX_SKILL_RANK) return null;
  return SOUL_SKILL_UPGRADE_COSTS[rank] ?? null;
}

export function getSkillRankUpgradeCost(currentRank?: number | null): number | null {
  return getNextSkillUpgradeSoulCost(currentRank);
}

export function canUpgradeSkillRank(
  currentRank: number | undefined | null,
  availableSouls: number
): boolean {
  const cost = getNextSkillUpgradeSoulCost(currentRank);
  if (cost === null) return false;
  return availableSouls >= cost;
}

export function isSkillRankableWithSouls(
  skill: SkillDefinition
): boolean;
export function isSkillRankableWithSouls(
  currentRank: number | undefined | null,
  availableSouls: number
): boolean;
export function isSkillRankableWithSouls(
  skillOrRank: SkillDefinition | number | undefined | null,
  availableSouls?: number
): boolean {
  if (typeof skillOrRank === 'object' && skillOrRank !== null) {
    return Boolean(skillOrRank.id);
  }
  return canUpgradeSkillRank(
    typeof skillOrRank === 'number' ? skillOrRank : undefined,
    availableSouls ?? 0
  );
}

export function getSkillPotencyMultiplier(rank?: number | null): number {
  return getSkillRankSpec(rank).potencyMultiplier;
}

export function getScaledSkillResourceCost(
  baseResourceCost: number,
  rank?: number | null
): number {
  if (baseResourceCost <= 0) return 0;
  const mult = getSkillRankSpec(rank).resourceCostMultiplier;
  return Math.round(baseResourceCost * mult);
}

export function isApexSkillRank(rank?: number | null): boolean {
  return clampSkillRank(rank) >= MAX_SKILL_RANK;
}

export function getTotalSoulsInvestedInSkill(currentRank?: number | null): number {
  const rank = clampSkillRank(currentRank);
  let total = 0;
  for (let r = MIN_SKILL_RANK; r < rank; r += 1) {
    total += SOUL_SKILL_UPGRADE_COSTS[r] ?? 0;
  }
  return total;
}

export function getSkillSoulPotencyMetrics(
  baseResourceCostOrRank: number,
  rawRank?: number | null
): SkillSoulPotencyMetrics {
  const isSingleArg = rawRank === undefined;
  const effectiveBaseCost = isSingleArg ? 0 : baseResourceCostOrRank;
  const effectiveRank = isSingleArg ? baseResourceCostOrRank : rawRank;
  const spec = getSkillRankSpec(effectiveRank);
  return {
    rank: spec.rank,
    potencyBonusPct: spec.potencyBonusPct,
    potencyMultiplier: spec.potencyMultiplier,
    damagePotencyBonusPct: spec.potencyBonusPct,
    sustainPotencyBonusPct: spec.potencyBonusPct,
    damagePotencyMult: spec.potencyMultiplier,
    lineageMechanicMult: spec.potencyMultiplier,
    statusDurationBonusTurns: spec.rank >= 5 ? 2 : spec.rank >= 3 ? 1 : 0,
    statusStackBonus: spec.rank >= 4 ? 1 : 0,
    isMaxRank: spec.unlocksApexEffect,
    resourceCostBonusPct: spec.resourceCostBonusPct,
    resourceCostMultiplier: spec.resourceCostMultiplier,
    scaledResourceCost: getScaledSkillResourceCost(effectiveBaseCost, spec.rank),
    isApex: spec.unlocksApexEffect,
  };
}

export function getRankedSkillDefinition(
  skill: SkillDefinition,
  rawRank?: number | null
): SkillDefinition {
  const metrics = getSkillSoulPotencyMetrics(skill.resourceCost, rawRank);
  if (metrics.rank <= MIN_SKILL_RANK) {
    return skill;
  }

  return {
    ...skill,
    powerMultiplier:
      skill.powerMultiplier > 0
        ? Number((skill.powerMultiplier * metrics.potencyMultiplier).toFixed(4))
        : skill.powerMultiplier,
    resourceCost: metrics.scaledResourceCost,
    wardGainPct:
      skill.wardGainPct && skill.wardGainPct > 0
        ? Number((skill.wardGainPct * metrics.potencyMultiplier).toFixed(4))
        : skill.wardGainPct,
    healPct:
      skill.healPct && skill.healPct > 0
        ? Number((skill.healPct * metrics.potencyMultiplier).toFixed(4))
        : skill.healPct,
  };
}
