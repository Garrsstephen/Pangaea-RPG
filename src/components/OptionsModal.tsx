import { useEffect, useState } from 'react';
import type { AuthUser } from '../authService';
import {
  Calendar,
  Check,
  Cloud,
  CloudCheck,
  Copy,
  Edit3,
  Gamepad2,
  Gauge,
  Grid,
  KeyRound,
  Keyboard,
  Layout,
  LogOut,
  Monitor,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  Wifi,
  Wrench,
  X,
} from '@/src/components/LucideIcons';
import { HeroBuildState, LootRarity } from '../types/game';
import { SaveSlotId, formatPlaytime } from '../utils/saveSystem';
import {
  PixelCogIcon,
  PixelCompassMapIcon,
  PixelExitDoorIcon,
  PixelExitSaveIcon,
  PixelFloppyIcon,
  PixelShieldGuardIcon,
  PixelSoundWaveIcon,
  PixelTimerClockIcon,
  PixelWindGustIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { triggerSynergyRumble, useConnectedGamepad } from '../utils/gamepad';
import {
  VfxQuality,
  applyPerformancePreset,
  detectActivePerformancePreset,
  updatePerformanceSettings,
  usePerformanceSettings,
} from '../utils/performanceSettings';
import { regionalMusic } from '../utils/regionalMusic';
import { SoundCategory, soundFx } from '../utils/soundFx';
import {
  CHARACTER_NAME_MAX_LENGTH,
  CHARACTER_NAME_MIN_LENGTH,
  validateCharacterName,
} from '../utils/nameFilter';
import {
  UiHudDensity,
  UiLayoutMode,
  resetUiLayoutSettings,
  updateUiLayoutSettings,
  useResolvedUiLayout,
} from '../utils/uiLayoutSettings';
import type { SeasonalEventMode } from '../data/seasonalEventsData';
import {
  refreshSeasonalRemoteConfig,
  resetLocalEventPreviewOverrides,
  setLocalEventPreviewOverride,
  setLocalPreviewUnlocked,
  useSeasonalEventsState,
} from '../utils/seasonalRemoteConfig';
import { PangaeaLogo } from './PangaeaLogo';

export type OptionsTab = 'graphics' | 'ui' | 'audio' | 'gameplay' | 'controls' | 'network';

interface OptionsModalProps {
  isOpen: boolean;
  initialTab?: OptionsTab;
  isInGame?: boolean;
  hero: HeroBuildState;
  muted: boolean;
  showCollisionOverlay: boolean;
  activeSaveSlot: SaveSlotId;
  playtimeSeconds: number;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleCollision: () => void;
  onToggleAutoEquip: () => void;
  onSetSalvageThreshold?: (threshold: LootRarity | null) => void;
  onRenameHero: (newName: string) => void;
  onUpdateHudScale: (scale: number) => void;
  onResetWorld: () => void;
  onManualSave: () => void;
  onExitToTitle: () => void;
  onSettingsChanged?: () => void;
  devModeActive?: boolean;
  onOpenDevMode?: () => void;
  cloudUser?: AuthUser | null;
  cloudAuthLoading?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudError?: string | null;
  onSignInWithGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onExportSoulKey?: () => string;
  onImportSoulKey?: (rawKey: string) => { ok: boolean; message: string };
  onOpenSeasonalHub?: () => void;
  networkPanel?: React.ReactNode;
  isNetworkConnected?: boolean;
  isNetworkWaiting?: boolean;
}

export function OptionsModal({
  isOpen,
  initialTab = 'graphics',
  isInGame = true,
  hero,
  muted,
  showCollisionOverlay,
  activeSaveSlot,
  playtimeSeconds,
  onClose,
  onToggleMute,
  onToggleCollision,
  onToggleAutoEquip,
  onSetSalvageThreshold,
  onRenameHero,
  onUpdateHudScale,
  onResetWorld,
  onManualSave,
  onExitToTitle,
  onSettingsChanged,
  devModeActive = false,
  onOpenDevMode,
  cloudUser = null,
  cloudAuthLoading = false,
  cloudSyncStatus = 'idle',
  cloudError = null,
  onSignInWithGoogle,
  onSignOutGoogle,
  onExportSoulKey,
  onImportSoulKey,
  onOpenSeasonalHub,
  networkPanel,
  isNetworkConnected = false,
  isNetworkWaiting = false,
}: OptionsModalProps) {
  const { rumbleEnabled, setRumbleEnabled } = useConnectedGamepad();
  const perfSettings = usePerformanceSettings();
  const activePerfPreset = detectActivePerformancePreset(perfSettings);
  const uiLayout = useResolvedUiLayout();
  const seasonalEvents = useSeasonalEventsState();
  const [activeTab, setActiveTab] = useState<OptionsTab>(initialTab);
  const [nameInput, setNameInput] = useState(hero.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [soulKeyInput, setSoulKeyInput] = useState('');
  const [soulKeyStatus, setSoulKeyStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [bgmVolume, setBgmVolume] = useState<number>(() => regionalMusic.getMusicVolumePct());
  const [envVolume, setEnvVolume] = useState<number>(() => regionalMusic.getAmbientVolumePct());
  const [sfxVolume, setSfxVolume] = useState<number>(() => soundFx.getVolumePct());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => regionalMusic.isMusicEnabled());
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => regionalMusic.isAmbientEnabled());
  const [sfxCategories, setSfxCategories] = useState<Record<SoundCategory, boolean>>(() =>
    soundFx.getCategoryStates()
  );

  useEffect(() => {
    setNameInput(hero.name);
    setConfirmReset(false);
    setConfirmExit(false);
    setSavedNotice(false);
    if (isOpen) {
      setActiveTab(initialTab);
      regionalMusic.refreshAudioSettings();
      soundFx.refreshSettings();
      setBgmVolume(regionalMusic.getMusicVolumePct());
      setEnvVolume(regionalMusic.getAmbientVolumePct());
      setSfxVolume(soundFx.getVolumePct());
      setMusicEnabled(regionalMusic.isMusicEnabled());
      setAmbientEnabled(regionalMusic.isAmbientEnabled());
      setSfxCategories(soundFx.getCategoryStates());
    }
  }, [hero.name, isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentScale = hero.hudScale ?? 1.0;

  const nameCheck = validateCharacterName(nameInput);

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameCheck.valid) {
      soundFx.playLockedLatch();
      return;
    }
    onRenameHero(nameCheck.normalized);
    setNameInput(nameCheck.normalized);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleBgmChange = (val: number) => {
    setBgmVolume(val);
    regionalMusic.setMusicVolumePct(val);
    onSettingsChanged?.();
  };

  const handleEnvChange = (val: number) => {
    setEnvVolume(val);
    regionalMusic.setAmbientVolumePct(val);
    onSettingsChanged?.();
  };

  const handleSfxChange = (val: number) => {
    setSfxVolume(val);
    soundFx.setVolumePct(val);
    onSettingsChanged?.();
  };

  const handleToggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    regionalMusic.setMusicEnabled(next);
    if (next) soundFx.playUiConfirm();
    onSettingsChanged?.();
  };

  const handleToggleAmbient = () => {
    const next = !ambientEnabled;
    setAmbientEnabled(next);
    regionalMusic.setAmbientEnabled(next);
    if (next) soundFx.playUiConfirm();
    onSettingsChanged?.();
  };

  const handleToggleSfxCategory = (cat: SoundCategory) => {
    const next = !sfxCategories[cat];
    setSfxCategories((prev) => ({ ...prev, [cat]: next }));
    soundFx.setCategoryEnabled(cat, next);
    if (next) soundFx.playPreviewChime(cat);
    onSettingsChanged?.();
  };

  const tabItems: { id: OptionsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'graphics', label: 'Graphics', icon: <Monitor className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'ui', label: 'UI', icon: <Layout className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'audio', label: 'Audio', icon: <PixelSoundWaveIcon className="w-3.5 h-3.5" muted={muted} /> },
    { id: 'gameplay', label: 'Gameplay', icon: <Gamepad2 className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'controls', label: 'Controls', icon: <Keyboard className="w-3.5 h-3.5 shrink-0" /> },
    {
      id: 'network',
      label: 'Network',
      icon: (
        <span className="relative inline-flex items-center justify-center shrink-0">
          <Wifi
            className={`w-3.5 h-3.5 ${
              isNetworkConnected
                ? 'text-emerald-400'
                : isNetworkWaiting
                  ? 'text-sky-400'
                  : ''
            }`}
          />
          {(isNetworkConnected || isNetworkWaiting) && (
            <span
              className={`absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ${
                isNetworkConnected ? 'bg-emerald-400' : 'bg-sky-400 animate-pulse'
              }`}
            />
          )}
        </span>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05070D]/80 backdrop-blur-sm flex items-end sm:items-center justify-center safe-area-modal-backdrop select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings & Options"
    >
      <div className="w-full sm:max-w-[680px] lg:max-w-[780px] max-h-[92dvh] sm:max-h-[90dvh] rpg-frame-bronze rounded-t-2xl sm:rounded-xl overflow-hidden flex flex-col">
        {/* Compact 64-bit Header */}
        <div className="px-3.5 sm:px-4 py-2 bg-[#121722] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <PangaeaLogo size="badge" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug break-words flex items-center gap-1.5">
                <PixelCogIcon className="w-4 h-4 shrink-0" />
                <span>Settings &amp; Options</span>
              </h2>
              <p className="text-[11px] font-mono text-[#9AA4B2] flex flex-wrap items-center gap-1.5">
                {isInGame ? (
                  <>
                    <span>Slot {activeSaveSlot}</span>
                    <span aria-hidden="true">·</span>
                    <PixelTimerClockIcon className="w-3 h-3" />
                    <span className="tabular-nums">{formatPlaytime(playtimeSeconds)}</span>
                  </>
                ) : (
                  <span>Main Menu Preferences</span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Options"
            className="min-h-[44px] min-w-[44px] rounded-lg rpg-btn-stone text-[#C8D0DC] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cloud Account & Google Sign-In Bar */}
        {(onSignInWithGoogle || cloudUser) && (
          <div className="px-4 py-2.5 bg-[#0E131E] border-b border-white/10 shrink-0 space-y-1.5">
            {!cloudUser ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Cloud className="w-4 h-4 text-[#D4A24C] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F6E2B3] leading-tight">
                      Cloud Save &amp; Sync
                    </p>
                    <p className="text-[11px] text-[#9AA4B2] leading-tight">
                      Sign in to sync saves, inventory &amp; settings
                    </p>
                  </div>
                </div>
                {onSignInWithGoogle && (
                  <button
                    type="button"
                    disabled={cloudAuthLoading}
                    onClick={() => {
                      soundFx.playObelisk();
                      onSignInWithGoogle();
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-[#D4A24C]/55 hover:border-[#FDE68A] text-xs font-bold text-[#F3F4F6] flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                    <span>{cloudAuthLoading ? 'Signing in...' : 'Sign in with Google'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {cloudUser.photoURL ? (
                    <img
                      src={cloudUser.photoURL}
                      alt={cloudUser.displayName || 'Signed in player'}
                      className="w-8 h-8 rounded-md border border-[#D4A24C]/70 object-cover shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-md rpg-panel-recessed flex items-center justify-center shrink-0">
                      <CloudCheck className="w-4 h-4 text-emerald-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F6E2B3] truncate">
                      {cloudUser.displayName || cloudUser.email || 'Adventurer'}
                    </p>
                    <p className="text-[10px] font-mono text-emerald-300 truncate">
                      {cloudSyncStatus === 'syncing'
                        ? 'Syncing to Cloud...'
                        : cloudSyncStatus === 'error'
                          ? 'Cloud Sync Retry Needed'
                          : 'Cloud Save Connected'}
                    </p>
                  </div>
                </div>
                {onSignOutGoogle && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playObelisk();
                      onSignOutGoogle();
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#141925] hover:bg-red-950/60 border border-white/10 hover:border-red-500/40 text-[11px] font-semibold text-[#CBD5E1] hover:text-red-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            )}
            {cloudError && (
              <p className="text-[11px] font-mono text-red-300 bg-red-950/50 border border-red-500/40 rounded-md px-2.5 py-1">
                {cloudError}
              </p>
            )}
          </div>
        )}

        {/* Clean 6-Tab Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 bg-[#0C1018] border-b border-white/10 shrink-0">
          {tabItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] min-w-0 px-1.5 sm:px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 leading-tight text-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#261E14] border-[#D4A24C] text-[#FDE68A]'
                    : 'bg-[#141925] border-white/10 text-[#9AA4B2] hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="p-3 sm:p-3.5 space-y-2.5 overflow-y-auto overscroll-contain flex-1">
          {activeTab === 'ui' && (
            <div className="space-y-3.5">
              {/* Device Layout Profile */}
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                    <Layout className="w-3.5 h-3.5 text-[#38BDF8]" /> Device Layout Profile
                  </h3>
                  <span className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                    Detected: <span className="text-[#67E8F9] capitalize">{uiLayout.detectedProfile}</span> ({uiLayout.viewportWidth}px)
                  </span>
                </div>

                <p className="text-[11px] text-[#9AA4B2] leading-snug">
                  Adapts overworld HUD density, radial hub spacing, stat ledger layout, and combat controls for phone, tablet, or desktop screens.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      {
                        id: 'auto' as UiLayoutMode,
                        label: 'Auto-Detect',
                        sub: `Now ${uiLayout.detectedProfile}`,
                        icon: <Layout className="w-3.5 h-3.5 shrink-0" />,
                      },
                      {
                        id: 'mobile' as UiLayoutMode,
                        label: 'Mobile',
                        sub: 'Compact touch',
                        icon: <Smartphone className="w-3.5 h-3.5 shrink-0" />,
                      },
                      {
                        id: 'tablet' as UiLayoutMode,
                        label: 'Tablet',
                        sub: 'Balanced',
                        icon: <Tablet className="w-3.5 h-3.5 shrink-0" />,
                      },
                      {
                        id: 'desktop' as UiLayoutMode,
                        label: 'Desktop',
                        sub: 'Full HUD',
                        icon: <Monitor className="w-3.5 h-3.5 shrink-0" />,
                      },
                    ]
                  ).map((opt) => {
                    const active = uiLayout.settings.layoutMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundFx.playUiConfirm();
                          updateUiLayoutSettings({ layoutMode: opt.id });
                          onSettingsChanged?.();
                        }}
                        className={`min-h-[54px] px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-center gap-0.5 ${
                          active
                            ? 'bg-[#38BDF8]/15 border-[#38BDF8]/75 text-[#E0F2FE]'
                            : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </span>
                        <span className="text-[10px] font-mono opacity-80 capitalize">
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* HUD Scale & Density */}
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1] font-semibold">Overworld HUD Scale</span>
                    <span className="font-mono font-bold text-[#D4A24C] tabular-nums">
                      {Math.round(currentScale * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0.75, 0.85, 0.95, 1.0, 1.1].map((scaleOpt) => {
                      const active = Math.abs(currentScale - scaleOpt) < 0.02;
                      return (
                        <button
                          key={scaleOpt}
                          type="button"
                          onClick={() => {
                            soundFx.playUiConfirm();
                            onUpdateHudScale(scaleOpt);
                          }}
                          className={`min-h-[44px] rounded-lg border text-[11px] font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                              : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          {Math.round(scaleOpt * 100)}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1] font-semibold">HUD Density</span>
                    <span className="text-[10px] font-mono text-[#67E8F9] uppercase">
                      {uiLayout.compactHud ? 'Compact Active' : 'Comfortable Active'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'auto' as UiHudDensity, label: 'Auto', sub: 'Compact on Phone' },
                        { id: 'compact' as UiHudDensity, label: 'Compact', sub: 'Minimal chrome' },
                        { id: 'comfortable' as UiHudDensity, label: 'Expanded', sub: 'Full badges' },
                      ]
                    ).map((opt) => {
                      const active = uiLayout.settings.hudDensity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            soundFx.playUiConfirm();
                            updateUiLayoutSettings({ hudDensity: opt.id });
                            onSettingsChanged?.();
                          }}
                          className={`min-h-[48px] px-2 py-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#FDE68A]'
                              : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          <span className="block text-xs font-bold">{opt.label}</span>
                          <span className="block text-[9px] font-mono opacity-80">{opt.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1] font-semibold">Modal &amp; Panel Scale</span>
                    <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                      {Math.round(uiLayout.panelScale * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[0.85, 0.92, 1.0, 1.08].map((pScale) => {
                      const active = Math.abs(uiLayout.panelScale - pScale) < 0.02;
                      return (
                        <button
                          key={pScale}
                          type="button"
                          onClick={() => {
                            soundFx.playUiConfirm();
                            updateUiLayoutSettings({ panelScale: pScale });
                            onSettingsChanged?.();
                          }}
                          className={`min-h-[44px] rounded-lg border text-xs font-mono font-bold tabular-nums transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#E0F2FE]'
                              : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          {Math.round(pScale * 100)}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE]">
                      Reduced Motion / Comfort Camera
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Smooths camera tracking with a soft deadzone and softens flashes &amp; flicker
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={uiLayout.settings.comfortCamera}
                    onClick={() => {
                      soundFx.playUiConfirm();
                      updateUiLayoutSettings({ comfortCamera: !uiLayout.settings.comfortCamera });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      uiLayout.settings.comfortCamera
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {uiLayout.settings.comfortCamera ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <p className="text-[11px] text-[#8892A0]">
                    Restore Auto-Detect layout, 100% HUD scale, and default panel sizing.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiConfirm();
                      resetUiLayoutSettings();
                      onUpdateHudScale(1.0);
                      onSettingsChanged?.();
                    }}
                    className="min-h-[40px] px-3 rounded-lg rpg-btn-stone text-[11px] font-semibold text-[#CBD5E1] hover:text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset UI
                  </button>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'graphics' && (
            <div className="space-y-3.5">
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5 text-[#D4A24C]" /> Rendering &amp; Map Overlays
                </h3>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE] flex items-center gap-1.5">
                      <Grid className="w-3.5 h-3.5 text-[#F87171] shrink-0" />
                      <span>8×8 Collision Grid</span>
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Visualize sprite &amp; tile collision boundaries on the overworld map
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showCollisionOverlay}
                    onClick={onToggleCollision}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      showCollisionOverlay
                        ? 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {showCollisionOverlay ? 'ON' : 'OFF'}
                  </button>
                </div>
              </section>

              <section className="rpg-panel-recessed rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                    <Gauge className="w-3.5 h-3.5 text-[#38BDF8]" /> Optimization &amp; Comfort
                  </h3>
                  <span className="text-[10px] font-mono font-semibold text-[#94A3B8] uppercase">
                    {activePerfPreset === 'custom'
                      ? 'Custom'
                      : activePerfPreset === 'performance'
                        ? 'Low Motion'
                        : activePerfPreset}
                  </span>
                </div>

                {/* One-tap Preset Bar */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-[#CBD5E1] block">
                    Quick Optimization Preset
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'high', label: 'Max VFX' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'performance', label: 'Low Motion' },
                      ] as const
                    ).map((preset) => {
                      const active = activePerfPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            applyPerformancePreset(preset.id);
                            onSettingsChanged?.();
                          }}
                          className={`min-h-[44px] px-2 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#E0F2FE]'
                              : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reduce Camera Shake */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE]">Reduce Camera Shake</p>
                    <p className="text-[11px] text-[#8892A0]">
                      Disables crit screen shake, arena recoil, bloodlust quake, and flash surges
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={perfSettings.reduceCameraShake}
                    onClick={() => {
                      updatePerformanceSettings({
                        reduceCameraShake: !perfSettings.reduceCameraShake,
                      });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      perfSettings.reduceCameraShake
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {perfSettings.reduceCameraShake ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Reduced Motion / Battery Saver */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE]">
                      Reduced Motion / Battery Saver
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Pauses ambient particles, wildlife critters, swaying grass, torch flicker, and idle bobs to keep mobile FPS smooth &amp; save battery
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={perfSettings.reduceAnimations}
                    onClick={() => {
                      updatePerformanceSettings({
                        reduceAnimations: !perfSettings.reduceAnimations,
                      });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      perfSettings.reduceAnimations
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {perfSettings.reduceAnimations ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Comfort Camera (Overworld Motion Smoothing & Deadzone) */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE]">
                      Reduced Motion / Comfort Camera
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Adds gentle camera damping with a soft touch deadzone and calms lightning/lantern strobing
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={uiLayout.settings.comfortCamera}
                    onClick={() => {
                      soundFx.playUiConfirm();
                      updateUiLayoutSettings({
                        comfortCamera: !uiLayout.settings.comfortCamera,
                      });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      uiLayout.settings.comfortCamera
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {uiLayout.settings.comfortCamera ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Show Companion Pet on Overworld */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE]">
                      Show Companion Pet on Overworld
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Renders your active equipped pet trailing smoothly behind your hero outside combat
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={perfSettings.showOverworldPet}
                    onClick={() => {
                      updatePerformanceSettings({
                        showOverworldPet: !perfSettings.showOverworldPet,
                      });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      perfSettings.showOverworldPet
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {perfSettings.showOverworldPet ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Skill & Spell VFX Quality */}
                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#E6E8EE] font-semibold flex items-center gap-1.5">
                      <PixelXpSparkleIcon className="w-3.5 h-3.5" />
                      <span>Skill &amp; Spell VFX Quality</span>
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#FDE68A] uppercase">
                      {perfSettings.vfxQuality}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8892A0]">
                    Minimal turns off backdrop-blur shaders and secondary particles for maximum FPS
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'high', label: 'High' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'minimal', label: 'Minimal' },
                      ] as { id: VfxQuality; label: string }[]
                    ).map((opt) => {
                      const active = perfSettings.vfxQuality === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            updatePerformanceSettings({ vfxQuality: opt.id });
                            onSettingsChanged?.();
                          }}
                          className={`min-h-[44px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                              : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Weather Particle Overlays */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E6E8EE] flex items-center gap-1.5">
                      <PixelWindGustIcon className="w-3.5 h-3.5" />
                      <span>Weather Particle Overlays</span>
                    </p>
                    <p className="text-[11px] text-[#8892A0]">
                      Show animated rain, snow, storm, sandstorm, and screen-edge weather overlays
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!perfSettings.disableWeatherOverlays}
                    onClick={() => {
                      updatePerformanceSettings({
                        disableWeatherOverlays: !perfSettings.disableWeatherOverlays,
                      });
                      onSettingsChanged?.();
                    }}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      !perfSettings.disableWeatherOverlays
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-[#BAE6FD]'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {!perfSettings.disableWeatherOverlays ? 'ON' : 'OFF'}
                  </button>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-3.5">
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                    <PixelSoundWaveIcon className="w-3.5 h-3.5" muted={muted} />
                    Master Audio Mixing
                  </h3>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`min-h-[44px] px-3.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      muted
                        ? 'bg-red-500/20 border-red-400/50 text-red-300'
                        : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    }`}
                  >
                    <PixelSoundWaveIcon className="w-3.5 h-3.5" muted={muted} />
                    <span>{muted ? 'All Muted' : 'Master Sound On'}</span>
                  </button>
                </div>

                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#CBD5E1]">Music Score (Overworld &amp; Battle)</span>
                      <span className="text-[#D4A24C] tabular-nums">
                        {muted || !musicEnabled ? 0 : bgmVolume}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={muted || !musicEnabled ? 0 : bgmVolume}
                      disabled={muted || !musicEnabled}
                      onChange={(e) => handleBgmChange(Number(e.target.value))}
                      aria-label="Music Score Volume"
                      className="w-full h-3 accent-[#D4A24C] bg-[#1A202D] rounded-lg cursor-pointer disabled:opacity-40"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#CBD5E1]">Environmental Soundscape (Wind, Waves &amp; Town)</span>
                      <span className="text-[#34D399] tabular-nums">
                        {muted || !ambientEnabled ? 0 : envVolume}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={muted || !ambientEnabled ? 0 : envVolume}
                      disabled={muted || !ambientEnabled}
                      onChange={(e) => handleEnvChange(Number(e.target.value))}
                      aria-label="Environmental Soundscape Volume"
                      className="w-full h-3 accent-[#34D399] bg-[#1A202D] rounded-lg cursor-pointer disabled:opacity-40"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#CBD5E1]">Sound Effects (Combat, World &amp; UI)</span>
                      <span className="text-[#38BDF8] tabular-nums">{muted ? 0 : sfxVolume}%</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={muted ? 0 : sfxVolume}
                        disabled={muted}
                        onChange={(e) => handleSfxChange(Number(e.target.value))}
                        aria-label="Sound Effects Volume"
                        className="flex-1 h-3 accent-[#38BDF8] bg-[#1A202D] rounded-lg cursor-pointer disabled:opacity-40"
                      />
                      <button
                        type="button"
                        disabled={muted || sfxVolume <= 0}
                        onClick={() => soundFx.playPreviewChime('ui')}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#182130] hover:bg-[#223045] border border-white/15 text-[11px] font-mono font-bold text-[#7DD3FC] disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider">
                  Sound Channel Toggles
                </h3>
                <div className="space-y-2.5">
                  {(
                    [
                      {
                        key: 'music',
                        label: 'Regional & Battle Music',
                        desc: 'Dynamic multi-voice biome soundtrack & combat battle score',
                        enabled: musicEnabled,
                        onToggle: handleToggleMusic,
                        activeClass: 'bg-[#D4A24C]/20 border-[#D4A24C]/65 text-[#FDE68A]',
                      },
                      {
                        key: 'ambient',
                        label: 'Environmental Soundscape',
                        desc: 'Regional winds, coastal waves, jungle rain, & market murmurs',
                        enabled: ambientEnabled,
                        onToggle: handleToggleAmbient,
                        activeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300',
                      },
                      {
                        key: 'combat',
                        label: 'Combat & Skill SFX',
                        desc: 'Weapon strikes, spell casts, parry/riposte flashes, & status hits',
                        enabled: sfxCategories.combat,
                        onToggle: () => handleToggleSfxCategory('combat'),
                        activeClass: 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-[#BAE6FD]',
                      },
                      {
                        key: 'world',
                        label: 'World & Landmark SFX',
                        desc: 'Footsteps, shrines, obelisks, merchants, & rune forge',
                        enabled: sfxCategories.world,
                        onToggle: () => handleToggleSfxCategory('world'),
                        activeClass: 'bg-[#A78BFA]/20 border-[#A78BFA]/60 text-[#DDD6FE]',
                      },
                      {
                        key: 'ui',
                        label: 'UI & Menu SFX',
                        desc: 'Button clicks, modal transitions, and locked-latch feedback chimes',
                        enabled: sfxCategories.ui,
                        onToggle: () => handleToggleSfxCategory('ui'),
                        activeClass: 'bg-[#F59E0B]/20 border-[#F59E0B]/60 text-[#FDE68A]',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 pt-2.5 first:pt-0 border-t first:border-t-0 border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#E6E8EE]">{item.label}</p>
                        <p className="text-[11px] text-[#8892A0] leading-snug">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.enabled}
                        disabled={muted}
                        onClick={item.onToggle}
                        className={`min-h-[40px] min-w-[70px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 disabled:opacity-40 ${
                          item.enabled
                            ? item.activeClass
                            : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        {item.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'gameplay' && (
            <>
              {isInGame && (
                <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                    <Edit3 className="w-3.5 h-3.5 text-[#38BDF8]" /> Champion Identity
                  </h3>

                  <form onSubmit={handleRenameSubmit} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="hero-rename-input" className="text-xs text-[#9AA4B2] block">
                        Public Character Name ({CHARACTER_NAME_MIN_LENGTH}–{CHARACTER_NAME_MAX_LENGTH} chars · synced to Leaderboards)
                      </label>
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {nameInput.trim().length}/{CHARACTER_NAME_MAX_LENGTH}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="hero-rename-input"
                        type="text"
                        value={nameInput}
                        maxLength={CHARACTER_NAME_MAX_LENGTH}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Character name..."
                        className={`flex-1 min-w-0 min-h-[44px] bg-[#10151F] border-2 rounded-lg px-3 py-2 text-sm font-medium text-[#F3F4F6] focus:outline-none ${
                          nameCheck.valid
                            ? 'border-[#2A3244] focus:border-[#D4A24C]'
                            : 'border-rose-500/75 focus:border-rose-400'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={!nameCheck.valid}
                        className="min-h-[44px] px-4 rounded-lg rpg-btn-bronze text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
                      >
                        {savedNotice ? <Check className="w-4 h-4" /> : <PixelFloppyIcon className="w-4 h-4" />}
                        <span>{savedNotice ? 'Applied' : 'Apply'}</span>
                      </button>
                    </div>
                    {!nameCheck.valid && (
                      <p className="text-[11px] font-mono text-rose-300 leading-snug">
                        {nameCheck.error}
                      </p>
                    )}
                  </form>
                </section>
              )}

              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                      <PixelShieldGuardIcon className="w-3.5 h-3.5" />
                      <span>Auto-Equip Gear</span>
                    </h3>
                    <p className="text-[11px] text-[#9AA4B2] mt-1 leading-relaxed">
                      Automatically equip newly looted gear to free slots or replace equipped gear when it offers a higher total stat value.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(hero.autoEquip)}
                    aria-label="Toggle Auto-Equip Higher Stat Gear"
                    onClick={onToggleAutoEquip}
                    className={`min-h-[44px] min-w-[76px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                      hero.autoEquip
                        ? 'bg-[#2FB573]/20 border-[#2FB573]/70 text-[#86EFAC]'
                        : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    {hero.autoEquip ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Salvage Threshold Selector */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#E6E8EE] flex items-center gap-1.5">
                        <Trash2 className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        <span>Auto-Salvage Threshold</span>
                      </p>
                      <p className="text-[11px] text-[#9AA4B2] mt-0.5 leading-relaxed">
                        {hero.salvageBelowRarity
                          ? `Automatically salvage collected loot below ${hero.salvageBelowRarity} into Gold (Mythics are always kept).`
                          : 'Off — keep all collected gear in your inventory vault.'}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#FDE68A] shrink-0">
                      {hero.salvageBelowRarity ? `< ${hero.salvageBelowRarity}` : 'OFF'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {(
                      [
                        { value: null, label: 'Off' },
                        { value: 'Standard', label: '< Std' },
                        { value: 'Advanced', label: '< Adv' },
                        { value: 'Legendary', label: '< Leg' },
                        { value: 'Ornate', label: '< Orn' },
                        { value: 'Mythic', label: '< Myth' },
                      ] as { value: LootRarity | null; label: string }[]
                    ).map((opt) => {
                      const active = (hero.salvageBelowRarity ?? null) === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => onSetSalvageThreshold?.(opt.value)}
                          title={
                            opt.value
                              ? `Auto-salvage drops below ${opt.value} rarity (Mythics preserved)`
                              : 'Disable auto-salvage'
                          }
                          className={`min-h-[40px] px-2 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer leading-tight ${
                            active
                              ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                              : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {isInGame && (
                <section className="rpg-panel-recessed rounded-xl p-4 space-y-2.5 border-amber-500/25">
                  <h3 className="text-xs font-mono font-bold text-[#F59E0B] uppercase tracking-wider flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Save Slot {activeSaveSlot}
                  </h3>
                  <p className="text-[11px] text-[#9AA4B2]">
                    Resets the overworld map, fog-of-war, and active enemy spawns while keeping your slot structure.
                  </p>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="w-full min-h-[44px] px-4 rounded-lg bg-[#1B1612] hover:bg-[#2A2018] border border-amber-500/40 text-xs font-semibold text-amber-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset Current Expedition</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetWorld();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-[#090C12] cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[44px] px-3 rounded-lg rpg-btn-stone text-xs font-semibold text-[#C8D0DC] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </section>
              )}

              {(onExportSoulKey || onImportSoulKey) && (
                <section className="rpg-panel-recessed rounded-xl p-4 space-y-3 border-[#38BDF8]/25">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#38BDF8]" /> Soul-Key Offline Backup
                    </h3>
                    <span className="text-[10px] font-mono text-[#7DD3FC]">PANGAEA1</span>
                  </div>
                  <p className="text-[11px] text-[#9AA4B2] leading-snug">
                    Export or import a portable <span className="font-mono text-[#CBD5E1]">PANGAEA1:</span>{' '}
                    Soul-Key for offline cross-device transfer alongside Cloud Save.
                  </p>
                  {onExportSoulKey && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const key = onExportSoulKey();
                          setSoulKeyInput(key);
                          if (navigator.clipboard?.writeText) {
                            void navigator.clipboard.writeText(key);
                            setSoulKeyStatus({
                              ok: true,
                              message: 'Soul-Key exported & copied to clipboard.',
                            });
                          } else {
                            setSoulKeyStatus({
                              ok: true,
                              message: 'Soul-Key generated below. Copy it to save offline.',
                            });
                          }
                          soundFx.playUiConfirm();
                        } catch {
                          setSoulKeyStatus({
                            ok: false,
                            message: 'Could not generate Soul-Key.',
                          });
                        }
                      }}
                      className="w-full min-h-[42px] px-3.5 rounded-lg rpg-btn-stone border border-[#38BDF8]/45 text-xs font-bold text-[#E0F2FE] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Export &amp; Copy Soul-Key</span>
                    </button>
                  )}
                  {onImportSoulKey && (
                    <div className="space-y-2">
                      <textarea
                        value={soulKeyInput}
                        onChange={(e) => setSoulKeyInput(e.target.value)}
                        rows={2}
                        placeholder="Paste PANGAEA1:... Soul-Key here"
                        className="w-full bg-[#10151F] border border-[#2A3244] focus:border-[#38BDF8] rounded-lg px-3 py-2 text-[11px] font-mono text-[#E6EEF8] focus:outline-none resize-none"
                      />
                      <button
                        type="button"
                        disabled={!soulKeyInput.trim()}
                        onClick={() => {
                          const res = onImportSoulKey(soulKeyInput);
                          setSoulKeyStatus(res);
                          if (res.ok) {
                            soundFx.playVictory();
                          } else {
                            soundFx.playHit();
                          }
                        }}
                        className="w-full min-h-[40px] px-3.5 rounded-lg rpg-btn-bronze text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import Soul-Key</span>
                      </button>
                    </div>
                  )}
                  {soulKeyStatus && (
                    <p
                      className={`text-[11px] font-mono rounded-lg px-2.5 py-1.5 border ${
                        soulKeyStatus.ok
                          ? 'text-emerald-300 bg-emerald-950/40 border-emerald-500/40'
                          : 'text-red-300 bg-red-950/40 border-red-500/40'
                      }`}
                    >
                      {soulKeyStatus.message}
                    </p>
                  )}
                </section>
              )}

              {/* Live Events (Local Calendar + Firebase Remote Config; Schedule Preview hidden in live builds) */}
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3 border-sky-400/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-300" />
                    <span>
                      {seasonalEvents.canUsePreview
                        ? 'Seasonal Events & Schedule Preview'
                        : 'Seasonal Live Events'}
                    </span>
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-[#94A3B8]">
                      {seasonalEvents.snapshot.status === 'fetching'
                        ? 'Syncing...'
                        : seasonalEvents.snapshot.status === 'synced'
                          ? 'Remote Config Synced'
                          : 'Offline Calendar Ready'}
                    </span>
                    <button
                      type="button"
                      disabled={seasonalEvents.snapshot.status === 'fetching'}
                      onClick={() => {
                        soundFx.playUiConfirm();
                        void refreshSeasonalRemoteConfig({ force: true });
                      }}
                      title="Fetch latest Firebase Remote Config event flags"
                      className="min-h-[30px] px-2 rounded-md rpg-btn-stone text-[10px] font-mono font-bold text-sky-200 flex items-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${
                          seasonalEvents.snapshot.status === 'fetching' ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Sync</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-[#9AA4B2] leading-snug">
                  {seasonalEvents.canUsePreview
                    ? 'Seasonal events stay 100% playable offline via your device calendar and optionally update via Firebase Remote Config. Priority: Preview Override → Remote Config → Calendar.'
                    : 'Seasonal events sync automatically with Firebase Remote Config and remain 100% playable offline using your device calendar schedule.'}
                </p>

                {!seasonalEvents.canUsePreview && isInGame && onOpenSeasonalHub && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSeasonalHub();
                      }}
                      className="min-h-[34px] px-3 rounded-lg rpg-btn-bronze text-[11px] font-mono font-bold cursor-pointer"
                    >
                      Open Event Hub
                    </button>
                  </div>
                )}

                {seasonalEvents.canUsePreview && (
                  <>
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#E6E8EE]">
                          Unlock Event Schedule Preview
                        </p>
                        <p className="text-[11px] text-[#8892A0]">
                          Locally preview or toggle any seasonal event without changing your device clock
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={seasonalEvents.snapshot.preview.unlocked}
                        onClick={() => {
                          soundFx.playUiConfirm();
                          setLocalPreviewUnlocked(!seasonalEvents.snapshot.preview.unlocked);
                        }}
                        className={`min-h-[40px] min-w-[70px] px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors shrink-0 ${
                          seasonalEvents.snapshot.preview.unlocked
                            ? 'bg-amber-500/20 border-amber-400/65 text-amber-200'
                            : 'bg-[#181E2B] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        {seasonalEvents.snapshot.preview.unlocked ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    {seasonalEvents.snapshot.preview.unlocked && (
                      <div className="space-y-2 pt-2 border-t border-white/10">
                        {seasonalEvents.resolvedEvents.map((ev) => {
                          const localVal: SeasonalEventMode =
                            seasonalEvents.snapshot.preview.overrides[ev.def.id] ?? 'auto';
                          return (
                            <div
                              key={ev.def.id}
                              className="rounded-lg bg-[#10151F] border border-white/10 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#F3F4F6] flex flex-wrap items-center gap-1.5">
                                  <span>{ev.def.iconGlyph}</span>
                                  <span>{ev.def.name}</span>
                                  <span
                                    className={`text-[9.5px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                                      ev.isActive
                                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                        : 'bg-slate-800/60 border-white/10 text-slate-400'
                                    }`}
                                  >
                                    {ev.isActive ? 'Active' : 'Off'} ·{' '}
                                    {ev.source === 'local_preview'
                                      ? 'Preview'
                                      : ev.source === 'remote_config'
                                        ? 'Remote'
                                        : 'Calendar'}
                                  </span>
                                </p>
                                <p className="text-[10px] font-mono text-[#8892A0]">
                                  Window: {ev.calendarWindowLabel} · Key: {ev.def.remoteConfigKey} (
                                  {ev.remoteConfigMode})
                                </p>
                              </div>

                              <div className="grid grid-cols-3 gap-1 shrink-0">
                                {(
                                  [
                                    { mode: 'auto' as SeasonalEventMode, label: 'Auto' },
                                    { mode: 'force_on' as SeasonalEventMode, label: 'Force On' },
                                    { mode: 'force_off' as SeasonalEventMode, label: 'Force Off' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.mode}
                                    type="button"
                                    onClick={() => {
                                      soundFx.playUiConfirm();
                                      setLocalEventPreviewOverride(ev.def.id, opt.mode);
                                    }}
                                    className={`min-h-[32px] px-2 rounded border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                                      localVal === opt.mode
                                        ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                                        : 'bg-[#161C28] border-white/10 text-[#9AA4B2] hover:text-white'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playUiConfirm();
                              resetLocalEventPreviewOverrides();
                            }}
                            className="min-h-[34px] px-3 rounded-lg rpg-btn-stone text-[11px] font-mono font-semibold text-[#CBD5E1] hover:text-white cursor-pointer"
                          >
                            Reset Overrides to Auto
                          </button>
                          {isInGame && onOpenSeasonalHub && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenSeasonalHub();
                              }}
                              className="min-h-[34px] px-3 rounded-lg rpg-btn-bronze text-[11px] font-mono font-bold cursor-pointer"
                            >
                              Open Event Hub
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>

              {onOpenDevMode && (
                <section className="rpg-panel-recessed rounded-xl p-4 space-y-2.5 border-[#D4A24C]/25">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-[#D4A24C]" /> Developer Mode
                    </h3>
                    {devModeActive && (
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#9AA4B2]">
                    Unlock all classes, Mythic &amp; Ultra-Mythic gear, maps, and playtest tools.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDevMode();
                    }}
                    className="w-full min-h-[44px] px-4 rounded-lg rpg-btn-stone border-[#D4A24C]/40 text-xs font-bold text-[#FDE68A] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-[#D4A24C]" />
                    <span>
                      {devModeActive ? 'Open Developer Toolkit' : 'Sign In to Developer Mode'}
                    </span>
                  </button>
                </section>
              )}
            </>
          )}

          {activeTab === 'controls' && (
            <>
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-2.5">
                <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                  <PixelCompassMapIcon className="w-3.5 h-3.5" /> Controls Reference
                </h3>
                <div className="grid grid-cols-1 gap-2 text-xs font-mono text-[#CBD5E1]">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#D4A24C] font-bold">Move</span>
                    <span className="text-right">Tap / Hold D-Pad / WASD</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#38BDF8] font-bold">Quick-Cast</span>
                    <span className="text-right">Keys 1–9 Skills · R Item</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#2FB573] font-bold">Weather &amp; Atlas</span>
                    <span className="text-right">Tap Top-Right Weather Orb</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#C084FC] font-bold">Quick Heal</span>
                    <span className="text-right">Hold Items Button (600ms)</span>
                  </div>
                </div>
              </section>

              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                      <Gamepad2 className="w-3.5 h-3.5 text-[#38BDF8]" /> Gamepad / Controller
                    </h3>
                    <p className="text-[11px] text-[#9AA4B2] mt-0.5 leading-snug">
                      Standard gamepad navigation &amp; synergy impact vibration
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !rumbleEnabled;
                        setRumbleEnabled(next);
                        if (next) triggerSynergyRumble('high');
                      }}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        rumbleEnabled
                          ? 'bg-[#2B2012] border-[#D4A24C] text-[#F6E2B3]'
                          : 'rpg-btn-stone text-[#9AA4B2]'
                      }`}
                    >
                      Rumble: {rumbleEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-[#CBD5E1]">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#D4A24C] font-bold">Move / Cursor</span>
                    <span className="text-right">L-Stick · D-Pad</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#4ADE80] font-bold">Interact / Confirm</span>
                    <span className="text-right">A / Cross</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#F87171] font-bold">Close / Back</span>
                    <span className="text-right">B / Circle</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#FDE68A] font-bold">Skills / Bag</span>
                    <span className="text-right">Y (Skills) · X (Menu)</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#38BDF8] font-bold">Combat Quick-Cast</span>
                    <span className="text-right">LB · RB · LT · RT</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141A26] border border-white/10">
                    <span className="text-[#C084FC] font-bold">Pan / Zoom</span>
                    <span className="text-right">R-Stick · LB/RB</span>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'network' && (
            <div className="space-y-3">
              <section className="rpg-panel-recessed rounded-xl p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-2">
                    <Wifi className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Peer-to-Peer Co-Op (2P)
                  </h3>
                  <span className="text-[10px] font-mono text-[#94A3B8]">
                    Direct Room Code · Offline-Safe
                  </span>
                </div>

                <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
                  Host a 2-player session to generate a Room Code, or join a friend&apos;s expedition directly without a dedicated server. Solo offline play works anytime without connecting.
                </p>

                {networkPanel ? (
                  networkPanel
                ) : (
                  <div className="rounded-lg bg-[#0D121D] border border-white/10 p-3 text-xs text-[#9AA4B2]">
                    P2P Co-Op controls are currently unavailable.
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Sticky Thumb-Zone Footer Actions: Manual Save & Exit Game (or Done on Title Screen) */}
        <div className="p-3 sm:p-4 bg-[#101520] border-t border-white/10 shrink-0 space-y-2">
          {!isInGame ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] px-4 rounded-lg rpg-btn-bronze text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Done &amp; Return</span>
            </button>
          ) : !confirmExit ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onManualSave();
                  setSavedNotice(true);
                  window.setTimeout(() => setSavedNotice(false), 1500);
                }}
                className="min-h-[46px] px-4 rounded-lg rpg-btn-bronze text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelFloppyIcon className="w-4 h-4" />
                <span>{savedNotice ? 'Saved!' : 'Save Progress'}</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="min-h-[46px] px-4 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-500/45 text-xs font-bold text-red-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelExitDoorIcon className="w-4 h-4" />
                <span>Exit Game</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExitToTitle}
                className="min-h-[46px] px-4 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelExitSaveIcon className="w-4 h-4" />
                <span>Save &amp; Exit to Title</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="min-h-[46px] px-4 rounded-lg rpg-btn-stone text-xs font-semibold text-[#C8D0DC] cursor-pointer"
              >
                Stay in Game
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
