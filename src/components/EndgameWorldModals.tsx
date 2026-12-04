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
} from '../data/forgeEndgameData';
import { ARCHETYPE_TREES } from '../data/classData';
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
import { getLootRarityDisplay, resolveLootInstanceTemplate } from '../data/lootData';
import { ClassAscensionId, DruidFormId, HeroBuildState } from '../types/game';
import { preloadAscensionPairForArchetype } from '../utils/sprites/hdMobSprites';
import { AscensionSpriteSvg } from './AscensionSpriteSvg';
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
  onOpenBastion,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame: LocalForgeEndgameSave;
  onClose: () => void;
  onChallengeHades: () => void;
  onOpenBastion?: () => void;
}) {
  if (!isOpen) return null;

  const souls = forgeEndgame.reapedSouls;
  const pct = Math.min(100, Math.round((souls / TARTARUS_SOUL_REQUIREMENT) * 100));
  const canFightHades = souls >= TARTARUS_SOUL_REQUIREMENT;
  const hadesTemplate = CUSTOM_ENDGAME_BESTIARY.hades_underworld_boss;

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
              <p className="text-[10px] font-mono text-purple-200">
                Rewards: Mythic Underworld Gear, “Reaper of Tartarus” Title, Pale Reaper Skin & European Stygian Soul-Rifts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {onOpenBastion && (
              <button
                type="button"
                onClick={onOpenBastion}
                className="px-3 py-2 rounded-lg bg-[#19202B] hover:bg-[#222B3A] border border-cyan-400/45 text-cyan-200 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <PixelPaleBastionIcon className="w-4 h-4 shrink-0" />
                Visit Pale Bastion ({PALE_BASTION_COORDS.x},{PALE_BASTION_COORDS.y})
              </button>
            )}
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
  const [bastionTab, setBastionTab] = useState<'stronghold' | 'crafting' | 'pale_altar'>('stronghold');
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-3xl rounded-2xl bg-[#10151E] border-2 border-cyan-400/45 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 bg-[#151D2B] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <PaleBastionSvg64 className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                Homestead · Central Europe ({PALE_BASTION_COORDS.x}, {PALE_BASTION_COORDS.y})
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F3F4F6] truncate">
                Pale Bastion — Stronghold of the Pale Rider
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pale Bastion"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs: Stronghold Wings, Pale Altar (Class Ascension), Affix Crafting Bench */}
        <div className="px-4 py-2 bg-[#0D1119] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBastionTab('stronghold')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                bastionTab === 'stronghold'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-[#171E2C] text-slate-300 hover:bg-[#1F293B]'
              }`}
            >
              Stronghold Wings
            </button>
            <button
              type="button"
              onClick={() => setBastionTab('pale_altar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                bastionTab === 'pale_altar'
                  ? 'bg-[#D4A24C] text-[#0B0E14]'
                  : 'bg-[#171E2C] text-[#FDE68A] hover:bg-[#1F293B] border border-[#D4A24C]/35'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Pale Altar · Class Ascension</span>
            </button>
            <button
              type="button"
              onClick={() => setBastionTab('crafting')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                bastionTab === 'crafting'
                  ? 'bg-amber-600 text-white'
                  : 'bg-[#171E2C] text-amber-200/85 hover:bg-[#1F293B]'
              }`}
            >
              Affix Crafting Bench
            </button>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-300 inline-flex items-center gap-2">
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
                      Reach Tier 10 in {archTree.title} (or clear Tier 10+ Apex Raids, Shattered Gauntlet Floor 20+, Hades, or Gates of Tartarus) to kneel at the Pale Altar and Ascend.
                    </span>
                  </p>
                ) : effectiveAscId ? (
                  <p className="text-xs text-[#CBD5E1]">
                    Your {archTree.title.replace(' Lineage', '')} path is ascended. Kneel at the Pale Altar anytime to respec between your lineage&apos;s two Class Ascension variants for {ASCENSION_RESPEC_COST.reapedSouls} Reaped Souls &amp; {ASCENSION_RESPEC_COST.astralDust} Astral Dust.
                  </p>
                ) : (
                  <p className="text-xs text-[#CBD5E1]">
                    Initial awakening at the Pale Altar is free. Ascending permanently transforms your silhouette, animated aura, and combat mechanics across every arena.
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

  const roundPreview = buildColosseumRoundEnemyTemplate(
    arena,
    session?.active ? session.round : 1,
    hero.tier,
    hero.level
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
                Signature: {roundPreview.opponent.signatureSkillName} · Lv {roundPreview.template.level} · HP{' '}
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
  onClose,
  onEnterRiftStage,
}: {
  isOpen: boolean;
  rift: StygianRiftState | null;
  hadesDefeated: boolean;
  stygianRiftsClosed: number;
  onClose: () => void;
  onEnterRiftStage: () => void;
}) {
  if (!isOpen || !rift) return null;

  const remainingSec = Math.max(0, Math.floor((rift.expiresAt - Date.now()) / 1000));
  const stageEnemyId = rift.stage === 'adds' ? 'stygian_rift_add' : rift.bossId;
  const enemy = CUSTOM_ENDGAME_BESTIARY[stageEnemyId];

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
              </p>
              <h3 className="text-sm font-bold text-white truncate">{enemy?.name ?? rift.bossName}</h3>
              <p className="text-[11px] text-fuchsia-100/85">
                {enemy?.lore}
              </p>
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
