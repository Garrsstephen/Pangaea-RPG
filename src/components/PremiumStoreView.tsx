import { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import {
  isProductOwned,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  type PremiumStoreCategory,
  type PremiumStoreProduct,
} from '../data/premiumStoreData';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import type { HeroBuildState, HeroSpriteSkinId } from '../types/game';
import {
  getBillingEnvironment,
  type LocalizedProductQuote,
  purchaseProduct,
  type PurchaseProductResult,
  queryProductDetails,
  restorePurchases,
} from '../utils/playBillingBridge';
import type { SpriteKey } from '../utils/pixelSprites';
import { soundFx } from '../utils/soundFx';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import { EventShopView } from './EventShopView';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelBackpackIcon,
  PixelDeckCardsIcon,
  PixelStoreStallIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';

type StoreTabId = PremiumStoreCategory | 'aether_reliquary';

interface PremiumStoreViewProps {
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onPurchaseWorldEventReward?: (offerId: string) => void;
  onGrantStorePurchase?: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void;
  onRestoreStorePurchases?: (restoredSkus: string[], message: string) => void;
  onEquipSpriteSkin?: (skinId: HeroSpriteSkinId) => void;
  onOpenWardrobe?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

const STORE_TABS: { id: StoreTabId; label: string }[] = [
  { id: 'featured', label: 'Featured & Bundles' },
  { id: 'currency_boosts', label: 'Currency & QoL' },
  { id: 'exclusive_skins', label: 'Exclusive Skins' },
  { id: 'aether_reliquary', label: 'Aether Reliquary' },
];

export function PremiumStoreView({
  hero,
  forgeEndgame,
  onPurchaseWorldEventReward,
  onGrantStorePurchase,
  onRestoreStorePurchases,
  onEquipSpriteSkin,
  onOpenWardrobe,
  onOpenEncyclopaedia,
}: PremiumStoreViewProps) {
  const [activeTab, setActiveTab] = useState<StoreTabId>('featured');
  const [quotes, setQuotes] = useState<Record<string, LocalizedProductQuote>>({});
  const [pendingProduct, setPendingProduct] = useState<PremiumStoreProduct | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const billingEnv = useMemo(() => getBillingEnvironment(), []);
  const entitlements = hero.premiumStore;
  const eventMarks = hero.eventCurrency ?? 0;
  const astralDust = forgeEndgame?.salvageMaterials?.astral_dust ?? 0;

  useEffect(() => {
    let mounted = true;
    queryProductDetails().then((map) => {
      if (mounted) setQuotes(map);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    if (activeTab === 'aether_reliquary') return [];
    return PREMIUM_STORE_CATALOG.filter((p) => p.category === activeTab);
  }, [activeTab]);

  const getPriceForProduct = (product: PremiumStoreProduct): string =>
    quotes[product.sku]?.formattedPrice ?? product.defaultPriceGbp;

  const handleConfirmPurchase = async () => {
    if (!pendingProduct || busySku) return;
    const product = pendingProduct;
    const localizedPrice = getPriceForProduct(product);
    setBusySku(product.sku);
    setStatusMessage(null);

    try {
      const result = await purchaseProduct(product.sku, localizedPrice);
      if (result.cancelled) {
        setStatusMessage({ tone: 'info', text: 'Purchase cancelled.' });
      } else if (!result.success) {
        setStatusMessage({
          tone: 'error',
          text: result.error ?? 'Unable to complete purchase.',
        });
      } else {
        soundFx.playUiConfirm();
        onGrantStorePurchase?.(product, result);
        setStatusMessage({
          tone: 'success',
          text: `${product.title} unlocked (${result.orderId ?? result.sku}) and synced to your chronicle.`,
        });
      }
    } finally {
      setBusySku(null);
      setPendingProduct(null);
    }
  };

  const handleRestore = async () => {
    if (isRestoring) return;
    setIsRestoring(true);
    setStatusMessage(null);
    try {
      const res = await restorePurchases(entitlements?.ownedNonConsumableSkus ?? []);
      onRestoreStorePurchases?.(res.restoredSkus, res.message);
      setStatusMessage({
        tone: res.restoredSkus.length > 0 ? 'success' : 'info',
        text: res.message,
      });
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Could not reach Play Billing to restore purchases. Please retry shortly.',
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const renderProductVisual = (product: PremiumStoreProduct) => {
    if (product.previewSkinId) {
      return (
        <div
          className="w-20 h-20 rounded-xl bg-[#070A12] border flex items-center justify-center shrink-0 overflow-hidden"
          style={{ borderColor: `${product.accentHex}66` }}
        >
          <PixelSprite sprite={product.previewSkinId as SpriteKey} size={68} />
        </div>
      );
    }
    if (product.rewards.bonusInventorySlots) {
      return (
        <div className="w-16 h-16 rounded-xl bg-[#070A12] border border-[#D4A24C]/45 flex items-center justify-center shrink-0">
          <PixelBackpackIcon className="w-10 h-10" />
        </div>
      );
    }
    if (product.rewards.bonusDeckSlots) {
      return (
        <div className="w-16 h-16 rounded-xl bg-[#070A12] border border-emerald-400/45 flex items-center justify-center shrink-0">
          <PixelDeckCardsIcon className="w-10 h-10" />
        </div>
      );
    }
    if (product.rewards.supporterPerks) {
      return (
        <div className="w-16 h-16 rounded-xl bg-[#070A12] border border-amber-400/50 flex items-center justify-center shrink-0">
          <PixelStoreStallIcon className="w-10 h-10" />
        </div>
      );
    }
    return (
      <div className="w-16 h-16 rounded-xl bg-[#070A12] border border-purple-400/45 flex items-center justify-center shrink-0">
        <PixelAetherMarkIcon className="w-10 h-10" />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl bg-[#111624] border border-[#D4A24C]/45 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#080B13] border border-[#D4A24C]/55 flex items-center justify-center shrink-0">
            <PixelStoreStallIcon className="w-9 h-9" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
              <span>Google Play Store · {PLAY_STORE_PACKAGE_NAME}</span>
              <span className="text-slate-500">·</span>
              <span className={billingEnv.isLiveStore ? 'text-emerald-300' : 'text-sky-300'}>
                {billingEnv.label}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
              Pangaea Royal Treasury &amp; Premium Shop
            </h3>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                Fair Play Guarantee: cosmetics, vault slots &amp; craft reserves only — zero pay-to-win combat stats.
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="text-[11px] font-mono text-slate-200 tabular-nums px-2.5 py-1.5 rounded-lg bg-[#090D16] border border-white/10">
            <span className="text-rose-300 font-bold">{eventMarks.toLocaleString()}</span> Marks
            <span className="text-slate-500 mx-1.5">·</span>
            <span className="text-cyan-300 font-bold">{astralDust.toLocaleString()}</span> Dust
          </div>
          <button
            type="button"
            onClick={handleRestore}
            disabled={isRestoring}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232E47] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
            <span>{isRestoring ? 'Restoring…' : 'Restore Purchases'}</span>
          </button>
        </div>
      </div>

      {/* Entitlement summary line when any perks are active */}
      {entitlements &&
        (entitlements.supporterPerksActive ||
          entitlements.bonusInventorySlots > 0 ||
          entitlements.bonusDeckSlots > 0 ||
          entitlements.unlockedStoreSkinIds.length > 0) && (
          <div className="px-3.5 py-2 rounded-lg bg-emerald-950/35 border border-emerald-400/30 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
              <span className="font-bold text-emerald-300">Active Entitlements:</span>
              {entitlements.supporterPerksActive && <span>Royal Supporter Seal</span>}
              {entitlements.bonusInventorySlots > 0 && (
                <span>+{entitlements.bonusInventorySlots} Vault Slots</span>
              )}
              {entitlements.bonusDeckSlots > 0 && (
                <span>+{entitlements.bonusDeckSlots} Deck Presets</span>
              )}
              {entitlements.unlockedStoreSkinIds.length > 0 && (
                <span>{entitlements.unlockedStoreSkinIds.length} Exclusive Skin(s)</span>
              )}
            </div>
            {onOpenWardrobe && entitlements.unlockedStoreSkinIds.length > 0 && (
              <button
                type="button"
                onClick={onOpenWardrobe}
                className="text-[11px] font-semibold text-amber-200 hover:text-amber-100 underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Wardrobe
              </button>
            )}
          </div>
        )}

      {/* Status Toast Banner */}
      {statusMessage && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
            statusMessage.tone === 'success'
              ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-100'
              : statusMessage.tone === 'error'
                ? 'bg-rose-950/55 border-rose-400/50 text-rose-100'
                : 'bg-sky-950/50 border-sky-400/45 text-sky-100'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss store notice"
            className="text-white/70 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-2.5">
        {STORE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#D4A24C]/22 border-[#D4A24C] text-[#FDE68A]'
                  : 'bg-[#0C1018] border-white/10 text-slate-400 hover:text-slate-100 hover:border-white/25'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      {activeTab === 'aether_reliquary' ? (
        <div className="space-y-2">
          <p className="text-xs text-slate-300">
            Spend earned <strong className="text-rose-300">{WORLD_EVENT_CURRENCY_NAME}</strong> from
            Raids, World Events, and Store packs on Ornate gear, runes, and supplies.
          </p>
          <EventShopView
            hero={hero}
            compactHeader
            onPurchaseWorldEventReward={onPurchaseWorldEventReward}
            onOpenEncyclopaedia={onOpenEncyclopaedia}
          />
        </div>
      ) : (
        <div
          className={`grid gap-3 ${
            activeTab === 'exclusive_skins'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {visibleProducts.map((product) => {
            const owned = isProductOwned(product, entitlements);
            const priceLabel = getPriceForProduct(product);
            const skinId = product.previewSkinId;
            const isEquippedSkin = Boolean(skinId && hero.equippedSpriteSkin === skinId);

            return (
              <div
                key={product.sku}
                className="rounded-xl bg-[#111622] border border-white/12 hover:border-[#D4A24C]/45 transition-colors p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {renderProductVisual(product)}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono uppercase tracking-wider">
                      <span style={{ color: product.accentHex }} className="font-bold">
                        {product.badgeLabel ?? (product.purchaseType === 'consumable' ? 'Consumable' : 'One-Time')}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">{product.sku.split('.').pop()}</span>
                    </div>
                    <h4 className="text-sm font-display font-bold text-[#F8FAFC] leading-snug">
                      {product.title}
                    </h4>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {product.subtitle}
                    </p>
                  </div>
                </div>

                <ul className="space-y-1 text-[11px] text-slate-200 border-t border-white/8 pt-2.5">
                  {product.contentsSummary.map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <Sparkles
                        className="w-3 h-3 mt-0.5 shrink-0"
                        style={{ color: product.accentHex }}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-sm font-mono font-extrabold text-[#FDE68A] tabular-nums">
                    {owned ? 'Owned' : priceLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {owned && skinId && onEquipSpriteSkin && (
                      <button
                        type="button"
                        onClick={() => onEquipSpriteSkin(skinId)}
                        disabled={isEquippedSkin}
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                          isEquippedSkin
                            ? 'bg-emerald-950/55 border-emerald-400/50 text-emerald-200 cursor-default'
                            : 'bg-[#1D273B] hover:bg-[#273552] border-sky-400/55 text-sky-100'
                        }`}
                      >
                        <PixelWardrobeArmorIcon className="w-4 h-4" />
                        <span>{isEquippedSkin ? 'Equipped' : 'Equip Skin'}</span>
                      </button>
                    )}

                    {owned && !skinId && (
                      <span className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-950/45 border border-emerald-400/40 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </span>
                    )}

                    {!owned && (
                      <button
                        type="button"
                        onClick={() => setPendingProduct(product)}
                        disabled={busySku !== null}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#C88E32] to-[#E5B356] hover:from-[#D79B3D] hover:to-[#F3C56B] text-[#0B0E16] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        Buy · {priceLabel}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Purchase Confirmation Modal */}
      {pendingProduct && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Store Purchase"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0F1421] border-2 border-[#D4A24C]/70 shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#151C2E] border-b border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  Google Play Billing · {billingEnv.isLiveStore ? 'Live Store' : 'Sandbox Test'}
                </p>
                <h4 className="text-base font-display font-bold text-[#F6E2B3] truncate">
                  Confirm Purchase
                </h4>
              </div>
              <button
                type="button"
                onClick={() => !busySku && setPendingProduct(null)}
                aria-label="Close confirmation"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              <div className="flex items-start gap-3">
                {renderProductVisual(pendingProduct)}
                <div className="min-w-0 space-y-1">
                  <h5 className="text-sm font-display font-bold text-white">
                    {pendingProduct.title}
                  </h5>
                  <p className="text-[11px] font-mono text-slate-400 break-all">
                    SKU: {pendingProduct.sku}
                  </p>
                  <p className="text-base font-mono font-extrabold text-[#FDE68A] tabular-nums">
                    {getPriceForProduct(pendingProduct)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#090D16] border border-white/10 p-3 space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Included Entitlements
                </p>
                {pendingProduct.contentsSummary.map((line) => (
                  <p key={line} className="text-[11px] text-slate-200 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{line}</span>
                  </p>
                ))}
              </div>

              {!billingEnv.isLiveStore && (
                <p className="text-[11px] text-sky-200 bg-sky-950/40 border border-sky-400/35 rounded-lg p-2.5 leading-relaxed">
                  Running outside the Android Play Store wrapper. Confirming grants this SKU in{' '}
                  <strong>Sandbox Test Mode</strong> with no real charge, and persists your
                  entitlement to your save &amp; Firestore profile.
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingProduct(null)}
                  disabled={busySku !== null}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  disabled={busySku !== null}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#C88E32] to-[#E5B356] hover:from-[#D79B3D] hover:to-[#F3C56B] text-[#0B0E16] font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {busySku
                    ? 'Processing…'
                    : billingEnv.isLiveStore
                      ? `Pay ${getPriceForProduct(pendingProduct)}`
                      : `Confirm Sandbox (${getPriceForProduct(pendingProduct)})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
