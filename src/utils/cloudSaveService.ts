import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BIOMES,
  BiomeId,
  GREECE_MAP_HEIGHT,
  GREECE_MAP_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../data/worldData';

const GREECE_DEFAULT_SPAWN = { x: 36, y: 86 };
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import { EquipmentSlot, HeroBuildState, LootRarity, RoamingEntity } from '../types/game';
import {
  VfxQuality,
  getPerformanceSettings,
  updatePerformanceSettings,
} from './performanceSettings';
import {
  ActiveWorldMapId,
  SaveSlotId,
  SaveSlotRecord,
  SavedMapState,
  createEmptyFogGrid,
  getSlotStorageKey,
  getStoredActiveSlot,
  listSaveSlotSummaries,
  readSaveSlotRecord,
  setStoredActiveSlot,
} from './saveSystem';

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

export interface CloudUserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  activeSaveSlot: SaveSlotId;
  settings: CloudGameSettings;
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

export interface CloudPlayerBundle {
  profile: CloudUserProfileDoc;
  slots: SaveSlotRecord[];
  summaries: CloudPlayerGameStateSummary[];
  primarySummary: CloudPlayerGameStateSummary | null;
}

const VALID_SALVAGE_RARITIES = new Set<LootRarity>([
  'Basic',
  'Standard',
  'Advanced',
  'Legendary',
  'Ornate',
  'Mythic',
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
    localStorage.setItem(key === 'muted' ? MUTED_STORAGE_KEY : COLLISION_STORAGE_KEY, String(value));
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
    Math.max(0, (hero.defeatedBossIds?.length ?? 0)) * 1500 +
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

export function sanitizeCloudSettings(raw: Partial<CloudGameSettings> | null | undefined): CloudGameSettings {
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

function sanitizeCappedLootInventory(hero: HeroBuildState) {
  const rawLoot = Array.isArray(hero.lootInventory)
    ? hero.lootInventory.filter(
        (item): item is HeroBuildState['lootInventory'][number] =>
          Boolean(item && typeof item === 'object' && !Array.isArray(item))
      )
    : [];
  const equippedIds = new Set(
    Object.values(hero.equippedSlots ?? {}).filter((id): id is string => typeof id === 'string')
  );
  const equippedItems = rawLoot.filter((item) => equippedIds.has(item.instanceId));
  const bagItems = rawLoot.filter((item) => !equippedIds.has(item.instanceId));
  const remainingQuota = Math.max(0, 500 - equippedItems.length);
  const combined = [...equippedItems, ...bagItems.slice(-remainingQuota)].slice(0, 500);
  return stripUndefinedDeep(combined);
}

function safeCloudInt(val: unknown, fallback = 0, min = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  const floored = Math.max(min, Math.floor(n));
  return floored === 0 ? 0 : floored;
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

function normalizeCloudStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === 'string');
}

function sanitizeHeroForCloud(hero: HeroBuildState): HeroBuildState {
  const safeLoot = sanitizeCappedLootInventory(hero);
  const rawName = typeof hero.name === 'string' ? hero.name.trim() : '';
  const safeName = (rawName || 'Wanderer').slice(0, 64) || 'Wanderer';
  const safeLevel = Math.min(10000, safeCloudInt(hero.level, 1, 1));
  const safeTier = Math.min(10, safeCloudInt(hero.tier, 1, 1));
  const rawArch = typeof hero.archetype === 'string' ? hero.archetype.trim() : '';
  const safeArchetype = (rawArch || 'warrior').slice(0, 32) as HeroBuildState['archetype'];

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
    equippedActiveSkillIds: normalizeCloudStringArray(hero.equippedActiveSkillIds),
    unlockedShrineIds: normalizeCloudStringArray(hero.unlockedShrineIds),
    activatedObeliskIds: normalizeCloudStringArray(hero.activatedObeliskIds),
    openedChestIds: normalizeCloudStringArray(hero.openedChestIds),
    defeatedBossIds: normalizeCloudStringArray(hero.defeatedBossIds),
    unlockedAchievementIds: normalizeCloudStringArray(hero.unlockedAchievementIds),
    ownedPetIds: normalizeCloudStringArray(hero.ownedPetIds),
    bounties: Array.isArray(hero.bounties) ? hero.bounties : [],
    grind: normalizeCloudHeroGrind(hero.grind),
  };
  return stripUndefinedDeep(sanitized);
}

const VALID_EQUIPMENT_SLOTS = new Set<EquipmentSlot>([
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
]);

function buildCloudInventoryPayload(hero: HeroBuildState) {
  const equippedSlotsClean: Partial<Record<EquipmentSlot, string>> = {};
  for (const [slotKey, instanceId] of Object.entries(hero.equippedSlots ?? {})) {
    if (
      VALID_EQUIPMENT_SLOTS.has(slotKey as EquipmentSlot) &&
      typeof instanceId === 'string' &&
      instanceId.length > 0
    ) {
      equippedSlotsClean[slotKey as EquipmentSlot] = instanceId;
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

  return {
    equippedSlots: equippedSlotsClean,
    lootInventory: sanitizeCappedLootInventory(hero),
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
    ownedPetIds,
    equippedPetId,
  };
}

function sanitizeRevealCenters(centers: { x: number; y: number; r: number }[] | undefined) {
  if (!Array.isArray(centers)) return [];
  return centers
    .filter(
      (c): c is { x: number; y: number; r: number } =>
        Boolean(c && typeof c === 'object' && !Array.isArray(c))
    )
    .slice(-1000)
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
      .slice(0, 100)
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

  return {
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
  };
}

let cloudOpQueue: Promise<unknown> = Promise.resolve();

function enqueueCloudOp<T>(fn: () => Promise<T>): Promise<T> {
  const run = cloudOpQueue.then(fn, fn);
  cloudOpQueue = run.catch(() => undefined);
  return run;
}

function normalizeSaveSlotId(slot: unknown): SaveSlotId {
  const n = Number(slot);
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFromGoogle(): Promise<void> {
  await signOut(auth);
}

async function syncUserToCloudSql(user: User): Promise<void> {
  if (typeof fetch !== 'function') return;
  try {
    const idToken = await user.getIdToken();
    await fetch('/api/cloudsql/sync-user', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
  } catch {
    // Silent fallback when offline or backend unreachable
  }
}

async function upsertSlotInCloudSql(
  user: User,
  slot: SaveSlotId,
  record: SaveSlotRecord,
  score: number
): Promise<void> {
  if (typeof fetch !== 'function') return;
  try {
    const idToken = await user.getIdToken();
    await fetch(`/api/cloudsql/saves/${slot}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        heroName: record.hero.name,
        archetype: record.hero.archetype,
        tier: record.hero.tier,
        level: record.hero.level,
        score,
        payloadJson: JSON.stringify(record),
      }),
    });
  } catch {
    // Silent fallback when offline or backend unreachable
  }
}

async function deleteSlotInCloudSql(user: User, slot: SaveSlotId): Promise<void> {
  if (typeof fetch !== 'function') return;
  try {
    const idToken = await user.getIdToken();
    await fetch(`/api/cloudsql/saves/${slot}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
  } catch {
    // Silent fallback when offline or backend unreachable
  }
}

async function ensureCloudUserProfileInternal(
  user: User,
  activeSaveSlot: SaveSlotId,
  settings: CloudGameSettings
): Promise<CloudUserProfileDoc> {
  const safeSlot = normalizeSaveSlotId(activeSaveSlot);
  const safeSettings = sanitizeCloudSettings(settings);
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || 'Pangaea Adventurer').slice(0, 100);
  const email = (user.email || '').slice(0, 256);
  const photoURL = (user.photoURL || '').slice(0, 500);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    const profilePayload = {
      uid: user.uid,
      displayName,
      email,
      photoURL,
      activeSaveSlot: safeSlot,
      settings: safeSettings,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, profilePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return {
      uid: user.uid,
      displayName,
      email,
      photoURL,
      activeSaveSlot: safeSlot,
      settings: safeSettings,
    };
  }

  const data = existingSnap.data() as Partial<CloudUserProfileDoc>;
  const restoredSettings = sanitizeCloudSettings(data.settings);
  const restoredSlot: SaveSlotId =
    data.activeSaveSlot === 1 || data.activeSaveSlot === 2 || data.activeSaveSlot === 3
      ? data.activeSaveSlot
      : safeSlot;

  try {
    await updateDoc(userRef, {
      displayName,
      email,
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  return {
    uid: user.uid,
    displayName,
    email,
    photoURL,
    activeSaveSlot: restoredSlot,
    settings: restoredSettings,
  };
}

export async function ensureCloudUserProfile(
  user: User,
  activeSaveSlot: SaveSlotId,
  settings: CloudGameSettings
): Promise<CloudUserProfileDoc> {
  void syncUserToCloudSql(user);
  return enqueueCloudOp(() => ensureCloudUserProfileInternal(user, activeSaveSlot, settings));
}

async function saveSlotToCloudInternal(
  user: User,
  record: SaveSlotRecord,
  settings: CloudGameSettings
): Promise<CloudPlayerGameStateSummary> {
  const safeSlot = normalizeSaveSlotId(record.slot);
  const safeSettings = sanitizeCloudSettings(settings);
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  // Master Gate: guarantee parent /users/{uid} exists before writing /gameState/{stateId}
  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    await ensureCloudUserProfileInternal(user, safeSlot, safeSettings);
  } else {
    try {
      await updateDoc(userRef, {
        activeSaveSlot: safeSlot,
        settings: safeSettings,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  const stateId = `slot_${safeSlot}`;
  const slotPath = `users/${user.uid}/gameState/${stateId}`;
  const slotRef = doc(db, 'users', user.uid, 'gameState', stateId);

  const heroData = sanitizeHeroForCloud(record.hero);
  const level = Math.min(10000, safeCloudInt(heroData.level, 1, 1));
  const tier = Math.min(10, safeCloudInt(heroData.tier, 1, 1));
  const score = safeCloudInt(computeHeroScore(heroData), 0, 0);
  const heroName = heroData.name;
  const archetype = heroData.archetype;
  const inventory = buildCloudInventoryPayload(heroData);
  const mapData = buildCloudMapPayload(record);
  const savedAt = safeCloudInt(record.savedAt, Date.now(), 0);

  let existingSlotSnap;
  try {
    existingSlotSnap = await getDoc(slotRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slotPath);
  }

  if (!existingSlotSnap.exists()) {
    try {
      await setDoc(slotRef, {
        ownerId: user.uid,
        slot: safeSlot,
        level,
        score,
        tier,
        heroName,
        archetype,
        inventory,
        settings: safeSettings,
        heroData,
        mapData,
        savedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, slotPath);
    }
  } else {
    try {
      await updateDoc(slotRef, {
        level,
        score,
        tier,
        heroName,
        archetype,
        inventory,
        settings: safeSettings,
        heroData,
        mapData,
        savedAt,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, slotPath);
    }
  }

  return {
    slot: safeSlot,
    level,
    score,
    tier,
    heroName,
    archetype,
    inventoryCount: inventory.lootInventory.length,
    savedAt,
  };
}

export async function saveSlotToCloud(
  user: User,
  record: SaveSlotRecord,
  settings: CloudGameSettings
): Promise<CloudPlayerGameStateSummary> {
  void upsertSlotInCloudSql(user, normalizeSaveSlotId(record.slot), record, computeHeroScore(record.hero));
  return enqueueCloudOp(() => saveSlotToCloudInternal(user, record, settings));
}

export async function deleteCloudSlot(user: User, slot: SaveSlotId): Promise<void> {
  void deleteSlotInCloudSql(user, normalizeSaveSlotId(slot));
  return enqueueCloudOp(async () => {
    const safeSlot = normalizeSaveSlotId(slot);
    const userRef = doc(db, 'users', user.uid);
    const userPath = `users/${user.uid}`;
    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
    if (!userSnap.exists()) return;

    const stateId = `slot_${safeSlot}`;
    const slotPath = `users/${user.uid}/gameState/${stateId}`;
    const slotRef = doc(db, 'users', user.uid, 'gameState', stateId);
    try {
      const slotSnap = await getDoc(slotRef);
      if (slotSnap.exists()) {
        await deleteDoc(slotRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, slotPath);
    }
  });
}

export async function syncSettingsToCloud(
  user: User,
  activeSaveSlot: SaveSlotId,
  settings: CloudGameSettings
): Promise<void> {
  return enqueueCloudOp(async () => {
    const safeSlot = normalizeSaveSlotId(activeSaveSlot);
    const safeSettings = sanitizeCloudSettings(settings);
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (!userSnap.exists()) {
      await ensureCloudUserProfileInternal(user, safeSlot, safeSettings);
      return;
    }

    try {
      await updateDoc(userRef, {
        activeSaveSlot: safeSlot,
        settings: safeSettings,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }

    const slotId = `slot_${safeSlot}`;
    const slotPath = `users/${user.uid}/gameState/${slotId}`;
    const slotRef = doc(db, 'users', user.uid, 'gameState', slotId);
    try {
      const slotSnap = await getDoc(slotRef);
      if (slotSnap.exists()) {
        await updateDoc(slotRef, {
          settings: safeSettings,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, slotPath);
    }
  });
}

export async function loadAndMergeCloudPlayerBundle(
  user: User,
  currentSettings: CloudGameSettings
): Promise<CloudPlayerBundle> {
  void syncUserToCloudSql(user);
  return enqueueCloudOp(async () => {
    const currentActiveSlot = getStoredActiveSlot();
    const profile = await ensureCloudUserProfileInternal(user, currentActiveSlot, currentSettings);

  const gameStateColPath = `users/${user.uid}/gameState`;
  const gameStateQuery = query(
    collection(db, 'users', user.uid, 'gameState'),
    where('ownerId', '==', user.uid)
  );

  let docsSnap;
  try {
    docsSnap = await getDocs(gameStateQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, gameStateColPath);
  }

  const cloudBySlot = new Map<SaveSlotId, { record: SaveSlotRecord; summary: CloudPlayerGameStateSummary }>();
  let latestCloudSettings: CloudGameSettings | null = null;
  let latestCloudSavedAt = -1;

  for (const docSnap of docsSnap.docs) {
    const raw = docSnap.data() as Record<string, unknown>;
    const slot = raw.slot;
    if (slot !== 1 && slot !== 2 && slot !== 3) continue;

    const heroData = raw.heroData as HeroBuildState | undefined;
    const mapData = (raw.mapData ?? {}) as Record<string, unknown>;
    if (!heroData || typeof heroData !== 'object') continue;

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

    const record: SaveSlotRecord = {
      slot,
      savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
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
    };

    const inv = (raw.inventory ?? {}) as Record<string, unknown>;
    const invArr = Array.isArray(inv.lootInventory)
      ? inv.lootInventory
      : heroData.lootInventory ?? [];

    const summary: CloudPlayerGameStateSummary = {
      slot,
      level: typeof raw.level === 'number' ? raw.level : heroData.level,
      score: typeof raw.score === 'number' ? raw.score : computeHeroScore(heroData),
      tier: typeof raw.tier === 'number' ? raw.tier : heroData.tier,
      heroName: typeof raw.heroName === 'string' ? raw.heroName : heroData.name,
      archetype: typeof raw.archetype === 'string' ? raw.archetype : heroData.archetype,
      inventoryCount: invArr.length,
      savedAt: record.savedAt,
    };

    if (record.savedAt > latestCloudSavedAt && raw.settings) {
      latestCloudSavedAt = record.savedAt;
      latestCloudSettings = sanitizeCloudSettings(raw.settings as Partial<CloudGameSettings>);
    }

    cloudBySlot.set(slot, { record, summary });
  }

  // Merge cloud slots & local slots: newest savedAt wins; upload newer/local-only slots to Firestore
  const finalRecords: SaveSlotRecord[] = [];
  const finalSummaries: CloudPlayerGameStateSummary[] = [];
  const resolvedSettings = latestCloudSettings ?? profile.settings;

  for (const slot of [1, 2, 3] as SaveSlotId[]) {
    const cloudEntry = cloudBySlot.get(slot);
    const localRec = readSaveSlotRecord(slot);

    if (cloudEntry && (!localRec || cloudEntry.record.savedAt >= localRec.savedAt)) {
      try {
        localStorage.setItem(getSlotStorageKey(slot), JSON.stringify(cloudEntry.record));
      } catch {
        // Ignore quota errors
      }
      finalRecords.push(cloudEntry.record);
      finalSummaries.push(cloudEntry.summary);
    } else if (localRec && (!cloudEntry || localRec.savedAt > cloudEntry.record.savedAt)) {
      const uploadedSummary = await saveSlotToCloudInternal(user, localRec, resolvedSettings);
      finalRecords.push(localRec);
      finalSummaries.push(uploadedSummary);
    }
  }

  // Apply cloud settings if cloud has an existing save or profile
  if (docsSnap.docs.length > 0 || profile.settings) {
    applyCloudSettingsToLocal(resolvedSettings);
  }

  // Sync active slot preference if cloud points to a valid slot
  const activeCandidate = finalSummaries.find((s) => s.slot === profile.activeSaveSlot)
    ? profile.activeSaveSlot
    : finalSummaries[0]?.slot ?? currentActiveSlot;
  setStoredActiveSlot(activeCandidate);

  const primarySummary =
    finalSummaries.find((s) => s.slot === activeCandidate) ??
    finalSummaries.slice().sort((a, b) => b.savedAt - a.savedAt)[0] ??
    null;

  // Refresh local summary state
  listSaveSlotSummaries();

    return {
      profile: {
        ...profile,
        activeSaveSlot: activeCandidate,
        settings: resolvedSettings,
      },
      slots: finalRecords,
      summaries: finalSummaries,
      primarySummary,
    };
  });
}
