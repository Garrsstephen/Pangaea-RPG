import { useMemo, useState } from 'react';
import { BookOpen, Check } from '@/src/components/LucideIcons';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { ARCHETYPE_TREES } from '../data/classData';
import {
  RARITY_ORDER,
  computeEquipmentSwapDiff,
  getArmourPieceProfile,
  getEquipmentTooltipText,
  getEquippedSlotItems,
  getLootRarityDisplay,
  getLootTemplate,
  getWeaponSubtypeLabel,
  isItemUsableByClass,
  scaleLootStats,
} from '../data/lootData';
import {
  WORLD_EVENT_CURRENCY_NAME,
  WORLD_EVENT_EXCHANGE_OFFERS,
  WorldEventExchangeOffer,
} from '../data/worldEventData';
import { HeroBuildState } from '../types/game';
import { buildEventOfferCardData } from '../utils/hubCardBuilders';
import { EncyclopaediaCardData, EncyclopaediaCardModal } from './EncyclopaediaCardModal';
import { PixelSprite } from './PixelSprite';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import { PixelAetherMarkIcon } from './PixelUiIcons';

interface EventShopViewProps {
  hero: HeroBuildState;
  onPurchaseWorldEventReward?: (offerId: string) => void;
  compactHeader?: boolean;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

type ShopCategory = 'all' | 'weapons' | 'armor' | 'accessories' | 'supplies';
type EventShopSortBy = 'default' | 'cost_asc' | 'cost_desc' | 'rarity_desc' | 'name_asc';

const SHOP_CATEGORY_TABS: { id: ShopCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'accessories', label: 'Accessories' },
  { id: 'supplies', label: 'Supplies & Runes' },
];

function matchesShopCategory(offer: WorldEventExchangeOffer, category: ShopCategory): boolean {
  if (category === 'all') return true;
  if (category === 'supplies') return offer.kind !== 'equipment';
  if (offer.kind !== 'equipment' || !offer.templateId) return false;
  const tpl = getLootTemplate(offer.templateId);
  if (!tpl) return false;
  if (category === 'weapons') return tpl.slot === 'Weapon' || tpl.slot === 'Off-Hand';
  if (category === 'armor') return tpl.slot === 'Armor' || tpl.slot === 'Helmet';
  if (category === 'accessories') {
    return tpl.slot === 'Legs' || tpl.slot === 'Feet' || tpl.slot === 'Amulet';
  }
  return true;
}

interface EventOfferModalState {
  card: EncyclopaediaCardData;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  returnLabel?: string;
  onReturn?: () => void;
}

export function EventShopView({
  hero,
  onPurchaseWorldEventReward,
  compactHeader = false,
  onOpenEncyclopaedia,
}: EventShopViewProps) {
  const [category, setCategory] = useState<ShopCategory>('all');
  const [usableOnly, setUsableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<EventShopSortBy>('default');
  const [inspectedModal, setInspectedModal] = useState<EventOfferModalState | null>(null);

  const effectiveAscId = getEffectiveAscensionId(hero);
  const eventMarks = hero.eventCurrency ?? 0;
  const equippedMap = useMemo(() => getEquippedSlotItems(hero), [hero]);
  const ownedTemplateIds = useMemo(
    () => new Set((hero.lootInventory ?? []).map((item) => item.templateId)),
    [hero.lootInventory]
  );

  const filteredOffers = useMemo(() => {
    const list = WORLD_EVENT_EXCHANGE_OFFERS.filter((offer) => {
      if (!matchesShopCategory(offer, category)) return false;
      if (usableOnly && offer.kind === 'equipment' && offer.templateId) {
        const tpl = getLootTemplate(offer.templateId);
        if (tpl && !isItemUsableByClass(tpl, hero.archetype, effectiveAscId)) {
          return false;
        }
      }
      return true;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'cost_asc') {
        if (a.costMarks !== b.costMarks) return a.costMarks - b.costMarks;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'cost_desc') {
        if (a.costMarks !== b.costMarks) return b.costMarks - a.costMarks;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'rarity_desc') {
        const aTpl = a.templateId ? getLootTemplate(a.templateId) : undefined;
        const bTpl = b.templateId ? getLootTemplate(b.templateId) : undefined;
        const aScore = aTpl ? RARITY_ORDER.indexOf(aTpl.rarity) * 2 + (aTpl.isUltraMythic ? 1 : 0) : -1;
        const bScore = bTpl ? RARITY_ORDER.indexOf(bTpl.rarity) * 2 + (bTpl.isUltraMythic ? 1 : 0) : -1;
        if (aScore !== bScore) return bScore - aScore;
        return b.costMarks - a.costMarks;
      }
      return a.name.localeCompare(b.name);
    });
  }, [category, usableOnly, sortBy, hero.archetype, effectiveAscId]);

  const classTitle = ARCHETYPE_TREES[hero.archetype].title.split(' ')[0];

  return (
    <div className="space-y-4">
      {!compactHeader && (
        <div className="bg-[#181118] border border-rose-500/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] flex items-center gap-2">
                <PixelAetherMarkIcon className="w-5 h-5 shrink-0" />
                <span>Aether Reliquary · Event Currency Shop</span>
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                Trade {WORLD_EVENT_CURRENCY_NAME} for Raid gear &amp; supplies.
              </p>
            </div>
            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() =>
                  onOpenEncyclopaedia({
                    tab: 'guide',
                    chapterId: 'stronghold_realms',
                    articleId: 'bounties_exploration_guide',
                  })
                }
                title="Open World Events & Aether Reliquary Guide in Encyclopaedia"
                aria-label="Open World Events & Aether Reliquary Guide in Encyclopaedia"
                className="w-7 h-7 rounded-md bg-[#0E1826] hover:bg-[#17263B] border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="text-xs font-mono font-bold text-rose-300 tabular-nums inline-flex items-center gap-1.5 shrink-0">
            <PixelAetherMarkIcon className="w-4 h-4 shrink-0" />
            <span>
              {eventMarks.toLocaleString()} {WORLD_EVENT_CURRENCY_NAME}
            </span>
          </div>
        </div>
      )}

      {/* Sub-Menu Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-2.5">
        {SHOP_CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
                  : 'bg-[#0C1018] border-white/10 text-[#8892A0] hover:text-white'
              }`}
            >
              {tab.label}
              {tab.id === 'all' ? ` (${WORLD_EVENT_EXCHANGE_OFFERS.length})` : ''}
            </button>
          );
        })}
      </div>

      {/* Compact Toolbar: Class Usability & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141822] border border-white/10 rounded-xl p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUsableOnly((v) => !v)}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              usableOnly
                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#BAE6FD]'
                : 'bg-[#0D1017] border-white/15 text-[#9AA4B2] hover:text-white'
            }`}
          >
            {usableOnly ? `${classTitle}-Usable Only` : 'All Classes'}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as EventShopSortBy)}
            aria-label="Sort event shop offers"
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0D1017] border border-white/15 text-xs text-[#F6E2B3] focus:border-[#D4A24C] focus:outline-none"
          >
            <option value="default">Sort: Featured</option>
            <option value="cost_asc">Price: Low → High</option>
            <option value="cost_desc">Price: High → Low</option>
            <option value="rarity_desc">Rarity: Highest</option>
            <option value="name_asc">Name: A–Z</option>
          </select>
        </div>

        <span className="text-[11px] font-mono text-[#9AA4B2] tabular-nums px-1">
          {filteredOffers.length} offers
        </span>
      </div>

      {/* Minimal Offer Tiles Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rpg-panel-recessed rounded-xl p-6 text-center text-xs text-[#9AA4B2]">
          No event offers match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredOffers.map((offer) => {
            const tpl = offer.templateId ? getLootTemplate(offer.templateId) : undefined;
            const rarityStyle = tpl ? getLootRarityDisplay(tpl) : null;
            const alreadyOwned =
              offer.kind === 'equipment' &&
              Boolean(offer.templateId && ownedTemplateIds.has(offer.templateId));
            const canAfford = eventMarks >= offer.costMarks;
            const canUseClass = tpl ? isItemUsableByClass(tpl, hero.archetype, effectiveAscId) : true;
            const scaled = tpl ? scaleLootStats(tpl, hero.tier, hero.level) : null;
            const equippedInSlot = tpl ? equippedMap[tpl.slot]?.template : undefined;
            const swapDiff =
              tpl && scaled && !alreadyOwned
                ? computeEquipmentSwapDiff(tpl, equippedInSlot, hero.tier, hero.level)
                : null;

            const armourProfile = tpl ? getArmourPieceProfile(tpl) : null;
            const comparisonLine = swapDiff
              ? (armourProfile
                  ? [
                      { label: 'DEF', d: swapDiff.def },
                      { label: 'HP', d: swapDiff.hpBonus },
                      { label: 'WARD', d: swapDiff.wardBonus },
                      { label: 'RES', d: swapDiff.resBonus, suf: '%' },
                      { label: 'SPD', d: swapDiff.spd },
                      { label: 'CRIT', d: swapDiff.crit, suf: '%' },
                      { label: 'ATK', d: swapDiff.atk },
                      { label: 'MAG', d: swapDiff.mag },
                    ]
                  : [
                      { label: 'ATK', d: swapDiff.atk },
                      { label: 'MAG', d: swapDiff.mag },
                      { label: 'DEF', d: swapDiff.def },
                      { label: 'SPD', d: swapDiff.spd },
                      { label: 'CRIT', d: swapDiff.crit, suf: '%' },
                      { label: 'HP', d: swapDiff.hpBonus },
                      { label: 'WARD', d: swapDiff.wardBonus },
                      { label: 'RES', d: swapDiff.resBonus, suf: '%' },
                    ]
                )
                  .filter((r) => r.d !== 0)
                  .map((r) => `${r.label} ${r.d > 0 ? `+${r.d}` : r.d}${r.suf ?? ''}`)
                  .join(' · ') || 'Identical total stats'
              : undefined;

            const spriteKey =
              tpl?.icon ??
              (offer.kind === 'raid_rune'
                ? 'item_raid_rune'
                : offer.kind === 'boss_rune_bundle'
                ? 'item_boss_rune'
                : 'item_treasure_chest');

            const openOfferCard = () =>
              setInspectedModal({
                card: buildEventOfferCardData({
                  offer,
                  canAfford,
                  alreadyOwned,
                  hero,
                  comparisonLine,
                }),
                primaryActionLabel:
                  !alreadyOwned && canAfford && onPurchaseWorldEventReward
                    ? `Exchange (${offer.costMarks} Marks)`
                    : undefined,
                onPrimaryAction:
                  !alreadyOwned && canAfford && onPurchaseWorldEventReward
                    ? () => {
                        onPurchaseWorldEventReward(offer.id);
                        setInspectedModal(null);
                      }
                    : undefined,
                returnLabel: tpl && onOpenEncyclopaedia ? 'Encyclopaedia' : undefined,
                onReturn:
                  tpl && onOpenEncyclopaedia
                    ? () => {
                        setInspectedModal(null);
                        onOpenEncyclopaedia({
                          tab: 'weapons',
                          templateId: tpl.templateId,
                        });
                      }
                    : undefined,
              });

            return (
              <div
                key={offer.id}
                role="button"
                tabIndex={0}
                title={tpl ? getEquipmentTooltipText(tpl) : undefined}
                onClick={openOfferCard}
                onKeyDown={(e) => {
                  if (e.repeat) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openOfferCard();
                  }
                }}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors ${
                  rarityStyle?.isUltraMythic
                    ? 'ultra-mythic-card border-[#E5988E]/75 hover:border-[#FEF08A]'
                    : rarityStyle
                    ? `${rarityStyle.borderClass} ${rarityStyle.bgClass} hover:border-[#D4A24C]`
                    : 'bg-[#141822] border-white/10 hover:border-[#D4A24C]/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={
                      rarityStyle
                        ? {
                            background: `radial-gradient(circle at center, ${rarityStyle.hex}24 0%, #0B0E14 76%)`,
                          }
                        : undefined
                    }
                    className={`w-12 h-12 rounded-lg bg-[#0B0E14] border ${
                      rarityStyle ? rarityStyle.borderClass : 'border-white/15'
                    } flex items-center justify-center shrink-0`}
                  >
                    <PixelSprite sprite={spriteKey} size={34} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[10px] font-mono uppercase tracking-wider truncate ${
                        rarityStyle?.isUltraMythic
                          ? 'text-rose-gold font-bold'
                          : !canUseClass
                            ? 'text-rose-400'
                            : 'text-[#D4A24C]'
                      }`}
                    >
                      {tpl && rarityStyle
                        ? `${rarityStyle.label} · ${tpl.slot === 'Weapon' || tpl.slot === 'Off-Hand' ? getWeaponSubtypeLabel(tpl) : tpl.slot} · T${tpl.minTier ?? 1}+`
                        : offer.badgeLabel}
                    </p>
                    <h4
                      className={`text-sm font-bold leading-snug break-words ${
                        rarityStyle?.isUltraMythic
                          ? 'text-rose-gold'
                          : rarityStyle
                          ? rarityStyle.textClass
                          : 'text-[#F3F4F6]'
                      }`}
                    >
                      {offer.name}
                    </h4>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-rose-300 tabular-nums">
                    {offer.costMarks} Marks
                  </span>

                  <button
                    type="button"
                    disabled={!canAfford || alreadyOwned || !onPurchaseWorldEventReward}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPurchaseWorldEventReward?.(offer.id);
                    }}
                    className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      alreadyOwned
                        ? 'bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 cursor-default'
                        : canAfford
                        ? 'rpg-btn-bronze text-[#120D05] cursor-pointer'
                        : 'bg-[#181E2B] border border-white/10 text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {alreadyOwned && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>
                      {alreadyOwned
                        ? 'In Vault'
                        : canAfford
                        ? 'Exchange'
                        : `Need ${offer.costMarks - eventMarks}`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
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
}
