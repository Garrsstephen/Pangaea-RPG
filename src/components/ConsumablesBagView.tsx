import { useMemo, useState } from 'react';
import { BookOpen, Check } from '@/src/components/LucideIcons';
import {
  ARCHETYPE_TREES,
  CLASS_RESOURCE_BAR_THEMES,
  getClassManaPotionConfig,
} from '../data/classData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  RAID_BOSSES,
  RAID_CONSUMABLES,
  RAID_INTENSITY_CONFIG,
  RAID_INTENSITY_ORDER,
  clampValidRaidEncounterTier,
  getRaidIntensityConfig,
} from '../data/raidData';
import { CAMPAIGN_ZONES_BY_ID } from '../data/campaignZonesData';
import { computeHeroViewDistanceBreakdown, getHeroMaxResource } from '../data/lootData';
import {
  LocalForgeEndgameSave,
  SALVAGE_MATERIALS,
  SalvageMaterialId,
  createEmptySalvageBag,
} from '../data/forgeEndgameData';
import { ActivityLoadoutId, HeroBuildState, RaidConsumableTier, RaidIntensity } from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';
import {
  buildActiveSiegeCardData,
  buildBossRuneCardData,
  buildConsumableCardData,
  buildRaidRuneCardData,
  buildSalvageMaterialCardData,
  ConsumableCardKind,
} from '../utils/hubCardBuilders';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelBackpackIcon,
  PixelBuffAuraIcon,
  PixelEquipmentIcon,
  PixelRuneCrestIcon,
  PixelSalvageMaterialIcon,
  PixelShieldGuardIcon,
  PixelSoulFlameIcon,
} from './PixelUiIcons';

const INVENTORY_MATERIAL_GROUPS: Array<{
  id: string;
  title: string;
  ids: SalvageMaterialId[];
}> = [
  { id: 'coastal', title: 'Coastal', ids: ['tide_worn_pearl_shards', 'sea_salt_mist_dust'] },
  { id: 'alpine', title: 'Alpine', ids: ['frost_iron_ore', 'peak_crystal_dust'] },
  { id: 'heartland', title: 'Heartland', ids: ['ancient_oak_resin', 'astral_dust'] },
  { id: 'arid', title: 'Arid', ids: ['sun_scorched_orichalcum', 'desert_glass_dust'] },
  { id: 'relics', title: 'Relics', ids: ['void_star_fragments'] },
];

export type BagConsumableType =
  | 'health'
  | 'mana'
  | 'cleansing'
  | 'torch'
  | 'view_potion';

type InventorySubTab = 'draughts' | 'materials' | 'runes';

import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface ConsumablesBagViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave | null;
  onUseConsumable: (type: BagConsumableType) => void;
  onActivateRaidRune?: () => void;
  onActivateBossRune?: () => void;
  onResumeRaid?: (bossId: string) => void;
  onSetRaidIntensity?: (intensity: RaidIntensity) => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function ConsumablesBagView({
  hero,
  forgeEndgame,
  onUseConsumable,
  onResumeRaid,
  onSetRaidIntensity,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
  onOpenEncyclopaedia,
}: ConsumablesBagViewProps) {
  const [subTab, setSubTab] = useState<InventorySubTab>('draughts');
  const [materialGroupFilter, setMaterialGroupFilter] = useState<string>('all');
  const [inspectedCard, setInspectedCard] = useState<{
    card: EncyclopaediaCardData;
    primaryActionLabel?: string;
    onPrimaryAction?: () => void;
  } | null>(null);

  const activeSieges = Object.values(hero.activeRaids ?? {}).filter(
    (r) => r && r.currentHp > 0
  );
  const selectedIntensity: RaidIntensity = hero.raidIntensity ?? 'standard';
  const selectedIntensityCfg = getRaidIntensityConfig(selectedIntensity);
  const viewInfo = computeHeroViewDistanceBreakdown(hero);
  const archTree = ARCHETYPE_TREES[hero.archetype];
  const resTheme = CLASS_RESOURCE_BAR_THEMES[hero.archetype];
  const manaCfg = getClassManaPotionConfig(hero.archetype);
  const manaCount = hero.manaPotions ?? 2;
  const maxRes = getHeroMaxResource(hero, forgeEndgame);
  const currentRes = hero.resource ?? maxRes;

  const isAscended = Boolean(getEffectiveAscensionId(hero));
  const minRuneTier = isAscended ? 12 : clampValidRaidEncounterTier(hero.tier - 1);
  const maxRuneTier = isAscended ? 12 : clampValidRaidEncounterTier(hero.tier + 1);
  const minBossTier = isAscended ? 12 : Math.max(1, Math.min(10, hero.tier - 1));
  const maxBossTier = isAscended ? 12 : Math.max(1, Math.min(10, hero.tier + 1));

  const cleansingCount = hero.cleansingPotions ?? 0;
  const torchCount = hero.torches ?? 0;
  const viewPotionCount = hero.viewDistancePotions ?? 0;
  const bossRuneCount = hero.bossRunes ?? 0;
  const raidRuneCount = hero.raidRunes ?? 0;
  const activeAfflictions = hero.overworldAfflictions ?? [];
  const salvageMaterials = forgeEndgame?.salvageMaterials ?? createEmptySalvageBag();
  const totalMaterialsCount = Object.values(salvageMaterials).reduce(
    (sum, v) => sum + (v ?? 0),
    0
  );

  const visibleMaterials = useMemo(() => {
    const groups =
      materialGroupFilter === 'all'
        ? INVENTORY_MATERIAL_GROUPS
        : INVENTORY_MATERIAL_GROUPS.filter((g) => g.id === materialGroupFilter);
    return groups.flatMap((g) => g.ids.map((id) => ({ id, groupTitle: g.title })));
  }, [materialGroupFilter]);

  const openConsumableCard = (
    kind: ConsumableCardKind,
    qty: number,
    canUse: boolean,
    useLabel: string
  ) => {
    const card = buildConsumableCardData({
      kind,
      quantity: qty,
      hero,
      manaCfg,
      viewInfo,
    });
    setInspectedCard({
      card,
      primaryActionLabel: canUse ? useLabel : undefined,
      onPrimaryAction: canUse
        ? () => {
            onUseConsumable(kind);
            setInspectedCard(null);
          }
        : undefined,
    });
  };

  return (
    <div className="space-y-5">
      {/* Sub-Menu Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('draughts')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'draughts'
                ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelBackpackIcon className="w-4 h-4 shrink-0" />
            <span>Draughts &amp; Gear (5)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('materials')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'materials'
                ? 'bg-emerald-400 border-emerald-400 text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelSalvageMaterialIcon materialId="astral_dust" className="w-4 h-4 shrink-0" />
            <span>Materials ({totalMaterialsCount.toLocaleString()})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('runes')}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === 'runes'
                ? 'bg-rose-400 border-rose-400 text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelRuneCrestIcon className="w-4 h-4 shrink-0" />
            <span>
              Runes &amp; Raids ({bossRuneCount + raidRuneCount}
              {activeSieges.length > 0 ? ` · ${activeSieges.length} Live` : ''})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-[#9AA4B2]">
            {viewInfo.totalPct > 0
              ? `Sight +${viewInfo.totalPct}% · Tap card for details`
              : 'Tap any card to inspect'}
          </span>
          {onOpenEncyclopaedia && (
            <button
              type="button"
              onClick={() =>
                onOpenEncyclopaedia({
                  tab: 'guide',
                  chapterId: 'hud_controls',
                  articleId: 'radial_hub_status',
                })
              }
              title="Open Draughts, Sight & Radial Hub Guide in Encyclopaedia"
              aria-label="Open Draughts, Sight & Radial Hub Guide in Encyclopaedia"
              className="w-7 h-7 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* SUB-MENU 1: DRAUGHTS & FIELD GEAR */}
      {subTab === 'draughts' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Health Potion */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              openConsumableCard(
                'health',
                hero.potions,
                hero.potions > 0 && hero.hp < hero.maxHp,
                `Use Potion (${hero.potions})`
              )
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openConsumableCard(
                  'health',
                  hero.potions,
                  hero.potions > 0 && hero.hp < hero.maxHp,
                  `Use Potion (${hero.potions})`
                );
              }
            }}
            className="bg-[#141822] hover:bg-[#1A202D] border border-white/12 hover:border-[#EF4444]/45 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-[#0D1017] border border-[#EF4444]/40 flex items-center justify-center shrink-0">
                <PixelSprite sprite="item_health_potion" size={30} />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F3F4F6] truncate">
                  Reed-Honey Health Potion
                </h4>
                <p className="text-[11px] font-mono text-[#D4A24C] mt-0.5 tabular-nums">
                  ×{hero.potions} · +42% HP
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={hero.potions <= 0 || hero.hp >= hero.maxHp}
              onClick={(e) => {
                e.stopPropagation();
                onUseConsumable('health');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-40 text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Use
            </button>
          </div>

          {/* Resource / Mana Potion */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              openConsumableCard(
                'mana',
                manaCount,
                manaCfg.usesManaPotion && manaCount > 0 && currentRes < maxRes,
                `Use ${manaCfg.shortName} (${manaCount})`
              )
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openConsumableCard(
                  'mana',
                  manaCount,
                  manaCfg.usesManaPotion && manaCount > 0 && currentRes < maxRes,
                  `Use ${manaCfg.shortName} (${manaCount})`
                );
              }
            }}
            className="bg-[#141822] hover:bg-[#1A202D] border border-white/12 hover:border-white/25 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-lg bg-[#0D1017] border flex items-center justify-center shrink-0"
                style={{ borderColor: `${resTheme.accentHex}70` }}
              >
                <PixelSprite sprite="item_mana_potion" size={30} />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F3F4F6] truncate">
                  {manaCfg.potionName}
                </h4>
                <p className="text-[11px] font-mono text-[#D4A24C] mt-0.5 tabular-nums truncate">
                  ×{manaCount} ·{' '}
                  {manaCfg.usesManaPotion
                    ? manaCfg.resourceName
                    : `Unused (${archTree.title.split(' ')[0]})`}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!manaCfg.usesManaPotion || manaCount <= 0 || currentRes >= maxRes}
              onClick={(e) => {
                e.stopPropagation();
                onUseConsumable('mana');
              }}
              style={
                manaCfg.usesManaPotion
                  ? { backgroundColor: resTheme.accentHex }
                  : undefined
              }
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#252D3D] hover:brightness-110 disabled:opacity-40 text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {manaCfg.usesManaPotion ? 'Use' : 'Stored'}
            </button>
          </div>

          {/* Cleansing Potion */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              openConsumableCard(
                'cleansing',
                cleansingCount,
                cleansingCount > 0,
                `Purge Debuffs (${cleansingCount})`
              )
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openConsumableCard(
                  'cleansing',
                  cleansingCount,
                  cleansingCount > 0,
                  `Purge Debuffs (${cleansingCount})`
                );
              }
            }}
            className="bg-[#141822] hover:bg-[#1A202D] border border-teal-400/25 hover:border-teal-400/50 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-[#0D1017] border border-teal-400/50 flex items-center justify-center shrink-0">
                <PixelSprite sprite="item_cleansing_potion" size={30} />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F3F4F6] truncate">
                  Purifying Cleansing Potion
                </h4>
                <p className="text-[11px] font-mono text-teal-300 mt-0.5 tabular-nums truncate">
                  ×{cleansingCount}
                  {activeAfflictions.length > 0
                    ? ` · ${activeAfflictions.length} Active Debuff`
                    : ' · Purge All Debuffs'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={cleansingCount <= 0}
              onClick={(e) => {
                e.stopPropagation();
                onUseConsumable('cleansing');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Purge
            </button>
          </div>

          {/* Resin Exploration Torch */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              openConsumableCard(
                'torch',
                torchCount,
                torchCount > 0,
                viewInfo.torchSecs > 0
                  ? `Refresh Torch (${torchCount})`
                  : `Light Torch (${torchCount})`
              )
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openConsumableCard(
                  'torch',
                  torchCount,
                  torchCount > 0,
                  viewInfo.torchSecs > 0
                    ? `Refresh Torch (${torchCount})`
                    : `Light Torch (${torchCount})`
                );
              }
            }}
            className="bg-[#141822] hover:bg-[#1A202D] border border-orange-400/25 hover:border-orange-400/50 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-[#0D1017] border border-orange-400/50 flex items-center justify-center shrink-0">
                <PixelSprite sprite="item_torch" size={30} />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F3F4F6] truncate">
                  Resin Exploration Torch
                </h4>
                <p className="text-[11px] font-mono text-orange-300 mt-0.5 tabular-nums truncate">
                  ×{torchCount} · +3% Sight
                  {viewInfo.torchSecs > 0 ? ` · ${formatTimer(viewInfo.torchSecs)}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={torchCount <= 0}
              onClick={(e) => {
                e.stopPropagation();
                onUseConsumable('torch');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {viewInfo.torchSecs > 0 ? 'Refresh' : 'Light'}
            </button>
          </div>

          {/* View Distance Potion */}
          <div
            role="button"
            tabIndex={0}
            onClick={() =>
              openConsumableCard(
                'view_potion',
                viewPotionCount,
                viewPotionCount > 0,
                viewInfo.viewPotionSecs > 0
                  ? `Refresh Sight (${viewPotionCount})`
                  : `Drink Sight (${viewPotionCount})`
              )
            }
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openConsumableCard(
                  'view_potion',
                  viewPotionCount,
                  viewPotionCount > 0,
                  viewInfo.viewPotionSecs > 0
                    ? `Refresh Sight (${viewPotionCount})`
                    : `Drink Sight (${viewPotionCount})`
                );
              }
            }}
            className="bg-[#141822] hover:bg-[#1A202D] border border-cyan-400/30 hover:border-cyan-400/55 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-[#0D1017] border border-cyan-400/50 flex items-center justify-center shrink-0">
                <PixelSprite sprite="item_view_potion" size={30} />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F3F4F6] truncate">
                  View Distance Potion
                </h4>
                <p className="text-[11px] font-mono text-cyan-300 mt-0.5 tabular-nums truncate">
                  ×{viewPotionCount} · +20% Sight
                  {viewInfo.viewPotionSecs > 0
                    ? ` · ${formatTimer(viewInfo.viewPotionSecs)}`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={viewPotionCount <= 0}
              onClick={(e) => {
                e.stopPropagation();
                onUseConsumable('view_potion');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-xs font-semibold text-white shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {viewInfo.viewPotionSecs > 0 ? 'Refresh' : 'Drink'}
            </button>
          </div>
        </div>
      )}

      {/* SUB-MENU 2: CRAFTING & SALVAGE MATERIALS */}
      {subTab === 'materials' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMaterialGroupFilter('all')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                materialGroupFilter === 'all'
                  ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                  : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
              }`}
            >
              All Families (9)
            </button>
            {INVENTORY_MATERIAL_GROUPS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setMaterialGroupFilter(grp.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  materialGroupFilter === grp.id
                    ? 'bg-emerald-400 border-emerald-400 text-[#0D1017]'
                    : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
                }`}
              >
                {grp.title}
              </button>
            ))}
            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() =>
                  onOpenEncyclopaedia({
                    tab: 'guide',
                    chapterId: 'gear_crafting',
                    articleId: 'runic_affix_forge',
                  })
                }
                title="Open Runic Socket & Affix Forging Guide in Encyclopaedia"
                aria-label="Open Runic Socket & Affix Forging Guide in Encyclopaedia"
                className="ml-auto w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleMaterials.map(({ id, groupTitle }) => {
              const mat = SALVAGE_MATERIALS[id];
              const qty = salvageMaterials[id] ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setInspectedCard({
                      card: buildSalvageMaterialCardData(mat, qty),
                    })
                  }
                  className="text-left bg-[#141822] hover:bg-[#1A202D] border border-white/12 hover:border-[#D4A24C]/45 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#0B0E14] border border-white/10 flex items-center justify-center shrink-0">
                      <PixelSalvageMaterialIcon materialId={id} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-sm font-bold truncate"
                        style={{ color: mat.accentHex }}
                      >
                        {mat.name}
                      </p>
                      <p className="text-[11px] font-mono text-[#8892A0] truncate">
                        {groupTitle} Reagent
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-mono font-bold tabular-nums shrink-0 ${
                      qty > 0 ? 'text-[#F6E2B3]' : 'text-[#64748B]'
                    }`}
                  >
                    ×{qty.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-MENU 3: RUNES & ACTIVE RAIDS */}
      {subTab === 'runes' && (
        <div className="space-y-4">
          {onSaveActivityLoadout && onApplyActivityLoadout && (
            <ActivityLoadoutQuickBar
              hero={hero}
              onSaveLoadout={onSaveActivityLoadout}
              onApplyLoadout={onApplyActivityLoadout}
              recommendedPresetId="world_boss_raid"
              compact
            />
          )}

          {/* Compact Raid Intensity Bar */}
          <div className="rpg-panel-recessed rounded-xl border border-[#D4A24C]/35 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#F6E2B3] flex items-center gap-1.5 uppercase tracking-wider font-mono">
                  <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                  Raid Intensity
                </span>
                {onOpenEncyclopaedia && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEncyclopaedia({
                        tab: 'guide',
                        chapterId: 'stronghold_realms',
                        articleId: 'boss_raid_cooldowns',
                      })
                    }
                    title="Open Raid Intensity & Boss Respawn Rules in Encyclopaedia"
                    aria-label="Open Raid Intensity & Boss Respawn Rules in Encyclopaedia"
                    className="w-6 h-6 rounded-md bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span
                style={{ color: selectedIntensityCfg.accentHex }}
                className="text-[11px] font-mono font-bold tabular-nums"
              >
                {selectedIntensityCfg.shortLabel} · {selectedIntensityCfg.currencySummary}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {RAID_INTENSITY_ORDER.map((mode) => {
                const cfg = RAID_INTENSITY_CONFIG[mode];
                const isSelected = selectedIntensity === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSetRaidIntensity?.(mode)}
                    aria-pressed={isSelected}
                    className={`rounded-lg px-2.5 py-2 border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[#1D1710] border-[#D4A24C] shadow-[0_0_12px_rgba(212,162,76,0.2)]'
                        : 'bg-[#0D1017] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span
                      style={{ color: cfg.accentHex }}
                      className="text-xs font-bold truncate"
                    >
                      {cfg.shortLabel}
                    </span>
                    <span className="text-[10px] font-mono text-[#E2E8F0] tabular-nums shrink-0 flex items-center gap-1">
                      {isSelected && <Check className="w-3 h-3 text-[#D4A24C]" />}
                      +{cfg.hpBonusPct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Persistent Sieges */}
          {activeSieges.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                Active Persistent Sieges ({activeSieges.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeSieges.map((siege) => {
                  const bossDef = RAID_BOSSES[siege.bossId];
                  if (!bossDef) return null;
                  const hpPct = Math.max(
                    0,
                    Math.min(100, Math.round((siege.currentHp / Math.max(1, siege.maxHp)) * 100))
                  );
                  const boundOcc = Object.values(hero.summoningPads ?? {}).find(
                    (occ) => occ.kind === 'raid' && occ.enemyId === siege.bossId
                  );
                  const boundZoneName = boundOcc
                    ? CAMPAIGN_ZONES_BY_ID[boundOcc.zoneId]?.name ?? boundOcc.zoneId
                    : null;
                  return (
                    <div
                      key={siege.bossId}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setInspectedCard({
                          card: buildActiveSiegeCardData(siege, bossDef),
                          primaryActionLabel: boundOcc ? undefined : 'Engage Raid Siege',
                          onPrimaryAction: boundOcc
                            ? undefined
                            : () => {
                                onResumeRaid?.(siege.bossId);
                                setInspectedCard(null);
                              },
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.repeat) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectedCard({
                            card: buildActiveSiegeCardData(siege, bossDef),
                            primaryActionLabel: boundOcc ? undefined : 'Engage Raid Siege',
                            onPrimaryAction: boundOcc
                              ? undefined
                              : () => {
                                  onResumeRaid?.(siege.bossId);
                                  setInspectedCard(null);
                                },
                          });
                        }
                      }}
                      className="rpg-panel-recessed rounded-xl border border-[#D4A24C]/55 hover:border-[#D4A24C] p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-[#D4A24C]/45 flex items-center justify-center shrink-0">
                          <PixelSprite sprite={bossDef.sprite} size={36} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="text-sm font-bold text-[#F6E2B3] truncate">
                            {bossDef.name}
                          </h5>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#9AA4B2] tabular-nums mt-0.5">
                            <span>T{siege.tier} · {hpPct}% HP</span>
                            {siege.enrageStacks > 0 && (
                              <span className="text-rose-300 inline-flex items-center gap-0.5">
                                <PixelSoulFlameIcon className="w-3 h-3" />×{siege.enrageStacks}
                              </span>
                            )}
                            {siege.currentShieldGateHp > 0 && (
                              <span className="text-sky-300 inline-flex items-center gap-0.5">
                                <PixelShieldGuardIcon className="w-3 h-3" />Gate
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {boundZoneName ? (
                        <span className="px-2.5 py-1.5 rounded-lg bg-[#241317] border border-rose-400/45 text-[10px] font-mono font-bold text-rose-200 shrink-0 whitespace-nowrap">
                          Pad · {boundZoneName}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onResumeRaid?.(siege.bossId);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg rpg-btn-bronze text-xs font-bold shrink-0 whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
                        >
                          <PixelEquipmentIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>Engage</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Act Summoning Pads Info & Bound Pad Locations */}
          {(() => {
            const boundPads = Object.values(hero.summoningPads ?? {});
            return (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#C084FC]/40 bg-[#171226]/90 p-3.5 space-y-1">
                  <p className="text-xs font-bold text-[#E9D5FF] uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <PixelRuneCrestIcon className="w-4 h-4 shrink-0" />
                    Act Summoning Pads
                  </p>
                  <p className="text-xs text-[#C8BEB4]">
                    Travel to any Act zone&apos;s Summoning Pad in the world to spend Boss Runes, Pantheon Raid Runes, and Tier 5–10 Raid Tomes. Summoned foes remain bound on that pad until killed.
                  </p>
                </div>

                {boundPads.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                      Bound Summoning Pads ({boundPads.length})
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {boundPads.map((occ) => {
                        const zDef = CAMPAIGN_ZONES_BY_ID[occ.zoneId];
                        return (
                          <div
                            key={occ.zoneId}
                            className="rpg-panel-recessed rounded-xl border border-rose-400/50 p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-rose-400/45 flex items-center justify-center shrink-0">
                                <PixelSprite sprite={occ.sprite} size={34} />
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs sm:text-sm font-bold text-[#F6E2B3] truncate">
                                  {occ.name}
                                </h5>
                                <p className="text-[11px] font-mono text-rose-300 truncate tabular-nums">
                                  {zDef ? `${zDef.actTitle} · ${zDef.name}` : occ.zoneId} · T{occ.tier} Lv.{occ.level}
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-400/40 text-[10px] font-mono uppercase tracking-wider text-rose-200 shrink-0">
                              Awaiting on Pad
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Boss Rune & Pantheon Raid Rune Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setInspectedCard({
                  card: buildBossRuneCardData(hero.tier, bossRuneCount, isAscended),
                })
              }
              onKeyDown={(e) => {
                if (e.repeat) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInspectedCard({
                    card: buildBossRuneCardData(hero.tier, bossRuneCount, isAscended),
                  });
                }
              }}
              className={`bg-[#141822] hover:bg-[#1A202D] border rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                bossRuneCount > 0 ? 'border-rose-400/45' : 'border-white/10 opacity-85'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-rose-400/45 flex items-center justify-center shrink-0">
                  <PixelSprite sprite="item_boss_rune" size={32} />
                </div>
                <div className="min-w-0">
                  <h5 className="text-sm font-bold text-[#F3F4F6] truncate">
                    Boss Summoning Rune
                  </h5>
                  <p className="text-[11px] font-mono text-rose-300 tabular-nums mt-0.5">
                    Owned: {bossRuneCount} · Spend at Act Pads ({isAscended ? 'T12 (Lv.300)' : `T${minBossTier}–T${maxBossTier}`})
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-400/35 text-[10px] font-mono uppercase tracking-wider text-rose-200 shrink-0">
                Act Pad
              </span>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setInspectedCard({
                  card: buildRaidRuneCardData(hero.tier, raidRuneCount, selectedIntensity, isAscended),
                })
              }
              onKeyDown={(e) => {
                if (e.repeat) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInspectedCard({
                    card: buildRaidRuneCardData(hero.tier, raidRuneCount, selectedIntensity, isAscended),
                  });
                }
              }}
              className={`bg-[#141822] hover:bg-[#1A202D] border rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                raidRuneCount > 0 ? 'border-[#D4A24C]/55' : 'border-white/10 opacity-85'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-[#0B0E14] border border-[#D4A24C]/45 flex items-center justify-center shrink-0">
                  <PixelSprite sprite="item_raid_rune" size={32} />
                </div>
                <div className="min-w-0">
                  <h5 className="text-sm font-bold text-[#F3F4F6] truncate">
                    Pantheon Raid Rune
                  </h5>
                  <p className="text-[11px] font-mono text-[#D4A24C] tabular-nums mt-0.5">
                    Owned: {raidRuneCount} · Spend at Act Pads ({isAscended ? 'T12 (Lv.300)' : `T${minRuneTier}–T${maxRuneTier}`})
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-amber-950/60 border border-[#D4A24C]/40 text-[10px] font-mono uppercase tracking-wider text-[#F6E2B3] shrink-0">
                Act Pad
              </span>
            </div>
          </div>

          {/* Tiered Raid Summoning Tomes (T5–T10) */}
          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#C084FC] font-bold">
              Tiered Raid Tomes (T5–T10)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {([5, 6, 7, 8, 9, 10] as RaidConsumableTier[]).map((t) => {
                const tome = RAID_CONSUMABLES[t];
                const qty = hero.raidConsumables?.[t] ?? 0;
                return (
                  <div
                    key={t}
                    className={`rounded-xl border p-3 flex items-center gap-2.5 ${
                      qty > 0
                        ? 'bg-[#171324] border-[#C084FC]/50'
                        : 'bg-[#11141C] border-white/10 opacity-75'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#0B0E14] border border-[#C084FC]/35 flex items-center justify-center shrink-0">
                      <PixelSprite sprite={tome.sprite} size={28} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F3F4F6] truncate">
                        T{t} Raid Tome
                      </div>
                      <div className="text-[11px] font-mono text-[#C084FC] tabular-nums">
                        Owned: ×{qty}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {inspectedCard && (
        <EncyclopaediaCardModal
          card={inspectedCard.card}
          primaryActionLabel={inspectedCard.primaryActionLabel}
          onPrimaryAction={inspectedCard.onPrimaryAction}
          onClose={() => setInspectedCard(null)}
        />
      )}
    </div>
  );
}
