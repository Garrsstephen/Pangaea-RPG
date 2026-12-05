import { type ReactNode, useEffect, useState } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import {
  ColosseumArenaDef,
  CUSTOM_ENDGAME_BESTIARY,
  EUROPEAN_COLOSSEUMS,
  GATES_OF_TARTARUS_COORDS,
  LocalForgeEndgameSave,
  PALE_BASTION_COORDS,
  SALVAGE_MATERIALS,
  SOUL_LEDGER_MILESTONES,
  SalvageMaterialId,
  StygianRiftState,
  TARTARUS_SOUL_REQUIREMENT,
  buildColosseumRoundEnemyTemplate,
  computeStrongholdBonuses,
  computeStrongholdCruciblePending,
  getStrongholdUpgradeCost,
  scaleCustomEndgameTemplateForAscension,
} from '../data/forgeEndgameData';
import { ARCHETYPE_TREES, SKILL_CATALOG } from '../data/classData';
import { ELEMENT_VISUALS } from '../utils/elementVisuals';
import {
  ASCENSION_RESPEC_COST,
  DRUID_FORM_DEFS,
  DRUID_FORM_ORDER,
  getAscensionsForArchetype,
  getEffectiveAscensionId,
  isEndgameAscensionUnlocked,
} from '../data/ascensionData';
import {
  AFFIX_SLOT_LIMITS,
  CraftingActionKind,
  canAffordCraftingCost,
  formatAffixLine,
  getCraftingActionCost,
  resolveItemAffixes,
} from '../data/affixCraftingData';
import {
  RARITY_CONFIG,
  computeHeroTotalStats,
  getLootRarityDisplay,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import { ASTRAL_SPIRE_COORDS } from '../data/explorationGauntletData';
import { AQUARIUS_SPIRE_QUEST_STEPS, DEATH_BASTION_QUEST_STEPS } from '../data/questData';
import {
  IMMORTAL_ENCOUNTERS,
  ImmortalId,
  OUTER_REALM_MAP,
  OuterRealmId,
  OuterRealmProgressState,
} from '../data/realmImmortalData';
import { getImmortalLootBundle } from '../data/immortalLootData';
import { ClassAscensionId, DruidFormId, HeroBuildState } from '../types/game';
import { formatNumber } from '../utils/formatNumber';
import { getHdEnvDataUrl } from '../utils/sprites/hdEnvironmentSprites';
import { preloadAscensionPairForArchetype } from '../utils/sprites/hdHeroSprites';
import { AscensionSpriteSvg } from './AscensionSpriteSvg';
import { ImmortalSpriteSvg } from './ImmortalSpriteSvg';
import { PixelSprite } from './PixelSprite';
import { RiftPurpleAuraVfx } from './PixelSpellVfx';
import { soundFx } from '../utils/soundFx';
import {
  PixelBuffAuraIcon,
  PixelCheckSealIcon,
  PixelColosseumIcon,
  PixelCrownIcon,
  PixelEquipmentIcon,
  PixelFlaskCauldronIcon,
  PixelGoldCoinIcon,
  PixelLockPadlockIcon,
  PixelPaleBastionIcon,
  PixelSalvageMaterialIcon,
  PixelSkillRoleIcon,
  PixelSoulFlameIcon,
  PixelStygianRiftIcon,
  PixelTartarusGateIcon,
  PixelTrophyIcon,
} from './PixelUiIcons';

// =============================================================================
// 64-BIT PIXEL EMBLEMS FOR STORY, STRONGHOLD, COLOSSEUM & STYGIAN RIFTS
// =============================================================================

export function PaleBastionSvg64({ className = 'w-14 h-14 shrink-0' }: { className?: string }) {
  return <PixelPaleBastionIcon className={className} />;
}

export function TartarusGateSvg64({
  className = 'w-14 h-14 shrink-0',
  unlocked = false,
}: {
  className?: string;
  unlocked?: boolean;
}) {
  return <PixelTartarusGateIcon className={className} unlocked={unlocked} />;
}

export function ColosseumArenaSvg64({ className = 'w-14 h-14 shrink-0' }: { className?: string }) {
  return <PixelColosseumIcon className={className} />;
}

export function StygianRiftSvg64({ className = 'w-14 h-14 shrink-0' }: { className?: string }) {
  return <PixelStygianRiftIcon className={className} />;
}

// =============================================================================
// 1. DEATH'S SOUL-REAPING LEDGER & GATES OF TARTARUS (HADES FINAL BOSS)
// =============================================================================

export function DeathsLedgerHadesModal({
  isOpen,
  hero,
  forgeEndgame,
  onClose,
  onChallengeHades,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame: LocalForgeEndgameSave;
  onClose: () => void;
  onChallengeHades: () => void;
}) {
  if (!isOpen) return null;

  const souls = forgeEndgame.reapedSouls;
  const pct = Math.min(100, Math.round((souls / TARTARUS_SOUL_REQUIREMENT) * 100));
  const canFightHades = souls >= TARTARUS_SOUL_REQUIREMENT;
  const isAscended = Boolean(getEffectiveAscensionId(hero));
  const hadesTemplate = scaleCustomEndgameTemplateForAscension(
    CUSTOM_ENDGAME_BESTIARY.hades_underworld_boss,
    isAscended
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl rounded-2xl bg-[#11131B] border-2 border-slate-400/50 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-gradient-to-r from-[#1A1625] via-[#131722] to-[#1A1625] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <TartarusGateSvg64 className="w-12 h-12 shrink-0" unlocked={canFightHades} />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-300">
                Pact of the Pale Rider · Fourth Horseman
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F3F4F6] truncate">
                Death’s Soul-Reaping Ledger
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Death's Ledger"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          <div className="rpg-panel-recessed rounded-[6px] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-slate-300 flex items-center gap-1.5">
                <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
                Rogue Souls Reaped for Death
              </span>
              <span className="font-mono font-bold text-sm text-[#FDE047] tabular-nums">
                {souls.toLocaleString()} / {TARTARUS_SOUL_REQUIREMENT}
              </span>
            </div>
            <div className="h-3 rounded-[3px] rpg-gauge-track overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-slate-300 via-purple-400 to-amber-400 transition-all relative"
                style={{ width: `${pct}%` }}
              >
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1.5px] bg-white/30 pointer-events-none" />
              </div>
            </div>
            <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
              Every slain rogue beast, raid tyrant, and Gauntlet adversary across shattered Europe surrenders stray souls to Death’s Ledger. Collect {TARTARUS_SOUL_REQUIREMENT} souls to break the Tartarus Seal at ({GATES_OF_TARTARUS_COORDS.x}, {GATES_OF_TARTARUS_COORDS.y}).
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
              Ledger Milestones
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SOUL_LEDGER_MILESTONES.map((ms) => {
                const unlocked = souls >= ms.soulsRequired;
                return (
                  <div
                    key={ms.id}
                    className={`rounded-xl border p-2.5 space-y-1 ${
                      unlocked
                        ? 'bg-emerald-950/35 border-emerald-400/50'
                        : 'bg-[#141720] border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F3F4F6]">{ms.title}</span>
                      <span className="text-[10px] font-mono text-amber-300">
                        {unlocked ? (
                          <PixelCheckSealIcon className="w-4 h-4 inline" />
                        ) : (
                          `${ms.soulsRequired} Souls`
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1]">{ms.rewardSummary}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#1A1226] border border-purple-400/45 p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl bg-black/50 border border-purple-400/35 flex items-center justify-center shrink-0">
              <PixelSprite sprite="hades_underworld_boss" size={48} showAura />
            </div>
            <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-sm font-display font-bold text-[#F3F4F6]">
                  {hadesTemplate.name}
                </span>
                {forgeEndgame.hadesDefeated && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-mono text-emerald-200">
                    Defeated · Stygian Rifts Unlocked
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#CBD5E1]">
                {hadesTemplate.lore}
              </p>
              <p className="text-[10px] font-mono text-amber-200">
                Tier {hadesTemplate.tier} · Lv.{hadesTemplate.level} · HP {hadesTemplate.hp.toLocaleString()}
              </p>
              <p className="text-[10px] font-mono text-purple-200">
                Rewards: Mythic Underworld Gear, “Reaper of Tartarus” Title, Pale Reaper Skin & European Stygian Soul-Rifts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-mono text-[#E6DC96]/85 inline-flex items-center gap-1.5">
              <PixelPaleBastionIcon className="w-4 h-4 shrink-0" />
              <span>Pale Bastion Gateway: Iceland ({PALE_BASTION_COORDS.x}, {PALE_BASTION_COORDS.y})</span>
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#CBD5E1] font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!canFightHades}
                onClick={() => {
                  soundFx.playBossFloorHorn();
                  onChallengeHades();
                }}
                className={`px-4 py-2 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer ${
                  canFightHades
                    ? 'bg-gradient-to-r from-purple-700 to-rose-700 hover:from-purple-600 hover:to-rose-600 text-white border border-purple-300/60 shadow-lg'
                    : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                }`}
              >
                {canFightHades ? <PixelEquipmentIcon className="w-4 h-4 shrink-0" /> : <PixelLockPadlockIcon className="w-4 h-4 shrink-0" />}
                {forgeEndgame.hadesDefeated
                  ? 'Re-Challenge Hades'
                  : canFightHades
                    ? 'Enter Gates of Tartarus'
                    : `Need ${TARTARUS_SOUL_REQUIREMENT - souls} More Souls`}
              </button>
            </div>
          </div>
          <p className="text-[10px] font-mono text-[#64748B]">
            Active Hero Tier {hero.tier} · Gates of Tartarus located in Southern Europe ({GATES_OF_TARTARUS_COORDS.x}, {GATES_OF_TARTARUS_COORDS.y}).
          </p>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. PALE BASTION — STRONGHOLD OF THE PALE RIDER (3 WINGS LV 1..5)
// =============================================================================

export function PaleBastionModal({
  isOpen,
  initialTab = 'stronghold',
  hero,
  forgeEndgame,
  onClose,
  onCollectCrucible,
  onUpgradeWing,
  onSelectAscension,
  onRespecAscension,
  onToggleItemAffixLock,
  onCraftItemAffixes,
}: {
  isOpen: boolean;
  initialTab?: 'stronghold' | 'crafting' | 'pale_altar';
  hero: HeroBuildState;
  forgeEndgame: LocalForgeEndgameSave;
  onClose: () => void;
  onCollectCrucible: () => void;
  onUpgradeWing: (wing: 'crucible' | 'trophies' | 'stables') => void;
  onSelectAscension?: (ascId: ClassAscensionId) => void;
  onRespecAscension?: (targetAscId: ClassAscensionId) => void;
  onToggleItemAffixLock?: (instanceId: string, affixId: string) => void;
  onCraftItemAffixes?: (instanceId: string, action: CraftingActionKind) => void;
}) {
  const bastionTab = initialTab;
  const [selectedCraftInstanceId, setSelectedCraftInstanceId] = useState<string | null>(null);
  const [previewDruidForm, setPreviewDruidForm] = useState<DruidFormId | null>(null);

  useEffect(() => {
    if (isOpen && bastionTab === 'pale_altar') {
      preloadAscensionPairForArchetype(hero.archetype);
    }
  }, [isOpen, bastionTab, hero.archetype]);

  if (!isOpen) return null;

  const { stronghold, reapedSouls, salvageMaterials, hadesDefeated } = forgeEndgame;
  const effectiveAscId = getEffectiveAscensionId(hero);
  const ascensionVariants = getAscensionsForArchetype(hero.archetype);
  const archTree = ARCHETYPE_TREES[hero.archetype];
  const ascensionUnlocked = isEndgameAscensionUnlocked(hero, forgeEndgame, hero.archetype);
  const astralDustQty = salvageMaterials.astral_dust ?? 0;
  const canAffordAscRespec =
    reapedSouls >= ASCENSION_RESPEC_COST.reapedSouls &&
    astralDustQty >= ASCENSION_RESPEC_COST.astralDust;
  const defeatedBossCount = hero.defeatedBossIds?.length ?? 0;
  const bonuses = computeStrongholdBonuses(stronghold, defeatedBossCount, hadesDefeated);
  const crucible = computeStrongholdCruciblePending(stronghold);
  const totalBrewed = crucible.viewDistancePotions + crucible.cleansingPotions + crucible.soulTonics;

  const wings: Array<{
    key: 'crucible' | 'trophies' | 'stables';
    title: string;
    level: number;
    icon: ReactNode;
    accentClass: string;
    effectText: string;
  }> = [
    {
      key: 'crucible',
      title: 'Soul-Crucible & Alchemist Annex',
      level: stronghold.soulCrucibleLevel,
      icon: <PixelFlaskCauldronIcon className="w-4 h-4 shrink-0" />,
      accentClass: 'border-emerald-400/45',
      effectText: `Brews View Distance, Cleansing & Soul-Tonic draughts every ${crucible.cycleMinutes}m.`,
    },
    {
      key: 'trophies',
      title: 'Hall of Reaped Trophies',
      level: stronghold.trophyHallLevel,
      icon: <PixelTrophyIcon className="w-4 h-4 shrink-0" />,
      accentClass: 'border-amber-400/45',
      effectText: `Obsidian boss pedestals: +${bonuses.trophyCritPct}% Crit, +${bonuses.trophyMaxWardPct}% Max Ward & +${bonuses.trophySoulYieldPct}% Reaped Souls.`,
    },
    {
      key: 'stables',
      title: 'Stygian Stables & Dockyard',
      level: stronghold.stablesLevel,
      icon: <PixelSkillRoleIcon role="guard" className="w-4 h-4 shrink-0" />,
      accentClass: 'border-sky-400/45',
      effectText: `+${bonuses.mountSpeedBonusPct}% Spectral Mount Speed & ${bonuses.inventoryCapacity} Vault Capacity (cap 500).`,
    },
  ];

  const buildingMeta =
    bastionTab === 'pale_altar'
      ? {
          eyebrow: 'Pale Bastion · Central Courtyard Sanctuary (12, 9)',
          title: 'Pale Altar Sanctuary — Class Ascension',
          imgUrl: getHdEnvDataUrl('bastion_pale_altar_bldg'),
          closeLabel: 'Close Pale Altar Sanctuary',
        }
      : bastionTab === 'crafting'
        ? {
            eyebrow: 'Pale Bastion · East Sanctum Building (17, 6)',
            title: 'Runic Affix Crafting Forge',
            imgUrl: getHdEnvDataUrl('bastion_crafting_forge_bldg'),
            closeLabel: 'Close Runic Affix Crafting Forge',
          }
        : {
            eyebrow: 'Pale Bastion · West Sanctum Building (6, 6)',
            title: 'Stronghold Wings Hall — Crucible, Trophies & Vaults',
            imgUrl: getHdEnvDataUrl('bastion_gothic_wing'),
            closeLabel: 'Close Stronghold Wings Hall',
          };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-3xl rounded-2xl bg-[#12161F] border-2 border-[#E6DC96]/55 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-[#1A202B] border-b border-[#E6DC96]/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {buildingMeta.imgUrl ? (
              <img
                src={buildingMeta.imgUrl}
                alt={buildingMeta.title}
                className="w-12 h-12 rounded-xl border border-[#E6DC96]/40 bg-[#0B0E14] object-contain p-0.5 shrink-0"
              />
            ) : (
              <PaleBastionSvg64 className="w-12 h-12 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#E6DC96]">
                {buildingMeta.eyebrow}
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F7F2C6] truncate">
                {buildingMeta.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={buildingMeta.closeLabel}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-[#E6DC96] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dedicated Standalone Building Resource Strip (Walk between Bastion buildings to access each sanctum) */}
        <div className="px-4 py-2 bg-[#0E121A] border-b border-[#E6DC96]/20 flex flex-wrap items-center justify-between gap-2 shrink-0 text-[11px] font-mono">
          <span className="text-[#9AA4B2]">
            {bastionTab === 'stronghold'
              ? 'Walk east across the courtyard for Affix Crafting or south to the Pale Altar.'
              : bastionTab === 'crafting'
                ? 'Walk west across the courtyard for Stronghold Wings or south to the Pale Altar.'
                : 'Sole Sanctum of Class Ascension ·Speak with Death on His Throne (12, 5) to unseal.'}
          </span>
          <span className="tabular-nums text-slate-200 inline-flex items-center gap-2">
            <span>{hero.gold.toLocaleString()} G</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-purple-200">
              <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
              {reapedSouls.toLocaleString()} Reaped Souls
            </span>
            <span>·</span>
            <span>{astralDustQty} Dust</span>
          </span>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          {bastionTab === 'pale_altar' ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#16131D] border border-[#D4A24C]/45 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#D4A24C] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Pale Altar · Sole Rite of Class Ascension ({archTree.title})</span>
                    </p>
                    <h3 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3]">
                      {effectiveAscId ? 'Ascension Awakening & Variant Respec' : 'Choose Your Class Ascension'}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-[#F6E2B3] tabular-nums inline-flex items-center gap-1.5">
                    <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{reapedSouls.toLocaleString()} Reaped Souls · {astralDustQty} Astral Dust</span>
                  </span>
                </div>
                {!ascensionUnlocked ? (
                  <p className="text-xs text-amber-200/90 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Locked — Reach Tier 10 in {archTree.title}, speak with <strong>Death on His Throne (12, 5)</strong>, inspect both the Stronghold Wings Hall &amp; Runic Affix Forge, and claim <strong>Death&apos;s Pale Seal</strong> to unlock Class Ascensions.
                    </span>
                  </p>
                ) : effectiveAscId ? (
                  <p className="text-xs text-[#CBD5E1]">
                    Your {archTree.title.replace(' Lineage', '')} path is ascended. Kneel at the Pale Altar anytime to respec between your lineage&apos;s two Class Ascension variants for {ASCENSION_RESPEC_COST.reapedSouls} Reaped Souls &amp; {ASCENSION_RESPEC_COST.astralDust} Astral Dust.
                  </p>
                ) : (
                  <p className="text-xs text-[#CBD5E1]">
                    Initial awakening at the Pale Altar is free. Ascending permanently transforms your silhouette, animated aura, and elevates Bosses, Raids &amp; Endgame Trials to Tier 12 (Lv. 300+).
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ascensionVariants.map((def) => {
                  const isActive = effectiveAscId === def.id;
                  const hasChosenBranch = Boolean(effectiveAscId);
                  const isOtherBranch = hasChosenBranch && !isActive;
                  const isDruid = def.id === 'warden_druid';
                  const canRespecHere = Boolean(isOtherBranch && onRespecAscension && canAffordAscRespec);
                  const buttonDisabled = isActive || !ascensionUnlocked || (isOtherBranch && !canRespecHere);

                  return (
                    <div
                      key={def.id}
                      className="rounded-2xl border p-4 flex flex-col justify-between gap-3.5 bg-[#17161C]"
                      style={{
                        borderColor: isActive ? def.accentHex : 'rgba(255,255,255,0.12)',
                        boxShadow: isActive ? `0 0 24px ${def.accentHex}28` : undefined,
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3.5">
                          <div
                            className="w-20 h-20 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden bg-[#0B0D13]"
                            style={{ borderColor: `${def.accentHex}66` }}
                          >
                            <AscensionSpriteSvg
                              ascensionId={def.id}
                              size={74}
                              druidForm={isDruid ? (previewDruidForm ?? hero.druidForm) : undefined}
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-[10px] font-mono uppercase tracking-wider font-bold" style={{ color: def.accentHex }}>
                              {def.title}
                            </p>
                            <h4 className="text-sm sm:text-base font-display font-bold text-[#F5F1ED] leading-tight">
                              {def.name}
                            </h4>
                            <p className="text-xs text-[#CBD5E1] leading-snug">{def.tagline}</p>
                            <p className="text-[11px] font-mono text-[#F6E2B3] pt-0.5 tabular-nums">
                              {def.statHighlights.join(' · ')}
                            </p>
                          </div>
                        </div>

                        {isDruid && (
                          <div className="rounded-xl bg-[#0D1017] border border-white/10 p-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                                Preview Combat Morph
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setPreviewDruidForm(null)}
                                  className="px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer"
                                  style={{
                                    borderColor: previewDruidForm === null ? '#10B981' : 'rgba(255,255,255,0.12)',
                                    backgroundColor: previewDruidForm === null ? 'rgba(16,185,129,0.22)' : '#141822',
                                    color: previewDruidForm === null ? '#F8FAFC' : '#9AA4B2',
                                  }}
                                >
                                  Humanoid
                                </button>
                                {DRUID_FORM_ORDER.map((fId) => {
                                  const fDef = DRUID_FORM_DEFS[fId];
                                  const selected = previewDruidForm === fId;
                                  return (
                                    <button
                                      key={fId}
                                      type="button"
                                      onClick={() => setPreviewDruidForm(fId)}
                                      className="px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer"
                                      style={{
                                        borderColor: selected ? fDef.accentHex : 'rgba(255,255,255,0.12)',
                                        backgroundColor: selected ? `${fDef.accentHex}26` : '#141822',
                                        color: selected ? '#F8FAFC' : '#9AA4B2',
                                      }}
                                    >
                                      {fDef.shortName}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            <p className="text-[11px] text-[#CBD5E1]">
                              {previewDruidForm
                                ? DRUID_FORM_DEFS[previewDruidForm].summary
                                : 'Default Humanoid Ascendant silhouette outside battle. Shift into Bear, Dire-Wolf, or Storm-Eagle mid-combat without losing Warden skills.'}
                            </p>
                          </div>
                        )}

                        <p className="text-xs text-[#9AA4B2] leading-relaxed italic">{def.lore}</p>

                        <div className="rounded-xl bg-[#0E1118] border border-white/8 p-3 space-y-1.5">
                          <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                            Ascended Mechanics
                          </p>
                          <ul className="space-y-1 text-xs text-[#E5E7EB]">
                            {def.bonusesSummary.map((line) => (
                              <li key={line} className="flex items-start gap-1.5">
                                <span style={{ color: def.accentHex }} className="font-bold leading-snug">+</span>
                                <span className="leading-snug">{line}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-[11px] text-rose-300/90 pt-1.5 border-t border-white/8">
                            Trade-off: {def.sacrificeSummary}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={buttonDisabled}
                        onClick={() => {
                          soundFx.playAscensionChord();
                          if (isOtherBranch && onRespecAscension) {
                            onRespecAscension(def.id);
                          } else {
                            onSelectAscension?.(def.id);
                          }
                        }}
                        className={`min-h-[42px] w-full px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 transition-colors ${
                          isActive
                            ? 'bg-emerald-950/50 border-emerald-400 text-emerald-200 cursor-default'
                            : isOtherBranch && canRespecHere
                              ? 'bg-[#1D2434] hover:bg-[#273147] border-amber-400/70 text-[#FEF08A] cursor-pointer shadow-lg'
                              : buttonDisabled
                                ? 'bg-[#10131C] border-white/10 text-[#64748B] cursor-not-allowed'
                                : 'text-[#0B0E14] cursor-pointer hover:brightness-110 shadow-lg'
                        }`}
                        style={
                          !isActive && !isOtherBranch && ascensionUnlocked
                            ? { backgroundColor: def.accentHex, borderColor: def.secondaryHex }
                            : undefined
                        }
                      >
                        {isActive ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Active Class Ascension</span>
                          </>
                        ) : isOtherBranch ? (
                          canRespecHere ? (
                            <>
                              <Sparkles className="w-4 h-4" />
                              <span>
                                Respec to {def.name} ({ASCENSION_RESPEC_COST.reapedSouls} Souls · {ASCENSION_RESPEC_COST.astralDust} Dust)
                              </span>
                            </>
                          ) : (
                            <span>
                              Need {ASCENSION_RESPEC_COST.reapedSouls} Reaped Souls &amp; {ASCENSION_RESPEC_COST.astralDust} Dust to Respec
                            </span>
                          )
                        ) : !ascensionUnlocked ? (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>Requires Tier 10</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Ascend at Pale Altar as {def.name}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : bastionTab === 'crafting' ? (
            (() => {
              const equippedIds = new Set(
                Object.values(hero.equippedSlots ?? {}).filter((id): id is string => Boolean(id))
              );
              const craftableEntries = (hero.lootInventory ?? [])
                .map((inst) => ({ inst, tpl: resolveLootInstanceTemplate(inst) }))
                .filter(
                  (entry): entry is { inst: typeof entry.inst; tpl: NonNullable<typeof entry.tpl> } =>
                    Boolean(entry.tpl && !entry.tpl.isUltraMythic)
                )
                .sort((a, b) => {
                  const aEq = equippedIds.has(a.inst.instanceId) ? 1 : 0;
                  const bEq = equippedIds.has(b.inst.instanceId) ? 1 : 0;
                  if (aEq !== bEq) return bEq - aEq;
                  return (b.tpl.minTier ?? 1) - (a.tpl.minTier ?? 1);
                });

              const activeEntry =
                craftableEntries.find((e) => e.inst.instanceId === selectedCraftInstanceId) ??
                craftableEntries[0];
              const activeAffixes = activeEntry
                ? resolveItemAffixes(activeEntry.inst, activeEntry.tpl, hero.tier)
                : [];
              const activeRarity = activeEntry
                ? activeEntry.inst.rarity ?? activeEntry.tpl.rarity
                : 'Basic';
              const limits = AFFIX_SLOT_LIMITS[activeRarity] ?? AFFIX_SLOT_LIMITS.Standard;
              const prefixCount = activeAffixes.filter((a) => a.kind === 'prefix').length;
              const suffixCount = activeAffixes.filter((a) => a.kind === 'suffix').length;
              const hasLocked = activeAffixes.some((a) => a.locked);
              const hasOpenSlot =
                prefixCount < limits.maxPrefixes || suffixCount < limits.maxSuffixes;

              const rerollSuffixCost = getCraftingActionCost('reroll_suffixes', activeRarity, hasLocked);
              const reforgeCost = getCraftingActionCost('reforge_unlocked', activeRarity, hasLocked);
              const augmentCost = getCraftingActionCost('augment_affix', activeRarity, hasLocked);

              return (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#141D29] border border-amber-400/35 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-amber-200 text-sm">
                        Bastion Affix Crafting Bench
                      </h3>
                      <p className="text-[11px] text-slate-300">
                        Lock up to 1 Prefix or Suffix, Reroll Suffixes, Reforge unlocked mods, or Augment open affix slots. (Ultra-Mythics keep fixed signature stats.)
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-200">
                      <span>Dust: {salvageMaterials.astral_dust ?? 0}</span>
                      <span>Mist: {salvageMaterials.sea_salt_mist_dust ?? 0}</span>
                      <span>Ore: {salvageMaterials.frost_iron_ore ?? 0}</span>
                      <span>Orichalcum: {salvageMaterials.sun_scorched_orichalcum ?? 0}</span>
                      <span>Void Frag: {salvageMaterials.void_star_fragments ?? 0}</span>
                    </div>
                  </div>

                  {craftableEntries.length === 0 ? (
                    <div className="rounded-xl bg-[#141822] border border-white/10 p-6 text-center text-slate-300">
                      No craftable non-Ultra-Mythic gear found in your bag or equipped slots.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {/* Item List */}
                      <div className="md:col-span-2 max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
                        {craftableEntries.map(({ inst, tpl }) => {
                          const style = getLootRarityDisplay(tpl);
                          const isEq = equippedIds.has(inst.instanceId);
                          const isSelected = activeEntry?.inst.instanceId === inst.instanceId;
                          return (
                            <button
                              key={inst.instanceId}
                              type="button"
                              onClick={() => setSelectedCraftInstanceId(inst.instanceId)}
                              className={`w-full text-left px-2.5 py-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-amber-950/35 border-amber-400'
                                  : 'bg-[#141822] hover:bg-[#1B2230] border-white/10'
                              }`}
                            >
                              <PixelSprite sprite={tpl.icon} size={28} />
                              <div className="min-w-0 flex-1">
                                <p className={`text-xs font-bold truncate ${style.textClass}`}>
                                  {tpl.name}
                                </p>
                                <p className="text-[10px] font-mono text-slate-400 truncate">
                                  {inst.rarity ?? tpl.rarity} · {tpl.slot}
                                  {isEq ? ' · Equipped' : ''}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Selected Item Crafting Panel */}
                      {activeEntry && (
                        <div className="md:col-span-3 rounded-xl bg-[#141822] border border-white/15 p-3.5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <PixelSprite sprite={activeEntry.tpl.icon} size={36} />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-white truncate">
                                  {activeEntry.tpl.name}
                                </p>
                                <p className="text-[10px] font-mono text-slate-300">
                                  {activeRarity} · Slots: {prefixCount}/{limits.maxPrefixes} Prefixes · {suffixCount}/{limits.maxSuffixes} Suffixes
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {activeAffixes.map((afx) => (
                              <div
                                key={afx.id}
                                className={`rounded-lg px-2.5 py-2 border flex items-center justify-between gap-2 ${
                                  afx.locked
                                    ? 'bg-amber-950/35 border-amber-400'
                                    : afx.kind === 'prefix'
                                      ? 'bg-sky-950/25 border-sky-400/35'
                                      : 'bg-[#10141F] border-white/12'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-mono font-bold text-white">
                                    [{afx.kind === 'prefix' ? 'P' : 'S'} · T{afx.tier}] {formatAffixLine(afx)}
                                  </p>
                                  <p className="text-[10px] font-mono text-slate-400">
                                    {afx.name} · Range [{afx.minRoll}–{afx.maxRoll}{afx.unit}]
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleItemAffixLock?.(activeEntry.inst.instanceId, afx.id)
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border shrink-0 cursor-pointer ${
                                    afx.locked
                                      ? 'bg-amber-500 text-black border-amber-300'
                                      : 'bg-[#182030] hover:bg-[#243047] text-slate-200 border-white/15'
                                  }`}
                                >
                                  {afx.locked ? 'Locked ✓' : 'Lock (1 Max)'}
                                </button>
                              </div>
                            ))}
                          </div>

                          {/* Crafting Actions */}
                          <div className="grid grid-cols-1 gap-2 pt-2 border-t border-white/10">
                            {(
                              [
                                {
                                  action: 'reroll_suffixes' as const,
                                  title: 'Reroll Suffixes',
                                  desc: 'Keeps Prefixes (and locked Suffix). Rerolls open Suffixes.',
                                  cost: rerollSuffixCost,
                                  disabledReason:
                                    limits.maxSuffixes <= 0
                                      ? 'No suffix slots'
                                      : activeAffixes.filter((a) => a.kind === 'suffix' && a.locked).length >=
                                          Math.max(limits.maxSuffixes, suffixCount)
                                        ? 'Suffix is locked'
                                        : null,
                                },
                                {
                                  action: 'reforge_unlocked' as const,
                                  title: hasLocked ? 'Reforge Unlocked (Keep Lock)' : 'Reforge All Affixes',
                                  desc: 'Rerolls all unlocked Prefixes & Suffixes.',
                                  cost: reforgeCost,
                                  disabledReason: null,
                                },
                                {
                                  action: 'augment_affix' as const,
                                  title: 'Augment Open Affix',
                                  desc: 'Adds a new Prefix or Suffix if an affix slot is open.',
                                  cost: augmentCost,
                                  disabledReason: !hasOpenSlot ? 'All affix slots full' : null,
                                },
                              ]
                            ).map((op) => {
                              const affordable = canAffordCraftingCost(
                                hero.gold,
                                salvageMaterials,
                                op.cost
                              );
                              const disabled = Boolean(op.disabledReason) || !affordable;
                              const matTxt = Object.entries(op.cost.materials)
                                .map(([k, v]) => `${v}× ${SALVAGE_MATERIALS[k as SalvageMaterialId]?.shortName ?? k}`)
                                .join(', ');
                              return (
                                <button
                                  key={op.action}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() =>
                                    onCraftItemAffixes?.(activeEntry.inst.instanceId, op.action)
                                  }
                                  className="w-full text-left px-3 py-2 rounded-xl bg-[#192131] hover:bg-[#232F46] disabled:opacity-45 border border-white/15 flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-[#F6E2B3]">{op.title}</p>
                                    <p className="text-[10px] text-slate-300">{op.desc}</p>
                                  </div>
                                  <span className="text-[10px] font-mono text-amber-200 text-right shrink-0">
                                    {op.disabledReason
                                      ? op.disabledReason
                                      : `${op.cost.gold}G + ${matTxt}`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <>
          {/* Active Stronghold Summary & Soul Crucible Collection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#141D29] border border-emerald-400/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <PixelFlaskCauldronIcon className="w-4 h-4 shrink-0" /> Soul-Crucible Cauldron
                </span>
                <span className="text-[10px] font-mono text-slate-300">
                  Next batch in {Math.floor(crucible.nextReadyInSec / 60)}m {crucible.nextReadyInSec % 60}s
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="rounded bg-black/35 p-1.5">
                  <span className="text-[10px] text-cyan-200 block">View Potions</span>
                  <strong className="text-sm text-white">{crucible.viewDistancePotions}</strong>
                </div>
                <div className="rounded bg-black/35 p-1.5">
                  <span className="text-[10px] text-emerald-200 block">Cleansing</span>
                  <strong className="text-sm text-white">{crucible.cleansingPotions}</strong>
                </div>
                <div className="rounded bg-black/35 p-1.5">
                  <span className="text-[10px] text-purple-200 block">Soul-Tonics</span>
                  <strong className="text-sm text-white">{crucible.soulTonics}</strong>
                </div>
              </div>
              <button
                type="button"
                disabled={totalBrewed <= 0}
                onClick={() => {
                  soundFx.playStrongholdUpgrade();
                  onCollectCrucible();
                }}
                className={`w-full py-2 rounded-lg font-bold cursor-pointer ${
                  totalBrewed > 0
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {totalBrewed > 0 ? `Collect ${totalBrewed} Brewed Draughts` : 'Distilling Reagents...'}
              </button>
            </div>

            <div className="rounded-xl bg-[#141D29] border border-amber-400/35 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200 flex items-center gap-1.5">
                  <PixelTrophyIcon className="w-4 h-4 shrink-0" /> Stronghold Aura &amp; Pedestals
                </span>
                <span className="text-[10px] font-mono text-amber-300">
                  {defeatedBossCount} Boss Trophies
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="rounded bg-black/35 px-2 py-1.5 flex justify-between">
                  <span className="text-slate-300">Crit Bonus</span>
                  <strong className="text-amber-300">+{bonuses.trophyCritPct}%</strong>
                </div>
                <div className="rounded bg-black/35 px-2 py-1.5 flex justify-between">
                  <span className="text-slate-300">Max Ward</span>
                  <strong className="text-purple-300">+{bonuses.trophyMaxWardPct}%</strong>
                </div>
                <div className="rounded bg-black/35 px-2 py-1.5 flex justify-between">
                  <span className="text-slate-300">Move Speed</span>
                  <strong className="text-sky-300">+{bonuses.mountSpeedBonusPct}%</strong>
                </div>
                <div className="rounded bg-black/35 px-2 py-1.5 flex justify-between">
                  <span className="text-slate-300">Vault Cap</span>
                  <strong className="text-emerald-300">{bonuses.inventoryCapacity}</strong>
                </div>
              </div>
              <p className="text-[10px] font-mono text-slate-400">
                Available Resources: {hero.gold.toLocaleString()} G · {reapedSouls} Reaped Souls
              </p>
            </div>
          </div>

          {/* 3 Upgradeable Wings */}
          <div className="space-y-2.5">
            {wings.map((w) => {
              const cost = getStrongholdUpgradeCost(w.key, w.level);
              const canAfford = Boolean(
                cost &&
                  hero.gold >= cost.gold &&
                  reapedSouls >= cost.reapedSouls &&
                  Object.entries(cost.materials).every(
                    ([matId, amt]) => (salvageMaterials[matId as SalvageMaterialId] ?? 0) >= (amt ?? 0)
                  )
              );
              return (
                <div
                  key={w.key}
                  className={`rounded-xl bg-[#151A25] border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${w.accentClass}`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {w.icon}
                      <h3 className="font-bold text-[#F3F4F6] text-sm">{w.title}</h3>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px] text-amber-200">
                        Lv {w.level}/5
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1]">{w.effectText}</p>
                    {cost && (
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          Upgrade Lv {cost.nextLevel}:
                          <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                          {cost.gold} G
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                          {cost.reapedSouls} Reaped Souls
                        </span>
                        {Object.entries(cost.materials).map(([mId, qty]) => (
                          <span key={mId} className="inline-flex items-center gap-1">
                            <PixelSalvageMaterialIcon materialId={mId as SalvageMaterialId} className="w-3.5 h-3.5 shrink-0" />
                            {qty}× {SALVAGE_MATERIALS[mId as SalvageMaterialId]?.shortName ?? mId}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {cost ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        soundFx.playStrongholdUpgrade();
                        onUpgradeWing(w.key);
                      }}
                      className={`px-3.5 py-2 rounded-lg font-bold shrink-0 cursor-pointer ${
                        canAfford
                          ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Upgrade to Lv {cost.nextLevel}
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-400/40 text-emerald-300 font-mono font-bold shrink-0">
                      Maxed (Lv 5)
                    </span>
                  )}
                </div>
              );
            })}
          </div>

            </>
          )}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 3. EUROPEAN COLOSSEUM TOURNAMENTS (4-ROUND ELIMINATION + WAGERS)
// =============================================================================

export interface ColosseumSessionState {
  active: boolean;
  arenaId: ColosseumArenaDef['id'];
  round: 1 | 2 | 3 | 4;
  wagerKind: 'gold' | 'souls';
  wagerAmount: number;
}

export function ColosseumTournamentModal({
  isOpen,
  hero,
  forgeEndgame,
  focusedArenaId,
  session,
  onClose,
  onStartTournament,
  onFightCurrentRound,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame: LocalForgeEndgameSave;
  focusedArenaId: ColosseumArenaDef['id'];
  session: ColosseumSessionState | null;
  onClose: () => void;
  onStartTournament: (arenaId: ColosseumArenaDef['id'], wagerKind: 'gold' | 'souls', wagerAmount: number) => void;
  onFightCurrentRound: () => void;
}) {
  const [selectedArenaId, setSelectedArenaId] = useState<ColosseumArenaDef['id']>(focusedArenaId);
  const [wagerKind, setWagerKind] = useState<'gold' | 'souls'>('gold');

  if (!isOpen) return null;

  const activeArenaId = session?.active ? session.arenaId : selectedArenaId;
  const arena = EUROPEAN_COLOSSEUMS.find((a) => a.id === activeArenaId) ?? EUROPEAN_COLOSSEUMS[0];
  const minWager = wagerKind === 'gold' ? arena.minGoldWager : arena.minSoulWager;
  const canWagerSouls = forgeEndgame.reapedSouls >= arena.minSoulWager;
  const effectiveWagerKind = wagerKind === 'souls' && !canWagerSouls ? 'gold' : wagerKind;
  const activeMinWager = effectiveWagerKind === 'gold' ? arena.minGoldWager : arena.minSoulWager;
  const canAffordStart =
    effectiveWagerKind === 'gold'
      ? hero.gold >= arena.minGoldWager
      : forgeEndgame.reapedSouls >= arena.minSoulWager;

  const isAscended = Boolean(getEffectiveAscensionId(hero));
  const roundPreview = buildColosseumRoundEnemyTemplate(
    arena,
    session?.active ? session.round : 1,
    hero.tier,
    hero.level,
    isAscended
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl rounded-2xl bg-[#161214] border-2 border-amber-400/55 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-[#211916] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <ColosseumArenaSvg64 className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                4-Round European Gladiator Bracket
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] truncate">
                {arena.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Colosseum Modal"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          {!session?.active && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {EUROPEAN_COLOSSEUMS.map((col) => {
                const selected = col.id === arena.id;
                const wonTitle = forgeEndgame.colosseumTitles.includes(col.championTitle);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setSelectedArenaId(col.id)}
                    className={`text-left rounded-xl border p-2.5 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#281E17] border-amber-400 text-[#F6E2B3]'
                        : 'bg-[#171315] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <p className="font-bold text-xs flex items-center justify-between gap-1">
                      <span className="truncate">{col.name}</span>
                      {wonTitle && <PixelCrownIcon className="w-4 h-4 shrink-0" />}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">
                      ({col.x}, {col.y}) · ×{col.payoutMultiplier} Payout
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-xl bg-[#1D1619] border border-white/10 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-amber-200">{arena.cityLabel}</span>
              <span className="text-[10px] font-mono text-emerald-300">
                Champion Title: “{arena.championTitle}”
              </span>
            </div>
            <p className="text-[11px] text-[#CBD5E1]">{arena.lore}</p>
          </div>

          {/* Current / Next Opponent Card */}
          <div className="rounded-xl bg-[#141720] border border-amber-400/35 p-3.5 flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-black/45 border border-white/15 flex items-center justify-center shrink-0">
              <PixelSprite sprite={roundPreview.opponent.sprite} size={42} />
            </div>
            <div className="flex-1 min-w-0 space-y-0.5">
              <p className="text-[10px] font-mono uppercase text-amber-300">
                Round {session?.active ? session.round : 1} of 4 · Rival {roundPreview.opponent.classLabel}
              </p>
              <h3 className="text-sm font-bold text-[#F3F4F6] truncate">{roundPreview.template.name}</h3>
              <p className="text-[11px] text-slate-300">
                Signature: {roundPreview.opponent.signatureSkillName} · T{roundPreview.template.tier} · Lv {roundPreview.template.level} · HP{' '}
                {roundPreview.template.hp.toLocaleString()}
              </p>
            </div>
          </div>

          {!session?.active ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWagerKind('gold')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                    effectiveWagerKind === 'gold'
                      ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                      : 'bg-black/30 border-white/10 text-slate-400'
                  }`}
                >
                  <PixelGoldCoinIcon className="w-4 h-4 shrink-0" />
                  Wager {arena.minGoldWager} Gold → {Math.round(arena.minGoldWager * arena.payoutMultiplier)} Gold
                </button>
                <button
                  type="button"
                  disabled={!canWagerSouls}
                  onClick={() => setWagerKind('souls')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                    effectiveWagerKind === 'souls'
                      ? 'bg-purple-950/60 border-purple-400 text-purple-200'
                      : !canWagerSouls
                        ? 'bg-black/20 border-white/5 text-slate-600 cursor-not-allowed'
                        : 'bg-black/30 border-white/10 text-slate-400'
                  }`}
                >
                  <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
                  Wager {arena.minSoulWager} Souls → {Math.round(arena.minSoulWager * arena.payoutMultiplier)} Souls
                </button>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canAffordStart}
                  onClick={() => {
                    soundFx.playColosseumGong();
                    onStartTournament(arena.id, effectiveWagerKind, activeMinWager);
                  }}
                  className={`px-4 py-2 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer ${
                    canAffordStart
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
                  Enter Tournament ({minWager} {effectiveWagerKind === 'gold' ? 'G' : 'Souls'})
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-mono text-amber-200">
                Active Wager: {session.wagerAmount} {session.wagerKind === 'gold' ? 'Gold' : 'Reaped Souls'} (×
                {arena.payoutMultiplier} on Round 4 Victory)
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFx.playColosseumGong();
                  onFightCurrentRound();
                }}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
                Fight Round {session.round}/4
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 4. POST-HADES STYGIAN SOUL-RIFT MODAL (STAGE 1 SHADE -> STAGE 2 GUARDIAN)
// =============================================================================

export function StygianRiftModal({
  isOpen,
  rift,
  hadesDefeated,
  stygianRiftsClosed,
  isAscended = false,
  onClose,
  onEnterRiftStage,
}: {
  isOpen: boolean;
  rift: StygianRiftState | null;
  hadesDefeated: boolean;
  stygianRiftsClosed: number;
  isAscended?: boolean;
  onClose: () => void;
  onEnterRiftStage: () => void;
}) {
  if (!isOpen || !rift) return null;

  const remainingSec = Math.max(0, Math.floor((rift.expiresAt - Date.now()) / 1000));
  const stageEnemyId = rift.stage === 'adds' ? 'stygian_rift_add' : rift.bossId;
  const rawEnemy = CUSTOM_ENDGAME_BESTIARY[stageEnemyId];
  const enemy = rawEnemy ? scaleCustomEndgameTemplateForAscension(rawEnemy, isAscended) : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-lg rounded-2xl bg-[#140B20] border-2 border-fuchsia-400/65 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#1E0F32] border-b border-fuchsia-400/25 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <StygianRiftSvg64 className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-fuchsia-300">
                Stygian Soul-Rift · ({rift.x}, {rift.y}) · {Math.floor(remainingSec / 60)}m {remainingSec % 60}s Left
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-fuchsia-100 truncate">
                {rift.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Stygian Rift Modal"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-fuchsia-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          <div className="rounded-xl bg-[#1B102D] border border-fuchsia-400/40 p-3.5 flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-xl bg-black/55 border border-fuchsia-400/35 flex items-center justify-center shrink-0">
              {rift.stage === 'adds' && <RiftPurpleAuraVfx size={64} />}
              <PixelSprite sprite={stageEnemyId} size={46} showAura={rift.stage === 'boss'} />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="text-[10px] font-mono uppercase text-fuchsia-300">
                {rift.stage === 'adds'
                  ? 'Stage 1/2 · Sever the Rift Vanguard'
                  : 'Stage 2/2 · Confront the Rift Guardian'}
                {enemy ? ` · T${enemy.tier} · Lv.${enemy.level}` : ''}
              </p>
              <h3 className="text-sm font-bold text-white truncate">{enemy?.name ?? rift.bossName}</h3>
              <p className="text-[11px] text-fuchsia-100/85">
                {enemy?.lore}
              </p>
              {enemy && (
                <p className="text-[10px] font-mono text-amber-200">
                  HP {enemy.hp.toLocaleString()} · ATK {enemy.atk} · MAG {enemy.mag}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-1 text-[11px] text-[#CBD5E1]">
            <p className="font-mono text-fuchsia-200 font-bold flex items-center gap-1.5">
              <PixelBuffAuraIcon className="w-4 h-4 shrink-0" /> Rift Collapse Spoils
            </p>
            <p>
              Closing this Rift awards Void-Star Fragments, +35 Reaped Souls, Ornate/Mythic Rift-Forged gear chance, and unlocks the <strong className="text-fuchsia-200">Stygian Harbinger</strong> skin.
            </p>
            <p className="text-[10px] font-mono text-slate-400">
              Rifts Closed: {stygianRiftsClosed} · Hades Seal Broken: {hadesDefeated ? 'Yes' : 'No'}
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
            >
              Step Back
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playStygianRiftHum();
                onEnterRiftStage();
              }}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-purple-700 hover:from-fuchsia-600 hover:to-purple-600 text-white font-bold flex items-center gap-1.5 border border-fuchsia-300/60 cursor-pointer"
            >
              <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
              {rift.stage === 'adds' ? 'Purge Stygian Shade' : `Challenge ${rift.bossName}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 5. DEATH'S PALE THRONE — 4TH HORSEMAN ENDGAME STORY QUESTLINE MODAL
// =============================================================================

export function DeathsBastionQuestModal({
  isOpen,
  hero,
  forgeEndgame,
  onClose,
  onClaimDeathsPaleSeal,
  onOpenDeathsLedger,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame: LocalForgeEndgameSave;
  onClose: () => void;
  onClaimDeathsPaleSeal: () => void;
  onOpenDeathsLedger: () => void;
}) {
  if (!isOpen) return null;

  const deathPortrait = getHdEnvDataUrl('bastion_death_throne');
  const qState = hero.paleBastionQuest;
  const visitedBothBuildings = Boolean(qState?.visitedWings && qState?.visitedCrafting);
  const sealClaimed =
    Boolean(qState?.ascensionTrialCompleted) ||
    Boolean(qState?.completed) ||
    Boolean(getEffectiveAscensionId(hero));
  const canClaimSeal = !sealClaimed && hero.tier >= 10 && visitedBothBuildings;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl rounded-2xl bg-[#12161F] border-2 border-[#E6DC96]/60 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-gradient-to-r from-[#1A202B] via-[#151D26] to-[#1A202B] border-b border-[#E6DC96]/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {deathPortrait ? (
              <img
                src={deathPortrait}
                alt="Death, 4th Horseman on His Pale Throne"
                className="w-14 h-14 rounded-xl border border-[#E6DC96]/45 bg-[#0B0E14] object-contain p-0.5 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl border border-[#E6DC96]/45 bg-[#0B0E14] flex items-center justify-center shrink-0">
                <PixelSprite sprite="death_fourth_horseman" size={44} showAura />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#34D399]">
                4th Horseman of the Apocalypse · North Keep Throne
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F7F2C6] truncate">
                Death&apos;s Pale Throne — Tier 10 Endgame Guide
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Death's Pale Throne"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-[#E6DC96] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          <div className="rounded-xl bg-[#161B26] border border-[#34D399]/35 p-3.5 space-y-2">
            <p className="text-[#F7F2C6] leading-relaxed italic">
              &ldquo;You shattered the Duat and claimed Tier 10, mortal. Welcome to my Pale Bastion. Walk its three halls to forge relics, harvest Reaped Souls, unseal your Ascended Class, and awaken Tier 12 trials.&rdquo;
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-[#CBD5E1]">
              <div className="rounded-lg bg-black/30 border border-white/10 p-2.5">
                <strong className="text-emerald-300 block mb-0.5">1. Stronghold Wings Hall (West · 6, 6)</strong>
                Brew Soul-Crucible potions, empower Trophy Pedestals, and expand Vault slots to 500.
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 p-2.5">
                <strong className="text-amber-300 block mb-0.5">2. Runic Affix Forge (East · 17, 6)</strong>
                Lock 1 Prefix/Suffix, Reroll Suffixes, Reforge mods, and Augment open affix slots.
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 p-2.5">
                <strong className="text-purple-300 block mb-0.5">3. Soul-Reaping Ledger &amp; Tartarus</strong>
                Harvest {TARTARUS_SOUL_REQUIREMENT} Reaped Souls (currently {forgeEndgame.reapedSouls}) to break the Tartarus Seal at ({GATES_OF_TARTARUS_COORDS.x}, {GATES_OF_TARTARUS_COORDS.y}).
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 p-2.5">
                <strong className="text-teal-300 block mb-0.5">4. Pale Altar Ascension (Center · 12, 9)</strong>
                Claim Death&apos;s Seal below to unlock your Ascended Class and elevate Bosses &amp; Raids to Tier 12 (Lv. 300+).
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
              Death&apos;s Bastion Endgame Questline
            </p>
            <div className="space-y-2">
              {DEATH_BASTION_QUEST_STEPS.map((st) => {
                const done = st.isComplete(hero);
                return (
                  <div
                    key={st.step}
                    className={`rounded-xl border p-3 flex items-start gap-3 ${
                      done
                        ? 'bg-emerald-950/35 border-emerald-400/55'
                        : 'bg-[#151923] border-white/10'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        done
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-black/40 border-white/15 text-slate-400'
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5" /> : <span className="font-mono text-[11px]">{st.step}</span>}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h4 className="font-bold text-[#F7F2C6]">{st.title}</h4>
                        <span className="text-[10px] font-mono text-[#E6DC96]/80">{st.subtitle}</span>
                      </div>
                      <p className="text-[11px] text-[#CBD5E1]">{st.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDeathsLedger();
              }}
              className="px-3 py-2 rounded-lg bg-[#1A202B] hover:bg-[#232C3C] border border-purple-400/40 text-purple-200 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
              Open Death&apos;s Soul-Reaping Ledger
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
              >
                Step Back
              </button>
              {canClaimSeal ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playAscensionChord();
                    onClaimDeathsPaleSeal();
                  }}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold flex items-center gap-1.5 border border-emerald-300/60 shadow-lg cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  Claim Death&apos;s Pale Seal (+250 Souls &amp; +5 Dust)
                </button>
              ) : sealClaimed ? (
                <span className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-400/45 text-emerald-300 font-mono font-bold inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Pale Altar Unsealed
                </span>
              ) : (
                <span className="px-3 py-2 rounded-lg bg-amber-950/50 border border-amber-400/40 text-amber-200 text-[11px] font-mono">
                  Inspect both West &amp; East Halls to claim Seal
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 6. AQUARIUS — ASTRAL ARCHIVE & CELESTIAL SPIRE EXPLANATION QUEST MODAL
// =============================================================================

export function AquariusSpireQuestModal({
  isOpen,
  hero,
  onClose,
  onClaimAquariusReward,
  onEnterShatteredGauntlet,
  onOpenConstellationWeb,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  onClose: () => void;
  onClaimAquariusReward: () => void;
  onEnterShatteredGauntlet: () => void;
  onOpenConstellationWeb: () => void;
}) {
  if (!isOpen) return null;

  const aquariusPortrait = getHdEnvDataUrl('astral_aquarius_leader');
  const clearedFloorOne = (hero.gauntletHighestFloor ?? 0) >= 1;
  const questCompleted = Boolean(hero.astralSpireQuest?.completed);
  const canClaimReward = clearedFloorOne && !questCompleted;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl rounded-2xl bg-[#110D1E] border-2 border-[#A855F7]/65 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-gradient-to-r from-[#1D1333] via-[#150E26] to-[#1D1333] border-b border-purple-400/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {aquariusPortrait ? (
              <img
                src={aquariusPortrait}
                alt="Aquarius, Celestial Leader of the Astral Archive"
                className="w-14 h-14 rounded-xl border border-purple-400/55 bg-[#090612] object-contain p-0.5 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl border border-purple-400/55 bg-[#090612] flex items-center justify-center shrink-0">
                <PixelSprite sprite="mage_t9_celestial" size={44} showAura />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#C084FC]">
                Astral Archive · Gateway in Japan ({ASTRAL_SPIRE_COORDS.x}, {ASTRAL_SPIRE_COORDS.y})
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F3E8FF] truncate">
                Aquarius — Keeper of the Celestial Spire
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Aquarius Observatory"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-purple-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          <div className="rounded-xl bg-[#19122B] border border-purple-400/40 p-3.5 space-y-2.5">
            <p className="text-[#F3E8FF] leading-relaxed italic">
              &ldquo;Welcome to the Astral Archive, wanderer. Above these Nedic ruins twists the Celestial Spire &amp; Shattered Gauntlet—an endless star-forged climb of astral lightning and void-nebulae. Hear its laws before you ascend.&rdquo;
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#E2D9F3]">
              <div className="rounded-lg bg-black/35 border border-purple-400/25 p-2.5">
                <strong className="text-[#C084FC] block mb-0.5">Persistent Vitals Across Floors</strong>
                Your current HP, Mana/Resource, Ward, Buffs &amp; Debuffs carry continuously from one floor to the next.
              </div>
              <div className="rounded-lg bg-black/35 border border-purple-400/25 p-2.5">
                <strong className="text-emerald-300 block mb-0.5">5th-Floor Astral Sanctuary</strong>
                Every 5th floor grants 1 choice: 60% Restorative Spring + Cleanse, Stacking Tower Boon, or Gamble for a Boss Rune.
              </div>
              <div className="rounded-lg bg-black/35 border border-purple-400/25 p-2.5">
                <strong className="text-amber-300 block mb-0.5">10th-Floor Guardians &amp; Checkpoints</strong>
                Defeating every 10th-floor Apex Guardian banks a permanent Checkpoint so future runs can resume deep in the Spire.
              </div>
              <div className="rounded-lg bg-black/35 border border-purple-400/25 p-2.5">
                <strong className="text-fuchsia-300 block mb-0.5">Constellation Web &amp; Tier 12 Scaling</strong>
                Earn Astral Dust in the Spire to unlock Star Nodes in the West Observatory; Ascended Heroes challenge Tier 12 (Lv. 300+) Guardians.
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-purple-300/85">
              Aquarius&apos;s Archive Briefing ({questCompleted ? 'Completed' : `Highest Floor: ${hero.gauntletHighestFloor ?? 0}`})
            </p>
            <div className="space-y-2">
              {AQUARIUS_SPIRE_QUEST_STEPS.map((st) => {
                const done = st.isComplete(hero);
                return (
                  <div
                    key={st.step}
                    className={`rounded-xl border p-3 flex items-start gap-3 ${
                      done
                        ? 'bg-purple-950/45 border-purple-400/60'
                        : 'bg-[#151024] border-white/10'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        done
                          ? 'bg-purple-500/25 border-purple-300 text-purple-200'
                          : 'bg-black/45 border-white/15 text-slate-400'
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5" /> : <span className="font-mono text-[11px]">{st.step}</span>}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h4 className="font-bold text-[#F3E8FF]">{st.title}</h4>
                        <span className="text-[10px] font-mono text-purple-300/80">{st.subtitle}</span>
                      </div>
                      <p className="text-[11px] text-[#D8CCF0]">{st.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterShatteredGauntlet();
                }}
                className="px-3 py-2 rounded-lg bg-[#271842] hover:bg-[#342158] border border-purple-400/55 text-purple-100 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
                Enter Shattered Gauntlet
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenConstellationWeb();
                }}
                className="px-3 py-2 rounded-lg bg-[#1A152C] hover:bg-[#261E40] border border-indigo-400/45 text-indigo-200 font-semibold cursor-pointer"
              >
                Constellation Web
              </button>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
              >
                Close
              </button>
              {canClaimReward ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playAscensionChord();
                    onClaimAquariusReward();
                  }}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold flex items-center gap-1.5 border border-purple-300/60 shadow-lg cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  Claim Archive Seal (+300 Souls &amp; +6 Dust)
                </button>
              ) : questCompleted ? (
                <span className="px-3 py-2 rounded-lg bg-purple-950/70 border border-purple-400/50 text-purple-200 font-mono font-bold inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Archive Seal Claimed
                </span>
              ) : (
                <span className="px-3 py-2 rounded-lg bg-[#1E1633] border border-purple-400/35 text-purple-200/85 text-[11px] font-mono">
                  Clear Floor 1+ to claim Aquarius&apos;s Seal
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 7. PALE BASTION — INTERACTIVE DPS TRAINING DUMMY
// =============================================================================

type DummyArmorPreset = 'unarmored' | 'raid_t10' | 'immortal_pillar';

const DUMMY_ARMOR_PRESETS: Record<
  DummyArmorPreset,
  { label: string; def: number; resPct: number }
> = {
  unarmored: { label: 'Construct (0 DEF · 0% RES)', def: 0, resPct: 0 },
  raid_t10: { label: 'Raid Vanguard (320 DEF · 30% RES)', def: 320, resPct: 30 },
  immortal_pillar: { label: 'Immortal Pillar (520 DEF · 45% RES)', def: 520, resPct: 45 },
};

export function PaleBastionTrainingDummyModal({
  isOpen,
  hero,
  forgeEndgame,
  onClose,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onClose: () => void;
}) {
  const [preset, setPreset] = useState<DummyArmorPreset>('raid_t10');
  const [allowCrits, setAllowCrits] = useState(true);
  const [weaknessActive, setWeaknessActive] = useState(false);
  const [totalParseDmg, setTotalParseDmg] = useState(0);
  const [turnsSimulated, setTurnsSimulated] = useState(0);
  const [peakHit, setPeakHit] = useState(0);
  const [lastHit, setLastHit] = useState<{ dmg: number; isCrit: boolean; skillName: string } | null>(null);

  if (!isOpen) return null;

  const stats = computeHeroTotalStats(hero, forgeEndgame);
  const armor = DUMMY_ARMOR_PRESETS[preset];
  const equippedSkillDefs = (hero.equippedActiveSkillIds ?? [])
    .map((id) => SKILL_CATALOG.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const simulateSkillStrike = (skillIndex: number, guaranteedDeterministic = false) => {
    const skill = equippedSkillDefs[skillIndex % Math.max(1, equippedSkillDefs.length)];
    const skillName = skill?.name ?? 'Basic Strike';
    const powerRatio = skill?.powerMultiplier ?? 1.25;
    const isMagic = skill ? skill.skillKind === 'spell' && skill.element !== 'physical' : stats.mag > stats.atk;
    const baseOffense = isMagic ? stats.mag : stats.atk;
    const rawPreMit = Math.max(20, baseOffense * powerRatio * (1 + stats.spd * 0.002));
    const afterDef = Math.max(rawPreMit * 0.3, rawPreMit - armor.def * 0.42);
    const afterRes = afterDef * (1 - armor.resPct / 100) * (weaknessActive ? 1.35 : 1);
    const isCrit =
      allowCrits &&
      (guaranteedDeterministic
        ? Math.random() * 100 < stats.crit
        : Math.random() * 100 < stats.crit);
    const dmg = Math.max(1, Math.round(afterRes * (isCrit ? 1.75 : 1)));
    return { dmg, isCrit, skillName };
  };

  const runSingleHit = () => {
    const hit = simulateSkillStrike(turnsSimulated, false);
    if (hit.isCrit) {
      soundFx.playTrueDamageFinisher();
    } else {
      soundFx.playHit();
    }
    setTotalParseDmg((d) => d + hit.dmg);
    setTurnsSimulated((t) => t + 1);
    setPeakHit((p) => Math.max(p, hit.dmg));
    setLastHit(hit);
  };

  const runSixTurnParse = () => {
    let sum = 0;
    let maxH = 0;
    let last = { dmg: 0, isCrit: false, skillName: 'Basic Strike' };
    for (let i = 0; i < 6; i++) {
      const h = simulateSkillStrike(turnsSimulated + i, true);
      sum += h.dmg;
      if (h.dmg > maxH) maxH = h.dmg;
      last = h;
    }
    soundFx.playTrueDamageFinisher();
    setTotalParseDmg((d) => d + sum);
    setTurnsSimulated((t) => t + 6);
    setPeakHit((p) => Math.max(p, maxH));
    setLastHit(last);
  };

  const avgDps = turnsSimulated > 0 ? Math.round(totalParseDmg / turnsSimulated) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl rounded-2xl bg-[#10141E] border-2 border-[#D4A24C]/65 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-[#171C28] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl border border-[#D4A24C]/55 bg-[#090D14] flex items-center justify-center shrink-0">
              <PixelSprite sprite="standing_stone_warden" size={34} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#FBBF24]">
                The Pale Bastion · Martial Proving Yard
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] truncate">
                Bastion DPS Training Dummy
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close DPS Training Dummy"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="rounded-lg bg-[#161B26] border border-white/10 p-2.5 text-center">
              <p className="text-[10px] text-slate-400">ATK / MAG</p>
              <p className="text-sm font-bold text-amber-200">
                {formatNumber(stats.atk)} / {formatNumber(stats.mag)}
              </p>
            </div>
            <div className="rounded-lg bg-[#161B26] border border-white/10 p-2.5 text-center">
              <p className="text-[10px] text-slate-400">CRIT / SPD</p>
              <p className="text-sm font-bold text-sky-200">
                {stats.crit}% · {stats.spd}
              </p>
            </div>
            <div className="rounded-lg bg-[#161B26] border border-white/10 p-2.5 text-center">
              <p className="text-[10px] text-slate-400">PARSE AVG / TURN</p>
              <p className="text-sm font-bold text-emerald-300">{formatNumber(avgDps)}</p>
            </div>
            <div className="rounded-lg bg-[#161B26] border border-white/10 p-2.5 text-center">
              <p className="text-[10px] text-slate-400">PEAK HIT</p>
              <p className="text-sm font-bold text-rose-300">{formatNumber(peakHit)}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#141925] border border-white/10 p-3 space-y-2.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
              Dummy Target Armor &amp; Modifiers
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DUMMY_ARMOR_PRESETS) as DummyArmorPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    preset === key
                      ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#FDE68A]'
                      : 'bg-[#0C1018] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {DUMMY_ARMOR_PRESETS[key].label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAllowCrits((c) => !c)}
                className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                  allowCrits
                    ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#0C1018] border-white/10 text-slate-400'
                }`}
              >
                Crits: {allowCrits ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setWeaknessActive((w) => !w)}
                className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                  weaknessActive
                    ? 'bg-purple-950/50 border-purple-400/60 text-purple-200'
                    : 'bg-[#0C1018] border-white/10 text-slate-400'
                }`}
              >
                Elemental Weakness (+35%): {weaknessActive ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B0E16] border border-[#D4A24C]/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono text-slate-400">
                Total Parse Damage ({turnsSimulated} turn{turnsSimulated === 1 ? '' : 's'})
              </p>
              <p className="text-xl font-mono font-extrabold text-[#FDE68A] tabular-nums">
                {formatNumber(totalParseDmg)}
              </p>
              {lastHit && (
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Last Strike: <strong className="text-white">{lastHit.skillName}</strong> dealt{' '}
                  <strong className={lastHit.isCrit ? 'text-amber-300' : 'text-sky-200'}>
                    {formatNumber(lastHit.dmg)}
                  </strong>
                  {lastHit.isCrit ? ' (CRIT!)' : ''}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={runSingleHit}
                className="px-3 py-2 rounded-lg bg-[#222B3D] hover:bg-[#2C374F] border border-[#D4A24C]/55 text-[#F6E2B3] font-semibold cursor-pointer"
              >
                Strike Dummy (1T)
              </button>
              <button
                type="button"
                onClick={runSixTurnParse}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold cursor-pointer"
              >
                6-Turn Burst Parse
              </button>
              <button
                type="button"
                onClick={() => {
                  setTotalParseDmg(0);
                  setTurnsSimulated(0);
                  setPeakHit(0);
                  setLastHit(null);
                }}
                className="px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
              Active Skill Rotation Estimate ({ARCHETYPE_TREES[hero.archetype].title})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {equippedSkillDefs.slice(0, 4).map((sk, idx) => {
                const est = simulateSkillStrike(idx, false);
                return (
                  <div
                    key={sk.id}
                    className="rounded-lg bg-[#161B26] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-slate-100 truncate">{sk.name}</span>
                    <span className="font-mono text-[11px] text-amber-200 tabular-nums shrink-0">
                      ~{formatNumber(est.dmg)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 8. OUTER REALM SANCTUARY MODAL (16 REALM IMMORTAL TRIALS + LOOT PREVIEW)
// =============================================================================

export function OuterRealmSanctuaryModal({
  realmId,
  heroTier,
  outerRealmProgress,
  isDevRealmsUnlocked = false,
  onClose,
  onChallengeImmortal,
}: {
  realmId: OuterRealmId | null;
  heroTier: number;
  outerRealmProgress: OuterRealmProgressState;
  isDevRealmsUnlocked?: boolean;
  onClose: () => void;
  onChallengeImmortal: (immortalId: ImmortalId) => void;
}) {
  if (!realmId) return null;

  const realm = OUTER_REALM_MAP[realmId];
  const imm = IMMORTAL_ENCOUNTERS[realm.immortalId];
  const bundle = getImmortalLootBundle(imm.id);
  const sealBroken = outerRealmProgress.brokenSealImmortalIds.includes(imm.id);
  const bestDmg = outerRealmProgress.bestDamageByImmortal[imm.id] ?? 0;
  const pctTowardSeal = Math.min(
    100,
    Math.round((bestDmg / Math.max(1, imm.sealDamageThreshold)) * 100)
  );
  const isAttuned =
    isDevRealmsUnlocked || outerRealmProgress.attunedRealmIds.includes(realm.id);
  const canEnterTrial = isDevRealmsUnlocked || heroTier >= 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3">
      <div
        className="w-full max-w-3xl rounded-2xl bg-[#0D1019] border-2 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        style={{ borderColor: `${realm.primaryHex}99` }}
      >
        <div
          className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(120deg, ${realm.glowHex}33, #0F131E 55%, ${realm.primaryHex}22)`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-16 h-16 rounded-xl bg-[#07090F] border flex items-center justify-center shrink-0 overflow-hidden"
              style={{ borderColor: `${realm.primaryHex}88` }}
            >
              <ImmortalSpriteSvg immortalId={imm.id} size={58} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider">
                <span style={{ color: realm.primaryHex }}>{realm.name}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{realm.anchorLabel}</span>
                {isAttuned && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-400/50 text-emerald-200">
                    Attuned
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-xl font-display font-bold text-[#F8FAFC] truncate">
                {imm.name} — {imm.title}
              </h2>
              <p className="text-[11px] text-[#CBD5E1] line-clamp-1">{imm.lore}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Realm Sanctuary"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          {/* Seal Threshold & DPS Benchmark Progress */}
          <div className="rounded-xl bg-[#131724] border border-white/10 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                    sealBroken
                      ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                      : 'bg-amber-950/50 border-amber-400/50 text-amber-200'
                  }`}
                >
                  {sealBroken ? 'REALM SEAL SHATTERED' : 'IMMORTAL DAMAGE-PUSH TRIAL'}
                </span>
                <span className="text-[11px] font-mono text-slate-300">
                  Enrage Wipe: Turn {imm.enrageTurn} · Weak: {ELEMENT_VISUALS[imm.weakness].shortLabel}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#FDE68A] tabular-nums">
                Best: {formatNumber(bestDmg)} / Seal {formatNumber(imm.sealDamageThreshold)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-black/55 border border-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${sealBroken ? 100 : pctTowardSeal}%`,
                  background: `linear-gradient(90deg, ${realm.primaryHex}, ${realm.secondaryHex})`,
                }}
              />
            </div>
          </div>

          {/* 3-Skill Escalating Rotation */}
          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Immortal Escalating Rotation (Unkillable DPS Benchmark)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {imm.skills.map((sk) => (
                <div
                  key={sk.id}
                  className={`rounded-xl border p-2.5 space-y-1 ${
                    sk.isEnrageWipe
                      ? 'bg-red-950/35 border-red-500/45'
                      : 'bg-[#141926] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-bold text-[11px] ${
                        sk.isEnrageWipe ? 'text-red-200' : 'text-[#F6E2B3]'
                      }`}
                    >
                      {sk.name}
                    </span>
                    <span
                      className={`text-[9px] font-mono uppercase ${ELEMENT_VISUALS[sk.element].textClass}`}
                    >
                      {ELEMENT_VISUALS[sk.element].shortLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{sk.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Loot Table Preview: 1 Ultra-Mythic + 3 Mythics + Normal Gear */}
          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Bespoke Immortal Vault (1 Ultra-Mythic · {bundle.mythics.length} Mythics · {bundle.normalGear.length} Gear)
            </p>
            <div className="rounded-xl border border-[#E5988E]/70 ultra-mythic-card p-3 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-bold text-rose-gold text-xs">{bundle.ultra.name}</span>
                <span className="px-1.5 py-0.5 rounded bg-[#E5988E]/20 border border-[#E5988E]/70 text-[9px] font-mono font-bold text-rose-gold">
                  ULTRA-MYTHIC · {bundle.ultra.slot}
                </span>
              </div>
              <p className="text-[11px] text-amber-100/90">{bundle.ultra.mythicAbility?.description ?? bundle.ultra.lore}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {bundle.mythics.map((m) => (
                <div
                  key={m.templateId}
                  className={`rounded-lg border p-2.5 ${RARITY_CONFIG.Mythic.borderClass} ${RARITY_CONFIG.Mythic.bgClass}`}
                >
                  <p className={`font-bold text-[11px] ${RARITY_CONFIG.Mythic.textClass}`}>{m.name}</p>
                  <p className="text-[10px] font-mono text-slate-300 mt-0.5">{m.slot} · Mythic</p>
                  <p className="text-[10px] text-slate-300 mt-1 leading-snug">{m.mythicAbility?.description ?? m.lore}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {bundle.normalGear.map((g) => (
                <span
                  key={g.templateId}
                  className="px-2 py-1 rounded bg-[#141926] border border-white/10 text-[10px] font-mono text-slate-300"
                >
                  {g.name} ({g.slot})
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 font-semibold cursor-pointer"
            >
              Return
            </button>
            <button
              type="button"
              disabled={!canEnterTrial}
              onClick={() => {
                onClose();
                onChallengeImmortal(imm.id);
              }}
              className={`px-4 py-2 rounded-lg font-bold text-white flex items-center gap-2 cursor-pointer ${
                canEnterTrial
                  ? 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-amber-600 hover:brightness-110 shadow-lg'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              {canEnterTrial
                ? `Challenge ${imm.name} (Turn ${imm.enrageTurn} DPS Push)`
                : 'Locked · Requires Hero Tier 10'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

