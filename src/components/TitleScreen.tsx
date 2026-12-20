import { useEffect, useState } from 'react';
import type { AuthUser } from '../authService';
import {
  ArrowLeft,
  Cloud,
  CloudCheck,
  FolderOpen,
  LogOut,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Wifi,
  Wrench,
} from '@/src/components/LucideIcons';
import { ARCHETYPE_TREES } from '../data/classData';
import { getAscensionDef, getEffectiveAscensionId } from '../data/ascensionData';
import { PixelSprite } from './PixelSprite';
import {
  PixelCogIcon,
  PixelCompassMapIcon,
  PixelExitDoorIcon,
  PixelFloppyIcon,
  PixelMapPinIcon,
  PixelSoundWaveIcon,
  PixelTimerClockIcon,
} from './PixelUiIcons';
import { SpriteManager } from '../utils/SpriteManager';
import type { CloudPlayerGameStateSummary } from '../utils/cloudSaveService';
import {
  formatPlaytime,
  formatSaveTimestamp,
  SaveSlotId,
  SaveSlotSummary,
} from '../utils/saveSystem';
import { soundFx } from '../utils/soundFx';
import { dispatchInputFlush, hasOpenDialogInDom } from '../utils/inputFlush';
import { PangaeaLogo } from './PangaeaLogo';

interface TitleScreenProps {
  slots: SaveSlotSummary[];
  initialSubView?: 'press_start' | 'menu' | 'load';
  onStartNewGame: (preferredSlot?: SaveSlotId) => void;
  onLoadSlot: (slot: SaveSlotId) => void;
  onDeleteSlot: (slot: SaveSlotId) => void;
  cloudUser?: AuthUser | null;
  cloudAuthLoading?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudError?: string | null;
  cloudPrimarySummary?: CloudPlayerGameStateSummary | null;
  onSignInWithGoogle?: () => void;
  onSignOutGoogle?: () => void;
  devModeActive?: boolean;
  onOpenDevMode?: () => void;
  onOpenOptions?: () => void;
  onOpenMultiplayer?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
}

function GoogleLogoMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

const DISCORD_INVITE_URL = 'https://discord.gg/VDGW2U88wX';

function DiscordLogoMark({ className = 'w-4 h-4 shrink-0' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function TitleScreen({
  slots,
  initialSubView = 'press_start',
  onStartNewGame,
  onLoadSlot,
  onDeleteSlot,
  cloudUser,
  cloudAuthLoading = false,
  cloudSyncStatus = 'idle',
  cloudError = null,
  cloudPrimarySummary = null,
  onSignInWithGoogle,
  onSignOutGoogle,
  devModeActive = false,
  onOpenDevMode,
  onOpenOptions,
  onOpenMultiplayer,
  muted = false,
  onToggleMute,
}: TitleScreenProps) {
  const [subView, setSubView] = useState<'press_start' | 'menu' | 'load' | 'exited'>(
    initialSubView
  );
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);

  const occupiedCount = slots.filter((s) => !s.isEmpty).length;

  useEffect(() => {
    dispatchInputFlush();
  }, [subView, confirmDeleteSlot]);

  useEffect(() => {
    if (subView !== 'press_start') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (hasOpenDialogInDom()) return;
      if (
        e.key === 'Tab' ||
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta' ||
        e.key === 'Escape' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        return;
      }
      soundFx.playObelisk();
      setSubView('menu');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [subView]);

  const handleTapStart = () => {
    if (subView !== 'press_start') return;
    soundFx.playObelisk();
    setSubView('menu');
  };

  const handleExitApp = () => {
    soundFx.playObelisk();
    try {
      window.close();
    } catch {
      // Browsers may block script window.close() if not script-opened
    }
    setSubView('exited');
  };

  return (
    <div
      onClick={subView === 'press_start' ? handleTapStart : undefined}
      className={`fixed inset-0 z-50 h-dvh overflow-y-auto overscroll-contain safe-area-screen flex flex-col items-center justify-center select-none stone-masonry-bg ${
        subView === 'press_start' ? 'cursor-pointer' : ''
      }`}
    >
      {/* Dark high-fantasy weathered bronze & silver border frame */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 border-2 border-[#06080D] outline outline-1 outline-[#D4A24C]/40 -outline-offset-2 rounded-xl shadow-[inset_0_0_54px_rgba(0,0,0,0.9),0_0_0_1px_rgba(148,163,184,0.18)]">
        <span className="absolute -top-1 -left-1 w-3 h-3 rotate-45 bg-[#1C2332] border border-[#D4A24C]/70 shadow" />
        <span className="absolute -top-1 -right-1 w-3 h-3 rotate-45 bg-[#1C2332] border border-[#D4A24C]/70 shadow" />
        <span className="absolute -bottom-1 -left-1 w-3 h-3 rotate-45 bg-[#1C2332] border border-[#D4A24C]/70 shadow" />
        <span className="absolute -bottom-1 -right-1 w-3 h-3 rotate-45 bg-[#1C2332] border border-[#D4A24C]/70 shadow" />
      </div>

      {/* Top-Right Title Screen Settings Cog, Discord & Audio Mute Bar */}
      {subView !== 'exited' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed top-4 right-4 sm:top-7 sm:right-7 z-30 flex items-center gap-2"
        >
          {subView !== 'menu' && (
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                soundFx.playUiConfirm();
              }}
              aria-label="Join the Pangaea Discord Community"
              title="Join Discord"
              className="min-h-[42px] px-3 rounded-xl rpg-btn-stone border-2 border-[#5865F2]/75 hover:border-[#8EA1E1] text-[#C7D2FE] hover:text-white text-xs font-bold flex items-center gap-2 shadow-xl transition-transform active:scale-95 cursor-pointer"
            >
              <DiscordLogoMark className="w-4 h-4 shrink-0 text-[#8EA1E1]" />
              <span className="hidden sm:inline">Discord</span>
            </a>
          )}
          {onToggleMute && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
              className={`min-h-[42px] min-w-[42px] px-2.5 rounded-xl border-2 flex items-center justify-center shadow-xl transition-colors cursor-pointer ${
                muted
                  ? 'rpg-btn-stone border-rose-500/55 text-rose-300'
                  : 'rpg-btn-stone border-emerald-500/45 text-emerald-300 hover:border-[#D4A24C]'
              }`}
            >
              <PixelSoundWaveIcon className="w-4 h-4" muted={muted} />
            </button>
          )}
          {onOpenOptions && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundFx.playUiConfirm();
                onOpenOptions();
              }}
              aria-label="Open Game Settings and Audio Options"
              title="Settings & Audio Options"
              className="min-h-[42px] px-3 rounded-xl rpg-btn-stone border-2 border-[#D4A24C]/70 hover:border-[#FDE68A] text-[#F6E2B3] text-xs font-bold flex items-center gap-2 shadow-xl transition-transform active:scale-95 cursor-pointer"
            >
              <PixelCogIcon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Options</span>
            </button>
          )}
        </div>
      )}

      {subView === 'exited' ? (
        <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-4">
          <PangaeaLogo size="load" />
          <div className="w-full rpg-frame-bronze rounded-xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-lg rpg-panel-recessed flex items-center justify-center">
              <PixelExitDoorIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-display font-bold text-[#F6E2B3]">Chronicle Safely Closed</h2>
              <p className="text-xs text-[#9AA4B2] leading-relaxed">
                Your local expedition save slots are preserved safely on this device. You may close
                this tab or return to the Title Screen anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playObelisk();
                setSubView('menu');
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg rpg-btn-bronze font-bold text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Return to Title Screen
            </button>
          </div>
        </div>
      ) : (
        <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-2.5 sm:gap-3.5 my-auto pt-6 sm:pt-2">
          {/* Centered Pangaea RPG Logo */}
          <PangaeaLogo
            size={subView === 'press_start' ? 'hero' : subView === 'load' ? 'load' : 'menu'}
          />

          {/* Prompt / Menu / Save Slot Views */}
          {subView === 'press_start' && (
            <div className="pt-1 flex flex-col items-center gap-2.5 text-center w-full max-w-xs sm:max-w-sm">
              <button
                type="button"
                onClick={handleTapStart}
                className="w-full px-5 py-2.5 rounded-lg rpg-frame-bronze text-[#F6E2B3] font-mono text-xs sm:text-sm font-bold tracking-[0.18em] uppercase animate-pulse motion-reduce:animate-none hover:brightness-110 transition-all cursor-pointer"
              >
                Press Start / Tap to Begin
              </button>

              {onSignInWithGoogle && !cloudUser && (
                <button
                  type="button"
                  disabled={cloudAuthLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundFx.playObelisk();
                    onSignInWithGoogle();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-[6px] rpg-btn-stone text-[#F3F4F6] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <GoogleLogoMark />
                  <span>
                    {cloudAuthLoading ? 'Connecting Google Account...' : 'Sign in with Google'}
                  </span>
                </button>
              )}

              {cloudUser && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-[6px] rpg-panel-recessed border border-emerald-500/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {cloudUser.photoURL ? (
                      <img
                        src={cloudUser.photoURL}
                        alt={cloudUser.displayName || 'Google User'}
                        className="w-7 h-7 rounded-[4px] border border-[#D4A24C]/75 object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <CloudCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                        {cloudUser.displayName || cloudUser.email}
                      </p>
                      <p className="text-[10px] font-mono text-emerald-300 truncate">
                        {cloudSyncStatus === 'syncing'
                          ? 'Syncing Cloud Firestore...'
                          : cloudPrimarySummary
                            ? `Cloud Lv.${cloudPrimarySummary.level} · Score ${cloudPrimarySummary.score.toLocaleString()}`
                            : 'Cloud Save Active'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {cloudPrimarySummary && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundFx.playVictory();
                          onLoadSlot(cloudPrimarySummary.slot);
                        }}
                        className="min-h-[34px] px-3 rounded-[4px] rpg-btn-bronze text-[11px] font-extrabold shrink-0 cursor-pointer"
                      >
                        Resume
                      </button>
                    )}
                    {onSignOutGoogle && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundFx.playObelisk();
                          onSignOutGoogle();
                        }}
                        title="Sign Out"
                        className="min-h-[34px] px-2.5 rounded-[4px] rpg-btn-stone text-[11px] font-mono text-[#CBD5E1] hover:text-red-200 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {cloudError && (
                <p
                  onClick={(e) => e.stopPropagation()}
                  className="text-[11px] font-mono text-red-300 bg-red-950/60 border border-red-500/45 rounded-[6px] px-3 py-1.5 w-full"
                >
                  {cloudError}
                </p>
              )}

              <span className="text-[11px] font-mono text-[#9AA4B2] tabular-nums">
                {cloudUser ? 'Cloud & Local Chronicle' : 'Offline World Chronicle'} · {occupiedCount}{' '}
                / 5 Save Slots Active
              </span>
            </div>
          )}

          {subView === 'menu' && (
            <div className="w-full max-w-[360px] space-y-2">
              {/* Compact Google Authentication & Cloud Save Strip */}
              <div className="rpg-frame-bronze rounded-lg p-2.5 sm:p-3 space-y-1.5">
                {!cloudUser ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C] flex items-center gap-1.5 font-bold">
                        <Cloud className="w-3.5 h-3.5 shrink-0" />
                        <span>Cloud Save</span>
                      </div>
                      <p className="text-[10px] text-[#9AA4B2] truncate">
                        Sync progress across devices
                      </p>
                    </div>
                    {onSignInWithGoogle && (
                      <button
                        type="button"
                        disabled={cloudAuthLoading}
                        onClick={() => {
                          soundFx.playObelisk();
                          onSignInWithGoogle();
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-md rpg-btn-stone text-[#F3F4F6] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <GoogleLogoMark />
                        <span>{cloudAuthLoading ? 'Signing in...' : 'Sign in'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {cloudUser.photoURL ? (
                          <img
                            src={cloudUser.photoURL}
                            alt={cloudUser.displayName || 'Google User'}
                            className="w-7 h-7 rounded border border-[#D4A24C]/75 object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded rpg-panel-recessed border-[#D4A24C]/65 flex items-center justify-center shrink-0">
                            <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#F6E2B3] truncate leading-tight">
                            {cloudUser.displayName || 'Pangaea Adventurer'}
                          </p>
                          <p className="text-[10px] font-mono text-emerald-300 truncate leading-tight">
                            {cloudSyncStatus === 'syncing'
                              ? 'Syncing Cloud...'
                              : cloudSyncStatus === 'error'
                                ? 'Sync Retry Needed'
                                : cloudPrimarySummary
                                  ? `Synced · Lv.${cloudPrimarySummary.level}`
                                  : 'Cloud Synced'}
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
                          title="Sign Out"
                          className="min-h-[32px] px-2 rounded-md bg-[#141925] hover:bg-red-950/60 border border-white/10 hover:border-red-500/40 text-[10px] font-semibold text-[#CBD5E1] hover:text-red-200 flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Sign Out</span>
                        </button>
                      )}
                    </div>

                    {cloudPrimarySummary && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playVictory();
                          onLoadSlot(cloudPrimarySummary.slot);
                        }}
                        className="w-full min-h-[36px] px-3 py-1.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wide flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Play className="w-3 h-3 fill-current shrink-0" />
                          <span className="truncate">
                            Continue {cloudPrimarySummary.heroName}
                          </span>
                        </span>
                        <span className="text-[10px] font-mono opacity-90 shrink-0 tabular-nums">
                          Slot {cloudPrimarySummary.slot}
                        </span>
                      </button>
                    )}
                  </div>
                )}
                {cloudError && (
                  <p className="text-[10px] font-mono text-red-300 bg-red-950/50 border border-red-500/40 rounded px-2 py-1">
                    {cloudError}
                  </p>
                )}
              </div>

              {/* Compact Primary & Utility Actions Card */}
              <div className="rpg-frame-bronze rounded-xl p-2.5 sm:p-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playObelisk();
                    onStartNewGame();
                  }}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg rpg-btn-bronze font-extrabold text-xs sm:text-[13px] tracking-wide flex items-center justify-between transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    New Game
                  </span>
                  <span className="text-[10px] font-mono uppercase opacity-80">Class Select</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playObelisk();
                    setConfirmDeleteSlot(null);
                    setSubView('load');
                  }}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg rpg-btn-stone text-[#E6EEF8] font-bold text-xs sm:text-[13px] tracking-wide flex items-center justify-between transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <FolderOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Load Game
                  </span>
                  <span className="text-[10px] font-mono text-[#7DD3FC] tabular-nums">
                    {occupiedCount}/5 Saved
                  </span>
                </button>

                {onOpenOptions && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiConfirm();
                      onOpenOptions();
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-[#D4A24C]/40 hover:border-[#D4A24C] text-[#F6E2B3] font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <PixelCogIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Options</span>
                    </span>
                    <span className="text-[10px] font-mono text-[#D4A24C]">Audio &amp; System</span>
                  </button>
                )}

                {onOpenMultiplayer && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiConfirm();
                      onOpenMultiplayer();
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D1A2B]/95 hover:bg-[#132640] border border-cyan-400/50 hover:border-cyan-300 text-cyan-100 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Wifi className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>Multiplayer</span>
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300">P2P Co-Op</span>
                  </button>
                )}

                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundFx.playUiConfirm()}
                  aria-label="Join the Pangaea Discord Community"
                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#1A1F38]/90 hover:bg-[#232A4B] border border-[#5865F2]/60 hover:border-[#8EA1E1] text-[#E0E7FF] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <DiscordLogoMark className="w-3.5 h-3.5 shrink-0 text-[#8EA1E1]" />
                  <span>Discord</span>
                </a>

                <div className="grid grid-cols-2 gap-1.5">
                  {onOpenDevMode && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playObelisk();
                        onOpenDevMode();
                      }}
                      className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        devModeActive
                          ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200 hover:border-emerald-300'
                          : 'rpg-panel-recessed border-white/10 hover:border-[#D4A24C]/50 text-[#CBD5E1] hover:text-[#FDE68A]'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5 text-[#D4A24C] shrink-0" />
                      <span>{devModeActive ? 'Dev Active' : 'Dev Mode'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleExitApp}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg rpg-panel-recessed hover:border-red-500/50 text-[#9AA4B2] hover:text-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      !onOpenDevMode ? 'col-span-2' : ''
                    }`}
                  >
                    <PixelExitDoorIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Exit</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {subView === 'load' && (
            <div className="w-full rpg-frame-bronze rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <PixelFloppyIcon className="w-4 h-4" />
                  <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3]">
                    Load Expedition Chronicle (5 Save Slots)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteSlot(null);
                    setSubView('menu');
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg rpg-btn-stone text-xs font-semibold text-[#C8D0DC] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {slots.map((slot) => {
                  if (slot.isEmpty || !slot.hero) {
                    return (
                      <div
                        key={slot.slot}
                        className="rounded-xl rpg-panel-recessed border-dashed border-[#94A3B8]/25 p-3.5 sm:p-4 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-mono uppercase text-[#7E8999]">
                            Save Slot {slot.slot} · Empty
                          </p>
                          <p className="text-sm font-semibold text-[#9AA4B2]">
                            No Chronicle Recorded
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playObelisk();
                            onStartNewGame(slot.slot);
                          }}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl rpg-btn-stone text-[#F6E2B3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" /> Start Hero
                        </button>
                      </div>
                    );
                  }

                  const tree = ARCHETYPE_TREES[slot.hero.archetype];
                  const spriteKey = SpriteManager.resolveActiveSprite(slot.hero);
                  const slotAscId = getEffectiveAscensionId(slot.hero);
                  const slotAscDef = getAscensionDef(slotAscId);
                  const isConfirmingDelete = confirmDeleteSlot === slot.slot;

                  return (
                    <div
                      key={slot.slot}
                      className="rounded-xl rpg-frame-stone hover:outline-[#D4A24C]/75 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl rpg-panel-recessed flex items-center justify-center shrink-0">
                          <PixelSprite
                            sprite={spriteKey}
                            size={40}
                            crownAccessory={slot.hero.equippedCrownAccessory}
                            ascensionId={slotAscId}
                            druidForm={slot.hero.druidForm}
                            hpRatio={slot.hero.hp / Math.max(1, slot.hero.maxHp)}
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono font-bold uppercase text-[#D4A24C]">
                              Slot {slot.slot}
                            </span>
                            <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6] leading-snug break-words">
                              {slot.hero.name}
                            </h3>
                            <span
                              className="text-[11px] font-mono font-semibold"
                              style={{ color: slotAscDef?.accentHex ?? tree.accentHex }}
                            >
                              {slotAscDef ? slotAscDef.name : tree.title.replace(' Lineage', '')} · T{slot.hero.tier}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#9AA4B2] tabular-nums">
                            <span className="text-[#E6EEF8] font-semibold">
                              Lv.{slot.hero.level}
                            </span>
                            <span className="flex items-center gap-1">
                              <PixelTimerClockIcon className="w-3 h-3" />
                              {formatPlaytime(slot.playtimeSeconds)}
                            </span>
                            <span className="flex items-center gap-1 leading-snug break-words">
                              <PixelMapPinIcon className="w-3 h-3 shrink-0" />
                              {slot.countryLabel ?? 'United Kingdom'}
                              {slot.heroPos ? ` (${slot.heroPos.x},${slot.heroPos.y})` : ''}
                            </span>
                            <span className="flex items-center gap-1 text-[#7E8999]">
                              <PixelCompassMapIcon className="w-3 h-3" />
                              {formatSaveTimestamp(slot.savedAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 justify-end">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSlot(slot.slot);
                                setConfirmDeleteSlot(null);
                              }}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(null)}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1D2536] text-[#C8D0DC] text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(slot.slot)}
                              aria-label={`Delete Save Slot ${slot.slot}`}
                              title="Delete Save Slot"
                              className="min-h-[40px] px-2.5 py-2 rounded-xl bg-[#0D1017] hover:bg-red-950/60 border border-white/10 hover:border-red-500/40 text-[#8892A0] hover:text-red-300 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundFx.playVictory();
                                onLoadSlot(slot.slot);
                              }}
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D4A24C] hover:bg-[#E2B25C] text-[#090C12] text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              Load
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
