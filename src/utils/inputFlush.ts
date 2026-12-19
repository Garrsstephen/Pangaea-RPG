const flushListeners = new Set<() => void>();
let globalFlushListenersBound = false;

function ensureGlobalFlushListeners(): void {
  if (globalFlushListenersBound || typeof window === 'undefined') return;
  globalFlushListenersBound = true;

  const triggerFlush = () => {
    dispatchInputFlush();
  };

  window.addEventListener('blur', triggerFlush);
  window.addEventListener('pagehide', triggerFlush);
  window.addEventListener('gamepadconnected', triggerFlush);
  window.addEventListener('gamepaddisconnected', triggerFlush);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', triggerFlush);
  }
}

export function subscribeInputFlush(listener: () => void): () => void {
  ensureGlobalFlushListeners();
  flushListeners.add(listener);
  return () => {
    flushListeners.delete(listener);
  };
}

export function dispatchInputFlush(): void {
  for (const listener of flushListeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber cleanup errors
    }
  }
}

export function isEditableTextTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLInputElement) {
    const t = (target.type || 'text').toLowerCase();
    return (
      t === 'text' ||
      t === 'search' ||
      t === 'password' ||
      t === 'email' ||
      t === 'url' ||
      t === 'tel' ||
      t === 'number'
    );
  }
  return false;
}

const PREVENTABLE_MENU_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
]);

export function shouldPreventMenuDefaultKey(e: KeyboardEvent): boolean {
  if (!PREVENTABLE_MENU_KEYS.has(e.key)) return false;
  if (e.key === 'Tab') return true;
  if (isEditableTextTarget(e.target)) {
    if (e.target instanceof HTMLTextAreaElement) return false;
    // Allow horizontal caret movement inside single-line text inputs
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return false;
  }
  return true;
}

export function hasOpenDialogInDom(): boolean {
  if (typeof document === 'undefined') return false;
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"]');
  for (let i = 0; i < dialogs.length; i++) {
    const rect = dialogs[i].getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return true;
  }
  return false;
}
