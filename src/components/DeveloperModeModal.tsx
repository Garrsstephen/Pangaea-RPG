import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Heart,
  KeyRound,
  LogOut,
  Map as MapIcon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Swords,
  Unlock,
  Wrench,
  X,
} from '@/src/components/LucideIcons';
import { CLASS_ASCENSIONS, getAscensionDef, getEffectiveAscensionId } from '../data/ascensionData';
import { ARCHETYPE_TREES, ArchetypeId } from '../data/classData';
import { SAFE_TOWNS } from '../data/explorationGauntletData';
import { BIOMES, BiomeId, getTierLevelBounds } from '../data/worldData';
import type { ClassAscensionId, HeroBuildState } from '../types/game';
import {
  DevCredentialMode,
  DevSessionState,
  claimDevCredentials,
  fetchDevStatus,
  loginDevMode,
  logoutDevMode,
} from '../utils/developerMode';
import { PangaeaLogo } from './PangaeaLogo';

export type DevWarpTarget =
  | { kind: 'biome'; biomeId: BiomeId }
  | { kind: 'town'; townId: string }
  | { kind: 'greece' }
  | { kind: 'tartarus' }
  | { kind: 'pale_bastion' }
  | { kind: 'astral_spire' };

interface DeveloperModeModalProps {
  isOpen: boolean;
  isInGame: boolean;
  hero?: HeroBuildState;
  devSession: DevSessionState | null;
  onClose: () => void;
  onAuthenticated: (session: DevSessionState) => void;
  onSignedOut: () => void;
  onUnlockEverything: () => void;
  onEquipBestGear: () => void;
  onHealFull: () => void;
  onRevealAllMaps: () => void;
  onRespawnEntities: () => void;
  onSetClass: (archetype: ArchetypeId) => void;
  onSetAscension: (ascId: ClassAscensionId | null) => void;
  onSetTierAndLevel: (tier: number, level: number) => void;
  onWarp: (target: DevWarpTarget) => void;
  onOpenGauntlet?: () => void;
  onUnsealAllOuterRealms?: () => void;
}

const ARCHETYPE_ORDER: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'exorcist',
  'blood_mage',
  'skald',
];

const BIOME_WARP_OPTIONS: { id: BiomeId; label: string }[] = [
  { id: 'uk', label: 'Albion (T1)' },
  { id: 'scandinavia', label: 'Scandinavia (T2)' },
  { id: 'europe', label: 'Cont. Europe (T3)' },
  { id: 'north_america', label: 'North America (T4)' },
  { id: 'south_america', label: 'South America (T5)' },
  { id: 'mediterranean', label: 'Med. & Nile (T6)' },
  { id: 'africa', label: 'Africa (T7)' },
  { id: 'eastern_europe', label: 'Eastern Europe (T8)' },
  { id: 'asia', label: 'India & Asia (T8)' },
  { id: 'japan', label: 'Japan (T9)' },
  { id: 'australia', label: 'Australia (T9–10)' },
  { id: 'southern_europe', label: 'Rome / Italy (T10)' },
];

export function DeveloperModeModal({
  isOpen,
  isInGame,
  hero,
  devSession,
  onClose,
  onAuthenticated,
  onSignedOut,
  onUnlockEverything,
  onEquipBestGear,
  onHealFull,
  onRevealAllMaps,
  onRespawnEntities,
  onSetClass,
  onSetAscension,
  onSetTierAndLevel,
  onWarp,
  onOpenGauntlet,
  onUnsealAllOuterRealms,
}: DeveloperModeModalProps) {
  const [credMode, setCredMode] = useState<DevCredentialMode | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [selectedBiome, setSelectedBiome] = useState<BiomeId>('europe');
  const [selectedTownId, setSelectedTownId] = useState<string>(SAFE_TOWNS[0]?.id ?? 'town_londinium');

  useEffect(() => {
    if (!isOpen) {
      setPasswordInput('');
      setAuthError(null);
      setFeedbackBanner(null);
      return;
    }
    let cancelled = false;
    setStatusLoading(true);
    fetchDevStatus(devSession?.token)
      .then((status) => {
        if (cancelled) return;
        setCredMode(status.mode);
      })
      .catch(() => {
        if (cancelled) return;
        setAuthError('Unable to reach server authentication endpoint.');
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, devSession?.token]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userTrim = usernameInput.trim();
    if (!userTrim || !passwordInput) {
      setAuthError('Enter both username and password.');
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    try {
      const result =
        credMode === 'unclaimed'
          ? await claimDevCredentials(userTrim, passwordInput)
          : await loginDevMode(userTrim, passwordInput);
      if (!result.ok || !result.token || !result.username || !result.expiresAt) {
        setAuthError(result.error || 'Authentication failed.');
        if (credMode === 'unclaimed' && result.error?.toLowerCase().includes('already')) {
          setCredMode('claimed');
        }
        return;
      }
      setPasswordInput('');
      onAuthenticated({
        token: result.token,
        username: result.username,
        mode: result.mode ?? 'claimed',
        expiresAt: result.expiresAt,
      });
      showToast(
        isInGame
          ? 'Developer Mode authenticated and full game unlocks applied.'
          : 'Developer Mode authenticated. All classes and playtest tools unlocked.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logoutDevMode(devSession?.token);
    onSignedOut();
    setUsernameInput('');
    setPasswordInput('');
    setAuthError(null);
    showToast('Developer Mode signed out.');
  };

  const currentAscId = hero ? getEffectiveAscensionId(hero) : null;
  const currentAscDef = currentAscId ? getAscensionDef(currentAscId) : undefined;
  const archetypeAscensions = hero
    ? CLASS_ASCENSIONS.filter((a) => a.archetype === hero.archetype)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05070D]/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Developer Mode"
    >
      <div className="w-full sm:max-w-[660px] max-h-[92vh] sm:max-h-[88vh] rpg-frame-bronze rounded-t-2xl sm:rounded-xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-[#121722] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <PangaeaLogo size="badge" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#D4A24C] shrink-0" />
                <span>Developer Mode</span>
                {devSession && (
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                    Active · {devSession.username}
                  </span>
                )}
              </h2>
              <p className="text-[11px] font-mono text-[#9AA4B2]">
                {devSession
                  ? 'Full Playtest Unlocks & Live Sandbox Controls'
                  : 'Protected Playtest Access'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Developer Mode"
            className="min-h-[44px] min-w-[44px] rounded-lg rpg-btn-stone text-[#C8D0DC] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {feedbackBanner && (
            <div className="rounded-lg bg-emerald-950/60 border border-emerald-400/40 px-3 py-2 text-xs font-mono text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{feedbackBanner}</span>
            </div>
          )}

          {!devSession ? (
            <section className="rpg-panel-recessed rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#1A202D] border border-[#D4A24C]/40 flex items-center justify-center shrink-0 text-[#D4A24C]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#F6E2B3]">
                    {credMode === 'unclaimed'
                      ? 'Initialize Developer Credentials'
                      : 'Sign In to Developer Mode'}
                  </h3>
                  <p className="text-xs text-[#9AA4B2] leading-relaxed">
                    {credMode === 'unclaimed'
                      ? 'Enter the developer username and password you want to bind to this workspace. Credentials are salted and hashed on the server and lock after setup.'
                      : 'Enter your developer credentials to unlock all classes, Mythic/Ultra-Mythic gear, maps, and playtest tools.'}
                  </p>
                </div>
              </div>

              {statusLoading ? (
                <p className="text-xs font-mono text-[#9AA4B2] py-2">
                  Checking server authentication status...
                </p>
              ) : (
                <form onSubmit={handleAuthSubmit} className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="dev-username"
                      className="text-xs font-mono font-semibold text-[#CBD5E1] block"
                    >
                      Developer Username
                    </label>
                    <input
                      id="dev-username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="Enter username..."
                      className="w-full min-h-[44px] bg-[#0D121B] border-2 border-[#2A3244] focus:border-[#D4A24C] rounded-lg px-3 py-2 text-sm text-[#F3F4F6] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="dev-password"
                      className="text-xs font-mono font-semibold text-[#CBD5E1] block"
                    >
                      Password
                    </label>
                    <input
                      id="dev-password"
                      type="password"
                      autoComplete={
                        credMode === 'unclaimed' ? 'new-password' : 'current-password'
                      }
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter password..."
                      className="w-full min-h-[44px] bg-[#0D121B] border-2 border-[#2A3244] focus:border-[#D4A24C] rounded-lg px-3 py-2 text-sm text-[#F3F4F6] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p className="text-xs font-mono text-red-300 bg-red-950/60 border border-red-500/40 rounded-lg px-3 py-2">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] px-4 rounded-lg rpg-btn-bronze text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'Verifying...'
                        : credMode === 'unclaimed'
                          ? 'Register & Enable Developer Mode'
                          : 'Unlock Developer Mode'}
                    </span>
                  </button>
                </form>
              )}
            </section>
          ) : (
            <div className="space-y-3.5">
              {/* Session Summary + Primary Unlock Action */}
              <section className="rpg-panel-recessed rounded-xl p-4 space-y-3 border border-[#D4A24C]/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-1.5">
                      <Unlock className="w-3.5 h-3.5 text-[#D4A24C]" />
                      Master Playtest Unlocks
                    </h3>
                    <p className="text-[11px] text-[#9AA4B2] mt-0.5">
                      {isInGame
                        ? 'Unlocks Lv.250, Tier 10 world scaling, all Specialisations, Mythic & Ultra-Mythic gear, pets, skills, echoes, skins, quests, Pale Bastion Lv.5, Hades, and full Earth & Greece maps.'
                        : 'All 8 Lineages, 16 Ascensions, and full progression tools are enabled for New Game. Load or start a save slot to use live world & hero playtest controls.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="min-h-[36px] px-3 rounded-lg bg-[#1A202D] hover:bg-red-950/60 border border-white/15 hover:border-red-500/45 text-xs font-semibold text-[#CBD5E1] hover:text-red-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>

                {isInGame && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockEverything();
                        showToast('Unlocked all gear, classes, skills, pets, maps, and endgame hubs.');
                      }}
                      className="min-h-[44px] px-3.5 rounded-lg rpg-btn-bronze text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Unlock Everything Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onEquipBestGear();
                        showToast('Equipped optimal Ultra-Mythic / Mythic loadout for current class.');
                      }}
                      className="min-h-[44px] px-3.5 rounded-lg rpg-btn-stone text-xs font-bold text-[#FDE68A] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Swords className="w-4 h-4 shrink-0 text-[#F59E0B]" />
                      <span>Equip Best Mythic Gear</span>
                    </button>
                  </div>
                )}
              </section>

              {isInGame && hero && (
                <>
                  {/* Quick Class, Ascension, Tier & Level Switcher */}
                  <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider">
                        Class, Ascension &amp; Tier
                      </h3>
                      <span className="text-[11px] font-mono text-[#38BDF8]">
                        {ARCHETYPE_TREES[hero.archetype].title.replace(' Lineage', '')} · T{hero.tier} Lv.{hero.level}
                        {currentAscDef ? ` · ${currentAscDef.name}` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {ARCHETYPE_ORDER.map((arch) => {
                        const active = hero.archetype === arch;
                        const label = ARCHETYPE_TREES[arch].title.replace(' Lineage', '');
                        return (
                          <button
                            key={arch}
                            type="button"
                            onClick={() => {
                              onSetClass(arch);
                              showToast(`Switched class to ${label}.`);
                            }}
                            className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#2B2012] border-[#D4A24C] text-[#FDE68A]'
                                : 'bg-[#141A26] border-white/10 text-[#CBD5E1] hover:border-white/30'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Ascension Variant Switcher */}
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <p className="text-[11px] font-mono text-[#9AA4B2]">
                        Lineage Ascension Branch
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSetAscension(null);
                            showToast('Cleared active Ascension branch.');
                          }}
                          className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            !currentAscId
                              ? 'bg-[#2B2012] border-[#D4A24C] text-[#FDE68A]'
                              : 'bg-[#141A26] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          Base Form
                        </button>
                        {archetypeAscensions.map((asc) => (
                          <button
                            key={asc.id}
                            type="button"
                            onClick={() => {
                              onSetAscension(asc.id);
                              showToast(`Ascended to ${asc.name}.`);
                            }}
                            className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-semibold cursor-pointer truncate ${
                              currentAscId === asc.id
                                ? 'bg-[#261838] border-[#C084FC] text-[#E9D5FF]'
                                : 'bg-[#141A26] border-white/10 text-[#CBD5E1] hover:border-white/30'
                            }`}
                            title={asc.name}
                          >
                            {asc.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Tier Quick Buttons */}
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <p className="text-[11px] font-mono text-[#9AA4B2]">Set Tier &amp; Level</p>
                      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => {
                          const bounds = getTierLevelBounds(t);
                          const targetLevel = t === 10 ? 250 : bounds.maxLevel;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                onSetTierAndLevel(t, targetLevel);
                                showToast(`Set hero to Tier ${t} (Lv.${targetLevel}).`);
                              }}
                              className={`min-h-[34px] rounded-md border text-[11px] font-mono font-bold cursor-pointer ${
                                hero.tier === t
                                  ? 'bg-[#D4A24C]/25 border-[#D4A24C] text-[#FDE68A]'
                                  : 'bg-[#141A26] border-white/10 text-[#CBD5E1] hover:border-white/30'
                              }`}
                            >
                              T{t}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* World & Sandbox Controls */}
                  <section className="rpg-panel-recessed rounded-xl p-4 space-y-3">
                    <h3 className="text-xs font-mono font-bold text-[#F6E2B3] uppercase tracking-wider flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
                      World &amp; Playtest Tools
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onHealFull();
                          showToast('Restored full HP, Resource & cleansed afflictions.');
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-[#13251D] hover:bg-[#193327] border border-emerald-500/40 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>Full Heal</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onRevealAllMaps();
                          showToast('Revealed full Earth & Atlantis fog-of-war.');
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-[#142033] hover:bg-[#1B2C45] border border-sky-500/40 text-xs font-semibold text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MapIcon className="w-3.5 h-3.5" />
                        <span>Reveal All Maps</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onRespawnEntities();
                          showToast('Respawned roaming enemies and bosses across the map.');
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-[#23192C] hover:bg-[#2F213B] border border-purple-500/40 text-xs font-semibold text-purple-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Respawn Foes</span>
                      </button>
                    </div>

                    {/* Biome & Safe Town Warps */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Warp to Region"
                            value={selectedBiome}
                            onChange={(e) => setSelectedBiome(e.target.value as BiomeId)}
                            className="flex-1 min-w-0 min-h-[38px] bg-[#0D121B] border border-[#2A3244] rounded-lg px-2.5 text-xs text-[#E6E8EE]"
                          >
                            {BIOME_WARP_OPTIONS.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              onWarp({ kind: 'biome', biomeId: selectedBiome });
                              showToast(`Warped to ${BIOMES[selectedBiome].name}.`);
                            }}
                            className="min-h-[38px] px-3 rounded-lg rpg-btn-stone text-xs font-bold text-[#FDE68A] cursor-pointer shrink-0"
                          >
                            Warp
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Warp to Town"
                            value={selectedTownId}
                            onChange={(e) => setSelectedTownId(e.target.value)}
                            className="flex-1 min-w-0 min-h-[38px] bg-[#0D121B] border border-[#2A3244] rounded-lg px-2.5 text-xs text-[#E6E8EE]"
                          >
                            {SAFE_TOWNS.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              onWarp({ kind: 'town', townId: selectedTownId });
                              showToast('Warped to town.');
                            }}
                            className="min-h-[38px] px-3 rounded-lg rpg-btn-stone text-xs font-bold text-[#7DD3FC] cursor-pointer shrink-0"
                          >
                            Town
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onWarp({ kind: 'greece' });
                            showToast('Warped to Atlantis.');
                          }}
                          className="min-h-[36px] px-2 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/15 text-[11px] font-semibold text-[#E6E8EE] cursor-pointer"
                        >
                          Atlantis
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onWarp({ kind: 'pale_bastion' });
                            showToast('Warped to Pale Bastion.');
                          }}
                          className="min-h-[36px] px-2 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/15 text-[11px] font-semibold text-[#E6E8EE] cursor-pointer"
                        >
                          Pale Bastion
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onWarp({ kind: 'astral_spire' });
                            showToast('Warped to Astral Archive.');
                          }}
                          className="min-h-[36px] px-2 rounded-lg bg-[#1E1433] hover:bg-[#2A1D47] border border-purple-400/40 text-[11px] font-semibold text-[#E9D5FF] cursor-pointer"
                        >
                          Astral Archive
                        </button>
                        {onUnsealAllOuterRealms && (
                          <button
                            type="button"
                            onClick={() => {
                              onUnsealAllOuterRealms();
                              showToast('Attuned all 16 Outer Realms & broke outer Immortal Seals.');
                            }}
                            className="col-span-2 sm:col-span-3 min-h-[36px] px-2 rounded-lg bg-[#122624] hover:bg-[#183330] border border-teal-400/40 text-[11px] font-semibold text-teal-200 cursor-pointer"
                          >
                            Attune All 16 Outer Realms &amp; Unseal Bastion
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onWarp({ kind: 'tartarus' });
                            showToast('Warped to Gates of Tartarus.');
                          }}
                          className="min-h-[36px] px-2 rounded-lg bg-[#141A26] hover:bg-[#1E2738] border border-white/15 text-[11px] font-semibold text-[#E6E8EE] cursor-pointer"
                        >
                          Gates of Tartarus
                        </button>
                        {onOpenGauntlet && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenGauntlet();
                            }}
                            className="min-h-[36px] px-2 rounded-lg bg-[#231733] hover:bg-[#312047] border border-purple-400/40 text-[11px] font-semibold text-purple-200 cursor-pointer"
                          >
                            Shattered Gauntlet
                          </button>
                        )}
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
