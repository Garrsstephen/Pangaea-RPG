import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, RotateCw } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../data/achievementData';
import { AnimState, Direction4 } from '../data/artSpecData';
import { ARCHETYPE_TREES, ArchetypeId } from '../data/classData';
import {
  CROWN_ACCESSORIES_CATALOG,
  DUELIST_COSMETIC_SKINS,
  GREECE_COSMETIC_SKINS,
  PEDDLER_COSMETIC_SKINS,
  ENDGAME_COSMETIC_SKINS,
  STORE_EXCLUSIVE_SKINS,
  formatSkinDisplayName,
  getLineageSkinEntries,
  REGALIA_SKINS_T6_TO_T10,
} from '../data/wardrobeData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { useSpriteAnimation } from '../hooks/useSpriteAnimation';
import { CrownAccessoryId, HeroBuildState, HeroSpriteSkinId } from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import { getPurchasedArchetypeTier, SpriteManager } from '../utils/SpriteManager';
import { buildCrownAuraCardData, buildSkinCardData } from '../utils/hubCardBuilders';
import { CardGemTheme, EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelCrownIcon,
  PixelLockPadlockIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { VfxAuraPreview } from './VfxAuraPreview';

interface AppearanceViewProps {
  hero: HeroBuildState;
  onEquipSpriteSkin: (skinId: HeroSpriteSkinId) => void;
  onEquipCrownAccessory: (crownId: CrownAccessoryId) => void;
}

type WardrobeSubTab = 'class_regalia' | 'special_skins' | 'vfx_auras';
type SpecialSkinCategory = 'all' | 'store_exclusives' | 'mythic_regalia' | 'duelist' | 'greece' | 'peddler' | 'achievements';

interface WardrobeCardModalState {
  card: EncyclopaediaCardData;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

interface NormalizedSpecialSkin {
  skinId: HeroSpriteSkinId;
  name: string;
  subtitle: string;
  tier: number;
  category: Exclude<SpecialSkinCategory, 'all'>;
  categoryLabel: string;
  gemTheme: CardGemTheme;
  accentHex: string;
  unlocked: boolean;
  equipped: boolean;
  requirementLabel: string;
  progressText: string;
}

const LINEAGE_TABS: { id: ArchetypeId; label: string }[] = [
  { id: 'warrior', label: 'Warrior' },
  { id: 'mage', label: 'Omnimancer' },
  { id: 'rogue', label: 'Rogue' },
  { id: 'warden', label: 'Warden' },
  { id: 'shadowmancer', label: 'Shadowmancer' },
  { id: 'monk', label: 'Monk' },
  { id: 'sword_dancer', label: 'Sword-Dancer' },
  { id: 'blood_mage', label: 'Blood Mage' },
];

const ANIM_STATES: { id: AnimState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'attack', label: 'Strike' },
];

const DIRECTIONS: { id: Direction4; label: string }[] = [
  { id: 'down', label: 'Front' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'up', label: 'Back' },
];

const SPECIAL_CATEGORY_TABS: { id: SpecialSkinCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'store_exclusives', label: 'Store Exclusives' },
  { id: 'mythic_regalia', label: 'Mythic Regalia' },
  { id: 'duelist', label: 'Duelist' },
  { id: 'greece', label: 'Greece' },
  { id: 'peddler', label: 'Peddler & Underworld' },
  { id: 'achievements', label: 'Achievements' },
];

export function AppearanceView({
  hero,
  onEquipSpriteSkin,
  onEquipCrownAccessory,
}: AppearanceViewProps) {
  const [subTab, setSubTab] = useState<WardrobeSubTab>('class_regalia');
  const [specialCategory, setSpecialCategory] = useState<SpecialSkinCategory>('all');
  const [previewArch, setPreviewArch] = useState<ArchetypeId>(hero.archetype);
  const [animState, setAnimState] = useState<AnimState>('idle');
  const [previewDir, setPreviewDir] = useState<Direction4>('down');
  const [inspectedModal, setInspectedModal] = useState<WardrobeCardModalState | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const unlockedAch = useMemo(
    () => new Set(hero.unlockedAchievementIds ?? []),
    [hero.unlockedAchievementIds]
  );
  const unlockedSubs = useMemo(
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

  const purchasedArchetypeTier = getPurchasedArchetypeTier(hero.archetype, hero.unlockedSubClasses);
  const activeSprite = SpriteManager.resolveActiveSprite(hero);
  const activeCrown: CrownAccessoryId = hero.equippedCrownAccessory ?? 'none';
  const effectiveAscId = getEffectiveAscensionId(hero);

  const { renderCanvas } = useSpriteAnimation({
    archetype: hero.archetype,
    equippedSpriteSkin: hero.equippedSpriteSkin,
    equippedCrownAccessory: activeCrown,
    ascensionId: effectiveAscId,
    druidForm: hero.druidForm,
    equippedSpecialisationId: hero.equippedSpecialisationId,
    unlockedSpecialisationIds: hero.unlockedSpecialisationIds,
    unlockedSubClasses: hero.unlockedSubClasses,
    tier: hero.tier,
    defaultDir: previewDir,
    defaultState: animState,
    intervalMs: 170,
  });

  useEffect(() => {
    renderCanvas(animCanvasRef.current, previewDir, animState, 3);
  }, [renderCanvas, previewDir, animState]);

  const classSkins = useMemo(() => getLineageSkinEntries(previewArch), [previewArch]);

  const activeCrownMeta = useMemo(
    () => CROWN_ACCESSORIES_CATALOG.find((c) => c.id === activeCrown),
    [activeCrown]
  );

  const allSpecialSkins = useMemo<NormalizedSpecialSkin[]>(() => {
    const list: NormalizedSpecialSkin[] = [];

    for (const s of STORE_EXCLUSIVE_SKINS) {
      list.push({
        skinId: s.skinId,
        name: s.name,
        subtitle: s.subtitle,
        tier: s.tier,
        category: 'store_exclusives',
        categoryLabel: 'Pangaea Store',
        gemTheme: 'rosegold',
        accentHex: '#F59E0B',
        unlocked: s.checkUnlocked(hero),
        equipped: hero.equippedSpriteSkin === s.skinId,
        requirementLabel: s.unlockRequirementLabel,
        progressText: s.progressText(hero),
      });
    }

    for (const r of REGALIA_SKINS_T6_TO_T10) {
      list.push({
        skinId: r.skinId,
        name: r.name,
        subtitle: r.subtitle,
        tier: r.tier,
        category: 'mythic_regalia',
        categoryLabel: 'Mythic Regalia',
        gemTheme: 'astral',
        accentHex: '#38BDF8',
        unlocked: r.checkUnlocked(hero),
        equipped: hero.equippedSpriteSkin === r.skinId,
        requirementLabel: r.unlockRequirementLabel,
        progressText: r.progressText(hero),
      });
    }

    for (const s of DUELIST_COSMETIC_SKINS) {
      list.push({
        skinId: s.skinId,
        name: s.name,
        subtitle: s.subtitle,
        tier: s.tier,
        category: 'duelist',
        categoryLabel: 'Duelist Garb',
        gemTheme: 'emerald',
        accentHex: '#34D399',
        unlocked: s.checkUnlocked(hero),
        equipped: hero.equippedSpriteSkin === s.skinId,
        requirementLabel: s.unlockRequirementLabel,
        progressText: s.progressText(hero),
      });
    }

    for (const s of GREECE_COSMETIC_SKINS) {
      list.push({
        skinId: s.skinId,
        name: s.name,
        subtitle: s.subtitle,
        tier: s.tier,
        category: 'greece',
        categoryLabel: 'Atlantis',
        gemTheme: 'fire',
        accentHex: '#FBBF24',
        unlocked: s.checkUnlocked(hero),
        equipped: hero.equippedSpriteSkin === s.skinId,
        requirementLabel: s.unlockRequirementLabel,
        progressText: s.progressText(hero),
      });
    }

    for (const s of [...PEDDLER_COSMETIC_SKINS, ...ENDGAME_COSMETIC_SKINS]) {
      list.push({
        skinId: s.skinId,
        name: s.name,
        subtitle: s.subtitle,
        tier: s.tier,
        category: 'peddler',
        categoryLabel: s.skinId.startsWith('peddler_') ? 'Wandering Peddler' : 'Underworld Endgame',
        gemTheme: 'curse',
        accentHex: '#C084FC',
        unlocked: s.checkUnlocked(hero),
        equipped: hero.equippedSpriteSkin === s.skinId,
        requirementLabel: s.unlockRequirementLabel,
        progressText: s.progressText(hero),
      });
    }

    for (const ach of ACHIEVEMENTS_CATALOG) {
      const unlocked = unlockedAch.has(ach.id);
      const summary = ach
        .getProgress(hero)
        .map((p) => `${p.label}: ${Math.min(p.current, p.target)}/${p.target}`)
        .join(' · ');
      list.push({
        skinId: ach.spriteId,
        name: ach.spriteName,
        subtitle: `${ach.title} (${ach.spriteOrigin})`,
        tier: 10,
        category: 'achievements',
        categoryLabel: 'Achievement Avatar',
        gemTheme: 'rosegold',
        accentHex: '#F59E0B',
        unlocked,
        equipped: hero.equippedSpriteSkin === ach.spriteId,
        requirementLabel: ach.description,
        progressText: summary,
      });
    }

    return list;
  }, [hero, unlockedAch]);

  const filteredSpecialSkins = useMemo(
    () =>
      specialCategory === 'all'
        ? allSpecialSkins
        : allSpecialSkins.filter((s) => s.category === specialCategory),
    [allSpecialSkins, specialCategory]
  );

  const cycleDirection = () => {
    const idx = DIRECTIONS.findIndex((d) => d.id === previewDir);
    const next = DIRECTIONS[(idx + 1) % DIRECTIONS.length];
    setPreviewDir(next.id);
  };

  return (
    <div className="space-y-4">
      {/* Interactive Animated 64-Bit Hero Preview Stage */}
      <div className="bg-[#231E20] border border-[#D4A24C]/45 rounded-2xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-center shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center gap-2">
            <div className="w-[104px] h-[104px] rounded-xl bg-[radial-gradient(circle_at_center,#2D2628_0%,#131011_80%)] border border-[#D4A24C]/55 flex items-center justify-center shadow-inner relative">
              <canvas
                ref={animCanvasRef}
                width={100}
                height={100}
                className="pixelated"
                style={{ imageRendering: 'pixelated' }}
                aria-label="Animated hero preview"
              />
              <span className="absolute bottom-1 right-1.5 text-[9px] font-mono uppercase text-[#B5AAA4]">
                {animState}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {ANIM_STATES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setAnimState(st.id)}
                  className={`px-2 py-1 rounded text-[10px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                    animState === st.id
                      ? 'rpg-btn-sage font-bold'
                      : 'bg-[#151213] border-white/15 text-[#B5AAA4] hover:text-[#F5F1ED]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              <button
                type="button"
                onClick={cycleDirection}
                title="Rotate hero facing"
                className="px-2 py-1 rounded text-[10px] font-mono border bg-[#151213] border-white/15 text-[#93C5FD] hover:border-[#93C5FD]/50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-3 h-3" />
                <span>{DIRECTIONS.find((d) => d.id === previewDir)?.label}</span>
              </button>
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center gap-1.5">
            <div className="w-[80px] h-[80px] rounded-xl bg-[#161213] border border-white/12 flex items-center justify-center">
              <PixelSprite
                sprite={activeSprite as SpriteKey}
                size={64}
                crownAccessory={activeCrown}
                ascensionId={effectiveAscId}
                druidForm={hero.druidForm}
                hpRatio={hero.hp / Math.max(1, hero.maxHp)}
                showAura={purchasedArchetypeTier >= 3 || hero.equippedSpriteSkin !== 'class_default' || Boolean(effectiveAscId)}
                showSparkles={purchasedArchetypeTier >= 6 || hero.equippedSpriteSkin.startsWith('regalia_')}
              />
            </div>
            <span className="text-[10px] font-mono text-[#A69C96]">Arena / Map</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C] flex items-center gap-1.5">
              <Play className="w-3 h-3" />
              Active Wardrobe · {ARCHETYPE_TREES[hero.archetype].title} (T{purchasedArchetypeTier})
            </p>
            <h3 className="text-base sm:text-lg font-bold text-[#F3F4F6] leading-snug break-words">
              {formatSkinDisplayName(hero.equippedSpriteSkin)}
            </h3>
            <p className="text-xs font-mono text-[#7DD3FC] leading-snug break-words">
              VFX Aura: {activeCrownMeta ? activeCrownMeta.name : 'None'}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0">
            <button
              type="button"
              disabled={hero.equippedSpriteSkin === 'class_default'}
              onClick={() => onEquipSpriteSkin('class_default')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                hero.equippedSpriteSkin === 'class_default'
                  ? 'bg-[#0D1017] border-white/10 text-[#64748B] cursor-default'
                  : 'bg-[#1D2536] hover:bg-[#27324A] border-[#D4A24C]/45 text-[#F6E2B3] cursor-pointer'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {hero.equippedSpriteSkin === 'class_default' ? 'Auto Tier Active' : 'Reset Auto Tier'}
              </span>
            </button>

            {activeCrown !== 'none' && (
              <button
                type="button"
                onClick={() => onEquipCrownAccessory('none')}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[#0D1017] hover:bg-[#19202F] border border-white/15 text-[11px] font-mono text-[#CBD5E1] cursor-pointer whitespace-nowrap"
              >
                Remove VFX Aura
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Menu Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('class_regalia')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'class_regalia'
              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          <PixelXpSparkleIcon className="w-3.5 h-3.5" />
          <span>Class Regalia</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('special_skins')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'special_skins'
              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#E0F2FE]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          <PixelCrownIcon className="w-3.5 h-3.5" />
          <span>Special &amp; Raid Skins ({allSpecialSkins.filter((s) => s.unlocked).length}/{allSpecialSkins.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('vfx_auras')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'vfx_auras'
              ? 'bg-[#C084FC]/15 border-[#C084FC]/60 text-[#F3E8FF]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          <PixelXpSparkleIcon className="w-3.5 h-3.5" />
          <span>VFX Auras ({CROWN_ACCESSORIES_CATALOG.filter((c) => c.checkUnlocked(hero)).length}/{CROWN_ACCESSORIES_CATALOG.length})</span>
        </button>
      </div>

      {/* Sub-Menu 1: Class Tier Regalia */}
      {subTab === 'class_regalia' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {LINEAGE_TABS.map((tab) => {
              const active = previewArch === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewArch(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14]'
                      : 'bg-[#0C1018] border-white/10 text-[#9AA4B2] hover:text-[#F3F4F6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {classSkins.map((skin) => {
              const unlocked = unlockedSubs.has(skin.milestoneId);
              const canEquipForCurrentClass = previewArch === hero.archetype;
              const isSelected = hero.equippedSpriteSkin === skin.skinId;
              const archTitle = ARCHETYPE_TREES[previewArch].title;

              const openClassSkinCard = () => {
                setInspectedModal({
                  card: buildSkinCardData({
                    skinId: skin.skinId,
                    title: skin.title,
                    subtitle: `${archTitle} Tier ${skin.tier} Class Regalia`,
                    tier: skin.tier,
                    gemTheme: skin.tier >= 7 ? 'astral' : 'rosegold',
                    unlocked,
                    active: isSelected,
                    requirementLabel: `Purchase ${skin.title} (Tier ${skin.tier}) with Souls in ${archTitle}`,
                    progressText: unlocked
                      ? canEquipForCurrentClass
                        ? 'Unlocked and ready to wear'
                        : `Unlocked · Switch class to ${archTitle} to equip`
                      : `Locked · Purchase Tier ${skin.tier} with Souls in Classes & Spec`,
                    categoryLabel: 'Class Regalia',
                  }),
                  primaryActionLabel:
                    unlocked && canEquipForCurrentClass
                      ? isSelected
                        ? 'Reset Auto Tier'
                        : 'Wear Regalia'
                      : undefined,
                  onPrimaryAction:
                    unlocked && canEquipForCurrentClass
                      ? () => {
                          onEquipSpriteSkin(isSelected ? 'class_default' : skin.skinId);
                          setInspectedModal(null);
                        }
                      : undefined,
                });
              };

              return (
                <div
                  key={skin.skinId}
                  role="button"
                  tabIndex={0}
                  onClick={openClassSkinCard}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openClassSkinCard();
                    }
                  }}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#2E2729] border-2 border-[#D4A24C] shadow-md'
                      : unlocked
                        ? 'bg-[#262022] border-white/12 hover:border-[#D4A24C]/70'
                        : 'bg-[#151213] border-white/8 opacity-75 hover:border-white/25'
                  }`}
                >
                  <div className="relative w-14 h-14 rounded-lg bg-[#1A1516] border border-white/10 flex items-center justify-center">
                    <PixelSprite
                      sprite={skin.skinId as SpriteKey}
                      size={48}
                      showAura={unlocked && skin.tier >= 5}
                      showSparkles={unlocked && skin.tier >= 7}
                      className={unlocked ? '' : 'grayscale opacity-45'}
                    />
                    {!unlocked && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded bg-[#1D181A] border border-[#D4A24C]/60 flex items-center justify-center">
                        <PixelLockPadlockIcon className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 w-full space-y-0.5">
                    <p className="text-[10px] font-mono tabular-nums text-[#D4A24C]">
                      Tier {skin.tier} {isSelected ? '· Active' : ''}
                    </p>
                    <p className="text-xs font-semibold text-[#F2EDE8] leading-snug break-words">{skin.title}</p>
                  </div>

                  {unlocked && canEquipForCurrentClass && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEquipSpriteSkin(isSelected ? 'class_default' : skin.skinId);
                      }}
                      className={`w-full min-h-[28px] px-2 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14]'
                          : 'bg-[#151213] hover:bg-[#1E1A1C] border-[#D4A24C]/45 text-[#F6E2B3]'
                      }`}
                    >
                      {isSelected ? 'Wearing' : 'Wear'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sub-Menu 2: Special & Raid Skins */}
      {subTab === 'special_skins' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {SPECIAL_CATEGORY_TABS.map((cat) => {
              const active = specialCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSpecialCategory(cat.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]/70 text-[#E0F2FE]'
                      : 'bg-[#0C1018] border-white/10 text-[#9AA4B2] hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredSpecialSkins.map((skin) => {
              const openSpecialSkinCard = () => {
                setInspectedModal({
                  card: buildSkinCardData({
                    skinId: skin.skinId,
                    title: skin.name,
                    subtitle: skin.subtitle,
                    tier: skin.tier,
                    gemTheme: skin.gemTheme,
                    unlocked: skin.unlocked,
                    active: skin.equipped,
                    requirementLabel: skin.requirementLabel,
                    progressText: skin.progressText,
                    categoryLabel: skin.categoryLabel,
                  }),
                  primaryActionLabel: skin.unlocked
                    ? skin.equipped
                      ? 'Reset Auto Tier'
                      : 'Wear Regalia'
                    : undefined,
                  onPrimaryAction: skin.unlocked
                    ? () => {
                        onEquipSpriteSkin(skin.equipped ? 'class_default' : skin.skinId);
                        setInspectedModal(null);
                      }
                    : undefined,
                });
              };

              return (
                <div
                  key={skin.skinId}
                  role="button"
                  tabIndex={0}
                  onClick={openSpecialSkinCard}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openSpecialSkinCard();
                    }
                  }}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                    skin.equipped
                      ? 'bg-[#252126] border-2 border-[#D4A24C]'
                      : skin.unlocked
                        ? 'bg-[#18171C] border-white/15 hover:border-[#D4A24C]/70'
                        : 'bg-[#111217] border-white/8 opacity-75 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-12 h-12 rounded-lg bg-[#0B0D12] border border-white/12 flex items-center justify-center shrink-0">
                      <PixelSprite
                        sprite={skin.skinId as SpriteKey}
                        size={42}
                        showAura={skin.unlocked}
                        showSparkles={skin.unlocked && skin.tier >= 7}
                        className={skin.unlocked ? '' : 'grayscale opacity-45'}
                      />
                      {!skin.unlocked && (
                        <PixelLockPadlockIcon className="w-3 h-3 absolute bottom-0.5 right-0.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono tabular-nums truncate" style={{ color: skin.accentHex }}>
                        T{skin.tier} · {skin.categoryLabel}
                      </p>
                      <h5 className="text-xs font-bold text-[#F3F4F6] leading-snug break-words">{skin.name}</h5>
                    </div>
                  </div>

                  {skin.unlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEquipSpriteSkin(skin.equipped ? 'class_default' : skin.skinId);
                      }}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold border shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                        skin.equipped
                          ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14]'
                          : 'bg-[#0D1017] hover:bg-[#19202F] border-white/20 text-[#F6E2B3]'
                      }`}
                    >
                      {skin.equipped ? 'Wearing' : 'Wear'}
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-[#64748B] inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                      <PixelLockPadlockIcon className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sub-Menu 3: VFX Auras */}
      {subTab === 'vfx_auras' && (
        <section className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CROWN_ACCESSORIES_CATALOG.map((crown) => {
              const unlocked = crown.checkUnlocked(hero);
              const equipped = activeCrown === crown.id;
              const progressStr = crown.progressText(hero);

              const openAuraCard = () => {
                setInspectedModal({
                  card: buildCrownAuraCardData({
                    aura: crown,
                    unlocked,
                    active: equipped,
                    progressText: progressStr,
                  }),
                  primaryActionLabel: unlocked
                    ? equipped
                      ? 'Remove Aura'
                      : 'Equip Aura'
                    : undefined,
                  onPrimaryAction: unlocked
                    ? () => {
                        onEquipCrownAccessory(equipped ? 'none' : crown.id);
                        setInspectedModal(null);
                      }
                    : undefined,
                });
              };

              return (
                <div
                  key={crown.id}
                  role="button"
                  tabIndex={0}
                  onClick={openAuraCard}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openAuraCard();
                    }
                  }}
                  className={`rounded-xl p-3 border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                    equipped
                      ? 'bg-[#1D2434] border-2 border-[#D4A24C]'
                      : unlocked
                        ? 'bg-[#141822] border-[#D4A24C]/45 hover:border-[#D4A24C]'
                        : 'bg-[#0C1018] border-white/10 opacity-75 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-11 h-11 rounded-lg bg-[#080B10] border border-white/15 flex items-center justify-center shrink-0">
                      <VfxAuraPreview auraId={crown.id} size={38} unlocked={unlocked} />
                      {!unlocked && (
                        <PixelLockPadlockIcon className="w-3 h-3 absolute bottom-0.5 right-0.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono tabular-nums font-bold" style={{ color: crown.accentHex }}>
                        Tier {crown.tier} {equipped ? '· Active' : ''}
                      </p>
                      <p className="text-xs font-bold text-[#F3F4F6] leading-snug break-words">{crown.name}</p>
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEquipCrownAccessory(equipped ? 'none' : crown.id);
                      }}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold border shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                        equipped
                          ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14]'
                          : 'bg-[#0D1017] hover:bg-[#19202F] border-[#D4A24C]/50 text-[#F6E2B3]'
                      }`}
                    >
                      {equipped ? 'Equipped' : 'Equip'}
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-[#64748B] shrink-0 inline-flex items-center gap-1 whitespace-nowrap">
                      <PixelLockPadlockIcon className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {inspectedModal && (
        <EncyclopaediaCardModal
          card={inspectedModal.card}
          primaryActionLabel={inspectedModal.primaryActionLabel}
          onPrimaryAction={inspectedModal.onPrimaryAction}
          onClose={() => setInspectedModal(null)}
        />
      )}
    </div>
  );
}
