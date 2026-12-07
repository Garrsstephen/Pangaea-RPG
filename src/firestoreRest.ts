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
  readonly getIdToken: () => Promise<string | null>;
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

function isServerTimestampSentinel(v: unknown): v is ServerTimestampSentinel {
  return Boolean(
    v && typeof v === 'object' && (v as ServerTimestampSentinel).__firestoreServerTimestamp === true
  );
}

export function createFirestoreRestClient(config: {
  projectId: string;
  apiKey: string;
  databaseId?: string;
  getIdToken: () => Promise<string | null>;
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

async function buildHeaders(db: FirestoreRestDb): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const token = await db.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Continue unauthenticated if token fetch fails (public read paths).
  }
  return headers;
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
  const headers = await buildHeaders(ref.db);
  const res = await fetch(url, { method: 'GET', headers });
  if (res.status === 404) {
    return {
      id: ref.id,
      exists: () => false,
      data: () => undefined,
    };
  }
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Firestore getDoc failed (${res.status}): ${errBody.slice(0, 200)}`);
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
  const headers = await buildHeaders(ref.db);
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ writes: [write] }),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Firestore write failed (${res.status}): ${errBody.slice(0, 200)}`);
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

  const headers = await buildHeaders(q.col.db);
  const res = await fetch(`${parentUrl}?key=${encodeURIComponent(q.col.db.apiKey)}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Firestore getDocs failed (${res.status}): ${errBody.slice(0, 200)}`);
  }

  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
  }>;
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
  return {
    docs,
    empty: docs.length === 0,
    size: docs.length,
    forEach: (cb) => {
      docs.forEach(cb);
    },
  };
}
