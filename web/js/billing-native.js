// Billing adapter for the Android and iOS apps (Capacitor). It wraps the open-source
// cordova-plugin-purchase (MIT), which talks to Google Play Billing and Apple StoreKit. There is
// no receipt server: the store's own purchase record is the truth, read on the device. Nothing
// here makes a network request of its own; the plugin's JS is injected by the native shell, so
// on the web this file finds no plugin and the game uses `noBilling` from unlock.js.
import { PRODUCT_ID } from './unlock.js';
import { purchaseProof } from './store-proof.js'; // no imports of its own: code-devices.js would make a cycle through store-links.js
import { appleReceiptState } from './apple-receipt.js'; // no imports of its own either

/** The iOS app's bundle id: the app receipt must be this app's (capacitor.config.json appId). */
export const APPLE_BUNDLE_ID = 'work.westerweel.bazibo';

export function isNativeApp(win = window) {
  return !!win?.Capacitor?.isNativePlatform?.();
}

// The App Store purchase in the iOS app: on since 3 Dec 2026 (Mark: the Non-Consumable `unlock_all`
// at € 0,99, docs/how-to/ios.md). On, the iOS app sells the full version like the Android app: the
// fold, the locks, "Voor ouders: kopen" and "Aankoop herstellen", both behind the parental gate.
// Never the website's code or payment link (web only; Apple allows only its own purchase for a
// digital unlock). Off, the iOS app gets no billing adapter and shows the free part as the whole
// app (free-only.js).
export const IOS_STORE_PURCHASE = true;

/** Is this the iOS app (not Android, not the website)? */
export function isIosApp(win = window) {
  return isNativeApp(win) && win.Capacitor?.getPlatform?.() === 'ios';
}

/**
 * May this app take a Bazibo code bought on the website (Mark, 3 Dec 2026: a parent with a web code
 * whose child uses an Android restricted profile, where Google Play cannot buy or restore)? The
 * Android app, next to its Google Play purchase. The iOS app only with `iosOn` (main.js passes the
 * release flag 'app-code-ios', #163; Mark, 10 Dec 2026: "Ja, dit willen we") and only while it sells
 * the same full version through Apple's own in-app purchase (App Store guideline 3.1.3(b),
 * multiplatform services: content bought elsewhere may open, as long as it is also an in-app purchase
 * and the app never points to buying outside it). Never a price or a way to buy outside the store.
 */
export function appCodeAllowed(win = window, iosOn = false) {
  if (!isNativeApp(win)) return false;
  if (win.Capacitor?.getPlatform?.() === 'android') return true;
  return iosOn === true && isIosApp(win) && storePurchaseAllowed(win);
}

/** May this app sell the full version through its store? Android: Google Play. iOS: only with IOS_STORE_PURCHASE. */
export function storePurchaseAllowed(win = window, iosOn = IOS_STORE_PURCHASE) {
  return isNativeApp(win) && (!isIosApp(win) || iosOn === true);
}

function pluginReady(timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (window.CdvPurchase?.store) return resolve(true);
    const timer = setTimeout(() => resolve(!!window.CdvPurchase?.store), timeoutMs);
    document.addEventListener(
      'deviceready',
      () => {
        clearTimeout(timer);
        resolve(!!window.CdvPurchase?.store);
      },
      { once: true },
    );
  });
}

/** How long a start may take before it counts as "no store" (the plugin waits 8 s for itself). */
export const START_TIMEOUT_MS = 15000;
/** The iOS app: how long a restore waits for the plugin to file what StoreKit restored. */
export const RESTORE_SETTLE_MS = 1500;

/**
 * The store adapter of the apps. `kept` ({ get() -> boolean, set(boolean) }, storage.js `appleCache`): on the iPhone
 * and iPad, that the App Store confirmed the full version on this device (bazibo #501).
 *
 * Why the iOS app needs it: cordova-plugin-purchase's Cordova build talks StoreKit 1, and without a receipt server
 * (we have none) `store.owned()` only knows the purchases and restores of this launch: StoreKit 1 never reports a
 * finished purchase again. Google Play lists every owned purchase at each start; the App Store does not. So on iOS
 * "not owned" at a start says nothing, and believing it relocked every buyer at the next start (1.19.x, 1.20.0).
 * On iOS the full version is therefore owned when the store says so this launch, or the app receipt on the device
 * lists the purchase (apple-receipt.js), or this device already saw the App Store confirm it (`kept`). Only the
 * receipt listing the purchase as cancelled (a refund) takes `kept` away again; a restore that finds nothing does not
 * (a parent signed in with another Apple ID must never close what was bought here).
 */
export function createNativeBilling({ kept = null } = {}) {
  const listeners = [];
  let C = null;
  let store = null;
  let platform = null;
  let ready = false;
  let starting = null;
  let apple = false;

  const keptOwned = () => {
    try {
      return kept?.get?.() === true;
    } catch {
      return false;
    }
  };
  const keep = (value) => {
    try {
      if (keptOwned() !== value) kept?.set?.(value);
    } catch {
      /* not kept: the receipt or a restore answers next time */
    }
  };
  // the app receipt as the plugin loaded it (base64); read again only when it changed
  let lastReceipt = null;
  let lastState = 'none';
  const receiptState = () => {
    let b64 = null;
    try {
      for (const r of store.localReceipts || []) {
        if (r?.platform === platform && typeof r.nativeData?.appStoreReceipt === 'string' && r.nativeData.appStoreReceipt) b64 = r.nativeData.appStoreReceipt;
      }
      // the StoreKit 1 bridge's own copy: a receipt that only arrived with a restore's refresh, when there was none at start
      const own = window.storekit?.appStoreReceipt?.appStoreReceipt;
      if (!b64 && typeof own === 'string' && own) b64 = own;
    } catch {
      b64 = null;
    }
    if (!b64) return 'none';
    if (b64 !== lastReceipt) {
      lastReceipt = b64;
      lastState = appleReceiptState(b64, PRODUCT_ID, APPLE_BUNDLE_ID);
    }
    return lastState;
  };
  const storeOwned = () => !!store?.owned({ id: PRODUCT_ID, platform });
  // iOS: only a real App Store transaction of the product, approved or finished, counts. The plugin's store.owned()
  // also says yes for its own placeholder while the payment sheet is open or Ask to Buy waits ('virtual.unlock_all',
  // initiated or pending): kept, that would open the full version for good after a cancel or a parent's "no".
  const confirmedByApple = () => {
    try {
      for (const r of store.localReceipts || []) {
        if (r?.platform !== platform) continue;
        for (const t of r.transactions || []) {
          const id = typeof t?.transactionId === 'string' ? t.transactionId : '';
          if (!id || id.startsWith('virtual.') || id === 'appstore.application') continue;
          if (!(t.products || []).some((x) => x?.id === PRODUCT_ID)) continue;
          if ((t.state === 'approved' || t.state === 'finished') && !t.isPending && !t.isConsumed) return true;
        }
      }
    } catch {
      /* nothing confirmed */
    }
    return false;
  };
  const owned = () => {
    if (!apple) return storeOwned();
    if (confirmedByApple()) {
      keep(true);
      return true;
    }
    const receipt = receiptState();
    if (receipt === 'owned') {
      keep(true);
      return true;
    }
    if (receipt === 'cancelled') keep(false);
    return keptOwned();
  };
  const product = () => store?.get(PRODUCT_ID, platform);
  // Only report after initialize() finished, so a half-loaded store never relocks a paid game.
  const emit = () => {
    if (!ready) return;
    const o = owned();
    for (const fn of listeners) fn(o);
  };

  let initialized = false;
  // A start that never answers (a store that never sets up) must not leave a parent on "Even
  // geduld" forever: after START_TIMEOUT_MS it counts as no store (the start goes on behind it).
  const settle = (p) => {
    let timer;
    const late = new Promise((done) => (timer = setTimeout(() => done({ ok: false, reason: 'timeout' }), START_TIMEOUT_MS)));
    return Promise.race([p, late]).finally(() => clearTimeout(timer));
  };

  function start() {
    if (starting) return starting;
    starting = (async () => {
      if (!(await pluginReady())) return { ok: false, reason: 'no-plugin' };
      let errors = [];
      if (!initialized) {
        C = window.CdvPurchase;
        store = C.store;
        store.verbosity = C.LogLevel.WARNING;
        const ios = window.Capacitor?.getPlatform?.() === 'ios';
        platform = ios ? C.Platform.APPLE_APPSTORE : C.Platform.GOOGLE_PLAY;
        apple = ios;
        store.register([{ id: PRODUCT_ID, type: C.ProductType.NON_CONSUMABLE, platform }]);
        store
          .when()
          // No receipt server: deliver on the device, then finish (on Google Play this
          // acknowledges the purchase, which must happen within three days or it is refunded).
          .approved((t) => t.finish())
          .finished(emit)
          .receiptUpdated(emit);
        // the plugin sets up once only (a second initialize() returns [] and does nothing); a later
        // try asks the store again with update()
        initialized = true;
        try {
          errors = await store.initialize([ios ? { platform, options: { needAppReceipt: false } } : platform]);
        } catch {
          errors = [{ code: 'threw' }]; // answered below as 'error'; the next try asks with update()
        }
      } else {
        try {
          await store.update?.();
        } catch {
          /* still no store: answered below */
        }
      }
      // no product and nothing owned: no store to buy from here (a profile without Google Play,
      // offline at start); try again on the next buy or restore
      if (!product() && !owned()) {
        starting = null;
        return { ok: false, reason: errors?.length ? 'error' : 'no-product' };
      }
      ready = true;
      return { ok: true, owned: owned() };
    })();
    return starting;
  }

  return {
    available: true,
    kind: 'store',
    start: () => settle(start()),
    async buy() {
      const s = await settle(start());
      if (!s.ok) return s;
      const offer = product()?.getOffer();
      if (!offer) return { ok: false, reason: 'no-product' };
      const err = await store.order(offer);
      // 'failed': the store is there but this order did not go through (declined, not allowed);
      // 'error' and 'no-product' mean no store to buy from at all
      if (err) return { ok: false, reason: err.code === C.ErrorCode.PAYMENT_CANCELLED ? 'cancelled' : 'failed' };
      const o = owned();
      return { ok: true, owned: o, pending: !o };
    },
    async restore() {
      const s = await settle(start());
      if (!s.ok) return s;
      const err = await store.restorePurchases();
      // StoreKit 1 may say "restore finished" a moment before the plugin has filed the restored purchase
      for (let i = 0; apple && !owned() && i < RESTORE_SETTLE_MS / 100; i++) await new Promise((r) => setTimeout(r, 100));
      // on iOS the plugin also refreshes the app receipt after a restore, which can fail (offline, a sign-in
      // cancelled) after the purchase itself came back: what came back counts
      if (err && !(apple && owned())) return { ok: false, reason: 'failed' };
      return { ok: true, owned: owned() };
    },
    price() {
      return product()?.pricing?.price || '';
    },
    /** The full version comes from this store's own purchase (after the store answered; never a cached guess). */
    ownedByStore() {
      return ready && owned();
    },
    /** 'app-code-ophalen' (code-devices.js): the store's proof of that purchase, read on the device (the
     *  purchase token, or the App Store transaction id), or null. Nothing is sent from here. */
    proof() {
      if (!ready || !owned()) return null;
      let receipts = [];
      try {
        receipts = store.localReceipts || [];
      } catch {
        receipts = [];
      }
      return purchaseProof(receipts, platform === C?.Platform?.APPLE_APPSTORE ? 'apple' : 'play');
    },
    onOwnedChange(fn) {
      listeners.push(fn);
    },
  };
}
