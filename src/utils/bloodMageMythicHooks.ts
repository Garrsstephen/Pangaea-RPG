import type { ActiveStatusEffect } from '../data/combatData';
import type { PersistedBloodMageSelfBleed } from '../types/game';

/**
 * Splits a Blood Mage skill's HP cost evenly across 3 turns for The Phlebotomist's Ledger.
 * Guarantees the sum of all 3 ticks equals `totalHpCost` without dropping below 0.
 */
export function splitHpCostIntoThreeTicks(totalHpCost: number): number[] {
  const safeCost = Math.max(0, Math.round(totalHpCost));
  if (safeCost <= 0) return [0, 0, 0];
  const base = Math.floor(safeCost / 3);
  const rem = safeCost % 3;
  return [
    base + (rem > 0 ? 1 : 0),
    base + (rem > 1 ? 1 : 0),
    base,
  ];
}

/**
 * Converts a Blood Mage skill HP cost into a 3-turn self-Bleed entry,
 * merging cleanly with any active Bloodletting or Ledger self-Bleed stacks.
 */
export function mergeBloodMageLedgerSelfBleed(
  prevList: ActiveStatusEffect[],
  hpCost: number,
  potencyLevel: number
): ActiveStatusEffect[] {
  const ticks = splitHpCostIntoThreeTicks(hpCost);
  const existing = prevList.find((s) => s.id === 'bleeding');
  const others = prevList.filter((s) => s.id !== 'bleeding');
  const prevTicks = existing?.ledgerConvertedTicks ?? [];
  const mergedTicks = [0, 1, 2].map((i) => (prevTicks[i] ?? 0) + (ticks[i] ?? 0));
  const nextEntry: ActiveStatusEffect = {
    id: 'bleeding',
    turnsLeft: Math.max(existing?.turnsLeft ?? 0, 3),
    potencyLevel: Math.max(existing?.potencyLevel ?? potencyLevel, potencyLevel),
    stacks: Math.max(1, existing?.stacks ?? 1),
    isBloodMageBleed: true,
    bloodlettingStacks: existing?.bloodlettingStacks ?? 0,
    ledgerConvertedTicks: mergedTicks,
  };
  return [...others, nextEntry];
}

/**
 * Compound Hemorrhage (+8% tick damage per active Bleed stack on target).
 */
export function computePhlebotomistBleedTickMultiplier(stacks: number): number {
  return 1 + 0.08 * Math.max(1, stacks);
}

/**
 * Checks whether the Blood Mage currently has an active self-Bleed effect.
 */
export function hasActiveBloodMageSelfBleed(
  heroStatuses: ActiveStatusEffect[],
  isBloodMage: boolean
): boolean {
  if (!isBloodMage) return false;
  return heroStatuses.some(
    (s) => s.id === 'bleeding' && s.turnsLeft > 0 && (s.isBloodMageBleed || isBloodMage)
  );
}

/**
 * Shared Vein trade-off: -30% incoming healing efficiency while Blood Mage has an active self-Bleed.
 */
export function computeWeepingMartyrHealMultiplier(
  hasWeepingMartyr: boolean,
  heroStatuses: ActiveStatusEffect[],
  isBloodMage: boolean
): number {
  if (!hasWeepingMartyr) return 1;
  return hasActiveBloodMageSelfBleed(heroStatuses, isBloodMage) ? 0.7 : 1;
}

/**
 * Serializes active Blood Mage self-Bleed for cross-battle persistence (The Phlebotomist's Ledger).
 */
export function extractPersistedBloodMageSelfBleed(
  heroStatuses: ActiveStatusEffect[],
  isBloodMage: boolean
): PersistedBloodMageSelfBleed | null {
  if (!isBloodMage) return null;
  const bleed = heroStatuses.find((s) => s.id === 'bleeding' && s.turnsLeft > 0);
  if (!bleed) return null;
  return {
    turnsLeft: bleed.turnsLeft,
    potencyLevel: bleed.potencyLevel,
    stacks: Math.max(1, bleed.stacks ?? 1),
    isBloodMageBleed: true,
    bloodlettingStacks: bleed.bloodlettingStacks,
    ledgerConvertedTicks: bleed.ledgerConvertedTicks ? [...bleed.ledgerConvertedTicks] : undefined,
  };
}

/**
 * Restores a persisted Blood Mage self-Bleed status into CombatArena state on battle start.
 */
export function restoreBloodMageSelfBleedStatus(
  persisted?: PersistedBloodMageSelfBleed | null
): ActiveStatusEffect[] {
  if (!persisted || persisted.turnsLeft <= 0) return [];
  return [
    {
      id: 'bleeding',
      turnsLeft: persisted.turnsLeft,
      potencyLevel: persisted.potencyLevel,
      stacks: Math.max(1, persisted.stacks ?? 1),
      isBloodMageBleed: true,
      bloodlettingStacks: persisted.bloodlettingStacks,
      ledgerConvertedTicks: persisted.ledgerConvertedTicks
        ? [...persisted.ledgerConvertedTicks]
        : undefined,
    },
  ];
}
