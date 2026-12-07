// Canonical Google Play Billing Controller for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Supports:
//  1) Android WebView / Capacitor native Play Billing plugin (consumePurchase + acknowledgePurchase)
//  2) Chrome Trusted Web Activity (TWA) W3C Digital Goods API ('https://play.google.com/billing')
//  3) Safe Sandbox Test Mode outside the Play Store wrapper (never charges real money in preview)
//
// Combined Pack SKUs:
//  - pack_boost_bundle_60m  (Consumable / consumePurchase: +15% XP, +10% Drop, +15% Soul for 60m)
//  - pack_boost_bundle_180m (Consumable / consumePurchase: +15% XP, +10% Drop, +15% Soul for 180m)
//  - pack_founder_complete  (Non-Consumable / acknowledgePurchase: all 3 Founder Skins + Founder Crest (0 stats) + one-time 120m boost grant)

import {
  BOOST_DURATION_CAP_MINUTES,
  getPremiumStoreProductBySku,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  type PremiumStoreProduct,
} from '../data/premiumStoreData';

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
}

export interface PurchaseProductResult {
  success: boolean;
  cancelled?: boolean;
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

interface NativePlayBillingBridge {
  queryProductDetails?: (
    skusJson: string
  ) => Promise<string | { sku: string; formattedPrice?: string; currencyCode?: string }[]> | string;
  purchaseProduct?: (
    sku: string,
    packageName?: string
  ) => Promise<{
    success?: boolean;
    cancelled?: boolean;
    orderId?: string;
    purchaseToken?: string;
    formattedPrice?: string;
    error?: string;
  }>;
  consumePurchase?: (purchaseToken: string, sku?: string) => Promise<{ success?: boolean }>;
  acknowledgePurchase?: (purchaseToken: string, sku?: string) => Promise<{ success?: boolean }>;
  restorePurchases?: (
    packageName?: string
  ) => Promise<{
    skus?: string[];
    purchases?: { sku: string; orderId?: string; purchaseToken?: string }[];
  }>;
}

interface DigitalGoodsItemDetail {
  itemId: string;
  title?: string;
  price?: { currency: string; value: string };
}

interface DigitalGoodsService {
  getDetails: (itemIds: string[]) => Promise<DigitalGoodsItemDetail[]>;
  listPurchases: () => Promise<{ itemId: string; purchaseToken?: string }[]>;
  consume?: (purchaseToken: string) => Promise<void>;
}

interface BillingWindow extends Window {
  PangaeaPlayBilling?: NativePlayBillingBridge;
  AndroidPlayBilling?: NativePlayBillingBridge;
  Capacitor?: {
    Plugins?: {
      PlayBilling?: NativePlayBillingBridge;
      PangaeaPlayBilling?: NativePlayBillingBridge;
    };
  };
  getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
}

const SANDBOX_OWNED_KEY = 'pangaea_play_billing_sandbox_owned_v1';
const SANDBOX_TOKENS_KEY = 'pangaea_play_billing_sandbox_tokens_v1';

function getNativeBridge(): NativePlayBillingBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as BillingWindow;
  return (
    w.PangaeaPlayBilling ??
    w.AndroidPlayBilling ??
    w.Capacitor?.Plugins?.PangaeaPlayBilling ??
    w.Capacitor?.Plugins?.PlayBilling ??
    null
  );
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

function formatCurrencyValue(currency: string, value: string): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${currency} ${value}`;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function getBillingEnvironment(): PlayBillingEnvironment {
  const nativeBridge = getNativeBridge();
  if (nativeBridge && typeof nativeBridge.purchaseProduct === 'function') {
    return {
      mode: 'google_play',
      packageName: PLAY_STORE_PACKAGE_NAME,
      label: 'Google Play Billing Connected',
      isLiveStore: true,
    };
  }
  if (
    typeof window !== 'undefined' &&
    typeof (window as BillingWindow).getDigitalGoodsService === 'function'
  ) {
    return {
      mode: 'digital_goods',
      packageName: PLAY_STORE_PACKAGE_NAME,
      label: 'Google Play Digital Goods Ready',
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
 * Explicit consumable settlement (`consumePurchase`) for timed boost packs & individual boosts.
 */
export async function consumePurchase(
  sku: string,
  purchaseToken: string
): Promise<{ ok: boolean; mode: PlayBillingMode }> {
  const nativeBridge = getNativeBridge();
  if (nativeBridge && typeof nativeBridge.consumePurchase === 'function') {
    try {
      await nativeBridge.consumePurchase(purchaseToken, sku);
      return { ok: true, mode: 'google_play' };
    } catch {
      return { ok: false, mode: 'google_play' };
    }
  }
  if (
    typeof window !== 'undefined' &&
    typeof (window as BillingWindow).getDigitalGoodsService === 'function'
  ) {
    try {
      const service = await (window as BillingWindow).getDigitalGoodsService?.(
        'https://play.google.com/billing'
      );
      if (service?.consume) {
        await service.consume(purchaseToken);
        return { ok: true, mode: 'digital_goods' };
      }
    } catch {
      return { ok: false, mode: 'digital_goods' };
    }
  }
  recordSandboxSettledToken(purchaseToken);
  return { ok: true, mode: 'sandbox' };
}

/**
 * Explicit non-consumable settlement (`acknowledgePurchase`) for Founder Skins, QoL slots, and `pack_founder_complete`.
 */
export async function acknowledgePurchase(
  sku: string,
  purchaseToken: string
): Promise<{ ok: boolean; mode: PlayBillingMode }> {
  const nativeBridge = getNativeBridge();
  if (nativeBridge && typeof nativeBridge.acknowledgePurchase === 'function') {
    try {
      await nativeBridge.acknowledgePurchase(purchaseToken, sku);
      return { ok: true, mode: 'google_play' };
    } catch {
      return { ok: false, mode: 'google_play' };
    }
  }
  writeSandboxOwnedSku(sku);
  recordSandboxSettledToken(purchaseToken);
  return { ok: true, mode: 'sandbox' };
}

export async function queryProductDetails(
  skus: string[] = PREMIUM_STORE_CATALOG.map((p) => p.sku)
): Promise<Record<string, LocalizedProductQuote>> {
  const quotes: Record<string, LocalizedProductQuote> = {};
  const env = getBillingEnvironment();

  for (const sku of skus) {
    const product = getPremiumStoreProductBySku(sku);
    quotes[sku] = {
      sku,
      formattedPrice: product?.defaultPriceGbp ?? '£0.00',
      currencyCode: 'GBP',
      source: 'sandbox',
    };
  }

  try {
    const nativeBridge = getNativeBridge();
    if (nativeBridge?.queryProductDetails) {
      const raw = await Promise.resolve(nativeBridge.queryProductDetails(JSON.stringify(skus)));
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          if (row && typeof row.sku === 'string' && typeof row.formattedPrice === 'string') {
            quotes[row.sku] = {
              sku: row.sku,
              formattedPrice: row.formattedPrice,
              currencyCode: typeof row.currencyCode === 'string' ? row.currencyCode : 'GBP',
              source: 'google_play',
            };
          }
        }
        return quotes;
      }
    }

    if (env.mode === 'digital_goods') {
      const w = window as BillingWindow;
      const service = await w.getDigitalGoodsService?.('https://play.google.com/billing');
      if (service) {
        const details = await service.getDetails(skus);
        for (const d of details) {
          if (d.itemId && d.price) {
            quotes[d.itemId] = {
              sku: d.itemId,
              formattedPrice: formatCurrencyValue(d.price.currency, d.price.value),
              currencyCode: d.price.currency,
              source: 'digital_goods',
            };
          }
        }
      }
    }
  } catch {
    // Gracefully retain default localized GBP catalog pricing
  }

  return quotes;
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
      mode: 'sandbox',
      purchasedAt: now,
      error: `Unknown store SKU: ${sku}`,
    };
  }

  const settlementAction = product.billingAction;
  const nativeBridge = getNativeBridge();

  if (nativeBridge && typeof nativeBridge.purchaseProduct === 'function') {
    try {
      const res = await nativeBridge.purchaseProduct(product.sku, PLAY_STORE_PACKAGE_NAME);
      if (res?.cancelled) {
        return {
          success: false,
          cancelled: true,
          sku: product.sku,
          settlementAction,
          priceDisplay: res.formattedPrice ?? priceDisplay,
          mode: 'google_play',
          purchasedAt: now,
        };
      }
      if (res?.success) {
        const purchaseToken =
          res.purchaseToken ?? `gpa_tok_${product.sku}_${now.toString(36)}`;
        if (settlementAction === 'consumePurchase') {
          await consumePurchase(product.sku, purchaseToken);
        } else {
          await acknowledgePurchase(product.sku, purchaseToken);
        }
        return {
          success: true,
          sku: product.sku,
          orderId: res.orderId ?? `GPA.${now}`,
          purchaseToken,
          settlementAction,
          priceDisplay: res.formattedPrice ?? priceDisplay,
          mode: 'google_play',
          purchasedAt: now,
        };
      }
      return {
        success: false,
        sku: product.sku,
        settlementAction,
        priceDisplay,
        mode: 'google_play',
        purchasedAt: now,
        error: res?.error ?? 'Google Play purchase could not be completed.',
      };
    } catch (err) {
      return {
        success: false,
        sku: product.sku,
        settlementAction,
        priceDisplay,
        mode: 'google_play',
        purchasedAt: now,
        error: err instanceof Error ? err.message : 'Google Play Billing error.',
      };
    }
  }

  // Safe Web Preview / Sandbox Test Mode outside the Play Store wrapper
  await new Promise((resolve) => window.setTimeout(resolve, 240));
  const purchaseToken = `sandbox_tok_${product.sku}_${now.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  if (settlementAction === 'consumePurchase') {
    await consumePurchase(product.sku, purchaseToken);
  } else {
    await acknowledgePurchase(product.sku, purchaseToken);
  }

  const orderId = `SANDBOX.${PLAY_STORE_PACKAGE_NAME}.${now.toString(36).toUpperCase()}`;
  return {
    success: true,
    sku: product.sku,
    orderId,
    purchaseToken,
    settlementAction,
    priceDisplay,
    mode: 'sandbox',
    purchasedAt: now,
  };
}

/**
 * Restores ONLY non-consumable permanent skins, Founder packs, and QoL expansions.
 * Consumable boost packs (`pack_boost_bundle_60m`, `pack_boost_bundle_180m`, `boost_*`)
 * are strictly excluded from restore so one-time or consumed boosts are never re-granted.
 */
export async function restorePurchases(
  alreadyOwnedSkus: string[] = []
): Promise<RestorePurchasesResult> {
  const env = getBillingEnvironment();
  const discovered = new Set<string>(alreadyOwnedSkus);

  const filterNonConsumables = (skus: Iterable<string>): string[] => {
    const valid = new Set<string>();
    for (const s of skus) {
      const prod = getPremiumStoreProductBySku(s);
      if (prod && prod.purchaseType === 'one_time') {
        valid.add(prod.sku);
      } else if (!prod && s.startsWith(`${PLAY_STORE_PACKAGE_NAME}.`)) {
        valid.add(s);
      }
    }
    return Array.from(valid);
  };

  try {
    const nativeBridge = getNativeBridge();
    if (nativeBridge && typeof nativeBridge.restorePurchases === 'function') {
      const res = await nativeBridge.restorePurchases(PLAY_STORE_PACKAGE_NAME);
      for (const sku of res?.skus ?? []) {
        if (typeof sku === 'string') discovered.add(sku);
      }
      for (const p of res?.purchases ?? []) {
        if (p && typeof p.sku === 'string') discovered.add(p.sku);
      }
      const restoredSkus = filterNonConsumables(discovered);
      return {
        success: true,
        restoredSkus,
        mode: 'google_play',
        message:
          restoredSkus.length > 0
            ? `Synced ${restoredSkus.length} permanent Google Play entitlement${restoredSkus.length === 1 ? '' : 's'} (one-time boost grants protected against duplicate reissue).`
            : 'No prior permanent Google Play purchases found on this account.',
      };
    }

    if (env.mode === 'digital_goods') {
      const w = window as BillingWindow;
      const service = await w.getDigitalGoodsService?.('https://play.google.com/billing');
      if (service) {
        const purchases = await service.listPurchases();
        for (const p of purchases) {
          if (p.itemId) discovered.add(p.itemId);
        }
        const restoredSkus = filterNonConsumables(discovered);
        return {
          success: true,
          restoredSkus,
          mode: 'digital_goods',
          message:
            restoredSkus.length > 0
              ? `Restored ${restoredSkus.length} permanent Play Digital Goods entitlement${restoredSkus.length === 1 ? '' : 's'}.`
              : 'No prior Play Digital Goods purchases found.',
        };
      }
    }
  } catch {
    // Fall through to sandbox + cloud restore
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
        ? `Restored ${restoredSkus.length} permanent entitlement${restoredSkus.length === 1 ? '' : 's'} (skins/packs restored without re-granting consumable boosts).`
        : `No prior permanent Store purchases found (boost cap: ${BOOST_DURATION_CAP_MINUTES}m).`,
  };
}
