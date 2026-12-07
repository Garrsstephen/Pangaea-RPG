// Google Play In-App Purchase SKU Catalog for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Strictly non-pay-to-win microtransactions: 64-bit cosmetic skins, Supporter QoL, and permanent Vault/Deck slot expansions.
// ZERO combat stats, ZERO gear, ZERO Aether Marks, and ZERO crafting materials are sold for real money.

import type { HeroSpriteSkinId, PremiumStoreEntitlements } from '../types/game';

export const PLAY_STORE_PACKAGE_NAME = 'com.garrsstudios.pangaea_rpg';

export type PremiumStoreCategory = 'featured' | 'convenience_qol' | 'exclusive_skins';

export interface PremiumStoreRewardGrant {
  bonusInventorySlots?: number;
  bonusDeckSlots?: number;
  supporterPerks?: boolean;
  skinIds?: HeroSpriteSkinId[];
}

export interface PremiumStoreProduct {
  sku: string;
  title: string;
  subtitle: string;
  category: PremiumStoreCategory;
  /** Default localized GBP display price before live Google Play Billing overrides */
  defaultPriceGbp: string;
  priceAmountMicros: number;
  purchaseType: 'one_time' | 'consumable';
  badgeLabel?: string;
  accentHex: string;
  previewSkinId?: HeroSpriteSkinId;
  contentsSummary: string[];
  rewards: PremiumStoreRewardGrant;
}

export const DEFAULT_PREMIUM_STORE_ENTITLEMENTS: PremiumStoreEntitlements = {
  ownedNonConsumableSkus: [],
  unlockedStoreSkinIds: [],
  bonusInventorySlots: 0,
  bonusDeckSlots: 0,
  supporterPerksActive: false,
  purchaseHistory: [],
};

export const PREMIUM_STORE_CATALOG: PremiumStoreProduct[] = [
  // =========================================================================
  // 1. FEATURED COSMETIC & SUPPORTER BUNDLES (NON-PAY-TO-WIN)
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.founder_supporter_pack`,
    title: 'Pangaea Founder’s Sovereign Pack',
    subtitle: 'One-time Supporter bundle with exclusive 64-bit regalia, permanent Vault expansion & Supporter QoL seal.',
    category: 'featured',
    defaultPriceGbp: '£9.99',
    priceAmountMicros: 9_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Founder Pack · One-Time',
    accentHex: '#F59E0B',
    previewSkinId: 'store_gilded_sovereign',
    contentsSummary: [
      'Exclusive Skin: Gilded Sovereign (64-bit)',
      'Permanent Supporter QoL Seal (Zero-Fee Inns & Founder Crest)',
      '+20 Permanent Inventory Vault Slots',
      '100% Cosmetic & Convenience — Zero Combat Stats',
    ],
    rewards: {
      skinIds: ['store_gilded_sovereign'],
      supporterPerks: true,
      bonusInventorySlots: 20,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.ascension_starter_bundle`,
    title: 'Ascension Wayfarer Wardrobe Pack',
    subtitle: 'Expand your Wardrobe and Folio slots with zero impact on combat power or leaderboard parity.',
    category: 'featured',
    defaultPriceGbp: '£4.99',
    priceAmountMicros: 4_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Cosmetic + QoL · One-Time',
    accentHex: '#38BDF8',
    previewSkinId: 'store_astral_starknight',
    contentsSummary: [
      'Exclusive Skin: Astral Star-Knight (64-bit)',
      '+10 Permanent Inventory Vault Slots',
      '+1 Permanent Deck Builder Preset Slot',
    ],
    rewards: {
      skinIds: ['store_astral_starknight'],
      bonusInventorySlots: 10,
      bonusDeckSlots: 1,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.eclipse_cosmetic_pack`,
    title: 'Twin Eclipse Wardrobe Bundle',
    subtitle: 'Two dark-fantasy 64-bit mythic outfits bundled together at a cosmetic collector discount.',
    category: 'featured',
    defaultPriceGbp: '£5.49',
    priceAmountMicros: 5_490_000,
    purchaseType: 'one_time',
    badgeLabel: '2 Exclusive Skins',
    accentHex: '#E11D48',
    previewSkinId: 'store_crimson_eclipse_warlord',
    contentsSummary: [
      'Exclusive Skin: Crimson Eclipse Warlord (64-bit)',
      'Exclusive Skin: Obsidian Void-Strider (64-bit)',
      'Usable across all 8 classes & Ascensions',
    ],
    rewards: {
      skinIds: ['store_crimson_eclipse_warlord', 'store_obsidian_voidstrider'],
    },
  },

  // =========================================================================
  // 2. PERMANENT CONVENIENCE & QUALITY-OF-LIFE (ZERO CURRENCIES OR POWER)
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.inventory_vault_20`,
    title: 'Gilded Vault Expansion (+20 Slots)',
    subtitle: 'Permanently expands your maximum Inventory loot storage capacity by +20 slots across all zones.',
    category: 'convenience_qol',
    defaultPriceGbp: '£2.99',
    priceAmountMicros: 2_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Permanent QoL',
    accentHex: '#D4A24C',
    contentsSummary: [
      '+20 Permanent Inventory Vault Capacity',
      'Stacks with Pale Bastion Stronghold upgrades',
      'Convenience storage only — no combat bonuses',
    ],
    rewards: {
      bonusInventorySlots: 20,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.deck_slots_2`,
    title: 'Duelist Folio Expansion (+2 Deck Slots)',
    subtitle: 'Unlocks 2 extra Deck Builder preset slots for organizing regional duelist card loadouts.',
    category: 'convenience_qol',
    defaultPriceGbp: '£2.49',
    priceAmountMicros: 2_490_000,
    purchaseType: 'one_time',
    badgeLabel: 'Permanent QoL',
    accentHex: '#34D399',
    contentsSummary: [
      '+2 Permanent Deck Builder Preset Slots',
      'Instant loadout switching inside Deck Builder',
      'Convenience presets only — no card power changes',
    ],
    rewards: {
      bonusDeckSlots: 2,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.supporter_qol_seal`,
    title: 'Royal Supporter QoL Seal',
    subtitle: 'Support Pangaea RPG development with a permanent Supporter Crest and town convenience perks.',
    category: 'convenience_qol',
    defaultPriceGbp: '£4.49',
    priceAmountMicros: 4_490_000,
    purchaseType: 'one_time',
    badgeLabel: 'Account QoL',
    accentHex: '#FBBF24',
    contentsSummary: [
      'Permanent Supporter Crest on Hero Hub',
      'Complimentary Safe-Town Inn Rests & Auto-Salvage Presets',
      'Strictly Non-Pay-to-Win — zero currency or stat boosts',
    ],
    rewards: {
      supporterPerks: true,
    },
  },

  // =========================================================================
  // 3. EXCLUSIVE 64-BIT PIXEL-ART WARDROBE SKINS
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_gilded_sovereign`,
    title: 'Gilded Sovereign',
    subtitle: 'Black-and-gold fluted imperial plate, gilded laurel crown, crimson velvet mantle & sovereign greatsword.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#F59E0B',
    previewSkinId: 'store_gilded_sovereign',
    contentsSummary: ['Unlocks Gilded Sovereign in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_gilded_sovereign'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_astral_starknight`,
    title: 'Astral Star-Knight',
    subtitle: 'Midnight-indigo celestial plate inlaid with luminous cyan constellations and starlight blade.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#38BDF8',
    previewSkinId: 'store_astral_starknight',
    contentsSummary: ['Unlocks Astral Star-Knight in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_astral_starknight'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_crimson_eclipse`,
    title: 'Crimson Eclipse Warlord',
    subtitle: 'Jagged obsidian gothic armor, horned eclipse helm, blood-crimson mantle & rune battleaxe.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#E11D48',
    previewSkinId: 'store_crimson_eclipse_warlord',
    contentsSummary: ['Unlocks Crimson Eclipse Warlord in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_crimson_eclipse_warlord'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_celestial_archsage`,
    title: 'Celestial Arch-Sage',
    subtitle: 'Sapphire and ivory star-embroidered vestments, golden zodiac halo & cyan astrolabe staff.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#60A5FA',
    previewSkinId: 'store_celestial_archsage',
    contentsSummary: ['Unlocks Celestial Arch-Sage in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_celestial_archsage'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_obsidian_voidstrider`,
    title: 'Obsidian Void-Strider',
    subtitle: 'Hooded abyssal shadow coat, silver pauldrons & twin glowing amethyst void-glass daggers.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#A855F7',
    previewSkinId: 'store_obsidian_voidstrider',
    contentsSummary: ['Unlocks Obsidian Void-Strider in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_obsidian_voidstrider'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_sunforged_valkyrie`,
    title: 'Sun-Forged Valkyrie',
    subtitle: 'Gleaming solar bronze armor, white feathered winged helm, radiant cape & golden sun-spear.',
    category: 'exclusive_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    badgeLabel: '64-Bit Skin',
    accentHex: '#FBBF24',
    previewSkinId: 'store_sunforged_valkyrie',
    contentsSummary: ['Unlocks Sun-Forged Valkyrie in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_sunforged_valkyrie'],
    },
  },
];

export function getPremiumStoreProductBySku(sku: string): PremiumStoreProduct | undefined {
  return PREMIUM_STORE_CATALOG.find((p) => p.sku === sku);
}

export function isProductOwned(
  product: PremiumStoreProduct,
  entitlements?: PremiumStoreEntitlements | null
): boolean {
  if (product.purchaseType === 'consumable') return false;
  if (!entitlements) return false;
  if (entitlements.ownedNonConsumableSkus.includes(product.sku)) return true;
  if (
    product.category === 'exclusive_skins' &&
    product.previewSkinId &&
    entitlements.unlockedStoreSkinIds.includes(product.previewSkinId)
  ) {
    return true;
  }
  return false;
}

export function sanitizePremiumStoreEntitlements(
  raw?: Partial<PremiumStoreEntitlements> | null
): PremiumStoreEntitlements {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREMIUM_STORE_ENTITLEMENTS };
  }
  const ownedNonConsumableSkus = Array.isArray(raw.ownedNonConsumableSkus)
    ? Array.from(new Set(raw.ownedNonConsumableSkus.filter((s): s is string => typeof s === 'string')))
    : [];
  const unlockedStoreSkinIds = Array.isArray(raw.unlockedStoreSkinIds)
    ? Array.from(
        new Set(raw.unlockedStoreSkinIds.filter((s): s is HeroSpriteSkinId => typeof s === 'string'))
      )
    : [];
  const bonusInventorySlots =
    typeof raw.bonusInventorySlots === 'number' && Number.isFinite(raw.bonusInventorySlots)
      ? Math.max(0, Math.min(120, Math.floor(raw.bonusInventorySlots)))
      : 0;
  const bonusDeckSlots =
    typeof raw.bonusDeckSlots === 'number' && Number.isFinite(raw.bonusDeckSlots)
      ? Math.max(0, Math.min(4, Math.floor(raw.bonusDeckSlots)))
      : 0;
  const purchaseHistory = Array.isArray(raw.purchaseHistory)
    ? raw.purchaseHistory
        .filter(
          (entry) =>
            Boolean(entry) &&
            typeof entry.sku === 'string' &&
            typeof entry.orderId === 'string' &&
            typeof entry.purchasedAt === 'number'
        )
        .slice(-40)
    : [];

  return {
    ownedNonConsumableSkus,
    unlockedStoreSkinIds,
    bonusInventorySlots,
    bonusDeckSlots,
    supporterPerksActive: Boolean(raw.supporterPerksActive),
    purchaseHistory,
    lastRestoreAt: typeof raw.lastRestoreAt === 'number' ? raw.lastRestoreAt : undefined,
  };
}
