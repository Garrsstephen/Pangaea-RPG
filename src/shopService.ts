/**
 * Centralized Shop, Merchant, Cosmetic Sprite Packs, XP Boosts & Paid Unlock Service.
 *
 * All in-game merchant purchases, cosmetic sprite packs
 * (`sprite_pack_immortals_cosmetics`, `sprite_pack_crimson_astral`),
 * XP boosts (`xp_boost_1h`, `xp_boost_5_runs`, `xp_boost_24h`),
 * and future native Android Google Play Billing calls route through this module.
 *
 * Native Android billing calls are strictly guarded behind
 * `isNativeCapacitorPlatform()` (Capacitor.isNativePlatform()) so web browsers
 * never invoke native bridge calls.
 */

import {
  APP_PACKAGE_ID,
  getNativeAndroidBillingPlugin,
  getRuntimePlatform,
  isNativeCapacitorPlatform,
  mirrorToNativeStorage,
  type RuntimePlatform,
} from './utils/platformBridge';

export type ShopCategory =
  | 'provision'
  | 'skill'
  | 'pet'
  | 'event_reward'
  | 'town_item'
  | 'peddler'
  | 'cosmetic_pack'
  | 'xp_boost'
  | 'iap';

export type ShopCurrency = 'gold' | 'souls' | 'event_marks' | 'real_money';

export type ShopSkuId = `${ShopCategory}:${string}`;

export type BillingPlatform = RuntimePlatform;

export type PaidProductId =
  | 'sprite_pack_immortals_cosmetics'
  | 'sprite_pack_crimson_astral'
  | 'xp_boost_1h'
  | 'xp_boost_5_runs'
  | 'xp_boost_24h';

export interface ShopCatalogSku {
  sku: ShopSkuId;
  productId: PaidProductId;
  category: 'cosmetic_pack' | 'xp_boost';
  itemId: PaidProductId;
  label: string;
  description: string;
  currency: ShopCurrency;
  price: number;
  storeProductIds: {
    android: string;
    web: string;
  };
  entitlementId?: string;
  oneTimeUnlock?: boolean;
  xpBoostGrant?: {
    durationMs?: number;
    runs?: number;
    multiplier: number;
  };
}

export interface ActiveXpBoostState {
  /** Epoch ms when timed XP boost (1h / 24h) expires (0 when inactive) */
  timedExpiresAtMs: number;
  /** Remaining combat/dungeon runs for run-based XP boosts (e.g. xp_boost_5_runs) */
  remainingBoostRuns: number;
  /** XP multiplier applied while a timed or run-based boost is active (default 2.0) */
  multiplier: number;
}

export interface PlayerEntitlementsState {
  unlockedEntitlementIds: string[];
  activeXpBoosts: ActiveXpBoostState;
}

export interface InGamePurchaseRequest {
  sku: ShopSkuId;
  label: string;
  currency: Exclude<ShopCurrency, 'real_money'>;
  cost: number;
  currentBalance: number;
  alreadyOwned?: boolean;
  requirementError?: string | null;
}

export interface ShopTransactionReceipt {
  transactionId: string;
  sku: ShopSkuId;
  category: ShopCategory;
  itemId: string;
  label: string;
  currency: ShopCurrency;
  cost: number;
  remainingBalance: number;
  verifiedByServer: boolean;
  timestampMs: number;
}

export interface InGamePurchaseResult {
  ok: boolean;
  sku: ShopSkuId;
  errorCode?: 'insufficient_funds' | 'already_owned' | 'requirement_not_met' | 'invalid_cost';
  errorMessage?: string;
  receipt?: ShopTransactionReceipt;
}

export interface ExternalBillingPurchaseResult {
  ok: boolean;
  sku: ShopSkuId;
  productId: PaidProductId;
  platform: BillingPlatform;
  providerTransactionId?: string;
  receiptToken?: string;
  verifiedByServer: boolean;
  entitlementId?: string;
  entitlements?: PlayerEntitlementsState;
  errorMessage?: string;
}

export interface RealMoneyBillingAdapter {
  platform: BillingPlatform;
  initiateCheckout: (sku: ShopCatalogSku) => Promise<{
    cancelled?: boolean;
    providerTransactionId: string;
    receiptToken: string;
  }>;
  verifyReceiptWithServer: (payload: {
    sku: ShopSkuId;
    productId: PaidProductId;
    packageId: string;
    platform: BillingPlatform;
    providerTransactionId: string;
    receiptToken: string;
  }) => Promise<{ verified: boolean; entitlementId?: string; errorMessage?: string }>;
}

export const ENTITLEMENTS_STORAGE_KEY = 'pangaea_player_entitlements_v1';

/**
 * Canonical SKU registry for fixed vendor items, cosmetic sprite packs, and XP boosts.
 */
export const SHOP_SKUS = {
  // Regional Spell Shop Provisions
  PROVISION_HEALTH_POTION: 'provision:health_potion' as ShopSkuId,
  PROVISION_CLEANSING_POTION: 'provision:cleansing_potion' as ShopSkuId,
  PROVISION_TORCH: 'provision:torch' as ShopSkuId,
  PROVISION_VIEW_POTION: 'provision:view_potion' as ShopSkuId,
  PROVISION_BOSS_RUNE: 'provision:boss_rune' as ShopSkuId,
  PROVISION_FIREPIKE: 'provision:firepike' as ShopSkuId,

  // Town Provisioner Items
  TOWN_POTION: 'town_item:potion' as ShopSkuId,
  TOWN_MANA_POTION: 'town_item:mana' as ShopSkuId,
  TOWN_CLEANSING_POTION: 'town_item:cleansing' as ShopSkuId,
  TOWN_VIEW_POTION: 'town_item:view_potion' as ShopSkuId,
  TOWN_TORCH: 'town_item:torch' as ShopSkuId,
  TOWN_BOSS_RUNE: 'town_item:boss_rune' as ShopSkuId,

  // Cosmetic Sprite Packs (Android Google Play Billing & Web Store)
  SPRITE_PACK_IMMORTALS_COSMETICS: 'cosmetic_pack:sprite_pack_immortals_cosmetics' as ShopSkuId,
  SPRITE_PACK_CRIMSON_ASTRAL: 'cosmetic_pack:sprite_pack_crimson_astral' as ShopSkuId,

  // XP Boost Consumables (Android Google Play Billing & Web Store)
  XP_BOOST_1H: 'xp_boost:xp_boost_1h' as ShopSkuId,
  XP_BOOST_5_RUNS: 'xp_boost:xp_boost_5_runs' as ShopSkuId,
  XP_BOOST_24H: 'xp_boost:xp_boost_24h' as ShopSkuId,
} as const;

export const PAID_SHOP_CATALOG: Record<PaidProductId, ShopCatalogSku> = {
  sprite_pack_immortals_cosmetics: {
    sku: SHOP_SKUS.SPRITE_PACK_IMMORTALS_COSMETICS,
    productId: 'sprite_pack_immortals_cosmetics',
    category: 'cosmetic_pack',
    itemId: 'sprite_pack_immortals_cosmetics',
    label: 'Immortals Cosmetics Sprite Pack',
    description: 'Unlocks the Immortal Pantheon cosmetic hero sprite collection across all saves.',
    currency: 'real_money',
    price: 4.99,
    storeProductIds: {
      android: 'sprite_pack_immortals_cosmetics',
      web: 'sprite_pack_immortals_cosmetics',
    },
    entitlementId: 'sprite_pack_immortals_cosmetics',
    oneTimeUnlock: true,
  },
  sprite_pack_crimson_astral: {
    sku: SHOP_SKUS.SPRITE_PACK_CRIMSON_ASTRAL,
    productId: 'sprite_pack_crimson_astral',
    category: 'cosmetic_pack',
    itemId: 'sprite_pack_crimson_astral',
    label: 'Crimson Astral Sprite Pack',
    description: 'Unlocks the Crimson Astral cosmetic hero sprites and aura variants.',
    currency: 'real_money',
    price: 4.99,
    storeProductIds: {
      android: 'sprite_pack_crimson_astral',
      web: 'sprite_pack_crimson_astral',
    },
    entitlementId: 'sprite_pack_crimson_astral',
    oneTimeUnlock: true,
  },
  xp_boost_1h: {
    sku: SHOP_SKUS.XP_BOOST_1H,
    productId: 'xp_boost_1h',
    category: 'xp_boost',
    itemId: 'xp_boost_1h',
    label: '1-Hour 2x XP Boost',
    description: 'Grants 2x XP from battles and quests for 1 full hour.',
    currency: 'real_money',
    price: 0.99,
    storeProductIds: {
      android: 'xp_boost_1h',
      web: 'xp_boost_1h',
    },
    xpBoostGrant: {
      durationMs: 60 * 60 * 1000,
      multiplier: 2.0,
    },
  },
  xp_boost_5_runs: {
    sku: SHOP_SKUS.XP_BOOST_5_RUNS,
    productId: 'xp_boost_5_runs',
    category: 'xp_boost',
    itemId: 'xp_boost_5_runs',
    label: '5-Run 2x XP Boost',
    description: 'Grants 2x XP for your next 5 completed battles or dungeon runs.',
    currency: 'real_money',
    price: 1.49,
    storeProductIds: {
      android: 'xp_boost_5_runs',
      web: 'xp_boost_5_runs',
    },
    xpBoostGrant: {
      runs: 5,
      multiplier: 2.0,
    },
  },
  xp_boost_24h: {
    sku: SHOP_SKUS.XP_BOOST_24H,
    productId: 'xp_boost_24h',
    category: 'xp_boost',
    itemId: 'xp_boost_24h',
    label: '24-Hour 2x XP Boost',
    description: 'Grants 2x XP from battles and quests for 24 hours.',
    currency: 'real_money',
    price: 2.99,
    storeProductIds: {
      android: 'xp_boost_24h',
      web: 'xp_boost_24h',
    },
    xpBoostGrant: {
      durationMs: 24 * 60 * 60 * 1000,
      multiplier: 2.0,
    },
  },
};

export function createDefaultEntitlements(): PlayerEntitlementsState {
  return {
    unlockedEntitlementIds: [],
    activeXpBoosts: {
      timedExpiresAtMs: 0,
      remainingBoostRuns: 0,
      multiplier: 2.0,
    },
  };
}

export function sanitizeEntitlementsState(raw: unknown): PlayerEntitlementsState {
  const fallback = createDefaultEntitlements();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const obj = raw as Record<string, unknown>;
  const unlockedEntitlementIds = Array.isArray(obj.unlockedEntitlementIds)
    ? Array.from(
        new Set(
          obj.unlockedEntitlementIds
            .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
            .map((v) => v.trim().slice(0, 80))
        )
      )
    : [];

  const rawBoosts =
    obj.activeXpBoosts && typeof obj.activeXpBoosts === 'object' && !Array.isArray(obj.activeXpBoosts)
      ? (obj.activeXpBoosts as Record<string, unknown>)
      : {};
  const timedExpiresAtMs =
    typeof rawBoosts.timedExpiresAtMs === 'number' && Number.isFinite(rawBoosts.timedExpiresAtMs)
      ? Math.max(0, Math.floor(rawBoosts.timedExpiresAtMs))
      : 0;
  const remainingBoostRuns =
    typeof rawBoosts.remainingBoostRuns === 'number' &&
    Number.isFinite(rawBoosts.remainingBoostRuns)
      ? Math.max(0, Math.floor(rawBoosts.remainingBoostRuns))
      : 0;
  const multiplier =
    typeof rawBoosts.multiplier === 'number' && Number.isFinite(rawBoosts.multiplier)
      ? Math.min(5, Math.max(1, rawBoosts.multiplier))
      : 2.0;

  return {
    unlockedEntitlementIds,
    activeXpBoosts: {
      timedExpiresAtMs,
      remainingBoostRuns,
      multiplier,
    },
  };
}

export function getStoredEntitlements(): PlayerEntitlementsState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultEntitlements();
  }
  try {
    const raw = localStorage.getItem(ENTITLEMENTS_STORAGE_KEY);
    if (!raw) return createDefaultEntitlements();
    return sanitizeEntitlementsState(JSON.parse(raw));
  } catch {
    return createDefaultEntitlements();
  }
}

export function saveStoredEntitlements(state: PlayerEntitlementsState): PlayerEntitlementsState {
  const clean = sanitizeEntitlementsState(state);
  try {
    const serialized = JSON.stringify(clean);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(ENTITLEMENTS_STORAGE_KEY, serialized);
    }
    mirrorToNativeStorage(ENTITLEMENTS_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  return clean;
}

/**
 * Merges local and cloud entitlements safely across devices:
 * - Unlocks are unioned so purchased cosmetic packs are never lost.
 * - Active XP boost expiry and remaining runs take the higher value.
 */
export function mergeEntitlements(
  local: PlayerEntitlementsState,
  remote: PlayerEntitlementsState
): PlayerEntitlementsState {
  const a = sanitizeEntitlementsState(local);
  const b = sanitizeEntitlementsState(remote);
  const merged: PlayerEntitlementsState = {
    unlockedEntitlementIds: Array.from(
      new Set([...a.unlockedEntitlementIds, ...b.unlockedEntitlementIds])
    ),
    activeXpBoosts: {
      timedExpiresAtMs: Math.max(
        a.activeXpBoosts.timedExpiresAtMs,
        b.activeXpBoosts.timedExpiresAtMs
      ),
      remainingBoostRuns: Math.max(
        a.activeXpBoosts.remainingBoostRuns,
        b.activeXpBoosts.remainingBoostRuns
      ),
      multiplier: Math.max(a.activeXpBoosts.multiplier, b.activeXpBoosts.multiplier),
    },
  };
  return saveStoredEntitlements(merged);
}

export function hasEntitlement(entitlementId: string): boolean {
  return getStoredEntitlements().unlockedEntitlementIds.includes(entitlementId);
}

export function getActiveXpBoostMultiplier(nowMs: number = Date.now()): number {
  const ent = getStoredEntitlements();
  const hasTimed = ent.activeXpBoosts.timedExpiresAtMs > nowMs;
  const hasRuns = ent.activeXpBoosts.remainingBoostRuns > 0;
  return hasTimed || hasRuns ? ent.activeXpBoosts.multiplier : 1.0;
}

export function consumeXpBoostRun(nowMs: number = Date.now()): PlayerEntitlementsState {
  const ent = getStoredEntitlements();
  if (ent.activeXpBoosts.timedExpiresAtMs > nowMs) {
    // Timed boost takes precedence so run-based boosts are preserved
    return ent;
  }
  if (ent.activeXpBoosts.remainingBoostRuns <= 0) {
    return ent;
  }
  return saveStoredEntitlements({
    ...ent,
    activeXpBoosts: {
      ...ent.activeXpBoosts,
      remainingBoostRuns: Math.max(0, ent.activeXpBoosts.remainingBoostRuns - 1),
    },
  });
}

/**
 * Grants a verified cosmetic pack or XP boost SKU into local + native storage
 * so the next cloud checkpoint persists it to users/{uid}.
 */
export function applyVerifiedSkuEntitlement(
  productId: PaidProductId,
  nowMs: number = Date.now()
): PlayerEntitlementsState {
  const entry = PAID_SHOP_CATALOG[productId];
  const current = getStoredEntitlements();
  const nextIds = new Set(current.unlockedEntitlementIds);
  const nextBoosts: ActiveXpBoostState = { ...current.activeXpBoosts };

  if (entry.entitlementId) {
    nextIds.add(entry.entitlementId);
  }
  if (entry.xpBoostGrant) {
    nextBoosts.multiplier = Math.max(nextBoosts.multiplier, entry.xpBoostGrant.multiplier);
    if (entry.xpBoostGrant.durationMs) {
      const baseMs = Math.max(nowMs, nextBoosts.timedExpiresAtMs);
      nextBoosts.timedExpiresAtMs = baseMs + entry.xpBoostGrant.durationMs;
    }
    if (entry.xpBoostGrant.runs) {
      nextBoosts.remainingBoostRuns += entry.xpBoostGrant.runs;
    }
  }

  return saveStoredEntitlements({
    unlockedEntitlementIds: Array.from(nextIds),
    activeXpBoosts: nextBoosts,
  });
}

export function buildShopSku(category: ShopCategory, itemId: string): ShopSkuId {
  const cleanId = itemId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return `${category}:${cleanId}` as ShopSkuId;
}

export function parseShopSku(sku: ShopSkuId): { category: ShopCategory; itemId: string } {
  const sepIndex = sku.indexOf(':');
  if (sepIndex <= 0) {
    return { category: 'provision', itemId: sku };
  }
  return {
    category: sku.slice(0, sepIndex) as ShopCategory,
    itemId: sku.slice(sepIndex + 1),
  };
}

type ShopTransactionListener = (receipt: ShopTransactionReceipt) => void;

const transactionListeners = new Set<ShopTransactionListener>();
const recentTransactions: ShopTransactionReceipt[] = [];
const MAX_RECENT_TRANSACTIONS = 50;

let activeBillingAdapter: RealMoneyBillingAdapter | null = null;

/**
 * Subscribe to completed shop transactions (used by App.tsx to trigger cloud save checkpoints).
 */
export function onShopTransaction(listener: ShopTransactionListener): () => void {
  transactionListeners.add(listener);
  return () => {
    transactionListeners.delete(listener);
  };
}

export function getRecentShopTransactions(): readonly ShopTransactionReceipt[] {
  return recentTransactions;
}

function recordShopTransaction(receipt: ShopTransactionReceipt): void {
  recentTransactions.push(receipt);
  if (recentTransactions.length > MAX_RECENT_TRANSACTIONS) {
    recentTransactions.shift();
  }
  for (const listener of transactionListeners) {
    try {
      listener(receipt);
    } catch {
      // Never let a subscriber break a completed transaction
    }
  }
}

/**
 * Validates and executes an in-game currency transaction (gold, souls, event marks)
 * through a single canonical SKU pipeline and notifies checkpoint listeners.
 */
export function executeInGamePurchase(request: InGamePurchaseRequest): InGamePurchaseResult {
  const { sku, label, currency, cost, currentBalance, alreadyOwned, requirementError } = request;

  if (!Number.isFinite(cost) || cost < 0) {
    return {
      ok: false,
      sku,
      errorCode: 'invalid_cost',
      errorMessage: 'Invalid item price.',
    };
  }
  if (alreadyOwned) {
    return {
      ok: false,
      sku,
      errorCode: 'already_owned',
      errorMessage: `${label} is already owned.`,
    };
  }
  if (requirementError) {
    return {
      ok: false,
      sku,
      errorCode: 'requirement_not_met',
      errorMessage: requirementError,
    };
  }
  if (currentBalance < cost) {
    return {
      ok: false,
      sku,
      errorCode: 'insufficient_funds',
      errorMessage: `Insufficient ${currency}: need ${cost} (have ${currentBalance}).`,
    };
  }

  const parsed = parseShopSku(sku);
  const receipt: ShopTransactionReceipt = {
    transactionId: `tx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    sku,
    category: parsed.category,
    itemId: parsed.itemId,
    label,
    currency,
    cost,
    remainingBalance: Math.max(0, currentBalance - cost),
    verifiedByServer: false,
    timestampMs: Date.now(),
  };

  recordShopTransaction(receipt);

  return {
    ok: true,
    sku,
    receipt,
  };
}

/**
 * Registers a real-money checkout & server-side receipt verification adapter.
 */
export function registerRealMoneyBillingAdapter(adapter: RealMoneyBillingAdapter | null): void {
  activeBillingAdapter = adapter;
}

/**
 * Strictly guarded native Android Google Play Billing helper.
 * Never executes native bridge calls in a web browser.
 */
export async function invokeNativeAndroidPlayBilling(
  productId: PaidProductId
): Promise<{
  ok: boolean;
  cancelled?: boolean;
  providerTransactionId?: string;
  receiptToken?: string;
  errorMessage?: string;
}> {
  if (!isNativeCapacitorPlatform() || getRuntimePlatform() !== 'android') {
    return {
      ok: false,
      errorMessage: 'Google Play Billing is only available inside the native Android app.',
    };
  }

  const billingPlugin = getNativeAndroidBillingPlugin();
  if (!billingPlugin || typeof billingPlugin.purchaseProduct !== 'function') {
    return {
      ok: false,
      errorMessage: 'Native Android billing plugin is not registered in this build.',
    };
  }

  const catalogEntry = PAID_SHOP_CATALOG[productId];
  const result = await billingPlugin.purchaseProduct({
    productId: catalogEntry.storeProductIds.android,
    packageId: APP_PACKAGE_ID,
  });

  if (result?.cancelled) {
    return { ok: false, cancelled: true, errorMessage: 'Purchase cancelled.' };
  }
  if (!result?.transactionId) {
    return { ok: false, errorMessage: 'Missing transaction identifier from Google Play Billing.' };
  }

  return {
    ok: true,
    providerTransactionId: result.transactionId,
    receiptToken: result.purchaseToken ?? '',
  };
}

/**
 * Executes a paid cosmetic pack or XP boost purchase with server receipt verification.
 * Safely guards native Android billing behind Capacitor.isNativePlatform().
 */
export async function purchasePaidProduct(
  productId: PaidProductId
): Promise<ExternalBillingPurchaseResult> {
  const catalogEntry = PAID_SHOP_CATALOG[productId];
  const platform: BillingPlatform = getRuntimePlatform();

  if (!catalogEntry) {
    return {
      ok: false,
      sku: buildShopSku('iap', productId),
      productId,
      platform,
      verifiedByServer: false,
      errorMessage: `Unknown store product: ${productId}`,
    };
  }

  if (catalogEntry.oneTimeUnlock && catalogEntry.entitlementId && hasEntitlement(catalogEntry.entitlementId)) {
    return {
      ok: false,
      sku: catalogEntry.sku,
      productId,
      platform,
      verifiedByServer: false,
      errorMessage: `${catalogEntry.label} is already unlocked.`,
    };
  }

  if (!activeBillingAdapter) {
    return {
      ok: false,
      sku: catalogEntry.sku,
      productId,
      platform,
      verifiedByServer: false,
      errorMessage: isNativeCapacitorPlatform()
        ? 'Google Play Billing receipt verification adapter is not configured yet.'
        : 'Real-money store checkout is not enabled on this web build yet.',
    };
  }

  // Prevent accidentally executing an Android-only adapter inside a web browser
  if (activeBillingAdapter.platform === 'android' && !isNativeCapacitorPlatform()) {
    return {
      ok: false,
      sku: catalogEntry.sku,
      productId,
      platform: 'web',
      verifiedByServer: false,
      errorMessage: 'Native Android billing adapter cannot run in a web browser.',
    };
  }

  try {
    const checkout = await activeBillingAdapter.initiateCheckout(catalogEntry);
    if (checkout.cancelled) {
      return {
        ok: false,
        sku: catalogEntry.sku,
        productId,
        platform,
        verifiedByServer: false,
        errorMessage: 'Purchase cancelled.',
      };
    }

    const verification = await activeBillingAdapter.verifyReceiptWithServer({
      sku: catalogEntry.sku,
      productId,
      packageId: APP_PACKAGE_ID,
      platform,
      providerTransactionId: checkout.providerTransactionId,
      receiptToken: checkout.receiptToken,
    });

    if (!verification.verified) {
      return {
        ok: false,
        sku: catalogEntry.sku,
        productId,
        platform,
        providerTransactionId: checkout.providerTransactionId,
        verifiedByServer: false,
        errorMessage: verification.errorMessage ?? 'Server receipt verification failed.',
      };
    }

    const updatedEntitlements = applyVerifiedSkuEntitlement(productId);
    const receipt: ShopTransactionReceipt = {
      transactionId: checkout.providerTransactionId,
      sku: catalogEntry.sku,
      category: catalogEntry.category,
      itemId: catalogEntry.itemId,
      label: catalogEntry.label,
      currency: 'real_money',
      cost: catalogEntry.price,
      remainingBalance: 0,
      verifiedByServer: true,
      timestampMs: Date.now(),
    };
    recordShopTransaction(receipt);

    return {
      ok: true,
      sku: catalogEntry.sku,
      productId,
      platform,
      providerTransactionId: checkout.providerTransactionId,
      receiptToken: checkout.receiptToken,
      verifiedByServer: true,
      entitlementId: verification.entitlementId ?? catalogEntry.entitlementId,
      entitlements: updatedEntitlements,
    };
  } catch (err) {
    return {
      ok: false,
      sku: catalogEntry.sku,
      productId,
      platform,
      verifiedByServer: false,
      errorMessage: err instanceof Error ? err.message : 'Checkout failed unexpectedly.',
    };
  }
}
