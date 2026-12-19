import { useEffect, useState } from 'react';
import { onAuthStateChanged } from '@firebase/auth';
import {
  fetchAndActivate,
  getRemoteConfig,
  getValue,
  isSupported,
  type RemoteConfig,
} from '@firebase/remote-config';
import { app, auth } from '../firebase';
import {
  SEASONAL_EVENTS,
  type ResolvedSeasonalEvent,
  type SeasonalEventDefinition,
  type SeasonalEventId,
  type SeasonalEventMode,
  resolveSeasonalEventState,
  sanitizeSeasonalMode,
} from '../data/seasonalEventsData';

export type SeasonalRemoteConfigKey = SeasonalEventDefinition['remoteConfigKey'];

export const SEASONAL_REMOTE_CONFIG_DEFAULTS: Record<SeasonalRemoteConfigKey, SeasonalEventMode> = {
  midwinter_mode: 'auto',
  vernal_equinox_mode: 'auto',
  midsummer_sunspire_mode: 'auto',
  harvest_blood_eclipse_mode: 'auto',
};

/**
 * Explicit allowlist of Firebase Auth UIDs permitted to view and toggle the
 * Event Schedule Preview UI in production builds.
 * Add admin Firebase UIDs directly here or via comma-separated VITE_ADMIN_UIDS.
 */
const STATIC_ADMIN_UIDS: readonly string[] = [];

function buildAdminUidSet(): ReadonlySet<string> {
  const uids = new Set<string>(STATIC_ADMIN_UIDS.map((id) => id.trim()).filter(Boolean));
  const rawEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | boolean | undefined> }).env?.VITE_ADMIN_UIDS
      : undefined;
  if (typeof rawEnv === 'string' && rawEnv.trim().length > 0) {
    for (const part of rawEnv.split(',')) {
      const cleaned = part.trim();
      if (cleaned.length > 0) uids.add(cleaned);
    }
  }
  return uids;
}

export const ADMIN_UIDS: ReadonlySet<string> = buildAdminUidSet();

const RC_CACHE_STORAGE_KEY = 'pangaea_seasonal_rc_cache_v2';
const LOCAL_PREVIEW_STORAGE_KEY = 'pangaea_seasonal_preview_v1';

const LOCAL_TEST_FETCH_INTERVAL_MS = 60 * 1000; // 1 minute in local testing
const PROD_FETCH_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours in normal play
const RESUME_DEBOUNCE_MS = 30 * 1000;

export interface LocalEventSchedulePreviewState {
  unlocked: boolean;
  overrides: Partial<Record<SeasonalEventId, SeasonalEventMode>>;
}

export interface SeasonalRemoteConfigSnapshot {
  remoteModes: Record<SeasonalRemoteConfigKey, SeasonalEventMode>;
  preview: LocalEventSchedulePreviewState;
  status: 'idle' | 'fetching' | 'synced' | 'offline_fallback';
  lastFetchAt: number | null;
  lastError: string | null;
}

function isViteDevBuild(): boolean {
  return Boolean(
    typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true
  );
}

let currentSignedInUid: string | null = auth.currentUser?.uid ?? null;

/**
 * Returns true ONLY in Vite dev builds (import.meta.env.DEV) or when the signed-in
 * Firebase user's UID is explicitly present in ADMIN_UIDS.
 */
export function isEventSchedulePreviewAllowed(uid: string | null = currentSignedInUid): boolean {
  if (isViteDevBuild()) return true;
  if (typeof uid === 'string' && uid.length > 0 && ADMIN_UIDS.has(uid)) {
    return true;
  }
  return false;
}

function loadCachedRemoteModes(): Record<SeasonalRemoteConfigKey, SeasonalEventMode> {
  const base: Record<SeasonalRemoteConfigKey, SeasonalEventMode> = {
    ...SEASONAL_REMOTE_CONFIG_DEFAULTS,
  };
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(RC_CACHE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    for (const key of Object.keys(base) as SeasonalRemoteConfigKey[]) {
      base[key] = sanitizeSeasonalMode(parsed[key]);
    }
  } catch {
    // Ignore corrupt localStorage entries and stay on safe 'auto' defaults
  }
  return base;
}

function saveCachedRemoteModes(modes: Record<SeasonalRemoteConfigKey, SeasonalEventMode>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RC_CACHE_STORAGE_KEY, JSON.stringify(modes));
  } catch {
    // Storage quota or private browsing — safe to ignore
  }
}

function loadLocalPreviewState(): LocalEventSchedulePreviewState {
  const empty: LocalEventSchedulePreviewState = { unlocked: false, overrides: {} };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(LOCAL_PREVIEW_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as {
      unlocked?: unknown;
      overrides?: Record<string, unknown>;
    };
    const overrides: Partial<Record<SeasonalEventId, SeasonalEventMode>> = {};
    if (parsed.overrides && typeof parsed.overrides === 'object') {
      for (const ev of SEASONAL_EVENTS) {
        const rawOverride =
          parsed.overrides[ev.id] ??
          (ev.id === 'midwinter' ? parsed.overrides['midwinter_solstice'] : undefined);
        const mode = sanitizeSeasonalMode(rawOverride);
        if (mode !== 'auto') {
          overrides[ev.id] = mode;
        }
      }
    }
    return {
      unlocked: Boolean(parsed.unlocked),
      overrides,
    };
  } catch {
    return empty;
  }
}

function saveLocalPreviewState(state: LocalEventSchedulePreviewState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PREVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Safe to ignore
  }
}

let remoteConfigInstance: RemoteConfig | null = null;
let initAttempted = false;
let inFlightFetch: Promise<void> | null = null;
let lastAttemptMs = 0;
let lifecycleListenersBound = false;

let currentSnapshot: SeasonalRemoteConfigSnapshot = {
  remoteModes: loadCachedRemoteModes(),
  preview: loadLocalPreviewState(),
  status: 'idle',
  lastFetchAt: null,
  lastError: null,
};

const listeners = new Set<() => void>();

function emitChange(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Never let a single subscriber break event updates
    }
  }
}

async function ensureRemoteConfigInstance(): Promise<RemoteConfig | null> {
  if (remoteConfigInstance) return remoteConfigInstance;
  if (initAttempted) return null;
  initAttempted = true;

  if (typeof window === 'undefined') return null;

  try {
    const supported = await isSupported();
    if (!supported) return null;

    const rc = getRemoteConfig(app);
    rc.defaultConfig = { ...SEASONAL_REMOTE_CONFIG_DEFAULTS };
    rc.settings = {
      minimumFetchIntervalMillis: isViteDevBuild()
        ? LOCAL_TEST_FETCH_INTERVAL_MS
        : PROD_FETCH_INTERVAL_MS,
      fetchTimeoutMillis: 8000,
    };
    remoteConfigInstance = rc;
    return rc;
  } catch {
    return null;
  }
}

function readModesFromRemoteConfig(
  rc: RemoteConfig
): Record<SeasonalRemoteConfigKey, SeasonalEventMode> {
  const next: Record<SeasonalRemoteConfigKey, SeasonalEventMode> = {
    ...SEASONAL_REMOTE_CONFIG_DEFAULTS,
  };
  for (const key of Object.keys(next) as SeasonalRemoteConfigKey[]) {
    try {
      const rawVal = getValue(rc, key).asString().trim().toLowerCase();
      next[key] = sanitizeSeasonalMode(rawVal);
    } catch {
      next[key] = 'auto';
    }
  }
  return next;
}

/**
 * Safely fetches & activates Firebase Remote Config values without ever throwing
 * or blocking offline play. Safe to invoke on startup, resume, or manual refresh.
 */
export async function refreshSeasonalRemoteConfig(options?: {
  force?: boolean;
}): Promise<SeasonalRemoteConfigSnapshot> {
  const now = Date.now();
  if (!options?.force && inFlightFetch) {
    await inFlightFetch;
    return currentSnapshot;
  }
  if (!options?.force && now - lastAttemptMs < RESUME_DEBOUNCE_MS) {
    return currentSnapshot;
  }
  lastAttemptMs = now;

  // Offline shortcut: stay 100% playable using defaults ('auto' calendar) or last synced Remote Config
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    currentSnapshot = {
      ...currentSnapshot,
      status: 'offline_fallback',
      lastError: null,
    };
    emitChange();
    return currentSnapshot;
  }

  const runFetch = async () => {
    currentSnapshot = {
      ...currentSnapshot,
      status: 'fetching',
      lastError: null,
    };
    emitChange();

    try {
      const rc = await ensureRemoteConfigInstance();
      if (!rc) {
        currentSnapshot = {
          ...currentSnapshot,
          remoteModes: { ...SEASONAL_REMOTE_CONFIG_DEFAULTS },
          status: 'offline_fallback',
          lastError: null,
        };
        emitChange();
        return;
      }

      if (options?.force && isEventSchedulePreviewAllowed(currentSignedInUid)) {
        rc.settings.minimumFetchIntervalMillis = 0;
      } else {
        rc.settings.minimumFetchIntervalMillis = isViteDevBuild()
          ? LOCAL_TEST_FETCH_INTERVAL_MS
          : PROD_FETCH_INTERVAL_MS;
      }

      await fetchAndActivate(rc);
      const nextModes = readModesFromRemoteConfig(rc);
      saveCachedRemoteModes(nextModes);

      currentSnapshot = {
        ...currentSnapshot,
        remoteModes: nextModes,
        status: 'synced',
        lastFetchAt: Date.now(),
        lastError: null,
      };
      emitChange();
    } catch (err) {
      // Offline, throttled, or network-blocked: default cleanly to 'auto' (device calendar)
      const message = err instanceof Error ? err.message : 'Offline fallback active';
      const fallbackModes =
        currentSnapshot.lastFetchAt !== null
          ? currentSnapshot.remoteModes
          : { ...SEASONAL_REMOTE_CONFIG_DEFAULTS };
      currentSnapshot = {
        ...currentSnapshot,
        remoteModes: fallbackModes,
        status: 'offline_fallback',
        lastError: message,
      };
      emitChange();
    } finally {
      inFlightFetch = null;
    }
  };

  inFlightFetch = runFetch();
  await inFlightFetch;
  return currentSnapshot;
}

/**
 * Binds startup, auth state, and resume/online listeners once so Remote Config
 * refreshes transparently and admin UID allowlist status stays reactive.
 */
export function startSeasonalRemoteConfigLifecycle(): void {
  void refreshSeasonalRemoteConfig();

  if (lifecycleListenersBound || typeof window === 'undefined') return;
  lifecycleListenersBound = true;

  try {
    onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      if (nextUid !== currentSignedInUid) {
        currentSignedInUid = nextUid;
        emitChange();
      }
    });
  } catch {
    // Ignore auth subscription issues in offline/restricted contexts
  }

  const handleResume = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    void refreshSeasonalRemoteConfig();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleResume);
  }
  window.addEventListener('focus', handleResume);
  window.addEventListener('online', handleResume);
}

export function setLocalPreviewUnlocked(unlocked: boolean): void {
  if (!isEventSchedulePreviewAllowed(currentSignedInUid)) return;
  const nextPreview: LocalEventSchedulePreviewState = {
    ...currentSnapshot.preview,
    unlocked,
  };
  saveLocalPreviewState(nextPreview);
  currentSnapshot = {
    ...currentSnapshot,
    preview: nextPreview,
  };
  emitChange();
}

export function setLocalEventPreviewOverride(
  eventId: SeasonalEventId,
  mode: SeasonalEventMode
): void {
  if (!isEventSchedulePreviewAllowed(currentSignedInUid)) return;
  const clean = sanitizeSeasonalMode(mode);
  const nextOverrides = { ...currentSnapshot.preview.overrides };
  if (clean === 'auto') {
    delete nextOverrides[eventId];
  } else {
    nextOverrides[eventId] = clean;
  }
  const nextPreview: LocalEventSchedulePreviewState = {
    ...currentSnapshot.preview,
    overrides: nextOverrides,
  };
  saveLocalPreviewState(nextPreview);
  currentSnapshot = {
    ...currentSnapshot,
    preview: nextPreview,
  };
  emitChange();
}

export function resetLocalEventPreviewOverrides(): void {
  if (!isEventSchedulePreviewAllowed(currentSignedInUid)) return;
  const nextPreview: LocalEventSchedulePreviewState = {
    ...currentSnapshot.preview,
    overrides: {},
  };
  saveLocalPreviewState(nextPreview);
  currentSnapshot = {
    ...currentSnapshot,
    preview: nextPreview,
  };
  emitChange();
}

export function getSeasonalEventsSnapshot(now: Date = new Date()): {
  snapshot: SeasonalRemoteConfigSnapshot;
  canUsePreview: boolean;
  resolvedEvents: ResolvedSeasonalEvent[];
  activeEvents: ResolvedSeasonalEvent[];
  primaryActiveEvent: ResolvedSeasonalEvent | null;
} {
  const canUsePreview = isEventSchedulePreviewAllowed(currentSignedInUid);
  // In production builds (!import.meta.env.DEV) for standard players, ignore any stale
  // localStorage event overrides so live players strictly follow Remote Config -> Device Calendar.
  const effectivePreviewUnlocked = canUsePreview && currentSnapshot.preview.unlocked;
  const effectiveLocalOverrides = canUsePreview ? currentSnapshot.preview.overrides : {};

  const resolvedEvents = SEASONAL_EVENTS.map((def) =>
    resolveSeasonalEventState(def, {
      previewUnlocked: effectivePreviewUnlocked,
      localOverrides: effectiveLocalOverrides,
      remoteConfigModes: currentSnapshot.remoteModes,
      now,
    })
  );
  const activeEvents = resolvedEvents.filter((ev) => ev.isActive);
  return {
    snapshot: currentSnapshot,
    canUsePreview,
    resolvedEvents,
    activeEvents,
    primaryActiveEvent: activeEvents[0] ?? null,
  };
}

export function subscribeSeasonalEvents(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * React hook providing live resolved Seasonal Events + Remote Config state.
 * Also ticks once per minute so midnight calendar transitions update automatically.
 */
export function useSeasonalEventsState() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    startSeasonalRemoteConfigLifecycle();
    const unsub = subscribeSeasonalEvents(() => setTick((n) => n + 1));
    const clockTimer = window.setInterval(() => setTick((n) => n + 1), 60_000);
    return () => {
      unsub();
      window.clearInterval(clockTimer);
    };
  }, []);

  // `tick` forces fresh resolution against currentSnapshot, auth UID & device clock
  void tick;
  return getSeasonalEventsSnapshot(new Date());
}
