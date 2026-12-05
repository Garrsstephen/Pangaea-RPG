export interface PeerDataConnection {
  readonly peer: string;
  readonly open: boolean;
  readonly peerConnection?: RTCPeerConnection;
  readonly dataChannel?: RTCDataChannel;
  send: (data: unknown) => void;
  close: () => void;
  on: (event: string, listener: (...args: any[]) => void) => void;
  off?: (event: string, listener: (...args: any[]) => void) => void;
}

export interface PeerInstance {
  readonly id: string;
  readonly open: boolean;
  readonly destroyed: boolean;
  readonly disconnected: boolean;
  connect: (id: string, options?: { reliable?: boolean; serialization?: string }) => PeerDataConnection;
  disconnect: () => void;
  reconnect: () => void;
  destroy: () => void;
  on: (event: string, listener: (...args: any[]) => void) => void;
  off?: (event: string, listener: (...args: any[]) => void) => void;
}

export interface PeerConstructor {
  new (id?: string, options?: Record<string, unknown>): PeerInstance;
}

declare global {
  interface Window {
    Peer?: PeerConstructor;
  }
}

export {};
