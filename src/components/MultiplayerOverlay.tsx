import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Navigation,
  Swords,
  Unplug,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from '@/src/components/LucideIcons';
import type {
  CombatInviteInfo,
  MultiplayerMode,
  MultiplayerStatus,
  RemotePlayerPresence,
} from '../types/multiplayer';
import { soundFx } from '../utils/soundFx';

interface MultiplayerConnectionBarProps {
  mode: MultiplayerMode;
  status: MultiplayerStatus;
  statusDetail?: string;
  roomId: string;
  errorMsg: string | null;
  copied: boolean;
  partners?: RemotePlayerPresence[];
  partnerName?: string | null;
  partnerCoords?: { x: number; y: number; mapId: string } | null;
  isOnTitleScreen?: boolean;
  embedded?: boolean;
  onHostGame: () => void;
  onJoinGame: (roomId: string) => void;
  onRetryJoin?: () => void;
  onCopyRoomId: () => void;
  onPlaySolo: () => void;
  onEnterWorldWithHost?: () => void;
  onWarpToPartner?: (peerId?: string) => void;
  onClose?: () => void;
}

export function MultiplayerConnectionBar({
  mode,
  status,
  statusDetail,
  roomId,
  errorMsg,
  copied,
  partners = [],
  partnerName,
  partnerCoords,
  isOnTitleScreen = false,
  embedded = false,
  onHostGame,
  onJoinGame,
  onRetryJoin,
  onCopyRoomId,
  onPlaySolo,
  onEnterWorldWithHost,
  onWarpToPartner,
  onClose,
}: MultiplayerConnectionBarProps) {
  const [joinInput, setJoinInput] = useState('');

  const partyCount =
    status === 'connected'
      ? Math.min(3, Math.max(2, 1 + partners.length))
      : 1;
  const connectedNamesLabel =
    partners.length > 0
      ? partners.map((p) => `${p.role.toUpperCase()} ${p.name}`).join(' · ')
      : partnerName || null;

  const statusMeta = (() => {
    switch (status) {
      case 'connecting':
        return {
          label: statusDetail || 'Connecting...',
          dotClass: 'bg-amber-400 animate-pulse',
          textClass: 'text-amber-200',
          borderClass: 'border-amber-400/45',
        };
      case 'waiting':
        return {
          label: statusDetail || 'Waiting for Players (1/3)...',
          dotClass: 'bg-sky-400 animate-pulse',
          textClass: 'text-sky-200',
          borderClass: 'border-sky-400/50',
        };
      case 'connected':
        return {
          label: connectedNamesLabel
            ? `Party ${partyCount}/3 · ${connectedNamesLabel}`
            : mode === 'host'
              ? `Connected (${partyCount}/3)`
              : `Connected (${partyCount}/3) · Host Online`,
          dotClass: 'bg-emerald-400',
          textClass: 'text-emerald-200',
          borderClass: 'border-emerald-400/55',
        };
      case 'disconnected':
        return {
          label: 'Disconnected',
          dotClass: 'bg-rose-400',
          textClass: 'text-rose-200',
          borderClass: 'border-rose-400/55',
        };
      case 'error':
        return {
          label: 'Connection Error',
          dotClass: 'bg-rose-500',
          textClass: 'text-rose-200',
          borderClass: 'border-rose-500/60',
        };
      default:
        return {
          label: 'Solo Mode (Offline)',
          dotClass: 'bg-slate-400',
          textClass: 'text-slate-300',
          borderClass: 'border-white/15',
        };
    }
  })();

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        embedded
          ? 'w-full rounded-xl bg-[#0D121D] border border-[#D4A24C]/30 p-3 sm:p-4 space-y-2.5'
          : 'w-full max-w-4xl mx-auto rpg-frame-bronze rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-2xl space-y-2'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Brand & Status Pill */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md rpg-panel-recessed border border-[#D4A24C]/60 flex items-center justify-center shrink-0">
            {status === 'connected' ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : status === 'connecting' || status === 'waiting' ? (
              <Loader2 className="w-4 h-4 text-sky-300 animate-spin" />
            ) : status === 'error' || status === 'disconnected' ? (
              <WifiOff className="w-4 h-4 text-rose-400" />
            ) : (
              <Users className="w-4 h-4 text-[#D4A24C]" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#F6E2B3]">
                3P Co-Op P2P
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0B0F17] border ${statusMeta.borderClass} text-[10px] font-mono font-bold ${statusMeta.textClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                <span>{statusMeta.label}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Host / Room ID / Join Controls / Play Solo */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Active Host Room Display + Copy Button (shown once broker/relay confirms roomId) */}
          {mode === 'host' && roomId && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-[5px] bg-[#0B1019] border border-[#D4A24C]/65">
              <span className="text-[10px] font-mono text-[#9AA4B2]">ROOM:</span>
              <span className="text-xs font-mono font-extrabold text-[#FDE68A] tracking-wider select-all">
                {roomId}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiConfirm();
                  onCopyRoomId();
                }}
                title="Copy Room ID"
                className="px-2 py-0.5 rounded bg-[#1E2636] hover:bg-[#2A344B] border border-white/15 text-[10px] font-mono font-bold text-[#E2E8F0] flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#D4A24C]" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Host Game Button */}
          {(mode === 'solo' || status === 'error' || status === 'disconnected') && (
            <button
              type="button"
              onClick={() => {
                soundFx.playObelisk();
                onHostGame();
              }}
              className="min-h-[34px] px-3 py-1 rounded-[5px] rpg-btn-bronze text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Host Game</span>
            </button>
          )}

          {/* Join Game Input + Button */}
          {status !== 'connected' && mode !== 'host' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!joinInput.trim()) return;
                soundFx.playObelisk();
                onJoinGame(joinInput);
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="Room ID (e.g. game-7K4M)"
                aria-label="Enter Host Room ID"
                maxLength={20}
                className="w-36 sm:w-44 h-[34px] px-2.5 rounded-[5px] bg-[#0B0F17] border border-[#D4A24C]/45 focus:border-[#FDE68A] focus:outline-none text-xs font-mono text-[#F3F4F6] placeholder:text-[#64748B]"
              />
              <button
                type="submit"
                disabled={!joinInput.trim() || status === 'connecting'}
                className="min-h-[34px] px-2.5 py-1 rounded-[5px] rpg-btn-stone border border-sky-400/55 hover:border-sky-300 text-sky-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Join Game</span>
              </button>
            </form>
          )}

          {/* Guest connected on TitleScreen quick-enter */}
          {isOnTitleScreen && status === 'connected' && mode === 'guest' && onEnterWorldWithHost && (
            <button
              type="button"
              onClick={() => {
                soundFx.playVictory();
                onEnterWorldWithHost();
              }}
              className="min-h-[34px] px-3 py-1 rounded-[5px] bg-emerald-700 hover:bg-emerald-600 border border-emerald-300/70 text-white text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Enter Host&apos;s World</span>
            </button>
          )}

          {/* In-Game One-Click Warp to Teammates */}
          {!isOnTitleScreen && status === 'connected' && onWarpToPartner && (
            partners.length > 0 ? (
              partners.map((p) => (
                <button
                  key={p.peerId || p.role}
                  type="button"
                  onClick={() => onWarpToPartner(p.peerId)}
                  title={`Warp beside ${p.name} (${p.x}, ${p.y})`}
                  className="min-h-[34px] px-2.5 py-1 rounded-[5px] bg-sky-800 hover:bg-sky-700 border border-sky-300/70 text-sky-50 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shadow transition-colors"
                >
                  <Navigation className="w-3 h-3 text-sky-200" />
                  <span>
                    Warp {p.role.toUpperCase()} {p.name} ({p.x},{p.y})
                  </span>
                </button>
              ))
            ) : partnerName || partnerCoords ? (
              <button
                type="button"
                onClick={() => onWarpToPartner()}
                title={
                  partnerCoords
                    ? `Warp beside ${partnerName ?? 'partner'} (${partnerCoords.x}, ${partnerCoords.y})`
                    : 'Warp beside partner'
                }
                className="min-h-[34px] px-3 py-1 rounded-[5px] bg-sky-800 hover:bg-sky-700 border border-sky-300/70 text-sky-50 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer shadow transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-200" />
                <span>
                  Warp to {partnerName ? partnerName : mode === 'guest' ? 'Host' : 'P2'}
                  {partnerCoords ? ` (${partnerCoords.x},${partnerCoords.y})` : ''}
                </span>
              </button>
            ) : null
          )}

          {/* Play Solo Fallback / Disconnect */}
          <button
            type="button"
            onClick={() => {
              soundFx.playUiConfirm();
              onPlaySolo();
            }}
            className="min-h-[34px] px-2.5 py-1 rounded-[5px] rpg-btn-stone border border-white/15 hover:border-amber-400/55 text-[11px] font-semibold text-[#CBD5E1] hover:text-[#F6E2B3] flex items-center gap-1 cursor-pointer transition-colors"
          >
            {status === 'connected' || status === 'waiting' ? (
              <>
                <Unplug className="w-3.5 h-3.5 text-rose-300" />
                <span>Leave / Play Solo</span>
              </>
            ) : (
              <span>Play Solo</span>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide Multiplayer Panel"
              className="min-h-[34px] w-[34px] rounded-[5px] rpg-btn-stone border border-white/15 text-[#9AA4B2] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="px-2.5 py-1.5 rounded-[5px] bg-rose-950/75 border border-rose-500/50 text-[11px] font-mono text-rose-200 flex flex-wrap items-center justify-between gap-2">
          <span>{errorMsg}</span>
          {mode === 'guest' && status === 'error' && onRetryJoin && roomId && (
            <button
              type="button"
              onClick={() => {
                soundFx.playObelisk();
                onRetryJoin();
              }}
              className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 border border-sky-300/60 text-white text-[10px] font-bold uppercase tracking-wide cursor-pointer shrink-0"
            >
              Retry {roomId}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface CombatInviteBannerProps {
  invite: CombatInviteInfo;
  onAccept: () => void;
  onDecline: () => void;
}

export function CombatInviteBanner({
  invite,
  onAccept,
  onDecline,
}: CombatInviteBannerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        onAccept();
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        onDecline();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onAccept, onDecline]);

  return (
    <div
      role="alert"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-[90] w-[min(94vw,470px)] rpg-frame-bronze border-2 border-[#D4A24C] rounded-xl px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.88)] animate-overlay-pop"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-amber-950/75 border border-[#D4A24C]/80 flex items-center justify-center shrink-0">
          <Swords className="w-5 h-5 text-[#FDE68A]" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#FDE68A] font-bold">
              Co-Op Battle Invite
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#F8FAFC] leading-snug">
              <span className="text-sky-300 font-bold">{invite.fromName}</span> entered combat
              against{' '}
              <span className="text-amber-300 font-bold">
                {invite.entity.name} (Lv.{invite.entity.level})
              </span>
              !
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playEncounter();
                onAccept();
              }}
              className="flex-1 min-h-[36px] px-3 py-1.5 rounded-[5px] bg-emerald-700 hover:bg-emerald-600 border border-emerald-300/75 text-white text-xs font-extrabold uppercase tracking-wide cursor-pointer transition-colors"
            >
              Join Battle [J]
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playUiConfirm();
                onDecline();
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-[5px] rpg-btn-stone border border-white/20 text-[#CBD5E1] hover:text-white text-xs font-bold uppercase tracking-wide cursor-pointer transition-colors"
            >
              Decline [N]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
