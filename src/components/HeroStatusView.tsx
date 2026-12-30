import { memo, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, BookOpen, Maximize2, X } from '@/src/components/LucideIcons';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  ARCHETYPE_TREES,
  getAllArchetypeMilestones,
  getActiveSkillSlotCap,
  getClassManaPotionConfig,
  getMaxUnlockedTier,
} from '../data/classData';
import { formatBuffStatLabel, formatRemainingBuffTime } from '../data/duelistCardData';
import {
  LINEAGE_PROFICIENCIES,
  LINEAGE_THEME_CLASSES,
  getHeroResourceDisplayInfo,
} from '../data/lineageData';
import {
  BASE_CRIT_MULTIPLIER_PCT,
  HeroStatLedgerEntry,
  HeroStatLedgerKey,
  MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT,
  MYTHIC_HYBRID_DAMAGE_CAP_PCT,
  computeHeroStatBreakdown,
  getDualWieldStatInfo,
  RARITY_CONFIG,
} from '../data/lootData';
import { PET_TYPE_META, canHeroUsePets, getPetById, getPetDisplayName } from '../data/petData';
import {
  SPECIALISATION_BRACKET_META,
  getEquippedSpecialisation,
} from '../data/specialisationData';
import { getAscensionDef, getEffectiveAscensionId } from '../data/ascensionData';
import { STAT_HELP_TO_GLOSSARY_ID } from '../data/encyclopediaManualData';
import {
  ALL_LOOM_NODES,
  LOOM_DOMAIN_BY_ID,
  LOOM_EDGES,
  LOOM_NODE_BY_ID,
  LOOM_VIEWBOX_HEIGHT,
  LOOM_VIEWBOX_WIDTH,
  TOTAL_LOOM_MAJOR_STARS,
  TOTAL_LOOM_MINOR_STARS,
  computeAstralLoomBonuses,
  computeAvailableAstralLoomPoints,
  migrateAndSanitizeAstralLoomState,
} from '../data/zodiacAstralLoomData';
import {
  MAX_HERO_LEVEL,
  getHeroTotalCumulativeXp,
  getXpProgressPct,
  getXpRequiredForNextLevel,
} from '../data/worldData';
import { HeroBuildState } from '../types/game';
import {
  buildPetCardData,
  buildSpecialisationCardData,
} from '../utils/encyclopaediaCardBuilders';
import { buildLineageProficiencyCardData } from '../utils/hubCardBuilders';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelAtlasMapIcon,
  PixelBuffAuraIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelHeartVitalIcon,
  PixelLayersDeckIcon,
  PixelPetIcon,
  PixelStygianRiftIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';
import type { PlayerMenuTab } from './PlayerScreenModal';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface HeroStatusViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onUseOverworldPotion: () => void;
  onNavigateTab: (tab: PlayerMenuTab) => void;
  onOpenFullScreenAstralMap?: () => void;
  onOpenDeathsLedger?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type HeroStatusSubTab = 'attributes' | 'loadout' | 'guides';
type LedgerHelpKey = HeroStatLedgerKey | 'experience' | 'next_level';

interface HeroCardModalState {
  card: EncyclopaediaCardData;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  returnLabel?: string;
  onReturn?: () => void;
}

interface StatLedgerRowMeta {
  key: HeroStatLedgerKey;
  label: string;
  scopeHint?: string;
  unit: '' | '%' | 'm';
  valueAccentHex?: string;
  formatValue: (val: number) => string;
  formatBonus: (bonus: number) => string;
  formulaTitle: string;
  formulaBody: string;
  extraNotes?: string[];
}

export const HeroStatusView = memo(function HeroStatusView({
  hero,
  forgeEndgame,
  onUseOverworldPotion,
  onNavigateTab,
  onOpenFullScreenAstralMap,
  onOpenEncyclopaedia,
}: HeroStatusViewProps) {
  const [subTab, setSubTab] = useState<HeroStatusSubTab>('attributes');
  const [inspectedModal, setInspectedModal] = useState<HeroCardModalState | null>(null);
  const [activeHelpKey, setActiveHelpKey] = useState<LedgerHelpKey | null>(null);
  const openAstralMap = () => {
    if (onOpenFullScreenAstralMap) {
      onOpenFullScreenAstralMap();
    } else {
      onNavigateTab('astral_web');
    }
  };

  const archetypeInfo = ARCHETYPE_TREES[hero.archetype];
  const resourceInfo = useMemo(() => getHeroResourceDisplayInfo(hero), [hero]);
  const manaCfg = getClassManaPotionConfig(hero.archetype);
  const dualWieldInfo = getDualWieldStatInfo(hero);
  const breakdown = useMemo(
    () => computeHeroStatBreakdown(hero, forgeEndgame),
    [hero, forgeEndgame]
  );
  const stats = breakdown.totals;
  const equippedSpec = getEquippedSpecialisation(hero);
  const effectiveAscId = getEffectiveAscensionId(hero);
  const activeAscensionDef = effectiveAscId ? getAscensionDef(effectiveAscId) : undefined;
  const lineage = LINEAGE_PROFICIENCIES[hero.archetype];
  const theme = LINEAGE_THEME_CLASSES[hero.archetype];
  const unlockedSubSet = useMemo(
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
          'exorcist_1',
          'blood_mage_1',
          'skald_1',
        ]
      ),
    [hero.unlockedSubClasses]
  );
  const lineageMilestones = useMemo(() => getAllArchetypeMilestones(hero.archetype), [hero.archetype]);
  const lineageUnlockedCount = useMemo(
    () => lineageMilestones.filter((m) => unlockedSubSet.has(m.milestoneId)).length,
    [lineageMilestones, unlockedSubSet]
  );

  const maxTier = Math.max(
    hero.tier,
    getMaxUnlockedTier(
      hero.unlockedSubClasses ?? [
        'warrior_1',
        'mage_1',
        'rogue_1',
        'warden_1',
        'shadowmancer_1',
        'monk_1',
        'sword_dancer_1',
        'exorcist_1',
        'blood_mage_1',
        'skald_1',
      ]
    )
  );
  const activeSlotCap = getActiveSkillSlotCap(maxTier);

  const xpRequired = getXpRequiredForNextLevel(hero.level);
  const xpPct = getXpProgressPct(hero.level, hero.xp);
  const xpRemaining =
    hero.level >= MAX_HERO_LEVEL ? 0 : Math.max(0, xpRequired - Math.max(0, Math.round(hero.xp)));
  const totalCumulativeXp = getHeroTotalCumulativeXp(hero.level, hero.xp);

  const currentRes =
    hero.archetype === 'blood_mage'
      ? hero.hp
      : Math.max(0, Math.min(stats.maxResource, hero.resource ?? stats.maxResource));

  const activeBuffs = (hero.temporaryDuelistBuffs ?? []).filter((b) => b.remainingSec > 0);
  const heroCanUsePets = canHeroUsePets(hero.archetype);
  const activePet = heroCanUsePets ? getPetById(hero.equippedPetId) : undefined;
  const petRarityStyle = activePet ? RARITY_CONFIG[activePet.rarity] : null;

  useEffect(() => {
    if (!activeHelpKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') setActiveHelpKey(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHelpKey]);

  const combatLedgerRows: StatLedgerRowMeta[] = useMemo(
    () => [
      {
        key: 'hp',
        label: 'HP',
        scopeHint: hero.archetype === 'blood_mage' ? 'Primary Vitality & Casting Pool' : undefined,
        unit: '',
        valueAccentHex: '#E6ECF5',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Maximum Vitality (HP)',
        formulaBody:
          hero.archetype === 'blood_mage'
            ? 'Determines total life pool and Blood Pact spellcasting capacity. Incoming damage first resolves DEF (Physical/Bleed/Poison) or RES (Magic/Elemental/Astral/Curse) mitigation (hard-capped at 65%), then passes through Ward absorption (up to 100% depending on active Ward skill) before spilling into HP.'
            : 'Final life pool protected behind Damage Mitigation and Ward. Incoming hits resolve DEF or RES mitigation first (hard-capped at 65%), then Ward skill/pool absorption (up to 100% depending on the Ward skill), and only remaining spillover reduces HP.',
      },
      {
        key: 'resource',
        label: resourceInfo.uppercaseLabel,
        scopeHint: resourceInfo.usesHpAsResource
          ? 'Spends Max HP instead of Mana'
          : `${resourceInfo.shortUnit} Pool`,
        unit: '',
        valueAccentHex: resourceInfo.accentHex,
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: `${resourceInfo.label} (Primary Class Resource)`,
        formulaBody: resourceInfo.roleSummary,
        extraNotes: [resourceInfo.generationRule],
      },
      {
        key: 'ward',
        label: 'WARD',
        scopeHint: stats.isBerserkerNoWard
          ? 'Forbidden by Berserker Ascension'
          : `RES-Scaled Barrier · Up to 100% Skill Absorb (${stats.wardMitigationStrengthPct}% Strength)`,
        unit: '',
        valueAccentHex: stats.isBerserkerNoWard ? '#FB7185' : '#7DD3FC',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Protective Ward — Resistance-Scaled Barrier (Up to 100% Skill Absorption)',
        formulaBody:
          `Applied AFTER DEF/RES Damage Mitigation (65% cap) and BEFORE HP spillover. Ward support spells scale their barrier gains with Resistance (RES: +0.5% per 1% RES). Active Ward skills absorb up to 100% of post-mitigation damage depending on the skill, and your Ward Pool absorbs remaining damage at ${stats.wardMitigationStrengthPct}% Ward Mitigation Strength.`,
        extraNotes: [
          'Ward Skill Absorption Tiers: Aegis Spark Ward (35%) → Runic Bastion Ward (50%) → Celestial Veil Ward (65%) → Pantheon Bulwark Ward (80%) → Channeled Sanctum Ward (87%) → Channeled Absolute Ward (100%).',
          'Incoming Mitigation Order: 1. DEF/RES + Passives/Guard (65% Hard Cap) → 2. Active Ward Skill (Up to 100%) & Ward Pool → 3. Remaining Spillover to HP.',
        ],
      },
      {
        key: 'atk',
        label: 'ATTACK',
        scopeHint: 'Earth Spells · Stab · Crush · Slash · Poison · Bleed/Venom',
        unit: '',
        valueAccentHex: '#F87171',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Attack Power (ATK) — Physical Damage Scaling & 6-Step Pipeline',
        formulaBody:
          'Primary scaling stat for Physical Skills (Stab, Crush, Slash, Poison), Earth Magic Spells (Magic Spell type scaling with Physical Damage), and Physical DoT statuses (Bleed, Maimed, Venom). Zero Support abilities scale with Physical Damage.',
        extraNotes: [
          'Canonical ATK Scaling Group: Offensive Earth (Magic Spell), Stab, Crush, Slash, Poison + Statuses Bleed (Stab), Maimed (Slash), Venom (Poison). Support: None.',
          'Order: 1. Base ATK → 2. +Flat Damage (weapons, gear, affixes, runes, pets, skill flats) → 3. ×Proficiency (25% default = ×1.25 + weapon/lineage proficiency) → 4. ×Player Buffs (1 Up ×1.15 / 2 Up ×1.30 / 3 Up ×1.50) → 5. ×Target Debuffs (1 Down ×1.10 / 2 Down ×1.20 / 3 Down ×1.35) → 6. ×Debuff Statuses, Element/Weakness & Critical Multiplier.',
          'Standard Weapon Stat Isolation: Bows, Crossbows, Swords, and Daggers grant Attack only (never Magic); Staffs and 1-Handed Wands grant Magic only (never Attack).',
          stats.hybridCappedMythicItems.length > 0
            ? `Mythic Hybrid Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Combined Attack & Magic scaling is capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per offensive stat on equipped hybrid Mythics (${stats.hybridCappedMythicItems.join(', ')}).`
            : `Mythic Hybrid Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Mythic & Ultra-Mythic items may combine Attack & Magic, but each combined offensive stat is capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per item.`,
        ],
      },
      {
        key: 'def',
        label: 'DEFENSE',
        scopeHint: 'Mitigates Physical/Bleed/Poison (65% Cap) · Scales Guard',
        unit: '',
        valueAccentHex: '#F6E2B3',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Defense (DEF) — Physical Mitigation & Guard Support Scaling',
        formulaBody:
          'Strictly mitigates Physical strikes, Bleed/Maimed DoTs, and Poison (Venom) ticks FIRST before Ward, and directly scales Guard & Shielded Physical Support mitigation under a strict 65% hard cap on Damage Mitigation.',
        extraNotes: [
          'Canonical DEF Scaling Group: Support Guard (and Shielded physical defense). Higher DEF increases Guard mitigation toward the 65% Damage Mitigation cap.',
          'Ward applies AFTER this 65%-capped Defense mitigation step and can absorb up to 100% of remaining damage depending on your active Ward skill.',
          'Magic, Elemental (Fire, Water, Storm, Earth, Wind), Astral, and Hex/Curse hits bypass raw DEF and route to Resistance (RES) instead.',
        ],
      },
      {
        key: 'mag',
        label: 'MAGIC',
        scopeHint: 'Fire · Storm · Hex · Astral · Burn · Heal Direct Output',
        unit: '',
        valueAccentHex: '#38BDF8',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Magic Power (MAG) — Spell Damage, Burn & Direct Heal Scaling',
        formulaBody:
          'Scales Offensive Magic Spells (Fire, Storm, Hex, Astral, Water, Wind, Blood), Burn (Fire) DoT damage, Heal direct restorative HP output, 1-Handed Wand & Staff Basic Strikes, and Summon potency through the exact 6-step Outgoing Damage pipeline. (Earth Magic Spells scale with Physical Attack instead.)',
        extraNotes: [
          'Canonical MAG Scaling Group: Offensive Fire, Storm, Hex, Astral · Status Burn (Fire) · Support Heal (Direct Output = Base % Max HP + MAG bonus, then multiplied once by RES restorative potency without double-counting).',
          'Order: 1. Base MAG → 2. +Flat Spell Damage (wands, staffs, gear, affixes, runes, pets, skill flats) → 3. ×Proficiency (25% default = ×1.25 + weapon/lineage proficiency) → 4. ×Player Buffs (1 Up ×1.15 / 2 Up ×1.30 / 3 Up ×1.50) → 5. ×Target Debuffs (1 Down ×1.10 / 2 Down ×1.20 / 3 Down ×1.35) → 6. ×Debuff Statuses, Triad/Elemental Weakness & Critical Multiplier.',
          'Standard Weapon Stat Isolation: 1-Handed Wands and Staffs grant Magic only (never Attack); Bows, Crossbows, Swords, and Daggers grant Attack only (never Magic).',
          stats.hybridCappedMythicItems.length > 0
            ? `Mythic Hybrid Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Combined Attack & Magic scaling is capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per offensive stat on equipped hybrid Mythics (${stats.hybridCappedMythicItems.join(', ')}).`
            : `Mythic Hybrid Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Mythic & Ultra-Mythic items may combine Attack & Magic, but each combined offensive stat is capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per item.`,
        ],
      },
      {
        key: 'res',
        label: 'RESISTANCE',
        scopeHint: 'Mitigates Magic/Elem/Astral/Hex (65% Cap) · Scales Ward & Heal',
        unit: '%',
        valueAccentHex: '#C084FC',
        formatValue: (v) => `${v}%`,
        formatBonus: (b) => `(+${b}%)`,
        formulaTitle: 'Resistance (RES) — Magic Mitigation & Ward / Heal Support Scaling',
        formulaBody:
          'Strictly mitigates Magic, Elemental, Astral, Hex/Curse attacks, and Burn DoTs FIRST before Ward (65% Damage Mitigation cap), and scales Ward barrier gains (+0.5% per 1% RES) plus Heal restorative potency (+0.4% per 1% RES, max +26%).',
        extraNotes: [
          'Canonical RES Scaling Group: Support Ward (+0.5% barrier gain per 1% RES) & Support Heal (bounded ×(1 + min(65, RES) × 0.004) restorative potency multiplier applied cleanly after MAG direct HP output—never double-counted).',
          'Ward applies AFTER this 65%-capped Resistance mitigation step and can absorb up to 100% of remaining damage depending on your active Ward skill.',
          'Pure Physical hits, Bleed/Maimed, and Poison (Venom) route to Defense (DEF) rather than Resistance.',
        ],
      },
      {
        key: 'spd',
        label: 'DEXTERITY / SPEED',
        scopeHint: 'Turn Order · Initiative · Evasion',
        unit: '',
        valueAccentHex: '#34D399',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Dexterity / Speed (SPD)',
        formulaBody:
          'Determines combat turn initiative order, multi-turn tempo advantage over slower foes, natural dodge momentum, and Monk / Sword-Dancer resource scaling.',
      },
      {
        key: 'stancePoise',
        label: 'STANCE POISE',
        scopeHint: 'Guard Stability · 65% Mitigation Cap',
        unit: '',
        valueAccentHex: '#FBBF24',
        formatValue: (v) => v.toLocaleString(),
        formatBonus: (b) => `(+${b.toLocaleString()})`,
        formulaTitle: 'Stance Poise (Guard & Stagger Resistance)',
        formulaBody:
          `Measures defensive footing under heavy boss impacts. Increases resistance to stagger/disruption (currently ${stats.staggerResistPct}% Stagger Resist) and pairs with your active Guard mitigation (${stats.guardMitigationPct}% Guard DMG Reduction, contributing toward the 65% Damage Mitigation cap before Ward).`,
        extraNotes:
          hero.archetype === 'warrior'
            ? ['Distinct from your Warrior Stance Poise combat energy pool shown above.']
            : undefined,
      },
      {
        key: 'crit',
        label: 'CRITICAL HIT CHANCE',
        scopeHint: 'Direct Hits Only · DoT Ticks Cannot Crit',
        unit: '%',
        valueAccentHex: '#FDE047',
        formatValue: (v) => `${v}%`,
        formatBonus: (b) => `(+${b}%)`,
        formulaTitle: 'Critical Hit Chance (Direct Strikes & Skills)',
        formulaBody:
          'Probability that Direct Basic Strikes, Offensive Skills, and Follow-Up hits land as a Critical Hit (capped at 95% passive rate before conditional combat Crit surges). Base class rate is 3% for standard lineages, 5% for Sword-Dancer & Monk, and 7% for Rogue.',
        extraNotes: [
          'Damage-over-Time (DoT) ticks (Burning, Bleeding, Maimed, Poison/Venom) can NEVER critically hit.',
        ],
      },
      {
        key: 'critMult',
        label: 'CRITICAL MULTIPLIER',
        scopeHint: `Base +${stats.baseClassLevelCritMultBonusPct}% / +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% Class & Lv Cap · Direct Crits Only`,
        unit: '%',
        valueAccentHex: '#F59E0B',
        formatValue: (v) => `${v}%`,
        formatBonus: (b) => `(+${b}%)`,
        formulaTitle: 'Critical Damage Multiplier (Step 6 · Base Cap +10%)',
        formulaBody:
          `Applied in Step 6 of the Outgoing Damage pipeline to direct Critical Hits. Starts at ${BASE_CRIT_MULTIPLIER_PCT}% base plus a Class & Character Level bonus strictly capped at +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% (${BASE_CRIT_MULTIPLIER_PCT + MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% Base Max regardless of level).`,
        extraNotes: [
          `Green (+Bonus) displays external Critical Multiplier beyond the +${MAX_BASE_CLASS_LEVEL_CRIT_MULT_BONUS_PCT}% Base Class & Level cap from Gear/Affixes, Astral Web, Stronghold, Realm Shrines (Jupiter), Pets, and Specialisations/Ascensions.`,
          'Never applied to periodic DoT ticks—DoT damage scales with potency, elemental synergies, and DoT affixes rather than Critical Hits.',
        ],
      },
      {
        key: 'viewDistance',
        label: 'VIEW DISTANCE',
        scopeHint: 'Overworld Sight Radius',
        unit: 'm',
        valueAccentHex: '#67E8F9',
        formatValue: (v) => `${v} meters`,
        formatBonus: (b) => `(+${b}m)`,
        formulaTitle: 'Overworld View Distance',
        formulaBody:
          'Controls how far across Pangaea you reveal fog-of-war, roaming monsters, and shrine landmarks (2.5m per sight tile; Rogue & Warden start at 21 meters, other classes at 18 meters).',
        extraNotes: [
          `Current overworld radius: ${(stats.viewDistanceMeters / 2.5).toFixed(1)} tiles (${stats.viewDistanceMeters} meters).`,
        ],
      },
    ],
    [hero.archetype, resourceInfo, stats]
  );

  const activeLedgerRowMeta =
    activeHelpKey && activeHelpKey !== 'experience' && activeHelpKey !== 'next_level'
      ? combatLedgerRows.find((r) => r.key === activeHelpKey) ?? null
      : null;
  const activeLedgerEntry: HeroStatLedgerEntry | null = activeLedgerRowMeta
    ? breakdown.rows[activeLedgerRowMeta.key]
    : null;

  return (
    <div className="space-y-3">
      {/* Compact Character Identity Header */}
      <div className="bg-[#141822] border border-[#D4A24C]/30 rounded-xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-[#0D1017] border border-[#D4A24C]/60 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(212,162,76,0.18)]">
              <div style={{ imageRendering: 'pixelated' }} className="pixelated">
                <PixelSprite
                  sprite={SpriteManager.resolveActiveSprite(hero) as SpriteKey}
                  size={54}
                  crownAccessory={hero.equippedCrownAccessory}
                  ascensionId={effectiveAscId}
                  druidForm={hero.druidForm}
                  hpRatio={hero.hp / Math.max(1, hero.maxHp)}
                  showAura={false}
                />
              </div>
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h3 className="text-lg sm:text-xl font-display font-bold text-[#F6E2B3] leading-tight break-words">
                  {hero.name}
                </h3>
                <span className="text-xs font-mono tabular-nums text-[#7DD3FC]">
                  Lv.{hero.level} · Tier {hero.tier}
                </span>
              </div>
              <p className="text-xs font-mono text-[#CBD5E1] leading-snug break-words">
                <span className={theme.text}>{archetypeInfo.title}</span>
                {activeAscensionDef && (
                  <>
                    <span className="text-white/30 mx-1.5">·</span>
                    <span style={{ color: activeAscensionDef.accentHex }}>
                      {activeAscensionDef.name}
                    </span>
                  </>
                )}
                {equippedSpec && (
                  <>
                    <span className="text-white/30 mx-1.5">·</span>
                    <span style={{ color: equippedSpec.accentHex }}>{equippedSpec.name}</span>
                  </>
                )}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#8F9BA8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-emerald-300">
                  HP {hero.hp.toLocaleString()}/{stats.maxHp.toLocaleString()}
                </span>
                <span>·</span>
                <span style={{ color: resourceInfo.accentHex }}>
                  {resourceInfo.label}{' '}
                  {hero.archetype === 'blood_mage'
                    ? `${hero.hp.toLocaleString()} (HP-Cast)`
                    : `${currentRes.toLocaleString()}/${stats.maxResource.toLocaleString()}`}
                </span>
                <span>·</span>
                <span>
                  {(hero.equippedActiveSkillIds ?? []).length}/{activeSlotCap} Skills
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onUseOverworldPotion}
              disabled={hero.potions <= 0 || hero.hp >= hero.maxHp}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-sage disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PixelHeartVitalIcon className="w-4 h-4 shrink-0" />
              <span>Drink Draught ({hero.potions})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('loadout')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone text-xs font-semibold text-[#F6E2B3] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#D4A24C]" />
              <span>Classes &amp; Spec</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('appearance')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-stone text-xs font-medium text-[#DDD6D0] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PixelWardrobeArmorIcon className="w-4 h-4" />
              <span>Wardrobe</span>
            </button>
            <button
              type="button"
              onClick={openAstralMap}
              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border border-[#D4A24C]/65 bg-[#1B1726] hover:bg-[#272138] text-[#FDE68A] transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
              <span>Zodiac Loom</span>
              {computeAvailableAstralLoomPoints(hero).available > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#D4A24C]/25 border border-[#D4A24C]/60 text-[10px] font-mono text-[#FDE68A] tabular-nums">
                  +{computeAvailableAstralLoomPoints(hero).available}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenEncyclopaedia
                  ? onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'stats_mitigation',
                      articleId: 'damage_hierarchy',
                      returnTo: { label: 'STATUS', playerTab: 'status' },
                    })
                  : onNavigateTab('encyclopaedia')
              }
              title="Open Encyclopedia & Stat Formulas (H / F1)"
              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border border-sky-400/55 bg-[#0E1826] hover:bg-[#17263B] text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <PixelEncyclopaediaIcon className="w-4 h-4 shrink-0" />
              <span>Wiki (H)</span>
            </button>
          </div>
        </div>

        {/* Stance & Draught Rule Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px] font-mono">
          <div className="text-[#CBD5E1]">
            <span className="text-[#7C8798] mr-1.5">Stance:</span>
            {dualWieldInfo.isBerserkerTwoHandDualWield ? (
              <span className="text-rose-300 font-semibold">
                Berserker 2H Dual-Wield (100% + {Math.round(dualWieldInfo.offHandMultiplier * 100)}%)
              </span>
            ) : dualWieldInfo.isDreadnoughtShieldEquipped ? (
              <span className="text-amber-300 font-semibold">
                Dreadnought Bastion (DEF → ATK + Shield)
              </span>
            ) : dualWieldInfo.isOffHandLockedByTwoHander ? (
              <span className="text-amber-300 font-semibold">
                2-Handed (Skills Hit Twice, 2nd 33%)
              </span>
            ) : dualWieldInfo.isBowPairedWithQuiver ? (
              <span className="text-emerald-300 font-semibold">
                Bow + Quiver ({dualWieldInfo.bowQuiverFollowUpChancePct}% Volley)
              </span>
            ) : dualWieldInfo.isBowWithoutQuiver ? (
              <span className="text-amber-300 font-semibold">
                1H Bow (Equip Quiver in Off-Hand)
              </span>
            ) : dualWieldInfo.isQuiverWithoutBow ? (
              <span className="text-amber-300 font-semibold">
                Unpaired Quiver (35% Stats)
              </span>
            ) : dualWieldInfo.isDualWielding ? (
              <span className="text-sky-300 font-semibold">
                Dual Wield ({Math.round(dualWieldInfo.weaponMultiplier * 100)}%/Weapon)
              </span>
            ) : (
              <span className="text-emerald-300 font-semibold">
                Standard 1-Handed (100% + Off-Hand)
              </span>
            )}
          </div>
          <div className="text-[#CBD5E1]">
            <span className="text-[#7C8798] mr-1.5">Draught:</span>
            <span style={{ color: manaCfg.usesManaPotion ? resourceInfo.accentHex : '#8F9BA8' }}>
              {manaCfg.usesManaPotion ? manaCfg.potionName : manaCfg.disabledReason}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Menu Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-2">
        <button
          type="button"
          onClick={() => setSubTab('attributes')}
          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'attributes'
              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Stat Ledger{activeBuffs.length > 0 ? ` · ${activeBuffs.length} Buff` : ''}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('loadout')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'loadout'
              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#E0F2FE]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Lineage, Spec &amp; Companion
        </button>
        <button
          type="button"
          onClick={() => setSubTab('guides')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            subTab === 'guides'
              ? 'bg-[#34D399]/15 border-[#34D399]/60 text-[#ECFDF5]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          Guides &amp; Atlas
        </button>
      </div>

      {/* Responsive 2-Column Character Sheet on Wide Viewports (Stacked Compactly on Portrait/Mobile) */}
      {subTab === 'attributes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Primary Pane: Compact 2-Column Combat & Utility Attribute Grid */}
          <div className="lg:col-span-7 rounded-xl bg-[#10141D] border border-[#D4A24C]/30 shadow-[0_14px_36px_rgba(0,0,0,0.45)] overflow-hidden">
            <div className="px-3.5 py-2 bg-[#161B26] border-b border-white/10 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
                  Combat &amp; Utility Attributes
                </span>
                {onOpenEncyclopaedia && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEncyclopaedia({
                        tab: 'guide',
                        chapterId: 'stats_mitigation',
                        articleId: 'damage_hierarchy',
                      })
                    }
                    title="Open Combat & Stat Hierarchy in Encyclopaedia"
                    aria-label="Open Combat & Stat Hierarchy in Encyclopaedia"
                    className="w-6 h-6 rounded-md bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[10px] font-mono text-[#7C8798]">
                <span className="text-emerald-400">(+Bonus)</span> Total · Tap ? for Formula
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-white/[0.07]">
              {combatLedgerRows.map((row) => {
                const entry = breakdown.rows[row.key];
                const showBonus = entry.bonus > 0;
                return (
                  <div
                    key={row.key}
                    className="px-3.5 py-2 sm:border-b sm:odd:border-r border-white/[0.07] flex items-center justify-between gap-2 hover:bg-white/[0.025] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold tracking-[0.06em] uppercase text-[#DCE3EE] leading-tight">
                        {row.label}
                      </div>
                      {row.scopeHint && (
                        <div className="text-[10px] font-mono text-[#7C8798] leading-tight truncate">
                          {row.scopeHint}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-baseline gap-1 text-right font-mono tabular-nums">
                        {showBonus && (
                          <span className="text-[11px] font-semibold text-emerald-400">
                            {row.formatBonus(entry.bonus)}
                          </span>
                        )}
                        <span
                          className="text-[13px] sm:text-sm font-bold"
                          style={{ color: row.valueAccentHex ?? '#F6E2B3' }}
                        >
                          {row.formatValue(entry.total)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveHelpKey(row.key)}
                        aria-label={`Inspect ${row.label} formula and breakdown`}
                        className="w-6 h-6 rounded-full border border-[#38BDF8]/35 bg-[#152030] hover:border-[#D4A24C] hover:bg-[#1D2B3F] text-[#7DD3FC] hover:text-[#F6E2B3] font-mono text-[11px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                      >
                        ?
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Secondary Pane: Progression, Zodiac Constellation Bonuses & Active Blessings */}
          <div className="lg:col-span-5 space-y-3">
            {/* Progression Card */}
            <div className="rounded-xl bg-[#10141D] border border-[#D4A24C]/30 overflow-hidden">
              <div className="px-3.5 py-2 bg-[#161B26] border-b border-white/10 flex items-center justify-between">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#D4A24C]">
                  Progression
                </span>
                <span className="text-[10.5px] font-mono tabular-nums text-[#7C8798]">
                  Level {hero.level} / {MAX_HERO_LEVEL}
                </span>
              </div>

              <div className="divide-y divide-white/[0.07]">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-white/[0.02] transition-colors">
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold tracking-[0.06em] uppercase text-[#DCE3EE]">
                      EXPERIENCE
                    </div>
                    <div className="text-[10px] font-mono text-[#7C8798]">
                      Total Cumulative XP Earned
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold tabular-nums text-sm text-[#F6E2B3]">
                      {totalCumulativeXp.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveHelpKey('experience')}
                      aria-label="Inspect Experience breakdown"
                      className="w-6 h-6 rounded-full border border-[#38BDF8]/35 bg-[#152030] hover:border-[#D4A24C] hover:bg-[#1D2B3F] text-[#7DD3FC] hover:text-[#F6E2B3] font-mono text-[11px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                    >
                      ?
                    </button>
                  </div>
                </div>

                <div className="px-3.5 py-2.5 space-y-1.5 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold tracking-[0.06em] uppercase text-[#DCE3EE]">
                        NEXT LEVEL
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#7C8798]">
                        {hero.level >= MAX_HERO_LEVEL
                          ? 'Maximum Hero Level Reached'
                          : `${hero.xp.toLocaleString()} / ${xpRequired.toLocaleString()} XP (${xpPct}%)`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold tabular-nums text-sm text-[#7DD3FC]">
                        {hero.level >= MAX_HERO_LEVEL ? 'MAX' : xpRemaining.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveHelpKey('next_level')}
                        aria-label="Inspect Next Level XP breakdown"
                        className="w-6 h-6 rounded-full border border-[#38BDF8]/35 bg-[#152030] hover:border-[#D4A24C] hover:bg-[#1D2B3F] text-[#7DD3FC] hover:text-[#F6E2B3] font-mono text-[11px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                      >
                        ?
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-[2px] bg-[#090C12] border border-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0284C7] via-[#38BDF8] to-[#D4A24C] transition-all"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Zodiac Astral Loom Summary & Interactive Mini-Map Preview */}
            {(() => {
              const loom = computeAstralLoomBonuses(hero);
              const loomState = migrateAndSanitizeAstralLoomState(hero);
              const unlockedSet = new Set(loomState.unlockedNodeIds);
              const completedSignSet = new Set(loom.completedSignIds);
              const slottedCount = loom.socketedHoroscopeIds.filter(Boolean).length;
              return (
                <div className="bg-[#111521] border border-[#D4A24C]/40 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#FDE68A] flex items-center gap-1.5 flex-wrap">
                        <PixelStygianRiftIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Zodiac Astral Loom ({loom.completedSignIds.length}/12 Signs)</span>
                      </h4>
                      <p className="text-[10px] font-mono text-[#9AA4B2] break-words tabular-nums">
                        {loom.availablePoints} Pt{loom.availablePoints === 1 ? '' : 's'} Ready · Minor{' '}
                        {loom.unlockedMinorStarCount}/{TOTAL_LOOM_MINOR_STARS} · Major{' '}
                        {loom.unlockedMajorStarCount}/{TOTAL_LOOM_MAJOR_STARS} ·{' '}
                        {slottedCount}/{loom.unlockedHoroscopeSlotCount} Horoscopes
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={openAstralMap}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#231B12] hover:bg-[#332718] border border-[#D4A24C]/60 text-[10.5px] font-bold text-[#FDE68A] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>Full Map</span>
                      </button>
                      {onOpenEncyclopaedia && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenEncyclopaedia({
                              tab: 'constellation',
                              articleId: 'zodiac_astral_loom',
                              returnTo: { label: 'STATUS', playerTab: 'status' },
                            })
                          }
                          title="Open Zodiac Astral Loom Guide in Encyclopaedia"
                          aria-label="Open Zodiac Astral Loom Guide in Encyclopaedia"
                          className="min-h-[30px] px-2 py-1 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-[10.5px] font-mono font-bold text-sky-200 inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Clickable Live Constellation Map Pop-Out Trigger */}
                  <button
                    type="button"
                    onClick={openAstralMap}
                    className="group relative block w-full aspect-[2/1] rounded-lg overflow-hidden border border-indigo-400/35 hover:border-amber-300/75 bg-[#040714] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                    aria-label="Open Full-Screen Zodiac Constellation Map"
                  >
                    <svg
                      viewBox={`0 0 ${LOOM_VIEWBOX_WIDTH} ${LOOM_VIEWBOX_HEIGHT}`}
                      preserveAspectRatio="xMidYMid slice"
                      className="w-full h-full block"
                    >
                      <defs>
                        <linearGradient id="overviewLoomSky" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#030612" />
                          <stop offset="65%" stopColor="#09122b" />
                          <stop offset="100%" stopColor="#161b3d" />
                        </linearGradient>
                      </defs>
                      <rect
                        x={0}
                        y={0}
                        width={LOOM_VIEWBOX_WIDTH}
                        height={LOOM_VIEWBOX_HEIGHT}
                        fill="url(#overviewLoomSky)"
                      />
                      <circle cx={Math.round(LOOM_VIEWBOX_WIDTH * 0.171)} cy={Math.round(LOOM_VIEWBOX_HEIGHT * 0.478)} r={320} fill="#F97316" fillOpacity={0.09} />
                      <circle cx={Math.round(LOOM_VIEWBOX_WIDTH * 0.5)} cy={Math.round(LOOM_VIEWBOX_HEIGHT * 0.478)} r={335} fill="#38BDF8" fillOpacity={0.09} />
                      <circle cx={Math.round(LOOM_VIEWBOX_WIDTH * 0.829)} cy={Math.round(LOOM_VIEWBOX_HEIGHT * 0.478)} r={320} fill="#34D399" fillOpacity={0.09} />

                      {/* Constellation Threads */}
                      {LOOM_EDGES.map(([aId, bId]) => {
                        const a = LOOM_NODE_BY_ID[aId];
                        const b = LOOM_NODE_BY_ID[bId];
                        if (!a || !b) return null;
                        const bothUnlocked = unlockedSet.has(aId) && unlockedSet.has(bId);
                        const signDone = Boolean(
                          a.signId &&
                            a.signId === b.signId &&
                            completedSignSet.has(a.signId)
                        );
                        return (
                          <line
                            key={`${aId}-${bId}`}
                            x1={a.x}
                            y1={a.y}
                            x2={b.x}
                            y2={b.y}
                            stroke={
                              signDone
                                ? '#FBBF24'
                                : bothUnlocked
                                  ? LOOM_DOMAIN_BY_ID[b.domainId].accentHex
                                  : '#64748b'
                            }
                            strokeOpacity={signDone ? 0.95 : bothUnlocked ? 0.85 : 0.28}
                            strokeWidth={signDone ? 4 : bothUnlocked ? 3.2 : 1.6}
                          />
                        );
                      })}

                      {/* Star Nodes: Subtle Minor Stars vs Bright Larger Major Stars */}
                      {ALL_LOOM_NODES.map((node) => {
                        const unlocked = unlockedSet.has(node.id);
                        const accent = LOOM_DOMAIN_BY_ID[node.domainId].accentHex;
                        const isMajor = node.isMajorStar && node.kind !== 'origin';
                        if (node.kind === 'origin') {
                          return (
                            <circle
                              key={node.id}
                              cx={node.x}
                              cy={node.y}
                              r={13}
                              fill={unlocked ? accent : '#334155'}
                              stroke="#fde68a"
                              strokeWidth={2}
                            />
                          );
                        }
                        if (isMajor) {
                          return (
                            <g key={node.id}>
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={14}
                                fill={unlocked ? '#F59E0B' : accent}
                                fillOpacity={unlocked ? 0.34 : 0.12}
                              />
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={7.5}
                                fill={unlocked ? '#FDE68A' : '#cbd5e1'}
                                stroke={unlocked ? '#ffffff' : accent}
                                strokeWidth={2}
                              />
                            </g>
                          );
                        }
                        return (
                          <circle
                            key={node.id}
                            cx={node.x}
                            cy={node.y}
                            r={4.2}
                            fill={unlocked ? accent : '#64748b'}
                            fillOpacity={unlocked ? 0.95 : 0.65}
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#040714]/95 via-[#040714]/60 to-transparent px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-300">
                        Click sky map to expand &amp; attune stars
                      </span>
                      <span className="text-amber-200 group-hover:text-amber-100 font-bold inline-flex items-center gap-1">
                        <Maximize2 className="w-3 h-3" />
                        <span>Expand</span>
                      </span>
                    </div>
                  </button>

                  {/* Separated Readout: Flat Stat Increases vs. Active Major Blessings */}
                  <div className="space-y-1">
                    <div className="text-[9.5px] font-mono uppercase tracking-wider text-sky-300">
                      Flat Star Bonuses
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5 text-center font-mono tabular-nums">
                      {[
                        { label: 'HP', val: loom.flat.hp, cls: 'text-emerald-300' },
                        { label: 'ATK', val: loom.flat.atk, cls: 'text-rose-300' },
                        { label: 'MAG', val: loom.flat.mag, cls: 'text-violet-300' },
                        { label: 'DEF', val: loom.flat.def, cls: 'text-amber-300' },
                        { label: 'RES', val: loom.flat.res, cls: 'text-cyan-300' },
                        { label: 'SPD', val: loom.flat.spd, cls: 'text-sky-300' },
                        { label: 'WARD', val: loom.flat.ward, cls: 'text-sky-300' },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg bg-[#0A0E16] border border-white/10 px-1.5 py-1"
                        >
                          <div className="text-[9px] text-[#7C8798]">{item.label}</div>
                          <div className={`text-[11px] font-bold ${item.val > 0 ? item.cls : 'text-[#64748B]'}`}>
                            +{item.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#0A0E16] border border-amber-500/25 px-2.5 py-2 space-y-1">
                    <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider text-amber-300">
                      <span>Major Star Unique Traits</span>
                      <span className="tabular-nums">
                        {loom.activeMajorTraits.length}/{TOTAL_LOOM_MAJOR_STARS}
                      </span>
                    </div>
                    {loom.activeMajorTraits.length === 0 ? (
                      <p className="text-[10.5px] text-slate-400 leading-snug">
                        Open the full map to weave through Minor Stars and awaken Major Blessings.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {loom.activeMajorTraits.slice(0, 3).map((trait) => (
                          <div key={trait.nodeId} className="text-[10.5px] leading-snug">
                            <span className="font-bold text-amber-200">{trait.title}:</span>{' '}
                            <span className="text-slate-300">{trait.rule}</span>
                          </div>
                        ))}
                        {loom.activeMajorTraits.length > 3 && (
                          <div className="text-[10px] font-mono text-amber-300/80">
                            +{loom.activeMajorTraits.length - 3} more active in Full Map
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {activeBuffs.length > 0 && (
              <div className="bg-[#111917] border border-[#34D399]/35 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#34D399] flex items-center gap-1.5">
                    <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                    Active Blessings ({activeBuffs.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('deck_builder')}
                    className="text-[10.5px] font-mono text-[#7DD3FC] hover:underline cursor-pointer"
                  >
                    Deck Builder
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                  {activeBuffs.map((buff) => (
                    <div
                      key={buff.id}
                      className="rounded-lg bg-[#0D1311] border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-bold text-[#ECFDF5] leading-tight truncate">
                          {buff.title}
                        </p>
                        <p className="text-[10px] font-mono text-[#6EE7B7]">
                          +{buff.pct}% {formatBuffStatLabel(buff.stat)} · {buff.sourceDuelistName.split(' ')[0]}
                        </p>
                      </div>
                      <span className="text-[10.5px] font-mono tabular-nums text-[#D4A24C] shrink-0">
                        {formatRemainingBuffTime(buff.remainingSec)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Menu 2: Lineage, Sub-Class Specialisation & Companion Cards */}
      {subTab === 'loadout' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Card 1: Lineage Proficiency */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              setInspectedModal({
                card: buildLineageProficiencyCardData({
                  archetype: hero.archetype,
                  unlockedCount: lineageUnlockedCount,
                  totalCount: lineageMilestones.length,
                  heroTier: hero.tier,
                  isCurrent: true,
                }),
                primaryActionLabel: 'Open Classes & Spec',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('loadout');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'classes',
                        classArchetype: hero.archetype,
                      });
                    }
                  : undefined,
              })
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className={`bg-[#141822] border ${theme.panelBorder} hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                <PixelSprite sprite={hero.archetype as SpriteKey} size={40} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Active Lineage · {lineageUnlockedCount}/{lineageMilestones.length}
                </p>
                <h4 className={`text-sm font-bold leading-snug break-words ${theme.text}`}>
                  {lineage.title}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#D4A24C] leading-snug">{lineage.statBoostSummary}</p>
            <span className="text-[11px] font-mono text-[#38BDF8]">Inspect Lineage Card →</span>
          </div>

          {/* Card 2: Sub-Class Specialisation */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!equippedSpec) {
                onNavigateTab('loadout');
                return;
              }
              setInspectedModal({
                card: buildSpecialisationCardData(equippedSpec),
                primaryActionLabel: 'Swap Sub-Class',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('loadout');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'classes',
                        specId: equippedSpec.id,
                      });
                    }
                  : undefined,
              });
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className="bg-[#141822] border border-white/10 hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {equippedSpec ? (
                <div
                  className="w-12 h-12 rounded-xl bg-[#0B0E14] border flex items-center justify-center shrink-0"
                  style={{ borderColor: `${equippedSpec.accentHex}66` }}
                >
                  <PixelSprite sprite={equippedSpec.sprite} size={38} />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-center shrink-0">
                  <PixelLayersDeckIcon className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Sub-Class Spec
                </p>
                <h4
                  className="text-sm font-bold leading-snug break-words"
                  style={{ color: equippedSpec ? equippedSpec.accentHex : '#C8D0DC' }}
                >
                  {equippedSpec ? equippedSpec.name : 'None Equipped'}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#B5AAA4]">
              {equippedSpec
                ? `${SPECIALISATION_BRACKET_META[equippedSpec.bracket].tierRangeLabel} · ${equippedSpec.passiveName}`
                : 'Choose a Tier-gated Sub-Class'}
            </p>
            <span className="text-[11px] font-mono text-[#38BDF8]">
              {equippedSpec ? 'Inspect Spec Card →' : 'Choose Sub-Class →'}
            </span>
          </div>

          {/* Card 3: Companion Pet */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!activePet) {
                onNavigateTab('pets');
                return;
              }
              setInspectedModal({
                card: buildPetCardData(activePet, true, hero),
                primaryActionLabel: 'Manage Pets',
                onPrimaryAction: () => {
                  setInspectedModal(null);
                  onNavigateTab('pets');
                },
                returnLabel: onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn: onOpenEncyclopaedia
                  ? () => {
                      setInspectedModal(null);
                      onOpenEncyclopaedia({
                        tab: 'pets',
                        petId: activePet.id,
                      });
                    }
                  : undefined,
              });
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                (e.currentTarget as HTMLDivElement).click();
              }
            }}
            className="bg-[#141822] border border-white/10 hover:border-[#D4A24C] rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#0B0E14] border border-white/15 flex items-center justify-center shrink-0">
                {activePet ? (
                  <PixelSprite sprite={activePet.sprite} size={38} />
                ) : (
                  <PixelPetIcon className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Companion ({(hero.ownedPetIds ?? []).length} Owned)
                </p>
                <h4
                  className={`text-sm font-bold leading-snug break-words ${
                    petRarityStyle ? petRarityStyle.textClass : 'text-[#C8D0DC]'
                  }`}
                >
                  {activePet
                    ? getPetDisplayName(activePet, hero.petCustomNames)
                    : !heroCanUsePets
                      ? 'Summoner Slot Locked'
                      : 'No Pet Equipped'}
                </h4>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#B5AAA4]">
              {activePet
                ? `${activePet.rarity} ${PET_TYPE_META[activePet.petType].label} · ${activePet.blockChancePct}% BLK`
                : 'Equip a loyal companion'}
            </p>
            <span className="text-[11px] font-mono text-[#38BDF8]">
              {activePet ? 'Inspect Companion Card →' : 'Manage Pets →'}
            </span>
          </div>
        </div>
      )}

      {/* Sub-Menu 3: Guides & Atlas */}
      {subTab === 'guides' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('atlas')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-[#34D399]/50 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelAtlasMapIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#34D399]">World Atlas</p>
              <p className="text-[11px] text-[#8892A0]">Regional zones &amp; map landmarks</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('combat')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-[#D4A24C]/50 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelEquipmentIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F6E2B3]">Combat Spec</p>
              <p className="text-[11px] text-[#8892A0]">Boss rules &amp; encounter formulas</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('art')}
            className="bg-[#141822] hover:bg-[#1A2130] border border-white/10 hover:border-white/25 rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-[#0D1017] border border-white/10 flex items-center justify-center shrink-0">
              <PixelEncyclopaediaIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#E6E8EE]">Art Guide</p>
              <p className="text-[11px] text-[#8892A0]">64-bit sprite design archive</p>
            </div>
          </button>
        </div>
      )}

      {/* Interactive Stat Formula & Source Breakdown Modal */}
      {activeHelpKey && (
        <div
          className="fixed inset-0 z-[75] bg-[#07090F]/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveHelpKey(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Stat Formula and Source Breakdown"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#101520] border border-[#D4A24C]/55 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="px-4 py-3 bg-[#171E2E] border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
                  Stat Breakdown &amp; Combat Formula
                </p>
                <h4 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] truncate">
                  {activeHelpKey === 'experience'
                    ? 'Total Cumulative Experience'
                    : activeHelpKey === 'next_level'
                      ? 'Experience To Next Level'
                      : activeLedgerRowMeta?.formulaTitle}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveHelpKey(null)}
                aria-label="Close stat breakdown"
                className="w-8 h-8 rounded-full border border-white/15 bg-[#0D111A] hover:border-[#D4A24C] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
              {activeHelpKey === 'experience' ? (
                <>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                      Progression Rule
                    </p>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      Represents the cumulative total Experience earned across Levels 1 through{' '}
                      {hero.level}, including your current progress into Level {hero.level}.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0B0F17] border border-white/10 p-3 space-y-2 text-xs font-mono tabular-nums">
                    <div className="flex justify-between text-[#9AA4B2]">
                      <span>Levels 1 → {hero.level} Completed</span>
                      <span className="text-[#E6ECF5]">
                        {(totalCumulativeXp - Math.max(0, Math.round(hero.xp))).toLocaleString()} XP
                      </span>
                    </div>
                    <div className="flex justify-between text-[#9AA4B2]">
                      <span>Current Level {hero.level} Progress</span>
                      <span className="text-emerald-400">
                        +{Math.max(0, Math.round(hero.xp)).toLocaleString()} XP
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-[#F6E2B3]">
                      <span>TOTAL CUMULATIVE XP</span>
                      <span>{totalCumulativeXp.toLocaleString()} XP</span>
                    </div>
                  </div>
                </>
              ) : activeHelpKey === 'next_level' ? (
                <>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                      Level Advancement
                    </p>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      Experience remaining before reaching Level{' '}
                      {Math.min(MAX_HERO_LEVEL, hero.level + 1)}. Advancing tiers unlocks higher
                      skill slot caps, weapon brackets, and endgame arenas.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0B0F17] border border-white/10 p-3 space-y-2 text-xs font-mono tabular-nums">
                    <div className="flex justify-between text-[#9AA4B2]">
                      <span>Required for Level {Math.min(MAX_HERO_LEVEL, hero.level + 1)}</span>
                      <span className="text-[#E6ECF5]">{xpRequired.toLocaleString()} XP</span>
                    </div>
                    <div className="flex justify-between text-[#9AA4B2]">
                      <span>Earned in Current Level</span>
                      <span className="text-emerald-400">
                        -{Math.max(0, Math.round(hero.xp)).toLocaleString()} XP ({xpPct}%)
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-[#7DD3FC]">
                      <span>XP REMAINING</span>
                      <span>
                        {hero.level >= MAX_HERO_LEVEL
                          ? 'MAX LEVEL'
                          : `${xpRemaining.toLocaleString()} XP`}
                      </span>
                    </div>
                  </div>
                </>
              ) : activeLedgerRowMeta && activeLedgerEntry ? (
                <>
                  {/* Section 1: Combat Formula / Effect */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                      Combat Formula &amp; Scope
                    </p>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      {activeLedgerRowMeta.formulaBody}
                    </p>
                    {activeLedgerRowMeta.extraNotes?.map((note) => (
                      <p key={note} className="text-[11px] font-mono text-[#7DD3FC] leading-relaxed">
                        {note}
                      </p>
                    ))}
                    {activeLedgerEntry.note && (
                      <p className="text-[11px] font-mono text-amber-300 leading-relaxed">
                        {activeLedgerEntry.note}
                      </p>
                    )}
                  </div>

                  {/* Section 2: Source Breakdown */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#7DD3FC]">
                      Source Breakdown
                    </p>
                    <div className="rounded-xl bg-[#0B0F17] border border-white/10 p-3 space-y-2 text-xs font-mono tabular-nums">
                      {activeLedgerEntry.sources.map((src) => {
                        const unitSuffix =
                          activeLedgerRowMeta.unit === '%'
                            ? '%'
                            : activeLedgerRowMeta.unit === 'm'
                              ? 'm'
                              : '';
                        const formatted =
                          src.key === 'base'
                            ? `${src.value.toLocaleString()}${unitSuffix}`
                            : `${src.value >= 0 ? '+' : ''}${src.value.toLocaleString()}${unitSuffix}`;
                        return (
                          <div key={src.key} className="space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#9AA4B2]">{src.label}</span>
                              <span
                                className={
                                  src.key === 'base'
                                    ? 'text-[#E6ECF5]'
                                    : src.value > 0
                                      ? 'text-emerald-400 font-semibold'
                                      : src.value < 0
                                        ? 'text-rose-400 font-semibold'
                                        : 'text-[#64748B]'
                                }
                              >
                                {formatted}
                              </span>
                            </div>
                            {src.detail && (
                              <p className="text-[10.5px] font-mono text-[#7C8798] leading-snug">
                                {src.detail}
                              </p>
                            )}
                          </div>
                        );
                      })}
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between font-bold text-[#F6E2B3]">
                        <span>FINAL TOTAL</span>
                        <span>{activeLedgerRowMeta.formatValue(activeLedgerEntry.total)}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}

              {onOpenEncyclopaedia && activeHelpKey && (
                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-mono text-[#9AA4B2]">
                    Want full rules &amp; synergies?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const articleId = STAT_HELP_TO_GLOSSARY_ID[activeHelpKey] ?? 'damage_hierarchy';
                      setActiveHelpKey(null);
                      onOpenEncyclopaedia({
                        tab: 'guide',
                        chapterId: 'stats_mitigation',
                        articleId,
                        returnTo: { label: 'STATUS', playerTab: 'status' },
                      });
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/55 text-[11px] font-bold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Open in Encyclopedia →</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {inspectedModal && (
        <EncyclopaediaCardModal
          card={inspectedModal.card}
          primaryActionLabel={inspectedModal.primaryActionLabel}
          onPrimaryAction={inspectedModal.onPrimaryAction}
          returnLabel={inspectedModal.returnLabel}
          onReturn={inspectedModal.onReturn}
          onClose={() => setInspectedModal(null)}
        />
      )}
    </div>
  );
});
