import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import {
  PixelBookTomeIcon,
  PixelCompassMapIcon,
  PixelFloppyIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface TaweretGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  hero: HeroBuildState;
  onManualSave?: () => void;
}

export function TaweretGuideModal({
  isOpen,
  onClose,
  hero,
  onManualSave,
}: TaweretGuideModalProps) {
  const [activeTab, setActiveTab] = useState<'welcome' | 'campaign' | 'mechanics'>('welcome');
  const [savedFlash, setSavedFlash] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto animate-fadeIn select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rpg-frame-bronze rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh] my-auto">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#1E191B] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg rpg-panel-recessed border-teal-400/40 flex items-center justify-center shrink-0">
              <PixelSprite sprite="taweret_hippo_goddess" size={38} showAura={true} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono text-teal-300 uppercase tracking-wider leading-snug break-words">
                United Kingdom (Albion) · Death&apos;s Emissary
              </p>
              <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words">
                Taweret, Hippo Goddess of Rebirth
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onManualSave && (
              <button
                type="button"
                onClick={() => {
                  onManualSave();
                  setSavedFlash(true);
                  window.setTimeout(() => setSavedFlash(false), 1600);
                }}
                aria-label="Save Game Now"
                title="Save Game State (Floppy Disk)"
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  savedFlash
                    ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300'
                    : 'rpg-btn-stone text-[#D4A24C]'
                }`}
              >
                {savedFlash ? <Check className="w-4 h-4" /> : <PixelFloppyIcon className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Taweret Guide"
              className="w-10 h-10 rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 bg-[#151213] border-b border-white/10 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('welcome')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'welcome'
                ? 'rpg-btn-sage'
                : 'bg-[#231E20] text-[#B5AAA4] hover:text-white'
            }`}
          >
            <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" /> Welcome &amp; Onboarding
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('campaign')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'campaign'
                ? 'rpg-btn-sage'
                : 'bg-[#231E20] text-[#B5AAA4] hover:text-white'
            }`}
          >
            <PixelCompassMapIcon className="w-3.5 h-3.5 shrink-0" /> Tier Campaign &amp; Hades Raid
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mechanics')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'mechanics'
                ? 'rpg-btn-sage'
                : 'bg-[#231E20] text-[#B5AAA4] hover:text-white'
            }`}
          >
            <PixelBookTomeIcon className="w-3.5 h-3.5 shrink-0" /> Core Mechanics Guide
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#DDD6D0] leading-relaxed bg-[#141112]">
          {activeTab === 'welcome' && (
            <div className="space-y-4">
              <div className="bg-teal-950/30 border border-teal-500/30 rounded-xl p-4 space-y-2">
                <h4 className="font-bold text-teal-300 text-base">Greetings, Mortal Champion.</h4>
                <p>
                  &ldquo;I am Taweret, the celestial hippopotamus goddess of childbirth, fertility, and rebirth. Here in the mist-shrouded shores of Albion (United Kingdom), I stand vigil beside the Grim Reaper (Death) to guide courageous souls through the trials of Pangaea Aeterna.&rdquo;
                </p>
              </div>

              <div className="space-y-2 text-xs text-[#A3ACB9]">
                <p>
                  <strong>Your Mission:</strong> The afterlife pantheons require soul tithes to maintain cosmic balance. As you travel the length of Pangaea—from Celtic barrows to Norse fjords, Greek ruins, Mesopotamian ziggurats, Vedic plateaus, and Maya cenotes—you must harvest souls, collect scaling equipment across <strong>8 gear slots</strong>, and command up to <strong>3 active battlefield companions</strong>.
                </p>
                <p>
                  You may consult me here anytime to review your tier progression, understand combat mechanics, or check your path toward the ultimate Tier 10 Raid showdown with Hades.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'campaign' && (
            <div className="space-y-4">
              <h4 className="font-bold text-teal-300 text-base">Tier-Capped Campaign &amp; Endgame Raids</h4>
              <p className="text-xs text-[#9AA4B2]">
                Progression across Pangaea Aeterna is strictly tier-capped. Defeat regional World Bosses and fulfill Underworld Bounties to advance.
              </p>

              <div className="space-y-2.5 text-xs">
                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-3">
                  <span className="font-mono text-amber-400 font-bold shrink-0">Tiers 1–2</span>
                  <div>
                    <p className="font-bold text-[#F3F4F6]">Albion &amp; Celtic Barrows</p>
                    <p className="text-[#9AA4B2]">Learn basic combat, potion management, and summon your first Warden spirits.</p>
                  </div>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-3">
                  <span className="font-mono text-amber-400 font-bold shrink-0">Tiers 3–4</span>
                  <div>
                    <p className="font-bold text-[#F3F4F6]">Scandinavia &amp; Mediterranean Threshold</p>
                    <p className="text-[#9AA4B2]">Face Norse Draugr and Greek hoplites; unlock Ancestral Echoes and dual-class inheritance.</p>
                  </div>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-3">
                  <span className="font-mono text-amber-400 font-bold shrink-0">Tiers 5–8</span>
                  <div>
                    <p className="font-bold text-[#F3F4F6]">Mesopotamia, India, Americas &amp; East Asia</p>
                    <p className="text-[#9AA4B2]">Collect mythic artifacts like the Tablet of Uruk and Macuahuitl of the Fifth Sun.</p>
                  </div>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 flex items-start gap-3 border-teal-500/40 bg-teal-950/20">
                  <span className="font-mono text-teal-300 font-bold shrink-0">Tier 9–10</span>
                  <div>
                    <p className="font-bold text-teal-200">The Duat &amp; Hades Raid Showdown</p>
                    <p className="text-[#A3ACB9]">
                      At Tier 10, unlock <strong>Endgame Raids</strong> and challenge <strong>Hades, Lord of the Underworld</strong> in a multi-phase trial. Defeating Hades yields the legendary <em>Scythe of the Underworld King</em>, permanently boosting soul collection by <strong>+200% at base (3x multiplier)</strong>!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mechanics' && (
            <div className="space-y-4 text-xs">
              <h4 className="font-bold text-teal-300 text-base">Core Mechanics Quick Reference</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1">
                  <p className="font-bold text-[#F3F4F6]">Mobile HUD &amp; Scaling</p>
                  <p className="text-[#9AA4B2]">
                    The player menu is centered at the bottom, flanked by HP (left) and Class Resources (right), with XP tracking in a circular ring. Adjust HUD scale anytime in Options.
                  </p>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1">
                  <p className="font-bold text-[#F3F4F6]">7 Equipment Slots</p>
                  <p className="text-[#9AA4B2]">
                    Equip Weapons, Off-Hands, Helmets, Armor, Legs, Feet, and Amulets across scaling regional gear templates.
                  </p>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1">
                  <p className="font-bold text-[#F3F4F6]">Battlefield Summons (Max 3)</p>
                  <p className="text-[#9AA4B2]">
                    Warden and Summoners can keep up to 3 active companions on the field for autonomous volleys and damage interception.
                  </p>
                </div>

                <div className="bg-[#0D1017] border border-white/10 rounded-xl p-3 space-y-1">
                  <p className="font-bold text-[#F3F4F6]">Souls &amp; Sub-Class Specialisations</p>
                  <p className="text-[#9AA4B2]">
                    Harvest souls from fallen enemies and bounties to unlock primary class milestones and universal Sub-Class Specialisations in the Classes tab.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-[#1E191B] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-mono text-[#A69C96] leading-snug break-words min-w-0">
            Current Hero: {hero.name} (Lv.{hero.level} · T{hero.tier})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl rpg-btn-sage font-bold text-xs transition-colors shadow-lg cursor-pointer shrink-0"
          >
            Return to Expedition
          </button>
        </div>
      </div>
    </div>
  );
}
