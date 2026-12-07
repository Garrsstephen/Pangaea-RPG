// Re-export wrapper keeping existing playBillingBridge imports synced with canonical src/billing/playBilling.ts
export {
  acknowledgePurchase,
  BOOST_DURATION_CAP_MINUTES,
  consumePurchase,
  getBillingEnvironment,
  getPremiumStoreProductBySku,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  purchaseProduct,
  queryProductDetails,
  restorePurchases,
  type LocalizedProductQuote,
  type PlayBillingEnvironment,
  type PlayBillingMode,
  type PremiumStoreProduct,
  type PurchaseProductResult,
  type RestorePurchasesResult,
} from '../billing/playBilling';
