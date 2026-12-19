import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Lock, Play } from 'lucide-react';
import { ARCHETYPE_TREES, ArchetypeId } from '../data/classData';
import { CLASS_CODEX_LORE } from '../data/classCodexData';
import { SaveSlotId, SaveSlotSummary } from '../utils/saveSystem';
import { soundFx } from '../utils/soundFx';
import { SpriteManager } from '../utils/SpriteManager';
import { buildClassCardData } from '../utils/encyclopaediaCardBuilders';
import { EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import { PixelUserPortraitIcon } from './PixelUiIcons';
import {
  CHARACTER_NAME_MAX_LENGTH,
  validateCharacterName,
} from '../utils/nameFilter';
import { PangaeaLogo } from './PangaeaLogo';

interface CharacterSelectScreenProps {
  slots: SaveSlotSummary[];
  initialSlot: SaveSlotId;
  bloodMageUnlocked?: boolean;
  onConfirmCharacter: (archetype: ArchetypeId, heroName: string, targetSlot: SaveSlotId) => void;
  onBack: () => void;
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
  // 'blood_mage', // Held back for DLC
];

const DEFAULT_CLASS_NAMES: Record<ArchetypeId, string> = {
  warrior: 'Aethric Warden',
  mage: 'Khemite Magus',
  rogue: 'Ashur Nightrunner',
  warden: 'Sylvan Keeper',
  blood_mage: 'Vladislav Reaver',
  exorcist: 'Occult Banisher',
  shadowmancer: 'Nyx Veilbinder',
  monk: 'Sifu Kai',
  sword_dancer: 'Amina Al-Shehai',
};

export function CharacterSelectScreen({
  slots,
  initialSlot,
  bloodMageUnlocked,
  onConfirmCharacter,
  onBack,
}: CharacterSelectScreenProps) {
  const [selectedArchetype, setSelectedArchetype] = useState<ArchetypeId>('warrior');
  const [inspectedArchetype, setInspectedArchetype] = useState<ArchetypeId | null>(null);
  const [lockedSelectBanner, setLockedSelectBanner] = useState<string | null>(null);
  const [heroName, setHeroName] = useState<string>(DEFAULT_CLASS_NAMES.warrior);
  const [nameEditedManually, setNameEditedManually] = useState(false);
  const [targetSlot, setTargetSlot] = useState<SaveSlotId>(initialSlot);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const effectiveBloodMageUnlocked = false;
  void bloodMageUnlocked;

  const starterClassEntries = useMemo(() => {
    const all = SpriteManager.getPlayableClassesEncyclopaediaData();
    return Object.fromEntries(
      ARCHETYPE_ORDER.map((arch) => [
        arch,
        all.find((entry) => entry.archetype === arch && entry.tier === 1) ??
          all.find((entry) => entry.archetype === arch),
      ])
    ) as Record<ArchetypeId, ReturnType<typeof SpriteManager.getPlayableClassesEncyclopaediaData>[number] | undefined>;
  }, []);

  const chosenSlotSummary = slots.find((s) => s.slot === targetSlot);
  const isSlotOccupied = Boolean(chosenSlotSummary && !chosenSlotSummary.isEmpty);

  const handleOpenClassCard = (arch: ArchetypeId) => {
    soundFx.playObelisk();
    setLockedSelectBanner(null);
    setInspectedArchetype(arch);
  };

  const handleSwitchInspectedCard = (nextArch: ArchetypeId) => {
    setLockedSelectBanner(null);
    setInspectedArchetype(nextArch);
  };

  const handleChooseClass = (arch: ArchetypeId) => {
    if (arch === 'blood_mage' && !effectiveBloodMageUnlocked) {
      soundFx.playLockedLatch();
      setLockedSelectBanner(
        'Blood Mage is sealed. Reach Tier 7 and complete Abraham Van Helsing’s Crimson Covenant questline in Carpathia (Eastern Europe) to unlock it across all chronicles.'
      );
      return;
    }
    soundFx.playObelisk();
    setLockedSelectBanner(null);
    setSelectedArchetype(arch);
    setConfirmOverwrite(false);
    if (!nameEditedManually) {
      setHeroName(DEFAULT_CLASS_NAMES[arch]);
    }
    setInspectedArchetype(null);
  };

  const nameValidation = useMemo(() => validateCharacterName(heroName), [heroName]);

  const handleStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedArchetype === 'blood_mage' && !effectiveBloodMageUnlocked) {
      soundFx.playLockedLatch();
      setInspectedArchetype('blood_mage');
      setLockedSelectBanner(
        'Blood Mage is sealed. Reach Tier 7 and complete Abraham Van Helsing’s Crimson Covenant questline in Carpathia (Eastern Europe) to unlock it.'
      );
      return;
    }
    if (!nameValidation.valid) {
      soundFx.playLockedLatch();
      return;
    }
    if (isSlotOccupied && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    soundFx.playVictory();
    onConfirmCharacter(selectedArchetype, nameValidation.normalized, targetSlot);
  };

  const inspectedIdx = inspectedArchetype ? ARCHETYPE_ORDER.indexOf(inspectedArchetype) : -1;
  const inspectedEntry = inspectedArchetype ? starterClassEntries[inspectedArchetype] : undefined;
  const isInspectedLocked =
    inspectedArchetype === 'blood_mage' && !effectiveBloodMageUnlocked;
  const inspectedCardData = useMemo(
    () => (inspectedEntry ? buildClassCardData(inspectedEntry, { isLocked: isInspectedLocked }) : null),
    [inspectedEntry, isInspectedLocked]
  );

  return (
    <div
      className="fixed inset-0 z-50 h-dvh overflow-y-auto overscroll-contain safe-area-screen flex flex-col items-center justify-start sm:justify-center select-none stone-masonry-bg"
    >
      <form
        onSubmit={handleStartSubmit}
        className="w-full max-w-5xl rpg-frame-bronze rounded-xl p-3.5 sm:p-5 space-y-3.5 my-auto"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <PangaeaLogo size="header" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D4A24C]">
                New Chronicle · Character Creation
              </p>
              <h1 className="text-lg sm:text-2xl font-display font-extrabold text-[#F6E2B3]">
                Choose your starting Class Lineage
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playObelisk();
              onBack();
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-lg rpg-btn-stone text-xs font-semibold text-[#C8D0DC] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </button>
        </div>

        {/* Class Cards — Image & Name (plus locked Blood Mage indicator) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ARCHETYPE_ORDER.map((arch) => {
            const tree = ARCHETYPE_TREES[arch];
            const codex = CLASS_CODEX_LORE[arch];
            const isLocked = arch === 'blood_mage' && !effectiveBloodMageUnlocked;
            const isSelected = selectedArchetype === arch && !isLocked;
            const className = codex.className;

            return (
              <button
                key={arch}
                type="button"
                onClick={() => handleOpenClassCard(arch)}
                className={`relative overflow-hidden rounded-[8px] p-4 transition-all flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer ${
                  isLocked
                    ? 'border border-[#7F1D1D]/85 bg-gradient-to-b from-[#1A0D12] via-[#11080B] to-[#0A0608] hover:border-[#DC2626]/80 shadow-[inset_0_0_26px_rgba(127,29,29,0.28)]'
                    : isSelected
                    ? 'rpg-frame-bronze shadow-[0_0_24px_rgba(212,162,76,0.25)]'
                    : 'rpg-frame-stone hover:outline-[#D4A24C]/65'
                }`}
              >
                {isLocked && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, rgba(127, 29, 29, 0.14) 20%, rgba(8, 4, 6, 0.72) 100%)',
                    }}
                  />
                )}

                {isLocked ? (
                  <span
                    aria-label="Locked Class"
                    className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-[4px] bg-[#1E0A0F] border border-[#991B1B]/80 flex items-center justify-center shadow"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#FCA5A5]" />
                  </span>
                ) : isSelected ? (
                  <span
                    aria-label="Selected Class"
                    className="absolute top-2.5 right-2.5 w-6 h-6 rounded-[4px] rpg-btn-bronze flex items-center justify-center"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                ) : null}

                <div
                  className={`relative z-10 w-24 h-24 rounded-lg flex items-center justify-center shrink-0 overflow-hidden ${
                    isLocked
                      ? 'bg-[#090507] border border-[#7F1D1D]/55'
                      : 'rpg-panel-recessed'
                  }`}
                  style={
                    !isLocked
                      ? {
                          background: `radial-gradient(circle at 50% 54%, ${tree.accentHex}24 0%, rgba(13, 17, 26, 0.94) 68%, #080A10 100%)`,
                        }
                      : undefined
                  }
                >
                  <PixelSprite
                    sprite={arch === 'exorcist' ? 'mage' : arch}
                    size={76}
                    className={isLocked ? 'grayscale contrast-125 opacity-65' : 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]'}
                  />
                </div>

                <div className="relative z-10 space-y-1">
                  <p
                    className="text-sm sm:text-base font-display font-bold tracking-wide leading-tight break-words"
                    style={{ color: isLocked ? '#FCA5A5' : tree.accentHex }}
                  >
                    {className}
                  </p>
                  {isLocked && (
                    <span className="block text-[10px] font-mono leading-tight text-[#E5A4A4]">
                      {codex.unlockTag ?? 'Locked — Unlocks via Tier 7 Crimson Questline'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Hero Name + Save Slot Selector + Begin CTA */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-1 border-t border-white/10">
          <div className="md:col-span-5 space-y-1.5">
            <label
              htmlFor="hero-name-input"
              className="text-xs font-mono uppercase text-[#D4A24C] flex items-center justify-between gap-1.5"
            >
              <span className="flex items-center gap-1.5">
                <PixelUserPortraitIcon className="w-3.5 h-3.5" /> Hero Name (Public)
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {heroName.trim().length}/{CHARACTER_NAME_MAX_LENGTH}
              </span>
            </label>
            <input
              id="hero-name-input"
              type="text"
              value={heroName}
              maxLength={CHARACTER_NAME_MAX_LENGTH}
              onChange={(e) => {
                setNameEditedManually(true);
                setHeroName(e.target.value);
              }}
              placeholder="Enter Hero Name (3–18 chars)..."
              className={`w-full min-h-[44px] rpg-panel-recessed rounded-lg px-3.5 py-2 text-sm text-[#F3F4F6] font-mono focus:outline-none ${
                nameValidation.valid
                  ? 'focus:border-[#D4A24C]'
                  : 'border-rose-500/75 focus:border-rose-400'
              }`}
            />
            {!nameValidation.valid && (
              <p className="text-[11px] font-mono text-rose-300 leading-snug">
                {nameValidation.error}
              </p>
            )}
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <span className="text-xs font-mono uppercase text-[#9AA4B2] block">
              Save Chronicle Slot
            </span>
            <div className="grid grid-cols-3 gap-2">
              {slots.map((slot) => {
                const active = targetSlot === slot.slot;
                return (
                  <button
                    key={slot.slot}
                    type="button"
                    onClick={() => {
                      setTargetSlot(slot.slot);
                      setConfirmOverwrite(false);
                    }}
                    className={`min-h-[42px] px-2 py-1.5 rounded-lg text-center transition-colors cursor-pointer ${
                      active
                        ? 'rpg-chip-bronze text-[#F6E2B3]'
                        : 'rpg-panel-recessed text-[#9AA4B2] hover:text-[#E2E8F0]'
                    }`}
                  >
                    <span className="block text-xs font-bold">Slot {slot.slot}</span>
                    <span className="block text-[10px] font-mono leading-tight break-words opacity-80">
                      {slot.isEmpty ? 'Empty' : slot.hero?.name ?? 'Used'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <button
              type="submit"
              disabled={!nameValidation.valid}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg font-extrabold text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap ${
                !nameValidation.valid
                  ? 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                  : confirmOverwrite
                    ? 'bg-red-600 hover:bg-red-500 border-2 border-red-300 text-white'
                    : 'rpg-btn-bronze'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              {confirmOverwrite ? `Overwrite Slot ${targetSlot}?` : 'Begin Expedition'}
            </button>
          </div>
        </div>

        {isSlotOccupied && (
          <p className="text-xs font-mono text-amber-300 text-right">
            {confirmOverwrite
              ? `Click "Overwrite Slot ${targetSlot}?" again to replace "${chosenSlotSummary?.hero?.name}" and start fresh.`
              : `Note: Slot ${targetSlot} already contains "${chosenSlotSummary?.hero?.name}" (Lv.${chosenSlotSummary?.hero?.level}). Starting here will overwrite it.`}
          </p>
        )}
      </form>

      {inspectedArchetype && inspectedCardData && (
        <EncyclopaediaCardModal
          card={inspectedCardData}
          onClose={() => {
            setLockedSelectBanner(null);
            setInspectedArchetype(null);
          }}
          closeLabel="Return to Character Selection"
          primaryActionLabel="Select"
          onPrimaryAction={() => handleChooseClass(inspectedArchetype)}
          lockedBannerMessage={isInspectedLocked ? lockedSelectBanner : null}
          onPrev={
            inspectedIdx >= 0
              ? () =>
                  handleSwitchInspectedCard(
                    ARCHETYPE_ORDER[(inspectedIdx - 1 + ARCHETYPE_ORDER.length) % ARCHETYPE_ORDER.length]
                  )
              : undefined
          }
          onNext={
            inspectedIdx >= 0
              ? () =>
                  handleSwitchInspectedCard(
                    ARCHETYPE_ORDER[(inspectedIdx + 1) % ARCHETYPE_ORDER.length]
                  )
              : undefined
          }
          positionLabel={inspectedIdx >= 0 ? `${inspectedIdx + 1} / ${ARCHETYPE_ORDER.length}` : undefined}
        />
      )}
    </div>
  );
}

