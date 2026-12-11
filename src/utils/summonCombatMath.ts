export interface SummonSplitUnit {
  uid: string;
  specId: string;
  name: string;
  hp: number;
  maxHp: number;
  guardSharePct: number;
}

export interface SummonSplitUnitOutcome {
  uid: string;
  name: string;
  specId: string;
  absorbed: number;
  selfDamage: number;
  survived: boolean;
  endured: boolean;
  nextHp: number;
  maxHp: number;
}

export interface SummonDamageSplitResult<T extends SummonSplitUnit = SummonSplitUnit> {
  remainingHeroDamage: number;
  totalAbsorbed: number;
  nextSummons: T[];
  outcomes: SummonSplitUnitOutcome[];
  slainSummons: T[];
  enduredSummons: T[];
}

export interface SummonDamageSplitOptions<T extends SummonSplitUnit = SummonSplitUnit> {
  incomingDamage: number;
  summons: T[];
  heroDef?: number;
  isNecroSovereign?: boolean;
  /** Maximum total fraction of incoming damage that active summons can absorb together (default 0.48). */
  maxTotalSharePct?: number;
  /** Minimum per-summon guard share fallback if a summon has 0 guardSharePct (default 0.10). */
  minPerSummonSharePct?: number;
  /** Minimum hero residual damage floor when incomingDamage > 0 (default 1). */
  minHeroResidualDamage?: number;
}

/**
 * Splits incoming enemy damage proportionally across ALL active living summons
 * based on each summon's `guardSharePct`, deducts the absorbed total from the hero's
 * incoming damage, and applies damage cleanly to each summon's HP (respecting
 * Ancestral Spirit Stag's Endure passive and Necro-Sovereign Abyssal Abomination's DEF mitigation).
 */
export function resolveSummonDamageSplit<T extends SummonSplitUnit>({
  incomingDamage,
  summons,
  heroDef = 0,
  isNecroSovereign = false,
  maxTotalSharePct = 0.48,
  minPerSummonSharePct = 0.1,
  minHeroResidualDamage = 1,
}: SummonDamageSplitOptions<T>): SummonDamageSplitResult<T> {
  const safeIncoming = Math.max(0, Math.round(incomingDamage));
  if (safeIncoming < 2 || summons.length === 0) {
    return {
      remainingHeroDamage: safeIncoming,
      totalAbsorbed: 0,
      nextSummons: summons,
      outcomes: [],
      slainSummons: [],
      enduredSummons: [],
    };
  }

  // Every living summon contributes its guardSharePct (with a safe floor so no active summon ignores incoming hits)
  const weights = summons.map((c) => Math.max(minPerSummonSharePct, c.guardSharePct || 0));
  const rawWeightSum = weights.reduce((acc, w) => acc + w, 0);
  if (rawWeightSum <= 0) {
    return {
      remainingHeroDamage: safeIncoming,
      totalAbsorbed: 0,
      nextSummons: summons,
      outcomes: [],
      slainSummons: [],
      enduredSummons: [],
    };
  }

  const effectiveTotalShare = Math.min(maxTotalSharePct, rawWeightSum);
  const maxAbsorbableFromHero = Math.max(0, safeIncoming - minHeroResidualDamage);
  const targetTotalSplit = Math.min(
    maxAbsorbableFromHero,
    Math.max(1, Math.round(safeIncoming * effectiveTotalShare))
  );

  if (targetTotalSplit <= 0) {
    return {
      remainingHeroDamage: safeIncoming,
      totalAbsorbed: 0,
      nextSummons: summons,
      outcomes: [],
      slainSummons: [],
      enduredSummons: [],
    };
  }

  // Distribute targetTotalSplit proportionally across all summons (with remainder assigned to highest-weight summons)
  const allocations = weights.map((w) => Math.floor((targetTotalSplit * w) / rawWeightSum));
  let remainder = targetTotalSplit - allocations.reduce((acc, a) => acc + a, 0);
  if (remainder > 0) {
    const order = weights
      .map((w, idx) => ({ idx, w, hp: summons[idx].hp }))
      .sort((a, b) => b.w - a.w || b.hp - a.hp);
    for (let i = 0; i < order.length && remainder > 0; i++) {
      allocations[order[i].idx] += 1;
      remainder -= 1;
    }
  }

  // If any summon cannot absorb its full slice due to low HP, spill leftover capacity to other living summons
  let overflow = 0;
  const clampedAbsorb = allocations.map((alloc, idx) => {
    const cap = Math.max(0, summons[idx].hp);
    if (alloc > cap) {
      overflow += alloc - cap;
      return cap;
    }
    return alloc;
  });

  if (overflow > 0) {
    const order = weights
      .map((w, idx) => ({ idx, w }))
      .sort((a, b) => b.w - a.w);
    for (const { idx } of order) {
      if (overflow <= 0) break;
      const spare = Math.max(0, summons[idx].hp - clampedAbsorb[idx]);
      if (spare > 0) {
        const take = Math.min(spare, overflow);
        clampedAbsorb[idx] += take;
        overflow -= take;
      }
    }
  }

  let totalAbsorbed = 0;
  const nextSummons: T[] = [];
  const outcomes: SummonSplitUnitOutcome[] = [];
  const slainSummons: T[] = [];
  const enduredSummons: T[] = [];

  for (let idx = 0; idx < summons.length; idx++) {
    const comp = summons[idx];
    const absorbed = clampedAbsorb[idx];
    if (absorbed <= 0) {
      nextSummons.push(comp);
      continue;
    }

    totalAbsorbed += absorbed;

    const selfDamage =
      isNecroSovereign && comp.specId === 'abyssal_abomination'
        ? Math.max(
            1,
            Math.round(absorbed * (1 - Math.min(0.65, heroDef / Math.max(100, heroDef + 180))))
          )
        : absorbed;

    const rawNextHp = comp.hp - selfDamage;
    if (rawNextHp <= 0) {
      if (comp.specId === 'ancestral_spirit_stag') {
        const enduredHp = Math.max(12, Math.round(comp.maxHp * 0.35));
        const updatedComp = { ...comp, hp: enduredHp };
        nextSummons.push(updatedComp);
        enduredSummons.push(updatedComp);
        outcomes.push({
          uid: comp.uid,
          name: comp.name,
          specId: comp.specId,
          absorbed,
          selfDamage,
          survived: true,
          endured: true,
          nextHp: enduredHp,
          maxHp: comp.maxHp,
        });
      } else {
        slainSummons.push(comp);
        outcomes.push({
          uid: comp.uid,
          name: comp.name,
          specId: comp.specId,
          absorbed,
          selfDamage,
          survived: false,
          endured: false,
          nextHp: 0,
          maxHp: comp.maxHp,
        });
      }
    } else {
      const updatedComp = { ...comp, hp: rawNextHp };
      nextSummons.push(updatedComp);
      outcomes.push({
        uid: comp.uid,
        name: comp.name,
        specId: comp.specId,
        absorbed,
        selfDamage,
        survived: true,
        endured: false,
        nextHp: rawNextHp,
        maxHp: comp.maxHp,
      });
    }
  }

  const remainingHeroDamage = Math.max(minHeroResidualDamage, safeIncoming - totalAbsorbed);

  return {
    remainingHeroDamage,
    totalAbsorbed,
    nextSummons,
    outcomes,
    slainSummons,
    enduredSummons,
  };
}
