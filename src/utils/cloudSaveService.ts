import type { AuthUser } from '../authService';
import {
  BIOMES,
  BiomeId,
  GREECE_MAP_HEIGHT,
  GREECE_MAP_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../data/worldData';
import {
  ensurePlayerProfile,
  savePlayerProgress,
  type PlayerSavePayload,
} from '../cloudSave';
import { normalizeArchetypeId, normalizeLegacySkillId } from '../data/classData';
import {
  ActivityLoadoutId,
  ActivityLoadoutPreset,
  EquipmentSlot,
  HeroBuildState,
  LootItemInstance,
  LootRarity,
  PremiumStoreEntitlements,
  RoamingEntity,
} from '../types/game';
import {
  getActivityLoadoutReferencedItemIds,
  sanitizeActiveActivityLoadoutId,
  sanitizeActivityLoadouts,
} from './activityLoadouts';
import {
  mergePremiumStoreEntitlements,
  sanitizePremiumStoreEntitlements,
} from '../data/premiumStoreData';
import {
  getStoredEntitlements,
  mergeEntitlements,
  sanitizeEntitlementsState,
  type PlayerEntitlementsState,
} from '../shopService';
import { getRuntimePlatform, mirrorToNativeStorage } from './platformBridge';
import {
  VfxQuality,
  getPerformanceSettings,
  updatePerformanceSettings,
} from './performanceSettings';
import {
  ActiveWorldMapId,
  SaveSlotId,
  SaveSlotRecord,
  createEmptyFogGrid,
  getSlotStorageKey,
  getStoredActiveSlot,
  listSaveSlotSummaries,
  readSaveSlotRecord,
  setStoredActiveSlot,
} from './saveSystem';
import {
  readOuterRealmProgress,
  writeOuterRealmProgress,
} from '../data/realmImmortalData';
import { hasDefeatedAllStandardRealms } from '../data/realmShrinesData';

const GREECE_DEFAULT_SPAWN = { x: 36, y: 86 };

export interface CloudGameSettings {
  hudScale: number;
  autoEquip: boolean;
  salvageBelowRarity: LootRarity | null;
  muted: boolean;
  showCollisionOverlay: boolean;
  bgmVolume: number;
  sfxVolume: number;
  vfxQuality: VfxQuality;
  reduceCameraShake: boolean;
  reduceAnimations: boolean;
  disableWeatherOverlays: boolean;
}

export interface CloudPlayerGameStateSummary {
  slot: SaveSlotId;
  level: number;
  score: number;
  tier: number;
  heroName: string;
  archetype: string;
  inventoryCount: number;
  savedAt: number;
}

/**
 * Clean, flat, cross-platform inventory structure stored in users/{uid}.inventory.
 * Supports backward-compatible reading of v1 top-level fields as well as v2 nested wallet/pets/items/equipment.
 */
export interface CloudInventorySnapshot {
  slot?: SaveSlotId;
  /** Canonical v2 fields */
  items?: LootItemInstance[];
  equipment?: Partial<Record<EquipmentSlot, string>>;
  consumables?: {
    potions?: number;
    manaPotions?: number;
    energyPotions?: number;
    cleansingPotions?: number;
    torches?: number;
    viewDistancePotions?: number;
    bossRunes?: number;
    raidRunes?: number;
  };
  pets?: {
    ownedPetIds?: string[];
    equippedPetId?: string | null;
  };
  wallet?: {
    gold?: number;
    souls?: number;
    eventCurrency?: number;
  };
  /** Unlocked paid/cosmetic entitlements & active XP boosts synced across devices */
  entitlements?: string[];
  boosts?: PlayerEntitlementsState['activeXpBoosts'];
  /** Google Play Store packs, Founder skins, timed boosts (240m cap), and duplicate-grant tokens */
  premiumStore?: PremiumStoreEntitlements;
  /** Activity-based gear/skill/pet/deck presets synced across devices */
  activityLoadouts?: Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>>;
  activeActivityLoadoutId?: ActivityLoadoutId | null;
  /** Legacy v1 aliases read for backward compatibility */
  equippedSlots?: Partial<Record<EquipmentSlot, string>>;
  lootInventory?: LootItemInstance[];
  ownedPetIds?: string[];
  equippedPetId?: string | null;
  gold?: number;
  souls?: number;
}

export interface CloudHydrationResult {
  displayName: string;
  activeSaveSlot: SaveSlotId;
  settings: CloudGameSettings;
  hasCloudSettings: boolean;
  slots: SaveSlotRecord[];
  summaries: CloudPlayerGameStateSummary[];
  primarySummary: CloudPlayerGameStateSummary | null;
  hydratedActiveRecord: SaveSlotRecord | null;
  cloudInventory: CloudInventorySnapshot | null;
  loadedFromCloud: boolean;
}

const VALID_SALVAGE_RARITIES = new Set<LootRarity>([
  'Basic',
  'Standard',
  'Advanced',
  'Legendary',
  'Ornate',
  'Mythic',
]);

const VALID_EQUIPMENT_SLOTS = new Set<EquipmentSlot>([
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
]);

const BGM_VOL_STORAGE_KEY = 'pangaea_bgm_vol';
const SFX_VOL_STORAGE_KEY = 'pangaea_sfx_vol';
const MUTED_STORAGE_KEY = 'pangaea_muted_v1';
const COLLISION_STORAGE_KEY = 'pangaea_collision_overlay_v1';

export function readStoredAudioBoolean(key: 'muted' | 'collision', fallback = false): boolean {
  try {
    const raw = localStorage.getItem(key === 'muted' ? MUTED_STORAGE_KEY : COLLISION_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

export function writeStoredAudioBoolean(key: 'muted' | 'collision', value: boolean): void {
  try {
    localStorage.setItem(
      key === 'muted' ? MUTED_STORAGE_KEY : COLLISION_STORAGE_KEY,
      String(value)
    );
  } catch {
    // Ignore storage errors
  }
}

export function computeHeroScore(hero: HeroBuildState): number {
  const grind = hero.grind ?? {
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
  };
  const score =
    Math.max(0, Math.floor(hero.level || 1)) * 1000 +
    Math.max(0, Math.floor(hero.tier || 1)) * 2500 +
    Math.max(0, Math.floor(hero.xp || 0)) +
    Math.max(0, Math.floor(grind.enemiesSlain || 0)) * 50 +
    Math.max(0, hero.defeatedBossIds?.length ?? 0) * 1500 +
    Math.max(0, Math.floor(grind.mapExploredPct || 0)) * 250 +
    Math.max(0, Math.floor((grind.goldEarnedTotal || hero.gold || 0) / 10));
  return Math.max(0, Math.floor(score));
}

export function collectClientSettings(overrides?: {
  hudScale?: number;
  autoEquip?: boolean;
  salvageBelowRarity?: LootRarity | null;
  muted?: boolean;
  showCollisionOverlay?: boolean;
}): CloudGameSettings {
  const perf = getPerformanceSettings();
  let bgmVolume = 70;
  let sfxVolume = 85;
  try {
    const rawBgm = localStorage.getItem(BGM_VOL_STORAGE_KEY);
    if (rawBgm !== null && Number.isFinite(Number(rawBgm))) {
      bgmVolume = Math.min(100, Math.max(0, Math.round(Number(rawBgm))));
    }
    const rawSfx = localStorage.getItem(SFX_VOL_STORAGE_KEY);
    if (rawSfx !== null && Number.isFinite(Number(rawSfx))) {
      sfxVolume = Math.min(100, Math.max(0, Math.round(Number(rawSfx))));
    }
  } catch {
    // Ignore storage errors
  }

  const rawHudScale = overrides?.hudScale ?? 1.0;
  const hudScale = Math.min(1.5, Math.max(0.7, Number(rawHudScale) || 1.0));
  const rawSalvage = overrides?.salvageBelowRarity ?? null;
  const salvageBelowRarity =
    rawSalvage && VALID_SALVAGE_RARITIES.has(rawSalvage) ? rawSalvage : null;

  return {
    hudScale,
    autoEquip: Boolean(overrides?.autoEquip ?? false),
    salvageBelowRarity,
    muted: Boolean(overrides?.muted ?? readStoredAudioBoolean('muted', false)),
    showCollisionOverlay: Boolean(
      overrides?.showCollisionOverlay ?? readStoredAudioBoolean('collision', false)
    ),
    bgmVolume,
    sfxVolume,
    vfxQuality: perf.vfxQuality,
    reduceCameraShake: Boolean(perf.reduceCameraShake),
    reduceAnimations: Boolean(perf.reduceAnimations),
    disableWeatherOverlays: Boolean(perf.disableWeatherOverlays),
  };
}

export function sanitizeCloudSettings(
  raw: Partial<CloudGameSettings> | null | undefined
): CloudGameSettings {
  const fallback = collectClientSettings();
  if (!raw || typeof raw !== 'object') return fallback;
  const hudScale =
    typeof raw.hudScale === 'number' && Number.isFinite(raw.hudScale)
      ? Math.min(1.5, Math.max(0.7, raw.hudScale))
      : fallback.hudScale;
  const salvageBelowRarity =
    raw.salvageBelowRarity && VALID_SALVAGE_RARITIES.has(raw.salvageBelowRarity)
      ? raw.salvageBelowRarity
      : null;
  const vfxQuality: VfxQuality =
    raw.vfxQuality === 'high' || raw.vfxQuality === 'balanced' || raw.vfxQuality === 'minimal'
      ? raw.vfxQuality
      : fallback.vfxQuality;

  return {
    hudScale,
    autoEquip: typeof raw.autoEquip === 'boolean' ? raw.autoEquip : fallback.autoEquip,
    salvageBelowRarity,
    muted: typeof raw.muted === 'boolean' ? raw.muted : fallback.muted,
    showCollisionOverlay:
      typeof raw.showCollisionOverlay === 'boolean'
        ? raw.showCollisionOverlay
        : fallback.showCollisionOverlay,
    bgmVolume:
      typeof raw.bgmVolume === 'number' && Number.isFinite(raw.bgmVolume)
        ? Math.min(100, Math.max(0, Math.round(raw.bgmVolume)))
        : fallback.bgmVolume,
    sfxVolume:
      typeof raw.sfxVolume === 'number' && Number.isFinite(raw.sfxVolume)
        ? Math.min(100, Math.max(0, Math.round(raw.sfxVolume)))
        : fallback.sfxVolume,
    vfxQuality,
    reduceCameraShake:
      typeof raw.reduceCameraShake === 'boolean'
        ? raw.reduceCameraShake
        : fallback.reduceCameraShake,
    reduceAnimations:
      typeof raw.reduceAnimations === 'boolean'
        ? raw.reduceAnimations
        : fallback.reduceAnimations,
    disableWeatherOverlays:
      typeof raw.disableWeatherOverlays === 'boolean'
        ? raw.disableWeatherOverlays
        : fallback.disableWeatherOverlays,
  };
}

export function applyCloudSettingsToLocal(settings: CloudGameSettings): void {
  try {
    localStorage.setItem(BGM_VOL_STORAGE_KEY, String(Math.round(settings.bgmVolume)));
    localStorage.setItem(SFX_VOL_STORAGE_KEY, String(Math.round(settings.sfxVolume)));
  } catch {
    // Ignore storage errors
  }
  writeStoredAudioBoolean('muted', settings.muted);
  writeStoredAudioBoolean('collision', settings.showCollisionOverlay);
  updatePerformanceSettings({
    vfxQuality: settings.vfxQuality,
    reduceCameraShake: settings.reduceCameraShake,
    reduceAnimations: settings.reduceAnimations,
    disableWeatherOverlays: settings.disableWeatherOverlays,
  });
}

export function encodeFogGridRle(grid: number[][] | undefined): string[] {
  if (!Array.isArray(grid) || grid.length === 0) return [];
  const rows: string[] = [];
  for (let y = 0; y < grid.length && y < 400; y++) {
    const row = Array.isArray(grid[y]) ? grid[y] : [];
    if (row.length === 0) {
      rows.push('');
      continue;
    }
    const parts: string[] = [];
    let current = row[0] > 0 ? 1 : 0;
    let count = 1;
    for (let x = 1; x < row.length; x++) {
      const val = row[x] > 0 ? 1 : 0;
      if (val === current) {
        count += 1;
      } else {
        parts.push(`${count}:${current}`);
        current = val;
        count = 1;
      }
    }
    parts.push(`${count}:${current}`);
    const encoded = parts.join(',');
    rows.push(encoded.length <= 2400 ? encoded : '');
  }
  return rows;
}

export function decodeFogGridRle(
  rleRows: unknown,
  width: number,
  height: number
): number[][] {
  if (!Array.isArray(rleRows) || rleRows.length === 0) {
    return createEmptyFogGrid(width, height);
  }
  const grid: number[][] = [];
  for (let y = 0; y < height; y++) {
    const row = Array.from({ length: width }, () => 0);
    const encoded = typeof rleRows[y] === 'string' ? (rleRows[y] as string) : '';
    if (encoded) {
      const tokens = encoded.split(',');
      let cursor = 0;
      for (const token of tokens) {
        if (cursor >= width) break;
        const [countStr, valStr] = token.split(':');
        const count = Math.max(0, Math.min(width - cursor, Number(countStr) || 0));
        const val = valStr === '1' ? 1 : 0;
        if (val === 1) {
          for (let k = 0; k < count; k++) {
            row[cursor + k] = 1;
          }
        }
        cursor += count;
      }
    }
    grid.push(row);
  }
  return grid;
}

function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0 as unknown as T;
    return (value === 0 ? 0 : value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

function safeCloudInt(val: unknown, fallback = 0, min = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  const floored = Math.max(min, Math.floor(n));
  return floored === 0 ? 0 : floored;
}

function normalizeCloudStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === 'string');
}

function sanitizeCappedLootInventory(hero: HeroBuildState, cap = 200): LootItemInstance[] {
  const rawLoot = Array.isArray(hero.lootInventory)
    ? hero.lootInventory.filter(
        (item): item is LootItemInstance =>
          Boolean(item && typeof item === 'object' && !Array.isArray(item))
      )
    : [];
  const protectedIds = new Set<string>([
    ...Object.values(hero.equippedSlots ?? {}).filter((id): id is string => typeof id === 'string'),
    ...getActivityLoadoutReferencedItemIds(hero.activityLoadouts),
  ]);
  const protectedItems = rawLoot.filter((item) => protectedIds.has(item.instanceId));
  const bagItems = rawLoot.filter((item) => !protectedIds.has(item.instanceId));
  const remainingQuota = Math.max(0, cap - protectedItems.length);
  const combined = [...protectedItems, ...bagItems.slice(-remainingQuota)].slice(0, cap);
  return stripUndefinedDeep(combined);
}

function normalizeCloudHeroGrind(rawGrind: unknown) {
  const g =
    rawGrind && typeof rawGrind === 'object' && !Array.isArray(rawGrind)
      ? (rawGrind as Partial<HeroBuildState['grind']>)
      : {};
  return {
    totalSteps: safeCloudInt(g.totalSteps, 0, 0),
    enemiesSlain: safeCloudInt(g.enemiesSlain, 0, 0),
    synergiesDetonated: safeCloudInt(g.synergiesDetonated, 0, 0),
    ancestralEchoesTriggered: safeCloudInt(g.ancestralEchoesTriggered, 0, 0),
    damageDealtTotal: safeCloudInt(g.damageDealtTotal, 0, 0),
    shrinesVisited: safeCloudInt(g.shrinesVisited, 0, 0),
    apepSlainCount: safeCloudInt(g.apepSlainCount, 0, 0),
    talosSlainCount: safeCloudInt(g.talosSlainCount, 0, 0),
    goldEarnedTotal: safeCloudInt(g.goldEarnedTotal, 0, 0),
    mapExploredPct: Math.min(100, safeCloudInt(g.mapExploredPct, 0, 0)),
  };
}

function sanitizeHeroForCloud(hero: HeroBuildState): HeroBuildState {
  const safeLoot = sanitizeCappedLootInventory(hero, 200);
  const rawName = typeof hero.name === 'string' ? hero.name.trim() : '';
  const safeName = (rawName || 'Wanderer').slice(0, 64) || 'Wanderer';
  const safeLevel = Math.min(10000, safeCloudInt(hero.level, 1, 1));
  const safeTier = Math.min(10, safeCloudInt(hero.tier, 1, 1));
  const safeArchetype = normalizeArchetypeId(hero.archetype, 'warrior');

  const baseHero: Record<string, unknown> = {};
  if (hero && typeof hero === 'object' && !Array.isArray(hero)) {
    for (const [k, v] of Object.entries(hero as unknown as Record<string, unknown>).slice(0, 170)) {
      if (v !== undefined) baseHero[k] = v;
    }
  }

  const sanitized: HeroBuildState = {
    ...(baseHero as unknown as HeroBuildState),
    name: safeName,
    level: safeLevel,
    tier: safeTier,
    archetype: safeArchetype,
    xp: safeCloudInt(hero.xp, 0, 0),
    gold: safeCloudInt(hero.gold, 0, 0),
    souls: safeCloudInt(hero.souls, 0, 0),
    hp: safeCloudInt(hero.hp, 1, 0),
    maxHp: safeCloudInt(hero.maxHp, 100, 1),
    potions: safeCloudInt(hero.potions, 0, 0),
    manaPotions: safeCloudInt(hero.manaPotions, 0, 0),
    lootInventory: safeLoot,
    unlockedSubClasses: normalizeCloudStringArray(hero.unlockedSubClasses),
    purchasedSkillIds: normalizeCloudStringArray(hero.purchasedSkillIds),
    equippedActiveSkillIds: Array.from(
      new Set(
        normalizeCloudStringArray(hero.equippedActiveSkillIds)
          .map((id) => normalizeLegacySkillId(id))
          .filter(Boolean)
      )
    ),
    classSkillLoadouts:
      hero.classSkillLoadouts && typeof hero.classSkillLoadouts === 'object'
        ? (Object.fromEntries(
            Object.entries(hero.classSkillLoadouts).map(([archKey, ids]) => [
              archKey,
              Array.from(
                new Set(
                  normalizeCloudStringArray(ids)
                    .map((id) => normalizeLegacySkillId(id))
                    .filter(Boolean)
                )
              ),
            ])
          ) as HeroBuildState['classSkillLoadouts'])
        : hero.classSkillLoadouts,
    unlockedShrineIds: normalizeCloudStringArray(hero.unlockedShrineIds),
    activatedObeliskIds: normalizeCloudStringArray(hero.activatedObeliskIds),
    openedChestIds: normalizeCloudStringArray(hero.openedChestIds),
    defeatedBossIds: normalizeCloudStringArray(hero.defeatedBossIds),
    defeatedStandardRealms: normalizeCloudStringArray(hero.defeatedStandardRealms),
    claimedRealmBlessings: normalizeCloudStringArray(hero.claimedRealmBlessings),
    icelandRealmRoomUnlocked: Boolean(
      hero.icelandRealmRoomUnlocked ||
        hasDefeatedAllStandardRealms(normalizeCloudStringArray(hero.defeatedStandardRealms))
    ),
    unlockedAchievementIds: normalizeCloudStringArray(hero.unlockedAchievementIds),
    ownedPetIds: normalizeCloudStringArray(hero.ownedPetIds),
    unlockedTitles: normalizeCloudStringArray(hero.unlockedTitles),
    equippedTitle:
      typeof hero.equippedTitle === 'string' && hero.equippedTitle.trim().length > 0
        ? hero.equippedTitle.trim().slice(0, 64)
        : null,
    unlockedBonusCards:
      hero.unlockedBonusCards && typeof hero.unlockedBonusCards === 'object'
        ? hero.unlockedBonusCards
        : undefined,
    seasonalEventProgress:
      hero.seasonalEventProgress && typeof hero.seasonalEventProgress === 'object'
        ? hero.seasonalEventProgress
        : undefined,
    bounties: Array.isArray(hero.bounties) ? hero.bounties : [],
    grind: normalizeCloudHeroGrind(hero.grind),
    premiumStore: sanitizePremiumStoreEntitlements(hero.premiumStore),
    activityLoadouts: sanitizeActivityLoadouts(hero.activityLoadouts),
    activeActivityLoadoutId: sanitizeActiveActivityLoadoutId(hero.activeActivityLoadoutId),
    trackedQuestId:
      typeof hero.trackedQuestId === 'string' && hero.trackedQuestId.trim().length > 0
        ? hero.trackedQuestId.trim().slice(0, 80)
        : null,
  };
  return stripUndefinedDeep(sanitized);
}

/**
 * Clean, flat inventory structure: items, equipment, consumables, pets, wallet.
 */
export function buildCloudInventoryPayload(
  hero: HeroBuildState,
  slot: SaveSlotId
): Record<string, unknown> {
  const equipment: Partial<Record<EquipmentSlot, string>> = {};
  for (const [slotKey, instanceId] of Object.entries(hero.equippedSlots ?? {})) {
    if (
      VALID_EQUIPMENT_SLOTS.has(slotKey as EquipmentSlot) &&
      typeof instanceId === 'string' &&
      instanceId.length > 0
    ) {
      equipment[slotKey as EquipmentSlot] = instanceId;
    }
  }
  const ownedPetIds = Array.isArray(hero.ownedPetIds)
    ? hero.ownedPetIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(0, 200)
        .map((id) => id.slice(0, 64))
    : [];
  const equippedPetId =
    typeof hero.equippedPetId === 'string' && hero.equippedPetId.length > 0
      ? hero.equippedPetId.slice(0, 64)
      : null;

  const entitlements = getStoredEntitlements();
  return stripUndefinedDeep({
    slot,
    items: sanitizeCappedLootInventory(hero, 200),
    equipment,
    consumables: {
      potions: safeCloudInt(hero.potions, 0, 0),
      manaPotions: safeCloudInt(hero.manaPotions, 0, 0),
      energyPotions: safeCloudInt(hero.energyPotions, 0, 0),
      cleansingPotions: safeCloudInt(hero.cleansingPotions, 0, 0),
      torches: safeCloudInt(hero.torches, 0, 0),
      viewDistancePotions: safeCloudInt(hero.viewDistancePotions, 0, 0),
      bossRunes: safeCloudInt(hero.bossRunes, 0, 0),
      raidRunes: safeCloudInt(hero.raidRunes, 0, 0),
    },
    pets: {
      ownedPetIds,
      equippedPetId,
    },
    wallet: {
      gold: safeCloudInt(hero.gold, 0, 0),
      souls: safeCloudInt(hero.souls, 0, 0),
      eventCurrency: safeCloudInt(hero.eventCurrency, 0, 0),
    },
    entitlements: entitlements.unlockedEntitlementIds,
    boosts: entitlements.activeXpBoosts,
    premiumStore: sanitizePremiumStoreEntitlements(hero.premiumStore),
    activityLoadouts: sanitizeActivityLoadouts(hero.activityLoadouts),
    activeActivityLoadoutId: sanitizeActiveActivityLoadoutId(hero.activeActivityLoadoutId),
  });
}

function buildFlatProgressSections(record: SaveSlotRecord | null) {
  if (!record) {
    return {
      stats: {},
      questFlags: {},
      unlockedRegions: {},
    };
  }
  const h = record.hero;
  const grind = normalizeCloudHeroGrind(h.grind);
  const completedZoneQuestIds = Object.entries(h.zoneQuests ?? {})
    .filter(([, q]) => Boolean(q?.completed))
    .map(([id]) => id);
  const completedBountyIds = (h.bounties ?? [])
    .filter((b) => Boolean(b?.completed))
    .map((b) => b.id);

  return stripUndefinedDeep({
    stats: {
      heroName: h.name || 'Wanderer',
      archetype: h.archetype || 'warrior',
      level: safeCloudInt(h.level, 1, 1),
      tier: safeCloudInt(h.tier, 1, 1),
      xp: safeCloudInt(h.xp, 0, 0),
      hp: safeCloudInt(h.hp, 1, 0),
      maxHp: safeCloudInt(h.maxHp, 100, 1),
      score: computeHeroScore(h),
      playtimeSeconds: safeCloudInt(h.playtimeSeconds, 0, 0),
      enemiesSlain: grind.enemiesSlain,
      bossesDefeated: (h.defeatedBossIds ?? []).length,
      mapExploredPct: grind.mapExploredPct,
    },
    questFlags: {
      completedZoneQuestIds,
      completedBountyIds,
      defeatedBossIds: normalizeCloudStringArray(h.defeatedBossIds),
      unlockedAchievementIds: normalizeCloudStringArray(h.unlockedAchievementIds),
      activatedObeliskIds: normalizeCloudStringArray(h.activatedObeliskIds),
      openedChestIds: normalizeCloudStringArray(h.openedChestIds),
      unlockedSubClasses: normalizeCloudStringArray(h.unlockedSubClasses),
      purchasedSkillIds: normalizeCloudStringArray(h.purchasedSkillIds),
      unlockedMerchantSkins: normalizeCloudStringArray(h.unlockedMerchantSkins),
      defeatedStandardRealms: normalizeCloudStringArray(h.defeatedStandardRealms),
      claimedRealmBlessings: normalizeCloudStringArray(h.claimedRealmBlessings),
      zodiacUnlockedStarIds: normalizeCloudStringArray(
        h.zodiacAstralLoom?.unlockedNodeIds ?? h.zodiacConstellation?.unlockedStarIds
      ),
      icelandRealmRoomUnlocked: Boolean(
        h.icelandRealmRoomUnlocked ||
          hasDefeatedAllStandardRealms(normalizeCloudStringArray(h.defeatedStandardRealms))
      ),
    },
    unlockedRegions: {
      activeMapId: record.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world',
      biomeId: record.biomeId || 'uk',
      unlockedShrineIds: normalizeCloudStringArray(h.unlockedShrineIds),
      icelandRealmRoomUnlocked: Boolean(
        h.icelandRealmRoomUnlocked ||
          hasDefeatedAllStandardRealms(normalizeCloudStringArray(h.defeatedStandardRealms))
      ),
      activeTownId: record.activeTownId ?? null,
      heroPos: sanitizeCoord(record.map?.heroPos, BIOMES.uk.spawnTile),
    },
  });
}

function sanitizeRevealCenters(centers: { x: number; y: number; r: number }[] | undefined) {
  if (!Array.isArray(centers)) return [];
  return centers
    .filter(
      (c): c is { x: number; y: number; r: number } =>
        Boolean(c && typeof c === 'object' && !Array.isArray(c))
    )
    .slice(-500)
    .map((c) => ({
      x: Number.isFinite(Number(c.x)) ? Math.round(Number(c.x)) : 0,
      y: Number.isFinite(Number(c.y)) ? Math.round(Number(c.y)) : 0,
      r: Number.isFinite(Number(c.r)) ? Math.max(1, Math.round(Number(c.r))) : 8,
    }));
}

function sanitizeCoord(
  pos: { x: number; y: number } | undefined,
  fallback: { x: number; y: number }
) {
  const rawX = Number(pos?.x ?? fallback.x);
  const rawY = Number(pos?.y ?? fallback.y);
  const x = Math.min(2000, Math.max(0, Number.isFinite(rawX) ? Math.round(rawX) : fallback.x));
  const y = Math.min(2000, Math.max(0, Number.isFinite(rawY) ? Math.round(rawY) : fallback.y));
  return { x, y };
}

function sanitizeWorldRaids(raids: RoamingEntity[] | undefined) {
  if (!Array.isArray(raids)) return [];
  return stripUndefinedDeep(
    raids
      .filter((r): r is RoamingEntity => Boolean(r && typeof r === 'object' && !Array.isArray(r)))
      .slice(0, 60)
  );
}

function buildCloudMapPayload(record: SaveSlotRecord) {
  const activeMapId: ActiveWorldMapId =
    record.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world';
  const rawBiomeId = typeof record.biomeId === 'string' ? record.biomeId.trim() : '';
  const biomeId = (rawBiomeId || 'uk').slice(0, 48);
  const rawBiomeName = typeof record.biomeName === 'string' ? record.biomeName : BIOMES.uk.name;
  const biomeName = rawBiomeName.slice(0, 80);
  const rawCountryLabel =
    typeof record.countryLabel === 'string' ? record.countryLabel : BIOMES.uk.countryLabel;
  const countryLabel = rawCountryLabel.slice(0, 80);

  return stripUndefinedDeep({
    activeMapId,
    biomeId,
    biomeName,
    countryLabel,
    heroPos: sanitizeCoord(record.map?.heroPos, BIOMES.uk.spawnTile),
    fogRleWorld: encodeFogGridRle(record.map?.fogGrid),
    permanentRevealCenters: sanitizeRevealCenters(record.map?.permanentRevealCenters),
    greeceHeroPos: sanitizeCoord(record.greeceMap?.heroPos, GREECE_DEFAULT_SPAWN),
    fogRleGreece: encodeFogGridRle(record.greeceMap?.fogGrid),
    greeceRevealCenters: sanitizeRevealCenters(record.greeceMap?.permanentRevealCenters),
    worldRaids: sanitizeWorldRaids(record.map?.worldRaids),
    activeTownId: record.activeTownId ?? null,
    townHeroPos: record.townHeroPos ?? null,
    activeZoneId: record.activeZoneId ?? null,
    zoneHeroPos: record.zoneHeroPos ?? null,
  });
}

function serializeSlotForCloud(record: SaveSlotRecord): Record<string, unknown> {
  const safeSlot = normalizeSaveSlotId(record.slot);
  const heroData = sanitizeHeroForCloud(record.hero);
  const level = Math.min(10000, safeCloudInt(heroData.level, 1, 1));
  const tier = Math.min(10, safeCloudInt(heroData.tier, 1, 1));
  const score = safeCloudInt(computeHeroScore(heroData), 0, 0);
  const savedAt = safeCloudInt(record.savedAt, Date.now(), 0);

  return stripUndefinedDeep({
    slot: safeSlot,
    savedAt,
    level,
    score,
    tier,
    heroName: heroData.name,
    archetype: heroData.archetype,
    heroData,
    mapData: buildCloudMapPayload(record),
  });
}

function decodeSlotFromCloud(
  rawSlot: unknown,
  fallbackSlotId: SaveSlotId
): { record: SaveSlotRecord; summary: CloudPlayerGameStateSummary } | null {
  if (!rawSlot || typeof rawSlot !== 'object' || Array.isArray(rawSlot)) return null;
  const raw = rawSlot as Record<string, unknown>;
  const slot = normalizeSaveSlotId(raw.slot ?? fallbackSlotId);
  const heroData = raw.heroData as HeroBuildState | undefined;
  if (!heroData || typeof heroData !== 'object') return null;

  const mapData = (raw.mapData && typeof raw.mapData === 'object'
    ? raw.mapData
    : {}) as Record<string, unknown>;

  const biomeIdRaw = typeof mapData.biomeId === 'string' ? mapData.biomeId : 'uk';
  const biomeId = (biomeIdRaw in BIOMES ? biomeIdRaw : 'uk') as BiomeId;
  const biome = BIOMES[biomeId];

  const worldFogGrid = decodeFogGridRle(mapData.fogRleWorld, MAP_WIDTH, MAP_HEIGHT);
  const greeceFogGrid = decodeFogGridRle(
    mapData.fogRleGreece,
    GREECE_MAP_WIDTH,
    GREECE_MAP_HEIGHT
  );

  const worldHeroPos = sanitizeCoord(
    mapData.heroPos as { x: number; y: number } | undefined,
    biome.spawnTile
  );
  const greeceHeroPos = sanitizeCoord(
    mapData.greeceHeroPos as { x: number; y: number } | undefined,
    GREECE_DEFAULT_SPAWN
  );

  const normalizedHero = sanitizeHeroForCloud(heroData);
  const savedAt = typeof raw.savedAt === 'number' ? raw.savedAt : Date.now();

  const record: SaveSlotRecord = {
    slot,
    savedAt,
    biomeId,
    biomeName:
      typeof mapData.biomeName === 'string' && mapData.biomeName
        ? mapData.biomeName
        : biome.name,
    countryLabel:
      typeof mapData.countryLabel === 'string' && mapData.countryLabel
        ? mapData.countryLabel
        : biome.countryLabel,
    hero: normalizedHero,
    map: {
      heroPos: worldHeroPos,
      fogGrid: worldFogGrid,
      permanentRevealCenters: Array.isArray(mapData.permanentRevealCenters)
        ? (mapData.permanentRevealCenters as { x: number; y: number; r: number }[])
        : [],
      worldRaids: Array.isArray(mapData.worldRaids)
        ? (mapData.worldRaids as RoamingEntity[])
        : [],
    },
    activeMapId: mapData.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world',
    greeceMap: {
      heroPos: greeceHeroPos,
      fogGrid: greeceFogGrid,
      permanentRevealCenters: Array.isArray(mapData.greeceRevealCenters)
        ? (mapData.greeceRevealCenters as { x: number; y: number; r: number }[])
        : [],
    },
    activeTownId:
      typeof mapData.activeTownId === 'string' && mapData.activeTownId.length > 0
        ? (mapData.activeTownId as SaveSlotRecord['activeTownId'])
        : null,
    townHeroPos:
      mapData.townHeroPos && typeof mapData.townHeroPos === 'object'
        ? (mapData.townHeroPos as { x: number; y: number })
        : null,
    activeZoneId:
      typeof mapData.activeZoneId === 'string' && mapData.activeZoneId.length > 0
        ? mapData.activeZoneId
        : null,
    zoneHeroPos:
      mapData.zoneHeroPos &&
      typeof mapData.zoneHeroPos === 'object' &&
      typeof (mapData.zoneHeroPos as { x?: unknown }).x === 'number' &&
      typeof (mapData.zoneHeroPos as { y?: unknown }).y === 'number'
        ? {
            x: Number((mapData.zoneHeroPos as { x: number }).x),
            y: Number((mapData.zoneHeroPos as { y: number }).y),
          }
        : null,
  };

  const summary: CloudPlayerGameStateSummary = {
    slot,
    level: typeof raw.level === 'number' ? raw.level : normalizedHero.level,
    score: typeof raw.score === 'number' ? raw.score : computeHeroScore(normalizedHero),
    tier: typeof raw.tier === 'number' ? raw.tier : normalizedHero.tier,
    heroName: typeof raw.heroName === 'string' ? raw.heroName : normalizedHero.name,
    archetype: typeof raw.archetype === 'string' ? raw.archetype : normalizedHero.archetype,
    inventoryCount: normalizedHero.lootInventory?.length ?? 0,
    savedAt,
  };

  return { record, summary };
}

/**
 * Backward-compatible hydration of both v2 (items, equipment, pets, wallet)
 * and v1 (lootInventory, equippedSlots, ownedPetIds, gold, souls) cloud inventories.
 */
export function applyCloudInventoryToHero(
  hero: HeroBuildState,
  cloudInv: CloudInventorySnapshot | null | undefined
): HeroBuildState {
  if (!cloudInv || typeof cloudInv !== 'object') return hero;
  const next = { ...hero };

  const rawItems = Array.isArray(cloudInv.items)
    ? cloudInv.items
    : Array.isArray(cloudInv.lootInventory)
      ? cloudInv.lootInventory
      : null;
  if (rawItems && rawItems.length > 0) {
    next.lootInventory = rawItems.filter(
      (item): item is LootItemInstance => Boolean(item && typeof item === 'object')
    );
  }

  const rawEquipment =
    cloudInv.equipment && typeof cloudInv.equipment === 'object'
      ? cloudInv.equipment
      : cloudInv.equippedSlots && typeof cloudInv.equippedSlots === 'object'
        ? cloudInv.equippedSlots
        : null;
  if (rawEquipment) {
    const cleanEquipped: Partial<Record<EquipmentSlot, string>> = {};
    for (const [k, v] of Object.entries(rawEquipment)) {
      if (VALID_EQUIPMENT_SLOTS.has(k as EquipmentSlot) && typeof v === 'string' && v.length > 0) {
        cleanEquipped[k as EquipmentSlot] = v;
      }
    }
    if (Object.keys(cleanEquipped).length > 0) {
      next.equippedSlots = cleanEquipped;
    }
  }

  if (cloudInv.consumables && typeof cloudInv.consumables === 'object') {
    const c = cloudInv.consumables;
    if (typeof c.potions === 'number') next.potions = safeCloudInt(c.potions, next.potions, 0);
    if (typeof c.manaPotions === 'number') {
      next.manaPotions = safeCloudInt(c.manaPotions, next.manaPotions ?? 0, 0);
    }
    if (typeof c.energyPotions === 'number') {
      next.energyPotions = safeCloudInt(c.energyPotions, next.energyPotions ?? 0, 0);
    }
    if (typeof c.cleansingPotions === 'number') {
      next.cleansingPotions = safeCloudInt(c.cleansingPotions, next.cleansingPotions ?? 0, 0);
    }
    if (typeof c.torches === 'number') next.torches = safeCloudInt(c.torches, next.torches ?? 0, 0);
    if (typeof c.viewDistancePotions === 'number') {
      next.viewDistancePotions = safeCloudInt(
        c.viewDistancePotions,
        next.viewDistancePotions ?? 0,
        0
      );
    }
    if (typeof c.bossRunes === 'number') {
      next.bossRunes = safeCloudInt(c.bossRunes, next.bossRunes ?? 0, 0);
    }
    if (typeof c.raidRunes === 'number') {
      next.raidRunes = safeCloudInt(c.raidRunes, next.raidRunes ?? 0, 0);
    }
  }

  const rawOwnedPets = Array.isArray(cloudInv.pets?.ownedPetIds)
    ? cloudInv.pets.ownedPetIds
    : Array.isArray(cloudInv.ownedPetIds)
      ? cloudInv.ownedPetIds
      : null;
  if (rawOwnedPets) {
    next.ownedPetIds = normalizeCloudStringArray(rawOwnedPets);
  }

  const rawEquippedPet =
    cloudInv.pets && 'equippedPetId' in cloudInv.pets
      ? cloudInv.pets.equippedPetId
      : 'equippedPetId' in cloudInv
        ? cloudInv.equippedPetId
        : undefined;
  if (typeof rawEquippedPet === 'string' || rawEquippedPet === null) {
    next.equippedPetId = rawEquippedPet;
  }

  const rawGold =
    typeof cloudInv.wallet?.gold === 'number'
      ? cloudInv.wallet.gold
      : typeof cloudInv.gold === 'number'
        ? cloudInv.gold
        : undefined;
  if (typeof rawGold === 'number') {
    next.gold = safeCloudInt(rawGold, next.gold, 0);
  }

  const rawSouls =
    typeof cloudInv.wallet?.souls === 'number'
      ? cloudInv.wallet.souls
      : typeof cloudInv.souls === 'number'
        ? cloudInv.souls
        : undefined;
  if (typeof rawSouls === 'number') {
    next.souls = safeCloudInt(rawSouls, next.souls ?? 0, 0);
  }

  if (typeof cloudInv.wallet?.eventCurrency === 'number') {
    next.eventCurrency = safeCloudInt(cloudInv.wallet.eventCurrency, next.eventCurrency ?? 0, 0);
  }

  if (cloudInv.premiumStore && typeof cloudInv.premiumStore === 'object') {
    next.premiumStore = mergePremiumStoreEntitlements(next.premiumStore, cloudInv.premiumStore);
  }

  if (cloudInv.activityLoadouts && typeof cloudInv.activityLoadouts === 'object') {
    const cleanCloudLoadouts = sanitizeActivityLoadouts(cloudInv.activityLoadouts);
    if (Object.keys(cleanCloudLoadouts).length > 0) {
      next.activityLoadouts = {
        ...sanitizeActivityLoadouts(next.activityLoadouts),
        ...cleanCloudLoadouts,
      };
    }
  }
  if ('activeActivityLoadoutId' in cloudInv) {
    const cleanActive = sanitizeActiveActivityLoadoutId(cloudInv.activeActivityLoadoutId);
    if (cleanActive) {
      next.activeActivityLoadoutId = cleanActive;
    }
  }

  return next;
}

function buildSummaryFromRecord(record: SaveSlotRecord): CloudPlayerGameStateSummary {
  return {
    slot: record.slot,
    level: safeCloudInt(record.hero.level, 1, 1),
    score: computeHeroScore(record.hero),
    tier: safeCloudInt(record.hero.tier, 1, 1),
    heroName: record.hero.name || 'Wanderer',
    archetype: record.hero.archetype || 'warrior',
    inventoryCount: record.hero.lootInventory?.length ?? 0,
    savedAt: record.savedAt || Date.now(),
  };
}

function normalizeSaveSlotId(slot: unknown): SaveSlotId {
  const n = Number(slot);
  if (n === 2) return 2;
  if (n === 3) return 3;
  if (n === 4) return 4;
  if (n === 5) return 5;
  return 1;
}

let cloudOpQueue: Promise<unknown> = Promise.resolve();

function enqueueCloudOp<T>(fn: () => Promise<T>): Promise<T> {
  const run = cloudOpQueue.then(fn, fn);
  cloudOpQueue = run.catch(() => undefined);
  return run;
}

function buildFullProgressPayload(
  user: AuthUser,
  activeSaveSlot: SaveSlotId,
  settings: CloudGameSettings,
  overrideRecord?: SaveSlotRecord | null,
  deletedSlot?: SaveSlotId
): { payload: PlayerSavePayload; summaries: CloudPlayerGameStateSummary[] } {
  const safeSlot = normalizeSaveSlotId(activeSaveSlot);
  const safeSettings = sanitizeCloudSettings(settings);
  const slotsMap: Record<string, unknown> = {};
  const summaries: CloudPlayerGameStateSummary[] = [];
  let activeRecord: SaveSlotRecord | null = null;

  for (const slot of [1, 2, 3, 4, 5] as SaveSlotId[]) {
    if (deletedSlot === slot) continue;
    const rec =
      overrideRecord && overrideRecord.slot === slot ? overrideRecord : readSaveSlotRecord(slot);
    if (!rec) continue;
    slotsMap[`slot_${slot}`] = serializeSlotForCloud(rec);
    summaries.push(buildSummaryFromRecord(rec));
    if (slot === safeSlot || !activeRecord) {
      activeRecord = rec;
    }
  }

  const flatSections = buildFlatProgressSections(activeRecord);
  const entitlements = getStoredEntitlements();
  let mergedPremiumStore = sanitizePremiumStoreEntitlements(activeRecord?.hero?.premiumStore);
  for (const slot of [1, 2, 3, 4, 5] as SaveSlotId[]) {
    if (deletedSlot === slot) continue;
    const rec =
      overrideRecord && overrideRecord.slot === slot ? overrideRecord : readSaveSlotRecord(slot);
    if (rec?.hero?.premiumStore) {
      mergedPremiumStore = mergePremiumStoreEntitlements(mergedPremiumStore, rec.hero.premiumStore);
    }
  }
  const inventory = activeRecord
    ? buildCloudInventoryPayload(
        { ...activeRecord.hero, premiumStore: mergedPremiumStore },
        activeRecord.slot
      )
    : stripUndefinedDeep({
        entitlements: entitlements.unlockedEntitlementIds,
        boosts: entitlements.activeXpBoosts,
        premiumStore: mergedPremiumStore,
      });

  const outerProg = readOuterRealmProgress(safeSlot);
  const mergedDefeatedStandardRealms = Array.from(
    new Set([
      ...normalizeCloudStringArray(activeRecord?.hero?.defeatedStandardRealms),
      ...normalizeCloudStringArray(outerProg.defeatedStandardRealms),
    ])
  );
  const mergedClaimedRealmBlessings = Array.from(
    new Set([
      ...normalizeCloudStringArray(activeRecord?.hero?.claimedRealmBlessings),
      ...normalizeCloudStringArray(outerProg.claimedRealmBlessings),
    ])
  );
  const mergedIcelandUnlocked = Boolean(
    activeRecord?.hero?.icelandRealmRoomUnlocked ||
      outerProg.icelandRealmRoomUnlocked ||
      hasDefeatedAllStandardRealms(mergedDefeatedStandardRealms)
  );

  const payload: PlayerSavePayload = {
    displayName: user.displayName ?? user.email ?? 'Adventurer',
    lastPlatform: getRuntimePlatform(),
    saveData: stripUndefinedDeep({
      schemaVersion: 2,
      activeSaveSlot: safeSlot,
      characterName: activeRecord?.hero?.name ?? '',
      defeatedStandardRealms: mergedDefeatedStandardRealms,
      claimedRealmBlessings: mergedClaimedRealmBlessings,
      icelandRealmRoomUnlocked: mergedIcelandUnlocked,
      stats: flatSections.stats,
      questFlags: flatSections.questFlags,
      unlockedRegions: flatSections.unlockedRegions,
      entitlements,
      premiumStore: mergedPremiumStore,
      settings: safeSettings,
      slots: slotsMap,
      updatedAtMs: Date.now(),
    }),
    inventory,
  };

  return { payload, summaries };
}

/**
 * Ensures the Firestore users/{uid} profile exists via ensurePlayerProfile,
 * then hydrates saveData, inventory, and entitlements into local & native save slots.
 */
export async function syncAndHydrateCloudProfile(
  user: AuthUser,
  currentSettings: CloudGameSettings
): Promise<CloudHydrationResult> {
  return enqueueCloudOp(async () => {
    const currentActiveSlot = getStoredActiveSlot();
    const profile = await ensurePlayerProfile(user.uid, user.displayName, getRuntimePlatform());

    const rawSaveData =
      profile?.saveData && typeof profile.saveData === 'object' && !Array.isArray(profile.saveData)
        ? (profile.saveData as Record<string, unknown>)
        : {};
    const rawInventory =
      profile?.inventory &&
      typeof profile.inventory === 'object' &&
      !Array.isArray(profile.inventory)
        ? (profile.inventory as CloudInventorySnapshot)
        : null;

    // Merge unlocked entitlements & active XP boosts across devices without losing local unlocks
    const remoteEntitlementsCandidate =
      rawSaveData.entitlements && typeof rawSaveData.entitlements === 'object'
        ? sanitizeEntitlementsState(rawSaveData.entitlements)
        : rawInventory
          ? sanitizeEntitlementsState({
              unlockedEntitlementIds: rawInventory.entitlements ?? [],
              activeXpBoosts: rawInventory.boosts ?? {},
            })
          : null;
    if (remoteEntitlementsCandidate) {
      mergeEntitlements(getStoredEntitlements(), remoteEntitlementsCandidate);
    }

    const hasCloudSettings = Boolean(
      rawSaveData.settings && typeof rawSaveData.settings === 'object'
    );
    const resolvedSettings = hasCloudSettings
      ? sanitizeCloudSettings(rawSaveData.settings as Partial<CloudGameSettings>)
      : sanitizeCloudSettings(currentSettings);

    const cloudSlotsRaw =
      rawSaveData.slots && typeof rawSaveData.slots === 'object' && !Array.isArray(rawSaveData.slots)
        ? (rawSaveData.slots as Record<string, unknown>)
        : {};

    const cloudBySlot = new Map<
      SaveSlotId,
      { record: SaveSlotRecord; summary: CloudPlayerGameStateSummary }
    >();

    for (const slot of [1, 2, 3, 4, 5] as SaveSlotId[]) {
      const decoded = decodeSlotFromCloud(cloudSlotsRaw[`slot_${slot}`], slot);
      if (decoded) {
        if (
          rawInventory &&
          Object.keys(rawInventory).length > 0 &&
          (rawInventory.slot === undefined || normalizeSaveSlotId(rawInventory.slot) === slot)
        ) {
          decoded.record.hero = applyCloudInventoryToHero(decoded.record.hero, rawInventory);
          decoded.summary.inventoryCount = decoded.record.hero.lootInventory?.length ?? 0;
        }
        cloudBySlot.set(slot, decoded);
      }
    }

    const finalRecords: SaveSlotRecord[] = [];
    const finalSummaries: CloudPlayerGameStateSummary[] = [];
    let needsUploadToCloud = false;
    let loadedFromCloud = false;

    // Merge Realm Shrine progression & Iceland Realm Room unlock across cloud & local without losing unlocks
    const localOuterProg = readOuterRealmProgress(currentActiveSlot);
    const cloudDefeatedStandard = normalizeCloudStringArray(rawSaveData.defeatedStandardRealms);
    const cloudClaimedBlessings = normalizeCloudStringArray(rawSaveData.claimedRealmBlessings);
    const mergedDefeatedStandard = Array.from(
      new Set([
        ...normalizeCloudStringArray(localOuterProg.defeatedStandardRealms),
        ...cloudDefeatedStandard,
      ])
    );
    const mergedClaimedBlessings = Array.from(
      new Set([
        ...normalizeCloudStringArray(localOuterProg.claimedRealmBlessings),
        ...cloudClaimedBlessings,
      ])
    );
    const mergedIcelandUnlocked = Boolean(
      localOuterProg.icelandRealmRoomUnlocked ||
        rawSaveData.icelandRealmRoomUnlocked ||
        hasDefeatedAllStandardRealms(mergedDefeatedStandard)
    );
    if (
      mergedDefeatedStandard.length > 0 ||
      mergedClaimedBlessings.length > 0 ||
      mergedIcelandUnlocked
    ) {
      writeOuterRealmProgress(currentActiveSlot, {
        ...localOuterProg,
        defeatedStandardRealms: mergedDefeatedStandard,
        claimedRealmBlessings: mergedClaimedBlessings,
        icelandRealmRoomUnlocked: mergedIcelandUnlocked,
      });
    }

    // Monotonically merge Google Play Store packs, Founder skins, 240m-capped boosts & duplicate-grant tokens
    let accountMergedPremiumStore = sanitizePremiumStoreEntitlements(
      (rawSaveData.premiumStore as Partial<PremiumStoreEntitlements> | undefined) ??
        rawInventory?.premiumStore
    );
    for (const slot of [1, 2, 3, 4, 5] as SaveSlotId[]) {
      const c = cloudBySlot.get(slot);
      const l = readSaveSlotRecord(slot);
      if (c?.record.hero.premiumStore) {
        accountMergedPremiumStore = mergePremiumStoreEntitlements(
          accountMergedPremiumStore,
          c.record.hero.premiumStore
        );
      }
      if (l?.hero.premiumStore) {
        accountMergedPremiumStore = mergePremiumStoreEntitlements(
          accountMergedPremiumStore,
          l.hero.premiumStore
        );
      }
    }

    for (const slot of [1, 2, 3, 4, 5] as SaveSlotId[]) {
      const cloudEntry = cloudBySlot.get(slot);
      const localRec = readSaveSlotRecord(slot);

      if (cloudEntry && (!localRec || cloudEntry.record.savedAt >= localRec.savedAt)) {
        const heroDefeated = Array.from(
          new Set([
            ...normalizeCloudStringArray(cloudEntry.record.hero.defeatedStandardRealms),
            ...mergedDefeatedStandard,
          ])
        );
        const heroClaimed = Array.from(
          new Set([
            ...normalizeCloudStringArray(cloudEntry.record.hero.claimedRealmBlessings),
            ...mergedClaimedBlessings,
          ])
        );
        cloudEntry.record.hero = {
          ...cloudEntry.record.hero,
          defeatedStandardRealms: heroDefeated,
          claimedRealmBlessings: heroClaimed,
          icelandRealmRoomUnlocked: Boolean(
            cloudEntry.record.hero.icelandRealmRoomUnlocked ||
              mergedIcelandUnlocked ||
              hasDefeatedAllStandardRealms(heroDefeated)
          ),
          premiumStore: accountMergedPremiumStore,
        };
        try {
          const serialized = JSON.stringify(cloudEntry.record);
          localStorage.setItem(getSlotStorageKey(slot), serialized);
          mirrorToNativeStorage(getSlotStorageKey(slot), serialized);
        } catch {
          // Ignore storage quota errors
        }
        finalRecords.push(cloudEntry.record);
        finalSummaries.push(cloudEntry.summary);
        loadedFromCloud = true;
      } else if (localRec) {
        const updatedLocalRec: SaveSlotRecord = {
          ...localRec,
          hero: {
            ...localRec.hero,
            premiumStore: accountMergedPremiumStore,
          },
        };
        try {
          const serialized = JSON.stringify(updatedLocalRec);
          localStorage.setItem(getSlotStorageKey(slot), serialized);
          mirrorToNativeStorage(getSlotStorageKey(slot), serialized);
        } catch {
          // Ignore storage quota errors
        }
        finalRecords.push(updatedLocalRec);
        finalSummaries.push(buildSummaryFromRecord(updatedLocalRec));
        needsUploadToCloud = true;
      }
    }

    if (hasCloudSettings) {
      applyCloudSettingsToLocal(resolvedSettings);
    }

    const cloudPreferredSlot =
      rawSaveData.activeSaveSlot === 1 ||
      rawSaveData.activeSaveSlot === 2 ||
      rawSaveData.activeSaveSlot === 3 ||
      rawSaveData.activeSaveSlot === 4 ||
      rawSaveData.activeSaveSlot === 5
        ? (rawSaveData.activeSaveSlot as SaveSlotId)
        : currentActiveSlot;

    const activeCandidate = finalSummaries.find((s) => s.slot === cloudPreferredSlot)
      ? cloudPreferredSlot
      : finalSummaries[0]?.slot ?? currentActiveSlot;
    setStoredActiveSlot(activeCandidate);

    if (needsUploadToCloud) {
      const { payload } = buildFullProgressPayload(user, activeCandidate, resolvedSettings);
      await savePlayerProgress(user.uid, payload);
    }

    const primarySummary =
      finalSummaries.find((s) => s.slot === activeCandidate) ??
      finalSummaries.slice().sort((a, b) => b.savedAt - a.savedAt)[0] ??
      null;

    const hydratedActiveRecord =
      finalRecords.find((r) => r.slot === activeCandidate) ??
      finalRecords.slice().sort((a, b) => b.savedAt - a.savedAt)[0] ??
      null;

    listSaveSlotSummaries();

    return {
      displayName:
        (typeof profile?.displayName === 'string' && profile.displayName) ||
        user.displayName ||
        'Adventurer',
      activeSaveSlot: activeCandidate,
      settings: resolvedSettings,
      hasCloudSettings,
      slots: finalRecords,
      summaries: finalSummaries,
      primarySummary,
      hydratedActiveRecord,
      cloudInventory: rawInventory && Object.keys(rawInventory).length > 0 ? rawInventory : null,
      loadedFromCloud,
    };
  });
}

/**
 * Syncs the current save slot, flat cross-platform progress sections, settings, and inventory to Firestore via savePlayerProgress.
 */
export async function saveSlotToCloud(
  user: AuthUser,
  record: SaveSlotRecord,
  settings: CloudGameSettings
): Promise<CloudPlayerGameStateSummary> {
  return enqueueCloudOp(async () => {
    const safeSlot = normalizeSaveSlotId(record.slot);
    const { payload, summaries } = buildFullProgressPayload(user, safeSlot, settings, record);
    await savePlayerProgress(user.uid, payload);
    return summaries.find((s) => s.slot === safeSlot) ?? buildSummaryFromRecord(record);
  });
}

/**
 * Syncs updated game settings (and current local saveData/inventory) to Firestore via savePlayerProgress.
 */
export async function syncSettingsToCloud(
  user: AuthUser,
  activeSaveSlot: SaveSlotId,
  settings: CloudGameSettings
): Promise<void> {
  return enqueueCloudOp(async () => {
    const safeSlot = normalizeSaveSlotId(activeSaveSlot);
    const { payload } = buildFullProgressPayload(user, safeSlot, settings);
    await savePlayerProgress(user.uid, payload);
  });
}

/**
 * Removes a deleted save slot from the user's cloud saveData via savePlayerProgress.
 */
export async function deleteCloudSlot(
  user: AuthUser,
  slot: SaveSlotId,
  settings?: CloudGameSettings
): Promise<void> {
  return enqueueCloudOp(async () => {
    const safeSlot = normalizeSaveSlotId(slot);
    const remainingSlot = ([1, 2, 3, 4, 5] as SaveSlotId[]).find(
      (s) => s !== safeSlot && Boolean(readSaveSlotRecord(s))
    );
    const nextActiveSlot = remainingSlot ?? 1;
    const { payload } = buildFullProgressPayload(
      user,
      nextActiveSlot,
      settings ?? collectClientSettings(),
      null,
      safeSlot
    );
    await savePlayerProgress(user.uid, payload);
  });
}
