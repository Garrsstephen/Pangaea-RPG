import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  ArchetypeId,
  ARCHETYPE_TREES,
  ClassTierMilestone,
  getAllArchetypeMilestones,
  getArchetypeTierSpriteKey,
} from '../data/classData';
import { CLASS_CODEX_LORE } from '../data/classCodexData';
import { HeroBuildState } from '../types/game';
import { SpriteKey } from './pixelSprites';
import { CharacterVisualKey, resolveHeroVisualKey } from './tileArtRenderer';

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
   */
  resolveVisualKey(hero: HeroBuildState): CharacterVisualKey {
    const ascId = getEffectiveAscensionId(hero);
    return resolveHeroVisualKey(
      hero.archetype,
      hero.equippedSpriteSkin,
      hero.tier,
      ascId,
      hero.druidForm,
      hero.equippedSpecialisationId,
      hero.unlockedSpecialisationIds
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
