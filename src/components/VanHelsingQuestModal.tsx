import { useEffect } from 'react';
import { BookOpen, Coins, Flame, Package, Pin, PinOff, Sparkles, X } from 'lucide-react';
import {
  REGION_LORE_FLAVOR,
  VAN_HELSING_BLOOD_MAGE_QUEST,
  VAN_HELSING_POS_LABEL,
  VAN_HELSING_QUEST_REQUIREMENT,
  getVanHelsingIndicatorState,
} from '../data/questData';
import { HeroBuildState } from '../types/game';
import { formatNumber } from '../utils/formatNumber';
import { PixelSprite } from './PixelSprite';
import {
  PixelBossSkullIcon,
  PixelCheckSealIcon,
  PixelCrosshairTargetIcon,
  PixelDropletTearIcon,
  PixelLockPadlockIcon,
  PixelSwordSlashIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

export const VAN_HELSING_REWARD_XP = 2500;
export const VAN_HELSING_REWARD_GOLD = 1500;
export const VAN_HELSING_REWARD_SOULS = 750;
export const VAN_HELSING_REWARD_BOSS_RUNES = 1;

interface VanHelsingQuestModalProps {
  isOpen: boolean;
  hero: HeroBuildState;
  isTracked?: boolean;
  onToggleTrackQuest?: (questId: string) => void;
  onClose: () => void;
  onAcceptQuest: () => void;
  onCompleteQuest: (switchToRevenant: boolean) => void;
  onSwitchToRevenant: () => void;
}

const VAMPIRE_TARGETS = [
  'Vampire Stalker',
  'Vampire Noble',
  'Strigoi Knight',
  'Nosferatu',
  'Vampire Voivode',
  'Taiga Nosferatu',
  'Voivode Dracul (Boss)',
];

export function VanHelsingQuestModal({
  isOpen,
  hero,
  isTracked = false,
  onToggleTrackQuest,
  onClose,
  onAcceptQuest,
  onCompleteQuest,
  onSwitchToRevenant,
}: VanHelsingQuestModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const questState = hero.vanHelsingQuest ?? {
    accepted: false,
    vampiresSlain: 0,
    completed: false,
  };
  const indicatorState = getVanHelsingIndicatorState(hero);
  const alreadyUnlocked =
    questState.completed || Boolean(hero.unlockedSubClasses?.includes('blood_mage_7'));
  const meetsTierReq = hero.tier >= 7;
  const kills = Math.min(VAN_HELSING_QUEST_REQUIREMENT, questState.vampiresSlain);
  const progressPct = Math.round((kills / VAN_HELSING_QUEST_REQUIREMENT) * 100);
  const readyToClaim =
    !alreadyUnlocked &&
    meetsTierReq &&
    questState.accepted &&
    questState.vampiresSlain >= VAN_HELSING_QUEST_REQUIREMENT;

  const statusMeta =
    indicatorState === 'ready_to_turn_in'
      ? {
          glyph: '?',
          label: 'Ready to Turn In',
          glyphClass:
            'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.45)]',
          textClass: 'text-emerald-300',
        }
      : indicatorState === 'in_progress'
        ? {
            glyph: '?',
            label: `In Progress · ${kills}/${VAN_HELSING_QUEST_REQUIREMENT}`,
            glyphClass: 'bg-slate-700/60 border-slate-300/60 text-slate-200',
            textClass: 'text-slate-200',
          }
        : indicatorState === 'completed'
          ? {
              glyph: '✓',
              label: 'Covenant Fulfilled',
              glyphClass: 'bg-emerald-950/80 border-emerald-400/60 text-emerald-300',
              textClass: 'text-emerald-300',
            }
          : indicatorState === 'available'
            ? {
                glyph: '!',
                label: 'New Quest Available',
                glyphClass:
                  'bg-amber-500/20 border-amber-300 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]',
                textClass: 'text-amber-300',
              }
            : {
                glyph: '!',
                label: `Requires Tier 7 (You are T${hero.tier})`,
                glyphClass: 'bg-[#1D1619] border-white/25 text-[#94A3B8]',
                textClass: 'text-amber-300',
              };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fadeIn select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Abraham Van Helsing — The Crimson Covenant"
        className="rpg-frame-bronze border-red-500/55 rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh] my-auto shadow-[0_0_40px_rgba(220,38,38,0.22)]"
      >
        {/* Header with Portrait & Live Quest Marker */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#1B1114] border-b border-red-500/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#110B0D] border-2 border-red-500/70 flex items-center justify-center shadow">
                <PixelSprite sprite="npc_van_helsing" size={46} showAura={!alreadyUnlocked} />
              </div>
              <span
                aria-hidden="true"
                className={`absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full border-2 font-mono text-xs font-black flex items-center justify-center ${statusMeta.glyphClass}`}
              >
                {statusMeta.glyph}
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-mono leading-snug break-words">
                <span className="text-red-300 font-bold uppercase tracking-wider">
                  Carpathia {VAN_HELSING_POS_LABEL}
                </span>
                <span className="text-[#64748B] mx-1.5">·</span>
                <span className={`font-bold uppercase tracking-wider ${statusMeta.textClass}`}>
                  {statusMeta.label}
                </span>
              </p>
              <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words mt-0.5">
                Abraham Van Helsing
              </h3>
              <p className="text-[11px] text-[#C8B9B9] leading-snug break-words">
                The Crimson Covenant · Tier 7 Blood Mage Lineage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleTrackQuest && !alreadyUnlocked && meetsTierReq && (
              <button
                type="button"
                onClick={() => onToggleTrackQuest(VAN_HELSING_BLOOD_MAGE_QUEST.id)}
                aria-pressed={isTracked}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isTracked
                    ? 'bg-amber-500/20 border-amber-300/80 text-amber-200'
                    : 'rpg-btn-stone border-white/15 text-[#CBD5E1] hover:text-white'
                }`}
              >
                {isTracked ? (
                  <PinOff className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Pin className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden sm:inline">{isTracked ? 'Tracking' : 'Track Quest'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Van Helsing Quest Dialog"
              className="w-9 h-9 rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#120D10] text-sm text-[#E5E0DF]">
          {/* Region Lore Flavor & NPC Dialogue */}
          <div className="bg-red-950/25 border border-red-500/35 rounded-xl p-4 space-y-3">
            <div className="space-y-1 pb-2.5 border-b border-red-400/15">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] inline-flex items-center gap-1.5 font-bold">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Chronicle of Eastern Europe &amp; Russia</span>
              </p>
              <p className="text-xs text-[#CEC2C2] leading-relaxed">
                {REGION_LORE_FLAVOR.eastern_europe}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-red-300 font-bold text-xs sm:text-sm">
                <PixelCrosshairTargetIcon className="w-4 h-4 shrink-0" />
                <span>&ldquo;Blood is both curse and fortress, hunter.&rdquo;</span>
              </div>
              <p className="text-xs sm:text-sm italic text-[#EAE1E1] leading-relaxed">
                &ldquo;Dracul&apos;s coven has entrenched itself across the Carpathian passes and Russian taiga. Mortal mana burns out against immortals—the forbidden{' '}
                <strong className="text-red-300 not-italic">Blood Mage</strong> discipline channels{' '}
                <strong className="not-italic">Max HP</strong> as spell fuel while hardening sacrificed vitality into unbreakable crimson power. Purge ten of the coven, and I will entrust their blood-codex to you.&rdquo;
              </p>
            </div>
          </div>

          {/* Explicit Reward Preview Grid BEFORE Accepting */}
          <div className="rounded-xl bg-[#0B0D14] border border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#D4A24C]">
                Contract Rewards Preview
              </span>
              <span className="text-[10px] font-mono text-[#94A3B8]">
                Granted on Turn-In
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg bg-[#15121B] border border-sky-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">XP</p>
                  <p className="text-xs font-mono font-bold text-sky-200 tabular-nums truncate">
                    +{formatNumber(VAN_HELSING_REWARD_XP)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#15121B] border border-amber-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Gold</p>
                  <p className="text-xs font-mono font-bold text-amber-200 tabular-nums truncate">
                    +{formatNumber(VAN_HELSING_REWARD_GOLD)}g
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#15121B] border border-teal-400/25 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-teal-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Souls</p>
                  <p className="text-xs font-mono font-bold text-teal-200 tabular-nums truncate">
                    +{formatNumber(VAN_HELSING_REWARD_SOULS)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#15121B] border border-red-400/35 px-2.5 py-2 flex items-center gap-2 min-w-0">
                <Package className="w-4 h-4 text-red-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[9.5px] font-mono uppercase text-[#94A3B8]">Unlock &amp; Item</p>
                  <p className="text-[11px] font-semibold text-red-200 leading-tight break-words">
                    Blood Mage T7–T10 · {VAN_HELSING_REWARD_BOSS_RUNES}× Boss Rune
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Class Preview Strip */}
          <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3 items-center">
            <div className="flex items-center gap-2.5">
              <div className="w-14 h-14 rounded-xl bg-[#180E12] border border-red-500/50 flex items-center justify-center shrink-0">
                <PixelSprite sprite="blood_mage_t7_sanguimancer" size={46} showAura={true} />
              </div>
              <div className="w-14 h-14 rounded-xl bg-[#180E12] border border-amber-500/50 flex items-center justify-center shrink-0">
                <PixelSprite
                  sprite="blood_mage_t10_nosferatu_archon"
                  size={46}
                  showAura={true}
                  showSparkles={true}
                />
              </div>
            </div>
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-bold text-[#F6E2B3] flex items-center gap-1.5">
                <PixelDropletTearIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Blood Mage · Exclusive Tier 7–10 Lineage</span>
              </p>
              <p className="text-[11px] text-[#B5AAA4] leading-snug">
                Casts using <span className="text-red-300 font-semibold">% Max HP</span> instead of Mana. Stacking{' '}
                <span className="text-emerald-300 font-semibold">DEF, RES &amp; Max HP</span> anchors its damage mitigation, multiplying spell damage and Lifesteal across Tiers 7–10.
              </p>
            </div>
          </div>

          {/* Tier Gate & Objective Progress Bar */}
          <div className="bg-[#161217] border border-white/12 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#D4A24C] font-bold">
                Hunt Objective &amp; Progress
              </span>
              <span
                className={`text-[11px] font-mono font-bold ${
                  meetsTierReq ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {meetsTierReq
                  ? `Tier ${hero.tier} Verified (Req T7+)`
                  : `Requires Tier 7 (Currently Tier ${hero.tier})`}
              </span>
            </div>

            {alreadyUnlocked ? (
              <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/45 p-3 flex items-center gap-2.5 text-xs text-emerald-200">
                <PixelCheckSealIcon className="w-4 h-4 shrink-0" />
                <span>
                  The Crimson Covenant is fulfilled! Blood Mage (Tier 7–10) is permanently unlocked for this hero.
                </span>
              </div>
            ) : !meetsTierReq ? (
              <div className="rounded-lg bg-amber-950/30 border border-amber-500/35 p-3 flex items-center gap-2.5 text-xs text-amber-200">
                <PixelLockPadlockIcon className="w-4 h-4 shrink-0" />
                <span>
                  Reach Hero Tier 7 (Level 150+) before Van Helsing will sanction the Carpathian Vampire Hunt.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#E5E0DF]">Vampires Slain in Eastern Europe &amp; Russia</span>
                  <span className={readyToClaim ? 'text-emerald-300 font-bold' : 'text-red-300 font-bold'}>
                    {kills} / {VAN_HELSING_QUEST_REQUIREMENT}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      readyToClaim
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                        : 'bg-gradient-to-r from-red-700 via-red-500 to-amber-400'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-[11px] font-mono text-[#A89F9F] leading-relaxed">
                  <span className="text-[#D4A24C] font-bold">Valid Targets:</span>{' '}
                  {VAMPIRE_TARGETS.join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-4 bg-[#1B1114] border-t border-red-500/20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {onToggleTrackQuest && !alreadyUnlocked && meetsTierReq ? (
            <button
              type="button"
              onClick={() => onToggleTrackQuest(VAN_HELSING_BLOOD_MAGE_QUEST.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isTracked
                  ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                  : 'rpg-btn-stone border-white/15 text-[#CBD5E1] hover:text-white'
              }`}
            >
              {isTracked ? (
                <PinOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Pin className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isTracked ? 'Pinned on HUD' : 'Track Quest on HUD'}</span>
            </button>
          ) : (
            <span className="text-[11px] font-mono text-[#A69C96]">
              Tier 7 Lineage Contract
            </span>
          )}

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {alreadyUnlocked ? (
              hero.archetype !== 'blood_mage' ? (
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToRevenant();
                    onClose();
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300/70 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Switch to Blood Mage</span>
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-400/50 text-xs font-mono text-red-200">
                  Blood Mage Active
                </span>
              )
            ) : readyToClaim ? (
              <>
                <button
                  type="button"
                  onClick={() => onCompleteQuest(false)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl rpg-btn-stone text-xs font-semibold text-[#F6E2B3] cursor-pointer"
                >
                  Claim Rewards Only
                </button>
                <button
                  type="button"
                  onClick={() => onCompleteQuest(true)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-200/80 text-[#05130E] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(52,211,153,0.35)]"
                >
                  <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Claim &amp; Become Blood Mage</span>
                </button>
              </>
            ) : !questState.accepted && meetsTierReq ? (
              <button
                type="button"
                onClick={onAcceptQuest}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300/70 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <PixelBossSkullIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Accept Crimson Hunt (0/10)</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl rpg-btn-stone font-semibold text-xs text-[#E2E8F0] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
