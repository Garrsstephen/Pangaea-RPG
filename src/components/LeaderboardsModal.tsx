import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Globe,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Swords,
  Trophy,
  Upload,
  UserCheck,
  WifiOff,
  X,
} from '@/src/components/LucideIcons';
import {
  ARCHETYPE_TREES,
  getArchetypeTierSpriteKey,
} from '../data/classData';
import { getAscensionDef, getAscensionSpriteKey } from '../data/ascensionData';
import { IMMORTAL_ENCOUNTERS } from '../data/realmImmortalData';
import {
  getRealmTheme,
  REALM_THEME_ORDER,
  type ThroneRealmId,
} from '../data/realmThemes';
import {
  detectLeaderboardPlatform,
  fetchPlayerRealmScore,
  fetchRealmLeaderboard,
  flushPendingLeaderboardScores,
  getLocalRealmPersonalBest,
  getPendingLeaderboardForRealm,
  getPendingLeaderboardQueueCount,
  type LeaderboardEntry,
  type LeaderboardErrorKind,
} from '../leaderboardService';
import {
  CHARACTER_NAME_MAX_LENGTH,
  CHARACTER_NAME_MIN_LENGTH,
  validateCharacterName,
} from '../utils/nameFilter';
import { formatNumber } from '../utils/formatNumber';
import type { HeroBuildState } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import { ImmortalSpriteSvg } from './ImmortalSpriteSvg';

interface LeaderboardsModalProps {
  isOpen: boolean;
  initialRealmId?: ThroneRealmId;
  hero: HeroBuildState;
  currentUid: string | null;
  onClose: () => void;
  onEnterThroneRoom?: (realmId: ThroneRealmId) => void;
}

export function LeaderboardsModal({
  isOpen,
  initialRealmId = 'atlantis',
  hero,
  currentUid,
  onClose,
  onEnterThroneRoom,
}: LeaderboardsModalProps) {
  const [selectedRealmId, setSelectedRealmId] = useState<ThroneRealmId>(initialRealmId);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [playerRemoteEntry, setPlayerRemoteEntry] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<LeaderboardErrorKind | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    if (isOpen && initialRealmId) {
      setSelectedRealmId(initialRealmId);
    }
  }, [isOpen, initialRealmId]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setErrorKind(null);

    const loadBoard = async () => {
      if (currentUid && getPendingLeaderboardQueueCount() > 0) {
        await flushPendingLeaderboardScores(currentUid, hero.name).catch(() => 0);
      }
      const [boardRes, ownRes] = await Promise.all([
        fetchRealmLeaderboard(selectedRealmId, 50),
        fetchPlayerRealmScore(selectedRealmId, currentUid),
      ]);
      if (cancelled) return;
      setEntries(boardRes.entries);
      setPlayerRemoteEntry(ownRes);
      setErrorMsg(boardRes.error ?? null);
      setErrorKind(boardRes.errorKind ?? null);
      setLoading(false);
    };

    void loadBoard();

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedRealmId, currentUid, hero.name, refreshNonce]);

  const handleManualSyncPending = async () => {
    if (!currentUid || syncingQueue) return;
    setSyncingQueue(true);
    try {
      await flushPendingLeaderboardScores(currentUid, hero.name);
      setRefreshNonce((n) => n + 1);
    } finally {
      setSyncingQueue(false);
    }
  };

  const activeTheme = useMemo(() => getRealmTheme(selectedRealmId), [selectedRealmId]);
  const activeImmortal = IMMORTAL_ENCOUNTERS[activeTheme.immortalId];

  if (!isOpen) return null;

  const localPb = getLocalRealmPersonalBest(selectedRealmId);
  const ownIndexInTop = currentUid ? entries.findIndex((e) => e.uid === currentUid) : -1;
  const ownRankLabel = ownIndexInTop >= 0 ? `#${ownIndexInTop + 1}` : playerRemoteEntry ? 'Ranked' : localPb ? 'Local' : '—';
  const ownBestDamage = Math.max(playerRemoteEntry?.maxDamage ?? 0, localPb?.maxDamage ?? 0);
  const ownTurns =
    (playerRemoteEntry?.maxDamage ?? 0) >= (localPb?.maxDamage ?? 0)
      ? playerRemoteEntry?.turnsSurvived ?? localPb?.turnsSurvived ?? 0
      : localPb?.turnsSurvived ?? 0;
  const ownDisplayName = validateCharacterName(hero.name).valid
    ? validateCharacterName(hero.name).normalized
    : playerRemoteEntry?.characterName ?? localPb?.characterName ?? 'Unregistered Hero';
  const ownPlatform = playerRemoteEntry?.platform ?? localPb?.platform ?? detectLeaderboardPlatform();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Realm Damage-Push Leaderboards"
    >
      <div
        className="w-full max-w-5xl rounded-xl bg-[#0A0D16] border-2 shadow-2xl overflow-hidden max-h-[93dvh] flex flex-col"
        style={{
          borderColor: `${activeTheme.palette.borderHex}99`,
          boxShadow: `0 0 36px ${activeTheme.palette.crestGlow}`,
        }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 border-b border-white/12 flex items-center justify-between gap-3 shrink-0"
          style={{
            background: `linear-gradient(120deg, ${activeTheme.palette.midBgHex} 0%, #0C101B 60%, ${activeTheme.palette.deepBgHex} 100%)`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-lg bg-[#070A12] border flex items-center justify-center shrink-0 overflow-hidden"
              style={{ borderColor: `${activeTheme.palette.primaryHex}88` }}
            >
              <ImmortalSpriteSvg immortalId={activeImmortal.id} size={44} className="pixelated" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-amber-200 font-bold">Cross-Platform Leaderboards</span>
                <span className="text-slate-500">·</span>
                <span style={{ color: activeTheme.palette.primaryHex }}>{activeTheme.realmName}</span>
              </div>
              <h2 className="text-base sm:text-xl font-display font-bold text-[#F8FAFC] truncate">
                {activeImmortal.name} — Damage-Push Rankings
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              aria-label="Refresh Leaderboard"
              className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/12 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboards"
              className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/12 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 17-Realm Selector Strip */}
        <div className="px-3 py-2.5 border-b border-white/10 bg-[#0D111C] shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {REALM_THEME_ORDER.map((rId) => {
              const rTheme = getRealmTheme(rId);
              const rImm = IMMORTAL_ENCOUNTERS[rTheme.immortalId];
              const isSelected = rId === selectedRealmId;
              return (
                <button
                  key={rId}
                  type="button"
                  onClick={() => setSelectedRealmId(rId)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-left shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#171E30] text-white shadow-md'
                      : 'bg-[#0B0F19] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: rTheme.palette.primaryHex,
                          boxShadow: `0 0 12px ${rTheme.palette.crestGlow}`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: rTheme.palette.primaryHex }}
                    />
                    <span className="text-[11px] font-bold whitespace-nowrap">
                      {rTheme.realmName}
                    </span>
                  </div>
                  <p className="text-[9px] font-mono text-slate-400 whitespace-nowrap mt-0.5">
                    {rImm.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Leaderboard Table Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {errorMsg && (
            <div
              className={`rounded-lg border px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                errorKind === 'offline'
                  ? 'bg-slate-900/90 border-slate-500/50 text-slate-200'
                  : errorKind === 'permission' || errorKind === 'auth'
                    ? 'bg-rose-950/50 border-rose-500/45 text-rose-200'
                    : 'bg-amber-950/45 border-amber-500/40 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {errorKind === 'offline' ? (
                  <WifiOff className="w-4 h-4 shrink-0 text-slate-300" />
                ) : errorKind === 'permission' || errorKind === 'auth' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-300" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-300" />
                )}
                <span className="min-w-0 break-words">{errorMsg}</span>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setRefreshNonce((n) => n + 1)}
                className="min-h-[34px] px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {(() => {
            const pendingRealm = getPendingLeaderboardForRealm(selectedRealmId);
            const totalPending = getPendingLeaderboardQueueCount();
            if (!pendingRealm && totalPending === 0) return null;
            return (
              <div className="rounded-lg bg-sky-950/45 border border-sky-400/40 px-3 py-2 text-xs text-sky-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Upload className="w-4 h-4 shrink-0 text-sky-300" />
                  <span className="min-w-0 break-words">
                    {pendingRealm
                      ? `Queued score (${formatNumber(pendingRealm.maxDamage)} DMG) waiting to sync to Cloud Leaderboards.`
                      : `${totalPending} local Trial record${totalPending === 1 ? '' : 's'} queued for Cloud upload.`}
                    {!currentUid ? ' Sign in with Google in Options to upload.' : ''}
                  </span>
                </div>
                {currentUid && (
                  <button
                    type="button"
                    disabled={syncingQueue}
                    onClick={handleManualSyncPending}
                    className="min-h-[32px] px-2.5 py-1 rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/50 text-sky-100 font-semibold text-[11px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
                    <span>{syncingQueue ? 'Syncing…' : 'Sync Now'}</span>
                  </button>
                )}
              </div>
            );
          })()}

          {loading ? (
            <div className="py-16 text-center text-xs font-mono text-slate-400">
              Querying {activeTheme.realmName} Damage-Push records…
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-xl bg-[#111624] border border-white/10 p-8 text-center space-y-2">
              <Crown className="w-8 h-8 text-amber-300/80 mx-auto" />
              <p className="text-sm font-display font-bold text-slate-100">
                The Throne of {activeTheme.realmName} Awaits Its First Challenger
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Complete a Damage-Push Trial against {activeImmortal.name} while signed in to claim the #1 Cross-Platform ranking.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0D121F]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#121829] text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3 w-14">Rank</th>
                    <th className="py-2.5 px-3">Challenger</th>
                    <th className="py-2.5 px-3">Class &amp; Ascension</th>
                    <th className="py-2.5 px-2.5 text-center">Tier</th>
                    <th className="py-2.5 px-3 text-right">Max Damage</th>
                    <th className="py-2.5 px-2.5 text-center">Turns</th>
                    <th className="py-2.5 px-3 text-right">Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {entries.map((entry, idx) => {
                    const rank = idx + 1;
                    const isSelf = Boolean(currentUid && entry.uid === currentUid);
                    const arch = ARCHETYPE_TREES[entry.classId];
                    const ascDef = entry.ascensionId ? getAscensionDef(entry.ascensionId) : null;
                    const spriteKey = (
                      ascDef
                        ? getAscensionSpriteKey(ascDef.id)
                        : getArchetypeTierSpriteKey(entry.classId, entry.tier)
                    ) as SpriteKey;

                    const rankRowBg =
                      rank === 1
                        ? 'bg-amber-500/12'
                        : rank === 2
                          ? 'bg-slate-400/10'
                          : rank === 3
                            ? 'bg-orange-600/10'
                            : isSelf
                              ? 'bg-emerald-950/35'
                              : 'hover:bg-white/[0.03]';

                    const rankBadgeClass =
                      rank === 1
                        ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                        : rank === 2
                          ? 'bg-slate-300/20 border-slate-300 text-slate-100'
                          : rank === 3
                            ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                            : 'bg-white/5 border-white/15 text-slate-400';

                    return (
                      <tr key={`${entry.uid}-${idx}`} className={rankRowBg}>
                        <td className="py-2 px-3">
                          <span
                            className={`inline-flex items-center justify-center min-w-[34px] px-1.5 py-0.5 rounded border font-mono text-[11px] font-bold tabular-nums ${rankBadgeClass}`}
                          >
                            #{rank}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-slate-100 truncate">
                              {entry.characterName}
                            </span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-950/75 border border-emerald-400/55 text-[9px] font-mono text-emerald-200 uppercase">
                                You
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-[#070A12] border border-white/12 flex items-center justify-center shrink-0 overflow-hidden">
                              <PixelSprite sprite={spriteKey} size={28} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-200 truncate leading-tight">
                                {ascDef ? ascDef.name : arch?.title.replace(' Lineage', '') ?? entry.classId}
                              </p>
                              <p className="text-[10px] font-mono text-slate-400 truncate">
                                {ascDef ? 'Tier 10 Ascension' : arch?.title ?? 'Champion'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono font-bold text-sky-200 tabular-nums">
                          T{entry.tier}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-extrabold text-[#FDE68A] tabular-nums">
                          {formatNumber(entry.maxDamage)}
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono text-slate-300 tabular-nums">
                          {entry.turnsSurvived}T
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono uppercase font-bold ${
                              entry.platform === 'android'
                                ? 'bg-emerald-950/55 border-emerald-400/45 text-emerald-200'
                                : 'bg-sky-950/55 border-sky-400/45 text-sky-200'
                            }`}
                          >
                            {entry.platform === 'android' ? (
                              <Smartphone className="w-3 h-3" />
                            ) : (
                              <Globe className="w-3 h-3" />
                            )}
                            <span>{entry.platform}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pinned Player Rank & Personal Best Footer */}
        <div className="shrink-0 px-4 py-3 border-t border-white/15 bg-[#0D1322] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded bg-amber-950/60 border border-amber-400/55 font-mono font-bold text-amber-200 tabular-nums">
              Your Rank: {ownRankLabel}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">{ownDisplayName}</span>
              <span className="text-slate-500">·</span>
              <span className="font-mono text-[#FDE68A] font-bold tabular-nums">
                Best: {formatNumber(ownBestDamage)} DMG
              </span>
              {ownTurns > 0 && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono text-slate-300 tabular-nums">{ownTurns}T</span>
                </>
              )}
              <span className="text-slate-500">·</span>
              <span className="text-[10px] font-mono uppercase text-slate-400">{ownPlatform}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onEnterThroneRoom && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterThroneRoom(selectedRealmId);
                }}
                className="min-h-[44px] px-4 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-110 border border-amber-300/65 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>Enter {activeTheme.realmName} Throne</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// CHARACTER NAME PROMPT MODAL (Before Leaderboard Submission if Unset / Invalid)
// =============================================================================

export function CharacterNamePromptModal({
  isOpen,
  initialName,
  realmName,
  damageScore,
  onConfirmName,
  onCancel,
}: {
  isOpen: boolean;
  initialName: string;
  realmName: string;
  damageScore: number;
  onConfirmName: (validName: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialName);

  useEffect(() => {
    if (isOpen) {
      setDraft(initialName);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const check = validateCharacterName(draft);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 backdrop-blur-sm p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Set Public Character Name for Leaderboard"
    >
      <div className="w-full max-w-md rounded-xl bg-[#0D111C] border-2 border-[#D4A24C]/80 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 bg-[#141A29] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm font-display font-bold text-[#F6E2B3]">
              Claim Your Leaderboard Name
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel Leaderboard Name Prompt"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <p className="text-slate-300 leading-relaxed">
            You dealt <strong className="text-[#FDE68A] font-mono tabular-nums">{formatNumber(damageScore)}</strong> damage in{' '}
            <strong className="text-white">{realmName}</strong>! Set a public Character Name to post your record on the Cross-Platform Leaderboard. Your Google account name and email are never shown.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="lb-char-name-input" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Public Character Name ({CHARACTER_NAME_MIN_LENGTH}–{CHARACTER_NAME_MAX_LENGTH} chars)
            </label>
            <input
              id="lb-char-name-input"
              type="text"
              value={draft}
              maxLength={CHARACTER_NAME_MAX_LENGTH}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Aurelius_T10"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#070A12] border border-white/20 focus:border-amber-400 focus:outline-none text-sm text-white font-semibold"
              autoFocus
            />
            {check.valid ? (
              <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Name approved: {check.normalized}</span>
              </p>
            ) : (
              <p className="text-[11px] text-rose-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{check.error}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-3.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
            >
              Skip Submission
            </button>
            <button
              type="button"
              disabled={!check.valid}
              onClick={() => {
                if (check.valid) onConfirmName(check.normalized);
              }}
              className={`min-h-[44px] px-4 rounded-lg font-bold text-xs cursor-pointer ${
                check.valid
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-110 text-white'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              Save &amp; Submit Score
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
