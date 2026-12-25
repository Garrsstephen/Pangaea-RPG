import type {
  ClassAscensionId,
  DruidFormId,
  HeroBuildState,
  MonkMasteryBranchId,
  MonkStanceId,
  SkillTargetingMode,
  SwordDancerMasteryBranchId,
} from '../types/game';
import { isSkillForbiddenByAscension } from './ascensionData';
import type { SkillTravelArchetype } from '../utils/unifiedSkillTravel';
import { EXCLUSIVE_SKILL_CATALOG, LEGACY_SKILL_ID_ALIASES } from './lineageSkillCatalog';

export type SkillTacticalRole =
  | 'builder'
  | 'primer'
  | 'finisher'
  | 'control'
  | 'ward_sustain'
  | 'summon'
  | 'stance_tempo';

export type ArchetypeId =
  | 'warrior'
  | 'mage'
  | 'rogue'
  | 'warden'
  | 'shadowmancer'
  | 'monk'
  | 'sword_dancer'
  | 'blood_mage'
  | 'exorcist'
  | 'skald';

export const ARCHETYPE_DISPLAY_NAMES: Record<ArchetypeId, string> = {
  warrior: 'Warrior',
  mage: 'Omnimancer',
  rogue: 'Rogue',
  warden: 'Warden',
  shadowmancer: 'Shadowmancer',
  monk: 'Monk',
  sword_dancer: 'Sword-Dancer',
  blood_mage: 'Blood Mage',
  exorcist: 'Exorcist',
  skald: 'Skald',
};

export function getArchetypeDisplayName(archetype: ArchetypeId): string {
  return ARCHETYPE_DISPLAY_NAMES[archetype] ?? 'Warrior';
}

/**
 * Normalizes legacy or display class strings (including `"Mage"`, `"Omnimancer"`,
 * `"Blood Mage"`, `"Sword-Dancer"`) to canonical internal `ArchetypeId` keys
 * without breaking existing saves, gear restrictions, or Firestore records.
 */
export function normalizeArchetypeId(
  raw: unknown,
  fallback: ArchetypeId = 'warrior'
): ArchetypeId {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!cleaned) return fallback;
  if (cleaned === 'mage' || cleaned === 'omnimancer') return 'mage';
  if (cleaned === 'blood_mage' || cleaned === 'bloodmage') return 'blood_mage';
  if (cleaned === 'sword_dancer' || cleaned === 'sworddancer') return 'sword_dancer';
  if (cleaned === 'exorcist' || cleaned === 'occult_banisher') return 'exorcist';
  if (cleaned === 'skald' || cleaned === 'rhymer' || cleaned === 'master_skald') return 'skald';
  if (
    cleaned === 'warrior' ||
    cleaned === 'rogue' ||
    cleaned === 'warden' ||
    cleaned === 'shadowmancer' ||
    cleaned === 'monk'
  ) {
    return cleaned;
  }
  return fallback;
}
export type ElementType = 'physical' | 'fire' | 'water' | 'storm' | 'earth' | 'wind' | 'blood' | 'curse' | 'astral';
export type StatusEffectId =
  | 'cursed'
  | 'burning'
  | 'drenched'
  | 'oiled'
  | 'bleeding'
  | 'maimed'
  | 'venom'
  | 'stunned'
  | 'suspended'
  | 'slowed'
  | 'shielded'
  | 'blind'
  | 'armor_break';

export type CombatStatKey = 'atk' | 'mag' | 'def' | 'spd' | 'crit';
export type ModifierDurationType = 'temp' | 'permanent';

export const MAX_ACTIVE_SUMMONS = 3;

export interface StatModifierSpec {
  id: string;
  target: 'self' | 'enemy';
  stat: CombatStatKey | 'all';
  direction: 'up' | 'down';
  durationType: ModifierDurationType;
  pct: number;
  turns?: number;
  chance?: number;
}

export interface SummonAiSkillSpec {
  id: string;
  name: string;
  roleTag: 'assault' | 'execute' | 'bolster' | 'detonate' | 'afflict';
  powerMult: number;
  elementOverride?: ElementType;
  healHeroPct?: number;
  wardGainPct?: number;
  bonusStatus?: StatusEffectId;
  /** Fraction of target's HP drained per hit, healing the Blood Mage (e.g. 0.05 = 5% target HP) */
  syphonTargetHpPct?: number;
  /** Grants +15% Critical Strike Chance (one-up) to all active summoned creatures and the player */
  critOneUpAllSummonsAndHero?: boolean;
  /** Spectral/Ghost summons can directly grant a temporary/permanent stat buff to the hero */
  selfBuffStatMod?: StatModifierSpec;
  /** Grants Shadow Combo stacks to the hero when activated */
  grantComboStacks?: number;
}

export interface SummonCompanionSpec {
  id: string;
  name: string;
  sprite: string;
  element: ElementType;
  role: 'striker' | 'guardian' | 'mystic';
  powerMultiplier: number;
  maxHpPct: number;
  durationTurns: number;
  /** Companion persists permanently across turns until slain or dismissed */
  permanentUntilSlain?: boolean;
  guardSharePct: number;
  statusOnHit?: { id: StatusEffectId; chance: number };
  auraStat?: { stat: CombatStatKey; pct: number };
  /** Passive flat CRIT chance % granted to all active summoned creatures while alive */
  summonCritBonusPct?: number;
  spawnCount?: 1 | 2;
  aiToolkit?: SummonAiSkillSpec[];
}

export interface PackCommandSpec {
  perSummonBonusPct: number;
  triggersExtraVolley?: boolean;
  healSummonsPct?: number;
  extendDurationTurns?: number;
}

export interface CombatStyleSpec {
  styleName: string;
  upsideLabel: string;
  downsideLabel: string;
  recoilHpPct?: number;
}

export interface PactSacrificeSpec {
  mode: 'single_oldest' | 'all';
  damagePerSummonMultiplier: number;
  hpRatioBonusPct?: number;
  wardGainPct?: number;
  healPct?: number;
  bonusStatus?: StatusEffectId;
}

export interface SkillDefinition {
  id: string;
  name: string;
  archetype: ArchetypeId | 'universal';
  /** Specialized class affinity list when a shop offering uses archetype 'universal'. */
  allowedArchetypes?: ArchetypeId[];
  tierUnlock: number;
  levelReq?: number;
  milestoneId: string;
  resourceCost: number;
  resourceLabel: string;
  element: ElementType;
  secondaryElement?: ElementType;
  powerMultiplier: number;
  appliesStatus?: StatusEffectId;
  statusChance?: number;
  secondaryStatus?: {
    id: StatusEffectId;
    chance: number;
  };
  statModifiers?: StatModifierSpec[];
  combatStyle?: CombatStyleSpec;
  hitCount?: number;
  shredDefPct?: number;
  critCascadeBonusPct?: number;
  summon?: SummonCompanionSpec;
  packCommand?: PackCommandSpec;
  pactSacrifice?: PactSacrificeSpec;
  selfBuff?: 'ironwall' | 'eclipse_ward' | 'shadow_evade' | 'wind_veil' | 'sanguine_bloodletting' | 'mist_form';
  healPct?: number;
  /** Fraction of Max HP spent as cast cost instead of Mana/Resource (e.g. 0.08 = 8% Max HP) */
  hpCostPct?: number;
  /** Fraction of Max Ward granted to the hero when casting this skill */
  wardGainPct?: number;
  /** Percentage of incoming damage absorbed while this Ward Spell barrier is active (35-100) */
  wardDamageAbsorbPct?: number;
  /** Duration in enemy-attack turns for non-channeled Ward Spells */
  wardDurationTurns?: number;
  /** Number of channeled turns for Channeled Ward Spells (e.g. 2 for Tier 7, 3 for Tier 9) */
  channeledWardTurns?: number;
  /** Bonus flat damage equal to (Active Hero Ward * wardDamageScalePct) */
  wardDamageScalePct?: number;
  /** Bonus flat damage equal to (Hero Max HP * hpDamageScalePct) */
  hpDamageScalePct?: number;
  /** Fraction of damage dealt restored as HP */
  lifestealPct?: number;
  /** Shadowmancer Combo Builder: builds Shadow Combo stacks (+1/+2) on use/crit */
  comboBuilder?: {
    stacks: number;
    bonusOnCrit?: number;
  };
  /** Shadowmancer Combo Finisher: consumes built Shadow Combo stacks for massive crit & damage scaling */
  comboFinisher?: {
    damageBonusPctPerStack: number;
    critChancePerStack: number;
    critDamagePctPerStack: number;
  };
  /** Monk Flow & Martial flags */
  flowGain?: number;
  minFlowRequired?: number;
  consumesFlow?: boolean;
  isTrueDamage?: boolean;
  stunAtFlow?: number;
  ignoresStunResistance?: boolean;
  armorBreakOnCrit?: boolean;
  skillTag?:
    | 'quarterstaff'
    | 'unarmed'
    | 'chi'
    | 'sword_form'
    | 'shehai'
    | 'note_1'
    | 'note_2'
    | 'note_3'
    | 'note_4'
    | 'crescendo';
  /** Sword-Dancer & Ansei Spirit Blade / Counter-Parry flags */
  spiritBladeGain?: number;
  spiritBladeGainOnCritOrKill?: number;
  minSpiritBladesRequired?: number;
  consumesSpiritBlades?: number | 'all';
  detonatesWardsAndBlades?: boolean;
  triggersSpiritBladeSlashCount?: number;
  triggersSpiritBladeFollowUpOnFinalHit?: boolean;
  extraFollowUpIfTwoBlades?: boolean;
  manaRestoreFlat?: number;
  manaRestoreOnHit?: number;
  manaRestoreOnCrit?: number;
  manaRestorePerSpiritBlade?: number;
  healOnCritPct?: number;
  cleanseDebuffs?: number | 'all';
  tempEvasionBonusPct?: number;
  tempEvasionTurns?: number;
  enemyAccuracyPenaltyPct?: number;
  enemyAccuracyPenaltyTurns?: number;
  tempDamageMitigationPct?: number;
  wardOnIntScale?: number;
  wardBonusIfSpiritBladePct?: number;
  eclipseWardExplosionScale?: number;
  spellReflectPct?: number;
  damageReflectPct?: number;
  damageReflectTurns?: number;
  guaranteedCritNextAttack?: boolean;
  firstStrikeBonusPct?: number;
  bonusDmgVsCursedOrDarkPct?: number;
  bonusDmgIfWardedPct?: number;
  executeBelowHpPct?: { thresholdPct: number; bonusPct: number };
  ignoreDefPct?: number;
  armorBreakPct?: number;
  armorBreakTurns?: number;
  armorBreakIfShieldedOrDay?: boolean;
  removeEnemyBuffs?: number;
  bypassesParryAndShields?: boolean;
  scalesOffDexPlusInt?: boolean;
  scalesOffDexPlusHalfInt?: boolean;
  scalesOffIntRanged?: boolean;
  manaDrainAmt?: number;
  splashSecondaryPct?: number;
  /** Explicit multi-target / multi-hit targeting archetype */
  targetMode?: SkillTargetingMode;
  /** Cleave splash damage fraction dealt to secondary targets (e.g. 0.55 = 55%) */
  cleaveSplashPct?: number;
  /** Number of total enemies hit by a Chain skill (primary + bounces, e.g. 3) */
  chainTargets?: number;
  /** Damage multiplier retained per Chain bounce (e.g. 0.72 = 72% per jump) */
  chainDecayPct?: number;
  /** Per-target damage scalar for AoE attacks against secondary enemies */
  aoeDamageScale?: number;
  /** Whether a multi-hit barrage can randomly bounce hits across living enemies */
  randomMultiTarget?: boolean;
  grantSpiritBladeBuff?: 'blade_orbit' | 'blade_hymn' | 'astral_reign' | 'star_edge' | 'soul_awakening';
  critChanceBonus?: number;
  critDamageBonusPct?: number;
  nextAttackCritBonus?: number;
  skillKind?: 'skill' | 'spell';
  /** Risk-reward: leaves hero Exposed (+20% incoming DMG) for N turns after unleashing a massive burst */
  postBurstExposedTurns?: number;
  /** Risk-reward: requires enemy status (Bleed, Burn, Armor Break, Cursed, etc.) to unlock full damage potential */
  conditionalDebuffBonus?: {
    statuses: StatusEffectId[];
    bonusPct: number;
    label: string;
  };
  /** Spirit Warden / Necro-Sovereign persistent companion upgrade on fleeting rush skills */
  spiritCompanionSpec?: SummonCompanionSpec;
  /** Warden Shapeshifter Beast Morph target form (uses turn, fears/stuns enemy, swaps to 3-skill beast kit) */
  morphForm?: DruidFormId;
  /** Monk Stance adoption skill (Tiger-Storm, Crane-Gale, Turtle-Stone) */
  switchesStance?: MonkStanceId;
  /** Triggers Monk 2T CD Meditate Hyper-Burst */
  triggersMeditateBurst?: boolean;
  /** Plants N Rigged Shadow Decoys (Rogue Saboteur / Nightblade) */
  spawnsShadowDecoy?: number;
  /** Immediately triggers mirrored strikes from all active Shadow Decoys */
  triggersDecoys?: boolean;
  /** Adds flat % charge to Blood Mage Reave / Blood-Ward Charge gauge */
  chargesReavePct?: number;
  /** Executes Blood Mage Reave finisher at 100% Reave Charge */
  triggersReave?: boolean;
  /** Detonates Blood Mage Crimson Lord Blood-Ward at 100% Charge */
  detonatesBloodWard?: boolean;
  source?: 'class' | 'shop' | 'specialisation';
  goldCost?: number;
  inheritable: boolean;
  /** Streamlined tactical role tag for tight high-impact kits */
  tacticalRole?: SkillTacticalRole;
  /** Cooldown in combat turns after use (0 or omitted = at-will/spammable) */
  cooldownTurns?: number;
  /** Canonical travel & VFX animation archetype */
  travelArchetype?: SkillTravelArchetype;
  description: string;
}

export type Tier5BridgeNodeId =
  | 'omnimancer_sage'
  | 'martial_paragon_warlord'
  | 'shadow_stalker_nightblade'
  | 'soulweaver_astral_hierophant';

export interface Tier5BridgeCrossTarget {
  archetype: ArchetypeId;
  milestoneId: string;
  label: string;
  relationship: string;
}

export interface Tier5BridgeNode {
  id: Tier5BridgeNodeId;
  title: string;
  subtitle: string;
  archetypeGroupLabel: string;
  levelReq: number;
  accentHex: string;
  primaryArchetypes: ArchetypeId[];
  sourceMilestones: string[];
  bridgedCrossTargets: Tier5BridgeCrossTarget[];
  summary: string;
  convergenceBonus: string;
}

export const TIER5_BRIDGING_NODES: Record<Tier5BridgeNodeId, Tier5BridgeNode> = {
  omnimancer_sage: {
    id: 'omnimancer_sage',
    title: 'Sage',
    subtitle: 'Arcane Convergence Nexus',
    archetypeGroupLabel: 'Omnimancer Archetype Tree',
    levelReq: 100,
    accentHex: '#3B82F6',
    primaryArchetypes: ['mage'],
    sourceMilestones: ['mage_5'],
    bridgedCrossTargets: [
      {
        archetype: 'warden',
        milestoneId: 'warden_5',
        label: 'Tier 5 Keeper',
        relationship: 'Cross-Path Link: Channels elemental mastery into World-Tree summoning & nature wards.',
      },
      {
        archetype: 'mage',
        milestoneId: 'mage_6',
        label: 'Wizard & Shadow Weaver (T6+)',
        relationship: 'Apex Omnimancer Paths: Advances into 3-Slot Triad convergence or MAG-scaled Shadow Weaver blade arts.',
      },
    ],
    summary:
      'Every arcane mage path converges at Sage (Lv.100) before splitting into Triad Omnimancer, melee Shadow Weaver, or crossing into Keeper.',
    convergenceBonus:
      'Unlocking Sage automatically bridges Tier 5 Keeper access at Lv.100+ with zero extra Soul Shard fee.',
  },
  martial_paragon_warlord: {
    id: 'martial_paragon_warlord',
    title: 'Marshal / Blademaster',
    subtitle: 'Vanguard & Blade Convergence',
    archetypeGroupLabel: 'Warrior & Sword-Dancer Archetype Tree',
    levelReq: 100,
    accentHex: '#F97316',
    primaryArchetypes: ['warrior', 'sword_dancer'],
    sourceMilestones: ['warrior_5', 'sword_dancer_5'],
    bridgedCrossTargets: [
      {
        archetype: 'warden',
        milestoneId: 'warden_5',
        label: 'Tier 5 Keeper',
        relationship: 'Cross-Path Link: Bridges frontline bastion & Shehai blade discipline into Keeper.',
      },
      {
        archetype: 'sword_dancer',
        milestoneId: 'sword_dancer_5',
        label: 'Tier 5 Blademaster · Sword-Dancer',
        relationship: 'Sibling Blade Convergence: Links Marshal Steel (Warrior) and Blademaster Form (Sword-Dancer).',
      },
    ],
    summary:
      'All frontline paths converge at Marshal / Blademaster (Lv.100) before branching into Tier 6–10 Warlord, Sword Saint, or hybrid Keeper.',
    convergenceBonus:
      'Unlocking Marshal or Blademaster bridges Tier 5 Keeper access and links Warrior ↔ Sword-Dancer Tier 5 checkpoints.',
  },
  shadow_stalker_nightblade: {
    id: 'shadow_stalker_nightblade',
    title: 'Shadow',
    subtitle: 'Skirmisher & Twilight Convergence',
    archetypeGroupLabel: 'Rogue Archetype Tree',
    levelReq: 100,
    accentHex: '#84CC16',
    primaryArchetypes: ['rogue'],
    sourceMilestones: ['rogue_5'],
    bridgedCrossTargets: [
      {
        archetype: 'mage',
        milestoneId: 'mage_5',
        label: 'Tier 5 Sage · Shadow Weaver Link',
        relationship: 'Cross-Path Synergy: Mirrors evasion/shadow tempo into Shadow Weaver melee-MAG spellblade paths.',
      },
      {
        archetype: 'shadowmancer',
        milestoneId: 'shadowmancer_5',
        label: 'Tier 5 Channeler (Shadowmancer)',
        relationship: 'Cross-Path Link: Bridges stealth & Bleed/Venom pressure into Spectral Shadow-Combo dominion.',
      },
    ],
    summary:
      'Nightblade and Crimson Duelist skirmishers converge at Shadow (Lv.100), bridging evasion/crit mastery into Tier 6–10 Nightblade and Channeler/Sage paths.',
    convergenceBonus:
      'Unlocking Shadow bridges Tier 5 Channeler & Sage Tier 5 access at Lv.100+.',
  },
  soulweaver_astral_hierophant: {
    id: 'soulweaver_astral_hierophant',
    title: 'Keeper / Channeler / Master',
    subtitle: 'Spirit, Necromancy, Ki & Blood Nexus',
    archetypeGroupLabel: 'Warden / Shadowmancer / Monk Tree',
    levelReq: 100,
    accentHex: '#14B8A6',
    primaryArchetypes: ['warden', 'shadowmancer', 'monk', 'blood_mage'],
    sourceMilestones: ['warden_5', 'shadowmancer_5', 'monk_5'],
    bridgedCrossTargets: [
      {
        archetype: 'shadowmancer',
        milestoneId: 'shadowmancer_5',
        label: 'Tier 5 Channeler',
        relationship: 'Undead/Ghost Branch: Leads to Tier 10 Necro-Sovereign (6 Ghost/Undead servitors) or Void Channeler.',
      },
      {
        archetype: 'warden',
        milestoneId: 'warden_5',
        label: 'Tier 5 Keeper',
        relationship: 'Spirit-Beast Branch: Leads to Spirit Menagerie (6-companion army) or Primal Druid shapeshifting.',
      },
      {
        archetype: 'monk',
        milestoneId: 'monk_5',
        label: 'Tier 5 Master',
        relationship: 'Chi-Martial Branch: Leads to Eight-Limb Tri-Stance or Astral Lotus Pierce mastery.',
      },
      {
        archetype: 'blood_mage',
        milestoneId: 'blood_mage_7',
        label: 'Tier 7 Blood Acolyte (Van Helsing Covenant)',
        relationship: 'Forbidden Onward Link: Culminates at Lv.150 alongside Van Helsing’s Eastern Europe hunt into Reaver & Crimson Lord.',
      },
    ],
    summary:
      'Spirit summoning, ghost/undead necromancy, astral ki, and hemomancy converge through Keeper / Channeler / Master (Lv.100), unifying Warden, Shadowmancer, and Monk while linking onward toward Tier 7 Blood Acolyte.',
    convergenceBonus:
      'Unlocking any T5 Mystic checkpoint (Keeper, Channeler, or Master) cross-unlocks the shared Tier 5 convergence across all three.',
  },
};

export const ARCHETYPE_TO_TIER5_BRIDGE: Record<ArchetypeId, Tier5BridgeNodeId> = {
  mage: 'omnimancer_sage',
  warrior: 'martial_paragon_warlord',
  sword_dancer: 'martial_paragon_warlord',
  rogue: 'shadow_stalker_nightblade',
  warden: 'soulweaver_astral_hierophant',
  shadowmancer: 'soulweaver_astral_hierophant',
  monk: 'soulweaver_astral_hierophant',
  blood_mage: 'soulweaver_astral_hierophant',
  exorcist: 'soulweaver_astral_hierophant',
  skald: 'martial_paragon_warlord',
};

export function getTier5BridgeForArchetype(archetype: ArchetypeId): Tier5BridgeNode {
  return TIER5_BRIDGING_NODES[ARCHETYPE_TO_TIER5_BRIDGE[archetype] ?? 'martial_paragon_warlord'];
}

export function getTier5BridgedUnlocksOnMilestone(
  unlockedMilestoneId: string,
  heroLevel: number
): { milestoneId: string; archetype: ArchetypeId; label: string }[] {
  if (heroLevel < 100) return [];
  switch (unlockedMilestoneId) {
    case 'mage_5':
      return [{ archetype: 'warden', milestoneId: 'warden_5', label: 'Keeper (T5)' }];
    case 'warrior_5':
      return [
        { archetype: 'warden', milestoneId: 'warden_5', label: 'Keeper (T5)' },
        { archetype: 'sword_dancer', milestoneId: 'sword_dancer_5', label: 'Blademaster (T5)' },
      ];
    case 'sword_dancer_5':
      return [
        { archetype: 'warden', milestoneId: 'warden_5', label: 'Keeper (T5)' },
        { archetype: 'warrior', milestoneId: 'warrior_5', label: 'Marshal (T5)' },
      ];
    case 'rogue_5':
      return [
        { archetype: 'shadowmancer', milestoneId: 'shadowmancer_5', label: 'Channeler (T5)' },
        { archetype: 'mage', milestoneId: 'mage_5', label: 'Sage (T5)' },
      ];
    case 'warden_5':
      return [
        { archetype: 'shadowmancer', milestoneId: 'shadowmancer_5', label: 'Channeler (T5)' },
        { archetype: 'monk', milestoneId: 'monk_5', label: 'Master (T5)' },
      ];
    case 'shadowmancer_5':
      return [
        { archetype: 'warden', milestoneId: 'warden_5', label: 'Keeper (T5)' },
        { archetype: 'monk', milestoneId: 'monk_5', label: 'Master (T5)' },
      ];
    case 'monk_5':
      return [
        { archetype: 'warden', milestoneId: 'warden_5', label: 'Keeper (T5)' },
        { archetype: 'shadowmancer', milestoneId: 'shadowmancer_5', label: 'Channeler (T5)' },
      ];
    default:
      return [];
  }
}

export function getBridgedMilestonesForActiveClass(
  activeArchetype: ArchetypeId,
  unlockedSubClasses: string[] | undefined,
  heroLevel: number
): Set<string> {
  const bridged = new Set<string>();
  if (heroLevel < 100) return bridged;
  const unlockedSet = new Set(unlockedSubClasses ?? []);
  const activeT5 = `${activeArchetype}_5`;
  if (unlockedSet.has(activeT5)) {
    for (const target of getTier5BridgedUnlocksOnMilestone(activeT5, heroLevel)) {
      if (unlockedSet.has(target.milestoneId) || unlockedSet.has(activeT5)) {
        bridged.add(target.milestoneId);
      }
    }
  }
  for (const mId of unlockedSet) {
    const targets = getTier5BridgedUnlocksOnMilestone(mId, heroLevel);
    if (targets.some((t) => t.milestoneId === activeT5)) {
      bridged.add(mId);
    }
  }
  return bridged;
}

export function isSkillAllowedForClass(
  skill: Pick<SkillDefinition, 'archetype' | 'allowedArchetypes'>,
  activeArchetype: ArchetypeId
): boolean {
  if (skill.archetype === activeArchetype) return true;
  if (skill.archetype === 'universal') {
    return !skill.allowedArchetypes || skill.allowedArchetypes.includes(activeArchetype);
  }
  return Boolean(skill.allowedArchetypes?.includes(activeArchetype));
}

export function formatSkillAllowedClasses(
  skill: Pick<SkillDefinition, 'archetype' | 'allowedArchetypes'>
): string {
  if (skill.archetype !== 'universal') {
    return getArchetypeDisplayName(skill.archetype);
  }
  if (!skill.allowedArchetypes || skill.allowedArchetypes.length === 0) {
    return 'All Classes';
  }
  return skill.allowedArchetypes.map((id) => getArchetypeDisplayName(id)).join(' · ');
}

export function isSkillNativeToHeroClass(
  skill: SkillDefinition,
  activeArchetype: ArchetypeId,
  unlockedSubClasses: string[] | undefined,
  heroLevel: number,
  equippedSpecialisationId?: string | null
): boolean {
  if (skill.source === 'specialisation') {
    return Boolean(equippedSpecialisationId && skill.milestoneId === equippedSpecialisationId);
  }
  if (skill.archetype === 'universal') return isSkillAllowedForClass(skill, activeArchetype);
  if (skill.archetype === activeArchetype) return true;
  const bridgedMilestones = getBridgedMilestonesForActiveClass(
    activeArchetype,
    unlockedSubClasses,
    heroLevel
  );
  return skill.source !== 'shop' && bridgedMilestones.has(skill.milestoneId);
}

export function isSkillEligibleForFlexEchoSlot(
  skill: SkillDefinition,
  activeArchetype: ArchetypeId,
  unlockedSubClasses: string[] | undefined,
  heroLevel: number,
  equippedSpecialisationId?: string | null
): boolean {
  if (skill.source === 'shop' || skill.source === 'specialisation') return false;
  if (isSkillNativeToHeroClass(skill, activeArchetype, unlockedSubClasses, heroLevel, equippedSpecialisationId)) {
    return false;
  }
  if (!skill.inheritable) return false;
  const unlockedSet = new Set(unlockedSubClasses ?? []);
  return unlockedSet.has(skill.milestoneId) && heroLevel >= (skill.levelReq ?? 1);
}

export type SkillEquipPartition = 'class' | 'flex_echo' | 'locked_cross_class';

export function getSkillEquipPartition(
  skill: SkillDefinition,
  activeArchetype: ArchetypeId,
  unlockedSubClasses: string[] | undefined,
  heroLevel: number,
  equippedSpecialisationId?: string | null
): SkillEquipPartition {
  if (isSkillNativeToHeroClass(skill, activeArchetype, unlockedSubClasses, heroLevel, equippedSpecialisationId)) {
    return 'class';
  }
  if (skill.inheritable && skill.source !== 'shop' && skill.source !== 'specialisation') {
    return 'flex_echo';
  }
  return 'locked_cross_class';
}

export function sanitizeEquippedActiveSkillIds(params: {
  skillIds: string[] | undefined;
  activeArchetype: ArchetypeId;
  activeSlotCap: number;
  unlockedSubClasses: string[] | undefined;
  heroLevel: number;
  ascensionId?: ClassAscensionId | null;
  skillLookup: Map<string, SkillDefinition>;
  purchasedSkillIds?: string[];
  equippedSpecialisationId?: string | null;
  normalizeId?: (id: string) => string;
}): string[] {
  const {
    skillIds,
    activeArchetype,
    activeSlotCap,
    unlockedSubClasses,
    heroLevel,
    ascensionId,
    skillLookup,
    purchasedSkillIds,
    equippedSpecialisationId,
    normalizeId,
  } = params;
  const purchasedSet = new Set(purchasedSkillIds ?? []);
  const unlockedSet = new Set(unlockedSubClasses ?? []);
  const result: string[] = [];
  let flexUsed = false;

  for (const rawId of skillIds ?? []) {
    const id = normalizeId ? normalizeId(rawId) : rawId;
    if (!id || result.includes(id)) continue;
    const sk = skillLookup.get(id);
    if (!sk) continue;
    if (isSkillForbiddenByAscension(sk, ascensionId ?? null, activeArchetype).forbidden) continue;

    if (sk.source === 'shop') {
      if (!purchasedSet.has(id)) continue;
      // Preserve legacy purchased shop skills in existing saves even if re-scoped, while still blocking non-native hardcoded shop skills
      if (sk.archetype !== 'universal' && !isSkillAllowedForClass(sk, activeArchetype)) continue;
      result.push(id);
    } else if (sk.source === 'specialisation') {
      if (!equippedSpecialisationId || sk.milestoneId !== equippedSpecialisationId) continue;
      result.push(id);
    } else if (
      isSkillNativeToHeroClass(
        sk,
        activeArchetype,
        unlockedSubClasses,
        heroLevel,
        equippedSpecialisationId
      )
    ) {
      result.push(id);
    } else if (
      sk.inheritable &&
      unlockedSet.has(sk.milestoneId) &&
      heroLevel >= (sk.levelReq ?? 1)
    ) {
      if (flexUsed) continue;
      flexUsed = true;
      result.push(id);
    }

    if (result.length >= activeSlotCap) break;
  }

  return result;
}

export function getSkillTacticalRole(skill: SkillDefinition): SkillTacticalRole {
  if (skill.tacticalRole) return skill.tacticalRole;
  if (skill.summon) return 'summon';
  if (
    skill.powerMultiplier === 0 &&
    (skill.healPct || skill.wardGainPct || skill.wardOnIntScale || skill.selfBuff || skill.cleanseDebuffs)
  ) {
    return 'ward_sustain';
  }
  if (skill.comboFinisher || skill.consumesFlow || skill.consumesSpiritBlades || skill.pactSacrifice || skill.detonatesWardsAndBlades || skill.executeBelowHpPct) {
    return 'finisher';
  }
  if (skill.appliesStatus === 'stunned' || skill.appliesStatus === 'suspended' || skill.appliesStatus === 'slowed' || skill.removeEnemyBuffs || (skill.statModifiers?.some((m) => m.target === 'enemy') ?? false)) {
    return 'control';
  }
  if (skill.powerMultiplier === 0 || skill.selfBuff === 'shadow_evade' || skill.selfBuff === 'wind_veil' || skill.grantSpiritBladeBuff) {
    return 'stance_tempo';
  }
  if (skill.appliesStatus && (skill.statusChance ?? 0) >= 0.7) {
    return 'primer';
  }
  return 'builder';
}

export function getSkillCooldownTurns(_skill: SkillDefinition): number {
  return 0;
}

export function getSkillTravelArchetype(skill: SkillDefinition): SkillTravelArchetype {
  if (skill.travelArchetype) return skill.travelArchetype;
  const n = skill.name.toLowerCase();
  if (
    skill.powerMultiplier === 0 &&
    (skill.healPct || skill.wardGainPct || skill.wardOnIntScale || skill.selfBuff || skill.summon || skill.cleanseDebuffs || skill.statModifiers?.some((m) => m.target === 'self'))
  ) {
    return 'ward_nova';
  }
  if (
    n.includes('charge') ||
    n.includes('lunge') ||
    n.includes('dash') ||
    n.includes('rush') ||
    n.includes('blink') ||
    n.includes('ambush') ||
    n.includes('step') ||
    n.includes('feint')
  ) {
    return 'dash_lunge';
  }
  if (
    n.includes('slam') ||
    n.includes('quake') ||
    n.includes('eruption') ||
    n.includes('meteor') ||
    n.includes('tempest') ||
    n.includes('maelstrom') ||
    n.includes('rain') ||
    n.includes('vortex') ||
    n.includes('nova') ||
    n.includes('singularity') ||
    n.includes('cataclysm') ||
    n.includes('collapse') ||
    n.includes('apocalypse')
  ) {
    return 'ground_aoe';
  }
  if (
    skill.skillKind === 'skill' ||
    skill.skillTag === 'unarmed' ||
    skill.skillTag === 'quarterstaff' ||
    skill.skillTag === 'sword_form' ||
    n.includes('cleave') ||
    n.includes('slash') ||
    n.includes('strike') ||
    n.includes('cut') ||
    n.includes('sever') ||
    n.includes('flurry') ||
    n.includes('scythe')
  ) {
    return 'melee_cleave';
  }
  return 'projectile';
}

export interface MonkStanceDefinition {
  id: MonkStanceId;
  name: string;
  shortName: string;
  accentHex: string;
  summary: string;
  atkBonusPct: number;
  critBonusPct: number;
  defBonusPct: number;
  manaOnShift: number;
}

export const MONK_STANCES: Record<MonkStanceId, MonkStanceDefinition> = {
  tiger: {
    id: 'tiger',
    name: 'Tiger Stance',
    shortName: 'Tiger',
    accentHex: '#F97316',
    summary: '+24% ATK & multi-hit ferocity (+1 Tiger Claw bonus strike on martial hits)',
    atkBonusPct: 24,
    critBonusPct: 0,
    defBonusPct: 0,
    manaOnShift: 0,
  },
  crane: {
    id: 'crane',
    name: 'Crane Stance',
    shortName: 'Crane',
    accentHex: '#38BDF8',
    summary: '+20% Crit Chance & Riposte reflex (counter-strikes on enemy hits or dodges)',
    atkBonusPct: 0,
    critBonusPct: 20,
    defBonusPct: 0,
    manaOnShift: 0,
  },
  turtle: {
    id: 'turtle',
    name: 'Turtle Stance',
    shortName: 'Turtle',
    accentHex: '#10B981',
    summary: '+32% DEF & restores +20 Chi Mana immediately when shifting into Turtle Stance',
    atkBonusPct: 0,
    critBonusPct: 0,
    defBonusPct: 32,
    manaOnShift: 20,
  },
};

export interface MonkMasteryBranchDefinition {
  id: MonkMasteryBranchId;
  name: string;
  subtitle: string;
  accentHex: string;
  summary: string;
}

export const MONK_MASTERY_BRANCHES: MonkMasteryBranchDefinition[] = [
  {
    id: 'tempest_striker',
    name: 'Tempest Striker',
    subtitle: 'Multi-Hit Crit Mastery',
    accentHex: '#F59E0B',
    summary: 'Unarmed and Quarterstaff multi-hits gain +15% Crit Chance and +25% Crit Damage.',
  },
  {
    id: 'iron_lotus',
    name: 'Iron Lotus',
    subtitle: 'Stance Ward & Unarmed Defense',
    accentHex: '#10B981',
    summary: 'Stance shifts grant a Ward equal to 15% of DEF (doubled to 30% of DEF while Unarmed).',
  },
  {
    id: 'astral_ascetic',
    name: 'Astral Ascetic',
    subtitle: 'Chi Siphon Mastery',
    accentHex: '#38BDF8',
    summary: 'Quarterstaff and Spirit Palm strikes restore 10 Mana against Stunned or Armor-Broken targets.',
  },
];

export interface SwordDancerMasteryBranchDefinition {
  id: SwordDancerMasteryBranchId;
  name: string;
  subtitle: string;
  accentHex: string;
  summary: string;
}

export const SWORD_DANCER_MASTERY_BRANCHES: SwordDancerMasteryBranchDefinition[] = [
  {
    id: 'first_rank_ansei',
    name: 'First-Rank Ansei',
    subtitle: 'Critical Spirit-Blade Mastery',
    accentHex: '#38BDF8',
    summary: 'Spirit Blade follow-ups can critically strike and restore 4 Mana per blade.',
  },
  {
    id: 'aegis_sword_saint',
    name: 'Aegis Sword-Saint',
    subtitle: 'Astral Reflection Ward',
    accentHex: '#F59E0B',
    summary: 'Active Spirit Blades reflect 25% of incoming damage back as astral damage.',
  },
  {
    id: 'shatter_edge_ascendant',
    name: 'Shatter-Edge Ascendant',
    subtitle: 'Boss-Cleaving Atom Split',
    accentHex: '#A78BFA',
    summary: 'Atom Split deals +35% bonus damage to bosses and inflicts Stun.',
  },
];

export interface ClassTierMilestone {
  tier: number;
  levelReq: number;
  soulCost: number;
  milestoneId: string;
  name: string;
  branchFocus: string;
  statFocus: string;
  signaturePassive: string;
  unlockedSkillName: string;
}

export interface ArchetypeTree {
  id: ArchetypeId;
  title: string;
  fantasy: string;
  resourceName: string;
  resourceMax: number;
  resourceGainRule: string;
  accentHex: string;
  baseStats: {
    hp: number;
    atk: number;
    mag: number;
    def: number;
    spd: number;
    crit: number;
  };
  milestonesT1toT5: ClassTierMilestone[];
  milestonesT6toT10: ClassTierMilestone[];
  apexHorizonT6toT10: { tier: number; levelReq: number; name: string; focus: string }[];
}

export const ARCHETYPE_TREES: Record<ArchetypeId, ArchetypeTree> = {
  warrior: {
    id: 'warrior',
    title: 'Warrior Lineage',
    fantasy: 'Physical mitigation, heavy weapon mastery, and disciplined combat stances.',
    resourceName: 'Stance Poise',
    resourceMax: 80,
    resourceGainRule: 'Scales with Tier, DEF, ATK & Gear; builds from damage taken (+12 Poise, +30 Guarded) & Strike (~20% Max).',
    accentHex: '#F97316',
    baseStats: { hp: 265, atk: 36, mag: 14, def: 34, spd: 20, crit: 3 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'warrior_1',
        name: 'Fighter',
        branchFocus: 'Sword & Shield Fundamentals',
        statFocus: '+15% HP, +10% DEF',
        signaturePassive: 'Shield-Wall Discipline: Taking Guard restores 10% Max HP once per encounter.',
        unlockedSkillName: 'Bronze Cleave',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'warrior_2',
        name: 'Footman',
        branchFocus: 'Formation Mitigation & Guard Counter',
        statFocus: '+25% DEF, +18% ATK',
        signaturePassive: 'Armor Brace: Reflects 25% of incoming melee damage while Shielded.',
        unlockedSkillName: 'Ironwall Stance',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'warrior_3',
        name: 'Knight',
        branchFocus: 'Heavy Cleaves & Bleed Attrition',
        statFocus: '+35% ATK, +20% Crit Damage',
        signaturePassive: 'Shattered Armor: Strikes against Burning or Oiled foes ignore 40% DEF.',
        unlockedSkillName: 'Solar Sundering',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'warrior_4',
        name: 'Vanguard',
        branchFocus: 'Momentum Charges & Battle Shouts',
        statFocus: '+45% HP, +25% SPD',
        signaturePassive: 'Battle Momentum: Defeating an enemy grants +35 Stance Poise.',
        unlockedSkillName: 'Earthshaker Slam',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'warrior_5',
        name: 'Marshal',
        branchFocus: 'Tier 5 Bridging Class · Unbreakable Bastion, Execution & Cross-Path to Keeper',
        statFocus: '+60% DEF, +45% ATK',
        signaturePassive: 'Unyielding Pillar: Survives a lethal blow at 1 HP once per battle and bridges Warrior/Blade paths into Tier 5 Keeper.',
        unlockedSkillName: 'Mandate Cleave / Colossus Breaker',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'warrior_6',
        name: 'Guardian',
        branchFocus: 'Counter-Stances & Phalanx Shockwaves',
        statFocus: '+75% DEF, +55% ATK',
        signaturePassive: 'Phalanx Retribution: Taking Guard grants +35% Party Ward shield & +25% Counter ATK.',
        unlockedSkillName: 'Vanguard Shockwave',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'warrior_7',
        name: 'Bulwark',
        branchFocus: 'Imperial Lance Armor-Conversion',
        statFocus: '+90% HP, +68% ATK/DEF',
        signaturePassive: 'Scaled Charge: 25% of Hero DEF is converted into piercing lance strike damage.',
        unlockedSkillName: 'Cataphract Lance-Drive',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'warrior_8',
        name: 'Dreadnought',
        branchFocus: 'Colossal Mitigation & Seismic Rupture',
        statFocus: '+110% HP, +95% DEF',
        signaturePassive: 'Bastion of Atlas: Reduces all incoming boss damage by 18% and amplifies Ward caps.',
        unlockedSkillName: 'Titan Seismic Crusher',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'warrior_9',
        name: 'Juggernaut',
        branchFocus: 'Multi-Weapon Imperial Stance Mastery',
        statFocus: '+125% ATK, +80% SPD',
        signaturePassive: 'Imperial Arsenal: Every skill strike stacks +15% Stance Poise recovery and Crit Surge.',
        unlockedSkillName: 'Conqueror’s Heaven-Halberd',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'warrior_10',
        name: 'Warlord',
        branchFocus: 'Reality-Splitting Physical Ultimates',
        statFocus: '+160% ATK, +135% HP/DEF',
        signaturePassive: 'Deicide Edge: Apex physical skills ignore 50% DEF and execute below 20% HP.',
        unlockedSkillName: 'Deicide Sky-Splitter',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Guardian', focus: 'Counter-stances & AoE shockwaves' },
      { tier: 7, levelReq: 150, name: 'Bulwark', focus: 'Mounted piercing lances & armor conversion' },
      { tier: 8, levelReq: 175, name: 'Dreadnought', focus: 'Titan-scale damage absorption & seismic slams' },
      { tier: 9, levelReq: 200, name: 'Juggernaut', focus: 'Multi-weapon stance swapping every turn' },
      { tier: 10, levelReq: 225, name: 'Warlord', focus: 'Reality-splitting physical ultimates' },
    ],
  },
  mage: {
    id: 'mage',
    title: 'Omnimancer Lineage',
    fantasy: 'High elemental sorcery across Fire, Water, Storm, Earth, and Wind that ascends at Tier 6–10 into the Omnimancer apex path—uniting Tri-Stat ATK+MAG+SPD convergence and Astral resonance.',
    resourceName: 'Astral Mana',
    resourceMax: 110,
    resourceGainRule: 'Scales with Tier, MAG & Arcane Gear/Runes; regenerates on Basic Focus & elemental synergy detonations.',
    accentHex: '#3B82F6',
    baseStats: { hp: 195, atk: 14, mag: 44, def: 18, spd: 26, crit: 3 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'mage_1',
        name: 'Apprentice',
        branchFocus: 'Elemental Cantrips & Mana Channeling',
        statFocus: '+20% MAG, +15 Max Mana',
        signaturePassive: 'Focus: Basic attacks restore 18 Astral Mana.',
        unlockedSkillName: 'Solar Spark',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'mage_2',
        name: 'Mage',
        branchFocus: 'Celestial Fire & Water Invocations',
        statFocus: '+30% MAG, +10% Status Chance',
        signaturePassive: 'Elemental Resonance: Elemental Synergies deal +25% bonus amplification.',
        unlockedSkillName: 'Abzu Deluge',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'mage_3',
        name: 'Sorcerer',
        branchFocus: 'Arcane Curses & Reaction Triggers',
        statFocus: '+40% MAG, +20% Curse Potency',
        signaturePassive: 'Arcane Bind: Cursed targets take +15% damage from all Fire and Astral spells.',
        unlockedSkillName: 'Hex of the Duat',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'mage_4',
        name: 'Warlock',
        branchFocus: 'Storm & Astral Tempest',
        statFocus: '+55% MAG, +25 Max Mana',
        signaturePassive: 'Harmonic Flow: Detonating a Synergy refunds 20 Mana.',
        unlockedSkillName: 'Indra’s Vajra Bolt',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'mage_5',
        name: 'Sage',
        branchFocus: 'Tier 5 Bridging Class · Arcane Convergence Nexus & Cross-Path to Keeper',
        statFocus: '+70% MAG, +20% DEF',
        signaturePassive: 'Astral Conduit: Spells bypass 30% elemental resistance and bridge all Omnimancer paths into Archon, Shadow Weaver & Tier 5 Keeper.',
        unlockedSkillName: 'Astral Eclipse / Twilight Blink-Lunge',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'mage_6',
        name: 'Wizard',
        branchFocus: 'Omnimancer Threshold · Elemental Qi & Tri-Stat Convergence',
        statFocus: '+90% MAG, +35% ATK/DEF',
        signaturePassive: 'Qi Transmutation: Casting Ward or Catalyst spells restores 25 Astral Mana & primes Dual-Elements.',
        unlockedSkillName: 'Astral Catalyst Surge',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'mage_7',
        name: 'Archmage',
        branchFocus: 'Omnimancer Rift Synthesis & Turn-Order Manipulation',
        statFocus: '+110% MAG, +45% ATK/SPD',
        signaturePassive: 'Chronal Thread: Water & Storm spells inflict Slowed, trigger Tri-Stat shockwaves, and accelerate Turn Order.',
        unlockedSkillName: 'Shattered Rift Convergence',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'mage_8',
        name: 'Magus',
        branchFocus: 'Pan-Elemental Tempests & Constellation Fire',
        statFocus: '+135% MAG/ATK, +30% Crit Rate',
        signaturePassive: 'Starfire Matrix: Elemental Synergies deal +35% bonus amplification and crack enemy Wards.',
        unlockedSkillName: 'Pan-Element Tempest',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'mage_9',
        name: 'High Magus',
        branchFocus: 'Celestial Tri-Stat Annihilation & Planetary Seals',
        statFocus: '+160% MAG/ATK/SPD, +45 Max Mana',
        signaturePassive: 'Cosmic Braid: Combines swordsmanship and arch-sorcery; every 2nd spell refunds 35% Mana.',
        unlockedSkillName: 'Cosmos Tri-Stat Strike',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'mage_10',
        name: 'Archon',
        branchFocus: 'Total Convergence — Unified Blade, All-Elements & Starfire',
        statFocus: '+205% MAG/ATK/SPD, +55% All Elements',
        signaturePassive: 'Archon Synthesis: Spells ignore 45% enemy resistance, unleash Tri-Stat surges & empower Echo bursts.',
        unlockedSkillName: 'Archon Convergence Apocalypse',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Wizard', focus: 'Elemental Qi cycling & Tri-Stat convergence begins' },
      { tier: 7, levelReq: 150, name: 'Archmage', focus: 'Rift Tri-Stat shockwaves & turn-order manipulation' },
      { tier: 8, levelReq: 175, name: 'Magus', focus: 'Pan-elemental tempests & cosmic status chaining' },
      { tier: 9, levelReq: 200, name: 'High Magus', focus: 'Celestial ATK+MAG+SPD strikes & planetary seals' },
      { tier: 10, levelReq: 225, name: 'Archon', focus: 'Total Convergence dual-synergy & tri-stat cataclysms' },
    ],
  },
  rogue: {
    id: 'rogue',
    title: 'Rogue Lineage',
    fantasy: 'Master bowyer & marksman—1H Bow + Quiver volleys, 2H Crossbow DoT-Bolts, venom/bleed attrition, and high evasion.',
    resourceName: 'Shadow & Blood',
    resourceMax: 5,
    resourceGainRule: 'Base 5 Charges expanded by Tier, Gear Resource & 1H Bow + Quiver (+1 to +3); +1 Charge on crit, dodge, or Quiver Volley.',
    accentHex: '#84CC16',
    baseStats: { hp: 205, atk: 34, mag: 16, def: 18, spd: 32, crit: 7 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'rogue_1',
        name: 'Scout',
        branchFocus: 'Bow Draw Swiftness & Recon Movement',
        statFocus: '+20% SPD, +12% Crit Rate, +25% Bow/XBow DMG',
        signaturePassive: 'Scout’s Stride: +1 tile Fog-of-War vision radius on the overworld and +25% Bow/Crossbow Proficiency.',
        unlockedSkillName: 'Barbed Broadhead',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'rogue_2',
        name: 'Marksman',
        branchFocus: 'Poison Arrows & Ambush Crits',
        statFocus: '+25% Crit Rate, +25% ATK',
        signaturePassive: 'Prowler’s Draw: Bow & Bolt hits against Bleeding enemies gain +25% Crit Chance.',
        unlockedSkillName: 'Viper-Tip Arrow',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'rogue_3',
        name: 'Stalker',
        branchFocus: 'Evasion Feints & Alchemical Arrow-Flasks',
        statFocus: '+35% SPD, +20% Evasion',
        signaturePassive: 'Smoke & Pitch: Dodging an attack grants 1 Shadow Charge.',
        unlockedSkillName: 'Naphtha Arrow-Flask',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'rogue_4',
        name: 'Ranger',
        branchFocus: 'Turn-Order Hijack & Multi-Arrow Finishers',
        statFocus: '+45% SPD, +40% Crit Damage',
        signaturePassive: 'Swift Draw: Always acts first on Turn 1 of every encounter.',
        unlockedSkillName: 'Heart-Seeker Shot',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'rogue_5',
        name: 'Shadow',
        branchFocus: 'Tier 5 Bridging Class · Rupture Volleys & Shadow Weaver / Channeler Link',
        statFocus: '+55% ATK, +35% Crit Rate',
        signaturePassive: 'Mirror-Step: Spending 3+ Shadow Charges grants 45% Dodge for 1 turn and bridges Rogue stealth into Shadowmancer & Shadow Weaver.',
        unlockedSkillName: 'Mirror-Shot Execution / Twin-Nock Assassinate',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'rogue_6',
        name: 'Sharpshooter',
        branchFocus: 'Twin-Arrow Chains & Shadow Smoke Wards',
        statFocus: '+75% SPD, +45% Crit Rate',
        signaturePassive: 'Smoke Blossom: Activating Shadow Evade cleanses 1 affliction and grants +1 Charge.',
        unlockedSkillName: 'Shinobi Arrow Barrage',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'rogue_7',
        name: 'Deadeye',
        branchFocus: 'Armor-Bypassing Neuro-Toxin Shafts',
        statFocus: '+95% ATK, +50% Venom/Bleed',
        signaturePassive: 'Gorgon Nerve-Bane: Venom & Bleed durations extend by +2 turns on critical hits.',
        unlockedSkillName: 'Gorgon Viper-Shaft',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'rogue_8',
        name: 'Hawkeye',
        branchFocus: 'Supersonic Draw Frequency & Storm Arrows',
        statFocus: '+125% SPD, +40% Evasion',
        signaturePassive: 'Gale Step: Speed advantage grants up to +25% bonus Echo Resonance charge.',
        unlockedSkillName: 'Tempest Gale Volley',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'rogue_9',
        name: 'Reaper',
        branchFocus: 'True-Damage Stealth Volleys & Bolt Synergies',
        statFocus: '+145% ATK, +60% Crit DMG',
        signaturePassive: 'Veil Piercer: Stealth volleys ignore 60% DEF against afflicted targets.',
        unlockedSkillName: 'Phantom Void-Volley',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'rogue_10',
        name: 'Nightblade',
        branchFocus: 'Instant Rupture Volleys & Umbral Shadow-Clones',
        statFocus: '+185% ATK/SPD, +65% Crit Rate',
        signaturePassive: 'Umbral Sovereignty: Every Rupture synergy refunds 2 Shadow Charges instantly.',
        unlockedSkillName: 'Eclipse Shadow-Volley Finisher',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Sharpshooter', focus: 'Twin-arrow chains & smoke wards' },
      { tier: 7, levelReq: 150, name: 'Deadeye', focus: 'Lethal neuro-toxin shafts bypassing defense' },
      { tier: 8, levelReq: 175, name: 'Hawkeye', focus: 'Double draw frequency via extreme Speed' },
      { tier: 9, levelReq: 200, name: 'Reaper', focus: 'True-damage stealth volleys & Bolt DoT cascades' },
      { tier: 10, levelReq: 225, name: 'Nightblade', focus: 'Instant Rupture arrow rains & shadow clones' },
    ],
  },
  warden: {
    id: 'warden',
    title: 'Warden Lineage',
    fantasy: 'Primal spirit-summoning, companion pack tactics, and nature-warded resilience (max 3 active summons).',
    resourceName: 'Spirit Bond',
    resourceMax: 90,
    resourceGainRule: 'Scales with Tier, MAG, HP & Gear; +18% Max Bond on Strike & +7 per Companion hit each turn.',
    accentHex: '#14B8A6',
    baseStats: { hp: 245, atk: 28, mag: 30, def: 26, spd: 22, crit: 3 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'warden_1',
        name: 'Initiate',
        branchFocus: 'Hound & Cairn Spirit Calling',
        statFocus: '+18% HP, +12% ATK/MAG',
        signaturePassive: 'Kindred Guard: Active companions intercept incoming strikes and grant passive stat auras.',
        unlockedSkillName: 'Call Bog-Hound',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'warden_2',
        name: 'Naturalist',
        branchFocus: 'Pack Flanking & Elemental Familiars',
        statFocus: '+25% Companion DMG, +18% SPD',
        signaturePassive: 'Pack Resonance: Each active Companion (up to 3) restores +7 Spirit Bond when striking.',
        unlockedSkillName: 'Summon Frost-Wolf',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'warden_3',
        name: 'Thornblade',
        branchFocus: 'Serpent, Sentinel & Synergy Totems',
        statFocus: '+35% MAG, +25% DEF',
        signaturePassive: 'Totemic Convergence: Companion attacks can prime and detonate Elemental Synergies.',
        unlockedSkillName: 'Invoke Saraswati Naga',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'warden_4',
        name: 'Wildkeeper',
        branchFocus: 'Synchronized 3-Beast Volleys & Twin Calls',
        statFocus: '+45% ATK/MAG, +30% HP',
        signaturePassive: 'Alpha Command: Pack-Command strikes deal up to +105% bonus damage with 3 active summons.',
        unlockedSkillName: 'Beckon Solar Garuda',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'warden_5',
        name: 'Keeper',
        branchFocus: 'Tier 5 Bridging Class · Shared Convergence from Sage & Marshal into Spirit-Beast Dominion',
        statFocus: '+60% Companion Vitality, +50% All Power',
        signaturePassive: 'Canopy of Yggdrasil: Summoning at 3/3 capacity empowers your vanguard, mends 12% Hero HP, and bridges Mystic paths.',
        unlockedSkillName: 'Manifest Rainbow Wyrm / Canopy of Eternal Gaia',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'warden_6',
        name: 'Wildshaper',
        branchFocus: 'Dual-Element Chimeric Companions',
        statFocus: '+75% Companion ATK, +50% HP',
        signaturePassive: 'Chimeric Bond: Summoned beasts gain +35% HP & inflict dual elemental statuses.',
        unlockedSkillName: 'Summon Chimera Vanguard',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'warden_7',
        name: 'Elderwood',
        branchFocus: 'Spirit-Auras & Pack Frenzy Orders',
        statFocus: '+90% MAG/DEF, +45% Pack DMG',
        signaturePassive: 'Ancestral Totem: Active companions grant +12% Ward absorption on every volley.',
        unlockedSkillName: 'Call Twin Storm-Valkyries',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'warden_8',
        name: 'Stormcaller',
        branchFocus: 'Constellation Beasts & Cosmic Barriers',
        statFocus: '+115% MAG, +85% Companion PWR',
        signaturePassive: 'Star-Flock Ward: Starting combat with 3 summons grants +40% Max Party Ward.',
        unlockedSkillName: 'Invoke Astral Jormungandr',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'warden_9',
        name: 'High Druid',
        branchFocus: 'Triple-Mythic Synchronized Volleys',
        statFocus: '+140% All Power, +95% HP',
        signaturePassive: 'Synchronized Apex: Pack-Command skills boost companion strike power by +50%.',
        unlockedSkillName: 'Manifest Elder Tiamat',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'warden_10',
        name: 'Archdruid',
        branchFocus: 'Primordial World-Spirits & Eternal Pact',
        statFocus: '+175% ATK/MAG, +140% Vitality',
        signaturePassive: 'Gaia Covenant: Summons regenerate 15% HP per turn and empower all Echo surges.',
        unlockedSkillName: 'Awaken Baiame World-Avatar',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Wildshaper', focus: 'Dual-element chimeric companions' },
      { tier: 7, levelReq: 150, name: 'Elderwood', focus: 'Battlefield spirit-auras & pack frenzy' },
      { tier: 8, levelReq: 175, name: 'Stormcaller', focus: 'Constellation beasts & cosmic barriers' },
      { tier: 9, levelReq: 200, name: 'High Druid', focus: 'Triple-mythic synchronized apex volleys' },
      { tier: 10, levelReq: 225, name: 'Archdruid', focus: 'Primordial world-spirits & eternal bond' },
    ],
  },
  blood_mage: {
    id: 'blood_mage',
    title: 'Blood Mage Lineage',
    fantasy:
      'High-risk Eastern European gothic / Van Helsing sanguine caster. Pays % HP instead of Mana (clamped at 1 HP), generates Ward strictly via Bleed ticks & Siphon Pulse, leverages Thin Veil at low HP, and shifts into swirling crimson Mist Form.',
    resourceName: 'Blood Pact (HP)',
    resourceMax: 100,
    resourceGainRule:
      'Sanguine Bastion locks standard Ward skills/items/pets (0 Ward). Only Enemy & Self Bleed ticks (Crimson Reservoir) and Siphon Pulse generate Ward.',
    accentHex: '#EF4444',
    baseStats: { hp: 250, atk: 14, mag: 38, def: 24, spd: 22, crit: 5 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'blood_mage_1',
        name: 'Crimson Acolyte',
        branchFocus: 'Bloodletting Setup & Sanguine Bastion',
        statFocus: 'HP-as-Mana Casting · 1 HP Floor · Bleed-to-Ward',
        signaturePassive:
          'Crimson Reservoir & Thin Veil: Standard Ward skills/items/pets are blocked; Self & Enemy Bleed ticks generate Ward while missing HP boosts Spell Power & Crit.',
        unlockedSkillName: 'Bloodletting (Open Vein) / Sanguine Bolt',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 0,
        milestoneId: 'blood_mage_2',
        name: 'Bloodbound Initiate',
        branchFocus: 'Hemorrhage Stacking & Ward Siphon',
        statFocus: '+18% MAG, +16% Max HP',
        signaturePassive:
          'Hardened Vein: Increases Self-Bleed-to-Ward siphon rate and Crimson Bolt hemorrhage consistency.',
        unlockedSkillName: 'Scarlet Mist',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 0,
        milestoneId: 'blood_mage_3',
        name: 'Hematic Scholar',
        branchFocus: 'AoE Bleed Multiplication & Pulse Cashout',
        statFocus: '+34% MAG, +28% Max HP',
        signaturePassive:
          'Veinweaver Flow: Multi-target Hemorrhage spreads thicken passive Ward generation per turn.',
        unlockedSkillName: 'Siphon Pulse',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 0,
        milestoneId: 'blood_mage_4',
        name: 'Sanguine Conjurer',
        branchFocus: 'Mist Form Defense & Lash Out Tempo',
        statFocus: '+52% MAG, +44% Max HP, +10% Crit',
        signaturePassive:
          'Spectral Mist: Mist Form swaps Defend for escalating Damage Reduction while active Bleeds keep ticking.',
        unlockedSkillName: 'Mist Form',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 0,
        milestoneId: 'blood_mage_5',
        name: 'Gothic Hexbinder',
        branchFocus: 'Low-HP Execution & Thin Veil Surge',
        statFocus: '+72% MAG, +60% Max HP, +14% SPD',
        signaturePassive:
          'Razor Thin Veil: Sitting below half HP sharply amplifies Exsanguinate burst and Spell Crit.',
        unlockedSkillName: 'Exsanguinate',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 0,
        milestoneId: 'blood_mage_6',
        name: 'Vesper Warlock',
        branchFocus: 'Carpathian Bloodcraft & Mist Mastery',
        statFocus: '+90% MAG, +78% Max HP, +18% RES',
        signaturePassive:
          'Carpathian Coagulation: Increases per-turn Bleed-to-Ward capacity while keeping the 1 HP anti-suicide floor.',
        unlockedSkillName: 'Siphon Pulse · Mist Mastery',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 0,
        milestoneId: 'blood_mage_7',
        name: 'Sanguimancer',
        branchFocus: 'Stat-Scaled Hemorrhage & Crimson Reservoir',
        statFocus: '+112% MAG, +96% Max HP, +22% DEF/RES',
        signaturePassive:
          'Sanguine Conduit: Hemorrhage scales off caster MAG & Tier for steady high-tier pressure.',
        unlockedSkillName: 'Crimson Reservoir Apex',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 0,
        milestoneId: 'blood_mage_8',
        name: 'Hemomancer',
        branchFocus: 'Deep Hemorrhage & Lash Out Synergy',
        statFocus: '+135% MAG, +115% Max HP, +14% Crit',
        signaturePassive:
          'Lash Out Ambush: Leaving Mist Form empowers DMG, DEF, and RES while opening fresh Bleed + Slow windows.',
        unlockedSkillName: 'Mist Lash Out Mastery',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 0,
        milestoneId: 'blood_mage_9',
        name: 'Carpathian Lord',
        branchFocus: 'Gothic Covenant & Bleed Amplification',
        statFocus: '+160% MAG, +140% Max HP, +28% RES',
        signaturePassive:
          'Gothic Dominion: Thin Veil and Siphon Pulse convert deep missing HP into decisive crimson swings.',
        unlockedSkillName: 'Sanguine Covenant',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 0,
        milestoneId: 'blood_mage_10',
        name: 'Crimson Archon',
        branchFocus: 'Level 250 Ascension Gateway',
        statFocus: '+185% MAG, +165% Max HP, +32% RES',
        signaturePassive:
          'Ascension Threshold: Prepares the Blood Mage for Elder Blood Mage (Crimson Charge Overflow) or Blood Ward Mage (Standard MP Bloodward).',
        unlockedSkillName: 'Ascension: Elder Blood Mage / Blood Ward Mage',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Vesper Warlock', focus: 'Bleed-to-Ward cap scaling & Mist Form tempo' },
      { tier: 7, levelReq: 150, name: 'Sanguimancer', focus: 'Stat-scaled Hemorrhage & Crimson Reservoir' },
      { tier: 8, levelReq: 175, name: 'Hemomancer', focus: 'Mist Form Lash Out buffs & multi-stack Bleeds' },
      { tier: 9, levelReq: 200, name: 'Carpathian Lord', focus: 'High-risk Thin Veil Spell Power & Crit bursts' },
      { tier: 10, levelReq: 225, name: 'Crimson Archon', focus: 'Ascends to Elder Blood Mage or Blood Ward Mage' },
    ],
  },
  exorcist: {
    id: 'exorcist',
    title: 'Exorcist Lineage',
    fantasy:
      'An occult detective who weaves chalk boundary circles, consecrated salt wards, silver-dusted shot, and Binding Sigils powered purely by Binding Mana (zero HP-cost mechanics).',
    resourceName: 'Binding Mana',
    resourceMax: 100,
    resourceGainRule:
      'Generates Binding Sigils (Base Cap 3; Grace Cap 4; Damnation Cap 5) via Salt-Circle Ward, Hexed Chalk Sigil, Purge & Absolve, and Covenant Bargain; Anathema deals +25% DMG vs Unholy/Undead/Fiend/Cursed targets.',
    accentHex: '#F59E0B',
    baseStats: { hp: 220, atk: 18, mag: 36, def: 24, spd: 24, crit: 5 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'exorcist_1',
        name: 'Hedge Initiate',
        branchFocus: 'Occult Conviction & Turn-1 Anathema Setup',
        statFocus: 'MAG & RES Scaling · Zero HP-Cost Binding Mana',
        signaturePassive:
          'Anathema (+25% non-stacking DMG vs Unholy, Undead, Fiend, or Cursed targets). Hexed Chalk Sigil exposes neutral foes on Turn 1.',
        unlockedSkillName: 'Salt-Circle Ward / Hexed Chalk Sigil / Brimstone Flare',
      },
      {
        tier: 2,
        levelReq: 15,
        soulCost: 500,
        milestoneId: 'exorcist_2',
        name: 'Salt-Circle Acolyte',
        branchFocus: 'Sanctified Ward & Debuff Cleansing',
        statFocus: '+18% MAG, +18% RES & Ward Absorption',
        signaturePassive:
          'Consecrated Boundary: Salt-Circle Ward erects RES-scaled Sanctified Ward (+28% Max Ward) while purging active debuffs.',
        unlockedSkillName: 'Purge & Absolve',
      },
      {
        tier: 3,
        levelReq: 30,
        soulCost: 2200,
        milestoneId: 'exorcist_3',
        name: 'Reliquary Binder',
        branchFocus: 'Relic Retribution & Buff Dispel',
        statFocus: '+28% MAG, +25% RES & Reflect Power',
        signaturePassive:
          'Warded Reliquary: Purge & Absolve strips enemy buffs and grants +1 Binding Sigil even when no effect is dispelled.',
        unlockedSkillName: 'Reliquary Anchor',
      },
      {
        tier: 4,
        levelReq: 55,
        soulCost: 7500,
        milestoneId: 'exorcist_4',
        name: 'Hexbreaker',
        branchFocus: 'Spectral Restraint & Silver-Dusted Armor Break',
        statFocus: '+40% MAG, +25% SPD, 40% DEF Pierce',
        signaturePassive:
          'Sanctified Lead: Silver-Dusted Shot punches through 40% enemy DEF and deals +30% bonus DMG to Undead, Fiends, and Summons.',
        unlockedSkillName: 'Ironbound Chain / Silver-Dusted Shot',
      },
      {
        tier: 5,
        levelReq: 85,
        soulCost: 25000,
        milestoneId: 'exorcist_5',
        name: 'Sigil Warden',
        branchFocus: 'Binding Sigil Mastery & Covenant Rites',
        statFocus: '+55% MAG, +40% RES & Sigil Tempo',
        signaturePassive:
          'Sealed Ledger: Rapidly cycles Binding Sigils via Covenant Bargain (+2 Sigils, +25% Spell/Hex DMG) without sacrificing HP.',
        unlockedSkillName: 'Covenant Bargain',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 115,
        soulCost: 60000,
        milestoneId: 'exorcist_6',
        name: 'Inquisitor of Ash',
        branchFocus: 'Occult Flame & Relentless Pursuit',
        statFocus: '+75% MAG, +55% RES, +18% Crit',
        signaturePassive:
          'Cursed Cinders: Brimstone Flare burns for +25% bonus DMG on Cursed targets while Ironbound Chain suppresses enemy Crit.',
        unlockedSkillName: 'Rite of Banishment',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 120000,
        milestoneId: 'exorcist_7',
        name: 'Hellfire Exorcist',
        branchFocus: 'High-Intensity Banishment & RES Reflect',
        statFocus: '+100% MAG, +75% RES & True Damage Finisher',
        signaturePassive:
          'Pyre of Abjuration: Reliquary Anchor reflects RES back at attackers with zero self-damage while feeding Rite of Banishment.',
        unlockedSkillName: 'Consecrated Pyre Resonance',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 240000,
        milestoneId: 'exorcist_8',
        name: 'Covenant Arbiter',
        branchFocus: 'Reliquary Dominion & True Banishment',
        statFocus: '+125% MAG, +95% RES & Ward Endurance',
        signaturePassive:
          'Arbiter’s Seal: Full-stack Binding Sigils guarantee Stagger/Stun (1T) on Rite of Banishment.',
        unlockedSkillName: 'Arbiter’s Banishment Seal',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 480000,
        milestoneId: 'exorcist_9',
        name: 'Arch-Banisher',
        branchFocus: 'Master Abjuration & Anathema Supremacy',
        statFocus: '+155% MAG, +115% RES & Pierce Mastery',
        signaturePassive:
          'Scrolls of Excommunication: Every Sigil generator chains seamlessly into True-damage finishers and RES-scaled Wards.',
        unlockedSkillName: 'Excommunication Scroll',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 960000,
        milestoneId: 'exorcist_10',
        name: 'Sovereign of the Veil',
        branchFocus: 'Apex Occult Arbiter & Pale Altar Readiness',
        statFocus: '+185% MAG, +140% RES & Max Binding Potency',
        signaturePassive:
          'Veil Sovereign: Total mastery of Binding Sigils and Anathema — primes Vessel of Grace or Vessel of Damnation at Level 250.',
        unlockedSkillName: 'Sovereign Banishment Mandate',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 115, name: 'Inquisitor of Ash', focus: 'Occult flame pressure & Banishment unlocks' },
      { tier: 7, levelReq: 150, name: 'Hellfire Exorcist', focus: 'RES-scaled relic reflect & True-damage Rite of Banishment' },
      { tier: 8, levelReq: 175, name: 'Covenant Arbiter', focus: 'Full-Sigil Stagger banishment & multi-turn Ward sustain' },
      { tier: 9, levelReq: 200, name: 'Arch-Banisher', focus: 'Relentless Anathema uptime & dispel/cleanse cadence' },
      { tier: 10, levelReq: 225, name: 'Sovereign of the Veil', focus: 'Apex Exorcist · Primes Vessel of Grace / Damnation (Lv 250+)' },
    ],
  },
  shadowmancer: {
    id: 'shadowmancer',
    title: 'Shadowmancer Lineage',
    fantasy:
      'Channel Spectral Astral sorcery, empower Ghost-type Pets (+50% Synergy), cripple enemies with Shadow hexes, and build Shadow Combos for devastating high-crit melee finishers.',
    resourceName: 'Shadow Focus',
    resourceMax: 90,
    resourceGainRule: 'Scales with Tier, MAG/ATK & Gear; regenerates Focus & builds Shadow Combos on Strike (+2 on Crit) and Ghost Pets.',
    accentHex: '#737880',
    baseStats: { hp: 215, atk: 30, mag: 32, def: 20, spd: 24, crit: 3 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'shadowmancer_1',
        name: 'Acolyte',
        branchFocus: 'Spectral Magic, Ghost Pet Pact & Shadow Combos',
        statFocus: '+15% MAG, +12% ATK, +8% CRIT',
        signaturePassive:
          'Umbral Tempo: Strikes & Combo-Builders stack Shadow Combos (up to 5) granting +6% CRIT/stack for explosive melee Finishers.',
        unlockedSkillName: 'Umbral Slash',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'shadowmancer_2',
        name: 'Shade',
        branchFocus: 'Twin Wraithblades & Spectral Bulwarks',
        statFocus: '+24% ATK/MAG, +15% SPD',
        signaturePassive:
          'Ghost Pet Covenant: Ghost-type Pets gain +50% potency on all attacks, buffs, wards & debuffs, and grant +12 Focus when acting.',
        unlockedSkillName: 'Spectral Bulwark',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'shadowmancer_3',
        name: 'Wraithblade',
        branchFocus: 'Banshee Dirges & Scythe Combo Executions',
        statFocus: '+34% ATK, +20% CRIT, +18% Crit DMG',
        signaturePassive:
          'Reaper’s Cadence: Combo Finishers against Cursed or debuffed foes gain +25% bonus Crit Damage.',
        unlockedSkillName: 'Scythe-Reap Execution',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'shadowmancer_4',
        name: 'Conjurer',
        branchFocus: 'Permanent Shadow Hexes & Scythe Feints',
        statFocus: '+44% MAG, +30% Hex Potency',
        signaturePassive:
          'Deepening Gloom: Shadow Debuffs apply +15% stronger enemy stat reductions and deal +20% Spectral bonus damage.',
        unlockedSkillName: 'Miasma of Decay',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'shadowmancer_5',
        name: 'Channeler',
        branchFocus: 'Tier 5 Bridging Class · Ghost/Undead Dominion & Convergence Link to Blood Mage Covenant',
        statFocus: '+58% MAG/ATK, +28% SPD',
        signaturePassive:
          'Dusk Sanctuary: Casting Spectral Magic at 3+ Shadow Combos restores 15 Focus, empowers Ghost Pet auras, and bridges Mystic paths.',
        unlockedSkillName: 'Nightmare Severance / Invoke Banshee Cantor',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'shadowmancer_6',
        name: 'Reaver',
        branchFocus: 'Mist-Fang Ambushes & Permanent Armor Shred',
        statFocus: '+76% ATK/MAG, +32% CRIT',
        signaturePassive:
          'Phantom Precision: Combo-Builder crits generate +1 extra Shadow Combo and inflict Maimed.',
        unlockedSkillName: 'Phantom Reaver Cleave',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'shadowmancer_7',
        name: 'Voidcaller',
        branchFocus: 'Eclipse Benedictions & Void Guillotines',
        statFocus: '+96% MAG, +80% ATK, +38% CRIT',
        signaturePassive:
          'Void Choir: With an active Pet (especially Ghost +50%), Combo Finisher damage increases by +18% (+27% with Ghost Pet).',
        unlockedSkillName: 'Void-Rift Guillotine',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'shadowmancer_8',
        name: 'Netherlord',
        branchFocus: 'Universal Stat Anathema & Sovereign Edicts',
        statFocus: '+120% MAG/ATK, +45% Hex & Buffs',
        signaturePassive:
          'Sovereign’s Shadow: Enemy Shadow debuffs amplify all Spectral & Melee Crits by +22%.',
        unlockedSkillName: 'Nether Sovereign’s Anathema',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'shadowmancer_9',
        name: 'Archon',
        branchFocus: 'Phantom Wyrm Invocation & Soul-Tempests',
        statFocus: '+148% ATK/MAG, +52% Crit DMG',
        signaturePassive:
          'Abyssal Overdrive: 5-Stack Combo Finishers bypass 50% DEF and refund 2 Shadow Combos.',
        unlockedSkillName: 'Abyssal Soul-Sever',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'shadowmancer_10',
        name: 'Phantom',
        branchFocus: 'Apex Spectral-Melee Apotheosis & Eternal Night',
        statFocus: '+185% ATK/MAG, +60% CRIT & Buffs',
        signaturePassive:
          'Astral Apotheosis: Ghost Pet synergy (+50%), Shadow hexes, and 5-Stack Melee Finishers converge for cataclysmic true-crit blows.',
        unlockedSkillName: 'Astral Shadow-Apotheosis',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Reaver', focus: 'Mist-Fang ambushes & multi-hit crit builders' },
      { tier: 7, levelReq: 150, name: 'Voidcaller', focus: 'Eclipse Benedictions, Ghost Pet synergy & Void executions' },
      { tier: 8, levelReq: 175, name: 'Netherlord', focus: 'Universal Shadow Anathema & Astral Sovereign edicts' },
      { tier: 9, levelReq: 200, name: 'Archon', focus: 'Phantom Wyrm Breath & dual Astral/Curse storms' },
      { tier: 10, levelReq: 225, name: 'Phantom', focus: 'Apex 5-Combo Shadow-Astral execution ultimates' },
    ],
  },
  monk: {
    id: 'monk',
    title: 'Monk Lineage',
    fantasy:
      'Combo & Stance Martialist — Stance & Chi Striker (STR 15 · DEX 19 · INT 13 · DEF 13). Shift between Tiger, Crane, and Turtle stances to stack Unbroken Flow, wield 2H Quarterstaves (+115% / 2.15× DMG) or fight Unarmed (+260% / 3.6× strike power), and weave Lightning & Air DEX/CRIT techniques.',
    resourceName: 'Chi Mana',
    resourceMax: 90,
    resourceGainRule:
      'Scales with Tier, SPD/MAG & Gear · Unbroken Flow (3 Flow) & Turtle Stance shift restore Chi Mana; Elixirs restore 65% Max.',
    accentHex: '#F59E0B',
    baseStats: { hp: 210, atk: 34, mag: 22, def: 20, spd: 30, crit: 5 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'monk_1',
        name: 'Novice',
        branchFocus: 'Three-Stance Rhythm, Unarmed Strikes & Quarterstaff Forms',
        statFocus: '+26% SPD · +16% CRIT · +22% ATK · +16% HP',
        signaturePassive:
          'Unbroken Flow: Shifting stances grants +1 Flow (max 3). At 3 Flow, the next attack gains +50% damage and refunds 20 Mana.',
        unlockedSkillName: 'Twin-Palm Flurry / Spirit Palm / Thousand-Flow Finisher',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'monk_2',
        name: 'Disciple',
        branchFocus: 'Thunder-Knuckle Strikes & Cyclone Footwork',
        statFocus: '+24% ATK, +20% SPD, +15% CRIT',
        signaturePassive:
          'Iron-Body Breath: Unarmed +260% (3.6×) damage and Quarterstaff +115% (2.15×) bonus carry +15% Armor Penetration.',
        unlockedSkillName: 'Thunder-Palm Strike',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'monk_3',
        name: 'Iron Palm',
        branchFocus: 'Two-Handed Quarterstaff Sweeps & Zephyr Speed',
        statFocus: '+35% ATK, +28% SPD, +18% CRIT',
        signaturePassive:
          'Quarterstaff Harmony: Two-handed Quarterstaves trigger double-hit martial resonance and shred enemy DEF.',
        unlockedSkillName: 'Sky-Splitter Staff',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'monk_4',
        name: 'Windwalker',
        branchFocus: 'Eight-Palm Air Flurries & Evasive Ripostes',
        statFocus: '+48% SPD (DEX), +24% CRIT, +38% ATK',
        signaturePassive:
          'Tempest Footwork: Air & Lightning Monk skills elevate DEX/SPD and Crane Riposte counters deal +30% damage.',
        unlockedSkillName: 'Whirlwind Eight-Palms',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'monk_5',
        name: 'Master',
        branchFocus: 'Tier 5 Bridging Class · 3-Flow Enlightenment & Mystic Convergence',
        statFocus: '+62% ATK/SPD, +28% CRIT',
        signaturePassive:
          'Arhat Meridian: Reaching 3 Flow charges weapons and palms with Storm & Air chi for piercing crits and bridges Mystic spirit paths.',
        unlockedSkillName: 'Storm Arhat Mantra / Astral Lotus Sanctuary',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'monk_6',
        name: 'Thunder Fist',
        branchFocus: 'High-Voltage Martial Combos & Stun Chains',
        statFocus: '+80% ATK, +72% SPD, +34% CRIT',
        signaturePassive:
          'Dragon-Pulse Fist: Stance shifts amplify Lightning & Physical strikes by +20% until end of turn.',
        unlockedSkillName: 'Thunder-Dragon Fist',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'monk_7',
        name: 'Vajra Monk',
        branchFocus: 'Vajra Gale-Palms & Dual Storm-Air Resonance',
        statFocus: '+102% ATK, +88% SPD, +40% CRIT',
        signaturePassive:
          'Vajra Breath: Multi-hit flurries against Stunned foes refresh +1 Flow automatically.',
        unlockedSkillName: 'Vajra Gale-Palm',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'monk_8',
        name: 'Sifu',
        branchFocus: 'Quarterstaff Convergence & Flow Preservation',
        statFocus: '+125% ATK/SPD, +46% CRIT',
        signaturePassive:
          'Sifu’s Equilibrium: All Mastery Branches resonate +15% stronger across Tiger, Crane, and Turtle stances.',
        unlockedSkillName: 'Celestial Sifu Convergence',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'monk_9',
        name: 'Bodhisattva',
        branchFocus: 'Lightning-Lotus Triple Strikes & Permanent DEX Ascension',
        statFocus: '+155% ATK/SPD, +52% CRIT',
        signaturePassive:
          'Bodhisattva Lotus: Unbroken Flow’s +50% empowerment triggers with +25% bonus Crit Damage.',
        unlockedSkillName: 'Bodhisattva Storm-Lotus',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'monk_10',
        name: 'Grandmaster',
        branchFocus: 'Apex Thousand-Palm True Damage & Enlightenment',
        statFocus: '+190% ATK/SPD, +60% CRIT & Chi Mastery',
        signaturePassive:
          'Nirvana Enlightenment: Thousand-Palm Extinction channels pure Astral-Storm True Damage bypassing all defenses.',
        unlockedSkillName: 'Nirvana Thousand-Palm Extinction',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Thunder Fist', focus: 'Lightning-charged fist strikes & stun pressure' },
      { tier: 7, levelReq: 150, name: 'Vajra Monk', focus: 'Vajra Gale-Palm double strikes & defense shatter' },
      { tier: 8, levelReq: 175, name: 'Sifu', focus: 'Quarterstaff & Unarmed convergence with Chi healing' },
      { tier: 9, levelReq: 200, name: 'Bodhisattva', focus: 'Triple-hit Storm-Lotus & permanent DEX/CRIT buffs' },
      { tier: 10, levelReq: 225, name: 'Grandmaster', focus: '540% True Damage Astral-Storm Flow Finisher' },
    ],
  },
  sword_dancer: {
    id: 'sword_dancer',
    title: 'Sword-Dancer Lineage',
    fantasy:
      'Astral Sword-Dancers — Culminating in Tier 10 Ansei (Saint of the Sword · Spirit-Blade & Martial Hybrid). Gains +25% damage with Swords or manifests a Pure Shehai Astral Blade (INT + DEX) when unarmed, orbits up to 3 Spirit Blades (Soul-Forged Edge), and wields Counter, Riposte, and Meditate.',
    resourceName: 'Astral Mana',
    resourceMax: 85,
    resourceGainRule:
      'Scales with Tier, MAG/SPD & Gear · Soul-Forged Edge manifests orbiting Spirit Blades (+15% INT slash & +8% mitigation each); Meditate restores 80% Ward/HP/Mana.',
    accentHex: '#38BDF8',
    baseStats: { hp: 200, atk: 30, mag: 30, def: 20, spd: 28, crit: 5 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'sword_dancer_1',
        name: 'Fencer',
        branchFocus: 'Desert Sword-Forms, Dawn Wards & Astral Feints',
        statFocus: 'STR 16 · DEX 18 · INT 17 · DEF 13 · HP 145 · Mana 95',
        signaturePassive:
          'Counter & Riposte: Dodging an attack immediately grants an extra turn; Defend then Dodge refunds 33% Max Ward. Swords +25% DMG or Unarmed Pure Shehai (INT+DEX).',
        unlockedSkillName: 'Star Cut · Sand Feint · Dawn Ward',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 150,
        milestoneId: 'sword_dancer_2',
        name: 'Duelist',
        branchFocus: 'Mirage Footwork, Sun Parries & Desert Lunges',
        statFocus: '+24% DEX/SPD, +22% INT/MAG, +15% CRIT',
        signaturePassive:
          'Dune Mirage: Evasive parries weave shimmering astral Wards while Twin Slash doubles strike tempo.',
        unlockedSkillName: 'Twin Slash · Sun Parry · Oasis Rest',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 800,
        milestoneId: 'sword_dancer_3',
        name: 'Dancer',
        branchFocus: 'Hymns of Steel, Armor Sundering & Light Arcs',
        statFocus: '+36% ATK/INT, +30% DEX, +18% CRIT',
        signaturePassive:
          'Blade Cadence: Sword songs cleave defenses, dispel enemy buffs, and blind attackers through Solar Parry.',
        unlockedSkillName: 'Sun Slash · Solar Parry · Zenith Guard',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 4500,
        milestoneId: 'sword_dancer_4',
        name: 'Spirit-Fencer',
        branchFocus: 'Unlocks Shehai Manifestation & Soul-Forged Edge',
        statFocus: '+50% INT/DEX, +24% CRIT, +1 Spirit Blade Cap',
        signaturePassive:
          'Soul-Forged Edge: Martial hits & Sword-Forms manifest +1 orbiting Spirit Blade (max 3), each slicing for +15% INT & +8% damage mitigation.',
        unlockedSkillName: 'Summon Blade · Blade Orbit · Ghost Jab · Soul Ward',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 25000,
        milestoneId: 'sword_dancer_5',
        name: 'Blademaster',
        branchFocus: 'Tier 5 Bridging Class · Shehai Mirrors & Cross-Path to Keeper',
        statFocus: '+68% INT/DEX, +30% CRIT',
        signaturePassive:
          'Starlight Imbue: Astral-edged blades pierce cursed foes, mirror incoming spells, and bridge Martial paths into Tier 5 Keeper.',
        unlockedSkillName: 'Star Arc / Sky Mirror / Meteor Flurry / Clear Mind',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 45000,
        milestoneId: 'sword_dancer_6',
        name: 'Sword-Weaver',
        branchFocus: 'Umbral Corona Bursts & Exploding Eclipse Wards',
        statFocus: '+86% INT/DEX, +36% CRIT',
        signaturePassive:
          'Corona Shatter: Void thrusts pierce 40% DEF while Eclipse Wards detonate in astral light upon breaking.',
        unlockedSkillName: 'Dark Corona · Eclipse Ward · Void Pierce',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 90000,
        milestoneId: 'sword_dancer_7',
        name: 'Spellblade',
        branchFocus: 'Spirit-Blade Volleys, Blade Shields & Waltzes',
        statFocus: '+108% INT/DEX, +42% CRIT',
        signaturePassive:
          'Blade Choreography: Orbiting Spirit Blades intercept hits for 50% mitigation or launch in ranged volleys.',
        unlockedSkillName: 'Twin Blades · Blade Shield · Blade Waltz · Blade Volley',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 180000,
        milestoneId: 'sword_dancer_8',
        name: 'Grand Duelist',
        branchFocus: 'Royal Decrees, Star Crowns & Ward-Bypassing Pierces',
        statFocus: '+135% INT/DEX, +48% CRIT',
        signaturePassive:
          'Celestial Corona: Active Spirit Blades energize Corona Spins with +8 Mana per blade and shield-piercing Sky Pierces.',
        unlockedSkillName: 'Astral Aegis · Nova Cleave · Star Haven',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 360000,
        milestoneId: 'sword_dancer_9',
        name: 'Sword Sovereign',
        branchFocus: 'Grand Parries, Dual Blade Storms & Galaxy Cuts',
        statFocus: '+165% INT/DEX, +54% CRIT',
        signaturePassive:
          'Star-Forged Aegis: Grand Parry turns 70% incoming damage aside while calling twin Spirit Blades in an instant.',
        unlockedSkillName: 'Star Flurry · Blade Storm · Grand Parry · Galaxy Cut',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 720000,
        milestoneId: 'sword_dancer_10',
        name: 'Sword Saint',
        branchFocus: 'Saint of the Sword — Atom Split & Pure Shehai Ascension',
        statFocus: 'STR 16 · DEX 18 · INT 17 · DEF 13 · Max HP 145 · Max Mana 95 (+Apex Mastery)',
        signaturePassive:
          'Sword Saint of the Shehai: Unlocks Atom Split (consumes 3 Spirit Blades for 4.2× DEX+INT True Damage), First Mirror, and Tier 10 Mastery Branches.',
        unlockedSkillName: 'Atom Split · Soul Awakening · Astral Reign · Sword Requiem',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Sword-Weaver', focus: 'Exploding Eclipse Wards, Void Pierces & Dusk Drains' },
      { tier: 7, levelReq: 150, name: 'Spellblade', focus: 'Blade Shield interception, Twin Blades & True Focus crits' },
      { tier: 8, levelReq: 175, name: 'Grand Duelist', focus: 'Star Crown multi-blade summons & shield-ignoring Sky Pierce' },
      { tier: 9, levelReq: 200, name: 'Sword Sovereign', focus: 'Double Spirit Blade Storms, Grand Parry & Galaxy Cut' },
      { tier: 10, levelReq: 225, name: 'Sword Saint', focus: 'Saint of the Sword: Atom Split (4.2× DEX+INT True Damage) & Sword Requiem' },
    ],
  },
  skald: {
    id: 'skald',
    title: 'Skald Lineage',
    fantasy:
      'Frontline Nordic rhythm & melody bruiser. Plays 4 monotone melee Notes (Iron Strike D3, Horn Call F3, Steel Ring A3, Battle Cry C4) into a rolling FIFO note buffer to auto-trigger free Songs at end of turn and unleash Crescendo at full Resonance.',
    resourceName: 'Skaldic Cadence',
    resourceMax: 100,
    resourceGainRule:
      'Each Note (I, II, III, IV) plays a synthesized Web Audio pitch, triggers a melee strike + baseline effect, and enters a 3-slot rolling FIFO buffer (4-slot on Harmonic Skald) to auto-trigger Songs at end of turn and charge Song Resonance (0 -> 3) for Crescendo.',
    accentHex: '#D9A441',
    baseStats: { hp: 235, atk: 34, mag: 22, def: 28, spd: 25, crit: 6 },
    milestonesT1toT5: [
      {
        tier: 1,
        levelReq: 1,
        soulCost: 0,
        milestoneId: 'skald_1',
        name: 'Rhymer',
        branchFocus: 'Rolling Note Buffer & Monotone Notes I–IV',
        statFocus: 'ATK, DEF & Cadence Scaling · 3-Slot FIFO Buffer',
        signaturePassive:
          'Worn Fur Cloak & Wooden Shield: Playing Notes I–IV (D3/F3/A3/C4) fills the 3-slot FIFO buffer and auto-triggers free Songs at turn end without timing reflexes.',
        unlockedSkillName: 'Iron Strike (Note I) / Horn Call (Note II) / Steel Ring (Note III) / Battle Cry (Note IV)',
      },
      {
        tier: 2,
        levelReq: 25,
        soulCost: 0,
        milestoneId: 'skald_2',
        name: 'Chanter',
        branchFocus: 'Leather Jerkin & Iron-Rimmed Horn Cadence',
        statFocus: '+16% ATK, +14% DEF, +12% Max HP',
        signaturePassive:
          'Chanted Tempo: Overlapping the trailing note of War-Hymn, Shield-Wall Saga, or Sunder Dirge chains melodies seamlessly.',
        unlockedSkillName: 'Skaldic Guard / War-Hymn & Shield-Wall Saga',
      },
      {
        tier: 3,
        levelReq: 50,
        soulCost: 0,
        milestoneId: 'skald_3',
        name: 'Skald',
        branchFocus: 'Chainmail & Bronze-Banded War-Axe',
        statFocus: '+30% ATK, +24% DEF, +22% MAG',
        signaturePassive:
          'Echoed Discipline: Triggering a Song applies 1-turn Echoed anti-spam lock and advances Song Resonance (1/3 -> 3/3).',
        unlockedSkillName: 'Thunder Drum / Blood-Oath Chant',
      },
      {
        tier: 4,
        levelReq: 75,
        soulCost: 0,
        milestoneId: 'skald_4',
        name: 'Drum-Bearer',
        branchFocus: 'Studded Hide & War-Drum Percussion',
        statFocus: '+46% ATK, +36% DEF, +14% SPD',
        signaturePassive:
          'Heavy Bearded Beat: Storm-Refrain sonic thunder damage and Dissonance debuffs carry extra AoE percussion.',
        unlockedSkillName: 'Storm-Refrain & Sunder Dirge Mastery',
      },
      {
        tier: 5,
        levelReq: 100,
        soulCost: 0,
        milestoneId: 'skald_5',
        name: 'Runesinger',
        branchFocus: 'Carved Shoulder Rune-Plates & Glowing Axe',
        statFocus: '+65% ATK, +48% DEF, +10% CRIT',
        signaturePassive:
          'Rune-Etched Crescendo: Reaching 3/3 Resonance unlocks Crescendo (I→II→III→IV) for a massive multi-hit finale.',
        unlockedSkillName: 'Crescendo & Saga Step',
      },
    ],
    milestonesT6toT10: [
      {
        tier: 6,
        levelReq: 125,
        soulCost: 0,
        milestoneId: 'skald_6',
        name: 'Battle-Skald',
        branchFocus: 'Half-Plate Fur Mantle & Double-Bitted Axe',
        statFocus: '+85% ATK, +65% DEF, +32% Max HP',
        signaturePassive:
          'Horned Iron War-Horn: Amplifies physical burst on War-Hymn and Ward restoration on Shield-Wall Saga.',
        unlockedSkillName: 'Valkyrie Cleave',
      },
      {
        tier: 7,
        levelReq: 150,
        soulCost: 0,
        milestoneId: 'skald_7',
        name: 'Saga-Weaver',
        branchFocus: 'Gold-Trimmed Lamellar & Sonic Weapon Rings',
        statFocus: '+108% ATK, +82% DEF, +45% MAG',
        signaturePassive:
          'Twin Rune-Charms: Sunder Dirge shreds heavy Stagger bars and strips enemy Ward/positive buffs cleanly.',
        unlockedSkillName: 'Twin-Rune Song Resonance',
      },
      {
        tier: 8,
        levelReq: 175,
        soulCost: 0,
        milestoneId: 'skald_8',
        name: 'Storm-Chanter',
        branchFocus: 'Dark Iron Plate, Static Cloak & Brass Horn',
        statFocus: '+132% ATK, +98% DEF, +22% SPD',
        signaturePassive:
          'Storm-Charged Brass: Storm-Refrain sonic surges arc crackling Dissonance across multi-enemy waves.',
        unlockedSkillName: 'Storm-Chant Surge',
      },
      {
        tier: 9,
        levelReq: 200,
        soulCost: 0,
        milestoneId: 'skald_9',
        name: 'High Skald',
        branchFocus: 'Winged Helm & Wolf-Pelt Rune Halberd',
        statFocus: '+158% ATK, +118% DEF, +16% CRIT',
        signaturePassive:
          'War-Chorus Dominion: Blood-Oath Chant lifesteal and Battle Cry next-hit Crit windows sustain brutal frontline duels.',
        unlockedSkillName: 'High-Skald War Chorus',
      },
      {
        tier: 10,
        levelReq: 225,
        soulCost: 0,
        milestoneId: 'skald_10',
        name: 'Master Skald',
        branchFocus: 'Regal Nordic High-King & Golden/Astral Runes',
        statFocus: '+188% ATK, +140% DEF, +60% Max HP',
        signaturePassive:
          'Level 250 Ascension Gateway: Ascend into Harmonic Skald (4-Slot Polyphony Chord Engine) or Iron-Horn Skald (Reverse Tempo Counter-Songs & Death-Horn).',
        unlockedSkillName: 'Ascension: Harmonic Skald / Iron-Horn Skald',
      },
    ],
    apexHorizonT6toT10: [
      { tier: 6, levelReq: 125, name: 'Battle-Skald', focus: 'Half-plate vanguard & War-Hymn burst scaling' },
      { tier: 7, levelReq: 150, name: 'Saga-Weaver', focus: 'Sonic rune-rings & Sunder Dirge breaker tempo' },
      { tier: 8, levelReq: 175, name: 'Storm-Chanter', focus: 'Static brass storm-refrains & AoE Dissonance' },
      { tier: 9, levelReq: 200, name: 'High Skald', focus: 'Winged wolf-pelt vanguard & high-crit melody chains' },
      { tier: 10, levelReq: 225, name: 'Master Skald', focus: 'Ascends to Harmonic Skald or Iron-Horn Skald (Lv 250+)' },
    ],
  },
};

export {
  ANCESTRAL_ECHO_RULES,
  ANCESTRAL_ECHO_RULES as CROSS_CLASS_INHERITANCE_RULES,
  ANCESTRAL_ECHO_CATALOG,
  DEFAULT_STARTER_ECHO_IDS,
  LINEAGE_PROFICIENCIES,
  LINEAGE_THEME_CLASSES,
  applyLineageStatBoosts,
  getActiveResourceUnitLabel,
  getAdaptedSkillCost,
  getSkillHpCost,
  getAncestralEchoById,
  getEchoLineageSynergyBadges,
  getLineageElementDamageMultiplier,
  getLineageProficiency,
  getMaxEchoSlots,
  getSkillLineageSynergyBadges,
  getWardenStartSummonRoll,
  rollWardenStartSummonCount,
  sanitizeInheritedEchoIds,
} from './lineageData';
export type {
  AncestralEchoDefinition,
  LineageProficiencySpec,
  LineageStatBoostSpec,
} from './lineageData';

export const SKILL_CATALOG: SkillDefinition[] = EXCLUSIVE_SKILL_CATALOG;
export { LEGACY_SKILL_ID_ALIASES };

export interface ArchetypeStatGrowthPerLevel {
  hp: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  critPerLevel: number;
}

export const ARCHETYPE_STAT_GROWTH_PER_LEVEL: Record<ArchetypeId, ArchetypeStatGrowthPerLevel> = {
  warrior: { hp: 14.5, atk: 2.1, mag: 0.6, def: 2.0, spd: 0.52, critPerLevel: 0.04 },
  mage: { hp: 9.5, atk: 0.6, mag: 2.5, def: 0.95, spd: 0.62, critPerLevel: 0.04 },
  rogue: { hp: 10.5, atk: 2.05, mag: 0.65, def: 1.0, spd: 0.78, critPerLevel: 0.06 },
  warden: { hp: 13.0, atk: 1.65, mag: 1.75, def: 1.5, spd: 0.56, critPerLevel: 0.04 },
  blood_mage: { hp: 15.0, atk: 0.7, mag: 2.15, def: 1.55, spd: 0.52, critPerLevel: 0.04 },
  exorcist: { hp: 12.0, atk: 0.85, mag: 2.1, def: 1.35, spd: 0.6, critPerLevel: 0.05 },
  shadowmancer: { hp: 11.5, atk: 1.75, mag: 1.85, def: 1.1, spd: 0.6, critPerLevel: 0.04 },
  monk: { hp: 11.5, atk: 1.95, mag: 1.15, def: 1.15, spd: 0.72, critPerLevel: 0.05 },
  sword_dancer: { hp: 10.8, atk: 1.75, mag: 1.75, def: 1.1, spd: 0.7, critPerLevel: 0.05 },
  skald: { hp: 13.8, atk: 1.95, mag: 1.25, def: 1.75, spd: 0.62, critPerLevel: 0.05 },
};

export interface ArchetypeScaledBaseStats {
  hp: number;
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  growth: ArchetypeStatGrowthPerLevel;
  tierMult: number;
  spdTierMult: number;
}

/**
 * Computes a class's base stats at a given Hero Level & Tier.
 * Every level grants visible, class-authentic per-level flat growth scaled gently by Tier,
 * keeping level-ups impactful early on while preserving gear/zodiac/ascension dominance at endgame.
 */
export function computeArchetypeBaseStatsAtProgression(
  archetype: ArchetypeId,
  level: number,
  tier: number
): ArchetypeScaledBaseStats {
  const base = ARCHETYPE_TREES[archetype].baseStats;
  const growth = ARCHETYPE_STAT_GROWTH_PER_LEVEL[archetype];
  const lvlDelta = Math.max(0, Math.floor(level || 1) - 1);
  const tierDelta = Math.max(0, Math.floor(tier || 1) - 1);
  const tierMult = 1 + tierDelta * 0.06;
  const spdTierMult = 1 + tierDelta * 0.03;

  return {
    hp: Math.round((base.hp + growth.hp * lvlDelta) * tierMult),
    atk: Math.round((base.atk + growth.atk * lvlDelta) * tierMult),
    mag: Math.round((base.mag + growth.mag * lvlDelta) * tierMult),
    def: Math.round((base.def + growth.def * lvlDelta) * tierMult),
    spd: Math.round((base.spd + growth.spd * lvlDelta) * spdTierMult),
    crit: Math.min(30, base.crit + Math.floor(lvlDelta * growth.critPerLevel)),
    growth,
    tierMult,
    spdTierMult,
  };
}

export function normalizeLegacySkillId(id: string): string {
  return LEGACY_SKILL_ID_ALIASES[id] ?? id;
}

export function getAllArchetypeMilestones(archId: ArchetypeId): ClassTierMilestone[] {
  const tree = ARCHETYPE_TREES[archId];
  return [...tree.milestonesT1toT5, ...tree.milestonesT6toT10];
}

export function getArchetypeTierSpriteKey(archId: ArchetypeId, tier: number): string {
  const clampedIdx = Math.min(9, Math.max(0, tier - 1));
  if (archId === 'blood_mage') {
    return [
      'blood_mage_t1_acolyte',
      'blood_mage_t2_initiate',
      'blood_mage_t3_crimson_adept',
      'blood_mage_t4_sanguine_scholar',
      'blood_mage_t5_hematic_binder',
      'blood_mage_t6_vesper_mage',
      'blood_mage_t7_sanguimancer',
      'blood_mage_t8_hemomancer',
      'blood_mage_t9_revenant_lord',
      'blood_mage_t10_nosferatu_archon',
    ][clampedIdx];
  }
  if (archId === 'warrior') {
    return [
      'warrior_t1_conscript',
      'warrior_t2_hoplite',
      'warrior_t3_vanguard',
      'warrior_t4_centurion',
      'warrior_t5_mandate',
      'warrior_t6_spartan',
      'warrior_t7_berserker',
      'warrior_t8_paladin',
      'warrior_t9_conqueror',
      'warrior_t10_deicide',
    ][clampedIdx];
  }
  if (archId === 'mage') {
    return [
      'mage_t1_scribe',
      'mage_t2_starreader',
      'mage_t3_hierophant',
      'mage_t4_invoker',
      'mage_t5_archon',
      'mage_t6_chronomancer',
      'mage_t7_astral_weaver',
      'mage_t8_calamity',
      'mage_t9_celestial',
      'mage_t10_pangaean',
    ][clampedIdx];
  }
  if (archId === 'warden') {
    return [
      'warden_t1_grovekeeper',
      'warden_t2_beastcaller',
      'warden_t3_spiritbinder',
      'warden_t4_packlord',
      'warden_t5_worldtree',
      'warden_t6_hydra_tamer',
      'warden_t7_dragon_bonded',
      'warden_t8_titan_caller',
      'warden_t9_primordial_druid',
      'warden_t10_gaia_avatar',
    ][clampedIdx];
  }
  if (archId === 'shadowmancer') {
    return [
      'shadowmancer_t1_acolyte',
      'shadowmancer_t2_spectral_adept',
      'shadowmancer_t3_wraithblade',
      'shadowmancer_t4_umbral_conjurer',
      'shadowmancer_t5_duskweaver',
      'shadowmancer_t6_phantom_reaver',
      'shadowmancer_t7_voidcaller',
      'shadowmancer_t8_nether_sovereign',
      'shadowmancer_t9_abyssal_archon',
      'shadowmancer_t10_astral_shadowlord',
    ][clampedIdx];
  }
  if (archId === 'monk') {
    return [
      'monk_t1_initiate',
      'monk_t2_iron_palm',
      'monk_t3_jade_acolyte',
      'monk_t4_tempest_disciple',
      'monk_t5_storm_arhat',
      'monk_t6_thunder_fist',
      'monk_t7_vajra_mystic',
      'monk_t8_celestial_sifu',
      'monk_t9_astral_bodhisattva',
      'monk_t10_nirvana_sovereign',
    ][clampedIdx];
  }
  if (archId === 'sword_dancer') {
    return [
      'sword_dancer_t1_initiate',
      'sword_dancer_t2_sand_blade',
      'sword_dancer_t3_cantor',
      'sword_dancer_t4_blade_dancer',
      'sword_dancer_t5_star_fencer',
      'sword_dancer_t6_eclipse',
      'sword_dancer_t7_duelist',
      'sword_dancer_t8_astral',
      'sword_dancer_t9_star_forged',
      'sword_dancer_t10_ansei',
    ][clampedIdx];
  }
  if (archId === 'exorcist') {
    return [
      'exorcist_t1_hedge_initiate',
      'exorcist_t2_salt_circle_acolyte',
      'exorcist_t3_reliquary_binder',
      'exorcist_t4_hexbreaker',
      'exorcist_t5_sigil_warden',
      'exorcist_t6_inquisitor_of_ash',
      'exorcist_t7_hellfire_exorcist',
      'exorcist_t8_covenant_arbiter',
      'exorcist_t9_arch_banisher',
      'exorcist_t10_sovereign_of_the_veil',
    ][clampedIdx];
  }
  if (archId === 'skald') {
    return [
      'skald_t1_rhymer',
      'skald_t2_chanter',
      'skald_t3_skald',
      'skald_t4_drum_bearer',
      'skald_t5_runesinger',
      'skald_t6_battle_skald',
      'skald_t7_saga_weaver',
      'skald_t8_storm_chanter',
      'skald_t9_high_skald',
      'skald_t10_master_skald',
    ][clampedIdx];
  }
  return [
    'rogue_t1_pathfinder',
    'rogue_t2_jaguar',
    'rogue_t3_hashashin',
    'rogue_t4_runner',
    'rogue_t5_nightblade',
    'rogue_t6_shinobi',
    'rogue_t7_corsair',
    'rogue_t8_phantom',
    'rogue_t9_reaper',
    'rogue_t10_eclipse',
  ][clampedIdx];
}

export function getMaxUnlockedTier(_unlockedSubClasses: string[]): number {
  // Tier 1–10 progression gates are removed: full Lineage power & all 9 slots are available from the start.
  return 10;
}

export function getAvailableTierAdvancement(
  _hero: Pick<HeroBuildState, 'archetype' | 'level' | 'unlockedSubClasses' | 'vanHelsingQuest'>
): ClassTierMilestone | null {
  // Traditional Tier 1–10 class advancements are removed in favor of Lineage + Ascension + Soul Skill Leveling.
  return null;
}

export function getActiveSkillSlotCap(_maxTier: number): number {
  return 9;
}

export const DRUID_MORPH_SKILLS_BY_FORM: Record<
  DruidFormId,
  [SkillDefinition, SkillDefinition, SkillDefinition]
> = {
  bear: [
    {
      id: 'druid_bear_tectonic_slam',
      name: 'Tectonic Slam',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_bear',
      resourceCost: 22,
      resourceLabel: 'Spirit Bond',
      element: 'earth',
      powerMultiplier: 2.35,
      appliesStatus: 'maimed',
      statusChance: 1.0,
      skillKind: 'skill',
      tacticalRole: 'finisher',
      inheritable: false,
      description:
        'Bear Morph · Heavy ATK + DEF-scaled strike (+45% vs Stunned) that inflicts Maimed and permanently reduces enemy Resistances & Defenses (up to -50%).',
    },
    {
      id: 'druid_bear_earthen_bastion',
      name: 'Earthen Bastion',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_bear',
      resourceCost: 26,
      resourceLabel: 'Spirit Bond',
      element: 'earth',
      powerMultiplier: 0,
      wardGainPct: 0.45,
      wardDamageAbsorbPct: 100,
      wardDurationTurns: 2,
      skillKind: 'spell',
      tacticalRole: 'ward_sustain',
      inheritable: false,
      description:
        'Bear Morph · Grants an Earthen Ward barrier (+45% Max Ward, 100% damage absorption for 2 turns) with a mossy stone shield.',
    },
    {
      id: 'druid_bear_seismic_roar',
      name: 'Seismic Roar',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_bear',
      resourceCost: 20,
      resourceLabel: 'Spirit Bond',
      element: 'earth',
      powerMultiplier: 1.35,
      appliesStatus: 'slowed',
      statusChance: 1.0,
      skillKind: 'skill',
      tacticalRole: 'control',
      inheritable: false,
      description:
        'Bear Morph · Ground-shattering shockwave dealing 135% Earth DMG and applying Slowed for 10 turns.',
    },
  ],
  dire_wolf: [
    {
      id: 'druid_wolf_crimson_rend',
      name: 'Crimson Rend',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_wolf',
      resourceCost: 20,
      resourceLabel: 'Spirit Bond',
      element: 'physical',
      powerMultiplier: 2.25,
      appliesStatus: 'bleeding',
      statusChance: 1.0,
      skillKind: 'skill',
      tacticalRole: 'finisher',
      inheritable: false,
      description:
        'Dire-Wolf Morph · Fast ATK + SPD-scaled claw strike that stacks Bleeding and deals +45% bonus damage to Bleeding foes.',
    },
    {
      id: 'druid_wolf_pack_fang_lunge',
      name: 'Pack-Fang Lunge',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_wolf',
      resourceCost: 26,
      resourceLabel: 'Spirit Bond',
      element: 'blood',
      powerMultiplier: 1.9,
      appliesStatus: 'bleeding',
      statusChance: 1.0,
      secondaryStatus: { id: 'maimed', chance: 1.0 },
      skillKind: 'skill',
      tacticalRole: 'primer',
      inheritable: false,
      description:
        'Dire-Wolf Morph · Sweeping feral pack assault applying Bleeding, Maimed, and Slowed to all opponents.',
    },
    {
      id: 'druid_wolf_sanguine_howl',
      name: 'Sanguine Howl',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_wolf',
      resourceCost: 18,
      resourceLabel: 'Spirit Bond',
      element: 'wind',
      powerMultiplier: 0,
      appliesStatus: 'slowed',
      statusChance: 1.0,
      skillKind: 'skill',
      tacticalRole: 'stance_tempo',
      inheritable: false,
      description:
        'Dire-Wolf Morph · Applies Slowed to the enemy (1–12T) and boosts your SPD +35% (1–12T), each duration rolled independently.',
    },
  ],
  storm_eagle: [
    {
      id: 'druid_eagle_tempest_talon',
      name: 'Tempest Talon',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_eagle',
      resourceCost: 20,
      resourceLabel: 'Spirit Bond',
      element: 'storm',
      powerMultiplier: 2.15,
      skillKind: 'spell',
      tacticalRole: 'builder',
      inheritable: false,
      description:
        'Storm-Eagle Morph · Agile MAG + SPD-scaled strike arcing lightning to a secondary foe and building Storm momentum (+15% SPD/MAG 2T).',
    },
    {
      id: 'druid_eagle_gale_slip',
      name: 'Gale Slip',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_eagle',
      resourceCost: 22,
      resourceLabel: 'Spirit Bond',
      element: 'wind',
      powerMultiplier: 0,
      skillKind: 'spell',
      tacticalRole: 'stance_tempo',
      inheritable: false,
      description:
        'Storm-Eagle Morph · Grants major SPD (+40%), Crit Chance (+28%), and Dodge Chance (+35%) buffs, each rolled independently for 1–12 turns.',
    },
    {
      id: 'druid_eagle_aether_dive',
      name: 'Aether Dive',
      archetype: 'warden',
      tierUnlock: 1,
      levelReq: 1,
      milestoneId: 'warden_druid_eagle',
      resourceCost: 28,
      resourceLabel: 'Spirit Bond',
      element: 'storm',
      secondaryElement: 'astral',
      powerMultiplier: 2.45,
      appliesStatus: 'stunned',
      statusChance: 1.0,
      ignoresStunResistance: true,
      skillKind: 'spell',
      tacticalRole: 'control',
      inheritable: false,
      description:
        'Storm-Eagle Morph · Calls down Storm wrath, unleashes a Primal Aspect Surge arc (+RES Ward), and Stuns the target (1–12T random roll).',
    },
  ],
};

export function getMaxActiveSummons(
  archetype: ArchetypeId,
  _tier: number,
  ascensionId?: ClassAscensionId | null
): number {
  if (
    ascensionId === 'warden_druid' ||
    ascensionId === 'shadowmancer_void_channeler'
  ) {
    return 0;
  }
  if (ascensionId === 'shadowmancer_necro_sovereign') {
    return 6;
  }
  if (ascensionId === 'warden_spirit') {
    return 5;
  }
  // Base Warden and Shadowmancer unleash fleeting Spirit/Spectral Rush attacks rather than persistent pets
  if (archetype === 'warden' || archetype === 'shadowmancer') {
    return 0;
  }
  return MAX_ACTIVE_SUMMONS;
}

export interface ClassResourceBarTheme {
  archetype: ArchetypeId;
  shortLabel: string;
  resourceName: string;
  accentHex: string;
  fillGradient: string;
  borderColor: string;
  textColorClass: string;
  badgeBgClass: string;
}

export const CLASS_RESOURCE_BAR_THEMES: Record<ArchetypeId, ClassResourceBarTheme> = {
  warrior: {
    archetype: 'warrior',
    shortLabel: 'POISE',
    resourceName: 'Stance Poise',
    accentHex: '#F97316',
    fillGradient: 'linear-gradient(90deg, #C2410C 0%, #EA580C 52%, #FB923C 100%)',
    borderColor: 'rgba(249,115,22,0.45)',
    textColorClass: 'text-orange-300',
    badgeBgClass: 'bg-orange-500/15',
  },
  mage: {
    archetype: 'mage',
    shortLabel: 'MANA',
    resourceName: 'Astral Mana',
    accentHex: '#3B82F6',
    fillGradient: 'linear-gradient(90deg, #1D4ED8 0%, #3B82F6 52%, #60A5FA 100%)',
    borderColor: 'rgba(59,130,246,0.48)',
    textColorClass: 'text-blue-300',
    badgeBgClass: 'bg-blue-500/15',
  },
  rogue: {
    archetype: 'rogue',
    shortLabel: 'CHARGES',
    resourceName: 'Shadow & Blood',
    accentHex: '#84CC16',
    fillGradient: 'linear-gradient(90deg, #4D7C0F 0%, #84CC16 52%, #BEF264 100%)',
    borderColor: 'rgba(132,204,22,0.48)',
    textColorClass: 'text-lime-300',
    badgeBgClass: 'bg-lime-500/15',
  },
  warden: {
    archetype: 'warden',
    shortLabel: 'BOND',
    resourceName: 'Spirit Bond',
    accentHex: '#14B8A6',
    fillGradient: 'linear-gradient(90deg, #0F766E 0%, #14B8A6 52%, #5EEAD4 100%)',
    borderColor: 'rgba(20,184,166,0.48)',
    textColorClass: 'text-teal-300',
    badgeBgClass: 'bg-teal-500/15',
  },
  blood_mage: {
    archetype: 'blood_mage',
    shortLabel: 'BLOOD HP',
    resourceName: 'Blood Pact (HP)',
    accentHex: '#EF4444',
    fillGradient: 'linear-gradient(90deg, #991B1B 0%, #DC2626 52%, #FB7185 100%)',
    borderColor: 'rgba(239,68,68,0.52)',
    textColorClass: 'text-red-300',
    badgeBgClass: 'bg-red-500/15',
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    shortLabel: 'FOCUS',
    resourceName: 'Shadow Focus',
    accentHex: '#737880',
    fillGradient: 'linear-gradient(90deg, #565B63 0%, #737880 52%, #9499A3 100%)',
    borderColor: 'rgba(156,163,175,0.48)',
    textColorClass: 'text-gray-300',
    badgeBgClass: 'bg-gray-400/15',
  },
  monk: {
    archetype: 'monk',
    shortLabel: 'CHI MANA',
    resourceName: 'Chi Mana',
    accentHex: '#F59E0B',
    fillGradient: 'linear-gradient(90deg, #B45309 0%, #F59E0B 55%, #FDE047 100%)',
    borderColor: 'rgba(245,158,11,0.52)',
    textColorClass: 'text-amber-300',
    badgeBgClass: 'bg-amber-500/15',
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    shortLabel: 'ASTRAL MANA',
    resourceName: 'Astral Mana',
    accentHex: '#38BDF8',
    fillGradient: 'linear-gradient(90deg, #0369A1 0%, #0EA5E9 52%, #7DD3FC 100%)',
    borderColor: 'rgba(56,189,248,0.52)',
    textColorClass: 'text-sky-300',
    badgeBgClass: 'bg-sky-500/15',
  },
  exorcist: {
    archetype: 'exorcist',
    shortLabel: 'SIGILS',
    resourceName: 'Sigils',
    accentHex: '#EAB308',
    fillGradient: 'linear-gradient(90deg, #CA8A04 0%, #EAB308 52%, #FACC15 100%)',
    borderColor: 'rgba(234,179,8,0.45)',
    textColorClass: 'text-yellow-300',
    badgeBgClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40',
  },
  skald: {
    archetype: 'skald',
    shortLabel: 'CADENCE',
    resourceName: 'Skaldic Cadence',
    accentHex: '#D9A441',
    fillGradient: 'linear-gradient(90deg, #B45309 0%, #D9A441 52%, #FDE047 100%)',
    borderColor: 'rgba(217,164,65,0.52)',
    textColorClass: 'text-amber-200',
    badgeBgClass: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
  },
};

export interface ClassManaPotionConfig {
  usesManaPotion: boolean;
  potionName: string;
  shortName: string;
  resourceName: string;
  restoreLabel: string;
  disabledReason: string;
  accentHex: string;
}

export function getClassManaPotionConfig(
  archetype: ArchetypeId,
  ascensionId?: ClassAscensionId | null
): ClassManaPotionConfig {
  switch (archetype) {
    case 'warrior':
      return {
        usesManaPotion: false,
        potionName: 'Mana Philtre (Unused by Warrior)',
        shortName: 'Mana Philtre',
        resourceName: 'Stance Poise',
        restoreLabel: 'Built via Damage Taken & Guard',
        disabledReason: 'Warriors build Stance Poise from damage received, Strikes, and Guarding instead of Mana Potions.',
        accentHex: '#F97316',
      };
    case 'blood_mage':
      if (ascensionId === 'blood_mage_ward_mage' || ascensionId === 'blood_mage_reaver') {
        return {
          usesManaPotion: true,
          potionName: 'Crimson Sanguine Mana Philtre',
          shortName: 'Mana Philtre',
          resourceName: 'Sanguine Mana',
          restoreLabel: '+65% Max Mana (Blood Ward Mage Standard MP)',
          disabledReason: '',
          accentHex: '#991B1B',
        };
      }
      return {
        usesManaPotion: false,
        potionName: 'Mana Philtre (Unused by Blood Mage)',
        shortName: 'Mana Philtre',
        resourceName: 'Blood Pact (HP)',
        restoreLabel: 'Casts from Max HP',
        disabledReason: 'Blood Mages cast directly from % HP—use Health Potions or Siphon Pulse instead of Mana Potions.',
        accentHex: '#EF4444',
      };
    case 'mage':
      return {
        usesManaPotion: true,
        potionName: 'Lapis Astral Mana Philtre',
        shortName: 'Astral Mana Philtre',
        resourceName: 'Astral Mana',
        restoreLabel: '+65% Max Astral Mana (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#3B82F6',
      };
    case 'rogue':
      return {
        usesManaPotion: true,
        potionName: 'Nightshade Shadow-Mana Phial',
        shortName: 'Shadow-Mana Phial',
        resourceName: 'Shadow & Blood',
        restoreLabel: '+65% Max Charges (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#84CC16',
      };
    case 'warden':
      return {
        usesManaPotion: true,
        potionName: 'Primal Spirit-Mana Draught',
        shortName: 'Spirit-Mana Draught',
        resourceName: 'Spirit Bond',
        restoreLabel: '+65% Max Spirit Bond (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#14B8A6',
      };
    case 'shadowmancer':
      return {
        usesManaPotion: true,
        potionName: 'Umbral Void-Mana Philtre',
        shortName: 'Void-Mana Philtre',
        resourceName: 'Shadow Focus',
        restoreLabel: '+65% Max Shadow Focus (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#737880',
      };
    case 'monk':
      return {
        usesManaPotion: true,
        potionName: 'Jade Chi-Mana Elixir',
        shortName: 'Chi-Mana Elixir',
        resourceName: 'Chi Mana',
        restoreLabel: '+65% Max Chi Mana (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#F59E0B',
      };
    case 'sword_dancer':
      return {
        usesManaPotion: true,
        potionName: 'Shehai Star-Mana Philtre',
        shortName: 'Star-Mana Philtre',
        resourceName: 'Astral Mana',
        restoreLabel: '+65% Max Astral Mana (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#38BDF8',
      };
    case 'skald':
      return {
        usesManaPotion: true,
        potionName: 'Runic Mead-Horn Draught',
        shortName: 'Mead-Horn Draught',
        resourceName: 'Skaldic Cadence',
        restoreLabel: '+65% Max Cadence (Full Out of Combat)',
        disabledReason: '',
        accentHex: '#D9A441',
      };
    default:
      return {
        usesManaPotion: true,
        potionName: 'Mana Philtre',
        shortName: 'Mana Philtre',
        resourceName: 'Sigils',
        restoreLabel: 'Restores Mana / Sigils',
        disabledReason: '',
        accentHex: '#EAB308',
      };
  }
}

export interface ClassShowcaseLoadoutSpec {
  archetype: ArchetypeId;
  loadoutName: string;
  playstyleTag: string;
  summary: string;
  rotationGuide: string;
  minTier: number;
  tierLoadouts: Record<number, string[]>;
}

const WARRIOR_EXCLUSIVE_9 = [
  'warrior_bone_crusher_slam',
  'warrior_ironhide_brace',
  'warrior_hamstring_cleave',
  'warrior_gouging_rend',
  'warrior_concussive_uppercut',
  'warrior_red_mist_whirlwind',
  'warrior_brawlers_second_wind',
  'warrior_relentless_tackle',
  'warrior_butchers_verdict',
];

const OMNIMANCER_EXCLUSIVE_9 = [
  'omnimancer_cinder_lance',
  'omnimancer_riptide_surge',
  'omnimancer_fulmination_arc',
  'omnimancer_permafrost_shard',
  'omnimancer_prismatic_ward',
  'omnimancer_convection_nova',
  'omnimancer_glacial_monsoon',
  'omnimancer_supercell_tempest',
  'omnimancer_cataclysmic_confluence',
];

const ROGUE_EXCLUSIVE_9 = [
  'rogue_decoy_feint',
  'rogue_viper_injector',
  'rogue_serrated_hamstring',
  'rogue_smoke_and_mirrors',
  'rogue_rigged_parry',
  'rogue_cross_cut_flurry',
  'rogue_alchemical_detonation',
  'rogue_ambush_lunge',
  'rogue_masterminds_execution',
];

const WARDEN_EXCLUSIVE_9 = [
  'warden_spirit_hound_lunge',
  'warden_earthen_briars',
  'warden_primal_pack_volley',
  'warden_tidal_stag_surge',
  'warden_tectonic_crag',
  'warden_monsoon_renewal',
  'warden_ursa_morph',
  'warden_fenrir_morph',
  'warden_tempest_roc_morph',
];

const MONK_EXCLUSIVE_9 = [
  'monk_tiger_storm_stance',
  'monk_crane_gale_stance',
  'monk_turtle_stone_stance',
  'monk_meditate',
  'monk_cyclone_palm',
  'monk_avalanche_heel',
  'monk_thunderclap_fist',
  'monk_undertow_counter',
  'monk_four_element_palm_cataclysm',
];

const SHADOWMANCER_EXCLUSIVE_9 = [
  'shadowmancer_rift_edge_slash',
  'shadowmancer_bane_brand_hex',
  'shadowmancer_phantasmal_wraith',
  'shadowmancer_rift_stalker_lunge',
  'shadowmancer_hex_eater_rend',
  'shadowmancer_abyssal_tether',
  'shadowmancer_phase_shift_riposte',
  'shadowmancer_nether_wraith_volley',
  'shadowmancer_astral_cataclysm',
];

const SWORD_DANCER_EXCLUSIVE_9 = [
  'sd_conjure_twin_blades',
  'sd_atom_split',
  'sd_aegis_blade_orbit',
  'sd_crimson_mirage_edge',
  'sd_starfall_flourish',
  'sd_arterial_phantom_thrust',
  'sd_astral_armory_volley',
  'sd_sanguine_blade_waltz',
  'sd_sovereign_star_tempest',
];

const BLOOD_MAGE_EXCLUSIVE_9 = [
  'bm_bloodletting',
  'bm_sanguine_bolt',
  'bm_scarlet_mist',
  'bm_siphon_pulse',
  'bm_mist_form',
  'bm_exsanguinate',
];

const EXORCIST_EXCLUSIVE_9 = [
  'exorcist_salt_circle_ward',
  'exorcist_hexed_chalk_sigil',
  'exorcist_brimstone_flare',
  'exorcist_purge_and_absolve',
  'exorcist_ironbound_chain',
  'exorcist_silver_dusted_shot',
  'exorcist_reliquary_anchor',
  'exorcist_covenant_bargain',
  'exorcist_rite_of_banishment',
];

const SKALD_EXCLUSIVE_9 = [
  'skald_iron_strike',
  'skald_horn_call',
  'skald_steel_ring',
  'skald_battle_cry',
  'skald_crescendo',
  'skald_skaldic_guard',
  'skald_thunder_drum',
  'skald_saga_step',
  'skald_valkyrie_cleave',
];

const allTiersLoadout = (skills: string[]): Record<number, string[]> => ({
  1: skills,
  2: skills,
  3: skills,
  4: skills,
  5: skills,
  6: skills,
  7: skills,
  8: skills,
  9: skills,
  10: skills,
});

export function getLineageDefaultSkillKit(archetype: ArchetypeId): string[] {
  switch (archetype) {
    case 'warrior':
      return [...WARRIOR_EXCLUSIVE_9];
    case 'mage':
      return [...OMNIMANCER_EXCLUSIVE_9];
    case 'rogue':
      return [...ROGUE_EXCLUSIVE_9];
    case 'warden':
      return [...WARDEN_EXCLUSIVE_9];
    case 'monk':
      return [...MONK_EXCLUSIVE_9];
    case 'shadowmancer':
      return [...SHADOWMANCER_EXCLUSIVE_9];
    case 'sword_dancer':
      return [...SWORD_DANCER_EXCLUSIVE_9];
    case 'blood_mage':
      return [...BLOOD_MAGE_EXCLUSIVE_9];
    case 'exorcist':
      return [...EXORCIST_EXCLUSIVE_9];
    case 'skald':
      return [...SKALD_EXCLUSIVE_9];
    default:
      return [];
  }
}

export const CLASS_SHOWCASE_LOADOUTS: Record<ArchetypeId, ClassShowcaseLoadoutSpec> = {
  warrior: {
    archetype: 'warrior',
    loadoutName: 'Bruiser — 9-Skill Lineage Kit',
    playstyleTag: 'Physical Melee · Bleed & Impairments · Grit & Frenzy',
    summary:
      'Complete 9-skill Bruiser roster: build Bruiser Grit & Frenzy, apply Maimed/Slowed/Suspended/Bleed impairments, and execute with Butcher’s Verdict.',
    rotationGuide:
      'Prime Maimed/Slowed/Bleed with Bone-Crusher Slam, Hamstring Cleave & Gouging Rend, stabilize with Ironhide Brace & Second Wind, and finish with Butcher’s Verdict.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(WARRIOR_EXCLUSIVE_9),
  },
  mage: {
    archetype: 'mage',
    loadoutName: 'Elementalist — 9-Skill Lineage Kit',
    playstyleTag: 'Fire · Water · Storm · Ice · Elemental Triad',
    summary:
      'Complete 9-skill Elementalist roster: weave Fire, Water, Storm & Ice spells to charge Elemental Triad cascades behind Prismatic Ward.',
    rotationGuide:
      'Raise Prismatic Ward before your 3rd Triad cast, cycle Cinder Lance, Riptide Surge, Fulmination Arc & Permafrost Shard, and detonate with Cataclysmic Confluence.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(OMNIMANCER_EXCLUSIVE_9),
  },
  rogue: {
    archetype: 'rogue',
    loadoutName: 'Saboteur — 9-Skill Lineage Kit',
    playstyleTag: 'Physical · Poison · Bleed · Rigged Shadow Decoys',
    summary:
      'Complete 9-skill Saboteur roster: rig the arena with Shadow Decoys, inject Venom & Bleed stacks, and cash out with Alchemical Detonation & Mastermind’s Execution.',
    rotationGuide:
      'Plant Decoys via Decoy Feint & Smoke & Mirrors, stack Venom & Bleed with Viper Injector & Serrated Hamstring, and execute with Mastermind’s Execution.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(ROGUE_EXCLUSIVE_9),
  },
  warden: {
    archetype: 'warden',
    loadoutName: 'Shapeshifter — 9-Skill Lineage Kit',
    playstyleTag: 'Physical Caster · Earth/Storm/Water · Spirit Rush & Beast Morphs',
    summary:
      'Complete 9-skill Shapeshifter roster: unleash Physical-scaled Spirit Rushes & elemental barriers, and shift into Bear, Dire-Wolf, or Storm-Eagle 3-skill kits.',
    rotationGuide:
      'Open with Earthen Briars or Spirit Hound Lunge, shift into Ursa/Fenrir/Tempest Roc to stun on morph and unleash your 3-skill Beast Kit, then sustain with Monsoon Renewal.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(WARDEN_EXCLUSIVE_9),
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    loadoutName: 'Realmshifter — 9-Skill Lineage Kit',
    playstyleTag: 'Magic Melee · Curses & Hexes · Spectral Rush',
    summary:
      'Complete 9-skill Realmshifter roster: blink-carve in melee range with Astral rift-blades, brand Curses for Hex Siphon, and unleash Phantasmal Wraith & Rift-Stalker rushes.',
    rotationGuide:
      'Brand the foe with Bane-Brand Hex, unleash Phantasmal Wraith & Rift-Stalker Lunge, sustain with Hex-Eater Rend, and execute with Astral Cataclysm.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(SHADOWMANCER_EXCLUSIVE_9),
  },
  monk: {
    archetype: 'monk',
    loadoutName: 'Physical Elementalist — 9-Skill Lineage Kit',
    playstyleTag: 'Physical Melee · Air/Earth/Storm/Water · 3 Stances & Meditate',
    summary:
      'Complete 9-skill Physical Elementalist roster: weave Tiger-Storm, Crane-Gale & Turtle-Stone stances, cycle 2T Meditate Hyper-Burst, and unleash Four-Element Palm Cataclysm.',
    rotationGuide:
      'Weave your elemental stances, build Chi with Cyclone Palm & Thunderclap Fist, fire Meditate Hyper-Burst, and finish with Four-Element Palm Cataclysm.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(MONK_EXCLUSIVE_9),
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    loadoutName: 'Conjuration — 9-Skill Lineage Kit',
    playstyleTag: 'Magic Melee · Astral Blade Swarm · Bleed & Atom Split',
    summary:
      'Complete 9-skill Conjuration roster: conjure orbiting Spectral Spirit Blades, shred resistance with Astral Armory Volley, and unleash synchronized Atom Split bursts.',
    rotationGuide:
      'Build blades with Conjure Twin Blades & Crimson Mirage-Edge, protect with Aegis Blade-Orbit, shred RES with Astral Armory Volley, and unleash Atom Split.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(SWORD_DANCER_EXCLUSIVE_9),
  },
  blood_mage: {
    archetype: 'blood_mage',
    loadoutName: 'Vampire — 9-Skill Lineage Kit',
    playstyleTag: 'Physical & Magic · Bleed · Blood-Ward & Reave',
    summary:
      'Complete 9-skill Vampire roster: stack Bleed with Nosferatu Fang & Nightlord’s Scythe, fortify Sanguine Carapace, and unleash Reave Execution or Hemorrhage Detonation.',
    rotationGuide:
      'Raise Sanguine Carapace, spread Bleed via Nosferatu Fang & Nightlord’s Scythe, accelerate charge with Crimson Feast, and detonate or execute at 100%.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(BLOOD_MAGE_EXCLUSIVE_9),
  },
  exorcist: {
    archetype: 'exorcist',
    loadoutName: 'Occult Banisher — 9-Skill Lineage Kit',
    playstyleTag: 'Binding Mana · Sigils (0 HP Cost) · Anathema +25%',
    summary:
      'Complete 9-skill Occult Banisher roster: apply Turn-1 Anathema via Hexed Chalk Sigil, raise RES-scaled Salt-Circle & Reliquary Wards, and cash out Binding Sigils with Rite of Banishment.',
    rotationGuide:
      'Open with Hexed Chalk Sigil & Salt-Circle Ward to lock Turn-1 Anathema & build Sigils, weave Brimstone Flare & Silver-Dusted Shot, and Stagger at max Sigils with Rite of Banishment.',
    minTier: 1,
    tierLoadouts: allTiersLoadout(EXORCIST_EXCLUSIVE_9),
  },
  skald: {
    archetype: 'skald',
    loadoutName: 'Skaldic Cadence — 9-Skill Lineage Kit',
    playstyleTag: 'Rolling 3-Slot Note Buffer · Web Audio Notes I–IV · Free Songs & Crescendo',
    summary:
      'Complete 9-skill Skald roster: weave Notes I–IV (Iron Strike D3, Horn Call F3, Steel Ring A3, Battle Cry C4) through your rolling FIFO buffer to auto-trigger Songs at end of turn and unleash Crescendo at 3/3 Resonance.',
    rotationGuide:
      'Chain Notes I→II→IV (War-Hymn), I→III→III (Shield-Wall Saga), II→II→I (Sunder Dirge), IV→II→III (Blood-Oath Chant), and III→IV→II (Storm-Refrain), avoiding 1T Echoed repeats until Resonance hits 3/3 for Crescendo (I→II→III→IV).',
    minTier: 1,
    tierLoadouts: allTiersLoadout(SKALD_EXCLUSIVE_9),
  },
};

export interface AscensionShowcaseLoadoutSpec {
  ascensionId: ClassAscensionId;
  archetype: ArchetypeId;
  loadoutName: string;
  playstyleTag: string;
  summary: string;
  rotationGuide: string;
  tier10Loadout: string[];
}

export const ASCENSION_SHOWCASE_LOADOUTS: Record<ClassAscensionId, AscensionShowcaseLoadoutSpec> = {
  warrior_dreadnought: {
    ascensionId: 'warrior_dreadnought',
    archetype: 'warrior',
    loadoutName: 'Dreadnought Shield-Bastion',
    playstyleTag: 'Mandatory Off-Hand Shield · Stun Immune · DEF+RES Ward & Riposte',
    summary:
      'Full 9-skill Dreadnought Bruiser kit pairing 1H/2H melee with an Off-Hand Shield, DEF+RES Ward generation, and Maimed/Stun counter-stances.',
    rotationGuide:
      'Open with Bone-Crusher Slam & Ironhide Brace to lock DEF/RES Ward & ripostes, stack Bleed/Slowed, and execute with Butcher’s Verdict.',
    tier10Loadout: WARRIOR_EXCLUSIVE_9,
  },
  warrior_berserker: {
    ascensionId: 'warrior_berserker',
    archetype: 'warrior',
    loadoutName: 'Berserker Twin-2H Fury',
    playstyleTag: 'Dual-Wield 2H · 0 Ward · Guaranteed Crit vs Impaired Foes',
    summary:
      'Berserker Bruiser kit omitting Ironhide Brace (no Guard/Shield): leans into 2H dual-wield pressure, guaranteed Crits on Bleeding/Maimed/Slowed/Suspended foes, and Frenzy sustain.',
    rotationGuide:
      'Apply Bleed, Slowed & Suspended via Hamstring Cleave, Gouging Rend & Concussive Uppercut, then unleash guaranteed-Crit Butcher’s Verdicts.',
    tier10Loadout: WARRIOR_EXCLUSIVE_9.filter((id) => id !== 'warrior_ironhide_brace'),
  },
  mage_astral_omnimancer: {
    ascensionId: 'mage_astral_omnimancer',
    archetype: 'mage',
    loadoutName: 'Astral Elementalist Triad',
    playstyleTag: '150% Elemental Echo Surge · Mana -> RES Ward · Prismatic Overheat Guard',
    summary:
      'Full 9-skill Astral Elementalist kit cycling Fire, Water, Storm & Ice to discharge 150% Echo Surges safely behind Prismatic Ward.',
    rotationGuide:
      'Keep Prismatic Ward up before every 3rd Triad element, chain Convection Nova & Glacial Monsoon, and finish with Cataclysmic Confluence.',
    tier10Loadout: OMNIMANCER_EXCLUSIVE_9,
  },
  mage_shadow_weaver: {
    ascensionId: 'mage_shadow_weaver',
    archetype: 'mage',
    loadoutName: 'Shadow-Weaver Spellblade',
    playstyleTag: 'MAG + 65% SPD Scaling · Dodge -> Ward/Mana · Non-Staff Blades',
    summary:
      'Full 9-skill Shadow-Weaver Elementalist kit built for Swords/Daggers/Orbs, weaving melee strikes & elemental debuffs with dodge sustain.',
    rotationGuide:
      'Equip non-staff blades/orbs to avoid the -15% penalty, weave elemental debuffs with MAG + 65% SPD melee pressure, and finish with Cataclysmic Confluence.',
    tier10Loadout: OMNIMANCER_EXCLUSIVE_9,
  },
  rogue_nightblade: {
    ascensionId: 'rogue_nightblade',
    archetype: 'rogue',
    loadoutName: 'Nightblade Rigged Decoys',
    playstyleTag: 'Start w/ 2 Decoys (50% Mirror) · -45% Detonate · +40% DoT Pen',
    summary:
      'Full 9-skill Nightblade Saboteur kit opening with 2 Rigged Decoys, deploying more on skills/dodges, and detonating stacked Venom + Bleed.',
    rotationGuide:
      'Mirror strikes from active Decoys via Decoy Feint & Smoke & Mirrors, inject Venom & Bleed, and finish with Alchemical Detonation & Mastermind’s Execution.',
    tier10Loadout: ROGUE_EXCLUSIVE_9,
  },
  rogue_crimson_duelist: {
    ascensionId: 'rogue_crimson_duelist',
    archetype: 'rogue',
    loadoutName: 'Crimson Duelist Overcrit',
    playstyleTag: '40% Parry · 125% Riposte · +25% Crit/Bleed · 150% Double-Strike',
    summary:
      'Crimson Duelist Saboteur kit omitting Smoke & Mirrors: stacks Bleed for +75% Crit overflow into 150% lifestealing Double-Strikes & 125% Ripostes.',
    rotationGuide:
      'Maintain Rigged Parry & Serrated Hamstring for constant Bleed & Ripostes, then chain Cross-Cut Flurry & Ambush Lunge for 150% Double-Strikes.',
    tier10Loadout: ROGUE_EXCLUSIVE_9.filter((id) => id !== 'rogue_smoke_and_mirrors'),
  },
  warden_spirit: {
    ascensionId: 'warden_spirit',
    archetype: 'warden',
    loadoutName: 'Spirit Warden Pack Master',
    playstyleTag: 'Up to 5 Persistent Spirit Companions · Batched Pack Volleys · Grove Aura',
    summary:
      'Full 9-skill Spirit Warden kit converting Spirit Hound Lunge & Tidal Stag Surge into persistent companions up to 5 active with batched Pack Volleys.',
    rotationGuide:
      'Deploy Spirit Hounds & Ancestral Stag early, fortify with Earthen Briars & Monsoon Renewal, and command synchronized Primal Pack Volleys.',
    tier10Loadout: WARDEN_EXCLUSIVE_9,
  },
  warden_druid: {
    ascensionId: 'warden_druid',
    archetype: 'warden',
    loadoutName: 'Druid Warden Apex Morphs',
    playstyleTag: '0 Summons · Turn-Using Bear/Wolf/Eagle Morph + Stun · 3-Skill Beast Kits',
    summary:
      'Full 9-skill Druid Warden kit: shift into Bear, Dire-Wolf, or Storm-Eagle to stun on shift & swap to 3-skill Beast Kits while converting spirit rushes into Primal Aspect Surges.',
    rotationGuide:
      'Open with Earthen Briars, shift into Bear/Dire-Wolf/Storm-Eagle to stun and execute the 3-skill Beast Kit, and revert cleanly to Humanoid for Monsoon Renewal.',
    tier10Loadout: WARDEN_EXCLUSIVE_9,
  },
  shadowmancer_necro_sovereign: {
    ascensionId: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    loadoutName: 'Necro-Sovereign 6-Summon Cycle',
    playstyleTag: '6 Persistent Summons · Soul-Link Split · Sacrifice -> Abomination',
    summary:
      'Full 9-skill Necro-Sovereign kit turning Phantasmal Wraith & Rift-Stalker Lunge into persistent servitors up to 6 active for Abomination Sacrifice.',
    rotationGuide:
      'Summon 6 spectral servitors with Phantasmal Wraith & Rift-Stalker Lunge, bolster Soul-Link via Abyssal Tether, fire Nether-Wraith Volley, and trigger Sacrifice at 6.',
    tier10Loadout: SHADOWMANCER_EXCLUSIVE_9,
  },
  shadowmancer_void_channeler: {
    ascensionId: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    loadoutName: 'Void-Channeler True Damage',
    playstyleTag: '0 Summons · +18–35% True DMG · Hex Siphon · 4% Recoil (1 HP Floor)',
    summary:
      'Full 9-skill Void-Channeler Realmshifter kit keeping 0 persistent summons while empowering every spectral rush & Astral melee strike with True Damage.',
    rotationGuide:
      'Brand the target with Bane-Brand Hex, shred armor with Rift-Stalker Lunge, heal recoil with Hex-Eater Rend, and execute with Astral Cataclysm.',
    tier10Loadout: SHADOWMANCER_EXCLUSIVE_9,
  },
  monk_eight_limb: {
    ascensionId: 'monk_eight_limb',
    archetype: 'monk',
    loadoutName: 'Eight-Limb Tri-Stance Master',
    playstyleTag: '3 Stances @ 100% · +35% Martial DMG · 2T Meditate (+120% / 0 Exposed)',
    summary:
      'Full 9-skill Eight-Limb Grandmaster kit holding Tiger-Storm, Crane-Gale & Turtle-Stone at 100% potency alongside flawless 2T Meditate Hyper-Bursts.',
    rotationGuide:
      'Activate all 3 elemental stances, fire Meditate Hyper-Burst on 2T cooldown for +120% next strike with zero Exposed, and finish with Four-Element Palm Cataclysm.',
    tier10Loadout: MONK_EXCLUSIVE_9,
  },
  monk_astral: {
    ascensionId: 'monk_astral',
    archetype: 'monk',
    loadoutName: 'Astral Monk Celestial Aegis',
    playstyleTag: 'Pure MAG · 75% DEF/RES Pierce · +40% MAG / +65% Ward · 30% DMG->Ward',
    summary:
      'Astral Monk kit omitting Meditate: converts all Monk skills to pure MAG with 75% DEF/RES pierce and Celestial Aegis Ward conversion.',
    rotationGuide:
      'Weave stances & Thunderclap Fist to fuel Celestial Aegis Ward, redirect hits with Undertow Counter, and pierce 75% defenses with Four-Element Palm Cataclysm.',
    tier10Loadout: MONK_EXCLUSIVE_9.filter((id) => id !== 'monk_meditate'),
  },
  sword_dancer_master_ansei: {
    ascensionId: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    loadoutName: 'Master Ansei 6-Blade Swarm',
    playstyleTag: '+2 Blades/Turn (Cap 6) · 42% DR · 45% Parry / 60% Reflect · 8.0× Atom Split',
    summary:
      'Full 9-skill Master Ansei Conjuration kit building 6 orbiting Spirit Blades for 42% DR, autonomous Parry/Reflect, and 8.0× 100%-cleave Atom Split.',
    rotationGuide:
      'Ramp rapidly to 6 blades with Conjure Twin Blades & Crimson Mirage-Edge, bolster Parry/Reflect with Aegis Blade-Orbit, and unleash 8.0× Atom Split.',
    tier10Loadout: SWORD_DANCER_EXCLUSIVE_9,
  },
  sword_dancer_astral: {
    ascensionId: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    loadoutName: 'Astral Sword-Dancer Arcanist',
    playstyleTag: '135% MAG + 50% Max Mana · 75% RES Pierce · +50% Crit DMG · 25% MP->Ward',
    summary:
      'Full 9-skill Astral Sword-Dancer kit unlocking Wands/Staves/Orbs/Omnimancer gear for massive 135% MAG + 50% Max Mana bursts and Starlight Ward.',
    rotationGuide:
      'Shred resistance with Astral Armory Volley, unleash Starfall Flourish & Sanguine Blade-Waltz to convert Mana into Starlight Ward, and finish with Sovereign Star-Tempest.',
    tier10Loadout: SWORD_DANCER_EXCLUSIVE_9,
  },
  blood_mage_elder: {
    ascensionId: 'blood_mage_elder',
    archetype: 'blood_mage',
    loadoutName: 'Elder Blood Mage — Overflow Surgeon',
    playstyleTag: 'Sanguine Overflow -> Crimson Charge · Blood-Bound Grace · Deep Mist · Crimson Rupture',
    summary:
      'High-risk burst surgeon converting excess Bleed Ward into Crimson Charge stacks to empower Siphon Pulse & Exsanguinate (Crimson Rupture) while weathering heavy hits in Deep Mist.',
    rotationGuide:
      'Open with Bloodletting to spark Self-Bleed + Spell Power, stack Hemorrhage with Sanguine Bolt & Scarlet Mist, tank heavy turns inside Deep Mist -> Lash Out (Crimson Ambush), and detonate Crimson Charge with Siphon Pulse or Exsanguinate.',
    tier10Loadout: BLOOD_MAGE_EXCLUSIVE_9,
  },
  blood_mage_ward_mage: {
    ascensionId: 'blood_mage_ward_mage',
    archetype: 'blood_mage',
    loadoutName: 'Blood Ward Mage — Attritional Drain-Caster',
    playstyleTag: 'Standard MP · Universal Bleed · Regenerating Dark-Crimson Bloodward · Thin Veil',
    summary:
      'Methodical drain-caster spending standard MP instead of HP-as-mana, applying Hemorrhage on every damaging skill and regenerating dark-crimson Bloodward directly off enemy Bleed stacks.',
    rotationGuide:
      'Open with Bloodletting to amplify Bloodward absorption per Bleed stack, blanket foes with Sanguine Bolt & Scarlet Mist, cycle light-MP Mist Form, and cash out stacks via Siphon Pulse or Thin Veil Exsanguinate.',
    tier10Loadout: BLOOD_MAGE_EXCLUSIVE_9,
  },
  blood_mage_crimson_lord: {
    ascensionId: 'blood_mage_elder',
    archetype: 'blood_mage',
    loadoutName: 'Elder Blood Mage — Overflow Surgeon',
    playstyleTag: 'Sanguine Overflow -> Crimson Charge · Blood-Bound Grace · Deep Mist · Crimson Rupture',
    summary:
      'High-risk burst surgeon converting excess Bleed Ward into Crimson Charge stacks to empower Siphon Pulse & Exsanguinate (Crimson Rupture) while weathering heavy hits in Deep Mist.',
    rotationGuide:
      'Open with Bloodletting to spark Self-Bleed + Spell Power, stack Hemorrhage with Sanguine Bolt & Scarlet Mist, tank heavy turns inside Deep Mist -> Lash Out (Crimson Ambush), and detonate Crimson Charge with Siphon Pulse or Exsanguinate.',
    tier10Loadout: BLOOD_MAGE_EXCLUSIVE_9,
  },
  blood_mage_reaver: {
    ascensionId: 'blood_mage_ward_mage',
    archetype: 'blood_mage',
    loadoutName: 'Blood Ward Mage — Attritional Drain-Caster',
    playstyleTag: 'Standard MP · Universal Bleed · Regenerating Dark-Crimson Bloodward · Thin Veil',
    summary:
      'Methodical drain-caster spending standard MP instead of HP-as-mana, applying Hemorrhage on every damaging skill and regenerating dark-crimson Bloodward directly off enemy Bleed stacks.',
    rotationGuide:
      'Open with Bloodletting to amplify Bloodward absorption per Bleed stack, blanket foes with Sanguine Bolt & Scarlet Mist, cycle light-MP Mist Form, and cash out stacks via Siphon Pulse or Thin Veil Exsanguinate.',
    tier10Loadout: BLOOD_MAGE_EXCLUSIVE_9,
  },
  exorcist_damnation: {
    ascensionId: 'exorcist_damnation',
    archetype: 'exorcist',
    loadoutName: 'Vessel of Damnation — Infernal Pact',
    playstyleTag: '5 Infernal Sigils · Infernal Tithe · Condemnation Engine (0 HP Cost)',
    summary:
      'Aligns Slots 8 & 9 with infernal authority: Infernal Tithe (+3 Sigils, +40% Fire/Curse DMG, extends target debuffs) feeds full-stack 5-Sigil Condemnation Engine executions.',
    rotationGuide:
      'Apply Hexed Chalk Sigil & Brimstone Flare, cast Infernal Tithe to hit 5 Infernal Sigils and extend debuffs, and detonate with Condemnation Engine.',
    tier10Loadout: EXORCIST_EXCLUSIVE_9,
  },
  exorcist_grace: {
    ascensionId: 'exorcist_grace',
    archetype: 'exorcist',
    loadoutName: 'Vessel of Grace — Absolution',
    playstyleTag: '4 Grace Sigils · Sanctified Ward · Decree of Absolution (0 HP Cost)',
    summary:
      'Aligns Slots 8 & 9 with celestial absolution: Judicator’s Vow (+2 Grace Sigils, cleanse, RES Ward) fuels Decree of Absolution ignoring 100% RES on Undead, Fiends & Summons.',
    rotationGuide:
      'Maintain Salt-Circle Ward & Reliquary Anchor, convert Pact Marks via Judicator’s Vow, and cash in 4 Grace Sigils with Decree of Absolution.',
    tier10Loadout: EXORCIST_EXCLUSIVE_9,
  },
  skald_harmonic: {
    ascensionId: 'skald_harmonic',
    archetype: 'skald',
    loadoutName: 'Harmonic Skald — Polyphony Chord Engine',
    playstyleTag: '4-Slot FIFO Buffer · Dual-Voice 5th Echo · Overlapping Chord-Triggering · Symphony',
    summary:
      'Expands the Rolling Note Buffer to 4 slots with Dual-Voice 5th harmony damage, back-to-back overlapping 3-note Songs, Twin-Tongue Saga (I→II→III→II), Endless Chorus (IV→III→IV→I), and Symphony of Blood & Iron.',
    rotationGuide:
      'Overlap Storm-Refrain (III→IV→II) into Blood-Oath Chant (IV→II→III) for simultaneous Chord-Triggering, weave Twin-Tongue Saga & Endless Chorus, and finish with Symphony of Blood & Iron.',
    tier10Loadout: SKALD_EXCLUSIVE_9,
  },
  skald_iron_horn: {
    ascensionId: 'skald_iron_horn',
    archetype: 'skald',
    loadoutName: 'Iron-Horn Skald — Dissonance & War-Banner',
    playstyleTag: '2-Slot Enemy Echo · Out-of-Turn Counter-Chant · Horn of Shattering · Death-Horn',
    summary:
      'Adds a 2-slot Enemy Echo bar that automatically triggers free out-of-turn Counter-Chants when foes strike or buff, plus Horn of Shattering (III→II→II), Dirge of the Fallen (III→I→III), and sub-bass Death-Horn.',
    rotationGuide:
      'Taunt enemies with Dirge of the Fallen (III→I→III) to stack War-Hymn multipliers and fill the 2-slot Enemy Echo bar for free Counter-Chants, then shatter Ward with III→II→II and reset enemy turns with Death-Horn.',
    tier10Loadout: SKALD_EXCLUSIVE_9,
  },
};

export function resolveClassShowcaseSkills(
  archetype: ArchetypeId,
  _tier: number,
  _unlockedSubClasses: string[],
  _heroLevel: number,
  ascensionId?: ClassAscensionId | null
): {
  spec: ClassShowcaseLoadoutSpec;
  ascensionSpec: AscensionShowcaseLoadoutSpec | null;
  targetTier: number;
  slotCap: number;
  recommendedIds: string[];
  equippableIds: string[];
  lockedIds: string[];
} {
  const spec = CLASS_SHOWCASE_LOADOUTS[archetype];
  const ascSpec =
    ascensionId && ASCENSION_SHOWCASE_LOADOUTS[ascensionId]?.archetype === archetype
      ? ASCENSION_SHOWCASE_LOADOUTS[ascensionId]
      : null;
  const targetTier = 10;
  const slotCap = getActiveSkillSlotCap(targetTier);
  const rawSource = ascSpec ? ascSpec.tier10Loadout : getLineageDefaultSkillKit(archetype);
  const rawList = rawSource.slice(0, slotCap);
  const skillById = new Map(SKILL_CATALOG.map((s) => [s.id, s]));

  const isAllowedByAscension = (s: SkillDefinition) =>
    !ascensionId || !isSkillForbiddenByAscension(s, ascensionId, archetype).forbidden;

  const validRaw = rawList.filter((id) => {
    const def = skillById.get(id);
    return Boolean(def && isAllowedByAscension(def));
  });
  const equippableIds: string[] = [...validRaw];
  const lockedIds: string[] = [];

  if (equippableIds.length < slotCap) {
    const classPool = SKILL_CATALOG.filter(
      (s) => s.archetype === archetype && isAllowedByAscension(s) && !equippableIds.includes(s.id)
    );
    for (const candidate of classPool) {
      if (equippableIds.length >= slotCap) break;
      equippableIds.push(candidate.id);
    }
  }

  return {
    spec,
    ascensionSpec: ascSpec,
    targetTier,
    slotCap,
    recommendedIds: validRaw,
    equippableIds: equippableIds.slice(0, slotCap),
    lockedIds,
  };
}




