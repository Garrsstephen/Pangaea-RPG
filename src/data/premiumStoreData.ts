// Google Play In-App Purchase SKU Catalog & Entitlement Safeguards for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Strictly non-pay-to-win microtransactions:
//   - Combined Packs (Expeditionist Boost Pack 60m, Grand Expedition Boost Pack 3h, Founder's Complete Pack)
//   - Founder Skins & 64-bit Wardrobe Cosmetics (0 combat stats)
//   - Timed Progression Boosts (+15% XP, +10% Item Drop Chance, +15% Soul Drop Rate; capped at 240m per boost)
//   - Permanent Convenience QoL (Vault & Deck Folio Slots)
// ZERO combat stats, ZERO gear, ZERO leaderboard damage advantage.

import type {
  HeroSpriteSkinId,
  PremiumStoreEntitlements,
  StoreTimedBoostTimers,
} from '../types/game';

export const PLAY_STORE_PACKAGE_NAME = 'com.garrsstudios.pangaea_rpg';

/** Hard per-boost stacking ceiling: 240 minutes (4 hours) from current time */
export const BOOST_DURATION_CAP_MINUTES = 240;
export const BOOST_DURATION_CAP_MS = BOOST_DURATION_CAP_MINUTES * 60 * 1000;
/** Threshold at which the Store displays a near-cap stacking warning */
export const BOOST_NEAR_CAP_THRESHOLD_MINUTES = 180;

export const STORE_BOOST_RATES = {
  xpBonusPct: 15,
  dropChanceBonusPct: 10,
  soulDropBonusPct: 15,
} as const;

export type StoreBoostKey = 'xp' | 'drop' | 'soul';

export type PremiumStoreCategory = 'packs_bundles' | 'founder_skins' | 'timed_boosts';

export interface StoreBoostGrantMinutes {
  xpMinutes?: number;
  dropMinutes?: number;
  soulMinutes?: number;
}

export interface PremiumStoreRewardGrant {
  bonusInventorySlots?: number;
  bonusDeckSlots?: number;
  supporterPerks?: boolean;
  founderCrest?: boolean;
  skinIds?: HeroSpriteSkinId[];
  boosts?: StoreBoostGrantMinutes;
}

export interface PremiumStoreProduct {
  sku: string;
  /** Optional legacy/prefixed SKU aliases that map to this canonical product on restore */
  legacySkuAliases?: string[];
  title: string;
  subtitle: string;
  category: PremiumStoreCategory;
  /** Default localized GBP display price before live Google Play Billing overrides */
  defaultPriceGbp: string;
  priceAmountMicros: number;
  purchaseType: 'one_time' | 'consumable';
  /** Explicit Play Billing settlement action */
  billingAction: 'acknowledgePurchase' | 'consumePurchase';
  badgeLabel?: string;
  accentHex: string;
  previewSkinId?: HeroSpriteSkinId;
  /** Dedicated 64-bit pixel-art icon asset (optimized WebP) */
  iconUrl?: string;
  contentsSummary: string[];
  rewards: PremiumStoreRewardGrant;
}

export const FOUNDER_SKIN_IDS: HeroSpriteSkinId[] = [
  'store_gilded_sovereign',
  'store_astral_starknight',
  'store_crimson_eclipse_warlord',
];

export const STORE_ICON_ASSETS = {
  founderChest: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1_ebd55179.webp',
  expeditionPack: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__1__d599e06c.webp',
  soulLantern: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__2__be3b388b.webp',
  dropAstrolabe: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__3__bcb695b2.webp',
  xpTome: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__4__14b889bd.webp',
  founderCrimson: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__5__dcea6d78.webp',
  founderAstral: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__6__9eafd809.webp',
  founderSovereign: '/assets/aistudio/Gemini_Generated_Image_n4t1wwn4t1wwn4t1__7__1ed2b62a.webp',
} as const;

export const DEFAULT_STORE_BOOST_TIMERS: StoreTimedBoostTimers = {
  xpExpiresAtMs: 0,
  dropExpiresAtMs: 0,
  soulExpiresAtMs: 0,
};

export const DEFAULT_PREMIUM_STORE_ENTITLEMENTS: PremiumStoreEntitlements = {
  ownedNonConsumableSkus: [],
  unlockedStoreSkinIds: [],
  bonusInventorySlots: 0,
  bonusDeckSlots: 0,
  supporterPerksActive: false,
  founderCrestActive: false,
  activeBoosts: { ...DEFAULT_STORE_BOOST_TIMERS },
  grantedBundleBoosts: [],
  processedPurchaseTokens: [],
  purchaseHistory: [],
};

export const PREMIUM_STORE_CATALOG: PremiumStoreProduct[] = [
  // =========================================================================
  // 1. PACKS & BUNDLES (COMBINED PACKS + PERMANENT CONVENIENCE)
  // =========================================================================
  {
    sku: 'pack_founder_complete',
    legacySkuAliases: [
      `${PLAY_STORE_PACKAGE_NAME}.pack_founder_complete`,
      `${PLAY_STORE_PACKAGE_NAME}.founder_supporter_pack`,
    ],
    title: "Founder's Complete Pack",
    subtitle:
      'All 3 64-bit Founder Skins + Founder Crest (0 combat stats) plus a one-time 120-minute trio of XP, Drop, and Soul boosts.',
    category: 'packs_bundles',
    defaultPriceGbp: '£11.99',
    priceAmountMicros: 11_990_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Non-Consumable · Best Value',
    accentHex: '#F59E0B',
    iconUrl: STORE_ICON_ASSETS.founderChest,
    contentsSummary: [
      'Unlocks all 3 Founder Skins (Gilded Sovereign, Astral Star-Knight, Crimson Eclipse Warlord)',
      'Permanent Founder Crest & Supporter QoL Seal (0 combat stats)',
      'One-Time Bonus: +15% XP, +10% Drop Chance & +15% Soul Drop Rate for 120m each',
      'Restore Purchases keeps all 3 skins & crest permanently without re-granting one-time boosts',
    ],
    rewards: {
      skinIds: [...FOUNDER_SKIN_IDS],
      supporterPerks: true,
      founderCrest: true,
      boosts: {
        xpMinutes: 120,
        dropMinutes: 120,
        soulMinutes: 120,
      },
    },
  },
  {
    sku: 'pack_boost_bundle_60m',
    legacySkuAliases: [`${PLAY_STORE_PACKAGE_NAME}.pack_boost_bundle_60m`],
    title: 'Expeditionist Boost Pack (60m)',
    subtitle:
      'All three timed expedition draughts bundled together for an hour of accelerated farming with zero combat power advantage.',
    category: 'packs_bundles',
    defaultPriceGbp: '£2.49',
    priceAmountMicros: 2_490_000,
    purchaseType: 'consumable',
    billingAction: 'consumePurchase',
    badgeLabel: 'Consumable · 60m Trio',
    accentHex: '#10B981',
    iconUrl: STORE_ICON_ASSETS.expeditionPack,
    contentsSummary: [
      '+15% XP Boost for 60 minutes',
      '+10% Item Drop Chance Boost for 60 minutes',
      '+15% Soul Drop Rate Boost for 60 minutes',
      'Stacks cleanly up to the 240-minute per-boost duration cap',
    ],
    rewards: {
      boosts: {
        xpMinutes: 60,
        dropMinutes: 60,
        soulMinutes: 60,
      },
    },
  },
  {
    sku: 'pack_boost_bundle_180m',
    legacySkuAliases: [`${PLAY_STORE_PACKAGE_NAME}.pack_boost_bundle_180m`],
    title: 'Grand Expedition Boost Pack (3h)',
    subtitle:
      'Three full hours of synchronized XP, Item Drop Chance, and Soul Drop Rate boosts for extended realm hunts.',
    category: 'packs_bundles',
    defaultPriceGbp: '£5.99',
    priceAmountMicros: 5_990_000,
    purchaseType: 'consumable',
    billingAction: 'consumePurchase',
    badgeLabel: 'Consumable · 3h Trio',
    accentHex: '#38BDF8',
    iconUrl: STORE_ICON_ASSETS.dropAstrolabe,
    contentsSummary: [
      '+15% XP Boost for 180 minutes (3 hours)',
      '+10% Item Drop Chance Boost for 180 minutes (3 hours)',
      '+15% Soul Drop Rate Boost for 180 minutes (3 hours)',
      'Stacks cleanly up to the 240-minute per-boost duration cap · Zero combat stats',
    ],
    rewards: {
      boosts: {
        xpMinutes: 180,
        dropMinutes: 180,
        soulMinutes: 180,
      },
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.inventory_vault_20`,
    title: 'Gilded Vault Expansion (+20 Slots)',
    subtitle: 'Permanently expands your maximum Inventory loot storage capacity by +20 slots across all zones.',
    category: 'packs_bundles',
    defaultPriceGbp: '£2.99',
    priceAmountMicros: 2_990_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Permanent QoL',
    accentHex: '#D4A24C',
    contentsSummary: [
      '+20 Permanent Inventory Vault Capacity',
      'Stacks with Pale Bastion Stronghold upgrades',
      'Convenience storage only — zero combat bonuses',
    ],
    rewards: {
      bonusInventorySlots: 20,
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.deck_slots_2`,
    title: 'Duelist Folio Expansion (+2 Deck Slots)',
    subtitle: 'Unlocks 2 extra Deck Builder preset slots for organizing regional duelist card loadouts.',
    category: 'packs_bundles',
    defaultPriceGbp: '£2.49',
    priceAmountMicros: 2_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Permanent QoL',
    accentHex: '#34D399',
    contentsSummary: [
      '+2 Permanent Deck Builder Preset Slots',
      'Instant loadout switching inside Deck Builder',
      'Convenience presets only — zero card power changes',
    ],
    rewards: {
      bonusDeckSlots: 2,
    },
  },

  // =========================================================================
  // 2. FOUNDER SKINS & 64-BIT COSMETICS (NON-CONSUMABLE · 0 COMBAT STATS)
  // =========================================================================
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_gilded_sovereign`,
    legacySkuAliases: ['skin_founder_sovereign'],
    title: 'Gilded Sovereign (Founder Skin)',
    subtitle: 'Ivory & gilded winged founder plate, radiant helm crest, and sovereign mantle. 0 combat stats.',
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Founder Skin · 0 Stats',
    accentHex: '#F59E0B',
    previewSkinId: 'store_gilded_sovereign',
    iconUrl: STORE_ICON_ASSETS.founderSovereign,
    contentsSummary: [
      'Unlocks Gilded Sovereign in Wardrobe immediately',
      'Included in Founder’s Complete Pack · Usable on all 8 classes & Ascensions',
    ],
    rewards: {
      skinIds: ['store_gilded_sovereign'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_astral_starknight`,
    legacySkuAliases: ['skin_founder_astral'],
    title: 'Astral Star-Knight (Founder Skin)',
    subtitle: 'Sapphire and gold celestial winged armor inlaid with starlight constellations. 0 combat stats.',
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Founder Skin · 0 Stats',
    accentHex: '#38BDF8',
    previewSkinId: 'store_astral_starknight',
    iconUrl: STORE_ICON_ASSETS.founderAstral,
    contentsSummary: [
      'Unlocks Astral Star-Knight in Wardrobe immediately',
      'Included in Founder’s Complete Pack · Usable on all 8 classes & Ascensions',
    ],
    rewards: {
      skinIds: ['store_astral_starknight'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_crimson_eclipse`,
    legacySkuAliases: ['skin_founder_eclipse'],
    title: 'Crimson Eclipse Warlord (Founder Skin)',
    subtitle: 'Horned volcanic crimson warplate wreathed in ember sparks and obsidian chain. 0 combat stats.',
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: 'Founder Skin · 0 Stats',
    accentHex: '#E11D48',
    previewSkinId: 'store_crimson_eclipse_warlord',
    iconUrl: STORE_ICON_ASSETS.founderCrimson,
    contentsSummary: [
      'Unlocks Crimson Eclipse Warlord in Wardrobe immediately',
      'Included in Founder’s Complete Pack · Usable on all 8 classes & Ascensions',
    ],
    rewards: {
      skinIds: ['store_crimson_eclipse_warlord'],
    },
  },
  {
    sku: `${PLAY_STORE_PACKAGE_NAME}.skin_celestial_archsage`,
    title: 'Celestial Arch-Sage',
    subtitle: 'Sapphire and ivory star-embroidered vestments, golden zodiac halo & cyan astrolabe staff.',
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: '64-Bit Skin · 0 Stats',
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
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: '64-Bit Skin · 0 Stats',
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
    category: 'founder_skins',
    defaultPriceGbp: '£3.49',
    priceAmountMicros: 3_490_000,
    purchaseType: 'one_time',
    billingAction: 'acknowledgePurchase',
    badgeLabel: '64-Bit Skin · 0 Stats',
    accentHex: '#FBBF24',
    previewSkinId: 'store_sunforged_valkyrie',
    contentsSummary: ['Unlocks Sun-Forged Valkyrie in Wardrobe immediately', 'Usable on every class & Ascension'],
    rewards: {
      skinIds: ['store_sunforged_valkyrie'],
    },
  },

  // =========================================================================
  // 3. TIMED BOOSTS (CONSUMABLE · 240-MINUTE DURATION CAP PER BOOST)
  // =========================================================================
  {
    sku: 'boost_xp_60m',
    legacySkuAliases: [`${PLAY_STORE_PACKAGE_NAME}.boost_xp_60m`],
    title: 'XP Boost Tome (60m)',
    subtitle: 'Ancient gilded codex granting +15% Experience from battles and dungeons for 60 minutes.',
    category: 'timed_boosts',
    defaultPriceGbp: '£0.99',
    priceAmountMicros: 990_000,
    purchaseType: 'consumable',
    billingAction: 'consumePurchase',
    badgeLabel: '+15% XP · 60m',
    accentHex: '#F59E0B',
    iconUrl: STORE_ICON_ASSETS.xpTome,
    contentsSummary: [
      '+15% XP earned from combat victories for 60 minutes',
      'Stacks up to 240 minutes max cap · Zero leaderboard impact',
    ],
    rewards: {
      boosts: {
        xpMinutes: 60,
      },
    },
  },
  {
    sku: 'boost_drop_60m',
    legacySkuAliases: [`${PLAY_STORE_PACKAGE_NAME}.boost_drop_60m`],
    title: 'Item Drop Chance Boost (60m)',
    subtitle: 'Emerald-inlaid celestial astrolabe granting +10% Item Drop Chance from encounters for 60 minutes.',
    category: 'timed_boosts',
    defaultPriceGbp: '£0.99',
    priceAmountMicros: 990_000,
    purchaseType: 'consumable',
    billingAction: 'consumePurchase',
    badgeLabel: '+10% Drop · 60m',
    accentHex: '#10B981',
    iconUrl: STORE_ICON_ASSETS.dropAstrolabe,
    contentsSummary: [
      '+10% Item Drop Chance from defeated foes for 60 minutes',
      'Stacks up to 240 minutes max cap · Zero combat stats',
    ],
    rewards: {
      boosts: {
        dropMinutes: 60,
      },
    },
  },
  {
    sku: 'boost_soul_60m',
    legacySkuAliases: [`${PLAY_STORE_PACKAGE_NAME}.boost_soul_60m`],
    title: 'Soul Drop Rate Boost (60m)',
    subtitle: 'Wrought-iron astral lantern granting +15% Soul & Reaped Soul yield for 60 minutes.',
    category: 'timed_boosts',
    defaultPriceGbp: '£0.99',
    priceAmountMicros: 990_000,
    purchaseType: 'consumable',
    billingAction: 'consumePurchase',
    badgeLabel: '+15% Souls · 60m',
    accentHex: '#38BDF8',
    iconUrl: STORE_ICON_ASSETS.soulLantern,
    contentsSummary: [
      '+15% Soul & Reaped Soul Drop Rate for 60 minutes',
      'Stacks up to 240 minutes max cap · Zero leaderboard impact',
    ],
    rewards: {
      boosts: {
        soulMinutes: 60,
      },
    },
  },
];

// Legacy bundles recognized on Restore Purchases even if superseded in storefront display
const LEGACY_RESTORE_ONLY_REWARDS: Record<string, PremiumStoreRewardGrant> = {
  [`${PLAY_STORE_PACKAGE_NAME}.ascension_starter_bundle`]: {
    skinIds: ['store_astral_starknight'],
    bonusInventorySlots: 10,
    bonusDeckSlots: 1,
  },
  [`${PLAY_STORE_PACKAGE_NAME}.eclipse_cosmetic_pack`]: {
    skinIds: ['store_crimson_eclipse_warlord', 'store_obsidian_voidstrider'],
  },
  [`${PLAY_STORE_PACKAGE_NAME}.supporter_qol_seal`]: {
    supporterPerks: true,
  },
};

export function getPremiumStoreProductBySku(sku: string): PremiumStoreProduct | undefined {
  return PREMIUM_STORE_CATALOG.find(
    (p) => p.sku === sku || Boolean(p.legacySkuAliases?.includes(sku))
  );
}

export function isProductOwned(
  product: PremiumStoreProduct,
  entitlements?: PremiumStoreEntitlements | null
): boolean {
  if (product.purchaseType === 'consumable') return false;
  if (!entitlements) return false;
  if (entitlements.ownedNonConsumableSkus.includes(product.sku)) return true;
  if (
    product.legacySkuAliases?.some((alias) =>
      entitlements.ownedNonConsumableSkus.includes(alias)
    )
  ) {
    return true;
  }
  if (
    product.category === 'founder_skins' &&
    product.previewSkinId &&
    entitlements.unlockedStoreSkinIds.includes(product.previewSkinId)
  ) {
    return true;
  }
  return false;
}

export function sanitizeStoreBoostTimers(
  raw?: Partial<StoreTimedBoostTimers> | null,
  nowMs: number = Date.now()
): StoreTimedBoostTimers {
  const maxAllowed = nowMs + BOOST_DURATION_CAP_MS;
  const clampExpiry = (v: unknown): number => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return 0;
    const floored = Math.floor(v);
    return floored <= nowMs ? 0 : Math.min(maxAllowed, floored);
  };
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STORE_BOOST_TIMERS };
  }
  return {
    xpExpiresAtMs: clampExpiry(raw.xpExpiresAtMs),
    dropExpiresAtMs: clampExpiry(raw.dropExpiresAtMs),
    soulExpiresAtMs: clampExpiry(raw.soulExpiresAtMs),
  };
}

export function sanitizePremiumStoreEntitlements(
  raw?: Partial<PremiumStoreEntitlements> | null,
  nowMs: number = Date.now()
): PremiumStoreEntitlements {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PREMIUM_STORE_ENTITLEMENTS,
      activeBoosts: { ...DEFAULT_STORE_BOOST_TIMERS },
    };
  }
  const ownedNonConsumableSkus = Array.isArray(raw.ownedNonConsumableSkus)
    ? Array.from(
        new Set(raw.ownedNonConsumableSkus.filter((s): s is string => typeof s === 'string'))
      )
    : [];
  const unlockedStoreSkinIds = Array.isArray(raw.unlockedStoreSkinIds)
    ? Array.from(
        new Set(
          raw.unlockedStoreSkinIds.filter((s): s is HeroSpriteSkinId => typeof s === 'string')
        )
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
  const grantedBundleBoosts = Array.isArray(raw.grantedBundleBoosts)
    ? Array.from(
        new Set(
          raw.grantedBundleBoosts.filter((s): s is string => typeof s === 'string' && s.length > 0)
        )
      )
    : [];
  const processedPurchaseTokens = Array.isArray(raw.processedPurchaseTokens)
    ? Array.from(
        new Set(
          raw.processedPurchaseTokens.filter(
            (s): s is string => typeof s === 'string' && s.length > 0
          )
        )
      ).slice(-120)
    : [];
  const purchaseHistory = Array.isArray(raw.purchaseHistory)
    ? raw.purchaseHistory
        .filter(
          (entry) =>
            Boolean(entry) &&
            typeof entry.sku === 'string' &&
            typeof entry.orderId === 'string' &&
            typeof entry.purchasedAt === 'number'
        )
        .slice(-50)
    : [];

  return {
    ownedNonConsumableSkus,
    unlockedStoreSkinIds,
    bonusInventorySlots,
    bonusDeckSlots,
    supporterPerksActive: Boolean(raw.supporterPerksActive || raw.founderCrestActive),
    founderCrestActive: Boolean(
      raw.founderCrestActive ||
        ownedNonConsumableSkus.includes('pack_founder_complete') ||
        ownedNonConsumableSkus.includes(`${PLAY_STORE_PACKAGE_NAME}.founder_supporter_pack`)
    ),
    activeBoosts: sanitizeStoreBoostTimers(raw.activeBoosts, nowMs),
    grantedBundleBoosts,
    processedPurchaseTokens,
    purchaseHistory,
    lastRestoreAt: typeof raw.lastRestoreAt === 'number' ? raw.lastRestoreAt : undefined,
  };
}

export interface ActiveStoreBoostSnapshot {
  xpRemainingMs: number;
  dropRemainingMs: number;
  soulRemainingMs: number;
  xpMinutesLeft: number;
  dropMinutesLeft: number;
  soulMinutesLeft: number;
  xpMultiplier: number;
  dropChanceBonusPct: number;
  soulMultiplier: number;
  anyActive: boolean;
}

export function getActiveStoreBoostSnapshot(
  entitlements?: PremiumStoreEntitlements | null,
  nowMs: number = Date.now()
): ActiveStoreBoostSnapshot {
  const timers = sanitizeStoreBoostTimers(entitlements?.activeBoosts, nowMs);
  const xpRemainingMs = Math.max(0, Math.min(BOOST_DURATION_CAP_MS, timers.xpExpiresAtMs - nowMs));
  const dropRemainingMs = Math.max(
    0,
    Math.min(BOOST_DURATION_CAP_MS, timers.dropExpiresAtMs - nowMs)
  );
  const soulRemainingMs = Math.max(
    0,
    Math.min(BOOST_DURATION_CAP_MS, timers.soulExpiresAtMs - nowMs)
  );
  const xpMinutesLeft = Math.ceil(xpRemainingMs / 60_000);
  const dropMinutesLeft = Math.ceil(dropRemainingMs / 60_000);
  const soulMinutesLeft = Math.ceil(soulRemainingMs / 60_000);

  return {
    xpRemainingMs,
    dropRemainingMs,
    soulRemainingMs,
    xpMinutesLeft,
    dropMinutesLeft,
    soulMinutesLeft,
    xpMultiplier: xpRemainingMs > 0 ? 1 + STORE_BOOST_RATES.xpBonusPct / 100 : 1,
    dropChanceBonusPct: dropRemainingMs > 0 ? STORE_BOOST_RATES.dropChanceBonusPct : 0,
    soulMultiplier: soulRemainingMs > 0 ? 1 + STORE_BOOST_RATES.soulDropBonusPct / 100 : 1,
    anyActive: xpRemainingMs > 0 || dropRemainingMs > 0 || soulRemainingMs > 0,
  };
}

export interface BoostCapPreviewItem {
  key: StoreBoostKey;
  label: string;
  currentMinutes: number;
  requestedMinutes: number;
  appliedMinutes: number;
  clippedMinutes: number;
  resultingMinutes: number;
  atCapBefore: boolean;
  nearCapBefore: boolean;
}

export interface BoostCapPreviewResult {
  items: BoostCapPreviewItem[];
  nextTimers: StoreTimedBoostTimers;
  anyAtCap: boolean;
  allAtCap: boolean;
  anyNearCap: boolean;
  anyClipped: boolean;
  warningText: string | null;
}

export function previewBoostGrantWithCap(
  entitlements: PremiumStoreEntitlements | null | undefined,
  grant: StoreBoostGrantMinutes | undefined,
  nowMs: number = Date.now()
): BoostCapPreviewResult {
  const timers = sanitizeStoreBoostTimers(entitlements?.activeBoosts, nowMs);
  const maxExpiry = nowMs + BOOST_DURATION_CAP_MS;
  const nextTimers: StoreTimedBoostTimers = { ...timers };
  const items: BoostCapPreviewItem[] = [];

  const specs: Array<{
    key: StoreBoostKey;
    label: string;
    field: keyof StoreTimedBoostTimers;
    minutes: number;
  }> = [
    { key: 'xp', label: 'XP Boost (+15%)', field: 'xpExpiresAtMs', minutes: grant?.xpMinutes ?? 0 },
    {
      key: 'drop',
      label: 'Item Drop Boost (+10%)',
      field: 'dropExpiresAtMs',
      minutes: grant?.dropMinutes ?? 0,
    },
    {
      key: 'soul',
      label: 'Soul Drop Boost (+15%)',
      field: 'soulExpiresAtMs',
      minutes: grant?.soulMinutes ?? 0,
    },
  ];

  for (const spec of specs) {
    if (spec.minutes <= 0) continue;
    const currentRemainingMs = Math.max(0, timers[spec.field] - nowMs);
    const currentMinutes = Math.ceil(currentRemainingMs / 60_000);
    const baseMs = Math.max(nowMs, timers[spec.field]);
    const unclampedMs = baseMs + spec.minutes * 60_000;
    const clampedMs = Math.min(maxExpiry, unclampedMs);
    const appliedMs = Math.max(0, clampedMs - baseMs);
    const appliedMinutes = Math.floor(appliedMs / 60_000);
    const clippedMinutes = Math.max(0, spec.minutes - appliedMinutes);
    const resultingMinutes = Math.min(
      BOOST_DURATION_CAP_MINUTES,
      Math.ceil(Math.max(0, clampedMs - nowMs) / 60_000)
    );

    nextTimers[spec.field] = clampedMs;
    items.push({
      key: spec.key,
      label: spec.label,
      currentMinutes,
      requestedMinutes: spec.minutes,
      appliedMinutes,
      clippedMinutes,
      resultingMinutes,
      atCapBefore: currentMinutes >= BOOST_DURATION_CAP_MINUTES,
      nearCapBefore: currentMinutes >= BOOST_NEAR_CAP_THRESHOLD_MINUTES,
    });
  }

  const anyAtCap = items.some((i) => i.atCapBefore);
  const allAtCap = items.length > 0 && items.every((i) => i.atCapBefore);
  const anyNearCap = items.some((i) => i.nearCapBefore || i.clippedMinutes > 0);
  const anyClipped = items.some((i) => i.clippedMinutes > 0);

  let warningText: string | null = null;
  if (allAtCap) {
    warningText = `All included boosts are already at the ${BOOST_DURATION_CAP_MINUTES}-minute maximum cap. Wait for timers to tick down before stacking more.`;
  } else if (anyAtCap || anyClipped) {
    const affected = items
      .filter((i) => i.atCapBefore || i.clippedMinutes > 0)
      .map((i) =>
        i.atCapBefore
          ? `${i.label} (at ${BOOST_DURATION_CAP_MINUTES}m cap)`
          : `${i.label} (+${i.appliedMinutes}m applied, ${i.clippedMinutes}m capped)`
      )
      .join(' · ');
    warningText = `240-minute duration cap active: ${affected}.`;
  } else if (anyNearCap) {
    warningText = `One or more boosts are already near the ${BOOST_DURATION_CAP_MINUTES}-minute stacking cap.`;
  }

  return {
    items,
    nextTimers,
    anyAtCap,
    allAtCap,
    anyNearCap,
    anyClipped,
    warningText,
  };
}

export interface ApplyStoreGrantResult {
  entitlements: PremiumStoreEntitlements;
  duplicateBlocked: boolean;
  boostsGranted: boolean;
  cappedWarning: string | null;
}

/**
 * Pure, idempotent entitlement reducer for completed Google Play purchases.
 * Enforces:
 * - Duplicate purchaseToken rejection
 * - 240-minute per-boost duration cap
 * - One-time bundle boost tracking (`grantedBundleBoosts`) for non-consumable bundles like `pack_founder_complete`
 */
export function applyStoreProductGrant(
  currentRaw: PremiumStoreEntitlements | null | undefined,
  product: PremiumStoreProduct,
  receipt: {
    orderId?: string;
    purchaseToken?: string;
    priceDisplay: string;
    mode: 'google_play' | 'digital_goods' | 'sandbox';
    purchasedAt: number;
  },
  nowMs: number = Date.now()
): ApplyStoreGrantResult {
  const current = sanitizePremiumStoreEntitlements(currentRaw, nowMs);
  const token = receipt.purchaseToken?.trim();

  if (token && (current.processedPurchaseTokens ?? []).includes(token)) {
    return {
      entitlements: current,
      duplicateBlocked: true,
      boostsGranted: false,
      cappedWarning: null,
    };
  }

  if (product.purchaseType === 'one_time' && isProductOwned(product, current)) {
    return {
      entitlements: current,
      duplicateBlocked: true,
      boostsGranted: false,
      cappedWarning: null,
    };
  }

  const rewards = product.rewards;
  const nextOwnedSkus =
    product.purchaseType === 'one_time'
      ? Array.from(new Set([...current.ownedNonConsumableSkus, product.sku]))
      : current.ownedNonConsumableSkus;

  const nextSkins = Array.from(
    new Set([...current.unlockedStoreSkinIds, ...(rewards.skinIds ?? [])])
  );
  const nextBonusInv = Math.min(
    120,
    current.bonusInventorySlots + (rewards.bonusInventorySlots ?? 0)
  );
  const nextBonusDecks = Math.min(4, current.bonusDeckSlots + (rewards.bonusDeckSlots ?? 0));

  let nextActiveBoosts = sanitizeStoreBoostTimers(current.activeBoosts, nowMs);
  const nextGrantedBundles = new Set(current.grantedBundleBoosts ?? []);
  let boostsGranted = false;
  let cappedWarning: string | null = null;

  if (rewards.boosts) {
    const isOneTimeBundleBoost = product.purchaseType === 'one_time';
    const alreadyGrantedBundleBoost = isOneTimeBundleBoost && nextGrantedBundles.has(product.sku);
    if (!alreadyGrantedBundleBoost) {
      const preview = previewBoostGrantWithCap(current, rewards.boosts, nowMs);
      nextActiveBoosts = preview.nextTimers;
      boostsGranted = true;
      cappedWarning = preview.warningText;
      if (isOneTimeBundleBoost) {
        nextGrantedBundles.add(product.sku);
      }
    }
  }

  const nextTokens = token
    ? Array.from(new Set([...(current.processedPurchaseTokens ?? []), token])).slice(-120)
    : current.processedPurchaseTokens ?? [];

  const nextHistory = [
    ...current.purchaseHistory,
    {
      sku: product.sku,
      orderId: receipt.orderId ?? `GPA.${receipt.purchasedAt}`,
      purchaseToken: token,
      purchasedAt: receipt.purchasedAt,
      priceDisplay: receipt.priceDisplay,
      mode: receipt.mode,
    },
  ].slice(-50);

  return {
    entitlements: {
      ownedNonConsumableSkus: nextOwnedSkus,
      unlockedStoreSkinIds: nextSkins,
      bonusInventorySlots: nextBonusInv,
      bonusDeckSlots: nextBonusDecks,
      supporterPerksActive: current.supporterPerksActive || Boolean(rewards.supporterPerks),
      founderCrestActive: Boolean(current.founderCrestActive || rewards.founderCrest),
      activeBoosts: nextActiveBoosts,
      grantedBundleBoosts: Array.from(nextGrantedBundles),
      processedPurchaseTokens: nextTokens,
      purchaseHistory: nextHistory,
      lastRestoreAt: current.lastRestoreAt,
    },
    duplicateBlocked: false,
    boostsGranted,
    cappedWarning,
  };
}

/**
 * Restores permanent non-consumable skins, Founder packs, and QoL expansions ONLY.
 * Strictly NEVER re-grants consumable boost packs or one-time bundle boosts on Restore Purchases.
 */
export function applyRestoredStoreEntitlements(
  currentRaw: PremiumStoreEntitlements | null | undefined,
  restoredSkus: string[],
  nowMs: number = Date.now()
): PremiumStoreEntitlements {
  const current = sanitizePremiumStoreEntitlements(currentRaw, nowMs);
  const ownedSet = new Set<string>(current.ownedNonConsumableSkus);
  const skinsSet = new Set<HeroSpriteSkinId>(current.unlockedStoreSkinIds);
  const grantedBundlesSet = new Set<string>(current.grantedBundleBoosts ?? []);

  let bonusInvFromOwned = 0;
  let bonusDecksFromOwned = 0;
  let supporter = current.supporterPerksActive;
  let founderCrest = Boolean(current.founderCrestActive);

  for (const rawSku of restoredSkus) {
    const prod = getPremiumStoreProductBySku(rawSku);
    if (prod) {
      if (prod.purchaseType !== 'one_time') continue; // Never restore consumables
      ownedSet.add(prod.sku);
      // Mark one-time bundle boosts as granted during restore so they are never re-granted later
      if (prod.rewards.boosts) {
        grantedBundlesSet.add(prod.sku);
      }
    } else if (rawSku in LEGACY_RESTORE_ONLY_REWARDS) {
      ownedSet.add(rawSku);
    }
  }

  for (const sku of ownedSet) {
    const prod = getPremiumStoreProductBySku(sku);
    const reward = prod?.purchaseType === 'one_time' ? prod.rewards : LEGACY_RESTORE_ONLY_REWARDS[sku];
    if (!reward) continue;
    for (const skin of reward.skinIds ?? []) skinsSet.add(skin);
    bonusInvFromOwned += reward.bonusInventorySlots ?? 0;
    bonusDecksFromOwned += reward.bonusDeckSlots ?? 0;
    if (reward.supporterPerks) supporter = true;
    if (reward.founderCrest) founderCrest = true;
  }

  return {
    ...current,
    ownedNonConsumableSkus: Array.from(ownedSet),
    unlockedStoreSkinIds: Array.from(skinsSet),
    bonusInventorySlots: Math.min(120, Math.max(current.bonusInventorySlots, bonusInvFromOwned)),
    bonusDeckSlots: Math.min(4, Math.max(current.bonusDeckSlots, bonusDecksFromOwned)),
    supporterPerksActive: supporter || founderCrest,
    founderCrestActive: founderCrest,
    activeBoosts: sanitizeStoreBoostTimers(current.activeBoosts, nowMs),
    grantedBundleBoosts: Array.from(grantedBundlesSet),
    lastRestoreAt: nowMs,
  };
}

/**
 * Monotonic cross-device merge for local + Firestore (`users/{uid}`) store entitlements.
 */
export function mergePremiumStoreEntitlements(
  localRaw: PremiumStoreEntitlements | null | undefined,
  remoteRaw: PremiumStoreEntitlements | null | undefined,
  nowMs: number = Date.now()
): PremiumStoreEntitlements {
  const a = sanitizePremiumStoreEntitlements(localRaw, nowMs);
  const b = sanitizePremiumStoreEntitlements(remoteRaw, nowMs);
  const maxExpiry = nowMs + BOOST_DURATION_CAP_MS;

  const mergedBoosts: StoreTimedBoostTimers = {
    xpExpiresAtMs: Math.min(
      maxExpiry,
      Math.max(a.activeBoosts?.xpExpiresAtMs ?? 0, b.activeBoosts?.xpExpiresAtMs ?? 0)
    ),
    dropExpiresAtMs: Math.min(
      maxExpiry,
      Math.max(a.activeBoosts?.dropExpiresAtMs ?? 0, b.activeBoosts?.dropExpiresAtMs ?? 0)
    ),
    soulExpiresAtMs: Math.min(
      maxExpiry,
      Math.max(a.activeBoosts?.soulExpiresAtMs ?? 0, b.activeBoosts?.soulExpiresAtMs ?? 0)
    ),
  };

  const historyByOrder = new Map<string, (typeof a.purchaseHistory)[number]>();
  for (const rec of [...a.purchaseHistory, ...b.purchaseHistory]) {
    historyByOrder.set(`${rec.sku}:${rec.orderId}`, rec);
  }

  return {
    ownedNonConsumableSkus: Array.from(
      new Set([...a.ownedNonConsumableSkus, ...b.ownedNonConsumableSkus])
    ),
    unlockedStoreSkinIds: Array.from(
      new Set([...a.unlockedStoreSkinIds, ...b.unlockedStoreSkinIds])
    ),
    bonusInventorySlots: Math.min(120, Math.max(a.bonusInventorySlots, b.bonusInventorySlots)),
    bonusDeckSlots: Math.min(4, Math.max(a.bonusDeckSlots, b.bonusDeckSlots)),
    supporterPerksActive: a.supporterPerksActive || b.supporterPerksActive,
    founderCrestActive: Boolean(a.founderCrestActive || b.founderCrestActive),
    activeBoosts: sanitizeStoreBoostTimers(mergedBoosts, nowMs),
    grantedBundleBoosts: Array.from(
      new Set([...(a.grantedBundleBoosts ?? []), ...(b.grantedBundleBoosts ?? [])])
    ),
    processedPurchaseTokens: Array.from(
      new Set([...(a.processedPurchaseTokens ?? []), ...(b.processedPurchaseTokens ?? [])])
    ).slice(-120),
    purchaseHistory: Array.from(historyByOrder.values())
      .sort((x, y) => x.purchasedAt - y.purchasedAt)
      .slice(-50),
    lastRestoreAt: Math.max(a.lastRestoreAt ?? 0, b.lastRestoreAt ?? 0) || undefined,
  };
}

export function formatBoostRemainingLabel(remainingMs: number): string {
  if (remainingMs <= 0) return 'Inactive';
  const totalSec = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
