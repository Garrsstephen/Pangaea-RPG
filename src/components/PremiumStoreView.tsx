import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Crown,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from '@/src/components/LucideIcons';
import {
  getBillingEnvironment,
  getLastPlaySyncDiagnostics,
  isStoreDisabledForDesktop,
  isStoreNetworkOffline,
  purchaseProduct,
  queryProductDetails,
  restorePurchases,
  subscribePlayTransactionUpdates,
  syncOwnedPlayPurchases,
  type LocalizedProductQuote,
  type PlaySyncDiagnostics,
  type PurchaseProductResult,
} from '../billing/playBilling';
import {
  BOOST_DURATION_CAP_MINUTES,
  BOOST_NEAR_CAP_THRESHOLD_MINUTES,
  FOUNDER_SKIN_IDS,
  PLAY_STORE_PACKAGE_NAME,
  PREMIUM_STORE_CATALOG,
  STORE_BOOST_RATES,
  STORE_ICON_ASSETS,
  formatBoostRemainingLabel,
  getActiveStoreBoostSnapshot,
  isProductOwned,
  previewBoostGrantWithCap,
  type PremiumStoreCategory,
  type PremiumStoreProduct,
} from '../data/premiumStoreData';
import type { HeroBuildState, HeroSpriteSkinId } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import { soundFx } from '../utils/soundFx';
import { useResolvedUiLayout } from '../utils/uiLayoutSettings';
import { PixelSprite } from './PixelSprite';
import {
  PixelBackpackIcon,
  PixelDeckCardsIcon,
  PixelStoreStallIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';

interface PremiumStoreViewProps {
  hero: HeroBuildState;
  onGrantStorePurchase?: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void;
  onRestoreStorePurchases?: (restoredSkus: string[], message: string) => void;
  onEquipSpriteSkin?: (skinId: HeroSpriteSkinId) => void;
  onOpenWardrobe?: () => void;
}

const STORE_TABS: { id: PremiumStoreCategory; label: string; shortLabel: string }[] = [
  { id: 'packs_bundles', label: 'Packs & Bundles', shortLabel: 'Packs' },
  { id: 'founder_skins', label: 'Founder Skins', shortLabel: 'Skins' },
  { id: 'timed_boosts', label: 'Timed Boosts', shortLabel: 'Boosts' },
];

// Cache for edge-flood-filled transparent pixel-art store icons
const CLEAN_ICON_DATA_CACHE = new Map<string, string>();
const CLEAN_ICON_INFLIGHT = new Map<string, Promise<string>>();

function isCheckerboardBackdropPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 20) return true;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const spread = maxC - minC;
  // Checkerboard squares are neutral black (#000-#1a) and neutral dark grey (#26-#5e)
  // while the 64-bit pixel-art outlines carry navy/gold/crimson tint.
  return spread <= 12 && maxC <= 96;
}

function loadCleanedStoreIcon(src: string): Promise<string> {
  const cached = CLEAN_ICON_DATA_CACHE.get(src);
  if (cached) return Promise.resolve(cached);
  const existing = CLEAN_ICON_INFLIGHT.get(src);
  if (existing) return existing;

  const task = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(src);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(256, img.naturalWidth || 256);
        const h = Math.min(256, img.naturalHeight || 256);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const tryEnqueue = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const off = idx * 4;
          if (isCheckerboardBackdropPixel(data[off], data[off + 1], data[off + 2], data[off + 3])) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          tryEnqueue(x, 0);
          tryEnqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          tryEnqueue(0, y);
          tryEnqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const off = idx * 4;
          data[off + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) tryEnqueue(x - 1, y);
          if (x + 1 < w) tryEnqueue(x + 1, y);
          if (y > 0) tryEnqueue(x, y - 1);
          if (y + 1 < h) tryEnqueue(x, y + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        CLEAN_ICON_DATA_CACHE.set(src, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  CLEAN_ICON_INFLIGHT.set(src, task);
  return task;
}

function StorePixelIcon({
  src,
  alt,
  className = 'w-14 h-14',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    () => CLEAN_ICON_DATA_CACHE.get(src) ?? src
  );

  useEffect(() => {
    let active = true;
    const cached = CLEAN_ICON_DATA_CACHE.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    void loadCleanedStoreIcon(src).then((cleanUrl) => {
      if (active) setResolvedSrc(cleanUrl);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`${className} object-contain select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]`}
    />
  );
}

export function PremiumStoreView({
  hero,
  onGrantStorePurchase,
  onRestoreStorePurchases,
  onEquipSpriteSkin,
  onOpenWardrobe,
}: PremiumStoreViewProps) {
  const uiLayout = useResolvedUiLayout();
  const [activeTab, setActiveTab] = useState<PremiumStoreCategory>('packs_bundles');
  const [quotes, setQuotes] = useState<Record<string, LocalizedProductQuote>>({});
  const [pendingProduct, setPendingProduct] = useState<PremiumStoreProduct | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [playSyncDiag, setPlaySyncDiag] = useState<PlaySyncDiagnostics>(() =>
    getLastPlaySyncDiagnostics()
  );
  const [isOffline, setIsOffline] = useState<boolean>(() => isStoreNetworkOffline());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

  const billingEnv = useMemo(() => getBillingEnvironment(), []);
  const entitlements = hero.premiumStore;
  const boostSnapshot = useMemo(
    () => getActiveStoreBoostSnapshot(entitlements, nowMs),
    [entitlements, nowMs]
  );

  useEffect(() => {
    if (!boostSnapshot.anyActive) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [boostSnapshot.anyActive]);

  useEffect(() => {
    let mounted = true;
    const syncStoreWithPlay = async () => {
      const offlineNow = isStoreNetworkOffline();
      setIsOffline(offlineNow);
      const map = await queryProductDetails();
      if (!mounted) return;
      setQuotes(map);
      setPlaySyncDiag(getLastPlaySyncDiagnostics());
      if (offlineNow) return;

      if (billingEnv.isLiveStore) {
        const ownedBefore = entitlements?.ownedNonConsumableSkus ?? [];
        const syncRes = await syncOwnedPlayPurchases(ownedBefore, (product, receipt) => {
          if (!mounted) return;
          soundFx.playUiConfirm();
          setNowMs(Date.now());
          onGrantStorePurchase?.(product, receipt);
        });
        if (!mounted) return;
        const newlyDiscovered = syncRes.restoredSkus.filter((s) => !ownedBefore.includes(s));
        if (syncRes.success && newlyDiscovered.length > 0) {
          onRestoreStorePurchases?.(syncRes.restoredSkus, syncRes.message);
          setStatusMessage({
            tone: 'success',
            text: syncRes.message,
          });
        }
      }
    };
    void syncStoreWithPlay();

    const handleOnline = () => {
      setIsOffline(false);
      void syncStoreWithPlay();
    };
    const handleOffline = () => {
      setIsOffline(true);
      setPlaySyncDiag(getLastPlaySyncDiagnostics());
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncStoreWithPlay();
      }
    };
    const handleResumeEvent = () => {
      void syncStoreWithPlay();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('resume', handleResumeEvent);

    const unsubscribe = subscribePlayTransactionUpdates((product, receipt) => {
      if (!mounted) return;
      soundFx.playUiConfirm();
      setNowMs(Date.now());
      onGrantStorePurchase?.(product, receipt);
      setStatusMessage({
        tone: 'success',
        text: `${product.title} synced from Google Play (${receipt.orderId ?? receipt.sku}).`,
      });
    });

    return () => {
      mounted = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('resume', handleResumeEvent);
      unsubscribe();
    };
    // Run on Store mount / environment switch so Google Play stays in sync without infinite loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billingEnv.isLiveStore]);

  const totalStoreSkins = useMemo(
    () => PREMIUM_STORE_CATALOG.filter((p) => p.category === 'founder_skins').length,
    []
  );
  const ownedSkinsCount = entitlements?.unlockedStoreSkinIds.length ?? 0;
  const ownedFounderSkinsCount = useMemo(
    () =>
      FOUNDER_SKIN_IDS.filter((id) => entitlements?.unlockedStoreSkinIds.includes(id)).length,
    [entitlements?.unlockedStoreSkinIds]
  );

  const visibleProducts = useMemo(
    () => PREMIUM_STORE_CATALOG.filter((p) => p.category === activeTab),
    [activeTab]
  );

  const getPriceForProduct = (product: PremiumStoreProduct): string =>
    quotes[product.sku]?.formattedPrice ?? product.defaultPriceGbp;

  const pendingBoostPreview = useMemo(
    () =>
      pendingProduct?.rewards.boosts
        ? previewBoostGrantWithCap(entitlements, pendingProduct.rewards.boosts, nowMs)
        : null,
    [entitlements, nowMs, pendingProduct]
  );

  const handleConfirmPurchase = async () => {
    if (!pendingProduct || busySku) return;
    const product = pendingProduct;
    const localizedPrice = getPriceForProduct(product);
    const prePreview = product.rewards.boosts
      ? previewBoostGrantWithCap(entitlements, product.rewards.boosts, Date.now())
      : null;

    if (product.purchaseType === 'consumable' && prePreview?.allAtCap) {
      setStatusMessage({
        tone: 'warning',
        text:
          prePreview.warningText ??
          `All included boosts are already at the ${BOOST_DURATION_CAP_MINUTES}-minute cap.`,
      });
      setPendingProduct(null);
      return;
    }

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
        setNowMs(Date.now());
        onGrantStorePurchase?.(product, result);
        const capNote = prePreview?.anyClipped
          ? ` (${BOOST_DURATION_CAP_MINUTES}m cap applied to overlapping boost timers.)`
          : '';
        setStatusMessage({
          tone: prePreview?.anyClipped ? 'warning' : 'success',
          text: `${product.title} granted (${result.orderId ?? result.sku}) and synced to your chronicle.${capNote}`,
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
      const refreshedQuotes = await queryProductDetails();
      setQuotes(refreshedQuotes);
      setPlaySyncDiag(getLastPlaySyncDiagnostics());
      setIsOffline(isStoreNetworkOffline());
      const res = await restorePurchases(
        entitlements?.ownedNonConsumableSkus ?? [],
        (product, receipt) => {
          soundFx.playUiConfirm();
          setNowMs(Date.now());
          onGrantStorePurchase?.(product, receipt);
        }
      );
      onRestoreStorePurchases?.(res.restoredSkus, res.message);
      setStatusMessage({
        tone: res.success ? (res.restoredSkus.length > 0 ? 'success' : 'info') : 'error',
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
    if (product.iconUrl) {
      return (
        <div
          className="w-20 h-20 rounded-xl bg-gradient-to-b from-[#0E1525] to-[#070A12] border flex items-center justify-center shrink-0 overflow-hidden p-1.5"
          style={{ borderColor: `${product.accentHex}77` }}
        >
          <StorePixelIcon src={product.iconUrl} alt={product.title} className="w-16 h-16" />
        </div>
      );
    }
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
    return (
      <div className="w-16 h-16 rounded-xl bg-[#070A12] border border-amber-400/50 flex items-center justify-center shrink-0">
        <PixelStoreStallIcon className="w-10 h-10" />
      </div>
    );
  };

  const gridColsClass = uiLayout.isMobile
    ? 'grid-cols-1'
    : uiLayout.isTablet
      ? 'grid-cols-2'
      : activeTab === 'founder_skins' || activeTab === 'timed_boosts'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 md:grid-cols-2';

  const boostCards = [
    {
      key: 'xp' as const,
      title: `XP Boost (+${STORE_BOOST_RATES.xpBonusPct}%)`,
      icon: STORE_ICON_ASSETS.xpTome,
      remainingMs: boostSnapshot.xpRemainingMs,
      minutesLeft: boostSnapshot.xpMinutesLeft,
      accentBorder: 'border-amber-400/45',
      barColor: 'bg-amber-400',
      textAccent: 'text-amber-300',
    },
    {
      key: 'drop' as const,
      title: `Item Drop (+${STORE_BOOST_RATES.dropChanceBonusPct}%)`,
      icon: STORE_ICON_ASSETS.dropAstrolabe,
      remainingMs: boostSnapshot.dropRemainingMs,
      minutesLeft: boostSnapshot.dropMinutesLeft,
      accentBorder: 'border-emerald-400/45',
      barColor: 'bg-emerald-400',
      textAccent: 'text-emerald-300',
    },
    {
      key: 'soul' as const,
      title: `Soul Drop (+${STORE_BOOST_RATES.soulDropBonusPct}%)`,
      icon: STORE_ICON_ASSETS.soulLantern,
      remainingMs: boostSnapshot.soulRemainingMs,
      minutesLeft: boostSnapshot.soulMinutesLeft,
      accentBorder: 'border-sky-400/45',
      barColor: 'bg-sky-400',
      textAccent: 'text-sky-300',
    },
  ];

  const desktopStoreDisabled = isStoreDisabledForDesktop(uiLayout.isDesktop);

  if (desktopStoreDisabled) {
    return (
      <div className="rounded-xl bg-[#111624] border border-white/15 p-5 sm:p-6 max-w-2xl mx-auto space-y-4 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#090D16] border border-slate-500/40 flex items-center justify-center">
          <Lock className="w-7 h-7 text-slate-300" />
        </div>
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Google Play Store · {PLAY_STORE_PACKAGE_NAME}
          </p>
          <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3]">
            Store Disabled on Desktop
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto break-words">
            In-app Store purchases are available exclusively on mobile, tablet, and Android Google
            Play builds. Any Founder Skins, packs, or timed boosts unlocked on your mobile device
            sync automatically to your account via cloud save.
          </p>
        </div>

        {entitlements &&
          (entitlements.founderCrestActive ||
            entitlements.unlockedStoreSkinIds.length > 0 ||
            boostSnapshot.anyActive) && (
            <div className="rounded-lg bg-[#090D16] border border-emerald-400/30 p-3 text-xs text-emerald-200 space-y-1">
              <p className="font-mono font-bold text-[11px] text-emerald-300">
                Active Synced Account Entitlements
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px]">
                {entitlements.founderCrestActive && <span>Founder Crest Active</span>}
                {entitlements.unlockedStoreSkinIds.length > 0 && (
                  <span>{entitlements.unlockedStoreSkinIds.length} Store Skin(s) Unlocked</span>
                )}
                {boostSnapshot.xpRemainingMs > 0 && (
                  <span>XP Boost: {formatBoostRemainingLabel(boostSnapshot.xpRemainingMs)}</span>
                )}
                {boostSnapshot.dropRemainingMs > 0 && (
                  <span>Drop Boost: {formatBoostRemainingLabel(boostSnapshot.dropRemainingMs)}</span>
                )}
                {boostSnapshot.soulRemainingMs > 0 && (
                  <span>Soul Boost: {formatBoostRemainingLabel(boostSnapshot.soulRemainingMs)}</span>
                )}
              </div>
            </div>
          )}

        {onOpenWardrobe && (entitlements?.unlockedStoreSkinIds.length ?? 0) > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenWardrobe}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1D273B] hover:bg-[#273552] border border-sky-400/50 text-xs font-bold text-sky-100 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PixelWardrobeArmorIcon className="w-4 h-4" />
              <span>Open Wardrobe</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 min-w-0">
      {/* Header Banner */}
      <div className="rounded-xl bg-[#111624] border border-[#D4A24C]/45 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-xl bg-[#080B13] border border-[#D4A24C]/55 flex items-center justify-center shrink-0">
            <PixelStoreStallIcon className="w-9 h-9" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono uppercase tracking-wider text-amber-300 break-words">
              <span>Google Play Store · {PLAY_STORE_PACKAGE_NAME}</span>
              <span className="text-slate-500">·</span>
              <span className={billingEnv.isLiveStore ? 'text-emerald-300' : 'text-sky-300'}>
                {billingEnv.label}
              </span>
              {billingEnv.isLiveStore && playSyncDiag.lastSyncedAt && (
                <>
                  <span className="text-slate-500">·</span>
                  <span
                    className={
                      playSyncDiag.syncedCount > 0 ? 'text-emerald-300' : 'text-amber-300'
                    }
                    title={playSyncDiag.lastError ?? undefined}
                  >
                    {playSyncDiag.syncedCount > 0
                      ? `Play Synced (${playSyncDiag.syncedCount}/${playSyncDiag.totalCount} SKUs)`
                      : 'Play Catalog Pending Sync'}
                  </span>
                </>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] break-words">
              Pangaea Packs, Founder Skins &amp; Timed Boosts
            </h3>
            <p className="text-xs text-slate-300 flex items-start gap-1.5 leading-snug break-words">
              <ShieldCheck className="w-3.5 h-3.5 mt-0.5 text-emerald-400 shrink-0" />
              <span className="min-w-0 break-words">
                Fair-Play Guarantee: Combined Packs, Founder Skins (0 stats), and Timed Progression Boosts (capped at {BOOST_DURATION_CAP_MINUTES}m each) grant zero combat power or Damage-Push leaderboard advantage.
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="text-[11px] font-mono text-slate-200 tabular-nums px-2.5 py-1.5 rounded-lg bg-[#090D16] border border-white/10">
            <span className="text-amber-300 font-bold">
              {ownedFounderSkinsCount}/{FOUNDER_SKIN_IDS.length}
            </span>{' '}
            Founder ·{' '}
            <span className="text-sky-300 font-bold">
              {ownedSkinsCount}/{totalStoreSkins}
            </span>{' '}
            Skins
          </div>
          <button
            type="button"
            onClick={handleRestore}
            disabled={isRestoring || isOffline}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1A2234] hover:bg-[#232E47] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
            <span>{isRestoring ? 'Restoring…' : 'Restore Purchases'}</span>
          </button>
        </div>
      </div>

      {/* Offline / Google Play Store Unreachable Banner */}
      {(isOffline || playSyncDiag.isOffline) && (
        <div className="rounded-xl bg-slate-900/90 border border-slate-500/50 px-3.5 py-3 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <WifiOff className="w-4 h-4 mt-0.5 text-amber-300 shrink-0" />
            <div className="min-w-0 space-y-0.5">
              <p className="font-bold text-amber-200">
                Store Unavailable Offline
              </p>
              <p className="text-slate-300 leading-snug">
                Reconnect to the internet to sync Google Play prices, restore purchases, or buy new packs. Your unlocked skins, boosts, and single-player adventure continue working offline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRestore}
            disabled={isRestoring}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
            <span>Retry Sync</span>
          </button>
        </div>
      )}

      {/* Live Active Timed Boosts & 240-Minute Cap Meter */}
      <div className="rounded-xl bg-[#0D121E] border border-white/12 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-display font-bold text-[#F6E2B3] break-words">
              Active Timed Boosts
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Max Stack Cap: {BOOST_DURATION_CAP_MINUTES}m (4h) per boost · Synced to Cloud Save
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {boostCards.map((b) => {
            const pct = Math.min(100, Math.round((b.minutesLeft / BOOST_DURATION_CAP_MINUTES) * 100));
            const atCap = b.minutesLeft >= BOOST_DURATION_CAP_MINUTES;
            const nearCap = !atCap && b.minutesLeft >= BOOST_NEAR_CAP_THRESHOLD_MINUTES;
            return (
              <div
                key={b.key}
                className={`rounded-lg bg-[#090D16] border p-2.5 flex items-center gap-2.5 min-w-0 ${
                  atCap
                    ? 'border-rose-400/55'
                    : nearCap
                      ? 'border-amber-400/55'
                      : b.remainingMs > 0
                        ? b.accentBorder
                        : 'border-white/10'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[#111726] border border-white/10 flex items-center justify-center shrink-0 p-1">
                  <StorePixelIcon src={b.icon} alt={b.title} className="w-8 h-8" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                    <span className={`font-semibold truncate ${b.remainingMs > 0 ? b.textAccent : 'text-slate-300'}`}>
                      {b.title}
                    </span>
                    <span className="font-mono font-bold text-slate-100 tabular-nums whitespace-nowrap">
                      {formatBoostRemainingLabel(b.remainingMs)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        atCap ? 'bg-rose-400' : nearCap ? 'bg-amber-400' : b.barColor
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-slate-400 tabular-nums">
                    <span>
                      {b.minutesLeft}/{BOOST_DURATION_CAP_MINUTES}m
                    </span>
                    {atCap ? (
                      <span className="text-rose-300 font-bold">AT 240m CAP</span>
                    ) : nearCap ? (
                      <span className="text-amber-300 font-semibold">NEAR CAP</span>
                    ) : (
                      <span>{b.remainingMs > 0 ? 'Active' : 'Ready'}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Entitlement summary line when any permanent perks are active */}
      {entitlements &&
        (entitlements.founderCrestActive ||
          entitlements.supporterPerksActive ||
          entitlements.bonusInventorySlots > 0 ||
          entitlements.bonusDeckSlots > 0 ||
          entitlements.unlockedStoreSkinIds.length > 0) && (
          <div className="px-3.5 py-2 rounded-lg bg-emerald-950/35 border border-emerald-400/30 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] min-w-0">
              <span className="font-bold text-emerald-300">Permanent Entitlements:</span>
              {entitlements.founderCrestActive && (
                <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                  <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Founder Crest (0 Stats)</span>
                </span>
              )}
              {entitlements.supporterPerksActive && !entitlements.founderCrestActive && (
                <span>Royal Supporter Seal</span>
              )}
              {entitlements.bonusInventorySlots > 0 && (
                <span>+{entitlements.bonusInventorySlots} Vault Slots</span>
              )}
              {entitlements.bonusDeckSlots > 0 && (
                <span>+{entitlements.bonusDeckSlots} Deck Presets</span>
              )}
              {entitlements.unlockedStoreSkinIds.length > 0 && (
                <span>{entitlements.unlockedStoreSkinIds.length} Store Skin(s)</span>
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
          className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 ${
            statusMessage.tone === 'success'
              ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-100'
              : statusMessage.tone === 'warning'
                ? 'bg-amber-950/55 border-amber-400/55 text-amber-100'
                : statusMessage.tone === 'error'
                  ? 'bg-rose-950/55 border-rose-400/50 text-rose-100'
                  : 'bg-sky-950/50 border-sky-400/45 text-sky-100'
          }`}
        >
          <span className="min-w-0 break-words leading-relaxed">{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss store notice"
            className="text-white/70 hover:text-white cursor-pointer shrink-0 mt-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Tabs — Packs & Bundles / Founder Skins / Timed Boosts */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STORE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D4A24C]/22 border-[#D4A24C] text-[#FDE68A]'
                    : 'bg-[#0C1018] border-white/10 text-slate-400 hover:text-slate-100 hover:border-white/25'
                }`}
              >
                {uiLayout.isMobile ? tab.shortLabel : tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-mono text-slate-400 break-words">
          Spend earned Aether Marks at the <span className="text-amber-300">Aether Reliquary</span> in Wing of Famine (Pale Bastion).
        </p>
      </div>

      {/* Product Grid */}
      <div className={`grid gap-3 ${gridColsClass}`}>
        {visibleProducts.map((product) => {
          const owned = isProductOwned(product, entitlements);
          const priceLabel = getPriceForProduct(product);
          const skinId = product.previewSkinId;
          const isEquippedSkin = Boolean(skinId && hero.equippedSpriteSkin === skinId);
          const boostPreview = product.rewards.boosts
            ? previewBoostGrantWithCap(entitlements, product.rewards.boosts, nowMs)
            : null;
          const blockedByCap =
            product.purchaseType === 'consumable' && Boolean(boostPreview?.allAtCap);

          return (
            <div
              key={product.sku}
              className="rounded-xl bg-[#111622] border border-white/12 hover:border-[#D4A24C]/45 transition-colors p-3.5 flex flex-col justify-between gap-3 min-w-0"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  {renderProductVisual(product)}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono uppercase tracking-wider">
                      <span style={{ color: product.accentHex }} className="font-bold">
                        {product.badgeLabel ?? (product.purchaseType === 'consumable' ? 'Consumable' : 'One-Time')}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 break-all">
                        {product.sku.split('.').pop()}
                      </span>
                    </div>
                    <h4 className="text-sm font-display font-bold text-[#F8FAFC] leading-snug break-words">
                      {product.title}
                    </h4>
                    <p className="text-[11px] text-slate-300 leading-relaxed break-words">
                      {product.subtitle}
                    </p>
                  </div>
                </div>

                <ul className="space-y-1 text-[11px] text-slate-200 border-t border-white/8 pt-2.5">
                  {product.contentsSummary.map((line) => (
                    <li key={line} className="flex items-start gap-1.5 min-w-0">
                      <Sparkles
                        className="w-3 h-3 mt-0.5 shrink-0"
                        style={{ color: product.accentHex }}
                      />
                      <span className="min-w-0 break-words leading-snug">{line}</span>
                    </li>
                  ))}
                </ul>

                {/* Near-Cap / At-Cap Warning on Boost & Hybrid Pack Cards */}
                {!owned && boostPreview?.warningText && (
                  <div
                    className={`rounded-lg border px-2.5 py-2 text-[11px] flex items-start gap-1.5 leading-snug ${
                      boostPreview.allAtCap
                        ? 'bg-rose-950/45 border-rose-400/45 text-rose-200'
                        : 'bg-amber-950/45 border-amber-400/45 text-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span className="min-w-0 break-words">{boostPreview.warningText}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
                <div className="min-w-0">
                  <span className="text-sm font-mono font-extrabold text-[#FDE68A] tabular-nums">
                    {owned ? 'Owned' : priceLabel}
                  </span>
                  {product.purchaseType === 'consumable' && (
                    <span className="block text-[10px] font-mono text-slate-400">
                      Repeatable · {BOOST_DURATION_CAP_MINUTES}m cap
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {owned && skinId && onEquipSpriteSkin && (
                    <button
                      type="button"
                      onClick={() => onEquipSpriteSkin(skinId)}
                      disabled={isEquippedSkin}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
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
                    <span className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-950/45 border border-emerald-400/40 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>Owned</span>
                    </span>
                  )}

                  {!owned && (
                    <button
                      type="button"
                      onClick={() => setPendingProduct(product)}
                      disabled={busySku !== null || blockedByCap || isOffline}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                        isOffline
                          ? 'bg-slate-800 border border-slate-600/60 text-slate-300'
                          : blockedByCap
                            ? 'bg-rose-950/60 border border-rose-400/45 text-rose-200'
                            : 'bg-gradient-to-r from-[#C88E32] to-[#E5B356] hover:from-[#D79B3D] hover:to-[#F3C56B] text-[#0B0E16]'
                      }`}
                    >
                      {isOffline
                        ? 'Offline'
                        : blockedByCap
                          ? `At ${BOOST_DURATION_CAP_MINUTES}m Cap`
                          : `Buy · ${priceLabel}`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Purchase Confirmation Modal */}
      {pendingProduct && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Store Purchase"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0F1421] border-2 border-[#D4A24C]/70 shadow-2xl">
            <div className="px-4 py-3 bg-[#151C2E] border-b border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300 truncate">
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
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              <div className="flex items-start gap-3 min-w-0">
                {renderProductVisual(pendingProduct)}
                <div className="min-w-0 flex-1 space-y-1">
                  <h5 className="text-sm font-display font-bold text-white break-words">
                    {pendingProduct.title}
                  </h5>
                  <p className="text-[11px] font-mono text-slate-400 break-all">
                    SKU: {pendingProduct.sku} ·{' '}
                    {pendingProduct.billingAction === 'consumePurchase'
                      ? 'Consumable'
                      : 'Non-Consumable'}
                  </p>
                  <p className="text-base font-mono font-extrabold text-[#FDE68A] tabular-nums">
                    {getPriceForProduct(pendingProduct)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#090D16] border border-white/10 p-3 space-y-1.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Included Fair-Play Entitlements (Zero Combat Stats)
                </p>
                {pendingProduct.contentsSummary.map((line) => (
                  <p key={line} className="text-[11px] text-slate-200 flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 mt-0.5 text-emerald-400 shrink-0" />
                    <span className="min-w-0 break-words leading-snug">{line}</span>
                  </p>
                ))}
              </div>

              {/* Boost duration preview + cap warning inside modal */}
              {pendingBoostPreview && pendingBoostPreview.items.length > 0 && (
                <div
                  className={`rounded-lg border p-3 space-y-1.5 ${
                    pendingBoostPreview.warningText
                      ? 'bg-amber-950/45 border-amber-400/50 text-amber-100'
                      : 'bg-[#090D16] border-sky-400/35 text-slate-200'
                  }`}
                >
                  <p className="text-[10px] font-mono uppercase tracking-wider font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Timed Boost Duration Preview (Max {BOOST_DURATION_CAP_MINUTES}m)</span>
                  </p>
                  {pendingBoostPreview.items.map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums"
                    >
                      <span>{item.label}</span>
                      <span>
                        {item.currentMinutes}m → <strong>{item.resultingMinutes}m</strong>
                        {item.clippedMinutes > 0 && (
                          <span className="text-amber-300"> ({item.clippedMinutes}m capped)</span>
                        )}
                      </span>
                    </div>
                  ))}
                  {pendingBoostPreview.warningText && (
                    <p className="text-[11px] text-amber-200 pt-1 flex items-start gap-1.5 leading-snug">
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">{pendingBoostPreview.warningText}</span>
                    </p>
                  )}
                </div>
              )}

              {!billingEnv.isLiveStore && (
                <p className="text-[11px] text-sky-200 bg-sky-950/40 border border-sky-400/35 rounded-lg p-2.5 leading-relaxed break-words">
                  Running outside the Android Play Store wrapper. Confirming grants this SKU in{' '}
                  <strong>Sandbox Test Mode</strong> with no real charge, and persists your
                  entitlements &amp; boost timers to your local save and Firestore profile.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingProduct(null)}
                  disabled={busySku !== null}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  disabled={
                    busySku !== null ||
                    (pendingProduct.purchaseType === 'consumable' &&
                      Boolean(pendingBoostPreview?.allAtCap))
                  }
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#C88E32] to-[#E5B356] hover:from-[#D79B3D] hover:to-[#F3C56B] text-[#0B0E16] font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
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
