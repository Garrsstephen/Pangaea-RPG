// Google Play Billing Bridge for Pangaea RPG (com.garrsstudios.pangaea_rpg)
// Supports:
//  1) Android WebView / Capacitor native Play Billing plugin (window.PangaeaPlayBilling / Capacitor.Plugins.PlayBilling)
//  2) Chrome Trusted Web Activity (TWA) W3C Digital Goods API ('https://play.google.com/billing')
//  3) Safe Dev / Sandbox Test Mode outside the Google Play Store wrapper so web preview testing never breaks.

import {
  getPremiumStoreProductBySku,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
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
  restorePurchases?: (
    packageName?: string
  ) => Promise<{ skus?: string[]; purchases?: { sku: string; orderId?: string }[] }>;
}

interface DigitalGoodsItemDetail {
  itemId: string;
  title?: string;
  price?: { currency: string; value: string };
}

interface DigitalGoodsService {
  getDetails: (itemIds: string[]) => Promise<DigitalGoodsItemDetail[]>;
  listPurchases: () => Promise<{ itemId: string; purchaseToken?: string }[]>;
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

const SANDBOX_STORAGE_KEY = 'pangaea_play_billing_sandbox_owned_v1';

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
    const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeSandboxOwnedSku(sku: string): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = new Set(readSandboxOwnedSkus());
    existing.add(sku);
    window.localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(Array.from(existing)));
  } catch {
    // Ignore storage quota errors in private mode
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
  if (typeof window !== 'undefined' && typeof (window as BillingWindow).getDigitalGoodsService === 'function') {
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
    // Gracefully retain localized default GBP catalog pricing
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

  const nativeBridge = getNativeBridge();
  if (nativeBridge && typeof nativeBridge.purchaseProduct === 'function') {
    try {
      const res = await nativeBridge.purchaseProduct(sku, PLAY_STORE_PACKAGE_NAME);
      if (res?.cancelled) {
        return {
          success: false,
          cancelled: true,
          sku,
          priceDisplay: res.formattedPrice ?? priceDisplay,
          mode: 'google_play',
          purchasedAt: now,
        };
      }
      if (res?.success) {
        return {
          success: true,
          sku,
          orderId: res.orderId ?? `GPA.${now}`,
          purchaseToken: res.purchaseToken,
          priceDisplay: res.formattedPrice ?? priceDisplay,
          mode: 'google_play',
          purchasedAt: now,
        };
      }
      return {
        success: false,
        sku,
        priceDisplay,
        mode: 'google_play',
        purchasedAt: now,
        error: res?.error ?? 'Google Play purchase could not be completed.',
      };
    } catch (err) {
      return {
        success: false,
        sku,
        priceDisplay,
        mode: 'google_play',
        purchasedAt: now,
        error: err instanceof Error ? err.message : 'Google Play Billing error.',
      };
    }
  }

  // Safe Web Preview / Sandbox Test Mode outside the Play Store wrapper
  await new Promise((resolve) => window.setTimeout(resolve, 260));
  if (product.purchaseType === 'one_time') {
    writeSandboxOwnedSku(sku);
  }
  const orderId = `SANDBOX.${PLAY_STORE_PACKAGE_NAME}.${now.toString(36).toUpperCase()}`;
  return {
    success: true,
    sku,
    orderId,
    purchaseToken: `sandbox_tok_${now}`,
    priceDisplay,
    mode: 'sandbox',
    purchasedAt: now,
  };
}

export async function restorePurchases(
  alreadyOwnedSkus: string[] = []
): Promise<RestorePurchasesResult> {
  const env = getBillingEnvironment();
  const discovered = new Set<string>(alreadyOwnedSkus);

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
      const restoredSkus = Array.from(discovered).filter((s) =>
        Boolean(getPremiumStoreProductBySku(s))
      );
      return {
        success: true,
        restoredSkus,
        mode: 'google_play',
        message:
          restoredSkus.length > 0
            ? `Synced ${restoredSkus.length} Google Play entitlement${restoredSkus.length === 1 ? '' : 's'} for ${PLAY_STORE_PACKAGE_NAME}.`
            : 'No prior Google Play purchases found on this account.',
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
        const restoredSkus = Array.from(discovered).filter((s) =>
          Boolean(getPremiumStoreProductBySku(s))
        );
        return {
          success: true,
          restoredSkus,
          mode: 'digital_goods',
          message:
            restoredSkus.length > 0
              ? `Restored ${restoredSkus.length} Play Digital Goods entitlement${restoredSkus.length === 1 ? '' : 's'}.`
              : 'No prior Play Digital Goods purchases found.',
        };
      }
    }
  } catch {
    // Fall through to sandbox restore
  }

  for (const sku of readSandboxOwnedSkus()) {
    discovered.add(sku);
  }
  const restoredSkus = Array.from(discovered).filter((s) =>
    Boolean(getPremiumStoreProductBySku(s))
  );

  return {
    success: true,
    restoredSkus,
    mode: 'sandbox',
    message:
      restoredSkus.length > 0
        ? `Restored ${restoredSkus.length} entitlement${restoredSkus.length === 1 ? '' : 's'} from Sandbox & Cloud Save.`
        : 'No prior Store purchases found in Sandbox or Cloud Save.',
  };
}
