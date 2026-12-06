// Google Play In-App Purchase SKU Catalog for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Strictly cosmetic, convenience, and currency/material entitlements — ZERO pay-to-win combat stats.

import type { HeroSpriteSkinId, PremiumStoreEntitlements } from '../types/game';

export const PLAY_STORE_PACKAGE_NAME = 'com.garrsstudios.pangaea_rpg';

export type PremiumStoreCategory = 'featured' | 'currency_boosts' | 'exclusive_skins';

export interface PremiumStoreRewardGrant {
  aetherMarks?: number;
  astralDust?: number;
  voidStarFragments?: number;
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
  // 1. FEATURED & STARTER BUNDLES
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.founder_supporter_pack`,
    title: 'Pangaea Founder’s Sovereign Pack',
    subtitle: 'One-time Supporter bundle with exclusive 64-bit regalia, permanent vault expansion & QoL seal.',
    category: 'featured',
    defaultPriceGbp: '£9.99',
    priceAmountMicros: 9_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Best Value · One-Time',
    accentHex: '#F59E0B',
    previewSkinId: 'store_gilded_sovereign',
    contentsSummary: [
      'Exclusive Skin: Gilded Sovereign (64-bit)',
      'Permanent Supporter QoL Seal (Zero-Fee Inns & Founder Crest)',
      '+20 Permanent Inventory Vault Slots',
      '600 Aether Marks + 250 Astral Dust',
    ],
    rewards: {
      skinIds: ['store_gilded_sovereign'],
      supporterPerks: true,
      bonusInventorySlots: 20,
      aetherMarks: 600,
      astralDust: 250,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.ascension_starter_bundle`,
    title: 'Ascension Wayfarer Bundle',
    subtitle: 'Kickstart your Wardrobe and Forge craft reserves without affecting leaderboard parity.',
    category: 'featured',
    defaultPriceGbp: '£4.99',
    priceAmountMicros: 4_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Starter Pack · One-Time',
    accentHex: '#38BDF8',
    previewSkinId: 'store_astral_starknight',
    contentsSummary: [
      'Exclusive Skin: Astral Star-Knight (64-bit)',
      '+10 Permanent Inventory Vault Slots',
      '400 Aether Marks',
      '150 Astral Dust + 150 Void-Star Fragments',
    ],
    rewards: {
      skinIds: ['store_astral_starknight'],
      bonusInventorySlots: 10,
      aetherMarks: 400,
      astralDust: 150,
      voidStarFragments: 150,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.eclipse_cosmetic_pack`,
    title: 'Twin Eclipse Wardrobe Bundle',
    subtitle: 'Two dark-fantasy 64-bit mythic outfits paired with Aether Marks for the Reliquary.',
    category: 'featured',
    defaultPriceGbp: '£6.99',
    priceAmountMicros: 6_990_000,
    purchaseType: 'one_time',
    badgeLabel: '2 Skins + Marks',
    accentHex: '#E11D48',
    previewSkinId: 'store_crimson_eclipse_warlord',
    contentsSummary: [
      'Exclusive Skin: Crimson Eclipse Warlord (64-bit)',
      'Exclusive Skin: Obsidian Void-Strider (64-bit)',
      '350 Aether Marks',
    ],
    rewards: {
      skinIds: ['store_crimson_eclipse_warlord', 'store_obsidian_voidstrider'],
      aetherMarks: 350,
    },
  },

  // =========================================================================
  // 2. PREMIUM CURRENCY, MATERIALS & PERMANENT QOL EXPANSIONS
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.aether_marks_300`,
    title: 'Pouch of 300 Aether Marks',
    subtitle: 'Spend inside the Aether Reliquary on rotating event relics, tonics, and runes.',
    category: 'currency_boosts',
    defaultPriceGbp: '£2.49',
    priceAmountMicros: 2_490_000,
    purchaseType: 'consumable',
    accentHex: '#A855F7',
    contentsSummary: ['300 Aether Marks delivered immediately'],
    rewards: {
      aetherMarks: 300,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.aether_marks_1000`,
    title: 'Royal Coffer of 1,150 Aether Marks',
    subtitle: '1,000 Aether Marks plus 150 bonus Marks for dedicated Reliquary collectors.',
    category: 'currency_boosts',
    defaultPriceGbp: '£6.99',
    priceAmountMicros: 6_990_000,
    purchaseType: 'consumable',
    badgeLabel: '+15% Bonus',
    accentHex: '#C084FC',
    contentsSummary: ['1,000 Base Aether Marks', '+150 Bonus Aether Marks (1,150 Total)'],
    rewards: {
      aetherMarks: 1150,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.astral_forge_cache`,
    title: 'Astral Dust & Star-Shard Satchel',
    subtitle: 'Refill Pale Bastion respec and crafting reserves with Astral Dust and Void-Star Fragments.',
    category: 'currency_boosts',
    defaultPriceGbp: '£3.99',
    priceAmountMicros: 3_990_000,
    purchaseType: 'consumable',
    accentHex: '#22D3EE',
    contentsSummary: [
      '300 Astral Dust',
      '200 Void-Star Fragments',
      '150 Aether Marks',
    ],
    rewards: {
      astralDust: 300,
      voidStarFragments: 200,
      aetherMarks: 150,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.inventory_vault_20`,
    title: 'Gilded Vault Expansion (+20 Slots)',
    subtitle: 'Permanently expands your maximum Inventory loot capacity by +20 slots across all zones.',
    category: 'currency_boosts',
    defaultPriceGbp: '£2.99',
    priceAmountMicros: 2_990_000,
    purchaseType: 'one_time',
    badgeLabel: 'Permanent QoL',
    accentHex: '#D4A24C',
    contentsSummary: ['+20 Permanent Inventory Vault Capacity', 'Stacks with Pale Bastion Stronghold upgrades'],
    rewards: {
      bonusInventorySlots: 20,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.deck_slots_2`,
    title: 'Duelist Folio Expansion (+2 Deck Slots)',
    subtitle: 'Unlocks 2 extra Deck Builder preset slots (up to 5 saved card decks) for regional duelists.',
    category: 'currency_boosts',
    defaultPriceGbp: '£2.49',
    priceAmountMicros: 2_490_000,
    purchaseType: 'one_time',
    badgeLabel: 'Permanent QoL',
    accentHex: '#34D399',
    contentsSummary: ['+2 Permanent Deck Builder Preset Slots (3 → 5)', 'Instant access inside Deck Builder'],
    rewards: {
      bonusDeckSlots: 2,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.supporter_qol_seal`,
    title: 'Royal Supporter QoL Seal',
    subtitle: 'Support Pangaea RPG development with permanent convenience perks and zero P2W combat stats.',
    category: 'currency_boosts',
    defaultPriceGbp: '£4.49',
    priceAmountMicros: 4_490_000,
    purchaseType: 'one_time',
    badgeLabel: 'Account QoL',
    accentHex: '#FBBF24',
    contentsSummary: [
      'Permanent Supporter Crest on Hero Hub',
      'Complimentary Safe-Town Inn Rests & Auto-Salvage Presets',
      '150 Aether Marks Bonus',
    ],
    rewards: {
      supporterPerks: true,
      aetherMarks: 150,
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
