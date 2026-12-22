import {
  BiomeId,
  BIOMES,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapTileCell,
  WORLD_COORD_SCALE,
  scaleWorldCoord,
} from '../data/worldData';
import { HeroBuildState, RoamingEntity } from '../types/game';
import { resolveCampaignZone } from '../data/campaignZonesData';
import { resolveSafeTownId } from '../data/explorationGauntletData';
import {
  ENTITLEMENTS_STORAGE_KEY,
  getStoredEntitlements,
  mergeEntitlements,
  sanitizeEntitlementsState,
  type PlayerEntitlementsState,
} from '../shopService';
import {
  hydrateLocalStorageFromNative,
  mirrorToNativeStorage,
  removeFromNativeStorage,
} from './platformBridge';

export type SaveSlotId = 1 | 2 | 3 | 4 | 5;

export const SAVE_SLOT_IDS: SaveSlotId[] = [1, 2, 3, 4, 5];

export const LEGACY_HERO_SAVE_KEY = 'pangaea_aeterna_hero_save_v3';
export const LEGACY_MAP_SAVE_KEY = 'pangaea_aeterna_map_save_v4';
export const PRE_DEFEAT_SAVE_KEY = 'pangaea_aeterna_pre_defeat_save_v1';

const SLOT_STORAGE_PREFIX = 'pangaea_offline_rpg_slot_v1_';
const ACTIVE_SLOT_STORAGE_KEY = 'pangaea_offline_rpg_active_slot_v1';
const MIGRATION_DONE_KEY = 'pangaea_offline_rpg_legacy_migrated_v1';

export type ActiveWorldMapId = 'world' | 'ancient_greece';

export interface SavedMapState {
  heroPos: { x: number; y: number };
  fogGrid: number[][];
  permanentRevealCenters: { x: number; y: number; r: number }[];
  worldRaids?: RoamingEntity[];
}

export const CURRENT_SAVE_SCHEMA_VERSION = 4;
const SAVE_SCHEMA_VERSION_KEY = 'pangaea_save_schema_version';

export interface SaveSlotRecord {
  slot: SaveSlotId;
  saveSchemaVersion?: number;
  savedAt: number;
  biomeId: BiomeId;
  biomeName: string;
  countryLabel: string;
  hero: HeroBuildState;
  map: SavedMapState;
  activeMapId?: ActiveWorldMapId;
  greeceMap?: SavedMapState;
  activeTownId?: string | null;
  townHeroPos?: { x: number; y: number } | null;
  activeZoneId?: string | null;
  zoneHeroPos?: { x: number; y: number } | null;
}

export interface SaveSlotSummary {
  slot: SaveSlotId;
  isEmpty: boolean;
  savedAt: number | null;
  hero?: HeroBuildState;
  heroPos?: { x: number; y: number };
  biomeName?: string;
  countryLabel?: string;
  playtimeSeconds: number;
}

export function getSlotStorageKey(slot: SaveSlotId): string {
  return `${SLOT_STORAGE_PREFIX}${slot}`;
}

export function getStoredActiveSlot(): SaveSlotId {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_STORAGE_KEY);
    if (raw === '1' || raw === '2' || raw === '3' || raw === '4' || raw === '5') {
      return Number(raw) as SaveSlotId;
    }
  } catch {
    // Ignore storage errors
  }
  return 1;
}

export function setStoredActiveSlot(slot: SaveSlotId): void {
  try {
    const val = String(slot);
    localStorage.setItem(ACTIVE_SLOT_STORAGE_KEY, val);
    mirrorToNativeStorage(ACTIVE_SLOT_STORAGE_KEY, val);
  } catch {
    // Ignore storage errors
  }
}

export async function hydrateLocalSavesFromNativeStorage(): Promise<number> {
  const keys = [
    ACTIVE_SLOT_STORAGE_KEY,
    ENTITLEMENTS_STORAGE_KEY,
    ...SAVE_SLOT_IDS.map((slot) => getSlotStorageKey(slot)),
  ];
  return hydrateLocalStorageFromNative(keys);
}

export function formatPlaytime(totalSeconds: number | undefined): string {
  const safe = Math.max(0, Math.floor(totalSeconds ?? 0));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function formatSaveTimestamp(savedAt: number | null): string {
  if (!savedAt) return 'Never';
  try {
    const date = new Date(savedAt);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Saved';
  }
}

export function createEmptyFogGrid(
  width: number = MAP_WIDTH,
  height: number = MAP_HEIGHT
): number[][] {
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => 0)
  );
}

export function migrateMapStateToCurrentDimensions(
  parsedMap: Partial<SavedMapState> | null | undefined,
  mapGrid: MapTileCell[][],
  defaultSpawnOverride?: { x: number; y: number }
): SavedMapState {
  const cols = mapGrid[0]?.length ?? MAP_WIDTH;
  const rows = mapGrid.length || MAP_HEIGHT;
  const defaultSpawn = defaultSpawnOverride
    ? { ...defaultSpawnOverride }
    : { ...BIOMES.uk.spawnTile };
  if (!parsedMap) {
    return {
      heroPos: defaultSpawn,
      fogGrid: createEmptyFogGrid(cols, rows),
      permanentRevealCenters: [],
    };
  }

  const rawGrid = parsedMap.fogGrid;
  const isCurrentGrid =
    Array.isArray(rawGrid) &&
    rawGrid.length === rows &&
    rawGrid[0]?.length === cols;

  const isLegacy256Grid =
    cols === MAP_WIDTH &&
    rows === MAP_HEIGHT &&
    Array.isArray(rawGrid) &&
    rawGrid.length === 150 &&
    rawGrid[0]?.length === 256;

  let fogGrid: number[][];
  let coordScale = 1;

  if (isCurrentGrid) {
    fogGrid = rawGrid as number[][];
  } else if (isLegacy256Grid) {
    coordScale = WORLD_COORD_SCALE;
    fogGrid = Array.from({ length: rows }, (_, y) => {
      const srcY = Math.min(149, Math.floor(y / WORLD_COORD_SCALE));
      const srcRow = rawGrid[srcY] ?? [];
      return Array.from({ length: cols }, (_, x) => {
        const srcX = Math.min(255, Math.floor(x / WORLD_COORD_SCALE));
        const v = srcRow[srcX] ?? 0;
        return v > 0 ? 1 : 0;
      });
    });
  } else {
    fogGrid = createEmptyFogGrid(cols, rows);
  }

  const rawPos = parsedMap.heroPos;
  let heroPos = defaultSpawn;
  if (rawPos && typeof rawPos.x === 'number' && typeof rawPos.y === 'number') {
    const candidate =
      coordScale !== 1
        ? {
            x: Math.min(cols - 1, Math.max(0, scaleWorldCoord(rawPos.x))),
            y: Math.min(rows - 1, Math.max(0, scaleWorldCoord(rawPos.y))),
          }
        : {
            x: Math.min(cols - 1, Math.max(0, Math.round(rawPos.x))),
            y: Math.min(rows - 1, Math.max(0, Math.round(rawPos.y))),
          };
    if (mapGrid[candidate.y]?.[candidate.x]?.walkable) {
      heroPos = candidate;
    } else if (coordScale !== 1) {
      const approxBiome = mapGrid[candidate.y]?.[candidate.x]?.biome;
      if (approxBiome && BIOMES[approxBiome]) {
        heroPos = { ...BIOMES[approxBiome].spawnTile };
      }
    }
  }

  const rawCenters = Array.isArray(parsedMap.permanentRevealCenters)
    ? parsedMap.permanentRevealCenters
    : [];
  const permanentRevealCenters =
    coordScale !== 1
      ? rawCenters.map((c) => ({
          x: scaleWorldCoord(c.x),
          y: scaleWorldCoord(c.y),
          r: Math.max(24, scaleWorldCoord(c.r)),
        }))
      : rawCenters;

  return {
    heroPos,
    fogGrid,
    permanentRevealCenters,
    worldRaids: Array.isArray(parsedMap.worldRaids) ? parsedMap.worldRaids : [],
  };
}

export function readSaveSlotRecord(slot: SaveSlotId): SaveSlotRecord | null {
  try {
    const raw = localStorage.getItem(getSlotStorageKey(slot));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveSlotRecord>;
    if (!parsed || !parsed.hero || !parsed.map) return null;
    const biomeId = (parsed.biomeId && parsed.biomeId in BIOMES ? parsed.biomeId : 'uk') as BiomeId;
    const biome = BIOMES[biomeId];
    return {
      slot,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      biomeId,
      biomeName:
        !parsed.biomeName || parsed.biomeName === 'Ancient Greece' ? biome.name : parsed.biomeName,
      countryLabel:
        !parsed.countryLabel || parsed.countryLabel === 'Ancient Greece'
          ? biome.countryLabel
          : parsed.countryLabel,
      hero: parsed.hero,
      map: parsed.map,
      activeMapId: parsed.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world',
      greeceMap: parsed.greeceMap,
      activeTownId:
        typeof parsed.activeTownId === 'string' && parsed.activeTownId
          ? resolveSafeTownId(parsed.activeTownId) ?? parsed.activeTownId
          : null,
      townHeroPos:
        parsed.townHeroPos &&
        typeof parsed.townHeroPos.x === 'number' &&
        typeof parsed.townHeroPos.y === 'number'
          ? parsed.townHeroPos
          : null,
      activeZoneId:
        typeof parsed.activeZoneId === 'string' && parsed.activeZoneId
          ? resolveCampaignZone(parsed.activeZoneId).id
          : null,
      zoneHeroPos:
        parsed.zoneHeroPos &&
        typeof parsed.zoneHeroPos.x === 'number' &&
        typeof parsed.zoneHeroPos.y === 'number'
          ? parsed.zoneHeroPos
          : null,
    };
  } catch {
    return null;
  }
}

export function writeSaveSlotRecord(
  slot: SaveSlotId,
  hero: HeroBuildState,
  map: SavedMapState,
  activeGrid: MapTileCell[][],
  extra?: {
    activeMapId?: ActiveWorldMapId;
    greeceMap?: SavedMapState;
    activeTownId?: string | null;
    townHeroPos?: { x: number; y: number } | null;
    activeZoneId?: string | null;
    zoneHeroPos?: { x: number; y: number } | null;
    biomeIdOverride?: BiomeId;
  }
): SaveSlotRecord | null {
  try {
    const activeMapId: ActiveWorldMapId = extra?.activeMapId ?? 'world';
    const pos = activeMapId === 'ancient_greece' && extra?.greeceMap ? extra.greeceMap.heroPos : map.heroPos;
    const cell = activeGrid[pos.y]?.[pos.x];
    const biomeId: BiomeId =
      extra?.biomeIdOverride ?? cell?.biome ?? (activeMapId === 'ancient_greece' ? 'ancient_greece' : 'uk');
    const biome = BIOMES[biomeId];
    const record: SaveSlotRecord = {
      slot,
      saveSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      savedAt: Date.now(),
      biomeId,
      biomeName: biome.name,
      countryLabel: biome.countryLabel,
      hero,
      map,
      activeMapId,
      greeceMap: extra?.greeceMap,
      activeTownId: extra?.activeTownId ?? null,
      townHeroPos: extra?.townHeroPos ?? null,
      activeZoneId: extra?.activeZoneId ?? null,
      zoneHeroPos: extra?.zoneHeroPos ?? null,
    };
    const serialized = JSON.stringify(record);
    localStorage.setItem(getSlotStorageKey(slot), serialized);
    mirrorToNativeStorage(getSlotStorageKey(slot), serialized);
    setStoredActiveSlot(slot);
    return record;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slot: SaveSlotId): void {
  try {
    const key = getSlotStorageKey(slot);
    localStorage.removeItem(key);
    removeFromNativeStorage(key);
  } catch {
    // Ignore storage errors
  }
}

export function migrateLegacySaveToSlot1(
  mapGrid: MapTileCell[][],
  sanitizeHero: (raw: Partial<HeroBuildState> | null) => HeroBuildState
): void {
  try {
    const alreadyMigrated = localStorage.getItem(MIGRATION_DONE_KEY);
    if (alreadyMigrated) return;
    localStorage.setItem(MIGRATION_DONE_KEY, '1');

    const slot1Existing = localStorage.getItem(getSlotStorageKey(1));
    if (slot1Existing) return;

    const legacyHeroRaw = localStorage.getItem(LEGACY_HERO_SAVE_KEY);
    const legacyMapRaw = localStorage.getItem(LEGACY_MAP_SAVE_KEY);
    if (!legacyHeroRaw) return;

    const parsedHero = JSON.parse(legacyHeroRaw) as Partial<HeroBuildState>;
    const sanitizedHero = sanitizeHero(parsedHero);

    let mapState: SavedMapState = {
      heroPos: { ...BIOMES.uk.spawnTile },
      fogGrid: createEmptyFogGrid(),
      permanentRevealCenters: [],
    };
    if (legacyMapRaw) {
      const parsedMap = JSON.parse(legacyMapRaw) as Partial<SavedMapState>;
      mapState = migrateMapStateToCurrentDimensions(parsedMap, mapGrid);
    }

    writeSaveSlotRecord(1, sanitizedHero, mapState, mapGrid);
  } catch {
    // Ignore migration issues safely
  }
}

export function listSaveSlotSummaries(): SaveSlotSummary[] {
  return SAVE_SLOT_IDS.map((slot) => {
    const rec = readSaveSlotRecord(slot);
    if (!rec) {
      return {
        slot,
        isEmpty: true,
        savedAt: null,
        playtimeSeconds: 0,
      };
    }
    return {
      slot,
      isEmpty: false,
      savedAt: rec.savedAt,
      hero: rec.hero,
      heroPos: rec.map.heroPos,
      biomeName: rec.biomeName,
      countryLabel: rec.countryLabel,
      playtimeSeconds: rec.hero.playtimeSeconds ?? 0,
    };
  });
}

const FORGE_STORAGE_PREFIX = 'pantheon_forge_endgame_v1_';
const BACKUP_SETTINGS_KEYS = [
  'pangaea_master_vol',
  'pangaea_bgm_vol',
  'pangaea_sfx_vol',
  'pangaea_env_vol',
  'pangaea_bgm_enabled',
  'pangaea_sfx_combat',
  'pangaea_sfx_ui',
  'pangaea_sfx_world',
  'pangaea_sfx_ambient',
  'pangaea_muted_v1',
  'pangaea_collision_overlay_v1',
  'pangaea_codex_voiceover',
  'pangaea_perf_settings_v1',
  'pantheon_beelzebub_best_v1',
] as const;

export interface FullSaveBackupBundle {
  format: 'pantheon_shattered_europe_save_v1';
  schemaVersion: number;
  exportedAt: number;
  activeSlot: SaveSlotId;
  slots: Partial<Record<SaveSlotId, SaveSlotRecord>>;
  forgeExtrasByKey: Record<string, Record<string, unknown>>;
  settings: Record<string, string>;
  entitlements?: PlayerEntitlementsState;
}

export const SOUL_KEY_PREFIX = 'PANGAEA1:';

/**
 * Versioned boot migration that safely backfills missing Ascension, Mastery,
 * Awakening, Mutator, and Audio defaults across all save slots without wiping data.
 */
export function migrateSaveState(
  mapGrid: MapTileCell[][],
  greeceMapGrid: MapTileCell[][],
  sanitizeHero: (raw: Partial<HeroBuildState> | null) => HeroBuildState
): { migratedSlots: number; schemaVersion: number } {
  let migratedSlots = 0;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { migratedSlots: 0, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION };
    }
    migrateLegacySaveToSlot1(mapGrid, sanitizeHero);

    // Ensure baseline audio settings exist
    if (localStorage.getItem('pangaea_master_vol') === null) {
      localStorage.setItem('pangaea_master_vol', '100');
    }

    for (const slot of SAVE_SLOT_IDS) {
      const rec = readSaveSlotRecord(slot);
      if (!rec) continue;
      const sanitizedHero = sanitizeHero(rec.hero);
      const migratedWorldMap = migrateMapStateToCurrentDimensions(rec.map, mapGrid);
      const migratedGreeceMap = rec.greeceMap
        ? migrateMapStateToCurrentDimensions(rec.greeceMap, greeceMapGrid, { x: 36, y: 86 })
        : undefined;
      const upgraded: SaveSlotRecord = {
        ...rec,
        saveSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        hero: sanitizedHero,
        map: migratedWorldMap,
        greeceMap: migratedGreeceMap,
        activeTownId:
          typeof rec.activeTownId === 'string' && rec.activeTownId
            ? resolveSafeTownId(rec.activeTownId) ?? rec.activeTownId
            : null,
        activeZoneId:
          typeof rec.activeZoneId === 'string' && rec.activeZoneId
            ? resolveCampaignZone(rec.activeZoneId).id
            : null,
      };
      localStorage.setItem(getSlotStorageKey(slot), JSON.stringify(upgraded));

      // Backfill forge endgame defaults for this hero slot key
      const forgeKey = `${FORGE_STORAGE_PREFIX}slot_${slot}`;
      const rawForge = localStorage.getItem(forgeKey);
      if (rawForge) {
        try {
          const parsed = JSON.parse(rawForge) as Record<string, unknown>;
          const nextForge = {
            stygianShards: 0,
            hadesClearCount: parsed.hadesDefeated ? 1 : 0,
            deepestStygianRiftFloor:
              typeof parsed.stygianRiftsClosed === 'number' && parsed.stygianRiftsClosed > 0
                ? Math.min(15, parsed.stygianRiftsClosed)
                : 0,
            ultraMythicAwakeningRanks: {},
            discoveredUltraMythicIds: [],
            ...parsed,
          };
          localStorage.setItem(forgeKey, JSON.stringify(nextForge));
        } catch {
          // Leave unreadable forge data untouched rather than wiping
        }
      }
      migratedSlots += 1;
    }

    localStorage.setItem(SAVE_SCHEMA_VERSION_KEY, String(CURRENT_SAVE_SCHEMA_VERSION));
  } catch {
    // Non-fatal safeguard
  }
  return { migratedSlots, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION };
}

export function exportFullSaveBundleJson(): string {
  const slots: Partial<Record<SaveSlotId, SaveSlotRecord>> = {};
  for (const slot of SAVE_SLOT_IDS) {
    const rec = readSaveSlotRecord(slot);
    if (rec) slots[slot] = rec;
  }

  const forgeExtrasByKey: Record<string, Record<string, unknown>> = {};
  const settings: Record<string, string> = {};

  if (typeof window !== 'undefined' && window.localStorage) {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(FORGE_STORAGE_PREFIX)) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        forgeExtrasByKey[k] = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        // Ignore invalid JSON
      }
    }
    for (const sKey of BACKUP_SETTINGS_KEYS) {
      const val = localStorage.getItem(sKey);
      if (val !== null) settings[sKey] = val;
    }
  }

  const bundle: FullSaveBackupBundle = {
    format: 'pantheon_shattered_europe_save_v1',
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    exportedAt: Date.now(),
    activeSlot: getStoredActiveSlot(),
    slots,
    forgeExtrasByKey,
    settings,
    entitlements: getStoredEntitlements(),
  };

  return JSON.stringify(bundle, null, 2);
}

function encodeUtf8Base64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeUtf8Base64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Exports all local save slots, settings, and entitlements as a portable
 * offline Soul-Key string prefixed with `PANGAEA1:`.
 */
export function exportSoulKey(): string {
  const rawJson = exportFullSaveBundleJson();
  const compactJson = JSON.stringify(JSON.parse(rawJson));
  return `${SOUL_KEY_PREFIX}${encodeUtf8Base64Url(compactJson)}`;
}

export function importFullSaveBundleJson(
  rawJson: string,
  mapGrid: MapTileCell[][],
  greeceMapGrid: MapTileCell[][],
  sanitizeHero: (raw: Partial<HeroBuildState> | null) => HeroBuildState
): {
  ok: boolean;
  error?: string;
  restoredSlots: SaveSlotId[];
  activeSlot: SaveSlotId;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<FullSaveBackupBundle> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup file is not a valid JSON object.', restoredSlots: [], activeSlot: getStoredActiveSlot() };
    }
    if (parsed.format !== 'pantheon_shattered_europe_save_v1' || !parsed.slots || typeof parsed.slots !== 'object') {
      return { ok: false, error: 'Unrecognized Pantheon save backup format.', restoredSlots: [], activeSlot: getStoredActiveSlot() };
    }

    const restoredSlots: SaveSlotId[] = [];
    for (const slot of SAVE_SLOT_IDS) {
      const rawRec = (parsed.slots as Record<string, Partial<SaveSlotRecord> | undefined>)[String(slot)];
      if (!rawRec || !rawRec.hero || !rawRec.map) continue;
      const sanitizedHero = sanitizeHero(rawRec.hero);
      const migratedMap = migrateMapStateToCurrentDimensions(rawRec.map, mapGrid);
      const migratedGreece = rawRec.greeceMap
        ? migrateMapStateToCurrentDimensions(rawRec.greeceMap, greeceMapGrid, { x: 36, y: 86 })
        : undefined;
      const biomeId = (rawRec.biomeId && rawRec.biomeId in BIOMES ? rawRec.biomeId : 'uk') as BiomeId;
      const biome = BIOMES[biomeId];
      const rec: SaveSlotRecord = {
        slot,
        saveSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
        savedAt: typeof rawRec.savedAt === 'number' ? rawRec.savedAt : Date.now(),
        biomeId,
        biomeName: rawRec.biomeName || biome.name,
        countryLabel: rawRec.countryLabel || biome.countryLabel,
        hero: sanitizedHero,
        map: migratedMap,
        activeMapId: rawRec.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world',
        greeceMap: migratedGreece,
        activeTownId:
          typeof rawRec.activeTownId === 'string' && rawRec.activeTownId
            ? resolveSafeTownId(rawRec.activeTownId) ?? rawRec.activeTownId
            : null,
        townHeroPos:
          rawRec.townHeroPos && typeof rawRec.townHeroPos.x === 'number' && typeof rawRec.townHeroPos.y === 'number'
            ? rawRec.townHeroPos
            : null,
        activeZoneId:
          typeof rawRec.activeZoneId === 'string' && rawRec.activeZoneId
            ? resolveCampaignZone(rawRec.activeZoneId).id
            : null,
        zoneHeroPos:
          rawRec.zoneHeroPos && typeof rawRec.zoneHeroPos.x === 'number' && typeof rawRec.zoneHeroPos.y === 'number'
            ? rawRec.zoneHeroPos
            : null,
      };
      const serializedRec = JSON.stringify(rec);
      localStorage.setItem(getSlotStorageKey(slot), serializedRec);
      mirrorToNativeStorage(getSlotStorageKey(slot), serializedRec);
      restoredSlots.push(slot);
    }

    if (restoredSlots.length === 0) {
      return { ok: false, error: 'Backup contains no valid character save slots.', restoredSlots: [], activeSlot: getStoredActiveSlot() };
    }

    if (parsed.forgeExtrasByKey && typeof parsed.forgeExtrasByKey === 'object') {
      for (const [k, v] of Object.entries(parsed.forgeExtrasByKey)) {
        if (!k.startsWith(FORGE_STORAGE_PREFIX) || !v || typeof v !== 'object') continue;
        localStorage.setItem(k, JSON.stringify(v));
      }
    }

    if (parsed.settings && typeof parsed.settings === 'object') {
      const allowed = new Set<string>(BACKUP_SETTINGS_KEYS);
      for (const [k, v] of Object.entries(parsed.settings)) {
        if (allowed.has(k) && typeof v === 'string') {
          localStorage.setItem(k, v);
        }
      }
    }

    if (parsed.entitlements && typeof parsed.entitlements === 'object') {
      mergeEntitlements(getStoredEntitlements(), sanitizeEntitlementsState(parsed.entitlements));
    }

    const candidateActive =
      parsed.activeSlot === 1 || parsed.activeSlot === 2 || parsed.activeSlot === 3
        ? parsed.activeSlot
        : restoredSlots[0];
    const resolvedActive = restoredSlots.includes(candidateActive) ? candidateActive : restoredSlots[0];
    setStoredActiveSlot(resolvedActive);
    migrateSaveState(mapGrid, greeceMapGrid, sanitizeHero);

    return { ok: true, restoredSlots, activeSlot: resolvedActive };
  } catch {
    return { ok: false, error: 'Failed to parse JSON save backup.', restoredSlots: [], activeSlot: getStoredActiveSlot() };
  }
}

/**
 * Imports a `PANGAEA1:...` Soul-Key (or raw JSON backup fallback) into local
 * and native Capacitor storage without requiring a network connection.
 */
export function importSoulKey(
  rawInput: string,
  mapGrid: MapTileCell[][],
  greeceMapGrid: MapTileCell[][],
  sanitizeHero: (raw: Partial<HeroBuildState> | null) => HeroBuildState
): {
  ok: boolean;
  error?: string;
  restoredSlots: SaveSlotId[];
  activeSlot: SaveSlotId;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste a valid PANGAEA1:... Soul-Key first.',
      restoredSlots: [],
      activeSlot: getStoredActiveSlot(),
    };
  }
  try {
    const jsonPayload = trimmed.startsWith(SOUL_KEY_PREFIX)
      ? decodeUtf8Base64Url(trimmed.slice(SOUL_KEY_PREFIX.length))
      : trimmed;
    return importFullSaveBundleJson(jsonPayload, mapGrid, greeceMapGrid, sanitizeHero);
  } catch {
    return {
      ok: false,
      error: 'Invalid or corrupted PANGAEA1 Soul-Key.',
      restoredSlots: [],
      activeSlot: getStoredActiveSlot(),
    };
  }
}
