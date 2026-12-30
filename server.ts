import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliFlagValue(flag: string): string | undefined {
  const eqPrefix = `${flag}=`;
  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === flag && i + 1 < process.argv.length) {
      return process.argv[i + 1];
    }
    if (arg.startsWith(eqPrefix)) {
      return arg.slice(eqPrefix.length);
    }
  }
  return undefined;
}

const DIST_DIR = path.resolve(__dirname, 'dist');
const HAS_BUILT_DIST = fs.existsSync(path.join(DIST_DIR, 'index.html'));
const IS_TSX_RUNTIME = process.execArgv.some((arg) => arg.includes('tsx'));
const IS_DEV_COMMAND =
  process.env.npm_lifecycle_event === 'dev' ||
  IS_TSX_RUNTIME;
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' ||
  (HAS_BUILT_DIST && (process.env.npm_lifecycle_event === 'start' || !IS_DEV_COMMAND));

const CLI_PORT = Number(getCliFlagValue('--port'));
const ENV_PORT = Number(process.env.PORT);
const HAS_NGINX_PROXY = Boolean(process.env.NGINX_PORT) || Boolean(process.env.DEFAULT_APP_PORT);
const NGINX_PORT = Number(process.env.NGINX_PORT) || 8080;
const DEFAULT_PORT = Number(process.env.DEFAULT_APP_PORT) || 3000;
const PORT =
  Number.isFinite(CLI_PORT) && CLI_PORT > 0
    ? CLI_PORT
    : HAS_NGINX_PROXY && (!Number.isFinite(ENV_PORT) || ENV_PORT <= 0 || ENV_PORT === NGINX_PORT)
      ? DEFAULT_PORT
      : Number.isFinite(ENV_PORT) && ENV_PORT > 0
        ? ENV_PORT
        : DEFAULT_PORT;
const HOST = getCliFlagValue('--host') || '0.0.0.0';

// Runtime-only HMAC signing key for short-lived Bearer tokens.
const SESSION_SECRET =
  process.env.DEV_SESSION_SECRET && process.env.DEV_SESSION_SECRET.trim().length >= 16
    ? process.env.DEV_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_AUTH_FAILURES = 8;

interface ClaimedCredentialRecord {
  username: string;
  saltHex: string;
  hashHex: string;
  claimedAt: number;
}

interface DevTokenPayload {
  sub: string;
  role: 'developer';
  iat: number;
  exp: number;
  jti: string;
}

interface RateLimitEntry {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

let claimedCredential: ClaimedCredentialRecord | null = null;
const revokedJtis = new Set<string>();
const rateLimits = new Map<string, RateLimitEntry>();

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function getEnvCredentials(): { username: string; password: string } | null {
  const user = process.env.DEV_MODE_USER?.trim() ?? '';
  const pass = process.env.DEV_MODE_PASSWORD ?? '';
  if (user.length > 0 && pass.length > 0) {
    return { username: user, password: pass };
  }
  return null;
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvCredentials()) return 'env';
  if (claimedCredential) return 'claimed';
  return 'unclaimed';
}

function getClientKey(req: Request, usernameHint = ''): string {
  const rawIp = req.ip || req.socket.remoteAddress || 'local';
  const normalizedUser = usernameHint.trim().toLowerCase().slice(0, 64);
  return `${String(rawIp).slice(0, 128)}:${normalizedUser}`;
}

function checkRateLimit(clientKey: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
  const entry = rateLimits.get(clientKey);
  if (!entry) return { allowed: true, retryAfterSec: 0 };

  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
    };
  }

  if (now - entry.windowStart > RATE_WINDOW_MS) {
    rateLimits.delete(clientKey);
    return { allowed: true, retryAfterSec: 0 };
  }

  return { allowed: true, retryAfterSec: 0 };
}

function recordAuthFailure(clientKey: string, now = Date.now()): void {
  const existing = rateLimits.get(clientKey);
  if (!existing || now - existing.windowStart > RATE_WINDOW_MS) {
    rateLimits.set(clientKey, { failures: 1, windowStart: now, lockedUntil: 0 });
    return;
  }
  const nextFailures = existing.failures + 1;
  rateLimits.set(clientKey, {
    failures: nextFailures,
    windowStart: existing.windowStart,
    lockedUntil: nextFailures >= MAX_AUTH_FAILURES ? now + RATE_WINDOW_MS : 0,
  });
}

function clearRateLimit(clientKey: string): void {
  rateLimits.delete(clientKey);
}

function issueDevToken(username: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: DevTokenPayload = {
    sub: username,
    role: 'developer',
    iat: now,
    exp: now + TOKEN_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: payload.exp,
  };
}

function verifyDevToken(token: string | undefined | null): DevTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const providedBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<DevTokenPayload>;
    if (
      typeof decoded.sub !== 'string' ||
      decoded.role !== 'developer' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.jti !== 'string'
    ) {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    if (revokedJtis.has(decoded.jti)) return null;
    return decoded as DevTokenPayload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.header('authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const raw = authHeader.slice(7).trim();
  return raw.length > 0 ? raw : null;
}

function verifyCredentials(username: string, password: string): boolean {
  const normalizedUser = username.trim().toLowerCase();
  const envCreds = getEnvCredentials();
  if (envCreds) {
    const userOk = safeEqualText(normalizedUser, envCreds.username.toLowerCase());
    const passOk = safeEqualText(password, envCreds.password);
    return userOk && passOk;
  }

  if (!claimedCredential) {
    return false;
  }

  const userOk = safeEqualText(normalizedUser, claimedCredential.username.toLowerCase());
  const derivedHex = crypto.scryptSync(password, claimedCredential.saltHex, 64).toString('hex');
  const hashBuf = Buffer.from(claimedCredential.hashHex, 'hex');
  const derivedBuf = Buffer.from(derivedHex, 'hex');
  if (hashBuf.length !== derivedBuf.length) return false;
  const passOk = crypto.timingSafeEqual(derivedBuf, hashBuf);
  return userOk && passOk;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get(['/health', '/healthz', '/api/health'], (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, mode: IS_PRODUCTION ? 'production' : 'development' });
  });

  app.use('/api/dev', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/dev', express.json({ limit: '16kb' }));

  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    next();
  });

  app.get('/api/dev/status', (req: Request, res: Response) => {
    const mode = getAuthMode();
    const token = extractBearerToken(req);
    const verified = verifyDevToken(token);
    res.json({
      mode,
      authenticated: Boolean(verified),
      username: verified?.sub ?? null,
      expiresAt: verified?.exp ?? null,
    });
  });

  app.post('/api/dev/claim', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const clientKey = getClientKey(req, username || 'claim');
    const rl = checkRateLimit(clientKey);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Too many attempts. Try again in ${rl.retryAfterSec}s.`,
        retryAfterSec: rl.retryAfterSec,
      });
      return;
    }

    if (getAuthMode() !== 'unclaimed') {
      res.status(409).json({
        error: 'Developer credentials are already configured. Sign in instead.',
      });
      return;
    }

    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
      recordAuthFailure(clientKey);
      res.status(400).json({
        error: 'Username must be 3-32 characters (letters, numbers, _, ., -).',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      recordAuthFailure(clientKey);
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(password, saltHex, 64).toString('hex');
    claimedCredential = {
      username,
      saltHex,
      hashHex,
      claimedAt: Date.now(),
    };

    clearRateLimit(clientKey);
    const issued = issueDevToken(username);
    res.status(201).json({
      ok: true,
      mode: 'claimed',
      username,
      token: issued.token,
      expiresAt: issued.expiresAt,
    });
  });

  app.post('/api/dev/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const clientKey = getClientKey(req, username);
    const rl = checkRateLimit(clientKey);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Too many failed login attempts. Wait ${rl.retryAfterSec}s before retrying.`,
        retryAfterSec: rl.retryAfterSec,
      });
      return;
    }

    const mode = getAuthMode();
    if (mode === 'unclaimed') {
      res.status(409).json({
        error: 'Developer credentials have not been set yet. Complete first-run setup first.',
      });
      return;
    }

    if (
      username.length === 0 ||
      username.length > 64 ||
      password.length === 0 ||
      password.length > 128
    ) {
      recordAuthFailure(clientKey);
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    if (!verifyCredentials(username, password)) {
      recordAuthFailure(clientKey);
      res.status(401).json({ error: 'Invalid developer username or password.' });
      return;
    }

    clearRateLimit(clientKey);
    const issued = issueDevToken(username);
    res.json({
      ok: true,
      mode,
      username,
      token: issued.token,
      expiresAt: issued.expiresAt,
    });
  });

  app.get('/api/dev/verify', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const verified = verifyDevToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Developer session expired or unauthorized.' });
      return;
    }
    res.json({
      ok: true,
      authenticated: true,
      mode: getAuthMode(),
      username: verified.sub,
      expiresAt: verified.exp,
    });
  });

  app.post('/api/dev/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const verified = verifyDevToken(token);
    if (verified) {
      revokedJtis.add(verified.jti);
    }
    res.json({ ok: true });
  });

  // ============================================================
  // 3-PLAYER CO-OP NAT-FALLBACK RELAY (/api/coop/*)
  // Used transparently when PeerJS WebRTC P2P is blocked by strict NAT/firewall
  // ============================================================
  interface CoopRelayEnvelope {
    seq: number;
    msg: unknown;
  }
  interface CoopRelayGuest {
    role: 'p2' | 'p3';
    peerId: string;
    token: string;
    clientId: string;
    lastSeenAt: number;
    queue: CoopRelayEnvelope[];
  }
  interface CoopRelayRoom {
    roomId: string;
    hostPeerId: string;
    hostToken: string;
    hostLastSeenAt: number;
    toHostQueue: CoopRelayEnvelope[];
    guests: CoopRelayGuest[];
    nextSeq: number;
    createdAt: number;
  }
  const COOP_ROOM_TTL_MS = 10 * 60 * 1000;
  const COOP_GUEST_STALE_MS = 25 * 1000;
  const COOP_MAX_GUESTS = 2;
  const COOP_MAX_ROOMS = 256;
  const COOP_MAX_QUEUE = 120;
  const coopRelayRooms = new Map<string, CoopRelayRoom>();

  const pruneStaleCoopRooms = (now = Date.now()) => {
    for (const [id, room] of coopRelayRooms.entries()) {
      const guestMax = room.guests.reduce((mx, g) => Math.max(mx, g.lastSeenAt), 0);
      const latestActivity = Math.max(room.hostLastSeenAt, guestMax);
      if (now - latestActivity > COOP_ROOM_TTL_MS) {
        coopRelayRooms.delete(id);
      }
    }
  };

  const normalizeCoopRoomKey = (raw: unknown): string | null => {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim().toUpperCase();
    if (!/^GAME-[A-Z0-9]{4,12}$/.test(trimmed)) return null;
    return `game-${trimmed.slice(5)}`;
  };

  const pushToRelayQueue = (
    queue: CoopRelayEnvelope[],
    room: CoopRelayRoom,
    msg: unknown
  ) => {
    if (msg && typeof msg === 'object') {
      const msgObj = msg as {
        type?: unknown;
        presence?: { peerId?: unknown };
        payload?: { ownerPeerId?: unknown; scope?: unknown; event?: unknown };
      };
      if (
        msgObj.type === 'world_snap' ||
        msgObj.type === 'player_pos' ||
        msgObj.type === 'guest_pos'
      ) {
        const senderKey =
          typeof msgObj.presence?.peerId === 'string' ? msgObj.presence.peerId : '';
        const existingIdx = queue.findIndex((env) => {
          if (!env.msg || typeof env.msg !== 'object') return false;
          const prev = env.msg as { type?: unknown; presence?: { peerId?: unknown } };
          if (prev.type !== msgObj.type) return false;
          const prevSender = typeof prev.presence?.peerId === 'string' ? prev.presence.peerId : '';
          return prevSender === senderKey;
        });
        if (existingIdx !== -1) {
          queue.splice(existingIdx, 1);
        }
      } else if (msgObj.type === 'summon_sync' && msgObj.payload?.event === 'update') {
        const ownerKey =
          typeof msgObj.payload.ownerPeerId === 'string' ? msgObj.payload.ownerPeerId : '';
        const scopeKey = typeof msgObj.payload.scope === 'string' ? msgObj.payload.scope : '';
        const existingIdx = queue.findIndex((env) => {
          if (!env.msg || typeof env.msg !== 'object') return false;
          const prev = env.msg as {
            type?: unknown;
            payload?: { ownerPeerId?: unknown; scope?: unknown; event?: unknown };
          };
          return (
            prev.type === 'summon_sync' &&
            prev.payload?.event === 'update' &&
            prev.payload?.ownerPeerId === ownerKey &&
            prev.payload?.scope === scopeKey
          );
        });
        if (existingIdx !== -1) {
          queue.splice(existingIdx, 1);
        }
      }
    }
    queue.push({ seq: room.nextSeq++, msg });
    while (queue.length > COOP_MAX_QUEUE) {
      queue.shift();
    }
  };

  app.use('/api/coop', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/coop', express.json({ limit: '512kb' }));

  app.post('/api/coop/host', (req: Request, res: Response) => {
    pruneStaleCoopRooms();
    const roomId = normalizeCoopRoomKey(req.body?.roomId);
    if (!roomId) {
      res.status(400).json({ error: 'Invalid roomId.' });
      return;
    }
    const hostPeerId =
      typeof req.body?.peerId === 'string' && req.body.peerId.trim().length > 0
        ? req.body.peerId.trim().slice(0, 64)
        : `${roomId}:relay-p1`;
    const existing = coopRelayRooms.get(roomId);
    const providedToken = typeof req.body?.token === 'string' ? req.body.token : '';
    const now = Date.now();
    if (existing && existing.hostToken === providedToken) {
      existing.hostLastSeenAt = now;
      res.json({ ok: true, roomId, token: existing.hostToken, role: 'p1', peerId: existing.hostPeerId });
      return;
    }
    if (existing && now - existing.hostLastSeenAt < 30000) {
      res.status(409).json({ error: 'Room ID is currently active.' });
      return;
    }
    if (coopRelayRooms.size >= COOP_MAX_ROOMS) {
      const oldestKey = coopRelayRooms.keys().next().value;
      if (oldestKey) coopRelayRooms.delete(oldestKey);
    }
    const hostToken = crypto.randomUUID();
    coopRelayRooms.set(roomId, {
      roomId,
      hostPeerId,
      hostToken,
      hostLastSeenAt: now,
      toHostQueue: [],
      guests: [],
      nextSeq: 1,
      createdAt: now,
    });
    res.json({ ok: true, roomId, token: hostToken, role: 'p1', peerId: hostPeerId });
  });

  app.post('/api/coop/join', (req: Request, res: Response) => {
    pruneStaleCoopRooms();
    const roomId = normalizeCoopRoomKey(req.body?.roomId);
    const forceFailover = Boolean(req.body?.forceFailover);
    const clientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim().length > 0
        ? req.body.clientId.trim().slice(0, 64)
        : '';
    if (!roomId) {
      res.status(400).json({ error: 'Invalid roomId.' });
      return;
    }
    const room = coopRelayRooms.get(roomId);
    const now = Date.now();
    if (!room || now - room.hostLastSeenAt > 180000) {
      res.status(404).json({ error: `Room "${roomId}" was not found or Host is offline.` });
      return;
    }

    // Remove stale guests before checking capacity
    room.guests = room.guests.filter((g) => now - g.lastSeenAt < COOP_GUEST_STALE_MS);

    let assignedRole: 'p2' | 'p3' | null = null;
    if (clientId) {
      const existingSameClientIdx = room.guests.findIndex((g) => g.clientId === clientId);
      if (existingSameClientIdx !== -1) {
        assignedRole = room.guests[existingSameClientIdx].role;
        room.guests.splice(existingSameClientIdx, 1);
      }
    }

    if (!assignedRole) {
      const usedRoles = new Set(room.guests.map((g) => g.role));
      if (!usedRoles.has('p2')) {
        assignedRole = 'p2';
      } else if (!usedRoles.has('p3')) {
        assignedRole = 'p3';
      } else if (forceFailover && room.guests.length > 0) {
        const replaced = room.guests.shift()!;
        assignedRole = replaced.role;
      }
    }

    if (!assignedRole || room.guests.length >= COOP_MAX_GUESTS) {
      res.status(409).json({
        error: `Room "${roomId}" is full (max 3 players connected).`,
      });
      return;
    }

    const guestToken = crypto.randomUUID();
    const guestPeerId = clientId || `${roomId}:relay-${assignedRole}`;
    room.guests.push({
      role: assignedRole,
      peerId: guestPeerId,
      token: guestToken,
      clientId: clientId || guestToken,
      lastSeenAt: now,
      queue: [],
    });

    pushToRelayQueue(room.toHostQueue, room, {
      type: '__relay_peer_joined',
      peerId: guestPeerId,
      role: assignedRole,
    });

    res.json({
      ok: true,
      roomId,
      token: guestToken,
      role: assignedRole,
      peerId: guestPeerId,
      hostPeerId: room.hostPeerId,
    });
  });

  app.post('/api/coop/sync', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      roomId?: unknown;
      role?: unknown;
      token?: unknown;
      sinceSeq?: unknown;
      messages?: unknown;
    };
    const roomId = normalizeCoopRoomKey(body.roomId);
    const role = body.role === 'host' ? 'host' : body.role === 'guest' ? 'guest' : null;
    const token = typeof body.token === 'string' ? body.token : '';
    if (!roomId || !role || !token) {
      res.status(400).json({ error: 'Missing roomId, role, or token.' });
      return;
    }
    const room = coopRelayRooms.get(roomId);
    if (!room) {
      res.status(404).json({ error: 'Co-op room closed.' });
      return;
    }

    const now = Date.now();
    const guestEntry = role === 'guest' ? room.guests.find((g) => g.token === token) ?? null : null;
    const authorized = role === 'host' ? room.hostToken === token : Boolean(guestEntry);
    if (!authorized) {
      res.status(401).json({ error: 'Unauthorized room token.' });
      return;
    }

    if (role === 'host') {
      room.hostLastSeenAt = now;
      // Prune timed-out guests and notify host cleanly
      const activeGuests: CoopRelayGuest[] = [];
      for (const g of room.guests) {
        if (now - g.lastSeenAt >= 45000) {
          pushToRelayQueue(room.toHostQueue, room, {
            type: '__relay_peer_left',
            peerId: g.peerId,
            role: g.role,
          });
        } else {
          activeGuests.push(g);
        }
      }
      room.guests = activeGuests;
    } else if (guestEntry) {
      guestEntry.lastSeenAt = now;
    }

    if (Array.isArray(body.messages)) {
      for (const m of body.messages.slice(0, 32)) {
        if (!m || typeof m !== 'object') continue;
        const envelopeObj = m as { __toPeerId?: unknown };
        const targetPeerId =
          typeof envelopeObj.__toPeerId === 'string' && envelopeObj.__toPeerId.length > 0
            ? envelopeObj.__toPeerId
            : null;
        if (role === 'host') {
          for (const g of room.guests) {
            if (!targetPeerId || g.peerId === targetPeerId) {
              pushToRelayQueue(g.queue, room, m);
            }
          }
        } else if (guestEntry) {
          if (!targetPeerId || targetPeerId === room.hostPeerId) {
            pushToRelayQueue(room.toHostQueue, room, m);
          }
          // Forward guest broadcasts (presence/hello/summons/locks) to sibling guest as well
          for (const other of room.guests) {
            if (other.peerId === guestEntry.peerId) continue;
            if (!targetPeerId || other.peerId === targetPeerId) {
              pushToRelayQueue(other.queue, room, m);
            }
          }
        }
      }
    }

    const inboundQueue = role === 'host' ? room.toHostQueue : guestEntry!.queue;
    const sinceSeq =
      typeof body.sinceSeq === 'number' && Number.isFinite(body.sinceSeq)
        ? body.sinceSeq
        : 0;
    const deliveries = inboundQueue.filter((env) => env.seq > sinceSeq);
    if (deliveries.length > 0) {
      const maxDeliveredSeq = deliveries[deliveries.length - 1].seq;
      const keep = inboundQueue.filter((env) => env.seq > maxDeliveredSeq);
      if (role === 'host') {
        room.toHostQueue = keep;
      } else if (guestEntry) {
        guestEntry.queue = keep;
      }
    }

    const activePeers = room.guests
      .filter((g) => now - g.lastSeenAt < 45000)
      .map((g) => ({ peerId: g.peerId, role: g.role }));
    const peerAlive =
      role === 'host'
        ? activePeers.length > 0
        : now - room.hostLastSeenAt < 45000;

    res.json({
      ok: true,
      peerAlive,
      activePeers,
      messages: deliveries,
    });
  });

  app.post('/api/coop/leave', (req: Request, res: Response) => {
    const roomId = normalizeCoopRoomKey(req.body?.roomId);
    const role = req.body?.role === 'host' ? 'host' : req.body?.role === 'guest' ? 'guest' : null;
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    if (roomId && role && token) {
      const room = coopRelayRooms.get(roomId);
      if (room) {
        if (role === 'host' && room.hostToken === token) {
          coopRelayRooms.delete(roomId);
        } else if (role === 'guest') {
          const idx = room.guests.findIndex((g) => g.token === token);
          if (idx !== -1) {
            const [removed] = room.guests.splice(idx, 1);
            const leftMsg = {
              type: '__relay_peer_left',
              peerId: removed.peerId,
              role: removed.role,
            };
            pushToRelayQueue(room.toHostQueue, room, leftMsg);
            for (const other of room.guests) {
              pushToRelayQueue(other.queue, room, leftMsg);
            }
          }
        }
      }
    }
    res.json({ ok: true });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  const httpServer = http.createServer(app);
  let viteServer: Awaited<ReturnType<typeof import('vite').createServer>> | null = null;

  if (!IS_PRODUCTION) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr
          ? { hmr: false, ws: false }
          : { hmr: { server: httpServer } }),
      },
      appType: 'spa',
    });
    if (disableHmr) {
      app.get('/@vite/client', async (_req: Request, res: Response, next) => {
        try {
          const transformed = await viteServer?.transformRequest('/@vite/client');
          if (!transformed?.code) {
            return next();
          }
          const patchedCode = transformed.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: skip transport.connect */'
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.send(patchedCode);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get(/.*/, (_req: Request, res: Response) => {
      const indexHtml = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    const forceTimer = setTimeout(() => {
      process.exit(0);
    }, 1500);
    forceTimer.unref();

    Promise.allSettled([
      viteServer ? viteServer.close() : Promise.resolve(),
      new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
        httpServer.closeAllConnections?.();
      }),
    ]).finally(() => {
      clearTimeout(forceTimer);
      console.log(`Server stopped (${signal})`);
      process.exit(0);
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  httpServer.on('error', (err) => {
    console.error('HTTP server error:', err);
    process.exit(1);
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(PORT, HOST, () => {
      httpServer.off('error', reject);
      console.log(
        `Server listening on http://${HOST}:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`
      );
      resolve();
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
