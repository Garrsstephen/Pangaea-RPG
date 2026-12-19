import { useCallback, useEffect, useRef, useState } from 'react';
import type { PeerDataConnection, PeerInstance } from '../types/peerjs';
import type {
  MultiplayerMode,
  MultiplayerStatus,
  PeerWireMessage,
} from '../types/multiplayer';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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

export type MultiplayerTransport = 'peerjs' | 'relay';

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
  onMessage?: (msg: PeerWireMessage) => void;
  onConnected?: (mode: 'host' | 'guest') => void;
  onPeerDisconnected?: (reason: string, prevMode: MultiplayerMode) => void;
}

export function useMultiplayerPeer(options: UseMultiplayerPeerOptions = {}) {
  const [mode, setMode] = useState<MultiplayerMode>('solo');
  const [status, setStatus] = useState<MultiplayerStatus>('idle');
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [transport, setTransport] = useState<MultiplayerTransport>('peerjs');
  const [roomId, setRoomId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [connectedPeerId, setConnectedPeerId] = useState<string | null>(null);
  const [localPeerId, setLocalPeerId] = useState<string>(() => `local-${Math.random().toString(36).slice(2, 8)}`);

  const modeRef = useRef<MultiplayerMode>('solo');
  modeRef.current = mode;
  const statusRef = useRef<MultiplayerStatus>('idle');
  statusRef.current = status;
  const roomIdRef = useRef<string>('');
  roomIdRef.current = roomId;
  const transportRef = useRef<MultiplayerTransport>('peerjs');
  transportRef.current = transport;

  const peerRef = useRef<PeerInstance | null>(null);
  const connRef = useRef<PeerDataConnection | null>(null);
  const connectTimerRef = useRef<number | null>(null);
  const iceFallbackTimerRef = useRef<number | null>(null);
  const keepaliveTimerRef = useRef<number | null>(null);
  const hostDisconnectGraceTimerRef = useRef<number | null>(null);
  const lastPeerDataAtRef = useRef<number>(0);
  const guestFailoverInProgressRef = useRef<boolean>(false);

  // Wire chunking state for WebRTC PeerJS JSON channel
  const nextChunkIdRef = useRef<number>(1);
  const chunkBuffersRef = useRef<
    Map<number, { total: number; parts: Array<string | undefined>; received: number; createdAt: number }>
  >(new Map());
  const textEncoderRef = useRef<TextEncoder | null>(null);

  // Fallback HTTPS relay state (auto-activated if strict NAT blocks or drops PeerJS WebRTC)
  const relayTokenRef = useRef<string | null>(null);
  const relayRoleRef = useRef<'host' | 'guest' | null>(null);
  const relayRoomRef = useRef<string>('');
  const relaySinceSeqRef = useRef<number>(0);
  const relayOutboxRef = useRef<PeerWireMessage[]>([]);
  const relayPollTimerRef = useRef<number | null>(null);
  const relayInFlightRef = useRef<boolean>(false);
  const relayActiveConnRef = useRef<boolean>(false);

  const onMessageRef = useRef(options.onMessage);
  onMessageRef.current = options.onMessage;
  const onConnectedRef = useRef(options.onConnected);
  onConnectedRef.current = options.onConnected;
  const onPeerDisconnectedRef = useRef(options.onPeerDisconnected);
  onPeerDisconnectedRef.current = options.onPeerDisconnected;
  const intentionalCloseRef = useRef(false);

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

  const clearHostGraceTimer = useCallback(() => {
    if (hostDisconnectGraceTimerRef.current !== null) {
      window.clearTimeout(hostDisconnectGraceTimerRef.current);
      hostDisconnectGraceTimerRef.current = null;
    }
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
    if (connRef.current) {
      try {
        connRef.current.close();
      } catch {
        // Ignore close errors
      }
      connRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore destroy errors
      }
      peerRef.current = null;
    }
    setConnectedPeerId(null);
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

  const decodeIncomingWirePayload = useCallback(
    (raw: unknown): PeerWireMessage | null => {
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
        // Prune stale incomplete chunk assemblies (>15s old)
        if (chunkBuffersRef.current.size > 12) {
          for (const [k, entry] of chunkBuffersRef.current.entries()) {
            if (now - entry.createdAt > 15000) chunkBuffersRef.current.delete(k);
          }
        }
        let entry = chunkBuffersRef.current.get(maybeChunk.id);
        if (!entry || entry.total !== maybeChunk.total) {
          entry = {
            total: maybeChunk.total,
            parts: new Array<string | undefined>(maybeChunk.total),
            received: 0,
            createdAt: now,
          };
          chunkBuffersRef.current.set(maybeChunk.id, entry);
        }
        if (entry.parts[maybeChunk.idx] === undefined) {
          entry.parts[maybeChunk.idx] = maybeChunk.data;
          entry.received += 1;
        }
        if (entry.received < entry.total) {
          return null;
        }
        chunkBuffersRef.current.delete(maybeChunk.id);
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

  const startWebRtcKeepalive = useCallback(
    (conn: PeerDataConnection) => {
      stopKeepalive();
      lastPeerDataAtRef.current = Date.now();
      keepaliveTimerRef.current = window.setInterval(() => {
        if (connRef.current !== conn || !conn.open || transportRef.current !== 'peerjs') {
          stopKeepalive();
          return;
        }
        safeSendOverConn(conn, { type: 'ping', ts: Date.now() });
      }, 4000);
    },
    [safeSendOverConn, stopKeepalive]
  );

  runRelayTickRef.current = () => {
    const room = relayRoomRef.current;
    const role = relayRoleRef.current;
    const token = relayTokenRef.current;
    if (!room || !role || !token || intentionalCloseRef.current) return;
    if (relayInFlightRef.current) {
      scheduleRelayTick(70);
      return;
    }

    // While Host has an active direct PeerJS connection, keep relay registration warm slowly (3.5s)
    const usingDirectWebRtc =
      transportRef.current === 'peerjs' && Boolean(connRef.current?.open);
    if (usingDirectWebRtc) {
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
          const raw = env.msg as { type?: unknown } | null;
          if (!raw || typeof raw !== 'object') continue;
          if (raw.type === '__relay_peer_joined' && role === 'host') {
            clearHostGraceTimer();
            stopKeepalive();
            relayActiveConnRef.current = true;
            transportRef.current = 'relay';
            setTransport('relay');
            if (connRef.current) {
              const oldConn = connRef.current;
              connRef.current = null;
              try {
                oldConn.close();
              } catch {
                // ignore
              }
            }
            statusRef.current = 'connected';
            setStatus('connected');
            setStatusDetail('Connected (HTTPS Relay)');
            setErrorMsg(null);
            setConnectedPeerId(`${room}:relay-p2`);
            onConnectedRef.current?.('host');
          } else if (raw.type === '__relay_peer_left' && role === 'host') {
            if (transportRef.current === 'relay' && relayActiveConnRef.current) {
              relayActiveConnRef.current = false;
              setConnectedPeerId(null);
              statusRef.current = 'disconnected';
              setStatus('disconnected');
              setStatusDetail('Disconnected');
              setErrorMsg('Player 2 disconnected from the session.');
              onPeerDisconnectedRef.current?.('Player 2 disconnected.', 'host');
            }
          } else if (typeof raw.type === 'string') {
            if (raw.type === 'ping' || raw.type === 'pong') continue;
            clearHostGraceTimer();
            if (transportRef.current !== 'relay') {
              relayActiveConnRef.current = true;
              transportRef.current = 'relay';
              setTransport('relay');
              statusRef.current = 'connected';
              setStatus('connected');
              setStatusDetail('Connected (HTTPS Relay)');
            }
            onMessageRef.current?.(raw as PeerWireMessage);
          }
        }

        if (transportRef.current === 'relay' && relayActiveConnRef.current && data.peerAlive === false) {
          relayActiveConnRef.current = false;
          setConnectedPeerId(null);
          if (role === 'host') {
            statusRef.current = 'disconnected';
            setStatus('disconnected');
            setStatusDetail('Disconnected');
            setErrorMsg('Player 2 disconnected from the session.');
            onPeerDisconnectedRef.current?.('Player 2 disconnected.', 'host');
          } else {
            modeRef.current = 'solo';
            setMode('solo');
            statusRef.current = 'disconnected';
            setStatus('disconnected');
            setStatusDetail('Disconnected');
            setErrorMsg('Host disconnected. Switched to Solo Play.');
            onPeerDisconnectedRef.current?.('Host disconnected.', 'guest');
          }
          return;
        }
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.message === '__room_closed__' && !intentionalCloseRef.current) {
          const prevRole = modeRef.current;
          relayActiveConnRef.current = false;
          setMode(prevRole === 'host' ? 'host' : 'solo');
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Host closed the room.');
          onPeerDisconnectedRef.current?.('Host closed the room.', prevRole);
        }
      })
      .finally(() => {
        relayInFlightRef.current = false;
        if (!intentionalCloseRef.current && relayTokenRef.current === token) {
          const hasQueued = relayOutboxRef.current.length > 0;
          const isHostInGrace = hostDisconnectGraceTimerRef.current !== null;
          const nextDelay = isHostInGrace
            ? 200
            : transportRef.current === 'relay' && relayActiveConnRef.current
              ? hasQueued
                ? 25
                : 110
              : usingDirectWebRtc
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
          body: JSON.stringify({ roomId: confirmedRoomId }),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as { ok?: boolean; roomId?: string; token?: string };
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
          }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          roomId?: string;
          token?: string;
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

        // Destroy stalled/dropped PeerJS WebRTC handle cleanly now that relay succeeded
        clearTimers();
        stopKeepalive();
        relayActiveConnRef.current = true;
        transportRef.current = 'relay';
        setTransport('relay');

        if (connRef.current) {
          const oldConn = connRef.current;
          connRef.current = null;
          try {
            oldConn.close();
          } catch {
            // ignore
          }
        }
        if (peerRef.current) {
          const oldPeer = peerRef.current;
          peerRef.current = null;
          try {
            oldPeer.destroy();
          } catch {
            // ignore
          }
        }

        relayRoomRef.current = targetId;
        relayRoleRef.current = 'guest';
        relayTokenRef.current = data.token;
        relaySinceSeqRef.current = 0;
        roomIdRef.current = targetId;
        setRoomId(targetId);
        statusRef.current = 'connected';
        setStatus('connected');
        setStatusDetail('Connected (HTTPS Relay)');
        setErrorMsg(null);
        setLocalPeerId(`${targetId}:relay-p2`);
        setConnectedPeerId(`${targetId}:relay-p1`);
        onConnectedRef.current?.('guest');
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
    [clearTimers, scheduleRelayTick, stopKeepalive]
  );

  const attachConnection = useCallback(
    (conn: PeerDataConnection, activeRole: 'host' | 'guest') => {
      if (connRef.current && connRef.current !== conn) {
        if (connRef.current.open) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          return;
        }
      }
      connRef.current = conn;
      chunkBuffersRef.current.clear();
      let didOpen = false;

      const handleOpen = () => {
        if (connRef.current !== conn || didOpen) return;
        didOpen = true;
        clearTimers();
        clearHostGraceTimer();
        relayActiveConnRef.current = false;
        transportRef.current = 'peerjs';
        setTransport('peerjs');
        statusRef.current = 'connected';
        setStatus('connected');
        setStatusDetail('Connected (P2P WebRTC)');
        setErrorMsg(null);
        setConnectedPeerId(conn.peer);
        startWebRtcKeepalive(conn);
        onConnectedRef.current?.(activeRole);
      };

      if (conn.open) {
        handleOpen();
      } else {
        conn.on('open', handleOpen);
      }

      conn.on('data', (raw: unknown) => {
        lastPeerDataAtRef.current = Date.now();
        const msg = decodeIncomingWirePayload(raw);
        if (!msg) return;
        if (msg.type === 'ping') {
          safeSendOverConn(conn, { type: 'pong', ts: msg.ts });
          return;
        }
        if (msg.type === 'pong') {
          return;
        }
        onMessageRef.current?.(msg);
      });

      conn.on('close', () => {
        if (connRef.current !== conn) return;
        connRef.current = null;
        stopKeepalive();
        if (transportRef.current === 'relay' && relayActiveConnRef.current) {
          return;
        }
        if (intentionalCloseRef.current) return;

        const prevRole = modeRef.current;
        if (prevRole === 'guest') {
          const targetRoom = roomIdRef.current;
          if (targetRoom) {
            void tryGuestRelayFallback(
              targetRoom,
              'PeerJS WebRTC closed unexpectedly.',
              { forceFailover: true, wasConnected: didOpen }
            ).then((recovered) => {
              if (recovered || intentionalCloseRef.current) return;
              setConnectedPeerId(null);
              modeRef.current = 'solo';
              setMode('solo');
              statusRef.current = 'disconnected';
              setStatus('disconnected');
              setStatusDetail('Disconnected');
              setErrorMsg('Host disconnected. Switched to Solo Play.');
              onPeerDisconnectedRef.current?.('Host disconnected.', prevRole);
            });
            return;
          }
          setConnectedPeerId(null);
          modeRef.current = 'solo';
          setMode('solo');
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Host disconnected. Switched to Solo Play.');
          onPeerDisconnectedRef.current?.('Host disconnected.', prevRole);
        } else if (prevRole === 'host') {
          if (relayTokenRef.current && relayRoomRef.current && didOpen) {
            setStatusDetail('Stabilizing connection (relay)...');
            clearHostGraceTimer();
            scheduleRelayTick(80);
            hostDisconnectGraceTimerRef.current = window.setTimeout(() => {
              hostDisconnectGraceTimerRef.current = null;
              if (
                intentionalCloseRef.current ||
                (transportRef.current === 'relay' && relayActiveConnRef.current) ||
                connRef.current?.open
              ) {
                return;
              }
              setConnectedPeerId(null);
              statusRef.current = 'disconnected';
              setStatus('disconnected');
              setStatusDetail('Disconnected');
              setErrorMsg('Player 2 disconnected from the session.');
              onPeerDisconnectedRef.current?.('Player 2 disconnected.', 'host');
            }, 4500);
            return;
          }
          setConnectedPeerId(null);
          statusRef.current = 'disconnected';
          setStatus('disconnected');
          setStatusDetail('Disconnected');
          setErrorMsg('Player 2 disconnected from the session.');
          onPeerDisconnectedRef.current?.('Player 2 disconnected.', prevRole);
        }
      });

      conn.on('error', (err: any) => {
        if (intentionalCloseRef.current || transportRef.current === 'relay') return;
        // Ignore non-fatal DataConnection errors if the channel is still open and healthy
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
          setErrorMsg(text);
          statusRef.current = 'error';
          setStatus('error');
          setStatusDetail('Connection Error');
        }
      });
    },
    [
      clearHostGraceTimer,
      clearTimers,
      decodeIncomingWirePayload,
      safeSendOverConn,
      scheduleRelayTick,
      startWebRtcKeepalive,
      stopKeepalive,
      tryGuestRelayFallback,
    ]
  );

  const hostGame = useCallback(() => {
    cleanupPeerResources();
    intentionalCloseRef.current = false;
    setErrorMsg(null);
    setTransport('peerjs');
    transportRef.current = 'peerjs';

    const hasPeerJs = typeof window.Peer === 'function';
    if (!hasPeerJs) {
      const fallbackId = generateShortRoomId();
      modeRef.current = 'host';
      setMode('host');
      setRoomId('');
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
          setStatusDetail('Waiting for Player 2 (Relay)...');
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
              setStatusDetail('Waiting for Player 2 (Relay)...');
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
        setRoomId(id);
        setLocalPeerId(id);
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail('Waiting for Player 2...');
        setErrorMsg(null);
        void registerHostOnRelay(id);
      });

      peer.on('connection', (incomingConn: PeerDataConnection) => {
        if (peerRef.current !== peer) return;
        setStatusDetail('Incoming connection from Player 2...');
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
            setStatusDetail('Waiting for Player 2 (Relay)...');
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
          (!connRef.current || !connRef.current.open) &&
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
        if (id) setLocalPeerId(id);
        setStatusDetail(`Found broker — negotiating tunnel with ${targetId}...`);

        const conn = peer.connect(targetId, {
          reliable: true,
          serialization: 'json',
        });

        conn.on('iceStateChanged', (iceState: RTCIceConnectionState) => {
          if (peerRef.current !== peer || connRef.current !== conn) return;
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
            connRef.current === conn &&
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
    [attachConnection, cleanupPeerResources, clearTimers, tryGuestRelayFallback]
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
    (msg: PeerWireMessage): boolean => {
      if (
        transportRef.current === 'relay' &&
        relayActiveConnRef.current &&
        relayTokenRef.current
      ) {
        if (
          msg.type === 'world_snap' ||
          msg.type === 'player_pos' ||
          msg.type === 'guest_pos'
        ) {
          const idx = relayOutboxRef.current.findIndex((m) => m.type === msg.type);
          if (idx !== -1) {
            relayOutboxRef.current[idx] = msg;
          } else {
            relayOutboxRef.current.push(msg);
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
              m.payload.ownerPeerId === msg.payload.ownerPeerId
          );
          if (idx !== -1) {
            relayOutboxRef.current[idx] = msg;
          } else {
            relayOutboxRef.current.push(msg);
          }
          if (!relayInFlightRef.current) {
            scheduleRelayTick(20);
          }
        } else {
          relayOutboxRef.current.push(msg);
          if (!relayInFlightRef.current) {
            scheduleRelayTick(10);
          }
        }
        return true;
      }

      const conn = connRef.current;
      if (!conn || !conn.open) return false;
      return safeSendOverConn(conn, msg);
    },
    [safeSendOverConn, scheduleRelayTick]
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
    relayActiveConnRef.current = false;
    if (modeRef.current === 'host') {
      if (peerRef.current && !peerRef.current.destroyed) {
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail('Waiting for Player 2...');
        setErrorMsg(null);
      } else if (relayTokenRef.current && relayRoomRef.current) {
        statusRef.current = 'waiting';
        setStatus('waiting');
        setStatusDetail('Waiting for Player 2 (Relay)...');
        setErrorMsg(null);
      } else {
        playSolo();
      }
    } else {
      playSolo();
    }
  }, [playSolo]);

  return {
    mode,
    status,
    statusDetail,
    transport,
    roomId,
    errorMsg,
    copied,
    localPeerId,
    connectedPeerId,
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
