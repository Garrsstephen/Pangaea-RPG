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
  Wrench,
} from 'lucide-react';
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
  muted?: boolean;
  onToggleMute?: () => void;
  multiplayerBar?: React.ReactNode;
}

function PangaeaLogoEmblem() {
  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div className="relative flex items-center justify-center">
        {/* Subtle stone & antique-gold halo */}
        <div
          className="absolute inset-0 rounded-full blur-xl opacity-50 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(212,162,76,0.45) 0%, rgba(56,189,248,0.16) 55%, transparent 75%)',
          }}
        />
        <svg
          viewBox="0 0 180 180"
          role="img"
          aria-label="Pangaea Supercontinent Compass Rose Emblem"
          className="relative w-32 h-32 sm:w-40 sm:h-40 drop-shadow-[0_12px_28px_rgba(0,0,0,0.88)]"
        >
          <defs>
            <radialGradient id="titleOcean" cx="42%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#163E63" />
              <stop offset="60%" stopColor="#0E243B" />
              <stop offset="100%" stopColor="#07111D" />
            </radialGradient>
            <linearGradient id="titleBronzeRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="35%" stopColor="#D4A24C" />
              <stop offset="72%" stopColor="#8C6226" />
              <stop offset="100%" stopColor="#4A2F0F" />
            </linearGradient>
            <linearGradient id="titleContinent" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="28%" stopColor="#3E7A4B" />
              <stop offset="62%" stopColor="#C88D44" />
              <stop offset="100%" stopColor="#26533D" />
            </linearGradient>
            <linearGradient id="needleGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
            <clipPath id="titleGlobeClip">
              <circle cx="90" cy="90" r="68" />
            </clipPath>
          </defs>

          {/* Outer Beveled Bronze Medallion */}
          <circle cx="90" cy="90" r="85" fill="#2A1B0C" stroke="#090708" strokeWidth="3" />
          <circle cx="90" cy="90" r="81" fill="none" stroke="url(#titleBronzeRim)" strokeWidth="7" />
          <circle cx="90" cy="90" r="74" fill="none" stroke="#3C2812" strokeWidth="2" />

          {/* Engraved Degree Ticks */}
          {Array.from({ length: 24 }).map((_, i) => {
            const ang = (i * 15 * Math.PI) / 180;
            const r1 = i % 6 === 0 ? 70 : 72;
            const r2 = 76;
            return (
              <line
                key={i}
                x1={90 + Math.cos(ang) * r1}
                y1={90 + Math.sin(ang) * r1}
                x2={90 + Math.cos(ang) * r2}
                y2={90 + Math.sin(ang) * r2}
                stroke={i % 6 === 0 ? '#FEF08A' : '#B48234'}
                strokeWidth={i % 6 === 0 ? 2 : 1}
              />
            );
          })}

          {/* Ocean Interior */}
          <circle cx="90" cy="90" r="68" fill="url(#titleOcean)" />

          {/* Pangaea Continent & Tethys Sea */}
          <g clipPath="url(#titleGlobeClip)">
            <ellipse cx="90" cy="90" rx="66" ry="34" fill="none" stroke="#1E4B72" strokeWidth="0.7" opacity="0.55" />
            <line x1="90" y1="22" x2="90" y2="158" stroke="#1E4B72" strokeWidth="0.7" opacity="0.5" />
            <line x1="22" y1="90" x2="158" y2="90" stroke="#1E4B72" strokeWidth="0.7" opacity="0.5" />
            <path
              d="M52 44 C68 32, 98 34, 114 48 C124 58, 110 68, 96 68 C82 68, 80 82, 90 92 C102 102, 128 102, 132 118 C136 134, 110 144, 82 140 C58 136, 40 118, 42 94 C44 74, 38 56, 52 44 Z"
              fill="url(#titleContinent)"
              stroke="#E6C98B"
              strokeWidth="1.5"
              strokeOpacity="0.65"
            />
            <circle cx="132" cy="58" r="5" fill="#4B7A54" stroke="#E6C98B" strokeWidth="1" strokeOpacity="0.5" />
            <circle cx="48" cy="128" r="4" fill="#346E4E" stroke="#E6C98B" strokeWidth="1" strokeOpacity="0.5" />
          </g>

          {/* Diagonal Minor Compass Points */}
          <g stroke="#291708" strokeWidth="1">
            <polygon points="90,90 95,84 126,54 84,85" fill="#D4A24C" />
            <polygon points="90,90 84,85 54,54 85,95" fill="#9E6E24" />
            <polygon points="90,90 96,95 126,126 85,95" fill="#9E6E24" />
            <polygon points="90,90 85,95 54,126 95,85" fill="#D4A24C" />
          </g>

          {/* Cardinal N / E / S / W Faceted Needles */}
          <g stroke="#1C0F06" strokeWidth="1.2" strokeLinejoin="round">
            {/* North */}
            <polygon points="90,26 98,82 90,90" fill="#FEF9C3" />
            <polygon points="90,26 82,82 90,90" fill="#D97706" />
            {/* South */}
            <polygon points="90,154 98,98 90,90" fill="#D97706" />
            <polygon points="90,154 82,98 90,90" fill="#FEF08A" />
            {/* East */}
            <polygon points="154,90 98,82 90,90" fill="#FEF08A" />
            <polygon points="154,90 98,98 90,90" fill="#B45309" />
            {/* West */}
            <polygon points="26,90 82,82 90,90" fill="#D97706" />
            <polygon points="26,90 82,98 90,90" fill="#FEF08A" />
          </g>

          {/* Center Pivot Astrolabe Jewel */}
          <circle cx="90" cy="90" r="10" fill="#2A1B0C" stroke="#FEF08A" strokeWidth="1.5" />
          <circle cx="90" cy="90" r="6" fill="url(#needleGold)" />
          <circle cx="88" cy="88" r="2" fill="#FFFFFF" opacity="0.85" />

          {/* Cardinal Rim Rivets */}
          <circle cx="90" cy="9" r="3.2" fill="#FEF08A" stroke="#3C2812" strokeWidth="1" />
          <circle cx="171" cy="90" r="3.2" fill="#FEF08A" stroke="#3C2812" strokeWidth="1" />
          <circle cx="90" cy="171" r="3.2" fill="#FEF08A" stroke="#3C2812" strokeWidth="1" />
          <circle cx="9" cy="90" r="3.2" fill="#FEF08A" stroke="#3C2812" strokeWidth="1" />
        </svg>
      </div>

      {/* Chiseled Title Typography paired directly with the circular emblem */}
      <div className="text-center space-y-1">
        <h1
          className="text-3xl sm:text-5xl font-black tracking-[0.14em] uppercase"
          style={{
            background: 'linear-gradient(180deg, #FFF3C4 0%, #E7BA61 48%, #9A6623 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 3px 0 #1A1208) drop-shadow(0 6px 14px rgba(0,0,0,0.9))',
          }}
        >
          Pangaea
        </h1>
        <div className="flex items-center justify-center gap-2.5 text-[11px] sm:text-xs font-mono tracking-[0.28em] uppercase text-[#C7A972]">
          <span className="h-[1px] w-7 bg-gradient-to-r from-transparent to-[#D4A24C]/70" />
          <span>Offline RPG</span>
          <span className="h-[1px] w-7 bg-gradient-to-l from-transparent to-[#D4A24C]/70" />
        </div>
      </div>
    </div>
  );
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
  muted = false,
  onToggleMute,
  multiplayerBar,
}: TitleScreenProps) {
  const [subView, setSubView] = useState<'press_start' | 'menu' | 'load' | 'exited'>(
    initialSubView
  );
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SaveSlotId | null>(null);

  const occupiedCount = slots.filter((s) => !s.isEmpty).length;

  useEffect(() => {
    if (subView !== 'press_start') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt') return;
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
      {/* Subtle 64-bit stone border frame */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 border-2 border-[#D4A24C]/25 rounded-xl shadow-[inset_0_0_40px_rgba(0,0,0,0.85)]" />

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
        <div className="relative z-10 w-full max-w-md rpg-frame-bronze rounded-xl p-6 sm:p-8 text-center space-y-5">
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
      ) : (
        <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-5 sm:gap-6 my-auto pt-10 sm:pt-4">
          {multiplayerBar && (
            <div className="w-full" onClick={(e) => e.stopPropagation()}>
              {multiplayerBar}
            </div>
          )}
          {/* Centered Pangaea Title Logo */}
          <PangaeaLogoEmblem />

          {/* Prompt / Menu / Save Slot Views */}
          {subView === 'press_start' && (
            <div className="pt-2 flex flex-col items-center gap-3 text-center w-full max-w-xs sm:max-w-sm">
              <button
                type="button"
                onClick={handleTapStart}
                className="w-full px-6 py-3 rounded-lg rpg-frame-bronze text-[#F6E2B3] font-mono text-xs sm:text-sm font-bold tracking-[0.2em] uppercase animate-pulse motion-reduce:animate-none hover:brightness-110 transition-all cursor-pointer"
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
                        className="w-7 h-7 rounded-[4px] border border-[#D4A24C]/75 shrink-0"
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
                / 3 Save Slots Active
              </span>
            </div>
          )}

          {subView === 'menu' && (
            <div className="w-full max-w-xs sm:max-w-sm space-y-3">
              {/* Google Authentication & Cloud Firestore Panel */}
              <div className="rpg-frame-bronze rounded-[8px] p-3.5 sm:p-4 space-y-2.5">
                {!cloudUser ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C] flex items-center gap-1.5">
                        <Cloud className="w-3.5 h-3.5" />
                        Cloud Save &amp; Sync
                      </span>
                      <span className="text-[10px] font-mono text-[#8892A0]">Firestore</span>
                    </div>
                    {onSignInWithGoogle && (
                      <button
                        type="button"
                        disabled={cloudAuthLoading}
                        onClick={() => {
                          soundFx.playObelisk();
                          onSignInWithGoogle();
                        }}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-[6px] rpg-btn-stone text-[#F3F4F6] font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <GoogleLogoMark />
                        <span>
                          {cloudAuthLoading ? 'Signing in...' : 'Sign in with Google'}
                        </span>
                      </button>
                    )}
                    <p className="text-[11px] text-[#9AA4B2] leading-snug">
                      Sign in to automatically save &amp; restore your level, score, inventory, and
                      settings across sessions.
                    </p>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {cloudUser.photoURL ? (
                          <img
                            src={cloudUser.photoURL}
                            alt={cloudUser.displayName || 'Google User'}
                            className="w-9 h-9 rounded-[5px] border border-[#D4A24C]/75 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-[5px] rpg-panel-recessed border-[#D4A24C]/65 flex items-center justify-center shrink-0">
                            <CloudCheck className="w-4 h-4 text-emerald-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#F6E2B3] truncate">
                            {cloudUser.displayName || 'Pangaea Adventurer'}
                          </p>
                          <p className="text-[10px] font-mono text-[#9AA4B2] truncate">
                            {cloudUser.email}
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
                          className="min-h-[36px] px-2.5 rounded-lg bg-[#141925] hover:bg-red-950/60 border border-white/10 hover:border-red-500/40 text-[11px] font-semibold text-[#CBD5E1] hover:text-red-200 flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      )}
                    </div>

                    <div className="rounded-lg bg-[#0D111A] border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="flex items-center gap-1.5 text-emerald-300">
                        <CloudCheck className="w-3.5 h-3.5 shrink-0" />
                        {cloudSyncStatus === 'syncing'
                          ? 'Syncing Cloud State...'
                          : cloudSyncStatus === 'error'
                            ? 'Cloud Sync Retry Needed'
                            : 'Cloud Firestore Synced'}
                      </span>
                      {cloudPrimarySummary && (
                        <span className="text-[#FDE68A] tabular-nums">
                          Lv.{cloudPrimarySummary.level} · {cloudPrimarySummary.score.toLocaleString()} pts
                        </span>
                      )}
                    </div>

                    {cloudPrimarySummary && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playVictory();
                          onLoadSlot(cloudPrimarySummary.slot);
                        }}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wide flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span className="truncate">
                            Continue {cloudPrimarySummary.heroName} (Slot {cloudPrimarySummary.slot})
                          </span>
                        </span>
                        <span className="text-[10px] font-mono opacity-90 shrink-0">
                          {cloudPrimarySummary.inventoryCount} Gear
                        </span>
                      </button>
                    )}
                  </div>
                )}
                {cloudError && (
                  <p className="text-[11px] font-mono text-red-300 bg-red-950/50 border border-red-500/40 rounded-lg px-2.5 py-1.5">
                    {cloudError}
                  </p>
                )}
              </div>

              <div className="rpg-frame-bronze rounded-xl p-4 sm:p-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playObelisk();
                    onStartNewGame();
                  }}
                  className="w-full min-h-[46px] px-4 py-3 rounded-lg rpg-btn-bronze font-extrabold text-sm tracking-wide flex items-center justify-between transition-transform active:scale-95 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Play className="w-4 h-4 fill-current" />
                    New Game
                  </span>
                  <span className="text-[11px] font-mono uppercase opacity-80">Class Select</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playObelisk();
                    setConfirmDeleteSlot(null);
                    setSubView('load');
                  }}
                  className="w-full min-h-[46px] px-4 py-3 rounded-lg rpg-btn-stone text-[#E6EEF8] font-bold text-sm tracking-wide flex items-center justify-between transition-transform active:scale-95 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderOpen className="w-4 h-4 text-[#38BDF8]" />
                    Load Game
                  </span>
                  <span className="text-[11px] font-mono text-[#7DD3FC] tabular-nums">
                    {occupiedCount}/3 Saved
                  </span>
                </button>

                {onOpenOptions && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playUiConfirm();
                      onOpenOptions();
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-lg rpg-btn-stone border border-[#D4A24C]/40 hover:border-[#D4A24C] text-[#F6E2B3] font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <PixelCogIcon className="w-4 h-4 shrink-0" />
                      Options &amp; Audio
                    </span>
                    <span className="text-[11px] font-mono text-[#9AA4B2]">
                      Settings
                    </span>
                  </button>
                )}

                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundFx.playUiConfirm()}
                  aria-label="Join the Pangaea Discord Community"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1A1F38]/90 hover:bg-[#232A4B] border border-[#5865F2]/60 hover:border-[#8EA1E1] text-[#E0E7FF] font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <DiscordLogoMark className="w-4 h-4 shrink-0 text-[#8EA1E1]" />
                    Discord
                  </span>
                  <span className="text-[11px] font-mono text-[#A5B4FC]">
                    Community
                  </span>
                </a>

                {onOpenDevMode && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playObelisk();
                      onOpenDevMode();
                    }}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg border font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer ${
                      devModeActive
                        ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200 hover:border-emerald-300'
                        : 'rpg-panel-recessed border-white/10 hover:border-[#D4A24C]/50 text-[#CBD5E1] hover:text-[#FDE68A]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Wrench className="w-4 h-4 text-[#D4A24C]" />
                      Developer Mode
                    </span>
                    <span className="text-[11px] font-mono opacity-85">
                      {devModeActive ? 'Active' : 'Playtest'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExitApp}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg rpg-panel-recessed hover:border-red-500/50 text-[#9AA4B2] hover:text-red-200 font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <PixelExitDoorIcon className="w-4 h-4" />
                    Exit
                  </span>
                  <span className="text-[11px] font-mono opacity-75">Close</span>
                </button>
              </div>
            </div>
          )}

          {subView === 'load' && (
            <div className="w-full rpg-frame-bronze rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <PixelFloppyIcon className="w-4 h-4" />
                  <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3]">
                    Load Expedition Chronicle (3 Save Slots)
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
                        className="rounded-xl bg-[#0C1018] border border-dashed border-white/15 p-3.5 sm:p-4 flex items-center justify-between gap-3"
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
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#182132] hover:bg-[#223049] border border-[#D4A24C]/40 text-[#F6E2B3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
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
                      className="rounded-xl bg-[#131926] border border-[#D4A24C]/30 hover:border-[#D4A24C]/65 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#0B0F18] border border-white/15 flex items-center justify-center shrink-0">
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
