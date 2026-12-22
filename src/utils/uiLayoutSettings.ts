import { useEffect, useState, useSyncExternalStore } from 'react';

export type UiLayoutMode = 'auto' | 'mobile' | 'tablet' | 'desktop';
export type ResolvedDeviceProfile = 'mobile' | 'tablet' | 'desktop';
export type UiHudDensity = 'auto' | 'compact' | 'comfortable';

export interface UiLayoutSettings {
  layoutMode: UiLayoutMode;
  hudDensity: UiHudDensity;
  panelScale: number;
  comfortCamera: boolean;
}

export const UI_LAYOUT_STORAGE_KEY = 'pangaea_ui_layout_v1';

export const DEFAULT_UI_LAYOUT_SETTINGS: UiLayoutSettings = {
  layoutMode: 'auto',
  hudDensity: 'auto',
  panelScale: 1.0,
  comfortCamera: false,
};

const VALID_LAYOUT_MODES = new Set<UiLayoutMode>(['auto', 'mobile', 'tablet', 'desktop']);
const VALID_HUD_DENSITIES = new Set<UiHudDensity>(['auto', 'compact', 'comfortable']);

export function detectDeviceProfileFromWidth(width: number): ResolvedDeviceProfile {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getCurrentViewportWidth(): number {
  if (typeof window === 'undefined') return 1280;
  return Math.max(320, Math.round(window.innerWidth || 1280));
}

function sanitizeUiLayoutSettings(
  raw: Partial<UiLayoutSettings> | null | undefined
): UiLayoutSettings {
  const layoutMode: UiLayoutMode =
    raw?.layoutMode && VALID_LAYOUT_MODES.has(raw.layoutMode)
      ? raw.layoutMode
      : DEFAULT_UI_LAYOUT_SETTINGS.layoutMode;
  const hudDensity: UiHudDensity =
    raw?.hudDensity && VALID_HUD_DENSITIES.has(raw.hudDensity)
      ? raw.hudDensity
      : DEFAULT_UI_LAYOUT_SETTINGS.hudDensity;
  const rawScale = Number(raw?.panelScale);
  const panelScale = Number.isFinite(rawScale)
    ? Math.min(1.12, Math.max(0.8, Math.round(rawScale * 100) / 100))
    : DEFAULT_UI_LAYOUT_SETTINGS.panelScale;
  const comfortCamera = Boolean(raw?.comfortCamera);
  return { layoutMode, hudDensity, panelScale, comfortCamera };
}

function readStoredUiLayoutSettings(): UiLayoutSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_UI_LAYOUT_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(UI_LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_LAYOUT_SETTINGS;
    return sanitizeUiLayoutSettings(JSON.parse(raw) as Partial<UiLayoutSettings>);
  } catch {
    return DEFAULT_UI_LAYOUT_SETTINGS;
  }
}

let cachedSettings: UiLayoutSettings = readStoredUiLayoutSettings();
const listeners = new Set<() => void>();

export function resolveActiveDeviceProfile(
  settings: UiLayoutSettings,
  viewportWidth: number = getCurrentViewportWidth()
): ResolvedDeviceProfile {
  if (settings.layoutMode !== 'auto') return settings.layoutMode;
  return detectDeviceProfileFromWidth(viewportWidth);
}

export function isCompactHudEffective(
  settings: UiLayoutSettings,
  activeProfile: ResolvedDeviceProfile
): boolean {
  if (settings.hudDensity === 'compact') return true;
  if (settings.hudDensity === 'comfortable') return false;
  return activeProfile === 'mobile';
}

export function applyUiLayoutDomClasses(
  settings: UiLayoutSettings,
  viewportWidth: number = getCurrentViewportWidth()
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const activeProfile = resolveActiveDeviceProfile(settings, viewportWidth);
  const compact = isCompactHudEffective(settings, activeProfile);

  root.classList.toggle('ui-profile-mobile', activeProfile === 'mobile');
  root.classList.toggle('ui-profile-tablet', activeProfile === 'tablet');
  root.classList.toggle('ui-profile-desktop', activeProfile === 'desktop');
  root.classList.toggle('ui-compact-hud', compact);
  root.classList.toggle('ui-comfort-camera', settings.comfortCamera);
  root.dataset.uiProfile = activeProfile;
  root.style.setProperty('--ui-panel-scale', String(settings.panelScale));
}

if (typeof window !== 'undefined') {
  applyUiLayoutDomClasses(cachedSettings, getCurrentViewportWidth());
  window.addEventListener(
    'resize',
    () => {
      applyUiLayoutDomClasses(cachedSettings, getCurrentViewportWidth());
    },
    { passive: true }
  );
}

export function getUiLayoutSettings(): UiLayoutSettings {
  return cachedSettings;
}

export function isComfortCameraEnabled(
  settings: UiLayoutSettings = cachedSettings
): boolean {
  const osReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return osReduced || Boolean(settings.comfortCamera);
}

export function updateUiLayoutSettings(
  patch: Partial<UiLayoutSettings>
): UiLayoutSettings {
  const next = sanitizeUiLayoutSettings({ ...cachedSettings, ...patch });
  if (
    next.layoutMode === cachedSettings.layoutMode &&
    next.hudDensity === cachedSettings.hudDensity &&
    next.panelScale === cachedSettings.panelScale &&
    next.comfortCamera === cachedSettings.comfortCamera
  ) {
    return cachedSettings;
  }
  cachedSettings = next;
  applyUiLayoutDomClasses(cachedSettings, getCurrentViewportWidth());
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UI_LAYOUT_STORAGE_KEY, JSON.stringify(cachedSettings));
    }
  } catch {
    // Ignore storage quota / private mode failures
  }
  listeners.forEach((cb) => cb());
  return cachedSettings;
}

export function resetUiLayoutSettings(): UiLayoutSettings {
  return updateUiLayoutSettings({ ...DEFAULT_UI_LAYOUT_SETTINGS });
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useUiLayoutSettings(): UiLayoutSettings {
  return useSyncExternalStore(subscribe, getUiLayoutSettings, () => DEFAULT_UI_LAYOUT_SETTINGS);
}

export interface ResolvedUiLayout {
  settings: UiLayoutSettings;
  viewportWidth: number;
  detectedProfile: ResolvedDeviceProfile;
  activeProfile: ResolvedDeviceProfile;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  compactHud: boolean;
  panelScale: number;
}

export function useResolvedUiLayout(): ResolvedUiLayout {
  const settings = useUiLayoutSettings();
  const [viewportWidth, setViewportWidth] = useState<number>(getCurrentViewportWidth);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setViewportWidth(getCurrentViewportWidth());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const detectedProfile = detectDeviceProfileFromWidth(viewportWidth);
  const activeProfile = resolveActiveDeviceProfile(settings, viewportWidth);
  const compactHud = isCompactHudEffective(settings, activeProfile);

  return {
    settings,
    viewportWidth,
    detectedProfile,
    activeProfile,
    isMobile: activeProfile === 'mobile',
    isTablet: activeProfile === 'tablet',
    isDesktop: activeProfile === 'desktop',
    compactHud,
    panelScale: settings.panelScale,
  };
}
