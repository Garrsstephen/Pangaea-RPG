import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Check,
  Pencil,
  RotateCcw,
  Search,
  X,
} from '@/src/components/LucideIcons';
import { RARITY_CONFIG } from '../data/lootData';
import {
  PET_CATALOG,
  PET_CUSTOM_NAME_MAX_LENGTH,
  PET_ROLE_META,
  PET_TYPE_META,
  SHADOWMANCER_GHOST_PET_BUFF_PCT,
  canHeroUsePets,
  getPetById,
  getPetDisplayName,
} from '../data/petData';
import { BIOMES } from '../data/worldData';
import { HeroBuildState, LootRarity, PetDefinition, PetRole, PetType } from '../types/game';
import { isMotionReduced } from '../utils/performanceSettings';
import { buildPetCardData } from '../utils/encyclopaediaCardBuilders';
import { EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import { PixelXpSparkleIcon } from './PixelUiIcons';

import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface PetsTabViewProps {
  hero: HeroBuildState;
  onEquipPet: (petId: string | null) => void;
  onRenamePet?: (petId: string, customName: string) => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type PetSortKey = 'rarity' | 'type' | 'tier' | 'name';
type SortDirection = 'desc' | 'asc';

const RARITY_ORDER: Record<LootRarity, number> = {
  Basic: 1,
  Standard: 2,
  Advanced: 3,
  Ornate: 4,
  Legendary: 5,
  Mythic: 6,
};

const SORT_OPTIONS: { key: PetSortKey; label: string }[] = [
  { key: 'rarity', label: 'Rarity' },
  { key: 'type', label: 'Type' },
  { key: 'tier', label: 'Tier' },
  { key: 'name', label: 'Name' },
];

function handlePetCardTiltMove(e: React.MouseEvent<HTMLElement>) {
  if (isMotionReduced()) {
    return;
  }
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const xRatio = (e.clientX - rect.left) / rect.width;
  const yRatio = (e.clientY - rect.top) / rect.height;
  const rx = Math.max(-6.5, Math.min(6.5, (0.5 - yRatio) * 13));
  const ry = Math.max(-6.5, Math.min(6.5, (xRatio - 0.5) * 13));
  el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
  el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
  el.style.setProperty('--tilt-gx', `${(xRatio * 100).toFixed(1)}%`);
  el.style.setProperty('--tilt-gy', `${(yRatio * 100).toFixed(1)}%`);
  el.style.setProperty('--tilt-glare', '1');
}

function handlePetCardTiltLeave(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  el.style.setProperty('--tilt-rx', '0deg');
  el.style.setProperty('--tilt-ry', '0deg');
  el.style.setProperty('--tilt-glare', '0');
}

export function PetsTabView({
  hero,
  onEquipPet,
  onRenamePet,
  onOpenEncyclopaedia,
}: PetsTabViewProps) {
  const [tierFilter, setTierFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<PetType | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<PetRole | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<LootRarity | 'all'>('all');
  const [sortBy, setSortBy] = useState<PetSortKey>('rarity');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTarget, setEditingTarget] = useState<{
    petId: string;
    scope: 'header' | 'card';
  } | null>(null);
  const [draftName, setDraftName] = useState('');
  const [inspectedPet, setInspectedPet] = useState<PetDefinition | null>(null);

  const customNamesMap = hero.petCustomNames;

  const startRenaming = (pet: PetDefinition, scope: 'header' | 'card') => {
    setEditingTarget({ petId: pet.id, scope });
    setDraftName(getPetDisplayName(pet, customNamesMap));
  };

  const cancelRenaming = () => {
    setEditingTarget(null);
    setDraftName('');
  };

  const commitRename = (petId: string) => {
    onRenamePet?.(petId, draftName);
    setEditingTarget(null);
    setDraftName('');
  };

  const restoreDefaultName = (petId: string) => {
    onRenamePet?.(petId, '');
    setEditingTarget(null);
    setDraftName('');
  };

  const handleSortChange = (nextKey: PetSortKey) => {
    if (nextKey === sortBy) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      return;
    }
    setSortBy(nextKey);
    setSortDir(nextKey === 'rarity' || nextKey === 'tier' ? 'desc' : 'asc');
  };

  const ownedSet = useMemo(() => new Set(hero.ownedPetIds ?? []), [hero.ownedPetIds]);
  const unlockedPets = useMemo(
    () => PET_CATALOG.filter((pet) => ownedSet.has(pet.id)),
    [ownedSet]
  );
  const ownedCount = unlockedPets.length;
  const heroCanUsePets = canHeroUsePets(hero.archetype);
  const equippedPet = useMemo(
    () => (heroCanUsePets ? getPetById(hero.equippedPetId) : undefined),
    [heroCanUsePets, hero.equippedPetId]
  );

  const filteredPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = unlockedPets.filter((pet) => {
      if (tierFilter !== 'all' && pet.tier !== tierFilter) return false;
      if (typeFilter !== 'all' && pet.petType !== typeFilter) return false;
      if (roleFilter !== 'all' && pet.role !== roleFilter) return false;
      if (rarityFilter !== 'all' && pet.rarity !== rarityFilter) return false;
      if (q) {
        const displayName = getPetDisplayName(pet, customNamesMap);
        const hay = [
          displayName,
          pet.name,
          pet.petType,
          PET_TYPE_META[pet.petType].label,
          pet.role,
          PET_ROLE_META[pet.role].label,
          pet.rarity,
          pet.element,
          pet.biome ? BIOMES[pet.biome]?.countryLabel ?? pet.biome : '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === 'desc' ? 1 : -1;
      const aDisplay = getPetDisplayName(a, customNamesMap);
      const bDisplay = getPetDisplayName(b, customNamesMap);
      if (sortBy === 'rarity') {
        const rDiff = (RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]) * dir;
        if (rDiff !== 0) return rDiff;
        const tDiff = (b.tier - a.tier) * dir;
        if (tDiff !== 0) return tDiff;
        return aDisplay.localeCompare(bDisplay);
      }
      if (sortBy === 'type') {
        const typeOrder =
          PET_TYPE_META[a.petType].label.localeCompare(PET_TYPE_META[b.petType].label) *
          (sortDir === 'asc' ? 1 : -1);
        if (typeOrder !== 0) return typeOrder;
        const rDiff = RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
        if (rDiff !== 0) return rDiff;
        if (b.tier !== a.tier) return b.tier - a.tier;
        return aDisplay.localeCompare(bDisplay);
      }
      if (sortBy === 'name') {
        return aDisplay.localeCompare(bDisplay) * (sortDir === 'asc' ? 1 : -1);
      }
      const tDiff = (b.tier - a.tier) * dir;
      if (tDiff !== 0) return tDiff;
      const rDiff = RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
      if (rDiff !== 0) return rDiff;
      return aDisplay.localeCompare(bDisplay);
    });
  }, [
    unlockedPets,
    tierFilter,
    typeFilter,
    roleFilter,
    rarityFilter,
    sortBy,
    sortDir,
    searchQuery,
    customNamesMap,
  ]);

  const hasFilters =
    tierFilter !== 'all' ||
    typeFilter !== 'all' ||
    roleFilter !== 'all' ||
    rarityFilter !== 'all' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setTierFilter('all');
    setTypeFilter('all');
    setRoleFilter('all');
    setRarityFilter('all');
    setSearchQuery('');
  };

  const inspectedModalState = useMemo(() => {
    if (!inspectedPet) return null;
    const idx = filteredPets.findIndex((p) => p.id === inspectedPet.id);
    const isEquipped = heroCanUsePets && hero.equippedPetId === inspectedPet.id;
    return {
      card: buildPetCardData(inspectedPet, true, hero),
      primaryActionLabel:
        heroCanUsePets || isEquipped
          ? isEquipped
            ? 'Unequip Companion'
            : 'Equip Companion'
          : undefined,
      onPrimaryAction:
        heroCanUsePets || isEquipped
          ? () => {
              onEquipPet(isEquipped ? null : inspectedPet.id);
              setInspectedPet(null);
            }
          : undefined,
      onClose: () => setInspectedPet(null),
      onPrev:
        filteredPets.length > 1 && idx >= 0
          ? () => setInspectedPet(filteredPets[(idx - 1 + filteredPets.length) % filteredPets.length])
          : undefined,
      onNext:
        filteredPets.length > 1 && idx >= 0
          ? () => setInspectedPet(filteredPets[(idx + 1) % filteredPets.length])
          : undefined,
      positionLabel: idx >= 0 ? `${idx + 1} / ${filteredPets.length}` : undefined,
    };
  }, [inspectedPet, filteredPets, hero, heroCanUsePets, onEquipPet]);

  return (
    <div className="space-y-4">
      {/* Equipped Companion Summary Header */}
      <section className="bg-[#1C1618] border border-[#D4A24C]/40 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
              Active Companion · Click Any Pet Card to Inspect Stats
            </p>
            {equippedPet ? (
              editingTarget?.scope === 'header' && editingTarget.petId === equippedPet.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRename(equippedPet.id);
                  }}
                  className="mt-1 flex flex-wrap items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.repeat) return;
                      if (e.key === 'Escape') cancelRenaming();
                    }}
                    maxLength={PET_CUSTOM_NAME_MAX_LENGTH}
                    placeholder={equippedPet.name}
                    aria-label={`Rename ${equippedPet.name}`}
                    autoFocus
                    className="min-h-[34px] w-full sm:w-64 px-2.5 py-1 rounded-lg bg-[#0D1017] border border-[#D4A24C] focus:outline-none text-sm font-semibold text-[#F6E2B3] placeholder-[#6B7280]"
                  />
                  <button
                    type="submit"
                    aria-label="Save pet name"
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#091017] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                  {customNamesMap?.[equippedPet.id] && (
                    <button
                      type="button"
                      onClick={() => restoreDefaultName(equippedPet.id)}
                      title="Restore original species name"
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={cancelRenaming}
                    aria-label="Cancel rename"
                    className="min-h-[34px] px-2 py-1 rounded-lg bg-[#261D20] hover:bg-[#34262B] border border-white/15 text-xs text-[#9AA4B2] hover:text-white inline-flex items-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-[#F6E2B3] leading-tight break-words">
                    {getPetDisplayName(equippedPet, customNamesMap)}
                  </h3>
                  {onRenamePet && (
                    <button
                      type="button"
                      onClick={() => startRenaming(equippedPet, 'header')}
                      aria-label={`Rename ${getPetDisplayName(equippedPet, customNamesMap)}`}
                      title="Rename companion"
                      className="min-h-[28px] px-2 py-0.5 rounded-md bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-[11px] font-mono text-[#CBD5E1] hover:text-[#F6E2B3] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3 h-3 text-[#D4A24C]" />
                      <span>Rename</span>
                    </button>
                  )}
                </div>
              )
            ) : !heroCanUsePets ? (
              <h3 className="text-base sm:text-lg font-bold text-[#F6E2B3]">
                Companion Slot Locked (Summoner)
              </h3>
            ) : (
              <h3 className="text-base sm:text-lg font-bold text-[#F6E2B3]">No Pet Equipped</h3>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() =>
                  onOpenEncyclopaedia({
                    tab: 'guide',
                    chapterId: 'companions_summons',
                    articleId: 'companion_roles_guard_share',
                  })
                }
                title="Open Companion Roles & Guard Share Guide in Encyclopaedia"
                aria-label="Open Companion Roles & Guard Share Guide in Encyclopaedia"
                className="w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <BookOpen className="w-4 h-4" />
              </button>
            )}
            <span className="px-2.5 py-1.5 rounded-lg bg-[#0D1017] border border-white/10 text-[#F6E2B3]">
              Unlocked {ownedCount}/{PET_CATALOG.length}
            </span>
            {equippedPet && (
              <button
                type="button"
                onClick={() => onEquipPet(null)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#261D20] hover:bg-[#34262B] border border-white/15 text-xs font-semibold text-[#FCA5A5] cursor-pointer whitespace-nowrap"
              >
                Unequip
              </button>
            )}
          </div>
        </div>

        {equippedPet ? (
          (() => {
            const rStyle = RARITY_CONFIG[equippedPet.rarity];
            const tMeta = PET_TYPE_META[equippedPet.petType];
            const roleMeta = PET_ROLE_META[equippedPet.role];
            const hasPact = hero.archetype === 'shadowmancer' && equippedPet.petType === 'ghost';
            return (
              <div
                role="button"
                tabIndex={0}
                onClick={() => setInspectedPet(equippedPet)}
                onKeyDown={(e) => {
                  if (e.repeat) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedPet(equippedPet);
                  }
                }}
                onMouseMove={handlePetCardTiltMove}
                onMouseLeave={handlePetCardTiltLeave}
                className={`encyclopaedia-tilt-card rounded-xl border ${rStyle.borderClass} ${rStyle.bgClass} p-3.5 flex items-center justify-between gap-3.5 cursor-pointer hover:border-[#FBBF24]`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-14 h-14 rounded-xl border ${rStyle.borderClass} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                  >
                    <PixelSprite
                      sprite={equippedPet.sprite}
                      size={44}
                      showAura={
                        hasPact ||
                        equippedPet.rarity === 'Legendary' ||
                        equippedPet.rarity === 'Mythic'
                      }
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className={`text-sm sm:text-base font-bold leading-tight break-words ${rStyle.textClass}`}>
                      {getPetDisplayName(equippedPet, customNamesMap)}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono">
                      <span style={{ color: tMeta.accentHex }} className="font-semibold">
                        {tMeta.label}
                      </span>
                      <span className="text-white/25">·</span>
                      <span style={{ color: roleMeta.accentHex }} className="font-semibold">
                        {roleMeta.label}
                      </span>
                      {hasPact && (
                        <>
                          <span className="text-white/25">·</span>
                          <span className="text-[#C4B5FD] inline-flex items-center gap-1 font-semibold">
                            <PixelXpSparkleIcon className="w-3 h-3" /> +{SHADOWMANCER_GHOST_PET_BUFF_PCT}% Ghost Pact
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-[#FBBF24] shrink-0">
                  Inspect Card
                </span>
              </div>
            );
          })()
        ) : !heroCanUsePets ? (
          <div className="rounded-xl border border-teal-400/35 bg-[#0F1B1D] px-4 py-3 text-xs text-teal-100/90 flex items-center justify-between gap-2">
            <span>
              <strong className="text-teal-300 font-semibold">Summoners</strong> use battle summons instead of companion pets (stored safely for other classes).
            </span>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#110D0F] px-4 py-3 text-xs text-[#9AA4B2] flex items-center justify-between gap-2">
            <span>
              Buy Pets in Biome Shops or tame wild enemies (<strong className="text-emerald-300 font-mono">0.5%</strong> drop).
            </span>
          </div>
        )}
      </section>

      {/* Sub-Menu Role Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-2.5">
        <button
          type="button"
          onClick={() => setRoleFilter('all')}
          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            roleFilter === 'all'
              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
              : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
          }`}
        >
          All Companions ({ownedCount})
        </button>
        {(Object.keys(PET_ROLE_META) as PetRole[]).map((role) => {
          const active = roleFilter === role;
          const count = unlockedPets.filter((p) => p.role === role).length;
          return (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#E0F2FE]'
                  : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
              }`}
            >
              {PET_ROLE_META[role].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter & Sort Controls */}
      <div className="bg-[#141822] border border-white/10 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[#8892A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search unlocked pets by name, type, interaction..."
              aria-label="Search unlocked pets"
              className="w-full min-h-[36px] pl-8 pr-8 py-1 rounded-lg bg-[#0D1017] border border-white/10 focus:border-[#D4A24C] focus:outline-none text-xs text-[#F3F4F6] placeholder-[#6B7280]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear pet search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8892A0] hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as PetRole | 'all')}
            aria-label="Filter pets by interaction type"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1]"
          >
            <option value="all">All Interactions</option>
            {(Object.keys(PET_ROLE_META) as PetRole[]).map((role) => (
              <option key={role} value={role}>
                {PET_ROLE_META[role].label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as PetType | 'all')}
            aria-label="Filter pets by type"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1]"
          >
            <option value="all">All Types</option>
            {(Object.keys(PET_TYPE_META) as PetType[]).map((t) => (
              <option key={t} value={t}>
                {PET_TYPE_META[t].label}
              </option>
            ))}
          </select>

          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as LootRarity | 'all')}
            aria-label="Filter pets by rarity"
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/10 text-xs text-[#CBD5E1]"
          >
            <option value="all">All Rarities</option>
            {(Object.keys(RARITY_ORDER) as LootRarity[]).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs text-[#F6E2B3] flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Dedicated Sort Controls (Rarity, Type, Tier, Name + Direction) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 border-t border-white/5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#9AA4B2] inline-flex items-center gap-1 mr-0.5">
              <ArrowUpDown className="w-3 h-3 text-[#D4A24C]" />
              <span>Sort:</span>
            </span>
            {SORT_OPTIONS.map((opt) => {
              const isActive = sortBy === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSortChange(opt.key)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer inline-flex items-center gap-1 transition-colors ${
                    isActive
                      ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
                      : 'bg-[#0D1017] hover:bg-[#1A202E] border-white/10 text-[#9AA4B2] hover:text-[#E2E8F0]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isActive &&
                    (sortDir === 'desc' ? (
                      <ArrowDown className="w-3 h-3 text-[#D4A24C]" />
                    ) : (
                      <ArrowUp className="w-3 h-3 text-[#34D399]" />
                    ))}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              aria-label="Toggle pet sort direction"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1A202E] border border-white/10 text-[11px] font-mono text-[#CBD5E1] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              {sortDir === 'desc' ? (
                <>
                  <ArrowDown className="w-3 h-3 text-[#D4A24C]" />
                  <span>{sortBy === 'type' || sortBy === 'name' ? 'Z → A' : 'Best First'}</span>
                </>
              ) : (
                <>
                  <ArrowUp className="w-3 h-3 text-[#34D399]" />
                  <span>{sortBy === 'type' || sortBy === 'name' ? 'A → Z' : 'Lowest First'}</span>
                </>
              )}
            </button>
          </div>

          <span className="text-[11px] font-mono tabular-nums text-[#8892A0]">
            Showing {filteredPets.length} {filteredPets.length === 1 ? 'pet' : 'pets'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTierFilter('all')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono whitespace-nowrap cursor-pointer ${
              tierFilter === 'all'
                ? 'bg-[#252E42] text-[#F3F4F6] border border-white/25'
                : 'bg-[#0D1017] text-[#8892A0] border border-white/10'
            }`}
          >
            All Tiers
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTierFilter(t)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums whitespace-nowrap cursor-pointer ${
                tierFilter === t
                  ? 'bg-[#252E42] text-[#F3F4F6] border border-white/25'
                  : 'bg-[#0D1017] text-[#9AA4B2] border border-white/10 hover:text-white'
              }`}
            >
              T{t}
            </button>
          ))}
        </div>
      </div>

      {/* Unlocked Pet Collectible Cards Grid — Encyclopaedia Card Treatment (Image, Name, Type, Interaction Only) */}
      {unlockedPets.length === 0 ? (
        <div className="bg-[#141822] border border-white/10 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#F6E2B3]">
            You have not unlocked any companions yet.
          </p>
          <p className="text-xs text-[#9AA4B2] max-w-md mx-auto">
            Adopt pets from any regional Spell Shop or defeat wild enemies for a{' '}
            <strong className="text-emerald-300 font-mono">0.5%</strong> tame chance. Only unlocked
            pets appear here.
          </p>
        </div>
      ) : filteredPets.length === 0 ? (
        <div className="bg-[#141822] border border-white/10 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#F6E2B3]">
            No unlocked pets match your current filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4A24C] text-[#091017] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPets.map((pet) => {
            const isEquipped = heroCanUsePets && hero.equippedPetId === pet.id;
            const rStyle = RARITY_CONFIG[pet.rarity];
            const tMeta = PET_TYPE_META[pet.petType];
            const roleMeta = PET_ROLE_META[pet.role];
            const isEditingCard =
              editingTarget?.scope === 'card' && editingTarget.petId === pet.id;
            const showPetAura =
              (hero.archetype === 'shadowmancer' && pet.petType === 'ghost') ||
              pet.rarity === 'Legendary' ||
              pet.rarity === 'Mythic';

            return (
              <div
                key={pet.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!isEditingCard) setInspectedPet(pet);
                }}
                onKeyDown={(e) => {
                  if (e.repeat) return;
                  if (!isEditingCard && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setInspectedPet(pet);
                  }
                }}
                onMouseMove={handlePetCardTiltMove}
                onMouseLeave={handlePetCardTiltLeave}
                aria-label={`${getPetDisplayName(pet, customNamesMap)} — ${tMeta.label} · ${roleMeta.label}. Click to inspect full details.`}
                className={`encyclopaedia-tilt-card bg-[#141822] border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 text-left cursor-pointer transition-colors ${
                  isEquipped
                    ? `${rStyle.borderClass} ring-1 ring-[#D4A24C]/70 hover:border-[#FBBF24]`
                    : `${rStyle.borderClass} hover:border-[#FBBF24]`
                }`}
              >
                {/* Minimal Collectible Card Face: Image, Pet Name, Pet Type, Pet Interaction Type */}
                <div className="flex items-center gap-3.5 w-full">
                  <div
                    className={`w-16 h-16 rounded-xl bg-[#0B0E14] border ${rStyle.borderClass} flex items-center justify-center shrink-0 shadow-inner`}
                  >
                    <PixelSprite sprite={pet.sprite} size={48} showAura={showPetAura} />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    {isEditingCard ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          commitRename(pet.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.repeat) return;
                            if (e.key === 'Escape') cancelRenaming();
                          }}
                          maxLength={PET_CUSTOM_NAME_MAX_LENGTH}
                          placeholder={pet.name}
                          aria-label={`Rename ${pet.name}`}
                          autoFocus
                          className="min-h-[30px] w-full px-2 py-0.5 rounded-md bg-[#0D1017] border border-[#D4A24C] focus:outline-none text-xs font-semibold text-[#F6E2B3] placeholder-[#6B7280]"
                        />
                        <button
                          type="submit"
                          aria-label="Save pet name"
                          className="min-h-[28px] px-2 py-0.5 rounded-md bg-[#D4A24C] hover:bg-[#E0B15E] text-[#091017] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                        {customNamesMap?.[pet.id] && (
                          <button
                            type="button"
                            onClick={() => restoreDefaultName(pet.id)}
                            title="Restore original species name"
                            aria-label="Restore original pet name"
                            className="min-h-[28px] px-2 py-0.5 rounded-md bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-[11px] text-[#CBD5E1] inline-flex items-center cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={cancelRenaming}
                          aria-label="Cancel rename"
                          className="min-h-[28px] px-1.5 py-0.5 rounded-md bg-[#261D20] hover:bg-[#34262B] border border-white/15 text-[11px] text-[#9AA4B2] hover:text-white inline-flex items-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </form>
                    ) : (
                      <h4 className={`text-sm sm:text-base font-bold leading-tight break-words ${rStyle.textClass}`}>
                        {getPetDisplayName(pet, customNamesMap)}
                      </h4>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                      <span style={{ color: tMeta.accentHex }} className="font-semibold">
                        {tMeta.label}
                      </span>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <span style={{ color: roleMeta.accentHex }} className="font-semibold">
                        {roleMeta.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Inspect cue + Rename & Equip */}
                <div
                  className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 w-full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setInspectedPet(pet)}
                    className="text-[11px] font-mono text-[#FBBF24] hover:text-[#FDE68A] cursor-pointer"
                  >
                    Inspect Card
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onRenamePet && (
                      <button
                        type="button"
                        onClick={() => startRenaming(pet, 'card')}
                        aria-label={`Rename ${getPetDisplayName(pet, customNamesMap)}`}
                        title="Rename pet"
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0D1017] hover:bg-[#1E2636] border border-white/15 text-xs font-medium text-[#CBD5E1] hover:text-[#F6E2B3] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3 h-3 text-[#D4A24C]" />
                        <span>Rename</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!heroCanUsePets && !isEquipped}
                      title={!heroCanUsePets ? 'Summoners (Warden) cannot equip companion pets' : undefined}
                      onClick={() => onEquipPet(isEquipped ? null : pet.id)}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1 ${
                        isEquipped
                          ? 'bg-[#D4A24C]/25 border border-[#D4A24C] text-[#F6E2B3] cursor-pointer'
                          : !heroCanUsePets
                            ? 'bg-[#171A23] border border-white/10 text-[#6B7280] opacity-65 cursor-not-allowed'
                            : 'bg-[#202736] hover:bg-[#2B3448] border border-white/15 text-[#F3F4F6] cursor-pointer'
                      }`}
                    >
                      {isEquipped && <Check className="w-3.5 h-3.5" />}
                      <span>{isEquipped ? 'Equipped' : !heroCanUsePets ? 'Summoner Locked' : 'Equip'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Pet Collectible Card Modal (Reveals all stats, effects, lore & obtain sources on click) */}
      {inspectedModalState && (
        <EncyclopaediaCardModal
          card={inspectedModalState.card}
          primaryActionLabel={inspectedModalState.primaryActionLabel}
          onPrimaryAction={inspectedModalState.onPrimaryAction}
          onClose={inspectedModalState.onClose}
          onPrev={inspectedModalState.onPrev}
          onNext={inspectedModalState.onNext}
          positionLabel={inspectedModalState.positionLabel}
        />
      )}
    </div>
  );
}
