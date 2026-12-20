import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Filter,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from '@/src/components/LucideIcons';
import {
  DUELIST_CARD_CATALOG,
  DUELIST_CARDS_BY_ID,
  DUELIST_DECK_SIZE,
  DuelistCardCategory,
  DuelistCardDef,
  NpcDuelistDef,
  TCG_ENERGY_META,
  autoBuildBestDeck,
  createInitialDuelistDecks,
  getCardDeckLimit,
  getOwnedCardStacks,
  NPC_DUELISTS,
  sanitizeDeckCardIds,
  sanitizeOrPadDeckIds,
} from '../data/duelistCardData';
import { BIOMES, BiomeId, GREECE_NODES, WORLD_NODES } from '../data/worldData';
import { RARITY_CONFIG, RARITY_ORDER } from '../data/lootData';
import { DuelistDeckPreset, HeroBuildState, LootRarity } from '../types/game';
import { buildDuelistChampionCardData } from '../utils/hubCardBuilders';
import { EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import {
  PixelDeckCardsIcon,
  PixelLayersDeckIcon,
  PixelMapPinIcon,
  PixelWandStaffIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { TcgCardView, TcgEnergyPip } from './TcgCardView';

import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';

interface DeckBuilderViewProps {
  hero: HeroBuildState;
  heroPos: { x: number; y: number };
  onSavePreset: (preset: DuelistDeckPreset) => void;
  onSelectActivePreset: (presetId: string) => void;
  onChallengeDuelist?: (duelistId: string) => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

const BIOME_ORDER: BiomeId[] = [
  'uk',
  'iceland',
  'greenland',
  'scandinavia',
  'europe',
  'southern_europe',
  'eastern_europe',
  'north_america',
  'south_america',
  'mediterranean',
  'ancient_greece',
  'africa',
  'asia',
  'japan',
  'australia',
];

const CATEGORY_TABS: { id: 'all' | DuelistCardCategory; label: string }[] = [
  { id: 'all', label: 'All Cards' },
  { id: 'pet', label: 'Pets' },
  { id: 'add', label: 'Creatures (Adds)' },
  { id: 'boss', label: 'Bosses (Max 3)' },
  { id: 'raid', label: 'Raids (Max 1)' },
  { id: 'starter', label: 'Starters' },
  { id: 'trainer', label: 'Trainers' },
  { id: 'energy', label: 'Energy' },
];

function getCardDisplayName(card: DuelistCardDef, hero: HeroBuildState): string {
  if (card.category === 'pet' && card.petId) {
    const custom = hero.petCustomNames?.[card.petId]?.trim();
    if (custom) return custom;
  }
  return card.name;
}

type CardSortBy = 'biome' | 'tier' | 'rarity' | 'hp' | 'name';
type SortDirection = 'asc' | 'desc';

const BIOME_ORDER_INDEX: Record<BiomeId, number> = Object.fromEntries(
  BIOME_ORDER.map((id, idx) => [id, idx])
) as Record<BiomeId, number>;

const RARITY_RANK: Record<LootRarity, number> = Object.fromEntries(
  RARITY_ORDER.map((r, idx) => [r, idx])
) as Record<LootRarity, number>;

function compareDuelistCards(
  a: DuelistCardDef,
  b: DuelistCardDef,
  sortBy: CardSortBy,
  sortDir: SortDirection,
  aOwned: number,
  bOwned: number
): number {
  const dir = sortDir === 'asc' ? 1 : -1;

  if (sortBy === 'name') {
    return a.name.localeCompare(b.name) * dir;
  }

  if (sortBy === 'hp') {
    if (a.hp !== b.hp) return (a.hp - b.hp) * dir;
    return a.name.localeCompare(b.name);
  }

  if (sortBy === 'biome') {
    const biomeDiff = (BIOME_ORDER_INDEX[a.biome] - BIOME_ORDER_INDEX[b.biome]) * dir;
    if (biomeDiff !== 0) return biomeDiff;
    const ownedDiff = (bOwned > 0 ? 1 : 0) - (aOwned > 0 ? 1 : 0);
    if (ownedDiff !== 0) return ownedDiff;
    const rarityDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
    if (rarityDiff !== 0) return rarityDiff;
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.name.localeCompare(b.name);
  }

  if (sortBy === 'rarity') {
    const rarityDiff = (RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]) * dir;
    if (rarityDiff !== 0) return rarityDiff;
    const ownedDiff = (bOwned > 0 ? 1 : 0) - (aOwned > 0 ? 1 : 0);
    if (ownedDiff !== 0) return ownedDiff;
    if (a.tier !== b.tier) return (a.tier - b.tier) * dir;
    return a.name.localeCompare(b.name);
  }

  if (a.tier !== b.tier) return (a.tier - b.tier) * dir;
  const ownedDiff = (bOwned > 0 ? 1 : 0) - (aOwned > 0 ? 1 : 0);
  if (ownedDiff !== 0) return ownedDiff;
  const rarityDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
  if (rarityDiff !== 0) return rarityDiff;
  return a.name.localeCompare(b.name);
}

export function DeckBuilderView({
  hero,
  heroPos,
  onSavePreset,
  onSelectActivePreset,
  onChallengeDuelist,
  onOpenEncyclopaedia,
}: DeckBuilderViewProps) {
  const presets = useMemo(
    () =>
      hero.duelistDecks && hero.duelistDecks.length > 0
        ? hero.duelistDecks
        : createInitialDuelistDecks(hero),
    [hero]
  );

  const activePresetId = hero.activeDuelistDeckId ?? presets[0]?.id ?? 'preset_1';
  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? presets[0],
    [presets, activePresetId]
  );

  const [subView, setSubView] = useState<'builder' | 'inventory' | 'duelists'>('builder');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DuelistCardCategory>('all');
  const [biomeFilter, setBiomeFilter] = useState<'all' | BiomeId>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CardSortBy>('rarity');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [draftName, setDraftName] = useState(activePreset.name);
  const [draftAffinity, setDraftAffinity] = useState<BiomeId | 'all'>(activePreset.biomeAffinity);
  const [draftCardIds, setDraftCardIds] = useState<string[]>(() =>
    sanitizeDeckCardIds(activePreset.cardIds, hero)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [isDragOverDeck, setIsDragOverDeck] = useState(false);
  const [dropNotice, setDropNotice] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<DuelistCardDef | null>(null);
  const [inspectedDuelist, setInspectedDuelist] = useState<{
    duelist: NpcDuelistDef;
    wins: number;
    isNear: boolean;
  } | null>(null);

  const sortDropdownValue = `${sortBy}:${sortDir}` as const;

  const handleSortDropdownChange = (encoded: string) => {
    const [nextBy, nextDir] = encoded.split(':') as [CardSortBy, SortDirection];
    if (nextBy && nextDir) {
      setSortBy(nextBy);
      setSortDir(nextDir);
    }
  };

  const handleSwitchPreset = (preset: DuelistDeckPreset) => {
    onSelectActivePreset(preset.id);
    setDraftName(preset.name);
    setDraftAffinity(preset.biomeAffinity);
    setDraftCardIds(sanitizeDeckCardIds(preset.cardIds, hero));
    setSavedNotice(null);
  };

  const deckCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const id of draftCardIds) {
      map[id] = (map[id] ?? 0) + 1;
    }
    return map;
  }, [draftCardIds]);

  const deckBreakdown = useMemo(() => {
    let creatures = 0;
    let trainers = 0;
    let energy = 0;
    let pets = 0;
    for (const id of draftCardIds) {
      const c = DUELIST_CARDS_BY_ID[id];
      if (!c) continue;
      if (c.cardKind === 'creature') creatures += 1;
      else if (c.cardKind === 'trainer') trainers += 1;
      else energy += 1;
      if (c.category === 'pet') pets += 1;
    }
    return { creatures, trainers, energy, pets };
  }, [draftCardIds]);

  const groupedDeckCards = useMemo(() => {
    const seen = new Set<string>();
    const list: { card: DuelistCardDef; count: number }[] = [];
    for (const id of draftCardIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const card = DUELIST_CARDS_BY_ID[id];
      if (!card) continue;
      list.push({ card, count: deckCounts[id] ?? 0 });
    }
    return list.sort((a, b) => {
      const kindOrder: Record<string, number> = { creature: 0, trainer: 1, energy: 2 };
      const kd = kindOrder[a.card.cardKind] - kindOrder[b.card.cardKind];
      if (kd !== 0) return kd;
      return b.card.hp - a.card.hp || a.card.name.localeCompare(b.card.name);
    });
  }, [draftCardIds, deckCounts]);

  const filteredCollection = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DUELIST_CARD_CATALOG.filter((card) => {
      if (categoryFilter !== 'all' && card.category !== categoryFilter) return false;
      if (biomeFilter !== 'all' && card.biome !== biomeFilter) return false;
      const owned = getOwnedCardStacks(card.id, hero);
      if (ownedOnly && owned <= 0) return false;
      if (q) {
        const displayName = getCardDisplayName(card, hero);
        const hay = `${displayName} ${card.name} ${card.skillName} ${card.rarity} ${
          TCG_ENERGY_META[card.element].label
        } ${BIOMES[card.biome].countryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) =>
      compareDuelistCards(
        a,
        b,
        sortBy,
        sortDir,
        getOwnedCardStacks(a.id, hero),
        getOwnedCardStacks(b.id, hero)
      )
    );
  }, [categoryFilter, biomeFilter, ownedOnly, searchQuery, sortBy, sortDir, hero]);

  const inventoryStats = useMemo(() => {
    let collectedSpecies = 0;
    let totalSpecies = 0;
    let totalCopies = 0;
    for (const card of DUELIST_CARD_CATALOG) {
      if (card.cardKind === 'creature') totalSpecies += 1;
      const owned = getOwnedCardStacks(card.id, hero);
      if (owned > 0) {
        if (card.cardKind === 'creature') collectedSpecies += 1;
        totalCopies += owned;
      }
    }
    return { collectedSpecies, totalSpecies, totalCopies };
  }, [hero]);

  const inventoryGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchingOwned = DUELIST_CARD_CATALOG.filter((card) => {
      if (biomeFilter !== 'all' && card.biome !== biomeFilter) return false;
      if (categoryFilter !== 'all' && card.category !== categoryFilter) return false;
      const owned = getOwnedCardStacks(card.id, hero);
      if (ownedOnly && owned <= 0) return false;
      if (q) {
        const hay = `${card.name} ${card.skillName} ${card.rarity} ${BIOMES[card.biome].countryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).map((card) => ({ card, owned: getOwnedCardStacks(card.id, hero) }));

    const orderedRarities = sortDir === 'asc' ? RARITY_ORDER : [...RARITY_ORDER].reverse();
    return orderedRarities
      .map((rarity) => {
        const cards = matchingOwned
          .filter(({ card }) => card.rarity === rarity)
          .sort((a, b) => {
            const ownedDiff = (b.owned > 0 ? 1 : 0) - (a.owned > 0 ? 1 : 0);
            if (ownedDiff !== 0) return ownedDiff;
            return b.card.hp - a.card.hp || a.card.name.localeCompare(b.card.name);
          });
        return {
          groupKey: `rarity-${rarity}`,
          title: `${rarity} Collectible Cards`,
          subtitle: `${cards.filter((c) => c.owned > 0).length}/${cards.length} Collected`,
          titleHex: RARITY_CONFIG[rarity].hex,
          cards,
        };
      })
      .filter((g) => g.cards.length > 0);
  }, [biomeFilter, categoryFilter, ownedOnly, searchQuery, sortDir, hero]);

  const commitPreset = (cards: string[], nextName = draftName, nextAffinity = draftAffinity) => {
    const sanitized = sanitizeDeckCardIds(cards, hero);
    setDraftCardIds(sanitized);
    onSavePreset({
      id: activePreset.id,
      name: nextName.trim() || activePreset.name,
      biomeAffinity: nextAffinity,
      cardIds: sanitized,
      updatedAt: Date.now(),
    });
    setSavedNotice('Preset saved');
    window.setTimeout(() => setSavedNotice(null), 1800);
  };

  const flashDropNotice = (msg: string) => {
    setDropNotice(msg);
    window.setTimeout(() => setDropNotice(null), 1800);
  };

  const handleAddCard = (card: DuelistCardDef): boolean => {
    if (draftCardIds.length >= DUELIST_DECK_SIZE) {
      flashDropNotice(`Deck full (${DUELIST_DECK_SIZE}/${DUELIST_DECK_SIZE})`);
      return false;
    }
    const owned = getOwnedCardStacks(card.id, hero);
    const limit = getCardDeckLimit(card, owned);
    const current = deckCounts[card.id] ?? 0;
    if (current >= limit) {
      flashDropNotice(`${card.name} at limit (${current}/${limit})`);
      return false;
    }
    commitPreset([...draftCardIds, card.id]);
    return true;
  };

  const handleRemoveCard = (cardId: string) => {
    const idx = draftCardIds.lastIndexOf(cardId);
    if (idx === -1) return;
    const next = [...draftCardIds];
    next.splice(idx, 1);
    commitPreset(next);
  };

  const handleAutoBuild = () => {
    const best = autoBuildBestDeck(hero, draftAffinity);
    commitPreset(best);
  };

  const handlePadTo42 = () => {
    const padded = sanitizeOrPadDeckIds(draftCardIds, hero);
    commitPreset(padded);
  };

  const handleClearDeck = () => {
    commitPreset([]);
  };

  const handleCardDragStart = (e: React.DragEvent<HTMLElement>, card: DuelistCardDef) => {
    setDraggingCardId(card.id);
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', card.id);
  };

  const handleCardDragEnd = () => {
    setDraggingCardId(null);
    setIsDragOverDeck(false);
  };

  const handleDeckDragOver = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverDeck) setIsDragOverDeck(true);
  };

  const handleDeckDragLeave = (e: React.DragEvent<HTMLElement>) => {
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) return;
    setIsDragOverDeck(false);
  };

  const handleDeckDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOverDeck(false);
    const droppedId = e.dataTransfer.getData('text/plain') || draggingCardId;
    setDraggingCardId(null);
    if (!droppedId) return;
    const card = DUELIST_CARDS_BY_ID[droppedId];
    if (!card) return;
    if (handleAddCard(card)) {
      flashDropNotice(`Added ${card.name} to ${activePreset.name}`);
    }
  };

  const totalUniqueWins = Object.values(hero.duelistWins ?? {}).filter((v) => v > 0).length;

  return (
    <div className="space-y-4">
      {/* Header & Sub-View Switcher */}
      <div className="bg-[#231E20] border border-[#D4A24C]/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#151213] border border-[#10B981]/50 flex items-center justify-center shrink-0">
            <PixelDeckCardsIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#F5F1ED] leading-snug">
              Chronicles of Aether: Soulbound — {DUELIST_DECK_SIZE}-Card Deck Builder
            </h3>
            <p className="text-xs font-mono tabular-nums text-[#B5AAA4]">
              {totalUniqueWins}/{NPC_DUELISTS.length} Champions Beaten · {inventoryStats.collectedSpecies}/{inventoryStats.totalSpecies} Species Collected
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('builder')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              subView === 'builder'
                ? 'bg-[#D4A24C] border-[#FEF08A] text-[#0B0E14]'
                : 'bg-[#141112] border-white/15 text-[#D6CEC8] hover:text-white'
            }`}
          >
            42-Card Deck Builder
          </button>
          <button
            type="button"
            onClick={() => setSubView('inventory')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              subView === 'inventory'
                ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#0B0E14]'
                : 'bg-[#141112] border-white/15 text-[#D6CEC8] hover:text-white'
            }`}
          >
            <PixelLayersDeckIcon className="w-3.5 h-3.5" />
            <span>
              Card Binder ({inventoryStats.collectedSpecies}/{inventoryStats.totalSpecies})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('duelists')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              subView === 'duelists'
                ? 'bg-[#10B981] border-[#6EE7B7] text-[#0B0E14]'
                : 'bg-[#141112] border-white/15 text-[#D6CEC8] hover:text-white'
            }`}
          >
            Regional Champions ({NPC_DUELISTS.length})
          </button>
          {onOpenEncyclopaedia && (
            <button
              type="button"
              onClick={() =>
                onOpenEncyclopaedia({
                  tab: 'guide',
                  chapterId: 'hud_controls',
                  articleId: 'card_duels_guide',
                })
              }
              title="Open Chronicles of Aether Card Duel Rules in Encyclopaedia"
              aria-label="Open Chronicles of Aether Card Duel Rules in Encyclopaedia"
              className="w-9 h-9 rounded-lg bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/45 text-sky-200 flex items-center justify-center cursor-pointer transition-colors"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {subView === 'builder' ? (
        <>
          {/* 3 Saved Presets Bar */}
          <div className="bg-[#181517] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {presets.map((preset, idx) => {
                  const active = preset.id === activePreset.id;
                  const count = sanitizeDeckCardIds(preset.cardIds, hero).length;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSwitchPreset(preset)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2E2729] border-[#D4A24C] text-[#F6E2B3]'
                          : 'bg-[#110F10] border-white/10 text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      <span>Preset {idx + 1}: {preset.name}</span>
                      <span
                        className={`ml-1.5 font-mono text-[10px] ${
                          count === DUELIST_DECK_SIZE ? 'text-[#34D399]' : 'text-[#FBBF24]'
                        }`}
                      >
                        ({count}/{DUELIST_DECK_SIZE})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {draftCardIds.length < DUELIST_DECK_SIZE && (
                  <button
                    type="button"
                    onClick={handlePadTo42}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A2432] hover:bg-[#233245] border border-[#38BDF8]/55 text-xs font-semibold text-[#BAE6FD] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelXpSparkleIcon className="w-3.5 h-3.5" />
                    <span>Auto-Fill to {DUELIST_DECK_SIZE}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAutoBuild}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#192826] hover:bg-[#223834] border border-[#34D399]/45 text-xs font-semibold text-[#A7F3D0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelWandStaffIcon className="w-3.5 h-3.5" />
                  <span>Auto-Build {DUELIST_DECK_SIZE}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearDeck}
                  disabled={draftCardIds.length === 0}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#1C1416] hover:bg-[#2B1B1E] disabled:opacity-40 border border-rose-500/30 text-xs font-medium text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Preset Name, Biome Affinity & Manual Save */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] gap-2.5 items-center">
              <input
                type="text"
                maxLength={28}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Preset name..."
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#F5F1ED] focus:outline-none focus:border-[#D4A24C]"
              />
              <select
                value={draftAffinity}
                onChange={(e) => setDraftAffinity(e.target.value as BiomeId | 'all')}
                aria-label="Preset Biome Affinity"
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#E5E7EB] focus:outline-none focus:border-[#D4A24C]"
              >
                <option value="all">Biome Affinity: All Regions</option>
                {BIOME_ORDER.map((bId) => (
                  <option key={bId} value={bId}>
                    {BIOMES[bId].countryLabel} ({BIOMES[bId].tierRange.split('(')[0].trim()})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => commitPreset(draftCardIds, draftName, draftAffinity)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg rpg-btn-sage text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savedNotice ?? 'Save Preset'}</span>
              </button>
            </div>
          </div>

          {/* Active 42-Card Deck Roster (Also accepts Drag & Drop) */}
          <div
            onDragOver={handleDeckDragOver}
            onDragLeave={handleDeckDragLeave}
            onDrop={handleDeckDrop}
            className={`bg-[#181517] border rounded-2xl p-3.5 sm:p-4 space-y-3 transition-colors ${
              isDragOverDeck
                ? 'border-[#34D399] bg-[#162721] ring-2 ring-[#34D399]/35'
                : 'border-[#D4A24C]/35'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums">
                <span
                  className={`font-bold ${
                    draftCardIds.length === DUELIST_DECK_SIZE ? 'text-[#34D399]' : 'text-[#FBBF24]'
                  }`}
                >
                  Deck: {draftCardIds.length} / {DUELIST_DECK_SIZE} Cards
                </span>
                <span className="text-white/20">·</span>
                <span className="text-[#CBD5E1]">
                  Creatures {deckBreakdown.creatures} (Pets {deckBreakdown.pets}) · Trainers {deckBreakdown.trainers} · Energy {deckBreakdown.energy}
                </span>
              </div>
              {dropNotice ? (
                <span className="text-[11px] font-mono text-[#6EE7B7]">{dropNotice}</span>
              ) : draftCardIds.length < DUELIST_DECK_SIZE ? (
                <span className="text-[11px] font-mono text-[#FBBF24]">
                  Add {DUELIST_DECK_SIZE - draftCardIds.length} more card(s) (or click Auto-Fill to 42)
                </span>
              ) : (
                <span className="text-[11px] font-mono text-[#34D399]">42-Card Deck Legal!</span>
              )}
            </div>

            {groupedDeckCards.length === 0 ? (
              <div className="rounded-xl bg-[#100E0F] border border-dashed border-white/15 py-6 text-center text-xs text-[#9CA3AF]">
                Your deck is empty. Click + on collectible cards below or use Auto-Build 42.
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-0.5 max-h-[260px] overflow-y-auto">
                {groupedDeckCards.map(({ card, count }) => {
                  const elMeta = TCG_ENERGY_META[card.element];
                  const displayName = getCardDisplayName(card, hero);
                  return (
                    <div
                      key={card.id}
                      onClick={() => setInspectedCard(card)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.repeat) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectedCard(card);
                        }
                      }}
                      className="rounded-xl border-2 p-2 flex items-center justify-between gap-2 cursor-pointer transition-transform hover:-translate-y-0.5"
                      style={{
                        borderColor: `${elMeta.hex}77`,
                        background: `linear-gradient(155deg, ${elMeta.frameDarkHex}88 0%, #101218 100%)`,
                      }}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TcgEnergyPip energy={card.element} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#F8FAFC] leading-tight break-words">
                            {displayName}
                          </p>
                          <p className="text-[9.5px] font-mono text-[#CBD5E1] tabular-nums leading-tight mt-0.5">
                            {card.cardKind === 'creature'
                              ? `${card.hp} HP · ×${count}`
                              : `${card.cardKind.toUpperCase()} · ×${count}`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveCard(card.id);
                        }}
                        aria-label={`Remove one ${displayName}`}
                        className="w-6 h-6 rounded bg-[#23191B] hover:bg-[#3A2226] border border-rose-500/40 text-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collection Filters */}
          <div className="bg-[#181517] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search card, element, rarity, or biome..."
                    className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#D4A24C]"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'all' | DuelistCardCategory)}
                  aria-label="Filter collection by category"
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#E5E7EB] focus:outline-none focus:border-[#D4A24C]"
                >
                  {CATEGORY_TABS.map((t) => (
                    <option key={t.id} value={t.id}>
                      Category: {t.label}
                    </option>
                  ))}
                </select>

                <div className="relative flex items-center">
                  <Filter className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 pointer-events-none" />
                  <select
                    value={biomeFilter}
                    onChange={(e) => setBiomeFilter(e.target.value as BiomeId | 'all')}
                    aria-label="Filter collection by biome"
                    className="min-h-[36px] pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#E5E7EB] focus:outline-none focus:border-[#D4A24C]"
                  >
                    <option value="all">All Biomes ({DUELIST_CARD_CATALOG.length})</option>
                    {BIOME_ORDER.map((bId) => (
                      <option key={bId} value={bId}>
                        {BIOMES[bId].countryLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={sortDropdownValue}
                  onChange={(e) => handleSortDropdownChange(e.target.value)}
                  aria-label="Sort collectible cards"
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#0F0D0E] border border-white/15 text-xs text-[#F6E2B3] focus:outline-none focus:border-[#D4A24C]"
                >
                  <option value="rarity:desc">Sort By: Rarity (Mythic → Common)</option>
                  <option value="rarity:asc">Sort By: Rarity (Common → Mythic)</option>
                  <option value="tier:asc">Sort By: Tier (Low → High)</option>
                  <option value="tier:desc">Sort By: Tier (High → Low)</option>
                  <option value="hp:desc">Sort By: HP (High → Low)</option>
                  <option value="hp:asc">Sort By: HP (Low → High)</option>
                  <option value="biome:asc">Sort By: Biome Order</option>
                  <option value="name:asc">Sort By: Name (A–Z)</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-[#D6CEC8] cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={ownedOnly}
                  onChange={(e) => setOwnedOnly(e.target.checked)}
                  className="accent-[#34D399]"
                />
                <span>Collected Only</span>
              </label>
            </div>

            {/* Collectible Card Grid (Real Trading Cards!) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[500px] overflow-y-auto p-1.5">
              {filteredCollection.map((card) => {
                const owned = getOwnedCardStacks(card.id, hero);
                const maxCopy = getCardDeckLimit(card, owned);
                const inDeck = deckCounts[card.id] ?? 0;
                const canDrag = owned > 0 && inDeck < maxCopy && draftCardIds.length < DUELIST_DECK_SIZE;
                return (
                  <TcgCardView
                    key={card.id}
                    card={card}
                    displayName={getCardDisplayName(card, hero)}
                    size="collector"
                    owned={owned}
                    inDeck={inDeck}
                    maxInDeck={maxCopy}
                    draggable={canDrag}
                    onDragStart={(e) => canDrag && handleCardDragStart(e, card)}
                    onDragEnd={handleCardDragEnd}
                    onCardClick={() => setInspectedCard(card)}
                    onInspect={() => setInspectedCard(card)}
                    onAddToDeck={() => handleAddCard(card)}
                    onRemoveFromDeck={() => handleRemoveCard(card.id)}
                  />
                );
              })}
            </div>
          </div>
        </>
      ) : subView === 'inventory' ? (
        /* ==================== COLLECTIBLE CARD BINDER ==================== */
        <div className="space-y-4">
          <div className="bg-[#181517] border border-[#38BDF8]/35 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-[#F5F1ED]">
                Chronicles of Aether: Soulbound Binder
              </h4>
              <p className="text-xs font-mono text-[#94A3B8] tabular-nums">
                {inventoryStats.collectedSpecies} / {inventoryStats.totalSpecies} Creature Species Collected ·{' '}
                {inventoryStats.totalCopies.toLocaleString()} Total Card Copies Owned
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#D6CEC8] cursor-pointer">
              <input
                type="checkbox"
                checked={ownedOnly}
                onChange={(e) => setOwnedOnly(e.target.checked)}
                className="accent-[#38BDF8]"
              />
              <span>Show Collected Only</span>
            </label>
          </div>

          <div className="space-y-4 max-h-[540px] overflow-y-auto p-1">
            {inventoryGroups.map(({ groupKey, title, subtitle, titleHex, cards }) => (
              <div key={groupKey} className="rounded-2xl bg-[#141215] border border-white/10 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <h5 className="text-xs sm:text-sm font-bold" style={{ color: titleHex }}>
                    {title}
                  </h5>
                  <span className="text-[11px] font-mono text-[#CBD5E1]">{subtitle}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {cards.map(({ card, owned }) => (
                    <TcgCardView
                      key={card.id}
                      card={card}
                      displayName={getCardDisplayName(card, hero)}
                      size="collector"
                      owned={owned}
                      inDeck={deckCounts[card.id] ?? 0}
                      maxInDeck={getCardDeckLimit(card, owned)}
                      onCardClick={() => setInspectedCard(card)}
                      onInspect={() => setInspectedCard(card)}
                      onAddToDeck={() => handleAddCard(card)}
                      onRemoveFromDeck={() => handleRemoveCard(card.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ==================== REGIONAL CARD CHAMPIONS ==================== */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {NPC_DUELISTS.map((duelist) => {
            const node =
              WORLD_NODES.find((n) => n.duelistId === duelist.id) ??
              GREECE_NODES.find((n) => n.duelistId === duelist.id);
            const dist = node ? Math.hypot(node.x - heroPos.x, node.y - heroPos.y) : 999;
            const isNear = dist <= 4.5;
            const wins = hero.duelistWins?.[duelist.id] ?? 0;

            return (
              <div
                key={duelist.id}
                role="button"
                tabIndex={0}
                onClick={() => setInspectedDuelist({ duelist, wins, isNear })}
                onKeyDown={(e) => {
                  if (e.repeat) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedDuelist({ duelist, wins, isNear });
                  }
                }}
                className="rounded-2xl bg-[#181517] border border-white/12 hover:border-[#D4A24C]/70 p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl bg-[#0E0C0D] border flex items-center justify-center shrink-0"
                      style={{ borderColor: `${duelist.accentHex}66` }}
                    >
                      <PixelSprite sprite={duelist.sprite} size={40} showAura={wins > 0} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-mono uppercase tracking-wider truncate"
                        style={{ color: duelist.accentHex }}
                      >
                        {BIOMES[duelist.biome].countryLabel} · {duelist.difficultyLabel}
                      </p>
                      <h4 className="text-sm font-bold text-[#F5F1ED] leading-snug break-words">{duelist.name}</h4>
                    </div>
                  </div>

                  <span className="text-[11px] font-mono tabular-nums text-[#D4A24C] shrink-0">
                    {wins}W
                  </span>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[#94A3B8] inline-flex items-center gap-1 min-w-0 truncate">
                    <PixelMapPinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {node ? `${Math.round(dist)} tiles` : BIOMES[duelist.biome].countryLabel}
                    </span>
                  </span>

                  <button
                    type="button"
                    disabled={!isNear || !onChallengeDuelist}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChallengeDuelist?.(duelist.id);
                    }}
                    className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold border shrink-0 whitespace-nowrap transition-colors ${
                      isNear && onChallengeDuelist
                        ? 'rpg-btn-sage cursor-pointer'
                        : 'bg-[#121011] border-white/10 text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {isNear ? 'Challenge' : 'Travel Closer'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Card Inspector Modal */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectedCard(null)}
        >
          <div className="flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <TcgCardView
              card={inspectedCard}
              displayName={getCardDisplayName(inspectedCard, hero)}
              size="inspect"
              owned={getOwnedCardStacks(inspectedCard.id, hero)}
            />
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[#1F1B1D] hover:bg-[#2C2629] border border-white/20 text-xs font-semibold text-[#F5F1ED] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Card</span>
            </button>
          </div>
        </div>
      )}

      {/* Duelist Champion Detail Card Modal */}
      {inspectedDuelist && (
        <EncyclopaediaCardModal
          card={buildDuelistChampionCardData(
            inspectedDuelist.duelist,
            inspectedDuelist.wins,
            inspectedDuelist.isNear
          )}
          primaryActionLabel={
            inspectedDuelist.isNear && onChallengeDuelist ? 'Challenge Champion' : undefined
          }
          onPrimaryAction={
            inspectedDuelist.isNear && onChallengeDuelist
              ? () => {
                  const id = inspectedDuelist.duelist.id;
                  setInspectedDuelist(null);
                  onChallengeDuelist(id);
                }
              : undefined
          }
          onClose={() => setInspectedDuelist(null)}
        />
      )}
    </div>
  );
}
