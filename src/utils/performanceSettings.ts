import { useSyncExternalStore } from 'react';

export type VfxQuality = 'high' | 'balanced' | 'minimal';

export interface PerformanceSettings {
  reduceCameraShake: boolean;
  reduceAnimations: boolean;
  vfxQuality: VfxQuality;
  disableWeatherOverlays: boolean;
  showOverworldPet: boolean;
}

export type PerformancePresetId = 'high' | 'balanced' | 'performance';

const STORAGE_KEY = 'pangaea_perf_settings_v1';

const DEFAULT_SETTINGS: PerformanceSettings = {
  reduceCameraShake: false,
  reduceAnimations: false,
  vfxQuality: 'high',
  disableWeatherOverlays: false,
  showOverworldPet: true,
};

let cachedSettings: PerformanceSettings = readSettingsFromStorage();
const listeners = new Set<() => void>();

function readSettingsFromStorage(): PerformanceSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PerformanceSettings> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    const vfxQuality: VfxQuality =
      parsed.vfxQuality === 'minimal' || parsed.vfxQuality === 'balanced' || parsed.vfxQuality === 'high'
        ? parsed.vfxQuality
        : 'high';
    return {
      reduceCameraShake: Boolean(parsed.reduceCameraShake),
      reduceAnimations: Boolean(parsed.reduceAnimations),
      vfxQuality,
      disableWeatherOverlays: Boolean(parsed.disableWeatherOverlays),
      showOverworldPet: parsed.showOverworldPet !== false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function syncPerformanceDomClasses(settings: PerformanceSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('perf-reduce-shake', settings.reduceCameraShake);
  root.classList.toggle('perf-reduce-motion', settings.reduceAnimations);
  root.classList.toggle('perf-vfx-balanced', settings.vfxQuality === 'balanced');
  root.classList.toggle('perf-vfx-minimal', settings.vfxQuality === 'minimal');
  root.classList.toggle('perf-no-blur', settings.vfxQuality === 'minimal');
}

export function initPerformanceSettings(): PerformanceSettings {
  cachedSettings = readSettingsFromStorage();
  syncPerformanceDomClasses(cachedSettings);
  return cachedSettings;
}

export function getPerformanceSettings(): PerformanceSettings {
  return cachedSettings;
}

function commitSettings(next: PerformanceSettings): void {
  cachedSettings = next;
  syncPerformanceDomClasses(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors (private mode / quota)
    }
  }
  listeners.forEach((listener) => listener());
}

export function updatePerformanceSettings(patch: Partial<PerformanceSettings>): PerformanceSettings {
  const next: PerformanceSettings = {
    ...cachedSettings,
    ...patch,
  };
  commitSettings(next);
  return next;
}

export function applyPerformancePreset(preset: PerformancePresetId): PerformanceSettings {
  const keepOverworldPet = cachedSettings.showOverworldPet;
  if (preset === 'high') {
    const next: PerformanceSettings = {
      reduceCameraShake: false,
      reduceAnimations: false,
      vfxQuality: 'high',
      disableWeatherOverlays: false,
      showOverworldPet: keepOverworldPet,
    };
    commitSettings(next);
    return next;
  }
  if (preset === 'balanced') {
    const next: PerformanceSettings = {
      reduceCameraShake: false,
      reduceAnimations: false,
      vfxQuality: 'balanced',
      disableWeatherOverlays: false,
      showOverworldPet: keepOverworldPet,
    };
    commitSettings(next);
    return next;
  }
  const next: PerformanceSettings = {
    reduceCameraShake: true,
    reduceAnimations: true,
    vfxQuality: 'minimal',
    disableWeatherOverlays: true,
    showOverworldPet: keepOverworldPet,
  };
  commitSettings(next);
  return next;
}

export function detectActivePerformancePreset(
  settings: PerformanceSettings
): PerformancePresetId | 'custom' {
  if (
    !settings.reduceCameraShake &&
    !settings.reduceAnimations &&
    settings.vfxQuality === 'high' &&
    !settings.disableWeatherOverlays
  ) {
    return 'high';
  }
  if (
    !settings.reduceCameraShake &&
    !settings.reduceAnimations &&
    settings.vfxQuality === 'balanced' &&
    !settings.disableWeatherOverlays
  ) {
    return 'balanced';
  }
  if (
    settings.reduceCameraShake &&
    settings.reduceAnimations &&
    settings.vfxQuality === 'minimal' &&
    settings.disableWeatherOverlays
  ) {
    return 'performance';
  }
  return 'custom';
}

export function isMotionReduced(settings: PerformanceSettings = cachedSettings): boolean {
  const osReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return osReduced || settings.reduceAnimations;
}

/**
 * Returns true when lightweight overworld ambient particles, wildlife critters,
 * swaying grass, and torch flicker should animate (disabled by Reduced Motion /
 * Battery Saver or Minimal VFX quality to keep mobile frame rates smooth).
 */
export function isAmbientImmersionEnabled(
  settings: PerformanceSettings = cachedSettings
): boolean {
  if (settings.reduceAnimations || settings.vfxQuality === 'minimal') return false;
  return !isMotionReduced(settings);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePerformanceSettings(): PerformanceSettings {
  return useSyncExternalStore(subscribe, getPerformanceSettings, getPerformanceSettings);
}
