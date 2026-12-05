import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  deleteUserSaveSlot,
  getOrCreateUser,
  listUserSaveSlots,
  upsertUserSaveSlot,
} from './src/db/users.ts';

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
  app.use('/api/cloudsql', express.json({ limit: '2mb' }));

  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    next();
  });

  app.post('/api/cloudsql/sync-user', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const userRow = await getOrCreateUser(
        req.user.uid,
        req.user.email ?? '',
        typeof req.user.name === 'string' ? req.user.name : null
      );
      res.json({
        uid: userRow.uid,
        email: userRow.email,
        displayName: userRow.displayName,
      });
    } catch (error) {
      console.error('Failed to sync Cloud SQL user:', error);
      res.status(500).json({ error: 'Failed to sync user profile' });
    }
  });

  app.get('/api/cloudsql/saves', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    try {
      await getOrCreateUser(
        req.user.uid,
        req.user.email ?? '',
        typeof req.user.name === 'string' ? req.user.name : null
      );
      const rows = await listUserSaveSlots(req.user.uid);
      res.json({ saves: rows });
    } catch (error) {
      console.error('Failed to fetch Cloud SQL saves:', error);
      res.status(500).json({ error: 'Failed to fetch saves' });
    }
  });

  app.put('/api/cloudsql/saves/:slot', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const slotNum = Number(req.params.slot);
    if (slotNum !== 1 && slotNum !== 2 && slotNum !== 3) {
      res.status(400).json({ error: 'Invalid save slot' });
      return;
    }
    const body = (req.body ?? {}) as {
      heroName?: unknown;
      archetype?: unknown;
      tier?: unknown;
      level?: unknown;
      score?: unknown;
      payloadJson?: unknown;
    };
    const heroName = typeof body.heroName === 'string' ? body.heroName.slice(0, 64) : 'Adventurer';
    const archetype = typeof body.archetype === 'string' ? body.archetype.slice(0, 48) : 'warrior';
    const tier = typeof body.tier === 'number' && Number.isFinite(body.tier) ? Math.max(1, Math.min(15, Math.floor(body.tier))) : 1;
    const level = typeof body.level === 'number' && Number.isFinite(body.level) ? Math.max(1, Math.floor(body.level)) : 1;
    const score = typeof body.score === 'number' && Number.isFinite(body.score) ? Math.max(0, Math.floor(body.score)) : 0;
    const payloadJson = typeof body.payloadJson === 'string' ? body.payloadJson : '';
    if (!payloadJson) {
      res.status(400).json({ error: 'Missing save payload' });
      return;
    }
    try {
      const saved = await upsertUserSaveSlot({
        uid: req.user.uid,
        email: req.user.email ?? '',
        displayName: typeof req.user.name === 'string' ? req.user.name : null,
        slot: slotNum,
        heroName,
        archetype,
        tier,
        level,
        score,
        payloadJson,
      });
      res.json({ ok: true, slot: saved.slot, updatedAt: saved.updatedAt });
    } catch (error) {
      console.error('Failed to persist Cloud SQL save slot:', error);
      res.status(500).json({ error: 'Failed to persist save slot' });
    }
  });

  app.delete('/api/cloudsql/saves/:slot', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.user?.uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const slotNum = Number(req.params.slot);
    if (slotNum !== 1 && slotNum !== 2 && slotNum !== 3) {
      res.status(400).json({ error: 'Invalid save slot' });
      return;
    }
    try {
      await deleteUserSaveSlot(req.user.uid, slotNum);
      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to delete Cloud SQL save slot:', error);
      res.status(500).json({ error: 'Failed to delete save slot' });
    }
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
  // 2-PLAYER CO-OP NAT-FALLBACK RELAY (/api/coop/*)
  // Used transparently when PeerJS WebRTC P2P is blocked by strict NAT/firewall
  // ============================================================
  interface CoopRelayEnvelope {
    seq: number;
    msg: unknown;
  }
  interface CoopRelayRoom {
    roomId: string;
    hostToken: string;
    guestToken: string | null;
    hostLastSeenAt: number;
    guestLastSeenAt: number;
    toHostQueue: CoopRelayEnvelope[];
    toGuestQueue: CoopRelayEnvelope[];
    nextSeq: number;
    createdAt: number;
  }
  const COOP_ROOM_TTL_MS = 10 * 60 * 1000;
  const COOP_MAX_ROOMS = 256;
  const COOP_MAX_QUEUE = 120;
  const coopRelayRooms = new Map<string, CoopRelayRoom>();

  const pruneStaleCoopRooms = (now = Date.now()) => {
    for (const [id, room] of coopRelayRooms.entries()) {
      const latestActivity = Math.max(room.hostLastSeenAt, room.guestLastSeenAt);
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
    const existing = coopRelayRooms.get(roomId);
    const providedToken = typeof req.body?.token === 'string' ? req.body.token : '';
    const now = Date.now();
    if (existing && existing.hostToken === providedToken) {
      existing.hostLastSeenAt = now;
      res.json({ ok: true, roomId, token: existing.hostToken });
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
      hostToken,
      guestToken: null,
      hostLastSeenAt: now,
      guestLastSeenAt: 0,
      toHostQueue: [],
      toGuestQueue: [],
      nextSeq: 1,
      createdAt: now,
    });
    res.json({ ok: true, roomId, token: hostToken });
  });

  app.post('/api/coop/join', (req: Request, res: Response) => {
    pruneStaleCoopRooms();
    const roomId = normalizeCoopRoomKey(req.body?.roomId);
    const forceFailover = Boolean(req.body?.forceFailover);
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
    if (!forceFailover && room.guestToken && now - room.guestLastSeenAt < 25000) {
      res.status(409).json({ error: `Room "${roomId}" already has 2 players connected.` });
      return;
    }
    const guestToken = crypto.randomUUID();
    room.guestToken = guestToken;
    room.guestLastSeenAt = now;
    room.toGuestQueue = [];
    // Notify Host immediately via synthetic relay event so Host switches to relay transport seamlessly
    room.toHostQueue.push({
      seq: room.nextSeq++,
      msg: { type: '__relay_peer_joined' },
    });
    res.json({ ok: true, roomId, token: guestToken });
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
    const authorized =
      role === 'host' ? room.hostToken === token : room.guestToken === token;
    if (!authorized) {
      res.status(401).json({ error: 'Unauthorized room token.' });
      return;
    }

    const now = Date.now();
    if (role === 'host') {
      room.hostLastSeenAt = now;
    } else {
      room.guestLastSeenAt = now;
    }

    const outboundQueue = role === 'host' ? room.toGuestQueue : room.toHostQueue;
    const inboundQueue = role === 'host' ? room.toHostQueue : room.toGuestQueue;

    if (Array.isArray(body.messages)) {
      for (const m of body.messages.slice(0, 24)) {
        if (!m || typeof m !== 'object') continue;
        const msgObj = m as { type?: unknown };
        // Coalesce high-frequency overworld position/snapshot packets inside the server queue
        if (
          msgObj.type === 'world_snap' ||
          msgObj.type === 'player_pos' ||
          msgObj.type === 'guest_pos'
        ) {
          const existingIdx = outboundQueue.findIndex(
            (env) =>
              env.msg &&
              typeof env.msg === 'object' &&
              (env.msg as { type?: unknown }).type === msgObj.type
          );
          if (existingIdx !== -1) {
            outboundQueue.splice(existingIdx, 1);
          }
        }
        outboundQueue.push({ seq: room.nextSeq++, msg: m });
        while (outboundQueue.length > COOP_MAX_QUEUE) {
          outboundQueue.shift();
        }
      }
    }

    const sinceSeq =
      typeof body.sinceSeq === 'number' && Number.isFinite(body.sinceSeq)
        ? body.sinceSeq
        : 0;
    const deliveries = inboundQueue.filter((env) => env.seq > sinceSeq);
    // Prune delivered messages once polled
    if (deliveries.length > 0) {
      const maxDeliveredSeq = deliveries[deliveries.length - 1].seq;
      const keep = inboundQueue.filter((env) => env.seq > maxDeliveredSeq);
      if (role === 'host') {
        room.toHostQueue = keep;
      } else {
        room.toGuestQueue = keep;
      }
    }

    const peerAlive =
      role === 'host'
        ? Boolean(room.guestToken && now - room.guestLastSeenAt < 45000)
        : now - room.hostLastSeenAt < 45000;

    res.json({
      ok: true,
      peerAlive,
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
        } else if (role === 'guest' && room.guestToken === token) {
          room.guestToken = null;
          room.guestLastSeenAt = 0;
          room.toHostQueue.push({
            seq: room.nextSeq++,
            msg: { type: '__relay_peer_left' },
          });
        }
      }
    }
    res.json({ ok: true });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  const httpServer = http.createServer(app);

  if (!IS_PRODUCTION) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vitePromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      return createViteServer({
        server: {
          middlewareMode: true,
          ...(disableHmr
            ? { hmr: false, ws: false }
            : { ws: { server: httpServer } }),
        },
        appType: 'spa',
      });
    })();

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });

    app.use((req: Request, res: Response, next: NextFunction) => {
      vitePromise
        .then((vite) => {
          vite.middlewares(req, res, next);
        })
        .catch(next);
    });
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

  httpServer.listen(PORT, HOST, () => {
    console.log(
      `Server listening on http://${HOST}:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
