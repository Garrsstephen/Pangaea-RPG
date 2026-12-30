import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  BookOpen,
  Check,
  Eye,
  Search,
  Trash2,
  X,
} from '@/src/components/LucideIcons';
import { ARCHETYPE_TREES, ArchetypeId } from '../data/classData';
import { CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import {
  EQUIPMENT_LOOT_POOL,
  EQUIPMENT_SLOTS,
  MYTHIC_HYBRID_DAMAGE_CAP_PCT,
  RARITY_ORDER,
  canEquipTemplateInSlot,
  canPairOffHandWithWeapon,
  computeSlotAwareEquipmentDiff,
  computeWeaponRuleBonuses,
  formatClassRestriction,
  getArmourPieceProfile,
  getBalancedRaidMythicPool,
  getDualWieldStatInfo,
  getEquipmentTooltipText,
  getEquippedSlotItems,
  getItemEquipBlockReason,
  getItemWeaponStatPolicy,
  getLootRarityDisplay,
  getWeaponHandedness,
  getWeaponPassiveSummary,
  getWeaponSubtypeLabel,
  isBowWeapon,
  isCrossbowWeapon,
  isHeroUnarmed,
  isItemUsableByClass,
  isQuarterstaffWeapon,
  isQuiverOffHand,
  isShieldEquipment,
  isSwordWeapon,
  isTwoHandedWeapon,
  isUltraMythicItem,
  resolveLootInstanceTemplate,
  scaleLootInstanceStats,
  scaleLootStats,
  scaleLootStatsWithMultiplier,
} from '../data/lootData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  RUNE_BY_ID,
  RUNE_FORGE_CATALOG,
  SALVAGE_MATERIALS,
  SalvageMaterialId,
  LocalForgeEndgameSave,
  computeEquippedRegionalSets,
  computeSalvageYield,
  createEmptySalvageBag,
  getTemplateRegionalSet,
  inferItemDropBiome,
} from '../data/forgeEndgameData';
import { computeEquippedZoneSets, getItemZoneSet } from '../data/zoneSetsData';
import {
  EquipmentSlot,
  HeroBuildState,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
} from '../types/game';
import { RAID_BOSSES } from '../data/raidData';
import { getDungeonThemeMeta } from '../data/dungeonData';
import { formatAffixLine, getAffixCategoryBadgeLabel, resolveItemAffixes } from '../data/affixCraftingData';
import { soundFx } from '../utils/soundFx';
import { buildWeaponCardData } from '../utils/encyclopaediaCardBuilders';
import { buildRuneSpecCardData } from '../utils/hubCardBuilders';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelBackpackIcon,
  PixelBuffAuraIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelGoldCoinIcon,
  PixelLockPadlockIcon,
  PixelRuneAnvilIcon,
  PixelRuneCrestIcon,
  PixelSalvageMaterialIcon,
} from './PixelUiIcons';

interface LootVaultViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  inventoryCapacity?: number;
  onAssignEquipmentSlot: (slot: EquipmentSlot, instanceId: string | null) => void;
  onSalvageLootItem: (instanceId: string) => void;
  onForgeAndSocketRune?: (slot: EquipmentSlot, runeId: string) => void;
  onUnsocketRune?: (slot: EquipmentSlot) => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type InventorySubTab = 'equipped' | 'bag' | 'rune_forge' | 'boss_mythics';
type ClassFilter = 'all' | 'usable' | ArchetypeId;
type EquipmentSortOption =
  | 'recommended'
  | 'rarity_desc'
  | 'atk_desc'
  | 'mag_desc'
  | 'def_desc'
  | 'spd_desc'
  | 'roll_desc'
  | 'tier_desc';

export function LootVaultView({
  hero,
  forgeEndgame,
  inventoryCapacity = 350,
  onAssignEquipmentSlot,
  onSalvageLootItem,
  onForgeAndSocketRune,
  onUnsocketRune,
  onOpenEncyclopaedia,
}: LootVaultViewProps) {
  const [subTab, setSubTab] = useState<InventorySubTab>('equipped');
  const [selectedEquippedSlot, setSelectedEquippedSlot] = useState<EquipmentSlot>('Weapon');
  const [bagSearch, setBagSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState<EquipmentSlot | 'All'>('All');
  const [rarityFilter, setRarityFilter] = useState<LootRarity | 'UltraMythic' | 'All'>('All');
  const [classFilter, setClassFilter] = useState<ClassFilter>('all');
  const [sortBy, setSortBy] = useState<EquipmentSortOption>('recommended');
  const [bagVisibleCount, setBagVisibleCount] = useState(48);
  const [mythicBossFilter, setMythicBossFilter] = useState<string>('all');
  const [showVaultBreakdown, setShowVaultBreakdown] = useState(false);
  const [selectedForgeSlot, setSelectedForgeSlot] = useState<EquipmentSlot>('Weapon');
  const [forgePulseMsg, setForgePulseMsg] = useState<string | null>(null);
  const [inspectedTarget, setInspectedTarget] = useState<{
    inst: LootItemInstance;
    tpl: LootItemTemplate;
    equippedSlot?: EquipmentSlot | null;
  } | null>(null);
  const [inspectedCardModal, setInspectedCardModal] = useState<{
    card: EncyclopaediaCardData;
    primaryActionLabel?: string;
    onPrimaryAction?: () => void;
  } | null>(null);
  const [pendingSalvageConfirm, setPendingSalvageConfirm] = useState<{
    inst: LootItemInstance;
    tpl: LootItemTemplate;
    yieldInfo: ReturnType<typeof computeSalvageYield>;
  } | null>(null);

  const materials = forgeEndgame?.salvageMaterials ?? createEmptySalvageBag();
  const socketedRunes = forgeEndgame?.socketedSlotRunes ?? {};
  const rollPctMap = forgeEndgame?.itemRarityRollPcts;
  const dropBiomeMap = forgeEndgame?.itemDropBiomes;

  const regionalSetsSummary = useMemo(
    () => computeEquippedRegionalSets(hero, resolveLootInstanceTemplate, dropBiomeMap),
    [hero, dropBiomeMap]
  );
  const zoneSetsSummary = useMemo(
    () => computeEquippedZoneSets(hero, resolveLootInstanceTemplate),
    [hero]
  );

  const equippedMap = useMemo(() => getEquippedSlotItems(hero), [hero]);
  const dualWieldInfo = useMemo(() => getDualWieldStatInfo(hero), [hero]);
  const weaponRuleBonuses = useMemo(() => computeWeaponRuleBonuses(hero), [hero]);
  const isUnarmed = useMemo(() => isHeroUnarmed(hero), [hero]);
  const isQuarterstaffEquipped = useMemo(
    () => isQuarterstaffWeapon(equippedMap.Weapon?.template),
    [equippedMap.Weapon]
  );
  const isSwordEquipped = useMemo(
    () => isSwordWeapon(equippedMap.Weapon?.template),
    [equippedMap.Weapon]
  );
  const isBowEquipped = useMemo(
    () => isBowWeapon(equippedMap.Weapon?.template),
    [equippedMap.Weapon]
  );
  const isCrossbowEquipped = useMemo(
    () => isCrossbowWeapon(equippedMap.Weapon?.template),
    [equippedMap.Weapon]
  );
  const isQuiverEquipped = useMemo(
    () => isQuiverOffHand(equippedMap['Off-Hand']?.template),
    [equippedMap['Off-Hand']]
  );
  const equippedInstanceSet = useMemo(
    () => new Set(Object.values(hero.equippedSlots ?? {}).filter(Boolean) as string[]),
    [hero.equippedSlots]
  );

  const setCountById = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of regionalSetsSummary.sets) {
      map.set(s.set.id, s.equippedCount);
    }
    return map;
  }, [regionalSetsSummary]);
  const zoneSetCountById = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of zoneSetsSummary.sets) {
      map.set(s.set.zoneId, s.equippedCount);
    }
    return map;
  }, [zoneSetsSummary]);

  const effectiveAscId = getEffectiveAscensionId(hero);
  const isBerserkerAsc = effectiveAscId === 'warrior_berserker';
  const isDreadnoughtAsc = effectiveAscId === 'warrior_dreadnought';

  const allBagEntries = useMemo(() => {
    return (hero.lootInventory ?? [])
      .map((inst) => ({ inst, tpl: resolveLootInstanceTemplate(inst) }))
      .filter(
        (entry): entry is { inst: typeof entry.inst; tpl: NonNullable<typeof entry.tpl> } =>
          Boolean(entry.tpl)
      );
  }, [hero.lootInventory]);

  // Compatible candidates in bag for the active slot swap drawer
  const slotSwapCandidates = useMemo(() => {
    return allBagEntries
      .filter(({ inst, tpl }) => {
        if (equippedInstanceSet.has(inst.instanceId)) return false;
        if (!isItemUsableByClass(tpl, hero.archetype, effectiveAscId)) return false;
        if (selectedEquippedSlot === 'Off-Hand') {
          if (!canEquipTemplateInSlot(tpl, 'Off-Hand', effectiveAscId)) return false;
          if (isBerserkerAsc && isShieldEquipment(tpl)) return false;
          if (isDreadnoughtAsc && !isShieldEquipment(tpl)) return false;
          if (dualWieldInfo.isOffHandLockedByTwoHander) return false;
          if (isBowEquipped && !isQuiverOffHand(tpl)) return false;
          return canPairOffHandWithWeapon(equippedMap.Weapon?.template, tpl, effectiveAscId);
        }
        return tpl.slot === selectedEquippedSlot;
      })
      .sort((a, b) => {
        const rDiff = RARITY_ORDER.indexOf(b.tpl.rarity) - RARITY_ORDER.indexOf(a.tpl.rarity);
        if (rDiff !== 0) return rDiff;
        return (b.tpl.minTier ?? 1) - (a.tpl.minTier ?? 1);
      });
  }, [
    allBagEntries,
    equippedInstanceSet,
    hero.archetype,
    selectedEquippedSlot,
    effectiveAscId,
    isBerserkerAsc,
    isDreadnoughtAsc,
    dualWieldInfo.isOffHandLockedByTwoHander,
    isBowEquipped,
    equippedMap.Weapon,
  ]);

  const filteredBagItems = useMemo(() => {
    const q = bagSearch.trim().toLowerCase();
    return allBagEntries
      .filter((entry) => {
        if (q) {
          const hit =
            entry.tpl.name.toLowerCase().includes(q) ||
            entry.tpl.slot.toLowerCase().includes(q) ||
            entry.tpl.rarity.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (slotFilter === 'All') return true;
        if (slotFilter === 'Off-Hand') {
          return canEquipTemplateInSlot(entry.tpl, 'Off-Hand', effectiveAscId);
        }
        return entry.tpl.slot === slotFilter;
      })
      .filter((entry) => {
        if (rarityFilter === 'All') return true;
        if (rarityFilter === 'UltraMythic') {
          return entry.tpl.rarity === 'Mythic' && Boolean(entry.tpl.isUltraMythic);
        }
        return entry.tpl.rarity === rarityFilter;
      })
      .filter((entry) => {
        if (classFilter === 'all') return true;
        if (classFilter === 'usable') {
          return isItemUsableByClass(entry.tpl, hero.archetype, effectiveAscId);
        }
        return isItemUsableByClass(
          entry.tpl,
          classFilter,
          classFilter === hero.archetype ? effectiveAscId : undefined
        );
      })
      .sort((a, b) => {
        if (sortBy === 'recommended') {
          const eqA = equippedInstanceSet.has(a.inst.instanceId) ? 1 : 0;
          const eqB = equippedInstanceSet.has(b.inst.instanceId) ? 1 : 0;
          if (eqA !== eqB) return eqB - eqA;
          const usableA = isItemUsableByClass(a.tpl, hero.archetype, effectiveAscId) ? 1 : 0;
          const usableB = isItemUsableByClass(b.tpl, hero.archetype, effectiveAscId) ? 1 : 0;
          if (usableA !== usableB) return usableB - usableA;
          return RARITY_ORDER.indexOf(b.tpl.rarity) - RARITY_ORDER.indexOf(a.tpl.rarity);
        }
        if (sortBy === 'rarity_desc') {
          const rDiff = RARITY_ORDER.indexOf(b.tpl.rarity) - RARITY_ORDER.indexOf(a.tpl.rarity);
          if (rDiff !== 0) return rDiff;
        }
        const sa = scaleLootInstanceStats(a.inst, a.tpl, hero.tier, hero.level, rollPctMap);
        const sb = scaleLootInstanceStats(b.inst, b.tpl, hero.tier, hero.level, rollPctMap);
        if (sortBy === 'atk_desc') return sb.atk - sa.atk;
        if (sortBy === 'mag_desc') return sb.mag - sa.mag;
        if (sortBy === 'def_desc') return sb.def - sa.def;
        if (sortBy === 'spd_desc') return sb.spd - sa.spd;
        if (sortBy === 'roll_desc') return sb.rollPct - sa.rollPct;
        if (sortBy === 'tier_desc') return (b.tpl.minTier ?? 1) - (a.tpl.minTier ?? 1);
        return a.tpl.name.localeCompare(b.tpl.name);
      });
  }, [
    allBagEntries,
    bagSearch,
    hero.archetype,
    hero.tier,
    hero.level,
    slotFilter,
    effectiveAscId,
    rarityFilter,
    classFilter,
    sortBy,
    equippedInstanceSet,
    rollPctMap,
  ]);

  const visibleBagItems = useMemo(
    () => filteredBagItems.slice(0, bagVisibleCount),
    [filteredBagItems, bagVisibleCount]
  );

  const bossMythics = useMemo(
    () =>
      EQUIPMENT_LOOT_POOL.filter(
        (item) =>
          item.rarity === 'Mythic' ||
          Boolean(item.isRaidGear) ||
          Boolean(item.bossDropOnly) ||
          Boolean(item.isDungeonGear)
      ),
    []
  );

  const mythicBossOptions = useMemo(() => {
    const map = new Map<string, string>();
    const dungeonThemes = new Set<string>();
    let hasRaidMythics = false;
    let hasUltraMythics = false;
    let hasRaidGear = false;
    let hasGlobalMythic = false;
    for (const item of bossMythics) {
      if (item.isUltraMythic) hasUltraMythics = true;
      if (item.isRaidMythic) {
        hasRaidMythics = true;
      } else if (item.isDungeonGear) {
        dungeonThemes.add(item.dungeonTheme ?? 'Stonehenge Sanctum');
      } else if (item.bossDropOnly) {
        map.set(item.bossDropOnly.bossId, item.bossDropOnly.bossName);
      } else if (item.isRaidGear) {
        hasRaidGear = true;
      } else if (item.rarity === 'Mythic') {
        hasGlobalMythic = true;
      }
    }
    const list = Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    for (const theme of Array.from(dungeonThemes).reverse()) {
      list.unshift({ id: `dungeon:${theme}`, name: `${theme} (20-Wave)` });
    }
    if (dungeonThemes.size > 0) {
      list.unshift({ id: 'all_dungeons', name: 'All Regional Dungeons (20-Wave)' });
    }
    if (hasRaidGear) {
      list.unshift({ id: 'sussex_raids', name: 'Pantheon Raid Ornate Gear' });
    }
    if (hasGlobalMythic) {
      list.unshift({ id: 'global_mythic_collectibles', name: 'World & Sovereign Mythics' });
    }
    if (hasUltraMythics) {
      list.unshift({ id: 'ultra_mythics', name: 'Ultra-Mythic Relics (16)' });
    }
    if (hasRaidMythics) {
      list.unshift({ id: 'raid_mythics', name: 'Mythic Roster (160 Mythic + 16 Ultra-Mythic)' });
    }
    return list;
  }, [bossMythics]);

  const raidMythicRosterSummary = useMemo(() => {
    const pool = getBalancedRaidMythicPool();
    return Object.entries(ARCHETYPE_TREES).map(([archId, tree]) => {
      const id = archId as ArchetypeId;
      const matching = pool.filter((m) => isItemUsableByClass(m, id));
      const standardCount = matching.filter((m) => !isUltraMythicItem(m)).length;
      const ultraCount = matching.filter((m) => isUltraMythicItem(m)).length;
      return { id, name: tree.title.replace(' Lineage', ''), standardCount, ultraCount };
    });
  }, []);

  const filteredBossMythics = useMemo(() => {
    const list =
      mythicBossFilter === 'all'
        ? bossMythics
        : mythicBossFilter === 'raid_mythics'
        ? bossMythics.filter((m) => Boolean(m.isRaidMythic))
        : mythicBossFilter === 'ultra_mythics'
        ? bossMythics.filter((m) => isUltraMythicItem(m))
        : mythicBossFilter === 'global_mythic_collectibles'
        ? bossMythics.filter(
            (m) =>
              m.rarity === 'Mythic' &&
              !m.isRaidMythic &&
              !m.bossDropOnly &&
              !m.isRaidGear &&
              !m.isDungeonGear
          )
        : mythicBossFilter === 'sussex_raids'
        ? bossMythics.filter((m) => m.isRaidGear)
        : mythicBossFilter === 'all_dungeons'
        ? bossMythics.filter((m) => m.isDungeonGear)
        : mythicBossFilter.startsWith('dungeon:')
        ? bossMythics.filter(
            (m) =>
              m.isDungeonGear &&
              (m.dungeonTheme ?? 'Stonehenge Sanctum') === mythicBossFilter.slice('dungeon:'.length)
          )
        : bossMythics.filter((m) => m.bossDropOnly?.bossId === mythicBossFilter);

    return [...list].sort((a, b) => {
      if (isUltraMythicItem(a) !== isUltraMythicItem(b)) {
        return isUltraMythicItem(a) ? -1 : 1;
      }
      return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
    });
  }, [bossMythics, mythicBossFilter]);

  const hasActiveFilters =
    bagSearch.trim().length > 0 ||
    slotFilter !== 'All' ||
    rarityFilter !== 'All' ||
    classFilter !== 'all' ||
    sortBy !== 'recommended';

  const equippedSlotCount = EQUIPMENT_SLOTS.filter((s) => Boolean(equippedMap[s])).length;

  return (
    <div className="space-y-3">
      {/* Sub-Menu Navigation Bar (4 Clean Focused Workspaces) */}
      <nav
        aria-label="Equipment Sub-Menus"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('equipped')}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'equipped'
                ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelEquipmentIcon className="w-4 h-4 shrink-0" />
            <span>Equipped Slots ({equippedSlotCount}/7)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('bag')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'bag'
                ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0D1017]'
                : 'bg-[#141822] border-white/10 text-[#C8D0DC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelBackpackIcon className="w-4 h-4 shrink-0" />
            <span>
              Armory Bag ({allBagEntries.length}/{inventoryCapacity})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('rune_forge')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'rune_forge'
                ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#091017]'
                : 'bg-[#141822] border-[#38BDF8]/35 text-[#7DD3FC] hover:bg-[#1E2534]'
            }`}
          >
            <PixelRuneAnvilIcon className="w-4 h-4 shrink-0" />
            <span>Rune Forge</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('boss_mythics')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'boss_mythics'
                ? 'bg-amber-400 border-amber-200 text-[#0D1017]'
                : 'bg-[#141822] border-amber-400/35 text-amber-300 hover:bg-[#1E2534]'
            }`}
          >
            <PixelRuneCrestIcon className="w-4 h-4 shrink-0" />
            <span>Mythic Vault</span>
          </button>
        </div>

        <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums">
          {regionalSetsSummary.sets.filter((s) => s.equippedCount >= 2).length +
            zoneSetsSummary.sets.filter((s) => s.has2pc).length}{' '}
          Active Set Bonuses
        </p>
      </nav>

      {/* ===================================================================== */}
      {/* SUB-MENU 1: EQUIPPED SLOTS & INSTANT SLOT SWAP DRAWER                 */}
      {/* ===================================================================== */}
      {subTab === 'equipped' && (
        <div className="space-y-3">
          {/* Stance & Class Weapon Rule Strip */}
          <div className="bg-[#141822] border border-white/10 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5 min-w-0">
              <p className="font-mono text-[#D4A24C]">
                {dualWieldInfo.isBerserkerTwoHandDualWield
                  ? `Dual 2H Stance: 100% Main + ${Math.round(dualWieldInfo.offHandMultiplier * 100)}% Off-Hand · Shields Forbidden`
                  : dualWieldInfo.isDreadnoughtTwoHandWithShield
                    ? 'Dreadnought 2H + Shield: 85% Weapon + Shield (+90% DEF→ATK · -12% SPD)'
                    : dualWieldInfo.isDreadnoughtShieldEquipped
                      ? 'Bastion Shield Stance: +90% DEF converted to ATK'
                      : dualWieldInfo.isOffHandLockedByTwoHander
                        ? 'Two-Handed Stance: Off-Hand locked · Skills strike twice (2nd hit 33% DMG)'
                      : dualWieldInfo.isBowPairedWithQuiver
                        ? `Bow & Quiver: 100% Stats · ${dualWieldInfo.bowQuiverFollowUpChancePct}% Volley · Capacity Scaling`
                        : dualWieldInfo.isDualWielding
                          ? `Dual Wield Stance: ${Math.round(dualWieldInfo.weaponMultiplier * 100)}% stats per weapon`
                          : 'Standard Stance: 100% Weapon + 100% Off-Hand'}
              </p>
              {(hero.archetype === 'monk' || hero.archetype === 'sword_dancer' || hero.archetype === 'rogue') && (
                <p className="text-[11px] text-[#CBD5E1]">
                  {hero.archetype === 'monk'
                    ? isUnarmed
                      ? 'Unarmed Stance Active (+260% Strike Power)'
                      : isQuarterstaffEquipped
                        ? '2H Quarterstaff Mastery (+115% Damage)'
                        : 'Monk bonus: 2H Quarterstaves deal +115%, or fight Unarmed (+260%).'
                    : hero.archetype === 'sword_dancer'
                      ? isUnarmed
                        ? 'Pure Shehai Blade Manifested (INT + DEX)'
                        : isSwordEquipped
                          ? 'Sword-Dancer Blade Mastery (+25% Sword Damage)'
                          : 'Sword-Dancer bonus: Swords gain +25% damage, or fight Unarmed for Shehai.'
                      : isBowEquipped && isQuiverEquipped
                        ? 'Rogue Bow + Quiver Active (+25% Bow Damage & Quiver Volleys)'
                        : isCrossbowEquipped
                          ? '2H Crossbow Bolt DoT Mastery (+25% Rogue)'
                          : 'Rogue bonus: Bow + Quiver or 2H Crossbow gains +25% Rogue damage.'}
                </p>
              )}
              {(weaponRuleBonuses.activeSynergies.length > 0 ||
                weaponRuleBonuses.spellCostModifierPct !== 0 ||
                weaponRuleBonuses.singleTargetDmgPct > 0 ||
                weaponRuleBonuses.cleaveDmgPct > 0 ||
                weaponRuleBonuses.aoeDmgPct > 0 ||
                weaponRuleBonuses.triHitDmgPct > 0) && (
                <p className="text-[11px] font-mono text-[#7DD3FC]">
                  {[
                    ...weaponRuleBonuses.activeSynergies,
                    weaponRuleBonuses.singleTargetDmgPct > 0
                      ? `+${weaponRuleBonuses.singleTargetDmgPct}% Single-Target`
                      : null,
                    weaponRuleBonuses.cleaveDmgPct > 0
                      ? `+${weaponRuleBonuses.cleaveDmgPct}% Cleave`
                      : null,
                    weaponRuleBonuses.aoeDmgPct > 0
                      ? `+${weaponRuleBonuses.aoeDmgPct}% AoE`
                      : null,
                    weaponRuleBonuses.triHitDmgPct > 0
                      ? `+${weaponRuleBonuses.triHitDmgPct}% Multi-Hit`
                      : null,
                    weaponRuleBonuses.spellCostModifierPct !== 0
                      ? `${weaponRuleBonuses.spellCostModifierPct > 0 ? '+' : ''}${weaponRuleBonuses.spellCostModifierPct}% Spell Cost`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(hero.archetype === 'monk' || hero.archetype === 'sword_dancer') &&
                (equippedMap.Weapon || equippedMap['Off-Hand']) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (equippedMap.Weapon) onAssignEquipmentSlot('Weapon', null);
                      if (equippedMap['Off-Hand']) onAssignEquipmentSlot('Off-Hand', null);
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-[#1D2538] hover:bg-[#28334D] border border-white/15 text-xs font-semibold text-[#F6E2B3] cursor-pointer shrink-0"
                  >
                    Go Unarmed
                  </button>
                )}
              {onOpenEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenEncyclopaedia({
                      tab: 'guide',
                      chapterId: 'gear_crafting',
                      articleId: 'weapon_stat_split',
                    })
                  }
                  title="Weapon Rules & Gear Balance in Encyclopaedia"
                  aria-label="Weapon Rules & Gear Balance in Encyclopaedia"
                  className="w-8 h-8 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 7 Equipped Slots (Left) + Instant Slot Swap Panel (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EQUIPMENT_SLOTS.map((slot) => {
                const isLockedOffHand =
                  slot === 'Off-Hand' && dualWieldInfo.isOffHandLockedByTwoHander;
                const equipped = isLockedOffHand ? undefined : equippedMap[slot];
                const isSelectedSlot = selectedEquippedSlot === slot;
                const rarityStyle = equipped ? getLootRarityDisplay(equipped.template) : null;
                const slotMult =
                  slot === 'Weapon'
                    ? dualWieldInfo.weaponMultiplier
                    : slot === 'Off-Hand'
                      ? dualWieldInfo.offHandMultiplier
                      : 1;
                const instScaled = equipped
                  ? scaleLootInstanceStats(
                      equipped.instance,
                      equipped.template,
                      hero.tier,
                      hero.level,
                      rollPctMap
                    )
                  : null;
                const scaled = instScaled
                  ? {
                      ...scaleLootStatsWithMultiplier(equipped!.template, hero.tier, hero.level, slotMult),
                      atk: Math.round(instScaled.atk * slotMult),
                      mag: Math.round(instScaled.mag * slotMult),
                      def: Math.round(instScaled.def * slotMult),
                      spd: Math.round(instScaled.spd * slotMult),
                      crit: Math.round(instScaled.crit * slotMult),
                      resourceBonus: Math.round(instScaled.resourceBonus * slotMult),
                      rollPct: instScaled.rollPct,
                    }
                  : null;
                const socketedRuneId = socketedRunes[slot];
                const socketedRune = socketedRuneId ? RUNE_BY_ID[socketedRuneId] : undefined;
                const equippedSetDef = equipped
                  ? getTemplateRegionalSet(
                      equipped.template,
                      dropBiomeMap?.[equipped.instance.instanceId] ?? equipped.instance.dropBiome
                    )
                  : null;
                const setCount = equippedSetDef ? setCountById.get(equippedSetDef.id) ?? 0 : 0;
                const equippedZoneSetDef = equipped
                  ? getItemZoneSet(equipped.instance, equipped.template)
                  : null;
                const zoneSetCount = equippedZoneSetDef
                  ? zoneSetCountById.get(equippedZoneSetDef.zoneId) ?? 0
                  : 0;
                const equippedArmourProfile = equipped
                  ? getArmourPieceProfile(equipped.template)
                  : null;

                return (
                  <div
                    key={slot}
                    title={equipped ? getEquipmentTooltipText(equipped.template) : undefined}
                    onClick={() => setSelectedEquippedSlot(slot)}
                    className={`cursor-pointer rounded-xl p-2.5 border flex flex-col justify-between gap-1.5 transition-colors ${
                      isSelectedSlot
                        ? 'bg-[#192030] border-2 border-[#D4A24C]'
                        : isLockedOffHand
                          ? 'bg-[#120F12] border-amber-500/35 opacity-85'
                          : equipped && rarityStyle
                            ? `${rarityStyle.isUltraMythic ? 'ultra-mythic-card' : 'bg-[#0F131C]'} ${rarityStyle.borderClass} hover:bg-[#151B28]`
                            : 'bg-[#0B0E14] border-dashed border-white/15 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                      <span className="uppercase tracking-wider text-[#9AA4B2] font-semibold truncate">
                        {slot}
                        {equipped && (equipped.template.slot === 'Weapon' || equipped.template.slot === 'Off-Hand')
                          ? ` · ${getWeaponSubtypeLabel(equipped.template)}`
                          : equippedArmourProfile
                            ? ` · ${equippedArmourProfile.sizeLabel}`
                            : ''}
                      </span>
                      {equipped && rarityStyle && scaled && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`font-semibold tabular-nums ${rarityStyle.textClass}`}>
                            {rarityStyle.label} · {scaled.rollPct}%
                          </span>
                          {onOpenEncyclopaedia && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenEncyclopaedia({
                                  tab: 'weapons',
                                  templateId: equipped.template.templateId,
                                });
                              }}
                              title={`View ${equipped.template.name}`}
                              aria-label={`View ${equipped.template.name}`}
                              className="w-5 h-5 rounded bg-[#141822] hover:bg-[#1E2738] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <PixelEncyclopaediaIcon className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isLockedOffHand ? (
                      <div className="py-2.5 text-center space-y-0.5">
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                          <PixelLockPadlockIcon className="w-3.5 h-3.5" />
                          <span>Locked by 2H Weapon</span>
                        </div>
                        <p className="text-[10px] font-mono text-[#A3ACB9]">2H skills strike twice</p>
                      </div>
                    ) : equipped && rarityStyle && scaled ? (
                      <>
                        <div className="flex items-center gap-2.5">
                          <div
                            style={{
                              background: `radial-gradient(circle at center, ${rarityStyle.hex}22 0%, #0D1017 75%)`,
                            }}
                            className={`w-10 h-10 rounded-lg border ${rarityStyle.borderClass} flex items-center justify-center shrink-0`}
                          >
                            <PixelSprite sprite={equipped.template.icon} size={32} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs font-bold leading-tight truncate ${rarityStyle.textClass}`}>
                              {equipped.template.name}
                            </p>
                            <p className="text-[10px] font-mono tabular-nums text-[#CBD5E1] mt-0.5 truncate">
                              {equippedArmourProfile ? (
                                <>
                                  +{scaled.def}D
                                  {scaled.hpBonus > 0 ? ` +${scaled.hpBonus}HP` : ''}
                                  {scaled.wardBonus > 0 ? ` +${scaled.wardBonus}W` : ''}
                                  {scaled.resBonus > 0 ? ` +${scaled.resBonus}%R` : ''}
                                  {scaled.atk > 0 ? ` +${scaled.atk}A` : ''}
                                  {scaled.mag > 0 ? ` +${scaled.mag}M` : ''}
                                </>
                              ) : (
                                <>
                                  +{scaled.atk}A +{scaled.mag}M +{scaled.def}D +{scaled.spd}S
                                  {scaled.resourceBonus > 0 ? ` +${scaled.resourceBonus}CAP` : ''}
                                </>
                              )}
                            </p>
                            {equippedSetDef && (
                              <p
                                className="text-[10px] font-mono truncate mt-0.5"
                                style={{ color: equippedSetDef.accentHex }}
                              >
                                {equippedSetDef.name} ({setCount}/4)
                                {equippedZoneSetDef ? ` · ${equippedZoneSetDef.setName} (${zoneSetCount}/3)` : ''}
                              </p>
                            )}
                          </div>
                        </div>

                        {socketedRune && (
                          <div className="text-[10px] font-mono text-[#BAE6FD] flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#38BDF8]/30">
                            <span className="inline-flex items-center gap-1 truncate">
                              <PixelRuneCrestIcon className="w-3 h-3 shrink-0" />
                              <span className="truncate">{socketedRune.name}</span>
                            </span>
                            {onUnsocketRune && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUnsocketRune(slot);
                                }}
                                className="text-[9.5px] text-[#9AA4B2] hover:text-rose-300 shrink-0 cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectedTarget({
                                inst: equipped.instance,
                                tpl: equipped.template,
                                equippedSlot: slot,
                              });
                            }}
                            className="flex-1 py-1 rounded bg-[#141925] hover:bg-[#1E2534] border border-white/10 text-[10.5px] font-medium text-[#CBD5E1] cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAssignEquipmentSlot(slot, null);
                            }}
                            className="flex-1 py-1 rounded bg-[#1A202D] hover:bg-[#252E42] border border-white/10 text-[10.5px] font-medium text-[#FCA5A5] cursor-pointer"
                          >
                            Unequip
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="py-3 text-center space-y-0.5">
                        <p className="text-xs font-medium text-[#6B7280]">Empty {slot}</p>
                        <p className="text-[10px] text-[#525B6B]">Select to equip from bag →</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right-Hand Slot Quick-Swap Drawer */}
            <div className="lg:col-span-5 bg-[#121622] border border-[#D4A24C]/35 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] flex items-center gap-1">
                    <ArrowRightLeft className="w-3 h-3" />
                    Quick-Swap · {selectedEquippedSlot}
                  </p>
                  <h4 className="text-sm font-bold text-[#F3F4F6]">
                    {slotSwapCandidates.length} Compatible in Bag
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSlotFilter(selectedEquippedSlot);
                    setSubTab('bag');
                  }}
                  className="px-2.5 py-1 rounded bg-[#1A2130] hover:bg-[#242E42] border border-white/15 text-[11px] font-semibold text-[#F6E2B3] cursor-pointer"
                >
                  Open in Bag
                </button>
              </div>

              {slotSwapCandidates.length === 0 ? (
                <div className="py-8 text-center space-y-1.5 text-xs text-[#9AA4B2]">
                  <p>No compatible spare {selectedEquippedSlot} items in your bag.</p>
                  <p className="text-[11px] text-[#6B7280]">
                    Defeat foes or browse Armory Bag to adjust filters.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[54dvh] overflow-y-auto overscroll-contain pr-1">
                  {slotSwapCandidates.slice(0, 24).map(({ inst, tpl }) => {
                    const style = getLootRarityDisplay(tpl);
                    const scaled = scaleLootInstanceStats(inst, tpl, hero.tier, hero.level, rollPctMap);
                    const swapDiff = computeSlotAwareEquipmentDiff(
                      hero,
                      tpl,
                      selectedEquippedSlot,
                      inst.instanceId
                    );
                    const candArmourProfile = getArmourPieceProfile(tpl);
                    const deltas = (
                      candArmourProfile
                        ? [
                            { k: 'DEF', v: swapDiff.def },
                            { k: 'HP', v: swapDiff.hpBonus },
                            { k: 'WARD', v: swapDiff.wardBonus },
                            { k: 'RES', v: swapDiff.resBonus, s: '%' },
                            { k: 'SPD', v: swapDiff.spd },
                            { k: 'CRIT', v: swapDiff.crit, s: '%' },
                            { k: 'ATK', v: swapDiff.atk },
                            { k: 'MAG', v: swapDiff.mag },
                          ]
                        : [
                            { k: 'ATK', v: swapDiff.atk },
                            { k: 'MAG', v: swapDiff.mag },
                            { k: 'DEF', v: swapDiff.def },
                            { k: 'HP', v: swapDiff.hpBonus },
                            { k: 'WARD', v: swapDiff.wardBonus },
                            { k: 'RES', v: swapDiff.resBonus, s: '%' },
                            { k: 'SPD', v: swapDiff.spd },
                            { k: 'CRIT', v: swapDiff.crit, s: '%' },
                          ]
                    ).filter((d) => d.v !== 0);

                    return (
                      <div
                        key={inst.instanceId}
                        title={getEquipmentTooltipText(tpl)}
                        onClick={() =>
                          setInspectedTarget({
                            inst,
                            tpl,
                            equippedSlot: null,
                          })
                        }
                        className="rounded-lg bg-[#0B0E14] border border-white/10 hover:border-[#D4A24C]/55 p-2.5 flex items-center gap-2.5 cursor-pointer transition-colors"
                      >
                        <div
                          className={`w-9 h-9 rounded border ${style.borderClass} flex items-center justify-center shrink-0 bg-[#121620]`}
                        >
                          <PixelSprite sprite={tpl.icon} size={28} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-xs font-bold truncate ${style.textClass}`}>
                            {tpl.name}
                          </p>
                          <p className="text-[10px] font-mono text-[#9AA4B2] tabular-nums truncate">
                            {style.label} ({scaled.rollPct}%)
                            {deltas.length > 0
                              ? ` · ${deltas
                                  .slice(0, 3)
                                  .map((d) => `${d.k} ${d.v > 0 ? `+${d.v}` : d.v}${d.s ?? ''}`)
                                  .join(' ')}`
                              : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAssignEquipmentSlot(selectedEquippedSlot, inst.instanceId);
                          }}
                          className="px-2.5 py-1.5 rounded bg-[#D4A24C] hover:bg-[#E5B65C] text-[#0B0E14] text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Equip
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Active Regional & Zone Set Bonuses Summary */}
              {(regionalSetsSummary.sets.some((s) => s.equippedCount >= 2) ||
                zoneSetsSummary.sets.some((s) => s.has2pc)) && (
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                    Active Set Bonuses
                  </p>
                  {regionalSetsSummary.sets
                    .filter((s) => s.equippedCount >= 2)
                    .map((s) => (
                      <div
                        key={s.set.id}
                        className="rounded bg-[#0B0E14] border border-emerald-500/30 px-2.5 py-1.5 text-[11px]"
                      >
                        <p className="font-bold" style={{ color: s.set.accentHex }}>
                          {s.set.name} ({s.equippedCount}/4)
                        </p>
                        <p className="text-[#CBD5E1] font-mono text-[10px]">
                          {s.has4pc ? s.set.bonus4pcLabel : s.set.bonus2pcLabel}
                        </p>
                      </div>
                    ))}
                  {zoneSetsSummary.sets
                    .filter((s) => s.has2pc)
                    .map((s) => (
                      <div
                        key={s.set.id}
                        className="rounded bg-[#0B0E14] border border-amber-400/30 px-2.5 py-1.5 text-[11px]"
                      >
                        <p className="font-bold" style={{ color: s.set.accentHex }}>
                          {s.set.setName} ({s.equippedCount}/3 · {s.set.zoneName})
                        </p>
                        <p className="text-[#CBD5E1] font-mono text-[10px]">
                          {s.set.bonus2pcLabel}
                          {s.has3pc ? ` · 3pc: ${s.set.bonus3pcLabel}` : ''}
                        </p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-MENU 2: ARMORY BAG (SEARCHABLE, CLEAN LISTING + SALVAGE)          */}
      {/* ===================================================================== */}
      {subTab === 'bag' && (
        <div className="space-y-4">
          <div className="bg-[#141822] border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-[#9AA4B2] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bagSearch}
                  onChange={(e) => setBagSearch(e.target.value)}
                  placeholder="Search bag items..."
                  aria-label="Search bag items"
                  className="w-full min-h-[36px] bg-[#0B0E14] border border-white/15 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#E2E8F0] placeholder:text-[#6B7280]"
                />
              </div>

              <select
                value={slotFilter}
                onChange={(e) => setSlotFilter(e.target.value as EquipmentSlot | 'All')}
                aria-label="Filter Equipment by Slot"
                className="min-h-[36px] bg-[#0B0E14] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              >
                <option value="All">All 7 Slots</option>
                {EQUIPMENT_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    Slot: {s}
                  </option>
                ))}
              </select>

              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as LootRarity | 'UltraMythic' | 'All')}
                aria-label="Filter Equipment by Rarity"
                className="min-h-[36px] bg-[#0B0E14] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              >
                <option value="All">All Rarities</option>
                {RARITY_ORDER.map((r) => (
                  <option key={r} value={r}>
                    Rarity: {r}
                  </option>
                ))}
                <option value="UltraMythic">Rarity: Ultra-Mythic</option>
              </select>

              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value as ClassFilter)}
                aria-label="Filter Equipment by Class Compatibility"
                className="min-h-[36px] bg-[#0B0E14] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              >
                <option value="all">All Classes</option>
                <option value="usable">
                  Usable ({ARCHETYPE_TREES[hero.archetype].title.split(' ')[0]})
                </option>
                <option value="warrior">Warrior</option>
                <option value="mage">Mage</option>
                <option value="rogue">Rogue</option>
                <option value="warden">Warden</option>
                <option value="shadowmancer">Shadowmancer</option>
                <option value="monk">Monk</option>
                <option value="sword_dancer">Sword-Dancer</option>
                <option value="exorcist">Exorcist</option>
                {CRIMSON_MOON_DLC_ENABLED && <option value="blood_mage">Blood Mage</option>}
                <option value="skald">Skald</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as EquipmentSortOption)}
                aria-label="Sort Equipment"
                className="min-h-[36px] bg-[#0B0E14] border border-[#D4A24C]/40 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#F6E2B3]"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="rarity_desc">Sort: Rarity</option>
                <option value="atk_desc">Sort: ATK</option>
                <option value="mag_desc">Sort: MAG</option>
                <option value="def_desc">Sort: DEF</option>
                <option value="spd_desc">Sort: SPD</option>
                <option value="roll_desc">Sort: Roll %</option>
                <option value="tier_desc">Sort: Tier</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setBagSearch('');
                    setSlotFilter('All');
                    setRarityFilter('All');
                    setClassFilter('all');
                    setSortBy('recommended');
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredBagItems.length === 0 ? (
            <div className="bg-[#141822] border border-white/10 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#F3F4F6]">No equipment matches the selected filters.</p>
              <p className="text-xs text-[#9AA4B2]">
                Defeat patrols and bosses to collect gear across all 7 slots.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {visibleBagItems.map(({ inst, tpl }) => {
                  const style = getLootRarityDisplay(tpl);
                  const scaled = scaleLootInstanceStats(inst, tpl, hero.tier, hero.level, rollPctMap);
                  const itemBiome = dropBiomeMap?.[inst.instanceId] ?? inst.dropBiome ?? inferItemDropBiome(tpl);
                  const setDef = getTemplateRegionalSet(tpl, itemBiome);
                  const setEquippedCount = setCountById.get(setDef.id) ?? 0;
                  const zoneSetDef = getItemZoneSet(inst, tpl);
                  const zoneEquippedCount = zoneSetCountById.get(zoneSetDef.zoneId) ?? 0;
                  const salvageYield = computeSalvageYield(tpl, tpl.rarity, itemBiome);
                  const isRareOrHigher =
                    tpl.rarity === 'Advanced' ||
                    tpl.rarity === 'Legendary' ||
                    tpl.rarity === 'Ornate' ||
                    tpl.rarity === 'Mythic';
                  const isWeapon = tpl.slot === 'Weapon';
                  const isTwoHander = isTwoHandedWeapon(tpl);
                  const isOneHandWeapon = isWeapon && !isTwoHander && !isBowWeapon(tpl);
                  const canOffHandEquip = canPairOffHandWithWeapon(
                    equippedMap.Weapon?.template,
                    tpl,
                    effectiveAscId
                  );
                  const isOffHandWeaponEligible =
                    isWeapon && canEquipTemplateInSlot(tpl, 'Off-Hand', effectiveAscId);
                  const blockedShieldByBerserker = isBerserkerAsc && isShieldEquipment(tpl);
                  const blockedNonShieldByDreadnought =
                    isDreadnoughtAsc && tpl.slot === 'Off-Hand' && !isShieldEquipment(tpl);
                  const isEquippedMain = hero.equippedSlots?.Weapon === inst.instanceId;
                  const isEquippedOff = hero.equippedSlots?.['Off-Hand'] === inst.instanceId;
                  const isEquipped =
                    tpl.slot === 'Weapon'
                      ? isEquippedMain || isEquippedOff
                      : hero.equippedSlots?.[tpl.slot] === inst.instanceId;
                  const blockedByBowInMain =
                    isBowEquipped && !isEquipped && tpl.slot === 'Off-Hand' && !isQuiverOffHand(tpl);
                  const equippedInSlotLabel = isEquippedOff ? 'Off-Hand' : tpl.slot;
                  const canEquipClass = isItemUsableByClass(tpl, hero.archetype, effectiveAscId);
                  const classLabel = formatClassRestriction(tpl);
                  const previewTargetSlot: EquipmentSlot =
                    slotFilter === 'Off-Hand' && isOffHandWeaponEligible ? 'Off-Hand' : tpl.slot;
                  const swapDiff = !isEquipped
                    ? computeSlotAwareEquipmentDiff(hero, tpl, previewTargetSlot, inst.instanceId)
                    : null;

                  const armourProfile = getArmourPieceProfile(tpl);
                  const keyDeltas = swapDiff
                    ? (armourProfile
                        ? [
                            { k: 'DEF', v: swapDiff.def },
                            { k: 'HP', v: swapDiff.hpBonus },
                            { k: 'WARD', v: swapDiff.wardBonus },
                            { k: 'RES', v: swapDiff.resBonus, suf: '%' },
                            { k: 'SPD', v: swapDiff.spd },
                            { k: 'CRIT', v: swapDiff.crit, suf: '%' },
                            { k: 'ATK', v: swapDiff.atk },
                            { k: 'MAG', v: swapDiff.mag },
                            { k: 'CAP', v: swapDiff.resourceBonus },
                          ]
                        : [
                            { k: 'ATK', v: swapDiff.atk },
                            { k: 'MAG', v: swapDiff.mag },
                            { k: 'DEF', v: swapDiff.def },
                            { k: 'HP', v: swapDiff.hpBonus },
                            { k: 'WARD', v: swapDiff.wardBonus },
                            { k: 'RES', v: swapDiff.resBonus, suf: '%' },
                            { k: 'SPD', v: swapDiff.spd },
                            { k: 'CRIT', v: swapDiff.crit, suf: '%' },
                            { k: 'CAP', v: swapDiff.resourceBonus },
                          ]
                      ).filter((d) => d.v !== 0)
                    : [];

                  const quickPrimaryStat = armourProfile
                    ? scaled.def > 0
                      ? `DEF +${scaled.def}`
                      : scaled.hpBonus > 0
                        ? `HP +${scaled.hpBonus}`
                        : null
                    : scaled.atk >= scaled.mag && scaled.atk > 0
                      ? `ATK +${scaled.atk}`
                      : scaled.mag > 0
                        ? `MAG +${scaled.mag}`
                        : scaled.def > 0
                          ? `DEF +${scaled.def}`
                          : scaled.spd > 0
                            ? `SPD +${scaled.spd}`
                            : null;
                  const topDelta = keyDeltas[0];

                  const weaponStatPolicy = getItemWeaponStatPolicy(tpl);
                  const descriptorParts = [
                    `${style.label} (${scaled.rollPct}%)`,
                    isWeapon || tpl.slot === 'Off-Hand'
                      ? getWeaponSubtypeLabel(tpl)
                      : armourProfile
                        ? `${armourProfile.slotLabel} · ${armourProfile.sizeLabel}`
                        : tpl.slot,
                    weaponStatPolicy?.isHybridCapped
                      ? `Hybrid ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Cap`
                      : null,
                    quickPrimaryStat,
                    topDelta ? `${topDelta.v > 0 ? '▲' : '▼'} ${topDelta.k} ${topDelta.v > 0 ? `+${topDelta.v}` : topDelta.v}${topDelta.suf ?? ''}` : null,
                  ].filter(Boolean);

                  return (
                    <div
                      key={inst.instanceId}
                      title={getEquipmentTooltipText(tpl)}
                      onClick={() =>
                        setInspectedTarget({
                          inst,
                          tpl,
                          equippedSlot: isEquipped ? equippedInSlotLabel : null,
                        })
                      }
                      className={`${style.isUltraMythic ? 'ultra-mythic-card' : 'bg-[#141822]'} border rounded-xl p-2.5 flex flex-col justify-between gap-1.5 transition-colors cursor-pointer hover:brightness-110 ${
                        isEquipped ? 'border-[#D4A24C]' : style.borderClass
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          style={{
                            background: `radial-gradient(circle at center, ${style.hex}24 0%, #0B0E14 76%)`,
                          }}
                          className={`w-11 h-11 rounded-lg border ${style.borderClass} flex items-center justify-center shrink-0`}
                        >
                          <PixelSprite sprite={tpl.icon} size={34} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className={`text-sm font-bold leading-snug truncate ${style.textClass}`}>
                            {tpl.name}
                          </h4>
                          <p className="text-[11px] font-mono text-[#9AA4B2] leading-snug truncate mt-0.5 tabular-nums">
                            {descriptorParts.join(' · ')}
                          </p>
                          <p className="text-[10px] font-mono truncate mt-0.5" style={{ color: setDef.accentHex }}>
                            {setDef.name} ({setEquippedCount}/4) · {zoneSetDef.setName} ({zoneEquippedCount}/3) · {classLabel}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isEquipped ? (
                          <span className="text-xs font-semibold text-[#D4A24C] inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Equipped ({equippedInSlotLabel})
                          </span>
                        ) : canEquipClass ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {blockedShieldByBerserker ? (
                              <button
                                type="button"
                                disabled
                                className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-rose-400/30 text-rose-300/85 text-xs font-medium opacity-80 cursor-not-allowed inline-flex items-center gap-1"
                              >
                                <PixelLockPadlockIcon className="w-3 h-3" /> Shields Forbidden
                              </button>
                            ) : blockedNonShieldByDreadnought ? (
                              <button
                                type="button"
                                disabled
                                className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-amber-400/30 text-amber-300/85 text-xs font-medium opacity-80 cursor-not-allowed inline-flex items-center gap-1"
                              >
                                <PixelLockPadlockIcon className="w-3 h-3" /> Shield Only
                              </button>
                            ) : tpl.slot === 'Off-Hand' && dualWieldInfo.isOffHandLockedByTwoHander ? (
                              <button
                                type="button"
                                disabled
                                className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-amber-400/30 text-amber-300/80 text-xs font-medium opacity-80 cursor-not-allowed inline-flex items-center gap-1"
                              >
                                <PixelLockPadlockIcon className="w-3 h-3" /> 2H Locked
                              </button>
                            ) : blockedByBowInMain ? (
                              <button
                                type="button"
                                disabled
                                className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] border border-amber-400/30 text-amber-300/80 text-xs font-medium opacity-80 cursor-not-allowed inline-flex items-center gap-1"
                              >
                                <PixelLockPadlockIcon className="w-3 h-3" /> Quiver Only
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onAssignEquipmentSlot(tpl.slot, inst.instanceId)}
                                className="px-3 py-1.5 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#0D1017] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isOneHandWeapon || isOffHandWeaponEligible ? 'Equip Main' : 'Equip'}
                              </button>
                            )}

                            {isOffHandWeaponEligible && !isDreadnoughtAsc && (
                              <button
                                type="button"
                                disabled={!canOffHandEquip}
                                onClick={() => onAssignEquipmentSlot('Off-Hand', inst.instanceId)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#1D273B] hover:bg-[#273552] disabled:opacity-45 border border-sky-400/45 text-sky-200 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                Off-Hand
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-rose-300/90">
                            Requires {classLabel}
                          </span>
                        )}

                        <div className="flex items-center gap-1.5 ml-auto">
                          {onOpenEncyclopaedia && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenEncyclopaedia({
                                  tab: 'weapons',
                                  templateId: tpl.templateId,
                                })
                              }
                              title={`View ${tpl.name}`}
                              aria-label={`View ${tpl.name}`}
                              className="px-2 py-1.5 rounded-lg bg-[#1A202D] hover:bg-[#262E40] border border-white/10 text-[#9AA4B2] hover:text-[#38BDF8] inline-flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedTarget({
                                inst,
                                tpl,
                                equippedSlot: isEquipped ? equippedInSlotLabel : null,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] hover:bg-[#262E40] border border-white/10 text-xs text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> Details
                          </button>

                          {!isEquipped && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isRareOrHigher) {
                                  setPendingSalvageConfirm({
                                    inst,
                                    tpl,
                                    yieldInfo: salvageYield,
                                  });
                                } else {
                                  soundFx.playRuneForgeAnvil();
                                  onSalvageLootItem(inst.instanceId);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1A202D] hover:bg-[#262E40] border border-white/10 text-xs text-[#C8D0DC] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3 text-[#F87171]" /> +{salvageYield.goldValue}G
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {visibleBagItems.length < filteredBagItems.length && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setBagVisibleCount((c) => c + 48)}
                    className="px-4 py-2 rounded-lg bg-[#141822] hover:bg-[#1E2535] border border-white/15 text-xs font-semibold text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Show More Gear ({filteredBagItems.length - visibleBagItems.length} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-MENU 3: RUNE FORGE                                                */}
      {/* ===================================================================== */}
      {subTab === 'rune_forge' && (
        <div className="space-y-4">
          <div className="bg-[#141822] border border-[#38BDF8]/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <PixelRuneAnvilIcon className="w-12 h-12 shrink-0" />
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                  Runic Anvil · Slot Socketing
                </p>
                <h3 className="text-base font-bold text-[#F6E2B3]">Rune Forge</h3>
                <p className="text-xs text-[#C8D0DC]">
                  Socket Slot Runes directly into equipped gear slots.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {forgePulseMsg && (
                <div className="px-3.5 py-2 rounded-lg bg-emerald-950/60 border border-emerald-400/60 text-xs font-mono font-bold text-emerald-200 flex items-center gap-1.5">
                  <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                  <span>{forgePulseMsg}</span>
                </div>
              )}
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
                  title="Runes & Affix Crafting Guide in Encyclopaedia"
                  aria-label="Runes & Affix Crafting Guide in Encyclopaedia"
                  className="w-8 h-8 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#141822] border border-white/10 rounded-xl p-3.5 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#F6E2B3]">
              Target Gear Slot ({selectedForgeSlot})
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {EQUIPMENT_SLOTS.map((slot) => {
                const runeId = socketedRunes[slot];
                const rune = runeId ? RUNE_BY_ID[runeId] : undefined;
                const isSel = selectedForgeSlot === slot;
                return (
                  <div
                    key={slot}
                    onClick={() => setSelectedForgeSlot(slot)}
                    className={`cursor-pointer rounded-lg p-2.5 border transition-colors space-y-1 ${
                      isSel
                        ? 'bg-[#1D283A] border-[#38BDF8]'
                        : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-[10px] font-mono uppercase text-[#9AA4B2]">{slot}</p>
                    {rune ? (
                      <>
                        <p
                          className="text-[11px] font-bold flex items-center gap-1 min-w-0"
                          style={{ color: rune.accentHex }}
                        >
                          <PixelRuneCrestIcon className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {rune.name.replace(/^Rune of\s+(the\s+)?/i, '')}
                          </span>
                        </p>
                        {onUnsocketRune && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUnsocketRune(slot);
                            }}
                            className="text-[9.5px] font-mono text-rose-300 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] font-mono text-[#6B7280]">Empty Socket</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {RUNE_FORGE_CATALOG.map((rune) => {
              const costEntries = Object.entries(rune.cost) as [SalvageMaterialId, number][];
              const canAfford = costEntries.every(([mId, amt]) => (materials[mId] ?? 0) >= amt);
              const isSocketedInSelected = socketedRunes[selectedForgeSlot] === rune.id;
              const missingCount = costEntries.filter(([mId, amt]) => (materials[mId] ?? 0) < amt).length;

              const forgeThisRune = () => {
                if (!onForgeAndSocketRune) return;
                soundFx.playRuneForgeAnvil();
                onForgeAndSocketRune(selectedForgeSlot, rune.id);
                setForgePulseMsg(`Forged ${rune.name} into ${selectedForgeSlot}!`);
                window.setTimeout(() => setForgePulseMsg(null), 2600);
              };

              return (
                <div
                  key={rune.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setInspectedCardModal({
                      card: buildRuneSpecCardData({
                        rune,
                        salvageMaterials: materials,
                        selectedSlot: selectedForgeSlot,
                        alreadySocketedInSlot: isSocketedInSelected,
                        canAfford,
                      }),
                      primaryActionLabel:
                        canAfford && !isSocketedInSelected && onForgeAndSocketRune
                          ? `Forge & Socket into ${selectedForgeSlot}`
                          : undefined,
                      onPrimaryAction:
                        canAfford && !isSocketedInSelected && onForgeAndSocketRune
                          ? () => {
                              forgeThisRune();
                              setInspectedCardModal(null);
                            }
                          : undefined,
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.repeat) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedCardModal({
                        card: buildRuneSpecCardData({
                          rune,
                          salvageMaterials: materials,
                          selectedSlot: selectedForgeSlot,
                          alreadySocketedInSlot: isSocketedInSelected,
                          canAfford,
                        }),
                        primaryActionLabel:
                          canAfford && !isSocketedInSelected && onForgeAndSocketRune
                            ? `Forge & Socket into ${selectedForgeSlot}`
                            : undefined,
                        onPrimaryAction:
                          canAfford && !isSocketedInSelected && onForgeAndSocketRune
                            ? () => {
                                forgeThisRune();
                                setInspectedCardModal(null);
                              }
                            : undefined,
                      });
                    }
                  }}
                  className="bg-[#141822] hover:bg-[#191F2D] border border-white/12 rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  style={{ borderColor: isSocketedInSelected ? rune.accentHex : undefined }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-10 h-10 rounded-lg bg-[#0B0E14] border border-white/10 flex items-center justify-center shrink-0"
                      style={{ borderColor: `${rune.accentHex}60` }}
                    >
                      <PixelRuneCrestIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-[#F3F4F6] truncate">{rune.name}</h4>
                      <p className="text-[11px] font-mono text-[#FDE68A] truncate mt-0.5">
                        {rune.effectSummary}
                      </p>
                      <p
                        className={`text-[10px] font-mono mt-0.5 ${
                          isSocketedInSelected
                            ? 'text-emerald-300'
                            : canAfford
                              ? 'text-sky-300'
                              : 'text-rose-300/90'
                        }`}
                      >
                        {isSocketedInSelected
                          ? `Socketed in ${selectedForgeSlot}`
                          : canAfford
                            ? `Ready · Best: ${rune.recommendedSlots.join('/')}`
                            : `Missing ${missingCount} reagent${missingCount > 1 ? 's' : ''} · Tap for recipe`}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford || isSocketedInSelected || !onForgeAndSocketRune}
                    onClick={(e) => {
                      e.stopPropagation();
                      forgeThisRune();
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                      isSocketedInSelected
                        ? 'bg-emerald-950/50 border border-emerald-400/50 text-emerald-200 cursor-default'
                        : canAfford
                          ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#091017] cursor-pointer'
                          : 'bg-[#1A202D] border border-white/10 text-[#6B7280] cursor-not-allowed'
                    }`}
                  >
                    {isSocketedInSelected ? 'Socketed' : 'Forge'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-MENU 4: MYTHIC & BOSS VAULT                                       */}
      {/* ===================================================================== */}
      {subTab === 'boss_mythics' && (
        <div className="space-y-4">
          <div className="bg-[#141822] border border-amber-400/30 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0">
                <h3 className="text-base font-bold text-amber-400">
                  Pantheon Mythic Vault ({bossMythics.length} Relics)
                </h3>
                <p className="text-[11px] font-mono text-[#9AA4B2]">
                  Tap any treasure tile to open its collectible Mythic Card.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVaultBreakdown((v) => !v)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs font-mono text-[#CBD5E1] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  {showVaultBreakdown ? 'Hide Lineage Counts' : 'Lineage Counts'}
                </button>
                <select
                  value={mythicBossFilter}
                  onChange={(e) => setMythicBossFilter(e.target.value)}
                  aria-label="Filter Mythics and Raid Vault"
                  className="min-h-[34px] bg-[#0D1017] border border-amber-400/40 rounded-lg px-3 py-1.5 text-xs text-[#FDE68A]"
                >
                  <option value="all">All Vault Treasures ({bossMythics.length})</option>
                  {mythicBossOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showVaultBreakdown && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                {raidMythicRosterSummary.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-[#0B0E14] border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] font-mono"
                  >
                    <p className="font-bold text-[#E6E8EE] truncate">{entry.name}</p>
                    <p className="text-[#9AA4B2] tabular-nums">
                      <span className="text-amber-300">{entry.standardCount} Mythic</span> ·{' '}
                      <span className="text-rose-gold font-semibold">{entry.ultraCount} Ultra</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredBossMythics.map((item) => {
              const style = getLootRarityDisplay(item);
              const ownedCount = (hero.lootInventory ?? []).filter(
                (i) => i.templateId === item.templateId
              ).length;

              return (
                <div
                  key={item.templateId}
                  role="button"
                  tabIndex={0}
                  title={getEquipmentTooltipText(item)}
                  onClick={() =>
                    setInspectedCardModal({
                      card: buildWeaponCardData(item),
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.repeat) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedCardModal({
                        card: buildWeaponCardData(item),
                      });
                    }
                  }}
                  className={`${
                    style.isUltraMythic
                      ? 'ultra-mythic-card border-[#E5988E]/75'
                      : 'bg-[#141822] hover:bg-[#1A202E] border-amber-400/40'
                  } border rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      style={{
                        background: `radial-gradient(circle at center, ${style.hex}2A 0%, #0B0E14 76%)`,
                      }}
                      className={`w-11 h-11 rounded-lg border ${style.borderClass} flex items-center justify-center shrink-0`}
                    >
                      <PixelSprite sprite={item.icon} size={34} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className={`text-sm font-bold truncate ${style.textClass}`}>
                        {item.name}
                      </h4>
                      <p className="text-[10.5px] font-mono text-[#9AA4B2] truncate mt-0.5">
                        {style.label} · {item.slot === 'Weapon' || item.slot === 'Off-Hand' ? getWeaponSubtypeLabel(item) : item.slot} · {formatClassRestriction(item)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`text-[11px] font-mono tabular-nums font-bold ${
                        ownedCount > 0 ? 'text-emerald-300' : 'text-[#8892A0]'
                      }`}
                    >
                      ×{ownedCount}
                    </span>
                    {onOpenEncyclopaedia && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenEncyclopaedia({
                            tab: 'weapons',
                            templateId: item.templateId,
                          });
                        }}
                        title={`View ${item.name} in Encyclopaedia`}
                        aria-label={`View ${item.name} in Encyclopaedia`}
                        className="w-6 h-6 rounded bg-[#0B0E14] hover:bg-[#1E2738] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center cursor-pointer"
                      >
                        <PixelEncyclopaediaIcon className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ITEM INSPECT MODAL (Full Affix, Set Bonus, & Equip/Salvage Details)    */}
      {/* ===================================================================== */}
      {inspectedTarget && (() => {
        const { inst, tpl, equippedSlot } = inspectedTarget;
        const style = getLootRarityDisplay(tpl);
        const scaled = scaleLootInstanceStats(inst, tpl, hero.tier, hero.level, rollPctMap);
        const itemBiome = dropBiomeMap?.[inst.instanceId] ?? inst.dropBiome ?? inferItemDropBiome(tpl);
        const setDef = getTemplateRegionalSet(tpl, itemBiome);
        const equippedSetCount = setCountById.get(setDef.id) ?? 0;
        const setStatusEntry = regionalSetsSummary.sets.find((s) => s.set.id === setDef.id);
        const isWeapon = tpl.slot === 'Weapon';
        const isTwoHander = isTwoHandedWeapon(tpl);
        const isOneHandWeapon = isWeapon && !isTwoHander && !isBowWeapon(tpl);
        const modalArmourProfile = getArmourPieceProfile(tpl);
        const modalWeaponPolicy = getItemWeaponStatPolicy(tpl);
        const modalSubtypeLabel = isWeapon ? getWeaponSubtypeLabel(tpl) : tpl.slot;
        const canEquipClass = isItemUsableByClass(tpl, hero.archetype, effectiveAscId);
        const classLabel = formatClassRestriction(tpl);
        const socketedRune =
          equippedSlot && socketedRunes[equippedSlot] ? RUNE_BY_ID[socketedRunes[equippedSlot]!] : undefined;
        const salvageYield = computeSalvageYield(tpl, tpl.rarity, itemBiome);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectedTarget(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-label={`Inspect ${tpl.name}`}
          >
            <div
              className={`${
                style.isUltraMythic ? 'ultra-mythic-card' : 'rpg-frame-bronze'
              } w-full max-w-lg rounded-2xl p-5 space-y-4 max-h-[88vh] overflow-y-auto`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    style={{
                      background: `radial-gradient(circle at center, ${style.hex}28 0%, #0B0E14 75%)`,
                    }}
                    className={`w-14 h-14 rounded-xl border ${style.borderClass} flex items-center justify-center shrink-0`}
                  >
                    <PixelSprite sprite={tpl.icon} size={42} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-mono ${style.textClass}`}>
                      {style.label} ({scaled.rollPct}%) ·{' '}
                      {isWeapon
                        ? modalSubtypeLabel
                        : modalArmourProfile
                          ? `${modalArmourProfile.slotLabel} · ${modalArmourProfile.sizeLabel}`
                          : tpl.slot}{' '}
                      · {classLabel}
                    </p>
                    <h3 className={`text-lg font-bold leading-snug ${style.textClass}`}>{tpl.name}</h3>
                    <p className="text-xs text-[#9AA4B2] mt-0.5">{tpl.lore}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenEncyclopaedia && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedTarget(null);
                        onOpenEncyclopaedia({
                          tab: 'weapons',
                          templateId: tpl.templateId,
                        });
                      }}
                      title={`View ${tpl.name}`}
                      aria-label={`View ${tpl.name}`}
                      className="w-9 h-9 rounded-lg bg-[#141822] hover:bg-[#1E2738] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <PixelEncyclopaediaIcon className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectedTarget(null)}
                    className="w-9 h-9 rounded-lg bg-[#1A1617] border border-white/15 text-[#C8BEB4] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Close Item Details"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                  Scaled Attributes (Lv.{hero.level} · Tier {hero.tier})
                  {modalArmourProfile ? ` · ${modalArmourProfile.sizeLabel} Armour` : ''}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono tabular-nums text-[#E6E8EE]">
                  {modalArmourProfile ? (
                    <>
                      {scaled.def > 0 && <span className="text-[#7DD3FC] font-semibold">DEF +{scaled.def}</span>}
                      {scaled.hpBonus > 0 && <span className="text-[#8CE0B4]">HP +{scaled.hpBonus}</span>}
                      {scaled.wardBonus > 0 && <span className="text-[#7DD3FC]">WARD +{scaled.wardBonus}</span>}
                      {scaled.resBonus > 0 && <span className="text-[#C084FC]">RES +{scaled.resBonus}%</span>}
                      {scaled.spd > 0 && <span>SPD +{scaled.spd}</span>}
                      {scaled.crit > 0 && <span>CRIT +{scaled.crit}%</span>}
                      {scaled.atk > 0 && <span className="text-[#CBD5E1]">ATK +{scaled.atk}</span>}
                      {scaled.mag > 0 && <span className="text-[#CBD5E1]">MAG +{scaled.mag}</span>}
                      {scaled.resourceBonus > 0 && <span className="text-teal-300">CAP +{scaled.resourceBonus}</span>}
                      {scaled.viewDistanceBonusPct > 0 && <span className="text-amber-300">VIEW +{scaled.viewDistanceBonusPct}%</span>}
                    </>
                  ) : (
                    <>
                      {scaled.atk > 0 && <span>ATK +{scaled.atk}</span>}
                      {scaled.mag > 0 && <span>MAG +{scaled.mag}</span>}
                      {scaled.def > 0 && <span>DEF +{scaled.def}</span>}
                      {scaled.spd > 0 && <span>SPD +{scaled.spd}</span>}
                      {scaled.crit > 0 && <span>CRIT +{scaled.crit}%</span>}
                      {scaled.hpBonus > 0 && <span className="text-[#8CE0B4]">HP +{scaled.hpBonus}</span>}
                      {scaled.resourceBonus > 0 && <span className="text-teal-300">CAP +{scaled.resourceBonus}</span>}
                      {scaled.wardBonus > 0 && <span className="text-[#7DD3FC]">WARD +{scaled.wardBonus}</span>}
                      {scaled.resBonus > 0 && <span className="text-[#C084FC]">RES +{scaled.resBonus}%</span>}
                      {scaled.viewDistanceBonusPct > 0 && <span className="text-amber-300">VIEW +{scaled.viewDistanceBonusPct}%</span>}
                    </>
                  )}
                </div>
                {!equippedSlot && (() => {
                  const modalDiff = computeSlotAwareEquipmentDiff(hero, tpl, tpl.slot, inst.instanceId);
                  const deltas = (
                    modalArmourProfile
                      ? [
                          { k: 'DEF', v: modalDiff.def },
                          { k: 'HP', v: modalDiff.hpBonus },
                          { k: 'WARD', v: modalDiff.wardBonus },
                          { k: 'RES', v: modalDiff.resBonus, suf: '%' },
                          { k: 'SPD', v: modalDiff.spd },
                          { k: 'CRIT', v: modalDiff.crit, suf: '%' },
                          { k: 'ATK', v: modalDiff.atk },
                          { k: 'MAG', v: modalDiff.mag },
                          { k: 'CAP', v: modalDiff.resourceBonus },
                        ]
                      : [
                          { k: 'ATK', v: modalDiff.atk },
                          { k: 'MAG', v: modalDiff.mag },
                          { k: 'DEF', v: modalDiff.def },
                          { k: 'HP', v: modalDiff.hpBonus },
                          { k: 'WARD', v: modalDiff.wardBonus },
                          { k: 'RES', v: modalDiff.resBonus, suf: '%' },
                          { k: 'SPD', v: modalDiff.spd },
                          { k: 'CRIT', v: modalDiff.crit, suf: '%' },
                          { k: 'CAP', v: modalDiff.resourceBonus },
                        ]
                  ).filter((d) => d.v !== 0);
                  if (deltas.length === 0) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono tabular-nums pt-1.5 border-t border-white/10">
                      <span className="text-[#8892A0]">vs Equipped:</span>
                      {deltas.map((d) => (
                        <span key={d.k} className={d.v > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {d.k} {d.v > 0 ? `+${d.v}` : d.v}
                          {d.suf ?? ''}
                        </span>
                      ))}
                    </div>
                  );
                })()}
                {modalWeaponPolicy && (
                  <p
                    className={`text-[11px] font-mono pt-1.5 border-t border-white/10 leading-relaxed ${
                      modalWeaponPolicy.isHybridCapped ? 'text-amber-300' : 'text-[#7DD3FC]'
                    }`}
                  >
                    {modalWeaponPolicy.isHybridCapped
                      ? `Hybrid Cap (${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% Max): Combined Attack & Magic each capped at ${MYTHIC_HYBRID_DAMAGE_CAP_PCT}% per item (Base ATK ${modalWeaponPolicy.rawAtkBeforeCap} → ${modalWeaponPolicy.cappedAtk} · Base MAG ${modalWeaponPolicy.rawMagBeforeCap} → ${modalWeaponPolicy.cappedMag}).`
                      : `${modalWeaponPolicy.subtypeLabel} Stat Isolation: ${modalWeaponPolicy.ruleSummary}`}
                  </p>
                )}
                {(() => {
                  const passiveSummary = getWeaponPassiveSummary(tpl);
                  if (!passiveSummary) return null;
                  return (
                    <div className="pt-1.5 border-t border-white/10 space-y-0.5 text-[11px] font-mono text-emerald-300 leading-relaxed">
                      {passiveSummary.mainRule && <p>{passiveSummary.mainRule}</p>}
                      {passiveSummary.offRule && <p className="text-sky-300">{passiveSummary.offRule}</p>}
                      {passiveSummary.synergyRule && <p className="text-amber-300">{passiveSummary.synergyRule}</p>}
                    </div>
                  );
                })()}
                {socketedRune && (
                  <p className="text-xs font-mono text-[#7DD3FC] pt-1 border-t border-white/10">
                    Socketed Rune: {socketedRune.name} ({socketedRune.effectSummary})
                  </p>
                )}
              </div>

              {!tpl.isUltraMythic ? (
                (() => {
                  const affixes = resolveItemAffixes(inst, tpl, hero.tier);
                  if (affixes.length === 0) return null;
                  return (
                    <div className="rounded-xl bg-[#0B0E14] border border-sky-400/25 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-sky-300 font-bold">
                          Rolled Prefixes &amp; Suffixes ({affixes.length})
                        </p>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            Reforge at Pale Bastion
                          </span>
                          {onOpenEncyclopaedia && (
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedTarget(null);
                                onOpenEncyclopaedia({
                                  tab: 'guide',
                                  chapterId: 'gear_crafting',
                                  articleId: 'affix_depth_guide',
                                });
                              }}
                              title="Prefixes, Suffixes & Pacts Guide in Encyclopaedia"
                              aria-label="Prefixes, Suffixes & Pacts Guide in Encyclopaedia"
                              className="w-6 h-6 rounded bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-sky-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1.5 text-xs font-mono tabular-nums">
                        {affixes.map((afx) => {
                          const catTag = getAffixCategoryBadgeLabel(afx.statKey);
                          return (
                            <div
                              key={afx.id}
                              className={`rounded-lg px-2.5 py-1.5 border space-y-0.5 ${
                                afx.kind === 'prefix'
                                  ? 'bg-sky-950/30 border-sky-400/35 text-sky-100'
                                  : 'bg-amber-950/30 border-amber-400/35 text-amber-100'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  <strong className={afx.kind === 'prefix' ? 'text-sky-300' : 'text-amber-300'}>
                                    [{afx.kind === 'prefix' ? 'Prefix' : 'Suffix'} · T{afx.tier}{catTag ? ` · ${catTag}` : ''} · {afx.name}]
                                  </strong>{' '}
                                  {formatAffixLine(afx)}
                                </span>
                                <span className="text-[10px] text-[#9AA4B2] inline-flex items-center gap-1">
                                  {afx.locked && <PixelLockPadlockIcon className="w-3 h-3 shrink-0" />}
                                  <span>Range [{afx.minRoll}–{afx.maxRoll}{afx.unit}]</span>
                                </span>
                              </div>
                              {afx.mechanicHint && (
                                <p className="text-[10px] text-[#9AA4B2] leading-snug">
                                  {afx.mechanicHint}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="rounded-xl bg-[#E5988E]/10 border border-[#E5988E]/40 px-3 py-2 text-xs font-mono text-[#F4C2BA]">
                  Fixed Signature Ultra-Mythic · Preserves fixed rule-breaking modifiers (no random affixes).
                </div>
              )}

              <div
                className="rounded-xl bg-[#0B0E14] border p-3.5 space-y-2"
                style={{ borderColor: equippedSetCount >= 2 ? `${setDef.accentHex}75` : 'rgba(255,255,255,0.12)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                      Gear Set · {setDef.regionLabel}
                    </p>
                    <h4 className="text-sm font-bold" style={{ color: setDef.accentHex }}>
                      {setDef.name}
                    </h4>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#F3F4F6] tabular-nums">
                    {equippedSetCount} / 4 Equipped
                  </span>
                </div>

                <div className="space-y-1.5 text-xs font-mono">
                  <div
                    className={`rounded-lg px-2.5 py-1.5 border ${
                      setStatusEntry?.has2pc
                        ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                        : 'bg-[#121620] border-white/10 text-[#9AA4B2]'
                    }`}
                  >
                    <span className="font-bold">2-Piece Bonus:</span> {setDef.bonus2pcLabel}
                    {setStatusEntry?.has2pc ? ' (ACTIVE)' : ''}
                  </div>
                  <div
                    className={`rounded-lg px-2.5 py-1.5 border ${
                      setStatusEntry?.has4pc
                        ? 'bg-amber-950/35 border-amber-400/55 text-amber-200'
                        : 'bg-[#121620] border-white/10 text-[#9AA4B2]'
                    }`}
                  >
                    <span className="font-bold">4-Piece Bonus:</span> {setDef.bonus4pcLabel}
                    {setStatusEntry?.has4pc ? ' (ACTIVE)' : ''}
                  </div>
                </div>
              </div>

              {tpl.mythicAbility && (
                <div
                  className={`rounded-xl border p-3 space-y-1 ${
                    style.isUltraMythic
                      ? 'bg-[#E5988E]/10 border-[#E5988E]/45'
                      : 'bg-amber-500/10 border-amber-400/35'
                  }`}
                >
                  <p className={`text-xs font-bold ${style.textClass}`}>{tpl.mythicAbility.title}</p>
                  <p className="text-xs text-[#E6E8EE]">{tpl.mythicAbility.description}</p>
                </div>
              )}

              {tpl.ascensionSynergy && (
                <div
                  className={`rounded-xl border p-3 space-y-1 ${
                    effectiveAscId === tpl.ascensionSynergy.ascensionId
                      ? 'bg-emerald-950/45 border-emerald-400/55'
                      : 'bg-[#121622] border-[#E5988E]/40'
                  }`}
                >
                  <p
                    className={`text-xs font-mono font-bold ${
                      effectiveAscId === tpl.ascensionSynergy.ascensionId
                        ? 'text-emerald-300'
                        : 'text-[#F4C2BA]'
                    }`}
                  >
                    {effectiveAscId === tpl.ascensionSynergy.ascensionId
                      ? `Path Resonance Active · ${tpl.ascensionSynergy.ascensionName}`
                      : `Path Resonance: ${tpl.ascensionSynergy.ascensionName}`}
                  </p>
                  <p className="text-xs text-[#DDE3EE]">{tpl.ascensionSynergy.description}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-white/10">
                {equippedSlot ? (
                  <button
                    type="button"
                    onClick={() => {
                      onAssignEquipmentSlot(equippedSlot, null);
                      setInspectedTarget(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1A202D] hover:bg-[#252E42] border border-white/15 text-xs font-semibold text-[#F3F4F6] cursor-pointer"
                  >
                    Unequip from {equippedSlot}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedTarget(null);
                        if (
                          tpl.rarity === 'Advanced' ||
                          tpl.rarity === 'Legendary' ||
                          tpl.rarity === 'Ornate' ||
                          tpl.rarity === 'Mythic'
                        ) {
                          setPendingSalvageConfirm({ inst, tpl, yieldInfo: salvageYield });
                        } else {
                          soundFx.playRuneForgeAnvil();
                          onSalvageLootItem(inst.instanceId);
                        }
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1A202D] hover:bg-[#262E40] border border-white/15 text-xs font-semibold text-[#FCA5A5] cursor-pointer"
                    >
                      Salvage (+{salvageYield.goldValue}G)
                    </button>
                    {(() => {
                      const primaryBlockReason = getItemEquipBlockReason(
                        tpl,
                        tpl.slot,
                        hero.archetype,
                        effectiveAscId,
                        equippedMap.Weapon?.template
                      );
                      const canEquipOffHandNow =
                        canEquipClass &&
                        isWeapon &&
                        !isDreadnoughtAsc &&
                        canPairOffHandWithWeapon(equippedMap.Weapon?.template, tpl, effectiveAscId);

                      return (
                        <>
                          {!primaryBlockReason ? (
                            <button
                              type="button"
                              onClick={() => {
                                onAssignEquipmentSlot(tpl.slot, inst.instanceId);
                                setInspectedTarget(null);
                              }}
                              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#0D1017] text-xs font-bold cursor-pointer"
                            >
                              {isOneHandWeapon || (isWeapon && canEquipTemplateInSlot(tpl, 'Off-Hand', effectiveAscId))
                                ? 'Equip Main'
                                : `Equip to ${tpl.slot}`}
                            </button>
                          ) : (
                            <span className="min-h-[40px] px-3 py-2 rounded-lg bg-[#1A202D] border border-rose-400/35 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5">
                              <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />
                              {primaryBlockReason}
                            </span>
                          )}
                          {canEquipOffHandNow && (
                            <button
                              type="button"
                              onClick={() => {
                                onAssignEquipmentSlot('Off-Hand', inst.instanceId);
                                setInspectedTarget(null);
                              }}
                              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1D273B] hover:bg-[#273552] border border-sky-400/45 text-sky-200 text-xs font-bold cursor-pointer"
                            >
                              Equip Off-Hand
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Rare+ Salvage Confirmation Modal */}
      {pendingSalvageConfirm && (() => {
        const salvageRarityStyle = getLootRarityDisplay(pendingSalvageConfirm.tpl);
        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="rpg-frame-bronze w-full max-w-md rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <p className="text-[11px] font-mono uppercase text-amber-300">
                      Confirm Rare+ Salvage
                    </p>
                    <h4 className={`text-base font-bold ${salvageRarityStyle.textClass}`}>
                      {pendingSalvageConfirm.tpl.name}
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingSalvageConfirm(null)}
                  className="w-8 h-8 rounded-lg bg-[#1A1617] border border-white/15 text-[#C8BEB4] flex items-center justify-center cursor-pointer"
                  aria-label="Cancel Salvage"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#D6CEC6]">
                Salvaging this permanent{' '}
                <strong className={salvageRarityStyle.textClass}>{salvageRarityStyle.label}</strong> item
                stores crafting reagents in your Inventory:
              </p>

              <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 space-y-1.5 text-xs font-mono">
                <p className="text-[#FBBF24] flex items-center gap-1.5">
                  <PixelGoldCoinIcon className="w-4 h-4 shrink-0" />
                  <span>+{pendingSalvageConfirm.yieldInfo.goldValue} Gold</span>
                </p>
                {Object.entries(pendingSalvageConfirm.yieldInfo)
                  .filter(([k]) => k !== 'goldValue')
                  .map(([matId, amt]) => {
                    const def = SALVAGE_MATERIALS[matId as SalvageMaterialId];
                    return (
                      <p
                        key={matId}
                        style={{ color: def?.accentHex ?? '#E5E7EB' }}
                        className="flex items-center gap-1.5"
                      >
                        <PixelSalvageMaterialIcon
                          materialId={matId as SalvageMaterialId}
                          className="w-4 h-4 shrink-0"
                        />
                        <span>+{amt} {def?.name ?? matId}</span>
                      </p>
                    );
                  })}
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingSalvageConfirm(null)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1A202D] border border-white/15 text-xs font-semibold text-[#C8D0DC] cursor-pointer"
                >
                  Keep Item
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playRuneForgeAnvil();
                    onSalvageLootItem(pendingSalvageConfirm.inst.instanceId);
                    setPendingSalvageConfirm(null);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Salvage Permanently
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {inspectedCardModal && (
        <EncyclopaediaCardModal
          card={inspectedCardModal.card}
          primaryActionLabel={inspectedCardModal.primaryActionLabel}
          onPrimaryAction={inspectedCardModal.onPrimaryAction}
          onClose={() => setInspectedCardModal(null)}
        />
      )}
    </div>
  );
}
