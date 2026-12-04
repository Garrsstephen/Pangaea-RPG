import { X } from 'lucide-react';
import { VAN_HELSING_POS_LABEL, VAN_HELSING_QUEST_REQUIREMENT } from '../data/questData';
import { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import {
  PixelBossSkullIcon,
  PixelCheckSealIcon,
  PixelCrosshairTargetIcon,
  PixelDropletTearIcon,
  PixelLockPadlockIcon,
  PixelShieldGuardIcon,
  PixelSwordSlashIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface VanHelsingQuestModalProps {
  isOpen: boolean;
  hero: HeroBuildState;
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
  onClose,
  onAcceptQuest,
  onCompleteQuest,
  onSwitchToRevenant,
}: VanHelsingQuestModalProps) {
  if (!isOpen) return null;

  const questState = hero.vanHelsingQuest ?? {
    accepted: false,
    vampiresSlain: 0,
    completed: false,
  };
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

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fadeIn select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze border-red-500/55 rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh] my-auto shadow-[0_0_40px_rgba(220,38,38,0.22)]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#1B1114] border-b border-red-500/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#110B0D] border-2 border-red-500/60 flex items-center justify-center shrink-0 shadow">
              <PixelSprite sprite="npc_van_helsing" size={40} showAura={true} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono text-red-300 uppercase tracking-wider leading-snug break-words">
                Eastern Europe &amp; Russia · Carpathia {VAN_HELSING_POS_LABEL}
              </p>
              <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words">
                Abraham Van Helsing · The Crimson Covenant
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Van Helsing Quest Dialog"
            className="w-10 h-10 rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 bg-[#120D10] text-sm text-[#E5E0DF]">
          {/* Lore & Dialog */}
          <div className="bg-red-950/30 border border-red-500/35 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-red-300 font-bold text-sm">
              <PixelCrosshairTargetIcon className="w-4 h-4 shrink-0" />
              <span>&ldquo;Blood is both curse and fortress, hunter.&rdquo;</span>
            </div>
            <p className="text-xs sm:text-sm text-[#D6CECE] leading-relaxed">
              &ldquo;Dracul&apos;s coven has entrenched itself across the Carpathian passes and Russian taiga. Mortal mana burns out against immortals—the forbidden{' '}
              <strong className="text-red-300">Blood Mage</strong> discipline channels{' '}
              <strong>Max HP</strong> as spell fuel while hardening sacrificed vitality into towering{' '}
              <strong className="text-sky-300">Ward barriers</strong>. Purge ten of the coven, and I will entrust their blood-codex to you.&rdquo;
            </p>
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
                <span className="text-emerald-300 font-semibold">DEF, RES &amp; Max HP</span> anchors its damage mitigation (instead of Ward), multiplying spell damage and Lifesteal across Tiers 7–10.
              </p>
            </div>
          </div>

          {/* Tier Gate & Quest Progress */}
          <div className="bg-[#161217] border border-white/12 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#D4A24C] font-bold">
                Quest Requirements &amp; Hunt Tally
              </span>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  meetsTierReq
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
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
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#E5E0DF]">Vampires Slain in Eastern Europe &amp; Russia</span>
                  <span className="text-red-300 font-bold">
                    {kills} / {VAN_HELSING_QUEST_REQUIREMENT}
                  </span>
                </div>
                <div className="h-3 rounded-[3px] rpg-gauge-track overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-400 transition-all duration-300 relative"
                    style={{ width: `${progressPct}%` }}
                  >
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1.5px] bg-white/30 pointer-events-none" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {VAMPIRE_TARGETS.map((name) => (
                    <span
                      key={name}
                      className="rpg-chip-stone px-2 py-0.5 rounded-[4px] border-red-500/35 text-[10px] font-mono text-[#CBD5E1]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 sm:p-4 bg-[#1B1114] border-t border-red-500/20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-[11px] font-mono text-[#A69C96] flex items-center gap-1.5">
            <PixelShieldGuardIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Reward: Blood Mage T7–T10 + 750 Souls + 1,500g</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {alreadyUnlocked ? (
              hero.archetype !== 'blood_mage' ? (
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToRevenant();
                    onClose();
                  }}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300/70 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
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
                  className="min-h-[38px] px-3.5 py-2 rounded-xl rpg-btn-stone text-xs font-semibold text-[#F6E2B3] cursor-pointer"
                >
                  Claim Unlock Only
                </button>
                <button
                  type="button"
                  onClick={() => onCompleteQuest(true)}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-amber-300/80 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Claim &amp; Become Blood Mage</span>
                </button>
              </>
            ) : !questState.accepted && meetsTierReq ? (
              <button
                type="button"
                onClick={onAcceptQuest}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300/70 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <PixelBossSkullIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Accept Crimson Hunt (0/10)</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-2 rounded-xl rpg-btn-sage font-bold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
