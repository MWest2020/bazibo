// The iPhone and iPad as cordova-plugin-purchase's Cordova build sees them (StoreKit 1), for tests/ios-purchase.test.js.
// It runs the plugin's own www/store.js (the file the iOS app ships) against a fake of its native side
// (src/ios/InAppPurchase.m): the same exec() methods and the same window.storekit.transactionUpdated() calls back.
// What matters is StoreKit 1's memory: an Apple ID keeps its purchases, but the payment queue redelivers a
// transaction only while it is unfinished; a finished purchase comes back only through restoreCompletedTransactions.
// The app receipt (a file on the device) lists what this device bought or restored.
import fs from 'node:fs';
import vm from 'node:vm';

const STORE_JS = new URL('../../node_modules/cordova-plugin-purchase/www/store.js', import.meta.url);

/** An Apple ID: its purchases outlive every launch. */
export function appleAccount() {
  return { purchases: [], unfinished: [], next: 570002915255446 };
}

/**
 * One launch of the app on a device. `receipt(device)` -> the app receipt's base64 (or null) as it is on that device now.
 * Resolves { window, close() } once the plugin made its store (it does so a tick after loading, as under Cordova): `window` is the page's global with CdvPurchase loaded and Capacitor saying "ios".
 */
export async function launch(account, { receipt = () => null, product = { id: 'unlock_all', price: '€ 0,99', priceMicros: 990000, currency: 'EUR', countryCode: 'NL' } } = {}) {
  const timers = new Set();
  const intervals = new Set();
  const sandbox = {
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {} },
    setTimeout: (fn, ms, ...a) => {
      const h = setTimeout(() => {
        timers.delete(h);
        fn(...a);
      }, ms);
      timers.add(h);
      return h;
    },
    clearTimeout: (h) => (timers.delete(h), clearTimeout(h)),
    setInterval: (fn, ms) => {
      const h = setInterval(fn, ms);
      intervals.add(h);
      return h;
    },
    clearInterval: (h) => (intervals.delete(h), clearInterval(h)),
    navigator: { userAgent: 'iPhone' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { addEventListener() {}, removeEventListener() {} },
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' },
  };
  sandbox.window = sandbox;
  const later = (fn) => sandbox.setTimeout(fn, 1);
  const js = (...args) => later(() => sandbox.storekit.transactionUpdated(...args));
  const say = (state, tx) => js(state, 0, null, tx.id, tx.product, null, tx.original || tx.id, String(tx.date), null, 1);
  sandbox.cordova = {
    platformId: 'ios',
    exec(ok, fail, service, method, args) {
      if (service !== 'InAppPurchase') return fail?.('no such plugin');
      switch (method) {
        case 'setup':
        case 'canMakePayments':
          return later(() => ok?.());
        case 'debug':
        case 'autoFinish':
          return;
        case 'processPendingTransactions':
          // StoreKit 1 redelivers only what was never finished
          for (const tx of account.unfinished) say('PaymentTransactionStatePurchased', tx);
          return later(() => ok?.());
        case 'load':
          return later(() => ok?.([args[0].includes(product.id) ? [{ ...product, title: 'Volledige versie', description: 'Alles open' }] : [], []]));
        case 'appStoreReceipt':
          return later(() => ok?.([receipt() || null, 'work.westerweel.bazibo', '1.20.1', null, null]));
        case 'appStoreRefreshReceipt':
          // after a restore the plugin asks Apple for a fresh receipt; that can fail (no network, a sign-in cancelled)
          if (account.refreshFails) return later(() => fail?.('refresh failed'));
          return later(() => ok?.([receipt() || null, 'work.westerweel.bazibo', '1.20.1', null, null]));
        case 'getStorefront':
          return later(() => ok?.('NLD'));
        case 'purchase': {
          later(() => ok?.());
          const tx = { id: String(account.next++), product: args[0], date: Date.now() };
          say('PaymentTransactionStatePurchasing', tx);
          // account.answer: what the parent does on the payment sheet (after a while, as a person does)
          const answer = account.answer || 'buy';
          const wait = account.sheetMs ?? 0;
          return sandbox.setTimeout(() => {
            if (answer === 'cancel') return js('PaymentTransactionStateFailed', 6777006, 'Cancelled', null, tx.product, null, null, null, null, 1);
            if (answer === 'deferred') return js('PaymentTransactionStateDeferred', 0, null, null, tx.product, null, null, null, null, 1);
            account.purchases.push(tx);
            account.unfinished.push(tx);
            return say('PaymentTransactionStatePurchased', tx);
          }, wait);
        }
        case 'finishTransaction': {
          const tx = account.unfinished.find((t) => t.id === args[0]) || account.restoring?.find((t) => t.id === args[0]);
          if (!tx) return later(() => fail?.('Cannot finish transaction [#CdvPurchase:100]'));
          account.unfinished = account.unfinished.filter((t) => t !== tx);
          later(() => ok?.());
          return js('PaymentTransactionStateFinished', 0, null, tx.id, tx.product, null, null, null, null, 1);
        }
        case 'restoreCompletedTransactions': {
          later(() => ok?.());
          account.restoring = account.purchases.map((p) => ({ ...p, id: String(account.next++), original: p.id }));
          for (const tx of account.restoring) say('PaymentTransactionStateRestored', tx);
          return later(() => sandbox.storekit.restoreCompletedTransactionsFinished());
        }
        default:
          return later(() => fail?.('not in the fake: ' + method));
      }
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(STORE_JS, 'utf8'), sandbox, { filename: 'store.js' });
  while (!sandbox.CdvPurchase?.store) await new Promise((r) => setTimeout(r, 1));
  return {
    window: sandbox,
    close() {
      for (const h of timers) clearTimeout(h);
      for (const h of intervals) clearInterval(h);
    },
  };
}
