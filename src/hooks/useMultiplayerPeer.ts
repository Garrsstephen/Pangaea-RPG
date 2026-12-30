import { useCallback, useEffect, useRef, useState } from 'react';
import type { PeerDataConnection, PeerInstance } from '../types/peerjs';
import type {
  CoopPlayerRole,
  MultiplayerMode,
  MultiplayerStatus,
  PeerWireMessage,
} from '../types/multiplayer';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX_COOP_PLAYERS = 3;
export const MAX_REMOTE_PEERS = MAX_COOP_PLAYERS - 1;

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

const VOLATILE_WIRE_TYPES = new Set<PeerWireMessage['type']>([
  'world_snap',
  'player_pos',
  'guest_pos',
  'ping',
  'pong',
]);

const HOST_FORWARD_TYPES = new Set<PeerWireMessage['type']>([
  'hello',
  'player_pos',
  'guest_pos',
  'summon_sync',
  'chest_open',
  'chest_claimed',
  'combat_lock',
  'combat_invite',
  'combat_invite_reply',
  'combat_player_left',
]);

// PeerJS 1.5.4 JSON serializer enforces a hard 16,300-byte chunkedMTU and drops/errors anything larger.
// Split any outbound JSON payload above 8,000 bytes into 4,000-char chunks so MessageToBig can NEVER occur.
const WEBRTC_MAX_SINGLE_BYTES = 8000;
const WEBRTC_CHUNK_CHARS = 4000;

interface WireChunkEnvelope {
  __mp_chunk: true;
  id: number;
  idx: number;
  total: number;
  data: string;
}

type OutboxWireMessage = PeerWireMessage & { __toPeerId?: string };

export type MultiplayerTransport = 'peerjs' | 'relay';

export interface ConnectedPeerInfo {
  peerId: string;
  role: CoopPlayerRole;
}

export interface PeerDisconnectInfo {
  peerId?: string;
  role?: CoopPlayerRole;
  remainingCount: number;
}

export function generateShortRoomId(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return `game-${code}`;
}

export function normalizeRoomIdInput(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^game-/i.test(cleaned)) {
    const suffix = cleaned.slice(5).toUpperCase();
    return `game-${suffix}`;
  }
  if (/^[a-z0-9]{4}$/i.test(cleaned)) {
    return `game-${cleaned.toUpperCase()}`;
  }
  return cleaned;
}

interface UseMultiplayerPeerOptions {
  onMessage?: (msg: PeerWireMessage, fromPeerId?: string) => void;
  onConnected?: (mode: 'host' | 'guest', peerId?: string, assignedRole?: CoopPlayerRole) => void;
  onPeerDisconnected?: (
    reason: string,
    prevMode: MultiplayerMode,
    info?: PeerDisconnectInfo
  ) => void;
}

export function useMultiplayerPeer(options: UseMultiplayerPeerOptions = {}) {
  const [mode, setMode] = useState<MultiplayerMode>('solo');
  const [status, setStatus] = useState<MultiplayerStatus>('idle');
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [transport, setTransport] = useState<MultiplayerTransport>('peerjs');
  const [roomId, setRoomId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [connectedPeers, setConnectedPeers] = useState<ConnectedPeerInfo[]>([]);
  const [localRole, setLocalRole] = useState<CoopPlayerRole>('p1');
  const [localPeerId, setLocalPeerId] = useState<string>(
    () => `local-${Math.random().toString(36).slice(2, 8)}`
  );

  const modeRef = useRef<MultiplayerMode>('solo');
  modeRef.current = mode;
  const statusRef = useRef<MultiplayerStatus>('idle');
  statusRef.current = status;
  const roomIdRef = useRef<string>('');
  roomIdRef.current = roomId;
  const transportRef = useRef<MultiplayerTransport>('peerjs');
  transportRef.current = transport;
  const localRoleRef = useRef<CoopPlayerRole>('p1');
  localRoleRef.current = localRole;
  const localPeerIdRef = useRef<string>(localPeerId);
  localPeerIdRef.current = localPeerId;

  const peerRef = useRef<PeerInstance | null>(null);
  const connsRef = useRef<Map<string, PeerDataConnection>>(new Map());
  const peerRolesRef = useRef<Map<string, CoopPlayerRole>>(new Map());
  const connectTimerRef = useRef<number | null>(null);
  const iceFallbackTimerRef = useRef<number | null>(null);
  const keepaliveTimerRef = useRef<number | null>(null);
  const hostGraceTimersRef = useRef<Map<string, number>>(new Map());
  const lastPeerDataAtRef = useRef<number>(0);
  const guestFailoverInProgressRef = useRef<boolean>(false);

  // Wire chunking state for WebRTC PeerJS JSON channel (keyed by senderPeerId:chunkId)
  const nextChunkIdRef = useRef<number>(1);
  const chunkBuffersRef = useRef<
    Map<string, { total: number; parts: Array<string | undefined>; received: number; createdAt: number }>
  >(new Map());
  const textEncoderRef = useRef<TextEncoder | null>(null);

  // Fallback HTTPS relay state (auto-activated if strict NAT blocks or drops PeerJS WebRTC)
  const relayTokenRef = useRef<string | null>(null);
  const relayRoleRef = useRef<'host' | 'guest' | null>(null);
  const relayRoomRef = useRef<string>('');
  const relaySinceSeqRef = useRef<number>(0);
  const relayOutboxRef = useRef<OutboxWireMessage[]>([]);
  const relayPollTimerRef = useRef<number | null>(null);
  const relayInFlightRef = useRef<boolean>(false);
  const relayActiveConnRef = useRef<boolean>(false);
  const relayGuestsRef = useRef<Map<string, 'p2' | 'p3'>>(new Map());
  const relayGuestHostPeerIdRef = useRef<string | null>(null);

  const onMessageRef = useRef(options.onMessage);
  onMessageRef.current = options.onMessage;
  const onConnectedRef = useRef(options.onConnected);
  onConnectedRef.current = options.onConnected;
  const onPeerDisconnectedRef = useRef(options.onPeerDisconnected);
  onPeerDisconnectedRef.current = options.onPeerDisconnected;
  const intentionalCloseRef = useRef(false);

  const syncConnectedPeersState = useCallback(() => {
    const entries = new Map<string, CoopPlayerRole>();
    for (const [pid, conn] of connsRef.current.entries()) {
      if (conn.open) {
        entries.set(pid, peerRolesRef.current.get(pid) ?? (modeRef.current === 'host' ? 'p2' : 'p1'));
      }
    }
    if (modeRef.current === 'host') {
      for (const [pid, r] of relayGuestsRef.current.entries()) {
        if (!entries.has(pid)) {
          entries.set(pid, r);
        }
      }
    } else if (relayActiveConnRef.current && relayGuestHostPeerIdRef.current) {
      entries.set(relayGuestHostPeerIdRef.current, 'p1');
    }
    const list: ConnectedPeerInfo[] = Array.from(entries.entries()).map(([peerId, role]) => ({
      peerId,
      role,
    }));
    setConnectedPeers(list);
    return list;
  }, []);

  const assignHostRoleForPeer = useCallback((peerId: string): 'p2' | 'p3' | null => {
    const existing = peerRolesRef.current.get(peerId);
    if (existing === 'p2' || existing === 'p3') return existing;
    const used = new Set<'p2' | 'p3'>();
    for (const [pid, conn] of connsRef.current.entries()) {
      if (conn.open || pid === peerId) {
        const r = peerRolesRef.current.get(pid);
        if (r === 'p2' || r === 'p3') used.add(r);
      }
    }
    for (const [, r] of relayGuestsRef.current.entries()) {
      used.add(r);
    }
    if (!used.has('p2')) {
      peerRolesRef.current.set(peerId, 'p2');
      return 'p2';
    }
    if (!used.has('p3')) {
      peerRolesRef.current.set(peerId, 'p3');
      return 'p3';
    }
    return null;
  }, []);

  const getPrimaryWebRtcConn = useCallback((): PeerDataConnection | null => {
    for (const conn of connsRef.current.values()) {
      if (conn.open) return conn;
    }
    return connsRef.current.values().next().value ?? null;
  }, []);

  const hasAnyOpenWebRtcConn = useCallback((): boolean => {
    for (const conn of connsRef.current.values()) {
      if (conn.open) return true;
    }
    return false;
  }, []);

  const clearTimers = useCallback(() => {
    if (connectTimerRef.current !== null) {
      window.clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
    if (iceFallbackTimerRef.current !== null) {
      window.clearTimeout(iceFallbackTimerRef.current);
      iceFallbackTimerRef.current = null;
    }
  }, []);

  const stopKeepalive = useCallback(() => {
    if (keepaliveTimerRef.current !== null) {
      window.clearInterval(keepaliveTimerRef.current);
      keepaliveTimerRef.current = null;
    }
  }, []);

  const clearHostGraceTimer = useCallback((peerId?: string) => {
    if (peerId) {
      const t = hostGraceTimersRef.current.get(peerId);
      if (t !== undefined) {
        window.clearTimeout(t);
        hostGraceTimersRef.current.delete(peerId);
      }
      return;
    }
    for (const t of hostGraceTimersRef.current.values()) {
      window.clearTimeout(t);
    }
    hostGraceTimersRef.current.clear();
  }, []);

  const stopRelayLoop = useCallback((notifyServer: boolean) => {
    if (relayPollTimerRef.current !== null) {
      window.clearTimeout(relayPollTimerRef.current);
      relayPollTimerRef.current = null;
    }
    const prevRoom = relayRoomRef.current;
    const prevRole = relayRoleRef.current;
    const prevToken = relayTokenRef.current;
    relayTokenRef.current = null;
    relayRoleRef.current = null;
    relayRoomRef.current = '';
    relaySinceSeqRef.current = 0;
    relayOutboxRef.current = [];
    relayInFlightRef.current = false;
    relayActiveConnRef.current = false;
    relayGuestsRef.current.clear();
    relayGuestHostPeerIdRef.current = null;

    if (notifyServer && prevRoom && prevRole && prevToken) {
      void fetch('/api/coop/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: prevRoom, role: prevRole, token: prevToken }),
      }).catch(() => {});
    }
  }, []);

  const cleanupPeerResources = useCallback(() => {
    intentionalCloseRef.current = true;
    guestFailoverInProgressRef.current = false;
    chunkBuffersRef.current.clear();
    clearTimers();
    stopKeepalive();
    clearHostGraceTimer();
    stopRelayLoop(true);
    for (const conn of connsRef.current.values()) {
      try {
        conn.close();
      } catch {
        // Ignore close errors
      }
    }
    connsRef.current.clear();
    peerRolesRef.current.clear();
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore destroy errors
      }
      peerRef.current = null;
    }
    setConnectedPeers([]);
  }, [clearHostGraceTimer, clearTimers, stopKeepalive, stopRelayLoop]);

  useEffect(() => {
    return () => {
      cleanupPeerResources();
    };
  }, [cleanupPeerResources]);

  // Keep Host signaling socket alive if browser pauses tab while copying/sharing Room ID
  useEffect(() => {
    const ensureHostAlive = () => {
      const peer = peerRef.current;
      if (
        modeRef.current === 'host' &&
        peer &&
        !peer.destroyed &&
        peer.disconnected &&
        !intentionalCloseRef.current
      ) {
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') ensureHostAlive();
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', ensureHostAlive);
    const intervalId = window.setInterval(ensureHostAlive, 10000);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', ensureHostAlive);
      window.clearInterval(intervalId);
    };
  }, []);

  const runRelayTickRef = useRef<() => void>(() => {});

  const scheduleRelayTick = useCallback((delayMs: number) => {
    if (relayPollTimerRef.current !== null) {
      window.clearTimeout(relayPollTimerRef.current);
    }
    relayPollTimerRef.current = window.setTimeout(() => {
      relayPollTimerRef.current = null;
      runRelayTickRef.current();
    }, delayMs);
  }, []);

  const safeSendOverConn = useCallback(
    (conn: PeerDataConnection, msg: PeerWireMessage): boolean => {
      if (!conn.open) return false;
      const dc = conn.dataChannel;
      if (dc) {
        if (dc.readyState !== 'open') return false;
        // Drop redundant volatile updates if WebRTC SCTP buffer is congested
        if (dc.bufferedAmount > 65536 && VOLATILE_WIRE_TYPES.has(msg.type)) {
          return false;
        }
      }
      try {
        const serialized = JSON.stringify(msg);
        if (!textEncoderRef.current && typeof TextEncoder !== 'undefined') {
          textEncoderRef.current = new TextEncoder();
        }
        const byteLen = textEncoderRef.current
          ? textEncoderRef.current.encode(serialized).byteLength
          : serialized.length * 2;

        if (byteLen <= WEBRTC_MAX_SINGLE_BYTES) {
          conn.send(msg);
          return true;
        }

        // Automatically chunk large payloads well under PeerJS's 16,300-byte JSON MTU
        const id = nextChunkIdRef.current++;
        const total = Math.ceil(serialized.length / WEBRTC_CHUNK_CHARS);
        for (let idx = 0; idx < total; idx++) {
          const slice = serialized.slice(
            idx * WEBRTC_CHUNK_CHARS,
            (idx + 1) * WEBRTC_CHUNK_CHARS
          );
          const env: WireChunkEnvelope = {
            __mp_chunk: true,
            id,
            idx,
            total,
            data: slice,
          };
          conn.send(env);
        }
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const enqueueRelayMessage = useCallback(
    (msg: PeerWireMessage, targetPeerId?: string) => {
      const outMsg: OutboxWireMessage = targetPeerId
        ? { ...msg, __toPeerId: targetPeerId }
        : msg;
      if (
        msg.type === 'world_snap' ||
        msg.type === 'player_pos' ||
        msg.type === 'guest_pos'
      ) {
        const senderPeer =
          'presence' in msg && msg.presence?.peerId ? msg.presence.peerId : '';
        const idx = relayOutboxRef.current.findIndex((m) => {
          if (m.type !== msg.type) return false;
          const mSender =
            'presence' in m && m.presence?.peerId ? m.presence.peerId : '';
          return (
            mSender === senderPeer &&
            (m.__toPeerId ?? '') === (outMsg.__toPeerId ?? '')
          );
        });
        if (idx !== -1) {
          relayOutboxRef.current[idx] = outMsg;
        } else {
          relayOutboxRef.current.push(outMsg);
        }
        if (msg.type === 'player_pos' && !relayInFlightRef.current) {
          scheduleRelayTick(20);
        }
      } else if (msg.type === 'summon_sync' && msg.payload.event === 'update') {
        const idx = relayOutboxRef.current.findIndex(
          (m) =>
            m.type === 'summon_sync' &&
            m.payload.event === 'update' &&
            m.payload.scope === msg.payload.scope &&
            m.payload.ownerPeerId === msg.payload.ownerPeerId &&
            (m.__toPeerId ?? '') === (outMsg.__toPeerId ?? '')
        );
        if (idx !== -1) {
          relayOutboxRef.current[idx] = outMsg;
        } else {
          relayOutboxRef.current.push(outMsg);
        }
        if (!relayInFlightRef.current) {
          scheduleRelayTick(20);
        }
      } else {
        relayOutboxRef.current.push(outMsg);
        if (!relayInFlightRef.current) {
          scheduleRelayTick(10);
        }
      }
    },
    [scheduleRelayTick]
  );

  const forwardFromHostToOtherGuests = useCallback(
    (senderPeerId: string, msg: PeerWireMessage) => {
      if (modeRef.current !== 'host') return;
      if (!HOST_FORWARD_TYPES.has(msg.type)) return;
      for (const [peerId, otherConn] of connsRef.current.entries()) {
        if (peerId !== senderPeerId && otherConn.open) {
          safeSendOverConn(otherConn, msg);
        }
      }
      if (relayTokenRef.current && relayGuestsRef.current.size > 0) {
        for (const relayPeerId of relayGuestsRef.current.keys()) {
          if (relayPeerId === senderPeerId) continue;
          const hasOpenWebRtc = Boolean(connsRef.current.get(relayPeerId)?.open);
          if (!hasOpenWebRtc) {
            enqueueRelayMessage(msg, relayPeerId);
          }
        }
      }
    },
    [enqueueRelayMessage, safeSendOverConn]
  );

  const decodeIncomingWirePayload = useCallback(
    (raw: unknown, senderKey: string): PeerWireMessage | null => {
      let parsed: unknown = raw;
      if (typeof raw === 'string') {
        try {
          parsed = JSON.parse(raw);
        } catch {
          return null;
        }
      }
      if (!parsed || typeof parsed !== 'object') return null;

      const maybeChunk = parsed as Partial<WireChunkEnvelope>;
      if (
        maybeChunk.__mp_chunk === true &&
        typeof maybeChunk.id === 'number' &&
        typeof maybeChunk.idx === 'number' &&
        typeof maybeChunk.total === 'number' &&
        typeof maybeChunk.data === 'string' &&
        maybeChunk.total > 0 &&
        maybeChunk.total <= 128 &&
        maybeChunk.idx >= 0 &&
        maybeChunk.idx < maybeChunk.total
      ) {
        const now = Date.now();
        if (chunkBuffersRef.current.size > 24) {
          for (const [k, entry] of chunkBuffersRef.current.entries()) {
            if (now - entry.createdAt > 15000) chunkBuffersRef.current.delete(k);
          }
        }
        const bufKey = `${senderKey}:${maybeChunk.id}`;
        let entry = chunkBuffersRef.current.get(bufKey);
        if (!entry || entry.total !== maybeChunk.total) {
          entry = {
            total: maybeChunk.total,
            parts: new Array<string | undefined>(maybeChunk.total),
            received: 0,
            createdAt: now,
          };
          chunkBuffersRef.current.set(bufKey, entry);
        }
        if (entry.parts[maybeChunk.idx] === undefined) {
          entry.parts[maybeChunk.idx] = maybeChunk.data;
          entry.received += 1;
        }
        if (entry.received < entry.total) {
          return null;
        }
        chunkBuffersRef.current.delete(bufKey);
        try {
          const reassembled = JSON.parse(entry.parts.join('')) as PeerWireMessage;
          return reassembled && typeof reassembled.type === 'string' ? reassembled : null;
        } catch {
          return null;
        }
      }

      const msg = parsed as PeerWireMessage;
      return typeof msg.type === 'string' ? msg : null;
    },
    []
  );

  const ensureWebRtcKeepalive = useCallback(() => {
    if (keepaliveTimerRef.current !== null) return;
    lastPeerDataAtRef.current = Date.now();
    keepaliveTimerRef.current = window.setInterval(() => {
      let anyOpen = false;
      for (const conn of connsRef.current.values()) {
        if (conn.open) {
          anyOpen = true;
          safeSendOverConn(conn, { type: 'ping', ts: Date.now() });
        }
      }
      if (!anyOpen) {
        stopKeepalive();
      }
    }, 4000);
  }, [safeSendOverConn, stopKeepalive]);

  runRelayTickRef.current = () => {
    const room = relayRoomRef.current;
    const role = relayRoleRef.current;
    const token = relayTokenRef.current;
    if (!room || !role || !token || intentionalCloseRef.current) return;
    if (relayInFlightRef.current) {
      scheduleRelayTick(70);
      return;
    }

    const usingDirectWebRtcOnly =
      role === 'host'
        ? hasAnyOpenWebRtcConn() && relayGuestsRef.current.size === 0
        : transportRef.current === 'peerjs' && hasAnyOpenWebRtcConn();

    if (usingDirectWebRtcOnly) {
      relayOutboxRef.current = [];
    }

    const batch = relayOutboxRef.current.splice(0, 16);
    relayInFlightRef.current = true;

    void fetch('/api/coop/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomId: room,
        role,
        token,
        sinceSeq: relaySinceSeqRef.current,
        messages: batch,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 404 && relayActiveConnRef.current && transportRef.current === 'relay') {
            throw new Error('__room_closed__');
          }
          return null;
        }
        return (await res.json()) as {
          ok?: boolean;
          peerAlive?: boolean;
          activePeers?: Array<{ peerId: string; role: 'p2' | 'p3' }>;
          messages?: Array<{ seq: number; msg: unknown }>;
        };
      })
      .then((data) => {
        if (!data || intentionalCloseRef.current || relayTokenRef.current !== token) return;
        const envelopes = Array.isArray(data.messages) ? data.messages : [];
        for (const env of envelopes) {
          if (typeof env.seq === 'number' && env.seq > relaySinceSeqRef.current) {
            relaySinceSeqRef.current = env.seq;
          }
          const raw = env.msg as {
            type?: unknown;
            peerId?: unknown;
            role?: unknown;
            presence?: { peerId?: unknown };
          } | null;
          if (!raw || typeof raw !== 'object') continue;

          if (raw.type === '__relay_peer_joined' && role === 'host') {
            const joinedPeerId =
              typeof raw.peerId === 'string' && raw.peerId.length > 0
                ? raw.peerId
                : `${room}:relay-p2`;
            const joinedRole: 'p2' | 'p3' =
              raw.role === 'p3' ? 'p3' : 'p2';
            clearHostGraceTimer(joinedPeerId);
            relayActiveConnRef.current = true;
            relayGuestsRef.current.set(joinedPeerId, joinedRole);
            peerRolesRef.current.set(joinedPeerId, joinedRole);

            const staleConn = connsRef.current.get(joinedPeerId);
            if (staleConn) {
              connsRef.current.delete(joinedPeerId);
              try {
                staleConn.close();
              } catch {
                // ignore
              }
            }
            if (!hasAnyOpenWebRtcConn()) {
              stopKeepalive();
              transportRef.current = 'relay';
              setTransport('relay');
            }

            const peersNow = syncConnectedPeersState();
            statusRef.current = 'connected';
            setStatus('connected');
            setStatusDetail(
              peersNow.length >= 2
                ? 'Connected (3/3 Party · HTTPS Relay)'
                : 'Connected (2/3 Party · HTTPS Relay)'
            );
            setErrorMsg(null);
            onConnectedRef.current?.('host', joinedPeerId, joinedRole);
          } else if (raw.type === '__relay_peer_left') {
            const leftPeerId =
              typeof raw.peerId === 'string' && raw.peerId.length > 0
                ? raw.peerId
                : undefined;
            const leftRole: CoopPlayerRole =
              raw.role === 'p3' ? 'p3' : raw.role === 'p1' ? 'p1' : 'p2';
            if (role === 'host' && leftPeerId) {
              relayGuestsRef.current.delete(leftPeerId);
              peerRolesRef.current.delete(leftPeerId);
              const peersNow = syncConnectedPeersState();
              if (peersNow.length === 0) {
                relayActiveConnRef.current = false;
                statusRef.current = 'disconnected';
                setStatus('disconnected');
                setStatusDetail('Disconnected');
                setErrorMsg(`${leftRole.toUpperCase()} disconnected from the session.`);
              } else {
                setStatusDetail(
                  hasAnyOpenWebRtcConn()
                    ? `Connected (${peersNow.length + 1}/3 Party)`
                    : `Connected (${peersNow.length + 1}/3 Party · HTTPS Relay)`
                );
              }
              onPeerDisconnectedRef.current?.(
                `${leftRole.toUpperCase()} disconnected.`,
                'host',
                { peerId: leftPeerId, role: leftRole, remainingCount: peersNow.length }
              );
            } else if (role === 'guest' && leftPeerId) {
              // Sibling guest left in a 3P relay session — keep connected to Host!
              onPeerDisconnectedRef.current?.(
                `${leftRole.toUpperCase()} disconnected.`,
                'guest',
                { peerId: leftPeerId, role: leftRole, remainingCount: 1 }
              );
            }
          } else if (typeof raw.type === 'string') {
            if (raw.type === 'ping' || raw.type === 'pong') continue;
            clearHostGraceTimer();
            if (role === 'guest' && transportRef.current !== 'relay') {
              relayActiveConnRef.current = true;
              transportRef.current = 'relay';
              setTransport('relay');
              statusRef.current = 'connected';
              setStatus('connected');
              setStatusDetail('Connected (HTTPS Relay)');
              syncConnectedPeersState();
            }
            const senderPid =
              typeof raw.presence?.peerId === 'string'
                ? raw.presence.peerId
                : undefined;
            if (role === 'host' && senderPid) {
              // Forward relay message to any pure WebRTC sibling guest too
              for (const [peerId, otherConn] of connsRef.current.entries()) {
                if (peerId !== senderPid && otherConn.open) {
                  safeSendOverConn(otherConn, raw as PeerWireMessage);
                }
              }
            }
            onMessageRef.current?.(raw as PeerWireMessage, senderPid);
          }
        }

        if (role === 'host' && Array.isArray(data.activePeers)) {
          const serverIds = new Set(data.activePeers.map((p) => p.peerId));
          let removedAny = false;
          for (const [pid, r] of Array.from(relayGuestsRef.current.entries())) {
            if (!serverIds.has(pid)) {
              relayGuestsRef.current.delete(pid);
              peerRolesRef.current.delete(pid);
              removedAny = true;
              const peersNow = syncConnectedPeersState();
              onPeerDisconnectedRef.current?.(
                `${r.toUpperCase()} disconnected.`,
                'host',
                { peerId: pid, role: r, remainingCount: peersNow.length }
              );
            }
          }
          if (removedAny) {
            const peersNow = syncConnectedPeersState();
            if (peersNow.length === 0) {
              relayActiveConnRef.current = false;
              statusRef.current = 'disconnected';
              setStatus('disconnected');
              setStatusDetail('Disconnected');
            }
          }
        }

        if (
          role === 'guest' &&
          transportRef.current === 'relay' &&
          relayActiveConnRef.current &&
          data.peerAlive === false
        ) {
          relayActiveConnRef.current = false;
          setConnectedPeers([]);
          modeRef.current = 'solo';
          setMode('solo');
          localRoleRef.current = 'p1';
          setLocalRole('p1');
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Host disconnected. Switched to Solo Play.');
          onPeerDisconnectedRef.current?.('Host disconnected.', 'guest', {
            role: 'p1',
            remainingCount: 0,
          });
          return;
        }
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.message === '__room_closed__' && !intentionalCloseRef.current) {
          const prevRole = modeRef.current;
          relayActiveConnRef.current = false;
          setConnectedPeers([]);
          setMode(prevRole === 'host' ? 'host' : 'solo');
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Host closed the room.');
          onPeerDisconnectedRef.current?.('Host closed the room.', prevRole, {
            role: 'p1',
            remainingCount: 0,
          });
        }
      })
      .finally(() => {
        relayInFlightRef.current = false;
        if (!intentionalCloseRef.current && relayTokenRef.current === token) {
          const hasQueued = relayOutboxRef.current.length > 0;
          const isHostInGrace = hostGraceTimersRef.current.size > 0;
          const activeRelay =
            relayGuestsRef.current.size > 0 ||
            (transportRef.current === 'relay' && relayActiveConnRef.current);
          const nextDelay = isHostInGrace
            ? 200
            : activeRelay
              ? hasQueued
                ? 25
                : 110
              : usingDirectWebRtcOnly
                ? 3500
                : 1000;
          scheduleRelayTick(nextDelay);
        }
      });
  };

  const registerHostOnRelay = useCallback(
    async (confirmedRoomId: string): Promise<boolean> => {
      try {
        const res = await fetch('/api/coop/host', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: confirmedRoomId,
            peerId: localPeerIdRef.current,
          }),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as {
          ok?: boolean;
          roomId?: string;
          token?: string;
          peerId?: string;
        };
        if (!data?.ok || !data.token || intentionalCloseRef.current) return false;
        relayRoomRef.current = confirmedRoomId;
        relayRoleRef.current = 'host';
        relayTokenRef.current = data.token;
        relaySinceSeqRef.current = 0;
        relayActiveConnRef.current = false;
        scheduleRelayTick(900);
        return true;
      } catch {
        return false;
      }
    },
    [scheduleRelayTick]
  );

  const tryGuestRelayFallback = useCallback(
    async (
      targetId: string,
      failureReason: string,
      opts?: { forceFailover?: boolean; wasConnected?: boolean }
    ): Promise<boolean> => {
      if (intentionalCloseRef.current) return false;
      if (guestFailoverInProgressRef.current) return false;
      guestFailoverInProgressRef.current = true;
      if (!opts?.wasConnected) {
        setStatusDetail('Switching to HTTPS relay...');
      }
      try {
        const res = await fetch('/api/coop/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: targetId,
            forceFailover: Boolean(opts?.forceFailover),
            clientId: localPeerIdRef.current,
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          roomId?: string;
          token?: string;
          role?: 'p2' | 'p3';
          peerId?: string;
          hostPeerId?: string;
          error?: string;
        } | null;

        if (intentionalCloseRef.current) return false;

        if (!res.ok || !data?.ok || !data.token) {
          if (!opts?.wasConnected) {
            statusRef.current = 'error';
            setStatus('error');
            setStatusDetail('Connection Failed');
            setErrorMsg(
              data?.error ? `${failureReason} (${data.error})` : failureReason
            );
          }
          return false;
        }

        clearTimers();
        stopKeepalive();
        relayActiveConnRef.current = true;
        transportRef.current = 'relay';
        setTransport('relay');

        for (const conn of connsRef.current.values()) {
          try {
            conn.close();
          } catch {
            // ignore
          }
        }
        connsRef.current.clear();
        peerRolesRef.current.clear();
        if (peerRef.current) {
          const oldPeer = peerRef.current;
          peerRef.current = null;
          try {
            oldPeer.destroy();
          } catch {
            // ignore
          }
        }

        const assignedRole: CoopPlayerRole = data.role === 'p3' ? 'p3' : 'p2';
        const resolvedGuestPeerId = data.peerId || `${targetId}:relay-${assignedRole}`;
        const resolvedHostPeerId = data.hostPeerId || `${targetId}:relay-p1`;

        relayRoomRef.current = targetId;
        relayRoleRef.current = 'guest';
        relayTokenRef.current = data.token;
        relaySinceSeqRef.current = 0;
        relayGuestHostPeerIdRef.current = resolvedHostPeerId;
        roomIdRef.current = targetId;
        localRoleRef.current = assignedRole;
        localPeerIdRef.current = resolvedGuestPeerId;
        setRoomId(targetId);
        setLocalRole(assignedRole);
        setLocalPeerId(resolvedGuestPeerId);
        statusRef.current = 'connected';
        setStatus('connected');
        setStatusDetail(`Connected (${assignedRole.toUpperCase()} · HTTPS Relay)`);
        setErrorMsg(null);
        syncConnectedPeersState();
        onConnectedRef.current?.('guest', resolvedHostPeerId, assignedRole);
        scheduleRelayTick(50);
        return true;
      } catch {
        if (!intentionalCloseRef.current && !opts?.wasConnected) {
          statusRef.current = 'error';
          setStatus('error');
          setStatusDetail('Connection Failed');
          setErrorMsg(failureReason);
        }
        return false;
      } finally {
        guestFailoverInProgressRef.current = false;
      }
    },
    [clearTimers, scheduleRelayTick, stopKeepalive, syncConnectedPeersState]
  );

  const attachConnection = useCallback(
    (conn: PeerDataConnection, activeRole: 'host' | 'guest') => {
      const remotePid = conn.peer;
      if (activeRole === 'host') {
        const alreadyHave = connsRef.current.has(remotePid);
        const currentOpenCount = Array.from(connsRef.current.entries()).filter(
          ([pid, c]) => pid !== remotePid && c.open
        ).length + Array.from(relayGuestsRef.current.keys()).filter((pid) => pid !== remotePid).length;

        if (!alreadyHave && currentOpenCount >= MAX_REMOTE_PEERS) {
          const rejectRoomFull = () => {
            try {
              safeSendOverConn(conn, {
                type: 'room_full',
                reason: `Room "${roomIdRef.current}" is full (max ${MAX_COOP_PLAYERS} players).`,
              });
              window.setTimeout(() => {
                try {
                  conn.close();
                } catch {
                  // ignore
                }
              }, 120);
            } catch {
              try {
                conn.close();
              } catch {
                // ignore
              }
            }
          };
          if (conn.open) rejectRoomFull();
          else conn.on('open', rejectRoomFull);
          return;
        }
        const prevConn = connsRef.current.get(remotePid);
        if (prevConn && prevConn !== conn && prevConn.open) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          return;
        }
      } else {
        // Guest keeps a single connection to Host
        for (const [pid, existingConn] of connsRef.current.entries()) {
          if (existingConn !== conn && existingConn.open) {
            try {
              conn.close();
            } catch {
              // ignore
            }
            return;
          }
          if (pid !== remotePid && existingConn !== conn) {
            connsRef.current.delete(pid);
          }
        }
      }

      connsRef.current.set(remotePid, conn);
      let didOpen = false;

      const handleOpen = () => {
        if (connsRef.current.get(remotePid) !== conn || didOpen) return;
        didOpen = true;
        clearTimers();
        clearHostGraceTimer(remotePid);

        if (activeRole === 'host') {
          const assignedGuestRole = assignHostRoleForPeer(remotePid) ?? 'p2';
          relayGuestsRef.current.delete(remotePid);
          if (!relayGuestsRef.current.size) {
            relayActiveConnRef.current = false;
            transportRef.current = 'peerjs';
            setTransport('peerjs');
          }
          const peersNow = syncConnectedPeersState();
          statusRef.current = 'connected';
          setStatus('connected');
          setStatusDetail(`Connected (${peersNow.length + 1}/${MAX_COOP_PLAYERS} Party · P2P WebRTC)`);
          setErrorMsg(null);
          ensureWebRtcKeepalive();
          safeSendOverConn(conn, {
            type: 'role_assign',
            role: assignedGuestRole,
            targetPeerId: remotePid,
            hostPeerId: localPeerIdRef.current,
          });
          onConnectedRef.current?.('host', remotePid, assignedGuestRole);
        } else {
          relayActiveConnRef.current = false;
          transportRef.current = 'peerjs';
          setTransport('peerjs');
          peerRolesRef.current.set(remotePid, 'p1');
          syncConnectedPeersState();
          statusRef.current = 'connected';
          setStatus('connected');
          setStatusDetail('Connected (P2P WebRTC)');
          setErrorMsg(null);
          ensureWebRtcKeepalive();
          onConnectedRef.current?.('guest', remotePid, localRoleRef.current);
        }
      };

      if (conn.open) {
        handleOpen();
      } else {
        conn.on('open', handleOpen);
      }

      conn.on('data', (raw: unknown) => {
        lastPeerDataAtRef.current = Date.now();
        const msg = decodeIncomingWirePayload(raw, remotePid);
        if (!msg) return;
        if (msg.type === 'ping') {
          safeSendOverConn(conn, { type: 'pong', ts: msg.ts });
          return;
        }
        if (msg.type === 'pong') {
          return;
        }
        if (msg.type === 'room_full') {
          intentionalCloseRef.current = true;
          try {
            conn.close();
          } catch {
            // ignore
          }
          connsRef.current.clear();
          statusRef.current = 'error';
          setStatus('error');
          setStatusDetail('Room Full');
          setErrorMsg(msg.reason || 'Room is full (max 3 players).');
          return;
        }
        if (msg.type === 'role_assign' && activeRole === 'guest') {
          const prevRole = localRoleRef.current;
          localRoleRef.current = msg.role;
          setLocalRole(msg.role);
          if (prevRole !== msg.role) {
            onConnectedRef.current?.('guest', remotePid, msg.role);
          }
          return;
        }
        if (activeRole === 'host') {
          forwardFromHostToOtherGuests(remotePid, msg);
        }
        onMessageRef.current?.(msg, remotePid);
      });

      conn.on('close', () => {
        if (connsRef.current.get(remotePid) !== conn) return;
        connsRef.current.delete(remotePid);
        if (!hasAnyOpenWebRtcConn()) {
          stopKeepalive();
        }
        if (activeRole === 'guest' && transportRef.current === 'relay' && relayActiveConnRef.current) {
          return;
        }
        if (intentionalCloseRef.current) return;

        const prevMode = modeRef.current;
        if (prevMode === 'guest') {
          const targetRoom = roomIdRef.current;
          if (targetRoom) {
            void tryGuestRelayFallback(
              targetRoom,
              'PeerJS WebRTC closed unexpectedly.',
              { forceFailover: true, wasConnected: didOpen }
            ).then((recovered) => {
              if (recovered || intentionalCloseRef.current) return;
              setConnectedPeers([]);
              modeRef.current = 'solo';
              setMode('solo');
              localRoleRef.current = 'p1';
              setLocalRole('p1');
              statusRef.current = 'disconnected';
              setStatus('disconnected');
              setStatusDetail('Disconnected');
              setErrorMsg('Host disconnected. Switched to Solo Play.');
              onPeerDisconnectedRef.current?.('Host disconnected.', prevMode, {
                peerId: remotePid,
                role: 'p1',
                remainingCount: 0,
              });
            });
            return;
          }
          setConnectedPeers([]);
          modeRef.current = 'solo';
          setMode('solo');
          localRoleRef.current = 'p1';
          setLocalRole('p1');
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Host disconnected. Switched to Solo Play.');
          onPeerDisconnectedRef.current?.('Host disconnected.', prevMode, {
            peerId: remotePid,
            role: 'p1',
            remainingCount: 0,
          });
        } else if (prevMode === 'host') {
          const leavingRole = peerRolesRef.current.get(remotePid) ?? 'p2';
          if (relayTokenRef.current && relayRoomRef.current && didOpen) {
            clearHostGraceTimer(remotePid);
            scheduleRelayTick(80);
            const timerId = window.setTimeout(() => {
              hostGraceTimersRef.current.delete(remotePid);
              if (
                intentionalCloseRef.current ||
                relayGuestsRef.current.has(remotePid) ||
                connsRef.current.get(remotePid)?.open
              ) {
                return;
              }
              peerRolesRef.current.delete(remotePid);
              const peersNow = syncConnectedPeersState();
              if (peersNow.length === 0) {
                statusRef.current = 'disconnected';
                setStatus('disconnected');
                setStatusDetail('Disconnected');
                setErrorMsg(`${leavingRole.toUpperCase()} disconnected from the session.`);
              } else {
                setStatusDetail(`Connected (${peersNow.length + 1}/${MAX_COOP_PLAYERS} Party)`);
              }
              onPeerDisconnectedRef.current?.(
                `${leavingRole.toUpperCase()} disconnected.`,
                'host',
                { peerId: remotePid, role: leavingRole, remainingCount: peersNow.length }
              );
            }, 4500);
            hostGraceTimersRef.current.set(remotePid, timerId);
            return;
          }
          peerRolesRef.current.delete(remotePid);
          const peersNow = syncConnectedPeersState();
          if (peersNow.length === 0) {
            statusRef.current = 'disconnected';
            setStatus('disconnected');
            setStatusDetail('Disconnected');
            setErrorMsg(`${leavingRole.toUpperCase()} disconnected from the session.`);
          } else {
            setStatusDetail(`Connected (${peersNow.length + 1}/${MAX_COOP_PLAYERS} Party)`);
          }
          onPeerDisconnectedRef.current?.(
            `${leavingRole.toUpperCase()} disconnected.`,
            prevMode,
            { peerId: remotePid, role: leavingRole, remainingCount: peersNow.length }
          );
        }
      });

      conn.on('error', (err: any) => {
        if (intentionalCloseRef.current || transportRef.current === 'relay') return;
        const dcOpen = !conn.dataChannel || conn.dataChannel.readyState === 'open';
        if (didOpen && conn.open && dcOpen) {
          return;
        }
        const text = err?.message ? String(err.message) : 'Peer connection error.';
        if (activeRole === 'guest' && roomIdRef.current) {
          void tryGuestRelayFallback(
            roomIdRef.current,
            `WebRTC connection error: ${text}`,
            { forceFailover: didOpen, wasConnected: didOpen }
          );
          return;
        }
        if (!didOpen) {
          connsRef.current.delete(remotePid);
          peerRolesRef.current.delete(remotePid);
          const peersNow = syncConnectedPeersState();
          if (peersNow.length === 0) {
            setErrorMsg(text);
            statusRef.current = 'error';
            setStatus('error');
            setStatusDetail('Connection Error');
          }
        }
      });
    },
    [
      assignHostRoleForPeer,
      clearHostGraceTimer,
      clearTimers,
      decodeIncomingWirePayload,
      ensureWebRtcKeepalive,
      forwardFromHostToOtherGuests,
      hasAnyOpenWebRtcConn,
      safeSendOverConn,
      scheduleRelayTick,
      stopKeepalive,
      syncConnectedPeersState,
      tryGuestRelayFallback,
    ]
  );

  const hostGame = useCallback(() => {
    cleanupPeerResources();
    intentionalCloseRef.current = false;
    setErrorMsg(null);
    setTransport('peerjs');
    transportRef.current = 'peerjs';
    localRoleRef.current = 'p1';
    setLocalRole('p1');

    const hasPeerJs = typeof window.Peer === 'function';
    if (!hasPeerJs) {
      const fallbackId = generateShortRoomId();
      modeRef.current = 'host';
      setMode('host');
      setRoomId('');
      localPeerIdRef.current = `${fallbackId}:relay-p1`;
      setLocalPeerId(`${fallbackId}:relay-p1`);
      statusRef.current = 'connecting';
      setStatus('connecting');
      setStatusDetail('Opening co-op relay room...');
      void registerHostOnRelay(fallbackId).then((ok) => {
        if (intentionalCloseRef.current) return;
        if (ok) {
          transportRef.current = 'relay';
          setTransport('relay');
          roomIdRef.current = fallbackId;
          setRoomId(fallbackId);
          statusRef.current = 'waiting';
          setStatus('waiting');
          setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS} · Relay)...`);
        } else {
          statusRef.current = 'error';
          setStatus('error');
          setStatusDetail('Connection Error');
          setErrorMsg('PeerJS library failed to load and relay server was unreachable.');
        }
      });
      return;
    }

    const tryCreateHostPeer = (attempt: number) => {
      const candidateId = generateShortRoomId();
      modeRef.current = 'host';
      setMode('host');
      setRoomId('');
      statusRef.current = 'connecting';
      setStatus('connecting');
      setStatusDetail('Contacting PeerJS broker...');

      const peer = new window.Peer!(candidateId, {
        debug: 0,
        config: {
          iceServers: ICE_SERVERS,
          iceCandidatePoolSize: 6,
        },
      });
      peerRef.current = peer;

      connectTimerRef.current = window.setTimeout(() => {
        if (peerRef.current === peer && !peer.open && !intentionalCloseRef.current) {
          void registerHostOnRelay(candidateId).then((ok) => {
            if (intentionalCloseRef.current || peerRef.current !== peer) return;
            if (ok) {
              transportRef.current = 'relay';
              setTransport('relay');
              roomIdRef.current = candidateId;
              setRoomId(candidateId);
              statusRef.current = 'waiting';
              setStatus('waiting');
              setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS} · Relay)...`);
            } else {
              statusRef.current = 'error';
              setStatus('error');
              setStatusDetail('Connection Error');
              setErrorMsg('Could not reach signaling server to allocate a Room ID.');
            }
          });
        }
      }, 9000);

      peer.on('open', (id: string) => {
        if (peerRef.current !== peer) return;
        clearTimers();
        roomIdRef.current = id;
        localPeerIdRef.current = id;
        setRoomId(id);
        setLocalPeerId(id);
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS})...`);
        setErrorMsg(null);
        void registerHostOnRelay(id);
      });

      peer.on('connection', (incomingConn: PeerDataConnection) => {
        if (peerRef.current !== peer) return;
        setStatusDetail('Incoming connection from teammate...');
        attachConnection(incomingConn, 'host');
      });

      peer.on('disconnected', () => {
        if (intentionalCloseRef.current || peerRef.current !== peer) return;
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      });

      peer.on('error', (err: any) => {
        clearTimers();
        if (intentionalCloseRef.current || peerRef.current !== peer) return;
        const errType = String(err?.type ?? '');
        if (errType === 'unavailable-id' && attempt < 3) {
          try {
            peer.destroy();
          } catch {
            // ignore
          }
          tryCreateHostPeer(attempt + 1);
          return;
        }
        if (statusRef.current === 'connected') return;
        void registerHostOnRelay(candidateId).then((ok) => {
          if (intentionalCloseRef.current) return;
          if (ok) {
            transportRef.current = 'relay';
            setTransport('relay');
            roomIdRef.current = candidateId;
            setRoomId(candidateId);
            statusRef.current = 'waiting';
            setStatus('waiting');
            setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS} · Relay)...`);
            return;
          }
          statusRef.current = 'error';
          setStatus('error');
          setStatusDetail('Connection Error');
          setErrorMsg(
            err?.message
              ? String(err.message)
              : 'Unable to host P2P room. Try again or Play Solo.'
          );
        });
      });
    };

    tryCreateHostPeer(0);
  }, [attachConnection, cleanupPeerResources, clearTimers, registerHostOnRelay]);

  const joinGame = useCallback(
    (rawRoomId: string) => {
      const targetId = normalizeRoomIdInput(rawRoomId);
      if (!targetId) {
        statusRef.current = 'error';
        setStatus('error');
        setStatusDetail('Invalid Room ID');
        setErrorMsg('Enter the Host Room ID (e.g. game-7K4M or 7K4M).');
        return;
      }

      cleanupPeerResources();
      intentionalCloseRef.current = false;
      modeRef.current = 'guest';
      setMode('guest');
      localRoleRef.current = 'p2';
      setLocalRole('p2');
      roomIdRef.current = targetId;
      setRoomId(targetId);
      statusRef.current = 'connecting';
      setStatus('connecting');
      setStatusDetail('Contacting PeerJS broker...');
      setErrorMsg(null);
      setTransport('peerjs');
      transportRef.current = 'peerjs';

      if (typeof window.Peer !== 'function') {
        void tryGuestRelayFallback(targetId, 'PeerJS script failed to load.');
        return;
      }

      const peer = new window.Peer!(undefined, {
        debug: 0,
        config: {
          iceServers: ICE_SERVERS,
          iceCandidatePoolSize: 6,
        },
      });
      peerRef.current = peer;

      connectTimerRef.current = window.setTimeout(() => {
        if (
          peerRef.current === peer &&
          !hasAnyOpenWebRtcConn() &&
          !intentionalCloseRef.current
        ) {
          void tryGuestRelayFallback(
            targetId,
            `Timed out connecting to ${targetId}. Verify the Room ID and make sure the Host is open and waiting.`
          );
        }
      }, 9500);

      peer.on('open', (id: string) => {
        if (peerRef.current !== peer || intentionalCloseRef.current) return;
        if (id) {
          localPeerIdRef.current = id;
          setLocalPeerId(id);
        }
        setStatusDetail(`Found broker — negotiating tunnel with ${targetId}...`);

        const conn = peer.connect(targetId, {
          reliable: true,
          serialization: 'json',
        });

        conn.on('iceStateChanged', (iceState: RTCIceConnectionState) => {
          if (peerRef.current !== peer || connsRef.current.get(conn.peer) !== conn) return;
          if (!conn.open) {
            if (iceState === 'checking') {
              setStatusDetail(`Negotiating P2P WebRTC with ${targetId}...`);
            } else if (iceState === 'failed') {
              clearTimers();
              void tryGuestRelayFallback(
                targetId,
                `WebRTC NAT traversal to ${targetId} failed.`
              );
            }
          } else if (iceState === 'failed') {
            void tryGuestRelayFallback(
              targetId,
              'WebRTC path interrupted.',
              { forceFailover: true, wasConnected: true }
            );
          }
        });

        iceFallbackTimerRef.current = window.setTimeout(() => {
          if (
            peerRef.current === peer &&
            connsRef.current.get(conn.peer) === conn &&
            !conn.open &&
            !intentionalCloseRef.current
          ) {
            void tryGuestRelayFallback(
              targetId,
              `P2P tunnel to ${targetId} timed out (strict Wi-Fi/NAT firewall or Host went inactive).`
            );
          }
        }, 6500);

        attachConnection(conn, 'guest');
      });

      peer.on('error', (err: any) => {
        clearTimers();
        if (intentionalCloseRef.current || peerRef.current !== peer) return;
        if (statusRef.current === 'connected') return;
        const errType = String(err?.type ?? '');
        const reason =
          errType === 'peer-unavailable'
            ? `Room "${targetId}" was not found on PeerJS or Host went offline.`
            : err?.message
              ? String(err.message)
              : `Failed to join "${targetId}".`;
        void tryGuestRelayFallback(targetId, reason);
      });
    },
    [attachConnection, cleanupPeerResources, clearTimers, hasAnyOpenWebRtcConn, tryGuestRelayFallback]
  );

  const retryJoin = useCallback(() => {
    if (roomIdRef.current) {
      joinGame(roomIdRef.current);
    }
  }, [joinGame]);

  const playSolo = useCallback(() => {
    cleanupPeerResources();
    modeRef.current = 'solo';
    setMode('solo');
    localRoleRef.current = 'p1';
    setLocalRole('p1');
    statusRef.current = 'idle';
    setStatus('idle');
    setStatusDetail('');
    setTransport('peerjs');
    transportRef.current = 'peerjs';
    roomIdRef.current = '';
    setRoomId('');
    setErrorMsg(null);
    setCopied(false);
  }, [cleanupPeerResources]);

  const send = useCallback(
    (msg: PeerWireMessage, targetPeerId?: string): boolean => {
      if (modeRef.current === 'guest') {
        if (
          transportRef.current === 'relay' &&
          relayActiveConnRef.current &&
          relayTokenRef.current
        ) {
          enqueueRelayMessage(msg, targetPeerId);
          return true;
        }
        const conn = getPrimaryWebRtcConn();
        if (!conn || !conn.open) return false;
        return safeSendOverConn(conn, msg);
      }

      if (modeRef.current === 'host') {
        let sentAny = false;
        if (targetPeerId) {
          const directConn = connsRef.current.get(targetPeerId);
          if (directConn?.open) {
            sentAny = safeSendOverConn(directConn, msg);
          } else if (relayGuestsRef.current.has(targetPeerId) && relayTokenRef.current) {
            enqueueRelayMessage(msg, targetPeerId);
            sentAny = true;
          }
          return sentAny;
        }

        for (const conn of connsRef.current.values()) {
          if (conn.open && safeSendOverConn(conn, msg)) {
            sentAny = true;
          }
        }
        if (relayTokenRef.current && relayGuestsRef.current.size > 0) {
          for (const relayPeerId of relayGuestsRef.current.keys()) {
            const hasOpenWebRtc = Boolean(connsRef.current.get(relayPeerId)?.open);
            if (!hasOpenWebRtc) {
              enqueueRelayMessage(msg, relayPeerId);
              sentAny = true;
            }
          }
        }
        return sentAny;
      }

      return false;
    },
    [enqueueRelayMessage, getPrimaryWebRtcConn, safeSendOverConn]
  );

  const copyRoomId = useCallback(async () => {
    if (!roomId) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomId);
      } else {
        const ta = document.createElement('textarea');
        ta.value = roomId;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }, [roomId]);

  const resumeWaitingAfterDisconnect = useCallback(() => {
    const remainingPeers = syncConnectedPeersState();
    if (modeRef.current === 'host') {
      if (remainingPeers.length > 0) {
        statusRef.current = 'connected';
        setStatus('connected');
        setStatusDetail(`Connected (${remainingPeers.length + 1}/${MAX_COOP_PLAYERS} Party)`);
        setErrorMsg(null);
        return;
      }
      relayActiveConnRef.current = false;
      if (peerRef.current && !peerRef.current.destroyed) {
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS})...`);
        setErrorMsg(null);
      } else if (relayTokenRef.current && relayRoomRef.current) {
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail(`Waiting for Players (1/${MAX_COOP_PLAYERS} · Relay)...`);
        setErrorMsg(null);
      } else {
        playSolo();
      }
    } else {
      playSolo();
    }
  }, [playSolo, syncConnectedPeersState]);

  const connectedPeerId = connectedPeers[0]?.peerId ?? null;

  return {
    mode,
    status,
    statusDetail,
    transport,
    roomId,
    errorMsg,
    copied,
    localRole,
    localPeerId,
    connectedPeerId,
    connectedPeers,
    maxPlayers: MAX_COOP_PLAYERS,
    isConnected: status === 'connected',
    hostGame,
    joinGame,
    retryJoin,
    playSolo,
    send,
    copyRoomId,
    resumeWaitingAfterDisconnect,
  };
}
