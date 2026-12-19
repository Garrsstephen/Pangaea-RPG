// Lightweight zero-dependency Cloud Firestore v1 REST client for Pangaea RPG.
// Uses the live Firebase Auth ID token so Firestore Security Rules (request.auth.uid)
// are enforced identically to the full SDK without bundling the 64 MB @firebase/firestore package.

export interface FirestoreRestTimestamp {
  seconds: number;
  nanoseconds: number;
  toMillis: () => number;
  toDate: () => Date;
}

export type Timestamp = FirestoreRestTimestamp;

export interface FirestoreRestDb {
  readonly projectId: string;
  readonly apiKey: string;
  readonly databaseId: string;
  readonly getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

export class FirestoreRestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly isOffline: boolean;
  readonly isAuthError: boolean;
  readonly isPermissionDenied: boolean;
  readonly isIndexError: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    opts: {
      status?: number;
      code?: string;
      isOffline?: boolean;
      isAuthError?: boolean;
      isPermissionDenied?: boolean;
      isIndexError?: boolean;
      isTimeout?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'FirestoreRestError';
    this.status = opts.status ?? 0;
    this.code = opts.code ?? 'UNKNOWN';
    this.isOffline = Boolean(opts.isOffline);
    this.isAuthError = Boolean(opts.isAuthError);
    this.isPermissionDenied = Boolean(opts.isPermissionDenied);
    this.isIndexError = Boolean(opts.isIndexError);
    this.isTimeout = Boolean(opts.isTimeout);
  }
}

export interface DocumentReference {
  readonly db: FirestoreRestDb;
  readonly path: string;
  readonly id: string;
}

export interface CollectionReference {
  readonly db: FirestoreRestDb;
  readonly path: string;
  readonly id: string;
}

export interface DocumentSnapshot<T = Record<string, unknown>> {
  readonly id: string;
  exists: () => boolean;
  data: () => T | undefined;
}

export interface QuerySnapshot<T = Record<string, unknown>> {
  readonly docs: Array<DocumentSnapshot<T>>;
  readonly empty: boolean;
  readonly size: number;
  forEach: (callback: (docSnap: DocumentSnapshot<T>) => void) => void;
}

export type OrderByDirection = 'asc' | 'desc';

export type QueryConstraint =
  | { readonly kind: 'orderBy'; readonly field: string; readonly direction: OrderByDirection }
  | { readonly kind: 'limit'; readonly count: number };

export interface QuerySpec {
  readonly col: CollectionReference;
  readonly orderBys: Array<{ field: string; direction: OrderByDirection }>;
  readonly limitCount?: number;
}

interface ServerTimestampSentinel {
  readonly __firestoreServerTimestamp: true;
}

const SERVER_TIMESTAMP_SENTINEL: ServerTimestampSentinel = {
  __firestoreServerTimestamp: true,
};

const REQUEST_TIMEOUT_MS = 10_000;

function isServerTimestampSentinel(v: unknown): v is ServerTimestampSentinel {
  return Boolean(
    v && typeof v === 'object' && (v as ServerTimestampSentinel).__firestoreServerTimestamp === true
  );
}

export function createFirestoreRestClient(config: {
  projectId: string;
  apiKey: string;
  databaseId?: string;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}): FirestoreRestDb {
  return {
    projectId: config.projectId,
    apiKey: config.apiKey,
    databaseId: config.databaseId || '(default)',
    getIdToken: config.getIdToken,
  };
}

export function serverTimestamp(): unknown {
  return SERVER_TIMESTAMP_SENTINEL;
}

export function doc(db: FirestoreRestDb, ...pathSegments: string[]): DocumentReference {
  const clean = pathSegments
    .flatMap((s) => s.split('/'))
    .map((s) => s.trim())
    .filter(Boolean);
  const path = clean.join('/');
  return {
    db,
    path,
    id: clean[clean.length - 1] ?? '',
  };
}

export function collection(db: FirestoreRestDb, ...pathSegments: string[]): CollectionReference {
  const clean = pathSegments
    .flatMap((s) => s.split('/'))
    .map((s) => s.trim())
    .filter(Boolean);
  const path = clean.join('/');
  return {
    db,
    path,
    id: clean[clean.length - 1] ?? '',
  };
}

export function orderBy(field: string, direction: OrderByDirection = 'asc'): QueryConstraint {
  return { kind: 'orderBy', field, direction };
}

export function limit(count: number): QueryConstraint {
  return { kind: 'limit', count };
}

export function query(col: CollectionReference, ...constraints: QueryConstraint[]): QuerySpec {
  const orderBys: Array<{ field: string; direction: OrderByDirection }> = [];
  let limitCount: number | undefined;
  for (const c of constraints) {
    if (c.kind === 'orderBy') {
      orderBys.push({ field: c.field, direction: c.direction });
    } else if (c.kind === 'limit') {
      limitCount = c.count;
    }
  }
  return { col, orderBys, limitCount };
}

type FirestoreRestValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

function encodeValue(value: unknown): FirestoreRestValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { nullValue: null };
    if (Number.isInteger(value) && Number.isSafeInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (Array.isArray(value)) {
    const values: FirestoreRestValue[] = [];
    for (const item of value) {
      if (item !== undefined && !isServerTimestampSentinel(item)) {
        values.push(encodeValue(item));
      }
    }
    return { arrayValue: { values } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreRestValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || isServerTimestampSentinel(v)) continue;
      fields[k] = encodeValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function decodeValue(fv: FirestoreRestValue | undefined): unknown {
  if (!fv || typeof fv !== 'object') return undefined;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return fv.booleanValue;
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return fv.stringValue;
  if ('timestampValue' in fv) {
    const ms = Date.parse(fv.timestampValue);
    const safeMs = Number.isFinite(ms) ? ms : 0;
    const ts: FirestoreRestTimestamp = {
      seconds: Math.floor(safeMs / 1000),
      nanoseconds: (safeMs % 1000) * 1_000_000,
      toMillis: () => safeMs,
      toDate: () => new Date(safeMs),
    };
    return ts;
  }
  if ('arrayValue' in fv) {
    return (fv.arrayValue.values ?? []).map((item) => decodeValue(item));
  }
  if ('mapValue' in fv) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fv.mapValue.fields ?? {})) {
      out[k] = decodeValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeDocumentFields(
  fields?: Record<string, FirestoreRestValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeValue(v);
  }
  return out;
}

function escapeFieldPathSegment(seg: string): string {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(seg) ? seg : `\`${seg.replace(/`/g, '\\`')}\``;
}

function collectWritePayload(
  data: Record<string, unknown>,
  prefix = ''
): {
  fields: Record<string, FirestoreRestValue>;
  topLevelMaskPaths: string[];
  serverTimestampPaths: string[];
} {
  const fields: Record<string, FirestoreRestValue> = {};
  const topLevelMaskPaths: string[] = [];
  const serverTimestampPaths: string[] = [];

  for (const [key, val] of Object.entries(data)) {
    if (val === undefined) continue;
    const escapedKey = escapeFieldPathSegment(key);
    const fullPath = prefix ? `${prefix}.${escapedKey}` : escapedKey;

    if (isServerTimestampSentinel(val)) {
      serverTimestampPaths.push(fullPath);
      continue;
    }

    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      const nested = collectWritePayload(val as Record<string, unknown>, fullPath);
      serverTimestampPaths.push(...nested.serverTimestampPaths);
      if (Object.keys(nested.fields).length > 0 || nested.serverTimestampPaths.length === 0) {
        fields[key] = { mapValue: { fields: nested.fields } };
        if (!prefix) topLevelMaskPaths.push(escapedKey);
      }
      continue;
    }

    fields[key] = encodeValue(val);
    if (!prefix) topLevelMaskPaths.push(escapedKey);
  }

  return { fields, topLevelMaskPaths, serverTimestampPaths };
}

function docResourceName(db: FirestoreRestDb, docPath: string): string {
  return `projects/${db.projectId}/databases/${db.databaseId}/documents/${docPath}`;
}

function documentsBaseUrl(db: FirestoreRestDb): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    db.projectId
  )}/databases/${encodeURIComponent(db.databaseId)}/documents`;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function buildHeaders(
  db: FirestoreRestDb,
  opts: { forceRefresh?: boolean; skipAuth?: boolean } = {}
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (opts.skipAuth) return headers;
  try {
    const token = await db.getIdToken(Boolean(opts.forceRefresh));
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Continue unauthenticated if token fetch fails (public read paths).
  }
  return headers;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  if (isBrowserOffline()) {
    throw new FirestoreRestError('Device is offline.', {
      status: 0,
      code: 'OFFLINE',
      isOffline: true,
    });
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    return await fetch(url, {
      ...init,
      signal: controller?.signal,
    });
  } catch (err: unknown) {
    if (isBrowserOffline()) {
      throw new FirestoreRestError('Device went offline during request.', {
        status: 0,
        code: 'OFFLINE',
        isOffline: true,
      });
    }
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new FirestoreRestError(
      isAbort
        ? 'Cloud Firestore request timed out.'
        : err instanceof Error
          ? err.message
          : 'Network error communicating with Cloud Firestore.',
      {
        status: 0,
        code: isAbort ? 'DEADLINE_EXCEEDED' : 'NETWORK_ERROR',
        isTimeout: isAbort,
      }
    );
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

async function parseErrorResponse(res: Response, opLabel: string): Promise<FirestoreRestError> {
  const rawBody = await res.text().catch(() => '');
  let apiStatus = '';
  let apiMessage = '';
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { status?: string; message?: string };
    } | Array<{ error?: { status?: string; message?: string } }>;
    const errObj = Array.isArray(parsed) ? parsed[0]?.error : parsed?.error;
    apiStatus = String(errObj?.status ?? '');
    apiMessage = String(errObj?.message ?? '');
  } catch {
    // Non-JSON response
  }

  const code = apiStatus || `HTTP_${res.status}`;
  const isAuthError = res.status === 401 || apiStatus === 'UNAUTHENTICATED';
  const isPermissionDenied = res.status === 403 || apiStatus === 'PERMISSION_DENIED';
  const isIndexError =
    (res.status === 400 || apiStatus === 'FAILED_PRECONDITION') &&
    /index|FAILED_PRECONDITION/i.test(`${apiStatus} ${apiMessage} ${rawBody}`);
  const detail = apiMessage || rawBody.slice(0, 200) || res.statusText;

  return new FirestoreRestError(`Firestore ${opLabel} failed (${res.status} ${code}): ${detail}`, {
    status: res.status,
    code,
    isAuthError,
    isPermissionDenied,
    isIndexError,
  });
}

async function executeAuthorizedFetch(
  db: FirestoreRestDb,
  url: string,
  init: Omit<RequestInit, 'headers'>,
  allowUnauthFallback: boolean
): Promise<Response> {
  const headers = await buildHeaders(db);
  let res = await fetchWithTimeout(url, { ...init, headers });

  // Recover seamlessly from expired Firebase Auth ID tokens on HTTP 401
  if (res.status === 401 && headers.Authorization) {
    const refreshedHeaders = await buildHeaders(db, { forceRefresh: true });
    if (refreshedHeaders.Authorization) {
      res = await fetchWithTimeout(url, { ...init, headers: refreshedHeaders });
    }
    if (res.status === 401 && allowUnauthFallback) {
      const publicHeaders = await buildHeaders(db, { skipAuth: true });
      res = await fetchWithTimeout(url, { ...init, headers: publicHeaders });
    }
  }

  return res;
}

function encodeDocPathSegments(docPath: string): string {
  return docPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export async function getDoc(ref: DocumentReference): Promise<DocumentSnapshot> {
  const url = `${documentsBaseUrl(ref.db)}/${encodeDocPathSegments(ref.path)}?key=${encodeURIComponent(
    ref.db.apiKey
  )}`;
  const res = await executeAuthorizedFetch(ref.db, url, { method: 'GET' }, true);
  if (res.status === 404) {
    return {
      id: ref.id,
      exists: () => false,
      data: () => undefined,
    };
  }
  if (!res.ok) {
    throw await parseErrorResponse(res, 'getDoc');
  }
  const json = (await res.json()) as { fields?: Record<string, FirestoreRestValue> };
  const decoded = decodeDocumentFields(json.fields);
  return {
    id: ref.id,
    exists: () => true,
    data: () => decoded,
  };
}

async function commitWrite(
  ref: DocumentReference,
  data: Record<string, unknown>,
  options: { merge?: boolean; requireExists?: boolean }
): Promise<void> {
  const { fields, topLevelMaskPaths, serverTimestampPaths } = collectWritePayload(data);
  const name = docResourceName(ref.db, ref.path);
  const write: Record<string, unknown> = {
    update: { name, fields },
  };
  if (options.merge || options.requireExists) {
    write.updateMask = { fieldPaths: topLevelMaskPaths };
  }
  if (options.requireExists) {
    write.currentDocument = { exists: true };
  }
  if (serverTimestampPaths.length > 0) {
    write.updateTransforms = serverTimestampPaths.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME',
    }));
  }

  const url = `${documentsBaseUrl(ref.db)}:commit?key=${encodeURIComponent(ref.db.apiKey)}`;
  const res = await executeAuthorizedFetch(
    ref.db,
    url,
    {
      method: 'POST',
      body: JSON.stringify({ writes: [write] }),
    },
    false
  );
  if (!res.ok) {
    throw await parseErrorResponse(res, 'write');
  }
}

export async function setDoc(
  ref: DocumentReference,
  data: Record<string, unknown>,
  options?: { merge?: boolean }
): Promise<void> {
  await commitWrite(ref, data, { merge: Boolean(options?.merge) });
}

export async function updateDoc(
  ref: DocumentReference,
  data: Record<string, unknown>
): Promise<void> {
  await commitWrite(ref, data, { merge: true, requireExists: true });
}

function decodeRunQueryRows(
  rows: Array<{ document?: { name?: string; fields?: Record<string, FirestoreRestValue> } }>
): Array<DocumentSnapshot> {
  const docs: Array<DocumentSnapshot> = [];
  for (const row of rows) {
    if (!row.document?.name) continue;
    const parts = row.document.name.split('/');
    const id = parts[parts.length - 1] ?? '';
    const decoded = decodeDocumentFields(row.document.fields);
    docs.push({
      id,
      exists: () => true,
      data: () => decoded,
    });
  }
  return docs;
}

function applyClientSortAndLimit(
  docs: Array<DocumentSnapshot>,
  orderBys: Array<{ field: string; direction: OrderByDirection }>,
  limitCount?: number
): Array<DocumentSnapshot> {
  const sorted = [...docs];
  if (orderBys.length > 0) {
    sorted.sort((a, b) => {
      const ad = a.data() ?? {};
      const bd = b.data() ?? {};
      for (const ord of orderBys) {
        const av = ad[ord.field];
        const bv = bd[ord.field];
        const aNum = typeof av === 'number' ? av : Number(av ?? 0);
        const bNum = typeof bv === 'number' ? bv : Number(bv ?? 0);
        if (aNum !== bNum) {
          return ord.direction === 'desc' ? bNum - aNum : aNum - bNum;
        }
      }
      return 0;
    });
  }
  return typeof limitCount === 'number' && limitCount > 0 ? sorted.slice(0, limitCount) : sorted;
}

export async function getDocs(q: QuerySpec): Promise<QuerySnapshot> {
  const segments = q.col.path.split('/').filter(Boolean);
  const collectionId = segments[segments.length - 1] ?? '';
  const parentPath = segments.slice(0, -1).join('/');
  const parentUrl = parentPath
    ? `${documentsBaseUrl(q.col.db)}/${encodeDocPathSegments(parentPath)}:runQuery`
    : `${documentsBaseUrl(q.col.db)}:runQuery`;

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId }],
  };
  if (q.orderBys.length > 0) {
    structuredQuery.orderBy = q.orderBys.map((o) => ({
      field: { fieldPath: o.field },
      direction: o.direction === 'desc' ? 'DESCENDING' : 'ASCENDING',
    }));
  }
  if (typeof q.limitCount === 'number' && q.limitCount > 0) {
    structuredQuery.limit = q.limitCount;
  }

  const queryUrl = `${parentUrl}?key=${encodeURIComponent(q.col.db.apiKey)}`;
  const res = await executeAuthorizedFetch(
    q.col.db,
    queryUrl,
    {
      method: 'POST',
      body: JSON.stringify({ structuredQuery }),
    },
    true
  );

  if (!res.ok) {
    const parsedErr = await parseErrorResponse(res, 'getDocs');
    // Graceful fallback: if Firestore lacks a configured index for orderBy, fetch unordered & sort client-side
    if (parsedErr.isIndexError && q.orderBys.length > 0) {
      const fallbackRes = await executeAuthorizedFetch(
        q.col.db,
        queryUrl,
        {
          method: 'POST',
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId }],
              limit: Math.max(100, (q.limitCount ?? 50) * 3),
            },
          }),
        },
        true
      );
      if (fallbackRes.ok) {
        const rows = (await fallbackRes.json()) as Array<{
          document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
        }>;
        const docs = applyClientSortAndLimit(
          decodeRunQueryRows(rows),
          q.orderBys,
          q.limitCount
        );
        return {
          docs,
          empty: docs.length === 0,
          size: docs.length,
          forEach: (cb) => {
            docs.forEach(cb);
          },
        };
      }
    }
    throw parsedErr;
  }

  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
  }>;
  const docs = decodeRunQueryRows(rows);
  return {
    docs,
    empty: docs.length === 0,
    size: docs.length,
    forEach: (cb) => {
      docs.forEach(cb);
    },
  };
}
