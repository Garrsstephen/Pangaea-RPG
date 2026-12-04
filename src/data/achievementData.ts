import { HeroBuildState, HeroSpriteSkinId } from '../types/game';

export interface AchievementConditionProgress {
  label: string;
  current: number;
  target: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  spriteId: HeroSpriteSkinId;
  spriteName: string;
  spriteOrigin: string;
  difficultyLabel: 'Veteran Grind' | 'Master Grind' | 'Mythic Grind';
  rewardSouls: number;
  description: string;
  getProgress: (hero: HeroBuildState) => AchievementConditionProgress[];
}

export interface TieredAchievementTrack {
  id: string;
  title: string;
  statLabel: string;
  baseMilestone: number;
  baseRewardSouls: number;
  maxTier: number;
  description: string;
  getValue: (hero: HeroBuildState) => number;
}

export interface PendingAchievementUnlock {
  id: string;
  title: string;
  rewardSouls: number;
  subtitle?: string;
  spriteId?: HeroSpriteSkinId;
  spriteName?: string;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function toRomanNumeral(n: number): string {
  return ROMAN_NUMERALS[n - 1] ?? `${n}`;
}

/**
 * Exponential tiered milestone scaling:
 * Milestone_n = Base * 4^(n - 1)
 */
export function getTieredMilestoneTarget(base: number, tier: number): number {
  return Math.round(base * Math.pow(4, Math.max(0, tier - 1)));
}

/**
 * Exponential tiered Souls reward scaling:
 * Reward_n = BaseReward * 3.5^(n - 1)
 */
export function getTieredMilestoneReward(baseReward: number, tier: number): number {
  return Math.round(baseReward * Math.pow(3.5, Math.max(0, tier - 1)));
}

export function getTieredUnlockId(trackId: string, tier: number): string {
  return `${trackId}_t${tier}`;
}

export const TIERED_ACHIEVEMENT_TRACKS: TieredAchievementTrack[] = [
  {
    id: 'tier_steps',
    title: 'Wayfarer of Pangaea',
    statLabel: 'Steps Taken',
    baseMilestone: 50,
    baseRewardSouls: 40,
    maxTier: 7,
    description: 'Traverse the ancient biomes on foot across Pangaea Aeterna.',
    getValue: (h) => h.grind?.totalSteps ?? 0,
  },
  {
    id: 'tier_slain',
    title: 'Scourge of Monsters',
    statLabel: 'Monsters Slain',
    baseMilestone: 10,
    baseRewardSouls: 50,
    maxTier: 7,
    description: 'Purge roaming beasts, guardians, and regional tyrants in combat.',
    getValue: (h) => h.grind?.enemiesSlain ?? 0,
  },
  {
    id: 'tier_echoes',
    title: 'Voice of the Ancestors',
    statLabel: 'Ancestral Echoes Triggered',
    baseMilestone: 5,
    baseRewardSouls: 60,
    maxTier: 7,
    description: 'Channel Ancestral Echo Fragments & Surge Ultimates in turn-based battle.',
    getValue: (h) => h.grind?.ancestralEchoesTriggered ?? 0,
  },
  {
    id: 'tier_synergies',
    title: 'Mythos Alchemist',
    statLabel: 'Synergies Detonated',
    baseMilestone: 10,
    baseRewardSouls: 45,
    maxTier: 7,
    description: 'Trigger elemental synergy reactions to shatter enemy defenses.',
    getValue: (h) => h.grind?.synergiesDetonated ?? 0,
  },
];

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'ach_gilgamesh',
    title: 'Steward of the Great Deluge',
    spriteId: 'gilgamesh',
    spriteName: 'Gilgamesh, King of Uruk',
    spriteOrigin: 'Sumerian Mesopotamia',
    difficultyLabel: 'Veteran Grind',
    rewardSouls: 250,
    description:
      'Chart the super-continent and subdue the twin-river wastes to claim the lapis-crowned regalia of Uruk.',
    getProgress: (h) => [
      { label: 'Monsters Slain', current: h.grind?.enemiesSlain ?? 0, target: 25 },
      { label: 'Watchtower Obelisks', current: h.activatedObeliskIds?.length ?? 0, target: 5 },
      { label: 'Map Revealed %', current: h.grind?.mapExploredPct ?? 0, target: 90 },
    ],
  },
  {
    id: 'ach_jaguar_avatar',
    title: 'Blood of the Fifth Sun',
    spriteId: 'jaguar_avatar',
    spriteName: 'Jaguar-Sun Avatar of Xibalba',
    spriteOrigin: 'Mesoamerican Maya & Toltec',
    difficultyLabel: 'Veteran Grind',
    rewardSouls: 300,
    description:
      'Prove relentless martial ferocity across Pangaea Aeterna to don the spotted pelt and jade plumes of Xibalba.',
    getProgress: (h) => [
      { label: 'Monsters Slain', current: h.grind?.enemiesSlain ?? 0, target: 35 },
      { label: 'Cumulative Damage', current: h.grind?.damageDealtTotal ?? 0, target: 12000 },
    ],
  },
  {
    id: 'ach_vajra_ascendant',
    title: 'Alchemist of Cosmic Rta',
    spriteId: 'vajra_ascendant',
    spriteName: 'Vedic Vajra Ascendant',
    spriteOrigin: 'Vedic & Indus Valley',
    difficultyLabel: 'Master Grind',
    rewardSouls: 600,
    description:
      'Master elemental mythos detonations and ascend past Tier 4 to channel Indra’s crackling astral aura.',
    getProgress: (h) => [
      { label: 'Mythos Synergies Triggered', current: h.grind?.synergiesDetonated ?? 0, target: 20 },
      { label: 'Hero Level', current: h.level, target: 75 },
      { label: 'Shrines Visited', current: h.grind?.shrinesVisited ?? 0, target: 8 },
    ],
  },
  {
    id: 'ach_jade_general',
    title: 'Conqueror of the Nine Cauldrons',
    spriteId: 'jade_general',
    spriteName: 'Jade Mandate General',
    spriteOrigin: 'Dynastic Zhou',
    difficultyLabel: 'Master Grind',
    rewardSouls: 650,
    description:
      'Repeatedly shatter the Cretan Brass Automaton and amass imperial tribute to earn Zhou celadon lamellar.',
    getProgress: (h) => [
      { label: 'Talos Boss Defeated', current: h.grind?.talosSlainCount ?? 0, target: 3 },
      { label: 'Total Gold Earned', current: h.grind?.goldEarnedTotal ?? 0, target: 2500 },
    ],
  },
  {
    id: 'ach_bronze_colossus',
    title: 'Breaker of the Caldera',
    spriteId: 'bronze_colossus',
    spriteName: 'Orichalcum Minotaur Warden',
    spriteOrigin: 'Minoan Knossos',
    difficultyLabel: 'Master Grind',
    rewardSouls: 550,
    description:
      'March endlessly across every ancient biome and purge half a hundred beasts to forge the horned bronze plate.',
    getProgress: (h) => [
      { label: 'Overworld Steps Walked', current: h.grind?.totalSteps ?? 0, target: 350 },
      { label: 'Monsters Slain', current: h.grind?.enemiesSlain ?? 0, target: 50 },
    ],
  },
  {
    id: 'ach_duat_herald',
    title: 'Master of the Unlit Horizon',
    spriteId: 'duat_herald',
    spriteName: 'Eclipse Herald of the Duat',
    spriteOrigin: 'Mythic Underworld Convergence',
    difficultyLabel: 'Mythic Grind',
    rewardSouls: 1200,
    description:
      'Banish Apep three times and master every art of war and synergy to unlock the eclipse-crowned Duat form.',
    getProgress: (h) => [
      { label: 'Apep World Boss Defeated', current: h.grind?.apepSlainCount ?? 0, target: 3 },
      { label: 'Monsters Slain', current: h.grind?.enemiesSlain ?? 0, target: 60 },
      { label: 'Mythos Synergies Triggered', current: h.grind?.synergiesDetonated ?? 0, target: 30 },
    ],
  },
];

export function isAchievementComplete(ach: AchievementDefinition, hero: HeroBuildState): boolean {
  return ach.getProgress(hero).every((cond) => cond.current >= cond.target);
}

export function evaluateAllAchievementUnlocks(hero: HeroBuildState): PendingAchievementUnlock[] {
  const unlockedSet = new Set(hero.unlockedAchievementIds ?? []);
  const pending: PendingAchievementUnlock[] = [];

  for (const track of TIERED_ACHIEVEMENT_TRACKS) {
    const val = track.getValue(hero);
    for (let tier = 1; tier <= track.maxTier; tier++) {
      const unlockId = getTieredUnlockId(track.id, tier);
      if (unlockedSet.has(unlockId)) continue;
      const target = getTieredMilestoneTarget(track.baseMilestone, tier);
      if (val >= target) {
        pending.push({
          id: unlockId,
          title: `${track.title} ${toRomanNumeral(tier)}`,
          rewardSouls: getTieredMilestoneReward(track.baseRewardSouls, tier),
          subtitle: `${track.statLabel}: ${target.toLocaleString()} reached`,
        });
      }
    }
  }

  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (unlockedSet.has(ach.id)) continue;
    if (isAchievementComplete(ach, hero)) {
      pending.push({
        id: ach.id,
        title: ach.title,
        rewardSouls: ach.rewardSouls,
        subtitle: `Mythic Avatar Unlocked: ${ach.spriteName}`,
        spriteId: ach.spriteId,
        spriteName: ach.spriteName,
      });
    }
  }

  return pending;
}
