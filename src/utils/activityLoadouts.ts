import { getEffectiveAscensionId, isSkillForbiddenByAscension } from '../data/ascensionData';
import {
  ARCHETYPE_TREES,
  type ArchetypeId,
  SKILL_CATALOG,
  getActiveSkillSlotCap,
  getMaxUnlockedTier,
  normalizeLegacySkillId,
} from '../data/classData';
import { SHOP_SKILLS } from '../data/shopSkillsData';
import { createInitialDuelistDecks } from '../data/duelistCardData';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  canEquipTemplateInSlot,
  canPairOffHandWithWeapon,
  computeHeroTotalStats,
  getHeroMaxResource,
  isBowWeapon,
  isCrossbowWeapon,
  isItemUsableByClass,
  isQuiverOffHand,
  isTwoHandedWeapon,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import { PET_BY_ID, canHeroUsePets } from '../data/petData';
import {
  getActiveSpecialisationSkills,
  getEquippedSpecialisation,
} from '../data/specialisationData';
import type {
  ActivityLoadoutId,
  ActivityLoadoutPreset,
  EquipmentSlot,
  HeroBuildState,
} from '../types/game';
import {
  HOROSCOPE_BY_ID,
  LOOM_MAX_HOROSCOPE_SLOTS,
  migrateAndSanitizeAstralLoomState,
  sanitizeAstralLoomState,
} from '../data/zodiacAstralLoomData';

const BASE_UNLOCKED_SUBCLASSES = [
  'warrior_1',
  'mage_1',
  'rogue_1',
  'warden_1',
  'shadowmancer_1',
  'monk_1',
  'sword_dancer_1',
  'exorcist_1',
  'blood_mage_7',
  'skald_1',
];

const MONK_STARTER_SKILL_KIT = [
  'monk_tiger_storm_stance',
  'monk_cyclone_palm',
  'monk_four_element_palm_cataclysm',
];

const SWORD_DANCER_STARTER_SKILL_KIT = [
  'sd_conjure_twin_blades',
  'sd_atom_split',
  'sd_aegis_blade_orbit',
];

function computeActiveHeroTier(
  level: number,
  archetype: ArchetypeId,
  unlockedSubClasses: string[]
): number {
  const levelTier = Math.min(10, Math.floor(level / 25) + 1);
  let archMaxTier = 1;
  for (const id of unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES) {
    if (id.startsWith(`${archetype}_`)) {
      const parts = id.split('_');
      const t = parseInt(parts[parts.length - 1] ?? '0', 10);
      if (!isNaN(t) && t > archMaxTier) {
        archMaxTier = t;
      }
    }
  }
  return Math.max(levelTier, archMaxTier);
}

export const ACTIVITY_LOADOUT_ORDER: ActivityLoadoutId[] = [
  'overworld_farming',
  'dungeon_gauntlet',
  'world_boss_raid',
  'pvp_duel',
];

export const ACTIVITY_LOADOUT_EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
];

const VALID_ACTIVITY_LOADOUT_IDS = new Set<ActivityLoadoutId>(ACTIVITY_LOADOUT_ORDER);
const VALID_EQUIPMENT_SLOT_SET = new Set<EquipmentSlot>(ACTIVITY_LOADOUT_EQUIPMENT_SLOTS);

export interface ActivityLoadoutMeta {
  id: ActivityLoadoutId;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  activeBorderClass: string;
  activeBgClass: string;
  activeTextClass: string;
}

export const ACTIVITY_LOADOUT_META: Record<ActivityLoadoutId, ActivityLoadoutMeta> = {
  overworld_farming: {
    id: 'overworld_farming',
    label: 'Overworld Farming',
    shortLabel: 'Overworld',
    description: 'Fast mob clears, sight/speed gear, and sustained roaming.',
    accentHex: '#34D399',
    activeBorderClass: 'border-emerald-400/80',
    activeBgClass: 'bg-emerald-950/65',
    activeTextClass: 'text-emerald-200',
  },
  dungeon_gauntlet: {
    id: 'dungeon_gauntlet',
    label: 'Dungeon / Gauntlet',
    shortLabel: 'Dungeon',
    description: 'Wave survival, ward sustain, and multi-floor spire scaling.',
    accentHex: '#C084FC',
    activeBorderClass: 'border-purple-400/80',
    activeBgClass: 'bg-purple-950/65',
    activeTextClass: 'text-purple-200',
  },
  world_boss_raid: {
    id: 'world_boss_raid',
    label: 'World Boss / Raid',
    shortLabel: 'Raid',
    description: 'Single-target burst, ultimate mitigation, and siege DPS.',
    accentHex: '#F59E0B',
    activeBorderClass: 'border-amber-400/85',
    activeBgClass: 'bg-amber-950/65',
    activeTextClass: 'text-amber-200',
  },
  pvp_duel: {
    id: 'pvp_duel',
    label: 'PvP / Duel',
    shortLabel: 'PvP / Duel',
    description: 'Colosseum brackets, arena duels, and card duelist deck.',
    accentHex: '#FB7185',
    activeBorderClass: 'border-rose-400/80',
    activeBgClass: 'bg-rose-950/65',
    activeTextClass: 'text-rose-200',
  },
};

export interface SkippedLoadoutSlotInfo {
  slot: EquipmentSlot;
  reason: 'missing' | 'incompatible';
}

export interface ApplyActivityLoadoutResult {
  hero: HeroBuildState;
  applied: boolean;
  presetId: ActivityLoadoutId;
  equippedGearCount: number;
  appliedSkillCount: number;
  skippedGearSlots: SkippedLoadoutSlotInfo[];
  skippedSkillCount: number;
  skippedPet: boolean;
  skippedDeck: boolean;
  summary: string;
}

export interface PresetAvailabilitySummary {
  totalGearSlots: number;
  availableGearSlots: number;
  missingGearSlots: EquipmentSlot[];
  skillCount: number;
  hasPet: boolean;
  petAvailable: boolean;
  deckName: string | null;
  deckAvailable: boolean;
  horoscopeCount: number;
}

export function isValidActivityLoadoutId(val: unknown): val is ActivityLoadoutId {
  return typeof val === 'string' && VALID_ACTIVITY_LOADOUT_IDS.has(val as ActivityLoadoutId);
}

export function sanitizeActiveActivityLoadoutId(raw: unknown): ActivityLoadoutId | null {
  return isValidActivityLoadoutId(raw) ? raw : null;
}

export function sanitizeActivityLoadouts(
  raw: unknown
): Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>> {
  const clean: Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;

  for (const id of ACTIVITY_LOADOUT_ORDER) {
    const entry = (raw as Record<string, unknown>)[id];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;

    const equippedSlots: Partial<Record<EquipmentSlot, string>> = {};
    if (obj.equippedSlots && typeof obj.equippedSlots === 'object' && !Array.isArray(obj.equippedSlots)) {
      for (const [slotKey, instId] of Object.entries(obj.equippedSlots as Record<string, unknown>)) {
        if (
          VALID_EQUIPMENT_SLOT_SET.has(slotKey as EquipmentSlot) &&
          typeof instId === 'string' &&
          instId.trim().length > 0
        ) {
          equippedSlots[slotKey as EquipmentSlot] = instId.trim().slice(0, 96);
        }
      }
    }

    const rawSkills = Array.isArray(obj.equippedActiveSkillIds) ? obj.equippedActiveSkillIds : [];
    const skillSet = new Set<string>();
    for (const sk of rawSkills) {
      if (typeof sk === 'string' && sk.trim().length > 0 && skillSet.size < 16) {
        const canonical = normalizeLegacySkillId(sk.trim().slice(0, 80));
        if (canonical) skillSet.add(canonical);
      }
    }

    const equippedPetId =
      typeof obj.equippedPetId === 'string' && obj.equippedPetId.trim().length > 0
        ? obj.equippedPetId.trim().slice(0, 64)
        : null;

    const activeDuelistDeckId =
      typeof obj.activeDuelistDeckId === 'string' && obj.activeDuelistDeckId.trim().length > 0
        ? obj.activeDuelistDeckId.trim().slice(0, 80)
        : null;

    const rawArchetype = typeof obj.archetype === 'string' ? obj.archetype : undefined;
    const archetype =
      rawArchetype && rawArchetype in ARCHETYPE_TREES
        ? (rawArchetype as ArchetypeId)
        : undefined;

    const rawLabel = typeof obj.label === 'string' ? obj.label.trim() : '';
    const label = (rawLabel || ACTIVITY_LOADOUT_META[id].label).slice(0, 48);
    const savedAt =
      typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) && obj.savedAt > 0
        ? Math.floor(obj.savedAt)
        : Date.now();

    const rawHoroscopes = Array.isArray(obj.socketedHoroscopeIds) ? obj.socketedHoroscopeIds : null;
    const socketedHoroscopeIds = rawHoroscopes
      ? rawHoroscopes.slice(0, LOOM_MAX_HOROSCOPE_SLOTS).map((hId) =>
          typeof hId === 'string' && hId.trim().length > 0 && hId.trim() in HOROSCOPE_BY_ID
            ? hId.trim()
            : null
        )
      : undefined;

    clean[id] = {
      id,
      label,
      savedAt,
      ...(archetype ? { archetype } : {}),
      equippedSlots,
      equippedActiveSkillIds: Array.from(skillSet),
      equippedPetId,
      activeDuelistDeckId,
      ...(socketedHoroscopeIds ? { socketedHoroscopeIds } : {}),
    };
  }

  return clean;
}

export function getActivityLoadoutReferencedItemIds(
  loadouts?: Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>> | null
): string[] {
  if (!loadouts || typeof loadouts !== 'object') return [];
  const ids = new Set<string>();
  for (const id of ACTIVITY_LOADOUT_ORDER) {
    const preset = loadouts[id];
    if (!preset?.equippedSlots) continue;
    for (const instId of Object.values(preset.equippedSlots)) {
      if (typeof instId === 'string' && instId.length > 0) {
        ids.add(instId);
      }
    }
  }
  return Array.from(ids);
}

export function captureActivityLoadoutFromHero(
  hero: HeroBuildState,
  id: ActivityLoadoutId,
  now = Date.now()
): ActivityLoadoutPreset {
  const inventoryIds = new Set(
    (hero.lootInventory ?? []).map((item) => item.instanceId)
  );
  const equippedSlots: Partial<Record<EquipmentSlot, string>> = {};
  for (const slot of ACTIVITY_LOADOUT_EQUIPMENT_SLOTS) {
    const instId = hero.equippedSlots?.[slot];
    if (typeof instId === 'string' && instId.length > 0 && inventoryIds.has(instId)) {
      equippedSlots[slot] = instId;
    }
  }

  const equippedActiveSkillIds = Array.from(
    new Set((hero.equippedActiveSkillIds ?? []).filter((s): s is string => typeof s === 'string' && s.length > 0))
  ).slice(0, 16);

  const equippedPetId =
    typeof hero.equippedPetId === 'string' &&
    hero.equippedPetId.length > 0 &&
    canHeroUsePets(hero.archetype) &&
    (hero.ownedPetIds ?? []).includes(hero.equippedPetId)
      ? hero.equippedPetId
      : null;

  const decks =
    hero.duelistDecks && hero.duelistDecks.length > 0
      ? hero.duelistDecks
      : createInitialDuelistDecks(hero);
  const activeDeck =
    decks.find((d) => d.id === hero.activeDuelistDeckId) ?? decks[0] ?? null;

  const loomState = migrateAndSanitizeAstralLoomState(hero);
  const socketedHoroscopeIds = [...loomState.socketedHoroscopeIds];

  return {
    id,
    label: ACTIVITY_LOADOUT_META[id].label,
    savedAt: now,
    archetype: hero.archetype,
    equippedSlots,
    equippedActiveSkillIds,
    equippedPetId,
    activeDuelistDeckId: activeDeck ? activeDeck.id : null,
    socketedHoroscopeIds,
  };
}

export function saveActivityLoadoutToHero(
  hero: HeroBuildState,
  id: ActivityLoadoutId,
  now = Date.now()
): { hero: HeroBuildState; preset: ActivityLoadoutPreset } {
  const preset = captureActivityLoadoutFromHero(hero, id, now);
  const nextLoadouts: Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>> = {
    ...(hero.activityLoadouts ?? {}),
    [id]: preset,
  };
  return {
    preset,
    hero: {
      ...hero,
      activityLoadouts: nextLoadouts,
      activeActivityLoadoutId: id,
    },
  };
}

export function getPresetAvailabilitySummary(
  hero: HeroBuildState,
  preset: ActivityLoadoutPreset | undefined
): PresetAvailabilitySummary | null {
  if (!preset) return null;
  const invById = new Map((hero.lootInventory ?? []).map((item) => [item.instanceId, item]));
  const missingGearSlots: EquipmentSlot[] = [];
  let totalGearSlots = 0;
  let availableGearSlots = 0;

  for (const slot of ACTIVITY_LOADOUT_EQUIPMENT_SLOTS) {
    const instId = preset.equippedSlots?.[slot];
    if (!instId) continue;
    totalGearSlots += 1;
    if (invById.has(instId)) {
      availableGearSlots += 1;
    } else {
      missingGearSlots.push(slot);
    }
  }

  const hasPet = Boolean(preset.equippedPetId);
  const petAvailable =
    !hasPet ||
    (canHeroUsePets(hero.archetype) &&
      Boolean(preset.equippedPetId && PET_BY_ID[preset.equippedPetId]) &&
      (hero.ownedPetIds ?? []).includes(preset.equippedPetId ?? ''));

  const decks =
    hero.duelistDecks && hero.duelistDecks.length > 0
      ? hero.duelistDecks
      : createInitialDuelistDecks(hero);
  const matchedDeck = preset.activeDuelistDeckId
    ? decks.find((d) => d.id === preset.activeDuelistDeckId) ?? null
    : null;

  const horoscopeCount = Array.isArray(preset.socketedHoroscopeIds)
    ? preset.socketedHoroscopeIds.filter((id): id is string => Boolean(id && id in HOROSCOPE_BY_ID)).length
    : 0;

  return {
    totalGearSlots,
    availableGearSlots,
    missingGearSlots,
    skillCount: preset.equippedActiveSkillIds.length,
    hasPet,
    petAvailable,
    deckName: matchedDeck?.name ?? null,
    deckAvailable: !preset.activeDuelistDeckId || Boolean(matchedDeck),
    horoscopeCount,
  };
}

function buildValidActiveSkillIdSet(hero: HeroBuildState): {
  validIds: Set<string>;
  activeSlotCap: number;
} {
  const unlocked = hero.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
  const unlockedSet = new Set(unlocked);
  const destArch = hero.archetype;
  const maxT = computeActiveHeroTier(hero.level, destArch, unlocked);
  const maxCapTier = Math.max(maxT, getMaxUnlockedTier(unlocked));
  const activeSlotCap = getActiveSkillSlotCap(maxCapTier);
  const ascId = getEffectiveAscensionId(hero);

  const validIds = new Set<string>();
  for (const s of SKILL_CATALOG) {
    if (
      unlockedSet.has(s.milestoneId) &&
      hero.level >= (s.levelReq ?? 1) &&
      !isSkillForbiddenByAscension(s, ascId, destArch).forbidden
    ) {
      validIds.add(s.id);
    }
  }
  for (const s of SHOP_SKILLS) {
    const owned = (hero.purchasedSkillIds ?? []).includes(s.id);
    if (
      owned &&
      (s.archetype === 'universal' || s.archetype === destArch) &&
      !isSkillForbiddenByAscension(s, ascId, destArch).forbidden
    ) {
      validIds.add(s.id);
    }
  }
  const activeSpec = getEquippedSpecialisation({
    tier: maxT,
    equippedSpecialisationId: hero.equippedSpecialisationId,
    unlockedSpecialisationIds: hero.unlockedSpecialisationIds,
  });
  if (activeSpec) {
    for (const s of getActiveSpecialisationSkills({
      tier: maxT,
      equippedSpecialisationId: hero.equippedSpecialisationId,
      unlockedSpecialisationIds: hero.unlockedSpecialisationIds,
    })) {
      if (!isSkillForbiddenByAscension(s, ascId, destArch).forbidden) {
        validIds.add(s.id);
      }
    }
  }

  return { validIds, activeSlotCap };
}

export function applyActivityLoadoutToHero(
  hero: HeroBuildState,
  presetId: ActivityLoadoutId,
  forgeEndgame?: LocalForgeEndgameSave | null
): ApplyActivityLoadoutResult {
  const preset = hero.activityLoadouts?.[presetId];
  const meta = ACTIVITY_LOADOUT_META[presetId];
  if (!preset) {
    return {
      hero,
      applied: false,
      presetId,
      equippedGearCount: 0,
      appliedSkillCount: 0,
      skippedGearSlots: [],
      skippedSkillCount: 0,
      skippedPet: false,
      skippedDeck: false,
      summary: `No setup saved in ${meta.label} yet.`,
    };
  }

  const prevAscId = getEffectiveAscensionId(hero);
  const prevIsBerserker = prevAscId === 'warrior_berserker';
  const prevMaxRes = getHeroMaxResource(hero, forgeEndgame);
  const invById = new Map((hero.lootInventory ?? []).map((item) => [item.instanceId, item]));

  // 1. Apply equipped gear safely (Weapon first so Off-Hand pairing rules validate accurately)
  const nextSlots: Partial<Record<EquipmentSlot, string>> = {};
  const skippedGearSlots: SkippedLoadoutSlotInfo[] = [];
  let equippedGearCount = 0;

  for (const slot of ACTIVITY_LOADOUT_EQUIPMENT_SLOTS) {
    const savedInstId = preset.equippedSlots?.[slot];
    if (!savedInstId) continue;

    const item = invById.get(savedInstId);
    if (!item) {
      skippedGearSlots.push({ slot, reason: 'missing' });
      continue;
    }

    const tpl = resolveLootInstanceTemplate(item);
    if (
      !tpl ||
      !canEquipTemplateInSlot(tpl, slot, prevAscId) ||
      !isItemUsableByClass(tpl, hero.archetype, prevAscId)
    ) {
      skippedGearSlots.push({ slot, reason: 'incompatible' });
      continue;
    }

    if (slot === 'Off-Hand' && nextSlots.Weapon) {
      if (nextSlots.Weapon === savedInstId) {
        skippedGearSlots.push({ slot, reason: 'incompatible' });
        continue;
      }
      const mainInst = invById.get(nextSlots.Weapon);
      const mainTpl = mainInst ? resolveLootInstanceTemplate(mainInst) : undefined;
      if (
        mainTpl &&
        (isCrossbowWeapon(mainTpl) ||
          (!prevIsBerserker && isTwoHandedWeapon(mainTpl)) ||
          (isBowWeapon(mainTpl) && !isQuiverOffHand(tpl)) ||
          !canPairOffHandWithWeapon(mainTpl, tpl, prevAscId))
      ) {
        skippedGearSlots.push({ slot, reason: 'incompatible' });
        continue;
      }
    }

    nextSlots[slot] = savedInstId;
    equippedGearCount += 1;
  }

  // 2. Apply active skill/spell bar safely
  const { validIds, activeSlotCap } = buildValidActiveSkillIdSet(hero);
  const rawPresetSkills = Array.from(
    new Set(
      (preset.equippedActiveSkillIds ?? [])
        .map((id) => normalizeLegacySkillId(id))
        .filter(Boolean)
    )
  );
  const validPresetSkills = rawPresetSkills
    .filter((id) => validIds.has(id))
    .slice(0, activeSlotCap);
  const skippedSkillCount = Math.max(0, rawPresetSkills.length - validPresetSkills.length);

  // Never wipe the hero's skill bar to empty if the preset was saved on a different class
  const nextActiveSkills =
    validPresetSkills.length > 0
      ? validPresetSkills
      : rawPresetSkills.length === 0
        ? []
        : [...(hero.equippedActiveSkillIds ?? [])];

  // 3. Apply active pet safely
  let nextEquippedPetId: string | null = hero.equippedPetId ?? null;
  let skippedPet = false;
  if (preset.equippedPetId === null) {
    nextEquippedPetId = null;
  } else if (typeof preset.equippedPetId === 'string') {
    const canUse = canHeroUsePets(hero.archetype);
    const ownsPet =
      Boolean(PET_BY_ID[preset.equippedPetId]) &&
      (hero.ownedPetIds ?? []).includes(preset.equippedPetId);
    if (canUse && ownsPet) {
      nextEquippedPetId = preset.equippedPetId;
    } else {
      skippedPet = true;
      if (!canUse) nextEquippedPetId = null;
    }
  }

  // 4. Apply card deck selection safely
  const decks =
    hero.duelistDecks && hero.duelistDecks.length > 0
      ? hero.duelistDecks
      : createInitialDuelistDecks(hero);
  let nextActiveDuelistDeckId = hero.activeDuelistDeckId;
  let skippedDeck = false;
  if (preset.activeDuelistDeckId) {
    const matchedDeck = decks.find((d) => d.id === preset.activeDuelistDeckId);
    if (matchedDeck) {
      nextActiveDuelistDeckId = matchedDeck.id;
    } else {
      skippedDeck = true;
    }
  }

  // 5. Sync per-class equipment & skill loadouts so class switching remains consistent
  const nextEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
    warrior: { ...(hero.classEquipmentLoadouts?.warrior ?? {}) },
    mage: { ...(hero.classEquipmentLoadouts?.mage ?? {}) },
    rogue: { ...(hero.classEquipmentLoadouts?.rogue ?? {}) },
    warden: { ...(hero.classEquipmentLoadouts?.warden ?? {}) },
    blood_mage: { ...(hero.classEquipmentLoadouts?.blood_mage ?? {}) },
      exorcist: { ...(hero.classEquipmentLoadouts?.exorcist ?? {}) },
    shadowmancer: { ...(hero.classEquipmentLoadouts?.shadowmancer ?? {}) },
    monk: { ...(hero.classEquipmentLoadouts?.monk ?? {}) },
    sword_dancer: { ...(hero.classEquipmentLoadouts?.sword_dancer ?? {}) },
    skald: { ...(hero.classEquipmentLoadouts?.skald ?? {}) },
  };
  nextEquipLoadouts[hero.archetype] = nextSlots;

  const normSkillList = (list?: string[], fallback: string[] = []): string[] =>
    Array.from(new Set((list ?? fallback).map((id) => normalizeLegacySkillId(id)).filter(Boolean)));

  const nextSkillLoadouts: Record<ArchetypeId, string[]> = {
    warrior: normSkillList(hero.classSkillLoadouts?.warrior, ['warrior_bone_crusher_slam']),
    mage: normSkillList(hero.classSkillLoadouts?.mage, ['omnimancer_cinder_lance']),
    rogue: normSkillList(hero.classSkillLoadouts?.rogue, ['rogue_decoy_feint']),
    warden: normSkillList(hero.classSkillLoadouts?.warden, ['warden_spirit_hound_lunge']),
    blood_mage: normSkillList(hero.classSkillLoadouts?.blood_mage, [
      'bm_bloodletting',
      'bm_sanguine_bolt',
      'bm_scarlet_mist',
      'bm_siphon_pulse',
      'bm_mist_form',
      'bm_exsanguinate',
    ]),
      exorcist: normSkillList(hero.classSkillLoadouts?.exorcist, ['exorcist_hexed_chalk_sigil']),
    shadowmancer: normSkillList(hero.classSkillLoadouts?.shadowmancer, ['shadowmancer_rift_edge_slash']),
    monk: normSkillList(hero.classSkillLoadouts?.monk, MONK_STARTER_SKILL_KIT),
    sword_dancer: normSkillList(hero.classSkillLoadouts?.sword_dancer, SWORD_DANCER_STARTER_SKILL_KIT),
    skald: normSkillList(hero.classSkillLoadouts?.skald, [
      'skald_iron_strike',
      'skald_horn_call',
      'skald_steel_ring',
      'skald_battle_cry',
      'skald_crescendo',
    ]),
  };
  nextSkillLoadouts[hero.archetype] = nextActiveSkills;

  // 5b. Restore saved Horoscope sockets if present on this preset
  const currentLoom = migrateAndSanitizeAstralLoomState(hero);
  let appliedHoroscopeCount = 0;
  let nextZodiacAstralLoom = currentLoom;
  if (Array.isArray(preset.socketedHoroscopeIds)) {
    nextZodiacAstralLoom = sanitizeAstralLoomState(
      {
        ...currentLoom,
        socketedHoroscopeIds: preset.socketedHoroscopeIds,
      },
      hero.archetype
    );
    appliedHoroscopeCount = nextZodiacAstralLoom.socketedHoroscopeIds.filter(Boolean).length;
  }

  const draft: HeroBuildState = {
    ...hero,
    equippedSlots: nextSlots,
    equippedActiveSkillIds: nextActiveSkills,
    equippedPetId: nextEquippedPetId,
    activeDuelistDeckId: nextActiveDuelistDeckId,
    classEquipmentLoadouts: nextEquipLoadouts,
    classSkillLoadouts: nextSkillLoadouts,
    zodiacAstralLoom: nextZodiacAstralLoom,
    activeActivityLoadoutId: presetId,
  };

  const totals = computeHeroTotalStats(draft, forgeEndgame);
  const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
  const finalHero: HeroBuildState = {
    ...draft,
    maxHp: totals.maxHp,
    hp: Math.max(1, Math.min(totals.maxHp, hero.hp)),
    resource: Math.max(
      0,
      Math.min(totals.maxResource, (hero.resource ?? prevMaxRes) + resDelta)
    ),
  };

  const skippedNotes: string[] = [];
  if (skippedGearSlots.length > 0) {
    const slotNames = skippedGearSlots.map((s) => s.slot).join(', ');
    skippedNotes.push(
      `${skippedGearSlots.length} missing/unavailable gear slot${skippedGearSlots.length > 1 ? 's' : ''} (${slotNames}) skipped`
    );
  }
  if (skippedSkillCount > 0) {
    skippedNotes.push(
      `${skippedSkillCount} locked/other-class skill${skippedSkillCount > 1 ? 's' : ''} skipped`
    );
  }
  if (skippedPet) {
    skippedNotes.push('saved pet unavailable');
  }
  if (skippedDeck) {
    skippedNotes.push('saved deck not found');
  }

  const summary =
    skippedNotes.length > 0
      ? `Switched to ${meta.label} (${equippedGearCount} gear, ${nextActiveSkills.length} skills${
          appliedHoroscopeCount > 0 ? `, ${appliedHoroscopeCount} Horoscope${appliedHoroscopeCount === 1 ? '' : 's'}` : ''
        }) — ${skippedNotes.join('; ')}.`
      : `Switched to ${meta.label} (${equippedGearCount} gear, ${nextActiveSkills.length} skills${
          appliedHoroscopeCount > 0 ? `, ${appliedHoroscopeCount} Horoscope${appliedHoroscopeCount === 1 ? '' : 's'}` : ''
        }${nextEquippedPetId ? ', Pet' : ''}${nextActiveDuelistDeckId ? ', Deck' : ''}).`;

  return {
    hero: finalHero,
    applied: true,
    presetId,
    equippedGearCount,
    appliedSkillCount: nextActiveSkills.length,
    skippedGearSlots,
    skippedSkillCount,
    skippedPet,
    skippedDeck,
    summary,
  };
}
