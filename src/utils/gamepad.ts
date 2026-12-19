import { useEffect, useState } from 'react';

export const GP_BUTTON = {
  A: 0, // Cross / Bottom face
  B: 1, // Circle / Right face
  X: 2, // Square / Left face
  Y: 3, // Triangle / Top face
  LB: 4, // L1
  RB: 5, // R1
  LT: 6, // L2
  RT: 7, // R2
  SELECT: 8, // Back / Share / View
  START: 9, // Menu / Options
  LS: 10, // Left Stick Click
  RS: 11, // Right Stick Click
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

export type GamepadDirection = 'up' | 'down' | 'left' | 'right';

const RUMBLE_PREF_KEY = 'ancient_atlas_gamepad_rumble';

export function isGamepadApiSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';
}

export function getGamepadRumbleEnabled(): boolean {
  try {
    const raw = localStorage.getItem(RUMBLE_PREF_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function setGamepadRumbleEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(RUMBLE_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota / private mode issues
  }
  notifyGamepadListeners();
}

export function getActiveGamepads(): Gamepad[] {
  if (!isGamepadApiSupported()) return [];
  try {
    const pads = navigator.getGamepads();
    const active: Gamepad[] = [];
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      if (gp && gp.connected) active.push(gp);
    }
    return active;
  } catch {
    return [];
  }
}

export function getConnectedGamepadInfo(): {
  connected: boolean;
  name: string | null;
  supportsRumble: boolean;
} {
  const pads = getActiveGamepads();
  if (pads.length === 0) {
    return { connected: false, name: null, supportsRumble: false };
  }
  const primary = pads[0];
  const anyPad = primary as Gamepad & {
    vibrationActuator?: { playEffect?: unknown };
    hapticActuators?: { pulse?: unknown }[];
  };
  const supportsRumble = Boolean(
    typeof anyPad.vibrationActuator?.playEffect === 'function' ||
      (Array.isArray(anyPad.hapticActuators) && typeof anyPad.hapticActuators[0]?.pulse === 'function')
  );
  return {
    connected: true,
    name: primary.id || 'Standard Gamepad',
    supportsRumble,
  };
}

const listeners = new Set<() => void>();

function notifyGamepadListeners() {
  for (const cb of listeners) {
    cb();
  }
}

let globalWindowBound = false;
function ensureGlobalWindowListeners() {
  if (globalWindowBound || typeof window === 'undefined') return;
  globalWindowBound = true;
  window.addEventListener('gamepadconnected', notifyGamepadListeners);
  window.addEventListener('gamepaddisconnected', notifyGamepadListeners);
}

export function useConnectedGamepad() {
  const [info, setInfo] = useState(() => getConnectedGamepadInfo());
  const [rumbleEnabled, setRumbleEnabledState] = useState(() => getGamepadRumbleEnabled());

  useEffect(() => {
    ensureGlobalWindowListeners();
    const sync = () => {
      setInfo(getConnectedGamepadInfo());
      setRumbleEnabledState(getGamepadRumbleEnabled());
    };
    listeners.add(sync);
    // Poll lightly in case a browser exposes an already-connected pad lazily on interaction
    const pollId = window.setInterval(() => {
      const next = getConnectedGamepadInfo();
      setInfo((prev) =>
        prev.connected === next.connected &&
        prev.name === next.name &&
        prev.supportsRumble === next.supportsRumble
          ? prev
          : next
      );
    }, 1500);
    return () => {
      listeners.delete(sync);
      window.clearInterval(pollId);
    };
  }, []);

  return {
    ...info,
    rumbleEnabled,
    setRumbleEnabled: (val: boolean) => {
      setGamepadRumbleEnabled(val);
      setRumbleEnabledState(val);
    },
  };
}

export interface RumbleOptions {
  durationMs?: number;
  strongMagnitude?: number;
  weakMagnitude?: number;
}

export function triggerGamepadRumble({
  durationMs = 180,
  strongMagnitude = 0.65,
  weakMagnitude = 0.45,
}: RumbleOptions = {}): boolean {
  if (!getGamepadRumbleEnabled()) return false;
  const pads = getActiveGamepads();
  if (pads.length === 0) return false;

  const clampedDuration = Math.max(20, Math.min(2000, Math.round(durationMs)));
  const strong = Math.max(0, Math.min(1, strongMagnitude));
  const weak = Math.max(0, Math.min(1, weakMagnitude));
  let triggered = false;

  for (const gp of pads) {
    const ext = gp as Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: {
            startDelay: number;
            duration: number;
            weakMagnitude: number;
            strongMagnitude: number;
          }
        ) => Promise<string>;
      };
      hapticActuators?: { pulse?: (value: number, duration: number) => Promise<boolean> }[];
    };

    try {
      if (typeof ext.vibrationActuator?.playEffect === 'function') {
        ext.vibrationActuator
          .playEffect('dual-rumble', {
            startDelay: 0,
            duration: clampedDuration,
            weakMagnitude: weak,
            strongMagnitude: strong,
          })
          .catch(() => {});
        triggered = true;
      } else if (
        Array.isArray(ext.hapticActuators) &&
        typeof ext.hapticActuators[0]?.pulse === 'function'
      ) {
        ext.hapticActuators[0].pulse(Math.max(strong, weak), clampedDuration).catch(() => {});
        triggered = true;
      }
    } catch {
      // Gracefully ignore unsupported haptics implementations
    }
  }
  return triggered;
}

export function triggerSynergyRumble(level: 'standard' | 'high' | 'critical' = 'high'): void {
  if (level === 'critical') {
    triggerGamepadRumble({ durationMs: 260, strongMagnitude: 1.0, weakMagnitude: 0.85 });
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        triggerGamepadRumble({ durationMs: 140, strongMagnitude: 0.55, weakMagnitude: 0.7 });
      }, 160);
    }
    return;
  }
  if (level === 'high') {
    triggerGamepadRumble({ durationMs: 210, strongMagnitude: 0.85, weakMagnitude: 0.65 });
    return;
  }
  triggerGamepadRumble({ durationMs: 140, strongMagnitude: 0.5, weakMagnitude: 0.35 });
}

export function isGamepadButtonPressed(gp: Gamepad, index: number): boolean {
  const btn = gp.buttons[index];
  if (!btn) return false;
  return Boolean(btn.pressed || btn.value > 0.45);
}

export function readStickVector(
  gp: Gamepad,
  axisXIndex = 0,
  axisYIndex = 1,
  deadzone = 0.22
): { dx: number; dy: number } {
  const rawX = gp.axes[axisXIndex] ?? 0;
  const rawY = gp.axes[axisYIndex] ?? 0;
  const mag = Math.hypot(rawX, rawY);
  if (mag < deadzone) return { dx: 0, dy: 0 };
  const clamped = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return {
    dx: (rawX / mag) * clamped,
    dy: (rawY / mag) * clamped,
  };
}

export const GAMEPAD_MENU_AXIS_DEADZONE = 0.35;
export const GAMEPAD_MENU_INITIAL_DELAY_MS = 380;
export const GAMEPAD_MENU_REPEAT_DELAY_MS = 240;

export function readGamepadMenuDirection(gp: Gamepad): GamepadDirection | null {
  if (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_UP)) return 'up';
  if (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_DOWN)) return 'down';
  if (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_LEFT)) return 'left';
  if (isGamepadButtonPressed(gp, GP_BUTTON.DPAD_RIGHT)) return 'right';

  const rawX = typeof gp.axes[0] === 'number' && Number.isFinite(gp.axes[0]) ? gp.axes[0] : 0;
  const rawY = typeof gp.axes[1] === 'number' && Number.isFinite(gp.axes[1]) ? gp.axes[1] : 0;
  const ax = Math.abs(rawX) > GAMEPAD_MENU_AXIS_DEADZONE ? rawX : 0;
  const ay = Math.abs(rawY) > GAMEPAD_MENU_AXIS_DEADZONE ? rawY : 0;
  if (ax === 0 && ay === 0) return null;
  if (Math.abs(ax) >= Math.abs(ay)) {
    return ax < 0 ? 'left' : 'right';
  }
  return ay < 0 ? 'up' : 'down';
}

export interface GamepadInputEdgeState {
  prevButtons: boolean[];
  lastDir: GamepadDirection | null;
  dirNextRepeatMs: number;
  awaitNeutralDir: boolean;
}

export function createGamepadInputEdgeState(seedPad?: Gamepad | null): GamepadInputEdgeState {
  const state: GamepadInputEdgeState = {
    prevButtons: [],
    lastDir: null,
    dirNextRepeatMs: 0,
    awaitNeutralDir: false,
  };
  if (seedPad) {
    resetGamepadInputEdgeState(state, seedPad);
  }
  return state;
}

export function resetGamepadInputEdgeState(
  state: GamepadInputEdgeState,
  seedPad?: Gamepad | null
): void {
  state.prevButtons = [];
  if (seedPad) {
    for (let i = 0; i < seedPad.buttons.length; i++) {
      state.prevButtons[i] = isGamepadButtonPressed(seedPad, i);
    }
    state.awaitNeutralDir = readGamepadMenuDirection(seedPad) !== null;
  } else {
    state.awaitNeutralDir = true;
  }
  state.lastDir = null;
  state.dirNextRepeatMs = 0;
}

export function pollGamepadEdges(
  gp: Gamepad,
  state: GamepadInputEdgeState,
  nowMs: number
): {
  justPressed: Set<number>;
  directionTriggered: GamepadDirection | null;
} {
  const justPressed = new Set<number>();
  for (let i = 0; i < gp.buttons.length; i++) {
    const pressed = isGamepadButtonPressed(gp, i);
    if (pressed && !state.prevButtons[i]) {
      justPressed.add(i);
    }
    state.prevButtons[i] = pressed;
  }

  const dir = readGamepadMenuDirection(gp);
  let directionTriggered: GamepadDirection | null = null;
  if (state.awaitNeutralDir) {
    if (dir === null) {
      state.awaitNeutralDir = false;
      state.lastDir = null;
      state.dirNextRepeatMs = 0;
    }
    return { justPressed, directionTriggered: null };
  }

  if (dir === null) {
    state.lastDir = null;
    state.dirNextRepeatMs = 0;
  } else if (dir !== state.lastDir) {
    state.lastDir = dir;
    state.dirNextRepeatMs = nowMs + GAMEPAD_MENU_INITIAL_DELAY_MS;
    directionTriggered = dir;
  } else if (nowMs >= state.dirNextRepeatMs) {
    state.dirNextRepeatMs = nowMs + GAMEPAD_MENU_REPEAT_DELAY_MS;
    directionTriggered = dir;
  }

  return { justPressed, directionTriggered };
}
