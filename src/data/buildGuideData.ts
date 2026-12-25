import { ARCHETYPE_TREES, ArchetypeId } from './classData';
import { computeEquippedRegionalSets, LocalForgeEndgameSave } from './forgeEndgameData';
import { RARITY_ORDER, resolveLootInstanceTemplate } from './lootData';
import {
  BuildGuideState,
  ClassGuildBuildQuestState,
  HeroBuildState,
} from '../types/game';

export const LONDINIUM_FORGE_QUEST_REWARD_GOLD = 75;

export function createInitialBuildGuideState(
  archetype: ArchetypeId = 'warrior'
): BuildGuideState {
  return {
    spokeToLondiniumForgeMaster: false,
    acceptedForgeBuildHelper: false,
    claimedForgeTiers: [],
    byClass: {
      [archetype]: {
        stepIndex: 0,
        completedStepIds: [],
      },
    },
  };
}

export function getClassGuildQuestState(
  state: BuildGuideState | undefined,
  archetype: ArchetypeId
): ClassGuildBuildQuestState {
  const existing = state?.byClass?.[archetype];
  if (!existing) {
    return { stepIndex: 0, completedStepIds: [] };
  }
  const steps = GUILD_MASTER_CLASS_CURRICULA[archetype];
  return {
    stepIndex: Math.max(0, Math.min(steps.length - 1, Math.floor(existing.stepIndex ?? 0))),
    completedStepIds: Array.isArray(existing.completedStepIds)
      ? Array.from(new Set(existing.completedStepIds))
      : [],
  };
}

export function sanitizeBuildGuideState(
  raw: Partial<BuildGuideState> | undefined,
  currentArchetype: ArchetypeId
): BuildGuideState {
  const base = createInitialBuildGuideState(currentArchetype);
  if (!raw || typeof raw !== 'object') return base;

  const byClass: Partial<Record<ArchetypeId, ClassGuildBuildQuestState>> = {};
  const validClasses = Object.keys(ARCHETYPE_TREES) as ArchetypeId[];
  if (raw.byClass && typeof raw.byClass === 'object') {
    for (const cls of validClasses) {
      const entry = raw.byClass[cls];
      if (!entry || typeof entry !== 'object') continue;
      const maxIdx = Math.max(0, GUILD_MASTER_CLASS_CURRICULA[cls].length - 1);
      const validIds = new Set(GUILD_MASTER_CLASS_CURRICULA[cls].map((s) => s.id));
      byClass[cls] = {
        stepIndex:
          typeof entry.stepIndex === 'number' && Number.isFinite(entry.stepIndex)
            ? Math.max(0, Math.min(maxIdx, Math.floor(entry.stepIndex)))
            : 0,
        completedStepIds: Array.isArray(entry.completedStepIds)
          ? Array.from(
              new Set(entry.completedStepIds.filter((id): id is string => typeof id === 'string' && validIds.has(id)))
            )
          : [],
      };
    }
  }
  if (!byClass[currentArchetype]) {
    byClass[currentArchetype] = { stepIndex: 0, completedStepIds: [] };
  }

  return {
    spokeToLondiniumForgeMaster: Boolean(raw.spokeToLondiniumForgeMaster),
    acceptedForgeBuildHelper: Boolean(raw.acceptedForgeBuildHelper),
    claimedForgeTiers: Array.isArray(raw.claimedForgeTiers)
      ? Array.from(
          new Set(
            raw.claimedForgeTiers.filter(
              (t): t is number => typeof t === 'number' && Number.isInteger(t) && t >= 1 && t <= 10
            )
          )
        ).sort((a, b) => a - b)
      : [],
    byClass,
  };
}

/**
 * Preserves progress for the previous class while starting an unseen class at step 0
 * or resuming where the player left off when returning to a previously trained class.
 */
export function switchBuildGuideClass(
  prevState: BuildGuideState | undefined,
  prevClass: ArchetypeId,
  nextClass: ArchetypeId
): BuildGuideState {
  const clean = sanitizeBuildGuideState(prevState, prevClass);
  const nextByClass: Partial<Record<ArchetypeId, ClassGuildBuildQuestState>> = {
    ...clean.byClass,
    [prevClass]: getClassGuildQuestState(clean, prevClass),
    [nextClass]: getClassGuildQuestState(clean, nextClass),
  };
  return {
    ...clean,
    byClass: nextByClass,
  };
}

export interface TierClassBlueprint {
  statFocus: string;
  weaponRecommendation: string;
  armorAndSetTip: string;
  skillAndEchoTip: string;
}

export interface TierBuildHelperQuest {
  tier: number;
  questTitle: string;
  biomeLabel: string;
  objectiveSummary: string;
  rewardGold: number;
  rewardSouls: number;
  rewardBossRunes?: number;
  rewardLabel: string;
  evaluateProgress: (
    hero: HeroBuildState,
    forgeEndgame?: LocalForgeEndgameSave
  ) => {
    completed: boolean;
    checks: Array<{ label: string; met: boolean }>;
  };
  getBlueprintForClass: (archetype: ArchetypeId) => TierClassBlueprint;
}

const CLASS_STAT_PRIORITY: Record<ArchetypeId, { early: string; mid: string; end: string }> = {
  warrior: {
    early: 'ATK · DEF · Max HP (scales Fury cap)',
    mid: 'ATK · Armor Penetration · DEF · Max HP',
    end: 'ATK · Crit Chance · DEF · Damage Reduction',
  },
  mage: {
    early: 'MAG · Max Mana · SPD',
    mid: 'MAG · Elemental Power · Crit Chance · Ward',
    end: 'MAG · Tri-Stat Omnimancer (ATK+MAG+SPD) · Mana Scaling',
  },
  rogue: {
    early: 'ATK · SPD · Crit Chance (Arrows scale with SPD)',
    mid: 'ATK · Bow/Dagger Crit · Dodge · SPD',
    end: 'Crit Damage · ATK · Dodge · SPD',
  },
  warden: {
    early: 'MAG · DEF · Max HP (scales Companion & Totems)',
    mid: 'ATK/MAG Hybrid · DEF · Ward · Totem Strength',
    end: 'Hybrid ATK/MAG · Max HP · Summon & Totem Scaling',
  },
  blood_mage: {
    early: 'MAG · Max HP · DEF · RES (HP fuels Blood Pacts)',
    mid: 'MAG · Max HP · DEF · RES · Lifesteal',
    end: 'DEF · RES · Max HP (Main Mitigation) · MAG · Bleed/Lifesteal',
  },
  exorcist: {
    early: 'MAG · RES · Max Ward (Zero HP-Cost Binding Mana)',
    mid: 'MAG · RES · DEF Pierce · SPD',
    end: 'MAG · RES (Scales Ward & Reflect) · Crit · Anathema Mastery',
  },
  shadowmancer: {
    early: 'MAG · Max Mana · SPD',
    mid: 'MAG · Shadow Power · Minion Scaling · Ward',
    end: 'MAG · Dread Summon Cap · Crit · Mana Regen',
  },
  monk: {
    early: 'ATK · SPD · Max Energy (scales Qi/Flow)',
    mid: 'ATK · SPD · Dodge · Combo Multiplier',
    end: 'ATK · SPD · Stance Finisher Crit · Counter',
  },
  sword_dancer: {
    early: 'ATK · SPD · Crit (scales Edge/Spirit Blades)',
    mid: 'ATK · SPD · Crit · Multi-Slash Scaling',
    end: 'ATK · Crit Damage · Blade Resonance · SPD',
  },
  skald: {
    early: 'ATK · DEF · Max HP · MAG (scales Notes & Songs)',
    mid: 'ATK · DEF · MAG · SPD (faster Note chains & Ward)',
    end: 'ATK · Crit · DEF · MAG (Song Payoffs & Crescendo)',
  },
};

const CLASS_WEAPON_PAIRINGS: Record<ArchetypeId, string> = {
  warrior: '2H Greatsword/Greataxe for burst OR Dual-Wield / 1H + Shield for survivability (all non-Mythic weapons equip cleanly).',
  mage: 'Arcane Staff (2H) OR Wand/Blade + Spellbook Tome Off-Hand to stack MAG, Mana Capacity, and high-tier Omnimancer Tri-Stat power.',
  rogue: '1H Bow + Quiver Off-Hand (+25% Bow ATK & arrow scaling), or Twin Daggers / Dual 1H for Crit bursts.',
  warden: 'Nature Staff / Spear + Primal Totem Off-Hand to amplify Companion Bonds & defensive Wards.',
  blood_mage: 'Crimson Scythe / Bloodbrand Blade + Sanguine Grimoire/Relic for Hybrid MAG/HP drain.',
  exorcist: 'Consecrated Silver Blade / Reliquary + Ward Focus',
  shadowmancer: 'Umbral Staff or Ritual Blade + Grimoire/Censer Off-Hand to empower Shadow Summons.',
  monk: 'Quarterstaff (+115% Monk Staff bonus) for wide stance strikes, or empty-hand Unarmed (+260% / 3.6× Strike) without weapons.',
  sword_dancer: 'Twin Katanas/Sabres (+25% Sword-Dancer blade bonus), 1H Katana + Wakizashi, or 1H Wands/Orbs/Staves when ascended as Astral Sword-Dancer.',
  skald: 'Bearded Axe / War-Axe / Seax + Wooden Shield or War-Horn Off-Hand (or 2H Rune-Halberd / Battle-Axe at high tiers).',
};

const TIER_REGIONS: Array<{ tier: number; title: string; biome: string; setRegion: string }> = [
  { tier: 1, title: 'Foundations in Albion', biome: 'T1 · United Kingdom (Londinium)', setRegion: 'Celtic / Albion Starter Set' },
  { tier: 2, title: 'Nordic Fjord Hardening', biome: 'T2 · Scandinavia (Bergen)', setRegion: 'Valkyrie / Fjord Iron Set' },
  { tier: 3, title: 'Iron Woods & Echo Forge', biome: 'T3 · Central Europe (Lübeck)', setRegion: 'Central European / Hoplite Set' },
  { tier: 4, title: 'Marble Forums & Atlantis', biome: 'T4 · Italy (Verona) & Atlantis', setRegion: 'Roman / Marble & Atlantean Set' },
  { tier: 5, title: 'Eclipsed Nile & Sun-Disc', biome: 'T5 · Egypt (Alexandria)', setRegion: 'Sun-Disc / Anubis Set (First Raid Tier)' },
  { tier: 6, title: 'Source of Night & Monsoons', biome: 'T6 · Central Africa (Jinja) & India', setRegion: 'Savanna / Monsoon Stepwell Set' },
  { tier: 7, title: 'Jade Peaks & Rising Sun', biome: 'T7 · China (Dali) & Japan (Orin’s Star-Bell)', setRegion: 'Silk Road / Sakura & Crimson Covenant Set' },
  { tier: 8, title: 'Polar Night & Tectonic Rift', biome: 'T8 · Eastern Europe (Vladivostok) & Iceland (Lv. 250)', setRegion: 'Taiga / Frostglass Iron Set' },
  { tier: 9, title: 'Frost-Fjords & New World', biome: 'T9 · Greenland & The Americas', setRegion: 'Aurora / Jaguar Obsidian Set' },
  { tier: 10, title: 'Songlines, Tartarus & Archive', biome: 'T10 · Australia, Tartarus & Astral Archive', setRegion: 'Dreamtime / Hades & Astral Ultra-Mythic Loadout' },
];

function countEquippedSlots(hero: HeroBuildState): number {
  return Object.values(hero.equippedSlots ?? {}).filter(Boolean).length;
}

function countEquippedAtOrAboveRarity(hero: HeroBuildState, minRarity: 'Standard' | 'Advanced' | 'Legendary' | 'Ornate' | 'Mythic'): number {
  const minRank = RARITY_ORDER.indexOf(minRarity);
  let count = 0;
  for (const instId of Object.values(hero.equippedSlots ?? {})) {
    if (!instId) continue;
    const inst = hero.lootInventory.find((i) => i.instanceId === instId);
    const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
    const rarity = inst?.rarity ?? tpl?.rarity;
    if (rarity && RARITY_ORDER.indexOf(rarity) >= minRank) count++;
  }
  return count;
}

function countSocketedRunes(forgeEndgame?: LocalForgeEndgameSave): number {
  return Object.values(forgeEndgame?.socketedSlotRunes ?? {}).filter(Boolean).length;
}

export const TIER_BUILD_HELPER_GUIDES: TierBuildHelperQuest[] = TIER_REGIONS.map((meta) => {
  const t = meta.tier;
  const rewardGold = t * 120;
  const rewardSouls = t * 85;
  const rewardBossRunes = t >= 5 && t % 2 === 1 ? 1 : undefined;
  const rewardLabel = `+${rewardGold.toLocaleString()} Gold · +${rewardSouls.toLocaleString()} Souls${
    rewardBossRunes ? ` · +${rewardBossRunes} Boss Rune` : ''
  }`;

  return {
    tier: t,
    questTitle: `Tier ${t} Build Helper: ${meta.title}`,
    biomeLabel: meta.biome,
    objectiveSummary:
      t === 1
        ? 'Reach Tier 1, equip at least 3 gear slots (including Weapon), and slot 1 Active Skill.'
        : t === 2
        ? 'Reach Tier 2, equip 4+ gear slots, and hold at least 2 Standard+ rarity pieces.'
        : t === 3
        ? 'Reach Tier 3, equip 5+ gear slots, and unlock or socket 1 Regional Rune or Echo.'
        : t === 4
        ? 'Reach Tier 4, equip 5+ gear slots (3+ Advanced+), and carry 2+ Active Skills.'
        : t === 5
        ? 'Reach Tier 5, activate at least a 2-piece Regional Set bonus, and socket 1+ Rune.'
        : t === 6
        ? 'Reach Tier 6, equip 6+ gear slots (3+ Legendary+), and carry 2+ Echoes.'
        : t === 7
        ? 'Reach Tier 7, equip 6+ slots with 2+ Socketed Runes, and maintain a 2-piece+ Set Bonus.'
        : t === 8
        ? 'Reach Tier 8, equip 7 gear slots (4+ Ornate/Mythic), and equip 4+ Active Skills.'
        : t === 9
        ? 'Reach Tier 9, hold a 4-piece Set Bonus or 1+ Class Mythic, and socket 3+ Runes.'
        : 'Reach Tier 10, equip 7 Ornate/Mythic pieces (3+ Runes socketed), and conquer Endgame Raids for your Ultra-Mythic.',
    rewardGold,
    rewardSouls,
    rewardBossRunes,
    rewardLabel,
    evaluateProgress: (hero, forgeEndgame) => {
      const equippedCount = countEquippedSlots(hero);
      const regionalSets = computeEquippedRegionalSets(
        hero,
        resolveLootInstanceTemplate,
        forgeEndgame?.itemDropBiomes
      ).sets;
      const setBonusCount = regionalSets.filter((s) => s.has2pc).length;
      const hasFourPiece = regionalSets.some((s) => s.has4pc);
      const runeCount = countSocketedRunes(forgeEndgame);
      const activeSkillsCount = (hero.equippedActiveSkillIds ?? []).length;
      const echoCount = (hero.inheritedSkillIds ?? []).length;
      const mythicEquipped = countEquippedAtOrAboveRarity(hero, 'Mythic');

      if (t === 1) {
        const checks = [
          { label: `Hero Tier ≥ 1 (T${hero.tier})`, met: hero.tier >= 1 },
          { label: `Equip 3+ gear slots (${equippedCount}/3)`, met: equippedCount >= 3 },
          { label: `Equip 1+ Active Skill (${activeSkillsCount}/1)`, met: activeSkillsCount >= 1 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 2) {
        const stdCount = countEquippedAtOrAboveRarity(hero, 'Standard');
        const checks = [
          { label: `Reach Tier 2 (T${hero.tier}/2)`, met: hero.tier >= 2 },
          { label: `Equip 4+ gear slots (${equippedCount}/4)`, met: equippedCount >= 4 },
          { label: `Equip 2+ Standard+ items (${stdCount}/2)`, met: stdCount >= 2 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 3) {
        const checks = [
          { label: `Reach Tier 3 (T${hero.tier}/3)`, met: hero.tier >= 3 },
          { label: `Equip 5+ gear slots (${equippedCount}/5)`, met: equippedCount >= 5 },
          { label: `1+ Socketed Rune or 2+ Echoes`, met: runeCount >= 1 || echoCount >= 2 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 4) {
        const advCount = countEquippedAtOrAboveRarity(hero, 'Advanced');
        const checks = [
          { label: `Reach Tier 4 (T${hero.tier}/4)`, met: hero.tier >= 4 },
          { label: `Equip 3+ Advanced+ pieces (${advCount}/3)`, met: advCount >= 3 },
          { label: `Equip 2+ Active Skills (${activeSkillsCount}/2)`, met: activeSkillsCount >= 2 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 5) {
        const checks = [
          { label: `Reach Tier 5 (T${hero.tier}/5)`, met: hero.tier >= 5 },
          { label: `Activate 1+ Set Bonus (2pc/4pc)`, met: setBonusCount >= 1 },
          { label: `Socket 1+ Forge Rune (${runeCount}/1)`, met: runeCount >= 1 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 6) {
        const legCount = countEquippedAtOrAboveRarity(hero, 'Legendary');
        const checks = [
          { label: `Reach Tier 6 (T${hero.tier}/6)`, met: hero.tier >= 6 },
          { label: `Equip 3+ Legendary+ pieces (${legCount}/3)`, met: legCount >= 3 },
          { label: `Attune 2+ Ancestral Echoes (${echoCount}/2)`, met: echoCount >= 2 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 7) {
        const checks = [
          { label: `Reach Tier 7 (T${hero.tier}/7)`, met: hero.tier >= 7 },
          { label: `Equip 6+ gear slots (${equippedCount}/6)`, met: equippedCount >= 6 },
          { label: `Socket 2+ Forge Runes (${runeCount}/2)`, met: runeCount >= 2 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 8) {
        const ornCount = countEquippedAtOrAboveRarity(hero, 'Ornate');
        const checks = [
          { label: `Reach Tier 8 (T${hero.tier}/8)`, met: hero.tier >= 8 },
          { label: `Equip 4+ Ornate/Mythic pieces (${ornCount}/4)`, met: ornCount >= 4 },
          { label: `Equip 4+ Active Skills (${activeSkillsCount}/4)`, met: activeSkillsCount >= 4 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      if (t === 9) {
        const checks = [
          { label: `Reach Tier 9 (T${hero.tier}/9)`, met: hero.tier >= 9 },
          { label: `Activate 4pc Set or 1+ Mythic (${hasFourPiece ? '4pc' : `${mythicEquipped} Mythic`})`, met: hasFourPiece || mythicEquipped >= 1 },
          { label: `Socket 3+ Forge Runes (${runeCount}/3)`, met: runeCount >= 3 },
        ];
        return { completed: checks.every((c) => c.met), checks };
      }
      const endOrnateCount = countEquippedAtOrAboveRarity(hero, 'Ornate');
      const checks = [
        { label: `Reach Tier 10 (T${hero.tier}/10)`, met: hero.tier >= 10 },
        { label: `Full 7-slot Ornate/Mythic Kit (${endOrnateCount}/7)`, met: endOrnateCount >= 7 },
        { label: `Socket 3+ Runes (${runeCount}/3) & Challenge Raid`, met: runeCount >= 3 },
      ];
      return { completed: checks.every((c) => c.met), checks };
    },
    getBlueprintForClass: (archetype) => {
      const sp = CLASS_STAT_PRIORITY[archetype];
      const statFocus = t <= 3 ? sp.early : t <= 7 ? sp.mid : sp.end;
      const skillTarget = Math.min(6, Math.max(1, Math.ceil(t * 0.6)));
      return {
        statFocus,
        weaponRecommendation:
          t >= 7
            ? `${CLASS_WEAPON_PAIRINGS[archetype]} (Hunt Tier ${t} bosses, Raids & Dungeons for Mythic & Ultra-Mythic drops!)`
            : CLASS_WEAPON_PAIRINGS[archetype],
        armorAndSetTip: `Collect ${meta.setRegion} armor pieces — click any item in Equipment to inspect 2-piece & 4-piece bonuses. Salvage spare drops to craft Runes using materials in your Inventory.`,
        skillAndEchoTip: `Maintain ${skillTarget}+ Active Skills tuned to ${ARCHETYPE_TREES[archetype].title} and check your Class Sub-Tree as you clear Tier ${t} milestones.`,
      };
    },
  };
});

// ==================== GUILD MASTER PER-CLASS BUILD CRAFTING CURRICULUM ====================

export interface GuildMasterBuildStep {
  id: string;
  stepNumber: number;
  title: string;
  lessonSummary: string;
  buildRules: string[];
  objectiveText: string;
  rewardGold: number;
  rewardSouls: number;
  checkReady: (
    hero: HeroBuildState,
    forgeEndgame?: LocalForgeEndgameSave
  ) => { current: number; target: number; ready: boolean };
}

interface ClassCurriculumTheme {
  resourceMechanic: string;
  weaponRule: string;
  elementFocus: string;
  setGoal: string;
  echoCombo: string;
  mythicPinnacle: string;
}

const CLASS_CURRICULUM_THEMES: Record<ArchetypeId, ClassCurriculumTheme> = {
  warrior: {
    resourceMechanic:
      'Your Fury Gauge no longer caps at a flat 100 — it scales dynamically with Warrior Tier, ATK, and Heavy Armor pieces. Keep HP steady while unloading Rage Cleaves.',
    weaponRule:
      'You can equip ANY non-Mythic weapon (Swords, Axes, Hammers, Staves, even Bows) and Shield Off-Hands, while 2H Greatswords trade Off-Hand for raw strike scaling.',
    elementFocus:
      'Pair Physical Cleaves with Fire or Lightning primers to crack high-DEF bosses via Armor Break and Burn stacks.',
    setGoal:
      'Inspect armor cards directly in Equipment to target a 2-piece Vanguard defensive bonus first, then complete a 4-piece warlord set.',
    echoCombo:
      'Inherit an Ancestral Echo from Warden or Sword-Dancer to patch sustained Ward/Counter damage between heavy Warrior turns.',
    mythicPinnacle:
      'Collect 20 Warrior Mythics across Tiers 7–10 and claim either of the 2 Pinnacle Ultra-Mythics forged for Dreadnought Warrior or Berserker Warrior.',
  },
  mage: {
    resourceMechanic:
      'Your Mana Reservoir scales with MAG gear, Tome Off-Hands, and Arcana Runes — never stuck at 100. Fuel Elemental Triad chains and Astral convergence across all 9 spells.',
    weaponRule:
      'All non-Mythic Weapons and Off-Hands are open to Omnimancers: pair a 1H Wand/Rod with a Spellbook Tome for massive MAG + Max Mana, or wield a 2H Staff.',
    elementFocus:
      'Stack two contrasting elements (Solar + Frost or Storm + Arcane) so skills ignite elemental combos and trigger high-tier Omnimancer multi-element echoes.',
    setGoal:
      'Click equipped Helmet/Chest/Legs/Boots to inspect 2pc and 4pc Spellweaver bonuses that amplify MAG and Ward generation.',
    echoCombo:
      'Slot a Shadowmancer or Warden Ancestral Echo for Mana-on-hit sustain or Ward amplification.',
    mythicPinnacle:
      'Hunt Tier 7–10 bosses, Raids & Dungeons for 20 Omnimancer Mythics plus 2 Pinnacle Ultra-Mythics for Astral Elementalist & Shadow-Weaver Omnimancer.',
  },
  rogue: {
    resourceMechanic:
      'Your Shadow Energy & Quiver Arrow capacity scale off SPD, Rogue Tier, and Gear! Bows consume Quiver Arrows for high-crit volleys that recharge quickly.',
    weaponRule:
      'Pair a 1H Bow with a Quiver Off-Hand (+25% Bow ATK & Arrow Capacity — Quivers pair exclusively with Bows!). Prefer melee? Twin Daggers / Dual 1H shred fast targets.',
    elementFocus:
      'Blend Wind/Poison/Shadow strikes with Crit Rate modifiers to trigger Bleed, Poison, and multi-hit Finishers.',
    setGoal:
      'Inspect Rogue/Scout armor directly in Equipment to build 2pc Dodge + SPD, climbing into a 4pc Ambush Crit set.',
    echoCombo:
      'Adopt a Sword-Dancer or Monk Echo to multiply follow-up strikes and counter-evasion.',
    mythicPinnacle:
      'Hunt Tier 7–10 encounters for 20 Rogue Mythics and 2 Pinnacle Ultra-Mythics built for Nightblade Rogue & Crimson Duelist Rogue.',
  },
  warden: {
    resourceMechanic:
      'Primal Spirit scales with Tier, Nature MAG, and Max HP — empowering companion beasts, totems, and defensive Wards far above base 100.',
    weaponRule:
      'Equip any non-Mythic Weapon (Spear, Axe, Staff, Bow) paired with a Primal Totem or Shield Off-Hand (Wardens gain extra Beast/Totem synergy!).',
    elementFocus:
      'Combine Earth/Nature Wards with Frost or Poison debuffs so your companion and pets outlast long Raid gauntlets.',
    setGoal:
      'Inspect Leather/Grove pieces in Equipment to stack 2pc Ward Regeneration and 4pc Companion Power.',
    echoCombo:
      'Pair Warrior Fortitude or Omnimancer Barrier Echoes to shield both hero and summoned beasts simultaneously.',
    mythicPinnacle:
      'Collect 20 Warden Mythics across Tiers 7–10 and 2 Pinnacle Ultra-Mythics empowering Spirit Warden & Druid Warden.',
  },
  blood_mage: {
    resourceMechanic:
      'Blood Pact Essence casts directly from Max HP — turning stacked Vitality & Crimson Ward into overwhelming blood surges.',
    weaponRule:
      'Any non-Mythic scythe, blade, or staff works cleanly; pair a Crimson weapon with a Sanguine Relic for Lifesteal + Ward.',
    elementFocus:
      'Cycle Crimson Bleed primers before Blood-Cost finishers, balancing HP spending with drain sustain.',
    setGoal:
      'Inspect Eastern European/Sanguine gear cards in Equipment to unlock 2pc Lifesteal and 4pc Blood Surge bonuses.',
    echoCombo:
      'Link an Omnimancer Ward Echo or Warrior Armor Echo to cushion HP-cast bursts.',
    mythicPinnacle:
      'Twenty Blood Mage Mythics and 2 Pinnacle Ultra-Mythics (Crimson Lord Blood Mage & Reaver Mage) await Raid & Dungeon victors.',
  },
  exorcist: {
    resourceMechanic:
      'Exorcist Sigils build during Sacred and Profane rites, empowering Anathema purges and ascension finishers.',
    weaponRule:
      'Pair a consecrated blade, stake, or stave with a Relic or Focus off-hand suited to your Vessel of Grace or Vessel of Damnation path.',
    elementFocus:
      'Alternate status primers and Sigil generators before triggering high-impact Anathema bursts.',
    setGoal:
      'Review armor set thresholds in Equipment to stack Ward, sustain, and status potency for prolonged banish fights.',
    echoCombo:
      'Combine with an Omnimancer Ward Echo or Shadowmancer Curse Echo to stabilize survivability between purge windows.',
    mythicPinnacle:
      'Twenty Exorcist Mythics and 2 Pinnacle Ultra-Mythics (Vessel of Grace & Vessel of Damnation) unlock through high-tier Raids and Dungeons.',
  },
  shadowmancer: {
    resourceMechanic:
      'Dread Mana scales with MAG gear, Grimoires, and Tier so multi-minion Summons and Umbral Curses never stall at a flat 100 ceiling.',
    weaponRule:
      'Wield any non-Mythic Ritual Blade/Staff alongside a Grimoire or Focus Off-Hand to maximize Dread Capacity and Summon potency.',
    elementFocus:
      'Layer Shadow/Necrotic Curses with Frost Slows to control bosses while summoned shades shred shields.',
    setGoal:
      'Click armor cards in Equipment to track your 2pc Minion ATK and 4pc Soul Harvest set thresholds.',
    echoCombo:
      'Weave in an Omnimancer Arcane Echo or Rogue Crit Echo to spike burst turns during summon downtime.',
    mythicPinnacle:
      'Collect 20 Shadowmancer Mythics plus 2 Pinnacle Ultra-Mythics for Necro-Sovereign Shadowmancer & Void-Channeler Shadowmancer.',
  },
  monk: {
    resourceMechanic:
      'Qi & Stance Flow scale off ATK, SPD, Tier, and Martial Gear — fuel longer Stance chains and explosive Palm Finishers without hitting an artificial 100 wall.',
    weaponRule:
      'Quarterstaves grant +115% (2.15×) Monk Staff bonus, Unarmed hands hit for +260% (3.6×), while any non-Mythic Weapon + Charm/Off-Hand remains freely equippable when adapting builds.',
    elementFocus:
      'Rotate Wind/Storm stances with Solar Palm finishers to build combo stacks and Dodge counters.',
    setGoal:
      'Inspect Eastern/Monastery pieces in Equipment for 2pc SPD/Dodge and 4pc Stance Finisher scaling.',
    echoCombo:
      'Cross-train a Sword-Dancer Echo or Warden Ward Echo for sustained survivability in deep Dungeon waves.',
    mythicPinnacle:
      'Claim 20 Monk Mythics and 2 Pinnacle Ultra-Mythics for Eight-Limb Grandmaster Monk & Astral Monk.',
  },
  sword_dancer: {
    resourceMechanic:
      'Blade Resonance scales dynamically with SPD, ATK, and Tier — letting you maintain spinning Spirit Blades and lethal multi-slash bursts.',
    weaponRule:
      'Sabres, Katanas, and Twin Blades trigger +25% Sword-Dancer Blade Bonus; Astral Sword-Dancer Ascension also unlocks 1H Wands, Omnimancer armor, staves, orbs & Mythics.',
    elementFocus:
      'Chain Wind/Lightning Slash builders into Spirit Blade detonations for high Crit multi-hits.',
    setGoal:
      'Click any Eastern/Duelist piece in Equipment to inspect how 2pc and 4pc bonuses multiply Crit & Blade Resonance.',
    echoCombo:
      'Inherit a Rogue Crit Echo or Monk Stance Echo to snowball turn-one Speed dominance.',
    mythicPinnacle:
      'Pantheon Raids & endgame encounters guard 20 Sword-Dancer Mythics and 2 Pinnacle Ultra-Mythics for Master Ansei Sword-Dancer & Astral Sword-Dancer.',
  },
  skald: {
    resourceMechanic:
      'Skaldic Cadence fuels your 4 Monotone Notes (I: Iron Strike, II: Horn Call, III: Steel Ring, IV: Battle Cry) into a Rolling Note Buffer that auto-triggers free end-of-turn Songs and builds 3/3 Resonance for Crescendo.',
    weaponRule:
      'Pair a 1H Bearded Axe or Seax with a War-Horn or Shield Off-Hand for steady frontline durability, or wield a 2H Nordic Battle-Axe/Halberd for heavier War-Hymn bursts.',
    elementFocus:
      'Weave Physical melee Notes into Storm-Refrain (III→IV→II) sonic AoE + Dissonance, Sunder Dirge (II→II→I) Stagger breaks, and Blood-Oath Chant sustain.',
    setGoal:
      'Inspect Scandinavian/Fjord armor cards in Equipment for 2pc DEF + ATK and 4pc War-Chorus scaling.',
    echoCombo:
      'Link a Warrior Fortitude Echo or Omnimancer Storm Echo to deepen Stagger breaks and sonic Song damage.',
    mythicPinnacle:
      'Hunt Tier 7–10 encounters for 20 Skald Mythics and 2 Pinnacle Ultra-Mythics crafted for Harmonic Skald & Iron-Horn Skald.',
  },
};

function buildClassCurriculum(archetype: ArchetypeId): GuildMasterBuildStep[] {
  const tree = ARCHETYPE_TREES[archetype];
  const theme = CLASS_CURRICULUM_THEMES[archetype];
  return [
    {
      id: `${archetype}_step_1_resource`,
      stepNumber: 1,
      title: `1. ${tree.title} Identity & Scaled Resource`,
      lessonSummary: theme.resourceMechanic,
      buildRules: [
        `Inspect Hero Status to view how ${tree.resourceName} scales above 100 with Level, Tier, and Gear.`,
        'Equipped items and Runes increase maximum resource capacity directly.',
      ],
      objectiveText: `Review the ${tree.title} blueprint and verify at least 1 Weapon & 1 Skill equipped.`,
      rewardGold: 60,
      rewardSouls: 45,
      checkReady: (hero) => {
        const hasWeapon = Boolean(hero.equippedSlots?.Weapon);
        const hasSkill = (hero.equippedActiveSkillIds ?? []).length >= 1;
        const met = (hasWeapon ? 1 : 0) + (hasSkill ? 1 : 0);
        return { current: met, target: 2, ready: met >= 2 };
      },
    },
    {
      id: `${archetype}_step_2_weapons`,
      stepNumber: 2,
      title: '2. Weapon, Off-Hand & Handedness Synergy',
      lessonSummary: theme.weaponRule,
      buildRules: [
        'All non-Mythic Weapons & Off-Hands can be equipped by every class.',
        '2-Handed Weapons lock the Off-Hand slot for stronger single-weapon stats; 1H Bows pair strictly with Quivers.',
        'All Mythic & Ultra-Mythic drops remain strictly bound to their matching class.',
      ],
      objectiveText: 'Equip at least 3 Gear Slots (inspect any item in Equipment to check bonuses).',
      rewardGold: 95,
      rewardSouls: 70,
      checkReady: (hero) => {
        const count = countEquippedSlots(hero);
        return { current: Math.min(3, count), target: 3, ready: count >= 3 };
      },
    },
    {
      id: `${archetype}_step_3_sets`,
      stepNumber: 3,
      title: '3. Crafting with Regional 2pc & 4pc Gear Sets',
      lessonSummary: theme.setGoal,
      buildRules: [
        'Click any piece of gear in Equipment to inspect its 2-piece and 4-piece Set effects directly.',
        'Crafting materials reside in your Inventory pouch — salvage duplicates to stockpile regional essences.',
      ],
      objectiveText: 'Equip 5+ Gear Slots or activate a 2-piece Set Bonus.',
      rewardGold: 130,
      rewardSouls: 95,
      checkReady: (hero, forgeEndgame) => {
        const eq = countEquippedSlots(hero);
        const hasSet = computeEquippedRegionalSets(
          hero,
          resolveLootInstanceTemplate,
          forgeEndgame?.itemDropBiomes
        ).sets.some((s) => s.has2pc);
        return {
          current: hasSet ? 5 : Math.min(5, eq),
          target: 5,
          ready: hasSet || eq >= 5,
        };
      },
    },
    {
      id: `${archetype}_step_4_skills`,
      stepNumber: 4,
      title: `4. ${tree.title} Skill Rotation & Elements`,
      lessonSummary: theme.elementFocus,
      buildRules: [
        'Sort Skills by Tier or Cost in the Skills menu to fill your Active Loadout cleanly.',
        'Combine a low-cost builder/primer with an Elemental finisher matching your strongest stat.',
      ],
      objectiveText: 'Equip at least 3 Active Skills OR slot 1 Forge Rune into your gear.',
      rewardGold: 170,
      rewardSouls: 120,
      checkReady: (hero, forgeEndgame) => {
        const sk = (hero.equippedActiveSkillIds ?? []).length;
        const runes = countSocketedRunes(forgeEndgame);
        return {
          current: runes >= 1 ? 3 : Math.min(3, sk),
          target: 3,
          ready: sk >= 3 || runes >= 1,
        };
      },
    },
    {
      id: `${archetype}_step_5_echoes`,
      stepNumber: 5,
      title: '5. Ancestral Echoes & Sub-Class Blending',
      lessonSummary: theme.echoCombo,
      buildRules: [
        'Unlock Sub-Class nodes in your Lineage tree to expand Echo capacity.',
        'Socket Elemental Runes from your Inventory Materials inside the Rune Forge tab.',
      ],
      objectiveText: 'Attune 2+ Ancestral Echoes & reach Tier 3+.',
      rewardGold: 220,
      rewardSouls: 165,
      checkReady: (hero) => {
        const e = (hero.inheritedSkillIds ?? []).length;
        const ready = e >= 2 && hero.tier >= 3;
        return {
          current: (hero.tier >= 3 ? 1 : 0) + Math.min(2, e),
          target: 3,
          ready,
        };
      },
    },
    {
      id: `${archetype}_step_6_mythics`,
      stepNumber: 6,
      title: '6. Class Mythics & Ultra-Mythic',
      lessonSummary: theme.mythicPinnacle,
      buildRules: [
        'Every class features 20 class-exclusive Mythics across Tiers 7–10 plus 2 Pinnacle Ultra-Mythics (unrestricted by biome, dropping only for their matching class).',
        'Challenge Pantheon Raids, Dungeons, Colosseum, and the Shattered Gauntlet to awaken Mythic & Ultra-Mythic drops.',
      ],
      objectiveText: 'Reach Tier 5+ with 6+ Equipped Slots or equip a Class Mythic.',
      rewardGold: 320,
      rewardSouls: 260,
      checkReady: (hero) => {
        const eq = countEquippedSlots(hero);
        const mythicCount = countEquippedAtOrAboveRarity(hero, 'Mythic');
        const ready = mythicCount >= 1 || (hero.tier >= 5 && eq >= 6);
        const progress = mythicCount >= 1 ? 2 : (hero.tier >= 5 ? 1 : 0) + (eq >= 6 ? 1 : 0);
        return { current: progress, target: 2, ready };
      },
    },
  ];
}

export const GUILD_MASTER_CLASS_CURRICULA: Record<ArchetypeId, GuildMasterBuildStep[]> = {
  warrior: buildClassCurriculum('warrior'),
  mage: buildClassCurriculum('mage'),
  rogue: buildClassCurriculum('rogue'),
  warden: buildClassCurriculum('warden'),
  blood_mage: buildClassCurriculum('blood_mage'),
  exorcist: buildClassCurriculum('exorcist'),
  shadowmancer: buildClassCurriculum('shadowmancer'),
  monk: buildClassCurriculum('monk'),
  sword_dancer: buildClassCurriculum('sword_dancer'),
  skald: buildClassCurriculum('skald'),
};
