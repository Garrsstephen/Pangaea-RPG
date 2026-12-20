import { useEffect, useState } from 'react';
import { onAuthStateChanged } from '@firebase/auth';
import { auth, firebaseConfig } from '../firebase';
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
const RC_META_STORAGE_KEY = 'pangaea_seasonal_rc_meta_v1';
const FID_STORAGE_KEY = 'pangaea_firebase_fid_v1';
const LOCAL_PREVIEW_STORAGE_KEY = 'pangaea_seasonal_preview_v1';

const LOCAL_TEST_FETCH_INTERVAL_MS = 60 * 1000; // 1 minute in local testing
const PROD_FETCH_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours in normal play
const RESUME_DEBOUNCE_MS = 30 * 1000;
const FETCH_TIMEOUT_MS = 8000;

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

interface CachedInstallation {
  fid: string;
  refreshToken: string;
  authToken: string;
  expiresAt: number;
}

interface RemoteConfigMeta {
  lastSuccessAt: number;
  etag?: string;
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

function loadRemoteConfigMeta(): RemoteConfigMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RC_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RemoteConfigMeta>;
    if (typeof parsed.lastSuccessAt !== 'number') return null;
    return {
      lastSuccessAt: parsed.lastSuccessAt,
      etag: typeof parsed.etag === 'string' ? parsed.etag : undefined,
    };
  } catch {
    return null;
  }
}

function saveRemoteConfigMeta(meta: RemoteConfigMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RC_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Safe to ignore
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

function generateValidFid(): string {
  const bytes = new Uint8Array(17);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  // Firebase FID format: 4-bit constant prefix 0b0111 followed by 128 random bits, base64url (22 chars)
  bytes[0] = 0b01110000 + (bytes[0] % 0b00010000);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 22);
}

function parseExpiresInMs(expiresIn: unknown): number {
  if (typeof expiresIn === 'string') {
    const match = expiresIn.match(/^(\d+(?:\.\d+)?)s$/);
    if (match) return Math.max(60_000, Number(match[1]) * 1000);
  }
  return 6 * 24 * 60 * 60 * 1000;
}

function loadCachedInstallation(): CachedInstallation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FID_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedInstallation>;
    if (
      typeof parsed.fid === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      typeof parsed.authToken === 'string' &&
      typeof parsed.expiresAt === 'number'
    ) {
      return parsed as CachedInstallation;
    }
  } catch {
    // Ignore
  }
  return null;
}

function saveCachedInstallation(inst: CachedInstallation): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FID_STORAGE_KEY, JSON.stringify(inst));
  } catch {
    // Ignore
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, {
      ...init,
      signal: controller?.signal,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function ensureInstallationAuth(): Promise<CachedInstallation | null> {
  const now = Date.now();
  const cached = loadCachedInstallation();
  if (cached && cached.expiresAt > now + 60_000) {
    return cached;
  }

  const baseUrl = `https://firebaseinstallations.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/installations`;

  // Refresh existing installation token if we have a refresh token
  if (cached?.fid && cached?.refreshToken) {
    try {
      const refreshRes = await fetchWithTimeout(
        `${baseUrl}/${encodeURIComponent(cached.fid)}/authTokens:generate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'x-goog-api-key': firebaseConfig.apiKey,
            Authorization: `FIS_v2 ${cached.refreshToken}`,
          },
          body: JSON.stringify({
            installation: { sdkVersion: 'w:0.6.13' },
          }),
        }
      );
      if (refreshRes.ok) {
        const data = (await refreshRes.json()) as { token?: string; expiresIn?: string };
        if (typeof data.token === 'string' && data.token.length > 0) {
          const updated: CachedInstallation = {
            ...cached,
            authToken: data.token,
            expiresAt: Date.now() + parseExpiresInMs(data.expiresIn),
          };
          saveCachedInstallation(updated);
          return updated;
        }
      }
    } catch {
      // Fall through to fresh registration
    }
  }

  // Register a new anonymous Firebase Installation
  const createRes = await fetchWithTimeout(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-goog-api-key': firebaseConfig.apiKey,
    },
    body: JSON.stringify({
      fid: generateValidFid(),
      appId: firebaseConfig.appId,
      authVersion: 'FIS_v2',
      sdkVersion: 'w:0.6.13',
    }),
  });

  if (!createRes.ok) {
    return null;
  }

  const created = (await createRes.json()) as {
    fid?: string;
    refreshToken?: string;
    authToken?: { token?: string; expiresIn?: string };
  };

  if (
    typeof created.fid !== 'string' ||
    typeof created.refreshToken !== 'string' ||
    typeof created.authToken?.token !== 'string'
  ) {
    return null;
  }

  const inst: CachedInstallation = {
    fid: created.fid,
    refreshToken: created.refreshToken,
    authToken: created.authToken.token,
    expiresAt: Date.now() + parseExpiresInMs(created.authToken.expiresIn),
  };
  saveCachedInstallation(inst);
  return inst;
}

function readModesFromEntries(
  entries: Record<string, unknown> | undefined
): Record<SeasonalRemoteConfigKey, SeasonalEventMode> {
  const next: Record<SeasonalRemoteConfigKey, SeasonalEventMode> = {
    ...SEASONAL_REMOTE_CONFIG_DEFAULTS,
  };
  if (!entries || typeof entries !== 'object') return next;
  for (const key of Object.keys(next) as SeasonalRemoteConfigKey[]) {
    const raw = entries[key];
    next[key] = typeof raw === 'string' ? sanitizeSeasonalMode(raw.trim().toLowerCase()) : 'auto';
  }
  return next;
}

let inFlightFetch: Promise<void> | null = null;
let lastAttemptMs = 0;
let lifecycleListenersBound = false;

let currentSnapshot: SeasonalRemoteConfigSnapshot = {
  remoteModes: loadCachedRemoteModes(),
  preview: loadLocalPreviewState(),
  status: 'idle',
  lastFetchAt: loadRemoteConfigMeta()?.lastSuccessAt ?? null,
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

/**
 * Safely fetches & activates Firebase Remote Config values via lightweight REST
 * without ever throwing or blocking offline play.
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

  const minFetchIntervalMs =
    options?.force && isEventSchedulePreviewAllowed(currentSignedInUid)
      ? 0
      : isViteDevBuild()
        ? LOCAL_TEST_FETCH_INTERVAL_MS
        : PROD_FETCH_INTERVAL_MS;

  const meta = loadRemoteConfigMeta();
  if (
    minFetchIntervalMs > 0 &&
    meta &&
    now - meta.lastSuccessAt < minFetchIntervalMs
  ) {
    currentSnapshot = {
      ...currentSnapshot,
      status: 'synced',
      lastFetchAt: meta.lastSuccessAt,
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
      if (typeof window === 'undefined' || typeof fetch !== 'function') {
        currentSnapshot = {
          ...currentSnapshot,
          remoteModes: { ...SEASONAL_REMOTE_CONFIG_DEFAULTS },
          status: 'offline_fallback',
          lastError: null,
        };
        emitChange();
        return;
      }

      const installation = await ensureInstallationAuth();
      if (!installation) {
        currentSnapshot = {
          ...currentSnapshot,
          status: 'offline_fallback',
          lastError: null,
        };
        emitChange();
        return;
      }

      const fetchUrl = `https://firebaseremoteconfig.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/namespaces/firebase:fetch?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Goog-Firebase-Installations-Auth': installation.authToken,
      };
      if (meta?.etag && !options?.force) {
        headers['If-None-Match'] = meta.etag;
      }

      const res = await fetchWithTimeout(fetchUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          appId: firebaseConfig.appId,
          appInstanceId: installation.fid,
          appInstanceIdToken: installation.authToken,
          languageCode:
            typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US',
          sdkVersion: '0.10.1',
        }),
      });

      const fetchedAt = Date.now();
      if (res.status === 304) {
        saveRemoteConfigMeta({ lastSuccessAt: fetchedAt, etag: meta?.etag });
        currentSnapshot = {
          ...currentSnapshot,
          status: 'synced',
          lastFetchAt: fetchedAt,
          lastError: null,
        };
        emitChange();
        return;
      }

      if (!res.ok) {
        throw new Error(`Remote Config HTTP ${res.status}`);
      }

      const payload = (await res.json()) as {
        state?: string;
        entries?: Record<string, unknown>;
      };

      const nextModes =
        payload.state === 'NO_CHANGE'
          ? currentSnapshot.remoteModes
          : readModesFromEntries(payload.entries);

      saveCachedRemoteModes(nextModes);
      saveRemoteConfigMeta({
        lastSuccessAt: fetchedAt,
        etag: res.headers.get('ETag') ?? meta?.etag,
      });

      currentSnapshot = {
        ...currentSnapshot,
        remoteModes: nextModes,
        status: 'synced',
        lastFetchAt: fetchedAt,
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
