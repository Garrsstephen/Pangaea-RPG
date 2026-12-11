import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  ArchetypeId,
  ARCHETYPE_TREES,
  ClassTierMilestone,
  getAllArchetypeMilestones,
  getArchetypeTierSpriteKey,
} from '../data/classData';
import { CLASS_CODEX_LORE } from '../data/classCodexData';
import { HeroBuildState, HeroSpriteSkinId } from '../types/game';
import { SpriteKey } from './pixelSprites';
import { CharacterVisualKey, resolveHeroVisualKey } from './tileArtRenderer';

const DEFAULT_BASE_SUBCLASSES: string[] = [
  'warrior_1',
  'mage_1',
  'rogue_1',
  'warden_1',
  'shadowmancer_1',
  'monk_1',
  'sword_dancer_1',
];

const TIER_CLASS_SKIN_REGEX =
  /^(warrior|mage|rogue|warden|shadowmancer|monk|sword_dancer|blood_mage)_t(\d+)_/;

/**
 * Returns the highest Tier Class (1..10) actually purchased with Souls for `archetype`.
 * Prevents leveling alone from auto-unlocking higher Tier Class sprites before Soul purchase.
 */
export function getPurchasedArchetypeTier(
  archetype: ArchetypeId,
  unlockedSubClasses?: string[] | null
): number {
  const unlocked =
    unlockedSubClasses && unlockedSubClasses.length > 0
      ? unlockedSubClasses
      : DEFAULT_BASE_SUBCLASSES;
  let maxTier = archetype === 'blood_mage' ? 7 : 1;
  const prefix = `${archetype}_`;
  for (const id of unlocked) {
    if (!id.startsWith(prefix)) continue;
    const parsed = Number.parseInt(id.slice(prefix.length), 10);
    if (Number.isFinite(parsed) && parsed > maxTier) {
      maxTier = Math.min(10, Math.max(1, parsed));
    }
  }
  return maxTier;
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
 * Returns true if `skinId` is either not a Tier Class skin, or its Tier Class milestone
 * has actually been unlocked via Souls in `unlockedSubClasses`.
 */
export function isTierClassSkinPurchased(
  skinId: HeroSpriteSkinId | string | null | undefined,
  unlockedSubClasses?: string[] | null
): boolean {
  const info = parseTierClassSkinInfo(skinId);
  if (!info) return true;
  if (info.tier === 1 && info.archetype !== 'blood_mage') return true;
  const unlocked =
    unlockedSubClasses && unlockedSubClasses.length > 0
      ? unlockedSubClasses
      : DEFAULT_BASE_SUBCLASSES;
  return unlocked.includes(info.milestoneId);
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
  /**
   * Strictly resolves the active SpriteKey for the player hero (64-bit HD sprite key).
   */
  resolveActiveSprite(hero: HeroBuildState): SpriteKey {
    const visual = this.resolveVisualKey(hero);
    return visual as SpriteKey;
  },

  /**
   * Strictly resolves the active CharacterVisualKey including Tier 10 Ascensions & Druid forms.
   * Tier Class sprites strictly follow Soul-purchased milestones in `hero.unlockedSubClasses`.
   */
  resolveVisualKey(hero: HeroBuildState): CharacterVisualKey {
    const ascId = getEffectiveAscensionId(hero);
    const purchasedTier = getPurchasedArchetypeTier(hero.archetype, hero.unlockedSubClasses);
    const rawSkin: HeroSpriteSkinId = hero.equippedSpriteSkin ?? 'class_default';
    const effectiveSkin: HeroSpriteSkinId =
      rawSkin !== 'class_default' && !isTierClassSkinPurchased(rawSkin, hero.unlockedSubClasses)
        ? 'class_default'
        : rawSkin;

    return resolveHeroVisualKey(
      hero.archetype,
      effectiveSkin,
      purchasedTier,
      ascId,
      hero.druidForm,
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

    const archetypes: ArchetypeId[] = ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage'];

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
