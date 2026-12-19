// Isolated Firestore & local-first Leaderboard service for all 17 Realm Damage-Push Trials.
// Firestore path: realmLeaderboards/{realmId}/scores/{uid}
// Privacy guarantee: NEVER reads or writes Google Account displayName or email — strictly uses
// the player's validated in-game Character Name.

import {
  collection,
  doc,
  FirestoreRestError,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from './firestoreRest';
import { db } from './firebase';
import type { ArchetypeId } from './data/classData';
import type { ClassAscensionId } from './types/game';
import {
  IMMORTAL_ENCOUNTERS,
  OUTER_REALM_DEFS,
  type ImmortalId,
  type OuterRealmId,
} from './data/realmImmortalData';
import { validateCharacterName } from './utils/nameFilter';

export type LeaderboardRealmId = OuterRealmId | 'atlantis' | 'iceland';
export type LeaderboardPlatform = 'web' | 'android';

export const ALL_LEADERBOARD_REALM_IDS: LeaderboardRealmId[] = [
  'atlantis',
  ...OUTER_REALM_DEFS.map((r) => r.id),
  'iceland',
];

export interface LeaderboardEntry {
  uid: string;
  realmId: LeaderboardRealmId;
  characterName: string;
  classId: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  tier: number;
  maxDamage: number;
  turnsSurvived: number;
  platform: LeaderboardPlatform;
  updatedAtMs: number;
}

export interface LocalRealmPersonalBest {
  realmId: LeaderboardRealmId;
  characterName: string;
  classId: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  tier: number;
  maxDamage: number;
  turnsSurvived: number;
  platform: LeaderboardPlatform;
  updatedAtMs: number;
}

export interface SubmitRealmScoreInput {
  realmId: LeaderboardRealmId;
  uid: string | null;
  characterName: string;
  classId: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  tier: number;
  maxDamage: number;
  turnsSurvived: number;
}

export type LeaderboardErrorKind = 'offline' | 'auth' | 'permission' | 'network' | 'unknown';

export interface SubmitRealmScoreResult {
  submitted: boolean;
  queuedOffline: boolean;
  isNewPersonalBest: boolean;
  reason?: 'invalid_name' | 'invalid_payload' | 'below_best' | 'offline' | 'error';
  errorKind?: LeaderboardErrorKind;
  error?: string;
}

interface PendingLeaderboardSubmission {
  realmId: LeaderboardRealmId;
  characterName: string;
  classId: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  tier: number;
  maxDamage: number;
  turnsSurvived: number;
  platform: LeaderboardPlatform;
  recordedAtMs: number;
}

const LOCAL_PB_STORAGE_KEY = 'pangaea_realm_pbs_v1';
const PENDING_SUBMISSIONS_KEY = 'pangaea_pending_lb_scores_v1';

export function detectLeaderboardPlatform(): LeaderboardPlatform {
  try {
    const cap = (
      window as unknown as {
        Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
      }
    )?.Capacitor;
    if (cap?.isNativePlatform?.()) {
      return 'android';
    }
    const plat = cap?.getPlatform?.();
    if (plat === 'android') return 'android';
  } catch {
    // Default safely to web in browser environments
  }
  return 'web';
}

export function resolveRealmIdFromImmortal(immortalId: ImmortalId): LeaderboardRealmId {
  const def = IMMORTAL_ENCOUNTERS[immortalId];
  return (def?.realmKey ?? 'atlantis') as LeaderboardRealmId;
}

export function getAllLocalRealmPersonalBests(): Partial<
  Record<LeaderboardRealmId, LocalRealmPersonalBest>
> {
  try {
    const raw = localStorage.getItem(LOCAL_PB_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<LeaderboardRealmId, LocalRealmPersonalBest>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getLocalRealmPersonalBest(
  realmId: LeaderboardRealmId
): LocalRealmPersonalBest | null {
  return getAllLocalRealmPersonalBests()[realmId] ?? null;
}

function saveLocalRealmPersonalBest(record: LocalRealmPersonalBest): void {
  try {
    const all = getAllLocalRealmPersonalBests();
    all[record.realmId] = record;
    localStorage.setItem(LOCAL_PB_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore quota errors
  }
}

function readPendingQueue(): Partial<Record<LeaderboardRealmId, PendingLeaderboardSubmission>> {
  try {
    const raw = localStorage.getItem(PENDING_SUBMISSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<
      Record<LeaderboardRealmId, PendingLeaderboardSubmission>
    >;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePendingQueue(
  queue: Partial<Record<LeaderboardRealmId, PendingLeaderboardSubmission>>
): void {
  try {
    localStorage.setItem(PENDING_SUBMISSIONS_KEY, JSON.stringify(queue));
  } catch {
    // Ignore quota errors
  }
}

function queueOfflineSubmission(entry: PendingLeaderboardSubmission): void {
  const queue = readPendingQueue();
  const existing = queue[entry.realmId];
  if (!existing || entry.maxDamage > existing.maxDamage) {
    queue[entry.realmId] = entry;
    writePendingQueue(queue);
  }
}

export function getPendingLeaderboardQueueCount(): number {
  const queue = readPendingQueue();
  return Object.values(queue).filter((item) => Boolean(item && item.maxDamage > 0)).length;
}

export function getPendingLeaderboardForRealm(
  realmId: LeaderboardRealmId
): { maxDamage: number; turnsSurvived: number; recordedAtMs: number } | null {
  const item = readPendingQueue()[realmId];
  if (!item || item.maxDamage <= 0) return null;
  return {
    maxDamage: item.maxDamage,
    turnsSurvived: item.turnsSurvived,
    recordedAtMs: item.recordedAtMs,
  };
}

function classifyLeaderboardError(
  err: unknown,
  context: 'read' | 'write'
): { errorKind: LeaderboardErrorKind; message: string } {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      errorKind: 'offline',
      message:
        context === 'write'
          ? 'You are offline — score saved locally and queued to upload automatically once reconnected.'
          : 'You are currently offline. Showing local records until a network connection is restored.',
    };
  }
  if (err instanceof FirestoreRestError) {
    if (err.isOffline) {
      return {
        errorKind: 'offline',
        message:
          context === 'write'
            ? 'Device is offline — score saved locally and queued for automatic upload.'
            : 'Device is offline. Showing local records until your connection returns.',
      };
    }
    if (err.isAuthError) {
      return {
        errorKind: 'auth',
        message:
          context === 'write'
            ? 'Your Google sign-in session expired — score saved locally. Re-sign in under Options to upload.'
            : 'Cloud session expired. Refresh or re-sign in under Options to load live global rankings.',
      };
    }
    if (err.isPermissionDenied) {
      return {
        errorKind: 'permission',
        message:
          context === 'write'
            ? 'Cloud upload was blocked by server rules — score kept locally for retry.'
            : 'Cloud Leaderboard access was denied by server permissions. Showing local records.',
      };
    }
    if (err.isTimeout || err.code === 'NETWORK_ERROR' || err.status >= 500) {
      return {
        errorKind: 'network',
        message:
          context === 'write'
            ? 'Cloud Leaderboards timed out — score saved locally and queued to retry automatically.'
            : 'Cloud Leaderboards timed out or are temporarily unavailable. Tap Retry to try again.',
      };
    }
  }
  return {
    errorKind: 'unknown',
    message:
      context === 'write'
        ? 'Could not upload score right now — saved locally and queued to sync automatically.'
        : 'Unable to reach Cloud Leaderboards right now. Showing local records — tap Retry to reconnect.',
  };
}

function parseTimestampMs(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === 'object' && 'toMillis' in raw && typeof (raw as Timestamp).toMillis === 'function') {
    return (raw as Timestamp).toMillis();
  }
  return Date.now();
}

function normalizeLeaderboardDoc(
  realmId: LeaderboardRealmId,
  docId: string,
  data: Record<string, unknown>
): LeaderboardEntry | null {
  const maxDamage = typeof data.maxDamage === 'number' && Number.isFinite(data.maxDamage)
    ? Math.max(0, Math.floor(data.maxDamage))
    : 0;
  if (maxDamage <= 0) return null;

  const rawName = typeof data.characterName === 'string' ? data.characterName : 'Wanderer';
  const check = validateCharacterName(rawName);
  const safeName = check.valid ? check.normalized : 'Wanderer';

  return {
    uid: typeof data.uid === 'string' ? data.uid : docId,
    realmId,
    characterName: safeName,
    classId: (typeof data.classId === 'string' ? data.classId : 'warrior') as ArchetypeId,
    ascensionId:
      typeof data.ascensionId === 'string' ? (data.ascensionId as ClassAscensionId) : null,
    tier:
      typeof data.tier === 'number' && Number.isFinite(data.tier)
        ? Math.max(1, Math.floor(data.tier))
        : 10,
    maxDamage,
    turnsSurvived:
      typeof data.turnsSurvived === 'number' && Number.isFinite(data.turnsSurvived)
        ? Math.max(1, Math.floor(data.turnsSurvived))
        : 1,
    platform: data.platform === 'android' ? 'android' : 'web',
    updatedAtMs: parseTimestampMs(data.updatedAt),
  };
}

/**
 * Records a Realm Damage-Push Trial score locally first, and submits to Cloud Firestore
 * (`realmLeaderboards/{realmId}/scores/{uid}`) if signed in and beating the previous best.
 * Queues offline scores in localStorage for automatic flush on next online sign-in.
 */
export async function submitRealmDamageScore(
  input: SubmitRealmScoreInput
): Promise<SubmitRealmScoreResult> {
  if (
    !ALL_LEADERBOARD_REALM_IDS.includes(input.realmId) ||
    !Number.isFinite(input.maxDamage) ||
    !Number.isFinite(input.turnsSurvived) ||
    !Number.isFinite(input.tier)
  ) {
    return {
      submitted: false,
      queuedOffline: false,
      isNewPersonalBest: false,
      reason: 'invalid_payload',
      error: 'Invalid leaderboard score payload.',
    };
  }

  const cleanDamage = Math.max(0, Math.floor(input.maxDamage));
  const cleanTurns = Math.max(1, Math.floor(input.turnsSurvived));
  const cleanTier = Math.max(1, Math.min(10, Math.floor(input.tier)));
  const platform = detectLeaderboardPlatform();

  const existingLocal = getLocalRealmPersonalBest(input.realmId);
  const isNewLocalBest = cleanDamage > (existingLocal?.maxDamage ?? 0);

  const nameCheck = validateCharacterName(input.characterName);
  if (!nameCheck.valid) {
    return {
      submitted: false,
      queuedOffline: false,
      isNewPersonalBest: isNewLocalBest,
      reason: 'invalid_name',
      error: nameCheck.error,
    };
  }

  if (cleanDamage <= 0) {
    return {
      submitted: false,
      queuedOffline: false,
      isNewPersonalBest: false,
      reason: 'below_best',
    };
  }

  const nowMs = Date.now();
  if (isNewLocalBest) {
    saveLocalRealmPersonalBest({
      realmId: input.realmId,
      characterName: nameCheck.normalized,
      classId: input.classId,
      ascensionId: input.ascensionId ?? null,
      tier: cleanTier,
      maxDamage: cleanDamage,
      turnsSurvived: cleanTurns,
      platform,
      updatedAtMs: nowMs,
    });
  }

  const submissionPayload: PendingLeaderboardSubmission = {
    realmId: input.realmId,
    characterName: nameCheck.normalized,
    classId: input.classId,
    ascensionId: input.ascensionId ?? null,
    tier: cleanTier,
    maxDamage: cleanDamage,
    turnsSurvived: cleanTurns,
    platform,
    recordedAtMs: nowMs,
  };

  if (!input.uid) {
    if (isNewLocalBest) {
      queueOfflineSubmission(submissionPayload);
    }
    return {
      submitted: false,
      queuedOffline: isNewLocalBest,
      isNewPersonalBest: isNewLocalBest,
      reason: 'offline',
    };
  }

  try {
    const scoreRef = doc(db, 'realmLeaderboards', input.realmId, 'scores', input.uid);
    const existingSnap = await getDoc(scoreRef);
    const prevRemoteDamage = existingSnap.exists()
      ? Number(existingSnap.data()?.maxDamage ?? 0)
      : 0;

    if (cleanDamage <= prevRemoteDamage) {
      // Keep local PB in sync if remote was higher
      if (prevRemoteDamage > (existingLocal?.maxDamage ?? 0)) {
        const remoteNorm = normalizeLeaderboardDoc(
          input.realmId,
          input.uid,
          existingSnap.data() as Record<string, unknown>
        );
        if (remoteNorm) {
          saveLocalRealmPersonalBest({
            realmId: input.realmId,
            characterName: remoteNorm.characterName,
            classId: remoteNorm.classId,
            ascensionId: remoteNorm.ascensionId ?? null,
            tier: remoteNorm.tier,
            maxDamage: remoteNorm.maxDamage,
            turnsSurvived: remoteNorm.turnsSurvived,
            platform: remoteNorm.platform,
            updatedAtMs: remoteNorm.updatedAtMs,
          });
        }
      }
      return {
        submitted: false,
        queuedOffline: false,
        isNewPersonalBest: false,
        reason: 'below_best',
      };
    }

    await setDoc(scoreRef, {
      uid: input.uid,
      characterName: nameCheck.normalized,
      classId: input.classId,
      ascensionId: input.ascensionId ?? null,
      tier: cleanTier,
      maxDamage: cleanDamage,
      turnsSurvived: cleanTurns,
      platform,
      updatedAt: serverTimestamp(),
    });

    // Clear any pending queued item for this realm now that it's synced
    const queue = readPendingQueue();
    if (queue[input.realmId] && (queue[input.realmId]?.maxDamage ?? 0) <= cleanDamage) {
      delete queue[input.realmId];
      writePendingQueue(queue);
    }

    return {
      submitted: true,
      queuedOffline: false,
      isNewPersonalBest: true,
    };
  } catch (err) {
    console.warn('[Leaderboard] Cloud score submission failed, queued offline:', err);
    queueOfflineSubmission(submissionPayload);
    const classified = classifyLeaderboardError(err, 'write');
    return {
      submitted: false,
      queuedOffline: true,
      isNewPersonalBest: isNewLocalBest,
      reason: classified.errorKind === 'offline' ? 'offline' : 'error',
      errorKind: classified.errorKind,
      error: classified.message,
    };
  }
}

/**
 * Automatically flushes any offline queued Damage-Push records to Cloud Firestore once the player signs in.
 */
export async function flushPendingLeaderboardScores(
  uid: string,
  preferredCharacterName?: string
): Promise<number> {
  if (!uid) return 0;
  const queue = readPendingQueue();
  const entries = Object.values(queue).filter(
    (item): item is PendingLeaderboardSubmission => Boolean(item && item.maxDamage > 0)
  );
  if (entries.length === 0) return 0;

  let flushed = 0;
  const nextQueue: Partial<Record<LeaderboardRealmId, PendingLeaderboardSubmission>> = {
    ...queue,
  };

  for (const item of entries) {
    const candidateName =
      preferredCharacterName && validateCharacterName(preferredCharacterName).valid
        ? preferredCharacterName
        : item.characterName;
    const check = validateCharacterName(candidateName);
    if (!check.valid) continue;

    try {
      const scoreRef = doc(db, 'realmLeaderboards', item.realmId, 'scores', uid);
      const snap = await getDoc(scoreRef);
      const prevRemote = snap.exists() ? Number(snap.data()?.maxDamage ?? 0) : 0;

      if (item.maxDamage > prevRemote) {
        await setDoc(scoreRef, {
          uid,
          characterName: check.normalized,
          classId: item.classId,
          ascensionId: item.ascensionId ?? null,
          tier: item.tier,
          maxDamage: item.maxDamage,
          turnsSurvived: item.turnsSurvived,
          platform: item.platform,
          updatedAt: serverTimestamp(),
        });
        flushed++;
      }
      delete nextQueue[item.realmId];
    } catch {
      // Retain in queue for next online flush
    }
  }

  writePendingQueue(nextQueue);
  return flushed;
}

/**
 * Fetches the top challengers for a specific Realm ordered by highest Max Damage.
 */
export async function fetchRealmLeaderboard(
  realmId: LeaderboardRealmId,
  maxEntries = 25
): Promise<{ entries: LeaderboardEntry[]; error?: string; errorKind?: LeaderboardErrorKind }> {
  try {
    const scoresCol = collection(db, 'realmLeaderboards', realmId, 'scores');
    const q = query(scoresCol, orderBy('maxDamage', 'desc'), limit(maxEntries));
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const norm = normalizeLeaderboardDoc(
        realmId,
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      if (norm) entries.push(norm);
    });
    entries.sort((a, b) => b.maxDamage - a.maxDamage);
    return { entries };
  } catch (err) {
    console.warn(`[Leaderboard] Failed to fetch ${realmId} leaderboard:`, err);
    const classified = classifyLeaderboardError(err, 'read');
    return {
      entries: [],
      error: classified.message,
      errorKind: classified.errorKind,
    };
  }
}

/**
 * Fetches the current signed-in player's leaderboard record for a specific Realm.
 */
export async function fetchPlayerRealmScore(
  realmId: LeaderboardRealmId,
  uid: string | null
): Promise<LeaderboardEntry | null> {
  if (!uid) return null;
  try {
    const scoreRef = doc(db, 'realmLeaderboards', realmId, 'scores', uid);
    const snap = await getDoc(scoreRef);
    if (!snap.exists()) return null;
    return normalizeLeaderboardDoc(realmId, uid, snap.data() as Record<string, unknown>);
  } catch {
    return null;
  }
}

/**
 * Updates the player's public `characterName` across all local records, queued submissions,
 * and existing Firestore leaderboard documents when renamed from Settings.
 */
export async function renamePlayerOnLeaderboards(
  uid: string | null,
  newRawName: string
): Promise<{ valid: boolean; updatedCount: number; error?: string }> {
  const check = validateCharacterName(newRawName);
  if (!check.valid) {
    return { valid: false, updatedCount: 0, error: check.error };
  }

  // Update local personal bests
  const localPbs = getAllLocalRealmPersonalBests();
  let changedLocal = false;
  for (const key of Object.keys(localPbs) as LeaderboardRealmId[]) {
    const pb = localPbs[key];
    if (pb && pb.characterName !== check.normalized) {
      localPbs[key] = { ...pb, characterName: check.normalized };
      changedLocal = true;
    }
  }
  if (changedLocal) {
    try {
      localStorage.setItem(LOCAL_PB_STORAGE_KEY, JSON.stringify(localPbs));
    } catch {
      // Ignore
    }
  }

  // Update offline queue
  const queue = readPendingQueue();
  let changedQueue = false;
  for (const key of Object.keys(queue) as LeaderboardRealmId[]) {
    const q = queue[key];
    if (q && q.characterName !== check.normalized) {
      queue[key] = { ...q, characterName: check.normalized };
      changedQueue = true;
    }
  }
  if (changedQueue) {
    writePendingQueue(queue);
  }

  if (!uid) {
    return { valid: true, updatedCount: 0 };
  }

  let updatedCount = 0;
  await Promise.all(
    ALL_LEADERBOARD_REALM_IDS.map(async (realmId) => {
      try {
        const scoreRef = doc(db, 'realmLeaderboards', realmId, 'scores', uid);
        const snap = await getDoc(scoreRef);
        if (snap.exists()) {
          await updateDoc(scoreRef, {
            characterName: check.normalized,
            updatedAt: serverTimestamp(),
          });
          updatedCount++;
        }
      } catch {
        // Ignore individual realm update errors when offline
      }
    })
  );

  return { valid: true, updatedCount };
}
