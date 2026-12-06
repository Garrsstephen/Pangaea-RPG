/**
 * Runtime Platform & Capacitor Bridge Utilities.
 *
 * Safely inspects window.Capacitor without requiring @capacitor/core to be
 * executed in web browsers, keeping web builds 100% isolated from native bridges.
 */

export const APP_PACKAGE_ID = 'com.garrsstudios.pangaea_rpg' as const;

export type RuntimePlatform = 'web' | 'android';

interface CapacitorPreferencesPlugin {
  get: (options: { key: string }) => Promise<{ value: string | null }>;
  set: (options: { key: string; value: string }) => Promise<void>;
  remove: (options: { key: string }) => Promise<void>;
}

interface CapacitorBillingPlugin {
  purchaseProduct?: (options: {
    productId: string;
    packageId: string;
  }) => Promise<{
    cancelled?: boolean;
    transactionId?: string;
    purchaseToken?: string;
  }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Preferences?: CapacitorPreferencesPlugin;
    Storage?: CapacitorPreferencesPlugin;
    PlayBilling?: CapacitorBillingPlugin;
    Purchases?: CapacitorBillingPlugin;
  };
}

function getCapacitorGlobal(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap && typeof cap === 'object' ? cap : null;
}

/**
 * Returns true strictly when running inside a native Capacitor container
 * (Android/iOS). Always returns false in standard web browsers.
 */
export function isNativeCapacitorPlatform(): boolean {
  try {
    const cap = getCapacitorGlobal();
    return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  } catch {
    return false;
  }
}

export function getRuntimePlatform(): RuntimePlatform {
  if (!isNativeCapacitorPlatform()) return 'web';
  try {
    const cap = getCapacitorGlobal();
    const p = cap?.getPlatform?.();
    if (p === 'android') return 'android';
  } catch {
    // Fallback to web
  }
  return 'web';
}

function getNativePreferencesPlugin(): CapacitorPreferencesPlugin | null {
  if (!isNativeCapacitorPlatform()) return null;
  const plugins = getCapacitorGlobal()?.Plugins;
  return plugins?.Preferences ?? plugins?.Storage ?? null;
}

export function getNativeAndroidBillingPlugin(): CapacitorBillingPlugin | null {
  if (!isNativeCapacitorPlatform()) return null;
  if (getRuntimePlatform() !== 'android') return null;
  const plugins = getCapacitorGlobal()?.Plugins;
  return plugins?.PlayBilling ?? plugins?.Purchases ?? null;
}

/**
 * Mirrors a localStorage write asynchronously to Capacitor native storage
 * when running inside a native Android build. No-op on web browsers.
 */
export function mirrorToNativeStorage(key: string, value: string): void {
  const prefs = getNativePreferencesPlugin();
  if (!prefs) return;
  void prefs.set({ key, value }).catch(() => {
    // Non-fatal fallback; localStorage remains authoritative locally
  });
}

/**
 * Removes a key from Capacitor native storage when running natively. No-op on web.
 */
export function removeFromNativeStorage(key: string): void {
  const prefs = getNativePreferencesPlugin();
  if (!prefs) return;
  void prefs.remove({ key }).catch(() => {
    // Non-fatal fallback
  });
}

/**
 * Hydrates missing localStorage keys from Capacitor native Preferences on native boot.
 * Safely no-ops in web browsers.
 */
export async function hydrateLocalStorageFromNative(keys: string[]): Promise<number> {
  const prefs = getNativePreferencesPlugin();
  if (!prefs || typeof window === 'undefined' || !window.localStorage) return 0;
  let restored = 0;
  for (const key of keys) {
    try {
      const existing = localStorage.getItem(key);
      if (existing !== null) continue;
      const res = await prefs.get({ key });
      if (typeof res?.value === 'string' && res.value.length > 0) {
        localStorage.setItem(key, res.value);
        restored += 1;
      }
    } catch {
      // Ignore individual key read errors
    }
  }
  return restored;
}
