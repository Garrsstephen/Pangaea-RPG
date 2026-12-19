// Canonical Google Play Billing Controller for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Supports:
//  1) Android Capacitor native Play Billing plugin (@capgo/native-purchases / BillingClient 8.x)
//     - Automatic package-prefix & legacy SKU alias resolution
//     - Chunked product detail queries (<= 18 SKUs per Play Billing batch) with sequential fallback
//     - OfferToken forwarding, ITEM_ALREADY_OWNED recovery, explicit consumePurchase / acknowledgePurchase
//     - Non-interactive startup & Store-mount purchase synchronization + live transactionUpdated listener
//  2) Safe Sandbox Test Mode outside native Android (Desktop Store remains disabled via isStoreDisabledForDesktop)
//
// Combined Pack SKUs:
//  - pack_boost_bundle_60m  (Consumable / consumePurchase: +15% XP, +10% Drop, +15% Soul for 60m)
//  - pack_boost_bundle_180m (Consumable / consumePurchase: +15% XP, +10% Drop, +15% Soul for 180m)
//  - pack_founder_complete  (Non-Consumable / acknowledgePurchase: all 3 Founder Skins + Founder Crest (0 stats) + one-time 120m boost grant)

import { Capacitor } from '@capacitor/core';
import {
  NativePurchases,
  PURCHASE_TYPE,
  type Product,
  type Transaction,
} from '@capgo/native-purchases';
import {
  BOOST_DURATION_CAP_MINUTES,
  getPremiumStoreProductBySku,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  type PremiumStoreProduct,
} from '../data/premiumStoreData';
import {
  getUiLayoutSettings,
  resolveActiveDeviceProfile,
} from '../utils/uiLayoutSettings';

export {
  BOOST_DURATION_CAP_MINUTES,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  getPremiumStoreProductBySku,
  type PremiumStoreProduct,
} from '../data/premiumStoreData';

export type PlayBillingMode = 'google_play' | 'digital_goods' | 'sandbox';

export interface PlayBillingEnvironment {
  mode: PlayBillingMode;
  packageName: string;
  label: string;
  isLiveStore: boolean;
}

export interface LocalizedProductQuote {
  sku: string;
  formattedPrice: string;
  currencyCode: string;
  source: PlayBillingMode;
  /** True when the SKU was confirmed live in Google Play Console */
  syncedWithPlay: boolean;
  /** Exact Google Play product identifier matched during queryProductDetails */
  playProductId?: string;
  /** BillingClient 8.x offerToken associated with the latest product query */
  offerToken?: string;
}

export interface PlaySyncDiagnostics {
  billingSupported: boolean;
  isOffline: boolean;
  syncedCount: number;
  totalCount: number;
  lastSyncedAt: number | null;
  lastError: string | null;
}

export interface PurchaseProductResult {
  success: boolean;
  cancelled?: boolean;
  pending?: boolean;
  error?: string;
  sku: string;
  orderId?: string;
  purchaseToken?: string;
  settlementAction?: 'consumePurchase' | 'acknowledgePurchase';
  priceDisplay: string;
  mode: PlayBillingMode;
  purchasedAt: number;
}

export interface RestorePurchasesResult {
  success: boolean;
  restoredSkus: string[];
  mode: PlayBillingMode;
  message: string;
}

const SANDBOX_OWNED_KEY = 'pangaea_play_billing_sandbox_owned_v1';
const SANDBOX_TOKENS_KEY = 'pangaea_play_billing_sandbox_tokens_v1';
const PLAY_BATCH_SIZE = 18;

interface CachedPlayProductMeta {
  canonicalSku: string;
  playProductId: string;
  formattedPrice: string;
  currencyCode: string;
  offerToken?: string;
  fetchedAt: number;
}

const playProductCache = new Map<string, CachedPlayProductMeta>();
let nativeBillingConfigured = false;
let lastPlaySyncDiagnostics: PlaySyncDiagnostics = {
  billingSupported: false,
  isOffline: false,
  syncedCount: 0,
  totalCount: PREMIUM_STORE_CATALOG.length,
  lastSyncedAt: null,
  lastError: null,
};

export function isStoreNetworkOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function isAndroidNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

async function ensureNativeBillingConfigured(): Promise<void> {
  if (!isAndroidNative() || nativeBillingConfigured) return;
  try {
    await NativePurchases.configure({ autoFinishTransactions: false });
  } catch {
    // Older native builds without configure() still work normally
  }
  nativeBillingConfigured = true;
}

/**
 * Generates all plausible Google Play Console product IDs for a catalog item so
 * both bare SKUs (e.g. `pack_founder_complete`) and package-prefixed SKUs
 * (e.g. `com.garrsstudios.pangaea_rpg.pack_founder_complete`) sync seamlessly.
 */
export function getCandidatePlaySkusForProduct(product: PremiumStoreProduct): string[] {
  const candidates = new Set<string>();
  const prefix = `${PLAY_STORE_PACKAGE_NAME}.`;
  const addWithVariants = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    candidates.add(trimmed);
    if (trimmed.startsWith(prefix)) {
      candidates.add(trimmed.slice(prefix.length));
    } else {
      candidates.add(`${prefix}${trimmed}`);
    }
  };
  addWithVariants(product.sku);
  for (const alias of product.legacySkuAliases ?? []) {
    addWithVariants(alias);
  }
  return Array.from(candidates);
}

/**
 * Resolves any Google Play returned productIdentifier (bare, prefixed, or legacy alias)
 * back to our canonical catalog PremiumStoreProduct.
 */
export function resolveCatalogProductFromPlayId(
  playProductId: string | null | undefined
): PremiumStoreProduct | undefined {
  if (!playProductId) return undefined;
  const direct = getPremiumStoreProductBySku(playProductId);
  if (direct) return direct;
  const prefix = `${PLAY_STORE_PACKAGE_NAME}.`;
  const stripped = playProductId.startsWith(prefix)
    ? playProductId.slice(prefix.length)
    : `${prefix}${playProductId}`;
  const alt = getPremiumStoreProductBySku(stripped);
  if (alt) return alt;
  for (const prod of PREMIUM_STORE_CATALOG) {
    if (getCandidatePlaySkusForProduct(prod).includes(playProductId)) {
      return prod;
    }
  }
  return undefined;
}

export function getLastPlaySyncDiagnostics(): PlaySyncDiagnostics {
  return { ...lastPlaySyncDiagnostics };
}

function readSandboxOwnedSkus(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SANDBOX_OWNED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

function writeSandboxOwnedSku(sku: string): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = new Set(readSandboxOwnedSkus());
    existing.add(sku);
    window.localStorage.setItem(SANDBOX_OWNED_KEY, JSON.stringify(Array.from(existing)));
  } catch {
    // Ignore storage quota errors
  }
}

function recordSandboxSettledToken(token: string): void {
  if (typeof window === 'undefined' || !token) return;
  try {
    const raw = window.localStorage.getItem(SANDBOX_TOKENS_KEY);
    const prev = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = Array.from(
      new Set([...prev.filter((x): x is string => typeof x === 'string'), token])
    ).slice(-120);
    window.localStorage.setItem(SANDBOX_TOKENS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBillingEnvironment(): PlayBillingEnvironment {
  if (isAndroidNative()) {
    return {
      mode: 'google_play',
      packageName: PLAY_STORE_PACKAGE_NAME,
      label: 'Google Play Billing',
      isLiveStore: true,
    };
  }
  return {
    mode: 'sandbox',
    packageName: PLAY_STORE_PACKAGE_NAME,
    label: 'Sandbox Test Mode (Web Preview)',
    isLiveStore: false,
  };
}

/**
 * The Store is disabled for Desktop web users (viewport/profile === 'desktop' outside live Android/Play Billing).
 * Native Android Google Play builds always retain full Store access.
 */
export function isStoreDisabledForDesktop(isDesktopProfile?: boolean): boolean {
  const env = getBillingEnvironment();
  if (env.isLiveStore) return false;
  if (typeof isDesktopProfile === 'boolean') return isDesktopProfile;
  return resolveActiveDeviceProfile(getUiLayoutSettings()) === 'desktop';
}

export async function consumePurchase(
  sku: string,
  purchaseToken: string
): Promise<{ ok: boolean; mode: PlayBillingMode }> {
  if (isAndroidNative()) {
    try {
      await ensureNativeBillingConfigured();
      await NativePurchases.consumePurchase({ purchaseToken });
      return { ok: true, mode: 'google_play' };
    } catch {
      return { ok: false, mode: 'google_play' };
    }
  }
  recordSandboxSettledToken(purchaseToken);
  return { ok: true, mode: 'sandbox' };
}

export async function acknowledgePurchase(
  sku: string,
  purchaseToken: string
): Promise<{ ok: boolean; mode: PlayBillingMode }> {
  if (isAndroidNative()) {
    try {
      await ensureNativeBillingConfigured();
      await NativePurchases.acknowledgePurchase({ purchaseToken });
      return { ok: true, mode: 'google_play' };
    } catch {
      return { ok: false, mode: 'google_play' };
    }
  }
  writeSandboxOwnedSku(sku);
  recordSandboxSettledToken(purchaseToken);
  return { ok: true, mode: 'sandbox' };
}

function cacheReturnedPlayProducts(
  returnedProducts: Product[],
  quotes: Record<string, LocalizedProductQuote>
): void {
  const now = Date.now();
  for (const item of returnedProducts) {
    const playId = item?.identifier;
    if (!playId) continue;
    const catalogProduct = resolveCatalogProductFromPlayId(playId);
    if (!catalogProduct) continue;

    // Prefer canonical SKU exact match over alias if multiple variants exist in Play Console
    const existing = playProductCache.get(catalogProduct.sku);
    const isExactCanonical = playId === catalogProduct.sku;
    if (existing && existing.playProductId === catalogProduct.sku && !isExactCanonical) {
      continue;
    }

    const formattedPrice = item.priceString || catalogProduct.defaultPriceGbp;
    const currencyCode = item.currencyCode || 'GBP';
    const offerToken = item.offerToken || undefined;

    playProductCache.set(catalogProduct.sku, {
      canonicalSku: catalogProduct.sku,
      playProductId: playId,
      formattedPrice,
      currencyCode,
      offerToken,
      fetchedAt: now,
    });

    if (quotes[catalogProduct.sku]) {
      quotes[catalogProduct.sku] = {
        sku: catalogProduct.sku,
        formattedPrice,
        currencyCode,
        source: 'google_play',
        syncedWithPlay: true,
        playProductId: playId,
        offerToken,
      };
    }
  }
}

export async function queryProductDetails(
  skus: string[] = PREMIUM_STORE_CATALOG.map((p) => p.sku)
): Promise<Record<string, LocalizedProductQuote>> {
  const quotes: Record<string, LocalizedProductQuote> = {};
  const targetProducts: PremiumStoreProduct[] = [];

  for (const sku of skus) {
    const product = getPremiumStoreProductBySku(sku);
    if (product) {
      targetProducts.push(product);
    }
    const cached = product ? playProductCache.get(product.sku) : undefined;
    quotes[sku] = {
      sku,
      formattedPrice: cached?.formattedPrice ?? product?.defaultPriceGbp ?? '£0.00',
      currencyCode: cached?.currencyCode ?? 'GBP',
      source: isAndroidNative() ? 'google_play' : 'sandbox',
      syncedWithPlay: Boolean(cached),
      playProductId: cached?.playProductId,
      offerToken: cached?.offerToken,
    };
  }

  if (isStoreNetworkOffline()) {
    lastPlaySyncDiagnostics = {
      billingSupported: false,
      isOffline: true,
      syncedCount: targetProducts.filter((p) => quotes[p.sku]?.syncedWithPlay).length,
      totalCount: targetProducts.length,
      lastSyncedAt: Date.now(),
      lastError:
        'You are offline. Reconnect to the internet to sync live Google Play Store prices and complete purchases.',
    };
    return quotes;
  }

  if (!isAndroidNative()) {
    lastPlaySyncDiagnostics = {
      billingSupported: true,
      isOffline: false,
      syncedCount: targetProducts.length,
      totalCount: targetProducts.length,
      lastSyncedAt: Date.now(),
      lastError: null,
    };
    return quotes;
  }

  try {
    await ensureNativeBillingConfigured();
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) {
      lastPlaySyncDiagnostics = {
        billingSupported: false,
        isOffline: false,
        syncedCount: 0,
        totalCount: targetProducts.length,
        lastSyncedAt: Date.now(),
        lastError: 'Google Play Billing is not supported or signed in on this device.',
      };
      return quotes;
    }

    // Build deduplicated candidate list covering canonical SKUs, legacy aliases, and prefixed/bare variants
    const candidateIdSet = new Set<string>();
    for (const prod of targetProducts) {
      for (const candidateId of getCandidatePlaySkusForProduct(prod)) {
        candidateIdSet.add(candidateId);
      }
    }
    const candidateIds = Array.from(candidateIdSet);
    const errors: string[] = [];

    // Query Play Billing in safe batches of <= 18 SKUs (Play Billing caps queries at 20)
    for (let i = 0; i < candidateIds.length; i += PLAY_BATCH_SIZE) {
      const chunk = candidateIds.slice(i, i + PLAY_BATCH_SIZE);
      try {
        const { products } = await NativePurchases.getProducts({
          productIdentifiers: chunk,
          productType: PURCHASE_TYPE.INAPP,
        });
        cacheReturnedPlayProducts(products ?? [], quotes);
      } catch (chunkErr: unknown) {
        const chunkMsg =
          chunkErr instanceof Error
            ? chunkErr.message
            : String((chunkErr as { message?: string })?.message ?? 'Product batch query failed');
        errors.push(chunkMsg);
        // Sequential single-product fallback (never Promise.all — native client is non-reentrant)
        for (const singleId of chunk) {
          try {
            const { product } = await NativePurchases.getProduct({
              productIdentifier: singleId,
              productType: PURCHASE_TYPE.INAPP,
            });
            if (product) {
              cacheReturnedPlayProducts([product], quotes);
            }
          } catch {
            // Unconfigured alias variant in Play Console — continue checking remaining candidates
          }
        }
      }
    }

    const syncedCount = targetProducts.filter((p) => quotes[p.sku]?.syncedWithPlay).length;
    lastPlaySyncDiagnostics = {
      billingSupported: true,
      isOffline: false,
      syncedCount,
      totalCount: targetProducts.length,
      lastSyncedAt: Date.now(),
      lastError:
        syncedCount === 0
          ? errors[0] ??
            'No matching active in-app products were returned by Google Play Console for this package.'
          : null,
    };
  } catch (err: unknown) {
    lastPlaySyncDiagnostics = {
      billingSupported: false,
      isOffline: isStoreNetworkOffline(),
      syncedCount: 0,
      totalCount: targetProducts.length,
      lastSyncedAt: Date.now(),
      lastError:
        err instanceof Error
          ? err.message
          : String((err as { message?: string })?.message ?? 'Google Play product sync failed.'),
    };
  }

  return quotes;
}

function extractValidTransactionsForProduct(
  purchases: Transaction[],
  product: PremiumStoreProduct
): Transaction[] {
  const candidateSet = new Set(getCandidatePlaySkusForProduct(product));
  return purchases.filter((p) => {
    if (!p?.productIdentifier) return false;
    if (p.purchaseState && p.purchaseState !== '1') return false;
    return candidateSet.has(p.productIdentifier);
  });
}

export async function purchaseProduct(
  sku: string,
  localizedPriceOverride?: string
): Promise<PurchaseProductResult> {
  const product = getPremiumStoreProductBySku(sku);
  const priceDisplay = localizedPriceOverride ?? product?.defaultPriceGbp ?? '£0.00';
  const now = Date.now();

  if (!product) {
    return {
      success: false,
      sku,
      priceDisplay,
      mode: isAndroidNative() ? 'google_play' : 'sandbox',
      purchasedAt: now,
      error: `Unknown store SKU: ${sku}`,
    };
  }

  if (isStoreDisabledForDesktop()) {
    return {
      success: false,
      sku: product.sku,
      settlementAction: product.billingAction,
      priceDisplay,
      mode: 'sandbox',
      purchasedAt: now,
      error: 'The Store is disabled on Desktop. Please use the mobile app or Google Play.',
    };
  }

  const settlementAction = product.billingAction;

  if (isStoreNetworkOffline()) {
    return {
      success: false,
      sku: product.sku,
      settlementAction,
      priceDisplay,
      mode: isAndroidNative() ? 'google_play' : 'sandbox',
      purchasedAt: now,
      error:
        'You are offline. Google Play Store purchases require an active internet connection. Single-player gameplay remains available offline.',
    };
  }

  if (isAndroidNative()) {
    try {
      await ensureNativeBillingConfigured();
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) {
        return {
          success: false,
          sku: product.sku,
          settlementAction,
          priceDisplay,
          mode: 'google_play',
          purchasedAt: now,
          error: 'Google Play Billing is not available on this device.',
        };
      }

      // Ensure we have freshly queried Play Console details & offerToken for this SKU
      let cached = playProductCache.get(product.sku);
      if (!cached || now - cached.fetchedAt > 5 * 60 * 1000) {
        await queryProductDetails([product.sku]);
        cached = playProductCache.get(product.sku);
      }

      const resolvedPlayProductId = cached?.playProductId ?? product.sku;
      const resolvedPriceDisplay = cached?.formattedPrice ?? priceDisplay;

      // Disable auto-acknowledge/auto-consume so we settle explicitly via consumePurchase or acknowledgePurchase
      const tx = await NativePurchases.purchaseProduct({
        productIdentifier: resolvedPlayProductId,
        productType: PURCHASE_TYPE.INAPP,
        ...(cached?.offerToken ? { offerToken: cached.offerToken } : {}),
        isConsumable: false,
        autoAcknowledgePurchases: false,
      });

      if (tx.purchaseState === '0') {
        return {
          success: false,
          pending: true,
          sku: product.sku,
          orderId: tx.orderId || undefined,
          purchaseToken: tx.purchaseToken || undefined,
          settlementAction,
          priceDisplay: resolvedPriceDisplay,
          mode: 'google_play',
          purchasedAt: now,
          error:
            'Your Google Play payment is pending approval. Your items will sync automatically once Play confirms the payment.',
        };
      }

      const purchaseToken = tx.purchaseToken || tx.transactionId || '';
      if (!purchaseToken) {
        return {
          success: false,
          cancelled: true,
          sku: product.sku,
          settlementAction,
          priceDisplay: resolvedPriceDisplay,
          mode: 'google_play',
          purchasedAt: now,
        };
      }

      if (settlementAction === 'consumePurchase') {
        await consumePurchase(product.sku, purchaseToken);
      } else {
        await acknowledgePurchase(product.sku, purchaseToken);
      }

      return {
        success: true,
        sku: product.sku,
        orderId: tx.orderId || tx.transactionId || `GPA.${now}`,
        purchaseToken,
        settlementAction,
        priceDisplay: resolvedPriceDisplay,
        mode: 'google_play',
        purchasedAt: now,
      };
    } catch (err: unknown) {
      const errObj = err as { code?: string; message?: string; userCancelled?: boolean };
      const errCode = String(errObj?.code ?? '');
      const message =
        err instanceof Error
          ? err.message
          : String(errObj?.message ?? 'Google Play Billing error.');
      const cancelled =
        Boolean(errObj?.userCancelled) ||
        errCode === 'USER_CANCELED' ||
        /cancel/i.test(message);

      // Recover cleanly if Play reports ITEM_ALREADY_OWNED (e.g., interrupted acknowledgment/consumption)
      if (!cancelled && (errCode === 'ITEM_ALREADY_OWNED' || /already.?owned/i.test(message))) {
        try {
          const { purchases } = await NativePurchases.getPurchases({
            productType: PURCHASE_TYPE.INAPP,
          });
          const matching = extractValidTransactionsForProduct(purchases ?? [], product);
          const ownedTx = matching[0];
          const ownedToken = ownedTx?.purchaseToken || ownedTx?.transactionId || '';
          if (ownedTx && ownedToken) {
            if (settlementAction === 'consumePurchase') {
              await consumePurchase(product.sku, ownedToken);
            } else if (!ownedTx.isAcknowledged) {
              await acknowledgePurchase(product.sku, ownedToken);
            }
            return {
              success: true,
              sku: product.sku,
              orderId: ownedTx.orderId || ownedTx.transactionId || `GPA.SYNC.${now}`,
              purchaseToken: ownedToken,
              settlementAction,
              priceDisplay,
              mode: 'google_play',
              purchasedAt: now,
            };
          }
        } catch {
          // Fall through to returning the original error message
        }
      }

      const friendlyError =
        errCode === 'PRODUCT_NOT_FOUND' || errCode === 'ITEM_UNAVAILABLE'
          ? `Google Play product "${product.sku}" is not active in Play Console yet. Ensure the SKU is active and published to your testing track.`
          : message;

      return {
        success: false,
        cancelled,
        sku: product.sku,
        settlementAction,
        priceDisplay,
        mode: 'google_play',
        purchasedAt: now,
        error: cancelled ? undefined : friendlyError,
      };
    }
  }

  // Sandbox mode ONLY outside native Android (e.g., web browser preview)
  await new Promise((resolve) => window.setTimeout(resolve, 240));
  const purchaseToken = `sandbox_tok_${product.sku}_${now.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  if (settlementAction === 'consumePurchase') {
    await consumePurchase(product.sku, purchaseToken);
  } else {
    await acknowledgePurchase(product.sku, purchaseToken);
  }

  return {
    success: true,
    sku: product.sku,
    orderId: `SANDBOX.${PLAY_STORE_PACKAGE_NAME}.${now.toString(36).toUpperCase()}`,
    purchaseToken,
    settlementAction,
    priceDisplay,
    mode: 'sandbox',
    purchasedAt: now,
  };
}

/**
 * Non-interactive Google Play ownership sync suitable for running automatically
 * whenever the Store opens. Reconciles owned non-consumables & acknowledges any
 * unacknowledged purchases so Google Play never auto-refunds them after 3 days.
 */
export async function syncOwnedPlayPurchases(
  alreadyOwnedSkus: string[] = [],
  onRecoveredConsumable?: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void
): Promise<RestorePurchasesResult> {
  const discovered = new Set<string>(alreadyOwnedSkus);

  const filterNonConsumables = (skus: Iterable<string>): string[] => {
    const valid = new Set<string>();
    for (const s of skus) {
      const prod = resolveCatalogProductFromPlayId(s);
      if (prod && prod.purchaseType === 'one_time') {
        valid.add(prod.sku);
      } else if (!prod && s.startsWith(`${PLAY_STORE_PACKAGE_NAME}.`)) {
        valid.add(s);
      }
    }
    return Array.from(valid);
  };

  if (isStoreNetworkOffline()) {
    return {
      success: false,
      restoredSkus: filterNonConsumables(alreadyOwnedSkus),
      mode: isAndroidNative() ? 'google_play' : 'sandbox',
      message: 'Offline: reconnect to sync Google Play Store purchases and restore entitlements.',
    };
  }

  if (isAndroidNative()) {
    try {
      await ensureNativeBillingConfigured();
      const { purchases } = await NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.INAPP,
      });
      let recoveredConsumables = 0;
      for (const p of purchases ?? []) {
        if (!p?.productIdentifier) continue;
        if (p.purchaseState && p.purchaseState !== '1') continue;
        const catalogProd = resolveCatalogProductFromPlayId(p.productIdentifier);
        const token = p.purchaseToken || p.transactionId || '';
        if (catalogProd && catalogProd.purchaseType === 'one_time') {
          discovered.add(catalogProd.sku);
          if (token && !p.isAcknowledged) {
            await acknowledgePurchase(catalogProd.sku, token);
          }
        } else if (catalogProd && catalogProd.purchaseType === 'consumable' && token) {
          // Recover & consume interrupted consumable grants so Google Play never leaves them stuck
          const consumed = await consumePurchase(catalogProd.sku, token);
          if (consumed.ok) {
            recoveredConsumables++;
            const cached = playProductCache.get(catalogProd.sku);
            onRecoveredConsumable?.(catalogProd, {
              success: true,
              sku: catalogProd.sku,
              orderId: p.orderId || p.transactionId || `GPA.RECOVER.${Date.now()}`,
              purchaseToken: token,
              settlementAction: 'consumePurchase',
              priceDisplay: cached?.formattedPrice ?? catalogProd.defaultPriceGbp,
              mode: 'google_play',
              purchasedAt: Date.now(),
            });
          }
        } else {
          discovered.add(p.productIdentifier);
        }
      }
      const restoredSkus = filterNonConsumables(discovered);
      const summaryParts: string[] = [];
      if (restoredSkus.length > 0) {
        summaryParts.push(
          `Synced ${restoredSkus.length} permanent Google Play entitlement${restoredSkus.length === 1 ? '' : 's'}`
        );
      }
      if (recoveredConsumables > 0) {
        summaryParts.push(
          `recovered ${recoveredConsumables} pending consumable pack${recoveredConsumables === 1 ? '' : 's'}`
        );
      }
      return {
        success: true,
        restoredSkus,
        mode: 'google_play',
        message:
          summaryParts.length > 0
            ? `${summaryParts.join(' and ')}.`
            : 'Google Play Store synced. No prior permanent purchases found on this account.',
      };
    } catch (err: unknown) {
      return {
        success: false,
        restoredSkus: filterNonConsumables(alreadyOwnedSkus),
        mode: 'google_play',
        message:
          err instanceof Error ? err.message : 'Failed to sync owned Google Play purchases.',
      };
    }
  }

  for (const sku of readSandboxOwnedSkus()) {
    discovered.add(sku);
  }
  const restoredSkus = filterNonConsumables(discovered);
  return {
    success: true,
    restoredSkus,
    mode: 'sandbox',
    message:
      restoredSkus.length > 0
        ? `Restored ${restoredSkus.length} permanent entitlement${restoredSkus.length === 1 ? '' : 's'}.`
        : `No prior permanent Store purchases found (boost cap: ${BOOST_DURATION_CAP_MINUTES}m).`,
  };
}

export async function restorePurchases(
  alreadyOwnedSkus: string[] = [],
  onRecoveredConsumable?: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void
): Promise<RestorePurchasesResult> {
  if (isStoreNetworkOffline()) {
    return syncOwnedPlayPurchases(alreadyOwnedSkus, onRecoveredConsumable);
  }
  if (isAndroidNative()) {
    try {
      await ensureNativeBillingConfigured();
      await NativePurchases.restorePurchases();
    } catch {
      // Proceed to getPurchases even if restorePurchases throws a benign warning
    }
    // Also refresh product quotes while restoring so live Play prices stay in sync
    await queryProductDetails();
  }
  return syncOwnedPlayPurchases(alreadyOwnedSkus, onRecoveredConsumable);
}

/**
 * Subscribes to live Google Play `transactionUpdated` events (for delayed/pending
 * purchases that finalize asynchronously in the background).
 */
export function subscribePlayTransactionUpdates(
  onSettledPurchase: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void
): () => void {
  if (!isAndroidNative()) return () => {};
  let disposed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void ensureNativeBillingConfigured().then(() => {
    if (disposed) return;
    return NativePurchases.addListener('transactionUpdated', async (tx: Transaction) => {
      if (disposed || !tx?.productIdentifier) return;
      if (tx.purchaseState && tx.purchaseState !== '1') return;
      const product = resolveCatalogProductFromPlayId(tx.productIdentifier);
      if (!product) return;
      const purchaseToken = tx.purchaseToken || tx.transactionId || '';
      if (!purchaseToken) return;

      if (product.billingAction === 'consumePurchase') {
        await consumePurchase(product.sku, purchaseToken);
      } else if (!tx.isAcknowledged) {
        await acknowledgePurchase(product.sku, purchaseToken);
      }

      const cached = playProductCache.get(product.sku);
      onSettledPurchase(product, {
        success: true,
        sku: product.sku,
        orderId: tx.orderId || tx.transactionId || `GPA.LIVE.${Date.now()}`,
        purchaseToken,
        settlementAction: product.billingAction,
        priceDisplay: cached?.formattedPrice ?? product.defaultPriceGbp,
        mode: 'google_play',
        purchasedAt: Date.now(),
      });
    }).then((handle) => {
      if (disposed) {
        void handle.remove();
      } else {
        removeHandle = () => handle.remove();
      }
    });
  });

  return () => {
    disposed = true;
    if (removeHandle) {
      void removeHandle();
    }
  };
}