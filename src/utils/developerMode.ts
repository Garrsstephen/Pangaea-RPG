import {
  ACHIEVEMENTS_CATALOG,
  TIERED_ACHIEVEMENT_TRACKS,
  getTieredUnlockId,
} from '../data/achievementData';
import {
  CLASS_ASCENSIONS,
  getAscensionsForArchetype,
} from '../data/ascensionData';
import {
  GUILD_MASTER_CLASS_CURRICULA,
  TIER_BUILD_HELPER_GUIDES,
} from '../data/buildGuideData';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  SKILL_CATALOG,
  getAllArchetypeMilestones,
} from '../data/classData';
import { CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import { DUELIST_CARD_CATALOG, NPC_DUELISTS } from '../data/duelistCardData';
import {
  EUROPEAN_COLOSSEUMS,
  LocalForgeEndgameSave,
  SALVAGE_MATERIAL_IDS,
  createDefaultForgeEndgameSave,
  inferItemDropBiome,
} from '../data/forgeEndgameData';
import {
  REGIONAL_LORE_OBELISKS,
  SAFE_TOWNS,
} from '../data/explorationGauntletData';
import { ANCESTRAL_ECHO_CATALOG } from '../data/lineageData';
import {
  EQUIPMENT_LOOT_POOL,
  GREECE_AND_ROME_LOOT_POOL,
  HADES_COLOSSEUM_RIFT_GEAR_POOL,
  MYTHIC_COLLECTIBLES_POOL,
  WORLD_EVENT_EXCHANGE_GEAR_POOL,
  canEquipTemplateInSlot,
  canPairOffHandWithWeapon,
  computeHeroTotalStats,
  getHeroMaxResource,
  isItemUsableByClass,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import { COMPLETE_MYTHIC_ROSTER_176, ULTRA_MYTHIC_ROSTER_16 } from '../data/mythicRosterData';
import { MYTHIC_UNIQUE_LOOT_TEMPLATES } from '../data/mythicUniquesData';
import { PET_CATALOG } from '../data/petData';
import { VAN_HELSING_QUEST_REQUIREMENT, ZONE_QUEST_NPCS } from '../data/questData';
import { RAID_BOSS_LIST, createInitialRaidState } from '../data/raidData';
import { SHOP_SKILLS } from '../data/shopSkillsData';
import { SPECIALISATIONS } from '../data/specialisationData';
import {
  CROWN_ACCESSORIES_CATALOG,
  DUELIST_COSMETIC_SKINS,
  ENDGAME_COSMETIC_SKINS,
  PEDDLER_COSMETIC_SKINS,
} from '../data/wardrobeData';
import {
  BiomeId,
  GREECE_NODES,
  WORLD_NODES,
} from '../data/worldData';
import { ALL_SUPPORT_RUNE_IDS } from '../data/supportRuneData';
import { ALL_ASTRAL_GLYPH_IDS, sanitizeAstralConstellationState } from '../data/astralConstellationData';
import { ALL_SPELL_CRAFT_PARTS } from '../data/spellCraftingData';
import type {
  ClassAscensionId,
  EquipmentSlot,
  HeroBuildState,
  HeroSpriteSkinId,
  LootItemInstance,
  LootItemTemplate,
  PersistentRaidState,
} from '../types/game';

export type DevCredentialMode = 'unclaimed' | 'env' | 'claimed';

export interface DevSessionState {
  token: string;
  username: string;
  mode: DevCredentialMode;
  expiresAt: number;
}

export interface DevStatusResponse {
  mode: DevCredentialMode;
  authenticated: boolean;
  username?: string;
  expiresAt?: number;
}

export interface DevAuthResponse {
  ok: boolean;
  token?: string;
  username?: string;
  mode?: DevCredentialMode;
  expiresAt?: number;
  error?: string;
}

const ALL_ARCHETYPES: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'exorcist',
  ...(CRIMSON_MOON_DLC_ENABLED ? (['blood_mage'] as ArchetypeId[]) : []),
  'skald',
];

const EQUIPMENT_SLOTS_ORDER: EquipmentSlot[] = [
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
];

const MAX_DEV_INVENTORY_SIZE = 480;

// In-memory request helpers only: tokens are NEVER persisted in localStorage or sessionStorage.
export async function fetchDevStatus(token?: string | null): Promise<DevStatusResponse> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/dev/status', {
    method: 'GET',
    headers,
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Unable to reach Developer Mode authentication service.');
  }
  return (await res.json()) as DevStatusResponse;
}

export async function claimDevCredentials(
  username: string,
  password: string
): Promise<DevAuthResponse> {
  const res = await fetch('/api/dev/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ username, password }),
  });
  const payload = (await res.json().catch(() => ({}))) as DevAuthResponse;
  if (!res.ok) {
    return {
      ok: false,
      error: payload.error || `Setup failed (${res.status})`,
    };
  }
  return payload;
}

export async function loginDevMode(
  username: string,
  password: string
): Promise<DevAuthResponse> {
  const res = await fetch('/api/dev/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ username, password }),
  });
  const payload = (await res.json().catch(() => ({}))) as DevAuthResponse;
  if (!res.ok) {
    return {
      ok: false,
      error: payload.error || `Authentication failed (${res.status})`,
    };
  }
  return payload;
}

export async function verifyDevSession(token: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch('/api/dev/verify', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as { authenticated?: boolean };
    return Boolean(data.authenticated);
  } catch {
    return false;
  }
}

export async function logoutDevMode(token: string | null | undefined): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/dev/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    // Session token will also be cleared from React memory immediately.
  }
}

export function buildFullUnlockedFogGrid(width: number, height: number): number[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => 2));
}

function getTemplateCombatScore(
  tpl: LootItemTemplate,
  archetype: ArchetypeId,
  ascId?: ClassAscensionId | null
): number {
  const s = tpl.baseStats;
  const rarityMult = tpl.isUltraMythic
    ? 8
    : tpl.rarity === 'Mythic'
      ? 4
      : tpl.rarity === 'Ornate'
        ? 2.2
        : tpl.rarity === 'Legendary'
          ? 1.75
          : 1.2;
  const tierScore = (tpl.minTier ?? 1) * 35;
  const statSum =
    (s.atk ?? 0) * (archetype === 'mage' || archetype === 'shadowmancer' ? 0.6 : 1.3) +
    (s.mag ?? 0) * (archetype === 'warrior' || archetype === 'rogue' ? 0.6 : 1.3) +
    (s.def ?? 0) * (ascId === 'warrior_dreadnought' ? 1.8 : 1.0) +
    (s.spd ?? 0) * 1.1 +
    (s.crit ?? 0) * 4 +
    (s.hpBonus ?? 0) * 0.25 +
    (s.wardBonus ?? 0) * 0.35 +
    (s.resBonus ?? 0) * 1.2 +
    (s.resourceBonus ?? 0) * 0.8;
  const ultraBoost = tpl.isUltraMythic ? 12000 : tpl.rarity === 'Mythic' ? 4000 : 0;
  const ascensionMatchBoost =
    ascId && tpl.ascensionSynergy?.ascensionId === ascId ? 8500 : 0;
  const classMatchBoost =
    tpl.allowedClasses?.includes(archetype) ||
    (archetype === 'sword_dancer' &&
      ascId === 'sword_dancer_astral' &&
      tpl.allowedClasses?.includes('mage'))
      ? 1500
      : 0;
  return statSum * rarityMult + tierScore + ultraBoost + ascensionMatchBoost + classMatchBoost;
}

export function equipBestClassMythicGear(
  prevHero: HeroBuildState,
  forgeEndgame?: LocalForgeEndgameSave
): HeroBuildState {
  const archetype = prevHero.archetype;
  const ascId = prevHero.classAscensions?.[archetype] ?? prevHero.ascensionId ?? null;
  const nextSlots: Partial<Record<EquipmentSlot, string>> = {};

  const scoredCandidates = prevHero.lootInventory
    .map((inst) => ({ inst, tpl: resolveLootInstanceTemplate(inst) }))
    .filter((entry): entry is { inst: LootItemInstance; tpl: LootItemTemplate } =>
      Boolean(entry.tpl && isItemUsableByClass(entry.tpl, archetype, ascId))
    )
    .sort(
      (a, b) =>
        getTemplateCombatScore(b.tpl, archetype, ascId) -
        getTemplateCombatScore(a.tpl, archetype, ascId)
    );

  // Pick Weapon first so Off-Hand pairing rules (Bow->Quiver, Dreadnought->Shield, Berserker->2H, 2H locks Off-Hand) resolve properly.
  const weaponEntry = scoredCandidates.find(
    ({ tpl }) => tpl.slot === 'Weapon' && canEquipTemplateInSlot(tpl, 'Weapon', ascId)
  );
  if (weaponEntry) {
    nextSlots.Weapon = weaponEntry.inst.instanceId;
  }

  for (const slot of EQUIPMENT_SLOTS_ORDER) {
    if (slot === 'Weapon') continue;
    const match = scoredCandidates.find(({ inst, tpl }) => {
      if (tpl.slot !== slot) return false;
      if (Object.values(nextSlots).includes(inst.instanceId)) return false;
      if (!canEquipTemplateInSlot(tpl, slot, ascId)) return false;
      if (
        slot === 'Off-Hand' &&
        weaponEntry &&
        !canPairOffHandWithWeapon(weaponEntry.tpl, tpl, ascId)
      ) {
        return false;
      }
      return true;
    });
    if (match) {
      nextSlots[slot] = match.inst.instanceId;
    }
  }

  const nextClassEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
    warrior: { ...(prevHero.classEquipmentLoadouts?.warrior ?? {}) },
    mage: { ...(prevHero.classEquipmentLoadouts?.mage ?? {}) },
    rogue: { ...(prevHero.classEquipmentLoadouts?.rogue ?? {}) },
    warden: { ...(prevHero.classEquipmentLoadouts?.warden ?? {}) },
    blood_mage: { ...(prevHero.classEquipmentLoadouts?.blood_mage ?? {}) },
      exorcist: { ...(prevHero.classEquipmentLoadouts?.exorcist ?? {}) },
    shadowmancer: { ...(prevHero.classEquipmentLoadouts?.shadowmancer ?? {}) },
    monk: { ...(prevHero.classEquipmentLoadouts?.monk ?? {}) },
    sword_dancer: { ...(prevHero.classEquipmentLoadouts?.sword_dancer ?? {}) },
    skald: { ...(prevHero.classEquipmentLoadouts?.skald ?? {}) },
  };
  nextClassEquipLoadouts[archetype] = nextSlots;

  const draft: HeroBuildState = {
    ...prevHero,
    equippedSlots: nextSlots,
    classEquipmentLoadouts: nextClassEquipLoadouts,
  };
  const totals = computeHeroTotalStats(draft, forgeEndgame);
  return {
    ...draft,
    maxHp: totals.maxHp,
    hp: totals.maxHp,
    resource: totals.maxResource,
  };
}

export function applyDeveloperFullUnlock(
  prevHero: HeroBuildState,
  prevForge?: LocalForgeEndgameSave
): { hero: HeroBuildState; forgeEndgame: LocalForgeEndgameSave } {
  const now = Date.now();

  // 1. All 74 sub-class lineage nodes across all 8 classes
  const allSubClassIds = ALL_ARCHETYPES.flatMap((arch) =>
    getAllArchetypeMilestones(arch).map((m) => m.milestoneId)
  );

  // 2. All Specialisations & All Shop Skills & All Ancestral Echoes & All Pets
  const allSpecialisationIds = SPECIALISATIONS.map((s) => s.id);
  const allPurchasedSkillIds = Array.from(
    new Set([
      ...(prevHero.purchasedSkillIds ?? []),
      ...SHOP_SKILLS.map((s) => s.id),
      ...SKILL_CATALOG.filter((s) => (s.goldCost ?? 0) > 0).map((s) => s.id),
    ])
  );
  const allEchoIds = ANCESTRAL_ECHO_CATALOG.map((e) => e.id);
  const allPetIds = PET_CATALOG.map((p) => p.id);

  // 3. World & Ancient Greece Shrines, Obelisks, Lore Obelisks, Towns
  const allShrineIds = Array.from(
    new Set([
      'taweret-onboarding',
      ...(prevHero.unlockedShrineIds ?? []),
      ...WORLD_NODES.filter((n) => n.kind === 'shrine').map((n) => n.id),
      ...GREECE_NODES.filter((n) => n.kind === 'shrine').map((n) => n.id),
    ])
  );
  const allObeliskIds = Array.from(
    new Set([
      ...(prevHero.activatedObeliskIds ?? []),
      ...WORLD_NODES.filter((n) => n.kind === 'obelisk').map((n) => n.id),
      ...GREECE_NODES.filter((n) => n.kind === 'obelisk').map((n) => n.id),
    ])
  );
  const allLoreObeliskIds = Array.from(
    new Set([
      ...(prevHero.discoveredLoreObeliskIds ?? []),
      ...REGIONAL_LORE_OBELISKS.map((o) => o.nodeId),
    ])
  );
  const allTownIds = Array.from(
    new Set([...(prevHero.discoveredTownIds ?? []), ...SAFE_TOWNS.map((t) => t.id)])
  );

  // 4. Story bosses (for Greece/Hades skins) without hiding standard regional bosses from spawning on the map
  const allStoryBossIds = Array.from(
    new Set([
      ...(prevHero.defeatedBossIds ?? []),
      'greek_boss_t3_palladium',
      'greek_boss_t4_python',
      'greek_boss_t5_leonidas',
      'greek_boss_t6_nemean_lion',
      'hades_raid_boss',
      'hades_underworld_boss',
      'apep_boss',
      'talos_boss',
    ])
  );

  // 5. TCG Bestiary & Raid Card Unlocks
  const nextEnemyKillCounts: Record<string, number> = {
    ...(prevHero.enemyKillCounts ?? {}),
  };
  for (const card of DUELIST_CARD_CATALOG) {
    if (card.category === 'add') {
      nextEnemyKillCounts[card.id] = Math.max(nextEnemyKillCounts[card.id] ?? 0, 4);
    } else if (card.category === 'boss') {
      nextEnemyKillCounts[card.id] = Math.max(nextEnemyKillCounts[card.id] ?? 0, 3);
    }
  }

  const nextActiveRaids: Record<string, PersistentRaidState> = {
    ...(prevHero.activeRaids ?? {}),
  };
  for (const raidBoss of RAID_BOSS_LIST) {
    if (raidBoss.isInfiniteHp) continue;
    const existing = nextActiveRaids[raidBoss.id];
    if (existing) {
      nextActiveRaids[raidBoss.id] = {
        ...existing,
        defeatedCount: Math.max(1, existing.defeatedCount ?? 0),
      };
    } else {
      const baseRaid = createInitialRaidState(raidBoss.id, raidBoss.baseTier, 'mythic');
      nextActiveRaids[raidBoss.id] = {
        ...baseRaid,
        currentHp: 0,
        attempts: 1,
        defeatedCount: 1,
      };
    }
  }

  // 6. Duelists, Cosmetics & Achievements
  const nextDuelistWins: Record<string, number> = { ...(prevHero.duelistWins ?? {}) };
  const allDuelistCosmetics = new Set<string>(prevHero.unlockedDuelistCosmetics ?? []);
  for (const duelist of NPC_DUELISTS) {
    nextDuelistWins[duelist.id] = Math.max(1, nextDuelistWins[duelist.id] ?? 0);
    if (duelist.cosmeticReward?.id) allDuelistCosmetics.add(duelist.cosmeticReward.id);
  }
  for (const skin of DUELIST_COSMETIC_SKINS) {
    allDuelistCosmetics.add(skin.skinId);
  }
  for (const crown of CROWN_ACCESSORIES_CATALOG) {
    if (crown.id.startsWith('duelist_')) {
      allDuelistCosmetics.add(crown.id);
    }
  }
  allDuelistCosmetics.add('greece_athenian_strategos');

  const allMerchantSkins = Array.from(
    new Set<HeroSpriteSkinId>([
      ...(prevHero.unlockedMerchantSkins ?? []),
      ...PEDDLER_COSMETIC_SKINS.map((s) => s.skinId),
      ...ENDGAME_COSMETIC_SKINS.map((s) => s.skinId),
    ])
  );

  const allAchievementIds = Array.from(
    new Set([
      ...(prevHero.unlockedAchievementIds ?? []),
      ...ACHIEVEMENTS_CATALOG.map((a) => a.id),
      ...TIERED_ACHIEVEMENT_TRACKS.flatMap((t) =>
        Array.from({ length: t.maxTier }, (_, idx) => getTieredUnlockId(t.id, idx + 1))
      ),
    ])
  );

  // 7. Zone Quests & Build Guides
  const nextZoneQuests: NonNullable<HeroBuildState['zoneQuests']> = {
    ...(prevHero.zoneQuests ?? {}),
  };
  for (const zq of ZONE_QUEST_NPCS) {
    nextZoneQuests[zq.id] = {
      accepted: true,
      stage: zq.stages.length,
      progress: zq.stages[zq.stages.length - 1]?.targetCount ?? 1,
      completed: true,
    };
  }

  const nextByClassGuide: NonNullable<HeroBuildState['buildGuide']>['byClass'] = {};
  for (const arch of ALL_ARCHETYPES) {
    const steps = GUILD_MASTER_CLASS_CURRICULA[arch] ?? [];
    nextByClassGuide[arch] = {
      stepIndex: Math.max(0, steps.length - 1),
      completedStepIds: steps.map((s) => s.id),
    };
  }

  // 8. Class Ascensions map (ensure current class preserves choice or defaults cleanly)
  const nextClassAscensions: Partial<Record<ArchetypeId, ClassAscensionId | null>> = {
    ...(prevHero.classAscensions ?? {}),
  };
  for (const arch of ALL_ARCHETYPES) {
    if (!nextClassAscensions[arch]) {
      const defId = getAscensionsForArchetype(arch)[0]?.id;
      if (defId) nextClassAscensions[arch] = defId;
    }
  }
  const activeAscId =
    prevHero.ascensionId ??
    nextClassAscensions[prevHero.archetype] ??
    CLASS_ASCENSIONS.find((a) => a.archetype === prevHero.archetype)?.id ??
    null;
  if (activeAscId) {
    nextClassAscensions[prevHero.archetype] = activeAscId;
  }

  // 9. Inventory Capped <= 480 for Firestore Compatibility (preserving equipped items first,
  // then adding complete 168 Mythics/Ultra-Mythics, collectibles, endgame/Greece/event gear, and top Ornate/shields/weapons)
  const equippedIdsSet = new Set(
    Object.values(prevHero.equippedSlots ?? {}).filter((v): v is string => Boolean(v))
  );
  const existingInv = [...(prevHero.lootInventory ?? [])];
  const equippedItems = existingInv.filter((item) => equippedIdsSet.has(item.instanceId));
  const nonEquippedExisting = existingInv.filter((item) => !equippedIdsSet.has(item.instanceId));

  const nextInventory: LootItemInstance[] = [...equippedItems];
  const presentTemplateIds = new Set<string>(nextInventory.map((i) => i.templateId));
  let seq = 1;

  const pushTemplate = (tpl: LootItemTemplate) => {
    if (nextInventory.length >= MAX_DEV_INVENTORY_SIZE) return;
    if (presentTemplateIds.has(tpl.templateId)) return;
    presentTemplateIds.add(tpl.templateId);
    nextInventory.push({
      instanceId: `dev-${tpl.templateId}-${now}-${seq++}`,
      templateId: tpl.templateId,
      rarity: tpl.rarity,
      rarityRollPct: tpl.rarity === 'Mythic' ? 800 : 200,
      dropBiome: tpl.biome,
      acquiredAtTurnOrTime: now,
    });
  };

  // Priority 1: All 5 Mythic Uniques, all 16 Ascension-Reactive Ultra-Mythics, then all 160 Tier 7-10 Mythics
  for (const tpl of MYTHIC_UNIQUE_LOOT_TEMPLATES) {
    pushTemplate(tpl);
  }
  for (const tpl of ULTRA_MYTHIC_ROSTER_16) {
    pushTemplate(tpl);
  }
  for (const tpl of COMPLETE_MYTHIC_ROSTER_176) {
    pushTemplate(tpl);
  }
  // Priority 2: Mythic collectibles, Hades/Colosseum/Rift gear, World Event & Greece/Rome pools
  for (const tpl of MYTHIC_COLLECTIBLES_POOL) pushTemplate(tpl);
  for (const tpl of HADES_COLOSSEUM_RIFT_GEAR_POOL) pushTemplate(tpl);
  for (const tpl of WORLD_EVENT_EXCHANGE_GEAR_POOL) pushTemplate(tpl);
  for (const tpl of GREECE_AND_ROME_LOOT_POOL) pushTemplate(tpl);

  // Priority 3: Preserve player's existing items (non-equipped) if room remains
  for (const inst of nonEquippedExisting) {
    if (nextInventory.length >= MAX_DEV_INVENTORY_SIZE) break;
    if (!presentTemplateIds.has(inst.templateId)) {
      presentTemplateIds.add(inst.templateId);
      nextInventory.push(inst);
    }
  }

  // Priority 4: Fill remaining headroom up to 480 with highest-tier shields, weapons, bows, quivers, staves, armor
  const highEndEquipment = [...EQUIPMENT_LOOT_POOL]
    .filter((t) => !presentTemplateIds.has(t.templateId))
    .sort((a, b) => {
      const aScore = (a.minTier ?? 1) * 100 + (a.isUltraMythic ? 5000 : a.rarity === 'Mythic' ? 2000 : a.rarity === 'Ornate' ? 900 : 0);
      const bScore = (b.minTier ?? 1) * 100 + (b.isUltraMythic ? 5000 : b.rarity === 'Mythic' ? 2000 : b.rarity === 'Ornate' ? 900 : 0);
      return bScore - aScore;
    });
  for (const tpl of highEndEquipment) {
    if (nextInventory.length >= MAX_DEV_INVENTORY_SIZE) break;
    pushTemplate(tpl);
  }

  // 10. Active skills & per-class skill loadouts: ensure current class has rich active skills equipped if only starter
  const nextActiveSkills =
    (prevHero.equippedActiveSkillIds ?? []).length >= 4
      ? [...prevHero.equippedActiveSkillIds]
      : Array.from(
          new Set([
            ...(prevHero.equippedActiveSkillIds ?? []),
            ...SKILL_CATALOG.filter(
              (s) => s.archetype === prevHero.archetype || s.archetype === 'universal'
            )
              .slice(0, 8)
              .map((s) => s.id),
          ])
        ).slice(0, 8);

  // 11. Build Hero Draft & Compute Stats
  const draftHero: HeroBuildState = {
    ...prevHero,
    level: Math.max(prevHero.level, 250),
    tier: 10,
    xp: Math.max(prevHero.xp, 0),
    gold: Math.max(prevHero.gold, 9_999_999),
    souls: Math.max(prevHero.souls ?? 0, 9_999_999),
    eventCurrency: Math.max(prevHero.eventCurrency ?? 0, 99_999),
    potions: Math.max(prevHero.potions, 99),
    manaPotions: Math.max(prevHero.manaPotions, 99),
    energyPotions: Math.max(prevHero.energyPotions ?? 0, 99),
    cleansingPotions: Math.max(prevHero.cleansingPotions ?? 0, 99),
    torches: Math.max(prevHero.torches ?? 0, 99),
    viewDistancePotions: Math.max(prevHero.viewDistancePotions ?? 0, 99),
    bossRunes: Math.max(prevHero.bossRunes ?? 0, 99),
    raidRunes: Math.max(prevHero.raidRunes ?? 0, 99),
    raidConsumables: {
      ...(prevHero.raidConsumables ?? {}),
      5: Math.max(prevHero.raidConsumables?.[5] ?? 0, 25),
      6: Math.max(prevHero.raidConsumables?.[6] ?? 0, 25),
      7: Math.max(prevHero.raidConsumables?.[7] ?? 0, 25),
      8: Math.max(prevHero.raidConsumables?.[8] ?? 0, 25),
      9: Math.max(prevHero.raidConsumables?.[9] ?? 0, 25),
      10: Math.max(prevHero.raidConsumables?.[10] ?? 0, 25),
    },
    unlockedSubClasses: allSubClassIds,
    vanHelsingQuest: {
      accepted: true,
      vampiresSlain: Math.max(
        VAN_HELSING_QUEST_REQUIREMENT,
        prevHero.vanHelsingQuest?.vampiresSlain ?? 0
      ),
      completed: true,
    },
    unlockedSpecialisationIds: allSpecialisationIds,
    purchasedSkillIds: allPurchasedSkillIds,
    equippedActiveSkillIds: nextActiveSkills,
    inheritedSkillIds:
      (prevHero.inheritedSkillIds ?? []).length > 0
        ? prevHero.inheritedSkillIds
        : allEchoIds.slice(0, 4),
    ownedPetIds: allPetIds,
    equippedPetId: prevHero.equippedPetId ?? allPetIds[0] ?? null,
    ascensionId: activeAscId,
    classAscensions: nextClassAscensions,
    druidForm: null,
    monkMasteryBranch: prevHero.monkMasteryBranch ?? 'tempest_striker',
    swordDancerMasteryBranch: prevHero.swordDancerMasteryBranch ?? 'first_rank_ansei',
    unlockedShrineIds: allShrineIds,
    lastUnlockedShrineId: prevHero.lastUnlockedShrineId ?? allShrineIds[0],
    activatedObeliskIds: allObeliskIds,
    discoveredLoreObeliskIds: allLoreObeliskIds,
    discoveredTownIds: allTownIds,
    defeatedBossIds: allStoryBossIds,
    enemyKillCounts: nextEnemyKillCounts,
    activeRaids: nextActiveRaids,
    duelistWins: nextDuelistWins,
    unlockedDuelistCosmetics: Array.from(allDuelistCosmetics),
    unlockedMerchantSkins: allMerchantSkins,
    unlockedAchievementIds: allAchievementIds,
    zoneQuests: nextZoneQuests,
    buildGuide: {
      spokeToLondiniumForgeMaster: true,
      acceptedForgeBuildHelper: true,
      claimedForgeTiers: TIER_BUILD_HELPER_GUIDES.map((g) => g.tier),
      byClass: nextByClassGuide,
    },
    gauntletHighestFloor: Math.max(prevHero.gauntletHighestFloor ?? 0, 100),
    ownedSupportRunes: [...ALL_SUPPORT_RUNE_IDS],
    spellCraftParts: (() => {
      const nextParts: Partial<Record<typeof ALL_SPELL_CRAFT_PARTS[number]['id'], number>> = {
        ...(prevHero.spellCraftParts ?? {}),
      };
      for (const p of ALL_SPELL_CRAFT_PARTS) {
        nextParts[p.id] = Math.max(nextParts[p.id] ?? 0, 5);
      }
      return nextParts;
    })(),
    customCraftedSpells: prevHero.customCraftedSpells ?? [],
    astralConstellation: (() => {
      const cur = sanitizeAstralConstellationState(prevHero.astralConstellation);
      const nextLv: Partial<Record<typeof ALL_ASTRAL_GLYPH_IDS[number], number>> = { ...cur.glyphLevels };
      for (const gId of ALL_ASTRAL_GLYPH_IDS) {
        nextLv[gId] = Math.max(nextLv[gId] ?? 1, 3);
      }
      return sanitizeAstralConstellationState({
        ...cur,
        unlockedGlyphIds: [...ALL_ASTRAL_GLYPH_IDS],
        glyphLevels: nextLv,
      });
    })(),
    lootInventory: nextInventory,
    grind: {
      ...(prevHero.grind ?? {
        totalSteps: 0,
        enemiesSlain: 0,
        synergiesDetonated: 0,
        ancestralEchoesTriggered: 0,
        damageDealtTotal: 0,
        shrinesVisited: 0,
        apepSlainCount: 0,
        talosSlainCount: 0,
        goldEarnedTotal: 0,
        mapExploredPct: 0,
      }),
      enemiesSlain: Math.max(prevHero.grind?.enemiesSlain ?? 0, 250),
      synergiesDetonated: Math.max(prevHero.grind?.synergiesDetonated ?? 0, 250),
      ancestralEchoesTriggered: Math.max(prevHero.grind?.ancestralEchoesTriggered ?? 0, 150),
      damageDealtTotal: Math.max(prevHero.grind?.damageDealtTotal ?? 0, 500_000),
      shrinesVisited: Math.max(prevHero.grind?.shrinesVisited ?? 0, allShrineIds.length),
      apepSlainCount: Math.max(prevHero.grind?.apepSlainCount ?? 0, 5),
      talosSlainCount: Math.max(prevHero.grind?.talosSlainCount ?? 0, 5),
      goldEarnedTotal: Math.max(prevHero.grind?.goldEarnedTotal ?? 0, 1_000_000),
      totalSteps: Math.max(prevHero.grind?.totalSteps ?? 0, 1000),
      mapExploredPct: 100,
    },
  };

  // 12. Upgrade Forge Endgame (Pale Bastion Lv. 5, Materials, Hades, Colosseum, Rifts, Item Roll Quality)
  const baseForge = prevForge ?? createDefaultForgeEndgameSave(now);
  const nextMaterials = { ...baseForge.salvageMaterials };
  for (const matId of SALVAGE_MATERIAL_IDS) {
    nextMaterials[matId] = Math.max(nextMaterials[matId] ?? 0, 999);
  }
  nextMaterials.astral_dust = Math.max(nextMaterials.astral_dust ?? 0, 999);
  const nextRarityRolls: Record<string, number> = { ...baseForge.itemRarityRollPcts };
  const nextDropBiomes: Record<string, BiomeId> = { ...baseForge.itemDropBiomes };
  for (const inst of nextInventory) {
    const tpl = resolveLootInstanceTemplate(inst);
    if (!nextRarityRolls[inst.instanceId]) {
      nextRarityRolls[inst.instanceId] = tpl?.rarity === 'Mythic' ? 800 : 200;
    }
    if (tpl && !nextDropBiomes[inst.instanceId]) {
      nextDropBiomes[inst.instanceId] = inferItemDropBiome(tpl, inst.dropBiome);
    }
  }

  const nextForge: LocalForgeEndgameSave = {
    ...baseForge,
    salvageMaterials: nextMaterials,
    itemRarityRollPcts: nextRarityRolls,
    itemDropBiomes: nextDropBiomes,
    reapedSouls: Math.max(baseForge.reapedSouls, 9999),
    stygianShards: Math.max(baseForge.stygianShards ?? 0, 999),
    hadesDefeated: true,
    stronghold: {
      soulCrucibleLevel: 5,
      trophyHallLevel: 5,
      stablesLevel: 5,
      lastCrucibleCollectAt: now,
    },
    colosseumTitles: Array.from(
      new Set([
        ...baseForge.colosseumTitles,
        ...EUROPEAN_COLOSSEUMS.map((c) => c.championTitle),
      ])
    ),
    colosseumWins: Math.max(baseForge.colosseumWins, 10),
    stygianRiftsClosed: Math.max(baseForge.stygianRiftsClosed, 5),
    unlockedEndgameSkins: Array.from(
      new Set<HeroSpriteSkinId>([
        ...baseForge.unlockedEndgameSkins,
        'hades_pale_reaper',
        'rift_stygian_harbinger',
      ])
    ),
    updatedAt: now,
  };

  // Equip best gear if hero still only has starter weapon or fewer than 4 slots filled
  const equippedCount = Object.values(draftHero.equippedSlots ?? {}).filter(Boolean).length;
  const enrichedHero =
    equippedCount < 4 ? equipBestClassMythicGear(draftHero, nextForge) : draftHero;

  const finalTotals = computeHeroTotalStats(enrichedHero, nextForge);
  return {
    hero: {
      ...enrichedHero,
      maxHp: finalTotals.maxHp,
      hp: finalTotals.maxHp,
      resource: getHeroMaxResource(enrichedHero, nextForge),
    },
    forgeEndgame: nextForge,
  };
}
