import { memo, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Lock,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  ClassTierMilestone,
  getActiveSkillSlotCap,
  getAllArchetypeMilestones,
  getArchetypeTierSpriteKey,
  getMaxActiveSummons,
  getWardenStartSummonRoll,
  LINEAGE_PROFICIENCIES,
  LINEAGE_THEME_CLASSES,
  MONK_MASTERY_BRANCHES,
  MONK_STANCES,
  SWORD_DANCER_MASTERY_BRANCHES,
} from '../data/classData';
import { getHeroMaxResource } from '../data/lootData';
import {
  VAN_HELSING_POS_LABEL,
  VAN_HELSING_QUEST_REQUIREMENT,
} from '../data/questData';
import {
  getEquippedSpecialisation,
  getSpecCostReductionFraction,
  SPECIALISATION_BRACKET_META,
  SPECIALISATION_SKILL_BY_ID,
  SPECIALISATIONS,
  SpecialisationBracket,
  SpecialisationDefinition,
} from '../data/specialisationData';
import { CLASS_CODEX_LORE, isBloodMageAccountUnlocked } from '../data/classCodexData';
import { getAdaptedSkillCost, getActiveResourceUnitLabel, getSkillHpCost } from '../data/lineageData';
import {
  HeroBuildState,
  HeroSpriteSkinId,
  MonkMasteryBranchId,
  SwordDancerMasteryBranchId,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import { SpriteManager } from '../utils/SpriteManager';
import { buildClassCardData, buildSpecialisationCardData } from '../utils/encyclopaediaCardBuilders';
import { EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import { soundFx } from '../utils/soundFx';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelEncyclopaediaIcon,
  PixelLightningBoltIcon,
  PixelLockPadlockIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelUsersGuildIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface ClassLineageViewProps {
  hero: HeroBuildState;
  bloodMageUnlocked?: boolean;
  onChangeArchetype: (archetype: ArchetypeId) => void;
  onUnlockSubClass: (subClassId: string, cost: number) => void;
  onUnlockSpecialisation: (specId: string) => void;
  onEquipSpecialisation: (specId: string | null) => void;
  onSelectMonkMastery?: (branchId: MonkMasteryBranchId) => void;
  onSelectSwordDancerMastery?: (branchId: SwordDancerMasteryBranchId) => void;
  onEquipSpriteSkin?: (skinId: HeroSpriteSkinId) => void;
  onOpenSkillsTab?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type ClassesSubView = 'classes' | 'specialisations';
type BracketFilter = SpecialisationBracket | 'ALL';
type PlaystyleFilter = 'all' | ArchetypeId | 'hybrid';

const ARCH_TAB_ORDER: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'blood_mage',
];
const BRACKET_ORDER: SpecialisationBracket[] = ['T1', 'T3', 'T5', 'T7', 'T9'];

const ARCH_SHORT_LABELS: Record<ArchetypeId, string> = {
  warrior: 'Warrior',
  mage: 'Omnimancer',
  rogue: 'Rogue',
  warden: 'Warden',
  shadowmancer: 'Shadowmancer',
  monk: 'Monk',
  sword_dancer: 'Sword-Dancer',
  blood_mage: 'Blood Mage',
};

function formatSoulCostLabel(tier: number, soulCost: number): string {
  if (soulCost <= 0) {
    return tier === 1 ? 'Free Starter' : 'Free (Quest)';
  }
  return `${soulCost.toLocaleString()} Souls`;
}

export const ClassLineageView = memo(function ClassLineageView({
  hero,
  bloodMageUnlocked,
  onChangeArchetype,
  onUnlockSubClass,
  onUnlockSpecialisation,
  onEquipSpecialisation,
  onSelectMonkMastery,
  onSelectSwordDancerMastery,
  onEquipSpriteSkin,
  onOpenSkillsTab,
  onOpenEncyclopaedia,
}: ClassLineageViewProps) {
  const [subView, setSubView] = useState<ClassesSubView>('classes');
  const [selectedLineage, setSelectedLineage] = useState<ArchetypeId>(hero.archetype);
  const [lockedBloodFeedback, setLockedBloodFeedback] = useState(false);
  const [modalClassMilestoneId, setModalClassMilestoneId] = useState<string | null>(null);
  const [modalSpecId, setModalSpecId] = useState<string | null>(null);

  const defaultBracket: SpecialisationBracket =
    hero.tier >= 9
      ? 'T9'
      : hero.tier >= 7
        ? 'T7'
        : hero.tier >= 5
          ? 'T5'
          : hero.tier >= 3
            ? 'T3'
            : 'T1';
  const [bracketFilter, setBracketFilter] = useState<BracketFilter>(defaultBracket);
  const [playstyleFilter, setPlaystyleFilter] = useState<PlaystyleFilter>('all');

  const unlockedSet = useMemo(
    () =>
      new Set(
        hero.unlockedSubClasses ?? [
          'warrior_1',
          'mage_1',
          'rogue_1',
          'warden_1',
          'shadowmancer_1',
          'monk_1',
          'sword_dancer_1',
        ]
      ),
    [hero.unlockedSubClasses]
  );

  const unlockedSpecSet = useMemo(
    () => new Set(hero.unlockedSpecialisationIds ?? []),
    [hero.unlockedSpecialisationIds]
  );

  const equippedSpec = useMemo(() => getEquippedSpecialisation(hero), [hero]);
  const hasCostReduction = useMemo(() => getSpecCostReductionFraction(hero), [hero]);
  const resourceUnit = getActiveResourceUnitLabel(hero.archetype);

  const tree = ARCHETYPE_TREES[selectedLineage];
  const theme = LINEAGE_THEME_CLASSES[selectedLineage];
  const proficiency = LINEAGE_PROFICIENCIES[selectedLineage];
  const playerSouls = hero.souls ?? 0;
  const isSelectedActive = hero.archetype === selectedLineage;

  const classEntriesById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof SpriteManager.getPlayableClassesEncyclopaediaData>[number]>();
    for (const entry of SpriteManager.getPlayableClassesEncyclopaediaData()) {
      map.set(entry.id, entry);
    }
    return map;
  }, []);

  const lineageStats = useMemo(() => {
    const out: Record<ArchetypeId, { unlockedCount: number; maxTier: number; totalCount: number }> = {
      warrior: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      mage: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      rogue: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      warden: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      shadowmancer: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      monk: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      sword_dancer: { unlockedCount: 0, maxTier: 1, totalCount: 10 },
      blood_mage: { unlockedCount: 0, maxTier: 7, totalCount: 4 },
    };
    for (const arch of ARCH_TAB_ORDER) {
      const ms = getAllArchetypeMilestones(arch);
      let count = 0;
      let topTier = arch === 'blood_mage' ? 7 : 1;
      for (const m of ms) {
        if (unlockedSet.has(m.milestoneId)) {
          count += 1;
          if (m.tier > topTier) topTier = m.tier;
        }
      }
      out[arch] = {
        unlockedCount: arch === 'blood_mage' ? count : Math.max(1, count),
        maxTier: topTier,
        totalCount: ms.length,
      };
    }
    return out;
  }, [unlockedSet]);

  const isBloodMageUnlocked =
    Boolean(hero.vanHelsingQuest?.completed) ||
    unlockedSet.has('blood_mage_7') ||
    Boolean(bloodMageUnlocked) ||
    isBloodMageAccountUnlocked();
  const isSelectedLineageUnlocked = selectedLineage !== 'blood_mage' || isBloodMageUnlocked;
  const selectedCodex = CLASS_CODEX_LORE[selectedLineage];
  const isSelectedCardLocked = selectedLineage === 'blood_mage' && !isBloodMageUnlocked;
  const activeLineageProgress = lineageStats[selectedLineage];
  const milestones = useMemo(
    () => getAllArchetypeMilestones(selectedLineage),
    [selectedLineage]
  );

  useEffect(() => {
    setLockedBloodFeedback(false);
    setModalClassMilestoneId(null);
  }, [selectedLineage, isBloodMageUnlocked]);

  const unlockedSpecCount = SPECIALISATIONS.filter((s) => unlockedSpecSet.has(s.id)).length;

  const filteredSpecialisations = useMemo(() => {
    return SPECIALISATIONS.filter((spec) => {
      if (bracketFilter !== 'ALL' && spec.bracket !== bracketFilter) return false;
      if (playstyleFilter === 'all') return true;
      if (playstyleFilter === 'hybrid') return spec.playstyleTags.length >= 2;
      return spec.playstyleTags.includes(playstyleFilter);
    });
  }, [bracketFilter, playstyleFilter]);

  const headerSpriteKey = getArchetypeTierSpriteKey(
    selectedLineage,
    activeLineageProgress.maxTier
  ) as SpriteKey;

  const wardenSummonCap = getMaxActiveSummons(
    'warden',
    isSelectedActive ? hero.tier : activeLineageProgress.maxTier
  );
  const wardenRoll = getWardenStartSummonRoll(
    isSelectedActive ? hero.tier : activeLineageProgress.maxTier
  );
  const skillSlotCap = getActiveSkillSlotCap(activeLineageProgress.maxTier);

  const selectedModalMilestoneIndex = modalClassMilestoneId
    ? milestones.findIndex((m) => m.milestoneId === modalClassMilestoneId)
    : -1;
  const selectedModalMilestone: ClassTierMilestone | null =
    selectedModalMilestoneIndex >= 0 ? milestones[selectedModalMilestoneIndex] : null;

  const selectedModalSpecIndex = modalSpecId
    ? filteredSpecialisations.findIndex((s) => s.id === modalSpecId)
    : -1;
  const selectedModalSpec: SpecialisationDefinition | null =
    selectedModalSpecIndex >= 0 ? filteredSpecialisations[selectedModalSpecIndex] : null;

  return (
    <div className="space-y-4">
      {/* Top Mode & Souls Header */}
      <div className="bg-[#111520] border border-[#D4A24C]/40 rounded-xl p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C] flex items-center gap-1.5">
              <PixelSwordSlashIcon className="w-3.5 h-3.5" />
              Class Lineages &amp; Specialisations · Hero Tier {hero.tier}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#F3F4F6]">
              Classes &amp; Specialisations
            </h2>
          </div>
        </div>

        {/* Mode Switcher: [ Primary Classes ] vs [ Sub-Class Specialisations ] */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="tablist" aria-label="Classes Mode">
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'classes'}
            onClick={() => setSubView('classes')}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-left flex flex-wrap items-center justify-between gap-2 transition-colors cursor-pointer ${
              subView === 'classes'
                ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14] font-bold shadow'
                : 'bg-[#0C1018] border-white/12 text-[#E5E7EB] hover:border-[#D4A24C]/55'
            }`}
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-bold leading-snug min-w-0">
              <PixelSwordSlashIcon className="w-4 h-4 shrink-0" />
              <span>Lineage Classes ({ARCH_SHORT_LABELS[hero.archetype]})</span>
            </span>
            <span className={`text-[11px] font-mono tabular-nums ${subView === 'classes' ? 'text-[#0B0E14]/80' : 'text-[#9AA4B2]'}`}>
              8 Lineages · Click for Card
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'specialisations'}
            onClick={() => setSubView('specialisations')}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-left flex flex-wrap items-center justify-between gap-2 transition-colors cursor-pointer ${
              subView === 'specialisations'
                ? 'bg-[#C084FC] border-[#F3E8FF] text-[#0B0E14] font-bold shadow'
                : 'bg-[#0C1018] border-[#C084FC]/35 text-[#E9D5FF] hover:border-[#C084FC]/75'
            }`}
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-bold leading-snug min-w-0">
              <PixelXpSparkleIcon className="w-4 h-4 shrink-0" />
              <span>Specialisations ({equippedSpec ? equippedSpec.name : 'None Equipped'})</span>
            </span>
            <span className={`text-[11px] font-mono tabular-nums ${subView === 'specialisations' ? 'text-[#0B0E14]/80' : 'text-[#D8B4FE]'}`}>
              {unlockedSpecCount}/{SPECIALISATIONS.length} Unlocked
            </span>
          </button>
        </div>

        {/* Active Build Strip */}
        <div className="bg-[#0B0E14] border border-white/10 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-mono text-[#C8D0DC] leading-snug">
            Active Class: <strong className="text-[#FEF08A]">{ARCH_SHORT_LABELS[hero.archetype]} (T{hero.tier})</strong>
            <span className="mx-2 text-white/25">·</span>
            Sub-Class:{' '}
            <strong className={equippedSpec ? 'text-[#E9D5FF]' : 'text-[#9AA4B2]'}>
              {equippedSpec ? equippedSpec.name : 'None Equipped'}
            </strong>
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenSkillsTab && (
              <button
                type="button"
                onClick={onOpenSkillsTab}
                className="min-h-[34px] px-2.5 py-1 rounded bg-[#141A26] hover:bg-[#1D2538] border border-white/15 text-[11px] font-medium text-[#E5E7EB] cursor-pointer"
              >
                Skill Bar
              </button>
            )}
            {subView === 'specialisations' && equippedSpec && (
              <button
                type="button"
                onClick={() => onEquipSpecialisation(null)}
                className="min-h-[34px] px-2.5 py-1 rounded bg-[#1A202D] hover:bg-[#252E42] border border-white/15 text-[11px] font-medium text-[#C8D0DC] inline-flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>Unequip</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-VIEW 1: LINEAGE MENUS ALONG TOP + CLASS CARDS BELOW               */}
      {/* ===================================================================== */}
      {subView === 'classes' && (
        <div className="space-y-4">
          {/* Top Horizontal Lineages Menu (Current Class Displayed by Default) */}
          <nav
            aria-label="Class Lineages Menu"
            role="tablist"
            className="flex items-stretch gap-2 overflow-x-auto pb-1.5"
          >
            {ARCH_TAB_ORDER.map((archId) => {
              const tabSelected = selectedLineage === archId;
              const tabActiveClass = hero.archetype === archId;
              const tabLocked = archId === 'blood_mage' && !isBloodMageUnlocked;
              const stats = lineageStats[archId];
              const archTree = ARCHETYPE_TREES[archId];
              const tabSprite = getArchetypeTierSpriteKey(archId, stats.maxTier) as SpriteKey;

              return (
                <button
                  key={archId}
                  type="button"
                  role="tab"
                  aria-selected={tabSelected}
                  onClick={() => setSelectedLineage(archId)}
                  className={`min-h-[54px] min-w-[136px] shrink-0 px-3 py-2 rounded-lg border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                    tabSelected
                      ? archId === 'blood_mage'
                        ? 'bg-[#261218] border-red-400 shadow-[0_0_12px_rgba(220,38,38,0.2)]'
                        : 'bg-[#1B2234] border-[#D4A24C] shadow-[0_0_12px_rgba(212,162,76,0.18)]'
                      : 'bg-[#0C1018] border-white/10 hover:border-[#D4A24C]/45 hover:bg-[#141A28]'
                  }`}
                >
                  <div className="relative w-9 h-9 rounded bg-[#070A10] border border-white/15 flex items-center justify-center shrink-0">
                    <PixelSprite
                      sprite={tabSprite}
                      size={28}
                      animateAscension={false}
                      className={tabLocked ? 'grayscale opacity-55' : ''}
                    />
                    {tabLocked && (
                      <PixelLockPadlockIcon className="w-3 h-3 absolute -bottom-1 -right-1" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold leading-tight whitespace-nowrap"
                      style={{ color: tabSelected ? '#FEF08A' : archTree.accentHex }}
                    >
                      {ARCH_SHORT_LABELS[archId]}
                    </p>
                    <p className="text-[10.5px] font-mono tabular-nums text-[#9AA4B2] whitespace-nowrap mt-0.5">
                      {tabActiveClass
                        ? `Current · T${stats.maxTier}`
                        : tabLocked
                          ? 'Locked · T7 Quest'
                          : `${stats.unlockedCount}/${stats.totalCount} · T${stats.maxTier}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Compact Selected Lineage Summary & Switch Banner */}
          <div
            className={`rounded-xl p-3.5 sm:p-4 space-y-3 border ${
              isSelectedCardLocked
                ? 'border-[#7F1D1D]/90 bg-gradient-to-b from-[#170B0F] to-[#0D070A]'
                : `bg-[#141822] ${theme.panelBorder}`
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`relative w-14 h-14 rounded-xl flex items-center justify-center shrink-0 border-2 ${
                    isSelectedCardLocked
                      ? 'bg-[#0B0608] border-[#991B1B]/80'
                      : 'bg-[#0B0E14] border-[#D4A24C]/65'
                  }`}
                >
                  <PixelSprite
                    sprite={headerSpriteKey}
                    size={48}
                    crownAccessory={isSelectedActive ? hero.equippedCrownAccessory : undefined}
                    showAura={!isSelectedCardLocked && activeLineageProgress.maxTier >= 4}
                    className={isSelectedCardLocked ? 'grayscale opacity-65' : ''}
                  />
                  {isSelectedCardLocked && (
                    <Lock className="w-3.5 h-3.5 text-[#FCA5A5] absolute bottom-1 right-1" />
                  )}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-display font-bold text-[#F3F4F6] truncate">
                      {tree.title}
                    </h3>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenEncyclopaedia({
                            tab: 'classes',
                            classArchetype: selectedLineage,
                          })
                        }
                        title={`Open ${tree.title} entry`}
                        aria-label={`Open ${tree.title} entry`}
                        className="w-7 h-7 rounded-md bg-[#0B0E14] hover:bg-[#19202E] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[#9AA4B2]">
                    {selectedCodex.lineageName} · {tree.resourceName} (
                    {tree.id === 'blood_mage'
                      ? 'HP-Cast'
                      : tree.id === hero.archetype
                        ? `${getHeroMaxResource(hero)} Max`
                        : `${tree.resourceMax} Base`}
                    ) · {skillSlotCap} Active Slots
                  </p>
                  <p className="text-[11px] text-[#C8D0DC]">
                    {proficiency.title} — {proficiency.statBoostSummary}
                    {selectedLineage === 'warden' && (
                      <span className="ml-2 font-mono text-teal-300">
                        · Pack Cap {wardenSummonCap} (Start {wardenRoll.guaranteedCount}
                        {wardenRoll.bonusChancePct > 0 ? `+${wardenRoll.bonusChancePct}%` : ''})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSelectedActive}
                onClick={() => {
                  if (isSelectedLineageUnlocked) {
                    onChangeArchetype(selectedLineage);
                  } else {
                    soundFx.playLockedLatch();
                    setLockedBloodFeedback(true);
                  }
                }}
                className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  isSelectedActive
                    ? 'bg-[#D4A24C]/20 border-[#D4A24C]/70 text-[#FEF08A] cursor-default'
                    : !isSelectedLineageUnlocked
                      ? 'bg-[#210D12] hover:bg-[#2F1118] border-red-500/55 text-red-200 cursor-pointer'
                      : 'bg-[#D4A24C] hover:bg-[#E5B65C] border-[#FDE68A] text-[#0B0E14] cursor-pointer shadow'
                }`}
              >
                {isSelectedActive ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Active Class</span>
                  </>
                ) : !isSelectedLineageUnlocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Locked (Van Helsing T7 Quest)</span>
                  </>
                ) : (
                  <>
                    <PixelLightningBoltIcon className="w-4 h-4" />
                    <span>Switch to {ARCH_SHORT_LABELS[selectedLineage]}</span>
                  </>
                )}
              </button>
            </div>

            {selectedLineage === 'blood_mage' && !isBloodMageUnlocked && (
              <div
                role="status"
                className={`rounded-lg p-2.5 flex items-center gap-2.5 text-xs border ${
                  lockedBloodFeedback
                    ? 'bg-[#360E16] border-red-400'
                    : 'bg-red-950/35 border-red-500/45'
                }`}
              >
                <PixelSprite sprite="npc_van_helsing" size={26} />
                <p className="text-[11px] text-[#E6D6D6]">
                  Complete Abraham Van Helsing&apos;s Tier 7 Crimson Covenant ({Math.min(VAN_HELSING_QUEST_REQUIREMENT, hero.vanHelsingQuest?.vampiresSlain ?? 0)}/{VAN_HELSING_QUEST_REQUIREMENT} Vampires) in Carpathia {VAN_HELSING_POS_LABEL} to unlock Blood Mage (Tier 7 free upon quest completion).
                </p>
              </div>
            )}

            {selectedLineage === 'monk' && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="text-[10.5px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                  Monk Mastery Branch · Stances ({Object.values(MONK_STANCES).map((st) => st.name).join(' / ')})
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {MONK_MASTERY_BRANCHES.map((branch) => {
                    const activeBranch = (hero.monkMasteryBranch ?? 'tempest_striker') === branch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => onSelectMonkMastery?.(branch.id)}
                        className={`text-left rounded-lg p-2.5 border transition-colors cursor-pointer ${
                          activeBranch
                            ? 'bg-amber-950/35 border-amber-400'
                            : 'bg-[#0B0E14] border-white/10 hover:border-amber-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#FDE68A]">{branch.name}</span>
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            {activeBranch ? 'Active' : 'Select'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#C8D0DC] mt-0.5 leading-snug">{branch.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedLineage === 'sword_dancer' && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="text-[10.5px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
                  Ansei Mastery Branch · Counter, Riposte &amp; Soul-Forged Edge
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {SWORD_DANCER_MASTERY_BRANCHES.map((branch) => {
                    const activeBranch = (hero.swordDancerMasteryBranch ?? 'first_rank_ansei') === branch.id;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => onSelectSwordDancerMastery?.(branch.id)}
                        className={`text-left rounded-lg p-2.5 border transition-colors cursor-pointer ${
                          activeBranch
                            ? 'bg-cyan-950/35 border-cyan-400'
                            : 'bg-[#0B0E14] border-white/10 hover:border-cyan-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#A5F3FC]">{branch.name}</span>
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            {activeBranch ? 'Active' : 'Select'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#C8D0DC] mt-0.5 leading-snug">{branch.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Class Roster Below: Image, Name, Level & Soul Cost (Click any class to open its Card) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                {ARCH_SHORT_LABELS[selectedLineage]} Classes ({activeLineageProgress.unlockedCount}/{activeLineageProgress.totalCount} Unlocked)
              </p>
              <span className="text-[11px] font-mono text-[#9AA4B2]">
                Click any class to inspect its collectible card &amp; unlock
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {milestones.map((m: ClassTierMilestone) => {
                const isUnlocked = unlockedSet.has(m.milestoneId);
                const isBloodMageStarterGate = m.milestoneId === 'blood_mage_7' && !isUnlocked;
                const meetsLevelReq = hero.level >= m.levelReq;
                const meetsBloodMageRootReq =
                  selectedLineage !== 'blood_mage' || m.tier === 7 || isBloodMageUnlocked;
                const canAfford = playerSouls >= m.soulCost;
                const canUnlockNow =
                  !isUnlocked &&
                  !isBloodMageStarterGate &&
                  meetsBloodMageRootReq &&
                  meetsLevelReq &&
                  canAfford;

                const subSpriteKey = getArchetypeTierSpriteKey(selectedLineage, m.tier) as SpriteKey;
                const isWearingLook =
                  isUnlocked &&
                  (hero.equippedSpriteSkin === subSpriteKey ||
                    (isSelectedActive &&
                      hero.equippedSpriteSkin === 'class_default' &&
                      activeLineageProgress.maxTier === m.tier));
                const soulLabel = formatSoulCostLabel(m.tier, m.soulCost);

                return (
                  <div
                    key={m.milestoneId}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      soundFx.playUiConfirm();
                      setModalClassMilestoneId(m.milestoneId);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        soundFx.playUiConfirm();
                        setModalClassMilestoneId(m.milestoneId);
                      }
                    }}
                    className={`group relative rounded-xl p-3 border text-left flex flex-col items-center gap-2.5 transition-all cursor-pointer ${
                      isUnlocked
                        ? isWearingLook
                          ? 'bg-[#191E2D] border-2 border-[#FEF08A] shadow-[0_0_16px_rgba(250,204,21,0.16)]'
                          : 'bg-[#141926] border-[#D4A24C]/70 hover:border-[#FEF08A]'
                        : canUnlockNow
                          ? 'bg-[#141724] border-[#C084FC]/70 hover:border-[#E9D5FF]'
                          : 'bg-[#0C1018] border-white/12 hover:border-white/30'
                    }`}
                  >
                    {/* Top Row: Tier label & optional per-class book icon */}
                    <div className="w-full flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span className={isUnlocked ? 'text-[#D4A24C] font-bold' : 'text-[#9AA4B2]'}>
                        Tier {m.tier}
                        {isWearingLook ? ' · Active Look' : isUnlocked ? ' · Unlocked' : ''}
                      </span>
                      {onOpenEncyclopaedia && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenEncyclopaedia({
                              tab: 'classes',
                              subClassId: `${selectedLineage}_t${m.tier}`,
                            });
                          }}
                          title={`Open ${m.name} book entry`}
                          aria-label={`Open ${m.name} book entry`}
                          className="w-6 h-6 rounded bg-[#0B0E14] hover:bg-[#19202E] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        >
                          <PixelEncyclopaediaIcon className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Class Portrait Image */}
                    <div
                      className={`relative w-20 h-20 rounded-xl flex items-center justify-center border ${
                        isUnlocked
                          ? 'bg-[#0B0E14] border-[#D4A24C]/65'
                          : 'bg-[#07090F] border-white/12'
                      }`}
                    >
                      <PixelSprite
                        sprite={subSpriteKey}
                        size={66}
                        showAura={isUnlocked && m.tier >= 5}
                        showSparkles={isUnlocked && m.tier >= 7}
                        className={isUnlocked ? 'group-hover:scale-105 transition-transform' : 'grayscale opacity-50'}
                      />
                      {!isUnlocked && (
                        <div className="absolute bottom-1 right-1 w-5 h-5 rounded bg-[#141822]/95 border border-white/25 flex items-center justify-center">
                          <PixelLockPadlockIcon className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    {/* Class Name, Level Requirement, and Soul Cost */}
                    <div className="w-full text-center space-y-1">
                      <h4
                        className={`text-xs sm:text-sm font-bold leading-snug line-clamp-2 ${
                          isUnlocked ? 'text-[#F3F4F6]' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {m.name}
                      </h4>

                      <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono tabular-nums">
                        <span className={meetsLevelReq || isUnlocked ? 'text-emerald-300' : 'text-rose-300/90'}>
                          Lv. {m.levelReq}+
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-center gap-1 text-[11px] font-mono tabular-nums ${
                          isUnlocked
                            ? 'text-[#D4A24C]'
                            : canUnlockNow
                              ? 'text-[#E9D5FF] font-bold'
                              : canAfford
                                ? 'text-[#CBD5E1]'
                                : 'text-[#9AA4B2]'
                        }`}
                      >
                        <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{soulLabel}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 2: UNIVERSAL SUB-CLASS SPECIALISATIONS                       */}
      {/* ===================================================================== */}
      {subView === 'specialisations' && (
        <div className="space-y-4">
          {/* Equipped Sub-Class Banner */}
          <div className="bg-[#141822] border border-[#C084FC]/40 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {equippedSpec ? (
                <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-[#C084FC]/60 flex items-center justify-center shrink-0">
                  <PixelSprite sprite={equippedSpec.sprite} size={42} showAura={equippedSpec.minTier >= 5} />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                  <PixelUsersGuildIcon className="w-5 h-5 text-[#9AA4B2]" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#F3F4F6] truncate">
                  {equippedSpec
                    ? `Equipped: ${equippedSpec.name} (${equippedSpec.flavorLabel})`
                    : 'No Sub-Class Specialisation Equipped'}
                </h3>
                <p className="text-xs text-[#9AA4B2]">
                  {equippedSpec
                    ? `${equippedSpec.passiveName}: ${equippedSpec.passiveDescription}`
                    : 'Universal orders equippable onto any primary class. Click any card below to inspect skills & unlock.'}
                </p>
              </div>
            </div>

            {equippedSpec && (
              <button
                type="button"
                onClick={() => onEquipSpecialisation(null)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1A202D] hover:bg-[#252E42] border border-white/15 text-xs font-semibold text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>Unequip</span>
              </button>
            )}
          </div>

          {/* Bracket & Playstyle Filters */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {BRACKET_ORDER.map((bId) => {
                const meta = SPECIALISATION_BRACKET_META[bId];
                const isActive = bracketFilter === bId;
                const minBracketTier =
                  bId === 'T1' ? 1 : bId === 'T3' ? 3 : bId === 'T5' ? 5 : bId === 'T7' ? 7 : 9;
                const specsInBracket = SPECIALISATIONS.filter((s) => s.bracket === bId);
                const unlockedInBracket = specsInBracket.filter((s) => unlockedSpecSet.has(s.id)).length;
                return (
                  <button
                    key={bId}
                    type="button"
                    onClick={() => setBracketFilter(bId)}
                    className={`min-h-[48px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#241936] border-[#C084FC] text-[#F3E8FF]'
                        : 'bg-[#0C1018] border-white/10 text-[#C8D0DC] hover:border-[#C084FC]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-bold">
                      <span>{meta.shortLabel}</span>
                      <span className="font-mono text-[10px] text-[#D8B4FE]">
                        {unlockedInBracket}/{meta.count}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-mono text-[#9AA4B2] mt-0.5">
                      {hero.tier >= minBracketTier ? `Tier ${minBracketTier}+` : `Locked T${minBracketTier}+`}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setBracketFilter('ALL')}
                className={`min-h-[48px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  bracketFilter === 'ALL'
                    ? 'bg-[#241936] border-[#C084FC] text-[#F3E8FF]'
                    : 'bg-[#0C1018] border-white/10 text-[#C8D0DC] hover:border-[#C084FC]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span>All Specs</span>
                  <span className="font-mono text-[10px] text-[#D8B4FE]">
                    {unlockedSpecCount}/{SPECIALISATIONS.length}
                  </span>
                </div>
                <p className="text-[10.5px] font-mono text-[#9AA4B2] mt-0.5">Full Roster</p>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[#8892A0] mr-1">Flavor:</span>
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'warrior', label: 'Warrior' },
                  { id: 'mage', label: 'Omnimancer' },
                  { id: 'rogue', label: 'Rogue' },
                  { id: 'warden', label: 'Warden' },
                  { id: 'shadowmancer', label: 'Shadowmancer' },
                  { id: 'monk', label: 'Monk' },
                  { id: 'sword_dancer', label: 'Sword-Dancer' },
                  { id: 'blood_mage', label: 'Blood Mage' },
                  { id: 'hybrid', label: 'Hybrid' },
                ] as { id: PlaystyleFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPlaystyleFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    playstyleFilter === f.id
                      ? 'bg-[#C084FC]/20 border-[#C084FC] text-[#F3E8FF]'
                      : 'bg-[#141822] border-white/10 text-[#9AA4B2] hover:text-[#F3F4F6]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Specialisations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredSpecialisations.map((spec) => {
              const isUnlocked = unlockedSpecSet.has(spec.id);
              const isEquipped = equippedSpec?.id === spec.id;
              const meetsTier = hero.tier >= spec.minTier;
              const canAfford = playerSouls >= spec.soulCost;
              const canUnlockNow = !isUnlocked && meetsTier && canAfford;
              const canEquipNow = isUnlocked && meetsTier;

              return (
                <article
                  key={spec.id}
                  onClick={() => {
                    soundFx.playUiConfirm();
                    setModalSpecId(spec.id);
                  }}
                  className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                    isEquipped
                      ? 'bg-[#191528] border-2 border-[#C084FC]'
                      : isUnlocked
                        ? 'bg-[#141926] border-[#D4A24C]/55 hover:border-[#FEF08A]'
                        : canUnlockNow
                          ? 'bg-[#121622] border-[#C084FC]/50 hover:border-[#E9D5FF]'
                          : 'bg-[#0C1018] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="relative w-16 h-16 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                      <PixelSprite
                        sprite={spec.sprite}
                        size={54}
                        showAura={isUnlocked && spec.minTier >= 5}
                        showSparkles={isUnlocked && spec.minTier >= 8}
                        className={isUnlocked ? '' : 'grayscale opacity-50'}
                      />
                      {!isUnlocked && (
                        <PixelLockPadlockIcon className="w-3.5 h-3.5 absolute bottom-1 right-1" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h4 className="text-sm font-bold text-[#F3F4F6] leading-snug">{spec.name}</h4>
                        {onOpenEncyclopaedia && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenEncyclopaedia({
                                tab: 'classes',
                                specId: spec.id,
                              });
                            }}
                            title={`Open ${spec.name} book entry`}
                            aria-label={`Open ${spec.name} book entry`}
                            className="w-6 h-6 rounded bg-[#0B0E14] hover:bg-[#19202E] border border-white/15 text-[#9AA4B2] hover:text-[#C084FC] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            <PixelEncyclopaediaIcon className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] font-mono" style={{ color: spec.accentHex }}>
                        {spec.flavorLabel}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#C8D0DC]">
                        <span className={meetsTier ? 'text-emerald-300' : 'text-rose-300/90'}>
                          Tier {spec.minTier}+
                        </span>
                        <span className="text-white/25">·</span>
                        <span className="inline-flex items-center gap-1 text-[#E9D5FF]">
                          <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                          {spec.soulCost.toLocaleString()} Souls
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-mono text-[#9AA4B2]">
                      {isEquipped
                        ? 'Equipped'
                        : isUnlocked
                          ? canEquipNow
                            ? 'Unlocked'
                            : `Requires T${spec.minTier}`
                          : canUnlockNow
                            ? 'Ready to Unlock'
                            : 'Click for Card'}
                    </span>

                    {isUnlocked ? (
                      <button
                        type="button"
                        disabled={!canEquipNow && !isEquipped}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEquipSpecialisation(isEquipped ? null : spec.id);
                        }}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          isEquipped
                            ? 'bg-[#C084FC] border-[#F3E8FF] text-[#0B0E14]'
                            : canEquipNow
                              ? 'bg-[#D4A24C] hover:bg-[#E5B65C] border-[#FEF08A] text-[#0B0E14]'
                              : 'bg-[#141822] border-white/10 text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? 'Unequip' : canEquipNow ? 'Equip' : `Tier ${spec.minTier} Req`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canUnlockNow}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUnlockSpecialisation(spec.id);
                        }}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border inline-flex items-center gap-1 ${
                          canUnlockNow
                            ? 'bg-[#3A2552] hover:bg-[#4D306E] border-[#C084FC] text-[#F3E8FF] cursor-pointer'
                            : 'bg-[#141822] border-white/10 text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {canUnlockNow ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{canUnlockNow ? 'Unlock' : !meetsTier ? `T${spec.minTier}+` : `${spec.soulCost.toLocaleString()}`}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Collectible Class Card Modal (Opened when clicking any Class) */}
      {selectedModalMilestone && (() => {
        const m = selectedModalMilestone;
        const entry = classEntriesById.get(`${selectedLineage}_t${m.tier}`);
        if (!entry) return null;

        const isUnlocked = unlockedSet.has(m.milestoneId);
        const isBloodMageStarterGate = m.milestoneId === 'blood_mage_7' && !isUnlocked;
        const meetsLevelReq = hero.level >= m.levelReq;
        const meetsBloodMageRootReq =
          selectedLineage !== 'blood_mage' || m.tier === 7 || isBloodMageUnlocked;
        const canAfford = playerSouls >= m.soulCost;
        const canUnlockNow =
          !isUnlocked &&
          !isBloodMageStarterGate &&
          meetsBloodMageRootReq &&
          meetsLevelReq &&
          canAfford;

        const subSpriteKey = getArchetypeTierSpriteKey(selectedLineage, m.tier) as SpriteKey;
        const isWearingLook =
          isUnlocked &&
          (hero.equippedSpriteSkin === subSpriteKey ||
            (isSelectedActive &&
              hero.equippedSpriteSkin === 'class_default' &&
              activeLineageProgress.maxTier === m.tier));

        const cardData = buildClassCardData(entry, {
          isLocked: !isUnlocked,
        });

        let primaryActionLabel: string | undefined;
        let onPrimaryAction: (() => void) | undefined;
        let lockedBannerMessage: string | null = null;

        if (isUnlocked) {
          if (!isSelectedActive && isSelectedLineageUnlocked) {
            primaryActionLabel = `Switch to ${ARCH_SHORT_LABELS[selectedLineage]}`;
            onPrimaryAction = () => {
              onChangeArchetype(selectedLineage);
              setModalClassMilestoneId(null);
            };
          } else if (onEquipSpriteSkin && !isWearingLook) {
            primaryActionLabel = `Wear T${m.tier} Look`;
            onPrimaryAction = () => {
              onEquipSpriteSkin(subSpriteKey as HeroSpriteSkinId);
              setModalClassMilestoneId(null);
            };
          }
        } else if (canUnlockNow) {
          primaryActionLabel =
            m.soulCost === 0
              ? `Unlock ${m.name} (Free)`
              : `Unlock ${m.name} (${m.soulCost.toLocaleString()} Souls)`;
          onPrimaryAction = () => {
            onUnlockSubClass(m.milestoneId, m.soulCost);
          };
        } else if (isBloodMageStarterGate) {
          lockedBannerMessage = `Locked: Complete Abraham Van Helsing's Tier 7 Crimson Covenant quest in Carpathia (${VAN_HELSING_POS_LABEL}) to awaken Blood Mage.`;
        } else if (!meetsBloodMageRootReq) {
          lockedBannerMessage = 'Complete the Blood Mage Tier 7 Van Helsing quest before unlocking higher Blood Mage iterations.';
        } else if (!meetsLevelReq) {
          lockedBannerMessage = `Requires Hero Level ${m.levelReq}+ (Currently Level ${hero.level}).`;
        } else if (!canAfford) {
          lockedBannerMessage = `Needs ${m.soulCost.toLocaleString()} Souls (${(m.soulCost - playerSouls).toLocaleString()} more needed).`;
        }

        const total = milestones.length;
        return (
          <EncyclopaediaCardModal
            card={cardData}
            onClose={() => setModalClassMilestoneId(null)}
            positionLabel={`${selectedModalMilestoneIndex + 1} / ${total}`}
            onPrev={
              total > 1
                ? () =>
                    setModalClassMilestoneId(
                      milestones[(selectedModalMilestoneIndex - 1 + total) % total].milestoneId
                    )
                : undefined
            }
            onNext={
              total > 1
                ? () =>
                    setModalClassMilestoneId(
                      milestones[(selectedModalMilestoneIndex + 1) % total].milestoneId
                    )
                : undefined
            }
            primaryActionLabel={primaryActionLabel}
            onPrimaryAction={onPrimaryAction}
            lockedBannerMessage={lockedBannerMessage}
          />
        );
      })()}

      {/* Collectible Specialisation Card Modal (Opened when clicking any Specialisation) */}
      {selectedModalSpec && (() => {
        const spec = selectedModalSpec;
        const isUnlocked = unlockedSpecSet.has(spec.id);
        const isEquipped = equippedSpec?.id === spec.id;
        const meetsTier = hero.tier >= spec.minTier;
        const canAfford = playerSouls >= spec.soulCost;
        const canUnlockNow = !isUnlocked && meetsTier && canAfford;

        const cardData = buildSpecialisationCardData(spec);
        let primaryActionLabel: string | undefined;
        let onPrimaryAction: (() => void) | undefined;
        let lockedBannerMessage: string | null = null;

        if (isUnlocked) {
          if (isEquipped) {
            primaryActionLabel = 'Unequip Sub-Class';
            onPrimaryAction = () => {
              onEquipSpecialisation(null);
              setModalSpecId(null);
            };
          } else if (meetsTier) {
            primaryActionLabel = `Equip ${spec.name}`;
            onPrimaryAction = () => {
              onEquipSpecialisation(spec.id);
              setModalSpecId(null);
            };
          } else {
            lockedBannerMessage = `Requires Hero Tier ${spec.minTier}+ to equip.`;
          }
        } else if (canUnlockNow) {
          primaryActionLabel = `Unlock ${spec.name} (${spec.soulCost.toLocaleString()} Souls)`;
          onPrimaryAction = () => {
            onUnlockSpecialisation(spec.id);
          };
        } else if (!meetsTier) {
          lockedBannerMessage = `Requires Hero Tier ${spec.minTier}+ (Currently Tier ${hero.tier}).`;
        } else {
          lockedBannerMessage = `Needs ${spec.soulCost.toLocaleString()} Souls (${(spec.soulCost - playerSouls).toLocaleString()} more needed).`;
        }

        const total = filteredSpecialisations.length;
        return (
          <EncyclopaediaCardModal
            card={cardData}
            onClose={() => setModalSpecId(null)}
            positionLabel={`${selectedModalSpecIndex + 1} / ${total}`}
            onPrev={
              total > 1
                ? () =>
                    setModalSpecId(
                      filteredSpecialisations[(selectedModalSpecIndex - 1 + total) % total].id
                    )
                : undefined
            }
            onNext={
              total > 1
                ? () =>
                    setModalSpecId(
                      filteredSpecialisations[(selectedModalSpecIndex + 1) % total].id
                    )
                : undefined
            }
            primaryActionLabel={primaryActionLabel}
            onPrimaryAction={onPrimaryAction}
            lockedBannerMessage={lockedBannerMessage}
          />
        );
      })()}
    </div>
  );
});
