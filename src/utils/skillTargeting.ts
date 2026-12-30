import type { SkillDefinition } from '../data/classData';
import type { SkillTargetingMode } from '../types/game';

export interface SkillTargetingProfile {
  mode: SkillTargetingMode;
  /** Short, crisp pill/badge text shown on skill buttons & cards (e.g., 'Single', 'Cleave', 'AoE', '3× Hit', 'Chain (3)') */
  shortTag: string;
  /** Scannable tooltip summary describing how hits distribute in multi-enemy encounters */
  tooltipLine: string;
  /** Number of discrete strikes per cast (each hit rolls crit/dodge/on-hit independently) */
  hitCount: number;
  /** Fraction of primary damage splashed onto other living foes for 'cleave' */
  splashPct: number;
  /** Total enemies struck for 'chain' (primary + bounces) */
  chainTargets: number;
  /** Damage retention factor per bounce for 'chain' (e.g., 0.72 = 72% then 52%) */
  chainDecayPct: number;
  /** Damage multiplier applied to secondary targets for 'aoe' (keeps single-target strong vs bosses) */
  aoeScale: number;
  /** Whether a multi-hit barrage distributes extra strikes randomly across living enemies */
  randomMultiTarget: boolean;
  /** Accent CSS classes for clean, readable badge styling */
  badgeClasses: string;
  /** High-contrast accent hex for tooltips/highlights */
  accentHex: string;
}

interface CuratedSkillTargetingOverride {
  mode: SkillTargetingMode;
  hitCount?: number;
  splashPct?: number;
  chainTargets?: number;
  chainDecayPct?: number;
  aoeScale?: number;
  randomMultiTarget?: boolean;
}

/**
 * Curated multi-target & multi-hit roster across every class so single-target skills remain
 * premier boss killers while Cleave, AoE, Barrage (Multi-Hit), and Chain shine against 2–4 adds.
 */
const CURATED_SKILL_TARGETING: Record<string, CuratedSkillTargetingOverride> = {
  // === WARRIOR ===
  warrior_bone_crusher_slam: { mode: 'aoe', aoeScale: 0.85 },
  warrior_hamstring_cleave: { mode: 'cleave', splashPct: 0.6 },
  warrior_gouging_rend: { mode: 'multi_hit', hitCount: 2 },
  warrior_red_mist_whirlwind: { mode: 'aoe', aoeScale: 0.9 },
  warrior_relentless_tackle: { mode: 'aoe', aoeScale: 0.84 },

  // === OMNIMANCER (MAGE) ===
  omnimancer_cinder_lance: { mode: 'multi_hit', hitCount: 2 },
  omnimancer_riptide_surge: { mode: 'aoe', aoeScale: 0.84 },
  omnimancer_fulmination_arc: { mode: 'chain', chainTargets: 3, chainDecayPct: 0.74 },
  omnimancer_convection_nova: { mode: 'aoe', aoeScale: 0.85 },
  omnimancer_glacial_monsoon: { mode: 'aoe', aoeScale: 0.85 },
  omnimancer_supercell_tempest: { mode: 'aoe', aoeScale: 0.88 },
  omnimancer_cataclysmic_confluence: { mode: 'aoe', aoeScale: 0.92 },

  // === ROGUE ===
  rogue_viper_injector: { mode: 'multi_hit', hitCount: 2 },
  rogue_serrated_hamstring: { mode: 'cleave', splashPct: 0.5 },
  rogue_cross_cut_flurry: { mode: 'multi_hit', hitCount: 3 },
  rogue_alchemical_detonation: { mode: 'aoe', aoeScale: 0.82 },
  rogue_masterminds_execution: { mode: 'multi_hit', hitCount: 2 },

  // === WARDEN ===
  warden_earthen_briars: { mode: 'aoe', aoeScale: 0.8 },
  warden_primal_pack_volley: { mode: 'multi_hit', hitCount: 3, randomMultiTarget: true },
  warden_tidal_stag_surge: { mode: 'chain', chainTargets: 3, chainDecayPct: 0.72 },
  warden_tectonic_crag: { mode: 'aoe', aoeScale: 0.86 },

  // === MONK ===
  monk_cyclone_palm: { mode: 'multi_hit', hitCount: 3 },
  monk_avalanche_heel: { mode: 'aoe', aoeScale: 0.84 },
  monk_thunderclap_fist: { mode: 'aoe', aoeScale: 0.86 },
  monk_four_element_palm_cataclysm: { mode: 'aoe', aoeScale: 0.9 },

  // === SHADOWMANCER ===
  shadowmancer_rift_edge_slash: { mode: 'aoe', aoeScale: 0.84 },
  shadowmancer_abyssal_tether: { mode: 'chain', chainTargets: 3, chainDecayPct: 0.75 },
  shadowmancer_nether_wraith_volley: { mode: 'multi_hit', hitCount: 3, randomMultiTarget: true },
  shadowmancer_astral_cataclysm: { mode: 'aoe', aoeScale: 0.9 },

  // === SWORD-DANCER ===
  sd_atom_split: { mode: 'aoe', aoeScale: 0.9 },
  sd_starfall_flourish: { mode: 'chain', chainTargets: 3, chainDecayPct: 0.75 },
  sd_astral_armory_volley: { mode: 'multi_hit', hitCount: 4, randomMultiTarget: true },
  sd_sanguine_blade_waltz: { mode: 'multi_hit', hitCount: 3 },
  sd_sovereign_star_tempest: { mode: 'aoe', aoeScale: 0.92 },

  // === BLOOD MAGE ===
  bm_scarlet_mist: { mode: 'aoe', aoeScale: 1.0 },

  // === EXORCIST ===
  exorcist_brimstone_flare: { mode: 'aoe', aoeScale: 0.84 },
  exorcist_ironbound_chain: { mode: 'chain', chainTargets: 3, chainDecayPct: 0.76 },
  exorcist_silver_dusted_shot: { mode: 'multi_hit', hitCount: 2 },
  exorcist_rite_of_banishment: { mode: 'aoe', aoeScale: 0.86 },

  // === SKALD ===
  skald_crescendo: { mode: 'multi_hit', hitCount: 4 },
  skald_thunder_drum: { mode: 'aoe', aoeScale: 0.85 },
  skald_valkyrie_cleave: { mode: 'cleave', splashPct: 0.55 },
};

const MODE_VISUALS: Record<
  SkillTargetingMode,
  { badgeClasses: string; accentHex: string }
> = {
  single: {
    badgeClasses: 'bg-slate-800/90 text-slate-200 border-slate-600/80',
    accentHex: '#cbd5e1',
  },
  cleave: {
    badgeClasses: 'bg-amber-950/90 text-amber-200 border-amber-500/70',
    accentHex: '#fbbf24',
  },
  aoe: {
    badgeClasses: 'bg-rose-950/90 text-rose-200 border-rose-500/75',
    accentHex: '#fb7185',
  },
  multi_hit: {
    badgeClasses: 'bg-sky-950/90 text-sky-200 border-sky-500/75',
    accentHex: '#38bdf8',
  },
  chain: {
    badgeClasses: 'bg-violet-950/90 text-violet-200 border-violet-500/75',
    accentHex: '#c084fc',
  },
};

function buildProfile(
  mode: SkillTargetingMode,
  opts: {
    hitCount?: number;
    splashPct?: number;
    chainTargets?: number;
    chainDecayPct?: number;
    aoeScale?: number;
    randomMultiTarget?: boolean;
  }
): SkillTargetingProfile {
  const hitCount = Math.max(1, Math.round(opts.hitCount ?? 1));
  const splashPct = opts.splashPct ?? 0.55;
  const chainTargets = Math.max(2, Math.round(opts.chainTargets ?? 3));
  const chainDecayPct = opts.chainDecayPct ?? 0.72;
  const aoeScale = opts.aoeScale ?? 0.85;
  const randomMultiTarget = Boolean(opts.randomMultiTarget);
  const visuals = MODE_VISUALS[mode];

  switch (mode) {
    case 'cleave':
      return {
        mode,
        shortTag: 'Cleave',
        tooltipLine: `Full damage to primary target + ${Math.round(splashPct * 100)}% splash to all other living enemies in the fight.`,
        hitCount: 1,
        splashPct,
        chainTargets: 1,
        chainDecayPct: 1,
        aoeScale: splashPct,
        randomMultiTarget: false,
        ...visuals,
      };
    case 'aoe':
      return {
        mode,
        shortTag: 'AoE',
        tooltipLine: `Hits all living enemies (${Math.round(aoeScale * 100)}% power vs secondary foes) with elemental/status synergy.`,
        hitCount: 1,
        splashPct: aoeScale,
        chainTargets: 4,
        chainDecayPct: 1,
        aoeScale,
        randomMultiTarget: false,
        ...visuals,
      };
    case 'multi_hit':
      return {
        mode,
        shortTag: `${hitCount}× Hit`,
        tooltipLine: randomMultiTarget
          ? `Barrage of ${hitCount} rapid strikes across living enemies — each hit rolls crit & on-hit triggers.`
          : `Strikes target ${hitCount} times in sequence — each hit independently rolls crit, parry & on-hit triggers.`,
        hitCount,
        splashPct: 0,
        chainTargets: 1,
        chainDecayPct: 1,
        aoeScale: 1,
        randomMultiTarget,
        ...visuals,
      };
    case 'chain':
      return {
        mode,
        shortTag: `Chain (${chainTargets})`,
        tooltipLine: `Jumps from primary target to up to ${chainTargets - 1} other enemies (${Math.round(chainDecayPct * 100)}% dmg per bounce).`,
        hitCount: 1,
        splashPct: chainDecayPct,
        chainTargets,
        chainDecayPct,
        aoeScale: chainDecayPct,
        randomMultiTarget: false,
        ...visuals,
      };
    case 'single':
    default:
      return {
        mode: 'single',
        shortTag: 'Single',
        tooltipLine: 'Focused single-target strike with full multiplier — excels against bosses & elites.',
        hitCount: 1,
        splashPct: 0,
        chainTargets: 1,
        chainDecayPct: 1,
        aoeScale: 1,
        randomMultiTarget: false,
        ...MODE_VISUALS.single,
      };
  }
}

/**
 * Resolves the canonical multi-target / multi-hit profile for any skill in the game.
 * Pure support/self-buff/ward/morph/stance skills with powerMultiplier === 0 still return
 * a clean Single/Self profile without triggering erroneous splash hits.
 */
export function resolveSkillTargetingProfile(skill: SkillDefinition): SkillTargetingProfile {
  // 1. Explicit fields on SkillDefinition take highest priority
  if (skill.targetMode) {
    return buildProfile(skill.targetMode, {
      hitCount: skill.hitCount,
      splashPct: skill.cleaveSplashPct ?? skill.splashSecondaryPct,
      chainTargets: skill.chainTargets,
      chainDecayPct: skill.chainDecayPct,
      aoeScale: skill.aoeDamageScale ?? skill.splashSecondaryPct,
      randomMultiTarget: skill.randomMultiTarget,
    });
  }

  // 2. Curated class catalog mapping
  const curated = CURATED_SKILL_TARGETING[skill.id];
  if (curated) {
    return buildProfile(curated.mode, {
      hitCount: curated.hitCount ?? skill.hitCount,
      splashPct: curated.splashPct ?? skill.splashSecondaryPct,
      chainTargets: curated.chainTargets,
      chainDecayPct: curated.chainDecayPct,
      aoeScale: curated.aoeScale ?? skill.splashSecondaryPct,
      randomMultiTarget: curated.randomMultiTarget,
    });
  }

  // Non-damaging utility skills stay clean Single
  if (skill.powerMultiplier <= 0) {
    return buildProfile('single', {});
  }

  // 3. Infer cleanly from existing skill metadata (shop, specialisation, beast morph, or modded skills)
  if ((skill.hitCount ?? 1) >= 2) {
    const lowerName = skill.name.toLowerCase();
    const isBarrage =
      lowerName.includes('volley') ||
      lowerName.includes('barrage') ||
      lowerName.includes('rain') ||
      lowerName.includes('storm');
    return buildProfile('multi_hit', {
      hitCount: skill.hitCount,
      randomMultiTarget: isBarrage,
    });
  }

  if (typeof skill.splashSecondaryPct === 'number' && skill.splashSecondaryPct > 0) {
    if (skill.splashSecondaryPct >= 0.78) {
      return buildProfile('aoe', { aoeScale: Math.min(0.95, skill.splashSecondaryPct) });
    }
    return buildProfile('cleave', { splashPct: skill.splashSecondaryPct });
  }

  const lower = `${skill.name} ${skill.description}`.toLowerCase();
  if (lower.includes('chain') || lower.includes('arc lightning') || lower.includes('ricochet')) {
    return buildProfile('chain', { chainTargets: 3, chainDecayPct: 0.72 });
  }
  if (
    lower.includes('whirlwind') ||
    lower.includes('nova') ||
    lower.includes('tempest') ||
    lower.includes('cataclysm') ||
    lower.includes('monsoon') ||
    lower.includes('all enemies') ||
    lower.includes('all opponents') ||
    lower.includes('detonation') ||
    lower.includes('shockwave')
  ) {
    return buildProfile('aoe', { aoeScale: 0.84 });
  }
  if (
    skill.skillKind !== 'spell' &&
    (lower.includes('cleave') || lower.includes('sweeping') || lower.includes('arcing slash'))
  ) {
    return buildProfile('cleave', { splashPct: 0.55 });
  }
  if (lower.includes('flurry') || lower.includes('barrage') || lower.includes('volley')) {
    return buildProfile('multi_hit', { hitCount: 3, randomMultiTarget: lower.includes('volley') });
  }

  return buildProfile('single', {});
}

/**
 * Computes per-hit damage scalar for multi-hit skills so total expected damage stays balanced
 * while each hit rolls crit, dodge/parry, and on-hit triggers cleanly.
 * Note: skills that already declare `hitCount` in their base catalog have their `powerMultiplier`
 * balanced around total or per-hit output; curated upgrades scale gently so 2x/3x/4x hits feel punchy
 * without inflating single-target DPS beyond boss balance.
 */
export function getPerHitDamageScalar(skill: SkillDefinition, profile: SkillTargetingProfile): number {
  if (profile.mode !== 'multi_hit' || profile.hitCount <= 1) return 1;
  // If the skill natively defined hitCount in the catalog, preserve its per-hit split gently
  if (typeof skill.hitCount === 'number' && skill.hitCount >= 2) {
    return Number((1.06 / profile.hitCount).toFixed(3));
  }
  // Curated multi-hit upgrade: total ~1.06x spread across N crisp hits (strong with on-hit/crit synergy)
  return Number((1.06 / profile.hitCount).toFixed(3));
}

export interface SkillAttackTypeDisplay {
  tag: string;
  label: string;
  badgeClass: string;
  tooltipLine: string;
}

/**
 * Returns a consistent, user-facing Attack Type label & badge style for all skill selection UIs
 * (Combat Bar, Skill Loadout, Spell Shop / Crafting, Encyclopedia, and Arena buttons).
 */
export function getSkillAttackTypeDisplay(skill: SkillDefinition): SkillAttackTypeDisplay {
  if (skill.summon && skill.powerMultiplier <= 0) {
    return {
      tag: 'Summon',
      label: 'Summon',
      badgeClass: 'bg-emerald-950/90 text-emerald-200 border-emerald-500/75',
      tooltipLine: 'Summons an allied companion into battle to fight alongside you.',
    };
  }
  if (skill.powerMultiplier <= 0) {
    const isDefensive = Boolean(skill.wardDamageAbsorbPct || skill.wardGainPct || skill.selfBuff === 'ironwall');
    return {
      tag: isDefensive ? 'Defense' : 'Support',
      label: isDefensive ? 'Defensive' : 'Support',
      badgeClass: isDefensive
        ? 'bg-sky-950/90 text-sky-200 border-sky-400/75'
        : 'bg-cyan-950/90 text-cyan-200 border-cyan-500/75',
      tooltipLine: isDefensive
        ? 'Defensive Ward, Barrier, and Mitigation rite.'
        : 'Non-damaging Healing, Stance, Buff, or Cleansing utility action.',
    };
  }
  const profile = resolveSkillTargetingProfile(skill);
  const rolePrefix =
    skill.craftedComponents?.inscriptionId === 'inscr_defensive'
      ? 'Defensive · '
      : skill.craftedComponents?.inscriptionId === 'inscr_support'
        ? 'Support · '
        : '';
  switch (profile.mode) {
    case 'cleave':
      return {
        tag: profile.shortTag,
        label: `${rolePrefix}Cleave`,
        badgeClass: profile.badgeClasses,
        tooltipLine: profile.tooltipLine,
      };
    case 'aoe':
      return {
        tag: profile.shortTag,
        label: `${rolePrefix}AoE`,
        badgeClass: profile.badgeClasses,
        tooltipLine: profile.tooltipLine,
      };
    case 'multi_hit':
      return {
        tag: profile.shortTag,
        label: `${rolePrefix}${profile.hitCount}× Multi-Hit`,
        badgeClass: profile.badgeClasses,
        tooltipLine: profile.tooltipLine,
      };
    case 'chain':
      return {
        tag: profile.shortTag,
        label: `${rolePrefix}Chain (${profile.chainTargets})`,
        badgeClass: profile.badgeClasses,
        tooltipLine: profile.tooltipLine,
      };
    case 'single':
    default:
      return {
        tag: profile.shortTag,
        label: `${rolePrefix}Single-Target`,
        badgeClass: profile.badgeClasses,
        tooltipLine: profile.tooltipLine,
      };
  }
}

