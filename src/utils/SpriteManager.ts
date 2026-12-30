import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  ArchetypeId,
  ARCHETYPE_TREES,
  ClassTierMilestone,
  getAllArchetypeMilestones,
  getArchetypeTierSpriteKey,
} from '../data/classData';
import { CLASS_CODEX_LORE, CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import { HeroBuildState, HeroSpriteSkinId } from '../types/game';
import { clearHeroSpriteAccentCache, SpriteKey } from './pixelSprites';
import { invalidateHeroTextureCache } from './sprites/hdHeroSprites';
import { invalidateMobVariantCache } from './sprites/hdMobSprites';
import { CharacterVisualKey, resolveHeroVisualKey } from './tileArtRenderer';

let spriteCacheRevision = 0;
const spriteInvalidationListeners = new Set<() => void>();

const TIER_CLASS_SKIN_REGEX =
  /^(warrior|mage|rogue|warden|shadowmancer|monk|sword_dancer|blood_mage|exorcist|skald)_t(\d+)_/;

/**
 * Returns the highest class transformation tier (1..10) unlocked at `heroLevel`
 * based on the archetype's level milestones.
 */
export function getUnlockedTransformationTier(
  archetype: ArchetypeId,
  heroLevel?: number | null
): number {
  const level = typeof heroLevel === 'number' && Number.isFinite(heroLevel) ? heroLevel : 1;
  let highestTier = 1;
  for (const milestone of getAllArchetypeMilestones(archetype)) {
    if (level >= milestone.levelReq && milestone.tier > highestTier) {
      highestTier = Math.min(10, Math.max(1, milestone.tier));
    }
  }
  return highestTier;
}

/**
 * Compatibility helper returning the unlocked transformation tier for `archetype` at `heroLevel`.
 */
export function getPurchasedArchetypeTier(
  archetype: ArchetypeId,
  _unlockedSubClasses?: string[] | null,
  heroLevel?: number | null
): number {
  return getUnlockedTransformationTier(archetype, heroLevel);
}

export function parseTierClassSkinInfo(
  skinId: HeroSpriteSkinId | string | null | undefined
): { archetype: ArchetypeId; tier: number; milestoneId: string } | null {
  if (!skinId || typeof skinId !== 'string') return null;
  const m = TIER_CLASS_SKIN_REGEX.exec(skinId);
  if (!m) return null;
  const archetype = m[1] as ArchetypeId;
  const tier = Number.parseInt(m[2], 10);
  if (!Number.isFinite(tier) || tier < 1 || tier > 10) return null;
  return {
    archetype,
    tier,
    milestoneId: `${archetype}_${tier}`,
  };
}

/**
 * Returns true if `skinId` is unlocked at `heroLevel` (non-tier/custom skins are always allowed;
 * tier transformation skins require reaching their milestone `levelReq`).
 */
export function isTransformationSkinUnlocked(
  skinId: HeroSpriteSkinId | string | null | undefined,
  heroLevel?: number | null,
  unlockedSubClasses?: string[] | null
): boolean {
  const info = parseTierClassSkinInfo(skinId);
  if (!info) return true;
  if (Array.isArray(unlockedSubClasses) && unlockedSubClasses.includes(info.milestoneId)) {
    return true;
  }
  const level = typeof heroLevel === 'number' && Number.isFinite(heroLevel) ? heroLevel : 1;
  const milestone = getAllArchetypeMilestones(info.archetype).find((m) => m.tier === info.tier);
  if (!milestone) return true;
  return level >= milestone.levelReq;
}

/**
 * Compatibility alias checking level-based transformation unlock for `skinId`.
 */
export function isTierClassSkinPurchased(
  skinId: HeroSpriteSkinId | string | null | undefined,
  unlockedSubClasses?: string[] | null,
  heroLevel?: number | null
): boolean {
  return isTransformationSkinUnlocked(skinId, heroLevel, unlockedSubClasses);
}

const ALL_PLAYABLE_ARCHETYPES_FOR_MILESTONES: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'exorcist',
  'skald',
  'blood_mage',
];

/**
 * Ensures all class tier milestones (T1–T10) unlocked at `heroLevel` are recorded persistently
 * in `unlockedSubClasses` so unlocked class transformation sprites stay unlocked permanently.
 */
export function syncUnlockedMilestonesForLevel(
  unlockedSubClasses: string[] | null | undefined,
  heroLevel: number
): string[] {
  const level = typeof heroLevel === 'number' && Number.isFinite(heroLevel) ? heroLevel : 1;
  const next = new Set<string>(Array.isArray(unlockedSubClasses) ? unlockedSubClasses : []);
  for (const arch of ALL_PLAYABLE_ARCHETYPES_FOR_MILESTONES) {
    for (const m of getAllArchetypeMilestones(arch)) {
      if (level >= m.levelReq) {
        next.add(m.milestoneId);
      }
    }
  }
  return Array.from(next);
}

/**
 * If leveling from `prevLevel` to `nextLevel` crosses one or more transformation milestones
 * for `archetype`, returns the sprite skin for the highest newly unlocked milestone so it
 * automatically unlocks and applies on level-up.
 */
export function getAutoTransformationSkinForLevel(
  archetype: ArchetypeId,
  prevLevel: number,
  nextLevel: number
): HeroSpriteSkinId | null {
  if (nextLevel <= prevLevel) return null;
  let newlyUnlockedMilestone: ClassTierMilestone | null = null;
  for (const milestone of getAllArchetypeMilestones(archetype)) {
    if (prevLevel < milestone.levelReq && nextLevel >= milestone.levelReq) {
      if (!newlyUnlockedMilestone || milestone.tier > newlyUnlockedMilestone.tier) {
        newlyUnlockedMilestone = milestone;
      }
    }
  }
  if (!newlyUnlockedMilestone) return null;
  return getArchetypeTierSpriteKey(archetype, newlyUnlockedMilestone.tier) as HeroSpriteSkinId;
}

export interface PlayableClassEncyclopaediaEntry {
  id: string;
  archetype: ArchetypeId;
  tier: number;
  levelReq: number;
  soulCost: number;
  name: string;
  subClassName: string;
  spriteKey: SpriteKey;
  visualKey: CharacterVisualKey;
  origin: string;
  fantasy: string;
  statFocus: string;
  branchFocus: string;
  signaturePassive: string;
  unlockedSkillName: string;
  baseStats: { hp: number; atk: number; mag: number; def: number; spd: number; crit: number };
}

export const SpriteManager = {
  getRevision(): number {
    return spriteCacheRevision;
  },

  subscribeInvalidation(cb: () => void): () => void {
    spriteInvalidationListeners.add(cb);
    return () => {
      spriteInvalidationListeners.delete(cb);
    };
  },

  /**
   * Immediately invalidates cached hero sprite textures/variants/accents and notifies
   * all mounted Overworld, Combat, and Wardrobe renderers to pull the active skin layer.
   */
  invalidateHeroSpriteCache(keys?: string[]): void {
    spriteCacheRevision = (spriteCacheRevision + 1) % 1_000_000;
    clearHeroSpriteAccentCache(keys);
    invalidateHeroTextureCache(keys);
    invalidateMobVariantCache(keys);
    for (const cb of spriteInvalidationListeners) {
      try {
        cb();
      } catch {
        // Ignore subscriber error
      }
    }
  },

  /**
   * Strictly resolves the active SpriteKey for the player hero (64-bit HD sprite key).
   */
  resolveActiveSprite(hero: HeroBuildState): SpriteKey {
    const visual = this.resolveVisualKey(hero);
    return visual as SpriteKey;
  },

  /**
   * Resolves the active CharacterVisualKey including level-unlocked transformations,
   * explicit equipped skins (freely switchable once unlocked), and Level 250+ Ascensions.
   */
  resolveVisualKey(hero: HeroBuildState): CharacterVisualKey {
    const heroLevel = typeof hero.level === 'number' ? hero.level : 1;
    const rawSkin: HeroSpriteSkinId = hero.equippedSpriteSkin ?? 'class_default';
    const effectiveSkin: HeroSpriteSkinId =
      rawSkin !== 'class_default' &&
      !isTransformationSkinUnlocked(rawSkin, heroLevel, hero.unlockedSubClasses)
        ? 'class_default'
        : rawSkin;
    const ascId = effectiveSkin === 'class_default' ? getEffectiveAscensionId(hero) : null;
    const effectiveDruidForm = effectiveSkin === 'class_default' ? hero.druidForm : null;
    const unlockedTier = getUnlockedTransformationTier(hero.archetype, heroLevel);

    return resolveHeroVisualKey(
      hero.archetype,
      effectiveSkin,
      unlockedTier,
      ascId,
      effectiveDruidForm,
      hero.equippedSpecialisationId,
      hero.unlockedSpecialisationIds,
      hero.tier
    );
  },

  /**
   * Retrieves comprehensive encyclopaedia data for all playable lineages and subclasses (Tiers 1-10),
   * serving as the single source of truth for class visuals, skills, and passives.
   */
  getPlayableClassesEncyclopaediaData(): PlayableClassEncyclopaediaEntry[] {
    const entries: PlayableClassEncyclopaediaEntry[] = [];

    const archetypes: ArchetypeId[] = [
      'warrior',
      'mage',
      'rogue',
      'warden',
      'shadowmancer',
      'monk',
      'sword_dancer',
      'exorcist',
      'skald',
      ...(CRIMSON_MOON_DLC_ENABLED ? (['blood_mage'] as ArchetypeId[]) : []),
    ];

    for (const archId of archetypes) {
      const tree = ARCHETYPE_TREES[archId];
      const codex = CLASS_CODEX_LORE[archId];
      getAllArchetypeMilestones(archId).forEach((m: ClassTierMilestone) => {
        const spriteKey = getArchetypeTierSpriteKey(archId, m.tier) as SpriteKey;
        const visualKey = spriteKey as unknown as CharacterVisualKey;

        entries.push({
          id: `${archId}_t${m.tier}`,
          archetype: archId,
          tier: m.tier,
          levelReq: m.levelReq,
          soulCost: m.soulCost,
          name: codex.lineageName,
          subClassName: m.name,
          spriteKey,
          visualKey,
          origin: codex.origin,
          fantasy: codex.creed,
          statFocus: m.statFocus,
          branchFocus: m.branchFocus,
          signaturePassive: m.signaturePassive,
          unlockedSkillName: m.unlockedSkillName,
          baseStats: tree.baseStats,
        });
      });
    }

    return entries;
  },
};